# Particle Elements: convergenza verso il sistema emergente e validazione delle fasi

**Stato:** proposta di analisi e pianificazione, non ancora approvata dall'Owner. Nessun codice
è stato modificato.
**Fonti:** `particle_elements_simulation_spec.md` (specifica principale) e
`integrazione_requisiti_sistema_emergente.md` (integrazione, che **prevale** sui punti che tratta).
**Origine:** il ciclo 007 è stato fermato dall'Owner ed è archiviato come `SUPERSEDED`
(`.swhouse/cycles/archive/cycle-007.md`).
**Sezioni:** risponde all'§13 dell'integrazione, punti 1–6: differenze, componenti da mantenere,
da modificare o eliminare, nuovo modello, piano incrementale e test di emergenza.

---

## 0. Sintesi

Il laboratorio attuale è **un sistema pilotato da quattro preset globali**. Il `Phase.Controller`
interpola `kRep`, `kAtt`, `noise`, `damping`, `flow`, `bondForm` e altri parametri secondo un
timer, e tutte le particelle li ricevono identici. È esattamente il caso che l'integrazione
(§13) chiede di riconoscere come **insufficiente**. L'unica eterogeneità è `susc[i]`, un fattore
uniforme in 0,6–1,4. Il moto d'Aria viene da un campo esterno, non dalle interazioni.

Serve quindi una **revisione del motore**, non nuovi slider. Si possono però riutilizzare
infrastruttura, griglia, legami, RNG deterministico, rendering e strumenti di test.

La proposta centrale è il **sistema di validazione emergente** (§5). Verifica che le fasi:
1. **non siano imposte**: nessun orologio e nessun parametro che dipende dalla fase;
2. **siano riconoscibili** da un rilevatore indipendente e già validato;
3. **si succedano correttamente**, nell'ordine e con i meccanismi attesi;
4. **dipendano dalle interazioni**: senza interazioni, eterogeneità o desincronizzazione dei
   cicli, devono sparire o impoverirsi.

---

## 1. Differenze tra architettura attuale e richiesta

| Aspetto | Oggi (`lab/src/sim/`) | Richiesto dall'integrazione | Distanza |
|---|---|---|---|
| Chi decide la fase | `Phase.Controller.at(t)` con timeline: la fase è un **comando** | La fase è una **stima** dello stato (§1, §6) | Inversione completa |
| Parametri di forza | Uno per fase, uguale per tutti (`p.kRep`, `p.kAtt`, ...) | Per particella, da distribuzioni configurabili (§2.1, §3) | Nuovo stato per particella |
| Interazione a coppie | `pairForce(d, r0, rc, kRep, kAtt·susc)` | Dipende dalle proprietà **di entrambe** e dallo stato interno; simmetrica di base (§4) | Nuova legge di combinazione |
| Cicli interni | Assenti; `stress` S1 cresce solo per un tasso di fase | Periodo, fase, ampiezza propri; non sincronizzati (§3.3, §7) | Nuovo sottosistema |
| Massa e inerzia | Massa unitaria implicita | Massa individuale; inerzia del cluster emergente (§5.3) | Integratore con `m[i]` |
| Formazione legami | Probabilità di fase uguale per tutti; sorteggio per particella (`engine.js:236`) | Propensione individuale, selettività per compatibilità (§5.3) | Regola per coppia |
| Rottura legami | Soglia di fase; impulso non contabilizzato (`engine.js:161–170`) | Soglia individuale; cascata da stress (§5.4) | Contabilità energetica |
| Moto d'Aria | Campo `flow` esterno | Cluster attrattivi che si muovono e spostano i repulsivi (§5.3) | Il campo diventa opzionale |
| Rilevamento fase | Nome della fase in timeline; modalità adaptive mai aggiornata (D-609) | Emergent Phase Detector multi-indice con isteresi, fasi miste e locali (§6) | Nuovo modulo |
| Feedback | Nessuno distinto; tutto è regia | Feedback debole, documentato e disattivabile (§6.4) | Nuovo canale isolato |
| Indicatori | KE, velocità, legami, grado, cluster, strain, sovrapposizioni | §6.1: rapporto attrazione/repulsione, coerenza, divergenza, mobilità dei cluster, persistenza | Estensione di `Metrics` |
| UI | Slider per fase, viste base; vista Forze vuota | Pannello individuale, distribuzioni, fasi locali, heatmap (§8) | Nuovi pannelli |

