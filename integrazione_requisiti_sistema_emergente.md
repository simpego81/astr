# INTEGRAZIONE REQUISITI — SISTEMA EMERGENTE E PARTICELLE ETEROGENEE
## Estensione della specifica `PARTICLE ELEMENTS`

**Destinatario:** Software House AI  
**Tipo documento:** integrazione e chiarimento dei requisiti funzionali, dinamici e di validazione  
**Priorità:** alta — questa integrazione corregge l'impostazione concettuale del modello  
**Relazione con la specifica precedente:** leggere insieme al documento principale. In caso di conflitto, per i punti qui trattati prevale questa integrazione.

---

# 1. Correzione fondamentale della visione

La simulazione NON deve essere un sistema di particelle che esegue quattro comportamenti predefiniti in sequenza.

Deve essere un **sistema dinamico emergente composto da particelle eterogenee e autonome**, nel quale le quattro fasi simboliche — Fuoco, Terra, Aria e Acqua — sono riconosciute a partire dalle proprietà collettive osservabili del sistema.

Le fasi non devono essere imposte alle particelle da un timer o da un controller che cambia direttamente i parametri globali in momenti prestabiliti.

Il sistema deve evolvere attraverso:
- proprietà individuali differenti;
- cicli interni indipendenti;
- forze di interazione locali;
- formazione, evoluzione e rottura di legami;
- trasferimento e dissipazione di energia;
- interazioni tra particelle e aggregati;
- variazioni spontanee degli indicatori collettivi.

**La fase è una descrizione dello stato del sistema, non un comando impartito al sistema.**

Il ciclo Fuoco → Terra → Aria → Acqua → Fuoco deve emergere dalla dinamica. Non deve essere semplicemente riprodotto come una timeline precalcolata.

È possibile mantenere una modalità di regia temporale per esigenze di produzione video, ma essa deve essere secondaria e non deve sostituire la simulazione emergente.

---

# 2. Architettura concettuale a due livelli

Il modello deve distinguere chiaramente due livelli interagenti.

## 2.1 Livello individuale — particelle autonome

Ogni particella deve possedere caratteristiche e variabili interne proprie.

Non tutte le particelle devono avere la stessa intensità di attrazione, repulsione, agitazione o capacità di formare legami.

Ogni particella deve avere almeno:
- posizione;
- velocità;
- accelerazione;
- massa/inertia di base;
- intensità individuale di repulsione;
- intensità individuale di attrazione;
- raggio di interazione;
- livello di agitazione o energia interna;
- fase/ciclo interno;
- propensione alla formazione dei legami;
- resistenza o soglia di rottura dei legami;
- eventuali proprietà aggiuntive individuate durante la ricerca.

Le proprietà possono evolvere nel tempo. Non devono essere necessariamente costanti per tutta la simulazione.

Ogni particella deve poter attraversare cicli interni di attivazione, rilassamento, attrazione, repulsione e recupero, con tempi e ampiezze individuali.

## 2.2 Livello collettivo — sistema emergente

Il comportamento collettivo deve essere calcolato a partire dagli stati individuali e dalle interazioni locali.

Il sistema deve poter manifestare:
- espansione;
- condensazione;
- aggregazione;
- formazione di reti;
- flussi e movimenti coerenti;
- stabilizzazione;
- accumulo di stress;
- rotture e nuove espansioni.

Non deve esistere una regola che assegna a tutte le particelle lo stesso comportamento solo perché il sistema è entrato in una determinata fase.

La fase collettiva influenza eventualmente le particelle attraverso campi, condizioni ambientali o feedback, ma non le rende uniformi.

---

# 3. Eterogeneità delle particelle e distribuzioni statistiche

## 3.1 Distribuzione gaussiana delle proprietà

Le caratteristiche individuali devono essere inizializzate, dove appropriato, attraverso distribuzioni statistiche.

Per esempio:
- forza di attrazione;
- forza di repulsione;
- soglia di formazione dei legami;
- soglia di rottura;
- velocità del ciclo interno;
- energia interna;
- raggio di interazione;
- inerzia.

La distribuzione normale (gaussiana) è il punto di partenza da sperimentare.

Per ogni proprietà configurabile prevedere:
- media;
- deviazione standard;
- minimo e massimo effettivi;
- eventuale correlazione con altre proprietà;
- seed per la generazione riproducibile.

