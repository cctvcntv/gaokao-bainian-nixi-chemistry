using System;
using System.Diagnostics;
using System.IO;
using System.Management;
using System.Threading;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("百日逆袭 · 高考化学 卸载程序")]
[assembly: System.Reflection.AssemblyDescription("卸载百日逆袭 · 高考化学")]
[assembly: System.Reflection.AssemblyCompany("吴兵")]
[assembly: System.Reflection.AssemblyProduct("百日逆袭 · 高考化学")]
[assembly: System.Reflection.AssemblyVersion("1.2.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("1.2.0.0")]

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        bool silent = false, deleteAll = false;
        foreach (string a in args)
        {
            string s = a.Trim().ToLowerInvariant();
            if (s == "/s" || s == "--silent" || s == "/silent") silent = true;
            if (s == "--all" || s == "/all") deleteAll = true;
        }
        string dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        if (!silent)
        {
            DialogResult r = MessageBox.Show("确定卸载「百日逆袭 · 高考化学」吗？\n\n是：删除程序 + 学习数据（data 目录，含错题/计划/进度）\n否：仅删除程序文件，保留学习数据（便于以后重装恢复）\n取消：不卸载",
                "卸载百日逆袭 · 高考化学", MessageBoxButtons.YesNoCancel, MessageBoxIcon.Question);
            if (r == DialogResult.Cancel) return 0;
            deleteAll = (r == DialogResult.Yes);
        }
        try
        {
            StopServer(dir);
            RemoveShortcuts();
            Thread.Sleep(300);
            if (deleteAll)
            {
                for (int i = 0; i < 4; i++)
                {
                    try { if (Directory.Exists(dir)) Directory.Delete(dir, true); break; }
                    catch { Thread.Sleep(300); }
                }
                // 正在运行的“卸载.exe”无法自删：退出后由系统命令延迟清理整个目录
                try
                {
                    string cmdArgs = "/c timeout /t 2 /nobreak >nul & rmdir /s /q \"" + dir + "\"";
                    System.Diagnostics.ProcessStartInfo psi = new System.Diagnostics.ProcessStartInfo("cmd.exe", cmdArgs);
                    psi.CreateNoWindow = true; psi.UseShellExecute = false; psi.WindowStyle = ProcessWindowStyle.Hidden;
                    System.Diagnostics.Process.Start(psi);
                }
                catch { }
            }
            else
            {
                foreach (string d in Directory.GetDirectories(dir))
                {
                    if (Path.GetFileName(d).Equals("data", StringComparison.OrdinalIgnoreCase)) continue;
                    try { Directory.Delete(d, true); } catch { }
                }
                foreach (string f in Directory.GetFiles(dir))
                {
                    try { File.Delete(f); } catch { }
                }
                string dataDir = Path.Combine(dir, "data");
                if (Directory.Exists(dataDir))
                {
                    foreach (string f in Directory.GetFiles(dataDir))
                    {
                        if (File.Exists(f)) { try { File.Delete(f); } catch { } }
                    }
                }
                // 延迟删除正在运行的卸载程序自身
                try
                {
                    string cmdArgs = "/c timeout /t 2 /nobreak >nul & del /f /q \"" + Path.Combine(dir, "卸载.exe") + "\"";
                    System.Diagnostics.ProcessStartInfo psi = new System.Diagnostics.ProcessStartInfo("cmd.exe", cmdArgs);
                    psi.CreateNoWindow = true; psi.UseShellExecute = false; psi.WindowStyle = ProcessWindowStyle.Hidden;
                    System.Diagnostics.Process.Start(psi);
                }
                catch { }
            }
            if (!silent) MessageBox.Show("卸载完成。" + (deleteAll ? "" : "\n学习数据已保留在：" + Path.Combine(dir, "data")), "百日逆袭 · 高考化学", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return 0;
        }
        catch (Exception ex)
        {
            if (!silent) MessageBox.Show("卸载过程中出现问题：" + ex.Message + "\n请关闭程序后重试，或手动删除安装目录：\n" + dir, "卸载", MessageBoxButtons.OK, MessageBoxIcon.Warning);
            return 1;
        }
    }

    static void StopServer(string dir)
    {
        try
        {
            string key = dir.ToLowerInvariant().Replace("/", "\\");
            ManagementObjectSearcher searcher = new ManagementObjectSearcher("SELECT ProcessId, CommandLine FROM Win32_Process WHERE Name='node.exe'");
            foreach (ManagementObject mo in searcher.Get())
            {
                string cmd = Convert.ToString(mo["CommandLine"]) ?? "";
                if (cmd.ToLowerInvariant().Replace("/", "\\").Contains(key) && cmd.IndexOf("server", StringComparison.OrdinalIgnoreCase) >= 0)
                {
                    try { Process.GetProcessById(Convert.ToInt32(mo["ProcessId"])).Kill(); } catch { }
                }
            }
        }
        catch { }
    }

    static void RemoveShortcuts()
    {
        try
        {
            string desk = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.DesktopDirectory), "百日逆袭（化学）.lnk");
            if (File.Exists(desk)) File.Delete(desk);
            string sm = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.Programs), "百日逆袭（化学）");
            if (Directory.Exists(sm)) Directory.Delete(sm, true);
        }
        catch { }
    }
}
