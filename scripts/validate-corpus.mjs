// 校验化学真题语料、章节练习、讲义、通俗教程、示意图、闪卡与初高衔接的完整性与格式
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORPUS = path.join(ROOT, 'data', 'corpus');
const kg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'knowledge-graph.json'), 'utf8'));
const validKp = new Set(kg.kps.map((k) => k.id));
const validSlot = new Set(kg.slots.map((s) => s.id));
const REGION_SLOTS = { beijing: kg.slots, guizhou: kg.guizhouSlots, xkb1: kg.xkb1Slots, tianjin: kg.tianjinSlots, shanghai: kg.shanghaiSlots };
const REGION_EXPECT = { beijing: 19, guizhou: 18, xkb1: 11, tianjin: 16, shanghai: 5 };
const REGION_LABEL = { beijing: '北京', guizhou: '贵州', xkb1: '新课标', tianjin: '天津', shanghai: '上海' };
let errors = 0;
const err = (m) => { errors++; console.log('  ✗', m); };

console.log('== 知识图谱 ==');
for (const [r, slots] of Object.entries(REGION_SLOTS)) {
  const sum = (slots || []).reduce((s, x) => s + x.score, 0);
  if (sum !== 100) err(`${r} 得分位总分 ${sum} ≠ 100`);
  for (const s of slots || []) {
    if (!(s.score > 0) || !(s.count > 0)) err(`${r} 得分位配置非法 ${s.id}`);
    for (const c of s.coreKps || []) if (!validKp.has(c)) err(`coreKps 不存在 ${s.id}->${c}`);
  }
  console.log(`  ${REGION_LABEL[r]}卷：${slots?.length || 0} 个得分位，总分 ${sum}`);
}
if (!kg.kps.length) err('知识点为空');
for (const k of kg.kps) {
  if (!k.id || !k.name || !k.core || !k.examNote) err(`知识点字段缺失 ${k.id}`);
  if (k.prereq.some((p) => !validKp.has(p))) err(`先修不存在 ${k.id}`);
  if (!k.slots.length || k.slots.some((s) => !validSlot.has(s))) err(`得分位非法 ${k.id}`);
}
console.log(`知识点 ${kg.kps.length} 个，五地区各 100 分，先修与得分位引用${errors ? '有异常' : '合法'}`);

