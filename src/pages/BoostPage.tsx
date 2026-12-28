import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Rocket, Lock, Unlock, ArrowRight, TrendingUp, Crown, Target, ShieldCheck, Sparkles } from 'lucide-react';
import { apiGet, pct } from '../api';
import { Bar, Loading, StatusDot } from '../components/ui';

const TIER_ICON: Record<string, any> = { foundation: ShieldCheck, advanced: Rocket, sprint: Crown };

export default function BoostPage() {
  const nav = useNavigate();
  const [data, setData] = useState<any>(null);

  useEffect(() => { apiGet('/api/boost').then(setData).catch(() => {}); }, []);
  if (!data) return <div className="card"><Loading /></div>;

  const est = data.estimated;
  const tiers = data.tiers;
  const unitsByTier = (id: string) => data.units.find((u: any) => u.tier === id)?.items || [];
  const ladder = Math.min(100, (est / 100) * 100);

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">增分模块</div>
          <div className="page-sub">基础分锁住之后，再向上走。三个池子逐级解锁：基础必拿池 → 中档进阶池 → 清北冲刺池，每个池子都对应明确的得分位与分值。</div>
        </div>
      </div>

      <div className="card">
        <div className="row between wrap" style={{ gap: 20 }}>
          <div>
            <div className="small muted">当前预估分</div>
            <div className="row" style={{ alignItems: 'baseline', gap: 8 }}>
              <span className="serif strong" style={{ fontSize: 46, color: 'var(--green-dark)', lineHeight: 1.1 }}>{est}</span>
              <span className="muted">/ 100</span>
              <span className="badge badge-green"><TrendingUp size={12} /> {data.scoreLabel}</span>
            </div>
            <div className="small muted mt-1">
              {est < 60 && `先锁定基础必拿池（选择基础 + 实验基础 + 基础计算），距离 60 分还差约 ${Math.max(0, 60 - est)} 分。`}
              {est >= 60 && est < 82 && `基础分已基本锁定，距离 82 分还差约 ${Math.max(0, 82 - est)} 分，重点在中档进阶池。`}
              {est >= 82 && `已进入 82+ 段位，距离 92 分（清北冲刺参考线）还差约 ${Math.max(0, 92 - est)} 分，主攻压轴题新情境与细节零失误。`}
            </div>
          </div>
          <div className="grow" style={{ minWidth: 280 }}>
            <div style={{ position: 'relative', paddingTop: 22, paddingBottom: 20 }}>
              <div style={{ position: 'relative', height: 12, borderRadius: 999, background: 'linear-gradient(90deg, #e3efe8 0%, #e3efe8 56%, #fbf1dc 56%, #fbf1dc 76%, #efecfb 76%, #efecfb 100%)' }}>
                <div style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${ladder}%`, borderRadius: 999, background: 'linear-gradient(90deg, #4aa37c, #2f7a59)', transition: 'width .8s cubic-bezier(.22,.8,.3,1)' }} />
                {[{ v: 60, l: '60 基础线' }, { v: 82, l: '82 中档线' }, { v: 92, l: '92 冲刺线' }].map((m) => (
                  <div key={m.v} style={{ position: 'absolute', left: `${(m.v / 100) * 100}%`, top: -6, bottom: -6, width: 2, background: 'var(--ink-2)', opacity: .45 }} />
                ))}
              </div>
              {[{ v: 60, l: '60' }, { v: 82, l: '82' }, { v: 92, l: '92' }].map((m) => (
                <div key={m.v} className="tiny muted" style={{ position: 'absolute', left: `${(m.v / 100) * 100}%`, top: 38, transform: 'translateX(-50%)' }}>{m.l}</div>
              ))}
              <div className="tiny" style={{ position: 'absolute', left: `${Math.min(96, ladder)}%`, top: 0, transform: 'translateX(-50%)', fontWeight: 700, color: 'var(--green-dark)', whiteSpace: 'nowrap' }}>你现在 {est}</div>
            </div>
            <div className="row small muted" style={{ gap: 14, flexWrap: 'wrap' }}>
              <span><StatusDot status="green" /> 基础池 {pct(tiers[0].pct)}</span>
              <span><StatusDot status="amber" /> 中档池 {pct(tiers[1].pct)}</span>
              <span><StatusDot status="gray" /> 冲刺池 {pct(tiers[2].pct)}</span>
            </div>
          </div>
        </div>
      </div>

      {tiers.map((t: any) => {
        const Icon = TIER_ICON[t.id] || Rocket;
        const units = unitsByTier(t.id);
        return (
          <div key={t.id} className={`tier-card mt-3 ${t.id} ${t.unlocked ? '' : 'locked'}`}>
            <div className="row between wrap" style={{ alignItems: 'flex-start' }}>
              <div className="grow">
                <span className={`tier-badge ${t.id}`}><Icon size={13} /> {t.unlocked ? '已解锁' : '未解锁'} · {t.name}</span>
                <div>
                  <span className="tier-title">{t.name}</span>
                  <span className="tier-range">{t.range}</span>
                </div>
                <div className="tier-desc">{t.desc}</div>
              </div>
              <div style={{ minWidth: 220, flex: '0 0 240px' }}>
                <div className="row between small">
                  <span className="muted">本池得分位预估</span>
                  <span className="strong">{t.estScore} / {t.totalScore} 分</span>
                </div>
                <div className="mt-1"><Bar value={t.pct} color={t.id === 'foundation' ? '#48a077' : t.id === 'advanced' ? '#d9a041' : '#8977dd'} /></div>
                <div className="tiny muted mt-1">掌握度 {pct(t.pct)} · 未掌握分值约 {Math.max(0, t.totalScore - t.estScore).toFixed(1)} 分</div>
              </div>
            </div>

            {!t.unlocked ? (
              <div className="lock-note">
                <Lock size={17} />
                <div>
                  <div className="strong" style={{ fontSize: 13.5 }}>解锁条件：{t.unlockHint}</div>
                  <div className="tiny muted">
                    {t.id === 'advanced' ? `当前基础池掌握度 ${pct(tiers[0].pct)}（需 72%） · 当前预估分 ${est}（需 60）` : `当前中档池掌握度 ${pct(tiers[1].pct)}（需 55%） · 当前预估分 ${est}（需 82）`}
                  </div>
                </div>
                <button className="btn btn-ghost btn-sm" style={{ marginLeft: 'auto' }} onClick={() => nav(t.id === 'advanced' ? '/quiz?mode=practice' : '/quiz?mode=practice')}>
                  <Target size={14} /> 去稳固基础
                </button>
              </div>
            ) : (
              <div className="mt-2">
                <div className="row between mt-2">
                  <div className="small muted"><Unlock size={13} style={{ verticalAlign: -2 }} /> 按“提分空间”排序，点击右侧按钮直接开始该得分位专项</div>
                </div>
                {units.map((u: any) => (
                  <div key={u.slotId} className="unit-row">
                    <div className="grow">
                      <div className="strong" style={{ fontSize: 14.5 }}>{u.name} <span className="muted small" style={{ fontWeight: 400 }}>· {u.short} · {u.score} 分</span></div>
                      <div className="tiny muted" style={{ marginTop: 2 }}>{u.desc}</div>
                      <div className="unit-meta">
                        {u.kps?.map((k: any) => (
                          <span key={k.id} className="chip tiny chip-btn" onClick={() => nav(`/learn/${k.id}`)} title="点击查看讲义">
                            <StatusDot status={k.status} size={6} /> {k.name} {pct(k.p)}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div style={{ width: 96 }} className="hide-mobile">
                      <Bar value={u.mastery} color={t.id === 'foundation' ? '#48a077' : t.id === 'advanced' ? '#d9a041' : '#8977dd'} height={6} />
                      <div className="tiny muted mt-1">当前 {pct(u.mastery)}</div>
                    </div>
                    <div className="unit-gain">+{u.gain}<span className="tiny" style={{ fontWeight: 400 }}> 分空间</span></div>
                    <button className="btn btn-soft btn-sm" onClick={() => nav(u.href)}>专项突破 <ArrowRight size={14} /></button>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}

      <div className="card mt-3" style={{ background: 'linear-gradient(135deg, #f2f8f4, #fbf8ee)' }}>
        <div className="card-title"><Sparkles size={17} /> 清北冲刺策略（化学命题规律）</div>
        <div className="grid cols-3 mt-2">
          <div>
            <div className="strong" style={{ fontSize: 14 }}>① 选择零失误</div>
            <div className="small muted" style={{ marginTop: 3 }}>前 10 道 3 分单选是“隐形得分仓”，建议 22 分钟内完成；第 11–14 题先看图像/结构再做，不纠缠偏怪。</div>
          </div>
          <div>
            <div className="strong" style={{ fontSize: 14 }}>② 第15 + 17 题稳拿</div>
            <div className="small muted" style={{ marginTop: 3 }}>第15题结构（电子排布、键角、晶胞）与第17题有机（官能团、方程式、同分异构）是基础必拿；方程式配平、条件、沉淀气体符号不能丢。</div>
          </div>
          <div>
            <div className="strong" style={{ fontSize: 14 }}>③ 压轴题分问拿分</div>
            <div className="small muted" style={{ marginTop: 3 }}>第18/19题第(1)问稳拿；后问写清反应物、原理与守恒关系（电子守恒、电荷守恒、物料守恒），计算列式带单位，新情境题写出方程式就有分。</div>
          </div>
        </div>
      </div>
    </div>
  );
}
