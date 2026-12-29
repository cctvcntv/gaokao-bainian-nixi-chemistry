// 用无头 Chrome + CDP 自动截取化学版关键页面到 docs/screenshots（需先启动服务）
// 用法: node --no-warnings scripts/capture-screenshots.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'docs', 'screenshots');
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:8791';
const PORT = 9223;
const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
].filter(Boolean);
const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
if (!chrome) { console.error('未找到 Chrome/Edge，可设置 CHROME_PATH'); process.exit(1); }
fs.mkdirSync(OUT, { recursive: true });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// 登录拿 Cookie，并重置为干净基线
const loginRes = await fetch(`${BASE}/api/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username: 'student', password: '123456' }) });
const setCookies = loginRes.headers.getSetCookie?.() || [];
const token = (setCookies.find((x) => x.startsWith('gk_token=')) || '').split(';')[0].split('=')[1];
if (!token) { console.error('登录失败，无法截图'); process.exit(1); }
const cookie = setCookies.find((x) => x.startsWith('gk_token=')).split(';')[0];
await fetch(`${BASE}/api/settings/reset`, { method: 'POST', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: '{}' });
await fetch(`${BASE}/api/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json', Cookie: cookie }, body: JSON.stringify({ target_score: '85' }) });

const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gkchem-shot-'));
const proc = spawn(chrome, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--window-size=1440,900', '--hide-scrollbars', '--force-device-scale-factor=1', '--no-first-run', '--no-default-browser-check', '--disable-gpu', 'about:blank'], { stdio: 'ignore' });
let target;
for (let i = 0; i < 40; i++) {
  try {
    const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' });
    target = await r.json();
    if (target.webSocketDebuggerUrl) break;
  } catch {}
  await sleep(300);
}
if (!target) { proc.kill(); console.error('无法连接无头 Chrome'); process.exit(1); }

const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const waiters = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && waiters.has(msg.id)) { waiters.get(msg.id)(msg); waiters.delete(msg.id); }
};
function send(method, params = {}) {
  const id = ++seq;
  return new Promise((resolve, reject) => {
    waiters.set(id, (m) => (m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)));
    ws.send(JSON.stringify({ id, method, params }));
  });
}
async function metrics(width, height, mobile) {
  await send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile });
}
async function navigate(url, wait = 1600) {
  await send('Page.navigate', { url });
  await sleep(wait);
}
async function shot(name) {
  const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 86, fromSurface: true });
  const file = path.join(OUT, name);
  fs.writeFileSync(file, Buffer.from(r.data, 'base64'));
  console.log('saved', name);
}
async function evalJs(expression) {
  return send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
}
await send('Page.enable');
await send('Network.enable');
await metrics(1440, 900, false);

// 未登录：先截登录页
await navigate(`${BASE}/login`, 1800);
await shot('00-login.jpg');

// 注入登录 Cookie
await send('Network.setCookie', { name: 'gk_token', value: token, url: `${BASE}/`, path: '/' });

const pages = [
  ['/', '01-today.jpg'],
  ['/learn/kp-redox-basic', '02-learn-tutorial.jpg'],
  ['/quiz?mode=practice&kp=kp-redox-basic', '03-quiz.jpg'],
  ['/map', '04-map.jpg'],
  ['/exam', '05-exam.jpg'],
  ['/boost', '06-boost.jpg'],
  ['/report', '07-report.jpg'],
  ['/bank', '08-bank.jpg'],
  ['/flashcards', '09-flashcards.jpg'],
  ['/weekly', '10-weekly.jpg'],
  ['/settings', '11-settings.jpg'],
  ['/bridge', '15-bridge.jpg'],
  ['/bridge/bridge-chem-symbols', '16-bridge-detail.jpg'],
];
for (const [p, f] of pages) { await navigate(`${BASE}${p}`, 1500); await shot(f); }

// 番茄时钟 + 陪学宠物面板（从首页快捷入口或右下角悬浮宠物打开）
await navigate(`${BASE}/`, 1500);
await evalJs("document.querySelector('.pet-fab')?.click()");
await sleep(900);
await shot('19-pet.jpg');

// 示意图与移动端
await metrics(760, 440, false);
await navigate(`${BASE}/diagrams/kp-redox-basic.svg`, 900);
await shot('12-diagram-redox.jpg');
await navigate(`${BASE}/diagrams/kp-unit-cell.svg`, 900);
await shot('18-diagram-unit-cell.jpg');

await metrics(390, 844, true);
await navigate(`${BASE}/`, 1500);
await shot('13-mobile-today.jpg');
await navigate(`${BASE}/learn/kp-ionic-reaction`, 1500);
await shot('14-mobile-learn.jpg');
await navigate(`${BASE}/bridge`, 1500);
await shot('17-mobile-bridge.jpg');

ws.close();
proc.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
console.log('截图完成 →', OUT);
