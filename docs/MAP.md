# Documentation Map — project `astr`

last_verified: 2026-11-15

This is the entry point for all documentation of this instance. Per
`software-house-ai/protocols/documentation.md`, a document not listed here does not
exist as far as the framework is concerned.

The map is deliberately small and honest: **`astr` is currently a single local HTML
deliverable plus its sources and the Software House AI instance state.** There is no
`docs/architecture/`, `docs/operations/` or diagrams yet — that is a **gap recorded
below**, not fabricated content.

## The deliverable

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `transiti.html` | deliverable | The shipped single-file transits page (offline, `file://`, no build at runtime) | 2026-11-15 |
| `src/` | deliverable source | Layered pure core + SVG view the page is built from (`data, ephemeris, houses, timeres, format, describe, engine, view, app`, `page.css`, `page.template.html`) | 2026-11-15 |
| `vendor/astronomy.browser.min.js` | deliverable dependency | MIT `astronomy-engine` 2.1.19, embedded verbatim (SHA-256 in the cycle record) | 2026-11-15 |
| `tests/`, `tools/` | deliverable tooling | Node test suites and the dev-only build/harness (`node tools/build.mjs`, `tests/*.test.mjs`) | 2026-11-15 |

## Instance state and knowledge (`.swhouse/`)

`docs/` covers *project* documentation; the framework keeps the instance's decision and
knowledge record under `.swhouse/memory/`, which is the framework's canonical location
for those document types (`decisions/`, `patterns/`, `errors/`, `knowledge/`). They are
listed here so a reader has one index.

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `.swhouse/cycles/current.md` | instance state | Cycle 001 record (Steps 1–10) — the authoritative state carrier | 2026-11-15 |
| `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md` | decisions | ADR-style: embedded `astronomy-engine` behind the C2 seam, date-ecliptic frame, one immutable snapshot, SVG + numbered discs, Placidus, `Intl` zones, pluggable description source | 2026-11-15 |
| `.swhouse/memory/patterns/transit-aspect-snapshot.md` | patterns | Fixed geometry + one immutable snapshot → both views; `data-transit-id`; deterministic order; "NaN must be a visible error" | 2026-11-15 |
| `.swhouse/memory/errors/2026-11-15-cycle-001-builder-defects.md` | errors | The two Must-have defects fixed at cycle 001 (manual path; malformed `#asof`) | 2026-11-15 |
| `.swhouse/memory/knowledge/astronomy-for-astrology-browser.md` | knowledge | Which ephemeris methods reach 0.1° over 1900–2100; the frame trap; ΔT; glyph emoji trap; time zones without a server | 2026-11-15 |
| `.swhouse/memory/validation/validation_matrix.md` | validation | Validation targets T1–T11 and their cycle-001 status | 2026-11-15 |
| `.swhouse/memory/validation/non_regression_checklist.md` | validation | First NRC: Type-A A-001…A-005, Type-H H-001…H-005 | 2026-11-15 |
| `.swhouse/metrics/summary.yaml` | instance state | Cycle counts and memory-entry counts | 2026-11-15 |
| `.swhouse/reputation/scores.yaml` | instance state | Operator reputation (empty until Step 11 votes exist) | 2026-11-15 |

## Framework (read-only for this instance)

| File | Domain | One-line topic | Last verified |
|------|--------|----------------|--------------|
| `AGENTS.md` | operations | How the OpenCode adapter operates the Software House AI instance | 2026-11-15 |
| `software-house-ai/CONSTITUTION.md` | framework | The governing constitution | 2026-11-15 |
| `software-house-ai/protocols/operational-cycle.md` | framework | The 12-step cycle protocol | 2026-11-15 |
| `software-house-ai/agents/*.md` | framework | The 12 agent role definitions | 2026-11-15 |

## Gaps (recorded, not fabricated)

| Domain | Expected coverage | Gap? |
|--------|------------------|------|
| `docs/architecture/` | "What the deliverable is and how it works" | **GAP** — the architecture is described in the cycle record and the ADR instead. A dedicated `docs/architecture/overview.md` is not written yet; there is one component tree (`src/` layers), so it is cheap to add when a second consumer exists. |
| `docs/operations/` | "How to build / test / run" | **GAP** — the commands exist and are used (see the "How to run" section of `.swhouse/memory/validation/non_regression_checklist.md`) but are not yet collected into a `docs/operations/` document. Low priority for a one-file deliverable. |
| UML / ArchiMate diagrams | Model/diagram set | **Not applicable / deferred** — a single HTML file with a 7-layer pure-core/view split does not warrant UML deployment/sequence/state/class diagrams or ArchiMate views; the one reusable structural idea is captured as a **pattern** (`transit-aspect-snapshot.md`) rather than drawn. Do **not** invent diagrams for it. |
| `docs/decisions/` (project ADRs) | ADRs under `docs/` | **Moved by convention** — this instance records decisions under `.swhouse/memory/decisions/` (the framework's location for instance decisions). The cycle-001 ADR lives there. |

A document not listed here does not exist as far as the framework is concerned. When the
deliverable gains a second consumer, a build pipeline, or a remote target, create
`docs/architecture/` and `docs/operations/` and update this map.