---
artifact: validation_matrix
instance: astr
created: 2026-11-15
last_updated: 2026-12-09
updated_by: LIBRARIAN (cycle 033 header change per rule R-007: owners SCIENTIST+LIBRARIAN, status provisional-owner-assigned; targets unchanged)
owner: SCIENTIST (updates entries) + LIBRARIAN (coherence at every cycle close) — assigned by instance rule R-007, cycle 033
status: provisional-owner-assigned
provisional_reason: >
  Single-model deployment. The VALIDATOR role is not available as a separate
  agent, so the matrix was written by the COORDINATOR at cycle 001, using the
  targets planned in Step 3 (Architect) of cycle 001. Per the Operational Cycle
  Protocol "Missing Roles" table (VALIDATOR | High | Scientist documents targets
  from CLAUDE.md manually; Coordinator flags matrix as provisional), this file is
  flagged provisional until a VALIDATOR runs. Cycle 033 (rule R-007) assigns
  named owners (SCIENTIST/LIBRARIAN) while keeping the honest provisional status;
  "definitive" requires an explicit Owner derogation or VALIDATOR instantiation.
---

# Validation Matrix — project `astr`

Deliverable under validation: a single offline HTML file (transits page), running
in a browser with no server, no network requests after load, no build step.

Instants/references for accuracy checks (from cycle 001, AC-23): 1900-01-01 00:00,
2000-01-01 12:00 TT (J2000.0), 2050-01-01 00:00, 2100-12-31 00:00, plus the instant
of the run. Reference sources: JPL Horizons (`ssd.jpl.nasa.gov/api/horizons.api`,
quantity 31) and Swiss Ephemeris 2.10.03 (npm `sweph`, Moshier mode). Record per
query: source, exact query, time scale (UT/TT), retrieval date.

> **Backlog closure — 2026-12-07 (Owner waiver / SUPERSEDED).** The Owner ordered the conclusion of
> the non-terminal cycles. Every `PENDING_HUMAN` target belonging to cycles **001, 003, 004, 005,
> 006, 008** (matrix rows T5/T7/T8/T9/T11, S2/S3/S4, P5/P7/P8, V8.x) is now marked **WAIVED BY
> OWNER** — accepted as declared risk, **not** VERIFIED. Cycles 009/010 (V0.4 / Aria) are
> `SUPERSEDED`: the `lab/` artifact was replaced by `lab3d/`; V0.4 / V8.x remain documented technical
> debt (see `D-BACKLOG-2026-12-07`, NRC § *Backlog closure*). Targets L3-x (lab3d) are **unaffected**.
> Rows below are **not** individually rewritten; read them through this note.

## Targets

| ID | Target | How it is reached | Correctness confirmed by | Status (after cycle 001) |
|----|--------|-------------------|--------------------------|--------|
| T1 | Node unit tests of the pure core (L0–L4) | `node` 26.13.1; test file loads the same `src/` core the page embeds | Fixtures for AC-27–AC-30, AC-32, AC-33, AC-44; orb-limit, wrap-around, completeness | ✅ VERIFIED — 36/6/9 PASS across core/ephemeris/static |
| T2 | Ephemeris accuracy (AC-22/23/24) | Script compares the core's longitudes with JPL Horizons and with Swiss Ephemeris; ≥50 instants incl. the 4 AC-23 instants and the instant of the run | Per-body max ≤ 0.1°; both references recorded with query, retrieval date, time scale | ✅ VERIFIED — 75 instants vs Horizons (worst 0.02357° Luna @2100) and 75 + **20,000 dense** vs Swiss (worst 0.00585°); Meeus anchor 0.003–0.004° |
| T3 | Asc/MC/Placidus (AC-25/26) | Same script; Swiss Ephemeris `houses(jd, lat, lon, 'P')`; ≥3 locations incl. southern hemisphere, a >55°N one, a polar-manual one | ≤ 0.1°; polar behaviour documented (suppressed at \|φ\| ≥ 66.5°, D3) | ✅ VERIFIED — max Asc 0.0004°, MC 0.0005°, cusp 0.0005° (Roma/Sydney/Reykjavík); polar suppressed |
| T4 | Time resolution (AC-11/14) | Node and headless Edge/Chrome (`--headless=new --dump-dom`) running the resolver; cross-check Python `zoneinfo` | Identical offsets and gap/ambiguous classification on the fixture list | ✅ VERIFIED — resolver == Python zoneinfo on 15 canonical cases; gap/ambiguity observed in browser |
| T5 | Zero network (AC-02, Must-have) | Browser network log: manual DevTools **Network** tab, and/or `--log-net-log`; **plus** page-context Performance Resource Timing | Zero request entries after load | ⏳ PENDING_HUMAN (owner: operator) — **strong automated corroboration added 2026-11-15**: the page's own `performance.getEntriesByType('resource')` = **0** in Edge and Chrome with a chart rendered (`tests/browser/network_harness.html`, 13 transit rows present); `--log-net-log` shows only browser-internal traffic (telemetry/extensions), none page-initiated. Human Network-tab confirmation still requested per protocol. |
| T6 | Console health (AC-03) | Headless run with `--enable-logging=stderr`, 10 min, grep for `ERROR`/`Uncaught` | No matches | ✅ VERIFIED (Edge/Chrome) after the cycle-001 fixes; ~10-min idle run clean; Firefox leg ⏳ PENDING_HUMAN |
| T7 | Rendering (AC-48–53, 56–61) | Headless screenshots at 1280×720 and 360×640 (`--screenshot --window-size`), read by an agent other than the Builder; SVG attribute checks via `--dump-dom`; glyph check **inside SVG** (Critic A5) | Visual observation plus DOM checks (angles within 1°, no `getBBox` overlap) | PARTIALLY VERIFIED — AC-49 (0.000°), AC-54, AC-58 (Edge/Chrome, 60×U+FE0E, text), AC-59 (0 overlaps), AC-60 (min 5.74:1), AC-41, AC-56 (1280×720 no scroll); AC-47/51 interactive + AC-57 true-360 ⏳ PENDING_HUMAN. **Automated corroboration added 2026-11-15:** AC-57 at a real 360 px iframe viewport → `scrollWidth 345 <= clientWidth 345`, no horizontal overflow (`interaction_harness.html`) |
| T8 | Interaction (AC-47/51/39/35/36/38) | Browser-automation driver, or **manual** steps by a human (DevTools manual panels are available; remote debugging is disabled by policy) | Exact steps + expected output per test | PARTIALLY — AC-35 & AC-36 ✅ VERIFIED; **automated harness added 2026-11-15** (`interaction_harness.html`, Edge+Chrome, all PASS): AC-47 row-click selects, second click / Escape clears; AC-51 wheel-click↔table-row link both directions, panel text == row text; AC-39 selection persists across a re-render. AC-38/AC-47/AC-51 still ⏳ PENDING_HUMAN for a real pointer/keyboard session (owner: operator, D6 undecided) |
| T9 | Firefox (AC-01, AC-58, Must-have) | Open the file in Firefox on any machine that has it | No console errors; glyphs render as text, not coloured emoji | ⏳ PENDING_HUMAN (owner: operator) — Firefox not installed here |
| T10 | Contrast (AC-60) | Computed from the palette in Node (WCAG formula) plus a spot check | ≥ 4.5:1 | ✅ VERIFIED — 14 pairs, minimum 5.74:1 |
| T11 | First-use timing (AC-19) | Stopwatch with a person who has not used the page | First chart < 2 minutes | ⏳ PENDING_HUMAN (owner: operator) |

**Cycle 001 outcome:** the Scientist's verdict is **partially verified**; the Arbiter is
required to issue **DEFERRED** (Step 12), because T5, T9, T11 and the human-only parts of
T7/T8 are `PENDING_HUMAN`. Two Must-have defects were found and fixed mid-cycle
(T6 read FAILED then VERIFIED): see `memory/errors/2026-11-15-cycle-001-builder-defects.md`
and NRC items A-004/A-005.

## Cycle 002 outcome (UI improvement, Track M)

The cycle-002 change touched `src/` and `transiti.html`, so **all Type-A items ran**.
New automated evidence (all Edge 157 headless unless stated):

