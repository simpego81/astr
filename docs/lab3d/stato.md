# Lab3D - dove siamo (4 dicembre 2026, ciclo 023)

## In una frase

**Il ciclo Fuoco → Terra → Aria → Acqua → Fuoco emerge da solo** (9 prove su 9, 3–4 giri al minuto) **e
l'algoritmo genetico trova un individuo migliore del mio** (confermato su 10 semi mai visti). **Apri la
pagina e la ricerca parte da sola**: la scena mostra, una alla volta, **ogni simulazione che il GA sta
valutando**, a velocità 8×, con un'etichetta che dice quale individuo è, di che generazione, e il punteggio
quando finisce.

## Cosa è cambiato (ciclo 021, dopo il tuo "non si capisce bene")

1. **Parte da sola** all'apertura (Pop 16, N 120, t 20 s, seed 7), senza clic. `lab3d.html#manuale` la disattiva.
2. **Ogni simulazione, una alla volta**: non più "il migliore di ogni generazione" ma proprio gli individui che
   il GA prova, con gli stessi geni, seed, N e durata del punteggio. È **la stessa traiettoria fisica**
   (verificata: lo stato finale coincide bit a bit con una simulazione indipendente).
3. **Il GA segue la vista**: calcola avanti di una generazione al massimo e poi aspetta che la vista lo
   raggiunga, quindi una generazione dura circa **un minuto a schermo**. È la tua scelta "in coda"; se è
   troppo lento lo cambiamo.
4. **Interrompi agisce subito** anche se il GA sta calcolando; il Pausa congela la sequenza.

**Verifica umana (4 dicembre 2026):** hai aperto la pagina nel browser vero e hai confermato che è tutto a posto,
Worker in tempo reale compreso (NRC-H-012 verificata). Era l'unico pezzo che le prove automatiche non potevano vedere.

## Cosa è stato aggiunto (cicli 019–020: la vista "Diretta" per generazione, ora superata dal flusso)

Nel pannello "Algoritmo genetico" c'è la casella **"Diretta"**. Con il flusso per simulazione del ciclo 021 si
arma da sola all'apertura. Il comportamento del ciclo 020 (migliore per generazione) resta solo come ripiego
senza Worker. Descrizione di allora, se la spunti prima (o durante) una ricerca:

1. **Alla fine di ogni generazione la scena si aggiorna da sola** con il migliore di quella generazione:
   zero clic, vedi il ciclo emergente cambiare man mano che la ricerca procede.
2. **L'etichetta sotto lo stato** dice sempre: che generazione stai guardando, il suo punteggio, il livello
   (L1/L2), e **che la scena è una riproduzione indicativa con i suoi N/seed** — non la simulazione che ha
   prodotto il punteggio (che usa altri parametri, dichiarati anche loro).
3. **Non ti combatte**: se ruoti la camera o fai zoom, la vista non te li resetta; se metti in pausa, il
   cambio aspetta che riprendi; se applichi un individuo a mano ("Mostra", preset, importazione), la diretta
   si sospende e te lo dice — la riarmi con la casella quando vuoi.
4. **Onestà sulle regressioni**: se una generazione va sotto il record storico (succede, per esempio, quando
   la ricerca passa al livello 2), l'etichetta lo dice invece di nasconderlo.

Come sempre, tutto verificato in automatico: 19 test della "politica" della vista, 8 controlli in browser
reale (geni applicati = migliore di generazione, camera preservata, etichetta onesta, terminale), e tutte le
suite precedenti **identiche** (66/0, 9/0, 7/7, 6/6): non è stato toccato nulla del motore, della fitness o
dell'algoritmo genetico.

## Cosa è stato aggiunto nel ciclo 017–018 (P3, per memoria)

1. **Una misura del ciclo** (la "fitness"): il punteggio viene **solo** dal riconoscitore di fasi congelato
   (quello che hai approvato nel ciclo 015), mai dai geni. Premia avere tutte e quattro le fasi, chiudere giri
   completi **nell'ordine giusto**, con regolarità, e con gli scoppi a catena; **penalizza** i sistemi congelati,
   quelli rigidi (legami che non si rompono mai) e quelli che restano in una sola fase.
2. **La ricerca**: popolazione, torneo, elitismo, incrocio, mutazione anche **strutturale** (il genoma cresce da
   13 a 18 geni), controllo della diversità, archivio delle soluzioni migliori, ripresa dopo interruzione.
