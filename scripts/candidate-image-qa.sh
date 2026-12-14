#!/usr/bin/env bash
# CI only: the built combined candidate, a synthetic HTTPS identity service,
# and a fresh disposable PostgreSQL container. Never point at production.
set -euo pipefail
image="beh4vior-candidate-ci:local"
net="b4-candidate-$GITHUB_RUN_ID-$GITHUB_RUN_ATTEMPT"
db="$net-db"
mock="$net-v1"
app="$net-app"
scratch="$(mktemp -d)"
cleanup() {
  docker rm -fv "$app" "$mock" "$db" >/dev/null 2>&1 || true
  docker network rm "$net" >/dev/null 2>&1 || true
  rm -rf "$scratch"
}
trap cleanup EXIT
chmod 755 "$scratch"
# Ephemeral test certificate, not a production credential.
openssl req -x509 -newkey rsa:2048 -nodes -days 1 -subj /CN=v1 \
  -addext 'subjectAltName=DNS:v1' -keyout "$scratch/key.pem" \
  -out "$scratch/cert.pem" >/dev/null 2>&1
chmod 644 "$scratch/key.pem" "$scratch/cert.pem"
cat > "$scratch/v1.cjs" <<'NODE'
const https = require('node:https');
const fs = require('node:fs');
const codes = new Map([
  ['A'.repeat(43), 'ci-adult-a'], ['B'.repeat(43), 'ci-adult-b'],
  ['C'.repeat(43), 'ci-unapproved'], ['D'.repeat(43), 'ci-adult-a']
]);
const send = (res, status, data) => {
  res.writeHead(status, {'Content-Type':'application/json'});
  res.end(JSON.stringify(data));
};
https.createServer({key:fs.readFileSync('/ci/key.pem'),cert:fs.readFileSync('/ci/cert.pem')}, (req,res) => {
  if (req.method === 'GET' && req.url === '/ready') return send(res,200,{ok:true});
  if (req.method !== 'POST' || req.url !== '/exchange' ||
      req.headers.authorization !== 'Bearer synthetic-ci-placeholder-not-real') return send(res,403,{ok:false});
  let body = '';
  req.on('data', c => { body += c; });
  req.on('end', () => {
    try {
      const {code} = JSON.parse(body);
      const id = codes.get(code);
      if (!id) return send(res,403,{ok:false});
      codes.delete(code);
      send(res,200,{ok:true,session:{masterIdentityId:id,displayName:'Synthetic adult',
        productCode:'beh4vior',entitlements:['beh4vior_free'],expiresAt:new Date(Date.now()+3600000).toISOString()}});
    } catch { send(res,400,{ok:false}); }
  });
}).listen(8443,'0.0.0.0');
NODE
chmod 644 "$scratch/v1.cjs"
docker pull postgres:16
docker network create --internal "$net" >/dev/null
docker run -d --name "$db" --network "$net" --network-alias db \
  -e POSTGRES_USER=b4 -e POSTGRES_PASSWORD=ci-fixture-only \
  -e POSTGRES_DB=beh4vior_ci postgres:16 >/dev/null
for attempt in {1..30}; do
  if docker exec "$db" pg_isready -h 127.0.0.1 -U b4 -d beh4vior_ci >/dev/null 2>&1; then break; fi
  sleep 2
done
docker exec "$db" pg_isready -h 127.0.0.1 -U b4 -d beh4vior_ci >/dev/null
docker run -d --name "$mock" --network "$net" --network-alias v1 \
  --mount "type=bind,src=$scratch,dst=/ci,readonly" \
  --entrypoint node "$image" /ci/v1.cjs >/dev/null