**Conclusione:** l'impianto modulare regge. **Il modello dinamico no.**

---

## 2. Componenti da mantenere

| Componente | Motivo | Adattamento |
|---|---|---|
| `rng.js` (RNG a contatore) | Determinismo verificato, indipendente dalla piattaforma | Nuovi canali per le proprietà; sorteggio **per coppia** |
| `grid.js` | Ricerca dei vicini O(N), misurata a 1,0 ms per step con N=500 | Raggio massimo = massimo raggio individuale |
| `bonds.js` (pool SoA, cooldown, tetto di grado) | Struttura corretta | Campi `bornAt` e soglia di coppia; swap-remove completo |
| Passo fisso, accumulatore, limitatori contati | Stabilità e no spiral of death | Invariato |
| `snapshot.js` e renderer Canvas 2D | Separazione fisica/rendering | Nuove viste |
| Build in file singolo, `file://`, CSP a zero rete | Vincoli di consegna verificati | Invariato |
| `tests/loadcore.mjs`, suite Node, self-test browser | Infrastruttura di verifica | Estesa con le suite V0–V7 |
| `Params.SCHEMA` come fonte unica | Requisito §2.3 | Esteso alle distribuzioni |

## 3. Componenti da modificare o eliminare

| Componente | Azione | Nota |
|---|---|---|
| `phase.js` (Controller) | **Declassato** a "Regista" opzionale per la produzione video (integrazione §1) | Spento nella modalità emergente; usato anche come **controllo positivo** del rilevatore (§5.3) |
| Adaptive in `phase.js` | **Eliminato** | Sostituito dal Detector, che osserva senza comandare |
| `params.js` `defaultPhases()` | Diventa il preset del Regista | Nel modo emergente i parametri globali sono **costanti** |
| `forces.js` `pairForce` | **Modificato**: coefficienti di coppia combinati | Vincolo anti-collasso per coppia (§4.1) |
| `forces.js` `flow` | **Opzionale**, spento di default | Campo esterno dichiarato; mai la causa dell'Aria nella validazione |
| `engine.js` substep | **Riscritto** in blocchi: cicli, forze, legami, integrazione | Massa individuale; nessuna lettura della fase nel modo emergente |
| Impulso alla rottura | **Sostituito** da un rilascio limitato all'energia elastica del legame | Contabilizzato nel registro energetico |
| `Engine.hash` | **Corretto** (D-601) | Include tutti i campi fisici, anche quelli dei legami e dei cicli |
| `bondK>0` che salta età e rottura | **Corretto** | Le ablazioni tolgono solo la forza |
| `metrics.js` | **Esteso** | Indicatori §6.1; fallisce subito su NaN, mai sostituzione con 0 |
| Modelli A/B/C, rotture S1–S4 | **Rivalutati** | A diventa "Regista"; S1–S4 confluiscono nei cicli e nelle soglie individuali |
| `tools/experiment.mjs` e `relations.mjs` | **Sostituiti** da un runner di validazione | Le finestre di timeline perdono senso |

---

## 4. Nuovo modello concettuale

### 4.1 Livello individuale

Ogni particella `i` ha **proprietà** generate all'avvio da distribuzioni con seed:

| Proprietà | Simbolo | Distribuzione iniziale proposta |
|---|---|---|
| massa | `m_i` | log-normale (sempre > 0) |
| attrazione | `a_i` | normale troncata in [0, a_max] |
| repulsione | `q_i` | normale troncata in [q_min > 0, q_max]; esclusione a corto raggio sempre attiva |
| raggio di interazione | `ρ_i` | normale troncata, con `ρ_i ≤ rc_max` della griglia |
| propensione al legame | `β_i` | logit-normale, correlabile con `a_i` |
| soglia di rottura | `σ_i` | normale troncata, correlabile negativamente con `q_i` |
| ciclo interno | `ω_i`, `φ_i(0)`, `A_i` | periodo log-normale; fase uniforme in [0, 2π); ampiezza troncata |

