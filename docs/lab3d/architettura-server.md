# Lab3D distribuito: architettura proposta (ciclo 026)

> **Stato: proposta di progetto, nessun codice di prodotto ancora scritto.** Ogni affermazione e' marcata:
> **[misurato]** = eseguito in questa sessione (script in `.swhouse/cycles/evidence-025/`), **[fonti]** = letto in
> documentazione/forum di terzi, non verificato su questo account, **[ipotesi]** = da misurare nella Fase 0.
>
> Questa versione **corregge** quella del ciclo 025 su un punto chiesto dall'Owner: **GitHub serve solo ai deploy
> automatici e non entra nel merito del GA.** Sono quindi spariti l'arbitro in CI, il registro su un branch git,
> la dashboard su GitHub Pages e l'evento inviato dal sito a GitHub.

## 1. Cosa si vuole ottenere

Una ricerca evolutiva (algoritmo genetico, GA) che trova le leggi di un sistema di particelle da cui **emerge da solo il
ciclo Fuoco -> Terra -> Aria -> Acqua**, resa **cumulativa** (piu' browser, PC e momenti diversi) e **incrementale**.
La fisica gira nel browser; la ricerca (popolazione, selezione, archivio) e' gestita da un **server PHP+MySQL**.
Pubblicare una nuova versione dell'applicazione e' un **push** (deploy automatico).

Stato di partenza **[misurato]**: un job (genoma, N, durata, seme) costa **0,73 s** (screening, N=120, 20 s) o **4,0 s**
(validazione, N=200, 40 s) su un core; richiesta ~240 byte, risposta ~450 byte. Il lavoro e' pesante, i messaggi sono
minuscoli: il vincolo non e' la banda ma il **numero di richieste** (tetto dell'host ~50.000/giorno **[fonti]**).

## 2. I vincoli che decidono il progetto

| Vincolo | Origine | Conseguenza |
|---|---|---|
| Il sito gratuito blocca ogni client che non e' un browser (controllo JavaScript + cookie) | **[fonti]** | nessuno strumento esterno puo' parlare col sito; il deploy usa **FTP**, non HTTP |
| Solo GET/POST, niente cron, niente MySQL remoto, ~50.000 richieste/giorno | **[fonti]** | coordinatore "pigro" (si avanza dentro le richieste), lavoro a lotti, governo del budget |
| Il sito non puo' ricalcolare un job (e' PHP, la fisica e' JS) | architettura | i risultati non sono verificabili dal server in modo indipendente: serve un modello di fiducia, non un arbitro |
| **Il motore non e' bit-identico fra motori JS** | **[misurato]** Math.exp 347/20000, Math.cbrt 497/6000 (Node/V8 14.6 vs Edge 158) | un risultato e' una *misura*, non una copia, finche' non si fissa un profilo matematico (v. §5) |
| **GitHub e' solo deploy** | scelta dell'Owner | nessun workflow tocca il GA; nessun dato nel repository; l'app non chiama le API di GitHub |

## 3. Ruoli, netti

- **Server (PHP+MySQL) = autorita' del GA.** Crea i job, li assegna (lease), valida i risultati, avanza le generazioni,
  custodisce lo stato nel database, espone l'export. Non c'e' cron: si avanza **dentro le richieste** dei client.
- **Browser = calcolatore.** Solo fisica (stesso bundle di `lab3d.html`, pool di worker del ciclo 024). Non contiene
  selezione, incrocio, mutazione.
- **GitHub = deploy.** `push` su `main` (e una release) porta l'app sul sito automaticamente. Nient'altro.

```mermaid
flowchart LR
  subgraph B[Contributore: browser]
    W[Pool di Worker<br/>motore lab3d + osservatore + runSeed]
  end
  subgraph H[InfinityFree: server PHP + MySQL]
    P[api.php: lease / submit / state / export]
    G[GA in PHP<br/>selezione, incrocio, archivio]
    D[(MySQL: corsa, job, registro, canarini)]
    P --- G --- D
  end
  subgraph GH[GitHub: SOLO deploy]
    A[Actions: build + test + FTP + rilettura di controllo]
  end
  R[Repository git] -- push su main --> A
  A -- "FTPS (dati esclusi)" --> H
  W <-- "GET/POST same-origin" --> P
  P -- "export periodico" --> O[Owner: backup locale + conferma del campione]
```

## 4. Macchina a stati (nessun cron)

