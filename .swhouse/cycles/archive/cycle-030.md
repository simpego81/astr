---
cycle: 030
status: closed
decision: accepted
opened: 2026-12-08
closed: 2026-12-08
problem: >
  Il sito astropeg.page.gd pubblica SOLO la landing segnaposto: il client Lab3D (lab3d/lab3d.html)
  non viene mai copiato in dist/ (deploy/assemble.mjs legge solo deploy/htdocs/). Di conseguenza il
  sito non permette di fare alcuna simulazione, contrariamente allo scopo (usufruire del sito per la
  ricerca). Il ciclo 027 aveva rinviato la pubblicazione del tool di ricerca "finche' l'Owner non lo
  decide": l'Owner ha ora deciso. Deliverable: pubblicare il client cosi' com'e' (file singolo
  autosufficiente) e rendere la landing un invito reale ad aprirlo, con parole oneste su cosa fa oggi
  (simulazioni nel browser) e cosa non e' ancora pronto (aggregazione/server, dashboard).
track: "F - Full (Steps 1..12). Explorer/Critic/Destroyer/Scientist inline e dichiarati (deroga single-session D-012-EXEC)."
---

# Ciclo 030 - Il client di simulazione viene pubblicato sul sito

## Step 1 - Coordinator

[COORDINATOR]: Apro il ciclo 030 su segnalazione dell'Owner: "su astropeg.page.gd non vedo niente di nuovo".

**Track: F - Full (1..12).** Il ciclo cambia la **pipeline di deploy** (nuovo artefatto pubblicato), la
**landing page** e il **gate di qualita'** del deploy; tocca il modulo `deploy/` e pubblica `lab3d/`.
Non e' una correzione di un test: e' un cambiamento di cosa il sito *e'* (da vetrina a posto dove si
fanno le simulazioni). Full.

### Problema (verificato, non ipotizzato)
- `deploy/assemble.mjs` copia in `dist/` **solo** i file di `deploy/htdocs/` → nel `dist/` c'e' **una sola
  pagina**: `index.html` (la landing segnaposto). Verificato leggendo `assemble.mjs` e `dist/`.
- `deploy/htdocs/index.html:40-41` dice letteralmente: *"il client ... vengono pubblicati dai cicli
  successivi"*. E' cio' che l'Owner vede online.
- Il client `lab3d/lab3d.html` e' **autosufficiente** (nessun `<script src=`, nessun `<link href=`,
  nessuna rete, worker da Blob inline, WebGL2): si puo' pubblicare senza modificarlo.

### Perche' ora
E' esattamente il punto in cui la decisione rinviata dal ciclo 027 incontra il volere dell'Owner. Finche'
il client non e' sul sito, tutto il lavoro (motore esatto, GA in-browser, pool parallelo) **non e'
usufruibile** da chi non ha il repository.

