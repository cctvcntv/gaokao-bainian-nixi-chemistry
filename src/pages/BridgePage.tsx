import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowLeft, ArrowRight, BookOpen, CheckCircle2, Circle, Clock3, Compass, GraduationCap, Lightbulb, RefreshCw, Sparkles, Target, TriangleAlert, Zap,
} from 'lucide-react';
import { apiGet, apiPost, pct } from '../api';
import { Bar, Loading, Markdown, StatusDot, useToast } from '../components/ui';

const MODULE_COLORS: Record<string, string> = {
  'math-tools': 'var(--blue)',
  mechanics: 'var(--green)',
  energy: 'var(--amber)',
  'fields-lab': 'var(--violet)',
};

function ProgressPill({ p }: { p: any }) {
  if (!p) return null;
  if (p.done) return <span className="badge badge-green"><CheckCircle2 size={11} /> 已过关</span>;
  if (p.updatedAt) return <span className="badge badge-amber">已自测 {p.bestScore}/{p.total}</span>;
  return <span className="badge">未开始</span>;
}

function BridgeOverview() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  useEffect(() => { apiGet('/api/bridge').then(setData).catch((e) => setErr(e.message)); }, []);
  if (err) return <div className="card">{err}</div>;
  if (!data) return <div className="card"><Loading text="正在加载初高衔接内容…" /></div>;
  const byModule = data.modules.map((m: any) => ({ ...m, topics: data.topics.filter((t: any) => t.module === m.id) }));
  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">初高衔接 · 化学入门桥</div>
          <div className="page-sub">初中化学 → 高中化学：先用 12 个短专题补齐「化学用语、物质的量、离子反应、氧化还原、元素周期律与实验」六道坎。</div>
        </div>
        <div className="page-actions">
          <span className="chip"><CheckCircle2 size={13} /> 已过关 {data.progress.done} / {data.progress.total}</span>
          <span className="chip"><Target size={13} /> 自测 {data.progress.quizTotal} 题</span>
        </div>
      </div>

      <div className="card bridge-hero">
        <div className="bridge-hero-main">
          <div className="bridge-hero-kicker"><Sparkles size={14} /> 开学前 / 一轮复习前 · 先搭桥再上路</div>
          <div className="bridge-hero-title">不是提前学完高一，而是把「初中思维」换成「高中思维」</div>
          <div className="bridge-hero-sub">{data.description}</div>
          <div className="bridge-hero-steps">
            <div className="bridge-hero-step"><b>1</b><span>先看「初中已学 vs 高中升级」，找到断层</span></div>
            <div className="bridge-hero-step"><b>2</b><span>读核心讲解 + 手把手例题，跟着步骤写一遍</span></div>
            <div className="bridge-hero-step"><b>3</b><span>完成 3 题衔接自测，答对 2 题即过关</span></div>
          </div>
        </div>
        <div className="bridge-hero-ring">
          <div className="bridge-ring-num">{data.progress.percent}%</div>
          <div className="bridge-ring-cap">衔接进度</div>
          <div style={{ width: 120, marginTop: 8 }}><Bar value={data.progress.percent / 100} color="#9fe0bd" height={7} /></div>
        </div>
      </div>

      <div className="module-block">
        <div className="module-head">
          <div className="module-name">建议学习顺序</div>
          <div className="module-meta">每个专题约 10–15 分钟 · 建议 4 个模块按顺序完成</div>
        </div>
        <div className="bridge-flow">
          {byModule.map((m: any, i: number) => (
            <div key={m.id} className="bridge-flow-item">
              <div className="bridge-flow-dot" style={{ background: MODULE_COLORS[m.id] || 'var(--green)' }}>{i + 1}</div>
              <div>
                <div className="strong">{m.name}</div>
                <div className="tiny muted">{m.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {byModule.map((m: any) => (
        <div key={m.id} className="module-block">
          <div className="module-head">
            <div className="module-name"><span style={{ color: MODULE_COLORS[m.id] }}>●</span> {m.name}</div>
            <div className="module-meta">{m.topicCount} 个专题 · 已过关 {m.doneCount} 个 · {m.desc}</div>
          </div>
          <div className="bridge-grid">
            {m.topics.map((t: any) => (
              <div key={t.id} className={`bridge-card ${t.progress.done ? 'done' : ''}`} onClick={() => nav(`/bridge/${t.id}`)}>
                <div className="bridge-card-top">
                  <span className="bridge-order">{String(t.order).padStart(2, '0')}</span>
                  <ProgressPill p={t.progress} />
                </div>
                <div className="bridge-card-title">{t.title}</div>
                <div className="bridge-card-sub">{t.subtitle}</div>
                <div className="bridge-card-foot">
                  <span><Clock3 size={13} /> {t.minutes} 分钟</span>
                  <span><Target size={13} /> {t.quizTotal} 题自测</span>
                  {t.progress.bestScore !== null && <span className="strong">最佳 {t.progress.bestScore}/{t.progress.total}</span>}
                  <ArrowRight size={15} />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function BridgeDetail({ topicId }: { topicId: string }) {
  const nav = useNavigate();
  const toast = useToast();
  const [data, setData] = useState<any>(null);
  const [err, setErr] = useState('');
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<any>(null);
  const [submitting, setSubmitting] = useState(false);
  const [marking, setMarking] = useState(false);

  const load = () => {
    setData(null); setErr(''); setResult(null); setAnswers({}); setShowHint(false); setShowSolution(false);
    apiGet(`/api/bridge/${topicId}`).then(setData).catch((e) => setErr(e.message));
  };
  useEffect(() => { load(); }, [topicId]);
  useEffect(() => { window.scrollTo(0, 0); }, [topicId]);

  const answeredCount = useMemo(() => Object.keys(answers).filter((k) => answers[k]).length, [answers]);
  if (err) return <div className="card">{err} <button className="btn btn-ghost btn-sm" style={{ marginLeft: 10 }} onClick={() => nav('/bridge')}>返回专题列表</button></div>;
  if (!data) return <div className="card"><Loading text="正在加载衔接专题…" /></div>;

  const quiz = data.quiz || [];
  const progress = data.progress || { done: false, bestScore: null, total: quiz.length };
  const allAnswered = quiz.length > 0 && answeredCount === quiz.length;
  const resultById = new Map((result?.results || []).map((r: any) => [r.id, r]));
  const done = !!progress.done;

  const submit = async () => {
    if (!allAnswered || submitting) return;
    setSubmitting(true);
    try {
      const r = await apiPost(`/api/bridge/${data.id}/submit`, { answers });
      setResult(r);
      setData((d: any) => ({ ...d, progress: r.progress }));
      toast(r.passed ? `衔接自测过关：${r.score}/${r.total}` : `答对 ${r.score}/${r.total}，再看看解析补上漏洞`, r.passed ? 'success' : 'default');
    } catch (e: any) { toast(e.message); }
    setSubmitting(false);
  };

  const retake = () => {
    setAnswers({}); setResult(null);
  };

  const toggleDone = async () => {
    if (marking) return;
    setMarking(true);
    try {
      const p = await apiPost(`/api/bridge/${data.id}/progress`, { done: !progress.done });
      setData((d: any) => ({ ...d, progress: p }));
      toast(p.done ? '已标记为学完' : '已取消学完标记', p.done ? 'success' : 'default');
    } catch (e: any) { toast(e.message); }
    setMarking(false);
  };

  return (
    <div>
      <div className="row between wrap mb-3">
        <button className="btn btn-ghost btn-sm" onClick={() => nav('/bridge')}><ArrowLeft size={15} /> 全部衔接专题</button>
        <div className="row" style={{ gap: 8 }}>
          <span className="badge">{data.moduleName} · 第 {data.order}/{data.totalTopics} 个专题</span>
          <ProgressPill p={progress} />
        </div>
      </div>

      <div className="card bridge-detail-head">
        <div className="grow">
          <div className="bridge-detail-title">{data.title}</div>
          <div className="bridge-detail-sub">{data.subtitle}</div>
          <div className="row wrap mt-2" style={{ gap: 8 }}>
            <span className="chip tiny"><Clock3 size={12} /> 约 {data.minutes} 分钟</span>
            <span className="chip tiny"><Target size={12} /> {quiz.length} 道衔接自测</span>
            {progress.bestScore !== null && <span className="chip tiny">最佳成绩 {progress.bestScore}/{progress.total}</span>}
            {done && <span className="badge badge-green"><CheckCircle2 size={11} /> 已过关</span>}
          </div>
        </div>
        <button className={`btn ${done ? 'btn-soft' : 'btn-primary'}`} onClick={toggleDone} disabled={marking}>
          {done ? <CheckCircle2 size={16} /> : <Circle size={16} />} {done ? '已学完（点击取消）' : '标记为已学完'}
        </button>
      </div>

      <div className="grid cols-2 mt-3">
        <div className="card bridge-compare bridge-compare-junior">
          <div className="bridge-compare-title"><BookOpen size={17} /> 初中已学</div>
          <ul>
            {(data.junior || []).map((x: string, i: number) => <li key={i}><Markdown>{x}</Markdown></li>)}
          </ul>
        </div>
        <div className="card bridge-compare bridge-compare-senior">
          <div className="bridge-compare-title"><GraduationCap size={17} /> 高中升级</div>
          <ul>
            {(data.senior || []).map((x: string, i: number) => <li key={i}><Markdown>{x}</Markdown></li>)}
          </ul>
        </div>
      </div>

      <div className="card bridge-gap mt-3">
        <div className="row" style={{ gap: 10, alignItems: 'flex-start' }}>
          <Zap size={19} color="var(--amber)" style={{ flex: 'none', marginTop: 3 }} />
          <div>
            <div className="strong">最大断层</div>
            <div className="mt-1"><Markdown>{data.gap}</Markdown></div>
          </div>
        </div>
      </div>

      <div className="tut-banner mt-3">
        <div className="tut-kicker">一句话讲明白</div>
        <div className="tut-headline">{data.bigIdea}</div>
        <div className="tut-hook">{data.analogy}</div>
      </div>

      <div className="card mt-3">
        <div className="lesson-section-title"><span className="bar-mark" /> 核心讲解 <span className="small muted" style={{ fontFamily: 'var(--font)', fontWeight: 400 }}>· 先看懂「为什么」，再记公式</span></div>
        <div className="grid cols-2" style={{ gap: 12 }}>
          {(data.core || []).map((c: any, i: number) => (
            <div key={i} className="concept-card" style={{ marginBottom: 0 }}>
              <div className="concept-title">{i + 1}. {c.title}</div>
              <Markdown>{c.body}</Markdown>
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-3">
        <div className="lesson-section-title"><span className="bar-mark" style={{ background: 'var(--blue)' }} /> 慢动作拆解 <span className="small muted" style={{ fontFamily: 'var(--font)', fontWeight: 400 }}>· 做题时就按这几步走</span></div>
        <div className="tut-steps">
          {(data.steps || []).map((st: any, i: number) => (
            <div key={i} className="tut-step">
              <div className="tut-step-no">{i + 1}</div>
              <div className="grow">
                <div className="tut-step-title">{st.title}</div>
                <Markdown>{st.text}</Markdown>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="card mt-3">
        <div className="lesson-section-title"><span className="bar-mark" style={{ background: 'var(--amber)' }} /> 手把手例题 <span className="small muted" style={{ fontFamily: 'var(--font)', fontWeight: 400 }}>· 先遮住解答自己动笔</span></div>
        <div className="tut-mini-q"><Markdown>{data.worked?.problem || ''}</Markdown></div>
        <div className="row wrap mt-2" style={{ gap: 8 }}>
          <button className="btn btn-ghost btn-sm" onClick={() => setShowHint((v) => !v)}>
            <Lightbulb size={14} /> {showHint ? '收起提示' : '给我一点提示'}
          </button>
          <button className="btn btn-soft btn-sm" onClick={() => setShowSolution((v) => !v)}>
            <BookOpen size={14} /> {showSolution ? '收起规范解答' : '查看规范解答'}
          </button>
        </div>
        {showHint && <div className="hook-box mt-2"><span className="strong">先这样想：</span><Markdown>{data.worked?.hint || ''}</Markdown></div>}
        {showSolution && <div className="example-solution"><Markdown>{data.worked?.solution || ''}</Markdown></div>}
      </div>

      <div className="grid cols-2 mt-3">
        <div className="card card-soft card-flat" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 7, fontWeight: 650, marginBottom: 8 }}><TriangleAlert size={16} color="var(--amber)" /> 初中思维容易踩的坑</div>
          {(data.pitfalls || []).map((p: string, i: number) => (
            <div key={i} className="pitfall-item"><TriangleAlert size={14} /><Markdown className="grow">{p}</Markdown></div>
          ))}
        </div>
        <div className="card card-soft card-flat" style={{ padding: 18 }}>
          <div className="row" style={{ gap: 7, fontWeight: 650, marginBottom: 8 }}><Compass size={16} color="var(--green)" /> 高中怎么用 · 高考怎么考</div>
          <Markdown>{data.examLink}</Markdown>
          {(data.relatedKps || []).length > 0 && (
            <div className="mt-3">
              <div className="small muted" style={{ marginBottom: 6 }}>对应高中知识点（点击进入学习）</div>
              <div className="row wrap" style={{ gap: 6 }}>
                {data.relatedKps.map((k: any) => (
                  <Link key={k.id} to={`/learn/${k.id}`} className="chip chip-btn">
                    <StatusDot status={k.status} /> {k.name} {pct(k.p)}
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="card lesson-section mt-3">
        <div className="lesson-section-title"><span className="bar-mark" /> 衔接自测 <span className="small muted" style={{ fontFamily: 'var(--font)', fontWeight: 400 }}>· {quiz.length} 题，答对 {result?.passLine || Math.max(1, Math.ceil(quiz.length * 2 / 3))} 题即过关</span></div>
        {quiz.map((q: any, qi: number) => {
          const picked = answers[q.id] || '';
          const r = resultById.get(q.id);
          return (
            <div key={q.id} className="check-q">
              <div className="row between" style={{ marginBottom: 6 }}>
                <span className="badge badge-green">第 {qi + 1} 题</span>
                {r && <span className={`badge ${r.correct ? 'badge-green' : 'badge-red'}`}>{r.correct ? '回答正确' : '再想一步'}</span>}
              </div>
              <Markdown>{q.stem}</Markdown>
              <div className="mt-2">
                {(q.options || []).map((o: string, oi: number) => {
                  const key = 'ABCD'[oi];
                  let cls = 'option-btn';
                  if (r) {
                    if (key === r.answer) cls += ' right';
                    else if (key === r.picked) cls += ' wrong';
                  } else if (picked === key) cls += ' selected';
                  return (
                    <button key={oi} className={cls} disabled={!!result} onClick={() => setAnswers((a) => ({ ...a, [q.id]: key }))}>
                      <span className="opt-key">{key}</span>
                      <span className="md" style={{ flex: 1 }}><Markdown>{o}</Markdown></span>
                    </button>
                  );
                })}
              </div>
              {r && (
                <div className={`quiz-feedback ${r.correct ? 'good' : 'retry'}`} style={{ padding: '12px 14px' }}>
                  <div className={`fb-head ${r.correct ? 'good' : 'retry'}`}>{r.correct ? '这一题拿下了' : `正确答案是 ${r.answer}，看看解析补上这个点`}</div>
                  <div className="fb-answer"><span className="strong">解析：</span><Markdown>{r.explanation}</Markdown></div>
                </div>
              )}
            </div>
          );
        })}

        {!result ? (
          <div className="row between wrap mt-3">
            <div className="small muted">已完成 {answeredCount}/{quiz.length} 题{!allAnswered ? '，全部作答后提交' : ''}</div>
            <button className="btn btn-primary" onClick={submit} disabled={!allAnswered || submitting}>
              <Target size={16} /> {submitting ? '正在判分…' : '提交自测'}
            </button>
          </div>
        ) : (
          <div className={`quiz-feedback ${result.passed ? 'good' : 'retry'} mt-3`}>
            <div className="row between wrap" style={{ gap: 10 }}>
              <div>
                <div className={`fb-head ${result.passed ? 'good' : 'retry'}`}>
                  {result.passed ? `衔接过关：${result.score}/${result.total}` : `答对 ${result.score}/${result.total}，还差一点`}
                </div>
                <div className="small mt-1">
                  {result.passed ? '这个断层已经补上，可以继续下一个专题；也可以去对应高中知识点做专项练习。' : `答对 ${result.passLine} 题及以上即过关，回看上面的核心讲解和例题后再试一次。`}
                </div>
              </div>
              <button className="btn btn-ghost btn-sm" onClick={retake}><RefreshCw size={14} /> 重新自测</button>
            </div>
          </div>
        )}
      </div>

      <div className="row between wrap mt-4" style={{ gap: 10 }}>
        {data.prev ? (
          <button className="btn btn-ghost" onClick={() => nav(`/bridge/${data.prev.id}`)}><ArrowLeft size={15} /> 上一个：{data.prev.title}</button>
        ) : <span />}
        {data.next ? (
          <button className="btn btn-primary" onClick={() => nav(`/bridge/${data.next.id}`)}>下一个：{data.next.title} <ArrowRight size={15} /></button>
        ) : (
          <button className="btn btn-primary" onClick={() => nav('/bridge')}>完成全部衔接专题 <ArrowRight size={15} /></button>
        )}
      </div>
    </div>
  );
}

export default function BridgePage() {
  const { topicId } = useParams();
  if (topicId) return <BridgeDetail topicId={topicId} />;
  return <BridgeOverview />;
}
