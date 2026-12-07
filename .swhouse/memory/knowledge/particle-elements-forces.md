---
type: knowledge
instance: astr
first_recorded: cycle 006 (2026-11-29)
source_deliverable: lab/particle-elements.html
confidence: medium-high (misurato in Node e in Edge headless; P5/P7/P8 restano umani)
superseded_in_part_by: cycle 013 (2026-12-01) — sign; updated cycle 014 (2026-12-02) — core redesign
---

> **STALE solo per le misure del ciclo 006 (segno invertito).** Le misure di forza di coppia, soglie di
> collasso, densita/coalescenza e le conclusioni su cosa distingue i regimi furono ottenute con il **segno
> della forza di coppia invertito** (errore errors/2026-11-30-cycle-012-pair-force-sign-inverted.md). Dal
> ciclo 013 il motore e corretto, e dal ciclo 014 il nucleo di esclusione e attivo con coesione ridotta.
> **Non citare i numeri del ciclo 006 come attuali.** La forma della legge (`f>0` = repulsione,
> `F = -dU/dr`) e il vincolo `kAtt < 0.6*kRep` restano validi. Numeri aggiornati: vedi sotto e
> decisions/2026-12-02-cycle-014-core-redesign.md.

## Aggiornamento cicli 013–014 (2026-12-01/02) — misurato sul motore reale

- **Segno corretto (ciclo 013).** `f>0` = repulsione sotto `r0`, attrazione sopra. `F = −dU/dr` verificato
  sul motore reale (errore ≤ 3·10⁻¹¹). La buca di attrazione è **negativa**.
- **Modello spedito (ciclo 014).** `EXCL_CORE=10` (nucleo di esclusione `exclK=10·kRep`) + coesione `kAtt`
  ×0,25 (Terra 3, Aria 1,5, Acqua 3). Le tre metriche di `sim` rientrano **senza toccare le soglie**:
  `meanNN 0,668–0,693`, `overlap max 10,8–17,0%`, `pinning 0%` su 8 seed.
- **Il collasso (col segno corretto) nasce dall'attrazione di coppia a lungo raggio**, non dai legami:
  con `kAtt=0` la rete resta aperta; con `bondK=form=0` e `kAtt>0` collassa comunque (overlap 79–93%).
- **Costo energetico del nucleo rigido:** il caso `constant` di V0.4 **peggiora** da <2% a 5,8–8,0%; il
  residuo **scala con `dt`** ⇒ errore d'integrazione del nucleo a `dt=1/240` (non errore di conto).
- **Il rilevatore includeva il nucleo** nel rapporto a/r (`detector.js:191`): termine inerte finche' il
  nucleo era 0, attivo con `EXCL_CORE>0`. Ripristinata la semantica congelata (D-014-DET).
- **Regimi:** Terra 0/3, Acqua 0/3 e ordine 0/8 **invariati** ⇒ il nucleo toglie il collasso ma **non**
  crea ordine (condizioni C5/C6 del ciclo 013).

# Conoscenza — Forze, legami e regimi per un laboratorio a particelle in Canvas 2D

Sintesi delle cose **misurate** nel ciclo 006, riusabili per simulazioni simili. Ogni numero è un
output reale (Node 26.13.1 / Edge 158 headless), non una stima.

## Forma della forza e anti-collasso
- La forza `f(r) = kRep·(r0−r)/r0` (sotto `r0`) e `−kAtt·(1−u)` (tra `r0` e `rc`, `u=(r−r0)/(rc−r0)`)
  ha equilibrio `r* = r0·(1 − kAtt/kRep)`.
- **Vincolo operativo:** `kAtt < 0.6·kRep` garantisce `r* > 0.4·r0` → nessun collasso **per
  costruzione**. Con `kAtt ≥ 0.6·kRep` le coppie si sovrappongono.
- **Stabilità dell'integratore:** Euler semi-implicito a `dt = 1/120` regge `kRep ≈ 24`; a `kRep = 60`
  (con `kAtt = 14`) la simulazione **esplode** (accelerazioni fino a 2·10⁵, contatori di limitatore
  altissimi). Rigidità maggiore → servono sub-step/integratore implicito, **non** un numero più grande.

