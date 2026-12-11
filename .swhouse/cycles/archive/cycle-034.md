---
cycle: 034
status: closed
opened: 2026-12-11
closed: 2026-12-11
decision: accepted-with-conditions
track: "F - Full (1..12), sessione unica (D-012-EXEC). Step 3,4,5,6,8,9,11,12 come subagent sui modelli della NUOVA mappatura (ordine Owner 2026-12-11); Step 1,2,7,10 inline."
rules_touched: [R-001, R-002, R-003, R-004, R-005, R-006, R-008, R-009, R-010, R-011]
problem: >
  Ordine dell'Owner (2026-12-11), due richieste. (1) Il web hosting sospende il sito quando le richieste
  delle API diventano troppo frequenti: valutare una soluzione che riduca MOLTISSIMO la frequenza delle
  interazioni client-server mantenendo la coerenza sulle sessioni. (2) Rimappare i modelli sui ruoli per
  bilanciare qualita' del ragionamento dove serve ed efficienza di costo dove si puo'.
---

# Ciclo 034 - Meno richieste, stessa corsa; e una mappatura dei modelli per ruolo

## Step 1 - Coordinator

[COORDINATOR]: (run: **inline**, dichiarato.)

**Track F - Full.** Motivo: cambia il *protocollo* client-server (contratto fra tre componenti: `contributor.js`,
`api.php`/`coordinator.php`, pagine di stato), tocca il modello di fiducia (Â§6 di `docs/lab3d/architettura-server.md`)
e ordina una modifica di governance (mappatura modelli = supersessione di D-032-MODEL).
**Perimetro del ciclo: VALUTAZIONE e DECISIONE, non implementazione del prodotto** (l'Owner chiede di "valutare una
soluzione"). Motivo operativo dichiarato: su questa macchina **`php` non esiste** (`where.exe php` e ricerca in
`C:\Program Files`, `C:\tools`, `C:\xampp`, `C:\laragon`, `%LOCALAPPDATA%`, `%USERPROFILE%`: nessun risultato), quindi
`lab3d/server/tests/protocol.php` non si puo' eseguire qui e nessuna modifica PHP sarebbe verificabile (Self-Test del
Builder = SKIPPED). Il Builder produce: simulatore del protocollo con controlli che DEVONO fallire (R-002),
specifica a filo, piano di implementazione, e la nuova `instance.yaml`.

### Problema, con le prove

1. **Il vincolo del host.** InfinityFree: limite di **50.000 "hit"/giorno per account** (non per sito); un hit e' *qualunque*
   richiesta a un file, **ogni richiesta AJAX inclusa**; superato il limite l'account va offline **24 ore** e non c'e'
   modo di anticipare la riattivazione; l'host non conserva i log per capire chi ha generato i hit; l'uso continuo
   alto e' trattato come sovraccarico anche sotto soglia
   [fonti: `forum.infinityfree.com/t/what-does-the-hits-limit-mean/49330`, letto in questa sessione; risposta dello staff
   nel topic `account-suspended-urgent/122072`]. **Limite dichiarato:** non ho il contatore reale dell'account dell'Owner;
   la causa qui sotto e' un **modello calibrato**, non una misura sul host (v. AC-3402 e PENDING_HUMAN).
2. **Il protocollo attuale e' per-job.** Ogni job costa 2 richieste (`GET op=job`, `POST op=submit`)
   (`lab3d/src/ui/contributor.js:133,162`); a coda vuota il client sonda ogni **2,5 s** (`contributor.js:154`); la pagina
   `corsa.html` interroga ogni **5 s** e **senza** controllare la visibilita' (`deploy/htdocs/corsa.js:37`);
   `popolazione.html` ogni 15 s ma sospesa se nascosta (`deploy/htdocs/popolazione.js:13,142`).
3. **Numeri (simulatore, comando: `node .swhouse/cycles/evidence-034/req-sim.mjs --suite`).**
   Calibrazione: il simulatore riproduce **54,4 job/min contro 55,0 misurati** (errore 1,1%) nelle condizioni di
   `.swhouse/cycles/evidence-032/browser-attrib-after.out.txt` (riga baseline). A RTT di produzione 0,2 s
   (mediana 204 ms: `evidence-032/live-probe-before.out.txt:2`), 4 worker, protocollo attuale (v0):

   | Schede aperte | richieste/ora | richieste/giorno | giorni-di-limite consumati |
   |---|---|---|---|
   | 1 (al lavoro) | 4.823 | 115.752 | **2,3x** |
   | 3 | 12.033 | 288.792 | 5,8x |
   | 10 | 24.898 | 597.552 | 12x |
   | solo scheda **in attesa** (poll 2,5 s) | 1.440 | **34.560** | 0,7x per scheda |
   | solo `corsa.html` aperta (poll 5 s) | 720 | **17.280** | 0,35x per scheda |

   Una scheda al lavoro esaurisce il limite in `50.000 / 4.823 = 10,4 h`; tre schede in 4,2 h. Il sospetto e' coerente
   con la sospensione osservata dall'Owner, **ma non e' una misura sul host**.
4. **Seconda leva, la CPU.** Il costo per richiesta cresce con le generazioni: `submit` 40,9 ms (gen 0) -> 409,2 ms
   (gen 20) e `state.json` 16.765 -> 272.953 B (`evidence-032/server-growth-after.out.txt`, righe gen 0 e gen 20). A
   36,3 richieste/generazione (v0, simulatore) sono ~14,8 s di CPU di server per generazione a gen 20; a 2
   richieste/generazione ~0,8 s (`36,3 x 0,409` e `2 x 0,409`: **ordine di grandezza**, sonda con risultati sintetici).
   InfinityFree strozza e poi sospende per CPU (`freewebhostingreport.com/blog/infinityfree-review`, [fonti]).
5. **La corsa intera e' piccola.** `popSize 16`, `topK 2`, budget 20.000 valutazioni (`lab3d/server/src/ga.php:31,42,49`):
   ~1.000 generazioni; a 36,3 req/gen sono ~36.300 richieste (v0), a 2 req/gen ~2.000. **Il consumo che sospende il sito non
   e' il lavoro necessario: e' la frequenza con cui lo si chiede.**

### Perche' ora
La sospensione e' di 24 h, non evitabile a posteriori, e ogni invito a nuovi contributori (C-3101, prossima tappa) moltiplica
le schede aperte: oggi il problema e' un limite, con piu' gente diventa un guasto certo.

### Scope
**IN:** soluzione di protocollo (client + server + dashboard), invarianti di coerenza di sessione e loro verifica, piano di
rilascio compatibile con schede aperte prima del deploy, rimappatura dei modelli. **OUT:** modifica del codice PHP/JS di
prodotto (non verificabile qui: nessun PHP), MySQL, canarini/inviti (C-3101), fedelta' della vista (decisione dell'Owner),
rate-limit per l'apertura al pubblico (modello di fiducia, decisione dell'Owner: v. Â§6/Â§10 dell'architettura).
**Complessita':** Alta.

