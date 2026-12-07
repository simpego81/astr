# Come run-dump.ps1 ma SENZA --virtual-time-budget (tempo reale) per osservare rAF.
param([string]$Url, [int]$Wait = 8)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "r" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
$out = "$ud.dom.html"
Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--disable-lcd-text","--user-data-dir=$ud","--window-size=1280,900","--allow-file-access-from-files","--dump-dom",$Url -RedirectStandardOutput $out -WindowStyle Hidden
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $out) { (Get-Content $out -Raw) } else { "no dump" }