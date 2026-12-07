---
cycle: 008
status: closed
opened: 2026-11-29
closed: 2026-11-30
decision: accepted-by-owner-waiver
problem: >
  Avviare la convergenza del laboratorio Particle Elements verso il sistema emergente richiesto
  da `integrazione_requisiti_sistema_emergente.md`: fondamenta di verifica (M0), rilevatore
  delle fasi emergenti validato e congelato prima di qualsiasi taratura della dinamica (M1),
  particelle eterogenee con proprietà da distribuzioni e forze di coppia combinate (M2).
track: "F — Full"
---

# Ciclo 008 — Fondamenta, rilevatore emergente, particelle eterogenee (M0+M1+M2)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 008. Il ciclo 007 è archiviato come `SUPERSEDED` per ordine
dell'Owner. Il piano di riferimento è `docs/particle-elements/convergenza-sistema-emergente.md`,
con le decisioni dell'Owner O-1…O-5 ratificate il 2026-11-29 (§7 del documento).

**Confidence:** High sul framing (requisiti scritti dall'Owner e decisioni ratificate); nessuna
soluzione è ancora scelta.

**Track: F — Full.** Cambia il modello concettuale del motore (le fasi passano da comando a
stima), introduce due moduli nuovi (rilevatore, registro energetico) e un nuovo stato per
particella: decisioni architetturali e trasversali a fisica, metriche, UI e test.

### Problem statement

Il laboratorio è un sistema pilotato da quattro preset globali e un timer; l'integrazione dei
requisiti lo dichiara insufficiente (§13). Prima di poter dimostrare che le fasi **emergono**,
servono tre cose, in quest'ordine:
1. **M0 — dati affidabili:** oggi l'hash di determinismo ignora lo stato dei legami (D-601,
   riprodotto), l'impulso alla rottura inietta energia non contabilizzata, `bondK=0` salta età
   e rottura, il sorteggio di formazione è correlato per particella, il runner sostituisce NaN
   con 0. Manca un registro energetico e della quantità di moto (V0).
2. **M1 — un osservatore validato:** un rilevatore puro delle fasi (globale e locale, con
   isteresi) che superi V2 **prima** di tarare la dinamica, poi congelato con hash. Deve
   distinguere fasi da ~5 s (O-3).
3. **M2 — particelle eterogenee:** proprietà individuali da distribuzioni configurabili con
   seed (normale troncata, uniforme, bimodale, correlazioni via copula), forze di coppia che
   combinano le proprietà di entrambe le particelle, massa individuale, pannello delle
   distribuzioni. Verifica V0 e V1.5; Esperimenti A e F (prima parte).

### Why now

L'Owner ha fermato il ciclo 007 perché correggeva parametri dentro un'impostazione superata.
Ogni lavoro su cicli individuali, cluster o ciclo completo (M3–M5) poggia su dati affidabili,
su un rilevatore non circolare e su una popolazione eterogenea: sbagliare qui invaliderebbe
tutta la validazione successiva.

### Scope

**In scope:**
- M0, M1, M2 come descritti nel §6 del documento di convergenza.
- Suite `lab/tests/detector.test.mjs`, `lab/tests/emergence.test.mjs` (almeno V1.3–V1.5 e la
  base di V1.1/V1.2 applicabile senza cicli), runner `lab/tools/validate.mjs` per V0/V2.
- Correzione dei difetti ereditati dal ciclo 007 (D-601, D-609 come rimozione dell'adaptive,
  impulso alla rottura, `bondK=0`, sorteggio per coppia, NaN nel runner, `rForm≤rc`).
- Q3/Q5 per i nuovi input statistici (media, deviazione standard, forma, correlazioni).
- Aggiornamento della documentazione per ciò che cambia.

**Out of scope:** cicli interni individuali (M3), legami selettivi e dinamica dei cluster (M4),
ciclo emergente completo e taratura dei 5 s per fase (M5), pannello individuale e documento §17
(M6), rendering cinematografico ed export. **Nessuna modifica** a `src/`, `site/`,
`transiti.html`, `vendor/`, `tests/`, `tools/` della radice: contengono modifiche non
committate dei cicli precedenti che non vanno toccate.

**Complexity estimate:** High. **Rationale:** tre milestone, un nuovo modulo di osservazione con
validazione propria, nuovo stato per particella e il vincolo di non rompere il prototipo a
timeline, che diventa il "Regista" e serve da controllo positivo del rilevatore (V2.2).

### Decisioni dell'Owner vincolanti

| ID | Decisione | Effetto su questo ciclo |
|---|---|---|
| O-1 | Soglie V2–V6 approvate | V2 è il gate di M1; nessun allentamento |
| O-2 | Nessuna deviazione dalla sequenza F→T→A→W→F | Il rilevatore deve rendere misurabile l'ordine; fixture con salti e regressioni (che V4 rifiuterà in M5) |
| O-3 | 4 fasi ordinate, ~5 s ciascuna | V2.2 con Regista a 5 s per fase; finestra del rilevatore 1 s, ingresso dopo 1 s |
| O-4 | Feedback debole accettato | Nessun effetto su M0–M2; il canale non va implementato ora |
| O-5 | Ambito M0+M1+M2 | Questo ciclo |

### Context check

- **Memory consulted:**
  `memory/decisions/2026-11-29-cycle-007-superseded-emergent-requirements.md`,
  `memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md`,
  `memory/knowledge/particle-elements-forces.md` (vincolo `kAtt<0,6·kRep`, instabilità oltre
  `kRep≈40`), `memory/patterns/particle-force-model-and-regimes.md`,
  `memory/errors/2026-11-29-cycle-006-missing-state-fields.md` (NaN silenziosi),
  `memory/errors/2026-11-29-cycle-007-adversarial-probes.md` (hash, adaptive),
  `cycles/archive/cycle-007.md` (CRITIC F-501…F-505, DESTROYER D-601…D-610).
- **Validation matrix:** P1–P8 coprono il prototipo a timeline; P3 non prova più il requisito.
  I target V0–V7 sono pianificati nel documento di convergenza §5 ma non ancora nella matrice
  come righe con stato: il PRODUCT OWNER deve farli entrare come criteri e la matrice va
  aggiornata **prima dello Step 7**.
- **Baseline eseguita in questa sessione:** `sim 26/0`, `params 13/0`, `static 4/0`.
- **NRC H-item check:**
  - *Module trigger:* il ciclo modificherà `lab/` → scattano **NRC-A-016/A-017/A-018** e
    **NRC-H-009**. A-018 (report R1–R7 a timeline) perde valore come prova del requisito: va
    mantenuto per il Regista o sostituito esplicitamente allo Step 10, non lasciato fallire.
  - *Age trigger:* **H-001…H-006** (PoC `transiti`) restano oltre soglia; l'escalation dei
    cicli 006/007 è ancora aperta. Non riguarda `lab/` e non blocca questo ciclo, ma impedisce
    di dichiarare ACCEPTED/VERIFIED quei target.
- **Cognitive diversity:** tutti i ruoli usano lo stesso modello. Al termine degli Step 3–6
  segnalare ogni step che riformula il precedente e ripeterlo prima dello Step 7. Lezione del
  ciclo 007: gli step non devono produrre condizioni sproporzionate rispetto al rischio reale
  di un laboratorio offline.

**ESCALATION TO OWNER** (riportata, non nuova)
Reason: NRC-H-001…H-006 del PoC `transiti` oltre la soglia di età.
Question: programmare una sessione di validazione umana o autorizzare la conversione H→A?
Blocking: no per questo ciclo; sì per dichiarare VERIFIED/ACCEPTED quei target.

**Next step:** Step 2 — PRODUCT OWNER. Tradurre M0+M1+M2 in criteri di accettazione binari,
separando contenuto (fisica, rilevatore) e resa (pannelli), usando **solo** le soglie
approvate (O-1) e quelle derivate da O-2/O-3 nel §7.1, senza introdurne di nuove non
confermate dall'Owner.

## Step 2 — Product Owner

[PRODUCT OWNER]: Il valore di questo ciclo non è una scena più bella. È poter **credere** a ciò
che il laboratorio dirà nei cicli successivi: dati integri (M0), un osservatore delle fasi che
non si inventa le fasi (M1) e una popolazione realmente eterogenea (M2). Uso **solo** le soglie
approvate dall'Owner (O-1) e quelle derivate da O-2/O-3 (§7.1 del documento di convergenza).
Dove manca una soglia approvata, il criterio chiede un **report** e non inventa un numero.

**Confidence:** Medium-High. I criteri derivano da requisiti scritti e decisioni ratificate;
resta incerto se il prototipo a timeline, accorciato a 5 s per fase, sia una verità nota
abbastanza netta per V2.2 (vedi assunzione A3).
**Assumptions:**
- A1. Utente primario: l'Owner, che sperimenta e giudica; utente secondario: gli agenti dei
  cicli M3–M6, che useranno rilevatore e runner come strumenti di prova.
- A2. Seed 1–20 per taratura, 101–130 riservati e mai usati per regolare nulla (§5.1 del
  documento). Ogni run riservato viene archiviato, anche se fallisce.
- A3. Per V2.2 il "Regista" (il vecchio motore a timeline) viene impostato a 5 s per fase
  (O-3). Il suo preset può essere ritoccato **solo** con criteri fisici propri (KE, legami,
  coerenza, persistenza, scritti prima di eseguire il rilevatore) e **prima** del run di V2.2.
  Regolare il Regista guardando l'accuratezza del rilevatore sarebbe circolare.
- A4. "Modo emergente" in questo ciclo significa soltanto: regole globali costanti, nessuna
  lettura di fase o di orologio. Un ciclo completo F→T→A→W→F **non** è atteso prima di M5.
- A5. Tolleranze puramente numeriche (errore di macchina, intervalli statistici di 3 errori
  standard) non sono soglie di progetto: misurano la correttezza dell'implementazione.

### Value statement

