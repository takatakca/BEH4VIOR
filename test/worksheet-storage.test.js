'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const core = require('../app/foldable-core');
const source = fs.readFileSync(path.join(__dirname, '../app/foldable.js'), 'utf8');

// Run the real worksheet handlers with just the controls and storage used in these tests.
function worksheet() {
  const controls = {}, rows = new Map();
  function element() {
    return { value: '', textContent: '', dataset: {}, handlers: {}, children: [],
      setAttribute() {}, replaceChildren() { this.children = []; },
      append(...items) { this.children.push(...items); },
      addEventListener(type, fn) { this.handlers[type] = fn; },
      fire(type, value = this.value) { this.value = value; this.handlers[type]?.({ target: this }); }
    };
  }
  const document = { createElement: element, createElementNS: element,
    getElementById: id => controls[id] ||= element() };
  const localStorage = {
    getItem: key => rows.get(key),
    setItem: (key, value) => rows.set(key, value),
    removeItem: key => rows.delete(key)
  };
  const lang = { lang: 'en', locale: 'en', t: k => k, onChange(fn) { this.refresh = fn; },
    set(next) { this.lang = next; this.refresh(); } };
  const window = { BEH4VIOR_I18N: lang, BEH4VIOR_FOLDABLE: core,
    BEH4VIOR_TRACING: require('../app/tracing-core'), confirm: () => true };
  vm.runInNewContext(source, { window, document, localStorage, location: { search: '?mode=three' }, URLSearchParams });
  return { c: controls, window, lang, localStorage, read: date => JSON.parse(rows.get('beh4vior:foldable:v1:' + date) || 'null') };
}

test('clearing or entering an impossible date restores the actual editing day', () => {
  const { c, read } = worksheet();
  c.day.fire('change', '2024-02-29');
  c.name.fire('input', 'Example');
  for (const date of ['', '2025-02-29', '2026-04-31', 'invalid']) {
    c.day.fire('change', date);
    assert.equal(c.day.value, '2024-02-29');
    assert.equal(c.name.value, 'Example');
    assert.equal(read(date), null);
  }
});

test('a new date never inherits the save status of the previous day', () => {
  const { c } = worksheet();
  c.name.fire('input', 'Example');
  assert.equal(c.status.textContent, 'fold.saved');
  c.day.fire('change', '2024-03-01');
  assert.equal(c.status.textContent, '');
});

test('failed removal keeps the worksheet, successful removal leaves neighbouring dates untouched', () => {
  const { c, read, localStorage, window } = worksheet();
  c.day.fire('change', '2024-02-28');
  c.name.fire('input', 'First');
  c.day.fire('change', '2024-02-29');
  c.name.fire('input', 'Second');
  window.confirm = () => false;
  c.clear.fire('click');
  assert.equal(read('2024-02-29').name, 'Second');
  window.confirm = () => true;
  const remove = localStorage.removeItem;
  localStorage.removeItem = () => { throw new Error('unavailable'); };
  c.clear.fire('click');
  assert.equal(c.name.value, 'Second');
  assert.equal(c.status.textContent, 'fold.noStorage');
  localStorage.removeItem = remove;
  c.clear.fire('click');
  assert.equal(read('2024-02-29'), null);
  assert.equal(c.mode.value, 'three');
  assert.equal(c.status.textContent, 'fold.cleared');
  assert.equal(read('2024-02-28').name, 'First');
});

test('previous score matches the stored rounded value on change, including blank and zero', () => {
  const { c, read } = worksheet();
  for (const [input, expected] of [['124', 100], ['-1', 0], ['55.7', 56], ['', '']]) {
    c.previous.fire('input', input);
    c.previous.fire('change');
    assert.equal(String(c.previous.value), String(expected));
    assert.equal(read(c.day.value).previous, expected);
  }
});

test('language follows the choice on a pristine sheet and never rewrites an edited sheet', () => {
  const { c, read, lang } = worksheet();
  for (const language of ['fr', 'es']) {
    lang.set(language);
    const defaults = core.newDay(c.day.value, 'three', language);
    assert.equal(c.motivation.value, defaults.motivation);
    assert.equal(c['goals-editor'].children[0].children[0].children[0].value, defaults.goals[0].text);
    assert.equal(read(c.day.value), null);
  }
  c.motivation.fire('input', 'Invented');
  const original = read(c.day.value);
  lang.set('en');
  assert.equal(c.motivation.value, 'Invented');
  assert.deepEqual(read(c.day.value), original);
});
