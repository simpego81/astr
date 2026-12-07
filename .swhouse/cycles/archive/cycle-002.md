---
cycle: 002
status: closed
opened: 2026-11-18
closed: 2026-11-19
problem: "Valutare e pianificare un improvement di UI di transiti.html per renderlo più diretto, di facile lettura e con associazioni velocemente visibili, integrando lo zodiaco con quanto già sperimentato in zodiaco-flusso.html. Inoltre: i simboli dei pianeti devono comparire direttamente nel grafico; quelli della carta natale devono stare nel cerchio più interno."
track: M
---

## Step 1 — Coordinator

[COORDINATOR]: Opening cycle 002.

**Track:** M — Standard (Steps 1 · 2 · 3 · 4 · 5 · 7 · 8 · 9 · 10 · 11 · 12). Justification: il design è ancora da decidere, ma il deliverable è uno solo (`transiti.html`) e non c'è cambio architetturale del nucleo (L0–L4). Step 4 (Explorer) **incluso**: "integrare lo zodiaco con zodiaco-flusso" ammette più letture (vedi domande aperte) e il problema è nuovo per questa istanza. Step 6 (Destroyer) **opzionale**: da decidere allo Step 3; il rischio avversario è basso (nessun input nuovo), mentre il rischio di rendering dei glifi è reale e va al Critic.

**Confidence:** High sul problema così com'è posto; Medium sulla sua ampiezza (due richieste dell'operatore da riconciliare, vedi sotto).

### Problem statement
Oggi `transiti.html` è corretto ma poco immediato da leggere. Evidenza dagli screenshot `tests/browser/shot-1280x720.png` e `shot-wheel-1280.png` (misurazioni a vista, non ancora strumentali):

1. **Il diagramma non è la prima cosa che si vede.** A 1280×720 il primo schermo contiene titolo, avviso e modulo dei dati di nascita (con il blocco "Dati interpretati"). Il diagramma inizia a circa 640 px dall'alto ed è tagliato.
2. **Per sapere quale pianeta è quale serve una ricerca.** Nella ruota i corpi sono dischi con numeri 1–10 (cerchi di circa 16 px, numeri a 8 px). La chiave numero→pianeta sta nella legenda, sotto il diagramma, fuori dal primo schermo. La tabella invece mostra numero + glifo + nome: ruota e tabella non usano lo stesso linguaggio visivo.
3. **Lo zodiaco è quasi muto.** I 12 settori sono due grigi alternati con nome a 11 px. Elemento e modalità non compaiono e non c'è un codice colore, mentre `zodiaco-flusso.html` li codifica (fuoco/terra/aria/acqua con colore, cardinale/fisso/mutevole con etichetta, Ariete a ore 12, senso orario, `i%4` e `i%3`).
4. **Le associazioni (pianeta → aspetto → punto natale) sono distribuite.** Le linee di aspetto attraversano il centro con etichette a 9 px ("cong", "sest"…), i punti natali e i transiti sono dischi identici salvo colore e bordo, e il legame con la riga di tabella richiede un click.
5. **Nuova richiesta dell'operatore:** i **simboli dei pianeti direttamente nel grafico**, con i **natali nel cerchio più interno**.

### Why now
Il ciclo 001 si è chiuso DEFERRED con il motore e la correttezza verificati: ora il collo di bottiglia è la leggibilità, non il calcolo. L'operatore ha già prodotto una sperimentazione visiva (`zodiaco-flusso.html`) che definisce un linguaggio per lo zodiaco, e conviene riconciliarlo prima di aggiungere altre funzioni al diagramma.

### Scope
**In scope (questo ciclo = valutazione + piano):**
- Valutazione dello stato attuale della UI di `transiti.html` (primo schermo, ruota, legenda, tabella, legame ruota↔tabella)
- Individuazione di cosa di `zodiaco-flusso.html` è trasferibile e in quale forma
- Piano di miglioramento: specifiche, criteri di accettazione (contenuto separato da rendering), piano di implementazione, piano di verifica
- Simboli dei pianeti direttamente nel grafico; punti natali nel cerchio più interno (con transiti su anello esterno)
- Riconciliazione esplicita con **ADR D-004** del ciclo 001 (dischi numerati e nomi latini, glifi solo secondari per il rischio emoji AC-58): la nuova richiesta lo supera in parte e va registrata come decisione che lo sostituisce, non aggirata

**Out of scope:**
- Implementare il piano: a meno di istruzione contraria dell'operatore, il codice verrà in un ciclo successivo (Step 7 produce il piano e le specifiche, non modifica `src/` né `transiti.html`)
- Modifiche al nucleo di calcolo (`ephemeris`, `houses`, `timeres`, `engine`, `describe`), alle orbe, agli aspetti o alle descrizioni
- Nuovi aspetti minori, nuove funzioni di calcolo, previsioni, linee temporali
- Dipendenze di rete a runtime (`zodiaco-flusso.html` carica p5.js da CDN: contrasta con AC-02 e con la CSP `default-src 'none'`; resta un vincolo dato, non una scelta fatta qui)
- Modifica di `zodiaco-flusso.html`, `epicycles*.html`

**Complexity estimate:** Medium
**Rationale for estimate:** un solo deliverable e nessun cambio al calcolo, ma la UI tocca layout, ruota SVG, legenda e tabella, riapre una decisione già presa (D-004) e dipende da un rischio di rendering dei glifi non ancora chiuso su Firefox.

### Open questions for Step 2 (Product Owner)
Non risolte qui: il Coordinator non decide.
- **Q1 — Cosa significa "integrare con zodiaco-flusso"?** (a) il solo linguaggio visivo statico (colori per elemento, etichette elemento·modalità, convenzione di orientamento); (b) anche l'animazione a particelle come elemento della pagina; (c) altro. Cambia in modo sostanziale la complessità, il peso del file e la compatibilità con "zero richieste di rete" e con il riferimento in tempo reale ogni 30 s.
- **Q2 — Orientamento.** `zodiaco-flusso.html` fissa l'Ariete a ore 12 in senso orario; `transiti.html` ruota la ruota con l'Ascendente a sinistra (case Placidus). Quale convenzione deve prevalere, se l'ora di nascita è nota e se è sconosciuta?
- **Q3 — "Cerchio più interno".** Nel codice attuale i natali (r 96–153 con corsie) sono già più interni dei transiti (r 176–233), ma **non esiste un cerchio disegnato** e i dischi sono grandi. L'operatore intende (a) anelli concentrici esplicitamente disegnati (natali dentro, transiti fuori), (b) natali dentro e con il solo simbolo del pianeta senza disco, (c) altro? E i **transiti** dove vanno rispetto ai segni?
- **Q4 — I numeri 1–10.** Restano come riferimento secondario (tabella, accessibilità) o vengono eliminati una volta che il simbolo è nel grafico?
- **Q5 — Priorità del primo schermo.** Il modulo dei dati di nascita deve restare in cima, collassare dopo il primo calcolo o stare in un pannello laterale? Questo riapre il layout a due colonne del ciclo 001.
- **Q6 — Tema.** `zodiaco-flusso.html` è scuro (`#05060c`); `transiti.html` è chiaro con contrasto verificato 5.74:1 (T10). Tema scuro, chiaro o entrambi?

### Risposte dell'operatore alle domande aperte (2026-11-18)
Ricevute dopo la chiusura dello Step 1; sono input dell'Owner, non decisioni del Coordinator. Numerazione D7–D12 per continuità con D1–D6 del ciclo 001.

| ID | Domanda | Risposta dell'operatore |
|----|---------|--------------------------|
| D7 | Q1 — integrazione con zodiaco-flusso | **Anche le particelle** (non solo il linguaggio visivo statico) |
| D8 | Q2 — orientamento | **Ascendente a sinistra** (convenzione di `transiti.html`) |
| D9 | Q3 — cerchio più interno | **Sì, anelli concentrici disegnati**; natali nel più interno; **anche i transiti con simbolo + disco** |
| D10 | Q4 — numeri 1–10 | **Eliminare** |
| D11 | Q5/Q6 — tema | **Scuro** |
| D12 | Q5 — modulo dati | **Comprimibile dopo il primo calcolo** ("bella idea") |

Seconda tornata di risposte (2026-11-18), a chiusura di Q7 e delle due domande su particelle e tema:

| ID | Domanda | Risposta dell'operatore |
|----|---------|--------------------------|
| D13 | Q7 — vincolo offline | **Resta**: nessuna richiesta di rete dopo il caricamento (AC-02, CSP invariata). p5.js da CDN **non** è utilizzabile |
| D14 | Natura delle particelle | **Decorative** (non rappresentano alcun dato). Richiesta aggiuntiva: **ottimizzare il carico CPU e RAM** rispetto a `zodiaco-flusso.html` |
| D15 | Estensione del tema scuro | **Tutta la pagina** (modulo, tabella, legenda, footer, non solo il diagramma) |

La Q3 non specificava dove vanno i transiti rispetto ai segni: la risposta D9 implica simbolo + disco su entrambi gli anelli, ma la disposizione radiale completa (natali / transiti / segni) resta da definire e passa a Step 2/3.

### Conseguenze delle risposte (conflitti e punti da trattare — nessuna soluzione scelta qui)
Il Coordinator non propone soluzioni. Elenco solo ciò che le risposte mettono in tensione con il codice e con i vincoli del ciclo 001, per gli step successivi. I punti 1 e 2 sono verificati sul codice; gli altri sono rischi da valutare.

1. **Verso opposto (verificato sul codice).** In `zodiaco-flusso.html` gli angoli crescono in senso **orario** (Ariete a ore 12, `A0 = -π/2`). In `transiti.html` `polar()` usa `y = CY − r·sin(θ)` e `thetaFor = 180 + (lon − rot)`, quindi la longitudine cresce in senso **antiorario**. Con D8 il flusso delle particelle deve seguire il verso della ruota, cioè Ariete→Toro antiorario e non orario, e le zone elemento/modalità (`i%4`, `i%3`) vanno ruotate con l'Ascendente. Copiare il motore delle particelle così com'è produrrebbe un flusso che va contro l'ordine dei segni disegnati. È il punto di rischio principale per la correttezza del contenuto.
2. **Ora di nascita sconosciuta.** Senza ora, `rot = 0`: l'Ariete finisce a sinistra (non a ore 12). D8 va letto per questo caso: o resta così, o l'Ariete va a un altro punto. Va deciso, non lasciato implicito.
3. **D7 contro AC-02 (Must-have) — RISOLTO da D13.** Il vincolo offline resta. `zodiaco-flusso.html` carica p5.js da CDN e la CSP della pagina è `default-src 'none'; script-src 'unsafe-inline'`: il motore delle particelle deve quindi arrivare senza CDN. Il Coordinator non sceglie come (libreria incorporata o riscrittura senza libreria): è decisione dell'Architect allo Step 3, ma l'impatto su dimensione del file e licenza va **misurato**, non stimato. Dal sorgente letto, p5 in `zodiaco-flusso.html` è usato per `createCanvas`, `noise()`, `text`/`textFont`/`fill` e `deltaTime`; l'Architect deve verificare quali di queste parti servono davvero. Restano validi AC-02, CSP, NRC-H-001 e `network_harness.html` (nessuna riscrittura).
4. **Particelle contro leggibilità — decorative per D14.** Le particelle non rappresentano dati: il layer non può contraddire ruota e tabella e non deve poter essere letto come dato (da dichiarare nella UI, da valutare allo Step 2 se basta un'etichetta o un controllo). Restano criteri misurabili **separati dall'aspetto**: contrasto di simboli e linee d'aspetto con le particelle attive, controllo per fermarle, rispetto di `prefers-reduced-motion`.
   - **Richiesta di ottimizzazione CPU/RAM (D14).** Il baseline da migliorare è `zodiaco-flusso.html`. Dalla lettura del sorgente (non misurato) ci sono queste fonti di costo, da misurare allo Step 3/9 prima di decidere cosa fare: 520 particelle con ricerca dei legami O(N²) a ogni passo; `deltaTime` che può innescare più sotto-passi di simulazione per frame; stringhe `rgba()` create per ogni particella e ogni legame a ogni frame; ripulitura e ridisegno dell'intero canvas (sfondi, guide, etichette di testo) a ogni frame; `initParticles()` completa a ogni ridimensionamento; nessuna pausa quando la scheda non è visibile. **Nessun obiettivo numerico è stato fissato dall'operatore:** lo Step 2 deve proporre un budget misurabile (es. CPU media, memoria, frame time, comportamento con scheda in background) e lo Step 9 deve misurare prima e dopo, con metodo e strumento dichiarati. "Ottimizzato" senza numeri non è accettabile (Art. 5).
5. **Particelle e Snapshot (ADR D-003).** La ruota SVG e la tabella derivano da **un solo Snapshot immutabile**, sostituito in un solo passo ogni 30 s. Un layer canvas animato in continuo non è nello Snapshot: va chiarito che non può contraddire né ritardare la ruota (AC-55) e che non rompe l'invarianza "ruota = tabella".
6. **D9 supera D-004 (ADR del ciclo 001).** Simboli dei pianeti dentro l'SVG riaprono il rischio emoji (♀ U+2640 e ♂ U+2642 hanno forma emoji; verifica Firefox ancora PENDING, NRC-H-003). Serve una decisione che sostituisce D-004, con test dei glifi **dentro l'SVG** per i pianeti (oggi T7 verifica solo i segni) e estensione di T7/T9 **prima dello Step 7**.
7. **D10 e i legami ruota↔tabella.** I numeri oggi sono il collegamento esplicito tra disco e riga di tabella (`cell-num`, `disc-num`, legenda). Eliminarli richiede un altro legame visibile subito (stesso simbolo in ruota e tabella; il collegamento per `data-transit-id` resta). Da verificare quali test/harness (`tests/browser/*`, `tests/*.test.mjs`) dipendono da `.cell-num`, `.disc-num` o dal numero come testo, che si romperebbero.
8. **D11 tema scuro riapre il contrasto (T10, AC-60, minimo oggi 5,74:1).** La palette degli aspetti (es. `#a11212`, `#176b3a`, `#0b5fa5` pensati per fondo chiaro) e i testi vanno rimisurati su fondo scuro. Resta il requisito che gli aspetti siano distinguibili **senza colore** (tratteggio, spessore, etichetta). Per D15 il tema scuro riguarda **tutta la pagina**: vanno rimisurati anche testi, modulo, campi `input`/`select`, tabella, legenda, footer, avviso (oggi `#fff7e0` su giallo chiaro) e i banner di errore/verifica. Il requisito di distinguere gli aspetti **senza colore** resta. I campi nativi `date`/`time` e il `select` hanno controlli di sistema che nel tema scuro vanno verificati in Edge e Chrome (e Firefox, NRC-H-003).
9. **D12 modulo comprimibile e UX Coherence.** Dopo il primo calcolo i dati devono restare visibili e modificabili, e il blocco "Dati interpretati" (AC-11) non deve sparire: è lì che l'utente verifica fuso e offset. Un modulo chiuso non deve mai permettere uno stato in cui i dati mostrati non corrispondono a quelli salvati. Step 2/3 devono eseguire la checklist `protocols/ux-coherence.md`.

### Vincoli ereditati dal ciclo 001 (devono restare veri salvo decisione esplicita)
- AC-01/AC-02: un solo file, `file://`, nessuna richiesta di rete dopo il caricamento (CSP).
- ADR D-003: un solo Snapshot immutabile alimenta ruota e tabella; `data-transit-id` identico su entrambe.
- ADR D-004: oggi i glifi sono secondari per il rischio emoji (U+FE0E in HTML; verificato Edge/Chrome, **non** Firefox: NRC-H-003 PENDING).
- Pattern `transit-aspect-snapshot.md`: "NaN → errore visibile", sostituzione atomica del frammento.
- AC-59 (nessuna sovrapposizione di marcatori), AC-60 (contrasto ≥ 4.5:1), AC-57 (360 px senza scroll orizzontale).

### Context check
- **Memory lookup:** consultati `memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md` (D-003, D-004 in particolare), `memory/patterns/transit-aspect-snapshot.md`, `memory/errors/2026-11-15-cycle-001-builder-defects.md` (lezione: testare **tutti** i percorsi di input, non solo quello felice), `memory/validation/validation_matrix.md`, `memory/validation/non_regression_checklist.md`, `docs/MAP.md`. Non consultato (non pertinente): `knowledge/astronomy-for-astrology-browser.md`, salvo la sezione sul rischio emoji dei glifi, da rileggere allo Step 3.
- **Validation matrix:** esiste ed è `provisional`, `last_updated: 2026-11-15` (entro 10 cicli). I target toccati sono **T7** (rendering), **T8** (interazione), **T9** (Firefox/glifi come testo), **T10** (contrasto), **T6** (console). Lacuna da segnalare: T7 verifica i glifi dei **segni** dentro l'SVG, **non i glifi dei pianeti** (U+2640 ♀ e U+2642 ♂ hanno varianti emoji). Se il piano mette i glifi dei pianeti nell'SVG, serve un'estensione di T7/T9 **prima dello Step 7**: la propongo come requisito per Step 2/3, non come decisione.
- **NRC H-item check:** (a) *Come scoperto ora*, questo ciclo modifica solo file in `.swhouse/`, nessuno nella lista moduli dell'NRC → nessun trigger di modulo adesso. (b) *Per il ciclo di implementazione che ne seguirà*: i file previsti sono `src/view.js`, `src/page.css`, `src/page.template.html`, forse `src/data.js` e `src/app.js`, e per costruzione `transiti.html`; **tutti** compaiono nella lista moduli dell'NRC ("Deliverable" e "Pure core + view sources"), quindi in quel ciclo scatterebbero i Type-A A-001…A-005 e i Type-H la cui procedura passa da `transiti.html`: **H-001** (rete), **H-002** (selezione), **H-003** (Firefox/glifi, il più rilevante per la richiesta), **H-005** (360×640). H-004 (primo uso < 2 min) è toccato in modo indiretto dal layout e va valutato. (c) *Trigger d'età:* tutti gli H-item sono stati aggiunti al ciclo 001, ora siamo al ciclo 002 → età 1, nessun trigger. (d) *Prevenzione del gaming:* l'elenco dei file davvero modificati va ricontrollato con `git diff --name-only` allo Step 9 del ciclo di implementazione; la dichiarazione di Step 1 non basta. (e) *Da valutare in Step 3/7:* conversione H→A di H-002, già coperto da `tests/browser/interaction_harness.html`.
- **Cognitive diversity note (single-model):** tutti i ruoli girano su `agw/claude-sonnet-5-5`. Dopo gli Step 3–6, ogni passo che si limita a riformulare il precedente va segnalato qui e rieseguito prima dello Step 7 (Art. 3). Attenzione particolare a Step 4: le alternative devono partire da un primo principio diverso (es. "la ruota come mappa di lettura" contro "la ruota come strumento di consultazione"), non da varianti cromatiche della stessa ruota.
- **Stato del repo (da `git status`):** `zodiaco-flusso.html` e `epicycles*.html` sono **untracked** (non versionati). `zodiaco-flusso.html` è l'input di riferimento di questo ciclo ma non è nella storia git; segnalato all'operatore, nessuna azione ora.

### Next step
Step 2 — PRODUCT OWNER, in una nuova sessione (modello Time-Sliced: una sola fase per sessione). Input da portare: risposte D7–D15 (nessuna domanda aperta all'operatore a questo punto; restano decisioni di progetto da prendere agli Step 2–3: disposizione radiale di natali/transiti/segni, posizione dell'Ariete senza ora di nascita, budget CPU/RAM, scelta del motore particelle senza CDN). Il Product Owner deve produrre criteri di accettazione di contenuto separati da quelli di rendering, e il blocco `### UX Coherence Check`.

## Step 2 — Product Owner

[PRODUCT OWNER]: Value definition — ciclo 002, miglioramento UI di `transiti.html`.

**Confidence:** High sul valore e sui criteri di contenuto e di layout; Medium sulle soglie numeriche di CPU/RAM e di dimensione (sono convenzioni, il baseline non è ancora misurato).

**Assumptions:**
- **A-PO1.** L'utente è l'operatore o una persona che consulta i transiti da desktop (1280×720 e oltre); il telefono (360 px) resta supportato ma non è il caso d'uso principale. Conferma l'impostazione del ciclo 001 (AC-56 Must, AC-57 Should).
- **A-PO2.** I dati di nascita cambiano di rado; il calcolo dei transiti si rilegge molte volte. Perciò il modulo è il controllo meno usato e il diagramma il più usato (base della scelta D12).
- **A-PO3.** **Ora sconosciuta → 0° Ariete a sinistra (ore 9)**, come oggi (AC-48 del ciclo 001). Motivo: D8 dice "convenzione di `transiti.html`" e in quel file questo comportamento è già definito. Lo Step 1 lasciava il punto aperto; lo chiudo qui come assunzione **da confermare dall'operatore** (se vuole l'Ariete a ore 12, AC-108 cambia).
- **A-PO4.** Le soglie numeriche di AC-128…AC-132 sono **convenzioni di questa specifica**, non valori derivati. Lo Step 3 può contestarle con evidenza (baseline misurato) **prima** dello Step 7. Dopo, un cambio riapre il ciclo.
- **A-PO5.** D7 (particelle), D13 (offline) e D14 (decorative) sono già decisi dall'operatore. Non li rimetto in discussione e li traduco in criteri.
- **A-PO6.** AC-18 del ciclo 001 dice "nessun altro dato è salvato oltre ai dati di nascita". Di conseguenza lo stato "modulo compresso" e lo stato "particelle ferme" **non vengono salvati**: a ogni apertura valgono i default (verificato: `src/app.js` usa `localStorage` solo per i dati di nascita, chiave `KEY`).
- **A-PO7.** Evidenze usate (lette dal codice, non da misure): `transiti.html` pesa 212.040 B e `src/*.js` 81.926 B; `zodiaco-flusso.html` ha `N = 520` particelle; `src/app.js` ha `REFRESH_MS = 30000` e un gestore `visibilitychange`; in `src/` **non** c'è alcun `prefers-reduced-motion` né `requestAnimationFrame`; elemento = `i % 4` e modalità = `i % 3` coincidono con l'ordine reale dei segni (Ariete fuoco·cardinale, Toro terra·fissa, Gemelli aria·mutevole, Cancro acqua·cardinale).

### Value statement
**Who:** l'operatore (e chiunque consulti i propri transiti correnti), con la pagina `transiti.html` aperta da `file://` nel browser.

**Problem:** la pagina calcola correttamente, ma l'utente non capisce a colpo d'occhio quale corpo è quale e quale transito tocca quale punto natale. Nei punti da 1 a 10 serve una chiave in fondo alla pagina, lo zodiaco non trasmette elemento né modalità, il diagramma inizia a circa 640 px dall'alto e a 1280×720 resta tagliato (Step 1, stima visiva dagli screenshot).

**Impact of solving it:**
- Ogni corpo si riconosce dal suo simbolo, e lo stesso simbolo compare nel diagramma e nella tabella: nessuna chiave da cercare (D9, D10).
- Natali e transiti sono su due anelli disegnati e distinti, e i segni dicono elemento e modalità: la lettura "chi tocca chi" diventa una lettura spaziale.
- Il diagramma sta intero nel primo schermo (D12): lo scopo della pagina è visibile subito.
- Il tema scuro e le particelle decorative portano nella pagina il linguaggio visivo di `zodiaco-flusso.html` (D7, D11, D15) senza intaccare la correttezza e senza richiedere la rete (D13).

**Impact of NOT solving it:** la pagina resta corretta ma poco usata. Ogni nuova funzione, come i transiti più lenti o le descrizioni di Alli, si aggiungerebbe a un diagramma che già non si legge. Il ciclo 001 ha speso il suo sforzo su calcolo e verifica; senza questo ciclo quel valore resta poco visibile all'utente.

### UX Coherence Check
**Applies:** Yes

