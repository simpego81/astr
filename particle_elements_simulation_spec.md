# SPECIFICA DI PROGETTO — PARTICLE ELEMENTS
## Laboratorio interattivo per la simulazione dei quattro elementi

**Destinatario:** Software House AI  
**Tipo di attività:** ricerca creativa, prototipazione tecnica e implementazione di una simulazione visuale  
**Output principale:** applicazione interattiva client-side per esplorare e valutare una simulazione di particelle che attraversa le quattro fasi simboliche Fuoco, Terra, Aria e Acqua.  
**Contesto:** primo video di una serie internazionale di animazioni matematico-astrologiche.  
**Linguaggio visivo:** particelle, campi di forza, legami, aggregati, reti e trasformazioni emergenti.

---

# 1. Visione e obiettivo

Realizzare un sistema di particelle autonomo nel quale le quattro fasi non siano quattro scene scollegate o quattro effetti grafici predefiniti, ma quattro regimi dinamici emergenti dallo stesso sistema.

Il sistema deve attraversare ciclicamente:

1. **FUOCO — Espansione:** elevata agitazione, repulsione, dispersione e rottura delle strutture.
2. **TERRA — Condensazione:** diminuzione dell'agitazione, prevalenza dell'attrazione, aggregazione e formazione dei primi legami.
3. **ARIA — Connessione dinamica:** rete di legami mobile, flessibile e in movimento; propagazione di perturbazioni e onde attraverso la struttura.
4. **ACQUA — Stabilizzazione:** rete più ordinata, densa e stabile, con oscillazioni ridotte e legami persistenti.
5. **RINNOVO DEL CICLO:** accumulo di stress/energia interna, instabilità dei legami e nuova espansione.

La simulazione deve essere visivamente affascinante, ma anche comprensibile e controllabile. Non è sufficiente che le particelle si muovano: lo spettatore deve poter percepire una trasformazione progressiva da caos a ordine, da dispersione a connessione, da movimento a stabilità e nuovamente a liberazione.

## 1.1 Obiettivo del prototipo

Consegnare un laboratorio interattivo che consenta al committente di:

- osservare il ciclo completo in tempo reale;
- mettere in pausa, riprendere e riavviare la simulazione;
- modificare i parametri delle forze;
- cambiare durata e intensità delle quattro fasi;
- osservare la formazione e la rottura dei legami;
- confrontare diverse architetture dinamiche;
- salvare e richiamare configurazioni;
- esportare una registrazione o una sequenza di frame per la successiva produzione video;
- capire, attraverso una spiegazione accessibile, quali regole producono il comportamento osservato.

**Non anticipare la scelta del modello fisico definitivo.** Una parte sostanziale del lavoro consiste proprio nel confrontare più modelli e individuare quello che produce il miglior equilibrio tra coerenza, stabilità, controllabilità e resa estetica.

---

# 2. Principi progettuali

## 2.1 Un solo sistema, quattro regimi

Le particelle devono appartenere sempre allo stesso sistema. Le fasi modificano gradualmente i parametri, le forze e le regole di formazione/rottura dei legami.

Evitare transizioni che nascondano il passaggio da una simulazione all'altra, sostituiscano le particelle o ricostruiscano artificialmente la scena.

## 2.2 Comportamento emergente

Le forme devono emergere principalmente dalle interazioni locali tra particelle e non da traiettorie o posizioni assegnate manualmente.

Sono ammesse forze globali, campi esterni e vincoli, ma devono essere espliciti e comprensibili.

## 2.3 Parametri osservabili

Ogni parametro importante deve essere accessibile e modificabile dall'interfaccia. Non introdurre numeri magici nascosti nel codice.

## 2.4 Separazione tra fisica e regia

Il motore fisico deve essere indipendente dalla regia temporale del video.

- Il **motore** calcola forze, accelerazioni, posizioni, velocità, legami e variabili interne.
- Il **regista temporale** controlla come evolvono i parametri nel tempo.
- Il **renderer** trasforma lo stato del sistema in immagini.
- L'**interfaccia** permette di modificare e osservare il comportamento.

La regia può pilotare parametri globali, ma non deve falsificare lo stato fisico del sistema per ottenere una scena precostituita.

---

# 3. Ricerca preliminare: confrontare almeno tre modelli

Prima dell'implementazione definitiva, attivare un gruppo di lavoro composto da un ruolo creativo e un ruolo validatore.

## 3.1 Ruolo CREATIVE DIRECTOR / DYNAMICS EXPLORER

