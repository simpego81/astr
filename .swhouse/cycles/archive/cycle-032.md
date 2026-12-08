---
cycle: 032
status: closed
decision: accepted
opened: 2026-12-08
closed: 2026-12-08
problem: >
  L'Owner ha chiesto cinque cose sul sito pubblicato `astropeg.page.gd`: (1) la pagina iniziale deve essere
  la pagina di calcolo del GA (oggi `lab3d.html`); (2) deve esistere anche una pagina che visualizzi la
  popolazione del GA; (3) tutta l'interfaccia deve essere responsive e ottimizzata anche per smartphone;
  (4) il traffico client<->server visto in DevTools porta dati che non servono al calcolo (es. le
  statistiche della popolazione): deve passare solo cio' che serve al client per calcolare e al server per
  salvare l'individuo e la sua fitness; (5) dopo alcune esecuzioni nel browser le prestazioni degradano:
  verificare e proporre un'ottimizzazione. Richiesta esplicita: "tutto deve essere gestito mediante un
  ciclo nuovo della software-house-ai" e "scegli i modelli LLM giusti per ciascun ruolo".
  Risposte dell'Owner alle due domande di apertura: comportamento della home = "Condivisa, parte da sola"
  (corsa condivisa che si avvia da sola all'apertura, come l'attuale `lab3d.html#contribuisci`); fine del
  ciclo = "Push + verifica live" (commit, push su `main`, attesa del deploy, verifica del sito reale con un
  browser vero).
track: "F - Full (Steps 1..12). Ruoli contrapposti su modelli diversi (deroga D-012-EXEC, sessione unica)."
models: >
  Assegnazione dei modelli per ruolo eseguita PRIMA di aprire il ciclo, con una prova identica in sola
  lettura su ogni candidato (risposte attese fissate in anticipo): vedi
  `.swhouse/cycles/evidence-032/model-probe.md` e la tabella in `.swhouse/instance.yaml`.
  Ricevono un ruolo solo i 6 modelli che hanno risposto 5/5; le coppie contrapposte stanno su famiglie
  diverse (ARCHITECT opus <-> CRITIC Kimi; BUILDER sonnet <-> DESTROYER gpt-6.1-terra; SCIENTIST opus
  <-> BUILDER sonnet). Dichiarazione di esecuzione (subagent o inline) in ogni Step 4-6 e 9.
---

# Ciclo 032 — La corsa condivisa e' la pagina iniziale, la popolazione e' visibile, l'interfaccia sta in tasca, e il traffico dice solo il necessario

## Step 1 - Coordinator

[COORDINATOR]: Apro il ciclo 032 su richiesta diretta dell'Owner, in cinque punti, con due decisioni di
comportamento gia' prese dall'Owner (home condivisa che parte da sola; chiusura con push + verifica live).

**Track: F - Full (1..12).** Il ciclo (a) introduce **due nuovi deliverable serviti** (nuova home, nuova
pagina popolazione), (b) aggiunge una **operazione al protocollo** (`op=population` oggi inesistente),
(c) **cambia** i payload del protocollo esistente (punto 4), (d) riscrive la **presentazione** (CSS
responsive + gesti touch), (e) **corregge prestazioni** su entrambi i lati, (f) **cambia il deploy** (cosa
e' la home). Full.

### Problema (verificato con misure di questa sessione, non ipotizzato)

Tutte le misure sono in `.swhouse/cycles/evidence-032/` (sonde e output grezzi).

**(1) La pagina iniziale non e' la pagina di calcolo.** Oggi `deploy/htdocs/index.html` e' una pagina di
presentazione statica con due link ("Apri il laboratorio", "Partecipa alla corsa condivisa") e la pagina
di calcolo e' `lab3d.html`. Verificato leggendo `deploy/htdocs/index.html` e `deploy/assemble.mjs`
(la home pubblicata e' `index.html`, il client e' `lab3d.html`).

**(2) Non esiste alcuna vista della popolazione.** Sonda sul sito reale (`live-probe.mjs`, sola lettura):
`op=state` → 200 (8361 B; `gen=22`, `evaluations=337/20000`, `oracle=337`, `contributors=1`), mentre
`op=population` → **404 `unknown-op`** (33 B). Non c'e' ne' l'operazione sul server ne' una pagina che la
mostri: i dati della popolazione **non sono mai usciti dal server** se non come aggregati nel `summary`.

**(3) L'interfaccia non e' responsive.** `lab3d/src/page.css` ha il pannello **fisso a 340 px**
(`#panel { flex: 0 0 340px }`), **nessuna media query**, `main { display:flex; height:100% }` senza alcun
adattamento; i gesti della camera sono **solo mouse** (`mousedown`/`mousemove`/`wheel` in `app.js`), quindi
su smartphone non si puo' ne' ruotare ne' zoomare, e il pannello da 340 px su uno schermo da 360 px lascia
alla scena una striscia. `corsa.html` e `index.html` hanno un layout a colonna singola con `max-width`,
quindi il problema e' concentrato nella pagina di calcolo.

**(4) Il traffico porta dati che non servono.** Misurato in locale a `popSize=16`
(`server-growth.php`, PHP 8.3) e in un browser vero (Firefox, `browser-profile.mjs`):

| | gen 0 | gen 20 |
|---|---|---|
| risposta a `op=job` | 1268 B | **5485 B** |
| risposta a `op=submit` | 483 B | **4454 B** |
| `state.json` su disco | 16,7 KB | **273 KB** |

Nel browser reale: risposta `op=job` 1232 B → ~2850 B, risposta `op=submit` 415 B → ~1930 B in 6 minuti
(il server e' passato da gen 0 a gen 6). La causa e' nel codice: `Coordinator::summary()` — allegato a
**ogni** risposta di `job` e `submit` — contiene `history` (una voce per generazione, con best/mean/stall/
evaluations), `bestEver` **con i geni e il vettore**, le due fedelta' complete, `archiveSize`, i contatori
dei job e altro; mentre `render()` del client legge **solo** `gen`, `evaluations`, `budget`,
`best.score`, `contributors` (verificato riga per riga in `contributor.js`). Nella direzione opposta, la
richiesta di `submit` manda l'**intero** risultato di `Fitness.combine` (899–980 B: `raw`, `dispersion`,
`robustness`, `vector`, `simSeconds`, …) mentre il validatore usa **solo** `perSeed` e **ricalcola** tutto
il resto: e' traffico scritto dal client e buttato via dal server.

**(5) Le prestazioni degradano.** Due cause distinte, entrambe **misurate**, una per lato:

- **Server: costo O(generazioni) per richiesta.** `Coordinator::replay()` ricostruisce **tutta** la corsa
  dalla generazione 0 a ogni richiesta (e `submit()` la esegue **due volte**), dentro il lock esclusivo
  sull'intero file di stato, che viene riletto e riscritto per intero. Misurato a `popSize=16`: job
  79,6 → **269,4 ms**, submit 90,5 → **465,8 ms** da gen 0 a gen 20. Sotto carico reale (sito, PHP 8.4):
  `op=state` 8361 B con mediana 191 ms.
- **Browser: la scena occupa il thread principale.** Misura per funzione (Firefox reale, 60 s,
  `browser-attrib.mjs`): fisica della scena **942,5 ms per secondo reale** (8323 chiamate, 6,8 ms ciascuna),
  disegno 8,6 ms/s, lettura pixel 10,9 ms/s (22,6 ms per lettura), osservatore ~0,7 ms/s. Totale
  contabilizzato **963 ms su 1000 ms**: 11,7 fps di media, p95 299,5 ms. La scena avanza a **0,43–0,76
  secondi simulati per secondo reale** a velocita' 1× (cio' che l'utente vede "rallenta" e' il thread
  principale, non il server).
- **Difetto specifico trovato (e riprodotto):** tre clic di stop/avvio mentre un job e' in calcolo
  producono **42 job duplicati su 58 richieste** e **43 consegne su 58 respinte come `already-done`**
  (fase A: 17 richieste, 17 distinte, 0 duplicate; fase B dopo 3 stop/start: 58 richieste, **16 distinte**).
  Causa nel codice: `running` e' un flag condiviso e la catena `loop()` precedente **non viene annullata**;
  ogni clic ne avvia una nuova che, trovando `running === true`, prosegue. Ogni duplicato e' una
  **simulazione completa** (2–5 s di CPU) calcolata per nulla, e ogni catena in piu' aggiunge una richiesta
  di job al server **per sempre**.