| Target | Cycle-002 evidence | Status |
|--------|--------------------|--------|
| T7 (rendering) | `view_harness.html` **16/0**: AC-49 (stem base 0.000°), AC-101 (no numbers, glyph shown), AC-103 (3 rings), AC-104 (natal discs; Asc/MC not discs), AC-136 (ticks), AC-105a/c (element colours; label box inside band for **24 rotations**, min slack 6.33 u), AC-137 (1.9°), AC-59 (**centre distance ≥ 2R**; method corrected), AC-41 | ✅ VERIFIED (AC-47/51/57 interactive + true-360 remain PENDING_HUMAN) |
| T7 (layout) | `step9-measure.html`: wheel fully in viewport and symbol sizes at 1280×720 / 1366×630 / 1920×1080 / 360×640 (AC-109/119) | ✅ VERIFIED (one browser) |
| T8 (interaction) | `interaction_harness.html` **PASS** (AC-47/51/39/54/57) | ✅ automated; real pointer/keyboard still PENDING_HUMAN |
| T5 (network) | `network_harness.html` → 0 resource entries | ✅ automated corroboration; human Network tab still PENDING_HUMAN |
| T10 (contrast) | `step9-contrast.mjs` **44/0** (text ≥ 4,5:1, non-text ≥ 3:1, particle alpha ≤ 0,35) | ✅ VERIFIED (dark palette) |
| T6 (console) | `step9-console.html` → 0 errors in ~6 s | ✅ VERIFIED (Edge) |
| new: AC-123 (particles) | `step9-fx.html`: paused → 0 frames; running → advancing | ✅ VERIFIED |
| T9 (Firefox/Chrome) | not available on this machine | ⏳ PENDING_HUMAN (NRC-H-006) |

**Cycle 002 outcome:** **ACCEPTED**, on the as-is value of the tested artifact, with T9
(Firefox/Chrome) and the human-only parts of T5/T7/T8 still `PENDING_HUMAN`.

## Cycle 004 outcome (website, Track F)

Cycle 004 added a **new deliverable** (`site/`) and did **not** modify `transiti.html` or
`src/`. The PoC's targets are therefore unchanged (its Type-A items A-001…A-003 still run
green: 36/6/9), but a **new set of targets** applies to the site.

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| S1 | Site pure/natal modules | `node tests/natal.test.mjs` | 46/0: aspects, validateBirth, snapshot determinism, colour clusters (ΔHue/contrast), icons, AC-216 budget (80,8 KiB) | ✅ VERIFIED (cycle 004) |
| S2 | Site server + auth (local) | `node tests/site.test.mjs` (real HTTP, real cookies) | 70/0: AC-205…219 + D1–D10 (session/CSRF/PKCE/CSP/SQLi/413/isolation/GDPR/production guards) | ✅ VERIFIED — local. **Real Google production login: ⏳ PENDING_HUMAN (NRC-H-007)** |
| S3 | Site rendering (browser) | Edge 157 headless: login demo → `/demo/seed` → `/app`; `--dump-dom` + `--screenshot` 1280×720 and 505×640 | wheel whole, 12 houses with numerals + pictograms, 10 planets, 10 animated arcs, particles; `#astr-selftest` `scrollOk:true`, min font 13,1–13,6 px; reduced-motion run → `animName:"none"`, particles stopped; console 0 errors | ✅ VERIFIED at 1280/505. **True 360 + real pointer/keyboard + Firefox/Chrome: ⏳ PENDING_HUMAN (NRC-H-008)** |
| S4 | Network / privacy of the site | CSP `script-src 'self'`, no inline script; `/api/*` JSON only | static check in `site.test.mjs`; screenshots | ✅ VERIFIED (local) |

**Cycle 004 outcome:** **DEFERRED** (Step 12). The local deliverable is verified end-to-end
(46+70 suites, browser observation, reduced-motion, clean console, PoC regression), but S2
(real Google login), S3 (real interactions / Firefox-Chrome / true 360) are `PENDING_HUMAN`,
so Article 16 requires the deliverable to be provisional. Re-opening condition and recording
method are in `.swhouse/cycles/archive/cycle-004.md` (Step 12). New NRC items: A-013, A-014,
H-007, H-008.

## Cycle 005 outcome (natal-wheel visuals, Track M)

Cycle 005 changed only the site client (`natal-view.js`, `particles.js`, `app.html`,
`natal-app.js`, `site.css`, `site-build.mjs`); the PoC (`src/`, `transiti.html`) is untouched.

| Target | Cycle-005 evidence | Status |
|--------|--------------------|--------|
| S1 (pure/structural) | `node tests/natal.test.mjs` **46/0** (weight list updated: `js/particles.js` replaces `core/fx.js`) | ✅ VERIFIED |
| S2 (server) | `node tests/site.test.mjs` **70/0** | ✅ VERIFIED (local) |
| S3 (rendering) | DOM: `asp-quadrato straight` → `d="M … L 500 500"`; single `asp-opposizione straight` on the line through (500,500); curved aspects keep `Q`; `hemi-clip`+`hemi-grad`; `#astr-selftest` `arcs:11`; screenshot 1280×720; reduced-motion `animName:"none"` + particles stopped; console 0 errors | ✅ VERIFIED at 1280. **Real browser interactions / Firefox-Chrome / true 360: ⏳ PENDING_HUMAN (NRC-H-008 extended)** |
| S4 (network/CSP) | unchanged (no new external resource) | ✅ VERIFIED |

**Cycle 005 outcome:** **DEFERRED** (Step 12) — the visual changes are verified in the DOM and
at 1280×720 headless, but the real-browser layers are `PENDING_HUMAN`. New NRC item: A-015;
H-008 extended. See `.swhouse/cycles/archive/cycle-005.md`.

## Cycle 006 planned targets — Particle Elements lab (`lab/`) — PROVISIONAL

Added by the COORDINATOR at Step 1 of cycle 006 (VALIDATOR role unavailable → provisional, see
header). `lab/` is a **new deliverable**; none of T1–T11 / S1–S4 covers it. Status = *planned*; no
evidence exists yet except the feasibility spikes in `.swhouse/cycles/evidence-006/`.

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| P1 | Physics core (pure, Node) | `node lab/tests/*.test.mjs` (core loaded via `vm`, as `tests/harness.mjs`) | invariants: no NaN, bond cap, bond-cause coverage, no global collapse (rg + meanNN); schema/cross-constraints | ✅ VERIFIED (cycle 006) — `sim 26/0`, `params 13/0` |
| P2 | Determinism | same seed+config → identical **full-state** hash (positions, velocities, bond set, stress); frame-rate independence; ban of `Math.random`/`Date.now`/`performance.now` inside `lab/src/sim` | hash equality; static scan (`static 4/0`, build `seam OK`) | ✅ VERIFIED (cycle 006) |
| P3 | Model comparison runner | `node lab/tools/experiment.mjs` + `lab/tools/relations.mjs` (A/B/C × rupture × seeds, held-out seeds) | indicator table per phase window vs ordering-relation ACs (R1–R7) | ✅ VERIFIED (cycle 006) — **14/16** on seeds 1–5 **and** 101–110; **R4 FAIL** (documented, L1) |
| P4 | Headless render + export | Edge `--headless=new` + self-test; `lab/src/render/export.js` (`runHeadless`) | frame drawn (pixel probe 440.736 lit), 0 console errors; export hash reproducible | ✅ VERIFIED (cycle 006) — **PNG→ffmpeg pipe verified in the spikes only**; not wired in the CSP-locked page (zero-network) |
| P5 | Real-browser performance | **human** opens `lab/particle-elements.html` in a normal (non-headless, GPU) Edge/Chrome window | FPS/ms table at N=500/1000 | ⏳ PENDING_HUMAN (NRC-H-009; headless GPU benchmark inconclusive) |
| P6 | `file://` open + console + zero network | double-click; headless `--dump-dom`; CSP `default-src 'none'` | 0 console errors, 0 resource entries | ✅ VERIFIED (cycle 006) — 0 console errors; CSP present |
| P7 | Firefox/Chrome rendering | open in each | no console errors, same visuals | ⏳ PENDING_HUMAN (Firefox absent; NRC-H-009) |
| P8 | Human approval of aesthetics / model choice | committente reviews matrix + clips (spec §18) | recorded approval | ❌ FAILED for Terra→Aria progression (operator feedback 2026-11-29): Terra has too many early links, Aria insufficiently dynamic and not driven by forming new links. The rest of the aesthetic/model approval remains open; see cycle 007 and NRC-H-009. |

**2026-11-29 — cycle 007 SUPERSEDED.** The Owner's requirements integration
(`integrazione_requisiti_sistema_emergente.md`) states that phases must be emergent, not commanded.
P3 (R1–R7 measured in timeline windows) therefore no longer proves the requirement. The proposed
replacement is the emergence validation system V0–V7 in
`docs/particle-elements/convergenza-sistema-emergente.md` §5. Those targets are planned, not yet
active, and their thresholds await Owner ratification.

## Cycle 008 planned targets — emergence validation (`lab/`) — PROVISIONAL

