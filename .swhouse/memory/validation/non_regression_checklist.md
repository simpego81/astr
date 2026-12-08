---
artifact: non_regression_checklist
instance: astr
created: 2026-11-15
last_updated: 2026-12-07
owner: LIBRARIAN (Agent 07)
constitution_ref: Article 25
---

# Non-Regression Checklist — project `astr`

First NRC for this instance (created by the LIBRARIAN at cycle 001, Step 10).
Per `protocols/operational-cycle.md` Step 10 and `agents/07-librarian.md`, every
human/verifier-reported bug fixed in a cycle gets at least one item here, and the
checklist **grows** every cycle (it never shrinks except to merge duplicates).

**Type-A** = automated; run on every verification (Step 9) and every cycle that
touches a listed module. **Type-H** = human-only; needs an interactive session.

## Module list (what this NRC covers)

| Module | Path | Notes |
|---|---|---|
| Deliverable (shipped file) | `transiti.html` | single self-contained page, opens by double-click (`file://`) |
| Pure core + view sources | `src/` (`data.js`, `ephemeris.js`, `houses.js`, `timeres.js`, `format.js`, `describe.js`, `engine.js`, `view.js`, `fx.js`, `app.js`, `page.css`, `page.template.html`) | the page's own code; `transiti.html` is built from these by `tools/build.mjs`. `fx.js` (decorative canvas layer) was added in cycle 002 |
| Vendored dependency | `vendor/astronomy.browser.min.js` | MIT, 2.1.19, SHA-256 `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6` (embedded verbatim) |
| Tests / tools | `tests/`, `tools/` | not shipped; the verification harness |
| **Site deliverable (cycle 004)** | `site/` (`server.mjs`, `auth.mjs`, `store.mjs`, `natalcompute.mjs`, `lib/natal-aspects.js`, `public/**`) | the OAuth2 website; served by `node site/server.mjs`. Client `core/` is a byte-identical copy of `src/data·format·timeres` made by `tools/site-build.mjs` (cycle 005: `fx.js` is **no longer** copied — the site owns its particle layer `public/js/particles.js`). Changing `src/data.js`, `format.js` or `timeres.js` now also affects the site → rebuild `tools/site-build.mjs` and run the site suites |
| **Particle lab (cycle 006)** | `lab/` (`src/**`, `particle-elements.html`, `tools/*.mjs`, `tests/*.test.mjs`) | the four-elements particle lab; standalone, no dependency, no network. Built by `node lab/tools/build.mjs` from the `lab/src/**` sources. **Nothing under `src/`, `site/`, `transiti.html`, `vendor/`, `tests/`, `tools/` is modified by this deliverable** — the lab is independent of the PoC and the site |
| **Lab3D (cycle 015)** | `lab3d/` (`src/sim/*.js`, `tests/*.mjs`, `tools/*.mjs`) | 3D particle lab for requirements v2 (solar-charge model S3); pure core + single-file WebGL2 page `lab3d/lab3d.html` (cycle 016); independent of `lab/` (frozen by D-015-REQ) |
| **Lab3D server (cycle 028)** | `lab3d/server/` (`src/rng·genome·fitness·ga.php`, `tools/gen-vectors.mjs`, `tests/conformance.php`, `tests/run.mjs`) | the **server-side GA** (PHP port of `src/sim/rng,genome` + `src/ga/fitness,evolve`). It computes **no physics**: it consumes fitness results (an oracle) and takes every genetic decision. Conformance to the JS reference is proven by `node lab3d/server/tests/run.mjs`. Changing `lab3d/src/{sim/rng,sim/genome,ga/fitness,ga/evolve}.js` invalidates the golden vectors → regenerate (the harness does it) and re-run |

If a cycle modifies any of these, run **all Type-A items**. A Type-A regression is a
Critical finding (Article 25).

---

## Type-A items (automated)

### NRC-A-001 — Pure-core unit suite
- **Command:** `node tests/core.test.mjs`
- **Expected:** `36 PASS / 0 FAIL`
- **Covers:** AC-27 sign/degree **truncation** (29.999→`Ariete 29°59′`, 30.000→`Toro 0°00′`),
  AC-28/29 aspect detection (wrap-around, exact orb limit active, just beyond inactive),
  AC-30 orb display, AC-44 deterministic ordering, AC-32/33 descriptions (600/600 unique,
  correct `nature`), the **NaN → `status:'error'`** invariant, ΔT sign/magnitude
  (ΔT(2026-11-15)≈75.589 s, ΔT(1900)=−2.759 s), the `Intl` gap/ambiguous resolver, and the
  place-list validity (121 rows, valid zones/coords).
- **Status:** ✅ VERIFIED (cycle 001)

### NRC-A-002 — Ephemeris accuracy suite
- **Command:** `node tests/ephemeris.test.mjs`
- **Expected:** `6 PASS / 0 FAIL`, worst error `0.02183° (Luna @ 2100-12-31)` ≤ 0.1°
- **Covers:** AC-22/23/24. **Crucially** it asserts the **date-ecliptic frame** by measuring
  the date-vs-J2000 difference at **1900-01-01 (−1.3918°)** and **2100-12-31 (+1.3983°)**
  against the Horizons date-ecliptic values recorded in the cycle — i.e. it exercises the
  range **ends**, not only J2000 (where a frame bug is invisible). Also AC-25/26 houses at
  Rome + polar (Tromsø 69.65°N → `status=undefined`).
- **Status:** ✅ VERIFIED (cycle 001)

### NRC-A-003 — Static shipped-artifact checks
- **Command:** `node tests/static.test.mjs`
- **Expected:** `9 PASS / 0 FAIL`
- **Covers:** AC-02 static surface (no `<script src>`/`<link>`/`<img>`/`fetch`/`XHR`/
  `sendBeacon`/`WebSocket`/`@import`/`url(http`; exactly 1 user-clickable anchor; CSP present
  with `form-action 'none'` + `base-uri 'none'`); the Destroyer P5 rule
  (**no `innerHTML`/`insertAdjacentHTML`/`outerHTML`/`document.write` with a variable**);
  the C2 seam (**`Astronomy.` only inside the ephemeris block**); the vendor SHA-256; the MIT
  and CC BY-SA notices; and **no "Antero Alli"** (D5-revised).
- **Status:** ✅ VERIFIED (cycle 001)

### NRC-A-004 — Manual coordinates path draws a chart (regression for error 1)
- **Commands (any one path):**
  - Stored-manual reload: seed `astr.v1.natal` with a manual record
    (`{mode:'manual', lat:41.9028, lon:12.4964, tz:'Europe/Rome'}`, date/time), then
    `msedge --headless=new --dump-dom "file:///C:/projects/astr/transiti.html"` and inspect
    `#wheelHost` / `#tableHost` / `#banner`.
  - Manual form submit: use an instrumented scratch copy (test-only submit driver, no
    browser-automation needed) with lat 41.9028, lon 12.4964, Europe/Rome.
- **Expected:** banner **empty**; no `Uncaught`/`TypeError` in the log; **wheel transit
  lines = table rows = 13** with identical `data-transit-id` sets (AC-10 + AC-54 hold).
- **Regression it guards:** `persist()` reading `b.manual` which no producer set
  (uncaught `TypeError`, 0/0) — see `memory/errors/2026-11-15-cycle-001-builder-defects.md`.
- **Status:** ✅ VERIFIED (cycle 001 re-verification, Edge + Chrome)

### NRC-A-005 — Malformed `#asof` never throws (regression for error 2)
- **Commands:**
  - `msedge --headless=new --enable-logging=stderr --dump-dom "file:///C:/projects/astr/transiti.html#asof=%"`
  - repeat with `#asof=%ZZ`, `#asof=abc`, and a valid `#asof=2000-01-01T12:00:00Z`.
- **Expected:** for `%`, `%ZZ`, `abc` → **no `Uncaught` / `URIError`** in the console log;
  a **visible** notice "Parametro #asof non valido o fuori dall'intervallo 1900-2100:
  ignorato."; the verification banner stays hidden; the stored chart still draws (13/13).
  For the valid instant → the red "ISTANTE DI VERIFICA — non è l'ora attuale" banner and
  `document.title` set (AC-37 not regressed).
- **Regression it guards:** unguarded `decodeURIComponent` → uncaught `URIError`, `boot()`
  aborted before the stored chart computed — see the errors file above.
- **Status:** ✅ VERIFIED (cycle 001 re-verification, Edge + Chrome)

### NRC-A-006 — View harness (wheel/table DOM) — cycle 002 UI
- **Command:** `node tools/make_view_harness.mjs` then run `tests/browser/view_harness.html` headless (`--headless=new --allow-file-access-from-files --virtual-time-budget=8000 --dump-dom`).
- **Expected:** `16 PASS / 0 FAIL`. **Covers:** wheel/table id sets identical; **AC-49** stem base at true longitude (≤1°); **AC-101** no `.disc-num`/`.cell-num` and the marker shows a planetary glyph; **AC-103** three drawn rings; **AC-104** natal discs drawn (Asc/MC are not discs); **AC-136** two Asc/MC ticks with a text label and `data-point-id`; **AC-105a** 12 sectors, 3 per element; **AC-105c** sign label box inside band + own sector for **24 rotations**; **AC-137** transit displacement ≤12° on a 10° cluster; **AC-59** no two disc markers overlap (centre distance ≥ 2R); **AC-41** empty state.
- **Note:** AC-49 was **rewritten** in cycle 002 (disc may be spread for de-overlap → true longitude lives on the stem); AC-59's method was **corrected** to centre-distance (axis-aligned boxes gave false overlaps for diagonal discs).
- **Status:** ✅ VERIFIED (cycle 002, Edge 157 headless)

### NRC-A-007 — Interaction harness — cycle 002 UI
- **Command:** run `tests/browser/interaction_harness.html` headless (as above).
- **Expected:** `verdict=PASS`; AC-47 row selected; AC-51 line selected + panel text equals row + body selection; AC-39 selection persists on rerender; wheel click selects row and vice-versa; Esc clears; **AC-57** at 360 px `scrollWidth ≤ clientWidth` (no horizontal overflow); 13 rows / 13 lines; AC-54 id sets identical.
- **Status:** ✅ VERIFIED (cycle 002, Edge 157 headless)

### NRC-A-008 — Network harness (AC-02) — cycle 002 UI
- **Command:** run `tests/browser/network_harness.html` headless.
- **Expected:** `resourceEntries = 0`, `redirectCount = 0`, `AC02_zeroSubresourceRequests = true`, chart drawn (13 rows).
- **Status:** ✅ VERIFIED (cycle 002, Edge 157 headless)

