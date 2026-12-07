---
type: decision
cycle: 012
date: 2026-12-01
title: "Motore planetario (G-M1b) consegnato opt-in; prova di esistenza (G-M1c) NEGATIVA per Terra e Aria sul modello attuale"
status: accepted-with-conditions
---

# Ciclo 012 — G-M1 (modello planetario e prova di esistenza)

## Consegnato (verificato eseguendo)
- `lab/src/sim/planets.js` + rami opt-in in `engine/registry/params/ledger`: 7 canali, 5 forme d'onda,
  sensibilità `S_i,p`, cicli individuali, componenti M e T con conto dedicato. `config.planets` assente ⇒
  6 hash legacy/dist **identici** a `legacy-baseline.before.json`; rilevatore `bceeaf72` invariato.
- `lab/tests/planets.test.mjs`: **20 test**, incluso il test di caratterizzazione **KNOWN-DEFECT D-012-SIGN**.
- Strumenti: `pair-factorial.mjs`, `regimes.mjs`, `evidence-012/planet-cost-ledger.mjs`.
- Costo planetario/legacy **1,54×** (N=500, mediana di 7): sopra la calibrazione 1,5×.

## Risultati (sul modello attuale, segno invertito — D-012-SIGN = B)
1. **H-G1 non supportata**: il profilo continuo non sposta overlap/meanNN oltre la variabilità tra seed.
2. **Correggere il segno non basta**: overlap 0,78–0,89 (collasso) in 3 seed. La causa del rattle resta ignota.
3. **Prova di esistenza a parametri costanti**: fire e water PASS 3/3; **earth 0/3** (diventa water/null);
   **air 0/3** (con flusso: overlap 0,85–0,89 = grumo; senza flusso: etichetta fire).
4. **Raggiungibilità analitica**: con `exp`, L=1, una base non raggiunge i punti-chiave (Fire ha zeri esatti).
5. **Ordine F→T→A→W con sette canali accesi: 0/8 seed**; Aria mai vista.
6. **M/T**: conservano la quantità di moto, ma il residuo energetico cresce con kM/kT (4,6% → 33%): non chiuso.

## Decisioni da prendere (Owner)
- Correzione del segno e riscrittura del potenziale (ciclo dedicato; non risolve da sola il collasso).
- Esito del modello: ridisegno dell'Aria, `tanh` al posto di `exp`, o più componenti.
- Soglia 1,5× del costo; criterio forzante-vs-scheduler (D-012-T).

## Collegamenti
Ciclo 011 (rilevatore e popolazione), ciclo 008 (piano di emergenza), `docs/particle-elements/gen-algo-g-m0.md`,
errori E-1201 e i due errori `cycle-012-*` già registrati.
