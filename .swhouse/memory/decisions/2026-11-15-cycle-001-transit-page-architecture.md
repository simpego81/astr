---
type: decision
record: ADR-style
instance: astr
cycle: 001
date: 2026-11-15
title: "Transit page architecture — embedded astronomy-engine, one immutable snapshot, SVG wheel + table"
status: accepted (cycle 001 outcome DEFERRED at Step 12; decisions stand)
owner: ARCHITECT (Step 3), recorded by LIBRARIAN (Step 10)
deciders: operator (D1–D6), ARCHITECT (proposal)
---

# ADR — Transit page architecture (cycle 001)

**Context.** The operator asked for a single browser-only HTML page that shows the
real-time astrological transits against the user's natal chart, highlighting and
describing each transit **on a diagram and in a table**. Cycle 001 designed, built
and verified it. This record captures the load-bearing decisions so a later cycle
does not re-derive them. The full reasoning and the evidence are in
`.swhouse/cycles/current.md` (Steps 2–9); this file is the navigable summary.

Every decision below was made under the constrained problem: **one self-contained
HTML file opened by double-click (`file://`), no server, no build at runtime, no
network request after load, browser JavaScript only.**

---

## D-001 — Ephemeris: embed MIT `astronomy-engine` behind a seam (Approach A; D1)

**Decision.** Embed `astronomy.browser.min.js` 2.1.19 (MIT, 116,424 B, SHA-256
`F41139A8…D7769D14E6`) verbatim inside the page, and access it **only** through the
C2 adapter interface `(body, instantMs) → {lon, speed}`.

**Why.** Measured against JPL Horizons at 404 instants (1900–2100), the library is
≤ 0.0218° worst case (Moon at the 2100 edge; a ΔT effect) and ≤ 0.0052° for the
planets — at least 4.5× inside the 0.1° tolerance. The alternatives were rejected
on evidence, not preference:

- **JPL Standish approximate Keplerian elements** — Jupiter 0.175°, Saturn 0.338°
  in the Architect's prototype, and JPL's own published nominal errors (Jupiter
  400″ = 0.111°, Saturn 600″ = 0.167°) already exceed 0.1°; Table 1 is invalid
  after 2050 by JPL's own statement. **Fails AC-22.**
- **Own truncated VSOP87D + Meeus** — viable at the 1e-5 cut but with a thinner
  dense margin (1.8× at the 1e-4 cut) and far more own astronomy code (more places
  to introduce the class of bug that already bit the Architect once). Kept as the
  fallback.
- **Swiss Ephemeris WASM** — arcsecond accuracy but GPL/AGPL licence would
  contaminate the whole file. **Test reference only, never shipped.**
- **Precomputed tables from a reference ephemeris** — the data would come from the
  AC-23 reference, destroying the independence of the check. **Rejected.**

**Operator constraint (D1).** The library must stay behind the seam so it can be
**split out of the page later** ("scorporata"). The adapter file is the only place
the global `Astronomy.` may appear; that is enforced mechanically (see D-008).

## D-002 — Reference frame: tropical, geocentric, **apparent ecliptic of date**

**Decision.** Compute the tropical zodiac, geocentric **apparent** ecliptic longitude
**of date**, using `astronomy-engine`'s `Rotation_EQJ_ECT` (ecliptic of date), never
`Rotation_EQJ_ECL` (fixed J2000 ecliptic).