Non usare una distribuzione normale non limitata direttamente per parametri che non possono essere negativi. Valutare distribuzioni troncate, trasformazioni o altre distribuzioni appropriate.

La distribuzione gaussiana è un requisito di esplorazione, non un dogma: il Creative Director e il Validatore devono poter confrontare distribuzione normale, uniforme, bimodale e altre distribuzioni quando producono comportamenti interessanti.

## 3.2 Correlazioni tra caratteristiche

Non assumere che tutte le proprietà siano indipendenti.

Esplorare correlazioni, ad esempio:
- particelle con elevata attrazione potrebbero avere anche maggiore propensione alla formazione di legami;
- particelle con elevata repulsione potrebbero avere una soglia di rottura più bassa;
- particelle con cicli più rapidi potrebbero avere maggiore agitazione;
- particelle con legami più resistenti potrebbero avere maggiore capacità di trasmettere movimento agli aggregati.

Le correlazioni devono essere parametriche e verificabili. Non introdurre relazioni arbitrarie senza documentarle.

## 3.3 Eterogeneità dinamica

Le differenze non devono essere solo iniziali.

Ogni particella deve poter evolvere secondo un ciclo interno indipendente, con:
- periodo proprio;
- fase iniziale casuale;
- ampiezza;
- velocità di evoluzione;
- risposta alle interazioni locali;
- eventuale adattamento allo stato del cluster di appartenenza.

I cicli possono essere periodici, quasi-periodici, stocastici o guidati da eventi. Il team deve confrontare queste possibilità.

La distribuzione dei cicli deve evitare che tutte le particelle oscillino in sincronia.

---

# 4. Interazioni locali: attrazione e repulsione individuali

La forza di interazione tra due particelle deve dipendere dalle proprietà di entrambe, dalla loro distanza relativa e dal loro stato interno.

Non deve esistere soltanto un unico valore globale di `attractionStrength` o `repulsionStrength`.

## 4.1 Attrazione individuale

Ogni particella possiede una propria capacità di attrarre le altre.

L'interazione tra due particelle deve essere calcolata combinando le proprietà di entrambe. Il team deve valutare formule simmetriche o altre formulazioni motivate.

Esempio concettuale:
- particella A: attrazione elevata, repulsione bassa;
- particella B: attrazione elevata, repulsione bassa;
- A e B si attraggono intensamente e formano un legame;
- la coppia può diventare un nucleo di aggregazione.

## 4.2 Repulsione individuale

Ogni particella possiede anche una propria intensità di repulsione.

Esempio:
- particella C: attrazione bassa, repulsione elevata;
- particella D: attrazione elevata, repulsione bassa;
- D tende ad avvicinarsi ad altre particelle attrattive;
- C tende a evitare le zone dense o a essere spostata dai cluster in formazione.

La repulsione deve poter produrre competizione spaziale e pressione locale, non soltanto impedire la sovrapposizione geometrica.

È comunque necessario mantenere un meccanismo di esclusione a corto raggio o collisione morbida per evitare che le particelle collassino nella stessa posizione.

## 4.3 Interazione asimmetrica e reciprocità

Le forze interne possono essere diverse, ma il modello deve chiarire come viene rispettata o deliberatamente abbandonata la reciprocità delle forze.

Preferire, come baseline, interazioni a coppie simmetriche che rispettino azione e reazione. Se si sperimentano interazioni non reciproche, il modello deve dichiarare che si tratta di un sistema attivo/non conservativo e spiegare quali sorgenti di energia o quantità di moto sono implicate.

Non introdurre asimmetrie nascoste solo per ottenere un effetto visivo.

---

# 5. Dinamica specifica delle quattro fasi emergenti

Le descrizioni seguenti sono criteri per riconoscere i regimi collettivi, non istruzioni per forzare tutte le particelle ad assumere gli stessi parametri.

## 5.1 FUOCO — regime di repulsione ed espansione

Il Fuoco deve emergere quando, a livello collettivo:
- la repulsione effettiva prevale sull'attrazione;
- l'energia cinetica media è elevata;
- la densità tende a diminuire;
- i legami sono pochi, fragili o frequentemente rotti;
- il sistema presenta elevata dispersione e agitazione.

A livello individuale:
- alcune particelle hanno repulsione molto elevata;
- altre possono mantenere attrazione significativa;
- le particelle possono trovarsi in momenti diversi dei propri cicli;
- non tutte devono esplodere o allontanarsi nello stesso istante.

### Transizione Fuoco → Terra

