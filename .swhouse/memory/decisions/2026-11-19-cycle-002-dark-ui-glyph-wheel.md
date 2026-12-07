---
type: decision
instance: astr
cycle: 002
date: 2026-11-19
owner: ARBITER (Step 12), synthesized from Step 2/2bis/2ter/3/3bis/7/8/9
status: accepted
supersedes: ADR D-004 (cycle 001 — numbered discs, Latin names as primary)
---

# ADR — Cycle 002: dark, glyph-first wheel with element/mode zodiac

## Context

Cycle 001 shipped a correct but hard-to-read `transiti.html`: the chart was below the
fold, bodies were **numbered** discs (1–10) with a number→planet legend, the zodiac was two
greys with a name, and wheel↔table correspondence required a click. The operator asked to
make the UI more direct, put the **planetary symbols in the chart**, put **natal points in
the innermost ring**, and integrate the zodiac language from `zodiaco-flusso.html`
(element colours, mode labels).

## Decision

1. **Bodies are glyph discs, not numbers.** Every body (natal and transiting) is a disc
   (Ø 28) carrying its planetary glyph (20 viewBox units). The `num` fields and
   `.disc-num`/`.cell-num` are removed (D10). **Asc/MC are labelled ticks, not discs**
   (D18/D20).
2. **Three drawn concentric bands** (AC-103): innermost = natal ring, then transit ring,
   outermost = sign band; the separator sits at r = 152, the sign band at 246–300.
3. **Zodiac by element + mode, from one source.** `ELEMENTS`/`MODES` in `data.js`;
   `SIGNS[i].element = i%4`, `.mode = i%3`. Sign sectors are filled/stroked in the element
   colour and labelled with name+glyph **tangentially**; the single zodiac legend lists the
   12 pairs and derives from the same function as the `<title>`/`aria-label` (AC-105a/b/c).
4. **Dark theme on the whole page** (D11/D15), palette contrast-checked (AC-115/116).
5. **Decorative particle field, native Canvas 2D, no library/CDN** (D13/D14); it reads no
   snapshot data and stops on hidden tab and reduced-motion (AC-121…AC-127).
6. **Layout**: wheel first, two columns ≥ 1000 px (wheel left; form + table right); the
   wheel fits the first screen at 1280×720 and 1366×630 (AC-109). The form is **collapsible**
   with a compact summary derived from the **same applied record** (AC-111).
7. **Coherent state**: erase clears chart+summary+selection and cancels the tick (AC-143);
   a failed compute never shows new interpreted data over an old chart (AC-144); `dirty`
   compares **effective** values of the active mode (AC-145).

## Consequences

- **Positive:** the chart answers "who is where, in which sign, touching what" without a
  legend lookup or a click; symbols are identical in wheel and table (AC-102); the zodiac
  is legible by colour **and** text **and** glyph (not colour alone).
- **Cost:** +27.9 KB shipped size (≤ 30 KB budget, AC-132) and **one** new module `fx.js`
  with no dependencies. Lane spread displaces discs by ≤ 12° (transit) / ≤ 25° (natal) from
  true longitude; the true position stays on the stem.
- **Accepted limit:** AC-138 does not hold on **stelliums** (D19); hover/focus (AC-141) and
  the table are the reliable reading there. Cross-browser (Firefox/Chrome) is PENDING_HUMAN.

## Supersedes

ADR **D-004** of cycle 001 (numbered discs + Latin sign names as the primary identifier).
The registration is explicit (per the cycle-002 scope), not an unnoticed drift.

## Evidence

- `transiti.html` 240,584 B, SHA-256 `8748159ADC401C4D80911E89C5211A8FA0BC7D967A3F07BDF8E217249239C01B`.
- Tests: core 36/0, ephemeris 6/0, static 9/0, view harness 16/0, interaction PASS,
  network PASS, contrast 44/0; layout table in Step 9.
- Files: `src/data.js`, `src/view.js`, `src/fx.js` (new), `src/page.css`,
  `src/page.template.html`, `src/app.js`, `tools/build.mjs`, `tools/make_view_harness.mjs`.