### Scope
**IN:** `deploy/assemble.mjs` (copiare anche il client; fallire se manca); `deploy/htdocs/index.html`
(invito reale ad aprire il client + parole oneste); `deploy/check.mjs` (nuovo gate: client presente,
landing che lo linka, client che e' davvero il motore `lab3d-engine/2`); un passo nel workflow
`deploy.yml`; `deploy/README.md` + docs + NRC + matrice + memoria.

**OUT:** il server HTTP/MySQL, l'autenticazione dei contributori, la dashboard e l'**aggregazione dei
risultati** (cicli successivi; qui le simulazioni girano **nel browser di chi visita**); nessuna modifica
al comportamento del client.

**Complexity: Low-Medium.** Il codice e' poco (una copia di file, una CTA, un check); il valore e' alto
(rende usufruibile tutto il resto). Il rischio vero e' **dire una cosa falsa** (che "il server gestisce
la ricerca") o **pubblicare un client vecchio**: entrambi affrontati da gate e verifica.

### Context check
- **Memory lookup.** D-026-DEPLOYONLY (GitHub solo deploy; la ricerca in PHP+browser), D-028-SERVERGA
  (il server PHP esiste come *algoritmo*, non come endpoint: nessun HTTP/DB), D-029-EXACTV1 (il client
  fa girare la fisica esatta), ciclo 027 (`deploy/` creato; landing rinviata), `deploy/README.md`,
  AC-2609 ("nessun workflow tocca la ricerca").
- **Validation matrix.** Il target **L3-9** (deploy del sito) e' VERIFIED per la *landing*; qui si estende
  a un **nuovo artefatto pubblicato** → aggiungo **L3-12** (il client e' servito dal sito ed esegue le
  simulazioni). Nessun target esistente viene indebolito.
- **NRC H-item check (mandatorio, `protocols/nrc-h-validation.md`).**
  - *Module trigger:* tocca `deploy/` (target L3-9 / NRC-H-014, VERIFIED ciclo 027) e pubblica `lab3d/`.
    Gli H-item `lab3d/`: **H-012** (live view) **VERIFIED** 2026-12-04; **H-013** (pool nel browser reale)
    **WAIVED** dall'Owner 2026-12-07. Il ciclo **non** modifica il client, quindi non riapre H-012; H-013
    resta esonerato, ma la pubblicazione **offre** l'occasione di verificarlo con un motore reale (lo tento
    nello Step 9 senza riaprirlo formalmente).
  - *Age trigger:* **H-001..H-005** (>5 cicli) → scatta; **esonerati dall'Owner** il 2026-12-07
    (`D-BACKLOG-2026-12-07`, atto di autorita' superiore al default). Non bloccanti; conversione H→A
    raccomandata quando la linea `transiti.html` riprende (coerente col ciclo 029).
- **File cambiati vs lista moduli NRC (anti-gaming):** `deploy/assemble.mjs`, `deploy/check.mjs`,
  `deploy/htdocs/index.html`, `deploy/README.md`, `.github/workflows/deploy.yml` (modulo `deploy/`);
  il deploy **pubblica** `lab3d/lab3d.html` (modulo `lab3d/`, non modificato).

**Next step:** Step 2 — PRODUCT OWNER.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: High.**

**Chi ha il problema.** L'Owner e chiunque voglia **usare** la ricerca: oggi l'unico modo e' avere il
repository in locale. Il sito non serve a nulla oltre che a presentare il progetto.

**Valore misurabile.** Aprire `https://astropeg.page.gd/lab3d.html` in un browser qualsiasi e **vedere le
simulazioni partire da sole** (il GA gira, una simulazione alla volta, con la vista in diretta), senza
installare niente. Cioe': il lavoro dei cicli 015-029 diventa **usufruibile** da un URL.

**Costo di non risolverlo.** Il sito resta una vetrina; la ricerca resta invisibile; l'Owner ha pagato
(segreti, deploy) per pubblicare un segnaposto.

**Criteri di accettazione.**
- **AC-3001** *il client e' pubblicato.* `node deploy/assemble.mjs` mette in `dist/` sia `index.html` sia
  `lab3d.html`, ed entrambi compaiono in `dist/manifest.json`.
- **AC-3002** *la landing invita davvero.* `deploy/htdocs/index.html` contiene un link esplicito a
  `lab3d.html` ("Apri il laboratorio") e **non** afferma piu' che il client "arrivera' dai cicli
  successivi"; il testo resta **onesto**: oggi le simulazioni girano **nel browser**, il server e la
  dashboard **non** sono ancora online.
- **AC-3003** *gate sul deploy, non solo sulla build.* `node deploy/check.mjs` fallisce (exit ≠ 0) se:
  manca `lab3d.html` in `dist`; `index.html` non lo linka; `lab3d.html` non contiene il marcatore del
  motore `lab3d-engine/2`; il manifest non corrisponde ai file su disco. Il workflow lo esegue **prima**
  della pubblicazione: un client mancante o vecchio **blocca** il deploy.
- **AC-3004** *dal sito live il client gira.* Aprendo `https://astropeg.page.gd/lab3d.html` con un motore
  browser reale (Playwright + Firefox), la pagina e' servita e il client **si avvia** (pannello/self-test
  presenti, nessun errore di console fatale), con lo **stesso** file del repository.
- **AC-3005** *nessuna regressione.* I 6 banchi del gate restano verdi; la conformance server (A-031) non
  e' toccata; `lab3d/src/**` **non** cambia.

**Content vs rendering.** Il deliverable e' di **contenuto** (un artefatto servito); il rendering del
client non cambia.

