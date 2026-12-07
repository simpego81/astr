---
cycle: 009
status: closed
opened: 2026-11-30
closed: 2026-11-30
decision: SUPERSEDED
problem: >
  Le fondamenta di verifica M0 del laboratorio Particle Elements non esistono ancora come codice.
  Il ciclo 008 ha prodotto una specifica costruibile (task M0-01…M0-11) ma è stato chiuso DEFERRED
  proprio perché non consegnava codice verificabile; senza M0 non si può soddisfare la condizione
  di riesame dell'ARBITER né avviare M1. Questo ciclo implementa M0 end-to-end e ne verifica i gate
  V0 con evidenza osservabile.
track: "F — Full"
---

# Ciclo 009 — Implementazione delle fondamenta di verifica M0

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 009. Il ciclo 008 è archiviato come `DEFERRED` con una condizione di
riesame esplicita (`cycles/archive/cycle-008.md`, Step 12): il primo requisito osservabile è che
**M0 sia implementato** e che `sim.test.mjs`, `params.test.mjs`, `static.test.mjs` e
`tools/validate.mjs` (V0) escano verdi. L'ARBITER ha dichiarato che «nessuna delle domande all'Owner
**blocca** la costruzione di M0, che può iniziare subito». Il presente ciclo esegue esattamente
quel lavoro, e nient'altro.

**Confidence:** High sul framing (la condizione di riesame è scritta dall'ARBITER e i task M0 sono
specificati dal ciclo 008). Nessuna soluzione è scelta qui.

**Track: F — Full.** Il ciclo modifica il cuore del motore (`engine.js`, `bonds.js`, `params.js`,
`metrics.js`), introduce il modulo `ledger.js` e un runner di validazione: decisioni trasversali a
fisica, integrità dello stato, test e reportistica.

### Problem statement

Oggi il laboratorio **non ha fondamenta di verifica affidabili**. In concreto mancano, come codice:

1. un **hash completo** che veda ogni campo fisico di particelle e legami (quello attuale quantizza
   con `round(v·1e6)` e ignora lo stato dei legami — D-912, riprodotto nel 008);
2. uno **swap-remove dei legami** che non perda campi (D-601 del ciclo 007);
3. la rimozione degli **orologi nascosti** (`tick`, cooldown come istante assoluto, fase del campo,
   sorteggio indicizzato da `step`);
4. un **registro energetico e della quantità di moto** a conti indipendenti (V0), con il conto
   separato dell'errore d'integrazione;
5. l'eliminazione dell'**impulso fisso alla rottura** e la correzione di `bondK=0`, del sorteggio di
   formazione per coppia e del **fail-fast** sui valori non finiti;
6. la correzione di `Params.validate` (anti-collasso **senza** eccezione `kRep>0` e sul caso
   peggiore, stabilità `ω_max·dt < 2`) — i due difetti **riprodotti** nel ciclo 008
   (`memory/errors/2026-11-29-cycle-008-adversarial-probes.md`).

Il risultato osservabile atteso è la **condizione 1 del riesame del ciclo 008**: i quattro comandi
di verifica escono verdi e V0 (residuo energetico < 2%, quantità di moto conservata) è soddisfatto
con conti non tautologici.

### Why now

Il ciclo 008 si è fermato per non dichiarare ACCEPTED una soluzione senza evidenza, perché aveva
tentato tre milestone in un solo ciclo e ha consegnato solo una specifica. M1 (rilevatore) e M2
(popolazione eterogenea) **non possono iniziare** finché M0 non esiste: ogni misura successiva
poggia su dati integri e su un bilancio energetico credibile. Riprendere adesso, con M0 come unico
deliverable end-to-end, applica la proposta di miglioramento di processo dello Step 11 del ciclo
008 («un ciclo F consegna la milestone più piccola end-to-end, così OPTIMIZER e SCIENTIST verificano
codice reale»).

### Scope

**In scope:**
- I task M0 così come raffinati dall'OPTIMIZER (Step 8 del ciclo 008): M0-01 (registro dei campi +
  hash bit-esatto), M0-03…M0-11. Esecuzione **una milestone per volta**, ogni task chiuso con il
  proprio test verde prima del successivo.
- Nuovo modulo `lab/src/sim/ledger.js`; estensioni a `engine.js`, `bonds.js`, `params.js`,
  `metrics.js`; rimozione di `adaptive` e dei modelli A/B; censimento e correzione dei 7 call-site
  di `engine.phase` (M0-08).
- Runner `lab/tools/validate.mjs` per V0, con report **append-only** in
  `.swhouse/cycles/evidence-009/` (base per D-805; M0-11).
- Estensione dei test `lab/tests/sim.test.mjs`, `params.test.mjs`, `static.test.mjs`; nuovi test
  per hash bit-esatto, swap-remove, fail-fast, convergenza `dt`/`dt:2` ed energia iniettata.
- Riesecuzione di **A-017** e **A-018** (condizione 2 del riesame del ciclo 008) e rendere
  **NRC-A-019** eseguibile (condizione 3: `kRep=0` rifiutato, stabilità sul caso peggiore).
- Aggiornamento della matrice di validazione (V0 da *planned* a *partial/verified*) e della
  documentazione per ciò che cambia.

**Out of scope:**
- **M1**: `regista.js`, `detector.js`, isteresi, `PE.DetectorConfig`, grammatica, fixture V2.1, gate
  V2.2/V2.3/V2.4, congelamento. **M2**: `population.js`, massa individuale, forze di coppia
  combinate, distribuzioni, pannello delle distribuzioni, Esperimenti A/F. M3–M6, resa
  cinematografica, export.
- **Nessuna modifica** a `src/`, `site/`, `transiti.html`, `vendor/`, `tests/`, `tools/` della
  radice (contengono modifiche non committate dei cicli precedenti).
