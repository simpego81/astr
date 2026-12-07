---
cycle: 014
status: closed
opened: 2026-12-01
closed: 2026-12-02
decision: accepted-with-conditions
conditions:
  - C-1401 costo energetico del nucleo (misurare il candidato meno rigido su V0.4 constant)
  - C-1402 ledger planetario (C4 del 013)
  - C-1403 params.validate e exclK (Critic A3)
  - C-1404 Terra/Acqua 0/3 e ordine 0/8 (C5 del 013)
  - C-1405 relations R1/R4 (C6 del 013)
  - C-1406 nota di deviazione del freeze V2.5
  - C-1407 errore RNG (C8 del 013)
  - C-1408 cicli 006-012 stale (C9 del 013)
  - C-1409 GA fermo fino a decisione Owner (C2 del 013 tecnicamente soddisfatta)
  - C-1410 sessioni umane sospese (D-013-HSUSP)
track: "M — Standard (Destroyer incluso: scorciatoie di metrica e soglie da non allentare)"
problem: >
  Condizione C1 del ciclo 013. Con il segno della coppia corretto la rete collassa: sim.test.mjs ha 3
  test rossi attesi (meanNN 0,197 contro >= 0,60; overlap max 95,4% contro < 45%; pinning 10,4% contro
  < 5%), la pagina ha overlap 0,94. Le soglie NON si allentano. Un solo seed e una sola famiglia di
  prove (kAtt, EXCL_CORE) sono stati esplorati. Obiettivo: riportare le tre metriche dentro soglia con la
  fisica corretta, o dimostrare che non si può con questo nucleo.
---

# Ciclo 014 — Ridisegno del nucleo con il segno corretto (C1 del ciclo 013)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 014. Lo Step 1 inquadra; non propone soluzioni.

**Track: M.** Il perimetro è una taratura/ridisegno di un nucleo di coppia con metriche già definite; il Destroyer
resta perché il modo più facile di «chiudere» è allentare i test o ottenere le metriche con una scorciatoia.

**Confidence:** High sul framing. Medium sulla fattibilità: due famiglie di prove del ciclo 013 (solo `kAtt`; `EXCL_CORE` 2 e 6) non
hanno chiuso, su un seed.

