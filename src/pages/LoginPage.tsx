import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { User, Lock, ArrowRight, Loader2, MapPin, Sparkles } from 'lucide-react';
import { apiGet, apiPost } from '../api';
import { useAuth } from '../auth';
import { PetAvatar } from '../components/PetDock';
import { REGION_LIST, type RegionId } from '../regions';

type Tab = 'login' | 'register';

export default function LoginPage() {
  const nav = useNavigate();
  const { setUser } = useAuth();
  const [tab, setTab] = useState<Tab>('login');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [region, setRegion] = useState<RegionId>('beijing');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [defaultAccount, setDefaultAccount] = useState<{ username: string; password: string } | null>(null);

  useEffect(() => {
    apiGet('/api/auth/me').then((d) => { if (d.defaultAccount) setDefaultAccount(d.defaultAccount); }).catch(() => {});
  }, []);

  const submit = async () => {
    setErr('');
    if (!username.trim() || !password) { setErr('请输入用户名和密码'); return; }
    if (tab === 'register') {
      if (password.length < 6) { setErr('密码至少 6 位'); return; }
      if (password !== confirm) { setErr('两次输入的密码不一致'); return; }
    }
    setBusy(true);
    try {
      const d = tab === 'login'
        ? await apiPost('/api/auth/login', { username: username.trim(), password })
        : await apiPost('/api/auth/register', { username: username.trim(), password, region, displayName: displayName.trim() || username.trim() });
      setUser(d.user);
      nav('/', { replace: true });
    } catch (e: any) {
      setErr(e.message || '操作失败，请重试');
    }
    setBusy(false);
  };

  const switchTab = (t: Tab) => { setTab(t); setErr(''); };

  return (
    <div className="login-page">
      <div className="login-card">
        <div className="login-left">
          <div className="row" style={{ gap: 12 }}>
            <div className="brand-mark" style={{ width: 46, height: 46, fontSize: 25 }}>化</div>
            <div>
              <div className="login-brand">百日逆袭</div>
              <div className="login-brand-sub">高考化学 · 北京 / 贵州 / 新课标 / 天津 / 上海</div>
            </div>
          </div>
          <div className="login-tagline">把今天的每一环，都变成得分。</div>
          <div className="login-features">
            <div><span className="login-dot" /> 零基础通俗教程 + 化学示意图，看懂再练</div>
            <div><span className="login-dot" /> 知识追踪 + 间隔复习，每天 35 分钟闭环</div>
            <div><span className="login-dot" /> 五大化学卷种：真题实战 + 得分位诊断 + 地区化考法</div>
            <div><span className="login-dot" /> 方程式/方程式卡 + 番茄时钟 + 陪学宠物</div>
            <div><span className="login-dot" /> 本地多用户：每个账号独立的数据、计划与进度</div>
          </div>
          <div className="login-pet">
            <PetAvatar stage={1} mood="happy" size={96} />
            <div className="login-pet-bubble">我是小化，快来登录，我们一起把化学拿下！</div>
          </div>
        </div>

        <div className="login-right">
          <div className="login-tabs">
            <button className={`login-tab ${tab === 'login' ? 'active' : ''}`} onClick={() => switchTab('login')}>登录</button>
            <button className={`login-tab ${tab === 'register' ? 'active' : ''}`} onClick={() => switchTab('register')}>注册新用户</button>
          </div>

          <div className="login-form">
            <div className="field">
              <label>用户名</label>
              <div className="login-input-wrap">
                <User size={16} />
                <input className="input" value={username} onChange={(e) => setUsername(e.target.value)} placeholder={tab === 'login' ? '输入你的用户名' : '2–20 位字母、数字、下划线或中文'} autoComplete="username" onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
              </div>
            </div>
            {tab === 'register' && (
              <div className="field">
                <label>昵称（显示在首页问候里，可选）</label>
                <input className="input" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="例如：小明" maxLength={20} />
              </div>
            )}
            <div className="field">
              <label>密码</label>
              <div className="login-input-wrap">
                <Lock size={16} />
                <input className="input" type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder={tab === 'login' ? '输入密码' : '至少 6 位'} autoComplete={tab === 'login' ? 'current-password' : 'new-password'} onKeyDown={(e) => { if (e.key === 'Enter' && tab === 'login') submit(); }} />
              </div>
            </div>
            {tab === 'register' && (
              <>
                <div className="field">
                  <label>确认密码</label>
                  <div className="login-input-wrap">
                    <Lock size={16} />
                    <input className="input" type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} placeholder="再输入一次密码" autoComplete="new-password" onKeyDown={(e) => { if (e.key === 'Enter') submit(); }} />
                  </div>
                </div>
                <div className="field">
                  <label><MapPin size={13} style={{ verticalAlign: -2 }} /> 你参加的高考化学卷（注册后不可更改，请谨慎选择）</label>
                  <div className="login-region-row">
                    {REGION_LIST.map((r) => (
                      <button key={r.id} type="button" className={`login-region ${region === r.id ? 'active' : ''}`} onClick={() => setRegion(r.id)}>
                        <div className="lr-name">{r.label}</div>
                        <div className="lr-sub">{r.registerSub}</div>
                      </button>
                    ))}
                  </div>
                  <div className="hint">五地区均为满分 100 分，按各自真实试卷结构命制：题库、真题实战、得分位、组卷与预估分只展示所选地区；考法提示按地区覆盖。地区在注册时选定、注册后不可更改。</div>
                </div>
              </>
            )}

            {err && <div className="login-err">{err}</div>}

            <button className="btn btn-primary btn-lg login-submit" onClick={submit} disabled={busy}>
              {busy ? <Loader2 size={17} className="spin" /> : tab === 'login' ? <ArrowRight size={17} /> : <Sparkles size={17} />}
              {busy ? '请稍候…' : tab === 'login' ? '登录并开始学习' : '注册并开始学习'}
            </button>

            {tab === 'login' && defaultAccount && (
              <div className="login-hint">
                <div className="strong" style={{ marginBottom: 4 }}>第一次使用？</div>
                可以直接用默认本地账号 <span className="kbd">{defaultAccount.username}</span> / <span className="kbd">{defaultAccount.password}</span> 登录，
                <button className="login-link" onClick={() => { setUsername(defaultAccount.username); setPassword(defaultAccount.password); setErr(''); }}>一键填入</button>
                ；也可以在「注册新用户」里创建自己的账号。所有数据只保存在这台电脑上。
              </div>
            )}
            {tab === 'register' && (
              <div className="login-hint">本系统是本地多用户：每个账号有自己的掌握度、错题本、学习计划、番茄钟与宠物，互不影响。忘记密码可由其他用户在本机重置数据或删除 data/app.db 中的对应用户。</div>
            )}
          </div>
        </div>
      </div>
      <div className="login-foot">百日逆袭 · 高考化学（五地区）本地多用户版 · 数据存储在本机 data/app.db</div>
    </div>
  );
}