Le fasi di una generazione sono SCREEN -> VALIDATE -> BREED (come `stepAsync` del ciclo 024). Il server crea i job di una
fase; i client li prendono (lease con scadenza) e ne consegnano i risultati; **la richiesta che completa l'ultima consegna
di una fase esegue `advance()` nella stessa transazione**. I risultati si riordinano per **indice di job**, mai per ordine
di arrivo (P-024-TRANSPORT): l'ordine di completamento non cambia il risultato. I lease scaduti sono rimessi in coda alla
`lease` successiva. La corsa puo' fermarsi giorni e riprendere: lo stato e' nel database.

> **Aggiornamento ciclo 032 (implementato).** La macchina a stati non cambia; cambia **quanto costa** usarla:
> 1. `advance()` e' una funzione a se': `submit()` fa **un solo** `replay()` e poi **continua** da dove si era fermato,
>    invece di rigiocare la corsa da generazione 0 **due volte** come nel ciclo 031. L'equivalenza e' verificata da un
>    test (`protocol.php` §13): a ogni consegna, "continuare" e "rigiocare da zero" danno lo stesso `gen`, `evaluations`,
>    `best` e `bestEver`.
> 2. Lo store **legge con lock condiviso e non scrive**: `status()`, `population()` ed `export()` non riscrivono piu' il
>    documento (prima lo riscrivevano a ogni richiesta); `transact()` scrive **solo se lo stato e' cambiato**.
> 3. Un documento **danneggiato non diventa una corsa vuota**: prima si usa la copia buona precedente (`.bak`), e se
>    anche quella manca lo store **rifiuta** (`500` + `error_log`) invece di ripartire silenziosamente da zero.
> 4. Resta **O(generazioni)** il solo `replay()`: e' deterministico e necessario (e' l'oracolo l'unica verita'), ma e'
>    il costo che cresce. Misurato: ~2,5-3 ms per generazione. **Ottimizzazione proposta e non ancora fatta:** un
>    *checkpoint derivato* (usa-e-getta, invalidato dal prefisso dell'oracolo, con rigioco completo di confronto
>    periodico). Nessuna cache e' stata introdotta senza la prova di equivalenza.

## 5. Riproducibilita' e profilo matematico

1. **Riproducibilita' del registro:** dal registro (database, o un suo export) si rigioca l'intera storia del GA. Le
   decisioni dipendono dall'insieme dei risultati, non dal loro ordine di arrivo.
2. **Riproducibilita' del singolo job** (dipende dal profilo matematico):
   - **Matematica nativa del browser:** identico solo entro lo stesso motore; fra motori diversi c'e' rumore a livello
     dell'ultimo bit che il caos amplifica **[misurato]**: stessi geni e seme, punteggio/fasi uguali ma velocita' media
     diversa di 4e-15 a 20 s e 4e-10 a 40 s.
   - **Profilo `exact-v1` — ADOTTATO nel motore (ciclo 029, D-029-EXACTV1):** il motore usa solo + - * / (le uniche
     operazioni che ECMAScript fissa), sostituendo le due funzioni approssimate (`Math.exp` per il damping, `Math.cbrt`
     per il box). **[misurato su prototipo e poi sul motore integrato]** Node/V8 (V8 14.6), Firefox 159 (SpiderMonkey) e
     WebKit 27.2 (JavaScriptCore = Safari/iOS): con la matematica nativa WebKit **diverge** (291/20000 exp, 1821/6000 cbrt),
     con `exact-v1` i tre motori sono **bit-identici** (stessa impronta di stato su N=200 e N=1000; `evidence-029/`). Costo
     **misurato**: `exp` esatta **+7,6 ns/chiamata** (una per passo), overhead end-to-end entro il rumore (<~1%).
     `ENGINE_VERSION` = `lab3d-engine/2`; ogni export dichiara `math: 'exact-v1'`. Il **dominio** dell'`exp` esatta è un
     contratto (`[-0.25, 0]`, fail-fast NaN-safe); il range reale (`gamma∈[0,10]`, `dt=1/240`) sta due ordini dentro. La
     prova cross-motore **deve poter fallire** (controllo positivo: la matematica nativa diverge su WebKit) — regola
     P-029, errore E-2901.
3. **Riproducibilita' del risultato scientifico:** il campione finale viene **riconfermato sulla macchina dell'Owner** su
   semi tenuti da parte (`run-ga.mjs --confirm`, il percorso del ciclo 018), che e' indipendente dal server.

## 6. Modello di fiducia (senza arbitro esterno)

