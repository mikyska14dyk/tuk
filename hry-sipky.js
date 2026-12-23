/* Šipky (201) — hra pro TukGames (viz hry/SPEC.md) */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  /* poloměry normalizované na vnější okraj double (=1); skutečné rozměry terče v mm / 170 */
  var R = { bull: 6.35 / 170, ob: 15.9 / 170, ti: 99 / 170, to: 107 / 170, di: 162 / 170 };
  var START = 201, CAP_TURNS = 15, KEEP = 6;
  var BUSTC = '#F59AAF', DARK = '#21181B', CREAM = '#EFDFC6', ROSE = '#C33F60', GREEN = '#3F8561', GOLD = '#E8B23A';
  var WALL = '#33242A', INK = '#F6EADB', SLOT = '#251A1F';
  var VB = 1.25;            /* viewBox terče: -VB..VB */
  var DART_LEN = 0.4;      /* délka zapíchnuté šipky v jednotkách terče */
  var STUCK_ROT = 12;
  /* švih: rychlost se měří z posledních ~80 ms gesta v px/s (CSS px, nezávislé na velikosti plochy).
     Běžný jistý švih (120–260 px za 90–180 ms) skončí v „mrtvém pásmu“ NEUTRAL ± BAND a trefí přesně do křížku. */
  var NEUTRAL = 1900, BAND = 900, KNEE = 250, SLOPE = 0.0004, WIN = 80;
  var ANGLE_BAND = 0.22, ANGLE_SLOPE = 0.8;   /* boční úchylka (dx/dy) bez trestu a její sklon */
  /* křížek: dvě plynulé vlny na každé ose, měkce zastavené na okraji terče */
  var AIM = { A: 0.7, wx: 0.9, wy: 1.2, A2: 0.1, w2x: 1.67, w2y: 1.55, SOFT: 0.7, MAXR: 1.0 };

  /* ---------- bodování (čistá funkce; x,y v jednotkách terče, y dolů, 20 nahoře) ---------- */
  function hit(x, y) {
    var r = Math.sqrt(x * x + y * y);
    if (r > 1) return { s: 0, l: 'mimo', k: 'miss', n: 0, m: 0 };
    if (r <= R.bull) return { s: 50, l: 'Bull', k: 'bull', n: 25, m: 2 };
    if (r <= R.ob) return { s: 25, l: '25', k: 'ob', n: 25, m: 1 };
    var a = Math.atan2(x, -y) * 180 / Math.PI;
    a = ((a % 360) + 360) % 360;
    var n = ORDER[Math.floor(((a + 9) % 360) / 18)];
    if (r >= R.ti && r <= R.to) return { s: 3 * n, l: 'T' + n, k: 'T', n: n, m: 3 };
    if (r >= R.di) return { s: 2 * n, l: 'D' + n, k: 'D', n: n, m: 2 };
    return { s: n, l: String(n), k: 'S', n: n, m: 1 };
  }
  /* výsledek kola z hodů: rem = zbytek po kole, bust = přehozeno, zero = dohráno, ended = kolo je u konce */
  function turnResult(darts, start) {
    var sum = 0, i, bust = false, zero = false;
    for (i = 0; i < darts.length && i < 3; i++) {
      var sc = hit(darts[i][0], darts[i][1]).s;
      if (start - sum - sc < 0) { bust = true; break; }
      sum += sc;
      if (start - sum === 0) { zero = true; break; }
    }
    return { sum: sum, rem: bust ? start : start - sum, bust: bust, zero: zero, ended: bust || zero || darts.length >= 3 };
  }
  function r3(n) { return Math.round(n * 1000) / 1000; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function gauss() { var u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function sv(tag, attrs, parent) { var e = document.createElementNS(NS, tag); if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function pol(r, deg) { var a = deg * Math.PI / 180; return [r * Math.sin(a), -r * Math.cos(a)]; }
  function sector(r1, r2, a1, a2) {
    var p1 = pol(r2, a1), p2 = pol(r2, a2), p3 = pol(r1, a2), p4 = pol(r1, a1);
    return 'M' + p1 + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + p2 + 'L' + p3 + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + p4 + 'Z';
  }
  function buildBoard(svg) {
    var defs = sv('defs', null, svg);
    function grad(id, attrs, stops, tag) {
      var g = sv(tag || 'radialGradient', attrs, defs); g.setAttribute('id', id);
      stops.forEach(function (st) { sv('stop', { offset: st[0], 'stop-color': st[1], 'stop-opacity': st[2] }, g); });
    }
    /* světlo shora zleva přes celou desku */
    grad('sipkyLight', { cx: -0.42, cy: -0.62, r: 1.9, gradientUnits: 'userSpaceOnUse' }, [[0, '#FFF3DC', 0.17], [0.4, '#FFF3DC', 0.03], [0.68, '#000', 0.14], [1, '#000', 0.44]]);
    grad('sipkyRim', { x1: 0.2, y1: 0, x2: 0.8, y2: 1 }, [[0, '#6A555C', 1], [0.35, '#2A1E22', 1], [1, '#0D090A', 1]], 'linearGradient');
    var ring = function (r, fill, stroke, w, dy) { return sv('circle', { cx: 0, cy: dy || 0, r: r, fill: fill, stroke: stroke || 'none', 'stroke-width': w || 0 }, svg); };
    ring(1.245, 'url(#sipkyRim)');
    ring(1.205, '#151012');
    var i, a1, a2, dark;
    for (i = 0; i < 20; i++) {
      a1 = i * 18 - 9; a2 = a1 + 18; dark = i % 2 === 0;
      sv('path', { d: sector(R.ob, R.ti, a1, a2), fill: dark ? DARK : CREAM }, svg);
      sv('path', { d: sector(R.to, R.di, a1, a2), fill: dark ? DARK : CREAM }, svg);
      sv('path', { d: sector(R.ti, R.to, a1, a2), fill: dark ? ROSE : GREEN }, svg);
      sv('path', { d: sector(R.di, 1, a1, a2), fill: dark ? ROSE : GREEN }, svg);
    }
    ring(R.ob, GREEN);
    ring(R.bull, ROSE);
    ring(1.205, 'url(#sipkyLight)');
    /* drátěný pavouk: stín pod drátem a lesklý drát */
    [['rgba(0,0,0,.55)', 0.009, 0.006], ['#BDB6B1', 0.0065, 0], ['rgba(255,255,255,.75)', 0.0022, -0.0015]].forEach(function (w) {
      [R.bull, R.ob, R.ti, R.to, R.di, 1].forEach(function (r) { ring(r, 'none', w[0], w[1], w[2]); });
      for (var j = 0; j < 20; j++) { var p = pol(R.ob, j * 18 - 9), q = pol(1, j * 18 - 9); sv('line', { x1: p[0], y1: p[1] + w[2], x2: q[0], y2: q[1] + w[2], stroke: w[0], 'stroke-width': w[1] }, svg); }
    });
    ring(1.035, 'none', 'rgba(216,208,202,.55)', 0.007);
    ring(1.19, 'none', 'rgba(216,208,202,.55)', 0.007);
    for (i = 0; i < 20; i++) {
      var c = pol(1.113, i * 18);
      [['#000', 0.009], ['#F4EEE8', 0]].forEach(function (l) {
        var t = sv('text', { x: c[0], y: c[1] + 0.049 + l[1], 'text-anchor': 'middle', 'font-size': 0.135, 'font-weight': 800, 'font-family': 'Inter,system-ui,sans-serif', fill: l[0] }, svg);
        t.textContent = ORDER[i];
      });
    }
  }
  /* šipka: špička v (0,0), tělo dolů, délka 100 jednotek; barrel + stonek + křidélka v barvě házejícího */
  function dartInner(color, parent) {
    var path = function (d, fill, extra) { var a = { d: d, fill: fill }; for (var k in extra) a[k] = extra[k]; sv('path', a, parent); };
    /* zadní křidélko (kolmé k ostatním) */
    path('M0 63 L-3.6 72 L-3.6 98 L0 101 L3.6 98 L3.6 72 Z', color);
    path('M0 63 L-3.6 72 L-3.6 98 L0 101 L3.6 98 L3.6 72 Z', 'rgba(0,0,0,.45)');
    /* stonek */
    sv('rect', { x: -2.3, y: 45, width: 4.6, height: 27, rx: 1.4, fill: '#D9D2CC' }, parent);
    sv('rect', { x: 0, y: 45, width: 2.3, height: 27, fill: 'rgba(0,0,0,.35)' }, parent);
    /* boční křidélka */
    path('M-0.8 61 C-9 66 -18 72 -18 81 L-15 97 L-4 99 L-0.8 92 Z', color, { stroke: 'rgba(255,255,255,.7)', 'stroke-width': 1.1, 'stroke-linejoin': 'round' });
    path('M0.8 61 C9 66 18 72 18 81 L15 97 L4 99 L0.8 92 Z', color, { stroke: 'rgba(255,255,255,.45)', 'stroke-width': 1.1, 'stroke-linejoin': 'round' });
    path('M0.8 61 C9 66 18 72 18 81 L15 97 L4 99 L0.8 92 Z', 'rgba(0,0,0,.24)');
    path('M-3 68 C-9 72 -14 76 -14.5 82 L-12.5 93', 'none', { stroke: 'rgba(255,255,255,.55)', 'stroke-width': 1.6, 'stroke-linecap': 'round' });
    /* špička */
    path('M-1.9 17 L0 0 L1.9 17 Z', '#EEEAE6');
    path('M0 0 L1.9 17 L0 17 Z', '#8A837F');
    /* mosazný soudek s rýhováním */
    path('M-4 13 C-8 17 -8.6 27 -7.6 39 L-4 48 L4 48 L7.6 39 C8.6 27 8 17 4 13 Z', '#C9A45C');
    path('M0 13 L4 13 C8 17 8.6 27 7.6 39 L4 48 L0 48 Z', 'rgba(52,30,8,.42)');
    for (var gy = 24; gy <= 38; gy += 4.6) sv('rect', { x: -7.6, y: gy, width: 15.2, height: 1.5, fill: 'rgba(48,28,8,.62)' }, parent);
    sv('rect', { x: -5, y: 17, width: 2.6, height: 27, rx: 1.3, fill: 'rgba(255,248,224,.75)' }, parent);
    sv('rect', { x: -6.6, y: 18.5, width: 13.2, height: 3, fill: color }, parent);
    sv('rect', { x: -3.2, y: 47, width: 6.4, height: 4, rx: 1.4, fill: '#6E595F' }, parent);
  }
  /* stín zapíchnuté šipky na desce: vychází ze stejného vpichu, padá dolů doprava */
  function dartShadow(parent) {
    var g = sv('g', { transform: 'rotate(-24) scale(.9)' }, parent);
    sv('path', { d: 'M0 0 L2 15 L8 20 L7 41 L2.5 48 L2.5 62 L18 80 L15 98 L0 101 L-15 98 L-18 80 L-2.5 62 L-2.5 48 L-7 41 L-8 20 L-2 15 Z', fill: '#000', 'fill-opacity': 0.4 }, g);
    return g;
  }
  function dartHTML(color, h) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-20 0 40 101'); s.setAttribute('width', h * 0.4); s.setAttribute('height', h);
    s.style.display = 'block'; s.style.overflow = 'visible';
    dartInner(color, s);
    return s;
  }
  function chipStyle(h) {
    if (!h) return { bg: SLOT, fg: '#8C7479', bd: '#4A373E' };
    if (h.k === 'miss') return { bg: '#5B474E', fg: '#F6EADB', bd: '#6E5860' };
    if (h.k === 'T') return { bg: GOLD, fg: '#2B1E22', bd: '#FFD97A' };
    if (h.k === 'D') return { bg: ROSE, fg: '#fff', bd: '#E5708C' };
    if (h.k === 'bull' || h.k === 'ob') return { bg: GREEN, fg: '#fff', bd: '#6FB28D' };
    return { bg: CREAM, fg: '#2B1E22', bd: '#FFF6E6' };
  }

  TukGames.register({
    id: 'sipky', name: 'Šipky', icon: '🎯',
    blurb: 'Švihni šipkou na terč a dojdi z 201 přesně na nulu.',
    rules: 'Oba začínáte na 201. V kole hodíš 3 šipky, body se odečítají.\nKdo dojde přesně na 0, vyhrává. Když přehodíš pod nulu, kolo se neplatí.\nŠvihni šipkou nahoru — čím silněji, tím výš; křížek se pořád vlní, tak vyber chvíli.\nPo 15 kolech každého vyhrává nižší zbytek.',
    create: function (ctx0) { var sc = {}; sc.teri = START; sc.miki = START; return { sc: sc, n: 0, f: ctx0.first, h: [] }; },

    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view;
      var W = 0, H = 0, k = 1, u = 13, land = false, bs = 300, bsX = 0, bsY = 0, handH = 60, homeTip = { x: 0, y: 0 };
      var timers = [], repTimers = [], raf = 0, dead = false;
      var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var live = null, flying = false, committing = false, commitFailed = false, replaying = false, repToken = 0;
      var watch = null; /* soupeřův tah sledovaný naživo: { n, got, i, busy, hold } */
      var tight = false;
      var skipUntil = 0, rendN = -1, ov = {}, drag = null, frozen = null, noScatter = false, lastInfo = null, shownDarts = [], shownBust = false, stampEl = null;
      var PH = [Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28, Math.random() * 6.28];
      var T0 = performance.now();
      var aim = { x: 0, y: 0 };

      function later(fn, ms) { var id = setTimeout(function () { if (!dead) fn(); }, ms); timers.push(id); return id; }
      function laterRep(fn, ms) { var id = setTimeout(function () { if (!dead) fn(); }, ms); repTimers.push(id); return id; }
      function seenKey() { return 'tuk:sipky:seen:' + v.id; }
      function curKey() { return 'tuk:sipky:cur:' + v.id + ':' + v.rev; }
      function lsGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
      function lsSet(key, val) { try { localStorage.setItem(key, val); } catch (e) {} }
      function lsDel(key) { try { localStorage.removeItem(key); } catch (e) {} }
      function color(r) { return ui.color(r); }
      function startRem() { return v.state.sc[v.me]; }
      function lastTurn() { var h = v.state.h; return h.length ? h[h.length - 1] : null; }

      /* ---------- DOM ---------- */
      var root = el('div', { style: 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Inter,system-ui,sans-serif;color:#F6EADB;overflow:hidden' });
      stage.appendChild(root);
      /* tmavá stěna se světlem nad terčem */
      var wall = el('div', { style: 'position:absolute;left:4px;right:4px;top:0;bottom:2px;border-radius:20px;background:' + WALL + ';box-shadow:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -5px 0 rgba(0,0,0,.28);pointer-events:none;overflow:hidden' });
      var lamp = el('div', { style: 'position:absolute;border-radius:50%;background:radial-gradient(closest-side,rgba(255,221,178,.26),rgba(255,221,178,.11) 55%,rgba(255,221,178,0))' });
      wall.appendChild(lamp); root.appendChild(wall);

      /* scoreboard */
      var scoreEl = el('div', { style: 'position:absolute;display:grid;gap:6px;box-sizing:border-box', 'data-sipky': 'score' });
      var cards = {};
      ['teri', 'miki'].forEach(function (r) {
        var name = el('div', { style: 'font-size:max(11.5px,.9em);font-weight:800;letter-spacing:.02em;color:#fff', text: v.names[r] });
        var num = el('div', { style: 'font-family:var(--serif),Fraunces,serif;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;margin:.1em 0 .05em' });
        var sub = el('div', { style: 'font-size:max(11.5px,.78em);font-weight:600;color:#fff;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%' });
        var box = el('div', { style: 'box-sizing:border-box;border-radius:14px;border:2px solid transparent;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.3em .2em;min-width:0;transition:opacity .25s,transform .25s;background:' + color(r), 'data-sipky-card': r }, [name, num, sub]);
        cards[r] = { box: box, name: name, num: num, sub: sub, val: undefined, shown: undefined, raf: 0 };
      });
      var midName = el('div', { style: 'font-size:max(11.5px,.8em);font-weight:700;color:#CDB9BD;text-align:center;white-space:nowrap;margin-bottom:.35em', 'data-sipky': 'round' });
      var chipRow = el('div', { style: 'display:flex;gap:.35em;justify-content:center' });
      var chips = [];
      for (var ci = 0; ci < 3; ci++) {
        var cv = el('div', { style: 'font-weight:700;font-size:1.15em;line-height:1.05' });
        var cs = el('div', { style: 'font-size:max(11.5px,.66em);font-weight:600;line-height:1.1;min-height:1.1em;opacity:.85' });
        var cb = el('div', { style: 'box-sizing:border-box;width:3.2em;height:3em;border-radius:11px;border:1.5px solid #4A373E;background:#251A1F;box-shadow:inset 0 3px 5px rgba(0,0,0,.35);display:flex;flex-direction:column;align-items:center;justify-content:center', 'data-sipky-chip': ci }, [cv, cs]);
        chips.push({ box: cb, val: cv, sub: cs }); chipRow.appendChild(cb);
      }
      var mid = el('div', { style: 'display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0' }, [midName, chipRow]);
      scoreEl.appendChild(cards.teri.box); scoreEl.appendChild(mid); scoreEl.appendChild(cards.miki.box);
      root.appendChild(scoreEl);

      /* terč */
      var boardWrap = el('div', { style: 'position:absolute;border-radius:50%;box-shadow:7px 16px 22px -6px rgba(0,0,0,.6),2px 5px 7px rgba(0,0,0,.45)', 'data-sipky': 'board' });
      var svgEl = sv('svg', { viewBox: -VB + ' ' + -VB + ' ' + 2 * VB + ' ' + 2 * VB, width: '100%', height: '100%' });
      svgEl.style.display = 'block'; svgEl.style.overflow = 'visible';
      buildBoard(svgEl);
      var fxG = sv('g', null, svgEl), dartsG = sv('g', null, svgEl), trailG = sv('g', { style: 'pointer-events:none;opacity:0' }, svgEl), aimG = sv('g', { style: 'pointer-events:none' }, svgEl);
      var trail = [];
      for (var tri = 0; tri < 7; tri++) trail.push(sv('circle', { r: 0.034 - tri * 0.0033, fill: GOLD, 'fill-opacity': (0.5 - tri * 0.065).toFixed(2), stroke: 'rgba(43,30,34,.35)', 'stroke-width': 0.008 }, trailG));
      /* křížek */
      sv('circle', { r: 0.075, fill: 'none', stroke: '#2B1E22', 'stroke-width': 0.04 }, aimG);
      sv('circle', { r: 0.075, fill: 'none', stroke: GOLD, 'stroke-width': 0.022 }, aimG);
      [[-0.14, 0, -0.04, 0], [0.04, 0, 0.14, 0], [0, -0.14, 0, -0.04], [0, 0.04, 0, 0.14]].forEach(function (l) {
        sv('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: '#2B1E22', 'stroke-width': 0.04, 'stroke-linecap': 'round' }, aimG);
        sv('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: GOLD, 'stroke-width': 0.022, 'stroke-linecap': 'round' }, aimG);
      });
      sv('circle', { r: 0.02, fill: '#2B1E22' }, aimG);
      sv('circle', { r: 0.012, fill: '#fff' }, aimG);
      aimG.style.opacity = '0';
      boardWrap.appendChild(svgEl); root.appendChild(boardWrap);

      /* zóna hodu */
      var zone = el('div', { style: 'position:absolute;box-sizing:border-box;border-radius:18px;border:2px solid #4A373E;background:#251A1F;box-shadow:inset 0 3px 8px rgba(0,0,0,.35);touch-action:none;overflow:visible', 'data-sipky': 'zone' });
      var hint = el('div', { style: 'position:absolute;left:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.45em;text-align:center;color:#E2D2D3;pointer-events:none;box-sizing:border-box' });
      var hintMain = el('div', { style: 'font-size:max(11.5px,.9em);line-height:1.35;white-space:pre-line' });
      var chk = el('div', { 'data-sipky': 'checkout', style: 'display:none;box-sizing:border-box;max-width:100%;border-radius:999px;background:#E8B23A;border:1.5px solid #FFD97A;color:#2B1E22;font-weight:800;font-size:max(11.5px,.9em);line-height:1.2;padding:.32em .8em;white-space:nowrap' });
      hint.appendChild(hintMain); hint.appendChild(chk);
      var hand = el('div', { style: 'position:absolute;left:0;top:0;transform-origin:50% 0;will-change:transform;pointer-events:none', 'data-sipky': 'hand' });
      var BTN = 'all:unset;box-sizing:border-box;position:absolute;align-items:center;justify-content:center;border-radius:16px;font-weight:700;cursor:pointer;min-height:48px;-webkit-tap-highlight-color:transparent;touch-action:manipulation;';
      var btn = el('button', { type: 'button', 'data-sipky': 'throw', style: BTN + 'display:flex;background:' + color(v.me) + ';color:#fff;font-size:1.15em;min-width:6.4em;box-shadow:inset 0 -4px 0 rgba(0,0,0,.28),0 6px 12px -6px rgba(0,0,0,.8)', text: 'Hodit' });
      var retry = el('button', { type: 'button', 'data-sipky': 'retry', style: BTN + 'display:none;background:#F6EADB;color:#2B1E22;font-size:1em;min-width:8em;padding:0 1em', text: 'Odeslat tah' });
      var skipBtn = el('button', { type: 'button', 'data-sipky': 'skip', style: BTN + 'display:none;background:#F6EADB;color:#8F2F4C;box-shadow:inset 0 -4px 0 rgba(0,0,0,.18);font-size:1.05em;min-width:6.4em;padding:0 .9em', text: 'Přeskočit' });
      zone.appendChild(hint); zone.appendChild(hand); zone.appendChild(btn); zone.appendChild(retry); zone.appendChild(skipBtn);
      root.appendChild(zone);

      /* efekty nad vším */
      var fx = el('div', { style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden' });
      root.appendChild(fx);

      /* ---------- rozložení ---------- */
      function layout() {
        W = stage.clientWidth; H = stage.clientHeight;
        if (!W || !H) return;
        land = W / H > 1.3 && W >= 480;   /* po konci na malém telefonu je plocha nízká, ale úzká: pořád na výšku */
        k = clamp(land ? Math.min(W / 640, H / 420) : W / 390, 0.9, 1.4);
        u = 13 * k; root.style.fontSize = u + 'px';
        var sx, sy, sw, sh, zx, zy, zw, zh, cols, areas, rows = 'none';
        if (!land) {
          var padX = 10, gap = 6;
          sh = (H < 470 ? 5.1 : 5.5) * u; zh = v.done && H < 430 ? 0 : clamp(H * 0.17, 72, 128);
          bs = clamp(Math.min(W - 2 * padX - 6, H - sh - zh - 2 * gap - 14), v.done ? 100 : 180, 680);
          var total = sh + gap + bs + gap + zh, top = Math.max(4, (H - total) / 2);
          sx = padX; sw = W - 2 * padX; sy = top;
          bsX = (W - bs) / 2; bsY = sy + sh + gap;
          zx = padX; zw = sw; zy = bsY + bs + gap + 2; zh = Math.max(0, Math.min(zh, H - zy - 4));
          cols = '1fr 1.4fr 1fr'; areas = '"t m x"';
        } else {
          var M = 14, gp = 18, pMin = 270, pMax = 500;
          bs = clamp(Math.min(H - 36, W - 2 * M - gp - pMin, W * 0.6), 180, 700);
          sw = clamp(W - 2 * M - gp - bs, pMin, pMax);
          bsX = Math.max(M, (W - (bs + gp + sw)) / 2); bsY = (H - bs) / 2;
          sx = bsX + bs + gp; sh = 10.8 * u; zw = sw; zx = sx;
          zh = clamp(Math.min(200, bs * 0.4), 100, 200);
          sy = Math.max(6, (H - (sh + 10 + zh)) / 2); zy = sy + sh + 10; zh = Math.min(zh, H - zy - 6);
          cols = '1fr 1fr'; areas = '"t x" "m m"'; rows = '6em auto';
        }
        var sst = scoreEl.style;
        sst.left = sx + 'px'; sst.top = sy + 'px'; sst.width = sw + 'px'; sst.height = sh + 'px';
        sst.gridTemplateColumns = cols; sst.gridTemplateAreas = areas; sst.gridTemplateRows = rows;
        cards.teri.box.style.gridArea = 't'; cards.miki.box.style.gridArea = 'x'; mid.style.gridArea = 'm';
        var numPx = clamp(Math.min((sw / (land ? 2 : 3.4)) * 0.4, 2.7 * u), 24, 48);
        cards.teri.num.style.fontSize = cards.miki.num.style.fontSize = numPx + 'px';
        var bst = boardWrap.style; bst.left = bsX + 'px'; bst.top = bsY + 'px'; bst.width = bs + 'px'; bst.height = bs + 'px';
        var lr = bs * 0.86; lamp.style.left = (bsX - 4 + bs / 2 - lr) + 'px'; lamp.style.top = (bsY + bs * 0.34 - lr) + 'px'; lamp.style.width = lamp.style.height = 2 * lr + 'px';
        zone.style.left = zx + 'px'; zone.style.top = zy + 'px'; zone.style.width = zw + 'px'; zone.style.height = zh + 'px';
        zone.style.display = zh ? '' : 'none';
        handH = clamp(zh - 12, 44, 86);
        hand.textContent = ''; hand.appendChild(dartHTML(color(v.me), handH));
        hand.style.left = -(handH * 0.4 / 2) + 'px';
        var narrow = zw < 340, btnW = Math.max(6.4 * u, 96), btnTop = narrow ? zh - 48 - 8 : (zh - 48) / 2;
        [btn, retry, skipBtn].forEach(function (b) { b.style.right = '10px'; b.style.top = btnTop + 'px'; b.style.height = '48px'; });
        var homeX = clamp(zw * 0.2, 44, 130);
        homeTip = { x: zx + homeX, y: zy + 6 };
        var hl = homeX + handH * 0.2 + 10;
        var above = narrow && zh >= 110; tight = narrow && !above; /* na nízké úzké zóně text vedle tlačítka, ne nad ním (lezl by přes terč) */
        hint.style.left = hl + 'px'; hint.style.bottom = (above ? 58 : 0) + 'px';
        hint.style.right = (above ? 8 : btnW + 18) + 'px';
        placeHand(0, 0, 0);
        updateZone(); renderScore();
      }
      function toStage(x, y) { return { x: bsX + (x + VB) / (2 * VB) * bs, y: bsY + (y + VB) / (2 * VB) * bs }; }
      function placeHand(dx, dy, rot) {
        var lx = homeTip.x - parseFloat(zone.style.left), ly = homeTip.y - parseFloat(zone.style.top);
        hand.style.transform = 'translate(' + (lx + dx) + 'px,' + (ly + dy) + 'px) rotate(' + rot + 'deg)';
      }
      function handTipStage() {
        var r = hand.getBoundingClientRect(), s = stage.getBoundingClientRect();
        return { x: r.left + r.width / 2 - s.left, y: r.top - s.top };
      }

      /* ---------- skóre nahoře ---------- */
      function setNum(c, val) {
        if (c.val === val) return;
        var from = c.shown === undefined ? val : c.shown; c.val = val;
        cancelAnimationFrame(c.raf);
        if (from === val) { c.shown = val; c.num.textContent = val; return; }
        var t0 = performance.now();
        (function step(t) {
          var p = Math.min(1, (t - t0) / 380);
          c.shown = Math.round(from + (val - from) * (1 - Math.pow(1 - p, 3)));
          c.num.textContent = c.shown;
          if (p < 1 && !dead) c.raf = requestAnimationFrame(step);
        })(t0);
        if (!still) try { c.num.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); } catch (e) {}
      }
      function lastScore(who) {
        var h = v.state.h;
        for (var i = h.length - 1; i >= 0; i--) if (h[i].w === who) { var t = h[i]; if (t.b) return 'přehozeno'; var sum = 0; t.d.forEach(function (d) { sum += d[2]; }); return 'naposled ' + sum; }
        return '';
      }
      function turnNo(who) {
        var s = v.state, done = who === s.f ? Math.ceil(s.n / 2) : Math.floor(s.n / 2);
        return Math.min(CAP_TURNS, done + 1);
      }
      function renderScore() {
        var s = v.state;
        ['teri', 'miki'].forEach(function (r) {
          var c = cards[r], val = ov[r] !== undefined ? ov[r] : s.sc[r];
          setNum(c, val);
          var active = !v.done && v.turn === r, won = v.done && v.winner === r;
          c.box.style.borderColor = won ? GOLD : (active ? INK : 'transparent');
          c.box.style.opacity = active || won || (v.done && v.winner === 'draw') ? '1' : '.8';
          c.box.style.transform = active || won ? 'translateY(-2px)' : 'none';
          c.box.style.boxShadow = 'inset 0 -4px 0 rgba(0,0,0,.24),' + (active || won ? '0 9px 14px -8px rgba(0,0,0,.85)' : '0 3px 6px -4px rgba(0,0,0,.7)');
          var ls = (replaying && ov[r] !== undefined) ? '' : lastScore(r); c.sub.textContent = ls || (r === s.f ? 'začíná' : '');
        });
        if (shownBust) { midName.textContent = 'přehozeno · nevadí'; midName.style.color = BUSTC; midName.style.fontSize = '.95em'; midName.style.fontWeight = '800'; }
        else {
          midName.style.color = '#CDB9BD'; midName.style.fontSize = 'max(11.5px,.8em)'; midName.style.fontWeight = '700';
          midName.textContent = v.done ? 'konec hry' : 'kolo ' + turnNo(v.turn === 'both' ? v.me : v.turn) + ' / ' + CAP_TURNS;
        }
        for (var i = 0; i < 3; i++) {
          var d = shownDarts[i], ch = chips[i];
          if (d) { var h = hit(d[0], d[1]), st = chipStyle(h); ch.val.textContent = h.s; ch.sub.textContent = h.k === 'S' ? '' : h.l; ch.box.style.background = st.bg; ch.box.style.borderColor = st.bd; ch.val.style.color = st.fg; ch.sub.style.color = st.fg; }
          else { ch.val.textContent = '·'; ch.sub.textContent = ''; ch.box.style.background = SLOT; ch.box.style.borderColor = '#4A373E'; ch.val.style.color = '#8C7479'; }
        }
      }
      function setShown(arr, bust) { shownDarts = arr.slice(0, 3); shownBust = !!bust; renderScore(); }

      /* ---------- zóna / stavy ---------- */
      function ended() { return !!live && turnResult(live.darts, startRem()).ended; }
      function canThrow() { return !!live && v.myTurn && !v.done && !replaying && !flying && !committing && !commitFailed && !ended() && W > 0; }
      /* zbývá-li skóre, které jde zavřít jednou šipkou: nejsnáze zasažitelný způsob (trojitý > dvojitý, protože křížek k dvojitému okraji nedojde) */
      function checkoutHint(rem) {
        if (rem === 50) return 'Bull / 50';
        if (rem === 25) return '25';
        if (rem >= 1 && rem <= 20) return String(rem);
        if (rem <= 60 && rem % 3 === 0) return 'T' + rem / 3 + ' / ' + rem;
        if (rem <= 40 && rem % 2 === 0) return 'D' + rem / 2 + ' / ' + rem;
        return null;
      }
      function updateZone() {
        var can = canThrow(), other = v.other, fem = other === 'teri';
        hand.style.display = can ? 'block' : 'none';
        btn.style.display = can ? 'flex' : 'none';
        retry.style.display = (live && v.myTurn && !v.done && commitFailed && !committing) ? 'flex' : 'none';
        skipBtn.style.display = replaying ? 'flex' : 'none';
        var t = '', ck = null;
        if (v.done) t = 'Hra skončila.';
        else if (replaying) t = v.names[other] + ' hodil' + (fem ? 'a' : '') + '…';
        else if (!v.myTurn) t = 'Hraje ' + v.names[other] + '. Teď nejde házet.';
        else if (committing || ended()) t = 'Odesílám tah…';
        else if (commitFailed) t = 'Tah se neodeslal. Zkus to znovu.';
        else if (can) {
          t = 'Švihni šipkou nahoru ↑\nnebo ťukni na Hodit';
          ck = checkoutHint(ov[v.me] !== undefined ? ov[v.me] : startRem());
        }
        hintMain.textContent = t;
        chk.style.display = ck ? 'block' : 'none';
        if (ck && tight) hintMain.textContent = 'Švihni nahoru ↑';
        if (ck) chk.textContent = (tight ? 'Zavřeš: ' : 'Zavřeš to: ') + ck;
        zone.style.opacity = (v.myTurn && !v.done) || replaying ? '1' : '.6';
        zone.style.borderColor = can ? color(v.me) : '#4A373E';
      }

      /* ---------- šipky na terči ---------- */
      function stickDart(d, col, animate) {
        var g = sv('g', { transform: 'translate(' + d[0] + ' ' + d[1] + ') rotate(' + STUCK_ROT + ') scale(' + (DART_LEN / 100) + ')' }, dartsG);
        var sh = dartShadow(g);
        sv('ellipse', { cx: 0, cy: 0.6, rx: 3.6, ry: 2.8, fill: 'rgba(0,0,0,.6)' }, g);
        var inner = sv('g', { style: 'transform-origin:0 0' }, g);
        dartInner(col, inner);
        if (animate && !still) {
          try {
            inner.animate([{ transform: 'scale(1.45)' }, { transform: 'rotate(-13deg) scale(.95)', offset: 0.16 }, { transform: 'rotate(10deg)', offset: 0.32 }, { transform: 'rotate(-6.5deg)', offset: 0.48 }, { transform: 'rotate(4deg)', offset: 0.65 }, { transform: 'rotate(-2deg)', offset: 0.82 }, { transform: 'rotate(0deg)' }], { duration: 560, easing: 'linear' });
            sh.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
          } catch (e) {}
        }
        return g;
      }
      function clearDarts(fade) {
        var gs = Array.prototype.slice.call(dartsG.childNodes);
        if (fade && gs.length) {
          gs.forEach(function (g) { try { g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 280, fill: 'forwards' }); } catch (e) {} });
          later(function () { gs.forEach(function (g) { if (g.parentNode) g.parentNode.removeChild(g); }); }, 300);
        } else gs.forEach(function (g) { g.parentNode.removeChild(g); });
        if (stampEl && stampEl.parentNode) stampEl.parentNode.removeChild(stampEl);
        stampEl = null;
      }
      function drawStatic(darts, who) { darts.forEach(function (d) { stickDart(d, color(who), false); }); }
      function fade(node, frames, opts) {
        try { var a = node.animate(frames, opts); a.onfinish = function () { if (node.parentNode) node.parentNode.removeChild(node); }; } catch (e) { if (node.parentNode) node.parentNode.removeChild(node); }
      }
      /* zásah: rozsvítí se trefené políčko a od vpichu se rozběhne kruh */
      function impact(x, y) {
        var h = hit(x, y), r = Math.hypot(x, y);
        if (h.k !== 'miss') {
          var d, i = ORDER.indexOf(h.n), a1 = i * 18 - 9, a2 = a1 + 18;
          if (h.k === 'bull') d = sector(0.0001, R.bull, 0, 180) + sector(0.0001, R.bull, 180, 360);
          else if (h.k === 'ob') d = sector(R.bull, R.ob, 0, 180) + sector(R.bull, R.ob, 180, 360);
          else if (h.k === 'T') d = sector(R.ti, R.to, a1, a2);
          else if (h.k === 'D') d = sector(R.di, 1, a1, a2);
          else d = r < R.ti ? sector(R.ob, R.ti, a1, a2) : sector(R.to, R.di, a1, a2);
          fade(sv('path', { d: d, fill: '#FFD66B', stroke: '#fff', 'stroke-width': 0.014, opacity: 0 }, fxG), [{ opacity: 0.95 }, { opacity: 0.2, offset: 0.25 }, { opacity: 0.75, offset: 0.45 }, { opacity: 0 }], { duration: 850 });
        }
        if (still) return;
        var c = sv('circle', { cx: x, cy: y, r: 0.07, fill: 'none', stroke: '#fff', 'stroke-width': 0.022, style: 'transform-box:fill-box;transform-origin:center' }, fxG);
        fade(c, [{ transform: 'scale(.3)', opacity: 1 }, { transform: 'scale(2.6)', opacity: 0 }], { duration: 440, easing: 'ease-out' });
      }
      /* body u vpichu: velké číslo, pod ním pole */
      function popup(h, x, y, extra) {
        var st = chipStyle(h), p = toStage(x, y);
        var big = h.s >= 40 || h.k === 'T' || h.k === 'bull';
        var note = h.k === 'T' || h.k === 'D' || h.k === 'bull' ? h.l : '';
        if (extra) note = note ? note + ' · ' + extra : extra;
        var e = el('div', { style: 'position:absolute;left:0;top:0;white-space:nowrap;text-align:center;font-weight:800;line-height:1;border-radius:13px;border:2px solid ' + st.bd + ';box-shadow:inset 0 -3px 0 rgba(0,0,0,.2),0 10px 18px -6px rgba(0,0,0,.75);padding:.25em .6em .3em;min-width:2em;background:' + st.bg + ';color:' + st.fg });
        e.appendChild(el('div', { style: 'font-family:var(--serif),Fraunces,serif;font-size:' + (big ? 2.3 : 1.75) + 'em', text: h.s === 0 ? 'mimo' : String(h.s) }));
        if (note) e.appendChild(el('div', { style: 'font-size:max(11.5px,.8em);margin-top:.15em', text: note }));
        fx.appendChild(e);
        var w = e.offsetWidth, hh = e.offsetHeight;
        var px = clamp(p.x, w / 2 + 6, W - w / 2 - 6), py = Math.max(p.y - hh - 0.06 * bs, 6);
        var base = 'translate(' + (px - w / 2) + 'px,' + py + 'px)';
        fade(e, still ? [{ transform: base, opacity: 1 }, { transform: base, opacity: 1, offset: 0.8 }, { transform: base, opacity: 0 }]
          : [{ transform: base + ' translateY(' + (hh * 0.6) + 'px) scale(.4)', opacity: 0 }, { transform: base + ' translateY(-6px) scale(1.22)', opacity: 1, offset: 0.16 }, { transform: base + ' translateY(-8px) scale(.96)', opacity: 1, offset: 0.27 }, { transform: base + ' translateY(-10px) scale(1)', opacity: 1, offset: 0.8 }, { transform: base + ' translateY(-26px) scale(.96)', opacity: 0 }], { duration: 1300, easing: 'ease-out' });
      }
      function stamp(text, col, sub, win) {
        if (stampEl && stampEl.parentNode) stampEl.parentNode.removeChild(stampEl);
        var big = clamp(bs * 0.125, 26, 58);
        var bg = win ? GOLD : '#22161B', fg = win ? '#2B1E22' : '#fff', edge = win ? '#FFE3A0' : col;
        var e = el('div', { style: 'position:absolute;left:' + (bsX + bs / 2) + 'px;top:' + (bsY + bs / 2) + 'px;white-space:nowrap;text-align:center;max-width:' + Math.round(W - 24) + 'px;box-sizing:border-box;font-family:var(--serif),Fraunces,serif;font-weight:700;font-size:' + big + 'px;line-height:1.1;color:' + fg + ';background:' + bg + ';border:3px solid ' + edge + ';border-radius:16px;padding:.22em .6em .26em;box-shadow:inset 0 -5px 0 rgba(0,0,0,.2),0 18px 30px -10px rgba(0,0,0,.85)' });
        e.appendChild(el('div', { text: text }));
        if (sub) e.appendChild(el('div', { style: 'font-family:Inter,system-ui,sans-serif;font-weight:700;font-size:' + clamp(big * 0.36, 11.5, 18) + 'px;color:' + (win ? '#4A3410' : '#F5C2CE') + ';margin-top:.25em', text: sub }));
        var T = 'translate(-50%,-50%) rotate(' + (win ? -3 : -6) + 'deg)';
        e.style.transform = T;
        fx.appendChild(e); stampEl = e;
        if (!still) try { e.animate([{ transform: T + ' scale(2.4)', opacity: 0 }, { transform: T + ' scale(.9)', opacity: 1, offset: 0.5 }, { transform: T + ' scale(1.06)', offset: 0.72 }, { transform: T + ' scale(1)' }], { duration: 440, easing: 'ease-out' }); } catch (er) {}
        /* vlna přes desku: přehoz červeně bliká, dohrání pošle tři zlaté kruhy */
        if (win) {
          if (!still) [0, 1, 2].forEach(function (i) {
            var c = sv('circle', { cx: 0, cy: 0, r: 1.2, fill: 'none', stroke: GOLD, 'stroke-width': 0.05, opacity: 0, style: 'transform-origin:0 0' }, fxG);
            fade(c, [{ transform: 'scale(.08)', opacity: 1 }, { transform: 'scale(1.06)', opacity: 0 }], { duration: 800, delay: i * 190, easing: 'ease-out' });
          });
          fade(sv('circle', { cx: 0, cy: 0, r: 1.22, fill: 'none', stroke: GOLD, 'stroke-width': 0.045, opacity: 0 }, fxG), [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.75 }, { opacity: 0 }], { duration: 2100 });
        } else {
          fade(sv('circle', { cx: 0, cy: 0, r: 1.205, fill: '#8F1634', opacity: 0 }, fxG), [{ opacity: 0.66 }, { opacity: 0.15, offset: 0.22 }, { opacity: 0.55, offset: 0.4 }, { opacity: 0 }], { duration: 1100 });
          if (!still) try { boardWrap.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 420, delay: 60 }); } catch (er) {}
        }
        later(function () { if (e.parentNode) fade(e, [{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); if (stampEl === e) later(function () { if (stampEl === e) stampEl = null; }, 320); }, 1900);
        return e;
      }
      function bustStamp(rem, who) { stamp('Přehozeno', BUSTC, who && who !== v.me ? v.names[who] + ' zůstává na ' + rem : 'Nevadí, zůstáváš na ' + rem); }
      function thud() {
        if (still) return;
        try { boardWrap.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(2px,-4px)' }, { transform: 'translate(-1.5px,2px)' }, { transform: 'translate(0,0)' }], { duration: 190 }); } catch (e) {}
      }
      /* let šipky: z bodu P0 (špička, souřadnice plochy) na terč */
      function flyDart(P0, rot0, d, col, cb) {
        var P1 = toStage(d[0], d[1]), s1 = (DART_LEN * bs / (2 * VB)) / handH;
        var f = el('div', { style: 'position:absolute;left:' + (-(handH * 0.4) / 2) + 'px;top:0;transform-origin:50% 0;will-change:transform' });
        f.appendChild(dartHTML(col, handH)); fx.appendChild(f);
        var dist = Math.hypot(P1.x - P0.x, P1.y - P0.y), mx = (P0.x + P1.x) / 2, my = (P0.y + P1.y) / 2 - Math.min(60, dist * 0.12);
        var T = function (p, r, s) { return 'translate(' + p.x + 'px,' + p.y + 'px) rotate(' + r + 'deg) scale(' + s + ')'; };
        var done = false;
        function fin() { if (done) return; done = true; if (f.parentNode) f.parentNode.removeChild(f); cb(); }
        try {
          var a = f.animate([{ transform: T(P0, rot0, 1) }, { transform: T({ x: mx, y: my }, rot0 * 0.3, (1 + s1) * 0.62), offset: 0.55 }, { transform: T(P1, STUCK_ROT, s1) }], { duration: 350, easing: 'cubic-bezier(.25,.55,.45,1)', fill: 'forwards' });
          a.onfinish = fin;
          later(fin, 480);
        } catch (e) { fin(); }
      }
      function landFx(d, h, who, loud, extra) {
        stickDart(d, color(who), true); impact(d[0], d[1]); thud();
        if (loud) api.haptic(h.s >= 50 ? 28 : 16);
        popup(h, d[0], d[1], extra);
      }

      /* ---------- mířidlo ---------- */
      function aimAt(t) {
        var x = AIM.A * Math.sin(AIM.wx * t + PH[0]) + AIM.A2 * Math.sin(AIM.w2x * t + PH[1]);
        var y = AIM.A * Math.sin(AIM.wy * t + PH[2]) + AIM.A2 * Math.sin(AIM.w2y * t + PH[3]);
        var r = Math.sqrt(x * x + y * y);
        if (r > AIM.SOFT) { var rr = AIM.SOFT + (AIM.MAXR - AIM.SOFT) * Math.tanh((r - AIM.SOFT) / (AIM.MAXR - AIM.SOFT)); x *= rr / r; y *= rr / r; }
        return { x: x, y: y };
      }
      function frame(now) {
        raf = 0; if (dead) return;
        var a = frozen || aimAt((now - T0) / 1000);
        aim.x = a.x; aim.y = a.y;
        var vis = canThrow();
        aimG.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ')');
        aimG.style.opacity = vis ? '1' : '0';
        trailG.style.opacity = vis ? '1' : '0';
        if (vis) for (var ti = 0; ti < trail.length; ti++) { var tp = frozen || aimAt((now - T0) / 1000 - (ti + 1) * 0.055); trail[ti].setAttribute('cx', tp.x.toFixed(3)); trail[ti].setAttribute('cy', tp.y.toFixed(3)); }
        if (live && v.myTurn && !v.done && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
      }
      function ensureLoop() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

      /* ---------- hod ---------- */
      function persist() { lsSet(curKey(), JSON.stringify({ n: v.state.n, d: live.darts })); }
      function doThrow(info) {
        if (!canThrow()) return;
        /* křížek v okamžiku zvednutí prstu (čas události, ne čas zpracování) */
        var a = frozen || aimAt(((info.t !== undefined ? info.t : performance.now()) - T0) / 1000), sc = noScatter ? 0 : 0.012;
        var x = a.x + info.ox + gauss() * sc, y = a.y + info.oy + gauss() * sc, r = Math.sqrt(x * x + y * y);
        if (r > 1.2) { x *= 1.2 / r; y *= 1.2 / r; }
        var d = [r3(x), r3(y), 0], h = hit(d[0], d[1]); d[2] = h.s;
        lastInfo = { aim: a, ox: info.ox, oy: info.oy, e: info.e, lab: info.lab, x: d[0], y: d[1], s: d[2], via: info.via, ratio: info.ratio, speed: info.speed, up: info.up, dur: info.dur };
        live.darts.push(d); persist();
        if (api.link) api.link.send('dart', { n: v.state.n, k: live.darts.length - 1, d: [d[0], d[1]] });
        flying = true; updateZone();
        var P0 = info.P0 || handTipStage(), rot0 = info.rot || 0;
        hand.style.display = 'none';
        flyDart(P0, rot0, d, color(v.me), function () { landed(d, h, info); });
      }
      function landed(d, h, info) {
        flying = false;
        var tr = turnResult(live.darts, startRem());
        var extra = info && info.lab ? info.lab : '';
        landFx(d, h, v.me, true, extra);
        ov[v.me] = tr.bust ? startRem() : tr.rem;
        setShown(live.darts, tr.bust);
        if (tr.bust) { bustStamp(startRem()); api.haptic(24); try { cards[v.me].box.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(-2px)' }, { transform: 'translateX(0)' }], { duration: 360 }); } catch (e) {} }
        else if (tr.zero) stamp('Dohráno!', GOLD, '', true);
        updateZone();
        if (tr.ended) later(commitTurn, tr.bust ? 1600 : (tr.zero ? 1200 : 700));
        else showHand(true);
      }
      function showHand(pop) {
        if (!canThrow()) return;
        hand.style.display = 'block'; placeHand(0, 0, 0);
        if (pop) { try { hand.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 200 }); } catch (e) {} }
      }

      /* ---------- odeslání tahu ---------- */
      function commitTurn() {
        if (committing || !live) return;
        var tr = turnResult(live.darts, startRem());
        if (!tr.ended || !v.myTurn || v.done) return;
        committing = true; commitFailed = false;
        var darts = live.darts.map(function (d) { return [d[0], d[1]]; }), baseN = v.state.n;
        updateZone();
        var p;
        try {
          p = api.commit(function (s, vw) {
            if (s.n !== baseN || vw.turn !== vw.me) return null;
            var me = vw.me, start = s.sc[me], sum = 0, bust = false, zero = false, used = [], i;
            for (i = 0; i < darts.length && i < 3; i++) {
              var sc = hit(darts[i][0], darts[i][1]).s;
              used.push([darts[i][0], darts[i][1], sc]);
              if (start - sum - sc < 0) { bust = true; break; }
              sum += sc;
              if (start - sum === 0) { zero = true; break; }
            }
            if (!bust && !zero && used.length < 3) return null;
            var rem = bust ? start : start - sum, fem = me === 'teri', nm = vw.names[me];
            s.sc[me] = rem; s.n++;
            s.h.push({ w: me, d: used, b: bust ? 1 : 0, r: rem });
            if (s.h.length > KEEP) s.h.splice(0, s.h.length - KEEP);
            if (zero) return { turn: vw.other, winner: me, push: nm + ' dohrál' + (fem ? 'a' : '') + ' na nulu! 🎯' };
            if (s.n >= 2 * CAP_TURNS) {
              var a = s.sc[me], b = s.sc[vw.other], w = a < b ? me : (a > b ? vw.other : 'draw');
              return { turn: vw.other, winner: w, push: 'Konec po ' + CAP_TURNS + ' kolech: ' + (w === 'draw' ? 'remíza' : vw.names[w] + ' vyhrává') + '.' };
            }
            if (bust) return { turn: vw.other, push: nm + ' přehodil' + (fem ? 'a' : '') };
            return { turn: vw.other, push: nm + ' hodil' + (fem ? 'a' : '') + ' ' + sum + ', zbývá ' + (fem ? 'jí' : 'mu') + ' ' + rem };
          });
        } catch (e) { committing = false; commitFailed = true; updateZone(); return; }
        p.then(function (res) {
          committing = false;
          if (res) lsDel(curKey()); else commitFailed = true;
          updateZone();
        }, function () { committing = false; commitFailed = true; updateZone(); });
      }

      /* ---------- soupeřův tah naživo ----------
         Šipky po drátě jen ukazujeme; platí až uložený stav. Když cokoli nesedí, tah se přehraje normálně. */
      function onDart(m) {
        if (dead || !W || v.done || v.myTurn || replaying || !m || m.e !== 'dart' || document.visibilityState === 'hidden') return;
        var n = v.state.n, d = m.d;
        if (m.n !== n || rendN !== n || (m.k !== 0 && m.k !== 1 && m.k !== 2)) return;
        if (!Array.isArray(d) || d.length !== 2 || !isFinite(d[0]) || !isFinite(d[1]) || typeof d[0] !== 'number' || typeof d[1] !== 'number' || Math.hypot(d[0], d[1]) > 1.21 || r3(d[0]) !== d[0] || r3(d[1]) !== d[1]) return;
        if (!watch || watch.n !== n) watch = { n: n, got: [], i: 0, busy: false, hold: false };
        if (m.k !== watch.got.length || (watch.got.length && turnResult(watch.got, v.state.sc[v.other]).ended)) return;
        if (!watch.got.length) { clearDarts(false); setShown([], false); }
        watch.got.push([d[0], d[1], hit(d[0], d[1]).s]);
        nextWatch();
      }
      function nextWatch() {
        var w = watch;
        if (!w || w.busy) return;
        if (w.i >= w.got.length) { if (w.hold) { w.hold = false; sync(); } return; }
        var d = w.got[w.i], who = v.other, before = v.state.sc[who];
        if (w.hold) before = (lastTurn().b ? lastTurn().r : lastTurn().r + turnSum(lastTurn())); /* tah už je uložený */
        w.busy = true;
        flyDart({ x: W * (0.4 + 0.2 * Math.random()), y: H + 30 }, 0, d, color(who), function () {
          if (dead || watch !== w) return;
          var shown = w.got.slice(0, w.i + 1), tr = turnResult(shown, before);
          landFx(d, hit(d[0], d[1]), who, true);
          ov[who] = tr.rem; setShown(shown, tr.bust);
          if (tr.bust) bustStamp(before, who);
          else if (tr.zero) stamp('Dohráno!', GOLD, '', true);
          w.i++; w.busy = false;
          nextWatch();
        });
      }
      function dropWatch() {
        if (!watch) return;
        watch = null; ov = {};
        clearDarts(false); setShown([], false);
      }
      /* true jen když jsme naživo viděli přesně to, co se uložilo */
      function sawLive(t) {
        var xy = function (d) { return [d[0], d[1]]; };
        return !!watch && watch.i === watch.got.length && JSON.stringify(watch.got.map(xy)) === JSON.stringify(t.d.map(xy));
      }

      /* ---------- přehrání soupeřova tahu ---------- */
      function turnSum(t) { var s = 0; t.d.forEach(function (d) { s += d[2]; }); return s; }
      function startReplay(t, keep) {
        replaying = true; repToken++; var tok = repToken, w = t.w, n = t.d.length;
        clearDarts(false);
        var before = t.b ? t.r : t.r + turnSum(t), sum = 0;
        ov[w] = before; setShown([], false); updateZone();
        t.d.forEach(function (d, i) {
          laterRep(function () {
            if (tok !== repToken) return;
            flyDart({ x: W * (0.4 + 0.2 * Math.random()), y: H + 30 }, 0, d, color(w), function () {
              if (tok !== repToken) return;
              var h = hit(d[0], d[1]); sum += h.s;
              landFx(d, h, w, true);
              var isBustDart = t.b && i === n - 1;
              ov[w] = isBustDart ? before : before - sum;
              setShown(t.d.slice(0, i + 1), isBustDart);
              if (isBustDart) bustStamp(before, w);
              else if (i === n - 1 && v.done && v.winner === w) stamp('Dohráno!', GOLD, '', true);
            });
          }, 150 + i * 620);
        });
        laterRep(function () { if (tok === repToken) finishReplay(keep, false); }, 150 + n * 620 + (t.b ? 1300 : 700));
      }
      function finishReplay(keep, instant) {
        if (!replaying) return;
        repToken++; repTimers.forEach(clearTimeout); repTimers = [];
        replaying = false; ov = {}; lsSet(seenKey(), String(v.state.n));
        var t = lastTurn();
        if (keep) { clearDarts(false); if (t) { drawStatic(t.d, t.w); setShown(t.d, t.b); } }
        else { clearDarts(!instant); setShown([], false); }
        Array.prototype.slice.call(fx.childNodes).forEach(function (n) { if (n !== stampEl && n.parentNode) n.parentNode.removeChild(n); });
        renderScore(); sync();
      }

      /* ---------- synchronizace se stavem ---------- */
      function showStatic(t) {
        clearDarts(false);
        if (t) { drawStatic(t.d, t.w); setShown(t.d, t.b); } else setShown([], false);
      }
      function beginTurn() {
        if (live || !v.myTurn || v.done || replaying) return;
        live = { n: v.state.n, darts: [] };
        var raw = lsGet(curKey());
        if (raw) {
          try {
            var o = JSON.parse(raw);
            if (o && o.n === v.state.n && Array.isArray(o.d)) {
              o.d.slice(0, 3).forEach(function (d) { if (d && d.length >= 2) live.darts.push([d[0], d[1], hit(d[0], d[1]).s]); });
            }
          } catch (e) {}
        }
        clearDarts(false);
        drawStatic(live.darts, v.me);
        var tr = turnResult(live.darts, startRem());
        ov[v.me] = tr.rem; setShown(live.darts, tr.bust);
        if (tr.bust) bustStamp(startRem());
        updateZone(); showHand(false); ensureLoop();
        if (tr.ended) later(commitTurn, 600);
      }
      function sync() {
        if (!W) return;
        var s = v.state, t = lastTurn();
        if (replaying) { updateZone(); renderScore(); return; }
        if (rendN !== s.n && watch) {
          if (t && t.w === v.other && watch.n === s.n - 1 && (watch.busy || watch.i < watch.got.length)) { watch.hold = true; return; } /* nech doletět */
          if (t && t.w === v.other && watch.n === s.n - 1 && sawLive(t)) {
            lsSet(seenKey(), String(s.n)); watch = null; ov = {}; rendN = s.n; live = null;
            if (v.done) setShown(t.d, t.b);
          } else dropWatch();
        }
        if (rendN !== s.n) {
          if (!t) { clearDarts(false); setShown([], false); rendN = s.n; }
          else if (t.w === v.me) {
            if (live && live.n === s.n - 1) { live = null; ov = {}; } /* vlastní tah už je v terči */
            else { live = null; showStatic(t); }
            rendN = s.n;
          } else {
            live = null; rendN = s.n;
            if (lsGet(seenKey()) !== String(s.n)) { startReplay(t, v.done); return; }
            if (v.done) showStatic(t); else { clearDarts(false); setShown([], false); }
          }
        }
        if (v.done && live) { live = null; }
        if (!v.myTurn && live && live.n !== s.n) live = null;
        if (v.myTurn && !v.done) beginTurn();
        ov = (live && v.myTurn) || watch ? ov : {};
        renderScore(); updateZone(); ensureLoop();
      }

      /* ---------- gesto ---------- */
      function localXY(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      function tsOf(e) { var t = e.timeStamp, n = performance.now(); return t > 0 && t < 1e11 && n - t < 1500 && isFinite(t) ? t : n; }  /* starší prohlížeče dávají epoch ms nebo 0 */
      function overScore(e) { var r = scoreEl.getBoundingClientRect(); return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom; }
      /* poloha prstu v čase t (lineární interpolace mezi vzorky) */
      function posAt(pts, t) {
        if (t <= pts[0].t) return pts[0];
        for (var i = 1; i < pts.length; i++) if (pts[i].t >= t) { var a = pts[i - 1], b = pts[i], f = b.t > a.t ? (t - a.t) / (b.t - a.t) : 1; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f }; }
        return pts[pts.length - 1];
      }
      /* rychlost švihu z posledních WIN ms (px/s); prst, který před zvednutím stojí, se počítá jako zpomalení */
      function flickVelocity(pts, tUp) {
        var last = pts[pts.length - 1], tEnd = tUp - last.t < 25 ? last.t : Math.max(last.t, tUp), tStart = Math.max(pts[0].t, tEnd - WIN);
        if (tEnd - tStart < 16) tStart = Math.max(pts[0].t, tEnd - 16);
        var dt = tEnd - tStart;
        if (dt < 8) return { vx: 0, vy: 0, sp: 0 };
        var p1 = posAt(pts, tStart), p2 = tEnd > last.t ? last : posAt(pts, tEnd);
        var vx = (p2.x - p1.x) / dt * 1000, vy = (p2.y - p1.y) / dt * 1000;
        return { vx: vx, vy: vy, sp: vy < 0 ? Math.sqrt(vx * vx + vy * vy) : 0 };
      }
      /* z rychlosti a úhlu švihu offset dopadu proti křížku (jednotky terče) */
      function flickOffsets(sp, ratio) {
        var e = sp - NEUTRAL, d = Math.max(0, Math.abs(e) - BAND), dk = d * d / (d + KNEE);
        var off = clamp(dk * SLOPE, 0, 0.9), oy = e < 0 ? off : -off;
        var ox = clamp((ratio < 0 ? -1 : 1) * Math.max(0, Math.abs(ratio) - ANGLE_BAND) * ANGLE_SLOPE, -0.6, 0.6);
        return { ox: ox, oy: oy, e: e, lab: off >= 0.1 ? (e < 0 ? 'slabě' : 'silně') : '' };
      }
      root.addEventListener('pointerdown', function (e) {
        if (replaying) return;
        if (e.target === btn || e.target === retry || e.target === skipBtn || overScore(e) || drag) return;
        if (!canThrow()) {
          if (!v.done && !v.myTurn) api.toast('Teď hraje ' + v.names[v.other] + '.');
          return;
        }
        e.preventDefault();
        try { root.setPointerCapture(e.pointerId); } catch (er) {}
        var p = localXY(e);
        drag = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, pts: [{ t: tsOf(e), x: p.x, y: p.y }] };
      });
      root.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var evs = [e];
        try { if (e.getCoalescedEvents) { var ce = e.getCoalescedEvents(); if (ce && ce.length) evs = ce; } } catch (er) {}
        var r = stage.getBoundingClientRect(), lastT = drag.pts[drag.pts.length - 1].t;
        evs.forEach(function (ev) {
          var t = tsOf(ev); if (t < lastT) t = lastT;
          drag.pts.push({ t: t, x: ev.clientX - r.left, y: ev.clientY - r.top }); lastT = t;
        });
        if (drag.pts.length > 80) drag.pts.splice(0, drag.pts.length - 80);
        var p = drag.pts[drag.pts.length - 1]; drag.x = p.x; drag.y = p.y;
        var dx = p.x - drag.x0, dy = p.y - drag.y0;
        placeHand(dx, dy, clamp(dx / Math.max(40, -dy) * 28, -25, 25));
      });
      function endDrag(e, cancelled) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null;
        try { root.releasePointerCapture(e.pointerId); } catch (er) {}
        var tUp = tsOf(e), p = localXY(e);
        if (!cancelled && isFinite(p.x)) { var lp = d.pts[d.pts.length - 1]; if (Math.abs(lp.x - p.x) + Math.abs(lp.y - p.y) > 0.5) d.pts.push({ t: Math.max(tUp, lp.t), x: p.x, y: p.y }); d.x = p.x; d.y = p.y; }
        var up = d.y0 - d.y, dx = d.x - d.x0;
        if (cancelled || up < 40 || Math.abs(dx) > up * 1.6) {
          springBack();
          if (!cancelled && Math.abs(dx) + Math.abs(up) > 12) api.toast('Švihni rychle nahoru.');
          return;
        }
        var vel = flickVelocity(d.pts, tUp), ratio = dx / up, fo = flickOffsets(vel.sp, ratio);
        var P0 = handTipStage(), rot = clamp(dx / Math.max(40, up) * 28, -25, 25);
        doThrow({ ox: fo.ox, oy: fo.oy, e: fo.e, lab: fo.lab, via: 'flick', P0: P0, rot: rot, ratio: ratio, speed: vel.sp, t: tUp, up: up, dur: tUp - d.pts[0].t });
      }
      function springBack() {
        var from = hand.style.transform;
        placeHand(0, 0, 0);
        try { hand.animate([{ transform: from }, { transform: hand.style.transform }], { duration: 180, easing: 'cubic-bezier(.3,1.4,.5,1)' }); } catch (e) {}
      }
      root.addEventListener('pointerup', function (e) { endDrag(e, false); });
      root.addEventListener('pointercancel', function (e) { endDrag(e, true); });
      btn.addEventListener('click', function () { if (performance.now() < skipUntil) return; if (canThrow()) doThrow({ ox: 0, oy: 0, e: 0, lab: '', via: 'btn', P0: handTipStage(), rot: 0 }); });
      retry.addEventListener('click', function () { commitFailed = false; commitTurn(); updateZone(); });
      /* přeskočení přehrávky: až na „click“ (ne na pointerdown), ať se tentýž dotyk nezmění v hod tlačítkem, které se pod prstem objeví */
      root.addEventListener('click', function () { if (replaying) { skipUntil = performance.now() + 500; finishReplay(v.done, true); } });
      root.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      /* ---------- start ---------- */
      var ro = null;
      try { ro = new ResizeObserver(function () { layout(); sync(); }); ro.observe(stage); } catch (e) { window.addEventListener('resize', layout); }
      function onVis() {
        if (document.visibilityState === 'visible') { ensureLoop(); sync(); }
        else if (watch) { var hold = watch.hold; dropWatch(); if (hold) sync(); } /* skrytou stránku jsi neviděl */
      }
      document.addEventListener('visibilitychange', onVis);
      /* smaž staré rozehrané hody jiných revizí téhle hry */
      try {
        var pre = 'tuk:sipky:cur:' + v.id + ':', rm = [];
        for (var li = 0; li < localStorage.length; li++) { var kk = localStorage.key(li); if (kk && kk.indexOf(pre) === 0 && kk !== curKey()) rm.push(kk); }
        rm.forEach(lsDel);
      } catch (e) {}
      if (api.link) api.link.on = onDart;
      layout(); sync();

      /* zkušební háček (hra na něm nezávisí) */
      if (/[?&]dev(=|&|$)/.test(location.search)) window.__sipkyTest = {
        hit: hit, turnResult: turnResult, flickOffsets: flickOffsets, flickVelocity: flickVelocity, checkoutHint: checkoutHint,
        aimAtMs: function (ms) { return aimAt((ms - T0) / 1000); }, t0: function () { return T0; }, params: function () { return { NEUTRAL: NEUTRAL, BAND: BAND, KNEE: KNEE, SLOPE: SLOPE, WIN: WIN, ANGLE_BAND: ANGLE_BAND, ANGLE_SLOPE: ANGLE_SLOPE, AIM: AIM }; },
        freeze: function (x, y) { frozen = x === null ? null : { x: x, y: y }; ensureLoop(); },
        noScatter: function (b) { noScatter = !!b; },
        aim: function () { return { x: aim.x, y: aim.y }; },
        last: function () { return lastInfo; },
        geo: function () {
          var s = stage.getBoundingClientRect(), z = zone.getBoundingClientRect(), b = btn.getBoundingClientRect(), bw = boardWrap.getBoundingClientRect();
          var tip = handTipStage();
          return { stage: { l: s.left, t: s.top, w: s.width, h: s.height }, zone: { l: z.left, t: z.top, w: z.width, h: z.height }, btn: { l: b.left, t: b.top, w: b.width, h: b.height }, board: { l: bw.left, t: bw.top, w: bw.width, h: bw.height }, tip: { x: tip.x + s.left, y: tip.y + s.top }, H: H };
        },
        flags: function () { return { flying: flying, committing: committing, replaying: replaying, live: live ? live.darts.length : -1, canThrow: canThrow(), commitFailed: commitFailed, shown: shownDarts.length, stuck: dartsG.childNodes.length }; }
      };

      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () {
          dead = true; timers.forEach(clearTimeout); repTimers.forEach(clearTimeout); cancelAnimationFrame(raf);
          if (ro) ro.disconnect(); document.removeEventListener('visibilitychange', onVis);
          if (window.__sipkyTest) delete window.__sipkyTest;
        }
      };
    }
  });
})();
