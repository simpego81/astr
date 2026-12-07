---
type: decision
cycle: 011
date: 2026-11-30
title: "M1 rilevatore emergente congelato + M2 popolazione eterogenea (con negativo strutturale sull'assortatività)"
status: accepted-with-conditions
---

# Ciclo 011 — M1 + M2

## Consegnato

- **M1 — rilevatore puro delle fasi** (`lab/src/sim/detector.js`): campione 0,25 s,
  finestra 1 s, indicatori z (incl. `nbT` trend densità locale e `stressT`), firme
  saturanti ≥3 indicatori/fase, softmax μ, isteresi (0,55/1 s in, 0,40 out, gap 0,15),
  mappa locale celle ~4·r0. **V2 completo verde** (fixture 0,73–0,94; Regista 3 seed
  100%/fase, Fuoco↔Aria 0%; negativi 60 s zero transizioni; ±10% rumore 100% invarianza
  a N=500/1000) e **congelato**: `detectorConfigHash bceeaf72`, record
  `evidence-011/freeze-2026-11-30-DC13FD60BA28.json` (config + hash sorgenti + keyframe
  di validazione + regola: modifiche al rilevatore invalidano V3–V6; ritarare la dinamica
  no, ma V2 va rieseguito come evidenza).
- **M2 — popolazione eterogenea** (`population.js` + estensioni): distribuzioni con seed
  (normale troncata per clamping, uniforme, bimodale, lognormale), correlazioni a coppie
  (attM-bondPM +0,4; repM-breakTM −0,4), legge di coppia a fonte unica `pairCoeffs`
  (Q media, K media geometrica via √ precomputati, rc·min(rhoM), clamp K≤0,6Q contato),
  massa nell'integratore e nel registro, pannello UI validato, modalità legacy
  bit-identica. Suite: population 25/0, sim 27/0, params 22/0, m0 23/0, opt 23/0,
  detector 19/0, static 4/0; A-017 browser verde; 0,69 ms/substep a N=500.

## Negativo strutturale (Esperimento A, AC-1108 REFUTATO)

Le coppie legate **non** assortano sull'attrazione (0,89–1,00; bimodale anti-assortativo
0,89; canale bondPM ~1,04 decadente). Meccanismi: clamp K≤0,6Q comprime la selettività;
la regola velocità relativa < 2 anti-seleziona i pozzi profondi; il cap di grado (6) +
eleggibilità geometrica domina in secondi. Il pathway "attrazione selettiva → coppie
affini → gruppi" (integrazione §4.1/§5.3) va ridisegnato in M3/M4. Dato secondario: il
bimodale si separa in due comunità 50/50 via spaziature d'equilibrio.

## Deviazioni ratificate-pendenti (D-111a…g, condizione C1)

a) rhoM scala solo rc_ij, non r0_ij (scalare entrambi → sub-collasso: riprodotto).
b) V1.5 solo su proprietà con base di fase non nulla (F1).
c) `ar` = rapporto di forza istantaneo, non di lavoro (F5).
d) Acqua 8 s nel piano di validazione (ricostruzione rete dall'Aria: keN 23→1 in ~2 s).
e) Finestre utili V2.2 da local ≥ 3 s (latenza isteresi dichiarata).
f) **Regista di validazione svincolato dai default di pagina** (Terra-E3/Aria-J in
   `detect.mjs`; default di pagina ripristinati storici) — causa: gap rattle del motore.
g) Soglia cosmetica overlap 30%→45% (misurato 35,8/40,4/38,6% su seed 1/7/42, gel
   compresso tardivo in Acqua; guardie severe intatte).

## Collegamenti

- Evidenza: `.swhouse/cycles/evidence-011/` (V2, POP, freeze, frames).
- Errori/limiti: `memory/errors/2026-11-30-cycle-011-exclusion-core-rattle-and-unmeasured-claims.md`
- Pattern: `memory/patterns/2026-11-30-cycle-011-measure-selectivity-before-saturation.md`
- Aperti: V0.4 (escalation, ora dt-dipendente), H-010 (PENDING_HUMAN), AC-1108 (M3/M4).
