---
cycle: 007
status: closed
opened: 2026-11-29
closed: 2026-11-29
decision: SUPERSEDED (interrotto dall'Owner dopo lo Step 6; Step 7–12 non eseguiti)
superseded_by: integrazione_requisiti_sistema_emergente.md → docs/particle-elements/convergenza-sistema-emergente.md
problem: >
  Feedback umano negativo sul laboratorio Particle Elements: Terra mostra già troppi legami,
  mentre Aria non appare sufficientemente dinamica e il suo moto è attribuibile soprattutto
  a un campo esterno anziché alla formazione di legami tra particelle vicine. Correggere la
  progressione Terra→Aria senza simulare il risultato nascondendo legami preesistenti e senza
  sostituire il sistema di particelle.
track: "F — Full"
---

# Ciclo 007 — Terra sobria, Aria dinamica per connessioni locali

## Step 1 — Coordinator

[COORDINATOR]: Sessione ripresa. Il ciclo 006 è archiviato (`DEFERRED`); nessun ciclo era aperto.
Registro il giudizio estetico negativo del committente come **P8 FAILED** per Terra→Aria, senza
convertire le verifiche ancora mancanti P5/P7 in esiti immaginati.

**Confidence:** High (framing del problema e causa osservabile nel codice; nessuna soluzione
architetturale ancora scelta).

**Track: F — Full.** Cambia la spiegazione causale del moto d'Aria e la tempistica di formazione
dei legami, non solo una tinta o uno slider. Occorrono alternative dinamiche, critica, verifica
avversaria, confronto quantitativo e visivo; eseguire tutti gli step in ordine. **Uno step in questa
sessione** secondo `AGENTS.md`; il prossimo è Step 2 — PRODUCT OWNER.

### Problem statement

Il laboratorio non comunica la trasformazione richiesta dall'utente: in **Terra** si vede già una
rete fitta, perciò i collegamenti non appaiono prevalentemente in **Aria**; in Aria il moto non
sembra nascere dall'acquisizione di nuovi legami con i vicini e non è abbastanza rapido o vivo.
Questa è una **bocciatura umana dell'estetica e della dinamica** del prototipo 006, anche se i suoi
test di correttezza non falliscono. Nel codice attuale `earth.bondForm=14` e `air.bondForm=5`; il
report su seed 1–5 mostra ~1.157 legami in Terra e ~1.309 in Aria. `air.flow=6` applica un campo
esplicito; la precedente ablazione `flow=0` abbassa l'allineamento d'Aria da ~0,46 a ~0,06.
Questi fatti spiegano perché i risultati numerici precedenti **non** hanno validato l'intento
percettivo del committente.

### Why now

Il committente ha appena eseguito il gate estetico della specifica (§18) con esito negativo.
Continuare a calibrare la rete d'Acqua o preparare l'export video prima di correggere Terra→Aria
significherebbe ottimizzare una progressione respinta.

### Scope

**In scope:** ripensare e verificare la sequenza di aggregazione in Terra, comparsa **prevalente**
dei legami in Aria e accelerazione/moto percepibile d'Aria **causato dalla formazione e dalle
interazioni dei legami con vicini**; mantenere continuità delle particelle e transizioni graduali;
valutare insieme fisica e resa, con confronto sugli stessi seed e ablation che distingua l'effetto
dei legami da quello del campo esterno; aggiornare i controlli, metriche, test, preset e HTML sotto
`lab/` nella successiva fase Builder. Verificare che Acqua e rottura non siano regredite.

**Out of scope:** nascondere graficamente legami esistenti per far apparire Terra meno connessa;
accendere velocità o cambiare scena per nome di fase senza meccanismo misurabile; modifiche a
`transiti.html`, `src/`, `site/`, `vendor/`, `tests/` o `tools/` del PoC/sito; export finale e
Firefox/GPU bench non disponibili in questa sessione. I limiti preesistenti R4 dell'Acqua e L2
del Fuoco sono tracciati nel ciclo 006, ma non giustificano il rinvio di questa correzione.

**Complexity estimate:** High. **Rationale:** i default sono incompatibili con il ritmo visuale
richiesto, mentre un semplice cambio di coefficienti non dimostra il nesso *legami → moto*;
occorrono una scelta di dinamica, prove causali e osservazione del browser.

### Context check

- **Memory consulted:** `memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md`
  (D-603, D-606–D-610), `memory/patterns/particle-force-model-and-regimes.md`,
  `memory/knowledge/particle-elements-forces.md` (allineamento d'Aria governato dal campo),
  `memory/errors/2026-11-29-cycle-006-missing-state-fields.md` (metriche con `NaN` silenziosi),
  `cycles/archive/cycle-006.md` e `particle_elements_simulation_spec.md` §§1, 2, 3.
- **Validation matrix:** esistono P1–P8 per `lab/`; **P8 ora FAILED** per Terra→Aria. P1/P2/P3/P4/P6
  sono vie di verifica automatizzata già censite, P5/P7 ancora `PENDING_HUMAN`. Il Product Owner
  deve definire criteri misurabili per la comparsa dei legami e il guadagno di velocità; prima del
  Builder va estesa la matrice se nuove verifiche non sono coperte da P3/P8.
- **NRC module trigger:** `lab/` è elencato nell'NRC; la modifica futura di
  `lab/src/sim/{params,engine}.js`, `lab/src/render/`, `lab/tests/`, `lab/tools/` e
  `lab/particle-elements.html` attiverà **A-016/A-017/A-018** e **H-009**. `git status --short`
  mostra altri file modificati/non tracciati dei cicli precedenti (`src/`, `transiti.html`, `site/`,
  `tests/`, `tools/`): **non sono lavoro di questo ciclo** e non vanno sovrascritti. In questo step
  cambiano solo record/validazione `.swhouse/`.
- **NRC age trigger:** **H-001…H-005** sono ancora PENDING dal ciclo 001: all'apertura del 007
  hanno superato la soglia di 5 cicli. H-006 (dal 002) raggiunge la soglia; H-007/H-008 (dal 004)
  non ancora. Il protocollo `nrc-h-validation.md` §Age limit richiede escalation per >5 e una
  sessione di validazione o conversione H→A; questo debito **non** può essere spacciato per risolto
  dal lavoro nel laboratorio. H-009 è inoltre attivato dal modulo ed è già parzialmente FAILED
  (P8); P5/P7 restano pendenti. Valutare l'automatizzabilità prima della prossima validazione.
- **Cognitive diversity:** al termine degli Step 3–6, se una prospettiva non aggiunge informazione
  rispetto alla precedente, ripeterla prima di Step 7 (Art. 3); qui il confronto deve includere
  meccanismi effettivamente differenti per la mobilità indotta dai legami.

**ESCALATION TO OWNER**
Reason: NRC-H-001…H-005 sono pendenti oltre 5 cicli (H-006 ha raggiunto la soglia); la sessione
di validazione prevista nel ciclo 006 non è stata eseguita. È debito di governance che blocca
un'eventuale ACCEPTED nel dominio del PoC, non la formulazione del problema `lab/`.
Question: programmare una sessione Sprint per gli H-item del PoC oppure autorizzare prima la
conversione H→A dove tecnicamente possibile?
Blocking: sì per dichiarare VERIFIED/ACCEPTED quei target; non per lo Step 2 di questo ciclo.

**Next step:** Step 2 — PRODUCT OWNER. Separare criteri del contenuto dinamico dai criteri
grafici (Terra con pochi legami *reali*, Aria rapida per nuove connessioni, Acqua/rottura
preservate); non decidere la nuova legge fisica senza il confronto degli Step 3–6.

## Step 2 — Product Owner

[PRODUCT OWNER]: Il ciclo deve correggere **il fenomeno**, non soltanto il fotogramma. Il
committente ha bocciato il ritmo Terra→Aria: la rete nasce troppo presto e il movimento d'Aria
non viene dalla possibilità di stringere nuovi legami. Nessun risultato è approvato esteticamente
finché non sarà nuovamente mostrato al committente (P8).

**Confidence:** Medium (le soglie quantitative sotto sono obiettivi pre-registrati per rendere il
feedback falsificabile, **non** risultati già raggiunti).
**Assumptions:** N=500 e calendario iniziale 8/12/12/14 s; seed 1–5 per taratura, 101–110
riservati a validazione. «Maggior parte dei legami in Aria» significa legami **fisicamente
formati**, non soltanto mostrati. «Grazie alla capacità di creare legami» significa che togliere
quella capacità riduce misurabilmente il moto; non basta un effetto grafico.

### Value statement

**Who:** il committente che seleziona il linguaggio visivo del primo video.
**Problem:** Terra presenta già una rete paragonabile ad Aria; l'Aria è poco energica e dipende
dal campo esterno. Le fasi non raccontano «condensazione → connessione dinamica».
**Impact of solving it:** aggregati poco legati in Terra; rete che **nasce mentre si muove
rapidamente** in Aria, con prove causali; un clip giudicabile dall'utente, non solo numeri.
**Impact of NOT solving it:** continuare a sviluppare un filmato respinto dal committente e a
chiamare «verde» una suite che non misura la qualità rifiutata.

### UX Coherence Check

**Applies:** Yes — l'interfaccia/preset potrà ricevere parametri per la dinamica dei legami.
**Trigger:** Q1, Q2, Q3 e Q5; Q4 = No.
**Findings:** Q1/P2: uno slider «velocità Aria» duplicato sarebbe fuorviante (`simSpeed` controlla
solo il tempo). Q2/P1 e Q3/P3: soglia di cattura, probabilità e durata possono diventare
incompatibili. Q5/P3: legami nascosti o preset che dichiarano una dinamica impossibile
produrrebbero un risultato silenziosamente falso.
**Resolution:** AC-707…AC-709 richiedono schema unico, zero significativo, validazione incrociata,
allineamento tra legami visualizzati e simulati e avvisi per preset incoerenti.

### Acceptance criteria — contenuto dinamico

**Metodo comune:** medie su finestre di 3 s alla fine di Terra e Aria del **secondo ciclo**
(transizioni escluse); registrare anche l'andamento ogni 0,5 s da fine Fuoco a inizio Acqua.
Stesso seed, N e calendario in ogni ablation. Le soglie non vanno allentate dopo la taratura.
Per ogni criterio statistico indicare i seed falliti; passaggio richiesto su **≥8 dei 10 seed
riservati** (101–110), oltre al report per i seed 1–5 di taratura.

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-701** | In Terra il numero medio di **legami reali** è ≤25% di quello d'Aria e il grado medio ≤1; gli aggregati per *prossimità* (non per legami) sono più frequenti che in Fuoco. | Must |
| **AC-702** | A fine Aria il grado medio è ≥2,5 e ≥70% dei legami ancora presenti è nato dopo l'inizio dell'Aria (timestamp di nascita, niente sostituzione della scena). | Must |
| **AC-703** | In Aria la velocità media è ≥2,5× Terra e ≥1,2 unità/s; nella serie temporale la crescita segue le nuove connessioni, non precede l'intera fase. | Must |
| **AC-704** | Ablation causale: togliere la **formazione** in Aria abbassa la velocità d'Aria di ≥40% rispetto al default; togliere **solo il campo esterno** ne conserva ≥75%; registrare anche l'effetto di disabilitare la forza elastica dei legami. | Must |
| **AC-705** | Un solo sistema per tutto il ciclo: N invariato, niente NaN, grado ≤ tetto, raggio di girazione ≥60% del riferimento uniforme; in Acqua la componente maggiore contiene ≥60% di N, la rottura S1 mantiene cause registrate e l'ablazione a parametri congelati AC-605 resta verde. | Must |
| **AC-706** | Report riproducibile con tabella di legami, velocità e controlli causali per seed 1–5 e 101–110; stesse finestre/condizioni e nomi dei seed non conformi. | Must |
| **AC-707** | Ogni parametro nuovo ha id, unità, range, descrizione ed eventuale keyframe in `Params.SCHEMA`; zero significativo; preset vecchi caricati con default dichiarati, o errore/avviso visibile; nuovo preset round-trip. | Must |
| **AC-708** | Nelle viste con legami, il numero di archi nello snapshot/rendering coincide con quello del motore: nessun filtro per nascondere quelli della Terra. | Must |
| **AC-709** | Nessun controllo ridondante di «velocità Aria» o coppia di input incoerenti; configurazioni fisicamente impossibili sono rifiutate o segnalate visibilmente. | Must |

### Acceptance criteria — resa visuale e verifica

| ID | Criterio osservabile e binario | Priorità |
|----|-------------------------------|----------|
| **AC-710** | Osservazione in browser di **una sequenza temporale** Terra→Aria (inizio, metà e fine di entrambe le fasi): in Terra aggregati con pochi fili, in Aria nuovi fili e maggiore mobilità. Un unico screenshot o contatore FPS non valida il moto. Nessun errore console. | Must |
| **AC-711** | Il committente rivede la sequenza dopo le prove: **P8 resta FAILED finché non approva esplicitamente** il ritmo Terra→Aria; P5 GPU e P7 Firefox restano `PENDING_HUMAN` senza test reali. | Must |
| **AC-712** | File `file://` autonomo e senza rete; build, suite sim/params/static, nuovi test causali, NRC A-016…A-018 e self-test browser rieseguiti e registrati. Moduli PoC/sito non modificati. | Must |

**Gates di onestà:** se AC-701…AC-704 falliscono sui seed riservati oppure AC-710 non è
osservabile in browser, il feedback **non** è risolto. Test verdi non sostituiscono AC-711.
R4 (ordine dell'Acqua), L2 (sovrapposizione in Fuoco), P5/P7 e il debito H-001…H-006 restano
separatamente tracciati: non spacciare questo ciclo per la loro soluzione.

### Out of scope

Export video definitivo, integrazione col sito/PoC, verifica manuale Firefox/GPU non disponibile
su questa macchina e soluzione della R4 dell'Acqua senza una scelta sperimentale separata.

**Next step:** Step 3 — ARCHITECT. Proporre strutture alternative fisicamente oneste per il nesso
formazione legame→moto (con fonte dell'energia dichiarata), verificare la UX Coherence Check e
compatibilità preset, senza abbassare le soglie AC-701…AC-704.

## Step 3 — Architect

[ARCHITECT]: Propongo di mantenere il motore unico C/A/B e di spostare la sorgente del moto
d'Aria dall'avvezione esterna a **eventi locali di formazione del legame**. Non basta invertire
`bondForm` nei preset: una molla passiva può conservare o dissipare moto, non produrre energia
cinetica persistente da zero. La sorgente energetica va contabilizzata e isolata con ablazioni.

**Confidence:** Medium — interfacce e vincoli discendono dal codice letto; prestazioni e soglie
AC-701…AC-704 sono ipotesi da misurare, non risultati. **Assumptions:** preset C/S1, N=500,
8/12/12/14 s, transizione 4 s, dt=1/120; gli seed 101–110 non verranno usati per taratura.
Restano fisse le soglie del Product Owner e il veto umano P8.

### Problem decomposition

1. **Nucleazione reale in Terra:** `Params.defaultPhases()` riduce `earth.bondForm` da 14 a un
   valore da tarare che lasci pochi **legami in `Bonds`**, mentre `kAtt`/smorzamento possono
   creare aggregati per prossimità. `Phase.Controller` continua solo a interpolare parametri.
   Nessun filtraggio per fase in `Snapshot`/`Renderer` (D-607/D-610, AC-701/708).
2. **Cattura e dinamica in Aria:** `Engine.substep()` usa vicini della `Grid`, cap di grado,
   cooldown, velocità relativa e `bondForm`; gli eventi `Bonds.add` alimentano una forza
   **uguale e contraria** sui due estremi nei passi successivi, non un boost di `vx/vy` al cambio
   fase. `flow` d'Aria diventa nullo o piccolo *solo se* l'ablazione dimostra che non è la fonte
   dominante. Nessun reset di particelle, link o velocità all'inizio dell'Aria (D-603).
3. **Ciclo vitale/contabilità:** per ogni legame registrare `bornAt` (tempo assoluto della
   simulazione, copiato anche nel caso swap-remove) ed eventuale energia residua dell'evento;
   mantenere `formed/broken` e cause S1/S2/S3/S4. I campi aggiunti entrano nel contratto
   di determinismo/hash; i vecchi contatori non sono una prova di quando sono nati i legami
   *ancora presenti*. Non riutilizzare `stress`/`activationBreak` S1 come motore d'Aria.
4. **Osservazione indipendente dal rendering:** `Metrics`/runner registrano legami presenti,
   quota dei presenti nati da inizio Aria, grado, velocità, energia iniettata/dissipata, cause
   di rottura, limitatori e aggregati per **prossimità** calcolati da posizioni (non da link).
   `Snapshot.edges.length/2 === Bonds.n` nelle viste con legami: stile/alpha possono variare,
   mai il numero di archi. Nell'UI non chiamare «velocità Aria» un moltiplicatore di tempo.

### UX Coherence Check

**Applies:** Yes. Audit dell'attuale `lab/src/sim/params.js`, `lab/src/ui/panels.js` e
`lab/src/app.js` prima delle proposte.

| Domanda | Esito e vincolo strutturale |
|---|---|
| Q1 / P2 | Sì: una possibile riserva energetica per legame e la sua durata/velocità di rilascio sono controlli nuovi, **indipendenti** da `simSpeed` (scala il tempo) e `bondForm` (quanti eventi); introdurre solo quelli necessari dopo il confronto, non un duplicato «velocità Aria». |
| Q2 / P1 | Sì: `rForm`, `r0`, soglia di cattura, `bondK`, `bondForm` e nuovi controlli devono essere coerenti. Un solo `Params.SCHEMA` alimenta default, keyframe, caricamento, UI e descrizioni; i valori derivabili (es. energia cinetica da velocità) non sono input indipendenti. |
| Q3 / P3 | Sì: ora gli slider mutano la config senza richiamare `Params.validate`, e `rc` può cambiare mentre la griglia è già costruita. Applicare modifiche **transazionalmente**, validare le combinazioni, ripristinare slider/config su errore con avviso visibile; i parametri strutturali richiedono riavvio prima dell'effetto. |
| Q4 / P1 | No: seed, numero particelle e calendario sono già nella configurazione; nessuna seconda richiesta all'utente. |
| Q5 / P3 | Sì: un preset v1 privo dei nuovi campi è oggi riempito implicitamente dai default. Migrare con default dichiarati e avviso visibile (o rifiuto motivato), rifiutare campi fisicamente impossibili, preservare round-trip e non mostrare link diversi da quelli simulati. |

**Resolution:** AC-707…AC-709 impongono percorso comune `proposta UI/JSON → Params.validate
→ commit atomico → Engine/Controller/renderer`, con feedback persistente per errori e migrazioni
(non solo un toast effimero); versionare/migrare il preset senza alterare silenziosamente il
significato dei vecchi parametri. Per A/B/C centralizzare anche la lista dei parametri ambientali
oggi duplicata in `engine.js`/`app.js`. `bondForm=0` e, nell'approccio B, energia/rate=0
rimangono valori **esatti** (attenzione allo step dello slider). La regola `kAtt<0,6·kRep` e
`rForm≥r0` resta un gate, non un suggerimento.

### Approach A — Cattura elastica pre-tesa (minima estensione)

Ridurre fortemente la formazione in Terra; innalzarla progressivamente in Aria. Quando due
particelle si legano a distanza `r>r0`, `Bonds.add(i,j,r0)` (già presente) crea energia elastica
`E=½·bondK·(r−r0)²`; la molla la converte in moto reciproco. **Fonte dichiarata:** potenziale
chimico/metaforico consumato nell'atto di cattura, non moto gratuito o campo. Contabilizzare
`E` all'evento e misurare lavoro/dissipazione; senza eventi di nascita non deve esserci la stessa
accelerazione. Mantenere invariati limiti di coordinazione, isteresi e S1.

**Trade-offs:** pochi nuovi parametri (forse nessuno), usa il motore esistente e l'ablazione è
semplice. Però il bilancio energetico è solo diagnosticato, non **limitato** esplicitamente:
ogni cattura lontana regala più energia; vicino a `r0` è quasi nulla. Un impulso breve può
lasciare Aria lenta a fine finestra, e saturazione del grado/cooldown può arrestare nuove nascite.
Non scegliere A soltanto perché produce molti link: AC-703/704 vanno superati a budget fisso.

### Approach B — Contrazione locale a riserva finita alla nascita

Stessa riduzione reale in Terra e cattura in Aria, ma ogni **nuovo** legame nasce con riposo
uguale alla distanza corrente `r` (nessuna energia pre-tesa gratuita), una piccola riserva
`E_birth` e un tasso massimo di contrazione `bondContractRate` (keyframe nello schema,
con unità/range/zero significativo). Solo mentre la riserva è positiva, il suo riposo scende
gradualmente verso `r0`: a ogni substep si limita la diminuzione di `rest` affinché l'aumento
effettivo dell'energia della molla `ΔU=½·k·[(d−rest_new)²−(d−rest_old)²]` non superi la riserva;
per `ΔU≤0` non accreditare energia nuova. La forza della molla, uguale/opposta, converte
questa energia in movimento e la trasmette alla rete; il normale damping la dissipa.
**Fonte dichiarata:** energia di legame rilasciabile *solo all'atto della nuova cattura*, non
una fase che imposta direttamente la velocità. Budget residuo, energia rilasciata, dissipazione
e clamp sono metriche: se la riserva si esaurisce, non c'è più alimentazione. Un legame nato
in Terra non riceve un bonus quando entra in Aria. `S3` (attuatore di rottura) resta un modello
separato: evitare che la contrazione gli regali doppia energia non contabilizzata.

**Trade-offs:** migliore separazione causale dalla regia e capacità di prolungare il moto
attraverso nuove connessioni, ma due variabili fisiche nuove, più stato per legame, costo di
taratura e rischio di instabilità/saturazione. Necessario delimitare la contrazione, non
«pompare» riserva ogni frame; controllare `VMAX/AMAX`, S1 e la finestra finale dell'Aria.
L'attuale calcio in velocità ad ogni rottura (`engine.js`, righe 161–170) **inietta energia non
contabilizzata**: nelle prove causalmente interpretate va eliminato o vincolato all'energia
elastica effettivamente disponibile, e rieffettuata AC-605; altrimenti potrebbe imitare il
risultato della formazione pur senza motore dei nuovi legami.

### Interfaces, dependencies and experiment contract

`Params.SCHEMA/defaults/validate → Phase.Controller.at(t) → Engine.substep(t) ↔ Grid/Bonds
→ Metrics + Snapshot → Renderer/UI` e, indipendentemente, `Engine → runner headless`.
`Bonds.add/remove` gestiscono `bornAt`/riserva anche dopo swap-remove; `Engine` è l'unico
responsabile del lavoro delle molle e delle ablazioni; `Metrics` legge senza mutare; `Phase`
non scrive nello stato. Le funzioni `PE.Params.validate` sono la porta unica di UI, preset e
esperimenti. Assicurare che `bondK=0` tolga la **forza**, non che salti età/rottura dei legami
(oggi il ciclo di manutenzione è protetto da `if (bondK>0)`): test dedicato per l'ablazione.

Protocollo di confronto pre-registrato: preset C/S1, stessi seed/inizializzazioni e calendario;
tarare solo 1–5, poi congelare parametri e misurare 101–110 senza rettificare soglie. Campionare
ogni 0,5 s nel secondo ciclo tra fine Fuoco e inizio Acqua (t=54…78 s col calendario base);
finestre a fine Terra t=63…66 e fine Aria t=75…78 (escluse transizioni). Aggregati: componenti
di **prossimità** con soglia spaziale fissata prima della taratura, incluse solo quelle con ≥3
particelle, senza consultare `Bonds`. Ablazioni appaiate: (a) bloccare *ogni* nuova cattura
dal primo substep d'Aria, transizione inclusa, lasciando invariate le molle preesistenti;
(b) azzerare solo `flow`; (c) azzerare la sola forza elastica, non i contatori di età/rottura;
registrare conteggi, velocità, budget energetici, cause e safety per ciascun seed. La stessa
configurazione non ablata guida il test browser **temporale** a inizio/metà/fine Terra e Aria,
senza dichiarare P8 passato prima del giudizio del committente (AC-710/711).

### Recommendation

**B come ipotesi principale, A come controllo strutturale a complessità minore.** B rende
misurabile e *limitabile* la fonte d'energia, riduce il rischio che una cattura molto lontana
produca un impulso arbitrario e distingue la nascita del legame da un campo esterno; il costo
dei due controlli si giustifica solo se AC-701…AC-704 e le regressioni AC-705 sono ottenibili.
Prima del Builder, Explorer/CRITIC/DESTROYER devono contestare l'assunto che sufficienti
catture avvengano nell'Aria rapida e valutare un principio realmente diverso; se B fallisce
su seed riservati o rende Acqua/S1 regressiva, non mascherare la bocciatura con resa grafica
o soglie meno severe. **Next step:** Step 4 — EXPLORER.

## Step 4 — Explorer

[EXPLORER]: Le alternative qui sotto sono **ipotesi**, non soluzioni validate. Cambio
deliberatamente il primo principio rispetto all'ARCHITECT: il legame può essere un *canale*,
un *catalizzatore* o una *condizione di mobilità*, non necessariamente un contenitore di energia
assegnata al momento della nascita. Dati di partenza: oggi `bondForm` è 14 in Terra e 5 in
Aria; i link ammissibili richiedono distanza `<rForm`, velocità relativa `<2`, grado libero e
cooldown; l'allineamento d'Aria dipende soprattutto da `flow` (memoria del ciclo 006). Non
tratto questi dati come prova che alcuna nuova alternativa supererà AC-701…AC-704.

**Confidence:** N/A (fase divergente: fattibilità ed esiti non valutati).
**Assumptions:** invariati il motore/particelle unici, i link veri nello snapshot, il cap di
grado, S1 e i gate del Product Owner; seed 101–110 riservati, P8 ancora FAILED.

### Alternative 1 — Ponte passivo fra aggregati carichi di tensione

**Technique:** Challenge + analogia con un ponte meccanico che collega due strutture già
sollecitate.
**Idea:** In Terra si formano aggregati principalmente **per prossimità e forze a coppia**, con
pochi legami reali. In Aria i nuovi legami nascono con lunghezza di riposo pari alla distanza
istantanea: nessun precarico, nessuna riserva e nessun calcio sulla velocità. Collega invece
aggregati che possiedono già energia cinetica/potenziale e lascia che le molle trasmettano
oscillazioni e ridistribuiscano la tensione; smorzamento e rumore di base restano confrontabili
fra Terra e Aria. **Fonte dell'energia:** moto e potenziale meccanico *già presenti* prima dei
nuovi ponti (incluso eventuale lavoro fatto dai parametri graduali); registrarli prima/dopo
il collegamento, senza attribuire ai legami energia nuova. Ablazione della formazione e
ablazione della forza distinguono topologia da semplice agitazione esterna. È il controllo
più netto contro la raccomandazione B: può anche fallire la velocità minima, e quel fallimento
direbbe che la rete da sola non è un motore.
**Why it is worth considering:** verifica se il vero collo di bottiglia sia la *propagazione*
di energia esistente anziché la sua immissione ad ogni cattura.

### Alternative 2 — Metabolismo di gruppo, non carburante per legame

**Technique:** Biomimicry (microcolonie che consumano una riserva preesistente quando entrano
in contatto) + inversione provocatoria: «i legami non hanno energia; le particelle sì».
**Idea:** Parte dell'energia dissipata dal moto turbolento in Fuoco/condensazione in Terra
alimenta un **serbatoio locale per particella** (sottrarre al bilancio cinetico solo energia
effettivamente persa, con cap, decadimento e contatori; non confonderlo con lo `stress` S1).
Una nuova connessione catalizza un'interazione motrice di breve durata tra i vicini e, se
necessario, lungo i legami adiacenti: forze uguali/opposte consumano il serbatoio dei due
estremi; non si carica nulla *perché* è iniziata Aria o perché esiste un link vecchio. Se
non nascono link, il carburante rimane inutilizzato e l'accelerazione manca; se si azzera il
campo esterno, il processo locale resta possibile. **Fonte dell'energia:** agitazione già
assorbita in precedenza; mostrare saldo iniziale, energia trasformata e residuo. Un test
con serbatoio svuotato all'ingresso di Aria separerebbe questa causa dalla sola topologia.
**Why it is worth considering:** preserva la narrazione Fuoco→Terra→Aria senza introdurre
energia a ogni nascita, e permette onde/moto di gruppo anche quando una singola molla ha
pochissima estensione. È più costoso da modellare, non un sostituto della prova causale.

### Alternative 3 — Frizione sbloccata dalla rete che si rinnova

**Technique:** Lateral thinking + analogia con una frizione: invece di accelerare il motore,
si cambia quando la sua energia arriva alle ruote.
**Idea:** Mantenere un bagno stocastico locale già presente (il `noise` deterministico, non il
campo spaziale `flow`) e **smorzamento sempre positivo**. Un evento di formazione abilita
temporaneamente sui suoi estremi una mobilità maggiore (smorzamento locale più basso che
torna gradualmente al valore di base); le molle esistenti trasmettono le fluttuazioni al
gruppo. La regolazione dipende da *link nati da poco*, non dal nome della fase e non dal solo
numero totale di link: un link vecchio in Terra non sblocca Aria. Si può tenere invariato il
rumore fra Terra/Aria per mettere alla prova la tesi. **Fonte dell'energia:** il bagno termico
stocastico già dichiarato, non la connessione e non il flusso; il nuovo legame riduce la
dissipazione e redistribuisce l'energia, non crea un impulso. Con formazione bloccata,
l'effetto a memoria finita decade; con `flow=0` non dovrebbe sparire. Una contabilità del
lavoro del rumore e della dissipazione impedisce di chiamare «energia dei legami» ciò che
proviene dal bagno.
**Why it is worth considering:** mette in discussione che serva una riserva aggiuntiva e
prova una causalità *abilitante* dei nuovi legami; può però produrre solo jitter incoerente
anziché onde e mobilità visibile, quindi l'esito deve essere osservato nel tempo.

### Challenge to Architect's recommendation

L'approccio B in Step 3 presume che **aggiungere carburante alla nascita del legame** sia la
spiegazione più onesta per Aria. Questo soddisferebbe facilmente una *parte* dell'ablazione
AC-704 anche se il gruppo non si muovesse in modo convincente: spegnendo la nascita si
spegnerebbe l'energia appena assegnata. Le tre proposte separano invece tre domande:
**è sufficiente collegare un sistema già sollecitato?** (1), **serve energia immagazzinata
prima della cattura?** (2), **è sufficiente ridurre la perdita dell'energia ambientale in
presenza di nuovi link?** (3). Sono meccanismi distinti, non tre valori di `bondContractRate`.

Per ciascuno va confrontata la stessa sequenza del secondo ciclo e gli stessi seed/ablazioni
di Step 3; non alzare `simSpeed`, non nascondere link in Terra, non chiamare «risolto» un
campione che fallisce AC-701…AC-704 o la verifica temporale/umana AC-710/711. Il vincolo
di cattura a velocità **relativa** `<2` potrebbe consentire gruppi veloci ma impedire nuovi
ponti fra gruppi discordanti: è una discriminante sperimentale, non un motivo per alzare la
soglia dopo aver visto i seed riservati. Non propongo implementazione né scelta finale.

**Next step:** Step 5 — CRITIC. Criticare esplicitamente A/B dell'ARCHITECT e tutte e tre
le alternative qui proposte, soprattutto bilancio energetico, persistenza delle catture,
Acqua/S1, Q3/Q5 dell'input e possibilità di confondere correlazione con causalità.

## Step 5 — Critic

[CRITIC]: Non considero accettabile nessuna proposta *perché* soddisfa sulla carta il nesso
«nasce un legame → cresce la velocità». Oggi il motore genera nella formazione un unico numero
casuale per particella/step (`Rng.unit(seed, step, i, CHAN_FORM)`, `engine.js:236`) anche quando
`i` ha più vicini: le nascite di coppie diverse non sono indipendenti. Il secondo ciclo del
prototipo ha già allineamento d'Aria dominato da `flow` (memoria ciclo 006). Prima di confrontare
i meccanismi serve eliminare o misurare questi confondenti, non solo cambiare preset.

**Confidence:** High sui difetti riscontrabili nel codice, Medium sulla graduatoria di rischio
(nessuna proposta è stata simulata). **Assumptions:** valutiamo C/S1, N=500, calendario e seed
del Product Owner; A/B sono le proposte dell'ARCHITECT, E1/E2/E3 quelle dell'EXPLORER.
Se un rischio è mitigabile non lo classifico Critical: Critical nel profilo del CRITIC significa
fallimento normale *senza* mitigazione disponibile.

### Precondizioni comuni — prima di promuovere una candidata

| Finding | Severity | Mitigation |
|---|---|---|
| **F-501: obiettivi simultanei più stretti del solo grado Terra.** Con N=500, grado Aria=2,5 richiede almeno 625 legami; se Aria ha esattamente 625, AC-701 impone Terra ≤156 legami (grado ≤0,624), non basta il solo ≤1. AC-702 richiede ≥438 legami *presenti* nati dall'inizio dell'Aria: conteggi cumulativi `formed` non bastano. | High | Misurare su ogni finestra **entrambi** i rapporti e la quota di link superstiti da timestamp assoluti; riportare conteggi per seed, churn e cause, senza inventare una nascita tramite il renderer. |
| **F-502: sorteggio correlato e ordine della griglia.** Una particella con più candidati riutilizza lo stesso sorteggio `seed/step/i`; la prima coppia visitata può saturare il grado delle successive, facendo apparire «ondate» di cattura spurie (`engine.js:219–238`). | High | Usare RNG a contatore per **coppia non ordinata + step** e verificare in test sia simmetria/indipendenza sia invarianti con ordine dei candidati variato; non cambiare algoritmo di sorteggio tra bracci dell'esperimento. |
| **F-503: meccanismi alternativi di energia mascherano il nesso.** I kick fissi alla rottura (`engine.js:161–170`), `noise`, cambi di `damping`, `flow` e lavoro dei keyframe possono aumentare la velocità anche senza una forza dei nuovi link; `flow=0` default supera da solo il 75% senza provare che siano i legami a muovere. | High | Bilancio per canale (forze/variazione di energia, noise, damping, cambio di `bondK`, rotture, clamp); confronto appaiato su stato iniziale uguale con ablazioni formazione, campo, sola forza, e — ove proposto — riserva/actuazione/mobilità. Rimuovere o limitare i kick all'energia disponibile e ripetere AC-605. Distinguere velocità, correlazione e andamento temporale da una media finale. |
| **F-504: runner può fornire un falso verde.** `experiment.mjs:51` sostituisce con zero metriche non finite o mancanti; la memoria `cycle-006-missing-state-fields.md` documenta proprio un falso verde da NaN. In `experiment.mjs:52` si legge `collapse` ma `Metrics` espone `overlap`, quindi quella colonna è zero per sostituzione, non un dato misurato. | High | Fail-fast su proprietà richiesta mancante/non finita e su finestre vuote; fixture note per velocità, grado, prossimità, quote temporali ed energia; distinguere taratura 1–5 da verifica congelata 101–110 e nominare ogni seed non conforme. |
| **F-505: cattura troppo facile o impossibile può smentire tutte le proposte.** `rv²>4` scarta nuove coppie veloci; il cap/cooldown impedisce churn, ma diminuire `bondBreak` per rinnovare la rete può spezzarla in Acqua e alterare S1. | High | Riportare per ciascun substep candidati scartati per distanza/velocità/grado/cooldown, nascite e sopravvivenza; verificare che ad Aria finale coesistano velocità assoluta ≥1,2 e velocità *relativa* compatibile. Testare Acqua e l'ablazione S1 congelata, non usare i seed 101–110 per ritoccare la soglia. |

### Approach A — Cattura elastica pre-tesa (ARCHITECT)

| Finding | Severity | Mitigation |
|---|---|---|
| `rest=r0` alla cattura a distanza `d` inietta `½·k(d−r0)²` anche con `bondForm` alto: ridurre Terra e alzare Aria può concentrare **picchi** e rotture da strain invece di moto sostenuto a t=75…78; l'energia totale cresce con il numero degli eventi, senza un budget indipendente dal preset. Non è lo stesso rischio di saturazione già riconosciuto allo Step 3: un report può superare AC-704 grazie ai kick sulle rotture generate dai nuovi link. | High | Limite esplicito e contabilità dell'energia massima **per cattura e nell'intera finestra**, confronto con kick disabilitato, velocità/strain/rotture nel tempo e non solo a fine Aria; respingere il modello se la velocità scompare senza i kick. |
| Se `bondK` varia tra Terra, Aria e Acqua, `½·k(d−rest)²` varia anche senza nuove catture: attribuire tutta la KE a `formed` sarebbe scorretto. | Medium | Contabilizzare separatamente il lavoro dei keyframe di rigidità e della forza a coppie; braccio con parametri congelati come controllo, senza alterare AC-605. |

### Approach B — Contrazione locale a riserva finita (ARCHITECT)

| Finding | Severity | Mitigation |
|---|---|---|
| Il vincolo `ΔU≤riserva` calcolato solo sulla nuova lunghezza di riposo **non copre** il lavoro della molla quando cambia `bondK`, né il contributo del dissipatore. Dopo `rest`→`r0`, strain può superare `bondBreak` poco dopo i 0,15 s minimi, causando churn/kick; una formula energetica apparentemente corretta può quindi creare un falso nesso causale. | High | Aggiornamento ordinato e tracciabile di rest/rigidità/forza; addebitare solo incrementi positivi realmente immessi, controllare energia non negativa e bounded, contare rotture e verificare la velocità con kick disattivato. Test su cattura `d≈r0`, `d<r0`, tetto di grado, `E_birth=0` e `bondContractRate=0`. |
| `E_birth` attribuisce energia *esattamente* quando si forma il link; spegnere la formazione spegne anche l'alimentazione, perciò AC-704 dimostra la dipendenza del pacchetto **nascita+carburante**, non che la rete elastica trasmetta il moto. | High | Due ulteriori controlli: nascite vere con riserva zero e nascite con riserva ma forza elastica nulla (senza interrompere età/rottura). La velocità deve seguire le forze misurate su archi nuovi, non solo un interruttore del budget. |
| Contrazione S1 può compromettere la componente maggiore d'Acqua e l'ablazione AC-605, mentre con S3 l'attuatore esistente riduce anch'esso `rest`. | Medium | Isolare termini B/S3, testare S1/S2/S3/S4 senza doppio addebito e richiedere AC-705/AC-605 sul **medesimo** preset scelto, non sul vecchio default. |

### Alternative E1 — Ponte passivo fra aggregati carichi di tensione (EXPLORER)

| Finding | Severity | Mitigation |
|---|---|---|
| Nascere con `rest=d` dà energia elastica iniziale nulla: una forza conservativa fra coppie non **aumenta** l'energia complessiva disponibile. Terra è già molto smorzata (3/s nel default); eventuali aggregati possono aver dissipato la tensione ben prima dell'Aria. Legare aggregati quasi immobili può aumentare i fili senza raggiungere né 1,2 u/s né +40% dall'ablazione. | High | Inventario energetico prima dell'Aria, confronto noise/damping appaiati e prova E1 *prima* di aggiungere una fonte: se l'inventario non basta, mantenerlo come controllo negativo, non mascherare il fallimento con un campo o un kick. |
| Con N=500 e reti di prossimità dense, pochi link tra aggregati non garantiscono ≥625 archi persistenti; `rest=d` rende S1 e strain sensibili al moto preesistente. | Medium | Misurare separatamente componenti per prossimità e per legami, nascita/sopravvivenza e causa della rottura a fine Aria/Acqua. |

### Alternative E2 — Metabolismo di gruppo (EXPLORER)

| Finding | Severity | Mitigation |
|---|---|---|
| «Recuperare energia dissipata» richiede un bilancio esatto: addebitare la perdita da damping al serbatoio e poi applicare forze motrici senza calcolare il **lavoro effettivo** può contare energia due volte, specie se `v·F` cambia segno; `stress` S1 non può fungere da secondo nome del serbatoio. | High | Riserva separata da S1, carica limitata dalla perdita misurata, scarica limitata dal lavoro positivo prodotto, contatori per particella e test su saldo/cap/svuotamento prima dell'Aria; perdita al bordo/clamp non diventa automaticamente energia riutilizzabile. |
| Il riscaldamento di Fuoco (~KE 55 in memoria) può ricaricare troppo la riserva, dominando Aria e alterando la rottura/ritorno a Fuoco al secondo ciclo. | High | Cap e decadimento registrati in schema e preset, verifica cicli 1 e 2 e confronto a parità di carica iniziale; se il solo serbatoio senza link produce moto, respingere la spiegazione «grazie ai legami». |

### Alternative E3 — Frizione sbloccata dalla rete che si rinnova (EXPLORER)

| Finding | Severity | Mitigation |
|---|---|---|
| La formazione abilita basso smorzamento ma **non** genera energia: con rumore deterministico indipendente per particella (`engine.js:190–198`) il guadagno di velocità può essere jitter incoerente, non Aria fluida/connessa (§6.3). AC-704 potrebbe passare pur fallendo AC-710/P8. | High | Misurare correlazione spaziale, velocità del baricentro/cluster e propagazione di perturbazioni insieme alla velocità scalare; mostrare sequenza reale al committente, non dichiarare verde l'estetica su un numero. |
| Una breve memoria sui link recenti può spegnersi prima della finestra finale Aria o restare attiva in Acqua se troppo lunga; rendere il damping zero/negativo crea instabilità e falsi guadagni. | Medium | Coefficiente sempre ≥0, memoria a tempo finito/contatori, controlli con rumore zero e formazione zero, prova dell'entrata in Acqua sul secondo ciclo. |

### UX Coherence Check

**Applies:** Yes. Gli Step 2 e 3 contengono entrambi il blocco prescritto; verifico Q3/Q5
anche indipendentemente, sul codice attuale.
**Trigger:** Q3 (input che si contraddicono), Q5 (preset/slider apparentemente validi con output
fisicamente diverso da quello richiesto); Q1/Q2 già censite, Q4 No.
**Findings:**
- **Q3 / High:** `Params.validate` controlla `rForm≥r0` ma **non** `rForm≤rc`; la griglia usa celle
  dimensionate su `rc` e `engine.js:219–238` visita solo le celle adiacenti: una config ammessa
  con `rForm>rc` può omettere coppie entro il raggio dichiarato. `schedule.order` accetta
  quattro nomi validi anche duplicati; misure per fasi distinte non sono più definibili. In UI,
  gli slider e il calendario mutano direttamente `config` senza gate (`panels.js`, `app.js`),
  mentre `rc`/geometria non sempre segnano riavvio: config e `Grid` possono divergere.
- **Q5 / High:** `Params.validate` riempie silenziosamente valori omessi e clampa quelli fuori
  range; il controllo versione in `app.js:203` è inefficace perché `validate()` ricopia
  `raw.engineVersion` in `v.config.engineVersion` (`params.js:79`), rendendo il confronto uguale.
  Un v1 migrato, un parametro energia/rate azzerato o una metrica `NaN` sostituita con 0
  potrebbero quindi essere presentati come coerenti. Lo zero deve essere un vero stato
  disabilitato, non una differenza invisibile dovuta allo step degli slider.
**Resolution:** Per Q3, config candidata separata + validazione incrociata/ordine di fase
permutazione, commit atomico e badge di riavvio per ogni dato che modifica `Grid`/allocazione;
o imporre `rForm≤rc` o espandere correttamente la scansione delle celle (scegliere e testare).
Per Q5, migrazione/versione esplicite con avviso persistente ed elenco dei default applicati,
round-trip v1/v2, errori visibili per input incompatibili e assertion fail-fast sulle metriche.
Non aggiungere uno slider «velocità Aria»: `simSpeed` già governa il tempo, non la fisica.

### Ranking — rischio più alto → più basso (non è una scelta di modello)

1. **E2, metabolismo di gruppo:** nuova contabilità per particella + motore di propagazione;
   elevato rischio di doppio conteggio energetico e interferenza con S1.
2. **E1, ponte passivo:** meccanismo pulito come controllo, ma fonte meccanica residua forse
   insufficiente a fine Aria per AC-703/704; rimane utile come esperimento negativo.
3. **E3, frizione sbloccata:** probabile confusione tra aumento della velocità e jitter
   termico, dipendenza dalla memoria dei link e rumore esterno.
4. **A, pre-tensione:** più semplice da realizzare, ma energia/rotture per cattura non
   governate da un budget esplicito; rischio di soddisfare la media con impulsi/kick.
5. **B, riserva finita:** migliore controllabilità del budget **se** vengono separati lavoro,
   rotture e forza dei link; resta non dimostrato che appaia il moto voluto.

### Verdict

**Unacceptable approaches *as-is*:** E1 come scelta finale senza un inventario energetico
che giustifichi ≥1,2 u/s; A senza limite/contabilità di energia per evento e controllo dei
kick; E2 senza ledger energetico; E3 se confonde jitter con onde; B se AC-704 misura soltanto
un pacchetto nascita+carburante senza dimostrare il ruolo della forza elastica. **Nessuno è
irrecuperabile in principio**: le mitigazioni sopra sono condizioni, non prove già eseguite.

**Acceptable with mitigations:** B come *ipotesi primaria per uno spike*, A ed E1 come controlli
di energia, E3/E2 solo se forniscono una spiegazione causale migliore a parità di gate e costo.
Bloccanti per il Builder: F-501…F-505, Q3/Q5, ablation della sola forza senza saltare age/
rottura (`engine.js:129`), verifica delle quote di nascita *dei presenti* e dei gate
AC-701…AC-712 sui seed riservati non usati per taratura. Conservare P8 FAILED fino al
giudizio umano; P5/P7 e l'escalation NRC-H-001…H-006 restano aperti. **Next step:**
Step 6 — DESTROYER, tentando di invalidare anche B malgrado questa preferenza condizionale.

## Step 6 — Destroyer

[DESTROYER]: Assumo il ruolo dell'utente che importa un preset ostile, forza combinazioni
lecite agli estremi, usa il loop di calibrazione e cerca di far passare un report verde con
uno stato fisico falso. Non ripeto la graduatoria del CRITIC: provo **bordi del sistema,
recupero da guasti e integrità dell'evidenza**. Le due sonde Node sotto sono state davvero
eseguite; gli altri vettori sono scenari derivati dal codice, non exploit già riprodotti.

**Confidence:** High sulle due osservazioni Node e sui percorsi statici; Medium sul costo CPU
dei preset estremi (nessun benchmark eseguito).
**Assumptions:** pagina `file://` offline, nessun account/server o input remoto nel laboratorio;
attaccante = operatore con JSON/URL locale o agente che produce un report incompleto. Nessuna
prova di esfiltrazione/XSS: la UI scrive testo con `textContent` e il CSP va comunque
ricontrollato dopo la build. Per AC-701…AC-704 valgono i seed e le soglie immutate di Step 2.

### Attack surface analysis

#### B — Contrazione a budget per nuovo legame (ipotesi principale)

| Vector e prova | Severity | Exploitability | Hardening path |
|---|---|---|---|
| **D-601 — Falso hash «full-state» [riprodotto].** Con `PE.Engine.hash` su un motore con un legame, cambiare `rest` e `age` di quel legame lascia **identico** l'hash (`dc07470` prima e dopo; `rest=1.5`, `age=3` alla fine). Un futuro budget `E_birth`/`bornAt` può divergere senza che il test di determinismo o l'export lo noti (`engine.js:272–288`). | High | High (semplice mutazione dello stato in un test; false attestazioni possibili) | Hash canonico di **tutto** lo stato rilevante, inclusi `rest`, age, birth/budget, cause/contatori se rivendicati; ordinare coppie + campi insieme e testare che la mutazione di **ogni** campo fisico cambi hash. Registrare hash della config e versione del codice nel report, non chiamare `frameHashes` prova di stato completo finché non lo è. |
| **D-602 — Trasferimento di carburante fra coppie [vettore su implementazione futura].** `Bonds.remove` fa swap-remove e oggi copia solo `a,b,age,rest,strain,fatigue,strength` (`bonds.js:63–77`). Se B aggiunge `bornAt`/budget senza copiarli, eliminare lo slot 0 dopo una cattura recente lascia alla coppia spostata data/energia della coppia rimossa: AC-702 falsa e motore che crea/trasferisce carburante. | High | Medium (probabile in presenza di churn; richiede omissione nel nuovo codice) | Test fixture con tre legami distinti, rimozione di primo/intermedio/ultimo, controllo accoppiato chiave→nascita→budget→age e saldo energia prima/dopo; un solo metodo proprietario dei campi SoA. Ripetere sotto S1 e durante Aria→Acqua. |
| **D-603 — Serbatoio non finito ma simulazione dichiarata sana [vettore futuro].** `Engine.nan` oggi controlla solo x/y/vx/vy (`engine.js:216`), non `rest`, `energy`, `strain` né nuovi budget; un `NaN` nel contatore energia o un `rest≤0` può essere serializzato come `null` nel self-test JSON e rimanere invisibile finché le coordinate sono finite. | High | Medium (richiede bug numerico/parametro estremo, non dimostrato sul default) | Invarianti su **ogni** campo nuovo e vecchio: finito, rest≥epsilon, saldo/budget≥0 entro tolleranza, energia immessa contabilizzata; al primo errore stop con messaggio visibile e report `FAIL`, mai zero/null implicito. Test iniezione di NaN/Infinity nel pool e ripresa solo dopo reset esplicito. |
| **D-604 — Config valida ma carico non limitato [input confermato; blocco CPU non misurato].** `Params.validate` accetta `count=4000, fieldW=20, fieldH=12, rc=8, maxBonds=12`; `Grid` ha 6 celle, quindi in una cella che concentri 4000 particelle la scansione può esaminare ~7.998.000 coppie **per substep**. L'energia/contatori aggiunti da B aggravano il carico; il browser può scartare tempo mentre mostra un'animazione incompleta (`safety.lostTime`). | High | Medium (preset importabile; raggiungere la concentrazione indicata non dimostrato) | Limite verificabile di N/densità/raggio o budget coppie con rifiuto/avviso prima di applicare preset; benchmark reale N=500/1000 per P5 umano, misurare tempo perso e throughput nelle prove Node/browser; interrompere il run/invalidare la verifica se supera la soglia di sicurezza, senza fingere che FPS del disegno equivalga a tempo simulato. |
| **D-605 — Timestamp «dopo Aria» non monotono in loop [vettore futuro].** `app.js:226–234` riassegna `engine.t` all'inizio della fase in loop; se `bornAt` usa direttamente `engine.t`, all'iterazione successiva il tempo torna indietro mentre `step` cresce. Classificare `bornAt≥inizioAria` può marchiare come nuove catture vecchi link o dare età negative se ricalcolate da quel clock. | High | High (controllo loop esposto; non attaccabile solo nel runner timeline) | Separare **clock monotono** di fisica/eventi (`step·DT`) e clock di presentazione del regime; test passaggi ripetuti attraverso il loop e secondo ciclo. Per AC-701…AC-706 runner esclusivamente timeline e dichiarare «non confrontabile» un report raccolto in loop. |

#### A/E1/E2/E3 — controlli o vie di fuga proposte

| Vector | Severity | Exploitability | Hardening path |
|---|---|---|---|
| **D-606 — Controllo negativo contaminato.** Un operatore può far sembrare migliore B usando A o E1 con `bondK=0`: oggi `engine.js:129` salta anche age/strain/rottura quando la molla è a zero; i bracci non differiscono per *sola forza*. In E2 il deposito locale può ugualmente muovere senza una forza di legame, in E3 il bagno/noise può farlo via basso damping. | High | High (ablazione apparentemente lecita) | Interfaccia sperimentale che disattiva **solo** un canale e verifica invarianti di vita/contatori; E2: riserva vuota/nessuna nascita; E3: rumore spento/nessuna nascita; A/E1: nessun kick e stesso calendario. Pubblicare differenze di stato, non solo un ratio di velocità. |
| **D-607 — Prova visiva manipolata senza falsificare i numeri.** `simSpeed=4` rende veloce un filmato pur senza incrementare `meanSpeed` (unità simulate); la vista `particles` omette legami per scelta dell'utente (`canvas.js:47–48`). Un singolo screenshot in tale vista può «dimostrare» Terra pulita o Aria viva senza soddisfare AC-708/710. | Medium | High (due controlli UI esistenti) | Evidenza a `simSpeed=1`, vista `bonds`, sei istanti campionati e clip continuo, sovraimpressione di tempo/seed/contatori da stato fisico; distinguere esplicitamente la vista `particles` come diagnostica senza legami. Verifica umana P8 non delegabile al report. |

#### Infrastruttura di verifica / file offline

| Vector e prova | Severity | Exploitability | Hardening path |
|---|---|---|---|
| **D-608 — URL di self-test che blocca il thread [dedotto, non lanciato].** `app.js:59–62` interpreta `#selftest&t=9999999` come ~1,2 miliardi di substep **sincroni**, senza cap/interruzione: un URL condiviso può congelare la pagina, un job headless va in timeout senza produrre risultati; al termine non si avvia rAF. | High | High (fragment locale incollabile; nessun servizio remoto compromesso) | Validare finitezza e massimo di `t`, imporre un limite di passi/tempo e rifiuto visibile; se servono run lunghi, spezzare in tranche interrompibili. Provare un valore enorme con **timeout basso** solo in harness isolato, mai sul browser dell'utente. |
| **D-609 — Modalità adaptive accettata ma immobile [riprodotto a livello Controller + call-site].** `schedule.mode='adaptive'` passa `Params.validate`; `Controller.at(100).name` resta `fire` se non si chiama `adaptiveUpdate`. La ricerca dei call-site ne trova **solo la definizione** (`phase.js:66`), nessuna chiamata da `Engine.substep`: selezionare adaptive può produrre un filmato bloccato in Fuoco senza errore. | High | High (preset o select UI) | O collegare correttamente update+metriche al passo simulato, con test di avanzamento e fallback per stato non convergente, oppure rifiutare/disabilitare adaptive con avviso visibile finché non è supportato; i report di ciclo 007 richiedono timeline. |
| **D-610 — «Seed riservati» riutilizzati finché passano [abuso procedurale].** Nessun vincolo tecnico impedisce di vedere il fallimento di 101–110, ritoccare B e pubblicare solo l'ultima corsa: ≥8/10 diventa selezione dei dati, non evidenza. | High | Medium (richiede controllo del workflow/report) | Congelare config hash+versione+metodo e parametri della metrica *prima* dei seed 101–110; archiviare output di **ogni** prova riservata con seed falliti, distinguere ipotesi esplorative da conferma. Se la taratura riparte sui riservati, non chiamarli più held-out e richiedere nuova verifica indipendente. |

### Fault tolerance assessment

- **Dipendenza locale, non rete:** il lab non ha login/server; i rischi materiali sono denial of
  service del browser, configurazioni incoerenti e falsi risultati. Non attribuire al codice una
  vulnerabilità remota non osservata. Preset malformato/energeticamente impossibile deve essere
  **rifiutato prima del commit** e lasciare engine+UI precedenti integri, con errore persistente.
- **Rottura parziale:** se energia, `bornAt`, `rest` o il ledger cessano di essere finiti, il
  sistema attuale può continuare a disegnare perché controlla soltanto coordinate/velocità.
  Richiesto fail-closed per risultati e simulazione, reset controllato; non trasferire `NaN` nel
  renderer o in metriche sostituite con 0 (errore del ciclo 006 + F-504).
- **Tempo perso e blocchi:** `advance` conta `lostTime`, ma la scena può rallentare senza
  diventare «errore»; P5/P8 non devono usare una clip di quel run per approvazione. Mantenere
  ultimo stato utile e banner esplicito finché l'utente riduce il carico/riavvia. I fallimenti
  di Edge negli spike 006 (benchmark GPU inconcludente e timeout con processi orfani) non sono
  una prova di performance della nuova fisica: `memory/errors/2026-11-29-cycle-006-spike-environment-notes.md`.

### Abuse scenarios — prove riproducibili richieste al Builder

1. Modificare `rest`/budget/`bornAt` dopo una nascita: se l'hash resta invariato, il test
   «deterministico» è invalido. **Già riprodotto per `rest`/age** con Node; esito e comandi
   sono registrati in `memory/errors/2026-11-29-cycle-007-adversarial-probes.md`.
2. Creare tre legami, dare timestamp/energie distinti, rimuovere lo slot centrale e verificare
   che la coppia spostata mantenga *tutti* i propri campi; ripetere sotto churn S1. Non ancora
   eseguito: i nuovi campi non esistono.
3. Importare il preset finito estremo sopra, senza avviare un benchmark senza timeout: il
   validator lo accetta e la griglia ha sei celle (**osservato**), il costo reale resta da misurare.
4. Scegliere `adaptive` e tentare di percorrere Fuoco→Terra: già osservato Controller a t=100
   ancora Fuoco, nessun `adaptiveUpdate` richiamato; chiamata end-to-end browser da verificare.
5. Aprire `#selftest&t=` con una cifra eccessiva solo in ambiente isolato con watchdog;
   verificare rifiuto visibile e pagina reattiva dopo la correzione. Non eseguito qui per non
   bloccare questa sessione.

### Verdict

**SURVIVES adversarial review:** **conditionally; as-is, no.** B rimane un'ipotesi testabile,
non un esito accettabile: D-601 e D-609 sono difetti **osservati**, D-602…D-608/D-610 sono
scenari con percorso d'attacco e mitigazione ma non una prova di compromissione già avvenuta.
Non ho trovato un motivo per dichiarare che *tutte* le proposte siano irrecuperabili:
l'escalation per due riattivazioni del protocollo non è attivata.

**Conditions:** Builder affronti esplicitamente D-601…D-610 e F-501…F-505; metta sotto test
hash/SoA, budget e NaN, UI/URL, limiti di carico e causalità appaiata, senza correggere i dati
riservati dopo il test. Per P3/AC-706 aggiornare la matrice di validazione prima del Builder se
i controlli di integrità non sono coperti; ripetere A-016…A-018/H-009 quando si tocca `lab/`.
Step 3–6 hanno introdotto prospettive distinte (struttura energetica, ipotesi su sorgenti
alternative, debolezze logiche, attacchi ai confini/alle prove): nessuna mera parafrasi da
riattivare per Art. 3. **Remaining risk:** qualità estetica P8 ancora FAILED finché il
committente non approva, P5/P7 `PENDING_HUMAN`, R4/L2 preesistenti ed escalation H-001…H-006
aperta. **Next step:** Step 7 — BUILDER in una nuova sessione.

---

## Interruzione dell'Owner — ciclo SUPERSEDED (nessuno Step 7–12)

[COORDINATOR]: Il 2026-11-29, dopo lo Step 6, l'Owner ha ordinato: «ferma il ciclo». Ha
introdotto `integrazione_requisiti_sistema_emergente.md`, che **prevale** sulla specifica
principale per i punti trattati. Il documento corregge la visione: le fasi sono **indici
collettivi stimati**, non stati imposti da un timer. Il problema di questo ciclo, cioè la
calibrazione Terra→Aria **dentro** il Phase Controller a timeline, è quindi superato.
Lo Step 12 non è stato eseguito: non c'è una decisione dell'ARBITER, ma un ordine dell'Owner.
Lo stato `SUPERSEDED` segue `protocols/communication.md` (archivio dei cicli soppiantati) ed è
dichiarato come deviazione dalla procedura `/close-cycle`, che richiede tutti i 12 step.

**Cosa resta valido e confluisce nel nuovo lavoro:**
- difetti osservati: hash incompleto (D-601) e modalità adaptive mai aggiornata (D-609),
  registrati in `memory/errors/2026-11-29-cycle-007-adversarial-probes.md`;
- rischi del CRITIC su sorgenti di energia non contabilizzate (calcio alla rottura,
  `engine.js:161–170`), sorteggio di formazione correlato (`engine.js:236`), `bondK=0` che
  salta age/rottura, runner che sostituisce NaN con 0 (F-502…F-504);
- Q3/Q5: slider senza validazione, `rForm≤rc` non controllato, versione preset inefficace.

**Cosa decade:** AC-701…AC-712 sono criteri pensati per una timeline e vengono sostituiti dal
sistema di validazione emergente. Decadono anche le alternative A/B/E1–E3, che restano solo
come idee per il meccanismo di legame nel nuovo modello.

**Incongruenze rilevate su richiesta dell'Owner** (prima dello stop): le soglie AC-701/704
non erano state decise dall'Owner; nessun criterio misurava la coerenza del moto; il README
descriveva il comportamento respinto; il documento §17 e la tabella §16.1 erano assenti; la
vista Forze era vuota; l'escalation H-001…H-006 del PoC transiti era estranea al progetto.

**Escalation H-001…H-006:** resta aperta, ma riguarda il PoC `transiti`, non `lab/`.

**Prossimo lavoro:** piano di convergenza e sistema di validazione emergente in
`docs/particle-elements/convergenza-sistema-emergente.md`. Un nuovo ciclo (008) partirà da lì
quando l'Owner lo richiede.
