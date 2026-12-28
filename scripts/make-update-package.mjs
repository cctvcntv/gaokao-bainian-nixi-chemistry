// 生成在线/离线更新包：update-<version>.zip + latest.json（供设置页「检查更新」与局域网更新源使用）
// 用法: node --no-warnings scripts/make-update-package.mjs [--out <目录>] [--notes <更新说明>] [--version <版本号>]
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const args = process.argv.slice(2);
function argOf(name, def = '') { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : def; }
const OUT = path.resolve(argOf('--out', path.join(ROOT, 'releases')));
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const version = String(argOf('--version', pkg.version || '1.0.0'));
if (!/^\d+\.\d+\.\d+$/.test(version)) { console.error('版本号需为 x.y.z 格式'); process.exit(1); }
const notes = argOf('--notes', `v${version}：${pkg.description || '系统更新'}`);
fs.mkdirSync(OUT, { recursive: true });

// 与 server/update.js 一致的更新白名单
const fixed = ['server', 'dist', 'scripts', 'package.json', 'package-lock.json', 'README.md', 'data/knowledge-graph.json', 'data/region-exam-seed.json'];
const items = [];
for (const f of fixed) if (fs.existsSync(path.join(ROOT, f))) items.push(f);
for (const f of fs.readdirSync(path.join(ROOT, 'data'))) if (/^[^/]*-seed\.json$/.test(f)) items.push(`data/${f}`);
const corpusDir = path.join(ROOT, 'data', 'corpus');
if (fs.existsSync(corpusDir)) for (const f of fs.readdirSync(corpusDir).filter((x) => x.endsWith('.json'))) items.push(`data/corpus/${f}`);
if (fs.existsSync(path.join(ROOT, 'data', 'diagrams'))) items.push('data/diagrams');

// 暂存目录：复制白名单内容，必要时改写 package.json 版本号（测试/发布升版用，不污染工作区）
const stage = fs.mkdtempSync(path.join(os.tmpdir(), 'gkchem-update-stage-'));
function copyRec(src, dst) {
  const st = fs.statSync(src);
  if (st.isDirectory()) { fs.mkdirSync(dst, { recursive: true }); for (const ent of fs.readdirSync(src)) copyRec(path.join(src, ent), path.join(dst, ent)); }
  else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}
for (const rel of items) copyRec(path.join(ROOT, rel), path.join(stage, rel));
if (version !== String(pkg.version)) {
  const p = path.join(stage, 'package.json');
  const sp = JSON.parse(fs.readFileSync(p, 'utf8')); sp.version = version; fs.writeFileSync(p, JSON.stringify(sp, null, 2));
}
fs.writeFileSync(path.join(stage, 'data', 'update-notes.json'), JSON.stringify({ notes }, null, 2));

const zipName = `update-${version}.zip`;
const zipPath = path.join(OUT, zipName);
if (fs.existsSync(zipPath)) fs.unlinkSync(zipPath);
const stageEntries = fs.readdirSync(stage);
let r = spawnSync('tar', ['-a', '-cf', zipPath, '-C', stage, ...stageEntries], { encoding: 'utf8' });
if (r.status !== 0 || !fs.existsSync(zipPath)) {
  const ps = `Compress-Archive -Path ${stageEntries.map((f) => `'${path.join(stage, f).replace(/'/g, "''")}'`).join(',')} -DestinationPath '${zipPath.replace(/'/g, "''")}' -Force`;
  r = spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
  if (r.status !== 0 || !fs.existsSync(zipPath)) { console.error('打包失败：', r.stderr || r.stdout); process.exit(1); }
}
fs.rmSync(stage, { recursive: true, force: true });
const buf = fs.readFileSync(zipPath);
const sha256 = crypto.createHash('sha256').update(buf).digest('hex');
const manifest = { version, notes, publishedAt: new Date().toISOString(), url: zipName, sha256, size: buf.length };
fs.writeFileSync(path.join(OUT, 'latest.json'), JSON.stringify(manifest, null, 2));
console.log(`更新包已生成：${zipPath}`);
console.log(`latest.json 已生成：${path.join(OUT, 'latest.json')}`);
console.log(`版本 v${version} · ${(buf.length / 1024 / 1024).toFixed(2)} MB · SHA256 ${sha256}`);