### Interpretazione di "coerenza sulle sessioni" (dichiarata, non assunta in silenzio)
Nel repository l'unica API a rischio e' `lab3d/server/api/api.php`; una "sessione" e' qui il rapporto fra una scheda
(cookie `l3cid`, `api.php:59`) e i job che detiene in lease (`coordinator.php:66`). Quindi "coerenza" = gli invarianti:
**I1** ogni job e' accettato esattamente una volta; **I2** la corsa e' identica per costruzione qualunque sia il
raggruppamento/ordine delle consegne (oracolo = unica verita', `coordinator.php:6-13`); **I3** progresso garantito se una
scheda muore (lease scaduto = lavoro rimesso in coda); **I4** una scheda che si ferma/riparte o ricarica non perde ne'
duplica lavoro; **I5** le schede aperte con il codice VECCHIO restano sicure (non martellano e non corrompono). Se l'Owner
intendeva altro (es. sessioni di login del `site/` Node), **fermare il ciclo allo Step 2**.

### Context check
- **Memoria consultata:** `.swhouse/rules.md` (R-001..R-011, tabella deroghe), D-032-MODEL
  (`memory/decisions/2026-12-08-modelli-unici-per-ruolo.md`), D-012-EXEC
  (`memory/decisions/2026-11-30-single-session-cycle-derogation.md`), `docs/lab3d/architettura-server.md` Â§4,Â§6,Â§10,
  `cycles/archive/cycle-032.md` (Step 12: 6 condizioni; Step 7: tabella "cosa ha aggiunto ciascuno"),
  `cycles/archive/cycle-033.md` (Step 12: C-3301..C-3305), `cycles/evidence-032/model-probe.md`, `evidence-032/browser-attrib-*`,
  `evidence-032/server-growth-after.*`, `evidence-032/live-probe-before.out.txt`.
- **Obblighi in ingresso dal ciclo 033:** C-3301 (questo frontmatter porta `rules_touched`: fatto); C-3302 (verifica
  D-012-EXEC al ciclo 034: la eseguono Step 11/12, **prima di due** osservazioni); C-3303 (osservazione D-032-MODEL:
  **resa impossibile dall'ordine dell'Owner**, che ripristina la diversita' di modello: la deroga cessa per supersessione,
  non per verifica, e il ciclo lo registra in R-004/R-008); C-3304 (le 6 condizioni del ciclo 032 restano in vigore:
  la n.1 *non* si tocca, nessun checkpoint viene introdotto; la n.3 non e' toccata; vedi Step 3 per l'effetto di una
  riduzione delle richieste sul costo O(generazioni)).
- **Validation matrix:** nessun target nuovo; questo ciclo non rilascia nulla.
- **NRC H-item check:** nessun H-item innescato. Evidenza: i file modificati sono solo in `.swhouse/` e una riga in
  `docs/MAP.md`; nessun modulo della lista NRC (`src/`, `site/`, `lab3d/`, `tools/`, deploy) e' toccato.
  (L'**implementazione** futura toccherebbe `lab3d/server/`, `lab3d/src/ui/contributor.js`, `deploy/htdocs/*.js`: li' gli
  H-item scatteranno.)
- **Nota di diversita' cognitiva:** rimandata dopo gli Step 3-6; sara' risposta con evidenza (D-012-EXEC art. 11.3).
  Gli Step 3,4,5,6 girano su **quattro famiglie diverse** (la prima volta dal ciclo 032): se Critic e Destroyer
  aggiungono solo conferme, e' un dato per Step 11.

## Step 2 - Product Owner

[PRODUCT OWNER]: (run: **inline**, dichiarato; deviazione dalla mappatura: il ruolo ha bisogno del contesto di questa
sessione e i criteri sono verificati poi da Critic e Scientist.) **Confidence: Medium** (il valore e' chiaro, la soglia
del host no: v. AC-3402).

**Chi ha il problema:** l'Owner (il sito va offline 24 h) e chiunque venga invitato a contribuire (C-3101).
**Valore misurabile:** una corsa che completa le ~1.000 generazioni consumando una frazione del limite giornaliero,
anche con piu' schede aperte, senza perdere ne' duplicare lavoro. **Costo di non risolvere:** ogni sospensione ferma
sito, dashboard e corsa per 24 h; con piu' contributori il limite si raggiunge in ore (tabella sopra).

### Criteri di accettazione (ogni numero porta il suo puntatore: R-001)

| ID | Criterio | Pri. | Puntatore / come si verifica |
|---|---|---|---|
| AC-3401 | La soluzione raccomandata porta le richieste di una scheda al lavoro da 4.823/h a **<= 1.000/h** e a 10 schede da 24.898/h a **<= 2.000/h** (>= 5x e >= 12x di riduzione) | Must | `req-sim.mjs --suite`, righe `v0` vs candidata |
| AC-3402 | Con 10 schede aperte per 24 h le sole richieste API restano **<= 20.000/giorno** (40% del limite: il resto e' per pagine, asset, bot, dashboard, che il server PHP non vede) | Must | simulatore + **PENDING_HUMAN**: l'Owner legge il contatore hit del pannello InfinityFree (esiste: "Resource Usage dashboard", topic `122257`) prima/dopo, per tarare la quota API |
| AC-3403 | Ogni invariante I1..I5 ha una prova **capace di fallire** (mutante che la viola, e la prova diventa rossa) | Must | R-002; controlli del simulatore |
| AC-3404 | Le schede aperte col codice VECCHIO non martellano il sito dopo il deploy: meccanismo dichiarato e valutato | Must | Step 3, 6 |
| AC-3405 | Le **dashboard** (`corsa.html`, `popolazione.html`) non consumano piu' di **2.000 hit/giorno per scheda** e non sondano se nascoste | Must | analitico: 86.400/intervallo; oggi 17.280 e 5.760 |
| AC-3406 | Il costo di CPU del server per generazione scende in proporzione alle richieste | Should | `36,3 -> <=3 req/gen` e `server-growth-after.out.txt` |
| AC-3407 | Una **scheda ferma/riavviata** non duplica lavoro (I4) e il **tempo massimo senza progresso** con una scheda morta resta <= 10 min | Must | simulatore, `maxStallSec` |
| AC-3408 | `instance.yaml`: 12 ruoli, ciascuno con modello + motivo + puntatore di evidenza o "assunzione dichiarata"; **coppie contrapposte (ARCHITECT/CRITIC, BUILDER/DESTROYER, BUILDER/SCIENTIST) su famiglie diverse**; i costi sono dichiarati ORDINALI (il catalogo non ha prezzi: `models` restituisce `cost: []`) | Must | `.swhouse/instance.yaml`, `tools.opencode.models` |
| AC-3409 | La supersessione di D-032-MODEL e' registrata in decisione (R-008), tabella di `rules.md` (R-004) e `metrics/summary.yaml` | Must | grep |
| AC-3410 | Nessun codice di prodotto e' modificato; l'implementazione e' un piano con condizioni di accettazione e prova che puo' fallire | Must | `git status` a fine ciclo |

**Contenuto vs resa:** il deliverable e' una decisione di progetto + un piano: accettazione sul CONTENUTO (numeri,
invarianti, vettori d'attacco). Nessun criterio di resa visiva per questo ciclo.

### UX Coherence Check
**Applies: Si', per gli stati nuovi che il protocollo introduce nell'interfaccia del contributore** (attesa/parcheggio,
lotto in corso, schede vecchie invitate ad aggiornarsi). **Q3** (puo' l'utente raggiungere uno stato incoerente?): premendo
*Ferma* con un lotto di N job in lease, i job non consegnati restano "tenuti" fino alla scadenza: la pagina non deve dire
"fermato" mentre il server li considera in lavorazione. **Q5** (input sbagliato -> output silenziosamente sbagliato?):
un messaggio "in attesa di lavoro" non deve nascondere "il server mi ha parcheggiato per 10 minuti" ne' "il sito e'
sospeso". Entrambi diventano criteri dell'implementazione (non di questo ciclo): **AC-3411 (Must, implementazione)**: lo
stato mostrato e' sempre uno fra {calcolo, in consegna, in attesa di lavoro, parcheggiata fino a hh:mm, server non
raggiungibile, aggiornare la pagina}, mai un testo che contraddice cio' che il server sa.

## Step 3 - Architect

[ARCHITECT]: (run: **subagent**, modello agw/claude-opus-5-5#high, contesto fresco.)

**Confidence: Medium.** La struttura e' solida sul modello; due numeri decisionali (AC-3401 a 1 scheda, AC-3402) hanno
margine sottile o oggi **non** sono soddisfatti dal simulatore (v. "Cosa il simulatore NON copre").
**Assunzioni dichiarate:** (a1) il "hit" conta ogni richiesta HTTP, 304 inclusi (Step 1, p.1: fonte forum); (a2) la
corsa e' ~1.000 generazioni: 20 valutazioni/gen = 16 screening x 1 seme + 2 validazioni x 2 semi
(`lab3d/server/src/ga.php:31,47-49`), budget 20.000 (`ga.php:42`); (a3) replay ~2,9 ms/generazione, misurato solo fino
a gen 20 (`docs/lab3d/architettura-server.md:183`), estrapolato **linearmente**; (a4) limiti di processo/tempo di
esecuzione di InfinityFree **non verificati** da qui.

### Scomposizione
1. **Loop client** (`lab3d/src/ui/contributor.js:129-192`): oggi catena job->calcolo->submit, attesa fissa 2,5 s
   (`:154`), attesa via rAF (`:29-35`: una scheda nascosta NON sonda, ma una scheda al lavoro si', perche' la catena
   fetch->worker->fetch non passa da `delay`).
2. **Protocollo a filo**: oggi `op=job` (GET) e `op=submit` (POST) (`api.php:132-149`), 1 job per richiesta.
3. **Lease/budget sul server**: lease per job, TTL 120 s (`coordinator.php:32,62-79`), chiave del lease = cookie
   `l3cid` (`api.php:59-66`), che identifica il **browser, non la scheda** (due schede dello stesso browser oggi si
   vedono "mine" a vicenda, `coordinator.php:64`).
4. **Dashboard**: `corsa.js` 5 s senza gating (`deploy/htdocs/corsa.js:37`), `popolazione.js` 15 s con gating
   (`popolazione.js:13,142`); entrambe fanno un replay completo per richiesta (`coordinator.php:128,138`).
5. **Rilascio/compatibilita'**: schede aperte prima del deploy col loop vecchio.

### Perche' v2/v3 NON scendono a 10 e 30 schede (dal codice e dal modello)
Il lavoro disponibile e' piccolo e a barriera: una fase ha 16 job di screening, poi solo 2 di validazione, e la
validazione esiste solo quando lo screening e' completo (`coordinator.php:287-313`). La quota equa
`ceil(candidati/attivi)` (`req-sim.mjs:60`) con 10 schede da' ~2 job a testa nello screening e niente a 8 schede su 10
nella validazione: le schede in eccesso **sondano**. Il ritmo di sondaggio non dipende dal lavoro ma dal numero di
schede: v2 a 10 schede fa 10.297 sondaggi a vuoto/h su 16.239 richieste/h; a 30 schede 36.094 su 43.683
(`node .swhouse/cycles/evidence-034/req-sim.mjs --suite`, righe v2 tabs=10/30). v3 e' **peggio** di v2 (17.620 e
47.686/h, stesse righe): il suo `retryAfter` = ETA del primo lease + 0,5 s, minimo 2 s (`req-sim.mjs:77`), e poiche'
i job durano secondi coincide con il 2,5 s fisso; ottimizza la latenza, non il budget. In piu', spezzare una fase da 16
job fra piu' schede rallenta la corsa (v2: 491 gen/h a 1 scheda, 397 a 10: stesse righe), perche' ogni barriera di
fase aspetta l'ultimo frammento. **Meccanismo che risolve:** rendere il ritmo aggregato dei sondaggi indipendente da N:
attesa di parcheggio `gap = N_attivi x 86400 / B` => sondaggi aggregati ~`B/24` per ora qualunque N. Il modello lo
conferma: v4 a 10/30 schede = 754/864 sondaggi a vuoto/h, totale 1.738/1.848 richieste/h (`--suite`, righe v4).
Nota: nel modello l'"allungamento del lotto a coprire il gap" di v4 (`req-sim.mjs:67-70`) **non puo'** superare la fase
(i candidati sono solo quelli della fase corrente, `:59`): il guadagno di v4 viene dal parcheggio, non dal lotto.

### Approccio A - Lotto di fase + consegna che porta il lotto successivo (v2/v3)
Una richiesta prende tutti i job liberi della fase (fino a quota), la consegna porta il lotto seguente.
**Pro:** 2 richieste/generazione con 1 scheda (984/h, `--suite` v2 tabs=1, AC-3401 a 1 scheda soddisfatto con margine
1,6%); nessuna nuova dipendenza. **Contro:** non scala con le schede (sopra): 10 schede = 16.239/h, AC-3401 a 10 schede
(<=2.000/h) fallito di 8x. Non valido da solo.

### Approccio B - A + budget globale con parcheggio e secchio di gettoni (v4 esteso = "v5") - **RACCOMANDATO**
Il server (1) affida l'**intera fase** a un solo detentore (niente frammentazione), (2) parcheggia le altre schede con
`retryAfter` proporzionale a N_attivi, (3) applica un **secchio di gettoni globale** a TUTTE le operazioni di lavoro:
quando e' vuoto la consegna viene comunque accettata ma il lotto successivo e' trattenuto con `retryAfter`.
**Pro:** richieste aggregate limitate per costruzione; corsa non rallentata finche' il secchio non si svuota; un solo
punto di politica sul server, i client obbediscono. **Contro:** una scrittura in piu' per richiesta (contatore); il
parcheggio allunga lo stallo dopo una scheda morta (limitato sotto, AC-3407); serve un id di scheda.

### Approccio C - Trasporto diverso (long-poll / SSE / WebSocket)
**WebSocket:** impossibile su hosting PHP condiviso (nessun processo persistente). **SSE/long-poll:** tengono un
processo PHP aperto che deve comunque rileggere `state.json` in ciclo (niente notifiche fra processi, niente cron:
`architettura-server.md:27`); il tempo massimo di esecuzione e i processi concorrenti dell'host chiudono la connessione
e il client si riconnette: **un hit per riconnessione**, cioe' esattamente cio' che un parcheggio con
`retryAfter = durata della connessione` ottiene senza tenere processi occupati. Riduce i hit solo quanto il parcheggio,
aumenta la CPU e il rischio di "uso continuo alto" (Step 1, p.1). Limiti dell'host **non verificati**. Scartato.

### Approccio D - Coordinamento fuori dall'host
(es. worker serverless o macchina dell'Owner). Elimina il tetto di hit, ma rompe "GitHub solo deploy", sposta i dati,
richiede nuovo account/credenziali, rimette in discussione il porting PHP del GA (`architettura-server.md:212-213`) e il
perimetro di fiducia Â§6. Fuori scope; resta il **ripiego** se la misura PENDING_HUMAN (AC-3402) smentisse B.

### Raccomandazione
**B.** E' l'unico approccio che rende il conteggio delle richieste una proprieta' del server e non del numero di
schede, senza toccare la verita' persistita (l'oracolo) ne' il modello di fiducia.

### Specifica a filo (protocollo `v: 3`, un'unica operazione)
`POST api.php?op=work&v=3` sostituisce `op=job`+`op=submit` per i client nuovi. La stessa richiesta consegna,
rilascia e chiede.

```json
{ "v": 3,
  "tab": "9f3c1a7be0d24c55",
  "workers": 4,
  "results": [ { "jobId": "<genoma#fkey>", "perSeed": [ { "seed": 11, "score": 0.41, "cycles": 2.0, "minPhase": 0.3,
                 "cascade": 0.2, "seq": "FTAW", "flags": [], "violations": 0, "passes": true } ] } ],
  "release": [ "<jobId>" ],
  "want": true }
```
```json
{ "ok": true, "v": 3, "serverTime": 1765459200,
  "results": [ { "jobId": "<jobId>", "outcome": "accepted" },
               { "jobId": "<jobId>", "outcome": "already-done" },
               { "jobId": "<jobId>", "outcome": "rejected", "error": "seed-mismatch" } ],
  "batch": { "batchId": "b-1765459200-9f3c", "exp": 1765459320,
             "jobs": [ { "jobId": "<jobId>", "phase": "screen", "genes": {}, "cfg": { "n": 120, "t": 20, "seeds": [11], "minCycle": 1 } } ] },
  "retryAfter": 0,
  "reason": null,
  "stopped": null,
  "state": { "gen": 12, "evaluations": 240, "budget": 20000, "best": 0.53, "contributors": 3 },
  "budget": { "tokens": 1480, "refillPerHour": 833, "active": 3 } }
```
- `reason` in {`null`,`busy`,`idle`,`paced`,`stopped`}; con `batch: null` vale `retryAfter > 0`. Errori di richiesta
  intera restano `{ok:false,error}` (400/401/413, `api.php:48,113,146`); un risultato cattivo **non** invalida gli altri.
- **Id di scheda**: 16 esadecimali in `sessionStorage` (sopravvive al ricaricamento della stessa scheda). Chiave del
  lease = (`l3cid`, `tab`), estendendo il confronto "mine" di `coordinator.php:64`. `batchId` e' **solo diagnostico**:
  l'autorita' resta il `jobId` per job (= chiave dell'oracolo).
- **Dimensione del lotto**: tutti i job pendenti della fase corrente non in lease valido ad altri (al massimo
  `popSize` = 16, `ga.php:31`); la fase non si frammenta. Corpo massimo: <=16 risultati, ben sotto 262.144 B
  (`api.php:48`).
- **TTL del lotto**: `exp = now + max(120, 2*est + 30)`, `est = ceil(jobs / min(max(workers,1),8)) * c_fase`,
  `c_screen = 2 s`, `c_validate = 10 s` (2,5x i costi misurati 0,73/4,0 s, `req-sim.mjs:20`); la stessa forma del
  modello (`req-sim.mjs:72`). Con 16 job e 1 worker: est 32 s -> TTL 120 s.
- **Turno equo**: il detentore riceve il lotto successivo nella risposta alla consegna finche' consegna entro `exp` e per
  al massimo **600 s** di turno; scaduto il turno, se ci sono schede parcheggiate viste negli ultimi 600 s, la sua
  risposta porta `batch: null, reason: "busy"` e la prossima scheda che si sveglia prende la fase. Equita' nel tempo, non
  dentro la fase (non c'e' classifica ne' premio: `architettura-server.md:114`).
- **Parcheggio**: `retryAfter = clamp(N_attivi * 86400 / B_idle, 5, 300) * U(0,9..1,1)`, `N_attivi` = coppie
  (cid,tab) viste negli ultimi 600 s, `B_idle` in `config.php` (proposta 4.000/giorno: ~167 sondaggi/h aggregati).
  Il tetto 300 s tiene lo stallo con detentore morto a <= TTL + parcheggio = 120 + 300 = 420 s < 600 s (AC-3407).
- **Secchio globale**: capacita' `C` = 2.000 gettoni (una corsa intera a ~2 richieste/gen, assunzione a2), ricarica
  `B_day/86400` al secondo con `B_day` = 20.000 (AC-3402). Ogni `op=work` consuma 1 gettone; a secchio vuoto la
  consegna e' **sempre** accettata, il lotto successivo no (`reason: "paced"`, `retryAfter` = tempo per 1 gettone x
  N_attivi, con tetto 300 s). Il contatore vive in un file piccolo separato (`budget.json`, flock), non in `state.json`.
- **Consegna parziale / Ferma**: il client manda i risultati pronti e `release` per i job non calcolati, `want:false`.
  I job rilasciati tornano subito disponibili. Chiusura scheda: `navigator.sendBeacon` con `release` (best effort);
  se non arriva, scade il TTL.
- **Ricaricamento (I4)**: stesso `tab` da `sessionStorage` -> il server riconsegna **lo stesso lotto** (lease "mine")
  con `exp` rinnovato: il calcolo perso si rifa', nessun job e' perso o accettato due volte.
- **Idempotenza (I1)**: per ogni risultato, nell'ordine: gia' nell'oracolo -> `already-done` (`coordinator.php:92-95`);
  non fra i pendenti calcolati **una volta** all'inizio della transazione -> `rejected/unknown-job` (`:96-102`);
  altrimenti validazione invariata (`:103-108`, `:318-359`). Poi **un solo** `advance()` per richiesta
  (`:115-118`). Un lotto non attraversa mai due fasi (i pendenti sono di una sola fase, `:299`).

### Invarianti
- **I1** chiave = `jobId` = genoma#fedelta' e controllo oracolo-prima (`coordinator.php:92,109`); il lotto non aggiunge
  identita' nuove. Prova capace di fallire: mutante `no-idempotency` del simulatore (`--suite`, "fails as it should").
- **I2** la corsa e' funzione solo di (cfg, oracolo) (`coordinator.php:6-13,233-239`); l'oracolo e' un dizionario per
  chiave, l'ordine e il raggruppamento non entrano (`architettura-server.md:64`). Accettare k risultati e poi un solo
  `advance()` equivale a k accettazioni con advance ciascuna perche' `advance` e' deterministico sul solo oracolo; il
  test di equivalenza "continuare = rigiocare" esiste (`architettura-server.md:71`, `protocol.php` Â§13) e va esteso
  a lotti (mutante: advance tra un risultato e l'altro con pendenti ricalcolati = deve restare verde; mutante che
  accetta il secondo risultato per la stessa chiave = deve diventare rosso).
- **I3** scadenza del lease invariata (`coordinator.php:65`), TTL del lotto e tetto di parcheggio come sopra; mutante
  `no-lease-expiry` (`--suite`, maxStall 3600 s).
- **I4** id di scheda + `release` + riconsegna del lotto "mine".
- **I5** cancello di versione (sotto).

### Dashboard
- **Ritmo**: 60 s solo se visibile (gating come `popolazione.js:142`, aggiunto a `corsa.js:37`), 600 s a corsa conclusa,
  backoff esponenziale fino a 600 s sugli errori (anche a sito sospeso). Tetto: 86.400/60 = **1.440 hit/giorno** per
  scheda sempre visibile (AC-3405: <= 2.000), 0 se nascosta.
- **Lettura condizionale nel JSON** (`op=state&since=<changed>`): se `stats.changed` (`coordinator.php:113,388-393`) non
  e' cambiato, risposta `{ok:true,same:true,changed}` **senza replay**. Non riduce i hit (un 304 e' comunque un hit,
  assunzione a1): riduce CPU e byte. Scelgo il token nel JSON e **non** ETag/304 perche' non ho potuto verificare se il
  proxy/anti-bot di InfinityFree li conserva; il token nel corpo funziona comunque. Limite: `changed` non cambia sui
  lease, quindi lo stato "in calcolo" di `popolazione` puo' restare indietro fino alla consegna successiva (con il lotto
  di fase dura secondi).
