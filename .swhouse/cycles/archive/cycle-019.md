---
cycle: 019
status: closed
opened: 2026-12-03
closed: 2026-12-03
decision: accepted
track: "M - Standard (Explorer incluso: il 'come si vede l'evoluzione' ha alternative reali; Destroyer escluso: pagina locale senza rete/auth, superficie avversariale = stati UX auto-inflitti, coperti da Critic + UX-coherence Q3/Q5)"
problem: >
  Il GA di Lab3D gira già nel browser (ciclo 017, Web Worker) ma l'evoluzione è visibile solo come
  numeri: sparkline, archivio, stato testuale. L'Owner vuole VEDERE l'evoluzione: alla fine di ogni
  generazione la scena 3D mostra in diretta il miglior individuo che percorre il ciclo
  Fuoco→Terra→Aria→Acqua. Questo ciclo produce ANALISI E PIANO dell'intervento (scelta esplicita
  dell'Owner); l'implementazione è il ciclo successivo, dopo il suo via.
---

# Ciclo 019 — Il migliore di ogni generazione, in diretta nella scena (piano)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 019. Inquadro il problema; non propongo soluzioni.

**Track: M — Standard**, con **Explorer incluso** e **Destroyer escluso**. Giustificazione: lo spazio
di progetto non è banale (cosa mostrare per generazione, come conciliare la vista con la fedeltà di
valutazione, come non molestare l'utente che ruota la camera) e alternative genuine esistono; la
superficie avversariale invece è assente — pagina locale, nessuna rete, nessun input esterno oltre
quelli già esistenti — e i modi in cui l'utente può auto-danneggiarsi (stati inconsistenti della vista)
ricadono esattamente nei compiti del Critic e del protocollo UX-coherence (Q3/Q5). Includere il
Destroyer qui sarebbe teatro di protocollo, non valore.

**Complexity estimate: Low-Medium.** L'evidenza già raccolta dice che i pezzi esistono: il genoma del
migliore arriva già al thread principale a ogni generazione, e l'hook per applicarlo alla scena già
esiste. Il rischio non è tecnico-strutturale, è di **coerenza UX** e **copertura di test**.

### Problema
Durante una ricerca GA nel browser (minuti per generazione), la scena 3D mostra un individuo scelto
una volta dall'utente e resta slegata dalla ricerca: l'evoluzione si legge solo da sparkline e
archivio. L'Owner vuole che la scena mostri **automaticamente il miglior individuo di ogni
generazione**, per osservare il ciclo emergente migliorare in diretta.

### Perché ora
1. Richiesta esplicita dell'Owner (2026-12-03), con scelta del target: "best live per generazione".
2. Il ciclo 018 ha chiuso la conferma numerica (GA > C15B su 10 seed): ciò che resta aperto è il
   giudizio **visivo** — C-1701 (U1/U2/U3 a occhio) e C-1704/L3-7 (`PENDING_HUMAN`, percorso Worker
   in browser reale). Questa funzione è il veicolo naturale per entrambi.
3. Il requisito v2 (D-015-REQ) "il rendering deve restare live durante la ricerca" è oggi soddisfatto
   solo minimalmente (la scena "resta viva", ma non mostra la ricerca).

### Ambito
**In (questo ciclo):** analisi e piano dell'intervento su `lab3d` per il "best live per generazione":
decisioni di design, file toccati, test, doveri NRC/matrice di validazione per il ciclo di
implementazione. Deliverable = questo documento con decisione dell'Arbiter.
**Out:** l'implementazione (prossimo ciclo, previo via dell'Owner); modifiche a `sim/`, `ga/`,
fitness o osservatore (il piano può raccomandarle come follow-up ma non le esegue); le altre modalità
di visualizzazione rifiutate dall'Owner (vista popolazione, replay/storia, torneo a schermo) — il
piano può registrarle come follow-up; robustezza di scala C-1705; geni L2 (C-1703).

### Context check
**Memoria consultata** (dominio: GA Lab3D / cicli 017–018):
- `decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md` (D-017-GA): architettura GA, worker,
  percorsi identici pagina/Node, alternative scartate, condizioni C-1701…C-1705.
- `decisions/2026-12-02-cycle-018-ga-confirmation-on-10-held-out-seeds.md`: verdetto CONFIRMED.
- `patterns/2026-12-02-cycle-017-screening-seed-overfit.md`: screening vs held-out.
- `knowledge/lab3d-solar-charge-cycle.md`: costi misurati del GA (1,3–3,6 s per individuo).
- `validation/non_regression_checklist.md`: NRC-A-026 (GA: fitness, evoluzione, protocollo worker),
  suite `worker.test.mjs` 9/0, `verify-page.mjs --ga` 7/7, `core.test.mjs` 66/0.
