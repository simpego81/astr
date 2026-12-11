---
type: decision
id: D-036-PROTOCOL-V3
date: 2026-12-11
cycle: 036
title: "Protocollo v3: op=work, secchio globale, parcheggio, dashboard adattive (istanza astr)"
status: accepted-with-conditions
keywords: [protocol v3, op=work, token bucket, parking, retryAfter, whole-phase lease, 426 gate, dashboard 60s, visibility gating, B_day=18000]
---

# D-036-PROTOCOL-V3 — Una richiesta per fase, meno hit, stessa corsa

## Cosa cambia

**Server (PHP):**
- Nuovo endpoint `POST op=work&v=3` che sostituisce `op=job`+`op=submit`: consegna risultati, rilascia job e chiede lavoro in una richiesta sola
- Lease dell'intera fase a un solo detentore (nessuna frammentazione)
- Parcheggio con `retryAfter` proporzionale ai contributori attivi
- Secchio globale di gettoni dentro `state.json` (B_day=18.000, capacita' 2.000)
- Cancello 426 su `op=job` senza `v` (vecchi client si fermano)
- `op=submit` vecchio resta accettato (job in volo non perso)
- Token `rev` monotona per letture condizionali (`op=state&since=<rev>`)

**Client (JS):**
- `contributor.js`: nuovo `loopWork()` con `tabId` da sessionStorage, `pendingResults`/`pendingRelease`
- `corsa.js`: 60 s, visibility gating, `since=`, backoff errore, 600 s a corsa conclusa
- `popolazione.js`: 60 s (da 15 s)

## Test
- `protocol.php`: **66 PASS / 0 FAIL** (55 test preesistenti + 11 test v3 V1-V6)
- `conformance.php`: **12 PASS / 0 FAIL** (invariato)
- `e2e.mjs`: **15 PASS / 0 FAIL**

## Taratura
- `B_day = 18.000`/giorno (36% del limite da 50.000; margine del 10% su 20.346 del simulatore peggiore)
- `B_idle = 4.000`/giorno per sondaggi a vuoto
- Capacita' secchio = 2.000 gettoni (~1 corsa intera)
- Tetto parcheggio = 300 s
- Finestra turno detentore = 600 s

## Limiti dichiarati
- Client JS non testato in browser reale (nessun browser pilotabile qui)
- B_day e' prudente, non misurato sul contatore reale (PENDING_HUMAN dal ciclo 034)
- I5 (schede vecchie sicure) non ha mutante automatico
- `corsa.js` vecchio aperto prima del deploy continua a sondare ogni 5 s: non zittibile dal server
