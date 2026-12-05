'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'app', 'foldable.html'), 'utf8');
const script = fs.readFileSync(path.join(__dirname, '..', 'app', 'foldable.js'), 'utf8');

test('worksheet controls expose a visible keyboard focus indicator', () => {
  assert.match(html, /:focus-visible\s*\{/);
  assert.match(html, /outline:\s*3px solid/);
  assert.match(html, /outline-offset:\s*2px/);
  assert.match(html, /\.choice:focus-visible/);
});

test('rating choices remain native keyboard-operable buttons with state announcements', () => {
  assert.match(script, /document\.createElement\('button'\)/);
  assert.match(script, /button\.type = 'button'/);
  assert.match(script, /button\.setAttribute\('aria-pressed'/);
  assert.match(script, /button\.setAttribute\('aria-label'/);
});
