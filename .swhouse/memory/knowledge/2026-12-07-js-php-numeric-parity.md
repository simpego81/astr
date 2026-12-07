---
artifact: knowledge
id: K-2801
cycle: 028
date: 2026-12-07
---

# K-2801 — JavaScript/PHP numeric and JSON parity (what has to be emulated for a byte-identical port)

Measured with PHP 8.3.37 against Node 26 / V8. These are the concrete traps between the Lab3D JS
reference and a PHP port; all are handled in `lab3d/server/src/`.

## Integer arithmetic

- **`Math.imul(a, b)` has no PHP equivalent.** PHP ints are 64-bit, so `$a * $b` with both operands
  `< 2^32` can reach `2^64` and silently become a float. Emulate in halves:
  `(aL*bL + ((aH*bL + aL*bH) & 0xFFFF) << 16) & 0xFFFFFFFF`.
- **`x >>> 16` (unsigned shift) vs PHP `>>` (arithmetic).** Keep every value in `0..2^32-1` (mask after
  each op); then PHP's `>>` is the logical shift, matching `>>>`. Do not let a value go negative.

## Rounding

- **`Math.round` vs `round()`.** `round(0.49999999999999994)` is `1` in PHP and `0` in JS (PHP
  pre-rounds to 15 significant digits); `round(2.4999999999999996)` is `3` vs JS `2`. For the
  non-negative values the genome uses, `floor(x + 0.5)` matches `Math.round` exactly.

## JSON

- **Shortest round-trip.** `json_encode` must use `serialize_precision = -1` (the default in modern PHP)
  to match `JSON.stringify`'s shortest representation; otherwise it emits 17 significant digits.
- **`-0.0`.** `json_encode(-0.0)` is `"-0"`; `JSON.stringify(-0)` is `"0"`. Normalise `-0` to `0`.
- **Exponents / large numbers differ in *format*:** `json_encode(1e25)` is `"1.0e+25"`, JS is `"1e+25"`.
  Not an issue for genome values (bounded, no exponent range), but do not assume JSON is portable for
  arbitrary magnitudes.
- **Key *order* is part of the contract when the key is JSON.** The fitness cache key is
  `JSON.stringify(genes)`; PHP associative arrays / `stdClass` preserve insertion order, so build gene
  objects in the reference `GENES` order. (Property order of a `stdClass` survives `json_encode`.)

## Value semantics

- **PHP arrays are values, JS objects are references.** Where the reference relies on aliasing (the
  Pareto archive shares the gene object with the population individual), model those with `\stdClass`
  so a later in-place mutation is visible on both sides; a PHP array copy would diverge silently.

## Determinism of the porting *target*, not the *engine*

- The GA is pure arithmetic + integer hashing, so it is bit-identical across language runtimes.
- The **physics engine is not**: `Math.exp`/`Math.cbrt` are implementation-approximated in ECMAScript
  (K-2501). That is exactly why the port keeps the engine in the browser and consumes recorded results;
  and why `exact-v1` (K-2501) is a separate, scheduled engine change.
