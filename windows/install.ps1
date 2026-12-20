# STKRS for Windows: the one-time install. Paste this line into PowerShell and press Enter:
#   irm https://raw.githubusercontent.com/screenersbear/stkrs/main/windows/install.ps1 | iex
# It installs the free tools STKRS uses (git, Node, GitHub's gh) with winget if they aren't here, asks you to sign in
# to GitHub once if gh isn't signed in yet, makes Documents\STKRS a private copy of your notes (the same ones as the
# Mac and the phone, through your private notes repo), adds STKRS to the Start menu, the desktop and the login items,
# and opens it. After this, STKRS keeps itself up to date and keeps syncing: nothing to run again.
# Nothing is uploaded anywhere but your own private notes repo, and nothing is paid for.
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Repo = if ($env:STKRS_REPO) { $env:STKRS_REPO } else { "screenersbear/stkrs" }
$Ref = if ($env:STKRS_REF) { $env:STKRS_REF } else { "main" }
$NotesUrl = if ($env:STKRS_NOTES_URL) { $env:STKRS_NOTES_URL } else { "https://github.com/screenersbear/rounds-data.git" }
$Support = if ($env:STKRS_HOME) { $env:STKRS_HOME } else { Join-Path $env:LOCALAPPDATA "stkrs" }
$App = Join-Path $Support "app"
$Notes = Join-Path $HOME "Documents\STKRS"
$OnGitHub = $NotesUrl -like "https://github.com/*"
$step = 0; $total = 6
function Next($words) { $script:step++; Write-Host "`n[$script:step of $total] $words" -ForegroundColor Green }

function Refresh-Path {
  $machine = [Environment]::GetEnvironmentVariable("Path", "Machine")
  $user = [Environment]::GetEnvironmentVariable("Path", "User")
  $links = Join-Path $env:LOCALAPPDATA "Microsoft\WinGet\Links"
  $env:Path = "$links;$user;$machine;$env:Path"
}

function Need($name, $command, $package) {
  if (Get-Command $command -ErrorAction SilentlyContinue) { Write-Host "$name is here"; return }
  if (-not (Get-Command winget -ErrorAction SilentlyContinue)) {
    throw "winget (Windows' own installer) isn't here. Install 'App Installer' from the Microsoft Store, then run this line again."
  }
  Write-Host "Installing $name"
  winget install --id $package --exact --source winget --silent
  $code = $LASTEXITCODE
  Refresh-Path
  if (-not (Get-Command $command -ErrorAction SilentlyContinue)) {
    throw "$name didn't install, or Windows can't find it yet (winget said $code). Close PowerShell, open a new one and run this line again; if it stops here twice, tell Claude."
  }
  Write-Host "$name installed"
}

# git writes its progress where PowerShell 5.1 can mistake it for an error, so git runs with errors allowed and
# its exit code is checked instead.
function Git-Run {
  $saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  try { & git @args 2>&1 | ForEach-Object { "$_" } | Write-Host } finally { $ErrorActionPreference = $saved }
  return $LASTEXITCODE
}

Next "Checking git, Node and GitHub's gh"
Refresh-Path
Need "git" "git" "Git.Git"
Need "Node" "node" "OpenJS.NodeJS.LTS"
$major = [int]((& node -p "process.versions.node.split('.')[0]").Trim())
if ($major -lt 22) {
  winget upgrade --id OpenJS.NodeJS.LTS --exact --source winget --silent
  Refresh-Path
  $major = [int]((& node -p "process.versions.node.split('.')[0]").Trim())
  if ($major -lt 22) { throw "STKRS needs Node 22 or newer, and this PC has Node $major. Close PowerShell, open a new one and run this line again." }
}
if ($OnGitHub) { Need "GitHub's gh" "gh" "GitHub.cli" }

# Stop a STKRS that is already running, so its files can be updated.
Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -like "*stkrs*bin*stkrs-*" } |
  ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }

