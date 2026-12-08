# D-031-SHAREDRUN — Il server condiviso esiste: job/lease/submit/advance su file, con il client contributore

- **Data:** 2026-12-08
- **Ciclo:** 031
- **Stato:** accepted
- **Contesto:** l'Owner ha ordinato: *"devi implementare il server condiviso"* e *"il numero di default di
  oggetti nella simulazione deve essere 1000"*. Fino al ciclo 030 il server esisteva solo come **algoritmo**
  PHP (D-028-SERVERGA): nessun endpoint HTTP, nessun database, nessuna modalità contributore sul client.

## Decisione

1. **Il server condiviso è implementato e verificabile in locale.** Nuovo modulo `lab3d/server/api/`
   (endpoint) + `lab3d/server/src/store.php` e `coordinator.php`:
   - `GET ?op=job` — affitta (lease) la prossima simulazione necessaria;
   - `POST ?op=submit {jobId,result}` — valida la consegna; **la richiesta che completa l'ultima consegna di
     una fase esegue `advance()` nella stessa transazione** (§4 dell'architettura);
   - `GET ?op=state` — progresso pubblico (dashboard);
   - `GET ?op=export` — il registro riproducibile; `POST ?op=reset` — avvio/riavvio (token).
   Fasi SCREEN → VALIDATE → BREED; lease con scadenza (120 s); risultati **keyed per genoma+fidelità**,
   quindi l'ordine di arrivo non cambia nulla (P-024-TRANSPORT).

2. **L'oracolo è l'unica verità persistita.** La corsa GA **non** viene salvata: ad ogni richiesta è
   **ricostruita** dai risultati consegnati ripetendo le decisioni genetiche (`coordinator.php:replay`).
   Motivo: la fisica non gira sul server; le decisioni sono economiche; e così la corsa è *bit-per-bit*
   quella di `Ga::replay`/`importRun` JS, senza la fragile aliasing del riferimento JS che andrebbe persa in
   un giro JSON (era il rischio principale di una persistenza dello stato GA).

3. **Backend a file, non MySQL.** La macchina locale **non ha** alcun driver PDO né un server MySQL, quindi un
   backend SQL **non sarebbe verificabile qui**; la shared hosting dà però accesso in scrittura a PHP. Lo
   store è un singolo JSON con **lock esclusivo** (`FileStore::transact`). MySQL resta il passo successivo,
   dietro la stessa interfaccia `Store`. Deviazione dichiarata dalla proposta del ciclo 026 (§3): scelta per
   **verificabilità locale**, non per comodità.

4. **La validazione è il confine di fiducia** (§6 dell'architettura, ridotta al perimetro verificabile):
   `combine` **ricalcolato** e confrontato con l'aggregato inviato; seed in ordine; valori finiti e in
   intervallo; `seq` in allowlist; lunghezze. Un aggregato inventato o un valore non finito è **rifiutato**
   (422). Limite dichiarato, invariato: un contributore con token può inquinare la **selezione** prima della
   conferma locale del campione; **job canarino e token su invito** non sono in questa tappa (vedi sotto).

5. **Il client ha una modalità contributore opt-in**, `lab3d.html#contribuisci`: chiede un job, lo calcola
   con lo **stesso** pool di worker del GA (`L3.Fitness`), combina i risultati e li consegna. Senza
   l'hash la pagina resta **identica** e offline.

6. **CSP allentata di un solo termine:** `connect-src 'none'` → `connect-src 'self'`. La pagina resta
   autosufficiente e offline quando è aperta da sola; solo la modalità contributore parla con il **proprio**
   server. Modifica deliberata e circoscritta (la regola "zero rete" del ciclo 001 valeva per l'astro-PoC,
   non per il Lab3D distribuito, che è nato per questo).

7. **N=1000 di default:** il numero di default di particelle della simulazione passa da 200 a **1000**
   (`engine.js` `DEFAULTS.n`, `app.js` `state.n`), con il box di default coerente (`DEFAULTS.box =
   L3.boxFor(DEFAULTS.n)`). Le **fidelità del GA** (screening n=120, validazione n=200) restano le costanti
   sperimentali deliberate: non sono "la simulazione", sono il banco di prova del GA. I test che poggiavano
   sui vecchi default sono stati **fissati esplicitamente** a N=200/box=12 per non riscrivere la baseline
   scientifica "esistenza" (ciclo 015).

## Conseguenze

- Il sito ora ha: endpoint condiviso, dashboard (`/corsa.html`) e modalità contributore. L'aggregazione fra
  più persone **è possibile** (dipende dal deploy e dall'uso).
- **Non** è stata implementata (prossimo ciclo): autenticazione con token su invito, **job canarino** nel DB,
  backend MySQL, export/import simmetrico col formato `importRun` JS, e l'arricchimento della dashboard.
- Il deploy pubblica `api/` e `src/` ma **mai** `config.php` né `data/` (gate in `deploy/check.mjs`);
  `data/` è creato a runtime sul host.
- Prerequisito per il funzionamento live: la directory dati deve essere **scrivibile** sul hosting (da
  verificare al primo deploy; non verificabile da questa macchina).

## Prove (sintesi; dettagli in `.swhouse/cycles/archive/cycle-031.md`)

- `php lab3d/server/tests/protocol.php` → **23/0** (lease, submit, advance, dedup, scadenza lease,
  validazione, stop di budget, token, indipendenza dall'ordine).
- `node lab3d/server/tests/e2e.mjs` → **7/0** (motore JS reale → validatore PHP reale).
- `node .swhouse/cycles/evidence-031/browser-contrib.mjs` → **9/0** (Firefox reale su `dist/`: la pagina
  consegna, la corsa avanza).
- `deploy/check.mjs` → **29/0**; le 6 suite di codice restano verdi; `verify-page --dom` 8/0; N=1000
  verificato (core 67/0, `verify-page --times` verde).