- **CPU**: oggi ogni lettura fa replay O(gen) (`coordinator.php:128,138`); con il token la lettura costa il solo
  `json_decode` di `state.json` (che cresce ~12,8 KB/gen: 16.765 -> 272.953 B in 20 gen,
  `evidence-032/server-growth-after.out.txt`; ~12,8 MB a gen 1.000 per estrapolazione lineare).

### Compatibilita' con le schede aperte prima del deploy (AC-3404)
Il vecchio loop: `ok:false` -> si ferma e mostra l'errore, nessun nuovo tentativo senza click (`contributor.js:135-140`);
`job:null` senza `stopped` -> riprova ogni 2,5 s (`:145-154`); `stopped` -> si ferma dicendo "corsa conclusa"
(`:146-150`). Quindi il nuovo server risponde a `op=job` **senza** `v` con `426 {ok:false, error:"aggiornare-la-pagina"}`:
**1 hit** e la scheda tace, mostrando "Server non raggiungibile (aggiornare-la-pagina)". Scarto `stopped` perche' farebbe
dire "corsa conclusa" (falso: Q5). `op=submit` vecchio resta **accettato** (`api.php:143-149`): il job in volo non si perde,
poi il `op=job` successivo riceve il cancello. **Residuo non risolvibile dal server:** un `corsa.js` vecchio ha
`setTimeout` incondizionato (`corsa.js:37`) e sonda ogni 5 s qualunque cosa risponda; il server puo' solo renderlo
economico (risposta senza replay), non zittirlo: 17.280 hit/giorno per scheda vecchia finche' resta aperta.