docker run -d --name "$app" --network "$net" \
  --mount "type=bind,src=$scratch/cert.pem,dst=/ci-test-ca.pem,readonly" \
  -e NODE_EXTRA_CA_CERTS=/ci-test-ca.pem \
  -e DATABASE_URL=postgres://b4:ci-fixture-only@db:5432/beh4vior_ci \
  -e BEH4VIOR_PUBLIC_ORIGIN=https://beh4vior.example.invalid \
  -e TAKATAK_BEH4VIOR_LAUNCH_URL=https://v1:8443/launch \
  -e TAKATAK_BEH4VIOR_EXCHANGE_URL=https://v1:8443/exchange \
  -e TAKATAK_BEH4VIOR_SERVICE_TOKEN=synthetic-ci-placeholder-not-real \
  -e BEH4VIOR_SESSION_SECRET=synthetic-ci-placeholder-not-a-real-secret \
  -e BEH4VIOR_PILOT_MASTER_IDS=ci-adult-a,ci-adult-b \
  "$image" >/dev/null
for attempt in {1..45}; do
  if [ "$(docker inspect -f '{{.State.Health.Status}}' "$app")" = healthy ]; then break; fi
  sleep 2
done
test "$(docker inspect -f '{{.State.Health.Status}}' "$app")" = healthy
docker exec "$app" node -e 'fetch("https://v1:8443/ready",{signal:AbortSignal.timeout(5000)}).then(r=>{if(!r.ok)process.exitCode=1}).catch(()=>{process.exitCode=1})'
docker exec -i "$app" node - "$(node lib/build-id.js)" <<'NODE'
const assert = require('node:assert/strict');
const fs = require('node:fs');
const base = 'http://127.0.0.1:3000';
const origin = 'https://beh4vior.example.invalid';
const request = (path, {cookie, method='GET', body, requestOrigin=origin}={}) =>
  fetch(base+path, {method,redirect:'manual',signal:AbortSignal.timeout(10000),
    headers:{...(cookie?{Cookie:cookie}:{}),...(method!=='GET'?{Origin:requestOrigin}:{}),
      ...(body!==undefined?{'Content-Type':'application/json'}:{})},
    ...(body!==undefined?{body:JSON.stringify(body)}:{})});
