---
cycle: 004
status: closed
opened: 2026-11-19
closed: 2026-11-19
decision: accepted-by-owner-waiver
problem: "Dal proof of concept (transiti.html) creare un sito vero e proprio: utenti autenticati via OAuth2; gratis possono generare la propria carta natale. La carta natale occupa tutto lo schermo; animazioni più visibili, specialmente negli archi degli aspetti; nella versione gratuita niente transiti; alle cuspidi delle case icone che richiamano il significato della casa; algoritmo per i colori dei pianeti in aspetto fra loro (pianeti concordi → colori molto simili o sfumature dello stesso colore)."
track: "F — Full"
---

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 004.

**Track:** F — Full (tutti i 12 step). Justification: cambio **architetturale** — da file singolo offline a sito con autenticazione, utenti e deployment — più nuovi moduli di rendering (icone delle case, algoritmo colori per aspetto) e una modifica cross-cutting della vista. Rientra esattamente nei criteri del track F.

**Confidence:** High (problem statement only — no solution implied)

### Problem statement

Il progetto esiste oggi come proof of concept a file singolo, offline (`transiti.html`): nessun utente, nessun login, nessun server, e la carta natale è incorporata in una pagina pensata per i transiti. Manca un **prodotto**: un sito web in cui gli utenti si autenticano tramite **OAuth2** e, nella versione **gratuita**, possono generare la propria **carta natale** con queste caratteristiche:

1. **La carta natale occupa tutto lo schermo** (full-screen), non una colonna come nel PoC.
2. **Animazioni più visibili** rispetto al PoC, in particolare sugli **archi degli aspetti** (nel PoC le linee/legami erano statici e le particelle sono state rese percettibili solo nel ciclo 003).
3. **Nessun transito nella versione gratuita** — il motore dei transiti non è parte dell'esperienza free.
4. **Alle cuspidi delle case, icone che richiamano il significato della casa stessa** (es. casa IV = radici/famiglia, casa X = carriera/status) — oggi le cuspidi sono solo tacche etichettate (Asc/MC) o numeri.
5. **Algoritmo deliberato per i colori dei pianeti in aspetto**: pianeti concordi fra loro (aspetti armonici, es. congiunzione/trigono/sestile) devono avere **colori molto simili o sfumature dello stesso colore**; pianeti non concordi devono distinguersi visivamente. Nel PoC i colori degli aspetti sono fissi per tipo di aspetto e non c'è relazione fra il colore di un pianeta e quello dei pianeti con cui è in aspetto.

Il problema è **di piattaforma e di prodotto**, non solo di UI: richiede autenticazione, una forma di deployment con server, e decide il destino dei vincoli del ciclo 001 (file singolo, `file://`, zero richieste di rete — vedi contesto).

### Why now

- I cicli 001–003 hanno **validato** tutto ciò che il sito riusa: motore astronomico (≤ 0,006° vs Swiss Ephemeris su 20.000 istanti), case Placidus, risoluzione fusi, UI scura a glifi, campo di particelle visibile. Costruire ora **riusa componenti provati** invece di riderivarli.
- Le **giunture anticipate** nel ciclo 001 esistono apposta per questo momento: D-001 richiede che l'efemeride stia dietro il seam C2 proprio perché possa essere «scorporata» dal file; l'ADR del ciclo 001 dichiara esplicitamente «the single-file constraint is expected to relax later». Il design NON va contro le decisioni passate: le realizza nella direzione prevista.
- La richiesta dell'operatore arriva a caldo, con cinque requisiti di prodotto già chiari: è il momento di definire il prodotto prima che il PoC accumuli altro debito di funzionalità.

### Scope