console.log('\n== 真题语料 ==');
let totalReal = 0;
const realFiles = fs.readdirSync(CORPUS).filter((x) => /^(beijing|guizhou|xkb1|tianjin|shanghai)-\d{4}\.json$/.test(x)).sort();
for (const f of realFiles) {
  const j = JSON.parse(fs.readFileSync(path.join(CORPUS, f), 'utf8'));
  const region = ['guizhou', 'xkb1', 'tianjin', 'shanghai'].find((r) => j.region === r || f.startsWith(`${r}-`)) || 'beijing';
  const regionSlots = new Set((REGION_SLOTS[region] || []).map((s) => s.id));
  const qs = j.questions || [];
  const nos = new Set(qs.map((q) => Number(q.no)));
  const expected = REGION_EXPECT[region];
  totalReal += qs.length;
  let bad = 0;
  const missing = Array.from({ length: expected }, (_, i) => i + 1).filter((n) => !nos.has(n));
  const sum = qs.reduce((s, q) => s + (Number(q.score) || 0), 0);
  if (sum !== 100) { bad++; err(`${f} 总分 ${sum} ≠ 100`); }
  if (missing.length) { bad++; err(`${f} 缺题号 [${missing.join(',')}]`); }
  for (const q of qs) {
    if (!q.stem || q.stem.length < 8) { bad++; err(`${f} 第${q.no}题题干过短`); }
    if (!q.answer) { bad++; err(`${f} 第${q.no}题缺答案`); }
    if (!q.explanation || q.explanation.length < 12) { bad++; err(`${f} 第${q.no}题解析过短`); }
    if (!['choice', 'multi', 'fill', 'solution'].includes(q.type)) { bad++; err(`${f} 第${q.no}题 type 非法`); }
    if (!Array.isArray(q.kpIds) || !q.kpIds.length || q.kpIds.some((k) => !validKp.has(k))) { bad++; err(`${f} 第${q.no}题 kpIds 非法: ${JSON.stringify(q.kpIds)}`); }
    if (!regionSlots.has(q.slot)) { bad++; err(`${f} 第${q.no}题 slot 非法: ${q.slot}`); }
    if (q.type === 'choice' && (!Array.isArray(q.options) || q.options.length !== 4 || !/^[A-D]$/.test(String(q.answer).trim()))) { bad++; err(`${f} 第${q.no}题选择题选项/答案异常`); }
    if (q.type === 'multi' && (!Array.isArray(q.options) || q.options.length !== 4 || !/^[A-D]{2,4}$/.test(String(q.answer).trim()))) { bad++; err(`${f} 第${q.no}题多选题选项/答案异常`); }
    if (!(q.difficulty >= 1 && q.difficulty <= 5)) { bad++; err(`${f} 第${q.no}题难度非法`); }
  }
  console.log(`${REGION_LABEL[region]} ${j.year}: ${qs.length}/${expected} 题 ${missing.length ? `缺题号 [${missing.join(',')}]` : '完整'} · 总分 ${sum} · 难度 ${[1, 2, 3, 4, 5].map((d) => qs.filter((q) => q.difficulty === d).length).join('/')} · ${j.answerSource}${bad ? ` · ${bad} 处异常` : ''}`);
}
console.log(`真题合计: ${totalReal} 题（${realFiles.length} 套）`);

console.log('\n== 地区化考法覆盖 ==');
const rexFile = path.join(ROOT, 'data', 'region-exam-seed.json');
if (!fs.existsSync(rexFile)) err('region-exam-seed.json 不存在');
else {
  const rex = JSON.parse(fs.readFileSync(rexFile, 'utf8'));
  for (const r of ['guizhou', 'xkb1', 'tianjin', 'shanghai']) {
    const missing = kg.kps.map((k) => k.id).filter((id) => !rex[r]?.[id]?.examNote || !rex[r]?.[id]?.examLink);
    console.log(`  ${REGION_LABEL[r]}卷：${Object.keys(rex[r] || {}).length}/${kg.kps.length}${missing.length ? `，缺失 ${missing.length} 个` : ''}`);
    if (missing.length) err(`${r} 地区考法覆盖不全`);
  }
}

console.log('\n== 章节配套练习 ==');
const pf = path.join(ROOT, 'data', 'practice-seed.json');
if (!fs.existsSync(pf)) { err('practice-seed.json 不存在'); }
else {
  const pj = JSON.parse(fs.readFileSync(pf, 'utf8'));
  let n = 0; const perKp = {};
  for (const [kpId, pack] of Object.entries(pj)) {
    if (!validKp.has(kpId)) { err(`练习 kpId 非法 ${kpId}`); continue; }
    const qs = pack.questions || [];
    perKp[kpId] = qs.length; n += qs.length;
    qs.forEach((q, i) => {
      if (!q.stem || !q.answer || !q.explanation) err(`练习 ${kpId}#${i + 1} 字段缺失`);
      if (!(q.difficulty >= 1 && q.difficulty <= 5)) err(`练习 ${kpId}#${i + 1} 难度非法`);
      if (q.type === 'choice' && (!Array.isArray(q.options) || q.options.length !== 4 || !/^[A-D]$/.test(String(q.answer).trim()))) err(`练习 ${kpId}#${i + 1} 选择题异常`);
      if (!validSlot.has(q.slot)) err(`练习 ${kpId}#${i + 1} slot 非法`);
    });
  }
  const missingKp = kg.kps.map((k) => k.id).filter((id) => !perKp[id]);
  console.log(`覆盖知识点: ${Object.keys(perKp).length}/${kg.kps.length}，题目合计 ${n} 题${Object.keys(perKp).length ? `（每知识点 ${Math.min(...Object.values(perKp))}–${Math.max(...Object.values(perKp))} 题）` : ''}${missingKp.length ? `，缺失: ${missingKp.join(',')}` : ''}`);
  if (missingKp.length) err('章节练习未覆盖全部知识点');
}

