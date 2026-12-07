---
type: decision
instance: astr
cycle: 010
date: 2026-11-30
status: recorded (process adopted; outcome ESCALATED)
source: Owner specification "Validazione visiva iterativa e ottimizzazione evolutiva" (integration/correction)
---

# Ciclo 010 — Processo di validazione visiva iterativa e ottimizzazione evolutiva

## Decisione

Il laboratorio Particle Elements adotta un processo di **validazione visiva iterativa** (spec §3):
eseguire → registrare i frame → valutare contro rubriche esplicite → diagnosticare → ottimizzare →
confrontare → accettare/scartare → tracciare, con la **resa visiva come criterio di accettazione di
primo livello** e gli indicatori numerici come *supporto diagnostico*, non come sostituti.

Il processo è implementato come strumenti Node isolati (non nel bundle della pagina):
`lab/tools/instrument.mjs` (indicatori per fase e transizione), `fitness.mjs` (fitness
gerarchica multi-obiettivo), `genome.mjs`, `evolve.mjs`, `baseline.mjs`, `capture.mjs`,
`optimize.mjs`, `dashboard.mjs`. Suite: `lab/tests/opt.test.mjs`.

## Perché ora

La specifica dell'Owner riscrive il criterio di completamento: «il software deve imparare a
produrre il comportamento visivo desiderato attraverso esperimenti, misurazioni, confronto e
correzione iterativa». La validazione solo numerica (M0) è insufficiente. Vincolo esplicito (§16):
**non** iniziare aggiungendo un algoritmo genetico; prima strumentazione, baseline, report dei
difetti, diagnosi. Questo ciclo esegue quell'ordine.

## Vincoli rispettati

- Nessuna soglia nuova ai target approvati (O-1); i pesi della fitness sono costanti di
  **calibrazione dell'ottimizzatore**, non gate di progetto.
- Genoma separato per dinamica / rendering / regia (§6.2): solo la dinamica è ottimizzata.
- Soglie minime **obbligatorie per fase** (fitness gerarchica): nessuna fase compensa un'altra.
- Confini: modifiche solo a `lab/` e `.swhouse/`.

## Esito

Tooling consegnato e verificato (opt 23/0). La prima ricerca ha **migliorato la fitness di
screening ma è stata respinta sui seed di validazione** (overfitting) — l'anti-opportunismo §7 ha
funzionato. Il difetto visivo principale (Fuoco non si espande; Aria ≈ Acqua senza cluster mobili)
indica un possibile limite di **modello** (§8 Caso B) che richiede approvazione umana. Decisione del
ciclo: **ESCALATED** (V0.4 aperto + possibile modifica di modello + approvazione umana).

## Riuso

Il processo è riutilizzabile per M5/M6: cambiare solo genoma/fitness/rubriche e i seed; la
tracciabilità append-only e i gate di fase restano.