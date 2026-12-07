---
type: pattern
instance: astr
cycle: 004
date: 2026-11-19
title: "Snapshot immutabile calcolato dall'autorità + client che renderizza soltanto"
related: memory/patterns/transit-aspect-snapshot.md (estensione), ADR ciclo 004 D-101
---

# Pattern — server-snapshot / client-render

## Problema
Una vista ricca (ruota natale full-screen, colori, animazioni) su dati astronomici **costosi e da non duplicare**.
La trappola: spedire al browser il motore di calcolo (pesante, con una seconda copia che può divergere) oppure
ricalcolare lato client ciò che il server già sa.

## Soluzione
1. Una **sola autorità di calcolo** (il server) produce uno **snapshot immutabile** in JSON, con tutti i campi
   necessari alla vista già risolti (longitudini, case, aspetti con descrizioni, note).
2. Il client **renderizza soltanto**: non importa il motore, non ricalcola, non ha una seconda copia dei dati.
3. Il calcolo è testabile in Node **sullo stesso codice puro** che l'autorità usa; la vista è testabile in browser
   sullo snapshot. Il confine è il **JSON**, e il confine è anche il punto di verifica (snapshot ↔ vista).

## Perché funziona (cycle 004)
- **Una sola verità:** uno snapshot identico per test e per la vista ⇒ il contenuto non può divergere.
- **Peso:** il client non spedisce più il motore ⇒ payload ~3× più piccolo e una superficie d'attacco in meno.
- **Testabilità:** il contenuto si verifica *headless* (Node), l'aspetto *in browser*; i due controlli non si
  sostituiscono a vicenda e nessuno dei due può “barare” sull'altro.

## Quando NON usarlo
- Se il dato deve restare **offline/single-file** (caso del PoC `transiti.html`): lì il calcolo *deve* stare nel client.
- Se la latenza del round-trip è inaccettabile per un'interazione continua (qui non è il caso: < 50 ms).

## Errore da non ripetere
Lo snapshot deve essere **immutabile e completo**: una vista che “completa” lo snapshot con dati propri reintroduce
la seconda verità. Il client può solo *presentare* (colori, geometria, animazioni), mai *decidere* i numeri.