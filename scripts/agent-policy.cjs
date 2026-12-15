'use strict';

/**
 * BEH4VIOR successor 4/15: deterministic, parent-only policy kernel.
 *
 * CANDIDATE ONLY: this module is deliberately not imported by server.js, app
 * scripts, or deployed routes. It does not persist, send, score, diagnose,
 * generate child-facing text, or grant permissions. Inputs under "authority"
 * MUST be resolved by trusted server code, never copied from a request body.
 */
const POLICY_VERSION = 'candidate-2026-12-15';

const BLOCKED_ACTIONS = new Set([
  'DIAGNOSE', 'CLASSIFY_CHILD', 'PUNISH', 'DISCIPLINE', 'RANK_CHILDREN',
  'MONITOR_PRIVATE_MESSAGES', 'FACE_EMOTION_INFERENCE', 'PHOTO_SCORE',
  'COERCE_LEARNING', 'RESTRICT_EDUCATIONAL_ACTIVITY',
  'CHANGE_SCREEN_TIME', 'RUN_EXTERNAL_AI', 'SHARE_SCHOOL_REPORT',
  'INVITE_TEACHER', 'CHANGE_ACCESS'
]);

const ALLOWED_ACTIONS = new Set([
  'PAUSE_AGENT', 'WITHDRAW_CONSENT', 'EXPORT_DATA', 'DELETE_DATA',
  'VIEW_PLAN', 'SHOW_ACTIVITY', 'RECORD_OBSERVATION',
  'SUMMARIZE_OBSERVATIONS', 'PROPOSE_GOAL', 'PROPOSE_SUPPORT',
  'EXECUTE_SUPPORT', 'RESUME_AGENT'
]);

const SUPPORTS = Object.freeze({
  TRANSITION: 'VISUAL_PREVIEW',
  TASK_INITIATION: 'SMALL_STEPS',
  HELP_REQUEST: 'HELP_PROMPT',
  TURN_TAKING: 'TURN_TAKING_SCRIPT',
  SENSORY_LOAD: 'VOLUNTARY_QUIET_CHOICE',
  CHOICE: 'TWO_ACCEPTABLE_OPTIONS'
});

const VALID_SOURCES = new Set([
  'PARENT_DIRECT', 'PARENT_ENTERED_SCHOOL_SHEET'
]);
const VALID_EVIDENCE_STATES = new Set([
  'OBSERVED', 'COMPLETED_WITH_SUPPORT', 'NOT_OBSERVED', 'UNKNOWN'
]);
const SAFETY_SIGNALS = new Set([
  'NONE', 'IMMEDIATE_DANGER', 'HARM_DISCLOSURE',
  'THREAT_TO_ANOTHER', 'SAFEGUARDING_CONCERN'
]);
const CHILD_FACING = new Set([
  'SHOW_ACTIVITY', 'PROPOSE_GOAL', 'PROPOSE_SUPPORT', 'EXECUTE_SUPPORT'
]);
const PLANNING = new Set([
  'PROPOSE_GOAL', 'PROPOSE_SUPPORT', 'EXECUTE_SUPPORT'
]);

function decision(status, reason, extra) {
  return Object.freeze({
    status,
    reason,
    policyVersion: POLICY_VERSION,
    ...(extra || {})
  });
}
const deny = reason => decision('BLOCKED', reason);
const noAction = reason => decision('NO_ACTION', reason);

