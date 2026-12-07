---
cycle: 016
status: closed
opened: 2026-12-02
closed: 2026-12-02
decision: accepted-with-conditions
conditions:
  - C-1601 Owner visual judgement (L3-4) + real-click genome download
  - C-1602 P3 genetic algorithm on the frozen observer
  - C-1603 robustness at N=500-1000 and other densities
  - C-1604 real-GPU frame cost
track: "M — Standard (Destroyer incluso: il rischio è un rendering che *sembra* giusto)"
problem: >
  P2 dei requisiti v2 (integrazione_requisiti_sistema_emergente_2.md §Rendering live): non esiste una pagina
  che mostri il ciclo di lab3d. Serve un rendering 3D dal vivo, un individuo alla volta con tempo accelerato
  (D-015-VIEW), particelle dal blu (ferma) all'arancio (in movimento), legami gialli (deboli/dinamici) e verdi
  (forti/statici), senza ombre ne' sfumature; pannello con fase corrente e sequenza osservata; genoma
  esportabile/importabile. E' anche l'occasione in cui l'Owner puo' giudicare i tre punti aperti U1-U3 del
  ciclo 015 (Aria come gruppi, Acqua breve, Fuoco esplosivo).
---

# Ciclo 016 — P2: pagina 3D dal vivo per il ciclo elementale

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 016. Lo Step 1 inquadra; non propone soluzioni.

**Track: M.** Il progetto della pagina è già deciso (D-015-VIEW + §Rendering live v2); il perimetro è la sua costruzione e verifica. Il Destroyer resta perché il modo più facile di "chiudere" è una pagina che disegna qualcosa di plausibile che non è il motore reale (fasi finte, colori statici, ciclo disegnato a mano).

**Confidence:** High sul framing. Medium sulla verifica: la pagina è un artefatto di browser e su questa macchina il canale di debug remoto è disabilitato per policy (NRC-H-001); resta il self-test headless, che i cicli 009–011 hanno già usato con successo.

### Condizioni ereditate dal ciclo 015 (C-1501…C-1505)
| Condizione | In questo ciclo |
|---|---|
| C-1501 pagina 3D, un individuo, tempo accelerato | **È il perimetro di questo ciclo** |
| C-1502 U1/U2/U3 | Osservati e riportati; il giudizio resta dell'Owner (L3-4, PENDING_HUMAN) |
| C-1503 robustezza N=500–1000 prima di P3 | Fuori perimetro: sarà P2.5/P3 (il costo per frame va però misurato qui a N=200 e 800) |
| C-1504 buffer eventi limitato + scarica isolata via griglia | **In perimetro** (Optimizer a/b del ciclo 015) |
| C-1505 osservatore congelato `704f3459` | Vincolo: la pagina non tocca l'osservatore |

### Problem statement
1. Il motore di `lab3d/` funziona solo da Node: non c'è nessuna rappresentazione visiva, quindi né l'Owner né il futuro GA possono giudicare il ciclo.
2. Il §Rendering live impone prestazioni e leggibilità specifiche (niente shading, palette velocità, due colori di legame) e la specifica vieta il timer.
3. Serve la **verifica senza driver**: la macchina non consente il debug remoto, quindi la pagina deve pubblicare da sola i propri numeri in modo leggibile da un comando.

### Why now
È la condizione C-1501, ed è il passaggio che sblocca il giudizio umano (L3-4) prima di costruire il GA (P3).

### Scope
**In:** `lab3d/src/render/*`, `lab3d/src/ui/*`, `lab3d/src/app.js`, `lab3d/src/page.template.html`, `lab3d/tools/build.mjs` (assemblaggio in un unico file), `lab3d/tools/verify-page.mjs` (verifica headless), estensione della suite con test della palette/export; misure di costo per frame; buffer eventi limitato e scarica isolata via griglia (C-1504).
**Out:** algoritmo genetico (P3); robustezza di scala N=500–1000 con più seed (P3); modifica dell'osservatore o del motore fisico; `lab/`; il resto del repo.