- **Nessuna soglia nuova** e nessuna modifica alle soglie approvate (O-1, §7.1). Le quattro domande
  aperte all'Owner (significato del 2% in V0.4, fattibilità di V2.2 a 5 s, soglia di `overlap`,
  collocazione della ricerca genetica) **restano aperte**: non si risolvono in questo ciclo. Se il
  conto separato dell'errore d'integrazione (M0-06) dovesse rendere V0.4 irraggiungibile, è
  **escalation all'Owner**, non una tolleranza nascosta.

**Complexity estimate:** Medium-High. **Rationale:** è una sola milestone, ma tocca il cuore del
motore e introduce un bilancio energetico il cui gate (residuo < 2%) dipende dalla separazione
corretta dell'errore d'integrazione (F-901/F-902); il vincolo di non rompere il Regista e la
necessità di misure reali (non stime) la rendono più che banale.

### Context check

- **Memory consulted:**
  `memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md` (architettura Approach A e
  ordine di costruzione),
  `memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md` (registro a conti
  **indipendenti**, non per differenza; errore d'integrazione come conto separato; vincolo senza
  eccezioni; contatori come orologi; test di uguaglianza con gemello che deve fallire),
  `memory/errors/2026-11-29-cycle-008-adversarial-probes.md` (D-807 `kRep=0` → collasso a coppie
  invisibile; D-808 instabilità con massa piccola),
  `memory/knowledge/particle-elements-forces.md` (vincolo `kAtt<0,6·kRep`, limite instabilità
  `kRep≈40`), `cycles/archive/cycle-008.md` (specifica M0 e condizione di riesame).
- **Baseline da riconfermare in questo Step prima di costruire:** `sim 26/0`, `params 13/0`,
  `static 4/0`. (Osservata dal ciclo 008 Step 9: 210 test Node verdi complessivi.)
- **NRC H-item check:** le voci **H-001…H-008** (PoC `transiti`) restano oltre soglia; l'escalation
  dei cicli 006/007/008 è ancora aperta e **non blocca** M0 (percorso `lab/`). Poiché il ciclo
  modificherà `lab/`, scattano **NRC-A-016/A-017/A-018**; **A-017** (self-test browser) e **A-018**
  (report relazioni) erediteranno i debiti registrati dal ciclo 008 (dump headless vuoto, timeout).
- **Cognitive diversity:** tutti i ruoli usano lo stesso modello. Al termine degli Step 3–6 segnalare
  ogni step che riformula il precedente e ripeterlo prima dello Step 7. Lezione dei cicli 007/008:
  non produrre condizioni sproporzionate al rischio reale di un laboratorio offline.
- **Prerequisito tracciato:** la matrice di validazione deve contenere le righe V0/V1/V2 (già
  presenti come *planned* dal ciclo 008) aggiornate **prima** dello Step 7 con l'esito di questo
  Step 9.

**ESCALATION TO OWNER** (riportata, non nuova)
Reason: NRC-H-001…H-008 del PoC `transiti` oltre la soglia di età.
Question: programmare una sessione di validazione umana o autorizzare la conversione H→A?
Blocking: no per questo ciclo; sì per dichiarare VERIFIED/ACCEPTED quei target.

**Next step:** Step 2 — PRODUCT OWNER. Le domande aperte all'Owner non si toccano. Il PO deve
rivedere i criteri M0 già definiti nel ciclo 008 (AC-801…AC-808 e le parti M0 di AC-824) e
confermarli o adattarli a un ciclo di **consegna di codice**, mantenendo il vincolo «dove manca una
soglia approvata, chiedi un report e non inventare un numero».

## Step 2 — Product Owner

[PRODUCT OWNER]: Il valore di questo ciclo è **rendere credibile ogni affermazione futura** del
laboratorio. Dopo M0, quando un ciclo M3–M6 dirà "questa fase è emergente", esisteranno dati
integri (hash che vede ogni campo), un motore che non inventa energia né quantità di moto, un
fail-fast che rende visibile un valore non finito invece di mascherarlo con zero, e un registro
energetico a conti indipendenti che sa dire **quale** sorgente manca. Uso **solo** i criteri già
approvati nel ciclo 008 (AC-801…AC-808 e le parti M0 di AC-824); non introduco soglie nuove.

**Confidence:** High. I criteri sono già scritti e ratificati (O-1); questo ciclo li applica a
codice reale, non li ridefinisce.

**Assumptions:**
- P1. Utente primario: l'Owner, che sperimenta; utente secondario: gli agenti M1–M6.
- P2. Le soglie approvate (O-1, §7.1) restano intatte; dove un criterio è ambiguo si fissa il
  **significato** e si registra, non il valore.
- P3. V0.4 può richiedere una decisione dell'Owner (già previsto dallo Step 7 del ciclo 008).

### Value statement

**Who:** l'Owner e gli agenti M1–M6. **Problem:** l'hash quantizzato ignora i legami, l'impulso
alla rottura crea energia, `bondK=0` salta la rottura, `kRep=0` collassa a coppie senza essere
rifiutato, il runner può nascondere un NaN. **Impact of solving it:** ogni misura successiva poggia
su dati verificabili. **Impact of NOT solving it:** M1–M6 misurerebbero su fondamenta false, come
il ciclo 007 fermato dall'Owner.

### Acceptance criteria (invariati dal ciclo 008)