### UX Coherence Check
- **Q3 (stato incoerente):** la landing non deve promettere cio' che non c'e' (server "che gestisce la
  ricerca" mentre non esiste). Il testo viene riscritto per descrivere **solo** cio' che il visitatore
  vedra' davvero. ✔
- **Q5 (input sbagliato → output sbagliato in silenzio):** nessun input nuovo sul sito; il gate chiude il
  caso "pubblico un client vecchio/mancante" che sarebbe un fallimento **silenzioso** del deliverable. ✔

**Next step:** Step 3 — ARCHITECT.

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.** Input Surface Audit: **N/A** (nessun input utente nuovo).

### Decomposizione

| # | Componente | Responsabilita' |
|---|---|---|
| A | **Assemble** (`deploy/assemble.mjs`) | copia `deploy/htdocs/` **e** il client gia' costruito `lab3d/lab3d.html` in `dist/`; manifest con entrambi. |
| B | **Landing** (`deploy/htdocs/index.html`) | invito reale (link `lab3d.html`) + testo onesto. |
| C | **Gate** (`deploy/check.mjs`, nuovo) | verifica di `dist/` (presenza, link, marcatore motore, hash = manifest). |
| D | **Workflow** (`.github/workflows/deploy.yml`) | esegue il gate **dopo** l'assemble e **prima** della pubblicazione. |
| E | **Documentazione/memoria** | `deploy/README.md`, docs, NRC, matrice. |

### Interfacce e dipendenze
- L'assemble **dipende** dal client gia' costruito: il workflow lo costruisce **prima** (`build.mjs`).
  Se manca `lab3d/lab3d.html`, l'assemble **fallisce** con messaggio esplicito (non pubblica una landing
  che punta al vuoto).
- `publish.sh` **non cambia**: carica tutto cio' che e' in `dist/manifest.json`.
- Percorso pubblico: `dist/lab3d.html` → `https://astropeg.page.gd/lab3d.html` (FTP_PATH=`htdocs` mappa
  `dist/` sulla radice del sito). Link relativo `lab3d.html` → funziona a qualunque profondita'.

### Almeno due approcci strutturali
1. **Assemble copia il client, landing con link, gate dedicato — RACCOMANDATO.** Minimo, un solo posto
   che decide cosa si pubblica (`assemble.mjs`), gate che rende il fallimento **rumoroso**. *Contro:* il
   client resta un file a se' (URL separato) invece di essere "il sito".
2. **`build.mjs` scrive direttamente in `deploy/htdocs/`.** *Pro:* un solo passo. *Contro:* mescola il
   **build del client** con l'**assemble del deploy**; `lab3d/` non deve sapere del sito; l'output locale
   e quello pubblicato diventano lo stesso file (rischio di pubblicare un build di sviluppo). **Scartato.**
3. **Embeddare il client dentro `index.html` (iframe/singola pagina).** *Pro:* un solo URL. *Contro:*
   un iframe raddoppia la complessita' (dimensioni, focus, hash) senza guadagno; e il client **e' gia'**
   una pagina intera. **Scartato.** (Alternativa futura, non ora.)

**Raccomandazione: Approccio 1.** Un solo punto di verita' su *cosa* si pubblica, un gate che trasforma
"client dimenticato" in un deploy rosso.

**Next step:** Step 4 — EXPLORER.

## Step 4 - Explorer

[EXPLORER]: Eseguito **inline**. Alternative che l'ARCHITECT non ha considerato:

- **Alt-1 — Redirect: la radice *e'* il client.** Invece della landing, servire il client su `/` e
  spostare la presentazione altrove. *Pro:* un solo URL, zero click. *Contro:* perde la pagina che spiega
  cos'e' la ricerca; un visitatore atterrato su una scena 3D che parte da sola non capisce nulla. La
  landing ha valore. → **No**, ma il link deve essere **in alto**, non in fondo.
- **Alt-2 — Directory dedicata `/client/`** invece di `/lab3d.html`. *Pro:* URL piu' "di prodotto",
  spazio per file futuri (worker separati, asset). *Contro:* `publish.sh` carica per **path relativo**;
  una cartella funziona, ma il client e' **un solo file** oggi. → Ugualmente valido; scelgo `/lab3d.html`
  perche' **e' il nome che l'Owner gia' conosce** ("la pagina lab3d.html del progetto") e il ciclo 027 lo
  cita. Se in futuro servira' una cartella, si sposta con un redirect.