Missione: esplorare le possibilità espressive del sistema.

Deve proporre almeno tre architetture alternative:

### Modello A — Forze globali governate dalle fasi

Tutte le particelle condividono un insieme di parametri globali che varia nel tempo:

- intensità della repulsione;
- intensità dell'attrazione;
- agitazione termica;
- viscosità/smorzamento;
- intensità dei campi di movimento;
- probabilità di formazione dei legami;
- probabilità di rottura dei legami;
- rigidità e lunghezza preferita dei legami.

Vantaggi:
- semplice da comprendere e controllare;
- adatto a una regia temporale precisa;
- facile da calibrare.

Rischi:
- comportamento potenzialmente uniforme e meccanico;
- transizioni percepite come cambi di preset anziché fenomeni emergenti.

### Modello B — Proprietà e stati interni per particella

Ogni particella possiede variabili proprie, per esempio:

- energia interna;
- temperatura locale;
- carica o polarità simbolica;
- stato di coesione;
- stress;
- propensione a creare legami;
- fase locale o risposta al campo globale.

Le particelle possono reagire in modo diverso alla stessa fase. L'energia o lo stress può propagarsi tra vicini.

Vantaggi:
- maggiore varietà e ricchezza;
- possibilità di fenomeni locali, onde, cluster e transizioni non uniformi;
- maggiore sensazione di organismo vivente.

Rischi:
- maggiore complessità;
- possibile instabilità;
- calibrazione più difficile;
- comportamento meno prevedibile.

### Modello C — Sistema ibrido globale + locale

Un controller globale definisce il regime prevalente, mentre ogni particella possiede variabili locali che introducono differenze e ritardi.

Esempio:
- il controller entra nella fase Terra e riduce progressivamente l'agitazione;
- le particelle con maggiore energia interna impiegano più tempo a calmarsi;
- la densità locale aumenta l'attrazione;
- i cluster possono stabilizzarsi in tempi diversi;
- durante Aria le perturbazioni si propagano lungo i legami;
- in Acqua la rete raggiunge una stabilità prevalente, ma non assoluta.

Questo modello è il candidato iniziale preferito, ma non deve essere scelto senza confronto sperimentale.

## 3.2 Ruolo VALIDATOR / PHYSICS & VISUAL QA

Missione: verificare che ogni proposta sia:

- implementabile;
- stabile numericamente;
- coerente con le regole dichiarate;
- controllabile attraverso parametri;
- capace di generare le quattro fasi in modo riconoscibile;
- sufficientemente efficiente per animazioni fluide.

Il validatore deve contestare le idee creative quando producono effetti puramente cosmetici o incoerenze dinamiche.

Deve inoltre distinguere:
- modello fisico plausibile;
- modello matematico astratto;
- metafora visuale intenzionale.

Non è necessario simulare la fisica reale di quattro sostanze. Si sta costruendo un sistema dinamico artistico e matematico ispirato a quattro principi simbolici. Le analogie devono essere dichiarate e non presentate come leggi fisiche reali.

## 3.3 Processo decisionale

Per ogni modello:

1. formulare le regole;
2. implementare un prototipo minimo;
3. eseguire test con gli stessi seed e condizioni iniziali;
4. registrare sequenze delle quattro fasi;
5. misurare indicatori quantitativi;
6. assegnare valutazioni qualitative;
7. documentare vantaggi e limiti;
8. proporre il modello vincitore o una combinazione motivata.

Il report deve includere una matrice comparativa A/B/C e una raccomandazione motivata. Non scegliere il modello solo perché produce l'immagine più spettacolare in una singola configurazione.

---

# 4. Sistema dinamico: componenti da esplorare

Questa sezione definisce le famiglie di forze e comportamenti da implementare o sperimentare. Non impone una formula definitiva: il team deve selezionare e documentare le formulazioni migliori.

## 4.1 Stato di una particella

Ogni particella dovrebbe poter contenere almeno:

- identificativo stabile;
- posizione `position`;
- velocità `velocity`;
- accelerazione `acceleration`;
- massa o inerzia;
- raggio visuale;
- energia interna;
- temperatura/agitation;
- stress locale;
- eventuale polarità;
- eventuale fase locale;
- lista dei legami attivi.

Le variabili locali non devono essere tutte obbligatorie nel modello finale: il team deve verificare quali siano davvero utili.

## 4.2 Forze candidate

### A. Repulsione a corto raggio

