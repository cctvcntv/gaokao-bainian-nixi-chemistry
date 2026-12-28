// 生成非北京地区的化学知识点考法覆盖 data/region-exam-seed.json（按 4 个地区 × 60 知识点分批调用 DeepSeek）
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'region-exam-seed.json');
const TMP = path.join(os.tmpdir(), 'gkchem-region-exam');
fs.mkdirSync(TMP, { recursive: true });
const API_KEY = process.env.DEEPSEEK_API_KEY || '';
if (!API_KEY) { console.error('缺少环境变量 DEEPSEEK_API_KEY'); process.exit(1); }
const BASE = process.env.DEEPSEEK_BASE_URL || 'https://api.deepseek.com';
const MODEL = process.env.DEEPSEEK_MODEL || 'deepseek-chat';
const kg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'knowledge-graph.json'), 'utf8'));
const REGIONS = ['guizhou', 'xkb1', 'tianjin', 'shanghai'];
const META = kg.regionMeta;

async function call(messages, maxTokens = 6000) {
  const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 240000);
  try {
    const r = await fetch(`${BASE}/chat/completions`, {
      method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${API_KEY}` },
      body: JSON.stringify({ model: MODEL, messages, temperature: 0.35, max_tokens: maxTokens, response_format: { type: 'json_object' } }), signal: ctrl.signal,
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

const existing = fs.existsSync(OUT) ? JSON.parse(fs.readFileSync(OUT, 'utf8')) : {};
for (const region of REGIONS) {
  const meta = META[region];
  const slots = kg[`${region === 'xkb1' ? 'xkb1' : region}Slots`] || [];
  existing[region] = existing[region] || {};
  const missing = kg.kps.filter((k) => !existing[region]?.[k.id]?.examNote);
  if (!missing.length) { console.log(`[${region}] 已完整`); continue; }
  for (let i = 0; i < missing.length; i += 20) {
    const batch = missing.slice(i, i + 20);
    const cacheFile = path.join(TMP, `${region}-${i}.json`);
    let parsed;
    if (fs.existsSync(cacheFile)) parsed = JSON.parse(fs.readFileSync(cacheFile, 'utf8'));
    else {
      const kpLines = batch.map((k) => `${k.id}｜${k.name}｜${k.grade}${k.term}｜${k.module}｜难度${k.difficulty}｜核心：${k.core}`).join('\n');
      const prompt = `你是${meta.full}化学教研专家。请为下列 20 个知识点分别写「${meta.label}怎么考」，输出严格 JSON，顶层为对象，键为 kpId，值为 {"examNote":"...","examLink":"..."}。

${meta.label}试卷结构：${meta.structure}；满分 100 分，考试 ${meta.minutes} 分钟。
该地区得分位：${slots.map((s) => `${s.id}(${s.name}，${s.short}，${s.score}分)`).join('；')}

写作要求：
1. examNote（40–80 字）：该知识点在${meta.label}中的常见考法、题号/题型位置、难度定位。不要编造具体年份与具体真题题干；可描述“常以单选/非选择（实验、流程、原理、有机）形式出现”。
2. examLink（55–100 字）：${meta.label}视角下的常见设问、拿分策略与易错点，具体可操作（定物质、写方程式、守恒关系、条件与单位、规范表述等）。
3. 必须化学正确，符合人教版（2019）与${meta.label}实际结构；不同知识点要有区分度，不要套话重复。
4. 只输出 JSON，不要代码围栏。

知识点列表（kpId｜名称｜年级学期｜模块｜难度｜核心方法）：
${kpLines}`;
      let lastErr;
      for (let attempt = 1; attempt <= 3; attempt++) {
        try {
          const content = await call([
            { role: 'system', content: '你是严谨的高考化学教研专家，只输出严格 JSON。' },
            { role: 'user', content: prompt },
          ]);
          parsed = parseJsonLoose(content);
          if (!batch.every((k) => parsed[k.id]?.examNote)) throw new Error('部分 kpId 缺失');
          fs.writeFileSync(cacheFile, JSON.stringify(parsed));
          lastErr = null; break;
        } catch (e) { lastErr = e; console.error(`[${region} ${i}] attempt ${attempt} failed: ${e.message}`); await new Promise((r) => setTimeout(r, 2500)); }
      }
      if (lastErr) { console.error(`[${region} ${i}] 跳过：${lastErr.message}`); continue; }
    }
    for (const k of batch) {
      const v = parsed[k.id];
      if (v?.examNote) existing[region][k.id] = { examNote: String(v.examNote).trim(), examLink: String(v.examLink || v.examNote).trim(), generatedBy: MODEL };
    }
    fs.writeFileSync(OUT, JSON.stringify(existing, null, 2));
    console.log(`[${region}] ${Math.min(i + 20, missing.length)}/${missing.length}`);
  }
  console.log(`[${region}] 完成 ${Object.keys(existing[region]).length}/60`);
}
console.log('region-exam-seed 生成完成');