Le **correlazioni** usano una copula gaussiana con matrice di correlazione dichiarata, poi la
trasformazione nella distribuzione marginale di ciascuna proprietà. È parametrica e verificabile
(integrazione §3.2). Sono previste anche le forme uniforme e bimodale (§3.1).

Ogni particella ha anche uno **stato interno** che evolve:
- fase del ciclo `φ_i` con `dφ_i/dt = ω_i + κ·Σ_vicini sin(φ_j − φ_i) + rumore`. L'accoppiamento
  locale `κ` è un parametro: con `κ=0` i cicli sono indipendenti;
- energia interna `e_i`, alimentata dal ciclo e scaricata da rotture o dissipazione;
- moduli istantanei: `a_i(t) = a_i·(1 + A_i·g_a(φ_i))`, `q_i(t) = q_i·(1 + A_i·g_q(φ_i))`.
  Le funzioni `g` possono essere sinusoidali, a soglia o guidate da eventi (integrazione §7).

### 4.2 Interazione di coppia (simmetrica di base)

- Repulsione `Q_ij = (q_i(t) + q_j(t)) / 2`; attrazione `K_ij = √(a_i(t)·a_j(t))`. La media
  geometrica rende **selettiva** l'attrazione: è forte solo se entrambe sono attrattive.
- Raggio `ρ_ij = min(ρ_i, ρ_j)`; distanza preferita `r0_ij` dalla stessa regola.
- **Anti-collasso per coppia:** `K_ij ≤ 0,6·Q_ij` per costruzione (memoria del ciclo 006).
  Il limite è contato, così il troncamento non resta nascosto.
- Forza uguale e contraria (azione e reazione). L'unica sorgente non conservativa dichiarata è
  il **ciclo interno**: è un sistema attivo, con lavoro registrato nel registro energetico
  (integrazione §4.3).

### 4.3 Legami

- **Nascita:** distanza `< rForm_ij`, velocità relativa compatibile, grado libero, cooldown, e
  probabilità `β_ij·compat_ij·dt` con `β_ij = √(β_i β_j)`. Il sorteggio RNG usa la coppia
  non ordinata e lo step.
- **Inerzia del cluster:** emerge dalle masse reali e dalle molle. Non si fondono le particelle
  e non si gonfia la massa. La quantità di moto è conservata alla formazione perché la molla
  agisce in modo uguale e contrario; si verifica con un test.
- **Rottura:** strain oltre `σ_ij` modulato da `e_i`, `e_j`. Il rilascio è l'energia elastica
  effettiva del legame, senza impulso fisso. Le cascate nascono dalla ridistribuzione degli
  sforzi sui vicini.

### 4.4 Livello collettivo: Emergent Phase Detector

È un **osservatore puro**: legge lo snapshot e non scrive mai nello stato. È descritto in §5.2.

### 4.5 Feedback debole, opzionale

È un unico canale `feedback ∈ [0, f_max]`, spento di default. Se acceso, il punteggio di fase
**locale**, non quello globale, sposta di poco la probabilità di transizione nei cicli
individuali. Ogni uso viene registrato.

---

## 5. Sistema di validazione dell'emergenza

### 5.1 Principi

1. **Separazione tra osservatore e osservato.** Il rilevatore viene progettato e validato
   **prima** di tarare la dinamica, e poi congelato. Tarare insieme dinamica e rilevatore
   renderebbe la validazione circolare: si "scoprirebbero" fasi che il rilevatore è stato
   adattato a vedere.
2. **Firme a priori, non percentili del run.** Gli indicatori si normalizzano con scale
   **fisiche** derivate dai parametri, per esempio KE rispetto all'energia termica del rumore,
   grado rispetto a `maxBonds`, densità rispetto a N/area. Non si usano min e max osservati
   nello stesso run, che classificherebbero qualunque oscillazione come quattro fasi.
3. **Prove per contrasto.** Ogni affermazione di emergenza è confrontata con un **modello
   nullo** in cui il meccanismo dichiarato è assente.
