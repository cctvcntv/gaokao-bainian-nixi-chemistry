using System;
using System.Diagnostics;
using System.IO;
using System.Net.Sockets;
using System.Threading;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("百日逆袭 · 高考化学")]
[assembly: System.Reflection.AssemblyDescription("百日逆袭 · 高考化学（五地区）启动器")]
[assembly: System.Reflection.AssemblyCompany("吴兵")]
[assembly: System.Reflection.AssemblyProduct("百日逆袭 · 高考化学")]
[assembly: System.Reflection.AssemblyVersion("1.2.0.0")]
[assembly: System.Reflection.AssemblyFileVersion("1.2.0.0")]

static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        string dir = AppDomain.CurrentDomain.BaseDirectory.TrimEnd('\\');
        string node = Path.Combine(dir, "node.exe");
        string server = Path.Combine(dir, "server\\index.js");
        if (!File.Exists(node) || !File.Exists(server))
        {
            MessageBox.Show("程序文件不完整，请重新运行安装包。", "百日逆袭 · 高考化学", MessageBoxButtons.OK, MessageBoxIcon.Error);
            return 1;
        }
        bool started = false;
        if (!PortOpen("127.0.0.1", 8791))
        {
            try
            {
                ProcessStartInfo psi = new ProcessStartInfo(node, "--no-warnings \"" + server + "\"");
                psi.WorkingDirectory = dir;
                psi.UseShellExecute = false;
                psi.CreateNoWindow = true;
                Process.Start(psi);
                started = true;
            }
            catch (Exception ex)
            {
                MessageBox.Show("启动本地服务失败：" + ex.Message, "百日逆袭 · 高考化学", MessageBoxButtons.OK, MessageBoxIcon.Error);
                return 1;
            }
            for (int i = 0; i < 60; i++)
            {
                Thread.Sleep(400);
                if (PortOpen("127.0.0.1", 8791)) break;
            }
        }
        try
        {
            ProcessStartInfo open = new ProcessStartInfo("http://127.0.0.1:8791");
            open.UseShellExecute = true;
            Process.Start(open);
        }
        catch (Exception ex)
        {
            MessageBox.Show("服务已启动，但打开浏览器失败，请手动访问 http://127.0.0.1:8791\n" + ex.Message, "百日逆袭 · 高考化学", MessageBoxButtons.OK, MessageBoxIcon.Warning);
        }
        return 0;
    }

    static bool PortOpen(string host, int port)
    {
        try
        {
            using (TcpClient c = new TcpClient())
            {
                IAsyncResult ar = c.BeginConnect(host, port, null, null);
                bool ok = ar.AsyncWaitHandle.WaitOne(300);
                if (ok) c.EndConnect(ar);
                return ok && c.Connected;
            }
        }
        catch { return false; }
    }
}