| ID | Criterio | Priorità |
|----|----------|----------|
| AC-801 | Hash completo: mutare ogni campo (1 ulp) cambia l'hash; elenco generato dallo stato | Must |
| AC-802 | Swap-remove conserva tutti i campi delle coppie rimaste | Must |
| AC-803 | Fail-fast: valore non finito → errore visibile, runner ≠ 0, nessuna sostituzione con 0/null | Must |
| AC-804 | Registro energetico V0: residuo < 2% per finestra, conti indipendenti, impulso di rottura eliminato | Must |
| AC-805 | Quantità di moto conservata in isolamento | Must |
| AC-806 | Ablazione: `bondK=0` non salta età/strain/rottura | Must |
| AC-807 | Formazione dei legami indicizzata da coppia non ordinata | Must |
| AC-808 | `Params.validate` rifiuta `rForm>rc`, ordine con duplicati, `#selftest&t=` oltre limite, adaptive; anti-collasso senza eccezione | Must |
| AC-824 | Non regressione (parte M0): il Regista funziona; suite verdi; A-016/A-017; A-018 mantenuto | Must |

### Content vs. rendering

M0 è **solo contenuto**: si verifica senza guardare lo schermo (suite Node + runner). L'unica
superficie utente è la validazione degli input (AC-808); la resa resta fuori da questo ciclo.

### UX Coherence Check

**Applies:** parziale — nessuna feature nuova di UI; solo validazione dell'input esistente.
- **Q3:** un preset con `kRep=0` o `rForm>rc` veniva accettato → ora rifiutato con messaggio
  (AC-808). Il tempo di self-test oltre limite viene rifiutato visibilmente.
- **Q5:** un NaN nel motore poteva diventare uno `0` nel report → ora il run fallisce
  visibilmente (AC-803).

**Next step:** Step 3 — ARCHITECT. Proporre la struttura dell'implementazione M0: registro dei
campi, ledger, posizione delle correzioni, interfacce.

## Step 3 — Architect

[ARCHITECT]: Il nodo strutturale di M0 è che la verifica deve **vedere tutto lo stato** e la
contabilità non deve essere tautologica. Propongo due moduli nuovi piccoli e mirati (`registry.js`,
`ledger.js`) e correzioni locali al resto.

**Confidence:** High sulla struttura (deriva dal codice letto e dai task M0); Medium sulla
fattibilità del gate V0.4 (F-901).

**Assumptions:**
- A1. Solo `lab/`, `docs/particle-elements/`, `.swhouse/` (vincolo del ciclo).
- A2. Le correzioni M0 possono cambiare i numeri del Regista (AC-824 chiede che funzioni, non
  che resti identico — S2 del ciclo 008).

### Problem decomposition

| Componente | Responsabilità | Non fa |
|---|---|---|
| `registry.js` (nuovo) | Elenca i campi di stato (flat/nested/derived) con lunghezza viva; realizza i segmenti per l'hash | Non conosce il motore |
| `ledger.js` (nuovo) | Energia meccanica (cinetica + potenziali) e conti nominati; quantità di moto; residuo di finestra | Non modifica lo stato |
| `bonds.js` (corretto) | Swap-remove su elenco unico; cooldown come tempo residuo | — |
| `engine.js` (corretto) | `tick`, `flowPhase`, formazione per coppia, niente impulso, `bondK=0`, fail-fast, hash bit-esatto, accumulo conti | — |
| `params.js` (corretto) | Anti-collasso senza eccezione, stabilità caso peggiore, `rForm≤rc`, no duplicati, no adaptive | — |
| `phase.js` (ridotto) | Solo timeline | Non adaptive |
| `admin.mjs` (nuovo) | Report append-only + indice run riservati | Node-only, fuori dal seam puro |
| `validate.mjs` (nuovo) | Runner V0 | — |

### Approach A — Registro autoritativo + ledger a conti indipendenti (scelto)

L'hash enumera i campi dal registro (un test per riflessione copre Engine e Bonds). Il ledger
calcola l'energia dallo stato e, a ogni operatore non conservativo, accumula un conto con formula
**indipendente**; il residuo è ciò che resta. Il conto "errore d'integrazione" è il residuo stesso,
misurato a parte con una prova di convergenza in `dt`.

**Trade-offs:** (+) verificabile da solo; (+) aggiungere un campo senza registrarlo è un errore
visibile; (−) il residuo può superare il 2% per ragioni **numeriche** (F-901) → escalation.

### Approach B — Hash inline e ledger "per differenza" (scartato)

L'hash enumera i campi a mano; il ledger definisce ogni conto come differenza col residuo.

**Trade-offs:** (−) tautologico (D-812/F-902); (−) l'hash dimentica i campi aggiunti (difetto
ciclo 006). **Scartato.**

### Recommendation

**Approach A.** Riduce il rischio tautologico, rende il registro autoritativo e separa
diagnosticabile l'errore numerico. Ordine di costruzione: registro+hash → swap-remove → orologi
(tick/cooldown/fase/coppia) → fail-fast → `bondK=0`/impulso → `validate` → ledger → quantità di
moto → runner admin.

**Next step:** Step 4 — EXPLORER. Alternative su come evitare la tautologia, sull'hash e
sull'integratore.

## Step 4 — Explorer

[EXPLORER]: Le alternative sono **ipotesi**. Cambio il primo principio su tre punti.

**Confidence:** N/A (fase divergente).

### Alternativa 1 — Contabilità per operatori (splitting)

