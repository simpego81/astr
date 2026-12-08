---
cycle: 031
status: closed
decision: accepted
opened: 2026-12-08
closed: 2026-12-08
problem: >
  L'Owner ha ordinato: "devi implementare il server condiviso" e "il numero di default di oggetti nella
  simulazione deve essere 1000". Il server esisteva solo come ALGORITMO PHP (D-028-SERVERGA): nessun
  endpoint HTTP, nessuna modalita' contributore sul client, nessuna aggregazione fra persone. Deliverable:
  costruire il server condiviso (job/lease/submit/advance + validazione), il client contributore opt-in e
  una dashboard, rendendoli verificabili in locale; e portare N=1000 di default.
track: "F - Full (Steps 1..12). Explorer/Critic/Destroyer/Scientist inline e dichiarati (deroga D-012-EXEC)."
---

# Ciclo 031 - Il server condiviso esiste (job/lease/submit/advance) + N=1000 di default

## Step 1 - Coordinator

[COORDINATOR]: Apro il ciclo 031 su ordine diretto dell'Owner: implementare il **server condiviso** e
portare a **1000** il numero di default di particelle.

**Track: F - Full (1..12).** Il ciclo (a) introduce un **nuovo deliverable servito** (endpoint PHP), (b)
cambia **cosa il client puo' fare** (modalita' contributore), (c) allenta un vincolo di sicurezza (CSP), (d)
cambia un **default di prodotto** (N=1000). Full.

### Problema (verificato, non ipotizzato)
- `lab3d/server/` contiene **solo** l'algoritmo puro (`rng/genome/fitness/ga.php`): nessun endpoint, nessuno
  store, nessuna sessione. Verificato elencando `lab3d/server/`.
- La macchina locale **non ha** alcun driver PDO (`PDO::getAvailableDrivers() = []`) ne' un server MySQL:
  un backend SQL **non sarebbe verificabile qui**.
- `page.template.html` ha `connect-src 'none'`: la pagina **non puo'** parlare con un server.
- `app.js` non ha alcuna modalita' contributore; il default e' `n: 200`.

