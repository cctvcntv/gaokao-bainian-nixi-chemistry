// 初高衔接学习模块：读取 data/bridge-seed.json，提供专题浏览、衔接自测与学习进度
import fs from 'node:fs';
import path from 'node:path';
import { db, DATA_DIR, KG } from './db.js';

const SEED_FILE = path.join(DATA_DIR, 'bridge-seed.json');
let seedCache = null;

function loadSeed() {
  if (seedCache) return seedCache;
  const raw = JSON.parse(fs.readFileSync(SEED_FILE, 'utf8'));
  const topics = Array.isArray(raw.topics) ? raw.topics : [];
  seedCache = {
    version: raw.version || 1,
    title: raw.title || '初高衔接 · 化学入门桥',
    description: raw.description || '',
    modules: Array.isArray(raw.modules) ? raw.modules : [],
    topics,
    topicMap: new Map(topics.map((t) => [t.id, t])),
  };
  return seedCache;
}

export function bridgeMeta() {
  return { version: loadSeed().version, title: loadSeed().title, description: loadSeed().description };
}

function progressRows(userId) {
  const rows = db.prepare('SELECT topic_id, done, best_score, total, updated_at FROM bridge_progress WHERE user_id=?').all(userId);
  return new Map(rows.map((r) => [r.topic_id, r]));
}

function shapeProgress(row, quizTotal) {
  if (!row) return { done: false, bestScore: null, total: quizTotal, updatedAt: null };
  return {
    done: !!row.done,
    // best_score 为 0 且从未作答时仍按 null 返回，便于前端区分「未测」与「0 分」
    bestScore: row.updated_at ? Number(row.best_score) || 0 : null,
    total: Number(row.total) || quizTotal,
    updatedAt: row.updated_at || null,
  };
}

function summaryTopic(t, row) {
  const quizTotal = (t.quiz || []).length;
  return {
    id: t.id,
    module: t.module,
    order: t.order,
    title: t.title,
    subtitle: t.subtitle,
    minutes: t.minutes || 10,
    quizTotal,
    progress: shapeProgress(row, quizTotal),
  };
}

/** 初高衔接总览：专题列表、模块、进度统计（当前用户） */
export function listBridge(userId) {
  const seed = loadSeed();
  const rows = progressRows(userId);
  const topics = seed.topics
    .slice()
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((t) => summaryTopic(t, rows.get(t.id)));
  const doneCount = topics.filter((t) => t.progress.done).length;
  const quizCount = topics.reduce((s, t) => s + t.quizTotal, 0);
  const modules = seed.modules.map((m) => {
    const list = topics.filter((t) => t.module === m.id);
    return { ...m, topicCount: list.length, doneCount: list.filter((t) => t.progress.done).length };
  });
  return {
    version: seed.version,
    title: seed.title,
    description: seed.description,
    modules,
    topics,
    progress: {
      done: doneCount,
      total: topics.length,
      percent: topics.length ? Math.round((doneCount / topics.length) * 100) : 0,
      quizTotal: quizCount,
    },
  };
}

function resolveRelatedKps(kpIds, userId) {
  const list = Array.isArray(kpIds) ? kpIds : [];
  const masteries = new Map(
    db.prepare('SELECT kp_id, p FROM mastery WHERE user_id=?').all(userId).map((r) => [r.kp_id, r.p])
  );
  return list.map((id) => {
    const kp = (KG.kps || []).find((k) => k.id === id);
    if (!kp) return null;
    const p = Number(masteries.get(id) ?? 0.1);
    return { id, name: kp.name, grade: kp.grade || '', p, status: p >= 0.85 ? 'green' : p >= 0.35 ? 'amber' : 'gray' };
  }).filter(Boolean);
}