### Condizione 1 del ciclo 032 (costo O(generazioni))
Nessun checkpoint e' proposto. CPU di replay per corsa ~ `R x 2,9 ms x somma(g=0..1000) = R x 2,9 ms x 500.500 =
R x 1.451 s` (a2, a3). v0, R = 36,3 req/gen (`--suite` v0 tabs=1): ~52.700 s (~14,6 h). B, R = 2 (1 scheda) .. 3,5
(10 schede) (`--suite` v4 tabs=1/10): ~2.900 .. 5.080 s. Meno richieste = 10-18x meno replay. **Ma** il costo **per
richiesta** a gen 1.000 resta ~2,9 s (a3): ridurre le richieste non lo tocca; solo la condizione 1 (checkpoint con prova
bit-a-bit) lo fa. Il token delle dashboard e il file `budget.json` **non** sono stato derivato della corsa (non entrano
nel replay ne' nell'oracolo); li segnalo comunque perche' Critic e Arbiter giudichino se ricadono nella condizione 1.

### Cosa il simulatore NON copre (da aggiungere, Builder)
1. v4 parcheggia solo le risposte vuote (`req-sim.mjs:78`); le consegne del detentore non sono ritmate (`:122`). Per
   questo v4 a 10 schede fa **41.712/giorno** (`--suite`) > 20.000 di AC-3402: **AC-3402 oggi non e' soddisfatto da
   nessuna versione modellata**. Serve "v5" = v4 + secchio su tutte le operazioni + turno, con controllo che fallisca.
2. L'estrapolazione `x24` ignora che la corsa finisce: a 491 gen/h (~1.000 gen, a2) dura ~2 h, poi i client ricevono
   `stopped` e tacciono (`contributor.js:146`). AC-3402 va misurato su un orizzonte di 24 h con fine corsa e reset.
3. Sensibilita' a `B_idle` (comando:
   `node --input-type=module -e "process.argv[1]='x';const m=await import('file:///C:/projects/astr/.swhouse/cycles/evidence-034/req-sim.mjs');for(const b of [20000,5000,2000])for(const t of [1,10,30]){const r=m.simulate({version:'v4',tabs:t,hours:1,dailyBudget:b});console.log(b,t,r.reqPerHour,r.idlePolls,r.maxStallSec)}"`):
   a 5.000 -> 10 schede 1.207/h, 30 schede 1.391/h; il pavimento resta 983 consegne/h della scheda al lavoro.

### Rischi che dichiaro
1. **AC-3401 a 1 scheda ha margine 1,6%** (984 vs 1.000/h, `--suite` v2/v4 tabs=1): un dispositivo piu' veloce lo supera;
   solo il secchio lo garantisce.
2. **AC-3402 non soddisfatto nel modello attuale** (sopra, p.1): la raccomandazione dipende da "v5" non ancora simulato.
3. **Schede duplicate**: "Duplica scheda" copia `sessionStorage` -> due schede con lo stesso `tab` ricevono lo stesso
   lotto: calcolo doppio (non accettazione doppia). Mitigazione proposta: BroadcastChannel per rilevare la collisione.
4. **Scrittura per richiesta** (`budget.json` + ultimo-visto per scheda): piu' contesa del lock (`store.php:94`) e piu'
   I/O; da limitare scrivendo l'ultimo-visto solo se piu' vecchio di 60 s.
5. **Costo per richiesta a fine corsa** (~2,9 s a gen 1.000, a3) e `state.json` ~12,8 MB: rischio di limiti di tempo
   e memoria dell'host **indipendente** dal numero di richieste.
6. **Detentore lento** (telefono, 1 worker) tiene la fase per tutto il turno: la corsa rallenta mentre le schede veloci
   sono parcheggiate.
7. **`sendBeacon` non affidabile**: senza di esso i job di una scheda chiusa restano bloccati fino a 120 s.
8. **Corsa.js vecchio non zittibile** (sopra).
9. **Limiti dell'host non verificati** (processi, tempo di esecuzione, conservazione di ETag): a4.
10. **Secchio vuoto a fine giornata** = corsa ferma fino alla ricarica: preferibile a 24 h di sospensione, ma e' un
    comportamento nuovo che l'Owner deve vedere ("parcheggiata fino a hh:mm").

### UX Coherence Check
**Applies:** Si'. **Trigger:** Q3 e Q5 (nuovi stati del contributore; nessun nuovo input: Q1/Q2/Q4 = No, il numero di
worker resta quello esistente). **Findings e risoluzione** (ogni stato deriva da un campo della risposta, mai da un
timer locale):
- *calcolo*: `batch.jobs` in corso; testo con N prove e scadenza `exp`. *in consegna*: richiesta `op=work` in volo.
- *in attesa di lavoro*: `reason` in {`busy`,`idle`} con `retryAfter <= 60`. *parcheggiata fino a hh:mm*:
  `reason: "paced"` o `retryAfter > 60`, ora = `serverTime + retryAfter` convertita in ora locale (Q5: mai "in attesa"
  generico quando il server ha deciso un parcheggio).
- *server non raggiungibile*: errore di rete/timeout o `ok:false` generico, con backoff e ora dell'ultimo tentativo;
  distinto da *aggiornare la pagina* (`426`/`aggiornare-la-pagina`).
- **Q3 (Ferma con lotto in lease)**: "Fermato" si mostra **solo dopo** la risposta al `want:false` con `release`; prima
  il testo e' "Fermo: consegno N prove pronte, rilascio M". Se la richiesta fallisce: "Fermato; M prove torneranno
  disponibili entro hh:mm" (= `exp`), cosi' la pagina non contraddice il server.

## Step 4 - Explorer

[EXPLORER]: (run: **subagent**, modello agw/FW-GLM-5.3#high, contesto fresco.)

**Confidence:** N/A (fase divergente â€” la fattibilita' non si valuta qui). **Assumptions:** nessuna richiesta, ma due
dichiarazioni di non-verificabilita' del host in coda (R-001: i numeri sotto portano comando o puntatore).

### Alternativa 1 â€” Un leader per browser (Web Locks + BroadcastChannel + IndexedDB)
**Tecnica:** Challenge â€” "perche' N schede dello stesso browser devono parlare come N client, quando il cookie le
identifica gia' come UN contributor?" (`api.php:59-66`, confronto "mine" per contributor: `coordinator.php:64`).
**Idea:** `navigator.locks` elegge un leader per origine; solo il leader parla con l'API; consegne e stato viaggiano alle
schede follower via BroadcastChannel; il lotto in corso sta in IndexedDB (cassetta condivisa). Le richieste per browser
diventano UNO stream qualunque N; i sondaggi a vuoto si dividono per schede-per-browser; il "Duplica scheda" del rischio
3 dell'Architetto diventa irrilevante per costruzione (l'elezione e' piu' forte del rilevamento che lui propone).
**Effetti:** I1/I2 intatti (stessa identita', oracolo idempotente per chiave); I3 invariato (lease per browser);
I4 **migliora** (la cassetta sopravvive al ricaricamento: il lotto non si ricalcola, il leader si rielege); I5 neutro
(le schede vecchie non partecipano e continuano a sondare da sole: il leader non puo' zittirle). Â§6: identico.
**Perche' valutarla:** e' client-side puro, non tocca filo ne' server ne' fiducia, e attacca il termine che B non tocca
(il numero di stream per browser).

### Alternativa 2 â€” Il canale di lettura che non costa (cache HTTP + broadcast fra schede)
**Tecnica:** Provocation â€” PO: "la dashboard costa zero". Primo principio diverso: un hit e' una richiesta **che arriva
all'account**; una richiesta che il browser non spedisce (cache fresca `max-age`) o che va a un **altro host** non costa.
**Idea, tre livelli:** (i) nel browser che contribuisce, `corsa.html`/`popolazione.html` leggono lo stato dal
BroadcastChannel del leader (Alternativa 1): **0 hit**; (ii) chi non contribuisce: un `status.json` statico riscritto
dal PHP dentro l'operazione di lavoro, servito con `Cache-Control: max-age=300`: sondaggi ogni 60 s cadono ~80% nella
cache del browser = nessuna richiesta all'origine (ieri ~34% del limite con una sola pagina, Step 1 p.3). Oggi e' tutto
`no-store`: `api.php:34`, `corsa.js:29`, `contributor.js:101,105`. (iii) versione nucleare: dashboard servita da un
altro host (GitHub Pages) â€” la dichiaro e **non** la raccomando: l'Owner l'ha espunta nel ciclo 026
(`architettura-server.md:7-9,30`).
**Effetti:** I1..I5 intatti (solo lettura, mai nel cammino di lavoro). Â§6: il file statico deve essere la proiezione a
5 campi, **mai** l'oracolo (lezione Â§6: `state.json` scaricabile, 525.817 B). Prezzo: staleness dichiarata fino a
`max-age`; il token `changed` resta dentro il file per dire quanto e' vecchio.
**Perche' valutarla:** e' l'unica leva che agisce sui ~17.280 hit/giorno per scheda delle dashboard senza toccare il
protocollo di lavoro.

### Alternativa 3 â€” Isole: l'oracolo come bacheca, non come coda
**Tecnica:** Random Entry + Biomimicria (formicaio: nessuna formica chiede il permesso; il territorio â€” la popolazione
â€” e' leggibile da tutti). Primo principio diverso: sfida "il server assegna il lavoro" e "il job per-genoma e'
l'unita'".
**Idea:** i job di screening della generazione corrente sono **derivabili** dalla pubblica `op=population` (geni +
stato per individuo: `coordinator.php:168-177`, specchio di `pendingJobs` `:287-299`): una scheda puo' calcolare tutti i
pending **senza lease** e consegnarli â€” la consegna e' idempotente per chiave (I1); il lease serve a non sprecare CPU,
non alla correttezza. Spinta oltre: ogni contributoro conduce un GA **locale** su una propria popolazione seminata
dalla pubblica e riversa ogni valutazione nell'oracolo condiviso (dizionario `genome#fidelity`, insensibile all'ordine:
`coordinator.php:10-12`); consegne a raffica ogni K minuti da IndexedDB (limite corpo 262.144 B, `api.php:48`; un
risultato ~200 B: decine per richiesta). Richiede un cambio di protocollo: oggi un genoma non-pendente e' respinto
`unknown-job` (`coordinator.php:96-102`).
**Effetti:** I1 ok; **I2 dipende**: la corsa canonica resta deterministica dato (cfg, oracolo), ma l'esplorazione cambia
traiettoria â€” e' un esperimento diverso (modello a isole), non "la stessa corsa con meno richieste": prezzo concettuale
dichiarato. I3 ok (lavoro sempre disponibile senza lease); I4 ok; I5 ok (le schede vecchie consegnano per-job e restano
accettate). Â§6: validazione per risultato e canarini invariati; ma Â§3 si offusca ("browser = calcolatore, non contiene
selezione": `architettura-server.md:36-37`). Il doppio calcolo e' sprecato per costruzione (giusto oggi: 260
`already-done` in 2 h su v4 con churn, `--suite` riga churn v4).
**Perche' valutarla:** e' l'unica forma in cui il contributore non deve essere "live" e le richieste crollano a
qualcosa-per-ora per browser, non per fase.

### Alternativa 4 â€” Sfida diretta a B: il turno equo e il secchio proteggono cio' che non serve
**Tecnica:** Challenge sulla premessa di B.
**Idea:** B ruota i turni per equita' e mette il secchio su TUTTE le op di lavoro. Ma: (a) non c'e' classifica ne'
premio (`architettura-server.md:114`): l'equita' non ha valore di fiducia, solo di retenzione â€” e il turno di 600 s
esiste solo per quello, causando il rischio 6 (detentore lento che tiene la fase); (b) a 10 schede il pavimento di B e'
il **detentore**: 983 consegne/h su 1.738 totali (`--suite`, v4 tabs=10), e a 1 scheda 984/h con margine 1,6% da
AC-3401: un secchio globale, quando si svuota, tocca per prima proprio la corrente produttiva. Alternativa dentro la
cornice: **niente rotazione** (la fase va a chi chiede primo, le altre restano parcheggiate con `B_idle`) e secchio che
conteggia **solo le operazioni a vuoto**, mai le consegne. Costo dichiarato: monopolizzazione delle statistiche `by[]`
(non pubblicate); mitigazione: cap anti-hammering per (cid,tab). I1..I5 identici a B tranne lo stallo da detentore morto
(invariato: TTL + parcheggio).
**Perche' valutarla:** semplifica B togliendo l'unico meccanismo che B aggiunge senza coprire un invariante.

### Fatti verificati, uno mancato, uno non citato
Confermato in codice: polling incondizionato `corsa.js:37`; gating `popolazione.js:142`; cookie per browser
`api.php:59-66`; no-store ovunque (`api.php:34`, `corsa.js:29`, `contributor.js:101,105`); `unknown-job`
`coordinator.php:96-102`; pending derivabili `coordinator.php:168-177`. **Fatto mancato dall'Architetto (non errore):**
la lettura condizionale "non riduce i hit" e' vera per il 304, ma il caso **nessuna richiesta** (cache fresca `max-age`,
fetch senza `no-store`) non e' trattato da nessuna parte del Step 3: e' una leva distinta con staleness controllato
(Alternativa 2). **Numero non citato:** nel run churn v4 ci sono 260 consegne gia'-fatte in 2 h (`--suite`): con
parcheggi piu' lunghi il doppio calcolo sale â€” CPU sprecata, non corruzione (I1 ok), ma va nel piatto della scelta di
`B_idle`.

### Cosa NON ho potuto verificare (host)
Se il proxy/anti-bot di InfinityFree onora o riscrive `Cache-Control` sui file statici, e **dove** l'hit sia contato
(a monte o a valle del proxy): entrambi PENDING_HUMAN insieme ad AC-3402. Nessun PHP su questa macchina (Step 1).
Supporto a `navigator.locks`/BroadcastChannel sui browser reali dei contributori (qui Chromium/Edge non sono pilotabili,
`architettura-server.md:219`).

### Cosa piegarei in B, e cosa mai
**Piegherei in B a costo minimo: l'elezione del leader per browser (Alternativa 1)** â€” client-side puro, divide i
sondaggi per schede-per-browser e assorbe il rischio 3 con la stessa API (BroadcastChannel) che l'Architetto gia'
propone per il rilevamento. **Mai: la dashboard su GitHub Pages** (Alternativa 2, livello iii) â€” l'Owner l'ha espunta
nel ciclo 026 come correzione esplicita del perimetro (`architettura-server.md:7-9`); riesumarla per risparmiare hit
rovescerebbe una decisione di fiducia per un risparmio di richieste: priorita' sbagliata. L'isola (Alternativa 3) non e'
"mai": e' materia prima onesta, non una raccomandazione.

## Step 5 - Critic