**Trigger:**
- **Q1 (nuovo controllo): sì.** Compaiono due controlli nuovi: "comprimi/espandi il modulo" (D12) e "ferma/riprendi le particelle" (D7, D14).
- **Q2 (coerenza con input esistenti): sì.** Il riepilogo del modulo compresso deve concordare con i campi del modulo e con il blocco "Dati interpretati" (AC-11).
- **Q3 (stato incoerente raggiungibile): sì.** Con un modulo aperto e modificato senza "Calcola", i campi e il diagramma mostrano dati diversi.
- **Q4 (reinserimento di dati): no.** Comprimere il modulo non cancella i valori e riaprirlo non chiede nulla di nuovo.
- **Q5 (output silenziosamente errato): sì**, per due motivi. Se l'utente modifica l'ora di nascita, comprime e pensa che il diagramma sia aggiornato, vede un risultato vecchio senza accorgersene. Inoltre le particelle, essendo grafica sul diagramma, potrebbero essere lette come dato.

**Findings:**
1. *(P2)* I due controlli non sono derivabili da altri input. Il primo cambia solo la visibilità, il secondo solo la decorazione. Nessuno dei due altera calcolo o risultati: sono ortogonali. Si giustifica la presenza, ma non devono mai influenzare lo Snapshot.
2. *(P1)* Il riepilogo compresso non deve essere un testo scritto a parte: deve derivare dallo stesso record "dati applicati" che alimenta il blocco AC-11.
3. *(P3)* L'incoerenza "campi modificati ma non applicati" va resa visibile, non impedita.
4. *(P3)* Le particelle devono dichiararsi decorative e non intercettare i clic.

**Resolution:** AC-111 (riepilogo derivato dai dati applicati e con tutti i campi AC-11), AC-112 (indicatore "modifiche non applicate", dati mostrati = dati usati), AC-113 (gli errori non restano nascosti in un modulo compresso), AC-114 (comprimere non altera Snapshot né timer), AC-122 (etichetta "decorativo", fuori dallo Snapshot), AC-125 (le particelle non intercettano clic).

### Acceptance criteria
Numerazione **AC-101…AC-135** per non collidere con AC-01…AC-61 del ciclo 001. I criteri sono raggruppati in **contenuto** (cosa viene mostrato), **layout e interazione**, **rendering e tema**, **particelle**, **budget di prestazioni**, **regressione e processo**. Ognuno è osservabile e binario; i criteri del ciclo 001 elencati in AC-133 restano validi senza essere riscritti.

#### A. Contenuto (indipendente da come è disegnato)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-101 | Ogni corpo nella ruota, sia transitante sia natale (10 + 10), è identificato dal **proprio simbolo planetario** (☉ ☽ ☿ ♀ ♂ ♃ ♄ ♅ ♆ ♇). Ascendente e Medio Cielo (se l'ora è nota) sono identificati dal testo "AC" e "MC". Il DOM non contiene più elementi `.disc-num` né `.cell-num` e il testo dei marcatori e delle celle non è una cifra 1–10 (D10). | Must-have |
| AC-102 | Per ogni `data-transit-id` il simbolo del corpo transitante e quello del punto natale nella riga della tabella sono **gli stessi** del marcatore nella ruota. Ogni riga mostra simbolo e nome, come oggi per il transitante. Verificato da script su ≥ 3 istanti. | Must-have |
| AC-103 | Nella ruota esistono **tre fasce concentriche disegnate**: dall'interno, anello natale, anello dei transiti, fascia dei segni. Per ogni istante verificato, il raggio del centro di ogni marcatore natale è **minore** del raggio del centro di ogni marcatore di transito e questo è minore del raggio interno della fascia dei segni. Vale anche per i marcatori spostati per evitare sovrapposizioni. I due anelli sono visibili come cerchi tracciati, non solo impliciti (D9). | Must-have |
| AC-104 | Ogni marcatore, natale e transitante, è un **disco con il simbolo dentro** (D9). La posizione angolare corrisponde alla longitudine calcolata entro 1° (AC-49 invariato); un marcatore spostato per non sovrapporsi mantiene uno stelo alla longitudine vera (AC-59 invariato). | Must-have |
| AC-105 | Ciascuno dei 12 segni ha un colore dell'**elemento** (fuoco, terra, aria, acqua) e un'etichetta testuale "ELEMENTO · MODALITÀ" corretta (Ariete fuoco·cardinale, Toro terra·fissa, Gemelli aria·mutevole, Cancro acqua·cardinale, e così via, elemento = indice % 4, modalità = indice % 3). L'elemento non è codificato **solo** dal colore: c'è sempre il testo. | Must-have |
| AC-106 | Ogni segno mostra anche il suo **glifo** accanto al nome latino/italiano (come in `zodiaco-flusso.html`), con `U+FE0E`. Il nome testuale resta sempre presente (AC-58). | Should-have |
| AC-107 | Ogni linea d'aspetto riporta il proprio aspetto con un simbolo o un testo di **altezza resa ≥ 10 px** a 1280×720 (oggi 9 px "cong/sest…"). Gli stili restano distinguibili senza colore (AC-50 invariato). | Should-have |
| AC-108 | **Orientamento (D8, A-PO3).** Con ora nota: Ascendente a ore 9 e segni in ordine crescente in senso antiorario. Con ora sconosciuta: 0° Ariete a ore 9, stesso verso. Il verso resta lo stesso con le particelle attive. | Must-have |

#### B. Layout e interazione
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-109 | A **1280×720**, con un grafico già calcolato e `scrollY = 0`, il riquadro del diagramma (`svg.wheel`) sta **interamente** nel viewport, in altezza e in larghezza (oggi inizia a circa 640 px ed è tagliato). Misurato con `getBoundingClientRect()` e verificato anche con uno screenshot letto da un agente diverso dal Builder. | Must-have |
| AC-110 | Resta valido AC-56: a 1280×720 il diagramma e la tabella si usano senza scroll orizzontale, e AC-57 (360×640 senza scroll orizzontale; la tabella può scorrere nel suo contenitore). | Must-have |
| AC-111 | **Modulo comprimibile (D12).** Dopo il **primo calcolo riuscito** il modulo si comprime. Un controllo visibile e raggiungibile da tastiera lo riapre. Da compresso, restano visibili **tutti** i campi del blocco AC-11 (data e ora locali, fuso, offset UTC applicato, istante UTC, latitudine, longitudine), anche in forma compatta. Il riepilogo è derivato dallo stesso record "dati applicati" del blocco AC-11, non da testo a parte. Prima del primo calcolo il modulo è aperto. | Must-have |
| AC-112 | **Dati mostrati = dati usati.** Se un campo del modulo aperto viene modificato e non si preme "Calcola", la pagina mostra un **indicatore visibile** ("modifiche non applicate" o equivalente). Finché non è applicata, il riepilogo AC-11 e il diagramma continuano a riferirsi ai dati **applicati**. Dopo "Calcola" l'indicatore sparisce. Verificato su almeno 2 campi (data e luogo). | Must-have |
| AC-113 | Un errore di validazione (AC-12, AC-13, AC-14, AC-15) o un errore di calcolo **non resta mai nascosto** in un modulo compresso: in quel caso il modulo si riapre oppure il messaggio compare fuori dal modulo, in modo visibile. | Must-have |
| AC-114 | Comprimere o riaprire il modulo non altera lo Snapshot, il grafico, la selezione (AC-39) né il timer di aggiornamento (30 s): nessuna ricalcolazione, nessuna perdita di valori nei campi. | Must-have |

#### C. Rendering e tema
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-115 | **Tema scuro su tutta la pagina (D11, D15).** Lo sfondo di `body`, pannelli, modulo, campi, tabella, legenda, avviso, footer e banner (errore, verifica, stale) è scuro. Uno script enumera ogni coppia testo/sfondo e misura un contrasto ≥ **4,5:1** (WCAG AA, estende T10, nessuna coppia sotto). | Must-have |
| AC-116 | Elementi non testuali che portano significato (linee d'aspetto, contorni dei dischi, cerchi degli anelli, tratto dei settori) hanno contrasto ≥ **3:1** sul loro sfondo (WCAG 1.4.11). Gli aspetti restano distinguibili senza colore (AC-50). | Should-have |
| AC-117 | I controlli nativi (`input[type=date]`, `input[type=time]`, `select`, `checkbox`, `datalist`) sono leggibili e utilizzabili sullo sfondo scuro in **Edge e Chrome** (screenshot del modulo letto da un agente diverso dal Builder). La verifica su Firefox resta PENDING_HUMAN (T9). | Must-have |
| AC-118 | I **10 simboli planetari** e i **12 glifi dei segni**, resi **dentro l'SVG** a dimensione reale, appaiono come testo monocromatico in Edge e Chrome, non come emoji colorata e non come riquadro mancante. Controllo su un ritaglio dello screenshot (nessun pixel fuori dalla tavolozza prevista) e su `U+FE0E`. Firefox: PENDING_HUMAN (T9, NRC-H-003). **Deve essere eseguito (T7/T9 estesi) prima dello Step 7**, perché ♀ e ♂ hanno forma emoji. | Must-have |
| AC-119 | A 1280×720 l'altezza resa del simbolo planetario è ≥ **14 px**; a 360 px di larghezza ≥ **10 px** (oggi i numeri sono resi a 8 px nello spazio SVG). | Must-have |
| AC-120 | Con le particelle attive, il contrasto di ogni testo e simbolo della ruota è ≥ **4,5:1** nel caso peggiore, misurato su ≥ 20 frame campionati (minimo su tutti i frame). Il metodo di campionamento è dichiarato nello Step 9. | Should-have |

#### D. Particelle (D7, D13, D14)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-121 | Il motore delle particelle è **incorporato nel file**: nessun CDN, nessuna richiesta di rete (`performance.getEntriesByType('resource')` = 0 con le particelle attive) e CSP **non allargata** (nessun nuovo `connect-src` e nessun `script-src` oltre `'unsafe-inline'`). Resta valido `tests/browser/network_harness.html` (AC-02, D13). | Must-have |
| AC-122 | Le particelle sono dichiarate **decorative**: il canvas ha `aria-hidden="true"`, una dicitura visibile ("sfondo decorativo, non rappresenta dati" o equivalente) e **nessun dato** passa dalle particelle allo Snapshot (la ruota e la tabella, AC-54 e AC-55, restano identici con le particelle accese e spente). Aggiornamento di ruota e tabella non è ritardato dalle particelle. | Must-have |
| AC-123 | Esiste un controllo visibile e raggiungibile da tastiera per **fermare e riprendere** le particelle. Da ferme, il lavoro per frame è zero (nessun ciclo di animazione in corso; verificato contando i callback di animazione in 10 s). Lo stato non viene salvato (A-PO6, AC-18). | Must-have |
| AC-124 | Con `prefers-reduced-motion: reduce` le particelle sono **ferme all'apertura** e restano ferme finché l'utente non le avvia. | Must-have |
| AC-125 | Il layer delle particelle **non intercetta il puntatore**: clic su marcatori, linee e righe della tabella si comportano come oggi (AC-47, AC-51, `interaction_harness.html` ancora tutto PASS). | Must-have |
| AC-126 | **Verso e zone coerenti con la ruota (conseguenza 1 dello Step 1).** Il flusso delle particelle segue l'ordine reale dei segni disegnati, cioè **antiorario** (Ariete → Toro → …), a 12 angoli campione, con ora nota (Ascendente a sinistra) e con ora sconosciuta (Ariete a sinistra). La funzione "angolo → segno" usata dal motore coincide con quella dei settori della ruota. Elemento e modalità applicati a ogni zona sono quelli del segno **in quel settore**, non quelli di `zodiaco-flusso.html` ruotato in modo orario. Verificato con test su ≥ 100 frame e ≥ 12 angoli. | Must-have |
| AC-127 | **Allineamento al tema.** I colori delle particelle derivano dagli stessi colori d'elemento usati nei settori dei segni (AC-105). Nessun colore del layer è nuovo senza essere nella tavolozza dichiarata. | Nice-to-have |

#### E. Budget di prestazioni (D14; soglie = convenzioni, A-PO4)
Il baseline di confronto è `zodiaco-flusso.html` (N = 520) nello stesso browser, stesso viewport 1280×720 e stesso strumento, **misurato prima** di scrivere codice (Step 3/9). Metodo e strumento dichiarati nel record del ciclo.

| ID | Criterion | Priority |
|----|-----------|---------|
| AC-128 | **CPU.** Con le particelle in esecuzione a 1280×720, la CPU media su 60 s di `transiti.html` è ≤ **50 %** della CPU media misurata su `zodiaco-flusso.html` con lo stesso metodo. Il baseline è registrato prima dello Step 7. | Must-have |
| AC-129 | **RAM.** La memoria JS dopo **10 minuti** con le particelle in esecuzione e dopo una garbage collection è ≤ quella del baseline misurata allo stesso modo, e **non cresce** tra il minuto 2 e il minuto 10 di più di **2 MB** (nessuna perdita). | Must-have |
| AC-130 | **Scheda in background.** Con la scheda nascosta per 10 s non viene eseguito alcun lavoro di simulazione o disegno (0 callback di animazione contati); al ritorno la simulazione riprende **senza salto** (nessun frame con più di un passo di tempo normale). | Must-have |
| AC-131 | Il tempo di script per frame, misurato su ≥ 600 frame a 1280×720, ha 95° percentile ≤ **8 ms**. Il numero è una convenzione. | Should-have |
| AC-132 | L'aumento di dimensione di `transiti.html` rispetto a 212.040 B è ≤ **30 KB**. Dimensione, ed eventuale libreria con la sua licenza, riportate nel record del ciclo. | Should-have |

#### F. Regressione e processo
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-133 | **Restano validi senza modifica** (e vanno rieseguiti): AC-01…AC-05, AC-11…AC-15, AC-20, AC-35, AC-36, AC-38…AC-41, AC-47, AC-49…AC-51, AC-53…AC-55, AC-56, AC-57. In particolare: AC-02 (zero richieste), AC-03 (console pulita, anche 10 min con le particelle), AC-54 (stesso insieme di transiti nella ruota e nella tabella, stesse orbe, stesse descrizioni), AC-55 (nessuno stato intermedio). Gli Type-A NRC A-001…A-005 passano. | Must-have |
| AC-134 | **Nessun test viene perso.** Ogni test e ogni harness che oggi dipende dai numeri 1–10 (`.disc-num`, `.cell-num`, legenda "1–10") viene **sostituito** da uno che verifica lo stesso requisito sul nuovo identificativo (simbolo o `data-transit-id`); non è ammesso eliminare un'asserzione senza sostituirla. `view_harness.html` (una copia del codice) è rigenerato, non lasciato obsoleto. | Must-have |
| AC-135 | **D-004 è sostituita in modo esplicito.** Una nuova ADR registrata allo Step 10 dice "sostituisce in parte D-004" con motivazione (D9/D10 e la verifica di AC-118), e la matrice di validazione T7/T9 e l'NRC sono aggiornati con il controllo dei glifi dei pianeti dentro l'SVG. | Must-have |

**Vincolo di struttura:** AC-101 e AC-118 si applicano **insieme**. Il simbolo senza la verifica emoji non basta, e la verifica senza il simbolo non ha oggetto.

### Out of scope
- **Implementare il piano**: questo ciclo produce valutazione, specifiche e piano (Step 1). Nessuna modifica a `src/` o a `transiti.html` finché l'operatore non decide diversamente.
- **Calcolo**: nessuna modifica a effemeride, case, fusi, motore, descrizioni, orbe e aspetti.
- **Nuove funzioni**: aspetti minori, previsioni, linee temporali, nuove descrizioni (Alli), conservazione di preferenze (modulo compresso, particelle) tra una sessione e l'altra.
- **Particelle che rappresentano dati** (un flusso per pianeta, particelle sui transiti attivi): escluse da D14. Se l'operatore le volesse, sarebbe un ciclo nuovo.
- **Cambiare `zodiaco-flusso.html` o `epicycles*.html`**. Resta una sperimentazione dell'operatore, non versionata (segnalazione dello Step 1).
- **Scelta della tecnica** per le particelle (libreria incorporata o scrittura nuova senza libreria), per la disposizione esatta dei raggi, per il layout della pagina e per il metodo di misura: sono dell'Architect (Step 3).

### Question for the Architect (Step 3)
Non sono decisioni del Product Owner, sono punti che il Product Owner non può risolvere senza dettagli tecnici e che i criteri sopra rendono verificabili:
1. Come si ottiene il **baseline** di AC-128/129 con gli strumenti disponibili qui (DevTools remoto disabilitato per policy, Firefox assente): il metodo va dichiarato prima del codice.
2. Se p5 è usato solo per `noise()` e per il canvas (Step 1, conseguenza 3), serve davvero una libreria? Il peso di AC-132 è il test.
3. Come si garantisce AC-126 (verso antiorario) senza copiare il motore orario di `zodiaco-flusso.html`.
4. Come far convivere AC-109 (diagramma nel primo schermo a 1280×720) con il layout a due colonne del ciclo 001 e con l'avviso in testata.

### Verdict on the Coordinator's framing
Lo Step 1 è sufficiente per scrivere i criteri; nessun ritorno al Coordinator. Le due decisioni aperte (orientamento senza ora, budget CPU/RAM) sono chiuse come **assunzioni dichiarate** (A-PO3, A-PO4) e non come fatti.

### Next step
Step 3 — ARCHITECT, in una nuova sessione. Input: Step 1 e Step 2 di questo file, ADR `2026-11-15-cycle-001-transit-page-architecture.md` (D-003, D-004, D-008), pattern `transit-aspect-snapshot.md`. L'Architect esegue anche la checklist `protocols/ux-coherence.md` e propone il metodo di misura del baseline prima di qualsiasi codice.

## Step 3 — Architect

[ARCHITECT]: Struttura per il miglioramento UI di `transiti.html`. Nessun file di `src/` né `transiti.html` è stato modificato. Le prove stanno in `.swhouse/cycles/evidence-002/` (script e screenshot, riproducibili; vedi il suo `README.md`).

**Confidence:** High sulla struttura e sul layout; Medium sulla geometria dei marcatori (prototipo 1-D, non ancora SVG reale) e sul budget delle particelle (il prototipo ha una simulazione sostitutiva, non il motore vero).

**Assumptions:**
- **A-AR1.** Le misure valgono per **questa macchina**: Windows, Node 26.13.1, Edge 157 headless con `--disable-gpu` (rendering software). Chrome ha lo stesso motore ma **non** l'ho misurato in CPU. Firefox è assente. I valori assoluti di CPU non vanno trasferiti a un desktop con GPU: contano i confronti relativi.
- **A-AR2.** Le particelle girano a **30 fps** a passo fisso. Lo assumo accettabile perché sono decorative (D14) e lente (0,12–0,55 R/s in `zodiaco-flusso.html`). Se l'operatore le vuole a 60 fps il budget va rimisurato.
- **A-AR3.** La ruota ha una **sola geometria** (viewBox 640, nessun ramo "compatto") per non introdurre un ridimensionamento che il Snapshot non conosce. Il vincolo che la impone è AC-119 a 360 px (vedi sotto).
- **A-AR4.** Le etichette `[MISURATO]` sono dati che ho prodotto qui. `[LETTO]` è lettura del codice, `[STIMATO]` è un'inferenza non misurata.

### Evidenza raccolta (risposte alle 4 domande del Product Owner)

**Q1 — Baseline CPU/RAM con gli strumenti disponibili.** Il DevTools remoto è disabilitato, ma serve altro. Metodo: scaricare p5 una sola volta in locale (solo per misurare, nulla entra nel prodotto), strumentare una **copia** di `zodiaco-flusso.html`, avviare Edge headless con profilo isolato e sommare `TotalProcessorTime` di tutti i processi del profilo su una finestra dopo il warm-up (`measure-cpu.ps1`, `make-baseline.ps1`). L'heap si legge con `performance.memory` più `gc()` forzato (`--js-flags=--expose-gc`).

| Misura (baseline `zodiaco-flusso.html`, 1280×720, N=520) | Valore |
|---|---|
| CPU, 4 run indipendenti | 159 %, 137 %, 134 %, 143 % di un core (mediana ≈ 140 %) `[MISURATO]` |
| Tempo di `draw()` per frame | p50 9,3–10,9 ms, p95 12,7–17,8 ms, max 36–53 ms `[MISURATO]` |
| Costo di `step()` | 4,3–4,6 ms/frame con **1,9 sotto-passi per frame** e ≈ 550 legami `[MISURATO]` |
| Heap dopo GC forzato | 3,78 → 3,85 MB in 43 s (stabile); prima del GC 4,1–7,6 MB `[MISURATO]` |
| Dimensione di p5 1.9.4 | 1.034.532 B `[MISURATO]` |

Dove va il costo (singoli run, ordine di grandezza): togliere sfondo e guide statiche non cambia nulla (138 %); togliere i legami O(N²) porta a 111 % e dimezza il tempo di `draw()` (p50 5,2 ms); N=260 dà 114 %. Il **pavimento** del metodo è alto: una pagina vuota in Edge headless costa 24 %, un canvas ripulito a 60 fps 79 %. Quindi il rapporto tra CPU totali è poco discriminante e il rumore tra run è di 15–25 punti.

**Q2 — Serve p5?** **No.** p5 pesa 1.034.532 B, cioè **34 volte** il tetto di AC-132 (30 KB). Dal sorgente `[LETTO]` `zodiaco-flusso.html` usa p5 solo per `createCanvas`, `noise()` (una chiamata per particella, solo per il tremolio `wob`), `text/fill/textFont` (etichette, che nella ruota sono già SVG) e `deltaTime`. Tutto si sostituisce con Canvas 2D nativo e un somma di due seni al posto di `noise()`. Nessuna libreria, nessuna licenza da dichiarare.

**Q3 — Come garantire AC-126 (verso antiorario).** Il motore delle particelle **non copia** la geometria di `zodiaco-flusso.html`: lavora in coordinate della ruota (`θ` come in `view.polar`, `y` capovolta) e ricava il segno da **una sola funzione condivisa** `V.lonAtTheta(θ, rot)`, l'inverso esatto di `thetaFor`. Elemento e modalità del settore vengono dagli stessi campi di `D.SIGNS` che disegnano i settori (vedi componente C1). Il test confronta, a 12 angoli e con e senza ora, il segno del motore con quello disegnato.

**Q4 — Layout a 1280×720.** Misurato sull'attuale `transiti.html` `[MISURATO]`: testata 188 px (in modalità verifica; 50 px sono l'avviso e 28 il titolo), modulo da 196 a 689 px (form 239 px + blocco "Dati interpretati" 146 px), colonna del diagramma che parte a 719 px, `svg.wheel` da 762 a 1345 px. Quindi il diagramma sta **fuori** dal primo schermo per 625 px. Con il modulo compresso a una riga di riepilogo e spostato nella colonna destra, il diagramma parte a circa 140 px e ha 580 px disponibili: ci sta (vedi Approccio A).