Impedisce alle particelle di collassare nello stesso punto e genera pressione/espansione.

Da esplorare:
- repulsione morbida;
- repulsione tipo soft-core;
- repulsione dipendente dalla distanza;
- repulsione più intensa in presenza di sovrapposizione.

Parametro concettuale: `repulsionStrength`.

### B. Attrazione a medio raggio

Favorisce aggregazione e condensazione.

Da esplorare:
- attrazione gravitazionale attenuata;
- attrazione con distanza di equilibrio;
- attrazione a raggio limitato;
- attrazione dipendente dalla densità locale;
- attrazione selettiva tra particelle con polarità compatibili.

Parametro concettuale: `attractionStrength`.

Attenzione: una semplice attrazione reciproca può provocare un collasso in un unico punto. Deve essere bilanciata da repulsione a corto raggio, limiti di densità o potenziali con distanza di equilibrio.

### C. Agitazione stocastica / temperatura

Introduce movimento irregolare e impedisce che il sistema diventi statico troppo presto.

Da esplorare:
- rumore casuale indipendente;
- rumore correlato nel tempo;
- Brownian motion;
- perturbazioni locali;
- rumore spaziale coerente.

Parametro concettuale: `thermalEnergy` o `noiseAmplitude`.

Il rumore deve essere riproducibile con seed deterministico, così da poter confrontare le configurazioni.

### D. Smorzamento / viscosità

Riduce la velocità e dissipa energia cinetica.

Parametro concettuale: `damping`.

Deve essere distinto dall'attrazione: una particella può rallentare senza essere attratta da altre.

### E. Forze di legame

Quando due particelle formano un legame, il legame può comportarsi come una molla o un vincolo elastico.

Possibili caratteristiche:
- lunghezza a riposo;
- rigidità;
- smorzamento;
- stress;
- soglia di rottura;
- durata o decadimento;
- capacità di trasmettere perturbazioni.

Parametro concettuale: `bondStiffness`, `bondRestLength`, `bondBreakThreshold`.

Esplorare almeno:
- legami elastici;
- legami con soglia di rottura;
- legami che si rinforzano o indeboliscono nel tempo;
- legami che trasmettono onde o stress ai vicini.

### F. Forze di campo e movimento collettivo

Particolarmente importanti per la fase Aria.

Da esplorare:
- campo vettoriale rotazionale;
- vortici;
- flussi coerenti;
- campi periodici;
- onde di movimento;
- allineamento locale delle velocità;
- propagazione di perturbazioni lungo la rete.

Parametro concettuale: `flowStrength`.

La fase Aria non deve essere semplicemente “particelle più veloci”: deve avere un comportamento fluido, direzionale e interconnesso.

### G. Ordinamento e struttura

Per la fase Acqua esplorare:
- formazione di reti;
- preferenza per determinate distanze;
- coordinazione locale;
- strutture reticolari emergenti;
- rilassamento verso configurazioni stabili.

Non imporre immediatamente una griglia globale. Prima verificare se una struttura ordinata può emergere da regole locali. Se necessario, confrontare un reticolo emergente con un campo di potenziale periodico esplicito, dichiarando la differenza.

---

# 5. Il sistema dei legami

I legami sono un elemento narrativo centrale: devono essere chiaramente visibili e avere una funzione nel sistema dinamico.

## 5.1 Formazione

Un legame può essere creato quando:
- le particelle sono sufficientemente vicine;
- la loro velocità relativa è compatibile;
- l'attrazione supera una soglia;
- la probabilità di legame è sufficientemente alta;
- eventuali condizioni locali sono soddisfatte.

Non creare legami illimitati. Definire un numero massimo di legami per particella oppure una regola di coordinazione.

## 5.2 Evoluzione

Ogni legame deve possedere uno stato:
- appena formato;
- stabile;
- sollecitato;
- indebolito;
- in rottura.

La sua forza può dipendere da:
- distanza corrente;
- velocità relativa;
- energia/stress locale;
- fase globale;
- età del legame;
- perturbazioni ricevute dai vicini.

## 5.3 Rottura

Un legame deve potersi rompere per una regola comprensibile, non per una decisione grafica arbitraria.

Possibili cause:
- stress superiore alla soglia;
- energia interna locale sufficiente;
- distanza eccessiva;
- sollecitazione periodica;
- instabilità propagata nella rete.

Quando un legame si rompe, deve essere possibile osservare una risposta: rilascio di energia, separazione delle particelle, onda o perturbazione locale.

---

