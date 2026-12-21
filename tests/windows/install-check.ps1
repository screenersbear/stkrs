# THE PC INSTALL, CHECKED ON A REAL WINDOWS MACHINE (GitHub's free windows-latest runner; safety-checks.yml runs it).
# It runs windows/install.ps1 exactly as Starky's one line does, but with a made-up notes repo in a temp folder in
# place of his private one (no sign-in, no note of his anywhere), then checks that:
#   - STKRS starts in the background, says it is the PC and syncs;
#   - a note already in the repo shows on the PC;
#   - a note saved on the PC reaches the repo, as "From the PC";
#   - a note pushed from elsewhere (as the Mac or the phone would) shows on the PC within seconds;
#   - the Start menu, desktop and login shortcuts are there, the shortcut opens STKRS's own window with Windows' title bar (not Edge), STKRS on the taskbar, and a second run of the install line changes nothing.
# Writes a picture of the window to reports/windows (uploaded with the run).
param([string]$Ref = "main")
$ErrorActionPreference = "Stop"
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$root = Split-Path -Parent (Split-Path -Parent $here)
$tmp = Join-Path $env:RUNNER_TEMP "stkrs-check"
New-Item -ItemType Directory -Force -Path $tmp | Out-Null
function Fail($why) { Write-Host "FAILED: $why" -ForegroundColor Red; exit 1 }
function G { $s = $ErrorActionPreference; $ErrorActionPreference = "Continue"; try { & git @args 2>&1 | ForEach-Object { "$_" } } finally { $ErrorActionPreference = $s } }
$who = @("-c", "user.name=Check", "-c", "user.email=check@example.com")
$scrap = @"
---
id: {0}
made: 2026-12-15T15:00:00.000Z
changed: 2026-12-15T15:00:00.000Z
kind: note
title:
shelf: Ideas
sorted_by: app
pinned: false
from: {1}
---
{2}
"@

# A made-up notes repo with one note in it, as his private repo has.
$bare = Join-Path $tmp "notes.git"
$seed = Join-Path $tmp "elsewhere"
G init -q --bare -b main $bare | Out-Null
G init -q -b main $seed | Out-Null
New-Item -ItemType Directory -Force -Path "$seed\stkrs\scraps" | Out-Null
[IO.File]::WriteAllText("$seed\stkrs\scraps\20261215-150000-aaaa.md", ($scrap -f "20261215-150000-aaaa", "mac", "A made-up note from the Mac"))
[IO.File]::WriteAllText("$seed\README.md", "made-up notes`n")
G -C $seed add -A | Out-Null
G -C $seed @who commit -qm "first" | Out-Null
G -C $seed remote add origin $bare | Out-Null
G -C $seed push -q origin HEAD:main | Out-Null

# The install line, as he runs it (from this branch).
$support = Join-Path $tmp "support"
$env:STKRS_REF = $Ref
$env:STKRS_NOTES_URL = "file:///" + ($bare -replace "\\", "/")
$env:STKRS_HOME = $support
$env:STKRS_NO_OPEN = "1"
$install = "iex (Get-Content -Raw '$(Join-Path $root "windows\install.ps1")')"  # as "irm ... | iex" runs it
& powershell -NoProfile -ExecutionPolicy Bypass -Command $install
if ($LASTEXITCODE -ne 0) { Fail "the install line stopped (code $LASTEXITCODE)" }

function Ask($path, $body) {
  $url = (Get-Content (Join-Path $support "ready.txt") -Raw).Trim()
  $base = $url.Split("?")[0]
  $key = (Get-Content (Join-Path $support "key.txt") -Raw).Trim()
  $headers = @{ "x-bw-token" = $key }
  if ($body) { return Invoke-RestMethod -Method Post -Uri "$($base)api/$path" -Headers $headers -ContentType "application/json" -Body ($body | ConvertTo-Json -Depth 5) }
  return Invoke-RestMethod -Uri "$($base)api/$path" -Headers $headers
}
function Within($seconds, $test) {
  $until = (Get-Date).AddSeconds($seconds)
  while ((Get-Date) -lt $until) { try { if (& $test) { return $true } } catch { }; Start-Sleep -Milliseconds 500 }
  return $false
}

