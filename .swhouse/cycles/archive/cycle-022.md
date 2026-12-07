---
cycle: 022
status: closed
decision: accepted
closed: 2026-12-04
opened: 2026-12-04
track: "M - Standard (analisi e piano; Explorer e Critic inline, Destroyer escluso: nessuna superficie avversariale). Si ferma al piano, come il ciclo 019."
problem: >
  L'Owner vuole operare con piu' di mille oggetti (oggi 200). Chiede di analizzare e proporre interventi di
  ottimizzazione (approssimazioni, deroghe, algoritmi, pattern di letteratura) e i test che garantiscano la qualita'
  del risultato, sia in tempo/risorse sia in precisione.
---

# Ciclo 022 - Lab3D oltre i mille oggetti: analisi, interventi, test (piano)

## Step 1 - Coordinator

[COORDINATOR]: Apro il ciclo 022. **Track M**, solo piano: nessun file del codice e' stato modificato (le misure sono script
fuori dal repo, in una cartella temporanea). L'implementazione e' un ciclo successivo, dopo la scelta dell'Owner.

**Risposte dell'Owner (4 domande, ricevute in sessione):**
1. Dove: **tutti e tre** - vista interattiva, ricerca GA a N alto, esperimenti offline.
2. Scala: **~5000** oggetti.
3. Densita': **costante**, la scatola cresce (`box = 12*(N/200)^(1/3)`, come oggi).
4. Tolleranza: **prima solo ottimizzazioni esatte; poi statistiche, con criterio fissato prima di misurare**.

**Vincoli ereditati:** `observer.js` congelato (hash 704f3459); `fitness.js` intatto; pagina unica da `file://`, nessuna rete;
risultato del GA riproducibile (D-017); `ENGINE_VERSION = lab3d-engine/1`.

## Step 2 - Product Owner

