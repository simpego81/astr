const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
const L = ([r, g, b]) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
const panel = [11, 14, 23], bg = [5, 6, 12], fg = [230, 233, 242];
const mix = (c, a) => c.map((v, i) => Math.round(v * a + panel[i] * (1 - a)));
// find brightest-but-distinct aspect colours with >=3:1 at alpha 0.55
const cand = {
  congiunzione: [[255, 150, 70], [255, 165, 90], [255, 175, 110]],
  sestile: [[80, 210, 130], [95, 220, 145], [110, 230, 160]],
  quadrato: [[255, 110, 110], [255, 130, 130], [255, 145, 145]],
  trigono: [[95, 175, 255], [110, 185, 255], [125, 195, 255]],
  opposizione: [[200, 150, 255], [210, 165, 255], [220, 175, 255]]
};
for (const [k, list] of Object.entries(cand)) {
  for (const c of list) {
    const a55 = cr(mix(c, 0.55), panel), a75 = cr(mix(c, 0.75), panel), a100 = cr(c, panel);
    if (a55 >= 3 && a75 >= 3 && a100 >= 3) { console.log(k.padEnd(14), 'rgb(' + c.join(',') + ')', 'a.55', a55.toFixed(2), 'a.75', a75.toFixed(2), 'a1', a100.toFixed(2)); break; }
  }
}
// text on panel
console.log('fg/panel', cr(fg, panel).toFixed(2), 'muted a4abc0', cr([164, 171, 192], panel).toFixed(2), 'muted 8b93ad', cr([139, 147, 173], panel).toFixed(2));
console.log('ring #5a6280', cr([90, 98, 128], panel).toFixed(2), 'ring #6b7391', cr([107, 115, 145], panel).toFixed(2), 'ring #7a82a0', cr([122, 130, 160], panel).toFixed(2));
console.log('accent 6aa8ff', cr([106, 168, 255], panel).toFixed(2), 'ok 5fd18b', cr([95, 209, 139], panel).toFixed(2), 'warn f0c060', cr([240, 192, 96], panel).toFixed(2), 'err f08a8a', cr([240, 138, 138], panel).toFixed(2));
console.log('disc natal fill/outline: outline #b18cff', cr([177, 140, 255], panel).toFixed(2), 'trans outline #6aa8ff', cr([106, 168, 255], panel).toFixed(2));
console.log('sector outline neutral #7a82a0 on panel', cr([122, 130, 160], panel).toFixed(2));