if (-not (Within 30 { Test-Path (Join-Path $support "ready.txt") })) { Fail "STKRS didn't start in 30 seconds" }
$hello = Ask "hello"
Write-Host "hello: $($hello | ConvertTo-Json -Compress)"
if ($hello.machine -ne "pc") { Fail "it doesn't say it is the PC" }
if (-not $hello.syncs) { Fail "the notes folder isn't syncing" }
if (-not (Within 20 { (Ask "scraps").scraps.id -contains "20261215-150000-aaaa" })) { Fail "the note already in the repo didn't show on the PC" }
Write-Host "The note from the repo shows on the PC"

# Saved on the PC -> in the repo, from the PC.
$mine = @{ id = "20261215-150100-bbbb"; made = "2026-12-15T15:01:00.000Z"; changed = "2026-12-15T15:01:00.000Z"; kind = "note"; title = ""; shelf = "Ideas"; text = "A made-up note typed on the PC"; from = "pc" }
$saved = Ask "save" @{ scrap = $mine }
if (-not $saved.ok) { Fail "the PC couldn't save a note: $($saved | ConvertTo-Json -Compress)" }
$reached = Within 40 {
  G -C $seed fetch -q origin | Out-Null
  (G -C $seed log -1 --format=%s origin/main) -match "From the PC"
}
if (-not $reached) { Fail "the note saved on the PC didn't reach the repo" }
# The bytes as they are in the repo (cmd's > keeps them exactly; PowerShell would drop any `r it saw).
$bytes = Join-Path $tmp "from-the-pc.md"
# (A note's file is named by its first words and its id, so it is found by its id.)
$path = G -C $seed ls-tree -r --name-only origin/main stkrs/scraps | Where-Object { $_ -like "*20261215-150100-bbbb.md" } | Select-Object -First 1
if (-not $path) { Fail "no file for the note typed on the PC in the repo" }
cmd /c "git -C `"$seed`" show `"origin/main:$path`" > `"$bytes`""
$file = [IO.File]::ReadAllText($bytes)
if (-not ($file -match "typed on the PC")) { Fail "the note in the repo isn't the one typed on the PC" }
if ($file.Contains("`r")) { Fail "the note reached the repo with Windows line ends" }
Write-Host "The note saved on the PC reached the repo: $(G -C $seed log -1 --format=%s origin/main)"

# Pushed from elsewhere (the Mac or the phone) -> on the PC.
G -C $seed merge -q --ff-only origin/main | Out-Null
[IO.File]::WriteAllText("$seed\stkrs\scraps\20261215-150200-cccc.md", ($scrap -f "20261215-150200-cccc", "phone", "A made-up note from the phone"))
G -C $seed add -A | Out-Null
G -C $seed @who commit -qm "From the phone" | Out-Null
G -C $seed push -q origin HEAD:main | Out-Null
if (-not (Within 30 { (Ask "scraps").scraps.id -contains "20261215-150200-cccc" })) { Fail "a note pushed from the phone didn't reach the PC in 30 seconds" }
Write-Host "A note pushed from the phone showed on the PC"

foreach ($folder in @([Environment]::GetFolderPath("Programs"), [Environment]::GetFolderPath("Desktop"), [Environment]::GetFolderPath("Startup"))) {
  if (-not (Test-Path (Join-Path $folder "STKRS.lnk"))) { Fail "no STKRS shortcut in $folder" }
}
Write-Host "Start menu, desktop and login shortcuts are there"