4. **Seed di taratura e seed riservati.** Taratura sui seed 1–20, verifica sui seed 101–130
   congelati. Ogni run riservato viene archiviato, anche se fallisce.
5. **Le soglie sono dell'Owner.** I valori sotto sono **proposte** da ratificare, per evitare
   l'errore del ciclo 007, dove il Product Owner aveva fissato soglie mai confermate.

### 5.2 Rilevatore delle fasi

**Vettore di indicatori** `z(t)`, calcolato ogni 0,25 s su una finestra mobile di 2 s:

| Gruppo | Indicatore | Normalizzazione |
|---|---|---|
| Energia | KE media; CV delle velocità | / `T_ref` (temperatura del rumore) |
| Interazione | rapporto `Σ lavoro attrattivo / Σ lavoro repulsivo` tra coppie attive | adimensionale |
| Struttura | densità locale media; grado medio; componente massima; persistenza dei legami (frazione sopravvissuta dopo 2 s) | / N, / `maxBonds` |
| Ricambio | legami formati e rotti al secondo | / N |
| Dinamica | coerenza delle velocità tra vicini entro `rc`, non solo tra legati; divergenza del campo di velocità su griglia grossolana | adimensionale |
| Cluster | mobilità dei cluster: velocità del baricentro ≥3 particelle rispetto alla velocità interna (rapporto moto collettivo/agitazione) | adimensionale |
| Stress | strain medio e sua tendenza (pendenza sulla finestra) | / `σ` media |

**Firme di fase**, definite a priori come direzioni nel segno degli indicatori, dalla specifica
§6 e dall'integrazione §5 e §6.2:

| Indicatore | Fuoco | Terra | Aria | Acqua |
|---|---|---|---|---|
| KE | alta | in calo / bassa | media | bassa ma > 0 |
| attrazione/repulsione | < 1 | > 1 e crescente | > 1 selettiva | ≈ equilibrio |
| densità e divergenza | densità in calo, divergenza > 0 | densità in aumento, divergenza < 0 | variabile | stabile |
| grado | ≈ 0 | crescente | medio, alto ricambio | alto |
| persistenza dei legami | bassa | media | **bassa-media** | **alta** |
| coerenza dei vicini | bassa (moto disordinato) | bassa | **alta** | bassa |
| mobilità dei cluster | n/d | bassa | **alta** | bassa |
| tendenza dello stress | n/d | n/d | n/d | **positiva** |

**Classificazione:** punteggio `s_k = Σ_w w_k,w · h(z_w)` per ciascuna fase `k`, con funzioni
monotone saturanti `h`. Segue una normalizzazione softmax in **appartenenze** `μ_F, μ_T, μ_A, μ_W`.
Nessuna fase è decisa da un solo indicatore: almeno tre indicatori concordi, come chiede
l'integrazione §6.2.

**Isteresi e stati misti:**
- si entra in una fase se `μ_k ≥ 0,55` per almeno 1,5 s; si esce se `μ_k < 0,40`;
- se le due appartenenze più alte distano meno di 0,15, lo stato è **"transizione k→k′"**;
- la stessa classificazione si applica **localmente** a celle di circa `4·r0` e a ogni cluster.
  Ne risulta la mappa delle fasi locali e la percentuale di particelle per regime
  (integrazione §6.3).

### 5.3 Livelli di validazione

Ogni livello presuppone quelli precedenti. Le soglie indicate sono **proposte**.

#### V0 — Integrità (automatico, in ogni run)

- Stesso seed e configurazione danno lo stesso hash **completo**: posizioni, velocità, massa,
  cicli, legami con `rest`, `bornAt`, età, soglie. Il test muta ogni campo e verifica che
  l'hash cambi (chiude D-601).
- Nessun NaN in **nessun** campo; gli indicatori non finiti fanno fallire il run.
- **Registro energetico:** `ΔE_totale = lavoro dei cicli + lavoro del rumore − dissipazione ±
  errore d'integrazione`, con residuo inferiore al 2% per finestra. Se l'energia appare senza
  sorgente, la validazione si ferma.
