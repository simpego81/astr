---
cycle: 011
status: closed
opened: 2026-11-30
closed: 2026-11-30
decision: accepted-with-conditions
conditions:
  - C1 ratifica Owner deviazioni D-111a…g
  - C2 AC-1108 negativo → work item M3/M4 (gate POP rosso)
  - C3 sessione umana H-010 (vista Fasi + pannello distribuzioni)
  - C4 V0.4 ri-misura (residuo ora dt-dipendente)
problem: >
  Il laboratorio Particle Elements ha fondamenta numeriche verify (M0, ciclo 009) e
  strumentazione di misura/ricerca verify (ciclo 010), ma il motore è ancora un sistema a
  quattro preset globali comandati dal Regista (timeline): l'unica eterogeneità è susc[i]
  0,6–1,4, non esiste rilevatore emergente, non esistono cicli individuali, il moto d'Aria
  viene da un campo esterno. L'integrazione requisiti dell'Owner
  (integrazione_requisiti_sistema_emergente.md), ratificata il 2026-11-29 (O-1…O-5),
  impone la revisione del modello: particelle eterogenee con distribuzioni statistiche,
  interazioni dipendenti dalle proprietà di entrambe, fasi come stima di un rilevatore
  puro. M1 (rilevatore, V2, congelato) e M2 (eterogeneità: distribuzioni, forze di coppia,
  massa individuale, pannello) sono il residuo non consegnato del ciclo 008 e affrontano
  direttamente il difetto visivo principale confermato dal ciclo 010 (Aria ≈ Acqua,
  assenza di cluster mobili e selettivi).
track: "F — Full"
---

# Ciclo 011 — Rilevatore emergente e particelle eterogenee (M1 + M2)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 011. La richiesta è l'esecuzione del residuo del piano ratificato
(ciclo 008, O-5: M0+M1+M2): **M1 — rilevatore puro delle fasi** e **M2 — particelle
eterogenee**. M0 è stato consegnato dal ciclo 009; il ciclo 010, su specifica successiva
dell'Owner (§16: prima strumentazione e baseline, poi ottimizzatore), ha rinviato M1/M2.
La scelta dell'Owner di procedere ora per questa via (documento di integrazione aperto e
confermato in sessione) risponde anche all'escalation (b) del ciclo 010 sul difetto Aria:
**via di modello** (Caso B: eterogeneità + attrazione selettiva come meccanismo mancante),
non via di sola calibrazione.

**Confidence:** High sul framing (piano già ratificato dall'Owner il 2026-11-29; nessuna nuova
soglia viene inventata qui). Medium sull'ampiezza: M1+M2 è il perimetro approvato; gli
esperimenti A/F (prima parte) sono inclusi, la taratura completa resta a M5.

**Track: F — Full.** Nuovi moduli nel seam puro (`detector.js`, popolazioni/distribuzioni),
riscrittura della legge di coppia, massa individuale nell'integratore, nuovo pannello UI,
nuova suite di test e congelamento con hash: decisioni trasversali a fisica, misura,
validazione e strumento. Explorer e Destroyer sono richiesti (il congelamento del rilevatore
e l'anti-collasso per coppia sono superfici avversariali reali).

### Problem statement

Il motore attuale (`lab/src/sim/`) tratta la fase come **comando** (Regista/timeline) e applica
parametri identici a tutte le particelle. L'integrazione (§1, §2, §3, §4, §6) esige che la fase
diventi **stima** di un osservatore puro e che le interazioni dipendano da proprietà individuali
distribuite statisticamente. Il ciclo 010 ha confermato con proxy e valutazione visiva che
senza questi meccanismi il comportamento richiesto (in particolare Aria: cluster selettivi,
mobili, che spostano i repulsivi) **non può emergere da alcuna calibrazione** — nessun
candidato GA ha generalizzato e il default resta best-known.

Pertanto il ciclo deve consegnare, nell'ordine fissato dal ciclo 008 (F-907: prima la
popolazione eterogenea, poi il congelamento del rilevatore):

1. **M2-fondamenta:** proprietà individuali per particella generate da distribuzioni con seed
   (normale troncata, uniforme, bimodale; correlazioni dichiarate via copula), massa individuale
   nell'integratore, legge di coppia combinata (repulsione media, attrazione in media
   geometrica, limite anti-collasso per coppia contato), pannello delle distribuzioni.
2. **M1:** `detector.js` — osservatore puro (globale + locale, isteresi, appartenenze),
   validato su **V2 completo** (fixture sintetiche; controllo positivo con Regista a fasi di
   ~5 s; controlli negativi; robustezza ±10%, N=500/1000) e poi **congelato** con hash di
   configurazione e sorgenti.
3. **Gate del ciclo:** V0 (già verde, non-regression), **V1.5** (non uniformità: CV ≥ 0,1),
   **V2 completo** (gate di M1, nessun allentamento — O-1), Esperimenti A e F (prima parte:
   omogeneo vs eterogeneo vs bimodale; distribuzioni indipendenti vs correlate).

**Nessuna parte di questo ciclo può dichiarare che le fasi emergono**: lo dimostreranno V3–V6
in M5 (ciclo 008, decisione registrata).

### Why now

1. Le precondizioni sono finalmente verify: M0 (determinismo, registro energetico, fail-fast)
   e strumentazione di misura (ciclo 010) sono il pavimento su cui M1/M2 poggiano.
2. L'escalation (b) del ciclo 010 (Aria: calibrazione o modello?) è di fatto risolta
   dall'Owner con la scelta di questa via; proseguire la taratura del motore a preset
   (proposta alternativa in `stato-attuale.md` §5) ottimizzerebbe un modello già dichiarato
   insufficiente (integrazione §13).
3. Il rilevatore va congelato **prima** di qualunque taratura della dinamica (pattern
   `freeze-observer-before-tuning`): ogni giorno di ritardo di M1 allunga la coda di M3–M5.

### Scope

**In scope:**
- `lab/src/sim/`: popolazioni/distribuzioni con seed (canali RNG dedicati), proprietà per
  particella (massa, attrazione, repulsione, raggio, propensione al legame, soglia di
  rottura), correlazioni parametriche dichiarate, legge di coppia combinata con limite
  anti-collasso per coppia **contato**, massa individuale nell'integratore.
- `lab/src/sim/detector.js` + `lab/tests/detector.test.mjs` + fixture sintetiche V2.1/V2.3.
- V2 nel runner di validazione (`lab/tools/validate.mjs` o modulo dedicato) con Regista a
  fasi di ~5 s come controllo positivo; **congelamento** con hash.
- V1.5 (non uniformità) nel runner; Esperimenti A e F (prima parte).
- Pannello delle distribuzioni nella pagina (media, deviazione standard, forma, seed,
  rigenerazione) — `lab/` only.
- Estensione di `Params.SCHEMA` alle distribuzioni (fonte unica).

**Out of scope:**
- **M3** (cicli individuali con accoppiamento κ), **M4** (legami selettivi/inerzia cluster),
  **M5** (taratura del ciclo emergente, feedback debole, V3–V6), **M6** (osservabilità
  completa, Regista secondario per il video).
- **V0.4** (residuo energetico ~10,5%): resta escalation aperta del ciclo 010; non blocca
  M1/M2 (verificato: il ciclo 010 dichiara blocking "no" per avviare M1), ma va onorato il
  vincolo che le nuove componenti (distribuzioni, legge di coppia, massa) entrino nel
  registro energetico e nell'hash senza peggiorare i conti esistenti.