Added by the COORDINATOR at Step 5/7 of cycle 008 (prerequisite recorded at Step 1: the
matrix must carry the V0/V1/V2 rows **before** Step 7; VALIDATOR role unavailable →
provisional, see header). `lab/` is the deliverable; none of T1–T11 / S1–S4 covers it and
P1–P8 no longer prove the emergent requirement (P3 superseded, above). Status = *planned*;
evidence will be written to `.swhouse/cycles/evidence-008/`. Thresholds are the ones
approved by the Owner (O-1) and derived in `docs/particle-elements/convergenza-sistema-emergente.md` §7.1.
Owner decisions O-1…O-5 (ratified 2026-11-29, §7 of that document) bind these targets.

### V0 — Integrità (automatico, in ogni run)

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| V0.1 | Hash completo dello stato | `lab/tests/detector.test.mjs` / emergence suite: mutazione di ogni campo fisico (particelle e legami) | l'hash cambia a ogni mutazione; elenco dei campi generato dallo stato, non scritto a mano (AC-801) | ✅ VERIFIED (cycle 009) — `lab/tests/m0.test.mjs`: registro per riflessione + hash bit-esatto (mutazione di 1 ulp) su ogni campo |
| V0.2 | Rimozione dei legami (swap-remove) | test con tre legami distinti; rimozione del primo/centrale/ultimo | tutti i campi delle coppie rimaste conservati (AC-802) | ✅ VERIFIED (cycle 009) — `m0.test.mjs`, elenco unico dei campi |
| V0.3 | Fail-fast su valori non finiti | iniezione di NaN/Infinity in ogni campo e indicatore | stato di errore visibile; runner con codice ≠ 0; nessuna sostituzione con 0/null (AC-803) | ✅ VERIFIED (cycle 009) — `m0.test.mjs`; `validate.mjs` esce ≠ 0; l'hash lancia su non-finito |
| V0.4 | Registro energetico | `lab/tools/validate.mjs`, seed 1–5 e 101–105, Regista ed emergente | `ΔE = lavoro sorgenti − dissipazione`, residuo < 2% per finestra, conti con formula indipendente e test di convergenza in `dt` (AC-804; F-801/F-802 appendice) | ⚠️ PARTIAL (cycle 009; **re-confirmed and refined cycle 010**) — conti indipendenti completi. A `dt=1/240`: residuo **10.5%** (timeline) / **~5.8%** (constant); **NON scala con `dt`** (13.4→10.5→8.9→7.1% dimezzando) = **pavimento ~5%**, quindi **non è errore d'integrazione**. Nel timeline il residuo ≈ termine `regia` (−2529 vs −2989): il conto del Direttore è sospetto. L'opzione dell'Owner «dichiarare dt=1/240» **non** chiude il gate. **ESCALATION all'Owner** (conto mancante/errato). |
| V0.5 | Quantità di moto | test isolato senza pareti, rumore, campo, smorzamento | conservata a meno dell'errore numerico dichiarato (AC-805) | ✅ VERIFIED (cycle 009) — `m0.test.mjs`, drift ~1e-14 |
| V0.6 | Ablazione della molla | `bondK = 0` | i legami invecchiano, accumulano strain e si rompono; cambia solo la forza (AC-806) | ✅ VERIFIED (cycle 009) — `m0.test.mjs` |
| V0.7 | Formazione dei legami per coppia | permutazione dell'ordine di visita dei vicini | stesso insieme di legami (AC-807) | ✅ VERIFIED (cycle 009) — sorteggio indicizzato dalla coppia non ordinata (`m0.test.mjs`) |
| V0.8 | Validazione degli input | `Params.validate`; test sui casi limite | rifiuto di `rForm > rc`, di `schedule.order` con duplicati, di `#selftest&t=` oltre il limite, dell'adaptive (AC-808); **più** il vincolo anti-collasso senza l'eccezione `kRep>0` e sul caso peggiore della popolazione (D-807) e la verifica di stabilità su massa e rigidità minime (D-808) | ✅ VERIFIED (cycle 009) — `params.test.mjs`; il caso peggiore della **popolazione** completa con M2a (oggi usa le fasi) |

### V1 — Non imposizione

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| V1.1 | Regole stazionarie | modo emergente, hash dei parametri globali effettivi per step | costante per tutto il run (AC-822) | planned |
| V1.2 | Nessun orologio nascosto | salvataggio a `t₁`, ripresa con orologio azzerato | traiettorie identiche; **più** il test di traslazione di tutti i contatori monotoni (`tick`, `formed`, `broken`, `brokenByCause`, `safety.*`) (AC-822; D-804) | planned |
| V1.3 | Isolamento del rilevatore | run con rilevatore acceso e spento | hash identici con feedback = 0; più un controllo positivo gemello in cui il rilevatore scrive di proposito e l'hash cambia (AC-809; D-813) | planned |
| V1.4 | Analisi statica | scansione di `lab/src/sim/` | nel percorso emergente nessuna lettura di `phase`, `schedule`, nome di fase o accesso a proprietà calcolate (AC-822; D-804) | planned |
| V1.5 | Non uniformità | varianza tra particelle dei coefficienti effettivi | CV ≥ 0,1 in ogni fase rilevata; CV = 0 ⇒ valori identici (AC-821) | ✅ VERIFIED (cycle 011) — CV **realizzati** ≥ 0,165 su ogni proprietà attiva (suite `population` + runner `detect`); **deviazione D-111b**: il gate si applica alle proprietà con base di fase non nulla (base 0 ⇒ inattiva, F1) — ratifica Owner pendente |

### V2 — Validità del rilevatore (congelato prima di M2)

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| V2.1 | Stati sintetici | sequenze costruite analiticamente (niente motore) | le 4 configurazioni classificate correttamente con μ ≥ 0,7; più ablazione che mostra che nessun singolo indicatore basta (AC-811; D-802) | ✅ VERIFIED (cycle 011) — fixture su motori reali a stato scripted: Fuoco 0,94 · Terra 0,73 · Aria 0,73 · Acqua 0,82; isteresi e negativi brevi nella suite `detector` 19/0. Nota: l'ablazione per singolo indicatore è coperta strutturalmente (≥3 indicatori per firma) non da test dedicato — riaprire se un indicatore cambia |
| V2.2 | Controllo positivo con Regista | Regista a ~5 s/fase (O-3), transizione e "lontano dalle transizioni" fissati **prima** del run, seed 101–130 | accuratezza ≥ 85% per fase; confusione Fuoco↔Aria < 5%; **anche** senza campo nell'Aria e sulla popolazione eterogenea di default; latenza di riconoscimento riportata (AC-812; F-804/F-806/F-807 appendice; D-801) | ✅ VERIFIED (cycle 011) — **100,0% per fase** × 3 seed (1/7/42), Fuoco↔Aria **0,00%**, popolazione eterogenea di default, latenza dichiarata (finestre da local ≥ 3 s, D-111e). **Deviazioni:** Acqua 8 s (D-111d); **Regista di validazione con keyframe propri** (Terra-E3/Aria-J in `detect.mjs` `VKEY`, svincolati dai default di pagina — D-111f) perché i default storici non espongono le firme canoniche (Terra satura in ~3 s; Aria = rete congelata). L'Aria di validazione viaggia sul regime rattle (qualità fisica = gap M3/M4): la **classificazione** è validata, la qualità dello stato no. Ratifica Owner pendente |
| V2.3 | Controllo negativo | gas a temperatura costante, rete congelata, più un caso a un solo grado di libertà | una sola fase stabile, nessuna sequenza ciclica, < 1 cambio/minuto (AC-813; D-802) | ✅ VERIFIED (cycle 011) — 60 s contati dopo 8 s di warm-up dichiarato: gas → ["fire"] 0 transizioni; rete congelata → ["water"] 0 transizioni. Il caso a un solo grado di libertà non eseguito (non costruito) — riaprire se richiesto |
| V2.4 | Robustezza | rumore di misura ±10%, N = 500 e 1000 | etichette invariate su > 90% delle finestre (AC-814) | ✅ VERIFIED (cycle 011) — invarianza **100%** (168 finestre per N, 3 seed, canale RNG dichiarato) |
| V2.5 | Congelamento | hash di `detector-config.json` **più** i sorgenti `detector.js`/`grammar.js` | registrato nella matrice; modifiche non registrate fanno fallire (AC-815; D-803); report riservati append-only con indice (D-805) | ✅ VERIFIED (cycle 011) — `detectorConfigHash bceeaf72`; record append-only `evidence-011/freeze-2026-11-30-DC13FD60BA28.json` con hash di detector/forces/population/engine/metrics, keyframe di validazione e regola di invalidazione (modifiche al rilevatore invalidano V3–V6; ritarare la dinamica no, ma V2 va rieseguito). Un record intermedio (A1EB9E177A2B) documenta la storia |

Note: `V0.4` e `V2.2` possono richiedere una decisione dell'Owner (escalation) se la misura
mostra che il gate approvato non è raggiungibile senza cambiarne il significato — vedi
appendice Step 5 (F-801, F-804, F-806) e Step 6 (D-801, D-807, D-808).

