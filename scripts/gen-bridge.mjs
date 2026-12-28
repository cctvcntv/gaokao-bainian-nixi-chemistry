// 生成初高衔接「化学入门桥」data/bridge-seed.json（12 个专题 + 36 道自测，调用 DeepSeek，缓存断点续跑）
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'bridge-seed.json');
const TMP = path.join(os.tmpdir(), 'gkchem-bridge');
fs.mkdirSync(TMP, { recursive: true });

const API_KEY = process.env.DEEPSEEK_API_KEY || '';
if (!API_KEY) { console.error('缺少环境变量 DEEPSEEK_API_KEY'); process.exit(1); }
const BASE = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

const modules = [
  { id: 'chem-language', name: '化学用语与计量', desc: '从「会写化学式」升级到「用符号、物质的量算清楚」——高中化学的第一道门槛。' },
  { id: 'reaction-rules', name: '离子反应与反应原理', desc: '高中化学反应的两大「语法」：拆不拆、电子怎么转；从「进行到底」到「可逆与守恒」。' },
  { id: 'structure-periodic', name: '物质结构与周期律', desc: '从「记性质」升级到「用结构解释性质」，再学会晶胞均摊与密度计算。' },
  { id: 'organic-lab', name: '有机化学与实验', desc: '从「看现象」升级到「看官能团推性质、看条件判类型、会设计与误差分析」。' },
];

const topics = [
  { id: 'bridge-chem-symbols', module: 'chem-language', order: 1, title: '化学式、化合价与化学用语', subtitle: '从「会写」到「写得规范、用得住」', relatedKps: ['kp-matter-classify', 'kp-atomic-structure-basic', 'kp-chemical-bond-basic'] },
  { id: 'bridge-mole', module: 'chem-language', order: 2, title: '物质的量：把微粒「打包」来数', subtitle: '从「个数」到「mol、NA 与浓度」', relatedKps: ['kp-mole-concept', 'kp-gas-mole', 'kp-solution-concentration'] },
  { id: 'bridge-ionic', module: 'reaction-rules', order: 3, title: '离子反应：拆与不拆的分界线', subtitle: '从「写化学方程式」到「写离子方程式」', relatedKps: ['kp-ionic-reaction', 'kp-ionization-equilibrium'] },
  { id: 'bridge-redox', module: 'reaction-rules', order: 4, title: '氧化还原：电子的「转账」', subtitle: '从「得失氧」到「化合价升降与电子守恒」', relatedKps: ['kp-redox-basic', 'kp-galvanic-cell', 'kp-electrolysis'] },
  { id: 'bridge-equilibrium', module: 'reaction-rules', order: 5, title: '化学平衡与守恒思想', subtitle: '从「反应进行到底」到「可逆、三段式与守恒」', relatedKps: ['kp-chemical-equilibrium', 'kp-equilibrium-shift', 'kp-salt-hydrolysis'] },
  { id: 'bridge-energy', module: 'reaction-rules', order: 6, title: '反应热与电化学初步', subtitle: '从「吸热放热」到「ΔH、盖斯定律与原电池」', relatedKps: ['kp-reaction-energy-basic', 'kp-thermochemistry', 'kp-hess-law'] },
  { id: 'bridge-periodic', module: 'structure-periodic', order: 7, title: '元素周期律：位—构—性一条线', subtitle: '从「记元素性质」到「用位置推性质」', relatedKps: ['kp-periodic-table', 'kp-atomic-structure-basic', 'kp-periodic-properties'] },
  { id: 'bridge-bond-structure', module: 'structure-periodic', order: 8, title: '化学键与分子空间结构', subtitle: '从「分子式」到「电子式、杂化与 VSEPR」', relatedKps: ['kp-chemical-bond-basic', 'kp-vsepr-hybridization', 'kp-molecular-polarity'] },
  { id: 'bridge-crystal', module: 'structure-periodic', order: 9, title: '晶体与晶胞：从「看外观」到「算微粒」', subtitle: '从「晶体分类」到「均摊法与晶体密度」', relatedKps: ['kp-crystal-types', 'kp-unit-cell'] },
  { id: 'bridge-organic-basic', module: 'organic-lab', order: 10, title: '有机物的骨架与官能团', subtitle: '从「记物质」到「看官能团推性质」', relatedKps: ['kp-organic-basic', 'kp-organic-structure', 'kp-alkane', 'kp-alkene'] },
  { id: 'bridge-organic-reaction', module: 'organic-lab', order: 11, title: '有机反应类型：取代、加成、消去、氧化', subtitle: '从「背反应」到「看条件判断类型」', relatedKps: ['kp-haloalkane', 'kp-alcohol-phenol', 'kp-carboxylic-acid', 'kp-organic-synthesis'] },
  { id: 'bridge-lab', module: 'organic-lab', order: 12, title: '化学实验：操作、装置与定量', subtitle: '从「做实验」到「设计、误差与计算」', relatedKps: ['kp-experiment-apparatus', 'kp-experiment-design', 'kp-experiment-data'] },
];

