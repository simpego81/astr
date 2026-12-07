// Step 3 bis: prova in 2-D di AC-137 (spostamento) e AC-138 (steli) con il motore vero.
// Geometria: viewBox 640, centro (320,320). Dischi Ø30 (raggio 15). 3 corsie per anello.
//   transiti: baseline = bordo interno della fascia segni (r=246); centri corsia 229,199,169  (corsia 0 = vicina alla baseline)
//   natali  : baseline = cerchio separatore (r=152);              centri corsia 135,105,75
// Algoritmo (come Step 3): cluster per prossimita' al passo della corsia 0, corsie a round-robin dentro il cluster,
// poi per ogni corsia distribuzione angolare 1-D (cluster centrati sul baricentro, scarto minimo).
// Opzioni confrontate: LANE='rr' (round-robin) e 'fan' (corsia crescente verso il centro del cluster, poi decrescente).
import { loadCore } from 'file:///C:/projects/astr/tests/harness.mjs';
const A = loadCore(); const E = A.ephemeris; const keys = A.data.BODIES.map(b => b.key);
const CX = 320, CY = 320, DR = +(process.env.DR || 15);
const GEO = {
  transit: { ref: 246, lanes: (process.env.TL || "229,199,169").split(",").map(Number) },
  natal:   { ref: 152, lanes: (process.env.NL || "135,105,75").split(",").map(Number) }
};
const DMIN = +(process.env.DMIN || 31);       // distanza minima tra centri nella stessa corsia (disco Ø30 + 1u)
const gapDeg = (r, d) => 2 * Math.asin(Math.min(1, d / (2 * r))) * 180 / Math.PI;
const norm = x => ((x % 360) + 360) % 360;

function spreadPos(lons, gap) {            // 1-D circolare; ritorna posizioni nell'ordine d'ingresso
  const n = lons.length; if (!n) return { pos: [], ok: true };
  const idx = lons.map((v, i) => i).sort((a, b) => lons[a] - lons[b]);
  const s = idx.map(i => lons[i]);
  let bi = 0, bg = -1; for (let i = 0; i < n; i++) { const g = ((s[(i + 1) % n] - s[i]) + 360) % 360 || 360; if (g > bg) { bg = g; bi = i; } }
  const order = []; for (let k = 1; k <= n; k++) order.push((bi + k) % n);
  const base = s[order[0]]; const x = order.map(o => ((s[o] - base) % 360 + 360) % 360);
  let cl = x.map((v, i) => ({ first: i, cnt: 1, sum: v, pos: v }));
  const place = c => { c.pos = c.sum / c.cnt - (c.cnt - 1) * gap / 2; };
  let ch = true; while (ch) { ch = false; for (let i = 0; i + 1 < cl.length; i++) { const a = cl[i], b = cl[i + 1]; if (b.pos - (a.pos + (a.cnt - 1) * gap) < gap - 1e-9) { const m = { first: a.first, cnt: a.cnt + b.cnt, sum: a.sum + b.sum, pos: 0 }; place(m); cl.splice(i, 2, m); ch = true; break; } } }
  const out = new Array(n); let ok = true, end = -1e9;
  for (const c of cl) for (let j = 0; j < c.cnt; j++) { const p = c.pos + j * gap; const k = c.first + j; out[idx[order[k]]] = norm(base + p); if (p - end < gap - 1e-6) ok = false; end = p; }
  const last = cl[cl.length - 1]; if ((last.pos + (last.cnt - 1) * gap) - cl[0].pos > 360 - gap) ok = false;
  return { pos: out, ok };
}

