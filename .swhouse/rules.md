# Regole d'istanza — astr / software-house-ai

**create:** 2026-12-09 (ciclo 033, traccia SA, tipo rule-evolution)
**modifica:** SOLO tramite ciclo SA/rule-evolution. Nessun edit diretto fuori ciclo (stessa disciplina di `cycles/current.md`).
**lingua:** italiano, keyword inglesi per il recupero (R-009).

## Precedenza normativa (dichiarata, ciclo 033 — risposta ai finding F-02/F-03 del Critic)

```
ordine Owner registrato come deroga  >  AGENTS.md  >  .swhouse/rules.md  >  framework software-house-ai/
```

- Un ordine Owner prevale su qualunque regola di questo file e DEVE essere registrato come deroga (e quindi cade sotto R-004: scadenza, criterio, esito).
- Le regole NON abrogano articoli della Costituzione né sezioni dei protocolli framework: restringono o specificano a livello d'istanza, come fa D-012-EXEC.
- Se AGENTS.md e questo file divergono (edit fuori ciclo), prevale AGENTS.md e la divergenza è un finding da portare a ciclo SA.

## Index

Evidenza: R-001, R-002, R-003 — Governance: R-004, R-005, R-006, R-007 — Memoria: R-008, R-009, R-010 — Enforcement: R-011.

---

### R-001 — Nessun numero senza evidenza (no number without evidence)

**Enunciato:** ogni soglia, conteggio o criterio numerico enunciato in un ciclo (criteri di accettazione, costi, metriche, criteri di revoca) dichiara AL MOMENTO dell'enunciato il proprio puntatore di evidenza: `percorso(:riga)` di un file esistente, oppure un comando riproducibile. Uno step che enuncia un numero senza puntatore è incompleto in quello step — la violazione si segnala dove avviene (Step 1–3), non si "scopre" al Step 9.
**Applicazione:** Step 1–3 dichiarano il puntatore; Step 9 e Step 12 verificano presenza del puntatore ed esistenza del percorso. Formato: `percorso(:riga)` o comando.
**Origine:** E-1101.3, ciclo 011 — `memory/errors/2026-11-30-cycle-011-exclusion-core-rattle-and-unmeasured-claims.md` r.37–43 (stima "25–28%" senza prova; valore reale 35,8–40,4%). Proposta Article 11 mai ratificata: il file di memoria (r.41) dice "regola adottata" ma nessun ciclo l'aveva applicata — v. R-003.
**Revoca:** se per 2 cicli consecutivi i puntatori vengono dichiarati spontaneamente senza violazioni né casi-limite, la regola si può declassare a convenzione con ciclo SA.

### R-002 — Prova che il canale possa fallire (prove the channel can fail)

