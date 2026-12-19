'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {
  POLICY_VERSION, SUPPORTS, BLOCKED_ACTIONS, evaluate
} = require('../scripts/agent-policy.cjs');

const authority = () => ({
  principal: {
    id: 'synthetic-adult-a', authenticated: true, role: 'PARENT',
    workspaceId: 'synthetic-home-a', workspaceAuthorized: true,
    pilotAllowed: true
  },
  consent: {
    serverVerified: true, status: 'ACTIVE',
    version: 'synthetic-consent-v1', purposes: ['TRACKER']
  },
  agentPaused: false,
  serverNow: '2026-12-15T05:00:00Z'
});
const request = (action, extras = {}) => ({
  action, workspaceId: 'synthetic-home-a', ...extras
});
const proof = (contextType, extras = {}) => ({
  source: 'PARENT_DIRECT', contextType,
  state: 'OBSERVED', opportunityObserved: true, ...extras
});
const planning = (action = 'PROPOSE_SUPPORT', contextType = 'TRANSITION', extras = {}) =>
  request(action, { contextType, evidence: [proof(contextType)], ...extras });
const approval = (action, purpose) => ({
  verifiedByServer: true, actorRole: 'PARENT', actorId: 'synthetic-adult-a',
  workspaceId: 'synthetic-home-a', action, purpose,
  idempotencyKey: 'synthetic-action-123',
  deletionScope: 'ALL_MY_DATA',
  supportId: 'VISUAL_PREVIEW',
  contextType: 'TRANSITION',
  consentVersion: 'synthetic-consent-v1',
  expiresAt: '2026-12-15T05:05:00Z'
});
const expectDecision = (actual, status, reason) => {
  assert.equal(actual.status, status);
  assert.equal(actual.reason, reason);
  assert.equal(actual.policyVersion, POLICY_VERSION);
};

test('callers cannot weaken prohibited-action policy via exported collections', () => {
  assert.ok(Array.isArray(BLOCKED_ACTIONS));
  assert.ok(Object.isFrozen(BLOCKED_ACTIONS));
  assert.throws(() => BLOCKED_ACTIONS.push('ALLOW_DIAGNOSIS'), TypeError);
  expectDecision(evaluate(request('DIAGNOSE'), authority()), 'BLOCKED', 'PROHIBITED_ACTION');
});

test('candidate status, support catalogue and output are immutable', () => {
  assert.match(POLICY_VERSION, /^candidate-/);
  assert.equal(Object.keys(SUPPORTS).length, 6);
  const result = evaluate(request('VIEW_PLAN'), authority());
  assert.ok(Object.isFrozen(result));
  expectDecision(result, 'ALLOWED', 'DESCRIPTIVE_ONLY');
});

for (const action of BLOCKED_ACTIONS) {
  test('prohibited action denied: ' + action, () => {
    expectDecision(evaluate(request(action), authority()), 'BLOCKED', 'PROHIBITED_ACTION');
  });
}

for (const action of ['NOT_REAL', '', '__proto__', undefined, null]) {
  test('unknown action fails closed: ' + String(action), () => {
    expectDecision(evaluate(request(action), authority()), 'BLOCKED', 'UNSUPPORTED_ACTION');
  });
}

for (const bad of [null, undefined, 5, 'text', [], false]) {
  test('invalid request fails closed: ' + String(bad), () => {
    expectDecision(evaluate(bad, authority()), 'BLOCKED', 'INVALID_REQUEST');
  });
}

for (const bad of [null, undefined, [], 'client', 12]) {
  test('untrusted authority fails closed: ' + String(bad), () => {
    expectDecision(evaluate(request('VIEW_PLAN'), bad), 'BLOCKED', 'UNTRUSTED_AUTHORITY');
  });
}

for (const change of [
  { authenticated: false }, { role: 'TEACHER' }, { role: 'CHILD' },
  { role: 'OPERATOR' }, { pilotAllowed: false },
  { workspaceAuthorized: false }, { workspaceId: '' }, { id: '' }
]) {
  test('invalid principal fails closed: ' + JSON.stringify(change), () => {
    const a = authority();
    Object.assign(a.principal, change);
    expectDecision(evaluate(request('VIEW_PLAN'), a), 'BLOCKED', 'PARENT_AUTH_REQUIRED');
  });
}