3. **Il GA gira nella pagina, in background** (in un "operatore" separato): la scena continua a girare mentre
   cerca. Nel pannello nuovo trovi: Avvia / Passi / Interrompi, il grafico del migliore e della media, l'archivio
   con "Mostra" (applica quell'individuo alla vista), "Confronta con C15B" e "Vedi il migliore".

## Il risultato, senza abbellimenti

Ho fatto due ricerche identiche tranne una cosa: **quanti semi** ("seed") usa per stimare la bontà.

| Ricerca | Migliore sui semi usati per cercare | Su **semi mai visti** (909, 1111, 1313) | Giri al minuto |
|---|---|---|---|
| con **1** seme | 0,842 → 0,995 | **0,471 contro 0,968** di C15B → **peggiora** | 1,3 contro 3,0 |
| con **2** semi | 0,842 → 0,992 | **0,979 contro 0,968** → **migliora** | **4,33** contro **3,00** |

- La prima ricerca è l'errore classico (lo stesso del ciclo 010): **impara quel singolo seme**, non il ciclo.
- La seconda è il risultato: il GA trova un individuo che, **sugli stessi semi e con la stessa configurazione**,
  fa **più giri al minuto** del mio (4,3 contro 3,0). Cosa ha cambiato: **legami più morbidi** (`kBond` da 30 a 12)
  e **più attrito** (`gamma` da 0,5 a 1,69) → il ciclo si chiude prima.

### Conferma su 10 semi nuovi (ciclo 018)

Tre osservazioni non bastavano, e quei tre semi erano ormai "visti". Ho quindi rimisurato **quell'individuo**
(mai più toccato) su **dieci semi mai usati prima**, con il criterio di conferma **scritto prima** di misurare:

| Misura | Individuo del GA | C15B (fatto a mano) |
|---|---|---|
| Punteggio medio | **0,9810** | 0,9703 |
| Giri completi al minuto | **3,90** | 3,10 |
| Confronto appaiato | **8 vittorie, 0 pareggi, 2 sconfitte** | — |
| Tutte le fasi in tutti i semi | sì (10 su 10) | sì |

**Verdetto: confermato.** Due cose da sapere:
- Il guadagno **c'è** ma è **piccolo** (+0,011 di punteggio) e **non** è "sempre meglio": su un seme su dieci
  l'individuo del GA è **più lento** del mio (2 giri contro 4). È **più rapido in media**, non sempre.
- Sui 3 semi del ciclo 017 i giri guadagnati sembravano +1,33; su 10 semi sono **+0,80**. I tre semi
  **esageravano** il vantaggio: è esattamente il motivo per cui la conferma serviva.

## Cosa guardare (2 minuti)

1. Apri **`lab3d/lab3d.html`** (doppio clic), spunta **"Diretta"** nel pannello "Algoritmo genetico", premi
   **Avvia**: la scena mostra da sola il migliore di ogni generazione (~40–75 s l'una), con l'etichetta che
   dice sempre cosa stai guardando. Prova a ruotare la camera mentre aspetti: al cambio generazione **non
   si resetta**.
2. In alternativa, per l'individuo già trovato: **`lab3d/lab3d.html#gaworker`** (prova del worker) oppure i
   fotogrammi in **`.swhouse/cycles/evidence-017/frames/`** — `ga-t10.png` è il Fuoco, `ga-t18.png` l'Acqua
   dello stesso individuo. Il ciclo del GA è **più veloce** del mio: un giro ogni ~11 s invece di ~15–18 s.

## Cosa serve da te adesso

1. **Il giudizio che manca** (C-1701/C-1704, ora con la diretta tra le mani — procedura NRC-H-012):
   - **Aria:** gruppi che viaggiano insieme, o solo particelle veloci dentro i gruppi che si formano?
   - **Acqua:** dura abbastanza per essere vista? (nel GA è più breve: ~2 s)
   - **Fuoco:** lo scoppio è troppo violento?
   - **Diretta:** il cambio automatico tra generazioni ti sembra leggibile? Il fatto che la camera non si
     resetta ti torna comodo o fastidioso?
2. **Il pulsante "Scarica JSON"** funziona con un clic vero?
3. **Il GA in background**: apri `lab3d.html#gaworker` — se compare `WORKER [...]` con dei messaggi, l'operatore
   separato funziona nel tuo browser (nella verifica automatica si vede partire, non finire).

## Prossimi passi

| Passo | Cosa | Serve da te |
|---|---|---|
| **giudizio** | Guarda i fotogrammi del GA e rispondi ai 3 punti | Le tue risposte |
| **robustezza** | 500–1000 particelle, densità diverse (C-1605) | — |
| **livello 2** | Corsa che esplora davvero i 5 geni strutturali (C-1703) | — |
| **ricerca più lunga** | Più generazioni e più semi: dire se la **ricerca** è affidabile, non solo un individuo | Tempo di calcolo (ore) |

## Ciclo 023 (4 dicembre 2026): il motore è circa il doppio più veloce, identico bit a bit

Primo passo del piano per superare i mille oggetti. Ho riscritto il cuore del calcolo delle coppie senza cambiare la fisica: **lo stato dopo ogni passo è identico bit a bit** al motore del ciclo 022 (provato con un motore di riferimento congelato, anche a 5000 oggetti, con 35 verifiche). Risultato misurato: **circa 2x più veloce a ogni dimensione** (200: 1,9x; 1000: 2,1x; 5000: 2,0x, a regime).
- A 1000 oggetti ora costa 2,1 ms per passo: il tempo reale (1x) ci sta.
- A 5000 oggetti costa 12,6 ms per passo: **servono ancora ~3x in più per il tempo reale** su un solo thread. Il disegno 3D costa poco (0,9 ms per frame a 5000), non è lui il collo.
- Non cambia il comportamento: stessi cicli, stesso punteggio (seme 11: 0,982, 4 cicli).
- Prossimo: GA parallelo → fatto al ciclo 024 (sotto); poi vista non bloccante, poi Verlet/Wasm solo se servono.

## Ciclo 024 (5 dicembre 2026): il GA calcola in parallelo, risultato identico bit a bit

Le simulazioni del GA ora girano su più core contemporaneamente (pool di worker), in Node e nella pagina.
- **Il risultato non cambia**: la corsa esportata è **identica byte per byte** alla seriale, qualunque sia
  il numero di worker e l'ordine in cui finiscono (40 verifiche automatiche, inclusi mutanti sabotati).
- **Misurato** (pop 16, screening + validazione, 4 generazioni): **42 s → 16 s (2,6x)** con 8 worker;
  il confronto sui semi tenuti da parte resta identico. In `--confirm` le due conferme partono insieme.
- **Nella pagina**: la nota del pannello GA dice la verità sul parallelo ("K worker", oppure "caduto,
  procedo seriale" se qualcosa muore). Numero di worker: da solo = core−2 (max 8); `lab3d.html#workers=N`
  per forzarlo, `#workers=0` per il seriale.
- **Offline**: `node lab3d/tools/run-ga.mjs --gens … --workers 8` (stesso identico JSON, meno tempo);
  senza `--workers` tutto resta come prima.
- Da te (2 minuti): apri `lab3d/lab3d.html` — la nota deve dire "Calcolo parallelo: K worker" e la
  ricerca procedere; con `#workers=0` la nota sparisce e va comunque avanti.

## Ciclo 025 (7 dicembre 2026): il piano della ricerca distribuita (nessun codice)

Ho studiato i tuoi requisiti (`req_integrazione_sito.md`) e scritto il piano, non il codice. Il documento per
chi vuole capire ed estendere la ricerca e' **`docs/lab3d/architettura-server.md`** (proposta, in italiano tecnico).

Cosa ho trovato **misurando**, non leggendo:
- **Un risultato del motore non e' identico fra browser diversi.** Il motore usa due funzioni che il linguaggio
  lascia libere (`Math.exp` e `Math.cbrt`): Node ed Edge differiscono in **347 casi su 20.000** e **497 su 6.000**.
  Su 4 job di prova con i geni C15B il risultato e' identico; con certi geni no (le velocita' medie divergono di
  un miliardesimo di miliardesimo, ma i punteggi restano gli stessi). **Conseguenza onesta:** "identico byte per
  byte" vale per lo stesso browser, non fra browser diversi.
- **C'e' una soluzione:** sostituendo quelle due funzioni con versioni fatte solo di somme, prodotti e radici
  (che il linguaggio fissa), i conti tornano **identici su ogni browser provato**: 0 differenze su 26.000 casi,
  **6 job su 6 byte-identici**, al costo di **+0,04%** di tempo. Va provata anche su Firefox e Safari, e servira'
  il tuo via libera (cambia l'ultimo bit rispetto ad oggi).
- **PHP ha due trappole** verificate: l'arrotondamento di `round()` non e' quello di JavaScript (sbaglierebbe un
  gene intero), e un numero "infinito" inviato da un client bloccherebbe l'esportazione. Sono nel piano.

Cosa ho deciso nel piano (e cosa serve da te):
1. **Il GA va sul server** (PHP + MySQL), come chiedi; il browser fa solo la fisica. Il server non puo' ricalcolare:
   quindi **l'arbitro dei risultati e' la CI di GitHub**, che ricalcola in Node. I client anonimi da soli non bastano.
2. **Il sito gratuito non e' affidabile** (blocca gli script, niente cron, puo' essere sospeso) e non e' raggiungibile
   da GitHub: percio' il sito **manda lui un evento a GitHub** dopo ogni generazione, e la **verita' vive in git**.
   Se il sito sparisce, la ricerca si ricostruisce dal repository.
3. **Un passo alla volta, e il primo passo e' una misura** (ciclo 026), non del codice: provare il fix matematico su
   Firefox/Safari e "interrogare" il sito vero da un browser.
4. Da te, **prima di creare il repository pubblico**: la password scritta in `req_integrazione_sito.md` va
   **cambiata** e messa nei segreti di GitHub (il file ora e' escluso da git). E il repository: **pubblico** (tua scelta).

I video (Fuoco→Terra→Aria→Acqua, poi lo Zodiaco) restano fuori, come hai chiesto: il piano conserva per ogni
risultato genoma, seme e impronta dei moduli, cosi' i video si potranno generare dopo.

## Ciclo 026 (7 dicembre 2026): correzione - GitHub solo per i deploy

Hai precisato una cosa importante e l'ho corretta: **GitHub serve solo a pubblicare l'applicazione** (a ogni push sul
ramo principale, e a ogni release), **non entra nel merito della ricerca**. Nel piano precedente l'avevo usato anche come
"giudice" dei risultati e come archivio: l'ho tolto tutto.

Cosa cambia, in parole semplici:
- **La ricerca vive solo nel server** (PHP + database) **e nei browser** che calcolano. Nient'altro entra nel GA.
- **Pubblicare l'app e' un push**: GitHub costruisce, controlla e copia i file sul sito da solo, e poi ricontrolla che
  siano arrivati giusti. **I dati della ricerca non vengono mai toccati dal deploy.**
- **Fiducia senza "giudice" esterno**: i contributori sono **su invito** (tu dai un codice), ogni risultato viene
  controllato dal server per coerenza, e il **campione finale lo riconfermi tu sulla tua macchina** (e' il controllo che
  gia' usi). Cosi' non serve che nessuno, fuori dal server, rifaccia i conti.
- **Backup**: la verita' e' il database; scarichi periodicamente un file di esportazione, che si puo' riaprire in locale
  con gli strumenti che hai gia' per rigiocare la ricerca.
- **Limite detto chiaramente**: questo modello funziona per un gruppo ristretto di persone fidate. **Non** funziona se un
  giorno si aprisse al pubblico: in quel caso servirebbe di nuovo un giudice indipendente. E' scritto nel documento, cosi'
  non ce lo dimentichiamo.

Il documento aggiornato e' sempre **`docs/lab3d/architettura-server.md`**. Prossimo passo (ciclo 027) resta la **Fase 0
di misure**, non ancora codice: provare il fix matematico su Firefox e Safari, e "interrogare" il sito vero da un browser.
Da te, prima di rendere pubblico il repository: **cambiare la password** scritta nei requisiti e metterla nei segreti del
deploy.

## Ciclo 027 (7 dicembre 2026): repository pubblico, deploy automatico, e una misura importante

Fatto:
- Il progetto e' ora in un **repository GitHub pubblico** (`simpego81/astr`), con tutta la storia dei cicli.
- **Deploy automatico**: al push sul ramo principale (o a una release) GitHub costruisce l'app, esegue i test, copia i file
  sul sito e **li rilegge per verificare** che siano arrivati giusti. I **dati della ricerca non vengono mai toccati**.
  Perche' funzioni servono 4 valori segreti (host, utente, password, cartella): li imposti tu nelle impostazioni del
  repository. **Nessun workflow tocca la ricerca**: GitHub costruisce e pubblica, non decide nulla.
- **Misura nuova e decisiva** (provata su tre motori: Node, Firefox, Safari/WebKit):
  - con la matematica **nativa del browser**, Safari/WebKit da' numeri **diversi** (fino a 1821 casi su 6000 nel cubo);
  - con il profilo **`exact-v1`** (solo somme, prodotti e radici) i tre motori danno numeri **identici** in tutti i casi provati.
  **Conseguenza:** per far collaborare browser diversi in modo affidabile conviene adottare `exact-v1`. Serve il tuo via
  libera (cambia l'ultimissimo bit rispetto a oggi) e va misurato quanto costa su una corsa intera.

Da te (quando vuoi):
1. I 4 segreti del deploy nelle impostazioni del repository (senza, il deploy non parte).
2. Il via libera a `exact-v1` (in alternativa si continua con la matematica nativa, accettando che browser diversi diano
   risultati leggermente diversi).

### Esito del ciclo 027 (7 dicembre 2026): deploy eseguito e sito online

- **Segreti impostati** e **deploy eseguito**: il workflow e' andato a buon fine in tutti i passi, compreso il controllo di
  rilettura (ogni file pubblicato corrisponde alla sua impronta di build).
- **Pagina online e verificata**: `https://astropeg.page.gd/` mostra la pagina di atterraggio. Verificata con un browser
  vero pilotato dall'automazione (Playwright + Firefox): titolo e intestazione "astr", risposta 200.
- **Correzione utile**: l'automazione **puo'** verificare il sito, se usa un motore browser (Playwright). Solo gli strumenti
  che non eseguono JavaScript (come `curl`) restano bloccati. Quindi la verifica del rilascio si puo' rendere automatica
  senza far entrare GitHub nella ricerca.
- Riga "da te" di questo ciclo: **chiusa** (i segreti sono stati forniti). Resta la tua decisione su **`exact-v1`**.

## Ciclo 028 (7 dicembre 2026): il "cervello" della ricerca passa sul server (in PHP), identico all'originale

Fatto:
- Ho portato **l'algoritmo genetico in PHP** (il linguaggio del server), dentro `lab3d/server/`. La **fisica resta nel
  browser**: il server non simula nulla, riceve i risultati delle simulazioni e prende le decisioni della ricerca
  (selezione, incrocio, mutazione, archivio, passaggio al livello 2).
- **Prova che si comporta esattamente come l'originale**: ho rigiocato partite registrate (compresa la corsa d'oro del
  ciclo 024 e una corsa di 700 generazioni) e i conti tornano **identici**. La prova e' severa: il server ricostruisce da
  solo la chiave di ogni risultato, quindi se una sola decisione fosse diversa la chiave non combacia e il test
  **fallisce subito**, dicendo quale individuo diverge.
- Numeri: 20.005 casi per il generatore casuale, 12.000 per il genoma, 1.500 per l'aggregazione, 8 rigiocate — **tutti
  PASS (12/0)**.
- Non ho toccato nulla della ricerca in JavaScript: i controlli di non-regressione restano verdi (motore "seam OK",
  core 66/0, esattezza 30/0).

Perche' conta:
- Ora il server puo' far evolvere la ricerca sui risultati che i browser gli mandano, **senza** che debba rifare la fisica.
- Attenzione: *conformita'* **non** e' *fiducia*. Il server decide come l'originale, ma classifica gli individui sul
  punteggio di "screening": un risultato falsificato puo' ancora spostare la selezione. La difesa (risultati di controllo,
  individui "sentinella", conferma locale del campione) e' il lavoro dei cicli 029+.

Da te (quando vuoi):
1. Il via libera a **`exact-v1`**: l'ho messo come **prossimo ciclo (029)** perche' cambia l'ultimissimo bit della fisica e
   va isolato. Resta approvato e in coda.
2. Nient'altro per questo ciclo (nessun segreto, nessun deploy da fare).

## Ciclo 029 (8 dicembre 2026): la fisica ora dà lo stesso identico risultato su ogni browser

Fatto:
- Ho adottato **`exact-v1`**: le due sole funzioni che i browser potevano calcolare in modo appena diverso
  (l'esponenziale per l'attrito e la radice cubica per la scatola) sono state riscritte usando **solo somme, prodotti e
  divisioni** - le operazioni che JavaScript garantisce identiche su ogni motore.
- **Risultato**: lo stesso esperimento (stessi geni, stesso seme, stesso numero di particelle) ora produce lo **stesso
  risultato bit per bit** su Firefox, WebKit (il motore di Safari/iPhone) e Node (V8). Prima no: per esempio WebKit
  differiva in 291 casi su 20.000 sull'esponenziale e 1.821 su 6.000 sulla radice cubica, e il caos ingigantiva quella
  differenza.
- La prova è severa e **poteva fallire**: ho fatto girare la **vecchia** matematica (nativa) nello stesso banco e su
  WebKit essa **diverge davvero**; con `exact-v1` no. Se anche la vecchia fosse risultata identica, avrei saputo che il
  banco di misura era rotto (è successo al primo tentativo e l'ho corretto: E-2901).
- Ogni risultato ora dichiara **da sé** con quale versione del motore e con quale profilo matematico è stato prodotto
  (`lab3d-engine/2`, `exact-v1`), così non si confondono risultati vecchi e nuovi.
- **Costo misurato** (non stimato): il calcolo esatto dell'esponenziale costa **+7,6 ns per passo**, una volta per passo;
  sull'intera corsa l'aggiunta è sotto il rumore della macchina (meno dell'1%). Sostanzialmente gratis.
- Non-regressione tutta verde: motore 66/0, esattezza 37/0 (42/0 estesa), pool 40/0, flusso 34/0, vista 19/0, pagina
  (immagini e vista GA) 6/0 + 8/0 + 7/0 + 8/0 + 10/0, e la **conformità del server PHP rieseguita: 12/0**.

Perché conta:
- È il passo che rende i risultati **confrontabili per impronta** tra browser diversi: il presupposto della ricerca
  distribuita (più contributori, macchine diverse) senza dover riconfermare a mano ogni risultato.
- Cambia l'ultimissimo bit della fisica: per questo era isolato in un ciclo a sé, con un nuovo numero di versione.

Da te (quando vuoi):
1. **Niente di obbligatorio** per questo ciclo: nessun segreto, nessun deploy.
2. Facoltativo: quando vorrai far vedere che il profilo regge anche su **Safari vero** (qui ho usato WebKit, il suo
   motore, ma non Safari) basta aprirlo su un dispositivo Apple - è il solo caso che l'automazione di questa macchina non
   copre.
3. Promemoria: i temi "fiducia nei risultati" (risultati sentinella, campione riconfermato) restano i prossimi cicli.

## Ciclo 030 (8 dicembre 2026): il sito adesso fa girare le simulazioni

Fatto:
- Prima **non era vero**: il sito pubblicava solo la pagina di presentazione (il "segnaposto"), e il client di
  simulazione non veniva mai caricato. L'ho verificato e corretto.
- Ora `https://astropeg.page.gd/lab3d.html` **apre il laboratorio**: nel tuo browser parte l'algoritmo genetico e vedi
  le simulazioni una alla volta, in diretta. Nessuna installazione, nessun dato inviato, nessuna richiesta di rete.
- La pagina iniziale (`https://astropeg.page.gd/`) ora ha un pulsante **"Apri il laboratorio"** ben visibile e dice le
  cose come stanno: le simulazioni girano **nel tuo browser**; la condivisione su un server e la dashboard **non sono
  ancora online** (arrivano dopo).
- Ho aggiunto un **controllo automatico nel rilascio**: se il deploy dimenticasse il client, o pubblicasse un client
  vecchio, o la pagina iniziale non lo collegasse, il rilascio **fallisce** invece di andare online in silenzio con
  qualcosa di sbagliato.

Perché conta:
- Tutto il lavoro dei cicli precedenti (il motore fisico esatto, l'algoritmo genetico che gira nel browser) **adesso si
  può usare davvero da un indirizzo web**, senza avere il progetto sul computer.

Da te (quando vuoi):
1. **Niente di obbligatorio**: il rilascio è automatico. Apri `https://astropeg.page.gd/lab3d.html` e dovresti vedere le
   simulazioni partire.
2. Facoltativo: un browser molto vecchio senza **WebGL2** non potrà mostrare la scena 3D (non c'è ancora un avviso
   dedicato: è un miglioramento rimandato).
3. Promemoria: la parte "server" (raccogliere i risultati di più persone, dashboard) **non è ancora costruita**: oggi si
   calcola ciascuno nel proprio browser.

## Ciclo 031 (8 dicembre 2026): il server condiviso esiste davvero, e la simulazione parte da 1000

Fatto:
- Prima "server condiviso" era un proposito: c'era solo il "cervello" dell'algoritmo in PHP, senza un indirizzo a
  cui i browser potessero parlare. **Ora c'è**: apri `https://astropeg.page.gd/lab3d.html#contribuisci`, premi
  **Avvia** e il tuo browser calcola le prove della **stessa** ricerca comune, consegnandole al server.
- Una nuova pagina, `https://astropeg.page.gd/corsa.html`, mostra **lo stato della corsa comune**: generazione,
  prove fatte sul budget, miglior punteggio, quante prove in attesa e quante persone stanno contribuendo.
- Il server **controlla** ogni risultato prima di accettarlo: rifiuta punteggi inventati o incoerenti. Non è ancora
  a prova di sabotatore determinato - chi partecipa è di fatto "di fiducia", e il campione finale viene comunque
  riconfermato su semi mai visti prima di essere dichiarato.
- La simulazione di default ora usa **1000 particelle** (prima 200), come richiesto: scena più ricca, un po' più
  pesante (circa 4-5 volte per secondo di simulazione), con l'emergenza del ciclo intatta.

Perché conta:
- La ricerca adesso è **cumulativa**: non è più il lavoro isolato di ciascuno nel proprio browser, ma un'unica
  corsa alimentata da tutti quelli che aprono il laboratorio. È il passo che rende il progetto una ricerca
  "condivisa".

Da te (quando vuoi):
1. Facoltativo: apri `https://astropeg.page.gd/lab3d.html#contribuisci` e premi **Avvia** nel riquadro
   "Contribuisci alla corsa condivisa". Lascia la scheda aperta qualche minuto: stai regalando un po' di calcolo
   alla ricerca. Poi guarda `https://astropeg.page.gd/corsa.html` per vedere i contatori salire.
2. **Prossimi cicli** (già previsti): una prova "sentinella" di risposta nota, per smascherare un browser
   difettoso; la partecipazione a invito; e la conferma finale del campione su semi nuovi.
3. Promemoria: tutto è ancora "di fiducia" tra pochi partecipanti noti. Aprire al pubblico richiederebbe un
   arbitro indipendente: resta scritto qui per non dimenticarlo.

## Ciclo 032 (8 dicembre 2026): la pagina iniziale e' la corsa, la popolazione si vede, e sta in tasca

Fatto (le cinque cose che avevi chiesto, in un solo ciclo):
1. **La pagina iniziale del sito e' la corsa condivisa**, e **parte da sola**: apri `https://astropeg.page.gd/` e
   il tuo browser chiede subito al server una prova da calcolare, senza hash e senza clic. Le due pagine sono la
   stessa cosa: `/` e `/lab3d.html` sono **lo stesso file**, pubblicato identico (il cancello di deploy lo
   verifica byte per byte). La vecchia pagina di presentazione non e' sparita: e' diventata
   `/come-funziona.html`. Chi **non** vuole contribuire apra `/lab3d.html#locale`: identico, ma lavora solo per
   lui (e con il doppio clic sul file, senza server, resta il laboratorio locale di sempre).
2. **La popolazione si vede**: nuova pagina `/popolazione.html` (alimentata da una nuova operazione del server,
   `op=population`) con, per ogni individuo, punteggio, componenti del vettore e geni; dice a che generazione
   siamo e **quando i dati sono cambiati** davvero. Se non c'e' ancora nulla di valutato **lo dice**, e se il
   server non risponde **svuota la tabella** invece di mostrare numeri vecchi come se fossero attuali.
3. **Sta in tasca**: a 360 px la scena e il pannello si impilano, non c'e' scorrimento orizzontale, i pulsanti
   sono grandi abbastanza per un dito e i campi non fanno zoomare iOS; la scena si ruota con **un dito** e si
   zooma **pizzicando**. Prima i gesti c'erano solo col mouse (e nella pagina contributore non c'erano affatto).
4. **Sulla rete passa solo il necessario**: le risposte del server portavano l'intera storia della corsa a ogni
   richiesta (**5.449 byte** a generazione 20, e cresceva); ora portano i **cinque** valori che la pagina usa
   (**1.126 byte**, e **non cresce piu'**: la piccola differenza fra una generazione e l'altra e' la lunghezza
   dei geni, non la storia), la consegna manda **solo i risultati per seme** (**119 byte** di risposta, non
   piu' **4.578**), e la storia completa si chiede solo quando serve davvero (dashboard `/corsa.html`).
5. **Prestazioni**: il server non rigioca piu' la corsa due volte per ogni consegna, non riscrive il file quando
   non cambia nulla (e quando scrive lo fa sostituendo il documento in modo atomico); misurato con una prova
   **A/B controllata** (stessa sonda, stessa macchina, cartella dati pulita): la consegna a generazione 20 e'
   scesa da **128,76 a 62,98 ms** (-51%) e la richiesta di lavoro da **68,78 a 62,63 ms**; sulla rete il
   rapporto fra generazione 20 e generazione 0 e' passato da **11,2x a 1,1x**. Il costo **cresce ancora** con le
   generazioni (**8,6x** contro l'obiettivo di 1,5x): la causa e' misurata e dichiarata qui sotto.
   Sul browser: dopo tre clic di stop/avvio non si accumulano piu' catene di lavoro (**0 lavori duplicati**,
   contro 42 su 58 prima), la lettura dei pixel e' passata da ogni 2 s a ogni 10 s e il pool di calcolo si
   costruisce una unita' alla volta (prima la prima richiesta partiva dopo quasi 8 secondi).

Trovato e corretto **durante** il ciclo (difetto reale, non teorico): il file di stato della corsa era
**scaricabile da chiunque** - misurato sul sito vero, `https://astropeg.page.gd/api/data/state.json` rispondeva
`200` con **525.817 byte** (genomi e punteggi di tutti). Ora quel percorso **non risponde piu'** (verificato di
nuovo sul sito vero l'8 dicembre, dopo la pubblicazione: errore di rete, mentre `op=state`, `op=population` e
le pagine rispondono normalmente). La cartella dei dati viene scelta **fuori dall'albero servito** quando
l'host lo permette, e come rete di sicurezza contiene una regola di diniego.

**Un dettaglio che vale la pena dire, perche' e' una deduzione e non una misura:** su questo host la protezione
che regge e' la **regola di diniego**, non lo spostamento. Il motivo: `deploy/publish.sh` **non cancella**
niente sul remoto, quindi il file da 525.817 byte e' ancora *dentro* `htdocs/`; se la cartella dati fosse stata
spostata, quel file sarebbe ancora scaricabile. Non lo e', dunque il negozio e' ricaduto su `api/data` (la
cartella sopra `htdocs` non e' scrivibile dal PHP su InfinityFree) e la regola di diniego e' cio' che protegge.
Inoltre su questo host **"negato" e "inesistente" sono indistinguibili dall'esterno** (entrambi danno un errore
di rete): la prova e' fatta per **equivalenza con un percorso mancante**, non con un codice 404.

**Verificato sul sito vero dopo la pubblicazione** (browser vero, 360x640, 8 dicembre): la pagina iniziale
chiede davvero una prova **da sola**, **1,2 secondi** dopo l'avvio (nessun clic; la sonda che misurava 7 s
includeva la sfida anti-bot del host), le consegne **si completano** e le valutazioni del server salgono (lette
dall'endpoint, non dalla pagina: 369 -> 383), `/` e `/lab3d.html` sono **identiche byte per byte** (229.428 B),
la pagina popolazione mostra i **punteggi veri** che arrivano dal server, la dashboard legge la storia, e la
corsa sul host e' **sempre la stessa** (gen 25, 383 valutazioni su 20.000; al primo rilevamento del ciclo
era gen 22, 337): **migrata, non azzerata**, come chiesto.

Cosa resta aperto, dichiarato:
- La scena a **N=1000 resta pesante** sul thread principale: **97% del tempo attribuito** (555 ms su 574 nella
  misura fatta dopo il ciclo). **Attenzione, dichiarato:** nella misura iniziale erano 963 ms su 1000, ma il
  costo *per singolo passo* e' cambiato fra le due misure (6,827 -> 2,395 ms) e il ciclo **non tocca la fisica**:
  il guadagno **non e' attribuito** al cambiamento e va rimisurato back-to-back. Resta il fatto che e' la vista
  (non il calcolo) a pesare, e che la pagina contributore non ne dipende. Ridurre la fedelta' **della vista**
  (non del calcolo) e' una decisione dell'Owner.
- Il **costo per richiesta del server cresce con le generazioni** (misurato ~2,9 ms per generazione): oggi
  l'obiettivo di 1,5x **non e' raggiunto** (8,6x). Il rimedio proposto e' un punto di ripresa derivato e
  usa-e-getta, con rigioco di controllo periodico: **non** e' stato implementato, e non si inventa una cache
  senza la prova di equivalenza.
- Sulla pagina popolazione e sulla dashboard il `fetch` ora ha un **limite di tempo** e non usa la cache del
  browser: prima, con il server irraggiungibile, la pagina poteva continuare a mostrare i **numeri precedenti
  come se fossero attuali** (difetto trovato dalla verifica dello Step 9 e corretto).
- Il contributo **parte da solo** (come richiesto): avviso e pulsante di arresto sono sempre visibili, e se il
  browser dichiara il risparmio dati la corsa **non** parte senza un clic.
- Restano fuori: partecipazione a invito, prova sentinella, verifica indipendente prima della selezione.

