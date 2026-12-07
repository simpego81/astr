# Evidenza ciclo 025 (piano GA distribuito) - misure fatte in questa sessione

Macchina: Windows x64, Node 26.14.0 (V8 14.6.202.34-node.58) contro Edge 158.0.4370.61 headless (stessa macchina). PHP 8.3.37 portatile in %TEMP% (NON installato, NON nel repo).
Come rieseguire: i `.mjs` prendono come argomenti la cartella di lavoro e la radice del repo (vedi la prima riga di ciascuno); leggono Edge da `C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe` e catturano `--dump-dom` con execFileSync (PowerShell NON cattura l'output: E-2501).

| File | Cosa misura | Risultato |
|---|---|---|
| probe.html + cmp.mjs | Math.exp(-g/240) su 20000 g, Math.cbrt(n/200) n=1..6000, Node vs Edge | exp 347/20000 (1,7%) differenze; cbrt 497/6000 (8,3%) |
| cmpjob4.mjs | 4 job runSeed (C15B), Node vs Edge, byte | 4/4 byte-identici (dopo trim di fine riga del DOM) |
| cmpjob6.mjs | stessi job con gamma=3,7663053651340306 (exp a 1 ulp) | punteggio/cicli/sequenza uguali; meanSpeed differisce di 4e-15 (t=20) e 4e-10 (t=40): byte NON identici |
| exact.js + probe2.html + cmp2.mjs | prototipo `exact-v1`: exp = Horner grado 12, cbrt = Newton 80 passi, solo + - * / | Node vs Edge: 0/20000 e 0/6000 differenze. Contro Math nativo (Node): 104/20000 e 1762/6000, max 1 ulp |
| cmp3.mjs | 6 job con Math.exp/cbrt sostituite da exact-v1 (incl. gamma problematico), Node vs Edge, byte | **6/6 byte-identici** |
| php-t.php, php-t2.php | PHP 8.3.37: round(), json_decode/encode di INF, -0, 1e25 | round(0.49999999999999994)=1 (JS 0); round(2.4999999999999996)=3 (JS 2); 1e999 -> INF e json_encode fallisce; json_encode(1e25)="1.0e+25" (JS "1e+25"); json_encode(-0.0)="-0" (JS "0") |

Limiti dichiarati: i due motori sono entrambi V8 (build diverse); Firefox/WebKit NON sono stati misurati (Playwright locale ha solo Chromium): per exact-v1 l'argomento a loro favore e' che usa solo operazioni fissate da ECMA-262 (nessun FMA permesso), ma resta da MISURARE in CI (ciclo 026). Il prototipo non e' integrato nel motore e non e' stato misurato per costo.
