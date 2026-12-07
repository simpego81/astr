---
cycle: 027
status: open
opened: 2026-12-07
track: "M - Standard (1,2,3,5,7,8,9,10,11,12). Explorer/Destroyer omessi e dichiarati: spazio noto dal ciclo 026, superficie avversariale bassa (repo pubblico ma nessun segreto, nessun servizio esposto in questo ciclo)."
problem: >
  Fase 0 del piano (D-026-DEPLOYONLY): (a) mettere il progetto in un repository GitHub PUBBLICO; (b) realizzare la pipeline
  di deploy "GitHub solo deploy" (push su main -> build + test + FTPS + rilettura di controllo), senza che alcun workflow
  entri nel GA; (c) eseguire le misure di Fase 0 possibili in locale (divergenza cross-motore su altri motori JS).
---

# Ciclo 027 - Fase 0: repository pubblico + pipeline di deploy (GitHub solo deploy)

## Step 1 - Coordinator

[COORDINATOR]: **Track M.** Deliverable: repository pubblico con il progetto; `.github/workflows/deploy.yml` (solo deploy) + `deploy/`; misure cross-motore locali se tecnicamente possibili. Nessuna modifica al GA (`lab3d/src`).
**Scope IN:** creazione repo e primo push; pipeline di deploy e i suoi file di configurazione/documentazione; misura cross-motore (Firefox/WebKit) tentata in locale. **Scope OUT:** l'app PHP/MySQL (cicli 028-029), i video, ogni modifica a `lab3d/src`, `src/`, `site/`.
**Complexity: Medium.** **NRC/H:** nessun modulo NRC toccato (solo `.github/`, `deploy/`, `.swhouse/`, `docs/`): nessun item NRC innescato (dichiarato con evidenza).
**Decisioni Owner recepite (2026-12-07):** la credenziale dell'host **non** viene ruotata (C-2601 emendata: resta fuori dal repository e va nei Secrets di deploy); la verifica umana H-013 del ciclo 024 e' **chiusa per rinuncia** (WAIVED, non VERIFIED).

## Step 2 - Product Owner

[PRODUCT OWNER]: **Confidence: High.** **Value:** pubblicare una nuova versione dell'app e' un `push`; altri stakeholder possono leggere codice e documentazione. **AC:** AC-2608 (deploy automatico con rilettura di controllo), AC-2609 (GitHub fuori dal GA: nessun workflow esegue il GA), AC-2610/AC-2611 (export locale rigiocabile), AC-2612 (nessuna regressione), e "nessun segreto nel repository" (verificato da una scansione). **UX:** nessun input nuovo in questo ciclo. **Out of scope:** tutto cio' che e' l'app (cicli 028+).

## Step 3 - Architect

[ARCHITECT]: **Confidence: High.**
**Pipeline (solo deploy):** `on: push [main]` e `on: release` -> checkout; setup Node; `node lab3d/tools/build.mjs` (costruisce la pagina, gate di purezza); esegue le suite Node come **controllo di qualita' del deploy** (non arbitro del GA); prepara la cartella da pubblicare; **carica via FTPS con `curl`** (nessuna azione di terze parti da fidare); **rilegge i file dal sito e confronta gli SHA-256** col manifest di build. I segreti (`FTP_SERVER`, `FTP_USER`, `FTP_PASS`, `FTP_PATH`) sono passati solo via `env:` e mai interpolati nella riga di comando.
**Cosa si pubblica (oggi):** una **pagina di atterraggio** in `deploy/htdocs/` che descrive il progetto e rimanda al client quando ci sara' (cicli 028+). Non si pubblica il tool di ricerca finche' l'Owner non lo decide.
**Perche' `curl` e non un'azione:** meno superficie di fiducia (niente action di terze parti da pinnare), e `curl` supporta FTPS ed e' presente sui runner.
**Nessun workflow tocca il GA:** il file e' `deploy.yml` e non esiste alcun workflow che assegni job o validi risultati (AC-2609).

## Step 5 - Critic

[CRITIC]: **(run: inline, dichiarato.)**
- **Repo pubblico + privacy (Medium).** Il repository conterra' `.swhouse/instance.yaml` (nome macchina e account operatore) e i metadati di commit con l'email di lavoro. **Mitigazione:** l'email dell'autore dei commit va impostata su quella `noreply` di GitHub (repo-locale, reversibile); i dati di macchina restano ma sono generici. **Segnalato all'Owner** nel resoconto.
- **Segreti (High se sbagliato).** `req_integrazione_sito.md` contiene la credenziale: **escluso da git** e **verificato** con una scansione prima del commit. Le pipeline leggeranno la credenziale solo dai Secrets.
- **Deploy che rompe il sito (Medium).** Un deploy parziale lascia il sito incoerente. **Mitigazione:** caricamento file per file e **rilettura con hash**; tetti minimi; il primo run fallisce in modo esplicito se i Secrets mancano (non pubblica nulla a meta').
- **`curl` FTPS (Low).** Verificare che i runner supportino FTPS: in caso negativo, usare `lftp` (installabile) — documentato nel README del deploy.
- **Misura cross-motore non fattibile (Medium).** Il pacchetto Playwright non e' installato e `npx` e' bloccato dalle policy di PowerShell. **Mitigazione:** tentare `npm.cmd`/`node`; se non riesce, **dichiarare** che la misura resta da fare (non inventarla) e proporre il modo (installare Firefox/Playwright).

## Step 7 - Builder

[BUILDER]: **(run: inline, dichiarato.)** Esecuzione descritta nel resoconto Self-Test (file creati, repo, push).

## Step 8 - Optimizer

[OPTIMIZER]: **(run: inline, dichiarato.)**

## Step 9 - Scientist

[SCIENTIST]: **(run: inline, dichiarato.)**

## Step 10 - Librarian

[LIBRARIAN]: 

## Step 11 - Evolution Master

[EVOLUTION MASTER]: 

## Step 12 - Arbiter

[ARBITER]: 
