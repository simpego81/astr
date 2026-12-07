---
type: pattern
cycle: 012
date: 2026-12-01
title: "Prima di ottimizzare, dimostrare a mano che l'obiettivo è raggiungibile — e usare le stesse soglie dei gate"
---

# Prova di esistenza prima dell'ottimizzazione

**Contesto.** Un GA su un modello che potrebbe non produrre i regimi brucia ore di calcolo (G-M0: ≈1,4 h per
10 000 valutazioni).

**Pratica.**
1. Fai la prova **a mano e a parametri costanti**, con lo strumento di misura congelato.
2. Applica i flag anti-scorciatoia (§11) *prima* di dichiarare un regime raggiunto, con le **stesse soglie**
   del gate (`fitness.mjs`). In questo ciclo una soglia mia (`rigid` con `bondStrainCV<0,05`) marcava Fire come
   rigido: confrontare con `fitness.mjs` ha evitato un falso negativo.
3. Un esito negativo (qui Terra 0/3, Aria 0/3, ordine 0/8) è un **risultato** registrato con i tentativi.

**Limite.** L'esito vale per il modello su cui si prova (segno invertito): non è una conclusione sul modello
corretto.

Collegato a `2026-11-29-cycle-008-freeze-observer-before-tuning.md`.
