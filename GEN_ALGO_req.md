# PARTICLE ELEMENTS
## Specifica di esplorazione: dinamiche planetarie, emergenza degli elementi e ottimizzazione genetica

**Destinatario:** Software House AI  
**Tipo di attività:** Ricerca, sperimentazione e prototipazione  
**Obiettivo:** Individuare un sistema di forze planetarie cicliche, applicate a particelle eterogenee, capace di generare spontaneamente i quattro regimi elementali: Fuoco, Terra, Aria e Acqua.

---

# 1. Visione e principio fondamentale

Vogliamo esplorare un modello di simulazione nel quale ogni particella interagisce con le altre attraverso un insieme comune di forze, ispirate alle caratteristiche simboliche dei sette pianeti della tradizione astrologica.

Le forze planetarie devono essere sempre presenti nel sistema e avere un comportamento ciclico.

Non vogliamo quattro sistemi di forze differenti, né quattro configurazioni predefinite.

Vogliamo un unico sistema dinamico nel quale:

- Le forze planetarie agiscono contemporaneamente.
- Ogni forza possiede intensità, periodicità, modulazione e modalità d'interazione proprie.
- Ogni particella risponde alle forze in maniera leggermente diversa.
- Le proprietà individuali delle particelle sono distribuite statisticamente.
- Le interazioni locali producono comportamenti collettivi.
- Le quattro fasi emergono dalla combinazione delle forze e dalle condizioni globali del sistema.

Il modello deve essere esplorato attraverso esperimenti automatici. Un algoritmo genetico deve cercare le combinazioni di parametri che producono le dinamiche più interessanti e coerenti con i quattro elementi.

**Principio guida: non programmare le quattro fasi. Cercare le leggi che permettono alle quattro fasi di emergere.**

# 2. Modello simbolico: le sette forze planetarie

Introdurre sette canali di forza, associati ai sette pianeti classici:

1. Saturno
2. Giove
3. Marte
4. Sole
5. Venere
6. Mercurio
7. Luna

Le corrispondenze simboliche devono essere documentate facendo riferimento alla tradizione astrologica ed ermetica, distinguendo le fonti storiche dalle interpretazioni introdotte dal progetto.

Non assumere che esista una corrispondenza scientifica univoca tra pianeti e forze fisiche: si tratta di un modello simbolico utilizzato per esplorare un sistema generativo.

## 2.1 Ipotesi iniziali di corrispondenza

Utilizzare la seguente tabella come punto di partenza, non come configurazione definitiva.

| Pianeta | Principio simbolico | Possibili comportamenti dinamici |
|---|---|---|
| Saturno | Limite, struttura, contrazione, permanenza | Vincolo, inerzia, stabilizzazione, resistenza alla deformazione |
| Giove | Espansione, crescita, generosità | Espansione organizzata, amplificazione, attrazione collettiva |
| Marte | Impulso, calore, aggressività, separazione | Repulsione, accelerazione, collisione, dispersione |
| Sole | Centro, vitalità, identità, irradiazione | Coerenza, emissione, sincronizzazione parziale, organizzazione |
| Venere | Armonia, attrazione, relazione | Attrazione selettiva, coesione, formazione di legami |
| Mercurio | Movimento, scambio, trasformazione | Trasferimento di energia, mobilità, comunicazione tra cluster |
| Luna | Ciclicità, ricettività, fluidità | Oscillazione, risposta periodica, adattamento, persistenza dinamica |

Queste associazioni devono poter essere modificate e sperimentate.

In particolare, Marte deve essere considerato un candidato importante per la generazione del comportamento Fuoco, ma non deve essere programmato per attivare direttamente una fase Fuoco.

Il Fuoco deve emergere quando la combinazione delle forze produce un regime caratterizzato da elevata energia cinetica, agitazione, dispersione e repulsione.

Analogamente, Venere e Saturno potrebbero contribuire alla formazione di strutture persistenti, ma non devono essere semplicemente identificati con la fase Acqua o Terra.

## 2.2 Una forza planetaria non è una singola forza fisica

