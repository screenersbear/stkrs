# STKRS on the taskbar: its own name and icon, not Microsoft Edge's.
# The STKRS window is Edge's app window, so on its own Windows files it under Edge (Edge's name, Edge's group). Windows
# groups taskbar buttons by an "app id": this gives the STKRS window and the STKRS shortcuts the same id of their own,
# so the taskbar shows STKRS with its icon, and pinning it pins STKRS (opened through start.ps1), not Edge.
# Dot-source it, then:
#   Set-StkrsShortcutId <path to .lnk>                  marks a shortcut as STKRS
#   Set-StkrsWindow <relaunch command> <icon path>      marks the STKRS window that just opened
#   Get-StkrsWindowIds / Get-StkrsShortcutId <path>     read the ids back (the PC check uses these)
$StkrsAppId = "STKRS.Notes"

if (-not ("Stkrs.Taskbar" -as [type])) {
  Add-Type -TypeDefinition @"
using System;
using System.Text;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;

namespace Stkrs {
  [StructLayout(LayoutKind.Sequential, Pack = 4)]
  public struct PropKey { public Guid Fmt; public uint Pid; public PropKey(uint pid) { Fmt = new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"); Pid = pid; } }

  [StructLayout(LayoutKind.Sequential)]
  public struct PropVar { public ushort Vt; ushort r1; ushort r2; ushort r3; public IntPtr P; public IntPtr P2; }

  [ComImport, Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"), InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  public interface IPropertyStore {
    void GetCount(out uint count);
    void GetAt(uint index, out PropKey key);
    void GetValue(ref PropKey key, out PropVar value);
    void SetValue(ref PropKey key, ref PropVar value);
    void Commit();
  }

  [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
  public class ShellLink { }

  public static class Taskbar {
    // The app user model keys: 5 = the id, 2 = relaunch command, 3 = relaunch icon, 4 = relaunch name.
    const ushort VT_LPWSTR = 31;
    delegate bool EnumProc(IntPtr hwnd, IntPtr lParam);
    [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc proc, IntPtr lParam);
    [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr hwnd);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr hwnd, StringBuilder text, int max);
    [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr hwnd, StringBuilder text, int max);
    [DllImport("shell32.dll")] static extern int SHGetPropertyStoreForWindow(IntPtr hwnd, ref Guid iid, out IPropertyStore store);
    [DllImport("ole32.dll")] static extern int PropVariantClear(ref PropVar value);

    static void Put(IPropertyStore store, uint pid, string words) {
      PropKey key = new PropKey(pid);
      PropVar value = new PropVar();
      value.Vt = VT_LPWSTR;
      value.P = Marshal.StringToCoTaskMemUni(words);
      try { store.SetValue(ref key, ref value); } finally { PropVariantClear(ref value); }
    }

    static string Read(IPropertyStore store) {
      PropKey key = new PropKey(5);
      PropVar value;
      store.GetValue(ref key, out value);
      try { return value.Vt == VT_LPWSTR ? Marshal.PtrToStringUni(value.P) : ""; } finally { PropVariantClear(ref value); }
    }

    static IPropertyStore ForWindow(IntPtr hwnd) {
      Guid iid = typeof(IPropertyStore).GUID;
      IPropertyStore store;
      Marshal.ThrowExceptionForHR(SHGetPropertyStoreForWindow(hwnd, ref iid, out store));
      return store;
    }

    // Edge's app windows are Chrome_WidgetWin_1 windows titled with the page's title alone ("STKRS"); a normal Edge
    // window showing the same page adds " - Microsoft Edge", so it never matches.
    public static IntPtr[] FindWindows(string title) {
      System.Collections.Generic.List<IntPtr> found = new System.Collections.Generic.List<IntPtr>();
      EnumWindows(delegate (IntPtr hwnd, IntPtr lParam) {
        if (!IsWindowVisible(hwnd)) return true;
        StringBuilder name = new StringBuilder(256), text = new StringBuilder(256);
        GetClassName(hwnd, name, 256);
        GetWindowText(hwnd, text, 256);
        if (name.ToString() == "Chrome_WidgetWin_1" && text.ToString() == title) found.Add(hwnd);
        return true;
      }, IntPtr.Zero);
      return found.ToArray();
    }

    public static void MarkWindow(IntPtr hwnd, string id, string command, string icon, string name) {
      IPropertyStore store = ForWindow(hwnd);
      Put(store, 2, command);
      Put(store, 3, icon);
      Put(store, 4, name);
      Put(store, 5, id);
      Marshal.ReleaseComObject(store);
    }

    public static string WindowId(IntPtr hwnd) { IPropertyStore store = ForWindow(hwnd); try { return Read(store); } finally { Marshal.ReleaseComObject(store); } }

    public static void MarkShortcut(string path, string id) {
      object link = new ShellLink();
      try {
        ((IPersistFile)link).Load(path, 2);
        IPropertyStore store = (IPropertyStore)link;
        Put(store, 5, id);
        store.Commit();
        ((IPersistFile)link).Save(path, true);
      } finally { Marshal.ReleaseComObject(link); }
    }

    public static string ShortcutId(string path) {
      object link = new ShellLink();
      try { ((IPersistFile)link).Load(path, 0); return Read((IPropertyStore)link); } finally { Marshal.ReleaseComObject(link); }
    }
  }
}
"@
}

function Set-StkrsShortcutId($path) {
  if (-not (Test-Path $path)) { return }
  try { if ([Stkrs.Taskbar]::ShortcutId($path) -ne $StkrsAppId) { [Stkrs.Taskbar]::MarkShortcut($path, $StkrsAppId) } } catch { }
}

function Get-StkrsShortcutId($path) { return [Stkrs.Taskbar]::ShortcutId($path) }

# Waits up to $seconds for a STKRS window that isn't marked yet (the one just opened), then marks it. True when every
# STKRS window open is marked.
function Set-StkrsWindow($command, $icon, $seconds = 20) {
  $until = (Get-Date).AddSeconds($seconds)
  $seen = $false
  while ((Get-Date) -lt $until) {
    foreach ($hwnd in [Stkrs.Taskbar]::FindWindows("STKRS")) {
      $seen = $true
      try {
        if ([Stkrs.Taskbar]::WindowId($hwnd) -eq $StkrsAppId) { continue }
        [Stkrs.Taskbar]::MarkWindow($hwnd, $StkrsAppId, $command, "$icon,0", "STKRS")
        return $true
      } catch { return $false }
    }
    Start-Sleep -Milliseconds 250
  }
  return $seen
}

# The ids of the STKRS windows open now (none open: an empty list).
function Get-StkrsWindowIds { return @([Stkrs.Taskbar]::FindWindows("STKRS") | ForEach-Object { [Stkrs.Taskbar]::WindowId($_) }) }