const state = async cookie => {
  const r = await request('/api/state',{cookie}); assert.equal(r.status,200);
  return r.json();
};
const expectStatus = async (path, opts, status) => {
  const r=await request(path,opts); assert.equal(r.status,status,path); return r;
};
async function signIn(code, expectedStatus=303) {
  const start=await expectStatus('/auth/start',{},303);
  const launch=new URL(start.headers.get('location'));
  assert.equal(launch.origin+launch.pathname,'https://v1:8443/launch');
  const state=launch.searchParams.get('state');
  assert.match(state,/^[A-Za-z0-9_-]{43}$/);
  const stateHeader=start.headers.getSetCookie().find(v=>v.startsWith('__Host-b4state='));
  assert.match(stateHeader,/; Secure/); assert.match(stateHeader,/; HttpOnly/);
  const stateCookie=stateHeader.split(';')[0];
  const callback=await expectStatus('/auth/callback?code='+code.repeat(43)+'&state='+state,{cookie:stateCookie},expectedStatus);
  const session=callback.headers.getSetCookie().find(v=>v.startsWith('__Host-b4s='));
  if(expectedStatus!==303){assert.equal(session,undefined);return null;}
  assert.match(session,/; Secure/); assert.match(session,/; HttpOnly/);
  assert.match(session,/; SameSite=Lax/);
  return session.split(';')[0];
}
async function consent(cookie, version) {
  await expectStatus('/api/consent',{cookie,method:'PUT',body:{accepted:true,version}},200);
}
const putDay=(cookie,notes)=>({cookie,method:'PUT',body:{faces:{circle:'happy'},notes}});
(async()=>{
  assert.ok(process.getuid()!==0);
  const h=await (await expectStatus('/healthz',{},200)).json();
  assert.equal(h.ok,true); assert.equal(h.mode,'app'); assert.equal(h.signIn,'takatak-v1');
  assert.equal(h.storage,'postgres'); assert.equal(h.build,process.argv[2]);
  const routes=[
    ['/','index.html','text/html'],['/index.html','index.html','text/html'],
    ['/foldable','foldable.html','text/html'],['/foldable.html','foldable.html','text/html'],
    ['/privacy','privacy.html','text/html'],['/confidentialite','privacy.html','text/html'],
    ['/app.js','app.js','text/javascript'],['/i18n.js','i18n.js','text/javascript'],
    ['/foldable.js','foldable.js','text/javascript'],['/foldable-core.js','foldable-core.js','text/javascript'],
    ['/tracing-core.js','tracing-core.js','text/javascript'],['/storage.js','storage-server.js','text/javascript'],
    ['/fonts/fredoka.woff2','fonts/fredoka.woff2','font/woff2'],['/fonts/nunito.woff2','fonts/nunito.woff2','font/woff2']
  ];
  for(const [route,file,mime] of routes){
    const r=await expectStatus(route,{},200);
    assert.equal(r.headers.get('content-type').split(';')[0],mime,route);
    assert.ok(Buffer.from(await r.arrayBuffer()).equals(fs.readFileSync('/srv/app/'+file)),route);
  }
  console.log('CANDIDATE RUNTIME HEALTH AND STATIC PASS: '+routes.length+'/'+routes.length+' build='+h.build);
  await expectStatus('/api/state',{},401);
  await expectStatus('/api/state',{cookie:'__Host-b4s=forged.forged'},401);
  const a=await signIn('A'), b=await signIn('B');
  await signIn('C',403); await signIn('A',403);
  console.log('CANDIDATE SYNTHETIC TLS AUTH PASS: A/B allowed, unapproved and reused code refused');
  const first=await state(a);
  assert.equal(first.consent,null); assert.deepEqual(first.days,{});
  const denied=await expectStatus('/api/days/2026-01-02',putDay(a,'fixture A'),403);
  assert.equal((await denied.json()).code,'consent_required');
  await expectStatus('/api/consent',{cookie:a,method:'PUT',body:{accepted:true,version:'invalid'}},400);
  await consent(a,first.policyVersion);
  await consent(b,(await state(b)).policyVersion);
  await expectStatus('/api/days/2026-01-02',{...putDay(a,'fixture A'),requestOrigin:'https://other.invalid'},403);
  await expectStatus('/api/days/2026-01-02',putDay(a,'fixture A'),200);
  await expectStatus('/api/days/2026-01-02',putDay(b,'fixture B'),200);
  await expectStatus('/api/child',{cookie:a,method:'PUT',body:{name:'Fixture A'}},200);
  const another=await signIn('D');
  assert.equal((await state(another)).days['2026-01-02'].notes,'fixture A');
  const bs=await state(b);
  assert.equal(bs.days['2026-01-02'].notes,'fixture B'); assert.equal(bs.child,null);
  const exported=await expectStatus('/api/export',{cookie:a},200);
  assert.match(exported.headers.get('content-disposition'),/^attachment;/);
  const data=await exported.json();
  assert.equal(data.days['2026-01-02'].notes,'fixture A');
  assert.equal(data.child.name,'Fixture A'); assert.equal(data.consent.version,first.policyVersion);
  await expectStatus('/api/everything',{cookie:a,method:'DELETE'},200);
  const erased=await state(another);
  assert.equal(erased.consent,null); assert.equal(erased.child,null); assert.deepEqual(erased.days,{});
  await expectStatus('/api/days/2026-01-02',putDay(another,'fixture A'),403);
  assert.equal((await state(b)).days['2026-01-02'].notes,'fixture B');
  console.log('CANDIDATE CONSENT, RELOAD, ISOLATION, EXPORT, DELETE AND WITHDRAWAL PASS');
})().catch(err=>{console.error(err.message);process.exitCode=1;});
NODE
# Database rows are synthetic and isolated. Prove A's deletion persisted and B remains.
test "$(docker exec "$db" psql -X -At -v ON_ERROR_STOP=1 -U b4 -d beh4vior_ci -c "SELECT count(*) FROM beh4vior_docs WHERE identity_id='ci-adult-a'")" = 0
test "$(docker exec "$db" psql -X -At -v ON_ERROR_STOP=1 -U b4 -d beh4vior_ci -c "SELECT count(*) FROM beh4vior_docs WHERE identity_id='ci-adult-b' AND kind='day'")" = 1
echo 'CANDIDATE DATABASE ISOLATION AFTER DELETE PASS'