Ogni pianeta deve rappresentare un canale dinamico composto da una o più componenti elementari.

Le componenti elementari possibili sono:

- Attrazione radiale.
- Repulsione radiale.
- Attrazione selettiva.
- Repulsione selettiva.
- Componente tangenziale o rotazionale.
- Trasferimento di quantità di moto.
- Formazione di legami.
- Stabilizzazione dei legami.
- Rottura dei legami.
- Trasferimento di energia.
- Modulazione dell'inerzia.
- Oscillazione periodica.

L'algoritmo genetico dovrà trovare quali componenti associare a ciascun pianeta e con quale intensità.

Non è necessario che ogni pianeta utilizzi tutte le componenti.

# 3. Modello matematico delle forze

La forza totale applicata alla particella i deve essere la risultante dei contributi planetari e delle interazioni con le altre particelle.

Una formulazione concettuale di riferimento:

F_i(t) = Σ_p F_i,p(t) + F_i,local(t) + F_i,noise(t)

Dove:

- p identifica uno dei sette pianeti.
- F_i,p è il contributo del canale planetario p.
- F_i,local rappresenta le interazioni locali e gli eventuali vincoli strutturali.
- F_i,noise rappresenta perturbazioni controllate.

Ogni canale planetario deve avere una modulazione temporale.

Una prima ipotesi:

F_i,p(t) = A_p × G_p(t) × S_i,p × D_i,p(t)

Dove:

- A_p è l'intensità media del canale planetario.
- G_p(t) è la modulazione ciclica comune del pianeta.
- S_i,p è la sensibilità individuale della particella a quel pianeta.
- D_i,p(t) è il risultato delle interazioni locali e della geometria del sistema.

Questa formulazione è indicativa: l'implementazione deve poter sperimentare anche funzioni non lineari e combinazioni più sofisticate.

## 3.1 Ciclicità planetaria

Ogni canale planetario deve avere:

- Periodo.
- Ampiezza.
- Fase iniziale.
- Forma dell'oscillazione.
- Eventuale armonica secondaria.
- Modulazione dell'ampiezza.
- Eventuale accoppiamento con altri cicli planetari.

Non limitarsi a una sinusoide.

Esplorare almeno:

- Sinusoide.
- Oscillazione asimmetrica.
- Oscillazione con impulsi.
- Oscillazione con plateau.
- Combinazione di frequenza fondamentale e armoniche.

Esempio concettuale:

G_p(t) = 1 + a_p sin(ω_p t + φ_p) + b_p sin(2ω_p t + ψ_p)

L'algoritmo genetico deve poter modificare ampiezza, frequenza, fase e forma dell'oscillazione.

Importante: le sette forze devono continuare a operare durante tutte le configurazioni del sistema. Non devono essere accese o spente in funzione della fase elementale riconosciuta.

## 3.2 Interazione fra pianeti

Le forze planetarie non devono essere necessariamente indipendenti.

Vogliamo esplorare combinazioni e interferenze.

Esempi:

- Marte + Saturno: impulso contrastato da resistenza e struttura.
- Marte + Venere: impulso che incontra attrazione e coesione.
- Giove + Saturno: espansione contrastata da contenimento.
- Mercurio + Luna: movimento e scambio modulati da ciclicità.
- Sole + Venere: organizzazione e coesione.
- Marte + Giove: espansione energetica e dispersione.

Queste sono ipotesi di ricerca, non regole da imporre.

L'algoritmo deve poter scoprire quali combinazioni producono risultati interessanti.

Prevedere parametri di interazione tra coppie di pianeti, ma mantenere inizialmente basso il numero di parametri liberi. Introdurre interazioni più complesse solo dopo aver verificato il comportamento del modello base.

# 4. Eterogeneità delle particelle e distribuzioni gaussiane

Le particelle non devono essere identiche.

Ogni particella deve possedere caratteristiche individuali estratte da distribuzioni statistiche.

Per ogni proprietà prevedere:

- Media.
- Deviazione standard.
- Eventuali limiti minimi e massimi.
- Eventuale correlazione con altre proprietà.
- Seed riproducibile.

