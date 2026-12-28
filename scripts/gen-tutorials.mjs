// 为 60 个化学知识点生成「零基础通俗教程」（生活化类比 + 大白话 + 慢讲步骤 + 口诀 + 保底策略）
// 输出 data/tutorials-seed.json；缓存到临时目录，支持断点续跑
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'tutorials-seed.json');
const TMP = path.join(os.tmpdir(), 'gkchem-tutorials');
fs.mkdirSync(TMP, { recursive: true });

const API_KEY = process.env.DEEPSEEK_API_KEY || '';
if (!API_KEY) {
  console.error('缺少环境变量 DEEPSEEK_API_KEY：出于安全考虑不再内置默认 Key，请先设置环境变量后再运行。');
  process.exit(1);
}
const BASE = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

const kg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'knowledge-graph.json'), 'utf8'));
const kpById = new Map(kg.kps.map((k) => [k.id, k]));

function promptFor(kp) {
  const prereqNames = (kp.prereq || []).map((id) => kpById.get(id)?.name || id).join('、') || '无';
  return `你是一位特别会带的北京高中化学老师，正在给一位「基础很差、一看到化学式和方程式就头疼、但很想学好」的学生写知识点的零基础通俗教程。请用讲故事、打比方、拆步骤的方式，把这个知识点讲到他能看懂、能记住、能上手做题。

知识点：${kp.name}（${kp.grade} ${kp.term}，${kp.module}）
教材：${kp.textbook}；难度 ${kp.difficulty}/5；先修：${prereqNames}
核心方法：${kp.core}
北京卷考法：${kp.examNote}

写作要求（非常重要）：
1. 口语化、短句、多用“你可以把它想成……”“我们先看一个最简单的例子”。像一个耐心的学长/学姐坐在旁边讲。
2. 不许出现“显然、易得、同理、容易证明”这类跳步词；每个新术语第一次出现必须马上用大白话解释（如“物质的量就是把微粒按 6.02×10²³ 个一箱打包来数”）。
3. 每个化学式、方程式、公式都要“翻译成人话”：说明每种物质是什么、反应为什么发生、各符号/单位是什么；生活类比要贴切、不误导（如离子反应像“拆伙配对”、氧化还原像“电子转账”、化学平衡像“双向旋转门”、原电池像“电子搬家”、晶胞均摊像“切蛋糕分块”）。
4. 化学方程式/离子方程式必须配平，注明反应条件、沉淀↓与气体↑；内容必须化学正确，符合人教版（2019）教材与北京卷；不要编造高考真题；不要写“本教程”“本文”。
5. 所有化学式、离子符号、方程式与计算式用 $...$ LaTeX（如 $2Na_2O_2+2H_2O=4NaOH+O_2\\uparrow$、$c=\\frac{n}{V}$、$K=\\frac{c^2(NO_2)}{c(N_2O_4)}$）。
6. 只输出严格 JSON（不要 Markdown 代码围栏），结构如下：

{
  "kpId": "${kp.id}",
  "headline": "一句抓人的小标题（10–22 字，生活化、有画面感）",
  "hook": "1–2 句开场提问或生活场景，让学生好奇（≤60 字）",
  "bigIdea": "用一句大白话讲清这个知识点到底在干嘛（≤60 字，最好带一个比喻）",
  "analogy": {
    "title": "类比的小标题",
    "scene": "把生活场景讲清楚（2–3 句，≤110 字）",
    "mapping": [
      {"life": "生活里的元素", "math": "对应的化学概念/符号"},
      {"life": "……", "math": "……"},
      {"life": "……", "math": "……"}
    ]
  },
  "diagramRead": "一句话告诉学生看示意图先看哪里、看什么（≤50 字）",
  "steps": [
    {"title": "第 1 步：先认识……", "text": "像给完全没基础的同学讲，短句 + 小例子，≤110 字"},
    {"title": "第 2 步：……", "text": "……"},
    {"title": "第 3 步：……", "text": "……"},
    {"title": "第 4 步：……", "text": "……"}
  ],
  "worked": {
    "problem": "一道超简单例题（1–2 步可算出或判断出来，化学式与方程式规范，LaTeX）",
    "thinking": "用人话讲怎么想、先找什么（定物质/定反应/定原理，≤80 字）",
    "solution": "一步一步写，每步单独一行，最后写“所以……”，方程式配平、条件与符号齐全，计算带单位"
  },
  "memoryTrick": "一句口诀/顺口溜/画面记忆法（2–4 短句，尽量押韵或对称，≤60 字）",
  "misconception": {
    "wrong": "初学者最容易犯的错/最容易被学生误解的点（≤55 字）",
    "right": "其实应该这样想/这样做（≤65 字）"
  },
  "ifStuck": "基础特别差时的保底策略：先死记什么、哪些先放一放、考试时怎么拿到最容易的分（2–3 句，≤90 字）",
  "realLife": ["生活或北京卷里的一个出现场景（≤40 字）", "另一个场景（可选）"]
}

数量与长度：steps 必须 4 步（确实需要 3 步的知识点可 3 步，但优先 4 步）；mapping 3 条；realLife 2 条；整体读下来像一篇 2 分钟能看完、能让人会心一笑的小讲义。
写完后自查：有没有跳步、有没有没解释的符号与单位、方程式是否配平并标条件、类比是否贴切、例题答案与单位是否正确。`;
}

