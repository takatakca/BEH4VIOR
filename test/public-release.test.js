'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const { assessRelease, RELEASE_ASSETS } = require('../scripts/check-public-release.cjs');
const expected = '923a7d0e08b0';
const health = { ok: true, signIn: 'takatak-v1', storage: 'postgres', build: expected };
const assets = Object.fromEntries(RELEASE_ASSETS.map(path => [path, '200']));

test('anonymous release evidence requires fingerprint, readiness and every asset', () => {
  assert.equal(assessRelease(expected, health, assets).passed, true);
});
test('missing or different fingerprint does not pass', () => {
  for (const build of [undefined, '', '000000000000']) {
    assert.equal(assessRelease(expected, { ...health, build }, assets).passed, false);
  }
});
test('each missing asset or unsuccessful response prevents certification', () => {
  for (const path of RELEASE_ASSETS) {
    for (const status of [undefined, '000', '404', '503', '302']) {
      assert.equal(assessRelease(expected, health, { ...assets, [path]: status }).passed, false);
    }
  }
});
test('wrong storage, sign-in or unhealthy state does not pass', () => {
  for (const patch of [{ ok: false }, { signIn: 'demo' }, { storage: 'json' }]) {
    assert.equal(assessRelease(expected, { ...health, ...patch }, assets).passed, false);
  }
});
test('invalid expected fingerprints fail closed', () => {
  assert.throws(() => assessRelease('', health, assets), /Invalid expected/);
});
