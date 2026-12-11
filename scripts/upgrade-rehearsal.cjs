'use strict';
// Upgrade rehearsal on a THROWAWAY PostgreSQL. It drops and recreates the table: never point it at a real database.
//
// Question it answers before anyone presses Redeploy: does the code on main start on a database created and
// filled by the code of the image now in production, and does every parent still see exactly their own data?
//
//   1. OLD tree (the last commit before PR #15, older than the fingerprint) creates the table and writes
//   2. NEW tree (main) starts on the same database: same data, accounts isolated, export, new write
//   3. optional CONSENT tree (PR #27): existing data kept, writes wait for consent
//   4. NEW tree again (rolling #27 back): still reads everything; Delete everything leaves no row
//
// Usage: BEH4VIOR_TEST_DATABASE_URL=postgres://... node scripts/upgrade-rehearsal.cjs OLD_DIR NEW_DIR [CONSENT_DIR]
// Each DIR holds server.js, lib/, app/ of one version (git archive <ref> server.js lib app | tar -x -C DIR)
// plus node_modules. The CI job "postgres" in .github/workflows/tests.yml does exactly that. Invented data only.
const assert = require('node:assert'), http = require('node:http'), crypto = require('node:crypto');
const path = require('node:path');
const URL_PG = process.env.BEH4VIOR_TEST_DATABASE_URL, TOKEN = 'test-service-token-0123456789';
const A = '11111111-1111-4111-8111-111111111111', B = '22222222-2222-4222-8222-222222222222';
const DAY = d => ({ faces: { circle: 'happy', recessAM: 'sad' }, cellNotes: { recessAM: 'invented note ' + d }, proud: 'p', notes: '', goals: [{ period: 'recessAM', text: 'Come inside', kind: 'fix', from: d, why: '' }] });
const listen = h => new Promise(r => { const s = http.createServer(h); s.listen(0, '127.0.0.1', () => r(s)); });
async function boot(tree) {
  const codes = new Map();
  const v1 = await listen((req, res) => { let b = ''; req.on('data', c => b += c); req.on('end', () => {
    const { code } = JSON.parse(b); const id = codes.get(code); codes.delete(code);
    res.writeHead(id ? 200 : 403, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(id ? { ok: true, session: { masterIdentityId: id, displayName: 'Parent', productCode: 'beh4vior', entitlements: ['beh4vior_free'], expiresAt: new Date(Date.now() + 3600e3).toISOString() } } : { ok: false })); }); });
  const v1o = 'http://127.0.0.1:' + v1.address().port;
  const { createApp } = require(tree + '/server.js');
  const app = createApp({ TAKATAK_BEH4VIOR_LAUNCH_URL: v1o + '/l', TAKATAK_BEH4VIOR_EXCHANGE_URL: v1o + '/x', TAKATAK_BEH4VIOR_SERVICE_TOKEN: TOKEN, BEH4VIOR_SESSION_SECRET: 'x'.repeat(40), DATABASE_URL: URL_PG });
  await app.storage.init(); // exactly what server.js does at start-up, on the EXISTING table
  const srv = await listen(app.handler); const origin = 'http://127.0.0.1:' + srv.address().port;
  async function signIn(id) {
    const st = await fetch(origin + '/auth/start', { redirect: 'manual' });
    const sc = st.headers.getSetCookie()[0].split(';')[0], state = new URL(st.headers.get('location')).searchParams.get('state');
    const c = crypto.randomBytes(32).toString('base64url'); codes.set(c, id);
    const cb = await fetch(origin + '/auth/callback?code=' + c + '&state=' + state, { redirect: 'manual', headers: { cookie: sc } });
    const cookie = (cb.headers.getSetCookie().find(x => x.startsWith('b4s=') && !x.includes('Max-Age=0')) || '').split(';')[0];
    assert.ok(cookie, 'signed in');
    const h = { cookie, 'Content-Type': 'application/json', Origin: origin };
    return { get: async p => { const r = await fetch(origin + p, { headers: { cookie } }); return { status: r.status, body: await r.json().catch(() => null) }; },
      send: async (m, p, body) => (await fetch(origin + p, { method: m, headers: h, body: body === undefined ? undefined : JSON.stringify(body) })).status };
  }
  const health = await (await fetch(origin + '/healthz')).json();
  return { signIn, health, close: () => { v1.close(); srv.close(); } };
}
const log = (...a) => console.log(...a);
const [OLD, NEW, CONSENT] = process.argv.slice(2).map(d => path.resolve(d));
if (!URL_PG || !OLD || !NEW) { console.error('usage: BEH4VIOR_TEST_DATABASE_URL=... node scripts/upgrade-rehearsal.cjs OLD_DIR NEW_DIR [CONSENT_DIR]'); process.exit(2); }
(async () => {
  const { Pool } = require('pg');
  const pool = new Pool({ connectionString: URL_PG }); await pool.query('drop table if exists beh4vior_docs');
  // 1. the code of the image now in production creates the table and writes
  let s = await boot(OLD); let a = await s.signIn(A), b = await s.signIn(B);
  assert.strictEqual(await a.send('PUT', '/api/days/2026-11-10', DAY('2026-11-10')), 200);
  assert.strictEqual(await a.send('PUT', '/api/days/2026-11-11', DAY('2026-11-11')), 200);
  assert.strictEqual(await a.send('PUT', '/api/child', { name: 'Sam' }), 200);
  assert.strictEqual(await b.send('PUT', '/api/days/2026-11-12', DAY('2026-11-12')), 200);
  const before = (await a.get('/api/state')).body;
  log('1 OLD image code   | health', JSON.stringify(s.health), '| A days', Object.keys(before.days), 'child', before.child.name); s.close();
  const rows1 = (await pool.query('select count(*)::int n from beh4vior_docs')).rows[0].n;
  // 2. main starts on the same database
  s = await boot(NEW); a = await s.signIn(A); b = await s.signIn(B);
  const sa = (await a.get('/api/state')).body, sb = (await b.get('/api/state')).body;
  assert.deepStrictEqual(sa.days, before.days); assert.deepStrictEqual(sa.child, before.child);
  assert.deepStrictEqual(Object.keys(sb.days), ['2026-11-12']); assert.strictEqual(sb.child, null);
  const ex = await a.get('/api/export'); assert.strictEqual(ex.status, 200); assert.deepStrictEqual(Object.keys(ex.body.days).sort(), ['2026-11-10', '2026-11-11']);
  if (sa.policyVersion) { // NEW already has the consent step (after PR #27 is merged): old data is kept, writing waits for the parent
    assert.strictEqual(sa.consent, null);
    assert.strictEqual(await a.send('PUT', '/api/days/2026-11-13', DAY('2026-11-13')), 403);
    assert.strictEqual(await a.send('PUT', '/api/consent', { accepted: true, version: sa.policyVersion }), 200);
  }
  assert.strictEqual(await a.send('PUT', '/api/days/2026-11-13', DAY('2026-11-13')), 200);
  assert.strictEqual((await pool.query(`select count(*)::int n from beh4vior_docs where kind <> 'consent'`)).rows[0].n, rows1 + 1);
  log('2 MAIN on same DB  | health', JSON.stringify(s.health), '| A sees its 2 old days + child unchanged; B sees only its own; export 200; new write 200'); s.close();
  let expectDays = 3, st;
  if (CONSENT) {
    // 3. PR #27 (consent) starts on the same database: old data kept, writes wait for consent
    s = await boot(CONSENT); a = await s.signIn(A); b = await s.signIn(B);
    st = (await a.get('/api/state')).body;
    assert.strictEqual(st.consent, null); assert.strictEqual(Object.keys(st.days).length, 3); assert.strictEqual(st.child.name, 'Sam');
    assert.strictEqual(await a.send('PUT', '/api/days/2026-11-14', DAY('2026-11-14')), 403);
    assert.strictEqual((await a.get('/api/export')).status, 200);
    assert.strictEqual(await a.send('PUT', '/api/consent', { accepted: true, version: st.policyVersion }), 200);
    assert.strictEqual(await a.send('PUT', '/api/days/2026-11-14', DAY('2026-11-14')), 200);
    log('3 PR #27 on same DB| health', JSON.stringify(s.health), '| existing data intact; write 403 before consent, 200 after; export always allowed'); s.close();
    expectDays = 4;
  } else log('3 (no consent tree given: step skipped)');
  // 4. back to main (rollback of #27): the consent row must not break anything
  s = await boot(NEW); a = await s.signIn(A); b = await s.signIn(B);
  st = (await a.get('/api/state')).body; assert.strictEqual(Object.keys(st.days).length, expectDays); assert.strictEqual(st.child.name, 'Sam');
  assert.strictEqual(await a.send('DELETE', '/api/everything'), 200);
  st = (await a.get('/api/state')).body; assert.deepStrictEqual(st.days, {}); assert.strictEqual(st.child, null);
  assert.strictEqual((await pool.query('select count(*)::int n from beh4vior_docs where identity_id = $1', [A])).rows[0].n, 0);
  assert.deepStrictEqual(Object.keys((await b.get('/api/state')).body.days), ['2026-11-12']);
  log('4 MAIN again       | A reads its', expectDays, 'days; Delete everything leaves 0 rows for A in the table (consent row included); B intact'); s.close();
  await pool.end(); log('REHEARSAL PASS'); process.exit(0);
})().catch(e => { console.error('REHEARSAL FAIL', e); process.exit(1); });
