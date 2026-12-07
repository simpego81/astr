---
cycle: 020
status: closed
opened: 2026-12-03
closed: 2026-12-03
decision: accepted-with-conditions
track: "S - Sprint (design già stabilito dal ciclo 019, piano D-019-LIVE approvato; Steps 10 e 11 obbligatori restano inclusi)"
problem: >
  Implementare il piano D-019-LIVE (ciclo 019): la vista "Diretta" — il migliore di ogni generazione
  mostrato automaticamente nella scena 3D durante la ricerca GA nel browser. Task T1–T8 come da piano,
  nessuna deviazione strutturale (C-1901).
---

# Ciclo 020 — Implementazione della vista "Diretta" (best live per generazione)

## Step 1 — Coordinator

[COORDINATOR]: Ciclo di **implementazione** del piano approvato nel ciclo 019 (D-019-LIVE). Il problema non viene ri-inquadrato: la sua inquadatura È il piano.

**Track: S — Sprint.** Giustificazione: il design è già deciso (Approach A + DEC-1…DEC-10 + semplificazioni Optimizer), il ciclo 019 ha esplorato e chiuso lo spazio di progetto, lo Scientist ne ha verificato la fattibilità con esecuzione (baseline worker 9/0, core 66/0, probe 7/7). Rieseguire Steps 2–6 sarebbe teatro. Steps 10 (Librarian) e 11 (Evolution Master) restano, come obbligatorio in ogni track. **Destroyer già escluso al ciclo 019** (nessuna superficie avversariale); le considerazioni UX (Q1/Q2/Q3/Q5) sono già chiuse in DEC-1…DEC-10.

**Scope.** IN: T1 `src/ui/live-view.js` (nuovo, puro), T2 `src/ui/ga-panel.js` (checkbox Diretta, emissione `onGeneration`, `setLive`, etichetta `.galive`, terminale su stop), T3 `src/app.js` (controller `makeLive`, `keepCamera` in `reset`, stub headless doppi, `#galive`), T4 `.galive` CSS, T5 wiring build/load, T6 `tests/live-view.test.mjs`, T7 `verify-page.mjs --live` + check `--dom`, T8 doveri NRC/matrice (Type-A nuovo + procedura L3-7 aggiornata). OUT: tutto ciò che il ciclo 019 ha messo fuori (follow-up F-1…F-6, modifiche a `sim/`, `ga/`, `render/`).

**Vincoli di accettazione** (ereditati dal ciclo 019, AC-1…AC-6): geni applicati identici per byte allo `summary.best` (AC-1); etichetta onesta con divergenza vista/punteggio (AC-2); zero modifiche a `sim/`/`ga/`/fitness/osservatore — le suite esistenti devono restare identiche: worker 9/0, core 66/0, `--dom` 5/5+1, `--ga` 7/7, scena 6/6 (AC-3); la corsa non disturbata (AC-4); scena fluida, nessun timer (AC-5); precedenza utente/macchina visibile (AC-6).

**Complexity: Low-Medium** (stima del piano confermata: ~300–400 righe, di cui ~140 di test).

**Context check sintetico** (il contesto completo è nel ciclo 019): memoria consultata D-017-GA, D-018-GA, D-019-LIVE, P-019-VIEW, NRC-A-026, matrice L3-5/6/7. **H-item:** questo ciclo tocca moduli coperti da NRC-A-026 (pagina GA) → allo Step 9 si esegue la Type-A completa; L3-7/C-1704 resta il item umano (la funzione stessa ne è il veicolo; procedura aggiornata in T8).

## Step 7 — Builder

[BUILDER (Step 7)]:

**(eseguito inline, dichiarazione di trasparenza: in Track S gli Step 2–6 non esistono per design — il design È il piano D-019-LIVE del ciclo 019; il Builder lo esegue. Nessuna deviazione strutturale (C-1901 rispettata).)**

### Implementazione prodotta (T1–T7, nell'ordine di commit)

