// 局域网/本机更新源：静态托管 releases 目录（latest.json + update-*.zip）
// 用法: node --no-warnings scripts/serve-updates.mjs [目录] [端口]
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const DIR = path.resolve(process.argv[2] || path.join(ROOT, 'releases'));
const PORT = Number(process.argv[3] || process.env.UPDATE_PORT || 8792);
if (!fs.existsSync(DIR)) { console.error('更新源目录不存在：' + DIR); process.exit(1); }

const server = http.createServer((req, res) => {
  const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
  const rel = urlPath === '/' ? 'latest.json' : urlPath.replace(/^\/+/, '');
  const file = path.resolve(DIR, rel);
  if (!file.startsWith(DIR + path.sep) && file !== DIR) { res.writeHead(403); return res.end('forbidden'); }
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  const ext = path.extname(file).toLowerCase();
  const type = ext === '.json' ? 'application/json; charset=utf-8' : ext === '.zip' ? 'application/zip' : 'application/octet-stream';
  res.writeHead(200, { 'Content-Type': type, 'Content-Length': fs.statSync(file).size, 'Cache-Control': 'no-store', 'Access-Control-Allow-Origin': '*' });
  fs.createReadStream(file).pipe(res);
});
server.listen(PORT, '0.0.0.0', () => {
  console.log(`[updates] 更新源目录：${DIR}`);
  console.log(`[updates] 本机更新源：http://127.0.0.1:${PORT}/latest.json`);
  for (const list of Object.values(os.networkInterfaces())) for (const ni of list || []) {
    if (ni.family === 'IPv4' && !ni.internal) console.log(`[updates] 局域网更新源：http://${ni.address}:${PORT}/latest.json`);
  }
});