# 6. Le quattro fasi: comportamento desiderato

Le descrizioni seguenti sono obiettivi visivi e dinamici, non formule già decise.

## 6.1 FUOCO — Espansione, energia, rottura

**Percezione desiderata:** energia intensa, caos, pressione, esplosione, liberazione.

Comportamenti da esplorare:
- repulsione elevata;
- agitazione stocastica elevata;
- velocità medie elevate;
- legami assenti o fragili;
- frequenti collisioni;
- dispersione e rapida redistribuzione;
- eventuali impulsi di espansione.

La fase deve essere spettacolare, ma non diventare rumore visivo illeggibile. Le particelle devono restare riconoscibili e non uscire definitivamente dal campo di simulazione.

Transizione verso Terra:
- diminuzione graduale dell'agitazione;
- riduzione della repulsione;
- progressivo aumento dell'attrazione;
- comparsa di aggregati;
- prime connessioni.

## 6.2 TERRA — Condensazione, aggregazione, legami

**Percezione desiderata:** densità, peso, coesione, formazione.

Comportamenti da esplorare:
- agitazione in diminuzione;
- attrazione prevalente a medio raggio;
- repulsione a corto raggio ancora attiva;
- formazione di cluster;
- creazione progressiva di legami;
- movimenti più lenti e pesanti;
- strutture locali che si consolidano.

La fase Terra non deve necessariamente diventare statica. Deve comunicare una materia che prende forma.

Transizione verso Aria:
- i legami diventano più elastici;
- aumenta la propagazione delle perturbazioni;
- si introducono flussi coerenti;
- i cluster iniziano a muoversi e a interagire;
- aumenta la mobilità senza perdere completamente la connettività.

## 6.3 ARIA — Flusso, movimento, rete dinamica

**Percezione desiderata:** movimento, leggerezza, connessione, propagazione, circolazione.

Comportamenti da esplorare:
- flussi e vortici;
- velocità medie più elevate rispetto a Terra;
- legami elastici e dinamici;
- oscillazioni delle connessioni;
- propagazione di onde;
- riorganizzazione temporanea della rete;
- aggregati che si muovono come strutture deformabili.

La fase Aria deve distinguersi chiaramente dal Fuoco:
- Fuoco = movimento disordinato e prevalentemente espansivo.
- Aria = movimento organizzato, fluido e correlato.

Transizione verso Acqua:
- diminuzione graduale dei flussi;
- aumento della persistenza dei legami;
- riduzione delle oscillazioni;
- maggiore regolarità delle distanze;
- rilassamento della rete.

## 6.4 ACQUA — Stabilità, rete, equilibrio

**Percezione desiderata:** quiete, continuità, struttura, equilibrio, profondità.

Comportamenti da esplorare:
- rete di legami stabile;
- oscillazioni ridotte;
- velocità medie basse;
- distanze di legame regolari;
- struttura reticolare o quasi-reticolare;
- propagazione lenta e attenuata delle perturbazioni;
- energia interna/stress che aumenta lentamente.

La rete non deve sembrare una semplice immagine congelata. Conservare micro-movimenti, vibrazioni e piccoli segnali di vita.

Transizione verso il nuovo Fuoco:
- accumulo progressivo di stress o energia interna;
- indebolimento di alcuni legami;
- comparsa di instabilità;
- rotture locali;
- propagazione delle rotture;
- liberazione delle particelle e nuova espansione.

---

# 7. Energia e ciclo: attenzione alla coerenza del modello

La richiesta narrativa prevede che nella fase Acqua le particelle accumulino energia potenziale fino a rompere i legami. Questo comportamento deve essere esplorato con attenzione.

In un sistema fisico conservativo l'energia potenziale non “si accumula” automaticamente solo perché la rete è ferma. Inoltre, un legame elastico può immagazzinare energia quando viene deformato, ma la sua rottura richiede una regola e un bilancio energetico coerenti.

Si richiede quindi di confrontare almeno due soluzioni:

### Soluzione 1 — Energia/stress interno

Ogni particella o legame possiede una variabile interna `stress` o `internalEnergy`, alimentata lentamente durante Acqua.

Quando la soglia viene superata:
- il legame si indebolisce;
- aumenta la probabilità di rottura;
- la rottura rilascia un impulso;
- la perturbazione può propagarsi alla rete.

È un modello astratto, semplice da controllare e adatto alla narrazione.

### Soluzione 2 — Energia elastica dei legami