Utilizzare inizialmente distribuzioni gaussiane troncate quando necessario.

## 4.1 Proprietà individuali

Ogni particella deve avere almeno:

- Massa.
- Inerzia.
- Energia interna.
- Sensibilità a ciascuno dei sette pianeti.
- Intensità della risposta alle attrazioni.
- Intensità della risposta alle repulsioni.
- Raggio d'interazione.
- Velocità iniziale.
- Frequenza dei cicli individuali.
- Fase iniziale dei cicli individuali.
- Propensione alla formazione di legami.
- Propensione alla rottura dei legami.
- Resistenza alla deformazione.
- Capacità di trasferire quantità di moto alle particelle vicine.

Le sensibilità planetarie devono essere distribuite statisticamente.

Esempio:

S_i,Marte ~ Normal(μ_Marte, σ_Marte)

La stessa logica vale per gli altri sei pianeti.

Le distribuzioni devono permettere l'esistenza di particelle con comportamenti molto diversi: alcune fortemente sensibili a Marte, altre a Venere, altre ancora a Saturno.

Non vogliamo sette popolazioni separate. Vogliamo un'unica popolazione eterogenea nella quale ogni particella possiede una combinazione propria di sensibilità.

## 4.2 Cicli individuali

Oltre alla ciclicità comune dei pianeti, ogni particella deve avere una componente ciclica individuale.

Per esempio:

ω_i,p = ω_p × (1 + ε_i,p)

Dove ε_i,p rappresenta una variazione individuale estratta da una distribuzione statistica.

Anche la fase iniziale deve essere individuale.

Questo permette di evitare la sincronizzazione artificiale di tutte le particelle.

L'algoritmo deve trovare le distribuzioni statistiche migliori, non soltanto i valori medi.

# 5. Emergenza delle quattro fasi

Le fasi non devono essere comandi della simulazione.

Devono essere riconosciute attraverso gli indici globali del sistema.

La simulazione deve essere sempre governata dalle stesse leggi planetarie, indipendentemente dalla fase che il sistema sta attraversando.

## 5.1 Fuoco

Comportamento atteso:

- Elevata energia cinetica.
- Elevata velocità media.
- Elevata agitazione.
- Forte componente repulsiva.
- Tendenza alla dispersione.
- Ridotta persistenza dei legami.
- Collisioni e accelerazioni.
- Distribuzione spaziale relativamente dispersa.

Marte è un candidato importante per questo comportamento, ma il risultato deve dipendere dalla combinazione di tutti i canali.

## 5.2 Terra

Comportamento atteso:

- Riduzione della dispersione.
- Aumento della densità locale.
- Formazione di cluster.
- Aumento dei legami.
- Riduzione della velocità media rispetto al Fuoco.
- Maggiore persistenza delle strutture.
- Aggregazione non uniforme.

La struttura deve emergere dalle interazioni locali.

Non creare cluster artificiali attraverso un comando globale.

## 5.3 Aria

Comportamento atteso:

- Attrazione selettiva.
- Connessione rapida tra gruppi compatibili.
- Formazione di cluster mobili.
- Trasferimento di quantità di moto.
- Coerenza del movimento all'interno dei cluster.
- Particelle incompatibili o fortemente repulsive che vengono deviate o escluse.
- Mobilità e riorganizzazione delle strutture.

L'Aria non deve essere semplicemente un sistema con velocità elevata.

Deve emergere una forma di organizzazione dinamica e mobile.

## 5.4 Acqua

Comportamento atteso:

- Rete di legami relativamente persistente.
- Strutture connesse.
- Stabilità complessiva.
- Micro-movimenti continui.
- Oscillazioni e deformazioni.
- Tensioni interne.
- Possibilità di rotture locali.

L'Acqua non deve essere una griglia statica né un insieme di particelle congelate.

La rete deve essere dinamica, ma mantenere una certa continuità strutturale.

## 5.5 Transizione Acqua → Fuoco

