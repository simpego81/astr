---
type: decision
id: D-029-EXACTV1
cycle: 029
date: 2026-12-08
title: "Lab3D engine math profile exact-v1: the physics uses only ECMAScript-exact operations, so a job is bit-identical across V8, SpiderMonkey and JavaScriptCore"
status: accepted
amends: D-023-EXACT — the frozen oracle `tests/ref/engine-ref.js` is replaced by the exact-v1 snapshot; `ENGINE_VERSION` lab3d-engine/1 -> lab3d-engine/2
---

# Context

A Lab3D job was byte-reproducible **only within one JS engine**: ECMA-262 fixes `+ - * /`, `Math.sqrt` and
the integer ops, but leaves `exp`/`cbrt` to the implementation, and the system is chaotic (~14 s horizon).
Measured (K-2501, `evidence-027/`): Node/V8 vs WebKit/JavaScriptCore differ on **291/20000** `exp` and
**1821/6000** `cbrt`; the last bit is amplified (`meanSpeed` diverges 4e-15 at 20 s, 4e-10 at 40 s). The
distributed search (D-025/D-026) needs results comparable **by fingerprint**, on any browser. `exact-v1`
was measured as a prototype and approved by the Owner (cycle 027), scheduled as **C-2801** (class O).

# Decision

`exact-v1` is now **the engine's math** (`lab3d/src/sim/engine.js`, defined as `L3.MathExact`):

- `exp(x)` = Horner degree 12 of the Taylor coefficients `1/k!`, **domain `[-0.25, 0]`**, made only of
  `+ - *`; **NaN-safe fail-fast** on out-of-domain (a bad `dt`/`gamma` must fail, not lie).
- `cbrt(t)` = Newton, 80 fixed steps, seed `y0 = t>1 ? t/3 : 1`, made only of `+ - * /`; `cbrt(0)=0`.
- **single source of the box**: `L3.boxFor(n) = 12 * cbrtExact(n/200)`, used by the GA (`fitness.js`) and
  the page (`app.js`); the trigonometric functions of `render/webgl.js` stay native (they enter no hash).
- `ENGINE_VERSION` = `lab3d-engine/2`; every export carries `math: 'exact-v1'`.
- **Oracle rule (A-029):** `tests/ref/engine-ref.js` is replaced by the exact-v1 snapshot (in the same
  cycle, reason recorded, D-023 rule); the cycle-022 oracle is preserved in `evidence-029/` for provenance.

# Evidence (cycle 029, `.swhouse/cycles/evidence-029/`)

- **Cross-engine, integrated engine** (`crossengine.mjs`, 19/0): the same state fingerprint on Node/V8,
  Firefox 159/SpiderMonkey and WebKit 27.2/JavaScriptCore for N=200/9600 steps (`ad3a03d0c1453904`) and
  N=1000/2400 steps (`c9c0352c82264920`, box via cbrt). **Positive control:** the *native* math diverges on
  WebKit (exp and cbrt != Node) — the channel can fail, so the equality is not mute (see P-029/E-2901).
- **No regression:** core 66/0, exact **37/0** (42/0 `--long`), worker 9/0, pool 40/0, stream 34/0,
  live-view 19/0; build seam OK; page `verify-page` 6/0 (pixels) + 8/0 (dom) + 7/0 (ga) + 8/0 (live) + 10/0
  (stream); **server conformance re-run 12/0** (C-2801).
- **Cost** (`cost.mjs`): micro **+7.6 ns/call** (native 42.4 -> exact 50.0 ns on 2e8 calls), one `exp` per
  sub-step; end-to-end relative overhead below the shared-machine noise (<~1%). Declared.

# Consequences

- A result's `(engine: lab3d-engine/2, math: exact-v1)` is self-describing; pre-`exact-v1` results are not
  confusable. `Math.sqrt` and all other physics operations were already exact and are unchanged.
- The profile's **domain** is a contract: `exp` throws outside `[-0.25, 0]`. The supported range
  (`gamma ∈ [0,10]`, `dt = 1/240` -> `x ∈ [-0.0417, 0]`) is two orders inside it.

# Conditions / follow-ups

- **C-2901** the cross-engine harness needs Playwright and is not a CI-runner item; the profile itself is
  guarded **without** a browser by pinned bit patterns in `tests/exact.test.mjs` (A-029).
- **C-2902** the box is still computed **client-side**; when the server fixes it as a job datum (Explorer
  Alt-2), `cbrt` leaves the reproducibility path entirely — a convergence for the server cycles.
- **C-2903** timing is Node/V8 on one shared Windows machine; the per-call delta is the robust number.
- **C-2904** `ref/fitness-ref.js` and `ref/evolve-ref.js` are orphan references (no `.mjs` imports them).

# Cross-references

K-2501 (updated), K-2801 (JS/PHP parity — the engine stays in the browser), D-023-EXACT (amended),
D-025-DIST / D-026-DEPLOYONLY (why the fingerprint must be comparable), P-029 (channel-can-fail),
E-2901 (the first control was inconclusive). NRC: A-029 updated, A-032 added.