Il server **non puo' ricalcolare** un job; l'Owner ha escluso un arbitro esterno in GitHub. La fiducia e' quindi ottenuta
**riducendo il perimetro** e concentrando la verifica decisiva su un percorso fidato che esiste gia'.

| Leva | Cosa copre | Limite dichiarato |
|---|---|---|
| **Contributori su invito** (token emesso dall'Owner) | elimina il crowdsourcing anonimo e quindi Sybil | chi ha un token puo' comunque sbagliare o mentire |
| **Validazione in PHP** di ogni risultato: finiti (`is_finite`), intervalli, lunghezze, normalizzazione di `-0`, campi in allowlist, e **`combine` ricalcolato** e confrontato con il vettore inviato | risultati malformati o incoerenti; il caso `1e999`->INF che bloccherebbe l'export **[misurato]** | un falso *coerente* |
| **Job canarino** (risposta nota, calcolata dall'Owner, **nel database e NON nel repository**) | un client difettoso o un bug del porting | non ferma un avversario determinato con un token valido |
| **Conferma locale del campione** su semi tenuti da parte (ciclo 018) | il risultato finale: nessun individuo e' dichiarato migliore senza questa | richiede l'Owner |
| Nessun incentivo a barare (niente classifica, niente premio), nessun dato personale | - | - |
| **Il registro non e' leggibile via HTTP** (ciclo 032, AC-3207): la cartella dati e' scelta **fuori dall'albero servito** quando l'host lo permette, con una **guardia di diniego** (`.htaccess` + `index.html`) dentro come rete di sicurezza | chiunque poteva scaricare l'intero oracolo: **misurato sul sito reale prima della correzione**, `GET /api/data/state.json` rispondeva `200` con **525.817 byte** (genomi e punteggi di tutti i contributori). **Dopo la correzione, verificato sul sito reale (2026-12-08)**: lo stesso percorso non risponde piu' (errore di rete; il controllo su un percorso inesistente, `/nope.html`, da' la stessa risposta), mentre `op=state`/`op=population` e le pagine rispondono normalmente | **su questo host la protezione che regge e' la guardia, non lo spostamento.** Dedotto, non misurato dall'esterno: `deploy/publish.sh` **non cancella** nulla sul remoto, quindi il file da 525.817 byte e' ancora *dentro* `htdocs/`; se la cartella dati fosse stata spostata, quel file sarebbe ancora servito. Ne segue che il negozio e' **ricaduto** su `api/data` (la cartella sopra `htdocs` non e' scrivibile dal PHP su InfinityFree) e che la guardia e' cio' che protegge il sito. Da rendere misurabile con un campo di `op=health` che dichiari dove scrive il negozio. Nota: su questo host **"negato" e "inesistente" sono indistinguibili dall'esterno** (entrambi errore di rete), quindi la prova e' fatta per **equivalenza con un percorso mancante**, non per codice di stato |

**Limite dichiarato, importante:** con questo modello un membro del gruppo con token valido *potrebbe* inquinare la
**selezione** (elite, archivio) prima che il campione sia confermato. E' accettato consapevolmente perche' i contributori
sono noti e pochi e perche' il campione finale passa comunque dalla conferma locale. **Se un giorno si volesse aprire al
pubblico, servirebbe di nuovo un arbitro indipendente** (il meccanismo che il ciclo 025 cercava in GitHub): e' la
condizione che apre quella porta, e resta scritta qui per non dimenticarla.

## 7. Deploy: GitHub solo come pipeline

| Workflow | Quando | Cosa fa |
|---|---|---|
| `deploy.yml` | push su `main`, e ogni release/tag | costruisce l'applicazione, esegue i **test di codice** (non il GA), sincronizza via **FTPS** solo i file dell'app, poi **rilegge i file dal sito e confronta gli hash** con il manifest di build. Rollback = ridistribuire un tag precedente |
| `ci.yml` (facoltativo) | push/PR | test e analisi statica del codice PHP/JS **prima** del deploy (qualita' del deploy, non arbitro del GA) |

Regole: nessun workflow esegue il GA o valida risultati (AC-2609); il deploy **non tocca mai** `data/`, `config.php` e le
migrazioni a runtime (F6); FTPS; azioni pinnate a SHA; `permissions: {}`; nessun `pull_request_target`.

## 8. Come altri stakeholder tecnici possono estendere la ricerca

- **Rileggere:** il repository contiene codice e documentazione, non i dati della corsa.
- **Riprodurre:** l'Owner esporta lo stato della corsa in un file **importabile dallo strumento Node esistente**
  (`run-ga.mjs`/`importRun`); chiunque puo' rigiocare la ricerca in locale e verificarne la decisione.
- **Proporre un esperimento:** un *manifest* versionato (geni/parametri, politica dei semi) via pull request; e' codice e
  configurazione, non un canale che entra nel GA in esecuzione.
- **Contribuire calcolo:** su invito, con `lab3d.html#contribuisci` (consenso esplicito: usa la CPU, risultati visibili al
  gruppo, nessun dato personale, token cancellabile).
- **Portare altrove:** l'app gira su PHP >= 8.1 + MySQL/MariaDB; nessun codice specifico dell'host fuori da `deploy/`.

## 9. Piano per cicli (un ciclo per tappa)

| Ciclo | Contenuto | Verifica |
|---|---|---|
| **027 - Fase 0: misure e decisioni** | repository GitHub e **deploy.yml** funzionante (dopo la rotazione della credenziale); **cross-motore su una popolazione** (Chromium/Firefox/WebKit) e misura di `exact-v1`; sonda del sito (versione PHP, InnoDB, `GET_LOCK`, limiti) aperta da un browser | automatica + PENDING_HUMAN per la sonda |
| **028 - GA PHP e conformance** | `Rng/Genome/Ga/Fitness::combine` in PHP; vettori fuzz per operatore (>= 10.000 casi) + rigioco della corsa d'oro | test, esatto in JSON canonico |
| **029 - Server e client contributore** | migrazioni, lease/submit/advance, registro, governo del budget, validazione di coerenza, canarini nel DB, modalita' `#contribuisci` sul pool del ciclo 024 | PHP+MySQL in locale/CI di deploy, test di sicurezza |
| **030 - Prima corsa distribuita** | inviti, export periodico, conferma locale del campione, prima corsa reale su piu' browser | PENDING_HUMAN (Owner) |

> **Aggiornamento (cicli 029-031).** L'ordine reale ha seguito il valore, non la tabella: **029** =
> `exact-v1` nel motore (D-029-EXACTV1); **030** = pubblicazione del client sul sito (D-030-PUBLISHCLIENT);
> **031** = **Tappa 1 del server realizzata** (D-031-SHAREDRUN): `api/api.php` con
> `op=health|state|job|submit|export|reset`, **job/lease/submit/advance** (§4) su uno **store a file con
> lock** (MySQL rimandato: nessun driver PDO locale → non verificabile), **l'oracolo come unica verita'
> persistita** (la corsa si ricostruisce da esso), validazione per **`combine` ricalcolato**, e la modalita'
> **`#contribuisci`** sul pool del ciclo 024; dashboard `/corsa.html`. **Non ancora fatto** (prossima
> tappa, condizioni C-3101..C-3104): token su invito, **job canarino** nel DB, backend MySQL, export/import
> simmetrico con `importRun` JS. Verifica locale: protocollo 23/0, end-to-end motore-reale↔PHP 7/0, browser
> reale 9/0 (`evidence-031/`); target **L3-13**.
>
> **Aggiornamento (ciclo 032) - interfaccia e protocollo.** Su richiesta dell'Owner, in un ciclo unico:
> la **pagina iniziale del sito e' la corsa condivisa** che **parte da sola** (il client e' pubblicato
> identico come `/` e `/lab3d.html`; la presentazione e' diventata `come-funziona.html`; `#locale` e
> `file://` restano il laboratorio locale, e **mai** le due modalita' insieme); nuova operazione
> **`op=population`** di sola lettura con i soli campi che una visualizzazione usa (`geneSpec` derivato da
> `Genome::GENES` + per individuo genes/score/vector/status, **niente storia**) e nuova pagina
> **`/popolazione.html`** (responsive, stato vuoto e stato di errore dichiarati); **interfaccia responsive**
> (media query a 760 px con pannello impilato, `dvh`, aree toccabili da 44 px, testo 16 px) e **gesti
> touch** con Pointer Events (un dito ruota, due pizzicano); **protocollo magro**: `job`/`submit`
> rispondono con i **5 campi** che il client legge e la richiesta di consegna contiene **solo `jobId` +
> `perSeed`** (la vecchia forma e' ancora accettata per le schede aperte prima del deploy), mentre la
> **storia** si chiede esplicitamente con `op=state&full=1` per la dashboard. Effetto **misurato** con una
> prova A/B controllata (`evidence-032/ab-cost-before.json` / `ab-cost-after.json`: stessa sonda, stessa
> macchina, stesso `popSize`, cartella dati fuori dalla directory temporanea — che su questa macchina e'
> scandita dall'antivirus e sporcava le misure): a gen 20 la risposta di `job` scende da **5449 a 1126 B** e
> quella di `submit` da **4578 a 119 B**; il costo per richiesta di `submit` a gen 20 passa da **128,76 a
> 62,98 ms** (−51%) e non e' piu' il **doppio** di `job` (era 1,87×, ora 1,01×); il rapporto gen 20/gen 0
> scende da **27,3× a 8,6×** (`submit`) e da **20,8× a 8,9×** (`job`), mentre il **carico sulla rete** e'
> piatto (rapporto **1,1×** contro 4,1×/11,2×). **Resta O(generazioni)** il solo replay deterministico
> (~2,9 ms per generazione, misurato): l'obiettivo 1,5× **non e' raggiunto** ed e' dichiarato come residuo,
> con l'ottimizzazione proposta (checkpoint derivato) e non ancora fatta. Difetto trovato **durante** il
> ciclo e corretto: l'oracolo era **scaricabile** dal sito (vedi §6). Verifica: protocollo **45/0**,
> end-to-end **15/0**, conformita' PHP **12/0**, cancello di deploy **54/0**, browser reale **29/0** (home che
> parte da sola, 0 job duplicati, consegne che continuano dopo i riavvii, gesti touch, 360×640, stato vuoto
> della popolazione 7/0) in `evidence-032/browser-home-after.*` e `population-empty-after.*`; target
> **L3-14** (nuovo), **L3-13** esteso.

Successivamente, **fuori da questo piano**: il video Fuoco-Terra-Aria-Acqua e poi quello dello Zodiaco, generati dal
registro (per ogni risultato si conservano genoma, seme, configurazione e hash dei moduli, quindi il rendering e'
riproducibile).

## 10. Zone grigie e rischi aperti (dichiarati)

- **Avvio automatico senza consenso esplicito (ciclo 032, richiesta dell'Owner "parte da sola").** La pagina
  iniziale fa lavorare la CPU del visitatore senza che questi abbia cliccato. Mitigato: avviso visibile e pulsante di
  arresto sempre presente, il contributo **non** parte se il browser dichiara il risparmio dati
  (`navigator.connection.saveData`), il lavoro si sospende quando la scheda non e' visibile (rAF fermo), e chi non
  vuole contribuire ha `#locale`. Resta una zona grigia **accettata dall'Owner**, non una svista.
- **Amplificazione pubblica:** `op=export` e `op=state&full=1` sono leggermente piu' costosi con il passare delle
  generazioni e sono raggiungibili da chiunque. Il tetto di richieste dell'host e' la sola difesa oggi presente; una
  quota o un rate limit e' una condizione dichiarata per la prossima apertura al pubblico.
- **Costo per richiesta ancora O(generazioni)** (replay deterministico): vedi §4, con l'ottimizzazione proposta
  (checkpoint derivato) e la misura che la sostiene.
- **Termini di servizio:** InfinityFree vieta "API hosting" e l'uso come "application server" **[fonti]**. Qui il sito
  serve la propria pagina e fa solo coordinamento leggero (millisecondi) e non aggira il controllo di sicurezza. Resta
  una zona grigia: da accettare consapevolmente; l'app portabile e l'export la rendono non distruttiva.
- **Una password e' scritta in chiaro in `req_integrazione_sito.md`** (file non ignorato): va **ruotata** e tenuta solo
  nei segreti di deploy. Il file e' ora escluso da git (`.gitignore`).
- **Due implementazioni del GA** (JS di riferimento e PHP): il rischio di divergenza e' trasformato in un contratto
  verificabile (vettori fuzz + corsa d'oro), non eliminato.
- **Il modello di fiducia non regge l'apertura al pubblico** (per scelta): va ricordato in ogni ciclo che tocchi le quote
  di accesso.
- **Il sito e' verificabile da automazione con un motore browser** (Playwright + Firefox ha caricato `astropeg.page.gd` e ne ha
  letto titolo e testo): il controllo anti-bot blocca solo i client che non eseguono JavaScript (`curl`, HTTP semplice). La
  verifica del rilascio puo' quindi essere automatica (e' un test, non un attore del GA). Firefox e WebKit misurati; il sito
  reale VERIFICATO il 2026-12-07 (L3-9). Su questa macchina Chromium/Edge non sono pilotabili (policy di sistema).