function promptFor(t) {
  return `你是北京重点高中化学教师，正在为刚升入高一、初中化学基础不牢的学生写一篇 10–15 分钟的「初高衔接」短专题。

专题：${t.title}（${t.subtitle}）；所属模块：${modules.find((m) => m.id === t.module).name}
关联高中知识点：${t.relatedKps.join('、')}

请输出严格 JSON（不要代码围栏），字段如下：
{
  "minutes": 12,
  "junior": ["初中已学/初中习惯（2–4 条）", "..."],
  "senior": ["高中升级/高中要求（2–4 条）", "..."],
  "gap": "最大断层：一句话点明初中到高中真正卡在哪里（50–90 字）",
  "bigIdea": "一句话讲明白这个专题的核心（≤60 字，可带比喻）",
  "analogy": "一个贴切的生活类比（2–3 句，≤110 字）",
  "core": [{"title": "要点小标题", "body": "核心讲解（Markdown + $LaTeX$，150–220 字，化学正确、方程式规范）"}],
  "steps": [{"title": "第 1 步：……", "text": "慢动作拆解（≤110 字）"}],
  "worked": {"problem": "手把手例题（简单、1–3 步可解）", "hint": "思路提示", "solution": "规范解答（方程式配平、条件、沉淀气体符号；计算带单位）"},
  "pitfalls": ["易错点（2–3 条，写成‘不要……，要……’）"],
  "examLink": "高考关联：这个衔接点会在高考哪些题型里用到，为什么现在补最划算（50–90 字）",
  "quiz": [
    {"id": "${t.id}-q1", "stem": "自测题 1（单选，4 个选项）", "options": ["...", "...", "...", "..."], "answer": "A", "explanation": "解析"},
    {"id": "${t.id}-q2", "stem": "自测题 2", "options": ["...", "...", "...", "..."], "answer": "B", "explanation": "解析"},
    {"id": "${t.id}-q3", "stem": "自测题 3", "options": ["...", "...", "...", "..."], "answer": "C", "explanation": "解析"}
  ]
}

要求：
1. core 3–5 条、steps 3–4 步、pitfalls 2–3 条、quiz 恰好 3 题（难度由易到难，选择题只有一个正确选项，answer 为 A–D 单个字母，选项不带 A. 前缀）。
2. 内容必须化学正确、符合人教版（2019）与初中化学知识；化学式、离子符号、方程式、计算式用 $...$ LaTeX，方程式配平并注条件、沉淀↓气体↑；不要编造高考真题；不要写“本文/本教程”。
3. 讲法要降低认知负荷：先讲“初中怎么想”，再讲“高中怎么想”，最后给一个最简例子；语气耐心、具体。`;
}

