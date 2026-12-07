---
type: error
cycle: 012 (Step 9)
occurred_at: 2026-12-01
severity: High (V0.4 produceva NaN su tutti i seed; nessuna suite lo vedeva)
status: FIXED (ledger.js) — test mancante resta da aggiungere
---

# `Ledger.residual` con conti costruiti a mano → `NaN`

**Cosa è successo.** Ho aggiunto i conti `planet/mom/tang` a `Ledger.accounts()` e li ho sommati in
`residual()`. `lab/tools/validate.mjs` costruisce l'oggetto dei conti **a mano** (solo 8 campi): la somma
dava `undefined` ⇒ `measured=NaN` per tutti i seed.

**Perché non è stato visto.** Nessuna delle otto suite chiama `residual` con quell'oggetto; l'unico
chiamante era un tool. Lo scoprì NRC-A-019 rieseguito sul codice finale (Step 9), non lo Step 7.

**Correzione.** `(acc.planet || 0) + (acc.mom || 0) + (acc.tang || 0)`.

**Lezione.** Estendere un contratto condiviso (qui, i conti del ledger) richiede di eseguire **tutti i
consumatori**, non solo le suite: `grep` dei chiamanti prima della modifica e NRC-A-019 subito dopo.
**Resta da fare:** un test che chiami `residual` con un oggetto parziale.