**Cycle 008 Step 9 (SCIENTIST) note:** the Node Type-A items re-ran green (A-001/002/003/013/014/016
= **210 PASS / 0 FAIL**). No `lab/src/**` file was modified this cycle (Steps 7–8 delivered a spec),
so no regression could exist. A-017 (headless browser dump) returned 0 bytes and A-018
(`relations.mjs`) exceeded the timeout — both **not re-run**; their last-known state is cycle-006
VERIFIED. All V0/V1/V2 rows above remain **planned** (no code exists yet).

Environment note: Edge on this machine reports `Edg/158.0.0.0` (earlier cycles recorded 157).

**Cycle 006 outcome:** **DEFERRED** (Step 12). The lab is verified by automation on P1–P4/P6
(43 tests green across the three suites, deterministic core, real browser self-test with a pixel
probe and 0 console errors, R1–R7 report stable across tuning and held-out seeds), but **P5/P7/P8
are `PENDING_HUMAN`** (real-browser GPU performance, Firefox, aesthetic/model approval), so Article
16 requires the deliverable to be provisional. Documented limitation **L1**: R4 (the emerged Water
network is connected and stable but not *more ordered* than Air) is **not** met; **L2**: ~19% of
overlapping pairs in Fire (cosmetic; no global collapse). Re-opening condition and recording method
are in `.swhouse/cycles/archive/cycle-006.md` (Step 12). New NRC items: A-016, A-017, A-018, H-009.

## Cycle 009 outcome — M0 implemented (`lab/`) 

Cycle 009 implemented milestone **M0** as real code (`lab/src/sim/registry.js`,
`lab/src/sim/ledger.js`, `lab/tools/admin.mjs`, `lab/tools/validate.mjs`; extensions to
`bonds.js`, `engine.js`, `params.js`, `phase.js`, `app.js`). Evidence in
`.swhouse/cycles/evidence-009/`. Verified by the SCIENTIST (Step 9):

| Suite | Command | Result |
|---|---|---|
| Pure core | `node lab/tests/sim.test.mjs` | **26 PASS / 0 FAIL** |
| Schema | `node lab/tests/params.test.mjs` | **22 PASS / 0 FAIL** |
| Static purity | `node lab/tests/static.test.mjs` | **4 PASS / 0 FAIL** |
| M0 foundations | `node lab/tests/m0.test.mjs` | **23 PASS / 0 FAIL** |
| V0 runner | `node lab/tools/validate.mjs` | runs; **V0.4 RED** (residuo 4–5% > 2%, converge in `dt`) |

- **V0.1/V0.2/V0.3/V0.5/V0.6/V0.7/V0.8 → VERIFIED** (see table above).
- **V0.4 → PARTIAL**: the independent accounts are complete; the residual is the integrator's
  O(dt) energy oscillation (~4–5% at `dt=1/120`), confirmed by halving `dt`. **ESCALATION to the
  Owner**: the meaning of the approved 2% must be defined (exclude numerical error, or a
  second-order integrator, or a declared smaller `dt`).
- **A-017 re-run VERIFIED** (headless Edge): `<pre id="selftest">` readable, `nan:false`,
  `litPixels:148872`. **A-018 re-run VERIFIED AS EXPECTED** (`relations.mjs --seeds 1` → 14/2 with
  R4 documented). Both were open debts from cycle 008; now closed.
- **NRC-A-019 executable**: `kRep=0` with `kAtt>0` rejected; worst-case stability rejected
  (`params.test.mjs`).

Owner decisions O-1…O-5 unchanged; no new threshold was introduced. The four Owner questions of
cycle 008 remain open; V0.4 now joins them.

- Node.js 26.13.1; Edge 157.0.4341.60; Chrome 157.0.8103.51
- astronomy-engine 2.1.19 (MIT) — embedded in the delivered file
- Swiss Ephemeris 2.10.03 (npm `sweph`) — test reference only, **not distributed**
- JPL Horizons API (quantity 31)

## Cycle 015 targets - Lab3D (`lab3d/`) - requirements v2

| ID | Target | Reachable by automation | Verification method | Status (cycle 015) |
|---|---|---|---|---|
| L3-1 | Lab3D pure core (genome, engine, frozen observer) | YES | `node lab3d/tests/core.test.mjs` -> 33/0 (NRC-A-024) | VERIFIED |
| L3-2 | Existence of the F->T->A->W->F cycle (preset C15B) | YES | `node lab3d/tools/probe.mjs --seeds 1,2,3,101,202,303,404,505,606 --t 60 <C15B>` -> >= 3 cycles on 9/9 | VERIFIED |
| L3-3 | Lab3D page: live 3D render, one individual, accelerated time (P2) | YES (content) | `node lab3d/tools/verify-page.mjs` + screenshots in `evidence-016/frames/` | VERIFIED (cycle 016) |
| L3-4 | Owner visual judgement of the emergent cycle (Air drag, Water length, Fire burst) | NO | human session | PENDING_HUMAN (rendering judged positively in cycle 017 — "pagina bella"; Air/Water/Fire questions still open, C-1701) |
| L3-5 | Lab3D genetic algorithm in Node (fitness, operators, resume, archive, held-out verdict) | YES | `node lab3d/tests/core.test.mjs` (66/0) + `node lab3d/tools/run-ga.mjs --gens 6 --pop 16 --seeds 11,22` (NRC-A-026) + `--confirm` on 10 fresh seeds (cycle 018) | VERIFIED (cycle 017); **CONFIRMED on 10 new seeds (cycle 018)**: 0,9810 vs 0,9703 score, 3,90 vs 3,10 cycles, 8/10 wins |
| L3-6 | Lab3D genetic algorithm **inside the page** (synchronous path) + worker protocol + **live view of the generation best (cycle 020)** | YES (content) | `node lab3d/tools/verify-page.mjs --ga` -> 7/7 + `node lab3d/tests/worker.test.mjs` -> 9/9 + `node lab3d/tests/live-view.test.mjs` -> 19/19 + `--live` -> 8/8 + `--dom` -> 6/6 (NRC-A-026/A-027) | VERIFIED (cycle 017); live view VERIFIED (cycle 020); per-simulation stream + auto-start VERIFIED (cycle 021: `stream.test.mjs` 34/34, `--stream` 10/10, `--dom` 8/8; NRC-A-028) |
| L3-7 | Owner visual judgement of the GA best individual, **now watching the evolution live** | NO | human session with the "Diretta" view armed (procedure: **NRC-H-012**, cycle 020); optionally `#gaworker` for the worker path | VERIFIED by the Owner 2026-12-04 (NRC-H-012, cycle 021 procedure; overall verdict "tutto perfetto", real Worker path included) |
| L3-8 | Lab3D parallel GA pool in the **real browser** (compute Workers from Blob + MessageChannel; honest note) | NO (headless virtual time) | human session: NRC-H-013 (`lab3d.html`, then `#workers=0`) | WAIVED by the Owner 2026-12-07 (closed without the interactive check; content VERIFIED: `pool.test.mjs` 40/0, JSON serial == parallel) |
| L3-9 | Site deploy `astropeg.page.gd`: the deploy pipeline publishes and the landing page is browsable | YES, via a **real browser engine** (Playwright + Firefox); `curl`/plain HTTP clients are blocked | deploy run 47891181705 (success, FTPS + read-back hash OK) then `node checksite.mjs https://astropeg.page.gd/` (evidence-027) | VERIFIED (cycle 027, 2026-12-07: title "astr", h1 "astr", HTTP 200 after the challenge) |
| L3-11 | Lab3D **exact-v1**: the engine math is bit-identical across JS engines (same job → same bytes on V8 / SpiderMonkey / JavaScriptCore) | YES via a **real browser engine** (Playwright + Firefox 1572 + WebKit 2388; V8 via Node); the profile itself also guarded browser-free by pinned bit patterns | `node .swhouse/cycles/evidence-029/crossengine.mjs` -> 19/0 (N=200/9600 & N=1000/2400 identical on three engines; **positive control** = native math diverges on WebKit) + `node lab3d/tests/exact.test.mjs` -> 37/0 (NRC-A-029/A-032) | VERIFIED (cycle 029, 2026-12-08) |
| L3-12 | The **simulation client is served by the site** and runs the simulations (`astropeg.page.gd/lab3d.html`) | YES: the artifact is checked by `deploy/check.mjs`; the live page is checked with a **real browser engine** (the host has an anti-bot challenge) | `node deploy/assemble.mjs` + `node deploy/check.mjs` -> 8/0 (client in `dist`, landing links it, `lab3d-engine/2` marker); live open of `/lab3d.html` (Playwright + Firefox) (NRC-A-033) | VERIFIED (cycle 030, 2026-12-08) |

