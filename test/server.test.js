'use strict';
const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const os = require('node:os');
const path = require('node:path');
const fs = require('node:fs');
const { createApp } = require('../server');

const TOKEN = 'test-service-token-0123456789';
const ID_A = '11111111-1111-4111-8111-111111111111', ID_B = '22222222-2222-4222-8222-222222222222';

function listen(handler) { return new Promise(r => { const s = http.createServer(handler); s.listen(0, '127.0.0.1', () => r(s)); }); }

async function setup(t) {
  // Fake TAKATAK-V1 exchange: one-time codes -> identity.
  const codes = new Map();
  const v1 = await listen((req, res) => {
    let body = ''; req.on('data', c => body += c); req.on('end', () => {
      const send = (s, j) => { res.writeHead(s, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(j)); };
      if (req.headers.authorization !== 'Bearer ' + TOKEN) return send(403, { ok: false });
      const { code } = JSON.parse(body); const id = codes.get(code); codes.delete(code);
      if (!id) return send(403, { ok: false });
      send(200, { ok: true, session: { masterIdentityId: id, displayName: 'Parent ' + id.slice(0, 1), productCode: id === 'wrong' ? 'academy' : 'beh4vior', entitlements: ['beh4vior_free'], expiresAt: new Date(Date.now() + 3600e3).toISOString() } });
    });
  });
  const v1Origin = 'http://127.0.0.1:' + v1.address().port;
  const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'b4-')), 'db.json');
  // Production stores in PostgreSQL. With BEH4VIOR_TEST_DATABASE_URL set (CI job "postgres"), every test here runs
  // against a real PostgreSQL instead of the JSON file. The table is dropped first, so only ever point this at a throwaway database.
  const pgUrl = process.env.BEH4VIOR_TEST_DATABASE_URL || '';
  if (pgUrl) {
    const { Pool } = require('pg');
    const pool = new Pool({ connectionString: pgUrl, max: 1 });
    await pool.query('drop table if exists beh4vior_docs');
    await pool.end();
    const boot = require('../lib/storage').createStorage({ DATABASE_URL: pgUrl });
    await boot.init(); // what server.js does once at start-up
    await boot.close();
  }
  const store = pgUrl ? { DATABASE_URL: pgUrl } : { BEH4VIOR_DATA_FILE: file };
  const app = createApp({ TAKATAK_BEH4VIOR_LAUNCH_URL: v1Origin + '/api/experiences/beh4vior/launch', TAKATAK_BEH4VIOR_EXCHANGE_URL: v1Origin + '/api/experiences/beh4vior/exchange',
    TAKATAK_BEH4VIOR_SERVICE_TOKEN: TOKEN, BEH4VIOR_SESSION_SECRET: 'x'.repeat(40), ...store });
  const srv = await listen(app.handler);
  const origin = 'http://127.0.0.1:' + srv.address().port;
  t.after(() => { v1.close(); srv.close(); });
  const code = id => { const c = Buffer.from(require('node:crypto').randomBytes(32)).toString('base64url'); codes.set(c, id); return c; };
  async function signIn(id, { consent = true } = {}) {
    const start = await fetch(origin + '/auth/start', { redirect: 'manual' });
    assert.strictEqual(start.status, 303);
    const stateCookie = start.headers.getSetCookie()[0].split(';')[0];
    const state = new URL(start.headers.get('location')).searchParams.get('state');
    assert.match(state, /^[A-Za-z0-9_-]{43}$/);
    const cb = await fetch(origin + '/auth/callback?code=' + code(id) + '&state=' + state, { redirect: 'manual', headers: { cookie: stateCookie } });
    const cookie = (cb.headers.getSetCookie().find(c => c.startsWith('b4s=') && !c.includes('Max-Age=0')) || '').split(';')[0];
    if (cookie && consent) await agree(cookie); // most tests are about what happens once the parent has agreed
    return { cb, cookie };
  }
  async function agree(cookie) {
    const st = await (await fetch(origin + '/api/state', { headers: { cookie } })).json();
    return fetch(origin + '/api/consent', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify({ accepted: true, version: st.policyVersion }) });
  }
  return { origin, signIn, code, agree, storage: app.storage };
}
const DAY = { faces: { recessAM: 'sad', circle: 'happy', bogus: 'happy', desk: 'purple' }, cellNotes: { recessAM: 'x'.repeat(999) }, proud: 'p', notes: '', extra: 1,
  goals: [{ period: 'recessAM', text: 'Come inside', kind: 'fix', from: '2026-11-10', why: '' }, { period: 'nope', text: 'x' }] };

