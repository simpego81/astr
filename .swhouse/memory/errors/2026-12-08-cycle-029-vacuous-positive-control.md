---
type: error
id: E-2901
cycle: 029
date: 2026-12-08
title: "The first cross-engine positive control was inconclusive: a trajectory-level equality can be coincidentally equal even with native (non-exact) math"
---

occurred_at: 2026-12-08 (cycle 029, Step 7/9)
what was attempted: prove that the exact-v1 cross-engine harness *can* report inequality, by running the
  cycle-022 engine (native `Math.exp`/`Math.cbrt`) across V8/Firefox/WebKit on N=1000, seed 11, 2400 steps.
what was observed: the native engine produced the **same** fingerprint on all three engines
  (`c9c0352c82264920`), i.e. the control was equal — exactly as the Destroyer had predicted (D-2902).

root cause: for that specific job the per-run `exp` argument (`-gamma*dt`, a single constant per run) and
  the box `cbrt(5)` happened to agree bit-for-bit between engines; a 1.7%/8.3% per-call divergence rate does
  not guarantee divergence at one particular argument. A **trajectory** aggregate hides this.

resolution: replace the control with a **function-level** one — hash `Math.exp` over 20,000 arguments and
  `Math.cbrt` over 6,000 in each engine. Native then diverges on WebKit (exp and cbrt) while `exact-v1`
  matches Node everywhere. Harness: `evidence-029/crossengine.mjs` (19/0).

lesson: an equality across engines/machines must be accompanied by a control that is **required to be
  unequal**; measure the **channel directly**, not only a downstream aggregate (see P-029, E-2501).

impact: none on the deliverable; the conclusion was the same, but it was **earned** only after the control
  was made capable of failing.