Il sistema deve poter perdere progressivamente la propria stabilità.

Possibili cause:

- Accumulo di energia interna.
- Stress dei legami.
- Deformazioni.
- Oscillazioni.
- Instabilità locale.
- Rotture a cascata.

La transizione deve derivare dalle dinamiche interne del sistema, non da un timer che cambia la fase.

# 6. Indici globali per la funzione di fitness

La funzione di fitness deve basarsi principalmente su indicatori globali misurabili.

Non vogliamo una valutazione soggettiva o un singolo punteggio generico.

Ogni individuo deve essere valutato attraverso un vettore di metriche.

## 6.1 Indici energetici

Calcolare almeno:

- Energia cinetica totale.
- Energia cinetica media per particella.
- Energia potenziale totale, secondo una definizione coerente con le forze implementate.
- Energia interna totale.
- Energia dissipata.
- Energia trasferita tra particelle.
- Variazione dell'energia nel tempo.

Attenzione: se le forze sono non conservative o dipendono esplicitamente dal tempo, l'energia potenziale non può essere trattata come una quantità fisica conservata. Occorre definire chiaramente come viene calcolata e utilizzata.

## 6.2 Indici strutturali

Calcolare:

- Percentuale di particelle coinvolte in almeno un legame.
- Numero totale di legami.
- Numero medio di legami per particella.
- Numero di cluster.
- Dimensione media dei cluster.
- Dimensione del cluster più grande.
- Percentuale di particelle appartenenti al cluster principale.
- Densità locale media.
- Distribuzione delle distanze tra particelle.
- Persistenza media dei legami.
- Tasso di formazione dei legami.
- Tasso di rottura dei legami.
- Coefficiente di connettività della rete.

## 6.3 Indici dinamici

Calcolare:

- Velocità media.
- Velocità massima.
- Varianza delle velocità.
- Distribuzione delle direzioni di movimento.
- Coerenza del moto.
- Correlazione delle velocità tra particelle vicine.
- Velocità di espansione o contrazione del sistema.
- Tasso di collisioni.
- Mobilità dei cluster.
- Deformazione delle strutture.
- Frequenza delle oscillazioni.
- Persistenza temporale dei regimi dinamici.

## 6.4 Indici di diversità

Calcolare:

- Distribuzione delle sensibilità planetarie.
- Variabilità delle risposte individuali.
- Diversità dei cluster.
- Distribuzione delle energie individuali.
- Grado di sincronizzazione dei cicli.
- Entropia o altre misure di diversità delle configurazioni.

Questi indici servono anche a evitare che l'algoritmo trovi soluzioni banali nelle quali tutte le particelle si comportano nello stesso modo.

# 7. Fitness: valutazione separata delle quattro fasi

Non fare una media tra i punteggi di Fuoco, Terra, Aria e Acqua.

È un requisito fondamentale.

Un individuo non deve essere considerato valido perché produce un Fuoco eccellente e un'Acqua completamente fallimentare.

La fitness deve essere rappresentata come un vettore:

Fitness(individuo) = {
    Fitness_Fuoco,
    Fitness_Terra,
    Fitness_Aria,
    Fitness_Acqua,
    Fitness_Transizioni,
    Fitness_Robustezza,
    Fitness_CostoComputazionale
}

Ogni componente deve essere analizzata separatamente.

## 7.1 Target per ogni fase

Definire per ciascuna fase un insieme di intervalli desiderati per gli indici globali.

Esempio concettuale:

| Indicatore | Fuoco | Terra | Aria | Acqua |
|---|---|---|---|---|
| Energia cinetica | Alta | Bassa/media | Media/alta | Bassa/media |
| Energia potenziale | Variabile | Media/alta | Variabile | Media/alta |
| Percentuale legami | Bassa | Media | Media/alta | Alta |
| Persistenza legami | Bassa | Media | Variabile | Alta |
| Densità locale | Bassa/media | Alta | Media | Alta |
| Coerenza del moto | Bassa/variabile | Bassa | Alta nei cluster | Locale |
| Mobilità cluster | Variabile | Bassa | Alta | Bassa/media |
| Deformazione strutturale | Alta | Bassa/media | Media | Presente ma contenuta |

