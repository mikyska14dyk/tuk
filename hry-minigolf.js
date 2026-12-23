/* Minigolf — 6 jamek na partii ze zásoby 46 (dalších 17 starých verzí je jen pro rozehrané hry; výběr semínkem ve stavu hry, viz pickCourse), na tahy (viz hry/SPEC.md).
   Férovost jamek hlídá tools_minigolf/fair.js; po každé změně jamky ho pusť.
   Fyzika: deterministická, pevný krok 1/120 s v jednotkách hřiště (100 × 160, na výšku), vlastní sin/cos.
   Canvas = hřiště (statická vrstva předkreslená mimo obrazovku), DOM = karta skóre, pilulka, nápisy. */
(function () {
  'use strict';

  /* ======================= FYZIKA (čistá, bez DOM) ======================= */
  var CW = 100, CH = 160;                // logický rozměr hřiště
  var RB = 1.5, RC = 4.0;                // poloměr míčku, jamky
  var DT = 1 / 120, VMAX = 112;          // krok, rychlost při plné síle (j/s)
  var MU = 24, KL = 0.15;                // valivé tření (j/s²) a lineární odpor (1/s) na plsti
  var MU_S = 120, KL_S = 2.4;            // písek
  var E_WALL = 0.62, T_WALL = 0.96, E_BUMP = 0.9, T_BUMP = 0.98;
  var VCAP = 46, LIP_G = 70, LIP_K = 0.99, RF = 11, FUN_G = 64; // jamka: max. rychlost zachycení uprostřed, přitažení a brzdění na hraně
  var MAXSTEP = 120 * 25, MAXN = 8;
  var MU_I = 3.5, KL_I = 0.04;           // led
  var MT = 1.0, E_MOV = 0.7;             // pohyblivé překážky: poloviční tloušťka, odraz
  var MU_D = 110, F_PUSH = 150;           // paluba přívozu: tření, vyložení na druhém břehu
  var SPIN_K = 2.6, SPIN_OUT = 26;       // kolotoč: jak rychle strhne míček, jak ho tlačí ven
  var TR = 4.2, JUMP_MIN = 26;           // poloměr portálu, min. rychlost pro odraz z trampolíny (j/s)
  var TUNE = { VCAP: VCAP };

  /* deterministický sin/cos: tabulka po 0,1° spočtená jen sčítáním a násobením (stejný výsledek na každém zařízení) */
  var SIN = new Array(3600), COS = new Array(3600);
  (function () {
    var PI = 3.141592653589793;
    function s(x) { var x2 = x * x, t = x, r = x; for (var k = 1; k < 12; k++) { t = -t * x2 / ((2 * k) * (2 * k + 1)); r += t; } return r; }
    function c(x) { var x2 = x * x, t = 1, r = 1; for (var k = 1; k < 12; k++) { t = -t * x2 / ((2 * k - 1) * (2 * k)); r += t; } return r; }
    for (var i = 0; i < 900; i++) {
      var x = i * PI / 1800, sv = s(x), cv = c(x);
      SIN[i] = sv; COS[i] = cv; SIN[i + 900] = cv; COS[i + 900] = -sv;
      SIN[i + 1800] = -sv; COS[i + 1800] = -cv; SIN[i + 2700] = -cv; COS[i + 2700] = sv;
    }
  })();

  function inPoly(p, x, y) {
    var ins = false;
    for (var i = 0, j = p.length - 1; i < p.length; j = i++) {
      var xi = p[i][0], yi = p[i][1], xj = p[j][0], yj = p[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }

  /* ---------- jamky (souřadnice v jednotkách hřiště, odpaliště dole) ---------- */
  /* pomocné tvary */
  function oct(x0, y0, x1, y1, c) { return [[x0 + c, y1], [x1 - c, y1], [x1, y1 - c], [x1, y0 + c], [x1 - c, y0], [x0 + c, y0], [x0, y0 + c], [x0, y1 - c]]; }
  /* oblouk po 15° z vlastní tabulky sin/cos (stejný na všech zařízeních); úhly v desetinách stupně */
  function arc(cx, cy, rx, ry, a0, a1) { var o = [], n = Math.round((a1 - a0) / 150); for (var i = 0; i <= n; i++) { var q = (((a0 + i * 150) % 3600) + 3600) % 3600; o.push([cx + rx * COS[q], cy + ry * SIN[q]]); } return o; }
  function box(x0, y0, x1, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
  function pad(x0, y0, x1, y1, d) { return { p: box(x0, y0, x1, y1), r: [x0, y0, x1, y1], d: d }; }
  /* id je trvalé (ukládá se do stavu hry), cat: calm | tricky | crazy.
     Nové prvky: ice (led), slopes s b:1 (zrychlovací pás), pads (trampolíny), tele (portály [x1,y1,x2,y2] obousměrně,
     s 5. číslem jednosměrně s daným úhlem výletu), gates (jednosměrné branky), movers (mlýny 'rot' a závory 'sl'). */
  var HOLES = [
    { id: 'rozcvicka', old: 1, cat: 'calm', name: 'Rozcvička', par: 2, tee: [50, 140], cup: [38, 26],
      shape: [[37, 152], [63, 152], [63, 74], [76, 61], [76, 24], [64, 12], [36, 12], [24, 24], [24, 61], [37, 74]],
      posts: [[44, 98, 2.5], [56, 98, 2.5]] },
    { id: 'mantinel', cat: 'tricky', name: 'Mantinel', par: 3, tee: [26, 140], cup: [22, 22],
      shape: [[14, 152], [86, 152], [86, 22], [74, 10], [26, 10], [14, 22]],
      blocks: [[[14, 84], [60, 84], [64, 87], [60, 90], [14, 90]], [[40, 10], [45, 10], [45, 50], [42.5, 53], [40, 50]], [[14, 44], [30, 44], [32, 46], [30, 48], [14, 48]]] },
    { id: 'zatacka', cat: 'calm', name: 'Zatáčka', par: 2, tee: [73, 128], cup: [24, 46],
      shape: [[62, 140], [84, 140], [84, 36], [60, 12], [20, 12], [10, 22], [10, 50], [18, 58], [62, 58]],
      posts: [[62, 58, 2.2]],
      sand: [[[10, 24], [20, 14], [26, 14], [24, 46], [10, 48]], [[40, 46], [52, 42], [58, 50], [56, 56], [42, 56]]] },
    { id: 'bumpery', cat: 'crazy', name: 'Bumpery', par: 2, tee: [50, 140], cup: [50, 28],
      shape: [[20, 152], [80, 152], [90, 142], [90, 20], [80, 10], [20, 10], [10, 20], [10, 142]],
      blocks: [[[10, 54], [29, 54], [32, 57], [29, 60], [10, 60]], [[90, 54], [71, 54], [68, 57], [71, 60], [90, 60]]],
      bumpers: [[33.5, 84, 4.5], [41.5, 84, 4.5], [58.5, 84, 4.5], [66.5, 84, 4.5], [37, 68, 3], [63, 68, 3], [50, 58, 3], [41, 36, 3.5], [59, 36, 3.5]] },
    { id: 'kopec', cat: 'tricky', name: 'Kopec a písek', par: 3, tee: [50, 140], cup: [44, 42],
      shape: [[22, 152], [78, 152], [88, 142], [88, 22], [76, 10], [24, 10], [12, 22], [12, 142]],
      slopes: [{ p: [[12, 52], [88, 52], [88, 86], [12, 86]], a: [0, 42] }],
      sand: [[[22, 12], [76, 12], [78, 18], [20, 18]], [[64, 30], [86, 28], [86, 48], [70, 50]], [[12, 86], [56, 86], [60, 90], [54, 94], [12, 94]]] },
    { id: 'voda', cat: 'tricky', name: 'Přes vodu', par: 3, tee: [22, 140], cup: [78, 26],
      shape: [[16, 152], [84, 152], [92, 144], [92, 16], [84, 8], [16, 8], [8, 16], [8, 144]],
      water: [[[8, 70], [12, 66], [43, 66], [45, 68], [45, 94], [43, 96], [12, 97], [8, 93]], [[55, 68], [57, 66], [92, 66], [92, 97], [57, 96], [55, 94]]],
      bridges: [[45, 66, 55, 97]],
      rails: [[[45.5, 97], [45.5, 66]], [[54.5, 97], [54.5, 66]], [[40, 104], [45.5, 97]], [[60, 104], [54.5, 97]]],
      blocks: [[[8, 110], [42, 110], [45, 112], [42, 114], [8, 114]], [[92, 46], [60, 46], [57, 49], [60, 52], [92, 52]]],
      sand: [[[22, 22], [40, 18], [44, 30], [28, 36]]] },
    /* ---------- klidné ---------- */
    { id: 'rovinka', old: 1, cat: 'calm', name: 'Rovinka', par: 2, tee: [50, 140], cup: [50, 24],
      shape: oct(32, 10, 68, 152, 8), posts: [[50, 84, 3.2]], sand: [box(58, 44, 68, 62)] },
    { id: 'kluzka', old: 1, cat: 'calm', name: 'Kluzká rovinka', par: 2, tee: [50, 140], cup: [50, 26],
      shape: oct(30, 10, 70, 152, 8), ice: [box(30, 54, 70, 112)], sand: [box(30, 10, 70, 15)] },
    { id: 'elko', cat: 'calm', name: 'Elko', par: 2, tee: [32, 140], cup: [74, 42],
      shape: [[20, 152], [44, 152], [44, 62], [88, 62], [88, 30], [80, 22], [42, 22], [20, 44]] },
    { id: 'trychtyr', old: 1, cat: 'calm', name: 'Trychtýř', par: 2, tee: [50, 140], cup: [50, 22],
      shape: [[16, 152], [84, 152], [84, 120], [60, 60], [60, 18], [52, 10], [48, 10], [40, 18], [40, 60], [16, 120]] },
    { id: 'vlek', old: 1, cat: 'calm', name: 'Vlek', par: 2, tee: [50, 140], cup: [36, 28],
      shape: oct(26, 10, 74, 152, 8), sand: [box(26, 10, 74, 16)],
      slopes: [{ p: box(26, 52, 74, 104), a: [0, 45] }, { p: box(43, 52, 57, 104), a: [0, -100], b: 1 }] },
    { id: 'diamant', cat: 'calm', name: 'Diamant', par: 3, tee: [50, 142], cup: [50, 24],
      shape: [[42, 152], [58, 152], [58, 128], [88, 82], [58, 14], [42, 14], [12, 82], [42, 128]],
      blocks: [[[50, 60], [64, 82], [50, 104], [36, 82]]] },
    { id: 'esicko', cat: 'calm', name: 'Esíčko', par: 3, tee: [28, 140], cup: [71, 28],
      shape: [[14, 152], [42, 152], [42, 100], [86, 100], [86, 20], [78, 12], [56, 12], [56, 64], [22, 64], [14, 72]] },
    { id: 'ostruvky', cat: 'calm', name: 'Ostrůvky', par: 3, tee: [50, 140], cup: [66, 26],
      shape: [[34, 152], [66, 152], [80, 138], [88, 108], [80, 84], [88, 56], [84, 24], [70, 10], [46, 10], [30, 24], [24, 50], [12, 70], [12, 104], [22, 138]], posts: [[34, 104, 3], [62, 92, 3.4], [44, 66, 3], [70, 56, 3]],
      sand: [[[16, 74], [30, 70], [34, 84], [20, 90]], [[48, 34], [60, 32], [62, 44], [50, 46]]] },
    { id: 'portalek', cat: 'calm', name: 'Portálek', par: 2, tee: [50, 140], cup: [38, 26],
      shape: oct(24, 10, 76, 152, 8), blocks: [box(24, 74, 76, 82)], tele: [[50, 102, 58, 60]] },
    /* ---------- zapeklité ---------- */
    { id: 'mlyn', cat: 'tricky', name: 'Větrný mlýn', par: 2, tee: [50, 140], cup: [50, 24],
      shape: [[36, 152], [64, 152]].concat(arc(50, 84, 30, 30, -600, 600).reverse(), [[65, 18], [57, 10], [43, 10], [35, 18]], arc(50, 84, 30, 30, 1200, 2400).reverse()), movers: [{ k: 'rot', c: [50, 84], r: 15, n: 4, w: 14, a: 450 }] },
    { id: 'zavora', cat: 'tricky', name: 'Závory', par: 3, tee: [50, 140], cup: [50, 24],
      shape: oct(26, 10, 74, 152, 8), blocks: [box(26, 84, 40, 90), box(60, 84, 74, 90), box(26, 46, 36, 52), box(56, 46, 74, 52)],
      movers: [{ k: 'sl', a: [41, 97], b: [49, 97], d: [10, 0], T: 300 }, { k: 'sl', a: [47, 59], b: [55, 59], d: [-10, 0], T: 240 }] },
    { id: 'jednosmerka', cat: 'tricky', name: 'Jednosměrka', par: 3, tee: [30, 140], cup: [70, 128],
      shape: oct(12, 10, 88, 152, 10), blocks: [box(47, 44, 53, 152)], gates: [{ a: [53, 70], b: [88, 70], d: [0, 1] }],
      sand: [box(53, 143, 88, 152)] },
    { id: 'ledovec', old: 1, cat: 'tricky', name: 'Ledovec', par: 3, tee: [50, 140], cup: [50, 24],
      shape: oct(14, 10, 86, 152, 10), ice: [box(14, 48, 86, 116)], posts: [[50, 82, 3.5]],
      water: [[[14, 70], [25, 70], [29, 82], [25, 94], [14, 94]], [[86, 70], [75, 70], [71, 82], [75, 94], [86, 94]]] },
    { id: 'dvecesty', cat: 'tricky', name: 'Dvě cesty', par: 3, tee: [50, 138], cup: [50, 26],
      shape: oct(12, 10, 88, 152, 10), blocks: [box(36, 46, 64, 118)], sand: [box(12, 72, 26, 88)],
      slopes: [{ p: box(68, 62, 84, 112), a: [0, -120], b: 1 }] },
    { id: 'skokan', old: 1, cat: 'tricky', name: 'Skokan', par: 2, tee: [50, 140], cup: [58, 30],
      shape: oct(22, 10, 78, 152, 8), water: [box(38, 68, 78, 92)], pads: [pad(48, 96, 68, 110, 48)],
      rails: [[[37.4, 66], [37.4, 94]]] },
    { id: 'portaly', cat: 'tricky', name: 'Portály', par: 3, tee: [50, 140], cup: [70, 28],
      shape: oct(12, 10, 88, 152, 10), blocks: [box(12, 80, 88, 86)], tele: [[26, 106, 26, 36], [74, 110, 64, 62]] },
    { id: 'dvamosty', cat: 'tricky', name: 'Dva mosty', par: 3, tee: [50, 140], cup: [50, 28],
      shape: oct(12, 8, 88, 152, 8), water: [box(12, 66, 24, 96), box(36, 66, 64, 96), box(76, 66, 88, 96)],
      bridges: [[24, 66, 36, 96], [64, 66, 76, 96]],
      rails: [[[14, 106], [24.5, 96], [24.5, 66]], [[46, 106], [35.5, 96], [35.5, 66]], [[54, 106], [64.5, 96], [64.5, 66]], [[86, 106], [75.5, 96], [75.5, 66]]] },
    /* ---------- bláznivé ---------- */
    { id: 'pinball', cat: 'crazy', name: 'Pinball', par: 3, tee: [50, 142], cup: [50, 24],
      shape: [[34, 152], [66, 152], [90, 134]].concat(arc(50, 50, 40, 40, -1800, 0).reverse(), [[10, 134]]), movers: [{ k: 'sl', a: [20, 126], b: [34, 126], d: [46, 0], T: 360 }],
      bumpers: [[30, 108, 4], [50, 100, 4.5], [70, 108, 4], [38, 82, 3.5], [62, 82, 3.5], [24, 64, 4], [50, 62, 4.5], [76, 64, 4], [36, 44, 3.5], [64, 44, 3.5]] },
    { id: 'teleportarium', old: 1, cat: 'crazy', name: 'Teleportárium', par: 2, tee: [50, 140], cup: [30, 30],
      shape: oct(10, 10, 90, 152, 10), blocks: [box(10, 100, 60, 106), box(40, 56, 90, 62)], bumpers: [[50, 80, 3.5]],
      tele: [[24, 126, 24, 84], [78, 84, 74, 34, 1800]] },
    { id: 'mlynice', cat: 'crazy', name: 'Mlýnice', par: 3, tee: [50, 140], cup: [50, 24],
      shape: [[36, 152], [64, 152], [92, 116], [92, 84], [72, 58], [72, 22], [60, 10], [40, 10], [28, 22], [28, 58], [8, 84], [8, 116]],
      movers: [{ k: 'rot', c: [32, 98], r: 13, n: 2, w: 16, a: 0 }, { k: 'rot', c: [68, 98], r: 13, n: 2, w: -16, a: 0 }, { k: 'rot', c: [50, 56], r: 13, n: 4, w: 12, a: 450 }] },
    { id: 'kluziste', cat: 'crazy', name: 'Kluziště', par: 3, tee: [50, 142], cup: [50, 26],
      shape: arc(50, 81, 40, 71, 0, 3450), ice: [box(8, 8, 92, 128)],
      bumpers: [[30, 94, 4], [70, 94, 4], [50, 72, 4.5], [30, 50, 4], [70, 50, 4]] },
    { id: 'katapult', cat: 'crazy', name: 'Katapult', par: 2, tee: [58, 144], cup: [58, 32],
      shape: oct(14, 10, 86, 152, 10), water: [box(30, 56, 86, 98)], rails: [[[29.4, 54], [29.4, 100]]], sand: [box(14, 10, 86, 17)],
      slopes: [{ p: box(50, 114, 66, 132), a: [0, -150], b: 1 }], pads: [pad(48, 100, 68, 110, 58)] },
    { id: 'tobogan', cat: 'crazy', name: 'Tobogán', par: 2, tee: [74, 140], cup: [24, 36],
      shape: [[60, 152], [88, 152], [88, 30], [70, 12], [20, 12], [12, 20], [12, 50], [20, 58], [60, 58]],
      slopes: [{ p: box(66, 70, 82, 120), a: [0, -130], b: 1 }], sand: [box(40, 12, 50, 58)] },
    { id: 'dopravnik', cat: 'crazy', name: 'Dopravník', par: 3, tee: [50, 140], cup: [50, 26],
      shape: oct(14, 10, 86, 152, 10), bumpers: [[50, 82, 4]],
      slopes: [{ p: box(14, 92, 86, 110), a: [50, 0], b: 1 }, { p: box(14, 54, 86, 72), a: [-50, 0], b: 1 }] },
    { id: 'turniket', cat: 'crazy', name: 'Turniket', par: 3, tee: [50, 142], cup: [50, 26],
      shape: oct(14, 10, 86, 152, 10), blocks: [box(14, 76, 40, 82), box(60, 76, 86, 82)], gates: [{ a: [40, 79], b: [60, 79], d: [0, -1] }],
      movers: [{ k: 'rot', c: [50, 112], r: 14, n: 3, w: 18, a: 300 }], bumpers: [[34, 52, 4], [66, 52, 4]] },
    { id: 'trampoliny', old: 1, cat: 'crazy', name: 'Trampolíny', par: 3, tee: [58, 144], cup: [44, 28],
      shape: oct(18, 10, 82, 152, 8), water: [box(34, 104, 82, 120), box(18, 56, 66, 72)],
      pads: [pad(48, 124, 68, 134, 36), pad(48, 78, 68, 88, 36)] },
    /* ---------- přitvrzené verze (staré id zůstává hratelné pro rozehrané partie: old: 1; was = čí je to nástupce) ---------- */
    { id: 'rozcvicka2', was: 'rozcvicka', cat: 'calm', name: 'Rozcvička', par: 2, tee: [50, 140], cup: [68, 30],
      shape: [[37, 152], [63, 152], [63, 74], [76, 61], [76, 24], [64, 12], [36, 12], [24, 24], [24, 61], [37, 74]],
      posts: [[56, 56, 3], [50, 100, 2.8]], blocks: [[[76, 42], [56, 42], [53, 45], [56, 48], [76, 48]]] },
    { id: 'rovinka2', was: 'rovinka', cat: 'calm', name: 'Rovinka s vrátky', par: 2, tee: [50, 140], cup: [42, 24],
      shape: oct(30, 10, 70, 152, 8), blocks: [box(30, 98, 51, 104), box(49, 60, 70, 66), box(30, 38, 45, 43)] },
    { id: 'kluzka2', was: 'kluzka', cat: 'calm', name: 'Kluzká zatáčka', par: 2, tee: [32, 140], cup: [76, 27],
      shape: [[20, 152], [44, 152], [44, 104], [84, 76], [84, 20], [76, 12], [66, 12], [58, 20], [58, 62], [20, 88]], blocks: [box(70, 44, 84, 48)], ice: [box(18, 60, 86, 118)] },
    { id: 'trychtyr2', was: 'trychtyr', cat: 'calm', name: 'Ucpaný trychtýř', par: 3, tee: [50, 140], cup: [44, 24],
      shape: [[16, 152], [84, 152], [84, 120], [61, 62], [61, 18], [53, 10], [47, 10], [39, 18], [39, 62], [16, 120]], blocks: [box(39, 42, 51, 46), box(49, 56, 61, 60)], posts: [[50, 70, 4], [34, 112, 2.6], [66, 112, 2.6]] },
    { id: 'vlek2', was: 'vlek', cat: 'calm', name: 'Vlek do kopce', par: 2, tee: [38, 140], cup: [36, 28],
      shape: oct(26, 10, 74, 152, 8), sand: [box(26, 10, 74, 16)], blocks: [box(26, 38, 48, 43)],
      slopes: [{ p: box(26, 60, 74, 108), a: [0, 45] }, { p: box(54, 60, 68, 108), a: [0, -100], b: 1 }] },
    { id: 'ledovec2', was: 'ledovec', cat: 'tricky', name: 'Tající ledovec', par: 3, tee: [50, 140], cup: [42, 40],
      shape: [[30, 152], [70, 152], [86, 126], [86, 42], [66, 10], [34, 10], [14, 42], [14, 126]], ice: [box(14, 64, 86, 100)], posts: [[50, 100, 3.5], [60, 66, 3]], blocks: [box(14, 48, 54, 53)],
      water: [[[14, 72], [24, 72], [28, 82], [24, 92], [14, 92]], [[86, 72], [76, 72], [72, 82], [76, 92], [86, 92]]] },
    { id: 'skokan2', was: 'skokan', cat: 'tricky', name: 'Skokan do zatáčky', par: 3, tee: [62, 140], cup: [32, 33],
      posts: [[39, 54, 3]], shape: [[46, 152], [78, 152], [78, 20], [68, 10], [30, 10], [20, 20], [20, 58], [28, 66], [40, 66], [40, 128]], water: [box(52, 72, 78, 94)], pads: [pad(54, 98, 74, 112, 46)], rails: [[[51.4, 70], [51.4, 96]]], blocks: [box(44, 24, 49, 48)] },
    { id: 'teleportarium2', was: 'teleportarium', cat: 'crazy', name: 'Teleportárium', par: 3, tee: [50, 140], cup: [29, 29],
      posts: [[23, 52, 3]], shape: [[28, 152], [72, 152], [90, 134], [90, 28], [72, 10], [28, 10], [10, 28], [10, 134]], blocks: [box(10, 100, 60, 106), box(40, 56, 90, 62), box(42, 24, 47, 44)], bumpers: [[50, 80, 3.5]],
      tele: [[24, 126, 24, 84], [78, 84, 74, 34, 1800]] },
    { id: 'trampoliny2', was: 'trampoliny', cat: 'crazy', name: 'Trampolíny', par: 3, tee: [58, 144], cup: [48, 22],
      posts: [[35, 48, 3]], shape: oct(16, 10, 84, 152, 8), water: [box(38, 104, 84, 118), box(16, 58, 62, 70)], blocks: [box(44, 30, 84, 36)],
      pads: [pad(48, 122, 70, 134, 34), pad(40, 74, 58, 86, 32)] },
    /* ---------- nové tvary; ferry = přívoz, spin = kolotoč ---------- */
    { id: 'bumerang', cat: 'calm', name: 'Bumerang', par: 2, tee: [24, 141], cup: [23, 23],
      shape: [[12, 152], [36, 152], [84, 94], [88, 82], [84, 70], [36, 12], [12, 12], [12, 32], [52, 78], [53, 82], [52, 86], [12, 132]] },
    { id: 'srdicko', cat: 'calm', name: 'Srdíčko', par: 2, tee: [50, 141], cup: [39, 39],
      shape: [[40, 152], [60, 152], [88, 62]].concat(arc(69, 38, 21, 26, -1500, 0).reverse(), arc(31, 38, 21, 26, -1800, -300).reverse(), [[12, 62]]), posts: [[38, 67, 3], [50, 78, 4]] },
    { id: 'stromecek', cat: 'calm', name: 'Stromeček', par: 2, tee: [50, 143], cup: [50, 27],
      shape: [[42, 152], [58, 152], [58, 134], [90, 134], [70, 98], [82, 98], [65, 62], [74, 62], [56, 12], [44, 12], [26, 62], [35, 62], [18, 98], [30, 98], [10, 134], [42, 134]], bumpers: [[50, 110, 3.6], [38, 84, 3], [62, 84, 3], [50, 58, 3]] },
    { id: 'kolotoc', cat: 'calm', name: 'Kolotoč', par: 2, tee: [50, 140], cup: [50, 26],
      shape: [[36, 152], [64, 152], [64, 122], [88, 104], [88, 56], [66, 40], [66, 18], [58, 10], [42, 10], [34, 18], [34, 40], [12, 56], [12, 104], [36, 122]], spin: [{ c: [50, 80], r: 16, w: 50 }] },
    { id: 'privoz', cat: 'tricky', name: 'Přívoz', par: 3, tee: [50, 141], cup: [32, 32],
      posts: [[28, 50, 3]], shape: [[30, 152], [70, 152], [70, 124], [88, 108], [88, 54], [70, 12], [30, 12], [12, 54], [12, 108], [30, 124]], water: [box(12, 62, 88, 102)], ferry: { k: 'ferry', r: [38, 86, 62, 102], dy: -24, hold: 190, go: 170, far: 150 } },
    { id: 'presypacky', cat: 'tricky', name: 'Přesýpací hodiny', par: 3, tee: [50, 141], cup: [64, 26],
      shape: [[20, 152], [80, 152], [80, 128], [58, 90], [58, 76], [80, 38], [80, 12], [20, 12], [20, 38], [42, 76], [42, 90], [20, 128]], sand: [box(20, 12, 46, 30)], movers: [{ k: 'sl', a: [38, 102], b: [46, 102], d: [16, 0], T: 280 }] },
    { id: 'meandr', cat: 'tricky', name: 'Meandr', par: 3, tee: [24, 138], cup: [76, 30],
      shape: [[12, 150], [76, 150], [90, 136], [90, 92], [82, 84], [36, 84], [36, 66], [82, 66], [90, 58], [90, 20], [80, 12], [62, 12], [62, 42], [22, 42], [12, 52], [12, 98], [22, 108], [64, 108], [64, 126], [12, 126]], slopes: [{ p: box(68, 94, 86, 124), a: [0, -90], b: 1 }] },
    { id: 'krizovatka', cat: 'tricky', name: 'Křižovatka', par: 3, tee: [50, 141], cup: [83, 93],
      shape: [[37, 152], [63, 152], [63, 102], [92, 102], [92, 62], [63, 62], [63, 12], [37, 12], [37, 62], [8, 62], [8, 102], [37, 102]], blocks: [box(74, 80, 92, 84)], spin: [{ c: [50, 82], r: 12, w: 70 }], sand: [box(37, 12, 63, 26), box(8, 62, 20, 102)] },
    { id: 'zmrzlina', cat: 'tricky', name: 'Zmrzlina', par: 3, tee: [50, 141], cup: [28, 40],
      shape: [[42, 152], [58, 152], [80, 76], [88, 68]].concat(arc(50, 48, 38, 38, -1800, 0).reverse(), [[12, 68], [20, 76]]), blocks: [box(14, 58, 54, 62)], ice: [box(10, 62, 90, 76)], bumpers: [[50, 44, 4], [66, 28, 3.5], [70, 58, 3.5]], posts: [[44, 88, 2.6]] },
    { id: 'slalom', cat: 'tricky', name: 'Slalom', par: 3, tee: [26, 139], cup: [80, 28],
      shape: [[10, 152], [46, 152], [90, 64], [90, 12], [54, 12], [10, 100]], blocks: [box(64, 40, 90, 45), box(23, 76, 46, 81)], ice: [[[10, 118], [63, 118], [72, 100], [10, 100]]], posts: [[36, 114, 2.8], [34, 88, 2.8], [56, 86, 2.8], [52, 60, 2.8], [74, 54, 2.8]] },
    { id: 'plavba', cat: 'crazy', name: 'Výletní plavba', par: 3, tee: [30, 141], cup: [73, 23],
      posts: [[79, 33, 3]], shape: [[14, 152], [86, 152], [90, 112], [80, 100], [80, 62], [90, 50], [84, 12], [16, 12], [10, 50], [20, 62], [20, 100], [10, 112]], water: [box(14, 62, 86, 102)], ferry: { k: 'ferry', r: [24, 86, 46, 102], dy: -24, hold: 180, go: 150, far: 150 },
      tele: [[76, 124, 72, 46]], blocks: [box(46, 24, 51, 62)] },
    { id: 'odstredivka', cat: 'crazy', name: 'Odstředivka', par: 3, tee: [50, 141], cup: [60, 28],
      posts: [[67, 41, 3]], shape: [[32, 152], [68, 152], [92, 112], [92, 50], [70, 10], [30, 10], [8, 50], [8, 112]], spin: [{ c: [34, 98], r: 14, w: 80 }, { c: [66, 62], r: 14, w: -80 }], bumpers: [[68, 98, 4], [32, 62, 4]] },
    { id: 'raketa', cat: 'crazy', name: 'Raketa', par: 3, tee: [50, 130], cup: [50, 27],
      shape: [[10, 152], [32, 142], [68, 142], [90, 152], [90, 120], [74, 100], [74, 46], [56, 10], [44, 10], [26, 46], [26, 100], [10, 120]], spin: [{ c: [50, 80], r: 13, w: 60 }], tele: [[18, 134, 34, 52, 3000], [82, 134, 66, 52, 2400]], blocks: [box(34, 40, 66, 44)] },
    { id: 'hodinky', cat: 'crazy', name: 'Hodinky', par: 3, tee: [50, 143], cup: [50, 21],
      shape: [[38, 152], [62, 152]].concat(arc(50, 82, 38, 38, -600, 600).reverse(), [[62, 10], [38, 10]], arc(50, 82, 38, 38, 1200, 2400).reverse()), movers: [{ k: 'rot', c: [50, 82], r: 25, n: 1, w: 22, a: 3300 }, { k: 'rot', c: [50, 82], r: 16, n: 1, w: -12, a: 2100 }], posts: [[21, 82, 1.8], [79, 82, 1.8], [29, 61, 1.8], [71, 61, 1.8], [29, 103, 1.8], [71, 103, 1.8]] }
  ];
  /* nástupce staré jamky: převezme dráhu, změní jen uvedené; stará zůstane hratelná v rozehraných partiích */
  function again(was, ch) {
    var o = {}, k, h = null; HOLES.forEach(function (q) { if (q.id === was) h = q; });
    for (k in h) if (k !== 'old' && k.charAt(0) !== '_') o[k] = h[k];
    for (k in ch) o[k] = ch[k];
    h.old = 1; o.was = was; o.id = was + '2'; HOLES.push(o);
  }
  again('portaly', { par: 2, cup: [69, 33], posts: [[59, 48, 3]] });
  again('kluziste', { par: 2, blocks: [box(38, 38, 62, 42)], ice: [box(8, 60, 92, 128)] });
  again('dopravnik', { par: 2, cup: [72, 27], posts: [[69, 42, 3]] });
  again('ostruvky', { par: 2, cup: [68, 34] });
  ['pinball', 'dvecesty', 'mlynice', 'diamant'].forEach(function (id) { again(id, { par: 2 }); });
  /* kolizní geometrie: úsečky [ax,ay,bx,by,t,e,T] a kruhy [x,y,r,e,T] */
  function geo(h) {
    if (h._g) return h._g;
    var segs = [], circ = [];
    function ring(p, t) { for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; segs.push([a[0], a[1], b[0], b[1], t, E_WALL, T_WALL]); } }
    ring(h.shape, 0);
    (h.blocks || []).forEach(function (b) { ring(b, 0); });
    (h.rails || []).forEach(function (r) { for (var i = 0; i + 1 < r.length; i++) segs.push([r[i][0], r[i][1], r[i + 1][0], r[i + 1][1], 1, E_WALL, T_WALL]); });
    (h.posts || []).forEach(function (c) { circ.push([c[0], c[1], c[2], E_WALL, T_WALL]); });
    (h.bumpers || []).forEach(function (c) { circ.push([c[0], c[1], c[2], E_BUMP, T_BUMP]); });
    /* jednosměrné branky [ax,ay,bx,by,nx,ny] (n = povolený směr), portály [x,y,cílx,cíly,úhel ven|-1,pár], pohyblivé díly */
    var ow = [], tin = [], mn = 0;
    (h.gates || []).forEach(function (q) {
      var ex = q.b[0] - q.a[0], ey = q.b[1] - q.a[1], l = Math.sqrt(ex * ex + ey * ey), nx = -ey / l, ny = ex / l;
      if (nx * q.d[0] + ny * q.d[1] < 0) { nx = -nx; ny = -ny; }
      ow.push([q.a[0], q.a[1], q.b[0], q.b[1], nx, ny]);
    });
    (h.tele || []).forEach(function (q, qi) {
      if (q.length > 4) tin.push([q[0], q[1], q[2], q[3], q[4], qi]);
      else { tin.push([q[0], q[1], q[2], q[3], -1, qi]); tin.push([q[2], q[3], q[0], q[1], -1, qi]); }
    });
    var mvs = (h.movers || []).concat(h.ferry ? [h.ferry] : []);
    mvs.forEach(function (m) { mn += m.k === 'rot' ? m.n : m.k === 'ferry' ? 3 : 1; });
    h._g = { segs: segs, circ: circ, nShape: h.shape.length, ow: ow, tin: tin, mv: mvs, mn: mn,
      ms: new Float64Array(mn * 4), mp: new Float64Array(mn * 4), md: new Float64Array(mn * 4) };
    return h._g;
  }
  /* poloha pohyblivých dílů = čistá funkce kroku simulace (každá rána začíná krokem 0) */
  /* přívoz { k:'ferry', r:[x0,y0,x1,y1] u blízkého břehu, dy: dráha (záporná = nahoru), hold, go, far }: čeká, pluje, vyloží, vrací se */
  function ferryT(m) { return m.hold + m.go * 2 + m.far; }
  function ferryOff(m, step) {
    var T = ferryT(m), q = ((step % T) + T) % T;
    if (q < m.hold) return 0; q -= m.hold;
    if (q < m.go) return m.dy * q / m.go; q -= m.go;
    if (q < m.far) return m.dy; q -= m.far;
    return m.dy * (1 - q / m.go);
  }
  function mover1(m, step, out, o) {
    if (m.k === 'ferry') {
      /* zábradlí po stranách a závora vpředu; závora se u druhého břehu zvedne */
      var fy0 = ferryOff(m, step), r = m.r, yf = (m.dy < 0 ? r[1] : r[3]) + fy0, up = fy0 === m.dy;
      out[o] = r[0]; out[o + 1] = r[1] + fy0; out[o + 2] = r[0]; out[o + 3] = r[3] + fy0;
      out[o + 4] = r[2]; out[o + 5] = r[1] + fy0; out[o + 6] = r[2]; out[o + 7] = r[3] + fy0;
      out[o + 8] = up ? -999 : r[0]; out[o + 9] = up ? -999 : yf; out[o + 10] = up ? -998 : r[2]; out[o + 11] = up ? -999 : yf;
      return o + 12;
    }
    if (m.k === 'rot') {
      var a = (m.a || 0) + Math.floor(step * m.w / 4), da = 3600 / m.n;
      for (var j = 0; j < m.n; j++) {
        var q = (((a + j * da) % 3600) + 3600) % 3600;
        out[o] = m.c[0]; out[o + 1] = m.c[1]; out[o + 2] = m.c[0] + COS[q] * m.r; out[o + 3] = m.c[1] + SIN[q] * m.r; o += 4;
      }
      return o;
    }
    var ph = (((step + (m.ph || 0)) % m.T) + m.T) % m.T, hT = m.T / 2, u = ph < hT ? ph / hT : 2 - ph / hT;
    out[o] = m.a[0] + m.d[0] * u; out[o + 1] = m.a[1] + m.d[1] * u; out[o + 2] = m.b[0] + m.d[0] * u; out[o + 3] = m.b[1] + m.d[1] * u;
    return o + 4;
  }
  function moverPos(mv, step, out) { var o = 0; for (var i = 0; i < mv.length; i++) o = mover1(mv[i], step, out, o); }

  /* jedna rána: start [x,y], úhel a (0,1°, 0..3599; 2700 = nahoru), síla p (‰).
     Vrací { x, y, f (0 klid, 1 jamka, 2 voda, 3 mimo), steps, path?: [x0,y0,x1,y1,…], ev?: [[step, typ, síla]] } */
  function simulate(hi, sx, sy, a, p, rec) {
    var h = HOLES[hi], g = geo(h), segs = g.segs, circ = g.circ, sand = h.sand || [], water = h.water || [], slopes = h.slopes || [];
    var ice = h.ice || [], pads = h.pads || [], ow = g.ow, tin = g.tin, mn = g.mn, ms = g.ms, mp = g.mp, nAll = segs.length, nShape = g.nShape;
    var x = sx, y = sy, v0 = VMAX * p / 1000, vx = COS[a] * v0, vy = SIN[a] * v0;
    var cx = h.cup[0], cy = h.cup[1], still = 0, f = 0, step = 0, path = rec ? [x, y] : null, ev = rec ? [] : null, vcap = TUNE.VCAP;
    var air = 0, padLock = false, tlock = false, i, fer = h.ferry || null, fo = 0, fp = 0, deck = false, spin = h.spin || [], disc = false, wasOn = false;
    for (i = 0; i < tin.length; i++) if ((x - tin[i][0]) * (x - tin[i][0]) + (y - tin[i][1]) * (y - tin[i][1]) < TR * TR) tlock = true;
    if (mn) moverPos(g.mv, 0, ms);
    for (step = 1; step <= MAXSTEP; step++) {
      var sl = false, nseg = nAll;
      if (mn) { for (i = 0; i < mn * 4; i++) mp[i] = ms[i]; moverPos(g.mv, step, ms); }
      if (fer) { fp = fo; fo = ferryOff(fer, step); }
      deck = false; disc = false;
      if (air > 0) { x += vx * DT; y += vy * DT; nseg = nShape; }
      else {
        /* povrch */
        var mu = MU, kl = KL, ax = 0, ay = 0;
        for (i = 0; i < ice.length; i++) if (inPoly(ice[i], x, y)) { mu = MU_I; kl = KL_I; break; }
        for (i = 0; i < sand.length; i++) if (inPoly(sand[i], x, y)) { mu = MU_S; kl = KL_S; break; }
        for (i = 0; i < slopes.length; i++) if (inPoly(slopes[i].p, x, y)) { ax += slopes[i].a[0]; ay += slopes[i].a[1]; sl = true; }
        /* trychtýř kolem jamky: míček blízko jamky to stáhne dovnitř */
        var fx = cx - x, fy = cy - y, fd2 = fx * fx + fy * fy;
        if (fd2 < RF * RF && fd2 > 1e-9) { var fd = Math.sqrt(fd2), fg = FUN_G * (1 - fd / RF); ax += fx / fd * fg; ay += fy / fd * fg; }
        if (fer && x > fer.r[0] && x < fer.r[2] && y > fer.r[1] + fp && y < fer.r[3] + fp) deck = true;
        for (i = 0; i < spin.length; i++) {
          var kx = x - spin[i].c[0], ky = y - spin[i].c[1], k2 = kx * kx + ky * ky;
          if (k2 < spin[i].r * spin[i].r) {
            /* kolotoč: míček přebírá rychlost desky a deska ho tlačí ke kraji — nikdy na něm nezůstane stát */
            var kw = spin[i].w * 0.05235987755982988, kd = Math.sqrt(k2), ox = kd > 1e-6 ? kx / kd : 1, oy = kd > 1e-6 ? ky / kd : 0;
            disc = true; mu = 0; kl = 0; ax += (-kw * ky - vx) * SPIN_K + ox * SPIN_OUT; ay += (kw * kx - vy) * SPIN_K + oy * SPIN_OUT;
            break;
          }
        }
        if (ev && (deck || disc) && !wasOn) ev.push([step, 6, deck ? 1 : 0]);
        wasOn = deck || disc;
        var dvy = 0;
        if (deck) { mu = MU_D; kl = 0.5; dvy = (fo - fp) / DT; vy -= dvy; if (fo === fer.dy) { mu = MU; ay += fer.dy < 0 ? -F_PUSH : F_PUSH; } }
        vx += ax * DT; vy += ay * DT;
        var sp = Math.sqrt(vx * vx + vy * vy), dec = (mu + kl * sp) * DT;
        if (sp <= dec) { vx = 0; vy = 0; sp = 0; } else { var k = (sp - dec) / sp; vx *= k; vy *= k; sp -= dec; }
        if (sp > VMAX) { vx *= VMAX / sp; vy *= VMAX / sp; }
        if (deck) vy += dvy;
        x += vx * DT; y += vy * DT;
      }
      /* stěny a sloupky (3 průchody kvůli rohům a klínům mezi dvěma překážkami); ve vzduchu jen vnější mantinel */
      for (var it = 0; it < 3; it++) {
        for (i = 0; i < nseg; i++) {
          var s = segs[i], ex = s[2] - s[0], ey = s[3] - s[1], l2 = ex * ex + ey * ey, u = ((x - s[0]) * ex + (y - s[1]) * ey) / l2;
          if (u < 0) u = 0; else if (u > 1) u = 1;
          var px = s[0] + ex * u, py = s[1] + ey * u, dx = x - px, dy = y - py, d2 = dx * dx + dy * dy, R = RB + s[4];
          if (d2 < R * R) {
            var d = Math.sqrt(d2), nx, ny;
            if (d < 1e-9) { var ll = Math.sqrt(l2); nx = -ey / ll; ny = ex / ll; } else { nx = dx / d; ny = dy / d; }
            x = px + nx * R; y = py + ny * R;
            var vn = vx * nx + vy * ny;
            if (vn < 0) { var tx = vx - vn * nx, ty = vy - vn * ny; vx = tx * s[6] - s[5] * vn * nx; vy = ty * s[6] - s[5] * vn * ny; if (ev && -vn > 4) ev.push([step, 0, -vn]); }
          }
        }
        if (air > 0) continue;
        /* jednosměrné branky: pevné jen pro míček, který už prošel a vrací se */
        for (i = 0; i < ow.length; i++) {
          var w = ow[i], wex = w[2] - w[0], wey = w[3] - w[1], wu = ((x - w[0]) * wex + (y - w[1]) * wey) / (wex * wex + wey * wey);
          if (wu < 0) wu = 0; else if (wu > 1) wu = 1;
          var wpx = w[0] + wex * wu, wpy = w[1] + wey * wu, wd = (x - wpx) * w[4] + (y - wpy) * w[5], wdx = x - wpx, wdy = y - wpy;
          if (wd > 0 && wdx * wdx + wdy * wdy < (RB + 0.5) * (RB + 0.5)) {
            var wvn = vx * w[4] + vy * w[5];
            if (wvn < 0) {
              var wl = Math.sqrt(wdx * wdx + wdy * wdy), wnx = wl < 1e-9 ? w[4] : wdx / wl, wny = wl < 1e-9 ? w[5] : wdy / wl, wv = vx * wnx + vy * wny;
              x = wpx + wnx * (RB + 0.5); y = wpy + wny * (RB + 0.5);
              if (wv < 0) { var wtx = vx - wv * wnx, wty = vy - wv * wny; vx = wtx * T_WALL - E_WALL * wv * wnx; vy = wty * T_WALL - E_WALL * wv * wny; if (ev && -wv > 4) ev.push([step, 0, -wv]); }
            }
          }
        }
        /* pohyblivé díly: odraz vůči rychlosti dílu v místě dotyku */
        for (i = 0; i < mn; i++) {
          var o4 = i * 4, m0 = ms[o4], m1 = ms[o4 + 1], mex = ms[o4 + 2] - m0, mey = ms[o4 + 3] - m1, ml2 = mex * mex + mey * mey, mu2 = ((x - m0) * mex + (y - m1) * mey) / ml2;
          if (mu2 < 0) mu2 = 0; else if (mu2 > 1) mu2 = 1;
          var mpx = m0 + mex * mu2, mpy = m1 + mey * mu2, mdx = x - mpx, mdy = y - mpy, md2 = mdx * mdx + mdy * mdy, MR = RB + MT;
          if (md2 < MR * MR) {
            var mdd = Math.sqrt(md2), mnx, mny;
            if (mdd < 1e-9) { var mll = Math.sqrt(ml2); mnx = -mey / mll; mny = mex / mll; } else { mnx = mdx / mdd; mny = mdy / mdd; }
            x = mpx + mnx * MR; y = mpy + mny * MR;
            var gone = mp[o4] < -900, wvx = gone ? 0 : (mpx - (mp[o4] + (mp[o4 + 2] - mp[o4]) * mu2)) / DT, wvy = gone ? 0 : (mpy - (mp[o4 + 1] + (mp[o4 + 3] - mp[o4 + 1]) * mu2)) / DT;
            var rvx = vx - wvx, rvy = vy - wvy, rvn = rvx * mnx + rvy * mny;
            if (rvn < 0) { var rtx = rvx - rvn * mnx, rty = rvy - rvn * mny; vx = rtx * T_WALL - E_MOV * rvn * mnx + wvx; vy = rty * T_WALL - E_MOV * rvn * mny + wvy; if (ev && -rvn > 4) ev.push([step, 0, -rvn]); }
          }
        }
        for (i = 0; i < circ.length; i++) {
          var c = circ[i], qx = x - c[0], qy = y - c[1], q2 = qx * qx + qy * qy, Rc = RB + c[2];
          if (q2 < Rc * Rc) {
            var dq = Math.sqrt(q2), mx = qx / dq, my = qy / dq;
            x = c[0] + mx * Rc; y = c[1] + my * Rc;
            var wn = vx * mx + vy * my;
            if (wn < 0) { var ux = vx - wn * mx, uy = vy - wn * my; vx = ux * c[4] - c[3] * wn * mx; vy = uy * c[4] - c[3] * wn * my; if (ev && -wn > 4) ev.push([step, c[3] === E_BUMP ? 1 : 0, -wn, i]); }
          }
        }
      }
      if (air > 0) {
        /* let: míček letí rovně nad vodou i překážkami, po dopadu jede dál */
        if (rec) path.push(x, y);
        if (--air > 0) { if (!inPoly(h.shape, x, y)) { f = 3; break; } continue; }
        for (i = 0; i < pads.length; i++) if (inPoly(pads[i].p, x, y)) padLock = true;
        if (ev) ev.push([step, 5, 0]);
      } else {
        /* portály: míček se objeví na druhém konci; znovu se chytí až poté, co portál opustí */
        if (tin.length) {
          var ti = -1;
          for (i = 0; i < tin.length; i++) if ((x - tin[i][0]) * (x - tin[i][0]) + (y - tin[i][1]) * (y - tin[i][1]) < TR * TR) { ti = i; break; }
          if (ti < 0) tlock = false;
          else if (!tlock) {
            var tq = tin[ti]; tlock = true;
            if (ev) ev.push([step, 4, tq[5], x, y, tq[2], tq[3]]);
            x = tq[2]; y = tq[3];
            if (tq[4] >= 0) { var tsp = Math.sqrt(vx * vx + vy * vy); vx = COS[tq[4]] * tsp; vy = SIN[tq[4]] * tsp; }
          }
        }
        /* trampolína: dost rychlý míček přeskočí pevnou vzdálenost */
        if (pads.length) {
          var pi = -1;
          for (i = 0; i < pads.length; i++) if (inPoly(pads[i].p, x, y)) { pi = i; break; }
          if (pi < 0) padLock = false;
          else if (!padLock) {
            var jsp = Math.sqrt(vx * vx + vy * vy);
            if (jsp >= JUMP_MIN) { air = Math.round(pads[pi].d / (jsp * DT)); if (air < 2) air = 2; if (ev) ev.push([step, 3, air]); }
          }
        }
        if (rec) path.push(x, y);
        if (air > 0) continue;
      }
      /* jamka */
      var jx = x - cx, jy = y - cy, j2 = jx * jx + jy * jy;
      if (j2 < RC * RC) {
        var jd = Math.sqrt(j2), sp2 = Math.sqrt(vx * vx + vy * vy), q = jd / RC;
        if (sp2 < vcap * (1 - 0.4 * q * q)) { f = 1; break; }
        if (jd > 1e-6) { vx -= jx / jd * LIP_G * DT; vy -= jy / jd * LIP_G * DT; }
        vx *= LIP_K; vy *= LIP_K;
        if (ev && (!ev.length || ev[ev.length - 1][1] !== 2 || step - ev[ev.length - 1][0] > 30)) ev.push([step, 2, sp2]);
      }
      /* voda */
      deck = !!fer && x > fer.r[0] && x < fer.r[2] && y > fer.r[1] + fo && y < fer.r[3] + fo;   // na palubě voda nevadí a míček čeká na převoz
      if (!deck) for (i = 0; i < water.length; i++) if (inPoly(water[i], x, y)) { f = 2; break; }
      if (f) break;
      if (!inPoly(h.shape, x, y)) { f = 3; break; }
      /* klid */
      if (deck || disc) { still = 0; continue; }
      var sp3 = vx * vx + vy * vy;
      if (!sl) { if (sp3 === 0) break; }
      else if (sp3 < 0.25) { if (++still >= 24) break; } else still = 0;
    }
    if (step > MAXSTEP) step = MAXSTEP;
    return { x: x, y: y, f: f, steps: step, path: path, ev: ev };
  }
  /* uložený výsledek rány: [a, p, x·10, y·10, f]; voda/mimo → míček zpět na start */
  function shotResult(hi, sx, sy, a, p) {
    var r = simulate(hi, sx, sy, a, p, false), h = HOLES[hi];
    if (r.f === 1) return [a, p, Math.round(h.cup[0] * 10), Math.round(h.cup[1] * 10), 1];
    if (r.f === 2 || r.f === 3) return [a, p, Math.round(sx * 10), Math.round(sy * 10), r.f];
    var X = Math.round(r.x * 10), Y = Math.round(r.y * 10);
    if (!okRest(h, X / 10, Y / 10)) {
      var best = null;
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1]].forEach(function (o) { if (!best && okRest(h, (X + o[0]) / 10, (Y + o[1]) / 10)) best = [X + o[0], Y + o[1]]; });
      if (best) { X = best[0]; Y = best[1]; }
    }
    return [a, p, X, Y, 0];
  }
  function okRest(h, x, y) {
    if (!inPoly(h.shape, x, y)) return false;
    var w = h.water || [];
    for (var i = 0; i < w.length; i++) if (inPoly(w[i], x, y)) return false;
    return true;
  }
  /* skóre jamky z plochého pole ran */
  function holeInfo(fl) {
    var n = 0, holed = false, k = 0;
    for (var i = 0; i + 4 < fl.length; i += 5) { k++; n += fl[i + 4] === 2 || fl[i + 4] === 3 ? (fl[i + 4] === 2 ? 2 : 1) : 1; if (fl[i + 4] === 1) holed = true; }
    var done = holed || n >= MAXN;
    return { n: Math.min(n, MAXN), shots: k, holed: holed, done: done, score: done ? (holed ? Math.min(n, MAXN) : MAXN) : null };
  }
  function ballAt(hi, fl) {
    if (fl && fl.length >= 5) return [fl[fl.length - 3] / 10, fl[fl.length - 2] / 10];
    return HOLES[hi].tee.slice();
  }
  /* ---------- výběr jamek do partie ---------- */
  var NH = 6, HID = {};
  HOLES.forEach(function (h, i) { HID[h.id] = i; });
  var PATTERNS = [['calm', 'tricky', 'crazy', 'calm', 'tricky', 'crazy'], ['calm', 'tricky', 'calm', 'crazy', 'tricky', 'crazy'], ['calm', 'calm', 'tricky', 'crazy', 'tricky', 'crazy'], ['calm', 'tricky', 'tricky', 'crazy', 'calm', 'crazy']];
  /* seed (uint32) + nedávno hrané jamky (id, nejnovější na konci) → 6 id: mix klidných / zapeklitých / bláznivých, končí bláznivou */
  function pickCourse(seed, recent) {
    var t = seed >>> 0;
    function rnd() { t = (t + 0x6D2B79F5) >>> 0; var r = Math.imul(t ^ (t >>> 15), 1 | t); r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r; return ((r ^ (r >>> 14)) >>> 0) / 4294967296; }
    recent = recent || [];
    var pat = PATTERNS[Math.floor(rnd() * PATTERNS.length)], out = [];
    for (var k = 0; k < NH; k++) {
      var fresh = [], old = [];
      for (var i = 0; i < HOLES.length; i++) {
        var id = HOLES[i].id; if (HOLES[i].old || HOLES[i].cat !== pat[k] || out.indexOf(id) >= 0) continue;
        var ri = Math.max(recent.lastIndexOf(id), HOLES[i].was ? recent.lastIndexOf(HOLES[i].was) : -1); if (ri < 0) fresh.push(id); else old.push([ri, id]);
      }
      if (fresh.length) out.push(fresh[Math.floor(rnd() * fresh.length)]);
      else { old.sort(function (a, b) { return a[0] - b[0]; }); out.push(old[0][1]); }   // všechno nedávno hrané → to nejstarší
    }
    return out;
  }
  /* stav hry → indexy do HOLES; staré hry bez pole h hrají původních šest */
  function courseOf(st) {
    var c = [0, 1, 2, 3, 4, 5];
    if (st && Array.isArray(st.h) && st.h.length === NH) for (var i = 0; i < NH; i++) { var j = HID[st.h[i]]; c[i] = j === undefined ? i : j; }
    return c;
  }
  var SIM = { HOLES: HOLES, pickCourse: pickCourse, courseOf: courseOf, simulate: simulate, shotResult: shotResult, holeInfo: holeInfo, ballAt: ballAt, inPoly: inPoly, geo: geo,
    K: { CW: CW, CH: CH, RB: RB, RC: RC, DT: DT, VMAX: VMAX, MU: MU, MAXN: MAXN, MAXSTEP: MAXSTEP } };
  if (typeof module !== 'undefined' && module.exports && typeof TukGames === 'undefined') { module.exports = SIM; return; }

  /* ======================= HRA ======================= */
  var POW_DZ = 22, POW_FULL = 165, POW_EXP = 1.4, PRED = 0.6;   // px: mrtvá zóna = zrušení, plná síla; křivka síly; viditelná část dráhy
  var ICE = '#D9ECF3', GOLD = '#E8B23A', PCOL = ['#7A5AA6', '#D9822B', '#2F8F8A'];
  var LSR = 'tuk:minigolf:recent';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, val) { try { localStorage.setItem(k, val); } catch (e) {} }
  /* paměť zařízení: jamky z posledních 3 partií (id, nejnovější na konci) + id partií, které už jsou započtené */
  function readRecent() { var d = null; try { d = JSON.parse(lsGet(LSR) || 'null'); } catch (e) {} return d && Array.isArray(d.r) && Array.isArray(d.g) ? d : { r: [], g: [] }; }
  function noteCourse(gid, st) {
    if (!st || !Array.isArray(st.h)) return;
    var d = readRecent(); if (d.g.indexOf(gid) >= 0) return;
    var r = (Array.isArray(st.r) ? st.r : []).concat(d.r).filter(function (x) { return st.h.indexOf(x) < 0; });
    r = r.filter(function (x, i) { return typeof x === 'string' && r.lastIndexOf(x) === i; }).concat(st.h);
    d.r = r.slice(-NH * 3); d.g.push(gid); d.g = d.g.slice(-8);
    lsSet(LSR, JSON.stringify(d));
  }
  /* i partie, které tenhle telefon ještě neotevřel, ale už je má v seznamu her (od nejstarší) */
  function noteLoaded() {
    try {
      var d = TukGames._debug().A.data; if (!d) return;
      d.live.concat(d.done).filter(function (g) { return g.kind === 'minigolf' && g.state && Array.isArray(g.state.h); })
        .sort(function (a, b) { return a.created_at < b.created_at ? -1 : 1; }).slice(-3).forEach(function (g) { noteCourse(g.id, g.state); });
    } catch (e) {}
  }
  var DEV = typeof location !== 'undefined' && /[?&]dev\b/.test(location.search);
  var FELT = '#9CC198', FELT2 = '#A6C9A2', WOOD = '#F0DFC0', WOOD_D = '#D6BC92', SAND = '#ECDAB3', WATER = '#8DB0C5';
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function oth(r) { return r === 'teri' ? 'miki' : 'teri'; }
  function fem(r) { return r === 'teri'; }
  function ranW(n) { return n === 1 ? 'rána' : (n >= 2 && n <= 4 ? 'rány' : 'ran'); }
  function ranA(n) { return n === 1 ? 'ránu' : (n >= 2 && n <= 4 ? 'rány' : 'ran'); }   // „na 1 ránu, na 3 rány, na 5 ran"
  function totalOf(list) { var t = 0; for (var i = 0; i < list.length; i++) { var q = holeInfo(list[i]); if (q.done) t += q.score; } return t; }
  function verdict(sc, par, holed) {
    if (!holed) return 'Limit ' + MAXN + ' ran';
    if (sc === 1) return 'Na první ránu!';
    var d = sc - par;
    if (d <= -2) return 'Pod par! (' + d + ')';
    if (d === -1) return 'Pod par!';
    if (d === 0) return 'Par';
    return '+' + d;
  }
  function bbox(h) {
    var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    h.shape.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
    var m = 5; return { x0: x0 - m, y0: Math.min(y0, h.cup[1] - 14) - m, x1: x1 + m, y1: y1 + m };
  }

  TukGames.register({
    id: 'minigolf', name: 'Minigolf', icon: '⛳',
    blurb: 'Šest jamek na tahy — pokaždé jiné. Kdo má míň ran, vyhrává.',
    rules: 'Zatáhni prstem kamkoli dozadu a pusť — čím delší tah, tím silnější rána. Tah zpátky k místu dotyku ránu zruší.\n6 jamek z více než čtyřiceti, pokaždé jiný výběr; každá má svůj par. Na jamku max. ' + MAXN + ' ran; voda = +1 rána a míček se vrací.\nStřídáte se: nejdřív zahraješ jamku, kterou soupeř právě dohrál, pak první další.\nVyhrává nižší součet ran, stejný součet je remíza.',
    sim: DEV ? SIM : undefined,
    create: function (ctx0) {
      var st = { v: 2, first: ctx0.first, s: { teri: [], miki: [] }, n: 0, last: null };
      /* jamky partie: náhodné semínko + co se hrálo naposled; výsledek je ve stavu, takže oba vidí totéž */
      var force = DEV ? lsGet('tuk:minigolf:force') : null;
      if (force === 'classic') return st;                                   // zkoušky: původních šest jamek
      noteLoaded();
      var rec = readRecent().r, seed = Math.floor(Math.random() * 4294967296) >>> 0;
      if (ctx0.opts && Array.isArray(ctx0.opts.recent)) rec = rec.concat(ctx0.opts.recent);
      st.seed = seed; st.r = rec.slice(-NH * 2); st.h = pickCourse(seed, rec);
      if (force) { try { var fh = JSON.parse(force); if (Array.isArray(fh) && fh.length === NH) st.h = fh; } catch (e) {} }
      return st;
    },
    firstTurn: function (st, ctx0) { return ctx0.first; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, dead = false;
      var C = courseOf(v.state);
      noteCourse(v.id, v.state);
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var W = 0, H = 0, L = null, statCv = null, statKey = '';
      var KS = 'tuk:minigolf:';
      function ls(k, val) { try { if (val === undefined) return localStorage.getItem(k); if (val === null) localStorage.removeItem(k); else localStorage.setItem(k, val); } catch (e) {} return null; }

      /* ----- DOM ----- */
      var F = 'Inter,system-ui,sans-serif', FS = 'Fraunces,Georgia,serif';
      var root = el('div', { style: 'position:absolute;inset:0;overflow:hidden;font-family:' + F + ';color:#2B1E22' });
      var cv = el('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none', 'aria-label': 'Minigolfové hřiště — zatáhni prstem dozadu a pusť' });
      var ctx = cv.getContext('2d');
      var pill = el('button', { type: 'button', 'data-mg': 'pill', style: 'all:unset;box-sizing:border-box;position:absolute;left:50%;top:6px;transform:translateX(-50%);min-height:38px;max-width:calc(100% - 16px);padding:0 14px;border-radius:19px;background:rgba(255,255,255,.94);border:1px solid #EFE2DC;box-shadow:0 6px 16px -10px rgba(43,30,34,.45);display:flex;align-items:center;gap:8px;font:600 13px/1 ' + F + ';white-space:nowrap;cursor:pointer;touch-action:manipulation;z-index:3' });
      var pillTxt = el('span', { style: 'overflow:hidden;text-overflow:ellipsis' }), pillCar = el('span', { style: 'color:#9B868B;font-size:11px;transition:transform .2s', text: '▾' });
      var powBox = el('span', { style: 'display:none;align-items:center;gap:8px' }), powBar = el('span', { style: 'position:relative;display:block;width:120px;height:8px;border-radius:4px;background:#F1E6E0;overflow:hidden' }), powFill = el('span', { style: 'position:absolute;left:0;top:0;bottom:0;width:0;border-radius:4px;background:#BE4668' }), powTxt = el('span', { style: 'min-width:66px;font-variant-numeric:tabular-nums' });
      powBar.appendChild(powFill); powBox.appendChild(powTxt); powBox.appendChild(powBar);
      pill.appendChild(pillTxt); pill.appendChild(powBox); pill.appendChild(pillCar);
      var card = el('div', { 'data-mg': 'card', style: 'position:absolute;left:50%;top:50px;transform:translateX(-50%);width:min(calc(100% - 16px),380px);box-sizing:border-box;background:#fff;border:1px solid #EFE2DC;border-radius:18px;padding:10px 10px 8px;box-shadow:0 18px 40px -18px rgba(43,30,34,.5);display:none;z-index:4' });
      var side = el('div', { 'data-mg': 'side', style: 'position:absolute;top:8px;bottom:8px;right:8px;box-sizing:border-box;display:none;flex-direction:column;gap:10px;z-index:3' });
      var sideHead = el('div', { style: 'background:#fff;border:1px solid #EFE2DC;border-radius:18px;padding:12px 14px' });
      var sideTitle = el('div', { style: 'font:600 20px/1.15 ' + FS }), sideSub = el('div', { style: 'font-size:13px;color:#6E595F;margin-top:3px' });
      var sidePow = el('div', { style: 'margin-top:10px;display:flex;align-items:center;gap:8px;font-size:12px;font-weight:600;color:#6E595F;opacity:.35;transition:opacity .15s' });
      var sPowBar = el('span', { style: 'position:relative;display:block;flex:1 1 0;height:8px;border-radius:4px;background:#F1E6E0;overflow:hidden' }), sPowFill = el('span', { style: 'position:absolute;left:0;top:0;bottom:0;width:0;border-radius:4px;background:#BE4668' }), sPowTxt = el('span', { style: 'min-width:68px;font-variant-numeric:tabular-nums', text: 'Síla' });
      sPowBar.appendChild(sPowFill); sidePow.appendChild(sPowTxt); sidePow.appendChild(sPowBar);
      sideHead.appendChild(sideTitle); sideHead.appendChild(sideSub); sideHead.appendChild(sidePow);
      var sideCard = el('div', { style: 'background:#fff;border:1px solid #EFE2DC;border-radius:18px;padding:10px 8px 8px' });
      var sideCap = el('div', { style: 'font-size:13px;line-height:1.4;color:#6E595F;padding:0 6px;min-height:18px' });
      side.appendChild(sideHead); side.appendChild(sideCard); side.appendChild(sideCap);
      var banner = el('div', { style: 'position:absolute;left:50%;top:45%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;text-align:center;background:rgba(43,30,34,.9);color:#FFF3DE;border-radius:20px;padding:12px 22px 11px;box-shadow:0 14px 30px -12px rgba(43,30,34,.6);z-index:5;white-space:nowrap' });
      var banT = el('div', { style: 'font:600 26px/1.1 ' + FS }), banS = el('div', { style: 'font:500 13px/1.3 ' + F + ';color:#E9D9CC;margin-top:4px' });
      banner.appendChild(banT); banner.appendChild(banS);
      var hint = el('div', { style: 'position:absolute;left:50%;transform:translateX(-50%);pointer-events:none;opacity:0;transition:opacity .4s;background:rgba(255,255,255,.9);border:1px solid #EFE2DC;border-radius:14px;padding:7px 12px;font:500 13px/1.3 ' + F + ';color:#6E595F;white-space:nowrap;z-index:2', text: 'Zatáhni prstem kamkoli dozadu a pusť' });
      var skip = el('button', { type: 'button', 'data-mg': 'skip', 'aria-label': 'Přeskočit přehrání', style: 'all:unset;box-sizing:border-box;position:absolute;right:12px;bottom:12px;min-height:44px;min-width:110px;padding:0 16px;border-radius:22px;border:1px solid #EFE2DC;background:rgba(255,255,255,.95);color:#8F2F4C;font:600 14px ' + F + ';display:none;align-items:center;justify-content:center;box-shadow:0 8px 18px -12px rgba(43,30,34,.55);cursor:pointer;touch-action:manipulation;z-index:6', text: 'Přeskočit ⏭' });
      var intro = el('div', { 'data-mg': 'intro', style: 'position:absolute;left:50%;top:0;transform:translateX(-50%);pointer-events:none;opacity:0;z-index:5;background:rgba(255,255,255,.96);border:1px solid #EFE2DC;border-radius:18px;padding:10px 16px 9px;box-shadow:0 14px 30px -14px rgba(43,30,34,.5);text-align:center;max-width:calc(100% - 24px);box-sizing:border-box' });
      var inT = el('div', { style: 'font:600 18px/1.15 ' + FS + ';white-space:nowrap' }), inS = el('div', { style: 'font:600 12px/1.3 ' + F + ';color:#8F2F4C;margin-top:3px;letter-spacing:.02em' }), inX = el('div', { style: 'font:500 12.5px/1.35 ' + F + ';color:#6E595F;margin-top:5px;display:none;max-width:290px' });
      intro.appendChild(inT); intro.appendChild(inS); intro.appendChild(inX);
      root.appendChild(cv); root.appendChild(pill); root.appendChild(intro); root.appendChild(card); root.appendChild(side); root.appendChild(banner); root.appendChild(skip);
      stage.appendChild(root);

      /* ----- stav zobrazení ----- */
      var mode = 'idle';          // idle | aim | roll | between | replay | commit
      var disp = 0;               // zobrazená jamka
      var ball = { x: 50, y: 138, vis: true, sc: 1, al: 1, ring: null };
      var anim = null, trail = [], fx = [], parts = [], floats = [], bumpT = {}, timers = [], drag = null, pred = null, predDirty = false;
      var local = null, committing = false, replay = null, cardOpen = false, flagT0 = -1e9, lastHapt = 0, toastAt = 0, raf = 0, lastFrame = 0;
      var seen = parseInt(ls(KS + 'seen:' + v.id + ':' + v.me), 10); if (isNaN(seen)) seen = -1;
      var hintN = parseInt(ls(KS + 'hint'), 10) || 0;
      var lastSig = '';

      /* ----- rozložení: na výšku s pilulkou nahoře, nebo s kartou vedle; na širokém otočené o 90° ----- */
      function layout() {
        W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return false;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        var b = bbox(HOLES[C[disp]]), bw = b.x1 - b.x0, bh = b.y1 - b.y0, SP = Math.round(clamp(W * 0.27, 236, 300)), TOP = 50;
        /* rozvržení (otočení, karta vedle) se volí jednou podle největší jamky, aby neskákalo mezi jamkami */
        var U = { w: 0, h: 0 }; HOLES.forEach(function (hh) { if (hh.old) return; var q = hh._bb || (hh._bb = bbox(hh)); U.w = Math.max(U.w, q.x1 - q.x0); U.h = Math.max(U.h, q.y1 - q.y0); });
        var best = null;
        [[0, 0], [1, 0], [0, 1], [1, 1]].forEach(function (o) {
          var rot = o[0], sd = o[1], cw = rot ? U.h : U.w, ch = rot ? U.w : U.h;
          var aw = sd ? W - SP - 20 : W - 12, ah = sd ? H - 12 : H - TOP - 6;
          if (aw < 60 || ah < 60) return;
          var s = Math.min(aw / cw, ah / ch), sc = s * (sd ? 1.12 : 1) * (rot ? 0.95 : 1);
          if (!best || sc > best.sc) best = { rot: rot, side: sd, sc: sc, aw: aw, ah: ah };
        });
        best.cw = best.rot ? bh : bw; best.ch = best.rot ? bw : bh;
        best.s = Math.min(best.aw / best.cw, best.ah / best.ch, 1.25 * Math.min(best.aw / (best.rot ? U.h : U.w), best.ah / (best.rot ? U.w : U.h)));
        var s = best.s, ox, oy;
        if (best.side) { ox = 8 + (best.aw - best.cw * s) / 2; oy = 6 + (best.ah - best.ch * s) / 2; }
        else { ox = 6 + (best.aw - best.cw * s) / 2; oy = TOP + (best.ah - best.ch * s) / 2; }
        var M = best.rot ? [0, s, -s, 0, ox + b.y1 * s, oy - b.x0 * s] : [s, 0, 0, s, ox - b.x0 * s, oy - b.y0 * s];
        L = { rot: best.rot, side: best.side, s: s, M: M, SP: SP, cx: ox + best.cw * s / 2, top: oy, bot: oy + best.ch * s, left: ox, right: ox + best.cw * s };
        side.style.display = L.side ? 'flex' : 'none'; side.style.width = SP + 'px';
        pill.style.display = L.side ? 'none' : 'flex';
        if (L.side) { card.style.display = 'none'; }
        else card.style.display = cardOpen ? 'block' : 'none';
        var mid = L.side ? (W - SP - 8) / 2 : W / 2;
        banner.style.left = mid + 'px'; hint.style.left = mid + 'px'; intro.style.left = mid + 'px'; intro.style.top = (L.top + 10) + 'px';
        banner.style.top = (L.top + (L.bot - L.top) * 0.42) + 'px';
        hint.style.top = (L.top + (L.bot - L.top) * 0.55) + 'px';
        skip.style.right = (L.side ? SP + 20 : 12) + 'px';
        statKey = ''; paintHud();
        return true;
      }
      function P(x, y) { var M = L.M; return [M[0] * x + M[2] * y + M[4], M[1] * x + M[3] * y + M[5]]; }
      /* vektor na obrazovce → vektor na hřišti */
      function toCourse(sx, sy) { return L.rot ? [sy, -sx] : [sx, sy]; }
      function toScreen(cx, cy) { return L.rot ? [-cy, cx] : [cx, cy]; }

      /* ----- statická vrstva hřiště ----- */
      function poly(c, p) { c.beginPath(); for (var i = 0; i < p.length; i++) { if (i) c.lineTo(p[i][0], p[i][1]); else c.moveTo(p[i][0], p[i][1]); } c.closePath(); }
      function buildStatic() {
        var key = disp + ':' + W + 'x' + H + ':' + L.s.toFixed(3) + ':' + L.rot;
        if (statKey === key && statCv) return;
        statKey = key;
        statCv = statCv || document.createElement('canvas');
        statCv.width = cv.width; statCv.height = cv.height;
        var c = statCv.getContext('2d'), h = HOLES[C[disp]], M = L.M, s = L.s, k = dpr;
        c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, statCv.width, statCv.height);
        c.setTransform(M[0] * k, M[1] * k, M[2] * k, M[3] * k, M[4] * k, M[5] * k);
        c.lineJoin = 'round'; c.lineCap = 'round';
        /* dřevěný mantinel se stínem */
        c.save(); c.shadowColor = 'rgba(90,60,40,.28)'; c.shadowBlur = 16 * k; c.shadowOffsetY = 7 * k;
        poly(c, h.shape); c.lineWidth = 7; c.strokeStyle = WOOD_D; c.stroke(); c.restore();
        poly(c, h.shape); c.lineWidth = 6; c.strokeStyle = WOOD; c.stroke();
        poly(c, h.shape); c.lineWidth = 3.4; c.strokeStyle = '#F7EAD3'; c.stroke();
        /* plsť */
        poly(c, h.shape); c.fillStyle = FELT; c.fill();
        c.save(); poly(c, h.shape); c.clip();
        var b = bbox(h);
        for (var yy = Math.floor(b.y0 / 9) * 9; yy < b.y1; yy += 18) { c.fillStyle = FELT2; c.globalAlpha = 0.55; c.fillRect(b.x0 - 10, yy, b.x1 - b.x0 + 20, 9); }
        c.globalAlpha = 1;
        /* led */
        (h.ice || []).forEach(function (ic) {
          poly(c, ic); c.fillStyle = ICE; c.fill();
          c.save(); poly(c, ic); c.clip();
          c.lineCap = 'round'; var r1 = 11;
          for (var i = 0; i < 46; i++) {
            r1 = (r1 * 9301 + 49297) % 233280; var gx = b.x0 + (r1 / 233280) * (b.x1 - b.x0); r1 = (r1 * 9301 + 49297) % 233280; var gy = b.y0 + (r1 / 233280) * (b.y1 - b.y0); r1 = (r1 * 9301 + 49297) % 233280; var gl = 2 + (r1 / 233280) * 5;
            c.beginPath(); c.moveTo(gx, gy); c.lineTo(gx + gl, gy - gl * 0.8); c.lineWidth = i % 3 ? 0.35 : 0.6; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.75)' : 'rgba(130,175,200,.35)'; c.stroke();
          }
          poly(c, ic); c.lineWidth = 2.2; c.strokeStyle = 'rgba(255,255,255,.7)'; c.stroke();
          c.restore();
          poly(c, ic); c.lineWidth = 0.4; c.strokeStyle = 'rgba(110,155,180,.55)'; c.stroke();
        });
        /* svahy: světlejší pole a jemné šipky; zrychlovací pás: zlaté pole s výraznými šipkami */
        (h.slopes || []).forEach(function (sl) {
          if (sl.b) {
            var bl = Math.sqrt(sl.a[0] * sl.a[0] + sl.a[1] * sl.a[1]), wx = sl.a[0] / bl, wy = sl.a[1] / bl, p0 = sl.p[0], p2 = sl.p[2];
            var qx0 = Math.min(p0[0], p2[0]), qy0 = Math.min(p0[1], p2[1]), qx1 = Math.max(p0[0], p2[0]), qy1 = Math.max(p0[1], p2[1]);
            poly(c, sl.p); c.fillStyle = '#F3DFA6'; c.fill(); c.lineWidth = 0.5; c.strokeStyle = 'rgba(176,128,30,.6)'; c.stroke();
            c.save(); poly(c, sl.p); c.clip();
            var along = Math.abs(wx) > Math.abs(wy), len = along ? qx1 - qx0 : qy1 - qy0, wid = along ? qy1 - qy0 : qx1 - qx0, mid = along ? (qy0 + qy1) / 2 : (qx0 + qx1) / 2, hw = Math.min(wid * 0.32, 5.5), nC = Math.max(2, Math.round(len / 7));
            c.lineWidth = 1.5; c.strokeStyle = GOLD; c.lineJoin = 'round'; c.lineCap = 'round';
            for (var ci = 0; ci < nC; ci++) {
              var tpos = (ci + 0.62) / nC * len, ccx = along ? (wx > 0 ? qx0 + tpos : qx1 - tpos) : mid, ccy = along ? mid : (wy > 0 ? qy0 + tpos : qy1 - tpos);
              c.beginPath(); c.moveTo(ccx - wx * 2.6 - wy * hw, ccy - wy * 2.6 + wx * hw); c.lineTo(ccx, ccy); c.lineTo(ccx - wx * 2.6 + wy * hw, ccy - wy * 2.6 - wx * hw); c.stroke();
            }
            c.restore();
            return;
          }
          poly(c, sl.p); c.fillStyle = 'rgba(255,255,240,.10)'; c.fill();
          c.save(); poly(c, sl.p); c.clip();
          var al = Math.sqrt(sl.a[0] * sl.a[0] + sl.a[1] * sl.a[1]), ux = sl.a[0] / al, uy = sl.a[1] / al, bx = 1e9, by = 1e9, ex = -1e9, ey = -1e9;
          sl.p.forEach(function (q) { bx = Math.min(bx, q[0]); by = Math.min(by, q[1]); ex = Math.max(ex, q[0]); ey = Math.max(ey, q[1]); });
          c.strokeStyle = 'rgba(255,255,255,.24)'; c.lineWidth = 0.9;
          var row = 0;
          for (var y = by + 6; y < ey - 2; y += 10, row++) for (var x = bx + 5 + (row % 2) * 7; x < ex - 2; x += 14) {
            c.beginPath(); c.moveTo(x - ux * 2.2 - uy * 2.4, y - uy * 2.2 + ux * 2.4); c.lineTo(x + ux * 1.4, y + uy * 1.4); c.lineTo(x - ux * 2.2 + uy * 2.4, y - uy * 2.2 - ux * 2.4); c.stroke();
          }
          c.restore();
        });
        /* písek */
        (h.sand || []).forEach(function (sd) {
          poly(c, sd); c.fillStyle = SAND; c.fill(); c.lineWidth = 1.6; c.strokeStyle = SAND; c.stroke();
          c.save(); poly(c, sd); c.clip(); c.fillStyle = 'rgba(176,140,82,.28)';
          var r0 = 7;
          for (var i = 0; i < 90; i++) { r0 = (r0 * 9301 + 49297) % 233280; var px = sd[0][0] - 8 + (r0 / 233280) * 50; r0 = (r0 * 9301 + 49297) % 233280; var py = sd[0][1] - 8 + (r0 / 233280) * 50; c.beginPath(); c.arc(px, py, 0.35, 0, 6.2832); c.fill(); }
          c.restore();
          poly(c, sd); c.lineWidth = 0.5; c.strokeStyle = 'rgba(176,140,82,.35)'; c.stroke();
        });
        /* voda */
        (h.water || []).forEach(function (w) {
          poly(c, w); c.fillStyle = WATER; c.fill(); c.lineWidth = 1.4; c.strokeStyle = WATER; c.stroke();
          c.save(); poly(c, w); c.clip(); c.lineWidth = 2.4; c.strokeStyle = 'rgba(40,70,95,.18)'; poly(c, w); c.stroke(); c.restore();
        });
        (h.bridges || []).forEach(function (B) {
          c.save(); c.shadowColor = 'rgba(40,60,70,.35)'; c.shadowBlur = 6 * k; c.shadowOffsetY = 2 * k;
          c.fillStyle = '#DDBE8E'; c.fillRect(B[0], B[1] - 1, B[2] - B[0], B[3] - B[1] + 2); c.restore();
          c.strokeStyle = 'rgba(140,100,55,.45)'; c.lineWidth = 0.35;
          for (var py2 = B[1] + 1.5; py2 < B[3]; py2 += 3) { c.beginPath(); c.moveTo(B[0] + 0.3, py2); c.lineTo(B[2] - 0.3, py2); c.stroke(); }
          c.fillStyle = '#C9A672'; c.fillRect(B[0], B[1] - 1, 0.7, B[3] - B[1] + 2); c.fillRect(B[2] - 0.7, B[1] - 1, 0.7, B[3] - B[1] + 2);
        });
        /* trampolíny: rám, plachta, pružiny */
        (h.pads || []).forEach(function (pd) {
          var r = pd.r, w = r[2] - r[0], hh = r[3] - r[1];
          c.save(); c.shadowColor = 'rgba(70,40,50,.3)'; c.shadowBlur = 5 * k; c.shadowOffsetY = 2 * k;
          roundRect(c, r[0], r[1], w, hh, 2.2); c.fillStyle = '#8F2F4C'; c.fill(); c.restore();
          roundRect(c, r[0] + 1.5, r[1] + 1.5, w - 3, hh - 3, 1.2); c.fillStyle = '#FBE3DA'; c.fill();
          c.save(); roundRect(c, r[0] + 1.5, r[1] + 1.5, w - 3, hh - 3, 1.2); c.clip();
          c.lineWidth = 0.3; c.strokeStyle = 'rgba(190,70,104,.35)';
          for (var gx = r[0] - hh; gx < r[2]; gx += 2.2) { c.beginPath(); c.moveTo(gx, r[3]); c.lineTo(gx + hh, r[1]); c.stroke(); c.beginPath(); c.moveTo(gx, r[1]); c.lineTo(gx + hh, r[3]); c.stroke(); }
          c.restore();
          c.lineWidth = 0.9; c.strokeStyle = '#BE4668'; c.lineCap = 'round'; c.lineJoin = 'round';
          var mx = (r[0] + r[2]) / 2, my = (r[1] + r[3]) / 2, as = Math.min(w, hh) * 0.22;
          c.beginPath(); c.moveTo(mx - as * 1.6, my + as); c.quadraticCurveTo(mx, my - as * 2.4, mx + as * 1.6, my + as); c.stroke();
          c.beginPath(); c.moveTo(mx + as * 1.6 - as * 0.2, my + as - as * 1.0); c.lineTo(mx + as * 1.6, my + as); c.lineTo(mx + as * 1.6 - as * 1.0, my + as - as * 0.1); c.stroke();
        });
        (h.rails || []).forEach(function (rl) {
          c.save(); c.shadowColor = 'rgba(40,40,30,.35)'; c.shadowBlur = 4 * k; c.shadowOffsetY = 2 * k;
          c.beginPath(); rl.forEach(function (q, qi) { if (qi) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
          c.lineWidth = 2; c.strokeStyle = WOOD_D; c.lineCap = 'round'; c.stroke(); c.restore();
          c.beginPath(); rl.forEach(function (q, qi) { if (qi) c.lineTo(q[0], q[1]); else c.moveTo(q[0], q[1]); });
          c.lineWidth = 1.2; c.strokeStyle = '#F6E7CC'; c.stroke();
        });
        /* portály: tmavá jáma s barevným lemem (stejná barva = pár); jednosměrný výstup = jen kroužek se šipkou */
        (h.tele || []).forEach(function (t, ti) {
          var col = PCOL[ti % PCOL.length];
          for (var e = 0; e < 2; e++) {
            var tx = t[e * 2], ty = t[e * 2 + 1], exit = e === 1 && t.length > 4;
            c.beginPath(); c.arc(tx, ty, TR + 0.9, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.35)'; c.fill();
            if (exit) {
              c.beginPath(); c.arc(tx, ty, TR - 0.3, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.4)'; c.fill(); c.lineWidth = 1.1; c.strokeStyle = col; c.setLineDash([1.6, 1.3]); c.stroke(); c.setLineDash([]);
              var ea = t[4] * Math.PI / 1800, ux = Math.cos(ea), uy = Math.sin(ea);
              c.beginPath(); c.moveTo(tx - ux * 2 - uy * 1.6, ty - uy * 2 + ux * 1.6); c.lineTo(tx + ux * 2, ty + uy * 2); c.lineTo(tx - ux * 2 + uy * 1.6, ty - uy * 2 - ux * 1.6); c.lineWidth = 1; c.lineJoin = 'round'; c.strokeStyle = col; c.stroke();
            } else {
              var pg = c.createRadialGradient(tx, ty, 0.4, tx, ty, TR); pg.addColorStop(0, '#1E1626'); pg.addColorStop(0.7, '#3A2B4A'); pg.addColorStop(1, col);
              c.beginPath(); c.arc(tx, ty, TR, 0, 6.2832); c.fillStyle = pg; c.fill(); c.lineWidth = 0.9; c.strokeStyle = col; c.stroke();
            }
          }
        });
        /* jemný vnitřní stín u mantinelu */
        c.lineWidth = 2.6; c.strokeStyle = 'rgba(35,70,35,.13)'; poly(c, h.shape); c.stroke();
        c.restore();
        /* bloky a sloupky */
        (h.blocks || []).forEach(function (bl) {
          c.save(); c.shadowColor = 'rgba(70,50,30,.32)'; c.shadowBlur = 8 * k; c.shadowOffsetY = 4 * k;
          poly(c, bl); c.fillStyle = WOOD; c.fill(); c.restore();
          poly(c, bl); c.lineWidth = 0.6; c.strokeStyle = WOOD_D; c.stroke();
          c.save(); poly(c, bl); c.clip(); poly(c, bl); c.lineWidth = 2.2; c.strokeStyle = '#F8ECD8'; c.stroke(); c.restore();
        });
        (h.posts || []).forEach(function (q) {
          c.save(); c.shadowColor = 'rgba(70,50,30,.32)'; c.shadowBlur = 6 * k; c.shadowOffsetY = 3 * k;
          c.beginPath(); c.arc(q[0], q[1], q[2], 0, 6.2832); c.fillStyle = WOOD; c.fill(); c.restore();
          c.lineWidth = 0.5; c.strokeStyle = WOOD_D; c.stroke();
        });
        (h.bumpers || []).forEach(function (q) { drawBumper(c, q[0], q[1], q[2], 0, k); });
        /* jednosměrné branky: tenká lišta a šipky v povoleném směru */
        geo(h).ow.forEach(function (w) {
          var ex = w[2] - w[0], ey = w[3] - w[1], l = Math.sqrt(ex * ex + ey * ey), ux = ex / l, uy = ey / l, n = Math.max(2, Math.round(l / 5.5));
          c.beginPath(); c.moveTo(w[0], w[1]); c.lineTo(w[2], w[3]); c.lineWidth = 1.5; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
          c.setLineDash([1.4, 1.4]); c.lineWidth = 0.8; c.strokeStyle = '#8F2F4C'; c.lineCap = 'butt'; c.stroke(); c.setLineDash([]); c.lineCap = 'round';
          c.fillStyle = '#BE4668';
          for (var i = 0; i < n; i++) {
            var gx = w[0] + ex * (i + 0.5) / n, gy = w[1] + ey * (i + 0.5) / n;
            c.beginPath(); c.moveTo(gx + w[4] * 3.6, gy + w[5] * 3.6); c.lineTo(gx + w[4] * 1 + ux * 1.5, gy + w[5] * 1 + uy * 1.5); c.lineTo(gx + w[4] * 1 - ux * 1.5, gy + w[5] * 1 - uy * 1.5); c.closePath(); c.fill();
          }
        });
        /* odpaliště */
        var t = h.tee;
        c.save(); c.translate(t[0], t[1]);
        c.fillStyle = 'rgba(60,100,60,.35)'; roundRect(c, -5, -3.2, 10, 6.4, 1.6); c.fill();
        c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.arc(-3.4, 0, 0.45, 0, 6.2832); c.arc(3.4, 0, 0.45, 0, 6.2832); c.fill();
        c.restore();
        /* jamka */
        var cp = h.cup;
        c.beginPath(); c.arc(cp[0], cp[1], RC + 0.7, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.28)'; c.fill();
        var gr = c.createRadialGradient(cp[0] - 0.8, cp[1] - 0.8, 0.3, cp[0], cp[1], RC);
        gr.addColorStop(0, '#1F2A1E'); gr.addColorStop(0.75, '#2C3A2A'); gr.addColorStop(1, '#4A5C46');
        c.beginPath(); c.arc(cp[0], cp[1], RC, 0, 6.2832); c.fillStyle = gr; c.fill();
      }
      function roundRect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
      function drawBumper(c, x, y, r, glow, k) {
        c.save(); if (!glow) { c.shadowColor = 'rgba(120,40,60,.3)'; c.shadowBlur = 7 * k; c.shadowOffsetY = 3 * k; }
        c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fillStyle = '#D77F97'; c.fill(); c.restore();
        c.beginPath(); c.arc(x, y, r * 0.66, 0, 6.2832); c.fillStyle = glow ? 'rgba(255,248,240,1)' : '#FFF4EE'; c.fill();
        c.beginPath(); c.arc(x - r * 0.25, y - r * 0.28, r * 0.22, 0, 6.2832); c.fillStyle = 'rgba(255,255,255,.9)'; c.fill();
        c.beginPath(); c.arc(x, y, r - 0.25, 0, 6.2832); c.lineWidth = 0.5; c.strokeStyle = 'rgba(143,47,76,.45)'; c.stroke();
      }

      /* ----- kreslení snímku ----- */
      function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
      function draw(now) {
        if (!L) return;
        buildStatic();
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.clearRect(0, 0, cv.width, cv.height);
        ctx.drawImage(statCv, 0, 0);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        var h = HOLES[C[disp]], s = L.s, M = L.M;
        /* vlnky na vodě */
        if (h.water) {
          /* předpočítané polohy (jen celé uvnitř vody → není potřeba ořez), jedna barva, mění se jen průhlednost */
          var wv = h._wv && h._wvr === L.rot ? h._wv : waves(h), ux = L.rot ? 0 : 1, uy = L.rot ? -1 : 0, vx2 = -uy, vy2 = ux;
          ctx.setTransform(M[0] * dpr, M[1] * dpr, M[2] * dpr, M[3] * dpr, M[4] * dpr, M[5] * dpr);
          ctx.lineCap = 'round'; ctx.lineWidth = 0.45; ctx.strokeStyle = '#FFFFFF';
          for (var j = 0; j < wv.length; j += 3) {
            var ph = (now / 3200 + wv[j + 2]) % 1, wa = Math.sin(ph * Math.PI) * 0.38; if (wa < 0.03) continue;
            var cx2 = wv[j] + ux * ph * 3, cy2 = wv[j + 1] + uy * ph * 3;
            ctx.globalAlpha = wa; ctx.beginPath(); ctx.moveTo(cx2 - ux * 2.2, cy2 - uy * 2.2);
            ctx.quadraticCurveTo(cx2 - ux * 1.1 - vx2 * 0.45, cy2 - uy * 1.1 - vy2 * 0.45, cx2, cy2);
            ctx.quadraticCurveTo(cx2 + ux * 1.1 + vx2 * 0.45, cy2 + uy * 1.1 + vy2 * 0.45, cx2 + ux * 2.2, cy2 + uy * 2.2); ctx.stroke();
          }
          ctx.globalAlpha = 1; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        if (h.tele || h.movers || h.ferry || h.spin) drawDyn(now, h);
        /* efekty pod míčkem: kruhy na vodě, záblesk bumperu */
        fx = fx.filter(function (e) { return now - e.t0 < e.d; });
        fx.forEach(function (e) {
          var t = (now - e.t0) / e.d, p = P(e.x, e.y);
          if (t < 0) return;
          if (e.k === 'ring') { ctx.beginPath(); ctx.arc(p[0], p[1], (RB + 1 + ease(t) * 8) * s, 0, 6.2832); ctx.lineWidth = Math.max(1, 0.6 * s * (1 - t)); ctx.strokeStyle = 'rgba(255,255,255,' + (0.75 * (1 - t)) + ')'; ctx.stroke(); }
          if (e.k === 'bump') { ctx.beginPath(); ctx.arc(p[0], p[1], (e.r + 0.5 + t * 2.2) * s, 0, 6.2832); ctx.lineWidth = Math.max(1.5, 0.9 * s * (1 - t)); ctx.strokeStyle = 'rgba(232,178,58,' + (0.85 * (1 - t)) + ')'; ctx.stroke(); }
          if (e.k === 'hit') { ctx.beginPath(); ctx.arc(p[0], p[1], (RB + 0.6 + t * 3.2 * e.st) * s, 0, 6.2832); ctx.lineWidth = Math.max(1, 0.5 * s * (1 - t)); ctx.strokeStyle = 'rgba(255,250,235,' + (0.85 * e.st * (1 - t)) + ')'; ctx.stroke(); }
        });
        /* bumpery: pružný puls (překreslený přes statickou vrstvu) */
        var gc = geo(h).circ;
        for (var bi in bumpT) {
          var bt = (now - bumpT[bi]) / 380; if (bt < 0) continue; if (bt >= 1) { delete bumpT[bi]; continue; }
          var bc = gc[bi], bpp = P(bc[0], bc[1]), sc0 = 1 + 0.22 * Math.sin(bt * Math.PI) * (1 - bt * 0.5);
          ctx.save(); ctx.translate(bpp[0], bpp[1]); ctx.scale(s * sc0, s * sc0);
          ctx.beginPath(); ctx.arc(0, 0, bc[2] + 0.6, 0, 6.2832); ctx.fillStyle = 'rgba(232,178,58,' + (0.35 * (1 - bt)) + ')'; ctx.fill();
          drawBumper(ctx, 0, 0, bc[2], 1, dpr / dpr); ctx.restore();
        }
        /* zaměřování */
        var aimOn = drag && drag.ok && mode === 'aim';
        if (aimOn) drawAim(now);
        if (drag && mode === 'aim') drawSling();
        /* praporek (za míčkem, když míček leží v jamce, je schovaný) */
        drawFlag(now);
        /* stopa a míček */
        if (trail.length > 1) {
          for (var i = 1; i < trail.length; i++) {
            var a0 = P(trail[i - 1][0], trail[i - 1][1]), a1 = P(trail[i][0], trail[i][1]), al = i / trail.length;
            ctx.beginPath(); ctx.moveTo(a0[0], a0[1]); ctx.lineTo(a1[0], a1[1]); ctx.lineCap = 'round';
            ctx.lineWidth = Math.max(RB * s, 3.8) * 1.5 * al; ctx.strokeStyle = 'rgba(255,255,255,' + (0.38 * al) + ')'; ctx.stroke();
          }
        }
        if (ball.vis && ball.al > 0) {
          var wob = ball.wob || 0, bp = P(ball.x + (ball.dy || 0) * wob, ball.y - (ball.dx || 0) * wob), r = Math.max(RB * s, 3.8) * ball.sc;
          ctx.save(); ctx.globalAlpha = ball.al;
          ctx.beginPath(); ctx.ellipse(bp[0] + r * 0.35, bp[1] + r * 0.5, r * 1.02, r * 0.85, 0, 0, 6.2832); ctx.fillStyle = 'rgba(30,50,30,' + (0.28 * ball.sc) + ')'; ctx.fill();
          /* tmavší lem, aby byl míček vidět i na malém displeji */
          ctx.beginPath(); ctx.arc(bp[0], bp[1], r + 1.1, 0, 6.2832); ctx.fillStyle = 'rgba(43,30,34,.22)'; ctx.fill();
          if (!ballCv || ballR !== Math.max(RB * s, 3.8)) makeBall(Math.max(RB * s, 3.8));
          ctx.drawImage(ballCv, bp[0] - r, bp[1] - r, r * 2, r * 2);
          /* rotace: důlek, který se odvaluje ve směru pohybu */
          if (ball.roll && r > 3) {
            var sd2 = toScreen(ball.dx || 0, ball.dy || 0), ph2 = ball.roll % 6.2832, cs = Math.cos(ph2), sn = Math.sin(ph2);
            if (cs > -0.2) { ctx.save(); ctx.beginPath(); ctx.arc(bp[0], bp[1], r, 0, 6.2832); ctx.clip();
              ctx.beginPath(); ctx.ellipse(bp[0] + sd2[0] * sn * r * 0.62, bp[1] + sd2[1] * sn * r * 0.62, r * 0.2 * (0.4 + 0.6 * Math.max(0, cs)), r * 0.2, Math.atan2(sd2[1], sd2[0]), 0, 6.2832);
              ctx.fillStyle = 'rgba(150,130,110,' + (0.35 * Math.max(0, cs + 0.2)) + ')'; ctx.fill(); ctx.restore(); }
          }
          ctx.beginPath(); ctx.arc(bp[0], bp[1], r, 0, 6.2832); ctx.lineWidth = Math.max(1, r * 0.16); ctx.strokeStyle = ball.ring || 'rgba(120,100,80,.45)'; ctx.stroke();
          ctx.restore();
          /* jemný puls „jsi na řadě" */
          if (mode === 'aim' && !drag) {
            var ph = ((now - (ball.readyT || 0)) % 1600) / 1600;
            ctx.beginPath(); ctx.arc(bp[0], bp[1], r + 2 + ph * 9, 0, 6.2832); ctx.lineWidth = 1.6; ctx.strokeStyle = 'rgba(255,255,255,' + (0.55 * (1 - ph)) + ')'; ctx.stroke();
          }
        }
        /* částice (písek, voda, konfety z jamky) — v jednotkách hřiště, s odporem */
        if (parts.length) {
          parts = parts.filter(function (q) { return now - q.t0 < q.life; });
          parts.forEach(function (q) {
            var tt = (now - q.t0) / 1000; if (tt < 0) return;
            var k = (1 - Math.exp(-q.drag * tt)) / q.drag, x = q.x + q.vx * k, y = q.y + q.vy * k, pp = P(x, y), al = 1 - (now - q.t0) / q.life, rr = Math.max(1, q.r * s);
            ctx.globalAlpha = clamp(al * 1.4, 0, 1); ctx.fillStyle = q.c;
            if (q.sq) { ctx.save(); ctx.translate(pp[0], pp[1]); ctx.rotate(q.rot + tt * 9); ctx.fillRect(-rr, -rr * 0.55, rr * 2, rr * 1.1); ctx.restore(); }
            else { ctx.beginPath(); ctx.arc(pp[0], pp[1], rr, 0, 6.2832); ctx.fill(); }
          });
          ctx.globalAlpha = 1;
        }
        if (floats.length) {
          floats = floats.filter(function (f) { return now - f.t0 < 900; });
          floats.forEach(function (f) {
            var tt = (now - f.t0) / 900, pp = P(f.x, f.y);
            ctx.globalAlpha = 1 - tt * tt; ctx.font = '700 14px ' + F; ctx.textAlign = 'center'; ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(43,30,34,.8)'; ctx.fillStyle = '#FFE08A';
            ctx.strokeText(f.t, pp[0], pp[1] - 14 - 18 * ease(tt)); ctx.fillText(f.t, pp[0], pp[1] - 14 - 18 * ease(tt));
          });
          ctx.globalAlpha = 1;
        }
      }
      /* míček se předkreslí jednou (přechod barev v každém snímku je na telefonu drahý) */
      var ballCv = null, ballR = 0;
      function makeBall(r) {
        ballR = r; ballCv = ballCv || document.createElement('canvas'); var d = Math.ceil(r * 2 * dpr * 1.5), c = ballCv.getContext('2d'), q = d / 2; ballCv.width = ballCv.height = d;
        var g = c.createRadialGradient(q * 0.65, q * 0.6, q * 0.1, q, q, q); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.65, '#F7F2EA'); g.addColorStop(1, '#D9CFC2');
        c.beginPath(); c.arc(q, q, q, 0, 6.2832); c.fillStyle = g; c.fill();
      }
      function waves(h) {
        var o = [], rot = L.rot;
        h.water.forEach(function (w, wi) {
          var bx = 1e9, by = 1e9, ex = -1e9, ey = -1e9; w.forEach(function (q) { bx = Math.min(bx, q[0]); by = Math.min(by, q[1]); ex = Math.max(ex, q[0]); ey = Math.max(ey, q[1]); });
          var n = clamp(Math.round((ex - bx) * (ey - by) / 85), 4, 16);
          for (var j = 0; j < n; j++) {
            var x = bx + 3 + ((j * 0.618034 + wi * 0.31) % 1) * (ex - bx - 8), y = by + 3 + ((j * 0.7548777 + wi * 0.17) % 1) * (ey - by - 6);
            var x0 = rot ? x : x - 2.4, x1 = rot ? x : x + 5.4, y0 = rot ? y - 5.4 : y, y1 = rot ? y + 2.4 : y;
            if (inPoly(w, x0, y0) && inPoly(w, x1, y1) && inPoly(h.shape, x0, y0) && inPoly(h.shape, x1, y1)) o.push(x, y, (j * 0.37) % 1);
          }
        });
        h._wvr = rot; return h._wv = new Float64Array(o);
      }
      /* pohyblivé díly a víření portálů; kreslí se v jednotkách hřiště, bez alokací */
      var mvHold = 0, mvT0 = -1e9;
      function drawDyn(now, h) {
        var M = L.M, g = geo(h), i, j;
        ctx.save(); ctx.setTransform(M[0] * dpr, M[1] * dpr, M[2] * dpr, M[3] * dpr, M[4] * dpr, M[5] * dpr);
        ctx.lineCap = 'round';
        var te = h.tele;
        if (te) for (i = 0; i < te.length; i++) {
          var n2 = te[i].length > 4 ? 1 : 2; ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = 0.55;
          for (j = 0; j < n2; j++) {
            var tx = te[i][j * 2], ty = te[i][j * 2 + 1], ph = now / 520 + i * 1.3 + j * 2.1;
            ctx.beginPath(); ctx.arc(tx, ty, TR * 0.72, ph, ph + 1.5); ctx.stroke();
            ctx.beginPath(); ctx.arc(tx, ty, TR * 0.72, ph + 3.14, ph + 4.64); ctx.stroke();
            ctx.beginPath(); ctx.arc(tx, ty, TR * 0.38, -ph * 1.4, -ph * 1.4 + 2.2); ctx.stroke();
          }
        }
        var mv = g.mv, live = anim && anim.path, base = live ? (anim.phase === 'roll' ? anim.idx : anim.n) : 0, rw = live ? 1 : 1 - ease((now - mvT0) / 520), sn = h.spin;
        if (sn) for (i = 0; i < sn.length; i++) {
          var sc = sn[i], sa = base * sc.w / 4; if (!live) { sa = (mvHold * sc.w / 4) % 600; if (sa > 300) sa -= 600; if (sa < -300) sa += 600; sa *= rw; }
          sa = sa * Math.PI / 1800; var sg = sc.w > 0 ? 1 : -1;
          ctx.beginPath(); ctx.arc(sc.c[0], sc.c[1], sc.r, 0, 6.2832); ctx.fillStyle = '#CDB7DA'; ctx.fill();
          ctx.fillStyle = '#E6D9EE';
          for (j = 0; j < 6; j += 2) { ctx.beginPath(); ctx.moveTo(sc.c[0], sc.c[1]); ctx.arc(sc.c[0], sc.c[1], sc.r, sa + j * 1.0472, sa + (j + 1) * 1.0472); ctx.closePath(); ctx.fill(); }
          ctx.lineWidth = 1.1; ctx.strokeStyle = '#7A5AA6'; ctx.beginPath(); ctx.arc(sc.c[0], sc.c[1], sc.r - 0.5, 0, 6.2832); ctx.stroke();
          /* tři šipky po směru otáčení */
          ctx.lineWidth = 0.9; ctx.lineJoin = 'round';
          for (j = 0; j < 3; j++) {
            var a1 = sa + j * 2.0944 + 0.52, ar = sc.r * 0.66, ax1 = sc.c[0] + Math.cos(a1 + sg * 0.3) * ar, ay1 = sc.c[1] + Math.sin(a1 + sg * 0.3) * ar;
            ctx.beginPath(); ctx.arc(sc.c[0], sc.c[1], ar, a1 - 0.3, a1 + 0.3); ctx.stroke();
            var tx1 = -Math.sin(a1 + sg * 0.3) * sg, ty1 = Math.cos(a1 + sg * 0.3) * sg;
            ctx.beginPath(); ctx.moveTo(ax1 - tx1 * 1.7 - ty1 * 1.5, ay1 - ty1 * 1.7 + tx1 * 1.5); ctx.lineTo(ax1 + tx1 * 0.5, ay1 + ty1 * 0.5); ctx.lineTo(ax1 - tx1 * 1.7 + ty1 * 1.5, ay1 - ty1 * 1.7 - tx1 * 1.5); ctx.stroke();
          }
          ctx.beginPath(); ctx.arc(sc.c[0], sc.c[1], 1.5, 0, 6.2832); ctx.fillStyle = '#7A5AA6'; ctx.fill();
        }
        if (mv.length) {
          var md = g.md, o = 0;
          for (i = 0; i < mv.length; i++) {
            var m = mv[i], st = base;
            if (!live) { var per = m.k === 'rot' ? Math.abs(14400 / m.w) / m.n : m.k === 'ferry' ? ferryT(m) : m.T; st = mvHold % per; if (st > per / 2) st -= per; st *= rw; }
            var o0 = o; o = mover1(m, st, md, o);
            if (m.k === 'ferry') { drawFerry(m, md, o0); continue; }
            if (m.k !== 'rot') { ctx.lineWidth = 0.5; ctx.strokeStyle = 'rgba(43,30,34,.22)'; ctx.beginPath(); ctx.moveTo(m.a[0], m.a[1]); ctx.lineTo(m.b[0] + m.d[0], m.b[1] + m.d[1]); ctx.stroke(); }
            for (var pass = 0; pass < 2; pass++) {
              ctx.lineWidth = pass ? MT * 2 - 0.7 : MT * 2; ctx.strokeStyle = pass ? (m.k === 'rot' ? '#F6E7CC' : '#F2A28B') : (m.k === 'rot' ? '#B89460' : '#8F2F4C');
              ctx.beginPath(); for (j = o0; j < o; j += 4) { ctx.moveTo(md[j], md[j + 1]); ctx.lineTo(md[j + 2], md[j + 3]); } ctx.stroke();
            }
            if (m.k === 'rot') {
              ctx.beginPath(); ctx.arc(m.c[0], m.c[1], 2.3, 0, 6.2832); ctx.fillStyle = '#8F2F4C'; ctx.fill();
              ctx.beginPath(); ctx.arc(m.c[0], m.c[1], 1.1, 0, 6.2832); ctx.fillStyle = '#F6E7CC'; ctx.fill();
            }
          }
        }
        ctx.restore();
      }
      /* prám: prkenná paluba, zábradlí, vpředu závora (u druhého břehu zvednutá) */
      function drawFerry(m, md, o) {
        var x0 = m.r[0], x1 = m.r[2], y0 = md[o + 1], y1 = md[o + 3], y, up = md[o + 8] < -900, yf = m.dy < 0 ? y0 : y1;
        ctx.lineWidth = 0.6; ctx.setLineDash(DASH); ctx.strokeStyle = 'rgba(255,255,255,.55)';
        ctx.beginPath(); ctx.moveTo((x0 + x1) / 2, m.dy < 0 ? m.r[1] + m.dy : m.r[1]); ctx.lineTo((x0 + x1) / 2, m.dy < 0 ? m.r[3] : m.r[3] + m.dy); ctx.stroke(); ctx.setLineDash(NODASH);
        ctx.fillStyle = 'rgba(40,60,80,.25)'; ctx.fillRect(x0 - 0.6, y0 + 1, x1 - x0 + 1.2, y1 - y0 + 0.8);
        ctx.fillStyle = '#E2C08D'; ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
        ctx.lineWidth = 0.35; ctx.strokeStyle = 'rgba(140,100,55,.5)'; ctx.beginPath(); for (y = y0 + 3; y < y1 - 0.5; y += 3) { ctx.moveTo(x0 + 0.5, y); ctx.lineTo(x1 - 0.5, y); } ctx.stroke();
        ctx.lineWidth = 2; ctx.strokeStyle = '#B89460'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.stroke();
        ctx.lineWidth = 1.2; ctx.strokeStyle = '#F6E7CC'; ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x0, y1); ctx.moveTo(x1, y0); ctx.lineTo(x1, y1); ctx.stroke();
        if (!up) { ctx.lineWidth = 2; ctx.strokeStyle = '#8F2F4C'; ctx.beginPath(); ctx.moveTo(x0, yf); ctx.lineTo(x1, yf); ctx.stroke(); ctx.lineWidth = 1.2; ctx.strokeStyle = '#F2A28B'; ctx.beginPath(); ctx.moveTo(x0, yf); ctx.lineTo(x1, yf); ctx.stroke(); }
        /* šipka plavby */
        var cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, d = m.dy < 0 ? -1 : 1;
        ctx.lineWidth = 1.1; ctx.strokeStyle = 'rgba(143,47,76,.55)'; ctx.beginPath(); ctx.moveTo(cx - 3, cy - d * 1.4); ctx.lineTo(cx, cy + d * 1.6); ctx.lineTo(cx + 3, cy - d * 1.4); ctx.stroke();
      }
      var DASH = [1.6, 2], NODASH = [];
      function drawFlag(now) {
        var h = HOLES[C[disp]], cp = P(h.cup[0], h.cup[1]), s = L.s;
        var wig = now - flagT0 < 1400 ? Math.sin((now - flagT0) / 55) * 0.22 * (1 - (now - flagT0) / 1400) : 0;
        var len = Math.max(26, 11 * s), fw = Math.max(16, 6.5 * s), fh = Math.max(12, 4.6 * s);
        ctx.save(); ctx.translate(cp[0], cp[1]); ctx.rotate(wig);
        /* stín tyčky */
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(len * 0.42, len * 0.12); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(30,50,30,.18)'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -len); ctx.lineWidth = Math.max(1.6, 0.45 * s); ctx.strokeStyle = '#F6EFE6'; ctx.lineCap = 'round'; ctx.stroke();
        var wave = Math.sin(now / 420) * 1.2;
        ctx.beginPath(); ctx.moveTo(0, -len); ctx.quadraticCurveTo(fw * 0.5, -len + wave, fw, -len + fh * 0.5); ctx.quadraticCurveTo(fw * 0.5, -len + fh - wave * 0.5, 0, -len + fh); ctx.closePath();
        ctx.fillStyle = '#BE4668'; ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.font = '700 ' + Math.round(fh * 0.72) + 'px ' + F; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText(String(disp + 1), fw * 0.4, -len + fh * 0.53);
        ctx.restore();
      }
      function drawSling() {
        var r = drag, x0 = r.x0, y0 = r.y0;
        ctx.save();
        ctx.beginPath(); ctx.arc(x0, y0, POW_DZ, 0, 6.2832); ctx.setLineDash([3, 4]); ctx.lineWidth = 1.5; ctx.strokeStyle = r.ok ? 'rgba(43,30,34,.25)' : 'rgba(143,47,76,.7)'; ctx.stroke(); ctx.setLineDash([]);
        if (!r.ok && r.moved) { ctx.fillStyle = 'rgba(143,47,76,.85)'; ctx.font = '600 11px ' + F; ctx.textAlign = 'center'; ctx.fillText('zrušit', x0, y0 - POW_DZ - 6); }
        if (r.ok) { ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(r.x, r.y); ctx.lineWidth = 1.5; ctx.strokeStyle = 'rgba(43,30,34,.22)'; ctx.stroke(); ctx.beginPath(); ctx.arc(r.x, r.y, 5, 0, 6.2832); ctx.fillStyle = 'rgba(43,30,34,.18)'; ctx.fill(); }
        ctx.restore();
      }
      function powCol(u) { return u < 0.5 ? mix([78, 143, 107], [232, 178, 58], u * 2) : mix([232, 178, 58], [190, 70, 104], (u - 0.5) * 2); }
      function mix(a, b, t) { return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')'; }
      function drawAim() {
        var s = L.s, bp = P(ball.x, ball.y), u = drag.u, col = powCol(u);
        /* směrová šipka: délka = síla */
        var dir = toScreen(drag.cx, drag.cy), len = (RB + 2.5 + u * 11) * s, x1 = bp[0] + dir[0] * len, y1 = bp[1] + dir[1] * len, x0 = bp[0] + dir[0] * (RB + 0.8) * s, y0 = bp[1] + dir[1] * (RB + 0.8) * s;
        ctx.save(); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = Math.max(4, 1.1 * s); ctx.strokeStyle = 'rgba(43,30,34,.16)'; ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.lineWidth = Math.max(2.6, 0.7 * s); ctx.strokeStyle = col; ctx.stroke();
        var hx = Math.max(6, 1.7 * s), nx = -dir[1], ny = dir[0];
        ctx.beginPath(); ctx.moveTo(x1 + dir[0] * hx * 0.9, y1 + dir[1] * hx * 0.9); ctx.lineTo(x1 + nx * hx * 0.6, y1 + ny * hx * 0.6); ctx.lineTo(x1 - nx * hx * 0.6, y1 - ny * hx * 0.6); ctx.closePath(); ctx.fillStyle = col; ctx.fill();
        ctx.restore();
        /* tečkovaná předpověď (prvních 60 % dráhy) — přes šipku, aby byla vidět */
        if (predDirty) { pred = predict(); predDirty = false; }
        if (pred) {
          var dr = Math.max(1.6, 0.42 * s);
          for (var i = 0; i < pred.length; i++) {
            var q = P(pred[i][0], pred[i][1]), al = 0.95 * (1 - 0.7 * i / Math.max(1, pred.length));
            ctx.beginPath(); ctx.arc(q[0], q[1], dr, 0, 6.2832); ctx.fillStyle = 'rgba(255,255,255,' + al + ')'; ctx.fill();
            ctx.lineWidth = 0.8; ctx.strokeStyle = 'rgba(43,30,34,' + (0.28 * al) + ')'; ctx.stroke();
          }
        }
      }
      function predict() {
        if (!drag || !drag.ok) return null;
        var r = simulate(C[disp], ball.x, ball.y, drag.a, drag.p, true), pa = r.path, tot = 0, i;
        for (i = 2; i < pa.length; i += 2) tot += Math.sqrt((pa[i] - pa[i - 2]) * (pa[i] - pa[i - 2]) + (pa[i + 1] - pa[i - 1]) * (pa[i + 1] - pa[i - 1]));
        var lim = tot * PRED, acc = 0, next = RB + 2.2, out = [];
        for (i = 2; i < pa.length; i += 2) {
          acc += Math.sqrt((pa[i] - pa[i - 2]) * (pa[i] - pa[i - 2]) + (pa[i + 1] - pa[i - 1]) * (pa[i + 1] - pa[i - 1]));
          if (acc > lim) break;
          if (acc >= next) { out.push([pa[i], pa[i + 1]]); next += 2.6; }
        }
        return out;
      }

      /* ----- smyčka ----- */
      function active(now) { return !!(anim || drag || fx.length || parts.length || floats.length || timers.length || mode === 'aim' || now - flagT0 < 1500 || now - mvT0 < 600 || HOLES[C[disp]].water || HOLES[C[disp]].tele); }
      function frame(now) {
        raf = 0; if (dead) return;
        var due = timers.filter(function (t) { return t.t <= now; });
        if (due.length) { timers = timers.filter(function (t) { return t.t > now; }); due.forEach(function (t) { t.f(); }); }
        try {
          if (anim) stepAnim(now);
          /* když se nic nehýbe (jen vlnky / puls), stačí ~20 fps */
          var lazy = !anim && !drag && !fx.length && !parts.length && !floats.length && now - flagT0 > 1500 && !trail.length;
          if (!lazy || now - lastFrame > 48) { draw(now); lastFrame = now; }
        } catch (err) { if (window.console) console.warn('minigolf frame', err); }
        if (active(now) && !dead && document.visibilityState !== 'hidden') raf = requestAnimationFrame(frame);
      }
      function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
      function later(ms, f) { timers.push({ t: performance.now() + ms, f: f }); kick(); }
      function onVis() { if (document.visibilityState === 'visible') kick(); }
      document.addEventListener('visibilitychange', onVis);

      /* ----- animace rány ----- */
      /* o: { hi, from:[x,y], st:[a,p,X,Y,f], k: rychlost, ring, onEnd } */
      function playShot(o) {
        var r = simulate(C[o.hi], o.from[0], o.from[1], o.st[0], o.st[1], true);
        anim = { o: o, path: r.path, ev: r.ev, n: r.path.length / 2 - 1, f: o.st[4], t0: performance.now(), last: performance.now(), idx: 0, k: o.k || 1, ei: 0, phase: 'roll', endX: o.st[2] / 10, endY: o.st[3] / 10, inSand: false, lipT: -1e9 };
        trail = []; ball.vis = true; ball.sc = 1; ball.al = 1; ball.ring = o.ring || null;
        kick();
      }
      function stepAnim(now) {
        var a = anim, h = HOLES[C[a.o.hi]];
        if (a.phase === 'roll') {
          /* vlastní hodiny animace: u jamky se zpomalí (napětí při doťuknutí i vylipnutí) */
          var dms = clamp(now - a.last, 0, 50); a.last = now;
          var cdx = ball.x - h.cup[0], cdy = ball.y - h.cup[1], near = cdx * cdx + cdy * cdy < (RC * 2.2) * (RC * 2.2) && a.idx > 3;
          a.idx += dms / 1000 / DT * a.k * (near ? 0.38 : 1);
          var idx = a.idx;
          while (a.ei < a.ev.length && a.ev[a.ei][0] <= idx) { onEvent(a.ev[a.ei], now); a.ei++; }
          if (idx >= a.n) {
            var lx = a.path[a.n * 2], ly = a.path[a.n * 2 + 1];
            if (a.f === 1) { a.phase = 'drop'; a.t1 = now; a.dx = lx; a.dy = ly; dropFx(); }
            else if (a.f === 2 || a.f === 3) { a.phase = 'sink'; a.t1 = now; ball.x = lx; ball.y = ly; if (a.f === 2) splash(lx, ly, now); }
            else { a.phase = 'settle'; a.t1 = now; a.sx = lx; a.sy = ly; }
          } else {
            var i0 = Math.floor(idx), fr = idx - i0;
            var nx0 = a.path[i0 * 2] + (a.path[i0 * 2 + 2] - a.path[i0 * 2]) * fr, ny0 = a.path[i0 * 2 + 1] + (a.path[i0 * 2 + 3] - a.path[i0 * 2 + 1]) * fr;
            /* portál: skok v dráze se neinterpoluje */
            var tjx = a.path[i0 * 2 + 2] - a.path[i0 * 2], tjy = a.path[i0 * 2 + 3] - a.path[i0 * 2 + 1];
            if (tjx * tjx + tjy * tjy > 9) { nx0 = a.path[i0 * 2 + 2]; ny0 = a.path[i0 * 2 + 3]; trail.length = 0; }
            ball.sc = a.airN && idx < a.airS + a.airN ? 1 + 0.6 * Math.sin(Math.PI * clamp((idx - a.airS) / a.airN, 0, 1)) : 1;
            var mvx = nx0 - ball.x, mvy = ny0 - ball.y, mv = Math.sqrt(mvx * mvx + mvy * mvy);
            if (mv > 1e-6 && mv < 20) { ball.roll = (ball.roll || 0) + mv / RB; ball.dx = mvx / mv; ball.dy = mvy / mv; }
            ball.x = nx0; ball.y = ny0;
            /* vylipnutí: krátké zachvění kolem hrany */
            ball.wob = now - a.lipT < 420 ? Math.sin((now - a.lipT) / 26) * 0.35 * (1 - (now - a.lipT) / 420) : 0;
            /* písek: sprška zrnek při vjezdu a při jízdě */
            var sd = h.sand, inS = false;
            if (sd) for (var q = 0; q < sd.length; q++) if (inPoly(sd[q], ball.x, ball.y)) { inS = true; break; }
            if (inS && mv > 0.02) { var sp = mv / Math.max(dms, 1) * 1000; if (!a.inSand) { spray(ball.x, ball.y, ball.dx || 0, ball.dy || 0, Math.min(14, 5 + sp / 8), now); haptic(6); } else if (Math.random() < 0.35) spray(ball.x, ball.y, ball.dx || 0, ball.dy || 0, 1, now); }
            a.inSand = inS;
          }
          pushTrail();
          return;
        }
        var t;
        if (a.phase === 'settle') {
          /* doklouznutí na uložený výsledek (normálně je rozdíl 0, nanejvýš zaokrouhlení) */
          t = clamp((now - a.t1) / 120, 0, 1);
          ball.x = a.sx + (a.endX - a.sx) * t; ball.y = a.sy + (a.endY - a.sy) * t; pushTrail();
          if (t >= 1) finishAnim();
          return;
        }
        if (a.phase === 'drop') {
          t = clamp((now - a.t1) / 300, 0, 1);
          ball.x = a.dx + (h.cup[0] - a.dx) * ease(t * 1.3); ball.y = a.dy + (h.cup[1] - a.dy) * ease(t * 1.3);
          ball.sc = 1 - 0.6 * t * t; ball.al = 1 - Math.max(0, t - 0.6) / 0.4; ball.wob = 0; pushTrail();
          if (t >= 1) { ball.vis = false; finishAnim(); }
          return;
        }
        if (a.phase === 'sink') {
          t = clamp((now - a.t1) / 420, 0, 1);
          ball.sc = 1 - 0.6 * t; ball.al = 1 - t;
          if (t >= 1) {
            if (a.f === 2 || a.f === 3) { a.phase = 'pop'; a.t1 = now; ball.x = a.endX; ball.y = a.endY; trail = []; }
          }
          return;
        }
        if (a.phase === 'pop') {
          t = clamp((now - a.t1) / 280, 0, 1);
          ball.al = t; ball.sc = t < 1 ? 1 + 2.70158 * Math.pow(t - 1, 3) + 1.70158 * Math.pow(t - 1, 2) : 1;
          if (t >= 1) { ball.sc = 1; ball.al = 1; finishAnim(); }
        }
      }
      function pushTrail() { trail.push([ball.x, ball.y]); if (trail.length > 11) trail.shift(); }
      function finishAnim() {
        var a = anim; anim = null; trail = [];
        if (a.path) { mvHold = a.n; mvT0 = performance.now(); }
        if (a.f !== 1) { ball.x = a.endX; ball.y = a.endY; ball.vis = true; ball.sc = 1; ball.al = 1; }
        if (a.o.onEnd) a.o.onEnd();
        kick();
      }
      function onEvent(e, now) {
        var g = geo(HOLES[C[anim.o.hi]]);
        if (e[1] === 1) { var c = g.circ[e[3]]; fx.push({ k: 'bump', x: c[0], y: c[1], r: c[2], t0: now, d: 420 }); bumpT[e[3]] = now; haptic(10); }
        else if (e[1] === 0) { var st = clamp(e[2] / 60, 0.15, 1); fx.push({ k: 'hit', x: ball.x, y: ball.y, t0: now, d: 260, st: st }); if (e[2] > 18) haptic(Math.round(3 + st * 6)); }
        else if (e[1] === 3) { anim.airS = e[0]; anim.airN = e[2]; fx.push({ k: 'bump', x: ball.x, y: ball.y, r: RB + 1, t0: now, d: 380 }); floatTxt('Hop!', ball.x, ball.y, now); haptic(14); }
        else if (e[1] === 6) haptic(9);
        else if (e[1] === 5) { fx.push({ k: 'hit', x: ball.x, y: ball.y, t0: now, d: 300, st: 1 }); haptic(8); }
        else if (e[1] === 4) { fx.push({ k: 'ring', x: e[3], y: e[4], t0: now, d: 500 }); fx.push({ k: 'ring', x: e[5], y: e[6], t0: now, d: 600 }); haptic(16); }
        else if (e[1] === 2 && anim.f !== 1) { anim.lipT = now; floatTxt('Těsně!', HOLES[C[anim.o.hi]].cup[0], HOLES[C[anim.o.hi]].cup[1] - 4, now); haptic(12); }
      }
      function spray(x, y, dx, dy, n, now) {
        for (var i = 0; i < n; i++) { var an = Math.atan2(-dy, -dx) + (Math.random() - 0.5) * 2.4, sp = 6 + Math.random() * 16; parts.push({ x: x, y: y, vx: Math.cos(an) * sp + dx * 6, vy: Math.sin(an) * sp + dy * 6, t0: now, life: 320 + Math.random() * 260, r: 0.28 + Math.random() * 0.3, c: Math.random() < 0.5 ? '#D9BF8C' : '#C9A66B', drag: 5 }); }
      }
      function splash(x, y, now) {
        fx.push({ k: 'ring', x: x, y: y, t0: now, d: 900 }); fx.push({ k: 'ring', x: x, y: y, t0: now + 180, d: 900 }); fx.push({ k: 'ring', x: x, y: y, t0: now + 380, d: 900 });
        for (var i = 0; i < 16; i++) { var an = Math.random() * 6.2832, sp = 10 + Math.random() * 22; parts.push({ x: x, y: y, vx: Math.cos(an) * sp, vy: Math.sin(an) * sp, t0: now, life: 380 + Math.random() * 300, r: 0.3 + Math.random() * 0.45, c: i % 3 ? 'rgba(255,255,255,.95)' : '#B9D3E2', drag: 4.5 }); }
        haptic(22); setTimeout(function () { if (!dead) haptic(10); }, 140);
      }
      function confettiCup(now) {
        var h = HOLES[C[disp]], cols = ['#BE4668', '#3F6C8F', '#E8B23A', '#4E8F6B', '#F2A28B', '#FFFFFF'];
        for (var i = 0; i < 26; i++) { var an = Math.random() * 6.2832, sp = 14 + Math.random() * 26; parts.push({ x: h.cup[0], y: h.cup[1], vx: Math.cos(an) * sp, vy: Math.sin(an) * sp - 6, t0: now + Math.random() * 90, life: 700 + Math.random() * 500, r: 0.5 + Math.random() * 0.45, c: cols[i % cols.length], drag: 3.2, sq: true, rot: Math.random() * 6 }); }
      }
      function floatTxt(t, x, y, now) { floats.push({ t: t, x: x, y: y, t0: now }); }
      function dropFx() { flagT0 = performance.now(); confettiCup(flagT0); haptic(28); setTimeout(function () { if (!dead) haptic(14); }, 120); }
      function haptic(ms) { var n = performance.now(); if (n - lastHapt < 60) return; lastHapt = n; api.haptic(ms); }

      /* ----- tah: lokální stav (každá rána se uloží v okamžiku puštění) ----- */
      function tkey() { return KS + 't:' + v.id + ':' + v.me + ':' + v.rev; }
      function saveLocal() { if (local) ls(tkey(), JSON.stringify({ base: local.base, hs: local.hs })); }
      function clearLocal() { ls(tkey(), null); }
      function cleanOld() {
        try { var pre = KS + 't:' + v.id + ':' + v.me + ':', cur = tkey(); for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0 && k !== cur) localStorage.removeItem(k); } } catch (e) {}
      }
      function markSeen(n) { if (n > seen) { seen = n; ls(KS + 'seen:' + v.id + ':' + v.me, String(n)); } }
      function finishedCount() { var n = 0; if (!local) return 0; local.hs.forEach(function (f) { if (holeInfo(f).done) n++; }); return n; }
      function curHole() { if (!local) return -1; var n = finishedCount(); return local.base + n; }
      function curFl() { var n = finishedCount(); return local.hs[n] || null; }
      function turnDone() { return local && local.base + finishedCount() >= local.target; }

      function initLocal() {
        var s = v.state;
        if (local) return;
        var base = s.s[v.me].length, target = Math.min(NH, s.s[v.other].length + 1);
        if (base >= target) return;
        local = { base: base, target: target, hs: [] };
        cleanOld();
        var raw = ls(tkey()), d = null; try { d = raw ? JSON.parse(raw) : null; } catch (e) { d = null; }
        if (d && d.base === base && Array.isArray(d.hs) && d.hs.length <= target - base && d.hs.every(function (f) { return Array.isArray(f) && f.length % 5 === 0; })) local.hs = d.hs;
        if (turnDone()) { var lastH = base + local.hs.length - 1; setDisp(lastH); ball.vis = false; mode = 'commit'; paintHud(); later(250, tryCommit); return; }
        var fresh = !(curFl() && curFl().length);
        startHole(curHole(), fresh);
      }
      function startHole(hi, intro) {
        setDisp(hi);
        var fl = curFl(), at = ballAt(C[hi], fl);
        ball.x = at[0]; ball.y = at[1]; ball.vis = true; ball.sc = 1; ball.al = 1; ball.ring = null; ball.readyT = performance.now();
        mode = 'aim'; trail = [];
        if (intro) { showIntro(hi); popBall(); }
        paintHud(); kick();
      }
      function popBall() { anim = { o: { hi: disp }, phase: 'pop', t1: performance.now(), f: 0, endX: ball.x, endY: ball.y }; kick(); }
      function setDisp(hi) { if (hi !== disp) { disp = hi; flagT0 = -1e9; if (W) layout(); } }
      function canAim() { return !!(v.myTurn && !v.done && local && mode === 'aim' && !anim && !replay && L && !turnDone()); }

      function shoot(a, p) {
        if (!canAim()) return;
        var hi = curHole(), n = finishedCount();
        if (!local.hs[n]) local.hs[n] = [];
        var fl = local.hs[n], from = ballAt(C[hi], fl), st = shotResult(C[hi], from[0], from[1], a, p);
        for (var i = 0; i < 5; i++) fl.push(st[i]);
        tell(hi, fl.length / 5 - 1, st);
        saveLocal();                                  // dřív, než se míček rozjede — reload už ránu nevrátí
        hintN++; ls(KS + 'hint', String(hintN)); hintHide();
        mode = 'roll'; haptic(8); paintHud();
        playShot({ hi: hi, from: from, st: st, onEnd: function () { afterShot(hi, fl); } });
      }
      function afterShot(hi, fl) {
        if (dead || !local) return;
        var q = holeInfo(fl), last = fl[fl.length - 1];
        if (last === 2) showBanner('Voda!', '+1 trestná rána', 1100);
        if (!q.done) { mode = 'aim'; ball.readyT = performance.now(); paintHud(); kick(); return; }
        mode = 'between'; paintHud();
        var vt = verdict(q.score, HOLES[C[hi]].par, q.holed);
        showBanner(vt, 'Jamka ' + (hi + 1) + ' · ' + q.score + ' ' + ranW(q.score) + ' · par ' + HOLES[C[hi]].par, 1700);
        if (q.holed && q.score === 1) { try { api.confetti(); } catch (e) {} }
        /* konec tahu odešli hned, ať druhý nečeká na můj nápis; poslední jamku partie nech doznít */
        var endG = turnDone() && hi === NH - 1 && v.state.s[v.other].length >= NH;
        if (turnDone() && !endG) { tryCommit(); return; }
        later(endG ? 1000 : 1150, function () {
          if (dead || !local) return;
          if (turnDone()) { mode = 'commit'; paintHud(); tryCommit(); }
          else startHole(curHole(), true);
        });
      }

      /* ----- odeslání tahu (jediný commit na konci tahu) ----- */
      function tryCommit() {
        if (dead || committing || !local || !turnDone() || !v.myTurn) return;
        committing = true;
        var hs = local.hs.map(function (f) { return f.slice(); }), base = local.base, key = tkey();
        Promise.resolve(api.commit(function (s, vw) {
          var me = vw.me, o = vw.other;
          if (!s.s || s.s[me].length !== base) return null;
          var target = Math.min(NH, s.s[o].length + 1);
          if (base + hs.length !== target) return null;
          for (var i = 0; i < hs.length; i++) if (!holeInfo(hs[i]).done) return null;
          s.s[me] = s.s[me].concat(hs); s.n = (s.n || 0) + 1;
          var idx = []; for (var j = 0; j < hs.length; j++) idx.push(base + j);
          s.last = { by: me, h: idx };
          var nm = vw.names[me], g = fem(me) ? 'a' : '';
          if (s.s[me].length >= NH && s.s[o].length >= NH) {
            var tm = totalOf(s.s[me]), to = totalOf(s.s[o]), win = tm < to ? me : (tm > to ? o : 'draw');
            return { turn: o, winner: win, push: nm + ' dohrál' + g + ': ' + tm + ' : ' + to + (win === 'draw' ? ' — remíza' : win === me ? ' a vyhrál' + g : ' — vyhráváš!') };
          }
          var lh = base + hs.length - 1, sc = holeInfo(hs[hs.length - 1]).score;
          return { turn: o, push: nm + ' zahrál' + g + ' jamku ' + (lh + 1) + ' na ' + sc + ' ' + ranA(sc) + ' (par ' + HOLES[C[lh]].par + '). Jsi na řadě.' };
        })).then(function (r) {
          committing = false;
          if (dead) return;
          if (r) { ls(key, null); markSeen(r.state ? r.state.n : seen); if (!r.done) later(1300, function () { if (!v.myTurn && mode === 'idle') { cardOpen = true; hudSig = ''; paintHud(); } }); return; }
          if (local && v.myTurn && turnDone()) later(2500, tryCommit);
        }, function () { committing = false; if (!dead) later(3000, tryCommit); });
      }

      /* ----- přehrání soupeřových ran na jamce, kterou jdu hrát ----- */
      function replayTarget() {
        var s = v.state;
        if (!s.last || s.last.by !== v.other || s.n <= seen) return null;
        if (v.done) return s.last.h[s.last.h.length - 1];
        if (!v.myTurn) return null;
        var c = s.s[v.me].length;
        if (s.s[v.other].length > c && s.last.h.indexOf(c) >= 0) {
          var raw = ls(tkey()); if (raw && raw.indexOf('[[') >= 0) return null;   // rozehraná jamka po reloadu — nic nepřehrávej
          return c;
        }
        return null;
      }
      function startReplay(hi) {
        var s = v.state, o = v.other, fl = s.s[o][hi], n = s.n, nm = v.names[o];
        replay = { n: n, hi: hi }; local = null; drag = null; cardOpen = false;
        setDisp(hi); mode = 'replay';
        var at = HOLES[C[hi]].tee; ball.x = at[0]; ball.y = at[1]; ball.vis = true; ball.sc = 1; ball.al = 1; ball.ring = ui.color(o); trail = [];
        skip.style.display = 'flex'; hintHide();
        /* když soupeř nejdřív dohrál jamku, kterou jsem hrál já, řekni výsledek */
        var ans = s.last.h.filter(function (j) { return j !== hi; })[0];
        if (ans !== undefined && s.s[o][ans] && s.s[v.me][ans]) {
          var a1 = holeInfo(s.s[o][ans]).score, a2 = holeInfo(s.s[v.me][ans]).score;
          setCap(nm + ' dohrál' + (fem(o) ? 'a' : '') + ' jamku ' + (ans + 1) + ' na ' + a1 + ' (ty ' + a2 + '). Teď jamka ' + (hi + 1) + '…');
        } else setCap(nm + ' hraje jamku ' + (hi + 1) + '…');
        paintHud();
        var i = 0, pos = at.slice();
        var step = function () {
          if (dead || !replay || replay.n !== n) return;
          if (i * 5 >= fl.length) {
            var q = holeInfo(fl);
            showBanner(nm + ': ' + verdict(q.score, HOLES[C[hi]].par, q.holed), q.score + ' ' + ranW(q.score) + ' · par ' + HOLES[C[hi]].par, 1000);
            later(800, function () { if (replay && replay.n === n) endReplay(); });
            return;
          }
          var st = fl.slice(i * 5, i * 5 + 5), from = pos.slice(); i++;
          pos = [st[2] / 10, st[3] / 10];
          playShot({ hi: hi, from: from, st: st, k: 2.1, ring: ui.color(o), onEnd: function () { if (st[4] === 2) showBanner('Voda!', '+1', 700); later(st[4] === 2 ? 450 : 120, step); } });
        };
        later(300, step); kick();
      }
      /* ----- živé sledování: soupeř je ve hře taky, jeho rány vidím hned a záznam se pak nepřehrává ----- */
      var watch = null;             // { n, hi, got:[a,p,X,Y,f…], q:[], pos, busy, hold }
      function tell(hi, k, st) { if (api.link) api.link.send('shot', { n: v.state.n || 0, hi: hi, k: k, st: st }); }
      function onShot(m) {
        if (dead || !L || v.myTurn || v.done || replay || m.e !== 'shot' || m.n !== (v.state.n || 0)) return;
        var st = m.st, ok = Array.isArray(st) && st.length === 5 && st.every(function (x) { return typeof x === 'number' && isFinite(x); });
        if (!ok || !(m.hi >= 0 && m.hi < NH) || m.hi !== Math.floor(m.hi)) return;
        if (!watch) watch = { n: m.n, got: {}, q: [], busy: false, hold: false };
        var g = watch.got[m.hi] || (watch.got[m.hi] = []);
        if (g.length !== m.k * 5) return;          // něco mi uteklo → tahle jamka se normálně přehraje ze záznamu
        for (var i = 0; i < 5; i++) g.push(st[i]);
        watch.q.push({ hi: m.hi, k: m.k, st: st }); if (!watch.busy) nextWatch();
      }
      function nextWatch() {
        if (dead || !watch) return;
        var it = watch.q.shift();
        if (!it) { watch.busy = false; if (watch.hold) { watch.hold = false; reconcile(true); } return; }
        watch.busy = true; cardOpen = false; mode = 'watch'; setDisp(it.hi); ball.ring = ui.color(v.other);
        var g = watch.got[it.hi], from = it.k ? [g[it.k * 5 - 3] / 10, g[it.k * 5 - 2] / 10] : HOLES[C[it.hi]].tee.slice();
        ball.x = from[0]; ball.y = from[1]; ball.vis = true; ball.sc = 1; ball.al = 1; hintHide(); paintHud();
        playShot({ hi: it.hi, from: from, st: it.st, k: watch.q.length ? 2 : 1.1, ring: ui.color(v.other), onEnd: function () {
          if (dead || !watch) return;
          var q = holeInfo(g.slice(0, (it.k + 1) * 5));
          if (it.st[4] === 2) showBanner('Voda!', '+1', 700);
          if (!q.done) { nextWatch(); return; }
          showBanner(v.names[v.other] + ': ' + verdict(q.score, HOLES[C[it.hi]].par, q.holed), q.score + ' ' + ranW(q.score) + ' · par ' + HOLES[C[it.hi]].par, 1000);
          later(700, nextWatch);
        } });
      }
      function sawLive(hi) { var fl = v.state.s[v.other][hi], g = watch && watch.got[hi]; return !!(fl && g && JSON.stringify(g) === JSON.stringify(fl)); }
      if (api.link) api.link.on = onShot;

      function endReplay() {
        if (!replay) return;
        var n = replay.n; replay = null; anim = null; timers = []; trail = []; fx = [];
        skip.style.display = 'none'; markSeen(n); setCap('');
        mode = 'idle'; ball.ring = null; banner.style.opacity = '0';
        reconcile(true);
      }
      skip.addEventListener('click', function (e) { e.preventDefault(); endReplay(); });

      /* ----- klidový pohled (nejsem na tahu / konec) ----- */
      function showIdle() {
        var s = v.state, mine = s.s[v.me], hi;
        if (v.done) hi = NH - 1; else if (mine.length) hi = mine.length - 1; else hi = 0;
        setDisp(hi);
        mode = 'idle'; ball.ring = null; trail = [];
        var fl = mine[hi];
        if (fl && holeInfo(fl).holed) ball.vis = false; else { var at = ballAt(C[hi], fl); ball.x = at[0]; ball.y = at[1]; ball.vis = true; ball.sc = 1; ball.al = 1; }
        if (v.done) cardOpen = true;
        hintHide(); paintHud(); kick();
      }

      /* ----- HUD ----- */
      var capT = 0;
      function setCap(t) { sideCap.textContent = t || ''; capTxt = t || ''; paintHud(); }
      var capTxt = '';
      function showBanner(t, sub, ms) {
        banT.textContent = t; banS.textContent = sub || ''; banS.style.display = sub ? 'block' : 'none';
        banner.getAnimations && banner.getAnimations().forEach(function (a) { a.cancel(); });
        banner.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.7)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06)', offset: 0.14 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.24 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.85 }, { opacity: 0, transform: 'translate(-50%,-50%) scale(.96)' }], { duration: ms || 1500, easing: 'ease-out' });
      }
      function hintShow() {}
      function hintHide() {}
      /* jen před úplně první ranou hráče v celé hře (a jen do prvního dotyku) */
      function firstEver() { return !hintGone && mode === 'aim' && local && local.base === 0 && !v.state.s[v.me].length && !(local.hs[0] && local.hs[0].length); }
      var hintGone = false;
      function oppLoc(r) { return r === 'teri' ? 'Teri' : 'Mikim'; }
      /* vysvětlení netradičního pořadí: co mě v tomhle tahu čeká */
      function turnText() {
        if (!local) return '';
        var b = local.base, t = local.target, o = oppLoc(v.other), cur = curHole();
        if (t - b === 2) return cur === b ? 'Teď dohraješ jamku ' + (b + 1) + ' po ' + o + ' a pak první rozehraješ jamku ' + (b + 2) + '.' : 'Jamku ' + (b + 2) + ' rozehráváš jako první, ' + v.names[v.other] + ' ji dohraje po tobě.';
        if (b === 0) return 'Rozehraješ jamku 1, ' + v.names[v.other] + ' ji pak dohraje a rozehraje další.';
        return 'Poslední jamka — dohraješ jamku ' + (b + 1) + ' po ' + o + '.';
      }
      var introT = 0;
      /* krátká legenda k novým prvkům na jamce (nejvýš dva) */
      function tipsOf(h) {
        var t = [];
        if (h.movers) t.push(h.movers.some(function (m) { return m.k === 'rot'; }) ? 'Mlýn se roztočí, až odpálíš.' : 'Závory se rozjedou, až odpálíš.');
        if (h.ferry) t.push('Přívoz tě převeze, stačí na něj dojet.');
        if (h.spin) t.push('Kolotoč míček roztočí a vyhodí ven.');
        if (h.tele) t.push('Portál tě přenese do druhého stejné barvy.');
        if (h.pads) t.push('Trampolína tě s rozjezdem přenese přes vodu.');
        if (h.gates) t.push('Brankou projedeš jen po směru šipek.');
        if (h.ice) t.push('Na ledu to klouže.');
        if ((h.slopes || []).some(function (q) { return q.b; })) t.push('Zlatý pás tě popoveze.');
        return t.slice(0, 2).join(' ');
      }
      function showIntro(hi) {
        var h = HOLES[C[hi]], ex = turnText();
        inT.textContent = 'Jamka ' + (hi + 1) + ' · ' + h.name; inS.textContent = 'PAR ' + h.par + (h.water ? ' · POZOR NA VODU' : '');
        var tip = tipsOf(h); if (tip) ex = ex ? ex + ' ' + tip : tip;
        inX.textContent = ex; inX.style.display = ex ? 'block' : 'none';
        var ms = ex ? (tip ? 4200 : 3400) : 2000;
        intro.getAnimations && intro.getAnimations().forEach(function (a) { a.cancel(); });
        intro.animate([{ opacity: 0, transform: 'translate(-50%,-24px)' }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.1 }, { opacity: 1, transform: 'translate(-50%,0)', offset: 0.88 }, { opacity: 0, transform: 'translate(-50%,-12px)' }], { duration: ms, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      function myScores() {
        /* skóre: potvrzené + rozehrané v tomto tahu */
        var out = v.state.s[v.me].map(function (f) { return holeInfo(f).score; });
        if (local) local.hs.forEach(function (f, i) { var q = holeInfo(f); out[local.base + i] = q.done ? q.score : (q.n ? '(' + q.n + ')' : null); });
        return out;
      }
      function tableEl() {
        var me = v.me, o = v.other, rows = [[me, myScores()], [o, v.state.s[o].map(function (f) { return holeInfo(f).score; })]];
        var wrapT = el('div');
        if (v.done) {
          var a1 = totalOf(v.state.s[me]), a2 = totalOf(v.state.s[o]), dd = Math.abs(a1 - a2);
          wrapT.appendChild(el('div', { style: 'font:600 17px/1.2 ' + FS + ';padding:2px 4px 6px', text: v.winner === 'draw' ? 'Remíza ' + a1 + ' : ' + a2 : (v.winner === me ? 'Vyhrál' + (fem(me) ? 'a' : '') + ' jsi o ' + dd + ' ' + ranA(dd).replace('ránu', 'ránu') : v.names[o] + ' vyhrál' + (fem(o) ? 'a' : '') + ' o ' + dd + ' ' + ranA(dd)) }));
        }
        var tb = el('table', { style: 'width:100%;border-collapse:collapse;font:500 13px/1 ' + F + ';font-variant-numeric:tabular-nums;text-align:center' });
        var hd = el('tr'); hd.appendChild(el('th', { style: 'text-align:left;padding:5px 4px;font-weight:600;color:#9B868B;font-size:11px', text: 'Jamka' }));
        for (var i = 0; i < NH; i++) hd.appendChild(el('th', { style: 'padding:5px 0;font-weight:600;font-size:12px;color:' + (i === disp && mode !== 'idle' ? '#BE4668' : '#9B868B') + (i === disp && mode !== 'idle' ? ';background:#FBF0F2;border-radius:8px 8px 0 0' : ''), text: String(i + 1) }));
        hd.appendChild(el('th', { style: 'padding:5px 4px;font-weight:600;color:#9B868B;font-size:12px', text: 'Σ' }));
        tb.appendChild(hd);
        var pr = el('tr'), parTot = 0; for (i = 0; i < NH; i++) parTot += HOLES[C[i]].par; pr.appendChild(el('td', { style: 'text-align:left;padding:4px;color:#9B868B;font-size:11px', text: 'par' }));
        for (i = 0; i < NH; i++) pr.appendChild(el('td', { style: 'padding:4px 0;color:#9B868B' + (i === disp && mode !== 'idle' ? ';background:#FBF0F2' : ''), text: String(HOLES[C[i]].par) }));
        pr.appendChild(el('td', { style: 'padding:4px;color:#9B868B', text: String(parTot) })); tb.appendChild(pr);
        rows.forEach(function (rw) {
          var who = rw[0], sc = rw[1], tr = el('tr', { style: 'border-top:1px solid #F3E9E4' }), tot = 0, np = 0;
          tr.appendChild(el('td', { style: 'text-align:left;padding:7px 4px;font-weight:600;color:' + ui.color(who) + ';white-space:nowrap', text: (who === me ? 'Ty' : v.names[who]) }));
          for (var j = 0; j < NH; j++) {
            var x = sc[j], cell = el('td', { style: 'padding:3px 0' + (j === disp && mode !== 'idle' ? ';background:#FBF0F2' : '') });
            if (typeof x === 'number') {
              tot += x; np += HOLES[C[j]].par;
              var d = x - HOLES[C[j]].par, st = 'display:inline-flex;align-items:center;justify-content:center;width:24px;height:24px;border-radius:12px;font-weight:600;';
              st += x === 1 ? 'background:#E8B23A;color:#fff' : d < 0 ? 'background:#E4F0E8;color:#2F6B4A' : d === 0 ? 'color:#2B1E22' : 'color:#8F2F4C';
              cell.appendChild(el('span', { style: st, text: String(x) }));
            } else cell.appendChild(el('span', { style: 'color:#C9B8BC;font-style:' + (x ? 'italic' : 'normal'), text: x || '·' }));
            tr.appendChild(cell);
          }
          var dd = tot - np;
          tr.appendChild(el('td', { style: 'padding:3px 4px;font-weight:700;white-space:nowrap' }, [String(tot), np ? el('span', { style: 'font-weight:500;font-size:11px;color:#9B868B;margin-left:3px', text: dd === 0 ? 'E' : (dd > 0 ? '+' + dd : String(dd)) }) : null]));
          tb.appendChild(tr);
        });
        wrapT.appendChild(tb);
        return wrapT;
      }
      var hudSig = '';
      function paintHud() {
        if (!L) return;
        var hi = disp, h = HOLES[C[hi]], q = null;
        if ((mode === 'aim' || mode === 'roll' || mode === 'between') && local) { var fl = local.hs[curHole() - local.base] || (mode === 'between' ? local.hs[local.hs.length - 1] : null); q = fl ? holeInfo(fl) : null; }
        var strokes = q ? q.n : 0, txt;
        if (mode === 'replay' || mode === 'watch') txt = capTxt || (v.names[v.other] + ' · jamka ' + (hi + 1));
        else if (mode === 'aim' || mode === 'roll' || mode === 'between') txt = 'Jamka ' + (hi + 1) + '/' + NH + ' · par ' + h.par + ' · rány ' + strokes;
        else { var tm = totalOf(v.state.s[v.me]), to = totalOf(v.state.s[v.other]); txt = 'Skóre · ty ' + tm + ' : ' + to + ' ' + v.names[v.other]; }
        if (firstEver()) txt = '👆 Zatáhni kamkoli dozadu a pusť';
        if (briefTxt) txt = briefTxt;
        var sig = [txt, mode, hi, cardOpen, L.side, v.rev, local ? JSON.stringify(local.hs) : '', capTxt, turnText()].join('|');
        if (sig === hudSig) return; hudSig = sig;
        pillTxt.textContent = txt; pillCar.style.transform = cardOpen ? 'rotate(180deg)' : 'none';
        if (L.side) {
          sideTitle.textContent = 'Jamka ' + (hi + 1) + ' · ' + h.name;
          sideSub.textContent = mode === 'replay' || mode === 'watch' ? (v.names[v.other] + ' hraje…') : (mode === 'idle' ? (v.done ? 'Konec hry' : 'Hraje ' + v.names[v.other] + '…') : ('par ' + h.par + ' · rány ' + strokes));
          sideCard.textContent = ''; sideCard.appendChild(tableEl());
          sidePow.style.display = mode === 'aim' || mode === 'roll' ? 'flex' : 'none';
          if (mode !== 'replay' && !capTxt) sideCap.textContent = briefTxt || ((firstEver() ? 'Zatáhni prstem kamkoli dozadu a pusť. Tah zpátky k místu dotyku ránu zruší. ' : '') + (mode !== 'idle' ? turnText() : ''));
        } else {
          card.style.display = cardOpen ? 'block' : 'none';
          if (cardOpen) { card.textContent = ''; card.appendChild(tableEl()); var tt = mode !== 'idle' && mode !== 'replay' ? turnText() : ''; if (tt) card.appendChild(el('div', { style: 'font-size:12.5px;line-height:1.35;color:#6E595F;padding:8px 4px 2px;border-top:1px solid #F3E9E4;margin-top:4px', text: tt })); }
        }
      }
      function setPow(u, on) {
        var pct = Math.round(u * 100) + ' %';
        if (L && L.side) { sidePow.style.opacity = on ? '1' : '.35'; sPowFill.style.width = (u * 100) + '%'; sPowFill.style.background = powCol(u); sPowTxt.textContent = 'Síla'; return; }
        if (on) { pillTxt.style.display = 'none'; pillCar.style.display = 'none'; powBox.style.display = 'flex'; powTxt.textContent = 'Síla'; powFill.style.width = (u * 100) + '%'; powFill.style.background = powCol(u); }
        else { pillTxt.style.display = ''; pillCar.style.display = ''; powBox.style.display = 'none'; }
      }
      pill.addEventListener('click', function (e) { e.preventDefault(); cardOpen = !cardOpen; hudSig = ''; paintHud(); });
      card.addEventListener('click', function () { cardOpen = false; hudSig = ''; paintHud(); });

      /* ----- vstup: prak — stiskni kdekoli, táhni dozadu, pusť ----- */
      function ptOf(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      function aimFrom(x0, y0, x, y) {
        var dx = x - x0, dy = y - y0, len = Math.sqrt(dx * dx + dy * dy);
        if (len < POW_DZ) return { ok: false, len: len };
        var c = toCourse(-dx / len, -dy / len), u = clamp((len - POW_DZ) / (POW_FULL - POW_DZ), 0, 1);
        var a = Math.round(Math.atan2(c[1], c[0]) * 1800 / Math.PI); a = ((a % 3600) + 3600) % 3600;
        var p = Math.max(1, Math.round(1000 * Math.pow(u, POW_EXP)));
        return { ok: true, len: len, a: a, p: p, u: u, cx: COS[a], cy: SIN[a] };
      }
      cv.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (cardOpen && !L.side) { cardOpen = false; hudSig = ''; paintHud(); }
        if (replay) { endReplay(); return; }
        if (!canAim()) {
          if (!v.myTurn && !v.done && performance.now() - toastAt > 2500) { toastAt = performance.now(); api.toast('Teď hraje ' + v.names[v.other] + '.'); }
          return;
        }
        if (drag) return;
        var p = ptOf(e);
        drag = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, ok: false, moved: false, u: 0, hist: [{ x: p.x, y: p.y, t: e.timeStamp }] };
        try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        if (!hintGone) { hintGone = true; hudSig = ''; paintHud(); }
        kick();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return; e.preventDefault();
        var p = ptOf(e); drag.x = p.x; drag.y = p.y;
        drag.hist.push({ x: p.x, y: p.y, t: e.timeStamp }); if (drag.hist.length > 24) drag.hist.shift();
        var r = aimFrom(drag.x0, drag.y0, p.x, p.y);
        if (r.ok) { drag.moved = true; if (r.a !== drag.a || r.p !== drag.p) predDirty = true; drag.ok = true; drag.a = r.a; drag.p = r.p; drag.u = r.u; drag.cx = r.cx; drag.cy = r.cy; }
        else { drag.ok = false; drag.u = 0; }
        setPow(drag.u, drag.ok); kick();
      });
      function endDrag(e, cancel) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null; pred = null; setPow(0, false); kick();
        if (cancel) return;
        pill.style.top = '6px';
        var p = relPoint(d, e), r = aimFrom(d.x0, d.y0, p.x, p.y);
        lastRel = { raw: aimFrom(d.x0, d.y0, ptOf(e).x, ptOf(e).y), used: r };
        if (!r.ok) { if (d.moved) setCapBrief('Rána zrušena'); return; }
        shoot(r.a, r.p);
      }
      /* bod puštění: najdi poslední místo, kde prst „stál" (≥ 40 ms v okruhu 2,5 px). Pokud se od něj prst při
         zvedání posunul o méně než 8 px, je to škubnutí — směr se vezme z klidové polohy (síla z konečné); větší pohyb je záměr. */
      function relPoint(d, e) {
        var hs = d.hist, fin = ptOf(e), ref = null;
        for (var k = hs.length - 1; k >= 1 && !ref; k--) {
          var ok = true, span = 0;
          for (var j = k - 1; j >= 0; j--) {
            var dt = hs[k].t - hs[j].t; if (dt > 90) break;
            var qx = hs[k].x - hs[j].x, qy = hs[k].y - hs[j].y;
            if (qx * qx + qy * qy > 6.25) { ok = false; break; }
            span = dt;
          }
          if (ok && span >= 40) ref = hs[k];
        }
        if (!ref) return fin;
        var jx = fin.x - ref.x, jy = fin.y - ref.y;
        if (jx * jx + jy * jy >= 64) return fin;
        /* směr z klidové polohy, délka (= síla) z konečné polohy: pomalý dotah podél směru se neztratí */
        var rx = ref.x - d.x0, ry = ref.y - d.y0, rl = Math.sqrt(rx * rx + ry * ry), fl = Math.sqrt((fin.x - d.x0) * (fin.x - d.x0) + (fin.y - d.y0) * (fin.y - d.y0));
        if (rl < 1) return fin;
        return { x: d.x0 + rx / rl * fl, y: d.y0 + ry / rl * fl };
      }
      var briefT = 0, lastRel = null;
      var briefTxt = '';
      function setCapBrief(t) { briefTxt = t; hudSig = ''; paintHud(); clearTimeout(briefT); briefT = setTimeout(function () { briefTxt = ''; hudSig = ''; paintHud(); }, 1200); }
      cv.addEventListener('pointerup', function (e) { endDrag(e, false); });
      cv.addEventListener('pointercancel', function (e) { endDrag(e, true); });

      /* ----- sladění s view ----- */
      function sig() { var s = v.state; return [v.rev, v.turn, v.done, v.winner, s.n, v.myTurn, s.s.teri.length, s.s.miki.length].join('|'); }
      function reconcile(force) {
        var s = v.state;
        if (local && (s.s[v.me].length !== local.base || !v.myTurn || v.done)) { local = null; if (mode !== 'replay') mode = 'idle'; }
        if (s.last && s.last.by === v.me) markSeen(s.n);
        if (replay) return;
        /* právě sleduju soupeřovu ránu živě → dokoukej ji a pak pokračuj */
        if (watch && watch.busy && s.n >= watch.n) { watch.hold = true; return; }
        var rt = replayTarget();
        if (rt !== null && rt !== undefined && !v.done && sawLive(rt)) { markSeen(s.n); rt = null; }
        if (watch && s.n !== watch.n) { watch = null; mode = 'idle'; ball.ring = null; }
        if (rt !== null && rt !== undefined) { startReplay(rt); return; }
        if (v.myTurn && !v.done) {
          if (!local) initLocal();
          if (!local) showIdle();
          else { paintHud(); kick(); }
        } else if (!anim || force) { anim = null; showIdle(); }
      }

      /* ----- start ----- */
      var ro = null;
      function boot() {
        if (!layout()) return;
        if (!ro && window.ResizeObserver) { ro = new ResizeObserver(function () { if (!dead && (stage.clientWidth !== W || stage.clientHeight !== H)) { layout(); hudSig = ''; paintHud(); kick(); draw(performance.now()); } }); ro.observe(stage); }
        reconcile(); draw(performance.now()); kick();
      }
      lastSig = sig();
      if (!layout()) { var tries = 0, wait = function () { if (dead) return; if (layout()) boot(); else if (tries++ < 40) setTimeout(wait, 50); }; wait(); }
      else boot();

      /* ----- zkušební háček (hra na něm nezávisí) ----- */
      if (/[?&]dev\b/.test(location.search)) window.__minigolfTest = {
        info: function () { return { mode: mode, disp: disp, ball: [ball.x, ball.y, ball.vis], local: local && { base: local.base, target: local.target, hs: local.hs }, replay: !!replay, anim: !!anim, cardOpen: cardOpen, committing: committing, seen: seen, L: L && { rot: L.rot, side: L.side, s: L.s, top: L.top, bot: L.bot, left: L.left, right: L.right }, W: W, H: H, myTurn: v.myTurn, rev: v.rev, done: v.done, key: tkey() }; },
        /* body pro tažení prstem (souřadnice stránky), které dají ránu (a, p) */
        dragFor: function (a, p, x0, y0) {
          var r = cv.getBoundingClientRect(), u = Math.pow(p / 1000, 1 / POW_EXP), len = POW_DZ + u * (POW_FULL - POW_DZ) + 0.0;
          var d = toScreen(Math.cos(a * Math.PI / 1800), Math.sin(a * Math.PI / 1800));
          if (x0 === undefined) { x0 = (L.side ? (W - L.SP) / 2 : W / 2); y0 = H * 0.45; }
          return { sx: r.left + x0, sy: r.top + y0, ex: r.left + x0 - d[0] * len, ey: r.top + y0 - d[1] * len };
        },
        aimFrom: aimFrom,
        lastRelease: function () { return lastRel; },
        shot: function (a, p) { shoot(a, p); return true; },
        /* jen pro měření výkonu: přehraje animaci rány z odpaliště zobrazené jamky (stav hry nemění) */
        play: function (hi, a, p) { setDisp(hi); var t = HOLES[C[hi]].tee, st = shotResult(C[hi], t[0], t[1], a, p); playShot({ hi: hi, from: t, st: st }); return st; },
        /* zobrazí libovolnou jamku ze zásoby (index do HOLES) na místě hi-té jamky partie — jen pro snímky a měření */
        swap: function (slot, holeIdx) { C[slot] = holeIdx; statKey = ''; if (W) layout(); return HOLES[holeIdx].id; },
        course: function () { return C.map(function (i) { return HOLES[i].id; }); },
        show: function (hi) { setDisp(hi); var t = HOLES[C[hi]].tee; ball.x = t[0]; ball.y = t[1]; ball.vis = true; hudSig = ''; paintHud(); kick(); return L; },
        sim: SIM
      };

      return {
        update: function (nv) {
          v = nv; var sg = sig(); if (sg === lastSig) return; lastSig = sg;
          if (!L) return;
          reconcile();
        },
        destroy: function () {
          dead = true; if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); timers = [];
          document.removeEventListener('visibilitychange', onVis);
          try { delete window.__minigolfTest; } catch (e) { window.__minigolfTest = undefined; }
        }
      };
    }
  });
})();