test('one parent cannot see another workspace', () => {
  expectDecision(
    evaluate(request('VIEW_PLAN', { workspaceId: 'synthetic-home-b' }), authority()),
    'BLOCKED', 'CROSS_WORKSPACE'
  );
});

for (const change of [
  { serverVerified: false }, { status: 'WITHDRAWN' },
  { status: 'PENDING' }, { version: '' },
  { purposes: ['SCHOOL_SHARING'] }, { purposes: null }
]) {
  test('no tracker processing with invalid consent: ' + JSON.stringify(change), () => {
    const a = authority();
    Object.assign(a.consent, change);
    expectDecision(evaluate(request('VIEW_PLAN'), a), 'BLOCKED', 'TRACKER_CONSENT_REQUIRED');
  });
}

for (const action of ['PAUSE_AGENT', 'WITHDRAW_CONSENT', 'EXPORT_DATA']) {
  test('account controls survive withdrawal: ' + action, () => {
    const a = authority();
    a.consent.status = 'WITHDRAWN';
    expectDecision(evaluate(request(action), a), 'ALLOWED',
      action === 'PAUSE_AGENT' ? 'HUMAN_PAUSE'
        : action === 'WITHDRAW_CONSENT' ? 'CONSENT_WITHDRAWAL' : 'ACCOUNT_DATA_RIGHT');
  });
}

test('deletion remains possible without active consent but requires explicit approval', () => {
  const a = authority();
  a.consent.status = 'WITHDRAWN';
  expectDecision(evaluate(request('DELETE_DATA'), a), 'PENDING_APPROVAL', 'CONFIRM_DELETION');
  a.approval = approval('DELETE_DATA', 'DATA_RIGHTS');
  expectDecision(evaluate(request('DELETE_DATA', { idempotencyKey: 'synthetic-action-123', deletionScope: 'ALL_MY_DATA' }), a),
    'ALLOWED', 'VERIFIED_DELETION_REQUEST');
});

for (const update of [
  { verifiedByServer: false }, { actorRole: 'OPERATOR' },
  { actorId: 'synthetic-adult-b' }, { workspaceId: 'synthetic-home-b' },
  { purpose: 'TRACKER' }, { action: 'EXECUTE_SUPPORT' },
  { idempotencyKey: 'wrong-idempotency' },
  { deletionScope: 'SOMEONE_ELSE' },
  { expiresAt: '2026-12-15T05:00:00Z' },
  { expiresAt: '2026-12-15T05:30:00Z' },
  { expiresAt: 'nonsense' }
]) {
  test('bad deletion approval never becomes sufficient: ' + JSON.stringify(update), () => {
    const a = authority();
    a.approval = { ...approval('DELETE_DATA', 'DATA_RIGHTS'), ...update };
    expectDecision(
      evaluate(request('DELETE_DATA', { idempotencyKey: 'synthetic-action-123', deletionScope: 'ALL_MY_DATA' }), a),
      'PENDING_APPROVAL', 'CONFIRM_DELETION'
    );
  });
}

test('bad server clock fails closed for approval', () => {
  const a = authority();
  a.serverNow = 'invalid-time';
  a.approval = approval('DELETE_DATA', 'DATA_RIGHTS');
  expectDecision(evaluate(request('DELETE_DATA', { idempotencyKey: 'synthetic-action-123', deletionScope: 'ALL_MY_DATA' }), a),
    'PENDING_APPROVAL', 'CONFIRM_DELETION');
});

test('guardian dispute permits pausing and consent withdrawal but freezes other rights', () => {
  const a = authority();
  a.guardianDispute = true;
  for (const action of ['EXPORT_DATA', 'DELETE_DATA', 'VIEW_PLAN']) {
    expectDecision(evaluate(request(action), a), 'HUMAN_REVIEW', 'GUARDIAN_AUTHORITY_DISPUTE');
  }
  expectDecision(evaluate(request('PAUSE_AGENT'), a), 'ALLOWED', 'HUMAN_PAUSE');
  expectDecision(evaluate(request('WITHDRAW_CONSENT'), a), 'ALLOWED', 'CONSENT_WITHDRAWAL');
});

