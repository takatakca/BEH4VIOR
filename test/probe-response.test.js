'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { STATIC_ROUTES, diagnose, compareStatic, matchesStatic } = require('../scripts/probe-response.cjs');

test('recognized health includes only allowlisted fields, even when not ready', () => {
  const result = diagnose('503', Buffer.from(JSON.stringify({
    ok: false, mode: 'app', signIn: 'takatak-v1', storage: 'unreachable', build: '923a7d0e08b0',
    unexpected: 'must-not-appear'
  })), 'health');
  assert.equal(result.classification, 'application-shaped-health');
  assert.equal(result.storage, 'unreachable');
  assert.equal(result.build, '923a7d0e08b0');
  assert.equal(JSON.stringify(result).includes('must-not-appear'), false);
});
test('gateway-like response differs from a valid readiness document', () => {
  const result = diagnose('503', Buffer.from('upstream connect error or disconnect/reset before headers. reset reason: connection timeout'), 'health');
  assert.equal(result.classification, 'gateway-like-error');
  assert.equal(result.sha256.length, 64);
  assert.equal(JSON.stringify(result).includes('connection timeout'), false);
});
test('no HTTP response, malformed health and unknown page fail recognition', () => {
  assert.equal(diagnose('000', Buffer.alloc(0), 'health').classification, 'no-http-response');
  assert.equal(diagnose('200', Buffer.from('{"ok":true}'), 'health').classification, 'unrecognized-response');
  assert.equal(diagnose('200', Buffer.from('<title>Unexpected page</title>'), 'root').classification, 'unrecognized-response');
});
test('expected title reported without dumping the page', () => {
  const result = diagnose('200', Buffer.from('<title>Five Good Things</title>arbitrary-data'), 'root');
  assert.equal(result.title, 'Five Good Things');
  assert.equal(JSON.stringify(result).includes('arbitrary-data'), false);
});
test('strict static verification rejects false 200, wrong MIME, redirects, missing and empty content', () => {
  const expected = Buffer.from('expected asset');
  assert.equal(matchesStatic('200','text/javascript; charset=utf-8',expected,expected,'text/javascript'), true);
  for (const [status,type,body] of [
    ['200','text/html',expected], ['200','text/javascript',Buffer.from('wrong content')],
    ['302','text/javascript',expected], ['503','text/javascript',expected],
    ['200','text/javascript',null], ['200','text/javascript',Buffer.alloc(0)]
  ]) assert.equal(matchesStatic(status,type,body,expected,'text/javascript'), false);
  assert.equal(STATIC_ROUTES.length, 12);
  assert.equal(new Set(STATIC_ROUTES.map(r => r[0])).size, 12);
});

test('public asset diagnostics distinguish HTTP, MIME, empty-body and byte mismatches without exposing content', () => {
  const expected = Buffer.from('reference asset');
  const wrong = Buffer.from('private response bytes');
  assert.equal(compareStatic('404','text/html',wrong,expected,'text/javascript').reason,'HTTP_STATUS_MISMATCH');
  assert.equal(compareStatic('200','text/html',expected,expected,'text/javascript').reason,'MIME_MISMATCH');
  assert.equal(compareStatic('200','text/javascript',Buffer.alloc(0),expected,'text/javascript').reason,'BODY_EMPTY_OR_MISSING');
  const mismatch = compareStatic('200','text/javascript',wrong,expected,'text/javascript');
  assert.equal(mismatch.reason,'BODY_MISMATCH');
  assert.equal(mismatch.actualBytes,wrong.length);
  assert.equal(mismatch.expectedBytes,expected.length);
  assert.equal(mismatch.actualSha256.length,64);
  assert.equal(mismatch.expectedSha256.length,64);
  assert.equal(JSON.stringify(mismatch).includes('private response bytes'),false);
  assert.equal(compareStatic('200','text/javascript; charset=utf-8',expected,expected,'text/javascript').reason,'EXACT_MATCH');
});
