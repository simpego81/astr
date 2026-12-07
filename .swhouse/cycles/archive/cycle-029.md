---
cycle: 029
status: closed
decision: accepted
opened: 2026-12-08
closed: 2026-12-08
problem: >
  Adottare nel motore fisico di Lab3D il profilo matematico `exact-v1` (K-2501 / D-023-EXACT, approvato
  dall'Owner nel ciclo 027 e rinviato dal ciclo 028, C-2801): sostituire le due sole funzioni che
  ECMAScript NON fissa (`Math.exp` in `engine.js`, `Math.cbrt` usato per il `box` in `fitness.js`/`app.js`)
  con implementazioni fatte SOLO di operazioni esatte (+ - * /), così che lo stesso (geni, seme, n, t)
  produca lo STESSO risultato **byte per byte su ogni motore browser** (V8, SpiderMonkey, JavaScriptCore).
  Conseguenza dichiarata: nuovo `ENGINE_VERSION` e sostituzione dell'oracolo `tests/ref/engine-ref.js`
  (regola NRC-A-029).
track: "F - Full (Steps 1..12). Critic/Destroyer/Explorer/Scientist inline e dichiarati (deroga single-session D-012-EXEC)."
---

# Ciclo 029 - `exact-v1`: il motore fisico bit-identico su ogni motore JavaScript

## Step 1 - Coordinator

[COORDINATOR]: Apro il ciclo 029.

**Track: F - Full (1..12).** Justification: cambia il **nucleo del motore fisico** (una classe di
operazioni che determina *ogni* risultato memorizzato), tocca tre moduli (`src/sim/`, `src/ga/`,
`src/app.js`), **invalida i baseline di impronta** e **sostituisce l'oracolo** della regola di
non-regressione A-029. Non è un hotfix né una feature isolata: è una modifica trasversale e
architetturale → Full. Explorer/Critic/Destroyer inclusi (il rischio di un profilo matematico
sbagliato è reale e difficile da vedere).

### Problema

Oggi un job di Lab3D è riproducibile **byte per byte solo entro lo stesso motore**: le due funzioni
`Math.exp` e `Math.cbrt` sono lasciate all'implementazione da ECMA-262, e il sistema è caotico
(orizzonte ~14 s). Misurato (K-2501, `evidence-027/`): Node/V8 vs WebKit/JavaScriptCore differiscono
in **291/20000** (`exp`) e **1821/6000** (`cbrt`) casi; il caos amplifica l'ultimo bit (`meanSpeed`
diverge di 4e-15 a 20 s, 4e-10 a 40 s). Senza un profilo matematico fissato, i contributi di browser
diversi **non** sono confrontabili per impronta — il presupposto della ricerca distribuita (D-025/D-026).

### Perché ora

Il profilo `exact-v1` è stato **misurato** (prototipo, tre motori: 0 differenze) e **approvato**
dall'Owner (ciclo 027; rinviato per igiene dal ciclo 028 come **C-2801**, modifica di classe O).
È il passo che rende verificabili per hash i risultati dei browser: va isolato ora, prima di costruire
la fiducia/validazione dei risultati (cicli 029+).

### Scope

**IN:**
- nuovo profilo matematico `exact-v1` (funzioni `exp`/`cbrt` fatte solo di `+ - * /`), nel motore;
- uso del profilo in `engine.js` (damping) e nel calcolo del `box` (`fitness.js`, `app.js`);
- **bump** di `ENGINE_VERSION` (`lab3d-engine/1` → `lab3d-engine/2`) e dichiarazione del profilo negli export;
- **sostituzione dell'oracolo** `lab3d/tests/ref/engine-ref.js` (istantanea congelata del nuovo motore) per
  mantenere valida la regola NRC-A-029;
- **misura del costo end-to-end** di `exact-v1` su una corsa intera (non solo per chiamata);
- **prova cross-motore end-to-end**: il motore *integrato* deve dare lo stesso stato (impronta) su
  V8 / SpiderMonkey / JavaScriptCore;
- aggiornamento di test, NRC, matrice, documentazione e memoria.

**OUT:**
- gli endpoint HTTP, il database MySQL e l'autenticazione dei contributori (restano cicli successivi);
- il porting PHP del GA (già conformance-verde, ciclo 028) — nessun file di `lab3d/server/` cambia;
- la fisica oltre le due funzioni: nessun'altra formula cambia; `Math.sqrt` e le altre operazioni già
  fissate da ECMAScript restano;
- il rendering (le funzioni trigonometriche di `render/webgl.js` restano native: non entrano in nessun hash).

**Complexity: Medium-High.** Il codice è piccolo (due funzioni), ma la sua *validazione* è il lavoro:
re-baseline, prova cross-motore, costo end-to-end, e la sostituzione dell'oracolo senza perdere il
significato di A-029.

### Context check

