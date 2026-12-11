'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const root = path.join(__dirname, '..');

test('bundled offline worksheet includes all scripts and keeps four print panels', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-offline.cjs')], {cwd: root});
  const output = fs.readFileSync(path.join(root, 'dist', 'BEH4VIOR-Fourfold-Offline.html'), 'utf8');
  assert.equal((output.match(/<div class="panel">/g) || []).length, 4);
  assert.match(output, /BEH4VIOR_FOLDABLE/);
  assert.match(output, /BEH4VIOR_TRACING/);
  assert.match(output, /\bwindow\.print\(\)/);
  assert.match(output, /@page\{size:letter portrait;margin:\.3in\}/);
  assert.ok(!output.includes('<script src="/foldable'));
  assert.ok(!output.includes('<a href="/">'));
  assert.match(output, /connect-src 'none'/);
});

test('offline worksheet carries both languages and no server-only note', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-offline.cjs')], {cwd: root});
  const output = fs.readFileSync(path.join(root, 'dist', 'BEH4VIOR-Fourfold-Offline.html'), 'utf8');
  assert.match(output, /BEH4VIOR_I18N/);
  assert.match(output, /Carte de défis en quatre/);
  assert.match(output, /data-i18n="fold\.offlineNote"/);
  assert.ok(!output.includes('data-i18n="fold.note"'));
  assert.ok(!output.includes('<script src="/i18n.js">'));
});

test('offline worksheet has no link to the server privacy page', () => {
  execFileSync(process.execPath, [path.join(root, 'scripts', 'build-offline.cjs')], {cwd: root});
  const output = fs.readFileSync(path.join(root, 'dist', 'BEH4VIOR-Fourfold-Offline.html'), 'utf8');
  assert.ok(!output.includes('/confidentialite'));
});
