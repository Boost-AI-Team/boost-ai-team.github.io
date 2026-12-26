// CDP 平台字体探针：确认某个选择器的文字实际由哪些字体渲染
import { spawn } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const EDGE = process.env.SHOT_EDGE || 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const [url, selector] = process.argv.slice(2);
if (!url || !selector) { console.error('用法: node probe-platform-font.mjs <url> <selector>'); process.exit(1); }

const port = 9700 + Math.floor(Math.random() * 200);
const profile = join(here, '.edge-profile');
const edge = spawn(EDGE, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  '--no-default-browser-check', '--disable-extensions', '--mute-audio',
  '--allow-file-access-from-files', `--remote-debugging-port=${port}`,
  `--user-data-dir=${profile}`, 'about:blank'
], { stdio: 'ignore' });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let wsUrl = null;
  for (let i = 0; i < 100 && !wsUrl; i++) {
    try {
      const r = await fetch(`http://127.0.0.1:${port}/json/version`);
      wsUrl = (await r.json()).webSocketDebuggerUrl;
    } catch { await sleep(120); }
  }
  if (!wsUrl) throw new Error('无法连接无头 Edge');

  ws = new WebSocket(wsUrl);
  await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });

  let id = 0;
  const pending = new Map();
  const events = [];
  ws.onmessage = (ev) => {
    const m = JSON.parse(ev.data);
    if (m.id && pending.has(m.id)) {
      const { resolve: ok, reject: fail } = pending.get(m.id);
      pending.delete(m.id);
      m.error ? fail(new Error(m.method + ' ' + JSON.stringify(m.error))) : ok(m.result);
    } else if (m.method) events.push(m);
  };
  const send = (method, params = {}, sessionId) => {
    const n = ++id;
    const payload = { id: n, method, params };
    if (sessionId) payload.sessionId = sessionId;
    ws.send(JSON.stringify(payload));
    return new Promise((ok, fail) => pending.set(n, { resolve: ok, reject: fail }));
  };
  const waitEvent = async (method, timeout = 20000) => {
    const t0 = Date.now();
    while (Date.now() - t0 < timeout) {
      const i = events.findIndex((e) => e.method === method);
      if (i >= 0) return events.splice(i, 1)[0];
      await sleep(50);
    }
    throw new Error('等待事件超时: ' + method);
  };

  const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await send('Target.attachToTarget', { targetId, flatten: true });
  await send('Page.enable', {}, sessionId);
  await send('DOM.enable', {}, sessionId);
  await send('CSS.enable', {}, sessionId);
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }, sessionId);

  const loaded = waitEvent('Page.loadEventFired');
  await send('Page.navigate', { url }, sessionId);
  await loaded;
  await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => true)', awaitPromise: true }, sessionId);
  await sleep(300);

  const { root } = await send('DOM.getDocument', { depth: 1 }, sessionId);
  const { nodeId } = await send('DOM.querySelector', { nodeId: root.nodeId, selector }, sessionId);
  const fonts = await send('CSS.getPlatformFontsForNode', { nodeId }, sessionId);
  const styles = await send('DOM.getAttributes', { nodeId }, sessionId);

  console.log(JSON.stringify({ selector, nodeId, fonts: fonts.fonts, attributes: styles.attributes }, null, 1));
  await send('Target.closeTarget', { targetId });
} finally {
  try { ws && ws.close(); } catch { /* ignore */ }
  edge.kill();
}
