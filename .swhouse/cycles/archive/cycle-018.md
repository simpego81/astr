---
cycle: 018
status: closed
opened: 2026-12-02
closed: 2026-12-02
track: "M - Standard (Destroyer incluso: il rischio di questo ciclo e' l'auto-conferma di un risultato del ciclo precedente)"
problem: >
  C-1702 del ciclo 017. Il GA ha superato il preset scritto a mano sui seed tenuti da parte
  {909, 1111, 1313}: 0,979 contro 0,968 di punteggio, 4,33 contro 3,00 giri al minuto. Ma sono
  TRE osservazioni, e quei tre seed sono ormai "visti": il rischio e' che il risultato sia un
  artefatto della scelta dei seed (auto-conferma). Serve una verifica su un insieme di seed NUOVO,
  con il criterio di conferma deciso PRIMA di misurare.
---

# Ciclo 018 — Conferma del risultato del GA su 10 seed tenuti da parte (C-1702)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 018. Lo Step 1 inquadra il problema e **fissa i criteri prima di misurare**; non propone soluzioni.

**Track: M — Standard**, con **Explorer escluso** (nessuno spazio di progetto da esplorare) e **Destroyer incluso**: la superficie avversariale di questo ciclo è **interna** — sto verificando un risultato che ho prodotto io, e la tentazione è scegliere i seed, la statistica e il criterio che lo fanno passare.

**Confidence:** High sul metodo. **Medium sull'esito**: il guadagno misurato nel ciclo 017 è piccolo (+0,011 di punteggio su 3 seed) e il punteggio è in gran parte **saturo** (le fasi sono già tutte presenti al 100%, i cicli già oltre la soglia): se l'unica differenza reale è il **periodo più breve**, allora P2 (giri al minuto) può reggere mentre P1 (punteggio medio) può non reggere. Il ciclo è progettato per distinguere i due casi.

### Ereditato dal ciclo 017 (non si riapre)
- Il candidato è **congelato**: `bestEver.genes` di `.swhouse/cycles/evidence-017/run-g6-s7-p16-sel11-22.json` (ricerca con screening a 2 seed). **Non** si ri-seleziona e **non** si ri-esegue il GA sui nuovi seed: sarebbe barare.
- Configurazione identica per candidato e linea di base (`C15B`): **N = 200, t = 60 s, dt = 1/240, minCycle = 2** — la stessa del verdetto del ciclo 017, così i numeri restano confrontabili.
- Osservatore **congelato** `704f3459`; nessuna modifica a fisica, osservatore o fitness.

### Problema
Il risultato del ciclo 017 è un **indizio su 3 osservazioni**. Serve sapere se è un effetto **del sistema** o **dei seed**. La domanda ha una sola forma onesta: *misurare su seed nuovi, con il criterio già scritto*.

### Perché ora
È la condizione C-1702 che il ciclo 017 stesso ha posto come pre-requisito per promuovere il risultato, ed è stata scelta dall'Owner come prossimo ciclo. Senza di essa, P3 resta "una prima ricerca" e non una conclusione.

### Seed: nuovi, elencati qui, mai usati prima
Seed utilizzati in passato nel progetto: `1,2,3` (tuning 015), `101,202,303,404,505,606` (riservati 015), `11,22` (selezione 017), `909,1111,1313` (tenuti da parte 017), `4,5,7,4242+i` (test interni). **Nessuno di questi** viene usato qui.

> **Seed tenuti da parte del ciclo 018: `10001, 10002, 10003, 10004, 10005, 10006, 10007, 10008, 10009, 10010`.**

### Criterio di conferma, deciso PRIMA di misurare
| ID | Affermazione | Misura | Soglia |
|---|---|---|---|
| **P1** | Il candidato **batte** C15B in punteggio medio | media di 10 punteggi per seed | `mean(GA) > mean(C15B)` |
| **P2** | Il candidato **batte** C15B in cicli al minuto | media dei cicli completi in 60 s | `mean(GA) > mean(C15B)` |
| **P3** | Il candidato **domina** il confronto appaiato | per seed, vincite / pareggi / sconfitte | vincite ≥ 6 **e** sconfitte ≤ 2 |
| **P4** | Nessuna regressione dei pavimenti | tutti e 4 i regimi ≥ 0,5 e ≥ 2 cicli, per seed | **tutti** e 10 i seed |
| **P5** | Il segno della differenza non è caso | test del segno a una coda (esclusi i pareggi) | p ≤ 0,05 |

**Verdetto deciso qui:**
- **CONFERMATO** se **P1 ∧ P2 ∧ P4** e (**P3 ∨ P5**).
- **NON CONFERMATO** in ogni altro caso. In particolare: se regge P2 (ciclo più rapido) ma **non** P1 (punteggio), il verdetto è **CONFERMATO PARZIALMENTE** e va scritto così, non arrotondato.

