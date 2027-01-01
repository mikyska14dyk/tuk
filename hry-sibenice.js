/* Šibenice — hádání slova pro dva (kresba: dohořívající svíce) (TukGames, viz hry/SPEC.md)

   PRAVIDLA: každý vymyslí slovo/frázi (2–24 znaků, česká písmena a mezery) pro druhého; pak každý hádá to druhého.
   Hádá se po základních písmenech A–Z (E odhalí E, É, Ě; C odhalí C, Č; CH = C a H). Mezery jsou vidět od začátku.
   8 chyb = kolo prohráno (osmá chyba zhasne svíci). Vyhrává ten, kdo uhodl s menším počtem chyb; uhodnuto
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
  var MAXW = 8, MAXLEN = 24, MAXHINT = 40;
  var ROWS = ['QWERTZUIOP', 'ASDFGHJKL', 'YXCVBNM'];
  var NS = 'http://www.w3.org/2000/svg';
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
  var GEN = { teri: 'Teri', miki: 'Mikiho' };
  var IDEAS = [['PALAČINKY', 'jídlo'], ['ZMRZLINA', 'sladké'], ['HORSKÉ KOLO', 'sport'], ['ŽLUŤOUČKÝ KŮŇ', 'zvíře'], ['VÁNOČNÍ STROMEK', 'svátky'], ['SVÍČKOVÁ', 'jídlo'],
    ['LETNÍ BOUŘKA', 'počasí'], ['VÝLET DO HOR', 'zážitek'], ['KAVÁRNA U ŘEKY', 'místo'], ['HRNEK ČAJE', 'věc'], ['PIKNIK V PARKU', 'zážitek'], ['NOČNÍ SOVA', 'zvíře'],
    ['BORŮVKOVÝ KOLÁČ', 'jídlo'], ['SNĚHULÁK', 'zima'], ['HOROLEZEC', 'povolání'], ['VELRYBA', 'zvíře'], ['ČOKOLÁDA', 'sladké'], ['KOCOUR V BOTÁCH', 'pohádka'],
    ['SVATEBNÍ DORT', 'oslava'], ['PODVEČERNÍ PROCHÁZKA', 'zážitek'], ['VÁLEČEK', 'kuchyně'], ['ŠKRPÁLKY', 'sport'], ['NEJLEPŠÍ MANŽEL', 'my dva'], ['DOVOLENÁ U MOŘE', 'sen']];

  /* ---------- kresba: hodinová svíce — do vosku je zapíchnutých osm špendlíků; každá chyba svíci kus spálí
     a jeden špendlík spadne na svícen. Po osmé plamen zhasne. Hýbe se jen transform / opacity / stroke-dashoffset. ---------- */
  function S(tag, attrs, parent) { var e = document.createElementNS(NS, tag); if (attrs) Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); }); if (parent) parent.appendChild(e); return e; }
  var TOP = 62, BASE = 196, STEP = 15;
  var FALLEN = [[143, 191, 7], [58, 191, -9], [150, 187, -26], [50, 188, 20], [135, 187, 34], [66, 187, -32], [139, 193, -4], [60, 193, 5]];
  var BRASS = '#C59A55', BRASS_D = '#8E6A35', PIN = '#F1E3C4';

  function makeScene(opts) {
    opts = opts || {};
    var mini = !!opts.mini, wax = opts.color || '#BE4668';
    var card = document.createElement('div');
    card.className = 'sb-card' + (mini ? ' mini' : '');
    var svg = S('svg', { viewBox: '0 0 200 240', width: '100%', height: '100%', role: 'img', preserveAspectRatio: 'xMidYMid meet' });
    svg.style.cssText = 'display:block;overflow:visible'; card.appendChild(svg);
    if (mini) svg.style.transform = 'scale(1.3) translateY(1.5%)';   // ne přes viewBox: transform-origin pak sedí všude
    function origin(e, x, y) { e.style.transformOrigin = x + 'px ' + y + 'px'; return e; }

    /* police a svícen */
    S('rect', { x: -40, y: 212, width: 280, height: 60, fill: '#241820' }, svg);
    S('rect', { x: -40, y: 212, width: 280, height: 1.5, fill: '#FBF5F0', opacity: .14 }, svg);
    S('circle', { cx: 159, cy: 201, r: 8.5, fill: 'none', stroke: BRASS_D, 'stroke-width': 4.5 }, svg);
    S('path', { d: 'M46 197 H154 L143 212 H57 Z', fill: BRASS }, svg);
    S('path', { d: 'M51 204 H149 L143 212 H57 Z', fill: BRASS_D }, svg);

    /* tělo svíčky: škáluje se od spodku */
    var body = origin(S('g', null, svg), 100, BASE);
    S('rect', { x: 75, y: TOP, width: 50, height: BASE - TOP, fill: wax }, body);
    S('rect', { x: 80, y: TOP, width: 7, height: BASE - TOP, fill: '#FFF', opacity: .2 }, body);
    S('rect', { x: 111, y: TOP, width: 14, height: BASE - TOP, fill: '#000', opacity: .2 }, body);
    S('rect', { x: 40, y: 193, width: 120, height: 6, rx: 3, fill: BRASS }, svg);
    S('rect', { x: 46, y: 193.6, width: 108, height: 1.6, rx: .8, fill: '#FFF', opacity: .35 }, svg);
    var puddle = origin(S('g', null, svg), 100, 195);
    S('path', { d: 'M62 196 C62 190 72 190 76 186 L124 186 C128 191 141 189 139 196 Z', fill: wax }, puddle);
    S('path', { d: 'M66 194 C70 191.5 74 191 78 189', fill: 'none', stroke: '#FFF', 'stroke-width': 2, 'stroke-linecap': 'round', opacity: .25 }, puddle);

    /* vršek: okraj, kapky, knot, plamen — posouvá se dolů */
    var top = S('g', null, svg);
    var glow = origin(S('g', null, top), 101, 42);
    if (!mini) { S('circle', { cx: 101, cy: 42, r: 56, fill: '#F2A93B', opacity: .05 }, glow); S('circle', { cx: 101, cy: 42, r: 34, fill: '#F2A93B', opacity: .09 }, glow); }
    var drips = origin(S('g', null, top), 100, TOP);
    S('path', { d: 'M75 62 H86 V80 a4.2 4.2 0 0 1 -8.4 0 V70 q0 -3 -2.6 -4 Z', fill: wax }, drips);
    S('path', { d: 'M80 66 V79', stroke: '#FFF', 'stroke-width': 1.8, 'stroke-linecap': 'round', opacity: .35 }, drips);
    S('path', { d: 'M108 62 H125 V66 q-4 1 -4 5 v1 a3.4 3.4 0 0 1 -6.8 0 q0 -6 -6.2 -7 Z', fill: wax }, drips);
    S('ellipse', { cx: 100, cy: TOP, rx: 25, ry: 5.5, fill: wax }, top);
    S('ellipse', { cx: 100, cy: TOP, rx: 25, ry: 5.5, fill: '#FFF', opacity: .28 }, top);
    S('ellipse', { cx: 100, cy: TOP + .8, rx: 18, ry: 3.2, fill: '#000', opacity: .16 }, top);
    S('path', { d: 'M100 62 Q99 57 101.5 52.5', fill: 'none', stroke: '#1B1115', 'stroke-width': mini ? 5 : 2.6, 'stroke-linecap': 'round' }, top);
    var flameOut = origin(S('g', null, top), 101, 55);   // zhasnutí a zakolísání
    var flame = origin(S('g', null, flameOut), 101, 55); // neklidné mihotání
    S('path', { d: 'M101 57 C91 56 89 47 93.5 40 C97 34.5 101 30 100.500 20 C107 28 114 38 112.500 47 C111 54 107 57 101 57 Z', fill: '#F29A2E' }, flame);
    S('path', { d: 'M101.500 55 C96 54 95.500 48.5 98.500 44 C100.500 41 102.500 38 102.500 33 C106 38.5 109 45 108 49.500 C107 53.500 104.500 55 101.500 55 Z', fill: '#FFD45C' }, flame);
    S('ellipse', { cx: 101.500, cy: 50.500, rx: 3, ry: 4.500, fill: '#FFF6DC' }, flame);
    var smoke = S('path', { d: 'M101.5 51 C93 40 111 33 102 22 C95 13 108 7 104 -4', fill: 'none', stroke: '#D9CBD0', 'stroke-width': mini ? 6 : 2.6, 'stroke-linecap': 'round', pathLength: 1 }, top);
    var rays = S('g', { stroke: '#F5C451', 'stroke-width': mini ? 6 : 2.6, 'stroke-linecap': 'round', fill: 'none' }, top), rayList = [];
    [-158, -122, -90, -58, -22, 14, 166].forEach(function (deg) {
      var a = deg * Math.PI / 180, c = Math.cos(a), s = Math.sin(a);
      rayList.push(S('path', { d: 'M' + (101 + c * 23).toFixed(1) + ' ' + (40 + s * 25).toFixed(1) + 'L' + (101 + c * 34).toFixed(1) + ' ' + (40 + s * 36).toFixed(1), pathLength: 1 }, rays));
    });

    /* osm špendlíků */
    var pins = [];
    for (var k = 1; k <= MAXW; k++) {
      var g = S('g', { 'data-pin': k }, svg);
      S('path', { d: 'M-9 0 H8', stroke: PIN, 'stroke-width': mini ? 5 : 2.4, 'stroke-linecap': 'round', fill: 'none' }, g);
      S('circle', { cx: 9.5, cy: 0, r: mini ? 6.5 : 3.8, fill: PIN }, g);
      pins.push(g);
    }
    function onCandle(k) { return 'translate(132px,' + (TOP + STEP * k - 7) + 'px) rotate(0deg)'; }
    function lying(k) { var f = FALLEN[k - 1]; return 'translate(' + f[0] + 'px,' + f[1] + 'px) rotate(' + f[2] + 'deg)'; }
    function topT(st) { return 'translateY(' + (STEP * st) + 'px)'; }
    function bodyS(st) { return 'scaleY(' + ((BASE - TOP - STEP * st) / (BASE - TOP)).toFixed(4) + ')'; }
    function dripS(st) { return 'scaleY(' + Math.min(1, (BASE - TOP - STEP * st) / 60).toFixed(3) + ')'; }

    var cur = null, anims = [], loop = [];
    function anim(e, kf, o) { if (o.delay) { o.delay = ts(o.delay); if (!o.fill) o.fill = 'backwards'; } o.duration = ts(o.duration); var a = e.animate(kf, o); anims.push(a); return a; }
    function stopAll() { anims.concat(loop).forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = []; loop = []; }
    function flicker(st, oc) {
      if (REDUCE || oc === 'lost') return;
      var nervous = oc === 'play' && st >= 6;
      loop.push(flame.animate([
        { transform: 'scale(1,1) rotate(0deg)' }, { transform: 'scale(.93,1.07) rotate(' + (nervous ? -9 : -3) + 'deg)', offset: .22 }, { transform: 'scale(1.05,.94) rotate(1deg)', offset: .45 },
        { transform: 'scale(.96,1.05) rotate(' + (nervous ? 10 : 3) + 'deg)', offset: .68 }, { transform: 'scale(1,1) rotate(0deg)' }], { duration: ts(nervous ? 620 : 1700), iterations: Infinity, easing: 'ease-in-out' }));
      if (!mini) loop.push(glow.animate([{ opacity: 1, transform: 'scale(1)' }, { opacity: .72, transform: 'scale(.95)' }, { opacity: 1, transform: 'scale(1)' }], { duration: ts(nervous ? 900 : 2600), iterations: Infinity, easing: 'ease-in-out' }));
    }
    function applyStatic(t) {
      var st = t.stage, oc = t.outcome, out = oc === 'lost';
      top.style.transform = topT(st); body.style.transform = bodyS(st); drips.style.transform = dripS(st);
      for (var k = 1; k <= MAXW; k++) pins[k - 1].style.transform = k <= st ? lying(k) : onCandle(k);
      puddle.style.transform = 'scale(' + (out ? 1 : st >= 4 ? (.55 + (st - 4) * .09).toFixed(2) : 0) + ')';
      flameOut.style.opacity = out ? '0' : '1'; flameOut.style.transform = oc === 'won' ? 'scale(1.2)' : st >= 6 ? 'scale(.88)' : '';
      glow.style.visibility = out ? 'hidden' : '';
      smoke.style.display = out ? '' : 'none'; smoke.style.opacity = '.55'; smoke.setAttribute('stroke-dasharray', '1 2'); smoke.style.strokeDashoffset = '0';
      rays.style.display = oc === 'won' ? '' : 'none';
      card.className = 'sb-card' + (mini ? ' mini' : '') + (oc === 'won' ? ' won' : out ? ' lost' : '');
      svg.setAttribute('aria-label', 'Šibenice: ' + st + ' z ' + MAXW + ' chyb');
    }
    function play(from, t) {
      var st = t.stage, oc = t.outcome, a = from.stage, n = st - a, gap = n > 2 ? 140 : 240, last = 0;
      if (n > 0) {
        var dur = 420 + (n - 1) * gap;
        anim(top, [{ transform: topT(a) }, { transform: topT(st) }], { duration: dur, easing: 'cubic-bezier(.4,0,.3,1)' });
        anim(body, [{ transform: bodyS(a) }, { transform: bodyS(st) }], { duration: dur, easing: 'cubic-bezier(.4,0,.3,1)' });
        anim(flameOut, [{ transform: 'scale(1,1) rotate(0deg)', opacity: 1 }, { transform: 'scale(1.3,.42) rotate(-14deg)', opacity: 1, offset: .25 }, { transform: 'scale(.82,1.25) rotate(8deg)', opacity: 1, offset: .55 }, { transform: flameOut.style.transform || 'scale(1,1) rotate(0deg)', opacity: 1 }], { duration: 560 });
        for (var k = a + 1; k <= st; k++) {
          var d = 90 + (k - a - 1) * gap, f = FALLEN[k - 1], y0 = TOP + STEP * k - 7;
          anim(pins[k - 1], [{ transform: onCandle(k) }, { transform: 'translate(' + (132 + (f[0] > 100 ? 8 : -2)) + 'px,' + (y0 - 5) + 'px) rotate(' + (f[0] > 100 ? 35 : -40) + 'deg)', offset: .18, easing: 'cubic-bezier(.5,0,1,.7)' },
            { transform: 'translate(' + f[0] + 'px,' + f[1] + 'px) rotate(' + (f[0] > 100 ? 180 + f[2] : -180 + f[2]) + 'deg)', offset: .68, easing: 'ease-out' },
            { transform: 'translate(' + f[0] + 'px,' + (f[1] - 9) + 'px) rotate(' + (f[0] > 100 ? 270 : -270) + 'deg)', offset: .82, easing: 'ease-in' },
            { transform: 'translate(' + f[0] + 'px,' + f[1] + 'px) rotate(' + (f[0] > 100 ? 360 + f[2] : -360 + f[2]) + 'deg)' }], { duration: 640, delay: d });
          last = d;
        }
      }
      if (oc === 'lost' && from.outcome !== 'lost') {
        var w = n > 0 ? last + 480 : 100;
        anim(flameOut, [{ transform: 'scale(1,1)', opacity: 1 }, { transform: 'scale(1.35,.35) rotate(-16deg)', opacity: 1, offset: .4 }, { transform: 'scale(.6,1.2) rotate(8deg)', opacity: .9, offset: .65 }, { transform: 'scale(.1,.1)', opacity: 0 }], { duration: 520, delay: w, fill: 'both' });
        anim(smoke, [{ strokeDashoffset: 1.1, opacity: .9, transform: 'translateY(0)' }, { strokeDashoffset: 0, opacity: .9, transform: 'translateY(-2px)', offset: .55 }, { strokeDashoffset: 0, opacity: .55, transform: 'translateY(0)' }], { duration: 1500, delay: w + 400 });
        anim(puddle, [{ transform: 'scale(.5)' }, { transform: 'scale(1)' }], { duration: 600, delay: n > 0 ? last : 1, easing: 'ease-out' });
      }
      if (oc === 'won' && from.outcome !== 'won') {
        anim(flameOut, [{ transform: 'scale(1)' }, { transform: 'scale(1.75,1.9)', offset: .4 }, { transform: 'scale(1.05)', offset: .7 }, { transform: 'scale(1.2)' }], { duration: 760, delay: 60, easing: 'ease-out' });
        rayList.forEach(function (r, ix) {
          r.setAttribute('stroke-dasharray', '1 2');
          anim(r, [{ strokeDashoffset: 1.1 }, { strokeDashoffset: 0 }], { duration: 260, delay: 280 + ix * 45, easing: 'ease-out' });
        });
      }
    }

    var api = {
      el: card,
      get cur() { return cur; },
      set: function (stage, outcome, animate) {
        stage = Math.max(0, Math.min(MAXW, stage | 0)); outcome = outcome || 'play';
        if (cur && cur.stage === stage && cur.outcome === outcome) return;
        var prev = cur; cur = { stage: stage, outcome: outcome };
        stopAll(); applyStatic(cur);
        if (prev && animate !== false && !REDUCE && stage >= prev.stage) play(prev, cur);
        flicker(stage, outcome);
      },
      destroy: function () { stopAll(); var i = TH.scenes.indexOf(api); if (i >= 0) TH.scenes.splice(i, 1); }
    };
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
    '.sb-card{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:100px;height:120px;box-sizing:border-box;background:#33232A;border-radius:18px;box-shadow:inset 0 -5px 0 #1B1115,0 14px 24px -18px rgba(43,30,34,.7);overflow:hidden;transition:box-shadow .5s,filter .5s}',
    '.sb-card.mini{position:relative;left:auto;top:auto;transform:none;border-radius:8px;box-shadow:inset 0 -2px 0 #1B1115;width:100%;height:100%}',
    '.sb-card.mini>svg{overflow:hidden!important}',
    '.sb-card>svg{overflow:hidden!important}',
    '.sb-card.won{box-shadow:inset 0 -5px 0 #1B1115,0 0 0 3px #4E8F6B,0 14px 24px -18px rgba(43,30,34,.7)}',
    '.sb-card.mini.won{box-shadow:0 0 0 2px #4E8F6B}',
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
    '.sb-kb.nk .sb-kr{display:none}.sb-kb.nk{min-height:54px;justify-content:center}.sb-kb.nk.off{visibility:hidden}.kbd .sb-kb.nk{display:none!important}',
    '@media (orientation:portrait){.kbd .sb-root[data-mode=tight]{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto;grid-template-areas:"scene" "word"}.kbd .sb-root[data-mode=tight] .sb-strip,.kbd .sb-root[data-mode=tight] .sb-bottom{display:none!important}.kbd .sb-root[data-mode=tight] .sb-word{padding-bottom:8px}}',
    '.sb-panel{background:#fff;border:1px solid var(--line);border-radius:18px;padding:12px 14px;text-align:center;box-sizing:border-box}',
    '.sb-panel .t{font:600 18px/1.2 var(--serif)}.sb-panel .s{font-size:13px;color:var(--muted);line-height:1.4;margin-top:4px}',
    '.sb-panel .h-btn{margin-top:10px;min-height:44px;width:100%}',
    '.sb-wait .ic{font-size:26px;display:inline-block;transform-origin:20% 90%;animation:sbPen 1.6s ease-in-out infinite}.sb-wait .dd{display:inline-flex;gap:5px;margin-left:8px;vertical-align:middle}.sb-wait .dd i{width:7px;height:7px;border-radius:50%;background:var(--rose);animation:sbDd 1.2s ease-in-out infinite}.sb-wait .dd i:nth-child(2){animation-delay:.18s}.sb-wait .dd i:nth-child(3){animation-delay:.36s}',
    '@keyframes sbPen{0%,100%{transform:rotate(-10deg) translate(0,0)}25%{transform:rotate(6deg) translate(5px,2px)}50%{transform:rotate(-6deg) translate(10px,-1px)}75%{transform:rotate(8deg) translate(15px,2px)}}',
    '@keyframes sbDd{0%,70%,100%{transform:translateY(0);opacity:.35}35%{transform:translateY(-5px);opacity:1}}',
    '.sb-setup.short .sb-st-s,.sb-setup.short .sb-steps{display:none}.sb-setup.short .sb-st-t{font-size:18px}.sb-setup.short .in{gap:7px}.sb-setup.short .sb-ban{font-size:12px;padding:6px 10px}.sb-setup.short .sb-inp{height:44px}.sb-setup.short .sb-inp:not(.h){font-size:17px;letter-spacing:.02em}.sb-setup.short .sb-prev{min-height:0;padding:7px 8px;gap:3px}',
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
    id: 'sibenice', name: 'Šibenice', icon: '🕯️',
    blurb: 'Vymysli slovo pro toho druhého a hádejte po písmenkách.',
    rules: 'Každý vymyslí tajné slovo nebo frázi pro toho druhého. Pak každý hádá to druhé po písmenkách.\nHádáš základní písmena (E odhalí i É a Ě). Osm chyb a svíčka dohoří.\nVyhrává ten, kdo uhodl s méně chybami; uhodnuto poráží neuhodnuto. Hrajete každý sám, kdykoli.',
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
      /* písmena jdou z klávesnice telefonu; rychlá písmena po sobě počkají, až se zapíše to předchozí */
      var TK = window.TukKb || null, kbOn = false, kq = [], kBusy = false;
      var kh = { key: function (c) { var L = c.toUpperCase(); if (!/^[A-Z]$/.test(L) || kq.indexOf(L) >= 0) return; if (kq.length < 4) kq.push(L); kNext(); }, back: function () {}, enter: function () {} };
      function kNext() { if (kBusy || !kq.length || destroyed) return; kBusy = true; Promise.resolve(press(kq[0])).then(null, function () {}).then(function () { kq.shift(); kBusy = false; kNext(); }); }
      if (TK) { kbEl.classList.add('nk'); kbEl.appendChild(TK.pill('Klepni a hádej písmeno')); }
      function kbWant(y) { if (!TK || y === kbOn) return; kbOn = y; if (y) TK.want(kh); else { kq.length = 0; TK.off(kh); } }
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
        return api.commit(function (s, vw) {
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
        if (e.key && e.key.length === 1) { var b = baseOf(e.key); if (b && keys[b]) { if (TK) kh.key(b); else press(b); } }
      }
      document.addEventListener('keydown', onKey);

      /* ----- zadání slova ----- */
      var setupBuilt = false, sp = {};
      function buildSetup(m) {
        setupBuilt = true; setupEl.textContent = '';
        var o = m.o, ptiles = makeTiles(ui), committing = false, sureAt = 0, sureT = 0;
        var inp = el('input', { class: 'sb-inp', type: 'text', maxlength: String(MAXLEN), placeholder: 'tajné slovo nebo fráze', autocomplete: 'off', autocapitalize: 'characters', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'next', 'aria-label': 'Tajné slovo' });
        var hin = el('input', { class: 'sb-inp h', type: 'text', maxlength: String(MAXHINT), placeholder: 'nápověda (nepovinná), např. jídlo', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Nápověda' });
        var cnt = el('div', { class: 'c' }), warn = el('div', { class: 'sb-warn', style: 'display:none' }), prev = el('div', { class: 'sb-prev' }, [el('div', { class: 'c', text: 'Takhle to uvidí ' + v.names[o] + ':' }), ptiles.el, cnt]);
        var btn = el('button', { class: 'h-btn', type: 'button', text: 'Zadat slovo' }), idea = el('button', { class: 'h-chip', type: 'button', text: '🎲 Nápad' });
        var children = [el('div', { class: 'sb-st-t', text: 'Vymysli slovo pro ' + GEN[o] }), el('div', { class: 'sb-st-s', text: v.names[o] + ' ho bude hádat po písmenkách. 2–24 znaků, písmena a mezery.' })];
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
          if (n.letters >= 2 && (n.letters < 4 || dist < 4)) { warn.style.display = ''; warn.textContent = 'Docela krátké — ' + v.names[o] + ' to uhodne rychle.'; } else warn.style.display = 'none';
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
          ban.textContent = has ? v.names[o] + ' už pro tebe slovo ' + (o === 'teri' ? 'vymyslela' : 'vymyslel') + '. Zadej to své a můžeš rovnou hádat.' : v.names[o] + ' své slovo ještě ' + (o === 'teri' ? 'nenapsala' : 'nenapsal') + ' — nevadí. Zadej to své; až bude i to ' + GEN[o] + ' hotové, začnete hádat.';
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
          setMeta('w:' + m.wMe + '|' + v.state.h[m.me], function () { metaEl.appendChild(document.createTextNode('Tvoje slovo pro ' + GEN[o] + (v.state.h[m.me] ? ' · nápověda: ' + v.state.h[m.me] : ''))); });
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
        kbEl.classList.toggle('off', !(v.myTurn && !v.done)); kbWant(showKb && v.myTurn && !v.done && !showSum);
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
            setPanel(ttl, sub, v.done ? 'Porovnat obě svíčky' : null, function () { showSum = true; paintAll(); });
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
          destroyed = true; kbWant(false); document.removeEventListener('keydown', onKey);
          if (ro) ro.disconnect(); window.removeEventListener('resize', relayout);
          if (window.visualViewport) { window.visualViewport.removeEventListener('resize', vvAdjust); window.visualViewport.removeEventListener('scroll', vvAdjust); }
          scenes.concat(sumScenes).forEach(function (sc) { sc.destroy(); }); if (rl) cancelAnimationFrame(rl); if (vvRaf) cancelAnimationFrame(vvRaf);
        }
      };
    }
  });
})();
