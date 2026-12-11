'use strict';
const assert = require('node:assert/strict');
const { spawn, spawnSync } = require('node:child_process');
const { mkdtempSync, rmSync } = require('node:fs');
const { tmpdir } = require('node:os');
const path = require('node:path');
const net = require('node:net');

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(error => error ? reject(error) : resolve(port));
    });
  });
}
async function until(check, label, attempts = 60) {
  for (let i = 0; i < attempts; i++) {
    try { const value = await check(); if (value) return value; } catch {}
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  throw new Error('Timed out waiting for ' + label);
}
(async () => {
  const root = path.join(__dirname, '..');
  const appPort = await freePort(), debugPort = await freePort();
  const profile = mkdtempSync(path.join(tmpdir(), 'beh4vior-chrome-'));
  const browser = spawnSync('sh', ['-lc', 'command -v google-chrome || command -v chromium || command -v chromium-browser'], {encoding:'utf8'});
  const chromePath = browser.stdout.trim();
  assert.ok(chromePath, 'Chrome/Chromium must be installed on the CI runner');
  let server, chrome, socket;
  try {
    server = spawn(process.execPath, ['server.js'], {
      cwd: root, env: {...process.env, PORT:String(appPort), BEH4VIOR_DEMO:'1', NODE_ENV:'development'},
      stdio:'ignore'
    });
    const origin = 'http://127.0.0.1:' + appPort;
    await until(async () => (await fetch(origin + '/foldable')).status === 200, 'local invented-data worksheet');
    chrome = spawn(chromePath, [
      '--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--disable-gpu',
      '--no-first-run', '--no-default-browser-check', '--remote-allow-origins=*',
      '--remote-debugging-address=127.0.0.1', '--remote-debugging-port=' + debugPort,
      '--user-data-dir=' + profile, 'about:blank'
    ], {stdio:'ignore'});
    const version = await until(async () => {
      const response = await fetch('http://127.0.0.1:' + debugPort + '/json/version');
      return response.ok ? response.json() : null;
    }, 'Chrome DevTools endpoint');
    socket = new WebSocket(version.webSocketDebuggerUrl);
    await new Promise((resolve, reject) => {
      socket.addEventListener('open', resolve, {once:true});
      socket.addEventListener('error', reject, {once:true});
    });
    let nextId = 0;
    const pending = new Map();
    socket.addEventListener('message', event => {
      const message = JSON.parse(event.data);
      if (message.id && pending.has(message.id)) {
        const {resolve, reject} = pending.get(message.id);
        pending.delete(message.id);
        message.error ? reject(new Error(message.error.message)) : resolve(message.result || {});
      }
    });
    function send(method, params = {}, sessionId) {
      const id = ++nextId;
      return new Promise((resolve, reject) => {
        pending.set(id, {resolve, reject});
        socket.send(JSON.stringify({id, method, params, ...(sessionId ? {sessionId} : {})}));
      });
    }
    const target = await send('Target.createTarget', {url:'about:blank'});
    await send('Target.activateTarget', {targetId:target.targetId});
    const attached = await send('Target.attachToTarget', {targetId:target.targetId, flatten:true});
    const session = attached.sessionId;
    await send('Page.enable', {}, session);
    await send('Page.bringToFront', {}, session);
    await send('Runtime.enable', {}, session);
    await send('Page.navigate', {url:origin + '/foldable'}, session);
    async function evaluate(expression) {
      const result = await send('Runtime.evaluate', {expression, returnByValue:true, awaitPromise:true}, session);
      if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || 'Browser evaluation failed');
      return result.result && result.result.value;
    }
    await until(async () => (await evaluate("document.querySelectorAll('#goals-editor button.choice').length")) === 11, 'four-goal controls');
    const first = await evaluate("(() => { const b=document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=sad]'); b.focus(); return document.activeElement===b; })()");
    assert.equal(first, true, 'first binary sad choice can receive focus');
    async function key(key, code, keyCode) {
      await send('Input.dispatchKeyEvent', {type:'rawKeyDown', key, code, windowsVirtualKeyCode:keyCode, nativeVirtualKeyCode:keyCode}, session);
      await send('Input.dispatchKeyEvent', {type:'char', key, code, text:key === ' ' ? ' ' : key === 'Enter' ? '\\r' : key, unmodifiedText:key === ' ' ? ' ' : key === 'Enter' ? '\\r' : key}, session);
      await send('Input.dispatchKeyEvent', {type:'keyUp', key, code, windowsVirtualKeyCode:keyCode, nativeVirtualKeyCode:keyCode}, session);
    }
    await key('Enter', 'Enter', 13);
    let state = await evaluate("(() => { const b=document.activeElement; return {rating:b.dataset.rating, pressed:b.getAttribute('aria-pressed'), outline:getComputedStyle(b).outlineWidth, focus:b.matches(':focus-visible')}; })()");
    assert.deepEqual(state, {rating:'sad', pressed:'true', outline:'3px', focus:true}, 'keyboard activation selects the face, keeps focus, and shows focus ring');
    await key('Tab', 'Tab', 9);
    state = await evaluate("({rating:document.activeElement.dataset.rating, label:document.activeElement.getAttribute('aria-label')})");
    assert.equal(state.rating, 'happy', 'Tab advances to the next available binary choice, skipping neutral');
    await key(' ', 'Space', 32);
    state = await evaluate("({rating:document.activeElement.dataset.rating, pressed:document.activeElement.getAttribute('aria-pressed'), focus:document.activeElement.matches(':focus-visible')})");
    assert.deepEqual(state, {rating:'happy', pressed:'true', focus:true}, 'Space selects the focused smiley and preserves keyboard focus');
    await key(' ', 'Space', 32);
    assert.equal(await evaluate("document.activeElement.getAttribute('aria-pressed')"), 'false', 'Space toggles the selected smiley off');
    const neutral = await evaluate("(() => { const b=document.querySelector('#goals-editor').children[1].querySelector('button.choice[data-rating=ok]'); b.focus(); return document.activeElement===b; })()");
    assert.equal(neutral, true, 'neutral choice is available on a 30-point goal');
    await key('Enter', 'Enter', 13);
    assert.equal(await evaluate("document.activeElement.getAttribute('aria-pressed')"), 'true', 'neutral 30-point rating is keyboard-operable');
    await send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:2,mobile:true}, session);
    const mobile = await evaluate("({width:innerWidth,scrollWidth:document.documentElement.scrollWidth,bodyWidth:document.body.scrollWidth})");
    assert.ok(mobile.scrollWidth <= mobile.width && mobile.bodyWidth <= mobile.width, '390px mobile viewport has no page-level horizontal overflow');
    await send('Page.navigate', {url:origin + '/foldable?mode=three'}, session);
    await until(async () => (await evaluate("document.querySelectorAll('#goals-editor button.choice').length")) === 9, 'three-goal controls');
    const threeNeutral = await evaluate("(() => { const b=document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=ok]'); b.focus(); return document.activeElement===b; })()");
    assert.equal(threeNeutral, true, 'three-goal mode exposes all three face choices on the first goal');
    await key('Enter', 'Enter', 13);
    assert.equal(await evaluate("document.activeElement.getAttribute('aria-pressed')"), 'true', 'three-goal neutral choice works with keyboard');
    console.log('Browser interaction QA passed: Enter/Space, focus retention and visible focus ring, Tab order, aria-pressed, toggle-off, binary neutral guard, 390px mobile overflow, and three-goal keyboard mode. Synthetic/demo data only.');
  } finally {
    try { if (socket && socket.readyState === WebSocket.OPEN) socket.close(); } catch {}
    try { if (chrome && !chrome.killed) chrome.kill('SIGTERM'); } catch {}
    try { if (server && !server.killed) server.kill('SIGTERM'); } catch {}
    try { rmSync(profile, {recursive:true, force:true}); } catch {}
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
