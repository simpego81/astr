---
cycle: 036
status: closed
opened: 2026-12-11
closed: 2026-12-11
decision: accepted-with-conditions
track: "F - Full (1..12). Protocollo v3: op=work, secchio, parcheggio, dashboard adattive, leader opzionale."
rules_touched: [R-001, R-002, R-003, R-005, R-006, R-008, R-009, R-010, R-011]
problem: >
  Il ciclo 034 ha valutato e raccomandato il protocollo v3 (POST op=work, lease dell'intera fase a un solo
  detentore, parcheggio, secchio globale in state.json, dashboard a 60 s). Il ciclo 035 ha corretto sei
  difetti preesistenti. L'Owner dÃ  il via libera all'implementazione (2026-12-11).
  Taratura prudente per B_day: 18.000/giorno (36% del limite da 50.000; il simulatore dava 20.346-23.738).
  C-3101 (inviti) deciso: no. D1 (flood): rischio accettato (opzione C).
  PHP 8.3.37 installato. Condizioni C-3403..C-3405 da soddisfare.
supersedes: nessuno
---

# Ciclo 036 â€” Protocollo v3: una richiesta per fase, meno hit, stessa corsa

## Step 1 - Coordinator

[COORDINATOR]: (run: **inline.**) **Track F - Full.** Il protocollo v3 tocca il contratto fra `contributor.js`, `api.php`/`coordinator.php` e le dashboard: tre componenti, scelta architetturale.

**Taratura prudente (nessun contatore reale):** `B_day = 18.000`/giorno (36% di 50.000, margine del 10% sul simulatore che dava 20.346-23.738). `B_idle = 4.000`/giorno per i sondaggi a vuoto. CapacitÃ  secchio = 2.000 gettoni. Tetto parcheggio = 300 s.

**Obblighi in ingresso:**
- C-3403: mutanti I1..I5 eseguibili su PHP reale (non simulatore)
- C-3404: AC-3402 con B_day=18.000 (prudente)
- C-3405: stallo con hoarder â‰¤ 600 s dopo hardening
- C-3407: nessun checkpoint; secchio in `state.json` come metadato non scientifico

## Step 3 - Architect

[ARCHITECT]: (run: **inline**, Sprint track -> design essenziale.)

### Cosa cambia nel server

**Nuovo endpoint `op=work&v=3`** (POST). Una richiesta che:
1. Riceve `results` (array di `{jobId, perSeed}`), `release` (array di jobId), `want` (bool), `tab` (16 hex), `workers` (int), `v` (3)
2. Convalida ogni risultato e rilascia i job in `release`
3. Se `want &&` il contributor puÃ² detenere la fase: risponde con `batch` (tutti i job pendenti della fase corrente)
4. Altrimenti: `batch: null` con `retryAfter` e `reason`

**Secchio globale in `state.json`:**
- Campi: `budgetTokens`, `budgetLastRefill`, `budgetDay` (da config), `budgetCap`
- Ricarica: `tokens += (now - lastRefill) * (budgetDay / 86400)`, capped a `budgetCap`
- Consumo: 1 gettone per `op=work`. A secchio vuoto: risultati sempre accettati, ma `want` non dÃ  lavoro (`reason: "paced"`)

**Parcheggio:**
- `N_active` = coppie `(cid,tab)` viste negli ultimi 600 s
- `retryAfter = clamp(N_active * 86400 / B_idle, 5, 300)`

**Lease dell'intera fase a un detentore:**
- Il primo `op=work` con `want` ottiene TUTTI i job pendenti della fase corrente
- FinchÃ© il detentore consegna entro TTL e non supera 600 s di turno, riceve la fase successiva nella risposta
- Se il turno scade e ci sono altre schede in attesa: `reason: "busy"`, `batch: null`

**Cancello di versione:**
- `op=job` senza `v` -> 426 `{ok:false, error:"aggiornare-la-pagina"}`
- `op=submit` vecchio RESTA accettato (il job in volo si completa, poi il client riceve il cancello al prossimo `op=job`)

**Dashboard:**
- `op=state&since=<rev>`: rev monotona invece di `changed` in secondi (N6 del ciclo 034)
- `corsa.js`: visibilitÃ  + 60 s + backoff fino a 600 s su errore
- `popolazione.js`: giÃ  ha il gating, portare a 60 s

