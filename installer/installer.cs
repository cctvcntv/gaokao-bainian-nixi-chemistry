using System;
using System.Drawing;
using System.IO;
using System.IO.Compression;
using System.Reflection;
using System.Threading;
using System.Windows.Forms;

[assembly: AssemblyTitle("百日逆袭 · 高考化学 安装程序")]
[assembly: AssemblyDescription("百日逆袭 · 高考化学（五地区）安装程序")]
[assembly: AssemblyCompany("乐呵")]
[assembly: AssemblyProduct("百日逆袭 · 高考化学")]
[assembly: AssemblyVersion("1.2.0.0")]
[assembly: AssemblyFileVersion("1.2.0.0")]

static class Program
{
    const string AppTitle = "百日逆袭 · 高考化学";
    const string AppVersion = "1.2.0";

    [STAThread]
    static int Main(string[] args)
    {
        bool silent = false, noShortcut = false, launch = false;
        string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "BainianNixi-Chemistry");
        foreach (string a in args)
        {
            string s = a.Trim();
            if (s == "/S" || s == "--silent" || s == "/silent") silent = true;
            if (s == "--no-shortcut" || s == "/noshortcut") noShortcut = true;
            if (s == "--launch") launch = true;
            if (s.StartsWith("/DIR=")) dir = s.Substring(5);
            if (s.StartsWith("--dir=")) dir = s.Substring(6);
        }
        if (silent)
        {
            try { InstallCore(dir, !noShortcut, false, null); return 0; }
            catch { return 1; }
        }
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new InstallForm(dir));
        return 0;
    }

    public static string ExtractDir(string targetDir, Action<string> report)
    {
        string tmpRoot = Path.Combine(Path.GetTempPath(), "bainian-chemistry-setup-" + Guid.NewGuid().ToString("N"));
        string tmpZip = Path.Combine(tmpRoot, "payload.zip");
        string tmpExtract = Path.Combine(tmpRoot, "files");
        Directory.CreateDirectory(tmpRoot);
        if (report != null) report("正在释放安装文件…");
        using (Stream res = Assembly.GetExecutingAssembly().GetManifestResourceStream("payload.zip"))
        {
            if (res == null) throw new Exception("安装包缺少 payload 资源");
            using (FileStream fs = new FileStream(tmpZip, FileMode.Create, FileAccess.Write)) { res.CopyTo(fs); }
        }
        if (report != null) report("正在解压程序文件…");
        ZipFile.ExtractToDirectory(tmpZip, tmpExtract);
        Directory.CreateDirectory(targetDir);
        CopyDir(tmpExtract, targetDir, report);
        string dataDir = Path.Combine(targetDir, "data");
        Directory.CreateDirectory(dataDir);
        Directory.CreateDirectory(Path.Combine(dataDir, "uploads"));
        string db = Path.Combine(dataDir, "app.db");
        string seed = Path.Combine(dataDir, "app.db.seed");
        if (!File.Exists(db) && File.Exists(seed)) File.Copy(seed, db);
        try { if (File.Exists(tmpRoot)) Directory.Delete(tmpRoot, true); } catch { }
        return targetDir;
    }

    static void CopyDir(string src, string dst, Action<string> report)
    {
        Directory.CreateDirectory(dst);
        foreach (string d in Directory.GetDirectories(src))
        {
            string name = Path.GetFileName(d);
            if (name.Equals("__MACOSX", StringComparison.OrdinalIgnoreCase)) continue;
            CopyDir(d, Path.Combine(dst, name), report);
        }
        foreach (string f in Directory.GetFiles(src))
        {
            string name = Path.GetFileName(f);
            if (name == "app.db" || name == "app.db-wal" || name == "app.db-shm") continue;
            string target = Path.Combine(dst, name);
            try { if (File.Exists(target)) File.SetAttributes(target, FileAttributes.Normal); } catch { }
            File.Copy(f, target, true);
            if (report != null) report("正在安装：" + name);
        }
    }

    public static void CreateShortcuts(string targetDir)
    {
        string launcher = Path.Combine(targetDir, "百日逆袭.exe");
        string uninstaller = Path.Combine(targetDir, "卸载.exe");
        CreateShortcut(Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "百日逆袭（化学）.lnk"), launcher, targetDir, "百日逆袭 · 高考化学");
        string smDir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "百日逆袭（化学）");
        Directory.CreateDirectory(smDir);
        CreateShortcut(Path.Combine(smDir, "百日逆袭.lnk"), launcher, targetDir, "百日逆袭 · 高考化学");
        CreateShortcut(Path.Combine(smDir, "卸载.lnk"), uninstaller, targetDir, "卸载百日逆袭 · 高考化学");
    }

    static void CreateShortcut(string lnk, string target, string workDir, string desc)
    {
        Type t = Type.GetTypeFromProgID("WScript.Shell");
        if (t == null) return;
        dynamic shell = Activator.CreateInstance(t);
        dynamic sc = shell.CreateShortcut(lnk);
        sc.TargetPath = target;
        sc.WorkingDirectory = workDir;
        sc.IconLocation = target + ",0";
        sc.Description = desc;
        sc.Save();
    }

    public static void InstallCore(string targetDir, bool shortcuts, bool launch, Action<string> report)
    {
        if (string.IsNullOrWhiteSpace(targetDir)) throw new Exception("安装目录不能为空");
        ExtractDir(targetDir, report);
        if (shortcuts) CreateShortcuts(targetDir);
        if (launch) { try { System.Diagnostics.Process.Start(Path.Combine(targetDir, "百日逆袭.exe")); } catch { } }
    }
}

