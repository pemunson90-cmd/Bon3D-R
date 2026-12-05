// Local evidence helper. Requires a disposable Chrome profile on loopback port 9349.
// No browser packages, downloads or external services.
import { writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
export async function connect(url) {
  const target = await (await fetch('http://127.0.0.1:9349/json/new?' + encodeURIComponent(url), { method: 'PUT' })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let seq = 0;
  const pending = new Map(), errors = [], requests = [];
  ws.onmessage = event => {
    const msg = JSON.parse(event.data);
    if (msg.id) { const slot = pending.get(msg.id); if (!slot) return; pending.delete(msg.id); clearTimeout(slot.timer); msg.error ? slot.reject(msg.error) : slot.resolve(msg.result); }
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails);
    if (msg.method === 'Network.requestWillBeSent') requests.push(msg.params.request.url);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const id = ++seq, timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout: ' + method)); }, 20000);
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async expression => {
    const result = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };
  const waitFor = async (expression, seconds = 30) => {
    for (let i = 0; i < seconds * 10; i++) { if (await evaluate(expression)) return; await delay(100); }
    throw new Error('Wait failed: ' + expression);
  };
  const keys = { Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, Space: 32, KeyW: 87, KeyA: 65, KeyS: 83, KeyD: 68 };
  const keyEvent = (type, code) => send('Input.dispatchKeyEvent', { type, code, key: code === 'Space' ? ' ' : code.startsWith('Key') ? code.slice(3).toLowerCase() : code, windowsVirtualKeyCode: keys[code] });
  const hold = async (code, ms) => { await keyEvent('keyDown', code); await delay(ms); await keyEvent('keyUp', code); await delay(150); };
  const key = code => hold(code, 80);
  const click = async (text, touch = false) => {
    const rect = await evaluate(`(() => { const el = [...document.querySelectorAll('#menu .item.btn')].find(e => e.textContent === ${JSON.stringify(text)}); if (!el) throw new Error('Missing row'); el.scrollIntoView({block:'center'}); const r = el.getBoundingClientRect(); return {x:r.x+r.width/2,y:r.y+r.height/2}; })()`);
    if (touch) { await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ ...rect, id: 1 }] }); await delay(80); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); }
    else { await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...rect, button: 'left', clickCount: 1 }); await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...rect, button: 'left', clickCount: 1 }); }
    await delay(150);
  };
  const screenshot = async path => { await mkdir(dirname(path), { recursive: true }); const shot = await send('Page.captureScreenshot', { format: 'png' }); await writeFile(path, Buffer.from(shot.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  return { send, evaluate, waitFor, key, hold, click, screenshot, errors, requests, target,
    close: async () => { ws.close(); await fetch('http://127.0.0.1:9349/json/close/' + target.id); } };
}
