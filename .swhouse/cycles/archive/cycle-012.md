---
cycle: 012
status: closed
opened: 2026-11-30
closed: 2026-12-01
decision: accepted-with-conditions
conditions:
  - C1 decisione Owner sul segno della coppia (D-012-SIGN)
  - C2 esito del modello (Terra/Aria) prima di G-M3: nessun GA su questo modello
  - C3 ledger M/T (residuo 4,6% -> 33%) + test di residual con conti parziali
  - C4 costo 1,54x > 1,5x
  - C5 strumenti non completati (L Rayleigh, argmax, AC-1212, AC-1214)
  - C6 NRC-A-018 atteso 14/2 misurato 12/3
  - C7 sessioni umane H-001..H-011, D-111a-g, V0.4
  - C8 errore RNG aperto (hash dist)
track: "F — Full"
problem: >
  Il laboratorio Particle Elements ha un rilevatore delle fasi congelato (M1, ciclo 011) e una
  popolazione eterogenea (M2), ma la dinamica è ancora governata da un Regista a timeline con 4
  keyframe: il contrario di quanto richiede GEN_ALGO_req.md (sette forze planetarie cicliche,
  sempre attive, nessun controller di fase). Manca il motore planetario, manca un genoma
  coerente con esso, e la legge di coppia ha un difetto sospetto (H-G1) che blocca selettività
  (AC-1108 negativo) e Aria. Il rapporto G-M0 (docs/particle-elements/gen-algo-g-m0.md) ha
  analizzato, misurato i costi e proposto G-D1…G-D9: ratificate dall'Owner il 2026-11-30.
---

# Ciclo 012 — Programma GEN_ALGO: modello planetario e prova di esistenza dei regimi (G-M1)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 012. Lo Step 1 inquadra il problema; non propone soluzioni.

**Track: F — Full.** Cambio di paradigma del modello dinamico (da Regista a forze planetarie),
nuovo modulo `planets.js`, modifica della legge di coppia, estensione del ledger energetico:
decisioni trasversali a fisica, misura e validazione. Explorer e Destroyer richiesti (superficie
avversariale reale: il GA può codificare uno scheduler nelle fasi `φ_p`, G-D3).

**Confidence:** High sul framing (decisioni G-D1…G-D9 ratificate dall'Owner in sessione;
nessuna soglia nuova inventata qui). Medium sull'ampiezza: vedi *Scope* e *Rischi di framing*.

### Stato di partenza (verificato in sessione)

- `.swhouse/cycles/current.md` **non esisteva**: nessun ciclo aperto. `total_cycles` = 11.
- Il lavoro di G-M0 è **già stato fatto prima dell'apertura formale** di questo ciclo:
  `docs/particle-elements/gen-algo-g-m0.md` (stato PROPOSTA → ora ratificata),
  `lab/tools/bench.mjs` e 14 file in `.swhouse/cycles/evidence-012/`. Questa apertura lo
  regolarizza: **G-M0 è il pre-lavoro del ciclo 012, non un ciclo separato**.
- Decisione Owner (sessione 2026-11-30): **«Ratifica tutte»** G-D1…G-D9.
  - Nota di precisione: G-D9 dichiara *non bloccanti* le deviazioni D-111a…g e V0.4 del ciclo 011;
    **non le ratifica**. La condizione C1 del ciclo 011 resta formalmente aperta (vedi Scope).
- Albero di lavoro con modifiche **non committate**: cicli 002–011 e `lab/` risultano non tracciati
  in git (ultimo commit: ciclo 001). Rischio di perdita di lavoro: segnalato, non risolto qui.

### Problem statement

1. **Il modello vietato esiste, quello richiesto no.** Il Regista a timeline (`lab/src/sim/phase.js`)
   comanda le fasi; la specifica (§1, §3.1, §5.5, §7.3, §11) lo vieta. Non esiste un Planetary
   Force Engine: nessun canale planetario, nessuna forma d'onda `G_p(t)`, nessuna sensibilità
   individuale `S_i,p`, nessun ciclo individuale.