- **Alt-3 — Pubblicare anche il *bundle* delle fonti + un README tecnico sul sito.** *Pro:*
  trasparenza. *Contro:* fuori scope; il repository e' gia' pubblico. → **No.**
- **Alt-4 — Un `<noscript>`/avviso WebGL2.** Il client richiede WebGL2; su un dispositivo che non lo
  supporta, il visitatore vedrebbe un errore. *Pro:* onesta' verso chi non puo' usarlo. *Contro:* il
  client ha gia' un percorso di self-test; aggiungere un avviso tocca il client (fuori scope). →
  **Registrato** come follow-up, non fatto qui.

**Verdetto.** Convergo sull'Approccio 1, con due accorgimenti dall'analisi: link **ben visibile** in alto
(Alt-1) e URL `/lab3d.html` (Alt-2). Alt-4 resta un follow-up dichiarato.

**Next step:** Step 5 — CRITIC.

## Step 5 - Critic

[CRITIC]: Eseguito **inline**. Findings (nessuno Critical):

| # | Finding | Severita' | Mitigazione |
|---|---|---|---|
| F-3001 | **Pubblicare un client VECCHIO**: se `lab3d/lab3d.html` non viene ricostruito, si pubblica un motore pre-`exact-v1`. | High | Il workflow gia' ricostruisce il client (`build.mjs`) **prima** dell'assemble; in piu' `check.mjs` esige il marcatore `lab3d-engine/2` nel file pubblicato. |
| F-3002 | **Landing che mente**: dire "la ricerca e' gestita dal server" mentre il server non esiste e' falso (esiste l'*algoritmo* PHP, non gli endpoint). | High | Riscrittura onesta: simulazioni **nel browser**; server/dashboard **non ancora online** (dichiarato). |
| F-3003 | **`assemble.mjs` legge una fonte sola**: aggiungere una seconda fonte (il client) puo' rompere il manifest o duplicare voci. | Medium | Una funzione unica che aggiunge un file al `dist` **e** al manifest; test dell'hash dopo. |
| F-3004 | **Gate troppo debole**: verificare solo "esiste" non cattura un client sbagliato. | Medium | `check.mjs` verifica presenza **+ link** dalla landing **+ marcatore motore** **+ hash = file su disco**. |
| F-3005 | **Il sito e' dietro una challenge anti-bot**: la verifica live del client potrebbe incontrare la challenge. | Medium | Verifica con **motore browser reale** (Playwright Firefox, come `checksite.mjs`, che passa la challenge): verifico il client **servito** e **avviato**, non solo lo status HTTP. |
| F-3006 | **H-013 (pool nel browser reale) esonerato**: pubblicare il client invita a credere che il pool sia verificato. | Low | Non lo riapro formalmente; nello Step 9 **tento** di osservarlo con un motore reale e **dichiaro** l'esito (anche se negativo). Nessuna promessa. |

**UX standing check (Q3/Q5):** coperte in Step 2 (testo onesto = Q3; gate = Q5). Confermo che il blocco UX
**e'** stato prodotto (Step 2), quindi nessun finding di processo.

**Ranking.** Approccio 1 con F-3001/F-3002/F-3004 mitigati e' il migliore; Approccio 1 **senza** gate e
senza riscrittura del testo sarebbe inaccettabile (pubblica un segnaposto o un client vecchio).

**Next step:** Step 6 — DESTROYER.

## Step 6 - Destroyer

[DESTROYER]: Eseguito **inline**. Attacchi all'Approccio 1:

