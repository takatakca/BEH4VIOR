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
const reply = (body, status = 200) => ({ ok: status === 200, status, json: async () => structuredClone(body) });

async function tracker(initial) {
  const events = {}, timers = new Set(), writes = [], bodies = [];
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
      bodies.push(opts.body ? JSON.parse(opts.body) : null);
      return Promise.resolve(writeResponse);
    }
  });
  for (const file of ['storage-server.js', 'app.js']) {
    await vm.runInContext(readFileSync(join(__dirname, '../app', file), 'utf8'), context, { filename: file });
  }
  await tick();
  return {
    store: await context.window.BEH4VIOR_STORE_READY, main, elements, document, events, timers, writes, bodies,
    async flush() {
      for (const timer of [...timers]) { timers.delete(timer); timer(); }
      await tick();
    },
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

test('a foreground refresh cannot replace a pending name and later snapshots resume', async () => {
  const t = await tracker(accepted);
  const save = Promise.withResolvers();
  t.respond(save.promise);
  t.events.input({ target: { dataset: { child: '' }, value: ' New example ' } });
  await t.show(reply(accepted));
  await t.flush();
  assert.deepEqual(t.bodies, [{ name: 'New example' }]);
  await t.show(reply(accepted));
  assert.match(t.main.innerHTML, /New example/);
  save.resolve(reply({}));
  await tick();
  await t.show(reply({ ...accepted, child: { name: 'Updated elsewhere' } }));
  assert.match(t.main.innerHTML, /Updated elsewhere/);
});

test('a read started before a successful write cannot erase notes on the next save', async () => {
  const t = await tracker(accepted);
  const late = Promise.withResolvers();
  const edit = (field, value) => t.events.input({ target: { dataset: { field }, value } });
  edit('notes', 'New note');
  await t.show(late.promise);
  await t.flush();
  late.resolve(reply(accepted));
  await tick();
  edit('proud', 'New example');
  await t.flush();
  assert.equal(t.bodies[0].notes, 'New note');
  assert.equal(t.bodies[1].notes, 'New note');
  assert.equal(t.bodies[1].proud, 'New example');
});

test('a concurrent successful write cannot suppress a withdrawal in a delayed snapshot', async () => {
  const t = await tracker(accepted);
  const late = Promise.withResolvers();
  t.events.input({ target: { dataset: { field: 'notes' }, value: 'New note' } });
  await t.show(late.promise);
  await t.flush();
  late.resolve(reply(pending));
  await tick();
  checkBlocked(t);
});

const grant = at => ({ ...accepted, consent: { ...accepted.consent, at } });
const firstGrant = grant('2026-12-01T00:00:00.000Z');
const nextGrant = { ...grant('2026-12-01T00:00:01.000Z'), child: { name: 'New fixture' } };
const input = (t, dataset, value) => t.events.input({ target: { dataset, value } });

test('a renewed agreement under the same policy discards queued child and day edits', async () => {
  const t = await tracker(firstGrant);
  t.document.activeElement = { tagName: 'INPUT' };
  input(t, { child: '' }, 'Old fixture');
  input(t, { field: 'notes' }, 'Discard me');
  await t.show(reply(nextGrant));
  await t.flush();
  assert.deepEqual(t.writes, []);
  assert.match(t.main.innerHTML, /New fixture/);
  assert.doesNotMatch(t.main.innerHTML, /Old fixture/);
  input(t, { field: 'proud' }, 'Fresh edit');
  await t.flush();
  assert.equal(t.bodies.length, 1);
  assert.equal(t.bodies[0].proud, 'Fresh edit');
  assert.notEqual(t.bodies[0].notes, 'Discard me');
});

test('a delayed completion cannot restart a queued save under a newer agreement', async () => {
  const t = await tracker(firstGrant);
  const save = Promise.withResolvers();
  t.respond(save.promise);
  input(t, { field: 'notes' }, 'First edit');
  await t.flush();
  input(t, { field: 'notes' }, 'Do not retry');
  await t.flush();
  await t.show(reply(nextGrant));
  save.resolve(reply({}));
  await tick();
  assert.equal(t.writes.length, 1);
  t.respond(reply({}));
  input(t, { field: 'proud' }, 'New edit');
  await t.flush();
  assert.equal(t.bodies.length, 2);
  assert.equal(t.bodies[1].proud, 'New edit');
  assert.notEqual(t.bodies[1].notes, 'Do not retry');
});

test('refreshing the same agreement preserves pending edits', async () => {
  const t = await tracker(firstGrant);
  input(t, { child: '' }, 'Keep me');
  await t.show(reply(firstGrant));
  await t.flush();
  assert.deepEqual(t.bodies, [{ name: 'Keep me' }]);
});

test('a policy change also invalidates an unsent edit if the timestamp is unchanged', async () => {
  const t = await tracker(firstGrant);
  input(t, { child: '' }, 'Old fixture');
  await t.show(reply({ ...firstGrant, policyVersion: '2026-12-02',
    consent: { ...firstGrant.consent, version: '2026-12-02' } }));
  await t.flush();
  assert.deepEqual(t.writes, []);
});
