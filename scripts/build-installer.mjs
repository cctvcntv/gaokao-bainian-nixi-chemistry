// 制作 Windows exe 安装包：内置 Node 运行时 + 前端 + 服务端 + 五地区内容种子 + 基线数据库
// 用法: node --no-warnings scripts/build-installer.mjs
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const OUT_DIR = path.resolve(ROOT, '..', '安装包');
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
const VERSION = pkg.version;
const INSTALLER_NAME = `高考百日逆袭（化学）安装包.exe`;
const CSC = ['C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe', 'C:/Windows/Microsoft.NET/Framework/v4.0.30319/csc.exe'].find((p) => fs.existsSync(p));
if (!CSC) { console.error('未找到 .NET Framework csc.exe，无法编译安装程序'); process.exit(1); }
if (!fs.existsSync(path.join(ROOT, 'dist', 'index.html'))) { console.error('缺少 dist/index.html，请先执行 npm run build'); process.exit(1); }
fs.mkdirSync(OUT_DIR, { recursive: true });

const BUILD = fs.mkdtempSync(path.join(os.tmpdir(), 'gkchem-installer-build-'));
const PAYLOAD = path.join(BUILD, 'payload');
const APP = path.join(PAYLOAD, 'app');
fs.mkdirSync(APP, { recursive: true });
function log(s) { console.log('[installer] ' + s); }
function copyRec(src, dst, filter) {
  if (!fs.existsSync(src)) return;
  const st = fs.statSync(src);
  if (st.isDirectory()) {
    fs.mkdirSync(dst, { recursive: true });
    for (const ent of fs.readdirSync(src)) {
      if (filter && !filter(ent, path.join(src, ent), true)) continue;
      copyRec(path.join(src, ent), path.join(dst, ent), filter);
    }
  } else { fs.mkdirSync(path.dirname(dst), { recursive: true }); fs.copyFileSync(src, dst); }
}

log(`版本 v${VERSION}，构建目录 ${BUILD}`);

// 1) 拷贝应用文件（不包含运行期数据库/日志/备份/依赖）
for (const d of ['server', 'dist', 'scripts', 'docs', 'installer']) copyRec(path.join(ROOT, d), path.join(APP, d));
for (const f of ['README.md', 'package.json', 'package-lock.json', 'LICENSE']) fs.copyFileSync(path.join(ROOT, f), path.join(APP, f));

// 2) 数据内容种子（app.db 以 app.db.seed 形式随包，首次安装才复制为 app.db）
const DATA_OUT = path.join(APP, 'data');
fs.mkdirSync(path.join(DATA_OUT, 'uploads'), { recursive: true });
for (const f of ['knowledge-graph.json', 'region-exam-seed.json', 'lessons-seed.json', 'tutorials-seed.json', 'practice-seed.json', 'flashcards-seed.json', 'bridge-seed.json', 'license-secret.txt']) {
  const src = path.join(ROOT, 'data', f);
  if (fs.existsSync(src)) fs.copyFileSync(src, path.join(DATA_OUT, f));
}
for (const d of ['corpus', 'diagrams']) copyRec(path.join(ROOT, 'data', d), path.join(DATA_OUT, d), (name) => name !== 'raw' || true);
// 项目根文档
if (fs.existsSync(path.join(ROOT, 'docs', 'logs'))) {
  // 日志不进安装包，减小体积
  fs.rmSync(path.join(APP, 'docs', 'logs'), { recursive: true, force: true });
}

// 3) 基线数据库：确保无 WAL 残留、无登录令牌与测试账号，然后复制为 app.db.seed
log('准备基线数据库…');
const dbCheck = spawnSync(process.execPath, ['--no-warnings', '-e', `
const { DatabaseSync } = require('node:sqlite');
const db = new DatabaseSync(${JSON.stringify(path.join(ROOT, 'data', 'app.db'))});
db.exec('DELETE FROM auth_tokens');
db.exec('PRAGMA wal_checkpoint(TRUNCATE)');
db.close();
`], { encoding: 'utf8' });
if (dbCheck.status !== 0) { console.error(dbCheck.stderr); process.exit(1); }
fs.copyFileSync(path.join(ROOT, 'data', 'app.db'), path.join(DATA_OUT, 'app.db.seed'));
for (const suffix of ['-wal', '-shm']) { const f = path.join(ROOT, 'data', 'app.db' + suffix); if (fs.existsSync(f)) { try { fs.unlinkSync(f); } catch { /* ignore */ } } }

