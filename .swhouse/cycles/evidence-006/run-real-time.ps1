# Runs a page in headless Edge in REAL time (no virtual-time-budget) and returns --dump-dom after -Wait seconds.
# Usage: .\run-real-time.ps1 -Url "file:///.../x.html#n=1000" [-Wait 20] [-Gpu]
param([string]$Url, [int]$Wait = 20, [switch]$Gpu)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "r" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
$out = "$ud.dom.html"
$ea = @("--headless=new","--user-data-dir=$ud","--window-size=1280,800","--allow-file-access-from-files","--timeout=$(($Wait)*1000)","--dump-dom",$Url)
if (-not $Gpu) { $ea = @("--disable-gpu") + $ea }
$p = Start-Process $edge -ArgumentList $ea -RedirectStandardOutput $out -WindowStyle Hidden -PassThru
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $out) { (Get-Content $out -Raw) } else { "no dump" }

