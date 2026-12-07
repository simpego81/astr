# Evidenza ciclo 027 - divergenza cross-motore su TRE motori

Macchina: Windows x64. Motori misurati *dallo stesso processo Node* con Playwright:
- **Node 26.14.0** -> V8 14.6.202.34
- **Firefox 159** (Playwright firefox-1572) -> SpiderMonkey
- **WebKit 27.2** (Playwright webkit-2388, WebKitGTK) -> JavaScriptCore  (il motore di Safari e di ogni browser su iOS)

Come rieseguire: `node crossengine.mjs <cartella>` con Playwright disponibile (il file e' autonono: usa `firefox` e `webkit` da Playwright).
`probe-native.html` misura `Math.exp(-g/240)` su 20000 valori di g e `Math.cbrt(n/200)` per n=1..6000 con la matematica **nativa**.
`probe-exact-v1.html` + `exact-v1.js` misurano le stesse due funzioni con il prototipo **`exact-v1`** (esp = Horner grado 12,
cbrt = Newton a passi fissi: solo + - * /).

## Risultati (output completo in `crossengine.out.txt`)

| Motore | `Math.exp` vs Node/V8 | `Math.cbrt` vs Node/V8 | `exact-v1` vs Node/V8 |
|---|---|---|---|
| Firefox 159 (SpiderMonkey) | **0 / 20000** | **0 / 6000** | **0 / 20000** e **0 / 6000** |
| WebKit 27.2 (JavaScriptCore) | **291 / 20000** | **1821 / 6000** | **0 / 20000** e **0 / 6000** |

`exact-v1` contro la matematica nativa dello stesso motore: differenze di <=1 ulp su una frazione piccola (Firefox 104/20000
e 1762/6000; WebKit 303/20000 e 2871/6000). Cioe': `exact-v1` non e' "piu' giusto" del motore, e' **lo stesso su ogni motore**.

## Lettura

1. **JavaScriptCore (Safari/iOS) differisce davvero** da V8 su entrambe le funzioni: un contributore con Safari produrrebbe
   risultati **non** byte-identici senza un profilo matematico fissato. **SpiderMonkey (Firefox) coincide con V8** su questi
   input, ma questo va letto come un caso, non come una garanzia (dipende dalla versione).
2. **`exact-v1` e' bit-identico su tutti e tre i motori** su 26.000 casi ciascuno: e' la prova che serve per rendere i
   contributi di browser diversi confrontabili **per impronta**.
3. Resta da misurare il **costo end-to-end** di `exact-v1` sull'intera corsa (qui e' misurato solo il costo per chiamata del
   ciclo 025: +5,8 ns su ~65.000 ns/passo = 0,04%) e va ottenuto il consenso dell'Owner (scosta Math nativo di <=1 ulp: nuovo
   `ENGINE_VERSION`).

## Nota di metodo (errore corretto in questo ciclo)
Il primo confronto diceva "20000/20000 differenze" per OGNI motore: era un **errore di parsing** (le righe del probe contengono
due valori: l'input e il risultato; il confronto prendeva la riga intera). Corretto prendendo l'ultimo campo. E' la stessa
classe di errore registrata in E-2501: **un risultato "tutto diverso" e' un sintomo di strumento rotto prima che un fatto.**
