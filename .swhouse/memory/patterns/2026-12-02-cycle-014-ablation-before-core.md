---
type: pattern
cycle: 014
date: 2026-12-02
title: "Diagnosi per ablazione prima di scegliere il rimedio; rimedio a due fattori (nucleo + coesione) e validazione su seed riservati"
---

# Pattern — «ablazione prima del rimedio» (ciclo 014)

## Contesto
Una rete a particelle collassa dopo una correzione di fisica (segno della forza, ciclo 013). Due
famiglie di chiavi erano già state provate, su un solo seed, senza successo.

## Cosa ha funzionato
1. **Ablazione per isolare la causa** prima di tarare: `collapse-diag.mjs` azzera un meccanismo alla
   volta (`kAtt`, `bondK`, `bondForm`, `noise`) sulla timeline reale e stampa la serie temporale di
   `meanNN`/`overlap`/`bonds`. Ha mostrato che il collasso è **attrazione a lungo raggio**, non i legami
   (con `kAtt=0` la rete resta aperta; con `bondK=form=0` e `kAtt>0` collassa).
2. **Strumento unico che replica il test, non una reimplementazione**: `core-scan.mjs` riproduce
   esattamente le tre metriche di `sim.test.mjs` (stesso ciclo, campionamento, soglie) su una
   configurazione `{EXCL_CORE, dt, kscale}` e un elenco di seed. Un solo codice per giudice e misura.
3. **Rimedio a due fattori**: il nucleo di esclusione da solo non basta (`0/5` in 8/8 celle); serve
   anche ridurre la coesione. `EXCL_CORE>0` + `kAtt×0,25` passa `8/8`.
4. **Seed riservati distinti**: selezione `{1,7,42,3,5}`, validazione `{101,202,303}` (10/11/12 del ciclo
   010). Anti-overfit applicato prima di toccare i default.
5. **Applicare ai default solo dopo la scansione** su copie in `%TEMP%`.

## Trappole confermate
- **Il costo nascosto del rimedio**: il nucleo rigido che chiude il collasso **peggiora l'energia**
  (V0.4 `constant` da <2% a 5,8–8,0%). Un rimedio può spostare il problema: misurarlo prima di dichiarare
  «risolto».
- **Un termine inerte può diventare attivo**: `detector.js` includeva il nucleo nel rapporto a/r; era
  nullo (nucleo 0) al congelamento. Attivare il nucleo lo ha reso **attivo** ⇒ il rilevatore «congelato»
  ha cambiato comportamento. Un valore nullo non è un valore assente.
- **Il massimo di una metrica può essere lo stato iniziale**: `overlap max` = 15–17% è il valore a `t=0`;
  riportare anche il valore **finale** e la serie temporale.

## Riuso
Usare `core-scan.mjs`/`collapse-diag.mjs` come modello per ogni futura «taratura di nucleo o chiavi»:
prima diagnosi, poi griglia su copie, poi validazione su seed riservati, poi applicazione ai default.
