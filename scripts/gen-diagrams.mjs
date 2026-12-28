// 为 60 个化学知识点生成 SVG 示意图 → data/diagrams/{kpId}.svg + manifest.json
// 所有图形由脚本按坐标/函数绘制，不使用外部图片；图形仅作直观示意，精确关系以讲义与公式为准。
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT = path.join(ROOT, 'data', 'diagrams');
fs.mkdirSync(OUT, { recursive: true });

const W = 720, H = 400;
const P = {
  ink: '#24332B', sub: '#5F7067', line: '#DAD3C1', grid: '#EBE6D9', paper: '#FFFDF8', white: '#FFFFFF',
  blue: '#3F7FB5', blueD: '#2B5C86', blueL: '#E4EFF9', coral: '#E0705A', coralL: '#FBE7E1',
  amber: '#D4932A', amberD: '#9A6A18', amberL: '#FBF0D7', green: '#3E9B6D', greenD: '#2A4B40', greenL: '#DFF1E8',
  violet: '#7462D0', violetD: '#5444A6', violetL: '#ECE8FB', pink: '#F3C7CF', gray: '#8A978F', teal: '#2F8F8A', tealL: '#DDF3F1',
};
const FONT = `'PingFang SC','Microsoft YaHei','Noto Sans SC',sans-serif`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const tw = (s, size = 15) => { let w = 0; for (const ch of String(s)) w += /[\u2E80-\uFFFD]/.test(ch) ? size : size * 0.56; return w; };
function t(x, y, s, o = {}) {
  const { size = 15, fill = P.ink, anchor = 'start', weight = 500, opacity = 1, italic = false } = o;
  return `<text x="${x}" y="${y}" font-family="${FONT}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" opacity="${opacity}"${italic ? ' font-style="italic"' : ''}>${esc(s)}</text>`;
}
function r(x, y, w, h, o = {}) {
  const { fill = P.white, rx = 14, stroke = '', sw = 1.6, dash = '', opacity = 1 } = o;
  return `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${opacity}"/>`;
}
function c(cx, cy, rr, o = {}) {
  const { fill = 'none', stroke = '', sw = 2, dash = '', opacity = 1 } = o;
  return `<circle cx="${cx}" cy="${cy}" r="${rr}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${opacity}"/>`;
}
function arrowHead(x1, y1, x2, y2, color, size = 9) {
  const a = Math.atan2(y2 - y1, x2 - x1);
  const p = (ang) => `${(x2 - size * Math.cos(a + ang)).toFixed(1)},${(y2 - size * Math.sin(a + ang)).toFixed(1)}`;
  return `<polygon points="${x2.toFixed(1)},${y2.toFixed(1)} ${p(0.42)} ${p(-0.42)}" fill="${color}"/>`;
}
function ln(x1, y1, x2, y2, o = {}) {
  const { stroke = P.ink, sw = 2.2, dash = '', head = false, opacity = 1, headSize = 9 } = o;
  let out = `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round"${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${opacity}"/>`;
  if (head) out += arrowHead(x1, y1, x2, y2, stroke, headSize);
  return out;
}
const arrow = (x1, y1, x2, y2, o = {}) => ln(x1, y1, x2, y2, { ...o, head: true });
function poly(points, o = {}) {
  const { fill = 'none', stroke = '', sw = 2, dash = '', opacity = 1 } = o;
  return `<polygon points="${points.map((p) => p.join(',')).join(' ')}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"` : ''}${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${opacity}"/>`;
}
function pathEl(d, o = {}) {
  const { fill = 'none', stroke = P.ink, sw = 2.4, dash = '', opacity = 1 } = o;
  return `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"${dash ? ` stroke-dasharray="${dash}"` : ''} opacity="${opacity}"/>`;
}
const dot = (x, y, rr = 5, fill = P.coral, stroke = '#fff', sw = 2) => `<circle cx="${x}" cy="${y}" r="${rr}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;
function pill(x, y, text, o = {}) {
  const { bg = P.blue, fg = '#fff', size = 13, pad = 11, h = 28, weight = 650, border = '', opacity = 1 } = o;
  const w = Math.round(tw(text, size) + pad * 2);
  const svg = `<g opacity="${opacity}">${r(x, y, w, h, { fill: bg, rx: h / 2, stroke: border, sw: 1.5 })}${t(x + w / 2, y + h / 2 + size * 0.36, text, { size, fill: fg, anchor: 'middle', weight })}</g>`;
  return { w, svg, toString: () => svg };
}
const pillC = (cx, y, text, o = {}) => { const w = Math.round(tw(text, o.size || 13) + (o.pad ?? 11) * 2); return pill(cx - w / 2, y, text, o).svg; };
function wrap(title, inner, accent) {
  const pw = Math.min(660, Math.round(tw(title, 16) + 32));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(title)} 示意图">
<defs>
  <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFDF8"/><stop offset="1" stop-color="#F1F7F3"/></linearGradient>
</defs>
<rect width="${W}" height="${H}" rx="24" fill="url(#bg)"/>
<circle cx="668" cy="18" r="92" fill="${P.greenL}" opacity=".65"/>
<circle cx="26" cy="398" r="78" fill="${P.blueL}" opacity=".7"/>
<rect x="0.75" y="0.75" width="${W - 1.5}" height="${H - 1.5}" rx="23.25" fill="none" stroke="${P.line}" stroke-width="1.5"/>
<rect x="26" y="18" width="${pw}" height="34" rx="17" fill="${accent}"/>
${t(42, 40.5, title, { size: 16, fill: '#fff', weight: 700 })}
${t(694, 40, '化学图解', { size: 12, fill: P.sub, anchor: 'end', opacity: 0.65 })}
${inner}
</svg>`;
}

// ---------- 通用化学图元 ----------
const frame = (x, y, w, h) => r(x, y, w, h, { fill: '#FFFFFF', rx: 18, stroke: P.line, sw: 1.5 });
function box(x, y, w, h, label, o = {}) {
  const { fill = P.blueL, stroke = P.blue, size = 13, fg = P.ink, rx = 10, weight = 650, sw = 1.6 } = o;
  let s = r(x, y, w, h, { fill, stroke, sw, rx });
  if (label) {
    const lines = String(label).split('\n');
    lines.forEach((line, i) => {
      s += t(x + w / 2, y + h / 2 + size * 0.36 + (i - (lines.length - 1) / 2) * (size + 4), line, { size, fill: fg, anchor: 'middle', weight });
    });
  }
  return s;
}
function flow(x, y, items, o = {}) {
  const { w = 108, h = 34, gap = 24, fill = P.blueL, stroke = P.blue, size = 12.5, fg = P.ink } = o;
  let s = ''; let cx = x;
  items.forEach((it, i) => {
    const item = typeof it === 'string' ? { label: it } : it;
    const ww = item.w || w;
    s += box(cx, y, ww, h, item.label, { fill: item.fill || fill, stroke: item.stroke || stroke, size: item.size || size, fg: item.fg || fg });
    if (i < items.length - 1) s += arrow(cx + ww + 2, y + h / 2, cx + ww + gap - 4, y + h / 2, { stroke: P.sub, sw: 1.8, headSize: 7 });
    cx += ww + gap;
  });
  return s;
}
function beaker(x, y, w, h, liquid = P.blueL, label = '', ratio = 0.6) {
  let s = r(x, y, w, h, { fill: '#FFFFFF', stroke: P.sub, sw: 2, rx: 10 });
  const lh = h * ratio;
  s += r(x + 3, y + h - lh - 3, w - 6, lh, { fill: liquid, rx: 8 });
  if (label) s += t(x + w / 2, y + h + 19, label, { size: 12, fill: P.ink, anchor: 'middle', weight: 600 });
  return s;
}
function flask(x, y, w, h, liquid = P.greenL, label = '') {
  const neck = w * 0.16;
  const d = `M${x + w / 2 - neck},${y} L${x + w / 2 - neck},${y + h * 0.36} L${x},${y + h} L${x + w},${y + h} L${x + w / 2 + neck},${y + h * 0.36} L${x + w / 2 + neck},${y}`;
  let s = pathEl(d, { stroke: P.sub, sw: 2, fill: '#FFFFFF' });
  s += poly([[x + w * 0.12, y + h - 3], [x + w * 0.88, y + h - 3], [x + w * 0.64, y + h * 0.55], [x + w * 0.36, y + h * 0.55]], { fill: liquid });
  if (label) s += t(x + w / 2, y + h + 19, label, { size: 12, fill: P.ink, anchor: 'middle', weight: 600 });
  return s;
}
function tube(x, y, w, h, liquid = P.blueL) {
  let s = pathEl(`M${x},${y} L${x},${y + h - 14} Q${x},${y + h} ${x + 14},${y + h} L${x + w - 14},${y + h} Q${x + w},${y + h} ${x + w},${y + h - 14} L${x + w},${y}`, { stroke: P.sub, sw: 2, fill: '#FFFFFF' });
  s += r(x + 3, y + h * 0.46, w - 6, h * 0.54 - 4, { fill: liquid, rx: 9 });
  return s;
}
function axes(x, y, w, h, o = {}) {
  const { xl = '', yl = '', marks = [], width = w, height = h } = o;
  let s = arrow(x, y + height, x + width + 6, y + height, { stroke: P.sub, sw: 1.7, headSize: 7 });
  s += arrow(x, y + height, x, y - 8, { stroke: P.sub, sw: 1.7, headSize: 7 });
  if (xl) s += t(x + width + 12, y + height + 5, xl, { size: 12.5, fill: P.sub });
  if (yl) s += t(x - 4, y - 14, yl, { size: 12.5, fill: P.sub });
  for (const m of marks) s += t(m.x, y + height + 17, m.l, { size: 11.5, fill: P.sub, anchor: 'middle' });
  return s;
}
function curve(x, y, w, h, fn, o = {}) {
  const { color = P.blue, sw = 2.6, dash = '' } = o;
  let d = ''; let pen = false;
  for (let i = 0; i <= 80; i++) {
    const px = x + (w * i) / 80; const py = fn(i / 80);
    if (!isFinite(py)) { pen = false; continue; }
    d += (pen ? ' L' : ' M') + px.toFixed(1) + ',' + py.toFixed(1); pen = true;
  }
  return pathEl(d, { stroke: color, sw, dash });
}
function energyDiag(x, y, w, h, o = {}) {
  const { dH = -30, ea = 60, label = '', c1 = P.blue, c2 = P.coral } = o;
  const baseH = 200; const startY = y + baseH - 40; const endY = startY - dH; const topY = Math.min(startY, endY) - ea;
  let s = axes(x, y, w, h, { xl: '反应过程', yl: '能量', width: w, height: h });
  s += ln(x + 10, startY, x + w * 0.36, startY, { stroke: c1, sw: 3 });
  s += ln(x + w * 0.64, endY, x + w - 8, endY, { stroke: c2, sw: 3 });
  s += pathEl(`M${x + w * 0.36},${startY} Q${x + w * 0.46},${topY} ${x + w * 0.5},${topY} Q${x + w * 0.54},${topY + 8} ${x + w * 0.64},${endY}`, { stroke: P.ink, sw: 2.2 });
  s += ln(x + w * 0.36, startY, x + w * 0.36 + 46, startY, { stroke: P.sub, sw: 1.2, dash: '4 4' });
  s += ln(x + w * 0.64, endY, x + w * 0.64 + 46, endY, { stroke: P.sub, sw: 1.2, dash: '4 4' });
  s += arrow(x + w * 0.36 + 30, startY + 2, x + w * 0.36 + 30, endY - 2, { stroke: P.amberD, sw: 1.6, headSize: 6 });
  s += t(x + w * 0.4 + 38, endY + (startY - endY) / 2 + 4, 'ΔH', { size: 12, fill: P.amberD, weight: 700 });
  s += t(x + w * 0.5, topY - 8, '活化能 Ea', { size: 12, fill: P.sub, anchor: 'middle' });
  if (label) s += t(x + w / 2, y + h - 6, label, { size: 12, fill: P.ink, anchor: 'middle' });
  return s;
}
function atomShell(cx, cy, shells, label = '') {
  let s = c(cx, cy, 15, { fill: P.coral, stroke: P.coral });
  s += t(cx, cy + 4, '+', { size: 12, fill: '#fff', anchor: 'middle', weight: 700 });
  shells.forEach((n, i) => {
    const rr = 30 + i * 20;
    s += c(cx, cy, rr, { stroke: P.blue, sw: 1.4, dash: '3 3' });
    for (let k = 0; k < n; k++) {
      const a = (Math.PI * 2 * k) / n;
      s += dot(cx + rr * Math.cos(a), cy + rr * Math.sin(a), 3.2, P.blue, '#fff', 1);
    }
  });
  if (label) s += t(cx, cy + 30 + shells.length * 20 + 16, label, { size: 12.5, fill: P.ink, anchor: 'middle', weight: 600 });
  return s;
}
const DEFS = new Map();
function put(id, accent, caption, inner) { DEFS.set(id, { accent, caption, svg: wrap(caption.title, inner, accent) }); }

