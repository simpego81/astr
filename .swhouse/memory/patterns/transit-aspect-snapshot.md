---
type: pattern
instance: astr
first_observed: cycle 001 (2026-11-15)
source_deliverable: transiti.html
reusability: high (any "one dataset, two renderings that must agree" view)
---

# Pattern — Transit/aspect snapshot: fixed geometry + one immutable snapshot → both views

**Problem it solves.** A page must show the *same* derived data in two or more places
(a diagram and a table) and a reviewer/client must be able to prove they agree. Two
independent computations, or two update paths, inevitably drift: one view shows the new
data while the other still shows the old, or their sets differ by an item.

**Context where it applies.** Real-time or recomputing views over a fixed reference
geometry — transit-to-natal charts, dashboards with a chart and a grid, any
"diagram + accompanying table" deliverable. It is the pattern behind
`transiti.html` and it is not specific to astrology.

---

## The pattern

1. **Separate the fixed geometry from the moving state.**
   The natal chart (the reference positions, angles, cusp lines) is computed **once**
   per user input and never recomputed per tick. Only the transiting bodies move.

2. **One pure snapshot function.** `computeSnapshot(fixed, instantMs) → Snapshot`
   returns a single **immutable** object containing *everything* the views need:
   the instant (UTC ms and a display string), the transiting positions, the natal
   points, the computed relation list (transits), houses, and a `status`. It contains
   no DOM, no clock read (the clock is passed in), and no randomness.

3. **Both views render from that one object.** `renderWheel(snapshot)` and
   `renderTable(snapshot)` iterate **only** `snapshot.transits`; neither recomputes.
   The timestamp shown in both is `snapshot.instantUtcMs`. This makes "the two views
   are identical" true **by construction**, so AC-54/AC-55 need a check, not a fix.

4. **Machine-readable identity on both sides.** Every rendered item carries the same
   stable id on the diagram element **and** the table row —
   `data-transit-id="T:<body>:<aspect>:<point>"` (built from fixed internal keys,
   never from display text). A script does
   `sets(document,#wheel) == sets(document,#table)` and compares orbs and description
   text; no OCR and no pixel comparison.

5. **Deterministic ordering.** Sort the relation list by a total order with an
   explicit tie-break (here: orb ascending, then body index, then point index, then
   aspect). Same data → same order, so rows/items do not reshuffle between refreshes
   (no flicker, no diff noise).

6. **Atomic swap.** Update both containers in **one synchronous step** (build both
   fragments, then insert) — or patch both inside a single `requestAnimationFrame` —
   so no paint can interleave and show a half-updated pair.

7. **The empty/other states are first-class and identical too.** "No active item" is
   rendered as an explicit message **and** `data-empty="true"` in *both* containers,
   not as an empty area.

---

## The rule that gives this pattern its teeth

> **`NaN` (or any non-finite value) must become a visible error, never an empty but
> plausible view.**

A non-finite longitude makes every comparison false (`NaN <= orb` is `false`), so a
corrupted input silently yields **zero items** — a calm, consistent, entirely wrong
page. The pattern therefore **finite-checks every number that crosses a trust
boundary** (the instant, every transiting longitude, every natal longitude) inside
`computeSnapshot`, and returns `{status:'error', reason}` — which the app renders as a
banner plus a "stale data" marker — rather than a chart with items quietly missing.
"Computation unavailable" must be visually distinct from "nothing to show".

---

## Why the naming matters (the compaction trap)

`data-transit-id` is built from **fixed internal keys** (`Saturno`, `quadrato`,
`Sole`), not from the displayed (possibly translated or reformatted) text. If ids were
derived from display strings, a wording change or a locale change would silently break
the diagram↔table correspondence check. Keep the identity key separate from the label.

---

## Evidence from cycle 001

- Built as `transiti.html` (L3 `engine.js` → `computeWheel`/`computeSnapshot`; L5
  `view.js` reads only one Snapshot).
- Verified: 4 instants, wheel ids == table ids, **0 orb mismatches**; empty state
  present in both containers with `data-empty="true"`; single full-fragment swap per
  30 s tick.
- The invariant rule above came out of a **defect** class the Destroyer raised: the
  "NaN → empty sky" silent failure (P3). The finite-check rule is the fix and the
  reason it is stated as an invariant rather than a nicety.

## Cross-references

- Decision: [decision: why one immutable snapshot → `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md`] (D-003)
- Errors that motivated the invariant: [errors: NaN → empty plausible chart → `.swhouse/memory/errors/2026-11-15-cycle-001-builder-defects.md`]
- Automated checks: [validation: NRC → `.swhouse/memory/validation/non_regression_checklist.md`]