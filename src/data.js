/* ============================================================================
 * C1 — Reference data (L0). Pure constants. No DOM, no clock, no network.
 *
 * Description source for this cycle: an Italian keyword table DERIVED from the
 * English Wikipedia article on astrological aspects and related pages
 * (CC BY-SA 4.0). The page carries attribution and a share-alike notice.
 * The describer returns {text, nature, source}; the row carries data-source.
 * This is the pluggable-source seam: a later source replaces KEYWORDS + SOURCE
 * without touching the describer's call sites. No second "voice" is built.
 * ========================================================================== */
(function (Astr) {
  'use strict';

  /* --- Signs, in zodiacal order, starting at 0 deg Aries ------------------- */
  var SIGNS = [
    { key: 'Ariete',      glyph: '\u2648', start: 0   },
    { key: 'Toro',        glyph: '\u2649', start: 30  },
    { key: 'Gemelli',     glyph: '\u264A', start: 60  },
    { key: 'Cancro',      glyph: '\u264B', start: 90  },
    { key: 'Leone',       glyph: '\u264C', start: 120 },
    { key: 'Vergine',     glyph: '\u264D', start: 150 },
    { key: 'Bilancia',    glyph: '\u264E', start: 180 },
    { key: 'Scorpione',   glyph: '\u264F', start: 210 },
    { key: 'Sagittario',  glyph: '\u2650', start: 240 },
    { key: 'Capricorno',  glyph: '\u2651', start: 270 },
    { key: 'Acquario',    glyph: '\u2652', start: 300 },
    { key: 'Pesci',       glyph: '\u2653', start: 330 }
  ];

  /* --- Element / mode taxonomy (cycle 002, D9/D10) ----------------------- *
   * One source of truth for element colour (AC-105a) and mode. Index order is
   * the real zodiacal order: Ariete fuoco, Toro terra, Gemelli aria, Cancro
   * acqua, ... (element = sign index % 4) and Ariete cardinale, Toro fissa,
   * Gemelli mutevole, ... (mode = sign index % 3). rgb = fill/outline colour;
   * ink = the colour used for TEXT on the sector fill (WCAG-checked on the
   * dark panel, cycle 002 Step 7).                                         */
  var ELEMENTS = [
    { key: 'fuoco', label: 'Fuoco', rgb: [255, 75, 30],  ink: [255, 75, 30]  },
    { key: 'terra', label: 'Terra', rgb: [120, 155, 65], ink: [120, 155, 65] },
    { key: 'aria',  label: 'Aria',  rgb: [255, 225, 70], ink: [255, 225, 70] },
    { key: 'acqua', label: 'Acqua', rgb: [60, 110, 255], ink: [89, 132, 255] }
  ];
  var MODES = [
    { key: 'cardinale', label: 'Cardinale' },
    { key: 'fissa',     label: 'Fissa' },
    { key: 'mutevole',  label: 'Mutevole' }
  ];
  /* Attach element/mode index to every sign from the single order above. */
  for (var _si = 0; _si < SIGNS.length; _si++) {
    SIGNS[_si].element = _si % 4;
    SIGNS[_si].mode = _si % 3;
  }

  /* --- Transiting bodies (10) -------------------------------------------- */
  /* D10 (cycle 002): the 1-10 disc numbers are gone; the body glyph is the
   * marker in the wheel and the table (AC-101/AC-102).                     */
  var BODIES = [
    { key: 'Sole',     glyph: '\u2609' },
    { key: 'Luna',     glyph: '\u263D' },
    { key: 'Mercurio', glyph: '\u263F' },
    { key: 'Venere',   glyph: '\u2640' },
    { key: 'Marte',    glyph: '\u2642' },
    { key: 'Giove',    glyph: '\u2643' },
    { key: 'Saturno',  glyph: '\u2644' },
    { key: 'Urano',    glyph: '\u2645' },
    { key: 'Nettuno',  glyph: '\u2646' },
    { key: 'Plutone',  glyph: '\u2647' }
  ];

  /* --- Natal-only points (when birth time is known) ---------------------- */
  /* AC/MC are NOT discs (D18): they are labelled ticks. Their label is text. */
  var POINTS = [
    { key: 'Ascendente',  glyph: 'AC' },
    { key: 'Medio Cielo', glyph: 'MC' }
  ];

  /* --- Ptolemaic aspects (A7) -------------------------------------------- */
  var ASPECTS = [
    { key: 'congiunzione', angle: 0,   glyph: '\u260C', natura: 'dipende', verbo: '\u00e8 in' },
    { key: 'sestile',      angle: 60,  glyph: '\u26B9', natura: 'fluida',  verbo: 'forma un' },
    { key: 'quadrato',     angle: 90,  glyph: '\u25A1', natura: 'tesa',    verbo: 'forma un' },
    { key: 'trigono',      angle: 120, glyph: '\u25B3', natura: 'fluida',  verbo: 'forma un' },
    { key: 'opposizione',  angle: 180, glyph: '\u260D', natura: 'tesa',    verbo: 'forma un' }
  ];

  /* --- Orbs by transiting body (A8, an operator-confirmable convention) -- */
  var ORBS = {
    'Luna': 1,
    'Sole': 2, 'Mercurio': 2, 'Venere': 2, 'Marte': 2,
    'Giove': 3, 'Saturno': 3, 'Urano': 3, 'Nettuno': 3, 'Plutone': 3
  };
  /* --- Keyword table (AC-33). Source: English Wikipedia (CC BY-SA 4.0). -- */
  var KEYWORDS = {
    points: {
      'Sole':        { funzione: 'identit\u00e0 e volont\u00e0', tone: 'dinamico' },
      'Luna':        { funzione: 'emozioni e bisogno di sicurezza', tone: 'stabilizzante' },
      'Mercurio':    { funzione: 'pensiero e comunicazione', tone: 'dinamico' },
      'Venere':      { funzione: 'affetti e valori', tone: 'stabilizzante' },
      'Marte':       { funzione: 'energia e azione', tone: 'dinamico' },
      'Giove':       { funzione: 'espansione e senso', tone: 'espansivo' },
      'Saturno':     { funzione: 'struttura e limite', tone: 'stabilizzante' },
      'Urano':       { funzione: 'innovazione e rottura', tone: 'trasformativo' },
      'Nettuno':     { funzione: 'dissoluzione e ispirazione', tone: 'trasformativo' },
      'Plutone':     { funzione: 'potere e trasformazione profonda', tone: 'trasformativo' },
      'Ascendente':  { funzione: 'modo di apparire e punto di partenza', tone: 'stabilizzante' },
      'Medio Cielo': { funzione: 'vocazione e direzione pubblica', tone: 'stabilizzante' }
    }
  };

  /* Combined tone for a conjunction (AC-33 "depends on the bodies"). */
  function conjunctionOutcome(toneA, toneB) {
    if (toneA === 'trasformativo' || toneB === 'trasformativo') { return 'intensa'; }
    if (toneA === toneB) { return 'coerente'; }
    return 'dinamica';
  }

  /* --- Description source descriptor (the pluggable seam) ---------------- */
  var SOURCE = {
    id: 'wikipedia-en-astrology',
    label: 'Lessico astrologico derivato da Wikipedia (inglese) \u2014 CC BY-SA 4.0',
    url: 'https://en.wikipedia.org/wiki/Astrological_aspect',
    notice: 'I testi descrittivi di questa pagina sono opere derivate da voci di Wikipedia in inglese, ' +
            'distribuite con licenza CC BY-SA 4.0 (condividi allo stesso modo).'
  };

  /* --- Bundled place list (AC-09): one row supplies name + lat + lon + tz.
   * Coordinates are city-centre approximations; timezone names are IANA and
   * each is validated against Intl on load. The Destroyer (P9) requires an
   * independent cross-check of every zone row at Step 9; rows are therefore
   * kept to well-known places. ------------------------------------------------- */
  var PLACES = [
    /* Italia (Europe/Rome) */
    ['Roma', 'Italia', 41.9028, 12.4964, 'Europe/Rome'],
    ['Milano', 'Italia', 45.4642, 9.1900, 'Europe/Rome'],
    ['Napoli', 'Italia', 40.8518, 14.2681, 'Europe/Rome'],
    ['Torino', 'Italia', 45.0703, 7.6869, 'Europe/Rome'],
    ['Palermo', 'Italia', 38.1157, 13.3615, 'Europe/Rome'],
    ['Genova', 'Italia', 44.4056, 8.9463, 'Europe/Rome'],
    ['Bologna', 'Italia', 44.4949, 11.3426, 'Europe/Rome'],
    ['Firenze', 'Italia', 43.7696, 11.2558, 'Europe/Rome'],
    ['Bari', 'Italia', 41.1171, 16.8719, 'Europe/Rome'],
    ['Catania', 'Italia', 37.5079, 15.0830, 'Europe/Rome'],
    ['Venezia', 'Italia', 45.4408, 12.3155, 'Europe/Rome'],
    ['Verona', 'Italia', 45.4384, 10.9916, 'Europe/Rome'],
    ['Messina', 'Italia', 38.1938, 15.5540, 'Europe/Rome'],
    ['Padova', 'Italia', 45.4064, 11.8768, 'Europe/Rome'],
    ['Trieste', 'Italia', 45.6495, 13.7768, 'Europe/Rome'],
    ['Brescia', 'Italia', 45.5416, 10.2118, 'Europe/Rome'],
    ['Parma', 'Italia', 44.8015, 10.3279, 'Europe/Rome'],
    ['Prato', 'Italia', 43.8777, 11.1022, 'Europe/Rome'],
    ['Modena', 'Italia', 44.6471, 10.9252, 'Europe/Rome'],
    ['Reggio Calabria', 'Italia', 38.1113, 15.6616, 'Europe/Rome'],
    ['Reggio Emilia', 'Italia', 44.6989, 10.6297, 'Europe/Rome'],
    ['Perugia', 'Italia', 43.1122, 12.3888, 'Europe/Rome'],
    ['Ravenna', 'Italia', 44.4184, 12.2035, 'Europe/Rome'],
    ['Livorno', 'Italia', 43.5485, 10.3106, 'Europe/Rome'],
    ['Cagliari', 'Italia', 39.2238, 9.1217, 'Europe/Rome'],
    ['Foggia', 'Italia', 41.4622, 15.5446, 'Europe/Rome'],
    ['Rimini', 'Italia', 44.0678, 12.5695, 'Europe/Rome'],
    ['Salerno', 'Italia', 40.6824, 14.7681, 'Europe/Rome'],
    ['Ferrara', 'Italia', 44.8381, 11.6198, 'Europe/Rome'],
    ['Sassari', 'Italia', 40.7259, 8.5557, 'Europe/Rome'],
    ['Siracusa', 'Italia', 37.0755, 15.2866, 'Europe/Rome'],
    ['Pescara', 'Italia', 42.4618, 14.2161, 'Europe/Rome'],
    ['Monza', 'Italia', 45.5845, 9.2744, 'Europe/Rome'],
    ['Bergamo', 'Italia', 45.6983, 9.6773, 'Europe/Rome'],
    ['Trento', 'Italia', 46.0679, 11.1211, 'Europe/Rome'],
    ['Vicenza', 'Italia', 45.5455, 11.5354, 'Europe/Rome'],
    ['Bolzano', 'Italia', 46.4983, 11.3548, 'Europe/Rome'],
    ['Novara', 'Italia', 45.4469, 8.6222, 'Europe/Rome'],
    ['Udine', 'Italia', 46.0711, 13.2346, 'Europe/Rome'],
    ['Treviso', 'Italia', 45.6669, 12.2430, 'Europe/Rome'],
    ['Ancona', 'Italia', 43.6158, 13.5189, 'Europe/Rome'],
    ['Pisa', 'Italia', 43.7228, 10.4017, 'Europe/Rome'],
    ['Catanzaro', 'Italia', 38.9098, 16.5876, 'Europe/Rome'],
    ['Potenza', 'Italia', 40.6403, 15.8056, 'Europe/Rome'],
    ['Campobasso', 'Italia', 41.5603, 14.6627, 'Europe/Rome'],
    ['L\'Aquila', 'Italia', 42.3498, 13.3995, 'Europe/Rome'],
    ['Aosta', 'Italia', 45.7370, 7.3201, 'Europe/Rome'],
    ['Cosenza', 'Italia', 39.2983, 16.2537, 'Europe/Rome'],
    ['Taranto', 'Italia', 40.4644, 17.2470, 'Europe/Rome'],
    ['Lucca', 'Italia', 43.8430, 10.5058, 'Europe/Rome'],
    ['Siena', 'Italia', 43.3188, 11.3308, 'Europe/Rome'],
    ['La Spezia', 'Italia', 44.1024, 9.8240, 'Europe/Rome'],
    ['Savona', 'Italia', 44.3091, 8.4772, 'Europe/Rome'],
    ['Asti', 'Italia', 44.9000, 8.2064, 'Europe/Rome'],
    ['Alessandria', 'Italia', 44.9129, 8.6151, 'Europe/Rome'],
    ['Cuneo', 'Italia', 44.3845, 7.5427, 'Europe/Rome'],
    ['Varese', 'Italia', 45.8206, 8.8251, 'Europe/Rome'],
    ['Como', 'Italia', 45.8081, 9.0852, 'Europe/Rome'],
    ['Mantova', 'Italia', 45.1564, 10.7914, 'Europe/Rome'],
    ['Cremona', 'Italia', 45.1332, 10.0227, 'Europe/Rome'],
    ['Pavia', 'Italia', 45.1847, 9.1582, 'Europe/Rome'],
    ['Piacenza', 'Italia', 45.0526, 9.6929, 'Europe/Rome'],
    ['Sondrio', 'Italia', 46.1696, 9.8788, 'Europe/Rome'],
    /* Capitali europee */
    ['Parigi', 'Francia', 48.8566, 2.3522, 'Europe/Paris'],
    ['Londra', 'Regno Unito', 51.5074, -0.1278, 'Europe/London'],
    ['Berlino', 'Germania', 52.5200, 13.4050, 'Europe/Berlin'],
    ['Madrid', 'Spagna', 40.4168, -3.7038, 'Europe/Madrid'],
    ['Lisbona', 'Portogallo', 38.7223, -9.1393, 'Europe/Lisbon'],
    ['Amsterdam', 'Paesi Bassi', 52.3676, 4.9041, 'Europe/Amsterdam'],
    ['Bruxelles', 'Belgio', 50.8503, 4.3517, 'Europe/Brussels'],
    ['Vienna', 'Austria', 48.2082, 16.3738, 'Europe/Vienna'],
    ['Berna', 'Svizzera', 46.9480, 7.4474, 'Europe/Zurich'],
    ['Praga', 'Repubblica Ceca', 50.0755, 14.4378, 'Europe/Prague'],
    ['Varsavia', 'Polonia', 52.2297, 21.0122, 'Europe/Warsaw'],
    ['Budapest', 'Ungheria', 47.4979, 19.0402, 'Europe/Budapest'],
    ['Atene', 'Grecia', 37.9838, 23.7275, 'Europe/Athens'],
    ['Bucarest', 'Romania', 44.4268, 26.1025, 'Europe/Bucharest'],
    ['Sofia', 'Bulgaria', 42.6977, 23.3219, 'Europe/Sofia'],
    ['Belgrado', 'Serbia', 44.7866, 20.4489, 'Europe/Belgrade'],
    ['Zagabria', 'Croazia', 45.8150, 15.9819, 'Europe/Zagreb'],
    ['Lubiana', 'Slovenia', 46.0569, 14.5058, 'Europe/Ljubljana'],
    ['Sarajevo', 'Bosnia ed Erzegovina', 43.8563, 18.4131, 'Europe/Sarajevo'],
    ['Skopje', 'Macedonia del Nord', 41.9981, 21.4254, 'Europe/Skopje'],
    ['Tirana', 'Albania', 41.3275, 19.8187, 'Europe/Tirane'],
    ['Copenaghen', 'Danimarca', 55.6761, 12.5683, 'Europe/Copenhagen'],
    ['Stoccolma', 'Svezia', 59.3293, 18.0686, 'Europe/Stockholm'],
    ['Oslo', 'Norvegia', 59.9139, 10.7522, 'Europe/Oslo'],
    ['Helsinki', 'Finlandia', 60.1699, 24.9384, 'Europe/Helsinki'],
    ['Reykjavik', 'Islanda', 64.1466, -21.9426, 'Atlantic/Reykjavik'],
    ['Dublino', 'Irlanda', 53.3498, -6.2603, 'Europe/Dublin'],
    ['Mosca', 'Russia', 55.7558, 37.6173, 'Europe/Moscow'],
    ['Kiev', 'Ucraina', 50.4501, 30.5234, 'Europe/Kyiv'],
    ['Istanbul', 'Turchia', 41.0082, 28.9784, 'Europe/Istanbul'],
    /* Americhe */
    ['New York', 'Stati Uniti', 40.7128, -74.0060, 'America/New_York'],
    ['Washington', 'Stati Uniti', 38.9072, -77.0369, 'America/New_York'],
    ['Los Angeles', 'Stati Uniti', 34.0522, -118.2437, 'America/Los_Angeles'],
    ['Chicago', 'Stati Uniti', 41.8781, -87.6298, 'America/Chicago'],
    ['Toronto', 'Canada', 43.6532, -79.3832, 'America/Toronto'],
    ['Citt\u00e0 del Messico', 'Messico', 19.4326, -99.1332, 'America/Mexico_City'],
    ['San Paolo', 'Brasile', -23.5505, -46.6333, 'America/Sao_Paulo'],
    ['Buenos Aires', 'Argentina', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
    ['Santiago', 'Cile', -33.4489, -70.6693, 'America/Santiago'],
    ['Lima', 'Per\u00f9', -12.0464, -77.0428, 'America/Lima'],
    /* Africa */
    ['Il Cairo', 'Egitto', 30.0444, 31.2357, 'Africa/Cairo'],
    ['Casablanca', 'Marocco', 33.5731, -7.5898, 'Africa/Casablanca'],
    ['Lagos', 'Nigeria', 6.5244, 3.3792, 'Africa/Lagos'],
    ['Nairobi', 'Kenya', -1.2921, 36.8219, 'Africa/Nairobi'],
    ['Johannesburg', 'Sudafrica', -26.2041, 28.0473, 'Africa/Johannesburg'],
    /* Asia e Oceania */
    ['Tokyo', 'Giappone', 35.6762, 139.6503, 'Asia/Tokyo'],
    ['Pechino', 'Cina', 39.9042, 116.4074, 'Asia/Shanghai'],
    ['Shanghai', 'Cina', 31.2304, 121.4737, 'Asia/Shanghai'],
    ['Hong Kong', 'Cina', 22.3193, 114.1694, 'Asia/Hong_Kong'],
    ['Singapore', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'],
    ['Seoul', 'Corea del Sud', 37.5665, 126.9780, 'Asia/Seoul'],
    ['Nuova Delhi', 'India', 28.6139, 77.2090, 'Asia/Kolkata'],
    ['Mumbai', 'India', 19.0760, 72.8777, 'Asia/Kolkata'],
    ['Dubai', 'Emirati Arabi Uniti', 25.2048, 55.2708, 'Asia/Dubai'],
    ['Teheran', 'Iran', 35.6892, 51.3890, 'Asia/Tehran'],
    ['Sydney', 'Australia', -33.8688, 151.2093, 'Australia/Sydney'],
    ['Melbourne', 'Australia', -37.8136, 144.9631, 'Australia/Melbourne'],
    ['Auckland', 'Nuova Zelanda', -36.8485, 174.7633, 'Pacific/Auckland']
  ];

  /* --- Bitcoin-style flat lookup helpers (built once, frozen) ------------ */
  function indexByKey(list) {
    var m = Object.create(null);
    for (var i = 0; i < list.length; i++) { m[list[i].key] = list[i]; }
    return m;
  }
  Astr.data = {
    SIGNS: SIGNS,
    ELEMENTS: ELEMENTS,
    MODES: MODES,
    BODIES: BODIES,
    POINTS: POINTS,
    ASPECTS: ASPECTS,
    ORBS: ORBS,
    KEYWORDS: KEYWORDS,
    SOURCE: SOURCE,
    PLACES: PLACES,
    BODY_BY_KEY: indexByKey(BODIES),
    ASPECT_BY_KEY: indexByKey(ASPECTS),
    conjunctionOutcome: conjunctionOutcome
  };
})(globalThis.Astr || (globalThis.Astr = {}));