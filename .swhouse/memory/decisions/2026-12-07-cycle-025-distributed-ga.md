---
type: decision
id: D-025-DIST
cycle: 025
date: 2026-12-07
title: "Lab3D distribuito: GA in PHP+MySQL su hosting gratuito, client browser come calcolatore anonimo, registro in git come verita', automazioni GitHub"
status: accepted-with-conditions
---

# Contesto
Requisiti `req_integrazione_sito.md`: estendere il GA di Lab3D a un'architettura client-server (client = browser che esegue la
fisica; server = sito PHP+MySQL che GESTISCE il GA), per far girare la ricerca su piu' browser/PC/momenti salvandola in modo
incrementale; gestione via automazioni GitHub. Obiettivo: soluzione appetibile per stakeholder tecnici, per ESTENDERE la ricerca.
Ciclo di PIANO (nessun codice di prodotto). Chiude il piano D-022-SCALE tappa 2 (pool) e prepara i cicli 026-030.

# Fatti misurati (evidenza in `cycles/evidence-025/`)
- Un job (genoma, N, t, seme) costa 0,73 s (screening N=120 t=20) o 4,0 s (validazione N=200 t=40); richiesta ~240 B, risposta ~450 B.
- Il motore NON e' bit-identico fra motori JS: `Math.exp` 347/20000 e `Math.cbrt` 497/6000 differenze (Node/V8 14.6 vs Edge 158).
  Effetto sul job: con C15B 4/4 identici; con un gamma critico, punteggio/cicli/sequenza uguali ma velocita' medie divergenti
  (4e-15 a t=20 s, 4e-10 a t=40 s). Un risultato e' una MISURA, non una copia, finche' non si fissa il profilo matematico.
- Opzione `exact-v1` (exp = Horner grado 12, cbrt = Newton a passi fissi, solo + - * /): 0/20000 e 0/6000 differenze Node-Edge;
  6/6 job byte-identici; costo +5,8 ns su ~65.000 ns per passo (0,04%). Richiede nuovo `ENGINE_VERSION` e consenso dell'Owner.
- PHP 8.3.37: `round()` differisce da `Math.round` (0,49999999999999994 -> 1 vs 0); `json_decode` accetta `1e999` come INF e
  `json_encode` poi fallisce; `json_encode(1e25)` = "1.0e+25" (JS "1e+25"); `json_encode(-0.0)` = "-0" (JS "0").

# Decisione (piano)
- **Approccio A''** (registro-centrico, coordinatore pigro in PHP) + le 10 condizioni necessarie del Destroyer.
- Macchina a stati pigra (nessun cron): chi consegna l'ultimo job di una fase fa avanzare la generazione; riordino per indice di job.
- Client browser = solo fisica (pool del ciclo 024); NON contiene selezione/incrocio/mutazione.
- Registro append-only con catena di hash, pubblicato in git A OGNI generazione; ogni decisione deriva dal registro.
- Fiducia: all'inizio token su invito; arbitro = ricalcolo in CI Node; audit condizionato al rango; validazione rigida; lease con tetti.
- Pubblicazione: il sito invia un evento in USCITA a GitHub (CI non puo' chiamare il sito: controllo JS); dashboard su Pages; DOI Zenodo.

# Condizioni
C-2501 credenziale da ruotare prima del repo pubblico; C-2502 Fase 0 (cross-motore su Chromium/Firefox/WebKit + exact-v1) PRIMA
di ogni codice di prodotto; C-2503 sonda del sito reale (PENDING_HUMAN); C-2504 condizioni del Destroyer; C-2505 conformance
JS<->PHP con vettori fuzz; C-2506 zona grigia ToS accettata e ripristino testato; C-2507 nessun segreto nel repo; C-2508 i video
restano fuori, il registro conserva genoma+cfg+seme+hash.

# Alternative scartate
B (server sottile + coordinatore eletto nel browser): contraddice il requisito, punto di fallimento umano. C (GA in GitHub
Actions, sito come DB): nessun canale CI->sito. D (GA PHP sincrono in una richiesta): limiti di esecuzione e divieto ToS.
Steady-state asincrono (Explorer Alt.4): cambio di algoritmo, fuori scope.

# Cross-references
D-022-SCALE (piano), D-023-EXACT (oracolo congelato, classe O), D-024-POOL e P-024-TRANSPORT (job per-seed, riordino per indice),
`patterns/server-snapshot-client-render` (precedente "autorita' sul server"), ADR cycle-004 (sitio Node storico).
Documento: `docs/lab3d/architettura-server.md`. Evidenza: `cycles/evidence-025/`. Errore: `errors/2026-12-07-cycle-025-...`.