Questa tabella è una prima ipotesi da calibrare sperimentalmente.

Non utilizzare soglie arbitrarie come valori definitivi.

L'algoritmo deve esplorare i parametri e consentire di affinare i target.

## 7.2 Riconoscimento dei regimi

Implementare un modulo diagnostico che riconosca i regimi attraverso gli indici globali.

Questo modulo non deve comandare la simulazione.

Deve soltanto descrivere lo stato corrente e indicare a quale comportamento elementale assomiglia.

Per evitare classificazioni basate su un singolo istante, utilizzare finestre temporali e indicatori di persistenza.

## 7.3 Fitness temporale

Non basta che un individuo raggiunga una configurazione desiderata per pochi frame.

Occorre misurare:

- Tempo trascorso in ciascun regime.
- Stabilità del regime.
- Qualità della configurazione durante il regime.
- Transizioni tra i regimi.
- Capacità di attraversare il ciclo completo.
- Ripetibilità del comportamento.

La valutazione deve verificare che le quattro configurazioni siano effettivamente raggiungibili e persistano abbastanza da essere osservabili.

La sequenza Fuoco → Terra → Aria → Acqua → Fuoco è un obiettivo di ricerca, ma non deve essere imposta attraverso un controller che modifica le forze a intervalli prestabiliti.

Il sistema deve produrre questa successione attraverso le proprie dinamiche.

# 8. Algoritmo genetico

Realizzare un prototipo di ottimizzazione evolutiva.

Il genoma deve descrivere i parametri del sistema dinamico.

L'algoritmo deve cercare le combinazioni che producono le migliori configurazioni emergenti.

## 8.1 Genoma

Organizzare il genoma in blocchi.

**Blocco A — Parametri planetari**

Per ciascuno dei sette pianeti:

- Intensità media.
- Ampiezza ciclica.
- Periodo.
- Fase iniziale.
- Forma dell'oscillazione.
- Composizione delle componenti elementari.
- Raggio d'interazione.
- Eventuale modulazione dell'intensità.

**Blocco B — Interazioni planetarie**

- Intensità delle interazioni tra coppie di pianeti.
- Accoppiamento o interferenza tra cicli.
- Eventuali effetti non lineari.
- Limiti e saturazioni.

**Blocco C — Distribuzioni delle particelle**

Per ogni proprietà individuale:

- Media.
- Deviazione standard.
- Eventuale correlazione con altre proprietà.
- Limiti della distribuzione.

**Blocco D — Cicli individuali**

- Dispersione dei periodi individuali.
- Dispersione delle fasi iniziali.
- Intensità delle oscillazioni individuali.
- Grado di accoppiamento con il ciclo planetario.

**Blocco E — Legami e strutture**

- Probabilità di formazione.
- Probabilità di rottura.
- Resistenza.
- Elasticità.
- Durata.
- Dipendenza dall'energia e dalla distanza.

**Blocco F — Dinamica generale**

- Dissipazione.
- Attrito.
- Limiti di velocità.
- Trasferimento di quantità di moto.
- Interazioni locali.
- Parametri di stabilità numerica.

Non tutti i parametri devono essere ottimizzati fin dall'inizio.

Introdurre una strategia progressiva, per evitare uno spazio di ricerca eccessivamente grande.

## 8.2 Strategia genetica

Implementare almeno:

- Popolazione iniziale casuale ma valida.
- Selezione dei migliori individui.
- Elitismo.
- Crossover.
- Mutazione.
- Controllo della diversità genetica.
- Conservazione dei migliori individui.
- Archivio delle generazioni.
- Riproducibilità tramite seed.

La mutazione deve poter agire sia sui valori numerici sia sulle strutture del genoma.

Prevedere limiti per evitare parametri fisicamente o numericamente instabili.

## 8.3 Ottimizzazione multi-obiettivo

Non utilizzare soltanto una somma pesata delle quattro fitness.