async function callDeepSeek(messages, maxTokens = 5000) {
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 240000);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.45, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 200)}`);
    return (await r.json()).choices?.[0]?.message?.content || '';
  } finally { clearTimeout(timer); }
}
function parseJsonLoose(text) {
  let t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```\s*$/, '').trim();
  try { return JSON.parse(t); } catch {}
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  const body = s >= 0 && e > s ? t.slice(s, e + 1) : t;
  try { return JSON.parse(body); } catch {}
  const fixed = body.replace(/\\(?:u(?![0-9a-fA-F]{4})|(?!["\\/bfnrtu]))/g, '\\\\');
  try { return JSON.parse(fixed); } catch {}
  throw new Error('JSON 解析失败');
}
function validate(obj) {
  const errs = [];
  if (!obj || typeof obj !== 'object') return ['非对象'];
  if (!Array.isArray(obj.junior) || obj.junior.length < 2) errs.push('junior');
  if (!Array.isArray(obj.senior) || obj.senior.length < 2) errs.push('senior');
  if (!obj.gap || !obj.bigIdea || !obj.analogy) errs.push('说明字段');
  if (!Array.isArray(obj.core) || obj.core.length < 2) errs.push('core');
  if (!Array.isArray(obj.steps) || obj.steps.length < 3) errs.push('steps');
  if (!obj.worked?.problem || !obj.worked?.hint || !obj.worked?.solution) errs.push('worked');
  if (!Array.isArray(obj.pitfalls) || !obj.pitfalls.length) errs.push('pitfalls');
  if (!obj.examLink) errs.push('examLink');
  if (!Array.isArray(obj.quiz) || obj.quiz.length < 3) errs.push('quiz数量');
  for (const q of obj.quiz || []) {
    if (!q.id || !q.stem || !Array.isArray(q.options) || q.options.length !== 4 || !/^[A-D]$/.test(String(q.answer || '')) || !q.explanation) errs.push('quiz字段');
  }
  return errs;
}

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
existing.version = 1;
existing.title = '初高衔接 · 化学入门桥';
existing.description = '初中化学 → 高中化学：4 大模块 12 个短专题，补齐化学用语、物质的量、离子反应、氧化还原、元素周期律、有机与实验六道坎。';
existing.modules = modules;
const prevTopics = new Map((existing.topics || []).map((t) => [t.id, t]));
const queue = topics.filter((t) => { const p = prevTopics.get(t.id); return !p || validate(p).length; });
console.log(`待生成衔接专题：${queue.length}/${topics.length}`);

const results = new Map(prevTopics);
await Promise.all(Array.from({ length: 3 }, async () => {
  while (queue.length) {
    const t = queue.shift();
    const cacheFile = path.join(TMP, `${t.id}.json`);
    try {
      let obj;
      if (fs.existsSync(cacheFile)) obj = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
      else {
        let lastErr;
        for (let attempt = 1; attempt <= 3; attempt++) {
          try {
            const content = await callDeepSeek([
              { role: 'system', content: '你是北京重点高中化学教师与初高衔接教研专家，语言耐心、准确，只输出严格 JSON。' },
              { role: 'user', content: promptFor(t) },
            ]);
            obj = parseJsonLoose(content);
            const errs = validate(obj);
            if (errs.length) throw new Error('校验失败：' + errs.join('; '));
            fs.writeFileSync(cacheFile, JSON.stringify(obj));
            lastErr = null; break;
          } catch (e) { lastErr = e; console.error(`[bridge ${t.id}] attempt ${attempt} 失败: ${e.message}`); await new Promise((r) => setTimeout(r, 3000)); }
        }
        if (lastErr) throw lastErr;
      }
      const errs = validate(obj);
      if (errs.length) throw new Error('校验失败：' + errs.join('; '));
      obj.id = t.id; obj.module = t.module; obj.order = t.order; obj.title = t.title; obj.subtitle = t.subtitle; obj.relatedKps = t.relatedKps;
      obj.quiz = obj.quiz.slice(0, 3).map((q, i) => ({ ...q, id: `${t.id}-q${i + 1}`, answer: String(q.answer).trim().toUpperCase(), options: q.options.map((o) => String(o).replace(/^\s*[（(]?[A-D][）)]?[\.、．:：]?\s*/, '').trim()) }));
      results.set(t.id, obj);
      existing.topics = [...results.values()].sort((a, b) => a.order - b.order);
      fs.writeFileSync(OUT, JSON.stringify(existing, null, 2));
      console.log(`[bridge] ${t.order}/12 ${t.id} ${t.title} ✓`);
    } catch (e) { console.error(`[bridge] ${t.id} 失败: ${e.message}`); }
  }
}));
existing.topics = [...results.values()].sort((a, b) => a.order - b.order);
fs.writeFileSync(OUT, JSON.stringify(existing, null, 2));
console.log(`bridge-seed 完成：${existing.topics.length}/12 专题`);
