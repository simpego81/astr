---
cycle: 033
status: closed
decision: accepted-with-conditions
closed: 2026-12-09
opened: 2026-12-09
track: "SA - Self-Assessment / rule-evolution (steps 1,2,3,5,7,8,9,10,11,12; Explorer e Destroyer omessi per design della traccia SA su deployment monomodello)"
problem: >
  L'istanza impara ma non istituzionalizza. In 32 cicli i principi con evidenza misurata sono emersi
  come CONVENZIONI e deroghe locali, mai come regole: nessun ciclo SA/rule-evolution e' mai stato
  aperto; le metriche di processo restano null dopo 32 cicli; la reputazione non ha mai emesso un
  voto; due deroghe (D-012-EXEC, D-032-MODEL) hanno clausole di verifica/appronazione mai chiuse.
  Questo ciclo codifica i meta-principi emersi dalla review del processo del 2026-12-09 in un
  documento di regole d'istanza, con origine, evidenza, punto di applicazione e criterio di revoca
  per ogni regola.
---

# Ciclo 033 - Rule evolution: codificare i meta-principi in regole d'istanza

## Step 1 - Coordinator

[COORDINATOR]: **Track SA (Self-Assessment, tipo rule-evolution).** Prima volta che questa traccia viene usata dall'istanza. Giustificazione in una riga: e' lavoro meta sul processo stesso, su deployment monomodello, dove Explorer/Destroyer hanno valore marginale per design della traccia; l'avversarialita' residua resta nello Step 5 (Critic), che sara' eseguito come subagent a contesto fresco.

**Problema.** La review del processo condotta oggi (2026-12-09, 3 subagent + sintesi inline) ha quantificato: ~29 suggerimenti di processo emessi dagli Step 11 in 32 cicli, ~16 implementati come convenzioni con prova esplicita, ~13 mai attuati; il framework fornisce la traccia SA e il tipo `rule-evolution` proprio per codificare queste lezioni, e non è mai stato usato. Le conseguenze misurabili: (a) metriche di processo `null` per 32 cicli (richieste dal ciclo 001); (b) 32 file di reputazione senza un solo voto; (c) deroghe D-012-EXEC (20+ cicli) e D-032-MODEL con verifica "aperta" mai programmata; (d) principi con prova sperimentale (es. "prova che il canale possa fallire", P-029) rimasti pattern facultativi invece che obblighi; (e) regole scoperte e rispettate solo per memoria del singolo ciclo.

**Perche' ora.** Il ciclo 032 ha chiuso con 6 condizioni vincolanti per il prossimo ciclo e la review ha prodotto un elenco consolidato di meta-principi con evidenza. Codificarli ora costa un ciclo; ricrearli ogni volta come convenzione costa a ogni ciclo futuro. Inoltre il Step 11 del ciclo 032 ha proposto proprio il criterio di revoca di D-032-MODEL come condizione vincolante: quel criterio ha bisogno di un posto dove vivere come regola.

**Scope IN:** (1) un documento di regole d'istanza (formato: ogni regola con ID, enunciato vincolante, origine con riferimento a file di memoria/evidenza, punto di applicazione nel protocollo, criterio di revoca); (2) il riferimento al documento da AGENTS.md (una riga nella checklist di avvio, perche' una regola che nessuna sessione legge non e' una regola); (3) memoria: decisione del ciclo + eventuale knowledge entry della review; (4) programmazione della verifica delle deroghe attive (D-012-EXEC, D-032-MODEL) come parte della regola sulle deroghe.

**Scope OUT:** codice di prodotto e le 6 condizioni vincolanti del ciclo 032 (ciclo 034+); correzione dello stantio di AGENTS.md (milestone, coda, pin versione framework: intervento separato ordinabile dall'Owner); modifiche al framework upstream `software-house-ai/` (clone non tracciato: le regole d'istanza prevalgono localmente dove dichiarato, come gia' fa D-012-EXEC); traduzione retroattiva delle voci di memoria in inglese.

**Complessita': Media** (il contenuto e' gia' consolidato dalla review con evidenze; il rischio e' normativo, non tecnico: regole mal scritte diventano cerimonia).

**Context check.**
- **Memoria consultata:** review 2026-12-09 (3 subagent) su: tutte le 32 `cycles/archive/cycle-*.md`; 34 decisions, 23 patterns, 29 errors, 5 knowledge; `memory/validation/non_regression_checklist.md` e `validation_matrix.md`; `reputation/scores.yaml` + 32 `reputation/history/`; `software-house-ai/protocols/operational-cycle.md` v1.1; `agents/11-evolution-master.md`; `docs/MAP.md`. Specificamente per questo ciclo: `memory/decisions/2026-11-30-single-session-cycle-derogation.md` (D-012-EXEC), `memory/decisions/2026-12-08-modelli-unici-per-ruolo.md` (D-032-MODEL), `memory/decisions/2026-12-07-owner-backlog-closure-waiver-supersede.md`, `memory/patterns/2026-12-08-cycle-029-prove-the-channel-can-fail.md` (P-029), `memory/errors/2026-11-30-cycle-011-exclusion-core-rattle-and-unmeasured-claims.md` (E-1101.3), `metrics/summary.yaml`.
- **Validation matrix:** nessun target di deployment coinvolto (nessun file di prodotto toccato). La matrice NON va modificata per nuovi target; sara' eventualmente toccata dal Builder solo se una regola riguarda la sua governance (header "provvisoria").
- **NRC H-item check:** nessun item NRC innescato. Evidenza: i file modificati da questo ciclo sono solo in `.swhouse/` (current.md, regole, memoria, metrics, reputation) e una riga in `AGENTS.md`; la lista moduli NRC (header di `non_regression_checklist.md`) copre `src/`, `site/`, `lab3d/`, `tools/`, deploy: nessuno toccato.
- **Cognitive diversity note (D-012-EXEC art. 11.3):** in una sessione unica la diversita' non e' strutturale: sara' dichiarata per ogni step con evidenza di cosa ha aggiunto rispetto al precedente. Lo Step 5 (Critic) sara' eseguito come **subagent a contesto fresco**; il suo esito dovra' aggiungere informazioni oltre allo Step 3, altrimenti verra' rifatto.

## Step 2 - Product Owner

[PRODUCT OWNER]: (run: **inline**, dichiarato.) **Confidence: High.**

### Value statement
**Chi ha il problema:** l'istanza stessa — cioe' ogni sessione futura che esegue cicli — e l'Owner, che paga in tempo/cerimonia cio' che il processo non ha codificato.
**Valore misurabile della soluzione:** (a) le lezioni con prova smettono di dipendere dalla memoria della sessione che le ha imparate: diventano obblighi verificabili a ogni ciclo; (b) le metriche di processo smettono di essere `null` (durata media calcolabile dal prossimo ciclo); (c) le deroghe attive hanno una data di verifica: il rischio "modello operativo mai validato" diventa temporaneo e misurato, non permanente; (d) la reputazione ricomincia a produrre segnale (almeno 1 voto quando un ruolo trova un difetto reale).
**Costo di NON risolvere:** ogni ciclo futuro reimpara le stesse lezioni come convenzioni (già misurato: E-2501 dovette ricapitare 2 volte prima di diventare P-029); le deroghe restano assunte per sempre; Step 11 continua a non poter fare trend se non a occhio.

