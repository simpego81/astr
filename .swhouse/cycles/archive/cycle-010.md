---
cycle: 010
status: closed
opened: 2026-11-30
closed: 2026-11-30
decision: SUPERSEDED
problem: >
  Il laboratorio Particle Elements è validato sui numeri (M0: hash, fail-fast, registro
  energetico, quantità di moto) ma NON sulla resa visiva. Le fasi sono ancora comandate da una
  timeline e nessuno ha mai verificato, contro criteri espliciti, che Fuoco/Terra/Aria/Acqua siano
  visivamente riconoscibili e che le transizioni siano leggibili. L'Owner chiede un processo di
  validazione visiva iterativa e un'ottimizzazione evolutiva, con il vincolo esplicito di NON
  iniziare aggiungendo un algoritmo genetico al software attuale: prima strumentazione, baseline
  riproducibile, report dei difetti per fase e transizione, diagnosi (calibrazione vs modello), e
  solo dopo fitness, ottimizzatore e ciclo automatico di correzione.
track: "F — Full"
---

# Ciclo 010 — Validazione visiva iterativa e ottimizzazione evolutiva

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 010. La richiesta è la **specifica integrativa di correzione**
dell'Owner (validazione visiva iterativa e ottimizzazione evolutiva della simulazione Particle
Elements), priorità critica. Il ciclo 009 ha chiuso M0 (fondamenta numeriche) con un'escalation
aperta su V0.4; il laboratorio **esegue** ma non ha mai dimostrato che il risultato **si veda**.