public class InstallForm : Form
{
    TextBox txtDir;
    CheckBox chkShortcut, chkLaunch;
    Button btnInstall, btnBrowse;
    ProgressBar bar;
    Label lblStatus;

    public InstallForm(string defaultDir)
    {
        Text = "百日逆袭 · 高考化学 安装程序 v" + ProgramVersion.GetVersion();
        ClientSize = new Size(580, 360);
        FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = false;
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(250, 248, 241);
        Font = new Font("Microsoft YaHei UI", 9F);

        Label title = new Label();
        title.Text = "百日逆袭 · 高考化学";
        title.Font = new Font("Microsoft YaHei UI", 18F, FontStyle.Bold);
        title.ForeColor = Color.FromArgb(36, 90, 64);
        title.AutoSize = true;
        title.Location = new Point(28, 22);
        Controls.Add(title);

        Label sub = new Label();
        sub.Text = "五地区（北京 / 贵州 / 新课标Ⅰ / 天津 / 上海）· 60 知识点 · 189 道真题 · 360 道练习 · 离线可用";
        sub.AutoSize = true;
        sub.ForeColor = Color.FromArgb(95, 112, 103);
        sub.Location = new Point(32, 62);
        Controls.Add(sub);

        Label lp = new Label();
        lp.Text = "安装目录";
        lp.AutoSize = true;
        lp.Location = new Point(32, 104);
        Controls.Add(lp);

        txtDir = new TextBox();
        txtDir.Text = defaultDir;
        txtDir.Location = new Point(32, 126);
        txtDir.Size = new Size(430, 26);
        Controls.Add(txtDir);

        btnBrowse = new Button();
        btnBrowse.Text = "浏览…";
        btnBrowse.Location = new Point(470, 124);
        btnBrowse.Size = new Size(78, 28);
        btnBrowse.Click += delegate
        {
            using (FolderBrowserDialog fb = new FolderBrowserDialog())
            {
                fb.Description = "选择安装目录";
                if (Directory.Exists(txtDir.Text)) fb.SelectedPath = txtDir.Text;
                if (fb.ShowDialog(this) == DialogResult.OK) txtDir.Text = fb.SelectedPath;
            }
        };
        Controls.Add(btnBrowse);

        chkShortcut = new CheckBox();
        chkShortcut.Text = "创建桌面与开始菜单快捷方式";
        chkShortcut.Checked = true;
        chkShortcut.AutoSize = true;
        chkShortcut.Location = new Point(32, 164);
        Controls.Add(chkShortcut);

        chkLaunch = new CheckBox();
        chkLaunch.Text = "安装完成后立即启动（打开浏览器进入学习系统）";
        chkLaunch.Checked = true;
        chkLaunch.AutoSize = true;
        chkLaunch.Location = new Point(32, 190);
        Controls.Add(chkLaunch);

        Label note = new Label();
        note.Text = "说明：本机无需安装 Node.js，安装包已内置运行环境；升级安装不会覆盖已有学习数据（data\\app.db 与 data\\uploads）。\n默认账号 student / 123456，首次登录后请在「设置」中修改密码。";
        note.ForeColor = Color.FromArgb(110, 120, 112);
        note.AutoSize = false;
        note.Size = new Size(520, 42);
        note.Location = new Point(32, 220);
        Controls.Add(note);

        bar = new ProgressBar();
        bar.Location = new Point(32, 272);
        bar.Size = new Size(516, 16);
        Controls.Add(bar);

        lblStatus = new Label();
        lblStatus.Text = "准备就绪，点击「开始安装」";
        lblStatus.AutoSize = true;
        lblStatus.ForeColor = Color.FromArgb(36, 90, 64);
        lblStatus.Location = new Point(32, 294);
        Controls.Add(lblStatus);

        btnInstall = new Button();
        btnInstall.Text = "开始安装";
        btnInstall.Font = new Font("Microsoft YaHei UI", 10F, FontStyle.Bold);
        btnInstall.BackColor = Color.FromArgb(47, 122, 89);
        btnInstall.ForeColor = Color.White;
        btnInstall.FlatStyle = FlatStyle.Flat;
        btnInstall.Location = new Point(440, 316);
        btnInstall.Size = new Size(108, 34);
        btnInstall.Click += OnInstall;
        Controls.Add(btnInstall);
    }