/** 专题详情：返回完整学习内容，自测题不直接下发答案与解析 */
export function getBridgeTopic(userId, topicId) {
  const seed = loadSeed();
  const t = seed.topicMap.get(String(topicId || ''));
  if (!t) return null;
  const row = db.prepare('SELECT topic_id, done, best_score, total, updated_at FROM bridge_progress WHERE user_id=? AND topic_id=?').get(userId, t.id);
  const quizTotal = (t.quiz || []).length;
  const mod = seed.modules.find((m) => m.id === t.module);
  const ordered = seed.topics.slice().sort((a, b) => (a.order || 0) - (b.order || 0));
  const idx = ordered.findIndex((x) => x.id === t.id);
  const prev = idx > 0 ? ordered[idx - 1] : null;
  const next = idx >= 0 && idx < ordered.length - 1 ? ordered[idx + 1] : null;
  return {
    id: t.id,
    module: t.module,
    moduleName: mod?.name || '',
    order: t.order,
    totalTopics: ordered.length,
    title: t.title,
    subtitle: t.subtitle,
    minutes: t.minutes || 10,
    junior: t.junior || [],
    senior: t.senior || [],
    gap: t.gap || '',
    bigIdea: t.bigIdea || '',
    analogy: t.analogy || '',
    core: t.core || [],
    steps: t.steps || [],
    worked: t.worked || { problem: '', hint: '', solution: '' },
    pitfalls: t.pitfalls || [],
    examLink: t.examLink || '',
    relatedKps: resolveRelatedKps(t.relatedKps, userId),
    quiz: (t.quiz || []).map((q) => ({ id: q.id, stem: q.stem, options: q.options })),
    progress: shapeProgress(row, quizTotal),
    prev: prev ? { id: prev.id, title: prev.title } : null,
    next: next ? { id: next.id, title: next.title } : null,
  };
}

function upsertProgress(userId, topicId, { done, bestScore, total }) {
  const now = new Date().toISOString();
  const cur = db.prepare('SELECT done, best_score, total FROM bridge_progress WHERE user_id=? AND topic_id=?').get(userId, topicId);
  const nextDone = cur ? Math.max(Number(cur.done) || 0, done ? 1 : 0) : (done ? 1 : 0);
  const nextBest = Math.max(Number(cur?.best_score) || 0, Number(bestScore) || 0);
  const nextTotal = Math.max(Number(cur?.total) || 0, Number(total) || 0);
  db.prepare(`INSERT INTO bridge_progress(user_id, topic_id, done, best_score, total, updated_at) VALUES(?,?,?,?,?,?)
    ON CONFLICT(user_id, topic_id) DO UPDATE SET done=excluded.done, best_score=excluded.best_score, total=excluded.total, updated_at=excluded.updated_at`)
    .run(userId, topicId, nextDone, nextBest, nextTotal, now);
  return { done: !!nextDone, bestScore: nextBest, total: nextTotal || (loadSeed().topicMap.get(topicId)?.quiz?.length || 0), updatedAt: now };
}

/** 提交自测：服务端判分，答对 2/3 及以上视为过关并记录最佳成绩 */
export function submitBridgeQuiz(userId, topicId, answers) {
  const seed = loadSeed();
  const t = seed.topicMap.get(String(topicId || ''));
  if (!t) throw new Error('衔接专题不存在');
  const quiz = t.quiz || [];
  const picked = answers && typeof answers === 'object' && !Array.isArray(answers) ? answers : {};
  const results = quiz.map((q) => {
    const raw = picked[q.id];
    const choice = typeof raw === 'string' ? raw.trim().toUpperCase().slice(0, 1) : '';
    const valid = /^[A-D]$/.test(choice) ? choice : '';
    const correct = valid === q.answer;
    return { id: q.id, picked: valid, correct, answer: q.answer, explanation: q.explanation };
  });
  const score = results.filter((r) => r.correct).length;
  const total = quiz.length;
  const passLine = Math.max(1, Math.ceil(total * 2 / 3));
  const passed = score >= passLine;
  const progress = upsertProgress(userId, t.id, { done: passed, bestScore: score, total });
  return { score, total, passLine, passed, progress, results };
}

/** 手动标记「已学完」或取消标记（保留历史最佳成绩） */
export function markBridgeProgress(userId, topicId, { done }) {
  const seed = loadSeed();
  const t = seed.topicMap.get(String(topicId || ''));
  if (!t) throw new Error('衔接专题不存在');
  const cur = db.prepare('SELECT done, best_score, total FROM bridge_progress WHERE user_id=? AND topic_id=?').get(userId, t.id);
  const now = new Date().toISOString();
  db.prepare(`INSERT INTO bridge_progress(user_id, topic_id, done, best_score, total, updated_at) VALUES(?,?,?,?,?,?)
    ON CONFLICT(user_id, topic_id) DO UPDATE SET done=excluded.done, updated_at=excluded.updated_at`)
    .run(userId, t.id, done ? 1 : 0, Number(cur?.best_score) || 0, Number(cur?.total) || (t.quiz || []).length, now);
  return shapeProgress({ done: done ? 1 : 0, best_score: cur?.best_score || 0, total: cur?.total || (t.quiz || []).length, updated_at: now }, (t.quiz || []).length);
}

export const BRIDGE_TOPIC_COUNT = () => loadSeed().topics.length;