I legami accumulano energia quando vengono deformati rispetto alla loro lunghezza a riposo. Una soglia di rottura determina la separazione.

Il team deve verificare se la dinamica produce spontaneamente un accumulo sufficiente o se occorre un campo esterno che solleciti periodicamente la rete.

### Raccomandazione iniziale

Prototipare entrambe le soluzioni. Non chiamare “energia potenziale” una variabile arbitraria: se si utilizza una variabile astratta, denominarla `internalEnergy`, `bondStress` o `activation`.

---

# 8. Transizioni temporali

Le quattro fasi devono essere controllate da un `Phase Controller`.

Non usare cambi istantanei di parametri. Ogni parametro deve poter essere interpolato nel tempo, ad esempio con:
- linear interpolation;
- smoothstep;
- easing curve;
- curve personalizzate.

Il controller deve poter gestire:
- durata di ogni fase;
- durata della transizione;
- intensità minima e massima;
- eventuali sovrapposizioni tra fasi;
- soglie di attivazione;
- trigger automatici basati sullo stato del sistema.

Prevedere due modalità:

### Modalità A — Timeline

Le fasi seguono una timeline deterministica. È la modalità principale per costruire il video.

### Modalità B — Emergent / Adaptive

Le transizioni avvengono quando determinati indicatori del sistema raggiungono soglie definite, per esempio:
- energia cinetica media;
- densità;
- numero di legami;
- connettività della rete;
- stress medio;
- percentuale di legami rotti.

La modalità adattiva serve a esplorare il comportamento e non deve necessariamente essere quella usata nel montaggio finale.

---

# 9. Indicatori quantitativi e diagnostica

La simulazione deve esporre in tempo reale almeno:

- energia cinetica media;
- velocità media;
- densità media;
- distanza media tra particelle vicine;
- numero totale di legami;
- numero di legami formati e rotti nell'ultimo intervallo;
- grado medio della rete (numero medio di legami per particella);
- numero di cluster connessi;
- stress medio dei legami;
- energia interna media, se implementata;
- percentuale di particelle ferme o quasi ferme;
- frame rate.

Questi indicatori devono essere rappresentati in un pannello diagnostico, con grafici temporali.

Servono al validatore per capire se una fase è realmente diversa dalle altre, non soltanto per osservare l'estetica.

---

# 10. Interfaccia del laboratorio

L'applicazione deve essere un laboratorio di esplorazione, non una semplice demo.

## 10.1 Area principale

- canvas a tutto schermo;
- sfondo scuro;
- particelle luminose;
- legami visibili;
- possibilità di zoom e pan;
- visualizzazione fluida;
- possibilità di nascondere l'interfaccia.

## 10.2 Controlli di simulazione

- Play / Pause;
- Restart;
- Reset;
- Step frame;
- velocità simulazione;
- seed casuale;
- numero di particelle;
- dimensione del campo;
- modalità Timeline / Adaptive.

## 10.3 Controlli delle fasi

Per ogni fase:
- durata;
- intensità delle forze;
- colore;
- livello di agitazione;
- intensità dei legami;
- transizione in entrata e uscita.

Possibilità di riprodurre una singola fase in loop per calibrazione.

## 10.4 Controlli delle forze

Slider per:
- repulsion strength;
- attraction strength;
- interaction radius;
- noise amplitude;
- damping;
- flow strength;
- bond stiffness;
- bond formation threshold;
- bond break threshold;
- bond lifetime/decay, se previsto;
- internal energy accumulation rate, se previsto.

I controlli devono aggiornare la simulazione in tempo reale.

## 10.5 Modalità di visualizzazione

Prevedere almeno:
1. **Particles:** solo particelle.
2. **Bonds:** particelle e legami.
3. **Forces:** vettori delle forze applicate a particelle selezionate.
4. **Velocity:** vettori di velocità.
5. **Clusters:** cluster colorati per componente connessa.
6. **Energy / Stress:** colore o overlay in base alle variabili interne.
7. **Diagnostics:** grafici e numeri.

## 10.6 Preset e configurazioni

- preset per ciascuna fase;
- preset del ciclo completo;
- salvataggio configurazione JSON;
- caricamento configurazione JSON;
- ripristino valori iniziali;
- confronto A/B tra due configurazioni.

Ogni preset deve essere modificabile. Il preset non deve essere un video precalcolato.

---

# 11. Direzione artistica

## 11.1 Linguaggio visivo

Le particelle devono sembrare elementi di un sistema vivo, non semplici pallini.

