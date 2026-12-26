// 无头截图：node tools/shot.mjs --url <url> --out <png> [--w 1440] [--h 900] [--full] [--dsf 1] [--scheme light|dark] [--transparent]
// 用 CDP 驱动无头 Edge，输出 PNG（--full 截整页）。
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.SHOT_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

function arg(name, def) {
  const i = process.argv.indexOf('--' + name);
  return i > -1 ? process.argv[i + 1] : def;
}

const url = arg('url');
const out = resolve(arg('out', 'shot.png'));
const width = Number(arg('w', 1440));
const height = Number(arg('h', 900));
const dsf = Number(arg('dsf', 1));
const full = process.argv.includes('--full');
const wait = Number(arg('wait', 500));
const evalFile = arg('evalFile');
const evalExpr = arg('eval') || (evalFile ? await readFile(resolve(evalFile), 'utf8') : null);
const scheme = arg('scheme', '');          // light | dark，模拟系统深浅色
const transparent = process.argv.includes('--transparent');

// 整页截图前把 sticky/fixed 元素改成 static，避免顶栏在长图里重复拼接
const STICKY_OFF = `(() => {
  const out = [];
  document.querySelectorAll('*').forEach((el) => {
    const p = getComputedStyle(el).position;
    if (p === 'sticky' || p === 'fixed') { el.dataset.shotPos = p; el.style.position = 'static'; out.push(el.tagName); }
  });
  return out;
})()`;

if (!url) { console.error('缺少 --url'); process.exit(1); }

const port = 9200 + Math.floor(Math.random() * 700);
const profile = join(here, '.edge-profile');

const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  '--allow-file-access-from-files',
  `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function browserWs() {
  for (let i = 0; i < 100; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${port}/json/version`);
      const json = await res.json();
      if (json.webSocketDebuggerUrl) return json.webSocketDebuggerUrl;
    } catch { /* Edge 还没起来 */ }
    await sleep(120);
  }
  throw new Error('无法连接无头 Edge');
}

let ws;
try {
  ws = new WebSocket(await browserWs());
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let msgId = 0;
  const pending = new Map();
  const events = [];

  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve: ok, reject: fail } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? fail(new Error(m.method + ' ' + JSON.stringify(m.error))) : ok(m.result);
    } else if (m.method) {
      events.push(m);
    }
  };

  function send(method, params = {}, sessionId) {
    const id = ++msgId;
    const payload = { id, method, params };
    if (sessionId) payload.sessionId = sessionId;
    ws.send(JSON.stringify(payload));
    return new Promise((ok, fail) => pending.set(id, { resolve: ok, reject: fail }));
  }

  async function waitEvent(method, timeout = 20000) {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const i = events.findIndex((e) => e.method === method);
      if (i >= 0) return events.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('等待事件超时：' + method);
  }

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride',
    { width, height, deviceScaleFactor: dsf, mobile: false }, sessionId);
  // 模拟系统深浅色，用于检查 favicon 自适应
  if (scheme) {
    await send('Emulation.setEmulatedMedia',
      { features: [{ name: 'prefers-color-scheme', value: scheme }] }, sessionId);
  }
  // 透明背景，导出图标用
  if (transparent) {
    await send('Emulation.setDefaultBackgroundColorOverride',
      { color: { r: 0, g: 0, b: 0, a: 0 } }, sessionId);
  }

  const loaded = waitEvent('Page.loadEventFired');
  await send('Page.navigate', { url }, sessionId);
  await loaded;
  await sleep(wait);

  if (evalExpr) {
    const probe = await send('Runtime.evaluate', { expression: evalExpr, returnByValue: true, awaitPromise: true }, sessionId);
    console.log('eval ' + JSON.stringify(probe.result?.value ?? probe.result));
  }

  // 等字体加载完，避免截到回退字体
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true }, sessionId);
  await sleep(200);

  // 可选：把鼠标移到某个元素上，截取 hover 状态
  const hoverSel = arg('hover');
  if (hoverSel) {
    const pos = await send('Runtime.evaluate', {
      expression: "(() => { const el = document.querySelector(" + JSON.stringify(hoverSel) + "); if (!el) return null; const r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; })()",
      returnByValue: true
    }, sessionId);
    const pt = pos.result?.value;
    if (pt) {
      await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: pt.x, y: pt.y, buttons: 0 }, sessionId);
      await sleep(500);
    }
  }

  const shotParams = { format: 'png' };
  if (full) {
    await send('Runtime.evaluate', { expression: STICKY_OFF, returnByValue: true }, sessionId);
    await sleep(150);
    const m = await send('Page.getLayoutMetrics', {}, sessionId);
    const cs = m.cssContentSize || m.contentSize;
    shotParams.captureBeyondViewport = true;
    shotParams.clip = { x: 0, y: 0, width: cs.width, height: cs.height, scale: 1 };
  }
  const shot = await send('Page.captureScreenshot', shotParams, sessionId);

  await mkdir(dirname(out), { recursive: true });
  await writeFile(out, Buffer.from(shot.data, 'base64'));
  const buf = await readFile(out);
  console.log('saved ' + out + ' ' + buf.readUInt32BE(16) + 'x' + buf.readUInt32BE(20) + ' ' + buf.length + 'B');

  await send('Target.closeTarget', { targetId });
} finally {
  try { ws && ws.close(); } catch { /* ignore */ }
  edge.kill();
}
