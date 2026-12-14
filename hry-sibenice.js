/* Šibenice — pověšenec pro dva (TukGames, viz hry/SPEC.md)

   PRAVIDLA: každý vymyslí slovo/frázi (2–24 znaků, česká písmena a mezery) pro druhého; pak každý hádá to druhého.
   Hádá se po základních písmenech A–Z (E odhalí E, É, Ě; C odhalí C, Č; CH = C a H). Mezery jsou vidět od začátku.
   8 chyb = kolo prohráno (osmá chyba dokreslí figurku). Vyhrává ten, kdo uhodl s menším počtem chyb; uhodnuto
   poráží neuhodnuto; při shodě rozhoduje menší počet všech tahů; oba neuhodli → méně chybějících písmen; jinak remíza.

   STATE: { w:{teri:'SLOVO'|null, miki:…}   tajné slovo, které vymyslel daný hráč (hádá ho druhý)
            h:{teri:'nápověda', miki:…}      nepovinná nápověda k jeho slovu
            g:{teri:'ESA…', miki:…}          písmena (A–Z, v pořadí), která daný hráč už hádal na slovo druhého }
   Vše ostatní (chyby, výhra) se dopočítá ze stavu. turn: 'both' dokud nejsou obě slova a nikdo nedohrál; kdo dohraje
   první, předá tah druhému (turn = jeho role); druhý dohrávající commitem nastaví winner.
   Tajemství: slovo, které hádám, je ve state (server nekontroluje), ale v DOM není, dokud nemám kolo za sebou –
   dlaždice neodhalených písmen jsou prázdné, bez textu i atributů.
   Test hook: window.__sibeniceTest = { timeScale (násobí délky animací), scenes } – existuje jen když URL obsahuje ?dev, hra na něm nezávisí. */
