// 抽取非北京四地区 2025 年化学真题：贵州卷 / 新课标卷 / 天津卷 / 上海卷 → data/corpus/{region}-2025.json
// 用法: node --no-warnings scripts/extract-other-regions.mjs [guizhou xkb1 tianjin shanghai]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORPUS = path.join(ROOT, 'data', 'corpus');
const RAW = path.join(CORPUS, 'raw');
const TMP = path.join(os.tmpdir(), 'gkchem-extract-other');
fs.mkdirSync(TMP, { recursive: true });

const API_KEY = process.env.DEEPSEEK_API_KEY || '';
if (!API_KEY) {
  console.error('缺少环境变量 DEEPSEEK_API_KEY：出于安全考虑不再内置默认 Key，请先设置环境变量后再运行。');
  process.exit(1);
}
const BASE = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';

const kg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'knowledge-graph.json'), 'utf8'));
const KP_LIST = kg.kps.map((k) => `${k.id}(${k.name})`).join('；');

const CONFIGS = {
  guizhou: {
    raw: 'gz-2025.txt', year: 2025, expected: 18,
    title: '2025年贵州省普通高中学业水平选择性考试 化学',
    urls: ['https://app.gaokaozhitongche.com/newsexam/h/Pgv61qWg', 'https://m.renrendoc.com/paper/511232989.html'],
    structure: '14 道单选×3 分=42 分（第1–14题）；非选择题 4 题共 58 分：第15题 14 分（实验探究）、第16题 14 分（工艺流程）、第17题 15 分（反应原理）、第18题 15 分（有机合成）；满分 100 分，75 分钟',
    choiceScore: 3, choiceMax: 14, totalQuestions: 18,
    solutionScores: { 15: 14, 16: 14, 17: 15, 18: 15 },
    slotOf: (no) => (no <= 10 ? 'gz-choice-basic' : no <= 14 ? 'gz-choice-hard' : `gz-${no}`),
    slots: kg.guizhouSlots,
    chunks: [[1, 7], [8, 14], [15, 16], [17, 18]],
    note: '2025 贵州卷（新高考）首套化学真题，14 单选×3 + 4 非选择（14/14/15/15），满分 100 / 75 分钟。原卷附答案与解析。',
  },
  xkb1: {
    raw: 'xkb-2025.txt', year: 2025, expected: 11,
    title: '2025年普通高等学校招生全国统一考试 新课标卷 化学',
    urls: ['https://zy.21cnjy.com/23504670', 'https://m.renrendoc.com/paper/462493840.html'],
    structure: '7 道单选×6 分=42 分（第1–7题）；非选择题 4 题共 58 分：第8题 14 分（实验）、第9题 14 分（工艺流程）、第10题 15 分（反应原理）、第11题 15 分（有机合成）；满分 100 分，75 分钟',
    choiceScore: 6, choiceMax: 7, totalQuestions: 11,
    solutionScores: { 8: 14, 9: 14, 10: 15, 11: 15 },
    slotOf: (no) => (no <= 5 ? 'x1-choice-basic' : no <= 7 ? 'x1-choice-hard' : `x1-${no}`),
    slots: kg.xkb1Slots,
    chunks: [[1, 4], [5, 7], [8, 9], [10, 11]],
    note: '2025 新课标卷化学，7 单选×6 + 4 非选择（14/14/15/15），满分 100 / 75 分钟。原卷附答案与解析。',
  },
  tianjin: {
    raw: 'tj-2025.txt', year: 2025, expected: 16,
    title: '2025年天津市普通高中学业水平等级性考试 化学',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20260409/1775729592_9779.pdf', 'https://zy.21cnjy.com/24220854'],
    structure: '12 道单选×3 分=36 分（第1–12题）；非选择题 4 题共 64 分（第13–16题，各 16 分）；满分 100 分，60 分钟',
    choiceScore: 3, choiceMax: 12, totalQuestions: 16,
    solutionScores: { 13: 16, 14: 16, 15: 16, 16: 16 },
    slotOf: (no) => (no <= 8 ? 'tj-choice-basic' : no <= 12 ? 'tj-choice-hard' : `tj-${no}`),
    slots: kg.tianjinSlots,
    chunks: [[1, 6], [7, 12], [13, 14], [15, 16]],
    note: '2025 天津卷化学，12 单选×3 + 4 非选择（官方仅公布第Ⅱ卷合计 64 分，按 4 题各 16 分建模），满分 100 / 60 分钟。原卷附答案与解析。',
  },
  shanghai: {
    raw: 'sh-2025.txt', year: 2025, expected: 5,
    title: '2025年上海市普通高中学业水平等级性考试 化学',
    urls: ['https://m.renrendoc.com/paper/437344041.html', 'https://static-gkcx.gaokao.cn/upload/zhenti/20250610/1749536530_8025.pdf'],
    structure: '5 道综合大题共 100 分：第1大题（碳酸丙烯酯 PC 合成）18 分、第2大题（钨化学）14 分、第3大题（福辛普利中间体合成）12 分、第4大题（锗的工业提取）43 分、第5大题（铁及其化合物）13 分；满分 100 分，60 分钟',
    choiceScore: 0, choiceMax: 0, totalQuestions: 5,
    solutionScores: { 1: 18, 2: 14, 3: 12, 4: 43, 5: 13 },
    slotOf: (no) => ['sh-pc', 'sh-wolfram', 'sh-fosinopril', 'sh-germanium', 'sh-iron'][no - 1] || 'sh-pc',
    slots: kg.shanghaiSlots,
    chunks: [[1, 2], [3, 4], [5, 5]],
    note: '2025 上海卷（网络回忆版+解析）为 5 道综合大题，含多小问；第1/2/3/5 大题分值来自题卡标注，第4大题分值由总分 100 与其余四题推算为 43 分。',
    allSolution: true,
  },
};