- `validation/validation_matrix.md`: L3-6 (GA in pagina), **L3-7 PENDING_HUMAN** (giudizio visivo
  dell'Owner sul migliore del GA — direttamente servito da questo intervento).

**Matrice di validazione:** questo ciclo non produce artifact eseguibili; il PIANO deve citare le
target che l'implementazione toccherà (L3-6, A-026, scena 6/6) e L3-7 come via di risoluzione.

**NRC H-item check:** questo ciclo **non tocca alcun modulo sorgente** (file modificati: solo
`.swhouse/cycles/current.md` e voci di memoria) → **nessun H-item attivato**. Il piano ha però
l'obbligo di dichiarare i doveri NRC del ciclo di implementazione (Article 25).

**Fatti di codice (base di evidenza per tutti gli step successivi):**
1. `lab3d/src/ga/worker.js:22` — dopo ogni `L3.Evolve.step` il worker invia
   `{type:'progress', summary}`; `summary` (evolve.js:113-118) contiene **`best.genes`**: il genoma
   del migliore di generazione arriva già al thread principale.
2. `lab3d/src/app.js:100-103` — l'hook `onApplyGenes(genes)` esiste già: valida, applica i geni al
   pannello e resetta la scena. È ciò che il pulsante "Vedi il migliore" usa **manualmente** oggi.
3. `app.js:25-33` — `reset()` ricentra la camera (target, dist, box): un'applicazione automatica per
   generazione interagisce con i gesti dell'utente sulla camera.
4. **Divergenza vista/valutazione**: la scena usa `state.n`/`state.seed` (default 200/1), lo
   screening usa `fidelity` (default 120, seed 11): ciò che si vede NON è la simulazione punteggiata.
5. `tools/build.mjs` vieta `Math.random`/`Date.`/`performance.`/DOM in `sim/` e `ga/`; `src/ui/` è il
   layer DOM autorizzato → l'intervento è confinabile in `ui/` senza toccare il determinismo.
6. `app.js:96-99` — i modi headless (`#selftest`, `#gatest`, `#gaworker`) non costruiscono il pannello
   GA di default; `#gaworker` lo costruisce esplicitamente con hook neutri: via di test esistente.
7. Il fallback sincrono (senza Worker) esiste nel pannello: qualunque comportamento "live" deve
   essere definito anche per quel percorso (dove la scena si blocca durante i passi).

**Nota di diversità cognitiva (single-session):** da rispondere con evidenza dopo gli Step 3–5 — per
ogni step, cosa ha aggiunto che il precedente non aveva. (Risposta: sezione in coda allo Step 1,
aggiornata dopo lo Step 5.)

## Step 2 — Product Owner

[PRODUCT OWNER]: **(eseguito inline; il ruolo non è tra quelli con obbligo di dichiarazione, ma lo
dichiaro per trasparenza: inline, stesso modello, contesto della risposta dell'Owner acquisito via
domanda diretta).**

### Chi ha il problema
L'Owner (unico utente umano di `lab3d.html`). Indirettamente il progetto: le condizioni aperte
C-1701 (conferma visiva di U1/U2/U3) e C-1704/L3-7 (percorso Worker in browser reale) richiedono che
una persona **guardi** il migliore del GA girare il ciclo; oggi quel guardare richiede un clic manuale
a ricerca finita e non mostra il progresso.

### Valore misurabile
- **Tempo-all'evidenza-visiva**: oggi il migliore si vede solo azionando "Vedi il migliore" dopo/durante
  la corsa, a mano; target: **zero azioni** — la vista si aggiorna da sola a ogni generazione.
- **Copertura delle condizioni aperte**: la funzione è il veicolo per L3-7/C-1704 (giudizio visivo
  registrabile come Human Verification) e offre il contesto per C-1701.
- **Adesione al requisito v2** "rendering live durante la ricerca": da minimale a sostanziale.

### Costo del non farlo
C-1701 e C-1704 restano bloccate su `PENDING_HUMAN` senza un'interfaccia che le renda praticabili; il
GA del browser resta una "scatola con numeri" e il requisito di rendering live resta formalistico.

### Criteri di accettazione (del ciclo di IMPLEMENTAZIONE — questo ciclo accetta un piano)
**Contenuto (correttezza di ciò che si vede):**
- **AC-1** Alla fine di ogni generazione, con la funzione attiva, la scena mostra l'individuo
  specificato dal piano (migliore di generazione o bestEver, come deciso dal piano), con geni
  **identici per byte** a quelli dello `summary` ricevuto (verificabile in automatico).
- **AC-2** La vista è **etichettata onestamente**: l'utente può distinguere cosa sta guardando
  (individuo, generazione) e sa che la scena è una *riproduzione indicativa* con i propri N/seed, non
  la simulazione punteggiata — oppure il piano allinea vista e fedeltà e lo dichiara.
- **AC-3** **Nessuna modifica** a `sim/`, `ga/`, fitness, osservatore (determinismo intatto; il build
  continua a passare).
- **AC-4** La corsa non è disturbata dalla vista: il worker/evoluzione non riceve alcun effetto
  collaterale dalla visualizzazione (la vista è read-only rispetto alla corsa).
**Rendering (correttezza di come si vede):**
- **AC-5** Durante una corsa la scena resta fluida (nessun blocco del thread di rendering oltre al
  reset già esistente) e senza errori in console.
- **AC-6** L'utente che interagisce (camera, pausa, preset) non viene silenziatosamente sovrascritto
  senza accorgersene: lo stato "live" è visibile e la precedenza utente/macchina è definita.
**Accettazione del piano (questo ciclo):** il piano nomina file, test e doveri NRC; ogni finding del
Critic è affrontato o differito con giustificazione.

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1, Q2, Q3, Q5 (Q4 no).
**Findings:**
- **Q1 — nuovo controllo**: serve un modo per attivare/disattivare la vista live. P2: è derivabile?
  Candiato: estendere il significato di "Avvia". Ma "Avvia" governa la *ricerca*, il live governa la
  *vista*: sono ortogonali (si può volere la ricerca senza toccare la scena). Va documentata
  l'indipendenza o scelta alternativa dal piano.
- **Q2 — consistenza con input esistenti**: la vista vive su N/seed della scena, la selezione su seed
  di fedeltà: due sorgenti di verità per "cosa sto guardando". P1: consolidare a monte (es. derivare
  i parametri della vista dalla corsa attiva) o rendere la divergenza esplicita e visibile.
- **Q3 — stati inconsistenti**: utente in pausa / con camera spostata / con un preset applicato a mano
  mentre arriva il "live" della generazione successiva. Serve precedenza dichiarata + stato visibile.
- **Q5 — output silenziosamente sbagliato**: l'utente può credere di guardare la simulazione che ha
  prodotto il punteggio (seed 11, N=120) mentre la scena gira con altri N/seed: comportamenti possono
  differire (pavimenti non visibili, ciclo diverso). Fail visibly: etichetta o allineamento.
**Resolution:** ogni finding diventa vincolo per lo Step 3 (Architect) e punto d'analisi obbligatorio
per il Critic (Q3/Q5 standing).

## Step 3 — Architect

[ARCHITECT (Step 3)]:

**(eseguito come subagent — contesto fresco, delegato dal Coordinator; ho letto la definizione del ruolo, `current.md` Step 1–2, i sorgenti citati e `memory/decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md`, D-017-GA.)**

**Confidence:** High
**Assumptions:**
- "Best live per generazione" (richiesta dell'Owner, Step 1) significa **il migliore della generazione appena completata** (`summary.best`), non il record assoluto; l'assunzione è mitigata dall'etichetta di onestà (vedi D2) e resta reversibile a costo di configurazione, non di struttura.
- Il costo di un'applicazione per generazione è trascurabile rispetto alla generazione stessa: una corsa costa 1,3–3,6 s per individuo (D-017-GA, "Conseguenze"), quindi decine di secondi per generazione con pop 16; l'applicazione è un solo `new L3.Engine` + reset osservatore (`app.js:26-32`), la stessa operazione già eseguita da ogni applicazione manuale e da ogni `onReset` (`app.js:74-80`, `app.js:100-103`).
- Il wiring Worker→scena in browser reale resta fuori dalla verifica automatica: sotto `--virtual-time-budget` i messaggi del blob Worker non sono osservabili (dichiarato in `tools/verify-page.mjs:76-80`); il precedente del ciclo 017 (`tests/worker.test.mjs:1-4`) vale anche qui — protocollo e politica si testano in Node/sincrono, il plumbing è il giudizio umano L3-7/C-1704.
- `L3.Genome.validate` è idempotente sui genomi già validati (i geni del GA nascono da `validate` in `evolve.js:77` e `evolve.js:250`): da confermare con un'asserzione nel ciclo di implementazione, non assunta silenziosamente (AC-1).

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1, Q2, Q3, Q5 (Q4 no).
**Findings e Resolution (ogni finding vincola le opzioni strutturali qui sotto):**
- **Q1 — nuovo controllo (P2):** serve un modo per armare/disarmare la vista live. Non è derivabile da "Avvia": "Avvia" governa la *ricerca* (`ga-panel.js:146-150`), il live governa la *vista* — ortogonali per principio (Step 2). **Resolution:** esattamente **UN** nuovo controllo (checkbox "Diretta" nel pannello GA), indipendenza documentata nel codice e nella nota; **default OFF** — premere "Avvia" non deve acquisire effetti collaterali nuovi sulla scena (P3 sul workflow esistente). Lo stato (off / armato / sospeso) è sempre visibile: checkbox + etichetta dedicata.
- **Q2 — due verità per "cosa sto guardando" (P1):** la vista vivrà su N/seed della scena (`state.seed`/`panel.n()`, default 200/1, `app.js:20`, `app.js:101`), il punteggio su seed di fedeltà (screening seed 11, N=120 default, `ga-panel.js:38`, `ga-panel.js:74`). **Resolution:** consolidazione a monte **raccomandata contro**, con motivo: i due input hanno ruoli diversi già prima del GA (N/seed della scena sono parametri della finestra, es. `#selftest&n=`, `app.js:139-140`; la fedeltà è parametro di ricerca, D-017-GA §5) — derivare la vista dalla corsa dirottarebbe l'input dell'utente. Scelta: **divergenza resa esplicita e visibile** nell'etichetta (opzione 2 del finding Step 2). L'etichetta stessa non è un nuovo input: i suoi dati derivano tutti dalla `summary` e dalla `config()` della corsa (SPOTU rispettato per l'etichetta).
- **Q3 — stati inconsistenti (P3):** pausa, camera spostata, applicazione manuale ("Mostra" `ga-panel.js:113-115`, "Vedi il migliore" `ga-panel.js:170-173`, preset/import/reset `app.js:74-88`) mentre arriva la generazione successiva. **Resolution:** macchina a stati esplicita in `app.js` (`off | armato | sospeso`) con stato visibile; **la pausa dell'utente vince** (applicazione differita, applicata al ripristino); **la camera non è mai toccata** (variante `keepCamera` del reset, vedi sotto); **ogni azione di vista manuale sospende** il live con motivo visibile; riarmo con un clic.
- **Q5 — output silenziosamente sbagliato (P3):** l'utente può credere di guardare la simulazione che ha prodotto il punteggio (screening N=120 seed 11) mentre la scena gira con altri N/seed. **Resolution:** fail visibly — etichetta persistente finché il live mostra qualcosa, con gli elementi obbligatori: modo, generazione e punteggio dell'individuo, fedeltà della vista (N/seed), fedeltà del punteggio, dicitura "riproduzione indicativa", e **flag "sotto il massimo storico"** quando il migliore di generazione è inferiore al `bestEver` (il caso di onestà D2).
- **Q4:** No — nessuna informazione nota viene richiesta di nuovo all'utente: i geni arrivano dalla `summary`, i parametri della vista da input preesistenti.

### Problem decomposition

L'intervento si scompone in cinque componenti; il vincolo strutturale dominante è la **giuntura di purezza** (`tools/build.mjs:25-33`: `Math.random`/`Date.`/`performance.`/DOM vietati in `sim/` e `ga/`; timer vietati ovunque, `build.mjs:40-46`) più AC-3: **tutto ciò che tocca DOM, scena o politica sta in `src/ui/` e in `app.js`**; `sim/`, `ga/` (incluso `ga/worker.js`), fitness e osservatore restano intoccabili.

1. **Trasporto** — `lab3d/src/ui/ga-panel.js`: instrada i messaggi del worker (`ga-panel.js:133-143`) e, nel percorso sincrono, l'avanzamento di `L3.Evolve`. Nuovo dovere: emettere un **evento di generazione** verso l'app, identico nei due percorsi. Non decide nulla sulla scena.
2. **Politica** — nuovo `lab3d/src/ui/live-view.js` (senza DOM, caricato in pagina via `JS_ORDER`): funzione pura `decide(summary, view) → {action, genes, gen, score, belowBestEver, reason}`. È l'unico punto decisionale (quale individuo, quando applicare, cosa dichiarare) ed è **testabile in Node** (AC-1).
3. **Esecuzione scena** — `lab3d/src/app.js`: possiede lo stato che la politica consulta (`state.paused` `app.js:20-21`, N/seed) e la scena; implementa la macchina a stati live, `applyLive`, la variante `keepCamera` di `reset` (`app.js:25-33`), la differimento su pausa, la sospensione su azione manuale, e gli stub neutri nei modi headless.
4. **Etichetta onesta** — DOM in `ga-panel.js` (div `.galive`, stile in `page.css` accanto a `.gastatus` `page.css:38-39`): rendering dello stato live; dati derivati solo da `summary` + `config()`.
5. **Verifica** — `tests/live-view.test.mjs` (Node, politica), modo headless `#galive` in `app.js` (integrazione sincrona leggibile con `--dump-dom`, pattern di `#gatest` `app.js:193-222`), estensioni di `tools/verify-page.mjs --dom` (presenza del controllo; `#gaworker` ancora verde).

### Dimensioni di progetto (lo spazio richiesto, con opzioni e scarti)

**D1 — Chi innesca l'aggiornamento della scena.**
- **D1a (scelta): evento panel→app.** Il pannello, su ogni messaggio utile del worker (`'progress'` `worker.js:22`, `'done'` `worker.js:24`; handler `ga-panel.js:137-138`) e su ogni generazione del percorso sincrono (callback `onGen` già offerta da `L3.Evolve.runFor`, `evolve.js:257-265`), invoca il nuovo hook `hooks.onGeneration(summary)` (con guardia `if (hooks.onGeneration)`). Il pannello fa da trasporto, l'app decide.
- D1b (scartato): `app.js` ascolta direttamente il worker via `ga.callback` (il worker è già esposto dal return del pannello, `ga-panel.js:176`; precedente: il listener `'best'` `ga-panel.js:174`). Divide la gestione del protocollo tra due file ed è **asimmetrico**: il percorso sincrono non produce messaggi worker, quindi servirebbe un secondo canale comunque. Coesione peggiore a parità di pezzi.
- D1c (eliminato): nuovo tipo di messaggio worker (es. `cmd:'live'` → `{type:'genbest'}`). Violerebbe AC-3 (`ga/worker.js` è in `ga/`, bundle `GA_ORDER` `build.mjs:20-23`) e **non aggiunge informazione**: la `summary` di `'progress'` porta già `best.genes` **e** `bestEver` (`evolve.js:113-118`, fatto F1). Inoltre congelerebbe il protocollo verificato da `tests/worker.test.mjs:26-31` (`progress,progress,done`) coperto da NRC-A-026. Registrato come respinto.

**D2 — Quale individuo mostrare (onestà).**
- **D2a (scelta): il migliore della generazione** (`summary.best`, `evolve.js:108-116`). Corrisponde alla richiesta dell'Owner e mostra il moto reale della ricerca. Onestà strutturale: (i) a gen 0 (`'started'`, `worker.js:15`) la popolazione non è valutata e `best(run)` scarta gli individui con `score === null` (`evolve.js:110`) → `summary.best` è `null`: la politica deve ignorare l'evento (niente vista su dati assenti); (ii) l'elitismo (top-2 che sopravvivono con punteggio, `evolve.js:246`, early-return di `screen` `evolve.js:97`) rende il migliore di generazione di norma non decrescente, **ma** la promozione L1→L2 azzera tutti i punteggi e aggiunge rumore ai geni L2 dell'intera popolazione (`evolve.js:196-205`): la generazione successiva può avere un migliore **inferiore al `bestEver`** (che è una copia profonda congelata al momento del record, `evolve.js:219-221`). La vista non nasconde la regressione: flag `belowBestEver` nell'etichetta ("sotto il massimo storico: gen X, punteggio Y"). Deduplica per `summary.gen`: applica solo se `gen > lastGen` mostrato (il `'done'` ripete la summary dell'ultimo `'progress'`, `worker.js:22-24`).
- D2b (scartato): `bestEver` sempre. Monotono ma nasconde il moto della ricerca e non è "per generazione"; il record è già visibile nel pannello (`ga-panel.js:118-122`).
- D2c (scartato): selettore utente migliore-di-gen/bestEver. Nuovo input evitabile (P2): l'informazione è già veicolata dal flag D2a.

**D3 — Divergenza vista/valutazione.**
- **D3a (scelta): riproduzione indicativa etichettata.** `applyLive` applica i geni mantenendo N/seed correnti della vista (`reset(genes, state.seed, panel.n())`, stessa semantica dell'applicazione manuale `app.js:101` — coerenza tra vista manuale e vista live). Etichetta con la divergenza esplicita (Q2/Q5).
- D3b (scartato): allineare la vista alla fedeltà della corsa (seed 11, N della `config()`). Onestà solo **parziale**: lo screening è una simulazione finita (t=20 s default, `ga-panel.js:72-75`) mentre la scena gira a tempo reale indefinito (`app.js:54-68`); validazione e seed tenuti da parte usano comunque N/seed diversi (`evolve.js:41`, `evolve.js:282-289`). Costo reale: dirotta i parametri della finestra dell'utente (P1/Q2 peggiora, non migliora) e cambia scala/box (`boxFor(n)`, `app.js:23`). AC-2 si soddisfa interamente con l'etichetta; l'allineamento totale è impossibile senza eseguire la fitness nella scena (viola AC-3/AC-5).

**D4 — Percorso sincrono e modi headless.**
- **Sincrono (senza Worker, `ga-panel.js:27`, `ga-panel.js:149`, `ga-panel.js:154-159`):** il passo "Passi" passa da `L3.Evolve.runFor(run, g)` a `L3.Evolve.runFor(run, g, emitGen)` — API esistente, modifica confinata in `ui/`. Il live si applica tra una generazione e l'altra (il thread è libero in quel momento); il blocco della scena *durante* i passi è comportamento preesistente e dichiarato (`ga-panel.js:63`). Bonus strutturale: `showSummary` arriva anche qui per generazione, non solo a fine corsa.
- **`#gaworker` (`app.js:172-190`):** costruisce il pannello con hook neutri (`app.js:175`). **Obbligatorio:** aggiungere lo stub `onGeneration: function () {}` (e `onLiveToggle`) a quel set, **più** la guardia nel pannello: senza l'una o l'altra, il primo `'progress'` solleverebbe `TypeError` e romperebbe il check `verify-page --dom` (`verify-page.mjs:71-72`). Cintura e bretelle.
- **`#selftest`/`#gatest`:** il pannello GA non è costruito in modalità headless (`app.js:96-99`) → invariati.
- **Nuovo `#galive`** per la verifica automatica (vedi mappa test): percorso sincrono, `--dump-dom`-leggibile, stessi `decide`/`applyLive` del codice reale.

### Approach A — "Evento di generazione + politica pura + stato in app" (raccomandato)

**Struttura.** Il pannello emette, l'app decide tramite `L3.LiveView.decide`, l'app esegue sulla scena e riporta lo stato al pannello.

Interfacce esatte:
- **Hook pannello→app (nuovi):** `onGeneration(summary)` — una volta per generazione completata, percorsi worker e sincrono; `onLiveToggle(on)` — cambio checkbox.
- **API app→pannello (estensione del return `ga-panel.js:176`):** `ga.setLive({mode, gen, score, note, belowBestEver})` — rendering della checkbox/etichetta.
- **Modulo puro (nuovo `src/ui/live-view.js`):** `L3.LiveView.decide(summary, view)` con `view = {mode, paused, lastGen}` → `{action: 'apply'|'defer'|'ignore', genes, gen, score, belowBestEver, reason}`. Regole: `summary.best == null` → `ignore` (D2-i); `mode !== 'armato'` → `ignore`; `paused` → `defer` (payload conservato, applicato al ripristino — `onPauseToggle` `app.js:72`); `gen <= lastGen` → `ignore` (deduplica `'done'`); altrimenti `apply` con `belowBestEver = summary.bestEver && summary.best.score < summary.bestEver.score`.
- **Scena (`app.js`):** `applyLive(genes, info)` = `panel.setGenes(genes)` + `reset(genes, state.seed, panel.n(), {keepCamera: true})` + `ga.setLive(...)`; `reset(genes, seed, n, opts)` guadagna `opts.keepCamera`: salta il recentraggio (`app.js:29-31`) **solo se `n === state.n`** (box invariato, `boxFor` `app.js:23`); altrimenti ricentra come oggi. Azioni manuali di vista (`onApplyGenes` `app.js:100-103`, `onReset` da form `app.js:74-80`, `onImport` `app.js:85-88`) → `mode = 'sospeso'` con motivo visibile. I geni arrivano a `applyLive` come oggetto identico a `summary.best.genes` (identità per byte verificata prima del `Genome.validate` a valle, `app.js:26`).
- **Nessun nuovo messaggio worker** (`worker.js:3-5` invariato) e nessun timer (vietati da `build.mjs:40-46`; il flusso è puramente event-driven: messaggio → hook → decide → apply).
- **File toccati:** `src/ui/ga-panel.js`, `src/ui/live-view.js` (nuovo), `src/app.js`, `src/page.css` (`.galive`), `tools/build.mjs` (solo `JS_ORDER` += live-view.js, `build.mjs:13-17`), `tests/load.mjs` (SIM_ORDER += live-view.js, `load.mjs:9-10`), `tests/live-view.test.mjs` (nuovo), `tools/verify-page.mjs` (estensioni). **Zero modifiche in `sim/`, `ga/`, fitness, osservatore** (AC-3 per costruzione; la giuntura `build.mjs:25-33` resta verde perché l'intervento sta a monte).

**Trade-offs.** *Pro:* unica composizione che risolve Q1/Q2/Q3/Q5 senza conservare violazioni P1/P2/P3 (la politica vede `paused` e la camera non è mai toccata); AC-1 verificabile in automatico (politica pura testabile in Node); percorsi worker e sincrono convergono su un solo evento; segue le giunture esistenti (pattern hook `app.js:71-111`, return-API `ga-panel.js:176`, separazione puro/UI del build). *Contro:* un file e una riga di build in più; due hook nuovi nel contratto pannello→app (da documentare nel commento di testa di `ga-panel.js:1-3`).

### Approach B — "Il pannello applica direttamente" (minimal)

**Struttura.** Il pannello, sul messaggio `'progress'` e con la propria checkbox attiva, chiama l'hook **esistente** `hooks.onApplyGenes(summary.best.genes)` — esattamente il percorso del pulsante "Vedi il migliore" (`ga-panel.js:170-174`). Nessun nuovo hook, nessun modulo: `ga-panel.js` + CSS + etichetta nel pannello.

**Trade-offs.** *Pro:* differenziale minimo (un file sorgente); riuso di un percorso già validato. *Contro — tutti strutturali:* (i) `onApplyGenes` → `reset` **ricentra la camera a ogni generazione** (`app.js:29-31`, fatto F3): combatte i gesti dell'utente e violare Q3/AC-6 è nella struttura, non nell'implementazione — e ripararlo richiede comunque di toccare `app.js`; (ii) il pannello **non vede** `state.paused` (chiusura di `main`, `app.js:20-21`): la precedenza utente/macchina su pausa e sospensione è impossibile senza introdurre comunque un hook — cioè Approach A; (iii) un `panel.message` per generazione (`app.js:101`) = spam di messaggi; (iv) la politica sarebbe DOM-bound, non verificabile in Node → AC-1 insoddisfatto in automatico. **Verdetto: non valido** secondo il protocollo (preserva le violazioni P3 dei finding Step 2); elencato per chiudere lo spazio.

### Approach C — "Nuovo messaggio worker per il live" (eliminato)

`cmd:'live'` con push `{type:'genbest', genes}` da `ga/worker.js`. Respinto su tre contari: viola AC-3 (`ga/worker.js` ∈ `ga/`, protetto da `build.mjs:20-23` e `build.mjs:25-33`); aggiunge **zero informazione** rispetto a `'progress'` (F1: `best.genes` e `bestEver` già presenti, `evolve.js:116-117`); invalida il protocollo congelato atteso da `tests/worker.test.mjs:26-31` (NRC-A-026). Da registrare in memoria come alternativa respinta, con il motivo "nessun guadagno di informazione, costo di vincolo".

### Recommendation

**Approach A.** Ragioni:
1. **È l'unico assemblaggio che soddisfa i vincoli Step 2** (Q3: pausa e camera; Q5: etichetta; AC-6: precedenza dichiarata e visibile) senza modificare i moduli protetti (AC-3) e senza effetti collaterali verso la corsa (AC-4: il flusso è in sola lettura rispetto al worker — nessun `postMessage` a valle di un `'progress'`; la scena riceve al più un reset per generazione, AC-5).
2. **Risolve l'onestà con la struttura, non con l'avvertenza:** D2 (migliore di generazione + flag `belowBestEver` + gestione del `null` a gen 0 e del caso promozione) e D3 (riproduzione indicativa etichettata, con la divergenza N/seed visibile) sono decisioni della politica pura, non dispersi nel glue.
3. **Testabilità dove il codice è puro:** la funzione `decide` in `src/ui/live-view.js` è verificabile in Node con `summary` reali di `L3.Evolve` (AC-1: identità dei geni per confronto `JSON.stringify`, stessa canonizzazione di `keyOf` `evolve.js:54`); il wiring browser resta il giudizio umano L3-7/C-1704, esattamente come il ciclo 017 ha trattato il plumbing del worker.

**Mappa test per il ciclo di implementazione (doveri NRC, Article 25):**
- `tests/live-view.test.mjs` (nuovo, Node via `loadL3` esteso): identità geni con `summary.best.genes`; flag `belowBestEver` (incluso il caso post-promozione); `defer` su pausa; `ignore` su modo off, `best == null`, generazione duplicata.
- `tests/worker.test.mjs`: **invariato 9/0** (worker e protocollo intoccabili — NRC-A-026).
- `#galive` in `app.js` + modalità `--live` in `tools/verify-page.mjs`: integrazione sincrona end-to-end (`Evolve` → `onGeneration` → `decide` → applicazione registrata) leggibile con `--dump-dom`, più `litPixels > 0` dopo un'applicazione reale (pattern `#gatest`, `app.js:193-222`, check `verify-page.mjs:109`).
- `tools/verify-page.mjs --dom`: check esistenti 5/5 invariati (`verify-page.mjs:67-73`, incluso `#gaworker` con i nuovi stub neutri) + presenza del controllo "Diretta" nella pagina costruita.
- Non-regressione scena 6/6, core 66/0, `--ga` 7/7, build determinismo (`build.mjs:25-46`) — tutti verdi per costruzione perché l'intervento sta in `ui/`, `app.js`, `page.css`, `tools/`, `tests/`.
- Matrice di validazione: L3-6 esteso con il live; **L3-7 / C-1704** serviti direttamente dalla funzione (Human Verification dell'Owner su una corsa reale).
- Follow-up registrabili, non in questo ciclo: vista `bestEver` come modalità alternativa (D2b), eventuale allineamento opzionale della vista alla fedeltà (D3b), vista popolazione/replay/storia (richieste rifiutate dall'Owner, Step 1).

## Step 4 — Explorer

[EXPLORER (Step 4)]:

**(eseguito come subagent — contesto fresco; ho letto la definizione del ruolo, `current.md` Step 1–3, i sorgenti citati e D-017-GA.)**

**Confidence:** N/A (fase divergente — la fattibilità non è valutata qui)
**Assumptions:** nessuna richiesta; dove un'idea presume qualcosa, lo dichiara inline.

Premessa sul campo, da cui nascono diverse alternative: una generazione costa ~40–75 s (1,3–3,6 s per individuo, pop 16 — D-017-GA, "Conseguenze"). "Best live per generazione" significa quindi che la scena cambia circa **una volta al minuto**: ciò che l'utente vive quasi sempre non è l'attimo dello scambio ma il **minuto tra uno scambio e l'altro**. Le alternative sotto nascono anche da questa osservazione, non solo dalla forma "messaggio → hook → decide → apply".

### Alternativa 1 — "Il GA ha la sua finestra" (multiplexing spaziale)
**Tecnica:** Provocazione (PO: "la scena dell'utente non deve MAI cambiare durante una corsa" — reverse-engineering: allora dai alla macchina una scena sua).
**Idea:** Il conflitto utente/macchina esiste perché Approach A multiplexa **nel tempo** una sola scena (da qui la macchina a stati, la variante `keepCamera`, la sospensione su azione manuale). Raddoppia invece lo **spazio**: un secondo canvas piccolo dentro il pannello GA, accanto alla sparkline (`canvas.spark`, `ga-panel.js:59`, stile `page.css:40`), con un proprio `L3.Engine` e un proprio renderer a N ridotto (60–120; il costo misurato è 93–145 ms per secondo simulato a N=200, ciclo 016 — a N minore e velocità reale è sostenibile), che mostra il migliore di generazione in loop. Lo scambio avviene lì, guidato dal messaggio `'progress'` (`worker.js:22`, handler `ga-panel.js:137`) o dal `onGen` sincrono (`evolve.js:262`): il pannello diventa proprietario completo del proprio ciclo di vista — la giuntura D1 (panel→app) sparisce, non serve nessun hook nuovo.
**Perché vale la pena:** Q3/AC-6 si dissolvono **per costruzione** (la scena dell'utente non è mai toccata: niente camera, niente pausa, niente sospensione) e Q5 si risolve **per collocazione**, non per etichetta: una vista che vive dentro il pannello della ricerca, con la propria fedeltà scritta sotto, non può essere scambiata né per la simulazione punteggiata né per la vista dell'utente. Contro dichiarato: la richiesta dell'Owner dice "la scena 3D mostra" — una finestra nel pannello può non soddisfare la lettera della richiesta; è materia per l'Arbiter.

### Alternativa 2 — "La scena tira, la corsa non spinge" (controllo invertito)
**Tecnica:** Challenge (perché l'aggiornamento deve essere *spinto* dalla sorgente?).
**Idea:** Invece dell'evento `onGeneration` per generazione (D1a), il pannello espone nel proprio return (`ga-panel.js:176`, dove già espone `showSummary` e il `callback` worker) uno **slot** `lastGen: {summary, seen}` che i due percorsi riempiono (`'progress'` `worker.js:22`; percorso sincrono via `runFor(run, g, onGen)`, API già esistente, `evolve.js:257-265`). È il **loop di rendering** che consulta lo slot alla propria cadenza — precedenti interni: `frames % 3 === 0` per lo status (`app.js:66`) e il conteggio pixel ogni ~2 s (`app.js:65`); il conteggio frame non è un timer, quindi `build.mjs:40-46` resta rispettato — e applica quando decide lui. Il possessore naturale di `state.paused` (`app.js:20-21`), della camera e della scena diventa anche il possessore della politica: la chiusura di `main` vede già tutto ciò che `decide(summary, view)` riceverebbe come parametri.
**Perché vale la pena:** sposta la proprietà della decisione nell'unico punto che già possiede ogni input della decisione; l'applicazione non può atterrare "a sorpresa" in un istante scelto dal worker, e la cadenza è componibile con l'Alternativa 3. (Contro dichiarato: il polling è meno idiomatico di un evento — materia per il Critic, non per me.)

### Alternativa 3 — "Regia televisiva: taglia al confine, mai a metà azione"
**Tecnica:** Analogie (regia sportiva in TV: non si cambia inquadratura durante l'azione; si taglia ai confini dell'evento e si tiene un "lower third" permanente con i dati).
**Idea:** L'applicazione del nuovo migliore non parte sull'arrivo del `'progress'` ma **al confine di ciclo** dell'individuo attualmente mostrato: il nuovo migliore viene accodato e il loop lo applica quando la vista corrente completa un ciclo Fuoco→Terra→Aria→Acqua — o dopo un tetto di frame (il contatore `frames` esiste già, `app.js:21`/`app.js:64`), per non attendere per sempre un ciclo che non arriva. Il rilevatore è già in pagina e già calcolato a ogni status: `O.dwells(obs.labels)` → `O.cycles(runs)` → `cyc.seq`/`cyc.full` (`app.js:48-51`, campionamento per frame `app.js:35`). L'etichetta persistente "lower third" è la `.galive` dell'Architect, che qui diventa **narrativa**: "episodio gen 7, ciclo completo — poi cambio".
**Perché vale la pena:** la fitness misura pavimenti **per fase** e cicli completi (D-017-GA §1): mostrare sempre cicli interi per generazione fa vedere alla vista esattamente ciò che il punteggio conta — l'onestà D2/D3 guadagna un alleato semantico e lo scambio smette di essere un flicker a metà fase.

### Alternativa 4 — "Live come modo della pagina, non come funzione della pagina"
**Tecnica:** Random Entry forzato su un concetto già presente nel codice: la **URL** (incontrata in `geneFromHash`, `app.js:128-133`).
**Idea:** La pagina ha già un sistema di modi nell'hash: `#selftest` (`app.js:136`), `#gaworker` (`app.js:172`), `#gatest` (`app.js:193`), più parametri letti da lì (`num()` `app.js:194`; `&n=`, `&seed=` `app.js:139-140`; `&g=` `app.js:128-133`). Il live diventa un **modo**: `#live&pop=16&gens=50` — la pagina parte in modalità spettatore, la scena appartiene alla ricerca (precedenza macchina **per costruzione**, non per arbitrato: Q3 non si arbitra, si dichiara nel modo), il GA parte da solo con la config dall'hash, i controlli in conflitto sono inerti, e lo stato "live" è **visibile nella barra dell'indirizzo** — il posto più persistente che una pagina abbia. Uscita dal modo = cambio hash (ricarica, o un handler `hashchange` da valutare).
**Perché vale la pena:** elimina checkbox, macchina a stati `off|armato|sospeso` e arbitrato della precedenza in un colpo solo, riusando il meccanismo che è già la via dell'individuo riproducibile (`&g=`); ed è per natura la modalità in cui l'Owner fa L3-7/C-1704 (giudizio visivo su una corsa reale, senza compromettere la sessione interattiva).

### Alternativa 5 — "Piano minimo: un hook, quindici righe, zero moduli"
**Tecnica:** Challenge + riduzione ("qual è la cosa più grande che si può NON costruire?").
**Idea:** Approach A tocca otto file e introduce un modulo puro, due hook, una terza API, un modo headless `#galive`, un nuovo file di test, wiring di build (`build.mjs:13-17`) e di test (`load.mjs:9-10`). Variante sottile: (i) **un solo** hook `hooks.onGeneration(summary)` guardato, emesso dai due percorsi (`worker.onmessage` `ga-panel.js:133-141`; sincrono via `onGen` di `runFor`, `evolve.js:262`, o subito dopo la chiamata `ga-panel.js:156`); (ii) politica **inline in `app.js`**, ~15 righe accanto a `onApplyGenes` (`app.js:100-103`): deduplica per `gen`, `summary.best == null` → ignora (gen 0, `evolve.js:110`), `state.paused` → differisci riusando `onPauseToggle` (`app.js:72`), un solo booleano `liveArmed`; (iii) etichetta onesta **riusando `panel.message`** — precedente: la riga "migliore assoluto" è già una `.hint` generata dalla summary (`ga-panel.js:118-122`); (iv) verifica **estendendo `#gatest`** (`app.js:193-222`, che già espone `best.genes` nel dump, `app.js:204-207`) con il live armato, leggibile con `--dump-dom` — niente nuovo file di test, niente `SIM_ORDER`.
**Perché vale la pena:** le sei regole della politica sono banali; il "modulo puro" compra la testabilità in Node di regole verificabili attraverso il percorso sincrono già esistente. Per un deliverable di **piano**, la domanda da portare all'Arbiter è se la struttura di A sia proporzionata al problema o se l'estrazione del modulo si possa **differire** finché la politica non cresca (estrazione dopo, quando esista un secondo consumatore).

### Sfida alla raccomandazione dell'Architect

L'assunzione sfidata è in D1a + Q1/Q3: **"il live è un flusso push event-driven dentro la pagina interattiva, quindi servono un hook, una politica pura in un modulo nuovo e una macchina a stati che arbitra utente/macchina"**. Rimuovila, emergono forme diverse dello stesso problema: (a) il conflitto da arbitrare **non esiste** se macchina e utente non condividono la scena (Alternativa 1: la precedenza non si arbitra, si separa); (b) la precedenza non si arbitra ma si **dichiara nel modo** (Alternativa 4: la URL è già il sistema di stati visibili della pagina); (c) il momento dell'applicazione non lo sceglie la sorgente ma la **scena** (Alternative 2 e 3). Sfida secondaria, di proporzione: l'assunzione "AC-1 richiede un modulo puro" (Alternativa 5) — la stessa garanzia è raggiungibile estendendo `#gatest`, che già dumpa i geni del migliore (`app.js:204-207`).

Provocazione dichiarata **non-candidata**: la forma più onesta di "vedere l'evoluzione" potrebbe essere non una scena che si muta ma una **traccia leggibile** — l'archivio (`ga-panel.js:107-117`) che evidenzia in diretta la riga del migliore di generazione con il suo pulsante "Mostra" già esistente (`ga-panel.js:113-115`). La registro e la ritiro subito: fallisce AC-1 ("zero azioni") — è un follow-up UX, non un piano.

### Follow-up fuori ambito (registrati, non proposti come piano)
- **Vista popolazione / replay / storia / torneo a schermo**: richieste già rifiutate dall'Owner (Step 1); l'Alternativa 1 ne rende tuttavia alcune più vicine (una finestra di proprietà del GA può, in futuro, mostrare più di un individuo senza toccare la scena utente).
- **La scena come display della fitness** (es. palette/intensità legata al punteggio del migliore): tocca `render/` e non serve AC-1; idea di consolidamento visivo, non di questo ciclo.
- **Allineamento opzionale vista/fedeltà** (D3b): già scartato con motivo dall'Architect; varrebbe solo come opzione esplicita non-default, dopo L3-7.

## Step 5 — Critic

[CRITIC (Step 5)]:

**(eseguito come subagent — contesto fresco; ho letto la definizione del ruolo, `current.md` Step 1–4, i sorgenti citati (`ga-panel.js`, `app.js`, `evolve.js`, `worker.js`, `panel.js`, `build.mjs`, `verify-page.mjs`, `worker.test.mjs`, `load.mjs`) e le voci di memoria D-017-GA + pattern screening-overfit. Dichiarazione ai sensi della regola 4 single-session: subagent.)**

**Confidence:** High
**Assumptions:**
- Le citazioni di riga dei sorgenti sono quelle verificate da me in questo step (non ereditate per fiducia).
- `L3.Evolve.runFor` accetta già il terzo parametro `onGen` (`evolve.js:257-265`): verificato — la pretesa dell'Architect che il percorso sincrono non richieda modifiche a `ga/` è **accurata**.
- `panel.message` scrive su un **unico** slot `refs.msg`, last-write-wins (`panel.js:131`): verificato — rilevante per B e Explorer 5.
- La `summary` passa per `postMessage` (clone strutturato) nel percorso worker, **per riferimento** nel percorso sincrono: rilevante per il finding A-3.

### Verifica di processo — blocco "### UX Coherence Check"

**Nessun process finding.** Verificato direttamente: lo Step 2 contiene il blocco `### UX Coherence Check` (Applies: Yes; Trigger Q1, Q2, Q3, Q5; findings + resolution) e lo Step 3 contiene il proprio blocco `### UX Coherence Check` con resolution vincolanti sulle opzioni D1–D4. Entrambi presenti e sostanziali. Q3 e Q5 sono comunque rieseguiti qui sotto come da item permanenti.

---

### Approach A — "Evento di generazione + politica pura + stato in app"

L'Architect ha già trattato: `best == null` a gen 0, deduplica del `'done'`, stub `#gaworker`, `keepCamera`. Non li ripeto; sotto solo ciò che manca o rischia.

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| **A-1 Deduplica per `gen` rotta ai confini di corsa.** `Interrompi` → `Avvia` ricrea la corsa a gen 0 (`ga-panel.js:146-149`, `worker.js:15`); l'import di una corsa più indietro riparte da un gen basso (`worker.js:28`, `importRun` `evolve.js:273-279`). Con la regola `gen <= lastGen → ignore` e `lastGen` mai resettato, il live della **nuova** corsa resta muto per sempre (gen 1..N ≤ lastGen vecchio). È un caso d'uso normale, non un angolo. | High | Resettare `lastGen` a ogni inizio corsa: il pannello emette `onGeneration(summary)` **anche** su `'started'` (entrambi i `post` di `worker.js:15` e `worker.js:28`, e l'equivalente sincrono `ga-panel.js:149`); la politica ignora il payload (`best == null` a gen 0) ma l'app azzera `lastGen`. In alternativa un token di corsa in `view`. Va scritto nel piano: oggi non c''è. |
| **A-2 `best == null` può avvenire anche a gen > 0.** `promote()` azzera i punteggi di TUTTA la popolazione, elite inclusi (`evolve.js:196-204`), e la summary successiva arriva solo allo `step` dopo. Se l'utente preme `Interrompi` (o scatta il budget, `evolve.js:212`) nell'intervallo tra promozione e screening, il `'done'` porta `summary.best === null` a gen > 0. La regola "ignore su best nullo" copre il caso **solo se non viene special-casata su gen 0** come il motivo D2-i lascia intendere. | Medium | Regola unica: `best == null → ignore`, senza condizione sul gen; documentare nel test (`live-view.test.mjs`: summary sintetica gen>0 con best null). |
| **A-3 Payload differito per riferimento: mutazione silenziosa dei geni (solo percorso sincrono).** `summary.best.genes` è un riferimento all'individuo (`evolve.js:116`); nel percorso worker il `postMessage` clona, nel percorso sincrono NO. Se la politica defera su pausa e `promote()` muta in-place i geni dell'elite (`evolve.js:200-202`), al ripristino l'applicazione mostra geni **diversi da quelli che hanno prodotto il punteggio** — viola AC-1 e Q5 in silenzio. | High | Snapshot alla ricezione (o al defer): deep copy `JSON.parse(JSON.stringify(...))` in `app.js` prima di conservare il payload — 17 geni, costo nullo. Va dichiarato nel piano con il motivo (promote muta in place). |
| **A-4 Ordine defer/sospensione: il payload differito può sovrascrivere la vista manuale.** Sequenza: pausa (defer, payload conservato) → azione manuale di vista (sospeso) → ripristino pausa → se il defer si applica comunque, la vista dell'utente viene sovrascritta mentre lo stato dichiara "sospeso". Violazione diretta di Q3/AC-6. | High | Azzerare il payload differito quando la modalità passa a `sospeso`; al ripristino della pausa applicare il defer **solo se** mode === `armato`. Due righe, ma vanno scritte nel piano. |
| **A-5 `keepCamera` con `n` cambiato: trappola d'ordine di assegnazione.** `reset(genes, seed, n, {keepCamera})` deve confrontare il **nuovo** n con il **vecchio** `state.n` **prima** di assegnare `state.n = n` (`app.js:26`). Se l'implementazione assegna prima, `keepCamera` non scatta mai (o sempre, a seconda del verso). In più: l'utente può cambiare N del pannello a corsa in corso → box cambia (`boxFor`, `app.js:23`) → recentraggio a sorpresa. | Medium | Confronto pre-assegnamento, esplicitato nel piano + asserzione in `#galive` (apply con stesso n → camera intatta; apply con n diverso → ricentra). Il recentraggio su cambio box è regola dichiarata (già nell'etichetta o nella nota del piano). |
| **A-6 Gli stub headless sono DUE, non uno.** Il piano nomina gli stub negli hook di `#gaworker` (`app.js:175`) ma non l'oggetto stub dei modi headless in `app.js:99` (`{showSummary, setRunning}`): se il codice live chiama `ga.setLive(...)`, lì manca il membro → TypeError in `#selftest`/`#gatest` → `--ga` 7/7 e selfcheck rotti. Inoltre `#galive` va aggiunto (o no) alla lista `headless` (`app.js:98`) con la conseguenza opposta: se NON è headless, costruisce il pannello reale e deve uscire prima del loop rAF come `#gatest` (`app.js:222`). | High (rompe suite esistenti se mancato) / mitigazione banale | Piano esplicito: stub `app.js:99` += `setLive: function () {}`; `#gaworker` hooks += `onGeneration`/`onLiveToggle`; `#galive` aggiunto a `headless` con stub completo, e costruzione esplicita del percorso sincrono come `#gaworker` fa per il pannello. |
| **A-7 Stato "armato" dopo fine corsa: etichetta stantia.** Al `'done'`/`'error'` (`worker.js:24-25`, `ga-panel.js:135,138`) la vista resta all'ultima generazione applicata e la checkbox dice "armato": nessun evento arriverà più. L'utente non distingue "in attesa" da "finito". Q3-adiacente. | Medium | Su fine corsa (dedup-ignore del `'done'` con `stopped` non nullo nella summary, `evolve.js:117`) aggiornare l'etichetta a uno stato terminale ("corsa ferma/terminata, ultima vista gen X"). |
| **A-8 Salvataggio dell'etichetta su import/resume non deciso.** L'import ripristina gen/history/bestEver (`worker.js:28`): il live mostra la generazione della corsa **precedente** finché non arriva un `'progress'` — stato inconsistente visibile (pannello che dice gen 47, etichetta live che dice gen 12 della corsa di prima). È il volto Q3 di A-1. | High (con A-1) | Con la mitigazione A-1 (reset su `'started'`), decidere e dichiarare: o (i) su import armato si applica subito il best ripristinato, o (ii) l'etichetta si azzera e la vista parte dalla generazione successiva. Entrambe oneste; l'importante è che sia **scritta nel piano**, oggi non lo è. |
| **A-9 Modifica manuale dei cursori geni mentre armato: edit persi.** L'utente che ritocca uno slider a corsa in corso vede il proprio edit sovrascritto al minuto successivo da `panel.setGenes` (la sospensione scatta su azioni dichiarate — Applica/preset/import — non su un edit in corso, che non emette eventi). | Medium | Sospendere (o differire) al primo evento `input` su un cursore (il pannello può esporlo), oppure dichiarare il comportamento nell'etichetta. Minimo: documento + follow-up. |
| **A-10 Debito minore: `SIM_ORDER` includerebbe un file `ui/`.** `tests/load.mjs:9-10` si chiama SIM_ORDER ma caricherebbe `src/ui/live-view.js`; innocuo per `worker.test.mjs` (sandbox separata, `worker.test.mjs:16-19`) ma è un nome che mente. Posizione in `JS_ORDER` (`build.mjs:13-17`) deve precedere `app.js`. | Low | Commento/rename al prossimo tocco di `load.mjs`; posizione dichiarata nel piano. |

**Punti verificati a favore (non findings):** l'hook `onGen` esiste già (`evolve.js:262`) quindi AC-3 regge per costruzione; `applyLive` senza `panel.message` evita lo spam per generazione (il difetto iii di B); `bestEver.genes` è già una copia profonda congelata (`evolve.js:220`), quindi il confronto `belowBestEver` non soffre del problema A-3; nessun nuovo timer (`build.mjs:40-46` rispettato: flusso event-driven).

### Approach B — "Il pannello applica direttamente" (già respinto dall'Architect)

Confermo e aggiungo un punto non citato:

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| B-1 Camera recentrata a ogni generazione + mancanza di `state.paused` + politica DOM-bound: già dimostrati dall'Architect (i–iv). Li dato per acquisiti. | High strutturale | Nessuna dentro B: ogni riparazione (keepCamera, vista pausa, dedup) richiede hook e stato in `app.js` → diventa A. |
| B-2 **Nessuna deduplica**: il `'done'` (`worker.js:24`) riapplica gli stessi geni → reset scena + recentraggio camera + un altro `panel.message` ("Individuo del GA applicato", `app.js:101`) a fine corsa, senza nuovo contenuto. | Medium | Guardia `gen` nel pannello — ma è politica di vista nel pannello: stesso vizio di coesione. |
| B-3 **`panel.message` per generazione cancella gli errori**: `refs.msg` è un slot singolo last-write-wins (`panel.js:131`) — un "Genoma non valido" verrebbe sovrascritto dal prossimo aggiornamento live. Fail-silently su Q5. | High | Canale dedicato (cioè la `.galive` di A). |
| B-4 Suite: worker.test 9/0 e --ga 7/7 resterebbero verdi, ma AC-1 perde la verifica automatica (politica non pura). | Medium | Nessuna in B. |

### Approach C — "Nuovo messaggio worker" (eliminato)

Confermo l'eliminazione su tutte e tre le basi dell'Architect (AC-3: `ga/worker.js` ∈ bundle protetto `build.mjs:20-23`; zero informazione nuova rispetto a `summary.best`+`bestEver`, `evolve.js:116-117`; protocollo congelato atteso da `worker.test.mjs:26-31`, NRC-A-026). Nessun finding aggiuntivo: il caso è chiuso.

### Explorer 1 — "Il GA ha la sua finestra" (secondo canvas nel pannello)

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| E1-1 **Costo di un secondo renderer permanente**: due contesti WebGL che disegnano insieme può dimezzare la fluidità (AC-5) su hardware modesto; e il pannello è un `<details>` (`ga-panel.js:13`): chiuso, il canvas è nascosto ma il loop continuerebbe a bruciare GPU/frame. | High | Skip del draw quando `box.open === false` (DOM lecito in `ui/`); tetto N già previsto (60–120); pausa della finestrella quando la corsa è ferma. Va misurato, non assunto. |
| E1-2 **Headless/WebGL**: `#gaworker` costruisce il pannello reale (`app.js:175`) → la seconda finestra girerebbe anche lì, sotto `--disable-gpu` (`verify-page.mjs:46`) un secondo contesto WebGL può fallire → rischio sul 5/5 `--dom`. | High | Guardia try/catch attorno al secondo renderer + fallback "finestra non disponibile" (testo), come fa `app.js:18` per il renderer principale. |
| E1-3 **Politica di vista sepolta nel DOM del pannello**: quale individuo, quando, etichetta — tutto in `ga-panel.js` → AC-1 non verificabile in Node a meno di estrarre `decide`... che è esattamente il modulo di A. Il risparmio di A-Explorer-1 è illusorio per la parte decisionale. | Medium | Estrarre comunque la politica pura (riuso del `live-view.js` di A): Explorer 1 sostituisce l'*esecuzione*, non la *politica*. |
| E1-4 **Lettera della richiesta**: "la scena 3D mostra" — Explorer lo dichiara; se l'Owner intende LA scena, l'alternativa fallisce AC-1 del PO ("zero azioni" è soddisfatto, ma il target visivo è un altro). Non è un difetto tecnico: è ambiguità di requisito che l'Arbiter deve sciogliere. | Medium (governance) | Domanda esplicita all'Owner O registro come follow-up ("finestra GA" come modalità aggiuntiva). Nessuna mitigazione tecnica: è una scelta. |
| E1-5 Punti forti confermati: Q3 per costruzione (scena utente intoccata), Q5 per collocazione. | — | — |

### Explorer 2 — "La scena tira" (slot + polling dal loop di rendering)

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| E2-1 **rAF throttled in background**: a tab in secondo piano il browser sospende rAF → nessuna applicazione finché l'utente non torna; con il push (A) l'applicazione avviene comunque (i messaggi worker arrivano). Divergenza di comportamento tra foreground e background non dichiarata. (Nota: applicare mentre nascosto è lavoro sprecato — il pull è *anche* più saggio — ma la differenza va decisa, non subita.) | Medium | Dichiarare la semantica scelta ("la vista si aggiorna al ritorno sul tab") oppure forzare un apply sul primo frame dopo il rientro (che il pull fa gratis). |
| E2-2 **Verificabilità**: `#galive` non può riusare il loop rAF (i modi headless escono prima, `app.js:222`) → serve comunque un driving esplicito della stessa `decide`+apply → si ricostruisce il test di A con un motore in più. Il guadagno rispetto ad A si riduce al solo momento dell'applicazione. | Medium | Comporre con A (Explorer stesso lo dice): slot come variante del trigger, non come sostituto del modulo. |
| E2-3 Lo slot deve comunque contenere dedup/`seen`, pausa, confini di corsa (A-1): il polling non elimina NESSUNO dei finding di A, li rilocà. | Medium | Stesse mitigazioni di A. |
| E2-4 Punto forte reale: l'applicazione atterra in un istante scelto dal possessore della scena; composizione pulita con Explorer 3. | — | — |

### Explorer 3 — "Regia televisiva" (taglio al confine di ciclo)

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| E3-1 **Deviazione dalla lettera**: l'Owner ha chiesto "alla fine di ogni generazione la scena mostra"; il taglio al confine mostra **più tardi**. Con cicli ~20 s simulati a velocità 1× e generazioni ogni ~40–75 s, il ritardo è spesso accettabile; a velocità bassa o con individui lenti la vista resta indietro di generazioni. | Medium | Tetto di frame già previsto (Explorer lo dichiara) + l'etichetta mostra SEMPRE il gen effettivamente mostrato (già in A) → il ritardo è onesto, non nascosto. Oppure: opzione/follow-up, non base. |
| E3-2 **Interazione con la pausa**: `frames` avanza anche in pausa (`app.js:64`) quindi il tetto scatta pure in pausa — ma la regola "pausa vince" (differimento) deve avere la precedenza sul taglio, altrimenti la vista cambia mentre l'utente ha congelato la scena. Conflitto non arbitrato nel testo dell'Explorer. | High | Ordine esplicito delle regole nella politica: pausa > sospensione > confine di ciclo > tetto. Il confine è un *modificatore del momento*, mai un override della precedenza. |
| E3-3 **Complessità di rilevamento**: "confine di ciclo" = incremento di `cyc.full` (`app.js:48-51`) tra due campionamenti; individui che non chiudono cicli cadono sul tetto (dichiarato). Il rilevatore consuma `obs` della vista corrente: se la vista è appena stata applicata, il contatore riparte — servono contatori per-individuo-mostrato. Stato in più, test in più. | Medium | Contatori reset in `applyLive`; test del tetto in `live-view.test.mjs` con una vista sintetica che non cicla. |
| E3-4 Punto forte reale e verificato: la fitness conta cicli e pavimenti per fase (D-017-GA §1) → mostrare cicli interi allinea la vista alla semantica del punteggio. | — | — |

### Explorer 4 — "Live come modo della pagina" (`#live&pop=…&gens=…`)

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| E4-1 **Non serve il caso d'uso primario**: la richiesta dell'Owner è vivere l'evoluzione **nella sessione interattiva** (con la propria scena, i propri gesti); `#live` è una seconda pagina spettatore. Come SOSTITUTO di A fallisce AC-6 nella pagina normale e la lettera della richiesta; come AGGIUNTA è a buon mercato e coerente. | High (come sostituto) / Low (come aggiunta) | Trattarlo come follow-up aggiuntivo (magari composto con A), non come piano. |
| E4-2 **Perdita di corse lunghe**: `&gens=50` ≈ 50+ minuti di ricerca; un cambio/refresh dell'hash (l'uscita dichiarata dal modo) distrugge la corsa senza persistenza. Il problema esiste già oggi ma il modo lo rende il caso NORMALE. | High (se adottato) | Auto-export del run su `'done'` (il canale `onRunText`/`export` esiste già, `worker.js:27`) o conferma prima dell'uscita; minimo: dichiarazione nel piano. |
| E4-3 **Controlli "inerti" sottospecificati**: la pausa è del renderer o della ricerca? Un pulsante inerte senza motivo visibile è esattamente uno stato incoerente (Q3). | Medium | Elenco esplicito dei controlli disabilitati + perché, visibile nel modo. |
| E4-4 Config dall'hash: solo `pop`/`gens` specificati; N/t/seed/fedeltà restano default — coerente con `#gatest` (`app.js:194-197`) ma va scritto. Verificabilità buona (pattern `#gatest`). | Low | Dichiarare i parametri accettati e i default. |

### Explorer 5 — "Piano minimo" (un hook, politica inline, riuso `panel.message`, estensione `#gatest`)

| Finding | Severity | Mitigazione |
|---------|----------|-------------|
| E5-1 **`panel.message` come etichetta live cancella gli errori** (slot singolo, `panel.js:131`): identico al finding B-3. L'"onesta etichetta persistente" di AC-2/Q5 non è raggiungibile su un canale transitorio condiviso con errori e avvisi. | High | Elemento `.galive` dedicato — cioè una parte del costo di A che Explorer 5 dichiara di evitare è in realtà inevitabile. |
| E5-2 **Rami di politica non testati in Node**: `#gatest` dumpa `best.genes` del RUN (`app.js:204-207`), non i rami defer/ignore/dedup/belowBestEver/sospeso della POLITICA. Quei rami sono esattamente dove vivono A-1…A-8 (confine di corsa, null a gen>0, ordine defer/sospensione). Inline senza test = il debito si concentra sui casi più fragili. | High | Se si sceglie la minimalità: estendere `#gatest` con flag d'hash che forzano i rami (`&paused`, `&dupgen`, `&gen0`…) — ma a quel punto il file di test Node è più semplice del wiring d'hash. L'estrazione differita (l'argomento di proporzione dell'Explorer) è legittima come PRINCIPIO, debole qui perché il secondo consumatore (#galive/verifica) arriva nello stesso ciclo. |
| E5-3 **Q1 resta**: serve comunque un controllo arm/disarm ("un solo booleano `liveArmed`" — armato da cosa?). Il risparmio reale rispetto ad A è il modulo + il file di test + il wiring, non l'UX. | Medium | Checkbox comunque necessaria: dichiararlo. |
| E5-4 Condivide A-1…A-9 (stessi edge case, minore protezione). | High | Mitigazioni di A, obbligatori anche qui. |

---

### Item permanenti — UX Coherence (Q3, Q5)

**Q3 — L'utente può raggiungere uno stato inconsistente?**
Sì, in quattro modi, tutti mitigabili:
1. *Confine di corsa / import* (A-1, A-8): etichetta live che racconta la corsa precedente mentre il pannello ne mostra un'altra. Mitigazione: reset di `lastGen` + etichetta su `'started'`.
2. *Ordine pausa→manuale→ripristino* (A-4): stato "sospeso" che però applica il differito. Mitigazione: cancellare il defer alla sospensione.
3. *Edit slider mentre armato* (A-9): edit utente sovrascritti senza evento di avviso. Mitigazione: sospendere al primo `input` o dichiararlo.
4. *Fine corsa con checkbox armata* (A-7): "armato" che non significa più nulla. Mitigazione: stato terminale visibile.
Explorer 1 dissolve Q3 per costruzione (punto forte, verificato); Explorer 4 lo sposta nella URL ma crea il punto E4-3 (controlli inerti senza motivo).

**Q5 — Un input sbagliato produce output silenziosamente sbagliato?**
Sì, in tre modi:
1. *Divergenza N/seed vista/punteggio* (scena 200/1 vs screening 120/11, fatto F4): l'utente crede di vedere la simulazione punteggiata. Mitigazione: etichetta persistente con le due fedeltà (A la prevede; B ed E5 no — B-3/E5-1 la rendono transitoria).
2. *Geni mutati nel defer sincrono* (A-3): l'applicazione mostra geni diversi da quelli che hanno fatto il punteggio, senza alcun segnale. Mitigazione: deep copy al defer.
3. *`belowBestEver` dopo promozione*: il confronto è tra record L1 e best di una generazione L2 — il flag resta onesto ma andrebbe mostrato insieme al livello (`summary.level`, `evolve.js:115`) per non far leggere "regressione" ciò che è "cambio di livello". Mitigazione: livello nell'etichetta. Low.

### Copertura test (doveri NRC / Article 25) — per candidato

| Candidato | worker 9/0 (NRC-A-026) | verify-page --dom 5/5 | --ga 7/7 | scena 6/6, core 66/0 | AC-1 automatico |
|---|---|---|---|---|---|
| **A** | Verde (worker/evolve intatti, verificato: `onGen` esiste già) | Verde **solo con** stub A-6 (due stub, non uno) | Verde **solo con** stub A-6 in `app.js:99` | Verde per costruzione (nessun tocco a `sim/`,`ga/`) | Sì (`live-view.test.mjs` + `#galive`) |
| **B** | Verde | Verde (usa `onApplyGenes`, già stubbato in `#gaworker`) | Verde | Verde | **No** |
| **C** | **Rosso** (protocollo congelato rotto) | — | — | — (viola AC-3) | — |
| **E1** | Verde | A rischio (E1-2: secondo WebGL sotto `--disable-gpu`) | Verde | Verde | Solo se estrae la politica (E1-3) |
| **E2** | Verde | Verde | Verde | Verde | Sì se composto con la `decide` di A |
| **E3** | Verde | Verde | Verde | Verde | Sì (estende `decide`, più rami E3-3) |
| **E4** | Verde | Verde (modo nuovo verificabile) | Verde | Verde | Sì (pattern `#gatest`) |
| **E5** | Verde | Verde | Verde (con estensioni) | Verde | **Parziale** (E5-2: rami non coperti) |

### Ranking (dal più rischioso al meno rischioso)

1. **C** — rompe un vincolo costituzionale del progetto (AC-3 + protocollo congelato): non un rischio, un divieto.
2. **B** — preserva strutturalmente le violazioni P3 (camera, pausa, spam) e perde AC-1; ogni riparazione converge in A.
3. **Explorer 4 come sostituto** — non serve il caso d'uso primario + perdita di corse lunghe (E4-1, E4-2). Come aggiunta scende all'ultimo posto.
4. **Explorer 1** — secondo renderer: costo permanente (E1-1), fragilità headless (E1-2), politica da estrarre comunque (E1-3); Q3/Q5 fortissimi.
5. **Explorer 3** — valore semantico reale ma arbitrato pausa/taglio non risolto (E3-2) e deviazione dalla lettera (E3-1); migliore come opzione/follow-up su A.
6. **Explorer 5** — condivide TUTTI gli edge case di A con meno protezione (E5-1, E5-2); è "A con l'estrazione rinviata" e il secondo consumatore arriva nello stesso ciclo.
7. **Explorer 2** — rilocazione del trigger, non un'alternativa: eredita A-1…A-9 e aggiunge la dipendenza da rAF (E2-1); composizione ragionevole.
8. **Approach A** — meno rischioso in assoluto, CON le mitigazioni A-1…A-8 scritte nel piano; senza di quelle il rischio sale al livello di E5.

### Verdict

**Approcci UNACCETTABILI:**
- **C** — viola AC-3 (modifica a `ga/worker.js`, bundle protetto `build.mjs:20-23`), aggiunge zero informazione (`evolve.js:116-117`) e invalida il protocollo congelato di `worker.test.mjs:26-31` (NRC-A-026). Nessuna mitigazione: è il caso a essere vietato, non l'implementazione.
- **B** — le violazioni Q3/AC-6 sono nella struttura (camera recentrata per costruzione, `app.js:29-31`; pausa invisibile al pannello, `app.js:20-21`), e B-3 rende l'onestà AC-2/Q5 transitoria. Ogni mitigazione lo trasforma in A con passi in più.
- **Explorer 4 come SOSTITUTO del live in pagina** — non serve la richiesta dell'Owner nella sessione interattiva e istituzionalizza la perdita di corse lunghe. (Accettabile, anzi consigliabile, come follow-up aggiuntivo.)

**Accettabili con mitigazioni:**
- **Approach A** — a condizione che il piano di implementazione incorpori esplicitamente: **A-1/A-8** (reset di `lastGen` e dell'etichetta su `'started'`, entrambi i `post` `worker.js:15`/`worker.js:28`, decisione scritta sul comportamento al resume), **A-3** (deep copy del payload al defer, percorso sincrono), **A-4** (defer cancellato alla sospensione), **A-6** (due stub headless + wiring `#galive`), **A-5/A-7/A-9** (confronto pre-assegnamento, stato terminale, edit slider). Nessuna di queste è opzionale: sono i punti dove A fallirebbe in uso normale.
- **Explorer 2 e 3** — accettabili come varianti/composizioni SULLA struttura di A (trigger a cadenza di scena; taglio al confine di ciclo con l'ordine di precedenza pausa > sospensione > confine > tetto), da valutare come follow-up o opzioni, non come base.
- **Explorer 1** — accettabile solo con estrazione comunque della politica pura (E1-3), guardia WebGL headless (E1-2), skip a pannello chiuso (E1-1), e previo chiarimento dell'Owner sulla lettera della richiesta (E1-4). Peso-specifico maggiore di A per lo stesso problema.
- **Explorer 5** — accettabile solo se accetta l'elemento etichetta dedicato (E5-1) e una copertura dei rami di politica equivalente a `live-view.test.mjs` (E5-2); a quel punto il differimento dell'estrazione va giustificato contro il fatto che il secondo consumatore arriva nello stesso ciclo.

**Nota per l'Arbiter:** nessun finding è Critical secondo la scala (nessun caso "nessuna mitigazione disponibile" tra i candidati vivi); la differenza tra A ed E5 non è la correttezza dei rami — è identica — ma **quanti di quei rami saranno testati prima che l'utente li trovi**.

---

### Nota di diversità cognitiva (Step 1 — risposta con evidenza, modalità single-session)

[COORDINATOR]: Gli Step 3–5 sono stati eseguiti come **subagent con contesto fresco** (dichiarato in ciascuno). Evidenza del contributo di ciascuno rispetto al precedente:
- **Step 3 (Architect)** ha prodotto la scomposizione, le quattro dimensioni di progetto D1–D4 e i vincoli strutturali (giuntura di purezza, hook, state machine). Verifiche indipendenti: `runFor(run, gens, onGen)` esiste già — quindi il percorso sincrono non richiede modifiche a `ga/`.
- **Step 4 (Explorer)** ha aggiunto ciò che l'Architect non aveva: il ripensamento del **campo di problema** ("la scena cambia una volta al minuto — il conflitto vero è il minuto tra gli scambi"), l'alternativa spaziale (finestra GA), l'inversione pull/push, il riuso della URL come sistema di stati, e la sfida di proporzione sul modulo puro. Cinque alternative, tre delle quali sfidano esplicitamente D1a/Q1/Q3 di Step 3: non una riformulazione.
- **Step 5 (Critic)** ha aggiunto ciò che né Architect né Explorer avevano: **dieci finding nuovi sul candidato raccomandato** (A-1…A-10), di cui quattro High su casi d'uso normali (confine di corsa, mutazione in-place nel defer sincrono, ordine defer/sospensione, doppio stub headless), più il finding B-3 (slot `panel.message` singolo) che invalida da solo l'Alternativa 5. Ogni riga citata è stata riverificata dal Critic in proprio, non ereditata.
Nessuno step è una parafrasi del precedente: la nota è soddisfatta con evidenza.

## Step 7 — Builder

[BUILDER (Step 7)]:

**(eseguito inline — dichiarazione di trasparenza: il Builder lavora sull'artefatto accumulato in `current.md` e i suoi finding-riferimenti sono già tutti nel file; la regola 4 della deroga copre gli Step 4–6 e 9, qui dichiaro comunque inline per rendere l'assenza di contesto fresco visibile e compensata con la riverifica dello SCIENTIST allo Step 9).**

### Piano di implementazione — "Best live per generazione" (lab3d, prossimo ciclo)

**Base:** Approach A dell'Architect **con tutte le mitigazioni A-1…A-10 del Critic incorporate come obblighi**, non come opzioni. Dimensioni confermate: D1a (evento panel→app), D2a (migliore di generazione + flag di regressione + livello), D3a (riproduzione indicativa etichettata), D4 (percorsi worker e sincrono + modi headless). **E-1-4 è già risolto dall'Owner**: alla domanda preliminare ha scelto "Best live per generazione — la scena 3D mostra automaticamente il miglior individuo" (risposta registrata in sessione): LA scena, non una finestra secondaria.

#### Decisioni di progetto chiuse qui (le aperture lasciate dai passi precedenti)

| ID | Decisione | Motivo |
|----|-----------|--------|
| DEC-1 | **Confine di corsa e resume (A-1 + A-8):** il pannello emette `onGeneration(summary)` **anche su `'started'`** (sia `worker.js:15` create sia `worker.js:28` import, e l'equivalente sincrono in `ga-panel.js`). L'app, su `'started'`: azzera `lastGen`, azzera l'etichetta e **applica subito** il migliore se `summary.best != null` (caso import: la pop importata ha i punteggi, `exportRun` serializza `pop` con `score`). Corsa nuova: `best == null` a gen 0 → nessuna applicazione, solo reset. | Una sola regola ("applica se c'è un best") copre create e import senza token di corsa né stati speciali. |
| DEC-2 | **`best == null → ignore` senza condizione sul gen** (A-2). | Copre gen 0 e la finestra post-`promote()` interrotta. |
| DEC-3 | **Snapshot profondo alla ricezione** in `app.js` prima di qualunque conservazione (defer incluso) — A-3. | `promote()` muta i geni in place (`evolve.js:200-202`); il percorso sincrono passa per riferimento. |
| DEC-4 | **Precedenza: pausa > sospensione > dedup > applicazione.** Il defer si applica al ripristino **solo se** `mode === 'armato'`; il passaggio a `sospeso` **cancella** il defer (A-4). | Il payload differito non può mai sovrascrivere una vista che l'utente ha preso in mano. |
| DEC-5 | **`keepCamera` con confronto pre-assegnamento** (`app.js:25-33`): il nuovo `n` si confronta con il vecchio `state.n` **prima** di `state.n = n` (A-5). Recentraggio dichiarato quando il box cambia. | Trappola d'ordine chiusa nel piano, asserita in `#galive`. |
| DEC-6 | **Stato terminale visibile**: su `'done'` con `summary.stopped` non nullo l'etichetta passa a "corsa ferma (motivo), ultima vista gen X" (A-7). | "Armato" dopo la fine è una menzogna di stato. |
| DEC-7 | **Etichetta dedicata `.galive`** (canale proprio, mai `panel.message` — B-3/E5-1). Contenuto obbligatorio: modo; generazione, punteggio e **livello** dell'individuo mostrato; fedeltà della vista (N/seed correnti); fedeltà del punteggio (dalla `config()` della corsa); dicitura "riproduzione indicativa"; flag "sotto il massimo storico" quando `belowBestEver`. | Q5: il livello evita di leggere "regressione" in un cambio L1→L2 (finding permanente 3 del Critic). |
| DEC-8 | **Edit dei cursori mentre armato: comportamento dichiarato, non gestito** (A-9): l'etichetta/nota dichiara che gli edit non applicati vengono sovrascritti alla generazione successiva; follow-up F-2 (sospensione al primo evento `input`). | Sospendere su `input` aggiunge una superficie di eventi al pannello: costo ora, valore dopo l'uso reale. Differito con giustificazione, non nascosto. |
| DEC-9 | **Semantica in background: push** (E2-1): l'applicazione avviene comunque quando il tab è in secondo piano; il disegno avviene al rientro (rAF). Differenza dichiarata nel commento del modulo. | Il flusso resta event-driven; nessun lavoro aggiuntivo. |
| DEC-10 | **Checkbox "Diretta", default OFF** (Q1): indipendenza da "Avvia" documentata nel commento di testa di `ga-panel.js` (governa la *vista*, non la *ricerca*). | Step 2/3, P2. |

#### Task (in ordine di commit; ogni commit lascia le suite verdi)

| # | Task | File | Specifica |
|---|------|------|-----------|
| **T1** | Politica pura | `src/ui/live-view.js` (nuovo) | `L3.LiveView.decide(summary, view) → {action: 'apply'\|'defer'\|'ignore', genes, gen, score, level, belowBestEver, reason}`. `view = {mode, paused, lastGen}`. Ordine delle regole: `mode!=='armato'` → ignore; `summary.best==null` → ignore (DEC-2); `gen <= lastGen` → ignore; `paused` → defer; altrimenti apply. `genes` nel risultato è **sempre** deep copy. Nessun DOM, nessun timer, nessuna clock. |
| **T2** | Trasporto | `src/ui/ga-panel.js` | (a) checkbox "Diretta" default OFF + `hooks.onLiveToggle(on)` (guardato); (b) `hooks.onGeneration(summary)` guardato, emesso su `'started'`, `'progress'`, `'done'` (percorso worker) e su create + per generazione via `runFor(run, g, emitGen)` (percorso sincrono, `evolve.js:262`); (c) return += `setLive(label)` che rende la `.galive` (contenuto DEC-7); (d) commento di testa aggiornato al contratto pannello→app. |
| **T3** | Esecuzione e stato | `src/app.js` | Macchina a stati `off\|armato\|sospeso` + `lastGen` + `deferred`; handler `onGeneration` (DEC-1/2/3/4); `applyLive(genes, info)` = `panel.setGenes` + `reset(genes, state.seed, panel.n(), {keepCamera})` (DEC-5) + `ga.setLive(...)`; sospensione su azioni manuali di vista (`onApplyGenes`, `onReset` da form, `onImport`, "Mostra" archivio) con motivo visibile; stato terminale (DEC-6); dichiarazione edit cursori (DEC-8). **Stub:** `app.js:99` += `setLive: function () {}`; `#gaworker` (`app.js:175`) += `onGeneration`, `onLiveToggle`; `headless` (`app.js:98`) += `galive`. |
| **T4** | Etichetta | `src/page.css` | `.galive` accanto a `.gastatus` (`page.css:38-39`). |
| **T5** | Wiring | `tools/build.mjs`, `tests/load.mjs` | `JS_ORDER` += `src/ui/live-view.js` **prima di `app.js`**; `SIM_ORDER` += idem con commento sul nome che mente (A-10). |
| **T6** | Test politica | `tests/live-view.test.mjs` (nuovo) | Casi: apply base (identità geni per `JSON.stringify` con `summary.best.genes`); ignore su `best==null` a gen 0 **e** a gen>0 (A-2); ignore su modo off; dedup `gen <= lastGen` (il `'done'` duplicato non riapplica); defer su pausa **con verifica di immutabilità**: mutare i geni sorgente dopo `decide` non cambia la decisione (A-3); `belowBestEver` incluso il caso post-`promote()`; livello propagato; `'started'` con best (import) → apply, senza best → reset (DEC-1). |
| **T7** | Test integrazione | `src/app.js` + `tools/verify-page.mjs` | Nuovo modo `#galive` (pattern `#gatest`, `app.js:193-222`): percorso sincrono pop 6/gens 3/n 80/t 10, live armato, dump `LIVE <JSON>` con: geni applicati per generazione (confronto con `summary.best.genes`), camera invariata tra applicazioni a N costante, `litPixels > 0` dopo l'ultima applicazione. `verify-page.mjs`: modalità `--live`; `--dom` += presenza del controllo "Diretta" (check esistenti 5/5 invariati). |
| **T8** | Doveri NRC/matrice | `memory/validation/*` (al Librarian del ciclo di implementazione) | Esecuzione matrice completa: `worker.test.mjs` 9/0 (intoccato), `core.test.mjs` 66/0, `verify-page --dom` (5/5 + nuova), `--ga` 7/7, `--live` nuova, scena 6/6, build determinismo. Nuova voce NRC **Type-A** (live-view + `#galive`) e aggiornamento della procedura **L3-7/C-1704** per usare la vista live come veicolo del giudizio visivo. Matrice: L3-6 estesa. |

**Stima:** ~350–450 righe totali (di cui ~150 di test); complessità Low-Medium; nessun file in `sim/`, `ga/`, `render/` toccato (AC-3 per costruzione — la giuntura `build.mjs:25-33` resta verde).

#### Risposta esplicita ai finding (Critic)

| Finding | Risposta |
|---|---|
| A-1 | DEC-1 (emissione su `'started'`, reset `lastGen`) — nel piano, task T2(b)/T3 |
| A-2 | DEC-2 — regola unica senza condizione sul gen; caso di test T6 |
| A-3 | DEC-3 — deep copy alla ricezione; test di immutabilità T6 |
| A-4 | DEC-4 — defer cancellato alla sospensione; applicato al ripristino solo se armato |
| A-5 | DEC-5 — confronto pre-assegnamento; asserzione camera in T7 |
| A-6 | T3 stub **doppi** (`app.js:99` + `#gaworker`) + `headless` += `galive` |
| A-7 | DEC-6 — stato terminale visibile |
| A-8 | DEC-1 — opzione (i) dell'alternativa del Critic: apply immediato del best importato; una regola sola |
| A-9 | DEC-8 — **differito con giustificazione** (dichiarato nell'etichetta; follow-up F-2). Non nascosto. |
| A-10 | T5 — commento esplicito; posizione dichiarata |
| E1-1/E1-2/E1-3 | Non applicabili: Explorer 1 non adottato (E-1-4 risolto dall'Owner: LA scena). Registrato come follow-up F-4 |
| E2-1 | DEC-9 — semantica push dichiarata |
| E3-1/E3-2/E3-3 | Non adottato nella base (deviazione dalla lettera della richiesta); l'ordine di precedenza DEC-4 lo rende componibile in futuro. Follow-up F-1 |
| E4-1/E4-2/E4-3 | Non adottato come sostituto (Critic: inaccettabile); follow-up F-3 con auto-export del run |
| E5-1/E5-2 | Non adottato: l'etichetta dedicata e i test dei rami sono parte del piano (T4, T6) |

**Destroyer (Step 6):** non eseguito per decisione di Track (Step 1) — superficie avversariale assente (pagina locale, nessuna rete, nessun input esterno nuovo). I casi "avversari" residui (utente che combatte la vista) sono coperti da Q3/AC-6 e dalle decisioni DEC-4/DEC-8.

#### Follow-up registrati (NON in questo intervento)
- **F-1** Taglio al confine di ciclo (Explorer 3), componibile su `decide` con l'ordine DEC-4.
- **F-2** Sospensione al primo `input` su cursore geni (A-9).
- **F-3** Modo spettatore `#live` via hash (Explorer 4) con auto-export del run su `'done'` — candidato veicolo naturale per L3-7 su corse lunghe.
- **F-4** Finestra GA secondaria nel pannello (Explorer 1).
- **F-5** Vista `bestEver` come modalità alternativa (D2b).
- **F-6** Allineamento opzionale vista/fedeltà (D3b), dopo L3-7.

#### Self-Test Log

```
Self-Test: SKIPPED
Reason: ciclo di pianificazione — nessun componente cambiato, nessun codice prodotto (scelta esplicita
        dell'Owner: "solo analisi e piano"); non c'è nulla da eseguire.
Risk:   le affermazioni fattuali del piano (API esistenti, comportamenti citati per riga, baseline delle
        suite) potrebbero essere sbagliate e il piano sarebbe inattuabile.
Mitigation: lo SCIENTIST (Step 9) riverifica con esecuzione reale: suite baseline + ogni claim di codice
        citato nel piano. Il piano non è accettabile senza quella verifica.
```

**Confidence:** High sul piano (struttura verificata su codice da tre passi indipendenti; tutti i finding hanno mitigazione incorporata). Medium sulla riuscita al primo colpo del ciclo di implementazione (gli edge case A-1…A-8 sono quelli che emergono nell'uso).

## Step 8 — Optimizer

[OPTIMIZER (Step 8)]:

**(eseguito inline, subito dopo il Builder sull'identico artefatto — dichiarazione di trasparenza analoga allo Step 7.)**

### Semplificazioni adottate (il piano rivisto qui sotto SOSTITUISCE quello del Builder come proposta di lavoro)

1. **`'done'` non passa da `onGeneration`** (rif. T2b del Builder). Il messaggio `'done'` è un duplicato dell'ultimo `'progress'` salvo lo stop (`worker.js:22-24`): invece di emetterlo verso l'app e deduplicarlo nella politica, il **pannello gestisce da solo l'etichetta terminale** sul `'done'` che già riceve (dove già chiama `setRunning(false)`, `ga-panel.js:138`) — la summary con `stopped` ce l'ha già. Emissioni ridotte a `'started'` + `'progress'`; la regola di dedup `gen <= lastGen` resta come rete di sicurezza (percorso sincrono incluso). Un flusso in meno, un caso di test in meno, A-7 comunque soddisfatto.
2. **L'etichetta si assembla in un solo posto: il pannello** (rif. DEC-7). L'app passa a `setLive` solo ciò che **possiede** (modo, motivo, gen/punteggio/livello/`belowBestEver` dell'individuo effettivamente mostrato, stato terminale); il pannello — che già rende righe d'archivio e hint "migliore assoluto" dalle summary (`ga-panel.js:107-122`) — compone la riga di fedeltà (N/seed della vista dalla propria `config()`/`panel.n()`, fedeltà del punteggio dalla `config()` della corsa, dicitura "riproduzione indicativa"). Niente campi duplicati tra app e pannello, nessun rischio che i due canali dicano cose diverse (SPOTU applicato all'etichetta).
3. **`.galive` minimo**: 3–4 regole CSS accanto a `.gastatus`; niente nuove classi di stato oltre una variante colorata per `sospeso`/terminale.
4. **Contratto del pannello documentato una volta sola**: il commento di testa di `ga-panel.js` (già previsto T2d) elenca l'intero contratto pannello→app (hook) e app→pannello (`setLive`, `showSummary`, `callback`); nessun secondo documento.

### Valutato e NON semplificato (con motivo)

- **`live-view.js` come modulo separato vs inline** (la sfida E5): l'estrazione resta. Il secondo consumatore (#galive) arriva nello stesso ciclo e i rami defer/ignore/dedup sono esattamente quelli che il Critic ha marcato High (E5-2): il costo del file è pagato dalla copertura.
- **`#galive` come modo nuovo vs estensione di `#gatest`** (E5-2): il modo nuovo resta. `#gatest` esce prima della costruzione del pannello (`app.js:98-99`) e non esercita il glue app↔pannello che qui va verificato.
- **Applicazione immediata al resume/import** (DEC-1): resta. È la stessa regola "applica se c'è un best" del caso normale — semplifica, non appesantisce.
- **Macchina a stati a tre modi**: non riducibile a due senza perdere la distinzione Critic A-4/A-7 (sospeso ≠ armato; terminale ≠ armato).

### Piano rivisto (delta rispetto allo Step 7)

- **T2(b):** emissioni `onGeneration` su `'started'` e `'progress'` soltanto; **T2(c):** `setLive` riceve il payload minimo di (2) e il pannello compone l'etichetta; gestione terminale locale sul `'done'`.
- **T6:** il caso "dedup del `'done'`" diventa "emissione `'done'` non produce applicazione" (coperto dalla struttura, più il dedup come rete di sicurezza su `gen`).
- **T7:** invariato; `#galive` verifica anche che il messaggio `'done'` terminale aggiorni l'etichetta senza applicare.
- T1, T3 (stub e stato), T4, T5, T8, DEC-1…DEC-10, risposte ai finding, follow-up F-1…F-6: **invariati**. Stima rivista: ~300–400 righe (di cui ~140 di test).

**Il resto del piano Builder, con i delta sopra, è la proposta di lavoro finale.** Nessuna rimozione aggiuntiva sicura individuata.

## Step 9 — Scientist

[SCIENTIST (Step 9)]:

**(eseguito inline — dichiarazione ai sensi della regola 4 della deroga D-012-EXEC: inline con esecuzione reale dei comandi. Il trasferimento di responsabilità dichiarato dal Builder (Self-Test SKIPPED) è stato onorato: ogni claim fattuale del piano è stato riverificato qui, con esecuzione dove eseguibile.)**

### Metodo
1. **Esecuzione delle suite baseline** su cui il piano costruisce (comandi reali, output reale):
   - `node lab3d/tests/worker.test.mjs` → **9 PASS / 0 FAIL**
   - `node lab3d/tests/core.test.mjs` → **66 PASS / 0 FAIL** (incluse le non-regressioni evolve/fitness/observer)
2. **Probe mirato con esecuzione** sui claim **novel** del piano (script monouso fuori repo,
   `%TEMP%/opencode/probe-c019.mjs`, che carica lo stesso codice puro via `tests/load.mjs`):
   - DEC-1a `'started'` a gen 0 → `summary.best === null` → **PASS** (la regola "niente vista su dati assenti" è corretta)
   - `runFor(run, 2, onGen)` invoca la callback 2 volte → **PASS** (l'hook sincrono del piano esiste già, T2b fattibile senza toccare `ga/`)
   - `summary` post-step contiene `best.genes`, `bestEver`, `level` → **PASS** (F1/D2 confermati)
   - **DEC-1b (claim critico per il resume):** `exportRun → importRun → summary.best != null` con geni identici per byte → **PASS** (l'applicazione immediata del migliore al resume è fattibile esattamente come previsto)
   - **A-3:** i geni nella summary sono un **riferimento vivo** nel percorso sincrono (mutazione in place si vede nella summary) → **PASS** (la deep copy DEC-3 è **necessaria**, non prudenziale)
   - Totale probe: **7 PASS / 0 FAIL**
3. **Ispezione del codice** per i claim non eseguibili in Node (DOM/worker wiring): già triplicemente verificata (Architect, Critic con riverifica delle righe, Coordinator) — `ga-panel.js` return/handler, `app.js` stub `app.js:99` e `#gaworker` hooks `app.js:175`, `panel.js` slot messaggio singolo, `build.mjs` giunture.

### Risultati
- **Fattibilità del piano: confermata con esecuzione.** Nessun claim del piano è stato smentito; due claim non ovvi (resume con best importato; necessità della deep copy) sono ora **evidenza**, non ipotesi.
- **Baseline per il ciclo di implementazione: registrata** (worker 9/0, core 66/0 — la matrice di non-regressione su cui T8 dovrà dare gli stessi numeri).

### Copertura per target (matrice di validazione)
| Target | Reachable by automation | Metodo | Status |
|---|---|---|---|
| L3-5 (GA Node) | YES | baseline core 66/0 eseguita in questo step | VERIFIED (piano non la tocca) |
| L3-6 (GA in pagina, incl. live futuro) | YES (contenuto) | baseline worker 9/0 + piano T6/T7 per l'estensione | VERIFIED come fattibilità; l'implementazione è dovere del prossimo ciclo |
| L3-7 / C-1704 (giudizio visivo Owner) | NO (umano) | la vista live è il veicolo previsto (piano T8 aggiorna la procedura) | PENDING_HUMAN — **pre-esistente del ciclo 017**, non creato da questo ciclo |

**Deliverable frontend:** questo ciclo non produce artifact HTML/JS/WGL (piano only) → l'osservazione browser non è applicabile **a questo deliverable**; il piano la impone al prossimo ciclo (`#galive` + `verify-page --live` + item umano L3-7). Dichiarato, non dribblato.

### NRC (Non-Regression Check)
**Skip giustificato per questo ciclo:** nessun modulo elencato nell'intestazione dell'NRC è stato modificato (file toccati nel repo: solo `.swhouse/cycles/current.md` e voci di memoria; il probe è fuori repo). Le suite Type-A sono comunque state eseguite come **verifica del piano** (non come NRC obbligatoria) con esito pieno.

### Ipotesi aperte (non bloccanti, trasferite al ciclo di implementazione)
1. **Costo per generazione di `applyLive`**: un `new L3.Engine` + reset osservatore per generazione — identico all'applicazione manuale esistente (`app.js:100-103`), quindi a priori trascurabile, ma **misurato** solo indirettamente. T7 lo copre indirettamente (`litPixels`, tempi del dump).
2. **Interazione rAF/vista in browser reale**: non verificabile senza l'implementazione; coperta da `#galive` (automatico) + item umano L3-7 (reale).

### Confidence
**High** sulla fattibilità e correttezza fattuale del piano: ogni asserzione eseguibile è stata eseguita; ogni asserzione strutturale è verificata su riga da tre passi indipendenti. **Medium** (dichiarata) sull'assenza di sorprese nel wiring DOM del prossimo ciclo — per questo il piano include T6+T7+item umano prima di dichiarare vinta la funzione.

## Step 10 — Librarian

[LIBRARIAN (Step 10)]:

### Nuove voci di memoria
- **`memory/decisions/2026-12-03-cycle-019-live-view-plan.md`** (D-019-LIVE, status: accepted): la decisione completa — struttura, decisioni DEC-1…DEC-10, alternative scartate con motivo, condizioni C-1901…C-1903, baseline registrate.
- **`memory/patterns/2026-12-03-cycle-019-view-is-not-the-evaluation.md`** (P-019-VIEW): "la vista non è la valutazione" — etichetta dedicata persistente per la divergenza di fedeltà; deep copy dei payload conservati; il motivo accanto al numero quando un valore "peggiora" legittimamente. Riutilizzabile per ogni futura vista di risultati di ottimizzazione.
- **`memory/errors/2026-12-03-glob-no-match-on-existing-directory.md`**: osservazione di ambiente (glob "no match" su directory popolata, win32) — risolta con read diretto; lesson registrata.

### Voci esistenti aggiornate / collegate
- D-017-GA e D-018-GA: citate e collegate dalla nuova decisione (continuità 017→018→019).
- `validation/non_regression_checklist.md` (NRC-A-026) e `validation/validation_matrix.md` (L3-6, L3-7): **nessuna modifica questo ciclo** (nessun modulo toccato, nessun target aggiunto/rimosso); il piano (T8) elenca le estensioni dovute al ciclo di implementazione.

### Cosa è riutilizzabile da questo ciclo
1. Il **piano T1–T8** con le decisioni già chiuse: il ciclo di implementazione parte senza riaprire lo spazio di progetto (C-1901).
2. La **baseline eseguita** (worker 9/0, core 66/0, probe 7/7): i numeri con cui il prossimo ciclo dovrà coincidere.
3. Il **pattern P-019-VIEW**: vale per qualunque strumento che mostri artefatti valutati altrove.

### Matrice di validazione — controllo
- Nessun target di deployment aggiunto/rimosso → nessun aggiornamento dovuto.
- Staleness: `last_updated` della matrice è del 2026-12-02 (ciclo 018) → entro 10 cicli. **Non stantia.**
- L3-7/C-1704: resta `PENDING_HUMAN` come al ciclo 017/018; il piano ne aggiorna la **procedura** al prossimo ciclo (T8).

### NRC — Article 25
Nessun bug segnalato dall'umano è stato corretto in questo ciclo (nessun codice modificato) → nessun nuovo item NRC dovuto ora. Gli item previsti (Type-A live-view/`#galive`; procedura Type-H L3-7 aggiornata) sono **obbligo dichiarato del ciclo di implementazione** (T8).

### Close checklist
- [x] `metrics/summary.yaml` — aggiornato alla chiusura (total_cycles 18→19; decisions 19→20; patterns 13→14; errors 20→21; last_updated 2026-12-03)
- [x] Almeno una voce di memoria scritta (3: decisione, pattern, errore)
- [x] Fallimenti del ciclo registrati in `memory/errors/` (1 voce ambiente; nessun fallimento tecnico nel ciclo — le suite e il probe sono tutti verdi)
- [x] Target di deployment aggiunti/rimossi: nessuno → matrice invariata (dichiarato)
- [x] Documentazione: `docs/MAP.md` e `architecture/` **non esistono in questa istanza** (nessun documento aggiunto/rimosso/reso stantio questo ciclo); la decisione D-019-LIVE è l'ADR del ciclo
- [x] Comandi/procedure/ambiente: nessuna variazione (il probe è monouso, fuori repo)

## Step 11 — Evolution Master

[EVOLUTION MASTER (Step 11)]:

**Cycle quality score: 4** — il protocollo è stato efficace e proporzionato: il Critic ha prodotto dieci finding reali sul candidato raccomandato (quattro High su casi d'uso normali, tutti ora decisioni chiuse DEC-1…DEC-10), l'Explorer ha evitato l'assolvimento di una struttura ragionevole ma non unica (il campo "il conflitto è il minuto tra gli scambi" ha generato i follow-up F-1/F-3/F-4), e la nota di diversità cognitiva single-session è stata soddisfatta con evidenza, non con dichiarazione.

**Osservazioni di processo:** la deroga single-session ha funzionato perché i passi 3–5 sono corsi come subagent a contesto fresco; il costo marginale è accettabile e il valore (finding non-ovvi come A-3, verificato poi con esecuzione) lo ripaga. Il Builder inline dopo tre subagent è stato compensato adeguatamente dallo Scientist con esecuzione reale — pattern da mantenere.

**Proposta di miglioramento (non adottata ora):** quando il deliverable di un ciclo è un piano, lo Step 9 guadagnerebbe un obbligo esplicito di "probe di fattibilità con esecuzione" sui claim novel (qui fatto volontariamente; formalizzarlo eviterebbe piani mai verificati in checkpoint).

## Step 12 — Arbiter

[ARBITER (Step 12)]:

**Decisione: ACCEPTED.**

**Rationale:** Il deliverable di questo ciclo — scelto esplicitamente dall'Owner ("solo analisi e piano") — è il piano di intervento per la vista live del migliore di generazione, e quel piano soddisfa i propri criteri di accettazione con evidenza eseguita, non argomentata: (1) ogni asserzione fattuale è stata verificata — le suite baseline girano verde (worker 9/0, core 66/0) e il probe sui claim non-ovvi del piano è 7/7, incluso il claim critico del resume (`importRun → summary.best != null`) e la dimostrazione che la deep copy DEC-3 è necessaria, non prudenziale; (2) lo spazio di progetto è stato esplorato onestamente — tre approcci dell'Architect e cinque alternative dell'Explorer, di cui tre sfidavano la raccomandazione, tutte valutate dal Critic con finding specifici e nessuna respinta per gusto; (3) ogni finding del Critic (A-1…A-10, più gli item permanenti Q3/Q5) ha una risposta esplicita incorporata nel piano come decisione chiusa o differita con giustificazione scritta (solo A-9 è differito, dichiarato e con follow-up). La checklist di chiusura dello Step 10 è presente e completa.

**Vincoli e condizioni della decisione:**
- L'**implementazione è esplicitamente fuori da questo ciclo** per scelta dell'Owner: il ciclo di implementazione seguirà il piano (C-1901: nessuna deviazione strutturale senza motivo registrato) al via dell'Owner.
- **L3-7/C-1704 resta PENDING_HUMAN** (pre-esistente dal ciclo 017, non generato qui): nessuna voce di questo ciclo è bloccata da essa perché il deliverable è il piano, non l'artifact. La risoluzione naturale passa per l'implementazione stessa (procedura T8).
- Il verdetto ACCEPTED riguarda **il piano**; la funzione sarà "vinta" solo dal ciclo di implementazione con la matrice completa (T6, T7, T8) e dal giudizio visivo dell'Owner (L3-7).