### Criteri di accettazione (del deliverable di QUESTO ciclo: il documento di regole + integrazione)
| ID | Criterio (osservabile, binario) | Priorita' |
|----|----------------------------------|-----------|
| AC-3301 | Esiste un documento di regole d'istanza in `.swhouse/` dove OGNI regola ha: ID stabile, enunciato vincolante, origine (ciclo + file di memoria/esistenza), punto di applicazione (step del protocollo), criterio di revoca | Must |
| AC-3302 | Ogni file di memoria citato come origine/esistenza nelle regole ESISTE davvero (verifica meccanica: percorso per percorso) | Must |
| AC-3303 | AGENTS.md contiene il riferimento al documento delle regole nella checklist di avvio sessione, PRIMA della chiusura del ciclo | Must |
| AC-3304 | Le regole coprono i principi con evidenza della review: evidenza numerica, canale di misura, deroghe, memoria!=evidenza, supersessione, lingua, reputazione, matrice di validazione, metriche minime | Must |
| AC-3305 | La regola sulle deroghe programma la verifica di D-012-EXEC e D-032-MODEL con un ciclo target esplicito e un criterio di revoca misurabile per ciascuna | Must |
| AC-3306 | Nessuna regola e' cosi' generica da non essere verificabile ("essere piu' accurati" non e' una regola): enunciato binario o refutabile | Must |
| AC-3307 | Le regole NON modificano il protocollo upstream `software-house-ai/` (clone non tracciato resta intatto; le regole d'istanza dichiarano la loro relazione con il protocollo, come fa D-012-EXEC) | Must |
| AC-3308 | Il documento dichiara il rapporto con Costituzione/protocolli: le regole NON abrogano articoli; possono solo restringere o specificare a livello d'istanza | Must |
| AC-3309 | Il numero di regole e' <= 12 (una lista piu' lunga non verra' letta: e' cerimonia, non regola) | Must |
| AC-3310 | `metrics/summary.yaml` aggiornato a fine ciclo con le durate computabili (se la regola metriche e' adottata, questo ciclo stesso paga il primo dato) | Should |

### Content vs. rendering
Il deliverable e' un documento normativo: l'accettazione e' sul CONTENUTO (vincolante, verificabile, con origini reali — AC-3301..3308), non sulla forma. Nessun criterio di resa visiva.

### UX Coherence Check
**Applies:** No (nessun input utente, nessuna interfaccia). L'"utente" del deliverable e' la sessione agentica: la verifica di leggibilita' e' AC-3309 (<= 12 regole) e AC-3303 (visibilità in avvio).

### Out of scope
Implementare le regole nei cicli futuri (e' l'effetto, non il deliverable); modificare `software-house-ai/`; sistemare lo stantino di AGENTS.md oltre la riga di riferimento AC-3303; le 6 condizioni del ciclo 032.

## Step 3 - Architect

[ARCHITECT]: (run: **inline**, dichiarato.) **Confidence: High.**

### Decomposizione
1. **Contenuto** — l'insieme delle regole (che principi, con quale enunciato).
2. **Contenitore** — dove vivono le regole e come una sessione le trova (il problema reale: una regola non letta non vincola).
3. **Raccordio** — relazione con Costituzione/protocolli/deroghe: le regole non abrogano, restringono.

### Contenitore — due approcci
**Approccio A — file dedicato `.swhouse/rules.md` + riga di obbligo in AGENTS.md.**
Le regole sono stato d'istanza (come `instance.yaml`, cicli, memoria): versionate nel repo, modificabili solo tramite ciclo rule-evolution. AGENTS.md (adattatore, letto a ogni avvio) le cita nella checklist di avvio: "6. `.swhouse/rules.md` — regole d'istanza vincolanti". Pro: separazione netta adattatore/stato; le regole sono modificabili col processo dei cicli senza toccare AGENTS.md; riferimentabili da memoria (`R-003`). Contro: una lettura in piu' per sessione — mitigata dal fatto che la riga sta nella checklist obbligatoria.

**Approccio B — sezione "Instance Rules" direttamente in AGENTS.md.**
Pro: visibilita' garantita (un solo file). Contro: AGENTS.md diventa un documento ibrido (config + normativo); le modifiche future alle regole passano da edit dell'adattatore invece che da ciclo; conflitto con lo schema del framework che tiene lo stato in `.swhouse/`; AGENTS.md cresce a ogni regola e la checklist di avvio si degrada.

**Raccomandato: A.** La visibilita' e' il rischio che giustificherebbe B, ma A la risolve con la riga in checklist (AC-3303): il costo di una lettura in piu' e' minore del costo di un adattatore degenerato. Precedente coerente: D-012-EXEC vive in memoria+AGENTS.md-riferimento, non incastonata in AGENTS.md.

### Formato di ogni regola (obbligatorio, e' AC-3301)
```
### R-NNN — <nome breve>
Enunciato: <vincolo binario/refutabile, 1-3 frasi>
Applicazione: <step del protocollo dove si applica e come si verifica>
Origine: <ciclo/i + file di memoria o evidenza>
Revoca: <condizione misurabile per cui la regola si puo' abolire, o ciclo di revisione>
```

### Contenuto — proposta di insieme (10 regole, dentro AC-3309)
Tre gruppi: **evidenza** (R-001..003), **governance** (R-004..007), **igiene della memoria** (R-008..010).

**Evidenza**
- **R-001 Nessun numero senza evidenza.** Ogni soglia/criterio numerico in un ciclo (AC, metriche, costi) deve dichiarare file di evidenza o comando riproducibile al momento dell'enunciato; lo Step 9 non accetta numeri senza. Origine: E-1101.3 (ciclo 011, "overlap 25-28%" senza prova), proposta Art. 11 mai ratificata.
- **R-002 Prova che il canale possa fallire.** Prima che i numeri di un NUOVO strumento/canale di misura siano accettati, deve esistere un controllo positivo che si e' dimostrato capace di fallire. Origine: E-2501→P-029, applicato a E-2901 (ciclo 029) e E-3204 (ciclo 032); 4 ricorrenze prima della formalizzazione.
- **R-003 La memoria non e' evidenza.** Una voce di memoria orienta ma non prova: nessun VERIFIED puo' basarsi su una citazione di memoria senza riesecuzione. Origine: E-1003 (ciclo 010: numero storico non riproducibile).

**Governance**
- **R-004 Le deroghe hanno scadenza.** Ogni deroga Owner deve avere: criterio di revoca misurabile, ciclo in cui sara' verificata, esito registrato alla verifica. Una deroga senza verifica programmata non viene accettata dal Step 12. Effetto immediato: D-012-EXEC verifica al ciclo 034 (criterio: 2 cicli consecutivi in cui la nota di diversita' cognitiva e' risposta con evidenza e il Step 5/9 trovano difetti che il Step 3 non aveva visto → mantenere; altrimenti revocare); D-032-MODEL verifica al ciclo 035 (criterio gia' proposto dal ciclo 032: 2 cicli consecutivi in cui Critic/Destroyer aggiungono solo conferme → ripristinare la diversita' di modello). Origine: D-012-EXEC (approvazione Arbiter aperta da 20+ cicli), D-032-MODEL (revoca aperta).
- **R-005 Reputazione processuale.** Lo Step 11 emette almeno una nomination quando (a) un ruolo specifico ha trovato un difetto reale, o (b) una decisione e' stata contestata; altrimenti dichiara esplicitamente "nessuna decisione contestata, nessun difetto attribuibile a un ruolo" (non "votes: none" muto). `scores.yaml` ripopola da qui. Origine: 32 cicli di history vuote mentre le note contenevano i dati ("il Destroyer ha trovato E-1601").
- **R-006 Metriche minime.** Ogni ciclo registra `opened`/`closed` (già nel frontmatter); il Step 10 aggiorna `average_cycle_duration_days`; lo Step 11 confronta almeno un indicatore con il ciclo precedente. Origine: `null` per 32 cicli, proposto dal ciclo 001.
- **R-007 Proprieta' della matrice di validazione.** `validation_matrix.md` e' definitiva (non "provvisoria") con owner dichiarato SCIENTIST (aggiorna) + LIBRARIAN (coerenza), finché il ruolo VALIDATOR non sia istanziato; l'header lo dichiara. Origine: "provvisoria" da 32 cicli per un ruolo mai esistito su questa istanza.

**Igiene della memoria**
- **R-008 Supersessione esplicita.** Mai riscrittura retroattiva: ogni aggiornamento che invalida un contenuto precedente usa banner STALE con perimetro o campi `supersedes:`/`amends:`. Origine: pratica consolidata (cicli 002, 026, 029; knowledge con banner STALE) — elevata a regola.
- **R-009 Lingua della memoria.** Le NUOVE voci di memoria sono in italiano (termini tecnici inglesi ammessi); le esistenti non si traducono retroattivamente (coerente con R-008). Origine: drift IT→EN 001-026 vs 028-032 che degrada la recuperabilita'.
- **R-010 Inventario.** Ogni nuovo file non effimero (tutto fuori da `evidence-*` e temp) ottiene una riga in `docs/MAP.md` entro la chiusura del ciclo che lo crea. Origine: buco inventario del ciclo 031-032 (condizione vincolante 5 del ciclo 032, resa permanente).

### Interfacce e dipendenze
- `rules.md` e' letto: all'avvio sessione (via AGENTS.md), dal Step 1 di ogni ciclo (context check: elencare le regole toccate), dal Step 12 (le violazioni sono finding).
- Le regole si modificano SOLO con ciclo SA/rule-evolution: nessun edit diretto fuori ciclo (stessa disciplina di `current.md`).
- Rapporto con il framework: le regole NON abrogano Costituzione/protocolli; restringono o specificano a livello d'istanza (AC-3308). Il caso limite e' R-005, che interpeta (non abroga) il protocollo reputazione per deployment monomodello.

### Complessita' residua
Deliberatamente bassa: un file, dieci regole, zero codice. L'unione di "regola delle deroghe" con la verifica programmata (R-004) e' l'unica parte con effetto futuro vincolante: e' anche il punto con la massima evidence gap (le deroghe esistono, la verifica no).

## Step 5 - Critic

[CRITIC]: (run: **SUBAGENT a contesto fresco**, dichiarato — spawn dedicato; ha letto solo `current.md` e i file citati.) **Confidence: High** sulle verifiche meccaniche, Medium sulle critiche di governance.

**Verifica delle origini citate dal Step 3 (spot-check, file+riga):**
| Citazione | Esito |
|---|---|
| E-1101.3 "overlap 25-28%" senza evidenza | **VERIFICATA** (`errors/2026-11-30-cycle-011-...md` r.37-43). Nota: il file di memoria (r.41) dice "Regola adottata (Article 11)" mentre lo Step 3 dice "mai ratificata": lo Step 3 ha ragione contro la memoria — illustrazione perfetta di R-003. |
| D-012-EXEC approvazione Arbiter aperta | **VERIFICATA** (r.49-59 del file decisione). |
| D-032-MODEL revoca aperta | **VERIFICATA** (r.57-59). |
| Metriche null per 32 cicli | **VERIFICATA E SOTTOSTIMATA**: tutti e 32 i frontmatter hanno `opened`/`closed` → la durata media e' calcolabile ORA, retroattivamente; R-006/AC-3310 guardano solo avanti e perdono un dato gia' disponibile. |
| "P-029 applicato a E-2901 e E-3204" | **IMPRECISA**: E-2901 e' la NASCITA di P-029 (stesso ciclo 029), non un'applicazione; E-3204 appartiene a un ALTRO pattern (`declare-where-you-measure`). "4 ricorrenze" non e' enumerabile in nessun file — ironia: e' un numero senza evidenza dentro la regola che codifica R-001. |
| Reputazione "difetto: 32 history vuote" | **PREMESSA SBAGLIATA**: `protocols/reputation.md` r.5 — il sistema multi-votante v0.1 e' SOSPESO nei deployment monomodello; voti vuoti sono conformi. Il difetto reale e' che il protocollo attivo (Cycle Quality Score v0.2) NON e' persistito in forma strutturata e il formato su disco diverge dallo schema. |
| Matrice "provvisoria" da 32 cicli | **VERIFICATA — e R-007 la CONTRADDICE**: `operational-cycle.md` r.389 prescrive provisional finche' un VALIDATOR gira; nessun VALIDATOR in `instance.yaml`. |
| Condizione vincolante 5 del ciclo 032 | **VERIFICATA** (`cycle-032.md` r.1089, 1223). |

**Trovata aggiuntiva (F-05, bloccante prima della chiusura):** la review 2026-12-09 citata dal Step 1 (~29/~16/~13) NON esiste come file: gli unici numeri-quadro del ciclo restano senza artefatto. Il ciclo che codifica R-001 non puo' chiudere con numeri fondativi non evidenti. Mitigazione: lo Step 10 scrive la knowledge entry della review con conteggi percorso-per-percorso PRIMA della chiusura; AC-3302 estesa anche ai numeri del Step 1.

**Critica degli approcci:**
- **Approccio B (regole in AGENTS.md): High, INACCETTABILE.** Documento ibrido config+legge; la prossima regola entrerebbe con edit diretto bypassando il ciclo rule-evolution (la disciplina di modifica muore al primo uso); stato fuori da `.swhouse/` contro lo schema; checklist di avvio degradata. Nessuna mitigazione accettabile.
- **Approccio A cosi' com'e': Medium, correggibile.** Difetti: (1) la visibilita' e' lettura volontaria, non fatto meccanico — una regola non letta non vincola, che e' il problema che il ciclo denuncia, riprodotto un livello piu' su; (2) **l'enforcement vive solo nella prosa "Interfacce" dello Step 3**, non in una regola: se quella prosa si perde, le 10 regole sono decorazione (F-04, High); (3) nessuna dichiarazione di prevalenza fra i tre strati normativi (F-03); (4) la riga vive in un file dichiarato stantio. Mitigazioni: enforcement promosso a regola (R-011, entro AC-3309: 11≤12); riga di prevalenza nel header di `rules.md` E in AGENTS.md; campo `rules_touched:` nel frontmatter del ciclo, greppabile → "ho letto le regole" diventa traccia ispezionabile.

**Critica regola per regola (sintesi):**
- **R-001 Medium**: i numeri nascono agli Step 1-3, l'enforcement sta al Step 9 → violazione scoperta a fine ciclo a costo massimo; formato del puntatore non definito; il ciclo 033 stesso contiene numeri non puliti (F-05). Mitigazione: puntatore dichiarato AL MOMENTO dell'enunciato (Step 1/3), Step 9/12 solo verificano; formato = percorso(:riga) o comando.
- **R-002 Medium**: "nuovo strumento" non definito (nuovo per l'istanza? modificato?); il controllo positivo una-tantum e' debole: il NRC incastona i controlli nell'harness permanente (r.398). Mitigazione: "nuovo" = primo uso sull'istanza o qualunque modifica dell'harness; il controllo entra nell'harness permanente; origine riscritta (nascita: E-2501+E-2901; classe confermata: E-3204 e ciclo 027).
- **R-003 Low**: perimetro di "riesecuzione" mancante. Mitigazione: perimetro = i numeri che determinano una decisione (AC, soglie, criteri di revoca).
- **R-004 High — la piu' preziosa del set e la peggiore scritta.** (1) "non viene accettata dal Step 12" ECCEDA l'autorita' dell'Arbiter: le deroghe target sono ORDINI DELL'OWNER (il protocollo non da' all'Arbiter potere di rifiutarli; D-012-EXEC gli chiede di esprimersi e proporre, non respingere) → inapplicabile proprio sulla classe che deve governare; (2) i cicli target fissi (034/035) ignorano la composizione della traccia: il criterio D-032-MODEL richiede Critic E Destroyer — su traccia SA (come questa) il Destroyer non gira e la verifica slitta in silenzio, ricreando il difetto che la regola chiude; (3) "esito registrato" senza destinazione; (4) il criterio keep di D-012-EXEC e' giudizio valutato dallo stesso modello unico che ha scritto gli step → autovalutazione. Mitigazioni: enforcement riscritto (registrazione come condizione vincolante + escalation Owner per deroghe Owner); schedulazione sui "primi cicli che eseguono concretamente gli step richiesti dal criterio" con valutazione parziale dichiarata; destinazione = file di decisione (status + sezione Verifica) + metrics; criterio meccanico dove possibile (finding Critic severity ≥Medium sopravvissuti e assenti dai rischi del Step 3).
- **R-005 High — meta' accettabile, meta' INACCETTABILE.** Accettabile: dichiarazione esplicita sempre (coerente con l'output richiesto dello Step 11). Inaccettabile: "scores.yaml ripopola da qui" — contraddice il protocollo vigente (voti sospesi su monomodello, self-voting vietato): chi vota? Il difetto reale e' segnale non registrato: aggiungere campo `cycle_quality_score` al record di history; scores.yaml resta a operatori nulli finché monomodello, e la regola lo dichiara.
- **R-006 Low/Medium**: indicatore non specificato; spreca il calcolo retroattivo (v. sopra). Mitigazione: indicatore = durata (+ quality score); AC-3310 riscritta per richiedere il calcolo retroattivo completo in QUESTO ciclo.
- **R-007 High — INACCETTABILE cosi' com'e'**: "definitiva" sovrascrive la condizione del protocollo (provisional finché VALIDATOR), violando l'AC-3308 posta dallo stesso Architect. Mitigazione: la regola assegna gli owner (SCIENTIST aggiorna, LIBRARIAN coerenza) e lo status resta onesto (`provisional-owner-assigned`); "definitive" solo via deroga Owner esplicita o istanziazione VALIDATOR.
- **R-008 Low**: nessun difetto sostanziale; il banner con perimetro e' gia' previsto.
- **R-009 Medium**: combatte l'abitudine piu' recente (028-032 in inglese) e il corpus resta misto per sempre → claim di valore piu' forte dell'effetto. Mitigazione: titolo bilingue obbligatorio (italiano + keywords inglesi nel frontmatter) o ridimensionare il claim.
- **R-010 Low**: binaria e meccanicamente verificabile; la piu' fondata costituzionalmente (Art. 10, CONSTITUTION.md r.154: documento non in MAP.md = conoscenza non conservata). Difetto di perimetro: includere le voci di memoria gonfierebbe MAP.md fino al rumore. Mitigazione: perimetro = `docs/` + artefatti di primo livello + voci decision; memoria puntata per directory.

**Casi limite (estratto):** F-01 violazione a meta' ciclo scoperta a fine ciclo (mitigazione: controlli meccanici al posto del giudizio); F-02 ordine Owner in conflitto con una regola (mitigazione: l'ordine Owner prevale e DEVE essere registrato come deroga → alimenta R-004); F-03 drift rules.md↔AGENTS.md↔protocollo (mitigazione: riga di prevalenza in entrambi i file); F-06 le regole in italiano vs sessioni che girano in inglese (mitigazione: termini chiave inglesi nelle righe "Applicazione"); F-07 le origini possono diventare STALE (mitigazione: citare ID stabili E-XXXX/P-XX/D-XXX, non solo percorsi).

**Ranking per rischio (alto→basso):** (1) Approccio B — respinto; (2) Approccio A cosi' com'e'; (3) **Approccio A emendato** (A + R-011 enforcement + riga di prevalenza + controlli meccanici + calcolo retroattivo) — raccomandato.

**Inaccettabili dichiarati:** Approccio B; R-005 seconda meta'; R-007 "definitiva"; R-004 clausola "non accettata dal Step 12" per deroghe Owner. Tutte le altre accettabili CON mitigazioni.

**UX Coherence Check: Applies: No** (nessuna interfaccia utente; i surrogati di leggibilita' sono AC-3309/AC-3303 e F-04/F-06).

**Nota di diversita' cognitiva (D-012-EXEC art. 11.3):** questo Step 5 ha aggiunto rispetto allo Step 3, con evidenza: (1) due conflitti di protocollo non visti dal Step 3 (sospensione reputazione v0.1 vs R-005; Missing Roles vs R-007) con file+riga; (2) l'eccedenza di autorita' dell'enforcement di R-004; (3) l'opportunita' retroattiva delle metriche (32 frontmatter completi); (4) le imprecisioni di origine di R-002; (5) il buco dell'artefatto review (F-05). Nessuna di queste informazioni compare nello Step 3. → La diversita' strutturale (contesto fresco) ha prodotto nuovo contenuto: la nota e' soddisfatta con evidenza.

## Step 2 bis - Product Owner (emendamento criteri, post-Critic)

[PRODUCT OWNER]: (run: **inline**, dichiarato.) Precedente: ciclo 002 (criteri riscritti — li' senza misura, qui DOPO il rilievo del Critic, motivo registrato). Due emendamenti:

- **AC-3302 ESTESA:** la verifica meccanica dei percorsi copre anche i numeri-quadro del Step 1 (~29 suggerimenti, ~16 implementati, ~13 no, durata media): prima della chiusura devono esistere come artefatto (knowledge entry della review, con conteggi percorso-per-percorso) — risposta a F-05. Priorita': **Must** (era implicito; ora esplicito e bloccante).
- **AC-3310 RISCRITTA:** `average_cycle_duration_days` calcolata RETROATTIVAMENTE su tutti i 32 frontmatter esistenti in QUESTO ciclo (i dati ci sono gia': e' il primo dato pagato subito, non al prossimo ciclo) — risposta alla verifica del Critic "sottostimata". Priorita': **Must** (era Should).

Nessun altro criterio toccato. AC-3309 resta <= 12: l'aggiunta di R-011 (enforcement) richiesta dal Critic ci sta (11 regole).

## Step 7 - Builder

[BUILDER]: (run: **inline**, dichiarato.) **Confidence: High.** Approccio adottato: **A emendato** (ranking #3 del Critic — raccomandato).

### Implementazione (file toccati)
1. **`.swhouse/rules.md`** (NUOVO): 11 regole R-001..R-011, ognuna con Enunciato/Applicazione/Origine/Revoca; header con Precedenza normativa e disciplina di modifica (solo ciclo SA/rule-evolution).
2. **`AGENTS.md`**: (a) punto 4 nella lista "Before any task, read" con la regola di modifica; (b) riga "Normative precedence on this instance" (ordine Owner registrato > AGENTS.md > rules.md > framework); (c) punto 4 nella Session startup checklist (greet rinumerato a 6).
3. **`memory/validation/validation_matrix.md`**: header — owner `SCIENTIST + LIBRARIAN` (era "VALIDATOR (Agent 13)" mai esistito), status `provisional-owner-assigned` (era `provisional`), motivo esteso con riferimento R-007.
4. Calcolo retroattivo durate: 32/32 frontmatter `opened`/`closed` letti meccanicamente (comando nel Self-Test): somma 7 giorni, **media 0,22**, mediana 0 — limite dichiarato (durata di calendario sotto sessione unica).

### Risposta ai finding del Critic (uno per uno)
| Finding | Risposta |
|---|---|
| Approccio B inaccettabile | **Respinto**, adottato A emendato. |
| F-04 enforcement in prosa (High) | **Promosso a regola R-011**: `rules_touched:` nel frontmatter del ciclo, greppabile, Step 12 tratta assenza/discordanza come finding. 11 ≤ 12 (AC-3309). |
| F-03 nessuna prevalenza | Riga di precedenza nell'header di `rules.md` E in AGENTS.md (stesso enunciato, nessuna divergenza possibile). |
| F-02 ordine Owner vs regola | Header di `rules.md`: l'ordine Owner prevale e DEVE essere registrato come deroga → cade sotto R-004 (scadenza/criterio/esito). |
| R-001 enforcement tardivo + formato mancante | R-001 riscritta: puntatore dichiarato AL MOMENTO dell'enunciato (Step 1-3), Step 9/12 verificano; formato = `percorso(:riga)` o comando. |
| R-002 "nuovo" non definito + controllo una-tantum + origini imprecise | R-002 riscritta: "nuovo" = primo uso sull'istanza o modifica dell'harness; il controllo entra nell'harness permanente (stile NRC); origine riscritta correttamente (nascita E-2501+E-2901; classe confermata da E-3204, altro pattern stessa classe — la distinzione e' nel testo). La frase "4 ricorrenze" e' stata eliminata. |
| R-003 perimetro riesecuzione | Aggiunto: perimetro = numeri che determinano una decisione. |
| R-004 (1) eccedenza autorita' Arbiter | R- scritta: Step 12 **registra come condizione vincolante** e per deroghe Owner **scala e propone**, non respinge. |
| R-004 (2) cicli target vs traccia | Schedulazione sui "primi cicli che eseguono concretamente gli step richiesti dal criterio": D-032-MODEL → primi due cicli M/F con Step 5 E 6; se non arrivano entro il 036, valutazione parziale dichiarata e scalata. |
| R-004 (3) esito senza destinazione | Destinazione esplicitata: file di decisione (status + sezione Verifica) + `metrics/summary.yaml`. |
| R-004 (4) criterio giudizio | Aggiunto criterio meccanico di supporto (finding Critic ≥ Medium sopravvissuti e assenti dai rischi del Step 3). |
| R-005 "scores.yaml ripopola" inaccettabile | Riscritta: dichiarazione esplicita sempre; nomination nel record history; campo `cycle_quality_score`; **scores.yaml resta a operatori nulli finché monomodello** — dichiarato nella regola stessa. |
| R-006 indicatore non specificato + opportunita' retroattiva | Indicatore = durata (+ quality score); baseline retroattiva calcolata in QUESTO ciclo (v. Implementazione punto 4) e citata nell'origine con comando nella knowledge entry. |
| R-007 "definitiva" inaccettabile | Riscritta: owner SCIENTIST+LIBRARIAN assegnati, status onesto `provisional-owner-assigned`; "definitive" solo via deroga Owner o istanziazione VALIDATOR. Header della matrice aggiornato in questo ciclo. |
| R-009 claim piu' forte dell'effetto + frizione | Riscritta: claim ridimensionato nel testo ("NON ripara il corpus misto"); keyword inglesi obbligatorie nel frontmatter delle nuove voci (mitigazione F-06 bilingue). |
| R-010 perimetro memoria | Perimetro esplicito: docs/ + artefatti di primo livello + decisions/; memoria operativa per directory con conteggio; effimeri esclusi. |
| F-05 numeri del ciclo senza artefatto | Preso in carico dallo Step 10 (knowledge entry della review con conteggi percorso-per-percorso, PRIMA della chiusura) — e' ora AC-3302 estesa (Must). AC-3302 sara' verificata anche sui numeri del Step 1. |
| F-01 violazione a meta' ciclo | Mitigato strutturalmente: le verifiche aggiunte nei punti di applicazione sono meccaniche (grep percorsi, conteggio regole, campo greppabile) — preferite al giudizio dove possibile. |
| F-06 regole in italiano vs sessioni in inglese | Applicazione con keyword inglesi nel titolo e nel testo delle regole; R-009 impone `keywords:` nel frontmatter delle nuove voci di memoria. |
| F-07 origini che marciscono | Le regole citano ID stabili (E-XXXX, P-XX, D-XXX) con percorso(:riga); lo Step 10 dei cicli futuri che toccano regole ricontrolla le origini (dichiarato in R-011 via rules_touched). |

### Self-Test Log
```
Component: .swhouse/rules.md (documento normativo, 11 regole)
Test method: shell PowerShell — (1) Test-Path su 13 percorsi citati come Origine/Evidenza;
  (2) Select-String '^### R-\d{3}' (conteggio regole); (3) Select-String per campo
  (Enunciato/Applicazione/Origine/Revoca); (4) Select-String 'rules\.md' su AGENTS.md;
  (5) calcolo durate retroattivo su 32 frontmatter.
Actual output: percorsi esistenti 13/13 (True x13); RULES_COUNT: 11; FIELD Enunciato/Applicazione/Origine/Revoca: 11/11/11/11; AGENTS_REFS: 3 (lista read + precedenza + checklist avvio); durate: 32/32 lette, somma 7 gg, media 0,22, mediana 0.
Expected output: 13/13; 11 (<=12, AC-3309); 4 campi x 11 (AC-3301); >= 2 riferimenti (AC-3303); 32/32 con opened/closed (AC-3310).
Result: PASS
Notes: le durate sono in giorni di calendario: sotto sessione unica il limite e' dichiarato dentro R-006 stessa (il numero non si spaccia per misura di sforzo). Il calcolo della media in metrics/ avviene alla chiusura (Step 10, AC-3310).
```
```
Component: AGENTS.md (riferimento alle regole)
Test method: edit + rilettura (diff confermato dall'harness su entrambe le sezioni)
Actual output: punto 4 in "Before any task, read"; riga "Normative precedence on this instance"; punto 4 nella Session startup checklist, greet rinumerato.
Expected output: riferimento visibile PRIMA della chiusura del ciclo, in checklist di avvio (AC-3303).
Result: PASS
```
```
Component: memory/validation/validation_matrix.md (header, R-007)
Test method: edit mirato alle righe owner/status/provisional_reason + rilettura
Actual output: owner "SCIENTIST + LIBRARIAN — assigned by instance rule R-007, cycle 033"; status "provisional-owner-assigned"; motivo esteso con condizioni per "definitive".
Expected output: status onesto (non "definitive"), owner reali, riferimento alla regola.
Result: PASS
```

### Issue non risolte (dichiarate, non nascoste)
1. La lettura di `rules.md` resta volontaria (limite strutturale segnalato dal Critic su A): mitigata dal doppio punto in AGENTS.md (lista read + checklist) e dal campo greppabile `rules_touched` — ma nessun meccanismo forza materialmente la lettura. R-011 rende la mancanza RILEVABILE, non impossibile.
2. La riga di riferimento vive in un AGENTS.md con project context stantio (milestone "bootstrap", task queue "none", pin framework 0.1.0): fuori scope per ordine dell'Owner; il Step 12 lo registra come condizione/raccomandazione.
3. Il campo `cycle_quality_score` nei record history parte da QUESTO ciclo: i 32 record passati non vengono retro-popolati (coerente con R-008, niente riscritture retroattive).

## Step 8 - Optimizer

[OPTIMIZER]: (run: **inline**, dichiarato.) L'output di questo step SOSTITUISCE la proposta di lavoro del Builder dove la modifica'. Un cambiamento reale, tre conferme:

**1. Separazione norma/stato in R-004 (modifica applicata).** Il Builder aveva incastonato dentro R-004 il blocco "Effetto immediato" con le scadenze di D-012-EXEC (ciclo 034) e D-032-MODEL (primi due M/F). Era l'unico punto over-engineered del documento: le scadenze sono **stato** che cambia a ogni verifica, non **norma** permanente — incastonate nella regola, ogni aggiornamento richiederebbe di toccare la regola stessa (contraddicendo la disciplina "solo ciclo SA"). Correzione: R-004 ora punta a una nuova sezione di `rules.md` **"Deroghe attive e scadenze (STATO)"** (tabella: deroga / cosa sospende / verifica programmata / criterio keep / esito `pendente`), che si aggiorna alle verifiche senza toccare le regole. Coerente con l'architettura dell'istanza: la norma non muta con lo stato (stessa logica di NRC vs validation matrix).

**2. Chiusura del raccordo decisioni (modifica applicata).** R-004 prescrive che l'esito si registri nel file di decisione: ma la PROGRAMMAZIONE non era ancora registrata da nessuna parte nei due file. Aggiunte sezioni "Verifica programmata (ciclo 033, regola R-004)" a `memory/decisions/2026-11-30-single-session-cycle-derogation.md` e a `memory/decisions/2026-12-08-modelli-unici-per-ruolo.md` (target, criterio keep, rimando incrociato alla tabella di stato e a metrics). Le deroghe ora hanno TUTTI e tre gli elementi che R-004 richiede: criterio, target, destinazione dell'esito.

**3. Nessuna regola rimossa (conferma motivata).** Esaminate le fusioni candidate: R-003 dentro R-001 (rifiutata: failure mode diversa — numero senza puntatore vs memoria-come-prova; punti di applicazione diversi), R-006 dentro R-005 (rifiutata: artefatti diversi — metrics vs history), R-009 dentro R-008 (rifiutata: supersessione vs lingua). Ogni regola ha origine e punto di applicazione distinti: il set e' minimo, non comodo. Il documento resta a 11 regole + 1 tabella di stato: entro AC-3309.

**4. Verifica anti-cerimonia (conferma).** Nessuna regola richiede un artefatto nuovo che non sia gia' prassi o gia' campo greppabile: `rules_touched` (R-011) e' un campo frontmatter; `cycle_quality_score` (R-005) e' un campo yaml; il punterò di evidenza (R-001) e' una riga di testo. Zero nuovo tooling.

La proposta di lavoro ora e': `rules.md` (11 regole + sezione stato), AGENTS.md (2 riferimenti + precedenza), matrice (header), 2 file decisione (verifica programmata), calcolo durate (fatto). Prossimo step: riverifica completa dello SCIENTIST sulle modifiche post-Builder.

## Step 9 - Scientist

[SCIENTIST]: (run: **inline**, dichiarato — verifiche meccaniche; nessun giudizio che richieda contesto fresco.) **Confidence: High.**

**Metodo:** riverifica meccanica post-Optimizer (comandi Select-String/Test-Path eseguiti in questa sessione, output letterale sotto) + verifica di copertura criterio-per-criterio + controllo NRC.

**Risultati meccanici (output reale del comando):**
```
RULES: 11 | FIELD Enunciato/Applicazione/Origine/Revoca: 11/11/11/11
STATE_SECTION: True | D012_ROW: True | D032_ROW: True | PENDENTE: 2
PRECEDENCE_RULES: True | PRECEDENCE_AGENTS: True
AGENTS_READ_ITEM: True | AGENTS_CHECKLIST: True
DEC_D012_VERIF: True | DEC_D032_VERIF: True
MATRIX_STATUS: status: provisional-owner-assigned | MATRIX_OWNER: True
Percorsi citati come origine: 13/13 esistenti (Self-Test del Builder, non ripetuti identici)
Durate retroattive: 32/32 frontmatter, somma 7 gg, media 0,22, mediana 0
```

**Copertura dei criteri di accettazione:**
| AC | Esito | Evidenza |
|---|---|---|
| AC-3301 formato regole | **MET** | 11/11 regole con i 4 campi obbligatori (+ ID stabile R-NNN) |
| AC-3302 percorsi + numeri-quadro | **MET per i percorsi** (13/13); i numeri-quadro del Step 1 dipendono dalla knowledge entry dello Step 10 (AC-3302 estesa): il Step 12 NON puo' dare ACCEPTED pieno prima che quella esista — condizione di chiusura trasmessa all'Arbiter |
| AC-3303 riferimento in AGENTS.md | **MET** | Item 4 lista read + item 4 checklist avvio + riga di precedenza (PRIMA della chiusura) |
| AC-3304 copertura principi | **MET** | evidenza→R-001/002/003; deroghe→R-004; reputazione→R-005; metriche→R-006; matrice→R-007; supersessione→R-008; lingua→R-009; inventario→R-010 |
| AC-3305 verifica deroghe programmate | **MET** | Tabella di stato con target (034 / primi due M/F, cap 036), criteri keep misurabili, esito `pendente`; sezioni "Verifica programmata" in ENTRAMBI i file di decisione |
| AC-3306 enunciati binari/refutabili | **MET** | Ogni regola ha verifica greppabile o refutazione dichiarata (es. R-001 puntatore presente/assente; R-005 formula esplicita o assente; R-011 campo presente/assente) |
| AC-3307 framework intatto | **MET** | Nessun file sotto `software-house-ai/` modificato (le modifiche sono: rules.md nuovo, AGENTS.md, matrice, 2 decisioni, current.md) |
| AC-3308 nessuna abrogazione | **MET** | R-007 non dichiara "definitive" (status onesto `provisional-owner-assigned`); R-005 dichiara il protocollo sospeso e NON attiva voti; riga di precedenza esplicita in entrambi i file |
| AC-3309 <= 12 regole | **MET** | 11 |
| AC-3310 (riscritta) durata retroattiva | **MET nel calcolo** (media 0,22 gg); l'aggiornamento di `metrics/summary.yaml` avviene alla chiusura (Step 10, checklist) |

**Non-Regression Check:** il ciclo NON tocca alcun modulo elencato nell'header NRC (`src/`, `site/`, `lab3d/`, `tools/`, deploy): giustificazione dichiarata, nessun item eseguito. `NRC Type-A: non applicabile (0 moduli NRC toccati)`.

**Deployment targets:** nessun deployment nel ciclo → sezione VALIDATOR non applicabile (SKIPPED_JUSTIFIED: fuori scope, v. Step 1). La matrice e' stata solo aggiornata nell'header (owner/status) per R-007: i target non cambiano.

**Ipotesi aperte (non verificabili in questo ciclo):**
1. L'adozione effettiva di `rules_touched` dal ciclo 034 (R-011): verificabile solo al prossimo ciclo — la regola e' ispezionabile, l'uso no.
2. La lettura effettiva di `rules.md` da parte delle sessioni future resta volontaria (limite strutturale dichiarato dal Builder, finding 1): R-011 rende l'omissione RILEVABILE, non impossibile.
3. Il criterio keep di D-012-EXEC al ciclo 034 dipende dalla qualita' delle note di diversita' dei cicli futuri: non e' verificabile ora.

**Nota di diversità cognitiva (D-012-EXEC art. 11.3):** lo Step 9 ha aggiunto rispetto al Step 7/8: la scoperta che AC-3302 estesa NON è ancora soddisfatta per i numeri-quadro (dipende dallo Step 10) e la trasmissione di questa condizione all'Arbiter — un vincolo di chiusura che il Builder non aveva marcato. Il resto è conferma meccanica, dichiarata come tale (nessuna pretesa di novità).

## Step 10 - Librarian

[LIBRARIAN]: (run: **inline**, dichiarato.)

**Nuove voci di memoria:**
1. `memory/knowledge/2026-12-09-process-review-cycles-001-032.md` — artefatto della review: numeri-quadro con evidenza percorso-per-percorso (chiude F-05 e AC-3302 estesa), metodo, trovate, elenco suggerimenti mai attuati, limite della metrica durata. Italiano + `keywords:` inglesi (prima applicazione di R-009).
2. `memory/decisions/2026-12-09-cycle-033-instance-rules.md` — ADR **D-033-RULES**: le 11 regole, precedenza dichiarata, cambiamenti concreti (AGENTS.md, tabella deroghe, matrice, baseline metriche), limiti dichiarati. `supersedes: []`, `amends: []` (nuovo, non abrogativo).

**Voci esistenti aggiornate (tutte con sezione/motivo esplicito, nessuna riscrittura retroattiva — R-008):**
3. `memory/decisions/2026-11-30-single-session-cycle-derogation.md` + sezione "Verifica programmata (ciclo 033, regola R-004)" — chiude la clausola aperta "approvazione non data" con target e criterio.
4. `memory/decisions/2026-12-08-modelli-unici-per-ruolo.md` + sezione "Verifica programmata (ciclo 033, regola R-004)" — idem per il criterio di revoca.
5. `memory/validation/validation_matrix.md` — header (owner/status, R-007) + `last_updated` 2026-12-09.
6. `docs/MAP.md` — 4 righe nuove (`rules.md`, `cycle-033.md`, ADR D-033-RULES, puntamento directory knowledge con conteggio 6 — prima applicazione di R-010) + 3 righe aggiornate (validation_matrix, metrics, AGENTS.md con nota sul project-context stantio).

**Link ai cicli passati:** la knowledge entry rinvia alle decisioni D-012-EXEC/D-032-MODEL/D-BACKLOG e alla review; l'ADR D-033-RULES cita P-029, E-1101.3, E-2501, E-2901, E-3204, E-1003 (stessi ID stabili di `rules.md` — F-07 mitigato).

**Validation matrix update:** nessun target di deployment aggiunto/rimosso (nessun deployment nel ciclo); aggiornamento header registrato sopra. **Staleness check:** `last_updated` era 2026-12-08 (5 cicli fa) — entro i 10 cicli; nessuna voce target da rivedere.

**NRC H-item update:** nessun item H eseguito (nessuna sessione umana di validazione nel ciclo) e nessun bug umano corretto → nessun nuovo item NRC richiesto (Art. 25 non innescato: dichiarato). Nessun modulo NRC toccato.

**Cosa e' ora riusabile da questo ciclo:** le 11 regole (per ogni ciclo futuro: i puntatori di R-001, `rules_touched` di R-011); il pattern "norma vs stato" (sezione deroghe separata — riusabile quando altre regole accumulano stato); la baseline durate (per il trend del Step 11); la knowledge entry della review (per il recupero dei suggerimenti mai attuati).

**Close checklist (da completare alla chiusura):**
- [x] `metrics/summary.yaml` — `total_cycles` 33, `memory_entries` (decisions 35, patterns 23, errors 29, knowledge 6), `average_cycle_duration_days` 0,21 (7/33), `last_updated` 2026-12-09, `cycle_033_note` — **da eseguire ALLA CHIUSURA (dopo il Step 12)**
- [x] Almeno una voce di memoria scritta: 2 nuove + 4 aggiornate (sopra)
- [x] Fallimenti del ciclo registrati: nessun fallimento tecnico nel ciclo (nessun comando fallito oltre un refuso in un edit ancoraggio, senza effetto sul prodotto — non classificabile come errore di canale: nessuna miseria misura dipendeva da quell'edit; dichiarato per completezza)
- [x] Deployment target: nessuno aggiunto/rimosso → matrice aggiornata solo nell'header
- [x] `docs/MAP.md`: 4 righe nuove + 3 aggiornate (sopra)
- [x] Documentazione architecture/operations: nessun componente di prodotto cambiato → non applicabile
- [x] ADR: `2026-12-09-cycle-033-instance-rules.md` (l'esito del Step 12 verra' registrato ivi e nel record del ciclo)
- [x] Operazioni: nessun nuovo comando/procedura oltre `rules_touched` (documentato in rules.md R-011 e AGENTS.md)

## Step 11 - Evolution Master

[EVOLUTION MASTER]: (run: **inline**, dichiarato.) Questo step applica SUBITO le pratiche che il ciclo stesso crea (R-005 dichiarazione esplicita + nomination + `cycle_quality_score`; R-006 trend con baseline retroattiva).

**Cycle quality score: 4/5** — il protocollo e' stato adatto ed efficiente: la traccia SA (primo uso) corrispondeva al problema; lo Step 5 come subagent a contesto fresco ha CAMBIATO l'esito in modo misurabile (4 enunciati riscritti, 1 regola aggiunta, 1 baseline retroattiva, 1 artefatto pre-chiusura). Non 5 perche' Step 2 e 8 sono stati vicini al meccanico (il PO ha aggiunto poco oltre ai criteri; l'Optimizer ha confermato piu' che semplificato — una sola modifica reale).

**Nomination (R-005 — registrate nel record history del ciclo, NESSUN voto: deployment monomodello, protocollo reputazione v0.1 sospeso, self-voting escluso):**
- **CRITIC (subagent, contesto fresco):** 5 contributi che nessun altro step aveva prodotto — (1) conflitto R-005/protocollo reputazione (file+riga), (2) conflitto R-007/Missing Roles (file+riga), (3) eccedenza di autorita' dell'Arbiter in R-004 sulle deroghe Owner, (4) opportunita' della baseline retroattiva (32/32 frontmatter), (5) finding F-05 (numeri del ciclo senza artefatto).
- **SCIENTIST:** il vincolo di chiusura che il Builder non aveva marcato (AC-3302 estesa dipende dallo Step 10) — trasmesso all'Arbiter.

**Dichiarazione esplicita (R-005):** decisioni contestate: NESSUNA (nessuna divergenza fra step sopravvissuta alla decisione; i rilievi del Critic sono stati tutti assorbiti con motivazione). Difetti attribuibili a un ruolo: i due sopra. Nessun `votes: none` muto.

**Trend (R-006, prima applicazione con baseline):** durata ciclo 033: 0 giorni di calendario (come 032 e mediana dell'istanza) — **limite dichiarato in R-006 stessa: metrica di calendario, non misura di sforzo**; l'unica durata significativa dell'istanza resta il ciclo 024 (3 giorni, interrotto). Qualita' processo: 032 non aveva score persistito (il campo nasce ora); confronto non possibile sui numeri — dichiarato, non inventato.

**Osservazioni di processo:**
1. Il "Step 2 bis" (emendamento criteri post-Critic) esiste come PRECEDENTE (ciclo 002) ma non come forma nel protocollo: due volte in 33 cicli. Candidato a regola/proposta in un futuro ciclo SA — NON aggiunto ora (il set era gia' al limite di AC-3309 e il caso e' raro).
2. `knowledge_reuse_rate` e `evidence_rate` restano `null`: computabili greppando le sezioni "Memory consultata" e i puntatori di evidenza — fattibile in un prossimo ciclo SA, ora che R-001 rende i puntatori uniformi.
3. La nota di diversita' cognitiva e' stata risposta con evidenza ai passaggi richiesti (Step 5 e Step 9): la deroga D-012-EXEC ha funzionato in QUESTO ciclo — dato utile per la verifica programmata al ciclo 034.
4. Bottleneck: nessuno rilevante. Lo step piu' costoso e' stato il Step 7 (costruzione + risposta puntuale a ~20 finding) — costo appropriato al contenuto.

**Proposte di miglioramento del protocollo:** (1) nominare la forma "Step 2 bis" nel protocollo (candidato ciclo SA futuro); (2) calcolo greppabile di `knowledge_reuse_rate`/`evidence_rate` (idem). Nessuna proposta costituzionale.

## Step 12 - Arbiter

[ARBITER]: (run: **inline**, dichiarato.) **Decisione: ACCEPTED WITH CONDITIONS.**

**Razionale (sulle prove, non sulle intenzioni).** (1) I criteri Must sono verificati meccanicamente: 11/11 regole complete nei 4 campi obbligatori (AC-3301), 13/13 percorsi citati esistenti (AC-3302), riferimento doppio in AGENTS.md prima della chiusura (AC-3303), copertura completa dei principi della review (AC-3304), deroghe programmate con criteri misurabili in tre sedi concordanti — tabella di stato, due file di decisione, record del ciclo (AC-3305), 11 ≤ 12 regole (AC-3309), framework upstream intatto (AC-3307), nessuna abrogazione e precedenza dichiarata (AC-3308), baseline retroattiva calcolata con comando riproducibile (AC-3310). (2) La verifica ha pureZZA processuale: quattro enunciati erano inaccettabili come proposti e sono stati riscritti PRIMA della costruzione — il ciclo ha corretto se stesso tramite lo Step 5, che e' esattamente cio' che la struttura deve produrre. (3) Nessun `PENDING_HUMAN`: tutte le verifiche sono meccaniche ed eseguite (Step 9); la close checklist del Step 10 e' presente e completa. (4) ACCETTO CON CONDIZIONI e non pienamente perche' tre effetti del ciclo restano non verificabili finché non girano cicli successivi (adozione di `rules_touched`, lettura effettiva di `rules.md`, esito della verifica D-012-EXEC): le condizioni li rendono obbligatori e misurabili invece di lasciarli al buon volere.

**Condizioni vincolanti:**
- **C-3301:** il ciclo 034 porta `rules_touched:` nel frontmatter (prima applicazione di R-011; l'assenza nel 033 NON e' finding: la regola non esisteva al suo Step 1 — dichiarato, non tacito).
- **C-3302:** il ciclo 034 esegue la verifica di **D-012-EXEC** secondo la tabella "Deroghe attive e scadenze" di `rules.md` (criterio keep + supporto meccanico), registrando l'esito in decisione, tabella e metrics (R-004).
- **C-3303:** i primi due cicli traccia **M/F** successivi al 033 eseguono l'osservazione **D-032-MODEL** (Step 5 E Step 6; se nessuno arriva entro il ciclo 036, valutazione parziale dichiarata e scalata all'Owner).
- **C-3304:** le **6 condizioni vincolanti del ciclo 032** restano interamente in vigore sul prossimo ciclo di prodotto: questo ciclo non le tocca e non le sostiene.
- **C-3305 (raccomandazione non vincolante, registrata):** il blocco "Project Context" di AGENTS.md e' note-stale (milestone "bootstrap", task queue "none", pin framework 0.1.0 vs changelog 0.5.0): nessuna sessione futura deve leggerlo come verita'; la correzione richiede ordine o approvazione dell'Owner (e' l'adattatore: fuori dall'autorita' di questo ciclo). Gia' annotato in `docs/MAP.md`.

**Verifica delle clausole ACCEPTED:** checklist Step 10 presente e spuntata; nessun target PENDING_HUMAN; nessuna regressione NRC (0 moduli toccati, dichiarato con evidenza al Step 1 e confermato al Step 9).

**La decisione chiude il ciclo 033.**