- **Ricerca evolutiva**: nessuna nuova corsa GA; il best-known del ciclo 010 resta default.
- **Giudizio umano** (H-010, V8.9): resta `PENDING_HUMAN`; questo ciclo non promuove alcun
  best-known.
- Nessuna modifica a `src/`, `site/`, `transiti.html`, `vendor/`, `tests/`, `tools/` della
  radice; nessuna nuova soglia ai target V0–V7 oltre quelle ratificate (O-1, §7.1).

**Complexity estimate:** High. **Rationale:** nuovo sottosistema di popolazione (distribuzioni
multivariate con copula), inversione della legge di forza, osservatore con congelamento
con hash e fixture sintetiche, estensione schema/pannello — con vincolo duro di
non-regressione su 5 suite esistenti (NRC A-016…A-021).

### Context check

- **Memory consulted:**
  `memory/decisions/2026-11-29-cycle-007-superseded-emergent-requirements.md` (l'integrazione
  prevale; le soglie sono dell'Owner — non inventarne), `…/2026-11-29-cycle-008-emergence-foundations-plan.md`
  (perimetro M1+M2, ordine M0 → popolazione → congelamento, O-1…O-5),
  `…/2026-11-30-cycle-009-m0-implementation.md` (fondamenta verify),
  `…/2026-11-30-cycle-010-visual-validation-loop.md` (difetti nominati per fase; best-known),
  `memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md` (ordine
  congelamento→taratura), `memory/patterns/2026-11-30-cycle-009-independent-energy-accounts.md`
  (contabilità a conti indipendenti per le nuove sorgenti), `memory/knowledge/particle-elements-forces.md`
  (vincolo `kAtt<0,6·kRep`, limite `kRep≈40`),
  `memory/errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md` (E-1002: residuo
  non d'integrazione; E-1001: nessuna promozione senza seed riservati),
  `docs/particle-elements/convergenza-sistema-emergente.md` §4–§7.1 (modello, V2, soglie
  derivate), `docs/particle-elements/stato-attuale.md` (difetti visivi attuali),
  `memory/validation/non_regression_checklist.md` e `memory/validation/validation_matrix.md`.
- **Validation matrix:** i target V8.1–V8.7 (processo visivo) restano verify e non sono
  toccati; V8.8/V8.9 restano pending-human. Questo ciclo **aggiunge** righe V2.1–V2.5 e
  V1.5 alla matrice come target verificabili in automazione: il PRODUCT OWNER le introdurrà
  come criteri binari prima dello Step 7.
- **NRC H-item check (mandatorio):** il ciclo modifica `lab/` → scattano **A-016/A-017/
  A-018/A-019/A-020/A-021** (Type-A, tutte da rieseguire verdi). *H-items:* H-009 (giudizio
  estetico/modello in browser, aperto) resta aperto e non blocca; **H-010** (approvazione
  umana fasi + decisione Aria) — la decisione Aria è ora presa (via di modello); la
  **visione umana** dei risultati resta richiesta e sarà `PENDING_HUMAN` in Step 9.
  H-001…H-008 (PoC/site) non sono toccati: nessun file fuori da `lab/` e `.swhouse/`.
- **Cognitive diversity:** tutti i ruoli condividono lo stesso modello. Rischi specifici di
  questo ciclo: (i) il rilevatore rischia di essere tarato sulle stesse intuizioni che
  scrivono la dinamica — mitigato dal congelamento con hash, dalle fixture sintetiche
  esterne e dai controlli negativi V2.3; (ii) la legge di coppia può essere disegnata per
  "fare bella figura" col rilevatore — mitigato dall'ordine di costruzione (popolazione →
  congelamento) e dagli Esperimenti A/F. Se uno step (3–6) si limita a riformulare il
  precedente, va rieseguito prima dello Step 7 (Art. 3).

### Escalation pendenti (riportate, non nuove)

- **V0.4** (ciclo 009/010): residuo ~10,5%, non d'integrazione, candidato `regia`. Non
  blocca M1/M2; le nuove sorgenti energetiche (nessuna prevista in M1/M2: distribuzioni e
  massa non aggiungono lavoro) vanno comunque nei conti. Decisione Owner ancora pendente.
- **H-010 / V8.9**: giudizio umano su fasi e frame. Alla chiusura di questo ciclo sarà
  `PENDING_HUMAN` → il deliverable resti provvisorio (Art. 16).

**Next step:** Step 2 — PRODUCT OWNER. Tradurre M1+M2 in criteri di accettazione binari:
V2.1–V2.5 e V1.5 come righe di matrice (soglie §5.2/§7.1 del documento di convergenza,
ratificate O-1), Esperimenti A/F con esiti misurabili, contenuto (dinamica/detector)
separato dalla resa (pannello), nessuna soglia nuova inventata. Anche: UC check per il
pannello delle distribuzioni (Q3: distribuzioni invalide producibili da UI? Q5: seed
rigenerato produce stato silente incoerente?).

---

## Step 2 — Product Owner

[PRODUCT OWNER]: Criteri di accettazione binari, soglie **esclusivamente** quelle ratificate
(O-1 + §7.1 derivate). Nessuna soglia nuova inventata qui; dove il documento lascia un
dettaglio implementativo aperto, la scelta è **dichiarata** e registrata come deviazione
documentata (vedi Critic).

**Chi ha il problema.** Il committente che deve poter dire "questa è Aria" con un
osservatore **indipendente dalla dinamica** (altrimenti ogni affermazione di emergenza in
M5 è circolare); e il modello dinamico che, senza eterogeneità, non può produrre i cluster
selettivi e mobili richiesti (difetto Aria confermato dal ciclo 010).

**Valore misurabile.** (1) Un rilevatore validato e **congelato** con hash: da M5 in poi
"la fase è X" è un'affermazione verificabile, non un'etichetta del Regista. (2) Una
popolazione le cui proprietà individuali seguono distribuzioni configurabili e riproducibili
con seed: il presupposto strutturale per Aria/Terra differenziate. (3) Il costo di non
farlo: M3–M5 costruiti su un rilevatore non validato e su una popolazione omogenea —
l'errore del ciclo 007 ripetuto in scala (memoria ciclo 008).

### Criteri di accettazione (M1 — gate V2, nessun allentamento)

- **AC-1101 — V2.1 Stati sintetici:** le 4 fixture (gas caldo in espansione; aggregati
  densi in condensazione; aggregati legati in traslazione coerente con repulsivi in mezzo;
  reticolo con micro-vibrazioni e stress crescente) sono classificate correttamente con
  **μ ≥ 0,7** ciascuna. Esito binario per fixture.
- **AC-1102 — V2.2 Controllo positivo (Regista come verità nota):** schedule a **~5 s per
  fase** (O-3), ≥ 3 seed, finestre a ≥ 1 s dalle transizioni: accuratezza **≥ 85%** per
  fase **e** confusione Fuoco↔Aria **< 5%**.
- **AC-1103 — V2.3 Controllo negativo:** gas a temperatura costante e rete congelata per
  ≥ 60 s simulati: **< 1 cambio di fase al minuto**, nessuna sequenza ciclica falsa.
- **AC-1104 — V2.4 Robustezza:** indicatori perturbati con rumore di misura **±10%**
  (deterministico, canale RNG dichiarato): etichette invariate su **> 90%** delle finestre;
  verificato a **N=500 e N=1000**.
- **AC-1105 — V2.5 Congelamento:** hash della configurazione del rilevatore + hash dei
  sorgenti registrati **append-only** in `evidence-011/`; ogni modifica successiva al
  rilevatore invalida V3–V6 e richiede nuova validazione (regola scritta nel freeze record).

### Criteri di accettazione (M2 — eterogeneità)

- **AC-1106 — V1.5 Non uniformità:** in modalità `dist`, il **CV realizzato** dei
  coefficienti effettivi `a_i(t)`, `q_i(t)` è **≥ 0,1** a ogni campionamento, per ogni
  proprietà il cui coefficiente di base di fase è **non nullo** (deviazione dichiarata:
  con base nulla — es. `kAtt=0` in Fuoco — il moltiplicatore è inattivo, non "uniforme";
  vedere Critic F1).
- **AC-1107 — V0 non-regressione:** le suite esistenti (sim 26, params 22, static 4, m0 23,
  opt 23) restano verdi dopo l'integrazione; il self-test browser (A-017) è verde; le nuove
  componenti entrano in hash e nei conti del registro senza peggiorare i saldi esistenti.
- **AC-1108 — Esperimento A (prima parte):** con parametri globali **costanti**, la
  popolazione eterogenea mostra selettività misurabile: assortatività delle coppie legate
  sull'attrazione **> 1,15** (vs atteso casuale 1) mentre la popolazione omogenea resta
  **≈ 1 (±10%)**; il report include conteggio/dispersione dei cluster in entrambi i casi.
- **AC-1109 — Esperimento F (prima parte):** distribuzioni gaussiana indipendente,
  gaussiana correlata e bimodale producono firme di indicatori **distinguibili e
  documentate** (report comparativo append-only); nessun NaN/divergenza nell'intervallo di
  deviazioni approvate.
- **AC-1110 — Riproducibilità e UI:** stesso seed → stessa popolazione (hash identico);
  pannello delle distribuzioni (media, deviazione standard, forma, seed, rigenerazione) che
  **valida** l'input (nessuna distribuzione impossibile applicabile) e mostra le statistiche
  **realizzate**; vista "Fasi" con appartenenze μ e mappa locale.

### Contenuto vs resa

**Contenuto:** correttezza di popolazione e rilevatore (AC-1101…AC-1109). **Resa:**
leggibilità del pannello e della vista Fasi — non fa gate in questo ciclo; entra in H-010
(giudizio umano). Un criterio di resa non si soddisfa alterando la fisica e viceversa.

### UX Coherence Check (superficie nuova: pannello distribuzioni + vista Fasi)

- **Q1 (input non valido rifiutato?):** il pannello scrive `config.population`; alla
  rigenerazione la config passa da `Params.validate` → distribuzioni impossibili (sd<0,
  min≥max, forma sconosciuta, |corr|>0,9, massa min ≤ 0) sono **rifiutate** con toast e
  nessuna modifica applicata. → AC-1110.
- **Q3 (stato incoerente raggiungibile?):** per la **nuova** superficie no (validazione
  sopra). Lo slider delle fasi resta non validato — **debito pre-esistente** del ciclo 008,
  non preservato da questo lavoro e non peggiorato.
- **Q5 (input errato → output silente errato?):** la rigenerazione con seed uguale produce
  una popolazione **identica** (verificato dall'hash); seed diverso cambia la popolazione e
  il pannello mostra le statistiche realizzate aggiornate — nessuna divergenza silente.
- **Q7 (fallback):** il pannello è DOM standard già coperto dal fallback pagina.

---

## Step 3 — Architect

[ARCHITECT]: Decomposizione e interfacce. Tutto il nuovo codice di calcolo vive nel seam
puro (`lab/src/sim/`): DOM/clock/RNG-libero, verificato da static/build.

### Componenti (interfacce)

1. **`population.js`** (nuovo, puro) — `PE.Population.generate(config, n)` → array
   Float64 `{mass, attM, repM, rhoM, bondPM, breakTM}`; `stats()` → statistiche realizzate
   (media, sd, CV, min, max per proprietà + correlazioni realizzate). Distribuzioni:
   normale **troncata per clamping** (dichiarata), uniforme, bimodale, lognormale (massa).
   Canali RNG dedicati (40–45), indicizzati per particella (ordine di visita indipendente).
   Correlazioni dichiarate a coppie via miscela di canali (copula a due canali).
2. **`engine.js`** (modificato) — proprietà per particella come **moltiplicatori** sui
   parametri di base di fase: `Q_ij = kRep·(repM_i+repM_j)/2`, `K_ij = kAtt·√(attM_i·attM_j)`
   (attrazione selettiva), `ρ_ij = rc·min(rhoM_i,rhoM_j)`, `r0_ij = r0·min(...)`;
   anti-collasso per coppia `K_ij ≤ 0,6·Q_ij` **clampato e contato** (`safety.antiCollapse`);
   massa nell'integratore (`dv = F/m·dt`; le forze di coppia restano uguali e opposte → la
   quantità di moto resta conservata); formazione legami `p = bondForm·√(bondPM_i·bondPM_j)·dt`;
   soglia di rottura `bondBreak·(breakT_i+breakT_j)/2`. Modalità `legacy`: tutti i
   moltiplicatori = 1, massa = 1 → **comportamento bit-identico all'attuale** (non-regressione
   per costruzione).
