import { spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const directory = mkdtempSync(join(tmpdir(), 'wildwood-fit-qa-'));
const chrome = spawn(
  process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  [
    '--headless=new',
    '--disable-gpu',
    '--no-first-run',
    '--disable-extensions',
    '--remote-debugging-port=0',
    `--user-data-dir=${directory}`,
    'about:blank',
  ],
  { windowsHide: true, stdio: 'ignore' },
);
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
try {
  let port;
  for (let i = 0; i < 60; i++) {
    try {
      port = Number(readFileSync(join(directory, 'DevToolsActivePort'), 'utf8').split('\n')[0]);
      if (port) break;
    } catch {}
    await delay(100);
  }
  assert(port);
  const tabs = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json(),
    ws = new WebSocket(tabs.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, j) => {
    ws.addEventListener('open', r, { once: true });
    ws.addEventListener('error', j, { once: true });
  });
  let seq = 0;
  const pending = new Map(),
    errors = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id) {
      const p = pending.get(m.id);
      if (!p) return;
      pending.delete(m.id);
      m.error ? p.reject(m.error) : p.resolve(m.result);
    } else if (m.method === 'Runtime.exceptionThrown')
      errors.push(m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text);
  });
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      const id = ++seq;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, returnByValue: true });
    assert(!r.exceptionDetails, JSON.stringify(r.exceptionDetails));
    return r.result.value;
  };
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440,
    height: 900,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const dir = 'coord/wildwood-monsters-v3/fit/';
  const url = pathToFileURL(resolve(dir + 'review.html')).href;
  const modes = process.argv.slice(2);
  if (!modes.length) modes.push('showcase', 'party', 'slots', 'cross', 'mix', 'detail');
  for (const mode of modes) {
    await send('Page.navigate', { url: url + '?view=' + mode });
    for (let i = 0; i < 300; i++) {
      if (await evaluate("!!window.fitQA && !!document.querySelector('#grid canvas')")) break;
      if (errors.length) throw Error(errors.join('\n'));
      await delay(100);
    }
    const qa = await evaluate('window.fitQA.checks');
    assert.equal(qa.errors.length, 0, JSON.stringify(qa.errors));
    assert.equal(qa.tested, 288);
    console.log(
      mode,
      JSON.stringify({
        tested: qa.tested,
        errors: qa.errors,
        summary: qa.summary,
        reference: qa.reference,
        poseUnchanged: qa.poseUnchanged,
      }),
    );
    writeFileSync(dir + 'checks.json', JSON.stringify(qa, null, 2));
    const m = await send('Page.getLayoutMetrics'),
      { width, height } = m.cssContentSize;
    const shot = await send('Page.captureScreenshot', {
      format: 'png',
      captureBeyondViewport: true,
      clip: {
        x: 0,
        y: 0,
        width,
        height: mode === 'showcase' ? await evaluate("document.querySelector('.row').offsetHeight") : height,
        scale: 1,
      },
    });
    writeFileSync(dir + mode + '.png', Buffer.from(shot.data, 'base64'));
  }
  await send('Emulation.setDeviceMetricsOverride', {
    width: 390,
    height: 844,
    deviceScaleFactor: 1,
    mobile: true,
  });
  await send('Page.navigate', { url: url + '?view=party' });
  for (let i = 0; i < 300; i++) {
    if (await evaluate("!!window.fitQA && !!document.querySelector('.control input')")) break;
    await delay(100);
  }
  const mobile = await evaluate(
    `(()=>{let n=0;for(const s of document.querySelectorAll('.row')){const c=s.querySelectorAll('input');for(const x of c){const before=s.querySelectorAll('canvas')[1].toDataURL();x.click();const after=s.querySelectorAll('canvas')[1].toDataURL();if(before===after)throw Error('slot change did not alter preview');x.click();n++;}const turn=s.querySelector('button');turn.click();turn.click();const selector=s.querySelector('select');for(const v of ['0','1','2','3']){selector.value=v;selector.dispatchEvent(new Event('change'));n++;}}return {interactions:n,width:document.documentElement.scrollWidth,view:innerWidth};})()`,
  );
  assert.equal(mobile.interactions, 18);
  assert(mobile.width <= mobile.view + 1, JSON.stringify(mobile));
  const qa = await evaluate('window.fitQA.checks');
  qa.mobile = mobile;
  assert.equal(qa.errors.length, 0, JSON.stringify(qa.errors));
  writeFileSync(dir + 'checks.json', JSON.stringify(qa, null, 2));
  const shot = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(dir + 'mobile.png', Buffer.from(shot.data, 'base64'));
  console.log('Mobile controls:', JSON.stringify(mobile));
  ws.close();
  assert.deepEqual(errors, []);
} finally {
  chrome.kill();
}
