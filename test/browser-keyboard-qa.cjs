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
  let server, chrome, socket, chromeStderr = '';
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
    ], {stdio:['ignore','ignore','pipe']});
    chrome.stderr.setEncoding('utf8');
    chrome.stderr.on('data', chunk => { chromeStderr = (chromeStderr + chunk).slice(-4000); });
    const version = await until(async () => {
      const response = await fetch('http://127.0.0.1:' + debugPort + '/json/version');
      return response.ok ? response.json() : null;
    }, 'Chrome DevTools endpoint', 120).catch(error => { throw new Error(error.message + '\\nChrome stderr: ' + chromeStderr); });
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
    async function clickChoice(selector) {
      const rect = await evaluate("(() => { const b=document.querySelector(" + JSON.stringify(selector) + "); if (!b) return null; b.scrollIntoView({block:'center'}); const r=b.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()");
      assert.ok(rect, 'choice exists: ' + selector);
      await send('Input.dispatchMouseEvent', {type:'mouseMoved', x:rect.x, y:rect.y}, session);
      await send('Input.dispatchMouseEvent', {type:'mousePressed', x:rect.x, y:rect.y, button:'left', clickCount:1}, session);
      await send('Input.dispatchMouseEvent', {type:'mouseReleased', x:rect.x, y:rect.y, button:'left', clickCount:1}, session);
    }
    await clickChoice("#goals-editor > div:nth-child(1) button.choice[data-rating=sad]");
    let state = await evaluate("(() => { const b=document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=sad]'); return {pressed:b.getAttribute('aria-pressed'), active:document.activeElement===b}; })()");
    assert.deepEqual(state, {pressed:'true', active:true}, 'real Chrome click selects the binary choice and retains the focused control');
    async function tab() {
      await send('Input.dispatchKeyEvent', {type:'keyDown', key:'Tab', code:'Tab', windowsVirtualKeyCode:9, nativeVirtualKeyCode:9}, session);
      await send('Input.dispatchKeyEvent', {type:'keyUp', key:'Tab', code:'Tab', windowsVirtualKeyCode:9, nativeVirtualKeyCode:9}, session);
    }
    await tab();
    state = await evaluate("({rating:document.activeElement.dataset.rating, focus:document.activeElement.matches(':focus-visible')})");
    assert.deepEqual(state, {rating:'happy', focus:true}, 'real Tab navigation advances to the next binary choice and displays the focus ring');
    // Native keyboard activation: no DOM click or synthetic JS event fallback.
    async function activate(key, code, vk, text) {
      await send('Input.dispatchKeyEvent', {type:'keyDown', key, code, windowsVirtualKeyCode:vk, nativeVirtualKeyCode:vk, text, unmodifiedText:text}, session);
      await send('Input.dispatchKeyEvent', {type:'keyUp', key, code, windowsVirtualKeyCode:vk, nativeVirtualKeyCode:vk}, session);
    }
    for (const [key, code, vk, text] of [['Enter','Enter',13,'\r'],[' ','Space',32,' ']]) {
      await activate(key, code, vk, text);
      await until(async () => (await evaluate("document.activeElement.getAttribute('aria-pressed')")) === 'true', code + ' selects');
      assert.equal(await evaluate("document.activeElement.dataset.rating"), 'happy');
      await activate(key, code, vk, text);
      await until(async () => (await evaluate("document.activeElement.getAttribute('aria-pressed')")) === 'false', code + ' deselects');
      assert.equal(await evaluate("document.activeElement.matches(':focus-visible')"), true);
    }
    console.log('Native Chrome Enter and Space selection/deselection passed.');
    await clickChoice("#goals-editor > div:nth-child(1) button.choice[data-rating=happy]");
    state = await evaluate("({rating:document.activeElement.dataset.rating, pressed:document.activeElement.getAttribute('aria-pressed')})");
    assert.deepEqual(state, {rating:'happy', pressed:'true'}, 'real Chrome click updates the selected state without removing focus');
    await clickChoice("#goals-editor > div:nth-child(1) button.choice[data-rating=happy]");
    assert.equal(await evaluate("document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=happy]').getAttribute('aria-pressed')"), 'false', 'second click toggles the choice off');
    assert.equal(await evaluate("!!document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=ok]')"), false, 'four-goal binary objective has no neutral choice');
    await clickChoice("#goals-editor > div:nth-child(2) button.choice[data-rating=ok]");
    assert.equal(await evaluate("document.querySelector('#goals-editor').children[1].querySelector('button.choice[data-rating=ok]').getAttribute('aria-pressed')"), 'true', 'neutral choice is selectable on a 30-point objective');
    await send('Emulation.setDeviceMetricsOverride', {width:390,height:844,deviceScaleFactor:2,mobile:true}, session);
    async function checkMobile(mode) {
      for (const lang of ['fr', 'en', 'es']) {
        const mobile = await evaluate(`(() => {
          const picker = document.getElementById('lang');
          picker.value = ${JSON.stringify(lang)};
          picker.dispatchEvent(new Event('change'));
          const select = document.getElementById('mode'), rect = select.getBoundingClientRect();
          return {lang: document.documentElement.lang.split('-')[0], mode: select.value,
            width: innerWidth, root: document.documentElement.scrollWidth, body: document.body.scrollWidth,
            left: rect.left, right: rect.right};
        })()`);
        assert.equal(mobile.lang, lang);
        assert.equal(mobile.mode, mode);
        assert.equal(mobile.width, 390);
        assert.ok(mobile.root <= mobile.width && mobile.body <= mobile.width &&
          mobile.left >= 0 && mobile.right > mobile.left && mobile.right <= mobile.width,
          'Visible mode selector and no page overflow: ' + JSON.stringify(mobile));
      }
    }
    await checkMobile('four');
    await evaluate('localStorage.clear()'); // isolate the optional three-goal preview from the four-goal fixture
    await send('Page.navigate', {url:origin + '/foldable?mode=three'}, session);
    await until(async () => (await evaluate("document.querySelectorAll('#goals-editor button.choice').length")) === 9, 'three-goal controls');
    const threeGoalNeutral = await evaluate("(() => { const b=document.querySelector('#goals-editor').children[0].querySelector('button.choice[data-rating=ok]'); return !!b && b.getAttribute('aria-pressed') === 'false'; })()");
    assert.equal(threeGoalNeutral, true, 'three-goal mode exposes an initially unselected neutral choice on its first goal');
    await checkMobile('three');
    console.log('Browser interaction QA passed: clicks, focus, Tab, Enter, Space, aria-pressed, binary guard, 390px width in both modes and FR/EN/ES. Synthetic/demo data only.');
  } finally {
    try { if (socket && socket.readyState === WebSocket.OPEN) socket.close(); } catch {}
    try { if (chrome && !chrome.killed) chrome.kill('SIGTERM'); } catch {}
    try { if (server && !server.killed) server.kill('SIGTERM'); } catch {}
    try { rmSync(profile, {recursive:true, force:true}); } catch {}
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
