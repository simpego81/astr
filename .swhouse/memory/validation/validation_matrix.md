---
artifact: validation_matrix
instance: astr
created: 2026-11-15
last_updated: 2026-11-15
updated_by: LIBRARIAN (Step 10, cycle 001)
owner: VALIDATOR (Agent 13)
status: provisional
provisional_reason: >
  Single-model deployment. The VALIDATOR role is not available as a separate
  agent, so the matrix was written by the COORDINATOR at cycle 001, using the
  targets planned in Step 3 (Architect) of cycle 001. Per the Operational Cycle
  Protocol "Missing Roles" table (VALIDATOR | High | Scientist documents targets
  from CLAUDE.md manually; Coordinator flags matrix as provisional), this file is
  flagged provisional until a VALIDATOR runs.
---

# Validation Matrix — project `astr`

Deliverable under validation: a single offline HTML file (transits page), running
in a browser with no server, no network requests after load, no build step.

Instants/references for accuracy checks (from cycle 001, AC-23): 1900-01-01 00:00,
2000-01-01 12:00 TT (J2000.0), 2050-01-01 00:00, 2100-12-31 00:00, plus the instant
of the run. Reference sources: JPL Horizons (`ssd.jpl.nasa.gov/api/horizons.api`,
quantity 31) and Swiss Ephemeris 2.10.03 (npm `sweph`, Moshier mode). Record per
query: source, exact query, time scale (UT/TT), retrieval date.

## Targets

| ID | Target | How it is reached | Correctness confirmed by | Status (after cycle 001) |
|----|--------|-------------------|--------------------------|--------|
| T1 | Node unit tests of the pure core (L0–L4) | `node` 26.13.1; test file loads the same `src/` core the page embeds | Fixtures for AC-27–AC-30, AC-32, AC-33, AC-44; orb-limit, wrap-around, completeness | ✅ VERIFIED — 36/6/9 PASS across core/ephemeris/static |
| T2 | Ephemeris accuracy (AC-22/23/24) | Script compares the core's longitudes with JPL Horizons and with Swiss Ephemeris; ≥50 instants incl. the 4 AC-23 instants and the instant of the run | Per-body max ≤ 0.1°; both references recorded with query, retrieval date, time scale | ✅ VERIFIED — 75 instants vs Horizons (worst 0.02357° Luna @2100) and 75 + **20,000 dense** vs Swiss (worst 0.00585°); Meeus anchor 0.003–0.004° |
| T3 | Asc/MC/Placidus (AC-25/26) | Same script; Swiss Ephemeris `houses(jd, lat, lon, 'P')`; ≥3 locations incl. southern hemisphere, a >55°N one, a polar-manual one | ≤ 0.1°; polar behaviour documented (suppressed at \|φ\| ≥ 66.5°, D3) | ✅ VERIFIED — max Asc 0.0004°, MC 0.0005°, cusp 0.0005° (Roma/Sydney/Reykjavík); polar suppressed |
| T4 | Time resolution (AC-11/14) | Node and headless Edge/Chrome (`--headless=new --dump-dom`) running the resolver; cross-check Python `zoneinfo` | Identical offsets and gap/ambiguous classification on the fixture list | ✅ VERIFIED — resolver == Python zoneinfo on 15 canonical cases; gap/ambiguity observed in browser |
| T5 | Zero network (AC-02, Must-have) | Browser network log: manual DevTools **Network** tab, and/or `--log-net-log`; **plus** page-context Performance Resource Timing | Zero request entries after load | ⏳ PENDING_HUMAN (owner: operator) — **strong automated corroboration added 2026-11-15**: the page's own `performance.getEntriesByType('resource')` = **0** in Edge and Chrome with a chart rendered (`tests/browser/network_harness.html`, 13 transit rows present); `--log-net-log` shows only browser-internal traffic (telemetry/extensions), none page-initiated. Human Network-tab confirmation still requested per protocol. |
| T6 | Console health (AC-03) | Headless run with `--enable-logging=stderr`, 10 min, grep for `ERROR`/`Uncaught` | No matches | ✅ VERIFIED (Edge/Chrome) after the cycle-001 fixes; ~10-min idle run clean; Firefox leg ⏳ PENDING_HUMAN |
| T7 | Rendering (AC-48–53, 56–61) | Headless screenshots at 1280×720 and 360×640 (`--screenshot --window-size`), read by an agent other than the Builder; SVG attribute checks via `--dump-dom`; glyph check **inside SVG** (Critic A5) | Visual observation plus DOM checks (angles within 1°, no `getBBox` overlap) | PARTIALLY VERIFIED — AC-49 (0.000°), AC-54, AC-58 (Edge/Chrome, 60×U+FE0E, text), AC-59 (0 overlaps), AC-60 (min 5.74:1), AC-41, AC-56 (1280×720 no scroll); AC-47/51 interactive + AC-57 true-360 ⏳ PENDING_HUMAN. **Automated corroboration added 2026-11-15:** AC-57 at a real 360 px iframe viewport → `scrollWidth 345 <= clientWidth 345`, no horizontal overflow (`interaction_harness.html`) |
| T8 | Interaction (AC-47/51/39/35/36/38) | Browser-automation driver, or **manual** steps by a human (DevTools manual panels are available; remote debugging is disabled by policy) | Exact steps + expected output per test | PARTIALLY — AC-35 & AC-36 ✅ VERIFIED; **automated harness added 2026-11-15** (`interaction_harness.html`, Edge+Chrome, all PASS): AC-47 row-click selects, second click / Escape clears; AC-51 wheel-click↔table-row link both directions, panel text == row text; AC-39 selection persists across a re-render. AC-38/AC-47/AC-51 still ⏳ PENDING_HUMAN for a real pointer/keyboard session (owner: operator, D6 undecided) |
| T9 | Firefox (AC-01, AC-58, Must-have) | Open the file in Firefox on any machine that has it | No console errors; glyphs render as text, not coloured emoji | ⏳ PENDING_HUMAN (owner: operator) — Firefox not installed here |
| T10 | Contrast (AC-60) | Computed from the palette in Node (WCAG formula) plus a spot check | ≥ 4.5:1 | ✅ VERIFIED — 14 pairs, minimum 5.74:1 |
| T11 | First-use timing (AC-19) | Stopwatch with a person who has not used the page | First chart < 2 minutes | ⏳ PENDING_HUMAN (owner: operator) |

