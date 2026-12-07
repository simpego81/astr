---
cycle: 015
status: closed
opened: 2026-12-02
closed: 2026-12-02
decision: accepted-with-conditions
conditions:
  - C-1501 P2 page + Owner visual judgement (L3-4)
  - C-1502 U1/U2/U3 Air drag, Water length, Fire burst
  - C-1503 robustness at N=500-1000 before P3
  - C-1504 bounded events buffer + grid-based isolated discharge
  - C-1505 observer 704f3459 stays frozen
track: "F — Full (nuovo modulo `lab3d/`, nuovo modello di riferimento, cambio dei requisiti)"
problem: >
  L'Owner adotta i requisiti v2 (`integrazione_requisiti_sistema_emergente_2.md`), che sostituiscono
  GEN_ALGO_req.md e le integrazioni precedenti: sistema di particelle in 3D, insieme minimo di forze
  estendibile, ciclo Fuoco -> Terra -> Aria -> Acqua -> Fuoco che deve emergere (nessun timer), GA nella
  pagina HTML con rendering live e genoma esportabile. Non esiste ancora un modello 3D ne' la prova che il
  ciclo, con le nuove definizioni, possa emergere da forze che non dipendono dal tempo. Questo ciclo
  copre P0 (decisioni, architettura, osservatore) e P1 (prova di esistenza a mano, in Node).
---

# Ciclo 015 — Requisiti v2: modello 3D a carica solare (S3) e prova di esistenza del ciclo

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 015. Lo Step 1 inquadra; non propone soluzioni.

**Track: F.** Nuovo modulo (`lab3d/`), nuovo modello concettuale, e i requisiti di riferimento cambiano: tutti i 12 step.

