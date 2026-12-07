# Esegue una pagina in Edge headless e stampa le righe console.log che iniziano con il tag (metodo Step 3 bis).
# Uso: .\step3bis-run-edge.ps1 -Url file:///C:/.../p.html -Tag RESULT [-W 1280] [-H 720] [-Wait 6]
param([string]$Url, [string]$Tag = 'RESULT', [int]$W = 1280, [int]$H = 720, [int]$Wait = 6)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$id = "r" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud = Join-Path $env:TEMP "opencode\$id"
$err = "$ud.err.txt"
$p = Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--disable-lcd-text","--user-data-dir=$ud","--window-size=$W,$H","--allow-file-access-from-files","--enable-logging=stderr","--v=0",$Url -RedirectStandardError $err -WindowStyle Hidden -PassThru
Start-Sleep $Wait
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$id*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
Start-Sleep 1
if (Test-Path $err) { Select-String -Path $err -Pattern $Tag | ForEach-Object { $_.Line -replace '^.*CONSOLE[^"]*"', '' -replace '", source:.*$', '' } } else { "no log" }
