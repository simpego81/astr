# Like run-dump.ps1 but WITHOUT --allow-file-access-from-files (= what a double-click on file:// really gets). Optional -Flag adds it.
param([string]$Url, [int]$Wait = 6, [switch]$AllowFileAccess)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "p" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
$out = "$ud.dom.html"
$a = @("--headless=new","--disable-gpu","--user-data-dir=$ud","--window-size=1280,900","--virtual-time-budget=8000","--dump-dom")
if ($AllowFileAccess) { $a += "--allow-file-access-from-files" }
$a += $Url
$p = Start-Process $edge -ArgumentList $a -RedirectStandardOutput $out -WindowStyle Hidden -PassThru
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $out) { (Get-Content $out -Raw) } else { "no dump" }