| Task | File | Stato |
|---|---|---|
| T1 Politica pura | `lab3d/src/ui/live-view.js` (nuovo, 47 righe) | `L3.LiveView.decide(summary, view)` → apply/defer/ignore con geni deep-copy, livello, `belowBestEver`, `bestEver`. Nessun DOM/timer/clock. |
| T2 Trasporto + etichetta | `lab3d/src/ui/ga-panel.js` | Checkbox "Diretta" (default OFF, `onLiveToggle`); emissione `onGeneration(summary, fresh)` su `'started'`/`'progress'` (worker) e create+per-gen via `runFor(run, g, onGen)` (sincrono); `setLive(payload)` + `renderLive` (etichetta `.galive` a canale dedicato, due righe: stato + fedeltà, dicitura "riproduzione indicativa", flag sotto-il-massimo, tooltip DEC-8); `terminalLive` SOLO su `stopped` (un `'done'` dopo un passo normale NON è terminale — catturato in implementazione); `setLive(null)` su nuova corsa. |
| T3 Esecuzione e stato | `lab3d/src/app.js` | `reset(genes, seed, n, keepCamera)` con confronto **pre-assegnamento** (DEC-5); `makeLive(api)` (macchina a stati off/armato/sospeso, dedup con reset su `fresh`, defer con deep-copy, `suspend` che cancella il defer, `resume` solo se armato, `info()`); aggancio `onPauseToggle` (resume), `onReset`/`onImport`/`onApplyGenes` (sospensione con motivo); stub headless += `setLive`, `#gaworker` hooks += `onGeneration`/`onLiveToggle` (A-6); modo `#galive` (dump `LIVE {…}`). |
| T4 CSS | `lab3d/src/page.css` | `.galive` (+ varianti `.on`/`.sosp`), `pre-line`, 6 regole. |
| T5 Wiring | `lab3d/tools/build.mjs`, `lab3d/tests/load.mjs` | `JS_ORDER`/`SIM_ORDER` += `src/ui/live-view.js` (prima di `app.js`; commento A-10 sul nome SIM_ORDER). |
| T6 Test politica | `lab3d/tests/live-view.test.mjs` (nuovo) | 19 casi: apply+identità per byte, deep-copy (A-3), ignore off/sospesa/null-gen-0/null-gen->0 (A-2), dedup, defer+deep-copy, belowBestEver+livello, resume da import (DEC-1b), non-muting dopo reset fresh. |
| T7 Test integrazione | `lab3d/tools/verify-page.mjs` | Modo `--live` (8 check su `#galive`); `--dom` += check "Diretta" (6 check totali). |

**Risposta ai finding residui del ciclo 019:** tutte le mitigazioni A-1…A-10 e le decisioni DEC-1…DEC-10 sono incorporate come previsto; le due semplificazioni dell'Optimizer pure (emissioni solo su `'started'`/`'progress'`; etichetta composta dal pannello con la fedeltà della corsa, dall'app con ciò che possiede). **Un difetto trovato e corretto durante il self-test** (vedi log, E-2001): il dump `#galive` catturava `started.appliedGen` a fine corsa invece che all'avvio — comportamento di pagina corretto, dump mendace; corretto catturando il valore subito dopo l'evento `'started'`. **Nota dichiarata**: nella modalità `#galive` la riga di fedeltà del punteggio dice "sconosciuta" perché la corsa è creata direttamente (non dal pulsante Avvia del pannello, che è chi imposta `cfg`) — comportamento cosmetico del solo modo di test, dichiarato.

### Self-Test Log