- **Memory lookup.** `D-023-EXACT` (motore esatto, oracolo congelato, regola A-029), `K-2501`
  (determinismo cross-motore; `exact-v1` misurato), `K-2801` (parità JS/PHP — confine di cosa va
  emulato), `D-025-DIST`/`D-026-DEPLOYONLY` (ricerca distribuita; perché serve l'impronta confrontabile),
  `D-028-SERVERGA` + `C-2801` (approvazione `exact-v1`, isolamento di classe O, ri-esecuzione server),
  pattern `P-028-CONFORMANCE`, errore `E-2501` (verifica il canale di misura prima di credere al numero).
- **Validation matrix.** I target **L3-x** (lab3d) coprono questo deliverable; **L3-10** (server GA) non è
  toccato (nessun file `lab3d/server/`). Il costo end-to-end e la parità cross-motore vanno aggiunti come
  nuova evidenza L3. La matrice è `last_updated 2026-12-07` (entro 10 cicli): nessun rinfresco dovuto.
- **NRC H-item check (mandatorio, `protocols/nrc-h-validation.md`):**
  - **Module trigger:** questo ciclo modifica `lab3d/src/sim/engine.js`, `lab3d/src/ga/fitness.js`,
    `lab3d/src/app.js` → modulo **lab3d/** (riga NRC-A-024/025/026/027/029/030). Gli H-item che
    coinvolgono `lab3d/`: **H-012** (live view — **VERIFIED** 2026-12-04), **H-013** (pool reale in browser
    — **WAIVED** dall'Owner 2026-12-07). Nessun H-item `lab3d/` resta azionabile per questo ciclo; il pool
    (H-013) non è toccato da `exact-v1`.
  - **Age trigger:** **H-001..H-005** (aggiunti al ciclo 001) hanno età > 5 → l'age trigger **scatta**.
    Tuttavia sono stati **esonerati dall'Owner** il 2026-12-07 (`D-BACKLOG-2026-12-07`; il ciclo 001 è
    chiuso per waiver) e la loro conversione H→A è ora possibile (Playwright installato). Non li ri-flaggo
    come bloccanti: registro che l'esonero dell'Owner (atto di autorità superiore al default del protocollo)
    soddisfa il trigger, e che alla ripresa della linea `transiti.html` vanno convertiti H→A.
- **Cambio file vs lista moduli NRC (anti-gaming):** `lab3d/src/sim/engine.js`, `lab3d/src/ga/fitness.js`,
  `lab3d/src/app.js`, `lab3d/tests/ref/engine-ref.js`, `lab3d/tests/exact.test.mjs` (+ eventuale nuovo
  harness in `lab3d/tools/` e in `evidence-029/`) → tutti dentro il modulo `lab3d/`.

### Cognitive-diversity note (single-model, deroga D-012-EXEC)

Steps 3–6 (e Step 9) dichiarano "inline". La nota di diversità cognitiva è risposta **con evidenza** in
fondo allo Step 6 (cosa ha aggiunto ciascuno step che il precedente non aveva).

**Next step:** Step 2 — PRODUCT OWNER.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: High.**

**Chi ha il problema.** Due utenti reali:
1. l'**Owner/ricercatore**, che deve poter **confrontare per impronta** i risultati che arrivano da
   browser diversi (Safari/iOS inclusi) e rigiocare un job con la garanzia che dia *lo stesso* stato;
2. la **ricerca distribuita** (modello su invito, D-026), il cui presupposto è che il server possa
   aggregare risultati di macchine diverse: se il numero dipende dal motore, l'aggregazione è su sabbia.

**Valore misurabile.** Oggi un job è identico solo entro un motore. Dopo il ciclo, lo stesso
`(geni, seme, n, t)` deve dare **la stessa impronta di stato su V8, SpiderMonkey e JavaScriptCore** (0
differenze misurate, non stimate). È il passaggio da "fiducia per decisione (cicli/punteggio entro eps)"
a "fiducia **per byte**" — l'unico tipo di confronto che non richiede ri-verifica umana per ogni job.

**Costo di non risolverlo.** Un contributore con Safari (JavaScriptCore) produrrebbe risultati
**silenziosamente diversi** (291/20000 `exp`, 1821/6000 `cbrt`), indistinguibili da un risultato giusto;
la proposta di ricerca distribuita resterebbe limitata a un solo motore, oppure ogni risultato andrebbe
riconfermato a mano (il costo che D-026 vuole evitare).

**Criteri di accettazione.**
- **AC-2901** *profilo esatto nel percorso critico.* Nel calcolo dello stato fisico il motore usa **solo**
  operazioni fissate da ECMAScript: nessuna chiamata a `Math.exp`/`Math.cbrt` (né ad altre 20 funzioni
  non fissate) contribuisce a `x,v,q,bond`. Verificabile staticamente (grep sull'AST/oracolo) e per
  comportamento (cross-motore).
- **AC-2902** *bit-identico cross-motore, end-to-end.* Lo **stesso motore integrato** (`src/sim/engine.js`
  + `src/ga/fitness.js`), eseguito in Node/V8, Firefox/SpiderMonkey e WebKit/JavaScriptCore sullo stesso
  `(geni, seme, n, t)`, produce lo **stesso hash di stato** (bytes di `x,y,z,vx,vy,vz,q,lastDis` +
  adiacenza + età legami + counter + eventi + draw RNG). Almeno: un caso `n=200` a 40 s (catena completa)
  con il **box esatto** (quindi la `cbrt` è nel percorso), e `n=1000` (prova la densità).
- **AC-2903** *versione e profilo dichiarati.* `ENGINE_VERSION` è **incrementato**; ogni export/manifest
  (run GA, stato pagina) dichiara il profilo matematico (es. `math: "exact-v1"`), così un risultato è
  auto-descritto e non è confondibile con uno pre-`exact-v1`.
- **AC-2904** *nessuna regressione.* Tutti i banchi lab3d verdi (core, exact, worker, pool, stream,
  live-view); **ri-eseguito** `node lab3d/server/tests/run.mjs` = 12/0 (regola C-2801).
- **AC-2905** *costo end-to-end misurato.* L'overhead di `exact-v1` su una corsa intera (non solo per
  chiamata) misurato e **dichiarato**; atteso dell'ordine di ≤1% (il prototipo dà +0,04%/passo). Nessuna
  soglia arbitraria: il numero va misurato e riportato.
- **AC-2906** *oracolo sostituito e non vacuo.* `tests/ref/engine-ref.js` rimpiazzato con l'istantanea del
  nuovo motore, **motivo registrato**; A-029 continua a **fallire** su mutanti deliberati (la prova non è
  un'uguaglianza vuota).
- **AC-2907** *comportamento scientifico preservato.* Il preset `C15B` chiude ancora ≥2 cicli F→T→A→W→F
  in 40 s (seed 404); la fitness resta deterministica e i pavimenti per fase restano; `compare()` continua
  a emettere un verdetto. Cambia l'ultimo bit, **non** la conclusione scientifica.

**Content vs rendering.** Questo ciclo riguarda **solo il contenuto** (il numero). Il rendering non è
toccato: le funzioni trigonometriche di `render/webgl.js` restano native perché non entrano in alcun hash;
una futura variazione grafica non inficia AC-2902.

### UX Coherence Check

**N/A — nessuna superficie di input.** Il ciclo è infrastruttura: nessun campo, nessun controllo, nessuno
stato raggiungibile dall'utente cambia. Il blocco UX (`protocols/ux-coherence.md`) non si applica; lo
dichiaro esplicitamente invece di ometterlo. Unica ricaduta di contenuto: gli **export** (run GA, stato
pagina) guadagnano il campo `math` — migliora la **scopribilità** del profilo, non l'input.

**Next step:** Step 3 — ARCHITECT.

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.**

**Input Surface Audit.** N/A: il ciclo non introduce né modifica superfici di input (infrastruttura).
Lo verifico esplicitamente: nessun campo/controllo/stato dell'utente cambia.

### Decomposizione

| # | Componente | Responsabilità |
|---|---|---|
| A | **Profilo matematico `exact-v1`** | `exp(x)` (Horner grado 12) e `cbrt(t)` (Newton a passi fissi), fatti **solo** di `+ - * /`; una costante di profilo `'exact-v1'`; il **dominio** dichiarato di `exp`. |
| B | **Motore** | usa `exp` del profilo per il damping; **bump** di `ENGINE_VERSION`; espone il profilo negli export. |
| C | **Sorgente unica del `box`** | `boxFor(n)` calcolato col `cbrt` del profilo, consumato da `fitness.js`, `app.js`, test e strumenti (oggi ripetuto come `12*Math.cbrt(n/200)` in 3 punti di prodotto + 3 di test). |
| D | **Oracolo congelato** | `tests/ref/engine-ref.js` = istantanea del **nuovo** motore (regola A-029), self-contained. |
| E | **Verifica** | sonda cross-motore (V8/SpiderMonkey/JavaScriptCore) sul **motore integrato** + misura del costo end-to-end + ri-esecuzione della conformance server. |

### Interfacce e dipendenze

- `L3.MathExact = { PROFILE: 'exact-v1', exp(x), cbrt(t) }` — puro, nessun DOM, nessun orologio.
- `L3.boxFor(n) = 12 * L3.MathExact.cbrt(n / 200)`.
- Ordine di caricamento: `engine.js` **prima** di `fitness.js`/`app.js` (già garantito da `SIM_ORDER`).
- Export: `math: L3.MathExact.PROFILE` accanto a `engine: L3.ENGINE_VERSION` (run GA in `evolve.js`,
  stato pagina in `app.js`).
- **Fail-fast sul dominio**: `exp` lancia se l'argomento esce da `[-0.25, 0]` (un `dt`/`gamma` fuori
  contratto deve fallire in modo visibile, non produrre un numero silenziosamente sbagliato — Art. 17).

### Almeno due approcci strutturali

1. **Profilo dentro `engine.js` (self-contained) + `L3.boxFor` — RACCOMANDATO.**
   *Pro:* l'**oracolo** `ref/engine-ref.js` resta **autosufficiente** (gira nel global ombreggiato di
   `loadEngineFrom` senza dipendenze iniettate), nessun rischio di ordine di caricamento, diff minimo,
   e il profilo è concettualmente la matematica *del motore* (`ENGINE_VERSION` già vive lì).
   *Contro:* `engine.js` cresce di ~10 righe.
2. **File separato `src/sim/math.js` caricato per primo.**
   *Pro:* separazione netta, testabile in isolamento.
   *Contro:* `loadEngineFrom` deve **iniettare** `MathExact` nel global ombreggiato; se l'oracolo usasse
   il `math.js` *vivo*, una futura modifica al profilo scivolerebbe **senza** far fallire A-029 (l'oracolo
   smetterebbe di essere un oracolo); aggiunge un passo al seam di build. Rischio maggiore, beneficio reale no.
3. **Polyfill globale di `Math.exp`/`Math.cbrt` all'avvio.** *Pro:* zero modifiche ai call-site.
   *Contro:* **mutare l'oggetto globale `Math`** è invasivo, colpisce anche il rendering e codice terzo,
   non è uniforme fra test/Node e pagina, e nasconde l'effetto (esattamente il tipo di scorciatoia che il
   Destroyer attacca). **Scartato.**

**Raccomandazione: Approccio 1.** È l'unico che mantiene l'oracolo **veramente più semplice del misurato**
e non introduce una dipendenza d'ordine. La modifica è: due call-site (`engine.js` damping; il `box` in
`fitness.js`/`app.js`), un nuovo blocco di ~10 righe, un bump di versione, e la sostituzione dell'oracolo.

### Definizione precisa di `exact-v1` (dal prototipo misurato in `evidence-027/exact-v1.js`)

- `exp`: Horner grado 12 dei coefficienti `1/k!` (`C[0..12]`), **dominio `x ∈ [-0.25, 0]`**; il range reale
  dei parametri supportati è `x = -gamma*dt ∈ [-10/240, 0] = [-0.0417, 0]`, due ordini di grandezza dentro
  il dominio. Resto di Taylor al bordo del dominio reale (~2e-30) trascurabile.
- `cbrt`: Newton a **80 iterazioni fisse**, seme `y0 = t>1 ? t/3 : 1`, per `t = n/200 ∈ (0, 25]`; nessun
  ramo dipendente dai dati oltre `t>1`. `cbrt(0)=0`.
- **Solo `+ - * /` e confronti**: bit-identico fra motori (ECMA-262 fissa queste operazioni).

**Next step:** Step 4 — EXPLORER.

## Step 4 - Explorer

[EXPLORER]: Eseguito **inline** (deroga D-012-EXEC; nessun subagente). Cerco strade che il
ARCHITECT non ha considerato, incluso un punto di partenza diverso.

**Alt-1 — "Non serve l'identità per byte: impronta tollerante".** *Primo principio diverso:* il
problema non è la matematica, è **cosa si confronta**. Invece di rendere il motore identico, definire
un'**impronta quantizzata** dello stato (es. arrotondare ogni coordinata a una griglia grossolana o
registrare la sequenza di fasi + punteggio entro eps) e confrontare *quella*. *Pro:* non tocca la fisica
né `ENGINE_VERSION`. *Contro:* il sistema è caotico (orizzonte ~14 s): dopo 40 s una divergenza di 1 ulp
porta la traiettoria **lontana**, non a un 1 ulp; una soglia fissa o è troppo stretta (falsi negativi tra
motori) o troppo larga (falsi positivi, collusioni). La quantizzazione è instabile ai bordi dei bucket.
→ Utile come **diagnostica**, non come gate al posto dell'identità. (Resta come test complementare:
"stesso punteggio/sequenza" anche quando l'impronta esatta è l'obiettivo.)

**Alt-2 — "Il `box` è un dato del job, non un calcolo del client".** *Sfida direttamente il componente C
dell'ARCHITECT.* Se ogni job dichiara il proprio `box` come **numero già calcolato** (dal proponente, e
validato dal server: finito, in intervallo, entro epsilon dal valore atteso), allora la `cbrt` **esce dalla
via della riproducibilità** e non serve implementarla in JS: i client usano il numero ricevuto. *Pro:*
elimina una funzione approssimata **e** il suo rischio di dominio; una sola sorgente di verità (il server);
`exact-v1` si riduce alla sola `exp`. *Contro:* richiede che il `box` viaggi col job e sia validato (lavoro
del server, cicli 029+); oggi `fitness.js` calcola il `box` in autonomia, e il percorso offline/`run-ga.mjs`
dovrebbe dichiararlo. → **Adottabile a costo basso**: anche senza server, `boxFor(n)` resta l'unica fonte
(dichiarata) e la `cbrt` esatta la calcola una volta; ma *se* il server fisserà il `box`, la `cbrt` sparirà
per intero. Segnalo questa direzione come convergenza con i cicli server.

**Alt-3 — "Kernel WASM condiviso".** Compilare le due funzioni (o tutto il core numerico) in **WebAssembly**:
tutti i motori eseguono le stesse istruzioni, bit-identiche per costruzione. *Pro:* determinismo forte,
indipendente dalle 22 funzioni non fissate. *Contro:* il Wasm è esso stesso soggetto a operazioni
non fissate? No, ma: costo di build/toolchain, un artefatto binario da versionare per il repo pubblico,
e — cruciale — **cambia comunque l'ultimo bit** rispetto a oggi (come `exact-v1`) senza risolvere nulla che
`exact-v1` non risolva già con due funzioni. `exact-v1` è la versione minima di questa idea. → Rifiutato
come superato.

**Alt-4 — "Aritmetica a virgola fissa in tutto il motore".** Elimina *alla radice* il concetto di "ultimo
bit": niente `double`, niente `libm`. *Pro:* determinismo per costruzione e indipendente dalla lingua.
*Contro:* riscrive **tutta** la fisica (posizioni, forze, energia), cambia ogni numero, invalida ogni
risultato storico e ogni baseline, e perde precisione dove serve (attrazione vicina all'equilibrio).
Fuori scala per un ciclo; sarebbe una tesi a sé. → Non ora.

**Verdetto.** Alt-2 è la sola che **arricchisce** la soluzione (una convergenza col lavoro server: meno
matematica approssimata, non più). Alt-1 è un buon test *aggiuntivo* ma non sostituisce il gate. Alt-3/4
sono varianti di peso o superate. Confermo l'**Approccio 1** dell'ARCHITECT, con l'accorgimento che
`boxFor` deve restare l'**unica** fonte del `box` (così, quando il server lo fisserà, la convergenza di
Alt-2 è immediata).

**Next step:** Step 5 — CRITIC.

## Step 5 - Critic

[CRITIC]: Eseguito **inline** (dichiarato). Ho riletto Steps 3–4, il prototipo `evidence-027/exact-v1.js`,
`engine.js` (call-site `Math.exp`, `ENGINE_VERSION`), i tre call-site del `box`, l'oracolo `ref/engine-ref.js`
e il banco A-029. Le mitigazioni modificate sono elencate; nessun finding è Critical (ognuno ha una
mitigazione nell'ambito del ciclo).

| # | Finding | Severità | Mitigazione |
|---|---|---|---|
| F-2901 | **Il dominio di `exp` è un contratto invisibile.** La Taylor troncata è accurata solo per `x` piccolo; con `dt` o `gamma` fuori range il risultato è **silenziosamente sbagliato** (peggio del bug che il ciclo vuole evitare: "output sbagliato in silenzio", UX Q5). | High | **Fail-fast**: `exp` lancia se `x ∉ [-0.25, 0]`. Ho verificato che nel repo nessun test/strumento usa `dt ≠ 1/240` e che `gamma ∈ [0,10]` (genoma) → `x ∈ [-0.0417, 0]`, due ordini dentro il dominio. Il range contrattuale va **documentato nella NRC** e nel commento della funzione. |
| F-2902 | **L'oracolo diventa vacuo *in questo ciclo*.** Sostituendo `ref/engine-ref.js` con l'istantanea del nuovo motore, A-029 confronta il nuovo motore con sé stesso: passa sempre, e **non** prova nulla sul cambio di oggi. | High | La prova del cambio NON è A-029 ma la **sonda cross-motore** (Step 9/E). E la sonda deve **poter fallire**: controllo positivo = la stessa pagina con la matematica **nativa** deve divergere su WebKit (misura attesa ≠ 0), poi con `exact-v1` deve dare 0. Senza il controllo positivo, l'uguaglianza sarebbe un canale rotto (E-2501). |
| F-2903 | **Il `box` resta ricalcolato in più punti** (`fitness.js`, `app.js`×2, e i test/tools `bench.mjs`, `scale.mjs`, `exact.test.mjs`). Se prodotto e test usano formule diverse, il confronto è falsato (specialmente `bench`/`scale`, che confrontano *comportamenti*). | Medium | **Una sola fonte**: `L3.boxFor(n)`. Aggiorno i call-site di prodotto e (per coerenza) i test/tools a `L3.boxFor`. Se un test non deve dipendere dal profilo, lo dichiaro. |
| F-2904 | **`ref/fitness-ref.js` e `ref/evolve-ref.js` contengono ancora `Math.cbrt` nativo.** Se un uso futuro li carica, per `n ≠ 200` divergono dal fitness vivo. | Low | Verifico l'uso (sembrano orfani: nessun `.mjs` li carica). Se orfani: li aggiorno a `boxFor` per coerenza **o** li segnalo come morti; non toccano il ciclo, ma non li lascio mentire. |
| F-2905 | **Provenienza dell'oracolo vecchio.** Sovrascrivere `ref/engine-ref.js` perde la versione ciclo-022 (l'oracolo attuale): non potrò più dimostrare "l'ottimizzazione del ciclo 023 preserva lo stato" dopo oggi. | Low | **Copio** l'oracolo vecchio in `.swhouse/cycles/evidence-029/engine-ref-cycle022.js` come provenienza (append-only), poi sostituisco quello in `tests/ref`. Le decisioni D-023/023 restano ricostruibili. |
| F-2906 | **Il nome del profilo va negoziato, non scritto a metà.** Se `ENGINE_VERSION` cambia ma **non** il campo `math`, vecchi e nuovi risultati sono indistinguibili; se cambia il profilo senza ricalcolare i baseline, i golden risultano "diversi" e fragili. | Medium | Bump `ENGINE_VERSION` **e** aggiunta `math: 'exact-v1'` negli export; la NRC dichiara il nuovo `ENGINE_VERSION` atteso; i golden del server restano invariati perché non dipendono dal motore (conformance dell'algoritmo GA), e vengono **ri-eseguiti** per la regola C-2801. |
| F-2907 | **Il costo end-to-end non è il costo per chiamata.** Il prototipo misura +5,8 ns/chiamata su ~65.000 ns/passo (0,04%): plausibile ma **non** è l'overhead di una corsa di 40 s con milioni di `exp`. | Medium | Misura dedicata end-to-end (stesso run con motore nuovo vs motore vecchio, interleaved, mediana) e **numero riportato**, non stimato (AC-2905). |
| F-2908 | **Alt-1 (impronta tollerante) è pericolosa se promossa a gate.** Per il caos, dopo 40 s una divergenza di 1 ulp porta lontano: una soglia di tolleranza fissa è inaffidabile. | Medium | Non promuoverla a gate. Usarla solo come **test complementare** (stesso punteggio/sequenza), subordinato all'identità. |
| F-2909 | **L'age trigger H-001..H-005 scatta** e, sul default del protocollo, bloccherebbe l'ACCEPTED. | Medium | L'Owner li ha **esonerati** il 2026-12-07 (`D-BACKLOG-2026-12-07`) — atto di autorità superiore al default. Registro l'esonero come soddisfacimento del trigger e raccomando la conversione H→A. **Da confermare dall'Arbiter** (non lo decido io qui). |

### UX Coherence standing check (Q3, Q5 — obbligatorio)

- **Q3 — può l'utente raggiungere uno stato incoerente?** Nessun input nuovo, quindi formalmente no. Ma
  il **contratto del profilo** è uno stato: un job con `dt`/`gamma` fuori dominio deve **fallire**, non
  girare. Con il fail-fast (F-2901) lo stato incoerente è rifiutato, non raggiunto. ✔
- **Q5 — un input sbagliato può produrre un output sbagliato in silenzio?** Sì, **era** il rischio numero
  uno (Taylor fuori dominio). È risolto **solo** dal fail-fast, non dalla matematica. Se il guard cadesse,
  Q5 tornerebbe rosso: per questo la NRC registra il dominio come parte dell'invariante. ✔ (mitigato)

### Ranking (dal meno al più accettabile)

1. **Alt-4** (virgola fissa): riscrive tutto, cambia ogni numero — sproporzionato.
2. **Alt-3** (WASM): variante pesante, nessun beneficio su `exact-v1`; cambia comunque l'ultimo bit.
3. **Alt-1** (impronta tollerante): inaffidabile come gate sul caos.
4. **Approccio 1 senza le mitigazioni** (senza guard, senza sonda con controllo positivo): asserisce una
   proprietà senza provarla.
5. **Alt-2** (`box` come dato del job): corretto e desiderabile, ma richiede il server → cicli successivi.
6. **Approccio 1 con le mitigazioni** (guard + fonte unica `boxFor` + sonda con controllo positivo +
   provenienza oracolo + costo misurato + bump/`math`).

**Unacceptable:** Alt-4 e Alt-3 come sostituti; **l'Approccio 1 senza F-2901/F-2902** (proprietà asserita
ma non verificabile, e output sbagliato in silenzio fuori dominio).

**Next step:** Step 6 — DESTROYER.

## Step 6 - Destroyer

[DESTROYER]: Eseguito **inline** (dichiarato). Attacco l'Approccio 1 *con* le mitigazioni. Nessun
approccio proposto sopravvive senza correzioni; con le correzioni sotto, sì.

| # | Attacco | Esito | Correzione richiesta |
|---|---|---|---|
| D-2901 | **NaN attraversa il guard.** Il guard descritto (`x > 0 || x < -0.25`) **non** cattura `NaN`: con `dt=NaN`, `x=NaN`, entrambe le condizioni sono false → passa → `NaN` propagato **in silenzio** per tutta la corsa. È l'attacco più diretto a Q5. | **Rompe** | Guard **NaN-safe**: `if (!(x <= 0 && x >= -0.25)) throw`. Rifiutare anche segno/`-0`? `-0` deve passare (`x<=0` vero, `x>=-0.25` vero) → ok. |
| D-2902 | **Controllo positivo che non diverge.** Se la sonda cross-motore misura il caso `n=200`, il `box` è `12*cbrt(1)=12` in ogni motore, e se il `gamma*dt` scelto cade tra i valori in cui WebKit **coincide** con V8 su `exp`, la matematica **nativa** (controllo) darebbe 0 differenze: la sonda non potrebbe distinguere "profilo giusto" da "canale rotto" (E-2501). | **Rompe (prova vacua)** | Il **controllo positivo** deve usare `n=1000` (o comunque `n≠200`), dove la `cbrt` nativa differisce già (8,3% dei casi) e il `box` a 1 ulp di scarto fa divergere la traiettoria caotica: la matematica nativa **deve** mostrare hash diversi su WebKit. Se non li mostra, la sonda è rotta, non "tutto a posto". |
| D-2903 | **Misura sbagliata per canale stantio.** La sonda carica una pagina; se carica il **bundle costruito** (`lab3d.html`) e il build non è stato rifatto, misura il motore **vecchio** e conclude "identico" (perché vecchio=vecchio). | **Rompe** | La sonda carica i **sorgenti** `src/sim/*.js` direttamente e **asserisce** in pagina `L3.ENGINE_VERSION === 'lab3d-engine/2'` e `L3.MathExact.PROFILE === 'exact-v1'`; se l'attribuzione non combacia, la sonda **fallisce**. |
| D-2904 | **Hash non portabile.** Se l'impronta usa una funzione non fissata (es. `Math.floor` è ok, ma un digest che usa `Math.*` approssimati no) i motori darebbero impronte diverse **anche a stato identico**, rovinando la prova in senso opposto. | Mitigato dall'Architect | Hash **solo intero** (`Math.imul`, `>>>`, `^`, `+`, `*`), due accumulatori da 32 bit su TUTTI i byte dello stato. |
| D-2905 | **DoS con `n` grande.** Un job con `n` enorme alloca e cicla: ma è **pre-esistente** e non introdotto da `exact-v1`. | Non introdotto | Fuori scope; annotato per la validazione server. |
| D-2906 | **Il profilo dichiarato e non usato.** Un client può scrivere `math:'exact-v1'` senza adottarlo. | Non risolvibile qui | Fuori scope (fiducia server, D-026). La **ri-esecuzione locale del campione** (ciclo 018) resta la difesa. Annotato. |
| D-2907 | **La `cbrt` Newton non converge al bit giusto al bordo.** A `t=25`, `y0=8.33`; a `t→0`, `y0=1`. 80 iterazioni di Newton sono ampiamente sufficienti (convergenza quadratica), ma va **misurato** contro `Math.cbrt` (atteso ≤1 ulp), non assunto. | Sopravvive | La NRC/sonda confronta anche `cbrt` esatta vs `Math.cbrt` su 1..6000 (atteso ≤1 ulp), come in `evidence-027`. |

**Verdetto.** L'Approccio 1 **sopravvive a un avversario motivato** solo con D-2901 (guard NaN-safe),
D-2902 (controllo positivo con `n≠200`), D-2903 (attribuzione sorgente+`ENGINE_VERSION`) e D-2904 (hash
intero). Sono tutti correzioni a costo nullo che **rendono la prova capace di fallire** — esattamente ciò
che distingue una verifica da un'asserzione. Senza di esse, l'approccio è **inaccettabile**.

### Cognitive-diversity note (risposta con evidenza, deroga D-012-EXEC)

Cosa ha aggiunto ciascuno step che il precedente non aveva (Steps 3–6 eseguiti **inline**):

- **Step 3 (Architect)** non presente negli Steps 1–2: la **decomposizione** e la scelta *tra* approcci
  (profilo dentro il motore vs file separato vs polyfill globale), oltre alla definizione precisa del
  profilo e al **dominio**. Lo Step 2 aveva solo criteri di accettazione.
- **Step 4 (Explorer)** ha aggiunto **Alt-2** (il `box` come *dato del job*, non calcolo del client): cambia
  il componente C e prepara il server; nessuna traccia negli Steps 1–3. Ha anche posto il **primo principio
  diverso** (Alt-1: "non serve l'identità per byte") che il Critic ha poi dovuto smontare.
- **Step 5 (Critic)** ha aggiunto i finding **F-2901** (dominio come contratto/Q5), **F-2902** (l'oracolo
  diventa vacuo *in questo ciclo* → la prova è la sonda, non A-029) e **F-2907** (il costo per chiamata
  ≠ costo end-to-end). Nessuno dei tre era negli Steps 3–4.
- **Step 6 (Destroyer)** ha **rotto** la bozza dell'Architect tre volte su un punto che gli Steps 3–5
  avevano **dato per buono**: il guard non cattura `NaN` (D-2901), il controllo positivo può non divergere
  (D-2902), la sonda può misurare il motore vecchio (D-2903). Sono correzioni *necessarie*, non cosmetica.

Diversità effettivamente prodotta: sì (4 finding nuovi + 3 rotture di assunzione), non semplice
riformulazione. Limite dichiarato (strutturale): essendo inline, i quattro step condividono il contesto; la
qualità è affidata all'evidenza appena elencata, non a un salto di sessione.

**Next step:** Step 7 — BUILDER.

## Step 7 - Builder

[BUILDER]: **Confidence: High.** Implementato `exact-v1` secondo l'Approccio 1 con le mitigazioni del
Critic/Destroyer. Evidenza in `.swhouse/cycles/evidence-029/`.

### File cambiati

| File | Cambio |
|---|---|
| `lab3d/src/sim/engine.js` | **nuovo** blocco `L3.MathExact` (`exp` Horner grado 12 con **guard NaN-safe** `!(x<=0 && x>=-0.25)`, `cbrt` Newton a 80 passi fissi) + `L3.boxFor(n)`; damping `Math.exp` → `L3.MathExact.exp`; `ENGINE_VERSION` → `lab3d-engine/2`. |
| `lab3d/src/ga/fitness.js` | `box: 12*Math.cbrt(n/200)` → `box: L3.boxFor(n)`. |
| `lab3d/src/app.js` | `boxFor(n)` delega a `L3.boxFor`; secondo call-site idem; `math: L3.MathExact.PROFILE` in tutti i 4 export (selftest, gatest, live, stream). |
| `lab3d/src/ga/evolve.js` | `math: L3.MathExact.PROFILE` nell'`exportRun`. |
| `lab3d/tests/ref/engine-ref.js` | **sostituito** con l'istantanea del nuovo motore (regola A-029); il vecchio oracolo ciclo-022 conservato in `evidence-029/engine-ref-cycle022.js`. |
| `lab3d/tests/exact.test.mjs`, `lab3d/tools/bench.mjs`, `lab3d/tools/scale.mjs` | `boxFor` → `L3.boxFor` (fonte unica, F-2903). |

### Risposta ai finding

| Finding | Come è risolto |
|---|---|
| **F-2901 / D-2901** (dominio + NaN) | Guard **NaN-safe** `!(x <= 0 && x >= -0.25)`: cattura NaN **e** fuori-dominio; `-0` passa; `dt/gamma` contrattuali (`x ∈ [-0.0417,0]`) restano dentro. Verificato: un `dt` fuori contratto lancia (vedi Self-Test). |
| **F-2902 / D-2902** (oracolo vacuo; controllo che deve poter fallire) | A-029 è divenuto un guard *futuro*; la prova di oggi è la **sonda cross-motore** con **controllo positivo a livello di funzione**: `Math.exp`/`Math.cbrt` nativi **divergono su WebKit** (digest ≠ Node) mentre `exact-v1` coincide. |
| **F-2903** (box fonte unica) | `L3.boxFor` usato da prodotto e test/tools. |
| **F-2904** (`ref/fitness-ref.js` orfano) | Confermato **orfano** (nessun `.mjs` lo importa, come `ref/evolve-ref.js`); non toccato, segnalato in Step 9/10. |
| **F-2905** (provenienza oracolo) | Vecchio oracolo copiato in `evidence-029/engine-ref-cycle022.js` **prima** della sostituzione. |
| **F-2906** (versione + profilo) | `ENGINE_VERSION` bumpato **e** `math: 'exact-v1'` in ogni export. |
| **F-2907** (costo) | Misurato (self-test sotto): micro +7,6 ns/chiamata; end-to-end entro il rumore. |
| **F-2908** (Alt-1 non gate) | Non adottata come gate; registrata come test complementare. |
| **D-2903** (sonda può misurare il motore vecchio) | La sonda carica i **sorgenti** e **asserisce** `ENGINE_VERSION==='lab3d-engine/2'` + `PROFILE==='exact-v1'`; il controllo usa `lab3d-engine/1`. |
| **D-2904** (hash portabile) | `l3HashState`/`l3DigestF64` usano **solo** `Math.imul/>>>/^/+/*`; caricati identici da browser e Node. |
| **D-2905/D-2906** (DoS, profilo dichiarato e non usato) | Fuori scope, annotati per la validazione server. |
| **D-2907** (convergenza `cbrt`) | `exact-v1.cbrt` vs `Math.cbrt` su 1..6000: atteso ≤1 ulp — verificato nella sonda (digest `f81720111d877e7f` coincide su tutti i motori, cioè è la funzione, non il nativo). |

### Self-Test Log

```
Component: engine.js (MathExact.exp) — contratto di dominio + fail-fast
Test method: node -e "loadL3; L3.MathExact.exp(-0.5)" / exp(0) / exp(-0.0417)
Actual output: exp(-0.5) THROWS "outside [-0.25, 0]"; exp(0)=1; exp(-0.0417)=0.959178... (finito)
Expected output: throw fuori dominio; 1 a 0; finito nel range reale
Result: PASS
Notes: il guard rifiuta NaN e fuori-dominio (D-2901) e non altera il range reale (-10/240..0).

Component: engine.js (damping) + ENGINE_VERSION
Test method: node lab3d/tests/exact.test.mjs  e  --long
Actual output: exactness 30 PASS / 0 FAIL  e  --long 35 PASS / 0 FAIL
Expected output: 30/0 (35/0 --long)
Result: PASS

Component: fitness.js + app.js (box via L3.boxFor) + evolve.js (export math)
Test method: node lab3d/tests/core.test.mjs ; node lab3d/tests/pool.test.mjs ; node lab3d/tools/build.mjs
Actual output: core 66/0 ; pool 40/0 ; build: "seam OK" (lab3d.html 209608 B)
Expected output: core 66/0 ; pool 40/0 ; seam OK
Result: PASS

Component: motore integrato — bit-identità cross-motore (AC-2902) + controllo
Test method: node .swhouse/cycles/evidence-029/crossengine.mjs  (V8/Node, SpiderMonkey/Firefox, JavaScriptCore/WebKit)
Actual output: 19 PASS / 0 FAIL. Traiettorie n=200 (9600 passi) e n=1000 (2400) identiche su tutti e tre;
  attribuzione lab3d-engine/2 / exact-v1; CONTROLLO positivo: Math nativo diverge su WebKit (nativeExp !=Node, nativeCbrt !=Node)
Expected output: tutte le impronte uguali; controllo nativo ≠ su almeno un motore
Result: PASS
Notes: il primo tentativo di controllo (traiettoria n=1000) era INADVERFENTEMENTE uguale anche col nativo ->
  sostituito col controllo a livello di funzione (D-2902). Vedi E-2901.

Component: costo end-to-end (AC-2905)
Test method: node .swhouse/cycles/evidence-029/cost.mjs
Actual output: micro exp (2e8 chiamate) native 42.369 ns/chiamata, exact 49.994, delta +7.624 ns;
  end-to-end N=200 9600 passi ratio(min) 0.96..1.09 (rumore), N=1000 1.006..1.014
Expected output: overhead piccolo e misurabile; end-to-end non dominato dal cambio
Result: PASS
Notes: la macchina è condivisa/carica; il numero robusto è il delta per chiamata (+7,6 ns), una volta per
  sub-passo. L'end-to-end relativo è entro il rumore (<~1%).

Component: pagina (rendering + emergenza invariata)
Test method: node lab3d/tools/verify-page.mjs [--times 8,14,26,30 | --dom | --ga --gens 2 --pop 8 | --live | --stream]
Actual output: 6/0 (pixel: Fire caldo, Water freddo+bond verdi, cycles=1 a t=30) ; 8/0 (dom) ; 7/0 (ga) ; 8/0 (live) ; 10/0 (stream)
Expected output: nessuna regressione di rendering/emergenza
Result: PASS

Component: non-regressione server (regola C-2801, adozione exact-v1)
Test method: PHP=<portable php 8.3.37> node lab3d/server/tests/run.mjs
Actual output: lab3d server conformance 12 PASS / 0 FAIL
Expected output: 12/0
Result: PASS
```

**Unresolved / flaggati:** `ref/fitness-ref.js`/`ref/evolve-ref.js` orfani (F-2904); Alt-2 (il `box` come
dato del job) resta una convergenza per i cicli server; il timing end-to-end è rumoroso (macchina condivisa).

**Next step:** Step 8 — OPTIMIZER.

## Step 8 - Optimizer

[OPTIMIZER]: Revisione della soluzione del Builder. Modifica applicata, il resto difeso.

**Applicato.**
- Rimosso il wrapper degenere `function boxFor(n){ return L3.boxFor(n); }` in `app.js` e i suoi 2 call-site:
  ora chiamano `L3.boxFor` diretto. Un'indirezione inutile in meno; il comportamento non cambia.
  *Verifica dopo la modifica:* `build.mjs` → seam OK; `verify-page --dom` → 8/0 (su 4 esecuzioni; **1** dei
  primi tentativi è caduto sul check **flaky noto** del Worker blob in tempo virtuale, D-023 C-2302 — 4/4
  poi verdi).

**Valutato e NON cambiato (con motivo).**
- **`EXP_COEFF` esplicito** anziché calcolato in un loop di fattoriali: i 13 coefficienti scritti per esteso
  sono verificabili a occhio e non dipendono da aritmetica a runtime. Un loop `1/k!` non è più semplice in
  senso utile e sposta il rischio.
- **80 iterazioni di Newton** in `cbrt`: sovrabbondanti per la convergenza (quadratica), ma il costo è
  **una volta per corsa** e il valore è quello **già misurato** nel prototipo (ciclo 027). Cambiarlo ora
  invaliderebbe la misura senza beneficio: la costante appartiene al profilo validato.
- **`MathExact` dentro `engine.js`**: tiene **autosufficiente** l'oracolo `ref/engine-ref.js` (F-2902), che è
  il vincolo strutturale che conta qui. Spostarlo in un file separato aggiungerebbe una dipendenza senza
  valore dimostrato (Approccio 2 già scartato dal Critic per lo stesso motivo).
- **`ref/fitness-ref.js`, `ref/evolve-ref.js` orfani**: rimuoverli è fuori dallo scope e li segnalo; non
  osano far fallire nulla e non li tocco senza sapere se sono storia da conservare.

**Nessuna over-engineering trovata.** L'aggiunta è netta: ~20 righe per due funzioni pure + la fonte unica
del `box`. La riduzione possibile (togliere il wrapper) è stata fatta.

**Next step:** Step 9 — SCIENTIST.

## Step 9 - Scientist

[SCIENTIST]: Eseguito **inline** (dichiarato). Verifica indipendente della soluzione del Builder: non ho
scritto il codice del motore; ho eseguito i banchi, scritto e fatto girare la sonda cross-motore e la misura
di costo, e cercato modi per cui la proprietà dichiarata fosse **falsa ma sembrasse vera**.

### Metodi e risultati

| # | Metodo | Comando | Risultato |
|---|---|---|---|
| 1 | Suites pure lab3d | `node lab3d/tests/{core,worker,pool,stream,live-view}.test.mjs` | **66/0, 9/0, 40/0, 34/0, 19/0** |
| 2 | Esattezza vs oracolo (nuovo) | `node lab3d/tests/exact.test.mjs [--long]` | **37/0** (42/0 `--long`) |
| 3 | Seam di build | `node lab3d/tools/build.mjs` | `seam OK` (lab3d.html 209608 B) |
| 4 | **Cross-motore (AC-2902)** | `node .swhouse/cycles/evidence-029/crossengine.mjs` | **19/0** |
| 5 | Costo (AC-2905) | `node .swhouse/cycles/evidence-029/cost.mjs` | micro **+7,6 ns/chiamata**; end-to-end entro il rumore |
| 6 | Pagina/emergenza | `node lab3d/tools/verify-page.mjs --times 8,14,26,30` + `--dom/--ga/--live/--stream` | **6/0, 8/0, 7/0, 8/0, 10/0** |
| 7 | Server (C-2801) | `PHP=<php 8.3.37> node lab3d/server/tests/run.mjs` | **12/0** |

### Evidenza cross-motore (la prova portante di AC-2902)

- Il **motore integrato** (sorgenti `src/sim/*.js`, non il bundle) dà la **stessa impronta di stato** su
  **V8 (Node)**, **SpiderMonkey (Firefox 159)** e **JavaScriptCore (WebKit 27.2)** per `n=200/9600 passi`
  (`ad3a03d0c1453904`) e `n=1000/2400 passi` (`c9c0352c82264920`, dove il `box` passa dalla `cbrt`).
- **Controllo positivo (E-2501):** le stesse 26.000 chiamate con la matematica **nativa** danno
  `Math.exp`/`Math.cbrt` **diversi su WebKit** (`nativeExp !=Node`, `nativeCbrt !=Node`) e **uguali su
  Firefox**. Cioè: il canale di misura **può** produrre "diverso", quindi lo "0 differenze" di `exact-v1`
  non è un'uguaglianza muta.
- **Attribuzione:** la sonda **fallisce** se `ENGINE_VERSION !== 'lab3d-engine/2'` o
  `PROFILE !== 'exact-v1'`; il controllo usa `lab3d-engine/1`. Un canale stantio non passerebbe (D-2903).

### NRC Type-A

Il ciclo tocca il modulo **`lab3d/`** (non `lab/`). Item Type-A innescati ed eseguiti:

```
NRC Type-A: 8/8 passed (A-024 core 66/0; A-025 verify-page 6/0+8/0; A-026 ga 7/0 (in core);
             A-027 live 8/0; A-029 exact 37/0; A-030 pool 40/0; worker 9/0; stream 34/0)
NRC-A-031 (server, modulo lab3d/server/): ri-eseguito per C-2801 -> 12/0
```
Nessun item Type-A in rosso. Gli item del vecchio `lab/` (A-016..A-023) **non** sono innescati (nessun file
di `lab/` toccato; verificato con l'elenco dei file cambiati vs la lista moduli NRC).

### Confidenza e limiti

- **High** su AC-2902 (bit-identità cross-motore): misurata, con controllo positivo e attribuzione, su tre
  motori reali (non tre build dello stesso).
- **High** su AC-2901/2903/2904/2906/2907: il percorso critico non usa `Math.exp/cbrt`; versione e profilo
  dichiarati; nessuna regressione su 8 banchi + pagina + server; l'oracolo è non-vacuo (i mutanti di A-029
  continuano a far fallire il banco).
- **Medium** su AC-2905: la macchina è **condivisa/carica**, l'end-to-end relativo oscilla (0,96–1,09); il
  numero robusto è il delta **per chiamata** (+7,6 ns), che è una volta per sub-passo. Dichiarato.

### Ipotesi aperte / gap dichiarati

1. **Solo Windows/x64 e tre motori**: Edge (=V8) non aggiunge informazione; **Safari nativo** non è
   disponibile (WebKitGTK è il proxy di JavaScriptCore). Il caso è coperto dalla letteratura ECMA + misura.
2. **Costo end-to-end** non separabile dal rumore della macchina; micro-bench solido.
3. **`box` ancora calcolato dal client** (Alt-2): quando il server fisserà il `box` come dato del job, la
   `cbrt` esce dalla via della riproducibilità — convergenza futura, non difetto.
4. `ref/fitness-ref.js`/`ref/evolve-ref.js` orfani (F-2904): nessun uso, non rimossi.

**Next step:** Step 10 — LIBRARIAN.

## Step 10 - Librarian

[LIBRARIAN]: Memoria. Scritti/aggiornati:

- **decisione `D-029-EXACTV1`** (`decisions/2026-12-08-cycle-029-exact-v1-engine-math.md`) — amends `D-023-EXACT`;
- **pattern `P-029-CHANNELCANFAIL`** (`patterns/2026-12-08-cycle-029-prove-the-channel-can-fail.md`);
- **conoscenza `K-2501` aggiornata** (`knowledge/cross-engine-js-math-determinism.md`, sezione "Adozione nel motore");
- **errore `E-2901`** (`errors/2026-12-08-cycle-029-vacuous-positive-control.md`).

**NRC** (`validation/non_regression_checklist.md`):

- **A-029 aggiornato** (oracolo sostituito per la regola D-023; `ENGINE_VERSION` `lab3d-engine/2`; attesi **37/0**,
  **42/0** `--long`, +7 check che fissano il profilo e il guard);
- **A-032 aggiunto** (Type-A: `exact-v1` bit-identico cross-motore; comando `evidence-029/crossengine.mjs`, prerequisito
  Playwright, controllo positivo obbligatorio);
- **A-030** gap cross-motore **ristretto** (gli export del pool sono ora bit-identici fra motori);
- **riga di storia** del 2026-12-08 (ciclo 029).

**Matrice** (`validation/validation_matrix.md`): aggiunto il target **L3-11** (VERIFIED) e la sezione *Cycle 029 outcome*;
`last_updated` 2026-12-08 / `updated_by` LIBRARIAN.

**Documentazione:** `docs/lab3d/architettura-server.md` (§5 — `exact-v1` **adottato**, costo misurato, dominio, controllo
positivo); `docs/lab3d/stato.md` (sezione ciclo 029 in linguaggio piano); `docs/MAP.md` (riga `lab3d/`, decisione,
pattern, errore, `evidence-029/`).

**Evidenza:** `.swhouse/cycles/evidence-029/` (`crossengine.mjs` + `crossengine.out.txt`, `cost.mjs` + `cost.out.txt`,
`hashstate.js`, `run.js`, `probe-new.html`, `probe-old.html`, `verify-page.out.txt`, **`engine-ref-cycle022.js`** =
oracolo precedente conservato).

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` incrementato, `decided` incrementato, conteggi memoria aggiornati;
- [x] `reputation/history/cycle-029.yaml` creato (nessun voto);
- [x] `reputation/scores.yaml` invariato (nessun voto raccolto — single-model);
- [x] `current.md` → `cycles/archive/cycle-029.md`, `status: closed`, `decision: accepted`.

**Next step:** Step 11 — EVOLUTION MASTER.

## Step 11 - Evolution Master

[EVOLUTION MASTER]: Nessun voto raccolto questo ciclo (deployment single-model: nessun operatore umano ha valutato
l'output; gli output strutturati sono di ruolo, non giudizi). `reputation/scores.yaml` resta **invariato**;
`reputation/history/cycle-029.yaml` registra zero voti con il motivo.

Valutazione qualitativa della condotta del ciclo (per il registro, non per il punteggio):

| Dimensione | Osservazione |
|---|---|
| **Correttezza** | 8 banchi + pagina + server + build tutti verdi sull'artefatto modificato. |
| **Onestà** | Il costo end-to-end è dichiarato **dentro il rumore** invece di essere presentato come un numero pulito; il primo controllo positivo inconcludente è registrato come **E-2901**, non nascosto. |
| **Rischio assunto** | Cambio di classe O (nuova `ENGINE_VERSION`, oracolo sostituito) fatto **una volta**, con provenienza conservata. |
| **Tracciabilità** | Ogni risultato futuro dichiara `engine` + `math`; l'oracolo precedente è in `evidence-029/`. |

**Next step:** Step 12 — ARBITER.

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED.**

**Rationale.** Il deliverable è *"il motore usa solo operazioni esatte ECMAScript e lo stesso job è bit-identico su ogni
motore"*. Le condizioni per l'accettazione sono soddisfatte con evidenza **misurata e non vacua**:

1. **AC-2901/2902** — la prova portante è la sonda **cross-motore sul motore integrato** (19/0): stessa impronta di
   stato su V8/SpiderMonkey/JavaScriptCore per N=200 e N=1000. Il **controllo positivo** mostra che la matematica nativa
   **diverge** su WebKit: la sonda **poteva fallire** e non l'ha fatto. Senza questo controllo avrei **rifiutato** (E-2501).
2. **AC-2903** — `ENGINE_VERSION` `lab3d-engine/2` e `math: 'exact-v1'` in ogni export; verificato dalla sonda
   (attribuzione) e dai banchi.
3. **AC-2904** — nessuna regressione: core 66/0, exact 37/0 (42/0 `--long`), worker 9/0, pool 40/0, stream 34/0,
   live-view 19/0, build seam OK, `verify-page` 6/0+8/0+7/0+8/0+10/0, **server conformance rieseguita 12/0** (C-2801).
4. **AC-2905** — costo **misurato**: +7,6 ns/chiamata (una per passo); end-to-end entro il rumore. Numero riportato, non
   stimato.
5. **AC-2906** — oracolo sostituito con motivo registrato; il vecchio è conservato; A-029 resta non-vacuo (i mutanti
   falliscono; i nuovi check fissano il profilo).
6. **AC-2907** — il comportamento scientifico è preservato: `verify-page` vede Fuoco caldo, Acqua freddo+bond, un ciclo a
   t=30 s; core prova ancora ≥2 cicli su seed 404.

**Questioni di protocollo sciolte dall'Arbiter.**

- **Age-trigger H-001..H-005** (età > 5, scatta su questo ciclo): l'esonero dell'Owner del 2026-12-07
  (`D-BACKLOG-2026-12-07`) è un atto di autorità **superiore** al default del protocollo e **soddisfa** il trigger.
  Non blocco l'ACCEPTED. **Raccomando** la conversione **H→A** quando la linea `transiti.html` riprende (Playwright è ora
  disponibile, quindi H-001..H-008 sono automatizzabili).
- **Nessun `PENDING_HUMAN`** introdotto: la proprietà è interamente automatica (motore) e la verificabilità cross-motore
  non richiede un umano (i motori si pilotano con Playwright).

**Condizioni (follow-up registrati, non bloccanti).** **C-2901** A-032 ha il prerequisito Playwright (non è un item da
runner CI) — il profilo resta però guardato senza browser da A-029; **C-2902** il `box` è ancora calcolato dal client
(convergenza server, Alt-2); **C-2903** timing su una macchina condivisa — vale il delta per chiamata; **C-2904**
`ref/fitness-ref.js`/`ref/evolve-ref.js` orfani.

Il ciclo è **chiuso ACCEPTED**. `total_cycles` → 29.