test('API refuses anyone who is not signed in', async t => {
  const { origin } = await setup(t);
  assert.strictEqual((await fetch(origin + '/api/state')).status, 401);
  const put = await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: { 'Content-Type': 'application/json', Origin: origin }, body: '{}' });
  assert.strictEqual(put.status, 401);
  assert.strictEqual((await fetch(origin + '/api/state', { headers: { cookie: 'b4s=forged.forged' } })).status, 401);
});

test('sign-in through the V1 exchange, save and read back, cleaned', async t => {
  const { origin, signIn } = await setup(t);
  const { cb, cookie } = await signIn(ID_A);
  assert.strictEqual(cb.status, 303); assert.ok(cookie);
  const h = { cookie, 'Content-Type': 'application/json', Origin: origin };
  assert.strictEqual((await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: h, body: JSON.stringify(DAY) })).status, 200);
  assert.strictEqual((await fetch(origin + '/api/child', { method: 'PUT', headers: h, body: JSON.stringify({ name: '  Sam  ' }) })).status, 200);
  const s = await (await fetch(origin + '/api/state', { headers: { cookie } })).json();
  assert.strictEqual(s.child.name, 'Sam');
  const d = s.days['2026-11-10'];
  assert.deepStrictEqual(d.faces, { circle: 'happy', recessAM: 'sad' });
  assert.strictEqual(d.cellNotes.recessAM.length, 300);
  assert.strictEqual(d.goals.length, 1); assert.strictEqual(d.extra, undefined);
  assert.strictEqual((await fetch(origin + '/api/days/not-a-date', { method: 'PUT', headers: h, body: '{}' })).status, 400);
});

test('calendar dates reject rollover, preserve leap day and correct an invalid goal source', async t => {
  const { origin, signIn } = await setup(t);
  const { cookie } = await signIn(ID_A);
  const headers = { cookie, 'Content-Type': 'application/json', Origin: origin };
  const save = date => fetch(origin + '/api/days/' + date, {
    method: 'PUT', headers, body: JSON.stringify({ goals: [{ period: 'circle', from: '2026-02-31' }] })
  });
  for (const date of ['2026-02-29', '2026-02-31', '2026-04-31', '1900-02-29', '2026-13-01']) {
    assert.strictEqual((await save(date)).status, 400, date);
  }
  assert.strictEqual((await save('2024-02-29')).status, 200);
  const state = await (await fetch(origin + '/api/state', { headers: { cookie } })).json();
  assert.deepStrictEqual(Object.keys(state.days), ['2024-02-29']);
  assert.strictEqual(state.days['2024-02-29'].goals[0].from, '2024-02-29');
});

test('one account never sees another account', async t => {
  const { origin, signIn } = await setup(t);
  const a = await signIn(ID_A), b = await signIn(ID_B);
  await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: { cookie: a.cookie, 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(DAY) });
  const sb = await (await fetch(origin + '/api/state', { headers: { cookie: b.cookie } })).json();
  assert.deepStrictEqual(sb.days, {}); assert.strictEqual(sb.child, null);
});

test('bad state, reused code, wrong product and cross-site writes are refused', async t => {
  const { origin, signIn, code } = await setup(t);
  const start = await fetch(origin + '/auth/start', { redirect: 'manual' });
  const stateCookie = start.headers.getSetCookie()[0].split(';')[0];
  const other = 'A'.repeat(43);
  assert.strictEqual((await fetch(origin + '/auth/callback?code=' + code(ID_A) + '&state=' + other, { redirect: 'manual', headers: { cookie: stateCookie } })).status, 400);
  assert.strictEqual((await fetch(origin + '/auth/callback?code=' + code(ID_A) + '&state=' + other, { redirect: 'manual' })).status, 400);
  const state = new URL(start.headers.get('location')).searchParams.get('state');
  const c = code(ID_A);
  assert.strictEqual((await fetch(origin + '/auth/callback?code=' + c + '&state=' + state, { redirect: 'manual', headers: { cookie: stateCookie } })).status, 303);
  assert.strictEqual((await fetch(origin + '/auth/callback?code=' + c + '&state=' + state, { redirect: 'manual', headers: { cookie: stateCookie } })).status, 403);
  assert.strictEqual((await signIn('wrong')).cb.status, 403);
  const { cookie } = await signIn(ID_A);
  const evil = await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json', Origin: 'https://evil.example' }, body: JSON.stringify(DAY) });
  assert.strictEqual(evil.status, 403);
  const noOrigin = await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: { cookie, 'Content-Type': 'application/json' }, body: JSON.stringify(DAY) });
  assert.strictEqual(noOrigin.status, 403);
});

