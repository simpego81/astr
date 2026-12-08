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

Cycle 028 ported the GA and proved it conformant. **Cycle 031 added the service** (D-031-SHAREDRUN).

## The shared-run service (cycle 031)

```
server/
  api/bootstrap.php        requires rng/genome/fitness/ga + store/coordinator
  api/api.php              front controller (op=health|state|job|submit|export|reset)
  api/config.example.php   copy to config.php ON THE HOST (never committed)
  src/store.php            FileStore: one JSON, transact() under LOCK_EX   (Store interface)
  src/coordinator.php      SCREEN->VALIDATE->BREED, lease, validation, advance
  tests/protocol.php       23 protocol checks (no HTTP)
  tests/e2e.mjs            a real engine result -> the real PHP validator
```

### The state machine (architecture §4)

`GET api.php?op=job` leases the next needed simulation (a `{genes, cfg, phase}` for one genome at one
fidelity). `POST api.php?op=submit {jobId,result}` records it after validation; the delivery that closes a
phase runs `advance()` (SCREEN -> VALIDATE -> BREED) inside the same transaction. A lease expires after
120 s. Results are keyed by `genome#fidelity`, so the order of arrival never changes the run.

### The oracle is the only persisted truth

The GA run is **not** stored. Every request rebuilds it from the delivered results by replaying the
genetic decisions (`Coordinator::replay`). This is why the JS reference's aliasing never has to survive a
JSON round-trip, and why a run can pause for hours and resume exactly.

### Trust boundary

The server cannot recompute the physics. It validates **coherence**: `Fitness::combine` is recomputed from
the per-seed results and compared with the submitted aggregate; seeds are checked in order; all values must
be finite and in range. A non-finite or forged aggregate is rejected (422). **Declared limit:** coherent but
false per-seed results can still shift *selection*; the final champion is reconfirmed locally on held-out
seeds (cycle 018). Invited tokens and canary jobs are the next cycle (C-3101).

### Run it locally

```
php -S 127.0.0.1:8791 -t lab3d/server/api       # then open  http://127.0.0.1:8791/api.php?op=state
php lab3d/server/tests/protocol.php             # 23/0
node lab3d/server/tests/e2e.mjs                 # 7/0 (real engine -> real validator)
```

### Deploy

`deploy/assemble.mjs` publishes `lab3d/server/api/*` as `/api/*` and `lab3d/server/src/*` as `/src/*`; it
**never** publishes `config.php` or `data/` (the gate `deploy/check.mjs` fails if they appear). On the host,
copy `api/config.example.php` to `api/config.php` only if you need a token or a custom run; the data
directory is created by PHP at runtime and must be writable. **MySQL** is the documented next step, behind
the same `Store` interface (the local machine has no PDO driver, so it could not be verified here).