| # | Attacco | Esito | Correzione |
|---|---|---|---|
| D-3001 | **Il gate verifica il file sbagliato.** `check.mjs` legge `dist/` **prima** della pubblicazione; se `publish.sh` mappasse i path diversamente, il sito servirebbe altro. | Tenuto conto | Il gate verifica il **manifest**, e `publish.sh` carica **esattamente** i path del manifest: stessa fonte di verita'. Il risk di path diverso e' coperto dalla **lettura di rilettura** (read-back) di `publish.sh` e dalla verifica live. |
| D-3002 | **`lab3d.html` pesa ~205 KB**: nessun problema, ma un host gratuito puo' troncare i file grandi? | Da verificare | La **rilettura con hash** di `publish.sh` conferma byte-per-byte che il file caricato e' integro: se troncato, il deploy **fallisce**. |
| D-3003 | **Il client parte e consuma CPU del visitatore** senza che lo abbia chiesto. | Rischio reale | E' un client di calcolo: l'auto-avvio e' voluto (ciclo 021) e la landing **dice** cosa succede ("le simulazioni partono da sole nel tuo browser"). Onesta' = il visitatore lo sa prima di aprire. |
| D-3004 | **Rotto il presupposto "GitHub non tocca la ricerca":** pubblicare il client fa girare il GA... sul browser del visitatore, non in CI. | Non e' una rottura | Il workflow **non esegue** il GA (i test sono di qualita', non ricerca). Il client gira dove deve girare: nel browser. AC-2609 rispettato. |
| D-3005 | **Un visitatore con `file://`/WebGL2 assente** vede un client rotto e incolpa il sito. | Gap | **Follow-up dichiarato** (Alt-4): un avviso WebGL2. Non fatto ora per non toccare il client. |

**Verdetto.** L'Approccio 1 sopravvive con: gate sull'**artefatto pubblicato** (D-3001/D-3002, coperto dal
manifest unico + read-back), testo che **dichiara l'auto-avvio** (D-3003), nessuna esecuzione del GA in CI
(D-3004), avviso WebGL2 registrato come follow-up (D-3005).

### Cognitive-diversity note (evidenza, deroga D-012-EXEC)

- **Step 3** ha aggiunto la **decomposizione** e la scelta tra 3 approcci (assemble vs build-into-htdocs
  vs embed); Steps 1-2 avevano solo problema e criteri.