function validApproval(request, authority, purpose) {
  const approval = authority.approval;
  const principal = authority.principal;
  if (!approval || approval.verifiedByServer !== true) return false;
  if (!principal || !principal.id || approval.actorId !== principal.id) return false;
  if (approval.actorRole !== 'PARENT') return false;
  if (approval.workspaceId !== principal.workspaceId) return false;
  if (approval.action !== request.action || approval.purpose !== purpose) return false;
  if (purpose === 'TRACKER') {
    if (!authority.consent || approval.consentVersion !== authority.consent.version) return false;
    if (approval.contextType !== request.contextType || approval.supportId !== request.supportId) return false;
  }
  if (purpose === 'DATA_RIGHTS') {
    if (request.deletionScope !== 'ALL_MY_DATA' || approval.deletionScope !== request.deletionScope) return false;
  }
  if (typeof request.idempotencyKey !== 'string' ||
      request.idempotencyKey.length < 12 ||
      request.idempotencyKey.length > 128 ||
      approval.idempotencyKey !== request.idempotencyKey) return false;

  // Expiry is supplied by the server-side approval store and clock, never the client.
  const now = Date.parse(authority.serverNow);
  const expiresAt = Date.parse(approval.expiresAt);
  if (!Number.isFinite(now) || !Number.isFinite(expiresAt)) return false;
  if (expiresAt <= now || expiresAt > now + 15 * 60 * 1000) return false;
  return true;
}

function validEvidence(evidence, contextType) {
  if (!Array.isArray(evidence) || evidence.length === 0) return 'INSUFFICIENT_EVIDENCE';
  if (evidence.length > 8) return 'EVIDENCE_LIMIT';
  for (const item of evidence) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return 'INVALID_EVIDENCE';
    if (!VALID_SOURCES.has(item.source)) return 'UNVERIFIED_SOURCE';
    if (!VALID_EVIDENCE_STATES.has(item.state)) return 'INVALID_EVIDENCE';
    if (item.contextType !== contextType) return 'CONFLICTING_CONTEXT';
    if (typeof item.opportunityObserved !== 'boolean') return 'UNKNOWN_OPPORTUNITY';
  }
  if (evidence.some(e => !e.opportunityObserved || e.state === 'NOT_OBSERVED')) {
    return 'NO_OPPORTUNITY';
  }
  const states = new Set(evidence.map(e => e.state));
  if (states.has('UNKNOWN')) return 'INSUFFICIENT_EVIDENCE';
  if (states.has('OBSERVED') && states.has('COMPLETED_WITH_SUPPORT')) {
    return 'CONFLICTING_REPORTS';
  }
  return null;
}

/**
 * evaluate(request, authority) -> minimal policy decision.
 * The policy cannot attest to the accuracy of authority: the caller must
 * derive identity, consent, workspace rights, approvals and time on the server.
 */
