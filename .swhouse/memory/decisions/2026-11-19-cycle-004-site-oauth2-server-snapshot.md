---
type: decision
record: ADR-style
instance: astr
cycle: 004
date: 2026-11-19
title: "Sito astr — OAuth2 + snapshot natale calcolato dal server, renderizzato dal client"
status: deferred (cycle 004 outcome DEFERRED at Step 12; decisions stand)
owner: ARCHITECT (Step 3), Explorer/Critic/Destroyer (Steps 4-6), recorded by LIBRARIAN (Step 10)
deciders: operatore (D1-D4), ARCHITECT (proposta B), EXPLORER (sfida), CRITIC, DESTROYER
supersedes: ADR D-008 (cycle 001 — vincolo file singolo) PER IL NUOVO DELIVERABLE; realizza D-001 (scorporo dell'efemeride)
---

# ADR — Sito astr (ciclo 004)

**Contesto.** Dopo tre cicli il PoC `transiti.html` è un file singolo offline validato. L'operatore ha chiesto di
evolverlo in un **sito** con login **OAuth2**, carta natale gratuita a **pieno schermo**, animazioni più visibili
(specie negli **archi**), **niente transiti** nel free, **icone** sulle cuspidi delle case e un **algoritmo di colore**
che leghi i pianeti in aspetto. Decisioni operatore: **D1 = Google (pluggable) · D2 = SQLite server-side ·
D3 = server Node locale verificabile (produzione PENDING_HUMAN) · D4 = pittogrammi SVG inline**.

## Decisioni

### D-101 — Autorità di calcolo sul server; il client **renderizza soltanto** (Approccio B)
Il server calcola la carta natale caricando gli **stessi file puri** del PoC (stesso `ORDER` del test harness) e serve
uno **snapshot immutabile JSON**. Il browser **non** riceve il vendor (`astronomy-engine`, 116 KB) **né** il motore:
carica solo `data/format/timeres/fx` (+ i moduli del sito).
**Perché.** Realizza finalmente il **seam D-001** («l'efemeride deve poter essere scorporata»): una sola copia del
motore ⇒ AC-201 *by construction*; peso client **80,8 KiB** invece di ~241 KB ⇒ AC-216; superficie d'attacco del
browser ridotta. L'Explorer ha proposto la variante (Step 4) che **sfidava** la prima raccomandazione dell'Architect
(calcolo client, approccio A), e il Critic l'ha promossa. Il loader Node del core esisteva già nei test: costo server
nullo.

### D-102 — Migrazione del vincolo file-singolo: **supersede esplicito**, non drift
`transiti.html` e `src/` **non vengono toccati**; il sito è un **deliverable nuovo** con la propria CSP stretta
(`script-src 'self'`, **zero script inline**). La D-008 del ciclo 001 resta valida **per il PoC**; per il sito la
forma cambia (multi-file servito da un server), e questo è registrato come supersede della D-008 *limitato al nuovo
deliverable*.

### D-103 — Auth: OAuth2 Authorization Code + PKCE (S256), sessione server-side
Google verificato via **JWKS/RS256** (firma, `iss`, `aud`, `exp`, `nonce`); `state` monouso legato a un cookie
pre-auth firmato; cookie di sessione **opaco** (256 bit) con riga su SQLite; provider **demo** locale (HS256) attivo
**solo** con `DEMO_AUTH=1` e **rifiutato in produzione**; mutazioni protette da `Origin` + `X-Requested-With`.

### D-104 — Storage: `node:sqlite` (WAL), una carta per utente
Solo moduli built-in di Node 26; prepared statements; nessun dato oltre account (email/nome) + dati di nascita;
cancellazione account immediata (GDPR). Una carta per utente = nessuno stato inconsistente.

### D-105 — Icone delle case **disegnate** (SVG inline), mai glifi emoji
12 pittogrammi stroke-only (D4), coerenti con il vincolo anti-emoji del ciclo 001 (D-004).

### D-106 — Algoritmo colori-per-aspetto (con un limite **misurato**, non aggirato)
Cluster **concordanti** (congiunzione/sestile/trigono, transitivo) = **stessa tinta**, distinta per luminosità;
separazione **tesi ≥ 60°**, **non collegati ≥ 25°**. Il limite “60° per tutte le coppie” è **impossibile** con > 6
cluster (360/60 = 6 slot) e i grafici natali ne hanno fino a 10: la regola è stata **raffinata con prova** durante il
Self-Test (vedi errore E2), non aggirata. Luminosità **clampata** finché il contrasto WCAG ≥ 4,5:1 sul fondo scuro;
archi armonici = sfumatura, tesi = rottura netta.

## Conseguenze

- **Positive:** una sola verità numerica; client leggero e robusto; il tier a pagamento futuro sarà un secondo
  endpoint server-side (i transiti), senza toccare l'architettura; il PoC può restare congelato come riferimento.
- **Costo:** il server è autorità di calcolo **e** di auth/dati (disponibilità); ~120 righe di geometria duplicate
  dalla vista del PoC (accettato per non spedire i renderer di transiti).
- **Rischio residuo:** la configurazione di produzione (segreti/credenziali Google) è umana → PENDING_HUMAN.

## Alternative scartate (una riga)

| Alternativa | Motivo |
|---|---|
| BaaS gestito (Supabase/Firebase) | D3: non verificabile qui; lock-in; DPA per i dati natali |
| Client-only con OAuth PKCE nel browser, dati in `localStorage` | Contraddice D2 (storage server) e il GDPR (cancellazione) |
| Server-rendered SVG completo | Perde interattività/colore client; duplica il renderer in Node senza guadagno netto |
| Microservizi auth/chart subito | YAGNI; complessità e NRC raddoppiati |

## Evidenza

- Suite: `natal` **46/0**, `site` **70/0**, PoC `core/ephemeris/static` **36/6/9** (non toccato).
- Browser (Edge 157 headless): carta renderizzata, `scrollOk`, min font 13,1–13,6 px, archi animati, reduced-motion
  conforme, 0 errori di console; screenshot 1280×720 e 505×640.
- Peso client **80,8 KiB** (AC-216 ≤ 150). Contrasto colori minimo **4,75:1**.
- Difetti reali trovati e corretti dal Self-Test: E1–E6 (`memory/errors/2026-11-19-cycle-004-site-defects.md`).

## Cross-references

- Pattern: `memory/patterns/server-snapshot-client-render.md`
- Realizza: ADR ciclo 001 D-001 (seam C2); registra il supersede di D-008 per il nuovo deliverable
- Estende: ADR ciclo 002 (UI scura a glifi) come base della vista natale
- Errore: `memory/errors/2026-11-19-cycle-004-site-defects.md`
- Evidenza completa: `.swhouse/cycles/archive/cycle-004.md`