**Nota di onestà (vincolante):** qualunque sia l'esito, va registrato con i numeri. Un esito negativo **non** è un fallimento del ciclo: è l'informazione che serve (il ciclo 010 insegna che il costo di credere a un GA sovradattato è più alto di quello di un "no").

### Ambito
**In:** la misura su 10 seed nuovi; l'aggiunta della modalità `--confirm` a `lab3d/tools/run-ga.mjs` (stesso codice, produzione ripetibile dell'evidenza); il confronto appaiato con test del segno; l'aggiornamento di memoria, matrice e degli stati.
**Out:** ri-esecuzione della ricerca (nessun nuovo GA run); correzione del modello o della fitness; robustezza di scala N=500–1000 (C-1705); geni L2 (C-1703); giudizio estetico (C-1701, resta umano).

**Complexity estimate: Medium.** **Rationale:** la misura è piccola (20 simulazioni da 60 s, ~6 minuti), ma la **disciplina** del ciclo (criterio prima, statistica dichiarata, esito comunque) è ciò che gli dà valore.

### Context check
- **Memory:** `patterns/2026-12-02-cycle-017-screening-seed-overfit.md`, `errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md` (il precedente: un GA scartato proprio da una verifica fuori campione), `patterns/2026-11-30-cycle-010-hierarchical-fitness-phase-floors.md` (perché il punteggio è a pavimenti e quindi poco sensibile), `decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md`, `knowledge/lab3d-solar-charge-cycle.md`.
- **Validation matrix:** il ciclo **non** introduce un target nuovo: misura il target **L3-5** (GA in Node) su un campione più ampio. L3-4/L3-7 restano `PENDING_HUMAN`.
- **NRC H-item check:** file modificati: `lab3d/tools/run-ga.mjs` (modalità nuova di uno strumento già coperto), `.swhouse/**`, `docs/**`. Moduli NRC toccati: nessuno nuovo → **nessun module trigger**; **A-026** copre già `run-ga.mjs`. Age trigger H-001…H-011: **sospesi** (D-013-HSUSP).
- **Cognitive diversity note:** single-model, single-session; Steps 3, 5, 6 inline (dichiarato). Da valutare dopo lo Step 6. L'Explorer è **fuori track** (motivato: non c'è spazio di progetto, si esegue una misura decisa).

### Prossimo passo
Step 2 — Product Owner.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium-High sull'utilità; l'esito è ignoto per costruzione.

**Value.** *Chi:* l'Owner, che ha chiesto di "trovare con l'algoritmo genetico la combinazione ottimale". *Valore:* sapere **se** il risultato esiste davvero. Un GA che sembra migliorare e non migliora è peggio di nessun GA: orienta male tutte le decisioni successive (ciclo 010). *Costo del non farlo:* si costruisce sopra un risultato non verificato.

### Acceptance criteria — contenuto
| ID | Criterio (binario, osservabile) | Priorità |
|---|---|---|
| AC-1801 | Il candidato valutato è **esattamente** il `bestEver` del ciclo 017 (impronta del genoma registrata) e la linea di base è `C15B`; stessa configurazione (N=200, t=60 s, minCycle=2) | Must |
| AC-1802 | I 10 seed sono **nuovi** e dichiarati prima; nessuno è stato usato in cicli precedenti; il registro dei seed usati è riportato | Must |
| AC-1803 | La misura produce una **tabella per seed** (punteggio, cicli, fase minima, pavimenti) per entrambi gli individui | Must |
| AC-1804 | La misura produce gli aggregati: media, mediana, minimo/massimo, vincite/pareggi/sconfitte, e il **test del segno** con p dichiarato | Must |
| AC-1805 | Il verdetto segue **il criterio deciso allo Step 1**, qualunque sia l'esito (CONFERMATO / CONFERMATO PARZIALMENTE / NON CONFERMATO), scritto con i numeri | Must |
| AC-1806 | Verifica di sanità indipendente dal GA: `C15B` **deve** chiudere cicli anche sui 10 seed nuovi (se non lo fa, il problema è il modello, non il GA) | Must |
| AC-1807 | La misura è **riproducibile** con un comando: `node lab3d/tools/run-ga.mjs --confirm <run.json> --seeds ...`; l'evidenza JSON è in `evidence-018/` | Must |
| AC-1808 | Il costo della misura è riportato (secondi per seed, ms per secondo simulato) | Should |
| AC-1809 | Nessuna modifica a fisica, osservatore o fitness in questo ciclo (verificato: le impronte restano `704f3459` / `dbafced1` / engine) | Must |
| AC-1810 | Nessuna affermazione senza evidenza in `evidence-018/` | Must |

