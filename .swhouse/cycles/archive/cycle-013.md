---
cycle: 013
status: closed
opened: 2026-12-01
closed: 2026-12-01
decision: accepted-with-conditions
conditions:
  - C1 ridisegno del nucleo (3 test sim rossi attesi, soglie invariate)
  - C2 nessun GA finche C1 aperta
  - C3 V0.4 timeline 9,5-12,3%
  - C4 ledger planetario ~14%
  - C5 Terra/Acqua 0/3 e ordine 0/8 da rimisurare dopo C1
  - C6 NRC-A-018 11/4, A-016/A-017 con rossi dichiarati
  - C7 sessioni umane sospese (D-013-HSUSP)
  - C8 errore RNG aperto (hash dist)
  - C9 rilettura cicli 006-012 (conclusioni fisiche stale)
track: "M — Standard (Destroyer incluso: il cambio di fisica ha superficie avversariale reale)"
problem: >
  Il segno della forza di coppia nel motore è opposto a quello documentato in forces.js (errore
  `2026-11-30-cycle-012-pair-force-sign-inverted`, condizione C1 del ciclo 012): dove la legge dichiara
  repulsione il motore attrae, e viceversa; il potenziale del ledger (`pairPotential`) ha il segno giusto
  solo per r>r0 e la «buca» di attrazione è una gobba positiva. L'Owner ordina (2026-12-01): «correggi il
  segno». La correzione cambia la fisica dei cicli 006–012: serve riscrivere il potenziale in coerenza,
  ricostruire la baseline degli hash e ri-misurare tutto ciò che era stato validato sul segno invertito.
---

# Ciclo 013 — Correzione del segno della forza di coppia (D-012-SIGN, opzione A)

## Step 1 — Coordinator

[COORDINATOR]: Apro il ciclo 013. Lo Step 1 inquadra; non propone soluzioni.

**Track: M.** Il progetto della correzione è in gran parte deciso (cosa cambiare è noto: segno e potenziale);
cambia però la fisica di tutto il laboratorio, quindi includo il **Destroyer** (Step 6). Non serve l'Explorer.

**Confidence:** High sul framing; Medium sull'ampiezza: il ciclo 012 ha misurato che la sola correzione porta
al collasso (overlap 0,78–0,89, meanNN 0,21–0,27 contro 0,25–0,39 / 0,70–0,87) con le chiavi di regime attuali.

### Decisioni dell'Owner in sessione (2026-12-01)
1. **Correggere il segno** (D-012-SIGN → opzione A).
2. Il punto «esito del modello» (Terra/Aria, C2 del ciclo 012) **non era chiaro**: viene riformulato nel
   Coordinator come domanda da ri-porre *dopo* la correzione (vedi *Scope*).
3. **Sospese le sessioni umane** (H-001…H-011, ratifica D-111a…g, ratifica V0.4) **a condizione che non siano
   propedeutiche al GA**. Verifica del Coordinator: non lo sono (G-D9, ratificata, le dichiara non bloccanti;
   H-001…H-008 riguardano `transiti.html`/`site/`; H-009/010/011 giudicano i finalisti, G-M5). Conseguenza
   dichiarata: per il protocollo la chiusura resta **ACCEPTED WITH CONDITIONS / DEFERRED**, mai ACCEPTED.

### Stato di partenza (verificato)
- Nessun ciclo aperto; `total_cycles` = 12. Backup di `lab/` pre-modifica in
  `%TEMP%\opencode\lab-backup-pre-cycle013` (53 file).
- Test del ciclo 012 su `lab/`: `sim 27/0`, `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`,
  `population 25/0`, `detector 19/0`, `planets 20/0`; hash legacy = `evidence-012/legacy-baseline.before.json`.
- I test G-M1b-07 e 07b **fissano il difetto**: la correzione li romperà *per costruzione* e vanno invertiti
  consapevolmente (non cancellati).

### Problem statement
1. **Cosa cambia.** In `engine.js` la forza è applicata come `ax[i] += dx·f/d`, `dx = x[j]−x[i]`: con `f>0`
   la particella *i* è spinta verso *j*. `forces.js` dichiara `f>0` = repulsione. La correzione è il segno
   dell'applicazione (e dei termini M/T? *no*: M e T usano `Fm`, `Ft` propri e il test di quantità di moto).
