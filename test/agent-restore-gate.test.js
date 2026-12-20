'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {DatabaseSync}=require('node:sqlite');
const {createSyntheticExecutor}=require('../scripts/agent-executor.cjs');
const {captureFixtureCheckpoint:capture,assessFixtureRestore:assess}=require('../scripts/agent-restore-gate.cjs');
const T=Date.parse('2026-12-17T06:00:00Z');
const A={id:'fixture-a',workspaceId:'fixture-wa',role:'PARENT',authenticated:true,pilotAllowed:true};
const B={id:'fixture-b',workspaceId:'fixture-wb',role:'PARENT',authenticated:true,pilotAllowed:true};
const req=(p=A,key='fixture-key-001')=>({action:'EXECUTE_SUPPORT',workspaceId:p.workspaceId,idempotencyKey:key,
  safetySignal:'NONE',contextType:'TRANSITION',supportId:'VISUAL_PREVIEW',childDeclined:false,
  evidence:[{source:'PARENT_DIRECT',state:'OBSERVED',contextType:'TRANSITION',opportunityObserved:true}]});
const del=(p=A)=>({action:'DELETE_DATA',workspaceId:p.workspaceId,idempotencyKey:'fixture-delete-01',safetySignal:'NONE',deletionScope:'ALL_MY_DATA'});
function fixture(t,action=()=>{}) {
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'beh-restore-fixture-'));
  const file=path.join(dir,'fixture-current.sqlite');
  const db=createSyntheticExecutor(file,{clock:()=>T});
  try {db.seedFixture({workspaceId:A.workspaceId,actorId:A.id});db.seedFixture({workspaceId:B.workspaceId,actorId:B.id});action(db);}
  finally {db.close();}
  // Only temporary synthetic test artifacts; no real database/open session is touched.
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  return {file,dir};
}
function change(file,fn) {
  const db=createSyntheticExecutor(file,{clock:()=>T});try{return fn(db);}finally{db.close();}
}
function sql(file,fn) {
  const db=new DatabaseSync(file);try{return fn(db);}finally{db.close();}
}
function clone(x,label='old') {const dest=path.join(x.dir,'fixture-'+label+'.sqlite');fs.copyFileSync(x.file,dest,fs.constants.COPYFILE_EXCL);return dest;}
function anchor(file,generation=2,checkpointId='fixture-final') {return capture(file,{generation,checkpointId});}
function options(a,overrides={}) {return {trustedCheckpoint:a,currentGeneration:a.generation,currentCheckpointId:a.checkpointId,independentWitnessVerified:true,...overrides};}
function expect(file,a,reason,over={}) {const r=assess(file,options(a,over));assert.equal(r.status,'BLOCKED');assert.equal(r.reason,reason);return r;}
function eligible(file,a) {const r=assess(file,options(a));assert.deepEqual(r,{status:'ELIGIBLE_FOR_MANUAL_REVIEW',reason:'SYNTHETIC_CHECKPOINT_PARITY_ONLY',activationAuthorized:false});}
function approve(db,r=req(),p=A){const a=db.approve(p,r);assert.equal(a.status,'APPROVED');return a.approvalId;}
function commit(db,r=req(),p=A){const a=approve(db,r,p);const o=db.execute(p,r,a);assert.equal(o.status,'COMMITTED');return o;}
test('01 pristine matching snapshot is review-eligible, never activation-authorized',t=>{const f=fixture(t);eligible(f.file,anchor(f.file));});
test('02 copied equivalent closed fixture is review-eligible',t=>{const f=fixture(t);eligible(clone(f),anchor(f.file));});
test('03 independently verified witness is mandatory',t=>{const f=fixture(t);expect(f.file,anchor(f.file),'INDEPENDENT_WITNESS_REQUIRED',{independentWitnessVerified:false});});
test('04 absent checkpoint fails closed without opening snapshot',()=>{assert.equal(assess('/fixture-nonexistent',{independentWitnessVerified:true,currentGeneration:1,currentCheckpointId:'fixture-final'}).reason,'INVALID_OR_MISSING_CHECKPOINT');});
test('05 missing generation fails closed',t=>{const f=fixture(t);expect(f.file,anchor(f.file),'INVALID_OR_MISSING_CHECKPOINT',{currentGeneration:undefined});});
test('06 stale generation rejected despite exact matching file',t=>{const f=fixture(t);expect(f.file,anchor(f.file,1),'STALE_OR_WRONG_CHECKPOINT',{currentGeneration:2});});
test('07 wrong checkpoint identity rejected',t=>{const f=fixture(t);expect(f.file,anchor(f.file),'STALE_OR_WRONG_CHECKPOINT',{currentCheckpointId:'fixture-different'});});
test('08 malformed or out-of-scope anchor rejected',t=>{const f=fixture(t);let a=anchor(f.file);expect(f.file,{...a,environment:'PRODUCTION'},'INVALID_OR_MISSING_CHECKPOINT');});
test('09 extra checkpoint fields rejected',t=>{const f=fixture(t);expect(f.file,{...anchor(f.file),extra:'fixture'},'INVALID_OR_MISSING_CHECKPOINT');});
test('10 invalid policy version rejected',t=>{const f=fixture(t);expect(f.file,{...anchor(f.file),policyVersion:'fixture-old-policy'},'INVALID_OR_MISSING_CHECKPOINT');});
test('11 old snapshot after withdrawal cannot qualify',t=>{let token;const f=fixture(t,db=>{token=approve(db);});const old=clone(f);change(f.file,db=>assert.equal(db.control(A,A.workspaceId,'WITHDRAW_CONSENT').status,'COMMITTED'));expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');eligible(f.file,anchor(f.file));});
test('12 old snapshot after synthetic deletion cannot qualify; B stays intact',t=>{const f=fixture(t);const old=clone(f);change(f.file,db=>{commit(db,del());assert.equal(db.inspectFixture(A.workspaceId).documents.length,0);assert.equal(db.inspectFixture(B.workspaceId).documents.length,1);});expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');eligible(f.file,anchor(f.file));});
test('13 old snapshot missing committed receipt cannot qualify',t=>{const f=fixture(t,db=>approve(db));const old=clone(f);change(f.file,db=>{commit(db);db.control(A,A.workspaceId,'PAUSE_AGENT');});expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');eligible(f.file,anchor(f.file));});
test('14 historical active approval in exact snapshot still blocks review eligibility',t=>{const f=fixture(t,db=>approve(db));expect(f.file,anchor(f.file),'PENDING_AUTHORIZATION_OR_EFFECT');});
test('15 historical pending marker in exact snapshot still blocks review eligibility',t=>{const f=fixture(t,db=>commit(db));expect(f.file,anchor(f.file),'PENDING_AUTHORIZATION_OR_EFFECT');});
test('16 same-version reconsent increments fence and invalidates snapshot',t=>{const f=fixture(t);const old=clone(f);change(f.file,db=>db.reconsentFixture(A.workspaceId,'fixture-v1'));expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('17 clock floor difference rejects snapshot even without visible active authorization',t=>{const f=fixture(t);const old=clone(f);sql(f.file,db=>db.prepare('INSERT INTO clock_floor VALUES(1,?)').run(T));expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('18 audit delta rejects old copy',t=>{const f=fixture(t);const old=clone(f);change(f.file,db=>db.control(B,B.workspaceId,'PAUSE_AGENT'));expect(old,anchor(f.file),'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('19 mismatched state digest fails closed',t=>{const f=fixture(t);expect(f.file,{...anchor(f.file),stateDigest:'0'.repeat(64)},'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('20 mismatched schema digest fails closed',t=>{const f=fixture(t);expect(f.file,{...anchor(f.file),schemaDigest:'0'.repeat(64)},'SCHEMA_MISMATCH');});
test('21 external count constraint is independently compared',t=>{const f=fixture(t);expect(f.file,{...anchor(f.file),workspaceCount:1},'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('22 non-fixture identities rejected',t=>{const f=fixture(t);const a=anchor(f.file);sql(f.file,db=>db.exec("UPDATE workspace SET actor='not-fixture' WHERE id='fixture-wa'"));expect(f.file,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('23 changed schema and unexpected table rejected',t=>{const f=fixture(t);const a=anchor(f.file);sql(f.file,db=>db.exec('CREATE TABLE unexpected (id TEXT)'));expect(f.file,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('24 orphan receipt ownership rejected',t=>{const f=fixture(t);const a=anchor(f.file);sql(f.file,db=>db.prepare('INSERT INTO receipt VALUES(?,?,?,?,?)').run('fixture-absent','fixture-key-005','0'.repeat(64),'fixture-receipt','EXECUTE_SUPPORT'));expect(f.file,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('25 missing file is neither created nor admitted',t=>{const f=fixture(t),a=anchor(f.file);const missing=path.join(f.dir,'fixture-missing.sqlite');expect(missing,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');assert.equal(fs.existsSync(missing),false);});
test('26 corrupted snapshot fails closed',t=>{const f=fixture(t),a=anchor(f.file);const corrupt=path.join(f.dir,'fixture-corrupt.sqlite');fs.writeFileSync(corrupt,'synthetic non-database');expect(corrupt,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('27 read-only capture and gate preserve exact bytes',t=>{const f=fixture(t);const h=()=>createHash('sha256').update(fs.readFileSync(f.file)).digest('hex');const before=h();eligible(f.file,anchor(f.file));assert.equal(h(),before);});
test('28 proof contains no actor/workspace/receipt/approval identifiers',t=>{const f=fixture(t,db=>{commit(db);db.control(A,A.workspaceId,'PAUSE_AGENT');});const a=anchor(f.file);const s=JSON.stringify(a);for(const token of [A.id,A.workspaceId,B.id,B.workspaceId,'fixture-key-001','fixture-record','VISUAL_PREVIEW'])assert.equal(s.includes('"'+token+'"'),false);eligible(f.file,a);});
test('29 committed receipt survives copied matching checkpoint',t=>{const f=fixture(t,db=>{commit(db);db.control(A,A.workspaceId,'PAUSE_AGENT');});const copy=clone(f);eligible(copy,anchor(f.file));change(copy,db=>assert.equal(db.inspectFixture(A.workspaceId).receipts.length,1));});
test('30 invalid checkpoint creation metadata is rejected',t=>{const f=fixture(t);assert.throws(()=>capture(f.file,{generation:0,checkpointId:'fixture-final'}),/INVALID_FIXTURE_WITNESS/);assert.throws(()=>capture(f.file,{generation:2,checkpointId:'not-fixture'}),/INVALID_FIXTURE_WITNESS/);});
test('31 baseline candidate alone can act on stale copy; trusted current checkpoint blocks admission',t=>{let id;const f=fixture(t,db=>{id=approve(db);});const old=clone(f);change(f.file,db=>db.control(A,A.workspaceId,'WITHDRAW_CONSENT'));const current=anchor(f.file);expect(old,current,'STATE_MISMATCH_RECONCILIATION_REQUIRED');const isolatedCounterexample=path.join(f.dir,'fixture-counterexample.sqlite');fs.copyFileSync(old,isolatedCounterexample,fs.constants.COPYFILE_EXCL);change(isolatedCounterexample,db=>assert.equal(db.execute(A,req(),id).status,'COMMITTED'));expect(isolatedCounterexample,current,'STATE_MISMATCH_RECONCILIATION_REQUIRED');});
test('32 copied old checkpoint cannot be accepted under current independent generation',t=>{const f=fixture(t);const old=clone(f),oldWitness=anchor(old,1,'fixture-old');change(f.file,db=>db.control(A,A.workspaceId,'PAUSE_AGENT'));expect(old,oldWitness,'STALE_OR_WRONG_CHECKPOINT',{currentGeneration:2,currentCheckpointId:'fixture-final'});});
test('33 orphan marker rejected even when workspace exists',t=>{const f=fixture(t);const a=anchor(f.file);sql(f.file,db=>db.prepare('INSERT INTO support VALUES(?,?,?)').run(A.workspaceId,'fixture-orphan','VISUAL_PREVIEW'));expect(f.file,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('34 symbolic-link snapshot refused instead of opening arbitrary file',t=>{const f=fixture(t);const a=anchor(f.file),link=path.join(f.dir,'fixture-link.sqlite');fs.symlinkSync(f.file,link);expect(link,a,'FIXTURE_SNAPSHOT_UNREADABLE_OR_INVALID');});
test('35 even matching checkpoint does not approve an actual restore',t=>{const f=fixture(t);const r=assess(f.file,options(anchor(f.file)));assert.equal(r.activationAuthorized,false);assert.equal(Object.hasOwn(r,'approvalId'),false);});
