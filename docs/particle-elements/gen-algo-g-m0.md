# GEN_ALGO — Rapporto G-M0: analisi, benchmark e proposta

Ciclo 012 · 2026-11-30 · Stato: **PROPOSTA, in attesa di ratifica dell'Owner** (nessuna implementazione).
Specifica di riferimento: `GEN_ALGO_req.md` (§13 M0, §15). Evidenza: `.swhouse/cycles/evidence-012/`.
Prefisso delle milestone di questo programma: **G-M0…G-M5** (le M0–M6 del piano ratificato restano un'altra cosa).

Regola di lettura: ogni numero è marcato **[misurato]** (con file di evidenza), **[stima]** (estrapolazione
dichiarata) o **[ipotesi]**. Nessuna soglia di gate è inventata: le soglie proposte sono *calibrazioni*
da ratificare (O-1), non criteri di validazione.

---

## 1. Cosa esiste e cosa si riusa

| Specifica | `lab/` oggi | Decisione |
|---|---|---|
| A. Particle Simulation Engine | `engine.js`, `grid.js`, `bonds.js`, `forces.js`, `ledger.js` | Riusare. Cambiare la legge di coppia (§6) e aggiungere due componenti di forza (§3) |
| B. Planetary Force Engine | **non esiste**: c'è il Regista a timeline (`phase.js`) con 4 keyframe × 14 parametri | Nuovo modulo `planets.js`. Il Regista resta solo in modalità legacy per i test di non regressione |
| C. Population Generator | `population.js`: 6 moltiplicatori, correlazioni, RNG per id | Riusare. Aggiungere sensibilità `S_i,p` (7) e cicli individuali |
| D. Global Metrics | `metrics.js`, `instrument.mjs` (≈20 indicatori) | Riusare; lacune in §5 |
| E. Phase Recognition | `detector.js`, osservatore puro, congelato `bceeaf72` | Riusare come strumento (decisione dell'Owner: rivalidare se serve) |
| F. Genetic Engine | `genome.mjs`, `evolve.mjs` (ciclo 010): genoma = keyframe, fitness pesata | Riscrivere il genoma e il selettore; riusare RNG, cache, archivio |
| G. Evaluation Scheduler | non esiste | Nuovo (§7) |
| H. Visualization | `dashboard.mjs`, `app.js` | Estendere |
| I. Experiment Repository | `admin.mjs` (scrittura append-only), evidence JSON | Estendere con l'archivio degli individui |

**Conflitto di fondo.** Il Regista a timeline è esattamente ciò che la specifica vieta (§1, §3.1, §5.5, §7.3, §11).
Non è un'estensione del ciclo 011: è un cambio di paradigma. Va sostituito, non adattato.

---

## 2. Misure di costo [misurato]

Strumento: `lab/tools/bench.mjs` (modi `cost, density, detector, repro, scale, sustained`).
Macchina: i5-1250P (12 core fisici, 16 thread), Node v26.13.1, piano energetico "HP Optimized (Modern Standby)".

### 2.1 Costo per individuo

Campo fisso 48×27, mediana di 3 esecuzioni, 12 s simulati (`bench-cost-…B1825F3E.json`):

| N | wall | ms/substep | × tempo reale |
|---|---|---|---|
| 60 | 86 ms | 0,030 | 139 |
| 120 | 178 ms | 0,062 | 68 |
| 250 | 570 ms | 0,198 | 21 |
| 500 | 3031 ms | 1,053 | 4,0 |
| 1000 | 9485 ms | 3,293 | 1,3 |

La crescita è superlineare **perché in campo fisso la densità cresce con N** (le coppie scalano come N·densità).
A densità costante (campo scalato con √(N/500)), `bench-density-…46152632.json`: 0,88 → 0,96 → 1,85 → 3,20 µs/particella/substep
(N = 125 → 1000). Conseguenza di progetto: **il livello 1 deve scalare il campo con N**, altrimenti si misura un'altra fisica
(densità diversa) e non un modello ridotto. Gli effetti di parete restano più grandi a N piccolo: va dichiarato nel genoma di valutazione.

### 2.2 Il fattore ×3 nascosto: throttling di CPU, non codice

Tre misure concordi (esecuzioni in `bench-*` e prove temporanee non conservate, riportate qui):

1. 5 processi nuovi, 1 simulazione ciascuno (N=500, 6 s): 0,9–1,1 s. Nello stesso processo, esecuzioni consecutive:
   0,93 · 0,81 · 0,74 · **1,68 · 2,61** s. Il salto avviene dopo ~3 s di lavoro continuo.
2. Un ciclo aritmetico puro (nessun codice del simulatore) intercalato alle simulazioni passa da **24 ms a 115 ms** nello stesso punto.
3. Flag V8 (`--no-maglev`, `--no-use-osr`, `--max-optimized-bytecode-size`) non cambiano il salto.

Quindi il rallentamento è **della macchina** (frequenza/potenza), non di V8 né del simulatore.
**[ipotesi, non verificata]**: limite termico o di potenza di un portatile; non ho verificato se è su alimentazione né la temperatura.
Verifica economica: ripetere `node lab/tools/bench.mjs --mode sustained` con alimentatore e piano "Prestazioni elevate".

Conseguenza: ogni stima di budget deve usare il **regime sostenuto**, non il primo secondo. Le cifre di cicli precedenti
(0,69 ms/substep a N=500) sono del regime "burst".

### 2.3 Throughput sostenuto con worker [misurato]

Pool persistente di 8 worker, individui di livello 1 (N=125, 6 s, campo a densità costante), 120 s
(`bench-sustained-…6CB83360.json`):

| finestra | individui/10 s | ms per individuo (singolo worker) |
|---|---|---|
| 0–10 s (burst) | 100 | 757 |
| 10–120 s (regime) | 46–72 (media ≈ 62) | 1090–1700 |

Throughput sostenuto ≈ **370 individui/min ≈ 6,2 individui/s**, cioè ≈ **1,2 M particella-substep/s** sull'intera macchina
(burst ≈ 1,8 M/s).

Scalabilità dei worker (N=250, 6 s, 64 individui, `bench-scale-…D653DEC2.json`): 1→845, 2→580, 4→416, **8→274**, 16→310 ms/individuo.
Guadagno massimo ≈ ×3,1 con 8 worker, **non ×16**: l'ottimo è ~8 worker (CPU ibrida P/E + throttling). Con 16 si peggiora.
L'avvio di un worker costa 40–470 ms: il pool deve essere **persistente** (non un worker per individuo).

### 2.4 Dove va il tempo (profilo a N=500) [misurato]

`Engine.substep` 56,7% (self) · `pairCoeffs` 12,8% · `firstNonFinite` 4,2% · `flow` 2,8% · `pairForce` 2,7% · RNG ≈ 5,8% · GC 1,9%.
- Il **detector costa il 2–4% del wall** (`bench-detector-…`), le metriche 1–2%: non sono un collo di bottiglia.
- `firstNonFinite` (fail-fast ad ogni substep) è candidato a una cadenza ridotta in screening: **ipotesi**, guadagno ≤ ~4%.
- `substep` produce ~300 deottimizzazioni "exit from OSR'd inner loop" in V8: la funzione è monolitica (≈230 righe, tre
  cicli annidati). Dividerla in funzioni più piccole è un'ottimizzazione plausibile ma **non misurata**: da fare solo dopo
  G-M1, perché il codice cambierà.
- Costo della modulazione continua: forzare `globalsChanged` ad ogni substep (come farà il livello planetario) costa **≈ +10%**
  in prova diretta (`static` 245–256 ms vs `always` 242–313 ms, N=250). Accettabile.

### 2.5 Riproducibilità [misurato, `bench-repro-…27C9B310.json`]

Stesso seed, stesso processo: hash di stato identico. Seed diverso: hash diverso. **Stesso individuo in un worker isolato: hash identico.**
Non verificato: identità **tra macchine/versioni di Node** (`Math.sin/exp/tanh` non sono garantite identiche). Rischio concreto per §10.1
("riproduzione deterministica a parità di motore"): l'archivio deve registrare versione di Node e hash del sorgente; la replay
cross-macchina resta da misurare.

### 2.6 WebAssembly / WebGPU
Non giustificati ora. Il costo è dominato da ~16 vicini per particella in un loop scalare e il livello 1 usa N≈125:
la GPU non guadagna a N piccolo, e l'aritmetica float GPU non è bit-riproducibile tra dispositivi (contraddice §10.1).
Il parallelismo per individui indipendenti (worker) è la leva misurata.

---

## 3. Modello planetario proposto (decisioni di modello → Owner, §15)

### G-D1 — Un canale planetario è un vettore di pesi sulle componenti
Ogni pianeta *p* ha una forma d'onda `G_p(t)` e pesi `w_p,c` sulle componenti *c* di un insieme piccolo.
Parametri effettivi per particella (calcolati una volta ogni ~8 substep, O(7·N), non nel loop di coppia):

```
θ_c,i(t) = θ_c⁰ · exp( clamp( Σ_p w_p,c · A_p · S_i,p · (G_i,p(t) − 1) ) )
```
- Log-lineare: i parametri restano positivi e limitati (clamp esplicito, conteggiato come in `safety`).
- `pairCoeffs` combina i due valori individuali come già fa oggi (media per la repulsione, media geometrica per l'attrazione):
  nessun costo per coppia in più oltre a due letture di array.
- `G_i,p(t) = (1−κ)·G_p(t) + κ·G_p(ω_p(1+ε_i,p)t + φ_i,p)`: ciclo comune + ciclo individuale (Blocco D, κ = accoppiamento).
- Il Regista non esiste in questo modello: **nessun elemento dipende dalla fase riconosciuta** (§3.1 "non accese o spente").

### Componenti (insieme iniziale) e mappatura sul motore

| Id | Componente | Meccanismo esistente | Nuovo? |
|---|---|---|---|
| R | repulsione radiale | `kRep` | no |
| A | attrazione (selettiva via `S_i,p`) | `kAtt`, K = √(S_i S_j) | no |
| ρ | raggio d'interazione | `rc·min(rhoM)` | no |
| M | trasferimento di quantità di moto (accoppiamento di velocità tra vicini) | — | **sì** (dissipa solo la velocità relativa, conserva la quantità di moto) |
| T | componente tangenziale | — | **sì** (forza perpendicolare alla coppia: non conservativa, conto dedicato nel ledger) |
| Bf | formazione legami | `bondForm` | no |
| Bs | robustezza dei legami (segno: + stabilizza, − rompe) | `bondBreak`, `bondK` | no (fonde "stabilizzazione" e "rottura") |
| E | carica di energia interna | `stressRate` | no |
| H | agitazione termica | `noise` | no |
| D | smorzamento | `damping` | no |
| I | modulazione dell'inerzia | massa efficace | **fase 2** (tocca l'integratore e il ledger) |

**Fusione proposta:** "stabilizzazione" e "rottura" dei legami diventano una sola componente con peso a segno (Bs): meno parametri, stessa espressività.

### G-D2 — Ipotesi iniziali di assegnazione (stadio 1: al più 3 componenti non nulle per pianeta)

| Pianeta | Componenti (segno atteso) | Origine |
|---|---|---|
| Saturno | Bs+, D+, R+ | §2.1: vincolo, inerzia, resistenza |
| Giove | ρ+, A+, M+ | §2.1: espansione organizzata, amplificazione |
| Marte | R+, H+, Bs− | §2.1: impulso, repulsione, separazione |
| Sole | M+, E+, T+ | §2.1: coerenza, emissione, organizzazione |
| Venere | A+, Bf+ | §2.1: attrazione selettiva, legami |
| Mercurio | M+, Bf±, E+ | §2.1: scambio, mobilità |
| Luna | D±, E+ | §2.1: ciclicità, accumulo |

Sono **ipotesi di ricerca**: nello stadio 2 i segni e la sparsità diventano geni. Le fonti storiche (Tolomeo, Agrippa, Corpus Hermeticum)
vanno citate e distinte dalle interpretazioni del progetto: **lavoro del Librarian in G-M1; non l'ho fatto qui e non ne
dichiaro i contenuti**.

### G-D3 — Anti-timer: fasi iniziali non evolute, test di autonomia
Il rischio principale (Critic C1): le fasi `φ_p` come geni permettono al GA di *codificare la sequenza* Fuoco→Terra→Aria→Acqua
come uno scheduler. Proposta in tre parti:
1. **`φ_p` non sono geni**: sono estratte dal seed di valutazione. Un genoma che funziona solo con una certa fase iniziale viene scartato
   dalla robustezza tra seed (Blocco A: «fase iniziale» resta nello schema, ma come variabile di nuisance).
2. **Test di ablazione causale (livello 2/3, solo finalisti)**: ripetere la corsa con la sola componente interna E azzerata dopo il regime
   Acqua. Se la transizione Acqua→Fuoco avviene alla stessa ora, non è causata dall'accumulo interno ⇒ è forzata ⇒ penalità.
3. **Controllo a modulazione congelata**: tutti i `G_p ≡ 1`. Misura quanti regimi sopravvivono senza forzante: informa, non penalizza da sola.

Tensione dichiarata: la specifica vuole **ripetibilità** (§7.3) e **non-timer**. Distinguo *ordine* dei regimi (deve ripetersi) da *tempo*
di transizione (deve dipendere dallo stato). Dove passa il confine è decisione dell'Owner.

### G-D4 — Genoma, stadio 1 (stima ≈ 48 geni; la mia cifra precedente di ~30 era troppo ottimistica)
| Blocco | Geni | n |
|---|---|---|
| A | ampiezza `A_p`, periodo `T_p` (scala log), forma `s_p` (asimmetria/plateau/impulso) per 7 pianeti | 21 |
| A (pesi) | magnitudine dei ~14 pesi non nulli di G-D2 (segno fisso) | 14 |
| C | σ delle sensibilità `S_i,p` (uno per pianeta) | 7 |
| D | σ dei periodi individuali ε, accoppiamento κ | 2 |
| F | parametri base: kRep, kAtt, noise, damping, bondK, bondForm, bondBreak | 7 |

Fuori dallo stadio 1: matrice dei pesi libera (stadio 2), interazioni tra coppie di pianeti (stadio 3), armoniche secondarie (stadio 2), inerzia I.
Periodi: intervallo tale che almeno 2 cicli del periodo più lungo stiano nella durata di valutazione **[da fissare, non un numero ora]**.

---

## 4. Problema critico del motore: la legge di coppia [ipotesi da testare]

Il ciclo 011 ha lasciato aperto il difetto «rattle» (attrazione che penetra il nucleo, overlap fino all'89% in Aria) e due tentativi di
nucleo di esclusione sono stati respinti. Rileggendo `forces.js`:

- repulsione `kRep·(r0−r)/r0` per r<r0, che vale **0** in r0;
- attrazione `−kAtt·(1−u)` per r≥r0, che vale **−kAtt** in r0.

Quindi la forza **ha un salto di ampiezza kAtt in r0** e l'attrazione è *massima* al contatto. L'equilibrio sta in
`r* = r0(1−kAtt/kRep)`, cioè **dentro** il nucleo per costruzione (0,75·r0 con kAtt/kRep=0,25; fino a 0,4·r0 col tetto 0,6).
**[ipotesi H-G1]**: il «rattle» non è un limite di `dt`, ma la conseguenza di un profilo di forza discontinuo con pozzo sotto r0.

Test economico (G-M1, prima di ogni altra cosa): sostituire con un profilo continuo (attrazione che va a 0 in r0 e in rc, forza
nulla all'equilibrio r0) e misurare overlap/meanNN/ledger sulle suite esistenti. Se H-G1 regge, si risolvono insieme il rattle,
la selettività (AC-1108) e il cluster mobile dell'Aria. È una **modifica del modello fisico** ⇒ **G-D5, ratifica richiesta**.
Non è testata: non ho eseguito nessun esperimento su questa ipotesi in questo ciclo.

---

## 5. Indicatori (§6) — copertura e lacune

| Famiglia | Già disponibile (`metrics.js`/`instrument.mjs`/ledger) | Da costruire in G-M2 |
|---|---|---|
| Energetici | E cinetica, potenziale di coppia/legame, dissipata per canale, lavoro del Regista, energia interna (`stress`) | trasferimento di energia tra particelle; definizione del potenziale con T non conservativa |
| Strutturali | legami, grado medio, cluster ≥3, frazione del cluster maggiore, età/strain dei legami, tasso formazione/rottura, overlap | coefficiente di connettività algebrico, distribuzione delle distanze, densità locale per cella (detector già la mappa) |
| Dinamici | velocità media/CV, coerenza, mobilità dei cluster, allineamento, velocità radiale | collisioni/s, frequenza delle oscillazioni, distribuzione delle direzioni |
| Diversità | statistiche realizzate della popolazione | sincronizzazione dei cicli (parametro d'ordine), entropia delle configurazioni, diversità dei cluster |

La lista dei «già disponibili» viene da una lettura dei nomi in `instrument.mjs`; la sua completezza va **verificata in G-M2**.

**Target iniziali (G-D6):** invece di una tabella inventata (§7.1: «non usare soglie arbitrarie»), derivare gli intervalli dagli indicatori
misurati durante la validazione V2 del detector (`evidence-011`) come *punto di partenza*, marcati «calibrazione», raffinabili dal GA.
Nessun intervallo è un criterio di accettazione finché l'Owner non lo ratifica.

**Riconoscimento (E):** il detector `bceeaf72` è validato su dati prodotti da un Regista. Su dinamiche emergenti può sbagliare. Primo
esperimento di G-M2: classificare 30–50 corse emergenti, confrontare con la valutazione visiva (cattura frame già disponibile) e decidere
tra «va bene», «nuova versione congelata» o «secondo classificatore». Modifiche al detector invalidano V3–V6 (regola del freeze).

---

## 6. Fitness, Pareto, scorciatoie

**Vettore** (§7): `{F_fuoco, F_terra, F_aria, F_acqua, F_transizioni, F_robustezza}` + costo come vincolo/spareggio.
- **Pareto:** NSGA-II con *dominanza vincolata* (Deb): le soglie minime per fase (§8.3) sono vincoli; chi le viola non domina chi le rispetta.
  Con 6–7 obiettivi NSGA-II perde pressione selettiva: alternative da valutare in G-M3 (NSGA-III, ε-dominanza). Il costo computazionale
  va **fuori** dagli obiettivi (la specifica: «non deve prevalere»): vincolo di budget + spareggio.
- **Per fase:** frazione di tempo nel regime (dal detector, con isteresi) × qualità dell'appartenenza × persistenza; ciascuna sotto-misura con
  più criteri (la lezione del ciclo 010: una fase non va misurata con un indicatore solo).
- **Soglie minime:** sono *costanti di calibrazione* dell'ottimizzatore, dichiarate come tali (O-1), non gate del progetto.

**Controlli anti-scorciatoia (§11), ciascuno misurabile:**
| Scorciatoia | Controllo |
|---|---|
| Fuoco = particelle che escono | `escaped`, `boundary` (già nel `safety`) |
| Terra = tutto congelato | velocità≈0 **e** churn≈0 ⇒ flag `frozen` (già in `fitness.mjs`) |
| Aria = velocità uniforme | richiede coerenza intra-cluster e mobilità dei cluster, non solo `meanSpeed` |
| Acqua = griglia rigida | `bondStrainCV` e deformazione (flag `rigid` già presente) |
| Legami indiscriminati | assortatività per proprietà; **nota:** AC-1108 è negativo oggi (Aatt 0,89–1,00) ⇒ prima va risolto il motore (§4) |
| Ciclo da timer | G-D3 (fasi non evolute, ablazione causale, controllo congelato) |

**Protocollo contro l'overfit (ciclo 010):** seed di screening ≠ seed di selezione ≠ seed riservati (201–205 già usati: usare un nuovo
insieme riservato e registrarlo append-only prima della ricerca).

---

## 7. Scheduler a tre livelli e stima di budget [stima]

Base: throughput sostenuto 1,2 M particella-substep/s sull'intera macchina (§2.3), nessun fattore di sicurezza oltre quelli indicati.
Il tempo simulato per livello dipende dal periodo planetario più lungo (non fissato): le durate qui sono **esempi** per il dimensionamento.

| Livello | N (campo a densità costante) | Sim. | Seed | Costo macchina/individuo | Individui/ora |
|---|---|---|---|---|---|
| 1 screening | 125 | 20 s | 1 | ≈ 0,5 s | ≈ 7 000 |
| 2 intermedio | 250 | 50 s | 3 | ≈ 7,5 s | ≈ 480 |
| 3 completo | 500 | 100 s | 5 (+ablazione) | ≈ 50 s (+ablazione ≈ +100%) | ≈ 70 → ≈ 35 con ablazione |

Notte di 8 ore, ripartizione di esempio 60/30/10: ≈ **34 000** valutazioni L1, ≈ **1 150** L2, ≈ **30–58** L3.
Un GA di popolazione 100 × 100 generazioni = 10 000 valutazioni L1 ≈ **1,4 ore**.
Rischi sulla stima: (a) il costo per particella dipende dal regime: per secondo simulato a N=500, campo fisso, Fuoco 240 ms/s e Terra 278 ms/s (`bench-cost`, normalizzato per durata di fase; una sola esecuzione per N, quindi la differenza è entro il rumore), (b) i nuovi
termini M/T e la modulazione aggiungono ≥ +10% (§2.4), (c) lo scaling lineare in N a densità costante è verificato solo fino a N=1000 e
in regime burst, (d) il portatile può peggiorare se non è su alimentazione. **La stima è da rimisurare a G-M1 con il motore reale.**

Funzioni dello scheduler (§9.3): budget per individuo / generazioni / popolazione / simulazioni / tempo totale / seed per livello /
frequenza di salvataggio; **ripresa** da checkpoint JSON append-only; **early stop** (sul livello 1: NaN, fuga, `frozen` da t>soglia,
nessun legame e nessuna dinamica); pool persistente di ~8 worker (non 16).

---

## 8. Piano di esperimenti controllati

| Fase | Contenuto | Uscita / criterio di passaggio (da ratificare) |
|---|---|---|
| **G-M1a** | Test di H-G1 (profilo di coppia continuo) su suite esistenti | overlap/meanNN/ledger confrontati con la baseline `evidence-011`; decisione G-D5 |
| **G-M1b** | `planets.js`: 7 canali, forme d'onda, `S_i,p`, cicli individuali, componenti M e T, ledger esteso | suite di test: tutte le forze attive insieme; ledger chiuso con T; non regressione sulle 7 suite |
| **G-M1c** | **Prova di esistenza per regime**, a mano (senza GA): per ciascuno dei 4 regimi trovare *almeno un punto* del parametro in cui il detector lo riconosce a modulazione costante e il controllo visivo conferma | se un regime non è raggiungibile, si ferma e si ridisegna il modello **prima** del GA (feasibility check proposto dal ciclo 011) |
| **G-M2** | indicatori mancanti, validazione del detector su dinamiche emergenti, dashboard diagnostica | confronto indicatori↔visivo su 30–50 corse |
| **G-M3** | genoma stadio 1, NSGA-II vincolato, 3 livelli, scheduler, ripresa, archivio | prima ricerca su spazio ridotto, con seed di selezione/riservati distinti |
| **G-M4** | esperimenti per famiglia (combinazioni, intensità, periodi, distribuzioni, interazioni, legami) + sensibilità per regime | rapporto di sensibilità |
| **G-M5** | seed riservati, ablazione, ricerca di scorciatoie, valutazione umana registrata a parte | shortlist; **negativo ammesso e documentato** |

**Esito negativo possibile (Critic C6):** non è garantito che 7 forzanti periodiche costanti producano i 4 regimi in sequenza.
La prova di esistenza G-M1c serve proprio a saperlo presto e a basso costo.

---

## 9. Decisioni da ratificare (Owner)

| Id | Decisione | Alternative |
|---|---|---|
| G-D1 | Canali = pesi log-lineari su componenti, parametri efficaci per particella | additivo; non lineare libero |
| G-D2 | Assegnazione iniziale pianeta→componenti (tabella §3) | altra tabella |
| G-D3 | Fasi non evolute + ablazione causale + controllo congelato; confine ordine/tempo | solo periodi incommensurabili; nessun test |
| G-D4 | Genoma stadio 1 ≈ 48 geni | meno geni (fissare le forme) |
| G-D5 | Sostituire il profilo di coppia se H-G1 regge | tenere il profilo attuale |
| G-D6 | Target iniziali derivati dalla validazione V2, marcati calibrazione | tabella manuale della specifica |
| G-D7 | NSGA-II vincolato, costo fuori dagli obiettivi | somma pesata (vietata dalla specifica), NSGA-III |
| G-D8 | Pool di 8 worker, campo a densità costante nei livelli 1–2 | pool di 16; campo fisso |
| G-D9 | Pendenti del ciclo 011 (D-111a…g, V0.4) invariati e non bloccanti | — |

## 10. Limiti di questo rapporto
- Nessun esperimento sulla fisica del modello planetario: solo costo, profilo e riproducibilità.
- H-G1, la sparsità di G-D2 e i target di G-D6 sono ipotesi.
- La stima di budget è un'estrapolazione da una macchina con throttling.
- Riproducibilità cross-macchina non misurata.
- Evidenza `bench-density-*` aggiuntive (5 file) e `bench-scale-*` (2 file) sono ripetizioni di controllo (flag V8, esecuzioni che includevano
  l'avvio dei worker): **canonici** sono `…46152632` (density), `…D653DEC2` (scale, N=250), `…6CB83360` (sustained), `…B1825F3E` (cost), `…27C9B310` (repro).
