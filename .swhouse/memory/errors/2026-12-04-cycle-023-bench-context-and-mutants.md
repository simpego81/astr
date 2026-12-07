---
type: error
id: E-2301
cycle: 023
date: 2026-12-04
title: "First bench used vm.createContext for the reference engine: 4x biased timings; and two surviving mutants showed holes in the exactness test"
---
Detected in the same cycle (A/A showed ref 0.16 vs cur 0.17 ms only after switching to a shadowed `globalThis` in the main context; before, timings were off by ~4x). Surviving mutants: "cell list break" was rewritten into an equivalent mutant (dropped), and "brk not cleared" needed genes with `sBreak=1.3` so that bonds really break (C15B breaks 35 bonds in 2400 substeps, with sBreak 10 the stale buffer was harmless). Fixed by the gene variants in `exact.test.mjs`. Lesson in P-023-BENCH.
