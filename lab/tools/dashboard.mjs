/* Particle Elements — M3/M4 dashboard generator (Node-only CLI; NOT bundled).
 *
 * Reads the append-only optimisation trace and writes a SELF-CONTAINED dashboard
 * (no network, no external assets) to lab/dashboard.html. First increment of the
 * dashboard of spec §9: optimisation state, candidate comparison and per-phase
 * diagnostics. Video side-by-side and interactive controls are a later increment.
 *
 *   node lab/tools/dashboard.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ROOT } from '../tests/loadcore.mjs';
import { GENES } from './genome.mjs';
import * as Admin from './admin.mjs';

const EVID = path.join(ROOT, '.swhouse', 'cycles', 'evidence-010');
const OUT = path.join(ROOT, 'lab', 'dashboard.html');

function readJsonl(p) {
  try { return fs.readFileSync(p, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)); }
  catch (e) { return []; }
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const rows = readJsonl(path.join(EVID, 'optimization.jsonl'));
const bests = readJsonl(path.join(EVID, 'best-known.jsonl'));
const runs = Array.from(new Set(rows.map((r) => r.run)));
const latest = runs[runs.length - 1] || null;
const latestRows = rows.filter((r) => r.run === latest);

/* per-generation state from the logged candidates */
const gens = {};
latestRows.forEach((r) => { const g = gens[r.gen] || (gens[r.gen] = { totals: [], valid: 0 }); if (r.total !== null) { g.totals.push(r.total); } if (r.valid) { g.valid++; } });
const genRows = Object.keys(gens).sort((a, b) => a - b).map((g) => {
  const t = gens[g].totals, best = t.length ? Math.max(...t) : 0, mean = t.length ? t.reduce((a, b) => a + b, 0) / t.length : 0;
  return { gen: g, best, mean, n: gens[g].totals.length, valid: gens[g].valid };
});
const topCands = latestRows.slice().filter((r) => r.total !== null).sort((a, b) => b.total - a.total).slice(0, 8);
const lastBest = bests[bests.length - 1] || null;

const phaseCols = ['fire', 'earth', 'air', 'water'];
function phaseRow(ps) { return '<tr><td>fase</td>' + phaseCols.map((n) => '<td>' + (ps && ps[n] !== undefined ? Number(ps[n]).toFixed(3) : '-') + '</td>').join('') + '</tr>'; }

const html = `<!doctype html>
<html lang="it"><head><meta charset="utf-8"><title>Particle Elements — dashboard ottimizzazione</title>
<style>
 body{background:#0a0c1a;color:#cfd6ff;font:13px/1.5 system-ui,Segoe UI,sans-serif;margin:0;padding:24px}
 h1{font-size:18px} h2{font-size:14px;margin-top:24px;color:#9fb0ff}
 table{border-collapse:collapse;margin-top:8px;font-variant-numeric:tabular-nums}
 th,td{border:1px solid #2a3060;padding:4px 8px;text-align:right} th:first-child,td:first-child{text-align:left}
 .ok{color:#7ee787}.warn{color:#ffb454}.bad{color:#ff6b6b} .muted{color:#6673a8}
</style></head><body>
<h1>Particle Elements — dashboard di validazione e ottimizzazione</h1>
<p class="muted">Generato da <code>lab/tools/dashboard.mjs</code> — livello 1 (screening) + livello 2 (validazione su seed non usati). Le metriche sono PROXY: non sostituiscono il giudizio visivo né quello umano (§2, §5.3, §10.5).</p>

<h2>Stato dell'ottimizzazione</h2>
${latest ? `<p>Run corrente: <b>${esc(latest)}</b> · generazioni registrate: ${genRows.length} · candidati registrati: ${latestRows.length}</p>
<table><thead><tr><th>gen</th><th>best</th><th>mean</th><th>candidati</th><th>validi</th></tr></thead><tbody>
${genRows.map((g) => `<tr><td>${g.gen}</td><td>${g.best.toFixed(3)}</td><td>${g.mean.toFixed(3)}</td><td>${g.n}</td><td class="${g.valid === g.n ? 'ok' : 'warn'}">${g.valid}/${g.n}</td></tr>`).join('')}
</tbody></table>` : '<p class="warn">Nessun run registrato.</p>'}

<h2>Best-known (storico, mai sovrascritto)</h2>
${lastBest ? `<p>Screening <b>${Number(lastBest.screeningTotal).toFixed(3)}</b> · Validazione (seed non usati) <b class="${lastBest.floorsOk ? 'ok' : 'bad'}">${Number(lastBest.validationTotal).toFixed(3)}</b> · floorsOk <b>${lastBest.floorsOk}</b> · miglioramento validazione non ancora assestato.</p>
<table><thead><tr><th>fase</th>${phaseCols.map((c) => '<th>' + c + '</th>').join('')}</tr></thead><tbody>${phaseRow(lastBest.phaseScores)}</tbody></table>` : '<p class="muted">—</p>'}

<h2>Confronto candidati (generazione finale)</h2>
<table><thead><tr><th>rank</th><th>id</th><th>total</th><th>floor</th>${phaseCols.map((c) => '<th>' + c + '</th>').join('')}</tr></thead><tbody>
${topCands.map((c) => `<tr><td>${c.rank}</td><td>${c.id}</td><td>${c.total !== null ? c.total.toFixed(3) : '-'}</td><td class="${c.floorsOk ? 'ok' : 'bad'}">${c.floorsOk}</td>${phaseCols.map((n) => '<td>' + (c.phaseScores && c.phaseScores[n] !== undefined ? Number(c.phaseScores[n]).toFixed(3) : '-') + '</td>').join('')}</tr>`).join('')}
</tbody></table>

<h2>Diagnostica per fase</h2>
<p class="muted">Rubriche: Fuoco = espansione/dispersione/agitazione; Terra = contrazione/cluster/legami/rallentamento; Aria = mobilità/coerenza/ricambio/trasferimento; Acqua = connettività/persistenza/micro-moto/deformazione. Soglia minima obbligatoria per fase: 0.50 (nessuna fase compensa l'altra).</p>

<h2>Controlli e limiti</h2>
<ul>
<li>Avvia/pausa/congela parametri e confronto video affiancato: <b>incremento successivo</b> (non in questo ciclo).</li>
<li>Per riprodurre: <code>node lab/tools/optimize.mjs</code>, <code>node lab/tools/baseline.mjs</code>, <code>node lab/tools/capture.mjs</code>.</li>
<li>Genoma: ${GENES.length} geni (blocchi 1–2). Rendering e regia video ESCLUSI dal genoma (§6.2).</li>
</ul>
<p class="muted">hash dati: ${Admin.shortHash(JSON.stringify(rows))} · schematico: dashboard statica offline.</p>
</body></html>`;

fs.writeFileSync(OUT, html, 'utf8');
console.log('dashboard: ' + OUT + '  (' + html.length + ' bytes, ' + rows.length + ' righe di traccia, ' + runs.length + ' run)');