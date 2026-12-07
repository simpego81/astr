---
artifact: decision
id: D-028-SERVERGA
cycle: 028
date: 2026-12-07
status: accepted
supersedes: null
amends: [D-026-DEPLOYONLY]
---

# D-028-SERVERGA — the genetic algorithm moves to the server (PHP), proven conformant to the JS reference

## Context

Per D-026-DEPLOYONLY the GA must run on the PHP/MySQL server (`astropeg.page.gd`), with browsers
contributing simulations only, and GitHub used for deploy alone. Cycle 027 delivered Fase 0 (public
repo + deploy-only pipeline). Cycle 028 is Fase 1: **port the GA to PHP**.

The risk this decision manages: a GA that *looks* the same but takes even one different decision
silently invalidates every stored result and every comparison with the JS reference. Determinism is
by construction in the JS reference (`Rng.unit(seed, gen*4096+slot, channel)`), so equivalence is a
concrete, testable property — and it must be tested, not asserted.

## Decision

1. **The GA core is ported to PHP** under `lab3d/server/src/` (`rng.php`, `genome.php`, `fitness.php`,
   `ga.php`), as a faithful port of `lab3d/src/{sim/rng,sim/genome,ga/fitness,ga/evolve}.js`.
2. **The physics is NOT ported.** PHP computes no simulation. It consumes fitness results through an
   *oracle* (`{ cacheKey => fitnessResult }`) — what a client (or a recorded run) produced — and takes
   every genetic decision. `Fitness::combine` is the only fitness code ported (pure aggregation).
3. **Equivalence is *proven* by replay + cache-miss detection**, not by inspection (see P-028). A replay
   dwells only on the recorded oracle: if any decision diverges, the genome PHP asks for differs from
   the reference cache key and the replay fails with a **cache miss**.
4. **Genes and individuals are PHP objects (`\stdClass`), not arrays.** The reference archives the same
   gene object as the population individual, so `promote()` mutating a gene in place is visible in the
   archive. PHP arrays are value types and would silently copy. A dedicated 1-generation replay pins
   this (it fails if the port ever deep-copies).
5. **`exact-v1` is NOT adopted in this cycle.** It is an approved (Owner, 2026-12-07) *engine* change
   (class O): it changes the physics numbers, so it must be isolated in its own cycle with a new
   `ENGINE_VERSION` and the oracle replacement required by NRC-A-029. Scheduled as **cycle 029**.
   It is independent of this port (the GA port consumes existing results; it does not re-run physics).
6. **The deploy pipeline is unchanged as a GA actor.** The server conformance suite is a local/CI test
   of the server code; it is not wired into `deploy.yml`, which stays deploy-only.

## Consequences

- The GA can now run server-side on results submitted by browsers, with a mechanical proof that it
  decides exactly as the JavaScript reference does.
- The trust model of D-026 still applies: a *conformant* GA is not a *trusted* GA. Selection ranks by
  the screening score, so a forged result can still shift selection; result validation (canaries,
  server-side re-computation, Owner-local confirmation) remains cycle 029+ work.
- The conformance fixture (`tests/golden.json`) is generated from the JS reference and git-ignored;
  the test harness regenerates it, so it can never drift from the reference.
- `exact-v1` remains an open, approved, *scheduled* item; adopting it will invalidate stored physics
  results (which is why it precedes any long distributed run).