### NRC-A-009 — WCAG contrast audit (AC-115/AC-116) — cycle 002 dark theme
- **Command:** `node .swhouse/cycles/evidence-002/step9-contrast.mjs`
- **Expected:** `44 PASS / 0 FAIL`. Text ≥ 4,5:1 (fg/muted/warn/err/ok/accent on panel; element ink on sector fill; disc glyph; notice/banner/stale/buttons/rows); non-text ≥ 3:1 (rings, natal/trans/element outlines, all five aspect colours at opacity 0,55 and 1,0); particle alpha cap ≤ 0,35.
- **Status:** ✅ VERIFIED (cycle 002)

### NRC-A-010 — Layout / symbol size / particle alpha (AC-109/119/120b) — cycle 002
- **Command:** run `.swhouse/cycles/evidence-002/step9-measure.html` headless (virtual-time-budget ≥ 16000).
- **Expected:** wheel entirely in viewport at 1280×720 (top 127, bottom 687) and 1366×630 (127–597); symbol font-reso ≥ 14 px at 1280/1366 and ≥ 10 px at 360; no horizontal overflow; canvas alpha max ≤ 0,35 (measured 20/255 = 0,078).
- **Status:** ✅ VERIFIED (cycle 002, Edge 157 headless)

### NRC-A-011 — Particle layer behaviour (AC-123) — cycle 002
- **Command:** run `.swhouse/cycles/evidence-002/step9-fx.html` headless.
- **Expected:** `canvasInStage`, `canvasAriaHidden`, `pausedIsRunning=false`, `pausedNoFrames=true` (0 animation callbacks when paused), `runningFramesIncrease=true` (loop advances when running).
- **Note:** in headless `--virtual-time-budget`, real rAF does not advance; the checks drive the loop with a stubbed `requestAnimationFrame`.
- **Status:** ✅ VERIFIED (cycle 002, Edge 157 headless)

### NRC-A-012 — Particles are visible and in motion (AC-120b, AC-126) — cycle 003
- **Commands:**
  - run `.swhouse/cycles/evidence-002/step9-measure.html` headless → read `canvasAlphaMax`.
  - run `.swhouse/cycles/evidence-002/step10-reduced-probe.html` headless → `REDUCED` must be reported (to rule out AC-124 as the cause of a "static" report).
  - screenshot with a chart (`seed-shot.html`) and look at the sign band.
- **Expected:** `canvasAlphaMax ≤ 0,35` (measured **82/255 = 0,322**) **and** the particle dots are visible in the sign band, coloured per element, moving counterclockwise. `pausedNoFrames=true` when paused.
- **Regression it guards:** the layer being present-but-imperceptible (alpha 0,08, ~1 px/s) — see `memory/errors/2026-11-19-cycle-003-particles-imperceptible.md`.
- **Status:** ✅ VERIFIED (cycle 003, Edge 157 headless)

### NRC-A-013 — Site pure/natal unit suite — cycle 004
- **Command:** `node tests/natal.test.mjs`
- **Expected:** `--- natal: 46 PASS / 0 FAIL ---`
- **Covers:** the site's pure modules: `lib/natal-aspects.js` (no self-aspects; Asc/MC only as
  receiving body; orb = max of the two bodies; descriptions from the shared KEYWORDS table),
  `natalcompute.validateBirth` (garbage/ambiguous resolution, gap → error), `computeSnapshot`
  determinism + immutability, `aspect-colors` (cluster/hue/contrast: tense pairs ΔHue ≥ 60°,
  unrelated ≥ 25°, WCAG contrast ≥ 4,5:1, deterministic), `house-icons` (12 stroke-only
  pictograms, `stroke-width` = 1,9, no `fill`), and the AC-216 client budget (≤ 150 KiB;
  measured **80,8 KiB**).
- **Note:** the content check is anchored to the PoC core: the snapshot's aspects must equal
  the natal aspects computed by the same core (AC-201 *by construction*).
- **Regression it guards:** E1 (cluster split from a `0` used as a presence flag — see
  `memory/errors/2026-11-19-cycle-004-site-defects.md`).
- **Status:** ✅ VERIFIED (cycle 004, Node 26.13.1)

