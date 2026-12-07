---
type: decision
cycle: 015
date: 2026-12-02
title: "Requisiti v2 adottati; nuovo modulo lab3d/ con modello S3 (carica solare); prova di esistenza del ciclo F->T->A->W->F POSITIVA (9/9 seed)"
status: accepted-with-conditions
---

# Ciclo 015 — Requisiti v2, modello S3 a carica solare, prova di esistenza

## Decisioni dell'Owner (2026-12-02)
- **D-015-REQ:** `integrazione_requisiti_sistema_emergente_2.md` sostituisce `GEN_ALGO_req.md`, l'integrazione v1 e la specifica 006. `lab/` congelato.
- **D-015-EARTH:** Terra = lente e **senza** legami.
- **D-015-DRIVE = S3:** il Sole inietta energia nella carica (energia potenziale) della particella; la carica prevale sui legami quando la particella è lenta.
- **D-015-VIEW:** pagina con un individuo alla volta, tempo accelerato (P2/P3).

## Modello (lab3d/src/sim/engine.js, genoma lab3d-genome/1)
- Sole: `dq/dt = σ(1 − v²/vS²)`, con la parte negativa pesata da `drain` (**0** nel preset).
- Venere: attrazione debole e cattura **solo tra particelle cariche** (`q ≥ qBond·qTh`).
- Saturno: attrito `γ` e smorzamento del legame `cBond`.
- Luna: soglia `qTh`.
- Marte: la scarica rompe i legami e cede `η·q` come impulsi di coppia.
- Mercurio: `μ·q` passa ai vicini legati (cascata).
- Nessuna attrazione di coppia a lungo raggio permanente (lezione del ciclo 014); nessuna lettura del tempo.

## Evidenza (`.swhouse/cycles/evidence-015/`)
- Preset **C15B**: 3–4 cicli completi in 60 s su **9/9 seed** (taratura 1,2,3; riservati 101,202,303; nuovi 404,505,606); cascata 0,93–0,95; nessun NaN; compenetrazione < 0,07.
- Ablazioni: `σ=0` → 0 cicli; `μ=0` → 0 (8/9); `drain=1` → 0 (si blocca in F-T-W); `qBond=0` → solo A↔W.
- Osservatore congelato `704f3459` prima della taratura; permanenze mescolate → 0,1 cicli contro 2.
- Costo: 80–210 ms per secondo simulato a N = 200 (Node).

## Risposta alla domanda dell'Owner
Legami e velocità influiscono sulla carica, ma non in modo simmetrico:
- la velocità **blocca** la carica (sopra `vS` non cresce) ma **non** deve scaricarla;
- è la **carica** che governa i legami (gate di Venere), non il contrario. `sunFree` (legame → carica) non è servito.

## Limiti (condizioni)
- U1: Aria con poco moto d'insieme dei cluster (18–20% dell'energia cinetica).
- U2: Acqua breve.
- U3: Fuoco "esplosivo" (energia cinetica media 50–110).
- Un solo genoma, N = 200: scala non provata. Giudizio visivo in P2.

## Collegamenti
`patterns/2026-12-02-cycle-015-gate-before-force.md`, `knowledge/lab3d-solar-charge-cycle.md`, ciclo 012 (esistenza negativa sul vecchio modello), ciclo 014 (collasso da attrazione a lungo raggio).