**Cycle 001 outcome:** the Scientist's verdict is **partially verified**; the Arbiter is
required to issue **DEFERRED** (Step 12), because T5, T9, T11 and the human-only parts of
T7/T8 are `PENDING_HUMAN`. Two Must-have defects were found and fixed mid-cycle
(T6 read FAILED then VERIFIED): see `memory/errors/2026-11-15-cycle-001-builder-defects.md`
and NRC items A-004/A-005.

## Reference tool versions (cycle 001)

- Node.js 26.13.1; Edge 157.0.4341.60; Chrome 157.0.8103.51
- astronomy-engine 2.1.19 (MIT) — embedded in the delivered file
- Swiss Ephemeris 2.10.03 (npm `sweph`) — test reference only, **not distributed**
- JPL Horizons API (quantity 31)

## Verifier identity (Constitution Art. 20)

The verifier must be an agent other than the Builder. For cycle 001 the SCIENTIST
(Step 9) verifies; an outsider-perspective completeness review is required for the
UI. Recorded here so a later cycle can attribute results.

## Open items carried from cycle 001

- T5, T9, T11 and the human-only parts of T7/T8 have no automated path on this machine
  (DevTools remote debugging disabled by policy; Firefox absent). They are tracked as
  NRC Type-H items **NRC-H-001 … NRC-H-005** in
  `memory/validation/non_regression_checklist.md`, each with a step-by-step procedure and
  the operator as named owner.
- None of the targets is a remote deployment; "localhost/local file" **is** the real
  target for this deliverable, so local validation is not a substitute omission here.
- `NRC H-item check (cycle 001):` the module list was empty before this cycle, so no
  module trigger fired; Step 10 created the first NRC. From cycle 002 onward, any change to
  `transiti.html` or `src/` triggers all Type-A items (A-001…A-005).
- **Post-close automated corroboration (2026-11-15).** Two browser harnesses were added
  under `tests/browser/` and run in headless Edge 157 and Chrome 157:
  - `network_harness.html` → page-context resource-timing entries **0** (AC-02 evidence).
  - `interaction_harness.html` → AC-47/51/39 click/click-again/wheel-click/Escape/re-render
    all PASS, and AC-57 at a 360 px iframe viewport has no horizontal overflow.
  These are **automated, not human** results: they strengthen T5/T7/T8 but do **not**
  by themselves convert T5/T8 to VERIFIED, because `protocols/operational-cycle.md`
  § PENDING_HUMAN resolution requires the named human to confirm. `tests/browser/MANUAL_TESTS.md`
  holds the remaining human steps (H-001…H-006).