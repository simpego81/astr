---
occurred_at: 2026-12-07 (sessione di valutazione requisiti req_integrazione_sito.md, prima del ciclo 025)
cycle: 025 (preparazione)
---
# E-2501 - Misure di probe sbagliate prima di quelle giuste (3 incidenti, tutti risolti)
1. **what was attempted:** leggere astropeg.page.gd con webfetch. **observed:** risposta vuota. **reading:** coerente col controllo JavaScript di InfinityFree (aes.js + cookie __test) ma NON prova: nessuna evidenza diretta. Non usato come fatto.
2. **attempted:** confrontare Math.exp/cbrt Node vs Edge catturando `--dump-dom` da PowerShell. **observed:** 1 riga vuota, "20000/20000 differenze" (falso). **root cause:** PowerShell non cattura lo stdout di msedge headless; verify-page.mjs usa execFileSync. **resolution:** probe rifatta con execFileSync + `--virtual-time-budget`. **lesson:** un risultato "tutto diverso" e' un sintomo di strumento rotto prima di essere un fatto; verificare il canale di misura (righe attese = righe ottenute).
3. **attempted:** confronto byte dei job. **observed:** "DIFFERENT" con punteggi uguali. **root cause:** `\r` residuo nel textContent del DOM (ultimo carattere). **resolution:** `.trim()` per riga. **lesson:** stampare il primo indice di divergenza prima di concludere.

# K-2501 - Identita' tra motori JS: MISURATA, NON garantita (fatto che cambia il progetto distribuito)
- ECMA-262 fissa esattamente + - * / e Math.sqrt; lascia ALL'IMPLEMENTAZIONE Math.exp, Math.cbrt, sin, cos, pow, `**` ecc. (22 funzioni).
- Il motore Lab3D usa SOLO due funzioni approssimate: `Math.exp(-gamma*dt)` (engine.js:247, per passo) e `Math.cbrt(n/200)` (lato scatola; fitness.js:44, app.js:23/467). Tutto il resto e' aritmetica esatta, sqrt, floor/min/max, Math.imul.
- **Misura (Node 26.14 / V8 14.6.202 contro Edge 158 headless, Windows x64, stessa macchina):** Math.exp(-g/240) su 20000 g in [0,10): **347 differenze (1,7%)**; Math.cbrt(n/200), n=1..6000: **497 differenze (8,3%)**.
- **Effetto sulla fitness:** 4 job (C15B, gamma 0,5): tutti byte-identici. Con gamma=3,7663053651340306 (un valore per cui exp differisce di 1 ulp): punteggio, cicli e sequenza di fasi identici a 9 cifre, MA meanSpeed differisce di 4e-15 a t=20 s e di 4e-10 a t=40 s (crescita compatibile con l'orizzonte caotico di ~14 s del ciclo 022). I byte NON sono identici.
- **Conclusione:** "exportRun identico byte per byte" (ciclo 024) vale per UN motore. Con client in browser diversi i risultati sono MISURE della stessa funzione con rumore a livello di ulp amplificato, non copie bit-identiche. Il rumore osservato non ha cambiato punteggio/cicli, ma e' provato su 3 job, non su una popolazione: da quantificare (ciclo 025, fase 0).
- **Fix candidato (non attuato):** sostituire le due chiamate con implementazioni che usano solo operazioni esatte (port di fdlibm per exp; cbrt via Newton+sqrt o port) -> bit-identico su ogni motore; cambia l'ultimo ulp rispetto a V8, quindi e' un intervento di classe O per D-023-EXACT (ENGINE_VERSION nuovo, oracolo da sostituire, accordo dell'Owner).
- Fonti consultate: ECMA-262 (Math), mdedys/omaha determinism-across-browsers (probe 4 motori, 22 funzioni diverse su 1-4 ulp), blog.stdlib.io "Whose maths is it?" (V8 passa a LLVM libm da v15.0, maggio 2026: motori della stessa famiglia gia' discordano).
