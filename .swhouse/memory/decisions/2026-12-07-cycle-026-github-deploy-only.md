---
type: decision
id: D-026-DEPLOYONLY
cycle: 026
date: 2026-12-07
title: "GitHub solo come pipeline di deploy; il GA resta interamente nel server PHP+MySQL e nei browser (modello di fiducia su invito)"
status: accepted-with-conditions
amends: D-025-DIST (cycle 025) — cambia il ruolo di GitHub e il modello di fiducia; la parte misurata resta valida
---

# Contesto
Correzione del requisito da parte dell'Owner: GitHub serve **solo** per i deploy automatici (a ogni push su `main` e a ogni
release) e **non deve entrare nel merito del GA**. Il piano del ciclo 025 usava GitHub come arbitro (CI), come registro
durevole (branch `data`), come dashboard (Pages) e come canale di pubblicazione (evento in uscita dal sito): tutto rimosso.

# Decisione
- **Ruoli netti:** server PHP+MySQL = autorita' del GA (job, lease, validazione, avanzamento, stato); browser = calcolatore
  (solo fisica, pool del ciclo 024); **GitHub = deploy** (build + test di codice + FTPS + rilettura di controllo).
- **Nessun workflow tocca il GA; nessun dato nel repository; l'app non chiama le API di GitHub** (AC-2609, verificabile).
- **Fiducia senza arbitro esterno:** contributori **su invito** (token emesso dall'Owner); validazione di coerenza in PHP
  (finiti, intervalli, lunghezze, `-0`, allowlist, `combine` ricalcolato); **canarini nel database** (non nel repository);
  **conferma locale del campione** sulla macchina dell'Owner (`run-ga.mjs --confirm`, ciclo 018).
- **Durabilita' senza git:** la verita' e' il database; export periodico scaricato dall'Owner, importabile dallo strumento
  Node esistente; app portabile (nessun codice specifico dell'host fuori da `deploy/`).
- **Deploy sicuro:** `data/`, `config.php` e le migrazioni a runtime esclusi dal sync; FTPS; azioni pinnate a SHA.

# Cosa resta dal ciclo 025 (misurato, invariato)
Costo del job 0,73/4,0 s; divergenza cross-motore `Math.exp` 1,7% e `Math.cbrt` 8,3%; **opzione `exact-v1`** con 0 differenze
Node-Edge e 6/6 job byte-identici (+0,04%); trappole di PHP (`round`, INF, `-0`, rappresentazione dei float).

# Limite dichiarato (importante)
Con il modello su invito un membro con token valido **potrebbe inquinare la selezione** prima della conferma del campione:
accettato consapevolmente (contributori noti e pochi, campione confermato localmente, nessun incentivo). **L'apertura al
pubblico e' vietata** finche' non esiste un arbitro indipendente, che l'Owner ha escluso da GitHub.

# Condizioni
C-2601 credenziale da ruotare; C-2602 Fase 0 (cross-motore su Chromium/Firefox/WebKit + decisione su `exact-v1`) prima di
ogni codice di prodotto; C-2603 conformance JS<->PHP; C-2604 modello su invito (niente apertura pubblica); C-2605 export
verificato importabile; C-2606 deploy che non tocca i dati; C-2607 video fuori, registro completo; C-2608 verifica umana
aperta del ciclo 024 (NRC-H-013).

# Cross-references
D-025-DIST (emendato), D-022-SCALE, D-023-EXACT, D-024-POOL, P-024-TRANSPORT, P-025-PLANES (rivisto: senza il piano di
pubblicazione su git, resta il principio "il piano dinamico e' sacrificabile -> export"). Documento: `docs/lab3d/architettura-server.md`.
