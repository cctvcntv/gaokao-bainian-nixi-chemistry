// 学习数据导出 / 导入恢复（仅当前登录账号；不导出密码、令牌、系统授权与视频文件）
import fs from 'node:fs';
import path from 'node:path';
import { db, DATA_DIR, ROOT, KG, normalizeRegion, getUserPrefs, getUserById, DEFAULT_USER } from './db.js';

export const BACKUP_FORMAT = 'bainian-nixi-chemistry-backup';
export const BACKUP_VERSION = 1;

// 导出/导入的表与主键策略：autoinc 表不保留 id，其余保留复合主键字段
const TABLES = [
  { name: 'attempts', autoInc: true },
  { name: 'mastery', autoInc: false },
  { name: 'review_items', autoInc: false },
  { name: 'daily', autoInc: false },
  { name: 'achievements', autoInc: false },
  { name: 'exams', autoInc: true },
  { name: 'chat_messages', autoInc: true },
  { name: 'plan_tasks', autoInc: true },
  { name: 'pet', autoInc: false, single: true },
  { name: 'focus_sessions', autoInc: true },
  { name: 'score_snapshots', autoInc: false },
  { name: 'streak_state', autoInc: false, single: true },
  { name: 'flashcard_reviews', autoInc: false },
  { name: 'quick_quizzes', autoInc: true },
  { name: 'campaign_badges', autoInc: false },
  { name: 'bridge_progress', autoInc: false },
];

function appVersion() {
  try { return JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version || '0.0.0'; } catch { return '0.0.0'; }
}
function tableColumns(name) {
  try { return db.prepare(`PRAGMA table_info(${name})`).all().map((r) => r.name); } catch { return []; }
}
function backupsDir() { return path.join(DATA_DIR, 'backups'); }

export function exportUserData(userId) {
  const user = getUserById(userId);
  if (!user) throw new Error('用户不存在');
  const prefs = getUserPrefs(userId);
  const data = { user_prefs: Object.entries(prefs).map(([key, value]) => ({ key, value: String(value) })) };
  const counts = { user_prefs: data.user_prefs.length };
  for (const t of TABLES) {
    const cols = tableColumns(t.name);
    if (!cols.length) { data[t.name] = []; counts[t.name] = 0; continue; }
    const rows = db.prepare(`SELECT * FROM ${t.name} WHERE user_id=?`).all(userId).map((r) => {
      const o = { ...r };
      delete o.user_id;
      if (t.autoInc) delete o.id;
      return o;
    });
    data[t.name] = rows;
    counts[t.name] = rows.length;
  }
  return {
    format: BACKUP_FORMAT,
    formatVersion: BACKUP_VERSION,
    appVersion: appVersion(),
    exportedAt: new Date().toISOString(),
    user: { username: user.username, displayName: user.displayName, region: user.region, regionLabel: KG.regionMeta?.[user.region]?.label || user.region },
    counts,
    data,
  };
}

function coerceValue(col, v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object') return JSON.stringify(v);
  if (typeof v === 'boolean') return v ? 1 : 0;
  return v;
}

export function inspectBackup(payload) {
  if (!payload || typeof payload !== 'object') throw new Error('备份内容不是有效 JSON 对象');
  if (payload.format !== BACKUP_FORMAT) throw new Error('备份文件格式不匹配（不是百日逆袭·高考化学的学习数据备份）');
  if (Number(payload.formatVersion) !== BACKUP_VERSION) throw new Error(`备份版本不受支持：${payload.formatVersion}`);
  if (!payload.user || !payload.user.region || !payload.data) throw new Error('备份文件缺少必要字段');
  if (!KG.regionMeta?.[payload.user.region]) throw new Error('备份中的试卷地区无法识别');
  const counts = {};
  for (const t of TABLES) {
    const rows = payload.data[t.name];
    if (rows !== undefined && !Array.isArray(rows)) throw new Error(`备份表 ${t.name} 格式错误`);
    counts[t.name] = Array.isArray(rows) ? rows.length : 0;
  }
  return { ...payload.user, exportedAt: payload.exportedAt, appVersion: payload.appVersion, counts };
}