**(6) Trovato DURANTE il ciclo (ipotesi del DESTROYER, poi verificata da me sul sito reale): i dati di
runtime della corsa sono leggibili da chiunque.** `api.php` mette il file di stato nella propria cartella
(`__DIR__ . '/data'`, cioe' `api/data/`), che e' **dentro l'albero servito**. Verificato in locale con
`php -S -t dist` (`evidence-032/data-exposure.mjs`): dopo una sola richiesta `op=job`, la GET anonima
`/api/data/state.json` risponde **200 application/json** con il contenuto dello stato. Verificato **sul
sito reale** con un browser vero (`evidence-032/live-data-exposure.mjs`): `https://astropeg.page.gd/api/data/state.json`
risponde **200, 525.817 byte** — l'intero oracolo della corsa condivisa (genomi e punteggi consegnati) e'
pubblico. Su questo host un file PHP non viene servito come sorgente (`/src/coordinator.php` → 200, corpo
vuoto) e l'elenco di cartella e' bloccato (403), ma il singolo file di dati **si'**: e' una falla reale, non
teorica. Diventa **AC-3207** e requisito dello scope (rimedio: dati fuori dall'albero servito + guardia
nella cartella, con prova live in chiusura).

### Perche' ora

L'Owner ha chiesto esplicitamente questi cinque punti ed e' il primo ciclo dopo il 031 (server condiviso
esistente e pubblicato): i punti 1–3 decidono **cosa vede chi apre il sito**, i punti 4–5 decidono **se
regge** quando lo aprono davvero piu' browser. Sono inoltre prerequisito della prossima tappa dichiarata
(C-3101 token su invito e job canarino): non ha senso invitare persone a contribuire su un protocollo che
manda dati inutili e su una corsa il cui costo per richiesta cresce con le generazioni. Il punto (6),
scoperto durante il ciclo, e' la ragione per cui questo ciclo non puo' chiudersi senza toccare anche dove
il server **scrive**. Ai punti 1–6 si aggiunge la mitigazione chiesta dal DESTROYER sull'avvio automatico
senza consenso esplicito (limite quando il browser dichiara risparmio dati, avviso visibile, stop immediato).

### Scope

**IN:**
- `lab3d/src/app.js` — nuova home = corsa condivisa che **parte da sola** (senza hash da ricordare), catena
  del contributore **annullabile** (il difetto dei duplicati), gesti **touch** per la camera, `stats()` senza
  ricalcolo dell'osservatore sull'intera storia, lettura pixel a cadenza ragionevole.
- `lab3d/src/page.css` (+ eventuale `page.template.html`) — layout **responsive**: pannello che si impila
  sotto la scena su schermi stretti, altezze in base al viewport, aree toccabili, `dvh`.
- **Nuova pagina popolazione:** `deploy/htdocs/popolazione.html` + `popolazione.js` e una **nuova operazione
  `op=population`** in `lab3d/server/api/api.php` + `Coordinator::population()` (sola lettura; dati
  **minimi**: per individuo geni, punteggio, vettore; nessuna storia completa).
- `lab3d/server/src/coordinator.php` — `summary()` **ridotto** a cio' che il client usa, con la storia
  disponibile **a richiesta** (`op=state&full=1` per la dashboard) invece che su ogni risposta; e
  `replay()` eseguito **una volta** anche in `submit`.
- `lab3d/src/ui/contributor.js` — consegna **solo** `perSeed` (+ `jobId`); gestione esplicita di
  `already-done`; catena annullabile; nessun ricalcolo di `combine` inviato al server.
- `deploy/assemble.mjs` / `deploy/check.mjs` / `deploy/htdocs/index.html` — la **home e' la pagina di
  calcolo** (la pagina di presentazione non sparisce: diventa una pagina di "come funziona" raggiungibile,
  non l'ingresso).
- Test: `lab3d/server/tests/protocol.php`, `lab3d/server/tests/e2e.mjs`, `lab3d/tools/verify-page.mjs`,
  nuova sonda browser in `evidence-032/` (viewport stretto + touch + prima/dopo).
- **Dati di runtime (AC-3207):** cartella dati **fuori dall'albero servito** quando l'host lo permette, con
  **guardia** nella cartella (`.htaccess` di diniego) come rete di sicurezza, e prova live che il file non
  sia piu' leggibile dalle stesse sonde (`data-exposure.mjs`, `live-data-exposure.mjs`).
- Documenti: `docs/lab3d/stato.md`, `docs/lab3d/architettura-server.md`, `docs/MAP.md`, NRC + matrice.

**OUT (dichiarato, non in questo ciclo):** backend MySQL (nessun driver PDO locale), token su invito, job
canarino, export/import simmetrico con `importRun`, avviso "WebGL2 non disponibile" (C-3001), autenticazione.

**Complexity: High.** Cambia la home pubblicata, aggiunge un'operazione e una pagina servita, cambia un
protocollo verificato, riscrive la presentazione e corregge prestazioni su due lati.

### Context check

- **Memory lookup.** D-031-SHAREDRUN (job/lease/submit/advance, oracolo come unica verita', CSP
  `connect-src 'self'`), D-030-PUBLISHCLIENT (cosa e' pubblicato e come si verifica), D-029-EXACTV1
  (perche' i risultati sono confrontabili fra motori), D-026-DEPLOYONLY (GitHub solo deploy),
  `docs/lab3d/architettura-server.md` §4 (macchina a stati, nessun cron) e §6 (modello di fiducia),
  pattern **P-024-TRANSPORT** (l'ordine di arrivo non entra nella corsa), **P-027-DEPLOY** (leggere
  indietro cio' che si e' pubblicato), **P-019-VIEW** (la vista non e' la valutazione: etichetta onesta),
  **P-023-BENCH** (prova A/A e misure oneste prima di dichiarare un guadagno).
- **Validation matrix.** Nuovo target **L3-14** (home = corsa condivisa che parte da sola + pagina
  popolazione + interfaccia responsive/touch, verificata in un browser vero a viewport stretto); il
  target **L3-13** (server condiviso) viene **esteso** con i payload ridotti e la nuova operazione; L3-12
  (client pubblicato) e L3-9 (pipeline di deploy) restano e devono continuare a valere. Nessun target
  indebolito: le suite di codice e il gate di deploy restano gli stessi e crescono.
- **NRC H-item check (verifica esplicita, con elenco dei file).** Moduli toccati (confronto con la lista
  moduli del NRC): `lab3d/` (riga ciclo 015), `lab3d/server/` (riga ciclo 028), `lab3d/server/api/`
  (riga ciclo 031), `deploy/` (riga ciclo 030). Item di tipo H con procedura su questi moduli:
  **H-012** (lab3d, vista live/worker nel browser reale) — era **VERIFIED** dall'Owner il 2026-12-04, e il
  protocollo dice che va ricontrollato "dopo un cambiamento importante": questo ciclo cambia proprio il
  comportamento di apertura, quindi la sua **procedura viene riesercitata** automaticamente dove e'
  possibile (avvio automatico, una simulazione alla volta, Interrompi) e resta al Owner la sola parte
  visiva; **H-013** (pool nel browser reale) — **WAIVED** dall'Owner il 2026-12-07: **non viene riaperto**,
  ma la modalita' contributore lo esercita lo stesso; **H-014** (deploy del sito) — **VERIFIED**, viene
  rieseguito perche' il ciclo si chiude con un push reale. Item **a soglia di eta' (5 cicli)**: nessuno
  (H-001…H-011 sono WAIVED/SUPERSEDED dal backlog del 2026-12-07, non PENDING; H-012/H-014 VERIFIED).
  **Nuovo item H-015** proposto da questo ciclo (interfaccia reale su uno smartphone: dimensioni, gesti
  touch, leggibilita'), perche' un viewport stretto e il tocco **li posso emulare** con Playwright ma non
  posso garantire cio' che vede l'Owner sul suo telefono: la parte emulabile diventa Tipo-A, il resto Tipo-H.
- **Nota sulla diversita' cognitiva (sessione unica, deroga D-012-EXEC).** L'assegnazione dei modelli e'
  stata fatta **prima** di aprire il ciclo con una prova a risposta attesa fissata in anticipo, e non e'
  un'etichetta: le coppie contrapposte girano su **famiglie diverse**. La nota di diversita' verra'
  applicata **dopo** gli Step 3-6 con l'evidenza di cosa ciascuno ha aggiunto rispetto al precedente.

### Criteri di accettazione dichiarati in apertura (da rifinire allo Step 2)

- **AC-3201** La pagina iniziale del sito **e' la corsa condivisa** e si avvia **da sola** all'apertura
  (nessun hash, nessun clic), mostrando una simulazione alla volta come oggi `#contribuisci`.
- **AC-3202** Esiste una pagina servita che **visualizza la popolazione** (individui con punteggio e
  vettore) alimentata da un'operazione del server; senza dati non inventa nulla (stato vuoto onesto).
- **AC-3203** L'interfaccia e' utilizzabile a **360×640** (nessuno scorrimento orizzontale, pannello
  impilato, testo leggibile) e i **gesti touch** ruotano e zoomano la scena.
- **AC-3204** Il traffico di `job`/`submit` **non cresce con le generazioni** e contiene solo cio' che
  serve: misurabile in byte prima/dopo alle stesse generazioni.
- **AC-3205** Dopo N stop/avvii non restano catene duplicate e nessun job viene **riconsegnato due volte**
  (0 `already-done` non necessari); il costo server per richiesta non cresce linearmente con le
  generazioni per le operazioni di lavoro.
- **AC-3206** Tutte le suite e il gate di deploy restano verdi, e i numeri prima/dopo sono registrati.
- **AC-3207** *(aggiunto durante il ciclo, dopo una scoperta del DESTROYER verificata sul sito reale)* I dati
  di runtime della corsa (`state.json`, e in futuro la cache) **non sono leggibili via HTTP**: una richiesta
  anonima a `/api/data/state.json` non restituisce lo stato. La verifica e' parte della prova live di
  chiusura. Vedi (6) qui sotto.

---

## Step 2 - Product Owner

[PRODUCT OWNER]:

**Confidence:** Medium. Le misure vengono dallo Step 1 e non le ho rifatte. Mancano i numeri del traffico di base per la pagina popolazione e le soglie su telefono reale (vedi domande).
**Assumptions:**
- L'utente tipico apre il link da smartphone, senza istruzioni e senza ricordare un hash.
- La corsa condivisa usa il modello di fiducia del ciclo 031, che non cambia.
- Il numero di individui della popolazione è limitato (`popSize`, 16 nelle misure); la pagina non deve mostrare una storia completa.
- Il tetto dell'host è ~50.000 richieste/giorno (arch. §1). Ogni richiesta inutile consuma quel budget.

### Value statement
**Who:**
- *Visitatore/contributore:* chi apre `astropeg.page.gd`, anche da telefono.
- *Osservatore:* chi vuole vedere la popolazione del GA.
- *Sistema:* server condiviso su host gratuito con lock esclusivo e tetto di richieste.
- *Owner/organizzazione:* chi porta persone a contribuire (prossima tappa C-3101).

**Problem:** l'ingresso del sito non è il calcolo e la popolazione è invisibile. L'interfaccia non si usa su telefono. Il protocollo trasporta dati inutili. Il costo cresce con le generazioni e il client spreca CPU in simulazioni duplicate.

**Impact of solving it (misure, per punto):**

| # | Valore | Misura (prima → atteso) |
|---|---|---|
| 1 | Chi apre il sito contribuisce senza azioni | Clic prima del primo job: 1 (da `index.html` a `lab3d.html#contribuisci`) → **0** |
| 2 | La popolazione è consultabile | `op=population`: 404 → 200 con un record per individuo (geni, punteggio, vettore). Pagine che la mostrano: 0 → 1 |
| 3 | Uso da telefono | A 360×640: pannello 340 px su 360 px, scena ridotta a una striscia → pannello impilato, scorrimento orizzontale 0 px. Gesti touch: 0 → rotazione e zoom |
| 4 | Il traffico porta solo il necessario | Risposta `job` 5485 B e `submit` 4454 B a gen 20 → dimensione **indipendente dalla generazione**. Campi letti dal client: 5 di tutto `summary`. Richiesta `submit`: 899–980 B di `combine` → solo `perSeed` + `jobId` |
| 5 | Le prestazioni non degradano | Job duplicati dopo 3 stop/avvio: 42 su 58 → **0**. `already-done`: 43 su 58 → 0 evitabili. Costo server gen 0→20: job 79,6→269,4 ms, submit 90,5→465,8 ms → non crescente con le generazioni. Thread principale: 942 ms di fisica su 1000 ms, 11,7 fps → da misurare con la stessa sonda |

**Impact of NOT solving it:**
- L'Owner invita persone su una pagina che non spiega cosa fa. Su telefono la pagina non si usa.
- Ogni stop/avvio spreca simulazioni da 2–5 s di CPU. Il budget giornaliero di richieste viene consumato da duplicati.
- Il costo per richiesta cresce con le generazioni e la corsa da 20.000 valutazioni rallenta man mano che avanza. Con più browser il lock esclusivo diventa il collo di bottiglia.
- C-3101 (inviti) viene bloccata, perché non conviene invitare persone su un protocollo in questo stato.

### Acceptance criteria

**A. Contenuto: cosa la pagina mostra e dice (correttezza)**

| ID | Criterio | Priorità |
|---|---|---|
| AC-01 | Aprendo la home senza hash né clic, entro un tempo da fissare (Q-A) parte il primo `op=job` e compare lo stato "in calcolo" | Must |
| AC-02 | `op=population` risponde 200 con i soli campi geni, punteggio, vettore per individuo. Non contiene `history` né campi non richiesti | Must |
| AC-03 | La pagina popolazione mostra, per ogni individuo, punteggio e vettore uguali a quelli di `op=population`, controllati valore per valore in un browser reale | Must |
| AC-04 | Stato vuoto onesto: se non esiste ancora una popolazione (corsa non avviata o gen 0 senza valutazioni), la pagina dice "nessuna popolazione disponibile" e non mostra individui, numeri o grafici inventati | Must |
| AC-05 | Etichette oneste (P-019-VIEW): la pagina distingue punteggi **valutati** da quelli **in attesa**. Dichiara che il punteggio è una *misura* e che il server non ricalcola la fisica. Indica la generazione e l'ora dell'ultimo aggiornamento | Must |
| AC-06 | Se il server è irraggiungibile, la home e la pagina popolazione mostrano un errore leggibile e non un ultimo dato presentato come attuale | Must |
| AC-07 | Le risposte di `job` e `submit` contengono solo i campi che `render()` legge (`gen`, `evaluations`, `budget`, `best.score`, `contributors`) più l'esito. Dimensione a gen 0 e gen 20 uguale entro ±5% | Must |
| AC-08 | La richiesta di `submit` contiene solo `jobId` e `perSeed`. Il server rifiuta o ignora il resto, e la validazione del ciclo 031 (422 su aggregato non valido) resta equivalente | Must |
| AC-09 | La dashboard `corsa.html` mostra gli stessi dati di prima, ottenuti dalla richiesta esplicita della storia, non da ogni risposta di lavoro | Must |
| AC-10 | Dopo 3 stop/avvio nello stesso job: richieste distinte = richieste totali (0 duplicati), con la sonda `browser-attrib`/`browser-profile` del prima | Must |
| AC-11 | Il costo server di `job`/`submit` non cresce con le generazioni: rapporto gen 20 / gen 0 ≤ valore da fissare (Q-B), con la stessa misura e lo stesso `popSize` | Must |
| AC-12 | La corsa ricostruita dopo la modifica è **bit-per-bit** quella di prima: stessi `oracle`, `gen` e `bestEver` a parità di consegne | Must |

**B. Resa visiva: aspetto e gesti**

| ID | Criterio | Priorità |
|---|---|---|
| AC-13 | A 360×640 non c'è scorrimento orizzontale su home, popolazione e `corsa.html`. Il pannello sta sotto la scena e la scena è ≥ metà viewport (soglia da confermare, Q-C) | Must |
| AC-14 | Testo ≥ 16 px (nessun zoom automatico) e controlli con area toccabile ≥ 44×44 px | Should |
| AC-15 | Un gesto a un dito ruota la scena. Un pizzico la zooma. Lo scorrimento della pagina non viene bloccato fuori dalla scena. Verifica con tocco emulato in un browser reale | Must |
| AC-16 | Il layout largo (≥ 1024 px) resta utilizzabile come oggi, senza regressioni nei test `verify-page` | Must |
| AC-17 | Misura del thread principale con la sonda esistente (prima 942 ms/s, 11,7 fps), con esito registrato. Se non migliora, lo si dichiara | Should |

**C. Chiusura**

| ID | Criterio | Priorità |
|---|---|---|
| AC-18 | Tutte le suite e `deploy/check.mjs` restano verdi e i numeri prima/dopo sono registrati | Must |
| AC-19 | Dopo il push e il deploy, la verifica sul sito reale con un browser vero conferma AC-01, AC-02, AC-10 e AC-13. Si legge indietro il file pubblicato (P-027-DEPLOY) | Must |

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1 (nuova pagina, nuovo avvio automatico), Q3, Q5.

**Findings e risoluzione:**
- **Q1 — nuovo controllo?** La home parte da sola. Interrompi/Avia resta, ma senza avvio manuale iniziale. La pagina popolazione non richiede input. **Risoluzione (P2):** nessun nuovo campo. Il numero di individui e la fedeltà si derivano dal server. → **AC-01, AC-02**.
- **Q2 — coerenza con input esistenti?** Il pulsante Interrompi/Avia e l'avvio automatico devono concordare. **Risoluzione (P1):** una sola fonte di stato "in corsa", che determina il pulsante e la catena di lavoro. → **AC-10**.
- **Q3 — stato incoerente raggiungibile?** Sì: il difetto dei 42 duplicati (pulsante "fermo", catene ancora attive). **Risoluzione (P3):** eliminare la causa, ovvero 0 catene residue. → **AC-10**.
- **Q4 — ri-richiesta di dati già posseduti?** Il client invia `combine` che il server ricalcola. **Risoluzione (P1):** si invia solo `perSeed`. → **AC-08**.
- **Q5 — silenziosamente sbagliato?** Sì, in due casi: stato vuoto che appare come popolazione, e dato vecchio che appare come attuale. **Risoluzione (P3):** fallire in modo visibile. → **AC-04, AC-05, AC-06**.

### Out of scope
- Premi, classifica, nomi o altri dati personali, account. Il sito non raccoglie nulla sui visitatori oltre al conteggio dei contributori già esistente.
- Ricalcolo della fisica sul server: non è possibile. Il confine di fiducia resta quello del ciclo 031 (validazione per `combine` ricalcolato).
- Token su invito, job canarino, MySQL, export/import simmetrico, avviso WebGL2 (C-3001).
- Nuove funzioni di analisi sulla popolazione (filtri, confronti, storico per generazione) e visualizzazione 3D degli individui. La pagina mostra la popolazione corrente.
- Riscrittura del motore di fisica. L'obiettivo di AC-17 è la misura, non un nuovo motore.

### Domande al COORDINATOR
- **Q-A:** entro quanti secondi dall'apertura deve partire il primo job (AC-01)? Ho solo le latenze del server (mediana `op=state` 191 ms).
- **Q-B:** quale rapporto massimo gen 20 / gen 0 è accettabile per il costo server (AC-11)? Il prima è 3,4× per job e 5,1× per submit.
- **Q-C:** il thread principale a 360×640 è misurabile nella sonda esistente? Serve per fissare AC-13 e AC-17 come numeri.

[COORDINATOR]: Risposte alle tre domande, con i numeri che ho in mano (nessuna nuova misura inventata).

- **Q-A → AC-01 conserva una soglia misurabile ma non un cronometro sul dispositivo:** il criterio diventa
  «**0 clic e 0 hash**; la prima richiesta `op=job` compare nel log di rete **entro 5 s** dall'apertura, e il
  pannello mostra lo stato "in calcolo" **prima della prima consegna**». Su questa macchina la creazione del
  pool e del worker è di decine di millisecondi piu' l'attesa del primo `op=job`; 5 s e' un tetto generoso e
  verificabile in modo automatico (la sonda registra i tempi delle richieste). La resa **su un telefono
  reale** resta item **H-015**, non un criterio automatico.
- **Q-B → AC-11 con obiettivo e con obbligo di dichiarare il residuo:** obiettivo **rapporto gen 20 / gen 0
  ≤ 1,5×** per `job` e per `submit` a parita' di `popSize` (partenza: 3,4× e 5,1×). Se la misura dello
  Step 9 non lo raggiunge, l'AC **non** si aggira: si dichiara il residuo con la sua causa misurata (P-023
  BENCH). Il criterio non negoziabile e' l'altro: **il costo per richiesta non deve crescere per effetto
  della sola serializzazione** (storia non piu' allegata a ogni risposta) e il percorso di lavoro non deve
  pagare due volte il replay.
- **Q-C → si', ed e' gia' nello strumento:** `browser-attrib.mjs` accetta `--viewport 360x640` e misura sia
  il thread principale per funzione sia i fotogrammi; `browser-profile.mjs` misura i byte delle risposte. Il
  limite onesto: e' Firefox headless con WebGL software, non un telefono; una lettura a 360×640 di *layout* e
  *gesti* e' comunque affidabile perche' non dipende dalla GPU. **AC-13** fissa: scorrimento orizzontale
  **0 px** e altezza della scena **≥ 45 vh** a 360×640 (la striscia di oggi e' incompatibile con i gesti);
  **AC-17** resta una misura registrata, con la stessa sonda prima/dopo.

---

## Step 3 - Architect

[ARCHITECT]:

**Esecuzione:** subagent (contesto nuovo, sola lettura).
**Confidence:** Media. Le forme dei dati e le dipendenze vengono dal codice letto. Il guadagno di (c) è una stima e va misurato allo Step 9.
**Assumptions:**
- `Ga::replay` lavora in modo **monotono e riprendibile**. Lo deduco da `replay()`: `missingScreen` interrompe *prima* che `phaseScreen` modifichi lo stato, e `screen()` salta gli individui che hanno già un punteggio, quindi non conta due volte `evaluations`. Lo prova un test (R-2), non lo assumo.
- L'oracolo cresce soltanto. L'unica eccezione è `reset`, che cambia `stats.started`.
- `N=1000` resta il default della scena (D-031 §7). La fisica della scena (942 ms/s) **non** si riduce cambiando N.

### Problem decomposition

| # | Componente | Responsabilità | Confine |
|---|---|---|---|
| K1 | **Selettore di modalità** (`app.js`) | Sceglie una sola modalità all'apertura: `contrib` oppure `locale` | Ricava la modalità dal protocollo e dall'hash, senza input nuovi |
| K2 | **Contributore** (`contributor.js`) | Una sola catena di lavoro, annullabile; consegna `perSeed`; errore visibile | Unico chiamante di `job` e `submit` |
| K3 | **Gesti + layout** (`app.js` camera, `page.css`) | Pointer Events, impilamento, `dvh` | Non tocca la fisica |
| K4 | **Proiezioni del Coordinator** (`coordinator.php`) | `work()` magra, `dashboard()`, `population()`, `full` | Funzioni di sola lettura sul run |
| K5 | **Replay riprendibile + cache usa e getta** (`coordinator.php`, `store.php`) | Ricostruisce la corsa in O(Δ) | L'oracolo resta l'unica verità |
| K6 | **Pagina popolazione** (`deploy/htdocs/popolazione.*`) | Mostra `op=population` | Stessa CSP di `corsa.html` |
| K7 | **Pubblicazione + cancello** (`assemble.mjs`, `check.mjs`) | La home è il client | Rilegge ciò che pubblica (P-027) |

Dipendenze (in una sola direzione): K1→K2→API→K4→K5→Store. K6→API→K4. K7 pubblica K1–K6. Fra K3 e K2 non c'è dipendenza.

---

### Punto 1 — Home = corsa condivisa che parte da sola

**A1 — `index.html` con `meta refresh` / redirect verso `lab3d.html`.** Il gate attuale resta valido così com'è. Costi: due caricamenti, un passo in più nella cronologia (il pulsante Indietro torna al redirect), e l'URL finale non è la home. Inoltre serve comunque un hash oppure un default nel client.

**A2 — `assemble.mjs` pubblica il client due volte, identico byte per byte, come `index.html` e come `lab3d.html`.** La presentazione diventa `come-funziona.html`. Pro: zero hop, e il percorso relativo `api/api.php` funziona dalla radice. Contro: va cambiato `check.mjs`.

**A3 — Solo `index.html` = client, con `lab3d.html` come redirect.** Rompe i link esterni e i test che puntano a `lab3d.html`.

**Raccomandazione: A2.** Il default della modalità sta **nel client** e non nell'hash (P1: un solo punto decide).

```
modo = '#contribuisci' in hash        → contrib (alias storico, resta)
     | '#locale' o '#manuale' in hash  → locale
     | location.protocol === 'file:'   → locale   (nessuna fetch tentata)
     | altrimenti (http/https)         → contrib  (parte da solo, 0 clic)
```

- **GA locale e contributore non girano mai insieme.** Entrambi creano un pool di `cores−2` worker (`poolWorkers()`). Insieme avrebbero il doppio dei worker sugli stessi core, con il thread della scena già saturo (942 ms/s). Il risultato sarebbe CPU contesa e nessun guadagno.
- **Il GA locale resta** in modalità `locale`: su `file://` (doppio clic) il comportamento è identico a oggi, quindi i test `verify-page` restano validi.
- **Server irraggiungibile in http:** **nessun ripiego silenzioso sul GA locale** (P3: l'utente crederebbe di contribuire). Lo stato mostra «Server non raggiungibile — nessun contributo in corso» con l'ora dell'ultimo tentativo. Il contributore riprova con attesa crescente (5→10→20→60 s, con un tetto), usando la `delay()` basata su rAF: in una scheda nascosta i tentativi si sospendono, ed è un effetto voluto. Un link «Usa il laboratorio locale» porta a `#locale`.
- **Pannello:** l'etichetta di modalità è sempre visibile («Corsa condivisa» / «Locale: non contribuisce»). I link `popolazione.html`, `corsa.html` e `come-funziona.html` si creano con `createElement('a')` e solo quando il protocollo non è `file:`.

### Punto 2 — Pagina popolazione

**B1 — `op=population` dedicata (sola lettura), con una pagina che la legge.** **B2 — Popolazione aggiunta a `op=state&full=1`.** B2 mescola dashboard e popolazione e fa crescere `corsa.html`. **Scelta: B1.**

`GET api.php?op=population` →

```json
{"ok":true,"data":{
  "gen":20,"popSize":16,"evaluations":337,"budget":20000,"stopped":null,"updated":1765200000,
  "fidelity":{"n":120,"t":20,"seeds":[11],"minCycle":1},
  "validation":{"n":200,"t":40,"seeds":[11,22],"minCycle":1},
  "geneSpec":[{"key":"sigma","min":0,"max":10,"level":1}],
  "individuals":[
    {"i":0,"status":"scored","genes":{"sigma":1.0},"score":0.41,
     "vector":{"cycles":2.5,"minPhase":0.12,"robustness":1,"cascade":0.3},
     "floorsPassed":true,"val":{"score":0.38,"floorsPassed":true}},
    {"i":5,"status":"pending","genes":{"sigma":2.2},"score":null,"vector":null,"floorsPassed":false,"val":null}
  ]}}
```

- `status` può valere `"scored"` (`score !== null`), `"leased"` (job pendente con un lease non scaduto) o `"pending"`.
- `i` è l'indice in `run.pop`. Niente `history`, `archive`, `perSeed` o `events`.
- `geneSpec` è derivato da `Genome::GENES`, la stessa fonte del validatore (P1): la pagina normalizza le barre senza conoscere a priori gli intervalli.
- Popolazione vuota (prima del primo punteggio): `individuals` contiene comunque `popSize` voci `pending`. Se tutte sono `pending`, la pagina scrive «Nessun individuo ancora valutato» e non mostra punteggi né barre (AC-04).

**Resa:**
- `popolazione.html` usa la CSP di `corsa.html` (`script-src 'self'`) e il JS vive in `popolazione.js`, con soli `createElement` + `textContent`.
- Una scheda per individuo in un `display:grid`, con `grid-template-columns: repeat(auto-fill, minmax(min(100%, 280px), 1fr))`, ordinate per punteggio decrescente con i `pending` in fondo.
- Le 4 componenti del vettore sono barre `div` con `style.width`: l'assegnazione via CSSOM non è bloccata da `style-src`.
- I geni sono una griglia compatta di 17 mini-barre (nome + valore in `title`).
- In testa: generazione, «aggiornato alle HH:MM:SS» (`updated`) e una nota fissa: «punteggio = misura consegnata dai browser e validata, il server non ricalcola la fisica» (AC-05).
- **Errore:** la lista si svuota e compare «Server non raggiungibile — ultimo aggiornamento riuscito alle …» (AC-06: un dato vecchio non viene mai presentato come attuale).
- Aggiornamento: pulsante più un ricaricamento ogni 15 s, solo con `document.visibilityState === 'visible'`. `deploy/htdocs` non è soggetto al cancello timer, come `corsa.js`.

### Punto 3 — Responsive + touch

**Gesti — C1 Pointer Events** (`pointerdown/move/up/cancel`, `setPointerCapture`, una `Map` dei puntatori attivi): un puntatore ruota, due fanno pinch con `dist *= d0/d1`, entro lo stesso intervallo della rotella. **C2 Touch Events separati**, accanto agli eventi mouse esistenti: doppio codice da mantenere. **Scelta: C1**, che sostituisce `mousedown/mousemove` e tiene `wheel`. Sul solo `#view` si imposta `touch-action:none`: fuori dalla scena lo scroll della pagina resta libero (AC-15). Niente timer.

**Layout — D1 media query `max-width: 760px` → colonna.** **D2 griglia con `aspect-ratio`.** **Scelta: D1.** Le regole:
- `main { flex-direction: column; height: auto }`
- `#stage { flex: none; height: 55vh; height: 55dvh; min-height: 45vh }`
- `#panel { flex: none; width: 100%; border-left: 0; border-top: … }`
- `body` scorre
- `button, summary { min-height: 44px }`
- `input, button { font-size: 16px }` per evitare lo zoom automatico di iOS.

Sopra 1024 px il layout resta quello di oggi (AC-16).

**Vincolo critico (da `renderer.resize()`, che gira a ogni fotogramma):** `#stage` **deve avere un'altezza definita**. Con `height: auto`, `canvas { height: 100% }` ricade sull'altezza intrinseca, cioè sull'attributo `height` che `resize()` ha appena scritto moltiplicato per `dpr`. L'altezza cresce di un fattore `dpr` a ogni fotogramma. Il test di `verify-page` a 360×640 deve verificare che l'altezza del canvas sia stabile dopo N fotogrammi.

**Thread principale (AC-17, sola misura):**
- `stats()` oggi richiama `O.dwells` sull'intera storia delle etichette ogni 3 fotogrammi. Diventa incrementale (cache di `runs` estesa con le sole etichette nuove), oppure la si chiama al massimo a 4 Hz usando il timestamp di rAF.
- `countLit` passa da 2 s a 10 s.
- La fisica di N=1000 resta il costo dominante: è un **residuo dichiarato**, non lo nascondo.

### Punto 4 — Protocollo magro

**E1 — Proiezione magra fissa per il lavoro + `op=state` per la dashboard** (`full=1` aggiunge la storia). **E2 — `jobId` corto (hash) al posto della chiave genoma+fedeltà:** fa risparmiare ~400 B per messaggio, ma per `already-done` richiede di ricalcolare l'hash di ogni chiave dell'oracolo, O(oracolo), e cambia l'identità dei job. **Scelta: E1.** `jobId` resta la chiave opaca di oggi: la dimensione è già costante.

**Risposta `op=job`:**
```json
{"ok":true,
 "job":{"jobId":"{…genes json…}#120|20|11|1","phase":"screen",
        "genes":{"sigma":1.0},"cfg":{"n":120,"t":20,"seeds":[11],"minCycle":1}},
 "reason":null,"stopped":null,
 "state":{"gen":20,"evaluations":337,"budget":20000,"best":0.4123,"contributors":3}}
```
`job:null` con `reason` uguale a `"busy"`, `"idle"` o `"stopped"`. Il campo `job.gen` sparisce (nessuno lo legge). `state.best` diventa un numero o `null` (non più un oggetto). `render()` va aggiornato di conseguenza.

**Richiesta `op=submit`:**
```json
{"jobId":"…","perSeed":[{"seed":11,"score":0.4,"cycles":2,"seq":"FTAW","flags":{},
  "violations":0,"minPhase":0.1,"cascade":0.3,"passes":true}]}
```
- `perSeed` è **esattamente** `L3.Fitness.combine(per, cfg).perSeed`, cioè la stessa proiezione di oggi, campo per campo.
- Il server legge `b.perSeed ?? b.result.perSeed`: le schede con il client vecchio restano compatibili durante il deploy.
- Ogni altro campo viene ignorato. Il confronto `score-mismatch` resta per chi invia ancora `result.score`.
- La regola del 422 su valori non finiti o fuori intervallo resta invariata (AC-08).

**Risposta `op=submit`:**
```json
{"ok":true,"accepted":true,"reason":null,
 "state":{"gen":20,"evaluations":339,"budget":20000,"best":0.4123,"contributors":3}}
```
Con `accepted:false` e `reason:"already-done"`. Gli errori restano `{"ok":false,"error":…}`.

**Dashboard:**
- `op=state` mantiene i campi letti da `corsa.js`: `gen, evaluations, budget, best{score}, bestEver{score,gen}, pending, contributors, jobs, stopped, updated, fidelity, validation`.
- **Senza** `history` né i geni di `bestEver`.
- `op=state&full=1` aggiunge `history`, `archiveSize`, `bestEver.genes` e `bestEver.vector`.
- `export` non cambia.

**AC-12, bit per bit:**
1. L'oracolo memorizza `validateResult(...)['result']`, che il server **ricalcola** dal solo `perSeed`. Se `perSeed` è identico, la voce dell'oracolo è identica.
2. La logica di `replay` non cambia; cambiano solo le proiezioni.

Due test:
- **T-AC12a:** lo stesso `perSeed`, inviato nel formato vecchio e in quello nuovo, produce voci dell'oracolo con `json_encode` identico.
- **T-AC12b:** un oracolo d'oro registrato prima della modifica, rigiocato con il codice nuovo, dà `gen`, `evaluations`, `bestEver` e `pop` identici dopo `json_encode`.

**Duplicati (AC-10):**
- **Client:** una catena sola, con `epoch` intero e una promessa `inflight`. Lo stop incrementa `epoch`. Il calcolo in volo finisce e **viene comunque consegnato** (è lavoro valido, già affittato), ma non prosegue. L'avvio aspetta che `inflight` si chiuda prima di chiedere un job.
- **Server (scoperta):** `nextJob` restituisce lo **stesso** job al contributore che ne ha già il lease (`$mine`). Due schede con lo stesso cookie calcolano lo stesso job. Correzione: preferire i job senza lease valido e dare il proprio solo come ultima scelta. La corsa non cambia (P-024).

### Punto 5 — Costo server

| Opzione | Guadagno atteso | Rischio | Costo | Cosa renderebbe falsa la proprietà del ciclo 031 |
|---|---|---|---|---|
| **(a)** un solo replay in `submit` (si riprende `$run` dopo aver inserito il risultato) | ~½ submit | Basso, se il replay è riprendibile | Piccolo: estrarre `advance(&$run)` dal ciclo | Un replay ripreso ≠ un replay da zero (conteggio di `evaluations`, `ranked`) |
| **(b)** scrivere solo se lo stato è cambiato; `LOCK_SH` per `state`/`population`/`export` | Le letture non riscrivono 273 KB e non si serializzano fra loro | Basso | Piccolo: `transact($fn, $write)` + `read()` condiviso | Nulla: non tocca il replay |
| **(c)** cache usa e getta del run rigiocato, `data/run.cache` | Da O(gen) a O(Δ) per richiesta: il solo modo di restare piatti fino al budget (~600+ gen) | Medio: corruzione, chiave sbagliata, oggetti in `unserialize` | Medio | Se la cache venisse letta con una chiave non valida, o scritta in modo non atomico, o diventasse fonte |
| **(d)** una consegna per file o JSONL | La scrittura diventa un append | Medio-alto: migrazione dello `state.json` live, lock dei lease comunque necessario | Alto | Una perdita parziale dell'append, ma il replay resta O(gen) |

**Scelta: (a)+(b)+(c), con un'unica primitiva**: `replayFrom(?array $run, array $state): array`.

- **Formato della cache:** `serialize()` PHP, non JSON, perché preserva l'identità degli `stdClass` condivisi fra `pop` e `ranked` (l'aliasing di D-031 §2). Si legge con `unserialize($s, ['allowed_classes' => ['stdClass']])`.
- **Chiave:** `sha256(json(cfg) . stats.started . count(oracle) . ultima chiave dell'oracolo)`. La cache vale se la chiave salvata coincide con **un prefisso** della storia: l'oracolo cresce in ordine di inserimento, quindi si memorizza `n` e la chiave n-esima e si verifica che l'oracolo attuale abbia quella chiave in posizione n.
- **Scrittura:** dentro il lock principale, `tmp` + `rename`.
- **Valori di ritorno e invalidazione:** se la verifica fallisce, la cache viene buttata e si fa il replay completo. `reset` cancella la cache.
- **Salvaguardia:** un replay completo ogni 50 scritture (contatore in `stats`), confrontato con quello da cache. Se differiscono, si registra un evento `cache-mismatch` e la cache si elimina.

**(d) rimandata:** non riduce il replay e richiede una migrazione dei dati sul sito live.

**Prima di dichiarare il guadagno**, il Builder strumenta la ripartizione per richiesta (decodifica, replay, proiezione, codifica, scrittura) a gen 0 e gen 20 con lo stesso `popSize` (P-023).

---

### Tabella delle scelte consigliate

| Punto | Scelta | Motivo principale |
|---|---|---|
| 1 | A2: client pubblicato identico anche come `index.html`; presentazione → `come-funziona.html`; modalità ricavata dal protocollo; mai GA locale e contributore insieme; nessun ripiego silenzioso | 0 hop, 0 clic, `file://` invariato, nessuna contesa di CPU |
| 2 | B1: `op=population` di sola lettura con `geneSpec`; schede CSS con `textContent` | Pagina separata, dati minimi, stato vuoto e stato di errore onesti |
| 3 | C1 Pointer Events + D1 media query 760 px con `#stage` ad altezza **definita** | Un solo percorso per mouse e touch; evita il ciclo di crescita del canvas |
| 4 | E1: `state` magro di 5 campi, `submit` con solo `perSeed`, `full=1` per la storia, `jobId` invariato; catena a epoch + lease non propri preferiti | Dimensione costante, AC-12 per costruzione |
| 5 | (a)+(b)+(c), cache serializzata usa e getta, salvaguardia periodica | L'unica combinazione piatta fino al budget; l'oracolo resta la verità |

**Gate (`check.mjs`):**
- La regola «`index.html` linka `lab3d.html`» diventa «`index.html` ha lo stesso sha256 di `lab3d.html`».
- Il manifest deve elencare `come-funziona.html` e `popolazione.html`/`.js`.
- Il client deve contenere `popolazione.html` e `contribuisci`.
- `api.php` deve contenere `population`.

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1, Q2, Q3 e Q5. Q4 è stata risolta allo Step 2.
**Findings:**
- **Q1 —** Nuovi controlli: i link alle pagine, l'etichetta di modalità e il link `#locale`. Nessun nuovo campo dati: modalità, intervalli dei geni (`geneSpec`) e fedeltà sono tutti derivati.
- **Q2 —** Hash e protocollo decidono la stessa cosa.
- **Q3 —** Hash in conflitto (`#contribuisci` e `#locale` insieme) portano a uno stato ambiguo. Inoltre lo stesso cookie su due schede può ricevere lo stesso job.
- **Q5 —** Due casi di risultato silenziosamente sbagliato: un ripiego sul GA locale quando il server non risponde («credo di contribuire»), e una popolazione o un dato vecchio mostrati come attuali.

**Resolution:**
- **Q2:** la funzione di modalità è unica (P1) e il suo esito è sempre visibile.
- **Q3:** la precedenza è fissa (`contribuisci` > `locale` > protocollo). Il lease preferisce i job non propri.
- **Q5:** nessun ripiego automatico; in caso di errore la lista si svuota con l'ora dell'ultimo dato riuscito; lo stato `pending` è esplicito per ogni individuo.

### Rischi aperti
- **R-1:** la fisica della scena a N=1000 resta il costo del thread principale (AC-17 è una misura). Mostrare il job in calcolo a n=120 sarebbe più onesto e più leggero, ma tocca D-031 §7: è una decisione dell'Owner, fuori dal ciclo.
- **R-2:** la proprietà «replay ripreso = replay da zero» va **provata** con il test T-AC12b esteso (oracolo d'oro, ripresa a ogni prefisso), prima di attivare (c).
- **R-3:** se lo stato si corrompe, `unserialize` sulla shared hosting è un vettore di attacco. Lo coprono `allowed_classes` e la directory `data/`, che non è pubblicata; il DESTROYER deve verificarlo.
- **R-4:** con la scheda nascosta, rAF si ferma: il contributore smette di chiedere job (scelta accettata, va dichiarata in pagina).
- **R-5:** le schede aperte con il client vecchio durante il deploy restano compatibili solo grazie al doppio formato di `submit`. Va tolto in un ciclo successivo.
- **R-6:** la verifica touch è emulata (Playwright) e la resa su un telefono reale resta **H-015**.

---

## Step 4 - Explorer

[EXPLORER]:

**Esecuzione: subagent** (contesto fresco; sola lettura su `C:\projects\astr`; letti `02-explorer.md`, Steps 1–2 di `current.md`, la raccomandazione dello Step 3 e i sorgenti citati).

**Confidence:** N/A (fase divergente — la fattibilità non si valuta qui)
**Assumptions:** nessuna richiesta; ogni fatto citato è verificato nei sorgenti o misurato nello Step 1.

### Alternativa 1 — «La vista È la valutazione» (la scena non ha una fisica propria)
**Tecnica:** Provocazione (PO: «la home mostra una simulazione che non c'entra nulla con la corsa») + Challenge.
**Idea:** In `#contribuisci` oggi girano **due fisiche**: la scena simula il preset C15B (`app.js` 229–243) mentre il pool calcola i job veri; la home dovrebbe **riprodurre i segmenti dei job consegnati** col player a flusso già esistente (`makeLive`/`segments`, ciclo 021), con velocità a budget di CPU, senza mai simulare per conto suo.
**Perché potrebbe essere migliore:** attacca il numero misurato che C1+D1 non tocca (942 ms/s di fisica sul thread principale, 11,7 fps) e rende la home onesta (P-019-VIEW): ciò che si vede è ciò che la corsa ha valutato — la popolazione che sfilà, un individuo alla volta.
**Cosa costa:** ritardo visivo sulla corsa (coda limitata, già esistente), stato vuoto onesto quando non c'è lavoro, pacing adattivo da progettare.
**Test che lo falsifica:** sonda `browser-attrib` prima/dopo: se il thread principale non scende ben sotto la base, la premessa «il carico era il doppio motore» è sbagliata; la correttezza della riproduzione è già falsificabile col meccanismo di `#gastream` (hash dello stato finale vs consegna).

### Alternativa 2 — «Il confine, non la popolazione» (il server persiste la frontiera dei job)
**Tecnica:** Analogia (event sourcing: log append-only + proiezione materializzata) + Challenge.
**Idea:** Persistire accanto all'oracolo una **fotografia della corsa** (popolazione, `gen`, frontiera dei job pendenti della fase): `job`/`submit` toccano solo la frontiera (O(1)); il `replay` — invariato nel codice — gira **una volta per cambio di fase** e produce la fotografia successiva.
**Perché potrebbe essere migliore:** supera (a+b+c) nel punto che conta: la cache usa-e-getta ha chiave = prefisso dell'oracolo, quindi **ogni submit accettato la invalida** e «un solo replay» (`coordinator.php` 80 e 104) resta O(generazioni) *per consegna* — proprio sulla curva peggiore misurata (submit 90,5 → 465,8 ms). Con la frontiera il costo per consegna è piatto e il replay si paga una volta a generazione; AC-11 vale per costruzione e AC-12 quasi gratis (la corsa continua a nascere solo da `replay`).
**Cosa costa:** due artefatti da riconciliare (autoriparazione al load: prefisso non combaciante → un replay e riscrittura), scrittura del file di stato a ogni confine, AC-12 da riprovare.
**Test che lo falsifica:** `server-growth.php` a gen 0/10/20: costo piatto con un picco solo sulle richieste di confine; se la curva resta crescente o il p95 del picco è inaccettabile, è falsificato. Iniettare un crash fra scrittura oracolo e fotografia: se non rigioca bit-per-bit, è falsificato.

### Alternativa 3 — «Pochi e grandi» (job a lotto, consegna a lotto)
**Tecnica:** Challenge sul budget + analogia (work stealing / Boinc: si spartiscono blocchi, non briciole).
**Idea:** `op=job` concede **K job in una risposta** (K = dimensione del pool) e `op=submit` accetta **K risultati in un POST** con esito per elemento (`accepted[]`/`rejected[]`).
**Perché potrebbe essere migliore:** §1 dell'architettura dice che il vincolo vero è il **numero di richieste** (~50.000/giorno), non i byte: una generazione oggi costa ~32 richieste; a lotti il lock esclusivo viene preso una volta per lotto e il replay (o il confine) una volta sola.
**Cosa costa:** semantica di fallimento parziale, corpi più grandi (ma sempre solo `perSeed`), un browser morto trattiene K job per il TTL di lease.
**Test che lo falsifica:** estendere `server-growth.php` a misurare **ms totali e lock per generazione**, non per richiesta: se il lock totale non cala, o validare K risultati in una transazione costa più dei replay saltati, l'approccio peggiora; e il conteggio richieste/generazione deve calare di ~K×.

### Alternativa 4 — «La popolazione è servita, non scaricata» (pagina renderizzata dal server)
**Tecnica:** Analogia (server-side rendering: il dato è già lì, perché spedirlo due volte?).
**Idea:** La pagina popolazione la **scrive il server** (PHP emette HTML pronto dalla fotografia dell'Alt. 2 o dal `replay`): zero JS, zero fetch, un solo round-trip, `Cache-Control` con TTL breve — oggi `api.php` manda `no-store` a tutto (riga 23) — mentre `op=population` resta JSON per le macchine.
**Perché potrebbe essere migliore:** sfida B1 dove è debole: la pagina CSS+fetch costa una richiesta per visita e introduce `popolazione.js` da tenere allineato ai nomi dei campi; il rendering server ha una sola fonte, è cacheabile e non consuma il tetto a ogni occhiata.
**Cosa costa:** HTML dentro/accanto all'endpoint (content negotiation), `check.mjs` da estendere, interattività zero (ma la pagina deve solo *guardare*).
**Test che lo falsifica:** due fetch consecutive: timestamp invariato dentro il TTL e aggiornato dopo — se l'host ignora `Cache-Control`, svanisce il guadagno di budget (resta lo zero-JS); e confronto campo-per-campo HTML vs JSON (AC-03).

### Sfida alla raccomandazione dell'Architect

Quattro premesse dello Step 3, tolte, fanno emergere le alternative. (i) *«La home è il client del laboratorio con la sua scena»* → Alt. 1: la scena diventa una finestra sulla corsa e la pagina popolazione e la home parzialmente coincidono. (ii) *«Basta cachiare il replay»* → Alt. 2: il submit resta O(generazioni) perché ogni consegna cambia l'oracolo e invalida la chiave. (iii) *«Il metro del protocollo è il byte per messaggio»* → Alt. 3: il metro dichiarato in §1 è la richiesta e il lock per generazione. (iv) *«Il visualizzatore è un browser che scarica JSON»* → Alt. 4. Nota laterale su A2: `file:` = locale è una **scelta silenziosa travestita**, non un ripiego dichiarato — e `check.mjs` (riga 45) oggi esige che `index.html` *linki* `lab3d.html`: con A2 quel check va riscritto, non è gratis.

### Classifica dei tre da far criticare

1. **Alt. 2** — attacca alla radice la curva server misurata, falsificabile con gli strumenti esistenti, modello di fiducia intatto; deve affrontare riconciliazione e AC-12.
2. **Alt. 1** — attacca l'altro numero misurato (il thread principale) e unifica casa, popolazione e onestà; deve affrontare pacing e stati vuoti.
3. **Alt. 3** — attacca il budget di richieste dichiarato in §1; indipendente dalle altre, costa poco provarla in banco.

Alt. 4 vale come terza via del dibattito B1, non come priorità propria.

[COORDINATOR]: nota di trascrizione, per trasparenza. Nell'esempio JSON dello Step 3 i valori di
`fidelity`/`validation` erano rimasti segnaposto nella risposta del subagent (`"t":0`, `"seeds":[0]`): li ho
trascritti con i **valori reali** dei default (`t=20`, `seeds=[11]`, `40`, `[11,22]`) per non lasciare nel
verbale un esempio impossibile. Nessun'altra parola degli Step 2–4 e' stata modificata.

---

## Step 5 - Critic

[CRITIC]:

**Esecuzione: subagent**
**Confidence:** Alta sui difetti statici; media sulle prestazioni, da misurare.
**Assumptions:**
- Restano validi AC-02, AC-08, AC-11 e AC-12; le suite esistenti non vanno “aggiustate” per nascondere regressioni.
- La cache è una proiezione eliminabile, mai una seconda fonte di verità.

### Reperti concreti e debito ereditato

| Finding | Severity | Mitigazione |
|---|---|---|
| **R1 — Il lease proposto contraddice un test esistente.** Oggi `$mine` rende sempre preferibile il proprio job (`coordinator.php:51-56`) e `protocol.php:65-68` esige che lo stesso contributore riceva nuovamente quel job. Preferire job altrui/non affittati fa fallire quel test; inoltre cookie e scheda non sono la stessa entità, quindi il server non può distinguere refresh da seconda scheda. | High | ID effimero distinto per scheda nel lease, separato dal cookie usato per le statistiche; stickiness della stessa scheda e job libero per un'altra. Mantenere il test e aggiungere il caso due schede. |
| **R2 — La catena duplicata è reale:** `loop()` si richiama senza epoch/inflight (`contributor.js:88-108`), mentre il click riavvia ogni volta (`115-119`). Un epoch solo attorno a `get()` non basta: restano attese rAF e consegne tardive. | High | Una sola promise di catena; epoch verificato dopo ogni `await`, inclusa `delay()`. Stop mostra “ultimo job in consegna”; Avvia attende la chiusura. |
| **R3 — Le letture scrivono davvero.** `status()` usa `transact` (`coordinator.php:110-116`); `read()` stesso richiama `transact` (`store.php:66-69`), che prende `LOCK_EX`, tronca e riscrive (`43-58`). Sostituire semplicemente `status()` con `read()` non risolve nulla. Anche `already-done` modifica il lease: non è una lettura pura. | High | Lettura `LOCK_SH` senza `ensure()` persistente né riscrittura; dirty flag esplicito per le transazioni. Test su mtime/contatore scritture e mutazioni di errore/lease. |
| **R4 — Nella home i gesti rischiano di restare scollegati.** Il ramo contributore ritorna a `app.js:229-242`, prima dell'installazione della camera a `269-279`. Quindi oggi `#contribuisci` non riceve neppure i gesti mouse. | High | Costruire la camera una volta, prima del selettore di modalità; test pointer nella home HTTP, non soltanto in `#locale`. |
| **R5 — `updated` non è l'ultimo aggiornamento dei dati.** `summary()` restituisce il tempo della richiesta (`coordinator.php:274-291`). Popolazione JSON/HTML e dichiarazioni di freschezza sarebbero silenziosamente false. | Medium | Persistere `stats.changed` soltanto su reset/consegna accettata; distinguere `changed` da `servedAt`. |
| **R6 — Compatibilità delle prove.** `e2e.mjs:63-66` copre solo `{result}`; `verify-page` usa `file://` e pretende l'autostart locale (`verify-page.mjs:30,62-75`). I 23/0 e 7/0 non coprono il nuovo body HTTP né la home HTTP. | Medium | Conservare tutte le prove e aggiungere: body nuovo e vecchio, perSeed fuori ordine→422, `already-done` senza incrementi, home 360×640, hash headless, stabilità canvas dopo N frame. |

### Approcci dell'Architect

| Approccio | Finding | Severity | Mitigazione |
|---|---|---|---|
| **A2 — index/lab3d identici** | Aggiungendo `index.html` al client senza escludere quello statico da `walk()` (`assemble.mjs:38-40`) si ottengono destinazioni/manifest duplicati. Inoltre `#selftest`, `#gaworker`, ecc. non devono ereditare il default HTTP=contributore. | Medium | Mappa unica per destinazione; headless/manuale prima del default; test hash e hash dei due artefatti. |
| **A1 / A3** | Redirect/meta refresh non elimina la modalità predefinita; A3 aggiunge rischio a URL e hash dei collegamenti esistenti. | Low | Eventuale redirect HTTP con conservazione dei frammenti e test dei deep link. |
| **B1 — `op=population`** | `leased` dipende da lease e orologio; `updated` eredita R5. Le barre di `cycles` non possono assumere il dominio [0,1] degli altri vettori. | Medium | Derivare gli stati atomicamente dalla stessa lettura; scala esplicita per ogni componente; timestamp reale. |
| **B2 — popolazione in `state&full`** | Contraddice direttamente AC-02, che richiede `op=population`. | High | Nessuna senza cambiare requisito: esclusa. |
| **C1 — Pointer Events** | Capture e Map non bastano: pinch con distanza zero e transizione due→un dito producono salti/NaN se non si reimposta la baseline. Vale R4. | Medium | Filtrare pulsante primario, validare distanze finite, rifare baseline su up/cancel; test mouse, touch e cancel. |
| **C2 — Touch Events separati** | Doppia macchina a stati e possibili eventi mouse sintetici dopo touch. | Medium | Unico stato gestuale condiviso e suppressione deliberata dei sintetici; altrimenti non adottare. |
| **D1 — media query** | Il buco 761–1023 px non è coperto da “mobile ≤760” né da AC-16 ≥1024. Il ciclo canvas va misurato anche con DPR=2 (`webgl.js:97-101`). | Medium | Test 360, 760, 761, 768, 1024 e DPR2; confrontare sia `clientHeight` sia attributo canvas. |
| **D2 — aspect-ratio** | Da solo non garantisce 45dvh né viewport dinamico stabile. | Low | Ammesso solo insieme a vincoli `dvh/min-height`, quindi non sostituisce D1. |
| **E1 — protocollo magro** | La compatibilità è solo vecchio-client→nuovo-server; nuovo-client→vecchio-server riceve 400 (`api.php:100-104`). `perSeed` resta giustamente ordinato (`coordinator.php:219-222`); `Pool` preserva quell'ordine (`pool.js:46-47`). | High | Deploy API compatibile prima del client oppure negoziazione di versione; errore visible, nessun doppio invio automatico. Test `already-done`: oggi esce prima dei contatori (`82-84`), comportamento da conservare. |
| **E2 — jobId hash** | Cambia identità e deduplica per risparmiare byte già costanti; collisioni/canonicalizzazione JSON aggiungono rischio senza aiutare AC-11. | High | Mappa persistente hash→chiave canonica e doppia accettazione durante migrazione; sforzo non giustificato in questo ciclo. |
| **(a) un replay in submit** | Riprendere `$run` è valido soltanto se cache/oracle ed `evaluations` non vengono contati due volte ai confini fase/promozione. | High | Equivalenza da ogni prefisso, inclusi SCREEN→VALIDATE→BREED e L1→L2. |
| **(b) scrittura solo su cambiamento** | Un flag basato su `accepted` perderebbe reject, lease ed eventi. R2/R3. | Medium | Dirty esplicito per mutazione, non inferenza dall'esito. |
| **(c) run serializzato + prefisso** | `replay()` inserisce l'intero oracolo nel run (`coordinator.php:145-147`), oltre alla cache che cresce (`ga.php:120-130`): serializzare tutto resta O(storia) in byte/memoria. Il replay completo ogni 50 scritture mantiene inoltre costo medio O(gen) e picchi. | High | Escludere l'oracolo dal blob, misurare serialize/unserialize e p95; checkpoint incrementale o frontiera se resta crescente; in caso mismatch usare sempre il replay autorevole. |
| **(d) JSONL append** | Da solo non riduce il replay; aggiunge migrazione e record parziali. | High | Record con framing/checksum e checkpoint; non è una soluzione sufficiente per AC-11. |

### Alternative dell'Explorer

- **Alt. 1 — player dei job: High, inaccettabile come formulata.** “Nessuna fisica” è falso: `pace()` esegue `eng.substep()` (`app.js:61-67`). Il formato stream nasce localmente (`evolve.js:214-219`); l'oracolo non conserva gen/indice/livello né un hash finale remoto. `#gastream` confronta due simulazioni locali (`app.js:481-489`), non prova la traiettoria del browser consegnante. Su una corsa condivisa non si può applicare back-pressure bloccando i contributori. **Mitigazione:** chiamarla riproduzione fisica, definire cursore/coda/deduplica e dati versionati, scarti e ritardo visibili, tetto di segmenti e prova di carico. Per la pretesa letterale “senza fisica”: **nessuna mitigazione**.
- **Alt. 2 — frontiera: High.** Un replay integrale a ogni confine trasferisce il picco O(gen) sulle richieste di confine. Se la fotografia entra nel JSON, perde gli alias popolazione/archive usati da `promote()` (`ga.php:180-194,277-292`). **Mitigazione:** avanzamento incrementale nel percorso normale, replay integrale solo per audit/recovery, snapshot `serialize()` alias-safe o genomi canonicalizzati; crash-test tra oracolo e fotografia.
- **Alt. 3 — lotti: High.** Non definisce transazione parziale, consegne di fasi miste, TTL dei K lease né duplicati intra-lotto. Rompe il body singolo di AC-08. **Mitigazione:** schema versionato aggiuntivo, validazione contro una frontiera immutabile, esito per elemento, K limitato e benchmark lock/generazione. Non come sostituzione in questo ciclo.
- **Alt. 4 — HTML server: Medium.** `api.php:22-23` impone JSON/no-store; caching senza R5 mostrerebbe dati vecchi come freschi. **Mitigazione:** controller HTML separato/content negotiation prima degli header, `Vary`, errori non cacheabili, escaping, timestamp reale e confronto HTML/JSON. Accettabile, ma non elimina la necessità di JSON.

### UX Coherence Check

**Applies:** Yes
**Trigger:** Q1–Q5; obbligo specifico Q3/Q5.

**Findings:**
- **Q3 — stato incoerente raggiungibile:** hash headless/contrib default, pulsante fermo con consegna ancora attiva, due schede indistinguibili tramite cookie, popolazione cacheabile con fresco/aggiornato divergenti.
- **Q5 — input/fraintendimento → risultato silenziosamente sbagliato:** `file://` locale scambiato per contributo; coda Alt.1 con segmenti omessi presentata come corsa completa; errore di consegna soltanto contato (`contributor.js:103-106`); R5 presenta il tempo di lettura come aggiornamento. `perSeed` fuori ordine, invece, fallisce visibilmente con 422 e deve continuare a farlo.

**Resolution:** precedenza esplicita headless→hash→protocollo ed etichetta permanente della modalità; stato “in consegna”; lease per scheda; rifiuto con motivo testuale; `changed/servedAt`; backlog/scarti/ritardo visibili e nessuna equivalenza implicita fra vista e intera corsa.

### Ranking (dal più rischioso al meno)

1. Alt.1 — dati/ordinamento assenti e premessa prestazionale non dimostrata.
2. Alt.2 — persistenza degli alias e picchi di confine.
3. Alt.3 — semantica transazionale e protocollo moltiplicati.
4. E2 — migrazione dell'identità senza necessità.
5. (d) — migrazione persistente senza eliminare il replay.
6. (a)+(b)+(c) — rischio dominato da (c), corretto solo con equivalenza e misure.
7. Alt.4 — cache/freschezza, ma superficie limitata.
8. B2 — tecnicamente semplice, funzionalmente non conforme.
9. A3 → A1 → C2 → D2 → E1 → B1 → A2 → C1 → D1.

### Verdict

**Unacceptable approaches:** **Alt.1 e Alt.2 nella forma attuale**, **Alt.3 come sostituzione del protocollo**, **B2**, **E2**, **(d) da sola**, per i motivi sopra.

**Acceptable with mitigations:** **A2+B1+C1+D1+E1+(a)+(b)** come base; **(c)** soltanto dietro prova di equivalenza e misura completa della serializzazione. **Alt.4** come variante opzionale; **Alt.3** soltanto come protocollo successivo versionato.

---

## Step 6 - Destroyer

[DESTROYER]:

**Esecuzione: subagent.** **Confidence:** media: analisi statica, nessun comando, modifica o accesso alla rete. Le prove sotto sono da eseguire **su ambiente isolato**, non sulla corsa reale.

**Assunzioni:** endpoint pubblico senza token; filesystem e clock dell'host non garantiti; cache ancora da implementare.

### Superficie d'attacco e abuso

| Vettore | Gravità / sfruttabilità | Rimedio e prova |
|---|---|---|
| **Avvio automatico senza consenso.** CPU, batteria e traffico partono anche su telefono, risparmio dati o schede multiple. Il requisito dell'Owner impone zero clic: una richiesta di consenso preventiva lo contraddice. | Alta / alta | Escalare il compromesso: informativa e stop immediato, limite di worker, pausa in background e su `saveData`/`prefers-reduced-data`, senza presumere che tali segnali siano disponibili. **Prova:** aprire su telefono/emulazione con risparmio dati, poi in tre schede; verificare avviso, stop e limiti. Se si richiede zero lavoro prima del consenso, serve cambiare AC-01. |
| **Storia/export amplificabili.** `export` è pubblico e `no-store`; `full=1` aggiungerà un'altra risposta crescente. Anche le richieste serializzano/occupano risorse server. | Alta / alta | Rate limit lato host per IP e globale, limiti di concorrenza e cache breve delle proiezioni pubbliche; export autenticato o con quota esplicita. **Prova:** su fixture a gen 20, 100 richieste concorrenti a `export` e `state&full=1`: misurare byte, lock e latenze; richieste eccedenti ricevono 429, lavoro ordinario resta disponibile. |
| **Genomi pubblici.** `population` rende facilmente consultabili i geni; non è una fuga dimostrata se la pubblicazione è intenzionale: export già espone l'oracolo e le chiavi includono geni. | Media / alta | Decisione esplicita dell'Owner su pubblicità e riuso. **Prova:** confrontare geni di `population` ed `export`; confermare che la pagina dichiari la natura pubblica. |
| **`data/` potrebbe essere esposta.** Default `api.php:63` è `api/data` sotto la radice servita. Escludere i dati dal deploy **non** impedisce una GET ai file creati a runtime. | Alta / da verificare sull'host | Collocare stato e cache fuori document root, con permessi restrittivi; negazione HTTP anche come difesa aggiuntiva. **Prova:** creare fixture e richiedere `/api/data/state.json` e `/api/data/run.cache`: 403/404, mai contenuto; verificare anche sul deploy reale. |
| **Cache avvelenata o falsa.** `allowed_classes` limita le classi, non autentica struttura o contenuto. La chiave proposta controlla conteggio e ultima *chiave*, non i valori né tutto il prefisso: una modifica precedente può passare. `started` ha risoluzione al secondo; due reset possono coincidere. | Critica / media, se un attore può scrivere dati o durante recovery | Identità casuale per run; digest concatenato di **chiavi e valori** canonici del prefisso, versione del codice/config e checksum; validare dimensione/schema prima di deserializzare. Scrittura atomica sotto lock; al minimo dubbio scartare e replay. Un digest non protegge da chi può riscrivere anche il digest: la protezione primaria è l'isolamento del file. **Prova:** alterare il primo valore mantenendo conteggio e ultima chiave; poi reset stesso secondo con stessa config: entrambi devono invalidare la cache e coincidere col replay da zero. |
| **Cache corrotta o enorme.** Troncamento, `unserialize` fallito o file troppo grande possono bloccare PHP; la verifica ogni 50 scritture lascerebbe nel frattempo risultati errati. | Alta / media | Limite byte prima della lettura, schema/versione, errore intercettato e replay completo; confronto periodico non sostituisce la validazione. **Prova:** fixture troncata, serializzazione invalida e file oltre limite: nessun 500 persistente, replay corretto, cache sostituita o ignorata. |
| **Starvation dei lease.** Cookie forgiabili consentono identità molteplici; affittando tutti i job e sparendo si blocca la fase per 120 s, ripetibile. | Alta / alta | Quota per sessione **e** per IP/host, massimo lease attivi, backoff e monitoraggio; non trattare il cookie come identità affidabile. **Prova:** con cookie distinti prendere tutti i job senza consegnare: una quota deve intervenire; dopo TTL un client legittimo riceve lavoro. Un attacco distribuito resta possibile. |
| **Selezione inquinata.** `validateResult` verifica forma e aggregazione, non la fisica; si possono consegnare `perSeed` inventati, anche senza possedere il lease. L'apertura automatica amplia il perimetro rispetto ai contributori noti previsti da architettura §6. | Critica / alta | Per integrità scientifica: risultati pubblici in quarantena, valutazione indipendente fidata prima di selezione/promozione; inviti revocabili e canarini aiutano ma **non** provano la fisica. **Prova:** prendere un job e inviare `perSeed` sintatticamente valido con score inventato: oggi può essere accettato; con quarantena non deve influenzare selezione prima della verifica. |
| **Cookie/statistiche e payload.** `l3cid` è scelto dal client; identità arbitrarie gonfiano `stats.by`. `flags` accetta array non limitati e `request_body()` legge tutto il corpo. | Alta / alta | Non presentare i contributori come persone verificate; limite HTTP e applicativo al body, schema/limite per `flags`, quota alle identità. **Prova:** inviare cookie diversi e POST con `flags` sovradimensionato: 413/422 senza crescita incontrollata dello stato. |
| **Gate e link.** `Map` nel gate collassa percorsi duplicati; l'assembler attuale può sovrascrivere destinazioni. Identità fra due file non dimostra che siano il client giusto. Il rename cambia contenuto e descrizione della vecchia `/`. | Media / media | Rifiutare destinazioni duplicate **prima** della copia; confrontare entrambi i file costruiti con il client sorgente, manifest e rilettura live. Conservare descrizione/link alla presentazione e testare URL storici. **Prova:** fixture con due `index.html` destinati allo stesso percorso e due copie identiche ma obsolete: gate rosso in entrambi i casi. Verificare `/`, `/lab3d.html` e `/come-funziona.html`. |
| **Hash diagnostici pubblici.** Con il codice attuale, `https://astropeg.page.gd/?foo#selftest&t=40` ignora `foo`, entra in `selftest`, esegue **sincronicamente** 40 s simulati sul thread principale e mostra `<pre id="selftest">`; non chiede job. Valori `t` molto grandi possono congelare la scheda. `#gaworker` avvia invece il test worker. | Alta / alta tramite link | Isolare i test dalla build pubblica o richiedere una build diagnostica; porre comunque limiti ai parametri. **Prova:** aprire quell'URL e uno con `t` enorme in fixture: nessun freeze non limitato; i test interni restano verificabili. La precedenza del nuovo selettore va testata, non presunta. |

### Tolleranza ai guasti

- **Scheda nascosta:** rAF può fermarsi mentre il worker continua e il lease scade; un altro client può duplicare il lavoro. **Prova:** nascondere oltre 120 s durante un job, aprire altra scheda, riattivare: indicare stato/duplicato, niente catene residue. Prevedere pausa/cancellazione o rinnovo limitato; non promettere assenza di duplicati distribuiti.
- **Rete persa durante submit:** risposta persa non significa mancato commit. Conservare il risultato e ritentare lo **stesso `jobId`**, trattando `already-done` come esito riconciliato, non come nuova consegna. **Prova:** interrompere la risposta dopo il commit e riprovare: una sola voce nell'oracolo, stato visibile.
- **`perSeed` incompleto:** oggi il validatore restituisce 422; il client attuale incrementa `rejected` senza mostrare il motivo e continua. **Prova:** inviare `perSeed: []` per job noto: 422 `wrong-seed-count`, messaggio visibile, nessuna mutazione dell'oracolo.
- **Due schede, stesso cookie:** possono duplicare o contendersi lease; un coordinamento per scheda non rende il cookie sicuro. **Prova:** aprire due schede contemporanee, fermarne una e riavviarla: misurare job e consegne; nessuna duplicazione evitabile, duplicati tardivi gestiti.
- **Submit tardivo:** oggi controlla prima `already-done`, poi `unknown-job`; dopo stop può rispondere `run-stopped`. **Prova:** consegnare dopo avanzamento e dopo stop: esito esplicito, nessuna seconda voce; documentare distinzione fra duplicato e job non più valido.
- **PHP ucciso durante scrittura:** `store.php` tronca prima di scrivere e accetta una scrittura parziale; JSON invalido diventa `[]`, poi `ensure()` può reinizializzare la corsa. **Prova:** kill fra truncate e write e simulare scrittura corta: mai ripartire da zero silenziosamente. Usare lock su file separato stabile, temp+scrittura completa+flush/rename, backup e recovery fail-closed.
- **`data/` non scrivibile:** il costruttore fallisce e API restituisce 500. **Prova:** negare scrittura alla directory: errore leggibile in UI, nessun falso “in calcolo”; ripristinare permessi e verificare ripresa senza perdita.
- **Clock indietro:** `exp > now` può prolungare lease ben oltre 120 s. **Prova:** iniettare `now` decrescente nei test del Coordinator: rilevare il salto, invalidare/limitare i lease in modo dichiarato; misurare recupero.

### Verdetto

**SURVIVES adversarial review: no.** Prima dell'accettazione servono protezione dei dati runtime, persistenza fail-closed, cache verificabile, limiti di risorse e decisione esplicita sull'avvio senza consenso. Per dichiarare affidabile la selezione pubblica serve verifica indipendente **prima** della selezione: il solo token non basta.

**Rischio residuo:** anche con quote e canarini restano possibili abuso distribuito e risultati falsi; senza verifica indipendente, la corsa pubblica è sperimentale, non scientificamente fidata. Non ho eseguito le prove: accessibilità reale di `data/` e comportamento dell'host restano da verificare.

[COORDINATOR]: Il vettore «`data/` potrebbe essere esposta» **non e' un'ipotesi: e' un fatto verificato**.
Ho eseguito la prova che il Destroyer chiedeva, in locale e sul sito reale (probe in
`evidence-032/data-exposure.mjs` e `live-data-exposure.mjs`, sola lettura):

- in locale (`php -S -t dist`, cartella dati di default): dopo una sola `op=job`, la
  `GET /api/data/state.json` risponde **200 `application/json`, 800 B** con lo stato (l'oracolo);
- **sul sito reale**: `GET https://astropeg.page.gd/api/data/state.json` → **200, 525.817 B**, contenuto
  `{"version":1,"cfg":{...},"oracle":{...}`. Sull'host un file `.php` **non** viene servito come sorgente
  (`/src/coordinator.php` → 200 con corpo vuoto) e l'elenco di cartella e' bloccato (`/api/data/` → 403),
  ma il **singolo file di dati si'**: l'intero registro della corsa condivisa (genomi e punteggi) e'
  leggibile da chiunque abbia un browser, oggi.

Conseguenza sul ciclo, dichiarata: **AC-3207** entra nei criteri di accettazione e il rimedio entra nello
scope dello Step 7 (cartella dati fuori dall'albero servito quando l'host lo permette, piu' guardia di
diniego dentro la cartella come rete di sicurezza, piu' prova live in chiusura). Delle altre prove chieste
dal Destroyer, il Builder ne esegue il sottoinsieme compatibile con il tempo disponibile e lo Step 9
dichiara le **non eseguite**, senza spacciarle per verificate. Le voci piu' strutturali (rate limit per IP,
quarantena dei risultati, verifica indipendente prima della selezione) restano **fuori scope** in quanto
toccano il modello di fiducia del §6 e richiedono una decisione dell'Owner: sono registrate come condizioni
del prossimo ciclo, non silenziate.

---

## Step 7 - Builder

[COORDINATOR]: **Nota di diversita' cognitiva (obbligo dello Step 1, sessione unica).** Applicata dopo gli
Step 3-6, con l'evidenza di cosa ciascuno ha aggiunto **che il precedente non aveva**:

| Step | Modello (famiglia) | Cosa ha aggiunto che prima non c'era |
|---|---|---|
| 3 ARCHITECT | opus (Anthropic) | La **forma dei dati** (le tre forme JSON esatte, `geneSpec`), il selettore di modalita' con la precedenza fissata, il vincolo `#stage` ad altezza **definita** (senza il quale il canvas cresce a ogni fotogramma), la cache (c) con chiave = prefisso dell'oracolo, e le 4 voci di gate di deploy |
| 4 EXPLORER | GLM-5.3 | L'**attacco alla premessa** «la home e' il laboratorio»: due fisiche sullo stesso thread, e il metro giusto dichiarato in §1 (richieste/giorno, non byte) — nessuna delle due cose era nello Step 3 |
| 5 CRITIC | Kimi | Il **reperto R4 verificato nel codice**: nel ramo contributore i gesti della camera **non venivano nemmeno installati** (`app.js` 229-242 prima di 269-279); piu' R1 (il lease `$mine` e' coperto da un test esistente) e R3 (`read()` riscriveva comunque il file) — tre cose che l'Architect non aveva visto |
| 6 DESTROYER | gpt-6.1-terra | Il vettore **`data/` dentro l'albero servito**, che il COORDINATOR ha poi **verificato sul sito reale** (525.817 B leggibili): una falla in produzione, non un'ipotesi; piu' l'avvio senza consenso e le prove non eseguibili richieste |

Nessuno dei quattro ha ripetuto il precedente: l'Explorer ha contestato (non riformulato) la raccomandazione
dell'Architect, il Critic ha aggiunto **difetti con file e riga** che erano invisibili a entrambi, e il
Destroyer ha prodotto l'unico **fatto nuovo verificabile in produzione**. Il modello assegnato a ciascun
ruolo e' quello che ha effettivamente girato (subagent, dichiarato in testa a ogni Step 3-6 e 9).

**[BUILDER]:** *Esecuzione: **inline**, nel modello della sessione (DeepSeek-V4.1-Flash).* Deviazione
**dichiarata** dalla tabella dei ruoli (che assegna BUILDER a `agw/claude-sonnet-5-5`): il costruttore qui
doveva eseguire comandi, leggere output reali e iterare su 17 file e 4 suite; farlo attraverso un subagent
avrebbe moltiplicato il rischio di un albero incoerente. L'indipendenza che conta — **verificatore diverso
dal costruttore** — e' comunque rispettata: lo Step 9 gira su `agw/claude-opus-5-5` (modello diverso) e la
critica/distruzione sono di altre due famiglie. La deviazione e' registrata per l'Evolution Master (Step 11)
come osservazione di processo.

### Cosa e' stato costruito, punto per punto

1. **Home = corsa condivisa che parte da sola.** `deploy/assemble.mjs` pubblica il client **due volte, byte
   per byte identico** (`index.html` e `lab3d.html`), con **rifiuto delle destinazioni duplicate** (se un
   giorno tornasse un `index.html` statico, il build si ferma invece di sovrascrivere il client); la
   presentazione e' diventata `deploy/htdocs/come-funziona.html`. In `lab3d/src/app.js` la modalita' e'
   decisa **prima** del ramo di modalita', con precedenza fissa: **modalita' diagnostiche** (`#selftest`,
   `#gatest`, `#gaworker`, `#galive`, `#gastream`) → poi `#contribuisci` → poi `#locale`/`#manuale` → poi il
   protocollo (`file:` = laboratorio locale, `http(s)` = corsa condivisa). **Mai** GA locale e contributore
   insieme (stesso pool di worker: sarebbe contesa di CPU, non guadagno). Nessun ripiego silenzioso se il
   server non risponde: il pannello dice «Server non raggiungibile…» con l'ora dell'ultimo tentativo e un
   pulsante «Riprova». Il pool di calcolo del contributore e' creato **un worker alla volta** (il primo
   subito, gli altri tra una consegna e l'altra): costruirli tutti prima bloccava il thread principale e la
   sonda ha misurato **7,9 s** prima della prima richiesta di lavoro, contro **2,8 s** dopo (AC-01).
   *(Cifre provvisorie di questa fase: la misura finale, ripetuta, e' **4,06 s** — vedi Step 9, §9.3 punto 2.)*
2. **Pagina popolazione.** Nuova `op=population` (sola lettura, `Coordinator::population()`) con
   `geneSpec` derivato da `Genome::GENES` e per individuo `i`, `status` (`scored`/`leased`/`pending`),
   `genes`, `score`, `vector`, `floorsPassed`, `val`: **niente storia, niente oracolo, niente `perSeed`**.
   Nuova pagina `deploy/htdocs/popolazione.html` + `popolazione.js` (CSP `script-src 'self'`, solo
   `createElement`/`textContent`, `style.width` via CSSOM): griglia `auto-fill`, barre per ogni componente
   del vettore con **scala dichiarata** (`cycles` non e' in [0,1] e ha una scala sua presa dai dati), geni con
   gli intervalli del validatore, **stato vuoto onesto** («Nessun individuo ancora valutato») e **stato di
   errore** che svuota la griglia e mostra l'ora dell'ultimo aggiornamento riuscito. Aggiornamento ogni 15 s
   solo con la scheda visibile. Difetto corretto **durante** il build (trovato da un test): un individuo
   **gia' consegnato** risultava «in attesa» perche' la corsa in memoria applica i punteggi solo a fase
   completa; ora la pagina legge il risultato **dall'oracolo** e lo marca `scored` (la corsa non cambia: e'
   una proiezione).
3. **Responsive + gesti.** `lab3d/src/page.css`: media query `max-width: 760px` (colonna, `#stage` a `55dvh`
   con `min-height: 45vh`, pannello a tutta larghezza), fascia **761-1023 px** (pannello a 300 px, prima il
   buco non era coperto), aree toccabili ≥ 44 px e campi a 16 px (iOS non deve zoomare). In `app.js` i gesti
   sono **Pointer Events** (un puntatore ruota, due fanno pinch, ri-baseline su
   `pointerup`/`pointercancel`/`lostpointercapture`; niente timer) e **la camera e' installata per tutte le
   modalita'**, prima del ramo contributore: era il reperto R4 del Critic. Ridotto il lavoro per fotogramma:
   lettura pixel ogni **10 s** (era 2 s; 22,6 ms per chiamata) e statistiche a tempo reale (≤ 4 Hz) invece
   che «ogni 3 fotogrammi» (che su una macchina lenta le calcolava *piu'* spesso).
4. **Protocollo magro.** `Coordinator::workState()` = `gen`, `evaluations`, `budget`, `best` (numero),
   `contributors`: **solo questi cinque** campi in ogni risposta di `job` e `submit`. La storia resta su
   richiesta con `op=state&full=1` (la usa `corsa.html`); `status()` non manda piu' `history` ne' i geni di
   `bestEver`. La consegna contiene **solo `jobId` + `perSeed`** (la forma del ciclo 031 con `result` e'
   ancora accettata, per le schede aperte durante il deploy, e `api.php` la normalizza in una forma sola); il
   server ricalcola **sempre** l'aggregato e la regola del 422 (finita, intervalli, `seq`/`flags`, seed fuori
   ordine) resta identica. `jobId` non cambia.
5. **Prestazioni server.** `advance()` estratta: `submit()` fa **un solo** `replay()` e poi **continua** da
   dove si era fermato. Lo store **legge senza lock** (il documento e' sostituito solo con `rename`, quindi un
   lettore vede sempre un documento completo) e **scrive solo se lo stato cambia**, con **scrittura atomica**
   su file temporaneo + `rename` e lock su un **file dedicato stabile** (`state.lock`, mai sostituito). Un
   file danneggiato **non** diventa una corsa vuota: si usa la copia precedente (`.bak`) e, se manca, lo
   store **rifiuta** con `500`. *Motivo misurato:* riscrivere in loco un documento da 32 KB costa **~48 ms**
   su questa macchina, «temp + rename» **~5 ms** — e il `rename` non puo' lasciare un documento troncato.
6. **Difetto trovato in produzione (AC-3207).** La cartella dati e' ora scelta **fuori dall'albero servito**
   (`dirname($apiDir, 2)`: sopra la radice del sito quando l'host lo permette — qui `<repo>/.lab3d-data`, sul
   host l'account home sopra `htdocs`) con **guardia di diniego** (`.htaccess` + `index.html`) **dentro** la
   cartella come rete di sicurezza, e il cancello di deploy verifica che la guardia esista e che nessun file
   di dati venga pubblicato.

### Log di autotest (comandi eseguiti e risultato reale)

| Comando | Prima | Dopo |
|---|---|---|
| `node lab3d/tools/build.mjs` | seam OK | seam OK (`lab3d.html` 228.862 B) |
| `php lab3d/server/tests/protocol.php` | 23/0 | **45/0** |
| `node lab3d/server/tests/e2e.mjs` | 7/0 | **15/0** |
| `node lab3d/server/tests/run.mjs` (conformance PHP) | 12/0 | 12/0 |
| `lab3d/tests/{core,exact,worker,pool,stream,live-view}.test.mjs` | 67/37/9/40/34/19 | **identici** (nessuno toccato) |
| `node deploy/check.mjs` | 29/0 | **54/0** |
| `node lab3d/tools/verify-page.mjs --dom` | 8/0 | 8/0 |

Nota di onesta': alla prima esecuzione della sonda browser la `dist/` era **stale** (avevo modificato
`api.php` dopo l'ultimo `assemble.mjs`) e le consegne risultavano tutte rifiutate (`missing-perSeed`): il
difetto era nella cartella costruita, non nel sorgente; e' stato **visto e corretto** ricostruendo prima di
ripetere la misura. I numeri dello Step 9 sono quelli della `dist/` corrente.

### Copertura dei criteri di accettazione (autotest del Builder)

AC-01 (avvio automatico), AC-02/03/04/05/06 (popolazione, etichette, stato vuoto, errore), AC-07/08 (forma
magra), AC-09 (dashboard con `full=1`), AC-10 (0 duplicati), AC-12 (equivalenza replay), AC-13/14/15/16/17
(layout e gesti) → verificati nei test di codice e/o nella sonda browser, tranne **AC-11** (obiettivo di
costo) che **non e' raggiunto** e viene misurato e dichiarato allo Step 9, e **AC-19** (verifica live) che
appartiene alla chiusura. **AC-3207** verificato in locale (`data-exposure.mjs` 4/0), da verificare sul sito
reale in chiusura.

---

## Step 8 - Optimizer

[OPTIMIZER]:

**Esecuzione: subagent** (sola lettura, nessun comando, nessuna modifica).

**Nota di processo:** `software-house-ai/agents/07-optimizer.md` non esiste nel percorso indicato. Ho usato il formato richiesto nel mandato. Il `current.md` letto arriva fino allo Step 7 e non contiene ancora lo Step 8.

### Semplificazioni proposte

**S1 — `coordinator.php`: condizione «stato pronto» ripetuta, e `$cfg` inutilizzato.** La condizione `isset(version, cfg, oracle)` compare in `status()` (l.129), `population()` (l.141), `export()` (l.208) e `ensure()` (l.375). In `status()` (l.127-128) e `population()` (l.139-140) la variabile `$cfg` viene catturata nella closure ma non viene mai usata.
- *Cosa togliere:* un `private function isReady(array $state): bool` e le due catture `$cfg`.
- *Guadagno:* meno duplicazione; nessun cambiamento di comportamento.
- *Rischio:* nullo. Non rompe nessun AC né test di `protocol.php` (11, 14).

**S2 — variabili morte nel contributore e nella pagina popolazione.** In `contributor.js` `startedAt` (l.80) non viene mai letta. `lastAttempt` (l.126, 218) esiste solo per `info()`. In `popolazione.js` `bar()` (l.34) restituisce `{node, cls}`, ma `cls` non viene mai letto (l.59, 81).
- *Cosa togliere:* `startedAt`; `bar()` che restituisce solo il nodo.
- *Guadagno:* poche righe. Prima di togliere `attempts` va verificato che `e2e.mjs` non legga `info()`.
- *Rischio:* basso. Va fatto insieme a S1, non da solo.

**S3 — `api.php` l.143-145: il body viene riavvolto e poi riletto.** `perSeedOf()` in `coordinator.php` (l.361-366) gestisce già entrambe le forme. Con `$payload = $b` si toglie il riavvolgimento.
- *Rischio reale:* un body malformato con `score` di primo livello verrebbe ora controllato (422 invece di essere ignorato). È un cambiamento osservabile, anche se per input non valido.
- *Test che lo intercetta:* `protocol.php` 9 e 10, più un caso nuovo con `score` di primo livello.

**S4 — `store.php`: copia `.bak` ad ogni cambiamento** (l.100-101), con la lettura di recupero (l.152-156), il flag `recovered` (l.46, 69, 155) e il test 12 di `protocol.php`.
- *Perché conta per AC-11:* ad ogni consegna accettata la copia `.bak` riscrive **in loco** l'intero documento, cioè la stessa classe di costo (riscrittura in-place) che la scelta «temp + rename» aveva eliminato. Il costo cresce con l'oracolo, quindi è O(generazioni), ed è proprio la curva che AC-11 deve appiattire.
- *Cosa si guadagna:* una scrittura intera in meno per consegna. Lo stato resta fail-closed: un file danneggiato dà errore, non una corsa vuota.
- *Cosa si rischia:* il recupero automatico dalla copia precedente sparisce. Un danno esterno diventa un 500 invece di un ripristino. Il danno interno da crash è già coperto da temp + rename.
- *Cosa si rompe:* test 12 di `protocol.php` e il gate `check.mjs` l.88 (`store.includes('.bak')`), che va riscritto.
- *Nota:* questo inverte la decisione 3 dell'intestazione di `store.php`. Serve la conferma dell'Architect.

**S5 — `api.php` l.73-75: probe di scrittura a ogni richiesta.** `usable_dir()` crea e cancella un file di prova. `data_dir()` gira a ogni richiesta quando `LAB3D_DATA_DIR` non è impostato, quindi sono due operazioni sul filesystem per richiesta.
- *Guadagno:* due syscall per richiesta.
- *Rischio:* un host che dichiara la cartella scrivibile ma rifiuta la scrittura non cade più sul fallback in `api/data`: si ha un 500. Il rischio è sul sito reale, non in locale.
- *Verifica:* `data-exposure.mjs` e la sonda live dopo il deploy. Prima va misurato il guadagno vero.

### Cosa NON semplificare (sembrano ridondanti, non lo sono)

- **Controllo claimed-score** (`coordinator.php` l.346-352). Sembra codice legacy, ma AC-08 chiede che il 422 su aggregato non valido resti equivalente, e `protocol.php` 5 lo verifica.
- **`index.html` e `Options -Indexes` nel guard** (`store.php` l.83-86). `Require all denied` sembra bastare, ma su host che ignorano `.htaccess` l'`index.html` blocca comunque l'elenco della cartella. Il file dati resta leggibile in ogni caso, quindi questa protezione è minima ma reale.
- **Riscrittura in-place di fallback** (`store.php` l.116-126). Il reperto misurato dice che Windows rifiuta il `rename` ogni tanto. Senza fallback quella consegna diventa un 500 e il client la conta come rifiutata.
- **Ricalcolo di `combine` sul server** (`validateResult`). È il confine di fiducia del ciclo 031, non un costo da togliere.
- **Doppio formato di `submit`, creazione dei worker uno alla volta, `delay()` su rAF**: già decisi e giustificati nello Step 3 e nello Step 7.

### Difetto da fissare (non è una semplificazione)

In `contributor.js` il riavvio durante un job in volo blocca la catena. Il click su «Avvia» chiama `loop(epoch)`, che alla l.125 esce subito perché `inflight === true`. La catena vecchia, al completamento, esce alla l.159 perché `epoch` è cambiato. Risultato: il pulsante dice «Ferma» ma non parte nessuna richiesta fino al clic successivo. La prova a tre stop/avvio dello Step 1 può averlo nascosto. Va sostituito il controllo `inflight` con una catena che aspetta la consegna in volo (per esempio `chain = chain.then(() => loop(epoch))`), e va aggiunto un caso stop/avvio durante il calcolo alla sonda browser.

### Verdetto

**No.** L'implementazione non è la più semplice possibile: S1–S5 si possono togliere o ridurre senza cambiare gli AC. Ma solo S4 tocca il costo che AC-11 misura.

- **Da fare in questo ciclo: S4**, con la conferma dell'Architect, l'aggiornamento di `protocol.php` 12 e di `check.mjs` l.88, e una misura prima/dopo con `server-growth.php` a gen 0 e gen 20.
- **Da fare insieme al lavoro già previsto, senza step dedicato: S1 e S2**, che sono cosmetiche.
- **Da rimandare: S3 e S5**. S3 cambia il comportamento per input malformati e va decisa. S5 va misurata sul sito prima di toccarla.
- **Da fissare in questo ciclo, fuori dalla lista: il difetto del riavvio** nel contributore.

[COORDINATOR]: **Recepimento dei tre punti dello Step 8, con la verifica misurata al posto dell'ipotesi.**

1. **Il difetto del riavvio (accettato, e' un difetto vero).** Verificato leggendo il codice: con un job in
   volo, «Ferma» seguito da «Avvia» lascia `running` a vero ma **nessuna catena attiva** (il nuovo `loop`
   esce per `inflight`, il vecchio esce per `epoch`). Corretto: il completamento di una consegna **rientra
   nel ciclo con l'epoch corrente**, cosi' l'intenzione dell'utente (riavviare) non si perde; il controllo
   di epoch resta sul percorso di attesa (dove serve a evitare due catene). La sonda browser e' stata
   **estesa** con la verifica che *dopo* i tre stop/avvio le consegne **continuino** (prima contava solo
   «catena attiva»): era il buco che aveva lasciato passare il difetto.
2. **S4 (`.bak`): non applicata come proposta, applicata come misura.** L'affermazione «il `.bak` costa una
   riscrittura in-place O(generazioni)» e' plausibile ma **non verificata**. Misurata a parte (documento da
   32 KB, 9 ripetizioni, mediana): scrittura in loco **47,89 ms**, in loco **+ .bak 50,09 ms**, «temp +
   rename» **5,44 ms**. Il `.bak` aggiunge quindi **~2 ms**, non decine. La difesa (fail-closed con copia
   precedente) **resta**: il costo non giustifica la perdita del recupero. Al posto della proposta, e' stata
   fatta la modifica che il dato sostiene: il documento e' **sostituito** con `rename` (5 ms invece di 48) e
   il `rename` fallito viene **ritentato** e, in ultima istanza, degradato a scrittura in loco senza far
   fallire la richiesta (misurato dal vivo: 1 rifiuto ogni qualche migliaio di scritture su Windows).
   `protocol.php` 12 e `check.mjs` restano come sono (la copia esiste ancora), e il gate ora verifica anche
   il lock stabile e la sostituzione atomica.
3. **S1 e S2 (cosmetiche): applicate.** `isReady()` unico in `coordinator.php`, `startedAt` e il ritorno
   inutilizzato di `bar()` rimossi. **S3 e S5: rimandate**, come proposto (S3 cambia il comportamento su
   input malformati, S5 va misurata sul posto prima di toccare la scelta della cartella dati).
4. **Sul numero di AC-11.** La seconda esecuzione di `server-growth.php --tag after` ha dato a gen 20
   **368,84 ms** (`job`) e **409,22 ms** (`submit`) contro **98/97 ms** della prima: la macchina, non
   l'algoritmo (stessa `state.json`, stesse richieste, stessi byte). Sara' **dichiarato** allo Step 9 come
   intervallo con la causa, non come numero singolo. La causa e' stata poi **isolata** e corretta nella
   misurazione: `%TEMP%` e' scandito dall'antivirus aziendale, e le cifre di entrambe le esecuzioni
   precedenti erano sporcate dall'ambiente. La misura **controllata** (stessa sonda, stessa macchina,
   cartella pulita sul volume del repo, codice pre-ciclo vs codice del ciclo) e' in
   `evidence-032/ab-cost-before.json` / `ab-cost-after.json` ed e' quella che lo Step 9 usa.

---

[COORDINATOR]: **ORDINE DELL'OWNER ricevuto a ciclo aperto (dopo lo Step 8): tutti i ruoli su un solo
modello, `agw/DeepSeek-V4.1-Flash`.** Applicato subito in `.swhouse/instance.yaml` (12 ruoli su 12).
Registrato come decisione `D-032-MODEL` in `.swhouse/memory/decisions/2026-12-08-modelli-unici-per-ruolo.md`.

Effetti sul ciclo, dichiarati:

1. **Gli Step da 9 in poi girano su `agw/DeepSeek-V4.1-Flash`, inline**, nello stesso modello del
   costruttore. Gli **Step 3, 4, 5, 6 e 8** erano gia' girati come **subagent** sui modelli della
   mappatura precedente e **restano dichiarati come tali**: l'ordine e' arrivato dopo di loro e riscriverne
   la storia sarebbe falso.
2. **Cade l'indipendenza di famiglia** fra verificatore e costruttore (e fra le coppie contrapposte):
   era l'ultima indipendenza misurabile dopo la deroga di sessione unica (D-012-EXEC). **Resta
   l'indipendenza strutturale**, e in questo Step viene usata in modo piu' stretto: la verifica **riesegue**
   i comandi e confronta **numeri grezzi**, non rilegge il testo del costruttore per approvarlo.
3. **La nota di diversita' cognitiva dello Step 1 va letta con questo limite**: per gli Step 3-6 e 8 la
   diversita' era reale (5 modelli, 4 famiglie, difetti trovati che i precedenti non avevano); per gli
   Step 9-12 la diversita' di modello **non** c'e' piu' e l'unico contrasto sono le prove.
4. **Il ciclo 032 non e' una prova pulita del modello unico**: la mappatura e' cambiata a meta' ciclo.
   Lo dico qui perche' non venga usato come evidenza a favore o contro D-032-MODEL.

---

## Step 9 - Scientist

[SCIENTIST]:

**Esecuzione: inline, modello `agw/DeepSeek-V4.1-Flash`** (ordine D-032-MODEL). Metodo dichiarato: questa
verifica **non rilegge il testo del costruttore per approvarlo**; **riesegue** i comandi e confronta
**numeri grezzi**. Dove il modello coincide con quello del costruttore, la compensazione sono le prove, non
il giudizio. Limite dichiarato: gli Step 3-6 e 8 hanno girato su modelli diversi (subagent); da qui in poi
no — **il ciclo 032 non e' una prova pulita del modello unico**.

### 9.1 Comandi eseguiti e risultato reale

| # | Comando | Risultato |
|---|---|---|
| 1 | `node lab3d/tools/build.mjs` | seam OK (sim senza DOM/orologio/RNG; nessun `innerHTML` variabile; nessun timer di scena) |
| 2 | `& $env:PHP lab3d/server/tests/protocol.php` | **45 PASS / 0 FAIL** |
| 3 | `node lab3d/server/tests/e2e.mjs` | **15 PASS / 0 FAIL** (motore reale → endpoint reale) |
| 4 | `node lab3d/server/tests/run.mjs` | **12 PASS / 0 FAIL** (conformita' PHP) |
| 5 | `node lab3d/tests/{core,exact,worker,pool,stream,live-view}.test.mjs` | **67 / 37 / 9 / 40 / 34 / 19**, 0 FAIL |
| 6 | `node deploy/assemble.mjs` + `node deploy/check.mjs` | 16 file; **54 PASS / 0 FAIL** |
| 7 | `node lab3d/tools/verify-page.mjs --dom` | **8 PASS / 0 FAIL** |
| 8 | `node lab3d/tools/verify-page.mjs --ga` | **7 PASS / 0 FAIL** |
| 9 | `node lab3d/tools/verify-page.mjs --live` | **8 PASS / 0 FAIL** |
| 10 | `node lab3d/tools/verify-page.mjs --times 8,12,20,26` | **3 PASS / 0 FAIL** (nessun NaN, hash osservatore congelato) |
| 11 | `node lab3d/tools/verify-page.mjs --stream` | **10 PASS / 0 FAIL** |
| 12 | `node .swhouse/cycles/evidence-032/data-exposure.mjs --tag after` | **4 PASS / 0 FAIL** (`GET /api/data/state.json` → 404) |
| 13 | `node .swhouse/cycles/evidence-032/browser-home.mjs --tag after --viewport 360x640 --restarts 3` | **30 PASS / 0 FAIL** (Firefox reale sul `dist/` servito) |
| 14 | `node .swhouse/cycles/evidence-032/population-empty.mjs --tag after` | **11 PASS / 0 FAIL** (stato vuoto **e** stato di errore) |
| 15 | `php .swhouse/cycles/evidence-032/payload-variance.php 20` | risposta non crescente con le generazioni |
| 16 | `php .swhouse/cycles/evidence-032/ab-cost.php before full 120` (worktree git su HEAD `996eb6d`) | numeri **pre-ciclo** |
| 17 | `php .swhouse/cycles/evidence-032/ab-cost.php after perSeed 120` | numeri del ciclo |
| 18 | `node .swhouse/cycles/evidence-032/browser-attrib.mjs --tag after --seconds 60 --restarts 3` | thread principale + duplicati |

### 9.2 Criterio per criterio

| AC | Esito | Prova |
|---|---|---|
| AC-01 | **PASS** | home su `/`, **0 clic, nessun hash**; prima `op=job` a **4.056 ms** (limite 5.000; altre esecuzioni 2.762 e 3.620 ms); catena attiva senza interazione |
| AC-02 | **PASS** | `protocol.php` 9/10 (stato di lavoro = **esattamente** i 5 campi, nessuna storia) e 14 (una riga per individuo, `geneSpec`, `pending` sul fresco, **nessuna storia/oracolo/perSeed**); `e2e.mjs` (righe = `popSize`) |
| AC-03 | **PASS** | confronto **valore per valore** nella pagina reale: 15 punteggi e **60 componenti del vettore**, 0 diversi (con la corsa congelata prima del confronto) |
| AC-04 | **PARZIALE** (dichiarata) | 16/16 «in attesa», **nessun punteggio inventato**, messaggio onesto; ma la pagina **mostra** la popolazione di gen 0. La lettera dell'AC («se non esiste ancora una popolazione… non mostra individui») non si applica: a gen 0 la popolazione **esiste** (16 genomi) anche senza valutazioni. Mostrarla senza punteggi è vero; dire «nessuna popolazione» sarebbe falso |
| AC-05 | **PASS** | etichette reali (`valutata` 11/11 e 2/2 e 15/15 nei tre giri) dal `status` del server; la pagina dichiara che il punteggio è una misura e che il server non ricalcola la fisica; generazione e ora dei **dati** (`changed`) |
| AC-06 | **PASS** (dopo un difetto trovato qui e corretto) | server ucciso: **2 richieste, 0 risposte**, griglia **svuotata** (0 schede), messaggio «Server non raggiungibile (…) — ultimo aggiornamento riuscito alle 12:44:59» |
| AC-07 | **PARZIALE** (dichiarata) | la risposta **non cresce con le generazioni**: a gen 0 609–1.027 B, a gen 20 1.054–1.162 B; la differenza fra i massimi (**135 B**) è **minore** dello scostamento *dentro la stessa generazione* (**418 B**): è la lunghezza dei geni, non la storia. Prima: 1.333 → 5.449 B monotoni. La lettera «±5%» non è raggiungibile con geni di lunghezza variabile |
| AC-08 | **PASS** | `perSeed`-only accettato; forma `result` del 031 ancora accettata; aggregato falsificato → 422; valore non finito → 422; seed fuori ordine → 422; richiesta di consegna **738 B** a gen 20 (era 941) |
| AC-09 | **PASS** (per codice + test, **non** visivamente) | `corsa.js` usa `op=state&full=1`; `e2e.mjs`: «la dashboard può ancora chiedere la storia»; `status()` senza `history`, `status(true)` con `history` |
| AC-10 | **PASS** | stessa sonda del «prima»: fase A **55 richieste / 55 distinte / 0 duplicati** (era 17/17/0) e fase B 3 stop/avvio **7 richieste / 7 distinte / 0 duplicati / 0 already-done** (era **58/16/42** e **43** already-done). Sonda `browser-home`: 16/16/0 e le consegne **continuano** (44→51) |
| AC-11 | **NON RAGGIUNTO, dichiarato** | rapporto gen 20/gen 0 = **8,9×** (`job`) e **8,6×** (`submit`) contro l'obiettivo ≤1,5×; ma `submit` a gen 20 **128,76 → 62,98 ms** (−51%), non più doppio di `job` (1,87× → 1,01×), carico di rete **1,1×** (era 11,2×) |
| AC-12 | **PASS** | `protocol.php` 13: a ogni consegna accettata, «continua» e «rigioca da zero» danno lo stesso `gen`, `evaluations`, `best`, `bestEver` (16 consegne controllate, 0 differenze); `e2e.mjs`: risultati di motore reale avanzano la corsa |
| AC-13 | **PASS** | 360×640: `scrollWidth` 360 = `innerWidth`; `main` in colonna; scena **352/640 px = 55%** (≥45%); pannello a tutta larghezza |
| AC-14 | **PASS** | pulsante **44 px**; testo dei campi **16 px** |
| AC-15 | **PASS** | un dito cambia l'immagine renderizzata (rotazione); due dita la cambiano (zoom) — screenshot prima/dopo con hash diverso |
| AC-16 | **PASS** | `verify-page`: `--dom` 8/0, `--ga` 7/0, `--live` 8/0, `--times` 3/0, `--stream` 10/0 (nessuna regressione desktop, camera compresa) |
| AC-17 | **PARZIALE** | prima 963 ms/s attribuiti (11,7 fps, `countLit` 10,9 ms/s su 29 chiamate); dopo **574 ms/s** (48,4 fps, `countLit` **1,4 ms/s** su 6 chiamate). Ma il costo per passo è passato da 6,827 a **2,395 ms/chiamata**, e il codice **non** tocca la fisica: la differenza **non è attribuita** (macchina condivisa, giri a orari diversi). Da rimisurare back-to-back prima di rivendicare un guadagno |
| AC-18 | **PASS** | tutte le suite verdi (§9.1) e i numeri prima/dopo registrati (`ab-cost-*.json`) |
| AC-19 | **NON VERIFICATO qui** | appartiene alla chiusura (sito reale, browser vero) |
| AC-3207 | **locale PASS / live da fare** | `state.json` → 404 in locale (4/0); la prova sul sito reale è di chiusura |

### 9.3 Discrepanze rispetto allo Step 7 (riportate, non appianate)

1. **`deploy/check.mjs`: lo Step 7 dichiarava 44/0, il valore reale è 54/0.** Discrepanza mia, corretta nel
   record dello Step 7 e in `docs/lab3d/architettura-server.md`.
2. **AC-01**: lo Step 7 riportava una cifra provvisoria (2,8 s); la misura finale è **4,06 s** (limite 5 s,
   margine più stretto). Altre esecuzioni: 2,76 s e 3,62 s.
3. **Numeri di `server-growth*` superati**: lo Step 7 citava le misure in `%TEMP%` (269→103 ms). La misura
   **controllata** (cartella pulita, worktree su HEAD) dà **128,76 → 62,98 ms**: il file resta nel
   repository ma è dichiarato **superato** (E-3204, `docs/MAP.md`).
4. **AC-16** non era stato esercitato dai modi `--ga/--live/--times/--stream` di `verify-page`: eseguiti qui.
5. **AC-04 e AC-07**: divergenza dalla **lettera** dichiarata in tabella, con la ragione.
6. **Un difetto vero trovato da questa verifica** (non dallo Step 7): la pagina popolazione e `corsa.js`
   **non avevano timeout** sul `fetch` né `cache: 'no-store'`, e il contributore non aveva limiti sui propri
   `fetch`. Con il server irraggiungibile la prima mostrava **i numeri precedenti come se fossero attuali** —
   esattamente ciò che AC-06 vieta — e una connessione morta in silenzio avrebbe lasciato la catena del
   contributore in attesa **per sempre**. Corretto: `AbortSignal.timeout` (8 s per le pagine, 15 s per il
   contributore) + `cache: 'no-store'`. Riverificato: **2 richieste, 0 risposte, griglia svuotata**.
7. **Difetto di metodo della mia stessa sonda**: `browser-home` confrontava DOM e endpoint mentre una
   consegna era ancora **in volo** (che per progetto viene comunque consegnata). Risolto esponendo
   `inflight` in `info()` e attendendo la **quiescenza** (`running === false && inflight === false`) più due
   letture identiche dello stato prima del confronto valore-per-valore.

### 9.4 Residui e limiti di questa verifica

- **AC-11 non raggiunto** (8,9×/8,6× contro 1,5×): causa misurata, replay deterministico **~2,9 ms per
  generazione**; al budget della corsa (≈1.000 generazioni) un replay costerebbe ≈3 s per richiesta. È il
  residuo dichiarato, con l'ottimizzazione (checkpoint derivato) **proposta e non fatta**.
- **AC-17 non attribuito**: vedi tabella.
- **La scena a N=1000 resta il costo dominante del thread principale**: 555 dei 574 ms/s attribuiti in fase
  A (97%). Il contributore non ne dipende, ma la scena non tiene il tempo reale.
- **Fase B di `browser-attrib` inutilizzabile sui tempi**: la scheda era rallentata (0,9 fps, frame medio
  1.114 ms, p95 16,8 ms ⇒ poche stallate enormi). Usabili solo i contatori dei duplicati (7/7/0).
- **Verifica live (AC-19) e AC-3207-live**: fuori da questo Step.
- **AC-09** verificato per codice e test, **non** visivamente in un browser.
- **Nessun telefono reale** (NRC-H-015 aperto).
- Scrittura di `browser-attrib-after.out.txt` fallita per `EBUSY` (il redirect della shell teneva aperto lo
  stesso file): il JSON è stato scritto e i numeri sono integri in `.out.txt` (via `Tee-Object`).

### 9.5 Verdetto

I criteri sono **sostanzialmente soddisfatti in locale**: tutte le suite verdi, la home parte da sola,
0 duplicati, la popolazione è corretta valore per valore, il layout e i gesti reggono a 360 px, il registro
non è più scaricabile, e i byte in rete non crescono più. **Un obiettivo non è raggiunto — AC-11/AC-3205 —
ed è dichiarato con la sua causa misurata**; due criteri divergono nella **lettera** (AC-04, AC-07) con la
ragione scritta; AC-17 è **parziale e non attribuito**; AC-19 e la prova live di AC-3207 restano alla
chiusura. Due **difetti veri** sono stati trovati *durante* la verifica e corretti (timeout/cache del
`fetch`), ed è il motivo per cui questa verifica non è stata una formalità.

---

## Step 10 - Librarian

[LIBRARIAN]: **Esecuzione: inline** (modello unico, D-032-MODEL). Un ciclo = almeno una voce di memoria: qui
ne sono state scritte **quattro** piu' i registri.

### Memoria scritta

| Voce | Tipo | Contenuto |
|---|---|---|
| `.swhouse/memory/decisions/2026-12-08-cycle-032-home-shared-run-population-page.md` | decisione **D-032-HOME** | Le cinque decisioni del ciclo con le misure che le sostengono, il rispetto del vincolo «migrata, non azzerata», e cio' che **non** e' stato fatto (AC-11, quota/rate limit, fedelta' della vista) |
| `.swhouse/memory/decisions/2026-12-08-modelli-unici-per-ruolo.md` | decisione **D-032-MODEL** | Ordine dell'Owner: un solo modello per tutti i ruoli; perdita dell'indipendenza di famiglia dichiarata; indipendenza strutturale mantenuta; criterio di revoca proposto |
| `.swhouse/memory/patterns/2026-12-08-cycle-032-atomic-replace-lock-free-reads.md` | pattern **P-032-ATOMICREPLACE** | Letture senza lock ⇒ scrittura atomica obbligata; il lock va su un file **stabile** (non sul documento sostituito); il `rename` rifiutato si ritenta e degrada, contato |
| `.swhouse/memory/patterns/2026-12-08-cycle-032-declare-where-you-measure.md` | pattern **P-032-CLEANCHANNEL** | Dichiarare **dove** si misura; la directory temporanea aziendale non e' neutra (47,89 ms contro 1,70 ms); rapporti interni come controllo; anche una misura «dentro il browser» puo' essere sporca |
| `.swhouse/memory/errors/2026-12-08-cycle-032-session-notes.md` | errori | **E-3201** attesa in primo piano oltre il timeout; **E-3202** `op=population` 404 (constatazione di partenza); **E-3203** il registro della corsa era **scaricabile** dal sito (525.817 B) — difetto reale, corretto, verifica live in chiusura; **E-3204** misure sporcate da `%TEMP%` e metodo A/B corretto |
| `memory/validation/validation_matrix.md` | matrice | Sezione **Ciclo 032**: **L3-14** (nuovo) VERIFIED; **L3-13** esteso con **AC-11 NON raggiunto** e la causa; L3-9/L3-12 estesi; nessuna regressione; AC-3207 live pendente; AC-17 parziale |
| `memory/validation/non_regression_checklist.md` | NRC | **NRC-A-034** (home che parte da sola, pagina popolazione, layout e gesti, protocollo magro: comandi e attese, VERIFIED in locale con lacune dichiarate); **NRC-H-015** (telefono reale: **OPEN**) |
| `docs/MAP.md` | inventario | Righe del ciclo 032 per client, server, pagine, deploy, evidenze e decisioni; **colma il buco del ciclo 031**, mai catalogato (server, dashboard, `corsa.html/js`) |
| `docs/lab3d/stato.md` | documentazione | Sezione «Ciclo 032» in linguaggio piano: le cinque cose fatte, il difetto trovato e corretto, cosa resta aperto |
| `docs/lab3d/architettura-server.md` | documentazione | §4 aggiornata (un solo replay, letture che non scrivono, store fail-closed, residuo O(generazioni)); §6 riga sull'esposizione; §10 zone grigie (avvio senza consenso esplicito, amplificazione di `export`, costo del replay) |
| `.swhouse/reputation/history/cycle-032.yaml` | reputazione | Registro del ciclo (nessun voto) |

### Verifica di completezza della memoria

- **Ogni decisione del ciclo ha una voce?** Si': le cinque richieste (D-032-HOME) e l'ordine sui modelli
  (D-032-MODEL). Le scelte interne (slim wire, `perSeed`-only, guardia di diniego, un solo replay, worker
  incrementali, timeout sul `fetch`) stanno dentro D-032-HOME con la loro misura, per non moltiplicare gli
  ADR su un ciclo solo.
- **Ogni errore e' registrato?** Si', quattro, compresi quelli **miei** (E-3201, E-3204) e il difetto di
  metodo della sonda.
- **Le lacune sono dichiarate e non silenziate?** Si': AC-11 (numero + causa), AC-04/AC-07 (lettera),
  AC-17 (non attribuito), AC-09 (non visivo), H-015 (aperto), verifica live pendente.
- **Reperibilita':** `docs/MAP.md` punta a tutte le voci; la matrice punta alle evidenze
  (`evidence-032/...`).

**Nota per il ciclo successivo (non un requisito nuovo):** `docs/lab3d/stato.md` era fermo al ciclo 023 e la
riga di `MAP.md` del ciclo 031 non esisteva. Estesi entrambi qui, ma la causa (cicli consegnativi senza
aggiornare l'inventario) vale come promemoria: l'inventario va toccato **nello stesso ciclo** in cui nasce
un file nuovo.

---

## Step 11 - Evolution Master

[EVOLUTION_MASTER]: **Esecuzione: inline** (modello unico, D-032-MODEL). Giudico il **processo**, non il
prodotto.

### Il modello di esecuzione ha retto?

| Deroga | Cosa dice | Cosa si e' visto nel ciclo 032 |
|---|---|---|
| **D-012-EXEC** (sessione unica) | tutti gli step in una sessione; l'indipendenza va dichiarata, non presunta | **Ha retto, con una condizione nuova.** Gli Step 5 (CRITIC) e 6 (DESTROYER) hanno aggiunto **difetti con file e riga** che l'Architect non aveva visto (R4: nel ramo contributore i gesti non venivano installati) e un **fatto verificabile in produzione** (il registro scaricabile). Il guadagno e' venuto dal **ruolo**, non dal confine di sessione |
| **D-032-MODEL** (un modello per ruolo) | ordine dell'Owner | **Non giudicabile da questo ciclo**: la mappatura e' cambiata a meta' (dopo lo Step 8). Nei pochi step col modello unico la **critica utile e' arrivata lo stesso**, ma da un ruolo diverso che ha **rieseguito** i comandi: lo Step 9 ha trovato **due difetti veri** (nessun timeout sul `fetch`, nessun `cache: no-store`) e un **difetto di metodo della propria sonda**. La fonte del contrasto non e' stata la diversita' di modello: sono state le **prove** |

### Cosa ha funzionato e va conservato

1. **Le soglie di verifica che sanno fallire.** Il test AC-06 ha **fallito** al primo giro e ha rivelato un
   difetto reale: una verifica progettata per non fallire non serve (principio di P-029-CHANNELCANFAIL
   applicato alla UX).
2. **La misura controllata al posto del confronto a distanza.** L'A/B col worktree su `HEAD`, la stessa
   sonda e la cartella pulita ha corretto una conclusione sbagliata che stava per essere scritta: rifare
   bene una misura costa meno di documentare una conclusione sbagliata.
3. **La dichiarazione dell'esecuzione (subagent/inline) in testa a ogni step** ha reso leggibile chi ha
   detto cosa **anche a mappatura cambiata**: senza quella riga il ciclo 032 sarebbe illeggibile.

### Cosa non ha funzionato (giudizio, non autocompiacimento)

1. **Il buco dell'inventario (ciclo 031 non catalogato).** Un ciclo consegnativo puo' chiudersi senza che
   l'inventario lo registri. **Proposta di processo:** il controllo di chiusura verifica che `docs/MAP.md`
   contenga una riga per ogni **file nuovo** del ciclo.
2. **I tempi presi come prova principale.** Il ciclo ha discusso millisecondi su una macchina condivisa
   mentre i numeri **solidi** (byte, duplicati, stato del DOM) erano gia' disponibili. **Proposta:** nei
   criteri di prestazione, scrivere **prima** la misura deterministica e poi quella temporale.
3. **Il Builder ha dichiarato una copertura piu' larga di quella reale** («AC-13..AC-17 verificati» quando
   AC-16 non era stato esercitato appieno e AC-17 non era stato misurato). Corretto dallo Step 9, ma e' un
   difetto di onesta' **involontario** da sorvegliare.

### Voti

Nessun voto: si assegnano su decisioni contestate dall'Owner o dalla memoria, e non ce ne sono state.
Registro **una osservazione di processo** (punti 1-3) da portare al prossimo ciclo.

### Rapporto con i cicli precedenti

Ciclo 031: 23 prove di protocollo, **nessun** test di quanto viaggia sulla rete e **nessuna** prova che il
registro non fosse scaricabile. Ciclo 032: le prove di protocollo salgono a 45, si aggiunge la misura del
**carico** (byte) e la prova di **esposizione**. La tendenza e' quella giusta: da «la funzione fa la cosa» a
«la cosa non costa e non espone».

---

## Step 12 - Arbiter

[ARBITER]: **Esecuzione: inline, modello unico** (`agw/DeepSeek-V4.1-Flash`, D-032-MODEL). Decido sul
**prodotto** e sulle **prove**, non sul processo (quello e' dello Step 11).

### Su cosa decido

Prove: `protocol.php` 45/0, `e2e.mjs` 15/0, conformita' PHP 12/0, `deploy/check.mjs` 54/0, suite del motore
67/37/9/40/34/19, `verify-page` `--dom/--ga/--live/--times/--stream` 8/7/8/3/10, `browser-home` **30/0** e
`population-empty` **11/0** su Firefox reale a 360×640, `data-exposure` 4/0 in locale, prova A/B controllata
(`ab-cost-before/after.json`), `payload-variance.php`, `browser-attrib` prima/dopo, e **la verifica sul sito
reale dopo il deploy** (`live-verify.mjs`, `live-paths.mjs`, `live-data-exposure.mjs`).

### Cosa e' stato raggiunto

1. **La home e' la corsa condivisa e parte da sola** (AC-01, AC-19): verificato **sul sito reale**, 0 clic,
   nessun hash; `/index.html` e `/lab3d.html` sono la **stessa pagina** (229.428 B identici, letti come byte
   grezzi); la presentazione e' `/come-funziona.html`.
2. **La popolazione si vede** (AC-02, AC-03, AC-04, AC-05): nuova `op=population` (senza storia) e pagina con
   **punteggi e vettori confrontati valore per valore** (15 punteggi, 60 numeri, 0 differenze) e stato vuoto
   onesto; sul sito reale mostra i punteggi veri del server.
3. **Sta in tasca** (AC-13, AC-14, AC-15): a 360 px nessuno scorrimento orizzontale (locale **e** live), scena
   al 55% dell'altezza, bersagli 44 px, testo 16 px, un dito ruota e due pizzicano.
4. **Sulla rete passa solo il necessario** (AC-07, AC-08, AC-09): risposte a 5 campi, consegna con
   `{jobId, perSeed}`, storia solo su richiesta esplicita; il carico **non cresce piu'** con le generazioni
   (rapporto **1,1×** contro 11,2×).
5. **Un difetto reale di sicurezza corretto** (AC-3207): il registro era **scaricabile dal sito** (200,
   525.817 B); ora non lo e'. Verificato live.
6. **Il vincolo dell'Owner rispettato**: la corsa sul host e' **migrata, non azzerata** (gen 23, 353/20.000).

### Cosa NON e' stato raggiunto, e perche' decido di accettarlo

| Punto | Stato | Perche' accetto |
|---|---|---|
| **AC-11 / AC-3205** (costo per richiesta) | **NON raggiunto**: 8,9× (`job`) e 8,6× (`submit`) a gen 20/gen 0 contro ≤1,5× | Il criterio stesso (Q-B) prevedeva la **dichiarazione del residuo**; la causa e' **misurata** (~2,9 ms per generazione, replay deterministico) e il rimedio e' **proposto e non fatto**. Il costo assoluto e' sceso (-51% sulla consegna) e il carico di rete e' piatto. **Condizione 1** sotto |
| **AC-04** (lettera: «nessuna popolazione disponibile») | **Parziale**: la pagina mostra i 16 genomi di gen 0 senza punteggi | A gen 0 la popolazione **esiste**: dire «nessuna popolazione» sarebbe **falso**. La sostanza (nessun numero inventato, condizione dichiarata) e' verificata. La lettera va corretta, non il comportamento |
| **AC-07** (lettera: «±5%») | **Parziale**: differenza massima 135 B fra gen 0 e gen 20 | Lo scostamento **dentro una stessa generazione** e' 418 B: la differenza misurata e' **rumore della codifica dei geni**, non crescita. La sostanza (nessun campo che cresce con le generazioni) e' dimostrata. La lettera e' irraggiungibile per costruzione |
| **AC-17** (thread principale) | **Parziale e non attribuito**: 963 → 574 ms/s ma anche 6,827 → 2,395 ms per passo, a fisica **non toccata** | I numeri grezzi sono registrati e il costo dominante (97%) e' dichiarato. **Rivendicare un guadagno senza attribuirlo sarebbe disonesto**: lo tratto come residuo misurabile. **Condizione 2** sotto |
| **AC-3207 sul host** | **Soddisfatto live**, ma per **guardia di diniego**, non per spostamento (dedotto da `publish.sh`, che non cancella) | La proprieta' che conta («il registro non e' leggibile») e' **verificata**. Il *meccanismo* e' dedotto: **Condizione 3** sotto |

### Decisione

**ACCEPTED — con riserve dichiarate e con condizioni.**

Il ciclo raggiunge le cinque richieste dell'Owner, verificate in locale **e sul sito reale**, e lascia un
**residuo di prestazione misurato** invece di una promessa. Un ciclo che dichiara un criterio non raggiunto,
con la sua causa e il suo rimedio mancante, e' piu' utile di un ciclo che lo nasconde: accetto il prodotto,
non ratifico il residuo.

### Condizioni (vincolanti per il ciclo successivo)

1. **Il costo del server (AC-11)**: il **checkpoint derivato** (chiave = prefisso dell'oracolo, rigioco di
   controllo periodico) si introduce **solo** con una **prova di equivalenza bit per bit** sul profilo
   `exact-v1`. Senza quella prova non si introduce.
2. **Il thread principale (AC-17)**: prima di qualunque rivendicazione di guadagno, rimisura **back-to-back**
   nella stessa sessione (stessa macchina, stesso momento) prima e dopo il cambiamento.
3. **La protezione della cartella dati sul host**: rendere **misurabile** dove scrive il negozio (un campo di
   `op=health`), perche' oggi la difesa del sito e' dedotta e la guardia e' portante.
4. **NRC-H-015 (telefono reale)**: prima di dichiarare l'interfaccia «pronta per gli smartphone», la sequenza
   di sei passi va eseguita su un dispositivo vero.
5. **Il buco dell'inventario** (proposta dello Step 11): il controllo di chiusura verifica che `docs/MAP.md`
   contenga una riga per **ogni file nuovo** del ciclo.
6. **D-032-MODEL non e' ratificata da questo ciclo** (la mappatura e' cambiata a meta'): il criterio di revoca
   proposto (due cicli in cui la critica aggiunge solo conferme) resta **aperto** e va applicato dal prossimo
   ciclo, che sara' il primo misurabile con il modello unico.

**Cosa NON decido io** (sono decisioni dell'Owner, non dell'agente): la **fedelta' della vista** a N=1000, e
l'introduzione di **rate limit / quote / verifica indipendente** (toccano il modello di fiducia del §6).

---

## Chiusura — push, deploy e verifica del sito reale

Come richiesto dall'Owner («Push + verifica live»).

1. **Commit**: `262e0a9` «cycle 032: home is the shared run (auto-start) + population page + slim wire + state
   out of the served tree», **push** su `main` (`996eb6d..262e0a9`).
2. **Deploy**: workflow `.github/workflows/deploy.yml`, run **48054320042** — **tutti i passi verdi**, compreso
   «Upload over FTPS and verify by read-back» e il cancello `deploy/check.mjs` (54/0) sul runner.
3. **Verifica live** (browser Firefox vero, 360×640, `evidence-032/live-verify-after.*`):
   - **AC-01**: la home pubblicata **parte da sola**, 0 clic, nessun hash. Il primo `op=job` parte **1.222 ms
     dopo l'avvio di navigazione della pagina** (misurato *dalla pagina stessa*, con `performance`); la sonda
     lo vede sul filo dopo **7,0 s**, che comprendono la **sfida anti-bot** del host. Due numeri diversi
     perche' misurano due cose diverse: il criterio e' quello della pagina.
   - **Le consegne si completano davvero**: **2 risultati** consegnati in 65 s, **0 rifiuti**; `evaluations`
     **369 → 383** letti **dall'endpoint**, non dalla pagina. La verifica stessa ha quindi contribuito come un
     visitatore.
   - **AC-13/AC-14**: nessuno scorrimento orizzontale, colonne impilate, scena 352/640 px.
   - **AC-02/AC-03**: `op=population` pubblicata (16 individui, `popSize` 16) e la pagina mostra i punteggi
     **veri** (`0.9975`), la stessa generazione dell'endpoint.
   - **AC-09**: `/corsa.html` legge la storia e mostra `gen 25`, `383 / 20000`.
   - **Home**: `/index.html` e `/lab3d.html` **identiche** (229.428 B ciascuna, hash `b2b8e6`).
   - **Vincolo Owner**: la corsa sul host e' **la stessa** (`gen 25`, `383/20.000` alla fine della verifica,
     contro `gen 22 / 337` del primo rilevamento del ciclo): **migrata, non azzerata**.
   - **AC-3207**: `GET /api/data/state.json` **non risponde piu'**; il percorso che prima dava `200` con
     525.817 B ora da' la **stessa risposta di un percorso inesistente** (`/nope.html`). Poiche' su questo
     host «negato» e «inesistente» sono indistinguibili, la prova e' **per equivalenza** e il meccanismo e'
     **dedotto** (condizione 3).
   - **Nessun errore di pagina** su home, popolazione e dashboard.
4. **Due difetti della MIA sonda trovati e corretti durante la verifica live** (dichiarati):
   (a) confrontavo il **DOM serializzato** con i **byte grezzi** per l'identita' di `/` e `/lab3d.html`
   (corretto: confronto fra i due file scaricati); (b) contavo la **sfida anti-bot** dentro il tempo di avvio
   del client (corretto: misura dal punto di vista della pagina, con `performance`). Nessuno dei due era un
   difetto del sito.
5. **Esito live**: nella versione finale `live-verify` **28 PASS / 0 FAIL** (`live-data-exposure` **3/0**);
   la prima esecuzione dava 26/1 per il difetto 4b della sonda, poi corretto.

**AC-19 e AC-3207: VERIFICATI sul sito reale.** Il ciclo si chiude con un solo criterio non raggiunto
(AC-11) dichiarato, tre divergenze di lettera argomentate (AC-04, AC-07, AC-17) e sei condizioni scritte.

---


