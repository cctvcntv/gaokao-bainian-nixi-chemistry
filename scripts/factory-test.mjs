// 出厂验收测试（FAT）：五地区化学功能、初高衔接、学习数据导出/导入、在线更新/回滚
// 前置：服务已启动（默认 http://127.0.0.1:8791）；由 npm run test:factory 调用
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:8791';
const STAMP = Date.now().toString(36);
const PKG = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const CUR_VERSION = String(PKG.version || '1.0.0');
const NEXT_VERSION = CUR_VERSION.replace(/(\d+)$/, (n) => String(Number(n) + 1));
let pass = 0, fail = 0; const fails = [];
function ok(cond, name, extra = '') {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; fails.push(name); console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`); }
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function makeClient() {
  let cookie = '';
  return {
    get cookie() { return cookie; },
    async req(method, p, body, opts = {}) {
      const headers = { ...(opts.headers || {}) };
      if (cookie && !opts.noCookie) headers.Cookie = cookie;
      let payload;
      if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
      let r;
      for (let attempt = 0; attempt < 3; attempt++) {
        try { r = await fetch(`${BASE}${p}`, { method, headers, body: payload }); break; }
        catch (e) { if (attempt === 2) throw e; await sleep(500); }
      }
      const sc = r.headers.getSetCookie?.() || [];
      for (const c of sc) { const kv = c.split(';')[0]; if (kv.startsWith('gk_token=')) cookie = kv; }
      const ct = r.headers.get('content-type') || '';
      const data = ct.includes('json') ? await r.json().catch(() => ({})) : await r.text();
      return { status: r.status, data, raw: data };
    },
    get(p, o) { return this.req('GET', p, undefined, o); },
    post(p, b, o) { return this.req('POST', p, b ?? {}, o); },
    put(p, b, o) { return this.req('PUT', p, b ?? {}, o); },
  };
}
async function waitHealth(timeoutMs = 45000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const r = await fetch(`${BASE}/api/health`, { cache: 'no-store' });
      if (r.ok) return await r.json();
    } catch { /* restarting */ }
    await sleep(700);
  }
  return null;
}

console.log('== 出厂测试：五地区（北京 / 贵州 / 新课标 / 天津 / 上海） ==');
const EXPECT = {
  beijing: { paper: '北京卷', kpCount: 60, slots: 7, qCount: 19, minutes: 90, regionReal: 133, typeCounts: { choice: 14, solution: 5 } },
  guizhou: { paper: '贵州卷', kpCount: 59, slots: 6, qCount: 18, minutes: 75, regionReal: 18, typeCounts: { choice: 14, solution: 4 } },
  xkb1: { paper: '新课标卷', kpCount: 59, slots: 6, qCount: 11, minutes: 75, regionReal: 11, typeCounts: { choice: 7, solution: 4 } },
  tianjin: { paper: '天津卷', kpCount: 59, slots: 6, qCount: 16, minutes: 60, regionReal: 16, typeCounts: { choice: 12, solution: 4 } },
  shanghai: { paper: '上海卷', kpCount: 59, slots: 5, qCount: 5, minutes: 60, regionReal: 5, typeCounts: { solution: 5 } },
};
const users = {};
const health0 = await (await fetch(`${BASE}/api/health`)).json();
ok(health0.bank.real === 183, `题库真题 183 题（实际 ${health0.bank.real}）`);
ok(health0.bank.beijingReal === 133 && health0.bank.guizhouReal === 18 && health0.bank.xkb1Real === 11 && health0.bank.tianjinReal === 16 && health0.bank.shanghaiReal === 5, '分地区真题计数正确（133/18/11/16/5）');

for (const [region, exp] of Object.entries(EXPECT)) {
  console.log(`\n-- ${exp.paper} --`);
  const c = makeClient();
  const username = `test_${region.slice(0, 2)}_${STAMP}`;
  const reg = await c.post('/api/auth/register', { username, password: 'factory123', region, displayName: `测试${exp.paper}` }, { noCookie: true });
  ok(reg.status === 200 && reg.data.user?.region === region, `注册 ${exp.paper} 账号成功`);
  const login = await c.post('/api/auth/login', { username, password: 'factory123' }, { noCookie: true });
  ok(login.status === 200 && login.data.user?.region === region, `登录 ${exp.paper} 账号成功`);
  users[region] = { client: c, username, cookie: c.cookie, id: login.data.user?.id };

  const boot = await c.get('/api/bootstrap');
  ok(boot.data.settings?.regionLabel === exp.paper && boot.data.settings?.regionMeta?.totalScore === 100, `bootstrap 地区=${exp.paper} / 满分 100`);
  ok(boot.data.kpCount === exp.kpCount, `可见知识点 ${exp.kpCount} 个（实际 ${boot.data.kpCount}）`);
  ok(boot.data.bank?.regionReal === exp.regionReal, `本地区真题库 ${exp.regionReal} 题（实际 ${boot.data.bank?.regionReal}）`);

  const kg = await c.get('/api/kg');
  const slotSum = (kg.data.slots || []).reduce((s, x) => s + x.score, 0);
  ok(kg.data.slots?.length === exp.slots && slotSum === 100, `${exp.paper} ${exp.slots} 个得分位 / 总分 ${slotSum}`);

  const boost = await c.get('/api/boost');
  ok(boost.data.fullScore === 100 && boost.data.tiers?.length === 3 && boost.data.tiers[0].unlocked, '增分模块三级池 / 基础池默认解锁');
  ok(boost.data.tiers?.every((t) => /\d+–\d+ 分/.test(t.range)), '三级池分值区间按地区动态生成');

  const bank = await c.get('/api/questions?year=2025&limit=100');
  ok(bank.data.items?.length === exp.qCount, `2025 真题列表仅本地区 ${exp.qCount} 题（实际 ${bank.data.items?.length}）`);
  ok(bank.data.items?.every((q) => q.answer === undefined), '题目列表不泄露答案');

  const kp = await c.get('/api/kp/kp-redox-basic');
  ok(kp.status === 200 && kp.data.lesson && kp.data.tutorial && kp.data.diagram, '知识点详情：讲义 + 教程 + 示意图');
  ok(region === 'beijing' || kp.data.regionExamSource === 'region', `${exp.paper} 使用地区化考法覆盖`);
  const exKp = await c.get('/api/kp/kp-exam-strategy');
  if (region === 'beijing') ok(exKp.status === 200, '北京卷可见应试策略知识点');
  else ok(exKp.status === 404, '非北京卷隐藏北京专属应试策略知识点');

  const exam = await c.post('/api/exam/start', { year: 2025 });
  const qs = exam.data.questions || [];
  const tc = {}; for (const q of qs) tc[q.type] = (tc[q.type] || 0) + 1;
  ok(qs.length === exp.qCount && exam.data.totalScore === 100 && exam.data.durationMin === exp.minutes, `${exp.paper} 2025 卷：${exp.qCount} 题 / 100 分 / ${exp.minutes} 分钟（实际 ${qs.length} 题 / ${exam.data.totalScore} 分 / ${exam.data.durationMin} 分钟）`);
  ok(JSON.stringify(tc) === JSON.stringify(exp.typeCounts), `${exp.paper} 题型分布正确（${JSON.stringify(tc)}）`);
  ok(qs.every((q) => q.answer === undefined), '试卷不下发答案');
  const answers = [];
  for (const q of qs) {
    const d = await c.get(`/api/questions/${q.id}`);
    answers.push({ questionId: q.id, answer: d.data.answer, score: q.score, earned: q.type === 'solution' ? q.score : undefined, timeMs: 1500 });
  }
  const sub = await c.post('/api/exam/submit', { title: exam.data.title, year: 2025, durationSec: 1800, answers });
  ok(sub.status === 200 && Math.abs(sub.data.score - 100) < 0.01 && sub.data.totalScore === 100, `${exp.paper} 2025 卷交卷满分 100（实际 ${sub.data.score}）`);
  ok(sub.data.slots?.length === exp.slots, `交卷生成 ${exp.slots} 个得分位诊断`);
}

console.log('\n== 初高衔接 ==');
{
  const bj = users.beijing.client;
  const bl = await bj.get('/api/bridge');
  ok(bl.status === 200 && bl.data.topics?.length === 12 && bl.data.modules?.length === 4, `初高衔接 12 专题 / 4 模块（实际 ${bl.data.topics?.length} / ${bl.data.modules?.length}）`);
  ok(bl.data.progress?.quizTotal === 36 && bl.data.progress?.done === 0, `初高衔接自测 36 题，初始进度 0/12`);
  const bd = await bj.get('/api/bridge/bridge-chem-symbols');
  ok(bd.status === 200 && bd.data.core?.length >= 2 && bd.data.steps?.length >= 3 && bd.data.worked?.solution, '衔接专题详情：核心讲解 / 步骤 / 例题完整');
  ok(bd.data.quiz?.length === 3 && bd.data.quiz.every((q) => q.answer === undefined && q.explanation === undefined), '衔接自测不下发答案与解析');
  const sub = await bj.post('/api/bridge/bridge-chem-symbols/submit', { answers: { 'bridge-chem-symbols-q1': 'D', 'bridge-chem-symbols-q2': 'B', 'bridge-chem-symbols-q3': 'C' } });
  ok(sub.status === 200 && sub.data.score === 3 && sub.data.total === 3 && sub.data.passed === true && sub.data.progress?.done === true, '衔接自测服务端判分 3/3 并标记过关');
  ok(sub.data.results?.every((r) => r.correct && r.answer && r.explanation), '自测结果返回正确答案与解析');
  const wrong = await bj.post('/api/bridge/bridge-mole/submit', { answers: { 'bridge-mole-q1': 'A', 'bridge-mole-q2': 'A', 'bridge-mole-q3': 'A' } });
  ok(wrong.status === 200 && wrong.data.score === 1 && wrong.data.passed === false && wrong.data.progress?.done === false, '衔接自测答对不足 2 题不标记过关');
  const bl2 = await bj.get('/api/bridge');
  ok(bl2.data.progress?.done === 1 && bl2.data.progress?.percent === 8, `初高衔接进度统计更新（${bl2.data.progress?.done}/12）`);
}

console.log('\n== 学习数据导出 / 导入恢复 ==');
{
  const bj = users.beijing.client;
  const bjId = users.beijing.id;
  // 制造可验证的学习痕迹
  const qList = await bj.get('/api/practice/next?kp=kp-redox-basic&count=3');
  const q0 = qList.data.questions[0];
  const detail = await bj.get(`/api/questions/${q0.id}`);
  const ans = await bj.post('/api/answer', { questionId: q0.id, answer: detail.data.answer, timeMs: 3000, mode: 'practice' });
  ok(ans.status === 200 && ans.data.isCorrect === true, '北京测试账号答题成功（准备备份数据）');
  const focus = await bj.post('/api/pet/focus', { minutes: 25, mode: 'focus', kpId: 'kp-redox-basic' });
  ok(focus.status === 200 && focus.data.pet?.xp >= 25, '北京测试账号番茄钟 + 宠物 XP');
  const plan = await bj.get('/api/plan');
  const task = await bj.post('/api/plan/tasks', { date: plan.data.today, title: '出厂测试任务', type: 'practice', kpId: 'kp-redox-basic', minutes: 12, targetCount: 5, priority: 2 });
  ok(task.status === 200, '北京测试账号新增学习计划任务');

  const exp = await bj.get('/api/backup/export');
  ok(exp.status === 200 && exp.data.format === 'bainian-nixi-chemistry-backup' && exp.data.formatVersion === 1, '导出格式标识与版本正确');
  ok(exp.data.user?.username === users.beijing.username && exp.data.user?.region === 'beijing', '导出包含账号与地区');
  const txt = JSON.stringify(exp.data);
  ok(!txt.includes('password') && !txt.includes('gk_token') && !txt.includes('auth_tokens'), '导出不含密码与登录令牌');
  ok(exp.data.counts.attempts >= 1 && exp.data.counts.focus_sessions >= 1 && exp.data.counts.plan_tasks >= 1 && exp.data.counts.pet === 1, '导出计数包含答题/番茄钟/计划/宠物');
  ok(exp.data.counts.bridge_progress >= 1, '导出计数包含初高衔接进度');
  const savedBackup = exp.data;

  await bj.post('/api/settings/reset', {});
  const afterReset = await bj.get('/api/stats');
  ok(afterReset.data.totalQuestions === 0 && afterReset.data.greens === 0 && afterReset.data.boost?.estimated === 10, '重置后学习数据清空（用于验证恢复）');
  const bridgeReset = await bj.get('/api/bridge');
  ok(bridgeReset.data.progress?.done === 0, '重置后初高衔接进度清空');

  const inspect = await bj.post('/api/backup/inspect', { backup: savedBackup });
  ok(inspect.status === 200 && inspect.data.regionMatch === true && inspect.data.info.counts.attempts >= 1, '备份预检通过（地区匹配 + 计数）');
  const noConfirm = await bj.post('/api/backup/import', { backup: savedBackup });
  ok(noConfirm.status === 400, '未二次确认时拒绝导入');
  const imported = await bj.post('/api/backup/import', { backup: savedBackup, confirm: true, mode: 'replace' });
  ok(imported.status === 200 && imported.data.ok === true && imported.data.imported >= 3 && !!imported.data.backupFile, `导入成功并生成导入前快照（${imported.data.backupFile || ''}）`);
  const stats = await bj.get('/api/stats');
  ok(stats.status === 200 && stats.data.boost?.fullScore === 100, '导入后统计与预估分可访问');
  const restored = await bj.get('/api/stats');
  ok(restored.data.totalQuestions >= 1 && restored.data.boost?.estimated > 10, '导入后答题记录与预估分恢复');
  const petAfter = await bj.get('/api/pet');
  ok(petAfter.data.xp >= 25, '导入后宠物 XP 恢复');
  const planAfter = await bj.get('/api/plan');
  ok((planAfter.data.tasks || []).some((t) => t.title === '出厂测试任务'), '导入后学习计划任务恢复');
  const bridgeAfter = await bj.get('/api/bridge');
  ok(bridgeAfter.data.progress?.done === 1, '导入后初高衔接进度恢复');

  // 地区不匹配必须拒绝
  const gz = users.guizhou.client;
  const mismatch = await gz.post('/api/backup/import', { backup: savedBackup, confirm: true, mode: 'replace' });
  ok(mismatch.status === 400 && /备份属于|地区/.test(mismatch.data.error || ''), '跨地区导入被拒绝并给出明确提示');
  // 伪造格式必须拒绝
  const badFmt = await bj.post('/api/backup/import', { backup: { format: 'fake', formatVersion: 1, user: { region: 'beijing' }, data: {} }, confirm: true });
  ok(badFmt.status === 400, '非法备份格式被拒绝');
}

console.log('\n== 在线更新 / 离线更新 / 回滚 ==');
{
  const updDir = fs.mkdtempSync(path.join(path.dirname(ROOT), '.gkchem-update-test-'));
  // 生成下一个补丁版本的测试更新包并启动局域网更新源
  const mk = spawnSync(process.execPath, ['--no-warnings', path.join(ROOT, 'scripts', 'make-update-package.mjs'), '--out', updDir, '--version', NEXT_VERSION, '--notes', '出厂测试更新包：五地区 + 初高衔接 + 备份恢复 + 在线更新'], { encoding: 'utf8' });
  ok(mk.status === 0 && fs.existsSync(path.join(updDir, 'latest.json')), `生成 ${NEXT_VERSION} 更新包与 latest.json`);
  const srv = spawn(process.execPath, ['--no-warnings', path.join(ROOT, 'scripts', 'serve-updates.mjs'), updDir, '8792'], { stdio: 'ignore', windowsHide: true });
  await sleep(1200);
  const c = users.beijing.client;
  const manifestUrl = 'http://127.0.0.1:8792/latest.json';
  const cfg = await c.put('/api/update/config', { manifestUrl });
  ok(cfg.status === 200 && cfg.data.config?.manifestUrl === manifestUrl, '保存在线更新源');
  const chk = await c.get('/api/update/check');
  ok(chk.status === 200 && chk.data.available === true && chk.data.latestVersion === NEXT_VERSION && chk.data.currentVersion === CUR_VERSION, `检查更新：${CUR_VERSION} → ${NEXT_VERSION}（实际 ${chk.data.currentVersion} → ${chk.data.latestVersion}）`);
  const st0 = await c.get('/api/update/status');
  ok(st0.data.version === CUR_VERSION, `更新前版本 ${CUR_VERSION}`);

  const apply = await c.post('/api/update/apply', { manifestUrl, version: NEXT_VERSION, restart: true });
  ok(apply.status === 200 && apply.data.toVersion === NEXT_VERSION && apply.data.restarting === true, '应用在线更新并触发自动重启');
  const h1 = await waitHealth();
  ok(!!h1 && h1.ok === true, '更新后服务自动重启并恢复健康');
  let st1 = null;
  for (let i = 0; i < 5; i++) { try { const r = await c.get('/api/update/status'); if (r.status === 200) { st1 = r.data; break; } } catch { /* ignore */ } await sleep(500); }
  ok(st1?.version === NEXT_VERSION && st1?.state?.toVersion === NEXT_VERSION && st1?.state?.status === 'applied', `重启后版本变为 ${NEXT_VERSION}（实际 ${st1?.version}）`);
  ok(st1?.backups?.length >= 1, '更新前自动生成回滚备份');
  const hAfter = await (await fetch(`${BASE}/api/health`)).json();
  ok(hAfter.bank?.real === 183, '更新后学习数据与题库完好（真题 183）');

  const rb = await c.post('/api/update/rollback', { restart: true });
  ok(rb.status === 200 && rb.data.ok === true && rb.data.restarting === true, '触发一键回滚并自动重启');
  const h2 = await waitHealth();
  ok(!!h2 && h2.ok === true, '回滚后服务自动重启并恢复健康');
  let st2 = null;
  for (let i = 0; i < 5; i++) { try { const r = await c.get('/api/update/status'); if (r.status === 200) { st2 = r.data; break; } } catch { /* ignore */ } await sleep(500); }
  ok(st2?.version === CUR_VERSION && st2?.state?.status === 'rolled_back', `回滚后版本恢复 ${CUR_VERSION}（实际 ${st2?.version}）`);
  await c.put('/api/update/config', { manifestUrl: '' });
  try { srv.kill(); } catch { /* ignore */ }
  try { fs.rmSync(updDir, { recursive: true, force: true }); } catch { /* ignore */ }
}

console.log(`\n== 出厂测试结果：${pass} 通过 / ${fail} 失败 ==`);
if (fail) { console.log('失败项：', fails.join('；')); process.exit(1); }
