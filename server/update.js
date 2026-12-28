// 在线更新：检查更新源 → 下载/读取更新包 → SHA256 校验 → 备份 → 应用 → 自重启；支持回滚与离线更新包
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { spawn, spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const ROOT = path.resolve(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const UPDATES = path.join(DATA, 'updates');
const STAGING = path.join(UPDATES, 'staging');
const DOWNLOADS = path.join(UPDATES, 'downloads');
const PENDING = path.join(UPDATES, 'pending');
const BACKUPS = path.join(UPDATES, 'backups');
const CONFIG_FILE = path.join(DATA, 'update-config.json');
const STATE_FILE = path.join(DATA, 'update-state.json');
const MAX_PACKAGE = 300 * 1024 * 1024;
const KEEP_BACKUPS = 3;
export const DEFAULT_MANIFEST_URL = 'https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry/releases/latest/download/latest.json';

fs.mkdirSync(UPDATES, { recursive: true });

export function appVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || '0.0.0'; } catch { return '0.0.0'; }
}
function readConfig() {
  let cfg = { manifestUrl: DEFAULT_MANIFEST_URL };
  try { cfg = { ...cfg, ...JSON.parse(fs.readFileSync(CONFIG_FILE, 'utf8')) }; } catch { /* ignore */ }
  if (process.env.UPDATE_MANIFEST_URL) cfg.manifestUrl = process.env.UPDATE_MANIFEST_URL;
  return cfg;
}
export function saveUpdateConfig(patch) {
  const cur = readConfig();
  const next = { manifestUrl: String(patch?.manifestUrl ?? cur.manifestUrl ?? '').trim().slice(0, 500) };
  if (next.manifestUrl && !/^(https?:\/\/|file:\/\/)/.test(next.manifestUrl) && !path.isAbsolute(next.manifestUrl)) {
    throw new Error('更新源地址需为 http(s):// 链接或本机绝对路径');
  }
  fs.writeFileSync(CONFIG_FILE, JSON.stringify(next, null, 2));
  return next;
}
function readState() { try { return JSON.parse(fs.readFileSync(STATE_FILE, 'utf8')); } catch { return null; } }
function writeState(s) { fs.writeFileSync(STATE_FILE, JSON.stringify(s, null, 2)); }