```
Component: lab3d/src/ui/live-view.js (pure policy)
  Test method: node lab3d/tests/live-view.test.mjs (esecuzione reale in Node)
  Actual output: --- lab3d live-view: 19 PASS / 0 FAIL ---
  Expected: tutti i rami della politica coperti e verdi
  Result: PASS
Component: lab3d/lab3d.html (pagina costruita: pannello GA + live view)
  Test method: node lab3d/tools/build.mjs → node lab3d/tools/verify-page.mjs --dom --evid evidence-020
    (browser headless reale, --dump-dom)
  Actual output: 6 PASS / 0 FAIL (incluso il nuovo check "the page builds the live view control");
    Worker blob partito e risposto "started"; nessun errore di render
  Expected: pannello costruito, controllo "Diretta" presente, suite --dom precedente invariata
  Result: PASS
Component: integrazione live (makeLive + pannello + reset keepCamera) in pagina
  Test method: node lab3d/tools/verify-page.mjs --live --evid evidence-020 (#galive, browser headless)
  Actual output (seconda esecuzione, dopo la correzione E-2001): 8 PASS / 0 FAIL —
    g1=best g2=best g3=best (geni applicati identici per byte al migliore di generazione);
    camera preservata; nulla applicato a gen 0; etichetta con "riproduzione indicativa";
    terminale senza applicazioni; pixel accesi 2355; observer 704f3459
  Expected: AC-1/AC-2/AC-5/DEC-1a/DEC-5/DEC-6 verificati in pagina
  Result: PASS (prima esecuzione: 7/8 — FAIL sul check DEC-1a per il difetto E-2001 nel DUMP,
    non nella pagina; vedi memory/errors)
Component: GA in pagina (non-regressione, NRC-A-026)
  Test method: node lab3d/tools/verify-page.mjs --ga --evid evidence-020
  Actual output: 7 PASS / 0 FAIL (generazioni=2, valutazioni=18, archivio=2, pixel 6164)
  Expected: identico al ciclo 017/018
  Result: PASS
Component: core puro + protocollo worker (non-regressione, NRC-A-026)
  Test method: node lab3d/tests/core.test.mjs; node lab3d/tests/worker.test.mjs
  Actual output: core 66 PASS / 0 FAIL; worker 9 PASS / 0 FAIL (output salvati in evidence-020)
  Expected: identici alle baseline del ciclo 019 (66/0, 9/0)
  Result: PASS
Component: scena (non-regressione) — verifica pixel
  Test method: node lab3d/tools/verify-page.mjs --times 8,12,20,26 --tag page; --times 4,6,36 --tag pagefire
  Actual output: 5 PASS / 0 FAIL + 3 PASS / 0 FAIL; un ciclo completo a t=36 s (cycles=1); no NaN;
    hash 704f3459; pixel freddi/caldi coerenti con le fasi
  Expected: scena invariata (il ciclo emerge, nessun errore)
  Result: PASS (nota: il check sul fotogramma Fuoco è condizionale e non è stato campionato in
    queste corse; nessun FAIL)
Notes: build sha256 B61412DED0A7...; seam OK (nessun Math.random/Date./performance./DOM in sim/ga;
  nessun timer). Esecuzioni --dom in concorrenza con --live vanno in timeout per contesa browser:
  eseguire serialmente (nota operativa, non un difetto del codice).
```

**Confidence:** High — ogni componente cambiato è stato eseguito, non solo ragionato; l'unica non-verifica automatica residua è il percorso Worker in browser **reale** con la vista armata, che è per design il item umano L3-7/C-1704 (lo stesso principio del ciclo 017).

## Step 9 — Scientist

[SCIENTIST (Step 9)]:

**(eseguito inline con esecuzione reale — dichiarazione ai sensi della regola 4 della deroga D-012-EXEC.)**

### Metodo
Esecuzione della **matrice completa** su browser headless reale (Edge/Chrome via `--dump-dom`) e in Node. Comandi e output integrali in `.swhouse/cycles/evidence-020/`.

### Risultati (verifica per accettazione)

| Criterio (ciclo 019) | Come verificato | Esito |
|---|---|---|
| AC-1 geni identici per byte al migliore di generazione | `--live`: `appliedJson === bestJson` per ogni generazione (g1/g2/g3); `live-view.test.mjs` 19/0 | **VERIFIED** |
| AC-2 etichetta onesta | `--live`: "riproduzione indicativa, non la simulazione punteggiata" + fedeltà vista/punteggio nell'etichetta | **VERIFIED** |
| AC-3 zero modifiche a sim/ga/fitness/osservatore | diff confinato in `ui/`, `app.js`, `page.css`, `tools/`, `tests/`; core 66/0 e worker 9/0 **invariati**; hash observer 704f3459 | **VERIFIED** |
| AC-4 corsa non disturbata | il flusso live è read-only verso il worker (nessun postMessage a valle di 'progress'); protocollo worker intatto (worker.test 9/0) | **VERIFIED** |
| AC-5 scena fluida, nessun timer | build seam OK (nessun setTimeout/setInterval); nessun nuovo loop; un solo reset per generazione; pixel accesi dopo ogni applicazione | **VERIFIED** |
| AC-6 precedenza utente/macchina visibile | `--live` + `live-view.test.mjs` (defer su pausa, ignore su sospesa/off, dedup); `#galive` verifica camera preservata (DEC-5) e terminale senza applicazioni (DEC-6) | **VERIFIED** |
| Bonus: l'evoluzione si VEDE | evidenza `live-page-selftest.json`: g1–g2 mostrano C15B (elite seminata), **g3 mostra un individuo mutato** (`kBond 45,3`, `gamma 1,93` — la stessa direzione trovata dal GA nel ciclo 017) | **VERIFIED** |

