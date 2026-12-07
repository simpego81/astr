# Esegue una pagina in Edge headless e restituisce --dump-dom (per gli harness).
# Uso: .\run-dump.ps1 -Url file:///.../x.html [-Wait 4]
param([string]$Url, [int]$Wait = 4)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "d" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
$out = "$ud.dom.html"
$p = Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--disable-lcd-text","--user-data-dir=$ud","--window-size=1280,900","--allow-file-access-from-files","--virtual-time-budget=8000","--dump-dom",$Url -RedirectStandardOutput $out -WindowStyle Hidden -PassThru
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $out) { (Get-Content $out -Raw) } else { "no dump" }