- Quantità di moto conservata in assenza di pareti, rumore e campo: test isolato.

#### V1 — Non imposizione: le fasi non sono un comando

| Test | Procedura | Esito richiesto |
|---|---|---|
| **V1.1 Regole stazionarie** | Nel modo emergente, registrare per ogni step l'hash dei parametri globali effettivi | Costante per tutto il run; unica eccezione il canale feedback, se acceso e registrato |
| **V1.2 Nessun orologio nascosto** | Salvare lo stato completo a `t₁`, ripristinarlo con il clock azzerato (`t=0`, `step=0`) e far proseguire i due run | Traiettorie **identiche**. Se differiscono, le regole leggono il tempo assoluto. L'RNG va indicizzato da un contatore salvato nello stato, non da `step` |
| **V1.3 Isolamento del rilevatore** | Eseguire con rilevatore attivo e con rilevatore spento | Hash identici con feedback = 0 |
| **V1.4 Statico** | Scansione di `lab/src/sim/`: nel percorso emergente nessuna lettura di `phase`, `schedule` o nome di fase | Nessuna occorrenza fuori dal modulo Regista |
| **V1.5 Non uniformità** | Varianza tra particelle dei coefficienti effettivi `a_i(t)`, `q_i(t)` | > 0 in ogni istante; in ogni fase rilevata nessuna proprietà ha CV < 0,1 su tutta la popolazione (integrazione §2.2) |

#### V2 — Validità del rilevatore (prima di tarare la dinamica)

| Test | Procedura | Esito richiesto |
|---|---|---|
| **V2.1 Stati sintetici** | Configurazioni costruite a mano: gas caldo uniforme; aggregati densi immobili; aggregati legati in traslazione coerente con particelle repulsive in mezzo; reticolo legato con micro-vibrazioni e stress crescente | Ciascuno classificato correttamente con `μ ≥ 0,7` |
| **V2.2 Controllo positivo con Regista** | Run guidati dalla timeline (verità nota), finestre lontane dalle transizioni | Accuratezza ≥ 85% per fase; confusione Fuoco↔Aria < 5% (requisito "Aria ≠ Fuoco veloce") |
| **V2.3 Controllo negativo** | Gas a temperatura costante e rete congelata a lungo | Una sola fase stabile, **nessuna** sequenza ciclica falsa; meno di 1 cambio di fase al minuto |
| **V2.4 Robustezza** | Indicatori con rumore di misura ±10%; N=500 e N=1000 | Etichette invariate su più del 90% delle finestre |
| **V2.5 Congelamento** | Hash della configurazione del rilevatore registrato | Le modifiche successive invalidano V3–V6 e richiedono una nuova validazione |

V2.3 è decisivo. Un rilevatore che trova un ciclo nel gas puro dimostrerebbe solo di inventare
fasi.

#### V3 — Emergenza dei regimi (modo emergente, feedback spento)

- Ogni fase è raggiunta come stato dominante, con `μ ≥ 0,55` stabile per almeno 3 s, in almeno
  il 70% dei seed riservati entro 5 minuti simulati.
- **Fasi locali:** durante almeno il 30% del tempo di transizione la mappa locale contiene ≥ 2
  regimi diversi, ciascuno su ≥ 10% delle particelle. La transizione non è uniforme nello spazio
  (integrazione §5.1 e §6.3).
- **Nessuno stallo:** nessuno stato unico per più di X s, con X da fissare dall'Owner in base al
  ritmo del video; si propone 60 s.

#### V4 — Correttezza delle transizioni

**Grammatica:** si estrae la sequenza delle fasi dominanti dopo l'isteresi, eliminando gli
stati "transizione". La sequenza corretta è il ciclo `F→T→A→W→F`.

