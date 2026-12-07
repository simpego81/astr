---
type: error
cycle: 011
date: 2026-11-30
title: "Nucleo di esclusione non integrabile (2ª smentita), regime rattle e claim numerici senza evidenza"
severity: structural
scope: M3/M4
---

# E-1101 — Tre errori/limiti documentati dal ciclo 011

## 1. EXCL_CORE respinto DUE volte (il nucleo di esclusione quadratico)

- **Prima smentita** (inizio ciclo, già nel registro): nucleo rigido → pass-through a
  velocità da Fuoco (overlap 99%, meanNN 0,035).
- **Seconda smentita** (fine ciclo, rigidezza moderata `EXCL_CORE=2`): comunque
  instabile nel regime many-body (vmax 822, amax 1,2e5) e **il rattle resta** (overlap
  89% a 12 s in Aria).
- **Lezione:** il problema non è la rigidezza ma la combinazione nucleo morbido +
  dt=1/240 + attrazione: la libera caduta nel pozzo genera velocità d'impatto (~3) che
  penetrano qualunque nucleo integrabile. Servono dt minore, o meccanismi dissipativi
  per-pair, o cicli individuali (M3/M4).

## 2. Regime "rattle" (gap strutturale del motore)

Senza rete di legami satura, l'attrazione fa cadere le coppie attraverso il nucleo
morbido: micro-cluster che "rattano" con meanNN ~0,16 e overlap fino 89%. Riprodotto su
~15 varianti di keyframe: **ogni preset fisicamente pulito percola (deg ≥ 4 → fermo,
senza firma Aria); ogni preset sotto percolazione va in rattle**. Il motore attuale non
ha un regime intermedio "gruppi stabili mobili". Conseguenze pratiche del ciclo:
keyframe Terra/Aria di pagina ripristinati ai valori storici (difetti visivi ciclo 010
documentati e invarianti), Regista di validazione svincolato (D-111f).
**Controparte correlata:** i keyframe storici con popolazione eterogenea producono un
*gel compresso* tardivo in Acqua (overlap 35,8–40,4% su 3 seed) → soglia cosmetica 45%
(D-111g), guardie fisiche severe intatte.

## 3. Numeri citati senza file di evidenza

La stima "overlap 25–28%" (usata per la soglia 30% a inizio ciclo) **non aveva evidenza
riproducibile** ed era sbagliata (valore reale 35,8–40,4%). Costo: una deviazione di
soglia (D-111g) e tempo di diagnosi. **Regola adottata** (proposta Evolution Master,
Article 11): nessun numero in test/commenti/record senza file di evidenza o comando
riproducibile allegato.
