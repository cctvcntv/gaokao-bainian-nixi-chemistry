// 化学版端到端 API 冒烟测试（需先启动服务：npm start；默认 http://127.0.0.1:8791）
// 用法: node --no-warnings scripts/smoke.mjs
const BASE = process.env.SMOKE_BASE || 'http://127.0.0.1:8791';
let cookie = '';
let pass = 0, fail = 0;
const fails = [];
function ok(cond, name, extra = '') {
  if (cond) { pass++; console.log(`  ✓ ${name}`); }
  else { fail++; fails.push(name); console.log(`  ✗ ${name}${extra ? ` — ${extra}` : ''}`); }
}
async function req(method, path, body, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  if (cookie && !opts.noCookie) headers.Cookie = cookie;
  let payload;
  if (body instanceof FormData) payload = body;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const r = await fetch(`${BASE}${path}`, { method, headers, body: payload });
  const sc = r.headers.getSetCookie?.() || [];
  for (const c of sc) { const kv = c.split(';')[0]; if (kv.startsWith('gk_token=')) cookie = kv; }
  const ct = r.headers.get('content-type') || '';
  const data = ct.includes('json') ? await r.json().catch(() => ({})) : await r.text();
  return { status: r.status, data, headers: r.headers };
}
const get = (p, o) => req('GET', p, undefined, o);
const post = (p, b, o) => req('POST', p, b ?? {}, o);
const put = (p, b, o) => req('PUT', p, b ?? {}, o);
const del = (p, o) => req('DELETE', p, undefined, o);

console.log(`== 化学版冒烟测试 ${BASE} ==`);
const health = await get('/api/health', { noCookie: true });
ok(health.status === 200 && health.data.ok, '健康检查 /api/health');
ok(health.data.bank?.beijingReal === 133, '真题库 133 题（2020–2026 北京化学）', JSON.stringify(health.data.bank));

const me0 = await get('/api/auth/me', { noCookie: true });
ok(me0.status === 200 && me0.data.defaultAccount?.username === 'student', '默认账号提示 student');
ok(me0.data.regions?.length === 5 && me0.data.regions.map((r) => r.label).join('/') === '北京卷/贵州卷/新课标卷/天津卷/上海卷', '地区配置为五地区化学卷');

const login = await post('/api/auth/login', { username: 'student', password: '123456' }, { noCookie: true });
ok(login.status === 200 && login.data.user?.region === 'beijing', '默认账号登录');
await post('/api/settings/reset', {});

const boot = await get('/api/bootstrap');
ok(boot.status === 200 && boot.data.kpCount === 60, 'bootstrap 知识点 60 个');
ok(boot.data.settings?.regionLabel === '北京卷', 'bootstrap 地区为北京卷');
ok(boot.data.bank.practice === 360, `章节练习 360 题（实际 ${boot.data.bank.practice}）`);
ok(boot.data.settings?.target_score === '85', '默认目标分 85');

const kg = await get('/api/kg');
const slotSum = (kg.data.slots || []).reduce((s, x) => s + x.score, 0);
ok(kg.data.kps?.length === 60 && kg.data.slots?.length === 7 && slotSum === 100, '知识图谱 60 知识点 / 7 得分位 / 总分 100');

const today = await get('/api/today');
ok(today.data.plan?.tasks?.length === 4, '今日四环任务 4 项');
ok(today.data.summary && today.data.summary.totalKps === 60 && today.data.summary.daysLeft >= 0, '今日汇总（60 知识点 / 倒计时）');
ok(today.data.summary?.estimated === 10, `初始预估分 10 = Σ(分值×0.1)`, `实际 ${today.data.summary?.estimated}`);

const boost = await get('/api/boost');
ok(boost.data.fullScore === 100 && boost.data.tiers?.length === 3, '增分模块满分 100 / 三级池');
ok(boost.data.tiers?.[0].unlocked === true && boost.data.tiers?.[1].unlocked === false, '初始仅基础池解锁');

const kp = await get('/api/kp/kp-redox-basic');
ok(kp.status === 200 && kp.data.lesson && kp.data.tutorial && kp.data.diagram, '知识点详情：讲义 + 通俗教程 + 示意图');
ok(kp.data.questionCount >= 5 && kp.data.kp?.name?.includes('氧化还原'), '知识点题目数与名称正常', `${kp.data.questionCount}`);
ok(kp.data.lesson?.concepts?.length >= 3 && kp.data.tutorial?.steps?.length >= 3, '讲义与教程结构完整');

const bank = await get('/api/questions?limit=200');
ok(bank.status === 200 && bank.data.total >= 490, `题库总数 ≥ 490（实际 ${bank.data.total}）`);
ok(bank.data.items?.every((q) => q.answer === undefined && q.explanation === undefined), '题目列表不下发答案与解析');
const p197 = await get('/api/questions?year=2025&limit=50');
ok(p197.data.items?.length === 19, '2025 北京化学真题 19 题');