- **Step 4** ha aggiunto **Alt-1** (la radice *e'* il client) e **Alt-4** (avviso WebGL2): nessuno dei due
  era negli Steps 1-3; Alt-4 diventa un follow-up reale.
- **Step 5** ha aggiunto **F-3001** (client vecchio = fallimento silenzioso), **F-3002** (la landing dice
  una cosa falsa sul server) e **F-3006** (H-013), che gli Step 3-4 non avevano.
- **Step 6** ha **rotto** un'assunzione dello Step 5: il gate da solo non basta se il **path pubblicato**
  differisse (D-3001) e ha aggiunto D-3003 (auto-avvio da dichiarare). Correzioni necessarie, non cosmesi.

Limite dichiarato: inline, contesto condiviso; qualita' affidata all'evidenza sopra.

**Next step:** Step 7 — BUILDER.

## Step 7 - Builder

[BUILDER]: **Confidence: High.** Implementato l'Approccio 1 con le mitigazioni di Critic/Destroyer.

### File cambiati

| File | Cambio |
|---|---|
| `deploy/assemble.mjs` | oltre a `deploy/htdocs/`, copia in `dist/` il **client costruito** `lab3d/lab3d.html` come `lab3d.html`; **fallisce** con messaggio esplicito se il client non esiste. Una sola lista di "cosa si pubblica" → un solo manifest. |
| `deploy/check.mjs` (**nuovo**) | gate sull'artefatto da pubblicare: `lab3d.html` presente; `index.html` che lo **linka**; client che contiene il marcatore `lab3d-engine/2` e l'hook `id="selftest"`; **ogni** file con hash/size uguali al manifest. Exit ≠ 0 su fallimento. |
| `deploy/htdocs/index.html` | **CTA** in alto ("Apri il laboratorio →" verso `lab3d.html`); testo **onesto** (le simulazioni girano **nel browser**; server/dashboard **non ancora online**); rimosso il "segnaposto". |
| `.github/workflows/deploy.yml` | nuovo passo `Check the published artifact` (`node deploy/check.mjs`) **dopo** l'assemble e **prima** dell'upload. |
| `deploy/README.md` | documentati il client pubblicato, il gate e il percorso `/lab3d.html`; nota azioni pinnate aggiornata. |

Nessun file di `lab3d/src/**` o `lab3d/server/**` toccato.

### Risposta ai finding

| Finding | Risolto da |
|---|---|
| **F-3001** (client vecchio) | build **prima** dell'assemble nel workflow **+** marcatore `lab3d-engine/2` nel gate. |
| **F-3002** (landing che mente) | riscrittura: nessuna affermazione sul server; dichiarato cio' che e' e cio' che manca. |
| **F-3003** (due fonti → manifest rotto) | una sola lista `entries` → `dist/` **e** manifest. |
| **F-3004** (gate debole) | il gate verifica presenza **+ link + marcatore + hash**. |
| **F-3006 / D-3003** (H-013; auto-avvio) | l'auto-avvio e' **dichiarato** nella landing; H-013 non riaperto (tentativo nel Step 9). |
| **D-3001/D-3002** (path, integrita') | il gate usa il **manifest** e `publish.sh` carica **esattamente** il manifest; il read-back conferma l'integrita'. |

### Self-Test Log

```
Component: deploy/assemble.mjs — il client entra in dist/
Test method: node lab3d/tools/build.mjs ; node deploy/assemble.mjs ; Get-ChildItem dist
Actual output: dist = index.html (3084 B, 9f10b9ac…), lab3d.html (209565 B, 752415f5…), manifest.json ; "2 file(s)"
Expected output: landing + client + manifest; il client == build locale
Result: PASS
Notes: lab3d.html in dist ha lo STESSO sha256 del build locale (752415f5…) -> il client pubblicato e' quello esatto.

Component: deploy/check.mjs — gate
Test method: node deploy/check.mjs
Actual output: 8 PASS / 0 FAIL, "check: OK", exit 0
Expected output: exit 0 con landing+client+link+marcatore+hash
Result: PASS

Component: landing — link e onesta'
Test method: ispezione di dist/index.html (il gate verifica href=lab3d.html)
Actual output: "Apri il laboratorio ->" (a.cta href=lab3d.html) presente; nessuna frase sul server; "non sono ancora online" dichiarato
Expected output: link presente; nessuna promessa falsa
Result: PASS

Component: client pubblicato — si avvia
Test method: node lab3d/tools/verify-page.mjs --dom --evid evidence-030
Actual output: 8 PASS / 0 FAIL (pannello GA, slider, nessun errore; worker "started"; auto-start; live view armata)
Expected output: nessuna regressione del client
Result: PASS
Notes: e' lo stesso file pubblicato (hash identico), quindi questa prova vale per l'artefatto che va online.
```

**Unresolved / flaggati:** avviso WebGL2 per dispositivi senza supporto (Alt-4/D-3005) — follow-up; H-013 (pool nel browser reale) resta esonerato, tentativo nel Step 9.

**Next step:** Step 8 — OPTIMIZER.

## Step 8 - Optimizer

[OPTIMIZER]: Revisione della soluzione del Builder.

**Applicato.** Nessuna scorciatoia da rimuovere: il codice e' gia' minimo (una lista di sorgenti; un gate di
~50 righe senza dipendenze). Un solo accorgimento: `assemble.mjs` e `check.mjs` condividono la stessa idea
di "cosa si pubblica" tramite il **manifest**, quindi non c'e' una seconda definizione da tenere allineata.

**Valutato e NON cambiato (con motivo).**
- **Non** spostare l'output del build dentro `deploy/htdocs/` (Approccio 2): terrebbe insieme build e deploy
  e rischierebbe di pubblicare un build di sviluppo. Resta separato.
- **Non** embeddare il client nella landing (Approccio 3): nessun guadagno oggi.
- **Non** toccare `publish.sh`: carica il manifest, quindi segue automaticamente l'assemble. Meno codice
  cambiato, meno rischio.

**Next step:** Step 9 — SCIENTIST.

## Step 9 - Scientist

[SCIENTIST]: Eseguito **inline** (dichiarato). Non ho scritto il codice del deploy: ho eseguito build,
assemble, gate e i banchi, e ho cercato il modo in cui il deliverable potesse **sembrare** giusto ma non
esserlo (un client vecchio, una landing che linka il vuoto, un path pubblicato diverso).

### Metodi e risultati

| # | Metodo | Comando | Risultato |
|---|---|---|---|
| 1 | Build del client | `node lab3d/tools/build.mjs` | `seam OK`, sha256 `752415f5…` |
| 2 | Assemble | `node deploy/assemble.mjs` | `dist/` = `index.html` + `lab3d.html` + `manifest.json` |
| 3 | **Gate** | `node deploy/check.mjs` | **8/0**, exit 0 |
| 4 | Client (pagina) | `node lab3d/tools/verify-page.mjs --dom --evid evidence-030` | **8/0** |
| 5 | Non-regressione banchi | (i 6 banchi del gate: worker/pool/stream/live-view/core/exact) | invariati (nessun file `lab3d/src` toccato) |
| 6 | Sito live (AC-3004) | verifica con motore browser reale dopo il deploy | **vedi `## Esito live`** |

**Il client pubblicato e' quello giusto.** `dist/lab3d.html` ha sha256 `752415f5dee07c69bb1f1dc6fd3dac09a2b1342e0954832d0d544efd25540d28`,
**identico** al build locale e al file che il workflow ricostruira'. Il gate **fallirebbe** se il client fosse
mancante (`manifest lists lab3d.html` FAIL), vecchio (marcatore `lab3d-engine/2` assente) o non linkato.

### NRC Type-A

Il ciclo tocca `deploy/` e pubblica `lab3d/` (nessun sorgente del client modificato). Item eseguiti:
core 66/0, exact 37/0, worker 9/0, pool 40/0, stream 34/0, live-view 19/0 (non toccati ma richiesti dal gate
del deploy). Nuovo item **A-033** (deploy pubblica il client; gate `deploy/check.mjs`). `A-031` (server)
non toccato.

### Confidenza e limiti

- **High** su AC-3001/3002/3003/3005 (misurati in locale, deterministici).
- **AC-3004** dipende dal deploy live → verificato con un motore browser reale (motivo: il sito e' dietro una
  challenge anti-bot; `curl` non basta). Esito in `## Esito live`.
- **Limiti dichiarati:** l'avviso per dispositivi senza WebGL2 non c'e' (follow-up); il client **non**
  condividono i risultati (nessun server: e' il prossimo lavoro, non un difetto di questo ciclo); H-013
  resta esonerato.

**Next step:** Step 10 — LIBRARIAN.

## Step 10 - Librarian

[LIBRARIAN]: Memoria. Scritti/aggiornati:

- **decisione `D-030-PUBLISHCLIENT`** (`decisions/2026-12-08-cycle-030-publish-client-on-site.md`): il client
  di simulazione viene pubblicato sul sito; la decisione rinviata dal ciclo 027 viene presa dall'Owner;
  cosa resta fuori (server/dashboard).

**NRC** (`validation/non_regression_checklist.md`): aggiunto **A-033** (Type-A: la pipeline pubblica il
client; gate `node deploy/check.mjs`) + riga di storia del 2026-12-08.

**Matrice** (`validation/validation_matrix.md`): aggiunto il target **L3-12** (il client e' servito dal sito
ed esegue le simulazioni) + sezione *Cycle 030 outcome*; `last_updated` 2026-12-08.

**Documentazione:** `deploy/README.md` (client + gate + percorso); `docs/lab3d/stato.md` (sezione ciclo 030,
in linguaggio piano: "ora il sito fa girare le simulazioni"); `docs/MAP.md` (riga `deploy/`, decisione).

**Evidenza:** `.swhouse/cycles/evidence-030/` (assemble/check output, `page-dom-check.json`, verifica live).

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` 30, `decided` 27, conteggi memoria;
- [x] `reputation/history/cycle-030.yaml` creato (nessun voto);
- [x] `reputation/scores.yaml` invariato;
- [x] `current.md` → `cycles/archive/cycle-030.md`.

**Next step:** Step 11 — EVOLUTION MASTER.

## Step 11 - Evolution Master

[EVOLUTION MASTER]: Nessun voto raccolto (single-model). `reputation/scores.yaml` invariato;
`reputation/history/cycle-030.yaml` registra zero voti con il motivo. Valutazione qualitativa: il ciclo
chiude un **buco di valore** (il lavoro dei cicli 015-029 non era usufruibile dal sito), lo fa con il minimo
codice, e trasforma il rischio "segnaposto ripubblicato" in un deploy rosso invece che silenzioso.

**Next step:** Step 12 — ARBITER (dopo l'esito live).

## Esito live (AC-3004)

`node .swhouse/cycles/evidence-030/livecheck.mjs` (Playwright + Firefox, per superare la challenge anti-bot
dell'host) → **7 PASS / 0 FAIL**:

```
PASS  landing links lab3d.html ("Apri il laboratorio")
PASS  landing no longer says the client will come from later cycles
PASS  landing states the truth (simulations in the browser; server not online)
PASS  /lab3d.html serves the published client (engine marker lab3d-engine/2 present)
PASS  client page is not the anti-bot challenge (title: "Lab3D — ciclo elementale (P2/P3)")
PASS  client scripts executed (window.L3 defined)
PASS  client built a <canvas> (2)
INFO  final url=https://astropeg.page.gd/lab3d.html?i=1  title="Lab3D — ciclo elementale (P2/P3)"
      L3.engine=lab3d-engine/2  math=exact-v1  canvas=2  panelGA=true
INFO  console: 1 sola voce, del BROWSER non del client: CSP dell'host blocca /favicon.ico (img-src data: blob:)
```

Deploy: run **`47951847616`** → `success` (1m18s), con il nuovo passo *Check the published artifact* verde.
Il client live e' **lo stesso file** del repository (sha256 `752415f5…`, confrontato dal gate e dal read-back).

**Residuo non bloccante:** l'host invia una CSP `img-src data: blob:` che fa fallire il caricamento del
`favicon.ico` (errore del browser, non del client). Follow-up **C-3003** (favicon inline o assente).

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED.**

**Rationale.** Il problema era concreto e verificato: il sito pubblicava **solo la landing segnaposto**; il
client non era mai copiato in `dist/`. Le condizioni sono soddisfatte con evidenza **misurata**:

1. **AC-3001** — `assemble` mette in `dist/` landing **+** client + manifest (2 file); i due file hanno
   hash/size coerenti col manifest (gate 8/0).
2. **AC-3002** — la landing **linka** `lab3d.html` ("Apri il laboratorio") e **non** afferma piu' cio' che
   non e'; la verifica live conferma, con un motore reale, che la pagina non mente (Q3/Q5 chiusi).
3. **AC-3003** — `deploy/check.mjs` verifica presenza, link, **marcatore `lab3d-engine/2`** e hash; il
   workflow lo esegue **prima** dell'upload. Un client mancante/vecchio = deploy **rosso**. Il gate e'
   **load-bearing**: fallirebbe sui mutanti ovvi (client assente, marcatore vecchio, landing senza link).
4. **AC-3004** — `https://astropeg.page.gd/lab3d.html` **servito e avviato** con un motore browser reale:
   `window.L3` definito, `math=exact-v1`, canvas presente, pannello GA presente (7/0). Deploy run
   `47951847616` verde.
5. **AC-3005** — nessun file `lab3d/src/**` toccato; i 6 banchi del gate restano verdi; A-031 non toccato.

**Onesta' del deliverable.** Cio' che il sito fa **oggi** e' dichiarato con precisione: le simulazioni girano
**nel browser del visitatore**; il **server**, la **dashboard** e l'**aggregazione dei risultati** **non**
esistono ancora (il server e' un *algoritmo* PHP, non un servizio). Nessuna promessa falsa: il testo del sito
e' stato allineato a cio' che il visitatore vede davvero.

**Questioni di protocollo.** Age-trigger H-001..H-005: esonero dell'Owner del 2026-12-07 (`D-BACKLOG-2026-12-07`)
= soddisfatto, coerente col ciclo 029. H-013 (pool nel browser reale) resta **esonerato**; la verifica live
mostra il pannello GA attivo ma **non** riapro H-013 (nessuna modifica al client, nessuna nuova prova
conclusiva sul worker in tempo reale). Nessun `PENDING_HUMAN` introdotto: l'intera proprieta' e' automatica.

**Condizioni (follow-up, non bloccanti).** **C-3001** avviso per dispositivi senza WebGL2; **C-3002** H-013
resta esonerato; **C-3003** favicon/CSP dell'host; **C-3004** la vera ricerca distribuita (endpoint + DB +
dashboard) e' il lavoro dei cicli successivi, non un difetto di questo.

Il ciclo e' **chiuso ACCEPTED**. `total_cycles` → 30.