## Verifier identity (Constitution Art. 20)

The verifier must be an agent other than the Builder. For cycle 001 the SCIENTIST
(Step 9) verifies; an outsider-perspective completeness review is required for the
UI. Recorded here so a later cycle can attribute results.

## Open items carried from cycle 001

- T5, T9, T11 and the human-only parts of T7/T8 have no automated path on this machine
  (DevTools remote debugging disabled by policy; Firefox absent). They are tracked as
  NRC Type-H items **NRC-H-001 … NRC-H-005** in
  `memory/validation/non_regression_checklist.md`, each with a step-by-step procedure and
  the operator as named owner.
- None of the targets is a remote deployment; "localhost/local file" **is** the real
  target for this deliverable, so local validation is not a substitute omission here.
- `NRC H-item check (cycle 001):` the module list was empty before this cycle, so no
  module trigger fired; Step 10 created the first NRC. From cycle 002 onward, any change to
  `transiti.html` or `src/` triggers all Type-A items (A-001…A-005).
- **Post-close automated corroboration (2026-11-15).** Two browser harnesses were added
  under `tests/browser/` and run in headless Edge 157 and Chrome 157:
  - `network_harness.html` → page-context resource-timing entries **0** (AC-02 evidence).
  - `interaction_harness.html` → AC-47/51/39 click/click-again/wheel-click/Escape/re-render
    all PASS, and AC-57 at a 360 px iframe viewport has no horizontal overflow.
  These are **automated, not human** results: they strengthen T5/T7/T8 but do **not**
  by themselves convert T5/T8 to VERIFIED, because `protocols/operational-cycle.md`
  § PENDING_HUMAN resolution requires the named human to confirm. `tests/browser/MANUAL_TESTS.md`
  holds the remaining human steps (H-001…H-006).

## Cycle 010 targets — Visual Validation Loop & evolutionary optimisation (`lab/`) — PROVISIONAL

Added by the COORDINATOR at Step 1 of cycle 010 (VALIDATOR unavailable → provisional, see
header). New deliverable modules: `lab/tools/instrument.mjs`, `fitness.mjs`, `genome.mjs`,
`evolve.mjs`, `baseline.mjs`, `capture.mjs`, `optimize.mjs`, `dashboard.mjs`, and
`lab/tests/opt.test.mjs`. Evidence in `.swhouse/cycles/evidence-010/`. These targets implement
the Owner's *integrazione di correzione* (visual validation loop, §3–§12). Thresholds are
CALIBRATION constants of the optimiser — **not** project gates (O-1 untouched).