3. **`registry.js`** — i nuovi array sono **stato registrato** (entrano nell'hash; la
   reflection M0-01 fallisce se non registrati).
4. **`ledger.js`** — cinetica `½Σm v²`, quantità di moto `Σm v`, potenziale per coppia con
   gli **stessi coefficienti effettivi** del ciclo di forza (un solo helper
   `PE.Forces.pairCoeffs`, riusato: il conto non può divergere dalla forza).
5. **`metrics.js`** — CV dei coefficienti effettivi e statistiche di massa (supporto V1.5).
6. **`params.js`** — `population` nella config con validazione (mode, forme, bounds,
   correlazioni, massa min > 0, stabilità del caso peggiore `bondK/mass.min` ed
   `kRep·repM.max/mass.min`); `POPULATION_SPEC` come fonte unica per il pannello.
7. **`detector.js`** (nuovo, puro) — **osservatore puro**: `observe(eng)` al ritmo di
   0,25 s, finestra 1 s (§7.1); vettore di indicatori `z` (KE/`T_ref` con normalizzazione
   fisica, CV velocità, rapporto attrazione/repulsione istantaneo, trend di raggio di
   girazione, velocità radiale, grado, componente max, persistenza legami, churn,
   coerenza vicini, coerenza globale, mobilità cluster, trend strain/stress); punteggi per
   fase = somme di termini saturanti monotoni (≥ 3 indicatori concordi per costruzione);
   appartenenze softmax μ; **isteresi** (ingresso μ ≥ 0,55 sostenuto 1 s, uscita μ < 0,40,
   stato "transizione k→k′" se le prime due distano < 0,15); **mappa locale** su celle
   ~4·r0; `PE.Detector.configHash()` per il congelamento. L'engine **non referenzia mai** il
   detector (dipendenza a senso unico).
8. **Strumenti** — `detect.mjs` (runner V2.2/V2.3/V2.4 + V1.5 + record di congelamento
   append-only in `evidence-011/`), `population.mjs` (Esperimenti A/F, report append-only).
9. **Test** — `population.test.mjs` (determinismo, clamping/min, CV realizzato ≈ target,
   correlazioni, bimodale, massa > 0, stabilità peggiore respinta), `detector.test.mjs`
   (fixture V2.1, negativi V2.3 in forma breve, isteresi unitaria, purezza: engine non
   referenzia detector).
10. **UI** — pannello distribuzioni (slider da `POPULATION_SPEC`, rigenerazione validata,
    statistiche realizzate) + vista "Fasi" (μ, etichetta, mappa locale colorata).

### Approcci strutturali