(function () {
  'use strict';
  var MAXW = 8, MAXLEN = 24, MAXHINT = 40, D_DROP = 28;
  var ROWS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];
  var INK = '#43323A', NS = 'http://www.w3.org/2000/svg';
  var DEVMODE = /[?&]dev(=|&|$)/.test(location.search);
  var TH = DEVMODE ? (window.__sibeniceTest = window.__sibeniceTest || {}) : {};   // test hook jen v ?dev
  TH.scenes = TH.scenes || [];
  function ts(ms) { return ms * (TH.timeScale || 1); }
  var REDUCE = false; try { REDUCE = window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}

  /* ---------- slova a pravidla ---------- */
  function baseOf(ch) { var b = ch.normalize('NFD').charAt(0).toUpperCase(); return (b >= 'A' && b <= 'Z') ? b : ''; }
  function cleanInput(s) {
    s = String(s || '').normalize('NFC').toLocaleUpperCase('cs').normalize('NFC');
    var out = '', prevSp = true, arr = Array.from(s);
    for (var i = 0; i < arr.length; i++) {
      var ch = arr[i];
      if (/\s/.test(ch)) { if (!prevSp) { out += ' '; prevSp = true; } }
      else if (baseOf(ch)) { out += ch; prevSp = false; }
    }
    return out;
  }
  function normWord(s) {
    var t = cleanInput(s).replace(/ +$/, ''), letters = t.replace(/ /g, '').length;
    return { text: t, letters: letters, ok: letters >= 2 && t.length >= 2 && t.length <= MAXLEN };
  }
  function normHint(s) { return String(s || '').replace(/\s+/g, ' ').trim().slice(0, MAXHINT); }
  function distinctOf(word) { var o = {}; Array.from(word).forEach(function (c) { var b = baseOf(c); if (b) o[b] = 1; }); return o; }
  function stat(word, gs) {
    gs = gs || '';
    var set = distinctOf(word), nd = Object.keys(set).length, hit = [], wrongL = [], hidden = 0;
    for (var i = 0; i < gs.length; i++) (set[gs[i]] ? hit : wrongL).push(gs[i]);
    Array.from(word).forEach(function (c) { var b = baseOf(c); if (b && gs.indexOf(b) < 0) hidden++; });
    var solved = hit.length >= nd, wrong = wrongL.length, failed = !solved && wrong >= MAXW;
    return { set: set, solved: solved, failed: failed, over: solved || failed, wrong: wrong, wrongL: wrongL, hit: hit, total: gs.length, hidden: hidden };
  }
  function resultOf(s, who) { var o = who === 'teri' ? 'miki' : 'teri'; return s.w[o] ? stat(s.w[o], s.g[who] || '') : null; }
  function decide(s) {
    var a = resultOf(s, 'teri'), b = resultOf(s, 'miki');
    if (a.solved !== b.solved) return a.solved ? 'teri' : 'miki';
    if (a.solved) {
      if (a.wrong !== b.wrong) return a.wrong < b.wrong ? 'teri' : 'miki';
      if (a.total !== b.total) return a.total < b.total ? 'teri' : 'miki';
      return 'draw';
    }
    if (a.hidden !== b.hidden) return a.hidden < b.hidden ? 'teri' : 'miki';
    return 'draw';
  }
  function turnOf(s) {
    if (!s.w.teri || !s.w.miki) return 'both';
    var a = resultOf(s, 'teri').over, b = resultOf(s, 'miki').over;
    return (a && !b) ? 'miki' : (b && !a) ? 'teri' : 'both';
  }
  function fem(r, f, m) { return r === 'teri' ? f : m; }
  function chybyNom(n) { return n === 0 ? 'bez chyb' : n === 1 ? '1 chyba' : (n <= 4 ? n + ' chyby' : n + ' chyb'); }
  function chybyOn(n) { return n === 0 ? 'bez chyby' : n === 1 ? 'na 1 chybu' : (n <= 4 ? 'na ' + n + ' chyby' : 'na ' + n + ' chyb'); }
  function pismen(n) { return n === 1 ? '1 písmeno' : (n >= 2 && n <= 4 ? n + ' písmena' : n + ' písmen'); }
  function zbyva(n) { return n === 1 ? 'zbývá 1 písmeno' : (n >= 2 && n <= 4 ? 'zbývají ' + n + ' písmena' : 'zbývá ' + n + ' písmen'); }
  function tahu(n) { return n === 1 ? '1 tah' : (n >= 2 && n <= 4 ? n + ' tahy' : n + ' tahů'); }
  var DAT = { teri: 'Teri', miki: 'Mikimu' }, GEN = { teri: 'Teri', miki: 'Mikiho' };
  var IDEAS = [['PALAČINKY', 'jídlo'], ['ZMRZLINA', 'sladké'], ['HORSKÉ KOLO', 'sport'], ['ŽLUŤOUČKÝ KŮŇ', 'zvíře'], ['VÁNOČNÍ STROMEK', 'svátky'], ['SVÍČKOVÁ', 'jídlo'],
    ['LETNÍ BOUŘKA', 'počasí'], ['VÝLET DO HOR', 'zážitek'], ['KAVÁRNA U ŘEKY', 'místo'], ['HRNEK ČAJE', 'věc'], ['PIKNIK V PARKU', 'zážitek'], ['NOČNÍ SOVA', 'zvíře'],
    ['BORŮVKOVÝ KOLÁČ', 'jídlo'], ['SNĚHULÁK', 'zima'], ['HOROLEZEC', 'povolání'], ['VELRYBA', 'zvíře'], ['ČOKOLÁDA', 'sladké'], ['KOCOUR V BOTÁCH', 'pohádka'],
    ['SVATEBNÍ DORT', 'oslava'], ['PODVEČERNÍ PROCHÁZKA', 'zážitek'], ['VÁLEČEK', 'kuchyně'], ['ŠKRPÁLKY', 'sport'], ['NEJLEPŠÍ MANŽEL', 'my dva'], ['DOVOLENÁ U MOŘE', 'sen']];

  /* ---------- kresba: ručně kreslená šibenice ---------- */
  function rng(seed) { return function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function smoothD(p) {
    var d = 'M' + p[0][0].toFixed(1) + ' ' + p[0][1].toFixed(1), len = 0;
    for (var i = 1; i < p.length - 1; i++) {
      var mx = (p[i][0] + p[i + 1][0]) / 2, my = (p[i][1] + p[i + 1][1]) / 2;
      d += ' Q' + p[i][0].toFixed(1) + ' ' + p[i][1].toFixed(1) + ' ' + mx.toFixed(1) + ' ' + my.toFixed(1);
    }
    var l = p[p.length - 1]; d += ' L' + l[0].toFixed(1) + ' ' + l[1].toFixed(1);
    for (var k = 1; k < p.length; k++) len += Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]);
    return { d: d, len: len * 1.02 };
  }
  function wobLine(x1, y1, x2, y2, seed, amp) {
    var r = rng(seed), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), n = Math.max(3, Math.round(L / 20)), nx = -dy / L, ny = dx / L, p = [];
    for (var i = 0; i <= n; i++) { var t = i / n, j = (i === 0 ? .3 : 1) * (r() - .5) * 2 * amp; p.push([x1 + dx * t + nx * j, y1 + dy * t + ny * j]); }
    p[n] = [x2 + dx / L * 1.2 + nx * (r() - .5) * amp, y2 + dy / L * 1.2 + ny * (r() - .5) * amp];
    return smoothD(p);
  }
  function wobCircle(cx, cy, rad, seed, amp) {
    var r = rng(seed), n = 20, p = [], a0 = -Math.PI / 2 - .35;
    for (var i = 0; i <= n; i++) { var a = a0 + i / n * Math.PI * 2.12, rr = rad + (r() - .5) * 2 * amp; p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
    return smoothD(p);
  }
  function mk(id, stage, x1, y1, x2, y2, seed, amp) { var a = wobLine(x1, y1, x2, y2, seed, amp), b = wobLine(x1 + .8, y1 - .6, x2 - .6, y2 + .7, seed + 91, amp * 1.8); return { d: a.d, len: a.len, sd: b.d, slen: b.len }; }
  var PARTS = [
    { id: 'ground', stage: 1, home: 'st', ink: 1, paths: [mk(0, 1, 14, 213, 188, 212, 3, 1.4), mk(0, 1, 28, 213, 26, 204, 5, .5), mk(0, 1, 31, 213, 32, 202, 6, .5), mk(0, 1, 34, 213, 39, 205, 7, .5), mk(0, 1, 166, 213, 164, 206, 8, .5), mk(0, 1, 169, 213, 170, 204, 9, .5), mk(0, 1, 172, 213, 177, 207, 10, .5)] },
    { id: 'post', stage: 2, home: 'st', ink: 1, paths: [mk(0, 2, 52, 213, 50, 22, 12, 1.3)] },
    { id: 'beam', stage: 3, home: 'st', ink: 1, paths: [mk(0, 3, 44, 24, 150, 22, 14, 1.2)] },
    { id: 'brace', stage: 3, home: 'st', ink: 1, paths: [mk(0, 3, 51, 74, 98, 25, 16, 1)] },
    { id: 'ropeA', stage: 4, home: 'swing', ink: 1, paths: [mk(0, 4, 140, 23, 140, 44, 18, .7)] },
    { id: 'ropeB', stage: 4, home: 'drop', ink: 1, paths: [mk(0, 4, 140, 44, 140, 63, 19, .7)] },
    { id: 'head', stage: 5, home: 'head', paths: (function () { var a = wobCircle(140, 80, 17, 21, .7), b = wobCircle(140.5, 80.3, 17.4, 77, 1.4); return [{ d: a.d, len: a.len, sd: b.d, slen: b.len }]; })() },
    { id: 'body', stage: 6, home: 'sq', paths: [mk(0, 6, 140, 97, 140, 148, 23, 1)] },
    { id: 'armL', stage: 7, home: 'armL', paths: [mk(0, 7, 140, 108, 118, 132, 25, .8)] },
    { id: 'armR', stage: 7, home: 'armR', paths: [mk(0, 7, 140, 108, 162, 132, 26, .8)] },
    { id: 'legL', stage: 8, home: 'sq0', paths: [mk(0, 8, 140, 148, 124, 184, 27, .8)] },
    { id: 'legR', stage: 8, home: 'sq0', paths: [mk(0, 8, 140, 148, 156, 184, 28, .8)] }
  ];
  var FIG_IDS = ['head', 'body', 'armL', 'armR', 'legL', 'legR'];
  var FACES = {
    smile: '<circle cx="133" cy="77" r="2.1" fill="#43323A" class="eye"/><circle cx="147" cy="77" r="2.1" fill="#43323A" class="eye"/><path d="M132 85 Q140 92 148 85" fill="none"/>',
    flat: '<circle cx="133" cy="77.5" r="2.1" fill="#43323A" class="eye"/><circle cx="147" cy="77.5" r="2.1" fill="#43323A" class="eye"/><path d="M127.5 72 L137.5 72.6 M143 70.5 L152 67.5" fill="none"/><path d="M134.5 88 Q139 86.6 146.5 89" fill="none"/>',
    worry: '<circle cx="133" cy="78" r="2.5" fill="#43323A" class="eye"/><circle cx="147" cy="78" r="2.5" fill="#43323A" class="eye"/><path d="M127 74.5 L136 70.5 M153 74.5 L144 70.5" fill="none"/><path d="M133 90 Q136.5 86 140 89 T147 88.5" fill="none"/><path d="M156 63 Q159.5 68 156 70.5 Q152.5 68 156 63 Z" fill="#8FB8D8" stroke="none"/>',
    oh: '<circle cx="133" cy="77" r="3" fill="#43323A" class="eye"/><circle cx="147" cy="77" r="3" fill="#43323A" class="eye"/><ellipse cx="140" cy="87.5" rx="3.2" ry="4.4" fill="#43323A" stroke="none"/><path d="M128 71 L136 66.5 M152 71 L144 66.5" fill="none"/>',
    dead: '<path d="M129.5 74 L136.5 81 M136.5 74 L129.5 81 M143.5 74 L150.5 81 M150.5 74 L143.5 81" fill="none"/><path d="M133 89.5 Q136.5 86 140 89.5 T147 89.5" fill="none"/>',
    happy: '<circle cx="127.5" cy="85" r="3.6" fill="#F2A28B" stroke="none" opacity=".6"/><circle cx="152.5" cy="85" r="3.6" fill="#F2A28B" stroke="none" opacity=".6"/><path d="M128.5 79 Q133 72.5 137.5 79 M142.5 79 Q147 72.5 151.5 79" fill="none"/><path d="M131 85 Q140 99 149 85 Z" fill="#8F2F4C" stroke-linejoin="round"/>'
  };
  function faceFor(stage) { return stage >= 8 ? 'oh' : stage >= 7 ? 'worry' : stage === 6 ? 'flat' : 'smile'; }
  function S(tag, attrs, parent) { var e = document.createElementNS(NS, tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }
  function easeInOut(t) { return t < .5 ? 2 * t * t : 1 - 2 * (1 - t) * (1 - t); }

  function makeScene(opts) {
    opts = opts || {};
    var mini = !!opts.mini, figCol = opts.color || '#BE4668', sw = mini ? 10.5 : 4.4;
    var card = document.createElement('div');
    card.className = 'sb-card' + (mini ? ' mini' : '');
    var svg = S('svg', { viewBox: '0 0 200 240', width: '100%', height: '100%', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
    svg.style.cssText = 'display:block;overflow:visible'; card.appendChild(svg);
    var G = {}, partEl = {};
    var ghost = S('g', { opacity: mini ? .16 : .07 }, svg);
    G.st = S('g', null, svg);
    G.bump = S('g', null, svg); G.swing = S('g', null, G.bump);
    G.ropeAg = S('g', null, G.swing); G.drop = S('g', null, G.swing);
    G.ropeBg = S('g', null, G.drop); G.sq = S('g', null, G.drop);
    G.sq0 = S('g', null, G.sq); G.bodyg = S('g', null, G.sq);
    G.armL = S('g', null, G.sq); G.armR = S('g', null, G.sq);
    G.head = S('g', null, G.sq); G.fx = S('g', null, svg);
    G.pen = null;
    [G.bump, G.swing, G.ropeAg].forEach(function (g) { g.style.transformOrigin = '140px 23px'; });
    G.sq.style.transformOrigin = '140px 184px'; G.armL.style.transformOrigin = '140px 108px'; G.armR.style.transformOrigin = '140px 108px';
    G.head.style.transformOrigin = '140px 97px';
    var homeEl = { st: G.st, swing: G.ropeAg, drop: G.ropeBg, head: G.head, sq: G.bodyg, sq0: G.sq0, armL: G.armL, armR: G.armR };
    // ropeA do vlastní skupiny (twitch), ropeB v drop
    var headFill = S('circle', { cx: 140, cy: 80, r: 16.5, fill: '#FFFCF9' }, G.head);
    PARTS.forEach(function (p) {
      var g = S('g', { 'data-part': p.id }, homeEl[p.home]); partEl[p.id] = g;
      var col = p.ink ? INK : figCol;
      p.paths.forEach(function (pp) {
        var m = S('path', { d: pp.d, fill: 'none', stroke: col, 'stroke-width': sw, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g); pp.m = m;
        var sk = S('path', { d: pp.sd, fill: 'none', stroke: col, 'stroke-width': mini ? 0 : 1.4, 'stroke-linecap': 'round', opacity: .42 }, g); pp.s = sk;
      });
    });
    PARTS.forEach(function (p) { if (p.id === 'ropeB') return; p.paths.forEach(function (pp) { S('path', { d: pp.sd, fill: 'none', stroke: INK, 'stroke-width': mini ? 5 : 2.6, 'stroke-dasharray': '1 7', 'stroke-linecap': 'round' }, ghost); }); });
    G.head.appendChild(headFill); // pod čáru hlavy
    G.head.insertBefore(headFill, G.head.firstChild);
    var faceG = S('g', { fill: 'none', stroke: INK, 'stroke-width': mini ? 4.2 : 2.3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, G.head), faces = {};
    Object.keys(FACES).forEach(function (k) { var g = S('g', null, faceG); g.innerHTML = FACES[k]; g.style.display = 'none'; faces[k] = g; });
    // efekty
    var sparks = [], i;
    [[110, 66], [176, 60], [104, 150], [180, 138], [160, 36]].forEach(function (c, ix) {
      var s = S('path', { d: 'M' + (c[0] - 6) + ' ' + c[1] + ' L' + (c[0] + 6) + ' ' + c[1] + ' M' + c[0] + ' ' + (c[1] - 6) + ' L' + c[0] + ' ' + (c[1] + 6) + ' M' + (c[0] - 3.5) + ' ' + (c[1] - 3.5) + ' L' + (c[0] + 3.5) + ' ' + (c[1] + 3.5) + ' M' + (c[0] + 3.5) + ' ' + (c[1] - 3.5) + ' L' + (c[0] - 3.5) + ' ' + (c[1] + 3.5), stroke: '#E8B23A', 'stroke-width': mini ? 5 : 2.4, 'stroke-linecap': 'round', fill: 'none' }, G.fx);
      s.style.display = 'none'; s.style.transformBox = 'fill-box'; s.style.transformOrigin = 'center'; sparks.push(s);
    });
    var stars = S('g', null, G.fx); stars.style.display = 'none'; stars.style.transformOrigin = '140px 66px';
    [0, 1, 2].forEach(function (k) { var a = k * 2.0944, cx = 140 + Math.cos(a) * 17, cy = 66 + Math.sin(a) * 6; S('path', { d: 'M' + (cx - 4.5) + ' ' + cy + ' L' + (cx + 4.5) + ' ' + cy + ' M' + cx + ' ' + (cy - 4.5) + ' L' + cx + ' ' + (cy + 4.5), stroke: '#E8B23A', 'stroke-width': mini ? 6 : 2.6, 'stroke-linecap': 'round' }, stars); });
    var burst = S('g', { stroke: INK, 'stroke-width': mini ? 5 : 2.4, 'stroke-linecap': 'round' }, G.fx); burst.style.display = 'none';
    for (i = 0; i < 6; i++) { var a = -Math.PI / 2 + (i - 2.5) * 0.9; S('path', { d: 'M' + (140 + Math.cos(a) * 5).toFixed(1) + ' ' + (44 + Math.sin(a) * 5).toFixed(1) + ' L' + (140 + Math.cos(a) * 13).toFixed(1) + ' ' + (44 + Math.sin(a) * 13).toFixed(1) }, burst); }
    var dust = S('g', { fill: 'none', stroke: '#B8A59B', 'stroke-width': mini ? 5 : 2.2, 'stroke-linecap': 'round' }, G.fx); dust.style.display = 'none';
    var dustL = S('path', { d: 'M126 210 Q116 208 110 213' }, dust), dustR = S('path', { d: 'M154 210 Q164 208 170 213' }, dust);
    var pen = null;
    if (!mini) {
      pen = S('g', { opacity: 0 }, svg);
      S('path', { d: 'M0 0 L6 -2.6 L6 2.6 Z', fill: '#F0D5A8' }, pen); S('path', { d: 'M0 0 L1.9 -.85 L1.9 .85 Z', fill: INK }, pen);
      S('rect', { x: 6, y: -2.6, width: 18, height: 5.2, fill: '#E8B23A' }, pen); S('rect', { x: 24, y: -2.6, width: 3, height: 5.2, fill: '#B8B8C2' }, pen); S('rect', { x: 27, y: -2.6, width: 3.4, height: 5.2, rx: 1.2, fill: '#E58A9B' }, pen);
    }

    // ptáček, který si sedne na břevno (fáze 3–5)
    var bird = S('g', { 'data-bird': 1 }, G.st), birdHead;
    bird.style.display = 'none'; bird.style.transformOrigin = '107px 22px';
    if (!mini) {
      S('path', { d: 'M98 21 Q94 13 99 7.5 Q106 3 113 8.5 Q117 15 116 21 Z', fill: '#E58A9B', stroke: INK, 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, bird);
      S('path', { d: 'M99 16 Q104 21 111 15 Q107 11 99 16', fill: '#F6C2CB', stroke: 'none' }, bird);
      S('path', { d: 'M98 14 L89 18 L99 19 Z', fill: '#E8B23A', stroke: INK, 'stroke-width': .9, 'stroke-linejoin': 'round' }, bird);  /* ocásek vlevo */
      birdHead = S('g', null, bird); birdHead.style.transformBox = 'fill-box'; birdHead.style.transformOrigin = '50% 90%';
      S('circle', { cx: 112, cy: 6.5, r: 6.2, fill: '#E58A9B', stroke: INK, 'stroke-width': 1.5 }, birdHead);
      S('path', { d: 'M117.5 5.5 L123.5 7.4 L117.7 9 Z', fill: '#E8B23A', stroke: INK, 'stroke-width': .9, 'stroke-linejoin': 'round' }, birdHead);
      S('circle', { cx: 113, cy: 5, r: 1.1, fill: INK }, birdHead);
      S('path', { d: 'M104 21.5 L104 25 M109 21.5 L109 25', stroke: INK, 'stroke-width': 1.2, 'stroke-linecap': 'round' }, bird);
    }
    /* --- stav --- */
    var cur = null, token = 0, raf = 0, timers = [], anims = [], loops = {}, drawn = {};
    var shownFace = null;
    function later(fn, ms) { var id = setTimeout(function () { fn(); }, ms); timers.push(id); return id; }
    function anim(el, kf, o) { var a = el.animate(kf, o); anims.push(a); return a; }
    function cancelAll() {
      token++; if (raf) cancelAnimationFrame(raf); raf = 0;
      timers.forEach(clearTimeout); timers = [];
      anims.forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = [];
      if (pen) pen.setAttribute('opacity', 0);
    }
    function stopLoop(k) { if (loops[k]) { loops[k].forEach(function (a) { try { a.cancel(); } catch (e) {} }); delete loops[k]; } }
    function stopLoops() { Object.keys(loops).forEach(stopLoop); }
    function angleOf(el) { try { var m = getComputedStyle(el).transform; if (!m || m === 'none') return 0; var v = m.match(/matrix\(([^)]+)\)/)[1].split(',').map(parseFloat); return Math.atan2(v[1], v[0]) * 180 / Math.PI; } catch (e) { return 0; } }
    function setFace(name, pop) {
      Object.keys(faces).forEach(function (k) { faces[k].style.display = k === name ? '' : 'none'; });
      shownFace = name;
      if (pop && name && !REDUCE) { faceG.style.transformBox = 'fill-box'; faceG.style.transformOrigin = 'center'; anim(faceG, [{ transform: 'scale(.7)' }, { transform: 'scale(1.1)', offset: .6 }, { transform: 'scale(1)' }], { duration: ts(260), easing: 'ease-out' }); }
    }
    function partVisible(p, stage, outcome) {
      if (outcome === 'won' && FIG_IDS.indexOf(p.id) >= 0) return true;
      if (outcome === 'won' && p.id === 'ropeB') return false;
      if (outcome === 'won' && p.id === 'ground') return true;
      return p.stage <= stage;
    }
    function clearDash(pp) { [pp.m, pp.s].forEach(function (e) { e.style.strokeDasharray = ''; e.style.strokeDashoffset = ''; e.style.visibility = ''; }); }
    function sizeCard() { svg.setAttribute('aria-label', 'Šibenice: ' + (cur ? cur.stage : 0) + ' z ' + MAXW + ' chyb'); }
    function startSwing(amp, leadIn) {
      stopLoop('sw');
      if (!amp || REDUCE) return;
      var a0 = leadIn ? angleOf(G.swing) : (Math.random() < .5 ? -amp : amp), list = [];
      var loop = function () { var an = G.swing.animate([{ transform: 'rotate(' + (-amp) + 'deg)' }, { transform: 'rotate(' + amp + 'deg)' }], { duration: ts(2200), direction: 'alternate', iterations: Infinity, easing: 'cubic-bezier(.45,0,.55,1)' }); an.currentTime = ts(Math.random() * 2200); list.push(an); loops.sw = list; };
      if (leadIn) { var lead = G.swing.animate([{ transform: 'rotate(' + a0 + 'deg)' }, { transform: 'rotate(' + (-amp) + 'deg)' }], { duration: ts(600), easing: 'ease-out' }); list.push(lead); loops.sw = list; lead.onfinish = function () { if (loops.sw === list) loop(); }; }
      else loop();
    }
    function startBlink() {
      if (loops.blink || REDUCE) return;
      var list = [];
      ['smile', 'flat', 'worry', 'oh'].forEach(function (k, ix) {
        Array.prototype.forEach.call(faces[k].querySelectorAll('.eye'), function (e) {
          e.style.transformBox = 'fill-box'; e.style.transformOrigin = 'center';
          var an = e.animate([{ transform: 'scaleY(1)', offset: 0 }, { transform: 'scaleY(1)', offset: .9 }, { transform: 'scaleY(.08)', offset: .94 }, { transform: 'scaleY(1)', offset: .98 }, { transform: 'scaleY(1)' }], { duration: ts(4200), iterations: Infinity, delay: ts(ix * 700) });
          list.push(an);
        });
      });
      loops.blink = list;
    }
    function startDizzy() {
      if (loops.dizzy || REDUCE) { stars.style.display = REDUCE ? '' : stars.style.display; if (loops.dizzy) return; }
      stars.style.display = '';
      if (!REDUCE) loops.dizzy = [stars.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }], { duration: ts(2600), iterations: Infinity })];
    }
    function startCheer() {
      if (loops.cheer || REDUCE) return;
      var l = [];
      l.push(G.sq.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-8px)', offset: .42, easing: 'ease-in' }, { transform: 'translateY(0)', offset: .75 }, { transform: 'translateY(0)' }], { duration: ts(820), iterations: Infinity, easing: 'ease-out' }));
      l.push(G.armL.animate([{ transform: 'rotate(76deg)' }, { transform: 'rotate(106deg)' }], { duration: ts(410), direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
      l.push(G.armR.animate([{ transform: 'rotate(-106deg)' }, { transform: 'rotate(-76deg)' }], { duration: ts(410), direction: 'alternate', iterations: Infinity, easing: 'ease-in-out' }));
      sparks.forEach(function (s, ix) { s.style.display = ''; l.push(s.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.15)', opacity: 1, offset: .5 }, { transform: 'scale(.3)', opacity: 0 }], { duration: ts(1500), iterations: Infinity, delay: ts(ix * 280) })); });
      loops.cheer = l;
    }
    function applyStatic(target) {
      var st = target.stage, oc = target.outcome;
      PARTS.forEach(function (p) { var vis = partVisible(p, st, oc); partEl[p.id].style.display = vis ? '' : 'none'; p.paths.forEach(clearDash); });
      headFill.style.display = (oc === 'won' || st >= 5) ? '' : 'none';
      G.drop.style.transform = oc === 'won' ? 'translateY(' + D_DROP + 'px)' : '';
      G.swing.style.transform = ''; G.bump.style.transform = ''; G.sq.style.transform = ''; G.ropeAg.style.transform = '';
      G.armL.style.transform = oc === 'won' ? 'rotate(90deg)' : ''; G.armR.style.transform = oc === 'won' ? 'rotate(-90deg)' : '';
      G.head.style.transform = oc === 'lost' ? 'rotate(11deg) translateY(2px)' : '';
      burst.style.display = 'none'; dust.style.display = 'none'; stars.style.display = 'none';
      bird.style.display = (!mini && oc === 'play' && st >= BIRD_AT && st <= 5) ? '' : 'none'; bird.style.transform = '';
      sparks.forEach(function (s) { s.style.display = 'none'; });
      if (oc === 'won') setFace('happy'); else if (oc === 'lost') setFace('dead'); else setFace(st >= 5 ? faceFor(st) : null);
      card.className = 'sb-card' + (mini ? ' mini' : '') + (oc === 'won' ? ' won' : oc === 'lost' ? ' lost' : '');
      sizeCard();
    }
    function syncLoops(target) {
      var st = target.stage, oc = target.outcome;
      stopLoops();
      if (oc === 'won') startCheer();
      else if (oc === 'lost') { startSwing(1.3); startDizzy(); }
      else { if (st >= 5) { startSwing(2.6); startBlink(); } if (!mini && st >= BIRD_AT && st <= 5) birdPeck(); }
    }
    function renderInstant(target) { cancelAll(); applyStatic(target); syncLoops(target); }

    /* kreslení tahů tužkou: stroke-dashoffset řízený z rAF (přerušitelné, tužka sleduje hrot) */
    function drawParts(list, dur, done, o) {
      o = o || {};
      var segs = [], tok = token, tot = 0;
      list.forEach(function (p) {
        partEl[p.id].style.display = '';
        if (p.id === 'head') headFill.style.display = '';
        p.paths.forEach(function (pp) { var L = pp.len; try { L = pp.m.getTotalLength() || pp.len; } catch (e) {} segs.push({ pp: pp, L: L, w: Math.max(L, 14), part: p }); tot += Math.max(L, 14); });
      });
      segs.forEach(function (s) { [s.pp.m, s.pp.s].forEach(function (e) { e.style.strokeDasharray = (s.L + 2) + ' ' + (s.L + 2); e.style.strokeDashoffset = s.L + 2; e.style.visibility = 'hidden'; }); });
      if (!segs.length) { done && done(); return; }
      if (REDUCE || o.instant) { segs.forEach(function (s) { clearDash(s.pp); }); done && done(); return; }
      var t0 = performance.now(), simult = !!o.simult;
      function pe(t) { return t <= 0 ? 0 : t >= 1 ? 1 : .55 * Math.sin(t * Math.PI / 2) + .45 * (t * t * (3 - 2 * t)); }   // tužka: rozjede se, v půlce nejrychlejší, na konci zvolní
      if (!simult && !o.fixed) dur = Math.max(dur * .55, Math.min(dur * 1.25, dur * (.55 + tot / 150)));
      function frame(now) {
        if (tok !== token) return;
        var t = Math.min(1, (now - t0) / dur), e = Math.max(0, Math.min(1, simult ? 1 - Math.pow(1 - t, 2.4) : t)), acc = 0, active = null, aq = 0, p = e * tot;
        if (t >= 1) e = 1;
        segs.forEach(function (s) {
          var q;
          if (simult) q = e; else { q = pe(Math.max(0, Math.min(1, (p - acc) / s.w))); }
          if (!simult && t >= 1) q = 1;
          acc += s.w;
          if (q > 0) { s.pp.m.style.visibility = 'visible'; s.pp.m.style.strokeDashoffset = (s.L + 2) * (1 - q); var q2 = Math.max(0, q - .07); if (q2 > 0) { s.pp.s.style.visibility = 'visible'; s.pp.s.style.strokeDashoffset = (s.L + 2) * (1 - q2); } }
          if (q > 0 && q < 1 && !active) { active = s; aq = q; }
        });
        if (pen) {
          if (active && !simult) {
            try {
              var pt = active.pp.m.getPointAtLength(active.L * aq), host = partEl[active.part.id];
              if (pen.parentNode !== host) host.appendChild(pen);
              var jt = Math.sin(now / 23) * .7, rot = -42 + Math.sin(now / 31) * 7;
              pen.setAttribute('transform', 'translate(' + (pt.x + jt) + ' ' + (pt.y + jt * .6) + ') rotate(' + rot + ') scale(.8)'); pen.setAttribute('opacity', 1);
            } catch (er) {}
          } else pen.setAttribute('opacity', 0);
        }
        if (t < 1) raf = requestAnimationFrame(frame);
        else { raf = 0; segs.forEach(function (s) { clearDash(s.pp); }); if (pen) { pen.setAttribute('opacity', 0); svg.appendChild(pen); } done && done(); }
      }
      raf = requestAnimationFrame(frame);
    }
    function partsOfStage(n) { return PARTS.filter(function (p) { return p.stage === n; }); }
    function bump(amp) {   // tlumený kop do závěsu: každé končetině větší, doznívá ~1,8 s
      if (REDUCE) return;
      amp = amp === true ? 12 : amp === false || !amp ? 4 : amp;
      var kf = [{ transform: 'rotate(0deg)', offset: 0 }], dir = 1, a = amp, off = .11, i;
      for (i = 0; i < 6; i++) { kf.push({ transform: 'rotate(' + (dir * a).toFixed(2) + 'deg)', offset: off }); a *= .55; dir = -dir; off += (1 - off) / 3.1 * (1 + i * .05); }
      kf.push({ transform: 'rotate(0deg)', offset: 1 });
      anim(G.bump, kf, { duration: ts(1500 + amp * 35), easing: 'ease-in-out' });
    }
    var BIRD_AT = 3;
    function birdIn(animate) {
      bird.style.display = '';
      if (!animate || REDUCE) { bird.style.transform = ''; return; }
      anim(bird, [{ transform: 'translate(-90px,-44px) rotate(-14deg)', opacity: 0, offset: 0 }, { transform: 'translate(-40px,-30px) rotate(-8deg)', opacity: 1, offset: .35 }, { transform: 'translate(0,-6px) rotate(0deg)', opacity: 1, offset: .75, easing: 'ease-in' }, { transform: 'translate(0,1.5px) scale(1.08,.86)', offset: .86 }, { transform: 'translate(0,0) scale(1,1)', offset: 1 }], { duration: ts(900), easing: 'cubic-bezier(.3,.6,.4,1)', delay: ts(120) });
      birdPeck();
    }
    function birdPeck() {
      if (REDUCE) return; stopLoop('peck');
      loops.peck = [birdHead.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(0deg)', offset: .7 }, { transform: 'rotate(26deg)', offset: .78 }, { transform: 'rotate(0deg)', offset: .86 }, { transform: 'rotate(22deg)', offset: .92 }, { transform: 'rotate(0deg)' }], { duration: ts(3400), iterations: Infinity, delay: ts(1200) })];
    }
    function birdOut(animate) {
      stopLoop('peck');
      if (!animate || REDUCE) { bird.style.display = 'none'; return; }
      var a = anim(bird, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(0,-5px) scale(1.05,.9)', offset: .2 }, { transform: 'translate(60px,-40px) rotate(14deg)', opacity: 1, offset: .75 }, { transform: 'translate(110px,-70px)', opacity: 0 }], { duration: ts(700), easing: 'ease-in', fill: 'forwards' });
      a.onfinish = function () { bird.style.display = 'none'; };
    }

    function seqStages(from, to, then) {
      var tok = token, n = to - from, dur = n > 2 ? 300 : 620;
      (function step(k) {
        if (tok !== token) return;
        if (k > to) { then && then(); return; }
        var list = partsOfStage(k);
        if (k === 5) { headFill.style.display = ''; }
        if (k === 6 && bird.style.display !== 'none') birdOut(true);
        if (k === 8) setFace('oh', true);
        drawParts(list, ts(dur), function () {
          if (tok !== token) return;
          if (k >= 5 && k <= 7) setFace(faceFor(k), true);
          if (k === 5) { syncLoops({ stage: 5, outcome: 'play' }); }
          if (k >= 5 && !loops.sw) startSwing(2.6);
          if (k >= 5) bump(k === 5 ? 4 : k === 6 ? 5.5 : k === 7 ? 7.5 : 10);
          if (k >= 5 && !loops.blink) startBlink();
          if (k === 4) bump(3);
          if (k === BIRD_AT && !mini) birdIn(true);
          step(k + 1);
        });
      })(from + 1);
    }
    function doLose(then) {
      var tok = token;
      stopLoop('blink'); setFace('dead', true);
      anim(G.head, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(17deg) translateY(3px)', offset: .55 }, { transform: 'rotate(11deg) translateY(2px)' }], { duration: ts(800), easing: 'ease-out', fill: 'forwards' });
      bump(11); startSwing(1.3, true); later(startDizzy, 450);
      card.classList.add('lost');
      later(function () { if (tok === token) then && then(); }, ts(820));
    }
    function doWin(fromStage, then) {
      var tok = token, hung = fromStage >= 5, missing = PARTS.filter(function (p) { return (FIG_IDS.indexOf(p.id) >= 0 || p.id === 'ground') && p.stage > fromStage; });
      var startAng = angleOf(G.swing), D = D_DROP, y0 = hung ? 0 : -(110 + D);
      stopLoop('sw'); stopLoop('blink'); G.swing.style.transform = 'rotate(' + startAng + 'deg)';
      if (bird.style.display !== 'none') birdOut(true);
      G.bump.style.transform = '';
      if (!hung) { G.drop.style.transform = 'translateY(' + y0 + 'px)'; }
      PARTS.forEach(function (p) { if (FIG_IDS.indexOf(p.id) >= 0) partEl[p.id].style.display = ''; });
      headFill.style.display = '';
      if (missing.length) drawParts(missing, ts(240), null, { simult: true });
      setFace('oh');
      var dur = ts(hung ? 300 : 480);
      // snap
      if (fromStage >= 4) {
        burst.style.display = ''; anim(burst, [{ opacity: 1, transform: 'scale(.5)' }, { opacity: 0, transform: 'scale(1.5)' }], { duration: ts(380), easing: 'ease-out', fill: 'forwards' }); burst.style.transformBox = 'fill-box'; burst.style.transformOrigin = 'center';
        anim(G.ropeAg, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(10deg)', offset: .2 }, { transform: 'rotate(-7deg)', offset: .45 }, { transform: 'rotate(4deg)', offset: .7 }, { transform: 'rotate(0deg)' }], { duration: ts(800), easing: 'ease-in-out' });
      }
      anim(G.swing, [{ transform: 'rotate(' + startAng + 'deg)' }, { transform: 'rotate(0deg)' }], { duration: dur, easing: 'ease-out', fill: 'forwards' });
      anim(G.drop, [{ transform: 'translateY(' + y0 + 'px)' }, { transform: 'translateY(' + D + 'px)' }], { duration: dur, easing: 'cubic-bezier(.55,0,.95,.6)', fill: 'forwards' });
      later(function () {
        if (tok !== token) return;
        G.drop.style.transform = 'translateY(' + D + 'px)'; G.swing.style.transform = '';
        partEl.ropeB.style.display = 'none';
        dust.style.display = ''; [dustL, dustR].forEach(function (d, ix) { anim(d, [{ opacity: .9, transform: 'translateX(0)' }, { opacity: 0, transform: 'translateX(' + (ix ? 9 : -9) + 'px)' }], { duration: ts(520), easing: 'ease-out', fill: 'forwards' }); });
        anim(G.drop, [{ transform: 'translateY(' + D + 'px)' }, { transform: 'translateY(' + (D - 11) + 'px)', offset: .42, easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'translateY(' + D + 'px)' }], { duration: ts(520), easing: 'cubic-bezier(.1,.5,.4,1)' });
        anim(G.sq, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.2,.8)', offset: .3 }, { transform: 'scale(.93,1.08)', offset: .62 }, { transform: 'scale(1.03,.98)', offset: .82 }, { transform: 'scale(1,1)' }], { duration: ts(520), easing: 'ease-out' });
        later(function () {
          if (tok !== token) return;
          setFace('happy', true);
          anim(G.armL, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(104deg)', offset: .7 }, { transform: 'rotate(90deg)' }], { duration: ts(420), easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'forwards' });
          anim(G.armR, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(-104deg)', offset: .7 }, { transform: 'rotate(-90deg)' }], { duration: ts(420), easing: 'cubic-bezier(.2,.8,.3,1.2)', fill: 'forwards' });
          card.classList.add('won');
          later(function () { if (tok !== token) return; renderInstant({ stage: fromStage, outcome: 'won' }); then && then(); }, ts(420));
        }, ts(300));
      }, dur);
    }

    var api = {
      el: card,
      get cur() { return cur; },
      set: function (stage, outcome, animate) {
        stage = Math.max(0, Math.min(MAXW, stage | 0)); outcome = outcome || 'play';
        if (cur && cur.stage === stage && cur.outcome === outcome) return;
        var prev = cur, target = { stage: stage, outcome: outcome };
        if (!prev || animate === false || REDUCE) { cur = target; renderInstant(target); return; }
        // dokonči rozdělanou animaci (cílový stav předchozího volání) a pokračuj z něj
        cancelAll(); applyStatic(prev);
        // pozice houpání zůstane z loopu (nezastavujeme ji zbytečně)
        cur = target; syncLoopsFor(prev);
        var tok = token;
        var afterDraw = function () {
          if (tok !== token) return;
          if (outcome === 'lost') doLose(function () { renderInstant(target); });
          else if (outcome === 'won') doWin(stage, function () {});
          else { if (stage < 5) { stopLoop('sw'); stopLoop('blink'); } sizeCard(); }
        };
        if (prev.outcome !== 'play') { renderInstant(target); return; }
        if (stage > prev.stage) {
          var upto = stage;
          seqStages(prev.stage, upto, function () { afterDraw(); });
        } else if (stage < prev.stage) { renderInstant(target); }
        else afterDraw();
        if (!anims.length && !raf && !timers.length) sizeCard();
      },
      destroy: function () { cancelAll(); stopLoops(); var i = TH.scenes.indexOf(api); if (i >= 0) TH.scenes.splice(i, 1); }
    };
    function syncLoopsFor(prev) { if (prev.outcome === 'play' && prev.stage >= 5) { if (!loops.sw) startSwing(2.6); startBlink(); } }
    TH.scenes.push(api);
    return api;
  }

  /* ---------- dlaždice slova ---------- */
  function makeTiles(ui) {
    var box = ui.el('div', { class: 'sb-tiles' }), tiles = [], groups = [], lens = [], glowing = false;
    var api = {
      el: box, tiles: tiles,
      build: function (word, blankOnly) {
        box.textContent = ''; tiles.length = 0; groups = []; lens = []; glowing = false; box.classList.remove('glow', 'lost');
        var ix = 0;
        word.split(' ').forEach(function (w) {
          if (!w) return;
          var g = ui.el('div', { class: 'sb-w' }), n = 0;
          Array.from(w).forEach(function (ch) { var t = ui.el('div', { class: 'sb-t' }); g.appendChild(t); tiles.push({ el: t, ch: ch, base: baseOf(ch), st: 0, ix: ix++ }); n++; });
          lens.push(n); box.appendChild(g);
        });
      },
      reveal: function (t, kind, delay, animate, big) {
        if (t.st === (kind === 'hit' ? 1 : 2)) return;
        t.st = kind === 'hit' ? 1 : 2; t.el.textContent = t.ch; t.el.className = 'sb-t ' + kind;
        if (animate && !REDUCE) t.el.animate(kind === 'miss' ? [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }] : [{ transform: 'translateY(8px) scale(.2) rotate(-16deg)', opacity: 0 }, { transform: 'translateY(-' + (big ? 9 : 4) + 'px) scale(' + (big ? 1.5 : 1.3) + ') rotate(' + (big ? 7 : 5) + 'deg)', opacity: 1, offset: .5 }, { transform: 'translateY(1px) scale(.95) rotate(-1deg)', offset: .78 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: ts(big ? 520 : 440), delay: ts(delay), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' });
      },
      glow: function () { if (glowing) return; glowing = true; box.classList.add('glow'); tiles.forEach(function (t) { t.el.style.animationDelay = (t.ix * 0.09) + 's'; }); },
      lost: function () { box.classList.add('lost'); },
      fit: function (W, H, smax, smin) {
        smax = smax || 40; smin = smin || 14; if (!lens.length) return;
        var s, ok = false;
        for (s = smax; s >= smin; s--) {
          var gap = Math.max(2, s * .14), spg = Math.max(6, s * .6), rg = Math.max(5, s * .26), lines = 1, cur = 0, fit = true;
          for (var i = 0; i < lens.length; i++) {
            var ww = lens[i] * s + (lens[i] - 1) * gap;
            if (ww > W) { fit = false; break; }
            if (cur === 0) cur = ww; else if (cur + spg + ww <= W) cur += spg + ww; else { lines++; cur = ww; }
          }
          if (fit && lines * s * 1.22 + (lines - 1) * rg <= H) { ok = true; break; }
        }
        if (!ok) s = smin;
        box.style.setProperty('--ts', s + 'px'); box.style.setProperty('--tg', Math.max(2, s * .14) + 'px'); box.style.setProperty('--sg', Math.max(6, s * .6) + 'px'); box.style.setProperty('--rg', Math.max(5, s * .26) + 'px');
        return s;
      }
    };
    return api;
  }

  var CSS = [
    '.sb-root,.sb-setup,.sb-sum{position:absolute;inset:0;box-sizing:border-box;font-family:var(--sans);color:var(--ink)}',
    '.sb-root{display:grid;gap:7px;padding:8px 12px 6px}',
    '.sb-root[data-mode=tall]{grid-template-columns:minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;grid-template-areas:"strip" "scene" "word" "bottom"}',
    '.sb-root[data-mode=tight]{grid-template-columns:minmax(0,44%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"strip strip" "scene word" "bottom bottom";gap:5px 10px;padding:6px 10px 4px}',
    '.sb-root[data-mode=wide]{grid-template-columns:minmax(0,42%) minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto;grid-template-areas:"scene strip" "scene word" "scene bottom";gap:8px 22px;padding:10px 20px 8px}',
    '.sb-strip{grid-area:strip;display:flex;align-items:center;gap:9px;min-height:52px;padding:3px 10px 3px 8px;border-radius:14px;background:#fff;border:1px solid var(--line);font-size:13px;line-height:1.3;color:var(--muted);box-sizing:border-box}',
    '.sb-strip .sb-mini{width:38px;height:46px;flex:none}.sb-strip .sb-cnt{flex:none;font:600 12px/1 var(--sans);color:var(--ink);background:#F3E9E2;border-radius:10px;padding:5px 8px;white-space:nowrap}.sb-strip .sb-cnt.hot{background:#F7E4E9;color:#A5384F}.sb-strip b{color:var(--ink);font-weight:600}.sb-strip .sb-ms{min-width:0;flex:1 1 0}',
    '.sb-scenebox{grid-area:scene;position:relative;min-width:0;min-height:0}',
    '.sb-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:100px;height:120px;box-sizing:border-box;background:#FFFCF9;border:1px solid var(--line);border-radius:20px;box-shadow:0 12px 26px -20px rgba(43,30,34,.5);overflow:hidden;transition:box-shadow .5s,filter .5s,border-color .5s}',
    '.sb-card.mini{position:relative;left:auto;top:auto;transform:none;border-radius:9px;box-shadow:none;border-color:transparent;background:transparent;width:100%;height:100%}',
    '.sb-card.won{border-color:#9CC9B0;box-shadow:0 0 0 3px rgba(78,143,107,.18),0 12px 26px -20px rgba(43,30,34,.5)}',
    '.sb-card.lost{filter:saturate(.7)}',
    '.sb-word{grid-area:word;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;min-width:0;min-height:0;overflow:hidden}',
    '.sb-meta{font-size:12px;color:var(--muted);text-align:center;line-height:1.3;max-width:100%}.sb-meta i{font-style:normal;color:var(--ink);font-weight:600}',
    '.sb-tiles{display:flex;flex-wrap:wrap;justify-content:center;column-gap:var(--sg,10px);row-gap:var(--rg,6px);max-width:100%;--ts:24px;--tg:3px}',
    '.sb-w{display:flex;flex-wrap:wrap;justify-content:center;gap:var(--tg)}',
    '.sb-t{width:var(--ts);height:calc(var(--ts)*1.22);border-radius:calc(var(--ts)*.22);background:#F3E9E2;box-shadow:inset 0 calc(var(--ts)*-.075) 0 rgba(43,30,34,.3);display:flex;align-items:center;justify-content:center;font:600 calc(var(--ts)*.64)/1 var(--serif);color:var(--ink);box-sizing:border-box;flex:none}',
    '.sb-t.hit{background:#fff;box-shadow:inset 0 calc(var(--ts)*-.075) 0 #4E8F6B,0 1px 2px rgba(43,30,34,.12)}',
    '.sb-t.miss{background:#F5ECE7;color:#B8A0A6;box-shadow:inset 0 calc(var(--ts)*-.075) 0 rgba(43,30,34,.14)}',
    '.sb-t.mine{background:#fff;box-shadow:inset 0 calc(var(--ts)*-.075) 0 rgba(43,30,34,.3),0 1px 2px rgba(43,30,34,.1)}',
    '@keyframes sbGlow{0%,100%{box-shadow:inset 0 calc(var(--ts)*-.075) 0 #4E8F6B,0 0 0 0 rgba(78,143,107,0)}50%{box-shadow:inset 0 calc(var(--ts)*-.075) 0 #4E8F6B,0 0 12px 3px rgba(78,143,107,.6)}}',
    '.sb-tiles.glow .sb-t.hit{animation:sbGlow 1.8s ease-in-out infinite}',
    '.sb-err{display:flex;align-items:center;justify-content:center;gap:4px 10px;flex-wrap:wrap;min-height:20px;font-size:13px;color:var(--muted)}.sb-err .sb-et{font-weight:600;color:var(--ink)}',
    '.sb-dots{display:flex;gap:5px}.sb-dots i{width:12px;height:12px;border-radius:50%;background:#fff;border:1.5px solid #E2D1C9;box-sizing:border-box;transition:background .25s,border-color .25s}.sb-dots i.on{background:var(--rose);border-color:var(--rose)}.sb-dots.hot i.on{background:#C23B3B;border-color:#C23B3B}@keyframes sbHot{0%,100%{transform:scale(1)}50%{transform:scale(1.3)}}.sb-dots.hot i:nth-child(n+7).on{animation:sbHot 1.2s ease-in-out infinite}',
    '.sb-wl{display:inline-flex;gap:5px}.sb-wl b{font:600 15px/1 var(--serif);color:#B8707F;text-decoration:line-through;text-decoration-thickness:1.5px;display:inline-block}',
    '.sb-bottom{grid-area:bottom;min-width:0}',
    '.sb-kb{display:flex;flex-direction:column;align-items:center;gap:var(--kg,5px)}',
    '.sb-kr{display:flex;gap:var(--kg,5px);justify-content:center}',
    '.sb-k{all:unset;box-sizing:border-box;cursor:pointer;width:var(--kw,32px);height:var(--kh,42px);border-radius:10px;background:#fff;border:1px solid var(--line);box-shadow:0 2px 0 #EFE2DC;display:flex;align-items:center;justify-content:center;font:600 calc(var(--kh,42px)*.4)/1 var(--sans);color:var(--ink);touch-action:manipulation;transition:transform .08s,background .2s,color .2s}',
    '.sb-k:active{transform:scale(.9)}',
    '.sb-k.ok{background:#4E8F6B;border-color:#4E8F6B;color:#fff;box-shadow:0 2px 0 #3B7155;pointer-events:none}',
    '.sb-k.bad{background:#F1E4E0;border-color:#F1E4E0;color:#B8A0A6;box-shadow:none;pointer-events:none}',
    '.sb-kb.off .sb-k{opacity:.55;pointer-events:none}',
    '.sb-panel{background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 14px;text-align:center;box-sizing:border-box}',
    '.sb-panel .t{font:600 18px/1.2 var(--serif)}.sb-panel .s{font-size:13px;color:var(--muted);line-height:1.4;margin-top:4px}',
    '.sb-panel .h-btn{margin-top:10px;min-height:44px;width:100%}',
    '.sb-wait .ic{font-size:26px;display:inline-block;transform-origin:20% 90%;animation:sbPen 1.6s ease-in-out infinite}.sb-wait .dd{display:inline-flex;gap:5px;margin-left:8px;vertical-align:middle}.sb-wait .dd i{width:7px;height:7px;border-radius:50%;background:var(--rose);animation:sbDd 1.2s ease-in-out infinite}.sb-wait .dd i:nth-child(2){animation-delay:.18s}.sb-wait .dd i:nth-child(3){animation-delay:.36s}',
    '@keyframes sbPen{0%,100%{transform:rotate(-10deg) translate(0,0)}25%{transform:rotate(6deg) translate(5px,2px)}50%{transform:rotate(-6deg) translate(10px,-1px)}75%{transform:rotate(8deg) translate(15px,2px)}}',
    '@keyframes sbDd{0%,70%,100%{transform:translateY(0);opacity:.35}35%{transform:translateY(-5px);opacity:1}}',
    '.sb-setup.short .sb-st-s,.sb-setup.short .sb-steps{display:none}.sb-setup.short .sb-st-t{font-size:18px}.sb-setup.short .in{gap:7px}.sb-setup.short .sb-ban{font-size:12px;padding:6px 10px}.sb-setup.short .sb-inp{height:44px}.sb-setup.short .sb-prev{min-height:0;padding:7px 8px;gap:3px}',
    '.sb-steps{display:flex;gap:6px;justify-content:center;flex-wrap:wrap;font-size:12px;color:var(--soft)}.sb-steps span{padding:4px 10px;border-radius:12px;background:#F3E9E2}.sb-steps span.on{background:#F7E4E9;color:#8F2F4C;font-weight:600}.sb-steps span.done{background:#E3F1E8;color:#2F6B4A}',
    '.sb-setup{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 16px 14px;display:none;scroll-padding-bottom:70px}',
    '.sb-setup .in{max-width:520px;margin:0 auto;display:flex;flex-direction:column;gap:10px}',
    '.sb-st-t{font:600 22px/1.15 var(--serif);text-align:center}.sb-st-s{font-size:13px;color:var(--muted);text-align:center;line-height:1.4;margin-top:-4px}',
    '.sb-ban{font-size:13px;background:#F7E4E9;color:#8F2F4C;border-radius:12px;padding:8px 12px;text-align:center}',
    '.sb-inp{width:100%;box-sizing:border-box;height:50px;border:1.5px solid var(--line);border-radius:16px;background:#fff;padding:0 16px;font:600 20px var(--serif);letter-spacing:.04em;text-transform:uppercase;color:var(--ink);outline:none;-webkit-appearance:none}',
    '.sb-inp.h{height:44px;font:400 16px var(--sans);letter-spacing:0;text-transform:none}',
    '.sb-inp:focus{border-color:var(--rose)}',
    '.sb-prev{background:#fff;border:1px dashed #E2D1C9;border-radius:16px;padding:12px 10px;display:flex;flex-direction:column;align-items:center;gap:6px;min-height:70px;justify-content:center}',
    '.sb-prev .c{font-size:12px;color:var(--soft)}',
    '.sb-warn{font-size:12.5px;color:#9A6A12;background:#FBF1D8;border-radius:10px;padding:6px 10px;text-align:center}',
    '.sb-row{display:flex;gap:8px;align-items:center}',
    '.sb-confirm{position:sticky;bottom:0;padding-top:6px;background:linear-gradient(rgba(251,245,240,0),#FBF5F0 30%)}',
    '.sb-sum{overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:10px 14px 16px;display:none}',
    '.sb-sum .grid{display:grid;grid-template-columns:minmax(0,1fr);gap:12px;max-width:760px;margin:0 auto}',
    '.sb-sum[data-mode=wide] .grid{grid-template-columns:repeat(2,minmax(0,1fr));max-width:1100px}',
    '.sb-sc{background:#fff;border:1px solid var(--line);border-radius:18px;padding:10px;display:flex;gap:10px;box-sizing:border-box}',
    '.sb-sc.win{border-color:#E8B23A;box-shadow:0 0 0 2px rgba(232,178,58,.25)}',
    '.sb-sc .pic{width:96px;height:115px;flex:none;position:relative}.sb-sum[data-mode=wide] .sb-sc .pic{width:112px;height:134px}',
    '.sb-sc .tx{flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:6px}',
    '.sb-sc .hd{font:600 15px/1.2 var(--serif)}.sb-sc .sm{font-size:12.5px;color:var(--muted);line-height:1.35}',
    '.sb-seq{display:flex;flex-wrap:wrap;gap:3px}.sb-seq i{font-style:normal;width:19px;height:21px;border-radius:6px;display:flex;align-items:center;justify-content:center;font:600 12px/1 var(--sans);background:#E3F1E8;color:#2F6B4A}.sb-seq i.w{background:#F7E4E9;color:#A5384F}',
    '.sb-root.cramped{gap:5px 10px;padding-top:5px;padding-bottom:3px}.sb-root.cramped .sb-strip{min-height:36px;padding:2px 8px 2px 5px;font-size:12px}.sb-root.cramped .sb-strip .sb-mini{width:28px;height:34px}.sb-root.cramped .sb-panel{padding:8px 12px;border-radius:14px}.sb-root.cramped .sb-panel .t{font-size:15px}.sb-root.cramped .sb-panel[data-dn="1"] .s{display:none}.sb-root.cramped .sb-panel .h-btn{min-height:40px;margin-top:6px}.sb-root.cramped .sb-wait .s{display:block;font-size:12px;margin-top:2px}.sb-root.cramped .sb-wait .ic{font-size:20px}',
    '.sb-sum.cramped{padding:6px 10px 8px}.sb-sum.cramped .sb-verdict{display:none}.sb-sum.cramped .sb-sum-top{margin:0 auto 6px}.sb-sum.cramped .sb-sum-top button{min-height:30px;font-size:13px;padding:0 12px}.sb-sum.cramped .grid{gap:8px}.sb-sum.cramped .sb-sc{padding:7px;gap:8px;border-radius:15px}.sb-sum.cramped .sb-sc .pic{width:64px;height:77px}.sb-sum.cramped .sb-sc .hd{font-size:13px}.sb-sum.cramped .sb-sc .src{display:none}.sb-sum.cramped .sb-sc .tx{gap:3px}.sb-sum.cramped .sb-seq i{width:16px;height:18px;font-size:10.5px;border-radius:5px}.sb-sum.cramped .sb-sc .sm{font-size:11.5px}',
    '.sb-sum-top{display:flex;justify-content:center;align-items:center;gap:10px;flex-wrap:wrap;margin:0 auto 10px}.sb-verdict{font:600 17px/1.2 var(--serif);text-align:center}',
    '.sb-sum-top button{all:unset;cursor:pointer;min-height:40px;padding:0 16px;border-radius:20px;background:#fff;border:1px solid var(--line);font-size:14px;font-weight:600;display:inline-flex;align-items:center}'
  ].join('\n');

  TukGames.register({
    id: 'sibenice', name: 'Šibenice', icon: '🪢',
    blurb: 'Vymysli slovo pro toho druhého a hádejte po písmenkách.',
    rules: 'Každý vymyslí tajné slovo nebo frázi pro toho druhého. Pak každý hádá to druhé po písmenkách.\nHáduješ základní písmena (E odhalí i É a Ě). Osm chyb a figurka je dokreslená.\nVyhrává ten, kdo uhodl s méně chybami; uhodnuto poráží neuhodnuto. Hrajete každý sám, kdykoli.',
    create: function () { return { w: { teri: null, miki: null }, h: { teri: '', miki: '' }, g: { teri: '', miki: '' } }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, destroyed = false, scenes = [], first = true;
      var style = el('style'); style.textContent = CSS; stage.appendChild(style);
      var mainEl = el('div', { class: 'sb-root', 'data-mode': 'tall' }), setupEl = el('div', { class: 'sb-setup' }), sumEl = el('div', { class: 'sb-sum' });
      stage.appendChild(mainEl); stage.appendChild(setupEl); stage.appendChild(sumEl);

      /* ----- hlavní rozložení ----- */
      var stripEl = el('div', { class: 'sb-strip', style: 'display:none' });
      var sceneBox = el('div', { class: 'sb-scenebox' });
      var scene = makeScene({ color: ui.color(v.me) }); sceneBox.appendChild(scene.el); scenes.push(scene);
      var wordEl = el('div', { class: 'sb-word' }), metaEl = el('div', { class: 'sb-meta' }), tiles = makeTiles(ui);
      var errEl = el('div', { class: 'sb-err' }), dotsEl = el('div', { class: 'sb-dots' }), wlEl = el('span', { class: 'sb-wl' });
      var dots = []; for (var di = 0; di < MAXW; di++) { var dd = el('i'); dots.push(dd); dotsEl.appendChild(dd); }
      var errTx = el('span'); errEl.appendChild(dotsEl); errEl.appendChild(errTx); errEl.appendChild(wlEl);
      wordEl.appendChild(metaEl); wordEl.appendChild(tiles.el); wordEl.appendChild(errEl);
      var bottomEl = el('div', { class: 'sb-bottom' }), kbEl = el('div', { class: 'sb-kb' }), panelEl = el('div', { class: 'sb-panel', style: 'display:none' }), keys = {};
      ROWS.forEach(function (r) {
        var row = el('div', { class: 'sb-kr' });
        r.split('').forEach(function (L) { var b = el('button', { class: 'sb-k', type: 'button', 'data-k': L, 'aria-label': 'Písmeno ' + L, text: L }); b.addEventListener('click', function () { press(L); }); keys[L] = b; row.appendChild(b); });
        kbEl.appendChild(row);
      });
      bottomEl.appendChild(kbEl); bottomEl.appendChild(panelEl);
      mainEl.appendChild(stripEl); mainEl.appendChild(sceneBox); mainEl.appendChild(wordEl); mainEl.appendChild(bottomEl);
      var miniScene = null, miniHost = null, miniHold = false;

      /* ----- stav zobrazení ----- */
      var lastTilesKey = '', shownG = null, shownKey = '', tilesKey = '', shownPhase = '', showSum = !!v.done, prevDone = !!v.done, lastAct = 0, sumKey = '', mode = 'tall', wasSolved = false, wasFailed = false, miniInit = false;
      function seenKey() { return 'tuk:sibenice:seen:' + v.id + ':' + v.me; }
      function readSeen() { try { var s = localStorage.getItem(seenKey()); return s === null ? null : JSON.parse(s); } catch (e) { return null; } }
      function writeSeen(x) { try { localStorage.setItem(seenKey(), JSON.stringify(x)); } catch (e) {} }

      function mdl() {
        var s = v.state, me = v.me, o = v.other, wMe = s.w[me], wO = s.w[o], gMe = s.g[me] || '', gO = s.g[o] || '';
        var my = wO ? stat(wO, gMe) : null, th = wMe ? stat(wMe, gO) : null;
        var phase = !wMe ? 'setup' : !wO ? 'wait' : my.over ? 'over' : 'guess';
        return { s: s, me: me, o: o, wMe: wMe, wO: wO, gMe: gMe, gO: gO, my: my, th: th, phase: phase };
      }

      /* ----- klávesnice a tah ----- */
      function press(L) {
        var m = mdl();
        if (destroyed || m.phase !== 'guess' || !v.myTurn || v.done) return;
        if (m.gMe.indexOf(L) >= 0) return;
        lastAct = Date.now();
        api.haptic(m.my.set[L] ? 8 : 24);
        api.commit(function (s, vw) {
          var me = vw.me, o = vw.other, wo = s.w[o];
          if (!wo || !s.w[me]) return null;
          var gm = s.g[me] || '', st0 = stat(wo, gm);
          if (st0.over || gm.indexOf(L) >= 0 || !/^[A-Z]$/.test(L)) return null;
          s.g[me] = gm + L;
          var st = stat(wo, s.g[me]);
          if (!st.over) return { turn: turnOf(s), push: '-' };
          var oth = stat(s.w[me], s.g[o] || ''), a = fem(me, 'a', ''), nm = vw.names[me];
          var res = st.solved ? nm + ' uhodl' + a + ' tvoje slovo ' + chybyOn(st.wrong) : nm + ' tvoje slovo neuhodl' + a + ' 😈';
          if (oth.over) { var w = decide(s); return { turn: o, winner: w, push: res + '. ' + (w === 'draw' ? 'Remíza!' : vw.names[w] + ' vyhrál' + fem(w, 'a', '') + '!') }; }
          return { turn: turnOf(s), push: res + '. Teď ty!' };
        });
      }
      function onKey(e) {
        if (destroyed || e.ctrlKey || e.metaKey || e.altKey) return;
        var ae = document.activeElement; if (ae && (ae.tagName === 'INPUT' || ae.tagName === 'TEXTAREA')) return;
        if (e.key && e.key.length === 1) { var b = baseOf(e.key); if (b && keys[b]) press(b); }
      }
      document.addEventListener('keydown', onKey);

      /* ----- zadání slova ----- */
      var setupBuilt = false, sp = {};
      function buildSetup(m) {
        setupBuilt = true; setupEl.textContent = '';
        var o = m.o, ptiles = makeTiles(ui), committing = false, sureAt = 0, sureT = 0;
        var inp = el('input', { class: 'sb-inp', type: 'text', maxlength: String(MAXLEN), placeholder: 'tajné slovo nebo fráze', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Tajné slovo' });
        var hin = el('input', { class: 'sb-inp h', type: 'text', maxlength: String(MAXHINT), placeholder: 'nápověda (nepovinná), např. jídlo', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Nápověda' });
        var cnt = el('div', { class: 'c' }), warn = el('div', { class: 'sb-warn', style: 'display:none' }), prev = el('div', { class: 'sb-prev' }, [el('div', { class: 'c', text: 'Takhle to uvidí ' + GEN[o] + ':' }), ptiles.el, cnt]);
        var btn = el('button', { class: 'h-btn', type: 'button', text: 'Zadat slovo' }), idea = el('button', { class: 'h-chip', type: 'button', text: '🎲 Nápad' });
        var children = [el('div', { class: 'sb-st-t', text: 'Vymysli slovo pro ' + DAT[o] }), el('div', { class: 'sb-st-s', text: GEN[o] + ' ho bude hádat po písmenkách. 2–24 znaků, písmena a mezery.' })];
        var ban = el('div', { class: 'sb-ban' }), steps = el('div', { class: 'sb-steps' });
        children.push(steps, ban);
        children.push(inp, hin, prev, warn, el('div', { class: 'sb-confirm' }, [el('div', { class: 'sb-row' }, [idea, el('div', { style: 'flex:1 1 0' }, btn)])]));
        setupEl.appendChild(el('div', { class: 'in' }, children));
        function refresh() {
          var n = normWord(inp.value);
          ptiles.build(n.text || '', true); ptiles.tiles.forEach(function (t) { t.el.className = 'sb-t'; });
          if (!n.text) { ptiles.build('_____ ____'); }
          ptiles.fit(Math.max(120, prev.clientWidth - 24), setupEl.classList.contains('short') ? 48 : 96, 34, 14);
          cnt.textContent = n.letters ? pismen(n.letters) + ' · ' + n.text.length + '/' + MAXLEN + ' znaků' : 'zatím prázdné';
          var dist = Object.keys(distinctOf(n.text)).length;
          if (n.letters >= 2 && (n.letters < 4 || dist < 4)) { warn.style.display = ''; warn.textContent = 'Docela krátké — ' + GEN[o] + ' to uhodne rychle.'; } else warn.style.display = 'none';
          btn.toggleAttribute('disabled', !n.ok); if (!n.ok) { btn.textContent = 'Zadat slovo'; sureAt = 0; }
          return n;
        }
        function sanitize() {
          var raw = inp.value, c = cleanInput(raw);
          if (raw !== c) { var p = inp.selectionStart; inp.value = c; try { inp.setSelectionRange(Math.min(p, c.length), Math.min(p, c.length)); } catch (e) {} }
          refresh();
        }
        function vis(x) { setTimeout(function () { if (!destroyed && x.scrollIntoView) x.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }, 260); }
        inp.addEventListener('input', sanitize); inp.addEventListener('focus', function () { vis(inp); }); hin.addEventListener('focus', function () { vis(hin); });
        hin.addEventListener('input', function () { if (hin.value.length > MAXHINT) hin.value = hin.value.slice(0, MAXHINT); });
        inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); hin.focus(); } });
        hin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); hin.blur(); press2(); } });
        idea.addEventListener('click', function () { var x = IDEAS[Math.floor(Math.random() * IDEAS.length)]; inp.value = x[0]; hin.value = x[1]; sanitize(); sureAt = 0; });
        function press2() {
          var n = refresh(); if (!n.ok || committing) return;
          var now = Date.now();
          if (!sureAt) { sureAt = now; btn.textContent = 'Jistě? Ťukni znovu'; clearTimeout(sureT); sureT = setTimeout(function () { sureAt = 0; if (!committing) btn.textContent = 'Zadat slovo'; }, 3500); api.haptic(8); return; }
          if (now - sureAt < 350) return;
          committing = true; btn.setAttribute('disabled', ''); btn.textContent = 'Odesílám…';
          var text = n.text, hint = normHint(hin.value);
          Promise.resolve(api.commit(function (s, vw) {
            var me = vw.me, o2 = vw.other;
            if (s.w[me]) return null;
            var nn = normWord(text); if (!nn.ok) return null;
            s.w[me] = nn.text; s.h[me] = hint;
            var other = s.w[o2], nm = vw.names[me], a = fem(me, 'a', '');
            var pu = other ? nm + ' ti taky vymyslel' + a + ' slovo. Hádej!' : nm + ' ti vymyslel' + a + ' slovo. Vymysli ' + fem(me, 'jí', 'mu') + ' taky jedno.';
            return { turn: turnOf(s), push: pu };
          })).then(function (r) { if (!destroyed && !r) { committing = false; sureAt = 0; refresh(); btn.textContent = 'Zadat slovo'; } }, function () { committing = false; sureAt = 0; refresh(); });
        }
        btn.addEventListener('click', press2);
        function live(mm) {   // banner + kroky se mění živě, když druhý mezitím zadá slovo
          var has = !!mm.wO, k = has ? 1 : 0;
          if (ban._k === k) return; ban._k = k;
          ban.textContent = has ? GEN[o] + ' už pro tebe slovo ' + (o === 'teri' ? 'vymyslela' : 'vymyslel') + '. Zadej to své a můžeš rovnou hádat.' : v.names[o] + ' své slovo ještě ' + (o === 'teri' ? 'nenapsala' : 'nenapsal') + ' — nevadí. Zadej to své; až bude i to ' + GEN[o] + ' hotové, začnete hádat.';
          ban.style.background = has ? '#E3F1E8' : '#F7E4E9'; ban.style.color = has ? '#2F6B4A' : '#8F2F4C';
          steps.textContent = '';
          [['1 · Tvoje slovo', 'on'], has ? null : ['2 · ' + v.names[o] + ' vymýšlí své', ''], [(has ? '2' : '3') + ' · Hádání', '']].forEach(function (x) { if (x) steps.appendChild(el('span', { class: x[1], text: x[0] })); });
          if (!first && has && !REDUCE) ban.animate([{ transform: 'scale(.94)', opacity: .3 }, { transform: 'scale(1.03)', offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 420, easing: 'ease-out' });
        }
        live(m);
        sp = { inp: inp, hin: hin, btn: btn, refresh: refresh, live: live };
        refresh();
      }
      var vvRaf = 0, lastOv = -1;
      function vvRun() {
        vvRaf = 0;
        if (destroyed || !window.visualViewport || !setupBuilt || setupEl.style.display === 'none') return;
        var vv = window.visualViewport, r = stage.getBoundingClientRect(), overlap = Math.max(0, Math.round(r.bottom - (vv.offsetTop + vv.height)));
        overlap = Math.min(overlap, Math.max(0, Math.round(r.height - 170)));   // vždy zůstane aspoň 170 px viditelné
        if (overlap === lastOv) return;   // beze změny = žádný zásah do layoutu, žádná smyčka
        lastOv = overlap;
        setupEl.style.bottom = overlap ? overlap + 'px' : '';   // zmenší viditelnou plochu nad klávesnicí; lepicí tlačítko zůstane nad ní
        var ae = document.activeElement; if (overlap > 0 && ae && setupEl.contains(ae)) setTimeout(function () { if (!destroyed && ae.scrollIntoView) ae.scrollIntoView({ block: 'nearest' }); }, 30);
      }
      function vvAdjust() { if (!vvRaf) vvRaf = requestAnimationFrame(vvRun); }
      if (window.visualViewport) { window.visualViewport.addEventListener('resize', vvAdjust); window.visualViewport.addEventListener('scroll', vvAdjust); }

      /* ----- rozměry ----- */
      function relayout() {
        if (destroyed) return;
        var W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        mode = (W >= 640 && W / H >= 1.4) ? 'wide' : (H < 540 ? 'tight' : 'tall');
        setupEl.classList.toggle('short', H < 520); mainEl.classList.toggle('cramped', H < 380); sumEl.classList.toggle('cramped', H < 380);
        mainEl.setAttribute('data-mode', mode); sumEl.setAttribute('data-mode', mode);
        var kbW = Math.min(bottomEl.clientWidth || (W - 24), mode === 'wide' ? 620 : 520), kg = mode === 'tight' ? 4 : 5;
        var kw = Math.floor(Math.min(mode === 'wide' ? 58 : 48, (kbW - 9 * kg) / 10));
        var kh = mode === 'tight' ? (H < 420 ? 34 : 38) : Math.max(40, Math.min(mode === 'wide' ? 54 : 52, Math.round(H * (mode === 'wide' ? .09 : .072))));
        bottomEl.style.setProperty('--kw', kw + 'px'); bottomEl.style.setProperty('--kh', kh + 'px'); bottomEl.style.setProperty('--kg', kg + 'px');
        fitWord(); sizeScene();
        if (setupBuilt && sp.refresh) sp.refresh();
        refitSum();
      }
      var sumTiles = [];
      function refitSum() { sumTiles.forEach(function (x) { var w = x.c.querySelector('.tx').clientWidth, cr = sumEl.classList.contains('cramped'); x.t.fit(Math.max(90, w - 2), cr ? 40 : 70, cr ? 20 : 26, 11); }); }
      function fitWord() {
        if (!tiles.tiles.length) return;
        var W = Math.max(100, wordEl.clientWidth - 10), H, smax = 40;
        var H0 = stage.clientHeight;
        if (mode === 'tight') H = Math.max(50, wordEl.clientHeight - metaEl.offsetHeight - errEl.offsetHeight - 16);
        else if (mode === 'wide') { H = Math.round(H0 * .36); smax = 54; }
        else H = Math.max(56, Math.round(H0 * .16));
        tiles.fit(W, H, tilesKey.charAt(0) === 'm' ? Math.min(smax, 30) : smax, 14);
      }
      function sizeScene() {
        var W = sceneBox.clientWidth, H = sceneBox.clientHeight; if (!W || !H) return;
        var w = Math.floor(Math.min(W, H * 5 / 6, 460)), h = Math.floor(w * 6 / 5);
        scene.el.style.width = w + 'px'; scene.el.style.height = h + 'px';
      }
      var ro = null;
      try { ro = new ResizeObserver(function () { relayout(); }); ro.observe(stage); ro.observe(sceneBox); } catch (e) { window.addEventListener('resize', relayout); }

      /* ----- vykreslení ----- */
      function setPanel(title, sub, btnText, onBtn) {
        panelEl.textContent = '';
        panelEl.appendChild(el('div', { class: 't', text: title })); if (sub) panelEl.appendChild(el('div', { class: 's', text: sub }));
        if (btnText) panelEl.appendChild(el('button', { class: 'h-btn ghost', type: 'button', text: btnText, onclick: onBtn }));
      }
      function setDisp(e, d) { if (e.style.display !== d) e.style.display = d; }
      function setTx(e, t) { if (e.textContent !== t) e.textContent = t; }
      var metaK = null;
      function setMeta(k, fn) { if (metaK === k) return; metaK = k; metaEl.textContent = ''; fn(); }
      function paintStrip(m, animate) {
        if (!m.th || !m.wO) { setDisp(stripEl, 'none'); return; }
        setDisp(stripEl, '');
        var o = m.o, nm = v.names[o], th = m.th, a = fem(o, 'a', ''), txt;
        if (!miniHost) { miniHost = el('div', { class: 'sb-mini' }); stripEl.appendChild(miniHost); stripEl._tx = el('div', { class: 'sb-ms' }); stripEl.appendChild(stripEl._tx); }
        var wr = Math.min(MAXW, th.wrong), oc = th.solved ? 'won' : th.failed ? 'lost' : 'play';
        if (!miniScene) {
          miniScene = makeScene({ mini: true, color: ui.color(o) }); scenes.push(miniScene); miniHost.appendChild(miniScene.el);
          var seen = readSeen(), sw0 = (seen && seen.w <= wr) ? seen.w : wr, so0 = (seen && seen.w === wr) ? seen.oc : (sw0 === wr ? oc : 'play');
          miniScene.set(sw0, so0, false);
          if (sw0 !== wr || so0 !== oc) { miniHold = true; setTimeout(function () { miniHold = false; if (!destroyed) paintAll(); }, 700); }
        } else if (!miniHold) miniScene.set(wr, oc, true);
        if (!miniHold) writeSeen({ w: wr, oc: oc });
        if (th.over) txt = [el('b', { text: nm }), th.solved ? ' uhodl' + a + ' tvoje slovo ' + chybyOn(th.wrong) + ' 🎉' : ' tvoje slovo neuhodl' + a + ' 😈'];
        else if (!th.total) txt = [[el('b', { text: nm }), ' ještě nezačal' + a + ' hádat tvoje slovo.']];
        else txt = [el('b', { text: nm }), ' hádá tvoje slovo: ' + chybyNom(th.wrong) + ', ' + zbyva(th.hidden) + '.'];
        var key = JSON.stringify([th.total, th.wrong, th.over, th.solved, !!m.wO]);
        if (!stripEl._cnt) { stripEl._cnt = el('div', { class: 'sb-cnt' }); stripEl.appendChild(stripEl._cnt); }
        var ct = th.wrong + ' / ' + MAXW, cc = 'sb-cnt' + (th.wrong >= 6 ? ' hot' : ''); if (stripEl._cnt.textContent !== ct) stripEl._cnt.textContent = ct; if (stripEl._cnt.className !== cc) stripEl._cnt.className = cc;
        if (stripEl._k !== key) {
          var hadK = stripEl._k; stripEl._k = key; stripEl._tx.textContent = ''; [].concat.apply([], txt).forEach(function (x) { stripEl._tx.appendChild(typeof x === 'string' ? document.createTextNode(x) : x); });
          if (hadK && animate && !REDUCE) { stripEl.animate([{ backgroundColor: '#FFF3C9', transform: 'scale(1.015)' }, { backgroundColor: '#FFFFFF', transform: 'scale(1)' }], { duration: 900, easing: 'ease-out' }); stripEl._tx.animate([{ transform: 'translateX(10px)', opacity: 0 }, { transform: 'translateX(0)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); stripEl._cnt.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
        }
      }
      function buildTiles(word, mine) {
        tiles.build(word); tilesKey = (mine ? 'm:' : 'g:') + word;
        if (mine) tiles.tiles.forEach(function (t) { tiles.reveal(t, 'hit', 0, false); t.el.className = 'sb-t mine'; });
        shownKey = ''; fitWord();
      }
      function wrongAdded(m, added) { for (var i = 0; i < added.length; i++) if (!m.my.set[added[i]]) return true; return false; }
      function paintMain(m) {
        var animate = !first, o = m.o;
        /* kresba */
        var stg = (m.phase === 'guess' || m.phase === 'over') ? Math.min(MAXW, m.my.wrong) : 0, oc = m.my && m.my.solved ? 'won' : m.my && m.my.failed ? 'lost' : 'play';
        scene.set(stg, oc, animate);
        /* slovo */
        if (m.phase === 'wait' || m.phase === 'setup') {
          if (tilesKey !== 'm:' + m.wMe && m.wMe) buildTiles(m.wMe, true);
          setMeta('w:' + m.wMe + '|' + v.state.h[m.me], function () { metaEl.appendChild(document.createTextNode('Tvoje slovo pro ' + DAT[o] + (v.state.h[m.me] ? ' · nápověda: ' + v.state.h[m.me] : ''))); });
          setDisp(errEl, 'none');
        } else {
          if (tilesKey !== 'g:' + m.wO) { buildTiles(m.wO, false); shownG = null; }
          setDisp(errEl, '');
          var hn = v.state.h[o];
          setMeta('g:' + o + '|' + hn, function () { metaEl.appendChild(document.createTextNode('Slovo od ' + GEN[o])); if (hn) { metaEl.appendChild(document.createTextNode(' · nápověda: ')); metaEl.appendChild(el('i', { text: hn })); } });
          // klíče a dlaždice
          var gm = m.gMe, firstTime = shownG === null, added = firstTime ? '' : (gm.indexOf(shownG) === 0 ? gm.slice(shownG.length) : gm);
          var anim = animate && !firstTime;
          if (!firstTime && gm.indexOf(shownG) !== 0) anim = false;
          Object.keys(keys).forEach(function (L) {
            var b = keys[L], inG = gm.indexOf(L) >= 0, cls = 'sb-k' + (inG ? (m.my.set[L] ? ' ok' : ' bad') : '');
            if (b.className !== cls) {
              b.className = cls;
              if (inG && anim && added.indexOf(L) >= 0 && !REDUCE) {
                if (m.my.set[L]) { b.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.38)', offset: .35 }, { transform: 'scale(.94)', offset: .65 }, { transform: 'scale(1)' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); b.animate([{ boxShadow: '0 0 0 0 rgba(78,143,107,.65)' }, { boxShadow: '0 0 0 12px rgba(78,143,107,0)' }], { duration: 520, easing: 'ease-out' }); }
                else { b.animate([{ transform: 'translateX(0)', backgroundColor: '#F2B4B4', color: '#A5384F' }, { transform: 'translateX(-6px)', offset: .15 }, { transform: 'translateX(6px)', offset: .32 }, { transform: 'translateX(-5px)', offset: .5 }, { transform: 'translateX(3px)', offset: .68 }, { transform: 'translateX(0)', backgroundColor: '#F1E4E0', color: '#B8A0A6' }], { duration: 460, easing: 'ease-out' }); }
              }
            }
          });
          var stg2 = 0, nNew = anim ? tiles.tiles.filter(function (t) { return t.st !== 1 && gm.indexOf(t.base) >= 0 && added.indexOf(t.base) >= 0; }).length : 0, big = nNew >= 3;
          tiles.tiles.forEach(function (t) {
            if (gm.indexOf(t.base) >= 0) { if (t.st !== 1) { var isNew = anim && added.indexOf(t.base) >= 0; tiles.reveal(t, 'hit', isNew ? 90 + (stg2++) * (big ? 60 : 85) : 0, isNew, big); } }
          });
          if (big && !REDUCE) tiles.el.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-4px)', offset: .3 }, { transform: 'translateY(0)' }], { duration: ts(420), delay: ts(90), easing: 'ease-out' });
          if (m.my.failed) {
            var missing = tiles.tiles.filter(function (t) { return t.st === 0; });
            if (missing.length) { var prevFail = wasFailed; missing.forEach(function (t, i) { tiles.reveal(t, 'miss', (animate && !prevFail ? 1000 : 0) + i * 80, animate && !prevFail); }); tiles.lost(); }
          }
          if (m.my.solved) tiles.glow();
          shownG = gm;
          dots.forEach(function (d, i) { var was = d.classList.contains('on'), on = i < m.my.wrong; if (on !== was) { d.classList.toggle('on', on); if (on && anim && !REDUCE) d.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.9)', offset: .45 }, { transform: 'scale(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' }); } });
          dotsEl.classList.toggle('hot', m.my.wrong >= 6 && !m.my.over);
          var left = MAXW - m.my.wrong; setTx(errTx, m.my.over ? (m.my.solved ? 'hotovo ✓' : 'tentokrát to nevyšlo') : (left === 1 ? 'poslední šance!' : 'zbývá ' + left + ' ze ' + MAXW));
          var wk = m.my.wrongL.join(''); if (wlEl._k !== wk) { var oldK = wlEl._k || ''; wlEl._k = wk; wlEl.textContent = ''; m.my.wrongL.forEach(function (c, ci) { var bb = el('b', { text: c }); wlEl.appendChild(bb); if (anim && ci >= oldK.length && !REDUCE) bb.animate([{ transform: 'translateY(-10px) scale(1.8)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: 360, easing: 'cubic-bezier(.2,.8,.3,1)' }); }); }
          if (anim && added && wrongAdded(m, added) && !REDUCE) { dotsEl.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 340 }); }
        }
        wasSolved = !!(m.my && m.my.solved); wasFailed = !!(m.my && m.my.failed);
        /* spodek */
        var showKb = m.phase === 'guess';
        if (showKb && shownPhase !== 'guess' && shownPhase !== '' && !REDUCE) {
          if (shownPhase === 'wait') api.toast(v.names[o] + ' už pro tebe ' + (o === 'teri' ? 'vymyslela' : 'vymyslel') + ' slovo — hádej!');
          Array.prototype.forEach.call(kbEl.querySelectorAll('.sb-k'), function (k, ki) { k.animate([{ transform: 'translateY(14px) scale(.7)', opacity: 0 }, { transform: 'translateY(0) scale(1.08)', opacity: 1, offset: .65 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, delay: ki * 14, easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }); });
        }
        if (!showKb || m.phase !== 'wait') { if (panelEl.className !== 'sb-panel') panelEl.className = 'sb-panel'; }
        setDisp(kbEl, showKb ? '' : 'none'); setDisp(panelEl, showKb ? 'none' : '');
        kbEl.classList.toggle('off', !(v.myTurn && !v.done));
        var pk = m.phase + ':' + (m.my ? m.my.wrong + ':' + m.my.solved : '') + ':' + (m.th ? m.th.over : '') + ':' + v.done;
        if (!showKb && panelEl._k !== pk) {
          panelEl._k = pk; panelEl.className = 'sb-panel';
          if (m.phase === 'wait') {
            setPanel('Čeká se, až ' + v.names[o] + ' vymyslí slovo pro tebe', 'Tvoje slovo už je odeslané ✓ Jakmile bude ' + v.names[o] + (o === 'teri' ? ' hotová' : ' hotový') + ', objeví se tu klávesnice sama — nemusíš nic zavírat ani obnovovat. Přijde ti i upozornění.');
            panelEl.className = 'sb-panel sb-wait';
            panelEl.insertBefore(el('div', { style: 'margin-bottom:2px' }, [el('span', { class: 'ic', text: '✏️' }), el('span', { class: 'dd' }, [el('i'), el('i'), el('i')])]), panelEl.firstChild);
          }
          else if (m.phase === 'over') {
            var ttl = m.my.solved ? 'Uhodl' + fem(m.me, 'a', '') + ' jsi ' + chybyOn(m.my.wrong) + '! 🎉' : 'Tohle slovo ti uteklo 😅';
            var sub = v.done ? (m.my.solved ? tahu(m.my.total) + ' celkem.' : 'Šedá písmena zbyla.') : (v.names[o] + ' ještě hádá tvoje slovo. Přijde ti upozornění.');
            setPanel(ttl, sub, v.done ? 'Porovnat obě kresby' : null, function () { showSum = true; paintAll(); });
          }
        }
        var dn = v.done ? '1' : '0'; if (panelEl.getAttribute('data-dn') !== dn) panelEl.setAttribute('data-dn', dn);
        paintStrip(m, animate);
        if (shownPhase !== m.phase || lastTilesKey !== tilesKey) { lastTilesKey = tilesKey; relayoutSoon(); }
      }
      var rl = 0; function relayoutSoon() { if (rl) return; rl = requestAnimationFrame(function () { rl = 0; relayout(); }); }

      /* ----- souhrn po hře ----- */
      var sumScenes = [];
      function buildSum(m) {
        sumScenes.forEach(function (sc) { sc.destroy(); }); sumScenes = []; sumTiles = [];
        sumEl.textContent = '';
        var grid = el('div', { class: 'grid' });
        var wn = v.winner, verdict = wn === 'draw' ? 'Remíza 🤝' : wn === m.me ? 'Vyhrál' + fem(m.me, 'a', '') + ' jsi! 🏆' : v.names[wn] + ' vyhrál' + fem(wn, 'a', '') + ' 🏆';
        var top = el('div', { class: 'sb-sum-top' }, [el('div', { class: 'sb-verdict', text: verdict }), el('button', { type: 'button', text: '‹ Moje kolo', onclick: function () { showSum = false; paintAll(); } })]);
        [m.me, m.o].forEach(function (P) {
          var Q = P === m.me ? m.o : m.me, word = v.state.w[Q], gs = v.state.g[P] || '', st = stat(word, gs), t = makeTiles(ui);
          t.build(word); t.tiles.forEach(function (x) { t.reveal(x, gs.indexOf(x.base) >= 0 ? 'hit' : 'miss', 0, false); });
          var sc = makeScene({ mini: false, color: ui.color(P) }); sc.el.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%;transform:none'; sc.set(Math.min(MAXW, st.wrong), st.solved ? 'won' : st.failed ? 'lost' : 'play', false); sumScenes.push(sc);
          var pic = el('div', { class: 'pic' }, sc.el);
          var seq = el('div', { class: 'sb-seq' }); Array.from(gs).forEach(function (L) { seq.appendChild(el('i', { class: st.set[L] ? '' : 'w', text: L })); });
          var win = v.winner === P;
          var card = el('div', { class: 'sb-sc' + (win ? ' win' : '') }, [pic, el('div', { class: 'tx' }, [
            el('div', { class: 'hd', text: (P === m.me ? 'Tvoje hádání' : v.names[P] + ' hádal' + fem(P, 'a', '')) + (win ? ' 🏆' : '') }),
            el('div', { class: 'sm src', text: 'slovo od ' + GEN[Q] + (v.state.h[Q] ? ' · ' + v.state.h[Q] : '') }),
            t.el,
            el('div', { class: 'sm', text: st.solved ? 'Uhodl' + fem(P, 'a', '') + ' ' + chybyOn(st.wrong) + ', ' + tahu(st.total) + '.' : 'Neuhodl' + fem(P, 'a', '') + ' — zbylo ' + pismen(st.hidden) + '.' }),
            gs ? seq : null
          ])]);
          grid.appendChild(card);
          card._t = t; sumTiles.push({ c: card, t: t });
        });
        if (v.winner === 'draw') grid.appendChild(el('div', { class: 'sb-warn', style: 'grid-column:1/-1', text: 'Remíza — stejně chyb i tahů.' }));
        sumEl.appendChild(top); sumEl.appendChild(grid);
        if (!REDUCE) Array.prototype.forEach.call(grid.children, function (c, ci) { c.animate([{ transform: 'translateY(16px) scale(.97)', opacity: 0 }, { transform: 'translateY(0) scale(1)', opacity: 1 }], { duration: ts(420), delay: ts(ci * 140), easing: 'cubic-bezier(.2,.8,.3,1)', fill: 'backwards' }); });
        requestAnimationFrame(function () { relayout(); refitSum(); });
      }

      function paintAll() {
        if (destroyed) return;
        var m = mdl();
        if (!prevDone && v.done && m.phase === 'over' && Date.now() - lastAct > 2000) { showSum = true; }
        prevDone = v.done;
        var wantSum = showSum && v.done && m.phase === 'over', wantSetup = m.phase === 'setup';
        setDisp(mainEl, (wantSum || wantSetup) ? 'none' : ''); setDisp(setupEl, wantSetup ? 'block' : 'none'); setDisp(sumEl, wantSum ? 'block' : 'none');
        if (wantSetup) { if (!setupBuilt) { buildSetup(m); lastOv = -1; } else if (sp.live) sp.live(m); relayoutSoon(); }
        else if (setupBuilt && m.phase !== 'setup') { setupBuilt = false; setupEl.textContent = ''; setupEl.style.bottom = ''; lastOv = -1; }
        if (wantSum) { var k = v.state.g.teri + '|' + v.state.g.miki + '|' + v.winner; if (sumKey !== k) { sumKey = k; buildSum(m); } }
        if (!wantSetup) paintMain(m);
        shownPhase = m.phase; first = false;
      }
      paintAll(); relayout();
      TH.info = function () { return { mode: mode, phase: shownPhase, showSum: showSum }; };
      return {
        update: function (nv) { if (destroyed) return; v = nv; paintAll(); },
        destroy: function () {
          destroyed = true; document.removeEventListener('keydown', onKey);
          if (ro) ro.disconnect(); window.removeEventListener('resize', relayout);
          if (window.visualViewport) { window.visualViewport.removeEventListener('resize', vvAdjust); window.visualViewport.removeEventListener('scroll', vvAdjust); }
          scenes.concat(sumScenes).forEach(function (sc) { sc.destroy(); }); if (rl) cancelAnimationFrame(rl); if (vvRaf) cancelAnimationFrame(vvRaf);
        }
      };
    }
  });
})();
