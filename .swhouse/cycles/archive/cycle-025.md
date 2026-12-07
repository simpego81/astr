---
cycle: 025
status: closed
decision: accepted-with-conditions
closed: 2026-12-07
opened: 2026-12-07
track: "F - Full (decisione architetturale: nuovo modulo server PHP/MySQL, automazioni GitHub, ricerca distribuita). SOLO PIANO: nessun codice di prodotto, come i cicli 019 e 022. Explorer e Destroyer eseguiti come SUBAGENT (contesto fresco, dichiarato); Critic, Builder, Optimizer, Scientist inline."
problem: >
  Requisiti req_integrazione_sito.md: estendere il GA di Lab3D a un'architettura client-server (client = browser che esegue le
  simulazioni lab3d; server = https://astropeg.page.gd/, PHP + MySQL su InfinityFree, che mantiene i genomi e GESTISCE il GA),
  in modo da far girare la ricerca su piu' browser/PC/momenti diversi salvandola in modo incrementale; il sito deve essere gestito
  dagli automatismi di GitHub. Obiettivo dell'Owner: la soluzione migliore, appetibile per altri stakeholder tecnici, per
  ESTENDERE la ricerca. Fine ultimo (NON in questo ciclo): video di come emergono Fuoco-Terra-Aria-Acqua, poi dello Zodiaco.
---

# Ciclo 025 - Piano: GA distribuito client-server + automazioni GitHub

## Step 1 - Coordinator

[COORDINATOR]: **Track F, solo piano.** Nessun file di prodotto e' modificato; le misure sono script temporanei fuori dal repo (`%TEMP%\opencode\xengine`).

**Problema.** Il GA (ciclo 017-024) gira in un browser o in Node e il suo stato vive in un file `exportRun`. Si vuole: (1) GA e persistenza spostati sul server PHP+MySQL, (2) il browser resta il solo luogo dove gira la fisica lab3d, (3) piu' client in momenti diversi contribuiscono alla stessa ricerca, (4) deploy e pubblicazione guidati da GitHub, (5) un risultato che altri stakeholder tecnici possano verificare ed estendere.

**Perche' ora.** Il ciclo 024 ha prodotto l'unita' di lavoro giusta (job = genoma, cfg, seed; risultati riconciliati per indice): e' gia' un protocollo di job board in memoria. Il ciclo 022 ha detto che l'esattezza e' tutto: va decisa ora la fiducia tra macchine diverse.

**Scope IN (questo ciclo):** valutazione dei requisiti, architettura, decisioni, rischi, piano per cicli, criteri di accettazione, documento per stakeholder tecnici (`docs/lab3d/architettura-server.md`), ADR. **Scope OUT:** codice PHP/JS, creazione repo/DB/secrets, i video (Fuoco-Terra-Aria-Acqua e Zodiaco: l'Owner ha detto "per ora non occupartene"; resta solo il vincolo che la ricerca conservi per ogni risultato genoma+seed+hash dei moduli, perche' i video si possano poi generare), `engine.js`/`observer.js`/`fitness.js` (frozen, hash 704f3459).

**Complexity: High.** NRC/H: nessuno innescato (nessun modulo NRC modificato: solo `.swhouse/` e `docs/`); la prima implementazione (ciclo 026+) innesca A-025..A-030 e aggiunge target di matrice per `astropeg.page.gd` (raggiungibile SOLO da browser: PENDING_HUMAN).

