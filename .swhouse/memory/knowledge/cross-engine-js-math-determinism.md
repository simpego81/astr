---
type: knowledge
id: K-2501
cycle: 025
date: 2026-12-07
title: "Determinismo fra motori JavaScript: ECMAScript fissa + - * / e sqrt, non exp/cbrt/trig; il caos amplifica l'ultimo bit"
---

# Il fatto
ECMA-262 fissa ESATTAMENTE `+ - * / %`, `Math.sqrt`, le funzioni di arrotondamento, `min/max/abs/imul`, e i bit operativi.
Lascia ALL'IMPLEMENTAZIONE 22 funzioni (`exp`, `cbrt`, `log`, `pow`, `**`, `sin`, `cos`, `atan2`, `hypot`, ...): due motori
conformi possono restituire bit diversi, e motori della STESSA famiglia anche (V8 e' passato a LLVM libm dalla v15.0, maggio 2026).

# Perche' conta qui (Lab3D)
Il motore fisico e' un sistema caotico (orizzonte ~14 s): una differenza di 1 ulp nell'ultimo bit non resta 1 ulp.
Il motore usa SOLO due funzioni approssimate: `Math.exp(-gamma*dt)` (engine.js:247, UNA chiamata per passo, argomento costante
per corsa) e `Math.cbrt(n/200)` (lato scatola; fitness.js:44). Tutto il resto e' aritmetica esatta.

# Le misure (2026-12-07, Node 26.14 / V8 14.6 contro Edge 158 headless, Windows x64)
- `Math.exp(-g/240)`, 20.000 valori di g: **347 differenze (1,7%)**. `Math.cbrt(n/200)`, n=1..6000: **497 differenze (8,3%)**.
- Effetto su un job reale: con C15B 4/4 job byte-identici; con gamma=3,7663053651340306 (dove exp differisce) punteggio, cicli e
  sequenza di fasi identici, ma `meanSpeed` differisce di 4e-15 (t=20 s) e 4e-10 (t=40 s).
- **Soluzione `exact-v1`:** exp = Horner grado 12, cbrt = Newton a passi fissi, solo operazioni esatte -> 0/20000 e 0/6000
  differenze Node-Edge, 6/6 job byte-identici; costo +5,8 ns su ~65.000 ns/passo (0,04%). Scosta Math nativo di <=1 ulp (104/20000
  e 1762/6000 casi): richiede nuovo `ENGINE_VERSION` e accordo dell'Owner (classe O, D-023-EXACT).

# Come riusarlo
- Per un risultato distribuito "verificabile per hash" servono SOLO operazioni fissate da ECMAScript (o un profilo matematico
  esplicito, dichiarato e hashato nel manifest).
- Se il motore usa la matematica nativa, il confronto tra macchine e' per "decisione" (cicli, sequenza, punteggio entro eps),
  mai per byte; e va MISURATO, non assunto.
- Limite: la misura copre solo V8 (Node+Edge). Firefox (SpiderMonkey) e WebKit (JavaScriptCore) restano da misurare (Fase 0, ciclo 026).

# Aggiornamento (ciclo 027) - misurati anche SpiderMonkey e JavaScriptCore
Con Playwright (Node 26/V8 14.6, Firefox 159/SpiderMonkey, WebKit 27.2/JavaScriptCore), evidenza in `cycles/evidence-027/`:
- **JavaScriptCore (Safari e ogni browser su iOS) differisce davvero**: `Math.exp` 291/20000, `Math.cbrt` 1821/6000 vs Node.
- **SpiderMonkey (Firefox 159) coincide** con V8 su questi input (0/20000 e 0/6000): caso, non garanzia (dipende dalla versione).
- **`exact-v1` e' bit-identico su TUTTI E TRE i motori**: 0/20000 e 0/6000 in ogni confronto. Resta da misurare il costo
  end-to-end sull'intera corsa e da ottenere il consenso dell'Owner (scosta Math nativo di <=1 ulp -> nuovo `ENGINE_VERSION`).
- Metodo: il primo confronto dava "tutto diverso" per un errore di parsing (righe con due valori); corretto. Vale il principio
  di E-2501: *verificare il canale di misura prima di credere al numero*.