export function compareVersions(a, b) {
  const pa = String(a || '0').replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').replace(/^v/i, '').split(/[.-]/).map((x) => parseInt(x, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}
function sha256File(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}
function listBackups() {
  try {
    return fs.readdirSync(BACKUPS).filter((f) => fs.statSync(path.join(BACKUPS, f)).isDirectory()).sort().reverse().map((name) => {
      const metaFile = path.join(BACKUPS, name, 'backup-meta.json');
      let meta = {}; try { meta = JSON.parse(fs.readFileSync(metaFile, 'utf8')); } catch { /* ignore */ }
      return { name, ...meta };
    });
  } catch { return []; }
}

export function getUpdateStatus() {
  const cfg = readConfig();
  return {
    version: appVersion(),
    manifestUrl: cfg.manifestUrl || '',
    state: readState(),
    backups: listBackups().slice(0, KEEP_BACKUPS),
    platform: process.platform,
    restartSupported: process.platform === 'win32' || process.platform === 'linux',
  };
}

async function fetchManifest(manifestUrl) {
  const url = String(manifestUrl || readConfig().manifestUrl || '').trim();
  if (!url) throw new Error('尚未配置更新源地址，请在设置中填写 latest.json 地址或上传离线更新包');
  let text;
  if (/^https?:\/\//i.test(url)) {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 15000);
    try {
      const r = await fetch(url, { signal: ctrl.signal, headers: { 'cache-control': 'no-cache' } });
      if (!r.ok) throw new Error(`更新源返回 HTTP ${r.status}`);
      text = await r.text();
    } finally { clearTimeout(timer); }
  } else {
    const file = url.startsWith('file://') ? fileURLToPath(url) : url;
    if (!fs.existsSync(file)) throw new Error('更新源文件不存在：' + file);
    text = fs.readFileSync(file, 'utf8');
  }
  let m;
  try { m = JSON.parse(text); } catch { throw new Error('更新源 latest.json 不是有效 JSON'); }
  if (!m || !m.version || !m.url) throw new Error('latest.json 缺少 version 或 url 字段');
  if (!/^\d+\.\d+\.\d+/.test(String(m.version))) throw new Error('latest.json 的 version 格式应为 x.y.z');
  const base = /^https?:\/\//i.test(url) ? url : undefined;
  let downloadUrl = String(m.url);
  if (base && !/^https?:\/\//i.test(downloadUrl)) downloadUrl = new URL(downloadUrl, base).toString();
  if (!/^https?:\/\//i.test(downloadUrl) && !path.isAbsolute(downloadUrl)) {
    const dir = /^https?:\/\//i.test(url) ? '' : path.dirname(url.startsWith('file://') ? fileURLToPath(url) : url);
    downloadUrl = path.resolve(dir, downloadUrl);
  }
  return {
    version: String(m.version), notes: String(m.notes || ''), publishedAt: String(m.publishedAt || ''),
    url: downloadUrl, sha256: String(m.sha256 || '').toLowerCase(), size: Number(m.size) || 0,
    manifestUrl: url,
  };
}

export async function checkForUpdate(manifestUrl) {
  const cur = appVersion();
  const m = await fetchManifest(manifestUrl);
  return { currentVersion: cur, latestVersion: m.version, available: compareVersions(m.version, cur) > 0, notes: m.notes, publishedAt: m.publishedAt, sha256: m.sha256, size: m.size, url: m.url, manifestUrl: m.manifestUrl, canApply: compareVersions(m.version, cur) >= 0 };
}

function runTar(args) {
  const r = spawnSync('tar', args, { encoding: 'utf8', windowsHide: true });
  if (r.status !== 0) throw new Error(`tar 解压失败：${(r.stderr || r.stdout || '').slice(0, 300)}`);
}
function validateStaging(stageDir, expectedVersion) {
  const pkgFile = path.join(stageDir, 'package.json');
  if (!fs.existsSync(pkgFile)) throw new Error('更新包缺少 package.json');
  const pkg = JSON.parse(fs.readFileSync(pkgFile, 'utf8'));
  if (!pkg.version) throw new Error('更新包 package.json 缺少 version');
  if (expectedVersion && String(pkg.version) !== String(expectedVersion)) throw new Error(`更新包版本不一致：期望 ${expectedVersion}，实际 ${pkg.version}`);
  if (!fs.existsSync(path.join(stageDir, 'server', 'index.js'))) throw new Error('更新包缺少 server/index.js');
  if (!fs.existsSync(path.join(stageDir, 'dist', 'index.html'))) throw new Error('更新包缺少 dist/index.html（请使用构建后的更新包）');
  return pkg;
}
function isAppPath(rel) {
  const p = rel.split(/[\\/]/).join('/');
  if (/^server\//.test(p) || /^dist\//.test(p) || /^scripts\//.test(p)) return true;
  if (['package.json', 'package-lock.json', 'README.md'].includes(p)) return true;
  if (p === 'data/knowledge-graph.json' || p === 'data/region-exam-seed.json') return true;
  if (/^data\/[^/]*-seed\.json$/.test(p)) return true;
  if (/^data\/corpus\/[^/]+\.json$/.test(p)) return true;
  if (/^data\/diagrams\//.test(p)) return true;
  return false;
}
function listFiles(dir, base = dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) listFiles(full, base, out);
    else out.push(path.relative(base, full).split(path.sep).join('/'));
  }
  return out;
}
function copyIntoRoot(srcRoot, backupDir) {
  // 先复制白名单文件；任一失败则从 backupDir 回滚
  const rels = listFiles(srcRoot).filter(isAppPath);
  const copied = [];
  try {
    for (const rel of rels) {
      const src = path.join(srcRoot, rel);
      const dst = path.join(ROOT, rel);
      fs.mkdirSync(path.dirname(dst), { recursive: true });
      const existed = fs.existsSync(dst);
      if (existed) {
        const bak = path.join(backupDir, rel);
        fs.mkdirSync(path.dirname(bak), { recursive: true });
        fs.copyFileSync(dst, bak);
        copied.push({ rel, existed: true });
      } else { copied.push({ rel, existed: false }); }
      fs.copyFileSync(src, dst);
    }
    return copied;
  } catch (e) {
    console.error('[update] 复制失败，开始回滚:', e.message);
    for (const c of copied.reverse()) {
      const dst = path.join(ROOT, c.rel);
      try {
        if (c.existed) fs.copyFileSync(path.join(backupDir, c.rel), dst); else fs.unlinkSync(dst);
      } catch { /* ignore */ }
    }
    throw new Error('应用更新包失败，已自动回滚：' + e.message);
  }
}
function pruneBackups() {
  try {
    const dirs = fs.readdirSync(BACKUPS).filter((f) => fs.statSync(path.join(BACKUPS, f)).isDirectory()).sort();
    while (dirs.length > KEEP_BACKUPS) {
      const old = dirs.shift();
      fs.rmSync(path.join(BACKUPS, old), { recursive: true, force: true });
    }
  } catch { /* ignore */ }
}
function scheduleRestart() {
  const script = `setTimeout(()=>{const {spawn}=require('child_process');const p=spawn(process.execPath,['server/index.js'],{cwd:${JSON.stringify(ROOT)},detached:true,stdio:'ignore',env:process.env});p.unref();},1200);`;
  const child = spawn(process.execPath, ['-e', script], { cwd: ROOT, detached: true, stdio: 'ignore', windowsHide: true });
  child.unref();
}
async function downloadZip(url, dest) {
  if (/^https?:\/\//i.test(url)) {
    const ctrl = new AbortController(); const timer = setTimeout(() => ctrl.abort(), 180000);
    try {
      const r = await fetch(url, { signal: ctrl.signal });
      if (!r.ok) throw new Error(`下载更新包失败 HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (buf.length > MAX_PACKAGE) throw new Error('更新包超过大小限制');
      fs.writeFileSync(dest, buf);
      return buf.length;
    } finally { clearTimeout(timer); }
  }
  const file = url.startsWith('file://') ? fileURLToPath(url) : url;
  if (!fs.existsSync(file)) throw new Error('更新包文件不存在：' + file);
  if (fs.statSync(file).size > MAX_PACKAGE) throw new Error('更新包超过大小限制');
  fs.copyFileSync(file, dest);
  return fs.statSync(dest).size;
}

export async function applyUpdate(opts = {}) {
  const oldVersion = appVersion();
  let m;
  let zipFile;
  let cleanup = [];
  if (opts.pendingToken) {
    if (!/^[a-f0-9]{16,64}\.zip$/.test(String(opts.pendingToken))) throw new Error('离线更新包标识非法');
    zipFile = path.join(PENDING, opts.pendingToken);
    if (!fs.existsSync(zipFile)) throw new Error('离线更新包不存在或已过期，请重新上传');
    const stagePre = path.join(STAGING, `upload-${Date.now()}`);
    fs.mkdirSync(stagePre, { recursive: true });
    runTar(['-xf', zipFile, '-C', stagePre]);
    const pkg = validateStaging(stagePre, opts.version || undefined);
    m = { version: String(pkg.version), notes: String(pkg.updateNotes || opts.notes || '离线更新包'), sha256: sha256File(zipFile), size: fs.statSync(zipFile).size, url: '' };
    fs.rmSync(stagePre, { recursive: true, force: true });
  } else {
    m = await fetchManifest(opts.manifestUrl);
    if (opts.version && String(opts.version) !== m.version) throw new Error('待更新版本与更新源不一致，请重新检查更新');
    if (!opts.force && compareVersions(m.version, oldVersion) < 0) throw new Error(`更新源版本 ${m.version} 低于当前版本 ${oldVersion}，已拒绝`);
    fs.mkdirSync(DOWNLOADS, { recursive: true });
    zipFile = path.join(DOWNLOADS, `update-${m.version}-${Date.now()}.zip`);
    await downloadZip(m.url, zipFile);
    const actualSize = fs.statSync(zipFile).size;
    if (m.size && actualSize !== m.size) throw new Error(`更新包大小校验失败：期望 ${m.size}，实际 ${actualSize}`);
    const actualSha = sha256File(zipFile);
    if (!m.sha256) throw new Error('更新源未提供 sha256，已拒绝安装');
    if (actualSha !== m.sha256) throw new Error(`更新包 SHA256 校验失败（期望 ${m.sha256.slice(0, 12)}…，实际 ${actualSha.slice(0, 12)}…）`);
    cleanup.push(zipFile);
  }

  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const stageDir = path.join(STAGING, `${stamp}-${m.version}`);
  const backupDir = path.join(BACKUPS, `${stamp}-${oldVersion}`);
  fs.mkdirSync(stageDir, { recursive: true });
  fs.mkdirSync(backupDir, { recursive: true });
  try {
    runTar(['-xf', zipFile, '-C', stageDir]);
    const pkg = validateStaging(stageDir, m.version);
    const newVersion = String(pkg.version || m.version);
    if (compareVersions(newVersion, oldVersion) < 0 && !opts.force) throw new Error(`更新包版本 ${newVersion} 低于当前版本 ${oldVersion}`);
    // 记录被替换文件的相对清单（仅作审计/回滚辅助）
    fs.writeFileSync(path.join(backupDir, 'backup-meta.json'), JSON.stringify({ fromVersion: oldVersion, toVersion: newVersion, createdAt: new Date().toISOString() }, null, 2));
    copyIntoRoot(stageDir, backupDir);
    const state = { status: 'applied', fromVersion: oldVersion, toVersion: newVersion, notes: m.notes || '', appliedAt: new Date().toISOString(), backupDir: path.basename(backupDir), needsRestart: true };
    writeState(state);
    pruneBackups();
    const shouldRestart = opts.restart !== false && process.env.GKCHEM_NO_RESTART !== '1';
    if (shouldRestart) {
      scheduleRestart();
      setTimeout(() => process.exit(0), 400);
    }
    return { ok: true, fromVersion: oldVersion, toVersion: newVersion, notes: m.notes || '', backup: path.basename(backupDir), restarting: shouldRestart };
  } finally {
    try { fs.rmSync(stageDir, { recursive: true, force: true }); } catch { /* ignore */ }
    for (const f of cleanup) { try { fs.unlinkSync(f); } catch { /* ignore */ } }
  }
}

export function rollbackLatest(opts = {}) {
  const backups = fs.readdirSync(BACKUPS).filter((f) => fs.statSync(path.join(BACKUPS, f)).isDirectory()).sort();
  if (!backups.length) throw new Error('没有可回滚的更新备份');
  const name = backups[backups.length - 1];
  const dir = path.join(BACKUPS, name);
  const metaFile = path.join(dir, 'backup-meta.json');
  const meta = fs.existsSync(metaFile) ? JSON.parse(fs.readFileSync(metaFile, 'utf8')) : {};
  const rels = listFiles(dir).filter((r) => r !== 'backup-meta.json' && isAppPath(r));
  for (const rel of rels) {
    const src = path.join(dir, rel); const dst = path.join(ROOT, rel);
    fs.mkdirSync(path.dirname(dst), { recursive: true });
    fs.copyFileSync(src, dst);
  }
  const cur = appVersion();
  const state = { status: 'rolled_back', fromVersion: cur, toVersion: meta.fromVersion || cur, rolledBackAt: new Date().toISOString(), backupDir: name, needsRestart: true };
  writeState(state);
  const shouldRestart = opts.restart !== false && process.env.GKCHEM_NO_RESTART !== '1';
  if (shouldRestart) { scheduleRestart(); setTimeout(() => process.exit(0), 400); }
  return { ok: true, restoredFrom: name, version: meta.fromVersion || '', restarting: shouldRestart };
}

export function previewPendingZip(zipPath) {
  if (!fs.existsSync(zipPath)) throw new Error('未收到更新包文件');
  const st = fs.statSync(zipPath);
  if (!st.size || st.size > MAX_PACKAGE) throw new Error('更新包大小非法（上限 300MB）');
  const tmp = path.join(STAGING, `preview-${Date.now()}`);
  fs.mkdirSync(tmp, { recursive: true });
  try {
    runTar(['-xf', zipPath, '-C', tmp]);
    const pkg = validateStaging(tmp);
    const sha = sha256File(zipPath);
    fs.mkdirSync(PENDING, { recursive: true });
    const token = `${sha.slice(0, 32)}.zip`;
    fs.copyFileSync(zipPath, path.join(PENDING, token));
    return { token, version: String(pkg.version), notes: String(pkg.updateNotes || ''), sha256: sha, size: st.size, currentVersion: appVersion(), newer: compareVersions(String(pkg.version), appVersion()) > 0 };
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch { /* ignore */ }
    try { fs.unlinkSync(zipPath); } catch { /* ignore */ }
  }
}