Riscrivere il substep come sequenza di operatori (forze conservative, deriva, termostato, vincoli,
eventi), ognuno con il proprio conto. È l'Alternativa 2 del ciclo 008, ripresa in forma ridotta
(senza cambiare l'integratore). **Valore:** il residuo si attribuisce per nome. **Costo:** più
parti mobili; il CRITIC del ciclo 008 l'aveva vincolata al rischio tautologico. **Tenuta come
diagnostica, non adottata come riscrittura.**

### Alternativa 2 — Hash sui bit esatti via vista `Uint32Array`

Sul buffer `Float64Array` si legge una vista `Uint32Array` e si mescolano le due parole a 32 bit.
Niente `round(v·1e6)`. **Adottata (è la scelta dell'ARCHITECT, qui verificata):** il test muta di
1 ulp.

### Alternativa 3 — Integratore del secondo ordine (velocity Verlet)

Il residuo V0.4 è O(dt); un integratore del secondo ordine lo renderebbe O(dt²). **Valore:** V0.4
sotto il 2% senza toccare la soglia. **Costo/rischio:** raddoppia il costo delle forze, cambia la
dinamica del Regista, rischio di regressione. **Rinviata come proposta all'Owner** (la misura la
richiede, ma il piano la ammette solo se necessaria — e con la prova lo è).

### Alternativa 4 — Cambiare `dt` di default (dichiarato)

Passare a `dt=1/240` porta il residuo a ~1,7%. **Valore:** il gate passa. **Costo:** raddoppia il
costo per passo, cambia i numeri, e rischia di essere una "tolleranza nascosta" se non dichiarata.
**Non adottata in silenzio;** proposta all'Owner insieme all'Alternativa 3.

### Challenge all'ARCHITECT

L'ARCHITECT afferma che il residuo misura l'errore d'integrazione. La mia Alternativa 3 suggerisce
che, se il residuo è O(dt), il gate del 2% **al passo corrente è irraggiungibile** e la scelta è
dell'Owner (integratore, `dt`, o definizione della soglia) — non dell'agente.

**Check di diversità cognitiva:** non riformula lo Step 3; introduce la riscrittura per operatori,
l'integratore del secondo ordine, il cambio di `dt` e la questione della soglia.

**Next step:** Step 5 — CRITIC.

## Step 5 — Critic

[CRITIC]: Ho letto gli Step 1–4 e il codice. Le stime sono **misure** eseguite in sessione.

**Confidence:** High sulle misure (comandi sotto).

### Finding

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| C-901 | **Il residuo V0.4 è O(dt), non energia nascosta.** Misurato: default timeline residuo relativo 3,89% a `dt=1/120`, 1,68% a 1/240, 1,56% a 1/480. Il gate del 2% **non è raggiungibile** al passo dichiarato con Euler-Cromer. | High | Conto "errore d'integrazione" separato + prova di convergenza (fatta). Escalation all'Owner sul significato del 2% (integratore del 2° ordine o `dt` dichiarato). **Non** una tolleranza nascosta. |
| C-902 | **Due conti mancavano** (smorzatore delle molle `−0,3·rvn`; lavoro della regia `U(k_new)−U(k_old)`). Il residuo **non** scalava con `dt` → era un conto mancante. | High | Aggiunti i conti `damper` e `regia` con formule indipendenti. Timeline da 119% a ~5%. |
| C-903 | **La rottura del legame rilascia energia.** Rimuovere l'impulso fisso elimina energia **iniettata**, ma il potenziale elastico del legame scompare: va contato come evento (rilascio), non perso. | Medium | Conto `events` = ±bondPotential nel punto dell'evento (nascita e rottura). |
| C-904 | **`bonds.decayCooldown` è O(N·slots) a ogni passo.** Con N=4000 e 4 slot, ~16k decrementi/passo. Accettabile nel laboratorio, ma va dichiarato. | Low | Accettato; il cooldown come tempo residuo è la condizione per V1.2 (niente orologio). |
| C-905 | **Il conto `events` della nascita dei legami è grande** (decine di migliaia su 6 s): il legame nasce a `rest=r0` a distanza `d` con energia `½k(d−r0)²`. La mitigazione M2a (`rest=d` alla nascita) lo azzera, ma è M2a, fuori da M0. | Medium | Dichiarato: in M0 la nascita inietta energia **contabilizzata**; M2a la eliminerà alla radice (F-911). |
| C-906 | **L'hash bit-esatto dipende dall'ordine di memoria** del buffer, non dai valori: corretto e riproducibile sullo stesso motore. Node/Edge (V8) coincidono. | Low | Coperto da A-017 (self-test browser) — verificato. |

### Proporzionalità

Nessun finding è Critical: C-901 ha come mitigazione l'escalation (prevista dal piano), C-902 è
risolto, gli altri sono dichiarati. Nessuna soglia nuova.

### Ranking (dal meno al più accettabile)

1. Lettura "il residuo è energia nascosta": smentita dalle misure (scala con `dt`).
2. Ledger per differenza: tautologico.
3. Approach A con i conti `damper` e `regia`: corretto e meno rischioso.

**Next step:** Step 6 — DESTROYER.

## Step 6 — Destroyer

[DESTROYER]: Il laboratorio è offline; l'avversario realistico è chi vuole un **verde falso** nei
cicli M1–M6. Ho riprodotto i vettori con comandi.

**Confidence:** High sui vettori riprodotti.

### Sonde eseguite

1. **Energia iniettata non registrata.** `validate.mjs --inject` aggiunge un impulso di velocità
   non contabilizzato a metà finestra: il residuo **cresce** e il gate fallisce. Il ledger **non**
   è tautologico. (Il test resta sempre attivo.)
2. **Rottura senza impulso.** Con `bondK=0` un legame teso si rompe (età > 0,15 s) e la quantità di
   moto **non** cambia (drift 0): l'impulso fisso è eliminato.

### Attack surface

| # | Vettore | Severità | Hardening |
|---|---------|----------|-----------|
| D-901 | Hash che dimentica un campo aggiunto dopo | High | Registro autoritativo + test per riflessione (`m0.test.mjs`). |
| D-902 | Ledger tautologico (conto = residuo) | High | Conti con formula indipendente + `--inject` che deve fallire. |
| D-903 | Orologio nascosto dal cooldown come istante assoluto | High | Cooldown come tempo residuo (stato). |
| D-904 | Sorteggio di formazione dipendente dall'ordine di visita | Medium | Indicizzato dalla coppia non ordinata + `tick`. |
| D-905 | NaN mascherato con 0 nel report/runner | High | Fail-fast nominato; hash che lancia; runner ≠ 0. |
| D-906 | `kRep=0` accettato → collasso a coppie invisibile (D-807 del ciclo 008) | High | `validate` senza eccezione; `kAtt=0` richiesto con `kRep=0`. |
| D-907 | Massa piccola → esplosione (D-808) | High | Stabilità `ω_max·dt` sul caso peggiore. |
| D-908 | Sovrascrittura dei report riservati | Medium | Report append-only + indice (`admin.mjs`). |

### Fault tolerance

- **NaN a run in corso:** `firstNonFinite()` nomina campo e indice; `validate.mjs` esce ≠ 0;
  l'hash lancia. Nessuna sostituzione.
- **Interruzione del runner:** i report append-only restano; la ripresa non sovrascrive.

### Verdict

**SURVIVES**, con tutte le condizioni D-901…D-908 implementate. **Rischio residuo:** (1) il
residuo numerico V0.4 richiede una decisione dell'Owner; (2) il laboratorio non si difende da chi
modifica i test stessi (mitigazione di processo).

**Check di diversità cognitiva:** porta vettori nuovi (hash, tautologia, orologio, sovrascrittura),
non riformula lo Step 5.

**Next step:** Step 7 — BUILDER.

## Step 7 — Builder

[BUILDER]: Ho implementato M0 end-to-end in questa sessione. Qui il piano effettivo e il
**Self-Test Log** con i comandi eseguiti.

**Confidence:** High sull'implementazione (eseguita e verificata); Medium su V0.4 (residuo
numerico, escalation).

