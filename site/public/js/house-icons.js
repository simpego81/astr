/* ============================================================================
 * house-icons.js (cycle 004, D4) — 12 pittogrammi SVG inline per le cuspidi
 * delle case (AC-212). Stroke-only, fill none, currentColor, viewBox 24x24.
 * Pure data + builder: nessun DOM richiesto per i test (il builder viene
 * chiamato solo dal rendering). Icone DISEGNATE, non glifi unicode: il vincolo
 * anti-emoji del ciclo 001 (AC-58/D-004) resta rispettato per costruzione.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  var ICONS = [
    { n: 1, roman: 'I', name: 'Casa I', meaning: 'Io e identit\u00e0', paths: [
      'M12 3.5 A3.4 3.4 0 1 1 11.99 3.5',           /* testa: cerchio */
      'M12 10.5 C12 9 12 9 12 9',                   /* collo (aggancio visivo) */
      'M6.5 21 C6.5 14.5 17.5 14.5 17.5 21'         /* spalle */
    ] },
    { n: 2, roman: 'II', name: 'Casa II', meaning: 'Risorse e valori', paths: [
      'M12 4.5 A7.5 7.5 0 1 1 11.99 4.5',
      'M12 8.5 A3.2 3.2 0 1 1 11.99 8.5'
    ] },
    { n: 3, roman: 'III', name: 'Casa III', meaning: 'Comunicazione e scambi', paths: [
      'M3.5 8.5 H17.5', 'M14.5 5.5 L18 8.5 L14.5 11.5',
      'M20.5 15.5 H6.5', 'M9.5 12.5 L6 15.5 L9.5 18.5'
    ] },
    { n: 4, roman: 'IV', name: 'Casa IV', meaning: 'Radici e famiglia', paths: [
      'M4 12 L12 4.5 L20 12',
      'M6.5 10.5 V20 H17.5 V10.5'
    ] },
    { n: 5, roman: 'V', name: 'Casa V', meaning: 'Creativit\u00e0 e piacere', paths: [
      'M12 3 L13.9 10.1 L21 12 L13.9 13.9 L12 21 L10.1 13.9 L3 12 L10.1 10.1 Z'
    ] },
    { n: 6, roman: 'VI', name: 'Casa VI', meaning: 'Servizio e salute', paths: [
      'M12 21 V11.5',
      'M12 12.5 C12 8.5 8.5 7 5.5 7 C5.5 11 8.5 12.5 12 12.5',
      'M12 16.5 C12 13 15.5 11.5 18.5 11.5 C18.5 15.5 15.5 16.5 12 16.5'
    ] },
    { n: 7, roman: 'VII', name: 'Casa VII', meaning: 'Relazioni e accordi', paths: [
      'M9.2 12 A5 5 0 1 1 9.19 12',
      'M14.8 12 A5 5 0 1 1 14.79 12'
    ] },
    { n: 8, roman: 'VIII', name: 'Casa VIII', meaning: 'Trasformazione e profondit\u00e0', paths: [
      'M12 4.5 V19.5',
      'M10.8 9 C5 3.5 3 8.5 7 11.5 C4.5 13 6.5 19 10.8 15.5',
      'M13.2 9 C19 3.5 21 8.5 17 11.5 C19.5 13 17.5 19 13.2 15.5'
    ] },
    { n: 9, roman: 'IX', name: 'Casa IX', meaning: 'Esplorazione e senso', paths: [
      'M12 4 A8 8 0 1 1 11.99 4',
      'M12 6.8 L14.3 12 L12 17.2 L9.7 12 Z'
    ] },
    { n: 10, roman: 'X', name: 'Casa X', meaning: 'Vocazione e carriera', paths: [
      'M3 20 L9.5 8.5 L12.3 12.2 L15 7.5 L21 20 Z',
      'M15 7.5 V2.8 L18.2 4 L15 5.2'
    ] },
    { n: 11, roman: 'XI', name: 'Casa XI', meaning: 'Comunit\u00e0 e progetti', paths: [
      'M5.5 17 A2.1 2.1 0 1 1 5.49 17',
      'M12 6.5 A2.1 2.1 0 1 1 11.99 6.5',
      'M18.5 16 A2.1 2.1 0 1 1 18.49 16',
      'M7.2 15.5 L10.4 8.6', 'M13.7 8.4 L17.1 14.7', 'M7.6 17.3 L16.4 16.6'
    ] },
    { n: 12, roman: 'XII', name: 'Casa XII', meaning: 'Inconscio e interiorit\u00e0', paths: [
      'M3 9 C6 5.5 9 12.5 12 9 C15 5.5 18 12.5 21 9',
      'M3 16 C6 12.5 9 19.5 12 16 C15 12.5 18 19.5 21 16'
    ] }
  ];

  function byNumber(n) { return ICONS[n - 1] || null; }

  /* builds the icon group at (x,y), size s, in an SVG context with helper svg() */
  function buildIcon(icon, x, y, s, svgHelper) {
    var g = svgHelper('g', {
      'class': 'house-icon', 'data-house': String(icon.n),
      transform: 'translate(' + x.toFixed(2) + ',' + y.toFixed(2) + ') scale(' + (s / 24).toFixed(4) + ')'
    });
    for (var i = 0; i < icon.paths.length; i++) {
      g.appendChild(svgHelper('path', { d: icon.paths[i], fill: 'none', 'stroke-width': '1.9', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }));
    }
    return g;
  }

  Astr.houseIcons = { ICONS: ICONS, byNumber: byNumber, buildIcon: buildIcon };
})(globalThis.Astr || (globalThis.Astr = {}));
