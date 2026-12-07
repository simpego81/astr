---
type: error
instance: astr
cycle: 002
date: 2026-11-19
severity: high (visual correctness)
found_by: SCIENTIST (Step 9) via the AC-137 view-harness assertion
fixed_in: src/view.js
status: fixed
---

# Error — Lane layout used longitudes where screen angles were required (discs 180° off)

## Symptom

The first cycle-002 build rendered every marker disc **180° from its true longitude**. The
page looked plausible in isolation (discs evenly spaced around the ring, lines connecting
them), so it was not obvious by eye. It was caught by the **AC-137** assertion in the
generated view harness, which reported a maximum displacement of **179.4°** instead of the
expected ≤ 12°.

## Cause

Two coordinate roles were conflated:

- `assignLanes(items, lanes)` and `spreadPos(...)` operate in **longitudes** (0–360 in
  zodiacal degrees). Their output `ang` is a *longitude*.
- `polar(r, theta)` expects a **screen angle** `theta = thetaFor(lon, rot) = 180 + (lon - rot)`.

`renderWheel` placed the disc and stem outer endpoint with `polar(lane.r, lane.ang)` — i.e.
it passed a longitude where a screen angle was required. With `rot = 0` this shifts every
disc by 180° (`thetaFor(lon,0) = 180 + lon`).

## Fix

Apply `thetaFor` **once, at draw time**:

```js
var npp = polar(nl.r, thetaFor(nl.ang, rot));   // natal
var tpp = polar(tl.r, thetaFor(tl.ang, rot));   // transit
```

The stem's *inner* endpoint stays `polar(R_REF, thetaFor(trueLon, rot))` (the truth) — only
the disc (and the stem's outer end) use the spread longitude, converted once.

After the fix: AC-49 = 0.000° and AC-137 = 1.9° on the synthetic 10° cluster.

## Lesson (recorded in the pattern)

When one algorithm works in *data units* (longitudes) and the renderer works in *display
units* (screen angles), the conversion must happen at exactly one boundary and be visible in
the code. Mixing them silently is a 180° error that **looks fine**. Keep the truth on a
separate element (the stem's inner endpoint) so a machine check can read it without undoing
the display transform.

## Cross-references

- Pattern: [radial-lane layout → `.swhouse/memory/patterns/transit-aspect-snapshot.md`]
- Guarded by: NRC A-006 (view harness, AC-137/AC-49)