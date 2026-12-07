---
type: decision
id: D-023-EXACT
cycle: 023
date: 2026-12-04
title: "Lab3D engine: exact optimisation of the pair loop (about 2x at every N, state bit-identical) + frozen reference engine + permanent bench"
status: accepted
---

# Context
D-022-SCALE stage 0-1. The Owner wants N > 1000 (target ~5000). Profile of the cycle-022 engine: 56% of the time in `forPairs`, 18% in the force closure, 8% GC, 7% `bonded()`.

# Decision
- `src/sim/engine.js` `substep`: the pair loop is inlined (no closure), the 27 neighbour-cell heads are gathered once per cell, pairs farther than `max(1, rForm^2, rAtt^2)` are dropped before any branch, the cell lists are walked with `break` at the first `j <= i` (the lists are strictly descending: buildGrid pushes ascending at the head; this is asserted by a test), `bonded()` scans the shorter adjacency list instead of a Map lookup, scratch buffers `nbh`/`brk` are reused. Same pairs, same order, same arithmetic -> `ENGINE_VERSION` stays `lab3d-engine/1`.
- Oracle: `tests/ref/engine-ref.js` = frozen cycle-022 engine, loaded through `loadRefEngine()` with `globalThis` shadowed (not `vm.createContext`: a contextified global makes Math.* about 4x slower and biased the first bench).
- Bench: `tools/bench.mjs`, current vs reference interleaved, cold and warm, median of 5. A/A control (same code twice) gave 0.92-1.04 before any change.

# Evidence (Node 26, one core, C15B, density constant)
| N | cold ms/substep ref -> cur | warm ref -> cur | speedup cold / warm |
|---|---|---|---|
| 200 | 0.177 -> 0.065 | 0.313 -> 0.164 | 2.7 / 1.9 |
| 1000 | 2.85 -> 1.16 | 4.57 -> 2.13 | 2.4 / 2.1 |
| 2000 | 5.70 -> 2.40 | 9.17 -> 4.50 | 2.4 / 2.0 |
| 5000 | 14.4 -> 6.6 | 24.7 -> 12.6 | 2.2 / 2.0 |
Scale exponent unchanged (~1.3): the optimisation is a constant factor, not a better complexity. Render CPU per frame: 0.02 / 0.07 / 0.34 / 0.89 ms at N=200/1000/2000/5000 (3.6k-8.8k bonds): NOT the bottleneck. Real fitness unchanged: seed 11 N=200 60 s -> score 0.982, 4 cycles, FTAWFTAWFTAWFTAWF.

# Consequences
- N=1000 warm is 2.1 ms/substep: 1x needs 240 substeps/s = 0.5 s of CPU per second: OK. N=5000 warm 12.6 ms: 1x needs 3.0 s of CPU per second: **still 3x too slow for a single thread** (and 8x view = 24x). Stage 3-4 (physics off the render thread, Verlet/cell refinement/Wasm) is needed for 5000 at 1x.
- Any later change that reorders sums must be judged by T2/T3, not by `exact.test.mjs`.

# Conditions
- C-2301: the timings are Node/V8 on one machine; the Owner's browser is not measured (NRC-A-029 gap).
- C-2302: `verify-page --dom` check "the blob Worker spawned and answered started" is flaky (1 FAIL in 5 runs with the NEW engine, 1 in 10 with the OLD engine restored): pre-existing, virtual-time dependent, not a regression.
