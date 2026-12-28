// 由「安装包/安装说明.md」生成精美的 A4 PDF 用户手册
// 用法: node --no-warnings scripts/build-user-manual.mjs [--preview]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const INSTALL_DIR = path.resolve(ROOT, '..', '安装包');
const MD_FILE = path.join(INSTALL_DIR, '安装说明.md');
const OUT_PDF = path.join(INSTALL_DIR, '百日逆袭·高考物理 用户手册.pdf');
const OUT_HTML_DIR = path.join(ROOT, 'docs', 'manual');
const SHOTS = path.join(ROOT, 'docs', 'screenshots');
const PREVIEW = process.argv.includes('--preview');
const md = fs.readFileSync(MD_FILE, 'utf8');
const shaMatch = md.match(/SHA256[：:]\s*`?([a-f0-9]{64})`?/i);
const SHA = shaMatch ? shaMatch[1] : '';
const VERSION = (md.match(/v(\d+\.\d+\.\d+)/) || [])[1] || '1.1.0';
fs.mkdirSync(OUT_HTML_DIR, { recursive: true });
const sha256File = (f) => fs.existsSync(f) ? (() => { const b = fs.readFileSync(f); let h = 0; return b.length; })() : 0;

const img = (name) => {
  const f = path.join(SHOTS, name);
  if (!fs.existsSync(f)) return '';
  return `data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}`;
};
const images = {
  login: img('00-login.jpg'),
  today: img('01-today.jpg'),
  learn: img('02-learn-tutorial.jpg'),
  exam: img('05-exam.jpg'),
  report: img('07-report.jpg'),
  settings: img('11-settings.jpg'),
};

const icon = (d, color = '#2F7A59') => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const ICONS = {
  download: 'M12 3v12m0 0 4-4m-4 4-4-4M4 19h16',
  upload: 'M12 21V9m0 0 4 4m-4-4-4 4M4 5h16',
  shield: 'M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6l7-3z M9 12l2 2 4-4',
  refresh: 'M20 12a8 8 0 1 1-2.34-5.66M20 4v5h-5',
  check: 'M5 12l4.5 4.5L19 7',
  folder: 'M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7z',
  book: 'M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2V5z M19 17H6',
  medal: 'M8 4h8l-2 5h-4L8 4z M12 9a5 5 0 1 0 0 10 5 5 0 0 0 0-10z',
  globe: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M3 12h18 M12 3c3 3 3 15 0 18 M12 3c-3 3-3 15 0 18',
  key: 'M14 7a4 4 0 1 1-3.5 5.9L4 19.4V21h2.6l1-1v-2h2v-2l1.9-1.9A4 4 0 0 1 14 7z',
  chevron: 'M9 6l6 6-6 6',
  lock: 'M6 11h12v9H6z M9 11V8a3 3 0 0 1 6 0v3',
  clock: 'M12 7v5l3 2 M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
};

