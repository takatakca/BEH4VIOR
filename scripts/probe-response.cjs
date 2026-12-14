'use strict';
const fs = require('node:fs');
const crypto = require('node:crypto');
const assert = require('node:assert/strict');

const STATIC_ROUTES = [
  ['/', 'index.html', 'text/html'],
  ['/index.html', 'index.html', 'text/html'],
  ['/foldable', 'foldable.html', 'text/html'],
  ['/foldable.html', 'foldable.html', 'text/html'],
  ['/app.js', 'app.js', 'text/javascript'],
  ['/i18n.js', 'i18n.js', 'text/javascript'],
  ['/foldable.js', 'foldable.js', 'text/javascript'],
  ['/foldable-core.js', 'foldable-core.js', 'text/javascript'],
  ['/tracing-core.js', 'tracing-core.js', 'text/javascript'],
  ['/storage.js', 'storage-server.js', 'text/javascript'],
  ['/fonts/fredoka.woff2', 'fonts/fredoka.woff2', 'font/woff2'],
  ['/fonts/nunito.woff2', 'fonts/nunito.woff2', 'font/woff2']
];

// Do not print arbitrary body text, headers, cookies, URLs or identity information.
function diagnose(status, body, kind) {
  const result = { status, bytes: body.length, sha256: crypto.createHash('sha256').update(body).digest('hex') };
  if (status === '000') return { ...result, classification: 'no-http-response' };
  const value = body.toString('utf8');
  if (kind === 'health') {
    try {
      const h = JSON.parse(value);
      const mode = ['app', 'demo'].includes(h?.mode);
      const signIn = ['takatak-v1', 'dev', 'not_configured'].includes(h?.signIn);
      const storage = ['postgres', 'file', 'not_configured', 'unreachable'].includes(h?.storage);
      if (typeof h?.ok === 'boolean' && mode && signIn && storage) {
        return { ...result, classification: 'application-shaped-health', ok: h.ok, mode: h.mode,
          signIn: h.signIn, storage: h.storage,
          build: typeof h.build === 'string' && /^[a-f0-9]{12}$/.test(h.build) ? h.build : 'absent-or-invalid' };
      }
    } catch { /* not a recognized health document */ }
  } else if (kind === 'root' && /<title>\s*Five Good Things\s*<\/title>/i.test(value)) {
    return { ...result, classification: 'expected-title-present', title: 'Five Good Things' };
  }
  return { ...result, classification: /upstream connect error|connection timeout|gateway timeout|no healthy upstream|connection refused|upstream request timeout/i.test(value)
    ? 'gateway-like-error' : 'unrecognized-response' };
}

function compareStatic(status, contentType, received, expected, mime) {
  const actual = Buffer.isBuffer(received) ? received : Buffer.alloc(0);
  const reference = Buffer.isBuffer(expected) ? expected : Buffer.alloc(0);
  const actualSha256 = crypto.createHash('sha256').update(actual).digest('hex');
  const expectedSha256 = crypto.createHash('sha256').update(reference).digest('hex');
  if (status !== '200') return { pass: false, reason: 'HTTP_STATUS_MISMATCH', status, actualBytes: actual.length };
  if (typeof contentType !== 'string' || !contentType.trim()) {
    return { pass: false, reason: 'MIME_MISSING', status, actualBytes: actual.length };
  }
  const actualMime = contentType.split(';')[0].trim().toLowerCase();
  if (actualMime !== mime) {
    return { pass: false, reason: 'MIME_MISMATCH', status, actualMime, expectedMime: mime };
  }
  if (!Buffer.isBuffer(received) || actual.length === 0) {
    return { pass: false, reason: 'BODY_EMPTY_OR_MISSING', status, actualMime };
  }
  if (!Buffer.isBuffer(expected) || reference.length === 0) {
    return { pass: false, reason: 'REFERENCE_EMPTY_OR_MISSING', status, actualMime };
  }
  if (!actual.equals(reference)) {
    return { pass: false, reason: 'BODY_MISMATCH', status, actualMime,
      actualBytes: actual.length, expectedBytes: reference.length, actualSha256, expectedSha256 };
  }
  return { pass: true, reason: 'EXACT_MATCH', status, actualMime, bytes: actual.length, sha256: actualSha256 };
}
function matchesStatic(status, contentType, received, expected, mime) {
  return compareStatic(status, contentType, received, expected, mime).pass;
}
module.exports = { STATIC_ROUTES, diagnose, compareStatic, matchesStatic };

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === 'diagnose') {
    const [rootStatus, rootFile, healthStatus, healthFile] = args;
    const read = file => fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0);
    console.log('ROOT_RESPONSE ' + JSON.stringify(diagnose(rootStatus, read(rootFile), 'root')));
    console.log('HEALTH_RESPONSE ' + JSON.stringify(diagnose(healthStatus, read(healthFile), 'health')));
  } else if (mode === 'routes') {
    for (const route of STATIC_ROUTES) console.log(route.join(' '));
  } else if (mode === 'compare-report') {
    const [status, type, received, expected, mime] = args;
    const read = file => fs.existsSync(file) ? fs.readFileSync(file) : null;
    const report = compareStatic(status, type, read(received), read(expected), mime);
    console.log(JSON.stringify(report));
    if (!report.pass) process.exitCode = 1;
  } else if (mode === 'compare') {
    const [status, type, received, expected, mime] = args;
    const read = file => fs.existsSync(file) ? fs.readFileSync(file) : null;
    if (!matchesStatic(status, type, read(received), read(expected), mime)) process.exitCode = 1;
  } else assert.fail('Unknown probe response mode');
}