[PRODUCT OWNER]: **Valore:** vedere e far evolvere cicli con ~5000 oggetti, senza che la pagina si fermi.
**Criteri di accettazione del ciclo di implementazione (misurabili, fissati ora):**
- **AC-P (tempo):** a N=1000 la vista gira a 1x a 60 fps su questa macchina; a N=5000 a 1x senza saltare piu' del 5% dei frame. Misura = mediana di >=5 ripetizioni, rapporto contro la base misurata nella stessa sessione (non ms assoluti).
- **AC-X (esattezza):** ogni intervento classe E produce lo stesso stato fisico (hash di x,y,z,vx,vy,vz,q + adiacenza + contatori) della base, per N in {200,1000,5000}, >=3 semi, >=480 passi.
- **AC-S (statistica):** ogni intervento classe O/A passa il test di equivalenza di sotto, con soglie scritte prima di misurare.
- **AC-G (GA):** la valutazione parallela produce `exportRun` identico byte per byte alla seriale.
- **AC-R (non regressione):** core 66/0, worker 9/0, stream 34/0, `--ga`, `--live`, `--stream`, `--dom`; hash osservatore invariato.
- **AC-O (onesta'):** la pagina dichiara versione del motore e quali approssimazioni sono attive.

## Step 3 - Architect

[ARCHITECT] (inline): **Dove va il tempo oggi** (misurato qui, Node 26, un solo core, preset C15B, box a densita' costante):

| N | ms/passo (stato freddo) | ms/passo (dopo 6 s, ~9 legami/particella) | coppie candidate/passo |
|---|---|---|---|
| 200 | 0,28-0,37 | 0,38-0,44 | ~11 000 |
| 1000 | 1,6 | 3,6-4,3 | ~49 000-63 000 |
| 2000 | 3,4-3,6 | 8,6 (una misura a 19,7: rumore GC) | ~88 000-110 000 |
| 5000 | 10,6-11 (solo 3,5 s simulati) | **non misurato** | ~221 000 |

- **Profilo a N=1000 (cpuprofile):** `forPairs` 56%, closure delle forze 18%, GC 8%, `bonded()` 7%, `substep` 6%, `buildGrid` 1%.
  La griglia non e' il problema: lo e' **quante coppie candidate si scartano dentro la closure**. Solo il **14-15%** dei candidati sta entro `rAtt=3` e solo l'1% e' in contatto.
- **Scala:** poco piu' che lineare (freddo, 1000 -> 5000: 1,6 -> 11 ms = 7x per 5x oggetti, esponente ~1,2; la griglia funziona), ma il costo per passo **raddoppia o piu' quando i legami si formano**: lo stato "caldo" e' quello che conta e a N=5000 non e' stato misurato.
- **Fabbisogno:** 1x = 240 passi/s. A 4 ms/passo (N=1000 caldo) si e' gia' al limite del frame; 8x (32 passi/frame) e' fuori portata di un solo thread a qualsiasi N>~300.
- **GA:** una valutazione a N=1000, 60 s simulati = **41 s** (N=200: 5,4 s). Cresce ~8x per 5x oggetti. Le valutazioni sono indipendenti e ci sono 16 core.

**Problema che l'ottimizzazione non risolve (scoperto misurando):** con i geni C15B a N=1000 il ciclo **si rompe**:
0-1 cicli in 60 s (seed 11, 22) contro 4 a N=200; la fase W (legato e lento) arriva solo a 0,15-0,19.
A 150 s si vede un ciclo F-T-A-(W) con W parziale e scariche a raffica (fino a 361/s). Quindi a N alto serve **riottimizzare i geni con il GA**
(e questo costa 8x di calcolo per valutazione). L'ottimizzazione e' condizione necessaria, non sufficiente: va dichiarato all'Owner.

**Fatto che determina il disegno dei test (misurato):** il sistema e' caotico. Una perturbazione di **1e-13** su una coordinata
resta ~1e-12 per 5 s, arriva a 1e-3 a 14 s, a O(1) a 20 s; le etichette F/T/A/W divergono a 17 s e i cicli passano da 4 a 3.
Conseguenza: **nessun cambio nell'ordine delle somme puo' essere confrontato a stato intero oltre ~10 s**.
Si confrontano (a) stato bit a bit per gli interventi che non cambiano l'ordine, (b) traiettoria "ombra" nei primi ~10 s, (c) **distribuzioni** su molti semi oltre.
Controllo fatto: invertire l'ordine di visita delle celle (stessa fisica, stesse coppie) cambia l'hash dopo 100 passi, ma i cicli su 12 semi
restano 3,08 (sd 0,90) -> 3,25 (sd 0,75): indistinguibili. Il test statistico non cade sulla sola riordinazione.

### Catalogo degli interventi

**Classe E - esatti (stato identico bit a bit; si provano con hash)**
- **E1 Scarto anticipato delle coppie** in `forPairs`: se `d2 >= max(1, rForm^2, rAtt^2)` la coppia non fa nulla, non si chiama la closure. **Misurato: hash identico a N=200 e 1000; 1,32-1,51x.**
- **E2 Legami in array a inserimento ordinato** invece di `Map` + `Math.floor(key/n)`; `bonded()` per coppia con bitset/adiacenza; riuso di buffer (niente `brk=[]`, `partners.slice()` per passo): attacca GC 8% e `bonded` 7%. Stesso ordine -> identico. Stima 1,1-1,2x (da misurare).
- **E3 Variabili locali** (`this.x` -> locali; closure -> ciclo in linea con le costanti hoistate). Stima 1,1-1,3x sopra E1; rischio: il motore diventa meno leggibile.
- **E4 Valutazione parallela nel GA** (pool di Worker, uno per core, `hardwareConcurrency`): le valutazioni sono indipendenti, le corse deterministiche -> `exportRun` identico se i risultati si riordinano per indice. **Guadagno ~ numero di core** (fino a ~16 qui, da verificare nel browser: Worker da Blob su `file://` funziona gia', ciclo 017).
- **E5 Non rivalutare** (gia' fatto: cache, elitisti; ciclo 021).

**Classe O - stessa fisica, ordine diverso (non bit-exact; test statistico + ombra)**
- **O1 Celle piu' fini** (lato = rAtt/2 con stencil 5x5x5, o semi-stencil): sale dal 14% a circa 30-40% di candidati utili (da misurare). Cambia l'ordine delle coppie.
- **O2 Lista di Verlet con "skin"** (Verlet 1967; Allen-Tildesley ch. 5): ricostruita ogni k passi quando qualcuno ha percorso >skin/2. Con v tipica 2 e dt=1/240 la ricostruzione e' rara; i legami cambiano le velocita' a scatti, serve la guardia `vmax=50`.
- **O3 Riordino spaziale delle particelle** (ordinamento per cella ogni ~1000 passi, come LAMMPS): localita' di cache. A N=5000 (~0,4 MB di array) il guadagno e' incerto: **misurare prima**.
- **O4 Kernel WebAssembly** (incorporato in base64 nel file unico; `file://` lo permette, da verificare col CSP della pagina): con stesso ordine delle operazioni resta IEEE-754 identico (Wasm non fonde FMA) -> potenzialmente **classe E**. Costo: toolchain, nuovo livello di test. Rischio alto, guadagno 2-4x atteso (non misurato).
- **O5 Fisica multi-thread di una singola simulazione** (SharedArrayBuffer + decomposizione spaziale): in `file://` la pagina non e' cross-origin isolated -> **probabilmente non disponibile**; non proposto salvo verifica.

**Classe A - approssimazioni (cambiano la fisica; nuova versione del motore)**
- **A1 dt piu' grande:** misurato su 6 semi/60 s: cicli medi 2,33 (1/240), 2,33 (1/120), 3,0 (1/60), 3,67 (1/40). **Il comportamento cambia in modo non monotono e senza segni di rottura** (nan=0, clamp 1-4). Sconsigliato come scorciatoia; ammissibile solo come nuovo motore da riottimizzare.
- **A2 Cutoff di Venere ridotto** (rAtt 3 -> 2): non e' un'approssimazione, e' un gene diverso: rientra nell'ottimizzazione GA, con 2x meno coppie.
- **A3 Float32** per stato: dimezza memoria/banda, cambia l'arrotondamento a ogni passo. Con il caos in gioco servono statistiche; guadagno incerto in JS (i numeri sono comunque double in registro).
- **A4 Vista: passi per frame adattivi** (budget di tempo per frame, "salta" e mostra meno tempo reale): non cambia la fisica, cambia il ritmo; coerente con il player a coda del ciclo 021.
- **A5 Surrogato per il GA** (valutare con un modello appreso i candidati scarsi, letteratura "surrogate-assisted EA"): il GA gia' fa screening/validazione (racing); un surrogato richiede dati e introduce bias. **Rimandato**.
- **A6 Valutazione a N basso + conferma a N alto** (gia' la struttura screening 120 / validazione 200): estendibile a 200 -> 1000 -> 5000 (successive halving). Riduce il costo, non la complessita' del motore.

**Rendering (non misurato):** `webgl.js` ricopia in GPU la posizione di tutti i punti e **ogni legame** (fino a ~4,6 per particella, `bufferData` DYNAMIC a ogni frame) e `countLit` usa `readPixels`. A N=5000 sono ~23 000 segmenti per frame: probabile colpo di CPU non trascurabile. **Primo passo: misurarlo.**

### Strategia di test (per classe)

| Livello | Cosa prova | Come | Soglia (scritta ora) |
|---|---|---|---|
| T0 base | il confronto e' sensato | congelare un motore "riferimento" (copia di `engine.js` attuale) nei test come `engine-ref` | - |
| T1 esattezza (E) | stato identico | hash di x,y,z,vx,vy,vz,q + adiacenza ordinata + `counters` + `events`, N in {200,1000,5000}, semi {11,22,33}, 480 e 2400 passi | **uguaglianza esatta**; qualsiasi differenza = FAIL |
| T2 ombra (O) | stessa fisica a breve | max |dx| contro riferimento ogni secondo, fino a 10 s, N in {200,1000} | <=1e-9 fino a 10 s (l'orizzonte caotico e' 14 s a 1e-3; margine misurato) |
| T3 distribuzioni (O/A) | stesso comportamento | 30 semi x 60 s a N=200; confronto di: cicli per seed, occupazione F/T/A/W, velocita' media, legami medi, scariche/s | test di equivalenza (TOST): differenza delle medie dei cicli entro **+-0,5** (con sd~0,9 e n=30 l'errore standard e' ~0,23); occupazioni entro +-0,03 assoluti; la differenza deve stare nell'intervallo al 90% |
| T4 invarianti | nessuna rottura | nan=0; clamp/passo non oltre la base x1,5; nessuna sovrapposizione persistente (<25% coppie); legami ammessi <= valenza | uguaglianza o limite |
| T5 scala | il comportamento a N alto e' coerente | N=1000/2000/5000, 3 semi: occupazione F/T/A/W, legami/particella, velocita' media vs N=200 (la fisica a densita' costante deve restare locale) | **riportati**, non soglia (la riottimizzazione e' compito del GA) |
| T6 prestazioni | tempo/memoria | mediana di >=5 ripetizioni dopo riscaldamento, **sia freddo sia caldo (dopo 6 s)**, N in {200,500,1000,2000,5000}; `heapUsed`; esponente di scala (fit log-log) | rapporto contro la base nella **stessa sessione**; AC-P; l'esponente non deve **peggiorare** rispetto alla base (oggi ~1,2 freddo) |
| T7 GA | parallelo = seriale | `exportRun` byte per byte, 1 vs K worker, stesso seme | uguaglianza esatta |
| T8 pagina | frame budget reale | `verify-page` a N=1000/2000/5000: frame/s, passi/frame, sonda pixel, zero errori in console | AC-P; test esistenti invariati |
| T9 mutazione | i test vedono gli errori | iniettare +1 passo, un termine di forza omesso, un ordine di legami diverso: devono diventare FAIL (come cicli 020-021) | tutti FAIL |

**Falsificabilita' fissata prima di misurare:** un intervento O/A che non rientra in T3 **non entra**, anche se e' piu' veloce.

## Step 4 - Explorer

[EXPLORER] (inline: ho gia' visto la proposta dell'Architect; indipendenza dichiarata, non assunta):

- **Alternativa 1 - "Non toccare il motore: solo parallelismo del GA (E4)".** Costo minimo, rischio nullo per la fisica, guadagno ~core per la ricerca. Non aiuta la vista a N=5000.
- **Alternativa 2 - "Vista leggera": simulare ma mostrare un sottoinsieme/ridurre il rendering dei legami** (solo legami nel piano di camera, o solo i legami nuovi), senza toccare la fisica. Potrebbe valere piu' di O1-O3 se il collo e' il render (da misurare).
- **Alternativa 3 - "Fisica in un Worker, vista che campiona":** la scena mostra l'ultimo stato pronto; se la fisica non regge il ritmo, la vista scende di velocita' senza scattare. Si sposa col player del ciclo 021 e con A4.
- **Alternativa 4 - "Wasm subito":** salta E1-E3 e O1-O3, un solo grande intervento. Contro: se il collo e' la dimensione delle liste di candidati, Wasm accelera un algoritmo che andrebbe prima corretto.
- **Alternativa 5 - "Una densita' variabile in vista":** a N=5000 mostrare scatola piu' piccola e densita' maggiore. **Scartata:** cambia la fisica (preset C15B non vale piu'; l'Owner ha scelto densita' costante).
- **Sfida all'Architect:** E1 e' un guadagno 1,3x; con A1 sconsigliato e O5 non disponibile, **l'unico moltiplicatore alto per la vista e' Wasm (O4) o il Worker per la fisica (Alt. 3)**. Un piano solo di tipo E non porta N=5000 a 1x: 11 ms freddo -> ~8 ms con E1 contro un budget di 4 ms. La stima e' sulla fisica fredda: **il caldo a 5000 non e' misurato e potrebbe essere 2-3x peggiore.**

## Step 5 - Critic

[CRITIC] (inline: vede Step 3-4; indipendenza non strutturale):

1. **[Critico] I numeri non sono omogenei.** Le misure di N=1000 caldo vanno da 3,6 a 4,3 ms; N=2000 caldo da 8,6 a 19,7 ms; il freddo a 1000 e' 1,6 ms. Mescolare freddo e caldo dava speedup spuri. **Obbligo:** T6 misura sempre entrambi gli stati e riporta la dispersione; nessun guadagno si dichiara sotto una dispersione tra ripetizioni piu' grande del guadagno.
2. **[Critico] "Esatto" va provato su 5000, non su 200.** E1 e' stato provato a 200 e 1000 per 480 passi: **a N=5000 e per passi lunghi non e' provato** (T1). Inoltre l'hash non copre `events`/`bondAge` come ordine: va esteso.
3. **[Alto] La dipendenza dalla scala non e' solo di tempo.** Il motore a N=1000 smette di dare il ciclo con i geni attuali; un test "stessa distribuzione di cicli" **a N=200** non garantisce nulla per N=5000. T5 lo riporta ma non lo impone; e' onesto, ma l'Owner non deve leggere "ottimizzato" come "funziona a 5000".
4. **[Alto] Equivalenza a 30 semi ha potenza limitata:** il margine +-0,5 e' ~2 errori standard; una vera deriva di 0,3 cicli non si vede. Dichiarato; se serve di piu', 100 semi a N=200 costano ~100 x 5,4 s = 9 min, accettabile in offline.
5. **[Medio] Il parallelismo del GA e' esatto solo se il riordino e' per indice** e se nessun `Math.random`/tempo entra (verificato in 019-021: RNG con contatore). Il pool aumenta la memoria (un motore per core) e puo' contendere i core con la vista (il thread di rendering). Va fissato `workers = hardwareConcurrency - 2`.
6. **[Medio] Wasm e CSP:** non verificato se la pagina ha CSP o se `WebAssembly.instantiate` da base64 e' ammesso in `file://` sul browser dell'Owner. Va provato prima di impegnarsi.
7. **[Medio] `readPixels` (`countLit`)** non e' nel percorso di animazione normale, ma e' usato dalle prove; il costo di render per frame a 5000 e' non misurato (punto del catalogo).
8. **[Basso] Le misure usano 1 solo preset (C15B) e un solo motore JS (Node 26/V8).** Il browser dell'Owner puo' differire (JIT, GC).

**Verifica di processo:** nessun file di produzione modificato; `engine.js`/`observer.js` intatti. Le prove di esattezza E1 e di riordino sono state fatte su copie "monkey-patched" in script fuori dal repo.

## Raccomandazione (in attesa della scelta dell'Owner)

Ordine proposto, ogni tappa con la sua misura e il suo test prima della successiva (pattern: misurare -> esatto -> statistico):

1. **Tappa 0 - Misure mancanti (nessun cambio di codice):** motore caldo a 2000/5000, costo del render a 1000/2000/5000, banco di test T6 permanente. *Costo: basso.*
2. **Tappa 1 - Esatti (E1, E2, E3) + T1/T6/T9.** Atteso ~1,5-2x. *Rischio: basso.*
3. **Tappa 2 - GA parallelo (E4) + T7.** Atteso ~core x. *Rischio: basso.* Risponde a "ricerca GA" ed "esperimenti".
4. **Tappa 3 - Vista:** A4/Alt. 3 (la fisica non blocca la scena; ritmo adattivo) e, se il render e' il collo, riduzione dei legami disegnati.
5. **Tappa 4 - Decisione su O1/O2/O4 (celle fini, Verlet, Wasm)** solo dopo i numeri di tappa 0-1, con T2/T3.
6. **Tappa 5 - Riottimizzare i geni a N alto** con il GA (screening a basso N, conferma a N alto): senza questa tappa il ciclo non c'e' a N=1000-5000.

## Questioni aperte per l'Owner

- Da che tappa partire; se partire solo dalle tappe 0-2 (zero rischio fisico).
- Se la verifica con 30 semi (+-0,5 cicli) basta, o servono 100.
- Se e' accettabile che a N alto la pagina mostri ritmo reale < 1x (con etichetta) finche' non si implementa Wasm/Worker fisica.

## Scelte dell'Owner sul piano

Ricevute in sessione dopo la raccomandazione: **implementare tutte le tappe 0-5**; equivalenza statistica con **30 semi, +-0,5 cicli**.
Le tappe diventano cicli di implementazione separati (un ciclo = una tappa verificabile): 023 = tappe 0-1, 024 = tappa 2, 025 = tappa 3, 026 = tappa 4, 027 = tappa 5. L'ordine puo' cambiare solo con motivo registrato.

## Step 9 - Scientist

[SCIENTIST] (inline): i claim non ovvi del piano sono stati **eseguiti**, non argomentati. Script in `.swhouse/cycles/evidence-022/` (copiati da una cartella temporanea):
- `prof-c021.mjs`, `prof2.mjs`: scala 200-4000 e profilo (forPairs 56%, closure 18%, GC 8%, bonded 7%, buildGrid 1%).
- `scale-c021.mjs`: fitness reale a N=200/500/1000: 5,4 / 16-18 / 41 s per 60 s simulati; a N=1000 il ciclo non si chiude con C15B.
- `exact-c022.mjs`: E1 hash identico a N=200 e 1000 (480 passi); 1,32-1,51x.
- `dt-c022.mjs`: effetto di dt (A1) non monotono.
- `long-c022.mjs`, `n5000-c022.mjs`: orizzonte caotico (1e-3 a 14 s), costo a 5000 freddo, candidati.
- `reorder-c022.mjs`: l'ordine delle celle cambia l'hash dopo 100 passi ma non la distribuzione dei cicli (12 semi).
**Limiti dichiarati:** E1 non e' provato a N=5000 ne' oltre 480 passi; il caldo a 5000 non e' misurato; il test dei 12 semi e' solo un controllo di plausibilita', non il test T3 (30 semi). La suite core (66/0) non e' stata rieseguita in questo ciclo: nessun file di produzione e' stato modificato (il run e' andato in timeout a 120 s; non e' evidenza).

## Step 10 - Librarian

[LIBRARIAN]: memoria scritta: `memory/decisions/2026-12-04-cycle-022-scaling-plan.md` (D-022-SCALE). Evidenza in `cycles/evidence-022/`. Nessun target di deployment cambiato; NRC e matrice invariati (nessun codice toccato); gli item Type-A/T-H dovuti sono obbligo dei cicli di implementazione. Metriche aggiornate (22 cicli).

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 4.** Il valore del ciclo sta nelle misure fatte prima di proporre: hanno smontato due ipotesi ovvie (la griglia non e' il collo; il caos rende non confrontabile lo stato intero oltre ~10 s) e hanno fatto emergere che il vero blocco a N alto e' di *calibrazione dei geni*, non di velocita'. Limite di processo: Explorer e Critic inline, senza contesto fresco; l'indipendenza e' dichiarata, non strutturale.

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED** (il piano).
**Rationale:** ogni affermazione quantitativa ha uno script in evidenza; i criteri di test e le soglie sono scritti prima delle misure; i finding del Critic sono incorporati (misura freddo/caldo, esattezza su 5000, avvertenza che ottimizzato != funziona a 5000). **Condizioni:** C-2201 gli interventi di classe O/A non entrano se falliscono T3; C-2202 l'Owner e' informato che a N alto servono nuovi geni (tappa 5); C-2203 la tappa 0 precede ogni modifica del motore.