[CRITIC]: (run: **subagent**, modello agw/Kimi-K3.1-Pro#high, contesto fresco.)

**Confidence: Medium.** Ho rieseguito i numeri e letto il codice; senza PHP la fattibilita' server resta da provare. **Assunzione:** valuto la specifica futura, non la confondo con l'endpoint attuale.

### Verifica quantitativa indipendente

`node .swhouse/cycles/evidence-034/req-sim.mjs --suite` riproduce tutti i valori decisionali citati: v0 = 4.823/12.033/24.898 richieste/h, cioe' 115.752/288.792/597.552 al giorno; v2 = 16.239/h e v3 = 17.620/h a dieci schede, 43.683/h e 47.686/h a trenta; v4 = 1.738/h e 1.848/h, con 754 e 864 sondaggi vuoti/h (stesso comando; conversione `req-sim.mjs:142-145`). La causa e' confermata: screening/validazione sono a barriera, con 16 poi 2 job (`coordinator.php:287-313`), mentre `ceil(cand/active)` frammenta (`req-sim.mjs:59-65`). L'allungamento v4 non supera la fase: scorre soltanto `cand` corrente (`req-sim.mjs:59,67-70`). `mine` usa il solo contributor (`coordinator.php:63-66`) e `l3cid`, path `/`, e' condiviso dalle schede del browser (`api.php:59-65`).

CPU: `2,9 ms x 500.500 = 1.451,45 s`; per R=36,3/2/3,5 dÃ  circa 52.688/2.903/5.080 s (`current.md:316-318`; `node -e "console.log(.0029*500500*[36.3,2,3.5])"`). Calibrazione 54,4 contro 55,0 job/min, errore 1,1% (`--suite`; `evidence-032/browser-attrib-after.out.txt`, riga â€œA baselineâ€). Nessun numero decisivo risulta non riprodotto. **Low, NEW:** per esattamente 1.000 transizioni la somma e' 0..999 = 499.500; mitigazione: dichiarare l'indice, differenza non decisionale.

### Audit del canale (R-002)

Il simulatore confronta loop cooperativi, **non certifica B**: mancano v5, secchio, turno, `release`, beacon, riavvio dello stesso `tab`, stop a budget, lock e dashboard nel budget. Ogni scheda ha identita' distinta, diversamente dal cookie reale: il baseline multischeda non riproduce `$mine` e puo' cambiare AC-3401/3402. `active()` usa il TTL (`req-sim.mjs:38,53`), non la finestra di B; `ceil` non e' single-holder; timer e poll ignorano visibilita'/rAF, abort e stop.

Il tempo server e' il difetto strumentale maggiore: `srv` entra nel timestamp, ma la risposta resta a `t+rtt` (`req-sim.mjs:99-106`). Il mio `simulate({version:'v4',tabs:10,hours:1,srv:2.9})` restituisce ancora **1.738/h**: crescita O(gen), timeout e serializzazione dietro `flock(LOCK_EX)` (`store.php:89-133`) non incidono su AC-3401/3402/3407. Le perdite causano retry automatici (`req-sim.mjs:101-105`), mentre il client reale si ferma (`contributor.js:184-190`). I poll non terminano a fine corsa; l'estrapolazione giornaliera non dimostra AC-3402. Le dashboard sono solo stampa analitica (`req-sim.mjs:178`).

Anche i controlli hanno limiti. `simulate({version:'v2',tabs:3,hours:1,loss:0,mutant:'no-idempotency',seed:7})` lascia I1 **ok**; con `loss:.02` diventa **FAIL**: il mutante fallisce solo perche' la perdita duplica la consegna (`req-sim.mjs:82-89,101-105`). Serve duplicato esplicito senza loss. `no-lease-expiry` fallisce davvero: maxStall 3.600 s contro 130 s del controllo (`--suite`), ma e' v2 e l'orizzonte finale forza il fallimento (`req-sim.mjs:135-146,163-171`); non prova TTL+parcheggio di B. Churn crea identita' nuove (`req-sim.mjs:126-129`), quindi non prova I4; I2/I5 non hanno mutanti eseguiti. **Mitigazione:** nessun VERIFIED su AC-3403/3407 prima dei test v5 per lotto intero, stesso-tab restart, release e fasi miste.

### Difetti di B â€” tutti **NEW** rispetto a â€œRischi che dichiaroâ€

| ID | Gravita' | Finding | Mitigazione |
|---|---|---|---|
| N1 | **High** | B assegna `B_day=20.000` al lavoro (`current.md:260-266`), ma AC-3402 include le dashboard; anche 1.440 hit/giorno per scheda (`current.md:291-300`) restano fuori. Il fallimento v4 era dichiarato, questa allocazione contraddittoria no. | Budget API unico con quote lavoro/letture, simulazione congiunta e margine per legacy/asset. |
| N2 | **High** | Il lock resta preso durante replay/scrittura (`store.php:94-118`); `budget.json` aggiunge contendibilita'. Le code nascoste possono â€œridurreâ€ gli hit rallentando oppure aumentare retry: meccanismo nuovo rispetto al rischio CPU dichiarato. | Benchmark PHP tardivo e concorrente sul host, timeout, ordine di lock unico. |
| N3 | **High** | Con 1 worker, est=32 s per 16 screening e 20 s per 2 validazioni: il minimo 120 s domina (`current.md:253-255`). Un dispositivo piu' lento perde l'intera fase mentre calcola: duplicazione collettiva, non solo â€œdetentore lentoâ€. | Rinnovo su progresso, checkpoint parziale prima di exp, durata appresa e lotto ridotto ai lenti. |
| N4 | **High** | `release` non ha autorizzazione: si possono rilasciare job altrui; `tab` falsi gonfiano `N_attivi` e parcheggiano tutti. `sendBeacon` non imposta `Authorization: Bearer` (`api.php:53-56,112-114`). | Solo detentore valido consegna/rilascia; tab opaco server-side, limiti per cid; capability di lotto o `fetch` keepalive autenticato. |
| N5 | **High** | Il 426 ferma correttamente il contributor (`contributor.js:135-140`), ma il vecchio `popolazione.js` continua ogni 15 s (`popolazione.js:124-142`), oltre a `corsa.js` ogni 5 s (`corsa.js:29-37`). Senza `since` non salta replay; oggi il parametro e' ignorato (`api.php:125-129`, `coordinator.php:124-130`). | Version gate anche sulle letture, risposta legacy minima senza replay; residuo hit esplicito. |
| N6 | **High** | `changed` usa secondi (`coordinator.php:113`): due consegne nello stesso secondo danno lo stesso token e `since` puo' rispondere `same` dopo un cambiamento, per sempre all'ultima consegna. Population non ha il condizionale. | Revisione monotona + run-id su state/population; test con due commit nello stesso secondo. |
| N7 | **Medium** | Un solo `advance()` dopo k risultati equivale alle consegne singole solo nella stessa fase (`coordinator.php:91-118,250-313`). Richieste miste e `unknown-job` parziale non hanno semantica completa. | Run/fase nel lotto, rifiuto richieste miste, outcome per job, test parziali/duplicati. |
| N8 | **Medium** | `budget.json` non viola la condizione 1: non e' checkpoint (`archive/cycle-032.md:1214-1216`), ma e' una seconda autorita' operativa; reset del solo stato lascia gettoni/attivi vecchi. | Metadato non scientifico documentato, namespace per run, reset coordinato e crash-test. |
| N9 | **Medium** | Da `cid` a `(cid,tab)`, i lease pre-deploy non sono piu' â€œmineâ€ (`coordinator.php:63-66`): lavoro in volo ricalcolato. | Rispettare i lease vecchi fino a exp; statistiche sempre per cid. |

### UX Coherence â€” Q3/Q5

**Q3:** â€œFermoâ€ dopo release e' coerente; su risposta persa release/consegna devono essere idempotenti. Con Explorer 1 ogni follower mostra lo stato autorevole del leader, non uno locale. **Q5:** un token uguale non puo' presentare dati come aggiornati (N6); cache/population devono mostrare istante dello snapshot e possibile variazione dei lease. Il vecchio 426 dira' â€œServer non raggiungibileâ€ pur essendo raggiunto: residuo inevitabile nel JS caricato, da registrare; nuovo stato separato â€œaggiornare la paginaâ€ (`contributor.js:135-140`).

### Ranking per rischio decrescente e verdetto

1. **Explorer 3 â€” INACCETTABILE qui:** isole cambiano I2 e assenza di lease spreca CPU. Mitigazione: esperimento separato; nessuna mitigazione conserva â€œstessa corsaâ€.
2. **D â€” INACCETTABILE ora:** sposta fiducia/deploy/dati (`architettura-server.md:7-9,27-30`); solo nuovo ciclo Owner come ripiego.
3. **C â€” INACCETTABILE senza sonda:** riconnessioni/processi possono peggiorare CPU e hit; rivalutare solo con limiti host misurati.
4. **A â€” INACCETTABILE solo:** fallisce AC-3401 a dieci schede (`--suite`); resta trasporto dentro B.
5. **B â€” High:** accettabile solo dopo N1-N9 e modello v5; il single-holder privilegia hit rispetto al throughput alla barriera.
6. **Explorer 4:** secchio solo sulle vuote **inaccettabile** come sostituto: riapre AC-3401 ai client veloci. Piegare in B soltanto â€œniente rotazioneâ€, mantenendo il tetto globale.
7. **Explorer 2:** cache utile ma non garantita finche' proxy/hit non sono misurati; proiezione minima, scrittura atomica, staleness esplicita e PENDING_HUMAN. GitHub Pages resta inaccettabile per vincolo Owner.
8. **Explorer 1:** elezione/outbox IndexedDB devono gestire morte leader e risposte perse. **Da piegare in B come progressive enhancement**, con fallback server e test browser, non dipendenza obbligatoria.

**Conclusione:** B resta la direzione meno rischiosa, ma oggi non dimostra AC-3402/3403/3407. Raccomando B senza rotazione (Explorer 4a), leader opzionale (Explorer 1), cache solo dopo sonda (Explorer 2); nessuna approvazione incondizionata prima delle mitigazioni.

## Step 6 - Destroyer

[DESTROYER]: (run: **subagent**, modello agw/gpt-6.1-terra#high, contesto fresco.)

**Modello avversario, prima di tutto.** L'host sospende **l'intero account per 24 h a 50.000 hit/giorno** e conta ogni richiesta a un file, anche rifiuti, errori, asset e dashboard; non conserva log (`.swhouse/cycles/current.md:30-36`; modello richiesto). Sito pubblico, inviti solo teorici, nessun token sul live (`lab3d/server/api/api.php:106-114`, `lab3d/server/api/config.example.php:6-15`); `l3cid` forgeabile (`api.php:59-65`); export, stato completo e popolazione pubblici (`api.php:125-131`; `docs/lab3d/architettura-server.md:103-121,195-204`). **Obiettivo primario:** sospensione per hit; secondari: affamare contributori, falsare attivi, rilasciare lease altrui, avvelenare budget e risultati, consumare CPU e disco. **Confidence: alta sul ragionamento statico; media sui costi estrapolati.** B Ã¨ proposta futura; nessun PHP eseguito. Costi modellati, non misure live; niente MITM o accesso al filesystem.

### Attacchi, ordinati per probabilitÃ  Ã— danno

**D1 â€” CRITICO: sospensione a costo unitario, anche contro B.** Uno script o browser automatizzato esegue `GET /api/api.php?op=health` ogni secondo: **86.400 richieste/giorno**, soglia dopo circa **13,89 h** partendo da zero; la vittima paga altrettanti hit e perde l'account per **24 h** (`node -e "console.log(86400,50000/3600)"`; `current.md:30-36`). Il traffico legittimo abbrevia il tempo. Lo stesso attacco usa statici, dashboard, 401, 404 o 426: ogni rifiuto costa **un hit**. Il secchio limita lavoro cooperativo, **non hit dell'account**, e accetta comunque consegne (`current.md:194-200,260-266`). Nessun disegno server-side *dopo* il conteggio ferma una flood pubblica. **Decisione Owner:** fronting tipo Cloudflare con filtro e origine non aggirabile, verificando il conteggio; oppure cambiare host, accettare il rischio, o valutare endpoint meno noto. OscuritÃ  non Ã¨ difesa robusta; token/header riducono lavoro abusivo, non hit respinti. Verificare bypass e contatore: nessuna protezione senza prova.

**D2 â€” ALTO: Sybil e fame del secchio.** Durante un lease onesto inviare `op=work` con `want:true`, inventando cookie e tab: **14 richieste** portano il gap al tetto nominale con `B_idle=4.000`; mantenerli vivi ogni **540 s** costa circa **2.240 hit/giorno** (`node -e "console.log(Math.ceil(300*4000/86400),14*86400/540)"`; `current.md:247-249,260-266`). Il jitter dopo il clamp porta il ritardo a **270â€“330 s**, oltre il massimo nominale (`node -e "console.log(300*.9,300*1.1)"`). Se il detentore muore, gli onesti attendono. Con invii vuoti che consumano gettoni, un attore a **1 richiesta/s** prosciuga il secchio inizialmente pieno in **2.602 s**, anche con refill (`node -e "console.log(2000/(1-20000/86400))"`; `current.md:263-266`): poi compete per i gettoni e blocca assegnazioni, anche senza rotazione. Dipende dall'ordine di conteggio e concorrenza, non testati. Mitigare: inviti revocabili, limiti su identitÃ  autentiche e memoria, quota riservata e fairness verificata; per-cid Ã¨ aggirabile. Non ripara D1.

**D3 â€” ALTO: rilascio e risultati altrui.** Ottenere job pubblici da `op=job` o `op=population`/export, poi `POST op=work` con `release:[jobId]`: **una richiesta** puÃ² liberare il lotto altrui e causare doppio calcolo, se non verifica il titolare (`current.md:223-230,250-251,267-269`). Cookie e tab autocertificati non sono capability. Oggi `submit` accetta un job pendente **senza controllare il lease** (`lab3d/server/src/coordinator.php:85-110`): un GET e un POST possono consegnare un risultato coerente ma inventato, alterando selezione e oracolo. Il server ricalcola l'aggregato, non la fisica (`coordinator.php:318-358`, `lab3d/server/src/fitness.php:45-75`). Servono inviti veri e capability imprevedibile vincolata a run, job, detentore e scadenza, verificata su release/submit; il token condiviso non prova i risultati. Conferma indipendente e canarini restano necessari (`architettura-server.md:110-120`).

**D4 â€” ALTO: CPU/lock prima che il secchio si svuoti.** Individuare un job pendente; inviare ripetutamente `op=work` con **16 risultati** dal `jobId` noto e struttura plausibile, ma ultimo seed sbagliato. Se il futuro codice valida ogni elemento, ogni richiesta provoca fino a **16 validazioni**, un replay e contesa del lock, non necessariamente **16 replay** (`current.md:250-275`; `coordinator.php:89-108,318-328`; `lab3d/server/src/store.php:89-118`). A generazione **1.000**, **1.000 richieste** costano circa **2.900 s di replay CPU**, estrapolando **2,9 ms/gen**, non benchmark a quella generazione (`node -e "console.log(1000*1000*2.9/1000)"`; `docs/lab3d/architettura-server.md:182-184`). Lock, timeout e code possono fermare i contributori. Il secchio pieno ammette il burst: servono autenticazione, limiti di corpo/elementi e concorrenza, deduplicazione e capacitÃ  separata *prima* del replay, piÃ¹ test reali. L'ordine futuro Ã¨ aperto, non dimostrato.

**D5 â€” ALTO: disco, giÃ  oggi.** Fare GET job e POST submit con `perSeed` formalmente valido e una stringa grande dentro `flags`: si limita il **numero** dei flag, non il tipo o la lunghezza degli elementi; `Fitness::combine` li conserva (`api.php:44-50,132-149`; `coordinator.php:318-343`; `fitness.php:63-73`). **10 coppie** accettate con circa **240.000 byte** ciascuna aggiungono circa **2,4 MB**, oltre backup e temporaneo, se esistono job pendenti distinti (`node -e "console.log(10*240000)"`; limite `api.php:48`). Non occorre simulare. La baseline di ~**12,8 KB/gen** non Ã¨ un limite (`current.md:301-303`). Servono allowlist, limiti per valore, quote disco e fail-closed.

**D6 â€” MEDIO/ALTO: `since` e cache.** Un `GET op=state&since=<token>` scelto dall'attaccante, con confronto stretto, puÃ² ottenere `same` **per sÃ©**; non ho trovato come alterare il `since` altrui o scrivere `status.json` con le sole API (`current.md:295-300,385-397`; `api.php:121-152`). Nessun avvelenamento dimostrato. Se una cache condivisa ignora la query o la proiezione usa input non controllati, `same` o snapshot vecchio possono raggiungere gli onesti: **un hit** per semina, effetto condizionato alla configurazione. Il bug dei secondi uguali Ã¨ giÃ  N6. Usare revisione monotona con run-id, cache key corretta, snapshot da stato validato, rename atomico, timestamp e sonda del proxy; mai usare snapshot per autorizzazioni o lease.

**D7 â€” MEDIO: 426 e scheda aperta da giorni.** Il 426 proposto Ã¨ stateless: un terzo riceve il **proprio** 426, non ferma il fetch altrui. Non ho trovato un'arma remota specifica senza MITM, cache difettosa o stato globale imprevisto (`current.md:305-313`; `lab3d/src/ui/contributor.js:129-154`). Un vecchio contributore riattivato dopo giorni puÃ² finire e inviare il lavoro in volo, poi riceve il cancello; il vecchio submit va legato a run/lease. Il vecchio `corsa.js` continua dopo il deploy: circa **17.280 hit/giorno/scheda**, salvo throttling o sospensione; popolazione visibile circa **5.760** (`deploy/htdocs/corsa.js:25-37`, `deploy/htdocs/popolazione.js:120-145`; `node -e "console.log(86400/5,86400/15)"`). Il server non puÃ² cambiare il timer caricato: avviso, aggiornamento manuale e mitigazione a monte.

### Crash e recupero

**D8 â€” ALTO: commit spezzato.** Se `budget.json` precede `state.json` e il processo muore, gettone/attivo risultano consumati senza lease o consegna; nell'ordine opposto il lavoro puÃ² essere accettato senza addebito. Commit senza risposta richiede riconciliazione idempotente, altrimenti I1/I4; budget vecchio rompe la quota, non automaticamente I2 (`current.md:80-84,263-275`; `store.php:89-133`). Reset parziale puÃ² ostacolare I3. Serve commit atomico unico oppure journal con id di transazione, lock ordinati, replay idempotente e recupero fail-closed; provare i crash-point.

**D9 â€” CRITICO: fallback e disco pieno preesistenti.** Il fallback in-place tronca il file (`store.php:116-125`); se il processo muore con file **vuoto**, `decode` ritorna `[]` senza consultare `.bak` (`store.php:146-155`) e `ensure` puÃ² inizializzare una nuova corsa (`coordinator.php:375-384`): I1/I2/I4 non garantiti. Se il file Ã¨ JSON invalido non vuoto, il backup puÃ² essere una versione precedente e perdere risultati giÃ  confermati; peggio, al successivo `transact` il raw invalido viene copiato su `.bak` prima del nuovo commit (`store.php:95-110`): un altro crash puÃ² distruggere anche l'ultima copia valida. Con disco pieno scritture parziali e backup fallito devono essere gestiti; i controlli correnti verificano `false`, non l'intera lunghezza scritta (`store.php:100-125`). Il test esistente copre una troncatura non vuota, non questi casi (`lab3d/server/tests/protocol.php:184-202`). Distinguere file assente da vuoto, non sovrascrivere backup buono con raw corrotto, verificare lunghezze/durabilitÃ , conservare copie versionate e testare kill/disk-full; fallback a backup vecchio va dichiarato come rollback, non continuitÃ  garantita.

### Verdetto e contributo nuovo

**SURVIVES adversarial review: NO**, se significa proteggere l'account pubblico da un avversario motivato. B puÃ² ancora ridurre il traffico cooperativo, ma richiede hardening e una scelta esplicita dell'Owner sul rischio a monte; non promette sicurezza contro D1. Restano giÃ  esposti, indipendentemente dal batching: hit su qualunque file; letture pubbliche e replay (`api.php:121-131`, `coordinator.php:123-138,233-239`); falsi risultati e lease non autorizzati (`coordinator.php:85-110,318-358`); cookie falsificabile (`api.php:59-65`); crescita di `flags` e difetti di recupero (`fitness.php:69-73`, `store.php:95-125,146-157`).

**NEW rispetto agli Step 3â€“5:** impossibilitÃ  di proteggere il contatore pre-PHP con rifiuti, con costi e decisione Owner (D1); sequenze e costi Sybil/esaurimento e jitter oltre il tetto nominale (D2, approfondisce N4); submit senza proprietÃ  del lease e falso coerente attuali (D3); moltiplicazione CPU con lotto ostile (D4); amplificazione disco tramite flag non limitati (D5); distinzione tra `since` forgiato locale e avvelenamento condizionato della cache (D6); impossibilitÃ  dimostrata del 426 remoto nel modello e scheda sospesa in volo (D7); matrici di commit spezzato e soprattutto file vuoto/backup sovrascritto (D8â€“D9, approfondisce N8). Nessun attacco live o PHP eseguito.

## Step 7 - Builder

[BUILDER]: (run: **inline**, dichiarato; modello della sessione, non quello della nuova mappatura: il Builder ha il contesto di tutti gli Step precedenti.) **Confidence: Medium.** Il ciclo e' di VALUTAZIONE (Step 1): nessun codice di prodotto e' scritto. Prodotti: due simulatori con controlli che falliscono (R-002), risposte a N1-N9/D1-D9, specifica a filo v3 emendata, piano di implementazione con accettazione, tracciato di hardening separato. **`php` non esiste su questa macchina** (Step 1): nulla di PHP e' eseguibile qui.

### Evidenza prodotta (comandi riproducibili)
- `node .swhouse/cycles/evidence-034/req-sim.mjs --suite` (strumento 1; calibrazione 54,4 vs 55,0 job/min).
- `node .swhouse/cycles/evidence-034/req-sim-v5.mjs --suite` (strumento 2: coda server, cookie per browser, leader, ricarica, secchio, hoarder/sybil, dashboard, corse intere). Output rieseguito in questo Step e salvato in `evidence-034/req-sim-v5.out.txt` (calibrazione 53,4 vs 55,0, errore 2,9%).
- `evidence-034/model-probe-2.md` (sezione Risultati) per la mappatura.

### Numeri decisionali (tutti dall'output sopra; **modello calibrato, NON misura sul host**)
| Corsa completa da 1000 gen, richieste totali | v0 (oggi) | v5 | rapporto |
|---|---|---|---|
| 1 browser x 1 scheda | 36.000 | 2.001 | 18x |
| 3x1 | 39.312 | 2.313 | 17x |
| 10x1 | 61.548 | 2.439 (4,9% di 50.000) | 25x (v0: 123%) |
| 3x3 | 99.945 | 2.431 (leader 2.313) | 41x |
| 10x3 | **non finisce** (155.920 a 72 h, I3 FAIL: limite inferiore) | 3.053 (leader 2.439) | >=51x |

AC-3402, 24 h a regime, solo API, 10 browser: v5 10x1 = **20.346** (1,7% oltre 20.000); 10x3 senza leader **23.738** (oltre; `bucketEmpty=1739`); con leader 20.346. **Quindi AC-3402 e' soddisfatto solo con il leader o con taratura (`B_day`/`B_idle`): dichiarato come limite, non come soddisfatto.** Dashboard, 3 browser, 24 h: oggi 42.456 hit con v5 (88.451 con v0); proposte 60 s: 22.296 (v5). Cinque spettatori allo stato attuale: 134.616 (v5) contro 180.611 (v0): **le dashboard sono il secondo problema, non il protocollo di lavoro**.

### Risposte ai finding (ognuna con esito: ACCOLTO / ACCOLTO-con-modifica / DICHIARATO-limite / FUORI-perimetro)
| ID | Esito | Risposta |
|---|---|---|
| N1 budget lavoro vs dashboard | ACCOLTO | `B_day` = quota **unica** `api_budget`: lavoro 15.000 + letture 5.000 + margine; la simulazione congiunta e' la sezione 5 (22.296 con dashboard proposte). Da ritarare con la lettura del contatore reale (PENDING_HUMAN) |
| N2 contesa lock | DICHIARATO-limite | non misurabile senza PHP. Piano: `budget.json` scritto solo ogni K richieste o a cambio di stato (non per richiesta); benchmark concorrente sul host come test di accettazione |
| N3 TTL per dispositivi lenti | **DICHIARATO-INCONCLUSO** | controllo del simulatore: gens none=404 partial=373 heartbeat=373, already-done 16/2/2. Il rinnovo costa -7,7% di generazioni e toglie -88% di doppio lavoro, ma il controllo non separa pulitamente. Non lo presento come superato |
| N4 `release`/`tab` falsi | ACCOLTO | release/consegna ammessi solo al detentore del lease; `tab` opaco lato server; limite per cid. **Non risolve** l'identita' forgiabile (cookie): serve C-3101 |
| N5 vecchie dashboard | ACCOLTO-con-limite | version gate anche sulle letture con risposta minima senza replay; residuo hit (17.280/giorno per `corsa.js` vecchio aperto) dichiarato: non zittibile dal server |
| N6 `changed` in secondi | ACCOLTO | revisione monotona + run-id al posto del timestamp in secondi; test con due commit nello stesso secondo |
| N7 lotti misti | ACCOLTO | lotto = una sola fase/run (`phase` e `runId` nel corpo); lotto misto respinto per intero; esito per job |
| N8 `budget.json` | ACCOLTO | metadato non scientifico, documentato, namespace per run, resettato con la corsa; **non** e' un checkpoint (condizione 1 del ciclo 032 intatta: nessuna cache derivata dalla corsa) |
| N9 chiave lease | ACCOLTO | i lease pre-deploy restano validi fino a `exp`; statistiche sempre per cid |
| D1 flood pubblico | **FUORI-perimetro, decisione Owner** | nessun disegno server-side protegge il contatore pre-PHP. Opzioni da portare all'Owner: fronting (CDN/filtro con origine non aggirabile), cambio host, accettare il rischio. Il ciclo NON lo risolve |
| D2 sybil | DICHIARATO | simulato: 14 sybil con v5 innocui (maxStall 17 s, `req-sim-v5.out.txt` sezione 6); l'attacco di esaurimento del secchio da 1 req/s non e' simulato e resta aperto |
| D3 release/submit altrui | ACCOLTO | lease verificato su release **e** su submit; capacita' di lotto = C-3101 |
| D4 CPU/lock con lotto ostile | ACCOLTO | validazione con tetto per richiesta + conteggio nel secchio prima del replay; **non verificabile senza PHP** |
| D5 `flags` | ACCOLTO (hardening) | verificato nel codice dal Coordinator: `coordinator.php:338-340`, `fitness.php:71`. Allowlist e lunghezza massima |
| D6 `since` | ACCOLTO | nessun avvelenamento dimostrato; cache solo dopo sonda del proxy |
| D7 426 | ACCOLTO | il vecchio submit si accetta, il vecchio `op=job` riceve 426 |
| D8 commit spezzato | ACCOLTO | un solo commit logico: i gettoni stanno dentro `state.json` (stessa transazione) **oppure** il journal con id; da decidere in implementazione, con crash-test |
| D9 file vuoto / `.bak` | ACCOLTO (hardening) | verificato nel codice: `store.php:149` (vuoto -> `[]` senza consultare `.bak`) e `store.php:101` (raw corrotto sovrascrive `.bak`) |

### Specifica a filo v3: emendamenti rispetto allo Step 3
1. `POST api.php?op=work&v=3`, corpo e risposta come Step 3, **piu'**: `runId`, `phase`, `rev` monotona (sostituisce `changed`), e `tab` mai usato come chiave di autorizzazione.
2. **Nessuna rotazione** del detentore (Explorer 4a, accolta dal Critic). L'intera fase a un solo detentore; parcheggio con `retryAfter` deciso dal server.
3. Il **rinnovo del lease NON si estende alla nuova richiesta del detentore** (difetto T1/`coordinator.php:63-66`): il lease si rinnova solo su consegna di risultati o su heartbeat esplicito, con tetto assoluto di durata per lotto.
4. Lettura: `op=state&since=<rev>` risponde `{same:true}` senza replay; `Cache-Control` SOLO dopo sonda host.
5. Dashboard: 60 s solo se visibili; 600 s a corsa conclusa; backoff fino a 600 s sugli errori.
6. Client: leader per browser (Web Locks + BroadcastChannel) come **miglioramento opzionale**, con ripiego senza leader.
7. Compatibilita': `op=job` senza `v` -> 426 `aggiornare-la-pagina`; `op=submit` vecchio resta accettato.

### Piano di implementazione (traccia SEPARATA, 2 cicli successivi, mai in questo)
- **Ciclo H (hardening, prima di tutto, indipendente dal batching)** â€” difetti **sfruttabili oggi** (verificati nel codice dal Coordinator): (1) lease hoarding `coordinator.php:63-66`; (2) file vuoto `store.php:149`; (3) `.bak` sovrascritto `store.php:101`; (4) `flags` senza limiti `coordinator.php:338-340`/`fitness.php:71`; (5) `submit` senza controllo lease `coordinator.php:96-110`; (6) `stats.by` senza limite `coordinator.php:68` (extra reale del probe-2, riportato dalla maggioranza). Accettazione: ogni difetto ha un test in `lab3d/server/tests/protocol.php` che **fallisce** sul codice attuale (mutante = codice vecchio) e passa col fix.
- **Ciclo P (protocollo v3)**: `op=work`, secchio, parcheggio, leader opzionale, dashboard. Accettazione: AC-3401..AC-3411; mutanti per I1..I5 sul codice PHP reale; benchmark concorrente sul host.
- **Prerequisito Owner**: leggere il contatore hit del pannello InfinityFree prima/dopo (PENDING_HUMAN) per tarare `B_day`.

### Mutanti e controlli (R-002) â€” cosa ha fallito davvero
| Invariante | Controllo nel simulatore | Esito dichiarato |
|---|---|---|
| I1 | mutante `no-idempotency`, duplicati espliciti, loss=0 | il mutante FALLISCE, il corretto passa |
| I3 | mutante `no-lease-expiry` sotto churn (v5) | FALLISCE (maxStall 14.206 s), corretto 210 s <= 600 |
| I4 | ricarica con `tab` nuovo vs stesso `tab` | mutante 190 s, stesso `tab` 17 s, I1 ok |
| canale tempo-server | servizio 0,04 s vs 3,0 s | req/h 974 -> 541: lo strumento reagisce |
| I2, I5 | **nessun mutante eseguibile qui** (I2 richiede `protocol.php`, I5 il PHP reale) | **NON verificati** |
| N3 | rinnovo del lease | **INCONCLUSO** |
| H1 | hoarder: cooldown | **CIECO/INATTESO**: v0 0, v5 0, cooldown 2126, cookie a rotazione 2131. Il cooldown ferma un cookie fisso, non cookie a rotazione (serve C-3101). Non e' un controllo superato |
| sensibilita' replay 16,3 ms/gen | v5 | **non finisce** (timeouts 6.523 nel run precedente; ora 8.646, I3 FAIL): se il replay costasse cosi', il collo di bottiglia non e' il numero di richieste ma il costo per richiesta (condizione 1 del ciclo 032) |

### Self-Test Log
- `where.exe php`: nessun risultato -> **PHP: SKIPPED** (non verificabile qui, dichiarato in Step 1).
- Simulatore 1: calibrazione 54,4 vs 55,0; controlli ok (Step 3 li cita da `--suite`).
- Simulatore 2: `node .swhouse/cycles/evidence-034/req-sim-v5.mjs --suite`: exit 0, calibrazione 53,4 vs 55,0; 4 controlli su 6 passano, 2 (N3, H1) **non conclusivi**.
- Nessun file di prodotto modificato: `git status` a fine ciclo lo dimostrera' (AC-3410).

### Cosa NON e' provato
Che il contatore InfinityFree sia quello che ha sospeso il sito; dove il hit e' contato; il comportamento di `Cache-Control` sul proxy; i tempi PHP reali (replay O(gen)); contesa di lock; I2 e I5 sul codice reale.

## Step 8 - Optimizer

[OPTIMIZER]: (run: **subagent**, modello agw/FW-GLM-5.3-Flash#high, contesto fresco: primo Step eseguito sulla NUOVA mappatura.) **Confidence: Medium** (conteggi simulati, nessun PHP).

| Elemento | Azione | Evidenza |
|---|---|---|
| Secchio globale di gettoni | **KEEP** | senza secchio (`bucketCap:1e9`, 10x3, 24 h) 24.845 richieste contro 23.738 con secchio; a 10x1 e' gratuito (20.346 in entrambi). **Rieseguito dal Coordinator**: `node --input-type=module -e "...sim({version:'v5',browsers:10,tabsPer:3,hours:24,maxGens:1e9,svcGenCap:500,bucketCap:1e9})"` -> 24845, bucketEmpty 0 (con secchio 23738, 1739) |
| `budget.json` separato | **MERGE** dentro `state.json` (stessa transazione `store.php:94-118`) | toglie meta' della matrice D8 (commit spezzato) e il namespace di N8. Non misurabile senza PHP |
| `runId` | **REMOVE**, assorbito da `rev` monotona per corsa | `coordinator.php:375-384` gia' separa le corse; non misurabile |
| `rev`/`since` | **KEEP** | senza, ogni lettura a 60 s rifa' un replay O(gen): 1.440 x 2,9 s ~ 4.176 s CPU/giorno/scheda a gen 1.000 (aritmetica da Step 3) |
| Leader per browser | **KEEP, opzionale** | unica configurazione che si avvicina ad AC-3402 a 10x3 (20.346 contro 23.738); la taratura `B_idle` 2000/1000/500 NON lo sostituisce (tutte ~23.7xx, run C/D/E dell'Optimizer) |
| Tre cadenze dashboard | **MERGE** in una regola adattiva: 60 s, raddoppio fino a 600 s su `same` o errore, azzeramento al cambiamento | tetto 86.400/60 = 1.440/scheda/giorno (AC-3405 <= 2.000). **Aritmetica, non simulata** (il simulatore ha solo intervallo fisso) |
| Rotazione dei turni | **REMOVE** (gia' decisa) | 10x3 corsa intera: 2,99 h, maxStall 23 s, I3 ok (`req-sim-v5.out.txt:20`) |
| Ordine hardening -> protocollo | **KEEP** | ragionamento, non misura: il gettone dentro `state.json` sta sul percorso `transact` che oggi ha i difetti `store.php:149` e `store.php:101` |

**Nota dell'Optimizer per lo Step 9:** AC-3402 resta > 20.000 in ogni configurazione misurata (20.346 .. 24.845): serve ritarare `B_day` dopo la lettura del contatore reale.
**Non misurato:** contesa di lock PHP, `Cache-Control` del proxy, posizione del contatore hit, mutanti I2/I5.

## Step 9 - Scientist

[SCIENTIST]: (run: **subagent**, modello agw/DeepSeek-V4.1-Flash#high, contesto fresco; ha RIESEGUITO i comandi: non ha riusato l'output del Builder.) **Confidence: High sui numeri riesaminati, Low sul comportamento del host.**

| Verifica | Esito | Evidenza |
|---|---|---|
| Determinismo del simulatore | VERIFIED | `Compare-Object` fra la sua riesecuzione e `req-sim-v5.out.txt`: vuoto, 44 righe identiche (seme unico `seed:1`) |
| Rapporti della tabella "corsa completa" | VERIFIED, nessuno sbagliato | 36000/2001=17,99; 39312/2313=17,00; 61548/2439=25,23 (4,88% di 50.000; 123% per v0); 99945/2431=41,11; 155920/3053=51,07 |
| AC-3402 (20.346 / 23.738 / leader 20.346; 1,7% oltre) | VERIFIED | `req-sim-v5.out.txt:24,26,27`; 20346/20000 = 101,73% |
| "4 controlli su 6 passano, 2 non conclusivi" | VERIFIED | sezione `# 2 controls`: 6 righe, passano I1/I3/I4/tempo-server, N3 INCONCLUSIVE, H1 BLIND/UNEXPECTED |
| Puntatori di codice (`store.php:149`, `store.php:101`, `coordinator.php:63-66`, `:96-110`, `:338-340`, `fitness.php:71`, `coordinator.php:68`) | VERIFIED tutti | letti dallo Scientist riga per riga |
| Numero "timeouts 6.523 nel run precedente" (Step 7) | **UNVERIFIED -> ERRATA** | non compare in nessun file di `evidence-034` e il simulatore e' deterministico: viene da una revisione dello strumento di cui non esiste l'output. **Errata del Coordinator (R-008, senza riscrivere lo Step 7): il valore da citare e' 8.646 timeouts con I3 FAIL (`req-sim-v5.out.txt:30`); "6.523" va ignorato** |
| Numeri senza puntatore (R-001) | 3 | `6.523` (sopra); la ripartizione `15.000+5.000` dell'Step 7 (e' una **proposta di taratura**, non una misura); `~167 sondaggi/h` (Step 3: = 4.000/24, aritmetica) |
| Un controllo capace di fallire? | **LIMITE** | I1 fallisce solo perche' lo strumento inietta duplicati (`dupP:.1`); con `dupP:0` il mutante passa (CIECO). Idem I3 con `churn:0`. I controlli provano il mutante **sotto stress iniettato**, non nel traffico ordinario: dichiarato |

**Verdetto:** i numeri decisionali dello Step 7 si riproducono esattamente; un solo valore (6.523) e' non verificabile ed e' ritirato.

## Step 10 - Librarian

[LIBRARIAN]: (run: **inline**, dichiarato; deviazione dalla mappatura: il ruolo ha bisogno del contesto della sessione e della checklist di chiusura.)

Memoria scritta (italiano, `keywords:` inglesi: R-009):
- `memory/decisions/2026-12-11-mappatura-modelli-per-ruolo.md` â€” **D-034-MODEL**, supersede D-032-MODEL (R-008); D-032-MODEL marcato `SUPERSEDED` con `superseded_by` nel frontmatter.
- `memory/decisions/2026-12-11-meno-richieste-stessa-corsa.md` â€” **D-034-REQUESTS**.
- `memory/patterns/2026-12-11-cycle-034-protocollo-batch-e-probe-difetti.md`.

Checklist di chiusura:
| Voce | Stato |
|---|---|
| `docs/MAP.md`, righe per le 2 decisioni (R-010; `evidence-*` esclusa per regola) | fatto: righe 142-143, `git diff --stat docs/MAP.md` = +2 |
| `rules.md`: riga D-032-MODEL SUPERSEDED + riga D-034-MODEL (R-004) | fatto |
| `instance.yaml`: 12 ruoli, motivo + evidenza o assunzione, costo ORDINALE (AC-3408) | fatto |
| `rules_touched` nel frontmatter (R-011) | gia' presente |
| `reputation/history/cycle-034.yaml`, `metrics/summary.yaml` | dopo Step 11 (serve lo score) |
| Archivio e cancellazione di `current.md` | dopo Step 12 |
| D-012-EXEC (C-3302) | registrato da Step 11/12 come **prima di due** osservazioni |

Memoria operativa nuova: 2 decisioni, 1 pattern (conteggi in `summary.yaml`).

## Step 11 - Evolution Master

[EVOLUTION MASTER]: (run: **subagent**, modello agw/DeepSeek-V4.1-Flash#high, contesto fresco.) **Confidence: Medium.**

### Valutazione del processo
| Step | Efficacia | Osservazione |
|---|---|---|
| 1 Coordinator | High | perimetro "solo valutazione" e interpretazione di "coerenza" dichiarati (Step 1) |
| 2 Product Owner | High | AC-3401..AC-3411 con puntatore; AC-3402 con PENDING_HUMAN |
| 3 Architect | High | 4 approcci, specifica a filo, 10 rischi dichiarati |
| 4 Explorer | High | 4 alternative che lo Step 3 non aveva; la 4a (niente rotazione) e' stata adottata |
| 5 Critic | High | N1-N9, tutti NEW; ha trovato anche un difetto dello strumento (tempo server) |
| 6 Destroyer | High | D1 e D9 CRITICI; dichiara che nessun attacco live e nessun PHP sono stati eseguiti |
| 7 Builder | Medium | cita "6.523" senza output salvato (errata dello Step 9) |
| 8 Optimizer | Medium | MERGE `budget.json`->`state.json`, REMOVE `runId`, regola dashboard adattiva: 2 non misurabili senza PHP, 1 aritmetica |
| 9 Scientist | High | ha rieseguito, ha preso l'errore 6.523 e i controlli ciechi |
| 10 Librarian | Medium | memoria scritta; punteggio e archivio rinviati (dipendono da Step 11-12) |

### Nota di diversita' cognitiva (D-012-EXEC art. 11.3) â€” con evidenza
- **Step 3** = struttura, specifica, rischi. **Step 4** = quattro alternative che lo Step 3 non aveva, fra cui "nessuna richiesta" (cache fresca) che lui stesso indica come fatto mancato dell'Architect. **Step 5** = N1-N9 tutti dichiarati NEW rispetto ai "Rischi che dichiaro". **Step 6** = D1-D9, fra cui D1 (flood a costo unitario, che nessun disegno server-side ferma) e D9 (file vuoto/`.bak`), poi **verificati dal Coordinator nel codice** (`store.php:149,101`).
- **Criterio meccanico della riga D-012-EXEC (`rules.md`): SODDISFATTO.** Lo Step 5 ha finding severity >= Medium (N1-N6 High, N7-N9 Medium) assenti dalla sezione "Rischi che dichiaro" dello Step 3; lo Step 9 ha aggiunto il limite dei controlli ciechi.
- Gli Step 3-6 sono girati su quattro famiglie (Anthropic, GLM, Kimi, GPT). **Correzione dell'Evolution Master:** lo Step 1 affermava "quattro famiglie" in anticipo; l'evidenza e' ora data dai modelli dichiarati in testa a ciascuno Step.
- **Questa e' la PRIMA delle DUE osservazioni consecutive richieste: la verifica di D-012-EXEC NON e' completa** (C-3302 resta aperta per il ciclo successivo).

### Gli Step 8-9 sui modelli economici della nuova mappatura
Lavoro reale, non conferme. Optimizer (FW-GLM-5.3-Flash): tre semplificazioni, **una rieseguita dal Coordinator** (secchio rimosso -> 24.845, con secchio 23.738). Scientist (DeepSeek-V4.1-Flash): determinismo verificato (44 righe identiche), un'errata trovata (6.523), controlli ciechi (`dupP:0`). Limite: n=1 ciclo; non prova che il modello economico regga in un ciclo dove la misura e' meno meccanica.

### Difetti di processo di QUESTO ciclo (grounded)
1. "6.523" citato senza output salvato (Step 7, errata nello Step 9).
2. Controlli I1/I3 ciechi senza stress iniettato.
3. L'output grezzo di Kimi nel probe-2 non e' stato conservato: T3 non risolto (`model-probe-2.md`, tabella Risultati).
4. N3 inconcluso, H1 cieco, I2/I5 senza mutante eseguibile.
5. Affermazione "quattro famiglie diverse" fatta prima degli Step (Step 1).
6. "Output obsoleto" del simulatore: **NON confermato**, il Coordinator lo ha rieseguito nello Step 7 e lo Scientist ha confrontato 44 righe identiche.
7. Due chiamate di strumento vuote/interrotte del Coordinator in sessione (nessun effetto sui file): registrate qui perche' sono nella storia della sessione, non in `current.md`.

### Trend (R-006)
Durata: ciclo 033 0 giorni; 034 aperto il 2026-12-11 e chiuso lo stesso giorno = 0 giorni. **Limite:** durata di calendario sotto sessione unica, non misura di sforzo (`metrics/summary.yaml`: media 0,21).
**`cycle_quality_score` proposto: 3/5.** (1) La catena avversaria ha funzionato e si e' autocorretta (Critic 9 NEW, Destroyer 2 CRITICI, errata dello Scientist). (2) Per perimetro nessun codice di prodotto, e criteri decisivi non chiusi: AC-3402 soddisfatto solo con leader o taratura, N3 inconcluso, H1 cieco, D1 irrisolto. (3) Un numero fondante senza artefatto e un output di probe perso. Il 033 aveva 4.

### R-005 â€” nomination
| Ruolo | Difetto reale trovato |
|---|---|
| CRITIC (Step 5) | N1-N9 (N1-N6 High) |
| DESTROYER (Step 6) | D1, D9 CRITICI; D3-D5 sfruttabili oggi (verificati dal Coordinator su `coordinator.php:96-110,338-340`, `fitness.php:71`) |
| SCIENTIST (Step 9) | errata 6.523; controlli ciechi |
| EXPLORER (Step 4) | alternativa 4a adottata |
Decisioni contestate: **nessuna.**

### Proposte di miglioramento (propone, non decide)
1. Ogni numero citato nomina il file di output (R-001 estesa) â€” richiede ciclo SA.
2. Salvare SEMPRE l'output grezzo di un probe in `evidence-NNN/` prima di punteggiarlo.
3. Hash dell'output prima/dopo ogni modifica dello strumento, per rendere falsificabile "output obsoleto".

## Step 12 - Arbiter

[ARBITER]: (run: **subagent**, modello agw/claude-opus-5-5#high, contesto fresco. **Overlap dichiarato:** stessa famiglia dell'ARCHITECT; compensato dalla riesecuzione R-003 qui sotto.) **Evidence quality: Medium** (simulatore deterministico riprodotto; nessuna misura sul host; nessun PHP).

**Riesecuzione (R-003):** `node -e "console.log(36000/2001, 61548/2439, 20346/20000, 23738/20000)"` -> 17,99 / 25,23 / 1,0173 / 1,1869 (coincide con `req-sim-v5.out.txt:10-27`). `store.php:149` e `store.php:101` letti: D9 confermato. `git status --short`: solo `.swhouse/*` e `docs/MAP.md` modificati o non tracciati; **nessun file di `lab3d/`, `deploy/`, `site/`, `src/`, `tools/` toccato**. `instance.yaml`: 12 ruoli.

### Decisione: **ACCETTATA CON CONDIZIONI** (valutazione e piano di D-034-REQUESTS e D-034-MODEL; **nessuna implementazione e' accettata**)

### Criteri di accettazione
| AC | Esito | Puntatore |
|---|---|---|
| 3401 | MET (modello) | v5 client req/h: 700 (1x1), 840 (10x1), 1.022 (10x3) contro <=1.000 e <=2.000 (`req-sim-v5.out.txt:11,15,20`) |
| 3402 | **NOT MET** + PENDING_HUMAN | 20.346 e 23.738 sopra 20.000 (`:24,26,27`); nessuna taratura di `B_idle` lo risolve (Step 8) |
| 3403 | **NOT MET** | solo I1/I3/I4 hanno mutanti che falliscono, e I1/I3 solo sotto stress iniettato; **I2 e I5 senza mutante eseguibile** |
| 3404 | MET con limite | 426 dichiarato e valutato; un `corsa.js` vecchio costa ancora 17.280 hit/giorno/scheda; I5 non provato |
| 3405 | MET con limite | solo analitico (1.440/giorno); la regola adattiva non e' simulata |
| 3406 | MET con limite | aritmetica 36 -> 2 req/gen; a 16,3 ms/gen v5 si ferma (`:30`, I3 FAIL): domina il costo per richiesta |
| 3407 | MET con limite | churn onesto maxStall 210 s (<=600); ricarica 17 s; **con hoarder 19.224 s, I3 FAIL** (`:39`); N3 inconcluso |
| 3408 | MET | 12 ruoli; ARCHITECT Anthropic / CRITIC Kimi; BUILDER Anthropic / DESTROYER OpenAI e / SCIENTIST DeepSeek; costi ordinali |
| 3409 | MET con limite | decisione e `rules.md` fatti; `metrics/summary.yaml` alla chiusura (C-3406) |
| 3410 | MET | `git status` dell'Arbiter |
| 3411 | NON VERIFICABILE ora | riguarda l'implementazione (ciclo P) |

### Motivazione
1. L'Owner chiedeva una valutazione: gli Step 3-9 la consegnano con numeri riproducibili (18-25x meno richieste per corsa completa; 10 browser da 123% a 4,9% del limite giornaliero) e i finding critici sono stati assorbiti con un esito ciascuno: D9 verificato nel codice, D1 instradato all'Owner, N1-N9 con disposizione.
2. Accettare senza condizioni sarebbe sbagliato: AC-3402 e AC-3403 (Must) non sono soddisfatti, AC-3407 cede con un hoarder, e il verdetto del Destroyer "SURVIVES: NO" resta contro un flooder motivato (D1), a cui nessun disegno server-side risponde.
3. Respingere sarebbe altrettanto sbagliato: i criteri falliti dipendono da PHP (mutanti I2/I5) e dal contatore reale del host (AC-3402), che questo ciclo non puo' avere. Il passo successivo, l'hardening, corregge difetti sfruttabili oggi.
4. **Cosa cambierebbe l'esito:** un contatore reale che differisca dal modello oltre 2x -> DEFERRED e riapertura dell'approccio D; avviare il ciclo P prima del ciclo H -> REJECTED.

### Condizioni vincolanti
- **C-3401:** il ciclo H precede il ciclo P. Ognuno dei 6 difetti (`coordinator.php:63-66,68,96-110,338-340`, `store.php:101,149`, `fitness.php:71`) ha un test in `protocol.php` che fallisce sul codice attuale e passa dopo il fix.
- **C-3402:** nessuna modifica al PHP di prodotto senza `protocol.php` realmente eseguito (macchina con PHP o host). Un self-test SKIPPED vale come fallimento.
- **C-3403:** il ciclo P include mutanti eseguibili per I2 (batch vs per-job: replay identico bit-a-bit) e I5 (vecchio client contro nuovo server: al piu' 1 hit, poi silenzio), e controlli I1/I3 che falliscono anche con `dupP=0`/`churn=0` in casi avversari.
- **C-3404:** AC-3402 ritarato sul contatore reale; il ciclo P e' accettato solo se API + dashboard <= quota fissata da quella lettura.
- **C-3405:** stallo massimo con hoarder <= 600 s, misurato dopo l'hardening.
- **C-3406:** prima della chiusura `metrics/summary.yaml` registra D-034-MODEL, la supersessione di D-032-MODEL e `total_cycles: 34`.
- **C-3407:** la condizione 1 del ciclo 032 resta intatta: il secchio sta in `state.json` come metadato non scientifico, nessun checkpoint.

### Decisioni dell'Owner pendenti (proposte, non decise)
D1 (flood: fronting a monte / cambio host / accettare il rischio); C-3101 (inviti/token: unica difesa reale da sybil e cookie a rotazione); lettura del contatore hit di InfinityFree prima/dopo (PENDING_HUMAN).

### Deroghe
- **D-012-EXEC: PRIMA di due osservazioni, CONFERMATA con una correzione.** Criterio meccanico soddisfatto (N1, N4, N6 High assenti dai rischi dello Step 3). **Ma N2 NON e' nuovo:** il rischio 4 dello Step 3 gia' citava la contesa del lock (`store.php:94`); N3 si sovrappone in parte al rischio 6. L'affermazione del Critic "tutti e nove NEW" e' eccessiva; il criterio regge senza di essi. C-3302 resta aperta.
- **D-034-MODEL:** attiva, in attesa. Questo ciclo ne e' la **base**, non una delle due osservazioni.
- `cycle_quality_score` **3/5** proposto dallo Step 11: ragionevole (catena avversaria efficace; due Must non soddisfatti; un numero senza output).

*Ciclo 034 deciso dall'ARBITER - 2026-12-11.*