### Stato di partenza (verificato in sessione)
- Nessun ciclo aperto, `total_cycles` = 13; `engine.js` SHA `07F8624F…` = baseline del ciclo 013.
- Suite: `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0`, `planets 21/0`; **`sim 24/3`**.
- `PE.Engine.setDt/getDt` esistono; le suite sono `dt`-aware. Il default è `1/240` (decisione dell'Owner, ciclo 010, V0.4).
- Hash legacy/dist: baseline in `evidence-013/hash-baseline.after-sign-fix.json`. **Cambieranno** se il motore cambia: si ricattura **una sola volta, a fine ciclo**.
- Decisioni dell'Owner in vigore: sessioni umane **sospese** (D-013-HSUSP); **nessun GA** finché C1 è aperta.

### Problem statement
1. **Tre metriche, un solo test ciascuna, soglie fisse.** `meanNN ≥ 0,5·r0 = 0,60`; `overlap max < 45%` (overlap = frazione di particelle con un vicino a `< 0,3·r0`); pinning (vicino a `< 0,05·r0`) `< 5%`; più `rgRatio ≥ 0,6` e nessun NaN, oggi verdi.
2. **Cosa si sa (ciclo 013, 1 seed, `dist`, default timeline):** con `kAtt ≈ 0` ovunque `meanNN = 0,53`, overlap `42%`, pinning `2%` — quindi il collasso **non** è solo coesione. `EXCL_CORE = 6` con `kAtt ×0,5`: `meanNN 0,346`, overlap `45,0%`, pinning `2,4%`. Il ciclo 011 aveva respinto il nucleo di esclusione per attraversamento a velocità del Fuoco (overlap 99%, `meanNN 0,035`) **con il segno invertito**: non rimisurato col segno giusto in questo ciclo di sonda, solo parzialmente.
3. **Cosa non si sa:** (a) se dipende dal seed; (b) se `dt` più piccolo aiuta (il ciclo 011 parla di «limite strutturale del nucleo morbido a `dt = 1/240`»); (c) il ruolo di `bondK`/`bondForm`/densità nelle fasi Terra e Acqua; (d) se il vincolo `K ≤ 0,6·Q` della popolazione `dist` (clamp anti-collasso) è ancora il guardiano giusto con il segno corretto.
4. **Vincoli.** Rilevatore `bceeaf72` invariato (V2 deve restare verde); flag anti-scorciatoia (`frozen`, `rigid`, `escaped`); `params.validate` (stabilità `ω·dt < 2`, budget `Q/m·dt ≤ 4`) non va aggirata.

### Scope
**In:** (i) mappa delle tre metriche in funzione di **nucleo** (esclusione `EXCL_CORE`, eventuale profilo del nucleo), **`dt`**, **`kAtt`/chiavi di fase**, su **≥ 5 seed** con seed di selezione e seed riservati distinti; (ii) la scelta minima che porta le tre metriche sotto soglia, **o** la dimostrazione che non esiste in quel spazio; (iii) rimisura di V2, V0.4, relations, regimes, pagina sul modello scelto.
**Out:** modificare i test `sim` o le loro soglie; il rilevatore; GA; sessioni umane; errore RNG (C8 del ciclo 013); ledger planetario (C4) e V0.4 timeline (C3), salvo che la scelta li cambi e vada rimisurato; Terra/Acqua dei regimi planetari (C5, dopo).

**Complexity estimate:** Medium–High. **Rationale:** tocca la fisica base e può cambiare l'integrazione (`dt`, costo), ma l'esperimento è a basso rischio (copie).

### Rischi di framing
- **R1 — Overfit al seed.** Il ciclo 010 ha mostrato selezione su pochi seed. → seed riservati.
- **R2 — Verde per scorciatoia.** Si può abbassare l'overlap congelando (kAtt=0 + smorzamento) o con un nucleo che fa «mattone». → flag e `meanSpeed` riportati; V2 deve restare verde.
- **R3 — Costo.** `dt` dimezzato = 2× i substep; la pagina e il GA costano di più. → riportato, decisione dell'Owner.
- **R4 — Cambiare il default invalida le baseline** (hash, V0.4, relations). Si ricatura alla fine.
- **R5 — Esito negativo valido.** Può non esistere una soluzione con il nucleo morbido: sarebbe un risultato (ridisegno del modello, decisione Owner).

### Context check
- **Memory:** `decisions/2026-12-01-cycle-013-pair-sign-fix.md`, `patterns/2026-12-01-cycle-013-verify-fix-on-real-engine.md`, `errors/2026-11-30-cycle-011-exclusion-core-rattle-and-unmeasured-claims.md`, `patterns/…cycle-010-hierarchical-fitness-phase-floors.md`, `knowledge/particle-elements-forces.md` (**STALE**: misure col segno vecchio).
- **Validation matrix:** `last_updated` 2026-12-01; nessun nuovo target.
- **NRC H-item check:** moduli `lab/` toccati ⇒ H-009/H-010/H-011 e (età) H-001…H-008: **sospesi** per D-013-HSUSP. Chiusura ammessa: ACCEPTED WITH CONDITIONS / DEFERRED, non ACCEPTED.
- **Cognitive diversity:** single-model; contromisura: seed riservati e metriche calcolate con lo stesso codice dei test, non reimplementate.

### Prossimo passo
Step 2 — Product Owner.

---
*Step 1 scritto dal COORDINATOR — 2026-12-01.*

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium. Le soglie sono quelle dei test esistenti (non le propongo io); la selezione e la validazione sono mie.
**Assumptions:** (1) l'Owner vuole **tornare a `sim` verde senza allentare nulla**; (2) è accettabile un `dt` più piccolo se il costo è dichiarato; (3) un esito «non esiste con questo nucleo» è accettabile se misurato.

**Value.** *Chi:* l'Owner e il GA (G-M3+). *Problema:* il modello corretto collassa; un GA ottimizzerebbe un modello difettoso. *Impatto:* un nucleo corretto e documentato, 8 suite verdi, rimisura valida dei regimi. *Se non risolto:* GA bloccato a tempo indeterminato.

**Acceptance criteria — contenuto**
| ID | Criterio (binario, osservabile) | Priorità |
|---|---|---|
| AC-1401 | **Mappa.** Per ogni configurazione provata (nucleo, `dt`, chiavi) le tre metriche dei test `sim` calcolate con **lo stesso codice del test** (lo script riproduce `sim.test.mjs` senza modificarlo), su ≥ 5 seed di selezione; file in `evidence-014/`. | Must |
| AC-1402 | **Soluzione.** Esiste una configurazione con `meanNN ≥ 0,60`, `overlap max < 45%`, `pinning < 5%` su **tutti** i seed di selezione **e** su ≥ 3 seed **riservati** non usati per sceglierla (nessuna soglia modificata). **Oppure** negativo: tabella che mostra che l'insieme provato non contiene soluzioni, con proposta di ridisegno. | Must |
| AC-1403 | **Nessuna scorciatoia.** Sulla configurazione scelta: `escaped = 0`, nessun NaN; `meanSpeed` e `bondStrainCV` riportati per fase e fuori dai flag `frozen`/`rigid` (soglie di `fitness.mjs`); rete non «mattone» (`rgRatio ≥ 0,6`). | Must |
| AC-1404 | **Stabilità.** `params.validate` accetta la configurazione senza modificarne i limiti (`ω·dt < 2`, budget `Q/m·dt ≤ 4`); `safety.vmax/amax` riportati. | Must |
| AC-1405 | **Rilevatore.** `Detector.configHash()` = `bceeaf72`; V2 (`detect.mjs`) GREEN sul modello scelto. | Must |
| AC-1406 | **Suite.** `sim` 27/0 e le altre 7 verdi sulla configurazione scelta; i test non sono toccati (diff dei test vuoto per `sim.test.mjs`). | Must |
| AC-1407 | **Ri-misura** sul modello scelto, con file: V0.4 (`validate.mjs`), relations (A-018), regimes (`regimes.mjs`), self-test della pagina; **nessun numero storico** citato come attuale. | Must |
| AC-1408 | **Costo.** Se `dt` o il nucleo cambiano: ms/substep e substep/s simulato, planetario e legacy, N=500, ≥ 5 ripetizioni; confronto con la baseline del ciclo 013. | Should |
| AC-1409 | **Baseline hash nuova**, una sola, a fine ciclo, con SHA dei sorgenti, due esecuzioni identiche. | Must |
| AC-1410 | **Nessun numero senza evidenza.** | Must |

**Resa visiva (separata).** AC-1411: fotogrammi `capture.mjs` in `evidence-014/frames/` della configurazione scelta — *Should*. AC-1412: giudizio estetico **PENDING_HUMAN** (sospeso, D-013-HSUSP); l'autore non lo promuove — *Must*.

**UX Coherence Check.** Nessun input/pannello nuovo: non applicabile (se il default di `dt` cambia, la pagina lo legge da `getDt()`: da verificare, non da assumere).

**Out of scope:** modificare soglie o test `sim`, rilevatore, GA, sessioni umane, errore RNG, ledger planetario.

---
*Step 2 scritto dal PRODUCT OWNER — 2026-12-01.*

---

## Step 3 — Architect

[ARCHITECT]: *inline.* Letti: `forces.js` (nucleo, `EXCL_CORE`), `engine.js` (`getDt/setDt`, integratore, `pairCoeffs`), `params.js` (stabilità), `sim.test.mjs` (le tre metriche), memoria del ciclo 011 e 013.

**Confidence:** Medium. La struttura dell'esperimento è chiara; l'esito no.
**Assumptions:** si lavora su **copie** di `lab/` finché non c'è una scelta; il test `sim` è il giudice, non una mia reimplementazione.

### Spazio di ricerca (dichiarato prima di misurare)
| Asse | Valori | Motivo |
|---|---|---|
| **A. Nucleo di esclusione** (`EXCL_CORE`, termine `exclK·u²` della forza) | 0, 2, 4, 6, 10 | il ciclo 011 l'ha respinto col segno vecchio; col segno giusto la forza ha direzione opposta, quindi va rimisurato |
| **B. `dt`** | 1/240, 1/360, 1/480 | «limite strutturale a dt=1/240» (forces.js); costo 1,5–2× |
| **C. `kAtt`** (scala, per fase) | ×1, ×0,5, ×0,25 | già mostrato insufficiente da solo; serve per le combinazioni |
| **D. Profilo del nucleo** (se A non basta) | quadratico (attuale) vs rigido a tratti | solo se A×B×C non basta; richiede ridisegnare `pairPotential` coerente |

### Metodo
1. **Strumento unico** `evidence-014/core-scan.mjs`: riproduce le tre metriche di `sim.test.mjs` (stesso ciclo, stessi campionamenti, stesse soglie) con una configurazione `{EXCL_CORE, dt, kAtt-scale}` e un elenco di seed; output JSON + riga a testo. Le copie del motore sono directory in `%TEMP%` con `EXCL_CORE` cambiato, perché `EXCL_CORE` è una costante di modulo.
2. **Selezione** su seed `{1,7,42,3,5}`; **validazione** su riservati `{101,202,303}`. La scansione è a fasi: prima A×B (kAtt ×1), poi si aggiunge C solo dove serve.
3. **Giudizio:** AC-1402/1403/1404, poi V2, V0.4, relations, regimes, pagina, costo, baseline.

### Alternative
- **Alt 1 — Cambiare `EXCL_CORE` come default (scelta raccomandata se A basta).** Modifica minima, una costante; costo nullo.
- **Alt 2 — `dt` più piccolo.** Cambia costo e baseline ma non il modello; da misurare.
- **Alt 3 — Profilo del nucleo (D).** Più invasivo: nuovo `pairPotential` e test `F=−dU/dr` aggiornati.
- **Scartata — allentare soglie / sostituire la metrica `overlap`:** vietato (Step 1, R2).

### Rischi
(a) esclusione + `dt` interagiscono con `params.validate` (budget di repulsione); (b) cambiare `EXCL_CORE` cambia `pairPotential` (`exclK·r0·u³/3`) e quindi il ledger: il test `F=−dU/dr` va esteso con `exclK > 0` (oggi usa `exclK=0`); (c) un nucleo rigido può essere attraversato a velocità del Fuoco (ciclo 011): va guardato sulla fase Fuoco (overlap e `meanNN`).

### Raccomandazione
Procedere con la scansione A×B, poi C, con strumento unico e seed riservati; decidere D solo se necessario.

---
*Step 3 scritto dall'ARCHITECT — 2026-12-01.*

---

## Avanzamento (scritto prima delle attese lunghe) — scansione nucleo × dt × kAtt

[COORDINATOR]: Risultati in `evidence-014/scan-*.out.txt` (strumento `core-scan.mjs`, replica le metriche di `sim.test.mjs` senza toccarlo).
- **Griglia A×B (kAtt×1), 5 seed:** 0/5 pass in tutte le 8 celle. Migliore `EXCL_CORE=10`: meanNN 0,30–0,36, overlap 46–61%, pinning ≤1,2%. `dt=1/360` non aiuta (`EC=0`: overlap 93–97%).
- **Diagnosi per ablazione (seed 1, `collapse-diag.mjs`):** con `kAtt=0` la rete resta aperta (nn 0,54–0,74, overlap ≤45%); con `kAtt>0` collassa anche senza legami (`bondK=0, form=0`: overlap 93%). Il collasso nasce dall'attrazione di coppia a lungo raggio, non dai legami.
- **Griglia con kAtt scalato, 3 seed (1,7,42), dt=1/240:** passano 3/3: `EC=10 ks=0,1`, `EC=10 ks=0,25` (meanNN 0,68–0,69), `EC=6 ks=0,1` (0,68–0,71). Non passano: EC=0 con qualsiasi ks, `EC=10 ks=0,5`, `EC=6 ks≥0,25`.
- **Candidati:** C-A = `EC=10, kAtt×0,25`; C-B = `EC=6, kAtt×0,1`. Da validare su seed di selezione {1,7,42,3,5} e **riservati {101,202,303}**, poi V2, regimi, costo.
- Nota: un overlap «massimo» 15–17% con le soglie rispettate è il valore iniziale (t=0); non è un risultato del nucleo.

---

## Avanzamento 2 — validazione dei candidati e conflitto con il rilevatore congelato

[COORDINATOR]: Dati in `evidence-014/scan-val-*.out.txt`.
- **Validazione su 8 seed (5 di selezione {1,7,42,3,5} + 3 riservati {101,202,303}), dt=1/240:** 4 candidati passano **8/8**, soglie dei test invariate.
  | Candidato | meanNN (≥0,60) | overlap max (<45%) | pinning (<5%) |
  |---|---|---|---|
  | EC=10, kAtt×0,25 | 0,668–0,693 | 10,8–17,0% | 0,0% |
  | EC=10, kAtt×0,35 | 0,607–0,659 | idem | 0,0% |
  | EC=6, kAtt×0,10 | 0,662–0,705 | 11,2–17,2% | 0,0% |
  | EC=6, kAtt×0,15 | 0,617–0,672 | idem | 0,0% |
  Nota: il valore massimo di overlap (≈15%) è lo stato iniziale a t=0, non un effetto del nucleo.
- **Applicato ai default (copia di sicurezza in `%TEMP%\opencode\lab-backup-pre-cycle014`):** `EXCL_CORE=10` in `forces.js`; kAtt di Terra 12→3, Aria 6→1,5, Acqua 12→3 in `params.js` (×0,25). Esito: `sim 27/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `planets 21/0`; **`detector 17/2`** (fixture V2.1 Terra mu=0,665<0,7 e Aria mu=0,629<0,7). V2 reale (`detect.mjs`, 3 seed, 48 s) resta **GREEN 100% per fase, Fuoco↔Aria 0%**.
- **Causa dei 2 rossi (verificata):** `detector.js` riga 191 somma al denominatore del rapporto attrazione/repulsione anche il termine di nucleo `pc[5]·u²`. Col nucleo a 0 (quando il rilevatore fu congelato) quel termine era nullo. Con `EC` = 4, 6 e 8 i due test falliscono allo stesso modo; con `EC=0` passano. Togliendo il termine in una copia: `detector 19/0`.
- **Vincolo in conflitto:** il rilevatore è congelato (`configHash bceeaf72`, hash dei sorgenti in `detect.mjs`). Togliere il termine ripristina esattamente la semantica originale, ma cambia l'hash del sorgente. Non lo faccio senza decisione dell'Owner; non tocco le fixture.

---

## Decisione dell'Owner — D-014-DET (2026-12-01)

**«Ripristina semantica rilevatore»**: `detector.js` riga 191 torna a `rep += pc[0]*uu` (il nucleo `pc[5]` non entra nel rapporto a/r, com'era quando fu congelato a nucleo 0).
**Verificato:** `sim 27/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, **`detector 19/0`**, `planets 21/0`; `Detector.configHash()` = **`bceeaf72` (invariato)**; pagina ricostruita (`seam OK`). **Cambia l'hash del sorgente `detector.js`** (non la CONFIG): da dichiarare nella baseline e nell'ADR.
In corso: ri-misure sul modello finale (V2, V0.4, regimes, relations, pagina, costo, baseline).

---

## Step 5 — Critic

[CRITIC]: **Execution: inline** (indipendenza temporale; l'Explorer non è nel track). Letti: Step 1–3, le evidenze `evidence-014/scan-sel*`, `scan-selK*`, `scan-val*`, `diag-*`, `collapse-diag.mjs`, la memoria dei cicli 011 e 013.

**Confidence:** Medium–High che la configurazione scelta passi i test; **Medium** che sia quella giusta.
**Assumptions:** (1) `core-scan.mjs` replica `sim.test.mjs` **esattamente** (ciclo 8+12+12+14, campionamento ogni 5 s, soglie `meanNN≥0,5·r0`, `overlap<0,45`, `pinning<0,05`, `rg≥0,6`); verificato a mano righe 26–33; (2) `EXCL_CORE` è una costante di modulo ⇒ la scansione usa copie, il test no.

### Approach A — Alt 1: cambiare `EXCL_CORE` (Step 3)
| Finding | Severity | Mitigation |
|---|---|---|
| **A1 — Da sola non basta.** Griglia A×B con `kAtt×1`: **0/5 pass in 8/8 celle**; anche `EXCL_CORE=10` resta `meanNN 0,30–0,36` (scan-sel-ec10…ks1). La coesione di coppia va ridotta *oltre* al nucleo. | High | aggiungere la scala `kAtt` (Approach D). |
| **A2 — Contraddizione col commento di `forces.js`.** Le righe 25–37 dichiarano `EXCL_CORE=10` **REJECTED** dopo due esperimenti del ciclo 011 («pass-through a velocità del Fuoco, overlap 99%»). Ora è il valore spedito. | High | i due esperimenti 011 erano **col segno invertito** e con `kAtt` invariato: rimisurato, con `kAtt×0,25` non c'è pass-through (`overlap max 15,4%`, `pinning 0%`). Aggiornare il commento (Step 8). |
| **A3 — Il guardiano di stabilità non copre il nucleo.** `params.validate` calcola il budget di repulsione con `maxRep·repM.max/mass.min·dt` (params.js:178) e la stabilità con `maxK=bondK` (params.js:157): **non** include `exclK = EXCL_CORE·kRep = 240`. La rigidità effettiva `dF/dr` a `r<r0` è ≈ `(kRep+2·exclK·u)/r0` (fino a ~424 contro 24). | Medium | misurato `safety.vmax = 0`, `safety.amax = 0` (nessun clamps); **ω·dt** resta < 2 (bondK 200, m_min≈0,8 ⇒ ω·dt≈0,06). Riportato; estendere il check è un costo, non una scorciatoia — dichiarato a Step 7. |
| **A4 — `maxOverlap` è il valore a `t=0`.** La scansione campiona a `i=0` (prima di ogni `substep`): il massimo riportato (15–17%) **è lo stato iniziale**, quindi la soglia `<45%` non è esercitata dal massimo ma solo dall'overlap finale. | Medium | non è un difetto del test (definizione del test, non modificabile); riportare **overlap finale** e la serie `diag-*` (finale `nn 0,68, ov ≤15%`). |

### Approach B — Alt 2: `dt` più piccolo (Step 3)
| Finding | Severity | Mitigation |
|---|---|---|
| **B1 — Non cura il collasso.** Per `EC=0`, `dt=1/360` dà overlap 93–97% (scan-sel-ec0-dt360): il collasso è attrazione a lungo raggio, non un limite d'integrazione. | High | scartato da solo; ammesso solo come combinazione (il ciclo 013 aveva mostrato che l'errore V0.4 *scala* con dt, altro problema). |
| **B2 — Costo e baseline.** Dimezzare `dt` raddoppia i substep e ricambia hash e V0.4. | Medium | non adottato ⇒ nessun impatto (dichiarato). |

### Approach C — Alt 3: profilo del nucleo rigido (Step 3)
| Finding | Severity | Mitigation |
|---|---|---|
| **C1 — Invasivo e non necessario.** Richiede nuovo `pairPotential` e test `F=−dU/dr` aggiornati; la lezione 011 (nucleo rigido attraversato a velocità del Fuoco) non è confutata; Alt 1+scala `kAtt` passa **8/8**. | High | **deferito** (fuori scope finché l'esperimento non lo richiede). |

### Approach D — combinazione scelta (Alt 1 + scala `kAtt`)
| Finding | Severity | Mitigation |
|---|---|---|
| **D1 — Overfit ai seed di selezione.** 5 seed di selezione + 3 riservati = 8; il confine è **netto** (`EC=6 ks≥0,25` fallisce, `ks 0,1` passa): la scelta è sensibile a `kAtt`. | High | i riservati sono distinti e passano 8/8; margini riportati; il bordo netto è **esso stesso** un risultato (Step 7, «non risolto 7»). |
| **D2 — La scala `kAtt` cambia la fisica dei regimi.** `relations` R1 Terra≥Acqua peggiora; Terra/Acqua 0/3 restano (condizioni del ciclo 013, non nuove). | Medium | ri-misura AC-1407; **non** dichiarare i regimi risolti. |
| **D3 — Scelta tra candidati non motivata.** Passano `EC=10 ks0,25` e `EC=6 ks0,1`; la scelta di `EC=10` è il nucleo più rigido ⇒ massimizza la rigidità nascosta di A3. | Medium | giustificare con il margine (`meanNN 0,67–0,69`) e col numero di clamp (0); oppure passare al candidato meno rigido. **Decisione a Step 7.** |

**Process finding:** `UX Coherence Check` — non applicabile (nessun input/pannello nuovo; se il default `dt` fosse cambiato la pagina lo leggerebbe da `getDt()`, ma il ciclo non lo cambia). Nessun finding.

### Ranking (dal meno al più accettabile)
1. **Alt 2 da sola / Alt 3 da sola** — inutile o non necessaria, con costo/invasività.
2. **Allentare le soglie o indebolire `sim.test.mjs`** — vietato (R2, D-013).
3. **Alt 1 + scala `kAtt` (D)** — accettabile con mitigazioni A2/A3/D3 e validazione 8/8.

### Verdict
**Unacceptable:** Alt 2 da sola; Alt 3 da sola *in questo ciclo*; qualunque modifica delle soglie/test.
**Acceptable with mitigations:** la combinazione `EXCL_CORE>0` + scala `kAtt` per fase, **a condizione che** (a) il commento di `forces.js` sia riallineato (A2), (b) il gap del guardiano di stabilità sia riportato e i contatori di clamp siano 0 (A3), (c) la scelta fra i due candidati sia motivata (D3).

---
*Step 5 scritto dal CRITIC — 2026-12-02 (inline).*

---

## Step 6 — Destroyer

[DESTROYER]: **Execution: inline.** Bersaglio: la configurazione scelta e il modo in cui il ciclo l'ha ottenuta. Indipendenza dal Critic: solo temporale (dichiarata).

**Confidence:** Medium. **Assumptions:** l'abuso realistico è **indebolire il controllo** (soglie/test/rilevatore), non bucare la fisica.

### Attack surface analysis

| Vector | Severity | Exploitability | Hardening path |
|---|---|---|---|
| **1. Verde per scorciatoia: allentare le soglie di `sim`.** `45%→95%`, `0,5·r0→0,2·r0`: il modo più facile di «chiudere» C1. | **Critical** | High | **verificato**: `sim.test.mjs` non toccato (diff vuoto, vedi Step 9); le soglie restano quelle del ciclo 013. |
| **2. «Acqua» per congelamento.** `kAtt` basso + smorzamento alto ⇒ rete ferma che il rilevatore chiama Acqua (già visto nel ciclo 012: `meanSpeed 0,01`). | High | High | flag `frozen` (`meanSpeed<0,01`) e `rigid` (`strainCV<0,005`) attivi: sugli 8 seed la `meanSpeed` è **3,36–3,79** e `bondStrainCV 0,73–0,85` ⇒ né congelata né rigida. |
| **3. «Gabbare» il rilevatore congelato.** `EXCL_CORE>0` faceva entrare `pc[5]` nel rapporto a/r di `detector.js:191` ⇒ fixture V2.1 Terra/Aria `<0,7` (2 rossi). Il «fix» è rimuovere il termine ⇒ **cambia l'hash del sorgente** del modulo congelato. | High | Medium | `Detector.configHash()` **invariato `bceeaf72`** (l'hash è sulla CONFIG); la modifica **ripristina la semantica originale** (nucleo 0 al congelamento) ed è una **decisione dell'Owner** esplicita (D-014-DET); V2 (`detect.mjs`) rieseguito GREEN. Non ho toccato le fixture. Dal ciclo 014 la regola di invalidazione V2.5 va letta come «config invariata, sorgente dichiarato». |
| **4. Baseline catturata a metà.** Catturare gli hash prima di fissare le chiavi farebbe «cambiare» la baseline due volte. | Medium | High | baseline **una sola**, dopo l'ultima modifica dei sorgenti (21:03 > detector 20:54); **ri-eseguita** ora: identica. |
| **5. Overfit al seed.** Scelta su 5 seed. | High | Medium | validazione su **3 seed riservati** {101,202,303} + 5 di selezione = 8/8; margini dichiarati. Resta un campione piccolo (→ «non risolto 7»). |
| **6. Ledger NaN/parziale.** Già accaduto (ciclo 012, E-1201). | Medium | Medium | `validate.mjs` rieseguito sul codice finale: `measured` finito su tutti i seed (nessun NaN). |
| **7. Clamp che diventa l'integratore.** Il budget di repulsione non include `exclK` (Critic A3): un clamp nascosto potrebbe «tenere su» la rete. | Medium | Medium | `safety.vmax = 0`, `safety.amax = 0`, `escaped = 0`, `antiCollapse = 0` sulla self-test; `pinning 0%`. Nessun clamp engagato. |

### Fault tolerance assessment
La modifica è **una costante + tre numeri**: non introduce un nuovo percorso di codice, non può crashare. Il rischio non è l'errore d'esecuzione ma la **conclusione sbagliata** (verde ottenuto indebolendo il controllo) — coperto dai vettori 1–4.

### Abuse scenarios
1. Ottenere `sim 27/0` abbassando le soglie → **vietato e verificabile** (diff dei test vuoto).
2. Dichiarare «Terra e Acqua raggiunte» mentre `regimes` dà `earth 0/3, water 0/3`: **non** lo faccio (Step 7/9 riportano 0/3 come condizione aperta).
3. Dichiarare **C1 chiusa** mentre V0.4 timeline, ledger planetario, R4/R6 restano rossi: C1 riguarda **le tre metriche di `sim`**, non le altre condizioni del ciclo 013 — che restano aperte e sono elencate.

### Verdict
**SURVIVES adversarial review: sì, con condizioni.**
- (c1) `sim.test.mjs` non modificato: verificabile col diff; soglie invariate.
- (c2) sulla configurazione scelta `meanSpeed` e `bondStrainCV` stanno fuori dai flag `frozen`/`rigid` (riportati per punto).
- (c3) il cambio di `detector.js` è una decisione Owner tracciata (D-014-DET), `configHash` invariato, V2 GREEN; non copre un rosso di fixture.
- (c4) baseline unica e riproducibile.
- (c5) condizioni **aperte** del ciclo 013 (V0.4, ledger, regimi, R4/R6, RNG) dichiarate, non assorbite in C1.

**Remaining risk:** campione di seed piccolo; rigidità del nucleo non coperta dal `params.validate` (Critic A3); documentazione dei sorgenti non aggiornata (Step 8).

---
*Step 6 scritto dal DESTROYER — 2026-12-02 (inline).*

---

## Step 7 — Builder

[BUILDER]: **inline.** Il nucleo è stato ridisegnato sul **modello C-A** — `EXCL_CORE = 10` (nucleo di esclusione attivo) + `kAtt` scalato ×0,25 nelle fasi a coesione. Ogni cifra ha un file in `evidence-014/` o un comando.

**Confidence:** High che le 8 suite siano verdi con le soglie invariate e le tre metriche di `sim` sotto soglia sugli 8 seed; **Medium** sul valore *fisico* della scelta (cambia i regimi, `relations` R1 peggiora) e sul campione di seed.

**Assumptions:** (1) il taglio è la **scala di `kAtt`** (non la forma del potenziale); (2) `EXCL_CORE` agisce solo in `dist` (legacy resta bit-identico); (3) l'Owner ha accettato la modifica minima al rilevatore (D-014-DET).

### Unresolved issues (dichiarati prima di procedere)
1. **Regimi Terra/Acqua 0/3** e ordine 0/8 sul modello scelto: **non** risolti (condizione C5 del ciclo 013) — la scala `kAtt` non li crea.
2. **V0.4 timeline** resta RED (9,5–12,3%): conto `regia`, indipendente da C1 (condizione C3).
3. **Ledger planetario** non chiuso (condizione C4).
4. **`relations` R1 (Terra≥Acqua) peggiora / R4 e R6** (condizione C6): la riduzione di `kAtt` toglie compressione, non aggiunge ordine.
5. **Campione di seed piccolo** (8) e **bordo netto** su `kAtt`: la scelta è sensibile.
6. **Documentazione dei sorgenti non aggiornata**: i commenti di `forces.js` (25–37) e `params.js` (55–66) descrivono il vecchio stato — Step 8.
7. **`params.validate` non copre `exclK`** (Critic A3): riportato, non risolto (nessun ciclo di scope).

### Responses to Critic findings (Step 5)
| Finding | Resolution |
|---|---|
| **A1** `EXCL_CORE` da solo insufficiente | **Confermato**; risolto aggiungendo la scala `kAtt` (candidato D). |
| **A2** commento `forces.js` contraddittorio | **Rinviato a Step 8** (documentazione, nessun cambio di comportamento); la rimisura 2026-12-02 smentisce il «rejected» dell'011 (era col segno invertito). |
| **A3** guardiano stabilità non copre `exclK` | **Mitigato**: `safety.vmax=0`, `amax=0` (nessun clamp), `ω·dt` reale ≈ `sqrt(424/0,8)/240 ≈ 0,10 < 2`. **Deferito** estendere il check. |
| **A4** `maxOverlap` è il t=0 | **Accettato**: il test non si tocca; riporto overlap finale (≤15%) e serie temporale. |
| **B1/B2** `dt` più piccolo | **Deferito**: non cura il collasso; nessun cambio di `dt`. |
| **C1** nucleo rigido | **Deferito**: Alt 1+scala `kAtt` basta (8/8). |
| **D1** overfit | **Mitigato**: 8 seed (5 selezione + 3 riservati) 8/8; margini dichiarati; resta al punto 5. |
| **D2** cambia i regimi | **Accettato e riportato** (condizioni C5/C6, AC-1407). |
| **D3** scelta tra candidati non motivata | **Risolto**: scelto **C-A** (`EC=10, ks=0,25`) per il margine di `meanNN` (0,668–0,693 vs soglia 0,60) e `pinning` 0%; `EC=6 ks=0,1` resta valido come alternativa (`ec6` file). |

### Responses to Destroyer findings (Step 6)
| Finding | Resolution |
|---|---|
| **1** soglie allentate | **Rispettato**: `sim.test.mjs` intatto (mtime 2026-11-30, prima del ciclo); soglie invariate. |
| **2** Acqua per congelamento | **Rispettato**: `meanSpeed 3,36–3,79`, `bondStrainCV 0,73–0,85` (fuori da `frozen`/`rigid`). |
| **3** rilevatore gabbato | **Tracciato**: D-014-DET (decisione Owner); `configHash bceeaf72` invariato; V2 GREEN; fixture non toccate. |
| **4** baseline a metà | **Rispettato**: baseline unica dopo l'ultima modifica; ri-eseguita identica. |
| **5** overfit | **Mitigato** (seed riservati); rischio residuo dichiarato. |
| **6** ledger NaN | **Verificato**: `measured` finito su 10+10 seed. |
| **7** clamp nascosto | **Mitigato**: contatori clamp = 0. |

### Implementation plan (consegnato)
| Cosa | Dove | Prima → Dopo |
|---|---|---|
| Nucleo di esclusione attivo | `lab/src/sim/forces.js:25` | `EXCL_CORE = 0` → **`10`** (`exclK = 10·kRep`, `F += exclK·u²`) |
| Coesione ridotta (×0,25) | `lab/src/sim/params.js:70–72` | Terra `kAtt 12→3`, Aria `6→1,5`, Acqua `12→3` (Fuoco già 0) |
| Semantica rilevatore ripristinata | `lab/src/sim/detector.js:191` | `rep += pc[0]*uu + pc[5]*uu*uu` → **`rep += pc[0]*uu`** (D-014-DET) |
| Copertura test del nucleo | `lab/tests/planets.test.mjs` | + **G-M1b-07d** `F=−dU/dr` con `EXCL_CORE` attivo (errore 1,5·10⁻⁷) |
| Strumenti | `evidence-014/` | `core-scan.mjs`, `collapse-diag.mjs`, `run-scan.ps1`, `legacy-baseline.mjs` |
| Pagina | `lab/particle-elements.html` | ricostruita (`seam OK`) |

`sim.test.mjs` e `detector.test.mjs` **non** toccati; `planets.test.mjs` **esteso** (nuovo test, nessun test indebolito).

### Misure sul modello scelto
**Le tre metriche di `sim` (soglie invariate), 8 seed, `dt=1/240`** — file `scan-val-ec10-dt240-ks0.25.out.txt`:
| Metrica | Soglia | Selezione {1,7,42,3,5} | Riservati {101,202,303} |
|---|---|---|---|
| `meanNN` | ≥ 0,60 | 0,675–0,693 | 0,668–0,681 |
| `overlap max` | < 45% | 10,8–17,0% | 12,0–16,6% |
| `pinning` | < 5% | 0,0% | 0,0% |
| `rgRatio` / `escaped` / NaN | ≥0,6 / 0 / no | 0,71–0,77 / 0 / no | 0,68–0,84 / 0 / no |

`meanSpeed` **3,36–3,79**; `bondStrainCV` **0,73–0,85** (tutti fuori da `frozen`/`rigid`). Diagnosi per ablazione (`diag-*`): con `kAtt=0` la rete resta aperta (`nn 1,07–1,21`, `ov 0%`); il collasso nasce dall'attrazione di coppia a lungo raggio (con `bondK=form=0` e `kAtt×1` collassa comunque, `ov 79–93%`).

### Self-Test Log (mandatory)
| Componente | Metodo | Output reale | Esito |
|---|---|---|---|
| `forces.js` (nucleo) + `params.js` (chiavi) | `node .swhouse/cycles/evidence-014/core-scan.mjs --root <copia> --dt 240 --kscale 0.25 --seeds 1,7,42,3,5,101,202,303` | `8/8 PASS` (tabella sopra) | **PASS** |
| `params.validate` | `node lab/tests/params.test.mjs` | `params: 22 PASS / 0 FAIL` | **PASS** |
| Suite pure core | `node lab/tests/sim.test.mjs` | `sim: 27 PASS / 0 FAIL` | **PASS** |
| Suite statica / M0 / GA | `node lab/tests/{static,m0,opt}.test.mjs` | `4/0`, `23/0`, `23/0` | **PASS** |
| Popolazione / rilevatore | `node lab/tests/{population,detector}.test.mjs` | `25/0`, `19/0` (`bceeaf72`) | **PASS** |
| Motore planetario | `node lab/tests/planets.test.mjs` | `22 PASS / 0 FAIL` (include 07d col nucleo attivo) | **PASS** |
| Baseline hash | `node .swhouse/cycles/evidence-014/legacy-baseline.mjs` | = `hash-baseline.after-core.json` (2 esecuzioni identiche) | **PASS** |
| Pagina (self-test) | Edge headless `#selftest&t=42` | `nan:false`, `hash 51b00119`, `litPixels 100539`, 0 `Uncaught` | **PASS** |

### Open questions for Owner
- **C2 del ciclo 013** («nessun GA finché C1 è aperta») è ora tecnicamente soddisfabile; serve una **decisione esplicita** per riaprire il GA, insieme alle altre condizioni (C3–C6, C8).

---
*Step 7 scritto dal BUILDER — 2026-12-02 (inline).*

---

## Step 8 — Optimizer

[OPTIMIZER]: **inline.** Il cambiamento è **una costante + tre numeri**: nessuna struttura da semplificare. Ho applicato la sola ottimizzazione che il Builder aveva rinviato (documentazione), e riporto un finding di **governance** e uno di **costo**.

**Confidence:** High sul «nessuna semplificazione di codice»; Medium sul trade-off costo/beneficio del nucleo (vedi V0.4, Step 9).

### 1. Commenti dei sorgenti disallineati (applicato)
`forces.js` (25–37) dichiarava `EXCL_CORE=10` **REJECTED**; `params.js` (52–66) diceva che i default «restano fisicamente puliti» e che il nucleo «non è integrabile a `dt=1/240`». Erano **falsi** dopo il ciclo 014. Riscritti entrambi per dichiarare lo stato reale (nucleo adottato con `kAtt×0,25`; i rigetti 011 erano col **segno invertito**).

**Verifica che sia solo documentazione (eseguita):**
| Controllo | Esito |
|---|---|
| `node lab/tools/build.mjs` | `seam OK`; pagina ricostruita |
| `node .swhouse/cycles/evidence-014/legacy-baseline.mjs` | **identica** a `hash-baseline.after-core.json` (`f32d40aa daecdc48 2e90657e` / `d16d083f 2a66f902 e92b6e01`, `bceeaf72`) |
| `node lab/tests/sim.test.mjs` | `sim: 27 PASS / 0 FAIL` (`a7714a2a` invariato) |
| `node lab/tests/params.test.mjs`, `static.test.mjs` | `22/0`, `4/0` |

⇒ il commento non cambia **né lo stato né la fisica**; cambia solo lo SHA del sorgente `forces.js`/`params.js` e della pagina.

### 2. Finding di governance — record di congelamento V2.5 (non risolto, da registrare)
`evidence-011/freeze-…DC13FD60BA28.json` elenca `sourceHashes` di `detector.js` e `forces.js`; **entrambi sono cambiati** in questo ciclo (`forces.js`: nucleo attivo; `detector.js`: D-014-DET). La **regola** del record è: modifiche a `PE.Detector.CONFIG` o al calcolo degli indicatori invalidano V2 e richiedono la ri-validazione. Qui:
- il **CONFIG** è invariato (`bceeaf72`);
- il **calcolo degli indicatori** è **riportato alla forma congelata** (il termine `pc[5]` era inerte perché il nucleo era 0);
- V2 **rieseguito GREEN**.
⇒ il congelamento **non** si rompe nella sostanza, ma gli `sourceHashes` sono **stali**. **Da fare** (Step 10): una nota di deviazione nel record/matrice con i nuovi hash — **non** un nuovo freeze (D-803 chiede la registrazione, che esiste via D-014-DET).

### 3. Costo (AC-1408, *Should*)
`node lab/tools/bench.mjs --mode cost --n 500` → file `evidence-014/recheck-bench-cost.out.txt`:
| N | 12 s simulati | ms/substep | realtime |
|---|---|---|---|
| 250 | 813 ms | 0,282 | ×14,8 |
| **500** | **3462 ms** | **1,202** | **×3,5** |
| 1000 | 10839 ms | 3,763 | ×1,1 |

Il ciclo 014 **non aggiunge lavoro per substep** oltre ai termini `exclK` già presenti in `pairForce`/`pairPotential` (attivi solo per `r<r0`; legacy passa `exclK=0`). **Confronto con la baseline del ciclo 013 non disponibile** (il ciclo 013 non ri-misurò il costo; l'ultimo valore utile è del ciclo 012, ambiente rumoroso) — dichiarato, non inventato. `dt` invariato ⇒ nessun raddoppio di substep.

### 4. Ottimizzazione candidata per il ciclo successivo (non applicata)
Le due configurazioni passano le tre metriche; `EXCL_CORE=6, kAtt×0,1` è **meno rigida** di `EXCL_CORE=10, kAtt×0,25`. Dato che V0.4 peggiora col nucleo rigido (Step 9), **misurare il residuo V0.4 del candidato meno rigido** è il primo esperimento del prossimo ciclo: potrebbe riportare il caso `constant` sotto il 2% senza toccare le tre metriche. **Da non applicare qui**: cambierebbe la baseline e riaprirebbe le misure.

**Nulla rimosso:** la correzione di diagnosi del ciclo 013 (ramo `pcOld`) era già stata ripristinata; non ho aggiunto codice oltre ai commenti.

---
*Step 8 scritto dall'OPTIMIZER — 2026-12-02 (inline).*

---

## Step 9 — Scientist

[SCIENTIST]: **Execution: inline.** Verifica sul codice finale (`EXCL_CORE=10`, `kAtt` ×0,25, D-014-DET; commenti allineati). Ogni verifica è **eseguita in questa sessione** su `lab/`, non citata da file storici.

**Confidence:** High che le tre metriche di `sim` siano sotto soglia con soglie invariate e che V2 sia GREEN; **High** che il caso `constant` di V0.4 sia **peggiorato** per il nucleo rigido; Medium sulle cause del resto.

### Metodo e risultati (ri-eseguiti ora)
| Verifica | Comando | Esito |
|---|---|---|
| 8 suite | `node lab/tests/*.test.mjs` | `sim 27/0`, `planets 22/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0` |
| V2 rilevatore (AC-1405) | `node lab/tools/detect.mjs --seeds 1,7,42 --seconds 48 --negatives --robustness` | **GREEN** (V2.2 100%/fase, Fuoco↔Aria 0,00%, V2.4 100%/99,4%, V2.3 0 transizioni); report `evidence-011/V2-2026-12-02-B37BF34D.json`; `configHash bceeaf72` |
| V0.4 | `node lab/tools/validate.mjs --seeds 1..5,101..105` | **RED, 20 failure** (10 timeline **+ 10 constant**) — vedi sotto |
| Relations (A-018) | `node lab/tools/relations.mjs --seeds 1` | **12 PASS / 3 FAIL** (R1 Terra≥Acqua, R4 strainCV, R4 within10%); **R6 ora passa** |
| Regimi (A-023) | `node lab/tools/regimes.mjs --seeds 1,7,42,3,5,11,13,17` | fire 3/3, air_flow 3/3, water 3/3; **earth 0/3, air_noflow 0/3**; ordine 0/8 (invariati vs ciclo 013) |
| Pagina (A-017) | Edge headless `#selftest&t=42` | `nan:false`, `hash 51b00119`, `litPixels 100539`, 0 `Uncaught` |
| Baseline (AC-1409) | `node evidence-014/legacy-baseline.mjs` | **identica** a `hash-baseline.after-core.json` |

### Finding principale — **regressione V0.4 nel caso `constant`**
Il ciclo 013 aveva portato il caso `constant` **sotto il 2%** (0,99–1,20%) per la prima volta. Con il modello scelto è **5,8–8,0% (RED)** su tutti i 10 seed. La **convergenza** nel report mostra che il residuo **scala con `dt`**: `1/240 → 12,4%`, `1/480 → 6,2%`, `1/960 → 3,4%` (≈ ×0,5 per dimezzamento). Quindi:
- **non** è un errore di conto (i conti indipendenti sono coerenti);
- è **errore d'integrazione del nucleo rigido** (`EXCL_CORE=10`, `exclK=240`): la rigidità `dF/dr` a `r<r0` cresce di ~un fattore 10 e, a `dt=1/240`, l'oscillazione energetica O(dt) sale.
- **Attribuzione:** causata **da questo ciclo** (col nucleo a 0 il caso `constant` era verde). È il costo del rimedio, coerente con l'avvertenza del ciclo 011 («nucleo moderato non integrabile a `dt=1/240`»).
- **Timeline** resta RED (già condizione C3) e **non** peggiora concettualmente (stesso ordine).

Questo **non** viola un AC del ciclo (AC-1407 chiede la ri-misura, non che V0.4 passi) ma **peggiora** un target di validazione: va dichiarato, non nascosto.

### Non-Regression Check (NRC) — moduli toccati: `lab/` ⇒ A-016…A-023
| NRC | Esito |
|---|---|
| **A-016** `sim`/`params`/`static` | `sim` **27/0** (era 24/3 *expected-red*, D-013-RECAL=B → **ora risolto**), `params 22/0`, `static 4/0` ✅ |
| **A-017** pagina | `nan:false`, `litPixels` 100539, 0 `Uncaught`; overlap finale 0 ✅ |
| **A-018** `relations` | **12/3** (atteso 14/2; **migliora** da 11/4: R6 Aria/Acqua passa) ⚠️ rosso noto R1/R4 |
| **A-019** `validate` (V0.4) | **RED 20** (timeline già rosso; **`constant` NUOVO rosso**) ❌/⚠️ |
| **A-020** `m0` | 23/0 ✅ |
| **A-021** `opt` | 23/0 ✅ |
| **A-022** `detector 19/0`, `population 25/0`, V2 GREEN | ✅ |
| **A-023** `planets 22/0`; baseline nuova | ✅; **l'expected-red `sim 24/3` decade** |

**NRC Type-A: 6 pienamente verdi (A-016, A-017, A-020, A-021, A-022, A-023); 2 con rossi dichiarati (A-018 12/3; A-019 con la nuova regressione `constant`).** Nessun rosso è un test indebolito: `sim.test.mjs` e `detector.test.mjs` hanno mtime **precedenti** al ciclo; `planets.test.mjs` è **esteso** (07d), non indebolito.

### Target di deploy / matrice
Nessun target di deploy (il laboratorio è locale, `file://`). **NRC-H-009/H-010/H-011 e H-001…H-008**: PENDING_HUMAN, **sospesi** per D-013-HSUSP. Il giudizio visivo (AC-1412) è **PENDING_HUMAN**: l'autore non lo promuove.

### Verifica per criterio
| AC | Stato |
|---|---|
| 1401 (mappa) | **Soddisfatto** — `scan-sel*`/`scan-selK*`/`scan-val*` (A×B×C su 5+3 seed), stesso codice del test |
| 1402 (soluzione o negativo) | **Soddisfatto** — C-A `8/8` su selezione+riservati, soglie invariate |
| 1403 (nessuna scorciatoia) | **Soddisfatto** — `escaped 0`, no NaN, `meanSpeed 3,36–3,79`, `bondStrainCV 0,73–0,85` (fuori da `frozen`/`rigid`), `rgRatio ≥ 0,68`, rete non «mattone» |
| 1404 (stabilità) | **Soddisfatto** — `params.validate` accetta senza toccare i limiti; `safety.vmax=0`, `amax=0`; **gap del budget `exclK` dichiarato** (Critic A3) |
| 1405 (rilevatore) | **Soddisfatto** — `configHash bceeaf72`; V2 GREEN (ri-eseguito) |
| 1406 (suite) | **Soddisfatto** — `sim 27/0` + altre 7 verdi; `sim.test.mjs` non toccato |
| 1407 (ri-misura) | **Soddisfatto con un rosso nuovo** — V0.4/relations/regimes/pagina con file attuali; **nessun numero storico citato come attuale** |
| 1408 (costo, *Should*) | **Parziale** — 1,202 ms/substep N=500 (file); confronto col ciclo 013 non disponibile (dichiarato) |
| 1409 (baseline) | **Soddisfatto** — una sola, riproducibile (ri-eseguita identica) |
| 1410 (nessun numero senza evidenza) | **Soddisfatto** — ogni cifra ha file o comando |
| 1411 (fotogrammi, *Should*) | **Non prodotto** (nessun frame; non richiesto per la chiusura di C1) |
| 1412 (giudizio estetico) | **PENDING_HUMAN** (sospeso) |

### Ipotesi aperte non verificate
1. Se il candidato **meno rigido** (`EXCL_CORE=6, kAtt×0,1`) riporti il caso `constant` sotto il 2% mantenendo le tre metriche → **primo esperimento del prossimo ciclo** (Step 8 §4).
2. Causa del residuo `timeline` (conto `regia`, condizione C3) e del **ledger planetario** (C4).
3. Perché Terra e Acqua non emergono (C5): il nucleo ha tolto il collasso ma non ha creato ordine.
4. Se `EXCL_CORE` vada incluso in `params.validate` (Critic A3) senza allargare i limiti.

---
*Step 9 scritto dallo SCIENTIST — 2026-12-02 (inline).*

---

## Step 10 — Librarian

[LIBRARIAN]: **inline.**

**Memoria (scritta):**
- **Nuova decisione** `memory/decisions/2026-12-02-cycle-014-core-redesign.md` — modello C-A, D-014-DET, effetti collaterali, collegamento a C1 del ciclo 013 (**ora risolta**).
- **Nuovo pattern** `memory/patterns/2026-12-02-cycle-014-ablation-before-core.md` — diagnostica per ablazione prima del rimedio; strumento unico; rimedio a due fattori; seed riservati; trappole (costo del nucleo rigido, termine inerte divenuto attivo, «massimo = stato iniziale»).
- **Nuovo errore** `memory/errors/2026-12-02-cycle-014-detector-core-ratio-and-v04-constant.md` — il termine `pc[5]` inerte nel rilevatore e la regressione V0.4 `constant`.
- **Conoscenza aggiornata** `memory/knowledge/particle-elements-forces.md` — banner STALE ristretto alle sole misure del ciclo 006; aggiunta la sezione cicli 013–014 (segno corretto, nucleo attivo, costi).

**NRC:**
- **A-023 aggiornata** (ciclo 014): planets 22/0 (include 07d), baseline nuova, `sim 27/0`, V0.4 `constant` **regredito**, `relations` 12/3, freeze source-hashes stali (deviazione registrata). L'expected-red `sim 24/3` **decade**.
- Nota in A-016/A-017/A-018/A-019; aggiunta la riga di storia del ciclo 014.
- **Nessun bug riportato da umano** in questo ciclo ⇒ Art. 25 non scatta; la copertura è in A-023.

**Matrice di validazione:** sezione «Cycle 014 outcome» aggiunta; `last_updated` → 2026-12-02. Nessun target nuovo; H sospesi (D-013-HSUSP).

**Documentazione:** `docs/MAP.md` aggiornato (riga `lab/`, evidences 013/014, nuova decisione/pattern/errore, knowledge, NRC); `docs/particle-elements/piano-attuale.md` riscritto al ciclo 014.

**Close checklist:**
- [x] `metrics/summary.yaml` — `total_cycles` → **14**, conteggi memoria aggiornati, `last_updated` 2026-12-02
- [x] almeno una voce di memoria scritta (3 nuove + 1 aggiornata)
- [x] fallimenti del ciclo registrati (`errors/2026-12-02-cycle-014-…`)
- [x] matrice di validazione aggiornata (nessun target aggiunto/rimosso)
- [x] `docs/MAP.md` aggiornato
- [x] ADR della decisione (`decisions/2026-12-02-cycle-014-core-redesign.md`)
- [x] `operations/`: nessun cambio di comando/ambiente
- [x] `architecture/`: non applicabile (il progetto non ne ha per `lab/`) — *giustificato*

**Cosa ora è riusabile:** (i) `core-scan.mjs`/`collapse-diag.mjs` come modello per ogni taratura di nucleo/chiavi; (ii) la lezione «un valore nullo non è un meccanismo assente»; (iii) la strategia «rimedio + ri-misura di *tutti* i target che la fisica tocca».

---
*Step 10 scritto dal LIBRARIAN — 2026-12-02.*

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 4/5** — il protocollo ha **cambiato la conclusione**: la diagnosi per ablazione (Step 3/5) ha spostato la causa dal «nucleo morbido» all'**attrazione a lungo raggio**, ha imposto il rimedio a due fattori, e soprattutto lo Scientist ha **scoperto e dichiarato** una regressione (V0.4 `constant`) che un ciclo «verde a tutti i costi» avrebbe nascosto. Il Destroyer ha vietato la scorciatoia delle soglie.

**Process observations:**
1. **Punto di forza:** l'**ablazione prima del rimedio** e lo **strumento unico** che replica il test — la lezione del ciclo 013 (misurare su copie) è stata applicata.
2. **Punto di forza:** la ri-misura di *tutti* i target toccati dalla fisica ha portato alla luce la regressione V0.4 `constant` e l'effetto sul rilevatore. Senza di essa il ciclo si sarebbe chiuso con un falso «risolto».
3. **Limite (per il prossimo ciclo):** il rimedio è stato applicato ai default **prima** di misurare il suo costo sul gate energetico; il candidato meno rigido **non** è stato provato pur essendo già disponibile dagli scan. Proposta: **misurare il costo sui gate «adiacenti» insieme al benefit**, prima di applicare ai default.
4. **Cognitive diversity:** single-model; la diversità è venuta dalle **misure** (l'ablazione ha contraddetto l'ipotesi iniziale «è il nucleo morbido»). Seed riservati e riuso dell'ambiente di test come contromisure strutturali.
5. **Nota di protocollo:** in modalità single-session il Critic/Destroyer hanno visto il testo di Architect/Explorer; indipendenza solo temporale, dichiarata in ogni step.

*Nessun voto di reputazione (single-model).*

---
*Step 11 scritto dall'EVOLUTION MASTER — 2026-12-02.*

---

## Step 12 — Arbiter

[ARBITER]: Decisione finale: **ACCEPTED WITH CONDITIONS**.

**Rationale.** La condizione **C1 del ciclo 013 è risolta** con le prove richieste: le tre metriche di `sim` tornano sotto soglia con le **soglie invariate** (8/8 seed, 5 di selezione + 3 riservati), le 8 suite sono verdi (`sim 27/0`), il rilevatore V2 è **GREEN** con `configHash bceeaf72` invariato, la baseline degli hash è **nuova e riproducibile**, e la rete non è ottenuta per scorciatoia (test non modificati, `meanSpeed`/`bondStrainCV` fuori dai flag, clamp a 0). Il ciclo non è però privo di costo e non può essere **ACCEPTED**: le sessioni umane sono **sospese** (D-013-HSUSP) e restano `PENDING_HUMAN` (Art. 16), e la ri-misura ha prodotto una **regressione dichiarata** — il caso `constant` di V0.4 passa da <2% a 6–8% (errore d'integrazione del nucleo rigido, decrescente con `dt`) — oltre alle condizioni C4/C5/C6/C8 del ciclo 013 ancora aperte. Un risultato onesto con un costo misurato è preferibile a un verde nascondendo il costo; per questo **ACCEPTED WITH CONDITIONS**, non DEFERRED: il valore informativo è consegnato e verificato.

**Conditions (riapertura con `/open-cycle` citando C-14n; esito in «Condition resolution» di `archive/cycle-014.md`):**
- **C-1401 (priorità) — Costo energetico del nucleo.** Misurare il **candidato meno rigido** (`EXCL_CORE=6, kAtt×0,1`) sul caso `constant` di V0.4: se il residuo torna <2% mantenendo le tre metriche, adottarlo. In alternativa, quantificare il costo di un `dt` più piccolo (con frontiera costo/prestazioni).
- **C-1402 — Ledger planetario** (C4 del 013): residuo ~14% a `kM=kT=0`, causa non trovata.
- **C-1403 — `params.validate` e `exclK`** (Critic A3): includere il nucleo nel budget di stabilità/repulsione **senza** allargare i limiti (o dichiararlo fuori scope con prova che `vmax`/`amax` restano 0).
- **C-1404 — Terra e Acqua 0/3, ordine 0/8** (C5 del 013): il nucleo toglie il collasso ma non crea ordine; ri-misura dopo C-1401/1402.
- **C-1405 — `relations` R1/R4** (C6 del 013): 12/3; decidere l'atteso solo dopo C-1404.
- **C-1406 — Freeze V2.5**: registrare la deviazione degli `sourceHashes` (fatto dal Librarian in questo ciclo) e stabilire la regola per i futuri cambi di dinamica.
- **C-1407 — Errore RNG** (`cycles-012-rng-channel-overlap…`, C8 del 013): cambierebbe gli hash `dist`.
- **C-1408 — Cicli 006–012 stale** (C9 del 013): conclusioni fisiche da rileggere (knowledge aggiornato).
- **C-1409 — GA**: **C2 del ciclo 013 è tecnicamente soddisfatta** (C1 chiusa) ma il GA resta **fermo** fino a una **decisione esplicita dell'Owner**, dato che V0.4 è regredito e i regimi non emergono.
- **C-1410 — Sessioni umane (D-013-HSUSP)**: H-001…H-011 e il giudizio estetico restano la condizione per un ACCEPTED pieno.

**Rationale del non-DEFERRED:** il ciclo ha consegnato un risultato verificato e riproducibile; le condizioni sono **nuove misure**, non ri-verifiche di ciò che è già stato consegnato. Il meccanismo di riapertura è esplicito.

---
*Step 12 scritto dall'ARBITER — 2026-12-02.*