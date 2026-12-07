# Misura CPU di una pagina in Edge headless (metodo del ciclo 002, Step 3).
# Uso: .\measure-cpu.ps1 -Url file:///C:/.../pagina.html [-Warmup 8] [-Window 30]
# CPU = somma di TotalProcessorTime di TUTTI i processi msedge legati al --user-data-dir,
# differenza su una finestra dopo il warm-up, divisa per il tempo reale -> "% di un core".
# Limiti: include i processi del browser; --disable-gpu = rendering software; rumore tra
# run osservato 134-159% sul baseline (trattare differenze < 25 punti come rumore).
param([string]$Url, [int]$Warmup = 8, [int]$Window = 30)
$edge = "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
$tag  = "m" + [guid]::NewGuid().ToString("N").Substring(0,8)
$ud   = Join-Path $env:TEMP "opencode\$tag"
Start-Process $edge -ArgumentList "--headless=new","--disable-gpu","--user-data-dir=$ud","--window-size=1280,720","--enable-logging=stderr","--enable-precise-memory-info","--js-flags=--expose-gc",$Url -RedirectStandardError "$ud.err.txt" -WindowStyle Hidden
Start-Sleep $Warmup
function Cpu { (Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$tag*" } | ForEach-Object { (Get-Process -Id $_.ProcessId -ErrorAction SilentlyContinue).TotalProcessorTime.TotalSeconds } | Measure-Object -Sum).Sum }
$c0 = Cpu; $w0 = Get-Date; Start-Sleep $Window; $c1 = Cpu; $w1 = Get-Date
Get-CimInstance Win32_Process -Filter "Name='msedge.exe'" | Where-Object { $_.CommandLine -like "*$tag*" } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
"{0:N0}% of one core over {1:N1}s (log: $ud.err.txt)" -f (($c1-$c0)/($w1-$w0).TotalSeconds*100), ($w1-$w0).TotalSeconds
