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

function matchesStatic(status, contentType, received, expected, mime) {
  return status === '200' && typeof contentType === 'string' &&
    contentType.split(';')[0].trim().toLowerCase() === mime &&
    Buffer.isBuffer(received) && Buffer.isBuffer(expected) &&
    received.length > 0 && received.equals(expected);
}
module.exports = { STATIC_ROUTES, diagnose, matchesStatic };

if (require.main === module) {
  const [mode, ...args] = process.argv.slice(2);
  if (mode === 'diagnose') {
    const [rootStatus, rootFile, healthStatus, healthFile] = args;
    const read = file => fs.existsSync(file) ? fs.readFileSync(file) : Buffer.alloc(0);
    console.log('ROOT_RESPONSE ' + JSON.stringify(diagnose(rootStatus, read(rootFile), 'root')));
    console.log('HEALTH_RESPONSE ' + JSON.stringify(diagnose(healthStatus, read(healthFile), 'health')));
  } else if (mode === 'routes') {
    for (const route of STATIC_ROUTES) console.log(route.join(' '));
  } else if (mode === 'compare') {
    const [status, type, received, expected, mime] = args;
    const read = file => fs.existsSync(file) ? fs.readFileSync(file) : null;
    if (!matchesStatic(status, type, read(received), read(expected), mime)) process.exitCode = 1;
  } else assert.fail('Unknown probe response mode');
}