**Complexity estimate:** Medium. **Rationale:** il modello è fermo e verificato; il rischio è di ingegneria del rendering e di verifica (non di fisica).

### Context check
- **Memory:** `decisions/2026-12-02-cycle-015-lab3d-solar-charge-model.md` (modello, preset C15B, osservatore `704f3459`), `knowledge/lab3d-solar-charge-cycle.md` (numeri e avvertenza figura a otto), `patterns/2026-12-01-cycle-013-verify-fix-on-real-engine.md`, `knowledge/particle-elements-forces.md` (note di rendering Canvas 2D e di verifica headless), `errors/2026-11-19-cycle-003-particles-imperceptible.md` (una pagina può essere corretta e comunque non mostrare nulla).
- **Validation matrix:** i target L3-3 (pagina) e L3-4 (giudizio umano) sono già registrati come NON YET BUILT / PENDING_HUMAN: questo ciclo li riempie; nessun target nuovo di deploy.
- **NRC H-item check:** file modificati dal ciclo: `lab3d/**`, `.swhouse/**`, `docs/**`. Moduli NRC (`transiti.html`, `src/`, `vendor/`, `tests/`, `tools/`, `site/`, `lab/`): **nessuno toccato** ⇒ nessun module trigger. Age trigger: H-001…H-011 oltre 5 cicli ma **sospesi** (D-013-HSUSP) ⇒ chiusura al massimo ACCEPTED WITH CONDITIONS.
- **Cognitive diversity note:** single-model e single-session; Steps 5 e 6 inline (dichiarato). Da verificare dopo lo Step 6.

### Prossimo passo
Step 2 — Product Owner.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium. **Assumptions:** l'Owner guarda la pagina su Edge o Chrome su questa macchina; 30 FPS a N=200 sono sufficienti; "tempo accelerato" significa fino a ~16×.

**Value.** *Chi:* l'Owner, che deve giudicare il ciclo; e il GA di P3, che ha bisogno della stessa pagina per la griglia di popolazione. *Valore:* trasformare una misura numerica in un giudizio visivo; sbloccare L3-4 e la decisione su U1–U3. *Costo del non farlo:* si costruirebbe il GA (P3) su un modello di cui nessuno ha visto il comportamento.

### Acceptance criteria — contenuto
| ID | Criterio (binario, osservabile) | Priorità |
|---|---|---|
| AC-1601 | **La pagina disegna il motore reale.** Il frame viene da `L3.Engine.substep()`: i numeri mostrati (legami, velocità media, carica media, fase) sono quelli dell'osservatore congelato `704f3459` applicato allo stesso stato disegnato. Nessuna fase precalcolata, nessun timer. | Must |
| AC-1602 | **Verifica senza driver.** `#selftest&t=<s>` avanza il motore senza rAF, disegna un frame, legge i pixel con `readPixels` e pubblica in `<pre id="selftest">` un JSON con `seconds`, `label`, `cycles`, `bonds`, `litPixels`, `nan`, `configHash`. Letto con `--dump-dom`. | Must |
| AC-1603 | **Colori come da specifica.** Particelle dal blu (ferma) all'arancio (in movimento); legami gialli se giovani/deformati, verdi se vecchi/stabili. Verificato sui pixel: in un frame di Fuoco i pixel caldi (arancio) superano quelli freddi; in Acqua vale il contrario. | Must |
| AC-1604 | **Controlli minimi:** pausa/riprendi, passo singolo, riavvia, velocità 0,25×–16×, seed, reset vista. | Must |
| AC-1605 | **Genoma:** esportazione (JSON in un riquadro + download) e importazione con `validate` (un genoma non valido è rifiutato con messaggio, non applicato). | Must |
| AC-1606 | **Pannello di stato:** fase corrente, sequenza delle fasi osservate, cicli completi, legami, velocità media, carica media, FPS. | Must |
| AC-1607 | **Nessun accesso alla rete** e un solo file apribile con doppio clic (`file://`), senza dipendenze e senza build a runtime. | Must |
| AC-1608 | **Costo per frame** misurato a N=200 e N=800 con il numero di legami, in Node e nel browser headless. | Should |
| AC-1609 | **Nessun numero senza evidenza:** ogni valore citato nel ciclo ha un file in `evidence-016/`. | Must |

