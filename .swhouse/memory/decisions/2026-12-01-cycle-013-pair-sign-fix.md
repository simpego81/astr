---
type: decision
cycle: 013
date: 2026-12-01
title: "Correzione del segno della forza di coppia (D-012-SIGN, opzione A); collasso accettato come rosso atteso (D-013-RECAL = B); sessioni umane sospese (D-013-HSUSP)"
status: accepted-with-conditions
---

# Ciclo 013 — segno della coppia

## Decisioni dell'Owner (2026-12-01)
- **Correggere il segno** (D-012-SIGN → A).
- **D-013-RECAL = B**: tenere la fisica corretta; i 3 test `sim` (meanNN, overlap, pinning) sono **rossi attesi**, soglie invariate; il ridisegno del nucleo e un ciclo successivo.
- **D-013-HSUSP**: sessioni umane (H-001...H-011, ratifica D-111a-g e V0.4) **sospese**, perche non propedeutiche al GA (G-D9).

## Consegnato (verificato sul motore reale)
`engine.js`: repulsione per f>0. `forces.js`: buca di attrazione negativa, F = -dU/dr (errore <= 3e-11). Deriva energia di una coppia isolata 153% -> 0,03%. Test 07/07b/07c in `planets.test.mjs`, non tautologici (falliscono sul backup pre-correzione).

## Effetti misurati
- V2 resta GREEN (100%); V0.4 caso constant < 2% per la prima volta; convergenza 11,6 -> 5,7 -> 2,8% (scala con dt); timeline resta RED (9,5-12,3%).
- La rete collassa: overlap 0,94; `sim` 24/3; `relations` 11/4; Terra 0/3, Acqua 0/3, ordine 0/8; Aria con flusso 2/3.
- Baseline hash nuova (`evidence-013/hash-baseline.after-sign-fix.json`).

## Non risolto
Causa del collasso (nucleo morbido vs kAtt, 1 seed); ledger planetario (~14% a kM=kT=0); V0.4 timeline.

## Collegamenti
errors/2026-11-30-cycle-012-pair-force-sign-inverted.md (ora FIXED); decisions/2026-12-01-cycle-012-*; knowledge/particle-elements-forces.md (STALE).