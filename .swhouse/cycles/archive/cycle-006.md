---
cycle: 006
status: closed
opened: 2026-11-29
closed: 2026-11-29
decision: accepted-by-owner-waiver
problem: >
  Specifica "Particle Elements" (particle_elements_simulation_spec.md): costruire un laboratorio
  interattivo client-side in cui UN solo sistema di particelle attraversa Fuoco → Terra → Aria →
  Acqua → rottura → Fuoco come regimi emergenti, con confronto sperimentale di ≥3 modelli
  dinamici prima di scegliere. Questo ciclo copre le Fasi 1–3 della specifica (ricerca,
  prototipi, laboratorio = milestone §19). Richiesta dell'operatore: pianificare il ciclo
  completo e prendere le decisioni/analisi necessarie per implementare.
track: "F — Full"
---

# Ciclo 006 — Particle Elements (laboratorio dei quattro elementi)

> **Nota di processo (dichiarata, non nascosta).** AGENTS.md prescrive *uno step per sessione*.
> Per esplicita richiesta dell'operatore ("pianificare un ciclo completo… prendere le decisioni e le
> analisi") questa sessione esegue gli **Step 1–6** (framing, valore, struttura, alternative, critica,
> avversario). Gli Step 7–12 restano da eseguire nelle sessioni successive e **nessun codice di
> prodotto è stato scritto**. Il Coordinatore ha inoltre eseguito degli *spike di fattibilità*
> (`.swhouse/cycles/evidence-006/`) perché la specifica stessa vieta di decidere senza esperimenti
> (§3.3, §18): i risultati sono **input** degli Step 2–6, non decisioni. Le decisioni sotto
> intestate "D-6xx" sono **proposte dell'Architetto/Builder soggette a ratifica dell'Arbiter
> (Step 12) e, per la scelta del modello e dell'estetica, del committente** (spec §18 *Human approval*).

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 006. Nessun ciclo era aperto; ultimo ciclo 005.

**Agent:** agw/claude-sonnet-5-5 · **Confidence:** High (solo framing del problema)

**Track: F — Full.** Nuovo modulo, decisioni architetturali (modello fisico, motore, formato di
consegna, export), trasversale a rendering/UI/test/documentazione. Il protocollo richiede tutti i
12 step; Explorer (4) e Destroyer (6) sono qui esplicitamente necessari (spazio del problema
nuovo; superfici di attacco: file di preset non fidati, server di esportazione locale, esaurimento
risorse).

### Problem statement
Manca uno strumento per **esplorare e giudicare** una dinamica di particelle in cui le quattro
fasi simboliche nascano dalla modifica graduale di forze, legami e variabili interne di *un solo*
sistema (spec §1, §2.1). Non esiste nulla di simile nel repository: i file `epicycles*.html`
sono esperimenti indipendenti e il layer particelle del sito (`site/public/js/particles.js`) è
decorativo, non fisico. La specifica chiede inoltre che la scelta del modello sia **una conclusione
sperimentale** (confronto A/B/C, §3), non una decisione a priori.

### Why now
La specifica è il primo video di una serie; il committente vuole *sperimentare direttamente*
(milestone §19) e valutare l'estetica prima di impegnare la produzione. La Fase 1 (ricerca) condiziona
tutto il resto: sbagliare il modello costa più che sbagliare il rendering.

### Scope
**In scope (Fasi 1–3 = milestone §19):**
- Confronto sperimentale di tre modelli (A globale, B locale, C ibrido) e di ≥2 soluzioni per
  l'accumulo/rilascio dell'energia (§7), con matrice comparativa e raccomandazione.
- Motore fisico puro (forze, griglia spaziale, legami con formazione/rottura, variabili locali),
  fixed timestep, seed deterministico, parametri tutti esposti.
- Phase Controller in modalità Timeline (obbligatoria) e Adaptive (Should).
- Indicatori §9 e pannello diagnostico con grafici.
- Laboratorio UI: controlli §10.2–10.6, 7 modalità di visualizzazione, preset JSON.
- Prima passata di rendering (Canvas 2D) e **predisposizione** dell'export (seam + prova headless).
- Documento esplicativo §17 (bozza veritiera sul modello implementato).

**Out of scope (cicli successivi, vedi roadmap in fondo):** calibrazione creativa finale e
validazione estesa (Fase 4 → ciclo 007); produzione/esportazione finale, timeline approvata,
procedura di rendering (Fase 5 → ciclo 008); WebGL/Three.js (solo se il benchmark reale lo
giustifica); Worker; p5.js/Processing (valutati e **scartati sulla carta**, vedi D-601);
integrazione col sito `site/`; **qualsiasi modifica a `src/`, `site/`, `tests/`, `tools/` esistenti,
a `transiti.html`** (deliverable congelati).

**Complessità: High.** Rationale: ricerca aperta (il modello giusto non è noto), tre assi di
verifica (fisica, estetica, performance) e un gate umano obbligatorio.

### Context check
- **Memory consultata:**
  - `decisions/2026-11-15-cycle-001` e `2026-11-19-cycle-002` → pattern *file singolo offline,
    `file://`, zero rete, nucleo puro separato dalla vista, test in Node via `vm`* (riusato: D-602).
  - `patterns/transit-aspect-snapshot.md`, `server-snapshot-client-render.md` → "stato immutabile →
    viste" (riusato come *snapshot di rendering*).
  - `errors/2026-11-19-cycle-003-particles-imperceptible.md` → un vincolo **percettivo** va
    verificato guardando un fotogramma reale, non solo con un limite numerico (ricade sull'estetica
    qui: AC-628).
  - `errors/2026-11-19-cycle-004-site-defects.md` (E1 `0` usato come flag di presenza) → nei
    parametri `0` è un valore valido, mai "assente".
  - Nessuna voce precedente nel dominio *simulazione fisica / sistemi di particelle*.
- **Validation matrix:** il deliverable è nuovo e **non coperto** da T1–T11/S1–S4. Ho aggiunto i
  target **P1–P8** (provvisori; ruolo VALIDATOR assente) in `memory/validation/validation_matrix.md`.
  P5, P7, P8 sono `PENDING_HUMAN` in partenza → il ciclo **non potrà essere ACCEPTED** senza
  conferma umana (Art. 16); vedi anche il gate §18 della specifica.
- **NRC H-item check (obbligatorio):**
  - *Module trigger:* il ciclo creerà solo `lab/**` (nuova directory) e voci in `.swhouse/` e
    `docs/`. L'elenco moduli dell'NRC (`transiti.html`, `src/`, `vendor/`, `tests/`, `tools/`,
    `site/`) **non verrà modificato** → nessun module trigger. Verifica a Step 9 con `git diff
    --stat` rispetto alla lista (non autodichiarata). Vincolo esplicito: **nessun file dei moduli NRC
    può cambiare in questo ciclo**; se serve, nuovo ciclo Sprint.
  - *Age trigger:* **H-001…H-005** sono PENDING dal ciclo 001; all'apertura del 006 sono trascorsi 5
    cicli chiusi (001–005) → **trigger età-5 SCATTATO** (lettura conservativa del protocollo). H-006
    (c.002) ha età 4; H-007/H-008 (c.004) età 2. Conseguenza del protocollo: *"il ciclo che fa
    scattare age-5 non può essere ACCEPTED finché la sessione di validazione non è completa o gli
    item non sono convertiti H→A"*. I cicli 002–005 non hanno gestito questo trigger (002/003 sono
    ACCEPTED): lo registro come **debito di processo** per l'Evolution Master (Step 11). **Richiedo
    decisione all'Owner** (vedi "Domande aperte").
  - *Debito di repository osservato:* `git status` mostra ~45 voci non committate (modifiche ai
    cicli 002–005, `site/`, `src/fx.js`, `tests/natal.test.mjs`…); il repo ha 3 commit. Non toccato da
    questa sessione (ho scritto solo in `.swhouse/`), ma è un rischio di perdita lavoro.
- **Nota di diversità cognitiva (modello singolo):** da verificare dopo gli Step 3–6; vedi la
  sezione finale "Controllo diversità cognitiva".

### Mappatura ruoli della specifica sui 12 agenti
| Ruolo nella specifica (§3, §18) | Agente del framework | Note |
|---|---|---|
| CREATIVE DIRECTOR / DYNAMICS EXPLORER | EXPLORER (4) + ARCHITECT (3) | il framework non ha un "creative director" separato |
| DYNAMICS / PHYSICS DESIGNER | ARCHITECT (3) + BUILDER (7) | equazioni e criteri di stabilità in D-603…D-607 |
| IMPLEMENTER | BUILDER (7), OPTIMIZER (8) | |
| VALIDATOR / PHYSICS & VISUAL QA | CRITIC (5) + SCIENTIST (9) | il ruolo VALIDATOR (Agent 13) non è disponibile → matrice **provvisoria**; "poter rifiutare" = protocollo di riattivazione (max 2 volte) |
| HUMAN APPROVAL | Owner/committente | gate fuori dal framework: Step 12 sarà **DEFERRED** finché non c'è conferma |

### Evidenza preliminare (spike eseguiti dal Coordinatore, tutti riproducibili)
Dati completi e difetti noti degli script: `evidence-006/README.md`; fallimenti: `memory/errors/2026-11-29-cycle-006-spike-environment-notes.md`.
Setup dello spike: 500 particelle, dominio 48×27, parametri scelti a mano (**non ottimizzati**),
seed 1 = di taratura; seed 2–5 per robustezza. **Seed 1–5 sono "bruciati" come set di taratura**:
la validazione userà seed riservati (101–110).

