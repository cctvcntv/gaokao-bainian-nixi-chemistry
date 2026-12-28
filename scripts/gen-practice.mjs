// 为每个化学知识点生成 6 道章节配套练习（AI 命制，明确标注来源），输出 data/practice-seed.json
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'practice-seed.json');
const TMP = path.join(os.tmpdir(), 'gkchem-practice');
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
const SLOT_IDS = kg.slots.map((s) => s.id);
const SLOT_NAME = new Map(kg.slots.map((s) => [s.id, `${s.id}(${s.name})`]));

function promptFor(kp) {
  const slots = (kp.slots && kp.slots.length ? kp.slots : ['choice-basic']).join(' / ');
  return `你是北京高考化学命题专家。请围绕知识点「${kp.name}」（${kp.grade}${kp.term}，${kp.module}，教材 ${kp.textbook}，基准难度 ${kp.difficulty}/5 星）命制 6 道配套练习题，专门用于该知识点的针对性训练。

北京卷背景：第一部分 14 道单选×3 分（4 选 1，共 42 分）；第二部分 5 道非选择题共 58 分（15 结构 10 分、16 原理 12 分、17 有机 12 分、18 流程 13 分、19 实验探究 11 分），非选择题按小问作答、化学方程式/离子方程式必须配平并注明条件与沉淀气体符号、计算带单位。本知识点常落在得分位：${slots}。可用 slot：${SLOT_IDS.map((s) => SLOT_NAME.get(s)).join(' / ')}。
核心方法：${kp.core}
北京卷考法：${kp.examNote}

只输出严格 JSON（不要代码围栏）：
{"kpId":"${kp.id}","questions":[
 {"type":"choice","difficulty":2,"slot":"${(kp.slots && kp.slots[0]) || 'choice-basic'}","stem":"...","options":["...","...","...","..."],"answer":"B","explanation":"...","figureNote":""},
 {"type":"fill","difficulty":2,"slot":"${(kp.slots && kp.slots[0]) || 'choice-basic'}","stem":"...","answer":"...","explanation":"..."},
 {"type":"solution","difficulty":3,"slot":"${(kp.slots && kp.slots[0]) || 'choice-basic'}","stem":"(1)... (2)...","answer":"(1)...；(2)...","explanation":"...","figureNote":""}
]}

命题要求：
1. 6 题中：4 道 choice、1 道 fill、1 道 solution；slot 从可用得分位中按内容选（本知识点常落得分位优先）。
2. 难度分布与知识点基准匹配：2 道基础、3 道中档、1 道进阶（最高 5 星）；difficulty 为 1–5 整数。
3. 题目必须化学正确、条件充分、数据自洽、答案唯一（或明确说明并给出一个正确示例）、无超纲；选择题 4 个选项要有合理干扰项且只有一个正确；解析要写关键方程式（配平、条件、沉淀气体符号）与计算过程，不能只写“略”。
4. 题目风格贴近北京卷：重情境（生活、科研、工业、实验）、重图像与信息迁移，避免偏怪难和机械重复；同一知识点 6 道题考法要有变化（概念辨析、方程式书写、计算、图像、逆向、实验/情境）。
5. 所有化学式、离子符号、方程式、计算式用 $...$ LaTeX；计算带单位；不依赖图片（需图形/装置时用文字写清条件或写进 figureNote，不能缺条件）。
6. 输出前请自行逐题验算：方程式是否配平、条件与状态是否正确、计算结果与单位是否一致；解析精炼（每题 ≤140 字），总输出控制在 6500 字以内，避免被截断。`;
}

async function callDeepSeek(messages, maxTokens = 8000) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 240000);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.5, max_tokens: maxTokens, response_format: { type: 'json_object' } }),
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
  if (!Array.isArray(obj.questions) || obj.questions.length < 6) { errs.push('题量不足6'); return errs; }
  obj.questions.forEach((q, i) => {
    if (!q.stem || !q.answer || !q.explanation) errs.push(`第${i + 1}题字段缺失`);
    if (!['choice', 'fill', 'solution'].includes(q.type)) errs.push(`第${i + 1}题 type 非法`);
    if (q.type === 'choice') {
      if (!Array.isArray(q.options) || q.options.length !== 4) errs.push(`第${i + 1}题选项不为4`);
      if (!/^[A-D]$/.test(String(q.answer).trim().toUpperCase())) errs.push(`第${i + 1}题 choice 答案非 A-D`);
    }
    if (!(Number(q.difficulty) >= 1 && Number(q.difficulty) <= 5)) errs.push(`第${i + 1}题 difficulty 非法`);
    if (!SLOT_IDS.includes(q.slot)) errs.push(`第${i + 1}题 slot 非法`);
  });
  return errs;
}

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
const todo = kg.kps.map((k) => k.id).filter((id) => !existing[id] || validate(existing[id]).length);
console.log(`待生成练习：${todo.length} / ${kg.kps.length}`);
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
          { role: 'system', content: '你是严谨的北京高考化学命题专家，只输出严格 JSON。' },
          { role: 'user', content: promptFor(kp) },
        ]);
        fs.writeFileSync(`${cacheFile}.raw`, content);
        obj = parseJsonLoose(content);
      }
      const errs = validate(obj);
      if (errs.length) throw new Error('校验失败：' + errs.join('; '));
      fs.writeFileSync(cacheFile, JSON.stringify(obj));
      existing[id] = { kpId: id, questions: obj.questions.slice(0, 6).map((q) => ({ ...q, kpIds: [id], answer: String(q.answer).trim(), options: q.type === 'choice' ? q.options.map((o) => String(o).replace(/^\s*[（(]?[A-D][）)]?[\.、．:：]?\s*/, '').trim()) : undefined })) };
      done++;
      save();
      console.log(`[practice ${done}/${todo.length}] ${id} ${kp.name} ✓ (${obj.questions.length} 题)`);
    } catch (e) {
      console.error(`[practice] ${id} 失败: ${e.message}`);
    }
  }
}));
console.log(`练习生成完成：${Object.keys(existing).length}/${kg.kps.length}`);
