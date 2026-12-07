---
type: decision
id: D-019-LIVE
cycle: 019
date: 2026-12-03
title: "Vista live del migliore di generazione: piano dell'intervento (evento di generazione + politica pura live-view + stato in app), riproduzione indicativa etichettata, zero modifiche a sim/ga"
status: accepted
---

# Contesto

L'Owner vuole **vedere l'evoluzione** del GA nel browser: alla fine di ogni generazione la scena 3D deve
mostrare automaticamente il miglior individuo che percorre il ciclo Fuoco→Terra→Aria→Acqua. Scelta
esplicita alla domanda del Coordinator: target = "best live per generazione" (LA scena 3D, non una
finestra secondaria — risolve E-1-4) e perimetro sessione = **solo analisi e piano**; l'implementazione
è il ciclo successivo, previo via dell'Owner.

Il GA gira già in pagina (D-017-GA): il worker invia `progress` per generazione e la `summary` porta
già `best.genes` e `bestEver` (`evolve.js:113-118`); l'hook `onApplyGenes` esiste (`app.js:100-103`).
L'intervento è quindi di **visualizzazione**, non di algoritmo.

# Decisione (piano approvato, ciclo 019)

**Struttura (Approach A dell'Architect, con le mitigazioni obbligatorie A-1…A-10 del Critic e le
semplificazioni dell'Optimizer):**
- **Trasporto** (`src/ui/ga-panel.js`): emissione `hooks.onGeneration(summary)` su `'started'` e
  `'progress'` (worker) e via `runFor(run, g, onGen)` (sincrono, API già esistente — `evolve.js:262`);
  il `'done'` non passa dall'app: il pannello gestisce da solo l'etichetta terminale. Checkbox
  "Diretta" default OFF (`onLiveToggle`).
- **Politica pura** (`src/ui/live-view.js`, nuovo, no DOM): `decide(summary, view) →
  {apply|defer|ignore, genes(deep copy), gen, score, level, belowBestEver}`. Regole in ordine:
  modo≠armato → ignore; `best==null` → ignore (nessuna condizione sul gen — copre gen 0 **e** la
  finestra post-promote); `gen <= lastGen` → ignore; pausa → defer; altrimenti apply.
- **Esecuzione** (`src/app.js`): macchina a stati `off|armato|sospeso`; `applyLive` = setGenes +
  `reset(..., {keepCamera})` con confronto del nuovo n **prima** dell'assegnamento + etichetta;
  precedenza **pausa > sospensione > dedup > applicazione**; il defer si cancella alla sospensione e
  si applica al ripristino solo se armato; azioni manuali di vista sospendono con motivo visibile;
  stato terminale su corsa ferma; **deep copy alla ricezione** (nel percorso sincrono i geni della
  summary sono un riferimento vivo: verificato con esecuzione, probe c019).
- **Resume (DEC-1):** su `'started'` l'app azzera `lastGen`/etichetta e **applica subito** il best se
  presente — a differenza del create (best null a gen 0), l'import ripristina la pop **con i
  punteggi**: verificato con esecuzione (`importRun → summary.best != null`, geni identici per byte).
- **Etichetta onesta (`.galive`, canale dedicato — mai `panel.message`, slot singolo last-write-wins):**
  modo; gen/punteggio/livello dell'individuo mostrato; fedeltà della vista (N/seed) e del punteggio;
  "riproduzione indicativa"; flag "sotto il massimo storico" (la generazione dopo la promozione L1→L2
  può essere sotto il bestEver: regressione vs cambio livello — il livello è nell'etichetta).

**Vincoli rispettati per costruzione:** zero modifiche in `sim/`, `ga/`, fitness, osservatore (AC-3);
il live è read-only rispetto alla corsa (AC-4); nessun nuovo messaggio worker, nessun timer.

**Test pianificati:** `tests/live-view.test.mjs` (rami della politica, immutabilità post-deep-copy);
modo `#galive` + `verify-page --live` (integrazione sincrona leggibile con `--dump-dom`); stub **doppi**
headless (`app.js:99` += `setLive`; `#gaworker` += `onGeneration`/`onLiveToggle`); matrice completa
(worker 9/0, core 66/0, `--dom` 5/5+1, `--ga` 7/7, scena 6/6) + nuova voce NRC Type-A e procedura
L3-7/C-1704 aggiornata per usare la vista live.

# Alternative scartate (con motivo, dall'intero ciclo)

- **B — pannello applica direttamente via `onApplyGenes`**: ricentra la camera a ogni generazione, non
  vede la pausa, politica non verificabile; ogni riparazione converge in A.
- **C — nuovo messaggio worker**: viola AC-3, zero informazione nuova, rompe il protocollo congelato
  (NRC-A-026).
- **Explorer 1 — finestra GA secondaria**: non è LA scena (Owner); costo permanente di un secondo
  renderer. Follow-up F-4.
- **Explorer 4 — modo `#live` via URL come sostituto**: non serve la sessione interattiva; perdita di
  corse lunghe. Follow-up F-3 (con auto-export), candidato veicolo per L3-7 su corse lunghe.
- **Explorer 5 — piano minimo inline**: stessi edge case con meno protezione; l'etichetta dedicata e i
  test dei rami sono inevitabili (E5-1/E5-2).
- **Explorer 2/3 — trigger pull dal loop rAF / taglio al confine di ciclo**: follow-up F-1 componibili
  su `decide`; il taglio al confine ha l'ordine di precedenza già definito (pausa > sospensione >
  confine > tetto).

# Conseguenze e condizioni

- **Baseline registrata per il ciclo di implementazione:** worker 9/0, core 66/0 (eseguiti nello
  Step 9); probe 7/7 sui claim novel.
- **C-1901:** l'implementazione segue questo piano **senza deviazioni strutturali**; deviazioni →
  nuovo ciclo o nota in `current.md` con motivo.
- **C-1902:** L3-7/C-1704 resta `PENDING_HUMAN`; la procedura va aggiornata (T8) per usare la vista
  live come veicolo del giudizio visivo dell'Owner.
- **C-1903:** comportamento edit-cursori mentre armato **dichiarato** (DEC-8), follow-up F-2 se
  fastidioso nell'uso reale.
- **Stima:** ~300–400 righe (di cui ~140 di test), complessità Low-Medium.

# Riferimenti

- `.swhouse/cycles/archive/cycle-019.md` (piano completo con task T1–T8 e decisioni DEC-1…DEC-10)
- `patterns/2026-12-03-cycle-019-view-is-not-the-evaluation.md`
- `decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md` (D-017-GA), `decisions/2026-12-02-cycle-018-ga-confirmation-on-10-held-out-seeds.md`
- `.swhouse/memory/validation/non_regression_checklist.md` (NRC-A-026), `validation_matrix.md` (L3-6, L3-7)
