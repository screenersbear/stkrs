# STKRS on the PC: what the STKRS shortcut (Start menu, desktop) and the login item run.
#   start.ps1              opens the STKRS window (starting STKRS first if it isn't running)
#   start.ps1 -Background  only makes sure STKRS is running and syncing (at login), with no window
# STKRS itself is the keeper (bin/stkrs-keeper.mjs): it runs the engine, which keeps the notes in Documents\STKRS and
# syncs them with the Mac and the phone through his private notes repo. The window is STKRS's own (windows/window.cs,
# built by build-window.ps1): Windows' real title bar, showing the engine's page, the same page as on the Mac. If it
# can't be built or WebView2 is missing, Microsoft Edge's app window (no tabs, no address bar) shows the page instead.
param([switch]$Background)
$ErrorActionPreference = "Continue"
$Support = if ($env:STKRS_HOME) { $env:STKRS_HOME } else { Join-Path $env:LOCALAPPDATA "stkrs" }
$App = Join-Path $Support "app"
$Ready = Join-Path $Support "ready.txt"
$Icon = Join-Path $App "windows\stkrs.ico"
$PowerShell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"

# STKRS's own name and icon on the taskbar (windows/taskbar.ps1). The shortcuts are marked on every start, so a PC that
# installed STKRS before this gets it with the next update, with nothing to run again.
$Taskbar = $false
try { . (Join-Path $App "windows\taskbar.ps1"); $Taskbar = $true } catch { }
if ($Taskbar) {
  foreach ($folder in @([Environment]::GetFolderPath("Programs"), [Environment]::GetFolderPath("Desktop"))) {
    Set-StkrsShortcutId (Join-Path $folder "STKRS.lnk")
  }
}

# The window's address, when the engine is up and answers with this PC's key; otherwise nothing.
function Get-Running {
  if (-not (Test-Path $Ready)) { return $null }
  $url = (Get-Content $Ready -Raw -ErrorAction SilentlyContinue)
  if (-not $url) { return $null }
  $url = $url.Trim()
  $parts = $url.Split("?")
  $key = if ($parts.Count -gt 1) { $parts[1] -replace "^k=", "" } else { "" }
  try {
    $hello = Invoke-RestMethod -Uri ($parts[0] + "api/hello") -Headers @{ "x-bw-token" = $key } -TimeoutSec 3
    if ($hello.ok -and $hello.app -eq "stkrs") { return $url }
  } catch { }
  return $null
}

$url = Get-Running
if (-not $url) {
  $node = (Get-Command node -ErrorAction SilentlyContinue).Source
  if (-not $node) { $node = Join-Path $env:ProgramFiles "nodejs\node.exe" }
  Start-Process -FilePath $node -ArgumentList "`"$(Join-Path $App 'bin\stkrs-keeper.mjs')`"" -WorkingDirectory $App -WindowStyle Hidden
  for ($i = 0; $i -lt 60 -and -not $url; $i++) { Start-Sleep -Milliseconds 500; $url = Get-Running }
}
# STKRS's own window, built (or built again after an update) here so the next open is quick.
$Window = $null
$built = & $PowerShell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $App "windows\build-window.ps1") -App $App -Support $Support
if ($LASTEXITCODE -eq 0) { $Window = "$built".Trim() } else { Add-Content -Path (Join-Path $Support "engine.log") -Value "$built" -ErrorAction SilentlyContinue }
if ($Background) { if ($url) { exit 0 } else { exit 1 } }
if (-not $url) {
  Add-Type -AssemblyName PresentationFramework
  [System.Windows.MessageBox]::Show("STKRS didn't start. Open it again in a minute; if it still doesn't open, tell Claude. What it said is in $Support\engine.log.", "STKRS") | Out-Null
  exit 1
}

if ($Window -and (Test-Path $Window)) {
  $own = Start-Process -FilePath $Window -ArgumentList "`"$url`"", "`"$(Split-Path $Window)`"", "`"$Icon`"" -PassThru
  # Exit code 3 within a moment: no WebView2 on this PC, so Edge's app window below.
  if (-not $own.WaitForExit(3000) -or $own.ExitCode -ne 3) { exit 0 }
}

# Edge's app window; Chrome's if Edge is gone; the usual browser if neither is here.
$browser = $null
foreach ($name in @("msedge.exe", "chrome.exe")) {
  foreach ($hive in @("HKCU:", "HKLM:")) {
    $path = (Get-ItemProperty "$hive\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\$name" -ErrorAction SilentlyContinue).'(default)'
    if ($path -and (Test-Path $path)) { $browser = $path; break }
  }
  if ($browser) { break }
}
if ($browser) {
  Start-Process -FilePath $browser -ArgumentList "--app=$url", "--window-size=1280,860"
  # Edge files its app windows under Edge; this marks the window as STKRS once it's open.
  $again = "`"$PowerShell`" -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$PSCommandPath`""
  if ($Taskbar) { Set-StkrsWindow $again $Icon | Out-Null }
}
else { Start-Process $url }