La fase Terra deve emergere quando la repulsione collettiva diminuisce rispetto all'attrazione e l'agitazione si riduce.

Importante:
- la repulsione deve diminuire in modo progressivo;
- non deve essere azzerata;
- deve restare attiva a corto raggio per impedire collassi;
- alcune particelle possono continuare a essere fortemente repulsive;
- l'attrazione può iniziare a prevalere localmente prima che ciò avvenga globalmente.

La transizione deve poter avvenire in modo differenziato nello spazio: alcuni cluster possono condensarsi mentre altre particelle sono ancora in espansione.

## 5.2 TERRA — regime di condensazione e aggregazione

La Terra deve emergere quando:
- l'attrazione locale inizia a prevalere in regioni significative;
- la densità aumenta;
- si formano cluster;
- cresce il numero di legami;
- diminuisce l'agitazione media;
- le particelle iniziano a organizzarsi in strutture persistenti.

La formazione degli aggregati deve dipendere dalle caratteristiche individuali.

Non tutte le particelle devono aggregarsi nello stesso momento o con la stessa velocità.

Alcune particelle possono restare isolate o repulsive, altre possono diventare nuclei di aggregazione.

## 5.3 ARIA — attrazione magnetica, connessione e movimento collettivo

Questa fase richiede una caratterizzazione più precisa.

L'Aria deve evidenziare un sistema di attrazioni simili a interazioni magnetiche, nel quale le particelle con proprietà compatibili si cercano e si connettono rapidamente.

La dinamica deve essere caratterizzata da:
- attrazione intensa tra determinate coppie o gruppi;
- selettività dovuta alle proprietà individuali;
- formazione rapida di legami;
- cluster che si muovono nello spazio;
- propagazione del movimento attraverso le connessioni;
- inerzia e coerenza del movimento degli aggregati;
- presenza contemporanea di particelle repulsive che vengono deviate, spostate o escluse dai cluster.

### Esempio comportamentale obbligatorio

Considerare una popolazione eterogenea:

- gruppo A: attrazione elevata e repulsione bassa;
- gruppo B: attrazione intermedia e repulsione intermedia;
- gruppo C: attrazione bassa e repulsione elevata.

Durante il regime Aria:
1. Le particelle del gruppo A si attraggono rapidamente.
2. Formano legami e cluster.
3. I cluster acquisiscono movimento collettivo.
4. Le particelle del gruppo B possono essere coinvolte, deviate o agganciate in base alle interazioni locali.
5. Le particelle del gruppo C tendono a respingersi o a essere spinte fuori dalle zone di aggregazione.
6. La popolazione non si muove in modo uniforme: emergono gruppi, flussi, separazioni e interazioni.

Il risultato desiderato è una dinamica ricca e leggibile, non una semplice nuvola di particelle che si sposta tutta nella stessa direzione.

### Movimento e inerzia degli aggregati

Quando le particelle si connettono, il cluster deve acquisire una dinamica collettiva.

Esplorare:
- massa effettiva del cluster come somma delle masse delle particelle;
- conservazione approssimata della quantità di moto durante la formazione dei legami;
- trasferimento del movimento attraverso legami elastici;
- smorzamento interno e attrito con l'ambiente;
- risposta del cluster alle forze esterne;
- deformazione e riorganizzazione del cluster.

Non aumentare arbitrariamente la massa delle singole particelle quando si connettono. L'inerzia collettiva deve emergere dalla massa complessiva e dalla struttura dei legami, oppure da un modello astratto esplicitamente documentato.

## 5.4 ACQUA — regime di stabilizzazione e rete persistente

L'Acqua deve emergere quando:
- la rete di legami diventa persistente;
- la velocità media diminuisce;
- le oscillazioni si attenuano;
- le distanze tra particelle connesse diventano relativamente regolari;
- il sistema presenta connettività elevata;
- la struttura collettiva mantiene micro-movimenti.

Non imporre una griglia statica globale. Esplorare reti ordinate emergenti da interazioni locali.

La fase deve restare dinamica a livello microscopico, anche quando il comportamento collettivo appare stabile.

### Transizione Acqua → Fuoco

La rottura deve emergere da instabilità e stress accumulato:
- stress locale dei legami;
- energia interna delle particelle;
- deformazioni della rete;
- perturbazioni che si propagano;
- rotture locali che possono innescare altre rotture.