**Context check - memoria consultata:** D-022-SCALE (piano di scala, "esatto prima"), D-023-EXACT (oracolo congelato, classe O), D-024-POOL e P-024-TRANSPORT (job per-seed, riordino per indice, trasporto non e' parte della corsa), ADR cycle-004 + `server-snapshot-client-render` (precedente "autorita' sul server, client renderizza": ma il server di allora era Node; qui il vincolo hosting e' PHP), P-017 screening-seed-overfit (la validazione su semi tenuti da parte e' parte del metodo), D-012-EXEC (single-session).

**Fatti verificati in questa sessione (non assunti):**
- **F-A (misurato).** Un job costa 0,73 s (screening N=120, t=20) e 4,0 s (validazione N=200, t=40) su 1 core; richiesta 243 B, risposta 441-463 B. Il lavoro e' pesante, i messaggi sono minuscoli -> il collo non e' la banda ma il NUMERO di richieste.
- **F-B (misurato, cambia il progetto).** "Identico byte per byte" vale per UN motore JS. Il motore usa solo due funzioni che ECMAScript lascia all'implementazione: `Math.exp(-gamma*dt)` (engine.js:247) e `Math.cbrt(n/200)` (fitness.js:44, app.js). Node 26/V8 14.6 contro Edge 158: `Math.exp` differisce in **347/20000** casi (1,7%), `Math.cbrt` in **497/6000** (8,3%). Effetto sul job: con i geni C15B 4/4 job byte-identici; con un gamma che mette exp a 1 ulp di differenza, punteggio/cicli/sequenza identici ma `meanSpeed` diverge di 4e-15 (t=20 s) e 4e-10 (t=40 s): il rumore e' presente e cresce (orizzonte caotico ~14 s, ciclo 022). Registrato in `memory/errors/2026-12-07-cycle-025-cross-engine-math-and-probe-errors.md` (E-2501/K-2501).
- **F-C (da fonti, NON verificato su questo account).** InfinityFree gratuito: controllo JavaScript (`aes.js` + cookie `__test`) davanti a OGNI URL -> `curl`, script, webhook, cron esterni, CORS cross-origin sono bloccati; funzionano solo AJAX same-origin da browser; solo GET/POST; nessun cron; nessun MySQL remoto; connessioni IN USCITA consentite su 80/443; ~50.000 richieste/giorno; PHP 8.x; DB con tetto ~50 MB (fonti divergenti). Il deploy via GitHub Actions + FTP e' esplicitamente consentito dall'Admin (forum, maggio 2025); i ToS vietano di usare il server come "application server"/"API/database hosting" e di aggirare la sicurezza. Il mio `webfetch` su `astropeg.page.gd` e' tornato vuoto: coerente col blocco, ma NON e' una prova.
- **F-D (verificato).** `gh` autenticato (simpego81), nessun remote git, 3 commit contro 23 cicli non tracciati, `php` non installato in locale, Playwright con Chromium installato (solo Chromium), Edge 158 presente. Il file `req_integrazione_sito.md` contiene una **password in chiaro** ed e' tracciabile da git: **non deve entrare nel repo pubblico e va ruotata** (e' gia' apparsa in questa sessione). Non e' riportata in nessun file scritto da me.
- **F-E (verificato).** Gli operatori del GA (`evolve.js`) usano solo aritmetica esatta, `Math.imul`, `floor/min/max/round`, `sort` stabile: il porting a PHP e' fattibile senza il problema F-B (che riguarda solo il motore fisico, che resta in JS).

**Decisioni gia' prese dall'Owner in questa sessione:** (1) chiudere prima il ciclo 024 (fatto: DEFERRED su NRC-H-013); (2) repository GitHub **pubblico**.

**Cognitive-diversity note (risposto dopo gli Steps 3-6, con evidenza):**
- Lo Step 3 ha aggiunto il disegno (job board pigro, due piani, registro a catena di hash) e il principio "risultato = misura, non copia".
- Lo Step 4 (SUBAGENT, contesto fresco) ha aggiunto cio' che l'Architect non aveva: l'alternativa **exact-v1** (risultato come funzione pura; poi MISURATA: 0 differenze Node-Edge, 6/6 job byte-identici), la stima del budget sbagliata (28.800 richieste/giorno con 10 client e 2 richieste per lotto), la trappola `round()` di PHP (verificata con PHP 8.3: 0,49999999999999994 -> 1 contro 0 di JS), l'inefficacia dei canarini in un repo pubblico.
- Lo Step 5 ha aggiunto il ranking per rischio, la Fase 0 "misura prima di costruire" e gli emendamenti A -> A'.
- Lo Step 6 (SUBAGENT) ha aggiunto il fatto piu' importante: **la selezione usa il punteggio di screening non validato** (`phaseBreed`, evolve.js righe 224-257), quindi UN risultato forgiato entra nell'elite; di qui l'audit condizionato al rango con la CI come arbitro, e `1e999` -> INF che blocca l'export (verificato).
- Verdetto: nessun passo e' una parafrasi del precedente; ogni passo ha cambiato una decisione. Non serve riesecuzione.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: Medium-High.** **Assunzioni:** (a) i destinatari sono due: l'Owner-ricercatore (ricerca incrementale su piu' macchine) e **stakeholder tecnici esterni** (ricercatori, ingegneri di sistemi complessi/vita artificiale, curatori di dataset) che devono poter *fidarsi*, *riprodurre* ed *estendere*; (b) il sito gratuito puo' sparire o essere sospeso: la ricerca non deve dipenderne; (c) i contributori sono volontari anonimi con browser moderni.

### Value statement
**Who:** Owner + stakeholder tecnici. **Problem:** oggi la ricerca e' un file locale, su una macchina, non verificabile da terzi; un GA a N=1000 costa ~41 s/valutazione (tappa 5 di D-022-SCALE): serve calcolo distribuito *e* credibilita'.
**Impact of solving it:** ricerca cumulativa su piu' PC nel tempo; ogni risultato pubblicato e' riproducibile da un comando e citabile (DOI); altri possono proporre esperimenti via pull request.
**Impact of NOT solving it:** la ricerca resta un esperimento personale; un server "alla meglio" produrrebbe dati non fidabili (il rischio F-B non dichiarato) e un sito sospeso porterebbe via il lavoro.

### Acceptance criteria
| ID | Criterio (osservabile, binario) | Priorita' |
|----|----------------------------------|-----------|
| AC-2501 | **Il GA e' sul server:** una corsa avanza di generazione senza che alcun browser esegua codice di selezione/incrocio/mutazione; il bundle servito ai client contributori NON contiene gli operatori di `evolve.js` (verifica su bundle) | Must |
| AC-2502 | **Conformance PHP<->JS:** la corsa d'oro `evidence-024-parallel/run-g4-s7-p16-sel11.json` (63 voci di cache) rigiocata dal GA PHP usando quella cache come oracolo produce pop/history/archive/bestEver **identici in JSON canonico** a quelli di JS | Must |
| AC-2503 | **Incrementale:** fermati tutti i client e ripartiti giorni dopo la corsa riprende, senza perdite e senza valutazioni duplicate (submit idempotente) | Must |
| AC-2504 | **Multi-client:** >=3 client concorrenti -> ogni job accettato esattamente una volta; risposte tardive/duplicate rifiutate in modo idempotente; lease scaduti rimessi in coda | Must |
| AC-2505 | **Budget richieste:** a regime con 10 client <= 20.000 richieste/giorno (modello + contatore reale); sopra l'80% di 50.000 il server risponde 503+Retry-After e lo dichiara in dashboard; client in attesa con backoff esponenziale | Must |
| AC-2506 | **Onesta' cross-motore:** divergenza misurata su >=3 motori (Chromium, Firefox, WebKit + Node) pubblicata come tabella; ogni risultato e' etichettato con la famiglia di motore; la politica e' dichiarata (v. Step 3: ledger, non ri-esecuzione) | Must |
| AC-2507 | **Sicurezza:** risultati forgiati / replicati / fuori lease / fuori schema / sovradimensionati rifiutati (test); nessun segreto nel repo (scansione gitleaks verde); la password attuale non e' in nessun file tracciato | Must |
| AC-2508 | **Deploy GitHub:** push su main -> CI verde -> approvazione (environment protetto) -> sync FTP incrementale -> **read-back FTP** con hash uguale al manifest di build; rollback = ridistribuire un tag | Must |
| AC-2509 | **Pubblicazione:** traguardo (nuovo campione / ogni N generazioni) -> il sito invia un evento in USCITA a GitHub -> CI verifica in Node (motore di riferimento) -> commit su branch `data` -> dashboard su Pages (corsa, campione, tabella cross-motore) -> release con DOI (Zenodo) | Must |
| AC-2510 | **Un comando:** `node lab3d/tools/replay.mjs <ledger>` ricalcola dal solo repository il punteggio del campione entro la tolleranza dichiarata | Must |
| AC-2511 | **Portabilita':** l'app gira su PHP>=8.1 + MySQL 5.7/MariaDB (matrice CI) senza codice specifico di InfinityFree fuori da `deploy/` | Should |
| AC-2512 | **Nessuna regressione:** `lab3d.html` standalone/offline e NRC-A-025..030 restano verdi | Must |
| AC-2513 | **Target reale:** `astropeg.page.gd` verificato da un browser: PENDING_HUMAN (l'automazione non puo' passare il controllo JS senza violare lo spirito dei ToS) | Must (H) |

### UX Coherence Check
**Applies:** Yes (interruttore "Contribuisci calcolo", consenso, parametri).
**Trigger:** Q1 (nuovo input), Q4 (consenso/dati), Q5 (input sbagliato -> output silenziosamente sbagliato).
**Findings:** (Q1/P2) il numero di worker e' DERIVATO (core-2, cap 8, come il ciclo 024); nessun nuovo campo: un solo interruttore + `#workers=N` per chi misura. (Q4) il contributore deve sapere PRIMA: usa CPU, i risultati sono pubblici, nessun dato personale (token anonimo casuale in `localStorage`, nessun login/OAuth, nessun IP salvato): testo di consenso esplicito, non un'impostazione nascosta. (Q5) la pagina mostra sempre lo stato REALE: "in attesa (backoff 30 s)", "limite giornaliero del sito raggiunto", "motore non compatibile (hash)", "server non raggiungibile": mai un contatore che sale quando non si calcola. (Q3) niente stato incoerente: se l'hash del motore del client non corrisponde, il client si ferma e lo dice, non invia.

### Out of scope
Video (Fuoco-Terra-Aria-Acqua, Zodiaco), tappe 3-5 di D-022-SCALE (vista non bloccante, Verlet/Wasm, geni a N alto), login/account, gara tra contributori (classifiche), intervento di classe O sul motore (v. Step 3: e' una *opzione* dichiarata, non decisa qui).

## Step 3 - Architect

[ARCHITECT]: **Confidence: High** sul disegno, **Medium** sulle ipotesi di piattaforma (F-C da fonti). (run: **inline**, dichiarato.)

### Principi (da cui derivano le scelte)
1. **Riproducibile per REGISTRO, non per ri-esecuzione.** F-B dimostra che due motori danno risultati con rumore a livello di ulp, amplificato dal caos: un risultato e' una *misura*, non una copia. Il server memorizza il primo risultato accettato per (genoma, fedelta', seme) e **tutte le decisioni del GA derivano dal registro**; rigiocare il registro e' esatto, ricalcolare e' "entro tolleranza dichiarata".
2. **Due piani.** *Piano dinamico* (InfinityFree: PHP+MySQL, raggiungibile solo da browser, no SLA) e *piano di pubblicazione* (GitHub: aperto, citabile, durevole). Il piano dinamico e' sacrificabile; il piano di pubblicazione e' la fonte di verita' a lungo termine.
3. **Tre implementazioni in conformance.** Riferimento JS (Node) <-> GA PHP <-> browser, legate da vettori d'oro generati dal riferimento e verificati in CI.
4. **Zero fiducia nel client, fiducia minima nell'host.** Ogni risultato e' validato (schema, lease firmato, hash dei moduli, plausibilita', canarini, audit); l'host e' sostituibile (nessun codice specifico fuori da `deploy/`).
5. **Governato dal budget.** Progettato attorno a ~50.000 richieste/giorno: lavoro a lotti, backoff, governor.
6. **Estendibile per contratto.** Un *esperimento* e' un manifest versionato (hash di motore/osservatore/fitness, config GA, politica dei semi) proposto via PR, validato in CI.

### Decomposizione
- **`lab3d/server/` (PHP>=8.1, nuovo; NON `site/`, che e' il sito natale Node del ciclo 004):** `public/` (= `htdocs`: `api.php`, `index.html` pagina contributore), `src/` (`Rng`, `Genome`, `Ga` = porting di `evolve.js`: create/phaseBreed/promote/archive; `Fitness::combine`; `JobBoard`; `Ledger`; `Budget`; `Publisher`), `db/migrations/NNN.sql` (idempotenti, eseguite pigramente alla prima richiesta con `GET_LOCK`: niente SSH/cron/MySQL remoto), `tests/` (PHPUnit + vettori), `deploy/` (unico posto con cose di InfinityFree: host FTP, percorso htdocs).
- **Macchina a stati pigra (niente demoni).** Una generazione ha fasi SCREEN -> VALIDATE -> BREED (come `stepAsync`). Il server crea i job della fase; i client li prendono (lease con scadenza) e ne consegnano i risultati; **la richiesta che completa l'ultimo job di una fase esegue `advance()` nella stessa transazione** (`SELECT ... FOR UPDATE` sulla riga della corsa; la riproduzione e' pura CPU di millisecondi). I lease scaduti sono rimessi in coda alla prima `lease` successiva. L'ordine di completamento non conta (P-024-TRANSPORT: riordino per indice).
- **Protocollo (solo GET/POST, same-origin):** `lease(run, max)` -> lotto di job {job_id, genes, cfg, seed, lease_token (HMAC)}; `submit(job_id, token, result, engine_hash, engine_family)`; `state(run)`; `export(run)` = JSON importabile da `L3.Evolve.importRun` (superset: interopera con `run-ga.mjs`). Lotti dimensionati a ~30-60 s di lavoro per client; polling con backoff esponenziale 5->60 s; **Budget governor** (contatore giornaliero in DB, 503+Retry-After a 80%).
- **Identita' dei dati:** genoma = SHA-256 del vettore di float64 in esadecimale (NON `JSON.stringify`: JS emette `1`, PHP `1.0`); fedelta' = `n|t|seeds|minCycle`. Registro append-only **con catena di hash** (ogni evento include l'hash del precedente): l'hash di testa e' pubblicato in git a ogni traguardo -> chiunque verifica che il DB non e' stato riscritto.
- **Client (browser):** mantiene motore, osservatore, `runSeed`, render, vista live (stesso bundle, build con seam). NON contiene gli operatori GA ne' `combine`: restituisce il risultato per-seed (~450 B). Modalita' contributore additiva: `lab3d.html#contribuisci`; il percorso offline e NRC-A-025..030 restano intatti. Il pool di worker del ciclo 024 diventa il motore di calcolo del client (K worker calcolano un lotto).
- **Politica di fiducia sui risultati:** primo risultato accettato per chiave = canonico; `engine_hash`/`fitness_hash` obbligatori e uguali a quelli del manifest; **canarini** (~5% dei lease sono job con risposta nota dalla CI Node: misurano l'affidabilita' del client e l'effetto cross-motore); **audit** (validazione e traguardi: stesso job a un secondo client di famiglia diversa, confronto per *decisione* — cicli, sequenza, punteggio entro eps — non per byte); **promozione a campione** solo dopo riconferma su semi tenuti da parte da >=2 client indipendenti + ricalcolo in CI (Node).
- **Piano di pubblicazione GitHub (workflow):** `ci.yml` (suite Node, build+seam, PHP lint/PHPStan/PHPUnit con servizio MySQL e MariaDB, **job di conformance** vettori JS<->PHP, **job cross-motore** Playwright Chromium/Firefox/WebKit sui job d'oro, gitleaks); `deploy.yml` (main -> CI verde -> environment `production` con approvazione -> `config.php` generato dai Secrets -> sync FTP incrementale -> **read-back FTP** e confronto hash); `publish.yml` (evento in USCITA dal sito -> validazione dello schema -> replay in Node -> commit su branch `data` -> rebuild dashboard su Pages); `release.yml` (tag -> Release con dataset + `CITATION.cff` -> DOI Zenodo); `schedule` settimanale (dashboard + segnalazione di staleness se il branch `data` non riceve traguardi da N giorni: il sito NON e' raggiungibile da CI); Dependabot per le Actions.
- **Perche' l'evento parte dal sito:** CI non puo' interrogare il sito (controllo JS), ma il sito PUO' chiamare GitHub in uscita (80/443 consentiti). Il sito invia `workflow_dispatch` con payload piccolo (genoma campione, config, risultati dichiarati, hash di testa del registro, hash dei moduli; limite di dimensione da verificare in Fase 0). Token a privilegio minimo (fine-grained, solo questo repo, `actions:write`), conservato in `config.php` generato dal deploy (mai in git).

### UX Coherence Check (Input Surface Audit)
**Applies:** Yes. **Trigger:** Q1/Q4/Q5. **Findings:** vedi Step 2: interruttore unico, consenso esplicito prima di calcolare, stato reale sempre visibile (attesa/backoff/limite/hash non compatibile/server non raggiungibile). **Resolution:** una struttura che mostrasse "in calcolo" mentre il client e' fermo per backoff o per hash diverso e' respinta.

### Approccio A - Registro-centrico con coordinatore pigro (RACCOMANDATO)
Quanto sopra. **Trade-offs:** + soddisfa il requisito ("tutta la GA nel server"); + riusa il job per-seed e il riordino per indice del ciclo 024; + onesto sul rumore cross-motore (registro canonico + etichetta di famiglia + audit); + il piano di pubblicazione rende il sito sacrificabile; - **due implementazioni dell'evoluzione** (JS e PHP): il rischio di divergenza e' trasferito alla conformance (AC-2502) invece di essere eliminato; - il GA PHP e' codice nuovo da mantenere; - la verifica end-to-end sul sito reale richiede un browser (PENDING_HUMAN).

### Approccio B - Server sottile + coordinatore elettivo nel browser
Il server memorizza soltanto; un client "eletto" (lease sulla corsa) esegue `Evolve` JS e gestisce i job degli altri. **Trade-offs:** + una sola implementazione del GA; - **viola il requisito** ("tutta la parte GA nel server"); - la corsa dipende da un browser aperto (la ricerca si ferma quando l'eletto chiude la scheda); - l'eletto e' un punto di fiducia (puo' manipolare la selezione).

### Approccio C - GA JS come coordinatore in GitHub Actions, il sito come solo DB
**Trade-offs:** + una sola implementazione; - **irrealizzabile:** CI non raggiunge il sito (controllo JS) e il sito non offre MySQL remoto -> nessun canale CI->DB; il tetto dei minuti e il rischio di timeout rendono la coda un anti-pattern.

### Approccio D - GA PHP sincrono dentro una richiesta ("tick")
**Trade-offs:** + nessuna macchina a stati; - l'esecuzione massima di PHP su hosting gratuito e' breve e manipolare i timeout e' vietato dai ToS; non scala col numero di job; respinto.

### Recommendation
**A.** B e' respinto perche' contraddice il requisito e crea un punto di fallimento umano; C perche' manca un canale CI->sito; D per i limiti di esecuzione. La parte rischiosa di A e' la doppia implementazione: la si **converte in un contratto verificabile** (vettori d'oro + replay della corsa d'oro + CI) invece di nasconderla. Opzione dichiarata, non decisa: un intervento di classe O che sostituisca `Math.exp`/`Math.cbrt` con versioni basate solo su operazioni esatte renderebbe il motore **bit-identico su ogni browser** (richiede nuovo `ENGINE_VERSION`, oracolo sostituito, accordo dell'Owner: D-023-EXACT); da decidere nel ciclo 026 dopo la misura di Fase 0.

## Step 4 - Explorer

[EXPLORER]: **(run: SUBAGENT, contesto fresco, dichiarato.** Ha riletto `engine.js:247`, `fitness.js:44`, `evolve.js`, il file E-2501 e `current.md`. Le sue affermazioni verificabili sono state RIESEGUITE dal Coordinator: esito annotato `[verificato]`/`[corretto]`.)

### Alternativa 1 - Motore bit-identico ("math profile exact") - primo principio diverso: *un risultato e' una funzione pura content-addressed H(genoma, cfg, seme, hash moduli, math_profile) -> risultato*, non una misura con rumore
Il motore usa SOLO due funzioni approssimate dall'implementazione: `Math.exp(-gamma*dt)` (nel passo, argomento costante per corsa) e `Math.cbrt(n/200)` (una volta per scatola, n con pochi valori). Se un profilo "exact" le sostituisce con versioni scritte solo con + - * / e floor (che ECMAScript fissa e vieta di fondere in FMA), il motore e' bit-identico su ogni browser. Si inietta nel worker (`Math.exp = ...` prima del caricamento) senza toccare il sorgente congelato; dichiarato nel manifest come `math_profile: exact-v1`.
**Abilita:** replay esatto, quorum per hash, deduplica globale della cache, CI Node come giudice esatto, contributore ostile scoperto da UN confronto di hash. **Costo:** l'ultimo ulp cambia rispetto a V8 nativo (nuovo oracolo, accordo dell'Owner, D-023-EXACT); va MISURATO su Chromium/Firefox/WebKit/Node; rischio: un intrinseco di V8 potrebbe ignorare la sovrascrittura. **Cambia gli AC:** 2506 -> "0 divergenze su >=3 motori"; 2510 -> "hash identico".

### Alternativa 2 - "Breed come job": una sola implementazione del GA, il server e' notaio
Selezione e incrocio come tipo di job: un client riceve {pop, registro, gen} ed esegue `phaseBreed` JS (solo aritmetica esatta, F-E: identico ovunque); un secondo client indipendente lo ripete; il PHP accetta la nuova popolazione solo se i due hash coincidono. **Pro:** sparisce il porting PHP e il suo rischio di divergenza; repo pubblico => "bundle senza operatori" (AC-2501) non da' sicurezza, la replicazione si'. **Contro:** viola la lettera di "tutta la GA nel server" (serve reinterpretazione dell'Owner: "governata dal server"); la corsa avanza solo con >=2 client online; payload di popolazione di decine di KB.

### Alternativa 3 - Stigmergia: git come verita', Pages in lettura, il sito come buffer di ingestione
Il registro vive in git (branch `data`, un file per generazione); il client legge lo stato da **GitHub Pages** (statico, FUORI dal controllo JS e dal budget di 50.000 richieste), sceglie un job aperto in modo deterministico, fa UNA POST per lotto al sito. I duplicati sono tollerati e fanno da replicazione gratuita. **Pro:** il sito e' una cache sacrificabile (sospensione = nessuna perdita oltre il buffer); budget di richieste quasi banale. **Contro:** latenza di Pages (minuti); volume di commit da contenere (ToS GitHub); il GA PHP serve comunque per fare avanzare la corsa.

### Alternativa 4 - Steady-state asincrono ("isole")
Nessuna barriera SCREEN/VALIDATE/BREED: a ogni lease il server genera figli dallo stato corrente (seme = H(indice di registro)). **Pro:** niente `advance()` a fine fase, niente attesa. **Contro:** e' un cambio di algoritmo (nuova ricerca, non migrazione); la corsa d'oro non vale piu' come oracolo; va ridisegnata la validazione su semi tenuti da parte. **Collocazione:** opzione del ciclo >=028; tenere il protocollo job (genes, cfg, seed) generico per consentirla.

### Sfide all'Architect (errori e punti deboli) - esito della verifica del Coordinator
1. **"Tolleranza dichiarata" (AC-2510) e stima del tasso di divergenza.** L'Explorer ricava un e-fold di ~1,7 s da 4e-15 (t=20) a 4e-10 (t=40). **[corretto]** i due numeri vengono da DUE job diversi (N=120/seme 11 e N=200/seme 11), quindi il tasso non e' stimabile da quel confronto; resta vero che il rumore c'e', cresce, e che la "decisione" puo' invertirsi vicino a una soglia (provata su 3 job, non su una popolazione).
2. **I canarini sono inefficaci come difesa** (risposte note vengono dalla CI in un repo pubblico: un cheater risponde onesto ai canarini e forgia il resto). **[accettato]** servono ri-lease casuali di job gia' accettati (audit); i canarini restano utili solo per misurare compatibilita' del motore.
3. **"Etichetta di famiglia" instabile:** V8 e' passato a LLVM libm dalla v15.0 (maggio 2026): versioni diverse della STESSA famiglia gia' discordano. **[accettato]** l'etichetta deve essere `{ua, versione motore, math_profile}`, non la sola famiglia.
4. **Budget AC-2505 sottostimato.** **[verificato]** modello: 10 client attivi 24 h con lotto da 60 s e DUE richieste per lotto (lease+submit) = 28.800/giorno > 20.000; con la submit che restituisce il lotto successivo (piggyback) = 14.400. Inoltre, con soglia 503 all'80%, un flusso anonimo di ~40.000 GET spegne il sito: DoS di disponibilita' non trattato.
5. **Finestra di perdita dati:** pubblicare solo ai traguardi significa che una sospensione perde tutto cio' che segue; la catena di hash prova l'integrita', non la recuperabilita'. Un registro per generazione e' piccolo (63 job x ~450 B ~= 28 KB per la corsa d'oro).
6. **Rischi del porting PHP.** **[verificato con PHP 8.3.37 portatile in %TEMP%, non installato nel repo]** `round()` di PHP differisce da `Math.round`: 0,49999999999999994 -> PHP 1 / JS 0; 2,4999999999999996 -> PHP 3 / JS 2; 11,499999999999998 -> PHP 12 / JS 11; -0,5 -> PHP -1 / JS -0. Tocca il gene intero `valence` (evolve.js:75,189,204): servono `floor(v+0.5)` e test fuzz. `Math.imul` va emulato a 32 bit (verificato che il prodotto a 64 bit di PHP richiede la maschera). **[corretto]** l'affermazione dell'Architect "JS emette 1, PHP 1.0" e' imprecisa: `json_encode(1.0)` e' `1` come JS (la forma `1.0` esce solo con `JSON_PRESERVE_ZERO_FRACTION` o `var_export`); la chiave in esadecimale resta giusta, per ragioni diverse (-0, formattazione di float, flag).
7. **AC-2502 si appoggia a UNA corsa d'oro (seme 7, pop 16)** che probabilmente non esercita i rami rari (reiniezione, promozione L1->L2): servono vettori fuzz dei singoli operatori.
8. **Sospensione dell'account:** l'Architect la cita ma AC-2503 la presuppone viva; solo l'Alternativa 3 rende davvero il sito sacrificabile.
**Combinazioni indicate:** 1+3 (esattezza + git come verita') e' la piu' forte per stakeholder esterni; 2 e A sono alternative tra loro.

## Step 5 - Critic

[CRITIC]: **(run: inline, dichiarato.)** Critica di ogni approccio degli Step 3-4, ranking per rischio, finding con mitigazione.

### Per approccio
- **A (registro-centrico, coordinatore PHP pigro).** Soddisfa il requisito e riusa il job per-seed. Rischi: doppia implementazione (JS/PHP) -> divergenza silenziosa (R1); validita' dei risultati affidata a un client non fidato (R2); dipendenza da una piattaforma che puo' sospendere l'account (R3); il budget e' stato stimato troppo ottimisticamente (R4). **Accettabile con emendamenti.**
- **B (server sottile + coordinatore eletto nel browser).** **Inaccettabile**: contraddice "tutta la GA nel server"; la ricerca dipende da una scheda aperta; l'eletto controlla la selezione (manipolabile).
- **C (GA come job di GitHub Actions, il sito come DB).** **Inaccettabile**: non esiste un canale CI -> sito (controllo JS, niente MySQL remoto).
- **D (GA PHP sincrono in una richiesta).** **Inaccettabile**: limiti di esecuzione e divieto ToS di manipolare i timeout.
- **Alt.1 (math profile exact).** Valida la proprieta' piu' preziosa (risultato = funzione pura, verifica per hash, quorum, dedup) ma e' un'IPOTESI non misurata: (i) bit-identita' su Firefox/WebKit non provata; (ii) la sovrascrittura di `Math.exp` puo' essere ignorata da un intrinseco; (iii) cambia l'ultimo ulp rispetto a V8 (classe O di D-023-EXACT: serve nuovo `ENGINE_VERSION`, oracolo sostituito, accordo dell'Owner). **Accettabile come OPZIONE da misurare PRIMA di costruire il resto.**
- **Alt.2 (breed come job).** Elimina la doppia implementazione ma e' il rischio R2 portato al centro (la selezione dipende da due client anonimi che concordano) e contraddice la lettera del requisito. **Non raccomandata ora**; resta come ripiego se la conformance PHP si rivelasse troppo costosa.
- **Alt.3 (git come verita').** Risponde a R3 e riduce R4; **adottare la parte "registro in git a ogni generazione + dashboard su Pages"**; NON adottare "il client sceglie il job leggendo Pages" (latenza di minuti, dipendenza da propagazione; il lease dal server resta la fonte di coordinamento).
- **Alt.4 (steady-state).** Cambio di algoritmo, fuori scope; tenere il protocollo job generico.

**Ranking per rischio (alto -> basso):** C > D > B > Alt.2 > Alt.4 > A (non emendato) > Alt.1 (non misurata) > A emendato.

### Finding (con mitigazione)
- **F1 (High, R1 - doppia implementazione).** Mitigazione obbligatoria: contratto di conformance in CI -> (a) rigioco della corsa d'oro con la sua cache come oracolo, identico in JSON canonico; (b) **vettori fuzz per ogni operatore** (`unit`, `gauss`, `tournament`, `crossover`, `mutate`, `promote`, `archiveAdd`, `validate`, `round`) generati dal riferimento Node, >=10.000 casi ciascuno, inclusi i rami rari; (c) trappole note da testare esplicitamente: `round()` PHP (usare `floor(v+0.5)`), `imul` a 32 bit, ordinamento stabile (PHP>=8 lo e'), `-0`, chiavi di cache in esadecimale.
- **F2 (High, R2 - client non fidato).** Mitigazione: il server accetta il PRIMO risultato per chiave solo se ben formato; **audit con ri-lease casuali** (non liste di canarini pubbliche) a un secondo client; un campione si **promuove** solo con riconferma su semi tenuti da parte da >=2 client indipendenti e ricalcolo in CI; ogni risultato porta `{token, ua, versione motore, math_profile, hash moduli}`; un client con hash diverso e' rifiutato.
- **F3 (High, R3 - piattaforma).** Mitigazione: registro in git **a ogni generazione** (non solo ai traguardi), con catena di hash; il piano dinamico e' ricostruibile dal branch `data` (comando di ripristino documentato e testato in CI contro MySQL); nessun codice specifico dell'host fuori da `deploy/`.
- **F4 (High, R4 - budget).** Mitigazione: submit che restituisce il lotto successivo (1 richiesta/lotto), lotti >=120 s, **partizione del budget** (80% contributori, 20% riservato a Owner/dashboard/publish), limite per-token e per-IP-hash, risposta 503 con Retry-After, contatore giornaliero in DB con reset a mezzanotte UTC; il flusso anonimo di GET non conta sul budget dei contributori (solo `lease`/`submit` autenticati dal token).
- **F5 (Medium, K-2501/Alt.1).** Mitigazione: **Fase 0 misura PRIMA di costruire**: (1) divergenza su una POPOLAZIONE (non 3 job) tra Chromium/Firefox/WebKit/Node; (2) prototipo `exact-v1` (exp e cbrt con sole operazioni esatte) e verifica di 0 divergenze; (3) decisione dell'Owner A/B tra "profilo exact" e "registro con audit per decisione".
- **F6 (Medium, UX).** Mitigazione: consenso esplicito prima del primo calcolo, stato reale sempre visibile (v. Step 2), nessun dato personale, pulsante di cancellazione del token.
- **F7 (Medium, processo).** `req_integrazione_sito.md` contiene una password in chiaro in un file non ignorato: **la credenziale va ruotata, rimossa dai file tracciati, e il repo pubblico non deve mai contenerla** (gitleaks in CI + cronologia pulita: il repo non ha ancora un remote, quindi basta non committarla). `.gitignore` deve escludere `*.secret`, `config.php`, `.env`.
- **F8 (Medium, ToS).** Il sito fa lavoro di coordinamento per un'app client: e' una zona grigia ("API hosting" vietato; "application server" non consentito). Mitigazione: dichiararlo all'Owner, tenere il carico minimo (nessun calcolo pesante lato PHP: solo `advance()` di ms), nessun aggiramento del controllo JS, e un piano di migrazione (F3) che renda la perdita dell'account non distruttiva.
- **F9 (Low).** Il tetto DB (~50 MB da fonti divergenti) e' ampio per il registro (~28 KB per corsa d'oro) ma va potato: la cache dei job accettati si archivia in git e si ripulisce dal DB.
- **F10 (Low, strumenti).** PHP non e' installato in locale: la CI e' l'ambiente di verifica del GA PHP; per sviluppo locale un PHP portatile (verificato scaricabile) fuori dal repo.

### Emendamenti richiesti ad A (-> **A'**)
1. Fase 0 di misura e decisione prima del codice di prodotto (F5). 2. Registro in git per generazione + ricostruzione da `data` (F3, Alt.3 parziale). 3. Submit con lotto successivo + partizione del budget (F4). 4. Audit per ri-lease, non canarini pubblici (F2). 5. Contratto di conformance fuzz + corsa d'oro (F1). 6. Etichetta `{ua, versione motore, math_profile}` (Explorer 3).

**UX Coherence standing check:** Q3 e Q5 coperti dallo Step 2 (stati reali; hash non compatibile = stop esplicito). Il blocco `### UX Coherence Check` e' presente in Step 2 e 3: nessun process finding.

## Step 6 - Destroyer

[DESTROYER]: **(run: SUBAGENT, contesto fresco, dichiarato.** Le sue affermazioni verificabili sono state rieseguite dal Coordinator: `[verificato]` / `[non verificato]`.)

### Fatto che governa tutti gli attacchi (verificato nel codice)
In `evolve.js` `phaseBreed` ordina per `ind.score` (punteggio di SCREENING) e su quello costruisce elite, `archiveAdd` e `bestEver` (righe 224-257): **la validazione NON filtra la selezione**. Un risultato di screening forgiato sposta la corsa prima che la validazione possa smentirlo.

### S0 - Critici
- **S0-1 Risultati forgiati.** Una POST con score coerente (es. 0,93, `floorsPassed:true`): costo ~0 CPU contro 0,7-4 s onesti, e "primo risultato = canonico" premia chi risponde subito. Entra nell'elite e diventa genitore; la chiave e' content-addressed, quindi il falso non viene mai ricalcolato (permanente). Modello: P(scoperta per k forgiature) = 1-(1-p(1-q))^k con p=tasso di audit, q=frazione Sybil: a p=5%, q=0 servono k=14 per il 50% e k=59 per il 95%; ma basta k=1 per generazione per spostare la selezione, e un ban non costa nulla. **La difesa di A' NON basta** (l'audit casuale non dice chi ha ragione). Mitigazioni necessarie: (1) audit **condizionato al rango** prima di BREED (top-M e archivio: e' li' che l'attacco ha effetto); (2) **arbitro = ricalcolo in CI Node**, attestazione letta dal sito in uscita (il quorum tra client anonimi e' inutile contro Sybil); (3) stato `provvisorio -> confermato` con eventi di ritrattazione e rigioco; (4) il client invia il **vettore completo** e il server ricalcola `raw/factor/score`.
- **S0-2 `1e999` -> INF avvelena lo stato. [verificato]** PHP `json_decode` accetta `1e999` come INF: la media diventa INF, il confronto incoerente, e `json_encode` poi fallisce ("Inf and NaN cannot be JSON encoded") bloccando `export` e `publish` in modo persistente. **A' NON lo ferma** (dice solo "fuori schema"). Mitigazione: `is_finite`, intervalli (score in [0,1], `cycles` in [0,N]), lunghezza massima di `seq`, normalizzazione di `-0`, allowlist dei campi scritti a mano dall'input, limite del corpo prima del decode, procedura di ripristino.

### S1 - Alti
- **S1-1 Sybil/collusione.** Token gratuiti; `ua`/famiglia DICHIARATI dal client, quindi il "secondo client di famiglia diversa" puo' essere lo stesso attore. `[non verificato]` l'IP reale dietro il proxy dell'host e l'efficacia del blocco per IP-hash (VPN). Mitigazione: l'ancora indipendente non puo' essere un client (=> arbitro CI), proof-of-work all'emissione del token, tempo minimo plausibile fra lease e submit.
- **S1-2 DoS del budget.** ~50.000 GET anonime, oppure ~32.000 lease con token liberi, portano al 503 anche i client onesti: chi paga sono gli onesti, per tutto il giorno. **A' NON lo ferma** ("le GET non contano sul budget" vale solo per il contatore dell'app). Mitigazione: crediti di lease (nuovo lease solo se il precedente e' tornato valido), tetto per token e per IP-hash, e dichiarare che l'indisponibilita' giornaliera **non e' difendibile, solo assorbibile** (perdita zero perche' l'accettato e' gia' in git).
- **S1-3 Abuso del lease.** `lease(max)` e mai riconsegnare: la barriera di 16 job si blocca finche' i lease non scadono; con lotti lunghi l'attacco riesce. Mitigazione: tetto per token (<=25% della fase), TTL adattivo, **replica speculativa dello straggler**, HMAC legato a (token, job, generazione).
- **S1-4 Supply chain/CI.** `pull_request_target`/`workflow_run` che consumano artefatti da fork; azioni non pinnate a SHA; FTP in chiaro; `config.php` rigenerato; sync che potrebbe pubblicare il sorgente PHP in chiaro se PHP si rompe; approvazione dell'environment di un proprietario unico = teatro. Mitigazione: niente `pull_request_target`, `permissions: {}`, azioni pinnate a SHA, FTPS, `.htaccess` di diniego, esclusione dei file di runtime dal sync, read-back del contenuto reale.

### S2 - Medi
- **S2-1 Avvelenamento del registro/ramo `data`.** La catena prova l'integrita' DOPO la pubblicazione, non prima; chi ha le credenziali dell'host riscrive tutto. Mitigazione: testa pubblicata a ogni generazione su ramo protetto (no force-push), hash sulle stringhe MEMORIZZATE (le rappresentazioni dei float differiscono: **[verificato]** PHP `json_encode(1e25)` = "1.0e+25", JS = "1e+25"), verifica CI dell'estensione della catena, rotazione delle credenziali.
- **S2-2 Evento in uscita.** Token che trapela -> dispatch arbitrari indistinguibili (payload autoconsistente); injection se `publish.yml` interpola input in `run:` o costruisce percorsi dal payload; `ua` autodichiarato che finisce nei JSON e quindi nella dashboard (XSS memorizzato su `github.io` condiviso). Mitigazione: payload solo via `env`, schema stretto, nomi di file solo da contatore `^[0-9]{6}$`, `data` = solo contenuto, dashboard con escape e `ua` ridotto a enum, verita' del campione nel ricalcolo CI; outbox **fuori** dalla transazione.
- **S2-3 SQLi/mass assignment.** PDO, prepared statement reali, nessun identificatore dinamico, allowlist.
- **S2-4 Race.** `ENGINE=InnoDB` esplicito (su MyISAM `FOR UPDATE` e' ignorato in silenzio), `advance` come compare-and-swap (`UPDATE ... WHERE gen=:g`), UNIQUE su `job_id`, lock di testa della catena.
- **S2-5 Sospensione/cambio del controllo JS.** Il registro in git regge; si perde solo cio' che segue l'ultima pubblicazione. Il client e' servito dall'host (same-origin obbligatorio): un cambio di host spegne le pagine aperte -> `API_BASE` configurabile, rinvio da Pages, esportazione manuale dal browser dell'Owner, comando di ripristino testato.

### S3 - Bassi
Epsilon sfruttato per spingere i punteggi vicino alle soglie; genomi/preset pubblici (un falso su C15B resta per sempre); semi tenuti da parte pubblici (overfit, non attacco); scadenza del token fine-grained; hash dell'IP attaccabile per forza bruta se il sale trapela.

### Cosa il Destroyer NON e' riuscito a rompere
Iniezione di genomi (il client non sceglie i genomi); il campione finale se e' gate-ato da un ricalcolo CI Node; SQL injection con PDO+prepared; furto di Secrets dai fork con `pull_request` semplice; riscrittura della catena dopo la pubblicazione (se ramo protetto + teste pubblicate).

### Verdetto
**A' non sopravvive cosi' com'e'; sopravvive CON 10 CONDIZIONI NECESSARIE:** (1) audit condizionato al rango + arbitro CI; (2) nessun quorum tra client anonimi; (3) `provvisorio -> confermato` con ritrattazione e rigioco; (4) vettore completo + ricalcolo delle coerenze; (5) validazione rigida (finiti, intervalli, lunghezze, `-0`, allowlist, limite, hash sulle stringhe memorizzate); (6) lease con tetti, HMAC legato, crediti, replica dello straggler, tempo minimo; (7) DoS dichiarato non difendibile e ridotto a "nessuna perdita"; (8) pubblicazione: payload via `env`, contatore, outbox fuori transazione, `ua` enum, escape; (9) CI: niente `pull_request_target`, azioni a SHA, FTPS, `config.php` fuori dal sync e protetto, read-back; (10) Fase 0 che verifica InnoDB, `GET_LOCK`, `max_user_connections`, IP dietro il proxy, limiti del dispatch, `API_BASE`.
**Rischio residuo accettato (dichiarato):** indisponibilita' giornaliera causabile da chiunque; un bias piccolo entro l'epsilon vicino alle soglie; perdita di cio' che segue l'ultima pubblicazione in caso di sospensione.

## Step 7 - Builder

[BUILDER]: **(run: inline, dichiarato.)** Il ciclo e' di PIANO: il "prodotto" e' il disegno emendato, non codice. Consegna: `docs/lab3d/architettura-server.md` (documento per stakeholder tecnici, con **[misurato]**/**[fonti]**/**[ipotesi]**) e l'ADR `memory/decisions/2026-12-07-cycle-025-distributed-ga.md`.

**Soluzione A'' = A' + condizioni 1-10 del Destroyer.** Modifiche rispetto al piano dello Step 3:
1. **Il primo passo e' una misura, non del codice:** Fase 0 (ciclo 026). Il piano non costruisce nulla prima di sapere se `exact-v1` regge su Firefox/WebKit e cosa risponde il sito reale.
2. **Fiducia a due velocita':** all'inizio token su invito (Owner + stakeholder tecnici); apertura al pubblico solo dopo l'audit in CI. Rende Sybil non urgente al giorno zero.
3. **Arbitro CI, non quorum di client** (S0-1/S1-1). Attestazione letta dal sito in uscita.
4. **Audit condizionato al rango** (top-M/archivio prima di BREED) + audit casuale per la deflazione; **niente canarini pubblici** (F2/S0-1).
5. **Validazione rigida del risultato** e `advance` con ripristino (S0-2/S2-1/S2-4).
6. **Budget:** submit che restituisce il lotto successivo (1 richiesta per lotto), lotti >=120 s, partizione 80/20, 503+Retry-After, crediti di lease (F4/S1-2).
7. **Registro in git a ogni generazione**, hashing su stringhe memorizzate, comando di ripristino testato (F3/S2-1).

**Risposta a ogni finding:**
| Finding | Esito nel piano A'' |
|---|---|
| Critic F1 (doppia implementazione) | vettori fuzz per operatore + rigioco della corsa d'oro (Fase 027); trappole `round`/`imul`/`-0`/ordinamento, **verificate con PHP 8.3** |
| F2 (client non fidato) | audit per riposizionamento + arbitro CI; lo stato `provvisorio -> confermato` |
| F3 (piattaforma) | registro in git a ogni generazione + ripristino testato |
| F4 (budget) | 1 richiesta/lotto, lotti >=120 s, partizione, crediti, 503 |
| F5 (esattezza) | **Fase 0 misura su una popolazione** e prototipo `exact-v1` (**gia' misurato qui: 0 differenze Node-Edge, 6/6 job identici**); decisione Owner A/B |
| F6/F7/F8 (UX/segreto/ToS) | consenso esplicito e stati reali; **credenziale da ruotare e ignorata da git**; zona grigia ToS dichiarata |
| F9/F10 (DB/strumenti) | potatura DB, PHP portatile o CI |
| Destroyer S0-S3 | condizioni 1-10; rischi residui dichiarati nel documento (§9) |

**Questioni non risolte (dichiarate):** Firefox/WebKit non misurati; sito reale non verificato (PENDING_HUMAN); costo di `exact-v1` non misurato end-to-end sull'intera corsa; `push` a ogni generazione: frequenza da tarare sui termini di GitHub.

**Self-Test Log:**
```
Component: misure di riproducibilita' cross-motore (evidenza del ciclo)
  Test method: node .swhouse/cycles/evidence-025/cmp.mjs ; cmp2.mjs ; cmp3.mjs (Node 26.14 vs Edge 158 headless, stessa macchina)
  Actual output: nativi: Math.exp 347/20000 e Math.cbrt 497/6000 differenze; exact-v1: 0/20000 e 0/6000; 6/6 job byte-identici
  Expected: quantificare il rischio K-2501 e verificare l'opzione exact-v1
  Result: PASS (atteso: differenze > 0 coi nativi; 0 con exact-v1)
Component: PHP 8.3.37 (portatile in %TEMP%, non installato)
  Test method: php php-t.php ; php php-t2.php
  Actual output: round(0,49999999999999994)=1 (JS 0); round(2,4999999999999996)=3 (JS 2); 1e999 -> INF, json_encode fallisce; json_encode(1e25)="1.0e+25" (JS "1e+25"); json_encode(-0.0)="-0" (JS "0")
  Expected: provare i difetti di porting e di validazione ipotizzati
  Result: PASS
Component: costo dell'opzione exact-v1
  Test method: node -e (20M chiamate, Math.exp nativo vs Horner grado 12; 1 sola chiamata per passo, engine.js:247)
  Actual output: 19,4 ns vs 25,2 ns (+5,8 ns) = 0,04% di un passo N=200 (65.000 ns)
  Expected: verificare che l'opzione sia praticabile
  Result: PASS
Component: nessun file di prodotto toccato
  Test method: Get-ChildItem lab3d -Recurse | filtro per data di modifica (ultime 3 ore)
  Actual output: solo lab3d/lab3d.html (toccato dal BUILD di verifica, non dall'utente); nessun sorgente src/
  Expected: 0 sorgenti modificati
  Result: PASS (il bundle e' rigenerato: non e' un cambio di contenuto)
```

**Confidence: High** sul piano (le due affermazioni chiave sono misurate, non ragionate); **Medium** sulle ipotesi di piattaforma **[fonti]** e sul costo di `exact-v1` sull'intera corsa.

## Step 8 - Optimizer

[OPTIMIZER]: **(run: inline, dichiarato.)** Revisione per ridondanze e complessita' rimovibile.

**Rimosso / semplificato:**
1. **I canarini** (job a risposta nota dal repo pubblico): rimossi come DIFESA (S0-1); la loro funzione residua (misurare la compatibilita' del motore) e' coperta dal job di conformance cross-motore in CI, che e' piu' informativo e non sta nella coda dei contributori.
2. **Il quorum tra client** (>=2 client indipendenti per il campione): rimosso; resta il ricalcolo in CI (arbitro unico). Meno protocollo, stessa garanzia contro Sybil.
3. **La "decisione per tolleranza"** come meccanismo principale: declassata a RIPIEGO. Se `exact-v1` (misurato: 0 differenze) viene adottato, il confronto torna **per hash** e sparisce l'epsilon e la sua superficie d'attacco (S3). Complessita' rimossa, non aggiunta.
4. **WebRTC/p2p:** scartato dallo stesso Explorer; non entra nel piano.
5. **La vista live della ricerca lato client** (ogni simulazione mostrata): per i contributori NON serve (consuma CPU e banda per un pubblico che non c'e'): il giocatore resta sul percorso offline dell'Owner.
6. **Payload del lease:** solo `{job_id, gen, genes, cfg, seed, token}`; `ua`/motore/math_profile viaggiano **una volta per lotto**, non in ogni job.

**Valutato e tenuto (con motivo):** l'audit condizionato al rango (unico meccanismo efficace contro S0-1); la replica dello straggler (senza di essa una barriera da 16 job e' bloccabile con 1 richiesta); lo stato `provvisorio -> confermato` (necessario per poter correggere senza riscrivere il passato); il registro per generazione (costo ~28 KB per corsa d'oro, S2-1).

**Nessuna ottimizzazione di performance proposta oltre a quanto deciso:** il collo e' la validazione per seme (gia' noto dal ciclo 024); il piano non cambia il calcolo, cambia il coordinamento.

## Step 9 - Scientist

[SCIENTIST]: **(run: inline, dichiarato.)** Metodo: **esecuzione** di misure (non lettura) + riesame delle suite NRC gia' eseguite in questa sessione.

**Non-regressione:** questo ciclo NON tocca alcun modulo sorgente (evidenza: 0 file in `lab3d/src/`, `src/`, `site/`, `tests/` modificati; l'unico file di `lab3d/` rigenerato e' `lab3d.html`, prodotto dal build di verifica). Le suite NRC A-025..A-030 sono state **rieseguite integralmente in questa sessione** (core 66/0, worker 9/0, stream 34/0, live-view 19/0, exact 30/0, pool 40/0, --ga 7/7, --live 8/8, --stream 10/10, --dom 8/8): tutte verdi. Non essendo toccato alcun modulo NRC, il ciclo non aggiunge item NRC (regola: "l'unica giustificazione valida per saltare la verifica NRC e' non aver toccato alcun modulo elencato" - qui vale, dichiarato).

**Verifica delle affermazioni del piano:**
- Rischio cross-motore **quantificato** (non asserito): `Math.exp` 347/20000, `Math.cbrt` 497/6000 fra Node/V8 14.6 ed Edge 158; effetto sul job: byte diversi per 3 job su 4 con C15B? No: con C15B 4/4 identici; con un gamma critico 3/3 diverge solo nelle velocita' medie (4e-15 a t=20 s); punteggi/cicli/sequenze uguali. Limite dichiarato: **entrambi i motori sono V8**.
- Opzione `exact-v1`: **0/20000 e 0/6000 differenze**; **6/6 job byte-identici** Node-Edge; costo +0,04% per passo. Limite: non integrata nel motore, non misurata su Firefox/WebKit, non misurata sull'intera corsa.
- Trappole del porting PHP: **verificate** con PHP 8.3.37 (`round`, INF, `-0`, rappresentazione dei float).
- Ipotesi di piattaforma **[fonti]**: **non verificate** su questo account (blocco JS): restano PENDING_HUMAN nella Fase 0.

**Target di deployment:** **nessuno toccato da questo ciclo** (nessun deploy, nessun nuovo target di matrice). Il target futuro `astropeg.page.gd` sara' `PENDING_HUMAN` quando il deploy avverra' (ciclo 029); qui non e' ancora un target.

**Ipotesi aperte che non ho potuto verificare:** divergenza su Firefox e WebKit; comportamento reale del sito (PHP/InnoDB/`GET_LOCK`/uscita HTTPS/limiti/licenza del dispatch); costo di `exact-v1` sull'intera corsa.

**Confidence: High** per le misure eseguite; **Medium** per le conclusioni che dipendono dalla piattaforma non verificata.

## Step 10 - Librarian

[LIBRARIAN]: Memoria: `decisions/2026-12-07-cycle-025-distributed-ga.md` (D-025-DIST), `knowledge/cross-engine-js-math-determinism.md` (K-2501, il fatto misurato e riusabile), errore `errors/2026-12-07-cycle-025-cross-engine-math-and-probe-errors.md` (E-2501: probe sbagliate e limite `round`). Documentazione: `docs/lab3d/architettura-server.md` (nuovo, per stakeholder tecnici), `docs/MAP.md` aggiornata, `docs/lab3d/stato.md` aggiornato. Matrice di validazione: **nessun target aggiunto/rimosso** (nessun deploy in questo ciclo); `last_updated` invariato (2026-12-07). `.gitignore` esteso (credenziale, `config.php`, `.env`, `*.secret`). Evidenza in `cycles/evidence-025/`.

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` 25, `cycles_by_status`, `memory_entries` (decisioni 26, pattern 18, errori 25, conoscenza 4), `last_updated` 2026-12-07
- [x] almeno una voce di memoria scritta (D-025-DIST, K-2501)
- [x] tutti i fallimenti del ciclo loggati in `memory/errors/` (E-2501)
- [x] matrice di validazione: nessun target aggiunto/rimosso (dichiarato)
- [x] Documentazione: `docs/MAP.md` aggiornata; `docs/lab3d/architettura-server.md` creato; `docs/lab3d/stato.md` aggiornato; ADR scritto

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 5.** Il protocollo ha prodotto cio' che nessun passo singolo avrebbe trovato: (a) il Explorer (contesto fresco) ha proposto esattamente cio' che l'Architect aveva dichiarato "non deciso", e la MISURA lo ha confermato (0 differenze, 6/6 job identici); (b) il Destroyer (contesto fresco) ha trovato il fatto che cambia la difesa principale (la selezione usa lo screening non validato: un solo risultato forgiato basta) e ha demolito il meccanismo dei canarini; (c) le probe sbagliate hanno rivelato un metodo (verificare il canale di misura) e un fatto (il `round` di PHP) prima che diventassero bug di prodotto. Senza gli Step 4 e 6 il piano avrebbe spedito "registro con audit casuale" e una doppia implementazione senza contratto. Limite: nessun passo di codice eseguito (per scelta: solo piano). Proposta di processo: rendere OBBLIGATORIA la "Fase 0 di misura" prima di un ciclo di costruzione quando il piano dipende da ipotesi di piattaforma. Nessuna nomination.

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**
**Rationale:** il ciclo e' di PIANO e il suo deliverable (disegno + documento per stakeholder + registro dei rischi + piano per cicli) e' completo, con gli AC-2501..2513 dichiarati come criteri del SISTEMA da costruire nei cicli 026-030 (condizioni), non di questo ciclo. Nessun target di deployment e' stato toccato (evidenza: 0 file di prodotto modificati; le suite NRC sono verdi e non toccate), quindi nessun `PENDING_HUMAN` e' innescato da questo ciclo e ACCEPTED e' ammesso. Le due affermazioni che reggono il piano sono MISURATE, non ragionate: la divergenza fra motori JS (1,7%/8,3%) e la sua soluzione `exact-v1` (0 differenze, 6/6 job byte-identici). Il Destroyer ha demolito la difesa principale dell'Architect (audit casuale) e il piano e' stato corretto di conseguenza (audit condizionato al rango + arbitro CI). Il rischio residuo e' dichiarato, non nascosto.
**Condizioni:**
- **C-2501 (bloccante, prima di creare il repo pubblico):** ruotare la credenziale dell'host e rimuoverla da ogni file tracciato (gitignore gia' esteso in questo ciclo); nessun segreto nel repo; scansione dei segreti in CI.
- **C-2502 (bloccante, Fase 0):** misurare la divergenza cross-motore su **Chromium, Firefox e WebKit** su una POPOLAZIONE (non su 3 job) e integrare/misurare `exact-v1` (costo + 0 divergenze), poi far decidere all'Owner fra "profilo exact" (verifica per hash) e "registro con audit per decisione". Nessun codice di prodotto (cicli 027+) prima di questa misura.
- **C-2503:** verifica del sito reale (versione PHP, InnoDB, `GET_LOCK`, `max_user_connections`, uscita HTTPS verso GitHub, IP dietro il proxy, limiti di `workflow_dispatch`), aperta da un browser: PENDING_HUMAN (Owner).
- **C-2504:** adottare le 10 condizioni necessarie del Destroyer (audit per rango + arbitro CI; `provvisorio->confermato`; validazione rigida; lease con tetti/crediti/replica; DoS assorbibile; pubblicazione con payload via `env`; CI indurita; Fase 0).
- **C-2505:** la conformance JS<->PHP e' un contratto con vettori fuzz per operatore e rigioco della corsa d'oro; se il costo eccede, il ripiego e' "selezione come job" (Explorer Alt.2) con approvazione dell'Owner.
- **C-2506:** ToS: la zona grigia ("API/application server") e' accettata consapevolmente dall'Owner; il piano di ripristino dal branch `data` deve essere testato in CI.
- **C-2507:** il repository pubblico non contiene segreti ne' la credenziale; `.gitignore` esteso mantiene l'esclusione.
- **C-2508:** i video (Fuoco-Terra-Aria-Acqua, poi Zodiaco) restano fuori; il registro deve conservare genoma+cfg+seed+hash dei moduli per poterli generare dopo.
**Riapertura:** il ciclo 026 (Fase 0) e' il primo ciclo che verifica C-2501..C-2508; le condizioni non soddisfatte impediscono l'apertura dei cicli 027+.