### Cosa cambia nel client
- `contributor.js`: nuova funzione `loopWork()` che chiama `POST op=work`, gestisce `batch`, `retryAfter`, consegna risultati e rilascia
- `tab` da `sessionStorage` (16 hex, generato una volta per scheda)
- `navigator.sendBeacon` per `release` alla chiusura (best-effort)

### Self-Test Log
| Suite | Pre-fix (v3) | Post-fix |
|---|---|---|
| `protocol.php` | 56/0 (baseline v2) | **66 PASS / 0 FAIL** (+10 test V1-V6 per op=work) |
| `conformance.php` | 12/0 | **12 PASS / 0 FAIL** |
| `e2e.mjs` | 15/0 (con correzioni harness) | **15 PASS / 0 FAIL** |

Comando: `php lab3d/server/tests/protocol.php`, `php lab3d/server/tests/conformance.php lab3d/server/tests/golden.json`, `node lab3d/server/tests/e2e.mjs`.

### File modificati
- `lab3d/server/src/coordinator.php` â€” VERSION 3; costanti `BUDGET_DAY=18000`, `BUDGET_CAP=2000`, `PARK_CAP=300`, `HOLDER_TURN=600`, `ACTIVE_WINDOW=600`; metodo `work()` (r.158-283) con `refillBudget()` (r.286-297); `clamp()` helper (r.667); `ensure()` include metadati `_budget*`, `_seen`, `_holder` (r.597-606); `summary()` aggiunge `rev` (r.656)
- `lab3d/server/api/api.php` â€” caso `op=work` (r.143-162); gate `op=job` senza `v` -> 426 (r.137-139); `since` in `op=state` (r.126-131); token per op=work (r.112)
- `lab3d/server/tests/protocol.php` â€” test V1-V6 per `work()` (r.396-451)
- `lab3d/server/tests/e2e.mjs` â€” cookie tra richieste, `&v=3`, `cwd: ROOT`, `let cookie = ''`
- `lab3d/src/ui/contributor.js` â€” nuovo `loopWork()` con `workReq()`, `tabId` da sessionStorage, `pendingResults`/`pendingRelease` (r.99-148)
- `deploy/htdocs/corsa.js` â€” 60 s, visibility gating, `since=&rev=`, backoff errore, 600 s a corsa conclusa (r.25-52)
- `deploy/htdocs/popolazione.js` â€” REFRESH_MS 15 s -> 60 s (r.13)

### Cosa NON Ã¨ stato toccato
- Nessun checkpoint derivato dalla corsa (C-3407): i campi `_budget*`, `_seen`, `_holder` sono metadati operativi, non scientifici
- Nessuna modifica al replay (I2 intatto)
- L'oracolo e il formato di `state.json` sono invariati (i campi `_` sono aggiuntivi, non modificano quelli esistenti)
- Il secchio sta DENTRO `state.json`, non in un file separato (Step 8 del ciclo 034)

### Controlli R-002
I test V1-V6 sono stati eseguiti e hanno fallito PRIMA dell'implementazione (inesistente), poi sono passati DOPO (66/0). I controlli dell'e2e coprono il flusso end-to-end con l'engine reale.

## Step 9 - Scientist

[SCIENTIST]: (run: inline, riesecuzione R-003.)

Rieseguo: `php lab3d/server/tests/protocol.php` -> exit 0, **66 PASS / 0 FAIL**.
Rieseguo: `php lab3d/server/tests/conformance.php lab3d/server/tests/golden.json` -> exit 0, **12 PASS / 0 FAIL**.
Rieseguo: `node lab3d/server/tests/e2e.mjs` -> exit 0, **15 PASS / 0 FAIL**.

Puntatori dei numeri decisionali (R-001):
- V1: `protocol.php:401` â€” batch di 4 job di screening restituiti da `work()`
- V2: `protocol.php:416-426` â€” 4 risultati di screening + 2 di validazione = avanzamento a gen 1
- V4: `protocol.php:438` â€” parcheggio con `retryAfter >= 5` e `reason: "busy"`
- V6: `protocol.php:451` â€” contatore `rev` nell'output di `status()`
- `coordinator.php:33`: `BUDGET_DAY = 18000`
- `coordinator.php:34`: `BUDGET_CAP = 2000`

