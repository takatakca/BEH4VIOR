'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const vm = require('node:vm');

// Run both production scripts with a foreground event, a minimal Days view and controlled replies.
const tick = () => new Promise(resolve => setImmediate(resolve));
const pending = { days: { '2026-12-01': {} }, child: { name: 'Example' }, policyVersion: '2026-12-09', consent: null };
const accepted = { ...pending, consent: { version: pending.policyVersion } };
const reply = (body, status = 200) => ({ ok: status === 200, status, json: async () => body });

async function tracker(initial) {
  const events = {}, timers = new Set(), writes = [];
  const main = { contains: () => true, addEventListener: (type, fn) => { events[type] = fn; } };
  const elements = { main, daynav: { addEventListener() {} }, daylabel: {}, status: {} };
  const document = {
    hidden: false, querySelectorAll: () => [], getElementById: id => elements[id] || null,
    addEventListener: (type, fn) => { events[type] = fn; }
  };
  let response = reply(initial), writeResponse = reply({});
  const context = vm.createContext({
    window: { BEH4VIOR_I18N: { keys: [], locale: 'en', t: k => k, onChange() {} } },
    location: { hash: '#week' }, document, addEventListener() {},
    setTimeout(fn, ms) { if (!ms) queueMicrotask(fn); else timers.add(fn); return fn; },
    clearTimeout(fn) { timers.delete(fn); },
    fetch(url, opts) {
      if (url === '/api/state') return Promise.resolve(response);
      writes.push(url);
      return Promise.resolve(writeResponse);
    }
  });
  for (const file of ['storage-server.js', 'app.js']) {
    await vm.runInContext(readFileSync(join(__dirname, '../app', file), 'utf8'), context, { filename: file });
  }
  await tick();
  return {
    store: await context.window.BEH4VIOR_STORE_READY, main, elements, document, events, timers, writes,
    async show(next) { response = next; events.visibilitychange(); await tick(); },
    respond(next) { writeResponse = next; }
  };
}

function checkBlocked(t) {
  assert.equal(t.store.needsConsent(), true);
  assert.match(t.main.innerHTML, /id="consent-check"/);
  assert.match(t.main.innerHTML, /href="\/api\/export"/);
  assert.match(t.main.innerHTML, /id="wipe"/);
  assert.doesNotMatch(t.main.innerHTML, /data-child|data-go=/);
}

test('the Days view follows withdrawal and renewed consent even with an input focused', async () => {
  const t = await tracker(accepted);
  assert.match(t.main.innerHTML, /data-child/);
  t.document.activeElement = { tagName: 'INPUT' };
  t.events.input({ target: { dataset: { child: '' }, value: 'Example' } });
  t.events.input({ target: { dataset: { field: 'notes' }, value: 'invented' } });
  assert.equal(t.timers.size, 2);
  await t.show(reply(pending));
  checkBlocked(t);
  assert.equal(t.timers.size, 0);
  await t.show(reply(accepted));
  assert.match(t.main.innerHTML, /data-child/);
  assert.doesNotMatch(t.main.innerHTML, /consent-check/);
  assert.deepEqual(t.writes, []);
});

test('a slow foreground response cannot undo a newer withdrawal or deletion', async () => {
  const t = await tracker(accepted);
  const first = Promise.withResolvers(), second = Promise.withResolvers();
  await t.show(first.promise);
  await t.show(reply(pending));
  first.resolve(reply(accepted));
  await tick();
  checkBlocked(t);
  await t.show(second.promise);
  await t.store.deleteEverything();
  second.resolve(reply(accepted));
  await tick();
  checkBlocked(t);
  assert.deepEqual(t.writes, ['/api/everything']);
});

test('a delayed response cannot override local acceptance and a later denied save closes the editor', async () => {
  const t = await tracker(pending);
  checkBlocked(t);
  const old = Promise.withResolvers();
  await t.show(old.promise);
  t.respond(reply({ consent: accepted.consent }));
  await t.store.giveConsent();
  old.resolve(reply(pending));
  await tick();
  assert.match(t.main.innerHTML, /data-child/);
  t.respond(reply({ code: 'consent_required' }, 403));
  await assert.rejects(t.store.doc('settings/child').set({ name: 'Example' }), { code: 'consent_required' });
  await tick();
  checkBlocked(t);
});

test('pending consent never reuses a checkbox for an updated policy', async () => {
  const t = await tracker(pending);
  t.elements['consent-check'] = { checked: true };
  t.document.activeElement = { tagName: 'INPUT' };
  await t.show(reply({ ...pending, policyVersion: '2026-12-10' }));
  checkBlocked(t);
  assert.equal(t.elements['consent-check'].checked, false);
  assert.match(t.main.innerHTML, /id="consent-yes" disabled/);
});
