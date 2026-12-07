---
type: pattern
id: P-023-BENCH
cycle: 023
date: 2026-12-04
title: "Benchmark honesty: A/A control first, same load path for both sides, interleaved, cold AND warm"
---
- Run the SAME code on both sides first (A/A): it showed 0.92-1.04, so any speedup under ~1.1x is noise here.
- Load both engines the same way. `vm.createContext` made the reference ~4x slower (global `Math` lookups in a contextified global) and would have reported a fake 4x speedup; the first bench also showed ref < cur by an order of magnitude for the same reason.
- Interleave ref/cur repetitions in one session, report median/min/max; measure cold (no bonds) and warm (bonds formed, cost doubles).
- An exactness test needs mutants of the OPTIMISED code: two of four first mutants survived (a no-op mutation and a path the default genes never exercise: stretch-break of bonds). Add genes that make the path run, and assert the genes really change the state (non-vacuous).
