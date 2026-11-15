---
artifact: non_regression_checklist
instance: astr
created: 2026-11-15
last_updated: 2026-11-15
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
| Pure core + view sources | `src/` (`data.js`, `ephemeris.js`, `houses.js`, `timeres.js`, `format.js`, `describe.js`, `engine.js`, `view.js`, `app.js`, `page.css`, `page.template.html`) | the page's own code; `transiti.html` is built from these by `tools/build.mjs` |
| Vendored dependency | `vendor/astronomy.browser.min.js` | MIT, 2.1.19, SHA-256 `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6` (embedded verbatim) |
| Tests / tools | `tests/`, `tools/` | not shipped; the verification harness |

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

---

## Type-H items (human-validated)

Each item names its validation-matrix target. Per the NRC co-evolution rule, a Type-H
item with no matrix target is not allowed; all items below have one.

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

---

## How to run

Automated (run from the repo root `C:\projects\astr`; Node 26.x):

```
node tests/core.test.mjs        # expect: 36 PASS / 0 FAIL
node tests/ephemeris.test.mjs   # expect: 6 PASS / 0 FAIL, worst 0.02183° (Luna @2100)
node tests/static.test.mjs      # expect: 9 PASS / 0 FAIL
```

All three must pass; any failure is a blocking regression (Critical). If `src/` has been
edited, rebuild first with `node tools/build.mjs` (dev-only assembly; the shipped
`transiti.html` is what the Type-H items open). Browser-automation for the malformed
`#asof` item uses `msedge`/`chrome --headless=new` (see NRC-A-005).

Human: run NRC-H-001 … NRC-H-005 as written. Record each result as ✅ VERIFIED or
❌ FAILED with the observed output; a FAILED item opens a new Sprint cycle for the bug.

## History

| Date | Cycle | Change |
|---|---|---|
| 2026-11-15 | 001 | First NRC created. Added A-001…A-003 (existing suites), A-004/A-005 (the two defects fixed this cycle), H-001…H-005 (human-only ACs). |

## Cross-references

- Validation targets: [validation matrix → `memory/validation/validation_matrix.md`]
- Errors that generated A-004/A-005: [errors → `memory/errors/2026-11-15-cycle-001-builder-defects.md`]
- Protocol: `software-house-ai/protocols/nrc-h-validation.md`, `software-house-ai/protocols/operational-cycle.md` (Step 9, Step 10)