test('production refuses to run half-configured', async () => {
  const app = createApp({ NODE_ENV: 'production', BEH4VIOR_DEMO: '1', BEH4VIOR_DEV_LOGIN: '1' });
  assert.strictEqual(app.authReady, false); assert.strictEqual(app.storage, null);
  assert.strictEqual(app.cfg.demo, false); assert.strictEqual(app.cfg.devLogin, false);
  const srv = await listen(app.handler); const origin = 'http://127.0.0.1:' + srv.address().port;
  try {
    assert.strictEqual((await fetch(origin + '/healthz')).status, 503);
    assert.strictEqual((await fetch(origin + '/auth/start', { redirect: 'manual' })).status, 503);
    assert.strictEqual((await fetch(origin + '/api/state')).status, 401);
    const page = await fetch(origin + '/'); assert.strictEqual(page.status, 200);
    assert.match(page.headers.get('content-security-policy'), /default-src 'self'/);
  } finally { srv.close(); }
});

test('a parent can download a copy of their own data, and only their own', async t => {
  const { origin, signIn } = await setup(t);
  const a = await signIn(ID_A), b = await signIn(ID_B);
  const h = { cookie: a.cookie, 'Content-Type': 'application/json', Origin: origin };
  await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: h, body: JSON.stringify(DAY) });
  await fetch(origin + '/api/child', { method: 'PUT', headers: h, body: JSON.stringify({ name: 'Sam' }) });
  assert.strictEqual((await fetch(origin + '/api/export')).status, 401);
  const r = await fetch(origin + '/api/export', { headers: { cookie: a.cookie } });
  assert.strictEqual(r.status, 200);
  assert.match(r.headers.get('content-disposition'), /^attachment; filename="beh4vior-export-\d{4}-\d{2}-\d{2}\.json"$/);
  assert.strictEqual(r.headers.get('cache-control'), 'no-store');
  const e = await r.json();
  assert.strictEqual(e.product, 'beh4vior'); assert.strictEqual(e.format, 1);
  assert.strictEqual(e.child.name, 'Sam'); assert.deepStrictEqual(Object.keys(e.days), ['2026-11-10']);
  const eb = await (await fetch(origin + '/api/export', { headers: { cookie: b.cookie } })).json();
  assert.deepStrictEqual(eb.days, {}); assert.strictEqual(eb.child, null);
});

test('export includes all 501 prior days before renewed consent, without widening the PostgreSQL tracker', async t => {
  const { origin, signIn, storage } = await setup(t);
  const a = await signIn(ID_A, { consent: false }), b = await signIn(ID_B);
  const dates = Array.from({ length: 501 }, (_, i) => new Date(Date.UTC(2024, 0, i + 1)).toISOString().slice(0, 10));
  // Existing records may predate the current policy. Seed through the test store.
  for (const date of dates) await storage.putDay(ID_A, date, { notes: date });
  await storage.putChild(ID_A, { name: 'Example' });
  await storage.putDay(ID_B, dates[0], { notes: 'other' });
  const read = async (who, path) => {
    const r = await fetch(origin + path, { headers: { cookie: who.cookie } });
    assert.strictEqual(r.status, 200);
    if (path === '/api/export') assert.strictEqual(r.headers.get('cache-control'), 'no-store');
    return r.json();
  };
  const state = await read(a, '/api/state');
  if (storage.kind === 'postgres') assert.deepStrictEqual(Object.keys(state.days).sort(), dates.slice(1));
  const copy = await read(a, '/api/export');
  assert.strictEqual(copy.consent, null);
  assert.strictEqual(copy.child.name, 'Example');
  assert.deepStrictEqual(Object.keys(copy.days).sort(), dates);
  for (const date of dates) assert.strictEqual(copy.days[date].notes, date);
  const other = await read(b, '/api/export');
  assert.deepStrictEqual(other.days, { [dates[0]]: { notes: 'other' } });
  assert.strictEqual(other.child, null);
  assert.ok(other.consent);
});

