'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createApp } = require('../server');

const APP = path.join(__dirname, '..', 'app');

function load(language, saved) {
  const store = new Map(saved ? [['beh4vior.lang', saved]] : []);
  const ctx = {
    window: {}, navigator: { language },
    localStorage: { getItem: k => store.get(k) || null, setItem: (k, v) => store.set(k, v) },
    document: { readyState: 'complete', documentElement: { getAttribute: () => null }, title: '', querySelectorAll: () => [] },
  };
  vm.runInNewContext(fs.readFileSync(path.join(APP, 'i18n.js'), 'utf8'), ctx);
  return { i18n: ctx.window.BEH4VIOR_I18N, ctx, store };
}

test('French and English have exactly the same strings and parts of the day', () => {
  const { i18n } = load('en-CA');
  assert.deepStrictEqual(Object.keys(i18n.strings.fr).sort(), Object.keys(i18n.strings.en).sort());
  assert.deepStrictEqual(Object.keys(i18n.strings.es).sort(), Object.keys(i18n.strings.en).sort());
  assert.deepStrictEqual(Object.keys(i18n.periods.es).sort(), Object.keys(i18n.periods.en).sort());
  for (const [k, v] of Object.entries(i18n.strings.en)) for (const l of ['fr', 'es']) {
    assert.deepStrictEqual((i18n.strings[l][k].match(/\{\w+\}/g) || []).sort(), (v.match(/\{\w+\}/g) || []).sort(), l + ' ' + k + ' placeholders');
  }
  assert.deepStrictEqual(Object.keys(i18n.periods.fr).sort(), Object.keys(i18n.periods.en).sort());
  assert.strictEqual(i18n.keys.length, 16);
  for (const lang of ['en', 'fr', 'es']) for (const [k, v] of Object.entries(i18n.periods[lang])) {
    assert.ok(v[0] && v[1], lang + ' ' + k);
  }
});

test('every string the page asks for exists', () => {
  const { i18n } = load('en-CA');
  const used = new Set();
  for (const f of ['app.js', 'storage-server.js', 'foldable.js']) {
    for (const m of fs.readFileSync(path.join(APP, f), 'utf8').matchAll(/\bt\(\s*'([\w.]+)'/g)) used.add(m[1]);
  }
  for (const h of ['index.html', 'foldable.html']) for (const m of fs.readFileSync(path.join(APP, h), 'utf8').matchAll(/data-i18n(?:-label|-ph|-title)?="([\w.]+)"/g)) used.add(m[1]);
  for (const k of ['face.happy', 'face.ok', 'face.sad', 'face.missed', 'report.replace', 'report.rebuild', 'report.build',
    'say.signedOut', 'say.readOnly', 'say.saveFail', 'say.deleteSignedOut', 'say.deleteFail']) used.add(k);
  assert.ok(used.size > 40, 'found ' + used.size);
  const missing = [...used].filter(k => !k.endsWith('.') && !(k in i18n.strings.en));
  assert.deepStrictEqual(missing, []);
});

test('language follows the saved choice, else the browser, and switches', () => {
  assert.strictEqual(load('fr-CA').i18n.lang, 'fr');
  assert.strictEqual(load('en-US').i18n.lang, 'en');
  assert.strictEqual(load('fr-CA', 'en').i18n.lang, 'en');
  assert.strictEqual(load('es-MX').i18n.lang, 'es');
  assert.strictEqual(load('es-MX', 'fr').i18n.lang, 'fr');
  { const { i18n: e, ctx: c } = load('en-CA'); e.set('es'); assert.strictEqual(c.document.documentElement.lang, 'es'); assert.strictEqual(e.t('data.delete'), 'Eliminar todo'); assert.strictEqual(e.period('lunch')[0], 'Almuerzo'); e.set('xx'); assert.strictEqual(e.lang, 'es'); }
  const { i18n, ctx, store } = load('en-CA');
  assert.strictEqual(i18n.t('today.hintN', { n: 3 }), '3 of 5 marked so far. A smiley is 20%, a straight face is 10%.');
  let heard = null; i18n.onChange(l => { heard = l; });
  i18n.set('fr');
  assert.strictEqual(heard, 'fr'); assert.strictEqual(store.get('beh4vior.lang'), 'fr');
  assert.strictEqual(ctx.document.documentElement.lang, 'fr-CA'); assert.strictEqual(ctx.document.title, 'Cinq bons coups');
  assert.strictEqual(i18n.locale, 'fr-CA');
  assert.strictEqual(i18n.t('today.titleNamed', { name: 'Alex' }), 'Les cinq bons coups de Alex');
  assert.strictEqual(i18n.period('recessAM')[0], 'Récré (matin)');
});

test('the server serves the strings file', async () => {
  const app = createApp({ BEH4VIOR_DEMO: '1' });
  const http = require('node:http');
  const srv = http.createServer(app.handler);
  await new Promise(r => srv.listen(0, '127.0.0.1', r));
  try {
    const r = await fetch('http://127.0.0.1:' + srv.address().port + '/i18n.js');
    assert.strictEqual(r.status, 200);
    assert.match(r.headers.get('content-type'), /javascript/);
    assert.match(await r.text(), /BEH4VIOR_I18N/);
  } finally { srv.close(); }
});
