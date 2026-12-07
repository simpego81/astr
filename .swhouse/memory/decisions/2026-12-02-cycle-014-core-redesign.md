---
type: decision
cycle: 014
date: 2026-12-02
title: "Ridisegno del nucleo (C1 del ciclo 013): EXCL_CORE=10 + kAtt x0.25 riportano le tre metriche di sim sotto soglia, soglie invariate; ripristino della semantica del rilevatore (D-014-DET)"
status: accepted-with-conditions
---

# Ciclo 014 — ridisegno del nucleo (C1 del ciclo 013)

## Problema
Con il segno della coppia corretto (ciclo 013), la rete collassa: `sim.test.mjs` con 3 test rossi
(`meanNN` 0,197 < 0,60; overlap max 95,4% > 45%; pinning 10,4% > 5%). Le soglie **non** si allentano.
C1 del ciclo 013 chiede di riportarle sotto soglia con la fisica corretta, o di dimostrare che non si può.

## Diagnosi (misurata, per ablazione — `evidence-014/diag-*`, `collapse-diag.mjs`)
- Con `kAtt = 0` la rete **resta aperta** (`meanNN 1,07–1,21`, overlap 0%).
- Con `kAtt > 0` collassa **anche senza legami** (`bondK=0, form=0`: overlap 79–93%).
- ⇒ Il collasso nasce dall'**attrazione di coppia a lungo raggio**, non dai legami.

## Soluzione adottata (modello C-A)
- `forces.js`: **`EXCL_CORE = 10`** (nucleo di esclusione `exclK = 10·kRep`, attivo in `dist`).
- `params.js`: coesione **×0,25** — Terra `kAtt 12→3`, Aria `6→1,5`, Acqua `12→3` (Fuoco 0).
- `detector.js:191`: **`rep += pc[0]*uu`** (rimosso `pc[5]·u²` dal rapporto a/r) — **D-014-DET** dell'Owner.

## Evidenza (soglie dei test **invariate**)
`scan-val-ec10-dt240-ks0.25.out.txt` — **8/8 seed** (selezione `1,7,42,3,5` + riservati `101,202,303`):

| Metrica | Soglia | Valore |
|---|---|---|
| `meanNN` | ≥ 0,60 | 0,668–0,693 |
| `overlap max` | < 45% | 10,8–17,0% |
| `pinning` | < 5% | 0,0% |

`meanSpeed` 3,36–3,79 e `bondStrainCV` 0,73–0,85 (fuori dai flag `frozen`/`rigid`). Suite: `sim 27/0`,
`planets 22/0` (con il nuovo G-M1b-07d), `params/static/m0/opt/population/detector` verdi. V2 **GREEN**
(`bceeaf72`). Baseline nuova, riproducibile (`evidence-014/hash-baseline.after-core.json`).

## Effetti collaterali dichiarati
- **V0.4 caso `constant` REGREDITO**: da <2% (ciclo 013) a **5,8–8,0%** (RED). Il residuo **scala con `dt`**
  (12,4 → 6,2 → 3,4%) ⇒ errore d'integrazione del **nucleo rigido** a `dt=1/240`. Timeline resta RED (C3).
- **Relations 12/3** (R1 Terra≥Acqua, R4 ×2); **R6 migliora** (nessun collasso). Terra/Acqua **0/3** e ordine **0/8**
  invariati (C5/C6): il nucleo toglie il collasso, non crea ordine.
- **Freeze V2.5**: gli `sourceHashes` di `detector.js`/`forces.js` sono stali; CONFIG invariato e calcolo degli
  indicatori riportato alla forma congelata; V2 rieseguito GREEN.

## Decisioni dell'Owner (2026-12-01/02)
- **D-014-DET**: ripristinare la semantica del rilevatore (il nucleo non entra nel rapporto a/r).
- Il candidato applicato è **C-A**; **C-B** (`EXCL_CORE=6, kAtt×0,1`) resta valido come alternativa.

## Collegamenti
- `decisions/2026-12-01-cycle-013-pair-sign-fix.md` — **C1 ora risolta**.
- `errors/2026-12-02-cycle-014-detector-core-ratio-and-v04-constant.md`.
- `patterns/2026-12-02-cycle-014-ablation-before-core.md`.
- `knowledge/particle-elements-forces.md` — aggiornato con le misure del ciclo 014.
- NRC `A-023` (baseline nuova; expected-red `sim` decaduto), `A-018`, `A-019`.
