---
type: pattern
instance: astr
cycle: 010
date: 2026-11-30
status: active
---

# Pattern — Fitness gerarchica con soglie minime obbligatorie per fase

## Problema

Una fitness globale a somma pesata può nascondere una fase completamente fallita dietro una buona
media: un candidato eccellente in Fuoco e Terra ma incapace di Aria può risultare "migliore" di uno
equilibrato. È esattamente la raccomandazione architetturale della specifica dell'Owner (§4 +
raccomandazione).

## Pattern

1. Calcolare **prima** un punteggio per ciascuna fase, da **più** criteri (anti-opportunismo §7):
   nessuna fase è valutata da una sola metrica.
2. Applicare un **gate**: se una fase è sotto la soglia minima (qui 0.5), la fitness riceve una
   penalità **fissa e decisiva** — non proporzionale, non aggirabile da un'altra fase.
3. Solo dopo valutare transizioni e ciclo completo; estrarre la robustezza `R` dalla **dispersione
   tra seed** (non dal singolo run).
4. Le costanti sono di **calibrazione dell'ottimizzatore**, mai gate di progetto: abbassarle non
   rende verde un target approvato.

## Applicazione

`lab/tools/fitness.mjs`: `scoreFire/scoreEarth/scoreAir/scoreWater` con criteri multipli; `scoreAir`
e `scoreWater` includono contro-esempi espliciti (Aria "veloce ma incoerente"; Acqua "congelata o a
griglia rigida") che *abbassano* il punteggio. `PHASE_FLOOR = 0.5`, penalità fissa sul pavimento
violato. Test: `lab/tests/opt.test.mjs`.

## Limite

I sotto-punteggi sono **proxy** da indicatori, non giudizio visivo. Vanno sempre accompagnati dalla
valutazione (multimodale + umana) sui frame (§5). Un punteggio alto non è "fatto" (§2, §7).