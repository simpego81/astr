---
cycle: 021
status: closed
closed: 2026-12-03
decision: accepted
decision_history: "2026-12-03 accepted-with-conditions -> 2026-12-04 accepted (C-2101 satisfied by the Owner, see Human Verification)"
opened: 2026-12-03
track: "M - Standard (feature con design da decidere: estende il protocollo del worker e introduce un player a coda; Explorer/Destroyer omessi, vedi Step 1)"
problem: >
  Feedback dell'Owner sul ciclo 020: "non si capisce bene. Voglio che all'apertura della pagina si veda subito
  il GA che fa le simulazioni e che vengano visualizzate una alla volta". La "Diretta" del ciclo 020 cambia la
  scena una volta per generazione (~40-75 s): per quasi tutto il tempo non succede nulla di visibile.
---

# Ciclo 021 — GA visibile all'apertura: ogni simulazione valutata, una alla volta

## Step 1 — Coordinator

[COORDINATOR]: **Track M.** Il design non è deciso: serve un evento per ogni simulazione (il protocollo del ciclo 019/020 emette solo a fine generazione), un player a coda con ritmo e contropressione, e l'avvio automatico. Explorer (4) e Destroyer (6) omessi: lo spazio delle alternative è stato ridotto dalle tre risposte dell'Owner (sotto); il rischio avversariale (input ostile) non esiste, i rischi sono di concorrenza/liveness e li tratta il Critic.

**Decisioni dell'Owner (domande poste e risposte ricevute in questa sessione):**
1. Cosa mostrare: **ogni individuo valutato**, con gli stessi N/seed/durata della fitness (quindi la simulazione punteggiata stessa).
2. Ritmo: **vista accelerata ~8x, in coda** (la ricerca calcola in background, la vista la segue).
3. Avvio: **parte da sola all'apertura e continua finché non viene fermata** (Pop 16, N 120, t 20, seed 7).

**Cambio di scope dichiarato.** I cicli 019/020 vietavano modifiche a `src/ga/` (AC-3). Qui il requisito nuovo lo rende inevitabile: si può osservare una simulazione solo se il worker la annuncia. Modifiche ammesse e **solo additive**: `Evolve.step(run, onEval)` (callback opzionale) e `worker.js` (messaggio `individual` + eco di `tag`). **Guardia:** la corsa con e senza callback deve produrre `exportRun` identico byte per byte (test), `fitness.js`/`observer.js`/`engine.js` restano intatti (hash 704f3459).

**Problema.** Il GA gira ma l'Owner non lo vede lavorare. **Perché ora:** la verifica umana L3-7 non si può fare se la vista non è leggibile.

**Scope IN:** hook `onEval` in `evolve.js`; `worker.js` (messaggio `individual`, `tag`); `ga-panel.js` (autostart, ciclo di passi con contropressione, eventi individuo, stop robusto); `live-view.js` (segmenti, coda, soglia); `app.js` (player: limite di passi esatto, hold, ritmo 8x, etichetta); `panel.js` (`setSpeed`); test e verifica pagina. **OUT:** `fitness.js`, `observer.js`, `engine.js`, `render/`; vista della popolazione intera; replay storico; percorso sincrono senza Worker (resta per-generazione, cfr. ciclo 020).

**Complexity: Medium-High.** **Context check:** memoria D-017-GA, D-019-LIVE, D-020-LIVE, P-019-VIEW, E-2001; NRC-A-026/A-027/H-012. **H-item:** moduli NRC toccati (pagina GA, worker) → Type-A A-026/A-027 allo Step 9; L3-7/NRC-H-012 resta PENDING_HUMAN e va riscritto (la procedura cambia). **Validation matrix:** L3-6/L3-7 coprono i target; nessun nuovo target di deployment.

## Step 2 — Product Owner

[PRODUCT OWNER (Step 2)]: **Chi:** l'Owner, che vuole *vedere* l'evoluzione. **Valore:** aprire la pagina e capire in 5 secondi cosa sta facendo il GA, senza cliccare nulla. **Costo di non farlo:** la verifica umana L3-7 resta non eseguibile.

