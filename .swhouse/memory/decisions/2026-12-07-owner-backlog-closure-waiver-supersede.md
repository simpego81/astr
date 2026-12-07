---
type: decision
id: D-BACKLOG-2026-12-07
cycle: "n/a (governance action on the existing record; no new cycle opened)"
date: 2026-12-07
title: "Chiusura del backlog: waiver dell'Owner sui cicli DEFERRED, regolarizzazione del 003, SUPERSEDED sulle escalation V0.4/Aria"
status: accepted
---

# Contesto

Dopo 28 cicli il registro conteneva **8 cicli non terminali** (contati come `deferred: 6` +
`escalated: 2` in `metrics/summary.yaml`): 001, 004, 005, 006, 008 (DEFERRED), 003 (header
`status: open` per un difetto di registro, benché lo Step 12 avesse già emesso `ACCEPTED`), e
009/010 (ESCALATED). L'Owner ha ordinato in sessione 2026-12-07: **"concludere i cicli pendenti"**.

Nessun ciclo era aperto (`cycles/current.md` assente). Un archivio con cicli non terminali è un
debito di governance: le condizioni di riapertura restavano "aperte" all'infinito e il conteggio
`deferred/escalated` non rifletteva più lo stato reale del progetto.

# Decisione

Su scelta esplicita dell'Owner:

1. **Cicli 001, 004, 005, 006, 008 — ACCEPTED BY OWNER WAIVER.** Trattati con
   `protocols/operational-cycle.md` § *PENDING_HUMAN resolution*, adattato: l'Owner (unica autorità
   umana dell'istanza) **accetta il rischio dichiarato** al posto di una verifica interattiva.
   Precedente: ciclo 024 (`accepted-by-owner-waiver`); NRC-H-013 già esonerato dall'Owner il
   2026-12-07. Le voci `PENDING_HUMAN` restano **dichiarate e non verificate** (non si registra un
   falso `VERIFIED`, Art. 5/16): sono marcate *waived* nell'NRC e nella matrice.
2. **Ciclo 003 — regolarizzazione.** Il front-matter era `status: open` sebbene lo Step 12 avesse
   emesso `ACCEPTED`. Corretto a `status: closed` / `decision: ACCEPTED`, senza modificare il
   contenuto.
3. **Cicli 009 e 010 — SUPERSEDED.** L'artefatto `lab/` (particle elements) su cui vertevano le due
   escalation è stato sostituito dalla linea `lab3d/` (cicli 015-028). Le domande aperte (V0.4 /
   significato del "2%", modello Aria, giudizio estetico) sono conservate come **debito tecnico
   documentato** in memoria e non sono condizioni bloccanti di `lab3d/`.

# Esito per ciclo

| Ciclo | Prima | Dopo | Coperto da |
|---|---|---|---|
| 001 transiti.html | DEFERRED | accepted-by-owner-waiver | AC-02, AC-47/51/39, AC-01/58, AC-19, AC-57, AC-54 |
| 003 particelle | `status: open` | ACCEPTED | solo registro (già ACCEPTED nel corpo) |
| 004 sito/OAuth | DEFERRED | accepted-by-owner-waiver | Google reale (H-007), interazioni/browser/360 (H-008) |
| 005 ruota natale | DEFERRED | accepted-by-owner-waiver | interazioni/browser/360 (H-008 esteso) |
| 006 Particle Elements | DEFERRED | accepted-by-owner-waiver | P5/P7 (H-009); P8 già FAILED (2026-11-29) |
| 008 convergenza M0-M2 | DEFERRED | accepted-by-owner-waiver | condizione di riesame accettata come parziale |
| 009 gate V0.4 | ESCALATED | SUPERSEDED | `lab/` -> `lab3d/` |
| 010 V0.4 + Aria | ESCALATED | SUPERSEDED | `lab/` -> `lab3d/` |

Ogni ciclo archivato porta ora un blocco `## Owner Resolution — 2026-12-07` con l'elenco esatto dei
target coperti.

# Cosa resta aperto (onestà, Art. 5/6)

- Le voci `NRC-H-001 .. H-011` (transiti/sito/lab) restano **non verificate**: la decisione le
  *accetta come rischio*, non le *risolve*. Sono annotate come *waived*.
- **Nuova possibilità non sfruttata in questa chiusura:** Playwright + Firefox/WebKit/Chromium sono
  installati (ciclo 027/028), quindi molte voci (Firefox, interazioni, 360px) sarebbero **oggi
  ri-verificabili in automatico**. L'Owner ha scelto il waiver; la ri-verifica resta un'opzione
  futura, non un obbligo.
- V0.4 (residuo energetico) e il modello Aria restano debiti tecnici tracciati
  (`E-904`, `E-1002`, matrice V0.4/V8.x), non chiusi.

# Invarianti rispettati

- Nessun contenuto di un ciclo è stato riscritto retroattivamente; le decisioni originali
  (DEFERRED/ESCALATED) restano leggibili nel corpo.
- Nessun `VERIFIED` fabbricato; `total_cycles` invariato (28): le chiusure modificano lo *stato*
  dei cicli esistenti, non ne aprono di nuovi.
- `metrics/summary.yaml` aggiornato: `decided: 25`, `deferred: 0`, `escalated: 0`, `superseded: 3`.

# Cross-references

- `docs/lab3d/stato.md` (linea che sostituisce `lab/`); `docs/particle-elements/stato-attuale.md`.
- `memory/errors/2026-11-30-cycle-009-integrator-energy-residual.md`,
  `memory/errors/2026-11-30-cycle-010-screening-overfit-and-v04-residual.md`.
- `memory/validation/non_regression_checklist.md` (H-001..H-011, nota di chiusura backlog);
  `memory/validation/validation_matrix.md`.
- Protocollo: `software-house-ai/protocols/operational-cycle.md` (§ *PENDING_HUMAN resolution*).