### NRC (Non-Regression Check) — Type-A eseguita (moduli NRC toccati: pagina GA)
`NRC Type-A: A-026 (pagina GA: worker.test 9/0, verify-page --ga 7/7, --dom 6/6) PASS` — più core 66/0, scena 5/5+3/3, live-view 19/0, --live 8/8. **Nessuna regressione.** La nuova voce Type-A (A-027) e la procedura L3-7 aggiornata sono scritte dal Librarian (Step 10).

### Copertura per target (VALIDATOR matrix)

| Target | Automation | Metodo | Status |
|---|---|---|---|
| L3-5 GA Node | YES | core 66/0 (evidence-020/core-suite.txt) | VERIFIED |
| L3-6 GA in pagina (incl. vista live) | YES (contenuto) | --dom 6/6, --ga 7/7, --live 8/8, live-view 19/0 | VERIFIED |
| L3-7 / C-1704 giudizio visivo Owner + percorso Worker reale con vista armata | NO (umano) | procedura aggiornata (Step 10): aprire `lab3d/lab3d.html`, armare "Diretta", Avvia, guardare | **PENDING_HUMAN** |

**Deliverable frontend:** è un artifact browser — verificato con **osservazione browser** (headless reale, pixel letti: 2355/6164 accesi), oltre che con le suite. Il percorso Worker in browser **interattivo** con la vista armata resta fuori dall'automazione (dichiarato dal ciclo 017: i messaggi del blob Worker non sono osservabili sotto virtual time) → item umano L3-7.

### Ipotesi aperte
1. **Fluidità su hardware modesto durante una corsa reale**: il costo per generazione è un solo `new Engine` (misurato indirettamente: --live ms=5684 per 3 generazioni lorde della simulazione); nessun motivo noto di rischio, ma la percezione è dell'Owner (L3-7).
2. **Etichetta di fedeltà "sconosciuta" in `#galive`** (dichiarata al Step 7): cosmetica, solo nel modo di test.

### Confidence
**High**: ogni AC ha un'esecuzione verde su un browser reale; le non-regressioni sono identiche alle baseline; il solo residuo è per definizione il giudizio umano.

## Step 10 — Librarian

[LIBRARIAN (Step 10)]:

### Nuove voci di memoria
- **`memory/decisions/2026-12-03-cycle-020-live-view-implemented.md`** (D-020-LIVE, status: accepted-with-conditions): ciò che ora esiste nel codice, la matrice misurata, E-2001, condizioni C-2001…C-2003.
- **`memory/errors/2026-12-03-cycle-020-live-dump-snapshot-defect.md`** (E-2001): il difetto del dump `#galive` (snapshot ritardato) con lesson generalizzabile; include la nota operativa sui browser headless concorrenti.