Esplorare:
- dimensioni e luminosità variabili;
- alone e glow;
- scie proporzionali alla velocità;
- legami con intensità variabile;
- impulsi luminosi quando un legame nasce o si rompe;
- onde di perturbazione;
- aggregati con profondità apparente;
- movimento su più scale.

## 11.2 Identità cromatica preliminare

I colori sono proposte da sottoporre a valutazione:

- Fuoco: arancio, rosso, ambra, bianco caldo.
- Terra: ocra, oro, rame, marrone caldo.
- Aria: azzurro, ciano, bianco, blu elettrico.
- Acqua: blu profondo, turchese, indaco, argento.

Non limitarsi a cambiare colore a tutte le particelle quando cambia fase. Il colore deve accompagnare la dinamica, non sostituirla.

## 11.3 Regole di qualità visiva

- Nessun flicker casuale fastidioso.
- Nessun cambio improvviso di scala o luminosità.
- Legami leggibili anche in presenza di molte particelle.
- Movimento continuo e organico.
- Transizioni senza tagli.
- Buon equilibrio tra dettaglio e leggibilità.
- La composizione deve funzionare anche senza pannelli di controllo.

---

# 12. Tecnologia e architettura software

## 12.1 Tecnologie candidate

Valutare:

### Opzione 1 — HTML + JavaScript + Canvas 2D

Vantaggi:
- semplice da avviare;
- ottimo per un prototipo;
- portabile;
- facile da controllare e registrare.

Limiti:
- il rendering può diventare oneroso con molte particelle e glow;
- alcune operazioni grafiche avanzate sono costose.

### Opzione 2 — HTML + JavaScript + WebGL / Three.js

Vantaggi:
- accelerazione GPU;
- possibilità di particelle numerose;
- effetti e shader;
- maggiore profondità visiva.

Limiti:
- maggiore complessità;
- attenzione alla separazione tra simulazione e rendering.

### Opzione 3 — p5.js

Vantaggi:
- rapido per esplorazione creativa;
- API accessibili;
- adatto a prototipi interattivi e visualizzazioni generative.

Limiti:
- valutare attentamente prestazioni e architettura se il sistema cresce.

### Opzione 4 — Processing

Valutare Processing come alternativa, soprattutto per la rapidità di prototipazione e l'esplorazione artistica.

## 12.2 Raccomandazione tecnica

Per questo progetto preferirei una web application HTML + JavaScript, con:

- Canvas 2D o WebGL per il rendering;
- simulazione indipendente dal renderer;
- eventuale p5.js per prototipi rapidi;
- Web Worker per la simulazione, se necessario;
- configurazioni JSON;
- seed deterministico;
- possibilità di esportare frame o registrare video.

Non adottare Three.js o WebGL per principio: effettuare un benchmark con un numero realistico di particelle e scegliere la soluzione più semplice che garantisce qualità e prestazioni.

## 12.3 Separazione dei moduli

Proporre una struttura equivalente a:

```text
src/
  simulation/
    Particle.js
    ParticleSystem.js
    ForceField.js
    Bond.js
    BondSystem.js
    PhaseController.js
    EnergyModel.js
    SpatialIndex.js
    SimulationMetrics.js

  rendering/
    CanvasRenderer.js
    WebGLRenderer.js
    ParticleStyle.js
    BondRenderer.js
    Effects.js

  controls/
    SimulationPanel.js
    PhasePanel.js
    ForcePanel.js
    DiagnosticsPanel.js
    PresetManager.js

  presets/
    fire.json
    earth.json
    air.json
    water.json
    full-cycle.json

  app/
    main.js
```

La struttura è indicativa e può essere modificata motivatamente.

---

# 13. Requisiti di prestazione e robustezza

Obiettivo iniziale:
- 500–1.000 particelle;
- 60 FPS su un PC desktop moderno, come target da verificare;
- possibilità di scalare il numero di particelle;
- simulazione stabile anche con valori estremi dei parametri;
- nessuna crescita incontrollata dei legami;
- nessun collasso numerico;
- nessuna particella persa fuori dal dominio senza una regola esplicita.

Usare un time step stabile, preferibilmente fixed timestep con accumulator e rendering indipendente dal passo fisico.

Valutare:
- spatial hashing o grid per ricerca dei vicini;
- limiti alle interazioni;
- sub-stepping in presenza di forze elevate;
- seed deterministico;
- gestione dei bordi del dominio;
- eventuali condizioni periodiche o confinamento morbido.

