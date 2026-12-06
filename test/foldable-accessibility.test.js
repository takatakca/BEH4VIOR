'use strict';
// First two checks come from draft PR #11 (takatakca); the third catches the literal "\n" that broke its CSS.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const html = fs.readFileSync(path.join(__dirname, '..', 'app', 'foldable.html'), 'utf8');
const script = fs.readFileSync(path.join(__dirname, '..', 'app', 'foldable.js'), 'utf8');
const css = html.slice(html.indexOf('<style>'), html.indexOf('</style>'));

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

test('the focus rules are real CSS: no escaped newline turning "button" into "nbutton"', () => {
  assert.ok(!css.includes('\\n'), 'literal backslash-n found in the stylesheet');
  assert.match(css, /(^|[}\n])button:focus-visible,input:focus-visible/);
  assert.match(css, /(^|[}\n])\.choice:focus-visible\{/);
});