**Why.** The two frames differ by **−1.39° at 1900-01-01 and +1.40° at 2100-12-31**
but only ~0.004° at J2000.0. A wrong choice is a ~1.4° error — 14× outside tolerance
— yet would be **invisible** in a smoke test taken at J2000 (the Critic's frame trap).
The tests therefore measure the date-vs-J2000 difference **at 1900 and 2100**, not
only at J2000 (see D-009 and the NRC). Apparent (light-time + aberration + nutation)
rather than geometric is chosen so the page and the Horizons/Swiss references compare
like with like; the cost is ≈0.011° at most and the library supplies it.

## D-003 — Single immutable snapshot feeds both views (AC-54 / AC-55)

**Decision.** One pure function `computeSnapshot(natal, instantMs)` returns one
immutable `Snapshot { instantUtcMs, transiting[], natalPoints[], transits[], houses|null, status }`.
`renderWheel` and `renderTable` iterate **only** `snapshot.transits` and never
recompute. Every displayed transit carries a machine-readable
`data-transit-id="T:<body>:<aspect>:<point>"` on **both** the SVG group and the table
row. L6 performs a single synchronous **full-fragment swap** (both containers) per tick.

**Why.** This makes "the diagram set equals the table set, with the same orbs and the
same descriptions" true **by construction**, not by test. It also removes any
observable state where one view has new data and the other old (AC-55). Verified at 4
instants, id sets identical, 0 orb mismatches.

## D-004 — Rendering: SVG, numbered discs, Latin sign names (AC-58 trap)

**Decision.** Render the wheel as **SVG**. Natal and transiting bodies are **numbered
SVG discs** (1–10, fixed per body) with Latin sign names (`Ariete`, `Toro`, …); the
zodiac/planet glyphs appear only secondarily in the legend and the table's first
column, with `U+FE0E` and a symbol-font stack.

**Why.** In headless Edge/Chrome on Windows the plain sign code points U+2648–U+2653
render as **coloured emoji**, which would fail AC-58 outright; appending U+FE0E fixes
it in HTML but the check had been done only in a `<div>`, not inside SVG, and not in
Firefox. Moving the load-bearing meaning onto numbered discs (plain circles + digits)
and Latin names removes the font/emoji dependency from the diagram entirely rather
than mitigating it. The same device doubles as a human-readable wheel↔table link
(the numbers are reused in the table rows). Glyph de-overlap uses a deterministic
**radial-lane** rule (cap 4 lanes, true longitude kept on a radial stem) instead of an
unprototyped iterative relaxation.

## D-005 — Houses: Placidus, suppressed at |φ| ≥ 66.5° (D3)

**Decision.** Compute Placidus cusps; return an explicit `{status:'undefined', reason}`
(never `NaN`) where Placidus is undefined, i.e. |φ| ≥ 90° − ε ≈ 66.56°, and suppress
Ascendant/Midheaven/houses there while still showing planets and aspects.

**Why.** Placidus is feasible in ~40 lines and matches Swiss Ephemeris to ≤ 0.0052°
worst case. A naive `atan2` Ascendant formula can return the *western* horizon
intersection above ≈66° (≈180° wrong); the code implements an explicit
"east of the meridian" rule and the ordering is verified against Swiss at Roma,
Sydney and Reykjavík.

## D-006 — Time zones: `Intl` only, no lookup library (AC-09/10/11/14)

**Decision.** Resolve local civil time to UTC with `Intl.DateTimeFormat` +
`formatToParts` (probe offsets ±48 h; classify `ok` / `gap` / `ambiguous`). A bundled
place list supplies `lat, lon, IANA tz` together in one selection. A manual path takes
decimal lat/lon + an IANA zone **chosen by name**, and **does not** auto-derive the
zone from coordinates. A non-existent local time (spring gap) is **rejected visibly**
(D4); an ambiguous time uses the first occurrence with a warning.

**Why.** No server, so the zone must come from the browser's own ICU/tzdata. Deriving
the zone from coordinates was tested and rejected: `tz-lookup` (73 KB, CC0) returned
`Africa/Tunis` for the Italian island of Lampedusa and `Asia/Urumqi` for Kashgar —
wrong exactly in the sensitive border cases, and it adds a dependency for a rarely
used path. The residual inconsistency on the manual path is surfaced by the AC-11
"dati interpretati" block and a non-blocking plausibility notice.

## D-007 — Descriptions: one keyword table from Wikipedia, behind a pluggable source seam

**Decision.** `describeTransit(triple)` returns `{text, nature, source}` built from
one `KEYWORDS` table; the result carries the `source` id and the row carries
`data-source`; the footer names the source. The keyword source for this cycle is
**English Wikipedia** (CC BY-SA 4.0, with attribution and a share-alike notice on the
page). **Antero Alli is out of scope this cycle.**

**Why.** AC-32/33 require a non-empty, triple-specific, traceable description. A slot
table makes specificity true by construction (verified: 600/600 triples non-empty,
unique, correct `nature`). The operator's revised D5 (D5-revised) keeps Alli for a
**later** phase and asked that the source be **pluggable**, so that "Alli replaces
Wikipedia" becomes a swap of the L0 table plus the source label — hence the
`{text, nature, source}` shape and the `data-source` attribute, at near-zero cost.
No Alli text, name or concept appears in the page this cycle.

## D-008 — Single-file assembly and the enforced C2 seam

**Decision.** Ship one file `transiti.html` with three inline blocks: `<style>`, the
vendored `<script id="vendor">`, and the layered `<script id="app">` (L0 data → L1
astro → L2 timeres → L3 engine → L4 describe → L5 view → L6 app). A dev-only
`tools/build.mjs` assembles it; there is **no runtime build**. A build/static check
**fails** if `Astronomy.` appears in any `src/*.js` except `src/ephemeris.js`. A meta
CSP (`default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline';
img-src data:; connect-src 'none'; form-action 'none'; base-uri 'none'`) enforces the
zero-request rule.

**Why.** AC-01/AC-02 demand one offline file. The CSP is a **zero-request guard, not
an XSS control** (`'unsafe-inline'` is unavoidable in a single file). The epic risk is
that a later edit calls `Astronomy.*` from L3/L5/L6 and silently breaks the D1
"scorporo" seam; the mechanical guard makes that a build failure. The layered pure
core (L0–L4, no DOM, no clock) is what makes every accuracy and consistency criterion
testable in Node without a browser.

## D-009 — Test at the range ends, not only at J2000

**Decision.** The browser/core accuracy smoke test runs at **1900-01-01 and
2100-12-31** (plus J2000.0 and the run instant), never only at J2000.0.

**Why.** This is the single most reusable lesson of the cycle. A frame bug is
invisible at J2000 (where the date and J2000 ecliptics coincide) and ~1.4° at the
range ends. A test written at J2000 "passes" while a 14×-tolerance error ships. The
diagnostic value is not specific to this page: **any** ephemeris/coordinate work must
exercise the corners of its supported range.

---

## Consequences

- **Reversible at C2.** If the operator ever rejects the 116 KB black box, Approach B
  (own VSOP87D at the 1e-5 cut) is a drop-in replacement behind the same interface.
- **The single-file constraint is expected to relax later.** D1 anticipates the
  library being split out; the seam is what makes that a file move, not a rewrite.
- **What is *not* decided here (deliberately deferred):** the post-D1 delivery shape
  (sibling file / data packet / separate engine); a second description voice; a
  birth-time *interval* model; motion tails; gate arcs. Each was explored (Step 4)
  and rejected or deferred this cycle (Step 5).

## Rejected alternatives (one line each)

| Alternative | Reason |
|---|---|
| JPL Standish Keplerian elements | Fails 0.1° for Jupiter/Saturn; Table 1 invalid after 2050 |
| Own truncated VSOP87D (primary) | Viable but thinner margin and more own code — kept as fallback |
| Swiss WASM embedded | GPL/AGPL licence contamination of the shipped file |
| Precomputed Chebyshev tables | Data comes from the AC-23 reference — destroys independence |
| Canvas rendering | Per-element hit targets and measurable geometry need SVG |
| Full multi-file (separate JS/CSS) | Violates AC-01 single-file `file://` |
| Explorer Alt 1 "Cancelli" | Violates AC-50 (lines must show in the default view) |
| Explorer Alt 4 "Il cono" (time interval) | Step-2 reopen of several Must-have ACs; scope growth |
| Explorer Alt 5/6 (packet / viewer+tool page) | AC-01/02 tension + re-creates the independence problem |

## Cross-references

- Pattern: [pattern: one immutable snapshot → both views → `.swhouse/memory/patterns/transit-aspect-snapshot.md`]
- Knowledge: [knowledge: ephemeris methods and the frame trap over 1900–2100 → `.swhouse/memory/knowledge/astronomy-for-astrology-browser.md`]
- Errors fixed this cycle: [errors: the two Builder defects → `.swhouse/memory/errors/2026-11-15-cycle-001-builder-defects.md`]
- Full evidence: `.swhouse/cycles/current.md` (Steps 2–9)
- Validation: `.swhouse/memory/validation/validation_matrix.md`, `.swhouse/memory/validation/non_regression_checklist.md`