**Who:** l'Owner, che deve poter decidere sul modello osservando indicatori di cui si fida; gli
agenti dei cicli M3–M5, che senza questi strumenti non possono dimostrare l'emergenza.
**Problem:** oggi l'hash non vede lo stato dei legami, un impulso alla rottura crea energia dal
nulla, i report possono trasformare un NaN in uno zero, la fase mostrata è un comando del
timer e tutte le particelle sono uguali salvo un fattore `susc`.
**Impact of solving it:** ogni affermazione futura ("questa è Aria", "la transizione è
avvenuta per stress") sarà verificabile da un osservatore indipendente e da un bilancio
energetico; l'Owner potrà regolare distribuzioni e correlazioni e vedere l'effetto.
**Impact of NOT solving it:** M3–M5 produrrebbero fasi "rilevate" da un rilevatore tarato
insieme alla dinamica, quindi non dimostrate: lo stesso errore che ha portato a fermare il
ciclo 007, ripetuto su scala più grande.

### UX Coherence Check

**Applies:** Yes — nuovi input statistici, nuova vista delle fasi, nuova modalità.
**Trigger:** Q1, Q2, Q3, Q4, Q5.
**Findings:**
- **Q1/P2:** per ogni proprietà distribuita servono media, deviazione standard, minimo,
  massimo, forma; più una matrice di correlazione. Non sono derivabili da input esistenti:
  l'integrazione §3.1 e §8.4 li richiede esplicitamente. I vecchi slider globali `kRep`/`kAtt`
  **non** devono restare come secondo controllo parallelo nel modo emergente.
- **Q2/P1:** devono essere coerenti: `min ≤ media ≤ max`, `sd ≥ 0`, correlazioni in [−1, 1] e
  matrice semidefinita positiva, massa e repulsione minima > 0, raggio individuale ≤ raggio
  della griglia, vincolo anti-collasso per coppia.
- **Q3/P3:** oggi gli slider mutano la configurazione senza validazione (ciclo 007, CRITIC).
  Con i nuovi input l'utente può creare combinazioni impossibili.
- **Q4/P1:** il seed della popolazione è derivabile dal seed esistente (canali separati
  dell'RNG). Un secondo seed è ammesso solo se serve a rigenerare la popolazione tenendo fisse
  le posizioni iniziali, e va documentato.
- **Q5/P3:** (a) una normale troncata con media vicina al minimo cambia di fatto media e
  deviazione: l'utente crederebbe di avere valori che non ha. (b) Il badge di fase oggi mostra
  il **comando** del timer: nel modo emergente un badge con lo stesso aspetto, ma con la stima
  del rilevatore, si confonderebbe. (c) Un preset v1 caricato senza le nuove sezioni verrebbe
  riempito silenziosamente.
**Resolution:** criteri AC-825…AC-828.

### Acceptance criteria — contenuto: M0, fondamenta di verifica (V0)

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-801** | Hash completo: un test muta, uno alla volta, **ogni** campo fisico di particelle e legami (incluse le nuove proprietà individuali, `rest`, età, nascita, soglie, contatori RNG) e l'hash cambia ogni volta; nessun campo viene saltato (elenco dei campi generato dallo stato, non scritto a mano). | Must |
| **AC-802** | Rimozione di un legame: con tre legami a valori distinti, eliminare il primo, il centrale e l'ultimo conserva **tutti** i campi delle coppie rimaste. | Must |
| **AC-803** | Fail-fast: un valore non finito in **qualunque** campo o indicatore porta il motore in stato di errore visibile e fa uscire il runner con codice ≠ 0; nessuna sostituzione con 0 o `null`. Test con iniezione. | Must |
| **AC-804** | Registro energetico (V0): per ogni finestra, `ΔE` totale = lavoro delle sorgenti dichiarate − dissipazione, con residuo < **2%**, su seed 1–5 e 101–105, sia con Regista sia nel modo emergente. L'impulso fisso alla rottura è eliminato; un eventuale rilascio è limitato all'energia elastica del legame e registrato. | Must |
| **AC-805** | Quantità di moto: senza pareti, rumore, campo e smorzamento, la quantità di moto totale è conservata a meno dell'errore numerico dichiarato nel test, anche durante formazione e rottura di legami. | Must |
| **AC-806** | Ablazione della molla: con rigidità 0 i legami continuano a invecchiare, accumulare strain e rompersi; cambia solo la forza. | Must |
| **AC-807** | Formazione dei legami: il sorteggio è indicizzato da coppia non ordinata e da un contatore di stato; permutare l'ordine di visita dei vicini produce lo stesso insieme di legami. | Must |
| **AC-808** | Validazione degli input esistenti: rifiuto visibile di `rForm > rc`, di `schedule.order` con duplicati e di `#selftest&t=` oltre un limite dichiarato; la vecchia modalità adaptive è rimossa o rifiutata con messaggio. | Must |

### Acceptance criteria — contenuto: M1, rilevatore delle fasi (V1.3, V2)

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-809** | Osservatore puro (V1.3): stesso seed con rilevatore acceso e spento → hash finali identici. | Must |
| **AC-810** | Indicatori del §5.2 calcolati ogni 0,25 s su finestra di **1 s** (§7.1), normalizzati con scale fisiche dai parametri; un test verifica che **nessuna** normalizzazione usi minimi/massimi osservati nel run. Ogni fase si decide con almeno tre indicatori. | Must |
| **AC-811** | V2.1: i quattro stati sintetici (gas caldo, aggregati immobili, aggregati in traslazione coerente con repulsive in mezzo, reticolo vibrante con stress crescente) sono classificati correttamente con `μ ≥ 0,7`. | Must |
| **AC-812** | V2.2: con il Regista a 5 s per fase (assunzione A3), sui seed **101–130**, finestre lontane dalle transizioni: accuratezza ≥ **85%** per ogni fase e confusione Fuoco↔Aria < **5%**. | Must |
| **AC-813** | V2.3: su gas a temperatura costante e su rete congelata, a lungo: una sola fase stabile, nessuna sequenza ciclica, meno di **1** cambio di fase al minuto. | Must |
| **AC-814** | V2.4: con rumore di misura ±10% sugli indicatori e con N=500 e N=1000, etichette invariate su più del **90%** delle finestre. | Must |
| **AC-815** | V2.5: l'hash della configurazione del rilevatore è registrato nella matrice di validazione; un test fallisce se la configurazione cambia senza aggiornare hash e registro. | Must |
| **AC-816** | Isteresi e grammatica: ingresso con `μ ≥ 0,55` per **1 s**, uscita sotto 0,40, stato "transizione" se le prime due appartenenze distano meno di 0,15. Un estrattore della sequenza dominante, provato su fixture, segnala come **errore** ogni salto (`T→W`) o regressione (`A→T`) (O-2). Classificazione **locale** per celle di circa `4·r0` e per cluster, con percentuali per regime; gli stati misti locali sono ammessi solo fra fasi consecutive. | Must |

### Acceptance criteria — contenuto: M2, particelle eterogenee (V0, V1.1/V1.2/V1.4/V1.5)

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-817** | Ogni particella ha massa, attrazione, repulsione, raggio, propensione al legame e soglia di rottura propri (i cicli sono M3). Ogni proprietà ha media, deviazione standard, minimo, massimo, forma (normale troncata, uniforme, bimodale) e seed derivato. Le grandezze non negative non sono mai negative; i momenti **effettivi** della popolazione sono calcolati e coincidono con quelli generati entro 3 errori standard. | Must |
| **AC-818** | Correlazioni: con correlazioni configurate, le correlazioni di rango misurate coincidono entro 3 errori standard; una matrice non valida viene rifiutata visibilmente. | Must |
| **AC-819** | Forze di coppia: combinano le proprietà di **entrambe** le particelle; `F_ij = −F_ji` verificato da test; vincolo anti-collasso per coppia applicato e conteggiato; nessun collasso globale (raggio di girazione ≥ 60% del riferimento uniforme, soglia già approvata nel ciclo 006). | Must |
| **AC-820** | Massa individuale: l'integratore usa `a = F/m`; test a due corpi con masse diverse. Nessun aumento arbitrario della massa alla formazione dei legami. | Must |
| **AC-821** | V1.5: nella configurazione eterogenea di default, ogni proprietà distribuita ha CV ≥ **0,1** sulla popolazione; con deviazione standard 0 tutte le particelle hanno valori **identici** (condizione omogenea per l'Esperimento A). | Must |
| **AC-822** | Modo emergente: parametri globali effettivi costanti a ogni step (V1.1); stato ripreso con orologio azzerato → traiettorie identiche (V1.2); la scansione statica non trova letture di fase, schedule o tempo assoluto nel percorso emergente (V1.4). | Must |
| **AC-823** | Esperimenti A (omogenea, gaussiana, bimodale) e F parziale (indipendenti, correlate, deviazioni diverse) eseguiti su seed 1–20; report con indicatori e appartenenze del rilevatore congelato, clip brevi. **Nessuna soglia di "ricchezza"**: non ne è stata approvata una. Il giudizio è dell'Owner. | Should |
| **AC-824** | Non regressione: il Regista funziona come prima (salvo le correzioni di M0); suite esistenti verdi (il numero di test può solo crescere); NRC A-016/A-017 eseguiti; A-018 mantenuto per il Regista o sostituito con motivazione. | Must |

### Acceptance criteria — interfaccia e verifica

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-825** | Pannello delle distribuzioni: per ogni proprietà media, deviazione standard, minimo, massimo, forma, istogramma della popolazione e **momenti effettivi** accanto a quelli configurati; pulsante per rigenerare la popolazione. Le modifiche passano da `Params.validate` con applicazione atomica; un errore lascia invariata la configurazione e mostra un messaggio persistente. | Must |
| **AC-826** | Modalità sempre visibile ("Emergente" o "Regista"). In modo emergente l'unica fase mostrata è la **stima** con le quattro appartenenze e gli indicatori decisivi; in Regista si mostrano separatamente fase comandata e fase stimata. Vista "Fasi" con mappa locale e percentuali, disattivabile per la resa cinematografica. | Must |
| **AC-827** | Preset: un preset v1 si carica con avviso visibile che elenca le sezioni aggiunte dai default; un nuovo preset fa il giro salva/carica senza differenze. | Must |
| **AC-828** | File `file://` autonomo, CSP a zero rete, 0 errori in console, self-test in Edge headless con le nuove viste; matrice di validazione aggiornata con le righe V0, V1, V2 **prima** dello Step 7. | Must |

### Content vs. rendering

AC-801…AC-822 riguardano la **correttezza del contenuto** e si verificano senza guardare lo
schermo. AC-825…AC-828 riguardano la **resa e l'uso**. AC-823 è l'unico punto in cui il
contenuto viene giudicato a vista, e il giudizio resta all'Owner. Nessuna parte di questo
ciclo può dichiarare che le fasi emergono: lo dimostrerà V3–V6 in M5.

### Out of scope

Cicli interni individuali, legami selettivi e inerzia dei cluster, ciclo F→T→A→W→F senza
timeline, taratura del ritmo da 5 s nel modo emergente, feedback debole, V3–V7, documento §17,
pannello della singola particella, export. Nessuna modifica fuori da `lab/`, `docs/particle-elements/`
e `.swhouse/`.

**Next step:** Step 3 — ARCHITECT. Proporre la struttura di M0+M1+M2: separazione tra Regista
e modo emergente nello stesso motore, posizione del rilevatore e del registro energetico,
rappresentazione delle proprietà e delle correlazioni, contatore RNG di stato per V1.2.
Eseguire la UX Coherence Check.

## Step 3 — Architect

[ARCHITECT]: Il nodo strutturale è uno solo: **il motore non deve sapere che esistono le fasi**.
Oggi `Engine.substep` chiama `this.phase.at(t)` e legge la fase in ogni step; il rilevatore,
se nascesse dentro questo motore, osserverebbe uno stato a cui il motore stesso ha detto quale
fase essere. Propongo quindi di separare **chi muove le particelle**, **chi eventualmente regola
i parametri globali** (la regia) e **chi osserva** (il rilevatore), con dipendenze a senso unico.

**Confidence:** Medium. Le interfacce derivano dal codice letto (`engine.js`, `bonds.js`,
`phase.js`, `params.js`, `metrics.js`, `build.mjs`, `loadcore.mjs`). Non ho misurato la
fattibilità del residuo energetico < 2% né il costo del rilevatore locale.
**Assumptions:**
- S1. "Un solo sistema" (specifica §2.1) riguarda le particelle, non il numero di file.
- S2. Le correzioni M0 possono cambiare i numeri del Regista; AC-824 chiede che funzioni, non
  che resti identico bit per bit.
- S3. Il determinismo resta garantito sullo stesso motore JavaScript (Node e Edge sono entrambi
  V8). La specifica §13 ammette differenze di piattaforma documentate: le funzioni
  trascendenti usate per generare la popolazione (log, exp) vanno isolate e dichiarate.
- S4. Il denominatore del residuo energetico di AC-804 non è definito dallo Step 2. Propongo:
  `|residuo della finestra| / (energia meccanica media della finestra + Σ|flussi| della
  finestra)`. Non aggiunge una soglia, ma ne fissa il significato: il CRITIC deve verificarlo.

### UX Coherence Check

**Applies:** Yes. Audit di `lab/src/ui/panels.js` (gli slider scrivono direttamente in
`config[def.id]` alla riga 30 e in `config.phases[...]` alla riga 40, senza validazione),
`lab/src/app.js` e `lab/src/sim/params.js`.

| Domanda | Vincolo strutturale |
|---|---|
| Q1/P2 | Gli input delle distribuzioni sono indipendenti e richiesti (integrazione §3.1, §8.4). Nel modo emergente i controlli per fase **non** vengono mostrati: un solo pannello di parametri globali costanti più il pannello delle distribuzioni. I controlli per fase appartengono solo al Regista. |
| Q2/P1 | Un'unica funzione `Params.validate` controlla anche i vincoli incrociati delle distribuzioni (`min ≤ media ≤ max`, `sd ≥ 0`, matrice di correlazione valida, `max(ρ) ≤ rc`, `rForm ≤ rc`, anti-collasso). Nessun controllo duplicato nella UI. |
| Q3/P3 | Ogni modifica crea una **configurazione candidata**, che passa da `validate` e viene applicata in blocco. Se è rifiutata, slider e configurazione tornano al valore precedente e resta un messaggio persistente. I parametri strutturali (N, campo, `rc`, popolazione) richiedono una rigenerazione esplicita. |
| Q4/P1 | Il seed della popolazione deriva dal seed principale tramite canali RNG dedicati. Non serve un secondo campo. |
| Q5/P3 | (a) Il pannello mostra i momenti **effettivi** generati accanto a quelli configurati. (b) Il badge di modalità è separato dal badge di fase; in Regista si vedono due righe distinte, "comandata" e "stimata". (c) Il caricamento di un preset v1 produce un elenco persistente delle sezioni aggiunte. |

### Problem decomposition

| Componente | Responsabilità | Non fa |
|---|---|---|
| `mathdet.js` (nuovo) | Funzioni numeriche deterministiche: normale inversa, troncamento, Cholesky | Non usa `Math.random` |
| `population.js` (nuovo) | Genera le proprietà individuali in array SoA (`m`, `att`, `rep`, `rad`, `bondProp`, `breakThr`) dalle distribuzioni e dalla copula gaussiana; calcola i momenti effettivi | Non conosce il tempo |
| `params.js` (esteso) | Schema v2: sezione `population`, `correlations`, `mode`; migrazione v1→v2 con elenco dei default applicati; vincoli incrociati | — |
| `forces.js` (esteso) | Legge di coppia con coefficienti combinati: `Q_ij = (q_i+q_j)/2`, `K_ij = √(a_i a_j)`, `ρ_ij = min(ρ_i, ρ_j)`, limite `K_ij ≤ 0,6·Q_ij` contato; anche il **potenziale** di coppia, necessario al registro | — |
| `bonds.js` (corretto) | Swap-remove che copia **ogni** campo tramite un elenco unico dei campi; cooldown come **tempo residuo** decrementato a ogni step, non come istante assoluto | — |
| `ledger.js` (nuovo) | Bilancio per finestra: energia cinetica, potenziale di coppia, molle, pareti; flussi in entrata (rumore, nascita dei legami, cambi di parametri globali) e in uscita (smorzamento, smorzatore delle molle, limitatori, urti con i bordi, rottura); quantità di moto | Non modifica lo stato |
| `engine.js` (riscritto nel substep) | Integra `a = F/m` con parametri globali **costanti** ricevuti dall'esterno. Il rumore usa un contatore `tick` salvato nello stato, non `step`. Nessuna lettura di `t`, `step` o fase nella fisica. Espone `observe()`: copia immutabile di stato e accumulatori diagnostici | Non contiene `Phase`, non ha impulso fisso alla rottura |
| `regista.js` (ex `phase.js`, ridotto) | Timeline e smoothstep dei vecchi preset; a ogni step chiama `engine.setGlobals(params)` dall'esterno. L'adaptive viene rimosso | Non legge lo stato delle particelle |
| `detector.js` (nuovo) | Osservatore puro: buffer di 4 osservazioni (finestra 1 s ogni 0,25 s), indicatori del §5.2, appartenenze, isteresi, classificazione locale per celle `4·r0` e per cluster | Non scrive nell'engine |
| `grammar.js` (nuovo) | Estrae la sequenza dominante e segnala salti e regressioni | — |
| `detector-config.json` (nuovo, congelato) | Pesi, funzioni di saturazione, soglie dell'isteresi; il suo hash viene registrato | — |
| `metrics.js` | Indicatori della UI; fail-fast su valori non finiti | — |
| UI | Pannello delle distribuzioni, badge di modalità, vista "Fasi", applicazione transazionale | — |
| `tools/validate.mjs` | Runner V0/V2 su seed dichiarati, report JSON e Markdown in `.swhouse/cycles/evidence-008/`; esce con codice ≠ 0 se trova un valore non finito | — |

**Direzione delle dipendenze:**

```text
rng, mathdet → params → population → forces, grid, bonds → ledger → engine
regista ──setGlobals()──▶ engine            (regista non legge lo stato)
engine ──observe()──▶ detector → grammar     (il detector non scrive)
engine.observe() → metrics, snapshot → renderer / UI
```

### Vincoli che emergono dall'analisi del codice

1. **Normalizzazione senza fuga d'informazione.** Il rilevatore non deve ricevere i
   parametri **correnti** della regia. Nel Regista, `noise`, `damping` e `bondForm` cambiano
   con la fase: normalizzare la temperatura con il rumore corrente equivarrebbe a dire al
   rilevatore la fase vera, e V2.2 diventerebbe circolare. Le scale (`T_ref`, `r0`, `maxBonds`,
   N/area, `σ` media) si calcolano **una volta** all'avvio dalla configurazione costante e dalla
   popolazione, e sono le stesse nei due modi.
2. **Orologi nascosti nello stato.** Oltre al rumore indicizzato da `step`, ci sono altri
   tre punti che leggono il tempo assoluto: il cooldown (`cdUntil` confrontato con `this.t`,
   `bonds.js:40`), il campo di flusso (`ph2 = this.t·0,5`, `engine.js:174`) e il sorteggio di
   formazione (`engine.js:236`). V1.2 (ripresa con orologio azzerato) fallirebbe per ciascuno.
   Il cooldown diventa tempo residuo; il campo, se acceso, ha una fase propria salvata nello
   stato; i sorteggi usano `tick`.
3. **Fonti di energia da contabilizzare** (AC-804), già presenti oggi: nascita di un legame con
   `rest = r0` a distanza `d` (immette `½k(d−r0)²`), cambio di `bondK` o `kRep` mentre la regia
   interpola, rumore, limitatore `VMAX`, rimbalzo sui bordi con coefficiente 0,5, smorzatore
   delle molle `0,3·rvn`. L'impulso fisso alla rottura (`engine.js:161–170`) viene eliminato.
   Il potenziale di coppia è a tratti quadratico e si integra in forma chiusa.
4. **Hash generato dallo stato** (AC-801). Ogni modulo dichiara un registro dei campi di
   stato. Un test confronta per riflessione tutti gli array tipizzati di engine, bonds e
   popolazione con il registro e fallisce se un array non è registrato.
5. **Rilevatore su sequenze sintetiche** (AC-811). La persistenza e la coerenza richiedono il
   tempo, quindi il rilevatore accetta una **sequenza di osservazioni**, non un singolo stato.
   Le fixture V2.1 sono sequenze costruite analiticamente, senza passare dal motore, così da
   non dipendere dalla dinamica che si vuole validare.

### Approach A — Motore unico senza fasi, regia come cliente esterno

Un solo `Engine` con parametri globali costanti finché qualcuno non chiama `setGlobals()`.
Il coefficiente effettivo della particella `i` è `scala_globale × proprietà_i`. Nel modo
emergente nessuno chiama `setGlobals()` dopo l'avvio, e V1.1 lo verifica con l'hash dei
globali. Nel modo Regista, `regista.js` (in app e runner, **fuori** dall'engine) interpola i
vecchi keyframe come scale globali, con popolazione omogenea (deviazioni standard 0)
per riprodurre il comportamento attuale. Il registro contabilizza ogni `setGlobals()` come
lavoro esterno.

**Trade-offs:**
- (+) Un solo percorso fisico: le correzioni M0, la massa individuale e il registro valgono in
  entrambi i modi. V2.2 valida il rilevatore su stati prodotti dallo **stesso** codice che M5
  userà in modo emergente.
- (+) V1.4 diventa semplice: in `lab/src/sim/engine.js` non deve comparire alcun riferimento a
  fase o schedule.
- (−) Il Regista cambia rispetto al ciclo 006 (massa, correzioni), quindi le misure R1–R7 vanno
  rieseguite e NRC-A-018 aggiornato.
- (−) Le scale globali per fase si moltiplicano con le proprietà individuali: con popolazione
  eterogenea la regia produce combinazioni non ancora studiate. Va dichiarato, non usato in M2.

### Approach B — Due motori: Regista congelato e motore emergente nuovo

`engine.js` resta il motore del ciclo 006 (con le sole correzioni M0) e diventa il Regista.
Un nuovo `emergent-engine.js` implementa particelle eterogenee e massa. Condividono griglia,
legami, RNG, registro, rilevatore e osservazione tramite un'interfaccia `observe()` comune.

**Trade-offs:**
- (+) Rischio minimo di regressione del Regista; V1.4 è banale (il file nuovo non contiene
  fasi).
- (−) Due loop delle forze da mantenere: ogni correzione M0 e ogni campo del registro va fatto
  due volte. È lo stesso tipo di duplicazione che ha generato il difetto dei campi mancanti
  nel ciclo 006 (`memory/errors/2026-11-29-cycle-006-missing-state-fields.md`).
- (−) V2.2 valida il rilevatore su stati di un motore **diverso** da quello che userà M5: la
  validazione del rilevatore vale per gli indicatori, ma differenze di scala (massa, rumore)
  potrebbero renderla non trasferibile.

### Recommendation

**Approach A.** Riduce il numero di parti mobili, toglie la fase dal motore invece di
affiancarle un secondo motore, e soprattutto fa validare il rilevatore su stati generati dallo
stesso codice che dovrà poi osservare. Il costo è la ripetizione delle misure R1–R7 del Regista,
che sono comunque da rifare dopo le correzioni M0.

**Ordine di costruzione interno al ciclo** (coerente con il §6 del documento di convergenza):
1. M0: registri dei campi, hash, swap-remove, cooldown residuo, `tick`, eliminazione
   dell'impulso, `bondK=0`, sorteggio per coppia, fail-fast, `rForm ≤ rc`, rimozione
   dell'adaptive, registro energetico e quantità di moto.
2. M1: `regista.js` esterno; `observe()`; rilevatore e grammatica sulle fixture sintetiche;
   V2.2 con il Regista a 5 s; V2.3, V2.4; congelamento.
3. M2: `population.js` e `mathdet.js`, forze di coppia combinate, massa, modo emergente,
   V1.1/V1.2/V1.4/V1.5, pannello delle distribuzioni, Esperimenti A e F parziale.

Il rilevatore va **congelato prima** di qualsiasi esperimento M2, così gli Esperimenti A e F
vengono letti da un osservatore che non è stato adattato a loro.

**Next step:** Step 4 — EXPLORER. Proporre alternative con un primo principio diverso,
in particolare sul modo di validare il rilevatore senza un Regista come verità nota, sulla
rappresentazione dell'eterogeneità e sul bilancio energetico.

## Step 4 — Explorer

[EXPLORER]: Le alternative sono **ipotesi** e non soluzioni validate. Cambio il primo principio
su tre punti dell'ARCHITECT. (1) Il rilevatore si valida contro una **verità**: provo invece a
validare prima lo **spazio degli indicatori**. (2) Il registro energetico è un **osservatore a
posteriori**: provo a renderlo **contabilità per costruzione**. (3) L'eterogeneità è un elenco di
marginali con una matrice di correlazione: provo a generarla da **cause latenti**. Dati letti
in questa sessione: `engine.js` aggiorna la velocità con Euler semi-implicito (righe 197–204),
con rumore, limitatore `VMAX`, rimbalzo 0,5 e impulso alla rottura in punti diversi del
substep; `phase.js` contiene ancora `adaptiveUpdate` con soglie scritte a mano.

**Confidence:** N/A (fase divergente: fattibilità ed esiti non valutati).
**Assumptions:** invariati i vincoli dello Step 1 (solo `lab/`, `docs/particle-elements/`,
`.swhouse/`), le soglie O-1/§7.1 e la separazione tra seed di taratura e seed riservati.
Nessuna alternativa introduce soglie nuove: dove serve un numero, la decisione resta all'Owner.

### Alternative 1 — Lo spazio degli indicatori deve separare le fasi prima del rilevatore

**Technique:** Analogie (studi di accuratezza diagnostica; *surrogate data testing* nella
dinamica non lineare) + Challenge ("perché validare il classificatore e non i suoi ingressi?").
**Idea:** Prima di scrivere pesi e saturazioni, si raccolgono i vettori `z(t)` del Regista sui
seed 1–20 e si eseguono due prove **senza etichette**:
- *Separabilità:* un raggruppamento non supervisionato a 4 gruppi (k-medie su `z` normalizzato
  con le scale fisiche). Se i gruppi naturali non coincidono con le fasi comandate, in
  particolare se Fuoco e Aria cadono nello stesso gruppo, nessuna scelta di pesi renderà onesto
  il rilevatore: mancano indicatori, non taratura. Il rilevatore a firme riuscirebbe comunque a
  separarli solo forzando i pesi, cioè adattandosi al Regista.
- *Surrogati:* le sequenze di osservazioni del Regista vengono **rimescolate nel tempo**
  (blocchi da 1 s permutati) e ricostruite con lo stesso spettro ma fasi casuali. Le etichette per
  finestra devono restare simili, mentre la grammatica non deve trovare il ciclo F→T→A→W→F oltre
  il caso. È un controllo negativo di V2.3 che usa stati realistici e non solo gas e reticolo.
**Why it is worth considering:** trasforma il rischio A3 ("il Regista a 5 s è una verità netta?")
in una misura prima di V2.2, e separa due cause di fallimento che altrimenti si confondono:
indicatori insufficienti e pesi sbagliati.

### Alternative 2 — Partita doppia: ogni scrittura sulla velocità è una registrazione

**Technique:** Analogia (contabilità in partita doppia; integratori a *splitting* di Langevin come
BAOAB) + Provocazione (PO: "il registro non può avere residuo").
**Idea:** Invece di un `ledger.js` che misura `ΔE` alla fine della finestra e cerca di spiegarlo,
il substep viene riscritto come sequenza di **operatori** con un solo punto di scrittura:
forze conservative (B), deriva (A), termostato/rumore e smorzamento (O), vincoli (bordi, `VMAX`),
eventi (nascita e rottura dei legami). Ogni operatore registra la variazione di energia **che
produce** in un conto con nome. Il residuo che resta è, per costruzione, solo l'errore
d'integrazione delle forze conservative, misurabile a parte con `dt/2` e `dt/4`. Lo splitting
simplettico riduce anche l'errore che oggi Euler introduce nella molla e nel potenziale, e
potrebbe spostare il limite di stabilità `kRep≈40` noto dal ciclo 006.
**Why it is worth considering:** con l'approccio A un residuo > 2% non dice **quale** sorgente
manca; con la partita doppia lo dice il nome del conto. Riduce anche il rischio, non misurato
dall'ARCHITECT, che il gate AC-804 fallisca per l'integratore e non per energia nascosta.

### Alternative 3 — Genotipo latente e specie, non marginali con matrice

**Technique:** Biomimicry (genotipo → fenotipo; pleiotropia: un gene influenza più tratti) +
Random Entry (analisi fattoriale in psicometria).
**Idea:** Ogni particella riceve 2–3 **fattori latenti** gaussiani indipendenti dal seed, più
un'eventuale **specie** estratta da una miscela (le specie A, B, C dell'Esperimento C, M4). Ogni
proprietà è una funzione monotona del proprio rumore e dei fattori, con **carichi** dichiarati
(per esempio "affinità" pesa positivamente su `a_i` e `β_i`, "fragilità" negativamente su `σ_i`
e positivamente su `q_i`). La correlazione risultante è sempre valida per costruzione: non serve
il controllo di semidefinitezza e la UI non può produrre una matrice impossibile (Q2/Q3). La
distribuzione bimodale non è una "forma" a parte ma una miscela di due specie. Il pannello
mostra comunque la matrice di correlazione **effettiva** (AC-818).
**Why it is worth considering:** l'Owner regola 2–3 manopole con significato fisico invece di 15
coefficienti di correlazione. Lo stesso meccanismo servirà in M4 per i gruppi selettivi, senza un
secondo modello della popolazione.

### Alternative 4 — Una verità che non passa dalla regia

**Technique:** Provocazione (PO: "il Regista non esiste") + Challenge sull'assunzione A3.
**Idea:** Due verità alternative al Regista con transizioni:
- *Stati stazionari per fase:* quattro run separati, ciascuno con parametri **costanti** di una
  fase per tempi lunghi. Le finestre dopo il transitorio iniziale hanno un'etichetta certa e
  sono prive di miscele. Servono per V2.2 "lontano dalle transizioni" senza dipendere dallo
  smoothstep né dalla durata di 5 s.
- *Etichettatura cieca dell'Owner:* 40 clip da 1 s del Regista, in ordine casuale e senza la
  fase comandata. L'accordo fra Owner e Regista misura se la regia produce davvero ciò che
  dichiara. Se l'Owner chiama "Fuoco" una finestra comandata "Aria", il problema è del Regista e
  non del rilevatore.
**Why it is worth considering:** V2.2 oggi presume che il Regista sia una verità corretta. Se non
lo è, il rilevatore verrebbe adattato a un errore della regia. La seconda parte costa tempo
all'Owner: è un'opzione, non una proposta di gate.

### Challenge to Architect's recommendation

L'ARCHITECT scarta l'approccio B perché il rilevatore verrebbe validato su stati di un motore
diverso da quello di M5. Lo stesso argomento vale **dentro** l'approccio A: il Regista gira con
popolazione **omogenea** (deviazioni standard 0), quindi il rilevatore congelato in M1 è
validato solo su popolazioni omogenee e poi osserva in M2 popolazioni eterogenee. Il trasferimento
manca sull'asse dell'eterogeneità, cioè proprio quello che M2 introduce.

Se si toglie l'assunzione "M1 interamente prima di M2", emerge un ordine diverso:
`population.js` e massa individuale (M2 senza esperimenti) **prima** del congelamento, e V2.2
eseguito con il Regista sia sulla popolazione omogenea sia su quella eterogenea di default.
Non è taratura della dinamica: la popolazione viene generata da distribuzioni dichiarate prima
di eseguire il rilevatore, e gli Esperimenti A/F restano **dopo** il congelamento. Il principio
§5.1.1 resta intatto, mentre la validazione copre anche lo stato che verrà osservato.

Due punti minori per il CRITIC:
- Il denominatore S4 del residuo energetico include `Σ|flussi|`. Con rumore forte (Fuoco) i
  flussi dominano e il residuo relativo diventa piccolo anche con un errore assoluto grande.
  L'Alternativa 2 evita la questione, perché ogni conto è verificabile da solo.
- `regista.js` che chiama `setGlobals()` ogni step produce un conto "lavoro della regia" sempre
  attivo nel Regista. Se è grande, V0 sul Regista misura soprattutto la regia, non la fisica.

**Check di diversità cognitiva:** questo step non riformula lo Step 3. Introduce tre principi
diversi (validare gli ingressi, contabilità per costruzione, cause latenti), un ordine di
costruzione alternativo e una verità alternativa al Regista. Nessuna alternativa aggiunge gate
o soglie oltre quelli approvati: le prove proposte sono strumenti di diagnosi.

**Next step:** Step 5 — CRITIC. Criticare l'approccio A e le alternative 1–4, in particolare:
trasferibilità del rilevatore da popolazione omogenea a eterogenea, definizione del residuo
energetico, costo e rischio della riscrittura a splitting, proporzionalità delle prove
aggiuntive rispetto al rischio reale di un laboratorio offline.

## Step 5 — Critic

[CRITIC]: Ho letto gli Step 1–4 e il codice coinvolto (`engine.js`, `bonds.js`, `forces.js`,
`params.js`, `phase.js`, `rng.js`) e ho cercato tutti i punti che leggono `engine.phase`. Ogni
finding indica dove l'ho osservato. Le stime numeriche sono calcoli a mano, **non misure**.
Seguo la lezione del ciclo 007: un finding vale quanto il rischio reale di un laboratorio offline.
Non propongo soglie nuove.

**Confidence:** Medium-High sui finding legati al codice (riga citata); Medium sulle stime
dell'errore energetico (analisi lineare, non eseguita).
**Assumptions:**
- C1. Massa unitaria nel codice attuale (`vx += ax·DT`); con la massa individuale di M2 le
  frequenze proprie scalano come `√(k/m)`.
- C2. "Lontano dalle transizioni" (AC-812) non è definito numericamente in nessuno step.

### Approach A — Motore unico senza fasi, regia come cliente esterno

| # | Finding | Severity | Mitigation |
|---|---|---|---|
| F-801 | **L'errore dell'integratore può far fallire da solo il gate del 2%.** `engine.js:197–204` usa Euler semi-implicito. È stabile, ma l'energia calcolata oscilla con ampiezza relativa ~`ω·dt/2`. Con `bondK=200` (Acqua) e `m=1`: `ω≈14`, `ω·dt≈0,12`, cioè oscillazioni di qualche punto percentuale sull'energia elastica, oltre il 2% di AC-804. Con `bondK` fino a 3600 (`params.js:17`) o masse < 1 (M2) l'errore cresce. Il registro segnalerebbe "energia senza sorgente" quando invece è errore numerico. | High | (a) Passare a velocity Verlet o allo splitting dell'Alternativa 2 per le forze conservative: costo simile, errore `O(dt²)`. (b) Calcolare l'energia cinetica a metà passo, coerente con l'integratore. (c) Aggiungere a `Params.validate` un vincolo di stabilità `dt·√(k_max/m_min)` sotto un limite **numerico** (A5 dello Step 2, non soglia di progetto). Va misurato in M0 **prima** di attribuire un residuo alla fisica. |
| F-802 | **Il Regista a 5 s per fase non dà finestre "lontane dalle transizioni".** `validate` ammette `transition` fino alla durata della fase più corta (`params.js:106`); il default è 4 s. Con 5 s per fase e 4 s di transizione resta **1 s** di parametri puri, cioè una sola finestra del rilevatore. Il ciclo 006 ha poi mostrato che la condensazione occupava quasi tutti i 12 s della Terra (§7.2.1). AC-812 rischia di essere valutato su campioni vuoti o su stati non ancora raggiunti. | High | Prima di eseguire il rilevatore: (a) definire per iscritto "lontano dalle transizioni", per esempio le finestre che iniziano almeno 1 s dopo la fine dello smoothstep; (b) ridurre la transizione del Regista e verificare con criteri fisici propri (A3) che ogni fase raggiunga il suo stato entro la parte utile; (c) se la Terra non condensa in 5 s, dichiararlo e usare per V2.2 un Regista a durate più lunghe come controllo **aggiuntivo**. Non è un allentamento di O-3: la verità nota deve esistere perché la prova abbia senso. |
| F-803 | **Il rilevatore è validato solo su popolazioni omogenee** (sfida dell'EXPLORER, confermata). Inoltre il modello C attuale **non** è omogeneo: `susc ∈ [0,6; 1,4]` (`engine.js:77`) modula attrazione e rumore. "Deviazioni standard 0 per riprodurre il comportamento attuale" (Step 3) è quindi falso: il Regista cambierebbe due volte. | High | Adottare il riordino dell'EXPLORER: `population.js` e massa individuale **prima** del congelamento. V2.2 va eseguito sia sulla popolazione omogenea sia su quella eterogenea di default, generata da distribuzioni scritte prima di usare il rilevatore. Gli Esperimenti A e F restano dopo il congelamento. `susc` va tradotto esplicitamente in una proprietà della popolazione oppure eliminato, con la scelta dichiarata. |
| F-804 | **L'Aria del Regista è coerente perché la guida un campo esterno.** Con `flow=0` l'allineamento crolla da ≈0,44 a ≈0,07 (`memory/knowledge/particle-elements-forces.md:34–35`), e il campo è un'onda globale `cos(kx·x + t)` (`forces.js:29`). Un indicatore di coerenza calcolato in modo ingenuo imparerebbe "moto collettivo = Aria", mentre V6 chiederà coerenza **globale < 0,5** e interna ai cluster > 0,7. | Medium | Definire nella configurazione del rilevatore la coerenza dei vicini **rispetto alla velocità media locale** e la mobilità dei cluster rispetto al moto di fondo, non rispetto a zero. Nel report di V2.2 dichiarare che la verità "Aria" del Regista dipende da un campo esterno. |
| F-805 | **Indicatori incompatibili con la finestra di 1 s.** Il §5.2 definisce la persistenza dei legami come "frazione sopravvissuta dopo 2 s" e la tendenza dello stress come pendenza sulla finestra: con 4 campioni da 0,25 s la pendenza è molto rumorosa e un orizzonte di 2 s non è contenuto nella finestra. | Medium | Fissare in `detector-config.json` un orizzonte di persistenza ≤ 1 s, derivato dal §7.1 e non come nuova soglia, e calcolare la pendenza dello stress sui substep accumulati, non sui 4 campioni. Va deciso **prima** del congelamento. |
| F-806 | **Il registro riflessivo non vede tutto lo stato.** Lo stato dei legami non sta solo in array tipizzati di primo livello: `bonds.index` (Map), `bonds.adj` (array di array), `cdPartner`/`cdUntil` (array di `Int32Array`/`Float64Array`, `bonds.js:23–31`). Il pool ha capacità `cap`, ma è vivo solo fino a `n`. Un confronto per riflessione sugli array tipizzati di primo livello li salterebbe o li includerebbe male. | Medium | Il registro dichiara per ogni campo la forma (piatto, annidato, derivato) e la lunghezza viva (`n` o `cap`). `index` e `adj` sono derivati: il test verifica che siano coerenti con `a`/`b`, non li inserisce nell'hash. Il cooldown come tempo residuo (Step 3) va nell'hash. |
| F-807 | **Dipendenze nascoste da `engine.phase`.** Togliere `Phase` dall'engine rompe sette punti di chiamata oltre a `substep`: `app.js:115, 173, 260`, `engine.js:265` (`metrics().phase`), `render/export.js:26`, `tools/trace.mjs:7`, `tests/sim.test.mjs:93`. `app.js:115/173` scrivono `engine.phase.mode` direttamente, saltando la validazione (Q3). | Medium | Censimento come primo compito del BUILDER, con le correzioni nello stesso commit della rimozione. `metrics()` non restituisce più `phase`; fase comandata e fase stimata arrivano da `regista` e `detector`. Per `tune.mjs` e `relations.mjs`, A-018 decide se adattarli o ritirarli. |
| F-808 | **Q5: il renderer colora con la fase.** `renderer.draw(snapshot, m.phase, m)` (`app.js:65`) usa la fase per la tavolozza. Nel modo emergente, se il colore seguisse la **stima**, l'Owner (AC-823, V7) vedrebbe la classificazione del rilevatore come se fosse un aspetto fisico: il suo giudizio sarebbe influenzato dall'osservatore che deve giudicare. | Medium | Nel modo emergente colorare con grandezze fisiche (velocità, grado, stress); mostrare la fase stimata solo nella vista "Fasi" disattivabile (AC-826). |
| F-809 | **Tre "modi" sovrapposti.** I modelli A/B/C (`engine.js:22–28`) esistono già, e B è un modo quasi stazionario (`ambient` = media dei keyframe). L'approccio A aggiunge "Emergente/Regista". L'utente potrebbe scegliere "Regista + modello B": un modo che non è né l'uno né l'altro (Q3). | Medium | Decidere allo Step 7: il Regista conserva **solo** il comportamento del modello C; B e A vengono ritirati oppure diventano preset del Regista, senza un selettore indipendente. La migrazione v1→v2 (AC-827) segnala la scelta. |
| F-810 | **Lavoro della regia nel registro** (punto dell'EXPLORER). `setGlobals()` a ogni substep cambia `kRep`, `kAtt` e `bondK` a posizioni fisse: il lavoro è `U(p_nuovi) − U(p_vecchi)` a stato fermo. È calcolabile esattamente, ma nel Regista domina il bilancio durante lo smoothstep. | Low | Un conto "regia" separato, calcolato a posizioni fisse. V0 sul Regista si dichiara superato solo se il residuo **dopo** questo conto è < 2%. |
| F-811 | **Denominatore del residuo** (S4 dello Step 3). Includere `Σ|flussi|` rende il residuo relativo piccolo proprio in Fuoco, dove il rumore è forte: è una tolleranza nascosta. | Medium | Usare come denominatore l'energia meccanica media della finestra, con un minimo assoluto per gli stati quasi fermi. È **interpretazione** di una soglia approvata, non una soglia nuova: va registrata nella matrice e mostrata all'Owner nel report di M0, non decisa in silenzio. |
| F-812 | **Momenti "generati" ambigui** (Q5, AC-817). Per una normale troncata, la "media" del pannello può essere il parametro `μ` della genitrice o la media desiderata. Le due cose divergono vicino ai limiti. Con la copula gaussiana i ranghi sono preservati, ma la correlazione di Pearson no. | Medium | Il pannello chiama i campi "μ, σ della genitrice" e mostra accanto i momenti **teorici** della troncata e quelli **effettivi** della popolazione. AC-817 confronta effettivi e teorici; AC-818 usa solo correlazioni di rango, come già scritto. |
| F-813 | Q3: la matrice di correlazione 6×6 ha 15 voci libere, e quasi ogni modifica di una sola voce produce una matrice non semidefinita. L'utente verrebbe respinto di continuo. | Low | Esporre in UI solo le coppie richieste dal documento (`β–a`, `σ–q`) e lasciare le altre a 0. La matrice completa resta disponibile via preset JSON, validata da `Params.validate`. |
| F-814 | Il limite `kk ≤ 0,6·kRep` del modello C viene già applicato in silenzio (`engine.js:115`). | Low | Già coperto da AC-819 ("applicato e conteggiato"): il contatore va aggiunto anche al percorso del Regista. |

### Alternative 1 — Separabilità degli indicatori e surrogati

| Finding | Severity | Mitigation |
|---|---|---|
| La prova di separabilità è economica e informativa, e gira sui seed 1–20, quindi non contamina V2.2 sui seed riservati. Ma k-medie dipende dalle scale: un disaccordo con le fasi comandate non dimostra che manchino indicatori. | Low | Tenerla come **diagnosi** da riportare, non come gate. Usarla solo per decidere se aggiungere indicatori prima del congelamento. |
| I surrogati a blocchi permutati verificano poco: su 4 simboli e molte finestre, la grammatica trova F→T→A→W anche per caso, e V2.3 copre già il controllo negativo con stati reali. Costo superiore al valore. | Medium | Scartare i surrogati in questo ciclo. |

### Alternative 2 — Partita doppia (splitting degli operatori)

| Finding | Severity | Mitigation |
|---|---|---|
| Risponde direttamente a F-801 e rende diagnosticabile un residuo. Un BAOAB completo, però, presuppone rumore gaussiano esatto, mentre `rng.js:27` usa la somma di tre uniformi. Inoltre i vincoli non lisci (`VMAX`, rimbalzo 0,5) e lo smorzatore delle molle `0,3·rvn` non rientrano bene negli operatori standard. Rischio di trasformare M0 in una ricerca sugli integratori. | Medium | Versione ridotta: velocity Verlet per le forze conservative più un conto con nome per **ogni** scrittura non conservativa (rumore, smorzamento, smorzatore delle molle, `VMAX`, bordi, nascita e rottura dei legami, regia). Niente BAOAB. Si misura il residuo con `dt` e `dt/2` per separare errore numerico e sorgenti mancanti. |
| Cambia la dinamica del Regista (già accettato con S2). | Low | Rieseguire R1–R7 una volta sola, dopo M0 (già previsto). |

### Alternative 3 — Genotipo latente e specie

| Finding | Severity | Mitigation |
|---|---|---|
| Come **sostituto** contraddice AC-817/AC-818 e il documento §4.1 (forme dichiarate per proprietà, matrice di correlazione configurata, copula gaussiana; integrazione §3.1–3.2). Cambiarlo richiederebbe nuovi criteri approvati dall'Owner, fuori da O-5. | High | Non adottarlo come modello. Può diventare in M4 un **generatore di preset** che produce una matrice valida per costruzione, utile anche per F-813. |
| "Bimodale = miscela di specie" è un'idea sana, compatibile con AC-817. | Low | Implementare la bimodale come miscela di due normali troncate, con peso dichiarato. |

### Alternative 4 — Verità senza regia

| Finding | Severity | Mitigation |
|---|---|---|
| Gli stati stazionari per fase sono una verità valida solo per Fuoco e Aria. Terra è definita come **processo** (KE in calo, grado crescente, §5.2): a parametri costanti la Terra completa la condensazione e diventa indistinguibile dall'Acqua. L'Acqua del Regista ha `stressRate>0` (`params.js:53`) e prima o poi si rompe. L'etichetta stazionaria sarebbe sbagliata proprio sulle fasi più difficili. | Medium | Usarla solo per Fuoco e Aria come controllo aggiuntivo di V2.2, utile anche per F-802. Non per Terra e Acqua. |
| L'etichettatura cieca dell'Owner costa tempo all'Owner per una prova che V7 farà comunque in M6. Sproporzionata ora. | Low | Non pianificarla. Si riapre solo se V2.2 fallisce e il dubbio è sul Regista. |

### UX Coherence standing check (Q3, Q5)

- **Q3, stato incoerente:** sì oggi (`panels.js` e `app.js:115/173` scrivono senza validazione).
  Coperto da AC-825 più F-807/F-809/F-813. Il blocco UX Coherence c'è negli Step 2 e 3: nessun
  finding di processo.
- **Q5, output sbagliato in silenzio:** F-812 (momenti), F-808 (colore = stima), F-811
  (residuo diluito), F-801 (residuo attribuito alla fisica invece che all'integratore).

### Ranking (dal meno al più accettabile)

1. **Alternativa 3 come sostituto**: contraddice criteri e documento approvati.
2. **Alternativa 1, parte surrogati**: costo maggiore del valore; V2.3 la copre.
3. **Alternativa 4**: verità sbagliata per Terra e Acqua; utile solo come complemento.
4. **Approccio B dello Step 3**: già scartato con argomenti solidi (duplicazione dei loop:
   `memory/errors/2026-11-29-cycle-006-missing-state-fields.md`).
5. **Approccio A così com'è**: corretto nella struttura, ma esposto a F-801, F-802 e F-803.
6. **Approccio A con le mitigazioni**: Alternativa 2 ridotta, riordino dell'EXPLORER,
   Alternativa 1 come diagnosi, Alternativa 4 solo per Fuoco/Aria.

### Verdict

**Unacceptable approaches:** Alternativa 3 come modello della popolazione (fuori dai criteri
approvati; resta ammessa come generatore di preset in M4).
**Acceptable with mitigations:** Approccio A, con:
1. integratore di ordine 2 per le forze conservative e registro con un conto per ogni
   scrittura non conservativa (F-801, Alt. 2 ridotta), misurato a `dt` e `dt/2`;
2. definizione scritta di "lontano dalle transizioni" e taratura fisica del Regista a 5 s
   **prima** del rilevatore (F-802);
3. popolazione e massa prima del congelamento, V2.2 su popolazione omogenea ed eterogenea,
   decisione esplicita su `susc` (F-803);
4. orizzonte di persistenza e pendenza dello stress compatibili con la finestra di 1 s, fissati
   prima del congelamento (F-805), e coerenza relativa al moto locale (F-804);
5. registro dei campi con forma e lunghezza viva (F-806); censimento dei 7 punti di chiamata
   (F-807); un solo selettore di modo (F-809); colore fisico nel modo emergente (F-808);
6. denominatore del residuo e significato dei momenti registrati nella matrice e mostrati
   all'Owner (F-811, F-812).

Nessun finding è Critical: tutti hanno una mitigazione nell'ambito di M0–M2. I tre High
(F-801, F-802, F-803) possono però far fallire un gate **per una ragione sbagliata**: la
mitigazione va pianificata, non rimandata.

**Check di diversità cognitiva:** questo step non riformula gli Step 3–4. Porta tre
finding nuovi fondati sul codice (F-801 integratore, F-802 transizione da 4 s, F-803 `susc`),
corregge un'affermazione dello Step 3 e scarta parti delle alternative.

**Next step:** Step 6 — DESTROYER. Attaccare l'approccio A mitigato. Punti suggeriti: un
rilevatore che supera V2 sfruttando un artefatto del Regista; preset JSON ostili (matrici
quasi singolari, masse minime, `count` estremo con `rc` grande); un'energia che il registro
attribuisce al conto sbagliato; la ripresa con orologio azzerato (V1.2) con cooldown e campo attivi.

## Step 5 — Critic (appendice — seconda passata)

---

**Nota di riconciliazione (COORDINATOR):** il ciclo è stato interrotto da un riavvio. Lo Step 5 era già stato eseguito (prima passata, sopra). La seconda passata (appendice) è stata prodotta dopo il riavvio, con id indipendenti F-901…F-923 per non collidere con F-801…F-814. Entrambi i set restano validi; lo Step 6 si riferisce alle scoperte di entrambi.
[CRITIC]: Ho riletto gli Step 1–4 e verificato sul codice le affermazioni su cui poggiano
(`engine.js`, `bonds.js`, `forces.js`, `rng.js`, `phase.js`, `params.js`, documento di
convergenza §5.2, §5.3, §7.1) e una misura numerica (sotto). Non ripeto i trade-off già
dichiarati dall'ARCHITECT: li uso come base. Le severità seguono la scala dell'agente; nessun
finding è Critical, perché ognuno ha una mitigazione.

**Confidence:** Medium-High sui finding verificati nel codice; Medium su quelli che dipendono da
misure non ancora fatte (fattibilità del 2%, latenza del rilevatore).
**Assumptions:**
- C1. Il rischio reale è quello di un laboratorio offline: non servono garanzie oltre ciò che
  serve a non falsare V2–V6. Ogni mitigazione è dimensionata su questo (lezione del ciclo 007).
- C2. Le soglie approvate (O-1, §7.1) non si toccano; dove un finding le rende ambigue, la
  mitigazione ne fissa il **significato**, non il valore.

### Evidenze raccolte in questa sessione

- **Integratore attuale.** `engine.js:197–204` esegue `v += a·dt` e poi `x += v·dt`: è già
  **Euler simplettico**, non Euler esplicito. La premessa dell'EXPLORER ("lo splitting ridurrebbe
  l'errore che oggi Euler introduce") vale solo in parte.
- **Misura dell'oscillazione energetica di una singola molla** (due corpi di massa 1, `dt=1/120`,
  allungamento iniziale 0,3, 10 s, Euler simplettico, energia misurata con `v` e `x` dello stesso
  step):

  | `bondK` | `ω·dt` | max \|ΔE\|/E₀ |
  |---|---|---|
  | 40 (Aria) | 0,075 | 3,9% |
  | 120 (Fuoco/Terra) | 0,129 | 6,9% |
  | 200 (Acqua) | 0,167 | 9,1% |

  L'errore è limitato e oscillante (energia "ombra" del metodo simplettico), non una deriva. Ma
  su un singolo legame **supera già il 2%** di AC-804 se l'energia è letta agli estremi della
  finestra. Comando:
  `node -e "const dt=1/120;for(const k of [40,120,200]){let x=1.3,v=0;const E0=k*(0.3**2)/2;let mx=0;for(let s=0;s<1200;s++){const f=-k*(x-1);v+=f/0.5*dt;x+=v*dt;const E=0.25*v*v+0.5*k*(x-1)**2;mx=Math.max(mx,Math.abs(E-E0)/E0);}console.log(k,(Math.sqrt(k/0.5)*dt).toFixed(3),(mx*100).toFixed(1)+'%')}"`
- **Transizioni del Regista.** `params.js:63`: `transition: 4` s. Con 5 s per fase (O-3) e la
  regola di `params.js:106` (transizione ≤ fase più corta) resta **1 s** di plateau per fase.
- **Persistenza dei legami.** §5.2 la definisce come "frazione sopravvissuta dopo 2 s", ma §7.1
  porta la finestra a **1 s**. Le due definizioni sono incompatibili.
- **Hash.** `engine.js:279` quantizza con `Math.round(v·1e6) | 0`: le variazioni sotto 1e-6
  sono invisibili e i valori oltre ~2147 (es. età in secondi × 1e6) vanno in overflow a 32 bit.

### Approach A — Motore unico senza fasi, regia come cliente esterno

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-901 | **AC-804 può fallire per l'integratore, non per energia nascosta.** La misura sopra mostra un'oscillazione del 4–9% per singola molla agli estremi della finestra. Sulla popolazione si media in parte (fasi casuali), ma con pochi legami rigidi (inizio Terra, Acqua con `bondK=200`) il residuo può superare il 2% senza alcuna sorgente mancante. Il §5.3 prevede già il termine "± errore d'integrazione", ma nessuno step ha detto **come** misurarlo separatamente. | High | Il registro calcola per ogni step il lavoro conservativo `W = Σ F·Δx` e lo confronta con `ΔU`: la differenza è il conto "errore d'integrazione". Il residuo del 2% si calcola **dopo** questo conto. Per evitare che il conto assorba tutto (F-902), il test V0 verifica che l'errore d'integrazione si riduca di circa la metà dimezzando `dt` (metodo del primo ordine); se non scala, è energia non contabilizzata. |
| F-902 | **Rischio di gate tautologico.** Se ogni conto è definito come "differenza calcolata", il residuo è zero per costruzione e AC-804 non prova nulla. Vale per l'approccio A e ancora di più per la partita doppia dell'Alternativa 2. | High | Ogni conto deve essere calcolato da una formula **indipendente** dal residuo (es. dissipazione = `Σ γ·m·v²·dt`, lavoro del rumore = `Σ m·v·ξ + ½m·ξ²`), più il test di convergenza in `dt` di F-901 e un test con **energia iniettata di proposito** (impulso non registrato) che deve far fallire V0. |
| F-903 | **Denominatore del residuo (S4).** Concordo con l'EXPLORER: con `Σ\|flussi\|` al denominatore, in Fuoco (rumore 6) il residuo relativo si diluisce. | Medium | Denominatore = energia meccanica media della finestra **soltanto**; i flussi si riportano come conti separati. Il PO/ARBITER deve confermare che è il significato del "2% per finestra" approvato; non cambia il valore. |
| F-904 | **Il Regista a 5 s non è una verità netta.** Con `transition=4` resta 1 s di plateau (4 campioni a 0,25 s, una sola finestra completa da 1 s). Inoltre §7.2 ricorda che nel prototipo la condensazione occupava quasi tutti i 12 s di Terra: a 5 s lo stato può non raggiungere mai il regime comandato. V2.2 rischia di misurare l'inerzia della dinamica, non il rilevatore. | High | (a) Fissare **prima** del run, con i criteri fisici di A3, la transizione del Regista (es. ≤ 1 s) e la definizione di "lontano dalle transizioni" (es. ultimi N secondi di ogni fase), scritte nella matrice. (b) Verificare sui seed 1–20, con criteri fisici propri (KE, grado, coerenza), che il Regista raggiunga ogni regime nel plateau; se non ci riesce, **escalation all'Owner**: V2.2 a 5 s non è eseguibile in modo onesto e serve una decisione (es. Regista più lento per V2.2 e prova separata della latenza). Non si allunga la fase di nascosto. |
| F-905 | **Incoerenza finestra/indicatori.** "Persistenza dopo 2 s" (§5.2) contro finestra 1 s (§7.1); anche "tendenza dello stress" su 1 s, con 4 campioni, è una pendenza molto rumorosa. | Medium | Definire la persistenza su 1 s (conseguenza derivata da O-3, non soglia nuova) e la tendenza con regressione su tutti i sub-step della finestra, non sui 4 campioni. Annotarlo nel documento di convergenza. |
| F-906 | **Latenza congelata troppo presto.** Finestra 1 s + ingresso dopo 1 s: una fase viene riconosciuta fino a ~2 s dopo il suo inizio. V3 chiede `μ ≥ 0,55` stabile per 3 s: 2 + 3 = 5 s, cioè l'intera fase attesa. Congelando il rilevatore in M1, M5 eredita un vincolo che può rendere V3 irraggiungibile anche con una dinamica corretta. | High | Misurare in V2.2 la latenza di riconoscimento (distribuzione su seed 101–130) e registrarla accanto all'hash. Se la latenza mediana supera ~2 s, segnalarlo all'Owner **prima** del congelamento: è un conflitto fra O-3 e V3, non un parametro da tarare. |
| F-907 | **Trasferimento omogeneo → eterogeneo** (challenge dell'EXPLORER). Confermo: il Regista gira con deviazioni standard 0, quindi V2.2 non copre la popolazione che M2 introduce. In più, con massa individuale, la KE media e il suo CV cambiano scala anche a temperatura uguale. | High | Adottare l'ordine dell'EXPLORER: `population.js` e massa **prima** del congelamento; V2.2 eseguito sul Regista omogeneo (gate approvato) **e** sul Regista con la popolazione eterogenea di default, con le stesse soglie. Un fallimento sul secondo non si ripara tarando: si riporta all'Owner. Gli Esperimenti A/F restano dopo il congelamento. |
| F-908 | **Scala di temperatura `T_ref`.** L'ARCHITECT la calcola "una volta dalla configurazione costante", ma nel Regista il rumore **non** è costante (6 → 0,8 → 1,6 → 0) e nel modo emergente è un parametro libero dell'Owner. Se `T_ref` dipende dal rumore, la normalizzazione cambia fra i modi e fra gli esperimenti. | Medium | `T_ref` derivata da una scala **meccanica** indipendente dal rumore (es. profondità della buca di coppia `≈ ½·K·(rc−r0)` con i valori medi della popolazione), identica nei due modi. Test: due configurazioni che differiscono solo per il rumore producono la stessa normalizzazione. |
| F-909 | **Il contatore `tick` è anch'esso un orologio.** V1.2 azzera `t` e `step` ma ripristina `tick`: se una regola legge `tick` (es. `tick % N`), V1.2 passa lo stesso. | Medium | V1.4 statico: `tick` può comparire solo come argomento di `PE.Rng.*`. In alternativa, un RNG a flusso con stato salvato (non indicizzabile). |
| F-910 | **Rumore e massa.** Oggi il rumore è un calcio sulla velocità (`engine.js:194`) indipendente dalla massa: con masse diverse le particelle leggere si scaldano di più, contro l'equipartizione attesa da un bagno termico. Effetto fisico non dichiarato che altera Fuoco e gli Esperimenti A/F. | Medium | Rumore come forza con ampiezza `√(2γ·m·T)/m` (fluttuazione-dissipazione), oppure dichiarare esplicitamente la scelta. Test: a regime, KE media per particella indipendente dalla massa entro 3 errori standard. |
| F-911 | **Forze combinate e legami.** (a) Con `ρ_ij = min(ρ_i, ρ_j)` e raggi individuali, la distanza di equilibrio varia per coppia, ma `bonds.add(i, j, cfg.r0)` fissa `rest = r0` globale: i legami nascono tesi o compressi. (b) Il limite `K_ij ≤ 0,6·Q_ij` modifica la forza: il registro deve usare il potenziale **con il limite applicato**, altrimenti F-901 peggiora. (c) La cella della griglia deve essere ≥ portata massima di coppia. | Medium | `rest` alla nascita = distanza attuale `d` (nessuna energia iniettata, quindi anche un conto in meno nel registro) oppure `rest` di coppia; potenziale calcolato dalla stessa funzione che applica il limite; `validate` impone `max(ρ_i) ≤ rc` (già in Q2). |
| F-912 | **Hash quantizzato.** `round(v·1e6)\|0` (vedi evidenze): AC-801 "ogni mutazione cambia l'hash" passa o fallisce a seconda dell'ampiezza della mutazione scelta nel test; le età lunghe vanno in overflow. | Medium | Hash sui bit esatti (vista `Uint32Array` sul buffer `Float64Array`), non sui valori arrotondati. Il test di AC-801 muta di 1 ulp. |
| F-913 | **Lavoro della regia** (punto dell'EXPLORER). `setGlobals()` a ogni step durante lo smoothstep produce un conto sempre attivo; per molle e coppie il lavoro è `ΔU` a configurazione fissa, calcolabile. Rilevanza bassa: V0 sul Regista serve solo come controllo, il caso che conta è il modo emergente, dove il conto è zero. | Low | Conto "regia" = `U(k_nuovo) − U(k_vecchio)` alle posizioni correnti; riportato separatamente. |
| F-914 | **Correlazioni: Pearson o rango?** AC-818 misura correlazioni di **rango**; una copula gaussiana con marginali non normali produce rango `ρ_s = (6/π)·asin(ρ/2)`, diverso dal parametro inserito. Senza dichiararlo, l'utente imposta 0,5 e ottiene 0,48 (piccolo), ma con troncamenti forti la differenza cresce. | Low | L'input è dichiarato come correlazione di rango e convertito con la formula; il pannello mostra quella effettiva (già in AC-825). |

### Approach B — Due motori

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-915 | Ripete il difetto registrato in `memory/errors/2026-11-29-cycle-006-missing-state-fields.md`: due percorsi con campi di stato da mantenere allineati. Ogni correzione M0 (hash, swap-remove, impulso, `bondK=0`) andrebbe fatta due volte. | High | Nessuna che non coincida con l'approccio A. |
| F-916 | V2.2 valida il rilevatore su un motore diverso da quello che userà M5: la validazione non è trasferibile (riconosciuto dall'ARCHITECT, ma qui pesa di più per F-907). | High | Nessuna dentro B. |

### Alternative 1 — Separabilità dello spazio degli indicatori

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-917 | Utile e poco costosa: distingue "indicatori insufficienti" da "pesi sbagliati". Rischio: k-medie su dati che includono transitori produce gruppi non interpretabili, e con plateau di 1 s (F-904) i campioni puri sono pochi. | Low | Usarla come **diagnostica** sui seed 1–20, solo sulle finestre di plateau; non è un gate e non introduce soglie. |
| F-918 | I surrogati a fase casuale multivariati sono complessi da costruire correttamente su `z(t)` vettoriale. | Low | Limitarsi al rimescolamento a blocchi da 1 s; omettere i surrogati spettrali. |

### Alternative 2 — Partita doppia / splitting

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-919 | La riscrittura in BAOAB cambia l'integratore e quindi i numeri del Regista e il limite `kRep≈40` noto: un rischio di regressione senza beneficio necessario, perché l'integratore attuale è **già simplettico** (evidenze). L'errore misurato sopra resterebbe dello stesso ordine. | Medium | Non riscrivere l'integratore. Prendere la parte utile: il substep diviso in operatori con nome, ciascuno con il proprio conto (F-901/F-902). |
| F-920 | "Il residuo è solo errore d'integrazione per costruzione" è esattamente il rischio tautologico di F-902. | High | Come F-902: conti con formula indipendente, test di convergenza in `dt`, test di energia iniettata. |

### Alternative 3 — Fattori latenti e specie

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-921 | Contraddice il requisito scritto: l'integrazione §3.1 e §8.4 chiede forme (normale troncata, uniforme, bimodale) e **matrice di correlazione**. Con 2–3 fattori non si rappresenta una matrice qualsiasi fra 6 proprietà (rango limitato), e "bimodale = due specie" cambia significato rispetto alla forma per proprietà. | Medium | Non come sostituto. Ammissibile come **generatore di preset** che produce una matrice valida, mostrata e modificabile; riconsiderare in M4 per le specie dell'Esperimento C. |

### Alternative 4 — Verità senza transizioni

| # | Finding | Severità | Mitigazione |
|---|---------|----------|-------------|
| F-922 | Gli stati stazionari per fase sono una verità più pulita, ma più **facile** del Regista a 5 s approvato per V2.2 (§7.2): sostituirli abbasserebbe il gate. | Medium | Usarli come prova aggiuntiva e come base del controllo di F-904(b), non al posto di V2.2. |
| F-923 | L'etichettatura cieca dell'Owner costa tempo all'Owner e introduce un giudizio umano nel gate. | Low | Opzionale, solo se F-904(b) mostra un Regista ambiguo. |

### UX Coherence standing check

- **Q3 — stato incoerente raggiungibile?** Sì, in tre punti non coperti dagli step precedenti:
  (a) **cambio di modalità a run in corso**: passare da Regista a Emergente lascia scale globali
  della regia nell'engine e rompe V1.1 senza avviso → il cambio di modalità richiede reset
  esplicito, o congela i globali correnti e lo registra; (b) **rigenerare la popolazione con
  legami esistenti**: i `rest` restano quelli dei raggi precedenti (F-911) → la rigenerazione
  azzera i legami; (c) **slider dei globali in modo emergente durante il run**: ogni modifica è un
  `setGlobals()`, quindi V1.1 viene violato dall'utente → consentito, ma il run viene marcato
  "parametri modificati a t=…" in metriche ed export, e i report V1 lo rifiutano.
- **Q5 — input sbagliato con output silenziosamente sbagliato?** Sì: (a) normale troncata con
  media vicina al bordo (già AC-825, momenti effettivi); (b) correlazione interpretata come
  Pearson ma misurata come rango (F-914); (c) rumore uguale con masse diverse produce
  temperature diverse senza dirlo (F-910); (d) preset v1 senza sezione `population` caricato in
  modo emergente: i default eterogenei cambiano il comportamento rispetto al vecchio preset →
  l'avviso di AC-827 deve dire **anche** che la popolazione è eterogenea per default.
- **Processo:** gli Step 2 e 3 contengono il blocco `### UX Coherence Check`: nessun finding di
  processo.

### Proporzionalità

Il ciclo ha 28 criteri. Le mitigazioni sopra aggiungono **test**, non soglie e non gate: l'unica
nuova condizione bloccante è l'escalation di F-904(b)/F-906, che protegge da una validazione falsa
di V2.2, cioè il motivo stesso di questo ciclo. Tutto il resto (Alt. 1, 4, surrogati, giudizio
dell'Owner) è diagnostica opzionale. Il BUILDER deve trattarla così, senza trasformarla in lavoro
obbligatorio.

### Ranking (dal meno al più accettabile)

1. **Approach B** — duplica il motore (errore noto del ciclo 006) e rende non trasferibile V2.2.
2. **Alternativa 3 come sostituto** — contraddice forme e matrice richieste dall'integrazione.
3. **Alternativa 2 con nuovo integratore** — rischio di regressione senza beneficio misurato;
   contabilità tautologica se non vincolata.
4. **Alternativa 4 al posto di V2.2** — abbassa il gate approvato.
5. **Alternativa 1** — diagnostica utile e poco costosa.
6. **Approach A con l'ordine dell'EXPLORER e la contabilità per operatore** — il meno rischioso.

### Verdict

**Unacceptable approaches:**
- Approach B (F-915, F-916).
- Alternativa 3 come sostituto delle distribuzioni con matrice (F-921).
- Alternativa 4 come sostituto di V2.2 (F-922).

**Acceptable with mitigations:**
- **Approach A**, con obbligatori: F-901/F-902 (conto separato dell'errore d'integrazione, conti
  con formula indipendente, test di convergenza in `dt`, test di energia iniettata); F-904
  (transizione e plateau del Regista fissati prima del run, verifica fisica sui seed 1–20,
  escalation se il Regista a 5 s non raggiunge i regimi); F-906 (latenza misurata e riportata
  all'Owner prima del congelamento); F-907 (popolazione e massa prima del congelamento, V2.2 anche
  sul Regista eterogeneo); F-908, F-909, F-910, F-911, F-912 (mitigazioni dirette); i tre punti
  Q3 e il punto Q5(d).
- **Alternativa 2 ridotta**: substep a operatori con conti nominati, **senza** cambiare
  l'integratore.
- **Alternativa 1** e **Alternativa 4** come diagnostica opzionale, non gate.
- **Alternativa 3** solo come generatore di preset della matrice, rinviabile a M4.

**Check di diversità cognitiva:** questo step non riformula gli Step 3–4. Contraddice una premessa
dell'EXPLORER con una verifica sul codice (integratore già simplettico), aggiunge una misura
(oscillazione 4–9% per molla) e quattro problemi non sollevati (plateau di 1 s del Regista,
latenza contro V3, `tick` come orologio, rumore indipendente dalla massa).

**Next step:** Step 6 — DESTROYER. Attaccare l'approccio A con le mitigazioni sopra, in
particolare: modi di far passare V0 con energia nascosta nonostante i conti indipendenti; modi di
far passare V1.2/V1.4 con un orologio non rilevato; fixture V2.1 e Regista che il rilevatore
potrebbe riconoscere per artefatto (es. effetti di bordo, `VMAX`) invece che per fase; input e
preset che superano `validate` e producono stati non fisici.

## Step 6 — Destroyer

[DESTROYER]: Non ho coordinato con il CRITIC oltre la lettura del suo output. Il laboratorio è
offline, senza rete e senza utenti ostili: la superficie "cybersecurity" è quasi nulla. Il vero
avversario di questo ciclo è **chi, nei cicli M3–M5, avrà interesse a far passare i gate**: un
agente che tara la dinamica finché il rilevatore dice "F→T→A→W". Attacco quindi l'approccio A
(con le mitigazioni del CRITIC) dal punto di vista di chi vuole ottenere un verde **falso**.

**Confidence:** Medium-High. Due vettori sono riprodotti con comandi (sotto); gli altri sono
derivati dal codice letto (`params.js`, `engine.js`, `grid.js`, `metrics.js`, `app.js`).
**Assumptions:**
- D1. Ambiente: `file://` locale, CSP senza rete, Node per il runner. Nessun segreto, nessun
  utente remoto.
- D2. "Avversario" = agente o persona che modifica dinamica, configurazione o test nei cicli
  successivi con l'obiettivo di passare V0–V6. È l'avversario realistico di questo progetto.
- D3. Le soglie approvate restano intatte; il hardening aggiunge prove, non numeri.

### Sonde eseguite in questa sessione

1. **Anti-collasso aggirabile oggi.** `params.js:104` controlla `kAtt < 0,6·kRep` solo se
   `kRep > 0`. Con `kRep=0, kAtt=60` in tutte le fasi `validate` risponde `ok=true`. Dopo 20 s
   (N=500, seed 1): `overlap=0,536` (54% delle particelle con un vicino < 0,3·r0),
   `minNN=6,9e-3`. Il raggio di girazione resta 0,85 del riferimento uniforme, quindi il
   controllo "nessun collasso globale" di AC-819 **passa** mentre metà della popolazione è
   collassata a coppie.
   Comando: `node --input-type=module -e "import {loadSim} from './lab/tests/loadcore.mjs'; const PE=loadSim(); const c=PE.Params.defaults(); for (const n of ['fire','earth','air','water']) { c.phases[n].kRep=0; c.phases[n].kAtt=60; } const v=PE.Params.validate(c); const e=new PE.Engine(v.config); e.reset(1,500); for(let i=0;i<120*20;i++) e.substep(e.t); const m=e.metrics(); console.log(JSON.stringify({accepted:v.ok,rgRatio:m.rgRatio.toFixed(3),overlap:m.overlap.toFixed(3),minNN:m.minNN.toExponential(2)}));"`
2. **Stabilità con massa individuale.** Limite di stabilità del metodo: `ω·dt < 2`, con
   `ω = √(k/μ)`, `μ` massa ridotta. Con `bondK=3600` (massimo ammesso) e `m=1`: `ω·dt=0,71`,
   stabile; con `m=0,1`: `ω·dt=2,24`, **instabile**. Oggi il limite "2/√dt" di `params.js:17`
   presuppone massa 1; con massa individuale nessun vincolo attuale lo protegge.

### Attack surface analysis — Approach A con le mitigazioni del CRITIC

#### Gate falsi (il rilevatore e i test vengono ingannati)

| # | Vettore | Severità | Sfruttabilità | Hardening |
|---|---------|----------|---------------|-----------|
| D-801 | **Aria riconosciuta dal campo imposto.** Nel Regista l'Aria ha `flow: 6` (`params.js:52`): un campo di velocità esterno produce coerenza fra vicini e mobilità dei cluster **per comando**. V2.2 insegna al rilevatore che "Aria" = moto coerente generato dal campo. Nel modo emergente il campo non c'è, quindi il rilevatore è validato su una firma che M5 non potrà mai produrre nello stesso modo; e un tuner M5 potrebbe reintrodurre un campo "ambientale" costante per ottenere Aria. | High | High | (a) V2.2 riportato **anche** separatamente sulle finestre Aria del Regista con `flow=0` (fissato prima del run, criterio fisico A3): se l'Aria non è riconosciuta senza campo, segnalarlo all'Owner. (b) Nel modo emergente `flow` è vietato da `validate` (non è un'interazione fra particelle) o, se ammesso, marcato nel report e escluso da V3–V6. |
| D-802 | **Un solo indicatore che oscilla basta a fare un ciclo.** §7.2 prevede come meccanismo plausibile un oscillatore collettivo. Un tuner M5 può far oscillare **solo** la temperatura effettiva (es. un accumulo/rilascio di stress che modula il rumore, già presente: `amp *= 1 + stress·susc`, `engine.js:191`). Se nei punteggi `s_k = Σ w·h(z)` un indicatore satura e domina, la sequenza F→T→A→W può comparire con un solo grado di libertà. "Almeno tre indicatori" (AC-810) è scritto, ma nessun test lo verifica. | High | Medium | Due test in `detector.test.mjs`: (a) **ablazione**: per ogni fase, portando a valore neutro tutti gli indicatori decisivi tranne uno, `μ_k` non raggiunge 0,55; (b) **controllo negativo a un grado di libertà**, estensione di V2.3: sequenza sintetica in cui solo KE oscilla periodicamente (tutto il resto costante) → nessuna sequenza ciclica e < 1 cambio di fase al minuto. Le soglie sono quelle di V2.3, nessuna nuova. |
| D-803 | **Congelamento aggirabile.** AC-815 registra l'hash di `detector-config.json`. Pesi e saturazioni possono però essere modificati in `detector.js`/`grammar.js` (costanti nel codice, nuove funzioni `h`) senza toccare il JSON: il congelamento resta "verde". | High | High | L'hash di congelamento copre **config + sorgenti** di `detector.js`, `grammar.js` e della funzione degli indicatori; `build.mjs`/test statico vieta letterali numerici in `detector.js` fuori da un elenco dichiarato. |
| D-804 | **Orologi nascosti nei contatori monotoni.** Oltre a `tick` (F-909), lo stato contiene contatori che crescono col tempo: `bonds.formed`, `bonds.broken`, `brokenByCause`, `safety.*`, `history.length`. V1.2 azzera `t` e `step` ma **ripristina** questi contatori: una regola che legge `bonds.formed % 600` passa V1.2. Lo scan statico di V1.4 cerca `phase`/`schedule`, non questi nomi; e l'indirezione (`this['ph'+'ase']`) lo elude comunque. | High | Medium | **Test di traslazione dei contatori** (dinamico, non statico): ripristinare lo stato con **tutti** i contatori monotoni e `tick` traslati di una costante grande → traiettorie identiche. Il RNG, che usa `tick`, va derivato da un contatore che il test trasla insieme a un offset di seme coerente, oppure da uno stato RNG salvato (non indicizzato). V1.4 statico resta come complemento, con divieto di accesso a proprietà calcolate (`[...]` con stringhe costruite) in `lab/src/sim/`. |
| D-805 | **Seed riservati bruciati in silenzio.** V2.2 si esegue sui seed 101–130. Se fallisce e il rilevatore viene ritoccato, un secondo run sugli stessi seed è taratura sui riservati: il principio §5.1.4 è violato senza traccia, perché i report in `.swhouse/cycles/evidence-008/` vengono sovrascritti. | High | High | Il runner scrive report **append-only** (nome = data + hash di config, codice e rilevatore; rifiuta di sovrascrivere) e un indice dei run riservati con l'hash del rilevatore usato. Un secondo run riservato con un hash di rilevatore diverso fa fallire V2.5 e richiede **escalation all'Owner** (nuovo insieme riservato o accettazione esplicita). |
| D-806 | **Artefatti di bordo nella mappa locale.** Le pareti morbide (`wallMargin=3` ≈ 2,5·r0) spingono le particelle lungo i bordi: densità alta e moto tangenziale coerente nelle celle periferiche da `4·r0`. La mappa locale può riportare "Aria" o "Terra" sui bordi **in ogni** fase; le percentuali per regime ne risultano gonfiate. Con campo 48×27 e celle 4,8 quasi metà delle celle tocca il margine. | Medium | High | Fixture V2.1 "gas uniforme con pareti": la mappa locale deve dare la stessa fase al centro e ai bordi. Le statistiche locali riportano separatamente celle di bordo e interne; gli indicatori globali si calcolano escludendo la fascia `wallMargin` oppure dichiarano di includerla. |
| D-807 | **Collasso a coppie invisibile ai gate** (sonda 1). Il criterio di AC-819 usa il raggio di girazione: il collasso **locale** a coppie lo supera. Con le forze combinate per coppia, `Q_ij` piccolo e `K_ij` grande si può ottenere lo stesso effetto anche se il vincolo è applicato "in media". | High | High | (a) `validate` impone `kAtt < 0,6·kRep` **senza** l'eccezione `kRep > 0` (con `kRep = 0` serve `kAtt = 0`); (b) per la popolazione, il vincolo si verifica sul **caso peggiore** delle distribuzioni (`max K` contro `min Q` entro i limiti min/max), non sulla media; (c) AC-819 controlla anche `overlap` (frazione con vicino < 0,3·r0, già calcolata in `metrics.js:21`), riportata come indicatore. La soglia per `overlap` **non** è approvata: si riporta, e l'ARBITER decide se proporla all'Owner. |

#### Robustezza e input (utente o preset)

| # | Vettore | Severità | Sfruttabilità | Hardening |
|---|---------|----------|---------------|-----------|
| D-808 | **Esplosione numerica da massa piccola** (sonda 2). `m_min` > 0 è l'unico vincolo previsto (Q2). Con `m=0,1` e `bondK` massimo il sistema diverge: il fail-fast di AC-803 si attiva, ma solo **dopo** l'esplosione, e una distribuzione con coda vicina al minimo rende il fallimento dipendente dal seed (passa sui seed 1–20, fallisce sui riservati). | High | Medium | `validate` calcola `ω_max·dt` dal caso peggiore (`max bondK`, `max K_ij`, `kRep/r0` e `min m`, con la massa ridotta) e rifiuta oltre un margine dichiarato sotto 2. Il margine è una tolleranza numerica (A5), non una soglia di progetto. |
| D-809 | **Distribuzioni degeneri.** Normale troncata con `sd` molto piccola e media sul bordo, bimodale con mode fuori da `[min, max]`, uniforme con `min = max`: a seconda dell'implementazione (rifiuto o inversa della CDF) si ottiene un ciclo infinito, una divisione `Φ(b)−Φ(a)=0` (verificato: con media 50 su `[1,2]` e `sd=1` il denominatore è 0 in doppia precisione) o una popolazione tutta sul bordo. | Medium | Medium | Campionamento solo per inversa della CDF (niente rifiuto, quindi niente cicli); `validate` rifiuta configurazioni con massa troncata `Φ(b)−Φ(a)` sotto un minimo numerico e mode bimodali fuori dai limiti; i momenti effettivi (AC-825) mostrano la popolazione reale. |
| D-810 | **Preset ostile.** `JSON.parse` in `app.js:200`, poi `validate` copia solo le chiavi note: `__proto__` e campi extra sono già innocui. I nuovi vettori sono la matrice di correlazione (dimensione sbagliata, `NaN`, asimmetrica, quasi singolare) e liste di distribuzioni enormi. | Low | Medium | `validate` controlla dimensione, simmetria, diagonale = 1, finitezza e decomposizione di Cholesky con margine; limite di lunghezza del preset. |
| D-811 | **Carico computazionale.** `metrics.js:22–33` ha un ciclo O(N²) (vicino più prossimo). Se il rilevatore lo usa a 4 Hz, con N=4000 sono ~64 milioni di distanze al secondo: la UI rallenta, il motore perde tempo (`lostTime`) e i run interattivi diventano non deterministici nel numero di sub-step. Già nota la configurazione patologica `count=4000, rc=8` su campo 20×12 (ciclo 007). | Medium | Medium | Rilevatore e indicatori usano la griglia (O(N)); il runner è a passo fisso e non dipende dal tempo reale; il benchmark N=1000 di V2.4 registra il tempo per osservazione. |

#### Integrità delle prove

| # | Vettore | Severità | Sfruttabilità | Hardening |
|---|---------|----------|---------------|-----------|
| D-812 | **Energia nascosta dentro conti dichiarati.** Con i conti indipendenti di F-902, un contributo non fisico (es. l'attuatore S3, che accorcia `rest` e **aumenta** l'energia elastica: `engine.js:142`; o un futuro ciclo interno di M3) può essere registrato in un conto "sorgente" generico: V0 passa, ma l'energia arriva da una regola non dichiarata. | Medium | Medium | Ogni conto in entrata ha un nome legato a **una** regola del codice; il report V0 elenca i conti e i rispettivi totali; un conto non dichiarato nel registro dei conti fa fallire il test. La regola S3 ha il proprio conto "attuatore". |
| D-813 | **Test che non possono fallire.** I test di AC-801 (hash generato dallo stato), V1.3 (rilevatore acceso/spento) e del registro sono tutti verdi anche se la funzione sotto test è vuota (es. hash costante → "ogni mutazione cambia l'hash" fallirebbe, ma V1.3 "hash uguali" passerebbe sempre). | Medium | Medium | Ogni test di uguaglianza ha un **controllo positivo** gemello: V1.3 è accompagnato da un test in cui il rilevatore scrive di proposito nello stato e l'hash cambia; il registro ha il test di energia iniettata (F-902); la traslazione dei contatori (D-804) ha una variante con una regola che legge un contatore, che deve fallire. |
| D-814 | **Differenze tra Node ed Edge.** La popolazione usa `log`/`exp`. V8 usa una propria implementazione di `Math.exp/log` (port di fdlibm), quindi in pratica i risultati coincidono, ma non è garantito fra versioni. Se differiscono, il self-test del browser e il runner Node avrebbero hash diversi e nessuno se ne accorgerebbe. | Low | Low | Il self-test di Edge calcola l'hash della popolazione dei seed 1–3 e lo confronta con un valore registrato dal runner Node; in caso di differenza, fallisce con messaggio. |

### Fault tolerance assessment

- **NaN o esplosione a run in corso:** oggi `advance` si ferma (`engine.js:256`) e `metrics` dice
  `ERROR`, ma i contatori (età, cooldown, registro) restano in uno stato parziale. Con AC-803 il
  run deve fermarsi e il **report** deve registrare il seed, lo step e il campo, senza salvare
  metriche successive. Il ripristino è il reset: accettabile per un laboratorio.
- **Rilevatore che lancia un'eccezione:** il rilevatore non deve poter fermare il motore né
  alterarlo (V1.3). Va eseguito in `try/catch` lato app con stato di rilevatore "non
  disponibile" visibile; nel runner l'eccezione fa fallire il run.
- **Interruzione del runner a metà dei seed riservati:** con report append-only (D-805) i run
  parziali restano archiviati; la ripresa riparte dai seed mancanti senza rieseguire quelli
  conclusi.
- **Preset corrotto in `localStorage`:** già passa da `validate`; con lo schema v2 la migrazione
  deve rifiutare (non riempire) una sezione `population` malformata e mostrare l'elenco.

### Abuse scenarios

1. **Il tuner di M5** rende la temperatura oscillante con un ciclo di stress e regola una sola
   saturazione del rilevatore: ottiene "F→T→A→W" con un singolo grado di libertà. Bloccato da
   D-802 e D-803.
2. **Lo stesso tuner** introduce un campo di flusso "ambientale" costante per far comparire
   l'Aria. Bloccato da D-801(b).
3. **Un orologio da contatore:** una regola "rompi tutti i legami ogni 600 formazioni" produce
   un ciclo regolare da ~20 s e supera V1.2 e V1.4. Bloccato da D-804.
4. **Rieseguire V2.2 sui riservati** finché passa, sovrascrivendo i report. Bloccato da D-805.
5. **L'Owner** imposta una massa minima bassa e una deviazione alta: i seed di taratura passano,
   un seed riservato esplode. Bloccato da D-808.
6. **L'Owner** carica un preset con `kRep = 0`: metà delle particelle collassa e la scena sembra
   "Terra". Riprodotto oggi; bloccato da D-807.

### Verdict

**SURVIVES adversarial review:** conditionally.

**Conditions** (da implementare nello Step 7, senza nuove soglie):
- D-801 (V2.2 Aria anche senza campo; campo vietato o marcato nel modo emergente);
- D-802 (test di ablazione e controllo negativo a un grado di libertà);
- D-803 (hash di congelamento su config **e** sorgenti del rilevatore);
- D-804 (test di traslazione di tutti i contatori monotoni);
- D-805 (report append-only e indice dei run riservati con escalation);
- D-807 (vincolo anti-collasso senza eccezione e sul caso peggiore; `overlap` riportato);
- D-808 (verifica di stabilità sul caso peggiore di massa e rigidità);
- D-813 (controllo positivo gemello per ogni test di uguaglianza).
D-806, D-809…D-812 e D-814 sono hardening Medium/Low: il BUILDER li implementa o li rinvia con
motivazione.

**Remaining risk (after hardening):** (1) un rilevatore che supera V2 su un Regista con un'Aria
"senza campo" più debole potrebbe essere comunque troppo indulgente con un oscillatore collettivo
ben costruito in M5: lo scoprirà V5/V6 con i modelli nulli, non questo ciclo. (2) La soglia per
il collasso locale (`overlap`) non è approvata: finché l'Owner non la fissa, il collasso locale
è riportato ma non blocca. (3) Il laboratorio non ha difese contro chi modifica i test stessi; la
mitigazione è di processo: modifiche a `detector.test.mjs`, `emergence.test.mjs` e al registro dei
conti nei cicli M3–M5 vanno segnalate nello Step 1 di quel ciclo.

**Check di diversità cognitiva:** questo step non riformula lo Step 5. Il CRITIC ha analizzato
la correttezza; il DESTROYER ha cercato verdi falsi e ha trovato vettori nuovi (campo imposto in
Aria, ciclo a un grado di libertà, congelamento aggirabile tramite codice, contatori monotoni come
orologio, seed riservati sovrascrivibili, eccezione `kRep=0` riprodotta, instabilità da massa
piccola). Gli Step 3–6 non hanno riformulazioni da ripetere prima dello Step 7.

**Prerequisito dello Step 7 (dallo Step 1):** la matrice di validazione va aggiornata con le righe
V0, V1, V2 **prima** dello Step 7.

**Next step:** Step 7 — BUILDER. Piano e implementazione di M0 → popolazione e massa (ordine
EXPLORER/F-907) → M1 con congelamento → Esperimenti A/F, con risposta esplicita a F-901…F-923 e
D-801…D-814 e Self-Test Log.

## Step 7 — Builder

[BUILDER]: Ho letto gli Step 1–6 (incluse le due passate del CRITIC), il documento di convergenza
§5.2/§5.3/§7.1, la matrice di validazione e il codice coinvolto. Il deliverable di questo Step è
una **specifica costruibile**, ordinata per milestone, con interfacce e test assegnati; il codice
verrà prodotto eseguendo i task in sessioni successive secondo il modello a fette di tempo. Ho
eseguito la baseline e due sonde (Self-Test Log sotto). Resto nello step: non inizio lo Step 8,
non chiudo il ciclo, non committo.

**Confidence:** Medium. Alta sulla struttura (segue il documento approvato e risolve i finding);
media sulla fattibilità del gate V0.4 (F-901/F-902) e di V2.2 a 5 s (F-904), che dipendono da
misure non ancora eseguite.

**Assumptions:**
- B1. Si modifica solo `lab/`, `docs/particle-elements/` e `.swhouse/`. Nessuna modifica a `src/`,
  `site/`, `transiti.html`, `vendor/`, `tests/`, `tools/` della radice (vincolo Step 1).
- B2. Le soglie approvate (O-1, §7.1) non si toccano. Il significato di una soglia ambigua si
  fissa e si **registra** (matrice + report), non si cambia (F-903, F-911).
- B3. Le correzioni M0 possono cambiare i numeri del Regista: AC-824 chiede che funzioni, non che
  resti identico bit per bit.

### Unresolved issues (dichiarati prima di procedere)

1. **Codice non ancora scritto.** Questo Step produce la specifica e l'ordine di costruzione; il
   codice M0–M2 è il lavoro delle sessioni successive. Rischio: senza esecuzione, le stime di
   costo restano stime. Mitigazione: i task sono auto-contenuti e verificabili uno per uno; i
   prerequisiti del gate (baseline verde) sono già osservati.
2. **V0.4 (residuo < 2%) può essere irraggiungibile per l'integratore** (F-801/F-901). Il task
   M0-06 misura l'errore d'integrazione *prima* di attribuire un residuo alla fisica. Se anche
   l'errore separato resta > 2%, è **escalation all'Owner** (il significato del 2% va ridefinito),
   non una tolleranza nascosta.
3. **V2.2 a 5 s per fase** (F-802/F-904): il plateau utile di 1 s con `transition=4` può essere
   troppo corto. Il task M1-01 fissa transizione e definizione di "lontano dalle transizioni" prima
   del run e verifica con criteri fisici sui seed 1–20; se il Regista non raggiunge un regime,
   escalation.
4. **Latenza del rilevatore contro V3** (F-906 appendice): se la latenza mediana supera ~2 s, la
   stabilità di 3 s di V3 diventa irraggiungibile con fasi da 5 s. Da misurare prima del
   congelamento; conflitto fra O-3 e V3 → Owner.
5. **Collasso locale (`overlap`)** (D-807): manca una soglia approvata. Si riporta; la soglia è
   proposta all'Owner, non auto-approvata.
6. **Esiti dell'ottimizzazione (Step 8) e validazione umana** (P5/P7/P8 già `PENDING_HUMAN`): non
   risolvibili qui.

### Responses to Critic findings (Step 5, prima passata F-801…F-814)

| Finding | Resolution |
|---------|-----------|
| F-801 errore dell'integratore può far fallire il 2% | **Mitigato.** Task M0-06: conto "errore d'integrazione" separato (lavoro conservativo `ΣF·Δx` vs `ΔU`) e test di convergenza a `dt` e `dt/2`. Non cambio l'integratore ora (l'attuale è già simplettico; l'alternativa velocity-Verlet è ammessa solo se la misura lo richiede). |
| F-802 Regista a 5 s: 1 s di plateau | **Mitigato.** Task M1-01: transizione e "finestra valida" fissate per iscritto **prima** del run, verifica fisica sui seed 1–20, escalation se un regime non è raggiunto. |
| F-803 validato solo su omogenee; `susc` non è omogeneo | **Risolto.** Ordine di costruzione: popolazione e massa (M2 senza esperimenti) **prima** del congelamento. `susc` (engine.js:77) diventa una proprietà esplicita della popolazione; il modello C del Regista conserva il comportamento attuale via quella proprietà, dichiarato. V2.2 su popolazione omogenea **e** eterogenea. |
| F-804 Aria coerente per campo esterno | **Mitigato.** `detector-config.json` definisce coerenza dei vicini rispetto alla **velocità media locale** e mobilità dei cluster rispetto al moto di fondo; V2.2 riportato anche sulle finestre Aria con `flow=0`. |
| F-805 indicatori incompatibili con finestra di 1 s | **Risolto.** Persistenza con orizzonte ≤ 1 s (derivato da §7.1, registrato) e pendenza dello stress sui substep accumulati, non sui 4 campioni. |
| F-806 registro riflessivo non vede `index`/`adj`/annidati | **Risolto.** Il registro dei campi dichiara forma (piatto/annidato/derivato) e lunghezza viva; `index`/`adj` sono derivati e si verificano per coerenza; il cooldown come tempo residuo entra nell'hash. |
| F-807 dipendenze da `engine.phase` (7 call-site) | **Risolto come task.** M0-08: censimento (`app.js:115/173/260`, `engine.js:265`, `render/export.js:26`, `tools/trace.mjs:7`, `tests/sim.test.mjs:93`) e correzione nello stesso commit; `metrics()` non restituisce più `phase`. `tune.mjs`/`relations.mjs` → decisione A-018. |
| F-808 il renderer colora con la fase | **Risolto.** Modo emergente: colore da grandezze fisiche (velocità, grado, stress); la fase stimata solo nella vista "Fasi" disattivabile (AC-826). |
| F-809 tre "modi" sovrapposti | **Risolto.** Un solo selettore "Emergente/Regista". I modelli A/B/C diventano preset del Regista (C) o vengono ritirati (A/B); la migrazione v1→v2 segnala la scelta (AC-827). |
| F-810 lavoro della regia nel registro | **Risolto.** Conto "regia" separato = `U(k_nuovo) − U(k_vecchio)` a posizioni fisse; V0 sul Regista vale solo se il residuo **dopo** questo conto è < 2%. |
| F-811 denominatore del residuo diluito dai flussi | **Risolto.** Denominatore = energia meccanica media della finestra (con minimo assoluto); i flussi sono conti separati. Registrato nella matrice. |
| F-812 momenti "generati" ambigui | **Risolto.** Il pannello distingue "μ, σ della genitrice", momenti teorici della troncata e momenti **effettivi**; AC-817 confronta effettivi e teorici; AC-818 usa correlazioni di rango. |
| F-813 matrice 6×6 difficile da rendere valida in UI | **Risolto.** In UI solo le coppie richieste (`β–a`, `σ–q`); la matrice completa via preset JSON, validata da `Params.validate`. |
| F-814 limite `kk ≤ 0,6·kRep` applicato in silenzio | **Risolto.** AC-819: contatore del limite aggiunto anche nel percorso del Regista. |

### Responses to Critic findings (Step 5, appendice F-901…F-923)

| Finding | Resolution |
|---------|-----------|
| F-901 AC-804 fallisce per l'integratore (misurato) | **Mitigato.** M0-06 come F-801: conto separato + convergenza in `dt` + test di energia iniettata che deve fallire. |
| F-902 gate tautologico (conti definiti per differenza) | **Risolto.** Ogni conto ha una formula **indipendente** dal residuo (es. dissipazione `Σγ·m·v²·dt`; rumore `Σm·v·ξ + ½m·ξ²`); test di energia iniettata di proposito. |
| F-903 denominatore del residuo (flussi) | **Risolto.** Come F-811: energia meccanica media, minimo assoluto, registrato. |
| F-904 Regista a 5 s non è verità netta | **Mitigato.** Come F-802 (M1-01). |
| F-905 finestra 1 s / persistenza 2 s | **Risolto.** Come F-805. |
| F-906 latenza congelata vs V3 | **Mitigato.** M1-05: misura della latenza su 101–130, registrata accanto all'hash; escalation se mediana > ~2 s. |
| F-907 trasferimento omogeneo → eterogeneo | **Risolto.** M2 (popolazione+massa) **prima** del congelamento; V2.2 su entrambe le popolazioni. |
| F-908 `T_ref` dipendente dal rumore | **Risolto.** `T_ref` da scala **meccanica** (profondità della buca di coppia con valori medi della popolazione), identica nei due modi; test: due config che differiscono solo per il rumore danno la stessa normalizzazione. |
| F-909 `tick` è un orologio | **Risolto.** M0-03: `tick` solo come argomento di `PE.Rng.*`; test statico + D-804. |
| F-910 rumore indipendente dalla massa | **Risolto.** Rumore come fluttuazione-dissipazione `√(2γ·m·T)/m` oppure scelta dichiarata; test di equipartizione entro 3 errori standard. |
| F-911 forze combinate e `rest` dei legami | **Risolto.** `rest` alla nascita = distanza attuale `d` (nessuna energia iniettata); potenziale calcolato con il limite `K_ij ≤ 0,6·Q_ij` applicato; `validate` impone `max(ρ_i) ≤ rc`. |
| F-912 hash quantizzato (round 1e6) | **Risolto.** Hash sui bit esatti (`Uint32Array` sul buffer `Float64Array`); il test AC-801 muta di 1 ulp. |
| F-913 lavoro della regia (bassa) | **Risolto.** Come F-810. |
| F-914 correlazione Pearson vs rango | **Risolto.** Input dichiarato come correlazione di rango; conversione `ρ_s = (6/π)·asin(ρ/2)`; il pannello mostra quella effettiva. |
| F-915/F-916 Approach B (due motori) | **Rifiutato.** Un solo motore (Approach A). |
| F-917 separabilità come diagnosi | **Adottato** come diagnosi non-gate sui seed 1–20 (task M1-02). |
| F-918 surrogati a fase casuale | **Rinviato.** Costo > valore; coperto da V2.3 (M1-02 solo blocco-permutazione se resta economico). |
| F-919 Alt.2 con nuovo integratore (BAOAB) | **Rinviato.** Si prende solo la parte utile: substep a operatori con conti nominati, **senza** cambiare l'integratore. |
| F-920 Alt.2 tautologica | **Risolto.** Come F-902. |
| F-921 Alt.3 come modello | **Rifiutato** (contraddice AC-817/818); rimandato a M4 come generatore di preset. |
| F-922 Alt.4 stati stazionari più facili di V2.2 | **Risolto.** Solo come controllo aggiuntivo per Fuoco/Aria, non al posto di V2.2. |
| F-923 etichettatura manuale dell'Owner | **Rinviato.** Costo sproporzionato ora; si riapre solo se V2.2 fallisce e il dubbio è sul Regista. |
| Q3 (modalità a run in corso, rigenerazione con legami, slider in emergente) | **Risolto.** Cambio modalità → reset esplicito o congelamento dei globali registrato; rigenerazione → azzera i legami; modifica dei globali in emergente → consentita ma il run è marcato "parametri modificati a t=…" e V1 lo rifiuta. |
| Q5(d) preset v1 in emergente cambia comportamento | **Risolto.** L'avviso di AC-827 elenca anche che la popolazione è eterogenea per default. |

### Responses to Destroyer findings (Step 6, D-801…D-814)

| Finding | Resolution |
|---------|-----------|
| D-801 Aria riconosciuta dal campo imposto | **Risolto.** V2.2 anche sulle finestre Aria con `flow=0` (fissato prima del run); `flow` vietato o marcato nel modo emergente ed escluso da V3–V6. |
| D-802 ciclo a un grado di libertà | **Risolto.** `detector.test.mjs`: test di ablazione + controllo negativo a un solo grado di libertà (soglie V2.3). |
| D-803 congelamento aggirabile via codice | **Risolto.** Hash di congelamento su config **e** sorgenti (`detector.js`, `grammar.js`, indicatore); test statico che vieta letterali numerici fuori dall'elenco dichiarato. |
| D-804 contatori monotoni come orologio | **Risolto.** Test dinamico di traslazione di tutti i contatori (`tick`, `formed`, `broken`, `brokenByCause`, `safety.*`); RNG a stato salvato o traslato insieme. |
| D-805 seed riservati sovrascrivibili | **Risolto.** Report append-only in `evidence-008/` (nome = data + hash di config/codice/rilevatore); indice dei run riservati; secondo run riservato con hash diverso → escalation. |
| D-806 artefatti di bordo nella mappa locale | **Mitigato.** Fixture V2.1 con pareti; statistiche locali separate bordo/interno; indicatori globali calcolati escludendo la fascia `wallMargin` o dichiarando l'inclusione. |
| D-807 collasso a coppie invisibile (riprodotto) | **Risolto.** `validate` impone `kAtt < 0,6·kRep` senza l'eccezione `kRep>0` e sul **caso peggiore** delle distribuzioni; AC-819 riporta anche `overlap` (soglia all'Owner). |
| D-808 esplosione numerica da massa piccola (riprodotto) | **Risolto.** `validate` calcola `ω_max·dt` dal caso peggiore (max `bondK`/`K_ij`/`kRep`, min `m`) e rifiuta oltre un margine dichiarato sotto 2 (tolleranza numerica, A5). |
| D-809 distribuzioni degeneri | **Risolto.** Campionamento per inversa della CDF (niente rifiuto); `validate` rifiuta massa troncata `Φ(b)−Φ(a)` sotto un minimo numerico e mode bimodali fuori dai limiti; momenti effettivi mostrati. |
| D-810 preset ostile (matrice) | **Risolto.** `validate` controlla dimensione, simmetria, diagonale = 1, finitezza, Cholesky con margine; limite di lunghezza del preset. |
| D-811 carico computazionale (O(N²)) | **Risolto.** Rilevatore/indicatori su griglia O(N); runner a passo fisso; benchmark N=1000 registrato (V2.4). |
| D-812 energia nascosta in conti dichiarati | **Risolto.** Ogni conto in entrata legato a **una** regola; report V0 elenca conti e totali; conto non dichiarato → test fallisce; S3 ha il proprio conto "attuatore". |
| D-813 test che non possono fallire | **Risolto.** Controllo positivo gemello per ogni test di uguaglianza (V1.3 con scrittura volontaria; registro con energia iniettata; traslazione contatori con una regola che li legge). |
| D-814 differenze Node/Edge su `log`/`exp` | **Mitigato.** Il self-test di Edge confronta l'hash della popolazione dei seed 1–3 con il valore registrato dal runner Node. |

### Implementation plan

Ordine (dal documento §6, riordinato per F-803/F-907): **M0 → popolazione + massa (M2 senza
esperimenti) → M1 con congelamento → esperimenti A/F.** Il rilevatore si congela **dopo** che la
popolazione eterogenea esiste, così V2.2 copre lo stato che M5 osserverà.

Nuovi file in `lab/src/sim/` (dal §327–333 del documento): `mathdet.js`, `population.js`,
`ledger.js`, `regista.js` (ex `phase.js` ridotto), `detector.js`, `grammar.js`,
`detector-config.json`; estesi: `params.js`, `forces.js`, `bonds.js`, `engine.js`, `metrics.js`;
nuovi test `lab/tests/detector.test.mjs`, `lab/tests/emergence.test.mjs`; runner
`lab/tools/validate.mjs`.

**M0 — Fondamenta di verifica**

| Task | Contenuto | Verifica |
|------|-----------|----------|
| M0-01 | Registro dei campi di stato (forma e lunghezza viva) per engine, bonds, popolazione | test per riflessione: ogni array tipizzato è registrato; `index`/`adj` verificati per coerenza (F-806) |
| M0-02 | Hash sui bit esatti (`Uint32Array` sul buffer); mutazione di ogni campo, 1 ulp | AC-801 (F-912) |
| M0-03 | `tick` salvato nello stato; rumore indicizzato da `tick`; cooldown come **tempo residuo**; campo di flusso con fase propria nello stato; sorteggio formazione indicizzato da coppia non ordinata + contatore di stato | AC-807; test traslazione contatori (D-804) |
| M0-04 | Swap-remove dei legami con elenco unico dei campi | AC-802 |
| M0-05 | Fail-fast: valore non finito in qualunque campo/indicatore → errore visibile, runner codice ≠ 0; nessuna sostituzione con 0/null | AC-803 |
| M0-06 | `ledger.js`: conti nominati e **indipendenti** (cinetica, molle, coppia, pareti; entrate: rumore, nascita legami, regia, attuatore; uscite: smorzamento, smorzatore molle, `VMAX`, bordi, rottura); conto "errore d'integrazione" separato; denominatore = energia meccanica media | AC-804; test convergenza `dt`/`dt:2`, energia iniettata (F-901/F-902) |
| M0-07 | Eliminazione dell'impulso fisso alla rottura; `bondK = 0` non salta età/strain/rottura | AC-806; AC-804 |
| M0-08 | Censimento e correzione dei 7 call-site di `engine.phase`; `metrics()` senza `phase`; rimozione dell'adaptive | AC-808; AC-824 (F-807) |
| M0-09 | `Params.validate`: `kAtt < 0,6·kRep` senza eccezione e sul caso peggiore; `ω_max·dt` sotto 2; `rForm ≤ rc`; ordine senza duplicati; `#selftest&t=` limitato | AC-808 (D-807/D-808) |
| M0-10 | Quantità di moto conservata in isolamento | AC-805 |
| M0-11 | `admin`: report append-only + indice run riservati (base per D-805) | test: rifiuto di sovrascrittura |

**M2a — Popolazione e massa (prima del congelamento)**

| Task | Contenuto | Verifica |
|------|-----------|----------|
| M2a-01 | `mathdet.js`: normale inversa, troncamento, Cholesky deterministici | test di riproducibilità (nessun `Math.random`) |
| M2a-02 | `population.js`: SoA (`m`, `att`, `rep`, `rad`, `bondProp`, `breakThr`) da normali troncate/uniformi/bimodali + copula gaussiana; seed da canali RNG dedicati; momenti effettivi | AC-817; AC-821 (CV ≥ 0,1; sd = 0 ⇒ identici) |
| M2a-03 | Correlazioni di rango: conversione `ρ_s = (6/π)·asin(ρ/2)`; validazione matrice (dimensione, simmetria, diagonale, Cholesky) | AC-818 (D-809/D-810; F-914) |
| M2a-04 | `forces.js`: forze di coppia con coefficienti combinati `Q_ij=(q_i+q_j)/2`, `K_ij=√(a_i a_j)`, `ρ_ij=min(ρ_i,ρ_j)`, limite `K_ij ≤ 0,6·Q_ij` contato; potenziale coerente | AC-819; `F_ij = −F_ji`; `overlap` riportato |
| M2a-05 | `engine.js`: `a = F/m`; rumore come fluttuazione-dissipazione; `rest` alla nascita = distanza attuale; nessun aumento arbitrario di massa | AC-820; equipartizione (F-910; F-911) |
| M2a-06 | Statistiche locali sulla griglia (O(N)); separazione bordo/interno | D-806; D-811 |
| M2a-07 | `Params` schema v2: sezione `population`, `correlations`, `mode`; migrazione v1→v2 con elenco dei default applicati | AC-827; F-809 (modelli A/B/C → preset o rimozione) |

**M1 — Rilevatore, congelamento**

| Task | Contenuto | Verifica |
|------|-----------|----------|
| M1-01 | `regista.js` esterno che chiama `setGlobals()`; transizione e "finestra valida" fissate per iscritto **prima** del run; verifica fisica sul Regista a 5 s (seed 1–20) | F-802/F-904 (escalation se fallisce) |
| M1-02 | Diagnosi di separabilità spazio-indicatori (k-medie) sui seed 1–20, solo plateau | F-917; non-gate |
| M1-03 | `detector.js`: finestra 1 s, campionamento 0,25 s, ingressi 1 s dopo; indicatori §5.2 con scale fisiche **fisse** (`T_ref` meccanica); coerenza rispetto al moto medio locale; persistenza ≤ 1 s; pendenza sui substep | AC-810; F-804/F-805/F-908 |
| M1-04 | `detector-config.json` + isteresi + `grammar.js` (estrattore sequenza, salti/regressioni come errore) + classificazione locale `4·r0`/cluster | AC-816 |
| M1-05 | Fixture V2.1 (sequenze analitiche, con pareti) + ablazione | AC-811; D-802/D-806 |
| M1-06 | V2.2 su 101–130 (omogenea **e** eterogenea; anche Aria `flow=0`); misura della latenza | AC-812; D-801; F-906/F-907 |
| M1-07 | V2.3 (gas, reticolo, un grado di libertà) e V2.4 (±10%, N=500/1000) | AC-813/AC-814; D-802 |
| M1-08 | Congelamento: hash di config **e** sorgenti; registrazione in matrice; append-only | AC-815; D-803/D-805 |
| M1-09 | `tools/validate.mjs`: runner V0/V2, report JSON+Markdown in `evidence-008/`, codice ≠ 0 su non-finito; confronto hash popolazione Node/Edge | AC-828; D-814 |

**M2b — Esperimenti (dopo il congelamento)**

| Task | Contenuto | Verifica |
|------|-----------|----------|
| M2b-01 | Modo emergente: `setGlobals()` assente dopo l'avvio; V1.1 (hash globali costanti), V1.2 (ripresa), V1.3 (isolamento + gemello positivo), V1.4 (statico), V1.5 (CV) | AC-822; AC-809; AC-821 |
| M2b-02 | UI: pannello distribuzioni (configurati vs effettivi, istogramma, rigenera), badge modalità/fase, vista "Fasi"; applicazione transazionale con messaggio persistente | AC-825/AC-826/AC-827 |
| M2b-03 | Esperimenti A (omogenea, gaussiana, bimodale) e F parziale su seed 1–20; report con appartenenze del rilevatore congelato; nessuna soglia di "ricchezza" | AC-823 |
| M2b-04 | Non regressione: Regista funzionante; suite verdi (numero solo crescente); NRC A-016/A-017; A-018 mantenuto per il Regista o sostituito con motivazione | AC-824 |

### Self-Test Log

| Component | Test method | Actual output | Result |
|---|---|---|---|
| Baseline `lab/` (stato di partenza) | `node lab/tests/sim.test.mjs` | `26 PASS / 0 FAIL` | PASS |
| Baseline `lab/` | `node lab/tests/params.test.mjs` | `13 PASS / 0 FAIL` | PASS |
| Baseline `lab/` | `node lab/tests/static.test.mjs` | `4 PASS / 0 FAIL` | PASS |
| Correttezza della spec M0-09 (anti-collasso) | sonde Step 6: `kRep=0,kAtt=60` | `validate ok=true`, `overlap=0.536` → la correzione è necessaria | PASS (confermato il difetto) |
| Correttezza della spec M0-09 (stabilità massa) | calcolo `ω·dt` (`bondK=3600,m=0.1`) | `ω·dt=2.24 > 2` → la correzione è necessaria | PASS (confermato il difetto) |
| Errore d'integrazione (premessa di M0-06) | misura molla singola, `dt=1/120` | 3,9% / 6,9% / 9,1% per `bondK` 40/120/200 agli estremi finestra | PASS (confermato: conto separato necessario) |
| Codice M0–M2 | — | **SKIPPED in questa sessione** | SKIPPED |

**Motivo dello SKIP e rischio:** questo ciclo copre tre milestone; produrre tutto il codice in una
sessione non è realistico e produrrebbe codice non verificato. Il rischio è che la spec non venga
eseguita: mitigato dall'ordine auto-contenuto dei task e dalla baseline verde osservata, che
consente di eseguire ciascun task con il proprio test prima di passare al successivo.

### Open questions for Owner

1. **V0.4 (residuo < 2%)**: se l'errore d'integrazione separato (M0-06) resta > 2%, il significato
   della soglia va ridefinito (es. esclusione esplicita dell'errore numerico). Non la cambio in
   silenzio.
2. **V2.2 a 5 s**: se il Regista non raggiunge ogni regime nel plateau utile, serve una decisione
   (Regista più lento come controllo aggiuntivo, con prova separata della latenza).
3. **Collasso locale (`overlap`)**: proporre una soglia approvata per AC-819, o mantenerla come
   solo indicatore riportato.
4. **Suggerimento algoritmo genetico** (Owner, registrato in
   `memory/decisions/2026-11-29-cycle-008-owner-genetic-search-suggestion.md`): pertinente a M5,
   fuori da O-5; richiede vincoli sui seed e sui modelli nulli.

**Next step:** Step 8 — OPTIMIZER. Cercare, nella specifica M0–M2, i punti in cui è possibile
ridurre costo o rischio senza toccare i criteri approvati — in particolare la misura dell'errore
d'integrazione (M0-06), la latenza del rilevatore (M1-03) e il costo delle statistiche locali
(M2a-06) — e verificare che i task non superino la proporzionalità richiesta dal ciclo.

## Step 8 — Optimizer

[OPTIMIZER]: Ho letto gli Step 1–7 e il codice esistente. Ho contato i moduli e i punti di
contatto del piano Step 7 e ho rimosso tutto ciò che non serve a soddisfare i criteri dello
Step 2. Non ho rimosso **nessun** criterio AC-x e non ho aggiunto funzionalità. Le eliminazioni
riguardano moduli duplicabili, conti sempre a zero e lavoro diagnostico sproporzionato.

**Confidence:** High sui tagli di codice (verificati sul codice esistente); Medium sul taglio del
doppio passo `dt`/`dt:2` (dipende dalla numerosità del caso, non misurata).

**Assumptions:**
- O1. Il costo del ciclo è il numero di **parti mobili** da mantenere, non le righe di un file.
- O2. Un conto del registro sempre a zero nel modo emergente non va mantenuto come ramo attivo.
- O3. Una prova diagnostica che non è un gate si esegue solo se è economica; altrimenti si rinvia.

### Optimization findings

| Element | Issue | Action |
|---------|-------|--------|
| `mathdet.js` (M2a-01) | Contiene solo inversa della normale troncata + Cholesky; nessun altro consumatore | **Fuso** in `population.js` (un modulo, non due) |
| `grammar.js` (M1-04) | Estrae la sequenza dalle stesse appartenenze già prodotte da `detector.js`; ~30 righe | **Fuso** in `detector.js` |
| `detector-config.json` (M1-04) + lettura file | Un file separato da caricare/embeddare nella pagina singola, più il passo di build | **Semplificato**: resta un oggetto **congelato** in un modulo JS (`PE.DetectorConfig`); l'hash di AC-815 si calcola sulla sua serializzazione canonica + sui sorgenti. Un file in meno, stessa garanzia. |
| `phase.js` modalità `adaptive` (`adaptiveAt`/`adaptiveUpdate`, `phase.js:61–77`) | Non è mai chiamata dal motore (difetto ciclo 007); la modalità è rotta | **Rimossa** del tutto (`regista.js` senza adaptive). Già previsto da M0-08; qui si conta la rimozione. |
| Modelli A e B (`engine.js:22–28`, `ambient`) | A/B sono modi quasi-stazionari superati; il Regista conserva solo C | **Rimossi**; restano solo C nel Regista e il modo emergente. Meno rami in `substep`. |
| Conti del registro nel modo emergente (M0-06) | Con pareti assenti, campo e regia spenti, alcuni conti sono **identicamente zero** | **Semplificato**: il registro crea solo i conti attivi per la configurazione corrente; "pareti", "campo", "regia" esistono solo se i rispettivi termini sono attivi. |
| Doppio passo `dt`/`dt:2` (M0-06) | Raddoppia il costo di ogni run V0 anche quando il residuo è ampiamente sotto soglia | **Ottimizzato**: il confronto a `dt:2` si esegue **solo** sulle finestre in cui il residuo supera metà soglia (diagnostica condizionale). Il test di energia iniettata resta sempre attivo perché è la prova anti-tautologia. |
| Statistiche locali (M2a-06) | Celle `4·r0` richiederebbero una seconda griglia oltre a quella a `rc` | **Fuso**: si riusa la griglia a `rc` aggregando celle in blocchi di `4·r0` (l'aggregazione è una somma di conteggi già disponibili). Nessuna seconda struttura. |
| Nearest-neighbour O(N²) (`metrics.js:22–33`) | Invocato solo al campionamento, ma il rilevatore campiona a 4 Hz con N fino a 1000 | **Semplificato**: il minimo/medio vicino si stima dalla griglia a `rc` (già costruita in M2a-06), non con il doppio ciclo. |
| M1-02 diagnosi di separabilità (k-medie) | Diagnostica non-gate; k-medie da scrivere e mantenere | **Declassata a opzionale** (eseguita solo se, prima del congelamento, V2.2 mostra confusione Fuoco↔Aria alta). Non è un task obbligatorio. |
| M1-05 "un grado di libertà" + M1-07 V2.3 | Due fixtures negative separate | **Tenute** entrambe: sono prove anti-verde-falso (D-802) e costano poco; la fusione ridurrebbe la copertura. |
| `tools/validate.mjs` report append-only (D-805) | Sembra richiedere un modulo | **Semplificato**: è una funzione che scrive un file con nome univoco e rifiuta se esiste; nessun modulo nuovo. |
| M2a-07 sezione `mode` in Params v2 | "Emergente/Regista" è già deducibile dalla presenza di `schedule` attivo | **Semplificato**: `mode` derivato da `schedule.mode === 'none'|'timeline'`; un campo in meno da migrare e validare. |

**Conto delle parti mobili:** moduli nuovi da 7 (`mathdet`, `population`, `ledger`, `regista`,
`detector`, `grammar`, `detector-config.json`) a **4** (`population` include mathdet; `regista`
è `phase.js` ridotto esistente; `detector` include grammar e config; `ledger` resta separato
perché è il cuore di V0). Task obbligatori invariati nel numero; M1-02 diventa opzionale.

### Revised proposal

Il piano è quello dello Step 7 con queste sostituzioni (i task restano, cambia il contenuto):

- **M0-01 + M0-02 → un solo task** (il registro dei campi e l'hash bit-esatto condividono la
  stessa enumerazione): "M0-01 Registro dei campi + hash bit-esatto".
- **M0-06**: registro a conti **attivi per configurazione**; confronto `dt:2` condizionale;
  energia iniettata sempre attiva.
- **M0-08**: include la rimozione definitiva di `adaptive` e dei modelli A/B.
- **M1-02**: da task a "diagnostica opzionale, attivata su condizione".
- **M1-04**: `detector.js` incorpora `grammar` e `PE.DetectorConfig`; niente `detector-config.json`
  separato; congelamento = hash di serializzazione canonica + sorgenti.
- **M2a-01**: eliminato come task a sé (assorbito in M2a-02).
- **M2a-06**: statistiche locali per aggregazione della griglia `rc`; nessuna seconda griglia.
- **M2a-07**: `mode` derivato, non memorizzato.

Elenco task risultante (obbligatori): M0-01, M0-03…M0-11 (10 task), M2a-02…M2a-07 (6 task),
M1-01, M1-03…M1-09 (8 task), M2b-01…M2b-04 (4 task). Totale **28 task obbligatori**, più 1
opzionale (M1-02). Nessun AC dello Step 2 cambia: i test di ogni AC restano dove erano.

### What was preserved and why

- **`ledger.js` separato** (non fuso in `engine.js`): è l'unico modulo che il DESTROYER e il
  CRITIC hanno chiesto di rendere verificabile da solo (D-812, F-902); fonderlo nasconderebbe i
  conti nel motore.
- **Le due fixtures negative** (M1-05, M1-07): sono la difesa contro il ciclo a un grado di
  libertà (D-802), il vettore di verde falso più sfruttabile.
- **Il test di traslazione dei contatori** (M0-03): non condensabile con V1.2 senza perdere il
  caso D-804.
- **`overlap` riportato** (M2a-04): non è una soglia e non blocca, ma rimuoverlo toglierebbe
  l'unico indicatore del collasso locale che il DESTROYER ha riprodotto.
- **V2.2 su popolazione omogenea ed eterogenea**: è lo stesso codice con `sd=0`; non è costo
  doppio, è una seconda configurazione. Rimuoverla riaprirebbe F-907.
- **Nessun criterio AC-823 (Esperimenti A/F)** è stato ridotto, benché "Should": è il punto in
  cui l'Owner giudica, e toccarlo sarebbe una decisione del PO, non dell'OPTIMIZER.

**Next step:** Step 9 — SCIENTIST. Verificare la specifica ottimizzata: eseguire i controlli
oggi possibili (baseline, sonde, coerenza dei task con gli AC), dichiarare lo stato di ogni target
V0/V1/V2 della matrice (planned/partial/verified), la copertura NRC Type-A e i limiti noti. Non
verificare il codice M0–M2, che non esiste ancora: dichiararlo esplicitamente.

## Step 9 — Scientist

[SCIENTIST]: Ho letto gli Step 1–8 e ho eseguito le verifiche **oggi possibili**. Il contenuto di
questo ciclo è una **specifica**, non codice: le affermazioni verificabili sono quelle sulla
*stato di partenza* e sulle *premesse* dei finding; le affermazioni sul comportamento di M0–M2
non hanno ancora evidenza e lo dichiaro. Ho usato benchmark (suite), misura (sonde numeriche),
ispezione logica (coerenza task↔AC) e ho provato la verifica in browser, che è fallita
(riportato sotto, non nascosto).

**Confidence:** High su "lo stato di partenza è verde e i due difetti esistono"; Low su
"la specifica produrrà i gate V0/V2" (non eseguibile senza codice).

**Assumptions:**
- S1. Il ciclo **non ha ancora modificato** `lab/src/**`: gli Step 7–8 hanno prodotto solo testo in
  `.swhouse/` e `docs/`. Verificato: nessun file sotto `lab/src/` è stato toccato in questa sessione.
- S2. Di conseguenza i NRC Type-A del percorso `lab/` **non possono** essere regrediti; eseguirli
  conferma la baseline, non un cambiamento.
- S3. Le soglie usate nei controlli sono quelle approvate (O-1, §7.1); non ne introduco.

### NRC Type-A (dichiarazione richiesta)

**NRC Type-A: 6/6 eseguiti PASS; 12 non eseguiti in questa sessione** (elencati sotto, tutti sul
percorso PoC/site o dipendenti da un browser headless che qui non ha prodotto output). Nessun
modulo di quei percorsi è stato modificato dal ciclo 008 (vincolo B1 dello Step 7), quindi la
mancata esecuzione **non** copre una regressione possibile: copre solo la ri-conferma di item già
`VERIFIED` in cicli precedenti.

| Item | Comando | Esito osservato | Stato |
|---|---|---|---|
| A-001 core | `node tests/core.test.mjs` | `36 PASS / 0 FAIL` | PASS |
| A-002 ephemeris | `node tests/ephemeris.test.mjs` | `6 PASS / 0 FAIL` | PASS |
| A-003 static (PoC) | `node tests/static.test.mjs` | `9 PASS / 0 FAIL` | PASS |
| A-013 natal | `node tests/natal.test.mjs` | `46 PASS / 0 FAIL` (peso client 86,0 KiB ≤ 150) | PASS |
| A-014 site | `node tests/site.test.mjs` | `70 PASS / 0 FAIL` | PASS |
| A-016 lab core+schema | `node lab/tests/sim.test.mjs` + `params.test.mjs` | `26 PASS / 0 FAIL` + `13 PASS / 0 FAIL` | PASS |
| A-017 lab browser self-test | edge `--headless=new --dump-dom` | **dump vuoto (0 byte)** → nessun `<pre id="selftest">` | NON ESEGUITO |
| A-018 lab relation report | `node lab/tools/relations.mjs --seeds 1,2,3,4,5` | **timeout > 300 s**; con `--seeds 1` ancora > 240 s | NON ESEGUITO |
| A-004/A-005/A-015 browser | harness PoC/site | non eseguiti (percorso non modificato; browser headless non ha prodotto output) | NON ESEGUITO |
| A-006…A-012 harness PoC | `tests/browser/*` | non eseguiti (percorso non modificato) | NON ESEGUITO |

Totale suite Node osservate: **210 PASS / 0 FAIL** (36+6+9+46+70+26+13+4).

### Claims verified

| Claim (da Step 7/8) | Method | Result | Confidence |
|---|---|---|---|
| Lo stato di partenza di `lab/` è verde | benchmark (suite Node) | `sim 26/0`, `params 13/0`, `static 4/0` | High |
| `validate` accetta `kRep=0` e metà popolazione collassa | misura (sonda 20 s, seed 1) | `ok=true`, `overlap=0.536`, `rgRatio=0.851` | High |
| Con massa piccola il metodo esplicito è instabile | misura (analitica `ω·dt`) | `bondK=3600, m=0.1` → `ω·dt=2.24` | High |
| L'errore d'integrazione di una molla supera il 2% agli estremi di finestra | misura (molla singola) | 3,9% / 6,9% / 9,1% per `bondK` 40/120/200 | Medium (caso singolo, non popolazione) |
| L'OPTIMIZER non ha rimosso criteri AC del PO | ispezione logica (AC-801…AC-828 vs piano Step 8) | nessun AC mancante; i test di ogni AC restano | High |
| Il numero di moduli nuovi scende da 7 a 4 | ispezione logica | `population`, `ledger`, `regista`, `detector` (+ config incorporata) | High |

### Verification details

- **Suite (benchmark).** Eseguiti tutti i runner Node disponibili; zero fallimenti. Il peso del
  client del sito è 86,0 KiB (sotto il tetto di 150); l'ephemeris resta `6/0`. Conferma che il
  ciclo parte da una base pulita.
- **Anti-collasso (misura).** Riprodotta la sonda dello Step 6: la configurazione `kRep=0, kAtt=60`
  supera `validate`, e dopo 20 s il 54% delle particelle ha un vicino < 0,3·r0 mentre il raggio di
  girazione resta 0,85 (il criterio AC-819 attuale **non** lo intercetta). La correzione M0-09 è
  quindi necessaria, non cosmetica.
- **Stabilità (misura).** `ω·dt = 2,24 > 2` con massa 0,1 e `bondK` massimo: il limite attuale del
  parametro presuppone massa 1. La correzione di M0-09 (verifica sul caso peggiore) è necessaria.
- **Errore d'integrazione (misura).** Su una molla singola l'oscillazione energetica è 3,9–9,1% a
  seconda della rigidità. È un limite superiore del singolo legame, non il residuo medio della
  popolazione; sostiene **Medium** e giustifica il conto separato, ma non prova che V0.4 fallirà.
- **Coerenza con i criteri (ispezione).** Ho confrontato il piano Step 8 con AC-801…AC-828: ogni AC
  ha almeno un task con il proprio test. Nessun AC è stato declassato; l'unico task divenuto
  opzionale (M1-02) non corrisponde a un AC.
- **Verifica in browser (fallita).** `msedge --headless=new --dump-dom` su
  `lab/particle-elements.html#selftest&t=42` ha prodotto **0 byte**: non ho potuto rileggere
  `<pre id="selftest">` né il pixel probe. Lo riporto come limite dell'ambiente in questa sessione,
  non come regressione: il ciclo 006 l'aveva `VERIFIED` (0 errori, 440,736 pixel).

### Claims not verified

| Claim | Reason not verified | Future verification plan |
|---|---|---|
| "M0 corregge hash, swap-remove, `bondK=0`, impulso, sorteggio, fail-fast, orologio nascosto" | Il codice M0 non esiste (Step 7 è una specifica) | Eseguire i task M0-01…M0-11, ciascuno con il test indicato, in sessioni successive |
| "V0.4 residuo < 2%" | Richiede il registro (`ledger.js`) e il codice M0-06 | Dopo M0-06: conto separato + test di convergenza `dt`/`dt:2` + energia iniettata |
| "V2.2 accuratezza ≥ 85% con il Regista a 5 s" | Richiede `regista.js`, rilevatore e la decisione su transizione/plateau | Dopo M1-01…M1-06 sui seed 101–130; condizionato a F-802/F-904 |
| "V2.1 classificazione delle 4 fixture con μ ≥ 0,7" e "V2.3 nessun ciclo falso" | Richiede `detector.js` e le fixture | Dopo M1-05/M1-07 |
| "Orientamento del collasso locale con una soglia" | La soglia non è approvata dall'Owner | Proposta all'Owner (Open question dello Step 7); fino ad allora `overlap` si riporta soltanto |
| "A-017 / A-018 non regrediscono" | `--dump-dom` vuoto; `relations.mjs` oltre il timeout | Rieseguire A-017 con un profilo headless pulito; A-018 con `--seeds` ridotti e timeout maggiore |

### Overall verdict

**Solution is:** partially verified.

La **specifica** è coerente con i criteri approvati e lo **stato di partenza è verde** (210 test
Node, 0 fallimenti). I due difetti che il ciclo corregge sono **riprodotti**; le premesse del
bilancio energetico sono **misurate**. Nulla del **comportamento futuro** di M0–M2 è verificabile
finché il codice non esiste.

**Recommended action:** proceed with conditions. Condizioni:
1. Ogni task si chiude con il proprio test verde prima di passare al successivo; nessun task
   "fatto" senza output osservato.
2. V0.4 e V2.2 si eseguono **prima** di dichiarare M0 e M1 completi; un fallimento su V0.4 o V2.2
   è escalation all'Owner (non si allentano le soglie).
3. A-017 e A-018 vanno rieseguiti appena il codice M0 esiste; il dump headless vuoto di questa
   sessione è un debito di verifica, non un verde.

**Nota di processo:** la verifica **non** modifica la proposta dell'OPTIMIZER (nessun AC toccato,
nessun modulo ripristinato). Non c'è nulla da segnalare al PRODUCT OWNER prima dell'ARBITER.

**Next step:** Step 10 — LIBRARIAN. Scrivere le voci di memoria del ciclo (decisioni, pattern,
errori), aggiornare la matrice con l'esito di questo Step (V0/V1/V2 restano *planned*; A-017/A-018
*not re-run*), la cronologia NRC e il close checklist. Nessun artefatto di codice è stato prodotto,
quindi la voce di memoria deve dirlo esplicitamente.

## Step 10 — Librarian

[LIBRARIAN]: Il ciclo ha prodotto una **specifica** (Step 7–8), una **verifica parziale** (Step 9)
e nessun codice. Ho registrato le voci di memoria, aggiornato l'indice e la matrice, esteso l'NRC
e compilato la checklist di chiusura. Non scrivo il contenuto dei documenti di dominio: emetto i
Documentation Work Order e verifico che siano stati eseguiti (i file sono elencati sotto).

### Primary Source Map (per i cicli M3–M6)

**Fonti primarie (definiscono il sistema)**
- `docs/particle-elements/convergenza-sistema-emergente.md` — obiettivi V0–V7, rilevatore §5.2, decisioni O-1…O-5 §7.
- `integrazione_requisiti_sistema_emergente.md` — requisiti dell'Owner che dichiarano insufficiente il prototipo a timeline.
- `.swhouse/memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md` — architettura scelta (motore unico, rilevatore congelato dopo la popolazione).

**Fonti derivate (descrivono il progresso)**
- `.swhouse/cycles/current.md` — lo stato del ciclo 008.
- `.swhouse/memory/validation/validation_matrix.md` — stato dei target V0/V1/V2 (planned).
- `.swhouse/memory/validation/non_regression_checklist.md` — copertura Type-A/H.

**Nota di navigazione:** il codice M0–M2 **non esiste ancora**; il piano task-per-task è nello
Step 7–8 di `current.md`. Il prossimo agente che implementa deve partire da lì, non dal documento
di convergenza (che definisce il *cosa*, non il *come*).

### Voci di memoria scritte

| File | Tipo | Contenuto |
|---|---|---|
| `.swhouse/memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md` | decision | Piano e architettura del ciclo 008 (Approach A, ordine M0→popolazione/massa→M1→esperimenti, rimozione di adaptive e modelli A/B); stato *open* fino all'ARBITER |
| `.swhouse/memory/decisions/2026-11-29-cycle-008-owner-genetic-search-suggestion.md` | decision | Suggerimento dell'Owner (algoritmo genetico), rinviato a M5 con vincoli |
| `.swhouse/memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md` | pattern | Congela l'osservatore prima di tarare; registro a conti indipendenti; vincolo con eccezione aggirabile; contatori come orologi; test di uguaglianza con gemello che fallisce |
| `.swhouse/memory/errors/2026-11-29-cycle-008-adversarial-probes.md` | error | D-807 (`kRep=0` → collasso a coppie invisibile al criterio globale) e D-808 (instabilità con massa piccola), riprodotti |

**Collegamenti ai cicli precedenti:** il ciclo 008 nasce dal ciclo 007 (`SUPERSEDED`) e dal ciclo
006 (lab). La voce di decisione lega esplicitamente
`2026-11-29-cycle-007-superseded-emergent-requirements.md`. Il pattern cita l'errore del ciclo
006 sui campi di stato mancanti come caso generale.

**Riutilizzabile subito:** il pattern "congela l'osservatore" e il registro a conti indipendenti.
**Riutilizzabile in M3–M5:** rilevatore congelato, `validate.mjs`, pannello delle distribuzioni,
registro energetico. **Da riprendere (non ora):** la ricerca dei parametri con algoritmo genetico.

### Documentation Work Order (emessi ed eseguiti)

```
[LIBRARIAN → COORDINATOR]  File: docs/MAP.md — Action: update
  Content: righe per `convergenza-sistema-emergente.md`, `integrazione_requisiti…md`,
           archive/cycle-007.md, current.md ciclo 008, le tre voci di memoria 008 e l'NRC A-019.
  Verify: ogni nuovo file ha una riga con data.  → ESEGUITO
[LIBRARIAN → SCIENTIST]   File: validation_matrix.md — Action: update
  Content: nota dell'esito Step 9 (210/0 Node; A-017/A-018 non rieseguiti) e conferma che
           V0/V1/V2 restano planned.
  Verify: `last_updated` = 2026-11-29.  → ESEGUITO
[LIBRARIAN → SCIENTIST]   File: non_regression_checklist.md — Action: add
  Content: NRC-A-019 (parameter-safety validation), più la riga di cronologia 008.
  Verify: A-019 presente con comando e difetti guardati.  → ESEGUITO
```

### Validation matrix

- **Aggiornata** prima dello Step 7 con le righe **V0, V1, V2** (planned) e ora con la nota
  dell'esito Step 9. `last_updated` = 2026-11-29; il controllo di staleness (≤ 10 cicli) è
  soddisfatto.
- Nessun target di deployment, credenziale o procedura è stato aggiunto o rimosso; i target sono
  **pianificati**, non attivi.

### NRC (Article 25)

- Nessun bug **segnalato da umano** è stato risolto in questo ciclo (non c'è codice). La
  co-evoluzione dell'NRC è comunque soddisfatta da **NRC-A-019**, che copre i due difetti
  **riprodotti** (D-807, D-808) e sarà eseguibile con M0-09.
- **Nessun Type-H eseguito** in questa sessione (le voci H-009/P5/P7/P8 e le H-001…H-008 restano
  `PENDING_HUMAN` come nei cicli precedenti). Stato aggiornato: gli item A-017/A-018 restano
  cycle-006 VERIFIED; la loro ri-esecuzione è un debito registrato.

### Close checklist (preparata; l'esecuzione finale è dell'ARBITER/close-cycle)

- [ ] `metrics/summary.yaml` — `total_cycles` incrementato, `memory_entries` aggiornati, `last_updated` a oggi → **preparato, eseguito alla chiusura (Step 12)**: il ciclo non è ancora deciso
- [x] Almeno una voce di memoria scritta o aggiornata → 3 nuove voci (2 decision, 1 pattern) + 1 error già creata
- [x] Tutti i fallimenti del ciclo registrati in `memory/errors/` → `2026-11-29-cycle-008-adversarial-probes.md`
- [x] Nessun target di deployment aggiunto/rimosso → matrice aggiornata comunque (V0/V1/V2 planned)
- [x] `docs/MAP.md` aggiornato con i documenti nuovi
- [x] Nessun documento `architecture/` descrive componenti cambiati (nessun componente è cambiato)
- [x] Nessuna decisione nuova da formalizzare come ADR separato (registrate in `memory/decisions/`)
- [x] Nessun nuovo comando/procedura d'ambiente (il runner `validate.mjs` è pianificato, non esistente)
- [x] NRC esteso (A-019); Type-H aggiornati dove possibile

**Gap di documentazione:** nessuno nuovo. Il codice M0–M2 **non esiste**, quindi non vi è ancora
documentazione di codice da mantenere; la spec è in `current.md`.

**Next step:** Step 11 — EVOLUTION MASTER. Valutare il processo del ciclo 008 (punteggio 1–5) e, se
il punteggio lo consente, omettere le osservazioni. Punto noto da valutare: una sessione ha
ripetuto lo Step 5 dopo un riavvio del server (conflitto di stato poi riconciliato), e due
verifiche NRC (A-017/A-018) non sono state rieseguite per limiti d'ambiente.

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Valuto il **processo**, non il contenuto tecnico. Ho letto gli Step 1–10 e
`metrics/summary.yaml`.

**Confidence:** Medium-High.

### Process assessment

| Step | Effectiveness | Notes |
|------|--------------|-------|
| 1 Coordinator | High | Ha posto il prerequisito della matrice prima dello Step 7 e ha previsto l'escalation H-item; framing corretto. |
| 2 Product Owner | High | Criteri binari usando **solo** soglie approvate; "dove manca una soglia, chiedi un report" ha evitato la recidiva del ciclo 007. |
| 3 Architect | High | La separazione "il motore non deve sapere che esistono le fasi" è la decisione strutturale del ciclo. |
| 4 Explorer | High | Ha cambiato l'**ordine di costruzione** (popolazione prima del congelamento) e ha corretto il presupposto dell'integratore. |
| 5 Critic | High | Quattro problemi fondati sul codice (integratore, plateau di 1 s, `susc`, call-site di `phase`). |
| 6 Destroyer | High | Ha riprodotto due difetti (`kRep=0`, massa piccola) e ha trovato il congelamento aggirabile via codice. |
| 7 Builder | Medium | Specifica solida, ma **senza codice**: il ciclo consegna un piano. Giustificato dalla dimensione (3 milestone), ma il valore "costruito" arriva solo nei cicli successivi. |
| 8 Optimizer | High | Ha ridotto le parti mobili (7→4 moduli) e reso condizionale la diagnostica più cara. |
| 9 Scientist | Medium | Ha verificato ciò che è verificabile e ha dichiarato lo SKIP; il valore è frenato dal fatto che il codice non esiste. |
| 10 Librarian | High | Memoria, matrice e NRC aggiornati; Primary Source Map utile ai cicli M3–M6. |

### Bottlenecks identified

- **Riavvio del server → Step 5 ripetuto.** Una sessione ha rifatto lo Step 5 dopo un riavvio,
  creando due sezioni con gli stessi ID. Costo: una riconciliazione manuale e il rischio di
  perdere lavoro. **Non è un difetto del protocollo** ma del trasporto; il protocollo ha però
  retto (la fonte di verità è un file, e la riconciliazione è stata possibile).
- **Due verifiche NRC non rieseguibili in questa sessione** (A-017 dump headless vuoto; A-018
  oltre il timeout). Riguarda l'ambiente, non il processo; resta un debito registrato.
- **Step 7 "senza codice"**: il protocollo prevede un solo Step 7 per ciclo; con un ciclo da tre
  milestone il Builder non può produrre tutto. Non è un collo di bottiglia da rimuovere, ma va
  riconosciuto che il ciclo 008 è di **fondamenta**, non di consegna.

### Knowledge reuse

- **Memory referenced:** yes — Step 1 cita le decisioni dei cicli 006/007 e le voci di errore;
  Step 5–6 hanno usato `memory/knowledge/particle-elements-forces.md` e
  `memory/errors/2026-11-29-cycle-006-missing-state-fields.md`.
- **Patterns applied:** `particle-force-model-and-regimes` (vincolo `kAtt<0,6·kRep`); il nuovo
  `freeze-observer-before-tuning` è stato **creato** da questo ciclo.
- **Missed opportunities:** nessuna rilevante. L'errore del ciclo 006 sui campi di stato mancanti
  è stato usato per argomentare contro l'Approach B (due motori).

### Reputation nominations

| Operator | Step | Intervention | Proposed for scoring |
|----------|------|-------------|----------------------|
| — | — | Nessuna nomina per-operator: l'istanza è a modello singolo e gli interventi sono di ruolo, non di persona. | no |

### Process improvement proposals

- **Ordine di costruzione per i cicli multi-milestone** — i cicli F come l'008 potrebbero
  dichiarare nello Step 1 che lo Step 7 consegna **solo** la milestone più piccola end-to-end,
  così l'OPTIMIZER e lo SCIENTIST verificano codice reale. *No process change needed:* è una
  convenzione di Step 1, non un cambio di protocollo. Da riprendere se il ciclo 009 ripete lo
  stesso pattern.
- **Robustezza al riavvio del transport** — quando una sessione viene interrotta, il file di
  ciclo dovrebbe essere riletto integralmente **prima** di riscrivere un passo (controllo dei
  titoli `## Step N` esistenti). *No process change needed:* è disciplina operativa, già seguita
  dopo il rilevamento.

### Overall process verdict

**This cycle's protocol effectiveness:** High.
**Trend vs. prior cycles:** improving. Il ciclo 008 ha evitato la recidiva del 007 (nessuna soglia
inventata) e gli Step 3–6 hanno prodotto scoperte non ovvie (ordine di costruzione, difetti
riprodotti, congelamento aggirabile). Il limite è di **natura del ciclo** (fondamenta, non
consegna), non del processo.

**Next step:** Step 12 — ARBITER. Decidere (ACCEPTED / REJECTED / DEFERRED / ESCALATED) sulla base
di: Step 9 **parzialmente verificato**; nessun codice consegnato; nessun target `PENDING_HUMAN`
nuovo ma quattro domande aperte all'Owner; checklist di chiusura preparata.

## Step 12 — Arbiter

**Decision:** DEFERRED

### Acceptance criteria review

Il ciclo 008 non consegna codice: gli AC-801…AC-828 sono **criteri della soluzione futura**, non
di un artefatto esistente. La loro verifica è perciò "Not met" allo stato attuale, ma questo non è
un difetto del ciclo: lo Step 2 li ha definiti come *target*. Uso "Planned" per dire che il piano
li copre.

| Criterio (gruppo) | Status | Note |
|---|---|---|
| AC-801…AC-808 (M0) | Planned | Coperti dai task M0-01…M0-11; nessun codice |
| AC-809…AC-816 (M1) | Planned | Coperti da M1-01…M1-09; il congelamento è previsto |
| AC-817…AC-824 (M2) | Planned | Coperti da M2a/M2b; Esperimenti A/F dopo il congelamento |
| AC-825…AC-828 (interfaccia) | Planned | Pannello, badge, preset, `file://` con nuove viste |
| Prerequisito dello Step 1 (matrice V0/V1/V2 prima dello Step 7) | **Met** | Matrice aggiornata (Step 10), V0/V1/V2 presenti come *planned* |
| Non regressione di base (AC-824, parte M0) | **Met (parziale)** | 210 test Node verdi (Step 9); A-017/A-018 non rieseguiti |

### Evidence assessment

**Confidence in solution:** Medium. La specifica è coerente con i criteri e le decisioni O-1…O-5;
lo stato di partenza è verde. Ma **nulla del comportamento di M0–M2** è verificato: non esiste
codice.

**Evidence quality:** Buona per ciò che è stato misurato (suite, due difetti riprodotti, errore
d'integrazione), **insufficiente per accettare la soluzione**, perché la soluzione non è ancora
costruita. Lo Step 9 ha dichiarato onestamente lo SKIP e i due NRC non rieseguiti.

### Rationale

Il ciclo 008 è stato un ciclo di **fondamenta**: gli Step 3–6 hanno prodotto decisioni non ovvie
(motore unico senza fasi, ordine "popolazione prima del congelamento", registro a conti
indipendenti) e hanno **riprodotto** due difetti reali (`kRep=0` → collasso a coppie; instabilità
con massa piccola) che i criteri del PRODUCT OWNER ora coprono. Tuttavia lo Step 7 ha consegnato
una **specifica, non codice**, e lo Step 9 ha potuto verificare solo lo stato di partenza (210 test
Node verdi) più due misure: non esistono evidenze sul comportamento di M0–M2, e due verifiche NRC
(A-017, A-018) non sono state rieseguite per limiti d'ambiente. Poiché il protocollo impone di non
dichiarare ACCEPTED un risultato senza evidenza sufficiente, e poiché quattro decisioni restano
all'Owner (interpretazione del 2% in V0.4, fattibilità di V2.2 a 5 s, soglia del collasso locale,
collocazione della ricerca genetica), la decisione corretta è **DEFERRED**: il lavoro è valido e va
proseguito, ma non è ancora un risultato accettabile né respinto. Non ricorro a ESCALATED perché
nessuna delle domande all'Owner **blocca** la costruzione di M0, che può iniziare subito.

### Re-evaluation condition (if DEFERRED)

Il ciclo 008 si riapre (o si apre un ciclo successore che lo cita) quando è soddisfatta **tutta**
questa condizione osservabile:

1. **M0 è implementato** (task M0-01…M0-11) e questi comandi escono verdi:
   - `node lab/tests/sim.test.mjs` (atteso ≥ 26 PASS / 0 FAIL, con i nuovi invarianti)
   - `node lab/tests/params.test.mjs` (con le nuove regole di M0-09)
   - `node lab/tests/static.test.mjs` (col registro dei campi)
   - `node lab/tools/validate.mjs` → **V0** con residuo energetico < 2% e quantità di moto
     conservata (conti indipendenti + test di energia iniettata).
2. **A-017 rieseguito** (`msedge --headless=new … lab/particle-elements.html#selftest&t=42` →
   `<pre id="selftest">` leggibile, 0 errori) e **A-018 rieseguito**
   (`node lab/tools/relations.mjs --seeds …`) con esito registrato.
3. **NRC-A-019 eseguibile**: `kRep=0` rifiutato e stabilità sul caso peggiore verificata.

**Metodo di registrazione della conferma:** un file `.swhouse/cycles/evidence-008/` con l'output
grezzo dei comandi (append-only, nome = data + hash di config/codice) e la matrice
`validation_matrix.md` aggiornata da *planned* a *verified*/`partial` per V0. **Proprietario della
condizione:** BUILDER (implementazione) e SCIENTIST (ri-verifica); l'OPERATOR per la sessione
browser di A-017 se il dump headless resta indisponibile.

### Rischi accettati (per trasparenza)

- Il significato del "2% per finestra" (V0.4) e la fattibilità di V2.2 a 5 s **non** sono risolti;
  restano domande all'Owner e possono richiedere una decisione prima di M1.
- La soglia del collasso locale (`overlap`) non è approvata: si riporta, non blocca.
- A-017/A-018 hanno come ultimo stato noto il ciclo 006 (`VERIFIED`); questa sessione non li
  ri-conferma.

---
*Cycle 008 closed by ARBITER — 2026-11-30*


---

## Owner Resolution — 2026-12-07 (Owner waiver)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*. Method:
`software-house-ai/protocols/operational-cycle.md` § *PENDING_HUMAN resolution*, adapted — the Owner
**accepts the declared risk** (precedent: cycle 024 `accepted-by-owner-waiver`).

**Result: ACCEPTED BY OWNER WAIVER.** Header set to `status: closed` /
`decision: accepted-by-owner-waiver`.

**Re-evaluation condition (declared, accepted as partially met):** M0 was implemented in cycle 009
with A-017/A-018 re-run VERIFIED and A-019 executable, while V0.4 stayed PARTIAL and was later
escalated (cycles 009-010, now SUPERSEDED). The four Owner questions carried here — meaning of the
"2%" in V0.4, V2.2 at 5 s, local-collapse threshold, placement of the genetic search — are closed as
**superseded** by the `lab3d/` line (cycles 015-028), not answered within the `lab/` line.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