export function importUserData(userId, payload, opts = {}) {
  if (opts.mode && opts.mode !== 'replace') throw new Error('仅支持 replace（覆盖恢复）模式');
  const user = getUserById(userId);
  if (!user) throw new Error('用户不存在');
  const info = inspectBackup(payload);
  if (normalizeRegion(payload.user.region) !== user.region) {
    throw new Error(`备份属于「${info.regionLabel || payload.user.region}」，当前账号是「${KG.regionMeta?.[user.region]?.label || user.region}」；请先用相同地区注册账号再恢复`);
  }
  const data = payload.data;

  // 1) 导入前一致性备份（VACUUM INTO 生成可恢复快照，保留最近 5 份）
  fs.mkdirSync(backupsDir(), { recursive: true });
  const stamp = new Date().toISOString().replace(/[-:T]/g, '').slice(0, 14);
  const backupFile = path.join(backupsDir(), `pre-import-${stamp}.db`);
  try { db.exec(`VACUUM INTO '${backupFile.replace(/'/g, "''")}'`); } catch (e) { console.error('[import] 预备份失败（继续导入）:', e.message); }
  try {
    const list = fs.readdirSync(backupsDir()).filter((f) => /^pre-import-\d+\.db$/.test(f)).sort();
    while (list.length > 5) { fs.unlinkSync(path.join(backupsDir(), list.shift())); }
  } catch { /* ignore */ }

  // 2) 逐表校验列并构造插入语句（只允许白名单表与真实列）
  const plan = [];
  for (const t of TABLES) {
    const rows = Array.isArray(data[t.name]) ? data[t.name] : [];
    if (rows.length > 300000) throw new Error(`备份表 ${t.name} 行数过多`);
    const allowed = tableColumns(t.name).filter((c) => c !== 'user_id' && !(t.autoInc && c === 'id'));
    if (!allowed.length) continue;
    const prepared = [];
    for (const row of rows) {
      if (!row || typeof row !== 'object') continue;
      const obj = {};
      for (const col of allowed) if (Object.prototype.hasOwnProperty.call(row, col)) obj[col] = coerceValue(col, row[col]);
      // 必要主键/字段校验
      if (t.name === 'mastery' && !obj.kp_id) continue;
      if (t.name === 'review_items' && !obj.question_id) continue;
      if (t.name === 'daily' && !obj.date) continue;
      if (t.name === 'achievements' && !obj.id) continue;
      if (t.name === 'plan_tasks' && (!obj.date || !obj.title)) continue;
      if (t.name === 'score_snapshots' && (!obj.date || !obj.region)) continue;
      if (t.name === 'flashcard_reviews' && !obj.card_id) continue;
      if (t.name === 'campaign_badges' && !obj.badge_id) continue;
      if (t.name === 'bridge_progress' && !obj.topic_id) continue;
      if (t.name === 'user_prefs') continue;
      if (t.single && prepared.length >= 1) break;
      prepared.push(obj);
    }
    plan.push({ ...t, rows: prepared, allowed });
  }

  // 3) 事务：清空当前用户学习数据 → 写入 → 失败回滚
  const prefsRows = Array.isArray(data.user_prefs) ? data.user_prefs : [];
  let totalRows = 0;
  db.exec('BEGIN IMMEDIATE');
  try {
    db.prepare('DELETE FROM share_links WHERE user_id=?').run(userId);
    for (const t of TABLES) db.prepare(`DELETE FROM ${t.name} WHERE user_id=?`).run(userId);
    db.prepare('DELETE FROM user_prefs WHERE user_id=?').run(userId);
    // 用户偏好：只接受合法 key；地区以当前账号为准
    const prefObj = { ...getUserPrefs(userId) };
    for (const p of prefsRows) {
      if (!p || typeof p !== 'object' || typeof p.key !== 'string') continue;
      if (!['user_name', 'exam_date', 'daily_minutes', 'target_score', 'region'].includes(p.key)) continue;
      if (p.key === 'region') continue;
      if (p.key === 'target_score') { const n = Number(p.value); if (!(n >= 0 && n <= 100)) continue; }
      if (p.key === 'daily_minutes') { const n = Number(p.value); if (!(n >= 1 && n <= 600)) continue; }
      prefObj[p.key] = String(p.value ?? '');
    }
    prefObj.region = user.region;
    for (const [k, v] of Object.entries(prefObj)) db.prepare('INSERT INTO user_prefs(user_id,key,value) VALUES(?,?,?)').run(userId, k, String(v));

    for (const t of plan) {
      for (const row of t.rows) {
        const cols = Object.keys(row);
        const sql = `INSERT INTO ${t.name}(user_id, ${cols.map((c) => `"${c}"`).join(', ')}) VALUES(${['?', ...cols.map(() => '?')].join(', ')})`;
        db.prepare(sql).run(userId, ...cols.map((c) => row[c]));
        totalRows++;
      }
    }
    // 保证 pet/streak 存在
    db.prepare("INSERT OR IGNORE INTO pet(user_id,name,xp,total_sessions,total_minutes) VALUES(?,?,0,0,0)").run(userId, '小化');
    db.prepare('INSERT OR IGNORE INTO streak_state(user_id) VALUES(?)').run(userId);
    db.exec('COMMIT');
  } catch (e) {
    try { db.exec('ROLLBACK'); } catch { /* ignore */ }
    throw new Error('导入失败已回滚：' + e.message);
  }
  return { ok: true, imported: totalRows, counts: info.counts, backupFile: path.basename(backupFile), region: user.region };
}

export { appVersion };
