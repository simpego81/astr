---
cycle: 023
status: closed
decision: accepted-with-conditions
closed: 2026-12-04
opened: 2026-12-04
track: "M - Standard (implementazione tappe 0-1 del piano D-022-SCALE; Explorer e Destroyer omessi: lo spazio di progetto e' chiuso dal ciclo 022, la superficie avversariale non esiste)"
problem: >
  Piano D-022-SCALE, tappe 0-1. Tappa 0: misure mancanti (motore caldo a 2000/5000, costo del render) e banco di
  prova permanente. Tappa 1: ottimizzazioni ESATTE del motore (stato identico bit a bit) per andare oltre i mille oggetti.
---

# Ciclo 023 - Misure e ottimizzazioni esatte del motore (tappe 0-1)

## Step 1 - Coordinator

[COORDINATOR]: **Track M.** Il design e' deciso dal ciclo 022 (C-2201..C-2203); qui si implementa. Explorer e Destroyer omessi (motivo sopra). Indipendenza: tutti i passi inline, dichiarato.

**Scope IN:** `lab3d/src/sim/engine.js` (solo ottimizzazioni che lasciano lo stato identico); nuovo `lab3d/tests/ref/engine-ref.js` (copia congelata del motore del ciclo 022, serve da riferimento); nuovo `lab3d/tests/exact.test.mjs` (T1, T9); nuovo `lab3d/tools/bench.mjs` (T6, banco permanente); doc/memoria.
**Scope OUT:** `observer.js` (hash 704f3459), `fitness.js`, GA, `render/` (salvo che il ciclo mostri che serve: in tal caso e' tappa 3), qualsiasi cambio di fisica (E-only).
**Vincolo:** `ENGINE_VERSION` resta `lab3d-engine/1` finche' lo stato e' identico (se un test mostra una differenza, l'intervento esce).
**C-2203:** la tappa 0 (misure) precede la modifica del motore: eseguita per prima.
**Complexity: Medium.** **NRC/H-item:** nessun H nuovo; Type-A di non regressione (core 66/0, worker 9/0, stream 34/0, `--ga`, `--live`, `--stream`, `--dom`).

## Step 2 - Product Owner (criteri, ereditati dal ciclo 022)

[PRODUCT OWNER]: AC-X (stato identico bit a bit, N 200/1000/5000), AC-P (misura freddo e caldo contro la base della stessa sessione), AC-R (non regressione), AC-O (onesta' sui limiti). Il criterio AC-P "N=5000 a 1x" **non e' di questa tappa**: richiede le tappe 3-4 (dichiarato nel Step 3).

## Step 3 - Architect

[ARCHITECT] (inline): interventi E1-E3 del piano, nessuna scelta nuova. Ordine delle operazioni di somma invariato, quindi la prova giusta e' l'hash. Scartati in questo ciclo: bitset per `bonded()` e riscrittura dei legami in array (stima 1,1-1,2x, il profilo mostra `bonded` al 3,7% dopo E1); riordino spaziale e Verlet (classe O, ciclo 026).

## Step 7 - Builder

[BUILDER] (inline).
**Tappa 0 (prima di toccare il motore, C-2203):** `tools/bench.mjs` + baseline. Il primo bench era **sbagliato**: il riferimento caricato con `vm.createContext` era ~4x piu' lento (lookup di `Math` in un globale contestualizzato). Corretto con `globalThis` oscurato nel contesto principale; controllo A/A (stesso codice due volte) = 0,92-1,04 (`evidence-023/bench-AA-control.txt`).
**Tappa 1:** `src/sim/engine.js` -> ciclo delle coppie in linea (niente closure), 27 teste di cella raccolte una volta per cella, scarto delle coppie oltre `max(1, rForm^2, rAtt^2)` prima di ogni ramo, `break` al primo `j <= i` (le liste di cella sono strettamente decrescenti: verificato da un test), `bonded()` scandisce la lista di adiacenza piu' corta, buffer `nbh`/`brk` riusati. `tests/ref/engine-ref.js` = copia congelata del motore del ciclo 022 (oracolo). `tests/exact.test.mjs`, `tests/load.mjs` (`loadRefEngine`, `loadCurEngine(transform)`).
**Non modificati:** `observer.js`, `fitness.js`, GA, `render/`. `ENGINE_VERSION` invariata.

## Step 8 - Optimizer

[OPTIMIZER] (inline): profilo dopo E1 a N=2000 caldo: `substep` 80% (il ciclo delle coppie), closure di scarica 4%, `bonded` 3,7%, `buildGrid` 2%, GC 0,5%. Il GC e `bonded` non sono piu' il collo: E2 (legami in array) rende meno di ~5%, non vale il rischio. Il costo ora e' il numero di coppie candidate (solo ~14% utili): e' lavoro per la classe O (celle piu' fini, Verlet), non E.

## Step 9 - Scientist

[SCIENTIST] (inline; nessuna fresh-context, dichiarato). Evidenza eseguita:
- `exact.test.mjs` **30/0**, `--long` **35/0** (N=5000 anche con stato caldo di 2000 passi, N=1000 a 2400 passi); varianti di geni (senza attrazione, valenza 2, altri raggi, legami che si spezzano per allungamento) che cambiano davvero lo stato rispetto a C15B (test non vacuo); scatole piccole/dense; eventi di scarica identici.
- **Mutanti del codice ottimizzato (T9):** inizialmente **2 su 4 sopravvissero** (uno era equivalente, uno richiedeva geni con `sBreak=1.3` perche' C15B rompe solo 35 legami): colmato il buco, ora 4/4 catturati. Errore E-2301, pattern P-023-BENCH.
- **Prestazioni** (mediana di 5, ref e cur alternati, stessa sessione; `bench-E1.json`): freddo 2,7/2,1/2,4/2,4/2,2x e caldo 1,9/2,0/2,1/2,0/2,0x per N = 200/500/1000/2000/5000. Esponente di scala invariato (~1,3): e' un fattore costante, non una complessita' migliore.
- **Render** (CPU per frame, 0,02/0,07/0,34/0,89 ms a N=200/1000/2000/5000): non e' il collo.
- **Non regressione:** core 66/0, worker 9/0, stream 34/0, live-view 19/0; `--ga` 7/7, `--live` 8/8, `--stream` 10/10, `--dom` 8/8; fitness reale seme 11 N=200 60 s = score 0,982, 4 cicli, FTAWFTAWFTAWFTAWF (identico al ciclo 022); osservatore 704f3459; build + seam OK.
- **`--dom`:** un check ("blob Worker spawned and answered started") fallisce a volte: 1/5 con il motore nuovo, **1/10 con il motore vecchio rimesso** -> instabilita' preesistente del tempo virtuale, non regressione.
**Limiti dichiarati:** tempi solo Node/V8 su questa macchina, non nel browser dell'Owner; a N=5000 caldo il passo costa 12,6 ms contro un budget di ~4 ms per il tempo reale (1x): **AC-P per N=5000 NON e' raggiunto** (richiede tappe 3-4).

## Step 10 - Librarian

[LIBRARIAN]: memoria: `decisions/2026-12-04-cycle-023-exact-engine-optimisation.md` (D-023-EXACT), `patterns/2026-12-04-cycle-023-benchmark-honesty.md` (P-023-BENCH), `errors/2026-12-04-cycle-023-bench-context-and-mutants.md` (E-2301). NRC-A-029 aggiunto (+ riga di storico). `docs/MAP.md` e `docs/lab3d/stato.md` aggiornati. Matrice di validazione: nessun target aggiunto/rimosso. Evidenza in `cycles/evidence-023/`. Metriche: 23 cicli, decisioni 24, pattern 16, errori 24.

## Step 11 - Evolution Master

[EVOLUTION MASTER]: **Quality 4.** Il valore sta nei due errori scoperti dal metodo e non dall'esito: il bench con riferimento falsato (colto dal controllo A/A) e i mutanti sopravvissuti (colti dal T9 sul codice ottimizzato). Senza il controllo A/A il ciclo avrebbe dichiarato uno speedup di 4x non reale. Limite: passi inline senza contesto fresco.

## Step 12 - Arbiter

[ARBITER]: **Decisione: ACCEPTED WITH CONDITIONS.**
**Rationale:** AC-X soddisfatto con evidenza forte (stato identico fino a N=5000 con stato caldo, mutanti catturati); AC-R soddisfatto; il guadagno ~2x e' misurato con controllo A/A. L'obiettivo finale (N=5000 a 1x) non e' raggiunto, ma non era l'obiettivo di questa tappa.
**Condizioni:** C-2301 tempi solo Node su questa macchina; C-2302 check `--dom` instabile e preesistente; C-2303 `tests/ref/engine-ref.js` e' l'oracolo congelato: non si modifica, si sostituisce solo con motivo registrato; C-2304 le tappe 2-5 restano obbligatorie per N=5000 a 1x.