**Resa visiva.** AC-1811: nessuna resa visiva nuova (nessun artefatto di UI). Il giudizio estetico resta C-1701 (`PENDING_HUMAN`).

**UX Coherence Check** — *non applicabile in modo pieno*: il ciclo non modifica interfacce. Le domande Q1–Q5 (stato incoerente, input non valido, testo che mente, colore unico canale, "nessun individuo" indistinguibile da "rotto") restano pertinenti solo all'output del comando, che è già esplicito per costruzione (tabella per seed + verdetto, nessun valore riempito a mano).

**Fuori scope:** tutto ciò che è elencato allo Step 1.

---

## Step 3 — Architect

[ARCHITECT]: *inline.* (Explorer fuori track: non c'è spazio di progetto, si esegue una misura già decisa.)

**Confidence:** High sul disegno della misura.

### Decomposizione
| Componente | Responsabilità | Dove |
|---|---|---|
| **Confronto appaiato** | Stesso seed → due individui → stesso vettore di misure; le differenze si calcolano **per seed**, mai su insiemi diversi | `L3.Fitness.evaluate` (congelato) |
| **Modalità `--confirm`** | Legge il candidato da un file di corsa, valuta candidato e `C15B` sugli stessi seed, stampa la tabella e il verdetto | `lab3d/tools/run-ga.mjs` |
| **Statistica** | Vincite/pareggi/sconfitte; test del segno a una coda (binomiale, pareggi esclusi) | stessa modalità |
| **Evidenza** | JSON con: genoma (impronta e valori), seed, configurazione, tabella, aggregati, p, verdettto | `evidence-018/confirm.json` |

Pareggio = differenza di punteggio entro **1e-9** (il punteggio è deterministico, quindi i pareggi sono veri pareggi).

### Perché appaiato e non due medie separate
È la stessa macchina, lo stesso seed, la stessa durata: la variabilità **tra seed** è enorme rispetto alla differenza **tra individui** (dai numeri del ciclo 017: lo stesso `C15B` va da 0,957 a 0,982 sui tre seed). Confrontare due medie indipendenti butterebbe via l'informazione più forte che abbiamo — che il confronto è **appaiato** — e renderebbe il test debolissimo con n = 10. Il test del segno non assume normalità né che la differenza sia sempre della stessa grandezza: chiede solo il **segno**.

### Approccio A — misura read-only su seed nuovi (raccomandato)
**Pro:** il candidato non viene toccato dopo la selezione; l'unica cosa che cambia è il campione. Se il risultato è reale, si vede; se era un artefatto dei 3 seed, sparisce. **Contro:** se l'effetto è piccolo, 10 seed potrebbero non bastare a distinguerlo dal caso — e questo **va detto** come limite, non aggirato con una soglia più morbida.

### Approccio B — ri-eseguire il GA su seed nuovi e confrontare le **distribuzioni** delle popolazioni
**Pro:** misura una proprietà più generale ("la ricerca trova soluzioni migliori") invece di un singolo genoma. **Contro:** costa un ordine di grandezza in più (decine di generazioni × 20 s), introduce il confondimento della *traiettoria* della ricerca, e risponde a un'altra domanda. Rimandato: è il naturale seguito se A conferma.

### Approccio C — aumentare la significatività allargando a 30 seed
**Pro:** più potenza. **Contro:** il costo è lineare (30 × 2 × ~18 s ≈ 18 min) e la decisione dell'Owner è 10; **e** con 10 seed il ciclo può già dire "confermato" o "non confermato". Scelto 10, con la nota che un effetto piccolo potrebbe richiedere 30.

### Raccomandazione
**A**, con la modalità `--confirm` nello strumento esistente (una sola implementazione, già coperta da A-026) e l'evidenza in `evidence-018/`.

---

## Step 5 — Critic

[CRITIC]: *inline.*

| # | Debolezza | Severità | Mitigazione |
|---|---|---|---|
| C1 | **Punteggio saturo**: con tutte le fasi presenti e i cicli oltre soglia, P1 (media dei punteggi) è deciso da `regularity` e `cascade`, che sono rumorosi → P1 può essere quasi una monetina | High | Il criterio richiede **P2** (cicli) oltre a P1, e il verdetto distingue esplicitamente il caso "solo ciclo più rapido" (CONFERMATO PARZIALMENTE). Va **scritto** che P1 è il criterio fragile |
| C2 | **Molteplicità**: 5 criteri sui **10 stessi** seed → la probabilità che almeno uno passi per caso non è piccola | Medium | La regola è **congiuntiva** (P1 ∧ P2 ∧ P4) — riduce i falsi positivi; il p è riportato grezzo **con** la nota di molteplicità, senza correzione nascosta (una correzione sceglierebbe a posteriori la forma del test) |
| C3 | **Seed scelti da me**: `10001…10010` consecutivi; un difetto di mescolamento del generatore potrebbe correlare seed vicini (precedente: errore E-1211 del ciclo 012, canali RNG sovrapposti) | Medium | Elencati **prima** della misura (vincolante); la tabella per seed mostra se i valori sono sospettosamente raggruppati; se lo sono, va scritto. Mitigazione strutturale già in essere: `Rng.unit(seed, ...)` mescola il seed per canale |
| C4 | **P4 quasi implicato da P2**: se il GA fa più giri, passa i pavimenti più facilmente | Low | Dichiarato: P4 è un **guardrail** (nessuna regressione), non una prova indipendente |
| C5 | **Configurazione diversa da quella di selezione** (t=60 contro t=20) | Medium | È **voluto** e va detto: il candidato è stato selezionato a 20 s e viene giudicato a 60 s. Non è un vantaggio nascosto (nessuno dei due individui è stato ottimizzato a 60 s), ma la differenza di orizzonte può favorire chi ha il ciclo più rapido — che è di nuovo la stessa osservazione |
| C6 | **Un solo genoma** giudicato: non dice nulla sulla *ricerca*, solo su *quell'individuo* | Medium | Dichiarato nel verdetto e nello scope (Approccio B rimandato) |
| C7 | **Test del segno con n=10**: potenza bassa (con tutte e 10 le coppie decisive, **8 vittorie danno p = 0,055** — appena sopra la soglia; ne servono **9** per p = 0,011) | Medium | Riportato **prima**: P5 da solo non può confermare; infatti il criterio lo vuole in alternativa a P3 |
| C8 | **Auto-conferma**: sto verificando il mio risultato | High | Criterio scritto prima; candidato congelato; seed nuovi; **Destroyer** incluso con mandato specifico di attaccare il metodo |

**Ranking per rischio:** C1, C8, C7, C2, C5, C3, C6, C4.
**Inaccettabili:** nessuno con le mitigazioni. **Nota UX Q3** (testo che mente): il verdetto è un caso esplicito e non arrotondato.

---

## Step 6 — Destroyer

[DESTROYER]: *inline.* Mandato: **distruggere il metodo**, non il lavoro. Un ciclo che si auto-conferma è la cosa peggiore che possa uscire da qui.

| # | Attacco al metodo | Esito con il progetto | Contromisura |
|---|---|---|---|
| D1 | **"Hai scelto i criteri dopo aver visto i numeri"** | Respinto **con prova**: i criteri P1…P5 e le soglie sono in questo file allo **Step 1**, scritti **prima** di eseguire la misura (l'evidenza `confirm.json` è prodotta dopo, e il file di ciclo è versionato) | L'ordine è verificabile dal file e dall'orario dell'evidenza |
| D2 | **"Hai scelto i 10 seed guardando quali andavano bene"** | Respinto **strutturalmente**: i seed sono dichiarati allo Step 1 e il candidato era congelato dal ciclo 017 (scelto su 11/22, **non** su 10001+) | Se un seed nuovo mostrasse un comportamento anomalo, va **riportato**, non rimosso |
| D3 | **"P2 è banale: un ciclo più rapido significa più giri, e il punteggio premia i giri"** | **Attacco parzialmente riuscito**: è vero che `cycles` pesa nel punteggio, quindi P1 e P2 non sono indipendenti. Ma il premio dei cicli è **saturato** (`minCycle = 2`), quindi oltre 2 giri il punteggio non sale: se il GA vince, non è *solo* per il numero di giri, altrimenti P1 sarebbe identico nei due gruppi | Va **verificato**: se GA e C15B hanno entrambi `mean(cycles) ≥ 2` su tutti i seed, la componente cicli è satura per entrambi e P1 misura qualcos'altro |
| D4 | **"Il confronto è truccato dal genoma scritto a mano"**: `C15B` è nella popolazione del GA, quindi il GA parte già dal livello di C15B | **Attacco respinto**: è il contrario — `C15B` **dentro** la popolazione rende lo stretto "batte" più severo: il GA deve superare un individuo che conosce | Dichiarato nel verdetto |
| D5 | **"La fitness è tua e la stai usando per giudicare il tuo risultato"** | **Attacco vero, non respinto.** La fitness è la stessa definizione di "ciclo" usata per cercare; non è una misura indipendente | Nel verdetto: i **cicli completi** e i **pavimenti** sono le componenti più grezze e leggibili; il punteggio composto è la parte più sospetta. Si riportano entrambi, separati |
| D6 | **"Con 10 seed, un esito positivo può essere fortuna"** | **Attacco vero**: p del test del segno su 10 coppie (9 decisive) — la soglia 0,05 richiede 8/9 | Il p va riportato grezzo; un p fra 0,05 e 0,20 va scritto come "indizio, non prova" |
| D7 | **"Non è riproducibile perché manca la versione del motore"** | Respinto: `confirm.json` porta impronte di engine, osservatore (`704f3459`) e fitness (`dbafced1`), la configurazione e il genoma | AC-1801/AC-1809 |

**Verdetto del Destroyer:** il progetto sopravvive, ma con **due attacchi veri** (D5, D6). Il verdetto dovrà quindi: (i) separare le componenti grezze (cicli, pavimenti) dal punteggio composto; (ii) dichiarare la potenza statistica. **Un esito positivo non va presentato come "prova"**: al massimo "conferma con indizio forte". Non ho trovato un modo di falsificare il *confronto* senza falsificare i dati, che è coperto da AC-1801/AC-1807.

### Nota di diversità cognitiva (Step 1)
- Step 3 aggiunge: il confronto **appaiato** con test del segno (e i due approcci scartati con la ragione); la scelta del campione a **10** con il costo dichiarato.
- Step 5 aggiunge: C1 (il punteggio è **saturo**, quindi P1 è la parte fragile — un difetto del disegno che l'Architect non aveva visto), C4 e C5.
- Step 6 aggiunge: D3 (P1 e P2 non sono indipendenti per costruzione — ma la saturazione li separa **verificabilmente**), D5 (la fitness è **mia**, quindi non è un giudice indipendente: separare cicli/pavimenti dal punteggio composto) e D6 (potenza del test del segno con n=10).
- L'Explorer è fuori track: dichiarato allo Step 1, con motivazione (nessuno spazio di progetto).

---

## Step 7 — Builder

[BUILDER]: *inline.*

**Confidence:** High sul metodo e sull'esecuzione.

### Consegnato
| File | Contenuto |
|---|---|
| `lab3d/tools/run-ga.mjs` | **Modalità nuova `--confirm <run.json> [--seeds a,b,c] [--n] [--t] [--minCycle]`**: legge il genoma candidato da un file di corsa (**congelato**), valuta candidato e `C15B` sugli **stessi** seed con la **stessa** configurazione, stampa la tabella per seed, gli aggregati, il confronto appaiato (vincite/pareggi/sconfitte), il **test del segno** a una coda, i cinque criteri P1…P5 e il verdetto; scrive `confirm.json` con impronte di engine/osservatore/fitness. Corretto anche il difetto della cartella di evidenza di default (era rimasta `evidence-017`) |

**Nessun modulo nuovo.** Fisica, osservatore, genomi e fitness **non** sono stati toccati (AC-1809): le impronte restano `704f3459` (osservatore), `dbafced1` (fitness), engine invariato.

### Self-Test Log
```
Component: conferma appaiata su 10 seed nuovi (AC-1801..AC-1807)
Test method: node lab3d/tools/run-ga.mjs --evid evidence-018 --confirm \
             .swhouse/cycles/evidence-017/run-g6-s7-p16-sel11-22.json
Actual:  VERDETTO "CONFERMATO"
   media punteggio  GA 0,9810  vs C15B 0,9703   (delta +0,0107)
   media cicli/60 s GA 3,90    vs C15B 3,10     (delta +0,80)
   appaiato: vincite 8 · pareggi 0 · sconfitte 2 · test del segno p = 0,0547
   P1 vero · P2 vero · P3 vero · P4 vero · P5 FALSO
   sanita' (C15B chiude >= 1 ciclo su tutti i 10 seed): VERO
   saturazione dei cicli (entrambi >= minCycle su tutti i seed): VERO
   costo: 166,8 s e 175,2 s in due esecuzioni per 20 simulazioni (8,3-8,8 s per simulazione; N=200, t=60 s)
Result: PASS
Component: riproducibilita' della misura
Test method: stesso comando eseguito due volte
Actual:  identici tabella, aggregati, vincite/sconfitte, p (0,0547) e verdetto; cambia solo il tempo di
         parete (166,8 s vs 175,2 s) -> il determinismo e' nella fisica, non nel tempo macchina
Result: PASS
```

### Tabella per seed (evidenza `evidence-018/confirm.json`, `confirm.out.txt`)
| seed | GA punteggio | GA cicli | C15B punteggio | C15B cicli | Δpunteggio | Δcicli |
|---|---|---|---|---|---|---|
| 10001 | 0,989 | **5** | 0,962 | 2 | +0,0276 | +3 |
| 10002 | 0,985 | 4 | 0,985 | 4 | 0,0000 | 0 |
| 10003 | 0,980 | **5** | 0,979 | 4 | +0,0014 | +1 |
| 10004 | 0,983 | 4 | 0,974 | 3 | +0,0090 | +1 |
| 10005 | 0,982 | 4 | 0,957 | 2 | +0,0247 | +2 |
| 10006 | 0,981 | 4 | 0,982 | 4 | −0,0010 | 0 |
| 10007 | 0,963 | 2 | 0,968 | **4** | −0,0045 | −2 |
| 10008 | 0,973 | 2 | 0,962 | **3** | +0,0109 | **−1** |
| 10009 | 0,983 | 4 | 0,970 | 3 | +0,0129 | +1 |
| 10010 | 0,990 | **5** | 0,964 | 2 | +0,0260 | +3 |

Il seed **10008** è il caso più informativo del ciclo: il GA fa **meno** cicli (2 contro 3) e ha comunque un punteggio **più alto** (+0,0109). È la prova diretta che P1 (punteggio) e P2 (cicli) **non** sono la stessa misura — l'attacco D3 del Destroyer è respinto **dai dati**, non da un'argomentazione. Insieme al seed 10006 (punteggio quasi uguale con cicli uguali) mostrano che il vantaggio ha una componente che non è il numero di giri.

### Risposta a Critic e Destroyer
| Finding | Esito |
|---|---|
| C1 punteggio saturo → P1 fragile | Confermato e gestito: il verdetto tiene P1 e P2 **separati**; il seed 10008 mostra che le due misure divergono davvero |
| C2 molteplicità dei criteri | La regola è **congiuntiva** (P1 ∧ P2 ∧ P4) e il p è riportato **grezzo** (0,0547), con la nota che non passa la soglia |
| C3 seed scelti da me | Dichiarati allo Step 1; la tabella per seed non mostra raggruppamenti sospetti (i valori di C15B variano 0,957–0,985 senza struttura) |
| C4 P4 quasi implicato da P2 | Confermato: P4 è un **guardrail**, non una prova indipendente (dichiarato) |
| C5 configurazione diversa da quella di selezione | Dichiarato: selezione a t=20 s (seed 11/22), giudizio a t=60 s su seed nuovi; nessuno dei due individui è stato ottimizzato a 60 s |
| C6 un solo genoma | Dichiarato: il verdetto riguarda **quell'individuo**, non la ricerca |
| C7 potenza del test del segno | **Confermato dai numeri**: 8 vittorie su 10 danno p = 0,0547, appena sopra 0,05. La conferma **non** poggia sul test del segno ma sul dominio appaiato (P3) |
| C8 auto-conferma | Criterio scritto prima, candidato congelato, seed nuovi, Destroyer attivo |
| D1/D2 criteri o seed scelti a posteriori | Respinto con prova d'ordine (Step 1 scritto prima della misura) |
| D3 P2 spiegherebbe P1 | **Respinto dai dati**: i cicli sono **saturi** per entrambi (tutti i seed ≥ 2 cicli), quindi la componente "cicli" del punteggio è al tetto per entrambi; e il seed 10008 mostra GA con meno cicli e punteggio più alto |
| D5 la fitness è mia, non un giudice indipendente | Accolto: nel verdetto le componenti **grezze** (cicli completi, pavimenti, fase minima) sono riportate separate dal punteggio composto |
| D6 10 seed possono bastare solo per un indizio | Accolto: il verdetto lo dice esplicitamente; "conferma con indizio forte", non "prova" |
| D7 riproducibilità | `confirm.json` porta lo sha256 del genoma candidato (`23d09e9e6a7e`) e di `C15B` (`d658fdb45871`), più engine/osservatore/fitness |

### Non risolto (dichiarato)
- Un solo genoma giudicato: non dice se la **ricerca** sia affidabile (Approccio B).
- Il test del segno da solo **non** conferma (p = 0,0547 > 0,05): la conferma poggia sul dominio appaiato.
- Seed 10007 è una **sconfitta netta** (GA 2 cicli contro 4): un individuo più rapido in media è più lento su un seed su dieci — la varianza tra seed resta grande e va ricordata.

---

## Step 8 — Optimizer

[OPTIMIZER]: *inline.*

- **Nessun modulo nuovo:** la conferma è una **modalità** di uno strumento esistente (già coperto da A-026): meno superficie, stessa copertura.
- **Riuso invece di riscrittura:** `L3.Fitness.evaluate` (congelato) fa tutta la misura; la modalità `--confirm` non aggiunge fisica, né osservatore, né fitness.
- **Difetto trovato e corretto:** la cartella di evidenza di default di `run-ga.mjs` era rimasta `evidence-017` dalla sessione precedente → la prima esecuzione ha scritto l'evidenza del ciclo 018 **nella cartella del ciclo 017**. Corretto a `evidence-018`; l'evidenza mal riposta è stata rimossa. (Lezione: un default che contiene il **numero del ciclo** è una trappola; va passato esplicitamente.)
- **Semplificazione:** nessuna libreria statistica; il test del segno è una binomiale esatta su ≤ 20 termini, scritta a mano e verificabile (P(X≥8 | n=10) = 56/1024 = 0,0547).
- **Da rivedere in un ciclo futuro:** (a) il campione a 30 seed se si vuole chiudere anche il test del segno; (b) la versione "distribuzioni di popolazione" (Approccio B); (c) usare la stessa modalità per confrontare **fra loro** individui dell'archivio.

---

## Step 9 — Scientist

[SCIENTIST]: *inline* (single-session: ho eseguito io la misura e il test).

**Metodo.** Confronto **appaiato** su 10 seed nuovi, candidato congelato contro baseline scritta a mano, stessa configurazione; criterio P1…P5 fissato allo Step 1 **prima** della misura; due esecuzioni identiche del comando per la riproducibilità.

| Ipotesi | Evidenza | Esito |
|---|---|---|
| H1: il vantaggio in **punteggio** è reale | media 0,9810 vs 0,9703 (+0,0107) su 10 seed; 8 sconfitte no, 8 vittorie sì | **Supportata** |
| H2: il vantaggio in **cicli** è reale | media 3,90 vs 3,10 (+0,80); su 8 seed il GA fa più o uguali giri | **Supportata** |
| H3: il candidato **domina** il confronto appaiato | 8 vittorie, 0 pareggi, 2 sconfitte | **Supportata** (P3: ≥6 e ≤2) |
| H4: nessuna **regressione** dei pavimenti | 10/10 seed con 4 fasi e ≥2 cicli, per entrambi gli individui | **Supportata** |
| H5: il segno della differenza non è caso | test del segno p = **0,0547** | **REFUTATA** (soglia 0,05 non raggiunta) |
| H6: il modello è robusto ai seed nuovi (non è un problema di campione) | `C15B` chiude cicli su **tutti** i 10 seed; valori 0,957–0,985 senza struttura | **Supportata** |
| H7: P1 e P2 misurano cose diverse | seed **10008**: GA con **2** cicli e punteggio **più alto** (+0,0109) del baseline con **3** cicli; cicli **saturi** per entrambi su tutti i seed | **Supportata** (risponde a D3) |
| H8: la misura è riproducibile | due esecuzioni identiche dello stesso comando → stessi numeri | **Supportata** |

**Verdetto (secondo il criterio deciso allo Step 1):** **CONFERMATO** — P1 ∧ P2 ∧ P4 ∧ **P3**. P5 è falso.

**Confidenza:** **Alta** che il risultato **non** era un artefatto dei 3 seed del ciclo 017 (il campione è nuovo e il delta di punteggio si ripete quasi identico). **Media** sulla grandezza: il test del segno **non** passa (0,0547), quindi la conferma poggia sul dominio appaiato, e il guadagno di punteggio (+0,011) è piccolo in valore assoluto.

**Correzione di un numero del ciclo 017 (onestà):** il guadagno in **cicli** misurato sui 3 seed del ciclo 017 era **+1,33**; su 10 seed è **+0,80**. I tre seed **sovrastimavano** il vantaggio di circa il 66%. Il guadagno in punteggio invece **regge** (+0,011 vs +0,0107). Questa è l'informazione più utile del ciclo: *il campione piccolo non sbagliava il segno, sbagliava la dimensione*.

**Non provato (dichiarato):** che la **ricerca** sia affidabile (un solo genoma giudicato); che il vantaggio resista a **30** seed; che il candidato sia visivamente migliore (giudizio umano, C-1701).

**Type-A NRC:** nessun modulo nuovo; `run-ga.mjs` è coperto da **A-026**. Impronte invariate: osservatore `704f3459`, fitness `dbafced1`, engine invariato, candidato `sha256 23d09e9e6a7e`.

---

## Step 10 — Librarian

[LIBRARIAN]: *inline.*

**Nuove voci:** `decisions/2026-12-02-cycle-018-ga-confirmation-on-10-held-out-seeds.md` (ADR: il risultato è confermato, con i due casi che contano — seed 10008 e seed 10007 — e i limiti).
**Aggiornate:** `patterns/2026-12-02-cycle-017-screening-seed-overfit.md` (sezione "Esito della conferma (ciclo 018)" con le 4 lezioni: potenza del test del segno, componenti grezze vs punteggio, varianza tra seed, default contenenti il numero del ciclo); `knowledge/lab3d-solar-charge-cycle.md` (numeri della conferma e comando `--confirm`); matrice di validazione (**L3-5** confermato su 10 seed nuovi + outcome del ciclo 018); NRC (**A-026** esteso alla modalità `--confirm`; riga di History 018); `docs/MAP.md`; `docs/lab3d/stato.md` (sezione "Conferma su 10 semi nuovi").

**Collegamenti:** ciclo 010 (il GA scartato da una verifica fuori campione: il precedente che ha reso necessario questo ciclo), ciclo 017 (il risultato confermato e il pattern esteso), ciclo 012 (esistenza prima dell'ottimizzazione).

**Riusabile:** il metodo "criterio prima, campione nuovo, esito comunque"; il confronto **appaiato** con test del segno; la separazione fra componenti **grezze** (cicli, pavimenti) e punteggio composto; la regola di dominio appaiato (≥6/10 con ≤2 sconfitte) quando la potenza statistica non basta.

**Close checklist**
- [x] `metrics/summary.yaml`: `total_cycles` 18, voci aggiornate, data.
- [x] Voci di memoria scritte (1 ADR nuovo; pattern e knowledge estesi).
- [x] Errori del ciclo: l'unico difetto (cartella di evidenza di default) è registrato nello Step 8 e nel pattern, non serve un file di errore separato (nessun difetto di prodotto).
- [x] Matrice di validazione aggiornata (L3-5 + outcome 018).
- [x] `docs/MAP.md` aggiornato (deliverable, `evidence-018/`, ADR, indici).
- [x] ADR scritto.
- [x] Comando nuovo (`--confirm`) documentato in `docs/lab3d/stato.md` e nel NRC (**A-026**).

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 5.** Il ciclo ha fatto la cosa più difficile e meno gratificante: **verificare un proprio risultato** con il criterio scritto prima, e riportare un criterio **fallito** (P5, p = 0,0547) accanto a un verdetto positivo. La struttura del protocollo (Critic C8, Destroyer D5/D6, criterio allo Step 1) è ciò che ha reso la conferma credibile: senza il criterio scritto prima, il verdetto "confermato" non avrebbe alcun valore.

**Osservazioni:**
- La **correzione di un numero del ciclo precedente** (+1,33 → +0,80 cicli) è il segno che il metodo funziona: un ciclo che si limita a ripetere il precedente non avrebbe trovato niente da correggere.
- Il **seed 10007** (sconfitta netta) va tenuto in evidenza: un individuo "migliore in media" può essere peggiore in un caso concreto. Va detto a chi userà il risultato.
- Il prossimo ciclo rischia di essere **inutile** se si limita ad allargare a 30 seed: il valore ora è nella **ricerca** (Approccio B), non nell'ennesima misura dello stesso genoma.

---

## Step 12 — Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**

**Motivazione.** Tutti i Must soddisfatti con evidenza eseguita: AC-1801 (candidato congelato, `sha256 23d09e9e6a7e`, baseline `C15B`, stessa configurazione), AC-1802 (10 seed nuovi dichiarati prima; registro dei seed usati), AC-1803 (tabella per seed), AC-1804 (aggregati + test del segno con p dichiarato), AC-1805 (**verdetto secondo il criterio deciso allo Step 1**, con P5 riportato come **falso**), AC-1806 (sanità: `C15B` chiude cicli su 10/10 seed nuovi), AC-1807 (`--confirm` riproducibile, evidenza in `evidence-018/`), AC-1808 (costo), AC-1809 (impronte invariate), AC-1810.

Il ciclo ha chiuso **C-1702**. Il risultato: **il vantaggio è reale ma piccolo e non uniforme** (media +0,0107 di punteggio, +0,80 cicli al minuto, 8 sconfitte no/8 vittorie sì su 10, una sconfitta netta e un caso in cui il GA fa **meno** cicli con punteggio **più alto**). Il ciclo ha inoltre **corretto** il numero del ciclo 017 sul guadagno in cicli (+1,33 → +0,80).

**Condizioni**
- **C-1801:** il giudizio visivo (U1/U2/U3 + `#gaworker`) resta **PENDING_HUMAN** (C-1701 del ciclo 017). I fotogrammi del candidato sono in `evidence-017/frames/ga-t*.png`.
- **C-1802:** la conferma vale per **un individuo**, non per la **ricerca**: misurare le distribuzioni di popolazione (Approccio B) o allargare a 30 seed è il seguito, non un obbligo (il test del segno è l'unico criterio non soddisfatto).
- **C-1803:** i 5 geni del livello 2 restano quasi inesplorati (C-1703).
- **C-1804:** il percorso Worker in un browser reale resta `PENDING_HUMAN` (C-1704).
- **C-1805:** robustezza N=500–1000 (C-1603/C-1705) ancora aperta: è il debito più vecchio del progetto su Lab3D.
- **C-1806:** il candidato confermato è il **miglior individuo noto**; va usato come nuovo riferimento (nella pagina e negli strumenti) quando si parla di "individuo di riferimento", mantenendo `C15B` come base storica nei test.

**Promozione:** il ciclo 018 conferma L3-5 su un campione nuovo; la conferma umana delle condizioni C-1801/C-1804 chiude il filone P2/P3.

---
