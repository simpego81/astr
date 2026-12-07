/* Cycle 002 Step 9 — WCAG contrast audit of the shipped dark palette.
 * Pure arithmetic over the exact values written in src/page.css + src/data.js
 * (AC-115 text >=4.5:1, AC-116 non-text >=3:1). Run: node step9-contrast.mjs */
const lin = c => { c /= 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const over = (fg, bg, a) => fg.map((v, i) => Math.round(v * a + bg[i] * (1 - a)));
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

const panel = [11, 14, 23], bg = [5, 6, 12], fg = [230, 233, 242], muted = [164, 171, 192];
const ring = [122, 130, 160], line = [42, 49, 66], accent = [106, 168, 255], accentInk = [5, 6, 12];
const warn = [240, 192, 96], err = [240, 138, 138], ok = [95, 209, 139];
const natal = [177, 140, 255], trans = [106, 168, 255];
const noticeBg = [36, 29, 8], noticeFg = [242, 223, 160];
const bannerBg = [90, 26, 22], bannerFg = [255, 217, 212];
const stale1 = [111, 28, 28], stale2 = [79, 18, 18], staleFg = [255, 226, 221];
const discNatal = [22, 32, 58], discTrans = [28, 23, 48];

const ELEM = { fuoco: [[255, 75, 30], [255, 75, 30]], terra: [[120, 155, 65], [120, 155, 65]], aria: [[255, 225, 70], [255, 225, 70]], acqua: [[60, 110, 255], [89, 132, 255]] };
const ASP = { congiunzione: [255, 150, 70], sestile: [80, 210, 130], quadrato: [255, 130, 130], trigono: [95, 175, 255], opposizione: [200, 150, 255] };

let pass = 0, fail = 0;
const okp = (label, cond, detail) => { (cond ? pass++ : fail++); console.log((cond ? 'PASS' : 'FAIL') + '  ' + label + (detail ? '   [' + detail + ']' : '')); };

console.log('--- AC-115 TEXT >= 4.5:1 on its background ---');
for (const [name, c] of Object.entries({ fg, muted, warn, err, ok, accent })) {
  okp('text ' + name + ' on panel', cr(c, panel) >= 4.5, cr(c, panel).toFixed(2));
}
okp('text fg on page bg', cr(fg, bg) >= 4.5, cr(fg, bg).toFixed(2));
for (const [k, [base, ink]] of Object.entries(ELEM)) {
  const fill = over(base, panel, 0.18);
  okp('sign ink ' + k + ' on sector fill(0.18)', cr(ink, fill) >= 4.5, cr(ink, fill).toFixed(2) + ' fill=' + hex(fill));
  okp('sign ink ' + k + ' on panel', cr(ink, panel) >= 4.5, cr(ink, panel).toFixed(2));
}
okp('disc glyph fg on natal disc fill', cr(fg, discNatal) >= 4.5, cr(fg, discNatal).toFixed(2));
okp('disc glyph fg on trans disc fill', cr(fg, discTrans) >= 4.5, cr(fg, discTrans).toFixed(2));
okp('notice text on notice bg', cr(noticeFg, noticeBg) >= 4.5, cr(noticeFg, noticeBg).toFixed(2));
okp('banner text on banner bg', cr(bannerFg, bannerBg) >= 4.5, cr(bannerFg, bannerBg).toFixed(2));
okp('stale text on stripe #6f1c1c', cr(staleFg, stale1) >= 4.5, cr(staleFg, stale1).toFixed(2));
okp('stale text on stripe #4f1212', cr(staleFg, stale2) >= 4.5, cr(staleFg, stale2).toFixed(2));
okp('button label accent-ink on accent', cr(accentInk, accent) >= 4.5, cr(accentInk, accent).toFixed(2));
okp('tabs active label accent-ink on accent', cr(accentInk, accent) >= 4.5, cr(accentInk, accent).toFixed(2));
okp('tight row fg on rgba(255,150,70,.14) over panel', cr(fg, over([255, 150, 70], panel, 0.14)) >= 4.5, cr(fg, over([255, 150, 70], panel, 0.14)).toFixed(2));
okp('selected row fg on rgba(106,168,255,.16) over panel', cr(fg, over([106, 168, 255], panel, 0.16)) >= 4.5, cr(fg, over([106, 168, 255], panel, 0.16)).toFixed(2));
okp('table header fg on panel2', cr(fg, [18, 23, 39]) >= 4.5, cr(fg, [18, 23, 39]).toFixed(2));

console.log('--- AC-116 NON-TEXT >= 3:1 (lines, outlines, rings, aspect colours) ---');
okp('ring colour on panel', cr(ring, panel) >= 3, cr(ring, panel).toFixed(2));
okp('natal outline on panel', cr(natal, panel) >= 3, cr(natal, panel).toFixed(2));
okp('trans outline on panel', cr(trans, panel) >= 3, cr(trans, panel).toFixed(2));
okp('sector outline fuoco on panel', cr(ELEM.fuoco[0], panel) >= 3, cr(ELEM.fuoco[0], panel).toFixed(2));
okp('sector outline terra on panel', cr(ELEM.terra[0], panel) >= 3, cr(ELEM.terra[0], panel).toFixed(2));
okp('sector outline aria on panel', cr(ELEM.aria[0], panel) >= 3, cr(ELEM.aria[0], panel).toFixed(2));
okp('sector outline acqua on panel', cr(ELEM.acqua[0], panel) >= 3, cr(ELEM.acqua[0], panel).toFixed(2));
for (const [k, c] of Object.entries(ASP)) {
  okp('aspect ' + k + ' at opacity 0.55', cr(over(c, panel, 0.55), panel) >= 3, cr(over(c, panel, 0.55), panel).toFixed(2));
  okp('aspect ' + k + ' at opacity 1.0', cr(c, panel) >= 3, cr(c, panel).toFixed(2));
}
/* measured in Edge 157 headless by step9-measure.html (getImageData max alpha):
   82/255 = 0.322 with the offscreen-composite layer (AC-120b cap 0.35). */
okp('canvas particle alpha cap <= 0.35 (AC-120b)', 82 / 255 <= 0.35, (82 / 255).toFixed(3));

console.log('--- ' + pass + ' PASS / ' + fail + ' FAIL ---');