console.log('\n== 讲义种子 ==');
const lf = path.join(ROOT, 'data', 'lessons-seed.json');
if (!fs.existsSync(lf)) { err('lessons-seed.json 不存在'); }
else {
  const lj = JSON.parse(fs.readFileSync(lf, 'utf8'));
  const missing = kg.kps.map((k) => k.id).filter((id) => !lj[id]);
  const bad = [];
  for (const [kpId, l] of Object.entries(lj)) {
    if (!Array.isArray(l.concepts) || l.concepts.length < 2 || !Array.isArray(l.examples) || !l.examples.length || !Array.isArray(l.checkQuestions) || !l.checkQuestions.length) bad.push(kpId);
  }
  console.log(`覆盖知识点: ${Object.keys(lj).length}/${kg.kps.length}${missing.length ? `，缺失: ${missing.join(',')}` : ''}${bad.length ? `，结构不足: ${bad.join(',')}` : ''}`);
  const exCount = Object.values(lj).reduce((s, l) => s + (l.examples?.length || 0), 0);
  const cqCount = Object.values(lj).reduce((s, l) => s + (l.checkQuestions?.length || 0), 0);
  console.log(`示例题合计 ${exCount} 道，随堂检测 ${cqCount} 道`);
  if (missing.length) err('讲义缺失');
  if (bad.length) err('讲义结构不足');
}

console.log('\n== 零基础通俗教程 ==');
const tf = path.join(ROOT, 'data', 'tutorials-seed.json');
if (!fs.existsSync(tf)) { err('tutorials-seed.json 不存在'); }
else {
  const tj = JSON.parse(fs.readFileSync(tf, 'utf8'));
  const missing = kg.kps.map((k) => k.id).filter((id) => !tj[id]);
  const bad = [];
  for (const [kpId, t] of Object.entries(tj)) {
    const ok = t.headline && t.hook && t.bigIdea && t.analogy?.scene && Array.isArray(t.analogy?.mapping) && t.analogy.mapping.length >= 2
      && Array.isArray(t.steps) && t.steps.length >= 3 && t.worked?.problem && t.worked?.solution && t.memoryTrick && t.misconception?.wrong && t.misconception?.right && t.ifStuck;
    if (!ok) bad.push(kpId);
  }
  console.log(`覆盖知识点: ${Object.keys(tj).length}/${kg.kps.length}${missing.length ? `，缺失: ${missing.join(',')}` : ''}${bad.length ? `，结构不足: ${bad.join(',')}` : ''}`);
  if (missing.length) err('通俗教程缺失');
  if (bad.length) err('通俗教程结构不足');
  const steps = Object.values(tj).reduce((s, t) => s + (t.steps?.length || 0), 0);
  console.log(`慢讲步骤合计 ${steps} 步，类比映射 ${Object.values(tj).reduce((s, t) => s + (t.analogy?.mapping?.length || 0), 0)} 条`);
}