### Voci di convalida aggiornate (doveri T8)
- **NRC**: nuovo **NRC-A-027** (Type-A: live-view 19/0 + `--live` 8/8 + `--dom` 6/6 + non-regressioni) e nuovo **NRC-H-012** (Type-H: giudizio dell'Owner con la vista armata — veicolo per L3-7/C-1701/C-1704, procedura passo-passo).
- **Matrice di validazione**: L3-6 estesa (live view, VERIFIED ciclo 020); L3-7 procedura aggiornata (NRC-H-012) e resta PENDING_HUMAN; nuova sezione "Cycle 020 outcome" con la tabella delle suite; `last_updated` 2026-12-03.

### Documentazione (protocollo documentation — e correzione di un errore del ciclo 019)
- **`docs/MAP.md` aggiornato**: riga `lab3d/` (live view, suite 19/0, `--live`, `#galive`), riga `docs/lab3d/stato.md` (cicli 015–020), riga `evidence-019` e `evidence-020`, righe D-019-LIVE / D-020-LIVE / P-019-VIEW; `last_verified` 2026-12-03.
- **Correzione dichiarata**: lo Step 10 del ciclo 019 affermava "`docs/MAP.md` non esiste in questa istanza" — **falso** (la mappa esiste ed è l'indice documentale dal ciclo 002). Errore mio (Coordinator/Librarian del ciclo 019): avevo cercato la mappa con un glob fallace (l'episodio è nell'error log del 2026-12-03) e concluso l'assenza. Il ciclo 019 ha quindi saltato i doveri documentali che invece doveva (aggiornare la riga lab3d per il piano e le righe di memoria nuove). **Riparato ora**: MAP.md registra anche le voci del ciclo 019. Lesson: mai concludere l'assenza da un "no match" di uno strumento — verificare con un secondo mezzo (già lesson nell'error log di stamattina, qui confermata con costo reale).
- **`docs/lab3d/stato.md` aggiornato**: nuova sezione "la vista Diretta" in linguaggio piano, istruzioni d'uso, domande per l'Owner (inclusa la leggibilità del cambio automatico).

### Cosa è riutilizzabile da questo ciclo
1. Il pattern strutturale **evento di generazione → politica pura → controller di scena**, con i due doveri di onestà (deep-copy, etichetta) — riusabile per le viste future (F-3/F-4/F-5).
2. La **procedura NRC-H-012**: il modo in cui l'Owner chiude L3-7 guardando l'evoluzione.
3. **E-2001**: lesson sul testing (snapshot all'evento, non alla serializzazione).

### Close checklist
- [x] `metrics/summary.yaml` — total_cycles 19→20; decisions 20→21; patterns 14 (invariato); errors 21→22; last_updated 2026-12-03
- [x] Voci di memoria: 2 nuove (decisione, errore) + NRC/matrice/MAP/stato aggiornati
- [x] Fallimenti del ciclo in `memory/errors/` (E-2001 + nota operativa; il timeout --dom concorrente è registrato lì)
- [x] Target di deployment: nessuno aggiunto/rimosso → matrice aggiornata solo per contenuto (dichiarato)
- [x] Documentazione: `docs/MAP.md` e `docs/lab3d/stato.md` aggiornati; D-020-LIVE è l'ADR del ciclo
- [x] Comandi/procedure: nuovo comando `verify-page --live` e nuovo modo `#galive` riflessi in MAP.md e NRC-A-027

## Step 11 — Evolution Master

[EVOLUTION MASTER (Step 11)]:

**Cycle quality score: 4** — il Track S è stato la scelta giusta: il piano del ciclo 019 ha retto l'implementazione senza una sola deviazione strutturale (C-1901), e il valore del ciclo è venuto dall'esecuzione disciplinata (self-test reale che ha catturato E-2001) più che dalla rielaborazione del design. Il difetto trovato è piccola ma genuina legge di processo: un test che misura lo stato sbagliato accusa il componente sbagliato — senza l'esecuzione sarebbe passato silenzioso.

**Osservazioni:** il flusso 019(piano)→020(implementazione) con Track M poi S funziona bene quando la separazione è esplicita e vincolante (C-1901); da riutilizzare. Nota operativa: le verifiche browser headless vanno eseguite in serie (timeout per contesa), registrata negli errori.

## Step 12 — Arbiter

[ARBITER (Step 12)]:

**Decisione: ACCEPTED WITH CONDITIONS.**

**Rationale:** Il deliverable — la vista "Diretta" che mostra automaticamente il migliore di ogni generazione nella scena — soddisfa tutti i criteri di accettazione con esecuzione reale e non regressione: geni applicati identici per byte al migliore di generazione (verificato per generazione in un browser headless reale), etichetta onesta con la divergenza vista/punteggio dichiarata, camera preservata, precedenza utente/macchina visibile, terminale su corsa fermata; core 66/0, worker 9/0, `--ga` 7/7, `--dom` 6/6, scena verde — **identici alle baseline**, con il seam di build che dimostra per costruzione il non-intervento su `sim/`, `ga/`, `render/` (AC-3). L'unico difetto trovato (E-2001) era nel dump di test, non nel deliverable, ed è stato corretto e registrato con la sua lesson. La checklist di chiusura dello Step 10 è completa.

**Condizioni (target PENDING_HUMAN, per l'Article 16 il verdetto pieno ACCETTED attende la verifica umana):**
- **C-2001 (= L3-7 / C-1701 / C-1704):** l'Owner esegue la procedura **NRC-H-012** (aprire `lab3d/lab3d.html`, armare "Diretta", Avvia, guardare l'evoluzione; rispondere su Aria/Acqua/Fuoco e sulla leggibilità del cambio automatico; opzionale `#gaworker` per il percorso worker). **Comandi:** nessuno — doppio clic sulla pagina. **Owner:** l'operatore. **Registrazione:** Human Verification appendata a `cycles/archive/cycle-020.md` (formato da protocollo); al VERIFIED il ciclo passa ad ACCEPTED senza nuovo ciclo.
- **C-2002:** comportamento edit-cursori dichiarato (tooltip); follow-up F-2 se fastidioso.
- **C-2003:** follow-up F-1…F-6 registrati in D-019-LIVE, non scadono.
