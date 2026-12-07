---
type: decision
id: D-020-LIVE
cycle: 020
date: 2026-12-03
title: "Vista \"Diretta\" implementata: il migliore di ogni generazione applicato alla scena dal controller makeLive con politica pura L3.LiveView — piano D-019-LIVE eseguito senza deviazioni"
status: accepted-with-conditions
---

# Contesto

Ciclo 019 (D-019-LIVE): piano approvato per la vista live del migliore di generazione. Ciclo 020 (Track S,
design già stabilito): implementazione T1–T8. Vincolo C-1901: nessuna deviazione strutturale — rispettato.

# Decisione (ciò che ora ESISTE nel codice)

- **`lab3d/src/ui/live-view.js`** (nuovo, puro): `L3.LiveView.decide(summary, view)` → `apply|defer|ignore`,
  geni **deep copy** (necessaria: il percorso sincrono espone riferimenti vivi — dimostrato con esecuzione),
  `gen/score/level/belowBestEver/bestEver`. Regole: non armato → ignore; `best == null` → ignore **senza
  condizione sul gen** (copre gen 0 e la finestra post-promozione); `gen <= lastGen` → ignore (dedup);
  pausa → defer; altrimenti apply.
- **`ga-panel.js`**: checkbox **"Diretta"** (default OFF); emissione `onGeneration(summary, fresh)` su
  `'started'` e `'progress'` (worker) e via `runFor(run, g, onGen)` (sincrono); **`'done'` NON emesso** (è un
  duplicato di progress salvo lo stop) — l'etichetta terminale è gestita localmente SOLO quando
  `summary.stopped` è impostato; `setLive(payload)` rende l'etichetta `.galive` (canale dedicato, mai
  `panel.message`); `setLive(null)` a ogni nuova corsa.
- **`app.js`**: `makeLive(api)` — macchina a stati `off|armato|sospeso`, dedup con reset su `fresh`
  (create E import, quest'ultimo con **applicazione immediata** del best importato), defer cancellato alla
  sospensione, resume solo se armato; `reset(..., keepCamera)` con confronto del nuovo n **prima**
  dell'assegnamento (camera preservata a parità di box, ricentrata se il box cambia); sospensione visibile su
  azioni manuali di vista; stub headless **doppi** (`app.js` stub + `#gaworker` hooks); modo `#galive`.
- **Test**: `tests/live-view.test.mjs` (19/0), `verify-page --live` (8/8, `#galive` in browser headless
  reale), `--dom` 6/6 (5 precedenti + controllo "Diretta"). Non-regressioni identiche: core 66/0, worker 9/0,
  `--ga` 7/7, scena verde (1 ciclo completo a t=36 s), seam build verde. **Zero modifiche in `sim/`, `ga/`,
  `render/`, fitness, osservatore.**

# Difetto trovato e corretto nel ciclo (E-2001)

Il dump `#galive` catturava `started.appliedGen` a fine corsa invece che all'evento 'started': il test
accusava la pagina (corretta) per un difetto del dump. Corretto catturando il valore all'evento. Lesson:
negli snapshot di dump, catturare lo stato all'evento, non alla serializzazione.

# Conseguenze

- **L'evoluzione si vede**: in `evidence-020/live-page-selftest.json` le generazioni 1–2 mostrano l'elite
  C15B e la 3 un individuo mutato (`kBond` 45,3, `gamma` 1,93) — la stessa direzione trovata dal GA nel
  ciclo 017.
- **Matrice**: L3-6 estesa e VERIFIED; L3-7 resta PENDING_HUMAN con la live view come veicolo (procedura
  NRC-H-012). Nuove voci NRC: **A-027** (Type-A), **H-012** (Type-H).
- **Costo**: ~1 reset per generazione (trascurabile); nessun nuovo timer; build sha256 B61412DE…

# Condizioni

- **C-2001 (ex C-1704/L3-7):** giudizio umano con la vista armata — procedura NRC-H-012 (aprire
  `lab3d.html`, armare "Diretta", Avvia, guardare; risponde anche a C-1701 U1/U2/U3).
- **C-2002 (ex C-1903):** il comportamento "edit cursori sovrascritti mentre armata" è dichiarato
  (tooltip); follow-up F-2 se fastidioso nell'uso reale.
- **C-2003:** follow-up F-1…F-6 di D-019-LIVE restano registrati e non scadono.

# Riferimenti

- `.swhouse/cycles/archive/cycle-020.md`, `.swhouse/cycles/evidence-020/`
- `decisions/2026-12-03-cycle-019-live-view-plan.md` (D-019-LIVE, il piano), `patterns/2026-12-03-cycle-019-view-is-not-the-evaluation.md`
- `validation/non_regression_checklist.md` (A-026, **A-027**, H-012), `validation/validation_matrix.md` (L3-6, L3-7)
- `errors/2026-12-03-cycle-020-live-dump-snapshot-defect.md` (E-2001)
