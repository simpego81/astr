---
cycle: 003
status: closed
decision: ACCEPTED
opened: 2026-11-19
closed: 2026-11-19
problem: "L'operatore segnala che le particelle decorative di transiti.html non si vedono muovere (attese simili a zodiaco-flusso.html)."
track: "S — Sprint"
---

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 003.

**Track:** S — Sprint (Steps 1 · 7 · 9 · 12). Justification: difetto **segnalato dall'operatore** dopo la chiusura del ciclo 002; il design è deciso, il difetto è circoscritto a **un** modulo (`src/fx.js`) e non c'è decisione di prodotto da prendere. Steps 2/3/4/5 non utili: nessun requisito nuovo, nessun cambio di interfaccia.

### Problem statement
Dopo la consegna del ciclo 002 l'operatore riporta: *«non vedo le particelle che si muovono (che dovrebbero essere state prese da zodiaco-flusso.html)»*. Il livello esiste, la rete è a zero, il controllo «Pausa sfondo» funziona: il difetto è **percettivo**, non di funzionamento.

### Ipotesi da verificare (Step 7)
1. `prefers-reduced-motion: reduce` attivo → particelle ferme all'apertura (AC-124). **Misurato e smentito** (vedi Step 7).
2. Particelle **troppo deboli**: alpha per particella 0,08, sotto la soglia percettiva.
3. Particelle **troppo lente**: 0,9–3,3 °/s (≈1 px/s), contro i ~7–31 °/s di `zodiaco-flusso.html`.

