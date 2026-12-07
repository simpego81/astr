---
type: error
instance: astr
cycle: 003
date: 2026-11-19
severity: medium (feature present but imperceptible)
found_by: OPERATOR (reported after cycle 002 close)
fixed_in: src/fx.js
status: fixed
---

# Error — Decorative particles imperceptible (alpha 0.08 and ~1 px/s)

## Symptom

The operator reported the particle layer "does not move / cannot be seen". The layer
existed, made no network request, and its pause control worked: the defect was
**perceptual**, not functional.

## Cause (two independent mistakes)

1. **Alpha far below perceptibility.** Each element was drawn at per-path alpha **0.08**
   (`20/255` measured) to stay under the AC-120b cap of 0.35 — an over-conservative reading
   of the constraint. Over `#05060c` that is a ~19/255 delta in one channel: nearly invisible.
2. **Angular speed ~1 px/s.** Particle speeds were 0.9–3.3 °/s, whereas `zodiaco-flusso.html`
   moves them at `vt = speed·R·sp` ≈ **7–31 °/s** (per element). Motion existed but was
   imperceptible.

The obvious suspect — `prefers-reduced-motion: reduce` freezing them (AC-124) — was
**measured and ruled out**: a probe on this machine returns `REDUCED=false`.

## Fix

- Draw the particles **opaque on an offscreen canvas** (one path per element → colour per
  element, AC-127) and composite it **once** onto the visible canvas with `globalAlpha =
  0.32`. The visible canvas alpha is then ≤ 0.32 in every pixel regardless of internal
  overlap → **AC-120b holds** while the effect is clearly visible.
- Speeds follow `zodiaco-flusso.html` per element (fuoco 31, aria 17, terra 9, acqua 7 °/s).
- N 260 → 520; particle radius 1.6 → 2.2 viewBox units; band 250–296 (inside the sign band).
- Unchanged: fixed 30 fps step, counterclockwise (AC-126), stop on hidden tab and on
  reduced-motion, pause toggle = 0 callbacks, no white flash.

Measured after: canvas alpha max **82/255 = 0.322** (AC-120b), particles visible in the
screenshot; all suites green.

## Lesson

A constraint stated as a **per-particle** cap (`alpha ≤ 0.35` in every pixel) is best
satisfied by capping the **composited layer**, not by making each particle tiny: the latter
meets the letter of the cap and fails the intent. When a requirement is perceptual ("taken
from zodiaco-flusso"), it must be checked by **looking at a rendered frame**, not only by a
numeric bound.

## Cross-references

- Cycle: `.swhouse/cycles/archive/cycle-003.md`
- Guarded by: NRC A-012 (visible + moving particles, AC-120b)
- Design source for the look: `zodiaco-flusso.html` (p5 reference, not shipped)