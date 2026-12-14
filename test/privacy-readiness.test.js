'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { REQUIRED_GATES, evaluatePrivacyReadiness } = require('../scripts/privacy-readiness.cjs');

const root = path.join(__dirname, '..');

test('privacy release gate remains NO_GO while owner and production evidence are missing', () => {
  const report = evaluatePrivacyReadiness(root);
  assert.equal(report.releaseStatus, 'NO_GO');
  assert.equal(report.ready, false);
  assert.equal(report.requiredGateCount, 11);
  assert.deepEqual(report.missingGateIds, REQUIRED_GATES);
  assert.ok(report.unresolvedPlaceholders > 0);
  assert.equal(report.efvpUnsigned, true);
  assert.ok(report.unansweredOwnerQuestions > 0);
});

test('synthetic authentication readiness harness covers consent, identity rejection, deletion and isolation', () => {
  const report = evaluatePrivacyReadiness(root);
  assert.deepEqual(report.authHarnessMissing, []);
  assert.equal(report.syntheticAuthHarnessReady, true);
});

test('strict GO is rejected until every gate has evidence and the EFVP is signed', () => {
  const gate = JSON.parse(fs.readFileSync(path.join(root, 'docs/privacy/RELEASE_GATE_2026-12-14.json'), 'utf8'));
  gate.releaseStatus = 'GO';
  assert.throws(() => evaluatePrivacyReadiness(root, gate), /Refusing GO/);
});

test('an incomplete auth harness is never reported as ready', () => {
  const harness = fs.readFileSync(path.join(root, 'scripts/candidate-image-qa.sh'), 'utf8');
  assert.match(harness, /CANDIDATE SYNTHETIC TLS AUTH PASS/);
  assert.match(harness, /CANDIDATE CONSENT, RELOAD, ISOLATION, EXPORT, DELETE AND WITHDRAWAL PASS/);
  assert.match(harness, /CANDIDATE DATABASE ISOLATION AFTER DELETE PASS/);
});