Il sistema deve poter passare da una rete stabile a una liberazione progressiva o a una rottura a cascata.

---

# 6. Le fasi sono indici collettivi, non stati imposti

Questa è una modifica architetturale fondamentale.

Implementare un sistema di **Emergent Phase Detection** che osserva gli indicatori del sistema e stima il regime collettivo attuale.

Non deve essere il Phase Controller a cambiare direttamente il comportamento delle particelle.

## 6.1 Indicatori da calcolare

Calcolare in tempo reale almeno:

### Indicatori energetici
- energia cinetica media e distribuzione;
- velocità media e dispersione delle velocità;
- energia interna media;
- energia elastica dei legami, se il modello la prevede;
- stress medio e distribuzione dello stress;
- tasso di dissipazione o smorzamento, se stimabile.

### Indicatori di interazione
- attrazione effettiva media;
- repulsione effettiva media;
- rapporto attrazione/repulsione;
- numero di interazioni attive;
- numero di legami;
- tasso di formazione dei legami;
- tasso di rottura dei legami.

### Indicatori strutturali
- densità locale e globale;
- distanza media tra vicini;
- numero di cluster;
- dimensione media e massima dei cluster;
- grado medio della rete;
- componente connessa maggiore;
- persistenza temporale dei legami.

### Indicatori dinamici
- divergenza o convergenza locale del flusso;
- coerenza delle velocità tra vicini;
- vorticità o rotazione locale, se utile;
- mobilità dei cluster;
- stabilità temporale della struttura.

## 6.2 Classificatore delle fasi

Il sistema deve utilizzare questi indici per stimare la fase collettiva.

Possibile impostazione iniziale:

| Fase | Segnali collettivi principali |
|---|---|
| Fuoco | repulsione relativa elevata, energia cinetica elevata, densità in calo, legami fragili |
| Terra | attrazione locale crescente, densità crescente, formazione di cluster, agitazione in calo |
| Aria | attrazione selettiva intensa, legami dinamici, mobilità dei cluster, flussi coerenti |
| Acqua | connettività persistente, stress relativamente stabile, velocità ridotta, rete stabile |

Il team deve definire:
- normalizzazione degli indicatori;
- soglie o classificatore;
- pesi relativi;
- finestre temporali;
- isteresi per evitare oscillazioni rapide tra fasi;
- gestione degli stati misti o di transizione.

Non usare un singolo indicatore per determinare la fase. La classificazione deve basarsi su una combinazione di indici.

## 6.3 Fasi miste e transizioni locali

Il sistema non deve essere obbligato ad avere una sola fase dominante in tutto il campo.

Prevedere:
- fase globale prevalente;
- distribuzione locale delle fasi;
- percentuale di particelle o cluster associate a ciascun regime;
- zone di transizione;
- eventuali regimi simultanei.

Esempio: il sistema può essere globalmente in Terra, mentre un cluster manifesta già caratteristiche di Aria e alcune particelle isolate sono ancora in Fuoco.

La UI deve poter visualizzare questa eterogeneità.

## 6.4 Feedback emergente

Dopo aver identificato una fase, il sistema può usare l'informazione come feedback ambientale debole, ma non come comando rigido.

Esempio:
- quando aumenta il regime Fuoco, può aumentare la probabilità di attivazione di cicli repulsivi;
- quando emerge Terra, può diventare più probabile la formazione di legami;
- quando emerge Aria, possono attivarsi più facilmente interazioni magnetiche e propagazione del movimento;
- quando emerge Acqua, può aumentare la persistenza dei legami e lo stress interno.

Questo feedback deve essere sperimentale, graduale e documentato. Deve essere possibile disattivarlo per verificare se le fasi emergono anche senza retroazione.

**Requisito di validazione:** il team deve dimostrare la differenza tra:
1. sistema emergente senza feedback delle fasi;
2. sistema emergente con feedback debole;
3. sistema pilotato da fasi temporali.

La soluzione finale deve privilegiare il comportamento emergente e non la semplice regia a stati.

---

# 7. Modello dei cicli individuali

Ogni particella deve poter attraversare un ciclo interno indipendente dagli altri.

Il ciclo può modulare:
- attrazione;
- repulsione;
- agitazione;
- capacità di formare legami;
- soglia di rottura;
- energia interna.

Esempio concettuale:

Una particella può attraversare:
1. stato di attivazione repulsiva;
2. rilassamento;
3. stato attrattivo;
4. formazione di legami;
5. accumulo di stress;
6. rilascio o nuova attivazione.