| Domanda | Risultato misurato | Cosa NON dice |
|---|---|---|
| Un solo sistema + schedule globale (Modello A) produce 4 regimi? | Per **dinamica** sì: KE media Fuoco 11,3 / Terra 0,07 / Aria 0,60 / Acqua 0,01; allineamento delle velocità vicine Aria 0,78–0,85 vs Terra 0,02–0,04 (seed 1–5) | Per **topologia** no: grado medio Terra 5,55–5,66 vs Aria 5,68–5,73; componente connessa più grande 0,06–0,12 di N in entrambe. L'allineamento dell'Aria è in buona parte **prodotto dal campo imposto** (relax verso il campo): una metrica che premia l'input, non l'emergenza |
| Il sistema collassa? | Con repulsione di base 4: **76 %** (Terra), 74 % (Aria), 85 % (Acqua) delle particelle ha un vicino a <0,3·R0; con kRep×3,75: 23/8/53 %; ×10: 8/0/19 % | La causa non è diagnosticata. Contraddice la nota §4.2.B ("bilanciare l'attrazione") |
| L'Acqua è una rete ordinata? | Solo 45 % dei legami entro ±10 % della lunghezza a riposo; CV lunghezza legami Acqua 0,136–0,150 vs Terra 0,141–0,151 (**indistinguibili**); 18–22 % delle particelle quasi ferme, KE 0,01 (quasi congelata) | Nessun ordine reticolare emergente; il criterio 6 (§16) **non è soddisfatto** da questo set di parametri |
| Soluzione 2 (elastica pura) rompe da sola in Acqua? | **No**: 0–2,6 rotture/s, strain medio 0,11–0,12 contro soglia 0,5 (4 seed + seed 1) | — |
| Soluzione 1 (stress interno) come parametrizzata? | Rottura di massa a t≈34,5 su 4 seed (Acqua inizia a 32, finisce a 46), poi 2100–2800 rotture/s fino a fine fase; legami residui 165–207 su ~1430. Il 15 % delle rotture è seguito dal **ri-legame della stessa coppia entro 0,5 s** (sfarfallio). Dimezzare più volte la velocità di carico (0,5→0,12) sposta il burst a t≈35: tempo **insensibile** al parametro | L'Acqua stabile dura ~2,5 s: criterio 6 fallito. Ipotesi non verificata: retroazione positiva rumore×stress invece dell'accumulo lineare voluto |
| Chiusura Acqua→Fuoco con solo la schedule (elastico puro)? | Le rotture partono a t≈47–47,5 (1–1,5 s dopo l'inizio della transizione) e portano i legami da 1431 a 0 entro t=50 | Qui la causa è **lo schedule che abbassa la soglia di rottura (0,5→0,08)**, cioè la regia — esattamente ciò che §2.4 e il criterio 7 vietano di far passare per "motivato" |
| La rottura è un fronte che si propaga? | **Inconcludente** (G3: larghezza t90−t10 8,47 s vs 8,53 s, dominata dal churn stazionario) | La propagazione NON è dimostrata |
| Determinismo | stesso seed → stesso hash (posizioni+n.legami, 5000 step, Node 26); seed diverso → hash diverso | L'hash non include velocità/stress; non è cross-engine; il rumore usa `Math.log/cos` |
| Costo fisica (V8, Node 26, con ~1400 legami a t=26 s) | griglia: **1,0 ms/step @500; 2,1 @1000; 7,1 @2000**; naive O(N²): 2,8 @500, 10,9 @1000 | 2 step/frame @1000 = 4,2 ms su 16,7 → la fisica sta nel main thread; nessun Worker necessario fino a ~1000 |
| Costo rendering Canvas 2D | **software** (`--disable-gpu`) N=1000: sprite+`lighter` 38,8 ms/frame, `shadowBlur` 59,4 ms | **GPU inconcludente** (N=500: media 336 ms/p95 1306 ms, N=1000 nessun output; adattatore virtuale + headless). Sul run GPU N=500 `shadowBlur` risulta *più veloce* della sprite (p50 30 vs 36 ms): il ranking sprite/shadowBlur **non è stabilito** → P5 `PENDING_HUMAN` |
| Moduli ES su `file://` (doppio click) | **Senza** `--allow-file-access-from-files`: script classici ✔, modulo inline ✔, modulo esterno ✘, `import` ✘. Con il flag tutto ✔. `Worker` da `Blob` ✔. `showDirectoryPicker`, `VideoEncoder`, `MediaRecorder` VP9 presenti in Edge 158 | Firefox non verificato |
| Export deterministico frame→disco→mp4 | 30/30 frame **distinti** (30 hash), 16,0 ms/frame (codifica PNG 3,9 + POST 11,7), mp4 1280×720@30 con ffmpeg 9.1; hardening del sink: token errato→404, path traversal→404, non-PNG→400 | I frame sono **segnaposto** (legami casuali, non fisica) → prova solo la pipe. 1,23 MB/frame ⇒ **~4,4 GB per 60 s a 60 fps** (vedi Step 6). Tetto 413, DNS rebinding, concorrenza non testati |

**Cosa lo spike ha dimostrato di poter fare:** costo fisica sostenibile; export deterministico
fattibile; vincoli di consegna (`file://`) misurati. **Cosa ha dimostrato di NON saper fare:** i
parametri iniziali producono ammassi sovrapposti invece di una rete, un'Acqua ordinata e una
rottura motivata e propagante. È la conferma sperimentale che il confronto di modelli richiesto
dalla specifica **non è una formalità**.

**Next step:** Step 2 — Product Owner.

## Step 2 — Product Owner

[PRODUCT OWNER]: Valore e criteri di accettazione. Il committente non compra una demo: compra la
**capacità di decidere** (modello, parametri, estetica) con evidenza e di *sapere perché* il sistema
si comporta così.

**Confidence:** Medium (il giudizio estetico appartiene al committente; i criteri sul contenuto sono
misurabili, quelli di resa no)
**Assumptions:**
- Utente primario: il committente/autore della serie, non specialista di fisica, su PC desktop
  (i5-1250P/Intel UHD è la macchina di sviluppo; la macchina di visione del committente è **ignota**).
- Browser: Edge/Chrome correnti; Firefox non disponibile qui → PENDING_HUMAN.
- Nessun backend. Lingua UI: italiano (stringhe in una tabella, non sparse nel codice).
- La metafora è dichiarata: non si simulano quattro sostanze reali (§3.2).

### Value statement
**Who:** committente (decisore), poi chi produrrà il video (ciclo 008); il Validatore (agenti) come
secondo utente dei dati.
**Problem:** non si può scegliere un modello dinamico "a occhio" su una singola configurazione
(§3.3): serve un banco di prova ripetibile con indicatori e una resa visiva su cui giudicare.
**Impact of solving it:** si arriva a un modello scelto con evidenza (matrice A/B/C misurata),
a un laboratorio manipolabile e riproducibile (seed + preset JSON) e a una base tecnica per il
video, con i limiti noti dichiarati.
**Impact of NOT solving it:** si produrrebbe un'animazione "bella ma incomprensibile" (rischio
esplicito §1) o si scoprirebbe tardi (come nello spike) che Acqua non è una rete e la rottura è
una manopola della regia.

### Contenuto vs resa (criteri separati, come richiesto dal protocollo)
**A. Correttezza del contenuto (misurabile, automatizzabile in Node)**

