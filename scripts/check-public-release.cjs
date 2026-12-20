'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { STATIC_ROUTES } = require('./probe-response.cjs');
// A route is marked 200 only after status, MIME and exact bytes match the reference tree.
const RELEASE_ASSETS = STATIC_ROUTES.map(([route]) => route);

// Only anonymous release evidence, not authenticated certification.
function assessRelease(expected, health, statuses) {
  assert.match(expected, /^[a-f0-9]{12}$/, 'Invalid expected build fingerprint');
  const checks = {
    build: health?.build === expected,
    health: health?.ok === true && health?.signIn === 'takatak-v1' && health?.storage === 'postgres',
    ...Object.fromEntries(RELEASE_ASSETS.map(path => [path, statuses?.[path] === '200']))
  };
  return { passed: Object.values(checks).every(Boolean), checks };
}
module.exports = { assessRelease, RELEASE_ASSETS };

if (require.main === module) {
  const [expected, healthFile, strict, ...codes] = process.argv.slice(2);
  const health = JSON.parse(fs.readFileSync(healthFile, 'utf8'));
  const statuses = Object.fromEntries(RELEASE_ASSETS.map((path, i) => [path, codes[i]]));
  const result = assessRelease(expected, health, statuses);
  for (const [name, ok] of Object.entries(result.checks)) console.log(`${name}: ${ok ? 'PASS' : 'FAIL'}`);
  if (!result.passed) {
    console.log('::warning title=BEH4VIOR anonymous release evidence incomplete::Not certified; inspect health, fingerprint and assets.');
    if (strict === 'true') process.exitCode = 1;
  } else {
    console.log('PASS: anonymous release evidence only; authenticated privacy and physical QA remain separate.');
  }
}
