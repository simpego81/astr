# Manual verification runbook — cycle 001 (transiti.html)

This runbook covers the checks the automated harnesses cannot complete on this
machine (DevTools remote debugging is disabled by policy; Firefox is not
installed). Each item names the acceptance criterion, the exact steps, the
expected result, and where to record the outcome.

Record results as a `## Human Verification — [YYYY-MM-DD]` block appended to
`.swhouse/cycles/archive/cycle-001.md`, per `protocols/operational-cycle.md`
(§ PENDING_HUMAN resolution), then update
`.swhouse/memory/validation/validation_matrix.md` and the matching `NRC-H-00x`
item. When all are VERIFIED, the cycle can be re-evaluated for ACCEPTED.

The page to open: `C:\projects\astr\transiti.html` (double-click).

---

## H-001 — AC-02: zero network requests after load

1. Open `transiti.html`. Press `F12` (or `Ctrl+Shift+I`) to open the browser's
   developer tools. If the browser refuses, that is the same policy block the
   cycle recorded; note it and use the fallback below.
2. Go to the **Network** tab. Tick **Preserve log** / **Disable cache** is not
   needed. Clear the list.
3. Reload the page (`F5`). Enter a birth date/time/place and submit.
4. Read the request list.

**Expected:** **0 network requests** (no `http`/`https` rows; the only entry, if
any, is the `file://` document itself). If you see any remote request, the test
FAILS — record the URL.

**Fallback (no DevTools):** close other tabs, disconnect the network (turn off
Wi-Fi / unplug), then reload the page. **Expected:** the page and a computed
chart still work fully; nothing appears "loading". This shows there is no
network dependency, which is the point of AC-02.

**Automated corroboration already on record:** the shipped file has no
`<script src>`, `<link>`, `<img>`, `fetch`, `XHR`, `@import` or `url(http…)`
(`tests/static.test.mjs`, 9/9 PASS) and carry a meta CSP with `connect-src 'none'`.

---

## H-002 — AC-47 / AC-51 / AC-39: interaction

1. Open the page, enter birth data, submit. Wait for the chart.
2. **Click a row** in the table (the tightest transit is first).

**Expected:** the row is outlined, the matching line on the wheel is
highlighted and the rest dimmed, and a description panel appears above the
table whose text is identical to the row's "Descrizione" cell.

3. Click the **same row again**.

**Expected:** the highlight is cleared.

4. **Click a line on the wheel** (or one of its two glyphs/discs).

**Expected:** the corresponding table row is outlined and the same description
is shown (the link works in both directions).

5. Press **Escape**.

**Expected:** the selection is cleared.

6. Leave a row selected for ~1 minute (the page refreshes every 30 s).

**Expected:** if the selected transit is still active, it stays selected and the
description stays; if it left its orb, the selection clears with a visible
message "Il transito selezionato non è più attivo."

**Programmatic corroboration on record (not a substitute for a real pointer):**
`tests/browser/interaction_harness.html` drives the same events and checks the
same assertions. See its result in the cycle record.

---

## H-003 — AC-01 / AC-58: Firefox

1. Install/open **Firefox** (not present on this machine).
2. Open `transiti.html`, enter birth data, submit.
3. Open the Web Console (`Ctrl+Shift+K`).

**Expected:** no errors in the console; the wheel shows **numbered discs** and
text labels (never coloured emoji boxes) for signs and bodies; the table shows
the Italian names.

---

## H-004 — AC-19: first-use timing

1. Give the page to a person who has not used it before. Start a stopwatch.
2. Stop when the first chart (wheel + table) appears.

**Expected:** **under 2 minutes** including entering the birth data.

---

## H-005 — AC-57: 360×640 viewport

1. Open the page, enter birth data, submit.
2. Open DevTools' **device toolbar** (`Ctrl+Shift+M`) or resize the window to
   **360×640**.

**Expected:** the page is usable with **no horizontal page scroll**; the table
may scroll inside its own container; the wheel fits.

**Programmatic corroboration on record:** the interaction harness sets the
iframe to 360 px and checks `scrollWidth <= clientWidth`.

---

## H-006 — AC-54 (extra clause): 10 consecutive refreshes

1. Open the page with a chart displayed and leave it for ~5 minutes (10 ticks at
   the 30 s period).
2. Each time, glance at the wheel and the table.

**Expected:** at every refresh, the wheel and the table show the **same**
transit set and the same "Ultimo aggiornamento" instant; there is no moment
where one is updated and the other is not.

---

## Evidence already collected automatically (no action needed)

- Accuracy AC-22/23/24: worst 0.0236° vs JPL Horizons (Moon @ 2100-12-31);
  0.00585° vs Swiss Ephemeris over a dense 20,000-instant sweep. `node
  tests/ephemeris.test.mjs`.
- Pure-core behaviour AC-27/28/29/30/32/33/44: `node tests/core.test.mjs` (36/36).
- Static/AC-02 surface + safeguards: `node tests/static.test.mjs` (9/9).
- Diagram↔table consistency AC-54/41: `tests/browser/parse_dom.mjs`.