---
type: error
instance: astr
cycle: 008
date: 2026-11-29
status: open (discovered at Step 6; no source code modified in this session)
---

# Ciclo 008 — prove avversarie: anti-collasso aggirabile e instabilità con massa piccola

occurred_at: 2026-11-29 (Step 6; ora locale non registrata)
what was attempted: impostare `kRep=0, kAtt=60` in tutte le fasi e validare la configurazione;
  20 s di simulazione con N=500, seed 1
what was observed: `validate` risponde `ok=true`; `overlap=0.536` (54% delle particelle con un
  vicino < 0.3·r0), `minNN=6.9e-3`, ma `rgRatio=0.851`: il controllo di collasso globale
  basato sul raggio di girazione passa mentre metà della popolazione è collassata a coppie.
cycle: 008
root cause: `lab/src/sim/params.js:104` applica `kAtt < 0.6·kRep` solo se `kRep > 0`.
resolution: pending — vincolo senza eccezione; con popolazione eterogenea, verificarlo sul caso
  peggiore delle distribuzioni; riportare `overlap` oltre a `rgRatio`.

occurred_at: 2026-11-29 (Step 6)
what was attempted: calcolo analitico di `ω·dt` per una molla fra due corpi con massa ridotta
what was observed: `bondK=3600` (massimo ammesso), `m=1` → `ω·dt=0.71`; `m=0.1` → `2.24`, oltre
  il limite di stabilità 2 dell'integratore.
cycle: 008
root cause: il limite di `bondK` in `params.js:17` presuppone massa 1; la massa individuale di
  M2 lo invalida.
resolution: pending — `validate` deve controllare `ω_max·dt` sul caso peggiore di massa e
  rigidità.

## Comando della sonda (dalla root del repository)

```powershell
node --input-type=module -e "import {loadSim} from './lab/tests/loadcore.mjs'; const PE=loadSim(); const c=PE.Params.defaults(); for (const n of ['fire','earth','air','water']) { c.phases[n].kRep=0; c.phases[n].kAtt=60; } const v=PE.Params.validate(c); const e=new PE.Engine(v.config); e.reset(1,500); for(let i=0;i<120*20;i++) e.substep(e.t); const m=e.metrics(); console.log(JSON.stringify({accepted:v.ok,rgRatio:m.rgRatio.toFixed(3),overlap:m.overlap.toFixed(3),minNN:m.minNN.toExponential(2)}));"
```