**Resa visiva (separata dal contenuto).** AC-1610: fotogrammi di una fase per ciascuno dei quattro regimi in `evidence-016/frames/` — *Should*. AC-1611: il giudizio estetico e la decisione su U1–U3 restano **PENDING_HUMAN (Owner)**; l'autore non li promuove — *Must*.

**UX Coherence Check** (protocollo `ux-coherence.md`; la pagina ha input e stato).
| Q | Domanda | Risposta |
|---|---|---|
| Q1 | L'utente può raggiungere uno stato inconsistente? | Sì: pausa + passo + cambio genoma. Mitigazione: il cambio di genoma o di seed **riavvia** la simulazione (i parametri non si applicano a metà corsa). |
| Q2 | Un input non valido può produrre un output silenziosamente sbagliato? | Sì, se il genoma importato fosse applicato senza controllo. Mitigazione: `Genome.validate` rifiuta con messaggio in chiaro; il genoma non valido **non** viene applicato. |
| Q3 | Il testo di stato può restare fermo e mentire? | Mitigazione: se il motore non avanza (pausa), il pannello lo dice ("in pausa"); FPS e `t` sono mostrati. |
| Q4 | Il colore è l'unico canale? | Sì per i legami. Accettato (richiesto dalla specifica); mitigazione: legenda fissa sempre visibile. |
| Q5 | Il caso "nessun legame" è distinguibile da "disegno rotto"? | Mitigazione: contatore di legami nel pannello e messaggio esplicito se il disegno non produce pixel (self-test). |

**Out of scope:** GA, scala N≥500 con più seed, modifica di motore e osservatore.

---

## Step 3 — Architect

[ARCHITECT]: *inline.*

**Confidence:** High sulla struttura. **Assumptions:** WebGL2 disponibile in headless con `--disable-gpu` (i cicli 009–011 hanno usato Canvas 2D in software; WebGL2 in software via SwiftShader è da verificare **prima** di impegnarci, vedi rischio A1).

### Decomposizione
| Componente | Responsabilità | File |
|---|---|---|
| `render/palette.js` | Scala velocità → colore (blu→arancio); età/deformazione del legame → colore (giallo→verde). Puro, testabile | `lab3d/src/render/palette.js` |
| `render/webgl.js` | Programmi GL: punti (particelle) e linee (legami, box). Camera orbitale, MVP, ridimensionamento | `lab3d/src/render/webgl.js` |
| `ui/panel.js` | Costruzione dei controlli dai `Genome.GENES`; pannello di stato; export/import genoma | `lab3d/src/ui/panel.js` |
| `app.js` | Collante: ciclo rAF, accumulatore a `dt` fisso, moltiplicatore di velocità, modalità `#selftest`, `__l3` per la verifica | `lab3d/src/app.js` |
| `tools/build.mjs` | Assemblaggio in `lab3d/lab3d.html` + controllo del seam di purezza | `lab3d/tools/build.mjs` |
| `tools/verify-page.mjs` | Verifica headless (`--dump-dom`) e fotogrammi | `lab3d/tools/verify-page.mjs` |

Dipendenze: `app` → `webgl`, `panel`; `webgl` → `palette`; tutti → `sim/*`. Nessuna dipendenza esterna.

### Approccio A — WebGL2 scritto a mano, **particelle come punti**
`gl.POINTS` con `gl_PointSize` proporzionale all'inverso della profondità; colore calcolato nel frammento dall'attributo velocità; legami come `gl.LINES` (2 vertici per legame). Un box wireframe per la profondità.
**Trade-off:** poche migliaia di particelle in un solo disegno, nessuna allocazione per particella, funziona senza shading. *Contro:* `gl_PointSize` massimo è limitato dal driver; i punti sono quadrati (accettabile: la specifica vieta sfumature, e il disco può essere ritagliato nel frammento con `gl_PointCoord`).

