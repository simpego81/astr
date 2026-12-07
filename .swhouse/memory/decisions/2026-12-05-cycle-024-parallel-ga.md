---
type: decision
id: D-024-POOL
cycle: 024
date: 2026-12-05
title: "Lab3D GA parallelo: pool di Worker per (individuo, seed), riordino per indice, risultato identico byte per byte"
status: deferred (PENDING_HUMAN NRC-H-013); decisions stand
---

# Contesto
D-022-SCALE tappa 2. La validazione (top-2, 2 seed, 2-5 s) pesa quanto lo screening intero e sul singolo individuo e' il cammino critico (modello LPT: 2,5-2,9x al massimo). Vincolo: `exportRun` identico byte per byte.

# Decisione
- Unita' di lavoro = (genoma, cfg, seed) = chiave di cache. `src/ga/pool.js` (puro): `create(endpoints)`, `serve(endpoint)`, risultati riconciliati PER INDICE di job, mai per ordine di arrivo. `fitness.combine` estratta da `evaluate`.
- `evolve.stepAsync`: stesse tre fasi (screen/validate/breed) del seriale; `precompute` calcola altrove i job e li deposita in `run.pre` (mai esportato); `evalCached` li consuma nel punto in cui il seriale li avrebbe calcolati. Ogni decisione resta seriale.
- Il pool e' TRASPORTO, non parte della corsa: mai in `exportRun`/`config`.
- Pagina: i compute worker nascono dallo stesso bundle (nessun Worker annidato), la pagina passa le porte al GA worker. K = core-2, cap 8; `#workers=N` override (cap 32), `#workers=0/1` seriale. Node: `tools/pool.mjs` + `run-ga.mjs --workers`.
- Degradazione: pool assente/morto/chiuso/vuoto -> seriale identico, senza hang.

# Evidenza
pool 40/0; JSON seriale vs parallelo SHA256 identico; 42 s -> 16 s (2,6x, K=8, pop 16, 4 gen). Difetti trovati: F1 (hang su pool vuoto), F2 (nota disonesta transitoria), E-2401 (build rotto).

# Condizioni
C-2401 tempi solo Node/V8. C-2402 identita' provata solo su V8 (Math.exp, Math.cbrt non fissati da ECMAScript). AC-2409 PENDING_HUMAN (NRC-H-013).