async function callDeepSeek(messages, maxTokens = 4600) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 240000);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.65, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
    const j = await r.json();
    return j.choices?.[0]?.message?.content ?? '';
  } finally { clearTimeout(timer); }
}

function fixJsonBackslashes(str) {
  let out = '';
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch !== '\\') { out += ch; continue; }
    const next = str[i + 1];
    if (next === '"' || next === '\\' || next === '/' || next === 'b' || next === 'f' || next === 'n' || next === 'r' || next === 't') { out += ch + next; i++; continue; }
    if (next === 'u' && /^[0-9a-fA-F]{4}$/.test(str.slice(i + 2, i + 6))) { out += str.slice(i, i + 6); i += 5; continue; }
    out += '\\\\';
  }
  return out;
}
function parseJsonLoose(text) {
  let t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch {}
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  const body = s >= 0 && e > s ? t.slice(s, e + 1) : t;
  try { return JSON.parse(body); } catch {}
  try { return JSON.parse(fixJsonBackslashes(body)); } catch {}
  throw new Error('JSON 解析失败');
}

function validate(obj) {
  const errs = [];
  if (!obj || typeof obj !== 'object') return ['非对象'];
  if (!obj.headline || obj.headline.length < 4) errs.push('headline');
  if (!obj.hook || obj.hook.length < 8) errs.push('hook');
  if (!obj.bigIdea || obj.bigIdea.length < 8) errs.push('bigIdea');
  if (!obj.analogy || !obj.analogy.scene || !Array.isArray(obj.analogy.mapping) || obj.analogy.mapping.length < 2) errs.push('analogy');
  (obj.analogy?.mapping || []).forEach((m, i) => { if (!m.life || !m.math) errs.push(`mapping[${i}]`); });
  if (!Array.isArray(obj.steps) || obj.steps.length < 3) errs.push('steps不足3');
  (obj.steps || []).forEach((s, i) => { if (!s.title || !s.text || s.text.length < 10) errs.push(`steps[${i}]`); });
  if (!obj.worked || !obj.worked.problem || !obj.worked.thinking || !obj.worked.solution) errs.push('worked');
  if (!obj.memoryTrick || obj.memoryTrick.length < 6) errs.push('memoryTrick');
  if (!obj.misconception || !obj.misconception.wrong || !obj.misconception.right) errs.push('misconception');
  if (!obj.ifStuck || obj.ifStuck.length < 10) errs.push('ifStuck');
  if (!Array.isArray(obj.realLife) || obj.realLife.length < 1) errs.push('realLife');
  return errs;
}

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const todo = kg.kps.map((k) => k.id).filter((id) => !existing[id] || validate(existing[id]).length);
console.log(`待生成通俗教程：${todo.length} / ${kg.kps.length}`);
const queue = [...todo];
let done = 0;
const save = () => fs.writeFileSync(OUT, JSON.stringify(existing, null, 2));

await Promise.all(Array.from({ length: 4 }, async () => {
  while (queue.length) {
    const id = queue.shift();
    const kp = kpById.get(id);
    const cacheFile = path.join(TMP, `${id}.json`);
    try {
      let obj;
      if (fs.existsSync(cacheFile)) obj = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      else {
        const content = await callDeepSeek([
          { role: 'system', content: '你是北京高中化学零基础通俗教程作者，语言生动、准确、不跳步，方程式规范，只输出严格 JSON。' },
          { role: 'user', content: promptFor(kp) },
        ]);
        fs.writeFileSync(`${cacheFile}.raw`, content);
        obj = parseJsonLoose(content);
      }
      const errs = validate(obj);
      if (errs.length) throw new Error('校验失败：' + errs.join('; '));
      fs.writeFileSync(cacheFile, JSON.stringify(obj));
      obj.kpId = id;
      obj.generatedBy = MODEL;
      existing[id] = obj;
      done++;
      save();
      console.log(`[tutorial ${done}/${todo.length}] ${id} ${kp.name} ✓`);
    } catch (e) {
      console.error(`[tutorial] ${id} 失败: ${e.message}`);
    }
  }
}));
console.log(`通俗教程生成完成：${Object.keys(existing).length}/${kg.kps.length}`);