2. **Potenziale.** `pairPotential` deve soddisfare `F_rep = −dU/dr`: per `r≥r0` la buca è **negativa**
   (`U = −kAtt·span·(1−u)²/2`), per `r<r0` `U = −kAtt·span/2 + kRep(r0−r)²/(2r0)` (+ esclusione). Va verificato
   per differenze finite **sul motore reale**, non su funzioni isolate (lezione dell'errore registrato).
3. **Che cosa si invalida.** (a) Gli hash legacy/dist (cambiano per costruzione: AC-1202 va ridefinito con una
   *nuova* baseline catturata dopo la correzione, non confrontata con quella vecchia); (b) V2 del rilevatore
   (`bceeaf72` resta il suo hash, ma l'evidenza V2 è stata prodotta sul segno invertito); (c) le chiavi di
   regime `VKEY` e i default della pagina; (d) il residuo energetico V0.4 (ipotesi nuova: se il segno
   invertito alimentava il «pavimento ~5%», il residuo scende — **non dimostrato**).
4. **Il «collasso».** Con il segno corretto un sistema a molti corpi con attrazione a lungo raggio si
   compatta (misurato in 012). Non è chiaro se sia un difetto del modello o delle chiavi di parametro:
   il ciclo deve distinguere i due casi con misure.

### Scope
**In scope**
- Correzione del segno in `engine.js` e riscrittura di `pairPotential` in `forces.js` (+ test `F = −dU/dr`).
- Inversione consapevole dei test G-M1b-07/07b in test di fisica *corretta* (direzione + differenze finite).
- Nuova baseline degli hash (legacy/dist/planetario) **dopo** la correzione.
- Ri-misura: tutte le suite, A-017 (pagina), A-018 (relations), V0.4 (`validate.mjs`), V2 (`detect.mjs`),
  `regimes.mjs` (la domanda del punto 2 dell'Owner) e `pair-factorial` ridotto, tutto sul modello corretto.
- Se (e solo se) V2 o i test falliscono per l'effetto del segno: **ricalibrare le chiavi** (`VKEY`/default)
  col minimo cambiamento necessario, senza modificare il rilevatore (regola del *freeze*).

**Out of scope** — GA/NSGA-II; modifica del rilevatore; sessioni umane (sospese); ratifica D-111a…g/V0.4;
errore RNG dei canali sovrapposti (C8: cambia gli hash `dist`, va deciso a parte); tanh al posto di exp;
organizzazione git.

**Complexity estimate:** High (tocca ogni evidenza dei cicli 006–012).

### Rischi di framing
- **R1 — Il rimedio può «rompere la pagina».** Con le chiavi attuali l'overlap sale a 0,78–0,89: la pagina si
  vedrebbe collassata. Si dichiara in anticipo; la ricalibrazione è parte dello scope, non una sorpresa.
- **R2 — Evidenza storica non trasferibile.** V2 100%, relations 14/2, hash di tutto: da rieseguire, non da citare.
- **R3 — Confondere «fisica corretta» con «fisica che funziona».** Il ciclo può chiudere con *segno corretto +
  modello che non produce Terra/Aria*: sarebbe un risultato (e la risposta al punto 2 dell'Owner).
- **R4 — Contaminazione del confronto.** Il codice legacy cambia: i confronti before/after si fanno
  *appaiati* (stessi seed) e con la baseline del backup, non a memoria.

### Context check
- **Memory:** `errors/2026-11-30-cycle-012-pair-force-sign-inverted.md` (premessa), `decisions/2026-12-01-cycle-012-…`,
  `patterns/2026-12-01-cycle-012-probe-existence-before-optimising.md`, `patterns/…cycle-011-measure-selectivity-before-saturation`,
  `knowledge/particle-force-model-and-regimes` (afferma il segno corretto: **va aggiornata**).
- **Validation matrix:** nessun nuovo target di deploy; `last_updated` 2026-12-01.
- **NRC H-item check:** moduli `lab/` toccati ⇒ **H-009, H-010, H-011** (modulo) e **H-001…H-008** (età ≥5).
  *Decisione Owner (2026-12-01): sospesi.* Il ciclo non può essere ACCEPTED; chiusura ammessa: ACCEPTED WITH
  CONDITIONS / DEFERRED. La sospensione sarà registrata come decisione D-013-HSUSP.
- **Cognitive diversity note:** single-model; il rischio specifico è che Builder (stessa istanza che ha scritto
  il difetto nel ciclo 012 e il test che lo fissa) giudichi la propria correzione. Contromisura: verifica per
  differenze finite sul motore reale e confronto con una coppia isolata, non rilettura del codice.

### Prossimo passo
Step 2 — Product Owner (criteri di accettazione, con la distinzione contenuto / resa visiva).

---
*Step 1 scritto dal COORDINATOR — 2026-12-01.*

---

## Step 2 — Product Owner

[PRODUCT OWNER]: *inline.*

**Confidence:** Medium. Il valore è chiaro; le soglie numeriche sono **calibrazioni**, non gate di progetto.
**Assumptions:** (1) l'Owner vuole la fisica **coerente con la sua documentazione**, anche se la pagina cambia aspetto; (2) un risultato «segno corretto ma i regimi non si vedono» è accettabile se misurato; (3) il giudizio visivo umano è sospeso (D-013-HSUSP).

**Value statement.** *Chi:* l'Owner e i cicli GA (G-M3+). *Problema:* il motore fa il contrario di ciò che la legge di coppia dichiara; ogni risultato fisico dei cicli 006–012 poggia su una dinamica non documentata. *Impatto se risolto:* base fisica corretta e **testata** (direzione e `F=−dU/dr` sul motore reale), ledger coerente, risposta empirica a «con la fisica giusta i regimi si vedono?». *Impatto se non risolto:* un GA ottimizzerebbe su una fisica sbagliata.

**Acceptance criteria — contenuto**
| ID | Criterio (osservabile, binario) | Priorità |
|---|---|---|
| AC-1301 | **Direzione.** Coppia isolata sul motore reale: `r<r0` → la separazione cresce; `r0<r<rc` con `kAtt>0` → la separazione decresce. | Must |
| AC-1302 | **`F = −dU/dr` sul motore reale**: l'accelerazione radiale misurata (non la funzione isolata) coincide, entro 1%, con `−dU/dr` del `Ledger.potential` per differenze finite, in `r<r0`, `r0≤r<rc` e con esclusione attiva. | Must |
| AC-1303 | **Ledger chiude su coppia isolata** senza dissipazione: deriva dell'energia totale ≤ 1% su 2 s (con il segno corretto sul vecchio potenziale era 153%). | Must |
| AC-1304 | **Nuova baseline.** Hash legacy/dist/planetario catturati *dopo* la correzione, riproducibili (due esecuzioni identiche); `config.planets` assente ⇒ percorso legacy invariato rispetto a sé stesso; `Detector.configHash()` = `bceeaf72`. L'identità con la baseline *vecchia* **non** è un criterio (cambia per costruzione). | Must |
| AC-1305 | **Suite.** `sim`, `params`, `static`, `m0`, `opt`, `population`, `detector`, `planets` verdi; i test G-M1b-07/07b **invertiti consapevolmente** (non cancellati). Eventuali test che dipendevano dal segno vecchio sono elencati con motivo. | Must |
| AC-1306 | **Ri-misura sul modello corretto**, ciascuna con file in `evidence-013/`: V0.4 (`validate.mjs`), V2 (`detect.mjs`), relations (A-018), `regimes.mjs` (punti costanti e ordine su 8 seed), fattoriale ridotto. Nessun numero storico citato come attuale. | Must |
| AC-1307 | **Ricalibrazione minima, se necessaria.** Se V2/suite falliscono per il segno: cambiare solo chiavi (`VKEY`/default), elencate con motivo e prima/dopo; rilevatore invariato (`bceeaf72`); flag anti-scorciatoia (`frozen`, `rigid`, `escaped`, overlap ≤ 45%) rispettati. Se non si riesce: **negativo registrato**, non soglie allentate. | Must |
| AC-1308 | La pagina si apre senza errori (`nan:false`, `litPixels ≫ 0`, nessun `Uncaught`). | Must |
| AC-1309 | **Nessun numero senza evidenza** (file o comando riproducibile). | Must |

**Acceptance criteria — resa visiva (separati).** AC-1310: se la pagina cambia aspetto in modo sensibile, i fotogrammi (protocollo `capture.mjs`) vengono prodotti in `evidence-013/frames/` — *Should*. AC-1311: il giudizio estetico è **PENDING_HUMAN** (sospeso per decisione Owner); l'autore non lo promuove — *Must*.

**Risposta al punto 2 dell'Owner («non ho capito»).** Il punto riguardava: *il modello a sette pianeti può produrre Terra e Aria?* Nel ciclo 012 la risposta era «no» ma misurata sul segno sbagliato. Dopo questa correzione la stessa misura (`regimes.mjs`, AC-1306) darà la risposta valida. Quindi **non serve una tua decisione ora**: serve prima la correzione.

**UX Coherence Check.** Nessun input o pannello nuovo: non applicabile.

**Out of scope:** GA, modifica del rilevatore, sessioni umane, errore RNG (C8), tanh.

---
*Step 2 scritto dal PRODUCT OWNER — 2026-12-01.*

---

## Step 3 — Architect

[ARCHITECT]: *inline.* Letti: `forces.js`, `engine.js` (cicli di coppia, M/T, ΔU), `ledger.js`, `planets.test.mjs`, errore del segno.

**Confidence:** High sulla meccanica (segno e potenziale derivano da `F_rep=−dU/dr`); Medium sull'effetto fisico.
**Assumptions:** il segno si corregge **nell'applicazione** (`engine.js`) lasciando `pairForce` com'è documentata (positivo = repulsione): la documentazione era giusta, il motore sbagliato.

### Decomposizione
| Componente | Cambiamento |
|---|---|
| `engine.js` ciclo di coppia | `ax[i] -= dx·f/d; ax[j] += dx·f/d` (repulsione per `f>0`). M e T **non** cambiano: usano forze proprie (smorzamento relativo). |
| `forces.js` `pairPotential` | `U = −kAtt·span·(1−u)²/2` per `r0≤r<rc`; `U = −kAtt·span/2 + kRep(r0−r)²/(2r0) + exclK·r0·u³/3` per `r<r0`; `U(rc)=0`. |
| `planets.test.mjs` G-M1b-07/07b | invertiti: «inside r0 opens, outside r0 closes»; `−dU/dr` = forza del motore in tutti i tratti. |
| `tools/pair-factorial.mjs` | resta come strumento storico (le sue patch non toccano più il segno); si rilancia solo la variante discontinua/continua se serve. |
| `evidence-013/` | baseline hash nuova, misure, script. |

### Verifica del motore reale (AC-1302)
Metodo: coppia isolata (spettatori oltre `rc`, `model A`, noise=damping=flow=0, bondK=0), accelerazione da `dv/dt` su un singolo substep per `r` campionati; confronto con `−dU/dr` da `Ledger.potential` per differenze finite (h=1e-4). Non si usa `pairForce` isolata come oracolo.

### Alternative scartate
- *Invertire il segno in `pairForce` e nella documentazione.* Scartata: introduce la convenzione opposta a quella documentata ovunque (`forces.js`, pattern in memoria).
- *Lasciare il segno e dichiararlo il modello (opzione C del ciclo 012).* Scartata dall'Owner.

### Raccomandazione
Correzione minima in due punti (`engine.js`, `forces.js`) con test sul motore reale; poi rilevare l'effetto e ricalibrare **solo se serve**.

**Rischi dichiarati.** (a) overlap 0,78–0,89 con le chiavi attuali (misurato in 012): è l'effetto atteso, non un bug; (b) `Ledger.potential` è O(N²): la verifica AC-1302 usa coppie isolate, non la corsa piena; (c) i test che hanno costruito aspettative sul segno vecchio (`opt`, `population`, `detector`) possono cambiare.

---
*Step 3 scritto dall'ARCHITECT — 2026-12-01.*

---

## Step 5 — Critic

[CRITIC]: **Execution: inline.** Le critiche poggiano su una **sonda reale**: copia di `lab/` in `%TEMP%` con la correzione applicata (segno in `engine.js`, potenziale in `forces.js`); `lab/` originale intatto. Script e uscite: `evidence-013/` (`probe-pair`, `probe-scan`, `*.corrected-probe.out.txt`).

**Confidence:** High sulla correzione meccanica; Medium sull'effetto sul modello complessivo.
**Assumptions:** la sonda è identica al codice che si committerà (stesse due modifiche).

### Fatti misurati sulla sonda
| Misura | Risultato |
|---|---|
| AC-1301 direzione (coppia isolata) | `r<r0`: 0,8 → **1,21 (si apre)**; `r0<r<rc`: 2,0 → **1,74 (si chiude)** ✅ |
| AC-1302 `F=−dU/dr` sul motore reale | 6 distanze (0,5…2,8): errore relativo **≤ 2,8·10⁻¹¹** ✅ |
| AC-1303 deriva coppia isolata (2 s) | 0,36% / 0,02% / 0,03% (oscillazioni ≤3%) ✅ (con il vecchio potenziale era 153%) |
| Suite | `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0`; **`sim 24/3` e `planets 18/2`** |
| `sim` — 3 FAIL | `no global collapse` meanNN **0,197** (soglia ≥0,6); overlap max **95,4%** (soglia 45%); pinning **10,4%** (soglia 5%) |
| `planets` — 2 FAIL | G-M1b-07 / 07b: **attesi** (fissavano il difetto) |
| V2 (`detect.mjs`) | **GREEN**, 100% per fase, Fuoco↔Aria 0% |
| V0.4 (`validate.mjs`) | **constant: 10/10 sotto il 2%** (0,99–1,20%) per la prima volta; **timeline: 9,5–12,3% (RED)**; convergenza dt→dt/2→dt/4: **11,6% → 5,7% → 2,8%** |
| `regimes.mjs` (3 seed, 24 s) | fire 3/3; **air con flusso 2/3** (overlap 0,40–0,52); earth 0/3 (overlap 0,84–0,86); water 0/3 (overlap 0,61–0,64); **ordine 0/8** |
| Scansione `kAtt×s` (dist, N=300, seed 7) | overlap in Acqua: ×1 0,85 · ×0,5 0,76 · ×0,25 0,51 · ×0,1 0,43; Terra ×0,25 0,26; Aria ×0,25 0,23 |
| Planetario (kM=kT=0) | residuo relativo **49%** (era 4,6% col segno vecchio) ⚠️ |

### Finding
| ID | Finding | Severity | Mitigation |
|---|---|---|---|
| **F5-1** | **La correzione, da sola, rompe la pagina e 3 test `sim`**: la rete collassa (overlap fino a 95%). Il valore atteso nello Step 1, ma ora è misurato sui test. | **Critical** (per l'accettazione) | ricalibrare le chiavi (AC-1307) con scansione, **non** allentare le soglie dei test. |
| **F5-2** | **Il residuo V0.4 timeline resta 9,5–12,3% e il costante chiude (1,1%)**: la differenza viene dal conto `regia`. Ma la convergenza ora **scala con `dt`** (≈ ×0,5 a ogni dimezzamento): il «pavimento ~5%» del ciclo 010 (errore E-1002) era *plausibilmente* l'effetto del segno invertito. Non è dimostrato che sia l'unica causa. | Medium | rieseguire dopo la ricalibrazione; **non** dichiarare V0.4 chiuso finché timeline <2%. |
| **F5-3** | **Il ledger planetario peggiora (49%)** col segno corretto, con `kM=kT=0`: i conti `planet` (ΔU della modulazione, 20 639) sono grandi rispetto al delta. Con M/T attivi il residuo arriva a un multiplo del delta. | High | diagnosi in Step 7: la ΔU è valutata a refresh ogni 8 substep, con buche ora **negative e più profonde**; verificare che il segno di `acc.planet`/`acc.regia` sia coerente col nuovo potenziale. |
| **F5-4** | **Gli hash legacy cambiano**: AC-1202 del ciclo 012 (identità) non vale. Serve una baseline *nuova*, ma una baseline catturata dopo la **ricalibrazione** (le chiavi cambiano ancora). | Medium | catturare gli hash solo alla fine, dopo la ricalibrazione. |
| **F5-5** | **`kAtt` scalata riduce il collasso ma cambia anche la fisica dei regimi**: Terra/Aria/Acqua dipendono da `kAtt` e anche da `bondK`/`bondForm`; scalare solo `kAtt` non basta in Acqua (overlap 0,43 a ×0,1). | High | la scansione deve includere `bondK` e il clamp `K ≤ 0,6·Q`; scegliere il minimo cambiamento che soddisfa i 3 test e V2. |
| **F5-6** | **Rischio compiacenza** (la stessa istanza ha scritto test e correzione): il test che fissava il difetto è mio. | Medium | verifica già eseguita per differenze finite sul motore reale, non per rilettura. |

### Ranking
1. *Segno corretto + soglie allentate*: inaccettabile (R3 del Step 1).
2. *Segno corretto, chiavi invariate*: inaccettabile (pagina collassata).
3. **Segno corretto + ricalibrazione minima misurata**: accettabile con le mitigazioni F5-1/F5-5.

### Verdict
**Acceptable with mitigations:** correzione sì; ricalibrare le chiavi con una scansione; nessuna soglia allentata; V0.4 non dichiarato chiuso; ledger planetario da diagnosticare; baseline degli hash alla fine.

---
*Step 5 scritto dal CRITIC — 2026-12-01 (inline).*

---

## Step 6 — Destroyer

[DESTROYER]: **Execution: inline** (indipendenza solo temporale). Bersaglio: la correzione + la ricalibrazione proposta.

**Confidence:** Medium. **Assumptions:** abuso = scorciatoie di metrica (§11), soglie allentate, test indeboliti, rilevatore gabbato.

### Attack surface
| Vector | Severity | Exploitability | Hardening |
|---|---|---|---|
| **Soglie allentate per far tornare verdi i test.** Il modo più facile di «chiudere» F5-1 è portare `45%`→`95%` o `0,5·r0`→`0,2·r0` nei test `sim`. Sarebbe un falso verde. | **Critical** | High | **vietato**: i tre test `sim` si lasciano com'è; si cambiano solo le chiavi. |
| **Riconoscere «Acqua» per congelamento.** Riducendo `kAtt` e alzando lo smorzamento si ottiene una rete ferma che il rilevatore chiama Acqua (già mostrato nel ciclo 012: `meanSpeed 0,01`). | High | High | i flag `frozen` (meanSpeed<0,01) e `rigid` (strainCV<0,005) restano; si riporta `meanSpeed` di ogni punto. Nota: in sonda l'Acqua ha meanSpeed 0,039–0,044 (4× sopra la soglia). |
| **Allineare i test al nuovo comportamento senza dimostrare nulla.** Invertire G-M1b-07/07b in modo che passino *comunque*. | High | Medium | i nuovi test devono **fallire** sul segno vecchio: lo si dimostra eseguendoli sul backup (`lab-backup-pre-cycle013`). |
| **Baseline degli hash «a metà ricalibrazione».** Catturare gli hash prima di aver fissato le chiavi fa sembrare «cambiata» la baseline due volte. | Medium | High | catturare **una sola** baseline, a fine ciclo, con un file che registra commit/stato dei file (SHA-256 dei sorgenti). |
| **Chiave overfit su un seed.** Scansione fatta con seed 7: una `kAtt` scelta lì può fallire sugli altri (errore del ciclo 010). | High | Medium | scegliere su un seed e **verificare su seed riservati** (1, 42, 101…). |
| **Ledger: valore NaN o parziale.** Già avvenuto nel ciclo 012 (E-1201). | Medium | Medium | rieseguire `validate.mjs` sul codice finale. |
| **Planetario non chiude**: i risultati di G-M1c su un ledger che non chiude (49%) non sono interpretabili energeticamente. | High | High | riportare il residuo accanto a ogni risultato planetario; non usare il planetario per giudizi energetici finché non diagnosticato. |

### Fault tolerance
La correzione è in due righe + un potenziale: il rischio non è il crash ma la **conclusione sbagliata** (verde ottenuto indebolendo il controllo).

### Abuse scenarios
1. Ottenere `sim 27/0` abbassando le soglie: **vietato** e verificabile (diff dei test).
2. Ottenere «Aria raggiunta» con overlap 0,52: la soglia è 0,45; in sonda 1 seed su 3 la supera → si dichiara 2/3, non 3/3.
3. Dichiarare V0.4 chiuso perché il caso `constant` è <2%: la timeline (che è il caso d'uso) no.

### Verdict
**SURVIVES adversarial review:** **sì, con condizioni.**
- (c1) nessun test `sim` modificato; ricalibrazione solo su chiavi, con scansione su più seed;
- (c2) i nuovi test del segno falliscono sul backup (prova che non sono tautologici);
- (c3) V0.4 dichiarato per caso (constant/timeline), non aggregato;
- (c4) planetario: residuo riportato, diagnosi tentata, risultati G-M1c marcati «ledger non chiuso» se persiste;
- (c5) baseline unica a fine ciclo.

---
*Step 6 scritto dal DESTROYER — 2026-12-01 (inline).*

---

---

## Decisione dell'Owner — D-013-RECAL = B (2026-12-01)

**«b»**: tenere la fisica corretta; i 3 test `sim` (meanNN, overlap, pinning) sono dichiarati **ROSSI ATTESI**, **soglie invariate**; il ridisegno del nucleo è un ciclo successivo. Il ciclo riprende.

---

## Step 7 — Builder

[BUILDER]: **inline.** Ogni cifra ha un file in `evidence-013/` o un comando.

**Confidence:** High sulla correzione meccanica; Medium sull'insieme (il modello collassa; ledger planetario non chiuso).

### Consegnato (verificato eseguendo)
| Cosa | Dove |
|---|---|
| Segno corretto: `ax[i] -= dx·f/d; ax[j] += dx·f/d` (f>0 = repulsione) | `lab/src/sim/engine.js` |
| `pairPotential`: buca di attrazione **negativa**, `F = −dU/dr` | `lab/src/sim/forces.js` |
| Test di fisica sul motore reale: G-M1b-07 (direzione), 07b (`F=−dU/dr`, 6 distanze), 07c (deriva coppia isolata) | `lab/tests/planets.test.mjs` |
| Strumenti | `evidence-013/` (`probe-pair`, `probe-scan`, `recalib-scan`, `legacy-baseline`, `ledger-diag-planetary`) |
| Pagina ricostruita | `lab/particle-elements.html` (`seam OK`) |
| Backup pre-correzione | `%TEMP%\opencode\lab-backup-pre-cycle013` |

### Risposta ai finding di Step 5 e 6
| Finding | Esito |
|---|---|
| **F5-1** correzione rompe pagina e test `sim` | **Confermato e NON risolto** (decisione Owner B). Nessuna soglia toccata. |
| **F5-2** V0.4 | Vedi AC-1306: **constant 10/10 sotto il 2%**; **timeline RED**; convergenza ora scala con `dt`. Non dichiarato chiuso. |
| **F5-3** ledger planetario | **Diagnosi tentata, causa NON trovata.** Ipotesi testata e scartata: il ΔU delle coppie che escono da `rc_ij`. Con kM=kT=0 residuo 14% (N=300, 15 s) in tutte le varianti, anche con un solo pianeta acceso (14–21%) o con Giove spento (13%): **non** dipende da un singolo canale. La modifica di prova è stata **ripristinata** (hash di `engine.js` identico alla baseline). |
| **F5-4** hash | Baseline **unica**, catturata dopo l'ultima modifica del codice (`engine.js 07F8624F`); due esecuzioni identiche. |
| **F5-5** scansione chiavi | Vedi tabella di ricalibrazione: **nessuna** variante porta insieme i 3 test sotto soglia. |
| **F5-6** compiacenza | Verifica per differenze finite sul motore reale; test **falliscono sul backup** (c2). |
| **c1 Destroyer** nessun test `sim` modificato | **Rispettato** (`sim.test.mjs` non toccato). |
| **c3** V0.4 per caso | Riportato per caso (sotto). |
| **c4** planetario: residuo riportato | Riportato (sotto), risultati marcati «ledger non chiuso». |

### Misure sul codice finale (segno corretto)
**AC-1301/1302/1303** (coppia isolata, motore reale): 0,8 → **1,21** (si apre), 2,0 → **1,74** (si chiude); errore `F` vs `−dU/dr` **≤ 2,8·10⁻¹¹**; deriva energia **0,03%** su 2 s (col vecchio potenziale 153%).

**AC-1305 suite:** `params 22/0`, `static 4/0`, `m0 23/0`, `opt 23/0`, `population 25/0`, `detector 19/0`, `planets 21/0`; **`sim 24/3`**: `meanNN 0,197` (≥0,60), overlap max `95,4%` (<45%), pinning `10,4%` (<5%).

**AC-1304 baseline nuova** (`evidence-013/hash-baseline.after-sign-fix.json`, N=150, 20 s, due esecuzioni identiche): legacy 1/7/42 = `239a6660 2d97a838 fc2dbf60`; dist 1/7/42 = `ea1d8f5d c7da2373 6d90f29c`; `bceeaf72` invariato. (Prima: `d5ddebca 5864415a 9285f0ec / ddfa65b4 3a59a31e b3a40a9b`: cambiati **per costruzione**.)

**AC-1306 ri-misura:**
| Misura | Prima (segno invertito, ciclo 012) | Ora (segno corretto) |
|---|---|---|
| V2 (`detect.mjs`) | GREEN 100% | **GREEN 100%**, Fuoco↔Aria 0%, robustezza invariata |
| V0.4 caso **constant** | RED (5,8%) | **10/10 sotto il 2%** (0,99–1,20%) |
| V0.4 caso **timeline** | RED 5–14% | **RED 9,5–12,3%** (10 failures) |
| Convergenza dt → dt/2 → dt/4 | 10,5 → 9 → 7,1% (pavimento ~5%) | **11,6 → 5,7 → 2,8%** (scala con dt) |
| `relations.mjs` (A-018) | 12/3 | **11/4** (R1 Terra≥Acqua, R4 strainCV, R6 Aria e Acqua componente massima) |
| `population.mjs` (assortatività) | RED (0,89–1,00) | **RED** (1,00–1,03) |
| Pagina, self-test | overlap 0,35; `litPixels` 128 112 | **overlap 0,94; `litPixels` 25 027**; `nan:false`, nessun `Uncaught` |
| `regimes.mjs` (3 seed, 24 s) | fire 3/3, water 3/3, earth 0/3, air 0/3 | **fire 3/3, air-con-flusso 2/3, earth 0/3, water 0/3** |
| Ordine F→T→A→W (8 seed) | 0/8 | **0/8** |

**Il «pavimento ~5%» del V0.4:** lo scaling con `dt` ora osservato è **coerente** con l'ipotesi che fosse (almeno in parte) un effetto del segno invertito; non è una dimostrazione, e il caso timeline resta rosso per il conto `regia`.

### Tentativi di ricalibrazione (AC-1307) — non riusciti, 1 seed
| Variante | meanNN (≥0,60) | overlap max (<45%) | pinning (<5%) |
|---|---|---|---|
| segno corretto, chiavi attuali | 0,197 | 95,4% | 10,4% |
| kAtt ×0,5 su tre fasi | 0,215 | 93,2% | 7,8% |
| kAtt ×0,35/0,5/0,35 | 0,254 | 85,6% | 6,2% |
| kAtt ≈ 0 ovunque | 0,531 | 42,0% | 2,0% |
| `EXCL_CORE=6`, kAtt ×0,5 | 0,346 | 45,0% | 2,4% |

**Lettura (ipotesi):** il collasso non dipende solo da `kAtt` (con 0 resta meanNN 0,53<0,60): è il nucleo morbido a `dt=1/240`, il «rattle» già descritto in `forces.js`. Non verificato su più seed.

### Planetario con segno corretto
kM=kT=0, N=300, 15 s: residuo **14%** (ieri col segno vecchio 4,6% a N=500, 20 s: **confronto non omogeneo**, non lo cito come peggioramento certo). **Il ledger planetario non chiude**; ogni risultato planetario va letto così.

### Self-Test Log
```
Self-Test Log:
  Component: engine.js (segno) + forces.js (potenziale)
  Test method: probe coppia isolata sul motore reale (probe-pair.mjs) + planets 07/07b/07c
  Actual output: direzione OK; F vs -dU/dr <= 2.8e-11; deriva 0.03%; planets 21/0
  Expected output: AC-1301/1302/1303
  Result: PASS
  Notes: i test 07/07b falliscono sul backup pre-correzione (inside=0.17; err 2.0) -> non tautologici

  Component: suite complete + pagina
  Test method: 8 suite + build.mjs + Edge headless #selftest
  Actual output: sim 24/3 (attesi rossi, soglie invariate); altre verdi; nan:false, no Uncaught
  Result: PASS con 3 rossi attesi (decisione Owner)

  Component: baseline hash
  Test method: legacy-baseline.mjs due volte
  Actual output: identiche
  Result: PASS
```

### Non risolto (dichiarato)
(1) i 3 test `sim` rossi; (2) timeline V0.4; (3) ledger planetario; (4) Terra 0/3, Acqua 0/3 e ordine 0/8 sul modello corretto; (5) A-018 11/4 e `population` RED; (6) `kAtt` e nucleo: una sola famiglia di prove, 1 seed.

---
*Step 7 scritto dal BUILDER — 2026-12-01 (inline).*

---

## Step 8 — Optimizer

[OPTIMIZER]: **inline.** Il cambiamento è di due righe e un potenziale: **nessuna semplificazione applicata**. Nessun codice aggiunto nel ciclo oltre ai test e agli strumenti. Il tentativo di diagnosi del ledger (ramo `d ≥ pc[3]` con `pcOld`) è stato **rimosso** perché non spiegava il residuo e non era corretto in generale (verificato: hash di `engine.js` identico alla baseline).

*Costo:* non rimisurato (la correzione non cambia il numero di operazioni nel ciclo caldo). Ultimo valore noto, **ciclo 012, segno vecchio**: 1,54× (alla misura finale dello step 8 di 012) e 1,72× nella misura ripetuta durante 013: l'ambiente è rumoroso (outlier di riscaldamento), non lo uso come evidenza.

---
*Step 8 scritto dall'OPTIMIZER — 2026-12-01.*

---

## Step 9 — Scientist

[SCIENTIST]: **inline.** Verifica sul codice finale (`engine.js 07F8624F`, `forces.js CA4DB969`).

**Confidence:** Medium. Verificati la correzione e la non regressione di ciò che è automatizzabile; non verificati il comportamento visivo e la causa del collasso.

### Non-Regression Check (NRC)
Moduli toccati: `lab/` ⇒ A-016…A-023.
| NRC | Esito |
|---|---|
| A-016 `sim/params/static` | `sim` **24/3 (3 rossi attesi, D-013-RECAL=B)**; `params 22/0`; `static 4/0` ⚠️ |
| A-017 pagina | `nan:false`, `litPixels` 25 027, nessun `Uncaught`; **overlap 0,94** (collasso visibile) ⚠️ |
| A-018 `relations` | **11 PASS / 4 FAIL** (atteso 14/2; già 12/3 nel ciclo 012) ⚠️ |
| A-019 `validate` (V0.4) | **RED** (10 failures, tutte timeline); constant verde ⚠️ |
| A-020 `m0` | 23/0 ✅ |
| A-021 `opt` | 23/0 ✅ |
| A-022 `detector 19/0`, `population 25/0`, `detect.mjs` V2 GREEN, `population.mjs` RED *by design* | ✅ |
| A-023 `planets` | 21/0; baseline hash **nuova** (vedi Step 7) ✅ |

**NRC Type-A: 4 pienamente verdi (A-020, A-021, A-022, A-023); 4 con rossi dichiarati (A-016, A-017, A-018, A-019).** Nessun rosso è un test indebolito: il motivo è fisico e dichiarato.

**Attribuzione:** a differenza del ciclo 012 (hash identici), qui il cambiamento di comportamento **è causato dal ciclo**: `sim` 3 FAIL e A-017 sono effetti diretti della correzione, misurati e attesi (Step 1, Step 5 F5-1). Per A-018: R1/R4 erano già rossi; **R6 Aria/Acqua sono nuovi** (componente massima 0,18 e 0,19) e imputabili al collasso.

### Target di deploy / matrice
Nessun target di deploy. **NRC-H-009, H-010, H-011**: PENDING_HUMAN. **H-001…H-008**: PENDING. Tutti **sospesi per decisione dell'Owner** (2026-12-01); non propedeutici al GA (G-D9). Il giudizio estetico sul collasso visibile **non è dell'autore** (AC-1311).

### Verifica per criterio
| AC | Stato |
|---|---|
| 1301 / 1302 / 1303 | **Soddisfatti** |
| 1304 | **Soddisfatto** (baseline nuova, riproducibile) |
| 1305 | **Parziale**: 7 suite verdi; `sim` 3 rossi attesi per decisione Owner; test 07/07b invertiti e non tautologici |
| 1306 | **Soddisfatto** (tutte le ri-misure con file) |
| 1307 | **Non riuscito (negativo registrato)**; nessuna soglia allentata |
| 1308 | **Soddisfatto** (nessun errore; la pagina è però collassata) |
| 1309 | Soddisfatto |
| 1310 | **Non prodotto** (fotogrammi) |
| 1311 | PENDING_HUMAN (sospeso) |

### Ipotesi aperte non verificate
(1) causa del collasso (nucleo morbido vs `kAtt`): un solo seed; (2) causa del residuo del timeline e del planetario; (3) se un `dt` più piccolo o un nucleo rigido ripristinano i test (il ciclo 011 respinse il nucleo rigido; `EXCL_CORE=6` non rimisurato su più seed); (4) se V2 resterebbe verde con una nuova ricalibrazione.

---
*Step 9 scritto dallo SCIENTIST — 2026-12-01 (inline).*

---

## Step 10 — Librarian

[LIBRARIAN]: **inline.**

**Memoria:**
- `memory/decisions/2026-12-01-cycle-013-pair-sign-fix.md` (decisione + D-013-RECAL=B + D-013-HSUSP)
- `memory/errors/2026-11-30-cycle-012-pair-force-sign-inverted.md` → **aggiornato a FIXED (ciclo 013)**
- `memory/knowledge/particle-elements-forces.md` → **marcato STALE** per le misure del ciclo 006 (segno invertito)
- `memory/patterns/2026-12-01-cycle-013-verify-fix-on-real-engine.md`

**NRC:** **A-023 aggiornata** (baseline hash nuova; test 07/07b/07c; rossi attesi); nota su A-016/A-018/A-019 con i valori misurati; **H-011** invariata. *Nessun bug umano corretto* ⇒ Art. 25 non scatta; il difetto è coperto da A-023.
**Matrice di validazione:** sezione «Cycle 013 outcome» aggiunta (nessun target nuovo; H sospesi).
**Documentazione:** `docs/MAP.md` aggiornato; `docs/particle-elements/piano-attuale.md` allineato al ciclo 013.

**Close checklist:**
- [x] `metrics/summary.yaml` — `total_cycles` 13, conteggi reali, `last_updated` 2026-12-01
- [x] record di memoria scritto
- [x] fallimenti registrati (errore del segno aggiornato; ledger planetario e collasso nel record di decisione)
- [x] matrice di validazione aggiornata
- [x] `docs/MAP.md` aggiornato
- [x] ADR della decisione
- [x] `operations/`: nessun cambio di comando/ambiente
- [ ] `architecture/`: non applicabile (il progetto non ne ha per `lab/`) — *giustificato*

---
*Step 10 scritto dal LIBRARIAN — 2026-12-01.*

---

## Step 11 — Evolution Master

[EVOLUTION MASTER]: **Cycle quality score: 4/5** — il protocollo ha cambiato la conclusione: lo Step 5 ha predetto il collasso con misure su una sonda in copia, il Destroyer ha vietato la scorciatoia di allentare le soglie, e l'escalation ha trasformato un problema di taratura in una decisione dell'Owner invece di un falso verde.

**Osservazioni:**
1. **Sonda su copia prima di toccare `lab/`** (Step 5): ha permesso di misurare l'effetto *prima* di impegnarsi, e di rimandare la correzione reale finché i test non erano pronti. Pattern riusabile.
2. **Test non tautologici dimostrati sul backup** (condizione c2): ha dato prova che i nuovi test non passano per costruzione.
3. **Tre interruzioni del server**: lo stato è stato scritto in `current.md` *prima* di ogni attesa lunga (Step 7 «sospeso» + escalation). Ha funzionato; la proposta del ciclo 012 («blocco in corso del Builder») è stata applicata e ha retto.
4. **Limite:** la ricalibrazione è stata provata su **un seed** e per una sola famiglia di chiavi; l'escalation è partita su questa base. Dichiarato nello Step 7.
5. **Cognitive diversity:** single-model; la diversità è venuta dalle misure (la sonda ha contraddetto l'attesa «con kAtt basso torna a posto»).

*Nessun voto di reputazione (single-model).*

---
*Step 11 scritto dall'EVOLUTION MASTER — 2026-12-01.*

---

## Step 12 — Arbiter

[ARBITER]: Decisione finale: **ACCEPTED WITH CONDITIONS**.

**Rationale.** La correzione richiesta è fatta e dimostrata sul motore reale: direzione, `F = −dU/dr` con errore ≤ 3·10⁻¹¹, deriva di una coppia isolata dallo 153% allo 0,03%, test non tautologici (falliscono sul backup) e nessuna soglia allentata. Il rilevatore V2 resta verde e, per la prima volta, il ledger del caso costante chiude (1,1%) e la convergenza scala con `dt`, coerente con l'ipotesi che il «pavimento» del V0.4 fosse in parte il segno invertito. Il costo è reale e dichiarato: con il segno giusto la rete collassa (overlap 0,94, 3 test `sim` rossi per decisione dell'Owner D-013-RECAL=B). Non può essere ACCEPTED (PENDING_HUMAN sospesi, Art. 16) né DEFERRED (il valore informativo è consegnato e verificato).

**Conditions (riapertura con `/open-cycle` citando C-n; esito in «Condition resolution» di `archive/cycle-013.md`):**
- **C1 — Ciclo di ridisegno del nucleo** (priorità): ottenere meanNN≥0,6, overlap<45%, pinning<5% **senza** allentare i test; opzioni da misurare su più seed: nucleo di esclusione (rimisurare `EXCL_CORE=6`), `dt` più piccolo, `kAtt`. I 3 test `sim` restano **rossi attesi** finché C1 è aperta.
- **C2 — Nessun GA su questo modello** finché C1 non chiude (un GA ottimizzerebbe un modello collassato).
- **C3 — V0.4 timeline:** residuo 9,5–12,3% dal conto `regia`; ri-diagnosi con la fisica corretta.
- **C4 — Ledger planetario:** residuo ~14% a kM=kT=0, causa non trovata (ipotesi ΔU di uscita da `rc_ij` scartata).
- **C5 — Terra e Acqua 0/3 e ordine 0/8 sul modello corretto**, da rimisurare dopo C1.
- **C6 — NRC-A-018** atteso 14/2, misurato 11/4; **A-016/A-017** con rossi dichiarati: l'Owner decide l'atteso solo dopo C1.
- **C7 — Sessioni umane sospese** (D-013-HSUSP): H-001…H-011, D-111a…g, V0.4 ratifica: non propedeutiche al GA, ma restano condizione per ACCEPTED pieno.
- **C8 — Errore RNG** (`cycle-012-rng-channel-overlap…`) ancora aperto: cambierebbe gli hash `dist` dopo la nuova baseline.
- **C9 — Rilettura dei cicli 006–012:** le conclusioni fisiche precedenti vanno considerate stale (knowledge marcato).

---
*Step 12 scritto dall'ARBITER — 2026-12-01.*