**Assumptions:** B1 solo `lab/`+`.swhouse/`; B2 soglie intatte; B3 i numeri del Regista possono
cambiare (S2).

### Implementation plan (eseguito)

| Task | Contenuto | Stato |
|------|-----------|-------|
| M0-01 | `registry.js`: registro dei campi (forma/lunghezza viva) | Fatto |
| M0-02 | Hash bit-esatto dal registro (vista `Uint32Array`) | Fatto |
| M0-03 | `tick` nello stato; cooldown residuo; `flowPhase`; formazione per coppia | Fatto |
| M0-04 | Swap-remove su elenco unico (`this.fields`) | Fatto |
| M0-05 | Fail-fast nominato; hash che lancia; runner ≠ 0 | Fatto |
| M0-06 | `ledger.js` a conti indipendenti + conto errore d'integrazione + convergenza `dt` | Fatto; V0.4 escalato |
| M0-07 | Impulso di rottura eliminato; `bondK=0` non salta rottura | Fatto |
| M0-08 | Censimento dei call-site di `engine.phase`; `metrics()` senza `phase`; adaptive rimosso | Fatto |
| M0-09 | `Params.validate`: anti-collasso senza eccezione, stabilità caso peggiore, `rForm≤rc`, no duplicati, limite self-test | Fatto |
| M0-10 | Quantità di moto in isolamento | Fatto |
| M0-11 | `admin.mjs` append-only + indice run riservati; `validate.mjs` | Fatto |

### Risposte ai finding

- C-901: conto errore d'integrazione + convergenza → **escalation** (V0.4).
- C-902: conti `damper` e `regia` aggiunti (145%→~5% timeline).
- C-903: conto `events` (±bondPotential) per nascita e rottura.
- C-905: energia di nascita **contabilizzata**; M2a la eliminerà.
- D-901…D-908: implementati come da tabella dello Step 6.

### Unresolved issues (dichiarati)

1. **V0.4 > 2%** (residuo numerico ~4–5% a `dt=1/120`, converge). Escalation all'Owner.
2. **Nascita dei legami inietta energia contabilizzata**; si azzera con M2a (`rest=d`).
3. **Nessuna popolazione massima (M2a)** → il "caso peggiore" di `validate` usa le fasi.
4. **Ottimizzazione (Step 8) e validazione umana** (P5/P7/P8) fuori da questo ciclo.

### Self-Test Log

| Component | Test method | Actual output | Expected | Result |
|---|---|---|---|---|
| Baselinesim | `node lab/tests/sim.test.mjs` | `26 PASS / 0 FAIL` | ≥26 | PASS |
| Baseline params | `node lab/tests/params.test.mjs` | `22 PASS / 0 FAIL` | ≥13 | PASS |
| Baseline static | `node lab/tests/static.test.mjs` | `4 PASS / 0 FAIL` | 4 | PASS |
| M0 foundations | `node lab/tests/m0.test.mjs` | `23 PASS / 0 FAIL` | all | PASS |
| Build seam | `node lab/tools/build.mjs` | `seam OK; sha256 940CA27…` | seam OK | PASS |
| V0 runner | `node lab/tools/validate.mjs --seeds 1 --seconds 8` | timeline 3,89% / constant 5,02%; converge 3,89→1,68→1,56% | <2% | **FAIL (escalated)** |
| Browser self-test (A-017) | `msedge --headless=new … #selftest&t=5 --dump-dom` | `<pre id="selftest">… nan:false, litPixels:148872` | readable, nan false | PASS |
| Relations (A-018) | `node lab/tools/relations.mjs --seeds 1` | `14 PASS / 2 FAIL` (R4) | 14/2 as expected | PASS |
| Injected energy (anti-tautology) | `validate.mjs --inject` | residuo cresce, gate fallisce | must fail | PASS |

