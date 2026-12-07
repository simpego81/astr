# Prove dello Step 3 (ciclo 002)

Tutto qui e' riproducibile su questa macchina (Windows, Node 26.13.1, Edge 157 headless). Nessun file di src/ o di transiti.html e' stato modificato.

| File | Cosa prova |
|------|-----------|
| measure-cpu.ps1 | metodo CPU (somma TotalProcessorTime dei processi msedge del profilo) |
| make-baseline.ps1 | strumenta una COPIA di zodiaco-flusso.html (p5 scaricato in locale, solo per misurare) |
| proto.html | prototipo canvas 2D (260 particelle, 600x600, 30 fps, path raggruppati per colore) |
| geo.mjs, stress.mjs, spread.mjs, f1962.mjs | geometria dei marcatori: corsie, stellium, spostamento angolare |
| c2.mjs, c3.mjs | contrasto WCAG di particelle e colori d'elemento su fondo scuro |
| glyph.html, glyphcheck.mjs, glyph-edge157-*.png | glifi dentro SVG in Edge 157 (vedi nota sotto) |
| dark.html, dark.png | controlli nativi con color-scheme: dark |
| layout.html, heap.html | misure di layout a 1280x720 e di heap dopo GC |

Nota glifi: la PRIMA versione del rilevatore (glyphcheck su glyph-edge157-first-run.png) dava falsi positivi
(formato PNG letto a 4 byte/pixel invece di 3, e antialiasing LCD che colora i bordi). Il risultato valido
e' quello su glyph-edge157-nolcd.png (--disable-lcd-text), confermato a occhio sullo screenshot.

layer-inject.html: 14 righe iniettate prima di </body> di una COPIA di transiti.html (canvas 583x583, 260 particelle, 30 fps) per misurare il delta di CPU 'pagina reale con/senza layer'. Va anche applicata la regola CSS svg.wheel{position:relative;z-index:1}. Il canvas e' inserito DENTRO .wheel-wrap, cioe' dentro wheelHost: il primo swap a 30 s lo cancella (vedi Step 3, vincolo V1). proto-svg.html: variante con particelle come <circle> SVG.


## Prove dello Step 3 bis (ciclo 002)
Stesse condizioni (Windows, Node 26.13.1, Edge 157 headless, rendering software). Nessun file di src/ o transiti.html modificato.
Esecuzione delle pagine: `powershell -ExecutionPolicy Bypass -File step3bis-run-edge.ps1 -Url file:///... -Tag TAG` (stampa le righe console.log che iniziano con TAG).
ATTENZIONE: PowerShell in locale italiano converte 29.5 in "29,5" nelle variabili d'ambiente (Number("29,5") = NaN): passare i decimali come stringhe tra apici.

| File | Cosa prova |
|------|-----------|
| step3bis-run-edge.ps1 | esegue una pagina in Edge headless e restituisce le righe console con un tag |
| step3bis-text-widths.html | larghezze misurate: nomi segni a 11u, "AC"/"MC" in grassetto, glifi dei segni a 16u |
| step3bis-sign-fit.mjs | AC-105c: nome+glifo dentro la fascia, 360 rotazioni x 12 segni, 4 disposizioni (orizzontale/tangenziale, riga/pila) |
| step3bis-acmc.mjs | AC-136: etichette AC/MC fuori dalla fascia, 7200 casi (10 latitudini x 720 longitudini) |
| step3bis-geom2d.mjs | AC-137/138 in 2-D con il motore vero: corsie 'rr' e 'fan', greedy; opzioni via variabili d'ambiente (DMIN, DR, TL, NL, STEMMIN, STEMRULE, SPANS, LANES, N) |
| step3bis-layout.html | misura del layout reale (baseline) e di quello proposto (CSS iniettato in un iframe, banner in col-table) |
| step3bis-layout5.html | versione finale del layout proposto (banner in col-input), 9 viewport |

## Prove degli Step 7–9 (ciclo 002, implementazione e verifica)

Il ciclo 002 **ha modificato** `src/` e `transiti.html` (istruzione dell'operatore a completare il lavoro). La build spedita: `transiti.html` 240,584 B, SHA-256 `8748159A…C01B`.

| File | Cosa prova |
|------|-----------|
| step7-palette.mjs | scelta dei colori d'aspetto con contrasto ≥ 3:1 a opacità 0,55 |
| step9-contrast.mjs | AC-115/AC-116: audit WCAG completo della palette scura (44/0) |
| step9-measure.html | AC-109/119/120b su 4 viewport: ruota intera in viewport, font reso del simbolo, inchiostro, overflow, alpha max del canvas (20/255) |
| step9-console.html | NRC T6: 0 errori di console in ~6 s di vita della pagina |
| step9-fx.html | AC-123: particelle ferme = 0 frame; in corsa = frame crescenti (rAF pilotato) |
| step9-raf-probe.html | diagnostica: in Edge headless `--virtual-time-budget` il rAF reale non avanza (limite del banco) |
| run-dump.ps1 | esegue una pagina in Edge headless e restituisce `--dump-dom` (tempo virtuale) |
| run-real.ps1 | variante senza `--virtual-time-budget` |
| shot.ps1 | screenshot headless a una data finestra |
| seed-shot.html | pagina di appoggio: semina `localStorage` e carica `transiti.html` in un iframe a piena finestra per lo screenshot con grafico |
| debug-page.html | lettura del DOM reale dal getto di un iframe: marcatori, tacche, glifi, anelli, legenda, stato modulo |
| step9-*/*.png | screenshot a 1280×720 e 360×640 |

## Prove del ciclo 003 (particelle impercettibili)

| File | Cosa prova |
|------|-----------|
| step10-reduced-probe.html | `prefers-reduced-motion` su questa macchina = **false** (esclude AC-124 come causa) |
| step10-particles-1280x720.png | screenshot: particelle visibili e colorate per elemento nella fascia dei segni |

Nota: le prove dello Step 9 girano sul **DOM reale** (harness `view_harness.html`, `interaction_harness.html`, `network_harness.html` in `tests/browser/`, rigenerati da `tools/make_view_harness.mjs`). AC-49 è stato riscritto sullo stelo e AC-59 corretto su distanza fra centri (entrambi dichiarati nella NRC).
