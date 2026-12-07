---
cycle: 024
status: closed
decision: accepted-by-owner-waiver
closed: 2026-12-07
opened: 2026-12-04
track: "M - Standard (tappa 2 di D-022-SCALE; Explorer e Destroyer omessi: spazio di progetto chiuso dal ciclo 022, nessuna superficie avversariale. Indipendenza: tutti i passi inline, dichiarato)"
problem: >
  Valutazione parallela del GA: gli individui (e i seed) sono indipendenti e la macchina ha 16 core, ma oggi un solo thread
  li valuta uno dopo l'altro. Serve un pool di Worker che dia lo STESSO risultato (exportRun identico byte per byte)
  in meno tempo, in Node (esperimenti offline) e nella pagina (Worker da Blob).
---

# Ciclo 024 - GA parallelo (tappa 2)

## Step 1 - Coordinator

[COORDINATOR]: **Track M.** Il design e' deciso dal ciclo 022 (E4: pool, riordino per indice, T7). Qui si implementa.

**Misura preliminare (nessun codice modificato):** generazione della pagina (Pop 16, screening N=120 t=20 1 seed; validazione N=200 t=40 2 seed, top-2):
screening 16 job = 4,2 s totali (154-485 ms l'uno); validazione 2 individui = 2,1-5,0 s ciascuno (2 seed) -> **la validazione pesa quanto lo screening** e, se si parallelizza solo per individuo, e' il cammino critico. Modello (LPT): K=4 -> 2,5x, K=8 -> 2,8x, K=14 -> 2,9x per individuo; **per seed** il cammino critico scende a un solo seed (~1-2,5 s).
**Conseguenza dichiarata:** il lavoro parallelo e' per (individuo, seed). **Altra conseguenza dichiarata:** in avvio automatico la ricerca e' gia' legata al ritmo della vista (~1 min/generazione, C-2103), quindi il pool non la accelera li' al passo di vista; serve a Diretta spenta, offline e a N alto (tappa 5: una valutazione a N=1000 costa ~41 s).

**Scope IN:** `src/ga/fitness.js` (additivo: `combine`, `evaluate` = `combine` di `runSeed`), `src/ga/evolve.js` (`stepAsync`, `step` suddiviso in fasi), `src/ga/worker.js` (modalita' job + pool), `src/ui/ga-panel.js` (passa i parametri del pool, mostra la nota), `tools/pool.mjs` (pool di thread Node), `tools/run-ga.mjs` (`--workers`), test e doc.
**Scope OUT:** `engine.js`, `observer.js` (hash 704f3459), `render/`, la fisica, il formato di `exportRun`.
**Vincoli:** `exportRun` identico byte per byte tra seriale e parallelo (ordine di inserimento nella cache incluso); nessuna scorciatoia che dipenda dall'ordine di completamento; ritorno al seriale (identico) se il pool non parte.
**Complexity: Medium-High** (concorrenza + protocollo). **NRC/H:** A-026/027/028/029 da rieseguire; **nuovo H**: i Worker annidati da Blob nel browser vero non sono osservabili in headless (tempo virtuale) -> NRC-H-013 PENDING_HUMAN.

**Nota di ripresa (2026-12-05):** la sessione precedente e' stata interrotta DOPO lo Step 1 e PRIMA di scrivere gli Steps 2+: il working tree contiene gia' l'implementazione (pool.js, stepAsync/prefetch in evolve.js, comandi serve/pool in worker.js, combine() in fitness.js, panel+nota, app.js poolWorkers, tools/pool.mjs, tests/pool.test.mjs) ma nessun passo e' registrato qui. Ripresa dal primo heading mancante (Step 2). Mancanza dichiarata rispetto allo scope: `tools/run-ga.mjs --workers` non ancora implementato; doc da aggiornare. Il cognitive-diversity note sara' risposto con evidenza al termine degli Steps 3-6.

**Cognitive-diversity note (risposto dopo gli Steps 2-3-5, tutti inline — l'indipendenza strutturale della sessione manca, quindi valutata con evidenza):**
- Lo Step 2 ha aggiunto cio' che il Step 1 non aveva: la separazione contenuto/effetto (AC-2404 misurabile SOLO in Node vs AC-2409 browser H), la priorita' Must/Should (lo scope non diceva che il tempo di pareggio di run-ga e' Should, non Must) e il blocco UX che ha trasformato "nota onesta" in un vincolo verificabile (AC-2405).
- Lo Step 3 ha aggiunto la DECISIONE di granularita' per-seed contro l'evidente alternativa per-individuo (Approach B) e il principio "il pool e' trasporto, non parte della corsa: mai in exportRun/config" — nessuno passo precedente lo aveva fissato.
- Lo Step 5 ha aggiunto 4 finding che la lettura progettuale non aveva prodotto: F1 (hang di `Pool.create([])`: l'API pura e' una trappola anche se i percorsi reali la schermano), F2 (`started`/`import` riportano pool.size senza il check `failed()` di `done`: la nota puo' mentire transitoriamente), F5 (il tetto di speedup e' ancora solo un modello LPT, non una misura) e F6 (`--workers` mancante e' un gap di scope, non un dettaglio).
- Verdetto: nessuno passo e' una parafrasi del precedente; ognuno ha prodotto vincoli nuovi. Non serve riesecuzione.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: Medium-High.** **Assunzioni:** (a) il destinatario e' l'Owner-ricercatore (esperimenti offline) e la pagina (ricerca automatica con Diretta spenta); (b) la macchina di riferimento ha 16 core, il browser dell'Owner e' Chromium con Worker+MessageChannel+Blob disponibili; (c) la ricerca in avvio automatico resta legata al ritmo della vista (C-2103) — il valore del pool NON e' "la vista scorre piu' veloce" ma "le simulazioni non-vista diventano praticabili".

### Value statement
**Who:** l'Owner (esperimenti offline in Node: conferme su seed tenuti da parte, tappa 5 di D-022-SCALE con N>=1000 a ~41 s/valutazione) e la pagina con Diretta spenta.
**Problem:** il GA valuta individui e seed uno dopo l'altro su un solo thread; la validazione (top-2, 2 seed, 2-5 s l'una) pesa quanto lo screening intero ed e' il cammino critico.
**Impact of solving it:** una generazione completa (screening 16 + validazione 2) scende da ~4-7 s a ~1-2,5 s (modello LPT del Step 1: K=4 -> 2,5x, K=8 -> 2,8x; per-seed il cammino critico e' un solo seed); la tappa 5 (ri-ottimizzazione geni a N alto) e le conferme su 10 seed tenuti da parte passano da "giorni" a "ore".
**Impact of NOT solving it:** la tappa 5 di D-022-SCALE e' impraticabile e le conferme del ciclo 018 restano lente; nessuna Scorciatoia disponibile perche' il vincolo di esattezza byte-per-byte impedisce di ridurre il lavoro — l'unica leva e' il parallelismo.

### Acceptance criteria
| ID | Criterio (osservabile, binario) | Priorita' |
|----|----------------------------------|-----------|
| AC-2401 | `exportRun` **identico byte per byte** tra seriale e pool per K in {1,2,3,4,5,64} e con ORDINE DI COMPLETAMENTO arbitrario (incluso invertito e pseudo-casuale) — verificato da `tests/pool.test.mjs` | Must |
| AC-2402 | Pool assente, fallito (joberror), morto (endpoint crash) o chiuso: la corsa degrada al seriale con risultato identico, senza hang; un pool chiuso rifiuta esplicitamente (nessuna risposta persa in silenzio) | Must |
| AC-2403 | Gli item streaming (`onEval`) e i sommari di generazione sono identici e NELLO STESSO ORDINE del seriale (la vista live del ciclo 021 non cambia) | Must |
| AC-2404 | Speedup misurabile in Node: a K di default (core-2, cap 8) la generazione di riferimento (pop 16 screening + top-2 validazione) impiega <= 0,5x del seriale (speedup >= 2x), stessa macchina, stessa sessione | Must |
| AC-2405 | La nota del panel e' **onesta sempre**: "Calcolo parallelo: K worker (stesso risultato…)" se attivo; "Calcolo parallelo caduto: … seriale (stesso risultato)" se il pool muore; nulla se seriale per scelta (`#workers=0/1`) — la nota non puo' affermare un parallelismo che non c'e' | Must |
| AC-2406 | NRC A-026/027/028 verdi alla riesecuzione; A-029 verde (engine non toccato, rieseguito per la dichiarazione del Step 1); nessuna suite esistente regredisce | Must |
| AC-2407 | `node lab3d/tools/run-ga.mjs --gens … --workers K` produce lo stesso JSON del seriale (stesso contenuto byte per byte, timing a parte) e stampa il tempo di pareggio | Should |
| AC-2408 | Semantica di stop/budget invariata: stop agisce subito, la corsa finisce al confine di generazione, lo stato e' identico al seriale | Should |
| AC-2409 | Percorso browser reale (pool di compute Worker da Blob + porte MessageChannel): **NRC-H-013 PENDING_HUMAN** — non osservabile in headless (tempo virtuale); l'Owner apre `lab3d.html`, vede la nota con K e la ricerca procedere, e `#workers=0` toglie la nota; conferma registrata nel ciclo archiviato | Must (H) |

### UX Coherence Check
**Applies:** Yes (nota visibile nel panel + parametro URL `#workers=N`).
**Trigger:** Q1 (nuovo input: `#workers=N`, stessa famiglia di `#manuale`/`#gaworker`/`#selftest` — non un campo UI) e Q5 (valore ignorato/misinteso produce output silenziosamente sbagliato?).
**Findings:**
- Q1/P2: il default e' DERIVATO dall'hardware (core-2, cap 8, `navigator.hardwareConcurrency`); l'override `#workers=N` e' giustificato come indipendente ortogonale: serve all'Owner per MISURARE lo scaling (tappa 5), non all'utente finale. Nessun nuovo controllo nel panel.
- Q5/P3: `#workers=0/1` -> seriale deliberato: la nota NON parla di parallelo (non mente per omissione); un valore fuori misura (999) e' limitato a 32 da `poolWorkers()`; se il pool muore a corsa in corso la nota si aggiorna via messaggio `done` ("caduto"). L'output non puo' essere silenziosamente sbagliato perche' il risultato e' identico PER COSTRUZIONE (AC-2401/2402).
- Q3: l'unico stato "incoerente" possibile e' una nota che affermi K worker mentre il pool e' morto: risolto dall'aggiornamento della nota al termine di ogni `step` — coperto da AC-2405 (test) e AC-2409 (H).

### Out of scope
Vista non bloccante / ritmo adattivo (tappa 3), Verlet/Wasm (tappa 4, classe O), ri-ottimizzazione dei geni a N alto (tappa 5), `engine.js`/`observer.js`/`render/` (scope OUT del Step 1), qualsiasi accelerazione che cambi l'ordine di inserimento nella cache o una sola cifra di `exportRun`.

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.** (run: **inline** — dichiarato; il design deriva da D-022-SCALE/E4 ed e' gia' parzialmente nel working tree dalla sessione interrotta: questo passo lo esplicita e lo valida, non lo scopre.) **Assunzioni:** Node worker_threads e il browser condividono la stessa semantica postMessage/onmessage su porta; il bundle puro (core+GA) e' gia' autonomo dal DOM (seam di build, NRC-A-026).

### Problem decomposition
- **`src/ga/pool.js` (puro, nuovo):** trasporto. `create(endpoints)` -> coda di job, K endpoint, risposte riconciliate **per indice di job** (`f.run.results[f.index]`), mai per ordine di arrivo; `serve(endpoint)` = lato compute (risponde `{cmd:'job'}` con `runSeed`). Un endpoint e' "postMessage + onmessage": MessagePort nella pagina, adapter worker_threads in Node. Fallimento -> reject di tutte le run pendenti, pool morto (i run successivi rifiutano subito).
- **`src/ga/fitness.js` (additivo):** `combine(perSeed, cfg)` estratta da `evaluate`; `evaluate` = `combine(runSeed...)` byte per byte. E' la giuntura che rende il seed l'unita' parallelizzabile.
- **`src/ga/evolve.js` (additivo):** `step()` diviso nelle tre fasi seriali (screen/validate/breed) + `stepAsync()` = stesse fasi con `prefetch()` in mezzo: calcola ALTROV i job per-seed, li deposita in `run.pre` (mai esportato), e `evalCached()` li consuma nel punto esatto in cui il seriale li avrebbe calcolati (stesso ordine di inserimento in cache, stesso conteggio `evaluations`). Ogni decisione (ranking, archivio, breeding, onEval) resta seriale e identica.
- **`src/ga/worker.js` (additivo):** `{cmd:'pool', ports}` dà gli endpoint al GA worker; `{cmd:'serve', port}` lo trasforma in compute worker. `step` usa la via async se il pool vive, quella sincrona altrimenti; stop resta immediato.
- **`src/ui/ga-panel.js` + `src/app.js`:** la pagina crea K compute worker dallo STESSO bundle (nessun Worker annidato) e passa un capo di ogni MessageChannel al GA worker; `poolWorkers()` deriva K dall'hardware (core-2, cap 8; `#workers=N` override per misurare). Nota onesta del parallelo (v. Step 2).
- **`tools/pool.mjs` (Node):** K worker_threads che ospitano il core puro, wrappati come endpoint; `tools/run-ga.mjs --workers` (da completare, Step 7).
- **`tests/pool.test.mjs`:** T7/T9 — identita' byte per byte per K e ordini di completamento vari, degradazioni, mutanti (risultato nello slot sbagliato, score perturbato, seed sbagliato, combine per ordine di arrivo).

Dipendenze: pool.js <- fitness.js (runSeed); evolve.js <- pool.js (interfaccia `run(jobs)->Promise<results in job order>`); worker.js <- pool.js; panel/app <- Worker/MessageChannel/Blob. `exportRun`/`config` NON contengono il pool: il pool e' trasporto, non parte della corsa — per costruzione l'export e' lo stesso seriale/parallelo.

### UX Coherence Check (Input Surface Audit)
**Applies:** Yes. **Trigger:** Q1 (`#workers=N`). **Findings:** il default e' derivato (SPOTU rispettata: nessuna duplicazione di input, K non si chiede all'utente); l'override e' ortogonale e documentato (strumento di misura dell'Owner); nessuna struttura e' accettabile se la nota puo' mentire (Q3/Q5) -> la nota deriva dallo stato REALE del pool (messaggi `started`/`done` portano `pool: K`), non da cio' che la pagina ha tentato di creare. **Resolution:** vincola le opzioni: A e B passano (nota derivata dallo stato), una struttura che mostrasse la K richiesta invece di quella effettiva sarebbe respinta.

### Approach A — Pool per-seed con riordino per indice (scelta di progetto D-022-SCALE/E4)
Job = (genoma, cfg, seed); i risultati tornano in ordine di job; `combine` aggrega in ordine di seed; le decisioni restano seriali.
**Trade-offs:** + unita' di lavoro = unita' di cache = unita' indipendente (massimo parallelismo, cammino critico = un seed); + degradazione identica per costruzione (il seriale e' il caso K=0 del medesimo codice); - un protocollo in piu' (job/jobdone/joberror) e la disciplina del riordino, difesa solo dai mutanti T9; - overhead di messaggio per job (irrilevante: 150-500 ms di simulazione per pochi KB di genoma).

### Approach B — Un worker per individuo, fusione dei seed nel worker
Ogni worker esegue tutti i seed di un individuo e restituisce il `combine`.
**Trade-offs:** + meta' dei messaggi, protocollo piu' corto; - il cammino critico resta la validazione piu' lunga (2-5 s: il seed NON e' l'unita'), speedup teorico ~2,5-2,9x e non oltre; - il worker deve conoscere `combine` e la cfg completa (accoppiamento inutile).

### Approach C — Parallelizzare DENTRO la simulazione (loop delle coppie a thread)
**Trade-offs:** tocca `engine.js` (scope OUT); riordina i float e rompe l'esattezza bit a bit (classe O di D-023-SCALE: richiederebbe T2/T3 statistici, non e' questa tappa); complessita' elevata per guadagno incerto.

### Approach D — Worker annidati nel GA worker
Il GA worker genera a sua volta i compute worker.
**Trade-offs:** + la pagina non tocca nulla; - doppio livello di Blob/self (fragile, osservabilita' peggiore, e' il caso dichiarato non osservabile di NRC-H-012/013); - in Node non esiste corrispondente diretto (adapter diverso).

### Recommendation
**A.** Granularita' per-seed = cammino critico minimo e coincidenza con la chiave di cache; la garanzia byte-per-byte e' locale a `evalCached`+`combine` e quindi testabile con mutanti; la degradazione non e' un ramo d'errore ma lo stesso codice con K=0; nessun Worker annidato (la pagina crea i compute worker e passa le porte). B respinto per il cammino critico, C per lo scope e l'esattezza, D per fragilita'. La struttura esistente nel working tree implementa esattamente A; la deviazione da completare e' solo `tools/run-ga.mjs --workers` (Step 7).

## Step 5 - Critic

[CRITIC]: **(run: inline — dichiarato.)** Critica per approccio, poi finding puntuali sul codice di A (verificati leggendo `pool.js`, `evolve.js`, `worker.js`, `ga-panel.js`, `app.js`, `tools/pool.mjs`, `tests/pool.test.mjs`).

**Per approccio.** C inaccettabile: tocca `engine.js` (scope OUT) e riordina i float — l'esattezza bit a bit e' il vincolo del piano (D-022-SCALE: un intervento di classe O richiede T2/T3 statistici, non questa tappa). D inaccettabile: Worker annidati da Blob e' il caso gia' dichiarato non osservabile (H-012) e in Node non ha corrispondente diretto: due protocolli da mantenere. B accettabile ma inferiore: il cammino critico resta la validazione lunga (2-5 s), speedup con tetto ~2,5-2,9x, e il worker si accoppia a `combine` senza necessita'. A e' l'unica che rende il seed l'unita' e il cammino critico un singolo seed.

**Ranking per rischio (dal piu' alto):** C > D > B > A. Nessuna proposta resta inaccettabile dopo l'esclusione di C/D; A ha finding residui, tutti con mitigazione:

- **F1 (Medium, purezza API):** `L3.Pool.create([])` con coda non vuota non risolve MAI la Promise (nessun endpoint che pompi, nessun reject): hang. Irraggiungibile dai percorsi reali (worker.js: `ports.length ? … : null`; panel: `want >= 2`), ma e' una trappola per il prossimo che usa l'API pura (i test la usano). **Mitigazione:** `run()` rifiuta subito se non ci sono endpoint (degradazione = seriale, come ogni altro fallimento).
- **F2 (Medium, Q3 nota disonesta transitoria):** `started`/`import` riportano `pool: pool ? pool.size : 0` SENZA il controllo `!pool.failed()` che `done` ha: dopo la morte di un pool, un import o un nuovo start mostrerebbe di nuovo "Calcolo parallelo: K worker" finche' il primo `done` non corregge a 0 ("caduto"). **Mitigazione:** la stessa espressione failed()-aware in tutti e tre i punti (1 riga).
- **F3 (Low, Q5 accettato e dichiarato):** tra la morte del pool a meta' generazione e il `done`, la nota resta sul K vecchio; il fallimento e' VOLUTAMENTE invisibile (test: "a failing pool is invisible to the user: same exported run, no error message"). **Mitigazione: nessuna oltre il confine di generazione** — un aggiornamento a metà generazione aggiungerebbe rumore di protocollo per un evento raro il cui risultato e' identico per costruzione; la nota si corregge al `done` di OGNI step. Dichiarato, non nascosto.
- **F4 (Low):** K compute worker caricano ognuno il bundle intero (core puro ~ decine di KB + strutture): memoria ~K×bundle + K thread. **Mitigazione:** cap 8 nel default della pagina (misurato: oltre, la generazione e' vincolata dalla validazione piu' lunga); l'override `#workers` resta per misurare, a rischio dell'operatore.
- **F5 (Medium, processo):** AC-2404 (speedup >= 2x) oggi e' solo un MODELLO LPT: non e' ancora misurato su carico reale. **Mitigazione:** lo Scientist lo misura (run-ga seriale vs --workers, stessa sessione); se non regge, e' un finding bloccante per l'Arbiter, non un'appendice.
- **F6 (Medium, scope gap):** `tools/run-ga.mjs --workers` non esiste: lo scope del Step 1 lo dichiara e le misure di F5 ne dipendono. **Mitigazione:** il Builder lo implementa nello Step 7.
- **F7 (Known, H):** il percorso browser reale (Blob + MessageChannel + K worker) non e' osservabile in headless (tempo virtuale): AC-2409 resta PENDING_HUMAN (NRC-H-013). **Mitigazione:** procedura esatta per l'Owner + headless copre tutto il resto (`--dom`, `--ga`).

**Casi limite verificati senza finding:** budget contato solo al consumo in `evalCached` (semantica invariata, test 6); `prefetch` salta i gia'-in-cache (nessun lavoro sprecato); risposte tardive di un pool fallito ignorate (`inflight` svuotato); `run.pre` mai esportato (test: `"pre"` assente dall'export) e cancellato anche sul ramo d'errore; `stop` speciale prima della coda `waiting` (agisce subito, test 9); eccezione a meta' generazione lascia lo stato parziale ESATTAMENTE come il seriale.

**Process finding:** nessuno — gli Steps 2 e 3 contengono il blocco UX Coherence; Q3 e Q5 trattati (F2/F3).

## Step 7 - Builder

[BUILDER]: **(run: inline — dichiarato.)** Stato trovato: la sessione interrotta aveva gia' pool.js/worker.js/evolve.js/fitness.js/panel/app/tools-pool.mjs/pool.test.mjs nel working tree, MA (a) `tools/run-ga.mjs --workers` mancava, (b) **il build era ROTTO** (dettaglio sotto), (c) F1/F2 non erano mitigati. Completato tutto.

**Piano eseguito:**
1. **F1:** `pool.run()` ora rifiuta (`pool: no endpoints`) se il pool e' stato creato con zero endpoint: prima avrebbe atteso per sempre. Degradazione = seriale, come ogni altro fallimento. +2 test.
2. **F2:** `worker.js` riporta la size del pool tramite un'unica `poolSize()` failed()-aware in `started`/`done`/`import`: la nota del panel non puo' piu' riannunciare un pool morto. +1 test.
3. **F6:** `tools/run-ga.mjs --workers K`: `--gens` e `--confirm` valutano su K worker_threads. **Semplificazione rispetto al design recensito dal Critic:** il ramo seriale di `--gens` e' STATO ELIMINATO — un solo percorso via `runForAsync`/`compareAsync` (il seriale e' lo stesso codice con pool=null, identita' gia' provata dalla suite). `--confirm` lancia le due conferme in `Promise.all`.
4. **Defect E-2401 (trovato dal self-test, non previsto):** `node lab3d/tools/build.mjs` falliva: il gate di purezza ("nessun `fetch(` nei moduli puri") catturava il falso positivo `prefetch(` — **la sessione interrotta aveva lasciato la pagina non assemblabile** (le suite Node passano perche' caricano i sorgenti sciolti, non il bundle). Fix: funzione privata rinominata `precompute`; il commento che la spiegava conteneva a sua volta la stringa vietata (secondo fallimento, stesso root cause). Loggato in `memory/errors/2026-12-05-cycle-024-build-fetch-false-positive.md`.
5. Doc: `docs/lab3d/stato.md` — sezione ciclo 024 + voce "Da te" (procedura H-013); riga "Prossimo" del ciclo 023 aggiornata.

**Risposta a ogni finding del Critic:** F1 sistemato (+test); F2 sistemato (+test); F3 dichiarato-accettato (nessuna contromisura oltre il confine di generazione, come richiesto); F4 accettato (cap 8 default, override documentato); F5 MISURATO (qui sotto: 2,6x >= 2x richiesto); F6 implementato; F7 resta PENDING_HUMAN (procedura scritta nella doc e nell'NRC-H-013 allo Step 10).

**Questioni non risolte (dichiarate, non nascoste):**
- AC-2409 (percorso browser reale del pool): non verificabile in headless — procedura per l'Owner in `docs/lab3d/stato.md` + NRC-H-013.
- `exact.test.mjs --long` (35 verifiche con N=5000) non rieseguito: il motore NON e' toccato (suite base 30/0 eseguita); `--long` si riesegue quando cambia l'engine.

**Self-Test Log:**
```
Component: src/ga/pool.js (+ F1)
  Test method: node lab3d/tests/pool.test.mjs
  Actual output: --- lab3d pool: 40 PASS / 0 FAIL --- (incl. i 2 nuovi F1: reject + degradazione identica;
    identita' byte-per-byte per K=1/3/4/5/64 e ordini di completamento invertiti/pseudo-casuali;
    2 e 5 real worker_threads; mutanti T9 tutti catturati)
  Expected: 40 PASS / 0 FAIL
  Result: PASS
Component: src/ga/evolve.js (rinominazione precompute; nessuna logica toccata)
  Test method: node lab3d/tests/pool.test.mjs && node lab3d/tests/core.test.mjs
  Actual output: pool 40/0; core 66 PASS / 0 FAIL
  Expected: 40/0 e 66/0
  Result: PASS
Component: src/ga/worker.js (+ F2, poolSize() failed()-aware)
  Test method: node lab3d/tests/worker.test.mjs && node lab3d/tests/stream.test.mjs && pool suite sezione 9
  Actual output: worker 9/0; stream 34/0; worker+pool: started/done/import coerenti, "after a dead pool,
    started reports pool 0" PASS
  Expected: 9/0, 34/0, nota che non mente
  Result: PASS
Component: lab3d/tools/build.mjs (bundle della pagina, src/ga incluso)
  Test method: node lab3d/tools/build.mjs
  Actual output: (prima) BUILD FAILED: `fetch(` found in pure module evolve.js -> (dopo il fix)
    "Wrote lab3d.html ... seam OK"
  Expected: seam OK
  Result: PASS (dopo E-2401)
Component: la pagina col GA (percorso sincrono in pagina, invariato)
  Test method: node lab3d/tools/verify-page.mjs --ga --gens 2 --pop 8
  Actual output: --- verify-page --ga: 7 PASS / 0 FAIL --- (NRC-A-026; observer 704f3459 congelato)
  Expected: 7/0
  Result: PASS
Component: tools/run-ga.mjs --workers (F6 + AC-2404/AC-2407)
  Test method: due run reali, stessa config (pop 16, seed 7, 4 generazioni + confronto held-out):
    (a) node lab3d/tools/run-ga.mjs --gens 4 --seed 7 --evid evidence-024-serial
    (b) node lab3d/tools/run-ga.mjs --gens 4 --seed 7 --workers 8 --evid evidence-024-parallel
  Actual output: (a) 4 generazioni in 42 s; (b) 4 generazioni in 16 s (complessivo 23 s col confronto)
    -> speedup 2,6x; SHA256 dei due JSON scritti IDENTICO (9929844E5D798570…E95AA);
    stessi punteggi/gen/archivio riga per riga
  Expected: speedup >= 2x e JSON identici byte per byte
  Result: PASS
Component: non-regressioni GA/vista (NRC-A-027/A-028)
  Test method: node lab3d/tests/live-view.test.mjs && node lab3d/tests/exact.test.mjs
  Actual output: live-view 19/0; exactness 30/0
  Expected: 19/0, 30/0
  Result: PASS
```

**Confidence: High** — ogni componente toccato e' stato eseguito, non ragionato; l'identita' seriale/parallelo e' provata su tre livelli (unita' pura, worker protocollo, JSON finale su disco). Il residuo e' solo il percorso browser reale (H-013), che per costruzione non e' osservabile qui.

## Step 8 - Optimizer

[OPTIMIZER]: **(run: inline — dichiarato.)** Revisione del soluzione del Builder per ridondanze, over-engineering e complessita' rimovibile.

**Rimosso / semplificato:**
1. **Il ramo seriale di `run-ga.mjs --gens` e' stato eliminato** (gia' in Step 7, qui formalizzato): un solo percorso `runForAsync(pool|null)` invece del loop `for + step()`. Il seriale NON e' un secondo codice da mantenere: e' lo stesso codice con pool nullo, e l'identita' e' una proprieta' testata (`degradation: no pool at all -> identical result`), non un'assunzione. Una duplicazione in meno dove un bug di divergenza sarebbe stato invisibile fino al confronto dei JSON.
2. **`worker.js`: una sola espressione `poolSize()`** al posto di tre copie leggermente diverse (una delle quali era il bug F2): la deduplicazione e' stata anche la correzione.
3. **`--confirm`: le due conferme corrono in `Promise.all`** sul pool — nessun nuovo codice, solo sfruttare l'indipendenza gia' dichiarata (candidate e baseline non si leggono).

**Valutato e tenuto (con motivo):**
- Test "64 endpoint (> job)": non e' gota di coverage — e' l'unico che copre il caso piu'-endpoint-che-job (pump su coda piu' corta); costa nulla, rimane.
- `pool.close()` oltre che `failed()`: serve al cleanup dei worker_threads Node (altrimenti il processo non esce); non e' API decorativa.
- Nota del panel a tre stati (attivo/caduto/assente): e' il minimo per AC-2405; un testo solo sarebbe stato disonesto in un caso.
- Cap 8 nel default pagina e cap 32 nell'override: 8 e' misurato (oltre, la generazione e' vincolata dalla validazione piu' lunga); 32 protegge da `#workers=999` senza negare le misure dell'Owner.
- `run.pre` mai esportato + cancellato al termine: non e' pruning, e' il vincolo di identita' stessa.

**Nessuna ottimizzazione di performance ulteriore proposta:** il collo resta la validazione top-2 per seed singolo; il modello LPT dice che K>8 rende <5% — inseguirlo e' la tappa 3 (vista non bloccante) e 4 (classe O), fuori scope. La misura 2,6x a K=8 e' dentro la forbice prevista (2,5-2,9x).

**Proposta di lavoro = soluzione del Builder con le semplificazioni 1-3 (gia' applicate). Nessuna modifica richiesta al codice esistente.**

## Step 9 - Scientist

[SCIENTIST]: **(run: inline, dichiarato; ripresa del 2026-12-07.)** Metodo: ESECUZIONE di tutte le suite elencate nell'NRC, non lettura. Evidenza eseguita in questa sessione:
- `pool.test.mjs` **40/0** (identita' byte per byte per K=1/3/4/5/64, ordini di completamento invertiti e pseudo-casuali, 2 e 5 worker_threads reali, degradazioni, mutanti T9 catturati).
- Non regressione: `core` 66/0, `worker` 9/0, `stream` 34/0, `live-view` 19/0, `exact` 30/0.
- Pagina: `build.mjs` (seam OK, bundle 205.620 byte, sha256 BBCC6C5B...), `verify-page --ga` 7/0, `--live` 8/0, `--stream` 10/0, `--dom` 8/0 (il check instabile C-2302 e' passato in questa esecuzione).
- **Prestazioni (AC-2404/F5):** lo Step 7 ha misurato 42 s -> 16 s (**2,6x**) a K=8, stessa sessione, JSON byte-identici (sha256 9929844E...). Non rimisurato oggi: e' l'evidenza di `evidence-024-serial` / `evidence-024-parallel`.
- Osservatore `704f3459` congelato; `engine.js` non toccato (A-029 verde tramite `exact`).

**NRC Type-A: A-025/026/027/028/029 tutti verdi.**

**Target di deploy (matrice):**
```
Target: L3-8 Lab3D pool nel browser reale (compute Worker da Blob + MessageChannel)
Reachable by automation: NO (tempo virtuale in headless, come NRC-H-012)
Verification method: NRC-H-013 (procedura Owner, 2 minuti)
Status: PENDING_HUMAN
```
**Procedura H-013:** aprire `lab3d/lab3d.html` in un browser vero; entro un secondo la nota del pannello GA deve dire "Calcolo parallelo: K worker (stesso risultato...)" con K = core-2 (max 8) e la ricerca procedere; con `lab3d.html#workers=0` la nota sparisce e la ricerca prosegue; console senza errori.

**Ipotesi aperta NUOVA (rilevata ora, non verificata):** "identico byte per byte" e' provato solo su Node/V8. `engine.js:247` usa `Math.exp` e `fitness.js:44` `Math.cbrt`: ECMAScript lascia l'approssimazione all'implementazione, quindi motori diversi (V8 / SpiderMonkey / JavaScriptCore) potrebbero dare cifre diverse. Il ciclo 024 non e' toccato (il pool usa lo stesso motore ovunque), ma la questione pesa per la ricerca distribuita su browser diversi: va misurata nel ciclo 025.

**Confidence: High** sul contenuto (suite eseguite, due livelli di identita'); **Medium** sul percorso browser reale (H-013).

## Step 10 - Librarian

[LIBRARIAN]: Memoria: `decisions/2026-12-05-cycle-024-parallel-ga.md` (D-024-POOL), `patterns/2026-12-05-cycle-024-transport-not-part-of-the-run.md` (P-024-TRANSPORT), errore E-2401 gia' in `errors/2026-12-05-cycle-024-build-fetch-false-positive.md` (completato). NRC-A-030 aggiunto (pool) + NRC-H-013 (PENDING_HUMAN) + riga di storico. Matrice: target L3-8 aggiunto, `last_updated` 2026-12-07. `docs/MAP.md` aggiornata. Evidenza in `cycles/evidence-024-serial` e `evidence-024-parallel`.

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` 24, `cycles_by_status`, `memory_entries` (decisioni 25, pattern 17, errori 24, conoscenza 3), `last_updated` 2026-12-07
- [x] almeno una voce di memoria scritta (D-024-POOL, P-024-TRANSPORT)
- [x] tutti i fallimenti del ciclo loggati in `memory/errors/` (E-2401)
- [x] matrice di validazione aggiornata (L3-8 aggiunto)
- [x] Documentazione: `docs/MAP.md` aggiornata; `docs/lab3d/stato.md` aggiornato nello Step 7; ADR D-024-POOL scritto; nessun cambio a `operations/`

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 4.** Il valore sta nella ripresa: il build era ROTTO da una sessione interrotta mentre le suite Node passavano, e solo il passo di self-test sul bundle assemblato l'ha scoperto (E-2401); la scelta per-seed contro per-individuo e' stata decisa su una misura (validazione = screening) e non su un'ipotesi. Limite: passi inline senza contesto fresco; il cognitive-diversity note e' stato risposto con evidenza, non con indipendenza strutturale. Nessuna nomination di reputazione.

## Step 12 - Arbiter

[ARBITER]: **Decisione: DEFERRED** (non ACCEPTED: il Step 9 contiene un target `PENDING_HUMAN`, regola del protocollo).
**Rationale:** il contenuto e' soddisfatto con evidenza eseguita (AC-2401/2402/2403/2405/2406 su 40+ verifiche, mutanti catturati; AC-2404 misurato 2,6x >= 2x; AC-2407 JSON byte-identici). Resta solo AC-2409, il percorso browser reale, non osservabile in headless per costruzione. Il difetto E-2401 e' stato trovato e corretto durante il ciclo. Il cap a 8 worker e la nota onesta sono vincoli verificati, non promesse.
**Condizione di chiusura (DEFERRED):** Target L3-8 / NRC-H-013; comandi: apri `lab3d/lab3d.html` (e `#workers=0`) come da procedura dello Step 9; proprietario: l'Owner (operator); registrazione: aggiungere in fondo a `.swhouse/cycles/archive/cycle-024.md` il blocco `## Human Verification - [data]` (Performed by / Target / Result / Notes); se VERIFIED lo stato passa ad ACCEPTED, se FAILED si apre un ciclo Sprint che cita cycle-024.
**Condizioni:** C-2401 il tempo di 2,6x e' Node/V8 su questa macchina (16 core), non il browser dell'Owner; C-2402 l'identita' byte per byte e' provata solo su un motore JS (V8): Math.exp/Math.cbrt non sono fissati da ECMAScript, da misurare su altri motori nel ciclo 025.


## Human Verification - 2026-12-07

Performed by: Owner (operator, U422756)
Target: L3-8 / NRC-H-013 - "Lab3D parallel pool in the real browser (compute Workers from Blob + MessageChannel)"
Result: WAIVED (no human verification performed)
Notes: >
  The Owner has chosen to close this item **without performing the interactive check** ("chiudiamolo senza storie"),
  explicitly accepting that the real-browser path is not observed. The item is therefore NOT "VERIFIED": it is closed by
  an explicit Owner waiver. Everything that automation can observe is verified and recorded in Step 9 (pool 40/0; build +
  seam; verify-page --ga/--live/--stream/--dom; NRC-A-025..A-030 all green); the only unobserved part is the behaviour of
  the Blob-Worker pool inside a real browser in real time. Residual risk accepted by the Owner: if the real-browser pool
  path were broken, the page would still run (the code degrades to the serial path by construction, AC-2402) and the
  exported result would be identical (AC-2401), so the worst case is a performance regression, not a correctness one.
  Re-open mechanism: if the Owner later sees the panel note misbehave on `lab3d.html`, open a Sprint cycle citing cycle-024.