    void OnInstall(object sender, EventArgs e)
    {
        string dir = txtDir.Text.Trim();
        if (dir.Length == 0) { MessageBox.Show(this, "请选择安装目录", "提示", MessageBoxButtons.OK, MessageBoxIcon.Warning); return; }
        try { Directory.CreateDirectory(dir); }
        catch (Exception ex) { MessageBox.Show(this, "无法创建安装目录：" + ex.Message, "安装失败", MessageBoxButtons.OK, MessageBoxIcon.Error); return; }
        btnInstall.Enabled = false; btnBrowse.Enabled = false; txtDir.Enabled = false; chkShortcut.Enabled = false; chkLaunch.Enabled = false;
        bar.Style = ProgressBarStyle.Marquee;
        try
        {
            Program.InstallCore(dir, chkShortcut.Checked, false, delegate(string msg) { lblStatus.Text = msg; Application.DoEvents(); });
            bar.Style = ProgressBarStyle.Continuous; bar.Value = 100;
            lblStatus.Text = "安装完成";
            MessageBox.Show(this, "安装成功！\n\n安装目录：" + dir + "\n启动方式：桌面「百日逆袭（化学）」快捷方式，或运行目录下的 百日逆袭.exe\n默认账号：student / 123456（请登录后在设置中修改密码）\n\n祝百日逆袭顺利，化学提分！", "安装完成", MessageBoxButtons.OK, MessageBoxIcon.Information);
            if (chkLaunch.Checked) { try { System.Diagnostics.Process.Start(Path.Combine(dir, "百日逆袭.exe")); } catch { } }
            Close();
        }
        catch (Exception ex)
        {
            bar.Style = ProgressBarStyle.Continuous; bar.Value = 0;
            lblStatus.Text = "安装失败";
            btnInstall.Enabled = true; btnBrowse.Enabled = true; txtDir.Enabled = true; chkShortcut.Enabled = true; chkLaunch.Enabled = true;
            MessageBox.Show(this, "安装失败：" + ex.Message, "安装失败", MessageBoxButtons.OK, MessageBoxIcon.Error);
        }
    }
}

static class ProgramVersion
{
    public static string GetVersion() { return "1.2.0"; }
}
