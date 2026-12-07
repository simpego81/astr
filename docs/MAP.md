# Documentation Map — project `astr`

last_verified: 2026-12-07

This is the entry point for all documentation of this instance. Per
`software-house-ai/protocols/documentation.md`, a document not listed here does not
exist as far as the framework is concerned.

The map is deliberately small and honest: **`astr` is now two deliverables — the original
single local HTML page (`transiti.html`) and, since cycle 004, an OAuth2 website (`site/`)** —
plus their sources and the Software House AI instance state. There is still no
`docs/architecture/` or `docs/operations/` yet — that is a **gap recorded below**, not
fabricated content. With the site added, `docs/operations/` (how to run/serve/test) is now the
most useful gap to close first.

## The deliverable

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `transiti.html` | deliverable | The shipped single-file transits page (offline, `file://`, no build at runtime; cycle 002: dark theme, glyph discs, element/mode zodiac) | 2026-11-19 |
| `src/` | deliverable source | Layered pure core + SVG view the page is built from (`data, ephemeris, houses, timeres, format, describe, engine, view, fx, app`, `page.css`, `page.template.html`). `fx.js` = decorative canvas layer (cycle 002) | 2026-11-19 |
| `site/` | deliverable (cycle 004; visuals 005) | The OAuth2 website: `server.mjs` (HTTP/CSP/cookies), `auth.mjs` (Google + demo, PKCE), `store.mjs` (`node:sqlite`), `natalcompute.mjs` (authoritative snapshot), `lib/natal-aspects.js`, `public/**` (natal wheel, icons, aspect colours, `public/js/particles.js`). Run: `node site/server.mjs` | 2026-11-20 |
| `tools/site-build.mjs` | deliverable tooling | Copies `src/data·format·timeres` into `site/public/core/` byte-identically + writes `core/manifest.json` (cycle 005: `fx.js` no longer copied — the site owns `public/js/particles.js`). Re-run after editing those `src/` files | 2026-11-20 |
| `vendor/astronomy.browser.min.js` | deliverable dependency | MIT `astronomy-engine` 2.1.19, embedded verbatim (SHA-256 in the cycle record) | 2026-11-15 |
| `tests/`, `tools/` | deliverable tooling | Node test suites and the dev-only build/harness (`node tools/build.mjs`, `tools/make_view_harness.mjs`, `tests/*.test.mjs`, `tests/natal.test.mjs`, `tests/site.test.mjs`) | 2026-11-19 |
| `lab/` | deliverable (cycle 006) | **Particle Elements** four-elements particle lab: `lab/src/**` (pure core + renderer + UI), assembled into `lab/particle-elements.html` by `lab/tools/build.mjs`; test suites `lab/tests/*.test.mjs`; tools `experiment.mjs`/`relations.mjs`. Standalone, no dependency, no network; independent of the PoC and the site. **Cycle 014: core redesign** — `EXCL_CORE=10` (`forces.js`) + `kAtt`×0.25 (`params.js`); `sim 27/0` with unchanged thresholds | 2026-12-02 |
| `docs/particle-elements/` | documentation | Operational README for the lab (how to open/command/build/test, models, rupture regimes, known limits) | 2026-11-29 |
| `docs/particle-elements/convergenza-sistema-emergente.md` | documentation (primary) | Convergence plan to the emergent system: targets V0–V7, detector §5.2, thresholds and the Owner decisions O-1…O-5 (§7/§7.1). The reference document for cycles 008+ | 2026-11-29 |
| `docs/particle-elements/piano-attuale.md` | documentation | One-page plain-language summary of the current plan (cycle 014) | 2026-12-02 |
| `docs/particle-elements/gen-algo-g-m0.md` | documentation (ratified proposal) | GEN_ALGO G-M0 report: costs, decisions G-D1..G-D9 (ratified 2026-11-30). **Known-stale: its cost estimate of the planetary engine (~+10%) was measured at 1.54x in cycle 012** | 2026-12-01 |
| `.swhouse/cycles/evidence-012/` | evidence | Cycle 012 measurements (pair factorial, regimes, cost/ledger, legacy baseline, bench) | 2026-12-01 |
| `.swhouse/cycles/evidence-013/` | evidence | Cycle 013 (pair-force sign fix): probes, recalibration scans, final measurements, new hash baseline | 2026-12-01 |
| `.swhouse/cycles/evidence-014/` | evidence | Cycle 014 (core redesign, C1): `core-scan.mjs`/`collapse-diag.mjs`, A×B×C scans + reserved-seed validation, final V2/V0.4/relations/regimes/page/baseline re-checks, cost bench | 2026-12-02 |
| `integrazione_requisiti_sistema_emergente.md` | documentation (**superseded** by v2, D-015-REQ) | Owner's requirements integration that declares the timeline prototype insufficient and defines the emergent system | 2026-11-29 |
| `integrazione_requisiti_sistema_emergente_2.md` | documentation (primary, **current**) | Owner requirements v2 (cycle 015): 3D, minimal forces extensible by planets, F->T->A->W->F must emerge, GA in the page with live render and genome export. **Supersedes** `GEN_ALGO_req.md`, `integrazione_requisiti_sistema_emergente.md` and `particle_elements_simulation_spec.md` (D-015-REQ) | 2026-12-02 |
| `lab3d/` | deliverable (cycle 015; page 016; GA 017; confirmation 018; **live view 019–020**) | **Lab3D**: 3D pure core (`src/sim/rng,genome,engine,observer.js`), solar-charge model S3, preset `C15B`; genetic algorithm `src/ga/{fitness,evolve,worker}.js` + `src/ui/ga-panel.js` + **`src/ui/live-view.js`** (the "Diretta" view: each generation's best applied to the scene, honest label, camera preserved — D-019-LIVE/D-020-LIVE). Tests: `node lab3d/tests/core.test.mjs` (66/0), `node lab3d/tests/worker.test.mjs` (9/0), `node lab3d/tests/live-view.test.mjs` (19/0), `node lab3d/tests/stream.test.mjs` (34/0), **`node lab3d/tests/exact.test.mjs` (30/0; `--long` 35/0: the engine is bit-identical to the frozen oracle `tests/ref/engine-ref.js`, cycle 023)**; tools: **`bench.mjs` (cur vs ref, cold/warm, scale exponent)**, `probe.mjs`, `run-ga.mjs` (`--experiment`, `--gens`, `--heldout`, `--confirm`), `verify-page.mjs` (`--times/--ga/--dom/--live/--stream`). Page `lab3d/lab3d.html` built by `lab3d/tools/build.mjs` (live 3D, self-test `#selftest&t=`, GA `#gatest`, worker `#gaworker`, live view `#galive`, per-simulation stream `#gastream` (cycle 021: GA auto-starts on open, `#manuale` disables), a genome in the URL via `&g=`) | 2026-12-04 |
| `docs/lab3d/stato.md` | documentation | Plain-language status and plan of Lab3D (cycles 015-024: model, page, genetic algorithm, confirmation, live view, exact engine, parallel GA) | 2026-12-05 |
| `docs/lab3d/architettura-server.md` | documentation (proposal, cycle 026) | **Distributed Lab3D**: GA on a PHP/MySQL server (InfinityFree) + browsers as invited compute + **GitHub as deploy only** (no CI arbiter, no data branch, no Pages). Marks every claim `[misurato]`/`[fonti]`/`[ipotesi]`. Plan for cycles 027-030 | 2026-12-07 |
| `lab3d/server/` | deliverable (cycle 028) | **Server-side GA (PHP)**: `src/rng·genome·fitness·ga.php` (port of `lab3d/src/{sim/rng,sim/genome,ga/fitness,ga/evolve}.js`), `tools/gen-vectors.mjs` + `tests/conformance.php`/`run.mjs`. Computes **no physics**; consumes fitness results (an oracle) and takes every genetic decision. Proven conformant: `node lab3d/server/tests/run.mjs` (12/0). See `lab3d/server/README.md` | 2026-12-07 |
| `.swhouse/memory/decisions/2026-12-07-cycle-028-server-ga-php-port.md` | decisions | ADR D-028-SERVERGA (cycle 028): the GA core moves to PHP as a faithful port; physics stays in the browser; equivalence proven by replay (cache-miss = failure); `exact-v1` deferred to cycle 029. **Amends D-026-DEPLOYONLY** | 2026-12-07 |
| `.swhouse/memory/patterns/2026-12-07-cycle-028-js-php-conformance-oracle-replay.md` | patterns | P-028-CONFORMANCE: prove a port by replaying against a recorded oracle and let a cache miss be the failure; pin the semantics a state comparison cannot see (reference aliasing) | 2026-12-07 |
| `.swhouse/memory/knowledge/2026-12-07-js-php-numeric-parity.md` | knowledge | K-2801: JS/PHP numeric+JSON parity — `Math.imul`, `>>>` vs `>>`, `Math.round` vs `round()`, `-0`, `serialize_precision`, key order as part of a JSON key, array-vs-object value semantics | 2026-12-07 |
| `.swhouse/memory/errors/2026-12-07-cycle-028-conformance-harness-incidents.md` | errors | E-2801/E-2802: the measuring channel broke twice — an empty synthetic oracle (a Proxy whose target was not the object returned) and a "sensitivity" mutation that silently did not apply | 2026-12-07 |
| `.swhouse/cycles/evidence-028/` | evidence | Cycle 028: PHP↔JS conformance run (`conformance.txt`), plus the untouched-JS checks (`build.txt`, `core.txt`, `exact.txt`) | 2026-12-07 |
| `.swhouse/memory/decisions/2026-12-07-cycle-026-github-deploy-only.md` | decisions | ADR D-026-DEPLOYONLY (cycle 026): GitHub is only the deploy pipeline; the GA stays in PHP+MySQL + browsers; invited-contributor trust model. **Amends D-025-DIST** | 2026-12-07 |
| `.swhouse/memory/decisions/2026-12-07-cycle-025-distributed-ga.md` | decisions | ADR D-025-DIST (cycle 025, plan only): approach A'' (lazy PHP coordinator, git registry, CI as arbiter); **amended by D-026-DEPLOYONLY** (GitHub out of the GA) | 2026-12-07 |
| `.swhouse/memory/knowledge/cross-engine-js-math-determinism.md` | knowledge | K-2501: ECMAScript fixes + - * / and sqrt, not exp/cbrt; measured cross-engine differences (V8, SpiderMonkey, JavaScriptCore; up to 1821/6000 on WebKit); `exact-v1` gives 0 differences on all three at +0.04% cost | 2026-12-07 |
| `.swhouse/memory/patterns/2026-12-07-cycle-027-deploy-readback.md` | patterns | P-027-DEPLOY: read the deployed files back and compare hashes; the publish channel must not touch the data; the automation does not enter the application domain | 2026-12-07 |
| `.swhouse/cycles/evidence-027/` | evidence | Cycle 027: cross-engine math on **three** engines (V8, SpiderMonkey, JavaScriptCore) — native `Math.exp`/`Math.cbrt` differ up to 1821/6000 on WebKit; `exact-v1` is bit-identical on all three | 2026-12-07 |
| `.github/workflows/deploy.yml` + `deploy/` | operations | **Deploy-only pipeline** (cycle 027): on push to `main` / release -> build + project tests (deploy quality gate, NOT the GA) + assemble + FTPS upload + **read-back hash check**. Secrets: `FTP_SERVER/USER/PASS/PATH`. Publish root `deploy/htdocs/`; the data are never touched | 2026-12-07 |
| `.swhouse/memory/errors/2026-12-07-cycle-025-cross-engine-math-and-probe-errors.md` | errors | E-2501: three wrong-probe incidents (break the measuring channel before believing the numbers) + the PHP `round()`/INF/-0/float traps | 2026-12-07 |
| `.swhouse/memory/decisions/2026-12-05-cycle-024-parallel-ga.md` | decisions | ADR D-024-POOL (cycle 024): GA pool per (individual, seed), reorder by index, byte-identical export, honest note; DEFERRED on NRC-H-013 | 2026-12-05 |
| `.swhouse/memory/patterns/2026-12-05-cycle-024-transport-not-part-of-the-run.md` | patterns | P-024-TRANSPORT: parallelise only independent simulations, decisions stay serial, transport state never exported | 2026-12-05 |
| `.swhouse/cycles/evidence-015/` | evidence | Cycle 015: 9-seed existence, ablations (Sun/Mercurio/drain/charge gate), overlap by phase, Air drag probe, test output | 2026-12-02 |
| `.swhouse/cycles/evidence-016/` | evidence | Cycle 016: page self-test JSON + 6/6 pixel checks, per-phase frames, the two cost runs (N=200/N=800), the core suite output | 2026-12-02 |
| `.swhouse/cycles/evidence-017/` | evidence | Cycle 017: floors experiment, the two GA runs (1-seed and 2-seed screening) with their held-out comparisons, analysis of the found individual, core/worker suites, page GA (7/7) and panel/worker (5/5) checks, GA-best frames `ga-t*.png` | 2026-12-02 |
| `.swhouse/cycles/evidence-018/` | evidence | Cycle 018: `confirm.json` + `confirm.out.txt` — the paired confirmation of the frozen candidate on 10 fresh seeds (per-seed table, aggregates, sign test, verdict) | 2026-12-02 |
| `.swhouse/cycles/evidence-019/` | evidence | Cycle 019 (planning): no code — the deliverable is the plan `D-019-LIVE` in the cycle record; feasibility probe outputs quoted in Step 9 | 2026-12-03 |
| `.swhouse/cycles/evidence-021/` | evidence | Cycle 021: suite outputs (core/worker/live-view/stream), `stream-page-selftest.json` (per-simulation player, hash check), `page-dom-check.json`, `ga-page-selftest.json`, `live-page-selftest.json` | 2026-12-03 |
| `.swhouse/memory/decisions/2026-12-03-cycle-021-per-simulation-stream.md` | decisions | ADR (cycle 021): the GA starts on page open and the scene replays every evaluated simulation one at a time (additive onEval hook, worker tag + individual, queue player, back-pressure, immediate stop) | 2026-12-03 |
| `.swhouse/memory/patterns/2026-12-03-cycle-021-mutate-the-guard-to-prove-the-test.md` | patterns | A test green at first run is proved by breaking the guard it claims to protect | 2026-12-03 |
| `.swhouse/cycles/evidence-020/` | evidence | Cycle 020: `live-page-selftest.json` (the `#galive` integration dump: per-generation applied genes = generation best, camera kept, labels), `ga-page-selftest.json`, `page-dom-check.json`, core/worker/live-view suite outputs | 2026-12-03 |

## Instance state and knowledge (`.swhouse/`)

`docs/` covers *project* documentation; the framework keeps the instance's decision and
knowledge record under `.swhouse/memory/`, which is the framework's canonical location
for those document types (`decisions/`, `patterns/`, `errors/`, `knowledge/`). They are
listed here so a reader has one index.

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `.swhouse/cycles/archive/cycle-001.md` | instance state | Cycle 001 record (Steps 1–10, DEFERRED) | 2026-11-15 |
| `.swhouse/cycles/archive/cycle-002.md` | instance state | Cycle 002 record (Track M: UI improvement — dark theme, glyph discs, zodiac, particles); decision ACCEPTED | 2026-11-19 |
| `.swhouse/cycles/archive/cycle-003.md` | instance state | Cycle 003 record (Track S: particles imperceptible → offscreen-composite layer, element speeds); decision ACCEPTED | 2026-11-19 |
| `.swhouse/cycles/archive/cycle-004.md` | instance state | Cycle 004 record (Track F: OAuth2 website — server-snapshot architecture, natal wheel, aspect colour algorithm, house icons); decision DEFERRED (Google production login + real-browser checks PENDING_HUMAN) | 2026-11-19 |
| `.swhouse/cycles/archive/cycle-005.md` | instance state | Cycle 005 record (Track M: natal-wheel visuals — straight square/opposition, hemisphere backgrounds, site-local particle layer); decision DEFERRED (real-browser checks PENDING_HUMAN) | 2026-11-20 |
| `.swhouse/cycles/archive/cycle-006.md` | instance state | Cycle 006 record (Track F: Particle Elements lab — one engine with models A/B/C and rupture S1; 43 tests green; R1–R7 14/16 with R4 documented); decision DEFERRED (P5/P7/P8 PENDING_HUMAN; spec §18 gate) | 2026-11-29 |
| `.swhouse/cycles/archive/cycle-007.md` | instance state | Cycle 007 record (Particle lab tuning) — **SUPERSEDED** by the Owner (the timeline setting is declared obsolete) | 2026-11-29 |
| `.swhouse/cycles/archive/cycle-008.md` | instance state | Cycle 008 record (Steps 1–12, Track F): convergence to the emergent system — M0+M1+M2 spec, detector as a pure observer, heterogeneous population, energy ledger; decision DEFERRED (M0 not yet implemented; A-017/A-018 not re-run) | 2026-11-30 |
| `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md` | decisions | ADR-style: embedded `astronomy-engine` behind the C2 seam, date-ecliptic frame, one immutable snapshot, SVG + numbered discs, Placidus, `Intl` zones, pluggable description source | 2026-11-15 |
| `.swhouse/memory/decisions/2026-11-19-cycle-002-dark-ui-glyph-wheel.md` | decisions | ADR: glyph discs (no numbers), Asc/MC as ticks, element/mode zodiac from one source, dark theme, native particle layer, two-column layout; supersedes D-004 | 2026-11-19 |
| `.swhouse/memory/decisions/2026-11-19-cycle-004-site-oauth2-server-snapshot.md` | decisions | ADR: server computes the natal snapshot, client renders only (realises the D-001 seam; supersedes D-008 for the new deliverable); auth PKCE/JWKS; SQLite; house icons; aspect-colour spec with its measured limit | 2026-11-19 |
| `.swhouse/memory/decisions/2026-11-20-cycle-005-natal-wheel-straight-arcs-hemispheres.md` | decisions | ADR: straight square (two radii) / opposition (diameter through centre); house hemispheres + the "horizon is horizontal" invariant; the site owns its particle layer (PoC `fx.js` frozen) | 2026-11-20 |
| `.swhouse/memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md` | decisions | ADR: one engine with models A/B/C and rupture S1 (S2 control, S3/S4 present); Canvas 2D vanilla; single-file classic scripts; fixed timestep + sub-step cap; pair force with equilibrium distance; f64 deterministic hash RNG; bond pool with coordination cap + cooldown; snapshot→renderer; runHeadless export seam | 2026-11-29 |
| `.swhouse/memory/decisions/2026-11-29-cycle-007-superseded-emergent-requirements.md` | decisions | The Owner's requirements integration supersedes the cycle-007 tuning (timeline setting obsolete); the emergent validation system V0–V7 replaces P3 | 2026-11-29 |
| `.swhouse/memory/decisions/2026-11-29-cycle-008-emergence-foundations-plan.md` | decisions | ADR: one emergent engine (Approach A), detector as a pure observer frozen after the heterogeneous population exists; M0→population/mass→M1→experiments order; adaptive and models A/B removed | 2026-11-29 |
| `.swhouse/memory/decisions/2026-11-29-cycle-008-owner-genetic-search-suggestion.md` | decisions | Owner suggestion: use a genetic algorithm to find the best parameter set at convergence; deferred to M5 (circular before the detector is frozen); constraints on reserved seeds and null models | 2026-11-29 |
| `.swhouse/memory/patterns/transit-aspect-snapshot.md` | patterns | Fixed geometry + one immutable snapshot → both views; `data-transit-id`; deterministic order; "NaN must be a visible error"; +cycle-002 radial-lane layout and longitude-vs-screen-angle trap | 2026-11-19 |
| `.swhouse/memory/patterns/server-snapshot-client-render.md` | patterns | One server authority + immutable JSON snapshot + a client that only presents; the JSON boundary is also the verification boundary; when not to use it | 2026-11-19 |
| `.swhouse/memory/patterns/particle-force-model-and-regimes.md` | patterns | One system, many emergent regimes: pair force with equilibrium distance, fixed-capacity bond pool, phase-as-parameters, rupture with a recorded cause + ablation, snapshot→renderer, deterministic RNG; plus the traps (a metric on a missing field is `NaN` and passes silently) | 2026-11-29 |
| `.swhouse/memory/decisions/2026-12-02-cycle-014-core-redesign.md` | decisions | ADR (cycle 014): core redesign (C1 of cycle 013) — `EXCL_CORE=10` + `kAtt`×0.25 restores the three `sim` metrics with thresholds unchanged; D-014-DET restores the detector a/r semantics; declared cost = V0.4 `constant` regression | 2026-12-02 |
| `.swhouse/memory/patterns/2026-12-02-cycle-014-ablation-before-core.md` | patterns | Ablation to isolate the collapse cause before tuning; one tool replicating the test; two-factor remedy; reserved seeds; traps (stiff-core cost, inert term becomes active, metric max = initial state) | 2026-12-02 |
| `.swhouse/memory/errors/2026-12-02-cycle-014-detector-core-ratio-and-v04-constant.md` | errors | Inert term (`pc[5]`) becomes active in the frozen detector; and the collapse remedy (stiff core) regresses V0.4 `constant` | 2026-12-02 |
| `.swhouse/memory/decisions/2026-12-02-cycle-015-lab3d-solar-charge-model.md` | decisions | ADR (cycle 015): requirements v2 adopted, `lab3d/` with model S3 (solar charge, charge-gated Venus, Mercury cascade); existence POSITIVE 9/9 seeds | 2026-12-02 |
| `.swhouse/memory/patterns/2026-12-02-cycle-015-gate-before-force.md` | patterns | A slow internal state that gates the constructive forces makes a regime sequence emerge; do not drain it with the fast state; couple the reset for majority | 2026-12-02 |
| `.swhouse/memory/knowledge/lab3d-solar-charge-cycle.md` | knowledge | Lab3D observer definitions (figure-eight trap), typical phase durations, kRep overlap numbers, cost | 2026-12-02 |
| `.swhouse/memory/decisions/2026-12-02-cycle-016-lab3d-live-page.md` | decisions | ADR (cycle 016): single-file WebGL2 page, display palette vs frozen observer, pixel-based verification, C-1504 closed | 2026-12-02 |
| `.swhouse/memory/patterns/2026-12-02-cycle-016-verify-render-by-pixels.md` | patterns | Verify a render by reading pixels with disjoint colour buckets; neutral scene elements; probe WebGL2 headless first | 2026-12-02 |
| `.swhouse/memory/errors/2026-12-02-cycle-016-overlap-classifier-and-boundary.md` | errors | The blue scene box counted as a still particle; two colour channels with overlapping thresholds | 2026-12-02 |
| `.swhouse/memory/decisions/2026-12-02-cycle-017-lab3d-genetic-algorithm.md` | decisions | ADR (cycle 017): GA fitness on the frozen observer with monotone per-phase floors; seeded initial population (measured: random has no gradient); determinism by construction; operators that do not neutralise genes above the level; multi-fidelity with separate roles; blob Worker + identical synchronous path; held-out verdict | 2026-12-02 |
| `.swhouse/memory/patterns/2026-12-02-cycle-017-screening-seed-overfit.md` | patterns | One screening seed makes the GA optimise that seed (measured 0,471 vs 0,968 held out); fix = multi-seed screening + fixed held-out seeds; the verdict is only the held-out comparison with the same configuration | 2026-12-02 |
| `.swhouse/memory/errors/2026-12-02-cycle-017-ga-level-and-scaling-defects.md` | errors | E-1701 level operators neutralised the L2 genes (`mu`/`cBond`) so children of C15B were born dead; E-1702 the validation score overwrote the screening score; E-1703 a purely random population has no gradient; E-1704 a test asserting a property the population does not have | 2026-12-02 |
| `.swhouse/cycles/evidence-016/` | evidence | Cycle 016: page self-test JSON + 6/6 pixel checks, per-phase frames, the two cost runs, the core suite output | 2026-12-02 |
| `.swhouse/memory/patterns/2026-11-29-cycle-008-freeze-observer-before-tuning.md` | patterns | Freeze the observer before tuning the dynamics (no circular validation, validate on the state that will be observed, hash config+sources); energy ledger with independent accounts; constraint-with-exception is bypassable; monotonic counters are clocks; every equality test needs a failing twin | 2026-11-29 |
| `.swhouse/memory/errors/2026-11-15-cycle-001-builder-defects.md` | errors | The two Must-have defects fixed at cycle 001 (manual path; malformed `#asof`) | 2026-11-15 |
| `.swhouse/memory/errors/2026-11-19-cycle-002-lane-angle-unit-mismatch.md` | errors | Discs 180° off: lane math in longitudes vs `polar` screen angle; fixed by applying `thetaFor` once at draw time | 2026-11-19 |
| `.swhouse/memory/errors/2026-11-19-cycle-003-particles-imperceptible.md` | errors | Particles present but imperceptible (alpha 0,08, ~1 px/s); fixed with offscreen composite (globalAlpha 0,32) and element speeds | 2026-11-19 |
| `.swhouse/memory/errors/2026-11-19-cycle-004-site-defects.md` | errors | Six site defects found by self-test (E1 `0`-as-presence-flag; E2 impossible colour spec→refined; E3 lost `chunks.push`; E4 double `?`; E5 author `display` beats `[hidden]`; E6 403 before reading the body) | 2026-11-19 |
| `.swhouse/memory/errors/2026-11-20-cycle-005-opposition-not-through-centre.md` | errors | E-501: the straight opposition between disc edges is not a diameter when the two planets sit on different lanes; fix = build the segment on the A–B axis through the centre (+ cache-bust verification note) | 2026-11-20 |
| `.swhouse/memory/errors/2026-11-29-cycle-006-spike-environment-notes.md` | errors | Ten spike-session failures (PowerShell ExecutionPolicy, mislabelled states, inconclusive propagation, `file://` ESM, export/virtual-time, inconclusive GPU benchmark, version drift, and a self-corrected unexecuted claim) | 2026-11-29 |
| `.swhouse/memory/errors/2026-11-29-cycle-006-missing-state-fields.md` | errors | The engine did not expose `w/h/r0` → blank canvas (`NaN` transform) and a **`NaN` collapse metric that passed silently**; fix + the generalisable lesson (test every metric on a known fixture) | 2026-11-29 |
| `.swhouse/memory/errors/2026-11-29-cycle-007-adversarial-probes.md` | errors | Cycle-007 probes: incomplete state hash and the `adaptive` phase mode never invoked | 2026-11-29 |
| `.swhouse/memory/errors/2026-11-29-cycle-008-adversarial-probes.md` | errors | Cycle-008 probes (reproduced): `validate` accepts `kRep=0` → 54% pair collapse invisible to the gyration criterion; explicit integrator unstable with small mass (`ω·dt=2.24`) | 2026-11-29 |
| `.swhouse/memory/knowledge/astronomy-for-astrology-browser.md` | knowledge | Which ephemeris methods reach 0.1° over 1900–2100; the frame trap; ΔT; glyph emoji trap; time zones without a server | 2026-11-15 |
| `.swhouse/memory/knowledge/particle-elements-forces.md` | knowledge | Measured force/anti-collapse constraints, integrator stability limit, density/coalescence numbers, what distinguishes each regime (with the flow-ablation result), the R4/R5 limits, and Canvas-2D rendering/headless-verification notes. **Cycle 014: updated with the correct-sign + active-core measurements; cycle-006 regime numbers remain stale** | 2026-12-02 |
| `.swhouse/memory/decisions/2026-12-02-cycle-018-ga-confirmation-on-10-held-out-seeds.md` | decisions | ADR (cycle 018): the cycle-017 GA result **confirmed** on 10 fresh seeds with a pre-declared criterion (score 0,9810 vs 0,9703; cycles 3,90 vs 3,10; 8/10 wins; sign test p = 0,0547); limits declared | 2026-12-02 |
| `.swhouse/memory/decisions/2026-12-03-cycle-019-live-view-plan.md` | decisions | ADR (cycle 019): the plan for the "Diretta" live view — generation event + pure policy (`live-view.js`) + state machine in `app.js`; honest label (view ≠ evaluation); all Critic findings closed as DEC-1…DEC-10; feasibility verified by execution (probe 7/7) | 2026-12-03 |
| `.swhouse/memory/decisions/2026-12-03-cycle-020-live-view-implemented.md` | decisions | ADR (cycle 020): the plan implemented with no structural deviation — what now exists in the code, the measured matrix (live-view 19/0, --live 8/8, --dom 6/6, non-regressions identical), E-2001 dump defect, conditions C-2001…C-2003 | 2026-12-03 |
| `.swhouse/memory/patterns/2026-12-03-cycle-019-view-is-not-the-evaluation.md` | patterns | The view is not the evaluation: dedicated persistent label for the fidelity divergence; deep-copy payloads kept across async boundaries; the reason next to the number when a value legitimately dips | 2026-12-03 |
| `.swhouse/memory/validation/validation_matrix.md` | validation | Validation targets T1–T11 (PoC), S1–S4 (site), P1–P8 (particle lab), V0/V1/V2 (emergence) and **L3-1…L3-10 (Lab3D)** with per-cycle outcomes (… cycle 028) | 2026-12-07 |
| `.swhouse/memory/validation/non_regression_checklist.md` | validation | NRC: Type-A A-001…A-031, Type-H H-001…H-014 (matured cycle by cycle) | 2026-12-07 |
| `.swhouse/metrics/summary.yaml` | instance state | Cycle counts and memory-entry counts | 2026-12-07 |
| `.swhouse/reputation/scores.yaml` | instance state | Operator reputation (empty until Step 11 votes exist) | 2026-11-29 |
| `.swhouse/reputation/history/cycle-016.yaml` | instance state | Per-cycle reputation history for cycle 016 (no votes) | 2026-12-02 |
| `.swhouse/reputation/history/cycle-017.yaml` | instance state | Per-cycle reputation history for cycle 017 (no votes) | 2026-12-02 |

## Framework (read-only for this instance)

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `AGENTS.md` | operations | How the OpenCode adapter operates the Software House AI instance | 2026-11-15 |
| `software-house-ai/CONSTITUTION.md` | framework | The governing constitution | 2026-11-15 |
| `software-house-ai/protocols/operational-cycle.md` | framework | The 12-step cycle protocol | 2026-11-15 |
| `software-house-ai/agents/*.md` | framework | The 12 agent role definitions | 2026-11-15 |

## Gaps (recorded, not fabricated)

| Domain | Expected coverage | Gap? |
|--------|------------------|------|
| `docs/architecture/` | "What the deliverable is and how it works" | **GAP** — the architecture is described in the cycle record and the ADR instead. A dedicated `docs/architecture/overview.md` is not written yet; there is one component tree (`src/` layers), so it is cheap to add when a second consumer exists. |
| `docs/operations/` | "How to build / test / run" | **GAP** — the commands exist and are used (see the "How to run" section of `.swhouse/memory/validation/non_regression_checklist.md`) but are not yet collected into a `docs/operations/` document. Low priority for a one-file deliverable. |
| UML / ArchiMate diagrams | Model/diagram set | **Not applicable / deferred** — a single HTML file with a 7-layer pure-core/view split does not warrant UML deployment/sequence/state/class diagrams or ArchiMate views; the one reusable structural idea is captured as a **pattern** (`transit-aspect-snapshot.md`) rather than drawn. Do **not** invent diagrams for it. |
| `docs/decisions/` (project ADRs) | ADRs under `docs/` | **Moved by convention** — this instance records decisions under `.swhouse/memory/decisions/` (the framework's location for instance decisions). The cycle-001 ADR lives there. |

A document not listed here does not exist as far as the framework is concerned. The
deliverable now has a **second consumer** (the `site/` server, cycle 004): creating
`docs/operations/` (run/serve/test, including `node site/server.mjs` and the two site suites)
and `docs/architecture/` (the server-snapshot seam, the `core/` copy made by
`tools/site-build.mjs`) is now the recommended next documentation step. Update this map when
they exist.
