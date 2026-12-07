# Sistema di particles
Dobbiamo ridefinire meglio il sistema particles.

## Obiettivo finale
Trovare (mediante algoritmo genetico) la combinazione ottimale di forze necessarie per simulare in 3D il ciclo Fuoco -> Terra -> Aria -> Acqua risultante dall'interazione di particelle.

## Definizioni
### Fuoco
Situazione in cui la maggior parte delle particelle si muove velocemente e caoticamente senza legami con altre particelle

### Terra
Situazione in cui la maggior parte delle particelle rallenta dalla fase Fuoco (che deve essere precedente) e mantiene l'assenza di legami con altre particelle

### Aria
Situazione in cui la maggior parte delle particelle crea legami (mediante forza di attrazione) con altre particelle vicine e, grazie alla creazione di questi nuovi legami, le particelle vengono trascinate velocemente in giro per soddisfare la forza di attrazione.

### Acqua
Situazione in cui la maggior parte delle particelle ha legami con altre particelle vicine e il movimento rallenta in quanto si raggiunge un equilibrio. Ogni perturbazione su una particella si ripercuote a cascata sui vicini.

### Particella
Piccola sfera in 3D che viene manipolata da forze dei pianeti che sono sempre attive.

#### Forze
Elenco non esaustivo di forze che agiscono tra particelle:
- forza di repulsione: evita il collassamento del sistema
- forza di attrazione: evita la dispersione del sistema
- forza potenziale (che si carica/scarica? da esplorare): crea il dinamismo che permette di rompere i legami di attrazione
- Attrito o dispersione: serve a smorzare il moto causato dalla precedente esplosione scatenata dalla forza potenziale

Probabilmente dovranno esserci anche delle soglie o degli equilibri tra forze, che ne permettano la dinamicità e la prevaricazione di una forza rispetto ad altre.

##### Requisito sulle forze
Esplorare quante e quali forze sono necessarie per la riuscita del sistema. Il suggerimento è di rifarsi ai pianeti astrologici.

## Strategia
### Rendering live
Creare una pagina HTML + JS che faccia da rendering live dell'algoritmo genetico: si vuole vedere in real time la simulazione di ciascun individuo.

#### Ottimizzazione
Pensare ad un approccio ottimizzato in termini di tempo e risorse: non servono effetti di shading o sfumature. Si vuole vedere il 3D e l'effetto dei legami di attrazione se presenti. Usiamo una palette che va dal blu (particella ferma) al arancio (particella in movimento). I legami, se appaiono, devono essere gialli per quelli deboli / dinamici, e devono essere verdi per quelli forti / statici.


### Algoritmo genetico
Implementare l'algoritmo genetico sulla pagina HTML.
La popolazione parte con parametri random.
Valutare se è il caso di mantenere un set minimo di forze e relativi parametri e, ad un certo punto, di incrementarlo per raffinare meglio l'ottimo della ricerca genetica.
Aggiungere la possibilità di esportare il genoma relativo.

#### Fitness function
La funzione di fitness deve ricavarsi come misura euristica del ciclo Fuoco -> Terra -> Aria -> Acqua -> Fuoco. Occorrerà basarsi sulla quantità di moto complessiva, un indice sui legami di attrazione, ecc... Le fasi e la ciclicità devono emergere dal sistema, e la funzione di fitness dovrà basarsi solo sull'evidenza di questa emergenza.
