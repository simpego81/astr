---
occurred_at: 2026-12-08 approx 10:40-10:52
cycle: 032
type: error-log
---

# Ciclo 032 — incidenti di sessione (log in tempo reale, completato allo Step 10)

## E-3201 — `Start-Sleep` di attesa piu' lungo del timeout dello strumento

- **occorso:** 2026-12-08, approx 10:49-10:52
- **cosa si stava tentando:** attendere la fine di un'esecuzione di misura in background
  (`node .swhouse/cycles/evidence-032/browser-attrib.mjs --seconds 60 --restarts 3 --tag before`)
  con un unico `Start-Sleep -Seconds 75`.
- **cosa si e' osservato:** il comando di attesa e' stato interrotto: `Command exceeded timeout of
  120000 ms` (la misura in background e' proseguita e si e' conclusa correttamente pochi secondi dopo).
- **root cause:** attesa attiva in primo piano piu' lunga del timeout dello strumento; l'attesa non era
  necessaria, la misura era gia' in background.
- **resolution:** nessuna azione sul processo (era sano); il risultato e' stato letto dal file di output
  del processo in background non appena disponibile.
- **lesson:** con `background: true` non si attende in primo piano e non si fa polling: si legge il file
  di evidenza quando il processo notifica il termine. Le attese di primo piano vanno tenute corte.
- **stato:** chiuso (nessun effetto sul risultato scientifico).

## E-3202 — `op=population` risponde 404 sul sito pubblicato

- **occorso:** 2026-12-08, approx 10:35 (sonda `evidence-032/live-probe.mjs`, sola lettura)
- **cosa si stava tentando:** elencare le operazioni del server pubblicato `astropeg.page.gd/api/api.php`.
- **cosa si e' osservato:** `op=state` → 200 (8361 B, gen 22, 337/20000 valutazioni); `op=population`
  → **404 `unknown-op`, 33 B**. L'operazione non esiste: non e' una regressione, e' il punto 2 della
  richiesta dell'Owner (serve una pagina/endpoint che visualizzi la popolazione).
- **root cause:** n/a — constatazione di partenza, non un guasto.
- **stato:** registrato; diventa requisito del ciclo 032 (Step 1, scope IN).

## E-3203 — Il registro della corsa condivisa era **scaricabile** dal sito pubblico

- **occorso:** 2026-12-08, approx 10:55 (sonda `evidence-032/live-data-exposure.mjs`, sola lettura)
- **cosa si stava tentando:** verificare dove il server scrive il proprio stato e con quale protezione
  (richiesta di sicurezza del Destroyer, Step 6: «cosa succede a `data/` se resta sotto la radice servita?»).
- **cosa si e' osservato:** `GET https://astropeg.page.gd/api/data/state.json` → **200, 525.817 byte**,
  corpo `{"version":1,"cfg":{...},"oracle":{...}}`: l'**intero registro** della corsa (genomi e punteggi di
  tutti i contributori). L'elenco della cartella e' bloccato (`/api/data/` → 403) e i file `.php` non sono
  serviti come sorgente, ma **il singolo file di dati si'**. In locale lo stesso percorso rispondeva 404
  (`php -S -t dist`), quindi il difetto si vede **solo in produzione**.
- **root cause:** la cartella dati era prevista *dentro* l'albero servito (`api/data/`) e la difesa era
  lasciata a una regola di diniego che quel server non applica al file singolo. La scelta non era mai stata
  verificata dal vivo: i cicli 029-031 avevano misurato i byte **delle risposte all'API**, non
  l'accessibilita' diretta del documento.
- **resolution:** la cartella dati e' scelta **fuori dall'albero servito** quando l'host lo permette
  (`dirname($apiDir, 2)`: qui `<repo>/.lab3d-data`, sul host l'account home sopra `htdocs`), con una
  **guardia di diniego** (`.htaccess` + `index.html`) **dentro** la cartella come rete di sicurezza; il
  cancello di deploy verifica che la guardia esista e che nessun file di dati finisca in `dist/`. Verificato
  in locale (`GET /api/data/state.json` → 404) e da verificare sul sito reale in chiusura (AC-3207).
- **lesson:** un vincolo di sicurezza **non verificato sul sistema reale** non e' un vincolo, e' un'intenzione.
  E la verifica va fatta **sul percorso che il file espone**, non solo sulle risposte dell'applicazione. Vale
  come regola generale: prima di chiudere un ciclo, si prova la cosa che l'utente potrebbe scaricare.
- **stato:** chiuso come difetto, **aperto come verifica** fino alla prova live (AC-19/AC-3207).

## E-3204 — Misure sporcate dalla directory temporanea (antivirus) e metodo corretto

- **occorso:** 2026-12-08, approx 11:40-12:05 (probe `evidence-032/server-growth.php`)
- **cosa si stava tentando:** misurare il costo per richiesta del server a generazioni diverse.
- **cosa si e' osservato:** due esecuzioni della **stessa** sonda, sullo **stesso** codice e con lo stesso
  `state.json`, hanno dato a gen 20 **98 ms** e **369 ms** (`job`). La prima lettura attribuiva la differenza
  all'algoritmo o a un guasto della scrittura atomica.
- **root cause:** la sonda creava i dati in `%TEMP%`, che su questa macchina e' **scandito dall'antivirus
  aziendale**; una prova isolata nella stessa `%TEMP%` misurava **47,89 ms** per la stessa scrittura che in
  una cartella normale costa **1,70 ms**. L'ambiente, non il codice.
- **resolution:** misura A/B **controllata** (`evidence-032/ab-cost.php`): stessa sonda, stessa macchina,
  cartella dati **fuori da `%TEMP%`**, una esecuzione sul codice pre-ciclo (worktree git su HEAD) e una sul
  codice del ciclo. Le cifre di `server-growth*` restano nel repository ma sono **superate** e cosi'
  dichiarate in `docs/MAP.md`.
- **lesson:** dichiarare **dove** si misura fa parte della misura; una cartella temporanea non e' neutra su
  una macchina aziendale. Se due esecuzioni identiche divergono di 4x, la prima ipotesi non e' che il codice
  sia instabile: e' che il canale di misura non sia pulito.