**Confidence:** High sul framing (la richiesta è scritta dall'Owner e vincolante). Nessuna
soluzione è scelta qui. Medium sull'ampiezza: la specifica copre sei milestone; non tutte stanno in
un ciclo.

**Track: F — Full.** La richiesta introduce un nuovo processo (Visual Validation Loop), una nuova
funzione di fitness, un possibile ottimizzatore evolutivo, nuovi ruoli, una dashboard e una
possibile modifica del modello: decisioni trasversali a fisica, metriche, validazione, strumenti e
governo del processo.

### Problem statement

Oggi il laboratorio può dichiarare "la fase è Fuoco" e mostrare una scena che **non** comunica
espansione e repulsione; può dichiarare "Acqua" e mostrare una griglia rigida. La specifica
dell'Owner stabilisce che:

1. il completamento **non** si misura col fatto che il software funziona, che le particelle si
   muovono, che gli indicatori variano o che il rilevatore dichiari la sequenza F→T→A→W;
2. il **risultato visivo è criterio di accettazione di primo livello**; gli indicatori numerici
   servono a **spiegare e diagnosticare**, non a sostituire il giudizio visivo;
3. serve un processo ripetibile (**Visual Validation Loop**, §3) che esegua, registri, valuti,
   diagnostichi, ottimizzi e ripeta, con checkpoint umani;
4. serve una **funzione di fitness** multi-obiettivo (§4, § raccomandazione architetturale:
   fitness per fase **con soglie minime obbligatorie**, poi transizioni, poi ciclo completo) che
   premi il **comportamento**, non la capacità di aggirare il test (§7);
5. serve una valutazione **visiva** effettiva, multimodale se disponibile, più revisione umana e
   test cieco di riconoscibilità della fase (§5);
6. una ricerca evolutiva dei parametri (GA o metodo equivalente) è **una proposta da verificare**,
   non una scelta dogmatica (§6); prima va distinto il **Caso A** (calibrazione), **B** (modello
   insufficiente) e **C** (osservabilità/rendering) — §8;
7. **istruzione operativa immediata (§16): non iniziare aggiungendo un algoritmo genetico.**
   Prima: esaminare l'implementazione, documentare i parametri, produrre una **baseline
   riproducibile**, un **report visivo+quantitativo dei difetti** delle quattro fasi e delle
   transizioni, la diagnosi A/B/C, la proposta di fitness/metodo e un **piano con budget di
   valutazione**; poi avviare il ciclo automatico.

### Why now

1. La specifica è **critica** e riscrive il criterio di completamento del laboratorio: una
   validazione solo numerica è dichiarata insufficiente. Il percorso M1 (rilevatore) del ciclo 008
   non basta a soddisfare l'Owner: il rilevatore può classificare correttamente una scena che non
   comunica nulla.
2. L'Owner sta già verificando visivamente la pagina; la sua osservazione diventa il criterio
   guida. Formalizzarla ora evita di costruire M1–M2 su una base che potrebbe non "vedersi".
3. La modifica del modello (§8 Caso B) va decisa **dopo** una diagnosi, non durante.

### Scope

**In scope (milestone 1–4 della specifica, per incrementi):**
- **M1 — Strumentazione e baseline:** censimento di **tutti** i parametri dinamici (già in
  `lab/src/sim/params.js`); esportazione della configurazione in formato serializzabile; registrazione
  di seed e versioni; acquisizione di **frame** (PNG) e, dove possibile, di sequenze; metriche per
  fase e per transizione. Deliverable: baseline riproducibile del ciclo completo.
- **M2 — Protocollo di valutazione visiva:** rubriche esplicite per le quattro fasi e le quattro
  transizioni (§4.2/§4.3); report automatico per fase; valutazione multimodale **se disponibile**;
  revisione umana e confronto tra candidati; test cieco. Deliverable: report che dice **cosa non
  funziona** nell'implementazione attuale.
- **M3 — Fitness e ottimizzazione esplorativa:** fitness multi-obiettivo documentata e
  configurabile (§4), con **soglie minime per fase**; sottoinsieme iniziale di parametri (§6.5
  blocco 1–2); pipeline evolutiva configurabile con best-known e diversità (§6.3); screening
  rapido (§11 livello 1). Deliverable: prima ricerca automatica con confronto visivo tra generazioni.
- **M4 — Validazione robusta:** multi-seed, seed di validazione separati, verifica transizioni e
  ciclo completo, difese anti-opportunismo (§7). Deliverable: shortlist di configurazioni
  promettenti con report comparativo.
- Nuovi **ruoli/istanze** di revisione (§13): Dynamics Engineer, Optimization Engineer, Visual
  Evaluator (diverso dall'autore della dinamica), Creative Director, Critic/Destroyer, Orchestrator
  — mappati sui ruoli del framework dove possibile.
- **Dashboard** (§9) — almeno lo **stato dell'ottimizzazione** e la **diagnostica per fase**; le
  parti video-affiancate possono essere un secondo incremento.
- **Governo:** tracciabilità completa (§12) e protocollo di accettazione (§10), con promozione a
  "versione approvata" solo su giudizio umano.

**Out of scope (in questo ciclo):**
- **M5 — correzione del modello** (§8 Caso B): si **diagnostica** e si **propone**, ma la modifica
  strutturale richiede approvazione umana e verrà implementata in un ciclo dedicato successivo.
- **M6 — approvazione artistica / produzione video** finale (§15): l'approvazione è dell'Owner.
- **M1/M2 del ciclo 008** (rilevatore emergente, particelle eterogenee): restano il percorso
  tracciato, ma **subordinati** a questa specifica; non si congelano rilevatori mentre la resa
  visiva è in discussione.
- Pipeline di rendering cinematografico, export video di produzione, code/motion-trail artistici.
- **Nessuna modifica** a `src/`, `site/`, `transiti.html`, `vendor/`, `tests/`, `tools/` della
  radice (contengono modifiche non committate dei cicli precedenti).
- **Nessuna soglia nuova** ai target approvati (O-1); ogni peso di fitness è un parametro del
  processo di ottimizzazione, non una soglia di validazione dei target V0–V7.

**Complexity estimate:** High. **Rationale:** nuovo processo, nuova metrica multi-obiettivo,
possibile nuovo algoritmo, nuovi ruoli, dashboard e possibile modifica del modello; il costo delle
valutazioni e la scelta del metodo di ottimizzazione non sono noti a priori e richiedono misura.

### Context check

- **Memory consulted:**
  `memory/decisions/2026-11-30-cycle-009-m0-implementation.md` (M0 consegnato; V0.4 aperto),
  `memory/errors/2026-11-30-cycle-009-integrator-energy-residual.md` (E-904: residuo numerico),
  `memory/patterns/2026-11-30-cycle-009-independent-energy-accounts.md`,
  `memory/decisions/2026-11-29-cycle-008-owner-genetic-search-suggestion.md` (**il suggerimento
  genetico dell'Owner è già registrato**: pertinente, ma con i vincoli «seed di taratura, modelli
  nulli, non adattare la dinamica all'osservatore»),
  `memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md` (congelare l'osservatore
  prima di tarare),
  `memory/knowledge/particle-elements-forces.md` (vincolo `kAtt<0,6·kRep`, limite `kRep≈40`),
  `cycles/archive/cycle-006.md` (P8 FAILED per Terra→Aria; **è il difetto visivo che questa
  specifica formalizza**) e `memory/validation/non_regression_checklist.md` (H-009 P5/P7/P8).
- **Validation matrix:** i target V0–V7 esistono come righe; V0 è ora *verified* salvo **V0.4
  (PARTIAL, escalation dal ciclo 009)**. Questa specifica aggiunge un **criterio di accettazione
  visivo** che la matrice non copre ancora: il PRODUCT OWNER deve introdurre le righe del nuovo
  processo (baseline visiva, rubriche, fitness, robustezza) **prima** dello Step 7.
- **NRC H-item check (mandatorio):** il ciclo modificherà `lab/` → scattano **NRC-A-016/A-017/A-018**
  e i nuovi **A-019/A-020**. *Age trigger:* **H-001…H-008** (PoC/site) restano oltre soglia;
  **H-009** (lab: performance reale in browser, Firefox/Chrome, giudizio estetico/modello, P5/P7/P8)
  è ancora aperto ed è **direttamente in tema** con questa specifica: la valutazione visiva umana
  è una sua estensione. L'escalation H dei cicli 006–009 resta aperta e **non blocca** il percorso
  `lab/`, ma **blocca** la promozione a "versione approvata" (§10.5 richiede giudizio umano).
- **Cognitive diversity:** tutti i ruoli usano lo stesso modello. Poiché la specifica chiede
  esplicitamente che il **Visual Evaluator sia diverso dall'autore della dinamica** (§13) e che il
  giudizio umano finale non sia sostituito da un punteggio automatico, segnalo un **rischio di
  autovalutazione compiacente** endemico a un'istanza a modello singolo: va mitigato con revisione
  umana (checkpoint dell'Owner) e con test ciechi, non con la sola separazione di ruolo.

**ESCALATION TO OWNER** (riportata, non nuova)
Reason: **V0.4** del ciclo 009 (residuo energetico ~4–5% > 2%, errore d'integrazione) — decisione
pendente su soglia/integratore/`dt`.
Blocking: no per l'analisi (M1–M2); sì per dichiarare M0 chiuso e V0.4 `VERIFIED`.

### Due decisioni che l'Owner dovrà prendere (preparate, non decise qui)

La specifica stessa le rimanda a "dopo l'analisi": il ciclo le preparerà come domande esplicite
negli Step 2–9 e le sottoporrà prima di avviare l'ottimizzazione automatica.
1. **Budget di valutazione** (§11): quanti seed, quanti candidati, quanto tempo per lo screening.
2. **Metodo di ottimizzazione** (§6): GA vs CMA-ES vs evoluzione differenziale vs Bayesian, dato il
   costo per simulazione e il rumore dei risultati.

**Next step:** Step 2 — PRODUCT OWNER. Tradurre la specifica in criteri di accettazione binari e
**gerarchici**: prima le quattro fasi con soglie minime individuali (nessuna fase può essere
compensata da un'altra), poi le quattro transizioni, poi il ciclo completo; separare **contenuto**
(dinamica) da **resa** (rendering/osservabilità, §8 Caso C); definire il significato osservabile di
"riconoscibile senza etichetta" e le penalità (§4.4). Nessuna soglia nuova ai target O-1.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: Definisco il valore e i criteri di accettazione, traducendo la specifica in modo
binario e **gerarchico**.

**Chi ha il problema.** Il committente/artista che deve produrre video con quattro regimi
riconoscibili; il framework, che deve poter **dimostrare** la qualità, non dichiararla.

**Valore misurabile.** Il laboratorio passa da «gli indicatori dicono che è Fuoco» a «la scena
**comunica** espansione/repulsione (Fuoco), condensazione (Terra), attrazione selettiva e cluster
mobili (Aria), rete persistente e viva (Acqua)»; e il processo che lo produce è ripetibile,
tracciabile e non auto-compiacente.

**Costo di non risolvere.** Si consegna una simulazione che i suoi stessi indicatori dichiarano
corretta ma che, a vederla, non emerge (esattamente l'esempio della specifica §2). È il difetto che
il ciclo 006 aveva già chiamato **P8 FAILED** (Terra→Aria).

### Criteri di accettazione (gerarchici; nessuna fase compensa un'altra)

- **AC-1001 — Fase (obbligatorio, per ciascuna delle 4).** Ogni fase supera la **soglia minima**
  (`PHASE_FLOOR = 0.5`, gate, non pendenza) sui proxy **e** è **riconoscibile senza etichetta**
  (test cieco, umano/multimodale). Quattro esiti separati: Fuoco, Terra, Aria, Acqua.
- **AC-1002 — Transizioni.** Le quattro transizioni sono leggibili e **graduali**, con causa nella
  dinamica; penalizzate se istantanee o se solo dissolvenza/preset.
- **AC-1003 — Emergenza.** Le fasi non sono comandate *solo* da un timer: il rilevatore usa indici
  collettivi e le transizioni hanno causa osservabile. *(Nota di scope: in M0/M1 la timeline è
  ancora il meccanismo presente; AC-1003 è pienamente verificabile solo in M1/M2. Registrato come
  criterio di processo, non come gate di questo ciclo.)*
- **AC-1004 — Robustezza.** Il comportamento tiene su **più seed**, inclusi seed **non usati**
  durante l'ottimizzazione (livello 2).
- **AC-1005 — Nessuna scorciatoia.** Nessuna fase ottiene un punteggio alto per un comportamento
  degenere (congelamento, espulsione, griglia rigida, "solo veloce").
- **AC-1006 — Riproducibilità.** Configurazione serializzabile, seed e versione registrati;
  best-known mai sovrascritto.
- **AC-1007 — Approvazione umana.** Il committente visiona e approva la qualità artistica.

### Contenuto vs resa (§8 Caso C)

Separati esplicitamente: **contenuto** = la dinamica (forze, cicli, legami, transizioni);
**resa** = inquadratura, dimensione/luminosità, rappresentazione dei legami, contrasto, densità.
Un criterio di resa **non** si soddisfa alterando la fisica, e viceversa.

### UX Coherence Check (input dell'utente)

- **Q3 — l'utente può raggiungere uno stato incoerente?** **Sì, ancora.** Gli slider della pagina
  scrivono configurazioni **senza** validazione (noto dal ciclo 008, rimandato a M2b): un utente può
  impostare `kAtt ≥ 0.6·kRep` dalla UI. La validazione esiste solo sui preset JSON. → **criterio**:
  AC-1001 va testato via **preset JSON**, non via slider, finché la UI non valida. (Rilievo di
  processo: Q3 resta un debito noto, non un nuovo difetto di questo ciclo.)
- **Q5 — un input errato produce output silenziosamente errato?** Con `#selftest&t=` oltre il limite
  e con preset non validi il sistema **rifiuta** (toast/`validate`); con gli slider **no**.
  Coerentemente con Q3.

---

## Step 3 — Architect

[ARCHITECT]: Decompongo il problema e propongo la struttura.

**Componenti (interfacce).**

1. **Strumentazione** (`lab/tools/instrument.mjs`) — input: `config`, `seed`, opzioni; output:
   frame di indicatori + aggregati per fase/transizione. Read-only sul motore.
2. **Fitness** (`lab/tools/fitness.mjs`) — input: aggregati; output: punteggi per fase, transizioni,
   `V/E/T/R/D`, penalità, `floorsOk`, `total`. Pura.
3. **Genoma** (`lab/tools/genome.mjs`) — input: `config`; output: vettore di geni. `decode()`
   ripara e **valida**; rendering e regia **esclusi**.
4. **Ricerca** (`lab/tools/evolve.mjs`) — cache, elitismo, torneo, mutazione, diversità; logging
   per candidato.
5. **Runner** (`baseline.mjs`, `optimize.mjs`, `capture.mjs`, `dashboard.mjs`) — CLI, report
   append-only, frame, dashboard.
6. **Test** (`lab/tests/opt.test.mjs`).
Tutto in `lab/tools/` (Node), **fuori** dal seam puro (`lab/src/sim`) che resta DOM/clock/RNG-free e
non entra nel bundle della pagina.

**Approccio A — screening su proxy + conferma su seed riservati + giudizio umano** *(raccomandato)*.
Il GA lavora sui proxy (economici); la promozione richiede i seed riservati e la visione umana.
*Pro:* a basso costo, riusa il motore; *contro:* i proxy sono aggirabili → servono i contro-criteri.

**Approccio B — valutatore multimodale nel loop.** Il modello guarda frame/clip e guida la ricerca.
*Pro:* più vicino allo scopo; *contro:* costo alto, difficile in automatico, e con **un solo modello**
rischia l'auto-valutazione compiacente (§13).

**Approccio C — direzione video come variabile.** Ottimizzare anche regia/rendering. **Rifiutato**:
maschera una dinamica scadente (§6.2).

**Raccomandazione: A**, con B applicato **off-cycle** ai migliori candidati (come in questo ciclo) e
il giudizio umano come gate finale. Nessun approccio che violi un P1/P2/P3 di input surface è
ammesso.

### UX Coherence Check (Input Surface Audit)

Nessuna nuova superficie d'input è introdotta in questo ciclo (gli strumenti sono CLI offline). Le
violazioni Q3/Q5 esistenti (slider senza validazione) sono **pre-esistenti** e restano registrate;
non sono preservate da questo lavoro.

### Mappatura dei ruoli della specifica (§13) sui ruoli del framework

| Ruolo §13 | Ruolo/istanza del framework |
|---|---|
| Dynamics Engineer | BUILDER + SCIENTIST (`lab/src/sim`) |
| Optimization Engineer | OPTIMIZER + BUILDER (`fitness/genome/evolve`) |
| Visual Evaluator | SCIENTIST in modalità multimodale; **deve** differire dall'autore → mitigato da giudizio umano + test cieco |
| Creative Director | PRODUCT OWNER + Owner umano |
| Critic / Destroyer | CRITIC + DESTROYER |
| Orchestrator | COORDINATOR + ARBITER |

---

## Step 4 — Explorer

[EXPLORER]: Almeno tre alternative, una delle quali parte da un primo principio diverso.

1. **CMA-ES / evoluzione differenziale** invece del GA. *Pro:* adatto a spazi continui 31-D, meno
   iperparametri; *contro:* costo per valutazione alto e rumoroso. → candidato per il blocco 3+.
2. **Curriculum di dimostrazioni (inverse design).** Costruire scene target per fase
   ("espansione", "rete viva") e cercare i parametri che le riproducono (distance of behavior),
   invece di massimizzare un punteggio aggregato. *Pro:* attacca direttamente la riconoscibilità;
   *contro:* richiede definire le scene target (giudizio artistico).
3. **Primo principio diverso — "niente ottimizzatore".** Dimostrare che i difetti sono di
   **calibrazione** o di **modello** con pochi esperimenti mirati (una fase alla volta), e correggere
   a mano. *Contro-argomento all'Architetto:* il GA potrebbe essere prematuro; la specifica stessa
   (§16) dice di non partire dal GA. **Questa alternativa è quella che il ciclo ha di fatto seguito
   prima di costruire la ricerca.**
4. **Sfida all'Architetto:** usare la **clip** (video) e non i frame come unità di valutazione; le
   transizioni non sono giudicabili da un frame. *Raccomandato come incremento M2 successivo.*

---

## Step 5 — Critic

[CRITIC]: Debolezze, edge case, rischio.

1. **I proxy sono aggirabili** (rischio §7). `speedCV`, `clusterMobility` ecc. possono salire per
   ragioni degeneri. *Mitigazione applicata:* più criteri per fase + contro-esempi in `scoreAir`
   ("veloce ma incoerente") e `scoreWater` ("congelata/griglia") + penalità (§4.4). *Non eliminato:*
   un proxy resta un proxy.
2. **Auto-valutazione compiacente** (§13). Stesso modello per dinamica e valutazione visiva.
   *Mitigazione:* giudizio umano obbligatorio (AC-1007) e test cieco; **non** risolto in questo ciclo.
3. **Overfitting ai seed di screening.** *Confermato sperimentalmente* (vedi Step 9): il candidato
   vince in screening e **perde** sui seed riservati. *Mitigazione:* validazione di livello 2 e
   best-known che resta il default.
4. **Budget piccolo.** 58–96 candidati su 31 geni non esplorano molto; conclusioni sull'ottimizzatore
   sono **provvisorie**. *Mitigazione:* dichiarato; budget configurabile (§11).
5. **AC-1003 (emergenza) non è verificabile in questo ciclo** perché la timeline comanda ancora le
   fasi. *Mitigazione:* registrato come criterio di processo, subordinato a M1/M2.
6. **V0.4** resta irrisolto (vedi Step 1/9). *Mitigazione:* escalation con prova.
7. **UX Q3/Q5** (slider senza validazione): un utente può costruire una config incoerente. Debito
   noto dal ciclo 008.

**Ranking per rischio (alto→basso):** 2 (auto-valutazione) · 3 (overfitting) · 1 (proxy) ·
6 (V0.4) · 4 (budget) · 5 (AC-1003) · 7 (UX).

**Inaccettabili:** un criterio di "resa" che altera la fisica (Approccio C); dichiarare ACCEPTED
sulla sola fitness automatica.

---

## Step 6 — Destroyer

[DESTROYER]: Cerco come ottenere punteggi alti **senza** vera emergenza.

- **Congelare il sistema** → `Water` `microMotion=0` (frozen) → `score*0.25` + flag. **Bloccato.**
- **Espellere le particelle** → `Fire` `runaway` scende + penalità `escape`. **Bloccato.**
- **Rendere tutto velocissimo** senza struttura → `Air` `notChaos` cappa il punteggio quando
  coerenza/churn/align sono bassi. **Bloccato.**
- **Un unico cluster statico** per massimizzare la connettività → `Acqua` richiede `microMotion` e
  `deformation`. **Bloccato.**
- **Griglia rigida** → `bondStrainCV < 0.005` → penalità `rigidGrid`. **Bloccato.**
- **Alternare preset globali per "simulare" il ciclo** → il rilevatore (M1) non esiste ancora, quindi
  **non è testabile** in questo ciclo; è il rischio §10.2 principale per M1/M2. **Non bloccato qui.**
- **Sovrascrivere il best-known** con un candidato che vince solo in screening → `best-known.jsonl`
  append-only + validazione su seed riservati. **Bloccato.**

**Verdetto.** Un avversario motivato **non** può far salire una fase degenere oltre il pavimento con
i trucchi sopra; **può** però, con il budget attuale, trovare configurazioni che battono il default
sui seed di screening (e non su quelli riservati) — ed è esattamente ciò che la validazione ha
respinto. Resta **aperto** il vettore "preset globali" finché il rilevatore non esiste.

---

## Step 7 — Builder

[BUILDER]: Implementazione e Self-Test.

### Task

- **V0.4 / dt**: default `DT = 1/240`; cap substep derivato da `CAP_SECONDS/dt`; tutti i conteggi di
  passi resi `getDt()`-aware (test `sim`/`params`/`m0`, `app.js`, `params.js`, `tools/*`); test di
  stabilità reso `dt`-dipendente. Pagina ricostruita.
- **M1**: `instrument.mjs` (+ `baseline.mjs`).
- **M2**: `capture.mjs`, `evidence-010/visual-evaluation.md` (valutazione multimodale reale).
- **M3**: `fitness.mjs`, `genome.mjs`, `evolve.mjs`, `optimize.mjs`.
- **M4**: validazione di livello 2 su seed riservati dentro `optimize.mjs`.
- **Governo**: tracciabilità append-only (`optimization.jsonl`, `best-known.jsonl`), `dashboard.mjs`.
- **Test**: `lab/tests/opt.test.mjs`.

### Self-Test Log

```
Component: build seam
  Method: node lab/tools/build.mjs
  Actual: "Wrote lab/particle-elements.html"; "seam OK: sim/ is DOM/clock/RNG free"
  Expected: seam OK
  Result: PASS

Component: pure core + schema + static + M0
  Method: node lab/tests/{sim,params,static,m0}.test.mjs
  Actual: sim 26/0 ; params 22/0 ; static 4/0 ; m0 23/0
  Expected: all green
  Result: PASS
  Notes: the params stability case was made dt-aware (a dt=1/120 calibration would
         otherwise pass at dt=1/240); no tolerance hidden.

Component: V0 runner
  Method: node lab/tools/validate.mjs --seeds 1..5,101..105 --seconds 20
  Actual: RED (20/20). residual timeline ~10.5%, constant ~5.8% at dt=1/240;
          convergence 10.5/8.9/7.1% (does NOT halve)
  Expected: residual < 2%
  Result: FAIL (V0.4) -> ESCALATION. Reported, not hidden.

Component: baseline (M1)
  Method: node lab/tools/baseline.mjs --seeds 1,2,3 --count 300
  Actual: floorsOk=true; Fire expansion=0, dispersion=0; Earth contraction~0;
          Air coherence<0.5; report written append-only
  Expected: reproducible baseline + defect list
  Result: PASS (tool) / defects found (content)

Component: frame capture (M2)
  Method: node lab/tools/capture.mjs
  Actual: 8/8 PNG at 960x540 (4 fasi, 4 transizioni), labels.json separato
  Expected: same-framing frames
  Result: PASS

Component: genome/fitness/GA (M3) and pipeline test
  Method: node lab/tests/opt.test.mjs
  Actual: opt 23/0
  Expected: 23/0
  Result: PASS

Component: optimisation + held-out validation (M3/M4)
  Method: node lab/tools/optimize.mjs --population 12 --generations 8 --seeds 7,42,99 --valcount 250
  Actual: screening best -0.18 -> 2.557 (92 candidati, floorsOk=true);
          held-out candidate -0.340 (floorsOk=false: Water 0.414; R=0.000)
          vs default 2.548 (floorsOk=true, R=0.995)
  Expected: a candidate that improves on held-out seeds
  Result: FAIL on promotion (candidate rejected) -> default remains best-known.
          This is the intended anti-overfitting behaviour.
```

**Finding dei Critic/Destroyer:** vedi Step 5/6. **Irrisolti (dichiarati):** V0.4; auto-valutazione;
overfitting (respinto ma il budget resta piccolo); AC-1003 non verificabile; UX Q3/Q5.

**Confidenza:** Medium. Tooling e processo verificati; qualità visiva **non** ancora raggiunta.

---

## Step 8 — Optimizer

[OPTIMIZER]: Ridondanze e semplificazioni adottate.

- **Config di screening** declassata/derivata (`screeningConfig`) invece di duplicare config a mano.
- **Cache per genoma** (`toFixed(6)` key) per non rivalutare cloni; contatore `evaluated` distingue
  candidati unici da valutazioni.
- **Cap substep derivato** da `CAP_SECONDS/dt` (una sola costante fisica) invece di un numero cablato.
- **Un solo helper `stat()`/`aggregate()`** riusato per fasi e transizioni.
- **Rimosso** il codice di diagnostica temporaneo (`_diag.mjs`, `_smoke.mjs`) dopo l'uso: non deve
  restare nel repo.
- **Non** introdotto nulla di non necessario: nessun bundle nella pagina, nessuna dipendenza.

**Debito consapevolmente lasciato:** la dashboard è **statica** (i controlli interattivi §9 sono un
incremento successivo); il GA ha iperparametri non ancora sperimentati.

---

## Step 9 — Scientist

[SCIENTIST]: Verifica.

**Metodi:** suite Node; runner CLI reali; **osservazione in browser headless** (frame reali letti da
un modello multimodale); validazione su seed riservati.

**Risultati (Type-A, NRC).** Moduli `lab/` toccati → scattano A-016/A-017/A-018/A-019/A-020/A-021:

```
NRC Type-A: 6/6 PASS
  A-016 sim 26/0 + params 22/0
  A-017 browser self-test (headless) OK
  A-018 relations: 14/2 (R4 documentato)
  A-019 params safety: casi M0-09 respinti
  A-020 m0 23/0
  A-021 opt 23/0  (nuovo, ciclo 010)
```
Nessuna regressione: un test `params` è stato reso `dt`-dipendente perché la sua calibrazione
presupponeva `dt=1/120`.

**Baseline (M1).** `floorsOk=true`; difetti nominati: **Fuoco `expansion=0`, `dispersion=0`**; Terra
`contraction≈0`; Aria `coherence<0.5`.

**Valutazione visiva (M2).** 8/8 frame; l'analisi multimodale (me) vede: Fuoco diffuso ma **fermo e
clumpy**; Terra già satura di legami; **Aria ≈ Acqua**, senza cluster mobili. **Coerente** con i
proxy. Difetto principale: **Aria e Acqua indistinguibili**; Fuoco non espande. Dettaglio in
`evidence-010/visual-evaluation.md` (include il test cieco: Aria/Acqua non separabili).

**Ricerca + robustezza (M3/M4).** Screening `-0.18 → 2.557` (92 candidati unici, 3 seed,
`floorsOk=true`); **held-out** (seed 201–205, non usati): candidato **−0.340** (`floorsOk=false`,
Acqua 0.414, `R=0.000`) vs default **2.548** (`floorsOk=true`, `R=0.995`) → **respinge**. Il default
resta best-known. **Il protocollo anti-opportunismo ha funzionato**: un candidato che sembrava
migliore in screening **non** generalizza e **non** viene promosso.

**V0.4 (numerica).** `dt=1/240`: timeline 10.5%, constant 5.8%; **non scala con `dt`**
(10.5/8.9/7.1%), pavimento ~5%; nel timeline residuo ≈ `regia`. **Non è errore d'integrazione.**
L'opzione (c) **non** chiude il gate → **PARTIAL**, escalation.

**Target della matrice.**

```
Target: V8.1 baseline — Reachable by automation: YES — Status: VERIFIED
Target: V8.2 rubriche + report — YES — VERIFIED
Target: V8.3 fitness con pavimenti di fase — YES — VERIFIED
Target: V8.4 ricerca evolutiva — YES — VERIFIED (infrastruttura)
Target: V8.5 robustezza anti-overfitting — YES — VERIFIED
Target: V8.6 tracciabilità + best-known — YES — VERIFIED
Target: V8.7 dashboard — YES — VERIFIED (statica)
Target: V8.8 valutazione visiva su frame — YES (frame) / PENDING (umano) — PARTIAL
Target: V8.9 approvazione umana — NO — PENDING_HUMAN (owner: operator)
Target: V0.4 registro energetico — NO (numerica) — PARTIAL/ESCALATED
```

**PENDING_HUMAN ⇒ deliverable provvisorio** (Art. 16). **Ipotesi aperte:** (i) il difetto di Aria è di
**modello** (§8 Caso B) o di calibrazione? (ii) V0.4: quale conto manca? (iii) con un budget maggiore
il GA batte il default sui seed riservati?

---

## Step 10 — Librarian

[LIBRARIAN]: Memoria e stato.

**Nuove voci.**
- `memory/decisions/2026-11-30-cycle-010-visual-validation-loop.md` — il processo adottato.
- `memory/patterns/2026-11-30-cycle-010-hierarchical-fitness-phase-floors.md` — fitness con gate di
  fase.
- `memory/errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md` — E-1001 (overfitting),
  E-1002 (residuo non d'integrazione), E-1003 (numero storico inaffidabile).

**Collegamenti.** Ciclo 006 (`P8 FAILED` Terra→Aria — qui formalizzato e confermato); ciclo 008
(suggerimento genetico dell'Owner — qui realizzato con i vincoli); ciclo 009 (M0/V0.4 — qui
ridiagnosticato).

**Matrice di validazione.** Aggiunta la famiglia **V8** (processo di validazione visiva) e
**V0.4 aggiornato** (PARTIAL con prova più forte). `last_updated` 2026-11-30, `updated_by` cycle 010.

**NRC.** Aggiunti **A-021** (opt suite) e **H-010** (approvazione umana delle fasi + decisione Aria /
V0.4). `history` aggiornata.

**Close checklist.** `metrics/summary.yaml` → `total_cycles: 10`, conteggi memoria aggiornati;
almeno una voce di memoria scritta; nessun fallimento non registrato (E-1001…E-1003); nessun target
di deploy aggiunto/rimosso; `docs/MAP.md` **non toccato** (nessun documento aggiunto fuori da
`.swhouse/`); nessun ADR fuori da `memory/decisions/`.

**Cosa è ora riusabile.** Lo strumento di baseline, la fitness con gate, il genoma e la ricerca, la
captura di frame e la dashboard: M5/M6 cambiano solo genoma/rubriche/seed.

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Valutazione del processo.

- **Cycle quality score: 4 / 5.** Il processo ha prodotto intuizioni che nessun passo isolato avrebbe
  dato: la separazione **strumento → baseline → diagnosi → ottimizzatore** (§16) ha fatto emergere
  *prima* i difetti visivi concreti e *poi* ha evitato di costruire una ricerca su basi non misurate;
  la validazione su seed riservati ha **respinto** un candidato che sembrava migliore — una funzione
  di sicurezza che ha funzionato al primo tentativo; e la diagnosi per-`dt` ha **smontato** l'ipotesi
  "errore d'integrazione" salvando V0.4 da una chiusura sbagliata.
- **Osservazioni.** Il costo delle valutazioni (§11) è il vero vincolo: lo screening di livello 1
  resta economico, ma la conferma di livello 2 domina il tempo. Il modello singolo rende il Visual
  Evaluator non indipendente: da mitigare sempre con l'umano.
- **Miglioramento proposto (non adottato ora):** unità di valutazione = **clip** per le transizioni,
  non frame singoli (§4.3).

---

## Step 12 — Arbiter

[ARBITER]: Decisione finale: **ESCALATED**.

**Rationale.** Il ciclo ha consegnato esattamente ciò che la specifica ordinava di fare *prima* di
qualunque ottimizzatore (§16): strumentazione, baseline riproducibile, report dei difetti per fase e
transizione, diagnosi, fitness multi-obiettivo con soglie minime per fase, ricerca evolutiva
configurabile, validazione di robustezza su seed riservati, tracciabilità e dashboard — tutto
verificato dall'automazione (`opt 23/0`, più le quattro suite esistenti verdi, `NRC Type-A 6/6`) e
con una valutazione visiva reale sui frame. La decisione **non** può essere ACCEPTED: (a) `V8.9`
(approvazione umana) è `PENDING_HUMAN`, e la regola dell'Art. 16 impone che il deliverable resti
provvisorio; (b) **V0.4** è ancora `PARTIAL`, e con prova più forte di prima: il residuo **non** è
errore d'integrazione, quindi l'opzione (c) dell'Owner (`dt=1/240`) **non** chiude il gate e serve una
decisione sul conto mancante; (c) il difetto visivo di **Aria** (≈ Acqua, senza cluster mobili) punta
a un possibile limite di **modello** (§8 Caso B), la cui modifica richiede approvazione umana
preventiva. Un ACCEPTED maschererebbe esattamente il rischio che la specifica vieta di nascondere.

**ESCALATION TO OWNER**
Reason: (1) V0.4 — il gate del 2% non è raggiungibile con `dt=1/240`; il residuo (10.5%) non scala
con `dt` (pavimento ~5%), quindi indica un **conto mancante/errato** (candidato: `regia`), non un
passo piccolo. (2) **Aria** — i proxy e la valutazione visiva concordano su un difetto che potrebbe
richiedere una **modifica di modello** (§8 Caso B), vietata senza approvazione. (3) **Qualità
artistica** — serve il giudizio umano sui frame/clip (§5.3, §10.5).
Question: (a) V0.4: autorizzi un ciclo di numerica per trovare il conto mancante, oppure ridefinisci
il significato del 2%? (b) Aria: calibrazione o modifica di modello? (c) Approvi/rifiuti i frame
correnti come riferimento visivo?
Blocking: sì per dichiarare M1 completato e per promuovere un best-known; **no** per avviare M1 del
ciclo 008 (rilevatore emergente) e per proseguire la taratura.

**Condizione di riapertura.** Un nuovo ciclo (Sprint) citando `cycle-010`: (i) esegue il comando di
numerica mirato e aggiorna V0.4; (ii) applica la decisione (b) sull'Aria; (iii) registra il giudizio
umano (H-010). Il best-known resta il **default** finché un candidato non **vince sui seed
riservati**.

---

## Owner Resolution — 2026-12-07 (SUPERSEDED)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*, choosing
*"Supersede: lab/ sostituito da lab3d"*.

**Outcome: SUPERSEDED.** The `lab/` visual-validation loop and GA this escalation concerns were
replaced by the `lab3d/` line (cycles 015-028). The three open questions are preserved as documented
technical debt and are **not** blocking for `lab3d/`:
- V0.4 residual / meaning of the "2%" —
  `memory/errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md` (E-1002), matrix V0.4.
- Aria model (spec §8 Case B, calibration vs model change) — NRC-H-010, matrix V8.x.
- Human aesthetic judgement of the frames (V8.9 / NRC-H-010).

Header set to `status: closed` / `decision: SUPERSEDED`.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