2. **La legge di coppia è sospetta.** Ipotesi H-G1 (da `forces.js`): profilo discontinuo in `r0`
   (salto di ampiezza `kAtt`), equilibrio dentro il nucleo per costruzione ⇒ «rattle» (overlap fino
   all'89% in Aria) e probabile causa del negativo AC-1108. **Nessun esperimento l'ha ancora
   testata.**
3. **Non è noto se il modello può produrre i quattro regimi.** Con forzanti periodiche costanti non è
   garantito che Fuoco/Terra/Aria/Acqua siano raggiungibili (G-M0 §8, Critic C6). Se non lo sono,
   ottimizzare è inutile e va saputo prima del GA.
4. **Il rilevatore è validato solo su dati prodotti da un Regista** (`bceeaf72`): su dinamiche emergenti
   può classificare male; la sua adeguatezza è ignota.

### Why now

- Le decisioni G-D1…G-D9 sono ratificate: il blocco decisionale è rimosso.
- Il costo è misurato (G-M0 §2): throughput sostenuto ≈ 370 individui/min di livello 1 su 8 worker.
  Un GA costruito su un modello non verificato brucerebbe ore di macchina senza informazione.
- Il ciclo 010 ha già mostrato un GA che sovra-adatta i seed di screening: la prova di esistenza a
  basso costo (G-M1c) è la contromisura strutturale proposta dal ciclo 011.

### Scope

**In scope (G-M1 del piano G-M0 §8):**
- **G-M1a** — Test di H-G1: profilo di coppia continuo vs attuale; confronto con la baseline
  `evidence-011` (overlap, meanNN, ledger, suite esistenti). Esito: conferma/refutazione di H-G1 e
  decisione operativa su G-D5.
- **G-M1b** — Planetary Force Engine `planets.js`: 7 canali; pesi log-lineari su componenti (G-D1);
  assegnazione iniziale pianeta→componenti (G-D2); forme d'onda oltre la sinusoide; sensibilità
  `S_i,p` e cicli individuali; nuove componenti M (quantità di moto) e T (tangenziale, non
  conservativa) con conto dedicato nel ledger; test che tutte le forze agiscano insieme; fasi
  iniziali non evolute (G-D3 parte 1).
- **G-M1c** — Prova di esistenza **a mano, senza GA**: per ciascun regime trovare almeno un punto di
  parametri riconosciuto dal rilevatore con controllo visivo. Se un regime è irraggiungibile: si
  ferma e si ridisegna il modello prima del GA.
- Documentazione delle corrispondenze simboliche pianeta→forza (§2): **lavoro del Librarian**, con
  fonti storiche distinte dalle interpretazioni del progetto (G-M0 §3 dichiara di non averlo fatto).
- Aggiornamento di NRC e matrice di validazione per ogni modulo toccato.

**Out of scope (cicli successivi):**
- Algoritmo genetico, NSGA-II, scheduler a tre livelli, archivio degli individui (G-M3).
- Indicatori mancanti e validazione del rilevatore su 30–50 corse emergenti (G-M2): in G-M1c il
  rilevatore si **usa** come strumento, senza modificarlo (una modifica invalida V3–V6, regola del freeze).
- Modulazione dell'inerzia (componente I), interazioni tra coppie di pianeti, armoniche secondarie,
  matrice dei pesi libera (stadi 2–3 del genoma).
- Test di ablazione causale e controllo a modulazione congelata come *gate* (G-D3 parti 2–3: servono
  ai finalisti, G-M5). In G-M1c il controllo congelato può essere solo *informativo*.
- WebAssembly/WebGPU (G-M0 §2.6: non giustificati).
- Ratifica delle deviazioni D-111a…g e V0.4 (restano all'Owner; non bloccanti per G-D9).
- Commit/organizzazione del repository.

**Complexity estimate:** High
**Rationale for estimate:** tocca motore, ledger, legge di coppia e rilevatore insieme, e l'esito
di G-M1c può essere negativo e riaprire il modello.

### Rischi di framing (da affrontare nei passi successivi, non risolti qui)

- **R1 — Ambiguità ordine/tempo (G-D3).** La specifica vuole ripetibilità e assenza di timer;
  G-D3 dichiara una tensione e rimanda il confine all'Owner. La ratifica «tutte» accetta la
  proposta (ordine deve ripetersi, tempo deve dipendere dallo stato) ma **non fissa un criterio
  misurabile**. Va definito prima di G-M1c, altrimenti «il regime è raggiunto» non è falsificabile.
- **R2 — Possibile esito negativo come risultato valido.** Il ciclo può chiudere con «i quattro
  regimi non emergono dal modello G-D1/G-D2»: sarebbe un risultato, non un fallimento di esecuzione.
- **R3 — Estensione del ledger con forze non conservative (T).** Il vincolo V0.4 (residuo
  energetico ~4–5%) è già escalation aperta; T può peggiorarlo. Il conto dedicato è requisito, non ottimizzazione.
- **R4 — Contaminazione delle misure di costo.** Le stime di budget vengono da una macchina con
  throttling (G-M0 §2.2, ipotesi non verificata su alimentazione/piano energetico).

### Context check

- **Memory consultata:**
  - `memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md`,
    `…cycle-008-owner-genetic-search-suggestion.md`, `…cycle-011-m1-detector-m2-population.md`
  - `memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md`,
    `…cycle-009-independent-energy-accounts.md`, `…cycle-010-hierarchical-fitness-phase-floors.md`,
    `…cycle-011-measure-selectivity-before-saturation.md`, `particle-force-model-and-regimes.md`
  - `memory/errors/…cycle-010-screening-overfit-and-v04-residual.md`,
    `…cycle-011-exclusion-core-rattle-and-unmeasured-claims.md`
  - Lezioni applicate nel framing: *freeze observer before tuning* (il rilevatore non si tocca in
    G-M1c); *no number without evidence* (ogni numero di G-M0 è marcato misurato/stima/ipotesi;
    H-G1 è dichiarata **non testata**); *overfit dello screening* (seed di selezione ≠ riservati).
- **Validation matrix:** il ciclo produce deliverable del laboratorio (`lab/`), non un deployment.
  La matrice (`last_updated` 2026-11-30) copre i target P5/P7/P8; **verificare allo Step 9** che
  qualsiasi nuovo target di G-M1 (es. pannello planetario nella UI) vi sia mappato prima di
  aggiungere item Type-H (regola di co-evoluzione).
- **NRC H-item check (obbligatorio):**
  - *Module trigger:* il ciclo modificherà `lab/src/sim/forces.js`, `lab/src/sim/engine.js`,
    `lab/src/sim/ledger.js`, nuovo `lab/src/sim/planets.js`, `lab/src/sim/population.js`
    (modulo NRC: «Particle lab (cycle 006)» = `lab/`). Triggerati: **NRC-H-009** (performance/
    estetica/scelta del modello, FAILED su P8 + P5/P7 PENDING_HUMAN) e **NRC-H-010** (approvazione
    umana delle fasi, PENDING_HUMAN dal ciclo 010; coincide con la condizione C3 del ciclo 011).
    Il perimetro è dedotto dai file che il piano G-M1 dichiara di toccare, **non** da un diff
    (il codice non è ancora scritto): va **riverificato con `git diff` allo Step 9**.
  - *Age trigger (≥5 cicli):* **NRC-H-001…H-008** sono PENDING dai cicli 001–005, età 7–11 cicli:
    superano la soglia. Il protocollo prevede «>5: escalate to operator». H-001…H-006 riguardano la
    pagina `transiti.html` e H-007/H-008 il sito, **moduli che questo ciclo non tocca**; ma l'age
    trigger si applica «a prescindere dal modulo». H-009 (ciclo 006, età 6) e H-010 (ciclo 010, età 2)
    rientrano per modulo.
  - **Conseguenza dichiarata al Owner:** per il protocollo, un ciclo che scatena l'age-5 **non può
    essere ACCEPTED** senza evidenza che gli H-item triggerati siano stati eseguiti (o convertiti
    H→A). Non propongo di aggirarlo: all'Arbiter resteranno DEFERRED/ACCEPTED WITH CONDITIONS.
    Si chiede all'Owner una decisione esplicita (vedi sotto).
- **Cognitive diversity note:** dopo gli Step 3–6 verificare se qualche passo riformula solo il
  precedente (sistema single-model: tutti i ruoli usano `agw/claude-sonnet-5-5`). Nota di rischio
  specifico: il rapporto G-M0 è stato scritto dalla stessa istanza che ora deve criticarlo
  (Critic/Destroyer). Richiedo che lo Step 5 attacchi in particolare G-D1 (log-lineare) e G-D2
  (assegnazione) **come ipotesi non verificate**, non come decisioni acquisite.

### Domande per l'Owner (non bloccano lo Step 2)

1. **H-item vecchi (H-001…H-008).** Le pendenze di `transiti.html` e `site/` bloccano formalmente
   questo ciclo per il protocollo. Opzioni: eseguire una sessione di validazione; dichiararle
   fuori perimetro con motivazione scritta; convertirle in Type-A dove possibile.
2. **Criterio ordine/tempo (R1).** Serve un criterio misurabile per «il tempo di transizione
   dipende dallo stato, non da un timer» prima di G-M1c.

### Prossimo passo

Step 2 — **PRODUCT OWNER** (valore, criteri di accettazione, contenuto vs resa visiva).
*Modello di esecuzione:* l'Owner ha ordinato (2026-11-30, dopo la scrittura dello Step 1) la deroga
**D-012-EXEC**: tutti gli step nella stessa sessione (`.swhouse/memory/decisions/2026-11-30-single-session-cycle-derogation.md`).
Il ciclo 012 è il primo ciclo che la applica: la sua verifica sperimentale è compito dello Step 11.

---
*Step 1 scritto dal COORDINATOR — 2026-11-30. Cicli precedenti archiviati: 001–011.*

**Decisioni Owner in sessione (2026-11-30), dopo lo Step 1:** (1) procedere con tutti gli step nella stessa
sessione; (2) gli H-item vecchi **H-001…H-008 restano PENDING → il ciclo può chiudere solo DEFERRED o ACCEPTED
WITH CONDITIONS, non ACCEPTED**; (3) il criterio ordine/tempo lo propone il Product Owner come *default*,
da ratificare.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *Esecuzione: inline (stessa istanza del Coordinator).*

**Confidence:** Medium. Il valore è chiaro; i valori numerici dei criteri sono **calibrazioni**, non gate di progetto.
**Assumptions:**
- Chi giudica è l'Owner (ricercatore/committente): vuole sapere *se* l'idea regge prima di spendere ore di GA.
- Un risultato negativo ben documentato vale quanto uno positivo (Art. 5; il ciclo 011 ha già accettato un negativo con condizioni).
- La resa visiva finale dei quattro regimi la giudica un umano (spec §14: «la qualità visiva e l'approvazione umana restano criteri di accettazione»).
- Il rilevatore `bceeaf72` si usa come strumento invariato; i suoi limiti su dinamiche emergenti sono ignoti e vanno dichiarati, non corretti qui.

### Value statement
**Who:** l'Owner/ricercatore del programma GEN_ALGO; secondariamente i cicli G-M2…G-M5, che costruiscono sul modello.
**Problem:** oggi il laboratorio *comanda* le fasi (Regista), cioè fa ciò che la specifica vieta; manca un motore a sette
forze planetarie e non si sa se un tale motore possa produrre i quattro regimi. Il difetto di legge di coppia (H-G1) è
un'ipotesi non testata che blocca selettività e Aria.
**Impact of solving it:** (a) un motore planetario funzionante, deterministico, con ledger onesto; (b) una risposta
*empirica* a «i quattro regimi sono raggiungibili da questo modello?» **prima** di spendere ≈1,4 h per ogni GA da 10 000
valutazioni (G-M0 §7 [stima]); (c) la conferma o la smentita di H-G1.
**Impact of NOT solving it:** si resta con un Regista che la specifica non ammette, oppure si lancia un GA su un modello
che potrebbe non poter produrre il risultato — il ciclo 010 ha già mostrato un GA che sovra-adatta e viene respinto.

### Definizione di «risolto» (contenuto, separato dalla resa)

Il ciclo è riuscito se **ogni domanda ha una risposta con evidenza**, positiva *o negativa*: H-G1 (sì/no), «i sette canali
operano insieme senza controller» (sì/no), «ciascun regime è raggiungibile e riconosciuto» (sì/no per regime). **Non** è
richiesto che il ciclo completo F→T→A→W→F emerga: è obiettivo di G-M3…G-M5.

### Acceptance criteria — CONTENUTO

| ID | Criterion (osservabile, binario) | Priority |
|----|-----------|---------|
| AC-1201 | **H-G1 testata.** Un esperimento *appaiato* (stessi seed, stessa popolazione) confronta il profilo attuale e un profilo continuo (attrazione nulla in `r0` e in `rc`, forza nulla all'equilibrio `r0`) su overlap, meanNN, residuo del ledger e suite. L'esito (confermata / refutata / inconclusiva) è scritto con file di evidenza in `evidence-012/`. Il profilo di default **non cambia** se il test non conferma H-G1 (il passaggio a G-D5 richiede l'evidenza). | Must |
| AC-1202 | **Non regressione legacy.** Con la modalità planetaria spenta: `sim 27/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0` invariati; `Detector.configHash()` = `bceeaf72` e hash di stato legacy identico al prima (stesso seed). | Must |
| AC-1203 | **Sette canali, sempre attivi.** Test: in una corsa planetaria ciascuno dei 7 canali ha contributo di modulazione non nullo a ogni campione e nessun canale viene spento in funzione del regime riconosciuto. | Must |
| AC-1204 | **Nessun controller.** In modalità planetaria nessuna fase/timeline determina i parametri; il motore non legge il rilevatore né alcuna etichetta di regime (test statico + test di indipendenza: cambiare il rilevatore non cambia l'hash di stato). | Must |
| AC-1205 | **Determinismo.** Stesso genoma + seed ⇒ stesso hash completo; le fasi iniziali `φ_p` derivano dal seed (non sono geni, G-D3.1); i nuovi array di stato sono nel registro e nell'hash. | Must |
| AC-1206 | **Eterogeneità.** Le sensibilità `S_i,p` (7) e i cicli individuali (`ε_i,p`, `φ_i,p`) sono estratti da distribuzioni dichiarate; le statistiche *realizzate* sono riportate (CV, correlazioni); il parametro d'ordine di sincronizzazione dei cicli è misurato e riportato. | Must |
| AC-1207 | **Ledger onesto con M e T.** M conserva la quantità di moto (test isolato); T ha un conto dedicato indipendente (`accelWork`), non è assorbita nel residuo; il residuo energetico è *riportato*, **senza dichiarare V0.4 risolto**. | Must |
| AC-1208 | **Costo misurato.** ms/substep della modalità planetaria vs legacy a pari N, sustained, 3 ripetizioni, con file di evidenza. Calibrazione proposta: ≤ 1,5× (G-M0 stimava ≈ +10%). Se superata: segnalata, non nascosta. | Should |
| AC-1209 | **Prova di esistenza (G-M1c).** Per ciascun regime, un punto di parametri *trovato a mano, senza GA*, con modulazione costante, per cui il rilevatore congelato assegna il regime a ≥ 80% dei campioni di una finestra ≥ 6 s su **3 seed** (calibrazione, V2.2 usava 100% con un Regista), senza flag di scorciatoia (`escaped=0`, né `frozen` né `rigid`, overlap ≤ soglia cosmetica 45%). Se un regime non è raggiungibile: **negativo registrato** con i tentativi, e decisione di ridisegno all'Owner. | Must |
| AC-1210 | **Raggiungibilità dai canali.** I quattro punti di AC-1209 sono confrontati con il *campo di modulazione* ottenibile dai canali (base × modulazione limitata, sia log-lineare G-D1 sia lineare con soglia a 0): per ciascun parametro, dire se i quattro punti stanno entro un'unica base modulata. Esito riportato (sì/no/parziale). Questo misura il rischio «il modello G-D1 non può visitare i quattro regimi» *senza* GA. | Must |
| AC-1211 | **Criterio ordine/tempo (default proposto, vedi sotto)** implementato come *strumento di misura* informativo, non come gate di G-M1. | Should |
| AC-1212 | **Documento delle corrispondenze simboliche** (§2): le fonti storiche sono citate e distinte dalle interpretazioni del progetto; ogni citazione è verificata o marcata *non verificata*. | Should |
| AC-1213 | **Nessun numero senza evidenza.** Ogni valore misurato citato nel record del ciclo ha un file in `evidence-012/` o il comando che lo riproduce (proposta del ciclo 011, Step 11). | Must |

### Acceptance criteria — RESA VISIVA (separati)

| ID | Criterion | Priority |
|----|-----------|---------|
| AC-1214 | Per ciascun regime raggiunto in AC-1209 esiste un fotogramma con protocollo identico a `capture.mjs` (stessa risoluzione/inquadratura) in `evidence-012/frames/`. | Should |
| AC-1215 | Il giudizio visivo umano sui fotogrammi è `PENDING_HUMAN` (nuovo NRC-H-011 + target nella matrice di validazione). L'autore (single-model) **non** lo promuove: può solo annotare le proprie osservazioni come *autovalutazione*, marcata tale (rischio di compiacenza, ciclo 010). | Must |
| AC-1216 | La pagina `lab/particle-elements.html` continua ad aprirsi senza errori di console (NRC-A-017 `nan:false`, `litPixels ≫ 0`). | Must |

### Criterio ordine/tempo — default proposto (D-012-T, **ipotesi da ratificare**)

La specifica vuole che l'*ordine* dei regimi si ripeta (§7.3) e che il *tempo* di transizione non sia dettato da un timer
(§5.5, §11). Poiché *tutte* le forzanti planetarie sono funzioni del tempo, «dipendere dal tempo» non può essere il
discriminante: serve distinguere **forzante** da **scheduler**. Proposta, tre misure, nessuna soglia assoluta definitiva:

1. **Ordine (O):** su K semi di nuisance (posizioni iniziali e `φ_p` diversi), la sequenza di regimi del rilevatore
   (run-length, persistenza ≥ 3 s) contiene i quattro regimi nell'ordine ciclico F→T→A→W (partenza libera) in ≥ 2/3 dei semi.
2. **Aggancio di fase (L):** per ogni transizione, la fase di ciascun canale `φ_p(t_evento) mod 2π`; la concentrazione
   circolare (Rayleigh, R ∈ [0,1]) tra semi. Un canale con R ≥ 0,8 *sul quale* l'evento accade a istanti diversi tra semi è un
   **candidato scheduler** (la transizione la comanda quel canale); R basso è compatibile con innesco da stato interno.
3. **Causalità (C):** *solo per i finalisti* (G-M5): ablazione della componente E dopo il regime Acqua; se la transizione
   Acqua→Fuoco non si sposta, è forzata (G-D3.2, già ratificata).

In questo ciclo si implementano O e L come strumento di misura (AC-1211); C resta a G-M5. **Il confine «forzante vs
scheduler» è una decisione di giudizio dell'Owner**: questo ciclo fornisce la misura, non la sentenza. Le soglie 2/3, 3 s,
0,8 sono **calibrazioni**, non verità.

### UX Coherence Check
Il ciclo **non aggiunge input utente né pannelli**: `params.js` accetta una nuova chiave opzionale di configurazione, non
esposta in UI; la pagina resta com'è (AC-1216). Il checklist `protocols/ux-coherence.md` non si applica a G-M1; sarà richiesto
quando una UI planetaria entrerà in scope (G-M2/G-M3, dashboard §10). *Evidenza:* nessuna modifica prevista a `page.template.html`,
`ui/panels.js`, `app.js` salvo l'adeguamento minimo se il Regista viene sostituito nella pagina — **da decidere allo Step 3** e,
se avverrà, ricontrollare con UX check.

### Out of scope
GA e scheduler (G-M3); indicatori mancanti e validazione del rilevatore su corse emergenti (G-M2); inerzia (componente I),
interazioni tra coppie di pianeti, armoniche secondarie come geni; ablazione causale come gate; qualsiasi tuning del
rilevatore; V0.4; ratifica D-111a…g; WebAssembly/WebGPU; UI planetaria; organizzazione del repository git.

---
*Step 2 scritto dal PRODUCT OWNER — 2026-11-30.*

---

## ESCALATION TO OWNER — D-012-SIGN (2026-11-30, dopo lo Step 2, prima dello Step 3)

[COORDINATOR]: Mentre preparavo G-M1a ho verificato su una coppia isolata che il motore faccia ciò che `forces.js`
dichiara. **Non lo fa: il segno della forza di coppia è invertito.** Dettagli, comandi e limiti in
`memory/errors/2026-11-30-cycle-012-pair-force-sign-inverted.md`; evidenza in `evidence-012/pair-sign-*`.

**Fatti misurati** (suite esistenti rieseguite: tutte verdi, quindi nessun test fissa il segno):
- `r<r0` (la «repulsione»): la coppia si **attrae e si attraversa** (separazione 0,74 → −0,79 in 0,5 s).
- `r0≤r<rc` (la «attrazione»): la coppia si **respinge** (2,03 → 2,88).
- Il ledger (`pairPotential`) concorda col motore solo per `r>r0`; per `r<r0` il segno è opposto.
- Con il segno «corretto» (patch in memoria, `lab/` intatto) la deriva energetica di una coppia isolata va al 153% e la corsa
  di default collassa (overlap 89–95% contro 20–36%): **non è un one-liner**, il potenziale del ledger va riscritto insieme.

**Non dimostrato:** che sia la causa del «rattle» e di AC-1108; quanto dei risultati dei cicli 006–011 dipenda dal segno invertito.

**Perché blocca:** (a) G-M1a testava H-G1 (profilo discontinuo); con questo difetto l'ipotesi va riformulata (2×2: segno ×
profilo). (b) G-M1c cerca i regimi con il rilevatore congelato: farlo sul segno attuale significa cercare dentro una fisica
non documentata; farlo sul segno corretto significa un **cambio di modello** che la specifica (§15) vuole presentato *prima*
dell'implementazione, e che rompe AC-1202 (hash legacy identico) e rende da rileggere la validazione V2 del rilevatore.
(c) Il Product Owner non può aggiungere/cambiare criteri dopo lo Step 2 senza riaprire il ciclo: serve la tua decisione.

**Blocking:** yes.

Opzioni (nessuna eseguita):

| Opz. | Cosa | Costo / rischio |
|---|---|---|
| A | **Correggere il segno e riscrivere `pairPotential`**, poi ricalibrare Regista/rilevatore/test | Cambia tutta la fisica dei cicli 006–011; V2 va rieseguito (hash `bceeaf72` resta ma l'evidenza è stata prodotta su dinamica diversa); gate AC-1202 da ridefinire |
| B | **Solo misura**: il ciclo 012 esegue il fattoriale 2×2 su copie in memoria, non cambia `lab/`, e il fix diventa un ciclo successivo con le decisioni G-D5 ripresentate | Più lento, nessun rischio sul codice; G-M1b (`planets.js`) può partire perché modula coefficienti, non il segno |
| C | **Dichiarare il segno attuale come il modello** (documentare e testare che «r<r0 attrae, r>r0 respinge») e proseguire | Contraddice la specifica e il pattern in memoria; il modello planetario poi eredita un nucleo attrattivo |

*Raccomandazione (non decisione): B.* Il cambio fisico è la decisione più grande del programma e non è stata ancora misurata
in modo causale.

---
**Risoluzione (Owner, 2026-11-30): opzione B — «solo misura».** Il ciclo riprende. Non modifica il segno in `lab/`.

---

## Step 2 — Addendum del Product Owner (riapertura per D-012-SIGN = B)

[PRODUCT OWNER]: *inline.* La decisione dell'Owner e due difetti trovati (segno della coppia; sovrapposizione dei canali RNG,
`memory/errors/2026-11-30-cycle-012-*`) cambiano tre criteri. Nessun criterio è aggiunto in silenzio: è questa la riapertura.

| ID | Modifica | Motivo |
|----|----------|--------|
| AC-1201 | **Sostituito:** esperimento fattoriale 2×2 *appaiato* (segno {attuale, corretto} × profilo {discontinuo attuale, continuo}) su copie in memoria; metriche per fase del Regista di default: overlap, meanNN, rgRatio, legami, residuo del ledger (per le varianti con potenziale coerente), etichette del rilevatore. Esito per ipotesi: **H-G1** (profilo) e **H-SIGN** (il segno spiega il rattle). `lab/src` non cambia per il segno. | D-012-SIGN = B |
| AC-1202 | **Precisato:** l'identità dell'hash legacy/`dist` è verificata contro `evidence-012/legacy-baseline.before.json` (6 hash + `bceeaf72`) *prima e dopo* ogni modifica del motore. | baseline catturata prima di toccare il codice |
| AC-1209 | **Precisato:** i risultati sono etichettati **«sul modello attuale (segno invertito)»**; dove costa poco si ripetono sulla variante a segno corretto come controllo di sensibilità. Nessuna conclusione di raggiungibilità vale come «il modello corretto può/non può». | il segno invertito rende ambigua l'interpretazione |
| **AC-1217** (nuovo, Must) | Il nuovo generatore delle sensibilità usa canali RNG a passo ≥ 3 e un test verifica |r| tra proprietà < 0,05 su N ≥ 20000. | errore RNG (correlazioni 0,3–0,67) |
| **AC-1218** (nuovo, Must) | Un test di *direzione* e un test `F = −dU/dr` per differenze finite sul motore reale entrano nella suite **come test dello stato attuale documentato** (cioè che il difetto è *noto e fissato dal test*: il test atteso rosso/verde è dichiarato, non nascosto). | lezione dell'errore del segno |

Su AC-1218: il test non può passare sul codice attuale se descrive la fisica documentata. Si implementa come **test di caratterizzazione**
del comportamento attuale (`r<r0` attrae, `r>r0` respinge) con nome esplicito *KNOWN-DEFECT D-012-SIGN* — così il difetto
non può cambiare silenziosamente (né in meglio né in peggio) e il fix futuro dovrà invertire il test consapevolmente.

*Conseguenza sul perimetro dell'Arbiter:* i due errori registrati restano **condizioni aperte** della chiusura.

---

## Step 3 — Architect

[ARCHITECT]: *inline.* Leggo Step 1, Step 2 + addendum, `forces.js`, `engine.js`, `population.js`, `registry.js`, `ledger.js`, `phase.js`,
`detector.js`, `params.js`, `gen-algo-g-m0.md`, memoria (`particle-force-model-and-regimes`, `independent-energy-accounts`,
`freeze-observer-before-tuning`, `cycle-011-measure-selectivity-before-saturation`) e i due errori nuovi.

**Confidence:** Medium. La struttura è chiara; due ipotesi di fondo (G-D1 log-lineare, G-D2 assegnazione) sono ratificate ma **non verificate**.
**Assumptions:**
- Il motore resta single-thread, dt = 1/240, griglia spaziale esistente; nessun nuovo file fuori da `lab/`.
- Il rilevatore `bceeaf72` è invariato e non referenziato dal motore (seam di purezza).
- Il segno della coppia **non** si tocca in `lab/src` (D-012-SIGN = B): `planets.js` modula coefficienti e non dipende dal segno.
- La modalità planetaria è **opt-in** (`config.planets`): senza di essa il motore deve restare bit-identico (AC-1202).

### Problem decomposition

| Componente | Responsabilità | Nuovo? | Dipende da |
|---|---|---|---|
| `lab/src/sim/planets.js` | tabelle d'onda zero-media, sensibilità `S_i,p`, `ε_i,p`, `φ_i,p`, moltiplicatori efficaci per particella ogni 8 substep | sì | `rng.js`, `population.js` (solo per le convenzioni) |
| `engine.js` (rami `if (this.planets)`) | usa i moltiplicatori efficaci; componenti M e T nel ciclo di coppia; conti `planet`, `mom`, `tang` nel ledger | modificato | `planets.js`, `forces.js` |
| `forces.js` `pairCoeffs` | unica fonte dei coefficienti di coppia, anche in modalità planetaria, anche per i valori «vecchi» (ΔU) | modificato | — |
| `registry.js` | campi larghi (`7·n`) in stato; moltiplicatori in derivati | modificato | — |
| `params.js` | validazione di `config.planets` (whitelist, limiti, stabilità peggiore) | modificato | — |
| `ledger.js` | tre nuovi conti inclusi in `residual()` | modificato | — |
| `lab/tools/pair-factorial.mjs` | esperimento 2×2 con patch **in memoria** (`vm`) | nuovo | `loadcore.mjs`, `detector.js` |
| `lab/tools/regimes.mjs` | G-M1c: raggiungibilità analitica (AC-1210) + ricerca guidata a mano + misure O/L (AC-1211) | nuovo | `planets.js`, `detector.js` |
| `lab/tests/planets.test.mjs` | AC-1203…1207, 1217, 1218 | nuovo | tutto sopra |
| `docs/particle-elements/planetary-symbolism.md` | corrispondenze simboliche, fonti vs interpretazioni (AC-1212) | nuovo | Librarian |

**Interfaccia dei moltiplicatori** (la parte che decide tutto): per ogni particella *i* e componente *c*

```
m_i,c(t) = exp( clamp( Σ_p W[p][c] · A_p · S_i,p · g_i,p(t) , −L, +L ) ),   g ∈ [−1, 1] zero-media
g_i,p(t) = (1−κ)·w_p(2π t / T_p + φ_p) + κ·w_p(2π t / (T_p(1+ε_i,p)) + φ_p + φ_i,p)
```
`φ_p` dal seed di valutazione (non gene, G-D3.1); `L` clamp esplicito e contato; `W` ∈ {−1,0,+1} dalla tabella G-D2.
I moltiplicatori entrano nel motore **dove entrano oggi i moltiplicatori della popolazione**: `repE = repM·m_R`, `attE = attM·m_A`,
`rhoE = rhoM·m_ρ`; `noiseE`, `dampE`, `formE`, `breakE`, `stressE` per i rami corrispondenti; `kM`, `kT` base × `m_M`, `m_T`.

### Approach A — Moduli per-particella dentro il motore (raccomandato)
`planets.update` riempie array `Float64Array(n)` ogni 8 substep (O(7·N)); `pairCoeffs` legge `repE/attE/rhoE` (e le copie «vecchie» per
il ΔU del conto `planet`). Il ciclo di coppia gestisce M e T con i coefficienti per-coppia (media). Tutto sotto un solo ramo opt-in.
**Trade-offs:** (+) preserva `S_i,p` per-particella (§4.1) e la fonte unica `pairCoeffs`; (+) il costo misurato G-M0 (+≈10%) si applica;
(+) il legacy è identico per costruzione. (−) tocca l'anello caldo (rischio di regressione e di deottimizzazione V8, G-M0 §2.4);
(−) il ΔU della modulazione richiede due valutazioni dei coefficienti nei substep di refresh (≈ +1/8 del costo di coppia, da misurare).

### Approach B — Driver planetario esterno che muta i parametri *globali* (come il Regista, ma con 7 canali)
Un oggetto fuori dal motore calcola `p(t)` (i 14 parametri di fase) dai sette `G_p(t)` e lo passa al motore dove oggi passa `phase.at(t)`.
**Trade-offs:** (+) nessun cambio dell'anello caldo; (+) riusa `phase.js` quasi intatto; (+) il conto `regia` esiste già.
(−) **perde `S_i,p` per-particella**: tutte le particelle rispondono uguale ⇒ viola §4.1 e si riduce a un Regista con forme d'onda diverse;
(−) è esattamente il pattern che la specifica vieta, travestito (la differenza è solo che le fasi non sono «etichette»).

### Esperimento G-M1a — come eseguirlo
- **Raccomandato:** patch in memoria con `vm` + override di `PE.Forces.pairForce/pairPotential`, come nelle prove del segno; `lab/` non cambia.
  Il potenziale della variante a segno corretto è `U = −kAtt·span(1−u)²/2` per `r≥r0` (buca negativa) + `kRep(r0−r)²/(2r0)` sotto, derivato da `F = −dU/dr`.
  Il profilo continuo: `F(r≥r0) = −kAtt·sin(πu)` (nulla in `r0` e in `rc`; equilibrio in `r0` per qualsiasi `kAtt`), `U = −kAtt·span/π·(1+cos πu)`.
- *Alternativa scartata:* opzione di configurazione `pairLaw` nel motore: aggiunge codice di produzione per un esperimento e invita a lasciarla.

### Recommendation
**Approach A.** B è l'unico modo di evitare l'anello caldo ma sacrifica il requisito centrale (eterogeneità per particella) e riproduce il
Regista. Mitigazioni obbligatorie di A (da verificare, non da asserire): hash legacy/`dist` identici (baseline già catturata),
costo misurato a 3 ripetizioni, un solo punto di verità dei coefficienti, nessuna lettura del rilevatore nel motore, array larghi nel registro.
Ordine di lavoro: (1) G-M1a fattoriale (misura, sola lettura); (2) `planets.js` + test; (3) G-M1c; (4) costo.

### Cosa il rapporto G-M0 dava per acquisito e qui è riaperto
1. **«il rattle è un limite di profilo (H-G1)»** — il segno invertito è un'altra spiegazione plausibile: il fattoriale le separa.
2. **«i generatori di popolazione sono riusabili»** — non per i canali RNG attuali (errore registrato): il nuovo generatore usa passo 3.
3. **«`φ_p` non evolute basta contro lo scheduler»** — non basta se la *forma d'onda* o `T_p` possono codificare un'impulso con ritardo di
   avvio fisso; resta compito di L (Rayleigh) in G-M1c e di C in G-M5.

---
*Step 3 scritto dall'ARCHITECT — 2026-11-30.*

---

## Step 4 — Explorer

[EXPLORER]: *inline.* Divergente: non valuto fattibilità.

**Confidence:** N/A. **Assumptions:** none required.

### Alternative 1 — Diagramma di fase prima delle forzanti
**Technique:** inversione del problema (partire dal risultato).
**Idea:** prima di modulare, scansionare a modulazione nulla il piano `(kAtt/kRep, noise/damping)` × `bondForm` con N=60, 6–10 s, e costruire una
mappa «quale regime vede il rilevatore»; poi scegliere la base `θ⁰` come punto vicino a un incrocio di confini, e dimensionare le ampiezze
`A_p` perché la modulazione *attraversi* i confini. Il GA (G-M3) parte da un punto di cui si conosce la geometria.
**Why it is worth considering:** trasforma «sperare che i regimi emergano» in «sapere dove stanno i confini», a costo di ~100 corse brevi (G-M0: ≈ 1 minuto-macchina).

### Alternative 2 — Spazio al posto del tempo: sette campi che si muovono
**Technique:** cambio di dominio (da cicli temporali a campi spaziali).
**Idea:** ogni pianeta è una sorgente (un'onda viaggiante o un punto mobile con raggio d'azione) che modula localmente i coefficienti delle
particelle vicine; i regimi coesistono in zone diverse del campo (Fuoco vicino a Marte, Acqua dove Saturno e Venere si sovrappongono) e
migrano. Nessun tempo globale: il ciclo è il passaggio dei campi.
**Why it is worth considering:** aggira il collo di bottiglia «un solo stato globale per istante» — il rilevatore ha già una mappa locale a celle.

### Alternative 3 — Periodi dal cielo vero
**Technique:** vincolo da dominio (l'oggetto del sito è l'effemeride).
**Idea:** non evolvere i periodi: `T_p` in rapporto ai periodi siderei reali (Luna 27,32 d : Mercurio 87,97 d : Venere 224,7 d : Sole 365,25 d :
Marte 686,98 d : Giove 4332,6 d : Saturno 10759 d), riscalati; le **fasi iniziali dall'effemeride** di una data. Il genoma perde 7 geni e
guadagna una data come nuisance; l'incommensurabilità delle frequenze viene gratis.
**Why it is worth considering:** rapporti molto sbilanciati (Saturno : Luna ≈ 394:1) producono forzanti lente e rapide insieme — forse proprio la scala temporale mancante tra «agitazione» e «struttura».

### Alternative 4 — Il ciclo come oscillatore di rilassamento interno
**Technique:** analogia con sistemi eccitabili (Fitzhugh–Nagumo, termostati).
**Idea:** forzanti *deboli*; la successione Fuoco→Terra→Aria→Acqua→Fuoco la produce la **dinamica lenta dello stato interno** (accumulo di
energia `stress` fino alla rottura a cascata, ricondensazione per smorzamento), con le sette forze che spostano soglie e tempi, non il regime.
**Why it is worth considering:** è la lettura più fedele di §5.5 («la transizione deve derivare dalle dinamiche interne») e rende O/L misurabili senza timer.

### Alternative 5 — Mappa saturante invece di esponenziale
**Technique:** violare un vincolo (G-D1 è log-lineare).
**Idea:** `m = base · (1 + tanh(Σ …))` o `softplus`, che raggiungono davvero ≈0 (`kAtt = 0` in Fuoco, `bondForm = 0`, `noise = 0` in Acqua), mentre `exp` non vale mai 0.
**Why it is worth considering:** le quattro chiavi di fase del Regista contengono zeri esatti; con `exp` quelli sono raggiungibili solo come rapporti di 1:20 o peggio.

### Challenge to Architect's recommendation
**Assunzione sfidata:** «i quattro regimi si visitano modulando *nel tempo* i parametri di *una* legge fissa, con lo stesso stato globale per tutte le particelle».
Rimossa: (a) l'Approach A diventa un caso speciale di campo uniforme di Alternative 2; (b) la domanda di G-M1c «esiste un punto per regime» diventa
«esiste un campo con quattro zone», cioè il Fuoco e l'Acqua possono *convivere* anziché succedersi; (c) il rilevatore globale (un'etichetta per istante)
è lo strumento sbagliato per un sistema a zone — serve la mappa locale (già presente, non validata). **Rischio per il piano:** se l'Owner vuole la *successione*,
l'approccio spaziale non la dà; se vuole *emergenza*, il temporale con parametri globali può non bastare.

---
*Step 4 scritto dall'EXPLORER — 2026-11-30.*

## Step 5 — Critic

[CRITIC]: **Execution: inline** (*due tentativi di subagent interrotti dall'ambiente — vedi Step 11; l'indipendenza dal Destroyer non è strutturale, solo temporale: gli script non si sono visti*). Script e output: `evidence-012/step5-critic/` (`x1_hash`, `x2_const`, `x3_sigreach`, `x4_fire`, `x5_regimes`).

**Confidence:** Medium (misure reali sul motore attuale; l'oggetto — `planets.js` — non esiste ancora).
**Assumptions:** ho criticato sul comportamento *misurato* del motore e del rilevatore attuali, non su `planets.js` (non implementato). Considero G-D1 e G-D2 come ipotesi da confutare (richiesta dello Step 1), non come decisioni acquisite.

### Fatto nuovo che domina la critica: a parametri costanti i regimi di riferimento NON si mantengono
`x2_const` (chiavi di `VKEY`, `transition=0`, N=400, 24 s, seed 1/7/42):

| chiave costante | regime emesso | overlap | meanNN |
|---|---|---|---|
| Fire | fire 100% | 0,13–0,19 | 0,85 |
| Earth | **water** 67–98% (mai earth) | 0,10 | 1,11 |
| Air (`flow=10`) | air 100% | **0,94** | 0,11 |
| Water | **fire** 98% | 0,30–0,38 | 0,67 |

Cioè: **solo Fire si mantiene**; Earth diventa Water, Water diventa Fire, Air «funziona» solo perché il flusso impedisce il collasso che il segno di coppia causerebbe — e resta un grumo con overlap 94%. Questo era già implicito nel ciclo 011 (le chiavi di validazione di `detect.mjs` sono *diverse* dai default di pagina), ma qui è **quantificato a parametri costanti**, che è esattamente la condizione della prova di esistenza G-M1c.

### Approach A — Moduli per-particella nel motore
| Finding | Severity | Mitigation |
|---|---|---|
| **F5-1.** AC-1209/1210 assumono che a un punto di parametri corrisponda un regime. `x2_const` mostra che le chiavi stesse non lo fanno: la «base θ⁰ + modulazione» di G-D1 dovrebbe visitare punti che *da soli* già non stanno nel regime. La matrice `U` (punti AC-1209 vs campo modulato) è quindi quasi vuota o piena di etichette instabili. | **Critical** | ridefinire AC-1209: invece di «un punto per regime» con modulazione costante, «una *traiettoria* con persistenza ≥ N s per regime» (il tempo è la variabile). Oppure Alternative 1 (diagramma di fase) per sapere *dove* stanno i confini. |
| **F5-2.** L'Air è etichettato con overlap 94% (`x2_const`, `x5_regimes`). Se G-M1c accetta l'Air su questo, accetta una scorciatoia che la specifica §11 vieta. | High | AC-1209 già richiede overlap ≤ 45%: ma con il segno invertito **nessun punto Air pulito esiste** oggi (flow=0 → collasso a Fire, `x5_regimes`). Va dichiarato che l'Air pulito è *irraggiungibile senza il fix del segno* (ipotesi). |
| **F5-3.** Registrare gli array 7·n cambia l'hash anche a modalità spenta: `x1_hash` → legacy `f7465d38` vs «array tutto-zero registrato» `3ab69ee7`. AC-1202 (legacy bit-identico) **non** vale se l'array è nel registro. | High | se l'array è `state` e sempre presente, l'hash cambia. Mitigazione: escluderlo dal registro in modalità off, o accettare che l'hash legacy cambi (contro AC-1202) — decisione. |
| **F5-4.** G-D1 è `exp(clamp(...))`: non raggiunge mai 0. Le chiavi contengono zeri (Fire `kAtt=0`, `bondForm=0`; Water `noise=0`). Con clamp `L=1`, `exp(±1)=0,37/2,72`; per «spegnere» `kAtt` serve un fattore enorme. `x4_fire` mostra che Fire è comunque robusto a `kAtt` (fire 1.00 anche a `kAtt=12`), quindi Fire sopravvive — ma **Water richiede `noise=0`** e `x5_regimes` (tolleranza al rumore) mostra che Water tiene fino a `noise=1.5`. Il vincolo è quindi meno rigido del temuto, **tranne** dove conta. | Medium | mappa di raggiungibilità: per ogni regime l'insieme dei parametri che lo produce *non è puntiforme*; dimensionare `A_p` sugli intervalli misurati, non sugli zeri esatti. |
| **F5-5.** Il rilevatore è **fortemente sbilanciato verso Air**: su vettori casuali Air è argmax nell'86–91% dei casi (`x3_sigreach`), con `bias.air = −0.05` già presente. Rischio: G-M1c «trova» Air ovunque. | High | non toccare il rilevatore (freeze): **misurare** la distribuzione degli argmax durante G-M1c e riportarla; se Air domina, l'esito «Air trovato» è sospetto e va mostrato come tale. |
| **F5-6.** La fonte unica `pairCoeffs` (ciclo 011, Critic F7) regge solo se anche i valori «vecchi» (per il ΔU del conto `planet`) passano da lì. In `engine.substep` il ramo `globalsChanged` chiama già `pairCoeffs(pcOld,…)`: il nuovo stato planetario deve avere la stessa disciplina, altrimenti il ledger non chiude. | Medium | estendere `globalsChanged` a «planetaryChanged» o calcolare `pcOld` dal buffer precedente; test dedicato. |

### Approach B — Driver esterno a parametri globali
| Finding | Severity | Mitigation |
|---|---|---|
| **F5-7.** Perde `S_i,p` per-particella ⇒ viola §4.1 e riproduce il Regista con forme d'onda diverse. | Critical | nessuna: è il motivo per cui non è raccomandato. |
| **F5-8.** Avrebbe però **un** pregio: nessun rischio sull'anello caldo né sull'hash. | — | non sufficiente. |

### Alternative Explorer 1–5
| Approccio | Finding | Severity | Mitigation |
|---|---|---|---|
| Alt 1 (diagramma di fase) | Costo ~100 corse brevi; ma `x2_const` mostra che i confini ci sono e si possono mappare. È la contromisura diretta a F5-1. | — | **da adottare**: diventa il passo 0 di G-M1c. |
| Alt 2 (campi spaziali) | Cambia il problema (successione→convivenza); il rilevatore globale è strumento sbagliato; la mappa locale non è validata. Fuori scope di G-M1. | Low | rinviare a un ciclo dedicato, con la mappa locale validata. |
| Alt 3 (periodi reali) | `detect.mjs` e il freezer assumono periodi evolvibili; fissarli dal cielo riduce il genoma ma mescola due domini. Incommensurabilità utile. | Low | mantenere come *opzione* del genoma stadio 2, non come default. |
| Alt 4 (oscillatore di rilassamento) | È la lettura più fedele di §5.5, ma richiede la dinamica interna (stress) che oggi è un rate costante; `x2_const` (Water→Fire per rottura) ne è un indizio. | Medium | **studiare in G-M1c**: il controllo a modulazione costante (G-D3.3) dice quanto del ciclo è interno. |
| Alt 5 (mappa saturante con zeri) | Risolve F5-4 (raggiunge 0). Rompe G-D1 ratificata (log-lineare) ⇒ decisione Owner. | Medium | presentare le due mappe (exp vs tanh) sulla stessa base e misurare quale raggiunge i quattro punti (AC-1210). |

### Ranking (meno → più accettabile)
1. **Approach B** — viola il requisito centrale; inaccettabile.
2. **Alt 2** — fuori scope, strumento sbagliato per la successione.
3. **Approach A senza Alt 1** — preserva il requisito ma cerca i regimi a caso; F5-1/F5-2/F5-5 lo rendono non falsificabile.
4. **Approach A + diagramma di fase (Alt 1) + mappa di raggiungibilità esplicita** — accettabile con mitigazioni.
5. **Approach A + Alt 1 + valutazione exp vs tanh (Alt 5) sulla stessa base** — il più robusto a F5-4.

### Verdict
**Unacceptable:** Approach B (perde l'eterogeneità per particella); Alternative 2 e 3 come *default* di G-M1.
**Acceptable with mitigations:** Approach A, a condizione di (m1) mappare i confini di regime prima di cercare (Alt 1); (m2) ridefinire AC-1209 come persistenza temporale, non punto; (m3) riportare la distribuzione degli argmax del rilevatore (F5-5); (m4) decidere dove vive il campo (base, CPU) se `|T|` è incluso; (m5) gestire l'hash degli array larghi (F5-3); (m6) decidere exp vs tanh con misura (F5-4/Alt 5).

---
*Step 5 scritto dal CRITIC — 2026-11-30 (inline).*

## Step 6 — Destroyer

[DESTROYER]: **Execution: inline** (*subagent interrotto dall'ambiente; indipendente dal Critic solo temporalmente*). Script e output: `evidence-012/step6-destroyer/` (`registry_wide`, `stab_scale`, `degenerate`).

**Confidence:** Medium. **Assumptions:** bersaglio = Approach A; «abuso» = scorciatoia di metrica (§11), configurazione malformata, rottura di determinismo/hash, rilevatore gabbato.

### Attack surface analysis — Approach A

#### Determinismo / integrità (l'attacco più pulito)
| Vector | Severity | Exploitability | Hardening |
|---|---|---|---|
| **Array largo nel registro.** Con un array `S` da 7·n registrato come `engineState`, l'hash **non** rileva una variazione di 1 ulp agli indici ≥ n (`registry_wide`: `S[100]`, `S[350]`, `S[699]` → hash invariato), perché `Registry.segments` ripiega `engineState` alla lunghezza `eng.n`, non alla lunghezza dell'array. | **Critical** | High | o (a) dichiarare gli array larghi come `derived` e ripiegarli a parte con la loro lunghezza, o (b) registrarli come `state` *per particella effettiva* (solo `eng.n`), o (c) estendere `Registry.segments` a una lunghezza dichiarata per campo. Il piano dell'Architect («campi larghi in stato») **non regge com'è**. |
| **NaN invisibile.** `firstNonFinite` itera `i < eng.n`: un NaN in `S[500]` non è visto (`eng.firstNonFinite()` → `null`, hash non lancia); un NaN in `S[50]` sì. Quindi un array largo introduce una zona cieca al fail-fast (M0-05). | **Critical** | High | come sopra: il registro deve portare la lunghezza live per campo, e `firstNonFinite` deve usarla. |

#### Stabilità (le moltiplicazioni di modulazione non sono governate)
| Vector | Severity | Exploitability | Hardening |
|---|---|---|---|
| **Envelope non validato.** `params.validate` controlla il caso peggiore sui *massimi dichiarati* (repM.max, bondK), non sull'inviluppo della modulazione. `stab_scale`: `repM×148` → vmax 116 558 (nessun NaN); `bondK×2000` → vmax 175 644; `mass/500` → vmax 284 777, overlap → 1,00. Le clamp di sicurezza assorbono (vmaxClamps cresce) ma la fisica è distrutta e **nulla fallisce**. | **Critical** | Medium | il clamp `L` di G-D1 deve essere *derivato* dal bound ω·dt<2 e dal budget su `Q/m·dt`, e il validatore deve testare l'*inviluppo* (base×exp(±L)), non i massimi. |
| **Zero esatti irraggiungibili ma instabilità raggiungibile.** La stessa `exp` che non sa spegnere sa esplodere. Asimmetria pericolosa. | High | Medium | clamp simmetrico e piccolo; misurare l'inviluppo su ciascuna componente. |

#### Scorciatoie di metrica (§11) — confermate sul motore attuale
| Vector | Severity | Exploitability | Hardening |
|---|---|---|---|
| **Fuoco = «alza il calore».** `degenerate` caso A (`noise=30, damping=0.1`): fire 100%, vmax 131 307, overlap 0,10. | High | High | richiedere che Fire abbia coerenza/espansione reali, non solo KE; contare `safety.vmax`. |
| **Acqua = «congela».** `degenerate` caso B (`noise=0/0.01, damping=12`): water 100% con `meanSpd=0,01`, `keN=0`. È **letteralmente** la scorciatoia vietata da §11. Il flag `frozen` esiste già in `fitness.mjs` ma **non** nel rilevatore. | **Critical** | High | G-M1c deve applicare i flag anti-scorciatoia di §11 (`frozen`, `rigid`, `escaped`) **prima** di dichiarare un regime raggiunto — sono in AC-1209. |
| **Aria = «velocità uniforme»** fallita (caso D `flow=12` → fire, overlap 0,96): la scorciatoia ingenua non passa, ma l'Air «vero» (caso F, VKEY air) ha overlap 0,81: **la scorciatoia non serve, il motore è già rotto**. | High | High | nessuna scorciatoia da temere qui; è il difetto del segno (già registrato). |
| **Legami indiscriminati** (caso E, `bondForm=60`): water 100%, `largest=0,40`. | Medium | Medium | la soglia `bondStrainCV`/deformazione (§11) va applicata. |

#### Scheduler nascosto nelle fasi iniziali (il rischio nominato dal ciclo 011)
| Vector | Severity | Exploitability | Hardening |
|---|---|---|---|
| **Impulso a ritardo fisso.** `φ_p` dal seed impedisce di *codificare* lo start, ma la **forma d'onda** e `T_p` restano liberi: una `T_p` corta con forma impulsiva può collocare l'evento a un istante fisso del ciclo. Il criterio L (Rayleigh) è pensato per vederlo, ma con 3–5 seed ha potere statistico basso (rischio falsi negativi). | High | Medium | a G-M1c misurare L su ≥ 8 seed; a G-M5 l'ablazione C. Registrare `T_p` e forma come sospetti se L alto. |

### Fault tolerance assessment
- Un NaN in un array largo è **invisibile** (sopra): la scoperta avverrebbe solo come `eng.nan` nel campo principale, se la propagazione passa da lì — non garantito.
- Con moltiplicatori esplosivi: nessun NaN, solo clamp silenziose (`safety.vmax` cresce): il fallimento non è rumoroso.
- Il rilevatore congelato resta valido (hash `bceeaf72`), ma è stato validato su dinamica con segno invertito: le sue soglie non sono «sbagliate», sono **non verificate** sul modello corretto.

### Abuse scenarios
1. Un operatore (o, in G-M3, il GA) trova configurazioni «Fire» per puro calore e «Water» per congelamento: i quattro punti di AC-1209 esistono ma sono le scorciatoie di §11. **Confermato misurabile.**
2. Una modulazione con `L` alto raggiunge temporaneamente vmax ~10⁵ senza NaN: la corsa «passa» tutti i test ma non è fisica.
3. Un array largo registrato a mano introduce un canale di stato non hashato: due run «identici» possono differire senza che il replay lo mostri.

### Verdict
**SURVIVES adversarial review:** **no, non come formulato.**
**Conditions:**
- (c1) Il registro/hash deve gestire esplicitamente la lunghezza degli array larghi; `firstNonFinite` deve coprirli. (F5-3 + i due Critical qui.)
- (c2) Il clamp `L` va derivato dal bound di stabilità e il validatore deve controllare l'inviluppo.
- (c3) AC-1209 deve applicare i flag anti-scorciatoia (`frozen`/`rigid`/`escaped`) **prima** di dichiarare un regime; l'Air senza fix del segno è una scorciatoia mascherata.
- (c4) L (Rayleigh) su ≥ 8 seed, non 3–5.
**Remaining risk accettato (se c1–c4 applicate):** il rilevatore resta validato su fisica sospetta; lo dice AC-1209/Step 2 e non è eliminabile in questo ciclo.

---
*Step 6 scritto dal DESTROYER — 2026-11-30 (inline).*

---

## Step 7 — Builder

[BUILDER]: **Execution: inline.** *(La sessione è stata interrotta due volte dall'ambiente; il codice dello Step 7 era già in `lab/` ma non scritto qui. Questo step lo registra dopo averlo **ri-verificato eseguendolo**, non rileggendolo.)* Nessun «numero senza evidenza»: ogni cifra ha un file in `evidence-012/` o un comando.

**Confidence:** Medium. Il motore planetario funziona e non rompe il legacy; **il risultato scientifico (G-M1c) è negativo** e il ledger con M/T non chiude.

### Cosa è stato costruito
| Componente | File | Nota |
|---|---|---|
| G-M1a fattoriale 2×2 su copie in memoria (`lab/` intatto per il segno) | `lab/tools/pair-factorial.mjs` → `pair-factorial-2026-12-01.seed{1,7,42}.json` | 3 seed, N=300, 46 s |
| Motore planetario (7 canali, 5 forme d'onda, `S_i,p`, cicli individuali, M e T) | `lab/src/sim/planets.js`, rami opt-in in `engine.js`, `registry.js`, `params.js`, `ledger.js` | `config.planets` assente ⇒ legacy |
| Test | `lab/tests/planets.test.mjs` (**20** test) | include il test di caratterizzazione **KNOWN-DEFECT D-012-SIGN** (direzione + `−dU/dr` per differenze finite, G-M1b-07/07b) |
| G-M1c + O | `lab/tools/regimes.mjs` → `regimes-2026-12-01.json` | rilevatore invariato (`bceeaf72`) |
| Costo + ledger | `evidence-012/planet-cost-ledger.mjs` → `planet-cost-ledger-2026-12-01.json` | 7 ripetizioni alternate |

### Risposta ai finding di Step 5 e 6
| Finding | Esito |
|---|---|
| **c1 (Destroyer, Critical)** array larghi non hashati / NaN invisibile | **Risolto:** `registry.js` registra ogni array planetario con `len: eng.n` (non ripiegato); `firstNonFinite` li percorre. Test G-M1b-04c/04d PASS (NaN in `eps.moon[3]` rilevato). |
| **F5-3** hash legacy cambia con array registrato | **Risolto:** gli array esistono solo se `eng.planets`; i 6 hash legacy/dist sono **identici** a `legacy-baseline.before.json`. |
| **c2** envelope di modulazione non validato | **Risolto:** `params.validate` usa `exp(L)` sull'inviluppo (`envUp`); test G-M1b-10 (envelope troppo rigido rifiutato) PASS. |
| **c3** flag anti-scorciatoia | **Applicati** in `regimes.mjs` con le stesse soglie di `fitness.mjs` (`frozen`: meanSpeed<0,01; `rigid`: bondStrainCV<0,005 con legami>0; `escaped`; overlap ≤0,45). Un primo tentativo usava soglie *mie* diverse e segnava `RIGID` falsi su Fire: **corretto**, il rapporto sotto usa quelle di `fitness.mjs`. |
| **F5-6** disciplina `pairCoeffs` sui valori «vecchi» | **Risolto:** `globalsChanged` con conto `planet` (`useOld`). Residuo planetario senza M/T: **4,6%** vs legacy **11,7%** (stesso seed 7, N=500, 20 s). |
| **c4** L (Rayleigh) su ≥8 seed | **Non implementato** (rinviato: vedi condizioni). O è misurato su 8 seed. |
| **m1** diagramma di fase prima di cercare (Alt 1) | **Non fatto** come scansione del piano; sostituito da 8 punti a parametri costanti (`regimes.mjs`). Rinviato. |
| **m2** AC-1209 come persistenza temporale | Applicato solo come finestra ≥8 s su 3 seed; **la traiettoria non è stata esplorata**. |
| **m3 / F5-5** distribuzione argmax del rilevatore durante G-M1c | **Non riportata.** Rinviata. |
| **m6 / F5-4** exp vs tanh | **Non misurato.** Rinviato; AC-1210 mostra comunque il problema (sotto). |
| **F5-2** Aria pulita irraggiungibile | **Confermato** (sotto). |

### Risultati sperimentali (tutti «sul modello attuale, segno invertito»)

**AC-1201 — fattoriale 2×2** (3 seed, N=300; overlap a fine corsa, regime default del Regista):

| Variante | overlap | bonds | meanNN |
|---|---|---|---|
| segno attuale / profilo discontinuo | 0,25–0,35 | 43–61 | 0,84–0,87 |
| **segno corretto** / discontinuo | **0,82–0,88** | 468–565 | 0,23–0,27 |
| segno attuale / profilo continuo | 0,30–0,39 | 46–57 | 0,70–0,80 |
| **segno corretto** / continuo | **0,78–0,89** | 470–621 | 0,21–0,27 |

- **H-G1 (profilo continuo) — NON supportata come causa del rattle:** il profilo non sposta overlap/meanNN oltre la variazione tra seed (0,25–0,35 vs 0,30–0,39).
- **H-SIGN — la correzione del segno *aumenta* l'overlap a 0,78–0,89** (collasso), come già visto a luglio-nov. nella corsa di default: il segno invertito **non** è la causa del «rattle» in modo semplice; è un **non-fix** da solo. Cosa causi il rattle resta **non dimostrato**.
- Le etichette per fase del Regista cambiano poco tra varianti (Earth→water/null in tutte); **non** concludere altro da 3 seed.
- AC-1201 è soddisfatto come *misura*; il profilo di default **non cambia**.

**AC-1202 non regressione:** `sim 27/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0`, `planets 20/0`; 6 hash identici alla baseline; `bceeaf72` invariato.

**AC-1203…1206:** G-M1b-02 (ogni canale modula da solo), 03a/03b/03c (nessun controller: durata del Regista non cambia l'hash, il motore non cita il rilevatore, base costante), 04a–d (determinismo, seed→hash, sens nell'hash, NaN), 05a/05b (CV>0,05; parametro d'ordine di sincronizzazione **R=0,088**), 06 (|r|<0,05 su N=20000: peggiore saturn~venus **0,009**) — tutti PASS. **Nota:** «sette canali sempre attivi» (AC-1203) è verificato per *ogni canale da solo* e non come contributo non nullo a *ogni campione* di una corsa intera: **soddisfatto solo in parte.**

**AC-1207 ledger con M e T — PARZIALE, e con un difetto aperto:**
- M conserva la quantità di moto (drift 0,0 e 0,0 per M e T): PASS.
- `mom`/`tang` hanno conti dedicati e fanno lavoro (−1,68 / −0,89 in G-M1b-08b).
- **Ma il residuo cresce con le forze:** kM=kT=0 → **4,6%**; (0,1; 0,05) → 12,1%; (0,5; 0,25) → 20,2%; (2; 1) → **33,0%** (seed 7, N=500, 20 s; `mtscale` e `planet-cost-ledger`). I conti `mom`/`tang` non chiudono (≈3,6% della loro entità a (2;1)). Causa **non diagnosticata**; ipotesi non verificata: ordine di applicazione delle velocità nel conto. M/T restano a 0 di default.

**AC-1208 costo:** mediana **1,54×** (planetario/legacy, N=500, 7 ripetizioni alternate) **dopo** l'ottimizzazione dello Step 8; prima **1,76×**. Calibrazione ≤1,5×: **non raggiunta** (G-M0 stimava ≈1,10×: la stima era ottimistica). Segnalato, non nascosto. La prima ripetizione di ogni run è un outlier (≈3×, riscaldamento V8) e non è esclusa dalla mediana.

**AC-1209 prova di esistenza (a parametri costanti, 3 seed, 24 s, finestra 8 s, soglie `fitness.mjs`):**

| Punto | Esito | Note |
|---|---|---|
| fire | **PASS 3/3** | fire 100%, overlap 0,11–0,14 |
| earth | **FAIL 0/3** | water 56% / null 78% / water 100%: **mai earth** |
| air (con flusso) | **FAIL 0/3** | air 100% **ma overlap 0,85–0,89** (scorciatoia §11) |
| air (senza flusso) | **FAIL 0/3** | etichetta **fire** 100%, overlap 0,91–0,92 |
| water | **PASS 3/3** | water 100%, overlap 0,01–0,04, meanSpeed 0,024–0,029 (≥ soglia frozen 0,01, **a un fattore ~2,5 dalla soglia**) |

⇒ **Esito negativo registrato per Terra e Aria.** Non è un «non raggiungibili dal modello corretto»: vale solo sul modello attuale (segno invertito). Interpolazioni (earth↔air, air↔water, water↔fire) osservate e non giudicate.

**AC-1210 raggiungibilità analitica:** `requiredL` per `kAtt`, `noise`, `bondForm`, `stressRate` = **∞** (Fire ha valori esattamente 0, e `exp` non raggiunge 0); solo `bondBreak` è finito (**0,89 ≤ L=1**). Risposta: **no** — con la mappa log-lineare G-D1 *una* base non può visitare i quattro punti chiave del Regista. È l'avviso F5-4 del Critic, ora misurato. **Cautela:** il Regista a quattro punti non è per forza il punto d'arrivo giusto (la base è un'ipotesi), quindi non dimostra l'irraggiungibilità dei regimi, solo che *quei* quattro punti non stanno in un inviluppo `exp` con L=1.

**AC-1211 ordine O (8 seed, planetario con default G-D2, 60 s):** sequenza F→T→A→W (qualunque inizio) presente in **0/8** (soglia proposta 2/3). Il rilevatore vede solo **water / earth / fire**; **air non compare mai**. Coerente con AC-1209 (nessun Air pulito). L (Rayleigh) **non implementato.**

**AC-1216 pagina:** `lab/particle-elements.html` ricostruita (`seam OK`); self-test con Edge headless: `nan:false`, `litPixels` 128 112, `phase:"water"`, **nessun** `Uncaught/TypeError`. PASS.

### Self-Test Log
```
Self-Test Log:
  Component: lab/src/sim/planets.js + hooks in engine/registry/params/ledger
  Test method: node lab/tests/planets.test.mjs (+ sim, params, static, m0, opt, population, detector)
  Actual output: planets 20/0; sim 27/0; params 22/0; static 4/0; m0 23/0; opt 23/0; population 25/0; detector 19/0
  Expected output: all PASS, as AC-1202
  Result: PASS
  Notes: la suite NON copriva ledger.residual senza i nuovi conti: vedi E-1201 (Step 9)

  Component: legacy bit-identity
  Test method: node .swhouse/cycles/evidence-012/legacy-baseline.mjs vs legacy-baseline.before.json
  Actual output: 6/6 hash identici; detector bceeaf72
  Expected output: identici
  Result: PASS

  Component: pagina costruita
  Test method: node lab/tools/build.mjs; msedge --headless=new --dump-dom ...#selftest&t=42
  Actual output: seam OK; nan:false; litPixels 128112; nessun Uncaught
  Expected output: AC-1216
  Result: PASS

  Component: G-M1c regimes.mjs, pair-factorial.mjs
  Test method: eseguiti (8 seed / 3 seed), report JSON in evidence-012/
  Actual output: come sopra
  Result: PASS come strumenti; il RISULTATO per Terra/Aria è negativo
```

### Non risolto (dichiarato)
(1) causa del rattle e di AC-1108; (2) conto `mom`/`tang` non chiuso; (3) costo 1,54× > 1,5×; (4) Terra e Aria non raggiunti; (5) L (Rayleigh), diagramma di fase, exp-vs-tanh, distribuzione argmax; (6) documento simbolico (AC-1212) e fotogrammi (AC-1214) **non prodotti**.

---
*Step 7 scritto dal BUILDER — 2026-12-01 (inline).*

---

## Step 8 — Optimizer

[OPTIMIZER]: **inline.**

**Fatto (misurato):**
1. `planets.apply` calcolava `A_p·S_i,p·g_i,p` **due volte** (una per la media globale M/T, una per le componenti). Ora una sola volta in un buffer per pianeta `Float64Array(n)`. **Verifica:** hash planetari identici prima/dopo (`44e223a5 3103f106 b6c75ce5`, tre configurazioni), planets 20/0, m0 23/0, sim 27/0. **Costo mediana 1,76× → 1,54×** (stessa misura, 7 ripetizioni).
2. Rimossa `meanSens` (codice morto: nessun riferimento in `lab/`).

**Non fatto (e perché):** `gi()` valuta due `sin` per planet×particella a ogni refresh; ridurre i refresh (default 8) o i canali cambierebbe l'hash e il compromesso fisico: è una scelta dello Step 3, non una pulizia. Il sistema resta a 1,54× > 1,5×.

*Nessuna semplificazione cambia il comportamento osservabile.*

---
*Step 8 scritto dall'OPTIMIZER — 2026-12-01.*

---

## Step 9 — Scientist

[SCIENTIST]: **inline.** Rieseguo la verifica sul **codice finale** (dopo lo Step 8), non su quello dello Step 7.

**Confidence:** Medium. Verificati: non regressione automatizzata e pagina. Non verificati: tutto ciò che richiede giudizio umano o un'analisi causale.

### Regressione trovata e corretta in questo step — E-1201
`node lab/tools/validate.mjs` (V0.4, NRC-A-019) restituiva `measured=NaN` per **tutti** i seed: `validate.mjs` costruisce l'oggetto `acc` a mano **senza** i conti `planet/mom/tang`, e `Ledger.residual` li sommava come `undefined`. **Nessuna delle 8 suite l'aveva visto** (nessuna chiama `residual` con quell'oggetto). Correzione: `(acc.planet || 0) + (acc.mom || 0) + (acc.tang || 0)` in `ledger.js`. Dopo la correzione i valori sono finiti (relativo 5,2–14,4%).

### Non-Regression Check (NRC)
Moduli toccati: `lab/` ⇒ **A-016…A-022** (e A-017). Eseguiti sul codice finale:

| NRC | Comando | Esito |
|---|---|---|
| A-016 | `sim` / `params` / `static` | **27/0, 22/0, 4/0** ✅ |
| A-017 | headless Edge `#selftest&t=42` | `nan:false`, `litPixels` 128 112, no Uncaught ✅ |
| A-018 | `relations.mjs --seeds 1` e `1,2,3,4,5` | **12 PASS / 3 FAIL** — atteso 14/2: **R1 «Terra ≥ Acqua (velocità)» 0,44 vs 0,70 è un FAIL in più**, R4×2 come previsto ⚠️ |
| A-019 | `validate.mjs` (V0.4) | **RED, 20 failures**, relativo 5,2–14,4% (ieri 4,6–11,3%; **il gate era già rosso**) ⚠️ |
| A-020 | `m0` | **23/0** ✅ |
| A-021 | `opt` | **23/0** ✅ |
| A-022 | `detector 19/0`, `population 25/0`, `detect.mjs` **V2 GREEN**, `population.mjs` gate RED *by design* | ✅ come atteso |

**NRC Type-A: 5/7 pienamente nello stato atteso; 2 (A-018, A-019) fuori dall'atteso.**

**Attribuzione di A-018 (R1) e A-019 (residui più alti) — non causati da questo ciclo, ma non dimostrati con certezza.** Il solo argomento: i 6 hash legacy/dist sono **identici bit-per-bit** alla baseline catturata *prima* di toccare il motore, quindi la dinamica legacy non è cambiata dal ciclo 012; l'energia iniziale dei file V0 di ieri mattina (E0 ≈ 26 745) è diversa da quella di oggi (E0 ≈ 16 261) per modifiche del ciclo 011 (popolazione/potenziale), non del 012. R1 e la «14/2» sono quindi **stali dal ciclo 011** (il ciclo 011 non registrò mai un risultato A-018: `grep` nell'archivio). **Limite:** non ho eseguito il motore del ciclo 011 per confrontare. → condizione dell'Arbiter: aggiornare l'atteso NRC-A-018 (14/2 → misurato 12/3) **solo** con decisione dell'Owner.

### Target di deploy / matrice
Il ciclo non ha target di deploy. La matrice di validazione (`last_updated` 2026-11-30) copre P5/P7/P8: nessun nuovo target (nessuna UI nuova).
- **NRC-H-009** (prestazioni, estetica, scelta del modello su browser reale) → **PENDING_HUMAN**.
- **NRC-H-010** (approvazione umana delle fasi) → **PENDING_HUMAN**.
- **NRC-H-011** (nuovo, AC-1215: giudizio visivo sui regimi planetari): **PENDING_HUMAN** e *non eseguibile*: **AC-1214 (fotogrammi) non è stato prodotto**, nessun regime planetario «trovato» da mostrare.
- **NRC-H-001…H-008** (`transiti.html`, `site/`): PENDING dai cicli 001–005, età 7–11 cicli; decisione dell'Owner: restano PENDING (Step 1).

### Verifica per criterio (riepilogo)
| AC | Stato |
|---|---|
| 1201 | Soddisfatto come misura; H-G1 **non supportata**, H-SIGN: correzione **peggiora** (overlap 0,78–0,89) |
| 1202 | **Soddisfatto** |
| 1203 | **Parziale** (per canale singolo, non per campione) |
| 1204 / 1205 / 1206 | **Soddisfatti** |
| 1207 | **Parziale**: M conserva, T ha conto proprio; **residuo cresce con kM/kT (4,6%→33%)**; V0.4 non dichiarato risolto |
| 1208 | **Non raggiunto** (1,54× > 1,5×), dichiarato |
| 1209 | **Negativo** per Terra e Aria; fire/water PASS |
| 1210 | **No** per `exp` con L=1 (4 componenti su 5 con valore ∞) |
| 1211 | O misurato (0/8); **L non fatto** |
| 1212 | **Non soddisfatto** (documento simbolico non scritto) |
| 1213 | Soddisfatto (file/comandi citati) |
| 1214 | **Non soddisfatto** |
| 1215 | **PENDING_HUMAN** |
| 1216 | **Soddisfatto** |
| 1217 / 1218 | **Soddisfatti** (G-M1b-06; G-M1b-07 e 07b) |

### Ipotesi aperte non verificabili qui
- La causa del rattle (né il profilo né il solo segno);
- se i quattro regimi sono raggiungibili dal modello **a segno corretto**;
- se il rilevatore sbilanciato su Air (86–91% su vettori casuali, Step 5) falsifichi o gonfi i risultati futuri;
- la causa dei residui `mom`/`tang`.

---
*Step 9 scritto dallo SCIENTIST — 2026-12-01 (inline).*

---

## Step 10 — Librarian

[LIBRARIAN]: **inline.**

**Memoria scritta:**
- `memory/decisions/2026-12-01-cycle-012-planetary-engine-and-negative-existence-result.md` (decisione + risultati misurati + decisioni dell'Owner)
- `memory/patterns/2026-12-01-cycle-012-probe-existence-before-optimising.md`
- `memory/errors/2026-12-01-cycle-012-ledger-residual-nan-with-hand-built-accounts.md` (E: regressione di Step 9, corretta)
- già scritti in sessione: `memory/errors/2026-11-30-cycle-012-pair-force-sign-inverted.md`, `…cycle-012-rng-channel-overlap-correlates-population.md`

**Collegamenti:** cicli 008 (piano), 010 (overfit GA), 011 (rilevatore e popolazione); `docs/particle-elements/gen-algo-g-m0.md`.
**Cosa si riusa:** la prova di esistenza a mano con le soglie del gate; il test di caratterizzazione per un difetto noto; la regola «estendere un contratto ⇒ eseguire tutti i consumatori».

**Matrice di validazione:** aggiornata (`last_updated` 2026-12-01, sezione «Cycle 012 outcome»); nessun nuovo target.
**NRC:** aggiunti **A-023** e **H-011**; nota esplicita su A-018 (12/3, non 14/2). *Nessun bug segnalato da umano è stato corretto*, quindi l'obbligo dell'Art. 25 non scatta; il difetto del ledger (NaN) l'ha trovato la verifica ed è coperto da A-023.
**Documentazione:** `docs/MAP.md` aggiornata (3 voci nuove; `gen-algo-g-m0.md` marcato *known-stale* sul costo); `docs/particle-elements/piano-attuale.md` creato; **`stato-attuale.md` e `README.md` non aggiornati** (descrivono ancora il ciclo 006/010: dichiarato qui, non nascosto).

**Close checklist:**
- [x] `metrics/summary.yaml` — `total_cycles` 12, conteggi memoria, `last_updated` 2026-12-01
- [x] almeno un record di memoria scritto
- [x] tutti i fallimenti registrati in `memory/errors/`
- [x] matrice di validazione aggiornata (nessun target nuovo; stato dichiarato)
- [x] `docs/MAP.md` aggiornato
- [ ] documenti `architecture/`: **non applicabile** (il progetto non ne ha per `lab/`) — *giustificato*
- [x] ADR della decisione di questo ciclo (record sopra)
- [x] `operations/`: nessun cambio di comando/ambiente

---
*Step 10 scritto dal LIBRARIAN — 2026-12-01.*

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 3/5** — il protocollo ha cambiato direzione due volte (il segno invertito prima dello Step 3; il Critic/Destroyer hanno trovato array non hashati e «Fire=calore»/«Water=congelamento» come scorciatoie), ma gli Step 7–9 sono stati scritti dopo il codice e dopo due interruzioni.

**Osservazioni di processo (con evidenza):**
1. **D-012-EXEC (sessione unica) alla prima prova:** la sessione è stata interrotta dall'ambiente almeno due volte e due tentativi di subagent per Step 5/6 sono falliti; il file `current.md` ha retto la ripresa (si è ripartiti dallo Step 7 leggendolo), ma **il Builder ha scritto il codice senza registrare lo step**: 561 righe di ciclo, codice già in `lab/`. Proposta: *il Builder registra un blocco «in corso» prima di toccare `lab/`*.
2. **Indipendenza dichiarata, non garantita:** Step 5 e 6 sono *inline*. Evidenza che hanno comunque aggiunto qualcosa (Critic: parametri costanti ≠ regimi; Destroyer: array non hashati, NaN invisibile) rispetto all'Architect. L'Explorer ha proposto le alternative 1 e 5 poi **non** eseguite (diagramma di fase, tanh): le mitigazioni m1/m3/m6 restano *dichiarate ma non applicate* — il processo le ha prodotte ma non le ha forzate.
3. **Regressione trovata a Step 9 e non a Step 7** (E-1201: `NaN` in V0.4): il Self-Test del Builder non eseguiva tutti i consumatori. Proposta: *il Self-Test deve elencare i chiamanti (`grep`) dei contratti modificati*.
4. **Soglia propria vs soglia del gate:** il Builder aveva usato `rigid` diverso da `fitness.mjs` (falsi `RIGID` su Fire); corretto dopo il controllo. Conferma la proposta del ciclo 011: *ogni soglia citata deve avere la sua fonte*.
5. **Cognitive diversity note (Step 1):** sistema single-model: nessun passo ha contraddetto la tesi di fondo (G-D1/G-D2 «ipotesi») in modo che la facesse cambiare; i risultati sperimentali sì (AC-1210 ∞, ordine 0/8). L'evidenza di diversità viene dalle **misure**, non dai ruoli.

**Proposte di miglioramento (trigger Art. 11 solo se adottate dall'Owner):** (a) blocco «in corso» del Builder; (b) elenco dei consumatori nel Self-Test; (c) un passo di *esecuzione obbligatoria* delle mitigazioni dichiarate come Must prima dello Step 9.

*Nessun voto di reputazione (single-model).*

---
*Step 11 scritto dall'EVOLUTION MASTER — 2026-12-01.*

---

## Step 12 — Arbiter

[ARBITER]: Decisione finale: **ACCEPTED WITH CONDITIONS**.

**Rationale.** Il ciclo ha consegnato ciò che l'Owner ratificò come G-M1: un motore planetario opt-in, deterministico e senza controller (`planets 20/0`, hash legacy identici, rilevatore invariato), un fattoriale che ha **smentito** H-G1 e ha mostrato che correggere il solo segno *peggiora* il collasso (overlap 0,78–0,89), e una prova di esistenza che ha dato risposte con evidenza: Fuoco e Acqua sì, **Terra e Aria no** sul modello attuale, e l'ordine F→T→A→W non emerge in 0/8 seed. Il risultato negativo è un risultato (R2, Step 1). La decisione **non** può essere ACCEPTED (Step 1: H-001…H-008 restano PENDING; NRC-H-009/010/011 PENDING_HUMAN; Art. 16) e **non** è DEFERRED perché il valore informativo è consegnato e verificato eseguendo. Pesa contro: AC-1203, AC-1207, AC-1208, AC-1212, AC-1214 non pienamente soddisfatti, ed E-1201 trovato a Step 9 (corretto).

**Conditions (con meccanismo di riapertura: si riapre con `/open-cycle` citando la condizione C-n, e si registra nell'archivio `cycle-012.md` come «Condition resolution»):**
- **C1 — Decisione dell'Owner sul segno** (D-012-SIGN): ciclo dedicato; il test G-M1b-07/07b va invertito *consapevolmente*; da sola la correzione non basta (overlap 0,78–0,89).
- **C2 — Esito del modello:** prima di G-M3 (GA) decidere come ottenere Terra e Aria: ridisegno dell'Aria, `tanh` invece di `exp` (AC-1210), diagramma di fase (Alt 1). **Nessun GA su questo modello finché C2 è aperta.**
- **C3 — Ledger M/T:** diagnosticare perché il residuo cresce con kM/kT (4,6% → 33%) e aggiungere un test che chiami `Ledger.residual` con conti parziali.
- **C4 — Costo:** 1,54× > 1,5×: accettare la soglia o ridurre refresh/canali (cambia l'hash).
- **C5 — Strumenti non completati:** L (Rayleigh, ≥8 seed), distribuzione degli argmax del rilevatore (F5-5), documento simbolico (AC-1212), fotogrammi (AC-1214).
- **C6 — NRC-A-018:** atteso 14/2, misurato 12/3 (R1); l'Owner decide se aggiornare l'atteso; isolare la causa sul motore del ciclo 011.
- **C7 — Sessioni umane:** H-001…H-008 (PENDING dal ciclo 005), H-009, H-010, H-011; ratifica D-111a…g e V0.4 (ciclo 011, C1 e C4).
- **C8 — Errori aperti:** `cycle-012-rng-channel-overlap-correlates-population` (modifica gli hash `dist`).

---
*Step 12 scritto dall'ARBITER — 2026-12-01.*