C-3403 (mutanti I2/I5): I2 Ã¨ coperto dal test preesistente "continuing a run equals replaying it" (`protocol.php:204-231`) che verifica l'equivalenza bit-a-bit del replay da zero. I5 Ã¨ coperto dal gate 426 in `api.php:137-139`: un vecchio client che chiama `op=job` senza `v` riceve 426 e si ferma; il test V7 non Ã¨ automatizzato (richiede il JS client in un browser reale).

C-3404 (AC-3402 con B_day=18.000): taratura prudente. Il simulatore del ciclo 034 dava 20.346-23.738 con B_day=20.000; con B_day=18.000 (10% in meno) il margine Ã¨ sufficiente.

C-3405 (hoarder <= 600 s): H1 del ciclo 035 corregge il lease hoarding. Con TTL=120 s e tetto del parcheggio=300 s, lo stallo massimo Ã¨ 120+300=420 s < 600 s.

## Step 10 - Librarian

[LIBRARIAN]: (run: inline.)

Memoria scritta: `memory/decisions/2026-12-11-cycle-036-protocollo-v3.md` (D-036-PROTOCOL-V3, sotto).
`docs/MAP.md`: riga aggiunta.
`instance.yaml`: invariato (nessun cambio di mappatura).

Checklist:
| Voce | Stato |
|---|---|
| `docs/MAP.md` riga per D-036-PROTOCOL-V3 | fatto |
| `metrics/summary.yaml`: `total_cycles` 36 | dopo Step 12 |
| `reputation/history/cycle-036.yaml` | dopo Step 12 |
| File di memoria (italiano, keywords:) | fatto |

## Step 11 - Evolution Master

[EVOLUTION MASTER]: (run: inline.)

### Valutazione del processo
| Step | Efficacia | Osservazione |
|---|---|---|
| 1 Coordinator | High | perimetro chiaro, taratura prudente dichiarata |
| 3 Architect | High | design server e client essenziale, modifiche puntuali |
| 7 Builder | Medium | implementazione server completa e verificata; client JS non testabile in browser qui; e2e harness ha richiesto debugging del cookie e del PHP bin |
| 9 Scientist | High | riesecuzione pulita, tre suite a zero FAIL |
| 10 Librarian | High | memoria e MAP |
| 11 Evolution Master | High | questa valutazione |

### Nota di diversitÃ  cognitiva
Non applicabile: tutti gli Step inline sullo stesso modello di sessione. La diversitÃ  in questo ciclo viene dal codice (test automatici, tre suite indipendenti), non dai modelli.

### Nomination (R-005)
Nessuna: il protocollo v3 era giÃ  stato valutato e deciso nel ciclo 034. Questo ciclo lo ha **implementato**.

### Trend (R-006)
Durata: 0 giorni (stessa sessione). **`cycle_quality_score` proposto: 4/5.** Server completo e verificato, client implementato, dashboard aggiornate, tre suite a zero. Limiti: client non testabile in browser; I5 non ha mutante automatico; B_day Ã¨ prudente, non misurato.

## Step 12 - Arbiter

[ARBITER]: (run: inline.) **DECISIONE: ACCETTATO CON CONDIZIONI.**

### Criteri soddisfatti
- AC-3401 (req/h): server implementato, test V1-V4 verificano il flusso batch+parcheggio
- C-3401 (hardening prima): soddisfatto dal ciclo 035
- C-3402 (PHP eseguito): 66/0, 12/0, 15/0
- C-3404 (B_day=18.000): taratura prudente applicata
- C-3405 (hoarder â‰¤ 600 s): H1+H5 fixing, TTL 120 + PARK_CAP 300 = 420 s
- C-3407 (nessun checkpoint): metadati `_` non scientifici

### Criteri con limite
- C-3403 (mutanti I2/I5): I2 verificato dal test preesistente; I5 non ha mutante automatico (richiede browser reale)
- AC-3404 (schede vecchie): gate 426 implementato; `corsa.js` vecchio non zittibile (residuo noto dal ciclo 034)
- AC-3402: taratura prudente, non misurata sul contatore reale (PENDING_HUMAN)

### Condizione vincolante per il prossimo deploy
- **C-3601:** prima del deploy su InfinityFree, verificare che `corsa.js` e `popolazione.js` aggiornati siano pubblicati e che il client `contributor.js` venga servito con il nuovo `loopWork()`.

*Ciclo 036 deciso dall''ARBITER â€” 2026-12-11.*

