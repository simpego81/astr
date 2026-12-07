---
cycle: 028
status: closed
decision: accepted
closed: 2026-12-07
opened: 2026-12-07
track: "F - Feature (1,2,3,4,5,6,7,8,9,10,11,12). Critic/Destroyer/Scientist run inline and declared (single-session derogation D-012-EXEC)."
problem: >
  Fase 1 del piano D-026-DEPLOYONLY: portare l'algoritmo genetico di Lab3D sul server, in PHP
  (`lab3d/server/`), lasciando la fisica nel browser. Il porting deve essere DIMOSTRATO equivalente al
  riferimento JavaScript, perche' una sola decisione diversa invaliderebbe in silenzio ogni risultato
  memorizzato. Inoltre, igiene approvata dall'Owner: anonimizzare `.swhouse/instance.yaml` (repo
  pubblico) e pinnare le azioni GitHub a SHA. `exact-v1` e' approvato ma rinviato al ciclo 029.
---

# Ciclo 028 - Fase 1: il GA passa sul server (PHP), conformance dimostrata col riferimento JS

## Step 1 - Coordinator

[COORDINATOR]: **Track F.** Deliverable: il GA in PHP (`lab3d/server/src/rng·genome·fitness·ga.php`) +
un banco di conformance che ne DIMOSTRA l'equivalenza al riferimento JS
(`lab3d/server/tools/gen-vectors.mjs`, `tests/conformance.php`, `tests/run.mjs`). +
igiene: `instance.yaml` anonimizzato, azioni GH pinnate a SHA.
**Scope IN:** porting del GA (RNG, genoma, aggregazione della fitness, operatori, archivio, livelli,
budget, export); banco di conformance (fuzz + rigiocate con oracolo registrato); documentazione e
memoria del ciclo; le due voci di igiene. **Scope OUT:** la fisica (resta nel browser); gli endpoint
HTTP, il database MySQL, l'autenticazione dei contributori e la validazione dei risultati (cicli 029+);
`exact-v1` (ciclo 029); il deploy e il sito (già verdi, ciclo 027).
**Complexity: Medium-High** (il porting è meccanico ma la sua *prova* è il vero lavoro).
**NRC/H:** modulo nuovo `lab3d/server/` → item **A-031** aggiunto. Nessun file di `lab3d/src/` toccato →
nessun item Type-A esistente innescato (dichiarato, verificato con build+core+exact).
**Decisioni Owner recepite (2026-12-07):** (1) `exact-v1` **approvato**; per igiene di ciclo va isolato
in un motore (classe O) → **ciclo 029**, non qui; (2) **sì** all'anonimizzazione di `instance.yaml` e al
pinning delle azioni a SHA (fatte in questo ciclo).

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: High.**
**Valore:** il server può far evolvere la ricerca sui risultati che i browser gli inviano, senza
ricomputare la fisica — il presupposto della Fase 1. Il valore è reale solo se il server **decide come
l'originale**: per questo il deliverable *è* la prova di conformance, non solo il codice.
**Criteri di accettazione:** AC-2801 il GA gira in PHP end-to-end su una rigiocata registrata; AC-2802
la rigiocata non incontra **nessun cache miss** (ogni decisione coincide col riferimento); AC-2803 lo
stato esportato coincide campo per campo; AC-2804 i vettori fuzz per i moduli puri superano **10.000
casi ciascuno**; AC-2805 nessuna regressione nella ricerca JS (build seam + core + exact verdi); AC-2806
le due voci di igiene sono applicate.
**UX:** nessun input nuovo per l'utente in questo ciclo (è infrastruttura server).
**Out of scope:** endpoint, DB, auth, fiducia nei risultati, `exact-v1`.

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.**
**Struttura (4 moduli + banco):**
- `src/rng.php` — RNG a contatore, con `Math.imul` emulato in metà e ogni valore tenuto in `0..2^32-1`
  così `>>` PHP è lo shift logico di JS;
