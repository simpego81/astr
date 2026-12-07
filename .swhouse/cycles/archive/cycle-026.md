---
cycle: 026
status: closed
decision: accepted-with-conditions
closed: 2026-12-07
opened: 2026-12-07
track: "M - Standard (revisione di progetto; steps 1,2,3,5,7,8,9,10,11,12). Explorer e Destroyer omessi e DICHIARATI: lo spazio di progetto e' noto (ciclo 025) e la correzione RIDUCE la superficie avversariale (contributori su invito, nessun arbitro esterno): l'analisi avversariale residua e' dentro lo Step 5."
problem: >
  Correzione del requisito da parte dell'Owner: GitHub serve SOLO per i deploy automatici (ad es. a ogni push su main, e a
  ogni release). GitHub NON deve entrare nel merito del GA: niente arbitro in CI, niente registro su un branch git, niente
  dashboard su Pages, niente evento in uscita dal sito verso GitHub. Il piano del ciclo 025 va riformulato: la governance del GA
  resta interamente nel server PHP+MySQL e nei browser; GitHub resta la pipeline di deploy dell'applicazione.
---

# Ciclo 026 - Piano riformulato: GA sul server, GitHub solo per il deploy

## Step 1 - Coordinator

[COORDINATOR]: **Track M.** Riformulo il progetto del ciclo 025 con il vincolo corretto. Nessun file di prodotto modificato; il deliverable e' il documento `docs/lab3d/architettura-server.md` aggiornato e l'ADR.