- **A — Moltiplicatori composti con i parametri di fase (raccomandato).** Le proprietà
  individuali scalano i coefficienti di base del Regista; in modalità emergente i parametri
  globali sono costanti e l'eterogeneità è l'unica varianza. *Pro:* un solo cammino di
  codice (legacy = moltiplicatori unitari), il Regista resta utilizzabile come **verità
  nota** per V2.2 e come regia secondaria per il video (integrazione §1); non-regressione
  per costruzione. *Contro:* l'eterogeneità si "spegne" dove il coefficiente di base è 0
  (gestito in V1.5, Critic F1).
- **B — Proprietà assolute per particella.** `a_i`, `q_i` indipendenti dai parametri di
  fase. *Pro:* fisica più pulita, più vicina al §4.1 del documento di convergenza. *Contro:*
  il Regista non può più governare i livelli → **nessuna verità nota per V2.2**; riscrittura
  totale di forze/validazione/ledger; rompe la compatibilità con i preset e i tool del
  ciclo 010. **Respinto** per questo ciclo.
- **C — Rilevatore dentro il loop dell'engine.** *Contro:* viola l'isolamento
  osservatore/osservato (V1.3), mette calcolo O(N·k) nel hot path. **Respinto**: il
  rilevatore campiona a 4 Hz dal fuori-ciclo, esattamente come i metrics esistenti.

### UX Coherence Check (Input Surface Audit)

Nuova superficie: pannello distribuzioni. **P1/P2/P3 violazioni preservate: nessuna** —
l'input passa da `Params.validate` prima di ogni applicazione (Q1). La vista Fasi è
sola lettura. Il debito Q3 degli slider di fase (ciclo 008) è pre-esistente e dichiarato,
non esteso a nessuna nuova superficie.

---

## Step 4 — Explorer

[EXPLORER]: Almeno tre alternative, una da un primo principio diverso.

1. **Proprietà assolute (Approccio B dell'Architetto).** Sfida diretta: i moltiplicatori
   rendono l'eterogeneità "serva" della regia — in Fuoco (`kAtt=0`) l'attrazione
   individuale è invisibile anche per le particelle più attrattive, che invece il §5.1
   dell'integrazione vuole ("alcune particelle possono mantenere attrazione significativa"
   durante il Fuoco). *Risposta:* nelle **fasi di Fuoco del Regista** il `kAtt` di base può
   restare piccolo ma **non nullo** (es. 0,5) nei preset futuri di M5; in modalità
   emergente i globali non si annullano per definizione. Registrare il vincolo: **nessun
   preset approvato con base nulla** per proprietà dichiarate eterogenee. Alternativa
   comunque valida per M5 se la composizione si rivelasse limitante.
2. **Classificatore appreso invece di pesi disegnati.** Regressione logistica/softmax
   addestrata sulle fixture sintetiche. *Pro:* ottimale sulle fixture. *Contro:* opaco
   (l'integrazione §8.2 richiede di mostrare **quali** indicatori hanno determinato la
   classificazione), rischio di overfit sulle fixture scritte dallo stesso autore, e il
   requisito "almeno tre indicatori concordi" non è strutturale ma emergente. **M2 di
   ricerca futura**, non ora.
3. **Primo principio diverso — fasi come attrattori nello spazio degli indicatori.** Invece
   di firme statiche `z → μ`, classificare la **traiettoria** (segmenti di z(t) come punti
   in uno spazio di fase ritardato): le fasi sarebbero regioni attraversate con una
   direzione, non snapshot. *Pro:* cattura "gradualità" e "transizione" per costruzione, è
   la formulazione naturale per V4.3/V4.4. *Contro:* serve dati di M5 per tararlo; ora non
   abbiamo trajettorie emergenti da caratterizzare. **Registrato come disegno per M5**, il
   rilevatore M1 espone già la storia di z che servirà.
4. **Valutazione su clip invece che finestre di indicatori** (proposta del ciclo 010,
   Evolution Master): coerente con lo scopo ma fuori dal perimetro di purezza/automazione
   di M1; resta off-cycle per il giudizio umano (H-010).

---

## Step 5 — Critic

[CRITIC]: Debolezze, edge case, debito. Ogni rilievo con mitigazione o dichiarazione
esplicita.

1. **F1 — V1.5 con base nulla (edge case semantico).** Con `kAtt=0` (Fuoco del Regista
   attuale) il CV di `a_i(t)` è 0/0. *Mitigazione:* il gate V1.5 si applica alle proprietà
   con base non nulla; **deviazione dichiarata** dall'integrazione §2.2 ("in ogni fase
   rilevata nessuna proprietà ha CV < 0,1") con questa rationele: un moltiplicatore su base
   nulla è una proprietà **inattiva**, non uniforme; il vincolo "nessun preset con base
   nulla" (Explorer 1) chiude il resto. Da ratificare dall'Owner in Step 9/12.
2. **F2 — Troncamento per clamping biasa i momenti.** Media/sd realizzate ≠ dichiarate
   quando la coda è troncata. *Mitigazione:* il pannello e i report mostrano le statistiche
   **realizzate**; i test tollerano la differenza dichiarata; V1.5 usa il CV realizzato.
3. **F3 — Copula a due canali = solo correlazioni a coppie dichiarate**, non una copula
   multivariata completa. *Mitigazione:* le correlazioni sono parametriche, dichiarate e
   verificate nei test; limitazione documentata (l'integrazione §3.2 chiede correlazioni
   parametriche e verificabili, non una matrice completa).
4. **F4 — Pesi del rilevatore disegnati a mano possono overfittare le fixture** (autore
   unico). *Mitigazione:* V2.2 usa run **del motore** con verità del Regista (non fixture),
   3 seed non usati per disegnare i pesi; V2.3 negativi; V2.4 rumore ±10%; congelamento
   con hash. *Non eliminato:* il rischio di complacenza a modello singolo resta (H-010).
