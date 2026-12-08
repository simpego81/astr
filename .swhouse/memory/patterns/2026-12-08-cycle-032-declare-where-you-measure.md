---
type: pattern
id: P-032-CLEANCHANNEL
date: 2026-12-08
cycle: 032
title: "Dichiarare DOVE si misura: una directory temporanea aziendale non è un ambiente neutro"
status: active
---

# P-032-CLEANCHANNEL — L'ambiente di misura fa parte della misura

## La regola

Prima di attribuire a un cambiamento di codice una differenza di **prestazioni**, si verifica che il
**canale di misura** sia pulito: stessa macchina, **stessa cartella**, **stessa ora**, **stessa forma del
carico**, e — sui sistemi con antivirus o indicizzazione in tempo reale — **fuori dalle directory
temporanee**. Se due esecuzioni identiche divergono di più di ~2×, la prima ipotesi non è "il codice è
instabile", è "il canale non è pulito".

## L'incidente (E-3204, ciclo 032)

Due esecuzioni della **stessa** sonda, sullo **stesso** codice, con lo stesso documento di stato:

| esecuzione | `job` a gen 20 |
|---|---|
| prima | **98 ms** |
| seconda | **369 ms** |

La prima lettura ha quasi portato a concludere che la scrittura atomica fosse un errore. La prova isolata
nella **stessa `%TEMP%`**: la medesima scrittura costava **47,89 ms**; nella cartella del repository
**1,70 ms**. Era l'antivirus che scandiva la directory temporanea, non il codice.

## Come si è riparato

Una prova **A/B controllata** (`ab-cost.php`): stessa sonda, stessa macchina, cartella dati **fuori da
`%TEMP%`**, una esecuzione sul **codice pre-ciclo** (worktree git su `HEAD`) e una sul codice nuovo. Solo
così le due colonne sono confrontabili. Le cifre precedenti **restano nel repository ma sono dichiarate
superate** (`docs/MAP.md`, `current.md`).

## Corollari

1. **Dichiarare la sorgente di ogni numero**: quale script, quale cartella, quale macchina, quante
   ripetizioni, mediana o media. Un numero senza queste cinque cose non è un'evidenza.
2. **Misurare i byte prima dei millisecondi**: le dimensioni dei payload sono deterministiche e
   riproducibili, i tempi no. Se una conclusione sta in piedi solo sui tempi, va rafforzata.
3. **Rapporti interni come controllo**: il rapporto gen20/gen0 dentro la **stessa** esecuzione è molto più
   robusto del confronto fra due esecuzioni a distanza di ore, perché assorbe il carico della macchina.
4. Vale anche per il **misurare l'ambiente sbagliato**: la sonda `browser-attrib` in fase B ha misurato una
   scheda **rallentata dal browser** (0,9 fps, frame medio 1.114 ms): i suoi tempi sono inutilizzabili, i
   suoi contatori no. Anche una misura "interna" al browser può essere sporca.