- `src/genome.php` — schema geni (`validate`/`random`); i geni sono **oggetti** (`\stdClass`), non array;
- `src/fitness.php` — solo `combine` (aggregazione sui seed) + `configHash` di auto-verifica;
- `src/ga.php` — popolazione, torneo, elitismo, incrocio, mutazione, reiniezione, livelli L1→L2, archivio
  Pareto-lite, storia, budget, export.
**Il confine è l'oracolo.** PHP non calcola fisica: `evalCached` cerca il risultato in una mappa
`{chiave => risultato}` fornita dall'esterno (una rigiocata registrata, o il client). La chiave è
`JSON.stringify(genes) + '#' + fidelity`, **costruita da PHP**: se una decisione diverge, la chiave
diverge e la ricerca **manca** → eccezione. Il "cache miss" è il segnale di fallimento per-operatore.
**Semantica di riferimento.** Nel JS l'archivio Pareto conserva lo *stesso oggetto* gene dell'individuo
della popolazione, quindi `promote()` che muta un gene sul posto è visibile anche nell'archivio. PHP ha
array per valore: si usano oggetti per riprodurre esattamente l'aliasing. (La rigiocata
`promote aliasing (1 generazione)` fallisce se qualcuno lo cambia in copia.)
**Prova (P-028).** (a) fuzz dei moduli puri: `Rng.unit/gauss`, `Genome.random`, `Fitness.combine`;
(b) rigiocate con oracolo reale (incluso il run d'oro 024) e oracolo sintetico (per coprire a fondo
archivio/promozione/reiniezione su ~700 generazioni); (c) confronto canonico dello stato.
**Igiene.** `instance.yaml` (macchina/operatore) anonimizzato; `actions/checkout` e `actions/setup-node`
pinnate al commit SHA (già in `deploy.yml`).

## Step 4 - Explorer

[EXPLORER]: **(run: inline, dichiarato.)** Lo spazio non è ignoto: la sorgente da riprodurre è
`lab3d/src/{sim/rng,sim/genome,ga/fitness,ga/evolve}.js`, e il run d'oro 024 è già registrato in
`.swhouse/cycles/evidence-024-parallel/run-g4-s7-p16-sel11.json` (63 chiavi di cache, 4 generazioni).
Ho misurato *dove* JS e PHP possono divergere: `Math.imul` (overflow a 64 bit), `>>>` vs `>>`,
`Math.round` vs `round()`, `-0` in JSON, `serialize_precision`, e l'ordine delle chiavi quando la chiave
è JSON. Esito dell'esplorazione: tutti i punti sono enumerabili e localizzati (2 funzioni approssimate
nel motore — fuori dal GA; il GA è puro interi+aritmetica). Nessuna incognita non gestibile.

## Step 5 - Critic

[CRITIC]: **(run: inline, dichiarato.)**
- **La prova può essere vuota (High).** Un confronto di stato può passare anche con operatori diversi.
  *Risposta:* il segnale di fallimento è il **cache miss**, per-decisione; e ho verificato che il banco
  **può fallire** mutando di proposito un canale operatore (falliscono tutte le rigiocate).
- **L'aliasing può passare inosservato (Medium).** Il primo tentativo di "rompere" il porting con una
  copia profonda dei geni **non** ha fatto fallire nessuna rigiocata esistente. *Risposta:* aggiunta una
  rigiocata mirata (`promote aliasing`, 1 generazione) che **fa** fallire solo quella copia — il
  comportamento è ora coperto da un test portante.
- **Fixture grande (Medium).** Il grande rigiocato produce un JSON di decine di MB. *Risposta:* la
  fixture è generata e **ignorata da git**; `memory_limit` alzato nel test; la forma dell'oracolo
  sintetico è ridotta ai soli campi letti.
