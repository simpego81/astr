# Evidence — cycle 006 (Particle Elements)

Tutti gli script sono **spike di fattibilità, non codice di prodotto**. Node 26.13.1, Edge 158 (UA `Edg/158.0.0.0`),
i5-1250P, grafica Intel UHD + adattatore virtuale `MirrorOp`. Nessun file di `src/`, `site/`, `transiti.html` è stato toccato.

PowerShell blocca gli `.ps1`: lanciare con `powershell -NoProfile -ExecutionPolicy Bypass -File <script>`.

| File | Come si lancia | Cosa risponde | Note / difetti noti |
|---|---|---|---|
| `spike-feasibility.mjs` | `node spike-feasibility.mjs main` (senza `main` esporta soltanto la classe `Sim`) | Q1 regimi con Modello A + schedule globale; Q2 elastico puro; Q3 stress interno; Q4 determinismo; Q5 costo/step; Q6 parametri estremi. Output salvato in `rerun-main.txt` | Q5 ha intestazione errata (vedi errors #2 → usare F1). Q6 "without clamps" mescola limitatori e confini (errors #3). Un solo parametro-set scelto a mano, **non ottimizzato**. |
| `spike-followup.mjs` | `node spike-followup.mjs` | F1 costo/step **con legami**; F2 formazione legami in Terra; F3 churn rottura-riformazione; F4 stress più dolce | F1 sostituisce Q5. |
| `spike-overlap-order.mjs` | `node spike-overlap-order.mjs` | G1 sovrapposizione vs repulsione; G2 ordine della rete in Acqua; G3 rottura simultanea/propagante | **G3 inconcludente** (errors #4). |
| `spike-model-a-closure.mjs` | `node spike-model-a-closure.mjs` | F5 chiusura Acqua→Fuoco con solo schedule globale (elastico puro) | — |
| `spike-seeds.mjs` | `node spike-seeds.mjs` | robustezza su seed 2–5 delle affermazioni chiave | — |
| `modtest2.html` (+ `modtest-*.js`) | `powershell … run-dump-plain.ps1 -Url file:///…/modtest2.html [-AllowFileAccess]` | moduli ES su `file://` | `modtest.html` è la prima versione, **anomala** (errors #5): non citarla. |
| `render-bench.html` | `powershell … run-real-time.ps1 -Url "file:///…/render-bench.html#n=1000&k=3&f=120" -Wait 25 [-Gpu]` | costo per frame Canvas 2D: sprite+`lighter` vs `shadowBlur`, legami a batch | **GPU inconcludente** (errors #7). Il dato software (`--disable-gpu`) è un *pavimento*, non il target. |
| `frame-sink.mjs` + `frame-sink-page.html` | server: `node frame-sink.mjs <outDir> <port> <token>`; pagina con `msedge --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=120000 --dump-dom "file:///…/frame-sink-page.html#port=P&token=T&frames=30"` | esportazione deterministica frame-by-frame verso disco, poi `ffmpeg -framerate 30 -i f%06d.png -c:v libx264 -pix_fmt yuv420p` | La pagina è la versione finale (con `toDataURL`). Hardening testato: token errato→404, path traversal→404, non-PNG→400. **Non testati:** tetto 413, DNS rebinding, concorrenza. |
| `nan-probe.mjs` | `node nan-probe.mjs` | cosa succede se una posizione diventa NaN | 1/200 NaN dopo 50 step, nessuna eccezione, particella fuori dalla ricerca dei vicini (errors #10) |
| `run-dump.ps1`, `run-dump-plain.ps1`, `run-real-time.ps1` | vedi sopra | runner Edge headless | `run-dump-plain` **non** passa `--allow-file-access-from-files` salvo `-AllowFileAccess` (= doppio click reale). |

## Risultati chiave (sintesi; il dettaglio è in `current.md`)

- Modello A (schedule globale) + legami: Fuoco/Terra/Aria/Acqua sono distinguibili per **dinamica** (KE 11,4 / 0,07 / 0,65 / 0,01; allineamento 0,0 / 0,03 / 0,85), **non** per topologia (grado 5,66 vs 5,73).
- Elastico puro in Acqua: 0–2,6 rotture/s, strain 0,12 contro soglia 0,5 (4 seed) → **non rompe da solo**.
- Stress interno come impostato: burst a t≈34,5 su 5 seed (Acqua inizia a 32, finisce a 46) poi churn ≈2100–2800 rotture/s → **prematuro e instabile**.
- Costo fisica (V8): griglia 0,75–1,0 ms/step @500, 2,1 @1000, 7,1 @2000; naive 10,9 @1000.
- Moduli ES su `file://` senza flag: falliscono (esterni e import); script classici e inline-module sì; Worker da Blob sì.
- Export: 30 frame distinti (30 hash), 16 ms/frame in virtual-time, mp4 1280×720 con ffmpeg 9.1.