Ogni particella deve avere:
- periodo proprio;
- fase iniziale casuale;
- ampiezza propria;
- risposta alle forze esterne;
- eventuale sincronizzazione parziale con i vicini;
- eventuale desincronizzazione dovuta a perturbazioni.

Il ciclo non deve essere necessariamente sinusoidale. Esplorare oscillatori, processi stocastici e modelli event-driven.

La distribuzione dei periodi e delle fasi deve impedire una sincronizzazione globale artificiale.

Il team deve verificare se i cicli individuali possono generare spontaneamente alternanza tra espansione e aggregazione a livello collettivo.

---

# 8. Nuovi requisiti di interfaccia e osservabilità

Il laboratorio deve consentire di capire perché il sistema sta assumendo un certo comportamento.

## 8.1 Pannello individuale

Selezionando una particella, mostrare:
- attrazione individuale;
- repulsione individuale;
- energia interna;
- fase del ciclo;
- velocità;
- legami attivi;
- stress;
- proprietà statistiche rispetto alla popolazione.

Prevedere una modalità che mostri la distribuzione statistica delle proprietà di tutte le particelle.

## 8.2 Pannello collettivo

Mostrare:
- fase emergente stimata;
- confidenza o punteggio di appartenenza alle quattro fasi;
- indicatori che hanno determinato la classificazione;
- percentuale di particelle/cluster per regime locale;
- evoluzione temporale degli indicatori.

## 8.3 Visualizzazione delle interazioni

Prevedere:
- colore delle particelle in base al rapporto attrazione/repulsione;
- vettori delle forze;
- legami con intensità visiva proporzionale alla forza o allo stress;
- cluster evidenziati;
- visualizzazione delle particelle repulsive che vengono escluse dagli aggregati;
- heatmap di densità o stress.

La visualizzazione diagnostica deve poter essere disattivata per la resa cinematografica.

## 8.4 Parametri statistici

Per ogni proprietà distribuita:
- media;
- deviazione standard;
- forma della distribuzione;
- seed;
- possibilità di rigenerare la popolazione;
- possibilità di modificare la distribuzione senza riavviare l'intera applicazione, se tecnicamente possibile.

---

# 9. Esperimenti obbligatori

Il team deve realizzare esperimenti comparabili e documentati.

## Esperimento A — Popolazione omogenea vs eterogenea

Confrontare:
- tutte le particelle con le stesse proprietà;
- particelle con proprietà distribuite gaussianamente;
- particelle con distribuzioni bimodali.

Obiettivo: verificare se l'eterogeneità genera fenomeni collettivi più ricchi e interessanti.

## Esperimento B — Cicli individuali sincronizzati vs indipendenti

Confrontare:
- un ciclo globale comune;
- cicli individuali con fasi casuali;
- cicli individuali con periodi distribuiti.

Obiettivo: verificare se emergono comportamenti collettivi senza sincronizzazione imposta.

## Esperimento C — Attrazione selettiva

Creare gruppi con:
- attrazione elevata / repulsione bassa;
- attrazione media / repulsione media;
- attrazione bassa / repulsione elevata.

Verificare la formazione di cluster, la competizione spaziale e lo spostamento delle particelle repulsive.

## Esperimento D — Aria e inerzia dei cluster

Verificare che:
- le particelle attrattive si connettano rapidamente;
- i cluster acquisiscano movimento collettivo;
- la struttura dei legami trasmetta movimento;
- i cluster mantengano una certa inerzia;
- le particelle repulsive vengano deviate o spostate;
- non si produca un moto uniforme artificiale di tutte le particelle.

## Esperimento E — Emergent phase detection

Disattivare qualsiasi timeline e verificare se gli indicatori permettono di identificare regimi riconoscibili.

Documentare:
- quando il sistema è classificato Fuoco;
- quando emergono condizioni Terra;
- quando emerge Aria;
- quando si stabilizza in Acqua;
- se e come torna a Fuoco;
- se il sistema resta bloccato in uno stato;
- se le transizioni sono spontanee o richiedono feedback.

## Esperimento F — Distribuzione e correlazione

Confrontare:
- distribuzioni gaussiane indipendenti;
- distribuzioni gaussiane correlate;
- distribuzioni bimodali;
- differenti deviazioni standard.

Obiettivo: individuare il livello di eterogeneità che produce la dinamica più interessante senza rendere il sistema incontrollabile.