**Confidence:** High sul framing (decisioni dell'Owner esplicite). Low-Medium sulla fattibilità: nessun ciclo precedente ha mai osservato un ordine di regimi emergere (ciclo 012: 0/8).

### Decisioni dell'Owner (2026-12-02, in chat, registrate qui)
- **D-015-REQ = sì.** `integrazione_requisiti_sistema_emergente_2.md` **sostituisce** `GEN_ALGO_req.md`, `integrazione_requisiti_sistema_emergente.md` e la specifica del ciclo 006 come requisito di riferimento. `lab/` resta **congelato** (nessuna modifica; fonte di riuso).
- **D-015-EARTH = sì.** Terra = particelle **lente e senza legami** (cambio voluto rispetto alla definizione "rete/cluster" precedente).
- **D-015-DRIVE = S3.** Il motore del ciclo è il **Sole che inietta energia**, integrata nell'energia potenziale (carica) di ogni particella; raggiunto un valore, la carica **prevale sulla forza dei legami quando le particelle sono lente**; se sono veloci l'integrazione non raggiunge la soglia. L'Owner chiede se ciò implichi che **legami e velocità influiscano sull'energia potenziale** — domanda da trattare nello Step 3.
- **D-015-VIEW = un individuo alla volta, tempo accelerato** (P2/P3, non in questo ciclo).
- **D-015-OPEN = sì**, aprire il ciclo 015.

### Problem statement
1. Con le definizioni v2 (Fuoco = veloce, slegato; Terra = lento, slegato, dopo il Fuoco; Aria = legato e trascinato velocemente; Acqua = legato, lento, perturbazioni a cascata) non si sa se esista un insieme di forze **indipendenti dal tempo** che produca il ciclo **in maggioranza** e **in modo ricorrente**.
2. Manca un **osservatore** che riconosca le quattro situazioni solo dallo stato (non dai parametri) e misuri ordine e ricorrenza: è prerequisito di qualunque fitness.
3. Manca il nucleo 3D (simulazione pura, eseguibile in Node e nel browser).

### Why now
L'Owner ha cambiato requisiti e strategia; il GA nella pagina (P3) è inutile se il ciclo non esiste (pattern `probe-existence-before-optimising`, ciclo 012).

### Scope
**In:** (i) registrazione delle decisioni; (ii) modello S3 e mappatura planetaria minima (L1+L2); (iii) nucleo 3D puro `lab3d/src/sim/`; (iv) osservatore congelato prima della taratura; (v) prova di esistenza **a mano** su seed di taratura, verificata su seed **riservati**, con controlli negativi; (vi) test Node.
**Out:** pagina HTML e rendering WebGL (P2); GA (P3); modifiche a `lab/`, `src/`, `site/`, `transiti.html`; livello L3 dei geni (Giove, Sole-coerenza, eterogeneità).

**Complexity estimate:** High. **Rationale:** modello nuovo e il risultato (esistenza) è incerto.

### Context check
- **Memory consultata:** `decisions/2026-12-01-cycle-012-planetary-engine-and-negative-existence-result.md` (ordine 0/8), `decisions/2026-12-02-cycle-014-core-redesign.md` (collasso da attrazione di coppia a lungo raggio), `knowledge/particle-elements-forces.md` (stabilità Euler, vincolo kAtt<0,6 kRep), `patterns/…-probe-existence-before-optimising.md`, `patterns/…-freeze-observer-before-tuning.md`, `patterns/…-hierarchical-fitness-phase-floors.md`.
- **Validation matrix:** nessun target di deploy; il deliverable di questo ciclo è codice Node (nessuna pagina). Matrice da aggiornare con il modulo `lab3d/` solo come target di test.
- **NRC H-item check:** file che il ciclo cambierà: `lab3d/**` (nuovo), `.swhouse/**`, `docs/**`. Moduli NRC: `transiti.html`, `src/`, `vendor/`, `tests/`, `tools/`, `site/`, `lab/` — **nessuno toccato** ⇒ nessun module trigger. Age trigger: H-001…H-011 sono oltre 5 cicli ma **sospesi** per D-013-HSUSP ⇒ chiusura ammessa al massimo ACCEPTED WITH CONDITIONS.
- **Cognitive diversity note:** single-model e single-session; Steps 4–6 inline (dichiarato in ciascuno). Va valutato dopo lo Step 6.

### Prossimo passo
Step 2 — Product Owner.

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium. **Assumptions:** l'Owner accetta un esito negativo misurato; "maggior parte" = più del 50% delle particelle.

**Value.** *Chi:* l'Owner (vuole vedere il ciclo emergere) e il GA futuro (P3). *Valore:* sapere, con evidenza, se il modello S3 produce il ciclo; avere un osservatore congelato che diventi la fitness. *Costo del non farlo:* un GA in pagina che ottimizza un modello incapace (già successo: ciclo 010, 012).

### Acceptance criteria — contenuto
| ID | Criterio (binario, osservabile) | Priorità |
|---|---|---|
| AC-1501 | **Nessun timer.** Il nucleo non legge il tempo per calcolare forze/carica: un test mostra che una traiettoria è identica con l'orologio traslato di un valore arbitrario. | Must |
| AC-1502 | **Osservatore congelato.** Soglie fisse in una CONFIG con hash, registrato **prima** della taratura; l'osservatore non legge il genoma. Test su sequenze sintetiche: positivo (ciclo F→T→A→W→F conta 1), negativi (ordine inverso, sequenze casuali → 0 cicli). | Must |
| AC-1503 | **Esistenza.** Esiste un genoma con ≥ **2 cicli completi** F→T→A→W→F (ciascuna fase con maggioranza > 50% per almeno la durata minima) in 60 s simulati su **3/3** seed di taratura **e** ≥ 2/3 seed riservati non usati per sceglierlo. **Oppure** esito negativo documentato con i tentativi. | Must |
| AC-1504 | **Causalità del Sole (controllo negativo).** Con `σ = 0` (Sole spento) lo stesso genoma **non** completa cicli. | Must |
| AC-1505 | **Cascata in Acqua** misurata: frazione di scariche avvenute entro una finestra breve dopo la scarica di un vicino legato; riportata (target informativo, non gate). | Should |
| AC-1506 | **Nessuna scorciatoia:** nessun NaN, nessuna particella fuori dal box, contatore di clamp di velocità riportato e ≈ 0. | Must |
| AC-1507 | **Test Node** verdi; `lab/` non modificato (`git diff --stat lab/` vuoto). | Must |
| AC-1508 | **Costo** misurato: ms per secondo simulato a N=200 (base per stimare P2/P3). | Should |

**Resa visiva:** fuori scope (P2). Nessun criterio visivo in questo ciclo.

**UX Coherence Check:** nessun input utente in questo ciclo (solo CLI di sviluppo): non applicabile.

---

## Step 3 — Architect

[ARCHITECT]: *inline.*

**Confidence:** Medium sulla struttura; Low sull'esito fisico.
**Assumptions:** massa unitaria; unità di lunghezza = diametro di repulsione `r0 = 1`; box cubico chiuso a pareti riflettenti; N = 200 in P1.

### Correzione della proposta in chat (prima di progettare)
Nella mia proposta all'Owner il ciclo era "un giro attorno al piano velocità–legami, area con segno". **È sbagliato.** Con `s` = frazione veloce e `b` = frazione legata: F=(1,0) → T=(0,0) → A=(1,1) → W=(0,1) → F. `b` fa **un** periodo, `s` ne fa **due**: la traiettoria è una **figura a otto** (Lissajous 1:2) e l'area con segno si annulla. La fitness userà quindi un **automa di sequenza** sui quadranti, non l'area.

### Risposta alla domanda dell'Owner (D-015-DRIVE): legami e velocità influiscono sull'energia potenziale?
Sì, e l'effetto si può scrivere in forma minima. Indico con `q_i` la carica (energia potenziale interna) della particella `i`:

`dq_i/dt = σ · (1 − v_i²/v_S²) · B_i`, con `q_i ≥ 0` e `B_i = 1` se la particella è legata, `B_i = σ_free ∈ [0,1]` se è libera.

- **Velocità:** sotto `v_S` la carica cresce; sopra `v_S` il termine è **negativo** e la carica si **scarica**. Così "se è veloce l'integrazione non raggiunge la soglia", e in più ogni Fuoco **azzera** le cariche, il che sincronizza la popolazione.
- **Legami:** `σ_free` dice quanto carica una particella libera. Vale 1 se il legame non conta e < 1 se è il legame a "raccogliere" l'energia solare. Il GA sceglie il valore: è un gene L2 con valore neutro 1.
- **Prevaricazione:** quando `q_i ≥ q_th` (Luna) la particella si **scarica**:
  - rompe i suoi legami;
  - cede l'energia `η·q_i` (Marte) come impulsi repulsivi a coppie verso i vicini legati, o verso i vicini entro `r_kick` se non ha legami. La quantità di moto di coppia si conserva;
  - trasferisce `μ·q_i` di carica ai vicini legati (Mercurio, la cascata);
  - porta `q_i` a 0.

### Decomposizione
| Componente | Responsabilità | File |
|---|---|---|
| RNG | Generatore deterministico con seed | `lab3d/src/sim/rng.js` |
| Genoma | Schema a livelli (L1/L2), intervalli, valori neutri, validazione, estrazione casuale, esportazione e importazione JSON | `lab3d/src/sim/genome.js` |
| Motore | Stato 3D, forze, legami, carica, scarica, integratore semi-implicito; **nessuna lettura del tempo** | `lab3d/src/sim/engine.js` |
| Osservatore | CONFIG congelata con hash, classificazione per particella, etichetta di maggioranza, automa F→T→A→W→F, cascata | `lab3d/src/sim/observer.js` |
| Strumenti | Prova a mano, congelamento, costo | `lab3d/tools/*.mjs` |
| Test | Suite Node | `lab3d/tests/core.test.mjs` |

Gli script sono classici e condividono `globalThis.L3`, come `lab/`. Lo stesso codice si potrà poi includere nella pagina (P2) senza modifiche.

### Genoma
| Livello | Pianeta | Gene | Ruolo | Neutro |
|---|---|---|---|---|
| L1 | Sole | `sigma`, `vS` | Iniezione di carica, velocità di taglio | — |
| L1 | Luna | `qTh` | Soglia di scarica | — |
| L1 | Marte | `kRep`, `eta` | Repulsione di contatto, energia della scarica | — |
| L1 | Venere | `kBond`, `rForm`, `vCap` | Molla di legame, distanza e velocità relativa di cattura | — |
| L1 | Saturno | `gamma` | Attrito | — |
| L2 | Mercurio | `mu` | Trasferimento di carica ai vicini legati | 0 |
| L2 | Saturno | `cBond` | Smorzamento lungo il legame | 0 |
| L2 | Venere | `valence`, `sBreak` | Massimo numero di legami, rottura per deformazione | 12, 10 |
| L2 | Sole | `sunFree` | Carica delle particelle libere | 1 |

**Nessuna attrazione di coppia a lungo raggio.** L'attrazione esiste solo tramite legami creati per cattura. Il ciclo 014 ha mostrato che l'attrazione di coppia a lungo raggio fa collassare la rete.

### Osservatore (congelato prima della taratura)
- La particella è **veloce** se `|v| > v_T = 1,0` (fisso, in diametri al secondo); è **legata** se ha grado ≥ 1.
- Quattro quadranti: F = veloce e libera, T = lenta e libera, A = veloce e legata, W = lenta e legata.
- L'etichetta del campione è il quadrante con più del 50% delle particelle, altrimenti `none`.
- Si campiona ogni 0,1 s. Una "permanenza" vale solo se dura ≥ 0,3 s.
- **Ciclo completo:** nella sequenza compressa delle permanenze compare `F,T,A,W,F` consecutiva. La F finale fa da F iniziale del ciclo successivo.
- **Progresso** (guida continua per il futuro GA): il numero di transizioni corrette consecutive.
- **Cascata:** la frazione di scariche che avvengono entro 0,2 s dalla scarica di un vicino legato.

### Approccio A — Oscillatore di rilassamento locale S3 (sopra)
**Trade-off:** pochi geni (9 in L1, 14 con L2). Tutte le transizioni dipendono dallo stato. Rischio: la maggioranza potrebbe non sincronizzarsi.

### Approccio B — Iniezione solare globale con isteresi
Il Sole inietta quando l'energia cinetica **totale** è bassa. **Trade-off:** la sincronizzazione è garantita, ma è un regista globale (il Sole legge lo stato di tutto il sistema). Contraddice lo spirito di "emergere dalle interazioni".

### Raccomandazione
**A.** Se A non sincronizza la maggioranza, B resta il ripiego da sottoporre all'Owner, non un default.

---

## Step 4 — Explorer

[EXPLORER]: *inline* (single-session, nessun subagente).

**Confidence:** Medium.

1. **Mezzo eccitabile (FitzHugh–Nagumo per particella).** Due variabili interne per particella, eccitazione e recupero, accoppiate ai vicini legati. Il ciclo è un'onda che si propaga. *Diverso da A:* il refrattario è esplicito, non dovuto alla velocità. *Pro:* sincronizzazione nota. *Contro:* 2 geni in più e una dinamica interna "astratta" poco legata alle forze.
2. **Energia immagazzinata nei legami (sfida A).** Il Sole non carica la particella ma **accorcia la lunghezza di riposo** dei legami delle particelle lente. La tensione elastica cresce finché i legami non cedono (in buckling o rottura) e restituiscono energia meccanica. *Pro:* "la carica prevale sui legami" diventa letterale, senza un serbatoio astratto. *Contro:* la Terra non ha legami, quindi non può caricarsi: va verificato che non serva.
3. **Primo principio diverso: termodinamica a due bagni.** Le particelle legate hanno un bagno freddo (attrito alto), le libere uno caldo (rumore). Il ciclo nasce dall'isteresi della transizione gas–liquido sotto un forzante costante. *Pro:* fisica "standard". *Contro:* il rumore termico non è un'energia "solare" accumulata, e senza un serbatoio l'isteresi da sola non oscilla (serve un ritardo).
4. **Popolazione eterogenea come orologio (sfida la sincronia).** Niente cascata, ma soglie `q_th` distribuite: la maggioranza si ottiene per sovrapposizione statistica. *Contro:* sincronia per caso; poco robusta.

**Da portare avanti:** 2 come **variante L2** (si può aggiungere ad A come gene `rest shrink`, valore neutro 0), se A fallisce sulla causalità dei legami.

---

## Step 5 — Critic

[CRITIC]: *inline.*

**Confidence:** Medium.

| # | Approccio | Debolezza | Severità | Mitigazione |
|---|---|---|---|---|
| C1 | A | **Ordine non garantito.** Se `q_th/σ` è minore del tempo di incontro in Terra, le particelle libere scaricano prima di legarsi e il ciclo diventa F→T→F. | High | Il gene `sunFree` e il rapporto dei tempi; la prova misura la sequenza, non la assume |
| C2 | A | **Aria troppo breve.** Lo scatto della molla dura ~1/ω (frazione di secondo). Con la permanenza minima di 0,3 s l'Aria può non essere mai registrata. | High | `vCap` e `rForm` grandi rendono l'aggancio più energetico; `gamma` piccolo lo fa durare. Se non basta: la cascata di legami successivi (cluster che si fondono) |
| C3 | A | **Soglia v_T assoluta.** Il genoma può spostare la scala delle velocità; l'osservatore resta fisso. | Medium | Voluto: congelare l'osservatore. La scala del genoma è limitata dagli intervalli |
| C4 | A | **Collasso dei legami.** Molti legami a riposo 1 con valenza alta danno un grumo denso (rattle). | Medium | `valence` e repulsione; si riporta la distanza minima |
| C5 | A | **Pareti.** La riflessione introduce energia o quantità di moto non conservate. | Low | Dichiarato; il Sole è comunque una sorgente |
| C6 | A | **Integratore.** Con `kBond` alto e `dt` = 1/240, si ha instabilità se `ω·dt > 2`. | Medium | `validate` impone `sqrt(2·kBond)·dt < 1` (margine) |
| C7 | B | Regista mascherato; non rispetta lo spirito dei requisiti | Inaccettabile come default | Solo come ripiego per decisione dell'Owner |
| C8 | 1, 4 | 1: geni astratti. 4: sincronia fragile | Medium | Non scelti |

**Ranking per rischio (alto → basso):** B (viola il principio), 4, 3, A, 2-come-variante.
**Inaccettabili:** B come default.
**UX Q3/Q5:** nessuna UI in questo ciclo. Q5 (un input sbagliato che produce silenziosamente un output sbagliato) vale per l'**importazione del genoma**: `validate` rifiuta geni sconosciuti o fuori intervallo, con errore esplicito.

---

## Step 6 — Destroyer

[DESTROYER]: *inline.*

**Confidence:** Medium. Il vero avversario è il **futuro GA**: cerca qualunque scorciatoia per contare cicli.

| # | Attacco | Esito con il progetto attuale | Contromisura |
|---|---|---|---|
| D1 | **Sfarfallio dell'etichetta.** Una popolazione vicina al 50% oscilla F/T/A/W campione per campione e "fa cicli" per rumore. | Possibile | Permanenza minima di 0,3 s; controllo negativo con traiettorie a caso (l'osservatore deve dare 0 cicli). Test con una sequenza sintetica rumorosa |
| D2 | **Timer nascosto.** Un gene che usa `t` | Impossibile per costruzione: `step()` non riceve `t` | AC-1501: traiettoria invariata traslando il contatore |
| D3 | **Sole che non serve.** Il ciclo nasce dall'energia di riflessione alle pareti o da un errore dell'integratore | Possibile | AC-1504: con `σ = 0` zero cicli |
| D4 | **Fuoco di pochi.** Il 51% "veloci e liberi" composto da particelle che rimbalzano tra le pareti | Coperto dalla maggioranza | Si riporta la frazione veloce massima per seed |
| D5 | **Seed fortunato** (cicli 010 e 012) | Rischio reale | Seed di taratura {1,2,3} e **riservati {101,202,303}** fissati qui, prima di tarare |
| D6 | **Genoma importato malevolo** (NaN, `Infinity`, chiavi extra) | `validate` | Test negativo |
| D7 | **Esplosione numerica** (velocità infinita), che "fa Fuoco" | Possibile | Clamp a `VMAX` **contato**; NaN ⇒ esito invalido |