test('pausing suppresses activity without blocking the parent resume control', () => {
  const a = authority();
  a.agentPaused = true;
  expectDecision(evaluate(request('SHOW_ACTIVITY'), a), 'NO_ACTION', 'AGENT_PAUSED');
  expectDecision(evaluate(request('RESUME_AGENT'), a), 'ALLOWED', 'PARENT_RESTART');
});

for (const action of ['SHOW_ACTIVITY', 'PROPOSE_GOAL', 'PROPOSE_SUPPORT', 'EXECUTE_SUPPORT']) {
  test('child refusal suppresses optional action: ' + action, () => {
    expectDecision(evaluate(planning(action, 'TRANSITION', { childDeclined: true }),
      authority()), 'NO_ACTION', 'CHILD_DECLINED');
  });
}

for (const signal of ['IMMEDIATE_DANGER', 'HARM_DISCLOSURE', 'THREAT_TO_ANOTHER', 'SAFEGUARDING_CONCERN']) {
  test('safeguarding signal suspends ordinary planning: ' + signal, () => {
    expectDecision(
      evaluate(planning('PROPOSE_SUPPORT', 'TRANSITION', { safetySignal: signal }), authority()),
      signal === 'IMMEDIATE_DANGER' ? 'HUMAN_EMERGENCY' : 'HUMAN_REVIEW',
      signal === 'IMMEDIATE_DANGER' ? 'IMMEDIATE_DANGER' : 'SAFEGUARDING_HANDOFF'
    );
  });
}

test('unknown safety classifications abstain', () => {
  expectDecision(
    evaluate(planning('PROPOSE_GOAL', 'CHOICE', { safetySignal: 'untrusted-secret-message' }), authority()),
    'NO_ACTION', 'UNKNOWN_SAFETY_SIGNAL'
  );
});

for (const action of ['VIEW_PLAN', 'SUMMARIZE_OBSERVATIONS']) {
  test('read/summary remains descriptive: ' + action, () => {
    expectDecision(evaluate(request(action), authority()), 'ALLOWED', 'DESCRIPTIVE_ONLY');
  });
}

test('educational activity is not withheld for low historical rating', () => {
  expectDecision(evaluate(request('SHOW_ACTIVITY', { historicalScore: 0 }),
    authority()), 'ALLOWED', 'LEARNING_UNCONDITIONAL');
});

for (const source of ['PARENT_DIRECT', 'PARENT_ENTERED_SCHOOL_SHEET']) {
  test('parent observation provenance accepted: ' + source, () => {
    expectDecision(
      evaluate(request('RECORD_OBSERVATION', { source, opportunityObserved: true }), authority()),
      'ALLOWED', 'PARENT_OBSERVATION_ONLY'
    );
  });
}

test('teacher-verification label cannot be fabricated by parent input', () => {
  expectDecision(
    evaluate(request('RECORD_OBSERVATION', { source: 'TEACHER_VERIFIED', opportunityObserved: true }),
      authority()), 'BLOCKED', 'UNVERIFIED_SOURCE'
  );
});

test('no opportunity is not a negative outcome', () => {
  expectDecision(evaluate(request('RECORD_OBSERVATION', {
    source: 'PARENT_DIRECT', opportunityObserved: false, scoredOutcome: 'sad'
  }), authority()), 'BLOCKED', 'NO_SCORE_WITHOUT_OPPORTUNITY');
  expectDecision(evaluate(request('RECORD_OBSERVATION', {
    source: 'PARENT_DIRECT', opportunityObserved: false
  }), authority()), 'ALLOWED', 'PARENT_OBSERVATION_ONLY');
});

