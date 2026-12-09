---
type: decision
id: D-012-EXEC
date: 2026-11-30
cycle: outside cycle (first applied in cycle 012)
title: "Derogation: all cycle steps in a single session (instance `astr` only)"
status: active — Owner order; Article 11 conditions open (see below)
ordered_by: Owner (U422756), in session
---

# D-012-EXEC — Esecuzione di un ciclo in sessione unica

## Decisione

Su questa istanza (`astr`) tutti gli step di un ciclo si eseguono **nella stessa sessione**, invece di
"uno step per sessione" (`software-house-ai/protocols/session.md`, `operational-cycle.md`, decisione
framework `2026-07-25-agent-execution-model`). La deroga vale **solo per `astr`**: il clone
`software-house-ai/` (ignorato da git, upstream) **non è stato modificato**.

File cambiati: `AGENTS.md` (sezione "Operating model"), `.opencode/command/open-cycle.md` (passo 5: non
terminare la sessione dopo lo Step 1). Tutto il resto del protocollo è invariato: tutti gli step della
track, formato degli output, prefissi di ruolo, checklist di chiusura, Art. 20 e Art. 25.

## Giustificazione (Art. 11.1)

Ordine dell'Owner. Il modello time-sliced costa una sessione per step (12 per la Track F) senza che il
file di stato impedisca la perdita di contesto di lavoro tra uno step e l'altro; per un programma lungo
come GEN_ALGO (G-M1…G-M5) il frazionamento rallenta senza aggiungere evidenza.

## Simulazione d'impatto (Art. 11.2) — dalle evidenze esistenti

Il ciclo 001 ha già girato Steps 1–10 in una sola sessione via subagent. Il suo Step 11
(`cycles/archive/cycle-001.md`, "Execution model violated…") ha registrato:
- **perso:** indipendenza avversaria. Critic e Destroyer ricevono per costruzione il testo completo dei
  predecessori; i confini di sessione non proteggono più dalla contaminazione di contesto;
- **guadagnato:** ogni step si appoggia con precisione sul precedente (tabelle di risposta del Builder).
Rischio ulteriore specifico di questa istanza: tutti i ruoli usano lo stesso modello
(`agw/claude-sonnet-5-5`); il ciclo 012 deve criticare un rapporto (G-M0) scritto dalla stessa istanza.

## Mitigazioni adottate (non requisiti nuovi)

1. `cycles/current.md` scritto per intero **prima** di ogni step successivo (stato nel file, non nella chat).
2. Gli Step 4, 5, 6, 9 dichiarano se sono stati eseguiti come **subagent** (contesto fresco) o **inline**.
   I subagent sono *raccomandati* per Critic/Destroyer/Scientist, non obbligatori.
3. La nota di diversità cognitiva dello Step 1 va risposta con evidenza (cosa ha aggiunto ciascuno step).
4. Condizioni di arresto anticipato: escalation all'Owner, `PENDING_HUMAN` bloccante, Arbiter senza
   evidenza, interruzione dell'Owner.

## Verifica sperimentale e approvazione (Art. 11.3–11.4) — APERTE, non soddisfatte

- **Non c'è ancora verifica sperimentale** della deroga: le sole evidenze sono quelle del ciclo 001.
  Il ciclo 012 è il primo test: lo **Step 11 (Evolution Master)** deve valutare se gli Step 5 e 6 hanno
  trovato difetti che lo Step 3 non aveva già dichiarato, e confrontare con la media storica dei cicli.
- **Approvazione dell'Arbiter: non data.** La deroga nasce da un ordine dell'Owner, non da una
  decisione dell'Arbiter; non dichiaro un'approvazione che non esiste. L'Arbiter del ciclo 012
  (Step 12) deve esprimersi sulla deroga ed eventualmente proporne la revoca.
- **Criterio di revoca proposto (da ratificare, non fissato qui):** se lo Step 11 di un ciclo registra
  che Step 5/6 non hanno aggiunto informazione rispetto agli step precedenti, la deroga torna in
  discussione davanti all'Owner.

## Cose che questa deroga NON cambia

- Un ciclo con `PENDING_HUMAN` o age-5 NRC non triggerato-risolto resta DEFERRED / ACCEPTED WITH
  CONDITIONS secondo il protocollo (vedi Step 1 del ciclo 012): lavorare in una sola sessione non
  rimuove quel vincolo.
- Il framework upstream continua a prescrivere il modello time-sliced: se `software-house-ai/` viene
  aggiornato, `protocols/session.md` tornerà a contraddire `AGENTS.md`; in tal caso prevale `AGENTS.md`
  (dichiarato nel file).

## Verifica programmata (ciclo 033, regola R-004) — registrata, non ancora eseguita

- **Ciclo target: 034** (traccia qualsiasi: la nota di diversità cognitiva si applica in tutte le tracce).
- Criterio keep: due cicli consecutivi (034 e 035) con nota di diversità risposta CON EVIDENZA e almeno un
  difetto trovato da Step 5/9 assente dai rischi dello Step 3. Supporto meccanico: finding Critic severity
  ≥ Medium sopravvissuti alla decisione finale e assenti dalla sezione rischi dello Step 3.
- Stato di questa verifica: `.swhouse/rules.md` § "Deroghe attive e scadenze" (riga D-012-EXEC).
- Alla verifica: esito qui (status + sezione Verifica), nella tabella di `rules.md` e in `metrics/summary.yaml`.