test('delete everything removes one account only, and refuses cross-site requests', async t => {
  const { origin, signIn } = await setup(t);
  const a = await signIn(ID_A), b = await signIn(ID_B);
  for (const who of [a, b]) {
    await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: { cookie: who.cookie, 'Content-Type': 'application/json', Origin: origin }, body: JSON.stringify(DAY) });
  }
  assert.strictEqual((await fetch(origin + '/api/everything', { method: 'DELETE', headers: { Origin: origin } })).status, 401);
  assert.strictEqual((await fetch(origin + '/api/everything', { method: 'DELETE', headers: { cookie: a.cookie, Origin: 'https://evil.example' } })).status, 403);
  assert.strictEqual(Object.keys((await (await fetch(origin + '/api/state', { headers: { cookie: a.cookie } })).json()).days).length, 1);
  assert.strictEqual((await fetch(origin + '/api/everything', { method: 'DELETE', headers: { cookie: a.cookie, Origin: origin } })).status, 200);
  const sa = await (await fetch(origin + '/api/state', { headers: { cookie: a.cookie } })).json();
  assert.deepStrictEqual(sa.days, {}); assert.strictEqual(sa.child, null);
  const sb = await (await fetch(origin + '/api/state', { headers: { cookie: b.cookie } })).json();
  assert.deepStrictEqual(Object.keys(sb.days), ['2026-11-10']);
});

test('/healthz reports the fingerprint of the shipped code, the same one the public probe computes from main', async t => {
  const { origin } = await setup(t);
  const h = await (await fetch(origin + '/healthz')).json();
  const { execFileSync } = require('node:child_process');
  const path = require('node:path');
  const fromScript = execFileSync(process.execPath, [path.join(__dirname, '..', 'lib', 'build-id.js')]).toString().trim();
  assert.match(h.build, /^[0-9a-f]{12}$/);
  assert.strictEqual(h.build, fromScript);
});

test('sign-in error messages are shown in French, then English', async t => {
  const { origin } = await setup(t);
  const r = await fetch(origin + '/auth/callback?code=x&state=y', { redirect: 'manual' });
  assert.strictEqual(r.status, 400);
  assert.match(r.headers.get('content-type'), /text\/plain; charset=utf-8/);
  const body = await r.text();
  assert.match(body, /^Ce lien de connexion n’est plus valide\./);
  assert.match(body, /This sign-in link is not valid any more\./);
});