function layout(lons, ring, LANE) {
  const g = GEO[ring], L = g.lanes.length, n = lons.length;
  const idx = lons.map((v, i) => i).sort((a, b) => lons[a] - lons[b]);
  const g0 = gapDeg(g.lanes[0], DMIN);
  const lane = new Array(n).fill(0); let run = [];
  const flush = () => { if (run.length > 1) { run.forEach((id, k) => {
      if (LANE === 'rr') lane[id] = k % L;
      else { const m = run.length, c = (m - 1) / 2, d = Math.abs(k - c); lane[id] = Math.min(L - 1, Math.floor((c - d) * 2 * (L - 1) / Math.max(1, m - 1) + 0.0001)); }  // fan: centro = corsia piu' lontana
    }); } run = []; };
  for (let k = 0; k < n; k++) { const id = idx[k]; if (run.length && ((lons[id] - lons[run[run.length - 1]]) + 360) % 360 >= g0) flush(); run.push(id); } flush();
  // anche un cluster che "chiude il giro" (ultimo + primo) viene gestito dalla spread circolare per corsia
  const ang = new Array(n), ok = [];
  let allok = true;
  for (let l = 0; l < L; l++) {
    const members = lons.map((v, i) => i).filter(i => lane[i] === l);
    const r = spreadPos(members.map(i => lons[i]), gapDeg(g.lanes[l], DMIN));
    if (!r.ok) allok = false; members.forEach((i, j) => ang[i] = r.pos[j]);
  }
  return lons.map((lon, i) => ({ i, lon, lane: lane[i], r: g.lanes[lane[i]], ang: ang[i], ref: g.ref, disp: Math.abs(((ang[i] - lon) % 360 + 540) % 360 - 180), allok }));
}
// -- geometria piana (longitudine = angolo; la y capovolta non cambia distanze) ---------------------------------
const P = (r, a) => [CX + r * Math.cos(a * Math.PI / 180), CY + r * Math.sin(a * Math.PI / 180)];
function segs(m) { const p0 = P(m.ref, m.lon), c = P(m.r, m.ang); const d = Math.hypot(c[0] - p0[0], c[1] - p0[1]); const t = Math.max(0, (d - DR) / (d || 1)); return [p0, [p0[0] + (c[0] - p0[0]) * t, p0[1] + (c[1] - p0[1]) * t], c]; }
function cross(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); const d1 = o(a, b, c), d2 = o(a, b, d), d3 = o(c, d, a), d4 = o(c, d, b); return d1 * d2 < -1e-9 && d3 * d4 < -1e-9; }
function distPtSeg(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1]; const l2 = dx * dx + dy * dy || 1; let t = ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2; t = Math.max(0, Math.min(1, t)); return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy)); }
const STEMMIN = +(process.env.STEMMIN || 0);
// 'greedy': per ogni corpo (ordine di longitudine) sceglie la prima posizione (spostamento minimo, poi corsia piu' esterna)
// tale che: i dischi non si sovrappongono, lo stelo non attraversa un disco gia' posato, nessuno stelo gia' posato
// attraversa il nuovo disco, nessuno stelo incrocia un altro stelo.
function layoutGreedy(lons, ring) {
  const g = GEO[ring], L = g.lanes.length, n = lons.length;
  const idx = lons.map((v, i) => i).sort((a, b) => lons[a] - lons[b]);
  const placed = []; const out = new Array(n);
  const mk = (i, lane, ang) => ({ i, lon: lons[i], lane, r: g.lanes[lane], ang: norm(ang), ref: g.ref });
  const okWith = (m) => { const c = P(m.r, m.ang), sm = segs(m);
    for (const q of placed) { const cq = P(q.r, q.ang), sq = segs(q);
      if (Math.hypot(c[0] - cq[0], c[1] - cq[1]) < 2 * DR + 0.5) return false;
      if (distPtSeg(cq, sm[0], sm[1]) < DR + 0.5) return false;
      if (distPtSeg(c, sq[0], sq[1]) < DR + 0.5) return false;
      if (cross(sm[0], sm[1], sq[0], sq[1])) return false; }
    return true; };
  let allok = true;
  for (const i of idx) { let best = null;
    for (let off = 0; off <= 60 && !best; off += 0.25) for (const sgn of (off === 0 ? [1] : [1, -1])) { for (let lane = 0; lane < L; lane++) {
      const m = mk(i, lane, lons[i] + sgn * off); if (okWith(m)) { best = m; break; } } if (best) break; }
    if (!best) { allok = false; best = mk(i, 0, lons[i]); }
    placed.push(best); out[i] = best; }
  return out.map(m => ({ ...m, disp: Math.abs(((m.ang - m.lon) % 360 + 540) % 360 - 180), allok }));
}
function evaluate(ms, ring) {
  return ms;
}
function check(items) {                       // items = elenco di dischi di UN anello
  let discOverlap = 0, stemCross = 0, stemThruDisc = 0, maxDisp = 0, ringOut = 0;
  for (const m of items) { maxDisp = Math.max(maxDisp, m.disp); }
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    const A_ = items[a], B_ = items[b];
    const ca = P(A_.r, A_.ang), cb = P(B_.r, B_.ang);
    if (Math.hypot(ca[0] - cb[0], ca[1] - cb[1]) < 2 * DR - 0.01) discOverlap++;
    const sa = segs(A_), sb = segs(B_); const need = m => process.env.STEMRULE === "ray" ? (m.r * Math.sin(m.disp * Math.PI / 180) > DR) : (m.disp >= STEMMIN); const dispA = need(A_), dispB = need(B_);
    if (dispA && dispB && cross(sa[0], sa[1], sb[0], sb[1])) stemCross++;
    if (dispA && distPtSeg(cb, sa[0], sa[1]) < DR + 0.5) stemThruDisc++;
    if (dispB && distPtSeg(ca, sb[0], sb[1]) < DR + 0.5) stemThruDisc++;
  }
  return { discOverlap, stemCross, stemThruDisc, maxDisp };
}
function run(label, sets, LANE) {
  const agg = { transit: { n: 0, over: 0, cross: 0, thru: 0, disp: [], bad: 0, nofit: 0 }, natal: { n: 0, over: 0, cross: 0, thru: 0, disp: [], bad: 0, nofit: 0 } };
  for (const s of sets) for (const ring of ['transit', 'natal']) {
    const lons = s[ring]; if (!lons.length) continue;
    const it = LANE === 'greedy' ? layoutGreedy(lons, ring) : layout(lons, ring, LANE); const c = check(it); const a = agg[ring];
    a.n++; a.disp.push(c.maxDisp); if (c.discOverlap) a.over++; if (c.stemCross) a.cross++; if (c.stemThruDisc) a.thru++; if (!it[0].allok) a.nofit++;
  }
  const f = (x, q) => { x = x.slice().sort((a, b) => a - b); return x.length ? x[Math.min(x.length - 1, Math.floor(x.length * q))].toFixed(1) : '-'; };
  for (const ring of ['transit', 'natal']) { const a = agg[ring]; if (!a.n) continue;
    console.log(`${label.padEnd(34)} ${LANE.padEnd(3)} ${ring.padEnd(7)} n=${String(a.n).padStart(5)} discOverlap=${String(a.over).padStart(4)} nofit=${String(a.nofit).padStart(4)} stemCross=${String(a.cross).padStart(4)} stemThruDisc=${String(a.thru).padStart(4)} disp p95=${f(a.disp, .95)} p99=${f(a.disp, .99)} max=${f(a.disp, 1)}`); }
}
// ---- insiemi ---------------------------------------------------------------------------------------------------
const N = +(process.env.N || 3000), t0 = Date.UTC(1950, 0, 1), t1 = Date.UTC(2075, 0, 1);
const rnd = i => t0 + ((i * 2654435761) % 1000003) / 1000003 * (t1 - t0);
const real = [];
for (let i = 0; i < N; i++) { const tr = keys.map(k => E.eclipticLongitude(k, rnd(i))); const nat = keys.map(k => E.eclipticLongitude(k, rnd(i + 7777))); real.push({ transit: tr, natal: nat }); }
const stell = (span, n, a0) => Array.from({ length: n }, (_, i) => norm(a0 + (i * 7919 % 1000) / 1000 * span));
const syn = []; for (const span of (process.env.SPANS || '12,20,30').split(',').map(Number)) for (let a = 0; a < 360; a += 15) syn.push({ transit: stell(span, 10, a), natal: stell(span, 10, a + 7) });
const f1962 = keys.map(k => E.eclipticLongitude(k, Date.UTC(1962, 1, 5, 12)));
const worst1962 = [{ transit: f1962, natal: f1962 }];
// stellium "a ridosso del confine" (taglio a 0/360)
const wrap = []; for (const span of [12, 20, 30]) wrap.push({ transit: stell(span, 10, 360 - span / 2), natal: stell(span, 10, 360 - span / 2) });
console.log('DMIN=' + DMIN + ' N=' + N);
for (const LANE of (process.env.LANES || 'rr,fan,greedy').split(',')) {
  run('reali 1950-2075', real, LANE);
  run('stellium sintetici 12/20/30 x24 rot', syn, LANE);
  run('carta 5 feb 1962 (T=N)', worst1962, LANE);
  run('stellium a cavallo di 0/360', wrap, LANE);
}




