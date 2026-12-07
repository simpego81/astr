---
type: errors
instance: astr
cycle: 005
date: 2026-11-20
title: "L'opposizione dritta non passava per il centro quando i pianeti stanno su corsie diverse"
---

# Difetto del ciclo 005 — opposizione non attraverso il centro

## E-501 — segmento fra bordi disco ≠ diametro
- occurred_at: Step 7 (Builder), 2026-11-20
- what was attempted: disegnare l'opposizione come **un unico segmento dritto** fra i bordi dei due dischi
- what was observed: nel DOM il punto medio del segmento era `(493.5, 485.4)`, **non** il centro
  `(500,500)`: la retta non passava per il centro
- cycle: 005
- root cause: i due pianeti, dopo il de-overlap, giacciono su **corsie diverse** (raggi diversi dal
  centro). La congiungente dei due bordi-disco non è quindi un diametro: per essere un diametro servono
  due punti *opposti rispetto al centro*, cioè a distanza uguale.
- resolution: costruire il segmento **sull'asse A–B**: `d = normalize(uA − uB)` (con `uA,uB` versori
  centro→pianeta), estremi `C + d·(rA − DISC_R)` e `C − d·(rB − DISC_R)`. Così la retta **contiene**
  `(CX,CY)` per costruzione, anche con raggi diversi (il punto medio può restare spostato, ma la linea
  passa per il centro).
- lesson: "un segmento dritto fra due punti" e "un diametro" **non** sono la stessa cosa quando i due
  punti non sono diametralmente opposti. Se il requisito è "passa per il centro", il centro va imposto
  nella costruzione, non sperato nella geometria.

## Nota di processo (non un difetto di prodotto)
La prima verifica in browser ha letto una `natal-view.js` **in cache** (il server serve i `.js` con
`Cache-Control: max-age=3600`) e ha mostrato il risultato **precedente**. La ri-verifica con **profilo
browser pulito** ha dato l'esito corretto. Lezione: la verifica frontend deve forzare l'assenza di cache
(profilo nuovo o query string), altrimenti si verifica la versione vecchia. Da standardizzare nello Step 9.