### Scope
**In scope:** rendere il livello delle particelle **visibile e in movimento**, restando dentro AC-120b (canale alfa del canvas ≤ 0,35 in ogni pixel), AC-126 (verso antiorario, coerente con la ruota), AC-127 (colori dalla tavolozza d'elemento), AC-122 (decorativo) e AC-132 (dimensione ≤ 30 KB).
**Out of scope:** riprendere legami/archi/tremolio/esplosioni di `zodiaco-flusso.html` (costo e complessità non proporzionati, D13/D14); qualunque altra parte della UI.

## Step 7 — Builder

[BUILDER]: Ho riprodotto la situazione e corretto `src/fx.js`.

### Diagnosi (con prova, non a occhio)
- **Ipotesi 1 — `prefers-reduced-motion`: FALSA.** `step10-reduced-probe.html` eseguito in Edge headless **su questa macchina** restituisce `REDUCED=false` (`no-preference=true`). Quindi le particelle **non** erano ferme per AC-124. (Il registro di sistema conferma le animazioni attive.)
- **Ipotesi 2 — alpha troppo bassa: VERA.** Il livello disegnava ogni elemento a **alpha 0,08** per percorso (scelto, in modo troppo conservativo, sotto il tetto AC-120b di 0,35). Misura precedente: **20/255**. Su fondo `#05060c` significa un delta di ~19/255 nel canale rosso: praticamente invisibile.
- **Ipotesi 3 — velocità troppo bassa: VERA.** 0,9–3,3 °/s = ~1 px/s a schermo. `zodiaco-flusso.html` usa `vt = speed·R·sp` → **~7–31 °/s** secondo l'elemento. Il movimento c'era ma impercettibile.

### Correzione (in `src/fx.js`)
1. **Disegno fuori schermo + compositing singolo.** Le particelle sono disegnate **opache** su un `<canvas>` fuori schermo (un percorso per elemento, colore per elemento = AC-127) e poi **composte una sola volta** sul canvas visibile con `ctx.globalAlpha = 0,32`. Il canale alfa del canvas visibile risulta così **≤ 0,32 in ogni pixel** (AC-120b), qualunque sia la sovrapposizione interna, mentre l'effetto è ben visibile.
2. **Velocità per elemento** allineate a `zodiaco-flusso.html`: fuoco ~31, aria ~17, terra ~9, acqua ~7 °/s (× 0,85–1,15 per particella).
3. **N = 260 → 520**, raggio della particella 1,6 → 2,2 unità del viewBox, banda radiale 250–296 (dentro la fascia dei segni).
4. Invariati: passo fisso 30 fps, verso **antiorario** (AC-126), stop su scheda nascosta e su `prefers-reduced-motion`, controllo «Pausa sfondo» a **zero** callback da fermo (AC-123), nessun lampo bianco.

**Sostituisce** la scelta precedente (alpha 0,08) che, pur conforme ad AC-120b, **non soddisfà l'intento** della richiesta dell'operatore («particelle prese da zodiaco-flusso.html»). AC-120b resta rispettato; cambia **come** viene ottenuto (non un tetto per particella, ma un tetto dello **strato composto**).

### Build
`transiti.html` **241.200 B** (baseline 212.040; **Δ +29.160 B = 28,5 KiB ≤ 30 KiB**, AC-132), SHA-256 `55ED861521627486EBC23DD15CA4899FEBB118EE33FC98AA7199923581EDB2C8`, vendor invariato, `seam OK`.

### Unresolved
- Il taglio dello screenshot è una misura a un solo browser (Edge 157 headless); la **velocità in avvio** (accelerazione apparente/primo frame) non misurata.

## Step 9 — Scientist

[SCIENTIST]: Verifico la correzione sul build corrente.

| Prova | Comando / file | Esito |
|---|---|---|
| Canale alfa del canvas (AC-120b) | `step9-measure.html` su 4 viewport | **82/255 = 0,322 ≤ 0,35** (era 20/255) |
| Particelle ferme = 0 callback; in corsa avanza (AC-123) | `step9-fx.html` | `pausedNoFrames=true`, `runningFramesIncrease=true (+79)` |
| Visibilità (osservazione) | `step10-particles-1280x720.png` | particelle colorate per elemento ben visibili nella fascia |
| Layout/simboli (non regrediti) | `step9-measure.html` | 1280×720 e 1366×630 ruota intera in viewport; font reso 17,5 / 14,7 px |
| Contrasto (AC-115/116, testo con particelle) | `step9-contrast.mjs` | **44/0**; il testo dei segni ha alone `paint-order: stroke` → il contrasto non dipende dallo strato sotto (AC-120a) |
| Suite | core/ephemeris/static | **36/0 · 6/0 · 9/0** |
| Harness | `view_harness` 16/0 · `interaction` PASS · `network` PASS (0 richieste) | OK |
| Console | `step9-console.html` | 0 errori |

**Conclusioni:** le ipotesi 2 e 3 erano corrette; la 1 (reduced-motion) è **smentita dalla misura**. Il livello ora è visibile e in movimento e **AC-120b è rispettato** (0,322). Nessuna regressione.

**Non verificato (PENDING_HUMAN):** Firefox/Chrome; fluidità reale a 60 Hz (Edge headless non avanza i frame rAF reali).

## Step 12 — Arbiter

[ARBITER]: **Decision: ACCEPTED.**

**Rationale.** L'operatore ha riportato un difetto reale e verificabile, non un'opinione: il livello decorativo era conforme ai vincoli scritti (alpha ≤ 0,35) ma **non all'intento** della richiesta — le particelle erano a 0,08 di alpha e ~1 px/s, quindi impercettibili, e la causa non era l'accessibilità (l'ipotesi `prefers-reduced-motion` è stata **misurata e smentita**). La correzione conserva **tutte** le condizioni formali — AC-120b (misurato 0,322), AC-126 (verso antiorario), AC-127, AC-122, AC-123, AC-132 (+28,5 KiB) — e le suite restano verdi; un difetto trovato dopo la chiusura è stato catturato senza riaprire il ciclo 002, come richiede il processo. Il nuovo `#sha256` e la nuova dimensione sono registrati.

**Condizioni:** resta `PENDING_HUMAN` la prova su Firefox/Chrome (NRC-H-006) e la fluidità a 60 Hz reali; non bloccano la decisione perché dichiarati.

### Next step
Chiusura del ciclo 003: archivio, `total_cycles: 3`, voce NRC, memoria. Nessuno step aperto.

## Chiusura del ciclo

[COORDINATOR]: Ciclo 003 (Sprint) chiuso — **ACCEPTED**. Step: 1 · 7 · 9 · 12. `transiti.html` 241.200 B, SHA-256 `55ED8615…B2C8`. Nuova voce NRC-A-012 e nuovo errore in memoria (`2026-11-19-cycle-003-particles-imperceptible.md`). `total_cycles: 3`.

---

## Owner Resolution — 2026-12-07 (record correction)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*. This cycle had
already issued `Decision: ACCEPTED` (see § *Chiusura del ciclo*) but its front-matter header was left
`status: open`, so the metrics counted it as non-terminal (deferred bucket). The Owner order
regularizes the record: header set to `status: closed` / `decision: ACCEPTED`. No content changed.

The declared `PENDING_HUMAN` items (Firefox/Chrome on the cycle-002 UI, NRC-H-006; real 60 Hz
fluidity) are accepted as declared risk (waiver), consistent with cycles 004-006.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
