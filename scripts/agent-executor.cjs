'use strict';
/**
 * Unshipped synthetic-only transaction REHEARSAL. SQLite is a local test oracle,
 * not BEH4VIOR's production datastore. No HTTP, model, child content, or egress.
 * Never connect this module to active user sessions or real records.
 */
const { DatabaseSync } = require('node:sqlite');
const { createHash, randomUUID } = require('node:crypto');
const { evaluate, POLICY_VERSION } = require('./agent-policy.cjs');
const ID = /^fixture-[a-z0-9-]{1,48}$/;
const fixtureId = value => typeof value === 'string' && ID.test(value);
const KEY = /^[a-zA-Z0-9_-]{12,128}$/;
const ACTIONS = new Set(['EXECUTE_SUPPORT', 'DELETE_DATA']);
const CON = new Set(['ACTIVE', 'WITHDRAWN']);
const SIGNAL = new Set(['NONE','IMMEDIATE_DANGER','HARM_DISCLOSURE','THREAT_TO_ANOTHER','SAFEGUARDING_CONCERN']);
const CONTROLS = new Set(['PAUSE_AGENT','WITHDRAW_CONSENT','RESUME_AGENT']);
const SOURCES = new Set(['PARENT_DIRECT','PARENT_ENTERED_SCHOOL_SHEET']);
const STATES = new Set(['OBSERVED','COMPLETED_WITH_SUPPORT','NOT_OBSERVED','UNKNOWN']);
const { SUPPORTS } = require('./agent-policy.cjs');
const hash = data => createHash('sha256').update(JSON.stringify(data)).digest('hex');
const out = (status, reason, extra = {}) => Object.freeze({ status, reason, ...extra });
function exact(obj, required) {
  return obj && typeof obj === 'object' && Object.getPrototypeOf(obj) === Object.prototype &&
    Object.keys(obj).length === required.length && required.every(k => Object.hasOwn(obj, k));
}
function normalize(input) {
  if (!input || !ACTIONS.has(input.action) || !fixtureId(input.workspaceId) ||
      typeof input.idempotencyKey !== 'string' || !KEY.test(input.idempotencyKey) ||
      !SIGNAL.has(input.safetySignal)) return null;
  const common = { action: input.action, workspaceId: input.workspaceId,
    idempotencyKey: input.idempotencyKey, safetySignal: input.safetySignal };
  if (input.action === 'DELETE_DATA') {
    return exact(input, [...Object.keys(common), 'deletionScope']) && input.deletionScope === 'ALL_MY_DATA'
      ? { ...common, deletionScope: input.deletionScope } : null;
  }
  if (!exact(input, [...Object.keys(common), 'contextType','supportId','childDeclined','evidence']) ||
      !Object.hasOwn(SUPPORTS, input.contextType) || input.supportId !== SUPPORTS[input.contextType] ||
      typeof input.childDeclined !== 'boolean' || !Array.isArray(input.evidence) ||
      input.evidence.length < 1 || input.evidence.length > 8) return null;
  const evidence = [];
  for (const item of input.evidence) {
    if (!exact(item,['source','state','contextType','opportunityObserved']) ||
        !SOURCES.has(item.source) || !STATES.has(item.state) ||
        item.contextType !== input.contextType || typeof item.opportunityObserved !== 'boolean') return null;
    evidence.push({ source:item.source, state:item.state, contextType:item.contextType,
      opportunityObserved:item.opportunityObserved });
  }
  return { ...common, contextType:input.contextType,supportId:input.supportId,
    childDeclined:input.childDeclined,evidence };
}
function createSyntheticExecutor(filename, { clock = Date.now, checkpoint = () => {} } = {}) {
  const db = new DatabaseSync(filename);
  db.exec(`PRAGMA foreign_keys=ON; PRAGMA busy_timeout=1000;
    CREATE TABLE IF NOT EXISTS workspace (id TEXT PRIMARY KEY, actor TEXT NOT NULL, consent TEXT NOT NULL,
      version TEXT NOT NULL, epoch INTEGER NOT NULL, paused INTEGER NOT NULL, dispute INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS approval (id TEXT PRIMARY KEY, workspace TEXT NOT NULL REFERENCES workspace(id),
      actor TEXT NOT NULL, idem TEXT NOT NULL, digest TEXT NOT NULL, purpose TEXT NOT NULL, epoch INTEGER NOT NULL,
      version TEXT NOT NULL, expires INTEGER NOT NULL, policy TEXT NOT NULL, UNIQUE(workspace,idem));
    CREATE TABLE IF NOT EXISTS receipt (workspace TEXT NOT NULL, idem TEXT NOT NULL, digest TEXT NOT NULL,
      id TEXT NOT NULL UNIQUE, operation TEXT NOT NULL, PRIMARY KEY(workspace,idem));
    CREATE TABLE IF NOT EXISTS support (workspace TEXT NOT NULL, receipt TEXT PRIMARY KEY, support_id TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS fixture_doc (workspace TEXT NOT NULL, doc TEXT NOT NULL, PRIMARY KEY(workspace,doc));
    CREATE TABLE IF NOT EXISTS audit (seq INTEGER PRIMARY KEY AUTOINCREMENT, workspace TEXT NOT NULL,
      event TEXT NOT NULL, receipt TEXT, created INTEGER, policy TEXT NOT NULL);
    CREATE TABLE IF NOT EXISTS clock_floor (id INTEGER PRIMARY KEY CHECK(id=1), last_seen INTEGER NOT NULL);
    CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'append only'); END;
    CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'append only'); END;
    CREATE TRIGGER IF NOT EXISTS approval_no_update BEFORE UPDATE ON approval BEGIN SELECT RAISE(ABORT,'immutable'); END;`);
  const run = (sql,...args) => db.prepare(sql).run(...args);
  const get = (sql,...args) => db.prepare(sql).get(...args);
  const all = (sql,...args) => db.prepare(sql).all(...args);
  const now = () => {
    const t = clock();
    if (!Number.isSafeInteger(t) || t < 0 || t > 8640000000000000 - 900000) throw Error('INVALID_CLOCK');
    return t;
  };
  function approvalNow() {
    const t=now();
    const last=get('SELECT last_seen FROM clock_floor WHERE id=1');
    if(last && t<last.last_seen) throw Error('CLOCK_REGRESSION');
    run('INSERT INTO clock_floor VALUES(1,?) ON CONFLICT(id) DO UPDATE SET last_seen=excluded.last_seen',t);
    return t;
  }
  function controlTime() {
    try { const t=now();const last=get('SELECT last_seen FROM clock_floor WHERE id=1');
      return last && t<last.last_seen?null:t;
    } catch { return null; }
  }
  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }
  function actorFor(principal, workspaceId) {
    // Caller is a trusted fixture auth adapter; never accept this as HTTP JSON.
    if (!principal || principal.authenticated !== true || principal.role !== 'PARENT' ||
        principal.pilotAllowed !== true || !fixtureId(principal.id) ||
        principal.workspaceId !== workspaceId || !fixtureId(workspaceId)) return null;
    return get('SELECT * FROM workspace WHERE id=? AND actor=?', workspaceId,principal.id);
  }
  function audit(w,event,receipt,t) {
    run('INSERT INTO audit(workspace,event,receipt,created,policy) VALUES(?,?,?,?,?)',
      w.id,event,receipt,t,POLICY_VERSION);
  }
  function authority(w,t,request,approval) {
    const result = { principal:{ authenticated:true, role:'PARENT',id:w.actor,workspaceId:w.id,
      workspaceAuthorized:true,pilotAllowed:true },
      consent:{ serverVerified:true,status:w.consent,version:w.version,purposes:['TRACKER'] },
      guardianDispute:!!w.dispute,agentPaused:!!w.paused,serverNow:t===null?undefined:new Date(t).toISOString() };
    if (approval) result.approval = {
      verifiedByServer:true, actorId:w.actor, actorRole:'PARENT',workspaceId:w.id,
      action:request.action,purpose:approval.purpose,consentVersion:approval.version,
      contextType:request.contextType,supportId:request.supportId,deletionScope:request.deletionScope,
      idempotencyKey:request.idempotencyKey,expiresAt:new Date(approval.expires).toISOString()
    };
    return result;
  }
  function seedFixture({workspaceId,actorId,consent='ACTIVE',version='fixture-v1',dispute=false}) {
    if (!fixtureId(workspaceId) || !fixtureId(actorId) || !CON.has(consent) || !fixtureId(version) ||
        typeof dispute !== 'boolean') throw Error('FIXTURE_ONLY');
    tx(() => {
      run('INSERT INTO workspace VALUES(?,?,?,?,0,0,?)',workspaceId,actorId,consent,version,Number(dispute));
      run('INSERT INTO fixture_doc VALUES(?,?)',workspaceId,'fixture-record');
    });
  }
  function approve(principal,input) {
    const request=normalize(input);
    if (!request) return out('BLOCKED','INVALID_REQUEST');
    return tx(() => {
      const w=actorFor(principal,request.workspaceId);
      if (!w) return out('BLOCKED','PARENT_AUTH_REQUIRED');
      const t=approvalNow();
      const d=evaluate(request,authority(w,t,request));
      if (d.status !== 'PENDING_APPROVAL') return d;
      if (get('SELECT id FROM receipt WHERE workspace=? AND idem=?',w.id,request.idempotencyKey))
        return out('BLOCKED','IDEMPOTENCY_KEY_ALREADY_USED');
      const digest=hash(request);
      const reserved=get('SELECT * FROM approval WHERE workspace=? AND idem=?',w.id,request.idempotencyKey);
      if (reserved) {
        if (reserved.digest!==digest) return out('BLOCKED','IDEMPOTENCY_CONFLICT');
        if (reserved.expires<=t || reserved.epoch!==w.epoch || reserved.version!==w.version)
          return out('BLOCKED','EXPIRED_KEY_USE_NEW_REQUEST');
        return out('APPROVED','EXISTING_FIXTURE_APPROVAL',{approvalId:reserved.id,expiresAt:reserved.expires});
      }
      const id=randomUUID(), expires=t+5*60*1000;
      const purpose=request.action==='DELETE_DATA'?'DATA_RIGHTS':'TRACKER';
      run('INSERT INTO approval VALUES(?,?,?,?,?,?,?,?,?,?)',id,w.id,w.actor,request.idempotencyKey,digest,purpose,w.epoch,w.version,expires,POLICY_VERSION);
      audit(w,'APPROVAL_ISSUED',null,t);
      return out('APPROVED','FIXTURE_APPROVAL_ISSUED',{approvalId:id,expiresAt:expires});
    });
  }
  function execute(principal,input,approvalId) {
    const request=normalize(input);
    if (!request) return out('BLOCKED','INVALID_REQUEST');
    return tx(() => {
      const w=actorFor(principal,request.workspaceId);
      if (!w) return out('BLOCKED','PARENT_AUTH_REQUIRED');
      const t=approvalNow(), digest=hash(request);
      // Safety/withdrawal/revocation applied before returning any replay receipt.
      const preview=evaluate(request,authority(w,t,request));
      if (preview.status !== 'PENDING_APPROVAL') return preview;
      const existing=get('SELECT * FROM receipt WHERE workspace=? AND idem=?',w.id,request.idempotencyKey);
      if (existing) return existing.digest===digest
        ? out('REPLAY','ALREADY_COMMITTED',{receiptId:existing.id})
        : out('BLOCKED','IDEMPOTENCY_CONFLICT');
      if (typeof approvalId!=='string' || !/^[0-9a-f-]{36}$/.test(approvalId)) return out('PENDING_APPROVAL','MISSING_APPROVAL');
      const a=get('SELECT * FROM approval WHERE id=? AND workspace=? AND actor=?',approvalId,w.id,w.actor);
      if (!a || a.digest!==digest || a.epoch!==w.epoch || a.version!==w.version || a.policy!==POLICY_VERSION || a.expires<=t)
        return out('BLOCKED','STALE_OR_MISMATCHED_APPROVAL');
      const d=evaluate(request,authority(w,t,request,a));
      if (d.status!=='ALLOWED') return d;
      const receiptId=randomUUID();
      // One database transaction: on failure neither the approval nor an action is lost.
      run('DELETE FROM approval WHERE id=?',a.id);
      checkpoint('after-consume');
      run('INSERT INTO receipt VALUES(?,?,?,?,?)',w.id,request.idempotencyKey,digest,receiptId,request.action);
      if (request.action==='EXECUTE_SUPPORT') {
        // Internal adult-facing availability marker; no delivery and no child-facing content.
        run('INSERT INTO support VALUES(?,?,?)',w.id,receiptId,request.supportId);
      } else {
        run('DELETE FROM fixture_doc WHERE workspace=?',w.id);
        run('DELETE FROM support WHERE workspace=?',w.id);
        run('DELETE FROM approval WHERE workspace=?',w.id);
        run("UPDATE workspace SET consent='WITHDRAWN',paused=1,epoch=epoch+1 WHERE id=?",w.id);
      }
      checkpoint('after-effect');
      audit(w,request.action==='EXECUTE_SUPPORT'?'SUPPORT_MARKER_COMMITTED':'FIXTURE_DOCS_DELETED',receiptId,t);
      checkpoint('after-audit');
      return out('COMMITTED','SYNTHETIC_TRANSACTION_ONLY',{receiptId});
    });
  }
  function control(principal,workspaceId,action) {
    if (!CONTROLS.has(action)) return out('BLOCKED','INVALID_CONTROL');
    return tx(() => {
      const w=actorFor(principal,workspaceId);
      if (!w) return out('BLOCKED','PARENT_AUTH_REQUIRED');
      const t=controlTime();
      const d=evaluate({workspaceId,action},authority(w,t,{action}));
      if(d.status!=='ALLOWED') return d;
      const paused=action==='RESUME_AGENT'?0:1;
      const consent=action==='WITHDRAW_CONSENT'?'WITHDRAWN':w.consent;
      run('UPDATE workspace SET paused=?,consent=?,epoch=epoch+1 WHERE id=?',paused,consent,w.id);
      run('DELETE FROM approval WHERE workspace=?',w.id);
      run('DELETE FROM support WHERE workspace=?',w.id);
      audit(w,action,null,t);
      return out('COMMITTED','SYNTHETIC_CONTROL_ONLY');
    });
  }
  function safetyHandoff(principal,workspaceId,signal) {
    // Independent of evidence/approval shape, consent or pause. No record persisted.
    if (!SIGNAL.has(signal)||signal==='NONE') return out('NO_ACTION','NO_SAFETY_HANDOFF');
    const w=actorFor(principal,workspaceId);
    if (!w) return out('BLOCKED','PARENT_AUTH_REQUIRED');
    return evaluate({action:'VIEW_PLAN',workspaceId,safetySignal:signal},authority(w,null,{}));
  }
  function reconsentFixture(workspaceId,version) {
    if (!fixtureId(workspaceId)||!fixtureId(version)) throw Error('FIXTURE_ONLY');
    tx(() => {
      const w=get('SELECT * FROM workspace WHERE id=?',workspaceId);
      if (!w) throw Error('UNKNOWN_FIXTURE');
      const t=controlTime();
      run("UPDATE workspace SET consent='ACTIVE',version=?,paused=1,epoch=epoch+1 WHERE id=?",version,workspaceId);
      run('DELETE FROM approval WHERE workspace=?',workspaceId);
      audit(w,'FIXTURE_RECONSENT',null,t);
    });
  }
  function inspectFixture(workspaceId) {
    if (!fixtureId(workspaceId)) throw Error('FIXTURE_ONLY');
    return {
      workspace:get('SELECT * FROM workspace WHERE id=?',workspaceId),
      approvals:all('SELECT id,purpose,epoch FROM approval WHERE workspace=?',workspaceId),
      receipts:all('SELECT id,operation FROM receipt WHERE workspace=?',workspaceId),
      supports:all('SELECT support_id,receipt FROM support WHERE workspace=?',workspaceId),
      documents:all('SELECT doc FROM fixture_doc WHERE workspace=?',workspaceId),
      audit:all('SELECT event,receipt,policy FROM audit WHERE workspace=? ORDER BY seq',workspaceId)
    };
  }
  return Object.freeze({seedFixture,approve,execute,control,safetyHandoff,reconsentFixture,inspectFixture,close:()=>db.close()});
}
module.exports=Object.freeze({createSyntheticExecutor});