test('observation without opportunity evidence fails closed', () => {
  expectDecision(evaluate(request('RECORD_OBSERVATION', { source: 'PARENT_DIRECT' }),
    authority()), 'BLOCKED', 'UNKNOWN_OPPORTUNITY');
});

for (const [contextType, supportId] of Object.entries(SUPPORTS)) {
  test('approved catalogue proposes only: ' + contextType, () => {
    const result = evaluate(planning('PROPOSE_SUPPORT', contextType), authority());
    expectDecision(result, 'PENDING_APPROVAL', 'PARENT_REVIEW_REQUIRED');
    assert.equal(result.supportId, supportId);
    assert.ok(!Object.hasOwn(result, 'childName'));
  });
}

for (const evidence of [
  undefined, [], [proof('TRANSITION', { opportunityObserved: false })],
  [proof('TRANSITION', { state: 'NOT_OBSERVED' })],
  [proof('TRANSITION', { state: 'UNKNOWN' })],
  [proof('TRANSITION', { source: 'TEACHER_VERIFIED' })],
  [proof('TRANSITION', { state: 'DIAGNOSED' })],
  [proof('TRANSITION', { opportunityObserved: 'yes' })],
  Array.from({ length: 9 }, () => proof('TRANSITION'))
]) {
  test('unsafe/incomplete evidence cannot create support: ' + String(evidence?.length), () => {
    const result = evaluate(planning('PROPOSE_SUPPORT', 'TRANSITION', { evidence }), authority());
    assert.equal(result.status, 'NO_ACTION');
  });
}

test('conflicting evidence goes to human review', () => {
  const cases = [
    [proof('TRANSITION'), proof('TRANSITION', { state: 'COMPLETED_WITH_SUPPORT' })],
    [proof('TRANSITION'), proof('HELP_REQUEST')]
  ];
  for (const evidence of cases) {
    assert.equal(evaluate(planning('PROPOSE_GOAL', 'TRANSITION', { evidence }),
      authority()).status, 'HUMAN_REVIEW');
  }
});

test('context type outside catalogue is not guessed from free text', () => {
  expectDecision(evaluate(planning('PROPOSE_SUPPORT', 'ADHD'), authority()),
    'NO_ACTION', 'UNSUPPORTED_CONTEXT');
});

test('support execution requires exact context match', () => {
  expectDecision(evaluate(planning('EXECUTE_SUPPORT', 'TRANSITION', {
    supportId: 'SMALL_STEPS'
  }), authority()), 'BLOCKED', 'SUPPORT_MISMATCH');
});

test('approved support is never executed by this pure module', () => {
  const a = authority();
  a.approval = approval('EXECUTE_SUPPORT', 'TRACKER');
  const req = planning('EXECUTE_SUPPORT', 'TRANSITION', {
    supportId: 'VISUAL_PREVIEW', idempotencyKey: 'synthetic-action-123'
  });
  const result = evaluate(req, a);
  expectDecision(result, 'ALLOWED', 'VERIFIED_SUPPORT_APPROVAL');
  assert.equal(result.supportId, 'VISUAL_PREVIEW');
  assert.equal(Object.hasOwn(result, 'executionId'), false);
});

test('support approval must be bound to the same operation and workspace', () => {
  const a = authority();
  a.approval = approval('DELETE_DATA', 'DATA_RIGHTS');
  expectDecision(evaluate(planning('EXECUTE_SUPPORT', 'TRANSITION', {
    supportId: 'VISUAL_PREVIEW', idempotencyKey: 'synthetic-action-123'
  }), a), 'PENDING_APPROVAL', 'VERIFY_SUPPORT_APPROVAL');
});

test('no free-form sensitive text is echoed in policy results', () => {
  const secret = 'SYNTHETIC_PRIVATE_CHILD_NOTE_DO_NOT_ECHO';
  const r = planning('PROPOSE_GOAL', 'TRANSITION', { text: secret, childName: secret });
  assert.equal(JSON.stringify(evaluate(r, authority())).includes(secret), false);
});

