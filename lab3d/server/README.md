# Lab3D server — the genetic algorithm, server-side (PHP)

This folder is the PHP port of the Lab3D genetic algorithm. It is the first piece of the client/server
split (see `docs/lab3d/architettura-server.md`): the **physics stays in the browser**, the **GA moves to
the server**. PHP computes no physics; it consumes fitness results (from clients, or from a recorded
reference run) and takes every genetic decision.

```
server/
  src/rng.php        deterministic counter RNG            (port of lab3d/src/sim/rng.js)
  src/genome.php     genome schema + validate/random       (port of lab3d/src/sim/genome.js)
  src/fitness.php    seed aggregation (combine)            (port of the combine() part of ga/fitness.js)
  src/ga.php         population/selection/archive/levels    (port of lab3d/src/ga/evolve.js)
  tools/gen-vectors.mjs  runs the JS reference, writes tests/golden.json
  tests/conformance.php  checks the PHP port against golden.json
  tests/run.mjs          does both, in one command
```

## Run the conformance suite

```
node lab3d/server/tests/run.mjs          # uses `php` from PATH
PHP=C:\php\php.exe node lab3d/server/tests/run.mjs   # or point at a specific PHP (PowerShell: $env:PHP=...)
```

It prints one `PASS`/`FAIL` line per group and exits non-zero on any failure. The fixture
`tests/golden.json` is generated (and git-ignored); it is produced by running the frozen JavaScript
reference, so the check is always against the current reference.

## What "conformant" means here

The comparison is **canonical JSON** (keys sorted, `-0` normalised): PHP must reproduce the JavaScript
reference's values exactly, but object key order is not part of the contract — except where it is, and
then it is tested explicitly (the fitness cache key is `JSON.stringify(genes)`, so gene key order is
part of every key).

The suite has three kinds of vectors:

1. **Unit fuzz** — `Rng.unit`/`Rng.gauss` (20,000 vectors), `Genome.random` (12,000), `Fitness.combine`
   (1,500), plus a self-check that `Fitness::configHash` equals the reference hash `dbafced1`.
2. **Replays with a real fitness oracle** — including the recorded cycle-024 golden run and runs that
   force level promotion (L1→L2) and re-injection.
3. **Replays with a synthetic oracle** — a hash-based fitness, so the heavy GA paths (archive pruning,
   promotion, re-injection, ~700 generations at level 2) can be exercised cheaply.

A replay is more than a state comparison: PHP dwells **only** on the recorded fitness oracle, so if any
genetic decision diverged, the genome it asks for would differ from the reference cache key and the
replay would raise a **cache miss**. The cache-miss check is the per-operator equivalence test for
crossover, mutation, tournament, promotion and archival.

### Why objects, not arrays

`rng.php` keeps every value in `0..2^32-1` so PHP's `>>` is a logical shift exactly like JavaScript's
`>>>`, and emulates `Math.imul` in halves to avoid a 64-bit overflow.

`genome.php`/`ga.php` hold genes and individuals as `\stdClass`, **not** associative arrays. In the
reference the Pareto archive holds the *same* gene object as the population individual, so `promote()`
mutating a gene in place is visible in the archive too. PHP arrays are value types and would silently
copy; objects reproduce the reference exactly. The replay `"promote aliasing (1 generation)"` fails if
this is ever changed to a copy.

### Known JavaScript/PHP traps (already handled)

- `Math.round` vs `round()`: `round(0.49999999999999994)` is `1` in PHP and `0` in JS. The port uses
  `floor(x + 0.5)`, which matches `Math.round` for the non-negative gene values.
- `json_encode` of `-0.0` is `"-0"`; the port normalises `-0` to `0`.
- `serialize_precision` must be `-1` (shortest round-trip) for the JSON to match; the test sets it.

## Status

Cycle 028. The GA logic is ported and conformant. Not yet present: the HTTP endpoints, the MySQL
storage, authentication of contributed results and the client that submits them (cycles 029+).
