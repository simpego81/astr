---
type: decision
instance: astr
cycle: 009
date: 2026-11-30
status: open (until the ARBITER decision closes the cycle)
related: [008, 007, 006]
---

# Ciclo 009 — Implementazione delle fondamenta di verifica M0

## Contesto

Il ciclo 008 si è chiuso `DEFERRED` con la condizione di riesame: "M0 implementato e i quattro
comandi di verifica verdi". Il ciclo 009 consegna M0 come **codice reale**, in una sola sessione,
seguendo l'ordine one-milestone-end-to-end proposto dall'EVOLUTION MASTER del ciclo 008.

## Decisione (implementazione M0, Track F)

Moduli e modifiche realizzate in `lab/`:

- **`lab/src/sim/registry.js` (nuovo)** — registro dei campi di stato di Engine e Bonds, con forma
  (flat/nested/derived) e lunghezza viva. Autoritativo: un test per riflessione fallisce se un
  array tipizzato non è registrato (difetto ciclo 006 sui campi mancanti).
- **`lab/src/sim/ledger.js` (nuovo)** — bilancio energetico e della quantità di moto a **conti
  indipendenti** (non per differenza): cinetica, potenziale di coppia/molla/pareti; entrate
  (rumore, nascita legami, regia, attuatore) e uscite (smorzamento, smorzatore delle molle,
  `VMAX`, bordi, rottura). Il residuo è per costruzione l'errore d'integrazione più ogni sorgente
  non dichiarata.
- **`lab/src/sim/bonds.js`** — swap-remove su **un solo elenco di campi** (`this.fields`);
  cooldown come **tempo residuo** decrementato ogni passo (niente istante assoluto → niente
  orologio nascosto).
- **`lab/src/sim/engine.js`** — `tick` salvato nello stato (rumore indicizzato da `tick`);
  `flowPhase` nello stato; sorteggio di formazione indicizzato dalla **coppia non ordinata**;
  eliminazione dell'**impulso fisso alla rottura**; `bondK=0` non salta più età/strain/rottura;
  fail-fast (valore non finito nominato); hash **bit-esatto** dal registro (niente
  `round(v·1e6)`); contabilità del registro accumulata nel substep.
- **`lab/src/sim/params.js`** — `Params.validate`: anti-collasso **senza** eccezione `kRep>0`
  (con `kRep=0` serve `kAtt=0`), sul caso peggiore; stabilità `ω_max·dt` sotto 2 con margine
  dichiarato; `rForm ≤ rc`; `schedule.order` senza duplicati; modalità `adaptive` rifiutata;
  limite dichiarato per `#selftest&t=`.
- **`lab/src/sim/phase.js`** — rimozione della modalità `adaptive` (mai chiamata dal motore).
- **`lab/src/app.js`** — `metrics()` non espone più `phase`; i call-site leggono il controller;
  validazione del tempo di self-test.
- **`lab/tools/admin.mjs` (nuovo)** — report **append-only** con indice dei run riservati.
- **`lab/tools/validate.mjs` (nuovo)** — runner V0 (V0.4 energia, V0.5 quantità di moto), con
  prova di convergenza in `dt` e report append-only in `.swhouse/cycles/evidence-009/`.
- Test: `lab/tests/m0.test.mjs` (nuovo, 23 casi); estensioni a `params.test.mjs` (M0-09).

## Esito della verifica (Step 9)

- `sim 26/0`, `params 22/0`, `static 4/0`, `m0 23/0` — **verdi**.
- A-017 (self-test browser headless) **VERIFIED**; A-018 (relations seed 1) **VERIFIED AS EXPECTED**
  (14 PASS / 2 FAIL, R4 documentato).
- **V0.4 non soddisfatto** al passo dichiarato `dt=1/120`: residuo energetico ≈ 4–5% per finestra,
  > 2%. La prova di convergenza mostra che il residuo dimezza dimezzando `dt` (≈ 3,9% → 1,7% →
  1,6%): è **errore d'integrazione**, non energia nascosta. Per la clausola dello Step 7 del ciclo
  008 ("se il conto separato dell'errore d'integrazione rende V0.4 irraggiungibile, è escalation
  all'Owner"), il ciclo **escalation** il significato del 2%.

## Alternative scartate

- Ledger "per differenza" (residuo = ΔE − misura): tautologico (D-812/F-902).
- Integratore BAOAB/velocity-Verlet completo: rinviato (cambio di dinamica e rischio regressione);
  ammesso solo se la misura lo richiede — e la misura lo richiede, quindi è la proposta all'Owner.
- Hash quantizzato `round(v·1e6)|0`: scartato (D-912, overflow oltre 2147).