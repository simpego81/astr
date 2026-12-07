# Particle Elements — laboratorio dei quattro elementi

> **Attenzione (2026-11-29).** Questo README descrive il prototipo a timeline del ciclo 006.
> L'integrazione `integrazione_requisiti_sistema_emergente.md` lo dichiara insufficiente: le fasi
> devono emergere e non essere imposte. Il piano di revisione è in
> [`convergenza-sistema-emergente.md`](convergenza-sistema-emergente.md).

Deliverable del ciclo 006. Un **laboratorio interattivo client-side** in cui **un solo sistema di
particelle** attraversa Fuoco → Terra → Aria → Acqua → rottura → Fuoco come **regimi emergenti**,
cambiando solo i parametri (nessuna sostituzione di scena).

- File da aprire: **`lab/particle-elements.html`** (doppio click, `file://`).
- Nessuna dipendenza, nessuna build a runtime, **zero rete** (CSP `default-src 'none'`).
- Sorgenti: `lab/src/**` (14 file), assemblati da `lab/tools/build.mjs`.

> **Metafora dichiarata.** Non si simulano le quattro sostanze reali: si simulano **comportamenti
> generici** (dispersione, coesione, flusso, rete ordinata, cedimento) e si usano i nomi dei quattro
> elementi come **etichette**. Nessuna variabile astratta è chiamata "energia potenziale" se non è
> un'energia in senso fisico (specifica §7).

## Cosa si vede

| Fase | Comportamento | Come si riconosce |
|---|---|---|
| **Fuoco** | dispersione, nessuna coesione | particelle libere, luminose, 0 legami, alta energia cinetica |
| **Terra** | coesione, raffreddamento | prime reti/cluster, molti legami, moto lento |
| **Aria** | flusso | la rete è trascinata e allineata dal campo di flusso |
| **Acqua** | rete ordinata stabile, poi cedimento | struttura connessa, stress interno che cresce, poi la rete si rompe |

Il pannello mostra geometria, legami, grado medio, cluster, stress, frazione di particelle ferme e
la frazione di coppie sovrapposte. Tutti i parametri sono editabili; le **transizioni** fra fasi
usano una rampa (smoothstep) di durata regolabile.

## Come si comanda

- **Pausa / Riprendi / Passo / Riavvia / Reset**.
- **Ciclo completo** o **Loop fase** (per calibrare una singola fase).
- **Vista**: particelle e legami, solo particelle, forze, velocità, cluster, energia/stress,
  diagnostica.
- **Modello** A / B / C e **regime di rottura** S1 / S2 / S3 / S4 (vedi sotto).
- **Preset**: "Salva JSON" scrive la config nel riquadro; "Carica JSON" la rilegge (validata);
  "Valori iniziali" ripristina i default.
- Zoom con la rotella, trascinamento per spostare.

## Comandi di sviluppo (dalla radice del repo)

```
node lab/tools/build.mjs          # costruisce lab/particle-elements.html (e verifica il "seam")
node lab/tests/sim.test.mjs       # atteso: sim: 26 PASS / 0 FAIL
node lab/tests/params.test.mjs    # atteso: params: 13 PASS / 0 FAIL
node lab/tests/static.test.mjs    # atteso: static: 4 PASS / 0 FAIL
node lab/tools/experiment.mjs --rupture S1 --seeds 1,2,3,4,5   # confronto modelli A/B/C
node lab/tools/relations.mjs --seeds 1,2,3,4,5                # report R1..R7 (attesi 14/16)
node lab/tools/relations.mjs --seeds 101,102,...,110          # stessi criteri su seed riservati
```

Self-test nel browser: aprire `lab/particle-elements.html#selftest&t=42` — il motore avanza 42 s
simulati in modo deterministico, disegna un frame e pubblica i numeri in `globalThis.__pe` e in un
`<pre id="selftest">` (leggibile con `--dump-dom`).

## Modelli (scelti per confronto, non a priori)

- **A** — regia globale, nessun canale locale.
- **B** — la famiglia delle forze è **fissa** (media delle fasi); i regimi emergono dai canali
  locali e dallo smorzamento pianificato.
- **C** — regia completa + canali locali (rumore/attrazione dipendenti dallo stato). **Risultato
  sperimentale: C è il migliore** (A congela la rete e non ha rottura; B non disperde in Fuoco).

## Regimi di rottura (del legame)

- **S1** — energia interna (attivazione): lo stato cresce e fa cedere i legami. **Scelto.**
- **S2** — elastica pura (controllo negativo): cede solo oltre la soglia di deformazione.
- **S3** — attuatore: il riposo del legame si accorcia → l'energia elastica cresce.
- **S4** — fatica: danno cumulativo ∝ |deformazione|·dt. *(S3/S4 presenti ma non esercitate dai
  default: da validare nel ciclo 007.)*

## Limiti noti (dichiarati, non nascosti)

1. **R4 non soddisfatta** — la rete d'Acqua è connessa e stabile ma **non più ordinata** dell'Aria
   (CV lunghezze 0,52 vs 0,50; 41 % dei legami entro ±10 % del riposo, contro il 60 % richiesto).
2. **Fuoco e sovrapposizione** — ~19 % di coppie leggermente sovrapposte in Fuoco (cosmetico;
   nessun collasso globale: raggio di girazione 0,91–0,96 del valore uniforme).
3. **Integratore** — Euler semi-implicito a dt=1/120; alzare `kRep` oltre ~40 instabilizza.
4. **Rottura simultanea** — la propagazione (fronte che avanza) non è dimostrata.
5. **Prestazioni ed estetica** — verifiche `PENDING_HUMAN` (browser reale con GPU, Firefox, giudizio
   del committente, specifica §18).

## Riferimenti

- Specifica: `particle_elements_simulation_spec.md`.
- Decisioni: `.swhouse/memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md`.
- Conoscenza: `.swhouse/memory/knowledge/particle-elements-forces.md`.
- Evidenze e fotogrammi: `.swhouse/cycles/evidence-006/`.
- Record del ciclo: `.swhouse/cycles/archive/cycle-006.md`.