console.log('\n== 示意图 SVG ==');
const ddir = path.join(ROOT, 'data', 'diagrams');
const dmf = path.join(ddir, 'manifest.json');
if (!fs.existsSync(dmf)) { err('diagrams/manifest.json 不存在'); }
else {
  const dm = JSON.parse(fs.readFileSync(dmf, 'utf8'));
  const missing = kg.kps.map((k) => k.id).filter((id) => !dm[id]);
  let bad = 0;
  for (const [kpId, v] of Object.entries(dm)) {
    const f = path.join(ddir, `${kpId}.svg`);
    if (!fs.existsSync(f)) { bad++; err(`示意图文件缺失 ${kpId}.svg`); continue; }
    const svg = fs.readFileSync(f, 'utf8');
    if (!svg.startsWith('<svg') || !svg.includes('</svg>') || /NaN|undefined|\[object/.test(svg)) { bad++; err(`示意图内容异常 ${kpId}.svg`); }
  }
  console.log(`覆盖知识点: ${Object.keys(dm).length}/${kg.kps.length}${missing.length ? `，缺失: ${missing.join(',')}` : ''}${bad ? `，异常 ${bad} 个` : '，全部合法'}`);
  if (missing.length) err('示意图缺失');
}

console.log('\n== 闪卡 ==');
const ff = path.join(ROOT, 'data', 'flashcards-seed.json');
if (!fs.existsSync(ff)) err('flashcards-seed.json 不存在');
else {
  const fj = JSON.parse(fs.readFileSync(ff, 'utf8'));
  const valid = (fj.cards || []).filter((c) => c.id && validKp.has(c.kpId) && c.front && c.back);
  console.log(`闪卡 ${fj.count || 0} 张（合法 ${valid.length} 张）：${JSON.stringify(fj.byType || {})}`);
  if (valid.length < 300) err('闪卡数量不足');
}

console.log('\n== 初高衔接 ==');
const bf = path.join(ROOT, 'data', 'bridge-seed.json');
if (!fs.existsSync(bf)) err('bridge-seed.json 不存在');
else {
  const bj = JSON.parse(fs.readFileSync(bf, 'utf8'));
  const topics = Array.isArray(bj.topics) ? bj.topics : [];
  const mods = new Set((bj.modules || []).map((m) => m.id));
  const topicIds = new Set(topics.map((t) => t.id));
  let quizTotal = 0;
  for (const t of topics) {
    if (!t.id || !t.title || !t.subtitle || !mods.has(t.module)) err(`衔接专题字段或模块非法：${t.id || '(无 id)'}`);
    if (!Array.isArray(t.junior) || !t.junior.length || !Array.isArray(t.senior) || !t.senior.length || !t.gap) err(`衔接专题缺少初中/高中对比或断层说明：${t.id}`);
    if (!Array.isArray(t.core) || t.core.length < 2 || !Array.isArray(t.steps) || t.steps.length < 3) err(`衔接专题缺少核心讲解或步骤：${t.id}`);
    if (!t.worked?.problem || !t.worked?.solution || !t.bigIdea) err(`衔接专题缺少例题或核心观点：${t.id}`);
    if (!Array.isArray(t.pitfalls) || !t.pitfalls.length || !t.examLink) err(`衔接专题缺少易错点或高考关联：${t.id}`);
    if (!Array.isArray(t.relatedKps) || !t.relatedKps.length || t.relatedKps.some((k) => !validKp.has(k))) err(`衔接专题关联知识点非法：${t.id}`);
    const qs = Array.isArray(t.quiz) ? t.quiz : [];
    if (qs.length < 3) err(`衔接专题自测不足 3 题：${t.id}`);
    quizTotal += qs.length;
    const qids = new Set();
    for (const q of qs) {
      if (!q.id || qids.has(q.id) || !q.stem || !Array.isArray(q.options) || q.options.length !== 4 || !/^[A-D]$/.test(String(q.answer || '')) || !q.explanation) err(`衔接自测题异常：${t.id}/${q.id || '?'}`);
      qids.add(q.id);
    }
  }
  if (topics.length < 8) err('初高衔接专题数量不足');
  if (new Set(topics.map((t) => t.id)).size !== topics.length) err('初高衔接专题 id 重复');
  console.log(`专题 ${topics.length} 个（${bj.modules?.length || 0} 个模块），衔接自测 ${quizTotal} 题`);
}

console.log(`\n校验完成：${errors === 0 ? '全部通过 ✓' : `${errors} 处异常 ✗`}`);
process.exit(errors ? 1 : 0);