// 4) 最小运行时依赖（仅 express + multer）
log('安装运行时依赖（express + multer）…');
fs.writeFileSync(path.join(APP, 'package.json'), JSON.stringify({ name: 'bainian-chemistry-runtime', private: true, type: 'module', dependencies: { express: '^4.21.2', multer: '^1.4.5-lts.1' } }, null, 2));
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const ni = spawnSync(npmCmd, ['install', '--omit=dev', '--no-audit', '--no-fund', '--no-package-lock'], { cwd: APP, encoding: 'utf8', shell: process.platform === 'win32' });
if (ni.status !== 0) { console.error('依赖安装失败：', ni.stderr || ni.stdout); process.exit(1); }
fs.copyFileSync(path.join(ROOT, 'package.json'), path.join(APP, 'package.json'));

// 5) 内置 Node 运行时
const nodeExe = process.execPath;
log(`内置 Node 运行时：${nodeExe}`);
fs.copyFileSync(nodeExe, path.join(APP, 'node.exe'));

// 6) 生成应用图标
const iconPath = path.join(BUILD, 'app.ico');
const iconPs = `
Add-Type -AssemblyName System.Drawing
$bmp = New-Object System.Drawing.Bitmap 64,64
$g = [System.Drawing.Graphics]::FromImage($bmp)
$g.SmoothingMode = 'AntiAlias'
$g.Clear([System.Drawing.Color]::Transparent)
$brush = New-Object System.Drawing.SolidBrush ([System.Drawing.Color]::FromArgb(47,122,89))
$g.FillEllipse($brush, 2, 2, 60, 60)
$font = New-Object System.Drawing.Font('Segoe UI', 34, [System.Drawing.FontStyle]::Bold)
$sf = New-Object System.Drawing.StringFormat
$sf.Alignment = 'Center'; $sf.LineAlignment = 'Center'
$g.DrawString('化', $font, [System.Drawing.Brushes]::White, (New-Object System.Drawing.RectangleF(0,0,64,64)), $sf)
$hIcon = $bmp.GetHicon()
$icon = [System.Drawing.Icon]::FromHandle($hIcon)
$fs = [System.IO.File]::Create(${JSON.stringify(iconPath)})
$icon.Save($fs); $fs.Close()
$g.Dispose(); $bmp.Dispose()
`;
const ip = spawnSync('powershell.exe', ['-NoProfile', '-Command', iconPs], { encoding: 'utf8' });
if (ip.status !== 0 || !fs.existsSync(iconPath)) log('图标生成失败（将使用默认图标）：' + (ip.stderr || '').slice(0, 200));

// 7) 编译启动器 / 卸载器
function csc(args, label) {
  const r = spawnSync(CSC, args, { encoding: 'utf8' });
  if (r.status !== 0) { console.error(`[csc] ${label} 编译失败：\n${r.stdout}\n${r.stderr}`); process.exit(1); }
  log(`${label} 编译完成`);
}
const commonRefs = ['/r:System.dll', '/r:System.Core.dll', '/r:System.Windows.Forms.dll', '/r:System.Drawing.dll'];
csc(['/nologo', '/target:winexe', `/out:${path.join(APP, '百日逆袭.exe')}`, ...(fs.existsSync(iconPath) ? [`/win32icon:${iconPath}`] : []), ...commonRefs, path.join(ROOT, 'installer', 'launcher.cs')], '启动器');
csc(['/nologo', '/target:winexe', `/out:${path.join(APP, '卸载.exe')}`, ...(fs.existsSync(iconPath) ? [`/win32icon:${iconPath}`] : []), ...commonRefs, '/r:System.Management.dll', path.join(ROOT, 'installer', 'uninstaller.cs')], '卸载器');

