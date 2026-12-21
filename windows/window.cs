// STKRS's own window on the PC: a plain Windows window with Windows' real title bar (its height, buttons, snap and
// shadow), tinted in STKRS's band color, showing the engine's page through WebView2 (Edge's engine, part of Windows).
// windows/build-window.ps1 builds it into STKRS.exe with the C# compiler that comes with Windows; start.ps1 opens it.
//   STKRS.exe <page address> <folder for its own files> <icon>
// Exit code 3: WebView2 isn't on this PC (start.ps1 then opens Edge's app window as before).
using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Threading;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

static class StkrsWindow {
  const string AppId = "STKRS.Notes"; // the same id as the STKRS shortcuts (windows/taskbar.ps1), so the taskbar shows STKRS

  [DllImport("shell32.dll")] static extern int SetCurrentProcessExplicitAppUserModelID([MarshalAs(UnmanagedType.LPWStr)] string id);
  [DllImport("user32.dll")] static extern bool SetForegroundWindow(IntPtr hwnd);
  [DllImport("user32.dll")] static extern bool ShowWindow(IntPtr hwnd, int how);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr hwnd);

  [STAThread]
  static int Main(string[] args) {
    if (args.Length < 3) return 2;
    try { CoreWebView2Environment.GetAvailableBrowserVersionString(); } catch (Exception) { return 3; }
    SetCurrentProcessExplicitAppUserModelID(AppId);
    bool first;
    using (Mutex one = new Mutex(true, "STKRS.Window", out first)) {
      if (!first) { BringBackTheOpenOne(); return 0; }
      Application.EnableVisualStyles();
      Application.SetCompatibleTextRenderingDefault(false);
      Application.Run(new Shell(args[0], args[1], args[2]));
    }
    return 0;
  }

  // STKRS is already open: bring that window to the front rather than open a second one.
  static void BringBackTheOpenOne() {
    Process me = Process.GetCurrentProcess();
    foreach (Process other in Process.GetProcessesByName(me.ProcessName)) {
      if (other.Id == me.Id || other.MainWindowHandle == IntPtr.Zero) continue;
      if (IsIconic(other.MainWindowHandle)) ShowWindow(other.MainWindowHandle, 9);
      SetForegroundWindow(other.MainWindowHandle);
      return;
    }
  }
}

class Shell : Form {
  // DWM's title bar colors (Windows 11; Windows 10 ignores them and keeps its own): 35 = bar, 36 = words.
  [DllImport("dwmapi.dll")] static extern int DwmSetWindowAttribute(IntPtr hwnd, int what, ref int value, int size);
  static readonly Color Band = ColorTranslator.FromHtml("#F3F2EB");
  static readonly Color Ink = ColorTranslator.FromHtml("#313D45");
  static readonly Color Paper = ColorTranslator.FromHtml("#FAFAF7");

  readonly string page;
  readonly string home;
  readonly string place;
  readonly WebView2 view = new WebView2();

  public Shell(string page, string home, string icon) {
    this.page = page;
    this.home = home;
    place = Path.Combine(home, "place.txt");
    Text = "STKRS";
    BackColor = Paper;
    MinimumSize = new Size(420, 480);
    try { Icon = new Icon(icon); } catch (Exception) { }
    PutWhereItWas();
    view.Dock = DockStyle.Fill;
    view.DefaultBackgroundColor = Paper;
    view.CreationProperties = new CoreWebView2CreationProperties { UserDataFolder = Path.Combine(home, "data") };
    Controls.Add(view);
    Load += Open;
    FormClosing += delegate { KeepPlace(); };
  }

  protected override void OnHandleCreated(EventArgs e) {
    base.OnHandleCreated(e);
    int bar = ColorTranslator.ToWin32(Band), words = ColorTranslator.ToWin32(Ink);
    DwmSetWindowAttribute(Handle, 35, ref bar, 4);
    DwmSetWindowAttribute(Handle, 36, ref words, 4);
  }

  async void Open(object sender, EventArgs e) {
    try {
      await view.EnsureCoreWebView2Async(null);
    } catch (Exception problem) {
      MessageBox.Show("STKRS couldn't open its window: " + problem.Message, "STKRS");
      Close();
      return;
    }
    CoreWebView2 web = view.CoreWebView2;
    web.Settings.IsStatusBarEnabled = false;
    web.Settings.IsZoomControlEnabled = false;
    // The page's own title is "STKRS"; the window keeps that name whatever a page sets.
    web.DocumentTitleChanged += delegate { Text = "STKRS"; };
    // Links out of STKRS (a website, a GitHub page) open in the usual browser, never inside the STKRS window.
    web.NewWindowRequested += delegate (object s, CoreWebView2NewWindowRequestedEventArgs a) { a.Handled = true; OpenOutside(a.Uri); };
    web.NavigationStarting += delegate (object s, CoreWebView2NavigationStartingEventArgs a) {
      if (!SameSite(a.Uri)) { a.Cancel = true; OpenOutside(a.Uri); }
    };
    view.Source = new Uri(page);
  }

  bool SameSite(string address) {
    Uri to, from = new Uri(page);
    if (!Uri.TryCreate(address, UriKind.Absolute, out to)) return true;
    if (to.Scheme == "about" || to.Scheme == "data" || to.Scheme == "blob") return true;
    return to.Scheme == from.Scheme && to.Host == from.Host && to.Port == from.Port;
  }

  static void OpenOutside(string address) {
    Uri to;
    if (!Uri.TryCreate(address, UriKind.Absolute, out to) || (to.Scheme != "https" && to.Scheme != "http" && to.Scheme != "mailto")) return;
    try { Process.Start(new ProcessStartInfo(to.AbsoluteUri) { UseShellExecute = true }); } catch (Exception) { }
  }

  // The window opens where it was last closed (place.txt: left, top, width, height, 1 when it was full size).
  void PutWhereItWas() {
    Size = new Size(1280, 860);
    StartPosition = FormStartPosition.CenterScreen;
    try {
      string[] p = File.ReadAllText(place).Trim().Split(',');
      Rectangle was = new Rectangle(int.Parse(p[0]), int.Parse(p[1]), int.Parse(p[2]), int.Parse(p[3]));
      bool seen = false;
      foreach (Screen s in Screen.AllScreens) if (s.WorkingArea.IntersectsWith(was)) seen = true;
      if (!seen || was.Width < MinimumSize.Width || was.Height < MinimumSize.Height) return;
      StartPosition = FormStartPosition.Manual;
      Bounds = was;
      if (p.Length > 4 && p[4] == "1") WindowState = FormWindowState.Maximized;
    } catch (Exception) { }
  }

  void KeepPlace() {
    Rectangle r = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
    string full = WindowState == FormWindowState.Maximized ? "1" : "0";
    try { File.WriteAllText(place, r.Left + "," + r.Top + "," + r.Width + "," + r.Height + "," + full); } catch (Exception) { }
  }
}