function systemPrompt(cfg, range) {
  const [from, to] = range;
  return `你是高考化学命题与教研专家。请从用户提供的「原卷文本」中提取 ${cfg.title} 第 ${from} 到第 ${to} 题，输出严格 JSON。

输出 JSON 结构：
{"questions":[{"no":1,"type":"choice","score":${cfg.choiceScore || 3},"difficulty":1,"kpIds":["kp-ionic-reaction"],"slot":"${cfg.slotOf(from)}","stem":"题干（Markdown+$LaTeX$）","options":["A选项内容","B选项内容","C选项内容","D选项内容"],"answer":"D","explanation":"解析（Markdown+$LaTeX$）","figureNote":"若原题配图/流程图/装置图，用文字说明图意、关键数据或结构；无则空字符串"}],"skipped":[题号]}

试卷结构：${cfg.structure}。

字段规则：
1. type：${cfg.allSolution ? '全部为 "solution"（综合大题，第1–5题分别对应 5 道大题；每道题的 stem 要保留大题主题与各小问序号 (1)(2)… 及设问，答案写各小问最终结论的简明汇总）' : `第1–${cfg.choiceMax}题用 "choice"（单选，4 个 options，不带 A. 前缀，answer 为 A–D 单个字母）；第${cfg.choiceMax + 1}–${cfg.totalQuestions}题用 "solution"（非选择，答案写各小问最终结论的简明汇总）`}。
2. score：${cfg.allSolution ? '按各题分值：1→18、2→14、3→12、4→43、5→13（脚本会按 no 强制覆盖）' : `第1–${cfg.choiceMax}题每题 ${cfg.choiceScore} 分；非选择题按试卷标注分值`}。
3. difficulty 为 1–5 整数星级：1 概念直接；2 基础一步；3 中档综合；4 较难（多问综合/流程/实验）；5 压轴（后段/信息迁移论证）。
4. kpIds 只能从下列编号中选 1–3 个主要知识点：${KP_LIST}。
5. slot 按题号固定映射（脚本会按 no 强制覆盖，请尽量填对）：${cfg.slots.map((s) => `${s.id}(${s.name},${s.score}分)`).join('；')}。可用 slot：${cfg.slots.map((s) => `${s.id}(${s.name},${s.score}分)`).join('；')}。
6. 化学式、离子符号、方程式、计算式一律用 $...$ LaTeX；数值与单位要完整。原卷文本里的图片、公式残缺或 OCR 错误，必须依据化学规律、答案与解析尽力严谨还原；确实无法确定选项内容或答案时，跳过该题并写入顶层 "skipped":[题号]，不得编造。
7. 答案必须与原卷参考答案一致；若原卷只给答案没有解析，请你写出与答案一致的清晰分步解析（非选择题写关键分析、化学方程式与计算过程，不能只写“略”）。原卷已有解析时可精炼整理，但保留关键步骤与最终结论。
8. 原题依赖图形（装置图、流程图、结构式、晶胞图、滴定曲线等）时，在 figureNote 中尽量完整描述图形，不要留空导致学生无法作答；能转成纯文字条件就写进题干。
9. 只输出第 ${from}–${to} 题，编号连续，不漏题不重题；只输出 JSON，不要任何解释文字或 Markdown 代码围栏。`;
}

async function callDeepSeek(messages, maxTokens = 8192) {
  const body = { model: MODEL, messages, temperature: 0.15, max_tokens: maxTokens, response_format: { type: 'json_object' } };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 300000);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify(body),
      signal: ctrl.signal,
    });
    if (!r.ok) throw new Error(`HTTP ${r.status}: ${(await r.text()).slice(0, 300)}`);
    const j = await r.json();
    return j.choices?.[0]?.message?.content ?? '';
  } finally { clearTimeout(timer); }
}