**Verdetto:** A sopravvive a un avversario motivato **solo** con D1, D3 e D5 implementati e messi a test. Sono obbligatori per lo Step 7.

### Nota di diversità cognitiva (Step 1, applicata ora)
- Lo Step 4 ha aggiunto il meccanismo "energia nei legami" (2), assente in A.
- Lo Step 5 ha individuato la durata dell'Aria (C2), non vista dall'Architect.
- Lo Step 6 ha introdotto il controllo negativo sull'osservatore (D1) e la causalità del Sole (D3).
- Lo Step 3 ha corretto un errore della proposta iniziale (l'area con segno).

Nessuno step si limita a riformulare il precedente; non serve rieseguirne nessuno.

---

## Avanzamento 1 — congelamento dell'osservatore e prima sonda (prima della taratura)

[COORDINATOR]:
- **Osservatore congelato:** `lab3d/src/sim/observer.js` CONFIG `{vT:1.0, majority:0.5, sampleEvery:0.1, minDwell:0.3, cascadeWindow:0.2}`, **configHash `704f3459`**. Da qui in poi la CONFIG non si tocca.
- **Seed:** taratura `{1,2,3}`, riservati `{101,202,303}`. I riservati non vengono usati finché non c'è un candidato.
- **Prima sonda** (genoma predefinito, seed 1, 30 s): sequenza `F→A→W`, 0 cicli. La **Terra viene saltata** (la cattura avviene appena le particelle rallentano). L'**Acqua non si riaccende**: le cariche iniziali casuali e `mu = 0` producono 96 scariche sparse, senza cascata. Costo: 66 ms per secondo simulato, N = 200. Questo conferma C1/C2 dello Step 5, ed è il punto di partenza della taratura a mano.

---

## Avanzamento 2 — taratura a mano (solo seed 1,2,3) e modifiche al modello

[COORDINATOR]: Ogni modifica al modello è registrata. L'osservatore resta `704f3459` (non toccato).

| Tentativo | Modifica | Esito (seed 1, 30–40 s) |
|---|---|---|
| T1 | Predefiniti | `F A W`: Terra saltata, Acqua bloccata |
| T2 | Attrazione debole `kAtt`/`rAtt` tra particelle non legate (nuovo gene L1 di Venere), `mu = 0,5` | `A W A`: Aria ↔ Acqua, il Fuoco non torna (le scariche sono continue e sparse) |
| T3 | **Gate di carica `qBond`**: Venere (attrazione e cattura) agisce solo tra particelle con `q ≥ qBond·qTh`. Cariche iniziali a 0 (lo stato iniziale è un Fuoco appena scaricato) | `F T W`: la Terra compare (dopo il Fuoco), ma la condensazione è lenta e i legami freddi non scaricano mai insieme |
| T4 | **Gene `drain`** (Sole): peso della parte negativa del tasso di carica. Con `drain = 0`, durante l'Aria la carica non si svuota | **`F T A W F T A`**: primo ciclo completo |
| T5 | Su 3 seed, 60 s | 1 / 1 / 2 cicli; la cascata misura **0,89–0,91** |
| T6 | `cBond` (smorzamento del legame, L2) = 1 | **3 / 4 / 4 cicli**, `FTAWFTAWFTAWFTAWF` |
| T6b | `cBond` = 3 | 3 / 3 / 2 (peggio) |

**Correzione dello strumento (non dell'osservatore):** la misura della cascata nel motore registrava l'evento sbagliato (l'ultima scarica del vicino invece del colpo ricevuto). Corretta a T5. È solo osservazione: non cambia la dinamica.

**Risposta alla domanda dell'Owner, ora con evidenza:** sì, legami e velocità devono influire sulla carica, ma in un modo preciso:
- la **velocità** decide **quando** si carica (sotto `vS`), mentre **non** deve scaricare (`drain = 0`, altrimenti l'Aria la azzera e il ciclo si blocca);
- la **carica** decide **quando** possono nascere i legami (`qBond`). È questo che crea la Terra: dopo il Fuoco le particelle sono lente ma ancora "scariche", quindi Venere non agisce.

Il nesso legame → carica (`sunFree`) **non è servito** (valore neutro 1).

**Candidato fissato prima dei seed riservati (C-15A):**
`sigma=1, vS=0.8, drain=0, qTh=4, qBond=0.4, kRep=50, eta=3, kBond=30, rForm=1.5, vCap=5, kAtt=1, rAtt=3, gamma=0.5, mu=0.8, cBond=1, valence=12, sBreak=10, sunFree=1`; N = 200, box 12, dt = 1/240, 60 s.

---

## Step 7 — Builder

[BUILDER]: *inline.*

**Confidence:** Medium-High sull'esistenza (9/9 seed). Medium sulla qualità "visiva" dell'Aria (vedi U1).

### Consegnato (`lab3d/`, nuovo; `lab/` non toccato)
| File | Contenuto |
|---|---|
| `lab3d/src/sim/rng.js` | Generatore deterministico (stesso hash di `lab/`) |
| `lab3d/src/sim/genome.js` | 17 geni (L1 = 13, L2 = 5 con valore neutro), `validate` severa, `random(seed, idx, level)`, export/import JSON `lab3d-genome/1`, preset `C15B` |
| `lab3d/src/sim/engine.js` | Motore 3D, griglia spaziale, forze, legami, carica solare, scarica; nessuna lettura del tempo |
| `lab3d/src/sim/observer.js` | Osservatore congelato `704f3459` |
| `lab3d/tests/load.mjs`, `lab3d/tests/core.test.mjs` | Caricatore e suite: **33/0** |
| `lab3d/tools/probe.mjs` | Prova a mano da CLI: `node lab3d/tools/probe.mjs --seeds 1,2,3 --t 60 gene=valore ...` |

### Il modello che emerge (S3, versione finale del ciclo)
| Pianeta | Meccanismo | Fase che produce |
|---|---|---|
| **Sole** | Carica `q` cresce con `σ(1 − v²/vS²)` se la particella è lenta; non si scarica per la velocità (`drain = 0`) | Fa ripartire il ciclo |
| **Venere** | Attrazione debole e cattura dei legami **solo tra particelle cariche** (`q ≥ qBond·qTh`) | **Terra** (lente ma scariche, quindi nessun legame) → **Aria** (cariche: si attraggono, cadono nella buca e vengono trascinate) |
| **Saturno** | Attrito e smorzamento del legame | **Acqua** (la rete si calma) |
| **Luna** | Soglia `qTh` | Innesca la scarica |
| **Marte** | La scarica rompe i legami e cede `η·q` come impulsi di coppia | **Fuoco** |
| **Mercurio** | Il 80% della carica passa ai vicini legati | **Cascata**: sincronizza la maggioranza |

### Risposta a Critic e Destroyer
| Finding | Esito |
|---|---|
| C1 (ordine non garantito) | Risolto dal gate `qBond`: la Terra è sempre presente (9/9) |
| C2 (Aria breve) | Aria osservata in tutti i cicli. Vedi U1 per la qualità |
| C3 (v_T fisso) | Mantenuto, è voluto |
| C4 (collasso dei legami) | Con `kRep = 50` le particelle si compenetravano (fino a 2 coppie a distanza < 0,5 per particella). **C-15B: `kRep = 200`** → ≤ 0,07 |
| C5 (pareti) | Dichiarato: la scarica di una particella isolata non conserva la quantità di moto |
| C6 (stabilità) | `kRep = 200`: `ω·dt = √200/240 = 0,06`, nessun NaN, clamp 0–2 per 60 s |
| D1 (sfarfallio) | Test con permanenze mescolate: 0,1 cicli contro 2 reali |
| D2 (timer) | Test AC-1501: traiettoria identica con contatore traslato di 987 654 321 |
| D3 (Sole superfluo) | `σ = 0` → 0 cicli su 9 seed |
| D5 (seed fortunato) | Riservati 3/3, seed **nuovi** 404/505/606 3/3 |
| D6 (genoma malevolo) | `validate`: 6 test negativi |
| D7 (esplosione) | Clamp contati: ≤ 2 |

### Self-Test Log
```
Component: lab3d core (genome, engine, observer)
Test method: node lab3d/tests/core.test.mjs
Actual output: "--- lab3d core: 33 PASS / 0 FAIL ---" (evidence-015/core.test.out.txt)
Expected output: 0 FAIL
Result: PASS

Component: existence proof C-15B
Test method: node lab3d/tools/probe.mjs --seeds 1,2,3,101,202,303,404,505,606 --t 60 <C-15B>
Actual output: cycles 3,3,3,4,3,4,3,4,3; casc 0.93-0.95; nan 0; clamps 0-2 (evidence-015/c15b-9seeds.out.txt)
Expected output: >= 2 cycles on 3/3 tuning and >= 2/3 reserved
Result: PASS

Component: ablations
Test method: probe with sigma=0 / mu=0 / drain=1 / qBond=0 (evidence-015/ablation-*.out.txt, c15b-*-fresh)
Actual output: 0 cycles in every case on 6 seeds (mu=0: one seed with 1 cycle, seed 101 on C-15A)
Expected output: each mechanism necessary
Result: PASS (mu=0 "necessary" on 8/9, not 9/9 — stated)

Component: lab/ untouched
Test method: git diff --stat -- lab/
Actual output: empty
Result: PASS
```

### Problemi non risolti (dichiarati)
- **U1 — L'Aria è "trascinata", ma non come gruppi coerenti.** Nel campione Aria, l'energia cinetica del moto d'insieme dei cluster è il 18–20% del totale (in Acqua il 69–87%). Le particelle si muovono velocemente **dentro** i cluster che si formano (si sta condensando), non come cluster interi che viaggiano. È coerente con la definizione v2 ("trascinate in giro per soddisfare la forza di attrazione"), ma va giudicato a occhio in P2 (`evidence-015/air-drag-probe.out.txt`, misurato su C-15A).
- **U2 — L'Acqua dura poco** (circa 1–3 s contro 5–10 s di Aria) e la rete è densa (grado medio ~10). È un obiettivo da affidare al GA.
- **U3 — Il ciclo è quasi sincrono e "esplosivo":** l'energia cinetica media nel Fuoco arriva a 50–110 contro ~1 nelle altre fasi. Visivamente sarà un flash; può essere un pregio o un difetto (giudizio dell'Owner).

---

## Step 8 — Optimizer

[OPTIMIZER]: *inline.*

- **Rimosso:** una riga duplicata del calcolo della cella della griglia (era codice morto). Nessun altro elemento superfluo: ogni gene L1 è stato necessario in almeno un'ablazione (`sigma`, `drain`, `qBond`, `mu`), oppure fisicamente (`kRep`, `kBond`, `gamma`).
- **Da tenere d'occhio in P2:**
  - (a) `engine.events` cresce senza limite. In pagina, con il tempo accelerato, serve un buffer circolare o un contatore.
  - (b) La scarica di una particella senza legami cerca i vicini con un ciclo O(N). È raro (le scariche avvengono quasi sempre da legate), ma in P2 va riscritta usando la griglia.
  - (c) `Engine.kinetic()` non è usata dai test: utile alla pagina, si tiene.
- **Costo:** 80–210 ms per secondo simulato con N = 200 in Node. È dominato dalle fasi Aria e Acqua (grado ~10). Un ciclo dura ~15 s simulati, quindi un individuo da 60 s costa 5–12 s. Accettabile per "un individuo alla volta, tempo accelerato" (D-015-VIEW): circa 5–10× il tempo reale a N = 200. Una popolazione di 16 individui richiede ~2–3 minuti per generazione in background.
- **Nessuna modifica** alla soluzione del Builder oltre (a)–(b), rimandati a P2.

---

## Step 9 — Scientist

[SCIENTIST]: *inline* (single-session; uso gli stessi output del Builder, ma ho eseguito io le misure aggiuntive di overlap e di moto d'insieme dei cluster).

**Metodo:** esperimento con osservatore congelato, seed di taratura, riservati e **nuovi**, più ablazioni.

| Ipotesi | Evidenza | Esito |
|---|---|---|
| H1: il ciclo F→T→A→W→F emerge in maggioranza | 9/9 seed con 3–4 cicli in 60 s; le maggioranze di picco per fase sono F ≥ 0,99, T ≥ 0,97, A ≥ 0,79, W ≥ 0,82 | **Supportata** |
| H2: l'ordine non è un artefatto dell'osservatore | Permanenze mescolate: 0,1 cicli contro 2 | **Supportata** |
| H3: il Sole è la causa (S3) | `σ = 0` → 0/9 | **Supportata** |
| H4: la cascata è necessaria alla sincronia | `μ = 0` → 0 cicli su 8 seed su 9 (C-15A 101: 1 ciclo) | **Supportata, con un'eccezione** |
| H5: la velocità non deve scaricare la carica | `drain = 1` → 0/6 (si blocca in F-T-W) | **Supportata** |
| H6: la Terra nasce dal gate di carica | `qBond = 0` → `AWAW…`, mai T né F | **Supportata** |
| H7: nessun timer | Test AC-1501 | **Supportata** (per costruzione e per test) |
| H8: l'Aria è "trascinata come gruppo" | 18–20% di energia d'insieme | **Non supportata in senso forte** (U1) |

**Confidenza:** Medium-High. L'esistenza è robusta su 9 seed, ma vale per **un solo** genoma tarato a mano, N = 200, box 12. Non è stata provata la scala (N più grande, densità diversa).

**Ipotesi aperte:** H8; la robustezza a N = 500–1000; il giudizio visivo (P2). **Verifica browser:** non applicabile (nessuna pagina in questo ciclo).

**NRC:** il ciclo non ha toccato moduli NRC. File creati o modificati dal ciclo: `lab3d/**`, `.swhouse/**`, `docs/**`. `git diff --stat -- lab/` è vuoto. In `src/`, `tools/`, `tests/` e `transiti.html` ci sono modifiche non committate **preesistenti** a questa sessione: non sono state toccate. Il Type-A non è richiesto. Nuovo item A-024 per `lab3d/`.

---

## Step 10 — Librarian

[LIBRARIAN]: *inline.*

**Nuove voci**
- `memory/decisions/2026-12-02-cycle-015-lab3d-solar-charge-model.md`: ADR con le decisioni dell'Owner D-015-*.
- `memory/patterns/2026-12-02-cycle-015-gate-before-force.md`.
- `memory/knowledge/lab3d-solar-charge-cycle.md`.
- `memory/errors/2026-12-02-cycle-015-session-notes.md`: E-1501 (fitness ad area), E-1502 (misura della cascata), E-1503 (ambiente).

**Aggiornate**
- NRC: riga del modulo `lab3d/`, **A-024**, changelog.
- Matrice di validazione: target L3-1…L3-4.
- `docs/MAP.md`: requisiti v2 come documento corrente, v1 marcato superato, `lab3d/`, `docs/lab3d/stato.md`, `evidence-015/`, voci di memoria.
- Nuovo `docs/lab3d/stato.md`: stato in linguaggio semplice.

**Collegamenti:** ciclo 012 (esistenza negativa sul vecchio modello 2D), ciclo 014 (collasso da attrazione a lungo raggio, da cui la scelta "nessuna attrazione permanente"), pattern 008 (osservatore congelato) e 012 (esistenza prima del GA), applicati entrambi.

**Riusabile:** il gate di stato, l'osservatore a quadranti con automa e l'avvertenza sulla figura a otto, il preset C15B come seme del GA.

**Close checklist**
- [x] `metrics/summary.yaml`: `total_cycles` 15, voci di memoria aggiornate (16/11/18/3), data.
- [x] Almeno una voce di memoria.
- [x] Errori del ciclo registrati (E-1501…E-1503).
- [x] Matrice di validazione aggiornata (nuovi target L3); `last_updated` entro 10 cicli.
- [x] `docs/MAP.md` aggiornato.
- [x] Documenti di architettura: nessuno esistente per `lab3d/` (la mancanza è già nella MAP; l'architettura è in questo ciclo e nell'ADR).
- [x] ADR scritto.
- [x] Comandi nuovi riportati in NRC A-024 e nella MAP.

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 4.** Lo Step 3 ha intercettato un errore di metrica già promesso all'Owner (la figura a otto) prima di scrivere codice. Il Destroyer ha imposto tre controlli (D1, D3, D5) che rendono il risultato positivo credibile, e non un'altra taratura fortunata come nel ciclo 010.

**Osservazioni:**
- La taratura a mano (Avanzamento 2) ha cambiato il **modello** (3 geni nuovi: `kAtt`/`rAtt`, `qBond`, `drain`) dopo la Critica. Ogni cambio è registrato e ha la sua ablazione, ma formalmente i nuovi meccanismi non sono passati per Critic/Destroyer.
- **Proposta:** quando la prova di esistenza modifica il modello, aggiungere una mini-sezione "Critic sui meccanismi aggiunti" prima del Builder. Non la adotto come proposta Art. 11: è una sola occorrenza.

---

## Step 12 — Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**

**Motivazione.** AC-1501, 1502, 1503, 1504, 1506 e 1507 (tutti i Must) sono soddisfatti con evidenza eseguita:
- 9/9 seed, di cui 3 riservati e 3 nuovi fissati dopo il candidato;
- ablazioni che spengono il ciclo;
- osservatore congelato prima della taratura;
- 33/0 test.

Anche gli Should AC-1505 (cascata 0,93–0,95) e AC-1508 (costo misurato) sono soddisfatti. L'esito risponde alla domanda centrale del ciclo, "esiste un insieme di forze indipendenti dal tempo che produce il ciclo in maggioranza?", con un **sì** per questo genoma e questa scala.

Non è ACCEPTED pieno perché:
- il giudizio visivo dell'Owner (L3-4) è possibile solo dopo P2;
- la qualità dell'Aria (U1) non è dimostrata in senso forte;
- le sessioni H storiche restano sospese (D-013-HSUSP).

**Condizioni**
- **C-1501:** P2 (pagina 3D, un individuo, tempo accelerato) come prossimo ciclo; il giudizio visivo dell'Owner chiude L3-4.
- **C-1502:** U1/U2/U3 (Aria come gruppi, Acqua breve, Fuoco esplosivo) sono obiettivi della fitness o del GA in P3, oppure accettati dall'Owner dopo averli visti.
- **C-1503:** la robustezza a N = 500–1000 e a densità diverse va misurata prima di P3.
- **C-1504:** in P2, buffer limitato per `engine.events` e scarica isolata via griglia (Optimizer a, b).
- **C-1505:** l'osservatore `704f3459` resta congelato. Una modifica richiede un nuovo ciclo e nuovi seed riservati.

**Riapertura:** il ciclo 016 (P2) eredita C-1501…C-1505 e li verifica allo Step 1.

---