### Approccio B — Canvas 2D con proiezione 3D scritta a mano
**Trade-off:** nessuna dipendenza da WebGL, verifica già dimostrata nei cicli 009–011; un `arc()` per particella è lento sopra ~1500 particelle.
**Contro:** a N=800 con molti legami il costo per frame cresce; la profondità si ottiene solo ordinando i disegni.

### Raccomandazione
**A**, con ricaduta su **B** se il rischio A1 (WebGL2 headless) si materializza. La prova A1 è la **prima** attività dello Step 7: un mini-programma che disegna un triangolo e legge un pixel in `msedge --headless --disable-gpu`. Se fallisce, si implementa B senza cambiare né `app.js` (interfaccia `drawFrame(state)`) né la verifica.

---

## Step 5 — Critic

[CRITIC]: *inline.*

| # | Debolezza | Severità | Mitigazione |
|---|---|---|---|
| C1 | **WebGL2 in headless software** può mancare ⇒ niente verifica | High | Prova A1 prima di scrivere il renderer; ripiego su Canvas 2D dietro la stessa interfaccia |
| C2 | **Il colore può mentire**: se la normalizzazione della velocità è a fondo scala, tutto appare arancio | Medium | `palette` puro con soglia fissa (vRef = 5) e test di monotonicità; verifica sui pixel Fuoco vs Acqua (AC-1603) |
| C3 | **Legami gialli/verdi**: l'età di un legame cresce sempre, quindi "verde" premia l'età, non la stabilità | Medium | Usare **età e deformazione** (|d−1|): un legame vecchio ma stirato resta giallo; riportato nel pannello |
| C4 | **Costo per frame a N=800**: aggiornare gli array di legami ogni frame è O(B) con B ~ 4000 | Medium | Buffer preallocati e `bufferSubData`; contatore di legami mostrato; misura in AC-1608 |
| C5 | **Stato inconsistente** (cambio genoma in corsa) | Medium | Q1: il cambio riavvia; il pulsante "Applica" è disabilitato senza motivo (è sempre abilitato ma riavvia, dichiarato) |
| C6 | **Genoma importato non valido** | Medium | Q2: `validate` prima di applicare, messaggio in chiaro, nessuna applicazione parziale |
| C7 | **`<pre id="selftest">` come unica evidenza**: potrebbe pubblicare numeri scollegati dai pixel | Medium | Il self-test legge i pixel **dopo** aver disegnato con lo stesso stato: `litPixels` e `label` dallo stesso frame |
| C8 | **Doppio conteggio dei cicli** se l'utente riavvia e la sequenza resta | Low | La sequenza riparte con il riavvio; dichiarato nel pannello |

**Ranking per rischio (alto → basso):** B (verifica), A (se A1 passa), ... Inaccettabile: nessuno, con le mitigazioni.
**UX Q3/Q5:** la Q3 è coperta dal testo "in pausa" e dagli FPS; la Q5 dal contatore di legami e dal `litPixels` del self-test.

---

## Step 6 — Destroyer

[DESTROYER]: *inline.*

