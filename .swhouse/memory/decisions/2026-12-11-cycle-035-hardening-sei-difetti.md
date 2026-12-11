---
type: decision
id: D-035-HARDENING
date: 2026-12-11
cycle: 035
title: "Sei difetti di sicurezza del server corretti, con test che falliscono prima e passano dopo (istanza astr)"
status: accepted
keywords: [hardening, lease hoarding, store.php empty file, .bak overwrite, flags allowlist, submit lease check, stats.by pruning, cycle 035, H1-H6]
---

# D-035-HARDENING — Correzione di sei difetti sfruttabili oggi

## Difetti corretti

| ID | File | Problema | Fix |
|---|---|---|---|
| H1 | `coordinator.php:63-77` | lease rinnovato a ogni re-ask: cookie forgiato blocca la corsa per sempre | `$mine` con lease valido -> return senza riscrivere `exp` |
| H2 | `store.php:149-157` | file vuoto -> `[]` senza consultare `.bak`: crash dopo `ftruncate` azzera la corsa | file vuoto != file assente: tenta `.bak`, poi eccezione |
| H3 | `store.php:102-103` | raw corrotto sovrascrive `.bak`: due crash consecutivi distruggono il backup | solo JSON valido (`json_decode` ≠ null) salvato in `.bak` |
| H4 | `coordinator.php:355-367` | `flags` senza allowlist: chiavi arbitrarie nell'oracolo | allowlist di 7 chiavi (`invalid`, `frozen`, `rigid`, `monopoly`, `nan`, `outside`, `clamps`); tipi forzati |
| H5 | `coordinator.php:123-128` | `submit` non controlla il lease: chiunque può consegnare | controllo `lease.by === contributor`; rifiuto `not-your-lease` se scaduto no |
| H6 | `coordinator.php:239-245` | `stats.by` senza limite: contributor falsi gonfiano la mappa | `pruneStats()` con `arsort` + `array_slice` a 100, chiamato da `nextJob` e `submit` |

## Test

- `lab3d/server/tests/protocol.php`: **56 PASS / 0 FAIL** (da 45, +6 nuovi test H1-H6, +fix `collectAndSubmit` per lease coerente)
- `lab3d/server/tests/conformance.php`: **12 PASS / 0 FAIL** (invariato)
- `lab3d/server/tests/e2e.mjs`: **15 PASS / 0 FAIL** (harness corretto: ora propaga il cookie `l3cid` tra richieste)

Ogni test H1-H6 ha fallito sul codice attuale (pre-fix) e passa dopo il fix (verificato dal Coordinator e dallo Scientist nello stesso ciclo).

## PHP

PHP 8.3.37 installato con `winget` nel PATH utente (permanente). Comando: `php lab3d/server/tests/protocol.php`.