Valutare un approccio Pareto o una strategia equivalente.

La soluzione deve cercare di migliorare contemporaneamente:

- Qualità del Fuoco.
- Qualità della Terra.
- Qualità dell'Aria.
- Qualità dell'Acqua.
- Qualità delle transizioni.
- Robustezza tra seed diversi.
- Costo computazionale.

Definire inoltre soglie minime obbligatorie per ogni fase.

Un individuo che non supera le soglie minime di una fase non deve essere promosso a soluzione completa soltanto perché eccelle nelle altre.

Conservare un archivio di soluzioni Pareto, in modo da poter confrontare compromessi differenti.

# 9. Ottimizzazione dei tempi di simulazione

La ricerca genetica può richiedere migliaia di simulazioni.

Il costo computazionale è quindi un requisito centrale.

Non vogliamo arrivare a 20 secondi per simulare e valutare un singolo individuo.

La prima attività deve essere misurare il costo reale della simulazione e costruire un benchmark.

## 9.1 Multi-fidelity evaluation

Implementare almeno tre livelli di valutazione.

**Livello 1 — Screening rapido**

- Numero ridotto di particelle.
- Durata ridotta.
- Pochi indicatori.
- Un seed.
- Scarto immediato degli individui chiaramente fallimentari.

**Livello 2 — Valutazione intermedia**

- Numero maggiore di particelle.
- Simulazione più lunga.
- Calcolo degli indici globali completi.
- Più seed per i candidati promettenti.

**Livello 3 — Validazione completa**

- Numero di particelle vicino a quello previsto per il risultato visivo.
- Simulazione dell'intero ciclo.
- Più seed.
- Registrazione dei video.
- Valutazione visiva.

Solo gli individui migliori devono arrivare al livello 3.

## 9.2 Strategie di accelerazione

Esplorare:

- Aggiornamento vettorializzato delle particelle.
- Spatial hashing o griglie spaziali per le interazioni locali.
- Evitare il calcolo di tutte le coppie di particelle quando non necessario.
- Riduzione delle allocazioni durante la simulazione.
- Riutilizzo dei buffer.
- Parallelizzazione della valutazione di individui indipendenti.
- Separazione tra simulazione e rendering.
- Rendering disabilitato durante lo screening.
- Calcolo degli indicatori soltanto quando necessario.
- Arresto anticipato degli individui chiaramente non promettenti.

Valutare WebAssembly, WebGPU o altre soluzioni compatibili con l'architettura esistente.

Non introdurre ottimizzazioni premature: prima misurare i colli di bottiglia.

## 9.3 Budget computazionale

Il sistema deve consentire di configurare:

- Tempo massimo per individuo.
- Numero massimo di generazioni.
- Dimensione della popolazione.
- Numero massimo di simulazioni.
- Tempo massimo complessivo della ricerca.
- Numero di seed per livello.
- Frequenza di salvataggio dei risultati.

La ricerca deve poter essere interrotta e ripresa senza perdere la popolazione e lo storico.

Il costo computazionale deve essere incluso nella valutazione degli individui, ma non deve prevalere sulla qualità emergente.

# 10. Visualizzazione dell'individuo migliore

È fondamentale poter osservare il risultato umano.

Non vogliamo che l'algoritmo produca soltanto numeri e classifiche.

Realizzare una dashboard che consenta di:

- Visualizzare il miglior individuo corrente.
- Avviare la sua simulazione.
- Mettere in pausa.
- Riprendere.
- Modificare la velocità di riproduzione.
- Visualizzare i sette contributi planetari.
- Visualizzare le metriche globali in tempo reale.
- Mostrare il regime riconosciuto dal diagnostico.
- Osservare la formazione e la rottura dei legami.
- Confrontare due individui.
- Riprodurre le simulazioni con lo stesso seed.

La dashboard deve distinguere chiaramente:

1. Parametri del genoma.
2. Dinamica effettivamente simulata.
3. Metriche globali.
4. Classificazione diagnostica della fase.
5. Risultato visivo.

## 10.1 Archivio dei migliori individui