function parseJsonLoose(text) {
  let t = String(text).trim().replace(/^```(?:json)?/i, '').replace(/```$/, '').trim();
  try { return JSON.parse(t); } catch {}
  const s = t.indexOf('{'); const e = t.lastIndexOf('}');
  const body = s >= 0 && e > s ? t.slice(s, e + 1) : t;
  try { return JSON.parse(body); } catch {}
  const fixed = body.replace(/\\(?:u(?![0-9a-fA-F]{4})|(?!["\\/bfnrtu]))/g, '\\\\');
  try { return JSON.parse(fixed); } catch {}
  throw new Error('无法解析为 JSON');
}

const VALID_KP = new Set(kg.kps.map((k) => k.id));

function normalizeQuestion(q, region, cfg) {
  const out = { ...q };
  out.no = Number(q.no);
  const isChoice = !cfg.allSolution && out.no <= cfg.choiceMax;
  out.type = isChoice ? 'choice' : 'solution';
  out.score = isChoice ? cfg.choiceScore : (cfg.solutionScores[out.no] || 14);
  out.slot = cfg.slotOf(out.no);
  out.difficulty = Math.min(5, Math.max(1, Math.round(Number(q.difficulty) || 3)));
  out.kpIds = (Array.isArray(q.kpIds) ? q.kpIds : []).filter((k) => VALID_KP.has(k)).slice(0, 3);
  if (!out.kpIds.length) out.kpIds = ['kp-exam-strategy'];
  if (isChoice) {
    const opts = Array.isArray(q.options) ? q.options.map((o) => String(o).replace(/^\s*[（(]?[A-D][）)]?[\.、．:：]?\s*/, '').trim()) : [];
    out.options = opts.slice(0, 4);
    const letters = String(q.answer || '').toUpperCase().replace(/[^A-D]/g, '');
    out.answer = letters ? letters[0] : 'A';
  } else {
    out.options = undefined;
    out.answer = String(q.answer ?? '').trim();
  }
  out.stem = String(q.stem || '').trim();
  out.explanation = String(q.explanation || '').trim();
  out.figureNote = String(q.figureNote || '').trim();
  return out;
}

async function extractRegion(region, cfg) {
  const rawText = fs.readFileSync(path.join(RAW, cfg.raw), 'utf8');
  const all = new Map();
  const skipped = [];
  const failures = [];
  for (const range of cfg.chunks) {
    const cacheFile = path.join(TMP, `${region}-${range[0]}-${range[1]}.json`);
    let parsed;
    if (fs.existsSync(cacheFile)) {
      parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    } else {
      let lastErr;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const content = await callDeepSeek([
            { role: 'system', content: systemPrompt(cfg, range) },
            { role: 'user', content: `地区：${region}，年份：${cfg.year}\n试卷：${cfg.title}\n补充说明：${cfg.note}\n\n===== ${cfg.raw} =====\n${rawText}` },
          ]);
          parsed = parseJsonLoose(content);
          if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) throw new Error('questions 为空');
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          console.error(`[${region} ${range}] 第 ${attempt} 次失败: ${e.message}`);
          await new Promise((r) => setTimeout(r, 4000));
        }
      }
      if (lastErr) { failures.push(`${range[0]}-${range[1]}: ${lastErr.message}`); continue; }
    }
    for (const q of parsed.questions || []) {
      const nq = normalizeQuestion(q, region, cfg);
      if (!nq.stem) continue;
      all.set(nq.no, nq);
    }
    if (Array.isArray(parsed.skipped)) skipped.push(...parsed.skipped);
  }
  const questions = [...all.values()].sort((a, b) => a.no - b.no);
  const out = {
    region, year: cfg.year, paper: cfg.title, sourceUrls: cfg.urls,
    collectedAt: new Date().toISOString().slice(0, 10),
    answerSource: 'source_provided',
    notes: cfg.note, skipped: [...new Set(skipped)],
    extraction: { failures, expected: cfg.expected, got: questions.length },
    questions,
  };
  fs.writeFileSync(path.join(CORPUS, `${region}-${cfg.year}.json`), JSON.stringify(out, null, 2));
  console.log(`[${region}] 完成：${questions.length}/${cfg.expected} 题${skipped.length ? `，跳过 ${skipped.join(',')}` : ''}${failures.length ? `，失败块 ${failures.join('; ')}` : ''}`);
  return out;
}

const args = process.argv.slice(2);
const keys = args.length ? args : Object.keys(CONFIGS);
const queue = [...keys];
const workers = Array.from({ length: 2 }, async () => {
  while (queue.length) {
    const k = queue.shift();
    try { await extractRegion(k, CONFIGS[k]); } catch (e) { console.error(`[${k}] 地区失败:`, e); }
  }
});
await Promise.all(workers);
console.log('非北京四地区抽取完成');