Next "Signing in to GitHub (once, so this PC can reach your private notes repo)"
$Helper = $null
if ($OnGitHub) {
  $saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  & gh auth status --hostname github.com *> $null
  $signedIn = $LASTEXITCODE -eq 0
  $ErrorActionPreference = $saved
  if (-not $signedIn) {
    Write-Host "A code shows below and your browser opens on GitHub. Type the code there and press Authorize, then come back here."
    Write-Host "If it asks whether to authenticate Git with your GitHub credentials, either answer is fine."
    & gh auth login --hostname github.com --git-protocol https --web
    if ($LASTEXITCODE -ne 0) { throw "GitHub sign-in didn't finish. Run this line again when you're ready to sign in." }
  } else { Write-Host "Already signed in" }
  # git signs in through gh for the notes folder only: nothing else on this PC changes how it signs in.
  $gh = (Get-Command gh).Source -replace "\\", "/"
  $Helper = "!'$gh' auth git-credential"
  $NotesRepo = ($NotesUrl -replace "^https://github.com/", "") -replace "\.git$", ""
  $saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  $private = (& gh api "repos/$NotesRepo" --jq ".private" 2>$null)
  $ErrorActionPreference = $saved
  if ("$private".Trim() -ne "true") { throw "This GitHub sign-in can't see your private notes repo $NotesRepo. Sign in with your own account (gh auth login), then run this line again." }
} else { Write-Host "Not needed: the notes repo isn't on GitHub ($NotesUrl)" }

Next "Fetching STKRS (into $App)"
New-Item -ItemType Directory -Force -Path $Support | Out-Null
if (Test-Path (Join-Path $App ".git")) {
  if ((Git-Run -C $App fetch -q --depth 1 origin $Ref) -ne 0) { throw "Couldn't reach GitHub to update STKRS. Check the internet and run this line again." }
  if ((Git-Run -C $App reset -q --hard FETCH_HEAD) -ne 0) { throw "STKRS couldn't update itself. Run this line again; if it stops here twice, tell Claude." }
} else {
  if (Test-Path $App) { Remove-Item -Recurse -Force $App }
  if ((Git-Run clone -q --depth 1 --branch $Ref "https://github.com/$Repo.git" $App) -ne 0) { throw "Couldn't fetch STKRS from GitHub. Check the internet and run this line again." }
}
Set-Content -Path (Join-Path $Support "follow.txt") -Value $Ref -Encoding ascii

Next "Your notes folder ($Notes)"
# The notes folder's own git settings: notes stay plain LF text (the same bytes as on the Mac), and git signs in
# through gh alone here (the empty helper line first sets aside any other sign-in, so no window ever pops up for it).
function Set-NotesGit {
  Git-Run -C $Notes config core.autocrlf false | Out-Null
  if ($Helper) {
    $saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
    & git -C $Notes config --remove-section credential *> $null   # none there yet on a first install
    $ErrorActionPreference = $saved
    Add-Content -Path (Join-Path $Notes ".git\config") -Value "[credential]`n`thelper =`n`thelper = $Helper" -Encoding ascii
  }
}
function Same-Repo($a, $b) { return ("$a".Trim() -replace "\.git$", "").ToLower() -eq ("$b".Trim() -replace "\.git$", "").ToLower() }
$was = ""
if (Test-Path (Join-Path $Notes ".git")) {
  $saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
  $was = "$(& git -C $Notes remote get-url origin 2>$null)".Trim()
  $ErrorActionPreference = $saved
}
if ($was -and (Same-Repo $was $NotesUrl)) {
  Set-NotesGit
  Write-Host "Already a private copy of your notes repo"
} else {
  $before = $null
  if (Test-Path $Notes) {
    $before = "$Notes (before sync) $(Get-Date -Format yyyyMMdd-HHmmss)"
    Move-Item $Notes $before
    Write-Host "Kept the folder that was there as: $before"
  }
  $clone = @("-c", "core.autocrlf=false")
  if ($Helper) { $clone += @("-c", "credential.helper=", "-c", "credential.helper=$Helper") }
  if ((Git-Run @clone clone -q '--filter=blob:none' --no-checkout $NotesUrl $Notes) -ne 0) { throw "Couldn't copy your notes from $NotesUrl. Check the internet and run this line again." }
  Set-NotesGit
  if ((Git-Run -C $Notes sparse-checkout set --no-cone "/stkrs/") -ne 0) { throw "Couldn't set up the notes folder. Run this line again; if it stops here twice, tell Claude." }
  if ((Git-Run -C $Notes checkout -q main) -ne 0) { throw "Couldn't set up the notes folder. Run this line again; if it stops here twice, tell Claude." }
  foreach ($old in @("stkrs\scraps", "scraps")) {
    if (-not $before -or -not (Test-Path (Join-Path $before $old))) { continue }
    New-Item -ItemType Directory -Force -Path (Join-Path $Notes "stkrs\scraps") | Out-Null
    Get-ChildItem (Join-Path $before $old) -Filter *.md | ForEach-Object {
      $to = Join-Path $Notes "stkrs\scraps\$($_.Name)"
      if (-not (Test-Path $to)) { Copy-Item $_.FullName $to }
    }
    Write-Host "Copied the notes that were there across (they go up on the next sync)"
  }
  Write-Host "Documents\STKRS is now a private copy of your notes"
}
New-Item -ItemType Directory -Force -Path (Join-Path $Notes "stkrs\scraps") | Out-Null
$count = (Get-ChildItem (Join-Path $Notes "stkrs\scraps") -Filter *.md -ErrorAction SilentlyContinue).Count
Write-Host "$count notes here"