**Cosa cambia (e perche' era sbagliato).** Il ciclo 025 aveva introdotto quattro usi di GitHub DENTRO il GA: (1) la CI come arbitro dei risultati; (2) il branch `data` come fonte di verita' durevole; (3) la dashboard su Pages; (4) l'evento inviato dal sito a GitHub per pubblicare. L'Owner li esclude tutti. **La conseguenza non e' cosmetica: cade il meccanismo che nel ciclo 025 difendeva la selezione da client che forniscono risultati falsi.** Il progetto va quindi riformulato attorno a un modello di fiducia diverso, che non richieda un arbitro esterno.

**Come si sostituisce l'arbitro esterno.** Due leve che stanno *dentro* i vincoli:
1. **Contributori su invito (non apertura pubblica).** La ricerca non e' un crowdsourcing anonimo: e' un piccolo gruppo di ricerca (l'Owner e colleghi), a cui il server assegna un token. Con identita' note, il modello di minaccia passa da "avversario motivato" a "bug e client difettosi": la difesa necessaria scende di molto.
2. **Verifica locale dell'Owner, non in CI.** La conferma finale di un campione avviene **sulla macchina dell'Owner** con lo strumento gia' esistente (`run-ga.mjs --confirm`, ciclo 018): e' il percorso fidato gia' validato, e non passa da GitHub.

Resta comunque, sul server, la validazione di struttura e coerenza di ogni risultato (schema, finiti, intervalli, ricalcolo di `combine` in PHP) e la difesa dal budget (50.000 richieste/giorno).

**Durabilita' dei dati senza git.** La verita' e' il **database del server**; la sua sopravvivenza e' affidata a un **export periodico scaricato dall'Owner** (endpoint di amministrazione) e al fatto che l'app e' portabile (nessun codice specifico dell'host fuori da `deploy/`). Il deploy non tocca mai i dati.

**Scope IN:** revisione di `docs/lab3d/architettura-server.md` (ruolo di GitHub, modello di fiducia, pubblicazione, piano per cicli), ADR, memoria. **Scope OUT:** codice di prodotto (rimandato ai cicli 027+), i video, qualunque modifica a `lab3d/src`, `src/`, `site/`.
**Complexity: Medium** (e' una revisione: la parte misurata del ciclo 025 — cross-motore e `exact-v1` — resta valida e non va rifatta).
**NRC/H:** nessun modulo NRC toccato (solo `docs/` e `.swhouse/`), quindi nessun item NRC innescato: dichiarato con evidenza (0 file di prodotto modificati).

**Fatti del ciclo 025 che restano validi (non si rifanno):** costo del job 0,73 s/4,0 s; divergenza cross-motore `Math.exp` 347/20000, `Math.cbrt` 497/6000; opzione `exact-v1` con 0 differenze Node-Edge e 6/6 job byte-identici (+0,04% di costo); trappole di PHP (`round`, INF, `-0`, rappresentazione dei float). Evidenza in `cycles/evidence-025/`.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: High.** **Assunzioni:** (a) i contributori sono un gruppo **su invito** (l'Owner e alcuni colleghi), non il pubblico; (b) il deploy e' l'unico ruolo di GitHub; (c) i browser dei contributori eseguono lo stesso bundle di `lab3d.html`.

### Value statement
**Who:** l'Owner e un piccolo gruppo di ricerca; indirettamente, stakeholder tecnici che vorranno *rileggere* la ricerca e proporre esperimenti.
**Problem:** il GA gira oggi su una macchina e in un file locale; serve una ricerca **cumulativa** (piu' PC, momenti diversi) e **incrementale**, con la logica GA **sul server** e il deploy **automatico**.
**Impact of solving it:** la ricerca avanza anche quando l'Owner non e' presente (altri browser contribuiscono), senza che nessuno debba gestire a mano file o trasferimenti; pubblicare una nuova versione dell'app e' un push.
**Impact of NOT solving it:** la ricerca resta legata a una sola macchina; oppure si costruisce un sistema distribuito **senza sapere di chi fidarsi**, che e' peggio di un sistema locale affidabile.

### Acceptance criteria (del SISTEMA, costruito nei cicli 027+)
| ID | Criterio (osservabile, binario) | Priorita' |
|----|----------------------------------|-----------|
| AC-2601 | **Il GA e' sul server:** una corsa avanza di generazione senza che alcun browser esegua selezione/incrocio/mutazione; il bundle dei client NON contiene gli operatori di `evolve.js` (verifica sul bundle servito) | Must |
| AC-2602 | **Conformance PHP<->JS:** la corsa d'oro `evidence-024-parallel/run-g4-s7-p16-sel11.json` (63 voci di cache) rigiocata dal GA PHP usando quella cache come oracolo produce pop/history/archive/bestEver identici in JSON canonico | Must |
| AC-2603 | **Incrementale:** fermati tutti i client e ripartiti giorni dopo, la corsa riprende senza perdite e senza valutazioni duplicate (submit idempotente) | Must |
| AC-2604 | **Multi-client:** >=3 client concorrenti -> ogni job accettato una volta sola; risposte tardive/duplicate rifiutate in modo idempotente; lease scaduti rimessi in coda | Must |
| AC-2605 | **Budget:** con 10 client <= 20.000 richieste/giorno (modello + contatore reale); a fine corsa l'Owner resta entro il tetto dell'host; 503+Retry-After all'80% del tetto dell'app; client con backoff | Must |
| AC-2606 | **Fiducia (modello su invito):** un client non invitato non ottiene job; ogni risultato e' validato per struttura e coerenza (finiti, intervalli, `combine` ricalcolato in PHP coerente con il vettore inviato); job "canarino" a risposta nota rifiutano un client difettoso | Must |
| AC-2607 | **Campione confermato dall'Owner localmente:** nessun individuo e' dichiarato "migliore" senza la conferma su semi tenuti da parte eseguita sulla macchina dell'Owner (percorso del ciclo 018) | Must |
| AC-2608 | **Deploy = GitHub:** push su `main` (e una release) porta l'app sul sito **senza intervento manuale**: build + test + sincronizzazione FTP + **rilettura di controllo** con hash uguale al manifest; i **dati non vengono toccati** dal deploy | Must |
| AC-2609 | **GitHub fuori dal GA (vincolo dell'Owner, verificabile):** nel repository NON esistono workflow che eseguano il GA o validino risultati; l'app non chiama alcuna API di GitHub; nessun branch dati; nessun Pages | Must |
| AC-2610 | **Durabilita' senza git:** esiste un export dell'intero stato scaricabile dall'Owner in un file importabile dallo strumento Node esistente (`run-ga.mjs`/`importRun`) | Must |
| AC-2611 | **Un comando per un terzo:** chi clona il repository e riceve un export puo' **rigiocare** la ricerca in locale e riottenerne la decisione | Should |
| AC-2612 | **Nessuna regressione:** `lab3d.html` standalone/offline e NRC-A-025..030 restano verdi | Must |
| AC-2613 | **Target reale:** `astropeg.page.gd` verificato da un browser (l'automazione non passa il controllo JS): PENDING_HUMAN | Must (H) |

### UX Coherence Check
**Applies:** Yes (interruttore "Contribuisci", consenso, token su invito).
**Trigger:** Q1 (nuovo input), Q4 (consenso/dati), Q5 (input sbagliato -> output silenziosamente sbagliato).
**Findings:** (Q1/P2) i worker per browser sono DERIVATI (core-2, cap 8, come il ciclo 024): nessun campo nuovo. (Q4) il contributore vede prima cosa accade: usa la sua CPU, i risultati sono visibili al gruppo, nessun dato personale, token cancellabile; **nessun login**: un token inviato dall'Owner. (Q5) se lo stato non e' quello atteso (token assente, motore non compatibile, sito non raggiungibile) il client **si ferma e lo dice**; mai un contatore che sale senza calcolare. (Q3) niente stato incoerente: nessun invio se il profilo matematico del client non corrisponde a quello dichiarato dal job.

### Out of scope
Video; apertura al pubblico (rimandata a quando il modello su invito sara' rodato); le tappe 3-5 di D-022-SCALE; l'intervento di classe O sul motore (opzione `exact-v1`, decisione del ciclo 027).

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.** (run: **inline**, dichiarato.)

### Ruoli, netti
- **Server (PHP+MySQL) = autorita' del GA.** Crea i job, li assegna (lease), valida i risultati, avanza la generazione, custodisce lo stato nel DB, espone l'export. Nessun demone: si avanza **dentro le richieste** (macchina a stati pigra), perche' non c'e' cron.
- **Browser = calcolatore.** Solo fisica (motore, osservatore, `runSeed`, pool di worker del ciclo 024). Restituisce il risultato per-seme. Non contiene operatori GA.
- **GitHub = deploy.** `push su main` (e release) -> build + test + sincronizzazione FTP sul sito + rilettura di controllo. Nessun workflow tocca il GA, nessun dato nel repository.

### Macchina a stati (nessun cron)
Le fasi di una generazione sono SCREEN -> VALIDATE -> BREED (come `stepAsync` del ciclo 024). Il server crea i job di una fase; i client li prendono e ne consegnano i risultati; **la richiesta che completa l'ultima consegna di una fase esegue `advance()` nella stessa transazione**. I risultati si riordinano per **indice di job**, mai per ordine di arrivo (P-024-TRANSPORT). Lease scaduti rimessi in coda alla `lease` successiva.

### Modello di fiducia (senza arbitro esterno)
| Leva | Cosa copre | Limite dichiarato |
|---|---|---|
| **Contributori su invito** (token emesso dall'Owner) | elimina il crowdsourcing anonimo e quindi Sybil | chi ha il token puo' comunque sbagliare o mentire: le leve sotto |
| **Validazione in PHP** di ogni risultato: finiti (`is_finite`), intervalli, lunghezze, `-0`, campi in allowlist, e **`combine` ricalcolato** e confrontato con il vettore inviato | risultati malformati o incoerenti; il caso `1e999`->INF che bloccherebbe l'export | un falso *coerente* |
| **Job canarino** (risposta nota, calcolata dall'Owner, **nel database e non nel repository**) | client difettoso o che indovina | non ferma un avversario determinato con un token valido |
| **Conferma locale dell'Owner** del campione, su semi tenuti da parte (`run-ga.mjs --confirm`, ciclo 018) | il risultato finale: nessun campione e' dichiarato senza questo | richiede l'Owner |
| **Rilevanza ridotta del rischio**: nessun premio per barare (non c'e' classifica), nessun dato personale, gruppo noto | incentivo | - |

**Nota onesta:** con questo modello un membro del gruppo con token valido *potrebbe* inquinare la ricerca. E' accettato consapevolmente perche' (a) i contributori sono noti e pochi, (b) il campione finale passa dalla conferma locale dell'Owner, (c) non c'e' vantaggio a farlo. Se in futuro si volesse aprire al pubblico, **allora** servirebbe di nuovo un arbitro indipendente: e' la condizione che il ciclo 025 cercava di risolvere con la CI, ed e' rimandata insieme all'apertura.

### Riproducibilita' e profilo matematico
Restano i tre livelli del ciclo 025 (registro; singolo job; risultato scientifico), ma **senza git**: il registro e' il DB (export periodico), il singolo job e' riproducibile in locale, il risultato scientifico e' confermato dall'Owner. L'opzione **`exact-v1`** (gia' misurata: 0 differenze Node-Edge, 6/6 job byte-identici, +0,04%) resta la scelta raccomandata per rendere i contributi confrontabili **per impronta** anche fra browser diversi; decisione nella Fase 0.

### Python? No. Perche' PHP e non Node sul server
Il requisito dice PHP+MySQL, e l'hosting gratuito offre solo PHP: nessuna scelta da fare. L'autorita' del GA e' quindi un **porting PHP** di `evolve.js`, con un contratto di conformance (vettori fuzz + corrida d'oro) come nel ciclo 025.

### UX Coherence Check (Input Surface Audit)
**Applies:** Yes. **Trigger:** Q1/Q4/Q5. **Findings:** i worker sono derivati; il token e' l'unico input nuovo, e viene dall'Owner (nessun campo UI aggiuntivo); lo stato reale e' sempre mostrato. **Resolution:** e' respinta ogni struttura che mostri "in calcolo" mentre il client e' fermo (token assente, sito irraggiungibile, profilo matematico diverso).

### Approccio A - Server autorita' + contributori su invito + deploy GitHub (RACCOMANDATO)
**Trade-offs:** + rispetta i vincoli (GA sul server, GitHub solo deploy); + nessun arbitro esterno da costruire; + semplice da costruire e da capire; - la fiducia e' riposta nei membri; - il campione richiede l'Owner per la conferma.
### Approccio B - Apertura al pubblico con verifica fra pari
**Trade-offs:** + scala a molti contributori; - **richiede** un arbitro indipendente (che l'Owner ha escluso da GitHub) oppure che il server ricalcoli (impossibile in PHP): **respinto in questo contesto**; rimandato se si aprisse al pubblico.
### Approccio C - Niente server: i browser si scambiano i job direttamente (p2p)
**Trade-offs:** + nessun hosting; - non c'e' una memoria condivisa affidabile, la ricerca non e' cumulativa, nessuna autorita' che avanza le generazioni: **respinto**.
### Recommendation
**A.** B e' respinto perche' ricadrebbe nell'arbitro esterno che l'Owner ha escluso; C perche' rinuncia al requisito (stato sul server). La parte rischiosa di A (fiducia) e' gestita riducendo il perimetro (invito) e spostando la conferma decisiva su un percorso fidato che gia' esiste (**la macchina dell'Owner**), non costruendo infrastrutture nuove.

## Step 5 - Critic

[CRITIC]: **(run: inline, dichiarato; include l'analisi avversariale residua: Destroyer omesso con motivo nello Step 1, la superficie e' ridotta dall'invito.)**

### Per approccio
- **A (server autorita' + invito + deploy GitHub).** Rispetta i vincoli e non costruisce infrastrutture nuove. **Accettabile con finding**, elencati sotto.
- **B (apertura pubblica con verifica fra pari).** Respingo confermato: senza arbitro indipendente la verifica fra pari e' inutile (Sybil a costo zero) e il server non puo' ricalcolare. Non e' un'alternativa praticabile **ora**.
- **C (p2p senza server).** Respingo confermato: rinuncia allo stato condiviso e alla cumulativita', che sono il requisito.

### Finding su A (ciascuno con mitigazione)
- **F1 (Medium, correttezza).** Il porting PHP e' una seconda implementazione del GA: rischio di divergenza silenziosa. **Mitigazione:** contratto di conformance (vettori fuzz per operatore + rigioco della corsa d'oro); trappole **verificate** nel ciclo 025 (`round`, `imul`, `-0`, ordinamento stabile, chiavi dei float in esadecimale). Resta una condizione (C-2603).
- **F2 (Medium, fiducia).** Un membro con token valido puo' inviare risultati falsi; il campione e' protetto dalla conferma locale dell'Owner, ma la *selezione* (elite, archivio) puo' essere deviata **prima**. **Mitigazione:** validazione di coerenza in PHP (che non ferma un falso coerente) + canarini + **il fatto che il campione finale non dipenda dalla selezione intermedia** (la conferma locale su semi tenuti da parte e' il gate). Dichiarare che la qualita' della *corsa* e' garantita dal gruppo, non da un meccanismo.
- **F3 (Medium, dipendenza dall'Owner).** La conferma del campione richiede l'Owner: se non c'e', la ricerca **avanza ma non conclude**. **Mitigazione:** e' accettabile (e' un gruppo di ricerca, non un servizio); documentare che "nessun campione senza conferma locale" e' una scelta, non un blocco.
- **F4 (Medium, durabilita').** Senza git, la verita' e' il DB dell'host gratuito (tetto ~50 MB, sospensione possibile). **Mitigazione:** export periodico scaricato dall'Owner (AC-2610) e applicazione portabile (nessun codice specifico dell'host fuori da `deploy/`); lo stato e' relativamente piccolo (l'intera corsa d'oro ~28 KB di cache).
- **F5 (Low-Medium, budget/DoS).** Con l'invito, un attacco esterno e' improbabile, ma un contributore (o un bug del client) puo' consumare il tetto di richieste. **Mitigazione:** contatore giornaliero, 503+Retry-After all'80%, lotti lunghi (>=120 s), submit che restituisce il lotto successivo (1 richiesta per lotto).
- **F6 (Low, deploy).** La pipeline di deploy potrebbe sovrascrivere i dati o i file di runtime. **Mitigazione:** escludere `data/`, `config.php`, le migrazioni a runtime dal sync; rilettura di controllo con hash; il deploy non tocca mai il DB.
- **F7 (Low, sicurezza del deploy).** Credenziali FTP nei Secrets; azioni non pinnate. **Mitigazione:** FTPS, azioni pinnate a SHA, `permissions: {}`, nessun `pull_request_target`.
- **F8 (Low, retro-compatibilita').** Il percorso offline `lab3d.html` deve restare intatto. **Mitigazione:** il client contributore e' una modalita' additiva (`#contribuisci`), non un ramo del percorso offline.

### Analisi avversariale residua (in luogo del Destroyer)
- **Con un token valido, un membro puo':** inviare falsi coerenti (deviando elite/archivio) -> mitigato solo dalla conferma locale del campione e dalla fiducia nel gruppo; **accaparrare** i job (lease mai riconsegnati) -> mitigato da tetto per token e replica dello straggler; **consumare il budget** -> mitigato dal contatore e dal 503.
- **Un intruso senza token** non ottiene job; puo' al massimo consumare il tetto di richieste (indisponibilita' giornaliera), che resta **non difendibile**, come gia' dichiarato nel ciclo 025.
- **Se un token trapela** (browser condiviso): mitigazione: token revocabili dall'Owner, nessun dato personale.
- **Cosa NON ho trovato:** un modo per un intruso senza token di entrare nel GA; un modo per falsificare la conferma locale dell'Owner (avviene su una macchina che il server non controlla).
- **Verdetto:** A **sopravvive** nel perimetro dichiarato (gruppo su invito, conferma locale del campione). **Non** sopravviverebbe all'apertura pubblica: e' la condizione che va scritta nel documento.

**UX Coherence standing check (Q3/Q5):** Q5 - un input sbagliato (token errato, motore non compatibile, sito non raggiungibile) produce uno **stop esplicito**, mai un risultato silenziosamente sbagliato: coperto da AC-2606/AC-2609 e dal blocco UX. Q3 - l'unico stato incoerente possibile (client che crede di contribuire mentre il server non accetta) e' risolto dichiarando lo stato reale. Blocco UX presente in Step 2 e 3: nessun process finding.

## Step 7 - Builder

[BUILDER]: **(run: inline, dichiarato.)** Deliverable: `docs/lab3d/architettura-server.md` **riscritto** con il vincolo corretto, e l'ADR `memory/decisions/2026-12-07-cycle-026-github-deploy-only.md` (che **emenda** D-025-DIST, non lo cancella: la parte misurata resta).

**Modifiche applicate al documento (e risposta ai finding):**
1. **GitHub = solo deploy** (AC-2608/AC-2609): rimossi `publish.yml`, il branch `data`, la dashboard su Pages, il DOI/Zenodo e l'evento in uscita dal sito. Resta `deploy.yml` (push su `main` / release -> build + test + FTP + rilettura di controllo) e, come controllo di qualita' del deploy (non del GA), i test.
2. **Modello di fiducia riformulato** (F2): contributori su invito; validazione di coerenza in PHP; canarini **nel database, non nel repository**; **conferma locale dell'Owner** per il campione (percorso del ciclo 018). Dichiarato esplicitamente: *il modello non copre l'apertura al pubblico*.
3. **Durabilita'** (F4): export periodico scaricato dall'Owner, importabile da `run-ga.mjs` (AC-2610); app portabile. Niente git.
4. **Deploy sicuro** (F6/F7): dati e `config.php` esclusi dal sync; FTPS; azioni pinnate; rilettura di controllo.
5. **Conformance PHP** (F1): contratto con vettori fuzz + rigioco della corsa d'oro (invariato dal ciclo 025).
6. **Opzione `exact-v1`** invariata: resta la scelta raccomandata per rendere i contributi confrontabili per impronta fra browser diversi.

**Questioni non risolte (dichiarate):** Firefox/WebKit non misurati; sito reale non verificato (PENDING_HUMAN); il modello di fiducia non regge l'apertura pubblica (per scelta).

**Self-Test Log:**
```
Component: verifica del VINCOLO dell'Owner (GitHub fuori dal GA)
  Test method: ricerca nel repository di workflow che eseguono il GA o validano risultati, e di chiamate alle API di GitHub dall'app
  Actual output: .github/workflows non esiste nel repository del progetto (solo software-house-ai/.github, che e' il framework, non tracciato); nessuna chiamata a api.github.com nell'app
  Expected: 0 workflow di GA, 0 chiamate a GitHub dall'app
  Result: PASS allo stato attuale (il documento ora lo prescrive come AC-2609)
Component: coerenza del documento riscritto con i fatti misurati nel ciclo 025
  Test method: rilettura del documento contro cycles/evidence-025/README.md
  Actual output: i numeri (347/20000, 497/6000, 0/26000, 6/6, +0,04%, round/INF/-0) sono riportati identici
  Expected: nessun numero alterato
  Result: PASS
Component: nessun file di prodotto toccato
  Test method: git status filtrato su lab3d/src, src/, site/, tests/, tools/
  Actual output: 0 modifiche in questo ciclo
  Expected: 0
  Result: PASS
```

**Confidence: High** (revisione su vincolo esplicito, con la parte misurata invariata).

## Step 8 - Optimizer

[OPTIMIZER]: **(run: inline, dichiarato.)**
**Rimosso (rispetto al ciclo 025):** il workflow di pubblicazione, il branch `data`, la dashboard su Pages, il DOI/Zenodo, l'evento sito->GitHub, il token GitHub a privilegio minimo, il job di conformance *in CI come arbitro* (i test restano come controllo di deploy, non come arbitro del GA), i canarini "nel repository pubblico".
**Mantenuto (con motivo):** conformance PHP (il server e' l'autorita': senza di essa i numeri non sono affidabili); validazione di coerenza in PHP (economica, cattura i bug reali); canarini **nel DB** (catturano client difettosi, costano nulla); conferma locale del campione (gia' esistente, fiducia massima a costo zero); export periodico (l'unico backup possibile senza git); contatore del budget (il tetto dell'host e' reale).
**Semplificazione ulteriore:** il modello su invito elimina l'intera macchina anti-Sybil (proof-of-work, limiti per IP-hash, audit condizionato al rango, stato `provvisorio->confermato` con ritrattazione): era necessaria **solo** per l'apertura pubblica. Rimossa: meno codice, meno superficie, meno da spiegare. Se un giorno si aprisse al pubblico, va reintrodotta **insieme** a un arbitro indipendente.

## Step 9 - Scientist

[SCIENTIST]: **(run: inline, dichiarato.)** Ciclo di PIANO: non c'e' artefatto nuovo da eseguire. Metodo: riesame dell'evidenza + verifica del vincolo.
- **Nessun target di deployment toccato** (0 file di prodotto modificati; nessun deploy): nessun `PENDING_HUMAN` innescato da questo ciclo (il target futuro `astropeg.page.gd` sara' PENDING_HUMAN al primo deploy, ciclo 029).
- **NRC:** nessun modulo NRC toccato -> nessun item aggiunto (regola soddisfatta, dichiarato con evidenza: `git status` senza modifiche a `lab3d/src`, `src/`, `site/`, `tests/`, `tools/`).
- **Fatti misurati (ciclo 025, invariati):** divergenza cross-motore 1,7%/8,3%; `exact-v1` 0 differenze e 6/6 job identici; costo +0,04%; trappole PHP. Evidenza in `cycles/evidence-025/` (rieseguibile).
- **Verifica del vincolo dell'Owner:** il repository del progetto **non ha** workflow che eseguono il GA (non esiste `.github/workflows` nel progetto: l'unico `.github` e' dentro `software-house-ai/`, il framework, non tracciato) e l'app non chiama le API di GitHub. Verificato per ispezione: allo stato attuale il vincolo e' rispettato **a maggior ragione**, e il documento ora lo prescrive (AC-2609).
**Limiti:** le misure cross-motore coprono solo V8; il modello di fiducia su invito non e' stato messo alla prova (non c'e' ancora un secondo contributore).
**Confidence: High** circa la coerenza del piano con i vincoli; **Medium** circa cio' che dipende dalla piattaforma non verificata.

## Step 10 - Librarian

[LIBRARIAN]: Memoria: `decisions/2026-12-07-cycle-026-github-deploy-only.md` (D-026-DEPLOYONLY, **emenda** D-025-DIST: cambia il ruolo di GitHub e il modello di fiducia; la parte misurata resta). Documento riscritto: `docs/lab3d/architettura-server.md`. `docs/MAP.md` aggiornata; `docs/lab3d/stato.md` aggiornato. Matrice di validazione: **nessun target aggiunto/rimosso**. Evidenza: `cycles/evidence-025/` (le misure del 025 valgono; nessuna nuova misura in questo ciclo).

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` 26, `cycles_by_status`, `memory_entries` (decisioni 27, pattern 18, errori 25, conoscenza 4), `last_updated` 2026-12-07
- [x] almeno una voce di memoria scritta (D-026-DEPLOYONLY)
- [x] nessun nuovo fallimento da loggare (il ciclo non ha eseguito codice che potesse fallire); l'errore del ciclo 025 resta valido
- [x] matrice di validazione: nessun target aggiunto/rimosso (dichiarato)
- [x] Documentazione: `docs/MAP.md` e `docs/lab3d/stato.md` aggiornati; ADR scritto

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 4.** La correzione dell'Owner ha eliminato un intero sottosistema (arbitro, branch dati, dashboard, pubblicazione) e con esso la sua complessita': il protocollo ha saputo **togliere** invece di aggiungere, che e' cio' che un buon piano deve saper fare. La Critica ha anche dichiarato onestamente cio' che **non** sopravvive (l'apertura al pubblico), invece di lasciarlo implicito. Limite: nessuna verifica eseguita (ciclo di piano) e il modello di fiducia non e' stato messo alla prova con un secondo contributore. Osservazione di processo: quando un vincolo esterno viene chiarito **dopo** un piano, la revisione e' un ciclo a se' (non un'appendice): il costo e' basso e conviene. Nessuna nomination.

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**
**Rationale:** il ciclo risponde alla correzione dell'Owner in modo completo: GitHub e' ricondotto al solo deploy (AC-2608/AC-2609, verificabile) e la governance del GA resta interamente nel server PHP+MySQL e nei browser. La caduta dell'arbitro in CI e' stata compensata non con nuova infrastruttura ma **riducendo il perimetro** (contributori su invito) e spostando la conferma decisiva su un percorso fidato gia' esistente (la macchina dell'Owner, ciclo 018): e' una scelta dichiarata, con il suo limite scritto nel documento. Nessun target di deployment e' stato toccato (evidenza: 0 file di prodotto modificati), quindi nessun `PENDING_HUMAN` e' innescato e ACCEPTED e' ammesso. I fatti misurati del ciclo 025 restano validi e non sono stati alterati.
**Condizioni:**
- **C-2601 (bloccante, prima del repository pubblico):** ruotare la credenziale dell'host e tenerla solo nei segreti di deploy; nessun segreto nel repository.
- **C-2602 (bloccante, Fase 0, ciclo 027):** misurare la divergenza cross-motore su Chromium, Firefox e WebKit e decidere (con l'Owner) se adottare il profilo `exact-v1`. Nessun codice di prodotto prima di questa misura.
- **C-2603:** conformance JS<->PHP come contratto (vettori fuzz per operatore + rigioco della corsa d'oro); se il costo eccede, ripiego dichiarato all'Owner.
- **C-2604:** il modello di fiducia su invito e' una scelta consapevole: **l'apertura al pubblico e' vietata** finche' non esiste un arbitro indipendente. Va scritto nel documento (fatto) e ricordato in ogni ciclo che tocchi le quote di accesso.
- **C-2605:** export periodico scaricato dall'Owner (AC-2610) verificato **importabile** dallo strumento Node esistente; va provato almeno una volta per ciclo di costruzione.
- **C-2606:** il deploy non tocca mai `data/` ne' `config.php`; rilettura di controllo con hash; FTPS; azioni pinnate.
- **C-2607:** i video restano fuori; il registro (DB + export) deve conservare genoma, configurazione, seme e hash dei moduli.
- **C-2608:** la verifica umana del ciclo 024 (NRC-H-013: `lab3d.html` e `#workers=0`) resta aperta e attesa dall'Owner.
**Riapertura:** il ciclo 027 (Fase 0) e' il primo che verifica C-2601..C-2603; i cicli di costruzione (028+) non si aprono se C-2602 non e' soddisfatta.


## Owner Decisions and Amendments - 2026-12-07 (post-Arbiter)

1. **Credential: NOT rotated (Owner decision).** C-2601 is amended: the hosting password stays as it is. It must therefore
   be protected differently: the file that holds it (`req_integrazione_sito.md`) stays **excluded from git** (already in
   `.gitignore`), a secret scan runs before any commit, and at deploy time the credential is supplied **only** through
   GitHub Actions Secrets (never written into the repository). Residual risk accepted by the Owner: the credential has
   appeared in a private work session; it is not public as long as the repository never contains it.
2. **C-2608 resolved: H-013 closed by Owner waiver.** The interactive verification of the cycle-024 pool in a real browser
   is waived (see `cycles/archive/cycle-024.md`). Recorded as WAIVED, not VERIFIED.