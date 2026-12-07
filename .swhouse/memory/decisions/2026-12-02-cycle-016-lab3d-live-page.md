---
type: decision
cycle: 016
date: 2026-12-02
title: "P2 consegnata: pagina 3D a file singolo (WebGL2 scritto a mano) con self-test headless; verifica del colore sui pixel; C-1504 chiusa"
status: accepted-with-conditions
---

# Ciclo 016 — P2: pagina 3D dal vivo

## Consegnato
- `lab3d/lab3d.html` (file singolo, doppio clic, CSP senza rete), costruito da `lab3d/src/page.template.html` + `src/render/{palette,webgl}.js` + `src/ui/panel.js` + `src/app.js` (tutti i sorgenti in `lab3d/src/`).
- `lab3d/tools/build.mjs`: assemblaggio + seam di purezza + **divieto di `setTimeout`/`setInterval`** e di `innerHTML` con dati.
- `lab3d/tools/verify-page.mjs`: verifica headless dei `#selftest&t=&n=&seed=`, lettura dei pixel, fotogrammi per fase.
- Suite `lab3d/tests/core.test.mjs` estesa: **44 PASS / 0 FAIL**.

## Decisioni tecniche
- **Render:** WebGL2 scritto a mano. Prova preventiva A1: WebGL2 **disponibile** in `msedge --headless --disable-gpu` (software) ⇒ nessun ripiego su Canvas 2D.
- **Palette (display, non osservatore):** `V_REF = 2,5` per la velocità (blu → arancio); legame con **età E deformazione** (`AGE_REF = 1 s`, `STRAIN_REF = 0,3`): giallo giovane/stirato, verde vecchio/rilassato.
- **Verifica sui pixel, non a occhio:** `countLit()` classifica con soglie **strette** (una particella calda ha `g ≈ r/2`, un legame giallo ha `g ≈ r`; il box è grigio neutro).
- **Un individuo, tempo accelerato** (D-015-VIEW), pausa/passo/riavvio, genoma esportabile e importabile con `validate`.

## Evidenza
- `.swhouse/cycles/evidence-016/verify-page.out.txt`: 6/6 controlli. Fuoco: warm 2545 vs cold 11. Acqua: cold 1719 vs warm 202, green 745. Aria: yellow 3872 / green 1598. `configHash 704f3459`, `nan 0`.
- `evidence-016/frames/page-t{8,14,26,30}.png`: fotogrammi reali (Aria, Fuoco, Acqua).
- `evidence-016/cost-n200.out.txt` / `cost-n800.out.txt`: N=200 = 93–145 ms per secondo simulato e 30–36 ms per frame (disegno, software); N=800 = 500 ms/s e 30 ms/frame.
- `evidence-016/core.test.out.txt`, `page-selftest.json`.

## Difetto trovato dalla verifica (il distruttore aveva ragione)
Primo giro **fallito**: nel Fuoco i pixel "freddi" superavano i caldi. Causa reale: il box wireframe blu-grigio contava come particella ferma, e le soglie di classificazione si sovrapponevano (l'arancio [255,128,13] finiva nel bucket "giallo"). Corretto: box grigio neutro + criteri stretti.

## Condizioni
- **C-1601:** giudizio visivo dell'Owner (U1 Aria, U2 Acqua, U3 Fuoco) + prova del download con un clic reale → target L3-4 PENDING_HUMAN.
- **C-1602:** P3, GA in pagina sul rilevatore congelato.
- **C-1603:** robustezza N=500–1000 (C-1503 del 015 ancora aperta).
- **C-1604:** prestazioni con GPU reale.
- **C-1504a/b (ciclo 015): CHIUSE** (buffer eventi limitato a 4000; scarica isolata via griglia spaziale).

## Collegamenti
`decisions/2026-12-02-cycle-015-lab3d-solar-charge-model.md`, `patterns/2026-12-02-cycle-016-verify-render-by-pixels.md`, `errors/2026-12-02-cycle-016-overlap-classifier-and-boundary.md`, `knowledge/lab3d-solar-charge-cycle.md`.