// ======================= 高一（18） =======================
put('kp-matter-classify', P.green, { title: '物质的分类与分散系', caption: '分类看组成与性质；分散系按分散质粒径分：溶液<1 nm、胶体1–100 nm、浊液>100 nm，胶体有丁达尔效应' },
  frame(36, 78, 648, 286)
  + box(60, 96, 130, 34, '物质', { fill: P.greenL, stroke: P.green })
  + arrow(192, 113, 232, 113, { stroke: P.sub, sw: 1.8, headSize: 7 }) + arrow(128, 132, 128, 156, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + box(236, 94, 120, 32, '纯净物', { fill: P.blueL, stroke: P.blue, size: 12.5 })
  + box(68, 158, 120, 32, '混合物', { fill: P.amberL, stroke: P.amber, size: 12.5 })
  + box(380, 92, 110, 32, '单质', { fill: P.blueL, stroke: P.blue, size: 12.5 }) + box(380, 138, 110, 32, '化合物', { fill: P.blueL, stroke: P.blue, size: 12.5 })
  + arrow(358, 110, 378, 108, { stroke: P.sub, sw: 1.6, headSize: 6 }) + arrow(358, 122, 378, 152, { stroke: P.sub, sw: 1.6, headSize: 6 })
  + box(520, 92, 132, 32, '酸、碱、盐、氧化物', { fill: P.greenL, stroke: P.green, size: 11.5 })
  + arrow(492, 110, 518, 108, { stroke: P.sub, sw: 1.6, headSize: 6 })
  + ln(80, 268, 620, 268, { stroke: P.sub, sw: 2 })
  + t(88, 252, '溶液', { size: 12, fill: P.blue, weight: 700 }) + t(330, 252, '胶体', { size: 12, fill: P.green, weight: 700 }) + t(556, 252, '浊液', { size: 12, fill: P.coral, weight: 700 })
  + ln(230, 258, 230, 278, { stroke: P.sub, sw: 1.5 }) + ln(480, 258, 480, 278, { stroke: P.sub, sw: 1.5 })
  + t(155, 290, '< 1 nm', { size: 11.5, fill: P.sub, anchor: 'middle' }) + t(355, 290, '1–100 nm', { size: 11.5, fill: P.sub, anchor: 'middle' }) + t(560, 290, '> 100 nm', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + beaker(90, 296, 84, 44, P.blueL, '') + beaker(310, 296, 84, 44, P.greenL, '') + beaker(540, 296, 84, 44, P.coralL, '')
  + arrow(180, 300, 200, 345, { stroke: P.amber, sw: 2.2, headSize: 8 })
  + t(206, 348, '光通过胶体出现光路（丁达尔效应）', { size: 11.5, fill: P.amberD })
);

put('kp-ionic-reaction', P.blue, { title: '离子反应与离子方程式', caption: '写→拆→删→查：难溶、弱电解质、气体、氧化物不拆；少量/过量按“少者定 1”配系数' },
  frame(36, 78, 648, 286)
  + flow(58, 100, [{ label: '写化学方程式', w: 112 }, { label: '拆可溶强电解质', w: 126, fill: P.blueL }, { label: '删旁观离子', w: 110 }, { label: '查电荷与原子', w: 120, fill: P.greenL, stroke: P.green }], { gap: 20, size: 11.5 })
  + r(60, 164, 292, 130, { fill: P.greenL, rx: 14 }) + t(76, 190, '能拆（写成离子）', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(76, 218, '强酸、强碱、可溶盐', { size: 12, fill: P.ink }) + t(76, 242, '例：HCl、NaOH、NaCl、CuSO4', { size: 11.5, fill: P.sub }) + t(76, 270, '写成：H⁺ + Cl⁻、Na⁺ + OH⁻', { size: 11.5, fill: P.blueD })
  + r(374, 164, 290, 130, { fill: P.coralL, rx: 14 }) + t(390, 190, '不能拆（保留化学式）', { size: 12.5, fill: P.coral, weight: 700 })
  + t(390, 218, '沉淀、气体、弱酸弱碱、水、氧化物', { size: 12, fill: P.ink }) + t(390, 242, '例：BaSO4↓、CO2↑、H2O、CH3COOH', { size: 11.5, fill: P.sub }) + t(390, 270, '检查：两边电荷总数相等', { size: 11.5, fill: P.blueD })
  + t(360, 332, '示例：Ba²⁺ + SO4²⁻ = BaSO4↓　　H⁺ + OH⁻ = H2O　　CO3²⁻ + 2H⁺ = CO2↑ + H2O', { size: 12, fill: P.ink, anchor: 'middle', weight: 600 })
);

put('kp-redox-basic', P.coral, { title: '氧化还原反应与电子转移', caption: '化合价升高→失电子→被氧化→作还原剂；化合价降低→得电子→被还原→作氧化剂；得失电子总数守恒' },
  frame(36, 78, 648, 286)
  + r(96, 140, 528, 58, { fill: P.blueL, rx: 14 }) + t(360, 177, 'Zn + 2HCl = ZnCl₂ + H₂↑', { size: 22, fill: P.ink, anchor: 'middle', weight: 700 })
  + pathEl('M154,140 C154,106 300,106 300,140', { stroke: P.coral, sw: 2 }) + arrow(300, 140, 300, 144, { stroke: P.coral, sw: 2, headSize: 7 })
  + t(228, 100, '失 2e⁻，化合价升高（0→+2）', { size: 12, fill: P.coral, anchor: 'middle', weight: 600 })
  + pathEl('M446,198 C446,232 580,232 580,198', { stroke: P.green, sw: 2 }) + arrow(580, 198, 580, 194, { stroke: P.green, sw: 2, headSize: 7 })
  + t(512, 246, '得 2e⁻，化合价降低（+1→0）', { size: 12, fill: P.greenD, anchor: 'middle', weight: 600 })
  + box(92, 254, 250, 78, '还原剂 Zn：升失氧\nZn − 2e⁻ = Zn²⁺', { fill: P.coralL, stroke: P.coral, size: 12.5 })
  + box(378, 254, 250, 78, '氧化剂 HCl：降得还\n2H⁺ + 2e⁻ = H₂↑', { fill: P.greenL, stroke: P.green, size: 12.5 })
  + t(360, 354, '口诀：升失氧（还原剂）、降得还（氧化剂）；配平先定升降，再用电子守恒配系数', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-sodium', P.amber, { title: '钠及其化合物', caption: 'Na 与 O2 常温生成 Na2O、加热生成 Na2O2；Na2O2 与 H2O/CO2 放出 O2；Na2CO3 稳定、NaHCO3 受热分解' },
  frame(36, 78, 648, 286)
  + box(58, 98, 128, 38, 'Na', { fill: P.amberL, stroke: P.amber, size: 14 })
  + arrow(188, 117, 228, 117, { stroke: P.sub, sw: 1.7, headSize: 7 }) + t(208, 108, 'O2', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + box(230, 98, 180, 38, 'Na2O / Na2O2', { fill: P.amberL, stroke: P.amber, size: 13 })
  + arrow(412, 117, 452, 117, { stroke: P.sub, sw: 1.7, headSize: 7 }) + t(432, 108, 'H2O/O2', { size: 11, fill: P.sub, anchor: 'middle' })
  + box(454, 98, 194, 38, 'NaOH', { fill: P.amberL, stroke: P.amber, size: 13 })
  + box(230, 158, 180, 38, 'Na2CO3', { fill: P.blueL, stroke: P.blue, size: 13 })
  + box(454, 158, 194, 38, 'NaHCO3', { fill: P.blueL, stroke: P.blue, size: 13 })
  + arrow(466, 178, 452, 178, { stroke: P.sub, sw: 1.6, headSize: 6 }) + t(460, 210, '加酸 / 加热', { size: 11, fill: P.sub, anchor: 'middle' })
  + beaker(72, 232, 120, 70, P.amberL, 'Na2O2 与水：放 O2') + tube(250, 234, 50, 74, P.blueL) + tube(314, 234, 50, 74, P.blueL)
  + t(250, 332, 'Na2CO3 溶液', { size: 11.5, fill: P.ink, anchor: 'middle' }) + t(338, 332, 'NaHCO3 溶液', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + r(410, 224, 246, 106, { fill: P.greenL, rx: 14 }) + t(424, 250, '对比要点', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(424, 276, '溶解度：Na2CO3 > NaHCO3', { size: 11.5, fill: P.ink }) + t(424, 298, '热稳定性：Na2CO3 > NaHCO3', { size: 11.5, fill: P.ink }) + t(424, 320, '与酸反应快慢：NaHCO3 更快', { size: 11.5, fill: P.ink })
  + t(360, 354, '2Na2O2 + 2H2O = 4NaOH + O2↑　　2Na2O2 + 2CO2 = 2Na2CO3 + O2', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-chlorine', P.green, { title: '氯及其化合物：Cl2 制备与净化', caption: '发生（MnO2+浓盐酸加热）→饱和食盐水除 HCl→浓硫酸干燥→向上排空气收集→NaOH 吸收尾气（防倒吸）' },
  frame(36, 78, 648, 286)
  + flask(74, 148, 112, 92, P.greenL, '发生：MnO2 + 浓盐酸')
  + arrow(190, 190, 236, 190, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + beaker(238, 218, 84, 70, P.blueL, '饱和食盐水') + pathEl('M240,196 Q280,266 322,196', { stroke: P.green, sw: 1.8 }) + t(280, 182, '除 HCl', { size: 11, fill: P.blueD, anchor: 'middle' })
  + arrow(326, 190, 366, 190, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + beaker(368, 218, 74, 70, P.amberL, '浓硫酸') + t(405, 182, '干燥', { size: 11, fill: P.amberD, anchor: 'middle' })
  + arrow(446, 190, 486, 190, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + r(488, 128, 78, 120, { fill: P.greenL, stroke: P.green, rx: 8 }) + t(527, 196, 'Cl2', { size: 14, fill: P.greenD, anchor: 'middle', weight: 700 }) + t(527, 270, '向上排空气', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + arrow(568, 190, 600, 190, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + beaker(602, 218, 66, 70, P.coralL, 'NaOH 溶液') + t(635, 182, '尾气处理', { size: 10.5, fill: P.coral, anchor: 'middle' })
  + t(360, 346, 'Cl2 + 2NaOH = NaCl + NaClO + H2O　　Cl2 + H2O ⇌ HCl + HClO（HClO 漂白）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-mole-concept', P.violet, { title: '物质的量：化学计算的“中央车站”', caption: '所有换算先化到 n（mol）：n = m/M = N/NA = V/Vm = c·V；NA 判断题查状态、条件、可逆与电子转移' },
  frame(36, 78, 648, 286)
  + c(360, 206, 66, { fill: P.violetL, stroke: P.violet, sw: 2.4 }) + t(360, 200, 'n', { size: 30, fill: P.violetD, anchor: 'middle', weight: 700 }) + t(360, 224, '物质的量 / mol', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + box(64, 94, 140, 42, '质量 m / g', { fill: P.blueL, stroke: P.blue, size: 12.5 }) + arrow(204, 115, 300, 176, { stroke: P.sub, sw: 1.6, headSize: 6 }) + t(234, 126, '÷ M', { size: 12, fill: P.blueD, weight: 700 })
  + box(514, 94, 140, 42, '微粒数 N', { fill: P.greenL, stroke: P.green, size: 12.5 }) + arrow(514, 115, 424, 178, { stroke: P.sub, sw: 1.6, headSize: 6 }) + t(486, 126, '÷ NA', { size: 12, fill: P.greenD, weight: 700 })
  + box(64, 282, 140, 42, '气体体积 V（标况）', { fill: P.amberL, stroke: P.amber, size: 11.5 }) + arrow(204, 300, 300, 238, { stroke: P.sub, sw: 1.6, headSize: 6 }) + t(232, 292, '÷ 22.4', { size: 12, fill: P.amberD, weight: 700 })
  + box(514, 282, 140, 42, '浓度 c / (mol·L⁻¹)', { fill: P.coralL, stroke: P.coral, size: 11.5 }) + arrow(514, 300, 424, 238, { stroke: P.sub, sw: 1.6, headSize: 6 }) + t(486, 292, '÷ V(aq)', { size: 12, fill: P.coral, weight: 700 })
  + t(360, 352, 'NA 判断四看：①状态与条件（标况才可用 22.4）②是否电离/水解 ③是否可逆 ④电子转移与微粒种类', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-gas-mole', P.blue, { title: '气体摩尔体积与阿伏加德罗定律', caption: '标况（0 ℃、101 kPa）Vm ≈ 22.4 L/mol，只适用于气体；同温同压 V∝n、ρ∝M' },
  frame(36, 78, 648, 286)
  + r(60, 98, 260, 148, { fill: P.blueL, rx: 14 }) + t(190, 128, '标准状况', { size: 15, fill: P.blueD, anchor: 'middle', weight: 700 })
  + r(118, 146, 144, 70, { fill: '#fff', stroke: P.blue, rx: 10 }) + t(190, 187, '22.4 L / mol', { size: 17, fill: P.blueD, anchor: 'middle', weight: 700 })
  + t(190, 236, '0 ℃、101 kPa；气体才适用', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + r(356, 98, 300, 148, { fill: P.greenL, rx: 14 }) + t(506, 128, '阿伏加德罗定律推论', { size: 14, fill: P.greenD, anchor: 'middle', weight: 700 })
  + t(376, 160, '同 T、同 p：V1 / V2 = n1 / n2', { size: 13, fill: P.ink }) + t(376, 188, '同 T、同 p：ρ1 / ρ2 = M1 / M2', { size: 13, fill: P.ink }) + t(376, 216, '同 T、同 V：p1 / p2 = n1 / n2', { size: 13, fill: P.ink })
  + r(60, 264, 596, 74, { fill: P.amberL, rx: 14 }) + t(76, 292, '易错：标况下 H2O、SO3、CCl4、乙醇不是气体，不能用 22.4 L/mol；', { size: 12, fill: P.ink }) + t(76, 318, 'NO2 与 N2O4 存在 2NO2 ⇌ N2O4，混合物中原子数看原子守恒，不能直接按分子数算。', { size: 12, fill: P.ink })
);

put('kp-solution-concentration', P.teal, { title: '一定物质的量浓度溶液的配制', caption: '步骤：计算→称量/量取→溶解→冷却→转移→洗涤→定容→摇匀；误差用 c = n/V 逐个判断' },
  frame(36, 78, 648, 286)
  + flow(52, 98, [{ label: '计算', w: 62 }, { label: '称量', w: 62 }, { label: '溶解', w: 62 }, { label: '冷却', w: 62 }, { label: '转移', w: 62 }, { label: '洗涤', w: 62 }, { label: '定容', w: 62 }, { label: '摇匀', w: 62 }], { gap: 14, size: 11.5, h: 32 })
  + beaker(78, 190, 90, 60, P.tealL, '烧杯中溶解')
  + arrow(174, 212, 206, 184, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + pathEl('M236,156 L236,260 Q236,276 252,276 L286,276 Q302,276 302,260 L302,156', { stroke: P.sub, sw: 2.2, fill: '#fff' }) + pathEl('M247,156 L247,180 L291,180 L291,156', { stroke: P.sub, sw: 1.8, fill: '#fff' })
  + ln(292, 180, 318, 162, { stroke: P.sub, sw: 2 }) + t(322, 160, '刻度线', { size: 11, fill: P.sub })
  + r(240, 222, 58, 48, { fill: P.tealL, rx: 8 })
  + t(269, 302, '容量瓶（检漏、规格）', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + r(376, 160, 280, 162, { fill: P.amberL, rx: 14 }) + t(392, 186, '误差分析（c = n/V）', { size: 12.5, fill: P.amberD, weight: 700 })
  + t(392, 214, '俯视定容：V 偏小 → c 偏高', { size: 12, fill: P.ink }) + t(392, 240, '仰视定容：V 偏大 → c 偏低', { size: 12, fill: P.ink }) + t(392, 266, '未洗涤烧杯：n 偏小 → c 偏低', { size: 12, fill: P.ink }) + t(392, 292, '容量瓶中有水：无影响（不影响 n、V）', { size: 12, fill: P.ink })
  + t(360, 350, '玻璃棒引流、胶头滴管定容（凹液面与刻度线相切）；容量瓶不能用于溶解、稀释或长期贮存', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-iron', P.coral, { title: '铁三角：Fe、Fe²⁺、Fe³⁺ 的转化', caption: 'Fe 被 Cl2 氧化到 +3、被 H⁺/Cu²⁺ 氧化到 +2；Fe³⁺ 用 KSCN 变红；Fe²⁺ 用氯水+KSCN 或 K3[Fe(CN)6] 检验' },
  frame(36, 78, 648, 286)
  + c(360, 128, 44, { fill: P.coralL, stroke: P.coral, sw: 2.2 }) + t(360, 134, 'Fe', { size: 20, fill: P.ink, anchor: 'middle', weight: 700 })
  + c(170, 282, 44, { fill: P.greenL, stroke: P.green, sw: 2.2 }) + t(170, 288, 'Fe²⁺', { size: 18, fill: P.ink, anchor: 'middle', weight: 700 })
  + c(550, 282, 44, { fill: P.amberL, stroke: P.amber, sw: 2.2 }) + t(550, 288, 'Fe³⁺', { size: 18, fill: P.ink, anchor: 'middle', weight: 700 })
  + arrow(214, 156, 146, 240, { stroke: P.green, sw: 2, headSize: 8 }) + t(122, 186, '弱氧化剂：H⁺、Cu²⁺、I2、S', { size: 11, fill: P.greenD })
  + arrow(506, 156, 574, 240, { stroke: P.amber, sw: 2, headSize: 8 }) + t(478, 186, 'Cl2、HNO3、浓硫酸', { size: 11, fill: P.amberD })
  + arrow(218, 290, 502, 290, { stroke: P.coral, sw: 2, headSize: 8 }) + t(360, 314, 'Cl2 / H2O2 / 酸性 KMnO4（氧化）', { size: 11, fill: P.coral, anchor: 'middle' })
  + arrow(502, 264, 218, 264, { stroke: P.sub, sw: 2, headSize: 8 }) + t(360, 252, 'Fe、Cu、I⁻（还原）', { size: 11, fill: P.sub, anchor: 'middle' })
  + r(472, 96, 196, 62, { fill: P.greenL, rx: 12 }) + t(484, 120, 'Fe³⁺：KSCN 变红', { size: 11.5, fill: P.greenD, weight: 700 }) + t(484, 144, 'Fe²⁺：氯水→变红', { size: 11.5, fill: P.ink })
  + r(54, 96, 206, 62, { fill: P.amberL, rx: 12 }) + t(66, 120, 'Fe²⁺：K3[Fe(CN)6]', { size: 11.5, fill: P.amberD, weight: 700 }) + t(66, 144, '生成蓝色沉淀', { size: 11.5, fill: P.ink })
  + t(360, 356, 'Fe³⁺ 水解：Fe³⁺ + 3H2O ⇌ Fe(OH)3 + 3H⁺，可作净水剂', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-metal-materials', P.blue, { title: '铝及其化合物：两性与铝热反应', caption: 'Al2O3、Al(OH)3 既溶于强酸又溶于强碱；Al³⁺ 与 OH⁻ 少量生成沉淀、过量生成 AlO2⁻；铝热反应用于焊接钢轨' },
  frame(36, 78, 648, 286)
  + box(68, 104, 132, 40, 'Al2O3', { fill: P.blueL, stroke: P.blue, size: 13.5 })
  + box(300, 104, 132, 40, 'Al(OH)3', { fill: P.greenL, stroke: P.green, size: 13.5 })
  + box(536, 104, 122, 40, 'AlO2⁻', { fill: P.amberL, stroke: P.amber, size: 13.5 })
  + arrow(202, 124, 298, 124, { stroke: P.sub, sw: 1.7, headSize: 7 }) + t(250, 116, 'H2O', { size: 11, fill: P.sub, anchor: 'middle' })
  + arrow(434, 124, 534, 124, { stroke: P.sub, sw: 1.7, headSize: 7 }) + t(484, 116, '过量 OH⁻', { size: 11, fill: P.sub, anchor: 'middle' })
  + arrow(534, 144, 434, 144, { stroke: P.sub, sw: 1.7, headSize: 7 }) + t(484, 164, '适量 H⁺', { size: 11, fill: P.sub, anchor: 'middle' })
  + box(68, 190, 132, 40, 'Al³⁺', { fill: P.blueL, stroke: P.blue, size: 13.5 }) + arrow(134, 146, 134, 188, { stroke: P.sub, sw: 1.7, headSize: 7 })
  + r(68, 254, 590, 58, { fill: P.coralL, rx: 14 })
  + t(84, 278, '铝热反应：2Al + Fe2O3 —高温→ Al2O3 + 2Fe（放热，可用于焊接钢轨、冶炼难熔金属）', { size: 12.5, fill: P.ink, weight: 600 })
  + t(84, 300, '两性方程式：Al2O3 + 6HCl = 2AlCl3 + 3H2O；Al2O3 + 2NaOH = 2NaAlO2 + H2O', { size: 11.5, fill: P.sub })
  + t(360, 340, '（AlO2⁻ 也可写作 [Al(OH)4]⁻，答题按教材与题目所给形式书写）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-atomic-structure-basic', P.violet, { title: '原子结构、核素与同位素', caption: '质子数 Z = 核电荷数 = 核外电子数；质量数 A = 质子数 Z + 中子数 N；同位素：质子数相同、中子数不同' },
  frame(36, 78, 648, 286)
  + atomShell(190, 200, [2, 8, 8], '')
  + r(72, 92, 236, 58, { fill: P.violetL, rx: 12 }) + t(190, 118, '原子结构示意图（以 S 为例）', { size: 12, fill: P.violetD, anchor: 'middle', weight: 700 }) + t(190, 140, '核外电子分层排布：2、8、6', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + r(376, 98, 280, 70, { fill: P.blueL, rx: 14 }) + t(392, 124, '符号：A Z X', { size: 14, fill: P.blueD, weight: 700 }) + t(392, 152, 'A = Z + N（质量数 = 质子数 + 中子数）', { size: 12, fill: P.ink })
  + r(376, 186, 280, 82, { fill: P.amberL, rx: 14 }) + t(392, 212, '核素与同位素', { size: 13, fill: P.amberD, weight: 700 }) + t(392, 238, '¹²C、¹³C、¹⁴C：质子数都是 6', { size: 12, fill: P.ink }) + t(392, 260, '中子数分别 6、7、8 → 互为同位素', { size: 12, fill: P.ink })
  + t(360, 342, '同位素化学性质几乎相同（核外电子排布相同），物理性质（如放射性、相对原子质量）不同', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-periodic-table', P.green, { title: '元素周期表与周期律：位—构—性', caption: '周期序数 = 电子层数，主族序数 = 最外层电子数；同周期左→右金属性减弱、非金属性增强；同主族上→下相反' },
  frame(36, 78, 648, 286)
  + r(60, 96, 360, 172, { fill: P.greenL, rx: 14 })
  + t(84, 124, '短周期主族元素轮廓', { size: 12.5, fill: P.greenD, weight: 700 })
  + [['IA', 120], ['IIA', 174], ['IIIA', 232], ['IVA', 290], ['VIA', 348], ['VIIA', 402]].map(([l, x]) => t(x, 152, l, { size: 11, fill: P.sub, anchor: 'middle' })).join('')
  + [0, 1].map((row) => [120, 174, 232, 290, 348, 402].map((x, i) => {
    const on = !(row === 0 && (i === 0 || i === 3 || i === 4)) && !(row === 1 && i === 0);
    return on ? c(x, 185 + row * 46, 13, { fill: row === 0 ? P.greenL : P.blueL, stroke: row === 0 ? P.green : P.blue, sw: 1.4 }) : '';
  }).join('') + t(80, 191 + row * 46, row === 0 ? '2' : '3', { size: 12, fill: P.sub })).join('')
  + arrow(118, 250, 420, 250, { stroke: P.coral, sw: 2.2, headSize: 8 }) + t(268, 268, '同周期：金属性减弱，非金属性增强', { size: 11.5, fill: P.coral, anchor: 'middle' })
  + arrow(426, 178, 426, 250, { stroke: P.amber, sw: 2.2, headSize: 8 }) + t(448, 212, '同主族', { size: 11.5, fill: P.amberD })
  + r(444, 96, 210, 172, { fill: P.blueL, rx: 14 }) + t(460, 124, '判断金属性/非金属性', { size: 12.5, fill: P.blueD, weight: 700 })
  + t(460, 154, '① 与水/酸反应难易', { size: 11.5, fill: P.ink }) + t(460, 178, '② 最高价氧化物水化物酸碱性', { size: 11.5, fill: P.ink }) + t(460, 202, '③ 单质间的置换反应', { size: 11.5, fill: P.ink }) + t(460, 226, '④ 简单离子半径 / 第一电离能', { size: 11.5, fill: P.ink })
  + t(360, 352, '半径比较：先比电子层数（层多半径大），同层比核电荷（核大半径小），同核比电子数（电子多半径大）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-chemical-bond-basic', P.blue, { title: '化学键：离子键、共价键与电子式', caption: '离子键：活泼金属 + 活泼非金属；共价键：原子间共用电子对；极性键与非极性键看电子对是否偏移' },
  frame(36, 78, 648, 286)
  + r(56, 98, 286, 120, { fill: P.amberL, rx: 14 }) + t(72, 126, '离子键（NaCl）', { size: 13, fill: P.amberD, weight: 700 })
  + t(72, 160, 'Na⁺ [:Cl:]⁻', { size: 20, fill: P.ink, weight: 600 }) + t(72, 194, '阴、阳离子间静电作用；熔融或溶于水导电', { size: 11.5, fill: P.sub })
  + r(366, 98, 298, 120, { fill: P.greenL, rx: 14 }) + t(382, 126, '共价键（H2O）', { size: 13, fill: P.greenD, weight: 700 })
  + t(382, 160, 'H:O:H（O 上两对孤对电子）', { size: 15, fill: P.ink, weight: 600 }) + t(382, 194, '共用电子对；极性键（不同种原子间）', { size: 11.5, fill: P.sub })
  + ln(80, 258, 640, 258, { stroke: P.sub, sw: 2 })
  + t(90, 244, '离子键', { size: 12.5, fill: P.amberD, weight: 700 }) + t(250, 244, '极性共价键', { size: 12.5, fill: P.blueD, weight: 700 }) + t(460, 244, '非极性共价键', { size: 12.5, fill: P.greenD, weight: 700 })
  + beaker(90, 278, 100, 46, P.amberL, 'NaCl 溶液导电') + beaker(320, 278, 100, 46, P.blueL, 'HCl 溶于水电离') + beaker(540, 278, 100, 46, P.greenL, 'Cl2 分子')
  + t(360, 356, '注意：离子化合物中可能含共价键（NaOH、Na2O2）；共价化合物中一定不含离子键', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-sulfur', P.amber, { title: '硫及其化合物：SO2 与浓硫酸', caption: 'SO2：酸性氧化物 + 漂白性（可逆）+ 还原性；浓硫酸：吸水性、脱水性、强氧化性；SO4²⁻ 检验先加盐酸再加 BaCl2' },
  frame(36, 78, 648, 286)
  + c(128, 198, 40, { fill: P.amberL, stroke: P.amber, sw: 2.2 }) + t(128, 205, 'SO2', { size: 17, fill: P.ink, anchor: 'middle', weight: 700 })
  + box(56, 254, 146, 54, '酸性氧化物\nSO2 + 2NaOH = Na2SO3 + H2O', { fill: P.blueL, stroke: P.blue, size: 10.5 })
  + box(224, 254, 140, 54, '漂白性\n使品红褪色，加热恢复', { fill: P.coralL, stroke: P.coral, size: 11 })
  + box(386, 254, 152, 54, '还原性\n使溴水/酸性 KMnO4 褪色', { fill: P.greenL, stroke: P.green, size: 11 })
  + arrow(104, 234, 106, 252, { stroke: P.sub, sw: 1.6, headSize: 6 }) + arrow(140, 228, 280, 252, { stroke: P.sub, sw: 1.6, headSize: 6 }) + arrow(164, 216, 452, 252, { stroke: P.sub, sw: 1.6, headSize: 6 })
  + r(120, 94, 520, 56, { fill: P.greenL, rx: 14 }) + t(136, 117, '浓硫酸三性', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(136, 140, '吸水性（干燥剂）　脱水性（使蔗糖变黑）　强氧化性（与 Cu、C 加热反应，常温使 Fe/Al 钝化）', { size: 11, fill: P.ink })
  + flow(486, 178, [{ label: '试液', w: 40 }, { label: '稀盐酸\n无沉淀', w: 56, fill: P.blueL }, { label: 'BaCl₂\n白色沉淀', w: 64, fill: P.greenL, stroke: P.green }], { gap: 8, size: 9.5, h: 46 })
  + t(568, 248, 'SO₄²⁻ 检验', { size: 11, fill: P.sub, anchor: 'middle' })
  + t(360, 348, 'SO2 与 Cl2 漂白不同：SO2 与品红化合（可逆），Cl2 靠 HClO 氧化（不可逆）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-nitrogen', P.blue, { title: '氮及其化合物：氨、氮氧化物与硝酸', caption: 'NH3 实验室制备：NH4Cl + Ca(OH)2 加热、碱石灰干燥、向下排空气、防倒吸；NO→NO2→HNO3 转化' },
  frame(36, 78, 648, 286)
  + r(56, 96, 216, 176, { fill: P.blueL, rx: 14 }) + t(72, 122, 'NH3 制备与收集', { size: 12.5, fill: P.blueD, weight: 700 })
  + tube(82, 146, 46, 72, P.blueL) + arrow(132, 158, 164, 158, { stroke: P.sub, sw: 1.6, headSize: 6 }) + beaker(170, 180, 60, 52, P.greenL, '')
  + pathEl('M200,150 L200,240 Q200,252 212,252 L230,252', { stroke: P.sub, sw: 2 }) + t(84, 254, '① 固+固加热 ② 碱石灰干燥 ③ 向下排空气', { size: 10.5, fill: P.sub })
  + flow(296, 106, [{ label: 'N2 / NH3', w: 82, fill: P.blueL }, { label: 'NO', w: 56, fill: P.amberL, stroke: P.amber }, { label: 'NO2', w: 56, fill: P.coralL, stroke: P.coral }, { label: 'HNO3', w: 66, fill: P.greenL, stroke: P.green }], { gap: 16, size: 11.5, h: 40 })
  + t(300, 172, 'O2', { size: 11, fill: P.sub }) + t(374, 172, 'O2 + H2O', { size: 11, fill: P.sub })
  + r(296, 206, 344, 92, { fill: P.amberL, rx: 14 }) + t(312, 232, '喷泉实验：NH3 极易溶于水', { size: 12, fill: P.amberD, weight: 700 }) + t(312, 258, '3NO2 + H2O = 2HNO3 + NO（尾气用 NaOH 吸收）', { size: 10.5, fill: P.ink }) + t(312, 282, '浓 HNO3 常温使 Fe、Al 钝化；稀 HNO3 具强氧化性', { size: 10.5, fill: P.ink })
  + t(360, 348, 'NH4Cl + Ca(OH)2 —Δ→ CaCl2 + 2NH3↑ + 2H2O　　4NH3 + 5O2 —催化剂/Δ→ 4NO + 6H2O', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-inorganic-materials', P.teal, { title: '无机非金属材料：硅及其化合物', caption: 'SiO2 是酸性氧化物（与 NaOH、HF 反应，不与一般酸反应）；硅酸弱于碳酸；芯片用高纯硅、光导纤维用 SiO2' },
  frame(36, 78, 648, 286)
  + flow(52, 104, [{ label: 'Si', w: 70, fill: P.tealL, stroke: P.teal }, { label: 'SiO2', w: 82, fill: P.blueL, stroke: P.blue }, { label: 'Na2SiO3', w: 100, fill: P.greenL, stroke: P.green }, { label: 'H2SiO3', w: 92, fill: P.amberL, stroke: P.amber }], { gap: 28, size: 13, h: 42 })
  + t(120, 172, 'O2 / 高温', { size: 11, fill: P.sub }) + t(254, 172, 'NaOH 溶液', { size: 11, fill: P.sub }) + t(420, 172, '稀盐酸', { size: 11, fill: P.sub })
  + r(52, 204, 588, 50, { fill: P.coralL, rx: 12 }) + t(68, 234, 'SiO2 + 2NaOH = Na2SiO3 + H2O　　SiO2 + 4HF = SiF4↑ + 2H2O（氢氟酸腐蚀玻璃，保存在塑料瓶中）', { size: 11.5, fill: P.ink })
  + box(68, 276, 164, 62, '芯片：高纯硅\n（半导体、太阳能电池）', { fill: P.blueL, stroke: P.blue, size: 11.5 })
  + box(268, 276, 164, 62, '光导纤维：SiO2\n（信息传输）', { fill: P.tealL, stroke: P.teal, size: 11.5 })
  + box(468, 276, 164, 62, '碳化硅/氮化硅\n（耐高温陶瓷）', { fill: P.amberL, stroke: P.amber, size: 11.5 })
  + t(360, 366, '传统硅酸盐材料：水泥、玻璃、陶瓷（主要成分含硅酸盐）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-reaction-energy-basic', P.coral, { title: '化学反应与能量：吸放热与原电池', caption: '放热：燃烧、中和、活泼金属与酸；吸热：大多数分解、C+CO2、Ba(OH)2·8H2O+NH4Cl；原电池：负极氧化、正极还原' },
  frame(36, 78, 648, 286)
  + energyDiag(56, 96, 286, 180, { dH: -48, ea: 64 })
  + t(200, 300, '放热反应：ΔH < 0', { size: 12.5, fill: P.coral, anchor: 'middle', weight: 700 })
  + energyDiag(366, 96, 286, 180, { dH: 48, ea: 58, c1: P.green, c2: P.blue })
  + t(510, 300, '吸热反应：ΔH > 0', { size: 12.5, fill: P.greenD, anchor: 'middle', weight: 700 })
  + t(360, 340, '原电池构成：①自发的氧化还原反应 ②两活泼性不同的电极 ③电解质溶液 ④闭合回路', { size: 12, fill: P.ink, anchor: 'middle' })
  + t(360, 362, '负极（较活泼）：失电子，氧化反应；正极（较不活泼）：得电子，还原反应', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-organic-basic', P.violet, { title: '有机化合物初步：甲烷、乙烯、乙醇与乙酸', caption: '甲烷：取代；乙烯：加成、加聚；乙醇：与 Na 置换、催化氧化、酯化；乙酸：弱酸性、酯化' },
  frame(36, 78, 648, 286)
  + [[68, '甲烷 CH4', '正四面体', '取代反应', P.violetL, P.violet], [212, '乙烯 C2H4', '平面结构 C=C', '加成 / 加聚', P.blueL, P.blue], [356, '乙醇 C2H5OH', '官能团 —OH', '置换 / 催化氧化 / 酯化', P.greenL, P.green], [500, '乙酸 CH3COOH', '官能团 —COOH', '弱酸性 / 酯化', P.amberL, P.amber]].map(([x, title, s1, s2, fill, stroke]) =>
    r(x, 104, 136, 162, { fill, rx: 16 }) + t(x + 68, 134, title, { size: 11.5, fill: P.ink, anchor: 'middle', weight: 700 }) + t(x + 68, 174, s1, { size: 11.5, fill: P.sub, anchor: 'middle' }) + t(x + 68, 218, s2, { size: 11, fill: P.ink, anchor: 'middle', weight: 600 })
  ).join('')
  + r(68, 288, 568, 54, { fill: P.blueL, rx: 12 }) + t(84, 312, '乙烯使溴水/溴的 CCl4 溶液褪色（加成）：CH2=CH2 + Br2 → CH2Br—CH2Br', { size: 11.5, fill: P.ink }) + t(84, 332, '乙酸与 NaHCO3 反应放出 CO2；酯化反应：酸脱羟基、醇脱氢', { size: 11.5, fill: P.ink })
  + t(360, 364, '基本营养物质：糖类、蛋白质、油脂（油脂是高级脂肪酸甘油酯，不属于高分子）', { size: 11, fill: P.sub, anchor: 'middle' })
);

// ======================= 高二（34） =======================
put('kp-thermochemistry', P.coral, { title: '反应热、热化学方程式与燃烧热', caption: 'ΔH = 生成物总能量 − 反应物总能量 = 反应物总键能 − 生成物总键能；热化学方程式标状态、系数与 ΔH' },
  frame(36, 78, 648, 286)
  + energyDiag(56, 96, 288, 178, { dH: -40, ea: 60 })
  + t(200, 300, 'ΔH = E(生成物) − E(反应物)', { size: 12, fill: P.ink, anchor: 'middle', weight: 600 })
  + r(370, 98, 290, 90, { fill: P.blueL, rx: 14 }) + t(386, 124, '热化学方程式书写', { size: 12.5, fill: P.blueD, weight: 700 }) + t(386, 152, 'N2(g) + 3H2(g) ⇌ 2NH3(g)', { size: 14, fill: P.ink, weight: 600 }) + t(386, 178, 'ΔH = −92.4 kJ·mol⁻¹', { size: 13, fill: P.coral, weight: 700 })
  + r(370, 204, 290, 108, { fill: P.greenL, rx: 14 }) + t(386, 230, '燃烧热与中和热', { size: 12.5, fill: P.greenD, weight: 700 }) + t(386, 256, '燃烧热：1 mol 纯物质完全燃烧生成稳定氧化物', { size: 11.5, fill: P.ink }) + t(386, 280, '中和热：稀溶液生成 1 mol H2O 放出的热量', { size: 11.5, fill: P.ink }) + t(386, 302, '（强酸强碱的中和热 ≈ 57.3 kJ·mol⁻¹）', { size: 11, fill: P.sub })
  + t(360, 350, '书写要点：标物质状态（s/l/g/aq）、系数与 ΔH 对应、放热 ΔH<0、用 kJ·mol⁻¹ 且带正负号', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-hess-law', P.green, { title: '盖斯定律：反应热只与始态终态有关', caption: '目标反应 = 已知反应线性组合；ΔH 同步加减；循环路径中分步反应热之和 = 总反应热' },
  frame(36, 78, 648, 286)
  + box(420, 114, 118, 42, 'A', { fill: P.blueL, stroke: P.blue, size: 16 }) + box(420, 262, 118, 42, 'C', { fill: P.greenL, stroke: P.green, size: 16 }) + box(96, 188, 118, 42, 'B', { fill: P.amberL, stroke: P.amber, size: 16 })
  + arrow(420, 156, 420, 258, { stroke: P.coral, sw: 2.4, headSize: 8 }) + t(438, 212, 'ΔH 直接', { size: 12.5, fill: P.coral, weight: 700 })
  + arrow(416, 136, 218, 198, { stroke: P.sub, sw: 1.8, headSize: 7 }) + t(292, 150, 'ΔH1', { size: 12.5, fill: P.sub, weight: 700 })
  + arrow(214, 218, 416, 282, { stroke: P.sub, sw: 1.8, headSize: 7 }) + t(296, 274, 'ΔH2', { size: 12.5, fill: P.sub, weight: 700 })
  + r(552, 146, 128, 130, { fill: P.greenL, rx: 14 }) + t(616, 176, '结论', { size: 12.5, fill: P.greenD, anchor: 'middle', weight: 700 }) + t(616, 212, 'ΔH = ΔH1 + ΔH2', { size: 14, fill: P.ink, anchor: 'middle', weight: 700 }) + t(616, 246, '（路径无关）', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + t(360, 342, '操作：看目标方程式中各物质的位置与系数 → 把已知方程式乘以系数、改变方向（ΔH 变号）→ 相加得总 ΔH', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-reaction-rate', P.blue, { title: '化学反应速率及影响因素', caption: 'v = Δc/Δt；同一反应用不同物质表示时，速率之比 = 化学计量数之比；升温、加催化剂、增大浓度/接触面积加快反应' },
  frame(36, 78, 648, 286)
  + axes(66, 106, 270, 178, { xl: '时间 t', yl: 'c' })
  + curve(80, 106, 250, 170, (u) => 262 - 120 * (1 - Math.exp(-u * 5)), { color: P.blue })
  + curve(80, 106, 250, 170, (u) => 112 + 130 * (1 - Math.exp(-u * 3.2)), { color: P.coral })
  + t(214, 118, '反应物浓度减小', { size: 11.5, fill: P.blueD }) + t(214, 244, '生成物浓度增大', { size: 11.5, fill: P.coral })
  + t(200, 302, 'c–t 图像：斜率绝对值 = 速率', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + r(388, 96, 272, 176, { fill: P.greenL, rx: 14 }) + t(404, 124, '影响因素（有效碰撞）', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(404, 154, '浓度↑：单位体积活化分子数↑', { size: 12, fill: P.ink }) + t(404, 180, '温度↑：活化分子百分数↑', { size: 12, fill: P.ink }) + t(404, 206, '催化剂：降低活化能，不改变 ΔH', { size: 12, fill: P.ink }) + t(404, 232, '固体表面积↑ / 加压（气体）：速率↑', { size: 12, fill: P.ink }) + t(404, 258, '探究实验用控制变量法', { size: 12, fill: P.blueD, weight: 600 })
  + t(360, 350, 'v = Δc/Δt（mol·L⁻¹·s⁻¹ 或 min⁻¹）；v(A):v(B) = 化学计量数比；注意固体、纯液体不出现在速率表达式中', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-chemical-equilibrium', P.teal, { title: '化学平衡状态与平衡常数 K', caption: '平衡标志：正逆速率相等且各组分浓度不再变化；K 只随温度改变；Q<K 正向移动、Q>K 逆向移动、Q=K 平衡' },
  frame(36, 78, 648, 286)
  + axes(66, 104, 290, 176, { xl: '时间 t', yl: '浓度', marks: [{ x: 346, l: 't₁ 达平衡' }] })
  + curve(80, 104, 280, 170, (u) => 250 - 90 * (1 - Math.exp(-u * 6)), { color: P.blue })
  + curve(80, 104, 280, 170, (u) => 116 + 90 * (1 - Math.exp(-u * 6)), { color: P.coral })
  + ln(252, 110, 252, 278, { stroke: P.sub, sw: 1.4, dash: '5 4' })
  + t(224, 116, 'c(反应物)', { size: 11.5, fill: P.blueD }) + t(224, 262, 'c(生成物)', { size: 11.5, fill: P.coral })
  + r(388, 94, 274, 112, { fill: P.tealL, rx: 14 }) + t(404, 122, 'K 的表达式', { size: 12.5, fill: P.teal, weight: 700 })
  + t(404, 152, 'aA + bB ⇌ cC + dD', { size: 13.5, fill: P.ink, weight: 600 }) + t(404, 186, 'K = cᶜ(C)·cᵈ(D) / [cᵃ(A)·cᵇ(B)]', { size: 14, fill: P.ink, weight: 600 })
  + r(388, 218, 274, 92, { fill: P.amberL, rx: 14 }) + t(404, 244, 'Q 与 K 比较', { size: 12.5, fill: P.amberD, weight: 700 }) + t(404, 272, 'Q < K：正移　Q = K：平衡　Q > K：逆移', { size: 12, fill: P.ink }) + t(404, 296, 'K 只随温度变化，固体/纯液体不写入', { size: 11, fill: P.sub })
  + t(360, 350, '三段式：设起始量 → 设转化量 x → 列平衡量 → 代入 K 与转化率公式（α = 转化量/起始量 × 100%）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-equilibrium-shift', P.amber, { title: '化学平衡移动与图像', caption: '勒夏特列原理：改变条件，平衡向减弱这种改变的方向移动；图像“先拐先平数值大、定一议二”；催化剂不改平衡' },
  frame(36, 78, 648, 286)
  + axes(56, 104, 290, 176, { xl: '时间 t', yl: '反应物转化率' })
  + curve(70, 104, 280, 170, (u) => 208 - 70 * (1 - Math.exp(-u * 9)), { color: P.coral, sw: 2.4 })
  + curve(70, 104, 280, 170, (u) => 238 - 90 * (1 - Math.exp(-u * 3.2)), { color: P.blue, sw: 2.4, dash: '6 5' })
  + t(250, 122, 'T2（先拐）', { size: 11.5, fill: P.coral, weight: 700 }) + t(286, 250, 'T1', { size: 11.5, fill: P.blue, weight: 700 })
  + t(200, 302, '先拐先平，温度/压强更大', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + r(376, 96, 286, 96, { fill: P.blueL, rx: 14 }) + t(392, 122, '改变条件 → 平衡移动', { size: 12.5, fill: P.blueD, weight: 700 }) + t(392, 148, '增大反应物浓度 → 正向移动', { size: 11.5, fill: P.ink }) + t(392, 172, '升温 → 向吸热方向移动；加压 → 向气体分子数减少方向移动', { size: 11, fill: P.ink })
  + r(376, 204, 286, 106, { fill: P.greenL, rx: 14 }) + t(392, 230, '平衡移动只看“减弱改变”', { size: 12.5, fill: P.greenD, weight: 700 }) + t(392, 256, '平衡正向移动不一定转化率增大（如增大另一反应物浓度）', { size: 11, fill: P.ink }) + t(392, 282, '催化剂：加快达平衡，K 与转化率不变', { size: 11.5, fill: P.coral, weight: 600 })
  + t(360, 354, '答题模板：因为改变……条件，平衡向……方向移动，所以……（现象/转化率/浓度）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-ionization-equilibrium', P.blue, { title: '弱电解质的电离平衡', caption: '弱电解质部分电离、存在平衡；Ka 只随温度变化；稀释时电离度增大；同离子效应抑制电离' },
  frame(36, 78, 648, 286)
  + r(56, 96, 300, 96, { fill: P.blueL, rx: 14 }) + t(72, 124, '电离方程式与 Ka', { size: 12.5, fill: P.blueD, weight: 700 }) + t(72, 156, 'CH3COOH ⇌ H⁺ + CH3COO⁻', { size: 14, fill: P.ink, weight: 600 }) + t(72, 182, 'Ka = c(H⁺)·c(CH3COO⁻) / c(CH3COOH)', { size: 12, fill: P.ink })
  + r(56, 208, 300, 104, { fill: P.amberL, rx: 14 }) + t(72, 236, '稀释规律（“越稀越电离”）', { size: 12.5, fill: P.amberD, weight: 700 }) + t(72, 264, '加水：电离程度↑，c(H⁺)↓，pH↑', { size: 12, fill: P.ink }) + t(72, 288, '升温：电离程度↑（电离吸热）', { size: 12, fill: P.ink }) + t(72, 308, '加同离子：抑制电离', { size: 12, fill: P.ink })
  + axes(392, 104, 264, 170, { xl: '加水体积 V', yl: 'pH' })
  + curve(406, 104, 250, 164, (u) => 248 - 68 * Math.log(1 + u * 12) / Math.log(13), { color: P.coral })
  + t(480, 150, '弱酸稀释：pH 升高但小于 1', { size: 11, fill: P.coral })
  + t(528, 286, '（强酸稀释 pH 每 10 倍升 1）', { size: 11, fill: P.sub, anchor: 'middle' })
  + t(360, 350, '强弱电解质证明：同浓度比较 pH / 稀释后 pH 变化 / 等 pH 稀释后 pH 变化 / 导电能力', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-water-ph', P.teal, { title: '水的电离与溶液的 pH', caption: 'Kw = c(H⁺)·c(OH⁻)，只随温度升高而增大；pH = −lg c(H⁺)；酸抑制水电离，盐类水解促进水电离' },
  frame(36, 78, 648, 286)
  + r(56, 96, 608, 70, { fill: P.tealL, rx: 14 }) + t(360, 130, 'H2O ⇌ H⁺ + OH⁻　　Kw = c(H⁺)·c(OH⁻) = 1.0×10⁻¹⁴（25 ℃）', { size: 15, fill: P.ink, anchor: 'middle', weight: 600 })
  + t(360, 156, '升温促进水电离，Kw 增大：100 ℃ 时 Kw ≈ 1.0×10⁻¹²，pH = 6 为中性', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + r(56, 186, 608, 48, { fill: P.blueL, rx: 12 }) + t(360, 216, 'pH 标尺（25 ℃）', { size: 12, fill: P.blueD, anchor: 'middle', weight: 700 })
  + r(88, 244, 540, 28, { rx: 14, fill: P.coralL })
  + r(360, 244, 268, 28, { rx: 14, fill: P.blueL, opacity: 0.85 })
  + t(110, 263, '0 强酸', { size: 11, fill: P.coral, weight: 700 }) + t(360, 289, '7 中性', { size: 11, fill: P.ink, anchor: 'middle', weight: 700 }) + t(600, 263, '14 强碱', { size: 11, fill: P.blueD, anchor: 'end', weight: 700 })
  + t(360, 326, 'c(H⁺) > c(OH⁻) 酸性且 pH 越小酸性越强；c(H⁺) = c(OH⁻) 中性；c(H⁺) < c(OH⁻) 碱性', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + t(360, 352, '混合计算：先判断谁过量（酸过量算 c(H⁺)，碱过量算 c(OH⁻)），再换算 pH', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-salt-hydrolysis', P.green, { title: '盐类的水解及应用', caption: '有弱才水解、越弱越水解、谁强显谁性、同强显中性；Kh = Kw / Ka；三大守恒：电荷、物料、质子' },
  frame(36, 78, 648, 286)
  + r(56, 96, 300, 120, { fill: P.greenL, rx: 14 }) + t(72, 124, '判断口诀', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(72, 154, '有弱才水解', { size: 13, fill: P.ink, weight: 600 }) + t(72, 180, '越弱越水解', { size: 13, fill: P.ink, weight: 600 }) + t(72, 206, '谁强显谁性 · 都强显中性', { size: 13, fill: P.ink, weight: 600 })
  + r(56, 230, 300, 90, { fill: P.blueL, rx: 14 }) + t(72, 258, '水解方程式书写', { size: 12.5, fill: P.blueD, weight: 700 }) + t(72, 286, 'CH3COO⁻ + H2O ⇌ CH3COOH + OH⁻', { size: 12, fill: P.ink }) + t(72, 308, '用 ⇌，不标↑↓；多元弱酸分步水解', { size: 11, fill: P.sub })
  + r(376, 96, 286, 116, { fill: P.amberL, rx: 14 }) + t(392, 124, '应用', { size: 12.5, fill: P.amberD, weight: 700 }) + t(392, 152, '① 明矾净水（Al³⁺ 水解生成胶体）', { size: 11.5, fill: P.ink }) + t(392, 176, '② 热纯碱溶液去油污', { size: 11.5, fill: P.ink }) + t(392, 200, '③ 配制 FeCl3 溶液加盐酸抑制水解', { size: 11.5, fill: P.ink })
  + r(376, 224, 286, 96, { fill: P.coralL, rx: 14 }) + t(392, 252, '离子浓度大小比较', { size: 12.5, fill: P.coral, weight: 700 }) + t(392, 280, 'CH3COONa：c(Na⁺) > c(CH3COO⁻) > c(OH⁻) > c(H⁺)', { size: 11, fill: P.ink }) + t(392, 304, '再用电荷守恒 / 物料守恒验证', { size: 11, fill: P.sub })
  + t(360, 350, 'Kh = Kw / Ka（弱酸根）；Kh = Kw / Kb（弱碱阳离子）；双水解（Al³⁺ 与 HCO3⁻）进行完全', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-precipitation-equilibrium', P.amber, { title: '沉淀溶解平衡与 Ksp', caption: 'Qc > Ksp 生成沉淀；Qc = Ksp 平衡；Qc < Ksp 不饱和；同离子效应使溶解度减小；沉淀向更难溶方向转化' },
  frame(36, 78, 648, 286)
  + r(56, 96, 608, 64, { fill: P.amberL, rx: 14 }) + t(360, 124, 'AgCl(s) ⇌ Ag⁺(aq) + Cl⁻(aq)　　Ksp = c(Ag⁺)·c(Cl⁻)', { size: 14, fill: P.ink, anchor: 'middle', weight: 600 }) + t(360, 148, 'Ksp 只与温度有关（难溶电解质的饱和溶液）', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + ln(90, 232, 640, 232, { stroke: P.sub, sw: 2.2 })
  + c(210, 232, 7, { fill: P.blue }) + t(210, 262, 'Qc < Ksp', { size: 12.5, fill: P.blueD, anchor: 'middle', weight: 700 }) + t(210, 284, '不饱和，继续溶解', { size: 11, fill: P.sub, anchor: 'middle' })
  + c(370, 232, 7, { fill: P.amber }) + t(370, 262, 'Qc = Ksp', { size: 12.5, fill: P.amberD, anchor: 'middle', weight: 700 }) + t(370, 284, '溶解平衡（饱和）', { size: 11, fill: P.sub, anchor: 'middle' })
  + c(550, 232, 7, { fill: P.coral }) + t(550, 262, 'Qc > Ksp', { size: 12.5, fill: P.coral, anchor: 'middle', weight: 700 }) + t(550, 284, '生成沉淀', { size: 11, fill: P.sub, anchor: 'middle' })
  + beaker(84, 302, 96, 44, P.amberL, '') + beaker(316, 302, 96, 44, P.blueL, '') + beaker(540, 302, 96, 44, P.coralL, '')
  + t(360, 366, '沉淀转化：AgCl（白）→ AgI（黄）→ Ag2S（黑），向 Ksp 更小的方向转化；分步沉淀：先达 Ksp 者先析出', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-neutralization-titration', P.coral, { title: '酸碱中和滴定及误差分析', caption: '酸式滴定管盛酸/强氧化性溶液，碱式盛碱；指示剂选酚酞或甲基橙；c待 = c标·V标 / V待，误差看 V标' },
  frame(36, 78, 648, 286)
  + axes(56, 104, 280, 176, { xl: 'V(NaOH) / mL', yl: 'pH' })
  + curve(70, 104, 270, 170, (u) => 238 - 150 / (1 + Math.exp(-(u - 0.52) * 16)) + 60, { color: P.coral, sw: 2.8 })
  + ln(196, 108, 196, 278, { stroke: P.sub, sw: 1.4, dash: '5 4' })
  + t(202, 120, '等当点', { size: 11.5, fill: P.sub }) + t(140, 294, '20.00 mL', { size: 11, fill: P.sub, anchor: 'middle' })
  + t(196, 306, '突跃范围选指示剂', { size: 11, fill: P.ink, anchor: 'middle', weight: 600 })
  + r(392, 96, 272, 116, { fill: P.greenL, rx: 14 }) + t(408, 124, '仪器与操作', { size: 12.5, fill: P.greenD, weight: 700 }) + t(408, 152, '酸式：玻璃活塞；碱式：橡胶管+玻璃珠', { size: 11.5, fill: P.ink }) + t(408, 176, '先用待盛液润洗 2–3 次，排尖嘴气泡', { size: 11.5, fill: P.ink }) + t(408, 200, '终点：最后半滴使指示剂颜色突变且 30 s 不恢复', { size: 11, fill: P.ink })
  + r(392, 222, 272, 98, { fill: P.amberL, rx: 14 }) + t(408, 250, '误差分析（c待 = c标V标/V待）', { size: 12.5, fill: P.amberD, weight: 700 }) + t(408, 278, 'V标 偏大 → 待测浓度偏高', { size: 12, fill: P.ink }) + t(408, 302, '俯视读数、尖嘴气泡、未润洗通常使 V标 偏大', { size: 11, fill: P.sub })
  + t(360, 354, '氧化还原滴定同理：如 2S2O3²⁻ + I2 → S4O6²⁻ + 2I⁻（淀粉指示剂，蓝色褪去为终点）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-galvanic-cell', P.green, { title: '原电池与化学电源', caption: '负极失电子（氧化）、正极得电子（还原）；电子由负极经外电路流向正极；阳离子移向正极，阴离子移向负极' },
  frame(36, 78, 648, 286)
  + beaker(80, 180, 168, 116, P.blueL, '') + beaker(460, 180, 168, 116, P.greenL, '')
  + t(164, 282, 'ZnSO₄ 溶液（负极区）', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 }) + t(544, 282, 'CuSO₄ 溶液（正极区）', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 })
  + r(118, 142, 18, 96, { fill: P.ink, rx: 4 }) + t(127, 132, 'Zn（−）', { size: 12, fill: P.ink, anchor: 'middle', weight: 700 })
  + r(538, 142, 18, 96, { fill: P.coral, rx: 4 }) + t(547, 132, 'Cu（+）', { size: 12, fill: P.ink, anchor: 'middle', weight: 700 })
  + pathEl('M127,142 L127,104 L547,104 L547,142', { stroke: P.sub, sw: 2.2 })
  + c(336, 104, 16, { fill: '#fff', stroke: P.sub, sw: 1.8 }) + t(336, 109, 'e⁻', { size: 11, fill: P.ink, anchor: 'middle', weight: 700 })
  + arrow(200, 128, 280, 106, { stroke: P.coral, sw: 2, headSize: 7 }) + t(180, 112, '电子流向', { size: 10.5, fill: P.coral })
  + pathEl('M248,206 L268,248 L404,248 L424,206', { stroke: P.amber, sw: 6, opacity: 0.9 })
  + t(336, 274, '盐桥（KCl 琼脂）', { size: 11.5, fill: P.amberD, anchor: 'middle', weight: 600 })
  + t(164, 322, '负极：Zn − 2e⁻ = Zn²⁺', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 }) + t(544, 322, '正极：Cu²⁺ + 2e⁻ = Cu', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 })
  + t(336, 306, '阳离子 → 正极', { size: 11, fill: P.greenD, anchor: 'middle' }) + t(336, 350, '总反应：Zn + Cu²⁺ = Zn²⁺ + Cu（化学能 → 电能）', { size: 12, fill: P.sub, anchor: 'middle' })
);

put('kp-electrolysis', P.blue, { title: '电解池与金属腐蚀防护', caption: '阳极接正极（氧化）：活性电极先失电子；阴极接负极（还原）：阳离子得电子；离子交换膜分隔阴阳极' },
  frame(36, 78, 648, 286)
  + r(56, 104, 608, 46, { fill: P.blueL, rx: 12 }) + t(360, 133, '直流电源：a 极为正极，b 极为负极（外电路电子：b → a）', { size: 12.5, fill: P.blueD, anchor: 'middle', weight: 600 })
  + beaker(120, 190, 460, 112, P.tealL, '')
  + r(216, 170, 18, 110, { fill: P.coral, rx: 4 }) + t(225, 160, '阳极（a）', { size: 12, fill: P.coral, anchor: 'middle', weight: 700 })
  + r(466, 170, 18, 110, { fill: P.ink, rx: 4 }) + t(475, 160, '阴极（b）', { size: 12, fill: P.ink, anchor: 'middle', weight: 700 })
  + ln(225, 150, 225, 170, { stroke: P.sub, sw: 2 }) + ln(475, 150, 475, 170, { stroke: P.sub, sw: 2 }) + pathEl('M225,150 L225,142 L475,142 L475,150', { stroke: P.sub, sw: 2 })
  + pathEl('M350,196 L350,290', { stroke: P.green, sw: 3, dash: '7 5' }) + t(358, 248, '阳离子交换膜', { size: 11, fill: P.greenD })
  + t(152, 254, 'Cl⁻ → Cl2↑（氧化）', { size: 11.5, fill: P.coral, anchor: 'middle', weight: 600 }) + t(410, 254, 'Na⁺ / H⁺ → H2↑（还原）', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 })
  + t(360, 320, '阳极：2Cl⁻ − 2e⁻ = Cl2↑　　阴极：2H2O + 2e⁻ = H2↑ + 2OH⁻　　→ 氯碱工业', { size: 11.5, fill: P.ink, anchor: 'middle' })
  + t(360, 346, '电镀：镀层金属作阳极；电解精炼铜：粗铜作阳极；金属防腐：牺牲阳极法 / 外加电流法', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-electron-config', P.violet, { title: '能层、能级、电子排布式与轨道表示式', caption: '构造原理：1s→2s→2p→3s→3p→4s→3d→4p…；每轨道最多 2 个自旋相反电子；Cr、Cu 半满/全满更稳定' },
  frame(36, 78, 648, 286)
  + r(56, 96, 608, 62, { fill: P.violetL, rx: 14 }) + t(360, 134, '构造原理顺序：1s → 2s → 2p → 3s → 3p → 4s → 3d → 4p → 5s → 4d …', { size: 14, fill: P.violetD, anchor: 'middle', weight: 600 })
  + r(56, 172, 290, 136, { fill: P.blueL, rx: 14 }) + t(72, 200, '轨道表示式（以 N 为例）', { size: 12.5, fill: P.blueD, weight: 700 })
  + [[92, '1s', 1], [150, '2s', 1], [208, '2p', 3]].map(([x, l, n]) => t(x + 20, 242, l, { size: 12, fill: P.ink, anchor: 'middle', weight: 600 }) + Array.from({ length: n }, (_, i) => sBox(x + i * 38, 252, l, i)).join('')).join('')
  + t(72, 298, '每个方框 = 1 个轨道，最多 2 个电子；↑↓ 自旋相反', { size: 11, fill: P.sub })
  + r(366, 172, 296, 136, { fill: P.greenL, rx: 14 }) + t(382, 200, '三条规则', { size: 12.5, fill: P.greenD, weight: 700 }) + t(382, 228, '① 能量最低原理：先填低能级', { size: 11.5, fill: P.ink }) + t(382, 254, '② 泡利原理：每轨道最多 2 个自旋相反电子', { size: 11.5, fill: P.ink }) + t(382, 280, '③ 洪特规则：简并轨道优先单独占且自旋平行', { size: 11.5, fill: P.ink })
  + t(360, 344, '特例：Cr [Ar]3d⁵4s¹（半满）、Cu [Ar]3d¹⁰4s¹（全满）；价层电子排布式只写最外层与次外层参与成键的电子', { size: 11.5, fill: P.sub, anchor: 'middle' })
);
// 辅助：轨道表示式方框（供上一条图使用）
function sBox(x, y, l, i) {
  const fill = l === '1s' ? P.violetL : l === '2s' ? P.amberL : P.greenL;
  return r(x, y, 34, 30, { fill, rx: 6, stroke: P.sub, sw: 1.2 }) + t(x + 17, y + 21, l === '1s' ? '↑↓' : l === '2s' ? '↑↓' : (i === 0 ? '↑' : i === 1 ? '↑' : '↑'), { size: 13, fill: P.ink, anchor: 'middle', weight: 700 });
}

put('kp-periodic-properties', P.amber, { title: '电离能、电负性与周期律深化', caption: '第一电离能：同周期总体增大，但 IIA>IIIA、VA>VIA（半满/全满）；电负性 F 最大；简单离子半径看层、核、电子数' },
  frame(36, 78, 648, 286)
  + axes(56, 104, 300, 176, { xl: '原子序数', yl: '第一电离能' })
  + pathEl('M80,250 L120,210 L160,232 L200,170 L240,198 L280,140 L320,214', { stroke: P.coral, sw: 2.6 })
  + t(118, 200, 'IIA 反常高', { size: 10.5, fill: P.coral, anchor: 'middle' }) + t(280, 128, 'VA 反常高', { size: 10.5, fill: P.coral, anchor: 'middle' })
  + t(206, 302, '电离能锯齿状：全满/半满稳定', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + r(392, 96, 272, 116, { fill: P.amberL, rx: 14 }) + t(408, 124, '电负性', { size: 12.5, fill: P.amberD, weight: 700 }) + t(408, 152, 'F > O > N ≈ Cl > Br > I', { size: 13, fill: P.ink, weight: 600 }) + t(408, 178, '判断键的极性、元素化合价正负', { size: 11.5, fill: P.ink }) + t(408, 200, '电负性差越大，离子性越强', { size: 11.5, fill: P.sub })
  + r(392, 222, 272, 96, { fill: P.blueL, rx: 14 }) + t(408, 250, '简单离子半径比较', { size: 12.5, fill: P.blueD, weight: 700 }) + t(408, 278, '层多半径大；同层核大半径小；', { size: 11.5, fill: P.ink }) + t(408, 302, '同核电子多半径大（如 Cl⁻>Na⁺）', { size: 11.5, fill: P.ink })
  + t(360, 352, 'Al³⁺ < Mg²⁺ < Na⁺ < F⁻ < O²⁻；K⁺ > Na⁺ > Li⁺（同主族离子）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-vsepr-hybridization', P.violet, { title: 'VSEPR 模型、杂化轨道与分子空间结构', caption: '价层电子对数 = σ 键电子对数 + 孤电子对数；2→sp、3→sp²、4→sp³；孤对斥力 > 双键/三键 > 单键' },
  frame(36, 78, 648, 286)
  + r(56, 96, 224, 176, { fill: P.violetL, rx: 14 }) + t(72, 124, '价层电子对数计算', { size: 12.5, fill: P.violetD, weight: 700 })
  + t(72, 156, 'n = σ键数 + 孤对数', { size: 13, fill: P.ink, weight: 600 }) + t(72, 184, '孤对数 = (a − x·b) / 2', { size: 12, fill: P.ink }) + t(72, 214, '例 NH3：3 + 1 = 4', { size: 12, fill: P.ink }) + t(72, 240, '→ sp³ 杂化，三角锥形', { size: 12, fill: P.coral, weight: 600 })
  + [[310, '直线形', 'CO2', 'sp'], [420, '平面三角形', 'BF3', 'sp²'], [530, '四面体', 'CH4', 'sp³'], [610, '三角锥/角形', 'NH3/H2O', 'sp³']].map(([x, name, ex, hy], idx) => {
    if (idx === 0) return '';
    return '';
  }).join('')
  + r(300, 96, 356, 176, { fill: P.blueL, rx: 14 }) + t(316, 124, '常见构型速记', { size: 12.5, fill: P.blueD, weight: 700 })
  + t(316, 152, '2 对：直线形（CO2、BeCl2），sp', { size: 12, fill: P.ink }) + t(316, 176, '3 对：平面三角形（BF3、SO3），sp²', { size: 12, fill: P.ink }) + t(316, 200, '4 对：四面体（CH4，109°28′），sp³', { size: 12, fill: P.ink }) + t(316, 224, '4 对含 1 孤对：三角锥（NH3，107°）', { size: 12, fill: P.ink }) + t(316, 248, '4 对含 2 孤对：角形（H2O，105°）', { size: 12, fill: P.ink })
  + r(56, 288, 600, 48, { fill: P.greenL, rx: 12 }) + t(72, 317, '键角大小：孤对电子斥力 > 双键/三键 > 单键 → CH4 > NH3 > H2O；等电子体（N2 与 CO）结构相似', { size: 11.5, fill: P.ink, weight: 600 })
  + t(360, 356, 'VSEPR 模型描述电子对的空间构型，分子空间结构描述原子的排布（NH3：VSEPR 四面体，分子三角锥形）', { size: 11, fill: P.sub, anchor: 'middle' })
);

put('kp-molecular-polarity', P.green, { title: '分子极性、分子间作用力与氢键', caption: '极性键是否形成极性分子看空间对称；氢键（N/O/F—H…N/O/F）使熔沸点反常升高（H2O>H2S、HF>HCl）' },
  frame(36, 78, 648, 286)
  + r(56, 96, 280, 110, { fill: P.greenL, rx: 14 }) + t(72, 124, '非极性分子（对称抵消）', { size: 12.5, fill: P.greenD, weight: 700 }) + t(72, 156, 'CO2：O=C=O 直线形 → 非极性', { size: 12, fill: P.ink }) + t(72, 184, 'CH4：正四面体 → 非极性', { size: 12, fill: P.ink })
  + r(356, 96, 308, 110, { fill: P.coralL, rx: 14 }) + t(372, 124, '极性分子（正负中心不重合）', { size: 12.5, fill: P.coral, weight: 700 }) + t(372, 156, 'H2O：V 形（角形）→ 极性', { size: 12, fill: P.ink }) + t(372, 184, 'NH3：三角锥形 → 极性', { size: 12, fill: P.ink })
  + r(56, 220, 608, 100, { fill: P.blueL, rx: 14 }) + t(72, 248, '氢键（一种特殊的分子间作用力）', { size: 12.5, fill: P.blueD, weight: 700 })
  + t(72, 278, '形成条件：N、O、F 与 H 相连，且另有 N/O/F 提供孤对电子', { size: 12, fill: P.ink }) + t(72, 304, '影响：熔沸点升高（H2O 100℃ > H2S；HF > HCl；NH3 > PH3）；溶解度增大；醇与水互溶', { size: 12, fill: P.ink })
  + t(360, 350, '范德华力：相对分子质量越大、分子极性越强，范德华力越大 → 烷烃熔沸点随碳数增大而升高', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-coordination', P.violet, { title: '配位键与配合物', caption: '一方提供孤电子对、另一方提供空轨道；内界稳定、外界可电离；[Cu(NH3)4]²⁺ 深蓝、[Fe(SCN)]²⁺ 红、[FeF6]³⁻ 无色' },
  frame(36, 78, 648, 286)
  + c(230, 188, 34, { fill: P.blueL, stroke: P.blue, sw: 2.2 }) + t(230, 195, 'Cu²⁺', { size: 16, fill: P.blueD, anchor: 'middle', weight: 700 })
  + [[110, 112, 'NH3'], [350, 112, 'NH3'], [110, 264, 'NH3'], [350, 264, 'NH3']].map(([x, y, l]) => c(x, y, 26, { fill: P.violetL, stroke: P.violet, sw: 1.8 }) + t(x, y + 5, l, { size: 12, fill: P.violetD, anchor: 'middle', weight: 700 }) + arrow(x + (x < 230 ? 24 : -24), y + (y < 188 ? 18 : -18), 230 + (x < 230 ? -30 : 30), 188 + (y < 188 ? -22 : 22), { stroke: P.sub, sw: 1.8, headSize: 6 })).join('')
  + r(420, 96, 244, 110, { fill: P.amberL, rx: 14 }) + t(436, 124, '组成：内界 [Cu(NH3)4]²⁺', { size: 12, fill: P.amberD, weight: 700 }) + t(436, 152, '中心离子：Cu²⁺', { size: 11.5, fill: P.ink }) + t(436, 176, '配体：NH3；配位原子：N', { size: 11.5, fill: P.ink }) + t(436, 198, '配位数：4', { size: 11.5, fill: P.ink })
  + r(420, 218, 244, 102, { fill: P.greenL, rx: 14 }) + t(436, 246, '常见配合物颜色', { size: 12, fill: P.greenD, weight: 700 }) + t(436, 272, '[Cu(NH3)4]²⁺：深蓝色', { size: 11.5, fill: P.ink }) + t(436, 294, '[Fe(SCN)]²⁺：红色（KSCN 检验 Fe³⁺）', { size: 11.5, fill: P.ink }) + t(436, 316, '[FeF6]³⁻：无色（F⁻ 掩蔽 Fe³⁺）', { size: 11.5, fill: P.ink })
  + t(360, 350, '配位键用“→”表示（由提供孤对的原子指向提供空轨道的中心原子）；配位反应用于离子检验、沉淀溶解与颜色分析', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-crystal-types', P.teal, { title: '晶体类型与常见晶体性质', caption: '分子晶体（分子间作用力）< 离子晶体（离子键）< 共价晶体（共价键）；金属晶体有自由电子，能导电' },
  frame(36, 78, 648, 286)
  + [[56, '分子晶体', '分子', '分子间作用力', '熔沸点低\n易升华', P.greenL, P.green], [208, '共价晶体', '原子', '共价键', '熔沸点很高\n硬度大', P.blueL, P.blue], [360, '离子晶体', '阴、阳离子', '离子键', '熔沸点较高\n熔融导电', P.amberL, P.amber], [512, '金属晶体', '阳离子+电子', '金属键', '导电、导热\n有延展性', P.coralL, P.coral]].map(([x, title, p1, p2, p3, fill, stroke]) =>
    r(x, 100, 140, 190, { fill, rx: 16 }) + t(x + 70, 128, title, { size: 13, fill: P.ink, anchor: 'middle', weight: 700 }) + t(x + 70, 158, '构成粒子：' + p1, { size: 10, fill: P.ink, anchor: 'middle' })
    + t(x + 70, 184, '作用力：' + p2, { size: 10, fill: P.ink, anchor: 'middle' }) + t(x + 70, 224, p3.split('\n')[0], { size: 11, fill: P.sub, anchor: 'middle' }) + t(x + 70, 248, p3.split('\n')[1] || '', { size: 11, fill: P.sub, anchor: 'middle' })
  ).join('')
  + r(56, 304, 608, 42, { fill: P.violetL, rx: 12 }) + t(72, 331, '同类型晶体比较：看粒子间作用力强弱；含氢键的分子晶体熔沸点反常升高（H2O、HF、NH3）', { size: 11.5, fill: P.ink, weight: 600 })
);

put('kp-unit-cell', P.blue, { title: '晶胞结构与晶体密度计算', caption: '均摊法：顶点 1/8、棱 1/4、面 1/2、体内 1；ρ = Z·M / (NA·a³)，注意 nm = 10⁻⁷ cm、pm = 10⁻¹⁰ cm' },
  frame(36, 78, 648, 286)
  + pathEl('M80,170 L260,170 L320,130 L140,130 Z', { stroke: P.sub, sw: 1.8, fill: P.blueL })
  + pathEl('M80,170 L80,320 L260,320 L260,170', { stroke: P.sub, sw: 1.8, fill: 'none' }) + pathEl('M260,320 L320,280 L320,130', { stroke: P.sub, sw: 1.8, fill: 'none' })
  + [[80, 170], [260, 170], [320, 130], [140, 130], [80, 320], [260, 320], [320, 280], [140, 280]].map(([x, y]) => dot(x, y, 6, P.coral)).join('')
  + dot(170, 170, 6, P.green) + dot(200, 145, 6, P.green) + dot(170, 320, 6, P.green) + dot(200, 295, 6, P.green)
  + t(96, 338, '顶点（1/8）· 棱（1/4）· 面（1/2）· 体内（1）', { size: 11, fill: P.sub })
  + r(360, 96, 296, 100, { fill: P.greenL, rx: 14 }) + t(376, 124, '均摊法', { size: 12.5, fill: P.greenD, weight: 700 }) + t(376, 152, '立方体顶点的粒子被 8 个晶胞共用', { size: 11.5, fill: P.ink }) + t(376, 176, '面心被 2 个共用，棱被 4 个共用', { size: 11.5, fill: P.ink })
  + r(360, 208, 296, 112, { fill: P.amberL, rx: 14 }) + t(376, 236, '晶体密度公式', { size: 12.5, fill: P.amberD, weight: 700 }) + t(376, 268, 'ρ = Z·M / (NA · a³)', { size: 16, fill: P.ink, weight: 700 }) + t(376, 296, 'Z：晶胞中“化学式”的个数', { size: 11.5, fill: P.ink }) + t(376, 314, 'a 为晶胞棱长，单位换算为 cm', { size: 11, fill: P.sub })
  + t(360, 357, '配位数：与某粒子最近且等距的粒子数；晶胞中粒子数比 = 化学式原子数比', { size: 11, fill: P.sub, anchor: 'middle' })
);

put('kp-crystal-structure-detail', P.amber, { title: '典型晶体结构：NaCl、金刚石、石墨与干冰', caption: 'NaCl 配位数 6；金刚石 sp³、配位数 4；石墨层内 sp² + 大 π 键、层间范德华力，能导电；干冰是分子晶体' },
  frame(36, 78, 648, 286)
  + [[56, 'NaCl 型', 'Na⁺ 与 Cl⁻ 配位数均为 6', '离子晶体', P.amberL, P.amber], [208, '金刚石', 'sp³ 杂化，配位数 4', '共价晶体', P.blueL, P.blue], [360, '石墨', '层内共价键 + 大 π 键\n层间范德华力', '混合型晶体', P.greenL, P.green], [512, '干冰 CO2', '分子间范德华力\n面心立方堆积', '分子晶体', P.violetL, P.violet]].map(([x, title, l1, l2, fill, stroke]) =>
    r(x, 100, 140, 184, { fill, rx: 16 }) + t(x + 70, 130, title, { size: 13, fill: P.ink, anchor: 'middle', weight: 700 }) + t(x + 70, 164, l1.split('\n')[0], { size: 10.5, fill: P.ink, anchor: 'middle' }) + t(x + 70, 188, l1.split('\n')[1] || '', { size: 10.5, fill: P.ink, anchor: 'middle' }) + t(x + 70, 230, l2, { size: 11.5, fill: P.sub, anchor: 'middle', weight: 600 })
  ).join('')
  + r(56, 298, 608, 48, { fill: P.coralL, rx: 12 }) + t(72, 327, '注意：石墨能导电而金刚石不能；NaCl 固体不导电、熔融或溶于水导电；干冰升华破坏分子间作用力而非共价键', { size: 11.5, fill: P.ink, weight: 600 })
);

put('kp-organic-structure', P.violet, { title: '有机物的分类、命名与同分异构', caption: '官能团决定性质；命名：最长主链、离支链近端编号、位次最小；同分异构：碳链、位置、官能团、顺反、手性' },
  frame(36, 78, 648, 286)
  + r(56, 96, 290, 100, { fill: P.violetL, rx: 14 }) + t(72, 124, '常见官能团', { size: 12.5, fill: P.violetD, weight: 700 })
  + t(72, 154, '—OH（羟基）　—CHO（醛基）　—COOH（羧基）', { size: 11.5, fill: P.ink }) + t(72, 180, '—X（卤素）　—COO—（酯基）　—NH2（氨基）', { size: 11.5, fill: P.ink })
  + r(56, 210, 290, 110, { fill: P.blueL, rx: 14 }) + t(72, 238, '系统命名三步', { size: 12.5, fill: P.blueD, weight: 700 }) + t(72, 266, '① 选最长碳链为主链', { size: 12, fill: P.ink }) + t(72, 290, '② 从离支链近的一端编号', { size: 12, fill: P.ink }) + t(72, 312, '③ 取代基位次最小、同基合并', { size: 12, fill: P.ink })
  + r(366, 96, 286, 224, { fill: P.greenL, rx: 14 }) + t(382, 124, '同分异构类型', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(382, 154, '① 碳链异构：正丁烷 / 异丁烷', { size: 12, fill: P.ink }) + t(382, 180, '② 位置异构：1-丁烯 / 2-丁烯', { size: 12, fill: P.ink }) + t(382, 206, '③ 官能团异构：烯 / 环、醛 / 酮、酸 / 酯', { size: 12, fill: P.ink }) + t(382, 232, '④ 顺反异构：双键两端各基团不同', { size: 12, fill: P.ink }) + t(382, 258, '⑤ 手性异构：手性碳连 4 个不同基团', { size: 12, fill: P.ink }) + t(382, 292, '不饱和度 Ω = (2C + 2 − H − X) / 2', { size: 11.5, fill: P.coral, weight: 600 })
  + t(360, 350, '常见陷阱：苯环上“邻/间/对”与“等效氢”；限定条件（能水解/能发生银镜/核磁几组峰）先定官能团再数异构', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-organic-research', P.teal, { title: '研究有机物的一般方法：分离提纯与波谱', caption: '质谱测相对分子质量；红外看官能团；核磁共振氢谱看等效氢种类与面积比；X 射线衍射测空间结构' },
  frame(36, 78, 648, 286)
  + r(56, 96, 608, 52, { fill: P.tealL, rx: 12 }) + t(360, 128, '分离提纯：重结晶（溶解度差异）· 蒸馏（沸点差异）· 萃取分液 · 柱色谱', { size: 12.5, fill: P.teal, anchor: 'middle', weight: 600 })
  + [[56, '质谱 MS', '相对分子质量\n与碎片离子'], [208, '红外 IR', '化学键/官能团\n（如 O—H、C=O）'], [360, '核磁 ¹H-NMR', '等效氢种类\n与面积比'], [512, 'X 射线衍射', '空间结构\n与手性']].map(([x, title, body], i) =>
    r(x, 166, 140, 140, { fill: [P.blueL, P.amberL, P.greenL, P.violetL][i], rx: 16 }) + t(x + 70, 196, title, { size: 12.5, fill: P.ink, anchor: 'middle', weight: 700 }) + t(x + 70, 236, body.split('\n')[0], { size: 11, fill: P.ink, anchor: 'middle' }) + t(x + 70, 260, body.split('\n')[1], { size: 11, fill: P.ink, anchor: 'middle' })
  ).join('')
  + r(56, 318, 608, 36, { fill: P.greenL, rx: 10 }) + t(72, 342, '例：乙醇 CH3CH2OH 的 ¹H-NMR 有 3 组峰，面积比 3:2:1 → 三种等效氢', { size: 11.5, fill: P.ink, weight: 600 })
);

put('kp-alkane', P.green, { title: '烷烃的结构与性质', caption: '碳原子 sp³ 杂化、四面体、单键可旋转；化学性质稳定，光照下发生取代；随碳数增多熔沸点升高' },
  frame(36, 78, 648, 286)
  + c(160, 190, 40, { fill: P.greenL, stroke: P.green, sw: 2 }) + t(160, 197, 'C', { size: 18, fill: P.ink, anchor: 'middle', weight: 700 })
  + [[160, 112], [160, 268], [88, 154], [232, 234]].map(([x, y]) => c(x, y, 20, { fill: P.blueL, stroke: P.blue, sw: 1.6 }) + t(x, y + 5, 'H', { size: 12, fill: P.blueD, anchor: 'middle', weight: 700 }) + ln(160, 190, x, y, { stroke: P.sub, sw: 2.4 })).join('')
  + t(160, 314, '甲烷：正四面体（键角 109°28′）', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 })
  + r(330, 96, 322, 106, { fill: P.amberL, rx: 14 }) + t(346, 124, '取代反应（光照，产物混合）', { size: 12.5, fill: P.amberD, weight: 700 }) + t(346, 156, 'CH4 + Cl2 —光照→ CH3Cl + HCl', { size: 13, fill: P.ink, weight: 600 }) + t(346, 184, 'CH2Cl2、CHCl3、CCl4 继续生成', { size: 11.5, fill: P.sub })
  + r(330, 212, 322, 100, { fill: P.blueL, rx: 14 }) + t(346, 240, '同系物与物理性质', { size: 12.5, fill: P.blueD, weight: 700 }) + t(346, 268, '差一个或若干个 CH2；C 数越多', { size: 11.5, fill: P.ink }) + t(346, 292, '熔沸点越高、密度增大（相对水）', { size: 11.5, fill: P.ink })
  + t(360, 350, '常见同分异构：丁烷 2 种、戊烷 3 种、己烷 5 种；常温下 C1–C4 为气体', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-alkene', P.blue, { title: '烯烃与二烯烃：碳碳双键的性质', caption: 'C=C 含 1 个 σ 键 + 1 个 π 键（π 键易断）；加成（Br2、H2、HX、H2O）、加聚、氧化；注意顺反异构' },
  frame(36, 78, 648, 286)
  + r(56, 96, 290, 100, { fill: P.blueL, rx: 14 }) + t(72, 126, '加成反应（使溴水褪色）', { size: 12.5, fill: P.blueD, weight: 700 }) + t(72, 158, 'CH2=CH2 + Br2 → CH2Br—CH2Br', { size: 13, fill: P.ink, weight: 600 }) + t(72, 184, 'CH2=CH2 + H2O —催化剂/加热加压→ C2H5OH', { size: 11, fill: P.sub })
  + r(366, 96, 298, 100, { fill: P.greenL, rx: 14 }) + t(382, 126, '加聚反应（高分子材料）', { size: 12.5, fill: P.greenD, weight: 700 }) + t(382, 158, 'n CH2=CH2 —催化剂→ [—CH2—CH2—]n', { size: 13, fill: P.ink, weight: 600 }) + t(382, 184, '单体含 C=C / C≡C，产物只有高聚物', { size: 11, fill: P.sub })
  + r(56, 212, 290, 100, { fill: P.coralL, rx: 14 }) + t(72, 242, '氧化反应', { size: 12.5, fill: P.coral, weight: 700 }) + t(72, 272, '使酸性 KMnO4 溶液褪色（被氧化）', { size: 12, fill: P.ink }) + t(72, 298, '燃烧：C2H4 + 3O2 → 2CO2 + 2H2O', { size: 11.5, fill: P.sub })
  + r(366, 212, 298, 100, { fill: P.amberL, rx: 14 }) + t(382, 242, '顺反异构与共轭二烯', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 272, '双键两端各连不同基团 → 有顺反异构', { size: 11.5, fill: P.ink }) + t(382, 298, '1,3-丁二烯：1,2-加成 / 1,4-加成', { size: 11.5, fill: P.ink })
  + t(360, 350, '鉴别：乙烯使溴水、酸性 KMnO4 都褪色；甲烷不褪色（光照与 Cl2 取代需特定条件）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-alkyne', P.amber, { title: '炔烃与乙炔的制备、性质', caption: 'C≡C 为直线形（sp 杂化）；CaC2 + 2H2O → Ca(OH)2 + C2H2↑；用饱和食盐水减缓反应、CuSO4 溶液除 H2S/PH3' },
  frame(36, 78, 648, 286)
  + r(56, 96, 260, 122, { fill: P.amberL, rx: 14 }) + t(72, 124, '乙炔实验室制备', { size: 12.5, fill: P.amberD, weight: 700 }) + t(72, 154, 'CaC2 + 2H2O → Ca(OH)2 + C2H2↑', { size: 12.5, fill: P.ink, weight: 600 }) + t(72, 180, '饱和食盐水减缓反应速率', { size: 11.5, fill: P.sub }) + t(72, 204, 'CuSO4 溶液除 H2S、PH3 杂质', { size: 11.5, fill: P.sub })
  + r(336, 96, 328, 122, { fill: P.blueL, rx: 14 }) + t(352, 124, '乙炔性质', { size: 12.5, fill: P.blueD, weight: 700 }) + t(352, 154, '直线形：H—C≡C—H（sp 杂化）', { size: 12, fill: P.ink }) + t(352, 180, '加成：使溴水褪色；加聚：聚乙炔', { size: 12, fill: P.ink }) + t(352, 204, '氧化：使酸性 KMnO4 溶液褪色', { size: 12, fill: P.ink })
  + r(56, 234, 608, 84, { fill: P.greenL, rx: 14 }) + t(72, 262, '实验装置要点', { size: 12.5, fill: P.greenD, weight: 700 })
  + tube(80, 270, 34, 44, P.amberL) + arrow(120, 286, 156, 286, { stroke: P.sub, sw: 1.8, headSize: 6 }) + beaker(160, 276, 60, 38, P.blueL, '') + arrow(224, 286, 256, 286, { stroke: P.sub, sw: 1.8, headSize: 6 }) + beaker(260, 276, 60, 38, P.greenL, '')
  + t(336, 288, '发生（电石+饱和食盐水）→ CuSO4 除杂 → 收集/性质检验（排水法）', { size: 11.5, fill: P.ink }) + t(336, 308, '点燃前必须验纯；尾气需处理防污染', { size: 11, fill: P.sub })
  + t(360, 350, '炔烃使溴水与酸性 KMnO4 均褪色；乙炔与乙烯可用溴水/酸性 KMnO4 之外的燃烧现象辅助区分', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-aromatic', P.violet, { title: '芳香烃：苯的结构与性质', caption: '苯为平面正六边形，6 个 p 电子形成大 π 键；易取代（溴代 FeBr3、硝化浓硫酸/浓硝酸加热）难加成；甲苯侧链可被氧化' },
  frame(36, 78, 648, 286)
  + c(150, 190, 56, { fill: P.violetL, stroke: P.violet, sw: 2.6 }) + c(150, 190, 34, { stroke: P.violet, sw: 2, dash: '4 3' }) + t(150, 197, '大 π 键', { size: 12, fill: P.violetD, anchor: 'middle', weight: 700 })
  + t(150, 290, '苯：平面正六边形，键长介于单双键之间', { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 })
  + r(300, 96, 352, 100, { fill: P.amberL, rx: 14 }) + t(316, 124, '取代反应（易）', { size: 12.5, fill: P.amberD, weight: 700 }) + t(316, 154, '溴代：C6H6 + Br2 —FeBr3→ C6H5Br + HBr', { size: 11.5, fill: P.ink }) + t(316, 180, '硝化：C6H6 + HNO3 —浓硫酸/Δ→ C6H5NO2 + H2O', { size: 11, fill: P.ink })
  + r(300, 212, 352, 100, { fill: P.greenL, rx: 14 }) + t(316, 240, '加成反应（难）与侧链氧化', { size: 12.5, fill: P.greenD, weight: 700 }) + t(316, 270, '苯 + 3H2 —Ni/Δ→ 环己烷', { size: 11.5, fill: P.ink }) + t(316, 296, '甲苯使酸性 KMnO4 褪色（—CH3 被氧化为 —COOH）', { size: 11, fill: P.ink })
  + r(56, 314, 596, 42, { fill: P.blueL, rx: 12 }) + t(72, 341, '苯不能使溴水或酸性 KMnO4 溶液褪色；甲苯光照下侧链取代、FeBr3 催化下苯环取代', { size: 11.5, fill: P.ink, weight: 600 })
);

put('kp-haloalkane', P.blue, { title: '卤代烃：水解与消去，有机物转化的桥梁', caption: '水解：NaOH 水溶液、加热，生成醇；消去：NaOH 醇溶液、加热，生成烯；检验卤素先水解、再加稀 HNO3 酸化、加 AgNO3' },
  frame(36, 78, 648, 286)
  + c(360, 118, 40, { fill: P.blueL, stroke: P.blue, sw: 2.2 }) + t(360, 125, 'R—X', { size: 17, fill: P.blueD, anchor: 'middle', weight: 700 })
  + arrow(304, 150, 190, 236, { stroke: P.green, sw: 2.2, headSize: 8 }) + t(176, 188, 'NaOH 水溶液 / Δ', { size: 12, fill: P.greenD, weight: 600 })
  + arrow(416, 150, 530, 236, { stroke: P.amber, sw: 2.2, headSize: 8 }) + t(446, 188, 'NaOH 醇溶液 / Δ', { size: 12, fill: P.amberD, weight: 600 })
  + box(56, 250, 210, 56, '水解 → 醇（R—OH）\n取代反应', { fill: P.greenL, stroke: P.green, size: 12 })
  + box(284, 250, 206, 56, '消去 → 烯（C=C）\n需 β-H', { fill: P.amberL, stroke: P.amber, size: 12 })
  + box(512, 250, 152, 56, '检验卤素\n酸化后加 AgNO3', { fill: P.coralL, stroke: P.coral, size: 11.5 })
  + t(360, 344, '卤代烃在有机合成中起“桥梁”作用：烷/烯 → 卤代烃 → 醇/醛/酸/酯；检验卤素必须先用稀硝酸中和 OH⁻', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-alcohol-phenol', P.green, { title: '醇与酚：羟基的不同“性格”', caption: '醇：与 Na 置换、消去成烯、催化氧化成醛/酮、酯化；酚：弱酸性、苯环邻对位取代、FeCl3 显紫色、易氧化' },
  frame(36, 78, 648, 286)
  + r(56, 96, 290, 224, { fill: P.greenL, rx: 14 }) + t(72, 124, '醇（以乙醇为例）', { size: 13, fill: P.greenD, weight: 700 })
  + t(72, 154, '① 与 Na：2CH3CH2OH + 2Na → 2CH3CH2ONa + H2↑', { size: 11, fill: P.ink }) + t(72, 180, '② 消去：浓硫酸 170 ℃ → 乙烯', { size: 11.5, fill: P.ink }) + t(72, 206, '③ 催化氧化：→ 乙醛（邻碳有 H）', { size: 11.5, fill: P.ink }) + t(72, 232, '④ 酯化：与乙酸生成乙酸乙酯', { size: 11.5, fill: P.ink }) + t(72, 264, '与 Na2CO3 不反应；不能使紫色石蕊变红', { size: 11, fill: P.sub }) + t(72, 292, 'CH3CH2OH —Cu/Δ→ CH3CHO —O2→ CH3COOH', { size: 11, fill: P.blueD, weight: 600 })
  + r(366, 96, 298, 224, { fill: P.amberL, rx: 14 }) + t(382, 124, '酚（以苯酚为例）', { size: 13, fill: P.amberD, weight: 700 })
  + t(382, 154, '① 弱酸性：C6H5OH + NaOH → C6H5ONa + H2O', { size: 11, fill: P.ink }) + t(382, 180, '苯酚钠 + CO2 + H2O → 苯酚 + NaHCO3', { size: 11, fill: P.ink }) + t(382, 206, '② 取代：与浓溴水生成三溴苯酚白色沉淀', { size: 11, fill: P.ink }) + t(382, 232, '③ 显色：遇 FeCl3 溶液显紫色', { size: 11.5, fill: P.ink }) + t(382, 258, '④ 氧化：露置空气中变粉红色', { size: 11.5, fill: P.ink })
  + t(382, 292, '苯酚与 Na2CO3 反应生成 NaHCO3（不放出 CO2）', { size: 11, fill: P.coral, weight: 600 })
  + t(360, 344, '分离乙醇与苯酚：分馏（沸点差异）或先加 NaOH 蒸馏乙醇、再向残液通 CO2 回收苯酚', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-aldehyde-ketone', P.amber, { title: '醛与酮：醛基的氧化与还原', caption: '醛基可被银氨溶液（银镜）、新制 Cu(OH)2（砖红 Cu2O）氧化，也能被 H2 还原为醇；甲醛相当于含两个醛基' },
  frame(36, 78, 648, 286)
  + c(180, 168, 44, { fill: P.amberL, stroke: P.amber, sw: 2.2 }) + t(180, 175, '—CHO', { size: 18, fill: P.ink, anchor: 'middle', weight: 700 })
  + r(56, 244, 284, 86, { fill: P.blueL, rx: 14 }) + t(72, 268, '银氨溶液（水浴加热）', { size: 12, fill: P.blueD, weight: 700 }) + t(72, 292, 'CH3CHO + 2Ag(NH3)2OH →', { size: 10, fill: P.ink }) + t(72, 314, 'CH3COONH4 + 2Ag↓ + 3NH3 + H2O', { size: 10, fill: P.ink })
  + r(356, 244, 308, 86, { fill: P.coralL, rx: 14 }) + t(372, 268, '新制 Cu(OH)2（加热至沸腾）', { size: 12, fill: P.coral, weight: 700 }) + t(372, 292, 'CH3CHO + 2Cu(OH)2 + NaOH →', { size: 10, fill: P.ink }) + t(372, 314, 'CH3COONa + Cu2O↓ + 3H2O', { size: 10, fill: P.ink })
  + arrow(128, 200, 90, 242, { stroke: P.sub, sw: 1.8, headSize: 7 }) + arrow(180, 212, 180, 240, { stroke: P.sub, sw: 1.8, headSize: 7 }) + arrow(232, 200, 300, 242, { stroke: P.sub, sw: 1.8, headSize: 7 })
  + r(360, 96, 304, 100, { fill: P.greenL, rx: 14 }) + t(376, 124, '还原与区分', { size: 12.5, fill: P.greenD, weight: 700 }) + t(376, 154, '加 H2（Ni/Δ）→ 醇；醛与酮都能', { size: 11.5, fill: P.ink }) + t(376, 180, '醛能银镜/砖红，酮不能 → 鉴别', { size: 11.5, fill: P.ink })
  + r(56, 96, 262, 100, { fill: P.violetL, rx: 14 }) + t(72, 124, '甲醛 HCHO 特殊', { size: 12.5, fill: P.violetD, weight: 700 }) + t(72, 154, '相当于含 2 个醛基', { size: 12, fill: P.ink }) + t(72, 180, '1 mol HCHO 可生成 4 mol Ag', { size: 12, fill: P.coral, weight: 600 })
  + t(360, 352, '银氨溶液现配现用、碱性且水浴加热；新制 Cu(OH)2 需 NaOH 过量、加热煮沸', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-carboxylic-acid', P.coral, { title: '羧酸、酯与油脂', caption: '羧酸酸性强于碳酸；酯化：酸脱羟基、醇脱氢（浓硫酸催化可逆）；酯水解：酸性可逆、碱性皂化不可逆' },
  frame(36, 78, 648, 286)
  + r(56, 96, 608, 76, { fill: P.coralL, rx: 14 }) + t(72, 124, '酯化反应机理：酸脱羟基，醇脱氢', { size: 12.5, fill: P.coral, weight: 700 }) + t(72, 154, 'CH3COOH + C2H5OH ⇌ CH3COOC2H5 + H2O（浓硫酸、加热；用饱和 Na2CO3 吸收除杂）', { size: 11.5, fill: P.ink })
  + r(56, 184, 290, 100, { fill: P.greenL, rx: 14 }) + t(72, 212, '酯的水解', { size: 12.5, fill: P.greenD, weight: 700 }) + t(72, 240, '酸性：可逆，生成酸 + 醇', { size: 12, fill: P.ink }) + t(72, 266, '碱性：不可逆（皂化），生成羧酸盐 + 醇', { size: 12, fill: P.ink })
  + r(366, 184, 298, 100, { fill: P.amberL, rx: 14 }) + t(382, 212, '羧酸酸性', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 240, '酸性：乙酸 > 碳酸（与 Na2CO3 放出 CO2）', { size: 11.5, fill: P.ink }) + t(382, 266, '甲酸含醛基，能发生银镜反应', { size: 11.5, fill: P.ink })
  + r(56, 298, 608, 44, { fill: P.blueL, rx: 12 }) + t(72, 326, '油脂 = 高级脂肪酸甘油酯（不属于高分子）；硬脂酸甘油酯碱性水解制肥皂；植物油含不饱和键，氢化变固体脂肪', { size: 11.5, fill: P.ink, weight: 600 })
);

put('kp-bio-macromolecule', P.green, { title: '糖类、蛋白质与核酸', caption: '单糖（葡萄糖/果糖）→ 二糖（蔗糖/麦芽糖）→ 多糖（淀粉/纤维素）；蛋白质由氨基酸脱水缩合，盐析可逆、变性不可逆' },
  frame(36, 78, 648, 286)
  + [[56, '糖类', '单糖：葡萄糖、果糖', '二糖：蔗糖、麦芽糖', '多糖：淀粉、纤维素\n水解最终得葡萄糖', P.amberL, P.amber], [260, '蛋白质', '氨基酸脱水缩合\n形成肽键 —CO—NH—', '两性；盐析可逆\n变性不可逆', '水解最终得氨基酸', P.blueL, P.blue], [464, '核酸', '磷酸 + 戊糖 + 碱基', 'DNA / RNA', '生物大分子\n携带遗传信息', P.violetL, P.violet]].map(([x, title, l1, l2, l3, fill, stroke]) =>
    r(x, 100, 190, 196, { fill, rx: 16 }) + t(x + 95, 130, title, { size: 13, fill: P.ink, anchor: 'middle', weight: 700 })
    + t(x + 95, 164, l1.split('\n')[0], { size: 11.5, fill: P.ink, anchor: 'middle' }) + t(x + 95, 184, l1.split('\n')[1] || '', { size: 11, fill: P.sub, anchor: 'middle' })
    + t(x + 95, 216, l2.split('\n')[0], { size: 11, fill: P.ink, anchor: 'middle' }) + t(x + 95, 236, l2.split('\n')[1] || '', { size: 11, fill: P.sub, anchor: 'middle' })
    + t(x + 95, 270, l3.split('\n')[0], { size: 11, fill: P.blueD, anchor: 'middle', weight: 600 }) + t(x + 95, 288, l3.split('\n')[1] || '', { size: 10.5, fill: P.sub, anchor: 'middle' })
  ).join('')
  + t(360, 330, '易错：单糖、二糖、油脂都不是高分子；蛋白质变性（强酸/强碱/重金属/加热）不可逆，盐析（浓盐溶液）可逆', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + t(360, 356, '检验：淀粉遇碘变蓝；葡萄糖用银氨溶液或新制 Cu(OH)2；蛋白质遇浓硝酸变黄（含苯环的氨基酸）', { size: 11, fill: P.sub, anchor: 'middle' })
);

put('kp-polymer', P.violet, { title: '合成高分子：加聚与缩聚', caption: '加聚：单体含 C=C/C≡C，产物只有高聚物；缩聚：单体含双官能团，产物为高聚物 + 小分子；找单体看主链与官能团' },
  frame(36, 78, 648, 286)
  + r(56, 96, 290, 112, { fill: P.greenL, rx: 14 }) + t(72, 124, '加聚反应', { size: 12.5, fill: P.greenD, weight: 700 }) + t(72, 154, 'n CH2=CH2 → [—CH2—CH2—]n', { size: 13, fill: P.ink, weight: 600 }) + t(72, 180, '单体：CH2=CH2；链节：—CH2—CH2—', { size: 11, fill: P.sub })
  + r(366, 96, 298, 112, { fill: P.amberL, rx: 14 }) + t(382, 124, '缩聚反应', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 154, 'n HO—R—OH + n HOOC—R′—COOH', { size: 12, fill: P.ink, weight: 600 }) + t(382, 180, '→ [—O—R—OOC—R′—CO—]n + 2n H2O', { size: 11.5, fill: P.ink })
  + r(56, 224, 290, 110, { fill: P.blueL, rx: 14 }) + t(72, 252, '由高聚物找单体', { size: 12.5, fill: P.blueD, weight: 700 }) + t(72, 280, '主链有双键 → 二烯型加聚', { size: 11.5, fill: P.ink }) + t(72, 304, '链节有酯/酰胺键 → 缩聚型', { size: 11.5, fill: P.ink }) + t(72, 324, '“破键成双键”逆推加聚单体', { size: 11, fill: P.sub })
  + r(366, 224, 298, 110, { fill: P.coralL, rx: 14 }) + t(382, 252, '可降解高分子', { size: 12.5, fill: P.coral, weight: 700 }) + t(382, 280, 'PLA、PBAT 含酯键 → 水解降解', { size: 11.5, fill: P.ink }) + t(382, 304, '注意区分“碳碳键断裂”与“酯键水解”', { size: 11.5, fill: P.ink })
  + t(360, 356, '常见塑料：聚乙烯 PE、聚氯乙烯 PVC、聚苯乙烯 PS；合成纤维与橡胶；白色污染与循环利用', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-organic-synthesis', P.blue, { title: '有机合成路线的设计与分析：转化网络与逆合成', caption: '官能团转化：烯 ↔ 卤代烃 ↔ 醇 → 醛 → 酸 → 酯；逆合成从目标倒推；注意保护基、反应条件与信息迁移' },
  frame(36, 78, 648, 286)
  + box(58, 100, 92, 38, '烯 C=C', { fill: P.blueL, stroke: P.blue, size: 12 })
  + box(176, 100, 104, 38, '卤代烃 R—X', { fill: P.amberL, stroke: P.amber, size: 12 })
  + box(306, 100, 92, 38, '醇 R—OH', { fill: P.greenL, stroke: P.green, size: 12 })
  + box(424, 100, 100, 38, '醛 R—CHO', { fill: P.coralL, stroke: P.coral, size: 12 })
  + box(550, 100, 106, 38, '酸 R—COOH', { fill: P.violetL, stroke: P.violet, size: 12 })
  + arrow(152, 119, 174, 119, { stroke: P.sub, sw: 1.8, headSize: 6 }) + arrow(282, 119, 304, 119, { stroke: P.sub, sw: 1.8, headSize: 6 }) + arrow(400, 119, 422, 119, { stroke: P.sub, sw: 1.8, headSize: 6 }) + arrow(526, 119, 548, 119, { stroke: P.sub, sw: 1.8, headSize: 6 })
  + t(96, 164, 'HX/加成', { size: 10, fill: P.sub }) + t(244, 164, 'NaOH/水', { size: 10, fill: P.sub }) + t(354, 164, '催化氧化', { size: 10, fill: P.sub }) + t(472, 164, '氧化', { size: 10, fill: P.sub })
  + box(500, 196, 156, 38, '酯 RCOOR′', { fill: P.tealL, stroke: P.teal, size: 12 }) + arrow(600, 140, 606, 194, { stroke: P.sub, sw: 1.8, headSize: 6 })
  + t(596, 176, '+ 醇 / 酯化', { size: 10, fill: P.sub, anchor: 'middle' })
  + r(56, 244, 290, 94, { fill: P.greenL, rx: 14 }) + t(72, 272, '逆合成分析', { size: 12.5, fill: P.greenD, weight: 700 }) + t(72, 298, '目标分子 ← 官能团来源 ← 碳骨架构建', { size: 11.5, fill: P.ink }) + t(72, 322, '先断键看产物，再补保护基与条件', { size: 11, fill: P.sub })
  + r(366, 244, 298, 94, { fill: P.amberL, rx: 14 }) + t(382, 272, '关键提醒', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 298, '酚羟基易氧化 → 先保护；氨基易氧化 → 乙酰化', { size: 11.5, fill: P.ink }) + t(382, 322, '信息给予反应：照抄断键/成键模式并迁移', { size: 11, fill: P.sub })
  + t(360, 356, '答题四件套：官能团名称 → 反应类型 → 方程式（条件） → 同分异构/路线设计', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-organic-spectroscopy', P.teal, { title: '有机结构推断与波谱综合', caption: '综合推断四看：分子式算不饱和度 → 红外定官能团 → 核磁定氢的种类与数目 → 反应条件定反应类型' },
  frame(36, 78, 648, 286)
  + r(56, 96, 290, 208, { fill: P.blueL, rx: 14 }) + t(72, 124, '¹H-NMR 示意（乙醇）', { size: 12.5, fill: P.blueD, weight: 700 })
  + ln(90, 280, 320, 280, { stroke: P.sub, sw: 1.8 }) + t(208, 300, '化学位移 δ', { size: 10.5, fill: P.sub, anchor: 'middle' })
  + [[112, 62, '—CH3', '3'], [176, 40, '—CH2—', '2'], [262, 22, '—OH', '1']].map(([x, h, l, n]) => ln(x, 280, x, 280 - h, { stroke: P.coral, sw: 4 }) + t(x, 272 - h, l, { size: 11, fill: P.ink, anchor: 'middle', weight: 600 }) + t(x, 290, n + 'H', { size: 10.5, fill: P.sub, anchor: 'middle' })).join('')
  + r(366, 96, 298, 208, { fill: P.greenL, rx: 14 }) + t(382, 124, '波谱信息速查', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(382, 156, '质谱：最大质荷比 → 相对分子质量 M', { size: 11.5, fill: P.ink }) + t(382, 184, '红外：O—H 宽峰、C=O ~1700 cm⁻¹', { size: 11.5, fill: P.ink }) + t(382, 212, '核磁：几组峰 = 几种等效氢；面积比 = H 数比', { size: 11.5, fill: P.ink }) + t(382, 240, '邻碳氢裂分：n+1 规律（了解）', { size: 11.5, fill: P.ink }) + t(382, 272, '不饱和度：Ω = (2C+2−H−X)/2', { size: 12, fill: P.coral, weight: 600 })
  + t(360, 338, '例：C2H6O 的 Ω=0；核磁 3 组峰（3:2:1）→ CH3CH2OH；若 1 组峰（6H）→ CH3OCH3', { size: 11.5, fill: P.sub, anchor: 'middle' })
  + t(360, 362, '苯环二取代：邻/间/对位异构体数 3 种；三取代先定“•”位置再数', { size: 11, fill: P.sub, anchor: 'middle' })
);

// ======================= 高三（8） =======================
put('kp-inorganic-comp', P.blue, { title: '无机元素化合物综合：价—类二维图与框图推断', caption: '同种元素按化合价与类别建二维转化图；抓特征颜色、沉淀、气体与特殊反应；框图推断先找“题眼”' },
  frame(36, 78, 648, 286)
  + r(56, 96, 330, 208, { fill: P.blueL, rx: 14 }) + t(72, 124, '铁元素价—类二维图', { size: 12.5, fill: P.blueD, weight: 700 })
  + t(80, 290, '单质', { size: 11, fill: P.sub }) + t(150, 290, '氧化物', { size: 11, fill: P.sub }) + t(224, 290, '氢氧化物', { size: 11, fill: P.sub }) + t(306, 290, '盐', { size: 11, fill: P.sub })
  + t(64, 266, '0', { size: 12, fill: P.ink, weight: 700 }) + t(64, 214, '+2', { size: 12, fill: P.ink, weight: 700 }) + t(64, 162, '+3', { size: 12, fill: P.ink, weight: 700 })
  + box(82, 244, 54, 30, 'Fe', { fill: P.greenL, stroke: P.green, size: 11 })
  + box(144, 194, 70, 30, 'FeO', { fill: P.amberL, stroke: P.amber, size: 11 }) + box(144, 142, 74, 30, 'Fe2O3', { fill: P.coralL, stroke: P.coral, size: 11 })
  + box(226, 194, 64, 30, 'Fe(OH)2', { fill: P.blueL, stroke: P.blue, size: 9.5 }) + box(226, 142, 64, 30, 'Fe(OH)3', { fill: P.coralL, stroke: P.coral, size: 9.5 })
  + box(304, 194, 68, 30, 'Fe2+ 盐', { fill: P.violetL, stroke: P.violet, size: 11 }) + box(304, 142, 68, 30, 'Fe3+ 盐', { fill: P.amberL, stroke: P.amber, size: 11 })
  + arrow(112, 256, 144, 214, { stroke: P.sub, sw: 1.4, headSize: 5 }) + arrow(214, 204, 226, 204, { stroke: P.sub, sw: 1.4, headSize: 5 }) + arrow(290, 204, 304, 204, { stroke: P.sub, sw: 1.4, headSize: 5 })
  + r(404, 96, 260, 208, { fill: P.amberL, rx: 14 }) + t(420, 124, '特征颜色与现象', { size: 12.5, fill: P.amberD, weight: 700 })
  + t(420, 154, 'Fe2+ 浅绿色　Fe3+ 黄色　Cu2+ 蓝色', { size: 11.5, fill: P.ink }) + t(420, 178, 'MnO4⁻ 紫红色　Fe(SCN)2+ 红色', { size: 11.5, fill: P.ink }) + t(420, 202, 'Fe(OH)2 白 → 灰绿 → 红褐', { size: 11.5, fill: P.ink }) + t(420, 226, 'Fe(OH)3 红褐色沉淀', { size: 11.5, fill: P.ink }) + t(420, 250, 'Cu(OH)2 蓝色　AgCl 白色', { size: 11.5, fill: P.ink }) + t(420, 280, '框图推断先找特征反应与唯一性', { size: 11, fill: P.coral, weight: 600 })
  + t(360, 352, '特殊反应：Fe3+ + 3SCN⁻ ⇌ Fe(SCN)3（血红色）；Fe3+ 与 I⁻ / SO2 / H2S 发生氧化还原', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-industrial-process', P.teal, { title: '化学工艺流程题：通用思路与高频设问', caption: '原料→预处理→浸出→除杂→产品；看到 Ksp 想沉淀与 pH，看到 H2O2/KMnO4 想氧化还原，看到“循环”找母液' },
  frame(36, 78, 648, 286)
  + flow(46, 100, [{ label: '原料\n粉碎/焙烧', w: 104, fill: P.tealL, stroke: P.teal }, { label: '酸浸/碱浸', w: 100, fill: P.blueL, stroke: P.blue }, { label: '净化除杂\n调 pH', w: 108, fill: P.amberL, stroke: P.amber }, { label: '分离提纯\n结晶/灼烧', w: 112, fill: P.greenL, stroke: P.green }, { label: '主产品', w: 70, fill: P.coralL, stroke: P.coral }], { gap: 18, size: 11.5, h: 46 })
  + r(46, 164, 628, 58, { fill: P.blueL, rx: 12 }) + t(62, 190, '看到什么 → 想什么：', { size: 12, fill: P.blueD, weight: 700 }) + t(190, 190, 'Ksp → 沉淀转化与 pH 范围；H2O2/NH4NO3 → 氧化/还原；母液循环 → 提高利用率；控制温度 → 防分解/防水解', { size: 11.5, fill: P.ink })
  + r(46, 236, 302, 96, { fill: P.greenL, rx: 14 }) + t(62, 264, '常见设问（答题模板）', { size: 12.5, fill: P.greenD, weight: 700 }) + t(62, 290, '① 粉碎：增大接触面积，加快反应速率', { size: 11.5, fill: P.ink }) + t(62, 314, '② 废气/尾气：吸收有毒气体，防污染', { size: 11.5, fill: P.ink })
  + r(366, 236, 308, 96, { fill: P.amberL, rx: 14 }) + t(382, 264, '关键计算', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 290, 'Ksp 与 c(OH⁻)、pH 换算；', { size: 11.5, fill: P.ink }) + t(382, 314, '电子守恒 / 关系式法求产率、纯度', { size: 11.5, fill: P.ink })
  + t(360, 358, '评价题四角度：能否达到目的、是否分离完全、是否环保安全、是否经济可循环', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-experiment-apparatus', P.blue, { title: '化学实验基本操作、仪器与装置', caption: '发生→净化（饱和食盐水、浓硫酸、CuSO4）→干燥→收集/反应→尾气处理；防倒吸；操作先后：先查气密性、再装药、后加热' },
  frame(36, 78, 648, 286)
  + flow(46, 98, [{ label: '发生装置', w: 108 }, { label: '净化除杂', w: 108, fill: P.amberL, stroke: P.amber }, { label: '干燥', w: 84 }, { label: '收集/反应', w: 110, fill: P.greenL, stroke: P.green }, { label: '尾气处理', w: 104, fill: P.coralL, stroke: P.coral }], { gap: 20, size: 12, h: 38 })
  + r(46, 158, 300, 164, { fill: P.blueL, rx: 14 }) + t(62, 186, '常用仪器', { size: 12.5, fill: P.blueD, weight: 700 })
  + tube(68, 206, 34, 76, P.blueL) + flask(126, 206, 76, 72, P.amberL) + r(228, 206, 34, 76, { fill: P.greenL, rx: 14 }) + r(286, 222, 40, 58, { fill: P.coralL, rx: 6 })
  + t(86, 316, '试管', { size: 11, fill: P.ink, anchor: 'middle' }) + t(164, 316, '锥形瓶', { size: 11, fill: P.ink, anchor: 'middle' }) + t(245, 316, '冷凝管', { size: 11, fill: P.ink, anchor: 'middle' }) + t(306, 316, '干燥管', { size: 11, fill: P.ink, anchor: 'middle' })
  + r(364, 158, 310, 164, { fill: P.greenL, rx: 14 }) + t(380, 186, '装置安全与先后', { size: 12.5, fill: P.greenD, weight: 700 })
  + t(380, 214, '① 加热前：查气密性、排尽装置内空气', { size: 11.5, fill: P.ink }) + t(380, 238, '② 停止加热：先撤导管，再熄酒精灯（防倒吸）', { size: 11.5, fill: P.ink }) + t(380, 262, '③ 防倒吸：倒扣漏斗、缓冲瓶、安全瓶', { size: 11.5, fill: P.ink }) + t(380, 286, '④ 冷凝水：下进上出；温度计水银球在支管口', { size: 11.5, fill: P.ink }) + t(380, 310, '⑤ 分液：先开上塞，再开下塞；下层从下口放出', { size: 11.5, fill: P.ink })
  + t(360, 356, '尾气处理：Cl2/SO2 用 NaOH 溶液；NH3 用倒扣漏斗防倒吸；CO 需点燃或收集', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-experiment-design', P.coral, { title: '实验方案设计与探究：控制变量与证据链', caption: '目的→假设→设计（对照/空白/控制变量）→操作→现象→结论→评价；验证性实验先排除干扰；定量看测定原理与误差' },
  frame(36, 78, 648, 286)
  + flow(46, 100, [{ label: '明确目的', w: 96 }, { label: '提出假设', w: 96, fill: P.amberL, stroke: P.amber }, { label: '设计对照', w: 96, fill: P.greenL, stroke: P.green }, { label: '实验操作', w: 96 }, { label: '现象证据', w: 96, fill: P.coralL, stroke: P.coral }, { label: '得出结论', w: 96, fill: P.violetL, stroke: P.violet }], { gap: 12, size: 11.5, h: 38 })
  + r(46, 160, 300, 162, { fill: P.blueL, rx: 14 }) + t(62, 188, '控制变量三问', { size: 12.5, fill: P.blueD, weight: 700 }) + t(62, 216, '① 改的是什么？（自变量）', { size: 12, fill: P.ink }) + t(62, 242, '② 测的是什么？（因变量）', { size: 12, fill: P.ink }) + t(62, 268, '③ 哪些必须相同？（无关变量）', { size: 12, fill: P.ink }) + t(62, 300, '空白实验 / 对照实验不能少', { size: 11.5, fill: P.coral, weight: 600 })
  + r(364, 160, 310, 162, { fill: P.amberL, rx: 14 }) + t(380, 188, '严密性检查清单', { size: 12.5, fill: P.amberD, weight: 700 }) + t(380, 216, '① 是否排除了干扰离子/空气 O2、CO2', { size: 11.5, fill: P.ink }) + t(380, 242, '② 检验顺序是否合理（如 SO4²⁻ 先加盐酸）', { size: 11.5, fill: P.ink }) + t(380, 268, '③ 现象与结论是否一一对应（唯一性）', { size: 11.5, fill: P.ink }) + t(380, 294, '④ 是否环保、安全、可重复', { size: 11.5, fill: P.ink })
  + t(360, 354, '评价题模板：该方案可行/不可行，因为……；改进建议：……（控制变量、排除干扰、增加对照）', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-experiment-data', P.green, { title: '实验数据处理、滴定计算与误差分析', caption: '平行实验取平均、离群数据舍弃；关系式法找物质的量之比；误差分析盯 V标、指示剂与终点判断' },
  frame(36, 78, 648, 286)
  + r(46, 96, 300, 100, { fill: P.blueL, rx: 14 }) + t(62, 124, '平行实验数据（示例）', { size: 12.5, fill: P.blueD, weight: 700 })
  + t(62, 152, 'V1 = 20.02 mL　V2 = 20.00 mL', { size: 12.5, fill: P.ink }) + t(62, 178, 'V3 = 19.98 mL　V4 = 21.86 mL（舍）', { size: 12.5, fill: P.ink })
  + t(62, 204, '平均 V = (20.02+20.00+19.98)/3', { size: 11.5, fill: P.greenD, weight: 600 })
  + r(364, 96, 310, 100, { fill: P.greenL, rx: 14 }) + t(380, 124, '关系式法（示例）', { size: 12.5, fill: P.greenD, weight: 700 }) + t(380, 154, '2Cu²⁺ ~ I2 ~ 2S2O3²⁻', { size: 13, fill: P.ink, weight: 600 }) + t(380, 180, 'n(Cu²⁺) = n(S2O3²⁻) = c·V', { size: 12, fill: P.ink })
  + r(46, 208, 300, 114, { fill: P.amberL, rx: 14 }) + t(62, 236, '误差判断（待测物偏高？）', { size: 12.5, fill: P.amberD, weight: 700 }) + t(62, 264, 'V标偏大 → 偏高：俯视读数、尖嘴气泡', { size: 11.5, fill: P.ink }) + t(62, 288, '待测液未润洗滴定管 → 偏低', { size: 11.5, fill: P.ink }) + t(62, 312, '指示剂变色即停 / 提前判断终点 → 偏低', { size: 11.5, fill: P.ink })
  + r(364, 208, 310, 114, { fill: P.coralL, rx: 14 }) + t(380, 236, '计算规范', { size: 12.5, fill: P.coral, weight: 700 }) + t(380, 264, '纯度 = 待测物质量 / 样品质量 × 100%', { size: 11.5, fill: P.ink }) + t(380, 288, '带单位、保留有效数字（通常 3–4 位）', { size: 11.5, fill: P.ink }) + t(380, 312, '表达式题注意样品取用量（如 25.00/500）', { size: 11.5, fill: P.ink })
  + t(360, 350, '数据处理原则：异常数据先分析原因再舍弃；至少 2–3 组有效数据取平均，不能“凑数”', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-reaction-principle-comp', P.violet, { title: '化学反应原理综合：热、速、平、电', caption: '盖斯定律求 ΔH → 速率与图像 → 三段式求转化率与 Kp → Q/K 判方向 → 电极反应式；图像先定轴、再看拐点' },
  frame(36, 78, 648, 286)
  + [[56, '热', 'ΔH：盖斯定律\n燃烧热、键能', P.coralL, P.coral], [208, '速', 'v = Δc/Δt\n活化能、控制变量', P.blueL, P.blue], [360, '平', 'K、Kp、转化率\nQ/K 判移动', P.greenL, P.green], [512, '电', '电极反应式\n电子守恒、离子迁移', P.amberL, P.amber]].map(([x, big, body, fill, stroke]) =>
    r(x, 96, 140, 140, { fill, rx: 16 }) + c(x + 70, 132, 26, { fill: '#fff', stroke, sw: 2 }) + t(x + 70, 140, big, { size: 20, fill: stroke, anchor: 'middle', weight: 700 }) + t(x + 70, 184, body.split('\n')[0], { size: 11.5, fill: P.ink, anchor: 'middle', weight: 600 }) + t(x + 70, 208, body.split('\n')[1], { size: 11, fill: P.sub, anchor: 'middle' })
  ).join('')
  + r(56, 250, 608, 70, { fill: P.violetL, rx: 14 }) + t(72, 278, '解题节奏：先拆问（每小问独立得分）→ 写表达式 → 代入数据 → 带单位；Kp 用分压，固体/纯液体不写', { size: 12, fill: P.ink, weight: 600 }) + t(72, 304, '图像题“三看”：看轴（温度/压强/投料比）、看拐点（达平衡快慢）、看平台（平衡值大小）', { size: 11.5, fill: P.sub })
  + t(360, 350, '常见失分：热化学方程式漏状态、平衡常数写错幂次、电极反应式未配平电荷、计算忘单位', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-aqueous-equilibrium-comp', P.blue, { title: '水溶液中的离子平衡综合与图像', caption: '分布系数 δ–pH：交点看 pKa；滴定曲线：起点、半等当点（pH=pKa）、等当点、突跃；比较浓度用三大守恒' },
  frame(36, 78, 648, 286)
  + axes(46, 100, 300, 180, { xl: 'pH', yl: '分布系数 δ', marks: [{ x: 276, l: 'pKa' }, { x: 176, l: '等当点' }] })
  + curve(60, 100, 270, 170, (u) => 260 - 180 / (1 + Math.exp(-(u - 0.45) * 12)), { color: P.blue, sw: 2.6 })
  + curve(60, 100, 270, 170, (u) => 80 + 180 / (1 + Math.exp(-(u - 0.45) * 12)), { color: P.coral, sw: 2.6 })
  + ln(182, 106, 182, 276, { stroke: P.sub, sw: 1.4, dash: '5 4' })
  + t(96, 224, 'HA', { size: 12, fill: P.blueD, weight: 700 }) + t(252, 224, 'A⁻', { size: 12, fill: P.coral, weight: 700 })
  + r(366, 96, 308, 104, { fill: P.greenL, rx: 14 }) + t(382, 124, '关键点速查', { size: 12.5, fill: P.greenD, weight: 700 }) + t(382, 152, '起点：算 Ka（弱酸）或 pH', { size: 11.5, fill: P.ink }) + t(382, 176, '半等当点：pH = pKa，c(HA)=c(A⁻)', { size: 11.5, fill: P.ink })
  + r(366, 212, 308, 116, { fill: P.amberL, rx: 14 }) + t(382, 240, '浓度大小比较三板斧', { size: 12.5, fill: P.amberD, weight: 700 }) + t(382, 268, '① 电荷守恒：阳离子电荷 = 阴离子电荷', { size: 11.5, fill: P.ink }) + t(382, 292, '② 物料守恒：某元素总量不变', { size: 11.5, fill: P.ink }) + t(382, 314, '③ 质子守恒：得失质子数相等', { size: 11.5, fill: P.ink })
  + t(360, 350, '注意：Kw 只随温度变；电离常数越大酸性越强；水解常数 Kh = Kw/Ka；图像中 lg c 斜率 ±1 对应电荷变化', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

put('kp-exam-strategy', P.green, { title: '规范答题与化学应考策略', caption: '化学用语规范（化学式/电子式/结构简式/方程式/条件/箭头）；文字题“因为……所以……”；先拿满基础分' },
  frame(36, 78, 648, 286)
  + r(46, 96, 300, 100, { fill: P.greenL, rx: 14 }) + t(62, 124, '90 分钟时间分配（北京卷）', { size: 12.5, fill: P.greenD, weight: 700 })
  + r(66, 146, 130, 22, { rx: 6, fill: P.blue }) + t(131, 162, '选择 25 min', { size: 10.5, fill: '#fff', anchor: 'middle', weight: 700 })
  + r(200, 146, 130, 22, { rx: 6, fill: P.amber }) + t(265, 162, '非选择 55 min', { size: 10.5, fill: '#fff', anchor: 'middle', weight: 700 })
  + t(62, 188, '留 10 分钟检查化学用语与单位', { size: 11, fill: P.sub })
  + r(364, 96, 310, 100, { fill: P.blueL, rx: 14 }) + t(380, 124, '规范书写清单', { size: 12.5, fill: P.blueD, weight: 700 }) + t(380, 150, '① 化学式/离子符号/结构简式不混用', { size: 11.5, fill: P.ink }) + t(380, 174, '② 方程式配平、标条件、↓↑ 不漏', { size: 11.5, fill: P.ink })
  + r(46, 208, 300, 114, { fill: P.amberL, rx: 14 }) + t(62, 236, '文字表述模板', { size: 12.5, fill: P.amberD, weight: 700 }) + t(62, 264, '原因类：因为……，所以平衡向……移动', { size: 11.5, fill: P.ink }) + t(62, 288, '目的类：增大接触面积，加快反应速率', { size: 11.5, fill: P.ink }) + t(62, 312, '结论类：现象 + 结论一一对应，不跳步', { size: 11.5, fill: P.ink })
  + r(364, 208, 310, 114, { fill: P.coralL, rx: 14 }) + t(380, 236, '先拿必得分', { size: 12.5, fill: P.coral, weight: 700 }) + t(380, 264, '前 10 选择 + 第15题结构 + 第17题有机', { size: 11.5, fill: P.ink }) + t(380, 288, '难题不纠缠：先写方程式与表达式拿步骤分', { size: 11.5, fill: P.ink }) + t(380, 312, '第18/19题按小问作答，每题都有基础问', { size: 11.5, fill: P.ink })
  + t(360, 352, '进考场前默念：定物质 → 定反应 → 选原理 → 规范写 → 查配平/条件/单位', { size: 11.5, fill: P.sub, anchor: 'middle' })
);

// ======================= 输出 =======================
const kg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'knowledge-graph.json'), 'utf8'));
const manifest = {};
const missing = [];
for (const k of kg.kps) {
  const d = DEFS.get(k.id);
  if (!d) { missing.push(k.id); continue; }
  const svg = d.svg;
  if (/NaN|undefined|\[object/.test(svg)) throw new Error(`SVG 内容异常：${k.id}`);
  fs.writeFileSync(path.join(OUT, `${k.id}.svg`), svg, 'utf8');
  manifest[k.id] = { title: d.caption.title, caption: d.caption.caption, accent: d.accent, file: `/diagrams/${k.id}.svg` };
}
fs.writeFileSync(path.join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
console.log(`已生成示意图：${Object.keys(manifest).length}/${kg.kps.length}`);
if (missing.length) console.log('缺少示意图的知识点：', missing.join(', '));