**Enunciato:** prima che i numeri prodotti da uno strumento/canale di misura vengano accettati in un ciclo, il canale deve avere un controllo positivo che si è DIMOSTRATO capace di fallire. "Nuovo" = primo uso dello strumento sull'istanza, oppure qualunque modifica dell'harness di misura. Il controllo non è un evento una tantum: entra nell'harness permanente (stile NRC: comando + esito atteso) e viene rieseguito quando l'harness cambia.
**Applicazione:** Step 7 (il Builder che introduce o modifica uno strumento esegue un controllo che fallisce), Step 9 (verifica che il controllo esista nell'harness), NRC (item permanente per canale).
**Origine:** nascita: E-2501, ciclo 025 (3 incidenti; ripetuta nel ciclo 027) ed E-2901, ciclo 029, dove nasce P-029 — `memory/patterns/2026-12-08-cycle-029-prove-the-channel-can-fail.md`. Classe confermata da E-3204, ciclo 032 — `memory/errors/2026-12-08-cycle-032-session-notes.md` (altro pattern, `declare-where-you-measure`, stessa classe strumento-che-misura-se-stesso).
**Revoca:** nessuna prevista finché la classe ricorre; revisione al primo canale nuovo che risulti provato per costruzione (harness di terzi con garanzia formale del venditore).

### R-003 — La memoria non è evidenza (memory is not evidence)

**Enunciato:** una voce di memoria orienta ma non prova. Nessun esito VERIFIED e nessuna decisione finale si basa su una citazione di memoria senza riesecuzione. Perimetro della riesecuzione: i numeri che determinano una decisione (criteri di accettazione, soglie, criteri di revoca), non ogni cifra.
**Applicazione:** Step 9 (verifica per riesecuzione sui numeri decisionali), Step 12 (non accetta VERIFIED su base memoria).
**Origine:** E-1003, ciclo 010 — numero storico aggregato non riproducibile. Conferma nel ciclo 033: la memoria diceva "regola adottata" (r.41 del file E-1101.3), i fatti dicevano "mai ratificata": lo Step 3 del ciclo 033 aveva ragione contro la memoria.
**Revoca:** quando l'istanza diventa multimodello con verifica automatica delle citazioni (linkcheck + re-run), la regola si riduce a "verifica automatica obbligatoria".

### R-004 — Le deroghe hanno scadenza (derogations expire)

**Enunciato:** ogni deroga attiva deve avere: (a) criterio di revoca misurabile; (b) ciclo target di verifica = i primi cicli che eseguono concretamente gli step richiesti dal criterio (se il criterio osserva ruoli specifici, servono cicli della traccia che li esegue — v. caso D-032-MODEL qui sotto; se i cicli previsti non arrivano, la valutazione parziale si dichiara comunque entro 3 cicli); (c) esito registrato alla verifica nel file di decisione (status + sezione Verifica) e in `metrics/summary.yaml`. Se alla chiusura di un ciclo una deroga attiva non ha verifica programmata, il Step 12 la registra come condizione vincolante; per deroghe ordinate dall'Owner il Step 12 scala all'Owner e propone, non respinge (l'Arbiter non respinge ordini Owner).
**Applicazione:** Step 1 (context check: elencare deroghe attive + scadenze), Step 12 (registrazione/escalation).
**Effetto immediato:** la programmazione delle deroghe attive (D-012-EXEC, D-032-MODEL) e' nella sezione **"Deroghe attive e scadenze"** in fondo a questo file: quello e' lo STATO (si aggiorna alle verifiche), la regola e' la NORMA (non si tocca quando cambia lo stato).
**Origine:** D-012-EXEC — `memory/decisions/2026-11-30-single-session-cycle-derogation.md` r.49–59 (approvazione Arbiter mai data, 20 cicli fa: 013–032); D-032-MODEL — `memory/decisions/2026-12-08-modelli-unici-per-ruolo.md` r.57–59 (criterio di revoca proposto, mai ratificato né misurato).
**Revoca:** la regola si abolla se nessuna deroga resta attiva per 10 cicli consecutivi (il problema che la genera è scomparso).

### R-005 — Segnale di processo, non voti (process signal, no self-votes)

**Enunciato:** (a) lo Step 11 emette SEMPRE una dichiarazione esplicita: nomination (quale ruolo ha trovato quale difetto reale, quale decisione è stata contestata) OPPURE la formula "nessuna decisione contestata, nessun difetto attribuibile a un ruolo" — mai un muto `votes: none`; (b) le nomination si registrano nel file `reputation/history/cycle-NNN.yaml` del ciclo; (c) il record history porta il campo `cycle_quality_score: <1-5>`; (d) `reputation/scores.yaml` resta a operatori nulli finché il deployment è monomodello: il protocollo reputazione v0.1 (multi-votante) è sospeso e l'auto-voto è escluso.
**Applicazione:** Step 11 (dichiarazione + score), Step 10 (record history con i nuovi campi), chiusura ciclo.
**Origine:** 32 history con `votes: []` — conformi al protocollo sospeso (`software-house-ai/protocols/reputation.md` r.5) — mentre le note contenevano i dati non strutturati ("il Destroyer ha trovato E-1601", ciclo 016). Il Cycle Quality Score v0.2 richiesto dallo Step 11 (`protocols/operational-cycle.md` r.287–299) non era mai stato persistito in forma strutturata.
**Revoca:** se l'istanza torna multimodello, si revoca la parte (d) e si riattiva il sistema dei voti.

### R-006 — Metriche minime (minimal metrics)

**Enunciato:** ogni ciclo registra `opened`/`closed` nel frontmatter (già prassi); il Step 10 aggiorna `average_cycle_duration_days` ricalcolandola su TUTTI i cicli archiviati; lo Step 11 confronta almeno la durata (e il quality score, quando presente) con il ciclo precedente dichiarando il trend. **Limite dichiarato:** la durata è di calendario; sotto sessione unica (D-012-EXEC) è quasi sempre 0 — il numero si legge con questo limite, non come misura di sforzo.
**Applicazione:** Step 10 (calcolo su tutti i frontmatter), Step 11 (trend).
**Origine:** `null` per 32 cicli — `metrics/summary.yaml` r.23–30 — nonostante la richiesta del ciclo 001. Baseline retroattiva calcolata nel ciclo 033: 32/32 frontmatter completi, somma 7 giorni, media 0,22, mediana 0 (comando e conteggi nella knowledge entry della review, ciclo 033).
**Revoca:** se una metrica non viene letta dallo Step 11 per 5 cicli consecutivi, quella metrica si abbandona (si tiene solo ciò che viene usato).

### R-007 — Proprietà della matrice di validazione (matrix ownership, honest status)

**Enunciato:** `memory/validation/validation_matrix.md` ha owner dichiarati: **SCIENTIST** aggiorna le voci, **LIBRARIAN** ne verifica la coerenza a ogni chiusura. Lo status resta onesto: `provisional-owner-assigned` (provvisoria CON owner assegnati, riferimento R-007), NON "definitive": il protocollo la vuole provvisoria finché un VALIDATOR non gira e nessun VALIDATOR è istanziato su questa istanza. Il passaggio a `definitive` richiede deroga Owner esplicita oppure istanziazione del ruolo.
**Applicazione:** Step 10 (aggiornamento voci + coerenza), header della matrice (status + owner + riferimento).
**Origine:** `provisional` da 32 cicli per un ruolo mai esistito — `memory/validation/validation_matrix.md` r.8; `protocols/operational-cycle.md` r.389 (tabella Missing Roles).
**Revoca:** deroga Owner o istanziazione VALIDATOR — che rende la regola obsoleta nel modo da essa previsto.

### R-008 — Supersessione esplicita (explicit supersession)

**Enunciato:** nessuna riscrittura retroattiva. Ogni aggiornamento che invalida un contenuto precedente usa: banner **STALE con perimetro** (cosa ESATTAMENTE è stantio e perché), oppure campi `supersedes:` / `amends:` nel frontmatter. Il contenuto superato resta leggibile.
**Applicazione:** Step 10 (memoria: decisioni/pattern/knowledge), cicli (frontmatter `superseded_by`).
**Origine:** prassi consolidata e verificata del ciclo 033 (Step 5, spot-check): cicli 002/004/026/029 con supersedes/amends; knowledge con banner STALE perimetrato (`memory/knowledge/particle-elements-forces.md`).
**Revoca:** nessuna ipotesi: è la traduzione operativa degli Art. 5–6 (evidenza, trasparenza).

### R-009 — Lingua della memoria (memory language)

**Enunciato:** le NUOVE voci di memoria (decisions/patterns/errors/knowledge) sono in italiano, con `keywords:` inglesi nel frontmatter per il recupero. Le esistenti non si traducono retroattivamente (R-008): il corpus resterà misto e questa regola lo dichiara. Claim ridimensionato: orienta la scrittura al lettore principale (l'Owner, che legge l'italiano) e aiuta il recupero con le keyword — NON "ripara" il corpus misto.
**Applicazione:** Step 10 (nuove voci: corpo italiano + `keywords:` nel frontmatter).
**Origine:** drift IT→EN (cicli 001–026 vs 028–032) con degrado della recuperabilità; finding F-06 del ciclo 033 (regole in italiano vs sessioni in inglese → mitigazione keyword bilingue).
**Revoca:** se l'Owner ordina il passaggio all'inglese (ordine registrato come deroga, v. header Precedenza), la regola si revoca con ciclo SA.

### R-010 — Inventario (inventory / docs/MAP.md)

**Enunciato:** ogni nuovo file non effimero ottiene una riga in `docs/MAP.md` entro la chiusura del ciclo che lo crea. **Perimetro:** documenti in `docs/`, artefatti di primo livello (root del repo e root di `.swhouse/`), voci `memory/decisions/`. La memoria operativa (patterns/errors/knowledge) si punta per directory con conteggio, non per singolo file. **Esclusi (effimeri):** `cycles/evidence-*`, temp, log, output di build.
**Applicazione:** Step 10 (close checklist: riga verificata con grep su `docs/MAP.md`).
**Origine:** buco inventario cicli 031–032 (`cycles/archive/cycle-032.md` condizione vincolante 5, r.1089 e r.1223) reso permanente; base costituzionale: Art. 10 — `software-house-ai/CONSTITUTION.md` r.154 ("Documentation that exists but is not listed in MAP.md is not reachable and is equivalent to knowledge not conserved").
**Revoca:** se MAP.md viene sostituito da un indice generato automaticamente, la regola si riscrive su quel meccanismo con ciclo SA.

### R-011 — Enforcement delle regole (rule enforcement, rules_touched)

**Enunciato:** il Step 1 di ogni ciclo dichiara nel frontmatter `rules_touched: [R-NNN, ...]` (regole toccate o applicate dal ciclo); il Step 12 tratta l'assenza del campo o la discordanza come finding. Le regole di questo file si modificano SOLO con ciclo SA/rule-evolution. L'enforcement è meccanico: il campo è greppabile e la close checklist lo verifica.
**Applicazione:** Step 1 (dichiarazione `rules_touched`), Step 10 (verifica greppabile alla chiusura), Step 12 (finding su assenza/discordanza).
**Origine:** finding F-04 del ciclo 033 (critica Step 5): un enforcement lasciato in prosa non sopravvive all'implementazione; la tecnica (dichiarazione esplicita per step) è la stessa di D-012-EXEC, portata al frontmatter dove è ispezionabile.
**Revoca:** se il framework upstream introduce un meccanismo equivalente (campo strutturato nel formato dei cicli), la regola converge in esso con ciclo SA.

---

## Deroghe attive e scadenze (STATO — si aggiorna alle verifiche, non è norma)

| Deroga | Cosa sospende | Verifica programmata | Criterio keep (misurabile) | Esito |
|---|---|---|---|---|
| **D-012-EXEC** (`memory/decisions/2026-11-30-single-session-cycle-derogation.md`) | modello time-sliced del protocollo sessioni (sessione unica per ciclo) | **ciclo 034** (traccia qualsiasi: la nota di diversità cognitiva si applica in tutte le tracce) | due cicli consecutivi con nota di diversità risposta CON EVIDENZA e almeno un difetto trovato da Step 5/9 assente dai rischi dello Step 3. Supporto meccanico: finding Critic severity ≥ Medium sopravvissuti alla decisione finale e assenti dalla sezione rischi dello Step 3 | __pendente__ |
| **D-032-MODEL** (`memory/decisions/2026-12-08-modelli-unici-per-ruolo.md`) | indipendenza di famiglia modello (tutti i ruoli su `agw/DeepSeek-V4.1-Flash`) | **primi due cicli traccia M/F successivi al 033 che eseguono Step 5 E Step 6**; se non arrivano entro il ciclo 036: valutazione parziale dichiarata e scalata all'Owner | due cicli consecutivi in cui Critic E Destroyer aggiungono SOLO conferme (nessun difetto reale) → ripristinare la diversità di modello; altrimenti keep | **SUPERSEDED (ciclo 034, 2026-12-11)** per ordine dell'Owner: D-034-MODEL (`memory/decisions/2026-12-11-mappatura-modelli-per-ruolo.md`). Verifica originale mai eseguita: né superata né fallita |
| **D-034-MODEL** (`memory/decisions/2026-12-11-mappatura-modelli-per-ruolo.md`) | non è una deroga alla norma: sostituisce D-032-MODEL con una mappatura per ruolo (costo ORDINALE, non misurato) | **primi due cicli M/F successivi al 034 che eseguono Step 5 E Step 6** (cap: ciclo 038, poi valutazione parziale all'Owner) | in ciascuno dei due cicli Critic E Destroyer producono ≥1 finding reale assente dallo Step 3 e nessun finding falso del Destroyer sopravvive alla verifica del Coordinator; altrimenti rimappare il ruolo che ha fallito | __pendente__ |

Aggiornamento di questa tabella: il ciclo che esegue (o slitta) la verifica registra l'esito qui E nel file di decisione (status + sezione Verifica) E in `metrics/summary.yaml` (R-004).