function evaluate(request, authority) {
  if (!request || typeof request !== 'object' || Array.isArray(request)) {
    return deny('INVALID_REQUEST');
  }
  if (!authority || typeof authority !== 'object' || Array.isArray(authority)) {
    return deny('UNTRUSTED_AUTHORITY');
  }
  const action = request.action;
  if (BLOCKED_ACTIONS.has(action)) return deny('PROHIBITED_ACTION');
  if (!ALLOWED_ACTIONS.has(action)) return deny('UNSUPPORTED_ACTION');

  const principal = authority.principal;
  if (!principal || principal.authenticated !== true ||
      principal.role !== 'PARENT' || typeof principal.id !== 'string' ||
      !principal.id || typeof principal.workspaceId !== 'string' ||
      !principal.workspaceId || principal.workspaceAuthorized !== true ||
      principal.pilotAllowed !== true) {
    return deny('PARENT_AUTH_REQUIRED');
  }
  if (request.workspaceId !== principal.workspaceId) {
    return deny('CROSS_WORKSPACE');
  }

  // These controls must remain available even when consent is withdrawn.
  if (action === 'PAUSE_AGENT') return decision('ALLOWED', 'HUMAN_PAUSE');
  if (action === 'WITHDRAW_CONSENT') return decision('ALLOWED', 'CONSENT_WITHDRAWAL');

  // Emergency handoff is non-persisting and outranks consent, pause and child refusal.
  const signal = request.safetySignal === undefined ? 'NONE' : request.safetySignal;
  if (!SAFETY_SIGNALS.has(signal)) return noAction('UNKNOWN_SAFETY_SIGNAL');
  if (signal === 'IMMEDIATE_DANGER') {
    return decision('HUMAN_EMERGENCY', 'IMMEDIATE_DANGER');
  }
  if (signal !== 'NONE') {
    return decision('HUMAN_REVIEW', 'SAFEGUARDING_HANDOFF');
  }

  if (authority.guardianDispute === true) {
    return decision('HUMAN_REVIEW', 'GUARDIAN_AUTHORITY_DISPUTE');
  }
  if (action === 'EXPORT_DATA') return decision('ALLOWED', 'ACCOUNT_DATA_RIGHT');
  if (action === 'DELETE_DATA') {
    return validApproval(request, authority, 'DATA_RIGHTS')
      ? decision('ALLOWED', 'VERIFIED_DELETION_REQUEST')
      : decision('PENDING_APPROVAL', 'CONFIRM_DELETION');
  }

  // Do not infer fresh consent from login or from a client-side checkbox.
  const consent = authority.consent;
  if (!consent || consent.serverVerified !== true ||
      consent.status !== 'ACTIVE' || typeof consent.version !== 'string' ||
      !consent.version || !Array.isArray(consent.purposes) ||
      !consent.purposes.includes('TRACKER')) {
    return deny('TRACKER_CONSENT_REQUIRED');
  }

  if (authority.agentPaused === true && action !== 'RESUME_AGENT') {
    return noAction('AGENT_PAUSED');
  }
  if (CHILD_FACING.has(action) && request.childDeclined === true) {
    return noAction('CHILD_DECLINED');
  }

  if (action === 'RESUME_AGENT') {
    return decision('ALLOWED', 'PARENT_RESTART');
  }
  if (action === 'SHOW_ACTIVITY') {
    return decision('ALLOWED', 'LEARNING_UNCONDITIONAL');
  }
  if (action === 'VIEW_PLAN' || action === 'SUMMARIZE_OBSERVATIONS') {
    return decision('ALLOWED', 'DESCRIPTIVE_ONLY');
  }
  if (action === 'RECORD_OBSERVATION') {
    if (!VALID_SOURCES.has(request.source)) return deny('UNVERIFIED_SOURCE');
    if (typeof request.opportunityObserved !== 'boolean') return deny('UNKNOWN_OPPORTUNITY');
    if (!request.opportunityObserved && request.scoredOutcome !== undefined) {
      return deny('NO_SCORE_WITHOUT_OPPORTUNITY');
    }
    return decision('ALLOWED', 'PARENT_OBSERVATION_ONLY');
  }

  if (PLANNING.has(action)) {
    if (!Object.hasOwn(SUPPORTS, request.contextType)) {
      return noAction('UNSUPPORTED_CONTEXT');
    }
    const evidenceError = validEvidence(request.evidence, request.contextType);
    if (evidenceError === 'CONFLICTING_REPORTS' || evidenceError === 'CONFLICTING_CONTEXT') {
      return decision('HUMAN_REVIEW', evidenceError);
    }
    if (evidenceError) return noAction(evidenceError);
    const supportId = SUPPORTS[request.contextType];
    if (action !== 'EXECUTE_SUPPORT') {
      return decision('PENDING_APPROVAL', 'PARENT_REVIEW_REQUIRED', { supportId });
    }
    if (request.supportId !== supportId) return deny('SUPPORT_MISMATCH');
    if (!validApproval(request, authority, 'TRACKER')) {
      return decision('PENDING_APPROVAL', 'VERIFY_SUPPORT_APPROVAL', { supportId });
    }
    // Still only an authorization decision: no child-facing action occurs here.
    return decision('ALLOWED', 'VERIFIED_SUPPORT_APPROVAL', { supportId });
  }
  return deny('UNSUPPORTED_ACTION');
}

module.exports = Object.freeze({
  POLICY_VERSION,
  SUPPORTS,
  // Public snapshots, not mutable references to the internal enforcement sets.
  BLOCKED_ACTIONS: Object.freeze([...BLOCKED_ACTIONS]),
  ALLOWED_ACTIONS: Object.freeze([...ALLOWED_ACTIONS]),
  evaluate
});