test('no page contacts a third party: fonts are served by the site itself', async t => {
  const { origin } = await setup(t);
  const fsx = require('node:fs'), pathx = require('node:path');
  const appDir = pathx.join(__dirname, '..', 'app');
  for (const f of fsx.readdirSync(appDir).filter(f => /\.(html|js)$/.test(f))) {
    const text = fsx.readFileSync(pathx.join(appDir, f), 'utf8');
    // resources the browser fetches by itself (a plain <a href> link the reader chooses to follow is not one)
    const remote = [...text.matchAll(/<(?:script|img|link|iframe|source|video|audio)\b[^>]*\b(?:src|href)=["'](?:https?:)?\/\/[^"']+|url\(["']?(?:https?:)?\/\/[^)]+|@import[^;]*\/\//g)].map(m => m[0]);
    assert.deepStrictEqual(remote, [], f + ' loads a remote resource');
  }
  const page = await fetch(origin + '/');
  const csp = page.headers.get('content-security-policy');
  assert.ok(!/https?:/.test(csp), 'CSP still allows a remote host: ' + csp);
  assert.match(csp, /font-src 'self'/);
  for (const name of ['fredoka', 'nunito']) {
    const r = await fetch(origin + '/fonts/' + name + '.woff2');
    assert.strictEqual(r.status, 200);
    assert.strictEqual(r.headers.get('content-type'), 'font/woff2');
    assert.strictEqual(Buffer.from(await r.arrayBuffer()).subarray(0, 4).toString('latin1'), 'wOF2');
  }
});

test('the privacy policy is public, bilingual, names the Law 25 officer, and every page links to it', async t => {
  const { origin } = await setup(t);
  for (const p of ['/confidentialite', '/privacy']) {
    const r = await fetch(origin + p); // no session
    assert.strictEqual(r.status, 200);
    assert.match(r.headers.get('content-type'), /text\/html/);
    const html = await r.text();
    assert.match(html, /<section id="fr" lang="fr-CA">[\s\S]*Politique de confidentialité/);
    assert.match(html, /<section id="en" lang="en">[\s\S]*Privacy policy/);
    assert.strictEqual((html.match(/Pierre Lévesque/g) || []).length, 2);
    assert.strictEqual((html.match(/mailto:support@takatak\.ca/g) || []).length, 2);
    assert.ok(!/<script/i.test(html), 'the policy page needs no script');
  }
  for (const p of ['/', '/foldable']) {
    assert.match(await (await fetch(origin + p)).text(), /<a href="\/confidentialite">Confidentialité · Privacy<\/a>/);
  }
});

test('the policy only promises what the code does: 12-hour session, 10-minute sign-in cookie, the two data buttons', () => {
  const fsx = require('node:fs'), pathx = require('node:path');
  const root = pathx.join(__dirname, '..');
  const server = fsx.readFileSync(pathx.join(root, 'server.js'), 'utf8');
  const policy = fsx.readFileSync(pathx.join(root, 'app', 'privacy.html'), 'utf8');
  const i18n = fsx.readFileSync(pathx.join(root, 'app', 'i18n.js'), 'utf8');
  assert.match(server, /SESSION_MAX_MS = 12 \* 60 \* 60 \* 1000/); assert.match(policy, /12 heures/); assert.match(policy, /12 hours/);
  assert.match(server, /STATE_MAX_S = 600/); assert.match(policy, /10 minutes/);
  for (const label of ['Télécharger une copie', 'Tout supprimer', 'Download a copy', 'Delete everything']) {
    assert.ok(i18n.includes("'" + label + "'"), label + ' is not a button label any more'); assert.ok(policy.includes(label));
  }
});

test('nothing about a child is saved before the parent agrees; agreeing is recorded, exported, and removed by delete everything', async t => {
  const { origin, signIn, agree } = await setup(t);
  const a = await signIn(ID_A, { consent: false }), b = await signIn(ID_B);
  const h = { cookie: a.cookie, 'Content-Type': 'application/json', Origin: origin };
  const state = async () => (await fetch(origin + '/api/state', { headers: { cookie: a.cookie } })).json();
  let s = await state();
  assert.strictEqual(s.consent, null); assert.match(s.policyVersion, /^\d{4}-\d{2}-\d{2}$/);
  for (const [url, body] of [['/api/days/2026-11-10', DAY], ['/api/child', { name: 'Sam' }]]) {
    const r = await fetch(origin + url, { method: 'PUT', headers: h, body: JSON.stringify(body) });
    assert.strictEqual(r.status, 403); assert.strictEqual((await r.json()).code, 'consent_required');
  }
  s = await state(); assert.deepStrictEqual(s.days, {}); assert.strictEqual(s.child, null);
  // consent must be explicit, for the current policy, same-origin, and signed in
  const put = (body, headers = h) => fetch(origin + '/api/consent', { method: 'PUT', headers, body: JSON.stringify(body) });
  assert.strictEqual((await put({ accepted: true, version: '2000-01-01' })).status, 400);
  assert.strictEqual((await put({ version: s.policyVersion })).status, 400);
  assert.strictEqual((await put({ accepted: true, version: s.policyVersion }, { ...h, Origin: 'https://evil.example' })).status, 403);
  assert.strictEqual((await put({ accepted: true, version: s.policyVersion }, { 'Content-Type': 'application/json', Origin: origin })).status, 401);
  assert.strictEqual((await state()).consent, null);
  assert.strictEqual((await agree(a.cookie)).status, 200);
  s = await state();
  assert.strictEqual(s.consent.version, s.policyVersion); assert.ok(Math.abs(Date.now() - Date.parse(s.consent.at)) < 60000);
  assert.strictEqual((await fetch(origin + '/api/days/2026-11-10', { method: 'PUT', headers: h, body: JSON.stringify(DAY) })).status, 200);
  const exported = await (await fetch(origin + '/api/export', { headers: { cookie: a.cookie } })).json();
  assert.strictEqual(exported.consent.version, s.policyVersion);
  // withdrawing: delete everything also removes the agreement, for this account only
  assert.strictEqual((await fetch(origin + '/api/everything', { method: 'DELETE', headers: h })).status, 200);
  s = await state(); assert.strictEqual(s.consent, null);
  assert.strictEqual((await fetch(origin + '/api/child', { method: 'PUT', headers: h, body: JSON.stringify({ name: 'Sam' }) })).status, 403);
  const sb = await (await fetch(origin + '/api/state', { headers: { cookie: b.cookie } })).json();
  assert.ok(sb.consent, 'the other account keeps its own agreement');
});

test('the version a parent agrees to is the date printed on the policy', () => {
  const fsx = require('node:fs'), pathx = require('node:path'), root = pathx.join(__dirname, '..');
  const version = /const POLICY_VERSION = '(\d{4})-(\d{2})-(\d{2})'/.exec(fsx.readFileSync(pathx.join(root, 'server.js'), 'utf8'));
  const policy = fsx.readFileSync(pathx.join(root, 'app', 'privacy.html'), 'utf8');
  const fr = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'][+version[2] - 1];
  const en = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][+version[2] - 1];
  assert.ok(policy.includes('Dernière mise à jour : ' + +version[3] + ' ' + fr + ' ' + version[1]));
  assert.ok(policy.includes('Last updated: ' + en + ' ' + +version[3] + ', ' + version[1]));
});