| Test | Metrica | Esito proposto |
|---|---|---|
| **V4.1 Ordine** | Frazione delle transizioni dominanti che seguono il ciclo previsto | ≥ 80%. Salti come `T→W` sono ammessi solo se l'Owner li accetta; regressioni come `A→T` sono contate e mostrate |
| **V4.2 Ricorrenza** | Cicli completi `F→…→F` in 10 minuti simulati | ≥ 2 nel 70% dei seed riservati |
| **V4.3 Variabilità naturale** | CV delle durate di ogni fase tra cicli | Tra 0,1 e 0,6. Zero indica un orologio, troppo alto il caos |
| **V4.4 Continuità** | Nessun salto di stato: la variazione di posizione e velocità per step resta entro i limiti fisici; le appartenenze cambiano gradualmente | Nessuna discontinuità oltre i limiti di sicurezza |

**Firme meccanicistiche**: la transizione deve avvenire **per la causa giusta**. Si usa la
correlazione incrociata ritardata sugli indicatori locali:

| Transizione | Precedenza causale attesa |
|---|---|
| F→T | Il rapporto attrazione/repulsione supera 1 **prima** che il grado cresca; la divergenza diventa negativa prima della densità di picco |
| T→A | Il tasso di formazione dei legami **e** la mobilità dei cluster aumentano **prima** della coerenza globale; la coerenza nasce nei cluster e poi si diffonde |
| A→W | La persistenza dei legami aumenta **prima** che la KE scenda |
| W→F | La tendenza dello stress è positiva **prima** delle rotture; le rotture sono **raggruppate** nello spazio e nel tempo (cascate) **prima** dell'aumento di KE. La distribuzione delle dimensioni delle cascate è registrata |

Una transizione con le etichette giuste ma la precedenza sbagliata, per esempio KE che sale
prima delle rotture, **non è valida**: sarebbe energia arrivata da fuori.

#### V5 — Causalità: modelli nulli e ablazioni (integrazione §6.4 e §9)

Stessi seed e stato iniziale. Per ogni condizione si misurano V3 e V4.

| Condizione | Cosa toglie | Atteso, se le fasi sono emergenti |
|---|---|---|
| **N1 Senza interazioni** | Forze di coppia e legami (particelle con soli cicli e rumore) | Nessuna Terra, Aria o Acqua. Se compaiono, le fasi sono prodotte dai cicli individuali, non dal collettivo |
| **N2 Cicli sincronizzati** | Stesso `ω` e stessa `φ(0)` per tutti | Va confrontato con N3. Se il ciclo collettivo appare **solo** qui, l'orologio è stato spostato nelle particelle |
| **N3 Cicli indipendenti** | Configurazione di riferimento (`κ=0`, periodi distribuiti) | Il ciclo collettivo deve comparire anche qui |
| **N4 Popolazione omogenea** | Deviazione standard 0 per tutte le proprietà | Fenomeni più poveri: niente selettività, meno fasi locali (Esperimento A) |
| **N5 Legami senza forza** | Molla a 0, ciclo di vita dei legami intatto | L'Aria perde la mobilità dei cluster |
| **N6 Campo esterno acceso** | Solo come confronto | Il riferimento deve superare V3 e V4 **senza** campo |
| **N7 Tre condizioni dell'integrazione §6.4** | Emergente senza feedback, con feedback debole, pilotato dal Regista | Report comparativo; la soluzione finale deve superare V3 e V4 almeno con il **feedback debole** e documentare il caso senza |

**Misura anti-orologio:** si calcola il parametro d'ordine dei cicli individuali
`R(t) = |⟨e^{iφ_j}⟩|`, alto se le particelle oscillano insieme. Si calcola anche la correlazione
tra la fase collettiva e la fase media dei cicli. Se `R` resta alto (> 0,7) e la fase collettiva
è agganciata alla fase media (coerenza > 0,8), le fasi sono **imposte dai cicli**: la verifica
fallisce, anche se `R` alto nasce da un accoppiamento `κ` locale. Si richiede `R` medio < 0,4
nel riferimento. È il requisito dell'integrazione §7: nessuna sincronizzazione globale artificiale.

#### V6 — Comportamento specifico (Esperimenti C e D)

Con i gruppi A, B e C dell'integrazione §5.3:
- **selettività:** arricchimento dei co-membri nei cluster, cioè probabilità che due A siano
  nello stesso cluster divisa per quella casuale: > 3. Per due C: < 1;
- **esclusione dei repulsivi:** distanza media delle C dal baricentro dei cluster maggiore di
  quella delle A del 50%, con una frazione di C spostate nella zona di passaggio dei cluster;
