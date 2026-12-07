---
type: decision
record: ADR-style
instance: astr
cycle: 006
date: 2026-11-29
title: "Particle Elements: motore unico con modelli A/B/C, rottura S1, Canvas 2D, file singolo"
status: deferred (cycle 006 outcome DEFERRED per gate umano §18; decisions stand)
owner: ARCHITECT/CRITIC (Steps 3/5), recorded by LIBRARIAN (Step 10)
supersedes: none
---

# ADR — Laboratorio Particle Elements (ciclo 006)

**Contesto.** La specifica `particle_elements_simulation_spec.md` chiede **un solo sistema di
particelle** che attraversi Fuoco → Terra → Aria → Acqua → rottura → Fuoco come regimi **emergenti**,
confrontando **≥3 modelli dinamici** prima di sceglierne uno. Il deliverable è un laboratorio
interattivo client-side. Vincolo ereditato: `src/`, `site/`, `transiti.html`, `vendor/`, `tests/`,
`tools/` sono **congelati** (non si toccano per questo ciclo) → il nuovo codice vive sotto `lab/`.

## Decisioni

### D-601 — Canvas 2D + JavaScript vanilla; niente p5.js/Processing
Il laboratorio usa **Canvas 2D** e script classici. p5.js/Processing sono respinti: aggiungono una
dipendenza e una build, mentre il dominio richiede un controllo esplicito di sub-step e limitatori
(§19). WebGL resta un'opzione **solo se** il benchmark in browser reale (P5) mostrasse che Canvas 2D
non regge N=500/1000.

### D-602 — Un solo file, script classici (niente moduli ES)
La pagina è **un file HTML autonomo** che si apre con doppio click (`file://`). I moduli ES esterni
non funzionano da `file://` senza flag (misurato negli spike) → le sorgenti sono IIFE che si
registrano su un namespace globale `PE`, concatenate da `lab/tools/build.mjs`. Un mini-bundler ESM
resta possibile in futuro, non necessario ora.

### D-603 — Un motore, A/B/C come famiglie di coefficienti + canali locali
Non tre simulatori: **un** motore con flag di modello. **A** = regia globale, nessun canale locale;
**B** = la famiglia delle forze è **fissa** (media delle quattro fasi), regimi dai canali locali +
smorzamento pianificato; **C** = regia completa + canali locali (noise/attratti dalla densità/energia
interna). Ablazioni per canale (es. Aria con `flow=0`) e pari budget di taratura.

### D-604 — Euler semi-implicito, dt = 1/120, tetto 4 sub-step
Passo fisso con accumulatore, tetto di **4 sub-step** per frame; il tempo reale in eccesso è
**scartato e contato** (`safety.lostTime`), mai reimmesso (niente spirale). I limitatori (v, a,
bordo) sono **ultima risorsa** e **visibili**.

### D-605 — RNG a contatore (hash), niente `Math.random`
`unit(seed, step, id, channel)` e un quasi-gaussiano (somma di 3 uniformi). Rende il motore
deterministico e riproducibile su qualunque macchina. Il rumore OU resta un'opzione futura.

### D-606 — Confronto S1/S2/S3/S4, con S1 scelta dai dati
Quattro modelli di rottura: **S1** energia interna (attivazione), **S2** elastica pura (controllo
negativo), **S3** attuatore (il riposo si accorcia → energia elastica reale), **S4** fatica. Il
confronto (e l'ablazione a parametri **congelati**) mostra che **S1** rompe per crescita dello stato,
non per una soglia abbassata dalla regia. Scelta: **S1**.

### D-607 — Pool di legami a capacità fissa + tetto di coordinazione + isteresi + cooldown
I legami vivono in un pool SoA (indici, non oggetti) con `Map` chiave→slot e liste di adiacenza.
Formazione con isteresi, età minima, **cooldown per coppia** dopo una rottura (anti-sfarfallio).

### D-608 — Forma della forza: nucleo soft-core + coesione con distanza d'equilibrio
Forza a coppia `f(r)`: repulsione `kRep·(r0−r)/r0` per `r<r0`; attrazione `−kAtt·(1−u)` per
`r0≤r<rc`. L'equilibrio `r*=r0·(1−kAtt/kRep)` è l'intero meccanismo anti-collasso: con
`kAtt<0.6·kRep` nessuna coppia si assesta sotto ~0.4·r0. Pareti **morbide** ai bordi.

### D-609 — Ordine emergente prima; potenziale periodico solo come ripiego dichiarato
L'Acqua deve diventare una rete **ordinata** per emergenza. Il risultato sperimentale (L1) è che con
la sola attrazione a coppie la rete è **connessa e stabile ma non più ordinata** dell'Aria: il
ripiego (termine angolare / potenziale periodico debole) è **rimandato** e dichiarato, non nascosto.

### D-610 — Motore → snapshot immutabile → renderer; legami a fasce di alpha
Il renderer legge solo uno snapshot immutabile. I legami sono disegnati in **fasce di alpha**
(poche stroke, non una per legame); le particelle con **sprite** pre-renderizzato (`lighter`) e un
nucleo solido, senza gradiente/ombra per particella. `shadowBlur` resta dietro l'interfaccia, non
cablato.

### D-612 — Seam di export `runHeadless(config, opts, onFrame)`
`lab/src/render/export.js` avanza il motore per **tempo simulato** (indipendente dal frame-rate) e
consegna al chiamante frame numerati + snapshot. L'encoding/trasporto è del chiamante. La pipe
PNG→ffmpeg è verificata negli spike; **non cablata nella pagina**, perché il CSP della pagina è
`connect-src 'none'` (zero rete, corretto).

### D-613 — Tre artefatti
(1) il laboratorio HTML versione 1; (2) `lab/tools/experiment.mjs` (confronto modelli); (3)
`lab/src/render/export.js` + la pipe frame. Nessun web worker, nessuna build a runtime.

## Conseguenze
- **Positive:** un deliverable nuovo, senza dipendenze, con nucleo puro deterministico e 43 test
  verdi; le decisioni sono misurabili e le ablazioni provano le affermazioni chiave.
- **Costo/limite:** R4 (ordine d'Acqua) **non** raggiunta; ~19% di coppie sovrapposte nel Fuoco;
  S3/S4 non esercitate; benchmark GPU e approvazione estetica `PENDING_HUMAN`.
- **Rischio residuo:** l'estetica e la scelta del modello appartengono al committente (§18) → ciclo
  **DEFERRED**, non ACCEPTED.

## Evidenza
- Suite: `sim 26/0`, `params 13/0`, `static 4/0`. Build `seam OK`, pagina 78.895 B, SHA-256
  `CC6C6C5F476B62FCF2BAC7CE2E25E018B3AB51B00EE3E2613BC9E0B0962E0A4B`.
- Browser (Edge 158 headless): 0 errori console; canvas dipinto (440.736 px accesi); 5 fotogrammi.
- Relazioni R1–R7: **14/16** su seed 1–5 e su seed riservati 101–110; **R4 FAIL** riproducibile.
- Confronto A/B/C: **C** migliore (A congela la rete senza rottura; B non disperde in Fuoco).

## Cross-references
- Pattern: `memory/patterns/particle-force-model-and-regimes.md`
- Conoscenza: `memory/knowledge/particle-elements-forces.md`
- Errore: `memory/errors/2026-11-29-cycle-006-missing-state-fields.md`
- Errore/spike: `memory/errors/2026-11-29-cycle-006-spike-environment-notes.md`
- Ciclo: `.swhouse/cycles/archive/cycle-006.md`