- **Fiducia (High, ma fuori scope).** Il GA &egrave; conforme, **non** fidato: la selezione classifica sul
  punteggio di screening, quindi un risultato contraffatto sposta ancora la selezione. Dichiarato
  esplicitamente e rimandato al modello di fiducia (cicli 029+), non nascosto.
- **`exact-v1` accostato per errore (Medium).** Mescolarlo qui avrebbe reso ambigua la verifica (motore
  vs porting). *Risposta:* tenuto separato, programmato al ciclo 029.

## Step 6 - Destroyer

[DESTROYER]: **(run: inline, dichiarato.)** Attacchi eseguiti:
- **Chiave non riproducibile.** Provo a far divergere l'ordine dei geni: PHP costruisce le chiavi nella
  stessa `GENES` order; il primo vettore d'oro (C15B) combacia byte per byte. Reggerbbe solo con l'uso
  di `stdClass`/array associativi ordinati (verificato).
- **Overflow interi.** `Math.imul(0x…, 0x9e3779b1)` su valori grandi: l'emulazione in metà combacia su
  20.005 vettori, compresi seed negativi e `2^32-1`.
- **Rounding.** `valence` (intero) sotto `jsRound = floor(x+0.5)`: nessuna divergenza su 12.000 genomi.
- **Rigiocata "che passa per caso".** Una rigiocata sintetica da 700 generazioni (~20.000 operatori)
  con cache building strettissimo: nessun miss.
- **Test non portante.** Ripetuto l'esperimento di mutazione: canale operatore → rosso; copia archivio →
  rosso solo su `promote aliasing`. Il banco morde.
*Residuo dichiarato:* non ho potuto eseguire PHP 8.3 in CI (locale); vedi Step 9.

## Step 7 - Builder

[BUILDER]: **(run: inline, dichiarato.)** Deliverable eseguiti:
1. `lab3d/server/src/rng.php`, `genome.php`, `fitness.php`, `ga.php` — il GA in PHP (fisica NON portata).
2. `lab3d/server/tools/gen-vectors.mjs` — genera i vettori d'oro dal riferimento JS: fuzz
   (`Rng` 20.005, `Genome.random` 12.000, `combine` 1.500) + 8 rigiocate con oracolo (reale e sintetico).