# On the taskbar it is STKRS with its icon, not Microsoft Edge: the shortcuts and the window share STKRS's own app id.
. (Join-Path $support "app\windows\taskbar.ps1")
foreach ($folder in @([Environment]::GetFolderPath("Programs"), [Environment]::GetFolderPath("Desktop"))) {
  $id = Get-StkrsShortcutId (Join-Path $folder "STKRS.lnk")
  if ($id -ne $StkrsAppId) { Fail "the shortcut in $folder isn't marked as STKRS for the taskbar (it says '$id')" }
}
# The shortcut opens STKRS's own window (windows/window.cs): Windows' real title bar, not Edge's app window.
if (-not (Test-Path (Join-Path $support "window\STKRS.exe"))) { Fail "STKRS's own window wasn't built: $(Get-Content (Join-Path $support 'engine.log') -Tail 5)" }
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $support "app\windows\start.ps1")
$opened = Within 30 { Get-Process STKRS -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq "STKRS" } }
if (-not $opened) { Fail "STKRS's own window didn't open" }
if ((Get-StkrsWindowIds).Count) { Fail "an Edge app window opened too" }
Start-Sleep -Seconds 6
# A picture of the window as it is on the screen, title bar and all.
Add-Type -AssemblyName System.Drawing
Add-Type @"
using System; using System.Runtime.InteropServices;
public static class StkrsRect { [StructLayout(LayoutKind.Sequential)] public struct R { public int L, T, Ri, B; }
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr h, out R r); }
"@
$own = Get-Process STKRS | Where-Object { $_.MainWindowTitle -eq "STKRS" } | Select-Object -First 1
$r = New-Object StkrsRect+R
[StkrsRect]::GetWindowRect($own.MainWindowHandle, [ref]$r) | Out-Null
$shots = Join-Path $root "reports\windows"
New-Item -ItemType Directory -Force -Path $shots | Out-Null
if ($r.Ri -gt $r.L -and $r.B -gt $r.T) {
  $bmp = New-Object System.Drawing.Bitmap ($r.Ri - $r.L), ($r.B - $r.T)
  [System.Drawing.Graphics]::FromImage($bmp).CopyFromScreen($r.L, $r.T, 0, 0, $bmp.Size)
  $bmp.Save("$shots\pc-own-window.png")
}
# Open again: the window already open comes to the front, no second one.
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $support "app\windows\start.ps1")
Start-Sleep -Seconds 4
$windows = @(Get-Process STKRS -ErrorAction SilentlyContinue | Where-Object { $_.MainWindowTitle -eq "STKRS" }).Count
if ($windows -ne 1) { Fail "opening STKRS again made $windows windows, not 1" }
Get-Process STKRS -ErrorAction SilentlyContinue | Stop-Process -Force
Write-Host "On the taskbar it is STKRS, not Edge"

# A picture of the window, as the PC shows it (Edge, as the shortcut opens it).
$shots = Join-Path $root "reports\windows"
New-Item -ItemType Directory -Force -Path $shots | Out-Null
$edge = (Get-ItemProperty "HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\App Paths\msedge.exe" -ErrorAction SilentlyContinue).'(default)'
if ($edge) {
  $url = (Get-Content (Join-Path $support "ready.txt") -Raw).Trim()
  Start-Process -FilePath $edge -ArgumentList "--headless=new", "--disable-gpu", "--hide-scrollbars", "--window-size=1280,860", "--virtual-time-budget=5000", "`"--screenshot=$shots\pc-window.png`"", $url -PassThru -WindowStyle Hidden | ForEach-Object { $_.WaitForExit(30000) | Out-Null }
  Write-Host "Window picture: $(Test-Path "$shots\pc-window.png")"
}

# The install line a second time (as when he runs it again): same folder, still syncing, nothing lost.
& powershell -NoProfile -ExecutionPolicy Bypass -Command $install
if ($LASTEXITCODE -ne 0) { Fail "the install line stopped the second time" }
if (-not (Within 30 { Test-Path (Join-Path $support "ready.txt") })) { Fail "STKRS didn't start again after the second run" }
$ids = (Ask "scraps").scraps.id
foreach ($id in @("20261215-150000-aaaa", "20261215-150100-bbbb", "20261215-150200-cccc")) { if ($ids -notcontains $id) { Fail "note $id was missing after the second run" } }
if ((Get-ChildItem (Split-Path $env:USERPROFILE\Documents\STKRS) -Filter "STKRS (before sync)*" -ErrorAction SilentlyContinue).Count) { Fail "the second run moved the notes folder aside" }
Write-Host "`nAll PC checks passed" -ForegroundColor Green
