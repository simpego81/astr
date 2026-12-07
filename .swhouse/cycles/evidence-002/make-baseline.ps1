# Crea una copia strumentata di zodiaco-flusso.html (misura frame time e heap). Richiede rete UNA volta per p5.
$t = Join-Path $env:TEMP "opencode\bl"; New-Item -ItemType Directory -Force $t | Out-Null
Invoke-WebRequest "https://cdn.jsdelivr.net/npm/p5@1.9.4/lib/p5.min.js" -OutFile "$t\p5.min.js" -UseBasicParsing
"p5.min.js bytes: " + (Get-Item "$t\p5.min.js").Length
$src = Get-Content (Join-Path $PSScriptRoot "..\..\..\zodiaco-flusso.html") -Raw -Encoding UTF8
$src = $src.Replace('https://cdn.jsdelivr.net/npm/p5@1.9.4/lib/p5.min.js', "file:///" + ($t -replace '\\','/') + "/p5.min.js")
$src = $src.Replace("function draw() {`n  const ctx = drawingContext;", "let __f=0,__a=[],__t00=performance.now();`nfunction draw() {`n  const __t0=performance.now(); const ctx = drawingContext;")
$src = $src.Replace("  drawLabels();`n}", "  drawLabels();`n  __a.push(performance.now()-__t0); __f++;`n  if(__f%300===0){ const s=__a.slice().sort((x,y)=>x-y); console.log('BL frames='+__f+' p50='+s[s.length>>1].toFixed(2)+' p95='+s[Math.floor(s.length*0.95)].toFixed(2)+' heapMB_beforeGC='+(performance.memory.usedJSHeapSize/1048576).toFixed(1)+' heapMB_afterGC='+(function(){gc();return performance.memory.usedJSHeapSize/1048576})().toFixed(2)); }`n}")
$src | Set-Content "$t\zf-bl.html" -Encoding UTF8
"scritto $t\zf-bl.html (usare measure-cpu.ps1 con --js-flags=--expose-gc)"
