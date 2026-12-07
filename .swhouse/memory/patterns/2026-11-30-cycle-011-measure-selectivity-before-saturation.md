---
type: pattern
cycle: 011
date: 2026-11-30
title: "Misurare la selettività PRIMA della saturazione; svincolare la verità di validazione dai preset spediti"
---

# P-011 — Due pattern dal ciclo 011

## 1. Measure-selectivity-before-saturation

Quando si misura un effetto selettivo (chi si lega a chi, chi si aggrega a chi) in un
sistema con **cap di grado/valenza**, la finestra utile è la *formazione*, non lo stato
stazionario: a saturazione l'elegibilità geometrica domina e cancella il segnale
(assortatività → 1,00 qualunque sia la popolazione; anti-selezione apparente possibile
per classi a pozzo profondo, vedi bimodale 0,89). Procedura: regime a formazione lenta
(bondForm ~3), campione a grado ~⅓ del cap e a regime, riporta entrambi. Se il segnale
non c'è nemmeno in formazione, la selettività **non è realizzata** dal meccanismo —
cercare i compressori (nel nostro caso: clamp K≤0,6Q e soglia cinematica di formazione).

## 2. Validation-ground-truth decoupled from shipped presets

Quando un gate di validazione richiede uno stato con una *firma dinamica* specifica (per
noi: Aria = gruppi mobili che si uniscono/separano) ma il sistema spedito non può
produrre quello stato in forma fisicamente pulita (rattle), la scelta onesta è:
- il **Regista di validazione** dichiara i propri keyframe (nelle sue cronache e nel
  freeze record), produce la firma e la validazione misura la **classificazione**;
- i **preset spediti** restano i migliori fisicamente puliti, con i difetti documentati;
- il gap (firma ≠ qualità fisica) viene **nominato e assegnato** a un milestone
  (M3/M4), non nascosto nel keyframe.

Anti-pattern correlato: ritarare i preset di produzione finché il validatore passa —
sposta il difetto nella fisica e lo rende invisibile ai gate di qualità (AC-603).
