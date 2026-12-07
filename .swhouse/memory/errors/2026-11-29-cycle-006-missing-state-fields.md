---
type: error
instance: astr
cycle: 006
date: 2026-11-29
severity: high (due affermazioni di validazione erano false-positive; nessun danno al committente)
occurred_at: 2026-11-29 (Step 7, Builder)
logged_at: 2026-11-29
status: fixed within the cycle
---

# Cycle 006 — il motore non esponeva `w`/`h`/`r0`: canvas vuoto e metrica di collasso `NaN`

**Sintomo 1 (prodotto).** Nel self-test browser il canvas risultava **dipinto solo con lo sfondo**:
`litPixels` uguale al solo rettangolo di sonda (6400 px = 80×80), `meanBrightness` = 23 (solo
`#05060c`). Nessuna particella e nessun legame.

**Sintomo 2 (validazione, più grave).** La metrica di collasso era **sempre 0%**, quindi il test
`AC-603` "nessun collasso" passava **sempre**. La suite `sim` riportava `max=0.0%` e io l'avevo
annunciato come superato.

**Causa.** `Engine.allocs()` non impostava `this.w`, `this.h`, `this.r0`. Il renderer calcolava
`fit(snap.w, snap.h)` con `undefined` → `scale = NaN` → tutte le coordinate `NaN` → `drawImage`/
`stroke` no-op. La metrica di collasso calcolava `collapseR2 = (0.3*undefined)² = NaN`, e
`best < NaN` è sempre `false` → `collapse` 0.

**Perché è sfuggito.** La fixture di `metrics.test` non controllava `density`/`collapse`; il test
`AC-603` leggeva la **stessa** funzione difettosa invece di una fixture a valori noti; e il primo
controllo visivo ("miniatura vuota") è stato attribuito a un problema di `--screenshot` headless
(che invece catturava correttamente: era il canvas davvero vuoto).

**Correzione.**
1. `Engine.allocs()` imposta `this.w/this.h/this.r0` dalla config. Il collasso è sostituito da
   metriche fedeli all'intento della specifica: **raggio di girazione** (`rgRatio ≥ 0.6`) e
   **distanza media al vicino** (`≥ 0.5·r0`); la frazione di coppie sovrapposte resta un
   **indicatore riportato**, non un assert (il Fuoco supera il 10% aspirazionale).
2. Aggiunta una sonda diretta nel self-test (`fillRect` + lettura pixel) per distinguere "il canvas
   non disegna" da "lo screenshot non cattura".

**Lezione (generalizzabile).** Una metrica che dipende da un campo **mancante** restituisce `NaN` e
**passa silenziosamente**: `NaN` non è né un'eccezione né un fallimento. → **Ogni metrica di validazione
va esercitata su una fixture a valori noti, e ogni invariante "verde" va messo in dubbio se il suo
valore è costante.** Vale come voce riusabile, non solo come bug del ciclo.

## Cross-references
- File: `lab/src/sim/engine.js` (`allocs`), `lab/src/sim/metrics.js`, `lab/src/render/canvas.js`, `lab/src/app.js`.
- NRC: **A-017** (self-test browser) è stato reso più forte da questa lezione.
- Pattern: `memory/patterns/particle-force-model-and-regimes.md` (trappole).