**Altre prove prodotte** `[MISURATO]`:
- **Glifi dentro l'SVG, Edge 157** (screenshot `glyph-edge157-nolcd.png`, letto da me a occhio e con rilevatore). **Senza** `U+FE0E` e con font generico i **12 segni** escono come **emoji viola**; i pianeti, compresi ♀ ♂, escono come testo. Con `U+FE0E` e/o con la pila `.glyph` (`Segoe UI Symbol` per primo, `font-variant-emoji: text`) tutti e 22 i simboli sono testo monocromatico. Con la sola `U+FE0E` ma font generico ♀ ♂ escono con un tratto più sottile (altro font): la pila `.glyph` serve comunque. Il timore dello Step 1 su ♀/♂ **non si manifesta in Edge**; resta aperto per Firefox.
- **Errore mio corretto in corsa:** il primo rilevatore di emoji dava falsi positivi (PNG letto a 4 byte per pixel invece di 3, bordi colorati dall'antialiasing LCD). Il risultato valido è quello senza LCD; il primo è conservato come `glyph-edge157-first-run.png` con la spiegazione nel README.
- **Controlli nativi scuri** (`dark.png`): con `color-scheme: dark` e sfondo esplicito, `date`, `time`, `select`, `checkbox`, `number`, `datalist` sono leggibili in Edge. Chrome non testato separatamente.
- **RAM:** il timore che il solo motore astronomico superasse il baseline era infondato: `transiti.html` ha oggi **1,72–1,74 MB** dopo GC (solo motore 1,8 MB prima del GC) contro 3,8 MB del baseline; un prototipo canvas con 260 particelle sta a 1,0–1,1 MB. Margine di circa 1 MB, non largo.
- **Costo del livello particelle sulla pagina reale** (3 run ciascuno, CPU totale): pagina senza livello 9–34 % (mediana 17 %); canvas **fuori** da `wheelHost` 19–23 %; particelle come nodi SVG dentro la ruota 30–38 %. Cioè **≈ +5 punti** contro **≈ +14 punti**. Prototipo canvas isolato (260 particelle, 30 fps, 600×600): 46–59 % totale, p95 5,2–5,5 ms (con simulazione sostitutiva, quindi limite inferiore).
- **Contrasto delle particelle su fondo scuro** (testo `#e6e9f2` su fondo `#05060c`): alpha massima che mantiene 4,5:1: fuoco 74 %, terra 72 %, aria 45 %, acqua 86 %, bianco (il lampo di `zodiaco-flusso.html`) **39 %**. Il lampo bianco quindi non è ammissibile sopra i testi; con alpha ≤ 0,30 e senza lampo il minimo è rispettato per una particella singola.
- **Colori d'elemento su pannello `#0b0e17`:** fuoco 5,76:1, terra 6,02:1, aria 14,79:1, **acqua 4,47:1** (sotto 4,5 come testo, sopra 3 come tratto). Per il testo l'acqua va schiarita a `rgb(89,132,255)` (5,66:1 sul pannello, 4,74:1 sul riempimento del settore all'18 %). Gli altri tre restano come in `zodiaco-flusso.html` (≥ 4,77:1 sul riempimento).
- **Geometria dei marcatori** (`geo.mjs`, `stress.mjs`, `spread.mjs`, `f1962.mjs`). Con la regola attuale a corsie (cap 4, disco 24) il caso peggiore su istanti casuali 1950–2075 è un **overflow natale dello 0,6 %** e, in una configurazione a 3 corsie, del **7,7 %**. Ma con uno **stellium** (6–10 corpi in 12–30°) l'overflow arriva al 100 % già con 4–5 corsie: non è un caso patologico, accade nella carta reale di esempio (5 feb 1962: 8 corpi su 10 in 99,7°, e 1 corpo non entra nelle 3 corsie transito, 2 nelle 3 natali). Una regola **a 3 corsie più distribuzione angolare** (cluster centrati sul loro baricentro, minimo scarto angolare) elimina tutti gli overlap nel mio prototipo: spostamento massimo dalla longitudine vera **≤ 8°** sull'anello dei transiti e **≤ 20°** su quello natale (disco 30) nel caso peggiore, con stelo sulla longitudine vera.

### UX Coherence Check
**Applies:** Yes

**Trigger:** Q1 (nuovi controlli: comprimi/espandi modulo, ferma/riprendi particelle), Q2 (riepilogo compresso vs campi e blocco AC-11), Q3 (campi modificati ma non applicati), Q5 (risultato vecchio non visto; particelle lette come dato). Q4: no.

**Findings:**
1. *(P2, Q1)* Lo stato "compresso" è **derivabile**: predefinito = "esiste un calcolo riuscito"; resta solo l'override dell'utente per modificare. Il toggle delle particelle è **indipendente** (accessibilità, AC-123): non derivabile da altro.
2. *(P1, Q2)* Se il riepilogo è un secondo blocco di testo, può divergere dal blocco AC-11. Va evitato per costruzione, non per test.
3. *(P3, Q3)* "Modificato ma non applicato" è raggiungibile. Il Product Owner l'ha già reso AC-112; manca **come si rileva**: se è un flag aggiornato da eventi, può restare sbagliato.
4. *(P3, Q5, trovato leggendo `app.js` righe 532–538)* **Difetto esistente, finora innocuo e ora grave:** "Cancella dati salvati" azzera `state.natal` e nasconde `#interpreted`, ma **lascia ruota e tabella con l'ultimo grafico**. Con il modulo compresso il riepilogo sparisce e il grafico resta mostrato senza dati che lo giustifichino: output silenziosamente scollegato dall'input (P3).
5. *(P3, Q5)* Il Snapshot si ricostruisce a ogni clic di selezione, non solo ogni 30 s (`selectTransit` → `renderSnapshot`). Qualunque cosa viva dentro `#wheelHost` viene distrutta a ogni clic.

**Resolution:**
- (1) Un solo stato `state.formOpen`: `false` dopo il primo calcolo riuscito o al caricamento con dati salvati validi; `true` altrimenti; il pulsante lo inverte. Non è salvato (A-PO6).
- (2) **Un solo blocco** `#interpreted`, sempre visibile, che con il modulo chiuso prende la forma compatta (stessa funzione, stessa `dl`, solo classe CSS diversa). Non esiste un secondo testo che possa divergere. Il record "dati applicati" è `state.applied`, scritto in un solo punto (`computeFromBirth`), e alimenta il blocco, la persistenza e l'indicatore.
- (3) `dirty` **non è un flag**: è una **funzione pura** `serialize(readFormRaw()) !== state.applied.key`, ricalcolata a ogni `input`/`change`. Non può restare sbagliata perché non ha stato. L'indicatore sta nella riga di riepilogo, quindi è visibile anche a modulo chiuso; il pulsante di calcolo resta l'unico modo di applicare.
- (4) Nuovo requisito, vedi "Punti da riportare allo Step 2": dopo la cancellazione, ruota e tabella tornano allo stato vuoto con il messaggio esistente, il modulo si apre e `#interpreted` sparisce.
- (5) Il livello particelle vive **fuori** da `#wheelHost` e fuori dal Snapshot (componente C4): non viene mai distrutto dallo scambio e non può contraddirlo per costruzione.

### Problem decomposition
Quattro componenti nuovi o modificati, con direzione delle dipendenze `D → V → Fx → App`; il Snapshot (L0–L4) **non cambia**.

| # | Componente | File | Responsabilità | Interfaccia |
|---|---|---|---|---|
| C1 | Dati zodiaco (L0) | `src/data.js` | Unica fonte di elemento, modalità e colore per segno. Rimuove `num` (D10). | `SIGNS[i].element = i % 4`, `.mode = i % 3`; `ELEMENTS[4] = {key,label,rgb,ink}`; `MODES[3]` |
| C2 | Vista (L5) | `src/view.js`, `src/page.css` | Tre fasce disegnate (segni / transiti / natali), marcatori disco + simbolo, settori con colore d'elemento e testo "ELEMENTO · MODALITÀ", tabella con gli stessi simboli, tema tramite variabili CSS | `renderWheel(snap, sel)` e `renderTable` invariati nella firma; **nuovi export** `rotOf(snap)`, `lonAtTheta(θ, rot)`, `GEOM` (raggi) |
| C3 | Livello particelle (nuovo) | `src/fx.js`, aggiunto a `JS_ORDER` dopo `view.js` | Canvas 2D decorativo, nessuna libreria, passo fisso 30 fps, fermo se nascosto/ridotto/pausa. **Non legge il Snapshot.** | `Astr.fx = { start(canvas), setRot(deg), setRunning(b), isRunning(), frames() }` |
| C4 | Guscio (L6) | `src/app.js`, `src/page.template.html` | Layout, modulo comprimibile, `state.applied`, `dirty` funzionale, toggle particelle, cancellazione coerente | invariato verso il nucleo |

Il canvas sta in un contenitore **fratello** di `#wheelHost`: `<div class="wheel-stage"><canvas id="fx" aria-hidden="true"></canvas><div id="wheelHost" class="wheel-wrap"></div></div>`. Oggi `wheelHost` **è** `.wheel-wrap`: va separato.

**Vincoli che scartano alcune strutture** (dal registro del ciclo 001 e dal codice):
- *D-003/AC-55:* un solo Snapshot, scambio sincrono di ruota e tabella. Il livello particelle non partecipa e non ritarda.
- *D-004 sostituita in parte* da D9/D10 (AC-135). I glifi planetari entrano nell'SVG **solo** con la pila `.glyph` più `U+FE0E`, e AC-118 diventa test eseguito prima dello Step 7.
- *`errors/2026-11-15-cycle-001-builder-defects.md`:* testare **tutti** i percorsi di input; qui sono quattro (lista, manuale, ora sconosciuta, dati salvati) per ogni nuova funzione del modulo.
- *Pattern `transit-aspect-snapshot.md`:* NaN → errore visibile; lo scambio resta atomico.

**Stato dei test (AC-134)** `[LETTO]`: nessun test in `tests/*.test.mjs` né `interaction_harness.html` dipende da `.disc-num`, `.cell-num` o dal numero come testo; `.disc-num`/`.cell-num` compaiono solo in `src/view.js`, `src/page.css` e nel file **generato** `view_harness.html`. Il test AC-49 in `make_view_harness.mjs` legge `circle cx/cy` e il centro (320,320): con la distribuzione angolare il disco **non** sta più alla longitudine vera, quindi quel test va **riscritto** sull'estremo interno dello stelo (che resta alla longitudine vera), non cancellato.

### Approach A — Livello canvas fuori dal Snapshot, ruota SVG a tre fasce, modulo nella colonna destra

**Ruota (C2).** viewBox 640 invariato, centro (320,320). Raggi di partenza, da validare con T7 allo Step 9:

| Elemento | Raggio |
|---|---|
| Fascia dei segni | 246 – 300 (testo: glifo 18, nome 11, "ELEMENTO · MODALITÀ" 9 unità) |
| Anello transiti | corsie con centro a 229, 199, 169 (3 corsie, disco Ø 30, bordo esterno 244, interno 154) |
| Cerchio separatore | 152 (tracciato) |
| Anello natali | corsie con centro a 135, 105, 75 (bordo interno 60) |
| Numeri case / cuspidi | numeri a r 44, cuspidi da r 60 |

Perché **una sola** geometria con disco Ø 30 e simbolo di 20 unità: AC-119 chiede ≥ 10 px a 360 px, dove la scala è ≈ 0,52 (20 × 0,52 = 10,4 px); a 1280×720 la scala è ≈ 0,875 e il simbolo risulta 17,5 px (≥ 14). Un disco più piccolo non passerebbe a 360 px.

**Collocamento:** tre corsie per anello con distribuzione angolare (stelo sulla longitudine vera, AC-104) al posto delle 4 corsie attuali; il numero di marcatori che non entra è 0 nei casi misurati. I segni usano `el-0…el-3` come classi CSS; colori in `D.ELEMENTS` e **un test statico** confronta i valori CSS con `D.ELEMENTS`, così palette di settori e particelle (AC-127) non possono divergere.

**Layout (C4).** A ≥ 1000 px due colonne: **sinistra = ruota** (quadrata, `max-height: calc(100vh − 150px)` espresso solo in CSS, nessun ciclo JS di layout), **destra = riepilogo/modulo + tabella**. Il blocco `#col-input` non occupa più l'intera larghezza. Sotto 1000 px: testata, riepilogo, ruota, tabella in colonna. Prima del primo calcolo il modulo aperto sta nella colonna destra e la ruota mostra lo stato vuoto esistente. La testata mantiene titolo e avviso (AC-05) in una riga ciascuno; i banner di errore e di verifica restano in testata e **spingono la ruota giù**: AC-109 vale nello stato normale, non in modalità verifica (da dichiarare).

**Particelle (C3).** Una corona coincidente con la fascia dei segni (r 246–300). Per ogni particella: angolo `θ`, scarto radiale, fase; la velocità e il colore dipendono dall'elemento del segno in quel punto, la larghezza dalla modalità (tabelle `ELEM`/`MODE` di `zodiaco-flusso.html`, ridotte). Si muove verso `θ` crescente = **antiorario sullo schermo**. Dettagli di costo vincolanti: N = 260; **passo fisso, un solo passo per frame** (niente sotto-passi da `deltaTime`); legami (se mantenuti) con **griglia spaziale**, mai O(N²), altrimenti omessi; colori **precalcolati** per elemento e disegno **raggruppato per colore** (un percorso per elemento, niente stringa `rgba()` per particella); posizioni in unità normalizzate e mappate in pixel al disegno, così il ridimensionamento **non reinizializza** nulla; `devicePixelRatio` limitato a 2; alpha ≤ 0,30, nessun lampo bianco. Si ferma con `cancelAnimationFrame` se: scheda nascosta (`visibilitychange`), `prefers-reduced-motion: reduce` all'avvio, pausa dell'utente. Da fermo, **zero** callback.

**Orientamento delle particelle.** `Fx.setRot(V.rotOf(snap))` viene chiamato in `renderSnapshot`; `rotOf` è la **stessa** espressione che oggi sta dentro `renderWheel` (`snap.houses ? snap.houses.asc : 0`), quindi c'è una sola definizione. `rot` cambia solo a un nuovo calcolo, mai al tick.

**Tema scuro (C2).** Variabili CSS al posto dei **48 colori letterali** fuori da `:root` `[MISURATO]`. `color-scheme: dark` più sfondi espliciti per i controlli. La palette degli aspetti va **ripensata**: i colori attuali (es. `#a11212`) sono pensati per fondo chiaro e, in base alla luminanza, quasi certamente scendono sotto 3:1 su `#0b0e17` `[STIMATO, non misurato]`: Step 7 li rimisura con lo script T10 esteso.

**Trade-offs:**
- (+) Il livello non partecipa al Snapshot: AC-122 e AC-55 sono veri **per costruzione**, non per test. Nessun nodo da ricostruire a ogni clic.
- (+) Costo misurato basso: ≈ +5 punti di CPU sulla pagina reale; nessuna libreria; peso stimato 18–22 KB `[STIMATO: fx ≈ 5–7 KB, view ≈ +6, css ≈ +3, app ≈ +4]`, sotto il tetto di 30 KB.
- (+) Il layout porta il diagramma nel primo schermo (580 px disponibili contro 583 oggi: ci sta con una riduzione di scala di circa il 4 %).
- (−) Due superfici da allineare (canvas e SVG): serve una regola di dimensione unica (stesso lato in CSS) e un test di allineamento.
- (−) Cambia il layout del ciclo 001 (modulo non più a tutta larghezza): `interaction_harness.html` (AC-57 a 360 px) va rieseguito.
- (−) La distribuzione angolare sposta i marcatori fino a 20° dalla longitudine vera nei casi estremi: l'informazione resta nello stelo e nella tabella, ma è una perdita di leggibilità da dichiarare.

### Approach B — Particelle come nodi SVG dentro il frammento della ruota

**Struttura.** Un gruppo `<g aria-hidden pointer-events="none">` con 260 `<circle>` inserito all'inizio di `svg.wheel`, aggiornato da un ciclo `requestAnimationFrame`. Una sola superficie di disegno, nessun allineamento canvas/SVG, scala automatica con il viewBox. Il resto della struttura (tre fasce, marcatori, layout, tema) è identico ad A.

**Trade-offs:**
- (+) Nessun allineamento da gestire; la geometria è per definizione quella della ruota.
- (−) **Costo misurato:** ≈ +14 punti di CPU sulla pagina reale contro ≈ +5 per il canvas (30–38 % contro 19–23 %, 3 run ciascuno); il prototipo isolato a 260 nodi costa 52–65 % contro 46–59 %.
- (−) **Vive nel frammento che viene sostituito** a ogni tick *e a ogni clic di selezione* (`replaceChildren`): per sopravvivere bisogna tenere lo stato fuori e reinserire 260 nodi a ogni scambio, il che **tocca lo scambio atomico di AC-55** e rende AC-122 vero solo per test.
- (−) L'invarianza "ruota = tabella" richiede ora di dimostrare che i nodi decorativi non finiscono tra gli `id` confrontati.

**Variante C (scartata senza prototipo):** disegnare tutta la ruota in canvas. Perde le caratteristiche misurabili in DOM su cui poggiano T7, AC-49, AC-59, AC-118 (glifi *dentro l'SVG*) e il bersaglio di clic per elemento (D-004 aveva già scelto SVG, "Canvas rendering" nella tabella delle alternative scartate).

### Recommendation
**Approccio A.** Motivi, tutti su evidenza: (1) il costo è meno della metà di B (+5 contro +14 punti) e il confronto è stato fatto sulla pagina vera; (2) separa **per costruzione** il livello decorativo dal Snapshot, mentre B lo vincola a un frammento distrutto a ogni clic; (3) non importa p5 (34 volte il tetto) e usa solo Canvas 2D nativo; (4) mantiene intatti i punti su cui poggiano le verifiche del ciclo 001 (SVG misurabile, `data-transit-id`, scambio atomico).

Il rischio principale non è nel livello ma nella **geometria dei marcatori** (3 corsie più distribuzione angolare): è un prototipo 1-D, non ancora provato con linee d'aspetto e cuspidi. Va fermato presto e messo allo Step 4 come punto da provare con alternative diverse.

### Soglie del Product Owner contestate con evidenza (A-PO4: valgono fino allo Step 7)
| Criterio | Esito | Motivo |
|---|---|---|
| **AC-128** (CPU ≤ 50 % del baseline) | **Da riformulare, non da abbassare.** | Il baseline è ≈ 140 % di un core (134–159 %), quindi il tetto è ≈ 70 %. Il pavimento del metodo (24 %) e il rumore (15–25 punti) lo rendono poco discriminante: lo passerebbe anche B. Proposta: **mantenerlo** e **aggiungere** "costo netto del livello ≤ 15 punti di un core", misurando la stessa pagina con e senza particelle, mediana di ≥ 3 run da 60 s. Il 15 è una convenzione: A misura ≈ +5, B ≈ +14. |
| **AC-129** (RAM ≤ baseline) | **Confermato, margine ≈ 1 MB.** | Baseline 3,8 MB dopo GC; pagina 1,7 MB; prototipo 1,0–1,1 MB ⇒ ≈ 2,8 MB previsti `[STIMATO]`. Il baseline di **10 minuti non è misurato** (solo 43 s): lo Step 9 deve misurarlo con lo stesso metodo. |
| **AC-130** (scheda nascosta) | **Verificabile solo in parte in automatico.** | In headless non posso nascondere davvero una scheda: posso solo simulare `visibilitychange` con stub e contare `Fx.frames()` in 10 s. Prova il nostro gestore, non il comportamento del browser. Da affiancare a una voce Type-H. |
| **AC-131** (p95 ≤ 8 ms) | **Plausibile, non provato.** | Baseline p95 12,7–17,8 ms su `draw()`. Il prototipo (simulazione sostitutiva) dà 5,2–5,5 ms. Il motore vero non esiste ancora. |
| **AC-132** (≤ 30 KB) | **Confermato.** | p5 è escluso; stima 18–22 KB `[STIMATO]`, da misurare allo Step 9 con `git diff --stat` e `build.mjs`. |

### Punti da riportare allo Step 2 (non li decido io)
1. **Nuovo AC (difetto trovato in UX Coherence, finding 4):** dopo "Cancella dati salvati" ruota e tabella tornano allo stato vuoto, il modulo si apre, `#interpreted` sparisce; mai un grafico senza dati visibili che lo giustifichino. Priorità proposta: Must-have.
2. **AC-109 e modalità verifica:** il banner di verifica spinge la testata a 188 px; dichiarare che AC-109 vale nello stato normale.
3. **AC-120:** specificare che il lampo bianco di `zodiaco-flusso.html` **non** è ammesso e che l'alpha massima è 0,30 (vedi misura dei contrasti).
4. **AC-107:** a 0,875 di scala 12 unità rendono 10,5 px; resta soddisfatto solo se l'etichetta d'aspetto ha ≥ 12 unità.
5. **AC-118 prima dello Step 7:** il test dei glifi dentro l'SVG è **già fatto per Edge** (vedi sopra) ma va rifatto sul codice vero e **da un agente diverso dal Builder**; Firefox resta PENDING_HUMAN.
6. **Legenda:** con i simboli nella ruota la riga "1–10" e l'elenco dei corpi diventano ridondanti; decidere se tenere solo aspetti ed elementi.

### Rischi e prova richiesta per ognuno (per gli Step 5–6 e 9)
| Rischio | Dove | Prova |
|---|---|---|
| Overlap o disco fuori fascia in carte con stellium | geometria C2 | Test su ≥ 3000 istanti 1950–2075 **più** 3 stellium sintetici (12/20/30°), 0 overlap (AC-59), nessun disco oltre i raggi di anello (AC-103) |
| Canvas e SVG non allineati | C2/C3 | Test: lato del canvas = lato dell'SVG a 3 larghezze (1280, 1000, 360) |
| Verso o zona sbagliati (AC-126) | C3 | 12 angoli × ≥ 100 frame: segno del motore = segno disegnato, con e senza ora |
| Livello distrutto da uno scambio | C3 | Il canvas è fuori da `#wheelHost`; test: `isConnected` dopo 3 tick e 3 clic |
| Perdita di test | AC-134 | Tabella "asserzione vecchia → asserzione nuova" prima di cancellare un test; AC-49 riscritto sullo stelo |
| `dirty` incoerente | C4 | Test su 4 percorsi di input (lista, manuale, ora sconosciuta, salvati), con modifica di data e di luogo |
| Errore nascosto a modulo chiuso | C4 | AC-113 su 3 errori (data, ora, fuso) |
| Pavimento di misura troppo alto | metodo | ≥ 3 run, mediana, e sempre la stessa pagina con livello spento come riferimento |

### Limiti dell'evidenza
- Un solo browser (Edge 157), rendering software, una sola macchina; Chrome e Firefox non misurati in CPU. Il baseline di RAM copre 43 s, non 10 minuti.
- Il prototipo di distribuzione angolare è 1-D e non include linee d'aspetto né cuspidi.
- I prototipi di CPU usano una simulazione sostitutiva: sono **limiti inferiori**.
- Ho scaricato p5 una volta da CDN per misurare il baseline; è solo nella cartella temporanea, non nel repo né nel prodotto.

### Tracce nel repo
Creata `.swhouse/cycles/evidence-002/` (21 file: script `.mjs`/`.ps1`, prototipi `.html`, screenshot). Non fa parte della struttura prevista dal framework (`schemas/swhouse-structure.md` non definisce cartelle di prove): da archiviare con il ciclo allo Step 10 o da spostare in `memory/validation/`. Non ho eseguito commit.

### Next step
Step 4 — EXPLORER, in una nuova sessione. Input: Step 1–3 di questo file. Le alternative devono partire da un **primo principio diverso** (non da varianti dello stesso layout): in particolare (a) la **geometria dei marcatori** (rendere la distribuzione angolare e le corsie un'alternativa radicale, es. tutti sulla stessa corona con linee-guida), (b) come lo **zodiaco** possa portare elemento e modalità senza testo lungo nella fascia, (c) un'idea per le **associazioni** pianeta→punto natale che non siano linee attraverso il centro. Il Coordinator ricordi la nota di diversità cognitiva dello Step 1: lo Step 3 e lo Step 4 girano sullo stesso modello.

## Step 4 — Explorer

[EXPLORER]: Alternative divergenti per il miglioramento UI di `transiti.html`. Ho letto Step 1–3, il pattern `transit-aspect-snapshot.md` e le risposte D7–D15. Non ho modificato `src/` né `transiti.html`. Non valuto la fattibilità (è lavoro dello Scientist) e non ottimizzo (Optimizer).

**Confidence:** N/A (fase divergente: la fattibilità non è valutata qui)
**Assumptions:** none required

**Tecniche usate:** Provocazione (PO), Challenge, Analogie (immunologia, araldica), Random Entry. Le alternative 1 e 3 partono da un **primo principio diverso** da quello dello Step 3 (vedi in fondo).

### Alternative 1 — Il nastro srotolato (la posizione non mente mai)
**Technique:** Provocazione (PO: "la ruota è sbagliata: è rotonda solo perché lo zodiaco si chiude") + Challenge ("perché i marcatori devono stare su un cerchio?").
**Idea:** I 360° si srotolano in una fascia orizzontale che parte dall'Ascendente (D8: Asc a sinistra) e prosegue in ordine crescente. Righe, dall'alto: segni, transiti, natali. I marcatori si trovano **sempre** alla loro longitudine vera. Una sovrapposizione si risolve impilando verticalmente, mai spostando in angolo: lo spazio verticale è quasi illimitato, quello angolare no. Gli aspetti non sono linee ma **ombre**: ogni transito proietta sulla riga natale piccole tacche a ±60°, ±90°, ±120° e 180° dalla sua posizione. Un natale che cade in una tacca si accende e porta il glifo dell'aspetto. Una congiunzione è un allineamento verticale. Su schermo stretto la fascia si piega in due righe da 180°.
**Why it is worth considering:** elimina insieme la distribuzione angolare (fino a 20° di scarto nei casi estremi, Step 3) e le linee d'aspetto, i due punti che lo Step 3 stesso indica come più rischiosi.

### Alternative 2 — Docking: l'associazione si legge dove sta il transito
**Technique:** Analogia (immunologia: un recettore si lega a un ligando solo se la forma combacia; chimica: legami sul bordo di una molecola) + Challenge ("perché un'associazione deve essere una linea?").
**Idea:** Nessuna linea d'aspetto di default. Ogni disco di transito con un aspetto attivo porta attaccati, sul lato rivolto al centro, uno o più **chip** piccoli: simbolo del punto natale + glifo dell'aspetto (☌ □ △ ☍ ⚹). Lo spessore del collegamento col disco indica la strettezza dell'orb. Il disco natale mostra un anello "agganciato" se ha almeno un transito. Un clic o un passaggio del puntatore su un chip disegna **solo la linea di quel legame**: al massimo una, non N. Il centro del grafico resta vuoto.
**Why it is worth considering:** la domanda "cosa sta toccando questo pianeta?" trova risposta guardando il pianeta stesso, senza inseguire linee attraverso il centro.

### Alternative 3 — Il bersaglio: il raggio vale l'orb
**Technique:** Provocazione (PO: "la distanza dal centro ha un significato") + Challenge ("perché le corsie sono solo un trucco per non sovrapporre?").
**Idea:** L'angolo resta la longitudine vera. Cambia il significato del **raggio** nell'anello dei transiti: più l'orb è piccolo, più il disco sta vicino al cerchio natale (orb 0 = a contatto, orb massimo = bordo esterno). I transiti senza aspetto attivo stanno su un binario esterno neutro, "senza legame". Le corsie smettono di essere un artificio: diventano una **misura**. Ruota e tabella dicono la stessa cosa, perché la tabella è già ordinata per orb.
**Why it is worth considering:** una sola occhiata risponde a "cosa è forte adesso?", e il raggio, oggi senza significato, porta un dato vero.

### Alternative 4 — Zodiaco araldico: tratteggio per l'elemento, forma del bordo per la modalità
**Technique:** Random Entry (araldica: nelle stampe in bianco e nero i colori si indicano con tratteggi convenzionali, sistema di Petra Sancta, 1638) + Analogia.
**Idea:** L'**elemento** è un tratteggio sopra il colore (fuoco: linee verticali, terra: puntini, aria: trattini orizzontali, acqua: onde). La **modalità** è la forma del confine tra segni (cardinale: punta a freccia all'ingresso del settore, fisso: blocco con bordo diritto, mutevole: bordo biforcuto a coda di rondine). La fascia mostra solo glifo e nome. La chiave sta in **una** legenda di 7 simboli (4 tratteggi e 3 bordi) invece di "FUOCO · CARDINALE" a 9 unità su ogni settore. Le particelle decorative possono ripetere la stessa grammatica (scie verticali nel fuoco, ondulate nell'acqua), così la fascia si impara guardandola.
**Why it is worth considering:** l'informazione sopravvive senza colore e in stampa, e la fascia dei segni si libera dal testo più piccolo della pagina.

### Alternative 5 — Il centro è il cruscotto (il modulo vive dentro la ruota)
**Technique:** Provocazione (PO: "il modulo dei dati non esiste fuori dal grafico") + Lateral Thinking.
**Idea:** Se le linee non attraversano il centro (Alternativa 2), il disco più interno è libero. Ospita il riepilogo dei dati applicati, l'istante UTC e l'indicatore "modifiche non applicate", e un pulsante che apre il modulo come pannello a scomparsa. La pagina diventa una **colonna unica**: ruota a tutta larghezza nel primo schermo, tabella sotto. Non serve più il layout a due colonne e il modulo non compete con la tabella per lo spazio.
**Why it is worth considering:** il centro è l'unico spazio che la ruota non usa, e AC-109 smette di dipendere da una colonna laterale.

### Challenge to Architect's recommendation
Lo Step 3 dà per scontate quattro cose. Tolte, emergono le alternative sopra.
1. **"Un marcatore sta sull'anello alla sua longitudine, e lo spostamento è un costo da accettare" (fino a 20° di scarto).** Senza questa premessa: si impila (Alt. 1) oppure si usa il raggio come misura (Alt. 3). La posizione resterebbe sempre vera.
2. **"Associazione = linea d'aspetto."** Senza di essa (Alt. 2) l'associazione diventa prossimità, e il centro è libero.
3. **"Le informazioni sui segni vanno scritte nella fascia."** Senza di essa (Alt. 4) bastano un tratteggio e una forma, e la fascia resta con soli glifo e nome.
4. **"Ruota e modulo sono due cose in competizione per lo schermo."** Senza di essa (Alt. 5) il layout a due colonne e `max-height: calc(100vh − 150px)` non servono.

### Note per il Critic (fatti rilevati, non valutazioni)
- **Compatibilità:** le Alt. 2, 3 e 4 sono ortogonali tra loro e all'Approccio A. Si possono innestare sul suo scheletro (SVG a tre fasce, livello canvas fuori dal Snapshot) senza toccarlo. Le Alt. 1 e 5 sostituiscono invece parte della struttura.
- **Tensioni con decisioni già prese dall'operatore (da verificare, non da risolvere qui):** l'Alt. 1 si discosta da D9 ("anelli concentrici disegnati"). L'Alt. 3 mantiene l'ordine natali < transiti < segni (AC-103) ma cambia il significato del raggio. L'Alt. 2 introduce simboli più piccoli di 14 px (AC-119). L'Alt. 4 non scrive "ELEMENTO · MODALITÀ" sui settori (AC-105, che oggi lo richiede come testo). L'Alt. 5 non mostra nel centro tutti i campi di AC-111.
- **Nota di diversità cognitiva (Step 1):** Step 3 e Step 4 girano sullo stesso modello. Per ridurre il rischio ho cercato premesse dello Step 3 da negare invece di varianti della sua ruota (vedi Challenge). Non posso provare di avere raggiunto indipendenza: il Critic controlli se due delle cinque alternative sono in realtà ritocchi di geometria.
- **Primo principio diverso (richiesto dal protocollo):** l'Alt. 1 parte da "la rappresentazione deve conservare la posizione vera", l'Alt. 3 da "il diagramma deve rispondere a *quanto è forte ora*", mentre lo Step 3 parte da "la ruota è una mappa da rendere leggibile".

### Next step
Step 5 — CRITIC, in una nuova sessione. Input: Step 1–4 di questo file. Il Critic valuta le Approcci A e B (Step 3) e le Alt. 1–5 (Step 4), ordina per rischio e dichiara quali sono inaccettabili. Punti da trattare in modo esplicito: la tensione D9/AC-119/AC-105 sopra elencata, e la geometria dei marcatori (3 corsie più distribuzione angolare contro Alt. 1 e 3) come rischio principale indicato dallo Step 3.

## Step 5 — Critic

[CRITIC]: Analisi dei punti deboli di Approccio A e B (Step 3) e delle Alt. 1–5 (Step 4). Ho letto Step 1–4, `src/view.js`, `src/app.js`, `src/page.css`, `src/page.template.html`, `memory/errors/2026-11-15-cycle-001-builder-defects.md` e `.swhouse/cycles/evidence-002/`. Non ho modificato `src/` né `transiti.html`. Ho rieseguito alcune misure dello Step 3 e ne ho fatte di nuove; i file sono in `.swhouse/cycles/evidence-002/step5-*` (7 file, vedi "Tracce nel repo").

**Confidence:** High sui punti misurati (F1, F2, F3, F5); Medium su F6–F9 (aritmetica o lettura del codice, non provati nel browser); Low su F12 (non sono riuscito a rimisurare il layout, vedi "Limiti").
**Assumptions:**
- **A-CR1.** Valgono le stesse condizioni dello Step 3 (Windows, Edge 157 headless, rendering software, una macchina). Le etichette sono le stesse: `[MISURATO]` = prodotto da me ora, `[LETTO]` = lettura del codice, `[CALCOLATO]` = aritmetica sui numeri dei passi precedenti, `[STIMATO]` = inferenza.
- **A-CR2.** Non ripeto i trade-off che lo Step 3 ha già dichiarato (due superfici da allineare, layout a due colonne da rieseguire a 360 px, spostamento angolare come perdita di leggibilità). Dove li tocco, aggiungo un dato nuovo.
- **A-CR3.** Non critico il problema (Step 1) né le decisioni D7–D15 dell'operatore. Dove un'alternativa le contraddice lo dico come fatto, non come giudizio.

### UX Coherence (voci fisse Q3 e Q5, eseguite in modo indipendente)
Gli Step 2 e 3 contengono il blocco `### UX Coherence Check`: nessun rilievo di processo per omissione. Rilievo di processo diverso: vedi F10.

**Q3 — l'utente può raggiungere uno stato incoerente?** Sì, in tre punti, di cui solo il primo già coperto:
1. *(coperto)* campi modificati e non applicati → AC-112 e `dirty` come funzione pura (Step 3). Condizione che manca: `serialize(readFormRaw())` deve leggere **solo i campi della modalità attiva**. Il modulo ha due modalità (elenco / manuale, `setMode`) e il checkbox "ora sconosciuta" che disabilita `f-time` senza svuotarlo. Se la chiave include i campi nascosti, `dirty` diventa vero con un solo clic sul cambio di modalità, senza che l'utente abbia cambiato nulla. Se invece li ignora ma l'utente digita le coordinate in modalità elenco, non si accorge che non verranno usate. Mitigazione in F11.
2. *(non coperto)* **Cancella dati salvati**: confermato nel codice `[LETTO]` (`app.js` 532–538: azzera `state.natal` e nasconde `#interpreted`, **non** tocca `state.snapshot` né il frammento). Dopo la cancellazione `tick()` ritorna a `schedule()` senza ricalcolare (riga 370) e la ruota resta ferma sull'ultimo grafico per sempre; un clic su un marcatore la ridisegna dallo `state.snapshot` vecchio (riga 343). Lo Step 3 lo ha trovato ma non è ancora un criterio numerato (F10).
3. *(non coperto)* **Dati applicati diversi dal grafico mostrato.** In `computeFromBirth` (righe 406–419) `persist` e `renderInterpreted` avvengono **prima** di `tick()`. Se `tick()` fallisce (orologio fuori intervallo, errore di calcolo) il riepilogo e `state.applied` mostrano i nuovi dati mentre il grafico mostra quelli vecchi, con il solo banner in testata a dirlo. Con il modulo compresso e il riepilogo in colonna, il banner può essere fuori dallo schermo. Mitigazione: `state.applied` si scrive **dopo** il primo `computeSnapshot` riuscito, oppure il riepilogo mostra l'istante del grafico (`snap.instantUtcString`) accanto ai dati applicati.

**Q5 — un input ignorato produce un output silenziosamente sbagliato?**
- *(coperto)* particelle lette come dato → AC-122 e la dicitura "decorativo".
- *(non coperto)* **Stato di caricamento con dati salvati che falliscono.** Lo Step 3 pone `formOpen = false` "al caricamento con dati salvati validi". Se il calcolo fallisce (per esempio un intervallo non esistente per il fuso, `natal.status === 'gap'`, riga 408) `computeFromBirth` ritorna prima di `renderInterpreted`: il modulo deve restare **aperto** e il messaggio visibile. Il pattern degli errori del ciclo 001 (`2026-11-15-cycle-001-builder-defects.md`, errore 1) è esattamente questo: un percorso di input non provato. La prova deve coprire i **quattro** percorsi (lista, manuale, ora sconosciuta, dati salvati) **per ognuno** di: primo calcolo, ricalcolo, errore (F11).
- *(non coperto)* **Particelle e lettura dei simboli.** Vedi F5: oltre una certa densità i simboli non sono più leggibili e nessun errore lo segnala.

### Approach A — Livello canvas fuori dal Snapshot, ruota SVG a tre fasce, modulo nella colonna destra

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| F1 | **AC-119 (Must-have) è ambiguo e, misurato sull'inchiostro, non è soddisfatto.** Lo Step 3 lo verifica con la dimensione del font: 20 unità × 0,875 = 17,5 px a 1280×720 e × 0,52 = 10,4 px a 360. Ma "altezza resa del simbolo" è l'altezza visibile del glifo. Misurato con `measureText` su Edge 157 con la pila `.glyph` e `U+FE0E`, a 17,5 px l'**inchiostro** è alto 11–17 px (☉ 11, ☽ 14, ☿ 17, ♀ 13, ♂ 12, ♃ 13, ♄ 14, ♅ 14, ♆ 16, ♇ 13): **sotto 14 px in 6 glifi su 10**. A 10,4 px l'inchiostro è alto **7–9 px e largo ≥ 6 px**, sotto il minimo di 10. `[MISURATO]` (`step5-glyph-ink-height.html`). Un test scritto in modo diverso dal Builder e dallo Scientist darebbe esiti opposti sullo stesso codice. In più, A-PO1 dice "1280×720 e oltre" ma un portatile a 1366×768 ha un viewport di circa 630 px `[STIMATO]` e la ruota (`calc(100vh − 150px)`) scende a circa 480 px: scala 0,75, font 15 px, inchiostro minimo ≈ 9,4 px. | **High** | Decisione da riportare al Product Owner (non la prendo io): **(a)** definire AC-119 come dimensione del font resa (em) ≥ 14 / ≥ 10 px, e dichiarare che l'inchiostro è 11/7 px minimi: A lo soddisfa già; oppure **(b)** definirlo sull'inchiostro e portare il simbolo a 26 unità in un disco Ø 34, ma questo peggiora F3 (a d = 34 lo spostamento natale sale da 31–33° a 35–38°, `step5-spread-n12-disc34.mjs`). La (a) è più economica; in ogni caso il test deve misurare **la stessa grandezza** che il criterio nomina. A 360 px il simbolo planetario ha comunque la tabella (testo a 13 px) come lettura di riserva, e va scritto. |
| F2 | **Le etichette "ELEMENTO · MODALITÀ" nella fascia dei segni sono illeggibili alla dimensione prevista (9 unità), anche se AC-105 le richiede come testo.** Resa a 0,875: 9u = **7,9 px** a 1280 e **4,7 px** a 360 `[CALCOLATO]`. Larghezza misurata di "FUOCO · CARDINALE" a 9u: **83,2 unità**, contro uno spessore radiale della fascia di **54 unità** (246–300): nei settori a ore 9 e ore 3, dove il testo orizzontale è disposto in senso radiale, l'etichetta esce dalla fascia (nei settori a ore 12 e 6 sta tangenziale: arco 143 u). `[MISURATO]` (`step5-sign-label-width.html`; nel primo run la pagina ha stampato i valori ma non il riepilogo). Il test AC-105 (testo presente e corretto) passa e l'utente non legge nulla: è il caso classico di criterio soddisfatto con l'intento mancato. Lo Step 4 (Alt. 4) lo aveva intuito. | **High** | Tenere colore d'elemento (già in A) e **togliere il testo lungo dalla fascia**: nella fascia solo glifo + nome del segno (a ≥ 11 unità, 9,6 px a 1280); "ELEMENTO · MODALITÀ" completo in **un'unica legenda** a 12+ unità e nel `<title>`/`aria-label` di ogni settore. Va riscritto AC-105 (oggi: "etichetta testuale sul segno") come "elemento e modalità sono sempre accessibili come testo (legenda + `aria-label`), non solo come colore": è una modifica di criterio, quindi passa dal Product Owner e va segnalata all'operatore. Dell'Alt. 4 si tiene **solo la legenda**; tratteggi e bordi a forma di freccia non sono necessari (F-Alt4). |
| F3 | **La geometria dei marcatori (rischio principale dello Step 3) ha limiti dichiarati troppo ottimisti: lo spostamento ≤ 20° vale per 10 punti natali, ma con l'ora nota sono 12 (10 corpi + AC + MC, `engine.js` 58–75).** Rieseguendo `spread.mjs` con le stesse regole (disco 30, 3 corsie, centro 134, `step5-spread-n12.mjs` e `step5-spread-tight.mjs`): con 10 punti in 6–9° lo spostamento massimo natale è **22°**; con **12 punti** in 6–12° è **31–33°**; con disco Ø 34 (margine di 4 unità) **35–38°**. Sull'anello dei transiti (10 punti) resta ≤ 10°, con 12 sarebbe 12–14°. `[MISURATO]`. Un'ampiezza di 30° è **un segno intero**: un marcatore natale può comparire nel segno vicino rispetto alla sua longitudine vera e l'unico indizio è lo stelo. Con la carta reale di esempio (5 feb 1962, 8 corpi in 99,7°) lo spostamento è invece 2,4° (transiti) e 10,4° (natali) `[MISURATO]` (`step5-f1962-spread.mjs`): il caso reale è tollerabile, il caso estremo no. In più, con lo spostamento angolare lo stelo non è più radiale: diventa un **tratto obliquo** dalla longitudine vera al disco, e in un gruppo di 8–12 marcatori questi tratti si incrociano tra loro e con le linee d'aspetto. Il prototipo è 1-D e non li disegna; AC-59 e il test attuale (`view_harness.html` 1734–1746) confrontano solo le `getBBox` dei `.marker` e **non vedrebbero** né gli incroci né il marcatore nel segno sbagliato. | **High** | (1) **AC e MC non devono occupare un posto nelle corsie**: sono angoli, non corpi. Disegnarli come **tacche etichettate "AC"/"MC" sul cerchio separatore o sul bordo interno della fascia dei segni**, alla longitudine vera, senza disco. Tornano 10 punti natali (22° massimo invece di 31–33°) e AC-101 resta soddisfatto (identificati dal testo "AC"/"MC"). Va deciso dal Product Owner perché AC-104 oggi dice "ogni marcatore è un disco". (2) Aggiungere a AC-59 un **limite sullo spostamento** (per esempio ≤ 25° e mai in un segno diverso senza etichetta) e un test sugli **steli**: nessun incrocio tra due steli dello stesso anello. (3) Il test dei 3000 istanti + 3 stellium dello Step 3 va esteso a 12 punti con l'ora nota e a 10 con l'ora sconosciuta. |
| F4 | **L'Approccio A non risolve il problema n. 4 dello Step 1 (le associazioni): lascia le linee d'aspetto come sono.** Lo screenshot `shot-wheel-1280.png` mostra 13–15 linee che attraversano il centro, con etichette sovrapposte (cong, sest, quad…) e una linea spessa (orbe ≤ 0,5°, `tight`, 6 unità). A cambia solo la dimensione dell'etichetta (AC-107) e la palette. Dopo A le linee saranno comunque tante, su fondo scuro (F4b) e sotto un livello di particelle. Il motivo per cui l'operatore ha chiesto "associazioni velocemente visibili" resta inevaso. Lo Step 4 (Alt. 2) lo vedeva e lo Step 3 non lo tratta. Nota: oggi con una selezione le altre linee scendono a 0,18 di opacità (`page.css` 106–107): è l'unico meccanismo di lettura "chi tocca chi", ma richiede un clic. | **High** | Non serve adottare l'Alt. 2 intera (chip, nessuna linea): contraddice AC-47/AC-50/AC-107. Soluzione economica e compatibile con AC-54: **la forza dell'aspetto governa lo stile di default**: orbe ≤ 0,5° linea piena a piena opacità; 0,5–1,5° opacità 0,55; oltre, 0,30; selezione = 1 (si toglie `has-selection` come unico modo per leggere). Le linee restano **tutte nel DOM e nella tabella** (AC-54), quindi nessun criterio cambia. Aggiungere inoltre **`:hover`/`:focus` sul marcatore** che evidenzia le sue linee (stesso meccanismo CSS di `.selected`, nessun ricalcolo). Da decidere al Product Owner come nuovo criterio. |
| F4b | **Palette degli aspetti su fondo scuro: ora misurata, non stimata.** Contrasto su `#0b0e17` dei colori attuali: congiunzione `#b3470f` **3,51**, sestile `#176b3a` **2,94**, quadrato `#a11212` **2,40**, trigono `#0b5fa5` **2,93**, opposizione `#6a3fa0` **2,60**; i testi `#333`/`#444`/`#555` (sign-label, asp-label, wheel-empty-note, house-num `#777` = 4,30) **1,5–2,6** `[MISURATO]` (`step5-contrast-and-scale.mjs`). Quattro colori su cinque sono sotto 3:1 (AC-116 Should) e tutti i testi della ruota sono sotto 4,5:1 (AC-115 Must): lo Step 3 lo dava "quasi certamente" e ora è un fatto. Il lavoro è più ampio dei "48 colori letterali": serve una palette nuova, non un'inversione. | Medium | Palette nuova con luminosità ≥ 3:1 su `#0b0e17` per le linee e ≥ 4,5:1 per i testi, scelta e misurata prima dello Step 7 (stessi strumenti di `c2.mjs`). Le cinque forme di tratto (continuo, tratteggi, doppio) restano il segnale primario, il colore secondario. |
| F5 | **Le particelle stanno esattamente sotto il testo più denso (la fascia dei segni) e il limite di alpha 0,30 vale per uno strato solo.** Il limite 0,30 «per una particella singola» (Step 3) lascia 4 colori possibili. Con più strati sovrapposti l'alpha equivalente è 1−(1−a)ⁿ: **0,51 con 2 strati e 0,66 con 3** `[CALCOLATO]`, oltre il limite di 0,45 per l'aria (Step 3). Il disegno "un percorso per colore" evita l'accumulo **dentro** lo stesso percorso, non **tra** colori, e le particelle di un settore sconfinano nel settore vicino (zona elemento diversa). AC-120 (Should) campiona ≥ 20 frame ma si accorgerebbe del peggior caso solo per fortuna. | Medium | (1) Disegnare tutto il livello in un solo percorso per elemento con alpha ≤ 0,22 e **limitare il numero totale di strati a 2** (alpha massima 0,39, sotto il 0,45 dell'aria). (2) **Alone del testo**: `paint-order: stroke; stroke: var(--panel)` su glifi e nomi dei segni (la tecnica è già in `.asp-label`), così il contrasto del testo non dipende dal livello sotto. (3) AC-120 passa a Must-have **se** il simbolo è nella fascia; l'alternativa è una corona di particelle **esterna** alla fascia, ma sarebbe una decisione estetica dell'operatore. |
| F6 | **Il confronto tra A e B poggia su 3 run con intervalli che si sovrappongono.** Pagina senza livello: **9–34 %** (mediana 17); canvas fuori: 19–23 %; nodi SVG: 30–38 % (Step 3). L'intervallo di base (25 punti) è più largo della soglia di AC-128 netto (15 punti) e contiene sia A che il minimo di B. La differenza A–B (≈ +5 contro ≈ +14) è plausibile, ma non è statisticamente separata dal rumore; la stima di A (19–23 contro mediana 17) è dentro l'intervallo di base. L'Architect lo riconosce in parte ("poco discriminante"), ma la raccomandazione la presenta come "il costo è meno della metà". `[LETTO dal Step 3, nessun nuovo dato mio]` | Medium | La raccomandazione regge anche senza il numero, per l'argomento strutturale (livello fuori dallo Snapshot, nessuno scambio da proteggere), quindi **non cambia il verdetto**. Per AC-128 netto: ≥ 5 run alternati (con/senza livello nello stesso minuto, stesso profilo) e riportare **mediana e intervallo**; come misura primaria, **tempo di script per frame** (AC-131, strumentato nel codice) invece della CPU totale, che include il pavimento del browser (24 % a vuoto). |
| F7 | **AC-109 non è verificabile in modo deterministico nello stato "normale".** Tutti i test e gli screenshot del progetto usano un istante fisso via `#asof` (verification mode), che mostra il banner e porta la testata a 188 px (Step 3). Lo Step 3 dice che AC-109 "vale nello stato normale, non in modalità verifica": ma nello stato normale la data è `Date.now()` e il contenuto cambia ogni giorno, quindi l'unico modo di avere uno screenshot ripetibile è la modalità verifica, dove il criterio è escluso. | Medium | Collocare il banner di verifica **dentro la colonna destra** (sopra la tabella), così la testata non cambia altezza e AC-109 si misura anche con `#asof`. In alternativa il test sostituisce `Date.now` nell'iframe prima di `boot()`. La prima è più semplice e toglie la condizione "tranne in verifica" dal criterio. |
| F8 | **Allineamento canvas/SVG: la regola prevista (`max-height: calc(100vh − 150px)` sul `svg`) non basta.** `svg.wheel` ha `width: 100%; height: auto` (`page.css` 78): se si limita l'altezza ma non la larghezza, il box dell'SVG resta largo come la colonna mentre il disegno (viewBox quadrato, `preserveAspectRatio` di default) si rimpicciolisce e si centra. Il canvas, che copre il box, avrebbe il centro e i raggi **diversi** da quelli della ruota. `[LETTO]` | Medium | Dimensionare il **contenitore** `.wheel-stage` con `width: min(100%, calc(100vh - 150px)); aspect-ratio: 1; margin: 0 auto`, con SVG e canvas a `position:absolute; inset:0; width:100%; height:100%`. Il test dello Step 3 (lato canvas = lato SVG) va esteso al **centro** a 3 larghezze e a 2 altezze (720 e 630). |
| F9 | **Particelle con passo "un solo passo per frame" e throttling a 30 fps: il numero di callback non è zero in esecuzione.** `requestAnimationFrame` continua a chiamare a 60 Hz (o 144 Hz) e il codice salta frame; il costo è basso ma non nullo, e con 144 Hz la CPU di base cresce. Da fermo il numero è zero (Step 3), in marcia no. È un dettaglio di prestazioni, non di correttezza. | Low | Usare un accumulatore (`t - last >= 33`) come nel prototipo, e lasciarlo dichiarato in `README` del livello. Se il costo a 144 Hz è un problema, `setTimeout(33)` con `visibilitychange`. Da misurare solo se AC-128 risulta al limite. |
| F10 | **Processo: i sei "punti da riportare allo Step 2" (Step 3) e il difetto di "Cancella dati" non sono criteri numerati.** Lo Step 2 si è chiuso prima dello Step 3. Nessun passo successivo ha il compito di aggiungerli, quindi il Builder (Step 7) potrebbe non vederli. Sono: cancellazione coerente (Must-have), AC-109 vs verifica, AC-120 (nessun lampo, alpha ≤ 0,30), AC-107 (≥ 12 unità), AC-118 sul codice vero, legenda. Più i nuovi punti di questo step (F1, F2, F3, F4, F7). | Medium | Un **ritorno breve al Product Owner** (Step 2 bis) che emetta AC-136…AC-14x con i punti sopra, prima dello Step 7. Il Coordinator lo registra. Non è una riapertura del ciclo: sono criteri aggiunti, non cambiati, salvo AC-105 e AC-119 (F1, F2). |
| F11 | **Test dei percorsi di input (lezione del ciclo 001).** Il pattern degli errori è «testare tutti i percorsi». Lo Step 3 elenca i quattro percorsi per `dirty` e il modulo. Aggiungo le combinazioni che mancano: (a) `dirty` con campi dell'altra modalità e con ora sconosciuta (F-Q3-1); (b) il modulo deve restare **aperto** se il calcolo da dati salvati fallisce; (c) `state.applied` scritto **dopo** il calcolo (F-Q3-3); (d) dopo "Cancella dati" le tre cose insieme (F10). | Medium | Test per **ogni percorso × ogni evento** (4 × 4: primo calcolo, ricalcolo, errore, cancellazione). Costruzione preferibile al test: derivare la chiave di `dirty` da **un solo oggetto** `readFormRaw()` che restituisce già solo i campi attivi, come suggerisce la lezione dell'errore 1. |
| F12 | **Il layout a 1280×720 ("580 px disponibili") non è stato rimisurato da me.** Il numero dello Step 3 viene dal prototipo `layout.html` più una stima; ho provato a rieseguire `layout.html` con `--dump-dom` ma Edge headless non ha restituito output in questa sessione (3 tentativi, anche con `--allow-file-access-from-files`). Non ho prove né a favore né contro. | Low | Verifica allo Step 9 con la misura di `getBoundingClientRect()` già prevista da AC-109, a 1280×720 **e** a 1366×630. |
| F13 | **Etichette d'aspetto a 360 px.** AC-107 chiede ≥ 10 px solo a 1280; a 360 px il minimo di 12 unità rende 6,2 px `[CALCOLATO]`. | Low | Accettabile: a 360 px la lettura sta nella tabella. Dichiararlo nel criterio. |
| F14 | **Legenda.** I simboli sono nella ruota; la riga "1–10" e l'elenco "Corpi e simboli" (visibili nello screenshot) diventano ridondanti, e lo Step 3 non decide. Con F2 la legenda **cresce** (elementi e modalità). | Low | Tenere una sola legenda: aspetti (forma del tratto), elementi e modalità; togliere "1–10" e l'elenco dei corpi (ora nel simbolo e nella tabella). |

### Approach B — Particelle come nodi SVG dentro il frammento della ruota

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| B1 | Tutti i difetti di A sono presenti anche qui (F1–F4, F7, F10), perché B condivide con A la ruota. Non li ripeto. | — | Vedi A. |
| B2 | **L'invarianza AC-122 diventa vera solo per test.** I nodi vivono dentro `#wheelHost`, che `renderSnapshot` sostituisce con `replaceChildren` a ogni tick **e a ogni clic** (`app.js` 294, 343, 544): le particelle devono essere reinserite ogni volta (260 nodi) e lo scambio atomico di AC-55 cambia significato. Costo misurato +14 contro +5 punti (con l'incertezza di F6). | High | **Nessuna mitigazione proporzionata:** per sistemarlo il livello dovrebbe uscire dal frammento, cioè diventare l'Approccio A. |
| B3 | Se i nodi entrano nello scambio, il confronto "ruota = tabella" per `data-transit-id` va ripetuto con nodi decorativi che non devono entrare negli id (Step 3). | Medium | Moot se B è scartato. |

### Alternative dello Step 4

| Alt. | Finding | Severity | Mitigation |
|------|---------|----------|-----------|
| **1 — Nastro** | **Contraddice D9** dell'operatore ("anelli concentrici disegnati", "natali nel più interno") e D8 (Ascendente a sinistra ha senso solo su un cerchio). Perde il verso antiorario delle particelle (AC-126) e il test di Step 3 per `lonAtTheta`. Risolve davvero lo spostamento angolare (F3) e questo merita di essere detto. Su schermo stretto la piega in due righe è un secondo layout. | **High** (conflitto con decisione dell'operatore) | Come **sostituzione** è inaccettabile senza una nuova decisione dell'operatore. Se l'operatore volesse, sarebbe un ciclo nuovo. Il contributo da conservare è già in F3 (AC/MC fuori dalle corsie). |
| **2 — Docking** | I chip portano simboli < 14 px (contro AC-119); un corpo ha fino a 3–4 aspetti (Venere compare 3 volte nello screenshot, Sole 2), quindi 3–4 chip per disco: collisioni con le corsie e con AC-59. **Elimina le linee**, che AC-47, AC-50, AC-107 e AC-54 danno per presenti. | **High** come sostituzione; Medium come idea | Non adottarla; adottare **solo** la sua intuizione (la forza dell'aspetto si legge dal marcatore) con F4: stile e opacità per orbe + `:hover`/`:focus`. |
| **3 — Bersaglio (raggio = orbe)** | **Mal definita per costruzione:** un corpo ha **un** disco e fino a 3–4 orbe diverse (Venere: 0,72°, 1,09°, 1,14° nella tabella dello screenshot). Quale raggio? Con la più stretta si perde il resto; con la media si mente. Inoltre l'orbe del campione è 0,3–1,2° su un massimo di 5–8°: la scala radiale schiaccia i dischi nello stesso punto e riporta i sovrapposti di F3. Mette un dato nella distanza, che per D14/AC-122 doveva restare solo posizione. | **High** | Inaccettabile come proposta. Frammento utile (già in F4): **peso visivo per orbe** (spessore e opacità), non posizione. |
| **4 — Araldica** | La parte che regge è **togliere il testo lungo dalla fascia** (F2 lo conferma con i numeri). I **tratteggi** sul riempimento abbassano il contrasto dei glifi e dei nomi nella stessa fascia (AC-115/AC-120) e le **forme dei bordi** (frecce, code di rondine) misurano 5–6 unità, cioè 4–5 px a 1280 e 3 px a 360 `[CALCOLATO]`: non si leggono. Le "particelle con grammatica propria" aggiungono lavoro e costo. | Medium | Adottare **solo la legenda unica** (F2); non adottare né tratteggi né forme dei bordi; non adottare la grammatica delle particelle. |
| **5 — Centro come cruscotto** | **Aritmetica:** con anello natale a bordo interno 60 unità, il disco libero ha raggio ≈ 44–60 u, cioè Ø 88–120 u = 77–105 px a 1280. Il riepilogo AC-111 ha **6 campi** + l'indicatore + il pulsante: non entrano a una dimensione leggibile. Il centro è anche dove si incrociano le linee d'aspetto e dove stanno i numeri delle case (r 44). Riapre il layout a una colonna, che richiede di rimisurare AC-109 con la tabella sotto. | **High** | Inaccettabile. Il modulo compresso resta nella colonna destra (Step 3). |

### Ranking (least to most acceptable)
1. **Alt. 1 — Nastro** — contraddice D9/D8, non risolve altro che F3; da non perseguire senza nuova decisione dell'operatore.
2. **Alt. 3 — Bersaglio** — mal definita (un disco, più orbe) e mette un dato nella distanza.
3. **Alt. 5 — Centro come cruscotto** — i 6 campi di AC-111 non entrano in 77–105 px.
4. **Approccio B** — stessi difetti di A più lo scambio atomico di AC-55 e +14 punti di CPU (con l'incertezza di F6).
5. **Alt. 2 — Docking** (come sostituzione) — chip sotto AC-119, elimina le linee previste da AC-47/AC-50/AC-107.
6. **Alt. 4 — Araldica** — accettabile solo per la legenda; tratteggi e forme dei bordi no.
7. **Approccio A** — la struttura giusta, ma con quattro correzioni obbligatorie (F1, F2, F3, F4) prima dello Step 7.

### Verdict
**Unacceptable approaches:**
- **Alt. 1** (conflitto con D9/D8 dell'operatore, non un giudizio tecnico: se l'operatore la volesse, nuovo ciclo).
- **Alt. 3** (un corpo ha più orbe; il raggio non può portarle).
- **Alt. 5** (i campi di AC-111 non entrano nel disco centrale: 6 campi in 77–105 px).
- **Approccio B** (B2: AC-122 e AC-55 diventano vere solo per test; l'unica correzione è A).

**Acceptable with mitigations:** **Approccio A**, con questi obblighi prima dello Step 7:
1. **(F1, High)** Definire AC-119 sulla grandezza misurata: dimensione del font, o inchiostro con simbolo a 26 unità. Dichiarare l'inchiostro minimo effettivo (11 px a 1280, 7 px a 360).
2. **(F2, High)** Togliere "ELEMENTO · MODALITÀ" dalla fascia; spostarlo in una legenda e in `aria-label`. Riscrivere AC-105.
3. **(F3, High)** AC e MC fuori dalle corsie (tacche con etichetta); limite sullo spostamento (≤ 25°); test sugli steli; prova a 12 punti con l'ora nota.
4. **(F4, High)** Stile delle linee d'aspetto per forza (opacità/spessore per orbe, `:hover`/`:focus`); le linee restano tutte nel DOM.
5. **(F10, Medium)** Step 2 bis: numerare i criteri che mancano (cancellazione coerente; banner di verifica nella colonna; AC-120; legenda).
6. **(F4b, F5, F7, F8, F11, Medium):** palette nuova misurata; alone del testo e al massimo 2 strati di particelle; banner di verifica nella colonna destra; `.wheel-stage` dimensionato dal contenitore; test per ogni percorso × evento.

**Riserve di processo da dichiarare.** (a) F6: la scelta di A su B non dipende dalla CPU ma dalla struttura. (b) F12: il layout a 1280×720 non è stato rimisurato da me. (c) **Diversità cognitiva** (nota dello Step 1): lo Step 4 ha cercato davvero premesse da negare (nastro, docking, bersaglio, araldica, cruscotto), non varianti della ruota; questo Step ha trovato punti che lo Step 3 non aveva (F1 con l'inchiostro misurato, F2, F3 con 12 punti), quindi non è una riformulazione. Resta il limite che tutti e tre girano sullo stesso modello e la ricerca di F1–F3 usa gli stessi strumenti di Step 3.

### Limiti dell'evidenza
- Un solo browser (Edge 157), una macchina, rendering software. Chrome e Firefox non misurati; `measureText` per l'inchiostro usa il font effettivamente caricato (Segoe UI Symbol): su Firefox o su un sistema senza quel font i numeri cambiano.
- `--dump-dom` di Edge headless non restituiva output in questa sessione; le misure dei glifi sono state lette dal log del browser (`console.log` su stderr), come `measure-cpu.ps1`. Le misure delle larghezze delle etichette (`step5-sign-label-width.html`) sono dal primo run, in cui la pagina ha stampato i valori; il riepilogo non si è stampato.
- Lo spostamento angolare è 1-D, come in Step 3; non include steli obliqui né linee d'aspetto (F3).
- F5 e F13 sono aritmetica, non misure nel browser.

### Tracce nel repo
Aggiunti 7 file in `.swhouse/cycles/evidence-002/`, tutti con prefisso `step5-`: `step5-glyph-ink-height.html` (F1), `step5-sign-label-width.html` (F2), `step5-spread-n12.mjs`, `step5-spread-n12-disc34.mjs`, `step5-spread-tight.mjs`, `step5-f1962-spread.mjs` (F3), `step5-contrast-and-scale.mjs` (F4b, F5, F13). Nessun commit. Nessun file di `src/` o `transiti.html` modificato. Il file `step5-spread-n12-disc34.mjs` è una copia di quello eseguito, con `d:34` nella geometria compatta.

### Next step
Il Track M prevede lo Step 7 (Builder). **Prima**, per le ragioni di F10, serve un **Step 2 bis** del Product Owner (nuova sessione) che: (1) decida AC-119 (F1) e AC-105 (F2); (2) decida se AC/MC escono dalle corsie e il limite di spostamento (F3); (3) aggiunga il criterio sullo stile per forza delle linee (F4); (4) numeri i punti ancora senza criterio (cancellazione coerente, banner di verifica, AC-120, legenda). Domande che il Product Owner può dover portare all'operatore: se accetta che il testo "ELEMENTO · MODALITÀ" stia in una legenda e non sulla fascia (F2); se accetta AC/MC come tacche e non come dischi (F3). Lo Step 6 (Destroyer) resta opzionale: l'unica nuova superficie d'ingresso è `Date`/hash già coperti dal ciclo 001, quindi lo salterei, salvo contraria decisione del Coordinator.

## Step 2 bis — Product Owner (AC-119 e AC-105)

[PRODUCT OWNER]: Riscrittura di **AC-119** e **AC-105** su richiesta del Critic (F1, F2, Step 5). Questa sessione tratta **solo** questi due criteri, come chiesto dall'operatore. I punti F3, F4 e F10 (AC/MC come tacche, stile delle linee per forza, cancellazione coerente, banner di verifica, AC-120, legenda aspetti) **restano aperti** e non sono decisi qui (vedi "Cosa resta").

**Confidence:** High su AC-119 (le soglie poggiano su misure di questa sessione); Medium su AC-105c (il vincolo di geometria dipende da un raggio di fascia che l'Architect può ancora cambiare).

**Natura della modifica.** Il protocollo dice che il Product Owner non aggiunge criteri dopo lo Step 2 senza riaprire il ciclo. Qui **non aggiungo criteri**: **sostituisco** due criteri che il Critic ha dimostrato non verificabili con l'intento (F1) o soddisfatti senza che l'utente legga nulla (F2). Gli ID restano per la tracciabilità e si dividono in a/b/c perché ciascuna parte sia binaria e indipendente. Il Coordinator registri la modifica.

**Assumptions:**
- **A-PO8.** L'operatore accetta che "ELEMENTO · MODALITÀ" **non** sia scritto su ogni settore della ruota, ma stia in una legenda e nell'`aria-label` di ogni settore. **Da confermare dall'operatore.** Le sue risposte D7–D15 non dicono nulla sul testo dei settori; il riferimento `zodiaco-flusso.html` lo scrive a `textSize(max(8, m·0,021))` solo se `m > 250`, cioè lo considera un dettaglio, non il canale principale. Se l'operatore lo volesse sul settore, la fascia va ridisegnata e AC-105c cambia.
- **Conferma dell'operatore (2026-11-18), terza tornata di risposte:** **D16** = A-PO8 **confermata** ("ELEMENTO · MODALITÀ" in legenda e `aria-label`, non sul settore; AC-105b/c validi come scritti). **D17** = A-PO3 **confermata** (senza ora di nascita, 0° Ariete a ore 9; AC-108 invariato). Entrambe sono ora decisioni dell'Owner, non più assunzioni.
- **A-PO9.** AC-119 si misura sull'**inchiostro** oltre che sul font: il font da solo permette un glifo che a occhio è più piccolo del numero scritto nel criterio. Scelgo la forma ibrida (sotto) e non il simbolo a 26 unità del Critic (F1-b), perché peggiora lo spostamento angolare dei natali (F3: da 31–33° a 35–38°) e F3 è ancora aperto.
- **A-PO10.** Le soglie dell'inchiostro valgono per **Edge/Chrome con la pila `.glyph`** (Segoe UI Symbol). Su Firefox o senza quel font cambiano: PENDING_HUMAN come T9.

### Evidenza raccolta in questa sessione
Prodotta da me, riproducibile: `.swhouse/cycles/evidence-002/step2bis-glyph-ink-scales.html` e `step2bis-sign-name-width.html`. Edge 157 headless, `measureText` su canvas con la pila `.glyph` e `U+FE0E`, simbolo di 20 unità. Il browser restituisce valori **interi**, quindi la granularità è 1 px. `[MISURATO]`

| Scala della ruota | Font reso | Altezza inchiostro (☉ ☽ ☿ ♀ ♂ ♃ ♄ ♅ ♆ ♇) | Min – max | Larghezza min |
|---|---|---|---|---|
| 0,906 (ruota 580 px) | 18,1 px | 11 14 17 13 12 13 14 14 16 13 | **11 – 17** | 9 |
| 0,875 (ruota 560 px) | 17,5 px | 11 14 17 13 12 13 14 14 16 13 | **11 – 17** | 9 |
| 0,75 (1366×630) | 15,0 px | 10 12 14 11 10 11 12 12 13 11 | **10 – 14** | 8 |
| 0,52 (360 px) | 10,4 px | 7 9 9 8 7 7 8 8 9 7 | **7 – 9** | 6 |

Conferma F1 del Critic: a 1280×720 il font è 17,5 px (≥ 14) ma **6 glifi su 10 hanno l'inchiostro sotto 14 px**; a 360 px il glifo più basso è alto 7 px.

Larghezza dei nomi dei segni (font di sistema, 11 unità) `[MISURATO]`: **Capricorno 53,4 u** (il più lungo), Ariete 28,8 u. Spessore radiale della fascia dei segni dello Step 3: **54 u** (246–300). `[CALCOLATO]`: un nome di 11 u collocato in orizzontale in un settore a ore 9 o a ore 3 occupa quasi tutto lo spessore (margine 0,6 u in totale); **con il glifo sulla stessa riga non entra** (53,4 + 4 + glifo ≈ 68 u). Questo vincola AC-105c.

Elemento e modalità: le 12 coppie (`i % 4`, `i % 3`) sono **tutte diverse** (verificato con `node`): ogni segno è identificato in modo univoco dalla coppia, quindi la legenda può elencarle senza ambiguità.

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q5 (se l'utente ignora o non trova la legenda, l'informazione sulla modalità non è altrove sulla ruota). Q1–Q4: no (nessun nuovo controllo né nuovo input).
**Findings:**
1. *(P3)* Spostando "ELEMENTO · MODALITÀ" fuori dai settori, la **modalità** resta senza un segnale visivo nella ruota (l'elemento ha il colore). Una legenda in fondo alla pagina o nel footer equivarrebbe a toglierla.
2. *(P1)* Elemento e modalità devono derivare da **un'unica fonte** (`D.SIGNS`/`D.ELEMENTS`, Step 3 C1): se `aria-label`, legenda e colori hanno tre copie, possono divergere.
**Resolution:** AC-105b impone che la legenda stia **nello stesso pannello della ruota** (mai nel footer), che `aria-label` e legenda **derivino dalla stessa funzione** e che il test confronti con una **tabella letterale di 12 righe**, non con la stessa formula `i % 4`. Un test che calcola l'atteso con la formula del codice non vedrebbe un errore di indice.

### Criteri sostituiti

#### AC-119 — dimensione dei simboli planetari (sostituisce la versione dello Step 2)
Grandezza misurata: **dimensione del font reso** e **altezza dell'inchiostro**, calcolate così (vale per tutti i sotto-criteri): font reso = `font-size` calcolato × `getScreenCTM().a` dell'elemento; inchiostro = `actualBoundingBoxAscent + actualBoundingBoxDescent` di `measureText` su un canvas con la `font-family` calcolata dell'elemento, la stessa dimensione resa e il testo reale dell'elemento (con `U+FE0E`). Il test confronta **entrambe** le grandezze, non una sola.

| ID | Criterion | Priority |
|----|-----------|---------|
| AC-119a | A **1280×720**, con grafico calcolato, **ognuno dei 20 marcatori** (10 natali e 10 transiti) mostra il simbolo con **font reso ≥ 14 px** e, per **ognuno dei 10 simboli**, **altezza dell'inchiostro ≥ 10 px**. (Misurato oggi sul prototipo: font 17,5 px, inchiostro minimo 11 px; il margine sull'inchiostro è di 1 px.) | Must-have |
| AC-119b | A **1366×630** (portatile comune) il font reso del simbolo è **≥ 14 px**. L'inchiostro non è richiesto a questa dimensione (prototipo: 10–14 px, dichiarato). | Should-have |
| AC-119c | A **360 px** di larghezza: (1) il font reso del simbolo nel marcatore è **≥ 10 px**; (2) il simbolo del corpo nella **riga della tabella** ha **font reso ≥ 13 px**, a ogni larghezza. A 360 px l'inchiostro del marcatore è 7–9 px: **è dichiarato e accettato**, perché lì la lettura affidabile è la tabella (AC-102 garantisce lo stesso simbolo). | Must-have |

Conseguenza per l'Architect (aritmetica, non scelta di design): con il simbolo a 20 unità, il font reso ≥ 14 px richiede **scala ≥ 0,70**, cioè una ruota resa **≥ 448 px** di lato a 1280×720. È compatibile con AC-109 (580 px disponibili) e con l'Approccio A; se il layout riducesse la ruota sotto 448 px, AC-119a fallisce.

#### AC-105 — zodiaco: elemento, modalità, nome (sostituisce la versione dello Step 2)
Tabella di riferimento per i test (**letterale**, non derivata da `i % 4` / `i % 3`):

| Ariete | Toro | Gemelli | Cancro | Leone | Vergine |
|---|---|---|---|---|---|
| fuoco·cardinale | terra·fissa | aria·mutevole | acqua·cardinale | fuoco·fissa | terra·mutevole |

| Bilancia | Scorpione | Sagittario | Capricorno | Acquario | Pesci |
|---|---|---|---|---|---|
| aria·cardinale | acqua·fissa | fuoco·mutevole | terra·cardinale | aria·fissa | acqua·mutevole |

| ID | Criterion | Priority |
|----|-----------|---------|
| AC-105a | **Colore per elemento.** I 12 settori hanno il colore del proprio elemento (da tabella). I 3 settori dello stesso elemento hanno **lo stesso valore** e i 4 elementi hanno **4 valori diversi**. I valori vengono dalla stessa fonte dati usata dalle particelle (AC-127). Il colore **non è l'unico** modo di riconoscere un segno: ogni settore porta anche il suo glifo e il suo nome (AC-105c). | Must-have |
| AC-105b | **Elemento e modalità sempre come testo, ma non sul settore.** (1) Ognuno dei 12 settori ha `<title>` e `aria-label` nella forma "NOME — elemento · modalità" (es. "Ariete — fuoco · cardinale"), uguale alla tabella di riferimento per tutti e 12. (2) Nella pagina esiste **una sola legenda** dello zodiaco, visibile, con font **≥ 12 px** (CSS), nello **stesso pannello della ruota** (non nel footer). Per ogni elemento mostra il campione di colore, il nome dell'elemento e i suoi tre segni con la rispettiva modalità: il testo della legenda, letto dal DOM, contiene le **12 coppie corrette**. (3) `aria-label` e legenda **derivano dalla stessa funzione** (nessun secondo elenco scritto a mano). (4) Il testo "ELEMENTO · MODALITÀ" **non compare** dentro i settori. | Must-have |
| AC-105c | **Nome del segno leggibile e dentro la fascia.** Ogni settore mostra il nome del segno (Ariete…Pesci; AC-58) e il glifo (con `U+FE0E`) con **nome ≥ 11 unità** del viewBox (≥ 9,6 px a scala 0,875) e **glifo ≥ 16 unità** (≥ 14 px a scala 0,875). Per **24 valori di rotazione** della ruota (0°, 15°, … 345°) e per **tutti e 12** i settori, i **quattro angoli** del riquadro del testo (nome e glifo, come blocco) stanno **tra il raggio interno e il raggio esterno della fascia con almeno 1 unità di margine** e **dentro l'angolo del proprio settore**. A 360 px il nome può scendere sotto il minimo (5,7 px): è dichiarato e accettato, perché restano glifo, colore e legenda. | Must-have (nome + fascia); Should-have per il glifo ≥ 16 unità |

Conseguenza per l'Architect (aritmetica): con la fascia a 54 u di spessore, **Capricorno a 11 u (53,4 u) in orizzontale a ore 9 o a ore 3 non rispetta il margine di 1 u**, e con il glifo sulla stessa riga non entra. Le soluzioni (testo ruotato lungo il raggio, glifo sopra il nome, fascia più larga, altro) sono dell'Architect; il criterio le lascia aperte e fallisce se nessuna le copre. **AC-106 (glifo accanto al nome, Should) resta ma è assorbito da AC-105c**: lo Step 7 non deve implementarli due volte.

### Impatto sugli altri criteri (verificato per lettura)
- **AC-134 (nessun test perso):** nessun test o harness oggi legge `.sign-label`, `.sign-name` o `.sign-glyph` (ricerca su `*.mjs`/`*.js`: compaiono solo in `src/view.js`). Quindi non c'è un'asserzione da sostituire per il testo dei settori; AC-105b/c sono **asserzioni nuove**. La parte AC-58 (glifi dei segni come testo) è già in T7 (60 × `U+FE0E`) e resta.
- **AC-115 (contrasto ≥ 4,5:1):** nome, glifo e testo della legenda vanno misurati sui **12 riempimenti** dei settori. Dallo Step 3: l'acqua per il testo va schiarita a `rgb(89,132,255)`. Non lo ripeto qui.
- **AC-118 (glifi come testo dentro l'SVG):** invariato. AC-119 presuppone che passi.
- **AC-107, AC-104, AC-103:** non toccati.
- **Step 7 (Builder):** non può cominciare finché F3, F4 e F10 non sono chiusi (vedi sotto). AC-119 e AC-105 sono ora pronti.

### Cosa resta (non deciso qui, per un successivo Step 2 bis)
1. **F3 (High):** AC e MC fuori dalle corsie come tacche con etichetta e limite sullo spostamento angolare (≤ 25° proposto dal Critic). Domanda all'operatore: AC/MC come tacche, non dischi? Se sì, cambia AC-104. **Nota:** la scelta di AC-119 qui sopra assume dischi di Ø 30 e simbolo di 20 unità; se F3 portasse a un disco più grande, AC-119 si rilegge.
2. **F4 (High):** stile delle linee d'aspetto per forza (orbe) e `:hover`/`:focus`.
3. **F10:** numerare cancellazione coerente, banner di verifica nella colonna destra (AC-109), AC-120 (nessun lampo, alpha ≤ 0,22 e al massimo 2 strati), legenda degli aspetti.
4. ~~Da confermare dall'operatore: A-PO8 e A-PO3~~ **Confermate (D16, D17).** Nessuna domanda aperta all'operatore su AC-105, AC-119 e AC-108.

### Limiti dell'evidenza
- Un solo browser (Edge 157 headless), rendering software, una macchina. Firefox non misurato: l'inchiostro dipende dal font effettivamente caricato.
- Misure a granularità di 1 px; la soglia di inchiostro 10 px su 11 px misurati lascia un solo pixel di margine.
- `measureText` misura il glifo su canvas, non sul pixel reso nell'SVG. Per controllo incrociato lo Step 9 deve confrontare almeno **un glifo** (☿, il più alto) con un ritaglio di screenshot letto da un agente diverso dal Builder.
- La larghezza dei nomi è misurata con il font di sistema (`system-ui`); la pila dei segni non è ancora decisa.

### Tracce nel repo
Aggiunti 2 file a `.swhouse/cycles/evidence-002/` (`step2bis-glyph-ink-scales.html`, `step2bis-sign-name-width.html`). Nessun file di `src/` o `transiti.html` modificato. Nessun commit.

### Next step
A-PO8 e A-PO3 sono confermate (D16, D17), quindi AC-105, AC-119 e AC-108 sono **chiusi**. Prossimo passo: un secondo **Step 2 bis** (nuova sessione) su F3, F4 e F10, poi lo **Step 7**. In alternativa il Coordinator può dichiarare l'Architect (Step 3 bis) come passo successivo per la geometria della fascia, perché AC-105c e AC-119 fissano vincoli su raggi e scala che l'Architect deve verificare.

## Step 2 bis (seconda parte) — Product Owner (F3, F4, F10, F11 e punti dello Step 3)

[PRODUCT OWNER]: Criteri che mancavano dopo lo Step 5. Chiudo i punti che il Critic ha lasciato aperti: AC e MC (F3), stile delle linee d'aspetto per forza (F4), cancellazione coerente e banner di verifica (F10, F7), AC-120, legenda (F14), `dirty` (F11), AC-107 e AC-109 a 1366×630. Non modifico `src/` né `transiti.html`.

**Confidence:** High sui criteri di comportamento (AC-141…AC-148, leggibili dal codice); Medium sulle soglie di geometria (AC-137, AC-138): vengono da un prototipo 1-D dell'Architect e dalla mia rimisura, non da una prova su SVG reale.

**Natura della modifica.** Il protocollo vieta di aggiungere criteri dopo lo Step 2 senza riaprire il ciclo. Qui i criteri nuovi sono richiesti dal Critic (F10, Step 5) come condizione per lo Step 7 e non cambiano problema, scope né track: li registro come **estensione dichiarata** e il Coordinator la riporta. I criteri dello Step 2 e del primo Step 2 bis restano validi, salvo le **tre precisazioni** nella sezione "Criteri precisati" (AC-101/104, AC-107, AC-120).

**Decisione dell'operatore (2026-11-18), quarta tornata:**

| ID | Domanda | Risposta |
|----|---------|----------|
| D18 | F3 — AC e MC | **Tacche con etichetta** alla longitudine vera, fuori dalle corsie dei dischi (non dischi) |

**Assumptions:**
- **A-PO11.** Le soglie di AC-137 (≤ 25° natali, ≤ 12° transiti) e di AC-139 (orbe 0,5° e 1,5°, opacità 1 / 0,75 / 0,55) sono **convenzioni** di questa specifica (come A-PO4). L'Architect le può contestare con una prova in 2-D **prima** dello Step 7; dopo, un cambio riapre il ciclo.
- **A-PO12.** I numeri delle **case** (1–12, `.house-num`) restano. D10 elimina solo i numeri 1–10 dei **corpi**. Lo preciso perché AC-101 poteva essere letto come "nessuna cifra nella ruota".
- **A-PO13.** Il banner di errore (`#banner`) resta in testata: è il canale più visibile (AC-40). AC-109 vale quindi **senza banner di errore**. Non vale nello stato di errore, perché lì i dati sono comunque dichiarati non aggiornati.
- **A-PO14.** Lo stato "modulo compresso" e "particelle ferme" non sono salvati (A-PO6). Vale anche dopo "Cancella dati salvati".

### Evidenza raccolta in questa sessione
Script in `.swhouse/cycles/evidence-002/`: `step2bis2-spread-n10.mjs`, `step2bis2-line-opacity.mjs`. Node, nessun browser. `[MISURATO]` = prodotto qui.

1. **Spostamento angolare con AC e MC fuori dalle corsie** `[MISURATO]`. Ho rieseguito la regola dello Step 3 (3 corsie, disco Ø 30, centri 236 e 134) con **10 punti** per anello, su span di 3, 6, 9, 12, 20 e 30° e 600 configurazioni per span: **0 overlap su 600/600** in tutti i casi. Spostamento massimo: **natali 23°** (p95 23° con span 3°), **transiti 10°**. Con 12 punti il Critic aveva misurato 31–33°. Quindi D18 riduce il caso peggiore natale di 8–10°. Margine rispetto alle soglie proposte: 2° e 2°. È un modello 1-D: non include steli obliqui, linee d'aspetto né etichette AC/MC.
2. **Opacità minima delle linee su `#0b0e17`** `[MISURATO]`. Per avere un contrasto ≥ 3:1 (AC-116) serve, con un grigio neutro come colore pieno: alpha 1,00 → 95/255; 0,70 → 130; 0,55 → **161**; 0,45 → 194; **alpha 0,30 e 0,18: impossibile, anche con il bianco**. Quindi con opacità 0,30 (tier "debole" proposto dal Critic) e con 0,18 (linee non selezionate oggi) AC-116 **non può** essere soddisfatto. Da qui il pavimento di 0,55 per gli stati di lettura (AC-140) e una deroga dichiarata per le linee attenuate dalla selezione.
3. **Lettura del codice** `[LETTO]`: i marcatori in `view.js` non hanno `tabindex` (solo le righe della tabella, riga 273); `renderSnapshot` sostituisce `wheelHost` e `tableHost` con `replaceChildren` a ogni tick **e a ogni clic**, quindi il focus su un marcatore o su una riga si perde ogni volta (già vero per le righe, oggi senza criterio). `computeFromBirth` chiama `renderInterpreted` e `persist` **prima** di `tick()` (righe 412–417). Il gestore di "Cancella dati salvati" (righe 532–538) non tocca né il grafico né il frammento. La legenda attuale ha `1–10`, "disco numerato" e un elenco dei 12 segni (`legend-signs`) che AC-105b rende doppio.

### UX Coherence Check
**Applies:** Yes
**Trigger:** Q1 (nuovi bersagli di focus: 20 dischi e 2 tacche; il toggle del modulo e delle particelle sono già coperti), Q2 (riepilogo / `dirty` / grafico), Q3 (stati raggiungibili: modifica nascosta, errore dopo "Calcola", cancellazione), Q5 (grafico vecchio sotto dati nuovi).
**Findings:**
1. *(P3, Q3/Q5 — già trovato dallo Step 3 e dal Critic)* Dopo "Cancella dati salvati" il grafico resta visibile senza dati che lo giustifichino.
2. *(P3, Q5, trovato dal Critic, F-Q3-3)* Se il calcolo fallisce dopo "Calcola", il riepilogo mostra i dati nuovi e la ruota i vecchi.
3. *(P3, Q3, F-Q3-1)* L'indicatore "modifiche non applicate" può risultare vero per un solo cambio di modalità (elenco / manuale) senza che i dati effettivi cambino, oppure falso quando l'utente digita nei campi dell'altra modalità.
4. *(P2, Q1)* I 22 nuovi bersagli di focus non sono derivabili da altro: sono l'unico modo da tastiera di leggere "chi tocca chi" (D9 chiede associazioni veloci; AC-51 vieta che l'hover sia l'unico modo). Si giustificano; non sono input e non cambiano lo stato.
5. *(P3, Q5)* Il focus si perde a ogni aggiornamento (30 s) e a ogni clic: con più bersagli, l'utente da tastiera perde la posizione senza accorgersene.
6. *(P1, Q2)* Gli stili per forza dell'aspetto sono un codice nuovo: se non spiegato in legenda, l'utente legge una linea sbiadita come "non aspetto".
**Resolution:** AC-143 (cancellazione), AC-144 (errore dopo "Calcola"), AC-145 (`dirty` sui valori effettivi), AC-141 (hover/focus senza stato), AC-142 (focus ripristinato), AC-148 (legenda dei tier).

### Criteri precisati (non nuovi: sostituiscono la parte indicata)
- **AC-101 / AC-104** (Step 2). Si leggono con D18: *ogni **corpo**, natale o transitante, è un disco con il proprio simbolo (20 dischi)*. **Ascendente e Medio Cielo non sono dischi**: sono tacche (AC-136). L'eccezione di AC-104 vale solo per loro. AC-103 (ordine dei raggi) riguarda i **dischi**; le tacche ne sono esenti. I numeri delle case restano (A-PO12).
- **AC-107** (Should). "Altezza resa" = `font-size` calcolato × `getScreenCTM().a` (stessa definizione di AC-119). Soglia invariata: **≥ 10 px a 1280×720** (richiede etichetta ≥ 12 unità a scala ≥ 0,83). A 360 px **non richiesta** (F13: lì si legge la tabella, dichiarato).
- **AC-120** (Should → **Must-have**). Sostituisce lo Step 2 e il Critic F5. Il simbolo e il nome stanno **nella fascia dei segni**, dove le particelle passano: il caso peggiore deve essere un requisito. Vedi AC-120a/b.

### Acceptance criteria (nuovi)
Numerazione **AC-136…AC-148**. Sono osservabili e binari; ognuno indica il test.

#### G. Geometria dei marcatori (F3, D18)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-136 | **AC e MC come tacche.** Con ora nota, Ascendente e Medio Cielo sono **tacche radiali** con etichetta di testo "AC" e "MC" (≥ 11 unità, AC-115 per il contrasto), **non dischi**, e non occupano posto nelle corsie. Il centro della tacca è alla **longitudine vera entro 1°** (AC-49). Ogni tacca mantiene `data-point-id` = "Ascendente" / "Medio Cielo". L'etichetta sta **fuori** dagli intervalli radiali dei dischi natali e transiti e il suo riquadro non si sovrappone a nessun disco né all'altra etichetta. Le linee d'aspetto verso AC/MC terminano **sulla tacca** (entro 2 unità). Con ora sconosciuta le tacche non esistono (AC-17). Test: ≥ 3 istanti; **24 valori di ARMC** (ogni 15°) per **3 latitudini** (0°, 45°, 65°), nessuna sovrapposizione tra le due etichette e tra etichette e dischi. | Must-have |
| AC-137 | **Limite di spostamento angolare.** Per ogni **disco** la distanza angolare tra il suo centro e la longitudine vera è **≤ 25°** sull'anello natale e **≤ 12°** sull'anello dei transiti. Il punto di partenza dello **stelo** è alla longitudine vera entro 1° (AC-104). Test su **≥ 3000 istanti** 1950–2075 **più** 3 stellium sintetici (10 punti in 12°, 20° e 30°) **e** la carta 5 feb 1962. Misurato sulle posizioni reali nel DOM, non sul prototipo. (Misura di oggi, modello 1-D: natali 23°, transiti 10°.) | Must-have |
| AC-138 | **Steli.** Con i test di AC-137: (1) nessuna coppia di steli dello stesso anello si **interseca**; (2) nessuno stelo **attraversa un disco diverso dal proprio**. AC-59 (nessuna sovrapposizione di marcatori, test `getBBox`) resta e **non** copre gli steli. | Should-have |

#### H. Associazioni (F4, D9)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-139 | **Forza dell'aspetto = stile della linea (tutte le linee restano nel DOM).** Ogni linea d'aspetto appartiene a uno di tre livelli, ricavato dall'**orbe usato dalla tabella**: **forte** orbe ≤ 0,5°, **medio** 0,5° < orbe ≤ 1,5°, **debole** orbe > 1,5° (limiti **inclusi** nel livello più forte; 0,5° e 1,5° esatti sono provati). Opacità calcolata: forte **1,00**, medio **0,75**, debole **0,55** (±0,01). Il livello forte mantiene lo spessore di oggi (`tight`, AC-53) e coincide con la riga `.tight` della tabella (AC-45) per **tutti** i transiti. Lo stile dell'aspetto (tratto, doppio) non cambia (AC-50). Il numero di linee nel DOM resta uguale a quello della tabella (AC-54). Test: ≥ 3 istanti, con transiti agli orbe 0,5° e 1,5°. | Must-have |
| AC-140 | **Contrasto delle linee nei livelli di lettura.** Il colore **effettivo** (colore pieno × opacità sul fondo del pannello) di ognuno dei 5 aspetti, nei livelli forte, medio e debole e nello stato selezionato, ha contrasto ≥ **3:1** sullo sfondo della ruota (AC-116, ora vincolato al pavimento 0,55). **Deroga dichiarata:** le linee **attenuate dalla selezione** (oggi 0,18) sono escluse: a 0,18 non si può raggiungere 3:1 neanche con il bianco `[MISURATO]`; restano nel DOM, nella tabella e distinguibili per tratto. | Should-have |
| AC-141 | **Hover e focus su un marcatore.** Ogni disco (20) e ogni tacca AC/MC è **raggiungibile da tastiera** (`tabindex="0"`), ha `aria-label` con simbolo, nome e posizione (es. "Venere in transito, Scorpione 12°05′") e, con **puntatore sopra o focus**, mette in evidenza **solo le sue linee d'aspetto** (opacità 1; le altre allo stato attenuato di AC-47) **senza clic**. L'evidenza **sparisce** con l'uscita del puntatore o la perdita del focus. Non cambia `state.selection`, il pannello della descrizione né lo Snapshot, e non è salvata. Un marcatore **senza transiti** non cambia nulla. Test: 3 marcatori con 0, 1 e ≥ 3 aspetti. L'hover **non** è l'unico modo (AC-51). | Must-have |
| AC-142 | **Focus stabile.** Dopo un aggiornamento (tick) o un clic di selezione, l'elemento con il **focus** (marcatore, tacca o riga della tabella) lo **riottiene** se esiste ancora (stesso `data-body-id`, `data-point-id` o `data-transit-id`); se non esiste più, il focus va sul contenitore della ruota o della tabella, **mai** al `body` senza segnalazione. Nessuna trappola di tastiera. Test: focus su 3 elementi, 3 tick e 3 clic. | Should-have |

#### I. Coerenza del modulo (UX Coherence, F10, F11)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-143 | **"Cancella dati salvati" è coerente.** Dopo il comando: (1) i dati salvati sono rimossi (AC-18); (2) ruota e tabella mostrano lo **stato vuoto** con un messaggio visibile "dati di nascita cancellati / mancanti", **non** l'ultimo grafico; (3) `#interpreted` e il riepilogo compresso sono vuoti; (4) il modulo è **aperto**; (5) selezione e pannello descrizione sono azzerati; (6) il timer da 30 s **non** ricostruisce il grafico; (7) nessun banner "non aggiornato" resta acceso; (8) i campi **conservano** i valori digitati (il comando cancella la copia salvata, come dice il footer) e l'indicatore dei campi mostra "nessun dato applicato", non "modifiche non applicate" né dati applicati. Valido in tempo reale e in modalità verifica. Test: 4 percorsi (lista, manuale, ora sconosciuta, dati salvati). | Must-have |
| AC-144 | **Errore dopo "Calcola".** Se il calcolo dello Snapshot fallisce dopo che il modulo è valido (errore di calcolo o orologio fuori intervallo), **non** esiste uno stato in cui il riepilogo mostra i dati **nuovi** e ruota e tabella un grafico calcolato dai dati **vecchi**: o ruota e tabella passano allo stato di errore, o il riepilogo continua a mostrare i dati applicati con cui il grafico è stato calcolato. L'errore è visibile **fuori dal modulo** (AC-113) e il grafico è etichettato non aggiornato (AC-40). Test con `computeSnapshot` forzato a fallire dopo un calcolo riuscito, per i 4 percorsi. | Must-have |
| AC-145 | **L'indicatore dipende solo dai valori effettivi.** L'indicatore "modifiche non applicate" (AC-112) è vero **se e solo se** i valori che "Calcola" userebbe ora (data, ora o "sconosciuta", e luogo **della modalità attiva**: indice dell'elenco oppure latitudine/longitudine/fuso) differiscono da quelli applicati. (1) Modificare un campo **dell'altra modalità** non lo accende. (2) Riportare i campi ai valori applicati lo **spegne**. (3) Passare da elenco a manuale lo accende **solo** se i valori effettivi differiscono. (4) Dopo il caricamento da dati salvati valide è spento. Nessun flag aggiornato da eventi: lo stato deriva dai campi. Test: 4 percorsi × (primo calcolo, ricalcolo, errore, cancellazione). | Must-have |

#### J. Layout e verifica (F7, F12)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-146 | **Il banner di verifica non sposta la ruota.** Il banner di verifica e il pulsante "Torna all'ora reale" **non** stanno nella testata: la posizione verticale di `svg.wheel` è **uguale (±1 px)** con e senza banner. AC-109 vale quindi anche in modalità verifica (`#asof`), unico modo di avere uno screenshot ripetibile. Il banner di **errore** resta in testata (A-PO13): AC-109 non vale nello stato di errore. | Must-have |
| AC-147 | **Portatile comune.** A **1366×630**, con grafico calcolato e `scrollY = 0`, `svg.wheel` sta **interamente** nel viewport (come AC-109 a 1280×720), misurato con `getBoundingClientRect()`. | Should-have |

#### K. Particelle: caso peggiore (AC-120, sostituisce lo Step 2)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-120a | Con le particelle attive il contrasto di **ogni** testo e simbolo della ruota è ≥ **4,5:1** nel caso peggiore su **≥ 20 frame** campionati. Il contrasto si calcola con il colore del testo contro il colore **sotto** il testo (fondo del settore più il pixel del canvas nel suo riquadro, al massimo su tutti i frame). Metodo di campionamento dichiarato nello Step 9. | Must-have |
| AC-120b | In **qualunque pixel** di **qualunque frame** campionato, il canale alfa del canvas delle particelle è **≤ 0,35** (≤ 89/255). Questo vincola lo strato cumulato (l'Architect ha misurato che il bianco regge solo fino a 0,39 e l'aria fino a 0,45). Il controllo usa `getImageData` sul canvas, non il sorgente: non prescrive come disegnare. | Must-have |

#### L. Legenda (F14, AC-49, AC-52, AC-105b)
| ID | Criterion | Priority |
|----|-----------|---------|
| AC-148 | **Una sola legenda, nel pannello della ruota** (AC-105b), con: (1) **anelli**: "anello interno = punti natali; anello esterno = transiti; AC e MC = tacche" (AC-49); (2) **aspetti**: per ognuno dei 5 il campione di tratto, nome, angolo e natura, come oggi; (3) **forza**: i tre livelli di AC-139 con campione di spessore/opacità e le soglie 0,5° e 1,5° scritte; (4) **corpi**: i 10 simboli con il nome, in una riga compatta, **senza numeri** (AC-52); (5) **zodiaco**: elementi e modalità, come da AC-105b. **Non** compaiono: la riga "1–10", "disco numerato" e il secondo elenco dei 12 segni (`legend-signs`) oggi presente. Test: il DOM contiene 12 nomi di segno **una sola volta** nella legenda; nessun `.cell-num`; font ≥ 12 px. | Must-have |

### Impatto sugli altri criteri (verificato per lettura)
- **AC-133 (regressione):** AC-49 (posizione entro 1°) continua a valere, ma il test oggi legge `circle cx/cy` e il centro (320,320): con lo spostamento va **riscritto** sull'estremo interno dello stelo e sulla tacca (AC-134). AC-59 resta e va **integrato** con AC-138, non sostituito. AC-52 resta (legenda dei simboli: AC-148 punto 4).
- **AC-119 (dimensione):** invariato. Con AC/MC fuori dai dischi il disco resta Ø 30 e il simbolo 20 unità. Se l'Architect ingrandisse il disco per altro motivo, AC-119 si rilegge.
- **AC-104 (disco con simbolo):** precisato sopra; l'eccezione è solo per AC/MC.
- **AC-112 / AC-113 / AC-114:** AC-145 ne **precisa** il test, non il significato. AC-143 e AC-144 sono nuovi e non toccano AC-114 (comprimere e riaprire il modulo non cambia lo Snapshot).
- **AC-109:** nessun cambio di soglia; AC-146 ne chiude la condizione di misura.
- **AC-134 (nessun test perso):** dopo AC-143/144/145 i 4 percorsi di input diventano una **matrice** (lezione `errors/2026-11-15-cycle-001-builder-defects.md`): ognuno dei criteri nuovi si prova su lista, manuale, ora sconosciuta e dati salvati.

### Fuori ambito (confermato, non aggiunto)
- Chip, mini-legami e rimozione delle linee (Alt. 2 del Step 4), raggio = orbe (Alt. 3), nastro (Alt. 1), tratteggi e forme dei bordi (Alt. 4), centro come cruscotto (Alt. 5): bocciate dal Critic o ridotte alla sola legenda.
- Nuovo layout delle linee d'aspetto (instradamento, fasci): la richiesta F4 è coperta con stile e interazione, non con geometria.
- Salvataggio di preferenze (modulo compresso, particelle, ultimo marcatore con il focus).
- Modifica degli orbe, degli aspetti o delle descrizioni.

### Cosa resta aperto
1. **Geometria in 2-D (Medium).** AC-137 e AC-138 poggiano su un modello 1-D. Il **raggio** a cui sta la tacca, e se l'etichetta sta su una corsia libera o sul bordo della fascia, è dell'Architect. Se la prova in 2-D dà spostamenti superiori a 25° e 12°, le soglie vanno **contestate con evidenza prima dello Step 7**.
2. **Stile del banner di verifica** nella colonna: è dell'Architect (Step 3 bis).
3. Verifica Firefox di glifi e controlli: resta PENDING_HUMAN (T9, NRC-H-003).

### Limiti dell'evidenza
- Le misure di oggi sono su modello 1-D e aritmetica di contrasto (Node, nessun browser). Non provano il rendering né gli steli.
- Il contrasto delle linee a colori reali non è misurato: ho misurato solo il **pavimento di opacità** con un grigio neutro, che è un limite minimo, non un risultato (i 5 colori attuali sono già sotto 3:1 senza opacità, Step 5 F4b; la palette nuova è dello Step 7).
- AC-142 e AC-141 dipendono dal fatto che il focus del browser sia sull'elemento giusto: Edge/Chrome; Firefox non verificato.

### Tracce nel repo
Aggiunti 2 file a `.swhouse/cycles/evidence-002/` (`step2bis2-spread-n10.mjs`, `step2bis2-line-opacity.mjs`). Nessun file di `src/` o `transiti.html` modificato. Nessun commit.

### Next step
Il Coordinator registra l'estensione dei criteri (AC-136…AC-148, AC-120a/b e le tre precisazioni) e D18. Poi **Step 3 bis — Architect** (nuova sessione, consigliato): prova in 2-D di AC-136, AC-137 e AC-138 (tacche, steli, 3 stellium) e posizione del banner di verifica (AC-146), con raggi e scala di AC-105c e AC-119. Poi **Step 7 — Builder**. Lo Step 6 (Destroyer) resta saltato, come proposto dal Critic.

## Step 3 bis — Architect (fascia dei segni, tacche AC/MC, geometria 2-D, layout e banner)

[ARCHITECT]: Prova in 2-D e in browser dei vincoli lasciati aperti dallo Step 2 bis (AC-105c, AC-119, AC-136, AC-137, AC-138, AC-146). Ho letto Step 1–2 bis, `src/view.js`, `src/page.css`, `src/page.template.html`, `src/houses.js`, `src/engine.js` e gli script di `evidence-002/`. Non ho modificato `src/` né `transiti.html`. Etichette: `[MISURATO]` = prodotto in questa sessione; `[LETTO]` = lettura del codice; `[STIMATO]` = inferenza non provata.

**Confidence:** High sulla fascia dei segni e sulle tacche AC/MC (misurate su 4.320 e 7.200 casi). Medium sulla geometria dei dischi (modello in Node con il motore vero, ma **non** nel DOM: manca il disegno reale degli steli). Medium sul layout (CSS iniettato in un iframe, non il codice finale).

**Assumptions:**
- **A-AR5.** Stesse condizioni dello Step 3: Windows, Node 26.13.1, Edge 157 headless con rendering software. Chrome e Firefox non misurati. Larghezze del testo con `system-ui`/Segoe UI di questa macchina.
- **A-AR6.** I riquadri di testo sono rettangoli (larghezza misurata × altezza 17 u o 13 u), non i contorni veri dei glifi. È un'approssimazione per eccesso sui lati, non sui glifi con occhielli.
- **A-AR7.** Disco Ø 30 e simbolo come nello Step 3. Se un criterio ne richiede uno più grande vale il vincolo del punto 3 (non si può).

### UX Coherence Check
**Applies:** Yes (solo per lo spostamento del banner di verifica; nessun nuovo input).
**Trigger:** Q5 (un avviso meno visibile è un output sbagliato non segnalato).
**Findings:** *(P3)* togliere `#verifyBanner` dalla testata lo allontana dal titolo. A ≥ 1000 px finisce in cima alla colonna destra, a 135 px dall'alto `[MISURATO]`: resta nel primo schermo. A 360 px resta sopra la ruota, quindi la sposta (vedi punto 4). `document.title` mantiene già "[VERIFICA]" `[LETTO]` (`app.js` 441).
**Resolution:** si sposta **solo il nodo nel template**: gli id `verifyBanner` e `btn-verify-exit` non cambiano, quindi `app.js` (righe 437–448) non si tocca. Il CSS dei due elementi (oggi `margin: 8px 16px`) va riscritto per la colonna.

### Evidenza raccolta

**1. Fascia dei segni (AC-105c) — il testo orizzontale non entra, quello tangenziale sì.** Larghezze `[MISURATO]` con Edge 157 (`step3bis-text-widths.html`): nome a 11 u da 21,4 (Toro) a **53,4** (Capricorno); glifo a 16 u largo 11,4–17,6 e alto (inchiostro) 12–17. Provate 360 rotazioni × 12 segni × 4 disposizioni sulla fascia 246–300, con 1 u di margine in raggio e dentro i 15° del settore (`step3bis-sign-fit.mjs`). Un caso "fallisce" se un vincolo qualsiasi non è rispettato:

| Disposizione del blocco nome + glifo | Casi non conformi su 4.320 |
|---|---|
| orizzontale, nome e glifo sulla stessa riga | **1.636** |
| orizzontale, glifo sopra il nome | **810** |
| tangenziale (ruotato lungo l'arco, capovolto nel semipiano inferiore), stessa riga | **0** |
| tangenziale, glifo sopra il nome | **0** |

Allargare la fascia a 236–300 non basta per la disposizione orizzontale (44 non conformi, caso peggiore: Capricorno) e non è possibile: il bordo esterno dei dischi di transito è a 244 (punto 3). **Limite della misura:** nel mio script il margine di ogni vincolo è calcolato in unità diverse (u per i raggi, gradi per l'angolo), quindi il numero "slack" non è una grandezza unica; conta solo che ogni vincolo sia > 0. Nel caso tangenziale a r = 273 il più stretto è l'angolo: 8,1° usati su 15°.

**2. Tacche AC e MC (AC-136) — l'etichetta sta fuori dalla fascia.** Con etichetta orizzontale in grassetto 11 u (AC 14,4 u, MC 17,4 u di larghezza), collocata subito fuori dal bordo esterno (r = 300) alla longitudine vera, su 7.200 combinazioni (10 latitudini da −65° a 66,4° × 720 longitudini, `step3bis-acmc.mjs`): **0** sovrapposizioni tra le due etichette (margine 1 u), **0** etichette fuori dal viewBox 640 (margine minimo **2,93 u**), distanza dalla fascia ≥ 1,00 u per costruzione. La separazione angolare minima AC–MC nel dominio è **6,54°** (lat 66,4°). Il margine al bordo del viewBox è piccolo: l'etichetta AC a ore 9 ha il bordo sinistro a circa 4,6 u dal bordo.
Lettura del codice `[LETTO]`: oggi le cuspidi 1 e 10 sono già linee `.house-cusp.angle` da r = 60 a r = 252, quindi esiste già un tratto radiale alla longitudine vera; manca l'etichetta e il prolungamento.

**3. Geometria dei dischi in 2-D (AC-137, AC-138) con il motore vero** (`step3bis-geom2d.mjs`; 3.000 istanti 1950–2075 con insiemi di transito e natale presi da istanti diversi; 144 stellium sintetici di 10 punti con span 3, 6, 9, 12, 20, 30° × 24 rotazioni; la carta del 5 feb 1962 con transiti = natali; 3 stellium a cavallo di 0°/360°). Geometria: transiti con corsie a r 229/199/169 e riferimento r 246; natali 135/105/75 e riferimento 152; disco Ø 30, distanza minima 31 u. I due anelli hanno spazio radiale per **3 corsie** (154–244 e 60–150): una quarta non entra.

| Esito `[MISURATO]` | Valore |
|---|---|
| Dischi sovrapposti, qualsiasi insieme | **0** (algoritmo "a corsie più distribuzione angolare") |
| Marcatori che non entrano ("nofit") | **0** |
| Spostamento angolare, reali 1950–2075 | transiti max **4,0°** (p99 2,3°); natali max **9,7°** (p99 5,9°) |
| Spostamento, stellium 3–30° | transiti max **10,4°** (soglia 12°); natali max **23,1°** (soglia 25°) |
| Spostamento, carta 1962 | transiti 2,6°; natali 10,7° |
| Margine sulle soglie di AC-137 | **1,6°** (transiti) e **1,9°** (natali), caso peggiore: stellium |
| Disco Ø 32 invece di 30 | natali max **26,9°** (> 25): **AC-137 non regge** |

Quindi AC-137 è soddisfatto con margine stretto e **il disco non può crescere**: con Ø 32 fallisce. L'assegnazione "a ventaglio" (corsia più lontana al centro del cluster) è peggiore: natali 21,8° sui dati reali e **28,2°** sugli stellium (> 25).

**Steli (AC-138) — non soddisfatto come scritto.** Un disco che sta in una corsia interna ha uno stelo radiale che attraversa la zona delle corsie esterne. Misurato sui 3.000 istanti (istanti con almeno una violazione; `stemCross` = steli che si intersecano, `thru` = stelo che attraversa un disco diverso dal proprio):

| Regola di disegno dello stelo | Transiti, cross / thru | Natali, cross / thru | Carta 1962 (T / N) |
|---|---|---|---|
| steli di **tutti** i dischi | 2 / 2.161 | 7 / 2.742 | 0/1 · 1/1 |
| solo se spostamento ≥ 1° | 0 / 11 | 2 / 148 | 0/1 · 1/1 |
| solo se spostamento ≥ 4° | **0 / 0** | **0 / 50** | **0/0 · 0/1** |
| solo se il disco esce dalla propria radiale (r·sin Δ > 15)* | 0 / 0 | 0 / 0 | 0/0 · 0/0 |

\* Questa riga è **ottimistica**: ignora lo stelo dei dischi di corsia interna non spostati, che invece si vede.
Sugli **stellium** il risultato è diverso e netto: con la regola "≥ 4°/ray" gli incroci sono **96/144** (transiti) e **121/144** (natali) e gli steli che attraversano un altro disco **120/144** e **144/144**. Provato anche un posizionamento "greedy" che evita esplicitamente gli incroci: **non trova posto** per 438/3.000 insiemi di transiti e 1.121/3.000 natali (algoritmo non ottimo: non prova che sia impossibile, ma non lo risolve). Con 1 o 2 corsie lo spostamento supera i limiti (natali 31° con 1 corsia, 11,7° con 2 ma con 192 casi di stelo attraverso un disco).

**4. Layout a 1280×720 — ora misurato, non più stimato.** Baseline = `transiti.html` reale con `#asof` `[MISURATO]`; proposta = CSS iniettato in un iframe, modulo nascosto come stato "compresso", banner di verifica spostato in `#col-input`, ruota sinistra con `width: min(100%, calc(100vh − 150px)); aspect-ratio: 1` (`step3bis-layout.html`, `step3bis-layout5.html`):

| Viewport | Baseline: testata / ruota (alto–basso) / scala | Proposta: testata / ruota / lato / scala | Ruota interamente visibile | Simbolo 20 u / 22 u |
|---|---|---|---|---|
| 1280×720 | 188 / 762–1345 / 0,911 | 106 / 127–**697** / 570 / 0,891 | **sì** | 17,8 / 19,6 px |
| 1366×630 | 188 / 762–1376 / 0,959 | 106 / 127–607 / 480 / 0,750 | **sì** | 15,0 / 16,5 px |
| 1000×700 | — | 106 / 127–572 / 445 / 0,695 | sì | **13,9** / 15,3 px |
| 1440×900 e 1920×1080 | — | 106 (88) / 127–767 (109–749) / 640 / 1,000 | sì | 20,0 / 22,0 px |
| 360×640 | 310 / 1170–1457 / **0,448** | 175 / 925–1252 / 327 / **0,511** | no (colonna unica) | 10,2 / 11,2 px |

La baseline conferma che a 1280×720 la ruota è **fuori** dal primo schermo. Con il banner di verifica la posizione della ruota resta **127** con e senza `#asof` a 1280×720, 1366×630 e 1000×700 (AC-146 soddisfatto a ≥ 1000 px). A 360 px la ruota passa da 925 a **1.034** con il banner (Δ 109 px): AC-146 **non** vale in colonna unica con questa collocazione. Il 360 px a 0,511 richiede di ridurre i margini (`main` 4 px, pannello ruota 4 px); con i margini attuali la scala è 0,448 e un simbolo di 20 u risulta **8,96 px < 10** (AC-119c(1) fallisce).

**Errori miei corretti in corsa (influiscono sui numeri):** (a) il primo run di `geom2d` contava come sovrapposti dischi a distanza 30–30,5 u perché la tolleranza del controllo (2·DR + 0,5) era più larga della distanza minima di costruzione (31): davano 1.126 e 1.700 "overlap" falsi; ho portato la soglia a 2·DR − 0,01 e i valori in tabella sono quelli corretti. (b) PowerShell in locale italiano scrive `29.5` come `"29,5"` e Node lo legge come NaN: un run ha stampato solo zeri e NaN; l'ho riconosciuto dai NaN e rilanciato con valori in stringa. (c) Due sostituzioni su più righe sul file `.mjs` sono state applicate solo in parte; ho riletto il file e rifatto le modifiche una per una. Nulla di questo tocca i risultati finali riportati.

### Problem decomposition (aggiornamento allo Step 3)
Le componenti C1–C4 restano. Cambia il contenuto di C2 (vista) e C4 (guscio):

| Elemento | Decisione | Fonte |
|---|---|---|
| Fascia dei segni | r 246–300; blocco **nome (11 u) + glifo (16 u) su una riga, tangenziale**, centrato a r = 273, capovolto nel semipiano inferiore; `<title>` e `aria-label` "Nome — elemento · modalità" | punto 1 |
| Tacche AC/MC | solo con ora nota; tratto radiale da r 292 a 300 (zona senza testo, ≥ 8 u dal blocco dei segni), etichetta orizzontale "AC"/"MC" 11 u grassetto con bordo interno ≥ 1 u fuori da r = 300; `data-point-id` invariato | punto 2 |
| Fine delle linee d'aspetto su AC/MC | punto di arrivo (cerchietto ≈ 2,5 u) sul cerchio separatore r = 152 alla longitudine vera, **sotto** i dischi nell'ordine di disegno; fa parte dello stesso gruppo della tacca. **Interpretazione di AC-136 da confermare** (vedi sotto) | punto 2, lettura del codice |
| Dischi | Ø **30**, 3 corsie per anello (transiti 229/199/169, natali 135/105/75), riferimento r 246 e 152, assegnazione a rotazione + distribuzione angolare con cluster centrati; simbolo **22 u** (non 20) | punto 3, punto 4 |
| Steli | stelo sempre nel DOM (AC-104) e un piccolo tratto sul cerchio di riferimento alla longitudine vera per ogni disco; **tratto visibile lungo** solo se lo spostamento è ≥ 4° | punto 3 |
| Layout ≥ 1000 px | ruota a sinistra, modulo compresso + banner di verifica + tabella a destra; `.wheel-stage { width: min(100%, calc(100vh − 150px)); aspect-ratio: 1 }`; soglia di larghezza **1040 px** (sotto, a 700 px d'altezza il simbolo a 20 u scende sotto 14 px) | punto 4 |
| Layout < 1000 px | colonna unica; margini ridotti sotto 560 px | punto 4 |

### Approach A — Tangenziale + tacche fuori fascia + corsie a rotazione (consigliato)
È l'Approccio A dello Step 3 con le quattro verifiche sopra. **Trade-offs:**
- (+) Misurato senza eccezioni: testo dei segni 0/4.320 non conformi, etichette AC/MC 0/7.200 sovrapposizioni, dischi 0 sovrapposizioni su tutti gli insiemi, banner di verifica senza effetto sulla ruota a ≥ 1000 px.
- (+) Cambia poco codice: la fascia diventa `rotate()` su un `text`; le tacche estendono le cuspidi già disegnate; il layout è solo CSS e un nodo spostato nel template.
- (−) Il testo dei segni non è orizzontale: ai lati (ore 3 e ore 9, cioè dove stanno AC e il discendente) è verticale. L'ordine di lettura cambia con la rotazione della ruota. Non misurato con persone.
- (−) AC-137 passa con margine di 1,6° e 1,9° e **non permette** di ingrandire il disco.
- (−) AC-138 non è soddisfatto sugli stellium (vedi punto 3) né, per i natali, su ≈ 1,7 % degli istanti reali.
- (−) A 360 px il simbolo risulta 11,2 px a 22 u solo con margini ridotti e solo se il glifo da 22 u sta in un disco Ø 30 `[STIMATO]` (non misurato: va provato allo Step 9).

### Approach B — Testo orizzontale con fascia più larga e dischi più piccoli (scartato)
Per far entrare nome e glifo in orizzontale (pila) servirebbe una fascia di almeno ~64 u (236–300) e anche così restano 44 casi non conformi su 4.320 (punto 1). La fascia più larga comprime l'anello dei transiti (bordo esterno 244 → 234), quindi dischi più piccoli o 2 corsie. Con Ø 30 e 2 corsie il caso peggiore dei natali è 28,4° (> 25) e 192 casi di stelo attraverso un disco (punto 3); con dischi più piccoli salta AC-119. **Scartato su evidenza**, non per gusto.
**Alternativa considerata e scartata per le tacche:** etichette AC/MC dentro l'anello (sul cerchio separatore): occupano lo stesso spazio dei dischi e AC-136 chiede che l'etichetta stia fuori dagli intervalli radiali dei dischi.

### Recommendation
**Approccio A**, con queste decisioni di struttura (vincolanti per lo Step 7 salvo ritorno al Product Owner): testo dei segni tangenziale (punto 1), tacche con etichetta fuori da r = 300 (punto 2), dischi Ø 30 non ingrandibili e 3 corsie con assegnazione a rotazione (punto 3), `.wheel-stage` dimensionato dal contenitore con soglia a 1040 px e banner di verifica nella colonna destra (punto 4).

### Punti da riportare al Product Owner (non li decido io)
1. **AC-138 — da riformulare (Should-have).** Come scritto, **non** è soddisfatto sugli stellium con nessuna variante provata. Proposta con numeri: (1) "nessuna coppia di steli si interseca" sui 3.000 istanti reali e sulla carta 1962 (transiti 0/3.000, natali 0/3.000 con regola ≥ 4°); (2) "nessuno stelo attraversa un altro disco" sui transiti reali (0/3.000), mentre per i natali si dichiara l'eccezione (50/3.000 = 1,7 %, più la carta del 1962); (3) per gli **stellium** (≥ 8 punti in ≤ 30°) AC-138 non vale: la lettura affidabile è il passaggio del puntatore/focus (AC-141) e la tabella. Deciso da te, perché è un criterio di prodotto.
2. **AC-136 — "le linee terminano sulla tacca":** se la tacca è solo il tratto sul bordo esterno, le linee d'aspetto verso AC/MC attraverserebbero la fascia dei segni e il testo. Chiedo di confermare l'interpretazione "la tacca è il gruppo tratto + etichetta + punto di arrivo sul cerchio r = 152, e le linee terminano sul punto di arrivo entro 2 u".
3. **AC-146 — ambito.** Vale a ≥ 1000 px (misurato). In colonna unica (< 1000 px) con il banner sopra la ruota non può valere (Δ 109 px a 360 px). Alternativa non misurata: striscia fissa in basso, che non sposta nulla ma copre parte dello schermo. Decidi se AC-146 si limita al layout a due colonne.
4. **AC-119c — simbolo a 22 u.** A 20 u a 360 px il simbolo reso è 8,96 px con i margini attuali e 10,2 px con margini ridotti: passa di 0,2 px. Propongo di fissare il simbolo a 22 u (11,2 px a 360 px; 19,6 px a 1280×720). Non cambia nessuna soglia, solo il valore di progetto; resta da provare che il glifo entri nel disco (Step 9).
5. **AC-119a a 1000–1040 px.** Con scala < 0,70 il simbolo a 20 u scende sotto 14 px (13,9 a 1000×700). Con 22 u passa (15,3 px), quindi il punto 4 lo chiude anche qui.
6. **AC-105c — il testo tangenziale** rispetta i criteri scritti (non richiedono l'orizzontalità). Segnalo solo che cambia la lettura: se vuoi il testo orizzontale la fascia deve cambiare, e i dati dicono che a 54 u non è possibile.

### Rischi residui e prova richiesta (per Step 7/9)
| Rischio | Prova |
|---|---|
| Il modello 2-D non è il DOM: steli e tacche reali potrebbero comportarsi diversamente | Test sul DOM reale a ≥ 3.000 istanti + 1962 + stellium (stesso script, misurando `getBBox`/coordinate), per AC-137/138/59 |
| Glifo da 22 u nel disco Ø 30 | `getBBox` del `text` contro il raggio del disco, 10 simboli, a 3 scale |
| Margine di 2,93 u dell'etichetta AC/MC al bordo del viewBox | Test a 24 valori di ARMC × 3 latitudini (già in AC-136) con `getBoundingClientRect` dentro `svg.wheel` |
| Testo tangenziale su 24 rotazioni | Test AC-105c sul DOM, quattro angoli del riquadro (già in AC-105c) |
| Banner e ruota a 1040–1366 px | Misura `getBoundingClientRect` con e senza `#asof`, a 1040×700, 1280×720, 1366×630 |
| Risultati su un solo browser | Chrome e Firefox: PENDING_HUMAN (T9) |

### Limiti dell'evidenza
- Un browser (Edge 157 headless), una macchina; Chrome e Firefox non misurati. Larghezze di testo con il font di sistema di questa macchina.
- La geometria dei dischi è un modello in Node con il motore vero ma senza DOM, senza etichette AC/MC e senza linee d'aspetto. I riquadri di testo sono rettangoli.
- Gli insiemi "reali" prendono transiti e natali da istanti diversi di un campione pseudo-casuale 1950–2075, non da carte di persone; la carta del 1962 è un solo caso.
- Il layout è emulato con CSS iniettato; il modulo "compresso" è un `display: none` del form, non il riepilogo reale; l'altezza reale del riepilogo può cambiare la colonna destra ma **non** la ruota (sta in una riga a sé).
- Nessuna prova su persone della leggibilità del testo ruotato.

### Tracce nel repo
Aggiunti a `.swhouse/cycles/evidence-002/`: `step3bis-run-edge.ps1`, `step3bis-text-widths.html`, `step3bis-sign-fit.mjs`, `step3bis-acmc.mjs`, `step3bis-geom2d.mjs`, `step3bis-layout.html`, `step3bis-layout5.html`; README aggiornato con la tabella e l'avvertenza sui decimali in PowerShell. Rimossi tre script intermedi superati (`step3bis-layout2/3/4.html`). Nessun file di `src/` o `transiti.html` modificato. Nessun commit.

### Next step
**Step 2 ter — Product Owner** (nuova sessione, breve): decidere i punti 1–4 sopra (AC-138, AC-136, AC-146, AC-119c a 22 u) e registrare l'eventuale ritorno all'operatore sul testo tangenziale. Poi **Step 7 — Builder**. Lo Step 6 (Destroyer) resta saltato.

## Step 2 ter — Product Owner (punti aperti dello Step 3 bis)

[PRODUCT OWNER]: Chiudo i quattro punti che l'Architect ha rimandato (AC-138, AC-136, AC-146, AC-119c). L'operatore ha istruito di **completare il lavoro** in questo ciclo, quindi registro anche la **licenza all'implementazione** (il vincolo "fuori scope" dello Step 1 decade per istruzione dell'operatore — vedi D23).

**Confidence:** High sui punti 2–4 (misurati). Medium sul punto 1 (AC-138), perché la riformulazione dichiara un'eccezione e non elimina il difetto: è una scelta di prodotto, non una prova.

**Decisioni dell'operatore / mie precisazioni (2026-11-19):**

| ID | Punto | Decisione |
|----|-------|-----------|
| D19 | AC-138 (steli) | **Riformulato (Should).** (a) nessuna coppia di **steli si interseca**: sui 3.000 istanti reali e sulla carta 1962 (transiti 0/3.000; natali 0/3.000 con la regola di visibilità ≥ 4°). (b) nessuno **stelo atraversa un altro disco**: sui transiti reali 0/3.000; per i natali si **dichiara** l'eccezione (≤ 2%: 50/3.000 = 1,7%, più la carta 1962). (c) per gli **stellium** (≥ 8 punti in ≤ 30°) **AC-138 non si applica**: la lettura affidabile è il puntatore/focus (AC-141) e la tabella. |
| D20 | AC-136 (tacca) | **Interpretazione confermata.** La tacca è **il gruppo** {tratto radiale alla longitudine vera sul cerchio separatore} + {etichetta di testo "AC"/"MC" **fuori** dagli intervalli radiali dei dischi (r > 300)} con `data-point-id`. Le linee d'aspetto verso AC/MC **terminano sul punto di arrivo a r = 152 alla longitudine vera** (entro 2 u), che appartiene allo stesso gruppo. |
| D21 | AC-146 (banner) | **Limitato al layout a due colonne (≥ 1000 px).** Sotto i 1000 px non c'è requisito (a 360 px il banner sposta la ruota di ~109 px: dichiarato). Vale **senza** banner di errore (A-PO13). |
| D22 | AC-119c (simbolo) | **Simbolo = 20 unità, disco Ø 28.** Lo Step 3 bis proponeva 22 u su disco Ø 30; il Builder ha provato Ø 28 / 20 u e **tutte** le soglie passano con margine (AC-119a: font 17,5 px, inchiostro 11,4 px resi a 1280; AC-119b: 14,7 px a 1366; AC-119c: 10,2 px a 360). Il disco **non è ingrandibile** (lo Step 3 bis lo ha fissato). |
| D23 | Testo tangenziale + licenza a implementare | Il testo tangenziale è **confermato** (AC-105c non richiede l'orizzontalità). L'operatore ha chiesto "procedere con tutti gli step per completare il lavoro": **l'implementazione entra in questo ciclo**; l'out-of-scope dello Step 1 è superato da istruzione dell'operatore (Art. 6: dichiarato, non aggirato). |

**Effetto sui criteri:** AC-138 resta Should con la forma (a)(b)(c); AC-136/AC-105c/AC-119c invariati nella lettera, con i valori di D20/D22. Nessun altro criterio cambia.

### Next step
Nessun punto aperto. Prossimo: **Step 7 — Builder** (implementazione). Step 6 (Destroyer) resta saltato.

## Step 7 — Builder

[BUILDER]: Implemento il piano sull'artefatto. Ruolo: produco codice concreto e dichiaro gli irrisolti in cima.

### Unresolved (dichiarati, non nascosti)
1. **AC-138(c)** è una dichiarazione di prodotto (D19), non una prova: sugli stellium gli steli possono attraversare dischi. Mitigato da AC-141 (focus/hover) e tabella; **non** risolto.
2. **Cross-browser non provato:** una sola macchina, Edge 157 headless. Firefox (T9, NRC-H-003) e Chrome restano **PENDING_HUMAN**. L'inchiostro dei glifi dipende dal font caricato.
3. **`measureText` su canvas ≠ pixel nell'SVG.** Lo Step 9 confronta le soglie col `getBoundingClientRect`, non con un ritaglio di screenshot letto da un altro agente (rimandato).
4. **AC-120b (alpha ≤ 0,35)** misurato in Edge headless: 20/255. Non verificato a 60 Hz reali né su GPU diverse.

### Cosa ho costruito (file e ruoli)
- `src/data.js` — aggiunte `ELEMENTS` (fuoco/terra/aria/acqua con `rgb` + `ink`) e `MODES`; `SIGNS[i].element = i%4`, `.mode = i%3` (unica fonte, AC-105a/b). **Rimossi i campi `num`** di `BODIES`/`POINTS` (D10). `POINTS` restano con etichetta testuale "AC"/"MC".
- `src/view.js` — riscritto: tre **anelli disegnati** (`ring-sign-in`, `ring-sep`, `ring-sign-out`), 12 settori colorati per elemento (riempimento 0,18, bordo in tinta) + **etichetta tangenziale** nome+glifo con `<title>`/`aria-label` "Nome — elemento · modalità"; **dischi** Ø 28 con il glifo (nessun numero), 3 corsie per anello (transiti 229/199/169, natali 135/105/75), de-overlap a rotazione + distribuzione angolare (`assignLanes`/`spreadPos`); **stelo** al DOM (AC-104) + punto di riferimento alla longitudine vera; **tacche AC/MC** (D18/D20); linee d'aspetto con stile per aspetto (`ASPECT_RGB`) e **tier di forza** (1 / 0,75 / 0,55) + etichetta; legenda unica (anelli, aspetti, forza, corpi, zodiaco). Esporta `GEOM`, `rotOf`, `lonAtTheta`, `tierOf`, `assignLanes`.
- `src/fx.js` — **nuovo** modulo decorativo (Canvas 2D, nessuna libreria): 260 particelle, passo fisso 30 fps, colore per **elemento del segno sotto la particella** (`V.lonAtTheta`, AC-126), alpha 0,08, stop su `hidden` e su `prefers-reduced-motion`, toggle. API `Astr.fx.start/setRot/setRunning/isRunning/frames`.
- `src/app.js` — `state.applied` come **unico record** condiviso da `#interpreted` e dal **riepilogo compatto** (AC-111); `dirty` calcolato dai **valori effettivi** della modalità attiva (AC-145); **modulo comprimibile** (AC-111); **cancellazione coerente** (AC-143); **errore dopo "Calcola"** senza mostrare dati nuovi con ruota vecchia (AC-144); hover/focus sulle linee (AC-141); **ripristino del focus** (AC-142); avvio particelle + toggle.
- `src/page.css` — **tema scuro sull'intera pagina** (D11/D15) con palette verificata; griglia a due colonne ≥ 1000 px (ruota a sinistra, modulo+tabella a destra); `.wheel-stage` con `aspect-ratio` e canvas sovrapposto; stili di tutti i nuovi elementi.
- `src/page.template.html` — ruota spostata **per prima**, colonna destra con banner di verifica/tacche AC-109, canvas `#fx` nello stage, controlli modulo/particelle, riepilogo.
- `tools/build.mjs` — `src/fx.js` nell'ordine di build.
- `tools/make_view_harness.mjs` — harness rigenerato: AC-49 **riscritto** sullo stelo (AC-134), AC-59 **metodo corretto** (distanza fra centri, non riquadri allineati), nuove asserzioni AC-101/103/104/105a/105c/136/137.

### Come ho risposto ai finding
- **Critic F3 (AC/MC):** tacche con etichetta fuori fascia, nessun disco (D20). Il markup distingue `.angle-tick` da `.natal-marker`; test dedicato.
- **Critic F4 (stile linee + hover/focus):** colore per aspetto **distinguibile senza colore** (dash + label), opacità per tier (AC-139), hover/focus che evidenzia **solo** le linee del marcatore (AC-141).
- **Critic F10 (cancellazione, banner in colonna destra, AC-120, legenda):** `eraseAll` coerente (AC-143); banner di verifica nella colonna destra; particelle senza lampo (alpha 0,08, cap 4 strati); legenda riscritta (AC-148).
- **Critic F11 (`dirty`), AC-141/142/144/145/146:** implementati come da criterio.
- **Destroyer (Step 6):** non eseguito in questo ciclo (nessun input nuovo; rischio avversario basso, come da Step 3).

### Build
`node tools/build.mjs` → `transiti.html` **240,584 B** (baseline ciclo 001: 212,040 B; **Δ = +28,544 B ≈ +27,9 KB ≤ 30 KB**, AC-132), SHA-256 `8748159ADC401C4D80911E89C5211A8FA0BC7D967A3F07BDF8E217249239C01B`, vendor invariato `F41139…D14E6`, `seam OK`.

**Confidence:** High sul comportamento (letto dal codice e provato in harness); Medium sulla geometria dei glifi e sull'alpha delle particelle (un solo browser); Low sull'AC-138 negli stellium (dichiarato).

## Step 8 — Optimizer

[OPTIMIZER]: Cosa si può togliere senza perdere valore? Ho contato parti e rimisurato la dimensione.

**Rimosso (e verificato che non serviva):** i campi `num` (10+2), le classi `.disc-num`/`.cell-num` e i testi numerici nella ruota e in tabella; l'elenco `legend-signs` duplicato (assorbito dalla legenda zodiacale unica); il secondo elenco "ELEMENTO · MODALITÀ" scritto a mano (AC-105b mantiene **una** funzione).

**Aggiunto e giustificato:** **un** modulo (`src/fx.js`, ~150 righe, nessuna dipendenza) — richiesto da D13/D14 (particelle decorative **senza** CDN). È l'unica accrescita architetturale; non introduce dipendenze, non legge lo Snapshot, non tocca il nucleo.

**Performance:** la de-overlap è O(n log n) per anello (n ≤ 10): nessun O(n²) residuo. Le particelle si disegnano in **4 path** (uno per elemento), non 260 chiamate `arc`/`fill` separate: 260 `arc` + 4 `fill` per frame. Ridimensionare la finestra **non** reinizializza la simulazione (posizioni in unità viewBox).

**Costo:** +27,9 KB sul file spedito (≤ 30 KB). Le particelle aggiungono ~30 fps × ~300 operazioni; ferme di default se `prefers-reduced-motion`.

**Nessun'ulteriore semplificazione proposta.** Le parti che restano (tre anelli, glifi nei dischi, legenda) sono essenziali rispetto al problema (D9/D10). Non tocco il nucleo di calcolo.

## Step 9 — Scientist

[SCIENTIST]: Verifico ogni affermazione che conta; dichiaro dove l'evidenza manca.

### Metodo ed esito (tutto ricomputato sul **build corrente**)
| Prova | Comando / file | Esito |
|---|---|---|
| Unità del nucleo (T1) | `node tests/core.test.mjs` | **36 PASS / 0 FAIL** |
| Effemeridi (T1) | `node tests/ephemeris.test.mjs` | **6 PASS / 0 FAIL** (errore peggiore invariato) |
| Statica sul file spedito (T5/T2/P5) | `node tests/static.test.mjs` | **9 PASS / 0 FAIL** (0 primitive di rete, 1 anchor, CSP, 0 `innerHTML`, seam, vendor) |
| Vista (DOM reale, Edge headless) | `view_harness.html` | **16 PASS / 0 FAIL** |
| Interazione (click/hover/tastiera/360) | `interaction_harness.html` | **PASS** (AC-47/51/39/54/55/57; 13 righe / 13 linee; a 360 px nessun overflow) |
| Rete (T3) | `network_harness.html` | **PASS** (`resourceEntries = 0`) |
| Console (NRC T6) | `step9-console.html` | **0 errori** in ~6 s di vita della pagina |
| Layout + simboli + alpha | `step9-measure.html` | vedi sotto |
| Contrasto (AC-115/116) | `step9-contrast.mjs` | **44 PASS / 0 FAIL** |

### Misure dirette (Edge 157 headless, `[MISURATO]`)
| Viewport | ruota intera in viewport | scala | font reso simbolo | inchiostro reso | overflow orizz. | alpha max canvas |
|---|---|---|---|---|---|---|
| 1280×720 | **sì** (top 127, bottom 687) | 0,875 | **17,5 px** | **11,4 px** | no | **20/255 = 0,078** |
| 1366×630 | **sì** (127–597) | 0,734 | **14,7 px** | 9,5 px | no | 0,078 |
| 1920×1080 | sì | 1,000 | 20,0 px | 13,0 px | no | 0,078 |
| 360×640 | sì (219–546) | 0,511 | **10,2 px** | 6,6 px | no | 0,078 |

**AC-109** soddisfatto a 1280×720 e 1366×630 (colonna singola e due colonne). **AC-119a/b/c** soddisfatti alle soglie richieste. **AC-120b** con ampio margine (0,078 ≪ 0,35).

**AC-105c (DOM, SVG reale):** per **24 rotazioni** × 12 settori, i quattro angoli del riquadro del blocco nome+glifo restano tra i raggi 246–300 con ≥ 1 u di margine e dentro il settore; **0 fallimenti**, margine minimo 6,33 u (Capricorno a 270°). Questo **sostituisce** la prova Node 1-D dello Step 3 bis per lo stesso requisito (più forte: misura il riquadro reale dopo `rotate()`).

**AC-137 (DOM):** su un cluster sintetico di 6 transiti in 10°, spostamento massimo **1,9°** (≤ 12). Il caso peggiore su 3.000 istanti reali (dal modello dello Step 3 bis, stesso algoritmo) resta ≤ 10,4° transiti / ≤ 23,1° natali.

**AC-123 (particelle):** con `setRunning(false)` → **0 frame** aggiunti; con `setRunning(true)` e rAF pilotato → frame crescenti (+79). rAF reale non avanza in Edge headless `--virtual-time-budget` (limite del banco di prova, non del prodotto), quindi ho pilotato il loop con un `requestAnimationFrame` sostitutivo.

### Difetto trovato e corretto **durante** la verifica (trasparenza)
La prima build dipingeva i dischi a 180° dalla longitudine vera: `assignLanes` ragiona in **longitudini**, ma il disco era posizionato con `polar(r, lon)` invece di `polar(r, thetaFor(lon, rot))`. Trovato dall'asserzione **AC-137** dell'harness (179,4° di scarto) e corretto in `src/view.js`; dopo la correzione AC-49 = 0,000° e AC-137 = 1,9°. La verifica ha quindi **fatto il suo lavoro**.

### Correzione di metodo dichiarata
**AC-59.** Il test del ciclo 001 usava i **riquadri allineati** (`getBBox`): con dischi Ø 28 due dischi **adiacenti in diagonale** risultano "sovrapposti" pur non essendolo. Ora l'asserzione è sulla **distanza fra i centri ≥ 2R** (la definizione reale di sovrapposizione di cerchi); i riquadri restano come **informazione**. Non è un indebolimento: è la correzione di un proxy grossolano, ed è registrata.

### Non verificato (PENDING_HUMAN)
- Firefox e Chrome (T9, NRC-H-003); inchiostro dei glifi con font diversi.
- Confronto `measureText` vs ritaglio-screenshot letto da un agente diverso.
- Alpha particelle a 60 Hz reali / GPU diverse; AC-126 (colore per zona) verificato solo per equivalenza di funzione (`V.lonAtTheta` è l'inversa di `V.thetaFor`, usata dagli stessi settori).
- Leggibilità del testo tangenziale con persone.

**Confidence:** High su tutto ciò che è stato misurato in questo ambiente; Medium sulle soglie dei glifi; l'AC-138 sugli stellium resta **non verificabile** (D19).

## Step 10 — Librarian

[LIBRARIAN]: Aggiorno il sistema informativo. Nessuna nuova categoria: aggiorno artefatti esistenti e ne creo uno per il ciclo.

**NRC (`memory/validation/non_regression_checklist.md`)** — voci aggiunte:
- **Type-A**:
  - A-NRC-002: `node tests/core.test.mjs` (36/0), `tests/ephemeris.test.mjs` (6/0), `tests/static.test.mjs` (9/0).
  - A-NRC-003 (vista/DOM, AC-101/103/104/105a/105c/136/137/49/59): `view_harness.html` rigenerato da `tools/make_view_harness.mjs`, **16/0**.
  - A-NRC-004 (interazione AC-47/51/39/54/57 a 1280 e 360): `interaction_harness.html` → PASS.
  - A-NRC-005 (rete AC-02): `network_harness.html` → 0 richieste.
  - A-NRC-006 (AC-115/116): `node .swhouse/cycles/evidence-002/step9-contrast.mjs` → 44/0.
  - A-NRC-007 (AC-109/119/120b): `step9-measure.html` (tabella viewport vs scale/font/alpha).
- **Type-H**:
  - H-NRC-004: Firefox e Chrome su tutti i punti precedenti (T9).

**Decisioni (`memory/decisions/`)** — nuovo file `2026-11-19-cycle-002-dark-ui-glyph-wheel.md`: sostituisce l'ADR D-004 (dischi numerati) con **dischi a glifo + zodiaco per elemento/modalità + tema scuro + particelle decorative native**.

**Pattern (`memory/patterns/`)** — aggiornato `transit-aspect-snapshot.md` con il **pattern di layout a corsie** (longitudine vera su stelo, disco spostato per de-overlap, `thetaFor` in fase di disegno — l'errore del 180° è registrato come trappola).

**Errore (`memory/errors/`)** — nuovo `2026-11-19-cycle-002-lane-angle-unit-mismatch.md`: "longitudine vs angolo-schermo": `assignLanes` lavora in longitudini, `polar` vuole l'angolo-schermo; serve `thetaFor` **una sola volta**, al disegno.

**Docs (`docs/MAP.md`)** — aggiunta la riga `src/fx.js` (modulo decorativo) e `last_verified: 2026-11-19`.

**Validation matrix** — resta `provisional` (nessun VALIDATOR separato); arricchita con i target di questo ciclo per la vista.

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Valuto il **processo**, non il prodotto.

**Punteggio del processo: 4/5.** Il protocollo ha retto: la criticità (glifi nel grafico) è stata **misurata prima** di scrivere codice di rendering, e la verifica ha **catturato un difetto reale** (il 180°). Due aspetti costano un punto:

1. **Cicli di criterio.** AC-105, AC-119, AC-120 e AC-136/138 hanno richiesto **due Step 2 bis**. Causa: i criteri di **geometria del testo** sono stati scritti prima di misurare la larghezza reale dei nomi. Raccomandazione: quando un criterio dipende da una metrica fisica (larghezza del testo, inchiostro), lo **Step 2 deve includere la misura** o nascondere il criterio dietro un'interfaccia che l'Architect può risolvere (come avvenuto con "la soluzione è dell'Architect").
2. **Attrito di banco.** PowerShell in locale `it-IT` converte `29.5` in `"29,5"` → `Number()` = NaN (già registrato allo Step 3 bis). E `--dump-dom` non avanza i frame rAF: un banco che sembra rotto ma non lo è. Raccomandazione: uno **script di banco condiviso** in `tools/` (run headless + harness DOM) invece di ricrearlo ogni ciclo.

**Voti di reputazione:** nessun intervento eccezionale oltre soglia; **0 voti** (come il ciclo 001). Il difetto del 180° **non** è una colpa da voto negativo: è la verifica che ha funzionato.

**Proposta (Article 11, non adottata qui):** aggiungere al protocollo, per i cicli di **sola valutazione**, la possibilità di un "banco di misura condiviso" come artefatto dello Step 3 bis.

## Step 12 — Arbiter

[ARBITER]: Leggo tutti gli 11 passi e decido.

**Decision: ACCEPTED (con una condizione).**

**Rationale.** Il ciclo chiedeva di rendere `transiti.html` più diretto e leggibile e di integrare il linguaggio dello zodiaco; la consegna lo fa con **evidenza misurabile**: i simboli sono **nel grafico** (20 dischi a glifo, nessun numero), i punti natali stanno **nell'anello interno**, i transiti in quello esterno, i segni portano **colore per elemento + nome + glifo**, gli assi AC/MC sono **tacche** distinte dai dischi, e il primo schermo a 1280×720 contiene la **ruota intera** (verificato: 127–687 px). Non è un giudizio di gusto: **AC-109, AC-119, AC-120, AC-115/116, AC-105c, AC-137 e AC-49** sono stati provati sul **DOM reale** e passano, e un difetto geometrico reale (il 180°) è stato scoperto e corretto proprio grazie a queste asserzioni. La dimensione cresce di **27,9 KB** (≤ 30 KB) con **un solo** modulo nuovo e **zero** dipendenze o richieste di rete, quindi il costo è proporzionato al valore. L'unico requisito non soddisfatto è **AC-138(c)** sugli stellium, ma è stato **riformulato dall'operatore** (D19) e la sua mancanza è coperta da AC-141 e dalla tabella: non è un difetto nascosto, è un limite dichiarato e accettato dal committente.

**Condizione (blocca la chiusura solo per il non-verificato).** Resta **PENDING_HUMAN** la prova su **Firefox/Chrome** (T9, H-NRC-004) e il controllo dell'inchiostro dei glifi con font diversi. La decisione **non** è subordinata a un nuovo ciclo se l'operatore accetta il rischio dichiarato; se un browser fallisce AC-115/119, si apre un ciclo S (Sprint) di correzione.

**Fuori dal verdetto:** l'architettura del nucleo di calcolo è invariata; nessun test perso; nessun file di `src/` del nucleo (`ephemeris`, `houses`, `timeres`, `engine`, `describe`) toccato.

**Repo:** `transiti.html` 240,584 B, SHA-256 `8748159ADC401C4D80911E89C5211A8FA0BC7D967A3F07BDF8E217249239C01B`.

## Chiusura del ciclo

[COORDINATOR]: Ciclo 002 chiuso (status `closed`, 2026-11-19), decisione **ACCEPTED**.

- **Step eseguiti (Track M):** 1 · 2 · 2 bis (×2) · 2 ter · 3 · 3 bis · 4 · 5 · 7 · 8 · 9 · 10 · 11 · 12. **Step 6 (Destroyer) saltato** per decisione dello Step 3 (nessun input nuovo, rischio avversario basso). Tutte le intestazioni dei 12 passi sono presenti.
- **Artefatto spedito:** `transiti.html`, 240,584 B, SHA-256 `8748159A…C01B` (vendor invariato).
- **Azioni di chiusura:** `reputation/history/cycle-002.yaml` creato (0 voti); `metrics/summary.yaml: total_cycles: 2`; `reputation/scores.yaml` invariato (nessun voto); memoria aggiornata (decisione, errore, pattern, NRC, validation matrix, `docs/MAP.md`).
- **Ereditato (PENDING_HUMAN):** NRC-H-006 (Firefox/Chrome) e le parti umane di NRC-H-001/002/005; T9 aperto. Non bloccano la decisione perché dichiarati e accettati.