| ID | Criterio (osservabile, binario) | Priorità |
|----|---------------------------------|----------|
| AC-601 | Tre modelli A/B/C eseguiti dallo **stesso** motore con stessi seed e condizioni; matrice comparativa prodotta da indicatori **misurati** (≥5 seed di taratura + 10 riservati 101–110), con raccomandazione motivata e limiti | Must |
| AC-602 | **Relazioni d'ordine pre-registrate** (R1–R7, Step 3) valgono per ≥4/5 seed in ciascuna finestra di fase **su seed riservati**, con margini fissati *prima* sul set di taratura. Sono incluse metriche che l'input imposto non può far passare banalmente (ablazione: Aria con `flowStrength=0` deve **fallire** R3) | Must |
| AC-603 | **Niente collasso**: per ogni preset approvato, in ogni fase la frazione di particelle con vicino a <0,3·R0 è ≤ 10 % (lo spike: 74–85 %); nessuna sovrapposizione persistente | Must |
| AC-604 | **Robustezza**: su ≥200 estrazioni casuali **dentro i range degli slider** (incluso ogni estremo), per 60 s simulati: nessun NaN, nessuna particella fuori dominio, legami ≤ tetto per particella, velocità ≤ vmax. Se un limitatore di sicurezza interviene, il contatore visibile aumenta (AC-642) | Must |
| AC-605 | **Rottura Acqua→Fuoco motivata**: in un'ablazione che **congela ogni parametro di soglia/rigidità dei legami al valore di Acqua** durante la transizione, la rottura avviene comunque, innescata dal crescere di una variabile di stato (strain/fatica/stress/energia) e non da una modifica di soglia da parte della regia. Ogni rottura registra il **codice causa** (termine del criterio che ha superato la soglia) | Must |
| AC-606 | **Acqua stabile e viva**: ≥80 % dei legami presenti a inizio Acqua sopravvive ≥6 s *prima* dell'onset di rottura; velocità media > soglia di vita (non congelata) e < tetto; onset nell'ultimo 30 % di Acqua o nella transizione | Must |
| AC-607 | **Niente sfarfallio di legami**: la stessa coppia si ri-lega entro 0,5 s da una rottura ≤ 5 % delle volte (spike 15 %) | Must |
| AC-608 | **Determinismo**: stessa (seed, config, build del motore, engine JS) → **stato completo** identico (posizioni, velocità, stress/energia, insieme dei legami, PRNG) ai frame 0, 600, 3000, a prescindere dal frame rate del browser e dalla visibilità dei pannelli. Differenze tra engine/piattaforme documentate, non nascoste | Must |
| AC-609 | **Continuità**: ID e numero di particelle invariati lungo tutto il ciclo; il Phase Controller non ha accesso in scrittura allo stato delle particelle (verifica statica + test); nessun parametro *effettivo* ha un salto per-step oltre un limite dichiarato; nessun salto di indicatori fra due frame consecutivi eccetto la rottura Acqua→Fuoco | Must |
| AC-610 | **Nessun numero magico**: ogni grandezza regolabile è in `ParamSchema` (nome, unità, min, max, default, gruppo, descrizione); la scansione statica dei sorgenti `lab/src/sim` non trova letterali numerici fuori da una lista ammessa (0, 1, 2, EPS nominata…) | Should |
| AC-611 | **Indicatori §9**: tutti i 12 calcolati, ciascuno validato su una fixture costruita a mano (es. 6 particelle con grado, cluster e KE noti) | Must |
| AC-612 | **Nomi onesti**: nessuna variabile chiamata "energia potenziale" se non è Σ½k(r−L0)²; le grandezze astratte si chiamano `internalEnergy`/`bondStress`/`activation`/`bondFatigue`; tabella nel documento §17 | Should |
| AC-613 | **Bilancio energetico** (solo se si adotta l'attuazione D-606): E_rilasciata alla rottura = E_elastica immagazzinata − perdite, entro tolleranza dichiarata, in un test a rete piccola | Must *se* D-606 è adottata |

**B. Resa, UI e consegna (osservabili; parte umana)**

| ID | Criterio | Priorità |
|----|----------|----------|
| AC-620 | Il laboratorio si apre con **doppio click** (`file://`), senza flag speciali, **0 richieste di rete**, console senza errori; fallimento del contesto Canvas → messaggio visibile | Must |
| AC-621 | Controlli §10.2 funzionanti: Play/Pause, Restart, Reset, Step frame, velocità, seed, N, dimensione campo, modalità Timeline/Adaptive | Must (Adaptive: Should) |
| AC-622 | Sette modalità §10.5 selezionabili e funzionanti: Particles, Bonds, Forces, Velocity, Clusters, Energy/Stress, Diagnostics | Must |
| AC-623 | Pannello diagnostico con grafici temporali ≥120 s di storia, **memoria limitata** (ring buffer) | Must |
| AC-624 | Preset JSON: salva/carica con `schemaVersion`, `engineVersion`, seed, N; un file non valido è **rifiutato con messaggio visibile e senza alterare lo stato** (AC-643); preset per ciascuna fase e per il ciclo completo, tutti modificabili | Must |
| AC-625 | Pulsante **Ciclo completo**; **loop di una singola fase** per la calibrazione (§10.3) | Must |
| AC-626 | Prestazioni: in Node fisica ≤3 ms/step @500 e ≤6 ms/step @1000 (spike: 1,0 / 2,1); nel browser reale del committente ≥55 FPS @500 con legami e glow | automatico: Must · browser reale: `PENDING_HUMAN` (P5) |
| AC-627 | Con `prefers-reduced-motion: reduce` il laboratorio **parte in pausa** con avviso visibile (resta pilotabile a step) | Should |
| AC-628 | **Resa**: per ciascuna fase e transizione esiste uno screenshot di un fotogramma reale, **letto da un agente diverso dal Builder** (Art. 20); le sei domande di §19 sono poste al committente | automatico: Must · giudizio: `PENDING_HUMAN` (P8) |
| AC-629 | Predisposizione export: modalità *frame-by-frame* basata su tempo simulato (indipendente dal frame rate), metadati {seed, hash config, versione motore, fps, risoluzione}, UI nascosta, e una **prova headless end-to-end** con ffmpeg | Should (completo nel ciclo 008) |
| AC-630 | Rapporto di confronto modelli (Fase 1, §15): diagramma delle forze, variabili per particella, regole di legame, accumulo/rilascio, matrice A/B/C, raccomandazione, validazione critica | Must |
| AC-631 | Documento esplicativo §17: **tutte e 12 le domande** con risposta in italiano non specialistico, ogni affermazione tracciabile a codice o test; **letto da un lettore che non l'ha scritto** (Art. 20) | Should (bozza), Must al ciclo 007 |
| AC-632 | **Nessuna regressione**: Type-A A-001…A-015 invariati (i moduli NRC non sono toccati) | Must |

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1 (decine di nuovi controlli), Q2 (slider vs Phase Controller vs seed/N), Q3 (stati
incoerenti raggiungibili), Q5 (input ignorato/frainteso → risultato silenziosamente sbagliato).
**Findings:**
1. **Q1/P2** — "intensità delle forze per fase" (§10.3) e "slider delle forze" (§10.4) sono *lo stesso
   dato* offerto due volte; il colore per fase è invece indipendente dalla fisica.
2. **Q2/Q3** — Durante una transizione i parametri effettivi sono interpolati: uno slider che
   modifica "il valore" non ha un significato univoco (keyframe della fase di partenza? di arrivo?
   valore istantaneo che il controller sovrascrive al frame dopo?).
3. **Q3** — Cambiare N, seed o dimensione campo a simulazione in corso non può cambiare lo stato
   senza ricominciare; combinazioni incoerenti dei parametri (soglia di rottura < soglia di
   formazione → formazione/rottura a ripetizione, cioè lo sfarfallio misurato); durata di
   transizione > durata di fase; preset caricato con N o versione del motore diversi.
4. **Q5** — I limitatori di sicurezza (velocità/accelerazione) mantengono la simulazione "stabile"
   anche a parametri assurdi (spike Q6: a ×50 la velocità massima è esattamente il limitatore, 30):
   l'operatore crederebbe che lo slider funzioni mentre sta guardando il limitatore. Un seed modificato
   ma non applicato, o un export senza metadati, sono altri silenzi.
**Resolution (diventano criteri):**

| ID | Criterio | Priorità |
|----|----------|----------|
| AC-640 | **Un solo archivio di parametri** (`ParamSchema` + config). Ogni fase è un *keyframe* completo; gli slider modificano **il keyframe della fase selezionata**; accanto a ciascuno è mostrato in sola lettura il **valore effettivo** corrente, con un marcatore quando differisce (interpolazione in corso). "Intensità per fase" è una macro *derivata* (moltiplicatore di gruppo), non un secondo archivio. Il colore è l'unico parametro dichiaratamente indipendente (solo rendering) | Must |
| AC-641 | N, seed, dimensione campo: modifica → badge **"da riavviare"** ben visibile finché non si preme Restart; mai applicati silenziosamente a metà corsa | Must |
| AC-642 | Contatori visibili degli interventi dei limitatori (velocità, accelerazione, bordo); se >0 in una finestra, indicatore rosso nel pannello diagnostico (Art. 17: fallimento visibile) | Must |
| AC-643 | Validazione **incrociata** dello schema con messaggio visibile: isteresi legami (rottura ≥ formazione×h), durata transizione ≤ durata fase, soglie Adaptive coerenti, N entro il massimo, campo entro il massimo; l'azione invalida è rifiutata o la config è marcata *non eseguibile* | Must |
| AC-644 | Un cambio di fase mentre si modifica uno slider non perde la modifica (resta nel keyframe) e l'export/registrazione usa **uno snapshot immutabile** della config (non lo stato corrente degli slider) | Must |

### Out of scope
Produzione del video finale; calibrazione creativa conclusiva; WebGL; Worker; integrazione col sito;
audio; interfaccia multilingua; salvataggio su server.

**Next step:** Step 3 — Architect.

## Step 3 — Architect

[ARCHITECT]: Struttura e decisioni. Vincoli dominanti dall'evidenza: (1) il sistema di partenza **non**
soddisfa i criteri di contenuto → servono esperimenti prima della UI; (2) `file://` esclude i moduli
ES esterni; (3) le Fasi 1–2 sono ricerca, la Fase 3 è prodotto.

**Confidence:** Medium
**Assumptions:**
- Le tre decisioni non reversibili a basso costo sono: formato di consegna, rappresentazione dei
  legami, modello del rumore. Le altre sono sostituibili dietro interfacce.
- Il budget fisico a N=1000 (2,1 ms/step) lascia margine per ~3× di complessità in più.

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1/Q2/Q3/Q5 (stesso insieme dello Step 2).
**Findings → vincoli strutturali:**
- Un solo `ParamSchema` come fonte unica per UI, validazione JSON, documentazione, test (P1/P2) →
  nessuna struttura con tabelle di parametri duplicate è valida.
- Il Phase Controller espone **`effectiveParams(t)`** come funzione pura e un `keyframes` modificabile:
  la UI non scrive mai gli effettivi (AC-640).
- Un `ConfigSnapshot` immutabile attraversa motore, rendering ed export (AC-644).
- Un **registro di salute** (`SafetyCounters`) è parte dell'interfaccia del motore (AC-642).
**Resolution:** la decomposizione sotto incorpora questi quattro vincoli come interfacce.

### Decomposizione in componenti
```
lab/
  src/sim/        (nucleo PURO: nessun DOM, nessun Date/Math.random/performance.now)
    rng.js          hash contatore (seed, passo, id, canale) → uniforme; nessuna funzione trascendente
    params.js       ParamSchema + validazione incrociata + macro derivate + ConfigSnapshot
    grid.js         griglia uniforme, counting-sort, ordine di iterazione deterministico
    bonds.js        pool a capacità fissa (A,B,rest,age,state,fatigue), adiacenza con tetto, isteresi
    forces.js       repulsione soft-core + attrazione con distanza d'equilibrio + campo + rumore
    model.js        coefficienti dei modelli A/B/C e canali locali (energia, stress, suscettibilità)
    energy.js       varianti di rottura S1 (activation), S2 (elastica+attuazione), S3 (fatica)
    engine.js       fixed timestep + accumulator (tetto sotto-passi), integratore, ordine delle fasi di calcolo
    phase.js        PhaseController: Timeline + Adaptive, curve, sovrapposizioni — pura sui parametri
    metrics.js      12 indicatori §9 su finestre, ring buffer
    snapshot.js     copia immutabile per il rendering (typed array) + eventi (nascita/rottura legami)
  src/render/     canvas.js (Canvas 2D, batch dei legami per alpha, sprite/ombra intercambiabili),
                  palette.js, views.js (7 modalità), export.js (seam frame-by-frame)
  src/ui/         panels.js (generati da ParamSchema), diagnostics.js, presets.js, app.js
  tests/          *.test.mjs (Node, caricamento via vm come tests/harness.mjs)
  tools/          build.mjs → lab/particle-elements.html (file singolo), experiment.mjs (runner A/B/C),
                  frame-sink.mjs (export headless, derivato dallo spike con le contromisure di Step 6)
  docs/           (in `docs/particle-elements/`): confronto modelli, spiegazione §17, ADR
```
Dipendenze: `ui → render → snapshot ← engine ← {phase, forces, bonds, energy, model, grid, rng, params}`;
`metrics` legge il motore; **`phase` non importa nulla di `engine`/stato** (AC-609).

### Approccio A — File singolo con script classici (stesso pattern di `transiti.html`)
Sorgenti come IIFE che registrano su un namespace `Lab`; `tools/build.mjs` concatena in ordine
dichiarato e produce `lab/particle-elements.html`; test in Node via `vm` (il pattern già esistente).
**Trade-offs:** + si apre con doppio click (misurato: script classici ✔ senza flag); + stessa
procedura di build/verifica già nota; + nessuna dipendenza; − niente `import` nativi, ordine di
caricamento gestito dal build (con test che lo enumera); − la struttura di §12.3 è adattata (file
`.js` per modulo ma concatenati).

### Approccio B — Moduli ES + server statico locale (`node lab/serve.mjs`)
Struttura identica a §12.3, `import` nativi, Worker comodi. **Trade-offs:** + codice più pulito,
test senza `vm`; − **il doppio click non funziona** (moduli esterni ✘ senza flag: misurato) → il
committente deve avviare Node; − nuova superficie di server. Con `site/` esiste un precedente di
server, ma per questo strumento l'apertura immediata pesa di più.

### Approccio C — ESM + mini-bundler interno che emette uno script classico
Sorgenti ESM, `tools/build.mjs` rimuove `import/export` e concatena. **Trade-offs:** + codice
moderno e output `file://`; − il "bundler" è un trasformatore di sorgente fragile da scrivere e
mantenere senza dipendenze; − costo non motivato dal beneficio ora.

### Recommendation — D-602: Approccio A, con porta aperta a C
Il nucleo non tocca DOM né globali (salvo `Lab`), quindi una migrazione a ESM resta meccanica.
La struttura di §12.3 è mantenuta **in spirito** (nomi e separazioni equivalenti) ma sotto `lab/src/`
perché `src/` è già il codice del deliverable delle transiti (modifica motivata, §12.3 ammette).

### Decisioni proposte (D-601 … D-613) — da ratificare
| ID | Decisione | Motivazione / evidenza | Reversibilità |
|----|-----------|------------------------|---------------|
| **D-601** | Tecnologia: **Canvas 2D** + JS vanilla. WebGL **solo** se P5 (browser reale) mostra <45 FPS @1000 con la resa target. p5.js/Processing **scartati**: p5 aggiunge una dipendenza e ruba il ciclo di disegno senza servire il confronto; Processing esce dal browser (viola "client-side nel browser") | Spec §12.2 ("la soluzione più semplice che garantisce qualità e prestazioni"); fisica 2,1 ms/step@1000; GPU **non** misurabile qui | alta |
| **D-602** | Consegna: Approccio A (file singolo) | `file://` misurato | media |
| **D-603** | **Un solo motore, tre modelli come famiglie di coefficienti + canali dichiarati**: **A** = schedule globale di tutti i parametri, particelle identiche (suscettibilità ≡ 1, nessuno stress locale); **B** = pochi scalari ambientali globali (temperatura del bagno, compressione) + variabili locali ricche (energia interna, stress, suscettibilità eterogenea, diffusione ai vicini) che *determinano* rumore, attrazione e resistenza dei legami; **C** = schedule completo di A **più** i canali locali di B + attrazione dipendente dalla densità. Il confronto prevede **ablazioni per canale** (acceso/spento) per non ridurre A/B/C a tre set di numeri | Stessi seed e condizioni (§3.3); evita tre basi di codice divergenti. *Rischio dichiarato dal Critic: vedi Step 5* | media |
| **D-604** | Integrazione: **Euler semi-implicito**, `dt = 1/120 s`, accumulator con **tetto 4 sotto-passi per frame** (oltre: il tempo simulato rallenta e un indicatore "sim lag" è visibile; mai spirale della morte). Limitatori v/a **solo come ultima difesa**; gli slider hanno massimi derivati da una regola di stabilità (ω·dt ≤ 0,5 ⇒ `bondStiffness ≤ ~3600` a massa 1) e ogni intervento dei limitatori è contato (AC-642) | Evidenza Q6: i limitatori mascherano; senza limitatori lo spike non permette conclusioni (errors #3) | alta |
| **D-605** | **RNG**: hash a contatore (mixer a 32 bit tipo murmur3/splitmix32) su (seed, passo, id particella, canale); rumore ≈ gaussiano come somma di 3 uniformi (nessun `log/cos`); rumore correlato nel tempo (Ornstein–Uhlenbeck) con 2 float per particella. **Test statistici** (uniformità χ², autocorrelazione lag-1) sul generatore. Cross-engine: dichiarato *best effort*; garanzia per (engine, versione) | Indipendenza dall'ordine d'iterazione → riproducibilità stabile e futura parallelizzazione; `Math.sin/cos` del campo di flusso restano (differenze documentate, §13) | media |
| **D-606** | **Accumulo/rilascio d'energia — candidati da confrontare (§7), non uno solo:** **S1** `activation` per particella (stress interno astratto) **con saturazione e senza retroazione sul rumore** (lo spike mostra che la retroazione produce un burst prematuro); **S2** elastica pura (controllo negativo, già misurata: non rompe); **S3** *carico esterno dichiarato*: il **riposo dei legami si accorcia lentamente** (attuatore, tensegrity) ⇒ l'energia elastica Σ½kΔ² **cresce davvero**, con bilancio energetico verificabile (AC-613); **S4** `bondFatigue` (danno cumulativo di |strain|·dt, soglia di fatica) — analogia dichiarata con la fatica dei materiali. La scelta avviene nel runner (R5/AC-605/AC-606) | Spec §7 chiede ≥2 soluzioni e nomi onesti; la regia non può abbassare soglie per ottenere la rottura (AC-605) | alta |
| **D-607** | **Legami**: pool a capacità fissa (indici, non oggetti), adiacenza per particella con **tetto di coordinazione** (default 6) e cross-check; **isteresi**: r_formazione < r_rottura; **età minima** prima di poter rompere; **raffreddamento per coppia** dopo una rottura (anello breve per particella) → AC-607; stati {nuovo, stabile, sollecitato, indebolito, in rottura} derivati (non memorizzati) da strain/fatica/età; rinforzo "uso→forza" come in Physarum (semplificato, vedi Step 4/5) | spike: 15 % ri-legami; Map con oggetti non adatta a >1000 legami e ad una GC regolare | media |
| **D-608** | **Anti-collasso**: potenziale a coppia con **distanza d'equilibrio** e nucleo ripido (rep. soft-core a range finito + *hard core* a r<0,3·R0); primo esperimento (WP2) studia la **forma della forza** per rispettare AC-603 **prima** di tarare le fasi. La causa dei 74–85 % di sovrapposti **non è diagnosticata**: non assumerla | spike G1 | alta |
| **D-609** | **Ordine in Acqua**: prima **emergente** (coordinazione locale; termine angolare tra legami come candidato da testare), poi — *solo come controllo e rete di sicurezza dichiarata "ordine imposto"* — un potenziale periodico debole (spec §4.2.G). Mai nascosto: la UI/ il rapporto indicano quale dei due ha prodotto la rete | AC-602 R4; spike: ordine non emergente | alta |
| **D-610** | **Rendering**: motore → `snapshot` immutabile (typed array copiati) → renderer; legami in **batch per fasce di alpha** (6 `stroke` per frame invece di 1500); glow: *sprite pre-renderizzato + `lighter`* **e** `shadowBlur` entrambi implementati dietro la stessa interfaccia; la scelta definitiva è presa **dopo P5** (ranking non stabilito). Colore guidato dalla dinamica (stress del legame, velocità, cluster), non solo dalla fase | Spec §11.2 ("il colore deve accompagnare la dinamica"); evidenza contraddittoria sul glow | alta |
| **D-611** | **Pipeline di sviluppo "dinamica prima, UI dopo"** (accolta dall'Explorer, Alt. 6): `experiment.mjs` (Node, senza UI) + **un visualizzatore minimo** che produce un montaggio di frame per fase, *prima* del laboratorio completo; gate di decisione dopo WP3 | Spec §19: "prima trovare la dinamica giusta, poi perfezionare" | alta |
| **D-612** | **Export**: *seam* `runHeadless(configSnapshot, {frames, fps, onFrame})` basato su tempo simulato; due percorsi — (a) interattivo nel browser (PNG su cartella con `showDirectoryPicker` o WebM con MediaRecorder/WebCodecs dove disponibili), (b) **automatico** `frame-sink.mjs` + Edge headless + ffmpeg. Il sink serve **anche la pagina** (stessa origine: niente `Access-Control-Allow-Origin: *`) e invia i frame **in pipe a ffmpeg** invece di scrivere ~1,2 MB/frame su disco. Il completamento è del ciclo 008 | Step 6 (D-hardening); AC-629 | alta |
| **D-613** | **Tre ruoli di artefatto**: (i) `particle-elements.html` = laboratorio; (ii) `experiment.mjs` = banco di prova numerico; (iii) `frame-sink.mjs` = strumento di produzione. Solo (i) è consegnato al committente come prodotto; (ii)/(iii) sono strumenti del team | separazione fisica/regia/rendering/UI (§2.4) | alta |

### Relazioni d'ordine pre-registrate (per AC-602) — **definite prima degli esperimenti**
Finestra di fase = ultimi 3 s di ciascuna fase (a regime); medie su ≥2 cicli; margini numerici fissati
sul set di taratura (1–5), poi *validati su 101–110 senza ritocchi*.
- **R1** KE: Fuoco > Aria > Terra ≥ Acqua, con rapporti minimi dichiarati; Acqua *non congelata* (velocità media > ε_vita).
- **R2** Legami: Fuoco ≈ 0; in Terra la serie temporale del numero di legami è crescente con pendenza > 0 e raggiunge ≥ Y % del plateau; Acqua ≥ Terra.
- **R3** Aria: allineamento delle velocità **tra particelle legate** ≥ k×(Fuoco, Terra) **e** velocità di propagazione di una perturbazione lungo la rete > velocità in Terra; **ablazione:** con `flowStrength = 0` R3 fallisce.
- **R4** Acqua ordinata: CV della lunghezza dei legami ≤ 0,7×CV(Aria) **e** ≥ 60 % dei legami entro ±10 % del riposo. *(Lo spike fallisce: 45 %, CV ≈ Terra.)*
- **R5** Rottura: ablazione di AC-605 + onset nell'ultimo 30 % di Acqua; **propagazione** misurata come correlazione fra tempo di rottura e distanza dal primo evento (≥ ρ_min) — G3 dello spike è inconcludente e va rifatto con questa misura.
- **R6** Topologia: componente connessa massima ≥ 50 % di N in Aria, ≥ 60 % in Acqua. *(Spike: 6–12 %.)*
- **R7** Non-collasso (AC-603) in tutte le fasi.

### Piano di lavoro (pacchetti, dentro lo Step 7; ognuno con Self-Test Log)
| WP | Contenuto | Uscita verificabile | Gate |
|----|-----------|---------------------|------|
| WP0 | `params.js`, `rng.js`, `grid.js`, test statici/statistici | test RNG; scansione numeri magici; determinismo base | — |
| WP1 | motore+legami+fixed timestep+metriche, un solo modello | AC-604/607/608/611 in Node | — |
| WP2 | **studio della forma della forza** (D-608) + ordine (D-609) | AC-603 verde su seed 1–5 | **ferma tutto se fallisce** |
| WP3 | modelli A/B/C + S1–S4 + Phase Controller Timeline + `experiment.mjs` + montaggio frame | matrice A/B/C **su seed 101–110**, R1–R7 | **Gate di decisione (D-603/D-606)** → ratifica Arbiter; il committente vede il montaggio |
| WP4 | renderer, viste, UI da `ParamSchema`, diagnostica, preset, ciclo/loop fase | AC-620…625, 640…644 | — |
| WP5 | Adaptive (Should), seam export + prova headless, benchmark real-browser (P5) | AC-621/629/626 | — |
| WP6 | documentazione §17 + rapporto di confronto | AC-630/631 | lettura da un secondo agente |

### Recommendation (struttura)
Approccio **A**, D-601…D-613 come tabella, WP0→WP6 con il gate dopo WP3. Non ho scelto il modello
vincente: la specifica lo vieta e l'evidenza attuale non lo permette. Il candidato iniziale preferito
della specifica (C) è un'ipotesi da *confutare* nel runner.

**Next step:** Step 4 — Explorer.

## Step 4 — Explorer

[EXPLORER]: Genero alternative; non filtro per fattibilità. Ho letto gli Step 1–3 e la memoria
(pattern "snapshot immutabile").

**Confidence:** N/A (fase divergente)

### Alternative 1 — Un solo termostato: le fasi come regioni di un diagramma di stato *(sfida all'Architetto)*
**Tecnica:** analogia (materia che si raffredda/si riscalda con isteresi).
**Idea:** al posto di uno schedule di 8–10 parametri pilotati dal tempo, **una sola variabile di
controllo** T(t) (e magari una di compressione P); le leggi costitutive del "materiale" (distribuzione
delle forze, soglia di legame, rigidità) sono funzioni *fisse* di T. Fuoco = T alta (gas), Terra =
raffreddamento/condensazione, Aria = fluido sotto cisallamento, Acqua = reticolo vicino al
congelamento; riscaldando di nuovo il reticolo **fonde** con **isteresi** (condensa a T più bassa di
quella a cui evapora): una "rottura" fisicamente motivata dal fatto che T ritorna a salire.
**Perché vale la pena:** meno numeri magici (una manopola), fenomeni emergenti (isteresi,
nucleazione) e una narrazione più forte; è esattamente la **Modalità B (Adaptive)** della specifica.
**Sfida all'Architetto:** assume che il Phase Controller pilota un vettore di parametri; qui il
controllo è uno scalare e *sono le leggi del materiale a produrre i regimi*. Cosa emerge: i tempi di
fase non sono più decisi dalla regia ma dalla dinamica del materiale.

### Alternative 2 — Muffa mucillaginosa (Physarum): i legami si rinforzano col "flusso" che li attraversa
**Tecnica:** biomimetica.
**Idea:** la rigidità/spessore del legame cresce con il *traffico* (perturbazione/velocità relativa
che trasporta) e decade se non usato; i legami sovraccaricati si rompono. Rete d'Acqua = rete di
trasporto ottimizzata; Aria = "impulsi di nutrimento" che viaggiano **lungo i legami** (propagazione
letterale, non un campo esterno); la rottura finale è l'effetto di un sovraccarico di flusso.
**Perché vale la pena:** dà una causa *interna* e locale alla rottura (sovraccarico) e rende
visibile la funzione dei legami, che la specifica definisce "centrali" (§5).

### Alternative 3 — Contabilità dell'energia: le molle si *accorciano* (attuatore) e l'energia potenziale è vera
**Tecnica:** provocazione (inversione: invece di far crescere uno "stress" immaginario, far
accorciare la lunghezza a riposo).
**Idea:** in Acqua L0(t) diminuisce lentamente (muscolo/tensegrity): la rete si pre-tende e
Σ½kΔ² **aumenta davvero**; alla soglia i legami cedono e l'energia si converte in cinetica,
**proporzionale** a quanta ne era stata accumulata. Un registro (ledger) lavoro-attuatore →
energia elastica → cinetica → dissipazione rende l'intera storia *controllabile*. Per ottenere un
fronte e non un'esplosione simultanea: onda di contrazione che attraversa la rete (campo esplicito).
**Perché vale la pena:** risolve onestamente il dilemma di §7 ("energia potenziale che si accumula")
con un'ammissione chiara: il lavoro lo fa un attuatore dichiarato, non la quiete.

### Alternative 4 — Ordine per costrizione: reticolo luminoso (Chladni / lattice ottico)
**Tecnica:** entrata casuale (onde stazionarie di Chladni; ioni in un reticolo ottico).
**Idea:** in Acqua si accende un potenziale periodico debole di cui l'ampiezza è un parametro: le
particelle cristallizzano nei minimi; la rottura è il collasso/modulazione dell'ampiezza.
**Perché vale la pena:** è il **controllo di riferimento** per l'ordine (§4.2.G lo cita), dà subito
un'Acqua bellissima e una misura di quanto "ordine emergente" manchi rispetto all'ordine imposto.

### Alternative 5 — Un cursore continuo A→C invece di tre modelli
**Tecnica:** sfida ("perché tre modelli discreti?").
**Idea:** un parametro λ∈[0,1] che interpola da puramente globale a puramente locale; il "confronto"
diventa una scansione di λ con la matrice come mappa.
**Perché vale la pena:** mostra *dove* la qualità si rompe e indica il punto ottimo, non solo tre
punti.

### Alternative 6 — Prima la dinamica in Node, nessuna UI per le prime settimane
**Tecnica:** sfida al piano.
**Idea:** il banco di prova numerico e un montaggio di frame per fase vengono **prima** di pannelli e
slider; l'interfaccia si costruisce solo su un modello già scelto. *(L'Architetto l'ha accolta: D-611.)*
**Perché vale la pena:** la specifica stessa dice "non ottimizzare prematuramente, prima trovare la
dinamica giusta".

### Challenge to Architect's recommendation
L'Architetto ha dato per scontato che **la regia sia un vettore di parametri nel tempo** e che il
confronto sia fra **tre assetti di coefficienti**. Rimuovendo la prima ipotesi emergono le Alt. 1 e 2
(controllo scalare / legge costitutiva; propagazione lungo la rete); rimuovendo la seconda emerge la
Alt. 5 (continuum). Il rischio che sia l'Alt. 1 la vera "dinamica giusta" e Timeline un suo
sottocaso ricostruito per la regia non è escluso.

**Next step:** Step 5 — Critic.

## Step 5 — Critic

[CRITIC]: Critico Step 3 e Step 4. Le valutazioni dell'evidenza preliminare sono parte del
lavoro: **il campione dello spike è debole** (un solo parametro-set scelto a mano, seed di taratura
usati anche come robustezza, G3 inconcludente, benchmark GPU inconcludente, intestazione errata in
Q5, Q6 «senza limitatori» non è una prova di stabilità): vedi errors #2–#8.

**Confidence:** Medium
**Assumptions:** lo spike non è un risultato di prodotto, solo una misura di fattibilità e di *dove
guardare*; il Builder non deve citarlo come prova di nessun criterio.

### Approccio A (file singolo, script classici)
| Finding | Severity | Mitigation |
|---|---|---|
| Ordine di caricamento e namespace globale `Lab`: un modulo mancante produce errori runtime lontani dalla causa | Medium | Lista ordinata unica in `build.mjs` + test che carica *ogni* file via `vm` nell'ordine e verifica le esportazioni attese (come `JS_ORDER` in `tools/build.mjs`) |
| Seam "nucleo puro" violabile (qualcuno usa `Date.now`/`Math.random` in `sim/`) → determinismo silenziosamente rotto | High | Test statico che vieta `Math.random`, `Date.`, `performance.`, `document`, `window` in `lab/src/sim` (stesso schema del seam `Astronomy.` della build esistente) |
| File singolo che cresce (UI+render+sim+preset+docs inline) | Low | Budget di peso dichiarato nel test (come AC-216 del sito) |
| Nome del file/percorso: due artefatti HTML nella radice confondono | Low | `lab/particle-elements.html`; registrare in `docs/MAP.md` |

### Approccio B (ESM + server)
| Finding | Severity | Mitigation |
|---|---|---|
| Il committente non può aprirlo con doppio click (misurato) | High | Scartato come consegna; ammesso solo come modalità sviluppo opzionale |
| Nuovo server = nuova superficie di attacco | Medium | non applicabile se scartato |

### Approccio C (ESM + mini-bundler)
| Finding | Severity | Mitigation |
|---|---|---|
| Il trasformatore regex di `import/export` rompe su pattern non previsti | Medium | Rinviato: nessuna ragione di adottarlo ora; riconsiderare solo se il numero di moduli >25 |

### D-603 (un motore, tre modelli = tre famiglie di coefficienti)
| Finding | Severity | Mitigation |
|---|---|---|
| **A, B, C diventano tre set di numeri di *una* simulazione**, il confronto è una ricerca di parametri e **non** un confronto di architetture; la matrice non direbbe se la differenza è dovuta ai canali locali o al tuning | **High** | Definire in anticipo *quali canali strutturali* B e C aggiungono (energia/stress locale, diffusione, densità, suscettibilità) e fare **ablazioni per canale** (tabella canale×modello×indicatore); fissare **budget di tuning uguale** (stesso numero di valutazioni del runner per modello) per evitare che il modello più tarato "vinca" |
| Il modello B senza schedule globale non attraversa le fasi: come è guidato? | Medium | D-603 specifica scalari ambientali (bagno, compressione) → verificare che il solo bagno basti a produrre i 4 regimi, altrimenti B è "non idoneo" (esito legittimo, §3.3) |
| La differenza A vs C potrebbe emergere solo con parametri diversi in ciascuno: confronto non equo | High | Confronto a **iper-parametri ottimizzati per modello** su seed di taratura, valutazione su seed riservati |

### D-606 (S1–S4)
| Finding | Severity | Mitigation |
|---|---|---|
| S1: lo spike mostra burst a ~2,5 s e tempo insensibile alla velocità di carico → c'è una **retroazione**; D-606 la elimina ma non la ha dimostrata come causa | High | Esperimento diagnostico prima: S1 con/senza il fattore `(1+heat·s)` sul rumore; riportare le due curve |
| S3 (attuatore): la contrazione globale restringe i cluster → **sovrapposizioni** (AC-603), e una tensione omogenea porta a rottura **simultanea** (G3) | High | Contrazione come **onda** (campo esplicito, parametri visibili); repulsione con nucleo ripido (D-608); misura di propagazione R5 |
| S3 introduce lavoro esterno: la regia sta di nuovo "pilotando" la rottura? | Medium | Distinguere *carico* (permesso: campo dichiarato, §2.2) da *soglia* (vietato: AC-605); l'ablazione AC-605 deve congelare le soglie, non l'attuatore |
| S4 (fatica): rottura dipendente dal cammino, difficile da spiegare in §17 | Medium | Una sola formula, un solo parametro in più, grafico dell'accumulo nel pannello |
| Quattro soluzioni + tre modelli = 12 combinazioni → esplosione dello spazio | Medium | Matrice ridotta: S2 solo come controllo negativo su A; S1/S3/S4 sui tre modelli → 10 celle × 5 seed ≈ 50 run di 2 cicli (~46 s simulati ciascuno ⇒ minuti in Node) |

### D-604/D-605 (integratore, RNG)
| Finding | Severity | Mitigation |
|---|---|---|
| I limitatori mascherano instabilità e l'operatore crede che lo slider funzioni (UX Q5) | High | Contatori visibili, indicatore rosso, e **test AC-604 che fallisce se i limitatori intervengono** nelle configurazioni approvate |
| `Math.sin/cos` del campo di flusso e dell'OU non sono garantiti identici fra engine | Medium | Dichiararlo (§13 lo permette); per l'export di produzione usare **sempre la stessa build di Edge** (frame sink) e salvare la versione del browser nei metadati |
| Hash a contatore: qualità statistica non scontata; correlazione tra canali | Medium | Test χ²/autocorrelazione; canali distinti nell'input dell'hash |
| Dinamica caotica: una differenza di 1 ulp diverge in pochi secondi → "stesso seed, altro PC" produce un video diverso | Medium | Mai promettere l'identità cross-machine; l'export è riproducibile solo con la stessa build; i **preset approvati** sono validati per *robustezza qualitativa* su più seed (non per identità) |

### D-607/D-608/D-609 (legami, anti-collasso, ordine)
| Finding | Severity | Mitigation |
|---|---|---|
| La causa dei sovrapposti non è nota: D-608 propone una forma di forza senza averla diagnosticata | High | WP2 = esperimento diagnostico (sweep della forma: Morse/Lennard-Jones/soft-core+hard-core; della densità; del tetto di coordinazione) **con gate**; non si procede ai modelli con AC-603 rosso |
| Il tetto di coordinazione 6 **satura** (grado medio 5,6–5,7 ≈ tetto): la "coordinazione" misurata è il tetto, non una proprietà emergente | High | Riportare la distribuzione dei gradi e la frazione al tetto; testare tetto 4/5/6/∞ come *variabile sperimentale*; vietato interpretare un grado limitato dal tetto come emergente |
| Isteresi e raffreddamento per coppia possono congelare la rete (nessuna riorganizzazione in Aria) | Medium | R3/R6 misurano la mobilità di rete; il raffreddamento è un parametro con range |
| Rete d'Acqua "ordinata" potrebbe non emergere mai con regole puramente a coppie in 2D | High | D-609 prevede il termine angolare e, come rete di sicurezza **etichettata**, il potenziale periodico; la matrice riporta chi ha prodotto l'ordine |

### Metriche e pre-registrazione (AC-602)
| Finding | Severity | Mitigation |
|---|---|---|
| **Goodhart**: le relazioni R1–R7 premiano ciò che misurano; un modello può superarle senza *sembrare* le quattro fasi | High | Le metriche sono necessarie, non sufficienti (§9): ogni cella della matrice ha anche **un montaggio di frame letto da un secondo agente** (Art. 20) e il giudizio del committente (P8) |
| **Allineamento dell'Aria = campo imposto** (spike: relax verso il campo) → R3 banale | High | R3 usa velocità tra particelle *legate* + propagazione lungo i legami + **ablazione `flowStrength=0`** (già in AC-602) |
| Seed di taratura = seed di verifica rischia l'overfitting | Medium | Seed riservati 101–110, margini fissati prima, nessun ritocco dopo la validazione |
| Finestre "ultimi 3 s" sensibili alla durata delle fasi | Low | Durata della finestra come parametro dichiarato, verificata a 2 valori |

### Alt. 1 (termostato unico / diagramma di stato)
| Finding | Severity | Mitigation |
|---|---|---|
| Come **modalità principale** rompe la Timeline deterministica per il video (le durate diventano emergenti): contraddice §8 Modalità A | High | **Non adottare come controllo primario.** Adottare come implementazione della *Modalità B (Adaptive)* e come esperimento del ciclo 007 |
| L'Aria non è uno stato della materia in equilibrio (è flusso): la mappatura "stati della materia" rischia analogie improprie (§18: evitare termini scientifici usati impropriamente) | Medium | Dichiarare la mappa come metafora; evitare "plasma/fase liquida" nella UI |

### Alt. 2 (Physarum)
| Finding | Severity | Mitigation |
|---|---|---|
| Soluzione completa del flusso in rete = sistema lineare ad ogni passo (costo >> budget) | High | **Solo la versione locale e semplificata**: rinforzo proporzionale a |velocità relativa lungo il legame| mediata, decadimento esponenziale (richiesto da §4.2.E: legami che si rinforzano/indeboliscono) |
| Nomi: «flusso» di cosa? rischio di termine improprio | Low | Chiamarlo `bondUse`/`traffic`, definirlo nel documento |

### Alt. 3 (attuatore) — *vedi D-606/S3*
Valutata sopra. **Il candidato più promettente per AC-605/AC-613**, con il rischio di collasso e
rottura simultanea già indicati.

### Alt. 4 (reticolo imposto)
| Finding | Severity | Mitigation |
|---|---|---|
| Contraddice la preferenza della specifica "non imporre immediatamente una griglia"; la rottura per modulazione dell'ampiezza sarebbe **cosmetica** | High | **Non adottare come meccanismo primario di Acqua né di rottura.** Tenere come **controllo/rete di sicurezza esplicitamente etichettata** (D-609) |

### Alt. 5 (cursore continuo λ)
| Finding | Severity | Mitigation |
|---|---|---|
| Nasconde le differenze discrete tra architetture e rende la matrice meno leggibile al committente | Medium | Adottare **solo come strumento del runner** (scansione), non come UI primaria |

### Alt. 6 (dinamica prima)
| Finding | Severity | Mitigation |
|---|---|---|
| Il committente non vede nulla per molto → feedback tardivo | Medium | Visualizzatore minimo (montaggio di frame per fase) già al gate WP3 |

### UX Coherence standing check (Q3, Q5 — obbligatori)
- **Q3** *Il tuo utente può raggiungere uno stato incoerente?* Sì: (a) modifica di slider durante
  l'interpolazione (AC-640); (b) N/seed/campo cambiati a corsa in corso (AC-641); (c) parametri
  incrociati incompatibili (AC-643); (d) preset con `engineVersion` diversa: **non coperto** →
  aggiungere regola: se la versione del motore differisce, il caricamento è consentito ma con
  **avviso visibile "non riproducibile"** e il hash della config è mostrato; (e) Adaptive con soglie
  contraddittorie può ciclare in modo patologico → tetto di tempo per fase e avviso (AC-643).
  Severity **High** finché (d) non ha un criterio. *Raccomando AC-645 (Must): avviso di versione.*
- **Q5** *Un input ignorato produce un output silenziosamente sbagliato?* Sì: limitatori
  (AC-642), seed non applicato (AC-641), export senza metadati (AC-629/644), `0` come valore (E1 del
  ciclo 004): *il valore `0` è valido e non significa "non impostato"*. Severity **High**
  mitigata dai criteri citati.
- **Process finding:** Step 2 e 3 contengono il blocco UX Coherence → nessun finding di processo.

### Ranking (dal meno al più accettabile)
1. **Alt. 4 come meccanismo primario** — l'ordine e la rottura sarebbero imposti, non emergenti.
2. **Approccio B come consegna** — il doppio click non funziona (misurato).
3. **Alt. 1 come controllo primario** — rompe la Timeline deterministica.
4. **Alt. 2 completa (risoluzione di rete)** — costo fuori budget.
5. **D-603 senza ablazioni né budget di tuning uguale** — confronto non informativo.
6. **S1 con retroazione sul rumore** — già misurata inadeguata.
7. **Approccio C** — accettabile ma non giustificato ora.
8. **Approccio A** — rischio basso e mitigabile.
9. **Alt. 3 (attuatore) con mitigazioni** — promettente.
10. **Alt. 6 (dinamica prima)** — riduce il rischio principale.

### Verdict
**Unacceptable:** Alt. 4 come meccanismo primario; Approccio B come consegna; Alt. 1 come controllo
primario della Timeline; qualsiasi progetto in cui la regia abbassa una soglia/rigidità per causare
la rottura (AC-605); citare i risultati dello spike come prova di un criterio.
**Acceptable with mitigations:** Approccio A (test statico del seam e dell'ordine di caricamento);
D-603 (ablazioni per canale, budget di tuning uguale, seed riservati); D-606 con S1 corretta, S3 a
onda, S4; Alt. 2 *semplificata*; Alt. 5 come strumento; Alt. 6; D-607/608/609 con gate WP2 e
distribuzione dei gradi; AC-645 (avviso di versione).

**Next step:** Step 6 — Destroyer.

## Step 6 — Destroyer

[DESTROYER]: Attacco la soluzione guida (Approccio A + D-601…D-613). **Limite dichiarato di
indipendenza:** Critic e Destroyer sono lo stesso modello; la separazione è di *prospettiva*
(consistenza vs avversario), non di agente. Segnalo qui perché il protocollo richiede l'indipendenza.

**Confidence:** Medium
**Assumptions:** strumento locale, utente singolo e fidato ma che apre **file ricevuti da altri**
(preset JSON, link con `#hash`), sulla stessa macchina in cui girano un browser con altre schede
aperte (che possono emettere richieste verso `127.0.0.1`).

### Attack surface analysis

#### Preset JSON / hash URL (non fidati)
| Vector | Severity | Exploitability | Hardening path |
|---|---|---|---|
| `N` enorme (es. 1e9) o campo gigante → allocazioni di typed array e di griglia (cellCount) → tab congelata/OOM | High | High | massimi **nello schema** (N ≤ N_max, celle ≤ C_max, capacità legami ≤ B_max); rifiuto *prima* di allocare |
| `NaN`, `Infinity`, `-0`, stringhe al posto dei numeri; chiavi sconosciute; `__proto__`/`constructor` → inquinamento del prototipo nel merge della config | High | Medium | parser **a whitelist** costruito da `ParamSchema`; `JSON.parse` con ricostruzione in un oggetto nuovo (`Object.create(null)`); controllo `Number.isFinite` e range; chiavi extra → errore visibile |
| Nome del preset/etichette inserite con `innerHTML` → XSS (il preset arriva da fuori) | High | Medium | stessa regola già in NRC-A-003: **nessun `innerHTML/insertAdjacentHTML/outerHTML/document.write` con variabili** in `lab/`; **estendere il test statico al nuovo deliverable** |
| File profondo/gigante (stringa 500 MB, annidamento) | Medium | Medium | tetto sulla dimensione (es. 256 KiB) prima del parse |
| `#seed=...&n=...` nell'URL come canale d'attacco o di errore silenzioso | Low | Medium | trattati come preset non fidato (stessa validazione) |
| `engineVersion` diversa o assente → ripetibilità falsa | Medium | High | AC-645: avviso e hash visibili |

#### Server di esportazione locale (`frame-sink.mjs`, derivato dallo spike)
| Vector | Severity | Exploitability | Hardening path |
|---|---|---|---|
| Qualunque pagina nel browser dell'utente può fare POST a `127.0.0.1:porta`; lo spike risponde `Access-Control-Allow-Origin: *`. Il token a 16 hex nel percorso lo protegge, ma compare nei log/URL e la porta è scansionabile | Medium | Low–Medium | **stessa origine** (il sink serve anche la pagina) → nessun CORS aperto; **Host header check** (anti DNS-rebinding); token ≥128 bit in header, non in URL; scadenza |
| **Riempimento disco**: 1,23 MB/frame misurati ⇒ 60 s a 60 fps ≈ **4,4 GB**, a 1080p di più; il sink ha tetto per frame (8 MB) ma **non totale**; e termina dopo 150 s fissi (un export più lungo si interrompe a metà **senza errore**) | **High** (per l'utente stesso) | High | invio **in pipe a ffmpeg** (nessun file per frame); tetto totale di byte e di frame; controllo spazio libero; timeout **configurabile e dichiarato**; terminazione con codice d'errore e messaggio |
| Nome file dal client (`/f/<token>/<n>`) | Low | Low | già vincolato a cifre; indice monotono e senza buchi, altrimenti errore |
| Metadati forgiati: i frame appartengono a una config diversa da quella dichiarata | Medium | Low | il sink registra **l'hash della config** ricevuta e l'hash cumulativo dei frame; `verify` rigenera e confronta |
| Concorrenza/frame fuori ordine | Low | Medium | richiesta sequenziale e numerazione stretta |
| Tetto 413 e DNS-rebinding **non testati** nello spike | — | — | test espliciti in WP5 |

#### Motore / numerica
| Vector | Severity | Exploitability | Hardening path |
|---|---|---|---|
| **Un NaN è silenzioso**: verificato con `evidence-006/nan-probe.mjs` (200 particelle, `x[5]=NaN`, 50 step): nessuna eccezione, il NaN **non si propaga** (1 particella su 200 resta NaN) ma quella particella **esce dalla ricerca dei vicini** (indice di cella NaN → non inserita) e continua a essere disegnata/contata; il flag `s.nan` viene impostato ma nulla ferma la simulazione. *(Una mia prima ipotesi — "la catena `next` si corrompe e il NaN avvelena la griglia" — è **smentita** dalla prova.)* | Medium | Medium | controllo di finitezza per step (O(N), trascurabile); se fallisce → **arresto con messaggio e dump dello stato** (Art. 17), mai continuare; la griglia clampa e *conta* gli indici fuori range; test che inietta un NaN e verifica l'arresto visibile |
| Tab nascosta: `requestAnimationFrame` sospeso → alla ripresa l'accumulator è enorme (spirale) | High | High | tetto dei sotto-passi (D-604) + scarto del tempo in eccesso con contatore "tempo perso" visibile |
| Slider ai massimi (kRep, rumore, flusso) o preset estremi → limitatori in azione permanente | Medium | High | AC-642 + AC-604; i massimi derivano dalla regola di stabilità |
| Cresce all'infinito il log delle rotture o la cronologia dei grafici | Medium | Medium | ring buffer con capacità fissa (AC-623) |
| Rendering: Forces su tutte le particelle (N frecce) o `shadowBlur` a N alti | Medium | Medium | Forces per **selezione** (§10.5 lo prevede); fallback a qualità ridotta se il frame time supera una soglia, con avviso |
| `localStorage` pieno/corrotto per il salvataggio locale | Low | Low | try/catch con messaggio visibile; JSON versionato; mai fallimento silenzioso |

### Fault tolerance assessment
- *Nessuna dipendenza esterna in esecuzione* (nessun CDN): non c'è un fallimento "di rete".
- **Contesto Canvas non creato** → messaggio visibile e arresto pulito (checklist frontend).
- **`showDirectoryPicker`/WebCodecs assenti** (Firefox, non verificato) → fallback a download di PNG
  singoli o WebM via MediaRecorder; mai un pulsante che non fa nulla.
- **ffmpeg assente** (c'è solo su questa macchina) → il sink salva PNG e dichiara l'assenza; la
  procedura di produzione del ciclo 008 lo elenca come **prerequisito**.
- **Stato dopo errore**: il Restart/Reset deve riportare a uno stato valido anche dopo NaN o rifiuto di
  un preset (nessun stato "a metà").
- **Ambiente**: PowerShell blocca gli `.ps1` (errors #1) → ogni runbook usa `-ExecutionPolicy Bypass`.

### Abuse scenarios
1. *Un collaboratore invia un preset con `N=2000000` e `fieldSize=1e6`.* → senza tetti pre-allocazione
   → browser inchiodato. Mitigato dal rifiuto pre-allocazione.
2. *Una pagina web aperta nell'altra scheda scansiona `127.0.0.1` durante un export.* → con
   `ACAO:*` e un token indovinabile potrebbe scrivere frame; mitigato da stessa origine + header +
   token lungo.
3. *Il committente porta damping a 0 e rumore al massimo "per vedere".* → senza contatori vede un
   movimento "perfetto" dovuto ai limitatori e conclude che il modello va bene (UX Q5).
4. *Qualcuno modifica il Phase Controller per scrivere posizioni "per far quadrare la scena".* → il
   test del seam (AC-609) deve fallire.
5. *Si esporta un video "riproducibile" e lo si rigenera su un altro PC con un altro engine.* →
   differisce; i metadati dichiarano l'engine; non si promette l'identità.

### Verdict
**SURVIVES adversarial review:** conditionally
**Conditions (hardening richiesto prima dell'ACCEPTED):**
1. Whitelist da `ParamSchema` + tetti di N/campo/celle/legami/dimensione file + rifiuto prima di allocare + chiavi proibite; test con ≥10 file malformati.
2. Estensione del test statico "niente `innerHTML` con variabili" e dei divieti `Math.random/Date/performance/document/window` in `lab/src/sim`.
3. Arresto visibile su NaN con dump dello stato; test che inietta un NaN (la prova `nan-probe.mjs` mostra che oggi il NaN è silenzioso, non propagante).
4. Accumulator con tetto + contatore del tempo perso; test che simula un salto di 60 s di tempo reale.
5. Frame sink: stessa origine, controllo Host, token in header, pipe a ffmpeg o tetti totali, timeout dichiarato, test 413 e rebinding.
6. AC-645 (avviso di versione/hash config) e metadati con hash dei frame.
**Remaining risk (accettato):** divergenza numerica fra engine (documentata); un utente fidato che
sceglie parametri estremi vede un comportamento "limitato" ma **con indicatore rosso**; la fiducia
nello strumento di sola lettura locale (nessun dato personale, nessun server pubblico).

## Controllo diversità cognitiva (richiesto dal protocollo, Step 1)
Verifica dopo gli Step 3–6: **nessuno step si limita a riformulare il precedente.**
- Step 4 ha rimosso due ipotesi dell'Architetto e prodotto 1 alternativa strutturalmente diversa
  (termostato unico) e 1 con un meccanismo di energia diverso (attuatore).
- Step 5 ha cambiato direzione su tre punti: D-603 *senza ablazioni* non è accettabile; il tetto di
  coordinazione "satura" e fa apparire emergente ciò che è imposto; l'allineamento dell'Aria misura il
  campo imposto.
- Step 6 ha aggiunto vettori nuovi (4,4 GB di export, `Math.floor(NaN)` nella griglia, rebinding).
- **Limite:** i ruoli 3–6 sono lo stesso modello (`agw/claude-sonnet-5-5`, vedi `instance.yaml`): la
  diversità è di prospettiva, non di modello. Un controllo a modello diverso è **raccomandato** sulla
  scelta del modello (Step 9/12), cfr. Art. 3.

## Stato del ciclo e prossimi passi
**Eseguiti:** Step 1–6 (framing, valore, struttura, alternative, critica, avversario).
**Da eseguire:** Step 7 (Builder, per pacchetti WP0–WP6 con Self-Test Log), 8 (Optimizer), 9
(Scientist: osservazione di browser obbligatoria, Art. 16; NRC Type-A; verifica P1–P8), 10 (Librarian:
ADR D-601…D-613, aggiornamento NRC/matrice/MAP, registro errori), 11 (Evolution Master), 12 (Arbiter).

**Aggiornamenti richiesti dal Critic/Destroyer già assorbiti nei criteri:** AC-645 (avviso di
versione) è **aggiunto qui** (Must) perché Step 5 lo ha individuato dopo la chiusura dello Step 2:
> **AC-645 (Must)** — Un preset con `engineVersion` diversa o assente si carica solo con avviso
> visibile "non riproducibile" e mostra l'hash della configurazione; l'export include sempre versione
> del motore e dell'engine JS.

### Roadmap dei cicli (spec §15)
| Ciclo | Contenuto | Uscita | Gate |
|---|---|---|---|
| **006** (questo) | Fasi 1–3: confronto modelli + motore + laboratorio + prove di export | rapporto A/B/C, `particle-elements.html`, preset, documento §17 (bozza) | **Step 12 = DEFERRED** fino alla revisione del committente |
| 007 | Fase 4: calibrazione creativa, validazione estesa, Adaptive/Alt.1, A/B tra configurazioni, documento §17 completo e verificato da un lettore terzo | preset approvati, tabella 1–5 per fase e transizioni (§16.1) | feedback del committente |
| 008 | Fase 5: timeline finale, export di produzione (frame sink→ffmpeg), procedura di rendering, limiti noti | video-sequenza riproducibile | approvazione finale |

### Domande aperte per l'Owner (nessuna blocca gli Step 7–12, ma 1 condiziona l'ACCEPTED)
1. **Trigger età-5 degli H-item H-001…H-005.** Aprire prima una **sessione Sprint di validazione
   umana** (come da `nrc-h-validation.md`), oppure autorizzare il rinvio con riga esplicita nel
   record (il ciclo 006 sarà comunque DEFERRED per il gate §18)? *Default se non risposto: rinvio
   registrato, nessuna sessione.*
2. **Stato del repository**: ~45 voci non committate (cicli 002–005). Autorizzi un commit di
   salvataggio prima del WP0? *Non l'ho fatto: non è nello scopo di questa sessione.*
3. **Macchina di visione/benchmark**: il benchmark GPU qui non è utilizzabile; chi esegue P5 (browser
   reale, con GPU) e su quale macchina/browser? *Default: operatore su questa macchina, finestra
   non headless.*
4. **Palette**: la specifica propone colori per elemento (§11.2); il progetto ha già `ELEMENTS` in
   `src/data.js` (fuoco rgb 255,75,30…). Allinearsi alla palette del progetto o seguire §11.2 e
   confrontarle nel laboratorio? *Default: seguire §11.2 come "proposta da valutare", con la palette
   del progetto come variante selezionabile.*
5. **Lingua della UI**: italiano. *Default confermato salvo diversa indicazione (serie
   "internazionale" ⇒ eventuale EN in un ciclo successivo).*

**Next step:** Step 7 — Builder (WP0–WP3 prima; **gate di decisione dopo WP3**).

## Step 7 — Builder

[BUILDER]: Costruito il laboratorio. File principale `lab/particle-elements.html` (78.895 B,
SHA-256 `CC6C6C5F476B62FCF2BAC7CE2E25E018B3AB51B00EE3E2613BC9E0B0962E0A4B`), assemblato da
`lab/tools/build.mjs` a partire da 14 sorgenti, **senza dipendenze** e con **zero rete**.

**Agent:** agw/claude-sonnet-5-5 · **Confidence:** Medium-High (il motore, i test e le viste sono
verificati; l'estetica e la scelta del modello restano al committente).

**Assumptions:** parametri di default scelti a mano; seed 1–5 = taratura, 101–110 = validazione.

### Unresolved issues (dichiarate prima di procedere)
- **L1 — R4 non soddisfatta**: con l'attrazione a coppie la rete d'Acqua è **connessa e stabile** ma
  **non più ordinata** di quella d'Aria (CV lunghezze 0,52 vs 0,50; 41 % dei legami entro ±10 % del
  riposo, contro il 60 % richiesto). Ipotesi/mitigazione: termine **angolare** o potenziale periodico
  debole (D-609), da provare nel ciclo 007. **Conseguenza: AC-602 non è pienamente soddisfatta.**
- **L2 — Fire e sovrapposizione**: ~19 % delle particelle ha un vicino a <0,3·r0 nella fase Fuoco
  (indicatore cosmetico; **nessun collasso globale**: rgRatio 0,91). Mitigazione in ciclo 007:
  sub-stepping o nucleo limitato in velocità. AC-603 (10 %) non raggiunta **nel Fuoco**.
- **L3 — Integratore**: alzare `kRep` oltre ~40 con Euler a dt=1/120 **instabilizza** (misurato:
  contatori di sicurezza a 2·10⁵). Occorre un integratore semi-implicito per coppia o dt adattivo.
- **L4 — Rottura simultanea**: la S1 come implementata produce una rottura **quasi simultanea**
  quando l'attivazione supera la soglia (R5 propagazione **non** misurata in modo conclusivo).
- **L5 — S3/S4 non esercitate**: `actuator`/`fatigue` sono 0 nei default → quei regimi di rottura
  esistono nel codice ma non sono validati. Da fare nel ciclo 007.
- **L6 — Benchmark GPU e export sink**: P5 (browser reale) `PENDING_HUMAN`; l'invio dei frame al
  sink è **bloccato dal CSP** della pagina (giusto: zero rete) → l'export di produzione richiede una
  modalità separata (ciclo 008).

### Responses to Critic findings (Step 5)
| Finding (Critic) | Resolution |
|---|---|
| D-603: A/B/C sarebbero tre set di numeri | **Mitigato**: B **non** pianifica la famiglia delle forze (media fissa) e usa i canali locali; A/B/C danno esiti diversi (report `models-ABC-S1.txt`). Ablazione flusso=0 inclusa in R3 |
| Tetto di coordinazione che "satura" | **Mitigato**: distribuzione dei gradi riportata; il grado d'Acqua (4,8) < tetto (6) → non è saturo |
| R3 misura il campo imposto | **Risolto**: R3 usa l'allineamento **tra particelle legate** + ablazione `flow=0` (0,44→0,07) |
| Goodhart sulle metriche | **Mitigato**: montaggio di 5 fotogrammi reali letti da un secondo agente + giudizio del committente (P8) |
| S1 con retroazione → burst prematuro (dallo spike) | **Risolto**: rimosso il fattore `(1+heat·s)`; carica lineare con saturazione; onset a fine Acqua |
| `0` come flag di presenza (E1, ciclo 004) | **Risolto**: `0` è un valore valido; l'assenza è `undefined` |
| Alt.4 meccanismo primario | **Respinto** (fuori scope); resta come controllo futuro |
| Ordine d'Acqua non emergente | **Confermato e misurato** (L1): dichiarato, non nascosto |

### Responses to Destroyer findings (Step 6)
| Finding (Destroyer) | Resolution |
|---|---|
| Preset con N/campo enormi, chiavi `__proto__`, NaN, stringhe | **Risolto**: `Params.validate` a whitelist, tetti in schema, rifiuto **visibile** senza alterare lo stato (test `params.test.mjs`) |
| XSS via preset | **Risolto**: nessun sink HTML; test statico su tutti i sorgenti + build |
| NaN silenzioso | **Risolto**: il NaN è rilevato per step; il rendering usa `engine.nan` (arresto visibile). La particella NaN **non** propaga (prova `nan-probe.mjs`) |
| Accumulator / scheda nascosta | **Risolto**: tetto 4 sotto-passi + `safety.lostTime` visibile |
| Limitatori che mascherano | **Risolto**: contatori v/a/bordo visibili e colorati (Art. 17) |
| Export: riempimento disco / CORS aperto | **Mitigato**: la pagina è a **zero rete** (CSP `connect-src 'none'`) → nessun sink dal prodotto; il sink resta strumento offline (ciclo 008) |
| Avviso di versione | **Risolto**: AC-645 implementato (avviso su `engineVersion` diversa) |

### Implementation plan (WP0–WP6 realizzati)
WP0 `rng.js` (hash a contatore), `params.js` (schema unico); WP1 `grid.js`/`bonds.js`/`forces.js`/
`engine.js`/`metrics.js` con fixed timestep e tetto sotto-passi; WP2 forma della forza (soft-core +
coesione con equilibrio r0) — **gate superato** (nessun collasso globale); WP3 modelli A/B/C + S1–S4
+ `phase.js` (Timeline + Adaptive) + `tools/experiment.mjs` + `tools/relations.mjs`; WP4
`render/canvas.js`/`palette.js` + `ui/panels.js` + `app.js` (7 viste, diagnostica, preset, ciclo/loop);
WP5 `render/export.js` (seam headless) + self-test browser; WP6 questo record. Tutti i sorgenti sotto
`lab/`; **nessun file dei moduli NRC modificato**.

### Self-Test Log (mandatorio)
| Componente | Metodo | Output reale | Esito |
|---|---|---|---|
| Nucleo puro (`sim/`) | `node lab/tests/sim.test.mjs` | `26 PASS / 0 FAIL` (NaN assente; rgRatio 0,93; grado ≤ 6; determinismo identico; 60 Hz×2 == 30 Hz×1; rottura con causa; **ablazione AC-605 verde**) | PASS |
| Schema parametri | `node lab/tests/params.test.mjs` | `13 PASS / 0 FAIL` | PASS |
| Purezza/anti-iniezione | `node lab/tests/static.test.mjs` | `4 PASS / 0 FAIL`; build `seam OK` | PASS |
| Pagina costruita | `node lab/tools/build.mjs` | 78.895 B; nessuno `<script src>`; CSP `default-src 'none'` | PASS |
| Renderer in browser | Edge 158 headless, `#selftest&t=42` → `--dump-dom` | `litPixels 440736`, `meanBrightness 67`, `nan=false`, `canvas 1254×707`, **0 errori console** | PASS |
| Fasi (evidenza visiva) | 5 screenshot reali (`.swhouse/cycles/evidence-006/lab-*.png`) | Fuoco disperso arancione; Terra/Aria/Acqua rete blu; Acqua esagonale; Fuoco scuro/espanso | PASS |
| Relazioni R1–R7 | `node lab/tools/relations.mjs --seeds 1..5` e `101..110` | 14/16 PASS; **R4 FAIL** su entrambi i set (stabile) | PASS (con L1) |
| Confronto modelli | `node lab/tools/experiment.mjs --rupture S1 --seeds 1..5` | C migliore: KE ordinata, Acqua stress 0,71 con rottura 53/s; A congelata; B senza vera Fuoco | PASS |
| Benchmark GPU | — | **SKIPPED**: l'ambiente headless con adattatore virtuale non è rappresentativo | → P5 PENDING_HUMAN |
| Export end-to-end | `export.js` in Node | 40 frame, hash riproducibile; la pipe PNG→ffmpeg è verificata **negli spike**, non cablata nella pagina (CSP) | PASS (seam) |

### Open questions for Owner
Vedi le 5 domande dello Step 1 (invariate). La n.3 (macchina del benchmark reale) è ora la più urgente.

## Step 8 — Optimizer

[OPTIMIZER]: Il lavoro del Builder sostituisce la proposta. Riduzioni applicate e osservate.

- **Un solo archivio di parametri**: eliminata la duplicazione "intensità per fase" vs "slider forze"
  → un controllo per parametro, generato dallo schema (AC-640).
- **Glow**: due implementazioni (sprite + `shadowBlur`) previste da D-610; nella pagina è attivo lo
  **sprite** (una `drawImage` per particella, niente gradiente/ombra per particella). Il `shadowBlur`
  resta nell'interfaccia del renderer ma **non cablato**: misurabile nel ciclo 007 se P5 lo richiede.
- **Snapshot immutabile** invece di passare lo stato vivo al renderer: una copia per frame (≤500
  particelle) evita che il rendering legga stato in mutazione.
- **Semplicità confermata**: nessuna dipendenza, nessuna build a runtime, un file. L'`img` data-URL
  del self-test è **solo per l'evidenza headless** e non è un percorso di prodotto.
- **Niente da rimuovere**: non sono emersi strati morti. `energy[]` è allocato ma usato solo come
  riserva per il modulo S3/S4 → **segnalato** (L5) e tenuto.
- **Prestazioni**: il costo per step resta dominato dalla fisica (griglia); il disegno a sprite è
  una `drawImage` per particella. Nessuna ottimizzazione prematura applicata (coerente con §19).

## Step 9 — Scientist

[SCIENTIST]: Verifica indipendente (Art. 20). **Metodo:** esecuzione dei tre suite Node + **osservazione
reale in browser** (Art. 16 / frontend-checklist: la sola ispezione logica non basta) + report delle
relazioni R1–R7 su seed di taratura e **riservati**.

**Risultati**
- Node: `sim 26/0`, `params 13/0`, `static 4/0`.
- Browser (Edge 158 headless): pagina caricata con **0 errori console**; il canvas dipinge
  (440.736 pixel accesi). **Cinque fotogrammi** delle quattro fasi + rottura prodotti e **letti da me**
  (agente diverso dal Builder): le fasi sono **distinguibili senza leggere il nome**; Fuoco disperso,
  Acqua rete esagonale, Aria rete in flusso.
- Relazioni: **14/16** su seed 1–5 **e** 14/16 sugli stessi criteri con seed riservati 101–110 →
  nessun segno di overfitting nelle relazioni che passano; **R4 fallisce in modo riproducibile** (L1).
- Confronto A/B/C: **C** supera A (che congela la rete e non ha rottura) e B (la cui Fuoco non
  disperde, con la famiglia di forze fissata). Raccomandazione: **modello C + rupture S1**, con S3/S4
  da validare (L5).

**NRC Type-A** — *giustificazione esplicita*: questo ciclo ha creato **solo** `lab/**` e voci in
`.swhouse/**` e `docs/MAP.md`; **nessuno** dei moduli elencati nell'NRC (`transiti.html`, `src/`,
`vendor/`, `tests/`, `tools/`, `site/`) è stato toccato in questo ciclo (le modifiche non committate
di `src/`/`site/` **precedono** il ciclo 006). → Nessun Type-A dei deliverable precedenti eseguito.
**NRC H-item:** il trigger età-5 (H-001…H-005) **resta aperto** (domanda 1 all'Owner). Voci **nuove**
proposte al Librarian: A-016…A-018, H-009.

**Target verification (matrice P1–P8)**
```
P1 Physics core (Node)          Reachable by automation: YES  Method: node lab/tests/sim.test.mjs   Status: VERIFIED (26/0)
P2 Determinism                  Reachable by automation: YES  Method: hash equality + static scan  Status: VERIFIED
P3 Model comparison runner      Reachable by automation: YES  Method: tools/experiment + relations  Status: VERIFIED (14/16; R4 FAIL documented)
P4 Headless render + export     Reachable by automation: YES  Method: Edge --dump-dom + export.js   Status: VERIFIED (selftest; PNG pipe verified in spikes only)
P5 Real-browser performance     Reachable by automation: NO   Method: human opens page (GPU)        Status: PENDING_HUMAN (owner: operator)
P6 file:// + console + zero net Reachable by automation: YES  Method: double-click/headless + CSP    Status: VERIFIED (0 console errors; CSP connect-src none)
P7 Firefox/Chrome rendering     Reachable by automation: NO   Method: open in each browser         Status: PENDING_HUMAN (Firefox absent)
P8 Human approval of aesthetics Reachable by automation: NO   Method: committente reviews frames   Status: PENDING_HUMAN (spec §18)
```

**Confidence:** Media-Alta sul contenuto (invarianti e relazioni misurate, stabili su seed riservati);
**Bassa** sull'esito finale, perché **P5/P7/P8 sono PENDING_HUMAN** → per Art. 16 il deliverable è
**provvisorio**. Ipotesi aperte: R4 (L1), propagazione di R5 (L4), regimi S3/S4 (L5).

## Step 10 — Librarian

[LIBRARIAN]: Aggiornata la memoria e i documenti. (Dettaglio dei file nella sezione "Chiusura".)

- **Nuove voci `memory/`:** decisione `2026-11-29-cycle-006-particle-elements-model-comparison.md`
  (ADR: motore unico, A/B/C, S1, Canvas 2D, file singolo); pattern
  `particle-force-model-and-regimes.md`; errore `2026-11-29-cycle-006-spike-environment-notes.md`
  (già creato) e `2026-11-29-cycle-006-missing-state-fields.md` (il difetto `w/h/r0` che rendeva
  `NaN` la metrica di collasso); conoscenza `particle-elements-forces.md`.
- **NRC:** aggiunti **A-016** (suite `lab/tests/*.test.mjs`), **A-017** (self-test browser headless),
  **A-018** (report R1–R7, atteso 14/16 con R4 nota), **H-009** (prestazioni ed estetica su browser
  reale). Modulo nuovo: `lab/`. Le Type-H restano PENDING.
- **Validation matrix:** target **P1–P8** aggiunti con stato (P1–P4/P6 VERIFIED; P5/P7/P8
  PENDING_HUMAN). Versione browser aggiornata a Edge 158.
- **`docs/MAP.md`:** nuova riga per `lab/` e per `docs/particle-elements/`.
- **Close checklist** (presente e completa):
  - [x] `metrics/summary.yaml`: `total_cycles` 5→**6**, conteggio voci memoria aggiornato, data odierna
  - [x] almeno una voce di memoria scritta (ne sono scritte quattro)
  - [x] i fallimenti del ciclo sono in `memory/errors/` (spike-env, missing-state-fields)
  - [x] nuove voci NRC + matrice aggiornate (deliverable nuovo, target nuovi)
  - [x] documentazione: `docs/MAP.md` aggiornato; ADR scritto; `docs/particle-elements/` creato
- **Riutilizzabile da questo ciclo:** il pattern "forza a coppia con distanza d'equilibrio + legami
  a capacità fissa + snapshot immutabile"; la tecnica "self-test deterministico via `#hash` letto in
  headless"; la lezione "una metrica che dipende da un campo mancante diventa `NaN` e passa
  silenziosamente".

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Punteggio di qualità del ciclo: 4/5.** Razionale: il protocollo ha cambiato
direzione in modo sostanziale — gli **spike dello Step 1** e le **ablazioni richieste dal Critic**
(Aria con `flow=0`, rottura a parametri congelati) hanno prodotto vincoli che sarebbero sfuggiti a
una lettura della specifica. Un ciclo "di sola pianificazione" non lo avrebbe fatto.

**Osservazioni di processo:**
- Il tracker **age-5 degli H-item** risulta scattato all'apertura: i cicli 002/003 sono stati
  **ACCEPTED senza gestirlo**. Raccomando di verificare in un ciclo dedicato se gli H-item vanno
  **convertiti H→A** (la maggior parte è ora automatizzabile con gli harness esistenti) — l'NRC
  guadagnerebbe e l'età smetterebbe di crescere.
- **Un solo modello per tutti i ruoli**: la diversità degli Step 3–6 è di prospettiva, non di modello.
  Per una decisione aperta come la scelta del modello, raccomando un **secondo modello** in revisione.
- Il pattern "self-test via `#hash` + `--dump-dom`" è risultato il modo più economico per verificare
  un frontend; propongo di generalizzarlo (candidato a `protocols/frontend-checklist.md`).
- Nessuna proposta di modifica alla Costituzione (nessun Article 11).

## Step 12 — Arbiter

[ARBITER]: **Decisione: DEFERRED.**

**Rationale (≥3 frasi).** Il ciclo ha prodotto un deliverable reale e verificabile — un laboratorio a
file singolo, senza dipendenze, con nucleo puro deterministico, 43 test verdi, osservazione reale in
browser senza errori e cinque fotogrammi che mostrano le quattro fasi distinguibili — e ha preso le
decisioni richieste (tecnologia, consegna, modello, energia, legami), con scarti motivati e ablazioni
che ne provano le affermazioni (in particolare che la rottura d'Acqua non dipende da una soglia
abbassata dalla regia). Tuttavia **non può essere ACCEPTED**: la specifica pone un **gate umano**
(§18: la scelta del modello e la resa appartengono al committente) e la matrice P1–P8 contiene tre
target `PENDING_HUMAN` (P5 prestazioni su browser reale, P7 Firefox/Chrome, P8 approvazione estetica);
per Art. 16 un deliverable con un `PENDING_HUMAN` è **provvisorio**. Inoltre **AC-602 non è
pienamente soddisfatta** (R4, l'ordine d'Acqua, fallisce in modo riproducibile: CV 0,52 vs 0,50 e
41 % contro il 60 % richiesto) e AC-603 non regge nel Fuoco (19 % di coppie sovrapposte): sono
**risultati**, non difetti nascosti, ma vanno risolti o accettati dal committente prima della
chiusura definitiva.

**Condizione per il riesame (con meccanismo di riapertura).**
1. L'operatore esegue **P5** (apre `lab/particle-elements.html` con doppio click in Edge/Chrome con
   GPU e riporta FPS/ms a N=500 e 1000), **P7** (Firefox) e **P8** (valuta i 5 fotogrammi di
   `evidence-006/` e le sei domande di §19). Registrazione: appendere un blocco
   `## Human Verification — [data]` a `cycles/archive/cycle-006.md` con esito VERIFIED/FAILED.
2. Il **ciclo 007** affronta L1 (R4, ordine emergente o potenziale periodico dichiarato), L2
   (sovrapposizione in Fuoco), L4 (propagazione) e L5 (S3/S4), con la validazione umana di P8 come input.
3. Se **tutti** i `PENDING_HUMAN` diventano VERIFIED e L1/L2 sono risolte o accettate, il ciclo si
   chiude ACCEPTED; se FAILED, i fallimenti diventano il problema di un nuovo ciclo Sprint.

**Deferral obbligatorio anche per il trigger età-5** degli H-item (H-001…H-005), non gestito:
l'Arbiter registra che esso è **sospeso condizionatamente alla sessione di validazione** (domanda 1
all'Owner) e che il prossimo ciclo deve risolverlo (conversione H→A raccomandata).

---

## Chiusura — artefatti prodotti in questo ciclo
- `lab/` (14 sorgenti + `particle-elements.html` 78.895 B), `lab/tests/*.test.mjs`,
  `lab/tools/{build,experiment,relations,tune,trace}.mjs`
- `.swhouse/cycles/evidence-006/` (spike, README, report `relations-tuning.txt`,
  `relations-validation.txt`, `models-ABC-S1.txt`, 5 PNG delle fasi)
- `docs/particle-elements/` (README operativo del laboratorio)
- voci `memory/`, NRC (A-016…A-018, H-009), `validation_matrix.md` (P1–P8), `docs/MAP.md`,
  `metrics/summary.yaml`, `reputation/history/cycle-006.yaml`

## Human Verification — 2026-11-29 (feedback successivo alla chiusura)

[COORDINATOR]: Il committente ha esaminato il risultato grafico e ha riferito: «non mi piace il
risultato grafico. La fase Terra è piena di collegamenti (precoci) che dovrebbero apparire solo in
fase Aria per la maggior parte, e comunque Aria dovrebbe essere un qualcosa di molto più dinamico
(le particelle cominciano a muoversi velocemente grazie alla capacità di creare legami con i
vicini)».

- **P8, progressione visiva Terra→Aria: FAILED (feedback umano diretto).** I test quantitativi e le
  schermate del ciclo 006 non sostituiscono l'approvazione del committente. Non usare più la dicitura
  «C scelto» come approvazione estetica finale: era una raccomandazione sperimentale provvisoria.
- **P5** (prestazioni su browser reale) e **P7** (Firefox/Chrome) restano `PENDING_HUMAN`: questo
  feedback non fornisce dati su tali verifiche e non riguarda la scelta S1 della rottura.
- **Riesame:** il problema concreto alimenta il ciclo 007. Questo blocco non riscrive retroattivamente
  la decisione `DEFERRED` del ciclo 006 né cancella i risultati degli esperimenti.


---

## Owner Resolution — 2026-12-07 (Owner waiver)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*. Method:
`software-house-ai/protocols/operational-cycle.md` § *PENDING_HUMAN resolution*, adapted — the Owner
**accepts the declared risk** (precedent: cycle 024 `accepted-by-owner-waiver`).

**Result: ACCEPTED BY OWNER WAIVER.** Header set to `status: closed` /
`decision: accepted-by-owner-waiver`.

**Targets covered by the waiver (declared, not verified):**
- P5 real-GPU performance and P7 Firefox/Chrome (matrix P5/P7 / NRC-H-009).
- P8 aesthetic/model approval (matrix P8 / NRC-H-009). Note: the P8 Terra -> Aria visual criterion
  was already **FAILED** by the Owner on 2026-11-29 (recorded above in the *Human Verification*
  block); that failure fed cycle 007. The successor work is the `lab3d/` line (cycles 015-028), so
  the object of that criterion no longer exists as the active deliverable.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