## Densità, distanza e coalescenza
- Con `N = 500` su un campo `48×27` (densità 0.386/unità², spaziatura media ≈ 1.6), `r0 = 1.2`,
  `rForm = 2.0`, `rc = 3.5`: alla fine di Terra/Acqua la **componente connessa più grande** copre
  **93–100 %** di N (percolazione) e il raggio di girazione resta **0.91–0.96** del valore uniforme
  → la rete è diffusa, **non** collassata in un punto.
- La frazione di **coppie sovrapposte** (`d < 0.3·r0`) è 3–8 % in Terra/Aria/Acqua ma **~19 % in
  Fuoco** (agitazione alta): è un indicatore **cosmetico**, non un collasso globale.

## Regimi: cosa distingue davvero le quattro fasi (modello C, seed 1–5)
- **Fuoco:** `kAtt = 0` → nessuna coesione, 0 legami, KE ≈ 55 (vs < 1 nelle altre). Sistema disperso.
- **Terra:** coesione + smorzamento alto → rete si forma (≈1150 legami, grado ≈4.6), KE ≈ 0.22.
- **Aria:** campo di flusso esplicito → **allineamento tra particelle legate ≈ 0.44** contro ≈ 0.03
  di Terra; con `flow = 0` l'allineamento crolla a ≈ 0.07 → il flusso **causa** il regime (ablazione).
- **Acqua:** `noise → 0`, smorzamento alto, legami rigidi → rete connessa, stress interno cresce
  linearmente (`stressRate = 0.07/s`), e a fine fase cede.
- **Rottura:** con `activationBreak = 0.8`, la rottura parte a fine Acqua / nella transizione; ogni
  break ha una causa registrata (`strain`/`activation`). **Ablazione AC-605:** con **tutti** i
  parametri congelati al valore d'Acqua, la rottura **avviene comunque** (causa `activation`) → è
  guidata dallo stato, non dalla regia.

## Limiti misurati (da non nascondere)
- **R4 non soddisfatta:** la rete d'Acqua è connessa e stabile ma **non più ordinata** di quella
  d'Aria (CV lunghezze 0.52 vs 0.50; solo 41 % dei legami entro ±10 % del riposo, contro il 60 %
  richiesto). Per l'ordine serve un termine **angolare** o un potenziale periodico (D-609, rimandato).
- **R5 non conclusa:** la rottura S1 è **quasi simultanea** quando l'attivazione supera la soglia; la
  propagazione (fronte che avanza) **non** è dimostrata.
- **S3/S4** (attuatore/fatica) esistono nel codice ma non sono esercitate dai default → non validate.

## Rendering in Canvas 2D
- **Sprite pre-renderizzato** (radial gradient 48×48) + `globalCompositeOperation='lighter'` +
  `globalAlpha ≈ 0.34`, più un **nucleo solido** (arc) per particella: leggibile a N=500 senza
  gradiente/ombra per particella. `shadowBlur` per particella non scala.
- Legami a **fasce di alpha** (6 bucket): poche `stroke()` con molti `moveTo/lineTo`.
- **Canvas 2D funziona in headless** (`--disable-gpu`, software): disegno + `getImageData` +
  `toDataURL` restituiscono contenuto reale. Il comando `--screenshot` può però non comporre il
  canvas: per l'evidenza visiva conviene **rispecchiare il canvas in un `<img data:>`** nel DOM.

## Verifica headless di una pagina interattiva
- Un self-test deterministico pilotato da `location.hash` (es. `#selftest&t=42`) che avanza il motore
  di N secondi **senza rAF**, disegna un frame e pubblica i numeri in un `<pre>` leggibile con
  `--dump-dom`, è il modo più economico per verificare un frontend senza driver. Un controllo dei
  pixel (`getImageData`) rende l'evidenza non falsificabile.

## Cross-references
- ADR: `memory/decisions/2026-11-29-cycle-006-particle-elements-model-comparison.md`
- Pattern: `memory/patterns/particle-force-model-and-regimes.md`
- NRC: A-016/A-017/A-018, H-009