Per ogni individuo conservare:

- Identificativo.
- Generazione.
- Genoma completo.
- Fitness separata per ogni fase.
- Metriche globali.
- Seed utilizzati.
- Tempo di simulazione.
- Tempo di valutazione.
- Versione del motore.
- Eventuale video o sequenza di frame.

Permettere di selezionare un individuo storico e visualizzarlo nuovamente.

La riproduzione deve essere deterministica a parità di genoma, seed e versione del motore.

## 10.2 Confronto visivo

Realizzare una vista affiancata per confrontare:

- Miglior individuo della generazione.
- Miglior individuo assoluto.
- Individuo precedente.
- Individuo scelto manualmente.

L'obiettivo è consentire a un essere umano di capire se il miglioramento numerico corrisponde davvero a un miglioramento visivo.

La valutazione umana deve poter essere registrata, senza sovrascrivere le metriche automatiche.

# 11. Prevenzione delle soluzioni artificiali

L'algoritmo genetico potrebbe trovare scorciatoie che soddisfano gli indici ma non producono il comportamento desiderato.

Esempi:

- Fuoco ottenuto facendo scappare tutte le particelle fuori dallo spazio.
- Terra ottenuta congelando tutte le particelle.
- Aria ottenuta aumentando uniformemente la velocità.
- Acqua ottenuta creando una griglia rigida.
- Legami elevati ottenuti collegando indiscriminatamente tutte le particelle.
- Ciclo completo ottenuto grazie a un timer che modifica direttamente le forze.

Prevedere controlli e penalità specifici.

Il sistema deve valutare anche:

- Distribuzione spaziale.
- Persistenza temporale.
- Variabilità individuale.
- Continuità dei movimenti.
- Dinamica interna dei cluster.
- Assenza di comportamenti degeneri.

Non premiare soltanto il raggiungimento di un valore numerico: premiare il comportamento che quel valore dovrebbe rappresentare.

# 12. Architettura software proposta

Separare nettamente i seguenti moduli:

**A. Particle Simulation Engine**

Responsabile della simulazione fisica e delle interazioni tra particelle.

**B. Planetary Force Engine**

Responsabile dei sette canali planetari, delle loro componenti e delle modulazioni cicliche.

**C. Particle Population Generator**

Responsabile della generazione delle proprietà individuali e delle distribuzioni statistiche.

**D. Global Metrics Engine**

Responsabile del calcolo degli indicatori energetici, strutturali e dinamici.

**E. Phase Recognition Engine**

Responsabile del riconoscimento diagnostico dei quattro regimi. Non deve comandare la dinamica.

**F. Genetic Optimization Engine**

Responsabile della popolazione, del genoma, delle mutazioni, della selezione e dell'ottimizzazione multi-obiettivo.

**G. Evaluation Scheduler**

Responsabile dei livelli di valutazione, dei budget computazionali e della parallelizzazione.

**H. Visualization Engine**

Responsabile della visualizzazione interattiva delle simulazioni.

**I. Experiment Repository**

Responsabile della conservazione di genomi, metriche, seed, risultati e video.

La simulazione deve poter funzionare senza rendering, per consentire valutazioni rapide.

# 13. Piano di esplorazione

Non implementare tutto contemporaneamente.

Procedere per milestone.

## M0 — Analisi e benchmark

- Ispezionare il codice esistente.
- Individuare le attuali forze e i parametri disponibili.
- Misurare il tempo necessario per simulare un individuo.
- Identificare i colli di bottiglia.
- Verificare la riproducibilità tramite seed.
- Proporre un'architettura di integrazione.

Deliverable: rapporto tecnico e benchmark.

## M1 — Modello planetario minimo

- Implementare i sette canali planetari.
- Definire le componenti elementari delle forze.
- Implementare le modulazioni cicliche.
- Introdurre eterogeneità gaussiana delle particelle.
- Introdurre cicli individuali.
- Verificare che tutte le forze agiscano contemporaneamente.

Non introdurre ancora l'algoritmo genetico.

Deliverable: simulazione parametrica funzionante.

