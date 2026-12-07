---
type: pattern
instance: astr
cycle: 009
date: 2026-11-30
reusable: true
related: [008]
---

# Registro energetico a conti indipendenti + registro dei campi autoritativo

## Problema

Verificare che l'energia sia conservata senza cadere in un gate tautologico: se ogni conto è
definito come "la differenza col residuo", il residuo è zero per costruzione e la prova non
dimostra nulla (D-812, F-902, F-920). Allo stesso modo, un hash che enumera i campi a mano
dimentica i campi aggiunti in seguito (difetto del ciclo 006).

## Pattern

1. **Conti con formula indipendente.** Ogni sorgente/pozzo di energia ha una formula chiusa
   calcolata nell'istante in cui l'operatore agisce, **non** derivata dal residuo:
   - rumore/smorzamento/flusso: `m·v·dv + ½m·|dv|²` sul salto di velocità;
   - smorzatore delle molle: `(v_a−v_b)·dv + |dv|²` sul termine `−c·rvn`;
   - clamp `VMAX`/bordi: `½m(|v_after|² − |v_before|²)`;
   - eventi (nascita/rottura legami, attuatore): variazione di potenziale nel punto dell'evento;
   - **regia**: `U(params_nuovi) − U(params_vecchi)` a posizioni fisse (F-810/F-913).
   Il residuo `ΔE − Σconti` è quindi, per costruzione, l'errore d'integrazione più ogni sorgente
   **non dichiarata**.
2. **Prova anti-tautologia.** Un test inietta di proposito un impulso di velocità non registrato:
   il residuo deve crescere e il gate fallire (`--inject`).
3. **Prova di convergenza in `dt`.** Il residuo deve dimezzare dimezzando `dt` (integratore del
   primo ordine). Se non scala, è un conto mancante, non errore numerico. È così che la mancanza
   dello smorzatore delle molle e del lavoro della regia è stata trovata.
4. **Denominatore = energia meccanica media della finestra**, con un minimo assoluto; i flussi si
   riportano come conti separati (niente tolleranza nascosta — F-903/F-811).
5. **Registro dei campi autoritativo.** Un modulo elenca i campi di stato con forma e lunghezza
   viva; un test per riflessione fallisce se un array tipizzato non è registrato. L'hash usa il
   registro, quindi aggiungere un campo senza registrarlo è un errore visibile.

## Quando riutilizzarlo

In ogni ciclo che aggiunge energia al motore (M1–M6) e in ogni bilancio conservativo con più
sorgenti. Vale oltre `lab/`: qualunque sistema in cui un gate di conservazione può essere reso
tautologico da una contabilità per differenza.

## Limite osservato

Con integratore del primo ordine (Euler-Cromer) il residuo numerico è **O(dt)** e alla scala dei
parametri di default vale ~4–5% a `dt=1/120`: supera un gate del 2% **per ragioni numeriche**. Il
pattern rende questo visibile e distinguibile da un'energia nascosta; non lo elimina.