// 将 data/corpus/raw/bj-YYYY.txt 下的北京化学真题原卷文本用 DeepSeek 结构化为 data/corpus/beijing-YYYY.json
// 用法: node --no-warnings scripts/extract-corpus.mjs [年份...]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const CORPUS = path.join(ROOT, 'data', 'corpus');
const RAW = path.join(CORPUS, 'raw');
const TMP = path.join(os.tmpdir(), 'gkchem-extract');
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
const SLOT_LIST = kg.slots.map((s) => `${s.id}(${s.name},${s.score}分)`).join('；');

// 北京卷各年非选择题分值（官方试卷标注；2024/2026 官方仅公布合计 58 分，按 2025 年结构 10/12/12/13/11 计分并在 note 说明）
const YEARS = {
  2020: {
    raw: 'bj-2020.txt',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20230404/1680575059_1591.pdf', 'https://gaokzx.com/Fup/document/202010/10-01_213149-10025.pdf'],
    title: '2020年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 10, 16: 12, 17: 12, 18: 12, 19: 12 },
    note: '2020 北京新高考化学首年，14 单选×3 + 5 非选择（15 10 分、16 12 分、17 12 分、18 12 分、19 12 分），满分 100。原卷附参考答案。',
  },
  2021: {
    raw: 'bj-2021.txt',
    urls: ['https://www.gaokzx.com/Fup/document/202109/09-05_204401-10105.pdf', 'http://www.zizzs.com/Fup/document/202205/05-25_173752-10109.pdf'],
    title: '2021年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 9, 16: 10, 17: 14, 18: 12, 19: 13 },
    note: '2021 北京卷，14 单选×3 + 5 非选择（15 9 分、16 10 分、17 14 分、18 12 分、19 13 分），满分 100。原卷附参考答案；原卷文本为 OCR 版，抽取时依据化学规律与参考答案校订。',
  },
  2022: {
    raw: 'bj-2022.txt',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20230516/1684226990_4611.pdf'],
    title: '2022年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 9, 16: 11, 17: 10, 18: 14, 19: 14 },
    note: '2022 北京卷，14 单选×3 + 5 非选择（15 9 分、16 11 分、17 10 分、18 14 分、19 14 分），满分 100。原卷附答案与解析。',
  },
  2023: {
    raw: 'bj-2023.txt',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20230704/1688434760_3455.pdf', 'https://m.51jiaoxi.com/doc-15069682.html'],
    title: '2023年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 10, 16: 9, 17: 12, 18: 13, 19: 14 },
    note: '2023 北京卷，14 单选×3 + 5 非选择（15 10 分、16 9 分、17 12 分、18 13 分、19 14 分），满分 100。原卷附答案与解析。',
  },
  2024: {
    raw: 'bj-2024.txt',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20240820/1724120076_7142.pdf', 'https://zy.21cnjy.com/20945191'],
    title: '2024年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 10, 16: 12, 17: 12, 18: 13, 19: 11 },
    note: '2024 北京卷，14 单选×3 + 5 非选择（共 58 分；官方未公布逐题分值，按 2025 年结构 10/12/12/13/11 计分），满分 100。原卷附答案与解析。',
  },
  2025: {
    raw: 'bj-2025.txt',
    urls: ['https://static-gkcx.gaokao.cn/upload/zhenti/20250617/1750158407_8674.pdf', 'https://img.gaokaozhitongche.com/resource/pdf/paper/202510/20251010020827_nC4DcR.pdf'],
    title: '2025年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 10, 16: 12, 17: 12, 18: 13, 19: 11 },
    note: '2025 北京卷，14 单选×3 + 5 非选择（15 10 分、16 12 分、17 12 分、18 13 分、19 11 分），满分 100 / 90 分钟。试卷文本与解析合并提取。',
  },
  2026: {
    raw: 'bj-2026.txt',
    urls: ['https://cdn.xschu.com/zixunzhan/17853758072962026%E5%8C%97%E4%BA%AC%E9%AB%98%E8%80%83%E7%9C%9F%E9%A2%98%E5%8C%96%E5%AD%A6%EF%BC%88%E6%9C%89%E7%AD%94%E6%A1%88%EF%BC%89.pdf'],
    title: '2026年北京市普通高中学业水平等级性考试 化学',
    scores: { 15: 10, 16: 12, 17: 12, 18: 13, 19: 11 },
    note: '2026 北京卷，14 单选×3 + 5 非选择（共 58 分；官方未公布逐题分值，按 2025 年结构 10/12/12/13/11 计分），满分 100。其中第18题分值由官方答案页确认。',
  },
};

