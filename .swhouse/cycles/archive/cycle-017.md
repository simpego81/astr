---
cycle: 017
status: closed
opened: 2026-12-02
closed: 2026-12-02
track: "F — Full (nuovo modulo `lab3d/src/ga/`, nuovo artefatto di ricerca, fitness su osservatore congelato)"
problem: >
  P3 dei requisiti v2 (§Algoritmo genetico). Serve l'algoritmo genetico: genoma che descrive i parametri del
  sistema, popolazione casuale valida, selezione, elitismo, crossover, mutazione (valori E struttura), controllo
  della diversità, archivio delle generazioni, riproducibilità con seed, ripresa dopo interruzione. La fitness
  deve essere una misura euristica del ciclo Fuoco->Terra->Aria->Acqua->Fuoco basata SOLO sull'evidenza
  dell'emergenza (l'osservatore congelato 704f3459), non su una regia. Serve inoltre che il risultato sia
  valutato su seed tenuti da parte, perche' il ciclo 010 ha gia' mostrato un GA che sovradattava i seed di screening.
---

# Ciclo 017 — P3: algoritmo genetico sul ciclo emergente

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 017. Lo Step 1 inquadra; non propone soluzioni.

**Track: F.** Modulo nuovo (`lab3d/src/ga/`), nuovo artefatto di ricerca, e tocca l'interfaccia della pagina, il build e la verifica: tutti i 12 step.

**Confidence:** High sul framing. **Medium sull'esito**: il ciclo 010 ha già chiuso un GA che sembrava buono e peggiorava sui seed nuovi; il ciclo 012 ha mostrato che il vecchio modello non produceva l'ordine dei regimi. Qui il modello produce il ciclo (9/9 seed), quindi il GA ha qualcosa da ottimizzare — ma un primo giro di ricerca **non converge**, e va presentato per quello che è.

### Decisioni e stato ereditati
- **D-015-REQ:** requisiti v2 = riferimento; `GEN_ALGO_req.md` superato (quindi il vettore di fitness multi-obiettivo "a 7 componenti" è un riferimento storico, non un obbligo: l'obbligo v2 è *"misura euristica del ciclo, basata solo sull'evidenza dell'emergenza"*).
- **C-1602 (ciclo 016):** GA sul rilevatore congelato + gate di maggioranza per fase, elitismo, crossover, mutazione, archivio, livelli L1→L2.
- **C-1603 (ciclo 016):** prima di P3, robustezza N=500–1000 — **aperta**. Il costo misurato (500 ms/s a N=800) dice che la valutazione del GA deve girare a N basso e in background.
- **C-1601:** giudizio visivo. L'Owner ha scritto **"pagina bella"** (2026-12-02): il criterio estetico del rendering è **soddisfatto**; le tre domande U1/U2/U3 restano senza risposta esplicita e vengono **trasferite** al GA come obiettivi misurabili (durata dell'Acqua, coesione del moto in Aria), così non restano appese a un giudizio.
- **C-1604:** costo con GPU reale — resta `PENDING_HUMAN`.
- **Osservatore `704f3459` congelato** (vincolo di ciclo 015, riconfermato C-1505).
- **D-015-VIEW:** un individuo alla volta, tempo accelerato.

### Problem statement
1. Non esiste fitness: senza di essa "migliore" non è definito e il GA non ha direzione.
2. `lab3d` non ha popolazione, selezione, mutazione, archivio, né ripresa: tutto da costruire.
3. La pagina è un'applicazione a un solo individuo: il GA deve girare **senza bloccare** il rendering (requisiti v2: "rendering live dell'algoritmo"), ma il costo dice che non può girare nel thread della scena.
4. Rischio noto (ciclo 010): **sovradattamento ai seed di screening**. Serve una separazione dichiarata a priori tra seed di **selezione** e seed **tenuti da parte**, con il criterio di accettazione deciso prima.

### Why now
È P3: i requisiti v2 chiedono che le combinazioni migliori siano "individuate attraverso l'ottimizzazione evolutiva", e il modello di P1/P2 è ora abbastanza stabile per essere ottimizzato (7 cicli osservati, costo misurabile).

### Scope
**In:** (i) `lab3d/src/ga/fitness.js` — misura del ciclo dall'osservatore congelato, con pavimenti obbligatori per fase e flag anti-scorciatoia; (ii) `lab3d/src/ga/evolve.js` — popolazione, torneo, elitismo, crossover, mutazione di valori e struttura, controllo di diversità, livelli L1→L2, archivio (storico + non dominati), export/import della corsa; (iii) esecuzione in **Web Worker** con la scena reattiva, e percorso **sincrono** identico per la verifica senza driver; (iv) pannello GA nella pagina (avvio/pausa, progresso, grafico, archivio, "mostra questo individuo"); (v) `lab3d/tools/run-ga.mjs` per una corsa in Node; (vi) verifica: miglioramento misurato in Node e in pagina, e valutazione del migliore su **seed tenuti da parte**, con il criterio deciso qui.
**Out:** robustezza di scala N=500–1000 (C-1603, resta condizione per il ciclo successivo ma viene **misurata** per il costo); modifica dell'osservatore o della fisica; `lab/`; il resto del repo; Pareto "pieno" con selezione multi-obiettivo NSGA (rimandato: qui selezione a somma pesata con pavimenti, vettore conservato).

**Complexity estimate:** High. **Rationale:** un ottimizzatore su una simulazione costosa, con il rischio già noto di risultato che non regge fuori campione.

