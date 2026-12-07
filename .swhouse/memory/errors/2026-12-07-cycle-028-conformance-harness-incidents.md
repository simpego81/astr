---
artifact: errors
cycle: 028
date: 2026-12-07
ids: [E-2801, E-2802]
---

# E-2801 / E-2802 — two incidents while building the PHP↔JS conformance harness

Both are "the measuring channel was broken, not the thing being measured" incidents (same family as
E-2501). Recorded because the fix in each case was to *verify the harness itself*.

## E-2801 — the synthetic oracle was empty (a Proxy whose target was not the object returned)

The synthetic replay generates fitness results on demand with a JS `Proxy` and records every key it
answers. The recorder and the Probe were two different objects:

```js
const oracle = {};
run.pre = new Proxy({}, { get(t, k) { ... t[k] = synthResult(k); ... } });   // target is a NEW {}
```

so `t[k] = ...` populated the Proxy's own target, `oracle` stayed empty, and the summary printed
`cache=0`. **Caught by reading the summary**, not by a test (the replays would have thrown a cache miss
in PHP, which is why the harness would still have failed loudly — but the cause would have been
misread). Fix: `new Proxy(oracle, …)`.

## E-2802 — a "sensitivity" check that silently did nothing (a shell regex that did not match)

To prove the conformance suite *could* fail, an operator channel was mutated in `ga.php` and the suite
re-run: it failed on all replays (good — the cache-miss detector works). A second mutation, of the
archive-alias semantics, was applied with a PowerShell `-replace` whose pattern did not match; the file
was therefore unchanged, the suite stayed green, and the result *looked* like "the alias is not
observable". The `Select-String` guard that would have shown the missing replacement returned nothing,
which was the clue. Fix: apply the edit with an exact tool, and re-verify by reading the file back.

**Lesson (restated for the harness):** when a mutation is used to prove a test is load-bearing, verify
that the mutation was *actually applied* before interpreting the result. Both incidents were resolved
by checking the instrument, not the subject.