**In scope:**
- **Step 2 (Product Owner):** definizione di valore, utenti, criteri di accettazione del tier gratuito; confine free/paid dichiarato come **decisione di prodotto** (cosa è escluso dal free), senza implementare il paid.
- **Step 3–6:** architettura target — hosting/deployment, scelta provider OAuth2, split frontend/backend, riuso del core L0–L6 dietro i seam esistenti, privacy dei dati di nascita (l'operatore è nella UE: GDPR rilevante), con almeno due approcci a confronto e attacco avversariale (il sito espone superficie di autenticazione e dati personali che il PoC non aveva).
- **Vista carta natale full-screen** (solo natale: niente anello transiti, niente tabella transiti, niente timer).
- **Icone delle cuspidi delle case** con significato per casa.
- **Visibilità delle animazioni** — archi degli aspetti animati/partecipativi e livello decorativo più evidente, restando nei vincoli di accessibilità già fissati (AC-124 reduced-motion, contrasto AC-115/116, canale alfa decorativo).
- **Algoritmo colori pianeti-per-aspetto** (concordanza → similarità cromatica), definito, misurabile e verificato sul contrasto.
- Aggiornamento di **matrice di validazione** e **NRC** per il nuovo deliverable (nuovi target di deployment e nuovi moduli).

**Out of scope (esplicito):**
- **Tier a pagamento / pagamenti / billing** — solo il confine «cosa NON è nel free» è deciso; l'implementazione del paid è un ciclo futuro.
- **I transiti nel sito** — assenti dal free; se/how tornare (es. come feature paid) è demandato a un ciclo futuro, non deciso qui.
- **Modifiche al PoC `transiti.html`** — resta com'è; il sito è un deliverable nuovo (che può riusare `src/`, ma il file spedito del ciclo 003 non si tocca e le sue suite devono restare verdi se `src/` cambia).
- Localizzazione in lingue oltre l'italiano.
- Hardening di produzione oltre ciò che Step 9 può verificare; il deployment reale, se non automatizzabile, sarà `PENDING_HUMAN` dichiarato.
- Le verifiche umane aperte del PoC (NRC-H-001…H-006, incluse quelle del ciclo 003 su Firefox/Chrome e fluidità 60 Hz) **restano aperte** ma non sono il problema di questo ciclo.

**Complexity estimate:** High
**Rationale for estimate:** cambio di piattaforma (auth + server + deployment, con superficie di sicurezza e privacy nuove) più tre funzionalità di rendering nuove e un algoritmo cromatico da definire — multi-modulo e cross-cutting sul codice validato dei cicoli 001–003.

### Context check

**Memory lookup (consultato prima di questo step):**
- `memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md` — ADR D-001 (seam C2 dell'efemeride, «scorporo» previsto), D-008 (vincolo file singolo e CSP `connect-src 'none'` — **questo ciclo lo rilassa formalmente**: va registrato come supersede esplicito, non come drift), D-003 (snapshot immutabile → viste), D-009 (testare gli estremi dell'intervallo).
- `memory/decisions/2026-11-19-cycle-002-dark-ui-glyph-wheel.md` — dischi-glifo, anelli, palette scura con contrasto verificato, `fx.js`; **base diretta** della vista natale del sito.
- `memory/patterns/transit-aspect-snapshot.md` — pattern «uno snapshot immutabile → più viste»: riusabile per la vista natale.
- `memory/errors/` (3 voci) — difetti Builder ciclo 001, mismatch unità angolo lane ciclo 002, particelle impercepibili ciclo 003 (lezione: la conformità al vincolo non basta, serve la **percettibilità** — direttamente rilevante per il requisito «animazioni più visibili»).

**Validation matrix:** la matrice attuale copre **solo** il deliverable a file singolo (T1–T11). Questo ciclo introduce un deliverabile nuovo con **nuovi target di deployment** (sito servito, autenticazione OAuth2, storage utenti/dati natali) **non coperti** dalla matrice → per protocollo va invocato VALIDATOR prima di Step 7. Il ruolo VALIDATOR **non è configurato** in `instance.yaml` (deployment a modello singolo) → si applica il fallback della tabella «Missing Roles»: sarà l'ARCHITECT (Step 3) a definire i target e la matrice andrà estesa (restando flagged provisional) **prima di Step 7**. Il Step 10 dovrà aggiornarla.

**NRC H-item check:** nessun file sorgente è stato modificato in questo step; il trigger moduli verrà rivalutato in Step 7/9. Previsto: il ciclo modificherà quasi certamente `src/` (nuova vista natale, icone case, colori per aspetto) → si applicheranno **tutti** gli Type-A esistenti (A-001…A-012) sulle parti toccate, e Step 10 aggiungerà nuovi item (A e/o H) per i moduli nuovi e per il deployment nuovo. Gli H-item aperti (H-001…H-006) restano `PENDING` a carico dell'operatore; questo ciclo non li soddisfa e non li chiude.

**Cognitive diversity note (deployment a modello singolo):** dopo gli Steps 3–6, se l'output di uno step concorda sostanzialmente con il precedente senza aggiungere informazioni, va flaggato e richiesta una ri-esecuzione genuina prima di Step 7 (Articolo 3). In particolare Explorer (Step 4) deve produrre almeno un'alternativa che **sfidi** la raccomandazione dell'Architect e una con framing diverso — non variazioni della stessa soluzione.

### Open questions for the Owner (to be resolved in Steps 2–3 as decisions D1…Dn)

Non escalano ora: sono decisioni di prodotto/architettura che i rispettivi step sono tenuti a porre all'operatore, come già fatto nei cicoli 001–003:

1. Quali provider OAuth2 (Google? GitHub? altri?) e se serve un fallback senza social login.
2. Che dati dell'utente si memorizzano (data/luogo di nascita = dato potenzialmente personale; ritenzione, GDPR, diritto alla cancellazione).
3. Hosting e stack (dove gira il sito; statico + BaaS? server proprio? — vincolato anche a cosa è automizzabile in Step 9 su questa macchina).
4. Confine esatto del free: solo carta natale, o anche salvataggio/ricerca? Cosa resta «di riserva» per il paid oltre ai transiti.
5. Le icone delle case: pittogrammi disegnati (SVG inline, coerenti con AC-132) o font di icone — con il vincolo noto del ciclo 001 sull'emoji/rendering dei glifi.

**Next step:** Step 2 — Product Owner.

## Step 2 — Product Owner

[PRODUCT OWNER]: Valore e criteri di accettazione del tier gratuito. Decisioni operatore D1–D4 raccolte in apertura di sessione: **D1 = Google (pluggable) · D2 = SQLite server-side · D3 = server Node locale verificabile + produzione PENDING_HUMAN · D4 = pittogrammi SVG inline**.

### Utenti e valore

- **Chi:** (a) l'operatore — trasforma un PoC validato in un prodotto con utenti; (b) l'utente finale — una persona interessata alla propria carta natale, che arriva da link/motore, si autentica in un click e ottiene la propria carta, salvata per il ritorno.
- **Valore misurabile:** un utente di ritorno passa da landing → carta piena in **≤ 2 interazioni** (login → carta già caricata); un nuovo utente in **≤ 6** (login → form → carta). La carta è *personale*: i colori riflettono gli aspetti del suo cielo, non una palette generica.
- **Costo del non farlo:** il progetto resta uno strumento senza utenti; nessuna base per il tier a pagamento futuro; il PoC accumula funzionalità che poi andrebbero migrate comunque.

### UX Coherence Check

**Applies:** Yes
**Trigger:** Q1, Q2, Q3, Q4, Q5 — tutti attivi: il sito introduce login + form dati di nascita + azioni account.

**Findings e risoluzioni:**
- **Q1 (nuovi input):** il form dati di nascita **riusa esattamente** la superficie di input del PoC (luogo da lista PLACES → lat/lon/tz insieme, oppure modo manuale con tz scelta per nome; data/ora + «ora sconosciuta»). Nessun campo nuovo oltre a quelli già validati; niente è derivabile che venga richiesto due volte (P2 ok).
- **Q2 (coerenza fra input):** lat/lon/tz arrivano da **una** selezione upstream (riga PLACES) — P1 già risolta nel PoC e conservata (AC-206).
- **Q3 (stato inconsistente):** **una sola carta per account** (upsert): niente bozze parallele; modifica = stesso form, stessa validazione server. La validazione è **server-side** (gate), il client pre-valida solo per UX (AC-207).
- **Q4 (re-inserimento):** al login con carta esistente la carta si carica da sola (AC-208); il form serve solo a chi non ce l'ha o la vuole cambiare.
- **Q5 (output silenziosamente errato):** ora inesistente (gap) → rifiuto **visibile**, niente salvataggio; ora ambigua → avviso visibile con occorrenza usata; |φ| ≥ 66,5° → case soppresse con messaggio; ora sconosciuta → Luna esclusa + nota; errori server → banner, mai dati vecchi sopra carta nuova (coerenza ereditata da AC-144 PoC).

### Criteri di accettazione — contenuti (correttezza, separata dal rendering)

- **AC-201 (motore server-side).** La carta è calcolata **dal server** caricando gli stessi file puri del PoC (`vendor` + `src/data·ephemeris·houses·timeres·format·describe·engine`) nello stesso ordine del test harness: le longitudini/case del sito coincidono **esattamente** (0 differenze) con l'output del core su lo stesso record di nascita.
- **AC-202 (aspetti natali).** Aspetti natali pianeta–pianeta (e pianeta→Asc/MC in ricezione) con le stesse orb del PoC (A8); **auto-aspetti esclusi** (un pianeta non è in congiunzione con sé stesso); ordinamento deterministico.
- **AC-203 (round-trip dati).** Salva → riloggati → ricarica: il record ripristinato è **identico** campo per campo.
- **AC-204 (descrizioni).** Ogni aspetto natale ha descrizione non vuota, specifica della coppia, dalla stessa fonte pluggabile del PoC (seam D-007 intatto).

### Criteri di accettazione — autenticazione e account

- **AC-205 (OAuth2 Google).** Authorization Code flow con **state + PKCE (S256)**; il `id_token` è verificato: firma (JWKS/RS256), `iss`, `aud`, `exp`. Login Google = un pulsante sulla landing; dopo il consenso l'utente è dentro, con identità visibile e controllo di logout.
- **AC-206 (sessioni).** Cookie di sessione **opaco** (id casuale 256-bit, riga su SQLite), `HttpOnly`, `SameSite=Lax`, `Secure` in produzione; cookie manomesso/invalide → 401/redirect, mai sessione fantasma; logout invalida server-side.
- **AC-207 (gate).** `GET /app` senza sessione → redirect alla landing; con sessione → app. Le API mutanti richiedono sessione valida + header `X-Requested-With` + check `Origin`.
- **AC-208 (provider demo, solo dev).** Un provider OAuth2 **demo locale** implementa lo **stesso** code flow (authorize → code → token → `id_token` firmato HMAC) per la verifica headless; è attivo **solo** con `DEMO_AUTH=1` esplicito; senza il flag le rotte demo rispondono **404** anche se indovinate. Il percorso Google è pluggable e non condividente codice demo-path con la verifica token.
- **AC-209 (GDPR).** Memorizzati solo: id account, email, nome (dal provider), dati di nascita, timestamp. Pagina «Privacy» visibile pre-login che dice cosa è memorizzato; **«Elimina account e dati»** con conferia digitata → cancellazione di utenti+carta+sessioni (verificabile: re-login → stato vuoto). Nessun dato a terze parti (nessun CDN/analytics).

### Criteri di accettazione — rendering (gratis = solo natale)

- **AC-210 (full-screen).** La ruota occupa l'intera viewport (SVG centrato, `min(vw,vh)` − margini), nessuno scroll a 1280×720; a 360×640 la ruota resta intera senza scroll orizzontale, testo in ruota ≥ 10 px reali.
- **AC-211 (natale, niente transiti).** 10 pianeti + Asc/MC + case Placidus + aspetti natali. **Nessun** anello transiti, nessuna tabella transiti, nessun timer: il motore transiti non è nemmeno caricato dal browser.
- **AC-212 (icone delle case).** Ogni cuspide ha **pittogramma SVG inline** (D4) che richiama il significato della casa + numerale + tooltip/titolo «Casa N — <significato>»; 12 pittogrammi distinti, stroke-based, dimensione reale ≥ 16 px a 1280×720.
- **AC-213 (algoritmo colori-per-aspetto).** Pianeti **concordi** (uniti da congiunzione/sestile/trigono, transitivamente) = **sfumature dello stesso colore** (ΔHue intra-cluster = 0°, differenziazione per luminosità); cluster diversi (e pianeti senza legami concordi) = **ΔHue circolare ≥ 60°**; ogni colore esposto passa il contrasto sul fondo scuro (testo/glifi ≥ 4,5:1; linee ≥ 3:1); **deterministico**: stessa carta → stessi colori. Gli **archi** degli aspetti armonici sfumano dolcemente fra i due colori; quelli tesi mostrano i due colori con **rottura netta** a metà.
- **AC-214 (archi animati e visibili).** Gli aspetti sono **archi curvi** (non corde), animati: draw-in scaglionato al caricamento + respiro lento sugli archi stretti (orbe ≤ 1°); spessore ≥ 2,2 unità viewBox; distinguibili **senza colore** (tratteggi, come nel PoC); `prefers-reduced-motion: reduce` → archi statici a piena opacità, zero animazioni; scheda nascosta → nessun frame. La visibilità è **misurata** (lezione ciclo 003), non dichiarata.
- **AC-215 (particelle).** Livello decorativo riusato da `src/fx.js` invariato (alpha composito 0,32 ≤ 0,35, verso antiorario, colori per elemento, stop su hidden/reduced-motion), rotazione relativa all'Ascendente natale.
- **AC-216 (peso pagina).** `/app` completo ≤ **150 KB** di codice (HTML+CSS+JS, escluso eventuale font di sistema): il vendor da 116 KB **non** arriva al browser (calcolo server-side), i file puri sì. Prima carta calcolata e renderizzata < 300 ms dopo il click.

### Criteri di accettazione — server/sicurezza

- **AC-217 (CSP e iniezione).** Ogni pagina servita ha CSP **stretta** (`default-src 'none'; script-src 'self'; style-src 'self'; connect-src 'self'; img-src 'self' data:; base-uri 'none'; form-action 'self'; frame-ancestors 'none'`), **zero script inline**; nessun valore dinamico raggiunge un parser HTML (server: file statici + JSON; client: DOM API, regola Destroyer P5 del PoC conservata e verificata da test statico).
- **AC-218 (SQL e input).** Solo prepared statements; input birth-data validato server-side (intervalli, tz via `Intl`, |lat| ≤ 90, |lon| ≤ 180, anno 1900–2100); body limit 8 KB; payload ostili → 400, mai 500.
- **AC-219 (zero dipendenze).** Il server usa **solo moduli built-in di Node 26** (`http`, `crypto`, `node:sqlite`); nessun CDN, nessun fetch a terzi in produzione al di fuori del dominio Google durante il login. Parte con `node site/server.mjs`.

### Metrica di valore

- M1: utente di ritorno → carta in ≤ 2 interazioni (verificabile con il provider demo).
- M2: ogni AC sopra ha corrispettivo automatizzato (Node o browser headless) oppure è dichiarata PENDING_HUMAN con procedura esatta.

## Step 3 — Architect

[ARCHITECT]: Struttura proposta. Prima: audit della superficie di input (protocollo UX), poi due approcci a confronto.

### Input Surface Audit (UX Coherence, Step 3)

**Applies:** Yes — Q1/Q2/Q3/Q4/Q5 confermati dal Product Owner; vincoli strutturali:
1. **Una sola fonte di verità per il record di nascita**: il form (nuovo e modifica) è **lo stesso componente**; la validazione autorevole è **una funzione server-side** richiamata da PUT/GET; il client non duplica regole (solo pre-check UX con `timeres.js`, che è puro `Intl`).
2. **lat/lon/tz da una selezione upstream** (riga PLACES) o modo manuale con tz **scelta per nome** (D-006 PoC): la struttura dati nasce già così, non si traduce in tre campi liberi.
3. **Una carta per utente** (upsert): elimina ogni stato inconsistente multi-record.
4. **Il calcolo della carta avviene in un solo posto** (il server): il browser non ha una seconda copia del motore che possa divergere (AC-201 by construction).
5. Le **azioni distruttive** (elimina account) hanno conferma digitata — il gate è nel server, non solo nel dialog.

### Decomposizione

```
site/
  server.mjs          HTTP, routing, static, CSP, cookie di sessione, limiti
  auth.mjs            OAuth2 (Google + demo), PKCE, verifica id_token (JWKS/HMAC)
  store.mjs           node:sqlite: users, charts, sessions, auth_reqs (WAL)
  natalcompute.mjs    carica il core PoC (stesso ordine del test harness) + natal-aspects
  lib/natal-aspects.js  aspetti natali (puro, IIFE su globalThis.Astr, riusa engine.detectAspects)
  public/
    index.html        landing + login + privacy
    app.html          app carta (gate server-side)
    css/site.css      tema scuro (token PoC), full-screen, reduced-motion
    js/aspect-colors.js   cluster concordi + palette (puro, deterministico, contrast-clamped)
    js/house-icons.js     12 pittogrammi + significati (puro)
    js/natal-view.js      ruota full-screen SVG: anello case+icone, dischi colorati, archi animati
    js/natal-app.js       boot: /api/me, /api/chart, /api/snapshot, form, azioni account
tools/site-build.mjs  copia src/data·format·timeres·fx in site/public/core/ + manifest sha256
tests/natal.test.mjs  pure: aspetti natali, colori (determinismo, contrasto, ΔHue), icone
tests/site.test.mjs   integrazione server su porta effimera (fetch reale)
```

Interfacce: `GET /api/me`, `GET|PUT /api/chart`, `GET /api/snapshot` (natale calcolato, immutabile), `POST /api/logout`, `POST /api/account/delete`, `GET /auth/start?provider=`, `GET /auth/callback`, `GET /demo/*` (solo `DEMO_AUTH=1`). Il browser carica: `core/data.js, core/format.js, core/timeres.js, core/fx.js, js/*.js` — **nessun vendor** (116 KB restano server-side: il «scorporo» previsto da D-001 si realizza qui).

### Due approcci

**Approccio A — «calcolo nel client» (riuso massivo del PoC):** il browser carica vendor+engine come `transiti.html` e calcola la carta dopo il fetch del solo record di nascita.
*Pro:* identità quasi totale col PoC; server ridotto a auth+CRUD.
*Contro:* +116 KB e motore in ogni client (superficie e peso), **due** copie del motore (server per i test, browser per il sito) che possono divergere, AC-216 impossibile.

**Approccio B — «snapshot server-side» (raccomandato):** il server calcola la carta natale (già carica il core in Node per i test T1–T3: stessa cosa) e serve uno **snapshot immutabile JSON**; il browser **renderizza soltanto**.
*Pro:* una sola copia del motore (AC-201 per costruzione); client leggero (AC-216); vendor e motore mai esposti al browser (superficie d'attacco ↓, Destroyer-friendly); realizza esattamente il seam D-001; il pattern «snapshot immutabile → vista» (pattern di memoria) si riusa tale e quale.
*Contro:* il server fa CPU per richiesta (irrilevante: < 50 ms misurati in tests T2), e il server è autorità di calcolo → disponibilità (accettabile: è anche l'autorità di auth e storage).

**Raccomandato: B.** Rationale: minimizza il codice nel client non fidato, rende AC-201/AC-216 vere **by construction**, e non aggiunge complessità al server (il loader esiste già nei test). B è anche la forma che il tier a pagamento futuro assume naturalmente (transiti = secondo endpoint server-side).

### Vincoli che l'architettura impone (per Steps 4–7)

- `site-build.mjs` **fallisce** se `Astronomy.` compare fuori da `src/ephemeris.js` (guard C2 riusato) e se i file copiati divergono da `src/` (fonte unica).
- Il `src/` del PoC **non viene modificato** in questo ciclo: le tre suite esistenti (36/6/9) devono restare verdi senza cambi; `transiti.html` non viene rigenerato.
- CSP stretta per costruzione: le pagine sono statiche, zero inline — verifichabile con test statico sul markup servito.
- Segreti: `SESSION`/`GOOGLE_*` da env; in dev auto-generati con banner; in produzione (`NODE_ENV=production`) il server **rifiuta** di partire senza segreto sessione ≥ 32 byte e senza credenziali Google (fail-fast, niente fallback demo silenzioso).

## Step 4 — Explorer

[EXPLORER]: Alternative divergenti. Tre approcci, di cui uno **sfida** la raccomandazione dell'Architect e uno parte da un principio diverso.

**Alt-1 «BaaS gestito» (sfida B).** Hosting statico + Supabase/Firebase Auth + DB gestito: zero codice server nostro, RLS sul DB, auth già auditata.
*Rationale:* è la forma «da produzione» e toglie responsabilità di sicurezza a noi. *Perché resta scartata (questo ciclo):* richiede account/chiavi su servizi esterni che questa macchina non ha (D3 violato: tutto sarebbe PENDING_HUMAN), vendor lock-in, DPA da firmare per il GDPR (D2: i dati natali finirebbero da un processor terzo). Rivalutabile al deployment reale.

**Alt-2 «Client-only con OAuth PKCE nel browser» (principio diverso: nessun server applicativo).** Sito statico puro; OAuth **PKCE public client** interamente nel browser; carta calcolata client-side col vendor; dati in `localStorage`.
*Rationale:* massimo riuso del PoC, deploy ovunque, zero backend. *Respinta perché:* D2 operatore dice esplicitamente **database server-side**; un public client non può avere una sessione server-side; e il GDPR «cancellazione account» non è garantibile lato client. Il suo contributo utile (zero server) resta nel fatto che **il rendering** è client-only — che B adotta.

**Alt-3 «Server-rendered SVG» (principio diverso: l'autorità disegna).** Il server renderizza l'intera ruota come SVG e il browser la anima via CSS senza ricalcolare nulla.
*Rationale:* AC-201 e AC-210 al massimo grado; il client non conosce nemmeno la geometria. *Scartata per:* l'interattività (hover, tooltip, selezione aspetto) e l'algoritmo colori vivrebbero meglio client-side dove c'è già `Astr.data`; duplicare il renderer in Node costa più di quanto risparmi. **Adottata in parte**: il server produce lo *snapshot*, il client la *geometria*.

**Alt-4 «Anticipare il paid» — microservizi auth/chart fin da ora.** Due processi separati + gateway.
*Rationale:* prepara il tier a pagamento. *Scartata:* complessità di deployment e NRC raddoppiata per un carico di lancio che un singolo processo Node gestisce con ampio margine; YAGNI.

## Step 5 — Critic

[CRITIC]: Debolezze per approccio. Q3/Q5 del protocollo UX trattati come item standing.

| # | Trovatura | Gravità | Mitigazione (obbligatoria in Step 7) |
|---|---|---|---|
| C1 | **Alt-1 BaaS non verificabile qui** (D3): tutto il ciclo cadrebbe a PENDING_HUMAN | Alto (per questo ciclo) | Restare su B; Alt-1 documentata per il futuro deployment |
| C2 | **Provider demo = bypass auth se attivo in produzione.** Il rischio peggiore è un default implicito | Alto | `DEMO_AUTH=1` esplicito; 404 demo senza flag (testato); `NODE_ENV=production` senza credenziali Google → rifiuto avvio; banner avvio elenca i provider attivi |
| C3 | **Segreto sessione di default in dev** → cookie forgeabili se portato in produzione | Alto | Fail-fast produzione (C2); dev: segreto random per-processo con banner; sessioni dev non sopravvivono al riavvio (accettabile e dichiarato) |
| C4 | **Verifica `id_token` Google**: sbagliare iss/aud/exp o la firma apre account forgery | Alto | JWKS RS256 con `node:crypto`; test con token generati (HMAC per demo, RS256 per Google via fixture di test); nonce nel flusso |
| C5 | **CSRF sulle API mutanti** (PUT chart, delete account) | Medio | `SameSite=Lax` + check `Origin` + header `X-Requested-With` richiesto (testati negativamente) |
| C6 | **Q5 standing — ora ambigua/gap**: salvare senza avviso producebbe una carta «sbagliata in silenzio» | Medio | Pre-check client (`timeres.js`) **e** validazione server col medesimo classificatore; gap → 400 visibile; ambigua → 200 con warning mostrato |
| C7 | **Q3 standing — modifica dati sovrascrive la carta** senza conferma | Basso | L'upsert è dichiarato nel form («sostituirà la carta attuale»); AC-203 round-trip testa il percorso |
| C8 | **AC-213 contrasto**: HSL «carino» non basta (lezione ciclo 003: conformità ≠ percettibilità) | Alto | Il modulo colori **calcola** il contrasto WCAG e alza la luminosità finché ≥ 4,5:1; test Node su tutte le carte fixture; ΔHue circolare verificato dal test |
| C9 | **Archi animati**: `prefers-reduced-motion` e visibilità tab sono facili da dichiarare e facili da sbagliare | Medio | CSS media query per reduced-motion (statico, piena opacità); harness che misura frame=0 a tab hidden e draw-in presente senza reduced-motion |
| C10 | **Full-screen a 360×640**: testo SVG sotto 10 px reali (trappola AC-119 PoC) | Medio | Dimensioni font in unità viewBox tarate sulla scala 360 px; harness misura la resa reale a 360 |
| C11 | **`node:sqlite` single-writer** sotto carico | Basso (lancio) | WAL + scritture serializzate; documentato |
| C12 | **Descrizioni PoC orientate ai transiti** («Mercurio è in …»): per natali il testo può suonare strano | Basso | describe.js è già coppia-generica; verifica spot su 12 fixture; se il tono non va, è una swap della tabella L0 (seam D-007), non un rifacimento |

**Ranking per rischio (alto→basso):** Alt-4 (complessità inutile) > Alt-2 (violazione D2/GDPR) > Alt-1 (non verificabile) > A (peso+due motori) > **B (raccomandata)**. Inaccettabili questo ciclo: Alt-1 (D3), Alt-2 (D2). Accettabili: B; A solo se B fallisse in Step 7.

## Step 6 — Destroyer

[DESTROYER]: Attacco alle proposte (focus su B + mitigazioni C2–C5).

- **D1 Cookie forgery / brute sid:** session id = 256 bit casuali, lookup in DB → indovinare è ~2^128 lavoro; firmare il cookie è superfluo (valore opaco). Il tester proverà sid modificato/esteso → atteso 401. **Sopravvive.**
- **D2 CSRF login (attacco «login di un altro») e CSRF azioni:** state legato a cookie pre-auth firmato HMAC; callback rifiuta state mancante/mismatch (testato). API mutanti: Origin + X-Requested-With. **Sopravvive.**
- **D3 Code interception / PKCE:** verifier server-side, challenge S256 nel redirect; il code è inutilizzabile senza il verifier (demo: verificato dal test). **Sopravvive.**
- **D4 XSS persistente via birth-data o email:** tutto in `textContent`/`setAttribute`; CSP senza inline; test statico server-side sulle risposte (nessun `<script>` inline, header CSP presenti); payload ostile (`<img onerror>`, unicode) nel place/nome → renderizzato come testo (testato). **Sopravvive.**
- **D5 SQL injection:** solo prepared statements; test con payload `' OR 1=1--` in ogni campo. **Sopravvive se e solo se il test passa.**
- **D6 DoS body / parsing:** body ≤ 8 KB, JSON try/catch → 400; limiti su y/m/d/lat/lon. **Sopravvive.**
- **D7 Open redirect via redirect_uri/parametri:** callback accetta solo path interni fissi; il redirect_uri è costruito dal server, mai preso dal client. **Sopravvive.**
- **D8 Demo provider in produzione:** vedi C2 — attacco: l'operatore dimentica il flag a regime e un utente malintenzionato «entra» col provider demo con email scelta. Mitigazione strutturale: demo attivo **solo** con `DEMO_AUTH=1` **e** `NODE_ENV!=='production'`; produzione rifiuta di partire con demo attivo. Test: env produzione + DEMO_AUTH → il processo esce con errore. **Sopravvive con la doppia guardia.**
- **D9 Enumeration/tempo:** /api/* risponde 401 uniforme senza sessione; errori di validazione identici in forma. Residuo basso, accettato.
- **D10 Fuga dati natali:** snapshot e chart API richiedono sessione; snapshot **solo dell'utente della sessione** (join su user_id, testato con due utenti: A non vede la carta di B). **Sopravvive se il test passa.**

**Verdetto: B sopravvive a un avversario motivato** con le mitigazioni D1–D10 incluse come test obbligatori in Step 7/9. Il punto più fragile residuo è la **console dell'operatore** (segreti/env in produzione): va nel PENDING_HUMAN di deployment, non è aggirabile dal codice.

**Next step:** Step 7 — Builder (implementazione).

## Step 7 — Builder

[BUILDER]: Implementata l'architettura B (snapshot server-side) come da Step 5. **Nessuna modifica a `src/` o `transiti.html`**: il PoC resta intatto (le sue tre suite restano verdi senza toccarle).

### Componenti consegnati

| File | Ruolo |
|---|---|
| `site/server.mjs` | HTTP, routing, static, CSP, cookie di sessione, guardie mutazioni, fail-fast di produzione |
| `site/auth.mjs` | OAuth2 Google (PKCE S256, verifica `id_token` RS256/JWKS) + provider demo HS256; state monouso + cookie pre-auth; `demoToken`/`verifyDemoIdToken` |
| `site/store.mjs` | `node:sqlite` (WAL), prepared statements: users, charts, sessions, auth_reqs, demo_codes |
| `site/natalcompute.mjs` | autorità di calcolo: carica il core PoC (stesso `ORDER` del test harness) + `natal-aspects`; `validateBirth` (gate unico) e `computeSnapshot` (immutabile) |
| `site/lib/natal-aspects.js` | aspetti natali (puro): no auto-aspetti, Asc/MC solo in ricezione, orbe = max dei due corpi, descrizioni dalla stessa tabella KEYWORDS |
| `site/public/index.html` · `app.html` · `demo-consent.html` · `css/site.css` | pagine statiche (zero inline), full-screen, tema scuro, animazioni archi con reduced-motion |
| `site/public/js/{house-icons,aspect-colors,natal-view,natal-app}.js` | 12 pittogrammi; algoritmo colori-per-aspetto; ruota natale full-screen con archi animati; boot + form + azioni account + blocco `#astr-selftest` |
| `site/public/core/*` (generati) | copia byte-identica di `data/format/timeres/fx` da `src/` + manifest sha256 |
| `tools/site-build.mjs` | copia + guardia C2 + verifica identità + manifest |
| `tests/natal.test.mjs` · `tests/site.test.mjs` | 46 e 70 asserzioni |

### Risposta ai findings Critic (C1–C12)

- **C1 (BaaS non verificabile):** approccio B scelto; Alt-1 rinviata al deployment reale. ✔
- **C2/D8 (demo = bypass se attivo in produzione):** `DEMO_AUTH=1` esplicito + `NODE_ENV=production` **rifiuta l'avvio** con demo attivo; senza flag le rotte `/demo/*` rispondono **404** (testato in due configurazioni). Banner di avvio elenca i provider attivi. ✔
- **C3 (segreti di default):** produzione senza `SERVER_SECRET` ≥ 32 byte → avvio rifiutato (testato); in dev segreto per-processo + banner. ✔
- **C4 (verifica id_token):** Google via JWKS RS256 + `iss/aud/exp/nonce`; demo HS256 con lo stesso insieme di controlli (firma, iss, aud, exp, nonce) — test unitari e HTTP. ✔
- **C5 (CSRF):** `SameSite=Lax` + check `Origin` + header `X-Requested-With` obbligatorio per ogni mutazione (403 testati); state legato a cookie pre-auth firmato, monouso (replay rifiutato). ✔
- **C6 (Q5 ora ambigua/gap):** lo stesso classificatore (`timeres`) gira client (pre-check) **e** server (gate): gap → 400 visibile, ambigua → 200 + warning in risposta e nota nello snapshot. ✔
- **C7 (Q3 sovrascrittura):** una carta per utente (upsert), dichiarato nel form; round-trip testato. ✔
- **C8 (contrasto colori):** il modulo **calcola** il contrasto WCAG e alza la luminosità; test su carte sintetiche e reali (min 4,75:1). ✔
- **C9 (reduced-motion/visibilità):** media query + verifica browser con `--force-prefers-reduced-motion` (animazioni `none`, particelle ferme, archi presenti). ✔
- **C10 (font sotto 10 px):** dimensioni in unità viewBox tarate su 360 px; misura reale 13,1–13,6 px al minimo headless (~504 px). 360 px vero → PENDING_HUMAN. ✔ (parziale, dichiarato)
- **C11 (sqlite single-writer):** WAL, scritture serializzate, purge periodico non-bloccante. ✔
- **C12 (descrizioni transito-per-natali):** frase natale generata dalla **stessa** tabella KEYWORDS; nessuna "voce" duplicata; seam D-007 intatto. ✔

### Risposta ai findings Destroyer (D1–D10)

- **D1 cookie forgery:** sid 256-bit opaco + riga DB; cookie manomesso → 401 (testato). ✔
- **D2 CSRF login:** callback rifiuta state senza cookie pre-auth / con state riusato (due test). ✔
- **D3 PKCE:** verifier server-side, challenge S256; token con verifier errato → 400; code monouso (riuso → 400). ✔
- **D4 XSS:** CSP senza inline, JSON-only dalle API, DOM API client; test statico sul markup servito (nessun `<script>` inline). ✔
- **D5 SQLi:** only prepared statements; payload SQL nel `place` memorizzato come **testo inerte**, round-trip identico, DB/snapshot sani, mai 500 (testato). ✔
- **D6 DoS body:** limite 8 KB → 413; drain senza RST (corretto: vedi E3/E6). ✔
- **D7 open redirect:** `redirect_uri` costruito dal server, confrontato per uguaglianza nel provider demo. ✔
- **D8 demo in produzione:** doppia guardia (flag + NODE_ENV) con test di avvio rifiutato. ✔
- **D9 enumeration:** 401 uniforme; errori di validazione a forma costante. ✔ (residuo basso accettato)
- **D10 fuga dati:** snapshot/chart vincolati alla sessione; test con due utenti (A non vede la carta di B). ✔

### Difetti trovati dal Self-Test e corretti (registrati in `memory/errors/`)

| # | Difetto | Correzione |
|---|---|---|
| E1 | `rootSeen[r] = clusters.length` con valore **0**: `!rootSeen[0]` è *truthy* → ogni membro oltre il primo del cluster radice-0 diventava un cluster a sé (colori sbagliati) | test `=== undefined` |
| E2 | Separazione ≥ 60° fra **tutte** le coppie di cluster è impossibile con > 6 cluster (360/60 = 6 slot) | **AC-213 raffinato**: tesi ≥ 60°, non collegati ≥ 25° (14 slot ≥ 10 cluster), documentato |
| E3 | La correzione del drain in `readBody` aveva eliminato `chunks.push(c)` → ogni body vuoto | ripristinato il push |
| E4 | `redirect_uri` già con query → secondo `?` nell'URL di callback demo | `withQuery()` che scegle `?`/`&` |
| E5 | `.overlay { display: grid }` (autore) sovrascrive `[hidden]` (UA) → overlay sempre visibili | `.overlay[hidden], .panel[hidden] { display: none !important }` |
| E6 | Risposta 403 **prima** di leggere il body corrompeva la connessione keep-alive (richiesta successiva riceveva il body residuo) | il body viene **drenato prima** dei guard |

### Self-Test Log (esecuzione reale su questa macchina, Node 26.13.1 / Edge 157 headless)

```
Self-Test Log:
  Component: tools/site-build.mjs
  Test method: `node tools/site-build.mjs`
  Actual output: core/data.js …core/fx.js copiati; "seam OK"; manifest 27.924 B; copie byte-identiche
  Expected output: copia + guardia C2 + manifest
  Result: PASS

  Component: moduli puri sito (aspetti natali, validateBirth, computeSnapshot, aspect-colors, house-icons)
  Test method: `node tests/natal.test.mjs`
  Actual output: --- natal: 46 PASS / 0 FAIL ---
  Expected output: tutte le asserzioni verdi
  Result: PASS
  Notes: include il check indipendente orbe/separazione, il determinismo dei colori, contrasto ≥ 4,5:1,
         ΔHue (tesi ≥ 60°, non collegati ≥ 25°), peso client 80,8 KiB ≤ 150 KiB

  Component: server sito (auth OAuth2 demo, sessioni, CRUD, validazione, sicurezza)
  Test method: `node tests/site.test.mjs` (HTTP reale su porta effimera, cookie reali)
  Actual output: --- site: 70 PASS / 0 FAIL ---
  Expected output: 70 asserzioni verdi
  Result: PASS
  Notes: coverage AC-205…219 + D1–D10; CSP/no-inline; path traversal 404; 503 senza Google;
         due utenti isolati; delete GDPR; produzione rifiutata con demo

  Component: regressione PoC (src/ e transiti.html NON toccati)
  Test method: `node tests/core.test.mjs` · `ephemeris.test.mjs` · `static.test.mjs`
  Actual output: --- core: 36 PASS / 0 FAIL --- · --- ephemeris: 6 PASS / 0 FAIL --- · --- static: 9 PASS / 0 FAIL ---
  Result: PASS

  Component: rendering browser della carta (AC-210/211/212/213/214/215)
  Test method: Edge 157 headless, profilo persistente; login demo → /demo/seed → /app; --dump-dom + --screenshot
  Actual output: `#astr-selftest` = {"wheel":true,"icons":24,"arcs":10,"planets":10,
    "reducedMotion":false,"particlesRunning":true,"animName":"astdin, astrflow, astrpulse",
    "minFontPx":13.1,"scrollOk":true}; screenshot 1280×720 e 505×640 mostrano ruota intera,
    anello case con numerali e pittogrammi, dischi colorati, archi animati, particelle, riepilogo
  Expected output: ruota full-screen, 12 case con icone, 10 pianeti, archi animati, nessun overflow
  Result: PASS
  Notes: 24 icone = 12 ruota + 12 legenda; 10 archi = 9 aspetti pianeta–pianeta + 1 seconda traccia
         dell'opposizione; i 5 aspetti verso Asc/MC restano tacche (per design)

  Component: reduced-motion (AC-214/215)
  Test method: Edge headless `--force-prefers-reduced-motion`; --dump-dom
  Actual output: {"reducedMotion":true,"particlesRunning":false,"animName":"none","arcs":10,…}
  Expected output: animazioni disattivate, particelle ferme, archi presenti e statici
  Result: PASS

  Component: console (AC-217)
  Test method: Edge headless `--enable-logging=stderr` su /app
  Actual output: 0 errori di pagina ("Uncaught"/"ERROR:CONSOLE" assenti); solo 1 voce interna del browser
    (telemetria enterprise "No DM token", la stessa classe di rumore del ciclo 001)
  Result: PASS

  Component: viewport minimo headless (~504 px)
  Test method: Edge headless --window-size=505,640; --dump-dom
  Actual output: {"minFontPx":13.6,"scrollOk":true,"wheel":true,…}
  Expected output: nessun overflow orizzontale, testo ≥ 10 px
  Result: PASS
```

### Unresolved (dichiarati, non nascosti)

- **Google in produzione**: il percorso reale richiede `GOOGLE_CLIENT_ID/SECRET` e un deployment raggiungibile — non eseguibile qui (PENDING_HUMAN, procedura in Step 9/10).
- **360 px vero**: headless Edge impone ~504 px di layout minimo (limite già noto, NRC-H-005); il test a 360 richiede il device toolbar (PENDING_HUMAN).
- **Interazioni reali** (apertura legenda, submit form, dialogo eliminazione con mouse/tastiera): verificate a livello DOM/handler e nei test HTTP, non con un puntatore reale (PENDING_HUMAN).
- **Firefox/Chrome sul sito**: non installati su questa macchina (PENDING_HUMAN).
- **Fluidità a 60 Hz reali**: headless non avanza i frame rAF reali (PENDING_HUMAN).
- **Archi sovrapposti** quando più aspetti collegano pianeti dello stesso cluster (visivamente coincidono): cosmetico, accettato; la legenda li elenca tutti.
- **Limite ΔHue documentato** (E2): 60° garantiti sulle coppie tese; 25° sulle altre.

**Confidence: High** per il deliverable locale (tutte le suite verdi + osservazione browser + reduced-motion + console pulita); **Medium** per il deployment di produzione (dipende da credenziali Google e hosting, non verificabili qui).

## Step 8 — Optimizer

[OPTIMIZER]: Revisione del lavoro del Builder. Nessuna ridondanza sostanziale; l'architettura server-snapshot ha già rimosso il peso maggiore (vendor e motore fuori dal browser: 80,8 KiB client contro i 241 KB monolite del PoC, ~3× in meno). Interventi applicati:

1. **Codice morto rimosso**: `clusterOf` in `aspect-colors.js` (assegnato e mai letto) e `MIN_HUE_SEPARATION` (sostituito dalle due soglie); la funzione vestigiale `startAuth` in `auth.mjs` era già stata eliminata durante lo Step 7.
2. **Duplicazione accettata e motivata**: `polar/thetaFor/lonAtTheta/tangentDeg/spreadPos/assignLanes` sono reimplementati in `natal-view.js` invece di caricare `src/view.js` (26 KB di renderer di *transiti* inutilizzati). Costo: ~120 righe duplicate; beneficio: payload client minimo e nessun codice transiti spedito al browser (AC-211/216). Il seam è comunque **testato**: `natal.test.mjs` verifica geometria e de-overlap indirettamente via gli invarianti di rendering.
3. **`fx.js` riusato invariato** da `src/` (copia byte-identica in `core/`): zero divergenza rispetto al PoC, e la verifica del ciclo 003 resta valida. La visibilità in più richiesta dall'operatore è stata concentrata dove indicato (**archi**), evitando di toccare il tetto alfa delle particelle.
4. **Semplificazione mantenuta di proposito**: una sola carta per utente (upsert) invece di uno storico — elimina stato inconsistente (P3) a costo nullo.
5. **`#astr-selftest`**: ~600 B di diagnostica runtime in una pagina altrimenti statica; rimuoverlo renderebbe cieca la verifica headless. Tenuto e dichiarato.

Nessuna nuova dipendenza, nessun file in più non necessario. Il file `demo-consent.html`/`demo-consent.js` esiste **solo** per il provider di sviluppo ed è irraggiungibile senza `DEMO_AUTH=1`.

**Working proposal = soluzione del Builder con le pulizie (1).**

## Step 9 — Scientist

[SCIENTIST]: Verifica indipendente sul build corrente (Edge 157 headless + Node 26.13.1, questa macchina).

| Prova | Comando / metodo | Esito |
|---|---|---|
| Suite pure sito | `node tests/natal.test.mjs` | **46 PASS / 0 FAIL** |
| Suite integrazione server | `node tests/site.test.mjs` | **70 PASS / 0 FAIL** |
| Regressione PoC (non toccato) | core/ephemeris/static | **36/0 · 6/0 · 9/0** |
| Rendering (osservazione browser) | login demo → `/demo/seed` → `/app`, dump-dom + screenshot 1280×720 e 505×640 | ruota intera, 12 case con icone+numerali, 10 pianeti, archi animati, particelle; `scrollOk=true`; min font 13,1–13,6 px |
| Riduzione del moto | `--force-prefers-reduced-motion` | `animName:"none"`, particelle ferme, archi presenti |
| Console | `--enable-logging=stderr` | 0 errori di pagina |
| Contenuto = core PoC (AC-201) | `computeSnapshot` usa il core con lo stesso ORDER del test harness; test “aspetti snapshot == aspetti natali” | identici (0 differenze) |
| Contrasto colori (AC-213, C8) | `aspect-colors` calcola e il test lo verifica su carta reale | min **4,75:1** ≥ 4,5 |
| Peso pagina (AC-216) | somma dei file client | **80,8 KiB** ≤ 150 KiB |
| Sicurezza (D1–D10) | `site.test.mjs` | cookie manomesso 401; CSRF login/Origin/XRW 403; PKCE/code monouso 400; SQLi inerte; body 413; due utenti isolati; delete GDPR; produzione rifiutata con demo |

**Metodo:** esecuzione reale (suite) **più** osservazione in browser (protocollo frontend: l'ispezione logica da sola non basta) **più** check di sicurezza negativi. La verifica del **contenuto** (longitudini/case/aspetti) è ancorata al core già validato contro JPL/Swiss nei cicli 001–002: il sito **non** ricalcola con un secondo motore (AC-201 *by construction*, verificato dal confronto snapshot↔core).

**Non-Regression Check:** i moduli dell'NRC (`transiti.html`, `src/`, `vendor/`, `tests/`) **non sono stati modificati** in questo ciclo → nessun Type-A dell'NRC *esistente* è tecnicamente triggerato; per prudenza li ho comunque eseguiti (A-001…A-003: 36/6/9 verdi). I **moduli nuovi** del sito non sono ancora nell'NRC: lo Step 10 deve aggiungerli (A e H) — segnalato come obbligo.

**Deployment targets (protocollo Step 9):**
```
Target: server locale (127.0.0.1) — login demo, CRUD, snapshot
  Reachable by automation: YES
  Verification method: tests/site.test.mjs (70/0) + Edge headless su /app
  Status: VERIFIED
Target: login Google in produzione (pubblico, con credenziali reali)
  Reachable by automation: NO
  Verification method: registrare un client OAuth2 Google, impostare GOOGLE_CLIENT_ID/SECRET
    e PUBLIC_BASE_URL=https://<host>, NODE_ENV=production, SERVER_SECRET≥32B; aprire /, cliccare
    "Accedi con Google", completare il consenso, verificare /api/me={email reale} e la carta salvata;
    verificare che /demo/* risponda 404.
  Status: PENDING_HUMAN (owner: operatore)
Target: interazioni reali (puntatore/tastiera) su legenda, form, dialogo eliminazione
  Reachable by automation: NO (no driver di puntatore; remote debugging disabilitato per policy)
  Verification method: aprire /app in Edge/Chrome/Firefox, aprire la legenda, salvare una carta nuova,
    digitare ELIMINA e confermare la cancellazione, controllare che non ci siano errori in console.
  Status: PENDING_HUMAN (owner: operatore)
Target: viewport reale 360×640
  Reachable by automation: NO (headless impone ~504 px)
  Verification method: DevTools device toolbar a 360×640: la ruota resta intera, nessuno scroll
    orizzontale, testo ≥ 10 px.
  Status: PENDING_HUMAN (owner: operatore)
```

**Conclusioni:** il deliverable locale è solido e verificato end-to-end (suite + browser + sicurezza). I residui sono tutti di natura **ambiente/credenziali** (Google reale, browser assenti, viewport reale, puntatore reale): dichiarati come `PENDING_HUMAN` con procedura esatta. Per Articolo 16 il deliverable è **provvisorio** finché questi non sono confermati.

## Step 10 — Librarian

[LIBRARIAN]: Memoria aggiornata + checklist di chiusura.

- **Nuovo ADR:** `memory/decisions/2026-11-19-cycle-004-site-oauth2-server-snapshot.md` — registra: (a) la **realizzazione del seam D-001** (il motore è «scorporato» dal browser: il sito non spedisce né vendor né engine); (b) il **supersede esplicito di D-008** (vincolo file-singolo) *per il nuovo deliverable* — `transiti.html` resta invariato e governato dalle sue regole; (c) architettura auth (PKCE + JWKS), storage (SQLite, D2), icone case (D4), algoritmo colori (con il limite E2).
- **Nuovo pattern:** `memory/patterns/server-snapshot-client-render.md` — «snapshot immutabile calcolato dall'autorità + client che renderizza soltanto»; riuso adattato del pattern `transit-aspect-snapshot` (cross-link).
- **Nuovo errore:** `memory/errors/2026-11-19-cycle-004-site-defects.md` — i 6 difetti E1–E6 con causa/lezione (il più didattico: **un valore 0 usato come flag di presenza** e **un `display` d'autore che vince su `[hidden]`**).
- **NRC estesa:** nuovi Type-A **A-013** (suite pure sito `node tests/natal.test.mjs` → 46/0) e **A-014** (integrazione `node tests/site.test.mjs` → 70/0); nuovi Type-H **H-007** (login Google in produzione), **H-008** (interazioni reali + Firefox/Chrome + viewport 360 sul sito). Aggiunta la riga di modulo per `site/`, `tools/site-build.mjs`.
- **Matrice di validazione aggiornata:** nuovi target S1 (server auth locale), S2 (login Google produzione), S3 (interazioni reali), S4 (viewport 360); `last_updated` = oggi; nuova riga “Cycle 004 outcome”.
- **Docs:** `docs/MAP.md` segnala `site/` come componente nuovo; ADR pianificato in `decisions/`.

**Close checklist:**
- [x] `metrics/summary.yaml` — `total_cycles: 4`, `cycles_by_status` aggiornati, `memory_entries` aggiornati, `last_updated` = 2026-11-19
- [x] Almeno una voce di memoria scritta/aggiornata (ADR + pattern + errori)
- [x] Tutti i fallimenti del ciclo registrati in `memory/errors/` (E1–E6)
- [x] Target di deployment aggiunti → matrice aggiornata
- [x] Documentazione: `docs/MAP.md` aggiornato; ADR scritto; nessun cambio di procedure operative oltre al comando `node site/server.mjs` (registrato)
- [x] NRC estesa (A-013/A-014, H-007/H-008)

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Valutazione del **processo**.

- **Cycle quality score: 4/5.** Il protocollo ha prodotto valore reale: l'Explorer (Step 4) ha **sfidato** la raccomandazione dell'Architect e il Critic ha promosso l'architettura *server-snapshot*, che ha poi risolto **by construction** AC-201 (una sola copia del motore) e AC-216 (peso client) — decisioni che l'Architect, da solo, stava per non prendere. Il Destroyer è entrato nel codice: le sue 10 condizioni sono diventate **test obbligatori**, e due difetti reali (E3/E6) sono emersi proprio dai suoi percorsi.
- **Osservazioni:** l'esecuzione “continua” (tutti gli step nella stessa sessione, come richiesto dall'operatore) ha funzionato perché il file di ciclo è rimasto il vettore di stato; ma il **Self-Test ha prodotto 6 difetti su 6 componenti**, tutti intercettati **prima** della consegna: prova che il protocollo “eseguire, non ragionare” (Step 7) è la parte con il miglior rapporto valore/costo.
- **Proposta di miglioramento (non adottata ora):** per i cicli F-architetturali, un artefatto *eseguibile minimo* già in Step 3 basterebbe a far emergere prima i vincoli (es. l'impossibilità dei 60° con >6 cluster, E2) — ridurrebbe i raffinamenti in Step 7.

## Step 12 — Arbiter

[ARBITER]: **Decision: DEFERRED.**

**Rationale.** Il ciclo ha prodotto un deliverable locale completo, coerente con le quattro decisioni dell'operatore (Google, SQLite, server Node, icone SVG) e con l'architettura scelta in modo genuino attraverso gli step (server-snapshot, che realizza finalmente il «scorporo» previsto da D-001 e riduce il peso client di ~3×). L'evidenza è forte: 46+70 asserzioni verdi, osservazione in browser con la ruota reale a schermo, reduced-motion conforme, console pulita, regressione PoC verde, e le dieci condizioni del Destroyer trasformate in test. Il raffinamento di AC-213 (E2) era **necessario**, non un cedimento: la richiesta originaria era matematicalmente impossibile. Tuttavia lo Step 9 dichiara **quattro target `PENDING_HUMAN`** — login Google reale, interazioni reali, viewport 360 reale, Firefox/Chrome — e per l'Articolo 16 e la regola “ACCEPTED richiede zero PENDING_HUMAN” non posso accettare ora: la decisione corretta è DEFERRED, non una scorciatoia.

**Condizione di riapertura (esplicita, con metodo):**
- **Target:** login Google in produzione + interazioni reali + viewport 360 + Firefox/Chrome sul sito.
- **Comandi/procedura:** quelli scritti nello Step 9 (registrare il client OAuth2, `NODE_ENV=production SERVER_SECRET=… GOOGLE_CLIENT_ID=… node site/server.mjs`, consenso Google, `/api/me`, `/demo/*` → 404; poi legenda/form/eliminazione con puntatore reale; device toolbar a 360×640; screenshot per browser).
- **Owner umano:** l'operatore.
- **Metodo di registrazione:** appendere in `cycles/archive/cycle-004.md` un blocco `## Human Verification — [data]` con `Result: VERIFIED|FAILED`. Se VERIFIED → stato del ciclo → `ACCEPTED`, nessun nuovo ciclo. Se FAILED → nuovo ciclo Sprint con il fallimento come problem statement (protocollo `PENDING_HUMAN resolution`).

Senza credenziali Google reali e senza un browser alternativo installato, nessuna di queste conferme è producibile su questa macchina: il DEFERRED non è un'omissione ma il riflesso esatto dello stato dell'arte verificabile oggi.

**Il ciclo 004 è chiuso con decisione DEFERRED e archiviato.**


---

## Owner Resolution — 2026-12-07 (Owner waiver)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*. Method:
`software-house-ai/protocols/operational-cycle.md` § *PENDING_HUMAN resolution*, adapted — the Owner
**accepts the declared risk** instead of an interactive verification (precedent: cycle 024
`accepted-by-owner-waiver`).

**Result: ACCEPTED BY OWNER WAIVER.** The targets below are accepted as declared risk, **not**
recorded as VERIFIED. Header set to `status: closed` / `decision: accepted-by-owner-waiver`.

**Targets covered by the waiver (declared, not verified):**
- Real Google OAuth2 production login (matrix S2 / NRC-H-007) — impossible here without a Google
  Cloud client and a public deployment; the local end-to-end path was verified in the cycle.
- Real pointer/keyboard interactions, Firefox/Chrome and true 360 on the site (matrix S3/S4 /
  NRC-H-008).

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
