'use strict';
/**
 * Isolated synthetic restoration ADMISSION ORACLE for #39.
 * Never run on a real database. No restore / recovery / mutation API exists here.
 * A checkpoint MUST be supplied by an independently trusted, current witness,
 * not recovered from the snapshot or passed by an HTTP client.
 */
const { DatabaseSync } = require('node:sqlite');
const { createHash } = require('node:crypto');
const { basename } = require('node:path');
const { lstatSync } = require('node:fs');
const { POLICY_VERSION } = require('./agent-policy.cjs');
const FORMAT='fixture-restore-v1';
const LIMIT=2000;
const FID=/^fixture-[a-z0-9-]{1,48}$/;
const SHA=/^[0-9a-f]{64}$/;
const shape=Object.freeze({
  workspace:['id','actor','consent','version','epoch','paused','dispute'],
  approval:['id','workspace','actor','idem','digest','purpose','epoch','version','expires','policy'],
  receipt:['workspace','idem','digest','id','operation'],
  support:['workspace','receipt','support_id'],
  fixture_doc:['workspace','doc'],
  audit:['seq','workspace','event','receipt','created','policy'],
  clock_floor:['id','last_seen'],
  sqlite_sequence:['name','seq']
});
const triggerNames=['approval_no_update','audit_no_delete','audit_no_update'];
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const validGen=x=>Number.isSafeInteger(x)&&x>0;
const validId=x=>typeof x==='string'&&FID.test(x);
const validHash=x=>typeof x==='string'&&SHA.test(x);
const q=s=>'"'+s.replaceAll('"','""')+'"'; // identifiers only come from constant shape
const blocked=reason=>Object.freeze({status:'BLOCKED',reason});
function exact(obj,keys) {
  return obj && typeof obj==='object' && Object.getPrototypeOf(obj)===Object.prototype &&
    Object.keys(obj).length===keys.length && keys.every(k=>Object.hasOwn(obj,k));
}
const keys=['format','environment','generation','checkpointId','policyVersion','schemaDigest','stateDigest','workspaceCount','approvalCount','supportCount'];
function validAnchor(a) {
  return exact(a,keys)&&a.format===FORMAT&&a.environment==='SYNTHETIC_ONLY'&&
    validGen(a.generation)&&validId(a.checkpointId)&&a.policyVersion===POLICY_VERSION&&
    validHash(a.schemaDigest)&&validHash(a.stateDigest)&&
    ['workspaceCount','approvalCount','supportCount'].every(k=>Number.isSafeInteger(a[k])&&a[k]>=0&&a[k]<=LIMIT);
}
function typed(v) {
  if(v===null||typeof v==='string'||(typeof v==='number'&&Number.isSafeInteger(v))) return v;
  throw Error('UNEXPECTED_FIXTURE_VALUE');
}
function captureFixtureCheckpoint(filename,{generation,checkpointId}={}) {
  if(!validGen(generation)||!validId(checkpointId)) throw Error('INVALID_FIXTURE_WITNESS');
  if(typeof filename!=='string'||!/^fixture-[a-z0-9-]+\.sqlite$/.test(basename(filename))||!lstatSync(filename).isFile()) throw Error('FIXTURE_FILE_REQUIRED');
  const db=new DatabaseSync(filename,{readOnly:true});
  let transaction=false;
  try {
    db.exec('PRAGMA query_only=ON; BEGIN'); transaction=true;
    const integrity=db.prepare('PRAGMA integrity_check').all();
    if(integrity.length!==1||Object.values(integrity[0])[0]!=='ok') throw Error('INTEGRITY_NOT_OK');
    const schema=db.prepare("SELECT type,name,tbl_name,sql FROM sqlite_schema WHERE sql IS NOT NULL ORDER BY type,name").all();
    const tables=schema.filter(r=>r.type==='table').map(r=>r.name).sort();
    const triggers=schema.filter(r=>r.type==='trigger').map(r=>r.name).sort();
    if(JSON.stringify(tables)!==JSON.stringify(Object.keys(shape).sort())||
       JSON.stringify(triggers)!==JSON.stringify(triggerNames)||
       schema.some(r=>!['table','trigger'].includes(r.type))) throw Error('UNEXPECTED_FIXTURE_SCHEMA');
    const rows={};
    for(const [table,cols] of Object.entries(shape)) {
      const actual=db.prepare('PRAGMA table_info('+q(table)+')').all().map(r=>r.name);
      if(JSON.stringify(actual)!==JSON.stringify(cols)) throw Error('UNEXPECTED_FIXTURE_COLUMNS');
      const n=db.prepare('SELECT count(*) AS n FROM '+q(table)).get().n;
      if(!Number.isSafeInteger(n)||n<0||n>LIMIT) throw Error('FIXTURE_LIMIT_EXCEEDED');
      rows[table]=db.prepare('SELECT '+cols.map(q).join(',')+' FROM '+q(table)+' ORDER BY '+cols.map(q).join(',')).all();
    }
    const ids=new Set(rows.workspace.map(w=>w.id));
    if(rows.workspace.length===0||rows.workspace.some(w=>!validId(w.id)||!validId(w.actor)||!validId(w.version))) throw Error('FIXTURE_ONLY');
    for(const table of ['approval','receipt','support','fixture_doc','audit']) {
      if(rows[table].some(row=>!ids.has(row.workspace))) throw Error('ORPHAN_FIXTURE_ROW');
    }
    if(rows.fixture_doc.some(row=>row.doc!=='fixture-record')||
       rows.approval.some(row=>!validId(row.actor)||!validId(row.version))) throw Error('FIXTURE_ONLY');
    if(db.prepare('PRAGMA foreign_key_check').all().length) throw Error('FOREIGN_KEY_VIOLATION');
    const receipts=new Set(rows.receipt.map(r=>r.workspace+'|'+r.id));
    if(rows.support.some(r=>!receipts.has(r.workspace+'|'+r.receipt))||
       rows.audit.some(r=>r.receipt!==null&&!receipts.has(r.workspace+'|'+r.receipt))) throw Error('ORPHAN_FIXTURE_RECEIPT');
    const packed=Object.entries(shape).map(([table,cols])=>[table,cols,rows[table].map(r=>cols.map(c=>typed(r[c])))]);
    const result=Object.freeze({format:FORMAT,environment:'SYNTHETIC_ONLY',generation,checkpointId,
      policyVersion:POLICY_VERSION,schemaDigest:digest(schema.map(r=>[r.type,r.name,r.tbl_name,r.sql])),
      stateDigest:digest(packed),workspaceCount:rows.workspace.length,
      approvalCount:rows.approval.length,supportCount:rows.support.length});
    db.exec('COMMIT'); transaction=false;
    return result;
  } finally {
    if(transaction) db.exec('ROLLBACK');
    db.close();
  }
}
function assessFixtureRestore(filename,{trustedCheckpoint,currentGeneration,currentCheckpointId,independentWitnessVerified=false}={}) {
  if(independentWitnessVerified!==true) return blocked('INDEPENDENT_WITNESS_REQUIRED');
  if(!validGen(currentGeneration)||!validId(currentCheckpointId)||!validAnchor(trustedCheckpoint))
    return blocked('INVALID_OR_MISSING_CHECKPOINT');
  if(trustedCheckpoint.generation!==currentGeneration||trustedCheckpoint.checkpointId!==currentCheckpointId)
    return blocked('STALE_OR_WRONG_CHECKPOINT');
  let candidate;
  try {candidate=captureFixtureCheckpoint(filename,{generation:currentGeneration,checkpointId:currentCheckpointId});}
  catch {return blocked('FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');}
  if(candidate.schemaDigest!==trustedCheckpoint.schemaDigest) return blocked('SCHEMA_MISMATCH');
  if(candidate.stateDigest!==trustedCheckpoint.stateDigest||candidate.workspaceCount!==trustedCheckpoint.workspaceCount||
      candidate.approvalCount!==trustedCheckpoint.approvalCount||candidate.supportCount!==trustedCheckpoint.supportCount)
    return blocked('STATE_MISMATCH_RECONCILIATION_REQUIRED');
  if(candidate.approvalCount!==0||candidate.supportCount!==0) return blocked('PENDING_AUTHORIZATION_OR_EFFECT');
  return Object.freeze({status:'ELIGIBLE_FOR_MANUAL_REVIEW',reason:'SYNTHETIC_CHECKPOINT_PARITY_ONLY',activationAuthorized:false});
}
module.exports=Object.freeze({captureFixtureCheckpoint,assessFixtureRestore});