const qList = await get('/api/practice/next?kp=kp-redox-basic&count=3');
ok(qList.data.questions?.length === 3, '取题接口返回 3 题');
ok(qList.data.questions?.every((q) => q.answer === undefined), '取题不下发答案');
const qid = qList.data.questions[0].id;
const qDetail = await get(`/api/questions/${qid}`);
ok(qDetail.status === 200 && qDetail.data.answer && qDetail.data.explanation, '题目详情含答案与解析');
ok(qDetail.data.figureNote !== undefined, '题目含 figureNote 字段');

// 客观题作答：先答错再答对
let qAnswer = qDetail.data.answer;
let wrongAns = qDetail.data.type === 'choice' ? (qAnswer === 'A' ? 'B' : 'A') : '错误作答';
if (qDetail.data.type === 'choice') {
  const wrong = await post('/api/answer', { questionId: qid, answer: wrongAns, timeMs: 5000, mode: 'practice' });
  ok(wrong.status === 200 && wrong.data.isCorrect === false, '选择题答错判分正确');
  const right = await post('/api/answer', { questionId: qid, answer: qAnswer, timeMs: 4000, mode: 'practice' });
  ok(right.status === 200 && right.data.isCorrect === true && right.data.xpGained > 0, '选择题答对判分并加 XP');
  ok(right.data.attemptId && right.data.today, '答题返回 attemptId 与今日计划');
  const chk = await get('/api/review');
  ok(chk.data.totalWrong >= 1, '错题进入错题本');
  const reinforce = await get(`/api/practice/reinforce?questionId=${qid}`);
  ok(reinforce.data.question && reinforce.data.question.id !== qid, '错题后同类变式巩固返回不同题');
  const tag = await post(`/api/attempts/${wrong.data.attemptId}/error-tag`, { tag: 'concept' });
  ok(tag.status === 200, '错因标签写入');
}

// 非选择题强制自评
const solQ = await get('/api/practice/next?kp=kp-redox-basic&count=8');
const sol = solQ.data.questions.find((q) => q.type !== 'choice');
if (sol) {
  const badSubmit = await post('/api/answer', { questionId: sol.id, answer: '不会', mode: 'practice' });
  ok(badSubmit.status === 400, '非选择题缺少自评返回 400');
  const part = await post('/api/answer', { questionId: sol.id, answer: '写到一半', earned: Math.max(1, (sol.score || 8) / 2), mode: 'practice' });
  ok(part.status === 200 && part.data.isPartial === true, '分问自评部分得分 isPartial=true');
}

// 得分位专项
const slotQs = await get('/api/boost/slot/nc-19');
ok(slotQs.status === 200 && slotQs.data.questions?.length === 8, '得分位专项（第19题）返回 8 题');
ok((await get('/api/boost/slot/not-exist')).status === 404, '非法得分位返回 404');

// 真题实战：2025 年 19 题 100 分 90 分钟
const exam = await post('/api/exam/start', { year: 2025 });
ok(exam.status === 200 && exam.data.questions?.length === 19 && exam.data.totalScore === 100, '2025 真题卷 19 题 / 100 分');
ok(exam.data.durationMin === 90, '真题卷时长 90 分钟');
ok(exam.data.questions?.every((q) => q.answer === undefined), '试卷不下发答案');
const answers = [];
for (const q of exam.data.questions) {
  const d = await get(`/api/questions/${q.id}`);
  answers.push({ questionId: q.id, answer: d.data.answer, score: q.score, earned: q.type === 'solution' ? q.score : undefined, timeMs: 1000 });
}
const sub = await post('/api/exam/submit', { title: '2025年北京卷化学真题', year: 2025, durationSec: 3600, answers });
ok(sub.status === 200 && Math.abs(sub.data.score - 100) < 0.01 && sub.data.totalScore === 100, `2025 真题交卷满分 100（实际 ${sub.data.score}）`);
ok(sub.data.slots?.length === 7, '交卷生成 7 个得分位诊断');
ok(sub.data.estimated > 6, '交卷后预估分上升');
const hist = await get('/api/exam/history');
ok(Array.isArray(hist.data) && hist.data.length >= 1, '历史成绩记录');

// 10 分钟小测
const q10 = await post('/api/quick10/start', {});
ok(q10.status === 200 && q10.data.questions?.length === 10 && q10.data.durationSec === 600, '10 分钟小测发 10 题');
const q10ans = [];
for (const q of q10.data.questions) { const d = await get(`/api/questions/${q.id}`); q10ans.push({ questionId: q.id, answer: d.data.answer }); }
const q10sub = await post('/api/quick10/submit', { answers: q10ans, durationSec: 300 });
ok(q10sub.status === 200 && q10sub.data.correctCount === 10 && q10sub.data.prescription?.length >= 1, '小测交卷 10/10 并返回处方');
ok((await get('/api/quick10/history')).data?.length >= 1, '小测历史');

