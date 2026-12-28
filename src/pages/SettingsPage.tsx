import { useEffect, useState } from 'react';
import { Save, RefreshCw, Trash2, ShieldCheck, User, Database, BookOpen, Loader2, CheckCircle2, AlertCircle, MapPin, KeyRound, LogOut, Phone, Download, Upload, RotateCcw, Globe } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { apiGet, apiPost, apiPut } from '../api';
import { useAuth } from '../auth';
import { regionInfo, provinceLabel } from '../regions';
import { Loading, Modal, useToast } from '../components/ui';
import { LICENSE_CONTACT } from '../license';

export default function SettingsPage() {
  const toast = useToast();
  const nav = useNavigate();
  const { logout } = useAuth();
  const [orig, setOrig] = useState<any>(null);
  const [f, setF] = useState<any>({});
  const [code, setCode] = useState('');
  const [activating, setActivating] = useState(false);
  const [licenseErr, setLicenseErr] = useState('');
  const [licenseMsg, setLicenseMsg] = useState<{ message: string; expCn: string } | null>(null);
  const [saving, setSaving] = useState(false);
  const [busy, setBusy] = useState('');
  const [pwd, setPwd] = useState({ old: '', next: '', confirm: '' });
  const [backupPreview, setBackupPreview] = useState<any>(null);
  const [backupPayload, setBackupPayload] = useState<any>(null);
  const [backupBusy, setBackupBusy] = useState('');
  const [upd, setUpd] = useState<any>(null);
  const [updUrl, setUpdUrl] = useState('');
  const [updCheck, setUpdCheck] = useState<any>(null);
  const [updBusy, setUpdBusy] = useState('');
  const [updMsg, setUpdMsg] = useState('');

  useEffect(() => {
    apiGet('/api/settings').then((s) => {
      setOrig(s);
      setF({ user_name: s.user_name, exam_date: s.exam_date, daily_minutes: s.daily_minutes, target_score: s.target_score });
    }).catch(() => {});
    apiGet('/api/update/status').then((s) => { setUpd(s); setUpdUrl(s.manifestUrl || ''); }).catch(() => {});
  }, []);

  if (!orig) return <div className="card"><Loading /></div>;
  const ri = regionInfo(orig.region);
  const lic = orig.license || { active: false, reason: 'missing', exp: '', expCn: '', daysLeft: 0 };

  const set = (k: string, v: any) => setF((s: any) => ({ ...s, [k]: v }));

  const save = async () => {
    setSaving(true);
    try {
      const s = await apiPut('/api/settings', { ...f });
      setOrig(s);
      toast('设置已保存', 'success');
    } catch (e: any) { toast(e.message); }
    setSaving(false);
  };

  const changePwd = async () => {
    if (!pwd.old || !pwd.next) { toast('请填写原密码和新密码'); return; }
    if (pwd.next.length < 6) { toast('新密码至少 6 位'); return; }
    if (pwd.next !== pwd.confirm) { toast('两次输入的新密码不一致'); return; }
    setBusy('pwd');
    try {
      await apiPost('/api/account/password', { oldPassword: pwd.old, newPassword: pwd.next });
      toast('密码已修改，请用新密码重新登录', 'success');
      setTimeout(() => { window.location.href = '/login'; }, 800);
    } catch (e: any) { toast(e.message); }
    setBusy('');
  };

  const doLogout = async () => {
    if (!window.confirm('确定退出当前账号吗？（学习数据会保留在本机）')) return;
    await logout();
    nav('/login', { replace: true });
  };

  const activateLicense = async () => {
    setLicenseErr('');
    const c = code.trim();
    if (!c) { setLicenseErr('请粘贴项目作者提供的注册码'); return; }
    setActivating(true);
    try {
      const r = await apiPost('/api/license/activate', { code: c });
      setOrig((s: any) => ({ ...s, license: r.license }));
      setCode('');
      setLicenseMsg({ message: r.message || `恭喜系统授权成功！VIP（AI助学）延续至${r.license?.expCn || ''}`, expCn: r.license?.expCn || '' });
      toast('系统授权成功', 'success');
    } catch (e: any) {
      setLicenseErr(e.message || '激活失败，请检查注册码');
      toast(e.message || '激活失败，请检查注册码');
    }
    setActivating(false);
  };

  const reimport = async () => {
    setBusy('reimport');
    try { const r = await apiPost('/api/admin/reimport'); toast(`题库已重新导入：共 ${r.bank.total} 题（真题 ${r.bank.real} / 章节 ${r.bank.practice} / 变式 ${r.bank.variant}）`, 'success'); }
    catch (e: any) { toast(e.message); }
    setBusy('');
  };

  const waitRestartAndReload = () => {
    setUpdMsg('更新已应用，正在重启服务…');
    let tries = 0;
    const timer = setInterval(async () => {
      tries++;
      try {
        const r = await fetch('/api/health', { cache: 'no-store' });
        if (r.ok) { clearInterval(timer); setUpdMsg('服务已重启，正在刷新页面…'); setTimeout(() => window.location.reload(), 600); return; }
      } catch { /* still restarting */ }
      if (tries > 40) { clearInterval(timer); setUpdMsg('服务重启时间较长，请手动刷新页面查看新版本。'); }
    }, 800);
  };

  const exportBackup = async () => {
    setBackupBusy('export');
    try {
      const r = await fetch('/api/backup/export', { credentials: 'include', cache: 'no-store' });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `导出失败 HTTP ${r.status}`);
      const blob = await r.blob();
      const cd = r.headers.get('content-disposition') || '';
      const m = cd.match(/filename\*=UTF-8''([^;]+)/);
      const name = m ? decodeURIComponent(m[1]) : `bainian-chemistry-backup-${new Date().toISOString().slice(0, 10)}.json`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 3000);
      toast('学习数据已导出为 JSON 文件，请妥善保存', 'success');
    } catch (e: any) { toast(e.message || '导出失败'); }
    setBackupBusy('');
  };

  const pickBackupFile = async (file?: File) => {
    if (!file) return;
    setBackupPreview(null); setBackupPayload(null);
    setBackupBusy('inspect');
    try {
      const text = await file.text();
      let payload: any;
      try { payload = JSON.parse(text); } catch { throw new Error('文件不是有效 JSON，请选择本系统导出的备份文件'); }
      const r = await apiPost('/api/backup/inspect', { backup: payload });
      setBackupPayload(payload); setBackupPreview({ ...r.info, currentRegionLabel: r.currentRegionLabel, regionMatch: r.regionMatch, fileName: file.name });
    } catch (e: any) { toast(e.message || '备份文件校验失败'); }
    setBackupBusy('');
  };

  const doImport = async () => {
    if (!backupPayload || !backupPreview) return;
    if (!backupPreview.regionMatch) { toast(`地区不匹配：备份为「${backupPreview.regionLabel || backupPreview.region}」，当前账号为「${backupPreview.currentRegionLabel}」`); return; }
    if (!window.confirm(`确定用备份覆盖当前账号（${orig.username}）的全部学习数据吗？\n备份时间：${new Date(backupPreview.exportedAt).toLocaleString()}\n将覆盖：答题/掌握度/错题/考试/计划/宠物/闪卡/小测等；不会修改密码与系统授权。\n导入前系统会自动保存一份数据库快照。`)) return;
    if (!window.confirm('再次确认：覆盖后当前账号原有的学习进度无法恢复（除非从自动快照恢复）。')) return;
    setBackupBusy('import');
    try {
      const res = await apiPost('/api/backup/import', { backup: backupPayload, confirm: true, mode: 'replace' });
      toast(`恢复成功：共导入 ${res.imported} 条记录（导入前快照 ${res.backupFile}）`, 'success');
      setTimeout(() => window.location.reload(), 900);
    } catch (e: any) { toast(e.message || '导入失败'); }
    setBackupBusy('');
  };

  const refreshUpdate = async () => { try { const s = await apiGet('/api/update/status'); setUpd(s); setUpdUrl(s.manifestUrl || ''); } catch { /* ignore */ } };

  const saveUpdUrl = async () => {
    setUpdBusy('url');
    try { await apiPut('/api/update/config', { manifestUrl: updUrl }); toast('更新源已保存', 'success'); await refreshUpdate(); }
    catch (e: any) { toast(e.message || '保存失败'); }
    setUpdBusy('');
  };

  const checkUpdate = async () => {
    setUpdBusy('check'); setUpdCheck(null); setUpdMsg('');
    try {
      const r = await apiGet(`/api/update/check${updUrl.trim() ? `?manifestUrl=${encodeURIComponent(updUrl.trim())}` : ''}`);
      setUpdCheck(r);
      toast(r.available ? `发现新版本 v${r.latestVersion}` : `当前已是最新版本 v${r.currentVersion}`, r.available ? 'success' : 'default');
    } catch (e: any) { toast(e.message || '检查更新失败'); }
    setUpdBusy('');
  };

  const applyOnlineUpdate = async () => {
    if (!updCheck?.available) return;
    if (!window.confirm(`确定更新到 v${updCheck.latestVersion} 吗？\n更新内容：${updCheck.notes || '（无说明）'}\n更新会备份当前版本并自动重启服务（约 3–8 秒），学习数据（data/app.db）不受影响。`)) return;
    setUpdBusy('apply'); setUpdMsg('正在下载、校验并应用更新…');
    try {
      const r = await apiPost('/api/update/apply', { manifestUrl: updUrl.trim() || undefined, version: updCheck.latestVersion, restart: true });
      toast(`已更新到 v${r.toVersion}，正在重启`, 'success');
      waitRestartAndReload();
    } catch (e: any) { setUpdMsg(''); toast(e.message || '更新失败'); setUpdBusy(''); }
  };

  const uploadOfflineUpdate = async (file?: File) => {
    if (!file) return;
    setUpdBusy('upload'); setUpdMsg('正在上传并校验离线更新包…');
    try {
      const fd = new FormData(); fd.append('file', file);
      const r = await fetch('/api/update/upload', { method: 'POST', credentials: 'include', body: fd });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || '更新包校验失败');
      const msg = `离线更新包 v${d.version}（${(d.size / 1024 / 1024).toFixed(1)} MB，${d.newer ? '高于' : '等于或低于'}当前版本 v${d.currentVersion}）`;
      if (!d.newer) { setUpdMsg(`${msg}：当前已是最新版本，无需更新。`); setUpdBusy(''); return; }
      if (!window.confirm(`${msg}\n确定应用该更新包并重启服务吗？\n更新前会自动备份当前版本，学习数据不受影响。`)) { setUpdBusy(''); setUpdMsg(''); return; }
      setUpdMsg('正在备份并应用离线更新包…');
      const res = await apiPost('/api/update/apply-offline', { token: d.token, version: d.version, notes: d.notes, restart: true });
      toast(`已应用 v${res.toVersion}，正在重启`, 'success');
      waitRestartAndReload();
    } catch (e: any) { setUpdMsg(''); toast(e.message || '离线更新失败'); setUpdBusy(''); }
  };

  const doRollback = async () => {
    if (!window.confirm('确定回滚到上一次更新前的版本吗？\n仅恢复程序与内容文件，学习数据（data/app.db）不受影响；回滚后服务会自动重启。')) return;
    setUpdBusy('rollback'); setUpdMsg('正在回滚并重启服务…');
    try { await apiPost('/api/update/rollback', { restart: true }); toast('已回滚，正在重启', 'success'); waitRestartAndReload(); }
    catch (e: any) { setUpdMsg(''); toast(e.message || '回滚失败'); setUpdBusy(''); }
  };

  const resetData = async () => {
    if (!window.confirm('确定重置全部学习数据吗？\n将清空：答题记录、掌握度、错题本、XP/成就、考试记录、学习计划、番茄钟记录与宠物成长。\n（题库、讲义、通俗教程、示意图、视频、系统授权与个人档案会保留）')) return;
    if (!window.confirm('再次确认：此操作不可恢复。')) return;
    setBusy('reset');
    try { await apiPost('/api/settings/reset'); toast('学习数据已重置', 'success'); setTimeout(() => window.location.reload(), 600); }
    catch (e: any) { toast(e.message); }
    setBusy('');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <div className="page-title">设置</div>
          <div className="page-sub">本地多用户版：每个账号的学习数据互相隔离，保存在本机 data/app.db 与 data/uploads；支持北京 / 贵州 / 新课标 / 天津 / 上海五地区化学卷（均为 100 分制，地区注册后锁定）；AI 功能使用 DeepSeek，需通过系统注册码授权后启用。</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary" onClick={save} disabled={saving}><Save size={15} /> {saving ? '保存中…' : '保存设置'}</button>
        </div>
      </div>

      <div className="settings-grid">
        <div className="card">
          <div className="card-title"><User size={17} /> 学习档案</div>
          <div className="card-sub mb-3">用于今日问候、倒计时与每日计划</div>
          <div className="field mb-2">
            <label><MapPin size={13} style={{ verticalAlign: -2 }} /> 试卷地区（化学）</label>
            <div className="card card-soft card-flat" style={{ padding: '10px 12px', borderRadius: 12 }}>
              <span className="strong">{ri.paperTitle}</span>
              {orig.province && <span className="muted small"> · 考生省份：{orig.provinceLabel || provinceLabel(orig.province)}</span>}
              <span className="muted small"> · {ri.structureText} · {ri.yearsText}</span>
            </div>
            <div className="hint">试卷地区在注册时选定、注册后不可更改；题库、真题实战、得分位、预估分、增分模块与知识点考法均按当前地区（{ri.paperTitle}）计算。如需更换地区，请退出后注册一个新账号。</div>
          </div>
          <div className="field mb-2">
            <label>称呼</label>
            <input className="input" value={f.user_name || ''} onChange={(e) => set('user_name', e.target.value)} placeholder="同学" />
          </div>
          <div className="grid cols-2" style={{ gap: 12 }}>
            <div className="field">
              <label>高考日期</label>
              <input className="input" type="date" value={f.exam_date || ''} onChange={(e) => set('exam_date', e.target.value)} />
              <div className="hint">用于首页倒计时，默认 2027-06-07</div>
            </div>
            <div className="field">
              <label>每日目标时长（分钟）</label>
              <input className="input" type="number" min={10} max={180} value={f.daily_minutes || ''} onChange={(e) => set('daily_minutes', e.target.value)} />
              <div className="hint">建议 25–45 分钟，重在每日出现</div>
            </div>
            <div className="field">
              <label>目标分数（/100）</label>
              <input className="input" type="number" min={40} max={100} value={f.target_score || ''} onChange={(e) => set('target_score', e.target.value)} />
              <div className="hint">100 分制参考：60 基础线 / 82 中档线 / 92 冲刺线</div>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><KeyRound size={17} /> 账号与安全</div>
          <div className="card-sub mb-3">当前登录账号：<span className="strong">{orig.username}</span>（{orig.displayName}）。本机多个账号的学习数据互不影响。</div>
          <div className="row between wrap mb-2">
            <span className="badge badge-green">已登录 · {ri.paperTitle}</span>
            <button className="btn btn-ghost btn-sm" onClick={doLogout}><LogOut size={14} /> 退出登录 / 切换账号</button>
          </div>
          <div className="sep" />
          <div className="strong" style={{ fontSize: 14, marginBottom: 8 }}>修改密码</div>
          <div className="grid cols-2" style={{ gap: 12 }}>
            <div className="field" style={{ gridColumn: '1 / -1' }}>
              <label>原密码</label>
              <input className="input" type="password" value={pwd.old} onChange={(e) => setPwd({ ...pwd, old: e.target.value })} autoComplete="current-password" placeholder="输入当前密码" />
            </div>
            <div className="field">
              <label>新密码</label>
              <input className="input" type="password" value={pwd.next} onChange={(e) => setPwd({ ...pwd, next: e.target.value })} autoComplete="new-password" placeholder="至少 6 位" />
            </div>
            <div className="field">
              <label>确认新密码</label>
              <input className="input" type="password" value={pwd.confirm} onChange={(e) => setPwd({ ...pwd, confirm: e.target.value })} autoComplete="new-password" placeholder="再输入一次" />
            </div>
          </div>
          <div className="row mt-2 wrap">
            <button className="btn btn-soft btn-sm" onClick={changePwd} disabled={busy === 'pwd'}><KeyRound size={14} /> {busy === 'pwd' ? '提交中…' : '修改密码'}</button>
            <span className="tiny muted">修改成功后需要重新登录</span>
          </div>
        </div>

        <div className="card" data-testid="license-card">
          <div className="card-title"><ShieldCheck size={17} /> 系统注册码</div>
          <div className="card-sub mb-3">输入注册码并保存，激活成功后即可开启 VIP（AI 助学）至授权期限</div>

          {lic.active ? (
            <div className="card card-flat" style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--green-soft)', border: '1px solid rgba(47,122,89,.25)' }}>
              <div className="strong" style={{ color: 'var(--green-dark)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle2 size={16} /> VIP（AI助学）已授权
              </div>
              <div className="small mt-1">有效期至 <span className="strong">{lic.expCn || lic.exp}</span> · 剩余 {lic.daysLeft} 天</div>
            </div>
          ) : lic.reason === 'expired' ? (
            <div className="card card-flat" style={{ padding: '12px 14px', borderRadius: 12, background: '#fdecec', border: '1px solid #f0c4c4' }}>
              <div className="strong" style={{ color: 'var(--red)', display: 'flex', alignItems: 'center', gap: 6 }}>
                <AlertCircle size={16} /> 授权已过期
              </div>
              <div className="small mt-1">已于 <span className="strong">{lic.expCn || lic.exp}</span> 到期，AI 功能已暂停；基础学习功能仍可正常使用。</div>
            </div>
          ) : (
            <div className="card card-flat" style={{ padding: '12px 14px', borderRadius: 12, background: 'var(--amber-soft)', border: '1px solid #e6d2a4' }}>
              <div className="strong" style={{ color: '#8a5a12', display: 'flex', alignItems: 'center', gap: 6 }}>
                <ShieldCheck size={16} /> 未授权（仅基础功能可用）
              </div>
              <div className="small mt-1">题库、真题、错题本、学习地图、学习计划、小测、闪卡等基础功能不受影响；AI 功能需输入注册码后启用。</div>
            </div>
          )}

          <div className="field mt-3">
            <label>注册码</label>
            <textarea
              className="input license-code-input"
              rows={4}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              placeholder="粘贴项目作者提供的注册码（GKL1. 开头，可跨行）"
              spellCheck={false}
              autoComplete="off"
            />
            <div className="hint">注册码与授权期限绑定，仅在本机激活生效；一码一授权，到期后请联系作者续期。</div>
          </div>
          <div className="row mt-2 wrap" style={{ gap: 10 }}>
            <button className="btn btn-primary" onClick={activateLicense} disabled={activating}>
              {activating ? <Loader2 size={15} className="spin" /> : <ShieldCheck size={15} />}
              {activating ? '正在激活…' : '保存并激活'}
            </button>
            {licenseErr && <span className="badge badge-red"><AlertCircle size={12} /> {licenseErr}</span>}
          </div>
          <div className="lock-note mt-3">
            <Phone size={16} />
            <div className="tiny">请联系项目作者（{LICENSE_CONTACT.name}，{LICENSE_CONTACT.phones.join('、')}）获取注册码。注册码与授权期限绑定，一码一授权；到期后请联系作者续期。</div>
          </div>
        </div>

        <div className="card">
          <div className="card-title"><Database size={17} /> 题库与内容</div>
          <div className="card-sub mb-3">真题语料位于 data/corpus/beijing-YYYY.json，章节练习位于 data/practice-seed.json</div>
          <div className="row wrap">
            <button className="btn btn-soft" onClick={reimport} disabled={busy === 'reimport'}><RefreshCw size={15} /> {busy === 'reimport' ? '正在导入…' : '重新导入题库与种子讲义'}</button>
          </div>
          <div className="tiny muted mt-2">如果后台更新了语料文件或生成了新的讲义/练习，点击此处即可热更新入库。</div>
          <div className="sep" />
          <div className="card-title" style={{ color: 'var(--red)' }}><Trash2 size={16} /> 重置学习数据</div>
          <div className="card-sub mb-2">清空答题记录、掌握度、错题本、XP、成就与考试记录；保留题库、讲义、视频、系统授权和设置。</div>
          <button className="btn btn-danger-soft" onClick={resetData} disabled={busy === 'reset'}>{busy === 'reset' ? '正在重置…' : '重置全部学习数据'}</button>
        </div>

        <div className="card" data-testid="backup-card">
          <div className="card-title"><Database size={17} /> 学习数据备份与恢复</div>
          <div className="card-sub mb-3">导出当前账号（{orig.username} · {ri.paperTitle}）的全部学习数据为 JSON 文件；重装系统或更换电脑后，注册相同地区账号并导入即可恢复。不包含密码、系统授权与视频文件。</div>
          <div className="row wrap" style={{ gap: 10 }}>
            <button className="btn btn-primary" onClick={exportBackup} disabled={!!backupBusy}><Download size={15} /> {backupBusy === 'export' ? '正在导出…' : '导出学习数据'}</button>
            <label className="btn btn-soft" style={{ cursor: 'pointer', margin: 0 }}>
              <Upload size={15} /> {backupBusy === 'inspect' ? '正在校验备份…' : '选择备份文件恢复'}
              <input type="file" accept=".json,application/json" style={{ display: 'none' }} onChange={(e) => { pickBackupFile(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
          </div>
          {backupPreview && (
            <div className="card card-flat mt-3" style={{ padding: '12px 14px', borderRadius: 12, background: backupPreview.regionMatch ? 'var(--green-soft)' : '#fdecec', border: `1px solid ${backupPreview.regionMatch ? 'rgba(47,122,89,.25)' : '#f0c4c4'}` }}>
              <div className="strong" style={{ fontSize: 14 }}>{backupPreview.regionMatch ? '备份校验通过' : '备份地区与当前账号不匹配，无法恢复'}：{backupPreview.fileName}</div>
              <div className="small mt-1">账号：{backupPreview.username} · 地区：{backupPreview.regionLabel || backupPreview.region}（当前账号：{backupPreview.currentRegionLabel}） · 导出时间：{new Date(backupPreview.exportedAt).toLocaleString()} · 来源版本：v{backupPreview.appVersion || '未知'}</div>
              <div className="small muted mt-1">包含：答题 {backupPreview.counts?.attempts || 0} 条、知识点掌握 {backupPreview.counts?.mastery || 0} 条、错题 {backupPreview.counts?.review_items || 0} 条、考试 {backupPreview.counts?.exams || 0} 次、计划任务 {backupPreview.counts?.plan_tasks || 0} 条、闪卡复习 {backupPreview.counts?.flashcard_reviews || 0} 条、小测 {backupPreview.counts?.quick_quizzes || 0} 次、宠物 XP 记录 {backupPreview.counts?.pet || 0} 条</div>
              {backupPreview.regionMatch && (
                <div className="row mt-2">
                  <button className="btn btn-primary btn-sm" onClick={doImport} disabled={backupBusy === 'import'}><Upload size={14} /> {backupBusy === 'import' ? '正在恢复…' : '确认覆盖恢复'}</button>
                  <button className="btn btn-ghost btn-sm" onClick={() => { setBackupPreview(null); setBackupPayload(null); }}>取消</button>
                </div>
              )}
            </div>
          )}
          <div className="hint">恢复为“覆盖式”：先清空当前账号的学习记录，再写入备份内容；导入前系统会自动在 data/backups/ 生成数据库快照。若提示地区不匹配，请退出后用备份对应的地区注册新账号再导入。</div>
        </div>

        <div className="card" data-testid="update-card">
          <div className="card-title"><Globe size={17} /> 系统在线更新</div>
          <div className="card-sub mb-3">当前版本 <span className="strong">v{upd?.version || '—'}</span>。更新流程：获取更新清单 → 下载更新包 → SHA256 校验 → 备份当前版本 → 替换程序与内容种子 → 自动重启；学习数据（data/app.db）与系统授权不受影响。</div>
          <div className="field">
            <label>更新源地址（latest.json）</label>
            <div className="row wrap" style={{ gap: 8 }}>
              <input className="input" style={{ flex: 1, minWidth: 260 }} value={updUrl} onChange={(e) => setUpdUrl(e.target.value)} placeholder="https://你的更新服务器/chemistry/latest.json（留空则使用离线更新包）" />
              <button className="btn btn-soft btn-sm" onClick={saveUpdUrl} disabled={updBusy === 'url'}><Save size={14} /> 保存更新源</button>
            </div>
            <div className="hint">可填写 https:// 更新清单地址，或本机绝对路径（如 D:\更新源\latest.json）。支持局域网自建更新源（见 docs 更新说明）。</div>
          </div>
          <div className="row wrap mt-2" style={{ gap: 10 }}>
            <button className="btn btn-primary" onClick={checkUpdate} disabled={!!updBusy}><RefreshCw size={15} className={updBusy === 'check' ? 'spin' : ''} /> {updBusy === 'check' ? '正在检查更新…' : '检查更新'}</button>
            <label className="btn btn-soft" style={{ cursor: 'pointer', margin: 0 }}>
              <Upload size={15} /> {updBusy === 'upload' ? '正在上传校验…' : '上传离线更新包（.zip）'}
              <input type="file" accept=".zip,application/zip" style={{ display: 'none' }} onChange={(e) => { uploadOfflineUpdate(e.target.files?.[0]); e.target.value = ''; }} />
            </label>
            <button className="btn btn-ghost btn-sm" onClick={doRollback} disabled={!!updBusy || !(upd?.backups?.length)}><RotateCcw size={14} /> 回滚到上一版本</button>
          </div>
          {updCheck && (
            <div className="card card-flat mt-3" style={{ padding: '12px 14px', borderRadius: 12, background: updCheck.available ? 'var(--green-soft)' : '#f4f1e8', border: '1px solid rgba(47,122,89,.25)' }}>
              <div className="strong" style={{ fontSize: 14 }}>{updCheck.available ? `发现新版本 v${updCheck.latestVersion}（当前 v${updCheck.currentVersion}）` : `当前已是最新版本 v${updCheck.currentVersion}`}</div>
              {updCheck.available && (
                <>
                  <div className="small mt-1" style={{ whiteSpace: 'pre-wrap' }}>{updCheck.notes || '（更新源未提供更新说明）'}</div>
                  <div className="tiny muted mt-1">更新包大小：{(updCheck.size / 1024 / 1024).toFixed(1)} MB · SHA256：{(updCheck.sha256 || '').slice(0, 16)}… · 发布时间：{updCheck.publishedAt || '未知'}</div>
                  <button className="btn btn-primary btn-sm mt-2" onClick={applyOnlineUpdate} disabled={!!updBusy}><Download size={14} /> {updBusy === 'apply' ? '正在更新…' : `立即更新到 v${updCheck.latestVersion}`}</button>
                </>
              )}
            </div>
          )}
          {updMsg && <div className="hint" style={{ color: 'var(--green-dark)', fontWeight: 600 }}>{updMsg}</div>}
          {upd?.state?.appliedAt && (
            <div className="tiny muted mt-2">上次更新：v{upd.state.fromVersion} → v{upd.state.toVersion}（{new Date(upd.state.appliedAt).toLocaleString()}，{upd.state.status === 'rolled_back' ? '已回滚' : '已应用'}）{upd.state.notes ? ` · ${upd.state.notes}` : ''}</div>
          )}
          {!!upd?.backups?.length && (
            <div className="tiny muted mt-1">可用回滚备份：{upd.backups.map((b: any) => `${b.name}（v${b.fromVersion || '?'}）`).join('、')}</div>
          )}
          <div className="hint">若更新源暂未部署，可使用「上传离线更新包」：在任意机器运行 <span className="kbd">npm run make:update</span> 生成 update-版本号.zip 后上传即可完成离线更新；也可用 <span className="kbd">npm run serve:updates</span> 启动局域网更新源。</div>
        </div>

        <div className="card">
          <div className="card-title"><BookOpen size={17} /> 使用说明</div>
          <div className="mt-2 small" style={{ lineHeight: 1.9 }}>
            <div><span className="strong">启动：</span>项目根目录执行 <span className="kbd">npm run build</span> 后 <span className="kbd">npm start</span>，浏览器打开 <span className="kbd">http://127.0.0.1:8791</span>。</div>
            <div><span className="strong">系统授权：</span>联系项目作者吴兵（13520011319 / 17611186113）获取注册码后，在本页「系统注册码」中粘贴并激活；授权成功后解锁 AI 助教、AI 讲解、AI 阅卷、AI 变式题、AI 讲义、AI 学习规划与视频转教材，基础功能无需授权即可使用。</div>
            <div><span className="strong">每日闭环：</span>间隔复习 → 核心精学（零基础通俗教程 + 图解 + 系统讲义 + 入门三题）→ 变式闯关 → 每日真题；每步都有即时反馈、掌握度变化与 XP。</div>
            <div><span className="strong">学习计划与番茄钟：</span>「学习计划」可一键生成 7 天模板或让 AI 规划，支持勾选/顺延/增删；右下角小化是 25 分钟番茄钟 + 陪学宠物，专注时长就是宠物成长值。</div>
            <div><span className="strong">增分解锁：</span>基础池掌握度 ≥72% 或预估分 ≥60 解锁中档进阶池；中档池 ≥55% 或预估分 ≥82 解锁清北冲刺池。</div>
            <div><span className="strong">真题来源：</span>北京卷 2020–2026 共 7 套 133 题（每年 14 单选 + 5 非选择，100 分 / 90 分钟）；贵州卷、新课标卷、天津卷各 1 套（2025，100 分）；上海卷 2025 年 5 道综合大题（100 分 / 60 分钟）；每题写明出处与来源链接；章节配套练习、AI 变式题、AI 讲义均明确标注“AI 命制/生成”，与真题区分。</div>
            <div><span className="strong">数据备份与更新：</span>设置页可导出/导入当前账号学习数据（重装系统后注册同地区账号即可恢复）；系统更新支持在线更新源与离线更新包，更新前自动备份、校验 SHA256 并可一键回滚。</div>
            <div><span className="strong">AI 内容：</span>章节配套练习、AI 变式题、AI 讲义均在来源/出处中明确标注“AI 命制/生成”，与真题区分。</div>
            <div><span className="strong">视频转教材：</span>上传视频 + 字幕/文字稿 → AI 生成教材要点、教案表格、例题、分层练习与板书提纲。</div>
          </div>
        </div>
      </div>

      <Modal open={!!licenseMsg} onClose={() => setLicenseMsg(null)} title="系统授权成功" width={460}>
        {licenseMsg && (
          <div style={{ textAlign: 'center', padding: '6px 4px 4px' }}>
            <div className="license-success-icon"><CheckCircle2 size={38} /></div>
            <div className="license-success-msg">{licenseMsg.message}</div>
            <div className="tiny muted mt-2" style={{ lineHeight: 1.8 }}>
              已解锁全部 AI 助学功能{licenseMsg.expCn ? `，授权有效期至 ${licenseMsg.expCn}` : ''}。
            </div>
            <div className="row mt-3" style={{ justifyContent: 'center' }}>
              <button className="btn btn-primary" onClick={() => setLicenseMsg(null)}><CheckCircle2 size={15} /> 开始使用</button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