Il sistema deve consentire di riavviare la stessa simulazione con lo stesso seed e ottenere un risultato riproducibile, salvo differenze documentate dovute alla piattaforma.

---

# 14. Esportazione e produzione video

Il laboratorio deve essere predisposto per diventare uno strumento di produzione.

Prevedere:
- risoluzione configurabile;
- aspect ratio 16:9;
- frame rate configurabile (30/60 FPS);
- rendering senza pannelli UI;
- possibilità di esportare frame PNG;
- possibilità di registrare video WebM, se supportato;
- seed e preset salvati insieme alla registrazione;
- possibilità di riprodurre una timeline in modo deterministico.

La registrazione non deve dipendere dal frame rate effettivo del browser. Per esportazioni affidabili, valutare un renderer offline o una modalità frame-by-frame basata su tempo simulato.

La simulazione deve poter essere eseguita senza interazione manuale, una volta definita una configurazione.

---

# 15. Piano di lavoro e deliverable

## Fase 1 — Ricerca e concept

Deliverable:
- almeno tre modelli dinamici descritti;
- diagramma delle forze;
- descrizione delle variabili per particella;
- proposta per formazione e rottura dei legami;
- proposta per accumulo e rilascio dell'energia;
- matrice comparativa;
- raccomandazione del Creative Director;
- validazione critica.

Non passare alla definizione definitiva prima di aver documentato le alternative.

## Fase 2 — Prototipi esplorativi

Realizzare prototipi minimi delle alternative selezionate.

Ogni prototipo deve consentire di osservare:
- Fuoco;
- Terra;
- Aria;
- Acqua;
- ciclo completo.

Registrare clip brevi con gli stessi parametri iniziali e seed, dove possibile.

Deliverable:
- prototipi eseguibili;
- clip comparative;
- parametri usati;
- osservazioni e problemi rilevati.

## Fase 3 — Laboratorio interattivo

Implementare:
- motore selezionato;
- pannello dei controlli;
- preset;
- diagnostica;
- salvataggio/caricamento configurazioni;
- ciclo completo.

Deliverable:
- applicazione eseguibile localmente nel browser;
- codice sorgente;
- README con istruzioni;
- configurazioni di esempio.

## Fase 4 — Calibrazione creativa e validazione

Il Creative Director seleziona le configurazioni più interessanti.

Il Validatore controlla:
- stabilità;
- comportamento riproducibile;
- differenziazione delle quattro fasi;
- assenza di artefatti;
- prestazioni;
- coerenza tra regole dichiarate e risultato osservato.

Il committente deve poter provare il laboratorio e fornire feedback prima della chiusura.

## Fase 5 — Preparazione alla produzione

Implementare o documentare:
- timeline finale;
- preset approvato;
- seed;
- impostazioni di esportazione;
- procedura di rendering;
- eventuali limiti noti.

---

# 16. Criteri di accettazione

La simulazione sarà considerata accettabile quando:

1. Le quattro fasi sono distinguibili anche senza leggere il nome della fase.
2. Le transizioni sono continue e non consistono in sostituzioni di scena.
3. La fase Fuoco comunica espansione e agitazione.
4. La fase Terra comunica condensazione e formazione di legami.
5. La fase Aria comunica flusso e movimento correlato, non soltanto velocità casuale.
6. La fase Acqua comunica una rete stabile, ordinata e ancora viva.
7. La transizione Acqua → Fuoco è motivata da stress/energia e rotture osservabili.
8. Le forze e i parametri sono modificabili.
9. Il sistema è riproducibile con seed.
10. È possibile osservare legami, velocità, forze e indicatori.
11. È possibile salvare e ricaricare un preset.
12. È possibile esportare una sequenza visuale pulita.
13. La simulazione non collassa o diverge nei preset approvati.
14. È disponibile una spiegazione del modello implementato, non solo una descrizione del codice.

## 16.1 Test visivi specifici

Il validatore deve produrre una tabella con valutazione da 1 a 5 per ciascuna fase:

| Criterio | Fuoco | Terra | Aria | Acqua |
|---|---:|---:|---:|---:|
| Riconoscibilità | | | | |
| Coerenza dinamica | | | | |
| Qualità estetica | | | | |
| Continuità temporale | | | | |
| Leggibilità dei legami | | | | |
| Differenziazione dalle altre fasi | | | | |

Inoltre deve valutare separatamente la qualità della transizione tra ogni coppia di fasi.

---