### Scope
**IN:** `lab3d/server/src/store.php`, `lab3d/server/src/coordinator.php`, `lab3d/server/api/*` (endpoint,
bootstrap, config d'esempio), `lab3d/server/tests/protocol.php` + `e2e.mjs`, `lab3d/src/ui/contributor.js`,
la modalita' `#contribuisci` in `app.js`, la CSP (`connect-src 'self'`), il default N=1000, la dashboard
`deploy/htdocs/corsa.html`+`corsa.js`, il deploy (`assemble.mjs`/`check.mjs`), docs + NRC + matrice + memoria.

**OUT (dichiarato, prossimo ciclo):** token su invito, **job canarino**, backend MySQL, export/import
simmetrico col formato `importRun` JS. Torneranno quando/ se il perimetro di fiducia va allargato.

**Complexity: High.** Nuovo sottosistema + confine di fiducia + modifica del client + deploy.

### Context check
- **Memory lookup.** D-026-DEPLOYONLY (GitHub solo deploy), D-028-SERVERGA (il server e' algoritmo, non
  servizio), D-029-EXACTV1 (la fisica e' bit-identica fra motori: il validatore PHP puo' fidarsi della
  *coerenza* dei risultati), D-030-PUBLISHCLIENT, `docs/lab3d/architettura-server.md` §4 (macchina a stati)
  e §6 (modello di fiducia).
- **Validation matrix.** Nuovo target **L3-13** (server condiviso + modalita' contributore). Non indebolisce
  L3-1..L3-12: le suite di codice e il gate di deploy restano gli stessi.
- **NRC H-item check.** H-013 (pool nel browser reale) era **WAIVED** dall'Owner: la modalita' contributore
  **usa** quel pool, quindi lo esercita di nuovo nel browser reale senza riaprirlo formalmente (lo dichiaro
  nello Step 9: non e' una ratifica del pool, e' una esercitazione in piu'). H-001..H-005 restano esonerati.

### Vincolo di verifica (dichiarato prima di iniziare)
La macchina locale **non** puo' verificare ne' il hosting reale (DB/scrittura file su InfinityFree) ne' un
backend MySQL. Ho quindi scelto uno store **a file con lock**, **verificabile in locale**, e ho separato in
modo netto cio' che e' **provato** (protocollo, integrazione JS↔PHP, browser reale) da cio' che resta
**PENDING_HUMAN** (scrittura reale della directory dati sul hosting).

---

## Step 2 - Product Owner

[PRODUCT OWNER]: Valore per l'Owner e per il gruppo.

- **Prima:** il sito permetteva a ciascuno di far girare la ricerca **nel proprio browser**, in modo
  isolato. Nessun risultato si accumulava fra persone; "server condiviso" era una promessa.
- **Ora:** i browser che aprono `lab3d.html#contribuisci` calcolano le prove della **stessa** ricerca e le
  consegnano; `corsa.html` mostra generazione, valutazioni/budget, miglior punteggio e contributori. Il
  valore e' **cumulativo**: piu' browser = piu' prove = ricerca che avanza senza che nessuno installi nulla.
- **N=1000:** la simulazione di default e' piu' ricca (piu' particelle: statistica migliore), coerente con
  "il numero di default di oggetti nella simulazione".
- **Criterio di accettazione (AC-3101):** una pagina servita dal sito, aperta in un browser reale, consegna
  risultati che il server **accetta** e che fanno **avanzare** una corsa unica visibile in dashboard.
- **Fuori scope dichiarato:** nessun premio, nessuna classifica, nessun dato personale (un id casuale in un
  cookie raggruppa i contributi; un risultato appartiene alla corsa, non a una persona).

---

## Step 3 - Architect

[ARCHITECT]: Struttura proposta (e motivata).

```
lab3d/server/
  src/rng|genome|fitness|ga.php   l'algoritmo (ciclo 028, intatto)
  src/store.php                   FileStore: transact() con LOCK_EX su un JSON
  src/coordinator.php             macchina a stati SCREEN->VALIDATE->BREED + validazione
  api/bootstrap.php               carica l'algoritmo + store + coordinator
  api/api.php                     front controller: op=health|state|job|submit|export|reset
  api/config.example.php          copiare in config.php sul host (mai committato)
  tests/protocol.php              23 verifiche del protocollo (senza HTTP)
  tests/e2e.mjs                   motore JS reale -> endpoint PHP reale
lab3d/src/ui/contributor.js       modalita' #contribuisci (fetch + pool worker)
deploy/htdocs/corsa.html|corsa.js dashboard (script esterno, CSP script-src 'self')
deploy/assemble.mjs               pubblica api/ e src/ (mai config.php ne' data/)
```

**Decisione centrale:** il server **non** persiste lo stato del GA; persiste l'**oracolo** (i risultati) e
ricostruisce la corsa ad ogni richiesta. Vedi D-031-SHAREDRUN §2: elimina il rischio di aliasing del
riferimento JS e rende l'ordine delle consegne irrilevante.

**Confine di fiducia:** il server non ricalcola la fisica; valida la **coerenza** (combine ricalcolato,
finiti, intervalli, lunghezze) e delega la fiducia ultima alla conferma locale del campione (ciclo 018),
gia' esistente.

---

## Step 4 - Explorer (inline, dichiarato)

[EXPLORER]: Bussola tecnica, con numeri presi **da questa macchina**.

- `PDO::getAvailableDrivers()` → `[]`; `php -m` → niente `pdo_mysql`/`mysqli`/`sqlite`. Un backend SQL qui
  sarebbe **scritto e non provato**: scartato.
- Alternative valutate: (a) SQLite via file → non disponibile; (b) MySQL → non disponibile; (c) **file JSON
  con flock** → disponibile e sufficiente per pochi contributori noti. Scelta (c).
- Il pool del ciclo 024 (`pool.js`) espone gia' esattamente il job per-seme che serve al contributore
  (`{cmd:'job',genes,cfg,seed}` → `Fitness.runSeed`): **riuso**, nessun protocollo nuovo nel worker.
- Costo: `Fitness.evaluate` a n=48,t=4 gira in <100 ms in Node; a n=120,t=20 (default del server) in ~1-2 s
  per job — accettabile per un browser che contribuisce.

Output: scegliere lo store a file; riusare il pool esistente; il server diventa **coordinatore leggero**.

---

## Step 5 - Critic (inline, dichiarato)

[CRITIC]: Punti deboli trovati e come li ho affrontati.

- **C1 - Race fra due client.** Due `job` concorrenti potevano perdere un risultato. → **Mitigato**:
  `FileStore::transact` tiene `LOCK_EX` per l'intera lettura-modifica-scrittura (non solo per la scrittura).
- **C2 - Aliasing del GA.** Persistere lo stato GA perde l'aliasing su cui poggia il riferimento JS
  (nota in `ga.php`). → **Mitigato alla radice**: non si persiste lo stato GA, si persiste l'oracolo e si
  ricostruisce (D-031-SHAREDRUN §2).
- **C3 - Aggregato inventato.** Un client puo' mandare uno `score` falso. → **Mitigato ma non risolto**:
  il `combine` e' ricalcolato e confrontato; ma i *per-seed* restano fidati. **Limite dichiarato** (§6):
  serve un job canarino / conferma locale.
- **C4 - CSP.** `connect-src 'none'` blocca il contributore. → **Affrontato**: allentata di un termine a
  `'self'`; verificato in Firefox reale che *nessuna* violazione `connect/script/worker` scatta.
- **C5 - Deploy che sovrascrive i dati.** → **Mitigato**: `assemble.mjs` esclude `config.php` e `data/`;
  `check.mjs` **fallisce** se comparissero nel manifest.
- **C6 - N=1000 piu' pesante.** → **Misurato**: ~400-650 ms/sim-secondo (4-5x a n=200); emergenza intatta
  (`verify-page --times` verde). I test che dipendevano dai vecchi default sono stati fissati esplicitamente.

---

## Step 6 - Destroyer (inline, dichiarato)

[DESTROYER]: Attacchi tentati (non solo immaginati).

- **D1 - Iniezione nel `jobId`.** `jobId` finto `not-a-real-job` → **rifiutato** (`unknown-job`); test
  `protocol.php`.
- **D2 - Avvelenamento della selezione.** `score` alterato → **rifiutato** (`score-mismatch`); valore `INF`
  in un per-seed → **rifiutato** (`non-finite-or-out-of-range`).
- **D3 - Replay di una consegna.** Ri-inviare un job gia' consegnato → `already-done`, nessuna doppia
  valutazione.
- **D4 - Fame di lease.** Un client prende un job e sparisce → dopo `LEASE_TTL` un altro lo ottiene
  (test dedicato).
- **D5 - Ordine di arrivo.** Consegnare i risultati in ordine **inverso** non cambia la corsa (test
  `delivery order ...`).
- **D6 - Stato condiviso corrotto.** Due processi `php -S` che scrivono lo stesso file JSON: lock esclusivo,
  nessuna scrittura parziale visibile.
- **Residuo dichiarato (non risolto):** un contributore con token valido **puo' inquinare la selezione**
  con per-seed coerenti ma falsi. Accettato (§6); mitighi con canarini/conferma locale nei cicli successivi.

---

## Step 7 - Implementation

[ARCHITECT/BUILDER]: cosa e' stato scritto (elementi principali).

- `src/store.php` — `FileStore::transact(callable)` con `flock(LOCK_EX)`, decode/encode JSON, scrittura
  troncata e riflushata; `Store` interface per un futuro `MySqlStore`.
- `src/coordinator.php` — `nextJob`, `submit`, `status`, `export`, `reset`; `replay` che ricostruisce la
  corsa dall'oracolo; `pendingJobs` (SCREEN poi VALIDATE); `validateResult` (combine ricalcolato).
- `api/api.php` — operazioni + token opzionale + cookie id casuale; override `LAB3D_DATA_DIR`/`LAB3D_RUN`
  solo per test locali.
- `lab3d/src/ui/contributor.js` — pannello opt-in, pool di worker, fetch same-origin, attesa via
  `requestAnimationFrame` (nessun timer: la regola dello seam resta).
- `app.js` — ramo `#contribuisci` (early-return) che avvia il contributore e la scena.
- `page.template.html` — CSP `connect-src 'self'`, favicon `data:,`.
- `engine.js`/`app.js` — N=1000 di default + box coerente.
- `deploy/htdocs/corsa.html` + `corsa.js` — dashboard.
- `deploy/assemble.mjs`/`check.mjs` — pubblica `api/` e `src/`, mai `config.php`/`data/`; 8 nuovi gate.

Nessun file `src/sim/*`, `src/ga/*` di prodotto modificato **tranne** `engine.js` (solo il default) e
`app.js` (ramo nuovo). Seam di build OK.

---

## Step 8 - Verifier

[VERIFIER]: esecuzioni di questa sessione.

| Prova | Comando | Esito |
|---|---|---|
| Protocollo server (no HTTP) | `php lab3d/server/tests/protocol.php` | **23/0** |
| End-to-end JS↔PHP | `node lab3d/server/tests/e2e.mjs` | **7/0** (11 consegne reali accettate, 0 rifiutate) |
| Browser reale su `dist/` | `node .swhouse/cycles/evidence-031/browser-contrib.mjs` | **9/0** (Firefox: 6 consegne, corsa a gen 1, ev 8) |
| Gate di deploy | `node deploy/assemble.mjs && node deploy/check.mjs` | **29/0** |
| Suite di codice | core / exact / worker / pool / stream / live-view | 67 / 37 / 9 / 40 / 34 / 19, tutte **0 FAIL** |
| Pagina (DOM) | `verify-page --dom` | **8/0** |
| Pagina a N=1000 (default) | `verify-page --times 8,14,26,30` | verde (emergenza intatta, ~400-650 ms/sim-s) |
| Conformance PHP | `node lab3d/server/tests/run.mjs` | invariata (nessun file `src/*.php` del GA toccato) |

**Non verificato qui (PENDING_HUMAN):** che la directory `api/data/` sia **scrivibile** sul hosting reale.
Step registrato in `docs/lab3d/stato.md`.

---

## Step 9 - Scientist (inline, dichiarato)

[SCIENTIST]: leggi tratte, con i limiti.

- **Legge 1 — il confine fidato e' la coerenza, non la fisica.** Il server accetta **solo** aggregati che
  esso stesso ricalcola dai per-seed. Conseguenza misurabile: un `score` inventato non entra mai
  (`score-mismatch`, 3/3 tentativi).
- **Legge 2 — l'ordine non e' un canale.** Con l'oracolo come chiave, due sequenze invertite danno la
  **stessa** corsa (`gen`, `best`, `evaluations` identici). Misurato.
- **Legge 3 — N=1000 non rompe l'emergenza.** C15B a N=1000 (default) chiude ancora cicli e passa
  `verify-page`. Il costo cresce ~4-5x, come previsto dal box `cbrt(n/200)`.
- **Limite dichiarato:** una sola macchina, un solo motore browser (Firefox) per la verifica live; MySQL non
  testato; nessun job canarino. **H-013** (pool nel browser reale) e' **esercitato di nuovo** qui ma resta
  formalmente esonerato dall'Owner: non lo riapro, lo annoto.

---

## Step 10 - Librarian

[LIBRARIAN]: memoria aggiornata.

- Decisione **D-031-SHAREDRUN** (`memory/decisions/2026-12-08-cycle-031-shared-run-server.md`).
- NRC: nuovo item **A-034** (protocollo server) + A-035 (motore JS↔PHP) + A-036 (contributore in browser
  reale). Matrice: nuovo target **L3-13**, sezione outcome ciclo 031.
- Metrica: `total_cycles` 30→31, `decided` 27→28, `memory_entries.decisions` 31→32.
- Reputazione: `history/cycle-031.yaml` (nessun voto, `operators: []`).
- Documenti: `docs/lab3d/architettura-server.md` §9 (tappa 1 fatta), `docs/lab3d/stato.md` (ciclo 031),
  `lab3d/server/README.md` (endpoint + come si esegue).

---

## Step 11 - Votes

[COORDINATOR]: Nessun voto formale registrato (come i cicli 027-030: nessun operatore umano ha valutato in
questa sessione). `operators: []`, `votes: []`.

---

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED.**

Razionale: il problema dell'Owner ("implementa il server condiviso") e' risolto con un **servizio reale**
(endpoint + modalita' contributore + dashboard), non con una promessa; le parti verificabili in locale sono
provate **con numeri** (23/0 protocollo, 7/0 end-to-end reale, 9/0 browser reale, 29/0 gate di deploy), e le
parti **non** verificabili qui (scrittura della directory dati sul hosting, token/canarini, MySQL) sono
**dichiarate**, non nascoste. Il default N=1000 e' implementato e verificato. Le condizioni del prodotto
("cosa puoi fare oggi sul sito") sono soddisfatte: il sito ora aggrega i risultati di piu' browser.

**Condizioni (non bloccanti, prossimo ciclo):**
- C-3101: token su invito + **job canarino** nel DB (allarga il confine di fiducia senza arbitro esterno).
- C-3102: backend MySQL dietro `Store` (per la shared hosting, quando serve scala).
- C-3103: **PENDING_HUMAN** — verificare che `api/data/` sia scrivibile sul hosting al primo deploy reale.
- C-3104: export/import simmetrico col formato `importRun` JS (riproducibilita' end-to-end dalla dashboard).