function header(no, label) {
  return `<div class="p-head">
    <div class="ph-left"><span class="brand-dot">Φ</span><span>百日逆袭 · 高考物理</span></div>
    <div class="ph-right">用户手册 <span class="sep">/</span> v${VERSION}</div>
  </div>`;
}
function footer(n, total = 8) {
  return `<div class="p-foot"><span>请与安装包一起妥善保存 · 内部资料</span><span>第 ${n} 页 <span class="sep">/</span> 共 ${total} 页</span></div>`;
}
function sectionTitle(no, title, lead, en = '') {
  return `<div class="sec-head">
    <div class="sec-no">${no}</div>
    <div class="sec-main">
      <div class="sec-title">${title}</div>
      ${lead ? `<div class="sec-lead">${lead}</div>` : ''}
    </div>
    ${en ? `<div class="sec-en">${en}</div>` : ''}
  </div>`;
}

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>百日逆袭 · 高考物理 用户手册 v${VERSION}</title>
<style>
  @page { size: A4; margin: 0; }
  * { box-sizing: border-box; }
  html, body { margin: 0; padding: 0; background: #d9d4c7; }
  body { font-family: "Microsoft YaHei UI", "Microsoft YaHei", "PingFang SC", "Noto Sans SC", sans-serif; color: #24332B; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .page { width: 794px; height: 1123px; background: #FBF8F0; position: relative; overflow: hidden; margin: 0 auto; page-break-after: always; }
  .page:last-child { page-break-after: auto; }
  .page-inner { position: absolute; left: 0; top: 0; width: 794px; height: 1123px; padding: 46px 54px 58px; display: flex; flex-direction: column; }
  .p-head { display: flex; justify-content: space-between; align-items: center; font-size: 11.5px; color: #6C7A72; letter-spacing: 0.4px; padding-bottom: 13px; border-bottom: 1px solid #E4DCC9; }
  .ph-left { display: flex; align-items: center; gap: 8px; font-weight: 700; color: #2B5B47; }
  .brand-dot { display: inline-flex; width: 24px; height: 24px; border-radius: 8px; background: #2F7A59; color: #fff; align-items: center; justify-content: center; font-size: 14px; font-weight: 800; }
  .ph-right { color: #8A948D; }
  .sep { color: #C9C1AE; padding: 0 3px; }
  .p-foot { position: absolute; left: 54px; right: 54px; bottom: 26px; display: flex; justify-content: space-between; align-items: center; font-size: 10.5px; color: #8B958E; border-top: 1px solid #E4DCC9; padding-top: 10px; letter-spacing: 0.3px; }
  .content { flex: 1; min-height: 0; padding-top: 24px; }

  /* 封面 */
  .cover { background: radial-gradient(circle at 82% 12%, #3C8765 0%, #245C45 38%, #173F31 100%); color: #fff; }
  .cover-inner { position: absolute; inset: 0; padding: 58px 58px 48px; display: flex; flex-direction: column; overflow: hidden; }
  .cover::before { content: ""; position: absolute; width: 520px; height: 520px; border-radius: 50%; right: -190px; top: -170px; border: 1px solid rgba(255,255,255,.14); }
  .cover::after { content: ""; position: absolute; width: 720px; height: 720px; border-radius: 50%; left: -310px; bottom: -360px; border: 1px solid rgba(255,255,255,.10); }
  .cover-grid { position: absolute; inset: 0; background-image: linear-gradient(rgba(255,255,255,.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px); background-size: 44px 44px; opacity: .8; }
  .cv-top { position: relative; z-index: 2; display: flex; justify-content: space-between; align-items: center; }
  .cv-brand { display: flex; align-items: center; gap: 12px; font-size: 15px; letter-spacing: 2px; color: rgba(255,255,255,.88); font-weight: 600; }
  .cv-mark { width: 44px; height: 44px; border-radius: 13px; background: rgba(255,255,255,.14); border: 1px solid rgba(255,255,255,.28); display: flex; align-items: center; justify-content: center; font-size: 25px; font-weight: 800; }
  .cv-tag { font-size: 11.5px; padding: 6px 13px; border-radius: 999px; border: 1px solid rgba(255,255,255,.28); color: rgba(255,255,255,.86); letter-spacing: 1px; }
  .cv-main { position: relative; z-index: 2; margin-top: 168px; }
  .cv-kicker { font-size: 12px; letter-spacing: 4px; color: #CFE4D7; margin-bottom: 18px; }
  .cv-title { font-size: 78px; line-height: 1.08; font-weight: 800; letter-spacing: 7px; margin: 0; }
  .cv-sub { font-size: 31px; font-weight: 500; letter-spacing: 8px; color: #E9F3EC; margin-top: 14px; }
  .cv-line { width: 64px; height: 4px; border-radius: 4px; background: #E7B76A; margin: 34px 0 26px; }
  .cv-slogan { font-size: 17px; letter-spacing: 2px; color: #D7E8DD; }
  .cv-pills { display: flex; gap: 10px; margin-top: 26px; flex-wrap: wrap; }
  .cv-pill { font-size: 12px; padding: 7px 13px; border-radius: 999px; background: rgba(255,255,255,.10); border: 1px solid rgba(255,255,255,.18); color: #EAF4EE; letter-spacing: .5px; }
  .cv-bottom { position: relative; z-index: 2; margin-top: auto; display: flex; justify-content: space-between; align-items: flex-end; }
  .cv-meta { font-size: 12px; color: rgba(255,255,255,.78); line-height: 1.9; max-width: 520px; }
  .cv-meta b { color: #fff; font-weight: 600; }
  .cv-badge { text-align: right; }
  .cv-badge .big { font-size: 40px; font-weight: 800; color: #fff; letter-spacing: 1px; }
  .cv-badge .small { font-size: 11px; letter-spacing: 2px; color: #BFD7C8; margin-top: 4px; }

  /* 章节头 */
  .sec-head { display: flex; align-items: flex-start; gap: 16px; position: relative; }
  .sec-no { width: 48px; height: 48px; border-radius: 14px; background: #2F7A59; color: #fff; font-weight: 800; font-size: 17px; display: flex; align-items: center; justify-content: center; letter-spacing: .5px; flex: none; box-shadow: 0 5px 14px rgba(47,122,89,.22); }
  .sec-title { font-size: 27px; font-weight: 800; color: #1E3D31; letter-spacing: 1.5px; line-height: 1.2; }
  .sec-lead { font-size: 12.5px; color: #6F7C74; margin-top: 7px; line-height: 1.65; max-width: 540px; }
  .sec-en { margin-left: auto; font-size: 10px; letter-spacing: 2px; color: #B7AE9A; text-transform: uppercase; padding-top: 8px; white-space: nowrap; }

  .sect { margin-top: 22px; }
  .sect:first-child { margin-top: 0; }
  .h3 { font-size: 14px; font-weight: 700; color: #234B3B; display: flex; align-items: center; gap: 8px; margin: 0 0 10px; letter-spacing: .4px; }
  .h3 .dot { width: 6px; height: 6px; border-radius: 50%; background: #D99A4E; }
  .muted { color: #6E7B73; }
  .code { font-family: Consolas, "SFMono-Regular", "Microsoft YaHei", monospace; background: #EFF3EC; color: #24513E; padding: 1px 5px; border-radius: 4px; font-size: .92em; }
  .code.dark { background: #1F3A2F; color: #E7F3EB; }
  .card { background: #fff; border: 1px solid #E6DECC; border-radius: 16px; padding: 18px 20px; box-shadow: 0 6px 18px rgba(72,64,40,.05); }
  .callout { background: #EDF5EF; border: 1px solid #CFE3D4; border-radius: 14px; padding: 13px 16px; font-size: 12px; color: #2E5B48; line-height: 1.7; }
  .callout.warm { background: #FBF1DF; border-color: #EFDCBB; color: #765521; }
  .callout strong { color: #1F4B39; }

  /* 安装页 */
  .install-grid { display: grid; grid-template-columns: 1fr 238px; gap: 20px; margin-top: 18px; }
  .steps { display: flex; flex-direction: column; gap: 10px; }
  .step { display: flex; gap: 12px; background: #fff; border: 1px solid #E7DFCE; border-radius: 14px; padding: 13px 14px; box-shadow: 0 4px 12px rgba(72,64,40,.04); }
  .step-n { width: 26px; height: 26px; border-radius: 9px; background: #E8F2EC; color: #2B6E52; font-weight: 800; font-size: 12.5px; display: flex; align-items: center; justify-content: center; flex: none; margin-top: 1px; }
  .step h4 { margin: 0 0 4px; font-size: 13px; color: #203E32; letter-spacing: .3px; }
  .step p { margin: 0; font-size: 12.2px; line-height: 1.72; color: #4E5C54; }
  .side-card { background: linear-gradient(160deg, #2D6F53 0%, #1F4E3B 100%); color: #fff; border-radius: 18px; padding: 18px 16px; box-shadow: 0 10px 24px rgba(31,78,59,.22); }
  .side-card .sc-title { font-size: 12px; letter-spacing: 1px; color: #CFE4D7; margin-bottom: 10px; }
  .kv { margin-top: 10px; }
  .kv .k { font-size: 10.5px; color: #B9D3C3; letter-spacing: .5px; }
  .kv .v { font-size: 14px; font-weight: 700; margin-top: 2px; letter-spacing: .3px; }
  .kv .v small { font-weight: 500; font-size: 10.5px; color: #C9DDD0; }
  .side-rule { height: 1px; background: rgba(255,255,255,.16); margin: 12px 0; }
  .shot { border-radius: 14px; overflow: hidden; border: 1px solid #E4DBC8; box-shadow: 0 10px 26px rgba(50,45,25,.12); background: #fff; }
  .shot img { width: 100%; display: block; }
  .shot-cap { font-size: 10.5px; color: #7C877F; padding: 7px 10px; background: #fff; border-top: 1px solid #EEE7D8; display: flex; justify-content: space-between; }
  .toc-row { display: flex; flex-wrap: wrap; gap: 7px; margin-top: 16px; }
  .toc-chip { font-size: 10.5px; color: #4C5B52; background: #F1EDE1; border: 1px solid #E4DBC8; padding: 5px 10px; border-radius: 999px; letter-spacing: .3px; }
  .toc-chip b { color: #2B6E52; margin-right: 4px; }

  /* 支持范围 */
  .regions { width: 100%; border-collapse: separate; border-spacing: 0; background: #fff; border: 1px solid #E6DECC; border-radius: 16px; overflow: hidden; box-shadow: 0 6px 18px rgba(72,64,40,.05); }
  .regions th { background: #F2EEE2; color: #56645B; font-size: 11px; font-weight: 700; text-align: left; padding: 10px 12px; letter-spacing: .6px; }
  .regions td { padding: 11px 12px; font-size: 12px; border-top: 1px solid #EFE8D9; color: #3F4C44; line-height: 1.55; vertical-align: middle; }
  .regions td:first-child { font-weight: 800; color: #1F4B39; font-size: 12.5px; white-space: nowrap; }
  .regions tr:last-child td { border-bottom: 0; }
  .tag { display: inline-block; font-size: 10px; padding: 3px 8px; border-radius: 999px; background: #E8F2EC; color: #2B6E52; font-weight: 700; }
  .tag.amber { background: #FBF0DC; color: #8B621F; }
  .stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 16px; }
  .stat { background: #fff; border: 1px solid #E6DECC; border-radius: 14px; padding: 15px 12px; text-align: center; }
  .stat .num { font-size: 26px; font-weight: 800; color: #2B6E52; line-height: 1.1; letter-spacing: -.3px; }
  .stat .lab { font-size: 10.5px; color: #6E7B73; margin-top: 5px; letter-spacing: .3px; }
  .feature-list { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin-top: 14px; }
  .feat { display: flex; gap: 9px; background: #fff; border: 1px solid #E6DECC; border-radius: 13px; padding: 12px; align-items: flex-start; }
  .feat .fi { width: 28px; height: 28px; border-radius: 9px; background: #EDF5EF; display: flex; align-items: center; justify-content: center; flex: none; }
  .feat b { display: block; font-size: 11.8px; color: #22493A; margin-bottom: 3px; }
  .feat span { font-size: 10.9px; color: #6C7971; line-height: 1.55; display: block; }
  .loop-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
  .loop-item { background: #fff; border: 1px solid #E6DECC; border-radius: 12px; padding: 10px 10px 11px; position: relative; box-shadow: 0 4px 10px rgba(72,64,40,.04); }
  .loop-item .ln { font-size: 10px; font-weight: 800; color: #B08A4A; letter-spacing: 1px; }
  .loop-item b { display: block; font-size: 11.6px; color: #244B3B; margin-top: 3px; }
  .loop-item span { display: block; font-size: 10px; color: #78847C; line-height: 1.45; margin-top: 3px; }
  .chips { display: flex; flex-wrap: wrap; gap: 7px; }
  .chips span { font-size: 11px; padding: 6px 11px; border-radius: 999px; background: #fff; border: 1px solid #E6DECC; color: #4E5C54; }
  .faq-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; }
  .faq { background: #fff; border: 1px solid #E6DECC; border-radius: 12px; padding: 11px 12px; }
  .faq b { display: block; font-size: 11.4px; color: #244B3B; margin-bottom: 4px; }
  .faq span { display: block; font-size: 10.5px; color: #6C7971; line-height: 1.55; }

  /* 数据恢复 */
  .restore-grid { display: grid; grid-template-columns: 1fr 232px; gap: 20px; margin-top: 18px; }
  .timeline { position: relative; padding-left: 4px; }
  .tl-item { position: relative; display: flex; gap: 13px; padding-bottom: 16px; }
  .tl-item:last-child { padding-bottom: 0; }
  .tl-item::before { content: ""; position: absolute; left: 15px; top: 33px; bottom: 2px; width: 2px; background: #DDE7D8; }
  .tl-item:last-child::before { display: none; }
  .tl-n { width: 32px; height: 32px; border-radius: 50%; background: #2F7A59; color: #fff; font-weight: 800; font-size: 13px; display: flex; align-items: center; justify-content: center; flex: none; z-index: 1; box-shadow: 0 0 0 4px #EDF5EF; }
  .tl-body { background: #fff; border: 1px solid #E7DFCE; border-radius: 14px; padding: 13px 15px; flex: 1; box-shadow: 0 4px 12px rgba(72,64,40,.04); }
  .tl-body h4 { margin: 0 0 5px; font-size: 13px; color: #203E32; }
  .tl-body p { margin: 0; font-size: 12.1px; line-height: 1.75; color: #4E5C54; }
  .filechip { display: inline-flex; align-items: center; gap: 7px; margin-top: 9px; font-size: 11px; padding: 6px 10px; border-radius: 8px; background: #F4F0E4; border: 1px dashed #D8CEB8; color: #5A6246; font-family: Consolas, "Microsoft YaHei", monospace; }
  .principles { margin-top: 16px; display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .principle { background: #fff; border: 1px solid #E6DECC; border-radius: 13px; padding: 12px 13px; display: flex; gap: 9px; align-items: flex-start; }
  .principle b { font-size: 11.5px; color: #244B3B; display: block; margin-bottom: 3px; }
  .principle span { font-size: 11px; color: #6C7971; line-height: 1.55; display: block; }

  /* 在线更新 */
  .upd-flow { display: flex; align-items: stretch; gap: 6px; margin-top: 14px; }
  .flow-node { flex: 1; background: #fff; border: 1px solid #E6DECC; border-radius: 12px; padding: 10px 8px; text-align: center; box-shadow: 0 4px 12px rgba(72,64,40,.04); }
  .flow-node .fn { font-size: 10px; color: #B08A4A; font-weight: 700; letter-spacing: 1px; }
  .flow-node .ft { font-size: 11.2px; font-weight: 700; color: #284F3E; margin-top: 4px; }
  .flow-arrow { display: flex; align-items: center; color: #B9B09C; font-size: 14px; }
  .upd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; }
  .upd-card { background: #fff; border: 1px solid #E6DECC; border-radius: 16px; padding: 16px 17px; box-shadow: 0 6px 18px rgba(72,64,40,.05); }
  .upd-card .uc-head { display: flex; align-items: center; gap: 9px; font-size: 13.5px; font-weight: 800; color: #1F4B39; margin-bottom: 10px; }
  .uc-badge { width: 28px; height: 28px; border-radius: 9px; background: #EDF5EF; display: flex; align-items: center; justify-content: center; }
  .upd-card ol { margin: 0; padding-left: 17px; }
  .upd-card li { font-size: 12px; line-height: 1.78; color: #4E5C54; margin-bottom: 7px; }
  .upd-card li:last-child { margin-bottom: 0; }
  .safe-row { display: flex; gap: 8px; margin-top: 12px; flex-wrap: wrap; }
  .safe { font-size: 10.5px; padding: 5px 10px; border-radius: 999px; background: #F1F6F1; color: #2F6A50; border: 1px solid #D8E8DC; font-weight: 600; }
  .kw { display: flex; flex-direction: column; }
  .kw .code { display: inline-block; margin: 5px 0; padding: 7px 10px; border-radius: 8px; word-break: break-all; font-size: 10.5px; line-height: 1.55; }

  /* 卸载与校验 */
  .two-col { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 16px; }
  .list-clean { margin: 0; padding: 0; list-style: none; }
  .list-clean li { display: flex; gap: 8px; font-size: 12.2px; line-height: 1.75; color: #4E5C54; padding: 7px 0; border-bottom: 1px dashed #EDE5D5; }
  .list-clean li:last-child { border-bottom: 0; }
  .list-clean li .ck { color: #2F7A59; font-weight: 800; flex: none; }
  .sha-box { background: #1E382D; color: #E8F4EC; border-radius: 16px; padding: 18px 18px 16px; margin-top: 10px; box-shadow: 0 10px 22px rgba(30,56,45,.2); }
  .sha-box .lbl { font-size: 10.5px; letter-spacing: 1.5px; color: #9EC2AD; }
  .sha-box .hash { font-family: Consolas, "SFMono-Regular", monospace; font-size: 12.2px; line-height: 1.75; word-break: break-all; color: #F2FBF5; margin-top: 8px; letter-spacing: .2px; }
  .quick-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; margin-top: 12px; }
  .quick { background: #fff; border: 1px solid #E6DECC; border-radius: 13px; padding: 11px 13px; }
  .quick .qk { font-size: 10.5px; color: #8A938C; letter-spacing: .4px; }
  .quick .qv { font-size: 12px; font-weight: 700; color: #284F3E; margin-top: 3px; }

  /* 界面速览 */
  .gallery { display: grid; grid-template-columns: 1fr 1fr; gap: 14px; margin-top: 16px; }
  .gcard { background: #fff; border: 1px solid #E6DECC; border-radius: 15px; overflow: hidden; box-shadow: 0 8px 20px rgba(60,54,32,.08); }
  .gcard img { width: 100%; height: 280px; object-fit: cover; object-position: left top; display: block; }
  .gcap { padding: 9px 12px 11px; }
  .gcap b { font-size: 12px; color: #234B3B; display: block; }
  .gcap span { font-size: 10.5px; color: #7A857E; display: block; margin-top: 3px; line-height: 1.5; }

  /* 封底 */
  .back { background: radial-gradient(circle at 20% 15%, #35785B 0%, #215440 36%, #163B2E 100%); color: #fff; }
  .back-inner { position: absolute; inset: 0; padding: 60px 58px 48px; display: flex; flex-direction: column; }
  .back::before { content: ""; position: absolute; width: 620px; height: 620px; border-radius: 50%; right: -240px; bottom: -260px; border: 1px solid rgba(255,255,255,.10); }
  .back-mark { width: 62px; height: 62px; border-radius: 18px; background: rgba(255,255,255,.12); border: 1px solid rgba(255,255,255,.25); display: flex; align-items: center; justify-content: center; font-size: 35px; font-weight: 800; }
  .back-title { font-size: 38px; font-weight: 800; letter-spacing: 4px; margin-top: 26px; }
  .back-sub { font-size: 14px; letter-spacing: 2px; color: #C7DED0; margin-top: 10px; }
  .back-quote { font-size: 20px; letter-spacing: 2px; color: #EFF7F1; margin-top: 46px; line-height: 1.9; font-weight: 500; }
  .back-rule { width: 52px; height: 3px; background: #E7B76A; border-radius: 3px; margin-top: 26px; }
  .back-facts { margin-top: 36px; display: grid; grid-template-columns: 1fr 1fr; gap: 12px 26px; }
  .back-fact { border-top: 1px solid rgba(255,255,255,.14); padding-top: 12px; }
  .back-fact .k { font-size: 10.5px; color: #A9C8B6; letter-spacing: 1px; }
  .back-fact .v { font-size: 13.5px; font-weight: 600; margin-top: 4px; color: #F4FAF6; line-height: 1.5; }
  .back-foot { margin-top: auto; display: flex; justify-content: space-between; font-size: 11px; color: #A9C8B6; letter-spacing: .5px; }
</style>
</head>
<body>

<!-- ===================== 01 封面 ===================== -->
<section class="page cover">
  <div class="cover-grid"></div>
  <div class="cover-inner">
    <div class="cv-top">
      <div class="cv-brand"><span class="cv-mark">Φ</span><span>百日逆袭</span></div>
      <div class="cv-tag">用户手册 · USER MANUAL</div>
    </div>
    <div class="cv-main">
      <div class="cv-kicker">100 天，把每一环都变成得分</div>
      <h1 class="cv-title">高考物理</h1>
      <div class="cv-sub">用户手册</div>
      <div class="cv-line"></div>
      <div class="cv-slogan">五地区物理卷 · 初高衔接 · 离线可用</div>
      <div class="cv-pills">
        <span class="cv-pill">北京卷</span><span class="cv-pill">贵州卷</span><span class="cv-pill">新课标Ⅰ卷</span><span class="cv-pill">天津卷</span><span class="cv-pill">上海卷</span>
      </div>
    </div>
    <div class="cv-bottom">
      <div class="cv-meta">
        <div><b>版本</b>　v${VERSION}　·　2026 年 12 月</div>
        <div><b>适用</b>　Windows 10 / 11（x64）</div>
        <div><b>环境</b>　内置 Node.js 运行时，离线可用</div>
        <div><b>内容</b>　安装 · 范围 · 恢复 · 更新 · 卸载校验</div>
      </div>
      <div class="cv-badge">
        <div class="big">v${VERSION}</div>
        <div class="small">PHYSICS · BEIJING · GUIZHOU · XKB1 · TIANJIN · SHANGHAI</div>
      </div>
    </div>
  </div>
</section>

<!-- ===================== 02 安装 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('01', '安装', '双击安装包，选择目录，点击「开始安装」——内置运行环境，无需另装 Node.js。', 'INSTALLATION')}
      <div class="toc-row">
        <span class="toc-chip"><b>01</b>安装</span><span class="toc-chip"><b>02</b>支持范围</span><span class="toc-chip"><b>03</b>重装恢复</span><span class="toc-chip"><b>04</b>在线更新</span><span class="toc-chip"><b>05</b>卸载</span><span class="toc-chip"><b>06</b>文件校验</span><span class="toc-chip"><b>07</b>界面速览</span>
      </div>
      <div class="install-grid">
        <div>
          <div class="steps">
            <div class="step">
              <div class="step-n">1</div>
              <div>
                <h4>运行安装包</h4>
                <p>双击运行 <span class="code">高考百日逆袭（物理）安装包.exe</span>（约 37 MB，已内置 Node.js 运行时，无需另装环境）。</p>
              </div>
            </div>
            <div class="step">
              <div class="step-n">2</div>
              <div>
                <h4>选择安装目录并安装</h4>
                <p>选择安装目录（默认 <span class="code">%LOCALAPPDATA%\\BainianNixi-Physics</span>），点击「开始安装」。</p>
              </div>
            </div>
            <div class="step">
              <div class="step-n">3</div>
              <div>
                <h4>启动学习系统</h4>
                <p>安装完成后自动创建桌面与开始菜单快捷方式；双击「百日逆袭（物理）」即启动本地服务并打开浏览器（<span class="code">http://127.0.0.1:8788</span>）。</p>
              </div>
            </div>
            <div class="step">
              <div class="step-n">4</div>
              <div>
                <h4>登录并修改密码</h4>
                <p>默认账号：<span class="code">student / 123456</span>（首次登录后请在「设置」修改密码）。</p>
              </div>
            </div>
          </div>
          <div class="callout warm" style="margin-top:12px">
            <strong>小提示：</strong>安装程序已内置 Node.js 22 运行时、express / multer 生产依赖、前端页面与五地区内容种子；首次安装会自动创建基线数据库 <span class="code">data\\app.db</span>，覆盖安装/升级不会覆盖已有学习数据。
          </div>
          <div class="shot" style="margin-top:14px">
            <img src="${images.login}" alt="登录界面">
            <div class="shot-cap"><span>首次启动 · 登录 / 注册界面</span><span>选择你参加的地区物理卷</span></div>
          </div>
        </div>
        <div>
          <div class="side-card">
            <div class="sc-title">安装前，请先知道</div>
            <div class="kv"><div class="k">默认账号</div><div class="v">student <small>/</small> 123456</div></div>
            <div class="side-rule"></div>
            <div class="kv"><div class="k">访问地址</div><div class="v">127.0.0.1:8788</div></div>
            <div class="side-rule"></div>
            <div class="kv"><div class="k">默认安装目录</div><div class="v" style="font-size:12px;line-height:1.5">%LOCALAPPDATA%\\<br>BainianNixi-Physics</div></div>
            <div class="side-rule"></div>
            <div class="kv"><div class="k">安装包大小</div><div class="v">约 37 MB <small>内置 Node 运行时</small></div></div>
            <div class="side-rule"></div>
            <div class="kv"><div class="k">学习数据位置</div><div class="v" style="font-size:12px">data\\app.db<br>data\\uploads\\</div></div>
          </div>
          <div class="callout" style="margin-top:12px;font-size:11px">
            <strong>离线可用：</strong>所有课程、题库、练习与学习记录均保存在本机，不依赖外网；AI 功能激活注册码后使用。
          </div>
        </div>
      </div>
    </div>
    ${footer(2)}
  </div>
</section>

<!-- ===================== 03 支持范围 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('02', '支持范围', '五地区物理卷均为 100 分制，按各自真实试卷结构命制；内容覆盖从基础必拿到压轴冲刺。', 'SCOPE & CONTENT')}
      <div class="sect" style="margin-top:18px">
        <table class="regions">
          <thead><tr><th style="width:92px">地区</th><th>试卷结构（100 分）</th><th style="width:66px">时长</th><th style="width:104px">真题</th></tr></thead>
          <tbody>
            <tr><td>北京卷</td><td>14 单选×3 + 实验 15（8）+ 16（10）+ 计算 17（9）+ 18（9）+ 19（10）+ 20（12）</td><td>90 分钟</td><td><span class="tag">2020–2026</span> 140 题</td></tr>
            <tr><td>贵州卷</td><td>7 单选×4 + 3 多选×5 + 实验 11（6）+ 12（9）+ 计算 13（10）+ 14（14）+ 15（18）</td><td>75 分钟</td><td><span class="tag">2025</span> 15 题</td></tr>
            <tr><td>新课标Ⅰ卷</td><td>7 单选×4 + 3 多选×6 + 实验 11（6）+ 12（9）+ 计算 13（10）+ 14（14）+ 15（15）</td><td>75 分钟</td><td><span class="tag">2025</span> 15 题</td></tr>
            <tr><td>天津卷</td><td>5 单选×5 + 3 多选×5 + 实验 9（8）+ 10（8）+ 计算 11（14）+ 12（16）+ 13（14）</td><td>60 分钟</td><td><span class="tag">2025</span> 13 题</td></tr>
            <tr><td>上海卷</td><td>6 道综合大题（光 16 + 量子学 16 + 滑动变阻器 16 + 圆周运动 16 + 特雷门琴 18 + 汽车制动防撞 18），20 小题</td><td>60 分钟</td><td><span class="tag">2025</span> 6 大题</td></tr>
          </tbody>
        </table>
        <div class="stats">
          <div class="stat"><div class="num">189</div><div class="lab">道真题 · 8 套</div></div>
          <div class="stat"><div class="num">60</div><div class="lab">个知识点</div></div>
          <div class="stat"><div class="num">360</div><div class="lab">道 AI 章节练习</div></div>
          <div class="stat"><div class="num">60</div><div class="lab">份系统讲义</div></div>
          <div class="stat"><div class="num">60</div><div class="lab">份零基础通俗教程</div></div>
          <div class="stat"><div class="num">60</div><div class="lab">张 SVG 示意图</div></div>
          <div class="stat"><div class="num">526</div><div class="lab">张闪卡</div></div>
          <div class="stat"><div class="num">12</div><div class="lab">个初高衔接专题</div></div>
        </div>
        <div class="feature-list">
          <div class="feat"><div class="fi">${icon(ICONS.book)}</div><div><b>初高衔接 · 物理入门桥</b><span>4 大模块 12 个专题、36 道自测，补齐数学工具、矢量、受力、能量与实验五道坎。</span></div></div>
          <div class="feat"><div class="fi">${icon(ICONS.download)}</div><div><b>学习数据导出 / 导入恢复</b><span>重装系统或换电脑后，一份 JSON 即可恢复全部学习进度。</span></div></div>
          <div class="feat"><div class="fi">${icon(ICONS.refresh)}</div><div><b>系统在线更新</b><span>默认指向 GitHub Releases，支持离线更新包，自动校验、备份、重启与一键回滚。</span></div></div>
        </div>
        <div class="sect" style="margin-top:17px">
          <div class="h3"><span class="dot"></span>一条完整的学习闭环</div>
          <div class="loop-grid">
            <div class="loop-item"><div class="ln">01</div><b>今日四环</b><span>复习 · 精学 · 闯关 · 真题</span></div>
            <div class="loop-item"><div class="ln">02</div><b>零基础精讲</b><span>教程 · 示意图 · 讲义</span></div>
            <div class="loop-item"><div class="ln">03</div><b>变式闯关</b><span>同源变式 · 即时反馈</span></div>
            <div class="loop-item"><div class="ln">04</div><b>真题实战</b><span>100 分限时 · 得分位诊断</span></div>
            <div class="loop-item"><div class="ln">05</div><b>错题增分</b><span>间隔复习 · 专项突破</span></div>
          </div>
        </div>
      </div>
    </div>
    ${footer(3)}
  </div>
</section>

<!-- ===================== 04 数据恢复 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('03', '重装系统后的数据恢复', '重装前导出 JSON，重装后注册相同地区账号并导入即可恢复；导入前系统还会自动生成数据库快照。', 'BACKUP & RESTORE')}
      <div class="restore-grid">
        <div>
          <div class="timeline" style="margin-top:16px">
            <div class="tl-item">
              <div class="tl-n">1</div>
              <div class="tl-body">
                <h4>重装前：导出学习数据</h4>
                <p>登录 → 设置 → 学习数据备份与恢复 → 「导出学习数据」。</p>
                <div class="filechip">${icon(ICONS.download, '#8A6A2F')} bainian-physics-账号-地区-日期.json</div>
              </div>
            </div>
            <div class="tl-item">
              <div class="tl-n">2</div>
              <div class="tl-body">
                <h4>重装后：注册相同地区账号</h4>
                <p>重新安装本程序，注册<strong>相同地区</strong>的账号（用户名可与原来一致），进入设置 → 「选择备份文件恢复」→ 确认覆盖恢复。</p>
              </div>
            </div>
            <div class="tl-item">
              <div class="tl-n">3</div>
              <div class="tl-body">
                <h4>自动保护：快照与地区校验</h4>
                <p>导入前系统会自动在 <span class="code">data\\backups\\</span> 生成数据库快照；跨地区导入会被拒绝。</p>
              </div>
            </div>
          </div>
          <div class="principles">
            <div class="principle">${icon(ICONS.lock)}<div><b>只导入当前账号</b><span>备份只覆盖当前登录账号的数据，不影响其他账号，也不包含密码、令牌与授权。</span></div></div>
            <div class="principle">${icon(ICONS.folder)}<div><b>覆盖前自动快照</b><span>每次导入前在 data\\backups\\ 生成数据库快照，保留最近 5 份，可手动回退。</span></div></div>
            <div class="principle">${icon(ICONS.check)}<div><b>先校验后覆盖</b><span>先检查文件格式、版本、地区与各类记录条数，地区不匹配会拒绝导入。</span></div></div>
            <div class="principle">${icon(ICONS.shield)}<div><b>不包含敏感信息</b><span>导出的 JSON 不包含密码哈希、登录令牌、系统注册码与视频文件。</span></div></div>
          </div>
        </div>
        <div>
          <div class="shot">
            <img src="${images.settings}" alt="设置页">
            <div class="shot-cap"><span>设置 → 学习数据备份与恢复</span><span>导出 / 导入</span></div>
          </div>
          <div class="callout warm" style="margin-top:12px">
            <strong>跨地区提醒：</strong>备份属于贵州卷，就必须用贵州卷账号导入；用户名可以相同，但地区必须一致。
          </div>
          <div class="callout" style="margin-top:10px">
            <strong>文件命名：</strong><span class="code">bainian-physics-账号-地区-日期.json</span>；请把导出的 JSON 与安装包分开妥善保存。
          </div>
        </div>
      </div>
      <div class="sect" style="margin-top:16px">
        <div class="h3"><span class="dot"></span>备份包含哪些内容</div>
        <div class="chips">
          <span>学习偏好设置</span><span>答题记录</span><span>知识点掌握度</span><span>错题本与间隔队列</span><span>考试记录</span><span>学习计划任务</span><span>宠物成长值</span><span>专注记录</span><span>成绩快照</span><span>闪卡复习进度</span><span>10 分钟小测</span><span>作战徽章</span><span>初高衔接进度</span><span>AI 对话记录</span>
        </div>
      </div>
    </div>
    ${footer(4)}
  </div>
</section>

<!-- ===================== 05 在线更新 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('04', '在线更新', '设置 → 系统在线更新：填写更新源或上传离线更新包，自动完成下载、SHA256 校验、备份、应用与重启。', 'UPDATE')}
      <div class="upd-flow" style="margin-top:18px">
        <div class="flow-node"><div class="fn">STEP 1</div><div class="ft">检查更新</div></div>
        <div class="flow-arrow">›</div>
        <div class="flow-node"><div class="fn">STEP 2</div><div class="ft">下载更新包</div></div>
        <div class="flow-arrow">›</div>
        <div class="flow-node"><div class="fn">STEP 3</div><div class="ft">SHA256 校验</div></div>
        <div class="flow-arrow">›</div>
        <div class="flow-node"><div class="fn">STEP 4</div><div class="ft">备份并应用</div></div>
        <div class="flow-arrow">›</div>
        <div class="flow-node"><div class="fn">STEP 5</div><div class="ft">自动重启</div></div>
      </div>
      <div class="safe-row">
        <span class="safe">✓ SHA256 完整性校验</span><span class="safe">✓ 更新前自动备份</span><span class="safe">✓ 自动重启并刷新页面</span><span class="safe">✓ 一键回滚上一版本</span>
      </div>
      <div class="upd-grid">
        <div class="upd-card">
          <div class="uc-head"><span class="uc-badge">${icon(ICONS.globe)}</span>在线更新</div>
          <ol>
            <li>默认更新源已指向 GitHub 项目发布页（<span class="code">releases/latest/download/latest.json</span>）：设置 → 系统在线更新 → 直接点击「检查更新」→「立即更新」即可；也可改为局域网更新源（<span class="code">npm run serve:updates</span>）或上传离线包。</li>
            <li>保存更新源后，点击「检查更新」查看新版本、更新说明、包大小与 SHA256。</li>
            <li>点击「立即更新」：系统自动下载 → 校验 → 备份 → 应用 → 重启，完成后页面自动刷新。</li>
            <li>如新版本异常，可在同一卡片点击「回滚到上一版本」。</li>
          </ol>
          <div class="kw" style="margin-top:10px">
            <span class="muted" style="font-size:10.5px">默认更新源 / 发布页</span>
            <span class="code">github.com/cctvcntv/gaokao-bainian-nixi-physics/releases/latest</span>
          </div>
        </div>
        <div class="upd-card">
          <div class="uc-head"><span class="uc-badge">${icon(ICONS.upload)}</span>离线更新</div>
          <ol>
            <li>在开发机运行 <span class="code">npm run make:update</span> 生成 <span class="code">releases\\update-版本号.zip</span>。</li>
            <li>把 zip 拷贝到目标机器，在设置页「上传离线更新包」选择它。</li>
            <li>系统预检版本并计算 SHA256，确认后自动备份、应用并重启。</li>
            <li>无需外网，适合隔离机房、内网与无法访问更新源的电脑。</li>
          </ol>
          <div class="kw" style="margin-top:10px">
            <span class="muted" style="font-size:10.5px">离线更新包命名</span>
            <span class="code">update-版本号.zip</span>
          </div>
        </div>
      </div>
      <div class="callout" style="margin-top:14px">
        <strong>升级安装说明：</strong>升级安装（覆盖安装到同一目录）不会覆盖已有 <span class="code">data\\app.db</span> 与 <span class="code">data\\uploads</span>。系统更新同样只替换程序与内容种子，不触碰学习数据、上传文件与系统注册码。
      </div>
      <div class="callout warm" style="margin-top:10px">
        <strong>安全提示：</strong>请仅使用可信的更新源；更新包通过 SHA256 校验，但安装包与更新包未做商业代码签名，来源不明时请勿安装。
      </div>
      <div class="sect" style="margin-top:16px">
        <div class="h3"><span class="dot"></span>更新常见问题</div>
        <div class="faq-grid">
          <div class="faq"><b>提示「已是最新版本」？</b><span>确认更新源 latest.json 的 version 高于当前版本；同版本更新不会触发提示。</span></div>
          <div class="faq"><b>提示 SHA256 校验失败？</b><span>更新包下载不完整或被替换，请重新下载；离线包请重新生成后再上传。</span></div>
          <div class="faq"><b>更新后页面打不开？</b><span>等待 3–8 秒自动重启并刷新；若仍异常，在设置页点击「回滚到上一版本」。</span></div>
        </div>
      </div>
    </div>
    ${footer(5)}
  </div>
</section>

<!-- ===================== 06 卸载与校验 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('05', '卸载', '可从开始菜单或安装目录卸载；卸载时可选择是否保留学习数据，便于以后重装恢复。', 'UNINSTALL')}
      <div class="two-col">
        <div class="card">
          <div class="h3"><span class="dot"></span>卸载步骤</div>
          <ul class="list-clean">
            <li><span class="ck">1</span><span>开始菜单「百日逆袭（物理）」→「卸载」。</span></li>
            <li><span class="ck">2</span><span>或运行安装目录下的 <span class="code">卸载.exe</span>。</span></li>
            <li><span class="ck">3</span><span>按提示选择是否保留学习数据：<b>是</b> = 删除程序与 data 目录；<b>否</b> = 仅删除程序、保留 data。</span></li>
            <li><span class="ck">4</span><span>卸载完成后，桌面与开始菜单快捷方式会自动清理。</span></li>
          </ul>
        </div>
        <div class="card">
          <div class="h3"><span class="dot"></span>卸载前建议</div>
          <ul class="list-clean">
            <li><span class="ck">✓</span><span>先在「设置 → 学习数据备份与恢复」导出一份 JSON 备份。</span></li>
            <li><span class="ck">✓</span><span>保留数据时，<span class="code">data\\app.db</span> 与 <span class="code">data\\uploads\\</span> 会留在安装目录。</span></li>
            <li><span class="ck">✓</span><span>重装到同一目录时，已有学习数据不会被覆盖。</span></li>
            <li><span class="ck">✓</span><span>更换电脑：导出 JSON → 新电脑安装 → 同地区账号 → 导入。</span></li>
          </ul>
        </div>
      </div>

      ${sectionTitle('06', '文件校验', '安装前可核对安装包的 SHA256，确认文件完整且来自官方发布。', 'CHECKSUM')}
      <div class="sha-box">
        <div class="lbl">SHA256 · 高考百日逆袭（物理）安装包.exe</div>
        <div class="hash">${SHA.replace(/(.{16})/g, '$1 ').trim()}</div>
        <div class="lbl" style="margin-top:10px;letter-spacing:.5px">与安装包同目录的 SHA256SUMS.txt 中记录一致；也可在 PowerShell 执行 Get-FileHash 校验。</div>
      </div>
      <div class="quick-grid">
        <div class="quick"><div class="qk">默认账号</div><div class="qv">student / 123456</div></div>
        <div class="quick"><div class="qk">访问地址</div><div class="qv">http://127.0.0.1:8788</div></div>
        <div class="quick"><div class="qk">备份位置</div><div class="qv">data\\backups\\（导入前自动快照）</div></div>
        <div class="quick"><div class="qk">更新入口</div><div class="qv">设置 → 系统在线更新</div></div>
      </div>
      <div class="sect" style="margin-top:16px">
        <div class="h3"><span class="dot"></span>首次使用 5 步</div>
        <div class="loop-grid">
          <div class="loop-item"><div class="ln">STEP 1</div><b>完成安装</b><span>双击桌面「百日逆袭（物理）」</span></div>
          <div class="loop-item"><div class="ln">STEP 2</div><b>登录 / 注册</b><span>选择自己参加的地区卷</span></div>
          <div class="loop-item"><div class="ln">STEP 3</div><b>开始今日学习</b><span>按四环顺序完成 35 分钟</span></div>
          <div class="loop-item"><div class="ln">STEP 4</div><b>真题实战</b><span>用一套卷检验真实水平</span></div>
          <div class="loop-item"><div class="ln">STEP 5</div><b>备份与更新</b><span>在设置页导出备份、检查更新</span></div>
        </div>
      </div>
      <div class="callout warm" style="margin-top:14px">
        <strong>遇到问题？</strong>先查看安装目录 <span class="code">docs</span> 下的 README、项目开发文档与 <span class="code">docs\\logs</span> 日志；若 8788 端口被占用，请关闭占用该端口的程序后重新启动「百日逆袭（物理）」。
      </div>
    </div>
    ${footer(6)}
  </div>
</section>

<!-- ===================== 07 界面速览 ===================== -->
<section class="page">
  <div class="page-inner">
    ${header()}
    <div class="content">
      ${sectionTitle('07', '界面速览', '安装完成后，你将看到以下核心界面；所有页面均已适配桌面与移动端。', 'GALLERY')}
      <div class="gallery">
        <div class="gcard"><img src="${images.today}" alt="今日学习"><div class="gcap"><b>今日学习</b><span>今日四环、预估分、连续学习与今日战报</span></div></div>
        <div class="gcard"><img src="${images.learn}" alt="零基础讲义"><div class="gcap"><b>零基础讲义 + 示意图</b><span>生活类比、慢动作拆解、SVG 示意图与随堂检测</span></div></div>
        <div class="gcard"><img src="${images.exam}" alt="真题实战"><div class="gcap"><b>真题实战</b><span>按本地区结构 100 分限时组卷，交卷生成得分位诊断</span></div></div>
        <div class="gcard"><img src="${images.report}" alt="学情报告"><div class="gcap"><b>学情报告</b><span>8 维能力雷达、14 天学习量、薄弱点与 AI 学习建议</span></div></div>
      </div>
      <div class="callout" style="margin-top:14px">
        <strong>学习路径：</strong>初高衔接基础薄弱先用「初高衔接」补齐 12 个专题 → 看零基础教程与示意图 → 读系统讲义 → 做变式闯关与 10 分钟小测 → 用真题实战检验 → 在错题本与增分模块补齐薄弱点；每天 35 分钟，坚持 100 天。
      </div>
    </div>
    ${footer(7)}
  </div>
</section>

<!-- ===================== 08 封底 ===================== -->
<section class="page back">
  <div class="back-inner">
    <div style="display:flex;justify-content:space-between;align-items:flex-start">
      <div>
        <div class="back-mark">Φ</div>
        <div class="back-title">百日逆袭 · 高考物理</div>
        <div class="back-sub">用户手册 · v${VERSION} · 2026 年 12 月</div>
      </div>
      <div class="cv-tag">把今天的每一环，都变成得分</div>
    </div>
    <div class="back-quote">愿你在距离高考的每一天里，<br>把会做的题做对，把不会的题变成会做的题。</div>
    <div class="back-rule"></div>
    <div class="back-facts">
      <div class="back-fact"><div class="k">访问地址</div><div class="v">http://127.0.0.1:8788</div></div>
      <div class="back-fact"><div class="k">默认账号</div><div class="v">student / 123456</div></div>
      <div class="back-fact"><div class="k">数据恢复</div><div class="v">设置 → 学习数据备份与恢复</div></div>
      <div class="back-fact"><div class="k">在线更新</div><div class="v">设置 → 系统在线更新</div></div>
      <div class="back-fact"><div class="k">安装包校验</div><div class="v" style="font-size:10.5px;word-break:break-all;font-family:Consolas,monospace">${SHA}</div></div>
      <div class="back-fact"><div class="k">文档</div><div class="v">README · 策划方案 · 项目开发文档 · 项目技术文档</div></div>
    </div>
    <div class="back-foot"><span>百日逆袭 · 高考物理（五地区）· v${VERSION}</span><span>请与安装包一起妥善保存 · 本手册内容以实际安装版本为准</span></div>
  </div>
</section>

</body>
</html>`;

const htmlFile = path.join(OUT_HTML_DIR, '用户手册.html');
fs.writeFileSync(htmlFile, html, 'utf8');
console.log('HTML:', htmlFile, (html.length / 1024).toFixed(0) + ' KB');

// 启动无头 Chrome，CDP 打印 PDF + 可选逐页预览截图
const CHROME = [process.env.CHROME_PATH, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) { console.error('找不到 Chrome/Edge'); process.exit(1); }
const PORT = 9224;
const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'gkphy-manual-'));
const proc = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${PORT}`, `--user-data-dir=${profile}`, '--no-first-run', '--no-default-browser-check', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let target;
for (let i = 0; i < 40; i++) {
  try { const r = await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' }); target = await r.json(); if (target.webSocketDebuggerUrl) break; } catch { /* wait */ }
  await sleep(300);
}
if (!target) { proc.kill(); console.error('无法连接无头 Chrome'); process.exit(1); }
const ws = new WebSocket(target.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; });
let seq = 0; const waiters = new Map();
ws.onmessage = (ev) => { const msg = JSON.parse(ev.data); if (msg.id && waiters.has(msg.id)) { waiters.get(msg.id)(msg); waiters.delete(msg.id); } };
function send(method, params = {}) { const id = ++seq; return new Promise((resolve, reject) => { waiters.set(id, (m) => m.error ? reject(new Error(`${method}: ${m.error.message}`)) : resolve(m.result)); ws.send(JSON.stringify({ id, method, params })); }); }
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 794, height: 1123, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'file:///' + htmlFile.replace(/\\/g, '/').replace(/^\/+/, '') });
await sleep(1600);
const info = await send('Runtime.evaluate', { expression: '({ pages: document.querySelectorAll(".page").length, height: document.documentElement.scrollHeight, w: document.documentElement.scrollWidth })', returnByValue: true });
console.log('页面检查:', JSON.stringify(info.result?.value));
const pdf = await send('Page.printToPDF', { printBackground: true, preferCSSPageSize: true, paperWidth: 8.2677, paperHeight: 11.6929, marginTop: 0, marginBottom: 0, marginLeft: 0, marginRight: 0, scale: 1, displayHeaderFooter: false });
const buf = Buffer.from(pdf.data, 'base64');
fs.writeFileSync(OUT_PDF, buf);
console.log('PDF:', OUT_PDF, (buf.length / 1024 / 1024).toFixed(2) + ' MB');
const pageMatches = buf.toString('latin1').match(/\/Type\s*\/Page[^s]/g);
console.log('PDF 页数（按对象计数）:', pageMatches ? pageMatches.length : '未知');

if (PREVIEW) {
  const dir = path.join(OUT_HTML_DIR, 'preview');
  fs.mkdirSync(dir, { recursive: true });
  const pages = info.result?.value?.pages || 8;
  for (let i = 0; i < pages; i++) {
    await send('Runtime.evaluate', { expression: `window.scrollTo(0, ${i * 1123});` });
    await sleep(150);
    const shot = await send('Page.captureScreenshot', { format: 'jpeg', quality: 80, clip: { x: 0, y: i * 1123, width: 794, height: 1123, scale: 1 }, captureBeyondViewport: true });
    fs.writeFileSync(path.join(dir, `page-${i + 1}.jpg`), Buffer.from(shot.data, 'base64'));
  }
  console.log('预览图:', dir);
}
ws.close(); proc.kill();
try { fs.rmSync(profile, { recursive: true, force: true }); } catch { /* ignore */ }
