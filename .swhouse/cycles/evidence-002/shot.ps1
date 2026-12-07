param([string]$Url, [string]$Out, [int]$W = 1280, [int]$H = 720, [int]$Wait = 4)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "s" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--disable-lcd-text","--user-data-dir=$ud","--window-size=$W,$H","--allow-file-access-from-files","--virtual-time-budget=6000","--screenshot=$Out",$Url -WindowStyle Hidden
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
"shot: $Out"