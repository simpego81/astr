---
type: knowledge
instance: astr
cycle: 001
date: 2026-11-15
title: "Astronomy for an astrology page in the browser — methods, frames, ΔT, glyphs (1900–2100)"
domain: astronomy / ephemeris
confidence: high on the measured figures (sources cited); medium on extrapolations, marked
---

# Knowledge — astronomy for an astrology page in the browser

Operational knowledge future cycles need. Every figure is a **measured result** from
cycle 001 (scratch runs against JPL Horizons and Swiss Ephemeris) unless marked
*recalled* or *inferred*. The full evidence lives in `.swhouse/cycles/current.md`
(Steps 3 and 9). **Target accuracy used throughout: 0.1° of tropical ecliptic
longitude of date, 1900-01-01 … 2100-12-31.**

---

## 1. Which ephemeris methods reach 0.1°, and which do not

| Method | Cover 1900–2100? | Worst error (measured) | Verdict |
|---|---|---|---|
| **`astronomy-engine` 2.1.19** (MIT, truncated VSOP87, custom Pluto) | **Yes** | **0.0218°** (Moon @ 2100, UT input — a ΔT effect); planets ≤ 0.0052°; dense sweep vs Swiss worst **0.0059°** | **Used** — embedded, behind the C2 seam |
| Own truncated VSOP87D + Meeus Moon/Pluto | Yes | 0.030° dense at the 3e-5 cut (0.011° at 1e-5) | Viable fallback; activate at **1e-5**, never the 1e-4 cut (1.8× margin) |
| Full VSOP87D + full ELP2000 | Yes | ≤ 0.0009° | Correct but 40–150× the size for no benefit at 0.1° |
| **JPL approximate Keplerian elements (Standish, Table 1)** | **No** | Jupiter **0.175°**, **Saturn 0.338°** (0.225° up to 2050); JPL's *own* nominal errors Jupiter 400″ = 0.111°, Saturn 600″ = 0.167° | **Fails 0.1° for Jupiter/Saturn and invalid after 2050** — do not use |
| JPL Table 2a/2b (3000 BC–3000 AD) | Yes | Saturn 0.381°, Jupiter 0.201°, Uranus 0.193° | Fails at 0.1°; only viable if tolerance relaxed to ~0.4° |
| Swiss Ephemeris (Moshier) | Yes | ≤ 0.00065° vs Horizons | Excellent but **GPL/AGPL** — reference only, never shipped in a single file |

**Note the "independence" caveat.** Swiss Ephemeris (Moshier) and JPL Horizons are
both **JPL-derived** (Moshier descends from the DE404 family; Horizons *is* JPL), and
`astronomy-engine` is itself tested by its author against Horizons/NOVAS. So
"Swiss and Horizons agree to 0.00065°" shows two **implementations** agree, not two
independent **theories**. For a genuinely independent anchor, use a published worked
example (Meeus ex. 47.a Moon, ex. 25.a Sun — the page matched these to 0.003–0.004°) or
an astrologer-grade almanac, and label it as such.

---

## 2. The reference-frame trap (the biggest silent-error risk)

For ecliptic longitude, two frames are routinely confused:

- **Ecliptic of date** (what astrologers and Horizons quantity 31 use) — the frame the
  page must use.
- **Fixed J2000 ecliptic** (`Rotation_EQJ_ECL` in the library) — the wrong one here.

**Measured difference (Jupiter, same library):** **−1.3918° at 1900-01-01**,
**−0.0039° at J2000.0**, **+1.4136° / +1.3983° at 2100-12-31**.

**Consequence.** Choosing the wrong rotation is a **~1.4° error — 14× outside the
0.1° tolerance and outside every orb** — yet at J2000.0 it is ~0.004°, i.e. it looks
perfect. This is why:

> **Never smoke-test an ephemeris only at J2000.0.** Test at the **earliest and latest**
> instants of the supported range (1900 and 2100 here). The J2000 blind spot is the
> single most reusable lesson of this domain.

(In `astronomy-engine` the correct call for "ecliptic of date" is `Rotation_EQJ_ECT`;
name the exact symbol in any implementation plan so nobody picks `Rotation_EQJ_ECL`.)

---

## 3. Time scale (ΔT) and its effect

- Ephemeris theories take **TT (dynamical time)**; the device clock and the user's
  birth time give **UTC/UT**. `TT = UT + ΔT`.