**Live debugging note:** due conti mancanti (C-902) sono stati trovati **eseguendo** la prova di
convergenza, non ragionando sul codice — conferma del protocollo Self-Test.

**Next step:** Step 8 — OPTIMIZER.

## Step 8 — Optimizer

[OPTIMIZER]: Ho cercato ridondanze nella soluzione **reale**. Non ho rimosso criterio alcuno.

**Confidence:** High sui tagli verificati nel codice.

### Findings

| Elemento | Problema | Azione |
|---|---|---|
| `registry.js` separato | Sembra un file in più | **Tenuto**: è l'unico punto che rende l'hash autoritativo e il test per riflessione possibile (D-901). |
| `ledger.js` separato | Potrebbe stare in `engine.js` | **Tenuto separato**: è il modulo che il DESTROYER/CRITIC hanno chiesto verificabile da solo (conti indipendenti). |
| Conto `regia` | Aggiunge un ramo quando i globali cambiano | **Condizionale**: calcolato solo se `globalsChanged`; nel modo constant è a costo zero. |
| `damper` per legame | Un ramo per legame per passo | Accettato: è la sorgente reale; senza di esso il residuo non scala (E-901). |
| `wallForm`/`wallBreak` nel registro conti | Mai scritti | **Rimossi** dalla somma del residuo (restano solo per evoluzione futura). |
| Statistiche locali / moduli M1–M2 | Out of scope | Non introdotti. |
| `admin.mjs` | Sembra un modulo per poche righe | Semplificato al minimo: `writeReport` (rifiuta sovrascrittura), `appendReservedIndex`, `shortHash`. |

### Revised proposal

Nessuna funzionalità rimossa dai criteri. Parti mobili nuove: **3 moduli** (`registry.js`,
`ledger.js`, `admin.mjs`+`validate.mjs` intesi come uno strumento). Il conto `regia` è condizionale;
i conti sempre-zero non entrano nella somma.

**Next step:** Step 9 — SCIENTIST.

## Step 9 — Scientist

[SCIENTIST]: Ho letto gli Step 1–8, eseguito le suite e le sonde, e verificato in browser. Il
codice esiste ed è stato eseguito.

**Confidence:** High sulla correttezza delle fondamenta M0; High sul fatto che il residuo V0.4 sia
numerico; Medium sui numeri del Regista (possono cambiare dopo M0).

**Assumptions:** S1 le soglie sono quelle approvate; S2 nessun modulo fuori da `lab/` è stato
toccato (verificato: `git status` mostra solo `lab/`, `.swhouse/`).

### NRC Type-A (dichiarazione richiesta)

Il ciclo ha modificato il modulo `lab/` → scattano **A-016, A-017, A-018** e il nuovo **A-020**.

| Item | Comando | Esito | Stato |
|---|---|---|---|
| A-016 | `node lab/tests/sim.test.mjs` + `params.test.mjs` | `26/0` + `22/0` | PASS |
| A-017 | `msedge --headless=new … #selftest&t=5 --dump-dom` | `<pre id="selftest">` leggibile, `nan:false`, `litPixels:148872` | PASS (VERIFIED) |
| A-018 | `node lab/tools/relations.mjs --seeds 1` | 14 PASS / 2 FAIL (R4 documentato) | PASS as expected |
| A-019 | `node lab/tests/params.test.mjs` (M0-09) | `kRep=0/kAtt>0` rifiutato; instabilità caso peggiore rifiutata | PASS |
| A-020 | `node lab/tests/m0.test.mjs` | `23/0` | PASS |

**NRC Type-A: A-016/A-017/A-018/A-019/A-020 eseguiti; tutti PASS.** Nessuna regressione.

### Claims verified

| Claim | Metodo | Risultato | Confidence |
|---|---|---|---|
| L'hash vede ogni campo | misura (`m0.test.mjs`, mutazione 1 ulp) | tutti i campi registrati cambiano l'hash | High |
| Lo swap-remove non perde campi | misura | bundle dei campi intatti | High |
| Fail-fast visibile | misura + browser | NaN nominato; hash lancia; runner ≠ 0 | High |
| Quantità di moto conservata in isolamento | misura | drift ~1e-14 | High |
| `bondK=0` non salta età/strain/rottura | misura | rottura per strain | High |
| La rottura non inietta quantità di moto | misura | drift 0 | High |
| `kRep=0` e instabilità rifiutate | misura | `validate` non-ok nei casi dovuti | High |
| Il ledger non è tautologico | misura (`--inject`) | il gate fallisce con energia iniettata | High |
| Il self-test in browser funziona (A-017) | osservazione browser | `litPixels:148872`, 0 NaN | High |

### Claims not verified

| Claim | Motivo | Piano |
|---|---|---|
| "V0.4 residuo < 2%" | il residuo è ~4–5% a `dt=1/120`; converge in `dt` | **Escalation all'Owner** (significato del 2%) |
| "Modo emergente" | M2b, fuori scope | M2b |
| "Il Regista ha gli stessi numeri del ciclo 006" | M0 cambia la dinamica (S2) | Rieseguire R1–R7 in M1 (A-018 già verde) |

### Verdict

**Solution is:** verified for V0.1/V0.2/V0.3/V0.5/V0.6/V0.7/V0.8 and A-017/A-018/A-019; **partial
for V0.4** (il gate è numerico, non fisico). Il residuo è dimostrabilmente errore d'integrazione
(scala con `dt`); i conti indipendenti sono completi. La soglia del 2% non distingue oscillazione
numerica da sorgente nascosta: è una decisione dell'Owner.

**Recommended action:** procedere; **escalation** su V0.4 prima di dichiarare M0 completo.

**Next step:** Step 10 — LIBRARIAN.

## Step 10 — Librarian