---

# 10. Criteri di validazione aggiornati

La soluzione non può essere approvata se si limita a:
- cambiare globalmente il valore di attrazione e repulsione in base a un timer;
- applicare a tutte le particelle lo stesso comportamento;
- simulare Aria aumentando semplicemente la velocità di tutte le particelle;
- simulare Acqua congelando la scena;
- creare legami solo per ragioni estetiche;
- dichiarare una fase senza mostrare gli indicatori che la giustificano.

La validazione deve verificare:

1. Le particelle presentano differenze individuali misurabili.
2. Le proprietà individuali seguono distribuzioni configurabili e riproducibili.
3. I cicli individuali non sono perfettamente sincronizzati.
4. Le interazioni dipendono dalle proprietà delle particelle coinvolte.
5. Particelle con elevata attrazione possono formare cluster selettivi.
6. Particelle repulsive possono essere spostate o escluse dai cluster.
7. I cluster sviluppano una dinamica collettiva e inerzia coerente con il modello.
8. Le fasi sono riconosciute da indici collettivi.
9. Il sistema può mostrare fasi locali differenti.
10. Le transizioni non dipendono obbligatoriamente da una timeline.
11. La simulazione è riproducibile con seed.
12. La dinamica non collassa né diverge nelle configurazioni approvate.

---

# 11. Deliverable aggiuntivi richiesti

Oltre ai deliverable della specifica principale, consegnare:

1. **Particle Heterogeneity Design:** descrizione delle proprietà individuali e delle distribuzioni statistiche.
2. **Individual Cycle Model:** modello dei cicli interni e loro interazioni.
3. **Pairwise Interaction Model:** formule e regole per attrazione e repulsione tra particelle eterogenee.
4. **Emergent Phase Detector:** indicatori, normalizzazioni, classificazione, isteresi e gestione delle fasi miste.
5. **Cluster Dynamics Model:** calcolo della massa/inerzia effettiva e trasmissione del movimento.
6. **Experimental Report:** risultati degli esperimenti A–F, con screenshot, clip, seed e parametri.
7. **Revised Interactive Lab:** pannelli per osservare e modificare proprietà individuali e collettive.

---

# 12. Nuova milestone prioritaria

Prima di perfezionare rendering, effetti e resa cinematografica, realizzare un prototipo che dimostri il concetto di emergenza.

La prima milestone aggiornata deve contenere:

- 500–1.000 particelle;
- proprietà individuali distribuite statisticamente;
- almeno attrazione e repulsione individuali;
- cicli interni con fasi e periodi differenti;
- interazioni locali dipendenti dalle proprietà di entrambe le particelle;
- formazione e rottura dei legami;
- cluster con dinamica collettiva;
- indicatori energetici e strutturali;
- rilevatore delle quattro fasi emergenti;
- visualizzazione delle fasi locali e globale;
- modalità senza timeline;
- seed riproducibile;
- pannello per modificare media e deviazione standard delle proprietà.

Il prototipo deve dimostrare in particolare il comportamento descritto per Aria: particelle con elevata attrazione che si aggregano rapidamente, acquisiscono movimento collettivo e spostano le particelle più repulsive.

**La priorità non è ancora ottenere quattro scene perfette. La priorità è dimostrare che il sistema possiede una dinamica interna ricca, eterogenea e autonoma dalla quale le quattro fasi possano emergere.**

---

# 13. Istruzione finale alla Software House AI

Rivedere l'architettura e i requisiti della specifica principale alla luce di questa integrazione.

Non limitarsi ad aggiungere nuovi slider o parametri al modello esistente. Verificare se l'architettura attuale è realmente in grado di rappresentare:
- particelle eterogenee;
- cicli individuali;
- interazioni locali selettive;
- dinamica dei cluster;
- fasi collettive emergenti.

Se il modello attuale è basato prevalentemente su quattro preset globali, riconoscerlo come insufficiente e proporre una revisione del motore.

Prima di riscrivere il software, presentare:
1. analisi delle differenze tra architettura attuale e architettura richiesta;
2. componenti da mantenere;
3. componenti da modificare o eliminare;
4. nuovo modello concettuale;
5. piano incrementale di implementazione;
6. test che dimostrino l'emergenza del comportamento.

**Principio guida: non animare le quattro fasi. Costruire un mondo di particelle che, interagendo secondo regole individuali e collettive, possa attraversarle.**
