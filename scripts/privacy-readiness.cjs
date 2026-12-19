'use strict';
const fs = require('node:fs');
const path = require('node:path');

const REQUIRED_GATES = [
  'hosting', 'backupAndRetention', 'privacyOfficer', 'privacyPolicy',
  'parentalConsent', 'inactiveAccountRetention', 'incidentResponse',
  'coolifyRecovery', 'productionSso', 'humanAndLegalReview',
  'twoDeviceAndroidAndPrint'
];
const AUTH_MARKERS = [
  'CANDIDATE SYNTHETIC TLS AUTH PASS',
  'CANDIDATE CONSENT, RELOAD, ISOLATION, EXPORT, DELETE AND WITHDRAWAL PASS',
  'CANDIDATE DATABASE ISOLATION AFTER DELETE PASS',
  "await signIn('C',403); await signIn('A',403);",
  "await expectStatus('/api/everything',{cookie:a,method:'DELETE'},200);"
];

function evaluatePrivacyReadiness(root = path.join(__dirname, '..'), suppliedGate) {
  const gatePath = path.join(root, 'docs/privacy/RELEASE_GATE_2026-12-14.json');
  const efvpPath = path.join(root, 'docs/privacy/EFVP_BROUILLON.md');
  const questionsPath = path.join(root, 'docs/privacy/QUESTIONS_POUR_MATT.md');
  const authPath = path.join(root, 'scripts/candidate-image-qa.sh');
  const gate = suppliedGate || JSON.parse(fs.readFileSync(gatePath, 'utf8'));
  const efvp = fs.readFileSync(efvpPath, 'utf8');
  const questions = fs.readFileSync(questionsPath, 'utf8');
  const auth = fs.readFileSync(authPath, 'utf8');

  if (!['GO', 'NO_GO'].includes(gate.releaseStatus)) {
    throw new Error('Privacy gate releaseStatus must be GO or NO_GO.');
  }
  const missingGateIds = REQUIRED_GATES.filter(id => {
    const item = gate.requiredGates?.[id];
    return !item || item.status !== 'VERIFIED' ||
      !Array.isArray(item.evidence) || item.evidence.length === 0;
  });
  const unresolvedPlaceholders = (efvp.match(/\[\s*À\s*(?:REMPLIR|DÉCIDER|CONFIRMER|FAIRE)/giu) || []).length;
  const unsigned = /Signature\s*:\s*_+/.test(efvp);
  const ownerQuestions = (questions.match(/^\s*\d+\./gm) || []).length;
  const authHarnessMissing = AUTH_MARKERS.filter(marker => !auth.includes(marker));
  const allEvidenceComplete = missingGateIds.length === 0 &&
    unresolvedPlaceholders === 0 && !unsigned && ownerQuestions === 0 &&
    authHarnessMissing.length === 0;

  if (gate.releaseStatus === 'GO' && !allEvidenceComplete) {
    throw new Error('Refusing GO: required evidence, owner answers, EFVP signature or auth test harness is incomplete.');
  }
  const ready = gate.releaseStatus === 'GO' && allEvidenceComplete;
  return {
    releaseStatus: gate.releaseStatus,
    ready,
    requiredGateCount: REQUIRED_GATES.length,
    missingGateIds,
    unresolvedPlaceholders,
    efvpUnsigned: unsigned,
    unansweredOwnerQuestions: ownerQuestions,
    authHarnessMissing,
    syntheticAuthHarnessReady: authHarnessMissing.length === 0
  };
}

module.exports = { REQUIRED_GATES, evaluatePrivacyReadiness };

if (require.main === module) {
  try {
    const report = evaluatePrivacyReadiness();
    console.log('PRIVACY RELEASE STATUS: ' + report.releaseStatus);
    console.log('PRODUCTION AUTH HARNESS: ' + (report.syntheticAuthHarnessReady ? 'READY — SYNTHETIC ONLY' : 'INCOMPLETE'));
    console.log('OWNER/OPERATOR GATES: ' + report.missingGateIds.length + '/' + report.requiredGateCount + ' missing');
    console.log('EFVP PLACEHOLDERS: ' + report.unresolvedPlaceholders);
    console.log('EFVP SIGNATURE: ' + (report.efvpUnsigned ? 'MISSING' : 'PRESENT'));
    console.log('UNANSWERED OWNER QUESTIONS: ' + report.unansweredOwnerQuestions);
    for (const id of report.missingGateIds) console.log('BLOCKED: ' + id);
    if (process.argv.includes('--strict') && !report.ready) process.exitCode = 1;
  } catch (error) {
    console.error('PRIVACY RELEASE GATE ERROR: ' + error.message);
    process.exitCode = 2;
  }
}
