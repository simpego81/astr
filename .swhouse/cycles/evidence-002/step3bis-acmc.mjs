// Step 3 bis: AC e MC come tacche con etichetta fuori dalla fascia dei segni (AC-136).
// 1) separazione angolare AC-MC su tutto il dominio (lat 0..66.4, ARMC 0..360)
// 2) etichetta orizzontale 11u grassetto (AC 14.4u, MC 17.4u larghe, misurate in Edge 157) a raggio rc(theta)=Rout+1+hw|cos|+hh|sin|
//    deve stare nel viewBox 640 (margine 1u), fuori dalla fascia (margine 1u), e non toccare l'altra etichetta.
import { loadCore } from 'file:///C:/projects/astr/tests/harness.mjs';
const A = loadCore(); const H = A.houses;
const ROUT = 300, VB0 = 0, VB1 = 640, HH = 6.5, WAC = 14.4, WMC = 17.4;
const ms = Date.UTC(2026, 10, 15, 9, 30);
function lab(theta, w){ const t=theta*Math.PI/180, hw=w/2; const rc=ROUT+1+hw*Math.abs(Math.cos(t))+HH*Math.abs(Math.sin(t));
  const cx=320+rc*Math.cos(t), cy=320-rc*Math.sin(t); return {cx,cy,hw,hh:HH,rc}; }
function overlap(a,b,m){ return Math.abs(a.cx-b.cx) < a.hw+b.hw+m && Math.abs(a.cy-b.cy) < a.hh+b.hh+m; }
let minSep = 1e9, minAt = null, n = 0, bad = 0, badViewBox = 0, worstVB = 1e9, sepHist = {};
for (const lat of [0, 20, 45, 55, 60, 63, 65, 66.4, -45, -65]) {
  for (let lon = 0; lon < 360; lon += 0.5) {
    const h = H.computeHouses(ms, lat, lon); if (h.status !== 'ok') continue;
    const sep = Math.abs(((h.mc - h.asc) % 360 + 540) % 360 - 180);
    if (sep < minSep) { minSep = sep; minAt = { lat, lon, asc: +h.asc.toFixed(1), mc: +h.mc.toFixed(1) }; }
    const thAC = 180, thMC = 180 + (h.mc - h.asc);
    const a = lab(thAC, WAC), b = lab(thMC, WMC); n++;
    if (overlap(a, b, 1)) bad++;
    for (const l of [a, b]) { const s = Math.min(l.cx - l.hw - VB0, l.cy - l.hh - VB0, VB1 - (l.cx + l.hw), VB1 - (l.cy + l.hh)); worstVB = Math.min(worstVB, s); if (s < 1) badViewBox++; }
    const key = Math.floor(sep / 10) * 10; sepHist[key] = (sepHist[key] || 0) + 1;
  }
}
console.log('AC-MC min separation (deg):', minSep.toFixed(2), JSON.stringify(minAt), 'over', n, 'cases');
console.log('histogram of separation by 10deg bin:', JSON.stringify(sepHist));
console.log('label overlap cases (1u margin):', bad, '/', n);
console.log('label outside viewBox (<1u margin) cases:', badViewBox, ' worst margin to viewBox edge (u):', worstVB.toFixed(2));
// scansione fine di theta: la formula rc(theta) tiene l'etichetta fuori dalla fascia?
let worstBand = 1e9; for (let t = 0; t < 360; t += 0.25) for (const w of [WAC, WMC]) { const l = lab(t, w);
  const c = Math.cos(t * Math.PI / 180), s = Math.sin(t * Math.PI / 180); const ox = l.cx - 320, oy = -(l.cy - 320);
  // distanza dall'origine al rettangolo (AABB in coordinate schermo)
  const dx = Math.max(Math.abs(l.cx - 320) - l.hw, 0), dy = Math.max(Math.abs(l.cy - 320) - l.hh, 0); const d = Math.hypot(dx, dy); worstBand = Math.min(worstBand, d - ROUT); }
console.log('label-to-band clearance, worst over theta (u):', worstBand.toFixed(2));