Next "Adding STKRS to the Start menu, the desktop and the login items"
$Start = Join-Path $App "windows\start.ps1"
$Icon = Join-Path $App "windows\stkrs.ico"
$PowerShell = Join-Path $env:SystemRoot "System32\WindowsPowerShell\v1.0\powershell.exe"
$Shell = New-Object -ComObject WScript.Shell
function Make-Link($path, $more, $words) {
  $link = $Shell.CreateShortcut($path)
  $link.TargetPath = $PowerShell
  $link.Arguments = "-NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File `"$Start`"$more"
  $link.WorkingDirectory = $App
  $link.WindowStyle = 7
  if (Test-Path $Icon) { $link.IconLocation = "$Icon,0" }
  $link.Description = $words
  $link.Save()
}
foreach ($folder in @([Environment]::GetFolderPath("Programs"), [Environment]::GetFolderPath("Desktop"))) {
  Make-Link (Join-Path $folder "STKRS.lnk") "" "Loose thoughts that grow into finished work"
}
# STKRS's own name and icon on the taskbar, not Edge's (windows/taskbar.ps1; start.ps1 marks the window itself).
try {
  . (Join-Path $App "windows\taskbar.ps1")
  foreach ($folder in @([Environment]::GetFolderPath("Programs"), [Environment]::GetFolderPath("Desktop"))) {
    Set-StkrsShortcutId (Join-Path $folder "STKRS.lnk")
  }
} catch { Write-Host "STKRS works, but the taskbar may show it as Edge ($_)" }
# At login STKRS starts with no window, so it keeps syncing while the PC is on (as the Mac's menu bar app does).
Make-Link (Join-Path ([Environment]::GetFolderPath("Startup")) "STKRS.lnk") " -Background" "Keeps STKRS syncing"

Next "Starting STKRS"
$saved = $ErrorActionPreference; $ErrorActionPreference = "Continue"
& $PowerShell -NoProfile -ExecutionPolicy Bypass -File $Start -Background
$running = $LASTEXITCODE -eq 0
$ErrorActionPreference = $saved
if ($running -and $env:STKRS_NO_OPEN -ne "1") { & $PowerShell -NoProfile -ExecutionPolicy Bypass -File $Start }
if ($running) {
  Write-Host "`nSTKRS is installed and running. It's in the Start menu and on the desktop, starts at login, keeps syncing with your Mac and phone, and keeps itself up to date." -ForegroundColor Green
} else {
  Write-Host "`nSTKRS is installed but didn't start. What it said is in $Support\engine.log. Run this line again; if it says the same twice, tell Claude." -ForegroundColor Yellow
}