- **inerzia:** autocorrelazione della velocità del baricentro dei cluster su 1 s > 0,6, contro
  < 0,3 per le particelle libere;
- **trasmissione:** una spinta locale a un'estremità del cluster si propaga lungo i legami, con
  un ritardo crescente con la distanza nel grafo;
- **niente moto uniforme:** la coerenza **globale** resta sotto 0,5 mentre quella **interna**
  ai cluster supera 0,7.

#### V7 — Giudizio umano (non automatizzabile)

- Clip continue a velocità 1×, vista con legami, overlay delle appartenenze; tre seed riservati,
  dieci minuti ciascuno.
- Tabella 1–5 della specifica §16.1 per fase e per transizione, compilata dall'Owner.
- I test V0–V6 verdi sono **condizione necessaria, non sufficiente**: P8 resta all'Owner.

### 5.4 Strumenti da costruire

| Strumento | Ruolo |
|---|---|
| `lab/src/sim/detector.js` | Rilevatore puro, globale e locale (§5.2) |
| `lab/src/sim/ledger.js` | Registro energetico e della quantità di moto (V0) |
| `lab/tools/validate.mjs` | Runner V0–V6: seed, condizioni N1–N7, report JSON e Markdown, fallimento su NaN |
| `lab/tests/detector.test.mjs` | Fixture sintetiche V2.1 e V2.3 |
| `lab/tests/emergence.test.mjs` | V1.1–V1.5 (stazionarietà, assenza di orologio, isolamento, analisi statica) |
| Vista "Fasi" nel laboratorio | Mappa locale, appartenenze nel tempo, indicatori determinanti (integrazione §8.2) |

---

## 6. Piano incrementale

Ogni milestone si chiude con i suoi gate e con clip per l'Owner quando cambia il comportamento
visibile. È coerente con l'integrazione §12: **prima la dinamica, poi la resa**.

| # | Milestone | Contenuto | Gate |
|---|---|---|---|
| **M0** | Fondamenta di verifica | Correzione di hash, swap-remove dei legami, NaN, impulso alla rottura, `bondK=0`; registro energetico; sorteggio per coppia | V0 |
| **M1** | Rilevatore prima della dinamica | `detector.js` con fixture sintetiche; validazione sul vecchio motore con Regista come verità nota; congelamento | V2 completo |
| **M2** | Particelle eterogenee | Proprietà da distribuzioni con copula; forze di coppia combinate; massa individuale; pannello delle distribuzioni (media, deviazione standard, forma, seed) | V0, V1.5; Esperimenti A e F (prima parte) |
| **M3** | Cicli individuali | Fasi, periodi e ampiezze; varianti sinusoidale, stocastica ed event-driven; accoppiamento `κ` | V1.1–V1.4; anti-orologio; Esperimento B |
| **M4** | Legami selettivi e dinamica dei cluster | Formazione con compatibilità; inerzia emergente; rottura con rilascio contabilizzato e cascate | V6; Esperimenti C e D |
| **M5** | Ciclo emergente completo | Taratura della popolazione per ottenere F→T→A→W→F senza timeline; feedback debole opzionale | V3, V4, V5 sui seed riservati; Esperimento E |
| **M6** | Osservabilità e documentazione | Pannello individuale; heatmap; vista Forze reale; Regista secondario per il video; documento §17 e deliverable 1–7 dell'integrazione §11 | V7 (Owner) |

Rendering cinematografico ed export (spec §14) vengono **dopo** M6.

**Rischio principale (dichiarato):** un sistema con regole stazionarie potrebbe non produrre
spontaneamente un ciclo **completo**. Potrebbe invece stabilizzarsi in Acqua o restare in Fuoco.
L'integrazione lo ammette (Esperimento E: "se il sistema resta bloccato... se le transizioni
richiedono feedback"). In quel caso il report lo dirà apertamente, e l'Owner sceglierà tra
feedback debole, sorgenti attive più forti nei cicli, o regia esplicita.

---

## 7. Decisioni dell'Owner (ratificate il 2026-11-29)

