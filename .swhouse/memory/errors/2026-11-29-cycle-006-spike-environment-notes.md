---
type: error
instance: astr
cycle: 006
date: 2026-11-29
severity: low (strumenti/spike; nessun artefatto di prodotto toccato)
occurred_at: 2026-11-29 (sessione di planning del ciclo 006)
logged_at: 2026-11-29
status: logged (Step 10 completerà root cause / lesson)
---

# Cycle 006 — note di fallimento emerse durante gli spike

Voce unica per l'intera sessione (Art. 23). Ogni riga: tentativo → osservato → causa (nota o ipotesi).

| # | Tentativo | Osservato | Causa / stato |
|---|-----------|-----------|---------------|
| 1 | Lanciare `.\run-dump.ps1` e `npm view` da PowerShell | `PSSecurityException … esecuzione di script disabilitata` (anche `npm.ps1`) | ExecutionPolicy della macchina. Workaround verificato: `powershell -NoProfile -ExecutionPolicy Bypass -File x.ps1`; per npm `cmd /c "npm …"`. **Lezione:** ogni runbook che usa `.ps1` deve citare il flag. |
| 2 | `spike-feasibility.mjs` Q5 con intestazione "Earth-like state" | Lo stato dopo 720 step (6 s) è in realtà **Fuoco** → `bonds 0`, costo per step senza legami | Intestazione errata, non il calcolo. **Corretto da `spike-followup.mjs` F1** (stato a t=26 s, con ~1400 legami). Citare solo F1. |
| 3 | `spike-feasibility.mjs` Q6 "WITHOUT clamps" | `outsideDomain=500` | Nello spike i confini erano dentro il blocco `if (clamp)`: la riga mescola *limitatori di v/a* e *confini*. Mostra solo che senza regola di bordo le particelle si perdono; **non** dimostra se l'integratore esploderebbe. Non usarla come prova di stabilità. |
| 4 | G3 (fronte di rottura propagante vs simultaneo) | Larghezza t90−t10 = 8.47 s (uniforme) vs 8.53 s (eterogeneo) | Metrica dominata dal churn stazionario post-burst: **G3 inconcludente**. La propagazione NON è dimostrata. |
| 5 | `modtest.html` (moduli ES su `file://`) | "module-external / module-inline-import: NOT RUN" anche con `--allow-file-access-from-files` | Anomalia **non spiegata** (probabile race tra `--dump-dom` e il `textContent +=` dei moduli differiti). **Sostituito da `modtest2.html`** (ogni modulo si auto-riporta): senza flag i moduli esterni/import NON girano, con flag sì. Conclusione di design invariata. |
| 6 | Export frame→sink con `run-real-time.ps1` | arriva 1 frame su 30–60; il resto no | `--dump-dom` senza `--virtual-time-budget` cattura il DOM al `load` e uccide il lavoro asincrono. Ho cambiato **due** cose insieme (da `toBlob` a `toDataURL`, da real-time a virtual-time): è dimostrato necessario solo il virtual-time; `toBlob` sotto virtual-time **non è stato riprovato**. |
| 7 | `render-bench.html` con GPU abilitata | N=500: sprite p50 36 ms ma media 336 ms, p95 1306 ms, max 2266 ms; N=1000: nessun output (timeout) | Ipotesi non verificata: adattatore grafico virtuale (`MirrorOp`) + `getImageData` sincrono per frame + headless. **Benchmark GPU inconcludente.** |
| 8 | Comando shell con loop headless + attesa | timeout 120 s, processi `msedge`/`node` orfani | Puliti a mano (Win32_Process). Usare `Start-Job` + `Wait-Job -Timeout` e kill per `user-data-dir`. |
| 9 | Versione browser | `Edg/158.0.0.0` (le note dei cicli 001–005 dicono Edge 157) | Aggiornare i riferimenti di versione nella matrice al Step 10. |

| 10 | Affermazione dello Step 6 scritta *prima* di eseguirla: "un NaN avvelena la griglia (catena `next` corrotta)" | `nan-probe.mjs`: nessuna eccezione, **1/200** particelle NaN dopo 50 step, nessuna propagazione; la particella esce dalla ricerca dei vicini e `s.nan` si imposta ma nulla ferma il run | Ipotesi derivata dal codice senza eseguirla (anti-pattern del protocollo). **Corretta** in `current.md` (severity High→Medium, causa riscritta). Lezione: eseguire anche le affermazioni dell'avversario prima di citarle. |

## Related
- Evidenze: `.swhouse/cycles/evidence-006/README.md`
- Ciclo: `.swhouse/cycles/current.md`
