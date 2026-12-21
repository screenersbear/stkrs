# Builds STKRS's own window (windows/window.cs) into STKRS.exe, in <support>\window, with the C# compiler that comes with
# Windows. It uses Microsoft's WebView2 library (fetched once from NuGet, Microsoft's package site, and checked against
# a fixed fingerprint) to show the page. It builds again only when window.cs or the library changes.
#   build-window.ps1 -App <STKRS's code folder> -Support <STKRS's support folder>
# Prints where STKRS.exe is and exits 0, or says why it couldn't and exits 1 (start.ps1 then uses Edge's app window).
param([Parameter(Mandatory)][string]$App, [Parameter(Mandatory)][string]$Support)
$ErrorActionPreference = "Stop"
$ProgressPreference = "SilentlyContinue"
$Version = "1.0.4402.50"
$Fingerprint = "CE932A5FC2E49A050839434EEC3D31F8FF0B7CB8E2FFCC79CB541B256F4B1F2B"  # SHA-256 of that package
$Source = Join-Path $App "windows\window.cs"
$Icon = Join-Path $App "windows\stkrs.ico"
$Out = Join-Path $Support "window"
$Exe = Join-Path $Out "STKRS.exe"
$Stamp = Join-Path $Out "built.txt"

try {
  $want = "$Version $((Get-FileHash $Source -Algorithm SHA256).Hash)"
  if ((Test-Path $Exe) -and (Test-Path $Stamp) -and ((Get-Content $Stamp -Raw).Trim() -eq $want)) { Write-Output $Exe; exit 0 }

  # The library: Microsoft.Web.WebView2, the parts a .NET Framework window needs.
  $lib = Join-Path $Support "webview2-$Version"
  if (-not (Test-Path (Join-Path $lib "lib\net462\Microsoft.Web.WebView2.WinForms.dll"))) {
    $zip = Join-Path $env:TEMP "stkrs-webview2-$Version.zip"
    Invoke-WebRequest -UseBasicParsing -Uri "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$Version/microsoft.web.webview2.$Version.nupkg" -OutFile $zip
    if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $Fingerprint) { Remove-Item $zip -Force; throw "the WebView2 package from NuGet isn't the expected one" }
    if (Test-Path $lib) { Remove-Item -Recurse -Force $lib }
    Expand-Archive -Path $zip -DestinationPath $lib
    Remove-Item $zip -Force
  }

  # The C# compiler that ships with Windows (.NET Framework 4).
  $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework64\v4.0.30319\csc.exe"
  if (-not (Test-Path $csc)) { $csc = Join-Path $env:WINDIR "Microsoft.NET\Framework\v4.0.30319\csc.exe" }
  if (-not (Test-Path $csc)) { throw "Windows' C# compiler (.NET Framework 4) isn't on this PC" }

  New-Item -ItemType Directory -Force -Path $Out | Out-Null
  Get-Process STKRS -ErrorAction SilentlyContinue | Where-Object { $_.Path -eq $Exe } | Stop-Process -Force -ErrorAction SilentlyContinue
  $core = Join-Path $lib "lib\net462\Microsoft.Web.WebView2.Core.dll"
  $forms = Join-Path $lib "lib\net462\Microsoft.Web.WebView2.WinForms.dll"
  $arch = if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "arm64" } elseif ([Environment]::Is64BitOperatingSystem) { "x64" } else { "x86" }
  Copy-Item $core, $forms, (Join-Path $lib "build\native\$arch\WebView2Loader.dll") $Out -Force
  $made = & $csc /nologo /target:winexe /optimize+ "/out:$Exe" "/win32icon:$Icon" `
    /reference:System.dll /reference:System.Drawing.dll /reference:System.Windows.Forms.dll "/reference:$core" "/reference:$forms" $Source 2>&1
  if ($LASTEXITCODE -ne 0 -or -not (Test-Path $Exe)) { throw "the C# compiler said: $($made -join ' ')" }
  Set-Content -Path $Stamp -Value $want -Encoding ascii
  Write-Output $Exe
  exit 0
} catch {
  Write-Output "STKRS's own window couldn't be built: $_"
  exit 1
}