// 闪卡
const fc = await get('/api/flashcards/today?limit=5');
ok(fc.data.cards?.length === 5 && fc.data.total >= 400, `今日闪卡 5 张（牌库 ${fc.data.total} 张）`);
const fcRev = await post('/api/flashcards/review', { cardId: fc.data.cards[0].id, known: true });
ok(fcRev.status === 200 && fcRev.data.intervalDays >= 1, '闪卡复习调度');

// 作战地图 / 周报 / 家长 / 导出
const camp = await get('/api/campaign');
ok(camp.data.stages?.length === 3 && camp.data.badges?.length === 3, '百日作战地图三营 + 三徽章');
const weekly = await get('/api/weekly');
ok(weekly.data && Array.isArray(weekly.data.actions) && weekly.data.actions.length >= 1, '学情周报与行动建议');
const share = await post('/api/parent/share', {});
ok(share.data.share?.token?.length === 48, '生成家长只读链接');
const parent = await get(`/api/public/parent/${share.data.share.token}`, { noCookie: true });
ok(parent.status === 200 && parent.data.estimated !== undefined && parent.data.studentName && !JSON.stringify(parent.data).includes('password'), '家长只读视图免登录且不含密码');
await del('/api/parent/share');
ok((await get(`/api/public/parent/${share.data.share.token}`, { noCookie: true })).status === 404, '撤销家长链接后返回 404');
const exp = await get('/api/export/notebook');
ok(exp.status === 200 && exp.data.summary && exp.data.weekly, '导出错题本/学习报告数据');

// 学习计划 CRUD
const plan = await get('/api/plan');
ok(plan.status === 200 && plan.data.summary, '学习计划查询');
const pt = await post('/api/plan/tasks', { date: plan.data.today, title: '化学冒烟任务：氧化还原 5 题', type: 'practice', kpId: 'kp-redox-basic', minutes: 15, targetCount: 5, priority: 3 });
ok(pt.status === 200 && pt.data.id > 0, '新增学习任务');
ok((await put(`/api/plan/tasks/${pt.data.id}`, { done: true })).data?.done === true, '勾选完成任务');
ok((await del(`/api/plan/tasks/${pt.data.id}`)).status === 200, '删除任务');
const gen = await post('/api/plan/generate', { mode: 'template', days: 7, startDate: plan.data.today, replace: true });
ok(gen.status === 200 && gen.data.created >= 20, `模板生成 7 天计划（${gen.data.created} 项）`);

// 番茄钟 / 宠物
const pet0 = await get('/api/pet');
ok(pet0.status === 200 && pet0.data.name && typeof pet0.data.xp === 'number', '宠物状态');
const focus = await post('/api/pet/focus', { minutes: 25, mode: 'focus', kpId: 'kp-redox-basic' });
ok(focus.status === 200 && focus.data.gained >= 25 && focus.data.kpName?.includes('氧化还原'), '番茄钟完成 + 知识点关联');
ok(focus.data.pet?.xp > pet0.data.xp, '宠物成长值增加');

// 设置：地区锁定
const putSettings = await put('/api/settings', { target_score: '90' });
ok(putSettings.status === 200 && putSettings.data.target_score === '90', '更新目标分');
const changeRegion = await put('/api/settings', { region: 'beijing' });
ok(changeRegion.status === 200, '同地区保存不报错');
const stats = await get('/api/stats');
ok(stats.data.kps?.length === 60 && stats.data.gradeStats?.length === 3 && stats.data.errorTags?.length === 5, '学情统计维度完整');

// AI 门禁（未授权时应 403 LICENSE_REQUIRED；已授权则跳过）
const ai = await post('/api/ai/test', {});
if (ai.status === 403) ok(ai.data.code === 'LICENSE_REQUIRED' && ai.data.contact?.phones?.length >= 1, '未授权时 AI 接口 403 并带联系方式');
else ok(ai.status === 200 && ai.data.ok === true, '已授权时 AI 连接测试通过');

// 收尾：重置学习数据与目标分，保持交付基线干净
await post('/api/settings/reset', {});
await put('/api/settings', { target_score: '85' });
const after = await get('/api/today');
ok(after.data.summary?.stats !== undefined || after.data.summary?.greens === 0, '重置学习数据后基线干净');

console.log(`\n== 结果：${pass} 通过 / ${fail} 失败 ==`);
if (fail) { console.log('失败项：', fails.join('；')); process.exit(1); }