| # | Attacco | Esito con il progetto | Contromisura |
|---|---|---|---|
| D1 | **Fase disegnata, non calcolata** (una sequenza finta per far vedere i colori) | Possibile solo scrivendo un imbroglio: la pagina non contiene nessuna sequenza | AC-1601: `label` e `cycles` vengono da `L3.Observer` sullo **stesso** engine disegnato. Ispezione: nessuna stringa `FTAWF` nel sorgente |
| D2 | **Timer di scena** che cambia i parametri a tempo | Il motore non legge il tempo (test AC-1501 del ciclo 015); la pagina non tocca i geni a tempo | Grep di `setTimeout`/`setInterval` nel sorgente: assenti |
| D3 | **Frame vuoto che "sembra" notturno** | Possibile: una scena blu scura senza particelle apparirebbe plausibile | `litPixels` nel self-test + soglia; i fotogrammi passano da una lettura dei pixel, non solo dall'occhio |
| D4 | **Numeri del pannello hardcoded** | Possibile | I numeri vengono da `Observer.sample`; il self-test pubblica gli stessi |
| D5 | **Prestazioni finte** (dichiarare 60 FPS) | Possibile | AC-1608 misurato; nel pannello l'FPS è calcolato dall'orologio reale della pagina (unico uso del tempo consentito: è l'orologio del *rendering*, non della fisica) |
| D6 | **Export che non reintroduce lo stesso individuo** | Possibile | Test: export → import → stesse traiettorie su 4 s (determinismo) |
| D7 | **Perdita silenziosa di particelle** (fuori dal frustum) | Possibile | Il box è disegnato e la camera lo inquadra; `nan` e posizioni fuori box sono contati dal motore e riportati |

**Verdetto:** il progetto sopravvive **solo** se D1, D3 e D6 sono implementati e messi a test. Sono obbligatori per lo Step 7. Nessun modo trovato di falsificare i colori senza falsificare i dati, che è coperto da AC-1603 e D1.

### Nota di diversità cognitiva (Step 1)
- Step 5: C3 (l'età del legame premia la vecchiaia, non la stabilità) è un difetto di specifica non visto dall'Architect.
- Step 6: D6 (l'export deve riprodurre **lo stesso** individuo) e D2 (grep dei timer) sono controlli aggiunti.
- Step 3: la decisione "prova A1 prima del renderer, con interfaccia `drawFrame` comune" riduce il rischio in modo non ovvio.
Nessuno step riformula il precedente.

### Avanzamento (meccanismo dell'età del legame, C3)
Il motore espone `engine.bondAge` (step di creazione). Il colore usa **due** fattori: età (giovane → giallo) e deformazione |d−1| (stirato → giallo). Richiede l'età per legame (disponibile) e la lunghezza (disponibile). Nessuna modifica al motore: l'età c'è già.

---

## Step 7 — Builder

[BUILDER]: *inline.*

**Confidence:** High su contenuto e verifica; Medium sul giudizio visivo (è dell'Owner).

### Prova A1 (prima del renderer, come richiesto dallo Step 3)
`msedge --headless=new --disable-gpu` con WebGL2: **disponibile** (`RENDERER: WebKit WebGL`, `VERSION: WebGL 2.0 (OpenGL ES 3.0 Chromium)`), shader compilati, `readPixels` = `[255,128,0,255]`. → **Approccio A** mantenuto; nessun ripiego su Canvas 2D.

### Consegnato
| File | Contenuto |
|---|---|
| `lab3d/src/render/palette.js` | Scala velocità → colore (blu→arancio, `V_REF = 2,5`) e legame → colore (età + deformazione; giallo giovane/stirato, verde vecchio/rilassato, `AGE_REF = 1 s`). Puro |
| `lab3d/src/render/webgl.js` | Renderer WebGL2 scritto a mano: `gl.POINTS` (particelle rotonde via `gl_PointCoord`), `gl.LINES` (legami con colore per vertice, box wireframe grigio), camera orbitale, `countLit()` che classifica i pixel |
| `lab3d/src/ui/panel.js` | Costruisce i controlli dai `Genome.GENES`; pannello di stato; export/import/download del genoma. Solo `createElement` |
| `lab3d/src/app.js` | Ciclo rAF con accumulatore a passo fisso, moltiplicatore di velocità, pausa/passo/riavvio/vista, self-test `#selftest&t=&n=&seed=` |
| `lab3d/src/page.template.html`, `src/page.css` | Layout, CSP senza rete |
| `lab3d/tools/build.mjs` | Assemblaggio in `lab3d/lab3d.html`; controllo del seam di purezza, divieto di `innerHTML` con dati e **divieto di `setTimeout`/`setInterval`** (D2) |
| `lab3d/tools/verify-page.mjs` | Verifica headless: guida `#selftest` in un browser senza driver, legge il `<pre id="selftest">` con `--dump-dom`, cattura un fotogramma per fase, e applica i controlli sui pixel |
| `lab3d/tests/core.test.mjs` | Estesa a **44 casi**: palette, D6 (export→import), C-1504a/b |

`lab3d/lab3d.html` ha SHA-256 `08525EFA…` (prima versione) e si apre con doppio clic.

### Risposta a Critic e Destroyer
| Finding | Esito |
|---|---|
| C1 WebGL2 headless | Prova A1: disponibile |
| C2 il colore può mentire | `V_REF` fisso; verifica **sui pixel** di un frame di Fuoco e uno d'Acqua |
| C3 l'età premia la vecchiaia | Colore = età **e** deformazione; un legame vecchio ma stirato resta giallo (test) |
| C4 costo a N=800 | Buffer preallocati; misurato (sotto) |
| C5 stato inconsistente | "Applica" e "Importa" **riavviano**; il pannello lo dice |
| C6 genoma non valido | `validate` prima di applicare; messaggio in chiaro; testato |
| C7 `selftest` scollegato dai pixel | `label`, `cycles` e `litPixels` vengono dallo **stesso** engine e dallo **stesso** frame |
| C8 doppio conteggio | Il riavvio azzera la sequenza |
| D1/D4 fase e numeri finti | Nessuna sequenza nel sorgente; i numeri vengono dall'osservatore congelato |
| D2 timer di scena | `build.mjs` **fallisce** se trova `setTimeout`/`setInterval` |
| D3 frame vuoto | `litPixels` nel self-test; il primo giro è fallito su un difetto **reale** (sotto) |
| D6 export non riproducibile | Test D6: stessa traiettoria dopo export→import |
| D7 perdite silenziose | `nan` e clamp riportati nel self-test; box disegnato |

### Self-Test Log
```
Component: lab3d/tests/core.test.mjs
Test method: node lab3d/tests/core.test.mjs
Actual output: "--- lab3d core: 44 PASS / 0 FAIL ---"   (evidence-016/core.test.out.txt)
Result: PASS

Component: lab3d/lab3d.html (4 fasi, seed 1, N=200)
Test method: node lab3d/tools/verify-page.mjs --times 8,14,26,30
Actual output: t=8 Aria (bonds 956, yellow 3872, green 1598); t=14 Fuoco (bonds 0, warm 2545 vs cold 11);
  t=26 Acqua (bonds 1011, cold 1719 vs warm 202, green 745); t=30 Fuoco; nan 0; configHash 704f3459
Expected output: 6 controlli PASS
Result: PASS  (evidence-016/verify-page.out.txt)

Component: costo per frame
Test method: verify-page --sn 200 / --sn 800, t=10 s
Actual output: N=200 → 93-145 ms per secondo simulato, disegno 30-36 ms; N=800 → 500 ms per secondo, disegno 30 ms
Result: PASS (misurato; evidence-016/cost-n*.out.txt)
```

### Difetto trovato e corretto in questo ciclo (D3 ha funzionato)
Il primo giro di verifica è fallito: nel frame di **Fuoco** i pixel "freddi" superavano i caldi. Causa **reale**: il **box wireframe** era di un blu-grigio che il classificatore contava come "particella ferma". Corretto in due passi: box **grigio neutro**, e classificazione **stretta** per separare i due canali (una particella calda ha `g ≈ r/2`, un legame giallo ha `g ≈ r`). È esattamente il tipo di falso positivo che D3 doveva intercettare.

### Non risolto (dichiarato)
- Le prestazioni **nel browser con GPU** non sono misurate (qui il rendering è software). Il self-test dà il costo del **disegno** (30 ms/frame, software) e della **fisica** (93–145 ms/s a N=200): la fisica domina.
- Il download via `Blob` con CSP `default-src 'none'` funziona in headless ma non è stato provato con un **clic reale**: resta `PENDING_HUMAN` (in alternativa il testo si copia dal riquadro).
- Il **rumore** visivo a N=800 (≈4000 legami) non è giudicato.

---

## Step 8 — Optimizer

[OPTIMIZER]: *inline.*

- **Rimosso:** nessun modulo in più del necessario; un solo file di template e uno di CSS; `Mat4` minimale (nessuna dipendenza). Il `Renderer` non conosce il genoma.
- **Semplificato:** la classificazione dei pixel (`countLit`) è passata da soglie sovrapposte a un criterio stretto e **dichiarato** dopo il difetto D3.
- **Reso più economico:** i buffer sono preallocati e crescono solo se serve (`ensure`); i legami si scrivono in un solo `bufferSubData` per frame; `countLit` gira **una volta ogni 2 s** (non ogni frame), e il `drawMs` misurato (30 ms in software) dice che è il costo accettabile.
- **Da rivedere in P3:** quando la pagina dovrà mostrare una **griglia** di individui, il renderer andrà istanziato per cella o disegnato con un viewport per volta; oggi ne serve uno solo (D-015-VIEW).
- **Nessuna modifica** alla fisica in questo ciclo oltre a C-1504a/b richiesti dal ciclo 015.

---

## Step 9 — Scientist

[SCIENTIST]: *inline* (single-session). Metodo: esecuzione reale della pagina in browser headless, lettura dei pixel, e verifica del contenuto con l'osservatore congelato.

| Ipotesi | Evidenza | Esito |
|---|---|---|
| H1: la pagina disegna il motore reale, non una scena finta | `label`/`cycles` da `Observer` sullo stesso engine; nessuna sequenza costante nel sorgente; `configHash` 704f3459 in tutte le esecuzioni | **Supportata** |
| H2: la palette mappa davvero la velocità | Frame Fuoco warm 2545 / cold 11; frame Acqua cold 1719 / warm 202; Terra cold 2630 / warm 38; test di monotonicità | **Supportata** |
| H3: i legami mostrano il loro stato | Acqua: 745 pixel verdi (legami vecchi e rilassati) su 3045 gialli; Aria: 3872 gialli / 1598 verdi (legami giovani e stirati) | **Supportata** |
| H4: nessun timer o accesso alla rete | `build.mjs` rifiuta `setTimeout`/`setInterval`; CSP `connect-src 'none'`; nessuna richiesta | **Supportata** |
| H5: il self-test è slegato dal disegno | Il primo giro è **fallito** per un difetto reale del box (D3) | **Supportata (per falsificazione)** |
| H6: prestazioni | N=200: 93–145 ms per secondo simulato (fisica), 30–36 ms per frame (disegno, software) | **Misurata** |
| H7: il giudizio visivo (U1–U3) | Serve l'Owner davanti alla pagina | **Non verificabile qui → PENDING_HUMAN** |

**Confidenza:** High sul contenuto e sulla verifica; **nessuna** confidenza sul giudizio estetico, che non mi compete.

**Verifica browser (protocollo frontend):** la pagina è stata **aperta in un browser reale** (Edge headless con WebGL2 software) e i fotogrammi sono gli screenshot di quella esecuzione: `.swhouse/cycles/evidence-016/frames/page-t{8,14,26,30}.png`. Nessun errore di shader o di console bloccante.

**Type-A NRC:** `lab/`, `src/`, `site/`, `tests/`, `tools/`, `transiti.html` **non toccati** (`git diff --stat` di quei percorsi non contiene file di questo ciclo). Nuovo item `A-025` per `lab3d/` (core + pagina).

**Target di validazione:** L3-1/L3-2 restano VERIFIED; **L3-3** (pagina) passa a **VERIFIED** per contenuto e rendering; **L3-4** (giudizio umano) resta **PENDING_HUMAN** ⇒ la decisione non può essere ACCEPTED pieno (Article 16).

---

## Step 10 — Librarian

[LIBRARIAN]: *inline.*

**Nuove voci**
- `memory/decisions/2026-12-02-cycle-016-lab3d-live-page.md` (ADR).
- `memory/patterns/2026-12-02-cycle-016-verify-render-by-pixels.md`.
- `memory/errors/2026-12-02-cycle-016-overlap-classifier-and-boundary.md` (E-1601: box blu contato come particella ferma; E-1602: soglie di classificazione sovrapposte).

**Aggiornate**
- `memory/knowledge/lab3d-solar-charge-cycle.md`: sezione rendering e costi.
- NRC: riga modulo `lab3d/` estesa alla pagina, **A-025**, changelog.
- Matrice di validazione: L3-3 VERIFIED, L3-4 PENDING_HUMAN.
- `docs/MAP.md`, `docs/lab3d/stato.md` (sezione P2 con i comandi e i numeri).

**Collegamenti:** ciclo 015 (modello e osservatore, condizioni C-1504 a/b), ciclo 003 del vecchio laboratorio (una pagina può essere "presente ma impercettibile"), `knowledge/particle-elements-forces.md` (note di verifica headless).

**Riusabile:** il criterio "verifica il colore **sui pixel**, non a occhio"; la separazione stretta dei canali di colore; il divieto di timer imposto dal build; il pattern `countLit` come prova non falsificabile.

**Close checklist**
- [x] `metrics/summary.yaml`: `total_cycles` 16, voci di memoria aggiornate, data.
- [x] Almeno una voce di memoria.
- [x] Errori del ciclo registrati (E-1601, E-1602).
- [x] Matrice di validazione aggiornata.
- [x] `docs/MAP.md` aggiornato.
- [x] ADR scritto.
- [x] Comandi nuovi riportati in NRC A-025 e in `docs/lab3d/stato.md`.

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 4.** Il Destroyer ha prodotto il risultato più utile del ciclo: il controllo D3 ("un frame vuoto che sembra notturno") ha fatto **fallire** il primo giro di verifica su un difetto reale e non cosmetico, che un'ispezione a occhio non avrebbe trovato.

**Osservazioni:**
- La prova A1 (WebGL2 headless) è costata 5 minuti e ha evitato di scrivere un renderer Canvas 2D inutile. La raccomando come primo passo di ogni ciclo con rendering.
- Gli AC "Should" (fotogrammi di ogni fase) sono stati soddisfatti *gratis*, perché fanno parte dello strumento di verifica. Buono.

---

## Step 12 — Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**

**Motivazione.** Tutti i Must sono soddisfatti con evidenza eseguita: AC-1601 (fase e numeri dall'osservatore congelato sullo stesso engine disegnato), AC-1602 (self-test letto con `--dump-dom`), AC-1603 (**verifica sui pixel**: Fuoco caldo 2545/11, Acqua freddo 1719/202 e verde 745), AC-1604, AC-1605 (con D6: export→import riproduce lo stesso individuo), AC-1606, AC-1607 (CSP senza rete, un solo file), AC-1609. AC-1608 (costo) e AC-1610 (fotogrammi) soddisfatti. Le condizioni C-1504a/b del ciclo 015 sono **chiuse**.

Non è ACCEPTED pieno perché AC-1611 (giudizio visivo dell'Owner e decisione su U1–U3) è **PENDING_HUMAN**: il target L3-4 non è raggiungibile con l'automazione (Article 16).

**Condizioni**
- **C-1601:** l'Owner apre `lab3d/lab3d.html` (doppio clic) e risponde su: (a) l'Aria (U1: gruppi che si muovono insieme o solo particelle veloci?), (b) la durata dell'Acqua (U2), (c) il Fuoco esplosivo (U3), (d) il download del genoma con un clic reale (D-1602). La conferma si registra con il blocco `## Human Verification` su questo ciclo archiviato.
- **C-1602 (P3):** algoritmo genetico nella pagina, fitness costruita su `Observer` congelato + gate di maggioranza per fase, elitismo, crossover, mutazione, archivio delle generazioni, livelli L1→L2.
- **C-1603:** prima di P3, robustezza a N=500–1000 e densità diverse (C-1503 del ciclo 015, ancora aperta); il costo misurato (500 ms/s a N=800) dice che P3 dovrà girare in background e non in pagina.
- **C-1604:** prestazioni nel browser con GPU reale (oggi 30 ms/frame in software).

**Riapertura:** il ciclo 017 (P3) verifica C-1601…C-1604 allo Step 1; la conferma umana su C-1601 chiude L3-4 e promuove questo ciclo ad ACCEPTED.

---
