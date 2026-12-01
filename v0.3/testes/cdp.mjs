// Cliente CDP mínimo (sem dependências): Chrome headless + WebSocket nativo do Node 22
import { spawn } from 'node:child_process';
import { setTimeout as sleep } from 'node:timers/promises';
export { sleep };

export async function launch(port = 9333) {
  const proc = spawn('google-chrome', ['--headless=new', `--remote-debugging-port=${port}`, '--no-first-run', '--no-default-browser-check',
    '--autoplay-policy=document-user-activation-required', '--use-fake-ui-for-media-stream', '--user-data-dir=/tmp/chrome-test-' + port, 'about:blank'], { stdio: 'ignore' });
  let ver;
  for (let i = 0; i < 150; i++) { try { ver = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); break; } catch (e) { await sleep(200); } }
  const ws = new WebSocket(ver.webSocketDebuggerUrl);
  await new Promise(r => ws.addEventListener('open', r));
  let id = 0; const pend = new Map(), handlers = [];
  ws.addEventListener('message', ev => {
    const m = JSON.parse(ev.data);
    if (m.id && pend.has(m.id)) { const { ok, ko } = pend.get(m.id); pend.delete(m.id); m.error ? ko(new Error(m.error.message)) : ok(m.result); }
    else handlers.forEach(h => h(m));
  });
  const send = (method, params = {}, sessionId) => new Promise((ok, ko) => { const i = ++id; pend.set(i, { ok, ko }); ws.send(JSON.stringify({ id: i, method, params, sessionId })); });
  return { proc, send, on: h => handlers.push(h), close: () => { try { ws.close(); } catch (e) {} proc.kill('SIGKILL'); } };
}

// Abre uma página num contexto isolado, com viewport de celular e toque
export async function page(b, { w = 390, h = 844, dpr = 3, isolated = true, lang = 'pt-BR' } = {}) {
  const ctxId = isolated ? (await b.send('Target.createBrowserContext')).browserContextId : undefined;
  const { targetId } = await b.send('Target.createTarget', { url: 'about:blank', browserContextId: ctxId });
  const { sessionId } = await b.send('Target.attachToTarget', { targetId, flatten: true });
  const s = (m, p) => b.send(m, p, sessionId);
  const P = { sessionId, s, console: [], errors: [], net: {}, bad: [], bytes: 0, reqs: 0 };
  b.on(m => {
    if (m.sessionId !== sessionId) return;
    if (m.method === 'Runtime.consoleAPICalled') { const t = m.params.args.map(a => a.value ?? a.description).join(' '); P.console.push({ type: m.params.type, t }); if (m.params.type === 'error') P.errors.push(t); }
    if (m.method === 'Runtime.exceptionThrown') P.errors.push('EXC ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
    if (m.method === 'Log.entryAdded' && (m.params.entry.level === 'error')) P.errors.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
    if (m.method === 'Network.responseReceived') { P.net[m.params.requestId] = { url: m.params.response.url, status: m.params.response.status }; if (m.params.response.status >= 400) P.bad.push(m.params.response.status + ' ' + m.params.response.url); }
    if (m.method === 'Network.loadingFinished') { const r = P.net[m.params.requestId]; if (r) { r.bytes = m.params.encodedDataLength; P.bytes += m.params.encodedDataLength; P.reqs++; } }
    if (m.method === 'Network.loadingFailed') { const r = P.net[m.params.requestId]; if (!m.params.canceled) P.bad.push('FAIL ' + (r ? r.url : m.params.requestId) + ' ' + m.params.errorText); }
  });
  await s('Runtime.enable'); await s('Log.enable'); await s('Network.enable'); await s('Page.enable');
  await s('Network.setCacheDisabled', { cacheDisabled: true });
  await s('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile: true });
  await s('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await s('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36', acceptLanguage: lang });
  try { await s('Emulation.setLocaleOverride', { locale: lang }); } catch (e) {}
  P.eval = async (expr) => { const r = await s('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text); return r.result.value; };
  P.goto = async (url) => { await s('Page.navigate', { url }); for (let i = 0; i < 100; i++) { await sleep(100); try { if (await P.eval('document.readyState') === 'complete') break; } catch (e) {} } };
  P.tap = async (x, y) => {
    await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    await sleep(40);
    await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  };
  P.tapSel = async (sel) => { const r = await P.eval(`(()=>{const e=document.querySelector(${JSON.stringify(sel)}); if(!e) return null; const r0=e.getBoundingClientRect(); if(r0.top<0||r0.bottom>innerHeight) e.scrollIntoView({block:'center'}); const b=e.getBoundingClientRect(); return [b.x+b.width/2,b.y+b.height/2]})()`); if (!r) throw new Error('sem elemento ' + sel); await P.tap(r[0], r[1]); };
  P.hold = async (sel, ms) => { const r = await P.eval(`(()=>{const b=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return [b.x+b.width/2,b.y+b.height/2]})()`); await s('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: r[0], y: r[1] }] }); await sleep(ms); await s('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); };
  P.type = async (text) => { await s('Input.insertText', { text }); };
  P.shot = async (file) => { const r = await s('Page.captureScreenshot', { format: 'png' }); (await import('node:fs')).writeFileSync(file, Buffer.from(r.data, 'base64')); };
  P.waitFor = async (expr, ms = 15000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { try { if (await P.eval(expr)) return true; } catch (e) {} await sleep(100); } throw new Error('timeout: ' + expr); };
  return P;
}