### Criterio di accettazione deciso PRIMA di cercare (anti-sovradattamento, ciclo 010)
| Ruolo | Seed | Uso |
|---|---|---|
| **Selezione** (livello 1) | `11` | valutazione di ogni individuo a ogni generazione |
| **Selezione** (livello 2) | `11, 22` | rivalutazione dei migliori |
| **Tenuti da parte** | `909, 1111, 1313` | **mai** usati per selezionare; solo per la decisione finale |
| Baseline di confronto | preset `C15B` | stessa configurazione, stessi seed |

Il GA è **accettato come miglioramento** solo se il suo migliore, **valutato sui seed tenuti da parte con la stessa configurazione**, supera il preset `C15B`. Un miglioramento solo sui seed di selezione **non** vale (è il caso che ha fatto scartare il GA del ciclo 010).

### Context check
- **Memory:** `patterns/2026-11-30-cycle-010-hierarchical-fitness-phase-floors.md` (fitness con pavimenti per fase, mai una sola metrica), `patterns/2026-12-01-cycle-012-probe-existence-before-optimising.md` (esistenza prima dell'ottimizzazione: risolta nel 015), `errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md`, `decisions/2026-12-02-cycle-015-lab3d-solar-charge-model.md`, `decisions/2026-12-02-cycle-016-lab3d-live-page.md`, `knowledge/lab3d-solar-charge-cycle.md` (periodo ~15 s, costo, osservatore).
- **Validation matrix:** target L3-3 VERIFIED; L3-4 PENDING_HUMAN (il rendering è piaciuto; restano U1/U2/U3 come obiettivi, non come gate); nuovi target **L3-5** (GA in Node) e **L3-6** (GA in pagina, percorso sincrono).
- **NRC H-item check:** file modificati: `lab3d/**`, `.swhouse/**`, `docs/**`. Moduli NRC (`transiti.html`, `src/`, `vendor/`, `tests/`, `tools/`, `site/`, `lab/`): **nessuno toccato** ⇒ nessun module trigger. Age trigger: H-001…H-011 **sospesi** (D-013-HSUSP) ⇒ chiusura al massimo ACCEPTED WITH CONDITIONS.
- **Cognitive diversity note:** single-model, single-session; Steps 4, 5, 6 inline (dichiarato). Da valutare dopo lo Step 6.

### Prossimo passo
Step 2 — Product Owner.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium-High. **Assumptions:** l'Owner accetta che una prima corsa **non** converga; "migliore" = supera C15B sui seed tenuti da parte; il tempo di calcolo disponibile è di **ore in background**, non di giorni.

**Value.** *Chi:* l'Owner (ha chiesto "trovare mediante algoritmo genetico la combinazione ottimale di forze"). *Valore:* la pagina diventa uno **strumento di ricerca**, non solo una vetrina; nascono genomi confrontabili e riproducibili. *Costo del non farlo:* il progetto resta a un individuo scelto a mano, e U1/U2/U3 restano giudizi senza misura.

### Acceptance criteria — contenuto
| ID | Criterio (binario, osservabile) | Priorità |
|---|---|---|
| AC-1701 | **Fitness dall'osservatore congelato.** Ogni punteggio deriva solo da `Observer` (`704f3459`) applicato allo stato simulato; nessun accesso ai geni, nessun timer. Test: due individui con lo stesso genoma hanno lo stesso punteggio; un individuo alterato nel genoma **non** cambia il punteggio a parità di seed e stato (la fitness non legge la regia). | Must |
| AC-1702 | **Pavimenti per fase.** Se una fase non compare (o compare in monopolio), il punteggio riceve una penalità fissa e decisiva, non proporzionale: test con sequenze sintetiche (manca l'Acqua → gate). | Must |
| AC-1703 | **Anti-scorciatoia.** `nan`, particelle fuori dal box, "congelato" (velocità ~0 sostenuta) e "rigido" (legami che non si rompono mai) invalidano o penalizzano; test che **deve fallire** su un caso costruito ad arte. | Must |
| AC-1704 | **Operatori completi.** Popolazione casuale valida, torneo, elitismo, crossover, mutazione di **valori** (perturbazione gaussiana + salto grande su una frazione) e di **struttura** (promozione L1→L2 con i nuovi geni al valore neutro). | Must |
| AC-1705 | **Diversità.** Se il migliore ristagna per `stallGens`, la popolazione inietta individui casuali; il numero di iniezioni è registrato nella storia. | Must |
| AC-1706 | **Riproducibilità e ripresa.** Una corsa è deterministica da `(seed, config)`; `exportRun`/`importRun` salvano e riprendono popolazione, storia, archivio e generazione senza perdita (test: due passi dopo la ripresa = due passi diretti). | Must |
| AC-1707 | **Archivio.** Ogni generazione lascia `{gen, best, mean, reinjected, level}`; l'archivio conserva i **non dominati** su `(cicli, fase minima, robustezza)`, con tetto. | Must |
| AC-1708 | **Multi-fedeltà.** Livello 1 (screening, N basso, t breve, 1 seed) per ogni individuo; livello 2 (N e t maggiori, 2 seed) per i migliori; livello 3 (**seed tenuti da parte**) solo per la decisione finale. | Must |
| AC-1709 | **La pagina resta reattiva.** Il GA gira in un **Web Worker**; la scena continua a girare; pausa/interruzione; avanzamento visibile (generazione, migliore, grafico). | Must |
| AC-1710 | **Percorso sincrono verificabile.** `#gatest&gens=&pop=` esegue la stessa `Evolve` **nel thread principale** e pubblica in `<pre id="gatest">` l'esito (generazioni, migliore, storia): è ciò che la verifica senza driver legge. | Must |
| AC-1711 | **Confronto onesto.** Il rapporto finale confronta il migliore del GA e il preset `C15B` **sugli stessi seed tenuti da parte**, con lo stesso numero di particelle e durata; il verdetto (migliora / non migliora) è registrato qualunque sia. | Must |
| AC-1712 | **Costo** per individuo e per generazione, a N=120 e N=200, in Node e in pagina. | Should |
| AC-1713 | **Nessun numero senza evidenza** in `evidence-017/`. | Must |

**Resa visiva.** AC-1714: fotogrammi del migliore del GA in `evidence-017/frames/` — *Should*. AC-1715: il giudizio estetico finale resta **PENDING_HUMAN (Owner)** — *Must*.

**UX Coherence Check**
| Q | Risposta |
|---|---|
| Q1 stato inconsistente | Sì: avviare una seconda ricerca mentre la prima gira. Mitigazione: i controlli GA (Avvia/Interrompi) sono mutuamente esclusivi; "Avvia" è disabilitato mentre gira; l'esito di una corsa interrotta è conservato. |
| Q2 input non valido → output sbagliato | Parametri numerici (popolazione, generazioni, N, t) con minimi/massimi e messaggio; il genoma importato passa da `validate`; il **riquadro del genoma resta l'import/export esistente**. |
| Q3 testo di stato che mente | Il pannello GA mostra generazione, valutazioni, tempo trascorso e stato (in corso / fermo / finito). Se il worker muore, l'errore è mostrato, non nascosto. |
| Q4 il colore è l'unico canale | Il grafico ha numeri accanto (migliore corrente, migliore assoluto). |
| Q5 "nessun individuo" indistinguibile da "rotto" | Il pannello dice esplicitamente "0 valutazioni" e "nessun miglioramento" invece di lasciare il grafico vuoto. |

**Fuori scope:** Pareto pieno (NSGA), robustezza di scala (C-1603), GPU reale (C-1604).

---

## Step 3 — Architect

[ARCHITECT]: *inline.*

**Confidence:** High sulla struttura; Medium sull'esito della ricerca.

### Decomposizione
| Componente | Responsabilità | File |
|---|---|---|
| Fitness | Punteggio e vettore da una simulazione, con pavimenti e flag. **Puro** (nessun DOM, nessun orologio: il tempo di parete lo misura il chiamante) | `lab3d/src/ga/fitness.js` |
| Evolve | Popolazione, operatori, livelli, diversità, archivio, export/import. **Puro** | `lab3d/src/ga/evolve.js` |
| Worker | Ospita `Evolve` fuori dal thread della scena; protocollo a messaggi | `lab3d/src/ga/worker.js` |
| Host (UI GA) | Avvia/ferma, riceve il progresso, aggiorna pannello e grafico, applica un individuo alla scena | `lab3d/src/ui/ga-panel.js` |
| Strumenti | Corsa in Node, confronto con C15B sui seed tenuti da parte | `lab3d/tools/run-ga.mjs` |

Dipendenze: `fitness` → `sim/*`; `evolve` → `fitness`, `genome`, `rng`; `worker` → `evolve`; `host` → worker (o `evolve` nel percorso sincrono). Nessuna dipendenza esterna.

### Fitness (misura del ciclo, non della regia)
Per ogni seed, con l'osservatore congelato:
- `occupied[q]` = frazione di tempo etichettata `q` (F/T/A/W); `phaseScore[q]` = trapezio: sale a 1 all'8% del tempo, cade se una fase monopolizza (> 50%);
- `cycles` = cicli completi `FTAWF`; `chain` = catena corretta più lunga / 4; `transitions` = transizioni corrette / transizioni totali;
- `regularity` = 1 − CV dei periodi (solo con ≥ 2 cicli); `cascade` = frazione di scariche innescate.
- **Flag:** `invalid` (NaN, fuori dal box), `frozen` (velocità media ~0 nell'ultimo terzo), `rigid` (legami rotti/quelli formati < 0,05), `monopoly`.
- **Pavimenti (obbligatori):** tutte e quattro le fasi viste con `phaseScore ≥ 0,5`, `cycles ≥ minCycle`, nessun flag. Pavimento violato ⇒ fattore **fisso** 0,15 sul punteggio, non proporzionale (pattern del ciclo 010).
- Aggregato su più seed: media, con penalità sulla dispersione; `robustness` = frazione di seed che passano i pavimenti.
- **Vettore conservato** per l'archivio: `{cycles, minPhase, robustness, cascade}`.

### Operatori e determinismo
- **Determinismo per costruzione, non per stato del generatore:** ogni decisione casuale usa `Rng.unit(seed, gen·4096 + slot, canale)`. Così `exportRun` non deve trasportare lo stato del generatore e la ripresa è esatta (AC-1706).
- Torneo di 3; elitismo 2; crossover uniforme con mescolamento per gene; mutazione gaussiana per gene con probabilità `mutRate` + salto grande su una frazione; clamp agli intervalli del genoma.
- **Livelli:** la corsa parte a L1 (13 geni); con ristagno di `levelUpGens` generazioni promuove a L2 (i 5 geni L2 partono dal valore neutro **più un piccolo rumore**, altrimenti resterebbero esattamente inerti e la ricerca non esplorerebbe la struttura).

### Approccio A — GA **in Web Worker**, percorso sincrono per la verifica (raccomandato)
**Pro:** la scena resta fluida (requisito "rendering live"); la stessa `Evolve` gira in Node, in Worker e in linea: **una sola implementazione**.
**Contro:** serve un `worker-src blob:` nella CSP e la creazione del worker da un blocco `<script type="text/plain">` già presente nel file; il percorso asincrono non è verificabile con `--dump-dom` (⇒ è il percorso sincrono a essere verificato, e il worker resta `PENDING_HUMAN` con prova a carico dell'Owner).

### Approccio B — GA nel thread principale, a pezzi per frame
**Pro:** nessun worker, nessuna CSP nuova, verifica diretta.
**Contro:** a ogni generazione la scena si **blocca** per decine di secondi: contraddice "rendering live di ciascun individuo". Non scelto.

### Approccio C — GA in Node, la pagina solo visualizza i risultati
**Pro:** il più economico da verificare.
**Contro:** i requisiti v2 chiedono che l'algoritmo sia **sulla pagina** ("Implementare l'algoritmo genetico sulla pagina HTML"). Non scelto come principale; resta come strumento (`run-ga.mjs`) per le corse lunghe, ed è **lo stesso codice**.

### Raccomandazione
**A**, con **C** come strumento complementare (stessa `Evolve`, così i risultati sono confrontabili). La verifica AC-1710 usa il percorso sincrono.

---

## Step 4 — Explorer

[EXPLORER]: *inline*.

**Confidence:** Medium.

1. **Riservare un budget di valutazioni, non di generazioni** (novità rispetto ad A). Si fissa il numero massimo di simulazioni (requisiti v2 §budget) e l'algoritmo **alloca** il budget: molto screening, poca validazione. *Pro:* il tempo di calcolo è una grandezza controllata, non un effetto collaterale. *Contro:* una generazione può finire a metà.
2. **Co-evoluzione di genoma e scenario** (sfida il framing): trattare come "gene" anche *quanti secondi* simulare per la valutazione, così il GA scopre da sé quanto serve per esprimere il ciclo. *Pro:* evita che una durata scelta male penalizzi un individuo lento. *Contro:* la fitness diventa non confrontabile tra individui valutati per durate diverse (rischio di scorciatoia: valutazioni sempre più corte). **Scartata**, ma la durata minima va **verificata** (test: un individuo valutato 20 s e 60 s deve avere lo stesso verdetto sul pavimento dei cicli).
3. **Primo principio diverso: niente genoma, ma "forze come reazione"** — invece di cercare parametri, cercare **poche funzioni** (es. la soglia di carica come funzione della distanza media) con programmazione genetica. *Pro:* spazio più piccolo e più interpretabile. *Contro:* cambia il formato del genoma e dei preset: fuori perimetro in P3, che deve ottimizzare il modello esistente.
4. **Novelty search** invece del punteggio: premiare individui *diversi* per comportamento (spettro dei regimi), senza obiettivo. *Pro:* evita gli ottimi locali che il ciclo 010 ha mostrato. *Contro:* nessuna garanzia sul ciclo; resta un'idea per un ciclo futuro.

**Da portare avanti:** 1 (budget di valutazioni) come implementazione; la verifica di durata minima da 2.

---

## Step 5 — Critic

[CRITIC]: *inline.*

| # | Debolezza | Severità | Mitigazione |
|---|---|---|---|
| C1 | **Fitness degenere**: un individuo che oscilla sfarfallando tra le etichette può accumulare transizioni corrette | High | La permanenza minima (0,3 s) è già nell'osservatore; aggiungere alla fitness il controllo che `cycles ≥ minCycle` e i pavimenti per fase; test con sequenze rumorose sintetiche |
| C2 | **Pavimenti che si annullano a vicenda**: 4 pavimenti + 1 sul ciclo rendono quasi tutti gli individui a fattore 0,15, e la selezione diventa un sorteggio | High | Il fattore di pavimento è **fisso ma monotono** nel numero di pavimenti violati (0 violati = 1,0; 1 = 0,4; 2 = 0,15; ≥3 = 0,02), così c'è comunque gradiente; la storia riporta quanti individui hanno i pavimenti passati (altrimenti non lo si saprebbe) |
| C3 | **Screening troppo corto**: 20 s possono non contenere un ciclo completo ⇒ tutti a zero | High | Livello 1 con `t = 20 s` e `minCycle = 1`; **misurare** quanti individui passano i pavimenti all'inizio (se ~0, il livello 1 è inutile: alzare `t`) — è il primo esperimento dello Step 7 |
| C4 | **Runtime nel browser**: a 24 individui × 20 s × 60 ms/s la generazione costa ~30 s e nel worker può essere più lento | Medium | Misurare (AC-1712); default prudenti (pop 16, screening `t = 20 s`, N = 120); budget di valutazioni con tetto |
| C5 | **Determinismo tradito dagli operatori**: usare `Math.random` per il torneo | Medium | Vietato dal seam di purezza (`build.mjs` rifiuta `Math.random` anche in `ga/`); tutti i sorteggi da `Rng.unit(seed, gen, canale)` |
| C6 | **Ripresa non esatta**: salvare la popolazione ma non la configurazione di fedeltà | Medium | `exportRun` salva anche `config` e `history`; test di equivalenza (AC-1706) |
| C7 | **Il migliore "sembra" buono sui seed di selezione** (ciclo 010) | High | Seed tenuti da parte fissati allo Step 1; il confronto con C15B è **obbligatorio** e con lo stesso codice |
| C8 | **Peso del costo nella fitness** che spinge verso individui spenti | Medium | Il costo **non** entra nel punteggio di selezione: è solo riportato |
| C9 | **Archivio dei non dominati** che cresce senza limite | Low | Tetto (24) e scarto del più "affollato" (distanza minima negli obiettivi) |

**Ranking per rischio (alto → basso):** C3, C1, C2, C7, C8, C4, C5, C6, C9.
**Inaccettabili:** nessuno con le mitigazioni.
**UX Q3/Q5:** stato della ricerca sempre esplicito (generazione, valutazioni, tempo, motivo dell'interruzione); "0 valutazioni" e "nessun miglioramento" scritti, non lasciati al grafico.

---

## Step 6 — Destroyer

[DESTROYER]: *inline.*

| # | Attacco | Esito con il progetto | Contromisura |
|---|---|---|---|
| D1 | **Fitness che premia il non-movimento**: un sistema congelato ha legami stabili e "Acqua" perfetta | Possibile | `frozen` (velocità media ~0) e `rigid` (legami mai rotti) ⇒ pavimento violato; test dedicato che deve **fallire** su un genoma congelato costruito ad arte |
| D2 | **Fitness che premia il caos**: particelle velocissime = "Fuoco" sempre, 4 cicli con etichette sfarfallanti | Possibile | Permanenza minima + monopolio + `cycles` richiesti; test su sequenza sintetica alternata a caso ⇒ 0 cicli (già in `observer`) |
| D3 | **Sovradattamento ai seed di selezione** (ciclo 010) | Rischio reale | Seed tenuti da parte `909/1111/1313`; confronto obbligatorio con C15B |
| D4 | **Mutazione che esce dagli intervalli** e crea genomi non validi | Coperto | `validate` a ogni figlio; clamp negli intervalli; test |
| D5 | **Ripresa che riproduce una corsa diversa** | Coperto se il determinismo è per costruzione | Test AC-1706 |
| D6 | **Il GA "migliora" solo perché valuta più a lungo o con più particelle** | Possibile | Il confronto finale usa la stessa configurazione per GA e C15B |
| D7 | **Worker che muore** e la pagina resta a "in corso" per sempre | Possibile | `onerror` del worker ⇒ stato "errore" visibile; il percorso sincrono non dipende dal worker |
| D8 | **Archivio con genomi non riproducibili** (manca la versione del motore) | Possibile | L'archivio salva `engine`, `observerHash`, `config` e `seed` di valutazione |

**Verdetto:** il progetto sopravvive **solo** con D1, D2, D3, D5, D6 implementati e messi a test. Sono obbligatori per lo Step 7. Non ho trovato un modo di falsificare il *confronto* senza falsificare i dati, che è coperto da AC-1711.

### Nota di diversità cognitiva (Step 1)
- Step 4: il **budget di valutazioni** (invece che di generazioni) e la verifica di **durata minima** sono aggiunte non presenti nella struttura.
- Step 5: C2 (i pavimenti si annullano a vicenda → la selezione diventa un sorteggio) è un difetto che l'Architect aveva introdotto con i pavimenti del ciclo 010 applicati a 4 fasi; C3 (screening troppo corto ⇒ tutti a zero) è il rischio concreto.
- Step 6: D1/D2 (scorciatoie congelato/caotico), D6 (confronto a parità di configurazione), D8 (riproducibilità dell'archivio).
- Step 3: la scelta del worker con **percorso sincrono identico** è ciò che rende verificabile ciò che altrimenti non lo sarebbe.

---

## Avanzamento 1 — primo esperimento (Critic C3) e primo giro di ricerca

[COORDINATOR]: Due risultati **prima** di scrivere l'algoritmo definitivo.

**Esperimento dei pavimenti** (`evidence-017/floors-experiment.json`, `--experiment floors --k 10`):
| Individuo | Punteggio L1 (t = 20 s) | Pavimenti | Cicli |
|---|---|---|---|
| **C15B** | **0,841** | sì | 1 |
| 10 casuali | 0,000–0,066 | no | 0 |

Con una popolazione **puramente casuale nessuno** ha un ciclo: non c'è gradiente, quindi un GA così non può salire. Motivazione **misurata** (E-1703) per l'inizializzazione `seeded` (C15B + jitter + 2 casuali per diversità), con `init: 'random'` disponibile per la lettura letterale del requisito.

**Primo giro (6 generazioni, pop 16, screening sul solo seed 11)** — `run-g6-s7-p16.json`:
| | Migliore (screening) | Seed tenuti da parte {909,1111,1313} |
|---|---|---|
| gen 0 | 0,842 | |
| gen 5 | **0,995** | |
| verdetto | | **GA 0,471 contro C15B 0,968 → NON migliora** (1,3 cicli contro 3,0; pavimenti non passati) |

L'algoritmo funziona e **sovradatta il seed di screening**, esattamente come nel ciclo 010. Il difetto trovato strada facendo (E-1701): gli operatori **azzeravano** i geni L2 (`mu`, `cBond`) — necessari al ciclo — e ogni figlio di C15B nasceva morto (media 0,04). Corretto.

---

## Step 7 — Builder

[BUILDER]: *inline.*

**Confidence:** High sulla meccanica e sulla verifica; il **verdetto scientifico** è nello Step 9.

### Consegnato
| File | Contenuto |
|---|---|
| `lab3d/src/ga/fitness.js` | Misura del ciclo dall'osservatore congelato: trapezio per fase (presente da 8%, in monopolio oltre 50%), cicli, catena, transizioni corrette, regolarità del periodo, cascata; flag `invalid`/`frozen`/`rigid`/`monopoly`; **pavimenti obbligatori** con fattore fisso 1/0,4/0,15/0,02 (C2: resta un gradiente); penalità sulla dispersione tra seed. Puro |
| `lab3d/src/ga/evolve.js` | Popolazione (**`seeded`** per difetto), torneo, elitismo, crossover, mutazione di valori e **struttura** (L1→L2), controllo di diversità per re-iniezione, archivio non dominato su `(cicli, fase minima, robustezza)`, storico per generazione, `exportRun`/`importRun`, budget di valutazioni. Determinismo **per costruzione** (`Rng.unit(seed, gen·4096+slot, canale)`). Puro |
| `lab3d/src/ga/worker.js` | Il GA fuori dal thread della scena; protocollo `start/step/stop/compare/export/import/best` |
| `lab3d/src/ui/ga-panel.js` | Pannello GA: configurazione, Avvia/Passi/Interrompi, stato, **grafico** (canvas) di migliore e media, archivio con "Mostra", confronto con C15B, elicottero di ripiego sincrono se il worker non è disponibile |
| `lab3d/src/app.js` | Integrazione del pannello, `#gatest`, `#gaworker`; il pannello GA non si costruisce nei modi di verifica; **genoma nell'indirizzo** `&g=<encodeURIComponent(JSON)>` (un individuo si condivide, si riproduce e si fotografa) |
| `lab3d/tools/build.mjs` | Assembla anche il **bundle del worker** (`GA_ORDER`) in un `<script id="ga-src" type="text/plain">`; seam di purezza esteso a `ga/`; rifiuta `Math.random`/`Date.`/`performance.`/DOM anche in `ga/` e i timer di scena |
| `lab3d/tools/run-ga.mjs` | Corsa in Node: esperimento dei pavimenti, corsa a N generazioni, confronto su seed tenuti da parte |
| `lab3d/tools/verify-page.mjs` | Nuove modalità `--ga` (GA in pagina, sincrono) e `--dom` (pannello, slider, worker), più `--genes <run.json>` e `--tag` per fotografare un individuo scelto |
| `lab3d/src/page.template.html` | CSP con `worker-src blob:` (necessario al Worker) |

`lab3d/lab3d.html` SHA-256 **`60C28D46F073D2D22A6A23B27E86ABFD47B73FD444DF59481C3CF8760706C30B`** (143 888 byte).

### Risposta a Critic e Destroyer
| Finding | Esito |
|---|---|
| C1 fitness degenere (sfarfallio) | Permanenza minima dell'osservatore + `cycles ≥ minCycle` + pavimenti per fase |
| C2 i pavimenti si annullano | Fattore **monotono** (1 → 0,4 → 0,15 → 0,02) e test che lo verifica; la storia riporta quanti individui passano i pavimenti |
| C3 screening troppo corto | **Misurato**: con popolazione casuale il livello 1 non discrimina (0/10) → inizializzazione seminata, motivata |
| C4 costo nel browser | Misurato (sotto); default prudenti; budget di valutazioni |
| C5 determinismo | `Math.random` **vietato dal build** in `ga/`; test di ripetibilità |
| C6 ripresa non esatta | Test: ripresa da export = corsa diretta (geni **e** punteggi) |
| C7 sovradattamento ai seed di selezione | Seed tenuti da parte fissati allo Step 1; il primo giro **è fallito** così (sotto); lo screening a 2 seed lo corregge |
| C8 costo dentro la fitness | Il costo **non** entra nel punteggio: solo riportato |
| C9 archivio senza limite | Tetto 24 + scarto del più affollato |
| D1 premia il congelato | Flag `frozen`/`rigid` + test che **deve** fallire su un genoma congelato (verde) |
| D2 premia il caos | Permanenza minima + monopolio + cicli richiesti |
| D3 sovradattamento | È **accaduto** ed è registrato con i numeri |
| D4 mutazione fuori intervallo | `validate` su ogni figlio + clamp + test |
| D5 ripresa diversa | Test di equivalenza |
| D6 confronto a parità di configurazione | `compare()` usa la **stessa** configurazione per candidato e C15B |
| D7 worker morto | `onerror` → messaggio esplicito; percorso sincrono indipendente |
| D8 archivio non riproducibile | La corsa esportata porta `engine`, hash osservatore, hash fitness, config e seed |

### Self-Test Log
```
Component: lab3d core (genome, engine, observer, palette, fitness, evolve)
Test method: node lab3d/tests/core.test.mjs          Actual: "66 PASS / 0 FAIL"   Result: PASS
Component: worker protocol
Test method: node lab3d/tests/worker.test.mjs        Actual: "9 PASS / 0 FAIL"    Result: PASS
Component: GA in Node (6 generazioni, pop 16, screening 1 seed)
Test method: node lab3d/tools/run-ga.mjs --gens 6 --pop 16 --seed 7
Actual: migliore screening 0,842 -> 0,995; seed tenuti da parte GA 0,471 contro C15B 0,968 (NON migliora)
Result: PASS (la macchina funziona; il risultato è negativo e registrato — vedi Step 9)
Component: GA in Node (stessa corsa, screening 2 seed)
Test method: node lab3d/tools/run-ga.mjs --gens 6 --pop 16 --seed 7 --seeds 11,22
Actual: migliore screening 0,842 -> 0,992; seed tenuti da parte GA 0,979 contro C15B 0,968 (MIGLIORA); cicli 4,33 contro 3,00
Result: PASS (evidence-017/run-2seed-screening.out.txt, analysis-2seed.txt)
Component: pagina (GA sincrono + pannello + worker)
Test method: node lab3d/tools/verify-page.mjs --ga --gens 2 --pop 8 ; --dom
Actual: --ga 7 PASS / 0 FAIL (18 valutazioni, miglioramento, archivio, confronto, pixel accesi);
  --dom 5 PASS / 0 FAIL (pannello, slider, nessun errore di rendering, il blob Worker risponde "started")
Result: PASS
Component: scena (non regressione dal ciclo 016)
Test method: node lab3d/tools/verify-page.mjs --times 14,26
Actual: 6 PASS / 0 FAIL (Fuoco caldo, Acqua freddo e verde, hash osservatore 704f3459)
Result: PASS
```

### Costo misurato (AC-1712)
| Configurazione | Per individuo | Per generazione (pop 16) |
|---|---|---|
| Screening N=120, t=20 s, 1 seed | ~1,3 s | ~40 s (Node) |
| Screening N=120, t=20 s, 2 seed | ~3,6 s | ~60–75 s (Node) |
| Validazione N=200, t=40 s, 2 seed | ~9 s | solo top-2 |
| Confronto finale N=200, t=60 s, 3 seed | ~18 s per individuo | 2 individui |
| GA **in pagina** (blob Worker, 2 generazioni, pop 8) | — | 37 s di evoluzione + 64 s di confronto (headless software) |

### Non risolto (dichiarato)
- Il percorso **Worker** in un browser reale non è osservabile con `--dump-dom` (il tempo virtuale non lo fa avanzare): resta `PENDING_HUMAN` con la pagina `lab3d.html#gaworker`. Il **protocollo** è testato in Node (9/9).
- La promozione a L2 è avvenuta all'ultima generazione: L2 è praticamente **inesplorato**.
- C-1603 (robustezza N=500–1000) resta aperta.

---

## Step 8 — Optimizer

[OPTIMIZER]: *inline.*

- **Rimosso:** l'idea iniziale di far **sostituire** il punteggio di screening con quello di validazione (E-1702): un solo punteggio per ruolo, `score` (screening, ranking) e `val` (validazione, registrato). Meno campi, meno confusione.
- **Semplificato:** niente NSGA pieno; l'archivio non dominato su 3 obiettivi è ~20 righe e copre il requisito "archivio delle soluzioni".
- **Reso più economico:** la cache per `(genoma, fedeltà)` evita di risimulare gli elitisti a ogni generazione (nella corsa a 2 seed: 184 valutazioni invece di ~250); il livello 2 non cambia la fedeltà di screening, quindi nessun costo aggiuntivo.
- **Ripiego utile:** se il blob Worker non è disponibile, il pannello usa lo **stesso** `Evolve` in modo sincrono (`Passi`), invece di non funzionare.
- **Da rivedere in un ciclo futuro:** (a) Pareto pieno con selezione multi-obiettivo; (b) novelty search (Explorer 4); (c) valutare più seed man mano che l'individuo sale (eliminazione progressiva) invece di 2 seed fissi; (d) il costo del confronto finale (64 s in pagina) suggerisce di spostarlo su `run-ga.mjs` e mostrare solo l'esito.

---

## Step 9 — Scientist

[SCIENTIST]: *inline* (single-session; ho eseguito io le due corse e le analisi).

**Metodo:** due corse in Node con la stessa configurazione salvo il numero di seed di screening, verificate su seed **tenuti da parte** mai usati per selezionare; più verifica della pagina (GA sincrono, pannello, worker) e non regressione della scena.

| Ipotesi | Evidenza | Esito |
|---|---|---|
| H1: la fitness misura il ciclo dall'osservatore congelato | Determinismo, pavimenti, vettore; C15B 0,841 con 1 ciclo a t=20 s e 0,968 con 3 cicli a t=60 s | **Supportata** |
| H2: gli individui casuali non hanno ciclo | 0/10 casuali con punteggio ≥ 0,07 | **Supportata** |
| H3: il GA migliora la fitness di **screening** | 0,842 → 0,992 in 6 generazioni (2 seed); media 0,195 → 0,520 | **Supportata** |
| H4: con **un** seed di screening il risultato **non** generalizza | Tenuti da parte: **0,471** contro 0,968 (1,3 contro 3,0 cicli) | **Supportata (negativa)** |
| H5: con **due** seed di screening generalizza | Tenuti da parte: **0,979** contro 0,968; cicli **4,33** contro **3,00**; per seed: 909 uguale, 1111 5 vs 4 cicli, 1313 5 vs 2 cicli | **Supportata, con riserva** |
| H6: il GA trova qualcosa di visibilmente diverso | 10 dei 13 geni L1 cambiati; `kBond 30 → 12` (legami più morbidi), `gamma 0,5 → 1,69` (più attrito) | **Osservata** |
| H7: la pagina ospita il GA | 7/7 controlli in pagina (18 valutazioni, miglioramento, archivio, confronto, scena viva) | **Supportata** |
| H8: il Worker gira nel browser | Headless: si avvia e risponde; il completamento di una generazione non è osservabile | **Parziale → PENDING_HUMAN** |

**Confidenza:** **High** sulla meccanica (determinismo, ripresa, operatori, costi). **Medium-bassa** sulla portata del risultato positivo: il guadagno di punteggio è **+0,011** (0,979 contro 0,968) su 3 seed, e due dei tre seed sono quasi saturi; il guadagno **netto e leggibile** è nel **numero di cicli per minuto** (4,33 contro 3,00), non in tutte le componenti. Con 184 valutazioni e 6 generazioni questa è una **prima ricerca**, non una convergenza.

**Riserva dichiarata (onestà del risultato):** il candidato è il migliore **della popolazione** su seed di selezione {11, 22}; i tenuti da parte sono 3 seed, quindi la differenza 4,33 contro 3,00 cicli è stimata su 3 osservazioni. Non è una prova statistica, è un'indizio forte coerente con la meccanica (più attrito e legami più morbidi → ciclo più rapido).

**Ipotesi aperte:** se il guadagno resista con 10 seed tenuti da parte; se L2 migliori davvero; se il ciclo più rapido sia visivamente migliore (giudizio dell'Owner).

**Verifica browser:** la pagina è stata aperta in un browser reale (Edge headless, WebGL2 software) e ha eseguito il GA; fotogrammi e JSON in `evidence-017/`.

**Type-A NRC:** `lab/`, `src/`, `site/`, `tests/`, `tools/`, `transiti.html` **non toccati**. Nuovo item **A-026** (`lab3d` GA). Nessun modulo NRC esistente modificato.

---

## Step 10 — Librarian

[LIBRARIAN]: *inline.*

**Nuove voci:** `decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md`, `patterns/2026-12-02-cycle-017-screening-seed-overfit.md`, `errors/2026-12-02-cycle-017-ga-level-and-scaling-defects.md` (E-1701…E-1704).

**Aggiornate:** `knowledge/lab3d-solar-charge-cycle.md` (sezione GA: fitness, costi, esito); NRC (modulo `lab3d/` esteso al GA, **A-026**, changelog); matrice di validazione (**L3-5** e **L3-6** VERIFIED, L3-4 resta PENDING_HUMAN solo per U1/U2/U3); `docs/MAP.md`; `docs/lab3d/stato.md` (sezione P3 con l'esito).

**Collegamenti:** ciclo 010 (fitness con pavimenti, GA scartato per sovradattamento), ciclo 012 (esistenza prima dell'ottimizzazione), ciclo 015 (modello e ablazioni), ciclo 016 (pagina e verifica sui pixel).

**Riusabile:** la fitness a pavimenti monotoni; i seed tenuti da parte con criterio deciso prima; il determinismo per costruzione (nessuno stato del generatore da salvare); il pattern dello screening a più seed; il test del worker in sandbox.

**Close checklist**
- [x] `metrics/summary.yaml`: `total_cycles` 17, voci aggiornate, data.
- [x] Voci di memoria scritte.
- [x] Errori del ciclo registrati (E-1701…E-1704).
- [x] Matrice di validazione aggiornata (L3-5, L3-6).
- [x] `docs/MAP.md` aggiornato.
- [x] ADR scritto.
- [x] Comandi nuovi in NRC A-026 e in `docs/lab3d/stato.md`.

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 5.** Il protocollo ha prodotto un risultato che non sarebbe emerso senza la sua struttura: il **confronto fra le due corse** (1 seed contro 2 seed di screening) è nato dalla tracciabilità del ciclo 010 e dal criterio deciso allo Step 1, e ha trasformato un fallimento in una lezione misurata. Il Destroyer (D3) e il Critic (C7) hanno imposto esattamente il controllo che ha fatto la differenza.

**Osservazioni:** il primo giro, che è **fallito**, è la parte più utile del ciclo; va presentato come tale e non nascosto. Il costo per generazione (~1 min con 2 seed) dice che le corse serie vanno fatte in Node, non in pagina.

---

## Step 12 — Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**

**Motivazione.** Tutti i Must sono soddisfatti con evidenza eseguita: AC-1701 (fitness dall'osservatore congelato, deterministica), AC-1702 (pavimenti con penalità fissa, testata), AC-1703 (congelato/rigido invalidano; test che **deve** fallire, verde), AC-1704 (operatori completi, valori e struttura), AC-1705 (diversità con re-iniezione), AC-1706 (determinismo e ripresa esatta), AC-1707 (storico e archivio non dominato), AC-1708 (multi-fedeltà), AC-1709 (worker, scena viva), AC-1710 (percorso sincrono verificato in pagina, 7/7), AC-1711 (**confronto onesto**: fatto, con **esito positivo** 0,979 contro 0,968 e **anche** il fallimento con 1 seed, registrato), AC-1712, AC-1713. AC-1714 soddisfatto: **18 fotogrammi del migliore del GA** in `evidence-017/frames/ga-t{2..36}.png` (seed 1, ogni 2 s), con i controlli sui pixel verdi (Fuoco caldo 2572 contro 23, Acqua fredda 2240 contro 0 con 336 pixel di legami verdi); AC-1715 resta umano.

Il ciclo ha prodotto **sia** la macchina **sia** un risultato: il GA migliora il preset sui seed tenuti da parte, e il ciclo ha misurato **quale scelta** lo rende possibile (screening su più seed). Il primo giro negativo è registrato con i numeri.

**Condizioni**
- **C-1701:** U1/U2/U3 restano da confermare a occhio (l'Owner ha detto "pagina bella", ma i tre punti non sono stati discussi): il ciclo 018 può chiedere il giudizio sui fotogrammi del migliore.
- **C-1702:** il risultato positivo va confermato con **più seed tenuti da parte** (≥ 10): il guadagno è +0,011 di punteggio su 3 seed ed è un indizio, non una prova.
- **C-1703:** L2 è stato promosso solo all'ultima generazione: una corsa più lunga è necessaria per dire se i geni L2 aiutano.
- **C-1704:** il percorso Worker in un browser reale è `PENDING_HUMAN` (`lab3d.html#gaworker`).
- **C-1705:** robustezza N=500–1000 (C-1603 del ciclo 015), ancora aperta.

**Riapertura:** il ciclo 018 verifica C-1701…C-1705 allo Step 1. La conferma umana su C-1701/C-1704 promuove questo ciclo ad ACCEPTED.

---