## M2 — Metriche e diagnostica

- Implementare gli indici energetici.
- Implementare gli indici strutturali.
- Implementare gli indici dinamici.
- Implementare il riconoscimento diagnostico dei quattro regimi.
- Verificare la correlazione tra indicatori e comportamento visivo.

Deliverable: simulazione strumentata e dashboard diagnostica.

## M3 — Primo algoritmo genetico

- Definire il genoma.
- Implementare popolazione, selezione, mutazione e crossover.
- Implementare la fitness multi-obiettivo.
- Implementare i livelli di valutazione.
- Introdurre i limiti di costo computazionale.
- Conservare lo storico delle generazioni.

Iniziare con uno spazio di ricerca ridotto.

Deliverable: prima ricerca evolutiva funzionante.

## M4 — Esplorazione e confronto

Eseguire più esperimenti:

- Ricerca delle combinazioni planetarie.
- Ricerca delle intensità.
- Ricerca dei periodi.
- Ricerca delle distribuzioni gaussiane.
- Ricerca delle interazioni.
- Ricerca dei parametri dei legami.

Confrontare i risultati e verificare quali parametri influenzano maggiormente ciascun regime.

Deliverable: archivio di individui interessanti e rapporto sui risultati.

## M5 — Validazione visiva e robustezza

- Visualizzare i migliori individui.
- Confrontare i risultati.
- Ripetere le simulazioni con seed differenti.
- Verificare la stabilità delle quattro fasi.
- Identificare eventuali scorciatoie dell'algoritmo.
- Registrare le valutazioni umane.

Deliverable: shortlist di candidati validati.

# 14. Criteri di successo

La fase di esplorazione è riuscita quando:

1. Esiste un unico motore dinamico basato sulle sette forze planetarie.
2. Le forze sono cicliche e contemporaneamente attive.
3. Le particelle possiedono caratteristiche individuali distribuite statisticamente.
4. Il sistema può generare i quattro comportamenti elementali senza preset.
5. Gli indicatori globali consentono di distinguere i quattro regimi.
6. La funzione di fitness valuta separatamente le quattro fasi.
7. L'algoritmo genetico trova configurazioni progressivamente migliori.
8. Il costo di valutazione degli individui è controllato.
9. È possibile visualizzare e confrontare gli individui migliori.
10. I risultati sono riproducibili e robusti rispetto ai seed.

Non considerare il progetto completato soltanto perché l'algoritmo converge o perché i valori degli indicatori rientrano nei target.

La qualità visiva e l'approvazione umana restano criteri di accettazione.

# 15. Istruzioni operative per la Software House AI

Iniziare con una fase di ricerca, senza riscrivere immediatamente l'intera simulazione.

Prima di implementare:

1. Analizzare il modello dinamico attualmente presente.
2. Identificare quali parti possono essere riutilizzate.
3. Proporre una prima definizione delle sette forze planetarie e delle relative componenti.
4. Definire un genoma iniziale con un numero contenuto di parametri.
5. Proporre gli indicatori globali e i relativi target iniziali.
6. Definire una strategia di ottimizzazione compatibile con il budget computazionale.
7. Stimare il costo di una ricerca genetica iniziale.
8. Presentare un piano di esperimenti controllati.

Non assumere che tutte le ipotesi contenute in questo documento siano corrette.

La Software House AI deve poter criticare il modello, individuare ambiguità, proporre alternative e motivare le proprie scelte.

Le decisioni architetturali che modificano il modello concettuale devono essere presentate prima dell'implementazione.

**Risultato atteso della prima esplorazione:** dimostrare che un insieme comune di sette forze planetarie cicliche, applicate a particelle eterogenee, può generare quattro regimi dinamici riconoscibili e visivamente interessanti, individuando attraverso l'ottimizzazione evolutiva i parametri più promettenti.

---

**Idea centrale:** i pianeti non rappresentano le quattro fasi. Rappresentano le forze che governano il mondo. I quattro elementi sono i diversi stati collettivi che possono emergere dall'interazione di queste forze.