- **ΔT ≈ 75.6 s today** (2026-11-15, Espenak–Meeus; the page's own value **75.589 s**).
  Pin the **sign and magnitude** in a test — ΔT(1900-01-01) ≈ **−2.76 s** is a good
  sign-pin.
- **Effect on accuracy.** The Moon moves ~0.000139°/s, so 0.1° of Moon ≈ **720 s** of
  ΔT error. A ΔT-model mismatch of ~130–160 s near 2100 is why the page's worst
  Horizons error is the **Moon at 2100 (0.0218°)** while the same comparison in TT is
  only **0.00075°**. ΔT uncertainty costs ≤ ~0.02° at the end of the range and cannot
  by itself threaten 0.1°.
- **Practical rule:** compare page↔reference in **the same time scale** (feed Swiss
  `JD_ET = JD_UT + ΔT`), state the scale per query, and keep at least one AC instants
  labelled **TT**.

---

## 4. Ascendant, Midheaven, houses

- **Placidus is feasible** in ~40 lines and matches Swiss `houses(..., 'P')` to
  ≤ 0.0052° (worst, 64.1°N) and ≤ 0.0024° elsewhere; cusps ≤ 0.0005° in the verifier's
  run at Roma/Sydney/Reykjavík.
- **Placidus is undefined at |φ| ≥ 90° − ε ≈ 66.56°.** Return an explicit
  `{status:'undefined'}` — **never `NaN`** — and suppress Asc/MC/houses there.
- **Ascendant convention trap.** Above ≈66° an `atan2`-style formula can return the
  **western** horizon intersection (≈180° wrong). Implement an explicit
  "east of the meridian" rule and verify against Swiss before showing Asc/MC at polar
  latitudes.
- **The 0.1° Asc/MC tolerance is a *computation* tolerance, not the displayed chart's.**
  The Ascendant moves ~0.19–0.45°/min at 42°N and ~10°/min at 66°N, so a
  minute-resolution birth time alone is ±0.1–0.2° at 42°N and ±5° at 66°N. Say this on
  the page; do not imply the shown Ascendant is good to 0.1°.

---

## 5. Glyphs in SVG (the emoji trap)

- In Edge/Chrome on Windows the plain zodiac code points **U+2648–U+2653 render as
  coloured emoji** by default — which fails a "render as text, not emoji" criterion.
- Fixes that worked (in an HTML `<div>`): append **`U+FE0E`** (text-presentation
  selector), and/or set an explicit symbol font stack, and/or CSS
  `font-variant-emoji: text`.
- **The trap inside the trap:** the fix was validated in a `<div>`, **not inside SVG
  `<text>`**, and not in Firefox — different rendering paths. Either re-check inside
  SVG *and* on Firefox, or **remove the dependency**: draw the load-bearing markers as
  **numbered discs / Latin names** (plain digits and letters) and keep exotic glyphs
  only in the legend/table. `transiti.html` took the second route (numbered discs +
  `Ariete`…`Pesci`), so the diagram carries no font risk.

---

## 6. Time zones without a server

- Resolve local civil time with `Intl.DateTimeFormat` + `formatToParts`: probe offsets
  at ±N hours, keep candidates whose own offset matches, classify **`gap`** (spring
  forward — the time does not exist), **`ambiguous`** (autumn overlap), or **`ok`**.
  **No library, no data file** — the data is the browser's own ICU/tzdata.
- **Do not auto-derive the zone from coordinates.** `tz-lookup` (73 KB, CC0) returned
  `Africa/Tunis` for **Lampedusa** (an Italian island on Rome civil time) and
  `Asia/Urumqi` for **Kashgar** (geographically defensible but officially Beijing time)
  — wrong exactly in the sensitive border cases.
- **Timezone agreement ≠ truth.** Node, Edge, Chrome and Python all consume IANA data;
  they agree on implementation, not necessarily on historical truth. **Pre-1970 data is
  the weakest part of IANA** and some zones' pre-1970 history is merged. Show the
  offset used and a pre-1970 caution note.

---

## 7. Verification references (reusable for any future ephemeris work)

- **JPL Horizons API** `ssd.jpl.nasa.gov/api/horizons.api`, `QUANTITIES=31` = observer-
  centred apparent ecliptic-of-date longitude; `CENTER=500@399` = geocentric;
  `CAL_FORMAT=JD`. **Time-scale note:** Horizons labels `TLIST` before 1962 as **UT1**
  and after as **UTC**.
- **Swiss Ephemeris** npm `sweph` 2.10.03, `SEFLG_MOSEPH` (no data files) — **test
  reference only, never distributed** (licence).
- **Meeus worked examples** as a third, independent anchor: Moon 1992-04-12 00:00 TD =
  133.1627°; Sun 1992-10-13 00:00 TD ≈ 199.909°.
- **Dense sweep matters.** 404 sparse samples under-read the maximum (Mars 0.035° at
  404 vs 0.054° over 20,000 instants for the truncated-VSOP prototype). A dense sweep
  (≥20,000 golden-ratio-spaced instants) is the honest accuracy gate.

## Cross-references

- Decision that used this knowledge: [decision: ephemeris choice & frame → `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md`] (D-001, D-002, D-009)
- Reusable pattern: [pattern: snapshot → `.swhouse/memory/patterns/transit-aspect-snapshot.md`]
- Tests/UIs that enforce it: [validation: NRC → `.swhouse/memory/validation/non_regression_checklist.md`]