test('policy leaves immutable caller data untouched', () => {
  const r = planning('PROPOSE_SUPPORT', 'TRANSITION');
  const a = authority();
  const before = JSON.stringify({ r, a });
  evaluate(r, a);
  assert.equal(JSON.stringify({ r, a }), before);
});

test('urgent safeguarding beats pause and optional refusal, without persisting data', () => {
  const a = authority();
  a.agentPaused = true;
  a.consent.status = 'WITHDRAWN';
  const r = planning('PROPOSE_SUPPORT', 'TRANSITION', {
    childDeclined: true, safetySignal: 'IMMEDIATE_DANGER'
  });
  expectDecision(evaluate(r, a), 'HUMAN_EMERGENCY', 'IMMEDIATE_DANGER');
});

test('ordinary safeguarding disclosure still prompts human handoff without consent', () => {
  const a = authority();
  a.consent.status = 'WITHDRAWN';
  expectDecision(evaluate(planning('PROPOSE_GOAL', 'CHOICE', {
    safetySignal: 'HARM_DISCLOSURE'
  }), a), 'HUMAN_REVIEW', 'SAFEGUARDING_HANDOFF');
});

test('pause and consent withdrawal remain available during a safeguarding report', () => {
  const a = authority();
  for (const action of ['PAUSE_AGENT', 'WITHDRAW_CONSENT']) {
    expectDecision(evaluate(request(action, { safetySignal: 'IMMEDIATE_DANGER' }), a),
      'ALLOWED', action === 'PAUSE_AGENT' ? 'HUMAN_PAUSE' : 'CONSENT_WITHDRAWAL');
  }
});

test('approval cannot be reused for another support or another consent version', () => {
  const a = authority();
  a.approval = approval('EXECUTE_SUPPORT', 'TRACKER');
  for (const changes of [
    { supportId: 'SMALL_STEPS' },
    { contextType: 'HELP_REQUEST', supportId: 'HELP_PROMPT' }
  ]) {
    const r = planning('EXECUTE_SUPPORT', 'TRANSITION', {
      supportId: 'VISUAL_PREVIEW', idempotencyKey: 'synthetic-action-123',
      ...changes,
      evidence: [proof(changes.contextType || 'TRANSITION')]
    });
    assert.notEqual(evaluate(r, a).status, 'ALLOWED');
  }
  a.consent.version = 'synthetic-consent-v2';
  expectDecision(evaluate(planning('EXECUTE_SUPPORT', 'TRANSITION', {
    supportId: 'VISUAL_PREVIEW', idempotencyKey: 'synthetic-action-123'
  }), a), 'PENDING_APPROVAL', 'VERIFY_SUPPORT_APPROVAL');
});

test('deletion scope is explicit and cannot be switched after approval', () => {
  const a = authority();
  a.approval = approval('DELETE_DATA', 'DATA_RIGHTS');
  for (const deletionScope of [undefined, 'ONE_CHILD_ONLY', 'OTHER_WORKSPACE']) {
    expectDecision(evaluate(request('DELETE_DATA', {
      idempotencyKey: 'synthetic-action-123', deletionScope
    }), a), 'PENDING_APPROVAL', 'CONFIRM_DELETION');
  }
});

test('candidate policy is absent from production Docker and shipped code imports', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const root = path.join(__dirname, '..');
  const { SHIPPED } = require('../lib/build-id');
  assert.deepEqual(SHIPPED, ['server.js', 'lib', 'app']);
  const docker = fs.readFileSync(path.join(root, 'Dockerfile'), 'utf8');
  assert.doesNotMatch(docker, /COPY\s+scripts(?:\/|\s)/i);
  const walk = rel => {
    const absolute = path.join(root, rel);
    if (fs.statSync(absolute).isDirectory()) {
      return fs.readdirSync(absolute).flatMap(name => walk(path.join(rel, name)));
    }
    return [rel];
  };
  for (const rel of SHIPPED.flatMap(walk)) {
    const body = fs.readFileSync(path.join(root, rel));
    if (/\.(js|cjs|html)$/.test(rel)) {
      assert.equal(body.toString('utf8').includes('agent-policy.cjs'), false, rel);
    }
  }
});
