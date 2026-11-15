---
type: error
instance: astr
cycle: 001
date: 2026-11-15
title: "Two Must-have Builder defects caught by the independent verifier (not by the Builder's own tests)"
severity: high (both violated Must-have AC-03; defect 1 also broke Must-have AC-10)
found_by: SCIENTIST (Step 9), independent of the Builder
fixed_by: BUILDER
reverified: Step 9 re-verification (2026-11-15)
---

# Errors — cycle 001 Builder defects

Both defects were **reproduced by the independent verifier at Step 9**, not by the
Builder's own test suite. They are recorded here because the *class* is reusable: the
Builder's tests exercised the happy paths it wrote, and the failures lived on the
paths the tests did not take (a guard on the wrong branch; an unguarded decode).

---

## Error 1 — Manual coordinates path crashed: `persist()` read `b.manual`, which nothing set

**Symptom.** On the manual birthplace path (AC-10, Must-have), submitting the form or
reloading a stored *manual* record threw an uncaught exception and **no chart was
drawn** (0 wheel markers, 0 table rows); only the "Dati interpretati" block appeared.

**Observed (verifier, headless Edge + Chrome).** Uncaught
`TypeError: Cannot read properties of undefined (reading 'lat')` at
`transiti.html:1983` in `persist`. Control: the *list* path (place "Roma") rendered
13 table rows with no error — so the failure was specific to the manual path.

**Root cause.** `persist(b)` read `b.manual.lat` / `b.manual.lon` / `b.manual.tz`, but
neither `readForm()` (manual branch) nor `storedToBirth()` ever attached a `manual`
field to the object they returned. The reader assumed a shape no producer created —
a mismatch invisible to tests that only used the list path.

**Fix.** `readForm` now returns `manual: mode === 'manual' ? {lat,lon,tz} : null`, and
`storedToBirth` includes `manual:{lat,lon,tz}`, so `persist(b)` no longer dereferences
`undefined`. No AC changed.

**Re-verified.** Stored-manual reload and manual form submit: banner empty, no uncaught
error, **wheel 13 == table 13**, id sets identical — Edge and Chrome.

**Lesson (reusable).** When a single function is reached through several input paths,
test **every** path, and prefer a shape that **cannot** be half-filled (e.g. derive
`manual` inside `persist` from one canonical `birth` object rather than trusting each
caller to supply it). The Builder's own tests covered list mode only.

---

## Error 2 — Malformed `#asof` threw an uncaught `URIError`

**Symptom.** Loading `transiti.html#asof=%` or `#asof=%ZZ` (a malformed percent-escape
in the AC-37 verification hash) produced an uncaught `URIError` on load and aborted
`boot()` **before** the stored chart was computed — so a user with saved natal data saw
an error banner and **no chart**.

**Observed (verifier, headless Edge + Chrome).** Browser log line
`Uncaught URIError: URI malformed` (source `transiti.html`, line 2278) and the rendered
banner `Errore imprevisto: Uncaught URIError: URI malformed`. With a stored record
present: 0 transit markers in both containers. Controls: no hash → no error;
`#asof=abc` → **no** error, graceful "ignorato" notice, page stays real-time; a valid
`#asof=2000-01-01T12:00:00Z` → correct red verification banner and chart.

**Root cause.** `parseHashInstant()` did `decodeURIComponent(m[1])` with no `try/catch`.
`Date.parse` never throws, so the existing validation covered *values* but not
*malformed encoding*; the Optimizer had flagged it, and the verifier reproduced it.

**Fix.** `decodeURIComponent` is wrapped in `try/catch` that sets the same
out-of-range notice ("Parametro #asof non valido o fuori dall'intervallo 1900-2100:
ignorato. La pagina mostra l'ora reale.") and returns `null` instead of aborting
`boot()`. No AC changed.

**Re-verified.** `#asof=%` and `#asof=%ZZ` (Edge and Chrome): banner empty, no
`Uncaught`/`URIError`, visible "ignorato" notice, stored chart still draws **13/13**;
`#asof=abc` graceful; valid `#asof` still flags and renders. **AC-03, AC-10, AC-37
updated to VERIFIED (Edge/Chrome).**

**Lesson (reusable).** A "validation" that covers values frequently misses
**decoding**; `decodeURIComponent` throws where `Date.parse` returns `NaN`. Any value
parsed from a URL, storage or an API must be decoded inside a guard, and the failure
must route to the *intended* visible path, not to the top-level error handler that
aborts boot.

---

## Why both belong in the non-regression checklist

Both were **human/verifier-reported** (by the Scientist), both had **no prior automated
coverage**, and both are cheap to automate. Per Article 25 they each get at least one
NRC item — see `.swhouse/memory/validation/non_regression_checklist.md`
(NRC-A-004, NRC-A-005).

## Cross-references

- Decision record: [decision: architecture → `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md`]
- Pattern (the NaN-as-visible-error invariant this class sits beside): [pattern: snapshot → `.swhouse/memory/patterns/transit-aspect-snapshot.md`]
- Full reproduction commands: `.swhouse/cycles/current.md`, Step 9 and its re-verification.