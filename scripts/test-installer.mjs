// 安装包出厂验收：静默安装 → 检查文件 → 用内置 Node 启动服务并验证 → 启动器验证 → 静默卸载
// 用法: node --no-warnings scripts/test-installer.mjs [安装包路径]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const INSTALLER = process.argv[2] || path.resolve(ROOT, '..', '安装包', '高考百日逆袭（化学）安装包.exe');
const TARGET = path.join(os.tmpdir(), 'gkphy-install-fat-' + Date.now());
let pass = 0, fail = 0; const fails = [];
function ok(c, n, e = '') { if (c) { pass++; console.log('  ✓ ' + n); } else { fail++; fails.push(n); console.log(`  ✗ ${n}${e ? ' — ' + e : ''}`); } }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitHealth(base, timeout = 40000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    try { const r = await fetch(base + '/api/health', { cache: 'no-store' }); if (r.ok) return await r.json(); } catch { /* wait */ }
    await sleep(500);
  }
  return null;
}
async function api(base, method, p, body, cookie) {
  const headers = {}; if (cookie) headers.Cookie = cookie; if (body !== undefined) headers['Content-Type'] = 'application/json';
  const r = await fetch(base + p, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined });
  const sc = r.headers.getSetCookie?.() || []; let ck = cookie;
  for (const c of sc) if (c.startsWith('gk_token=')) ck = c.split(';')[0];
  return { status: r.status, data: await r.json().catch(() => ({})), cookie: ck };
}
function killNodeUnder(dir) {
  const ps = `Get-CimInstance Win32_Process -Filter "Name='node.exe'" | Where-Object { $_.CommandLine -like '*${dir.replace(/'/g, "''")}*server*index.js*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }`;
  spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
}

console.log('== 安装包出厂验收 ==');
console.log('安装包：' + INSTALLER + ' (' + (fs.statSync(INSTALLER).size / 1024 / 1024).toFixed(2) + ' MB)');
let r = spawnSync(INSTALLER, ['/S', `/DIR=${TARGET}`, '--no-shortcut'], { encoding: 'utf8', timeout: 180000 });
ok(r.status === 0, '静默安装成功（/S /DIR=…）', `exit=${r.status}`);
for (const rel of ['node.exe', '百日逆袭.exe', '卸载.exe', 'server/index.js', 'dist/index.html', 'data/app.db', 'data/uploads', 'node_modules/express/package.json', 'node_modules/multer/package.json', 'data/knowledge-graph.json', 'data/corpus/beijing-2025.json', 'data/region-exam-seed.json', 'data/bridge-seed.json', 'docs/化学百日逆袭策划方案.md', 'README.md']) {
  ok(fs.existsSync(path.join(TARGET, rel)), '安装文件存在：' + rel);
}

// 用内置 node.exe 在 8793 端口启动（不干扰默认 8791）
const outLog = path.join(TARGET, 'data', 'fat-out.log'); const errLog = path.join(TARGET, 'data', 'fat-err.log');
const srv = spawn(path.join(TARGET, 'node.exe'), ['--no-warnings', 'server/index.js'], { cwd: TARGET, env: { ...process.env, PORT: '8793' }, windowsHide: true, stdio: ['ignore', fs.openSync(outLog, 'w'), fs.openSync(errLog, 'w')] });
const base = 'http://127.0.0.1:8793';
const h = await waitHealth(base);
ok(!!h && h.ok === true && h.bank?.real === 183 && h.bank?.practice === 360, '安装版服务启动：题库 183 真题 + 360 练习', JSON.stringify(h?.bank || {}));
const login = await api(base, 'POST', '/api/auth/login', { username: 'student', password: '123456' });
ok(login.status === 200 && login.data.user?.region === 'beijing', '安装版默认账号登录成功');
const boot = await api(base, 'GET', '/api/bootstrap', undefined, login.cookie);
ok(boot.data.kpCount === 60 && boot.data.bank?.regionReal === 133 && boot.data.bank?.real === 183, '安装版 bootstrap 正常（北京 133 / 全部 183）');
const exam = await api(base, 'POST', '/api/exam/start', { year: 2025 }, login.cookie);
ok(exam.data.questions?.length === 19 && exam.data.totalScore === 100 && exam.data.durationMin === 90, '安装版 2025 北京卷 19 题 / 100 分 / 90 分钟');
const exp = await api(base, 'GET', '/api/backup/export', undefined, login.cookie);
ok(exp.status === 200 && exp.data.format === 'bainian-nixi-chemistry-backup', '安装版备份导出接口正常');
const upd = await api(base, 'GET', '/api/update/status', undefined, login.cookie);
ok(upd.status === 200 && upd.data.version === PKG.version, `安装版更新中心版本 v${upd.data.version}`);
const bridge = await api(base, 'GET', '/api/bridge', undefined, login.cookie);
ok(bridge.status === 200 && bridge.data.topics?.length === 12 && bridge.data.progress?.quizTotal === 36, `安装版初高衔接 12 专题 / 36 道自测`);
const bridgeDetail = await api(base, 'GET', '/api/bridge/bridge-chem-symbols', undefined, login.cookie);
ok(bridgeDetail.status === 200 && bridgeDetail.data.quiz?.length === 3 && bridgeDetail.data.quiz.every((q) => q.answer === undefined), '安装版衔接专题内容完整且不下发自测答案');
const kg = await api(base, 'GET', '/api/kg', undefined, login.cookie);
ok(kg.data.slots?.length === 7, '安装版知识图谱正常（7 得分位）');
const kp = await api(base, 'GET', '/api/kp/kp-redox-basic', undefined, login.cookie);
ok(kp.status === 200 && kp.data.lesson && kp.data.tutorial && kp.data.diagram, '安装版知识点内容完整');
try { srv.kill(); } catch { /* ignore */ }
killNodeUnder(TARGET);
await sleep(600);

// 启动器验证：运行 百日逆袭.exe 应自动启动 8791 并打开浏览器
console.log('-- 启动器验证 --');
const launcher = spawn(path.join(TARGET, '百日逆袭.exe'), [], { cwd: TARGET, windowsHide: false, stdio: 'ignore' });
const h2 = await waitHealth('http://127.0.0.1:8791', 25000);
ok(!!h2 && h2.ok === true, '启动器成功拉起本地服务（http://127.0.0.1:8791）');
killNodeUnder(TARGET);
try { launcher.kill(); } catch { /* ignore */ }
await sleep(700);

// 静默卸载（保留数据与删除全部各验证一次先用 /S --all）
console.log('-- 卸载验证 --');
const un = spawnSync(path.join(TARGET, '卸载.exe'), ['/S', '--all'], { encoding: 'utf8', timeout: 60000 });
ok(un.status === 0, '静默卸载成功（exit=0）');
let gone = false;
for (let i = 0; i < 20; i++) { await sleep(500); if (!fs.existsSync(TARGET)) { gone = true; break; } }
ok(gone, '卸载后安装目录已删除（--all，延迟自清理）');

console.log(`\n== 安装包验收结果：${pass} 通过 / ${fail} 失败 ==`);
if (fail) { console.log('失败项：', fails.join('；')); process.exit(1); }
