---
artifact: pattern
id: P-028-CONFORMANCE
cycle: 028
date: 2026-12-07
---

# P-028-CONFORMANCE — Prove a port by replaying against a recorded oracle, and let a *cache miss* be the failure signal

## Problem

Porting a deterministic algorithm to another language is easy to get *almost* right and hard to prove
right. Comparing a single output (a final score) is weak: many wrong ports agree on the summary and
differ in the path. Comparing "the whole state at the end" is better but still conflates many causes.

## The pattern

1. **Freeze an oracle.** The reference run already stores every input→output pair of the expensive
   step, keyed by a canonical key (here `JSON.stringify(genes) + '#' + fidelity`). Reuse it as the
   *only* source of results on the porting side; the port is forbidden from computing them.
2. **Dwell on the oracle.** The port replays the run step by step. Every time it needs a result it
   looks it up by a key *it builds itself*. If any upstream decision differed even slightly, the key
   differs and the lookup **misses**.
3. **Make a miss fatal.** A cache miss is the failure. This turns "is the port equivalent?" into a
   per-decision test that fires at the *first* divergence, and it names the diverging genome.
4. **Compare the state too**, canonically (keys sorted, `-0` normalised), for the record and for the
   value-level check.
5. **Pin the semantics the state comparison cannot see.** Some reference behaviour is observable only
   in a contrived setting (here: reference *aliasing* between the archive and a mutated individual).
   Construct a minimal replay that forces it, and verify the vector actually fails when the semantics
   are changed (mutate-the-guard).

## Why it generalises

- The oracle makes the port testable **without the port reimplementing the expensive dependency** —
  here the physics engine stays in the browser, only the GA moves.
- Cache-miss-as-failure is stronger than output comparison and cheaper than exhaustive state diffs;
  it needs the reference to be deterministic by construction (as the Lab3D GA is).
- The synthetic-oracle variant (a hash-based result function) gives cheap, deep coverage of the heavy
  paths (hundreds of generations, archive pruning, promotion, re-injection) when a real oracle would
  be slow or large.

## Traps confirmed here

- A value comparison alone is **not** enough — the aliasing replay changed nothing else and was
  invisible to every other replay; it had to be constructed deliberately.
- The mutation must be *verified to fail*: two honest attempts to break the port were made (an operator
  channel, and a deep-copy of archived genes); the first broke every replay, the second broke exactly
  one — which is how we know that one replay is load-bearing.
- Canonicalising must not hide `-0` vs `0` divergence in the *algined* direction: normalise `-0` to `0`
  only because JavaScript's `JSON.stringify(-0)` is `"0"`, i.e. to match the reference, not to be lenient.