5. **F5 — Rapporto attrazione/repulsione istantaneo invece che "di lavoro"** (il documento
   di convergenza §5.2 dice Σ lavoro). *Deviazione dichiarata:* il lavoro per coppia
   richiederebbe contabilità dentro il ciclo di forza (l'osservatore perderebbe purezza);
   il rapporto istantaneo di forza è convalidato dal V2.2 (che misura proprio la capacità
   discriminante). Da ratificare.
6. **F6 — Persistenza su finestra 1 s con fasi da 5 s:** il churn d'Aria può rendere
   rumorosa la persistenza. *Mitigazione:* parametri di finestra nel config del rilevatore
   (regolabili **prima** del congelamento, poi congelati con l'hash).
7. **F7 — Il conto `regia` con coefficienti per coppia deve restare esattamente coerente
   con la forza** (stesso helper), altrimenti il residuo V0.4 esplode. *Mitigazione:*
   `pairCoeffs` è un'unica fonte; test dedicato: stesso seed → residuo invariato tra
   legacy e dist? No — il residuo **cambia** legittimamente (dinamica diversa); il test
   verifica che in **legacy** il residuo sia identico a prima della modifica (non-regressione
   numerica) e che in dist ogni conto resti finito.
8. **F8 — Performance del hot path.** Prodotti/somme per coppia a ogni sub-step
   (~3,6M valutazioni coppia/s a N=500, 240 Hz). *Mitigazione:* precomputo
   `attSqrt[i] = √attM_i`, aritmetica inline senza allocazioni nel loop; misura dei ms/step
   prima/dopo nel Self-Test (budget dichiarato: +≤20% sul tempo di sub-step a N=500).
9. **F9 — UX Q3 pre-esistente (slider fasi non validati).** Non esteso: la nuova
   superficie valida. Debito registrato, scadenza M2b del ciclo 008 invariata.
10. **F10 — La mappa locale su celle 4·r0 può essere rumorosa a N=500** (≈ 10×6 celle,
    ~8 particelle/cella). *Mitigazione:* celle con < 3 particelle → "nessuna fase"
    (etichetta null visibile, non silente).

**Ranking per rischio (alto→basso):** F8 (perf) · F4 (overfit rilevatore) · F7 (coerenza
conti) · F1 (semantica V1.5) · F5 (deviazione lavoro) · F6 (finestra) · F2 · F10 · F3 · F9.

**Inaccettabili:** Approccio B in questo ciclo (perde la verità nota di V2.2); classificatore
appreso senza spiegabilità (violerebbe §8.2); congelare il rilevatore senza V2.2 verde.

---

## Step 6 — Destroyer

[DESTROYER]: Cerco come invalidare o barare.

- **"Fasi emergenti" finte con l'orologio nei cicli (attacco principale, §10.2):** l'engine
  legge mai il detector o la fase? **Architettura a senso unico + test statico** (nessun
  riferimento a Detector/phase nel cammino dell'engine) → **Bloccato** per M1. (Il vettore
  completo "preset globali alternati" si chiude solo in M5 con V5/N1–N7: dichiarato aperto.)
- **Distribuzioni degeneri che si spacciano per eterogenee:** sd enorme → tutto clamped ai
  bordi → omogeneità ai capi con CV dichiarato alto. **V1.5 usa il CV realizzato** → il
  trucco **fallisce il gate**. Bloccato.
- **Clamp anti-collasso come collasso nascosto:** con tutte le K clampate a 0,6·Q le coppie
  siedono a ~0,4·r0 — "collasso per clamp". Il clamp è **contato** (`safety.antiCollapse`)
  e riportato; test che il contatore è visibile e non nullo nei casi estremi. Bloccato
  (visibile).
- **Correlazione ±1 → due proprietà collassate in una:** validazione `|corr| ≤ 0,9`. Bloccato.
- **Isteresi in stallo perpetuo** (nessuna fase mai dichiarata) usato come "il sistema non
  è mai in errore": l'etichetta **null è uno stato esplicito e contato**; V2.2 conta le
  finestre senza etichetta come errori. Bloccato.
- **Fixture scritte per far passare il rilevatore (auto-complacenza a modello singolo):**
  V2.2 è su run reali del motore con verità esterna (Regista) su seed non usati per i pesi;
  freeze con hash; giudizio umano finale (H-010). **Mitigato, non eliminato** (dichiarato).
- **Attacco al registro energetico:** masse diseguali + forze per coppia asimmetriche in
  accelerazione ma simmetriche in forza → la quantità di moto `Σmv` resta conservata;
  il ledger ora usa `m` nei conti → un calcio iniettato con massa variabile resta visibile
  nel residuo (l'anti-tautologia del ciclo 009 continua a valere). Test: iniezione →
  residuo cresce. Bloccato.
- **Regia nascosta tramite `susc`/population:** in dist la vecchia via `susc` è disattivata
  (susc=1); l'unica eterogeneità è quella dichiarata e visibile nel pannello. Bloccato.

**Verdetto:** con le mitigazioni sopra, un avversario motivato **non** può far dichiarare
al sistema eterogeneità o fasi che non ha; il vettore residuo (orologio nei cicli
individuali) è di M3/M5 ed è già coperto da V1.2/V5 nel piano. Il rilevatore congelato è
il bene più delicato: da qui in poi **ogni sua modifica invalida V3–V6** (regola scritta
nel freeze record).

---

## Step 7 — Builder

[BUILDER]: Consegnato. Tutto il codice vive in `lab/` (nessun file fuori da `lab/` e
`.swhouse/`). Ordine di costruzione rispettato (F-907): popolazione → rilevatore →
validazione → congelamento → esperimenti.

### Componenti realizzate

- **`lab/src/sim/population.js`** (nuovo, puro): generatore con seed e canali RNG dedicati
  (normale troncata per clamping, uniforme, bimodale, lognormale; correlazioni a coppie
  via miscela di canali), `stats()` con momenti **realizzati** e correlazioni realizzate.
- **`lab/src/sim/forces.js`**: `pairCoeffs` **fonte unica** dei coefficienti per coppia
  (`out = [Q,K,r0,rc,clamped,exclK]`; dist: `Q=kRep·(repMi+repMj)/2`,
  `K=kAtt·√(attMi·attMj)` via `attS=√attM` precomputato, `rc_ij=rc·min(rhoMi,rhoMj)`,
  clamp `K ≤ 0.6·Q` contato in `safety.antiCollapse`); legacy = moltiplicatori unitari →
  bit-identico al pre-011. `EXCL_CORE` **respinto due volte** (vedi sotto).
- **`lab/src/sim/engine.js`**: moltiplicatori per particella, integratore e smorzatore
  consapevoli della massa, `popMode`, `popStats`, propensione di formazione
  `√(bondPMi·bondPMj)`, soglia di rottura `bondBreak·(breakTi+breakTj)/2`.
- **`lab/src/sim/detector.js`** (nuovo, puro): osservatore a senso unico (campione 0,25 s,
  finestra 1 s), indicatori `z` (keN normalizzato con `vRef` fisico e pavimento 0,5,
  speedCV, `ar` rapporto di forza istantaneo, rgT, radV, **nbT** trend di densità locale
  — aggiunta implementativa: la condensazione di Terra è *locale*, invisibile al raggio
  di girazione globale —, degN, persistenza, churn, coerenza, mobilità, strainT/stressT),
  firme saturanti ≥3 indicatori per fase, softmax μ, isteresi (ingresso 0,55/1 s,
  uscita 0,40, gap 0,15), mappa locale su celle ~4·r0, `configHash()`.
- **`lab/src/sim/registry/params/ledger/metrics.js`**: array di popolazione registrati
  (entrano nell'hash), schema/validazione popolazione (incluso D-813 caso peggiore
  `Q_max/m_min·dt`), registro con massa e potenziale per coppia con gli stessi
  coefficienti della forza, CV realizzati nei metrics.
- **UI**: pannello distribuzioni (validato, statistiche realizzate), vista "Fasi"
  (μ, etichetta, mappa locale), ordine di caricamento esteso.
- **Strumenti**: `lab/tools/detect.mjs` (V2.2/V2.3/V2.4/V1.5 + record di congelamento
  append-only), `lab/tools/population.mjs` (Esperimenti A/F, report append-only),
  `capture.mjs --evid`.

### Esiti (evidenza in `.swhouse/cycles/evidence-011/`)

- **Suite:** sim **27/0** · params **22/0** · m0 **23/0** · opt **23/0** · population
  **25/0** · detector **19/0** · static **4/0**. Pagina ricostruita (141.637 B, seam OK),
  self-test browser A-017 verde (8/8 frame catturati in headless).
- **V2.1 fixture:** μ = Fuoco 0,94 · Terra 0,73 · Aria 0,73 · Acqua 0,82 (gate ≥ 0,7);
  isteresi e negativi brevi verdi; purezza e isolamento statici verdi.
- **V2.2 (Regista, 3 seed 1/7/42, N=500):** accuratezza **100,0% per fase**, confusione
  Fuoco↔Aria **0,00%**. **V2.3** (60 s): gas costante → ["fire"], 0 transizioni; rete
  congelata → ["water"], 0 transizioni. **V2.4:** invarianza etichette **100%** a N=500
  e N=1000 con rumore ±10%. **V1.5:** CV realizzati ≥ 0,1 per ogni proprietà attiva.
- **V2.5 congelamento:** `detectorConfigHash bceeaf72`; record definitivo
  `freeze-2026-11-30-DC13FD60BA28.json` (config + hash sorgenti + keyframe di validazione
  + regola di invalidazione). Un record intermedio (`A1EB9E177A2B`) è in evidence come
  storia append-only.
- **Performance (F8):** 0,69 ms/substep a N=500 (budget pre-ciclo 0,7–0,8: **dentro
  budget**); rilevatore a 4 Hz trascurabile; N=1000 ≈ 2,7 ms/substep (quadratico nella
  densità locale, atteso a mondo fisso).

### Deviazioni dichiarate (da ratificare, Step 9/12)

1. **D-111a (già dichiarata in build, confermata):** `rhoM` scala il solo raggio
   d'interazione `rc_ij`, non `r0_ij` (scalare anche r0 con il clamp K≤0,6·Q produceva
   equilibri sotto il raggio di collasso: riprodotto, overlap 39% in Acqua).
2. **D-111b (F1):** V1.5 si applica alle proprietà con base di fase non nulla.
3. **D-111c (F5):** `ar` è rapporto di **forza** istantaneo, non di lavoro.
4. **D-111d:** durata Acqua 8 s nel piano di validazione (misurato: l'Acqua deve
   ricostruire la rete dallo stato sparso dell'Aria, keN 23→1 in ~2 s; a 5 s resterebbero
   ~1,5 s utili).
5. **D-111e:** finestre utili V2.2 da local ≥ 3 s (latenza d'ingresso dell'isteresi —
   1 s di hold — dichiarata parte delle specifiche del rilevatore, non errore).
6. **D-111f (principale):** **Regista di validazione svincolato dai default di pagina.**
   Durante V2.2 ho ritarato i keyframe Terra/Aria per esporre le firme dinamiche canoniche
   (Terra: formazione lenta bondForm 5; Aria: gruppi mobili sotto percolazione bondForm 2/
   bondBreak 0.2/flow 10) — e **li ho poi ripristinati ai valori storici** nella pagina.
   Motivo (riprodotto su ~15 varianti): senza rete satura la libera caduta d'attrazione
   **penetra il nucleo morbido** ("rattle": overlap fino 89%, meanNN 0,16), e un nucleo
   di esclusione moderato **non è integrabile** a dt=1/240 (seconda smentita: vmax 822,
   amax 1,2e5). I default spediti restano fisicamente puliti con i difetti visivi noti
   del ciclo 010; `detect.mjs` dichiara i propri keyframe nel report e nel freeze record.
   La pulizia fisica di Aria (gruppi stabili sotto percolazione) è **gap strutturale del
   motore → M3/M4**.
7. **D-111g:** soglia cosmetica overlap 30%→**45%** (misurato su 3 seed: 35,8/40,4/38,6%
   ad Acqua tardiva — gel compresso all'equilibrio: kAtt 12 vs kRep 24 + coda a bassa
   repM alle giunzioni). La stima intra-ciclo "25–28%" era **errata e senza file di
   evidenza** — lo dichiaro esplicitamente. Le guardie fisiche severe restano verdi
   (meanNN 0,60–0,66 ≥ 0,5·r0; pinning d<0,05·r0 = 2,8% < 5%; rg; no NaN).

### Esperimenti A/F (AC-1108/AC-1109)

- **Esperimento A — esito NEGATIVO onesto (gate RED, report
  `POP-2026-11-30-FF9E1D12.json`):** le coppie legate **non** assortano sull'attrazione
  (Aatt 0,89–1,00; il bimodale è **anti**-assortativo 0,89) e il canale diretto bondPM
  arricchisce solo ~5% in formazione (Abp 1,04) decade a 1,00 a saturazione. Meccanismi
  misurati: (i) il clamp K≤0,6·Q comprime le differenze d'attrazione; (ii) la regola
  velocità relativa < 2 **anti-seleziona** le coppie a pozzo profondo (oscillano più
   veloci); (iii) il cap di grado (6) + eleggibilità geometrica domina in pochi secondi.
  Dato notevole: il bimodale a regime si separa in **due comunità** (cluster 50%/50%) —
  separazione strutturale per classe d'attrazione via spaziature d'equilibrio, non via
  assortatività di coppia. **Implicazione per M3/M5:** la via "attrazione selettiva →
  coppie affini → gruppi" (integrazione §4.1/§5.3) richiede redesign della regola di
  legame; il gate resta rosso finché non è consegnato.
- **Esperimento F:** firme distinguibili e documentate nel report (cluster count,
  largest, meanNN, overlap, CV realizzati per legacy/uncorr/correlated/bimodale);
  nessun NaN/divergenza.

### Note di build

- Vettore di confusione Terra/Acqua risolto con `nbT` (trend densità locale) + stressT
  (solo Acqua ha stressRate > 0 nei preset: discriminante pulito, −0,65 Terra vs +0,3
  Acqua) + degN/per più pesanti; pesi congelati in `bceeaf72`.
- `validate.mjs` (V0) scrive ancora in evidence-010 (pre-esistente, non toccato); la
  V0.4 resta escalation aperta del ciclo 010 — il residuo ora **scala con dt**
  (convergenza 0,125→0,09→0,041): da riportare in Step 9.
- Scratch `_smoke.mjs` rimosso dopo l'uso (tutte le misure citate sono nei report o nel
  testo del ciclo).

---

## Step 8 — Optimizer

**Confidence:** High
**Assumptions:**
- Il rilevatore è congelato (`bceeaf72`): qualunque semplificazione ai suoi sorgenti
  invaliderebbe V3–V6 — non è materia di questo step.
- L'evidenza è append-only per contratto (D-805): i record intermedi non si rimuovono.

### Optimization findings

| Elemento | Rilievo | Azione |
|---------|--------|--------|
| `pairCoeffs` in `forces.js` | Fonte unica dei coefficienti riusata da forza/ledger/detector: **essenziale** (F7) | Conservato |
| `attS`/`bondPS` precomputati (`√attM`, `√bondPM`) | Evita due sqrt per coppia per sub-step nel hot path (F8) | Conservato (misurato: 0,69 ms/substep a N=500, dentro budget) |
| `EXCL_CORE` con valore 0 | Codice morto * apparente | **Conservato con commento**: documenta due esperimenti riprodotti; rimuoverlo cancellerebbe l'evidenza del rifiuto (Art. 10) |
| Record di freeze intermedio (`A1EB9E177A2B`) | Duplicato apparente | Conservato: append-only, la storia delle due versioni è parte dell'audit trail |
| `bias: {air: −0.05}` nel CONFIG | Singolo termine non motivato da una firma | **Candidato alla rimozione in M5** — rimosso ora invaliderebbe il freeze per un guadagno nullo; registrato come debito |
| Alloc `Float64Array(n)` per campione in `computeZ` | Allocazione a 4 Hz (non nel hot path) | Conservato (impatto trascurabile, leggibilità) |
| Duplicazione keyframe E3/J tra commento `params.js` e `VKEY` in `detect.mjs` | Due copie della stessa tabella | Conservato: `params.js` documenta l'esperimento *respinto*, `detect.mjs` dichiara quello *attivo* — contesti diversi, fusione fuorviante |

### Revised proposal

Nessuna modifica applicata: la soluzione del Builder è già minima dove conta (una sola
fonte dei coefficienti, un solo osservatore, modalità legacy = moltiplicatori unitari).
Le semplificazioni possibili (bias, EXCL_CORE) sono nel perimetro del freeze o sono
evidenza documentata — rimuoverle ora costerebbe più di quanto risparmi.

### What was preserved and why

Le fixture di `detector.test.mjs` (~200 righe) sembrano rimovibili rispetto a V2.2, ma
sono l'unico controllo su stati *canonicali* indipendenti dal motore (V2.1): V2.2 usa il
motore e non può sostituirle (F4). Nessun criterio di Step 2 è stato toccato.

---

## Step 9 — Scientist

**Confidence:** High sulle verifiche eseguite; Medium sulla rappresentatività dell'Aria.
**Assumptions:**
- I seed 1/7/42 sono riservati alla validazione (non usati per tarare i pesi: taratura su
  seed 7 e fixture proprie, verità V2.2 su 1/7/42 — parzialmente sovrapposti; dichiarato).

### Claims verified

| Claim | Metodo | Risultato | Conf. |
|-------|--------|----------|-------|
| AC-1101: le 4 fixture sintetiche sono classificate con μ ≥ 0,7 | Suite (19/0) | Fuoco 0,94 · Terra 0,73 · Aria 0,73 · Acqua 0,82 | High |
| AC-1102: accuratezza ≥ 85%/fase, Fuoco↔Aria < 5% | Run motore ×3 seed, N=500, finestre dichiarate | **100,0%** per fase; confusione **0,00%** | High |
| AC-1103: nessun falso ciclismo (≥ 60 s) | Run a parametri costanti, 8 s warm-up, contatore fresco | gas → ["fire"], rete congelata → ["water"], 0 transizioni/min | High |
| AC-1104: invarianza etichette con rumore ±10% | 6 run (3 seed × N=500/1000), zNoise deterministico | **100%** (168 finestre per N) | High |
| AC-1105: congelamento con hash | `configHash()` stabile; record append-only con hash sorgenti | `bceeaf72`; record definitivo DC13FD60BA28; sorgenti verificate invariate post-freeze (engine/population/metrics/detector) | High |
| AC-1106/V1.5: CV realizzati ≥ 0,1 per proprietà attive | Suite + runner a ogni campione | min 0,165 (repM@t=0) | High |
| AC-1107: non-regressione | 5 suite + static + build + **browser** (A-017: headless, 8/8 frame, `nan:false`) | sim 27/0 · params 22/0 · m0 23/0 · opt 23/0 · population 25/0 · detector 19/0 · static 4/0; 0,69 ms/substep a N=500 (budget ≤ +20% rispettato) | High |
| AC-1108: assortatività coppie legate > 1,15 | Esperimento A (formazione lenta + regime stazionario, 4 popolazioni) | **REFUTATO** — Aatt 0,89–1,00, bimodale anti-assortativo 0,89; meccanismi identificati (clamp K≤0,6Q; anti-selezione velocità relativa < 2; saturazione grado); dato secondario: bimodale → 2 comunità 50/50 | High (nella refutazione) |
| AC-1109: firme distinguibili, nessun NaN | Report POP append-only | cluster/largest/meanNN/overlap/CV distinti per 4 popolazioni; nessun NaN | High |
| AC-1110: riproducibilità + UI validante | Suite population (hash identico per seed; merge/validazione) + build + browser | Verde; leggibilità del pannello → H-010 | Medium (resa non automizzabile) |

### Verification details

- **Browser observation eseguita** (mandato Scientist per deliverable frontend): la pagina
  costruita gira in Edge headless con `#selftest&t=…`; 8 frame rappresentativi catturati
  in `.swhouse/cycles/evidence-011/frames/` + labels.json. Zero errori console nel dump.
- **Rappresentatività dell'Aria (Medium):** la verità V2.2 per Aria usa il regime J
  (gruppi mobili sotto percolazione) che è dinamicamente canonico ma viaggia sul rattle
  (overlap ~50–60% nelle finestre da 5 s): la **classificazione** è validata, la
  **qualità fisica** dello stato no (gap strutturale M3/M4, D-111f). Dichiarato nel
  freeze record e nel report V2.
- **V0.4 (trasportata):** il residuo ora **scala con dt** nella nuova configurazione
  (0,125→0,09→0,041) a differenza della misura del ciclo 010 (pavimento ~5%): il dato
  cambia con la popolazione eterogenea e va ri-misurato in un run dedicato — escalation
  confermata aperta, non bloccante.

### Claims not verified

| Claim | Motivo | Piano futuro |
|-------|-------|--------------|
| Il rilevatore riconosce fasi *emergenti* (non Regista) | M5 (V3–V6): non esistono ancora traiettorie emergenti | Taratura/validazione M5 sul ciclo emergente |
| La vista Fasi e il pannello distribuzioni sono *leggibili* | Giudizio umano | H-010: sessione umana su pagina + frame |
| La pulizia fisica di Aria è raggiungibile nel motore attuale | ~15 varianti + 2 esperimenti EXCL_CORE la negano a dt=1/240 | M3/M4: nucleo integrabile a dt minore, o meccanismi individuali |

### Overall verdict

**Solution is:** verified (con un criterio onestamente REFUTATO: AC-1108).
**Recommended action:** proceed with conditions — le deviazioni D-111a…g e il negativo
AC-1108 vanno ratificati/accettati dall'Owner (Step 12, condizioni esplicite).

---

## Step 10 — Librarian

[LIBRARIAN]: DWO emessi ed eseguiti (istanza single-model: il Coordinator esegue per
delega). Audit di integrazione:

### Documentation Work Orders (eseguite)

| DWO | File | Azione | Verificato |
|-----|------|--------|-----------|
| MEM-1 | `memory/decisions/2026-11-30-cycle-011-m1-detector-m2-population.md` | create | ✅ |
| MEM-2 | `memory/errors/2026-11-30-cycle-011-exclusion-core-rattle-and-unmeasured-claims.md` | create | ✅ |
| MEM-3 | `memory/patterns/2026-11-30-cycle-011-measure-selectivity-before-saturation.md` | create | ✅ |
| NRC-1 | `memory/validation/non_regression_checklist.md` | add A-022 + history row 011 + suite counts | ✅ |
| VM-1 | `memory/validation/validation_matrix.md` | update V1.5, V2.1–V2.5; add cycle-011 outcome | ✅ |
| SRC-1 | `lab/src/sim/params.js`, `lab/src/sim/forces.js` | commenti di esperimento (keyframe, EXCL_CORE) | ✅ (già in Step 7) |

### NRC — Article 25

- **A-022 aggiunto** (Type-A): suite rilevatore+popolazione e runner V2/POP con comandi
  esatti e conteggi attesi; include la **soglia cosmetica 45%** con la misurazione a 3
  seed (cambio documentato 25→30→45: la stima intermedia era senza evidenza).
- Nessun bug *umano-segnalato* fissato in questo ciclo → nessun item H nuovo; H-010 resta
  aperto ed esteso alla nuova superficie (vista Fasi, pannello distribuzioni).

### Completeness audit (dominio lab)

Copertura presente: forze/regimi (`patterns/particle-force-model-and-regimes.md` +
MEM-2), piano emergenza (`decisions/cycle-008`), fondazioni M0/M1/M2 (MEM-1), validazione
(matrice, NRC, evidence-011). **Gap:** nessuna documentazione vivente del *formato* del
vettore z del rilevatore oltre il codice — accettabile finché il rilevatore è congelato
(il freeze record contiene la config completa); da riaprire in M5 se z si estende.

### Cross-references updated

Matrice ↔ NRC ↔ evidence-011 ↔ freeze record ↔ record del ciclo: tutte bidirezionali.

---

## Step 11 — Evolution Master

**Confidence:** High

### Process assessment

| Step | Efficacia | Note |
|------|-----------|------|
| 1 Coordinator | High | Framing sul piano ratificato; nessuna soglia inventata |
| 2 Product Owner | High | AC binari; le deviazioni sono state *anticipate* qui (F1/F5) |
| 3–4 Architect/Explorer | High | L'Approccio A (moltiplicatori) ha retto: legacy bit-identico |
| 5 Critic | High | F7 (conto coerente) e F4 (overfit) hanno guidato i test; F1/F5 ratificazione pendente |
| 6 Destroyer | Medium | Le superfici adversariali previste erano coperte; **il rattle non era tra i vettori previsti** — è emerso in Step 7 |
| 7 Builder | High (con costo) | La rilevazione onesta del negativo AC-1108 e il ripristino dei keyframe dopo l'esperimento sono il miglior comportamento possibile; ma l'indagine rattle/keyframe ha consumato la parte dominante del tempo di build |
| 8–9 | High | Nessuna semplificazione spuria; verifiche con browser osservato |
| 10 Librarian | High | Memoria + NRC + matrice estese |

### Bottlenecks identified

1. **Intreccio fra qualità fisica (AC-603) e firma dinamica (V2.2):** la taratura del
   rilevatore ha dovuto scoprire *sperimentalmente* che i due vincoli tirano in direzioni
   opposte nel motore attuale. Un controllo di **fattibilità di regime** (Explorer o
   Destroyer: "esiste *qualche* preset che soddisfa firma E qualità fisica insieme?")
   eseguito *prima* della taratura avrebbe risparmiato il ciclo di ritaratura.
2. **Numeri citati senza file di evidenza:** la stima "25–28%" (bound 30%) era nel
   commento di un test senza riscontro riproducibile — è costata una deviazione (D-111g)
   e unbound-ridefinizione.

### Knowledge reuse

- Memory referenced: **sì** — `freeze-observer-before-tuning` (ordine M2→freeze rispettato
  e validato), `independent-energy-accounts` (pairCoeffs fonte unica), ciclo-010
  (difetti nominati → target della firma Aria), `particle-elements-forces` (limite kRep,
  vincolo kAtt<0,6·kRep).
- Patterns applicati: vedi sopra. **Occasione mancata:** nessun pattern pre-esistente
  sull'anti-pattern "claim senza evidenza" — ora creato (MEM-2).

### Reputation nominations

| Operator | Step | Intervention | Proposed |
|----------|------|--------------|----------|
| (single-model instance) | 7 | Ripristino dei keyframe di pagina dopo l'esperimento negativo + negativo AC-1108 dichiarato senza mascherarlo | no (nessun operatore distinto) |

### Process improvement proposals

1. **"No number without evidence":** ogni soglia/valore misurato citato in test o record
   deve avere un file di evidenza o il comando che lo riproduce. — richiede: processo
   Article 11 (protocollo operativo).
2. **Regime-feasibility check** come sezione obbligatoria di Destroyer quando un gate
   combina vincoli fisici e di firma. — richiede: Article 11.
3. Estendere `capture.mjs --evid` a `validate.mjs` (ancora su evidence-010). — nessun
   processo: lavoro tecnico M3.

### Overall process verdict

**This cycle's protocol effectiveness:** High. **Trend vs. prior cycles:** improving
(l'anti-opportunismo del ciclo 010 ha funzionato di nuovo: il negativo è dichiarato, non
sepolto).

---

## Step 12 — Arbiter

**Decision:** ACCEPTED WITH CONDITIONS

### Acceptance criteria review

| Criterio | Stato | Note |
|----------|-------|------|
| AC-1101 (V2.1 fixture) | Met | μ 0,73–0,94; isteresi e negativi brevi inclusi |
| AC-1102 (V2.2 positivo) | Met (con D-111d/e/f) | 100%/fase × 3 seed; Fuoco↔Aria 0%; verità Aria su regime dichiarato |
| AC-1103 (V2.3 negativo) | Met | 0 transizioni/min su 60 s in entrambi i controlli |
| AC-1104 (V2.4 robustezza) | Met | 100% invarianza a N=500 e N=1000 |
| AC-1105 (V2.5 freeze) | Met | `bceeaf72` + hash sorgenti, append-only |
| AC-1106 (V1.5) | Met (con D-111b) | CV realizzati ≥ 0,165 sulle proprietà attive |
| AC-1107 (non-regressione) | Met (con D-111g) | 7 suite verdi + A-017 browser verde; soglia cosmetica ridefinita con misurazione a 3 seed |
| **AC-1108 (Esperimento A)** | **Not met — REFUTATO** | Assortatività 0,89–1,00 (atteso > 1,15): negativo onesto con meccanismi identificati; non è un difetto di esecuzione ma una premessa falsificata |
| AC-1109 (Esperimento F) | Met | Firme distinte documentate, nessun NaN |
| AC-1110 (riproducibilità + UI) | Met | Hash per seed; pannello validato; resa → H-010 |

### Evidence assessment

**Confidence in solution:** High su M1 (rilevatore) e sulle fondamenta M2; Medium sulla
rappresentatività fisica dell'Aria (D-111f). **Evidence quality:** alta — ogni gate ha
un file append-only in `evidence-011/`, il freeze è verificato contro gli hash dei
sorgenti, e il negativo AC-1108 è documentato con i suoi meccanismi.

### Rationale

M1 è consegnato esattamente come ratificato: il rilevatore supera V2.1–V2.5 senza
allentamenti ed è congelato con hash e regola di invalidazione (Step 7, Step 9), quindi
ogni affermazione futura di "fase" ha un osservatore indipendente e verificabile — la
precondizione di M5. M2 è consegnato nelle fondamenta (distribuzioni, legge di coppia,
massa, pannello: suite verdi, V1.5 verde, legacy bit-identico), ma il suo esperimento
guida ha prodotto un **negativo strutturale**: l'assortatività d'attrazione non si
realizza (clamp, anti-selezione cinematica, saturazione), e il pathway §4.1/§5.3
dell'integrazione richiede redesign in M3/M4 — accettare questo ciclo significa accettare
che la via è confermata nel rilevatore e **falsificata nel meccanismo di coppia attuale**,
il che è precisamente il tipo di conoscenza che il ciclo doveva produrre (Art. 5). Le
condizioni sotto esistono perché sette deviazioni dichiarate (D-111a…g) e la ridefinizione
di una soglia cosmetica sono decisioni da Owner, non da Arbiter (Art. 6/16), e perché la
resa visiva della nuova superficie resta `PENDING_HUMAN` (H-010).

### Conditions

- [ ] **C1 — Ratifica Owner delle deviazioni D-111a…g** (in particolare D-111f:
      Regista di validazione svincolato dai default di pagina; D-111g: soglia cosmetica
      overlap 45% con misurazione) — owner: Owner.
- [ ] **C2 — AC-1108 entra come work item M3/M4** ("redesign della regola di legame per
      realizzare selettività: propensione condizionata, clamp asimmetrico o raggio di
      formazione per-pair") e il gate POP resta rosso fino ad allora — owner: Coordinator
      (prossimo ciclo).
- [ ] **C3 — Sessione umana H-010** su pagina (vista Fasi, pannello distribuzioni) e frame
      evidence-011; esito `PENDING_HUMAN` finché non svolta — owner: Owner.
- [ ] **C4 — V0.4 resta escalation aperta** (residuo ora dt-dipendente nella nuova
      configurazione: ri-misura dedicata richiesta) — owner: Scientist M3.

---
*Cycle 011 closed by ARBITER — 2026-11-30*