### NRC-A-014 — Site server integration suite — cycle 004
- **Command:** `node tests/site.test.mjs`
- **Expected:** `--- site: 70 PASS / 0 FAIL ---` (real HTTP on an ephemeral port, real cookies)
- **Covers:** AC-205…AC-219 and Destroyer D1–D10: session cookie forgery → 401; CSRF
  (`Origin` / `X-Requested-With` / login-state) → 403; PKCE + one-time code; CSP with no
  inline script; path traversal → 404; `/demo/*` → 404 without `DEMO_AUTH`; Google provider
  → 503 when unconfigured; birth-data validation; chart round-trip (upsert, one per user);
  two users isolated (A cannot read B's chart); GDPR delete; production refuses to start
  with `DEMO_AUTH=1` or without `SERVER_SECRET`/Google creds; body > 8 KB → 413 (and the
  keep-alive stream stays intact).
- **Regression it guards:** E3 (lost `chunks.push` in `readBody`), E4 (double `?` in the demo
  callback), E6 (403 before reading the body corrupted keep-alive) — see
  `memory/errors/2026-11-19-cycle-004-site-defects.md`.
- **Status:** ✅ VERIFIED (cycle 004, Node 26.13.1)

### NRC-A-015 — Natal-wheel geometry: straight aspects + hemisphere background — cycle 005
- **Command (headless browser, as NRC-A-004/A-005):**
  1. `$env:DEMO_AUTH='1'; $env:PORT='8123'; node site/server.mjs` (background)
  2. Edge headless with a **fresh profile** (avoid the `.js` cache, `max-age=3600`):
     login `http://127.0.0.1:8123/auth/start?provider=demo&auto=1`, then `/demo/seed`, then
     `--dump-dom http://127.0.0.1:8123/app`.
  3. Assert on the DOM: (a) every `.arc.asp-quadrato` has `d` ending in `L 500 500`;
     (b) exactly **one** `.arc.asp-opposizione` path and the line through its two points
     contains `(500,500)`; (c) congiunzione/sestile/trigono still use `Q` (Bézier);
     (d) `#hemi-clip` and `#hemi-grad` exist; (e) each straight aspect is preceded by a
     `.arc-halo` (dark under-stroke) and the square `stroke-dasharray` is `30 18`, not the
     sub-pixel `7 5` (with `pathLength="1000"` a small dasharray is invisible).
- **Expected:** `quadrato d = "M … L 500 500"`; `opposizione` single, through centre; curved
  aspects keep `Q`; hemisphere clip+gradient present; `#astr-selftest` `arcs:11`; 5 straight
  aspects + 5 `.arc-halo`.
- **Regression it guards:** E-501 (opposition chord not through the centre when the discs sit on
  different lanes) — see `memory/errors/2026-11-20-cycle-005-opposition-not-through-centre.md`.
- **Status:** ✅ VERIFIED (cycle 005, Edge 157 headless, fresh profile)

### NRC-A-016 — Particle lab pure-core + schema suites — cycle 006
- **Commands:** `node lab/tests/sim.test.mjs`, `node lab/tests/params.test.mjs`
- **Expected:** `--- sim: 26 PASS / 0 FAIL ---` and `--- params: 13 PASS / 0 FAIL ---`
- **Covers:** the pure core loaded exactly as the built page loads it (`vm`, shared `globalThis.PE`):
  no NaN over a cycle (AC-604); **no global collapse** — radius of gyration ≥ 60 % of the uniform
  value and mean nearest-neighbour ≥ 0.5·r0; the overlapping-pair fraction is *reported* (< 25 %);
  the bond degree never exceeds `maxBonds` (AC-607); determinism (same seed → same full-state hash)
  and **frame-rate independence** (`advance(1/60)×2 == advance(1/30)×1`); rupture happens with a
  recorded cause and **the AC-605 ablation** (with every parameter frozen at the Water value,
  rupture still occurs via `activation`); the phase controller holds no particle state (AC-609);
  metrics on a hand-built fixture; extreme parameter draws never produce NaN.
  The **params** suite: unique ids, valid ranges, defaults in range, cross-constraints
  (`kAtt < 0.6·kRep`, transition ≤ shortest phase, `rForm ≥ r0`), clamping, and **no unknown key
  survives** into the config (a whitelist, not a spread → also defeats `__proto__`).
- **Regression it guards:** the `w/h/r0`-missing defect that made the collapse metric `NaN` and the
  canvas blank — see `memory/errors/2026-11-29-cycle-006-missing-state-fields.md`.
- **Status:** ✅ VERIFIED (cycle 006, Node 26.13.1)

### NRC-A-017 — Particle lab browser self-test — cycle 006
- **Command:** headless Edge, fresh profile:
  `msedge --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=20000
  --dump-dom "file:///C:/projects/astr/lab/particle-elements.html#selftest&t=42"`,
  then read `<pre id="selftest">` (and `globalThis.__pe`).
- **Expected:** `nan:false`; **`litPixels` ≫ 0** (the canvas actually paints — a sanity probe draws a
  known 80×80 rect and reads pixels back); `phase:"water"`; no `Uncaught`/`TypeError` in the console
  log; the page's CSP is `default-src 'none'` and it references no external script/link.
- **Note:** the self-test advances the engine by **simulated** time without rAF, so it is
  deterministic; the pixel check is what makes "the frame is really drawn" non-falsifiable.
- **Status:** ✅ VERIFIED (cycle 006, Edge 158 headless: 0 console errors, 440.736 lit pixels,
  canvas 1254×707)

### NRC-A-018 — Particle lab relation report (R1–R7) — cycle 006
- **Command:** `node lab/tools/relations.mjs --seeds 1,2,3,4,5` (tuning) and
  `--seeds 101,102,…,110` (held-out validation).
- **Expected:** **14 PASS / 2 FAIL**, the two failures being the **R4** water-ordering checks
  (bond-length CV ≤ 0.7×Air and ≥ 60 % of bonds within ±10 % of rest). This is a **recorded
  experimental result** (limitation L1), identical on tuning and validation seeds — not a code bug
  that masks. The report also prints the multi-model comparison output
  (`lab/tools/experiment.mjs --rupture S1`).
- **Status:** ✅ VERIFIED AS EXPECTED (cycle 006) — 14/16 on both seed sets; R4 documented.

### NRC-A-019 — Particle lab parameter-safety validation — cycle 008 (implemented with M0-09, cycle 009)
- **Command:** `node lab/tests/params.test.mjs` (cases "M0-09 …") plus `node lab/tools/validate.mjs`.
- **Expected:** `Params.validate` **rejects** `kRep=0` with `kAtt>0` (anti-collapse without the
  `kRep>0` exception) and on the **worst case** of the population distributions; and rejects any
  configuration whose worst-case `ω_max·dt` (max `bondK`/`K_ij`/`kRep`, min `m`) reaches the
  integrator stability limit 2 (with a declared margin).
- **Regression it guards:** D-807 (`kRep=0` accepted → 54% pair collapse invisible to the gyration
  criterion; reproduced 2026-11-29) and D-808 (small mass → explicit integrator unstable;
  reproduced 2026-11-29). See `memory/errors/2026-11-29-cycle-008-adversarial-probes.md`.
- **Status:** ✅ VERIFIED (cycle 009) — `params.test.mjs` rejects `kRep=0/kAtt>0`, duplicate order,
  `rForm>rc`, `adaptive`, and worst-case instability.

### NRC-A-020 — Particle lab M0 foundations (hash, swap-remove, fail-fast, momentum, ablation, pair formation) — cycle 009
- **Command:** `node lab/tests/m0.test.mjs`.
- **Expected:** `m0: 23 PASS / 0 FAIL`. Covers: registry reflection (every typed array of
  Engine/Bonds declared); **bit-exact** full-state hash (mutating any registered field by 1 ulp
  changes the hash); swap-remove preserves every field of the surviving bonds; fail-fast names a
  non-finite value and the hash refuses it; `bondK=0` still ages/strain/breaks bonds; rupture
  injects no momentum (removed fixed impulse); pair-keyed bond formation; momentum conserved in
  isolation; append-only report refuses overwrite.
- **Regression it guards:** D-912 (quantised hash), the cycle-006 missing-state-fields defect
  (unregistered array), D-804 (hidden clock via counters), the fixed rupture impulse.
- **Status:** ✅ VERIFIED (cycle 009, Node 26.13.1).

### NRC-A-021 — Particle lab visual-validation & optimisation pipeline — cycle 010
- **Command:** `node lab/tests/opt.test.mjs` (plus the existing lab suites, unchanged:
  `sim` 26/0, `params` 22/0, `static` 4/0, `m0` 23/0).
- **Expected:** `opt: 23 PASS / 0 FAIL`. Covers: phase/transition window arithmetic; the
  instrumented run produces finite indicators and every phase aggregates; the **hierarchical
  fitness** with a mandatory **per-phase floor** (a phase under 0.5 is a gate, not a slope);
  Fire rewards real expansion; the genome bounds and dependencies (`kAtt < 0.6·kRep`,
  `rForm ∈ [r0, rc]`); and the GA runner is deterministic and logs every candidate with its
  per-phase scores.
- **Regression it guards:** the false-positive diagnosis of `frozen`/`rigid` flags (0 = healthy);
  the `dt`-hard-coded step counts (now `getDt()`-aware); and promotion of an overfit candidate
  (the runner validates on **held-out** seeds and the floor gate blocks a failed phase).
- **Status:** ✅ VERIFIED (cycle 010, Node 26.13.1).

### NRC-A-022 — Particle lab detector + population (M1/M2) and V2/population runners — cycle 011
- **Commands:**
  `node lab/tests/detector.test.mjs` · `node lab/tests/population.test.mjs` ·
  `node lab/tools/detect.mjs --seeds 1,7,42 --seconds 48 --negatives --robustness` ·
  `node lab/tools/population.mjs` · plus the existing suites
  (`sim` **27**/0 — was 26, the cosmetic overlap bound moved 30%→**45%** with a 3-seed
  measurement, see D-111g; `params` 22/0; `static` 4/0; `m0` 23/0; `opt` 23/0).
- **Expected:** `detector: 19 PASS / 0 FAIL` (V2.1 fixtures μ ≥ 0.7 each, hysteresis,
  short negatives, purity: engine never references the detector, configHash stable);
  `population: 25 PASS / 0 FAIL`; `detect.mjs` → **V2 verdict GREEN** (V2.2 100%/phase,
  Fuoco↔Aria < 5%, V2.3 zero transitions, V2.4 invariance > 90% at N=500/1000, V1.5
  CV ≥ 0.1) and — with `--freeze` only after green — a freeze record;
  `population.mjs` → **assortativity gate RED by design** (honest negative, AC-1108:
  Aatt 0.89–1.00) with the legacy control green; exit code 1 is the EXPECTED state
  until M3/M4 redesigns the bonding rule.
- **Regression it guards:** the frozen detector (`detectorConfigHash bceeaf72` — any
  change to `lab/src/sim/detector.js` CONFIG or indicator computation must re-run V2 and
  re-freeze); the validation-Regista keyframes (declared in `detect.mjs` `VKEY`, distinct
  from the shipped page defaults — D-111f); the cosmetic overlap bound at 45% (measured
  35.8–40.4% on seeds 1/7/42, compressed-gel tail, physical guards unchanged);
  legacy mode bit-identity; the population entering the state hash and the energy
  ledger via the single `pairCoeffs` source.
- **Status:** ✅ VERIFIED (cycle 011, Node 26.13.1; `population.mjs` gate intentionally
  RED — see `memory/decisions/2026-11-30-cycle-011-m1-detector-m2-population.md`).

### NRC-A-023 - Particle lab planetary engine + pair-force sign + core redesign (G-M1b/G-M1c, cycle 012; updated cycle 013, cycle 014)
- **Commands:** `node lab/tests/planets.test.mjs` - `node .swhouse/cycles/evidence-014/legacy-baseline.mjs` (compare with `evidence-014/hash-baseline.after-core.json`) -
  `node lab/tools/regimes.mjs --seeds 1,7,42,3,5,11,13,17` - `node lab/tools/validate.mjs` (finite `measured`) - `node lab/tools/detect.mjs --seeds 1,7,42 --seconds 48 --negatives --robustness`.
- **Expected (since cycle 014, correct sign + active core):** `planets: 22 PASS / 0 FAIL` (07 direction, 07b `F=-dU/dr`,
  **07d** `F=-dU/dr` with `EXCL_CORE=10` active, 07c isolated-pair energy); legacy/dist hashes **= the cycle-014 baseline**
  (legacy `f32d40aa daecdc48 2e90657e`, dist `d16d083f 2a66f902 e92b6e01`) and `bceeaf72`;
  `regimes.mjs`: fire 3/3, air-with-flow 3/3, water 3/3, **earth 0/3, air-without-flow 0/3, order 0/8** (unchanged);
  `detect.mjs`: **V2 GREEN**; `validate.mjs`: **timeline RED (~10.6-13.0%) AND constant RED (5.8-8.0%)**.
- **`sim.test.mjs` = 27 PASS / 0 FAIL (cycle 014)** — the cycle-013 expected-red `sim 24/3` (D-013-RECAL = B) is **resolved**;
  `sim.test.mjs` was NOT modified (thresholds unchanged).
- **Regression it guards:** the pair-force sign (a sign flip makes 07/07b FAIL); the exclusion core in the force/potential
  (07d); wide arrays hashed at live length; no controller; `Ledger.residual` with hand-built accounts.
- **Cycle-014 known-reds/notes:** `relations.mjs` **12 PASS / 3 FAIL** (R1 Terra>=Acqua, R4 x2; R6 now PASSes); `validate.mjs`
  case `constant` **regressed** from <2% (cycle 013) to 5.8-8.0% — an integration error of the stiff core that **scales with
  `dt`** (declared; OPEN condition). `detector.js:191` restored to `rep += pc[0]*uu` (D-014-DET) — CONFIG hash `bceeaf72`
  unchanged; the freeze V2.5 source hashes are stale and the deviation is recorded.
- **Status:** VERIFIED (cycle 014, Node 26.13.1) with the declared reds.

### NRC-A-024 - Lab3D core: genome, no-clock engine, frozen observer, existence of the F->T->A->W->F cycle (cycle 015)
- **Module:** `lab3d/` (new in cycle 015; independent of `lab/`, which is frozen by D-015-REQ).
- **Command:** `node lab3d/tests/core.test.mjs`
- **Expected:** `lab3d core: 33 PASS / 0 FAIL` (~1-2 min). Includes: observer config hash `704f3459`; AC-1501 (trajectory
  invariant under a clock shift); strict momentum test + failing twin; preset `C15B` >= 2 full cycles in 40 s on seed 404;
  Sun off / Mercurio off -> 0 cycles; shuffled-dwell negative control.
- **Regression it guards:** a timer creeping into the forces; an observer edited after tuning; loss of the cycle after an
  engine change; silent acceptance of malformed imported genomes.
- **Status:** VERIFIED (cycle 015, Node 26.13.1).

### NRC-A-025 - Lab3D page: live 3D render + observer state + genome export/import (cycle 016)
- **Module:** `lab3d/` (page layer: `src/render/*`, `src/ui/panel.js`, `src/app.js`, `tools/build.mjs`, `tools/verify-page.mjs`).
- **Commands:** `node lab3d/tools/build.mjs` (must end with "seam OK") - `node lab3d/tests/core.test.mjs` -> **44 PASS / 0 FAIL** -
  `node lab3d/tools/verify-page.mjs --times 8,14,26,30` -> **6 PASS / 0 FAIL** (Fire warm-dominant, Water cold-dominant + green bonds,
  observer hash 704f3459, no NaN, pixels lit).
- **Regression it guards:** a scene timer (`setTimeout`/`setInterval` break the build); a palette that stops tracking speed; a page whose
  labels do not come from the frozen observer; a genome export that does not reproduce the individual (test D6); the pixel classifier drifting
  into overlapping buckets (errors E-1601/E-1602).
- **Status:** VERIFIED (cycle 016, Edge headless software WebGL2, Node 26.14.0).

### NRC-A-026 - Lab3D genetic algorithm: fitness on the frozen observer, evolution, worker protocol (cycle 017)
- **Module:** `lab3d/` (new `src/ga/fitness.js`, `src/ga/evolve.js`, `src/ga/worker.js`, `src/ui/ga-panel.js`; touched
  `src/app.js`, `src/page.template.html`, `src/page.css`, `tools/build.mjs`, `tools/verify-page.mjs`).
- **Commands:**
  - `node lab3d/tools/build.mjs` -> must end with "seam OK" (the purity seam now covers `src/ga/` too, and the build
    assembles the worker bundle into `<script id="ga-src">`).
  - `node lab3d/tests/core.test.mjs` -> **66 PASS / 0 FAIL** (includes fitness determinism AC-1701, floor gate AC-1702,
    anti-shortcut AC-1703, operators AC-1704, resume AC-1706, budget, compare()).
  - `node lab3d/tests/worker.test.mjs` -> **9 PASS / 0 FAIL** (`started` -> `progress`.. -> `done`, compare, export/import,
    best, unknown command error) in a `vm` sandbox with a fake `self`.
  - `node lab3d/tools/run-ga.mjs --experiment floors --k 10` -> the gradient measurement (C15B 0,841; 10 random individuals 0,000-0,066).
  - `node lab3d/tools/run-ga.mjs --gens 6 --pop 16 --seed 7 [--seeds 11,22]` -> screening improvement + the held-out verdict.
  - `node lab3d/tools/verify-page.mjs --ga --gens 2 --pop 8` -> **7 PASS / 0 FAIL** (the page itself runs the GA);
    `--dom` -> **5 PASS / 0 FAIL** (panel built, no render error, the blob Worker spawns and answers).
- **Expected:** the screening score improves; the held-out verdict is reported whether it improves **or not** (the
  1-seed screening run is expected to LOSE on held-out seeds — that is the recorded scientific result, not a defect).
- **Regression it guards:** a fitness that reads the genome or a clock; operators that neutralise genes above the current
  level (E-1701: children of C15B were born dead); a validation score overwriting the screening score (E-1702); a
  resume that reproduces a different run; an unseeded random drawn anywhere in `ga/` (build-enforced); a GA that
  optimises the screening seed only (guarded by the fixed held-out seeds 909/1111/1313).
- **Status:** VERIFIED (cycle 017, Node 26.14.0; Edge headless software WebGL2). Declared: the browser Worker completing
  a generation under `--dump-dom` is not observable (virtual time) -> `lab3d.html#gaworker` is a human check.

### NRC-A-027 - Lab3D live view: policy, honest label, camera preservation, terminal state (cycle 020, D-019-LIVE)
- **Module:** `lab3d/` (new `src/ui/live-view.js`, `tests/live-view.test.mjs`; touched `src/ui/ga-panel.js`, `src/app.js`,
  `src/page.css`, `tools/build.mjs`, `tests/load.mjs`, `tools/verify-page.mjs`). **No file in `src/sim/`, `src/ga/`,
  `src/render/` is touched.**
- **Commands:**
  - `node lab3d/tests/live-view.test.mjs` -> **19 PASS / 0 FAIL** (apply with byte-identical genes; deep copy immune to
    in-place mutation A-3; ignore on off/suspended/null-best at gen 0 AND gen > 0 (A-2); dedup; defer on pause;
    belowBestEver + level; import-resume apply (DEC-1b); fresh-reset not muted by a stale lastGen).
  - `node lab3d/tools/verify-page.mjs --live` -> **8 PASS / 0 FAIL** (one apply per generation, genes = generation best,
    camera preserved at constant N (DEC-5), nothing applied at gen 0, "riproduzione indicativa" in the label (AC-2),
    terminal label without applying (DEC-6), pixels lit, observer hash frozen).
  - `node lab3d/tools/verify-page.mjs --dom` -> **6 PASS / 0 FAIL** (the 5 cycle-017 checks + the "Diretta" control).
  - Non-regression: `core.test.mjs` 66/0, `worker.test.mjs` 9/0, `--ga` 7/7 unchanged (NRC-A-025/A-026 still green).
- **Expected:** every generation of an armed view applies exactly `summary.best.genes`; the label always states the view
  fidelity and that the view is NOT the scored simulation; a stopped run shows a terminal label and applies nothing.
- **Regression it guards:** genes applied by live reference instead of deep copy (the sync path mutates in place —
  verified necessary, not prudential); a `'done'` after a plain step mistaken for a terminal state; the camera
  re-centred at every generation (fights the user's gestures); a stale `lastGen` muting a new run after
  stop/start/import; the live label written to `panel.message` (single slot, last-write-wins — B-3/E5-1).
- **Status:** VERIFIED (cycle 020, Node 26.14.0; Edge headless software WebGL2; evidence-020/).

### NRC-A-029 - Lab3D engine exactness against a frozen reference + performance bench (cycle 023, D-022-SCALE stage 1)
- **Module:** `lab3d/` - touched `src/sim/engine.js` (exact optimisations of the pair loop and `bonded()`); new `tests/ref/engine-ref.js` (frozen copy of the cycle-022 engine: DO NOT edit, it is the oracle), `tests/exact.test.mjs`, `tools/bench.mjs`; `tests/load.mjs` (`loadRefEngine`, `loadCurEngine`). `observer.js`, `fitness.js`, GA, `render/` untouched.
- **Commands:** `node lab3d/tests/exact.test.mjs` -> **37 PASS / 0 FAIL** (state hash = raw bytes of x,y,z,vx,vy,vz,q,lastDis + sorted adjacency + bond ages + deg + counters + events + RNG draws; N=200/1000, 3 seeds, up to 2400 substeps; 5 gene variants incl. no attraction, valence 2, other radii, bonds that stretch-break; small/dense boxes; mutants of the optimised code are caught; **cycle 029** adds 7 checks that pin the `exact-v1` profile — `exp(0)=1`, `exp(-1/24)` and `cbrt(5)` bit patterns, `cbrt(1)=1`, the domain/NaN fail-fast, `ENGINE_VERSION`) - `--long` -> **42 PASS / 0 FAIL** (adds N=5000 incl. a warm 2000-substep state, N=1000 2400 substeps) - `node lab3d/tools/bench.mjs [--n ...] [--reps 5]` (current vs reference interleaved in one session; ratios, cold and warm, scale exponent).
- **Regression it guards:** any engine change that alters the physical state (a dropped pair, a changed visiting order, a stale scratch buffer, a different `bonded` answer). Bit equality is the right gate ONLY because the optimisation keeps the summation order; an intervention that reorders sums (cycle 026 class O) must NOT use this test but T2/T3 (shadow + distributions).
- **Rule:** when the engine changes on purpose (new physics, new `ENGINE_VERSION`), `ref/engine-ref.js` is replaced in the same cycle with the Owner's agreement and the reason recorded.
- **Status:** VERIFIED (cycle 023; **updated cycle 029**). In cycle 029 the engine adopted the `exact-v1` math profile (D-029-EXACTV1): the oracle `tests/ref/engine-ref.js` was **replaced** by the exact-v1 snapshot (D-023 rule; the cycle-022 oracle is preserved in `evidence-029/engine-ref-cycle022.js`), `ENGINE_VERSION` is now `lab3d-engine/2`, the box is a single source (`L3.boxFor`, itself exact `cbrt`), and the expected counts became **37 PASS / 0 FAIL** (42/0 `--long`). The cross-engine bit-identity property is guarded by **A-032**. **Declared gaps:** timings are from one shared Windows machine (Node 26 / V8), not the Owner's browser.

### NRC-A-030 - Lab3D parallel GA: pool, byte-identical export, honest note (cycle 024, D-024-POOL)
- **Module:** `lab3d/` - touched `src/ga/pool.js` (new), `src/ga/evolve.js` (`stepAsync`, `precompute`), `src/ga/fitness.js` (`combine`), `src/ga/worker.js` (`pool`/`serve`, `poolSize()`), `src/ui/ga-panel.js`, `src/app.js`, `tools/pool.mjs`, `tools/run-ga.mjs --workers`; new `tests/pool.test.mjs`. `engine.js`, `observer.js` (704f3459), `render/` untouched.
- **Commands:** `node lab3d/tests/pool.test.mjs` -> **40 PASS / 0 FAIL** (exportRun byte-identical for K=1/3/4/5/64 and inverted/pseudo-random completion order; real worker_threads; dead/closed/empty pool degrades to serial; mutants caught) - `node lab3d/tools/build.mjs` (purity gate on the assembled bundle) - `node lab3d/tools/run-ga.mjs --gens 4 --seed 7` vs `--workers 8`: identical JSON (SHA256).
- **Regression it guards:** a result in the wrong slot; combine by arrival order; pool state leaking into `exportRun`; a hang on an empty pool; a panel note that announces a dead pool; a build broken by a name that trips the `fetch(` purity gate (E-2401).
- **Status:** VERIFIED (cycle 024; **narrowed cycle 029**). The "identity only on one JS engine" gap was the `exact-v1` consequence of `Math.exp`/`Math.cbrt`; with D-029-EXACTV1 the engine math is exact, so pool exports are bit-identical across engines (see A-032). **Remaining gap:** timings Node/V8 only; real-browser path -> NRC-H-013.

### NRC-A-031 - Lab3D server GA (PHP) conformant to the JS reference (cycle 028, D-028-SERVERGA; matrix L3-10)
- **Module:** `lab3d/server/` — new: `src/rng.php`, `src/genome.php`, `src/fitness.php`, `src/ga.php`, `tools/gen-vectors.mjs`, `tests/conformance.php`, `tests/run.mjs`. No `lab3d/src` file touched (the JS reference is the oracle, not a dependency of the server).
- **Command:** `node lab3d/server/tests/run.mjs` (generates `tests/golden.json` from the JS reference, then runs `php tests/conformance.php`). Expect **12 PASS / 0 FAIL**: `Fitness::configHash == dbafced1`; `Rng.unit`/`gauss` **20005/0**; `Genome.random` **12000/0**; `Fitness.combine` **1500/0**; **8 replays 0 FAIL** (recorded cycle-024 golden run; forced L1→L2 promotion; re-injection; the `promote aliasing` 1-generation run; synthetic archive pruning; and a 700-generation L2 run ≈ 20k operator calls) with **no oracle cache miss**.
- **Regression it guards:** any server-side genetic decision that differs from the reference — an operator channel, a rounding/`imul` mismatch, a gene built out of order (the fitness key is `JSON.stringify(genes)`), a wrong selection/elite/archive rule. The failure mode is a **cache miss** naming the diverging genome (verified load-bearing: mutating the mutation channel fails every replay; deep-copying archived genes fails exactly the `promote aliasing` replay). Also guards the reference **aliasing** (archive shares the gene object with the population individual → PHP must use objects, not arrays).
- **Rule:** the golden fixture is generated from the current JS reference and is git-ignored; it is never hand-edited. If the reference changes intentionally, regenerate and re-run in the same cycle.
- **Status:** VERIFIED (cycle 028). **Declared gaps:** the server **endpoints/storage/auth** do not exist yet (cycles 029+); this proves *conformance* of the algorithm, **not** trust in the contributed results (the screening score is still what ranks — D-026 trust model); `exact-v1` (K-2501) is approved but not yet adopted (cycle 029).

### NRC-A-032 - Lab3D exact-v1: the engine math is bit-identical across JS engines (cycle 029, D-029-EXACTV1; matrix L3-11)
- **Module:** `lab3d/` - `src/sim/engine.js` (`L3.MathExact` = exact `exp`/`cbrt`, `L3.boxFor`, `ENGINE_VERSION` -> `lab3d-engine/2`), `src/ga/fitness.js` + `src/app.js` (box via `L3.boxFor`), `src/ga/evolve.js` (`math: 'exact-v1'`); evidence `.swhouse/cycles/evidence-029/` (`crossengine.mjs`, `cost.mjs`, probes). No `lab3d/server/` file touched.
- **Command:** `node .swhouse/cycles/evidence-029/crossengine.mjs` — **needs Playwright** (Firefox 1572 + WebKit 2388; V8 via Node). Expect **19 PASS / 0 FAIL**: the integrated engine's state fingerprint is identical on V8 / SpiderMonkey / JavaScriptCore for N=200/9600 steps and N=1000/2400 steps; attribution asserts `lab3d-engine/2` + `math: exact-v1`; and the **positive control** requires the *native* `Math.exp`/`Math.cbrt` to **diverge on WebKit** — if it does not, the harness FAILS (a mute equality is not accepted; E-2501 / P-029).
- **Browser-free guard:** `node lab3d/tests/exact.test.mjs` pins the profile bit patterns + the domain/NaN fail-fast + `ENGINE_VERSION` (7 checks, part of A-029).
- **Cost reference:** `node .swhouse/cycles/evidence-029/cost.mjs` -> micro `exp` **+7.6 ns/call**, one call per substep; end-to-end below shared-machine noise (<~1%).
- **Regression it guards:** reintroducing a non-ECMAScript op into the physics path (`exp`/`cbrt`/...); a changed profile; a lost fail-fast; a client that stops declaring the profile. The failure mode is "same `(genes, seed, n, t)`, different bytes".
- **Status:** VERIFIED (cycle 029). **Declared gaps:** not a CI-runner item (Playwright prerequisite); measured on Windows/x64 and three engines (Safari proper unavailable; WebKitGTK proxies JavaScriptCore); the timing is machine-noisy.

### NRC-A-033 - The deploy publishes the simulation client (not just the landing) (cycle 030, D-030-PUBLISHCLIENT; matrix L3-12)
- **Module:** `deploy/` - `assemble.mjs` (copies `deploy/htdocs/` **and** the built `lab3d/lab3d.html` as `lab3d.html`; fails if the client is missing), `check.mjs` (new gate), `htdocs/index.html` (link + honest wording), `.github/workflows/deploy.yml` (runs the gate before upload), `README.md`. Publishes `lab3d/` (client unchanged).
- **Commands:** `node lab3d/tools/build.mjs` then `node deploy/assemble.mjs` then **`node deploy/check.mjs`** -> **8 PASS / 0 FAIL** (manifest lists `index.html` and `lab3d.html`; every file's size+hash matches the manifest; `index.html` links `lab3d.html`; the client carries `lab3d-engine/2` and `id="selftest"`). The CI runs the same three steps before `publish.sh`.
- **Regression it guards:** a deploy that publishes **only the placeholder landing** (the exact defect found on 2026-12-08), a **stale** client (a build older than `ENGINE_VERSION` -> the marker check fails), a landing that links to a file that is not published, a truncated file (caught by `publish.sh`'s read-back hash).
- **Live verification (AC-3004):** `https://astropeg.page.gd/lab3d.html` served and the client starts, checked with a **real browser engine** (Playwright + Firefox; the host has a JS anti-bot challenge). The client is a single self-contained file (no external refs, no network).
- **Status:** VERIFIED (cycle 030). **Declared gaps:** no WebGL2-unsupported notice (C-3001); the client runs simulations in the visitor's browser only - server-side aggregation/dashboard and contributor auth do **not** exist yet; H-013 (real-browser pool) stays WAIVED.

### NRC-A-034 - The home IS the shared run that starts by itself, the population page, and the phone/touch layout (cycle 032; matrix L3-14)
- **Module:** `deploy/assemble.mjs` (client published **twice, identical**: `/index.html` and `/lab3d.html`; duplicate destinations refused), `deploy/check.mjs` (**54 checks**), `deploy/htdocs/{come-funziona,popolazione}.html` + `popolazione.js`, `lab3d/server/api/api.php` + `src/{store,coordinator}.php` (`op=population`, `workState()`, atomic replace, deny guard), `lab3d/src/{app.js,page.css,ui/contributor.js}`.
- **Commands (no physics, no live site):**
  1. `node lab3d/tools/build.mjs` -> seam OK; `node deploy/assemble.mjs`; **`node deploy/check.mjs`** -> **54 PASS / 0 FAIL** (identical home copies, new pages in the manifest, `op=population` present, deny guard + stable lock + atomic replace in the store, no `api/data/` published).
  2. `& $env:PHP lab3d/server/tests/protocol.php` -> **45 PASS / 0 FAIL** (adds: the 5-field wire, `perSeed`-only submit accepted, the old shape still accepted, **reads never write**, a damaged file falls back and otherwise **refuses**, "continue" == "replay from zero", the population shape on a fresh run).
  3. `node lab3d/server/tests/e2e.mjs` -> **15 PASS / 0 FAIL** (a real engine result through the real endpoint; the answers stay small).
  4. **`node .swhouse/cycles/evidence-032/browser-home.mjs --tag after`** -> **29 PASS / 0 FAIL** on a real Firefox at **360x640** against the served `dist/`: the first `op=job` 4,06 s after load with **0 clicks and no hash**; **0 duplicate jobs** after 3 stop/start and the deliveries **keep going**; no horizontal scroll; scene 352/640 px; 44 px button; 16 px text; one-finger rotate and two-finger pinch both change the rendered scene; the population page shows the same scores and vectors as `op=population` **value by value** (15 scores, 60 numbers, 0 different).
  5. `node .swhouse/cycles/evidence-032/population-empty.mjs --tag after` -> **7 PASS / 0 FAIL** (fresh run: 16/16 "in attesa", no invented score, honest empty message).
  6. `node .swhouse/cycles/evidence-032/data-exposure.mjs --tag after` -> **4 PASS / 0 FAIL** (`GET /api/data/state.json` -> **404**; the document is not in the served tree).
- **Regression it guards:** the home drifting back to a presentation page; the client published only at `/lab3d.html`; a population page that invents a score, hides the empty condition or presents a stale reading as current; the fixed 340 px panel with no touch gestures; a runtime document readable over HTTP (measured before the fix: **200, 525.817 B** on the live site).
- **Cost reference:** `evidence-032/ab-cost-before.json` / `ab-cost-after.json` (**controlled A/B**): `submit` at gen 20 128,76 -> **62,98 ms**, answers 4578 -> **119 B**, network ratio **1,1x** (was 11,2x). See L3-14 for the declared residual.
- **Status:** VERIFIED locally (cycle 032) **and on the real site** (`evidence-032/live-verify.mjs` **28 PASS / 0 FAIL** after correcting a defect of the probe itself — its clock included the host's anti-bot challenge, so the start-up is now measured from the page's own `performance`: **1.222 ms**; `live-paths.mjs`; `live-data-exposure.mjs` **3/0**). Live, after the deploy of `262e0a9`: the home starts the run by itself with 0 clicks, deliveries really complete (`evaluations 369 -> 383`, read from the endpoint, not from the page), `/index.html` and `/lab3d.html` are the same page (**229.428 B, hash `b2b8e6`**), the population page shows the endpoint's real scores at 360 px, the dashboard reads the history, and the run is still the migrated one (**gen 25, 383 / 20.000**, against **gen 22 / 337** at the cycle's first reading). **Declared gaps:** the N=1000 scene still saturates the main thread (declared; the attribution is pending); no real phone (H-015); the AC-11 residual (see L3-14); the data-directory mechanism on the host is **deduced, not measured** (see the AC-3207 row).

### NRC-H-015 - The shared run on a REAL phone (cycle 032; matrix L3-14)
- **Why H:** the automatable part (Firefox at 360x640 with synthetic pointer events, NRC-A-034) covers layout and gestures, but not the operating system and browser specifics that decide whether the page is usable on a phone: iOS text auto-zoom and momentum scrolling, the visual viewport with the address bar (`dvh`), the browser's background tab policy that should pause the compute, battery and thermal behaviour under an auto-started load, and the browser's own idea of "save data".
- **Procedure:** 1. open `https://astropeg.page.gd/` on a phone, **without clicking**: within a few seconds the panel must show the shared run and a delivery count that rises; the notice and a **Fermi** button must be visible. 2. Rotate the scene with one finger and pinch to zoom. 3. Scroll the page: no horizontal scroll, the panel is reachable below the scene, no input zooms the page on focus. 4. Open `/popolazione.html`: the cards cover the screen, the numbers match `/corsa.html`. 5. Put the browser in the background: the delivery counter must stop rising. 6. Turn "save data" on in the browser settings and reload: the run must **not** start by itself.
- **Expected:** all six hold; anything else is a finding for the next cycle.
- **Owner:** operator (a real device is required; no emulator substitutes for the OS behaviours listed).
- **Status:** **OPEN** (not performed). The automatable subset is VERIFIED by NRC-A-034; this item is what remains for a human with a phone.

### NRC-H-013 - Lab3D parallel pool in the real browser (cycle 024; matrix L3-8)
- **Why H:** nested Blob Workers + MessageChannel are not observable under headless virtual time (same as H-012).
- **Procedure:** 1. open `lab3d/lab3d.html` in a real browser. 2. Within a second the GA panel note must read "Calcolo parallelo: K worker (stesso risultato...)" with K = cores-2 (max 8), and the search must progress. 3. Open `lab3d.html#workers=0`: the note disappears and the search still progresses. 4. Console: no errors.
- **Owner:** operator. **Status:** WAIVED by the Owner, 2026-12-07 (closed without performing the check; automatic evidence covers all but the real-browser path; see cycle-024 archive). Not VERIFIED.

### NRC-H-014 - Site deploy `astropeg.page.gd`: the pipeline publishes and the page is browsable (cycle 027; matrix L3-9)
- **Why H:** the free host stands behind a JavaScript anti-bot check: `curl`, scripts and CI get an HTML challenge, never
  the page. Only a real browser can confirm what the site actually serves; and the FTP secrets are the Owner's.
- **Procedure:** 1. set the Actions secrets `FTP_SERVER`, `FTP_USER`, `FTP_PASS`, `FTP_PATH`. 2. run the `deploy` workflow
  (or push to `main`). 3. open `https://astropeg.page.gd/` in a browser: the landing page must appear (title "astr"). 4. in
  the same browser open the workflow run log: the "read-back" step must report `OK` for every file.
- **Expected:** the page is served to a browser; every published file matched its build hash.
- **Owner:** operator. **Status:** VERIFIED (cycle 027, 2026-12-07). **Correction:** the site IS reachable by automation
  *through a real browser engine* (Playwright + Firefox 159 headless loaded the page, passed the `?i=1` challenge and read
  title/h1/body: evidence `cycles/evidence-027/SITE-VERIFICATION.md`). Only non-JS tools (`curl`, plain HTTP clients) are
  blocked. So this is a **browser-engine check**, not a human judgement; no human action was required. On this machine
  Chromium/Edge cannot be driven by automation (system policy forbids remote debugging), so use Firefox or WebKit.

## Type-H items (human-validated)

Each item names its validation-matrix target. Per the NRC co-evolution rule, a Type-H
item with no matrix target is not allowed; all items below have one.

### NRC-A-028 - Lab3D per-simulation stream: hook, worker tags, player, auto-start, stop (cycle 021)
- **Module:** `lab3d/` — touched `src/ga/evolve.js` (additive `onEval`), `src/ga/worker.js` (additive `tag` + `individual`), `src/ui/live-view.js`, `src/ui/ga-panel.js`, `src/ui/panel.js`, `src/app.js`, `tools/verify-page.mjs`; new `tests/stream.test.mjs`. `fitness.js`, `observer.js`, `engine.js`, `render/` untouched.
- **Commands:** `node lab3d/tests/stream.test.mjs` -> **34 PASS / 0 FAIL** (hook passive: byte-identical `exportRun`; items == evaluations; elites not re-reported; worker tag echo; real panel with fake DOM; end-to-end real worker.js behind real ga-panel.js: back-pressure, late replies discarded, stop acts at once) - `node lab3d/tools/verify-page.mjs --stream` -> **10 PASS / 0 FAIL** (every simulation shown, in order, physical state hash == independent run, 8x, pause freezes the hold, stop drops the queue) - `--dom` -> **8 PASS / 0 FAIL** (auto-start, view armed on open).
- **Regression it guards:** the view showing an approximation instead of the evaluated trajectory (substep overshoot — a +1 mutation gives 12/12 hash mismatches); an unbounded queue; a search blocked by a view that is off or paused; a stop that waits a whole generation (single-threaded worker); late replies of an abandoned run polluting the new one; the hook altering the run.
- **Status:** VERIFIED (cycle 021). **Declared gap:** the real browser Worker in real time is not observable here (virtual time; DevTools port unavailable) -> NRC-H-012.
### NRC-H-001 — Zero network requests after load (AC-02, Must-have; matrix T5)
- **Why H:** DevTools *remote debugging* (the automation channel) is disabled by policy on
  this machine, and a `--log-net-log` capture is dominated by browser-internal traffic. Only
  a human reading the Network tab is reliable here.
- **Procedure:**
  1. Double-click `transiti.html` to open it in current Edge or Chrome.
  2. Press `F12` → **Network** tab → click the **clear** button.
  3. Reload with `Ctrl+R`.
  4. Read the request list. Then disable the network adapter and use the page again.
- **Expected:** the only entry is the document `transiti.html` itself; **no** subsequent
  request of any kind; with the network disabled, every feature still works.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-002 — Selection interactions (click / line / hover / Esc; AC-47, AC-51, AC-39; matrix T8)
- **Why H:** no browser-automation driver (D6 undecided); handlers are wired but must be
  executed by a human.
- **Procedure:**
  1. With a chart shown, click a **table row**. → the corresponding aspect line **and both
     glyphs** highlight, the others de-emphasise, and the description panel shows the
     **same text** as the row.
  2. Click a **wheel line or one of its glyphs**. → the matching table row highlights.
  3. Press **Esc**. → the highlight clears.
  4. Scroll the table, wait one refresh (30 s), confirm the **scroll position and selection
     are kept** while the selected transit is still active; if it left its orb, the selection
     is cleared with a visible message.
- **Expected:** each step as described; no console errors.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-003 — Firefox: open, no console errors, glyphs as text (AC-01, AC-58, Must-have; matrix T9)
- **Why H:** Firefox is not installed on this machine (neither `C:\Program Files\Mozilla
  Firefox` nor the x86 path exists).
- **Procedure:** open `transiti.html` in current Firefox; open the Browser Console.
- **Expected:** no errors on load; sign/body glyphs render as **text, not coloured emoji**;
  the full chart is usable. Record a screenshot.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-004 — First-use time under 2 minutes (AC-19; matrix T11)
- **Why H:** requires a person who has not used the page, with a stopwatch.
- **Procedure:** a novice enters birth data and starts the stopwatch; stop at the first
  rendered chart.
- **Expected:** first chart in **< 120 s**.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-005 — True 360×640 viewport, no horizontal page scroll (AC-57; matrix T7)
- **Why H:** headless Edge/Chrome enforce a ~504 px minimum layout width, so a literal
  360 px viewport cannot be created headlessly. At 504 px there is already no horizontal
  overflow (`scrollWidth` 489 ≤ 504) and the CSS stacks the form below 560 px.
- **Procedure:** open the page, press `F12`, toggle the **device toolbar** (`Ctrl+Shift+M`),
  set **360×640**.
- **Expected:** no horizontal page scroll; the **table scrolls inside its own container**.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-006 — Firefox / Chrome on the cycle-002 UI (AC-58, AC-115, AC-119; matrix T9)
- **Why H:** Firefox is not installed on this machine; the cycle-002 glyph sizes, element colours and contrast must be re-checked with a different font stack and rendering engine.
- **Procedure:**
  1. Open `transiti.html` in current **Firefox** and **Chrome** (double-click, `file://`).
  2. Browser Console: expect no errors on load.
  3. Confirm sign/body glyphs render as **text, not coloured emoji** (AC-58).
  4. Confirm every sign label sits inside its sector, the wheel is fully visible in the first screen at 1280×720, and the text is readable (AC-105c, AC-109, AC-115).
  5. Screenshot each browser.
- **Expected:** no console errors; glyphs as text; contrast acceptable; no layout break.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-007 — Google OAuth2 login in production (cycle 004; matrix S2)
- **Why H:** requires a real Google Cloud OAuth2 client (client id + secret) and a publicly
  reachable deployment; neither exists on this machine.
- **Procedure:**
  1. Register a Google Cloud OAuth2 **Web** client; add `https://<host>/auth/callback` as an
     authorised redirect URI.
  2. Start the site with `NODE_ENV=production`, `SERVER_SECRET` ≥ 32 bytes, `GOOGLE_CLIENT_ID`,
     `GOOGLE_CLIENT_SECRET`, `PUBLIC_BASE_URL=https://<host>` (do **not** set `DEMO_AUTH`).
  3. Open `/`, click **Accedi con Google**, complete the consent screen.
  4. Check `/api/me` returns the real email; save a birth chart and reload `/app`.
  5. Request `/demo/*` → must be **404**.
- **Expected:** real Google login works end-to-end; the chart is stored and re-rendered; the
  demo provider is unreachable in production.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-008 — Real interactions + Firefox/Chrome + true 360 on the site (cycle 004; matrix S3/S4)
- **Why H:** headless has no real pointer/keyboard driver here; Firefox is not installed; and
  headless enforces a ~504 px minimum layout width (same limit as NRC-H-005).
- **Procedure:**
  1. Open `/app` in **Edge/Chrome/Firefox** with a stored chart.
  2. Open the **legend**, save a **new** chart via the birth-data form, and delete the account
     by typing `ELIMINA` and confirming.
  3. Check the browser console after each action — expect **no errors**.
  4. Press `F12`, device toolbar, set **360×640**: the wheel stays whole, no horizontal scroll,
     text ≥ 10 px.
  5. Screenshot each browser at 1280×720.
  6. **(cycle 005)** Check the new look: houses **1–6** on a **very dark blue** background and
     **7–12** on a **light blue→green** gradient rising from the horizon; the **square** drawn as
     two straight radii to the centre and the **opposition** as a single straight diameter
     through the centre; the **water and air particles clearly visible** on both halves.
- **Expected:** every interaction behaves as designed with a real pointer/keyboard; no console
  errors; glyphs/contrast hold in a second engine; no layout break at 360 px.
- **Owner:** operator. **Status:** ⏳ PENDING

### NRC-H-009 — Particle lab: real-browser performance + aesthetics + model choice (cycle 006; matrix P5/P7/P8)
- **Why H:** the feasibility benchmark on this machine was inconclusive (headless + virtual GPU
  adapter), Firefox is absent, and the model/aesthetic judgement belongs to the client (spec §18).
- **Procedure:**
  1. Double-click `lab/particle-elements.html` in a normal Edge **and** Chrome (GPU on). Open the
     console — expect **no errors**. Watch the FPS/ms readout at N=500 and, using the count slider,
     at N=1000; note whether it stays interactive.
  2. Let it run a full Fire→Earth→Air→Water→rupture cycle. Judge **each regime** from the visuals
     and the indicators: is Fire a dispersion, Earth a clustering, Air a flowing network, Water a
     stable ordered network that finally gives way?
  3. Look at the five recorded frames in `.swhouse/cycles/evidence-006/` (fire, earth, air, water,
     rupture) and answer the six questions in spec §19.
  4. Open it in **Firefox** too: same visuals, no console errors.
  5. State whether model **C** and rupture **S1** are accepted, and whether the R4 limitation is
     acceptable as-is.
- **Expected:** no console errors in any engine; the four regimes are distinguishable at a glance;
  a recorded verdict on performance, aesthetics and the model choice.
- **Owner:** operator. **Status:** ❌ FAILED for the P8 Terra→Aria visual/dynamical criterion
  (operator feedback 2026-11-29; recorded in `cycles/archive/cycle-006.md`); P5 performance and P7
  cross-browser remain ⏳ PENDING_HUMAN. The failure is the input of cycle 007, not a confirmed
  result for the other two targets.

### NRC-H-010 — Particle lab: human approval of the visual phases (cycle 010; matrix P8/V8.8/V8.9, spec §5.3/§10.5)
- **Why H:** the artistic quality of the four phases cannot be promoted by an automatic score
  alone (spec §2, §5.3, §10.5). A single-model deployer that also authors the dynamic produces a
  **complacent self-evaluation** risk (§13); the human judgement is the required gate.
- **Procedure:**
  1. Open the frames in `.swhouse/cycles/evidence-010/frames/` (four phases + four transitions,
     captured with an identical 960×540 protocol) or run `node lab/tools/capture.mjs`.
  2. Blind pass: look at `phase-*.png` **without** reading `labels.json` and name each regime.
     Record which are **not** recognisable (the process found **Air ≈ Water**).
  3. Open `lab/dashboard.html` and `evidence-010/visual-evaluation.md`; compare the findings.
  4. For each phase, state whether it is artistically acceptable; where not, say what is wrong
     (Fire not expanding, Air without mobile clusters, …).
  5. Decide the model question: does Aria need a **model change** (§8 Caso B) or is calibration
     enough? And record the verdict on the **V0.4** energy-gate escalation.
- **Expected:** a recorded per-phase verdict; a named defect list; a decision on calibration vs
  model; a decision on V0.4.
- **Owner:** operator. **Status:** ⏳ PENDING_HUMAN.

### NRC-H-011 - Particle lab: human judgement of the planetary regimes (cycle 012; spec section 14, AC-1215)
- **Why H:** visual quality of any regime found by the planetary engine cannot be promoted by an automatic score or by a
  single-model author.
- **Procedure:** when a planetary regime is found (G-M2+), capture frames with `node lab/tools/capture.mjs` (same protocol as
  cycle 010) into `.swhouse/cycles/evidence-0NN/frames/`, name each regime blind, then compare with the detector labels.
- **Expected:** a per-regime verdict. **Not runnable in cycle 012: AC-1214 (frames) was not produced; no planetary regime
  reached the existence gate for Earth/Air.**
- **Owner:** operator. **Status:** PENDING_HUMAN.

### NRC-H-012 - Lab3D live view: Owner watches the evolution, worker path, visual judgement (cycle 020; matrix L3-7, conditions C-1701/C-1704)
- **Why H:** the blob-Worker messages are not observable under `--dump-dom` virtual time (declared since cycle 017), and the
  *visual* quality of the evolving individuals is exactly what no automatic score can promote (same principle as H-010/H-011).
  The live view (cycle 020) is the natural vehicle: it shows the generation best in the real scene while the search runs.
- **Procedure:**
  1. Double-click `lab3d/lab3d.html` (real browser, not headless). **No click needed (cycle 021):** within a second the search
     starts by itself and the "Diretta" view is armed (`lab3d.html#manuale` disables the auto-start).
  2. Watch: the scene must replay, ONE AT A TIME, every simulation the GA evaluates. The label must state generation, individual
     k/N, screening or validation, seed, N, t, speed x8, queue length and, when it ends, the score. The queue length must stay
     bounded (it must not grow without limit).
  3. Pause must freeze the whole sequence; rotating/zooming must not reset between same-N simulations; any manual view action
     ("Mostra", preset, import) must suspend the live view with a visible reason.
  4. While it runs, answer the three C-1701 questions on the *evolving* individuals: **Aria** (groups travelling together or just
     fast particles?), **Acqua** (long enough to see?), **Fuoco** (too violent?). Also: is ~1 minute per generation on screen
     acceptable (C-2103)?
  5. Press **Interrompi** while a generation is being computed: the view must freeze at once on the simulation on screen and
     the label must say the run is stopped; nothing new may appear afterwards.
  6. Optional worker-path confirmation (C-1704): open `lab3d.html#gaworker` — the `WORKER [...]` messages prove the blob
     worker runs in the real browser.
- **Expected:** automatic switching with an honest label; no console errors; the scene stays fluid; a recorded verdict on
  the three questions; confirmation that the worker path works interactively.
- **Owner:** operator. **Status:** VERIFIED by the Owner, 2026-12-04 (cycle 021 procedure, real browser): "ho fatto la validazione, è tutto perfetto".
  Resolves matrix L3-7 and C-2101 (the real Worker path and the live replay). Caveat: the Owner gave an overall verdict, not an itemised answer per
  question (Aria/Acqua/Fuoco, 8x pace); those are recorded as covered by that verdict, not as separate findings.

---

## Backlog closure — 2026-12-07 (Owner waiver / SUPERSEDED)

The Owner ordered the conclusion of the non-terminal cycles on 2026-12-07 ("concludere i cicli
pendenti"). The following Type-H items were **waived** (accepted as declared risk). They are **not**
VERIFIED, they do **not** count as resolved, and they stay available for a future re-verification:

| Item | Cycle(s) | Status after 2026-12-07 |
|---|---|---|
| H-001, H-002, H-003, H-004, H-005 | 001 | ⚠️ WAIVED by Owner — accepted as risk, not verified |
| H-006 | 002, 003 | ⚠️ WAIVED by Owner — accepted as risk, not verified |
| H-007, H-008 | 004, 005 | ⚠️ WAIVED by Owner — accepted as risk, not verified |
| H-009, H-010, H-011 | 006, 010, 012 | ⚠️ WAIVED by Owner — accepted as risk, not verified; H-009 P8 was already FAILED (2026-11-29) and its object (`lab/`) was superseded by `lab3d/` |

Cycles 001/004/005/006/008 closed `accepted-by-owner-waiver`; cycle 003 regularized to `ACCEPTED`
(its header was mistakenly `open`); cycles 009/010 closed `SUPERSEDED`. Decision: `D-BACKLOG-2026-12-07`.
H-012/H-013/H-014 (lab3d / deploy) are **unaffected**.

Note: as of cycles 027/028, Playwright + Firefox/WebKit/Chromium are installed, so H-001..H-008 are
**now automatable**; the waiver is an Owner choice, not a capability limit.

## How to run

Automated (run from the repo root `C:\projects\astr`; Node 26.x):

```
node tests/core.test.mjs        # expect: 36 PASS / 0 FAIL
node tests/ephemeris.test.mjs   # expect: 6 PASS / 0 FAIL, worst 0.02183° (Luna @2100)
node tests/static.test.mjs      # expect: 9 PASS / 0 FAIL
node tests/natal.test.mjs       # expect: 46 PASS / 0 FAIL  (site pure modules)
node tests/site.test.mjs        # expect: 70 PASS / 0 FAIL  (site server integration)
node lab/tests/sim.test.mjs     # expect: sim: 27 PASS / 0 FAIL   (particle lab pure core; cosmetic overlap bound 45% since cycle 011)
node lab/tests/params.test.mjs  # expect: params: 22 PASS / 0 FAIL
node lab/tests/static.test.mjs  # expect: static: 4 PASS / 0 FAIL
node lab/tests/m0.test.mjs      # expect: m0: 23 PASS / 0 FAIL   (M0 foundations, cycle 009)
node lab/tests/opt.test.mjs     # expect: opt: 23 PASS / 0 FAIL  (visual-validation + GA pipeline, cycle 010)
node lab/tests/population.test.mjs  # expect: population: 25 PASS / 0 FAIL (M2 heterogeneous population, cycle 011)
node lab/tests/detector.test.mjs    # expect: detector: 19 PASS / 0 FAIL (M1 phase detector, cycle 011)
node lab/tools/validate.mjs     # V0 runner: V0.4 residual, V0.5 momentum, append-only report
node lab/tools/baseline.mjs     # M1 baseline: per-phase/transition indicators + defect report (append-only)
node lab/tools/optimize.mjs     # M3/M4: screening GA + held-out robustness validation (append-only trace)
node lab/tools/capture.mjs      # M2: same-framing frames of the four phases and transitions (headless browser; --evid to choose the evidence dir)
node lab/tools/detect.mjs       # M1: V2.2/V2.3/V2.4/V1.5 gates + V2.5 freeze record (append-only; validation Regista keyframes declared in VKEY)
node lab/tools/population.mjs   # M2: experiments A/F — assortativity gate RED by design until M3/M4 (honest negative, cycle 011)
node lab3d/server/tests/run.mjs # expect: 12 PASS / 0 FAIL — PHP GA port vs the JS reference (generates tests/golden.json; needs `php` on PATH or set `PHP`)
```

All must pass; any failure is a blocking regression (Critical). If `src/` has been
edited, rebuild first with `node tools/build.mjs` (dev-only assembly; the shipped
`transiti.html` is what the Type-H items open); if `src/data.js`, `format.js`, `timeres.js`
or `fx.js` changed, also re-run `node tools/site-build.mjs` (it copies those into
`site/public/core/` and must report the copies byte-identical). Browser-automation for the
malformed `#asof` item uses `msedge`/`chrome --headless=new` (see NRC-A-005). To exercise the
site locally: `node site/server.mjs` (dev), or `$env:DEMO_AUTH='1'; node site/server.mjs` for
the demo provider.

Cycle-002 UI additions (A-006 … A-011) additionally need the generated view harness and
the browser harnesses; the simplest is to run the shared evidence runners in
`.swhouse/cycles/evidence-002/` (`run-dump.ps1`, and the `step9-*.html` pages).

Human: run NRC-H-001 … NRC-H-006 as written. Record each result as ✅ VERIFIED or
❌ FAILED with the observed output; a FAILED item opens a new Sprint cycle for the bug.

## History

| Date | Cycle | Change |
|---|---|---|
| 2026-11-15 | 001 | First NRC created. Added A-001…A-003 (existing suites), A-004/A-005 (the two defects fixed this cycle), H-001…H-005 (human-only ACs). |
| 2026-11-19 | 002 | Added A-006…A-011 (view / interaction / network / contrast / layout / particle harnesses for the new dark UI) and H-006 (Firefox + Chrome on the cycle-002 UI). AC-49 rewritten and AC-59 method corrected (both stated). |
| 2026-11-19 | 003 | Added A-012 (particles must be visible and in motion, AC-120b) after the operator reported the layer was present but imperceptible. |
| 2026-11-19 | 004 | Site deliverable. Added module row for `site/`; A-013 (natal/pure suite 46/0) and A-014 (server integration 70/0); H-007 (real Google production login) and H-008 (real interactions + Firefox/Chrome + true 360 on the site). Two new modules → the co-evolution rule forced the new targets. |
| 2026-11-20 | 005 | Natal-wheel visual improvements. Added **A-015** (straight square/opposition geometry + hemisphere background, headless DOM check) for error E-501; module row for `site/` updated (`fx.js` no longer copied, new `public/js/particles.js`); **H-008** extended to the new look (hemispheres, straight aspects, water/air particles). |
| 2026-11-29 | 006 | New deliverable **Particle Elements lab** under `lab/` (independent of the PoC and the site). New module row for `lab/`; **A-016** (pure core + schema suites, 26/13), **A-017** (headless browser self-test with a pixel probe + zero console errors), **A-018** (R1–R7 relation report, 14/16 with R4 documented), **H-009** (real-browser performance + aesthetics + model choice; matrix P5/P7/P8). The `w/h/r0`-missing defect (canvas blank + `NaN` collapse metric) drove the strengthened A-017. |
| 2026-11-29 | 008 | Convergence to the emergent system (M0+M1+M2, Track F); **no code shipped yet** (Steps 7–8 produced a spec). Module row unchanged (`lab/`); added **A-019** (parameter-safety validation — `kRep=0` and worst-case stability; planned with M0-09) for the two reproduced defects D-807/D-808. Step 9 re-ran the Node Type-A items green (A-001/002/003/013/014/016 = 210 tests) but **A-017** (headless dump returned 0 bytes) and **A-018** (timed out) could **not** be re-run this session; last-known state for both remains cycle-006 VERIFIED. |
| 2026-11-30 | 009 | M0 implemented (Track F, cycle-009 code in `lab/`): `registry.js`, `ledger.js`, `admin.mjs`, `validate.mjs`, plus extensions to `bonds/engine/params/phase/app`. **A-019** now executable → ✅ VERIFIED. Added **A-020** (M0 foundations suite `lab/tests/m0.test.mjs`, 23 cases). **A-017** re-run ✅ VERIFIED (headless Edge: `nan:false`, `litPixels:148872`); **A-018** re-run on seed 1 ✅ VERIFIED AS EXPECTED (14/2, R4 documented) — both open debts closed. Suites: sim 26/0, params 22/0, static 4/0, m0 23/0. **V0.4 not met** (energy residual ~4–5% > 2%, numerical, converges with `dt`) → escalation to the Owner on the meaning of the 2%. |
| 2026-11-30 | 010 | Visual Validation Loop + evolutionary optimisation (Track F). New `lab/tools/` modules `instrument/fitness/genome/evolve/baseline/capture/optimize/dashboard.mjs` and `lab/tests/opt.test.mjs`. Added **A-021** (opt suite 23/0) and **H-010** (human approval of the visual phases + the Air model / V0.4 decisions). `dt` default changed to **1/240** (V0.4) and all step counts made `getDt()`-aware; a `params` stability test was made `dt`-aware. **V0.4 re-confirmed PARTIAL** with stronger evidence: the residual (10.5% timeline) does **not** scale with `dt` (floor ~5%) → **not** integration error; option (c) dt=1/240 does not close the gate. The GA **overfit the screening seeds** and was **rejected on held-out seeds** — anti-opportunism protocol worked. |
| 2026-11-30 | 011 | M1 + M2 implemented (Track F): `detector.js`, `population.js`, per-pair `pairCoeffs` single source, mass-aware integrator/ledger, population panel + Fasi view, `lab/tools/detect.mjs` (V2 gates + freeze) and `lab/tools/population.mjs` (experiments A/F). Added **A-022** (detector 19/0 + population 25/0 + V2 runner GREEN + POP runner **RED by design** — honest negative AC-1108: no pair assortativity, mechanisms identified, M3/M4 scope). Detector **frozen** (`bceeaf72`, freeze record in `evidence-011/`). **Cosmetic overlap bound 30%→45%** (measured 35.8–40.4% on seeds 1/7/42 — the earlier 25–28% estimate had no evidence file; physical guards unchanged). `capture.mjs` gained `--evid`. Deviations D-111a…g pending Owner ratification (Arbiter: ACCEPTED WITH CONDITIONS). |
| 2026-12-01 | 012 | Planetary engine G-M1 (Track F). A-023 added. |
| 2026-12-01 | 013 | Pair-force sign corrected (D-012-SIGN A); A-023 hash baseline updated; `sim 24/3` expected-red (D-013-RECAL B). |
| 2026-12-02 | 014 | **Core redesign (C1 of cycle 013)**: `EXCL_CORE=10` + `kAtt`×0.25 → `sim` **27/0** with thresholds UNCHANGED; `detector.js:191` restored to the frozen a/r semantics (D-014-DET, CONFIG `bceeaf72` unchanged); **A-023 updated** (planets 22/0 incl. 07d; new hash baseline). New declared reds: V0.4 case `constant` **regressed to 5.8–8.0%** (integration error of the stiff core, scales with `dt`); `relations` 12/3; earth/water regimes 0/3. |
| 2026-12-02 | 015 | Requirements v2 (Track F): new module `lab3d/` (3D, solar-charge model S3). Added module row and **A-024** (`lab3d core` 33/0). No existing NRC module touched. |
| 2026-12-02 | 016 | P2 (Track M): Lab3D single-file WebGL2 page `lab3d/lab3d.html` with live render (speed palette blue->orange, bond palette yellow->green), panel with the frozen observer state, genome export/import, and a headless self-test. Added **A-025**. Cycle 015 conditions C-1504a/b (bounded event buffer, grid-based isolated discharge) closed. |
| 2026-12-02 | 017 | P3 (Track F): Lab3D **genetic algorithm** (`src/ga/fitness.js`, `src/ga/evolve.js`, `src/ga/worker.js`, `src/ui/ga-panel.js`) — fitness on the frozen observer `704f3459` with per-phase floors (monotone gate factor), seeded population, determinism by construction, levels L1->L2, non-dominated archive, export/resume, execution in a blob Web Worker with an identical synchronous path (`#gatest`). Added **A-026** and the `#g=<encoded genome>` URL parameter. **Honest negative recorded:** screening on **1 seed overfits** (held-out 0,471 vs C15B 0,968); screening on **2 seeds** improves (0,979 vs 0,968; cycles 4,33 vs 3,00). GA budget stays in Node (40-75 s per generation). |
| 2026-12-02 | 018 | C-1702: **confirmed** the cycle-017 GA result on **10 fresh seeds** (`10001…10010`) with the acceptance criterion declared before measuring. New mode `--confirm` in `run-ga.mjs` (no new module; **A-026** covers it). Verdict CONFIRMED: score 0,9810 vs 0,9703, cycles 3,90 vs 3,10, 8 wins / 0 ties / 2 losses, floors 10/10 for both; sign test p = 0,0547 (does not reach 0,05). The 3-seed sample had **overstated** the cycles gain (+1,33 vs +0,80). Declared limit: one genome judged, not the reliability of the search. |
| 2026-12-05 | 024 | Lab3D parallel GA (D-022-SCALE stage 2). Added **A-030** (pool 40/0, byte-identical serial vs parallel) and **H-013** (PENDING_HUMAN: real-browser pool). `engine.js`/`observer.js` untouched; core 66/0, worker 9/0, stream 34/0, live-view 19/0, exact 30/0, --ga 7/7, --live 8/8, --stream 10/10, --dom 8/8. H-013 later WAIVED by the Owner (2026-12-07). |
| 2026-12-07 | 027 | Fase 0: public repo `simpego81/astr`; deploy-only pipeline (`.github/workflows/deploy.yml`, `deploy/`, read-back hash check) — **run 47891181705 success**, site `astropeg.page.gd` VERIFIED by a real browser engine (Playwright/Firefox, evidence-027); cross-engine measure on three engines; matrix target **L3-9** VERIFIED, **H-014** resolved. K-2501 updated (WebKit/JavaScriptCore diverges; `exact-v1` bit-identical on all three). No product module touched. |
| 2026-12-07 | 028 | Fase 1: **the GA moves to the server (PHP)**. Added the `lab3d/server/` module row and **A-031** (PHP port conformant to the JS reference: `node lab3d/server/tests/run.mjs` → 12/0; 20,005 RNG + 12,000 genome + 1,500 combine vectors; 8 replays incl. the cycle-024 golden run and a 700-generation L2 run, **no oracle cache miss**). Fail-mode = cache miss; verified load-bearing by mutating operators and by the `promote aliasing` replay. **No `lab3d/src` file touched** (build seam OK, core 66/0, exact 30/0). New: decision **D-028-SERVERGA**, pattern **P-028-CONFORMANCE**, knowledge **K-2801** (JS/PHP parity), errors **E-2801/E-2802**; matrix target **L3-10**. `exact-v1` approved but deferred to cycle 029. |
| 2026-12-04 | 023 | Lab3D engine, exact optimisations (D-022-SCALE stage 1). Added **A-029** (exactness vs a frozen reference engine, 30/0, --long 35/0; bench tool). src/sim/engine.js changed; all other Lab3D suites unchanged (core 66/0, worker 9/0, stream 34/0, live-view 19/0, --ga 7/7, --live 8/8, --stream 10/10, --dom 8/8 with one known flaky check, see cycle 023). |

| 2026-12-07 | 001-010 (backlog) | Owner backlog closure (`D-BACKLOG-2026-12-07`): cycles 001/004/005/006/008 → `accepted-by-owner-waiver`; 003 regularized to `ACCEPTED` (header was `open`); 009/010 → `SUPERSEDED` (`lab/` replaced by `lab3d/`). **H-001..H-011 marked ⚠️ WAIVED** (accepted as risk, not verified). No test added or removed; `total_cycles` unchanged (28). |
| 2026-12-08 | 029 | **`exact-v1` adopted in the engine** (D-029-EXACTV1): `src/sim/engine.js` now defines `L3.MathExact` (exact `exp`/`cbrt`, only `+ - * /`, NaN-safe domain guard) + `L3.boxFor`; `fitness.js`/`app.js` use the single box source; `ENGINE_VERSION` → `lab3d-engine/2`; exports carry `math: 'exact-v1'`. **Oracle replaced** per the D-023 rule (cycle-022 oracle kept in `evidence-029/`). **A-029 updated** (37/0, 42/0 `--long`, +7 pinned profile checks) and **A-032 added** (cross-engine bit-identity, `evidence-029/crossengine.mjs` 19/0 with a *positive control* that the native math diverges on WebKit — E-2901/P-029). **A-030** cross-engine gap narrowed. Core 66/0, worker 9/0, pool 40/0, stream 34/0, live-view 19/0, build seam OK, `verify-page` 6/0+8/0+7/0+8/0+10/0, **server conformance re-run 12/0** (C-2801). New: decision D-029-EXACTV1, pattern P-029, error E-2901; K-2501 updated; matrix target **L3-11**. Cost measured: +7.6 ns/exp call (one per substep), end-to-end within noise. |
| 2026-12-08 | 030 | **The simulation client is published on the site** (D-030-PUBLISHCLIENT): the deploy published only a placeholder landing; now `deploy/assemble.mjs` also copies the built `lab3d/lab3d.html` and `deploy/check.mjs` (new gate, run in CI before upload) fails if the client is missing/stale or the landing does not link it. Added **A-033** and matrix target **L3-12**; landing rewritten to link the client with honest wording (simulations run **in the visitor's browser**; server/dashboard not online yet). No `lab3d/src` file touched; the 6 deploy-gate suites stay green; `verify-page --dom` 8/0; live check of `astropeg.page.gd/lab3d.html` with a real browser engine. |
| 2026-12-08 | 031 | **Shared-run server + contributor mode + N=1000** (D-031-SHAREDRUN). New module `lab3d/server/api/` (endpoint) and `src/store.php`+`coordinator.php`: job/lease/submit/advance (§4 of the architecture), the oracle as the ONLY persisted truth (the GA run is rebuilt from it, so JS aliasing never survives a JSON round-trip), validation by recomputed `combine`. Opt-in client `#contribuisci` (`src/ui/contributor.js`, reuses the pool of cycle 024). CSP relaxed by one term: `connect-src 'none'` -> `'self'`. Default N 200 -> 1000 (`engine.js`/`app.js`, coherent default box; GA fidelities 120/200 unchanged; tests that relied on the old defaults pinned explicitly). Added **A-034** (protocol 23/0), **A-035** (real JS engine -> real PHP validator, `e2e.mjs` 7/0), **A-036** (real-browser contributor, `evidence-031/browser-contrib.mjs` 9/0). `deploy/check.mjs` now **29/0** (publishes `api/`+`src/`, never `config.php`/`data/`). 6 code suites green (core 67/0); `verify-page --dom` 8/0 and `--times` green at N=1000. New decision **D-031-SHAREDRUN**; matrix target **L3-13**. **Declared gaps:** storage is file-based (MySQL deferred, no local PDO driver); no invited tokens / canary jobs; the host's data-dir writability is PENDING_HUMAN. |

## Cross-references

- Validation targets: [validation matrix → `memory/validation/validation_matrix.md`]
- Errors that generated A-004/A-005: [errors → `memory/errors/2026-11-15-cycle-001-builder-defects.md`]
- Protocol: `software-house-ai/protocols/nrc-h-validation.md`, `software-house-ai/protocols/operational-cycle.md` (Step 9, Step 10)