3. `lab3d/server/tests/conformance.php` + `tests/run.mjs` — esecuzione in un comando.
4. `lab3d/server/README.md`; `.gitignore` (fixture generata).
5. **Igiene:** `.swhouse/instance.yaml` anonimizzato (`machine: workstation`, `operator: owner`);
   `.github/workflows/deploy.yml` con `actions/checkout@11d5960…` e `actions/setup-node@49933ea…` (# v4).

**Risposta a ogni finding del Critic:**
| Finding | Esito |
|---|---|
| Prova vuota | cache miss per-decisione; mutazione operatore → tutte le rigiocate rosse (verificato) |
| Aliasing non coperto | aggiunta rigiocata `promote aliasing`; la copia archivio fa fallire solo quella |
| Fixture grande | generata + git-ignored; `memory_limit -1`; oracolo sintetico ridotto |
| Fiducia fuori scope | dichiarata in D-028 e nel README del server |
| exact-v1 mescolato | separato; ciclo 029 |

**Self-Test Log:**
```
Component: lab3d/server (porting PHP)
  Test method: node lab3d/server/tests/run.mjs (PHP 8.3.37; genera golden.json dal riferimento JS)
  Actual output: Fitness::configHash dbafced1; Rng 20005/0; Genome.random 12000/0; combine 1500/0;
                 8 rigiocate 0 FAIL, nessun cache miss
  Expected: 12 PASS / 0 FAIL
  Result: PASS
Component: sensibilità del banco (mutazione deliberata)
  Test method: mutare un canale operatore in ga.php, rieseguire; poi copia dell'archivio
  Actual output: canale -> TUTTE le rigiocate falliscono con cache miss; copia -> solo "promote aliasing" (archive)
  Expected: il banco deve poter fallire
  Result: PASS
Component: non-regressione della ricerca JS (nessun file lab3d/src toccato)
  Test method: node lab3d/tools/build.mjs ; node lab3d/tests/core.test.mjs ; node lab3d/tests/exact.test.mjs
  Actual output: build "seam OK"; core 66/0; exact 30/0
  Expected: verdi
  Result: PASS
Component: igiene
  Test method: lettura di instance.yaml e deploy.yml
  Actual output: machine "workstation", operator "owner"; azioni pinnate a SHA (# v4)
  Expected: anonimizzato + pinnato
  Result: PASS
```
**Questioni non risolte (dichiarate):** PHP non è installato sui runner CI (il test gira in locale; non
wiro il banco in `deploy.yml`, che resta di solo deploy); endpoint/DB/auth non esistono ancora.

**Confidence: High** sul porting e sulla conformance (misurata); **Nulla** sulle parti non consegnate.

## Step 8 - Optimizer

[OPTIMIZER]: **(run: inline, dichiarato.)**
**Semplificato:** (1) un solo punto di ingresso ai test (`tests/run.mjs` genera e verifica in un comando);
(2) l'oracolo sintetico (fitness da hash) invece di 700 generazioni di fisica vera — la copertura pesante
costa secondi, non decine di minuti; (3) la fixture è generata, non versionata.
**Tenuto con motivo:** il **cache miss come fallimento** (è l'unico modo economico di testare per-decisione);
il confronto canonico dello stato; la rigiocata `promote aliasing` (pinnna la semantica che nient'altro vede).
**Non ottimizzato oltre:** il modello con oggetti (`\stdClass`) al posto degli array è *meno* elegante ma
*è* la fedeltà al riferimento: non va "semplificato".

## Step 9 - Scientist

[SCIENTIST]: **(run: inline, dichiarato.)** Metodo: **esecuzione** + verifica della sensibilità del banco.
- **Eseguito:** `node lab3d/server/tests/run.mjs` (PHP 8.3.37) → **12 PASS / 0 FAIL**; `build.mjs`
  (seam OK), `core.test.mjs` (66/0), `exact.test.mjs` (30/0). Evidenza in `cycles/evidence-028/`.
- **Risultato chiave:** il GA in PHP riproduce il riferimento JS **decisione per decisione** su 8
  rigiocate (incluso il run d'oro del ciclo 024 e una corsa di 700 generazioni a livello 2, ~20.000
  chiamate agli operatori), senza un solo cache miss; `configHash` coincide (`dbafced1`).
- **Sensibilità (anti-test-vuoto):** mutare un canale operatore fa fallire **tutte** le rigiocate; copiare
  i geni in archivio fa fallire **solo** `promote aliasing`. Il banco è portante.
- **Non regressione:** nessun file di `lab3d/src`, `src/`, `site/`, `tests/` di progetto toccato →
  nessun item NRC esistente innescato (dichiarato, con build+core+exact verdi).
- **Nuovo target:** **L3-10** (GA del server conforme al riferimento JS) → **VERIFIED**.
```
Target: L3-10 - PHP GA == JS reference
Reachable by automation: YES
Verification method: node lab3d/server/tests/run.mjs -> 12 PASS / 0 FAIL, no oracle cache miss (evidence-028/conformance.txt)
Status: VERIFIED
```
**Limiti:** PHP 8.3.37 misurato in locale (non su un runner CI); la conformance riguarda l'*algoritmo*,
non la *fiducia* nei risultati; il server HTTP/DB non esiste ancora.
**Confidence: High** sulla conformance; **Medium** su "girerà identico su InfinityFree" (stessa famiglia
PHP 8.x, ma non ancora deployato: dichiarato).

## Step 10 - Librarian

[LIBRARIAN]: Memoria: decisione **D-028-SERVERGA** (`decisions/2026-12-07-cycle-028-server-ga-php-port.md`),
pattern **P-028-CONFORMANCE** (`patterns/2026-12-07-cycle-028-js-php-conformance-oracle-replay.md`),
conoscenza **K-2801** (`knowledge/2026-12-07-js-php-numeric-parity.md`), errori **E-2801/E-2802**
(`errors/2026-12-07-cycle-028-conformance-harness-incidents.md`). NRC: aggiunto **A-031** e la riga di
modulo `lab3d/server/`. Matrice: **L3-10 aggiunto** + sezione esito ciclo 028. Documentazione:
`docs/MAP.md` (server/, D-028, P-028, K-2801, E-2801/2, evidence-028), `docs/lab3d/stato.md` (sezione
ciclo 028 in linguaggio piano). Evidenza: `cycles/evidence-028/`.

**Close checklist:**
- [x] `metrics/summary.yaml`: `total_cycles` 28, `cycles_by_status` (decided 19), `memory_entries`
  (decisioni 28, pattern 20, errori 26, conoscenza 5), `last_updated` 2026-12-07
- [x] almeno una voce di memoria scritta (D-028, P-028, K-2801, E-2801/2802)
- [x] fallimenti del ciclo registrati (E-2801/E-2802: canale di misura rotto due volte)
- [x] matrice di validazione aggiornata (**L3-10 aggiunto**, esito ciclo 028)
- [x] Documentazione: `docs/MAP.md` e `docs/lab3d/stato.md` aggiornati; NRC-A-031 aggiunto

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 4.** Il ciclo consegna una proprietà *dimostrata* (equivalenza per-decisione)
invece di una proprietà *asserita*, e lo fa con un meccanismo riusabile (l'oracolo + il cache miss,
P-028). Ha inoltre **verificato che la propria prova potesse fallire** (mutazione deliberata) e ha
**scoperto e coperto** una lacuna reale (l'aliasing dell'archivio, invisibile ai test esistenti). Onestà:
la conformità è distinta dalla fiducia (dichiarato, rimandato). Limite: niente CI PHP, niente endpoint/DB.
Nessuna nomination (un solo agente-modello produce tutte le voci, per la deroga a sessione singola).

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED.**
**Rationale:** il deliverable dichiarato (GA in PHP) esiste ed è **dimostrato** equivalente al riferimento
JS su vettori estesi (20.005 + 12.000 + 1.500 casi; 8 rigiocate, incluso il run d'oro 024 e 700
generazioni a L2) senza un solo cache miss; il banco è **portante** (le mutazioni deliberate falliscono
come previsto) e la non-regressione della ricerca JS è verde (build seam, core 66/0, exact 30/0). Le due
voci di igiene approvate sono applicate. Nessun `PENDING_HUMAN`: la verifica è interamente automatica.
**Condizioni/seguiti (non bloccanti):**
- **C-2801** `exact-v1` **approvato dall'Owner e programmato al ciclo 029** (modifica di motore, classe O:
  nuovo `ENGINE_VERSION` + sostituzione dell'oracolo `ref/engine-ref.js` per la regola NRC-A-029).
- **C-2802** la **fiducia** nei risultati contribuiti (validazione, sentinelle, conferma locale) è il
  modello di D-026 e resta lavoro dei cicli 029+; la conformance **non** è fiducia.
- **C-2803** la fixture `tests/golden.json` è generata e git-ignored: **va rigenerata** ogni volta che il
  riferimento JS cambia intenzionalmente (il banco lo fa in automatico).
- **C-2804** PHP non è sui runner CI: il banco gira in locale; valutare l'aggiunta a una CI del server
  quando esisterà il server (senza toccare `deploy.yml`, che resta di solo deploy).
**Riapertura:** ogni ciclo che modifica `lab3d/src/{sim/rng,sim/genome,ga/fitness,ga/evolve}.js` o adotta
`exact-v1` deve rieseguire `node lab3d/server/tests/run.mjs`; se fallisce, si apre un ciclo Sprint che
cita cycle-028.
