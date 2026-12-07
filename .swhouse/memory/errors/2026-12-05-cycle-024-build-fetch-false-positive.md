---
occurred_at: 2026-12-05 (riprenda del ciclo 024)
what was attempted: node lab3d/tools/build.mjs dopo le modifiche del ciclo 024 (pool parallelo)
what was observed: "BUILD FAILED: `fetch(` found in pure module lab3d/src/ga/evolve.js" — il gate di purezza
  del build (FORBIDDEN include la stringa 'fetch(') cattura il nome della nuova funzione privata
  `prefetch(` come falso positivo. La sessione interrotta aveva lasciato il build ROTTO: le suite Node
  passavano (caricano i sorgenti via load.mjs, non il bundle) ma la pagina non si assemblava più.
cycle: 024
root cause: scelta del nome `prefetch` collidente con il pattern letterale del gate; nessun run del build
  prima dell'interruzione della sessione.
resolution: rinominata la funzione privata `prefetch` -> `precompute` in evolve.js (non esportata, nessun
  impatto sull'API); il gate resta intatto (un vero `fetch(` verrebbe ancora rifiutato).
lesson: dopo ogni modifica a un modulo puro, eseguire SUBITO node lab3d/tools/build.mjs, non solo le
  suite Node: il gate del build e' l'unico che vede il bundle assemblato (le suite carichi i sorgenti
  sciolti via load.mjs e non accorgersene).
---