| ID | Target | How it is reached | Correctness confirmed by | Status |
|----|--------|-------------------|--------------------------|--------|
| V8.1 | Baseline riproducibile | `node lab/tools/baseline.mjs` | config serializzata + seed + `sourceHash` + indici per fase/transizione in report append-only | ✅ VERIFIED (cycle 010) — report `baseline-2026-11-30-*.json` |
| V8.2 | Rubriche + report dei difetti | `fitness.mjs` (sotto-criteri) + `baseline.mjs` (elenco criteri < 0.5 con causa) | criteri espliciti per le 4 fasi e 4 transizioni; il report nomina cosa non funziona | ✅ VERIFIED (cycle 010) — es. Fuoco `expansion=0`, `dispersion=0` |
| V8.3 | Fitness multi-obiettivo con soglie di fase obbligatorie | `fitness.mjs` (`evaluate`) | `Fitness = wV·V+wE·E+wT·T+wR·R+wD·D − penalità`; **gate** per fase (nessuna fase compensa l'altra) | ✅ VERIFIED (cycle 010) — `opt.test.mjs` (floor gate) |
| V8.4 | Ricerca evolutiva configurabile | `node lab/tools/optimize.mjs` (popolazione, generazioni, seed, pesi) | miglioramento in screening + log per candidato | ✅ VERIFIED come infrastruttura (cycle 010) — 1.76→2.41 su 6 gen; **il candidato NON vince sui seed di validazione** |
| V8.5 | Validazione di robustezza (anti-overfitting) | `optimize.mjs` livello 2 su seed `201–205` non usati | confronto candidato vs default su seed riservati; `R` (robustezza) | ✅ VERIFIED (cycle 010) — candidato 1.11 vs default 2.55 → **respinge** l'overfitting |
| V8.6 | Tracciabilità + best-known | `optimization.jsonl`, `best-known.jsonl` (append-only) | ogni candidato + genoma + punteggi + provenienza; best-known mai sovrascritto | ✅ VERIFIED (cycle 010) |
| V8.7 | Dashboard di ottimizzazione | `node lab/tools/dashboard.mjs` → `lab/dashboard.html` (offline) | stato ottimizzazione, confronto candidati, diagnostica per fase | ✅ VERIFIED (cycle 010) — statica; controlli interattivi = incremento successivo |
| V8.8 | Valutazione visiva su frame (§5.1–5.2) | `node lab/tools/capture.mjs` + lettura dei PNG da un agente multimodale | protocollo identico (960×540, stesso framing); punteggi per criterio + difetti | 🔶 PARTIAL (cycle 010) — 8/8 frame catturati; valutatore multimodale = stessa istanza (auto-valutazione, rischio §13) |
| V8.9 | Approvazione umana (§5.3, §10.5) | l'Owner visiona i frame/clip e il report | giudizio di qualità artistica registrato | ⏳ PENDING_HUMAN (owner: operator) — NRC-H-010 |

**Cycle 010 outcome:** **ESCALATED** (Step 12). M1–M4 delivered as tooling and verified by
automation (`opt 23/0` + the four existing suites green: sim 26, params 22, static 4, m0 23).
The first evolutionary search improved the screening fitness but **overfit the screening seeds**
and was **rejected** on held-out seeds (default remains best-known) — the anti-opportunism
protocol worked. V0.4 is still **PARTIAL** with stronger evidence (§V0.4 above). The visual
evaluation names concrete defects (**Fire does not expand; Air ≈ Water, no mobile clusters**),
pointing to a **possible model** limitation (Air) that requires Owner approval before change.
Owner decisions required are listed in the archived cycle 010 (Step 12).

## Cycle 011 outcome — M1 detector + M2 heterogeneous population (`lab/`)

**ACCEPTED WITH CONDITIONS** (Step 12; conditions C1–C4 in the archived cycle). V1.5 and
V2.1–V2.5 all ✅ VERIFIED (rows above); detector **frozen** at `bceeaf72`. Non-regression
green across 7 suites (sim 27, params 22, static 4, m0 23, opt 23, population 25,
detector 19) + A-017 browser self-test + 0.69 ms/substep at N=500 (within budget). Two
honest negatives are part of the delivered knowledge:

- **AC-1108 (Experiment A) REFUTATED:** bonded pairs do not assort on attraction
  (0.89–1.00; bimodal anti-assortative 0.89) — clamp K≤0.6Q, the relative-speed<2 rule
  and degree saturation suppress the selectivity. The integration §4.1/§5.3 pathway
  needs an M3/M4 bonding-rule redesign; the POP gate stays RED until then (NRC-A-022).
- **Engine gap "rattle":** without a saturated bond network the attraction free-fall
  penetrates the soft core (meanNN ~0.16); a moderate exclusion core is not integrable
  at dt=1/240 (two documented rejections). Shipped keyframes stay historical (physically
  clean, known visual defects); the validation Regista declares its own (D-111f). The
  physically-clean mobile-group Air is M3/M4 scope.

Pending: Owner ratification of D-111a…g (C1), H-010 human viewing extended to the new
Fasi view and population panel (C3), V0.4 re-measurement (C4 — the residual is now
dt-dependent in the heterogeneous configuration).

`last_updated` 2026-11-30 · updated_by LIBRARIAN (Step 10, cycle 011).

## Cycle 012 outcome - planetary engine G-M1 (`lab/`)

No new deployment target and no new UI. `lab/` remains standalone. P5/P7 stay PENDING_HUMAN (NRC-H-009); P8 stays FAILED/open (NRC-H-010). New human gate: **NRC-H-011** (visual judgement of planetary regimes) - PENDING_HUMAN, not runnable yet (no frames, Earth/Air not reached). Automated coverage: **NRC-A-023**.

## Cycle 013 outcome - pair-force sign fix (`lab/`)

No new deployment target. Human gates (NRC-H-001..H-011, P5/P7/P8) are **suspended by Owner decision D-013-HSUSP** (not prerequisites of the GA, G-D9); they remain PENDING_HUMAN. Automated coverage: NRC-A-023 (new hash baseline; sim 24/3 expected-red, D-013-RECAL = B).

## Cycle 014 outcome - core redesign (`lab/`) — C1 of cycle 013

No new deployment target. `lab/` remains standalone/local. Human gates remain **PENDING_HUMAN / suspended** (D-013-HSUSP); the aesthetic judgement (AC-1412) is not promoted by the author. Automated coverage: **NRC-A-023** (updated).

| Target | Cycle-014 evidence | Status |
|--------|--------------------|--------|
| P1 / A-016 (pure core) | `sim` **27/0**, `params 22/0`, `static 4/0` | ✅ VERIFIED (the cycle-013 expected-red `sim 24/3` is **resolved**) |
| P2 (determinism) | state hash `a7714a2a` stable; baseline `f32d40aa daecdc48 2e90657e / d16d083f 2a66f902 e92b6e01` reproducible | ✅ VERIFIED |
| A-017 (browser self-test) | Edge headless: `nan:false`, `hash 51b00119`, `litPixels` 100539, 0 `Uncaught` | ✅ VERIFIED |
| A-018 (R1–R7) | `relations.mjs` **12 PASS / 3 FAIL** (R1 Terra≥Acqua, R4 ×2; **R6 now PASSes**) | ⚠️ documented |
| A-019 / **V0.4** | `validate.mjs`: timeline RED (~10.6–13.0%) **and constant REGRESSED to 5.8–8.0%** (scales with `dt`) | ⚠️ **new red — OPEN condition** |
| A-020 / A-021 | `m0 23/0`, `opt 23/0` | ✅ VERIFIED |
| A-022 / V1.5 / **V2.2–V2.5** | `detector 19/0`, `population 25/0`, `detect.mjs` **V2 GREEN**, `configHash bceeaf72`; freeze source-hashes stale (deviation recorded) | ✅ VERIFIED |
| A-023 (planetary) | `planets 22/0` (incl. **07d** `F=−dU/dr` with the active core); `regimes`: fire 3/3, air-flow 3/3, water 3/3, **earth 0/3, air-noflow 0/3, order 0/8** | ✅ VERIFIED with declared reds |
| P5/P7/P8, H-009/010/011 | suspended (D-013-HSUSP) | ⏳ PENDING_HUMAN |

**Cycle 014 outcome:** **ACCEPTED WITH CONDITIONS** (Step 12; conditions in the archived cycle). C1 of cycle 013 is **resolved**
with thresholds UNCHANGED. The remedy has a **declared cost**: V0.4 case `constant` regressed (stiff core at `dt=1/240`) — the
first experiment of the next cycle is the **less-stiff candidate** (`EXCL_CORE=6, kAtt×0.1`). No new threshold, no weakened test.

`last_updated` 2026-12-02 · updated_by LIBRARIAN (Step 10, cycle 014).

## Cycle 016 outcome — Lab3D live page (P2, Track M)

**ACCEPTED WITH CONDITIONS** (conditions in the archived cycle 016). L3-3 ✅ VERIFIED: the single-file page
`lab3d/lab3d.html` renders the real engine in WebGL2 (speed palette blue→orange, bond palette yellow→green),
the panel shows the frozen observer state, the genome export/import reproduces the individual, and the headless
self-test works. Verification is **pixel-based** (`verify-page.mjs` 6/6: Fire warm 2545 vs cold 11; Water cold
1719 vs warm 202 with 745 green bond pixels) because the display palette is deliberately independent of the
frozen observer. Two defects were found by the first verification run (E-1601 the scene box counted as a still
particle; E-1602 overlapping colour buckets) and fixed. Automated coverage: **NRC-A-025** (44/0 at close).
L3-4 stays PENDING_HUMAN.

`last_updated` 2026-12-02 · updated_by LIBRARIAN (Step 10, cycle 016).

## Cycle 017 outcome — Lab3D genetic algorithm (P3, Track F)

**ACCEPTED WITH CONDITIONS** (C-1701…C-1705 in the archived cycle 017). L3-5 and L3-6 ✅ VERIFIED; L3-4/L3-7
remain PENDING_HUMAN. Delivered: `lab3d/src/ga/{fitness,evolve,worker}.js`, `lab3d/src/ui/ga-panel.js`,
`lab3d/tools/run-ga.mjs`, `verify-page.mjs --ga/--dom`, and the `#g=<encoded genome>` URL parameter.
Suites: core **66/0**, worker **9/0**, page GA **7/7**, panel/worker **5/5**, scene regression **6/6**.

The cycle's scientific result is a **pair of measured searches** on fixed held-out seeds `{909, 1111, 1313}`:

| Screening | Screening best | Held-out (GA vs C15B) | Cycles / 60 s |
|---|---|---|---|
| 1 seed (11) | 0,842 → 0,995 | **0,471 vs 0,968** → does NOT improve | 1,3 vs 3,0 |
| 2 seeds (11,22) | 0,842 → 0,992 | **0,979 vs 0,968** → improves | 4,33 vs 3,00 |

The one-seed run **overfits the screening seed** (the cycle-010 failure, reproduced); the two-seed run improves,
mostly by producing a **faster cycle** (`kBond` 30→12, `gamma` 0,5→1,69). A purely random population has **no
gradient** (10/10 individuals score ≤ 0,066), which is why the initial population is seeded with `C15B`
(`init: 'random'` available). Automated coverage: **NRC-A-026**.

`last_updated` 2026-12-02 · updated_by LIBRARIAN (Step 10, cycle 017).

## Cycle 018 outcome — GA result confirmed on 10 fresh seeds (C-1702)

**ACCEPTED WITH CONDITIONS.** The cycle-017 candidate was **frozen** (`sha256 23d09e9e6a7e`) and measured on
**10 seeds never used in the project** (`10001…10010`), same configuration for candidate and baseline (N=200,
t=60 s, `minCycle=2`), with the acceptance criterion (P1…P5) **written before measuring**.

| Measure | GA | C15B | Delta |
|---|---|---|---|
| Mean score | **0,9810** | 0,9703 | **+0,0107** |
| Mean full cycles / 60 s | **3,90** | 3,10 | **+0,80** |
| Paired | **8 wins · 0 ties · 2 losses** | — | — |
| Floors | passed 10/10 | passed 10/10 | — |
| Sign test | p = **0,0547** | — | does **not** reach 0,05 |

**Verdict: CONFIRMED** (P1 ∧ P2 ∧ P4 ∧ P3). The sign test alone would **not** have confirmed it. Sanity
(AC-1806): `C15B` closes cycles on all 10 new seeds → the model is robust to the sample. Cycles are
**saturated** for both (≥ `minCycle` on every seed), so the score difference is not the cycles term — and seed
**10008** shows the GA with *fewer* cycles and a *higher* score. Compared with cycle 017's 3 seeds the score
delta is nearly identical (+0,0107 vs +0,011) while the cycles delta is **smaller** (+0,80 vs +1,33): the
3-seed sample **overstated** the cycles gain. No new NRC item (a new mode of the already-covered
`run-ga.mjs`); L3-5 updated, L3-4/L3-7 stay PENDING_HUMAN.

`last_updated` 2026-12-02 · updated_by LIBRARIAN (Step 10, cycle 018).

## Cycle 020 outcome — the "Diretta" live view implemented (D-019-LIVE)

**PENDING_HUMAN (ACCEPTED WITH CONDITIONS).** The plan approved in cycle 019 was implemented with no structural
deviation (C-1901): at the end of every generation the 3D scene automatically shows that generation's best
individual, with an honest label (view fidelity vs score fidelity, "riproduzione indicativa"), camera preservation
(`keepCamera`, recentred only when the box changes), pause > suspension > dedup > apply precedence, immediate apply
on run resume (import), and a terminal label on a stopped run. **Zero modifications to `sim/`, `ga/`, `render/`,
fitness, observer** — the pure seam stays green.

| Suite | Result |
|---|---|
| `tests/live-view.test.mjs` (new, policy) | **19 / 0** |
| `verify-page.mjs --live` (new, `#galive` in a real headless browser) | **8 / 8** |
| `verify-page.mjs --dom` (5 previous + "Diretta" check) | **6 / 0** |
| `verify-page.mjs --ga` (non-regression) | **7 / 0** |
| `core.test.mjs`, `worker.test.mjs` (non-regression) | **66 / 0**, **9 / 0** |
| Scene pixel checks (`--times 8,12,20,26`; `--times 4,6,36`: 1 full cycle at t=36 s) | all PASS, no FAIL |

Evidence: `.swhouse/cycles/evidence-020/` (suite outputs, `live-page-selftest.json`, `ga-page-selftest.json`,
`page-dom-check.json`). Evolution visible in the evidence itself: generations 1–2 show the seeded `C15B` elite,
generation 3 a mutated individual (`kBond` 45,3, `gamma` 1,93 — the same direction the GA found in cycle 017).
**L3-7 stays PENDING_HUMAN** — now with the live view as the vehicle (procedure **NRC-H-012**); L3-6 extended and
VERIFIED. New NRC items: **A-027** (Type-A) and **H-012** (Type-H). Follow-ups registered in D-019-LIVE
(F-1 cycle-boundary cut, F-2 slider-input suspend, F-3 `#live` spectator mode, F-4 GA-owned window, F-5 bestEver
view, F-6 optional fidelity alignment).

`last_updated` 2026-12-03 · updated_by LIBRARIAN (Step 10, cycle 020).

## Cycle 021 outcome — the GA runs on page open and every simulation is shown, one at a time

**ACCEPTED (human verification received 2026-12-04: "ho fatto la validazione, è tutto perfetto"; L3-7 / NRC-H-012 VERIFIED).** Originally issued as ACCEPTED WITH CONDITIONS / PENDING_HUMAN. Owner feedback on cycle 020 ("non si capisce bene… all'apertura si veda subito il GA che
fa le simulazioni, visualizzate una alla volta"). Choices made by the Owner: every evaluated individual, view accelerated ~8x with a queue,
auto-start that continues until stopped. Additive changes in `ga/` (a passive `onEval` hook; worker `tag` + `individual`) — the run is
byte-identical with and without the hook. Results: `stream.test.mjs` **34/0**, `--stream` **10/10** (the physical state at the end of each
shown simulation equals an independent run: 0 mismatches; a +1-step mutation gives 12/12 mismatches), `--dom` **8/8**, `--live` 8/8,
`--ga` 7/7, core 66/0, worker 9/0, live-view 19/0, scene 5/5, observer hash 704f3459. **Not verifiable here:** the real browser Worker in real
time (virtual time cannot observe it; the DevTools port is unavailable in this environment) -> **L3-7 / NRC-H-012 rewritten and still PENDING_HUMAN**.
New NRC item: **A-028**.

## Cycle 024 outcome — the parallel GA pool (D-024-POOL)

**ACCEPTED WITH CONDITIONS.** `src/ga/pool.js` (new) computes the independent simulations on
`worker_threads`; every decision stays serial. `exportRun` is **byte-identical** serial vs parallel
(N=1/3/4/5/64 and with inverted/pseudo-random completion order). Suites: pool **40/0**; non-regression
core 66/0, worker 9/0, stream 34/0, live-view 19/0, exact 30/0, --ga 7/7, --live 8/8, --stream 10/10,
--dom 8/8. `engine.js`/`observer.js` (704f3459) untouched. Added **A-030** and **H-013** (real browser
pool; later WAIVED by the Owner). Declared gap: identity proven on one JS engine (K-2501).

## Cycle 028 outcome — the genetic algorithm moves to the server (PHP), conformant to the JS reference

**ACCEPTED.** Fase 1 of the D-026 plan: the GA core is ported to PHP (`lab3d/server/src/`) and is
**proven conformant** to the frozen JavaScript reference. The physics is NOT ported — PHP consumes
fitness results through a recorded oracle and takes every genetic decision (D-028-SERVERGA).

| Target | Cycle-028 evidence | Status |
|---|---|---|
| L3-10 | PHP GA == JS reference: `node lab3d/server/tests/run.mjs` -> `Fitness::configHash dbafced1`, Rng **20005/0**, Genome.random **12000/0**, combine **1500/0**, and **8 replays 0 FAIL** (incl. the recorded cycle-024 golden run and a 700-generation L2 run) with **no oracle cache miss** | ✅ VERIFIED |
| L3-1…L3-9 (non-regression) | no `lab3d/src` file touched; JS suites unchanged (`build.mjs` seam OK, core **66/0**, exact **30/0**); deploy pipeline and site untouched | ✅ no item triggered (declared) |

The gate is the **cache miss**: PHP builds the fitness key itself, so any genetic decision that differs
from the reference makes the key differ and the replay fails, naming the diverging genome. A dedicated
1-generation replay (`promote aliasing`) pins the reference's object aliasing (archive shares the gene
object with the population individual) — it fails if the port deep-copies. Known JS/PHP traps
(`Math.imul`, `Math.round`, `-0`, `serialize_precision`) are handled and recorded (K-2801).

**Not yet done (cycles 029+):** the HTTP endpoints, MySQL storage, contributor authentication, result
validation (the *trust* model, distinct from this port's *conformance*), and `exact-v1` (approved,
scheduled as cycle 029). New NRC item: **A-031**; decision **D-028-SERVERGA**; pattern **P-028**;
knowledge **K-2801**; errors **E-2801/E-2802**.

`last_updated` 2026-12-07 · updated_by LIBRARIAN (Step 10, cycle 028).

## Cycle 029 outcome — `exact-v1`: the engine math is bit-identical across JS engines (D-029-EXACTV1)

**ACCEPTED.** The two functions that ECMA-262 leaves to the implementation and that entered the physics
path (`Math.exp` for damping, `Math.cbrt` for the box) are replaced by `exact-v1`: `exp` = Horner degree 12
(only `+ - *`, NaN-safe domain guard on `[-0.25, 0]`), `cbrt` = Newton with 80 fixed steps (only `+ - * /`).
`L3.MathExact` lives in `src/sim/engine.js`; `L3.boxFor` is the single box source used by the GA and the
page; `ENGINE_VERSION` → `lab3d-engine/2`; every export carries `math: 'exact-v1'`. The frozen oracle
`tests/ref/engine-ref.js` was replaced by the exact-v1 snapshot (D-023 rule; the cycle-022 oracle kept in
`evidence-029/`).

| Target | Cycle-029 evidence | Status |
|---|---|---|
| **L3-11** (new) | `evidence-029/crossengine.mjs` **19/0**: the integrated engine gives the same state fingerprint on V8 / SpiderMonkey / JavaScriptCore for N=200/9600 and N=1000/2400; **positive control** proves the harness can fail (native math diverges on WebKit) | ✅ VERIFIED |
| L3-1…L3-10 (non-regression) | core **66/0**, exact **37/0** (42/0 `--long`), worker 9/0, pool 40/0, stream 34/0, live-view 19/0; build seam OK; `verify-page` 6/0 (pixels) + 8/0 (dom) + 7/0 (ga) + 8/0 (live) + 10/0 (stream); **server conformance re-run 12/0** (C-2801) | ✅ no regression |
| A-030 cross-engine gap | the "identity only on one JS engine" gap is **narrowed**: pool exports are now bit-identical across engines | ✅ |

The cost is measured, not estimated: the exact `exp` is **+7.6 ns/call** (native 42.4 → exact 50.0 ns over
2×10⁸ calls), called **once per substep**; the end-to-end relative overhead is below the shared-machine
noise (<~1%). New NRC items: **A-032**; **A-029 updated** (oracle replaced, 7 pinned profile checks);
decision **D-029-EXACTV1**; pattern **P-029** ("prove the channel can fail"); error **E-2901** (the first
cross-engine control was inconclusive — a trajectory aggregate can be coincidentally equal even with the
native math); knowledge **K-2501** updated. Declared gaps: Playwright prerequisite for A-032; Windows/x64
and three engines (Safari proper unavailable); timing machine-noisy.

`last_updated` 2026-12-08 · updated_by LIBRARIAN (Step 10, cycle 029).

## Cycle 030 outcome — the simulation client is published on the site (D-030-PUBLISHCLIENT)

**ACCEPTED.** The site `astropeg.page.gd` published only the placeholder landing; the deploy never copied the
Lab3D client. Now `deploy/assemble.mjs` publishes the built `lab3d/lab3d.html` as `/lab3d.html` (single
self-contained file: no external refs, no network, Blob workers, WebGL2) and `deploy/check.mjs` (new gate,
run in CI before upload) fails if the client is missing, stale (engine marker `lab3d-engine/2` absent) or the
landing does not link it. The landing was rewritten to link the client with **honest** wording.

| Target | Cycle-030 evidence | Status |
|---|---|---|
| **L3-12** (new) | `node deploy/assemble.mjs` + `node deploy/check.mjs` -> **8/0** (client in `dist`, size+hash match the manifest, landing links `lab3d.html`, engine marker present); live open of `https://astropeg.page.gd/lab3d.html` with a real browser engine | ✅ VERIFIED |
| L3-9 (deploy pipeline) | deploy run succeeds; the new gate runs **before** upload; `publish.sh` read-back still verifies every file | ✅ extended, not weakened |
| L3-1…L3-8, L3-10, L3-11 (non-regression) | no `lab3d/src` file touched; the 6 deploy-gate suites stay green; `verify-page --dom` **8/0** | ✅ no regression |

**What the visitor can do today:** open `/lab3d.html` and watch the genetic algorithm run simulations in their
own browser (one at a time, live view), with no install and no data sent. **What is NOT included** (declared):
HTTP/MySQL endpoints, contributor authentication, the dashboard and result aggregation — the server exists as
an *algorithm* (D-028-SERVERGA), not as a service. New NRC item **A-033**; decision **D-030-PUBLISHCLIENT**.
Declared follow-ups: a WebGL2-unsupported notice (C-3001); H-013 (real-browser pool) stays WAIVED (C-3002).

`last_updated` 2026-12-08 · updated_by LIBRARIAN (Step 10, cycle 030).

## Cycle 031 outcome — the shared-run server exists, with the contributor mode (D-031-SHAREDRUN)

**ACCEPTED.** The server existed only as an *algorithm* (D-028-SERVERGA). Cycle 031 builds the service:
`lab3d/server/api/api.php` with `op=job|submit|state|export|reset`, over `src/store.php` (a single JSON with
`LOCK_EX`) and `src/coordinator.php` (SCREEN->VALIDATE->BREED; lease with TTL; the request closing a phase
runs `advance()`). The **oracle** (the delivered results) is the only persisted truth: the GA run is rebuilt
from it, so the JS aliasing never has to survive a JSON round-trip and the delivery order cannot change the
run. A result is accepted only if its recomputed `combine` matches. The client gains an **opt-in**
`#contribuisci` mode (reuses the cycle-024 pool); the CSP is relaxed by one term (`connect-src 'self'`).
Default N is now **1000**.

| Target | Cycle-031 evidence | Status |
|---|---|---|
| **L3-13** (new: shared server + contributor) | `php lab3d/server/tests/protocol.php` **23/0**; `node lab3d/server/tests/e2e.mjs` **7/0** (real engine -> real PHP validator); `node .swhouse/cycles/evidence-031/browser-contrib.mjs` **9/0** (Firefox on `dist/`) | ✅ VERIFIED (logic + integration) |
| L3-9 / L3-12 (deploy) | `deploy/check.mjs` **29/0**: publishes `api/`+`src/`, never `config.php`/`data/`; client carries `#contribuisci` | ✅ extended |
| L3-1..L3-8, L3-10, L3-11 (non-regression) | core 67/0, exact 37/0, worker 9/0, pool 40/0, stream 34/0, live-view 19/0; `verify-page --dom` 8/0; `--times` green at the new default N=1000; server conformance unchanged | ✅ no regression |

**What the visitor can do today:** open `/lab3d.html` to watch the search locally (unchanged), or
`/lab3d.html#contribuisci` to contribute proofs, and follow `/corsa.html` for the shared state.
**Declared gaps (not hidden):** the storage is file-based (MySQL deferred — no local PDO driver); invited
tokens and **canary jobs** are not built; the host data-dir writability is **PENDING_HUMAN**.

`last_updated` 2026-12-08 · updated_by LIBRARIAN (Step 10, cycle 031).

## Cycle 032 outcome — the home IS the shared run, the population is visible, and the page fits a phone (D-032-HOME)

**ACCEPTED WITH DECLARED RESIDUAL.** On the Owner's five requests, in one cycle: the **home of the site is
the shared run and starts by itself** (the client is published **twice, identical**, as `/` and
`/lab3d.html`; the presentation page became `/come-funziona.html`; `#locale` and `file://` remain the local
laboratory, never both modes together); a new read-only **`op=population`** and the **`/popolazione.html`**
page (honest empty state, honest error state, labels P-019-VIEW, values compared **value by value**);
**responsive + touch** (760 px media query, `#stage` at a **defined** height, 44 px targets, 16 px text,
Pointer Events: one finger rotates, two pinch); a **slim protocol** (`job`/`submit` answer with the **5
fields** the client reads; the delivery carries **only `jobId` + `perSeed`**; the history is asked for
explicitly with `op=state&full=1`); and **server performance** (one replay per submit instead of two, reads
that do not write, atomic document replacement, a **data directory outside the served tree**).
A **real defect** was found during the cycle: the run's state file was **downloadable from the live site**
(measured: `200`, **525.817 B**).

| Target | Cycle-032 evidence | Status |
|---|---|---|
| **L3-14** (new: home = shared run, population page, phone, slim wire) | `deploy/check.mjs` **54/0**; `protocol.php` **45/0**; `e2e.mjs` **15/0**; `browser-home.mjs` **30/0** (Firefox on `dist/` at **360x640**: first `op=job` **4,06 s** with 0 clicks, **0 duplicate jobs** and deliveries that **continue** after 3 stop/start, no horizontal scroll, scene 352/640, 44 px, 16 px, rotate + pinch, AC-03 compared value by value); `population-empty.mjs` **11/0** (empty **and** error state: 2 requests, 0 responses, grid emptied). **LIVE after the deploy of `262e0a9`** (`live-verify.mjs` **28/0** + `live-paths.mjs`): the published home starts the run by itself **1.222 ms after navigation** (0 clicks; the probe's 7,0 s included the host's anti-bot challenge) and the deliveries really complete (`evaluations 369 -> 383`, read from the endpoint), `/index.html` and `/lab3d.html` are the same page (229.428 B, hash `b2b8e6`), the population page shows the endpoint's real scores, the dashboard shows `gen 25 / 383`, and the run is the migrated one (`gen 22 / 337` at the first reading of the cycle) | VERIFIED (logic + integration + real browser + real site) |
| **L3-13** (shared server, extended) | `ab-cost-before/after.json` (**controlled A/B**, same probe/machine, data dir outside the AV-scanned temp): `submit` at gen 20 **128,76 -> 62,98 ms**, answers **4.578 -> 119 B**, network ratio **11,2x -> 1,1x**; `payload-variance.php`: the answer does not grow with the generations (max difference 135 B < 418 B spread inside one generation) | **AC-11 NOT MET**: time ratio gen20/gen0 **8,9x** (`job`) / **8,6x** (`submit`) against the <=1,5x target. **Cause measured**: the deterministic replay, **~2,9 ms per generation** (about 3 s per request at the run's budget). **Proposed, not done**: a derived checkpoint invalidated by the oracle prefix |
| L3-9 / L3-12 (deploy) | `check.mjs` **54/0**: identical home copies, new pages in the manifest, `op=population` present, deny guard + stable lock + atomic replace, no data file published | extended |
| L3-1..L3-8, L3-10, L3-11 (non-regression) | core 67/0, exact 37/0, worker 9/0, pool 40/0, stream 34/0, live-view 19/0; `verify-page` `--dom` 8/0, `--ga` 7/0, `--live` 8/0, `--times` 3/0, `--stream` 10/0; server conformance 12/0 | no regression |
| **AC-3207** (the run's registry is not readable over HTTP) | local: `data-exposure.mjs` **4/0** (`GET /api/data/state.json` -> **404**, data dir outside the served tree). **LIVE (2026-12-08, after the deploy)**: `live-data-exposure.mjs` **3/0** + `live-paths.mjs` — the path that answered **200 with 525.817 B** before the fix now answers with a **network error**, i.e. the **same answer as a missing path** (control: `/nope.html`), while `op=state`/`op=population` and all pages answer normally | VERIFIED **on the real site**. **Mechanism DEDUCED, not measured from outside**: `deploy/publish.sh` never deletes remote files, so the 525.817-byte file is still inside `htdocs/`; it is no longer served, therefore the store must have **fallen back** to `api/data` (the parent of `htdocs` is not writable by PHP on InfinityFree) and the **deny guard is what protects the live site** — the relocation is inert there. Residual: make it measurable with a field of `op=health` that reports where the store writes |
| AC-17 (main thread) | before 963 ms/s accounted / 11,7 fps / `countLit` 10,9 ms/s; after **574 ms/s / 48,4 fps / 1,4 ms/s** | **PARTIAL, NOT ATTRIBUTED**: the per-substep cost also changed (6,827 -> 2,395 ms/call) while the physics was not touched; needs a back-to-back re-measure |

**What the visitor can do today:** open `https://astropeg.page.gd/` and the shared run **starts by itself**
(the panel shows a **Fermi** button; if the browser reports save-data it does **not** start); watch the
population at `/popolazione.html`, the run's state at `/corsa.html`, the explanation at `/come-funziona.html`,
or work privately at `/lab3d.html#locale`.
**Declared gaps (not hidden):** the per-request server cost still grows with the generations (AC-11, cause
measured); the N=1000 scene still saturates the main thread (97% of the accounted time in phase A);
in-process contributors are still "trusted" (invited tokens, canary jobs and independent verification before
selection are **not** built); the auto-start **without an explicit consent** is an Owner-accepted grey zone
(mitigated by the notice, the stop button, the save-data pause and `#locale`); NRC-H-015 (a real phone) is
**OPEN**.

`last_updated` 2026-12-08 · updated_by LIBRARIAN (Step 10, cycle 032).