**Criteri di accettazione (contenuto separato dal rendering):**
- **AC-1 (contenuto):** ogni simulazione che il GA esegue davvero (screening e validazione) arriva alla vista come item con geni, N, t, seed, punteggio; le simulazioni *cache-hit* non producono item; gli elitisti non rivalutati non producono item.
- **AC-2 (identità):** lo stato fisico finale mostrato per un item è **identico** (hash di posizioni e velocità) a quello di una simulazione indipendente con gli stessi parametri — la vista è la simulazione valutata, non un'approssimazione.
- **AC-3 (ordine, nessuna perdita):** gli item sono mostrati tutti, in ordine di emissione, uno alla volta.
- **AC-4 (determinismo della ricerca):** con o senza osservatore, la corsa è byte-identica.
- **AC-5 (all'apertura):** senza alcun clic la pagina avvia la corsa e arma la vista; `Interrompi` la ferma subito dal punto di vista dell'utente (la vista si svuota) anche se il worker è nel mezzo di una generazione.
- **AC-6 (liveness e coda limitata):** la ricerca non resta mai bloccata (vista sospesa o spenta → la coda non cresce, il GA continua); la coda è limitata dalla contropressione (non cresce senza limite se la vista è lenta o in pausa).
- **AC-7 (onestà):** l'etichetta dice generazione, individuo, fase (screening/validazione), seed, N, t, velocità, coda, e a fine simulazione il punteggio. Dichiara che la traiettoria fisica è quella valutata.
- **AC-8 (non regressione):** core 66/0, worker 9/0, `--ga` 7/7, scena, `--live` 8/8, live-view 19/0 invariati; hash osservatore 704f3459.

**UX Coherence Check.** (1) Stato iniziale: la pagina si anima da sola; il pulsante `Avvia` resta per ripartire; `Interrompi` ferma. (2) Pausa: congela anche l'avanzamento degli hold. (3) Velocità: portata a 8x al primo item, l'utente può cambiarla. (4) Ogni azione manuale di vista sospende la diretta con motivo visibile (ciclo 020, invariato). (5) Cambio di N tra screening (120) e validazione (200) ricentra la camera: effetto noto, dichiarato in etichetta tramite N.

## Step 3 — Architect

[ARCHITECT (Step 3)] (inline: nessuna fresh-context; dichiarato, vedi Step 1 e regola 4 D-012-EXEC):

**Componenti e interfacce.**
- `evolve.step(run, onEval)`: dopo ogni screening **reale** (`run.evaluations` è cresciuto) emette `{kind:'screen', gen, index, popSize, genes(deep copy), score, cycles, floorsPassed, fid}`; dopo ogni validazione reale `{kind:'validate', index=rango,…}`. `runFor` inoltra.
- `worker.js`: durante `step` posta `{type:'individual', item}`; ogni messaggio in uscita porta il `tag` del comando che lo ha originato (se presente).
- `ga-panel.js`: **ciclo di passi** `requestStep` (un passo da 1 generazione alla volta) con contropressione: dopo `done`, riparte solo se `shouldPump(backlog, pop)`. Token `epoch`: `Avvia`/`Interrompi` lo incrementano; i messaggi con `tag < epoch` sono scartati. `pump()` esposto all'app. `autostart()`.
- `live-view.js`: `segments(item)` (uno per seed), `createQueue()`, `shouldPump(backlog, pop)` — puri.
- `app.js`: `makeLive` esteso a player: coda → segmento (`reset` con keepCamera, `state.limit = round(t/dt)`) → hold (conteggiato col tempo reale dei frame, congelato in pausa) → prossimo; `stopped()` svuota.

**Approcci.** **A (scelto):** evento per simulazione dal worker + player nella pagina. **B:** la pagina ri-simula ogni individuo per conto proprio dalle sole generazioni (nessuna modifica a `ga/`) — scartato: raddoppia il calcolo, non è "il GA che fa le simulazioni", e ignora le validazioni. **C:** il worker invia stati intermedi della simulazione (frame) — scartato: banda, e la simulazione è deterministica quindi il replay locale è identico (AC-2 lo verifica).

**Trade-off di A.** Coda e contropressione aggiungono stato; la contropressione limita il lavoro del worker al ritmo della vista (il GA rallenta di fatto a ~8x reale): scelta dell'Owner ("in coda"), dichiarata. Un `Interrompi` mentre il worker è occupato produce messaggi tardivi: gestiti dal token `epoch`.

**Ritmo.** 8x ⇒ 32 sottopassi/frame a 60 fps (tetto 64 esistente). Screening n=120 t=20 ≈ 2,5 s a schermo; validazione n=200 t=40 × 2 seed ≈ 10 s a item.

## Step 5 — Critic

[CRITIC (Step 5)] (**inline**: stesso contesto dell'Architect; l'indipendenza non è garantita — mitigazione: ogni rilievo è elencato con la sua prova eseguibile/test, non con una opinione):

| # | Rilievo | Gravità | Risposta |
|---|---|---|---|
| C-1 | Worker monothread: un `stop`/`start` inviato durante una generazione viene elaborato solo a fine generazione (fino a ~75 s). La UI sembrerebbe ignorare `Interrompi`. | Alta | Stop **locale immediato** (autoRun off, `epoch++`, coda svuotata, `onRunStop`); i messaggi tardivi con tag vecchio sono scartati. Test: worker eco del tag; verifica pagina `--stream` con `stopped`. |
| C-2 | Contropressione: se la vista è sospesa/spenta nessuno drena la coda → il GA si blocca per sempre. | Alta | Con vista non armata gli item non entrano in coda (backlog 0), e `done` riprende i passi. Test del player in pagina e `shouldPump`. |
| C-3 | Gli item cache-hit (stesso genoma già valutato) o gli elitisti produrrebbero ripetizioni o "simulazioni" che non sono avvenute. | Media | Emissione solo se `run.evaluations` è aumentato. Test: gen 1 non ri-emette gli elitisti. |
| C-4 | L'hook potrebbe alterare la corsa (ordine di valutazione, RNG). | Alta | `onEval` è passivo e legge soltanto; test byte-identico di `exportRun` con/senza hook. |
| C-5 | Sfasamento di campionamento tra `app.sample()` (anche a t=0) e `runSeed` (primo campione dopo 1 passo): i *cicli* contati dalla vista possono differire da quelli del GA pur con traiettoria identica. | Media | Non si afferma l'identità dei contatori: AC-2 verifica la **traiettoria fisica** (hash); l'etichetta mostra i cicli del GA, non quelli ricontati dalla vista; dichiarato. |
| C-6 | L'overshoot dei sottopassi oltre `t` farebbe mostrare uno stato diverso da quello valutato. | Media | `state.limit` = `round(t/dt)` esatto, applicato nel ciclo di avanzamento; AC-2 lo verifica con hash. |
| C-7 | Un messaggio `individual` che arriva dopo `Avvia` ma da una corsa precedente inquinerebbe la coda. | Alta | Token `epoch` e reset del player su `fresh`. |
| C-8 | `Passi` manuale + ciclo automatico → doppi passi. | Bassa | Benigno (i passi sono seriali nel worker); documentato. |
| C-9 | `--dom` con la pagina che ora avvia un Worker reale sotto virtual time. | Media | Eseguire `--dom` e leggere l'esito; il check usa l'etichetta "Diretta armata", impostata in modo sincrono. |

**Verdetto del Critic:** C-1, C-2, C-4, C-7 sono bloccanti e hanno una risposta con test; procedere.

## Step 7 — Builder

[BUILDER (Step 7)]: (inline) Il piano dell'Architect è stato implementato senza deviazioni strutturali.

| File | Modifica |
|---|---|
| `src/ga/evolve.js` | **additivo**: `step(run, onEval)` e `runFor(run, gens, onGen, onEval)`; `onEval` riceve `{kind, gen, level, index, popSize, genes(deep copy), score, cycles, floorsPassed, fid}` SOLO per le simulazioni realmente eseguite (`run.evaluations` cresciuto) |
| `src/ga/worker.js` | **additivo**: `tag` del comando ripetuto in ogni risposta; `step` con `stream:true` posta `{type:'individual', item}` |
| `src/ui/live-view.js` | `segments(item)` (un segmento per seed), `shouldPump(backlog, pop)` |
| `src/ui/ga-panel.js` | `epoch`/`autoRun`/`busy`, `pump()` (un passo da 1 generazione con contropressione), scarto dei messaggi con tag vecchio, `Interrompi` immediato, `autostart()`, etichetta in modalità stream; `Passi` manuale rifiutato con spiegazione mentre la ricerca avanza da sola |
| `src/app.js` | `pace()` con `state.limit` (numero di sottopassi **esatto**), player a coda in `makeLive` (segmento → hold 1,2 s reali congelato in pausa → successivo), velocità portata a 8× al primo item, avvio automatico (`#manuale` lo disattiva), modo `#gastream` |
| `src/ui/panel.js` | `setSpeed` (sposta lo slider) |
| `tests/stream.test.mjs` (nuovo, 34) · `tools/verify-page.mjs` (`--stream`, `--dom` +2) | |

**Self-Test Log**
```
- stream.test.mjs: 34 PASS / 0 FAIL (hook passivo byte-identico; items == run.evaluations; elitisti non ri-emessi;
  protocollo worker; pannello reale con DOM e Worker finti; end-to-end col worker.js reale)
- Mutazione 1: tolta la guardia di epoch -> 2 FAIL (C-7 scarto messaggi tardivi). Ripristinata -> 34/0.
- Mutazione 2: limite di passi +1 -> verify-page --stream: 12 mismatch di hash su 12 (AC-2 NON è vacuo). Ripristinata -> 10/10.
- verify-page --stream: 10/10 (12 simulazioni mostrate 12, ordine di emissione, hash fisico == simulazione indipendente,
  8x, pausa congela l'hold, coda iniziale 11, stop svuota la coda e aggiunge al più la simulazione in corso)
- verify-page --dom: 8/8 (6 + "la ricerca è partita da sola" + "armata in attesa della prima simulazione")
```
**Difetti trovati in esecuzione:** (a) un controllo e2e del mio test assumeva 3 passi dopo lo stop mentre il valore giusto dipende dall'istante dello stop: era il test (assunzione), non il codice; riscritto come "nessun passo richiesto dopo lo stop". (b) Il tentativo di guidare Edge in tempo reale via DevTools (`verify-realtime.mjs`) **non è riuscito**: la porta di debug non risponde in questo ambiente (verificato a mano con 3 indirizzi). Lo script è stato **rimosso**, non lasciato rotto.

## Step 9 — Scientist

[SCIENTIST (Step 9)]: (inline, con esecuzione)

| Criterio | Esito | Prova |
|---|---|---|
| AC-1 ogni simulazione eseguita arriva alla vista | VERIFIED | `items == run.evaluations` (16/16); `--stream` 12/12 mostrate |
| AC-2 la vista È la simulazione valutata | VERIFIED | hash di x,y,z,vx,vy,vz,q a fine segmento == simulazione indipendente (0 mismatch); la mutazione +1 passo lo rompe |
| AC-3 ordine e nessuna perdita | VERIFIED | `order == want` |
| AC-4 corsa non alterata | VERIFIED | `exportRun` byte-identico con/senza hook; core 66/0 |
| AC-5 avvio da solo + stop immediato | VERIFIED (contenuto) | `--dom`: partita da sola, armata; pannello reale: stop agisce prima di qualsiasi risposta, risposte tardive scartate |
| AC-6 liveness e coda limitata | VERIFIED | contropressione: 1 sola generazione avanti, poi attesa; ripresa con `pump()`; vista spenta → backlog 0 |
| AC-7 etichetta onesta | VERIFIED | `--stream`: generazione, N, t, seed, "simulazione valutata dal GA" |
| AC-8 non regressione | VERIFIED | core 66/0, worker 9/0, live-view 19/0, `--live` 8/8, `--ga` 7/7, scena 5/5, hash 704f3459 |

`NRC Type-A: A-026 (worker 9/0, --ga 7/7, --dom 8/8), A-027 (live-view 19/0, --live 8/8) PASS`. La modifica di `ga/` è additiva e il seam di build resta verde.

**NON verificato (dichiarato):** il Worker **vero in tempo reale**. Sotto `--virtual-time-budget` il worker parte ma non completa (limite noto dal ciclo 017) e il controllo DevTools in tempo reale non è disponibile qui. Coperto per sostituzione dal test e2e con il **vero `worker.js`** dietro il **vero `ga-panel.js`**; ciò che non è coperto è il solo trasporto del browser. Resta quindi **PENDING_HUMAN (L3-7/NRC-H-012)**: è proprio il primo giudizio dell'Owner sulla nuova schermata. Non verificati nemmeno: la fluidità percepita a 8× e il tempo reale per generazione.

**Ipotesi aperte dichiarate:** (1) la ricerca è ora legata al ritmo della vista (scelta "in coda" dell'Owner): ~16 individui a ~2,5 s l'uno + 2 validazioni da ~10 s ⇒ ~1 minuto per generazione a schermo. (2) C-5: i *cicli* ricontati dalla vista possono differire da quelli del GA a parità di traiettoria; l'etichetta mostra quelli del GA. (3) Lo screening è a N=120, la validazione a N=200: la camera si ricentra a quel cambio.

## Step 10 — Librarian

[LIBRARIAN (Step 10)]: Memoria: `decisions/2026-12-03-cycle-021-per-simulation-stream.md` (D-021-STREAM), `errors/2026-12-03-cycle-021-realtime-check-impossible.md`, `patterns/2026-12-03-cycle-021-mutate-the-guard-to-prove-the-test.md`. Convalida: **NRC-A-028** (nuovo, Type-A), **NRC-H-012 riscritto** (la procedura cambia: nessun clic, si guarda il flusso), matrice L3-6 estesa e sezione "Cycle 021 outcome". Documentazione: `docs/MAP.md` (riga lab3d, evidence-021, decisione, pattern), `docs/lab3d/stato.md` (riscritto in italiano piano; corretto un titolo duplicato lasciato dal ciclo 020). Nuovo comando `verify-page --stream` e modo `#gastream`/`#manuale` registrati. Verifica che le modifiche a MAP.md/NRC siano state applicate **rilette con grep**, non assunte: il primo tentativo di riscrivere H-012 via sostituzione di stringa non aveva avuto effetto (corretto con `edit`).
Close checklist: [x] metrics 20→21, decisions 22, patterns 15, errors 23 [x] memoria [x] errori registrati [x] documentazione [x] comandi registrati.

## Step 11 — Evolution Master

[EVOLUTION MASTER (Step 11)]: **Quality score: 3.** Il design ha retto e le due mutazioni hanno dato fiducia vera sul test di epoch e sull'identità fisica. Penalità: (1) ho riscritto il piano dopo che il ciclo 020 aveva consegnato qualcosa che l'Owner non capiva: il ciclo 019 aveva chiesto "cosa vuoi vedere" in modo troppo astratto (preferenza "best per generazione") senza mostrare che l'intervallo sarebbe stato di ~1 minuto; la lezione è mostrare all'Owner l'ordine di grandezza temporale prima di fissare la scelta. (2) Il Worker vero non è stato osservato e il tentativo di farlo è fallito per limiti d'ambiente.

## Step 12 — Arbiter

[ARBITER (Step 12)]: **ACCEPTED WITH CONDITIONS.** Il deliverable soddisfa AC-1…AC-8 con esecuzione reale su browser headless e in Node; la modifica a `ga/` è additiva e provata passiva (corsa byte-identica). Condizioni: **C-2101** (L3-7/NRC-H-012: l'Owner guarda la pagina; è l'unico modo di osservare il Worker vero in tempo reale; per l'Article 16 il verdetto pieno attende questa verifica), **C-2102** (C-5 dichiarato), **C-2103** (se ~1 min/generazione è troppo lento, si cambia l'accoppiamento ricerca-vista).

## Human Verification (2026-12-04)

**Target:** L3-7 / NRC-H-012 / condizione C-2101 (apertura della pagina in un browser reale, Worker vero in tempo reale).
**Verificatore:** l'Owner (operatore). **Procedura:** NRC-H-012 come riscritta in questo ciclo.
**Dichiarazione dell'Owner (testuale):** "ok, ho fatto la validazione, è tutto perfetto".
**Esito:** VERIFIED. Il verdetto del ciclo passa da ACCEPTED WITH CONDITIONS ad **ACCEPTED** (Article 16: nessun target PENDING_HUMAN residuo per questo ciclo).
**Limite dichiarato:** verdetto complessivo; non sono state registrate risposte separate su Aria/Acqua/Fuoco, sulla velocità 8× o sul tempo per generazione. Se emergono, si aprono come feedback nuovo, non come riserva su questo ciclo. C-2102 (cicli ricontati dalla vista) e C-2103 (accoppiamento ricerca-vista) restano note informative.