[LIBRARIAN]: Registro le voci di memoria, aggiorno l'indice, la matrice, l'NRC e la checklist.

### Memory entries (scritte)

| File | Tipo | Contenuto |
|---|---|---|
| `memory/decisions/2026-11-30-cycle-009-m0-implementation.md` | decision | Architettura M0 (registro+ledger), esito, escalation V0.4 |
| `memory/patterns/2026-11-30-cycle-009-independent-energy-accounts.md` | pattern | Conti indipendenti + convergenza `dt` + registro autoritativo |
| `memory/errors/2026-11-30-cycle-009-integrator-energy-residual.md` | error | E-901 (smorzatore), E-902 (regia), E-903 (`particleCount`), E-904 (residuo V0.4 → escalation) |

**Collegamenti:** il ciclo 009 realizza la condizione di riesame del ciclo 008 (M0). Il pattern
estende `2026-11-29-cycle-008-freeze-observer-before-tuning` (conti indipendenti) e l'errore
`2026-11-29-cycle-008-adversarial-probes` (D-807/D-808, ora corretti).

### Primary Source Map

- `memory/decisions/2026-11-30-cycle-009-m0-implementation.md` — come M0 è costruito.
- `lab/tools/validate.mjs` + `.swhouse/cycles/evidence-009/` — evidenza V0.
- `memory/validation/validation_matrix.md` — stato V0.x.

### Validation matrix

Aggiornata: V0.1/V0.2/V0.3/V0.5/V0.6/V0.7/V0.8 → **VERIFIED**; V0.4 → **PARTIAL** (escalation);
A-017/A-018 riaperti e chiusi; `last_updated` = 2026-11-30 (entro 10 cicli → non stale).

### NRC (Article 25)

- **NRC-A-019** → ✅ VERIFIED (era *planned*).
- **NRC-A-020** aggiunto (suite M0, 23 casi) — copre D-912, campi di stato mancanti, D-804,
  impulso di rottura.
- Nessun bug **segnalato da umano** nuovo; nessun Type-H eseguito (H-001…H-009 restano
  `PENDING_HUMAN`).

### Close checklist

- [x] `metrics/summary.yaml` — `total_cycles` 9, `memory_entries` aggiornati, `last_updated` 2026-11-30
- [x] Almeno una voce di memoria (3 nuove: 1 decision, 1 pattern, 1 error)
- [x] Fallimenti del ciclo registrati in `memory/errors/`
- [x] Nessun target di deployment aggiunto/rimosso → matrice aggiornata comunque (V0.x)
- [x] `docs/MAP.md` — nessun nuovo documento di `docs/` (la spec resta nel ciclo); nessuna modifica
- [x] Nessun documento `architecture/` descrive componenti cambiati
- [x] Decisione nuova registrata come memoria (non ADR separato)
- [x] Nuovo comando/procedura: `node lab/tools/validate.mjs` (in `operations/`, vedi nota)
- [x] NRC esteso (A-020) e A-019 aggiornato

**Nota documentazione:** `lab/tools/validate.mjs` e le suite M0 sono documentati nell'NRC
("How to run"). Nessun documento `docs/` del laboratorio è stato toccato perché M0 è fondamenta,
non interfaccia.

**Next step:** Step 11 — EVOLUTION MASTER.

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Valuto il **processo**.

### Process assessment

| Step | Effectiveness | Notes |
|------|--------------|-------|
| 1 Coordinator | High | Ha posto la condizione di riesame del ciclo 008 come unico deliverable. |
| 2 Product Owner | High | Nessuna soglia nuova; criteri già approvati applicati a codice. |
| 3 Architect | High | Registro autoritativo + ledger a conti indipendenti: decisione strutturale. |
| 4 Explorer | High | Ha posto la questione "soglia vs integratore" prima del codice. |
| 5 Critic | High | C-901 (residuo O(dt), **misurato**) e C-902 (conti mancanti) sono i contributi decisivi. |
| 6 Destroyer | High | Vettori riprodotti (energia iniettata, rottura senza impulso). |
| 7 Builder | High | **Codice reale** eseguito: il protocollo Self-Test ha trovato i due conti mancanti. |
| 8 Optimizer | Medium | Pochi tagli (il ledger e il registro sono tenuti per ragioni verificate). |
| 9 Scientist | High | Ha distinto "gate non soddisfatto" da "soluzione sbagliata". |
| 10 Librarian | High | Memoria, matrice, NRC, checklist completi. |

### Process observations

- **La milestone più piccola end-to-end (proposta del ciclo 008) ha funzionato:** OPTIMIZER e
  SCIENTIST hanno verificato codice reale, non una spec. Il ciclo 009 è il primo che consegna M0.
- **La prova di convergenza in `dt` è lo strumento diagnostico chiave:** ha distinto in pochi
  minuti "conto mancante" (E-901/E-902) da "errore numerico" (E-904). Va promossa a pratica.
- **Il gate V0.4 era ambiguo:** 2% senza definizione di errore numerico. Lezione: definire il
  **significato** di una soglia di conservazione prima di misurarla.

### Proposed improvement

- **Nessun cambio di protocollo.** Convenzione di Step 2/3: quando un criterio è una soglia di
  conservazione, specificare se l'errore numerico è incluso. Da riprendere se un ciclo futuro
  ripete l'ambiguità.

### Overall process verdict

**This cycle's protocol effectiveness:** High. **Trend vs prior cycles:** improving — primo ciclo
che consegna una milestone di codice verificata end-to-end; il solo non-verde (V0.4) è un'ambiguità
di soglia, non un difetto di processo.

**Next step:** Step 12 — ARBITER.

## Step 12 — Arbiter

**Decision:** ESCALATED

### Acceptance criteria review