# 17. Documentazione esplicativa obbligatoria

La Software House AI deve consegnare un documento che spieghi il sistema scelto in linguaggio comprensibile anche a un committente non specialista.

La spiegazione deve rispondere a queste domande:

1. Quali sono le forze che agiscono su una particella?
2. Quali forze sono locali e quali globali?
3. Come nasce un legame?
4. Come viene calcolata la forza esercitata da un legame?
5. Quando e perché un legame si rompe?
6. Come si evita il collasso delle particelle in un unico punto?
7. Come si genera il movimento fluido della fase Aria?
8. Come si ottiene la stabilità della fase Acqua?
9. Che cosa rappresenta esattamente l'energia accumulata?
10. Come avviene il passaggio da Acqua a Fuoco?
11. Quali parametri controllano maggiormente il risultato?
12. Quali sono i limiti e le approssimazioni del modello?

Includere:
- diagramma dell'architettura;
- diagramma delle forze;
- diagramma delle transizioni;
- formule principali;
- tabella dei parametri;
- esempi di configurazione;
- spiegazione delle scelte scartate.

---

# 18. Indicazioni per gli agenti AI

## CREATIVE DIRECTOR

Non limitarsi a implementare la prima idea. Cercare comportamenti sorprendenti ma leggibili. Proporre alternative, confrontare estetiche, individuare fenomeni emergenti e suggerire come rendere ogni fase immediatamente riconoscibile.

## DYNAMICS / PHYSICS DESIGNER

Definire le equazioni, le forze, le variabili e i criteri di stabilità. Distinguere metafore artistiche da proprietà fisiche. Evitare termini scientifici usati in modo improprio.

## IMPLEMENTER

Implementare moduli piccoli, separati e testabili. Esporre i parametri nell'interfaccia. Non codificare le fasi come animazioni precalcolate.

## VALIDATOR / CRITIC

Cercare attivamente:
- collassi;
- esplosioni numeriche;
- oscillazioni incontrollate;
- legami che si formano o rompono senza ragione;
- differenze troppo deboli tra le fasi;
- transizioni artificiali;
- parametri che non producono l'effetto dichiarato;
- problemi di performance.

Il Validatore deve poter rifiutare una soluzione e chiedere un nuovo esperimento.

## HUMAN APPROVAL

Non considerare il lavoro concluso sulla base di test automatici. La scelta finale della resa estetica e narrativa appartiene al committente.

Non passare dalla fase di ricerca alla produzione definitiva senza presentare:
- confronto delle alternative;
- prototipo funzionante;
- spiegazione del modello;
- clip delle quattro fasi;
- proposta motivata.

---

# 19. Prima milestone: cosa voglio vedere

La prima consegna non deve essere un prodotto finito.

Voglio un piccolo laboratorio funzionante con:

- un campo di circa 500 particelle;
- un sistema di repulsione e attrazione;
- un sistema di formazione e rottura dei legami;
- un controller delle quattro fasi;
- almeno un modello globale e un modello ibrido;
- slider per modificare le forze;
- visualizzazione dei legami;
- indicatori di energia, velocità e connettività;
- pulsante per eseguire il ciclo completo.

La milestone deve permettermi di sperimentare direttamente e rispondere a domande come:

- Il Fuoco sembra davvero esplosivo?
- La Terra sembra condensarsi?
- L'Aria sembra un sistema interconnesso in movimento?
- L'Acqua sembra una struttura stabile?
- La rottura finale è spettacolare e comprensibile?
- Il ciclo è interessante da guardare anche dopo diversi minuti?

**Non ottimizzare prematuramente. Prima trovare la dinamica giusta, poi perfezionare rendering, prestazioni e qualità cinematografica.**

---

# 20. Sintesi della richiesta

Realizzare un sistema generativo di particelle, non quattro animazioni separate.

Il cuore del progetto è un ciclo dinamico:

**ESPANSIONE → CONDENSAZIONE → CONNESSIONE → STABILIZZAZIONE → ROTTURA → ESPANSIONE**

Le particelle devono interagire attraverso forze, legami e variabili interne. Le fasi devono emergere dalla modifica progressiva di tali dinamiche.

La Software House AI deve agire come un piccolo studio di ricerca e produzione: esplorare, formulare ipotesi, sperimentare, validare, implementare e spiegare.

Il risultato non deve essere soltanto bello da vedere. Deve essere un sistema comprensibile, manipolabile, riproducibile e utilizzabile come base per la produzione del primo video della serie.