| # | Domanda | Decisione dell'Owner |
|---|---|---|
| O-1 | Soglie di V2–V6 | **Approvate** come proposte |
| O-2 | Deviazioni dalla sequenza | **Nessuna deviazione accettabile** |
| O-3 | Ritmo | Ciclo formato dalle **4 fasi ordinate, di durata circa uguale: ~5 s per fase** (~20 s per ciclo) |
| O-4 | Feedback debole come soluzione finale | **Accettato** |
| O-5 | Ambito del ciclo 008 | **M0 + M1 + M2** |

### 7.1 Conseguenze sulle soglie (derivate, non nuove scelte)

Le decisioni O-2 e O-3 fissano i valori che il §7 lasciava aperti e rendono incoerenti alcune
soglie scritte prima di conoscere il ritmo. Le correzioni sotto sono **derivate** da O-2/O-3;
ogni altra soglia resta come approvata (O-1). Il ciclo 008 le deve confermare con l'Owner
allo Step 2, senza introdurne altre.

| Voce | Prima | Dopo O-2/O-3 | Motivo |
|---|---|---|---|
| V4.1 Ordine | ≥ 80% delle transizioni nel ciclo previsto | **100%** della sequenza dominante: ogni salto (`T→W`) o regressione (`A→T`) fa fallire il seed | O-2 |
| Stati misti | — | Ammessi **solo** fra fasi consecutive (`F→T`, `T→A`, `A→W`, `W→F`) e solo nella mappa **locale**; la sequenza **globale** dominante deve essere esatta | O-2 + integrazione §6.3 (fasi locali restano richieste) |
| V3 stallo | 60 s | **10 s** (2 × durata attesa di fase) | O-3 |
| V4.2 Ricorrenza | ≥ 2 cicli in 10 min | ≥ **24 cicli completi** in 10 min (80% dei 30 attesi) nel 70% dei seed riservati | O-3 |
| V4.3 Durate | CV fra 0,1 e 0,6 | Durata media di ogni fase **5 s ± 1,5 s**; CV fra **0,1 e 0,3**; nessuna fase in media > 1,5× un'altra | O-3 ("uguali circa"); il minimo 0,1 resta come prova anti-orologio |
| V3 dominanza | μ ≥ 0,55 stabile ≥ 3 s | invariato (3 s su 5 s) | compatibile |
| Rilevatore | finestra 2 s, ingresso dopo 1,5 s | **finestra 1 s**, campionamento 0,25 s, ingresso dopo **1 s** | con fasi da 5 s una finestra di 2 s mescola due fasi |

### 7.2 Rischi resi più acuti da O-2/O-3

1. **Ritmo veloce.** Nel prototipo a timeline Terra e Aria duravano 12 s e la condensazione
   richiedeva quasi tutta la fase. Ottenere condensazione, rete mobile e stabilizzazione in
   ~5 s ciascuna, **senza** regia, richiede scale di tempo fisiche (damping, tassi di legame,
   periodi dei cicli) molto più rapide: rischio di instabilità numerica (limite noto `kRep≈40`
   a `dt=1/120`).
2. **Regolarità contro anti-orologio.** Quattro fasi quasi uguali e un ciclo regolare di ~20 s
   sono tipici di un **oscillatore collettivo**. Il test V5 vieta che sia un orologio nascosto
   nei cicli individuali (`R` medio < 0,4). Il meccanismo più plausibile è un oscillatore di
   rilassamento collettivo (accumulo di stress → rottura → dispersione → ricondensazione),
   eventualmente con il feedback debole ammesso da O-4. È un'ipotesi da verificare in M5, non
   una garanzia.
3. **Zero deviazioni.** Con 30 seed riservati e ~30 cicli ciascuno, una sola regressione su
   ~3.600 transizioni fa fallire un seed. Il 70% richiesto in V4.2 resta la tolleranza **tra
   seed**; dentro un seed valido la sequenza deve essere esatta.

Questi rischi non cambiano M0–M2, ma M1 deve dimostrare che il rilevatore distingue fasi da
5 s (V2.2 con un Regista a 5 s per fase) prima di proseguire.