// 8) 打包 payload.zip
log('打包应用载荷…');
const payloadZip = path.join(BUILD, 'payload.zip');
const entries = fs.readdirSync(APP);
const tar = spawnSync('tar', ['-a', '-cf', payloadZip, '-C', APP, ...entries], { encoding: 'utf8' });
if (tar.status !== 0 || !fs.existsSync(payloadZip)) {
  const ps = `Compress-Archive -Path ${entries.map((f) => `'${path.join(APP, f).replace(/'/g, "''")}'`).join(',')} -DestinationPath '${payloadZip.replace(/'/g, "''")}' -Force`;
  const r = spawnSync('powershell.exe', ['-NoProfile', '-Command', ps], { encoding: 'utf8' });
  if (r.status !== 0) { console.error('载荷打包失败：', r.stderr); process.exit(1); }
}
log(`载荷大小：${(fs.statSync(payloadZip).size / 1024 / 1024).toFixed(2)} MB`);

// 9) 编译安装程序并嵌入载荷
const outExe = path.join(OUT_DIR, INSTALLER_NAME);
if (fs.existsSync(outExe)) fs.unlinkSync(outExe);
log('编译安装程序…');
csc(['/nologo', '/target:winexe', `/out:${outExe}`, ...(fs.existsSync(iconPath) ? [`/win32icon:${iconPath}`] : []), ...commonRefs,
  '/r:System.IO.Compression.dll', '/r:System.IO.Compression.FileSystem.dll', '/r:Microsoft.CSharp.dll',
  `/resource:${payloadZip},payload.zip`, path.join(ROOT, 'installer', 'installer.cs')], '安装程序');

const exeBuf = fs.readFileSync(outExe);
const sha256 = crypto.createHash('sha256').update(exeBuf).digest('hex');
fs.writeFileSync(path.join(OUT_DIR, 'SHA256SUMS-化学.txt'), `${sha256}  ${INSTALLER_NAME}\n`);
const readme = `# 百日逆袭 · 高考化学 v${VERSION} 安装说明

## 一、安装
1. 双击运行 \`${INSTALLER_NAME}\`（约 ${(exeBuf.length / 1024 / 1024).toFixed(0)} MB，已内置 Node.js 运行时，无需另装环境）。
2. 选择安装目录（默认 \`%LOCALAPPDATA%\\BainianNixi-Chemistry\`），点击「开始安装」。
3. 安装完成后自动创建桌面与开始菜单快捷方式；双击「百日逆袭（化学）」即启动本地服务并打开浏览器（http://127.0.0.1:8791）。
4. 默认账号：\`student / 123456\`（首次登录后请在「设置」修改密码）。

## 二、支持范围
- 五地区化学卷（均为 100 分制）：北京卷（2020–2026，133 题）、贵州卷（2025，18 题）、新课标卷（2025，11 题）、天津卷（2025，16 题）、上海卷（2025，5 道综合大题）；共 183 道真题。
- 初高衔接「化学入门桥」：4 大模块 12 个衔接专题（化学用语与计量、离子反应与反应原理、物质结构与周期律、有机化学与实验），每个专题含初中/高中对比、核心讲解、手把手例题、易错点与 3 道衔接自测，共 36 道自测题。
- 60 个知识点、360 道 AI 章节练习、60 份系统讲义、60 份零基础通俗教程、60 张 SVG 示意图、527 张闪卡。
- 学习数据导出/导入恢复（含初高衔接进度）；系统在线更新（默认 GitHub Releases 源 / 离线更新包）与一键回滚。

## 三、重装系统后的数据恢复
1. 重装前：登录 → 设置 → 学习数据备份与恢复 → 「导出学习数据」（得到 \`bainian-chemistry-账号-地区-日期.json\`）。
2. 重装后：重新安装本程序，注册**相同地区**的账号（用户名可与原来一致），进入设置 → 「选择备份文件恢复」→ 确认覆盖恢复。
3. 导入前系统会自动在 \`data\\backups\\\` 生成数据库快照；跨地区导入会被拒绝。

## 四、在线更新
- 默认更新源已指向 GitHub 项目发布页：\`https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry/releases/latest/download/latest.json\`。设置 → 系统在线更新 → 直接点击「检查更新」→「立即更新」即可（需能访问 GitHub）。
- 也可改为局域网/自建更新源（\`npm run serve:updates\` 托管 releases 目录，例如 \`http://192.168.x.x:8792/latest.json\`）。更新包含 SHA256 校验、自动备份、自动重启与一键回滚。
- 离线更新：在开发机运行 \`npm run make:update\` 生成 \`releases\\update-版本号.zip\`，在设置页「上传离线更新包」即可；GitHub Release 页面也提供更新包下载。
- 升级安装（覆盖安装到同一目录）不会覆盖已有 \`data\\app.db\` 与 \`data\\uploads\`。
- 项目主页：\`https://github.com/cctvcntv/gaokao-bainian-nixi-chemistry\`（GitHub 仓库名采用 ASCII，软件名称仍为「高考百日逆袭（化学）」）。

## 五、卸载
- 开始菜单「百日逆袭（化学）」→「卸载」，或运行安装目录下 \`卸载.exe\`；可选择是否保留学习数据。

## 六、文件校验
SHA256：\`${sha256}\`

## 七、版权与许可
- Copyright (c) 2026 吴兵 (Wu Bing). All rights reserved. 版权归作者所有，不得用于商业用途。
- 本项目采用 PolyForm Noncommercial License 1.0.0 非商业许可，完整条款见安装目录下 \`LICENSE\` 文件；商业授权请联系作者吴兵（13520011319、17611186113）。
`;
fs.writeFileSync(path.join(OUT_DIR, '安装说明-化学.md'), readme);

// 清理临时构建目录
try { fs.rmSync(BUILD, { recursive: true, force: true }); } catch { /* ignore */ }
log(`安装包已生成：${outExe}`);
log(`大小：${(exeBuf.length / 1024 / 1024).toFixed(2)} MB`);
log(`SHA256：${sha256}`);