const CHUNKS = [[1, 5], [6, 10], [11, 14], [15, 16], [17, 19]];

function systemPrompt(year, cfg, range) {
  const [from, to] = range;
  const scoreLines = [15, 16, 17, 18, 19].map((n) => `第${n}题 ${cfg.scores[n]} 分`).join('；');
  return `你是高考化学命题与教研专家（北京卷）。请从用户提供的「原卷文本」中提取北京高考化学真题第 ${from} 到第 ${to} 题，输出严格 JSON。

输出 JSON 结构：
{"questions":[{"no":1,"type":"choice","score":3,"difficulty":1,"kpIds":["kp-ionic-reaction"],"slot":"choice-basic","stem":"题干（Markdown+$LaTeX$）","options":["A选项内容","B选项内容","C选项内容","D选项内容"],"answer":"D","explanation":"解析（Markdown+$LaTeX$）","figureNote":"若原题配图/流程图/装置图，用文字说明图意、关键数据或结构；无则空字符串"}],"skipped":[题号]}

北京卷化学结构（${year} 年）：第1–14题 单选题（每题3分，共42分，4 个选项）；第15–19题 非选择题（${scoreLines}，合计 58 分）；满分 100 分，考试 90 分钟。

字段规则：
1. type：第1–14题用 "choice"（单选，4 个 options 不带 A. 前缀，answer 为 A–D 单个字母）；第15–19题用 "solution"（非选择，答案写各小问最终结论的简明汇总，保留化学用语与关键数值）。
2. difficulty 为 1–5 整数星级：1 概念直接；2 基础一步；3 中档综合；4 较难（多问综合/流程/实验）；5 压轴（第19题后段/信息迁移论证）。
3. kpIds 只能从下列编号中选 1–3 个主要知识点：${KP_LIST}。
4. slot 按题号固定映射（北京化学得分位）：第1–10题→choice-basic；第11–14题→choice-hard；第15题→nc-15；第16题→nc-16；第17题→nc-17；第18题→nc-18；第19题→nc-19。可用 slot：${SLOT_LIST}。
5. 化学式、离子符号、方程式、计算式一律用 $...$ LaTeX（如 $\\mathrm{Na_2O_2}$、$\\mathrm{2Na_2O_2+2H_2O=4NaOH+O_2\\uparrow}$、$K=\\frac{c^2(NO_2)}{c(N_2O_4)}$）；选项/题干中的数值与单位要完整。原卷文本里的图片、公式残缺或 OCR 错误，必须依据化学规律、答案与解析尽力严谨还原；确实无法确定选项内容或答案时，跳过该题并写入顶层 "skipped":[题号]，不得编造。
6. 答案必须与原卷参考答案一致；若原卷只给答案没有解析，请你写出与答案一致的清晰分步解析（非选择题写关键分析、化学方程式与计算过程，不能只写“略”）。原卷已有解析时可精炼整理，但保留关键步骤与最终结论。
7. 原题依赖图形（装置图、流程图、结构式、晶胞图、滴定曲线等）时，在 figureNote 中尽量完整描述图形（如“装置：A 为圆底烧瓶，接冷凝管，尾气通入 NaOH 溶液”或“流程：原料→焙烧→酸浸→调 pH→过滤→产品”），不要留空导致学生无法作答；能转成纯文字条件就写进题干。
8. 只输出第 ${from}–${to} 题，编号连续，不漏题不重题；只输出 JSON，不要任何解释文字或 Markdown 代码围栏。`;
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
const VALID_SLOT = new Set(kg.slots.map((s) => s.id));
const SLOT_OF = (no) => (no <= 10 ? 'choice-basic' : no <= 14 ? 'choice-hard' : `nc-${no}`);

function normalizeQuestion(q, cfg) {
  const out = { ...q };
  out.no = Number(q.no);
  const type = out.no <= 14 ? 'choice' : 'solution';
  out.type = type;
  out.score = type === 'choice' ? 3 : (cfg.scores[out.no] || 11);
  out.slot = SLOT_OF(out.no);
  out.difficulty = Math.min(5, Math.max(1, Math.round(Number(q.difficulty) || 3)));
  out.kpIds = (Array.isArray(q.kpIds) ? q.kpIds : []).filter((k) => VALID_KP.has(k)).slice(0, 3);
  if (!out.kpIds.length) out.kpIds = ['kp-exam-strategy'];
  if (type === 'choice') {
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

async function extractYear(year, cfg) {
  const rawText = fs.readFileSync(path.join(RAW, cfg.raw), 'utf8');
  const all = new Map();
  const skipped = [];
  const failures = [];
  for (const range of CHUNKS) {
    const cacheFile = path.join(TMP, `${year}-${range[0]}-${range[1]}.json`);
    let parsed;
    if (fs.existsSync(cacheFile)) {
      parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    } else {
      let lastErr;
      for (let attempt = 1; attempt <= 2; attempt++) {
        try {
          const content = await callDeepSeek([
            { role: 'system', content: systemPrompt(year, cfg, range) },
            { role: 'user', content: `年份：${year}\n试卷：${cfg.title}\n补充说明：${cfg.note}\n\n===== ${cfg.raw} =====\n${rawText}` },
          ]);
          parsed = parseJsonLoose(content);
          if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) throw new Error('questions 为空');
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          lastErr = null;
          break;
        } catch (e) {
          lastErr = e;
          console.error(`[${year} ${range}] 第 ${attempt} 次失败: ${e.message}`);
          await new Promise((r) => setTimeout(r, 4000));
        }
      }
      if (lastErr) { failures.push(`${range[0]}-${range[1]}: ${lastErr.message}`); continue; }
    }
    for (const q of parsed.questions || []) {
      const nq = normalizeQuestion(q, cfg);
      if (!nq.stem) continue;
      all.set(nq.no, nq);
    }
    if (Array.isArray(parsed.skipped)) skipped.push(...parsed.skipped);
  }
  const questions = [...all.values()].sort((a, b) => a.no - b.no);
  const out = {
    region: 'beijing', year, paper: cfg.title, sourceUrls: cfg.urls,
    collectedAt: new Date().toISOString().slice(0, 10),
    answerSource: 'source_provided',
    notes: cfg.note, skipped: [...new Set(skipped)],
    extraction: { failures, expected: 19, got: questions.length },
    questions,
  };
  fs.writeFileSync(path.join(CORPUS, `beijing-${year}.json`), JSON.stringify(out, null, 2));
  console.log(`[${year}] 完成：${questions.length}/19 题${skipped.length ? `，跳过 ${skipped.join(',')}` : ''}${failures.length ? `，失败块 ${failures.join('; ')}` : ''}`);
  return out;
}

const args = process.argv.slice(2);
const keys = args.length ? args : Object.keys(YEARS);
const queue = [...keys];
const workers = Array.from({ length: 3 }, async () => {
  while (queue.length) {
    const k = queue.shift();
    try { await extractYear(k, YEARS[k]); } catch (e) { console.error(`[${k}] 年度失败:`, e); }
  }
});
await Promise.all(workers);
console.log('北京卷抽取完成');