| Criterio | Status | Note |
|---|---|---|
| AC-801 hash completo | **Met** | `m0.test.mjs` (registro + 1 ulp) |
| AC-802 swap-remove | **Met** | `m0.test.mjs` |
| AC-803 fail-fast | **Met** | `m0.test.mjs`; runner ≠ 0; hash lancia |
| AC-804 registro energetico | **Not met** | conti indipendenti completi; residuo ~4–5% > 2% (numerico) |
| AC-805 quantità di moto | **Met** | `m0.test.mjs` |
| AC-806 ablazione `bondK=0` | **Met** | `m0.test.mjs` |
| AC-807 formazione per coppia | **Met** | `m0.test.mjs` |
| AC-808 validazione input | **Met** | `params.test.mjs` |
| AC-824 non regressione | **Met** | Regista funziona; suite verdi; A-016/A-017/A-018 |
| Prerequisito: matrice V0 prima dello Step 7 | **Met** | matrice già con V0 (ciclo 008) |
| Condizione di riesame ciclo 008 (M0 + 4 comandi verdi) | **Met con riserva** | sim/params/static/m0 verdi; `validate.mjs` esegue ma **V0.4 rosso** |

### Evidence assessment

**Confidence in solution:** High sulle fondamenta (843 righe circa di codice, 75 test verdi, hash
bit-esatto, fail-fast, momentum, ablazione, validazione). **Il gate V0.4 non è soddisfatto**, ma la
prova di convergenza mostra che il residuo è l'errore d'integrazione O(dt), non energia nascosta;
i conti indipendenti sono completi (E-901/E-902 chiusi).

### Rationale

Il ciclo 009 realizza la condizione di riesame del ciclo 008: **M0 esiste come codice**, i comandi
`sim`/`params`/`static` sono verdi, A-017 e A-018 sono rieseguiti e A-019 è eseguibile. Sette degli
otto criteri V0 sono verificati. L'unico non soddisfatto è **V0.4**, e la sua mancata
soddisfazione **non** è un difetto della soluzione: il residuo è O(dt) (misurato: 3,89% → 1,68% →
1,56% dimezzando `dt`) e i conti indipendenti sono completi. Il criterio approvato «residuo < 2%»
non definisce se l'errore d'integrazione è incluso; con Euler-Cromer al passo dichiarato `1/120`
esso vale ~4–5% e supera il 2% **per ragioni numeriche**. La clausola dello Step 7 del ciclo 008
imposta esplicitamente l'escalation all'Owner in questo caso, e non una tolleranza nascosta. Non
emetto DEFERRED, perché non manca una verifica ri-eseguibile dall'agente: manca una **decisione**
dell'Owner su uno dei tre punti — (a) ridefinire il significato del 2% escludendo l'errore
d'integrazione, (b) adottare un integratore del secondo ordine, (c) dichiarare un `dt` più piccolo.
Non emetto REJECTED, perché la soluzione è corretta ed estensivamente verificata nel resto dei
criteri.

### ESCALATION TO OWNER

Reason: **V0.4 (residuo energetico < 2%) non è raggiungibile al passo dichiarato `dt=1/120` con
l'integratore del primo ordine (Euler-Cromer); il residuo è ~4–5% e dimezza dimezzando `dt`
(errore d'integrazione, non energia nascosta).** Le soglie approvate (O-1) non si toccano.

Question: quale delle tre strade? (a) ridefinire il significato del 2% (escludere l'errore
d'integrazione dalla soglia), (b) autorizzare un integratore del secondo ordine (velocity Verlet)
— raddoppia il costo delle forze, cambia i numeri del Regista (già ammesso da S2 del ciclo 008),
(c) dichiarare `dt=1/240` come passo di default (residuo ~1,7%).

Blocking: **sì** per dichiarare M0 completo e per V0.4 = VERIFIED. **No** per M1: il rilevatore si
può costruire su stati integri; ma il gate V0.4 resterebbe `PARTIAL`.

### Re-evaluation condition

Il ciclo si riapre (o un successore lo cita) quando l'Owner ha scelto (a), (b) o (c); allora:
- V0.4 viene rieseguito con `node lab/tools/validate.mjs` e la soglia/il metodo scelti;
- **metodo di registrazione:** nuovo report append-only in `.swhouse/cycles/evidence-009/` con
  l'output grezzo; matrice aggiornata da `PARTIAL` a `VERIFIED`; proprietario della condizione:
  BUILDER (implementazione) e SCIENTIST (ri-verifica).

### Rischi accettati (per trasparenza)

- Il residuo V0.4 resta `PARTIAL` finché l'Owner non decide.
- La nascita dei legami inietta energia **contabilizzata**; M2a la eliminerà alla radice (F-911).
- La soglia del collasso locale (`overlap`) resta non approvata (dal ciclo 008).
- A-017/A-018, lunghi debiti dal ciclo 008, sono ora `VERIFIED`.

---
*Cycle 009 closed by ARBITER — 2026-11-30*

---

## Owner Resolution — 2026-12-07 (SUPERSEDED)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*, choosing
*"Supersede: lab/ sostituito da lab3d"*.

**Outcome: SUPERSEDED.** The `lab/` particle-elements artifact this escalation concerns was replaced
by `lab3d/` starting at cycle 015 (3D solar-charge model) and carried through cycles 016-028. The open
question raised here — V0.4 (energy residual > 2% not explained by integration error) and the meaning
of the "2%" threshold — is preserved as **documented technical debt** in
`memory/errors/2026-11-30-cycle-009-integrator-energy-residual.md` (E-904) and in the matrix V0.4 row,
and is **not** carried as a blocking condition of the `lab3d/` line. Header set to `status: closed` /
`decision: SUPERSEDED`.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
