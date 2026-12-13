/* Šipky (201) — hra pro TukGames (viz hry/SPEC.md) */
(function () {
  'use strict';
  var NS = 'http://www.w3.org/2000/svg';
  var ORDER = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5];
  /* poloměry normalizované na vnější okraj double (=1); skutečné rozměry terče v mm / 170 */
  var R = { bull: 6.35 / 170, ob: 15.9 / 170, ti: 99 / 170, to: 107 / 170, di: 162 / 170 };
  var START = 201, CAP_TURNS = 15, KEEP = 6;
  var DARK = '#2F2226', CREAM = '#F1E3CF', ROSE = '#BE4668', GREEN = '#4E8F6B', GOLD = '#E8B23A';
  var VB = 1.25;            /* viewBox terče: -VB..VB */
  var DART_LEN = 0.34;      /* délka zapíchnuté šipky v jednotkách terče */
  var STUCK_ROT = 12;
  var NEUTRAL = 2.6;        /* neutrální rychlost švihu v „výškách plochy" za sekundu */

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
    sv('circle', { cx: 0, cy: 0, r: 1.235, fill: '#2B1E22' }, svg);
    var i, a1, a2, dark;
    for (i = 0; i < 20; i++) {
      a1 = i * 18 - 9; a2 = a1 + 18; dark = i % 2 === 0;
      sv('path', { d: sector(R.ob, R.ti, a1, a2), fill: dark ? DARK : CREAM }, svg);
      sv('path', { d: sector(R.to, R.di, a1, a2), fill: dark ? DARK : CREAM }, svg);
      sv('path', { d: sector(R.ti, R.to, a1, a2), fill: dark ? ROSE : GREEN }, svg);
      sv('path', { d: sector(R.di, 1, a1, a2), fill: dark ? ROSE : GREEN }, svg);
    }
    sv('circle', { cx: 0, cy: 0, r: R.ob, fill: GREEN }, svg);
    sv('circle', { cx: 0, cy: 0, r: R.bull, fill: ROSE }, svg);
    [R.bull, R.ob, R.ti, R.to, R.di, 1].forEach(function (r) { sv('circle', { cx: 0, cy: 0, r: r, fill: 'none', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 0.005 }, svg); });
    for (i = 0; i < 20; i++) { var p = pol(R.ob, i * 18 - 9), q = pol(1, i * 18 - 9); sv('line', { x1: p[0], y1: p[1], x2: q[0], y2: q[1], stroke: 'rgba(255,255,255,.3)', 'stroke-width': 0.005 }, svg); }
    for (i = 0; i < 20; i++) {
      var c = pol(1.118, i * 18), t = sv('text', { x: c[0], y: c[1] + 0.045, 'text-anchor': 'middle', 'font-size': 0.13, 'font-weight': 700, 'font-family': 'Inter,system-ui,sans-serif', fill: CREAM }, svg);
      t.textContent = ORDER[i];
    }
  }
  /* šipka: špička v (0,0), tělo dolů, délka 100 jednotek */
  function dartInner(color, parent) {
    sv('line', { x1: 0, y1: 0, x2: 0, y2: 17, stroke: '#CFC8C2', 'stroke-width': 3, 'stroke-linecap': 'round' }, parent);
    sv('rect', { x: -5.5, y: 16, width: 11, height: 31, rx: 3, fill: '#A9A29C', stroke: '#6E595F', 'stroke-width': 1.2 }, parent);
    sv('line', { x1: -5, y1: 24, x2: 5, y2: 24, stroke: '#6E595F', 'stroke-width': 1 }, parent);
    sv('line', { x1: -5, y1: 31, x2: 5, y2: 31, stroke: '#6E595F', 'stroke-width': 1 }, parent);
    sv('line', { x1: -5, y1: 38, x2: 5, y2: 38, stroke: '#6E595F', 'stroke-width': 1 }, parent);
    sv('rect', { x: -2, y: 46, width: 4, height: 15, fill: '#2B1E22' }, parent);
    sv('path', { d: 'M0 57 L-17 100 L0 91 L17 100 Z', fill: color, stroke: '#fff', 'stroke-width': 1.6, 'stroke-linejoin': 'round' }, parent);
  }
  function dartHTML(color, h) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('viewBox', '-20 0 40 100'); s.setAttribute('width', h * 0.4); s.setAttribute('height', h);
    s.style.display = 'block'; s.style.overflow = 'visible';
    dartInner(color, s);
    return s;
  }
  function chipStyle(h) {
    if (!h) return { bg: '#fff', fg: '#9B868B', bd: '#EFE2DC' };
    if (h.k === 'miss') return { bg: '#F3ECE8', fg: '#6E595F', bd: '#E3D3CB' };
    if (h.k === 'T') return { bg: GOLD, fg: '#2B1E22', bd: GOLD };
    if (h.k === 'D') return { bg: '#8F2F4C', fg: '#fff', bd: '#8F2F4C' };
    if (h.k === 'bull' || h.k === 'ob') return { bg: GREEN, fg: '#fff', bd: GREEN };
    return { bg: '#2B1E22', fg: '#fff', bd: '#2B1E22' };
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
      var live = null, flying = false, committing = false, commitFailed = false, replaying = false, repToken = 0;
      var rendN = -1, ov = {}, drag = null, frozen = null, noScatter = false, lastInfo = null, shownDarts = [], shownBust = false, stampEl = null;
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
      var root = el('div', { style: 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;font-family:Inter,system-ui,sans-serif;color:#2B1E22;overflow:hidden' });
      stage.appendChild(root);

      /* scoreboard */
      var scoreEl = el('div', { style: 'position:absolute;display:grid;gap:6px;box-sizing:border-box', 'data-sipky': 'score' });
      var cards = {};
      ['teri', 'miki'].forEach(function (r) {
        var name = el('div', { style: 'font-size:.86em;font-weight:700;letter-spacing:.01em;color:' + color(r), text: v.names[r] });
        var num = el('div', { style: 'font-family:var(--serif),Fraunces,serif;font-weight:600;line-height:1;font-variant-numeric:tabular-nums;margin:.1em 0 .05em' });
        var sub = el('div', { style: 'font-size:.78em;color:#6E595F;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:100%' });
        var box = el('div', { style: 'box-sizing:border-box;border-radius:14px;border:2px solid #EFE2DC;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:.3em .2em;min-width:0;transition:border-color .25s,background .25s,box-shadow .25s', 'data-sipky-card': r }, [name, num, sub]);
        cards[r] = { box: box, name: name, num: num, sub: sub, val: undefined, shown: undefined, raf: 0 };
      });
      var midName = el('div', { style: 'font-size:.78em;font-weight:600;color:#6E595F;text-align:center;white-space:nowrap;margin-bottom:.35em', 'data-sipky': 'round' });
      var chipRow = el('div', { style: 'display:flex;gap:.35em;justify-content:center' });
      var chips = [];
      for (var ci = 0; ci < 3; ci++) {
        var cv = el('div', { style: 'font-weight:700;font-size:1.15em;line-height:1.05' });
        var cs = el('div', { style: 'font-size:.66em;font-weight:600;line-height:1.1;min-height:1.1em;opacity:.85' });
        var cb = el('div', { style: 'box-sizing:border-box;width:3.2em;height:3em;border-radius:11px;border:1.5px solid #EFE2DC;background:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;transition:background .2s', 'data-sipky-chip': ci }, [cv, cs]);
        chips.push({ box: cb, val: cv, sub: cs }); chipRow.appendChild(cb);
      }
      var mid = el('div', { style: 'display:flex;flex-direction:column;align-items:center;justify-content:center;min-width:0' }, [midName, chipRow]);
      scoreEl.appendChild(cards.teri.box); scoreEl.appendChild(mid); scoreEl.appendChild(cards.miki.box);
      root.appendChild(scoreEl);

      /* terč */
      var boardWrap = el('div', { style: 'position:absolute;border-radius:50%;box-shadow:0 18px 34px -18px rgba(43,30,34,.7)', 'data-sipky': 'board' });
      var svgEl = sv('svg', { viewBox: -VB + ' ' + -VB + ' ' + 2 * VB + ' ' + 2 * VB, width: '100%', height: '100%' });
      svgEl.style.display = 'block'; svgEl.style.overflow = 'visible';
      buildBoard(svgEl);
      var fxG = sv('g', null, svgEl), dartsG = sv('g', null, svgEl), aimG = sv('g', { style: 'pointer-events:none' }, svgEl);
      /* křížek */
      sv('circle', { r: 0.085, fill: 'none', stroke: '#2B1E22', 'stroke-width': 0.04 }, aimG);
      sv('circle', { r: 0.085, fill: 'none', stroke: GOLD, 'stroke-width': 0.022 }, aimG);
      [[-0.14, 0, -0.04, 0], [0.04, 0, 0.14, 0], [0, -0.14, 0, -0.04], [0, 0.04, 0, 0.14]].forEach(function (l) {
        sv('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: '#2B1E22', 'stroke-width': 0.04, 'stroke-linecap': 'round' }, aimG);
        sv('line', { x1: l[0], y1: l[1], x2: l[2], y2: l[3], stroke: GOLD, 'stroke-width': 0.022, 'stroke-linecap': 'round' }, aimG);
      });
      sv('circle', { r: 0.012, fill: '#fff' }, aimG);
      aimG.style.opacity = '0';
      boardWrap.appendChild(svgEl); root.appendChild(boardWrap);

      /* zóna hodu */
      var zone = el('div', { style: 'position:absolute;box-sizing:border-box;border-radius:20px;border:1.5px dashed #E3D3CB;background:rgba(255,255,255,.7);touch-action:none;overflow:visible', 'data-sipky': 'zone' });
      var hint = el('div', { style: 'position:absolute;left:0;top:0;bottom:0;display:flex;align-items:center;justify-content:center;text-align:center;font-size:.8em;color:#6E595F;line-height:1.35;pointer-events:none;padding:0 .8em;box-sizing:border-box' });
      var hand = el('div', { style: 'position:absolute;left:0;top:0;transform-origin:50% 0;will-change:transform;pointer-events:none', 'data-sipky': 'hand' });
      var btn = el('button', { type: 'button', 'data-sipky': 'throw', style: 'all:unset;box-sizing:border-box;position:absolute;display:flex;align-items:center;justify-content:center;border-radius:16px;background:#BE4668;color:#fff;font-weight:700;font-size:1.1em;cursor:pointer;min-width:6.4em;min-height:48px;box-shadow:0 8px 16px -10px #8F2F4C;-webkit-tap-highlight-color:transparent;touch-action:manipulation', text: 'Hodit' });
      var retry = el('button', { type: 'button', 'data-sipky': 'retry', style: 'all:unset;box-sizing:border-box;position:absolute;display:none;align-items:center;justify-content:center;border-radius:16px;background:#2B1E22;color:#fff;font-weight:700;font-size:1em;cursor:pointer;min-width:8em;min-height:48px;padding:0 1em;touch-action:manipulation', text: 'Odeslat tah' });
      zone.appendChild(hint); zone.appendChild(hand); zone.appendChild(btn); zone.appendChild(retry);
      root.appendChild(zone);

      /* efekty nad vším */
      var fx = el('div', { style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden' });
      root.appendChild(fx);

      /* ---------- rozložení ---------- */
      function layout() {
        W = stage.clientWidth; H = stage.clientHeight;
        if (!W || !H) return;
        land = W / H > 1.3;
        k = clamp(land ? Math.min(W / 640, H / 420) : W / 390, 0.9, 1.5);
        u = 13 * k; root.style.fontSize = u + 'px';
        var sx, sy, sw, sh, zx, zy, zw, zh, gridCols, gridAreas;
        if (!land) {
          sh = 5.5 * u; zh = clamp(H * 0.17, 76, 128);
          bs = clamp(Math.min(W - 10, H - sh - zh - 14), 180, 680);
          var total = sh + bs + zh + 12, top = Math.max(2, (H - total) / 2);
          sx = 8; sw = W - 16; sy = top;
          bsX = (W - bs) / 2; bsY = sy + sh + 4;
          zx = 8; zw = W - 16; zy = bsY + bs + 6; zh = Math.min(zh, H - zy - 2);
          gridCols = '1fr 1.4fr 1fr'; gridAreas = '"t m x"';
        } else {
          bs = clamp(Math.min(H - 8, W * 0.62), 180, 700);
          bsX = 6; bsY = (H - bs) / 2;
          sx = bsX + bs + 12; sw = W - sx - 8; sy = Math.max(4, bsY);
          sh = 10.8 * u;
          zx = sx; zw = sw; zy = sy + sh + 8; zh = Math.max(90, Math.min(200, H - zy - 6));
          gridCols = '1fr 1fr'; gridAreas = '"t x" "m m"';
        }
        scoreEl.style.cssText += ';left:' + sx + 'px;top:' + sy + 'px;width:' + sw + 'px;height:' + sh + 'px;grid-template-columns:' + gridCols + ';grid-template-areas:' + gridAreas + ';' + (land ? 'grid-template-rows:6em auto' : '');
        cards.teri.box.style.gridArea = 't'; cards.miki.box.style.gridArea = 'x'; mid.style.gridArea = 'm';
        var numPx = clamp(Math.min((sw / (land ? 2 : 3.4)) * 0.4, 2.7 * u), 24, 48);
        cards.teri.num.style.fontSize = cards.miki.num.style.fontSize = numPx + 'px';
        boardWrap.style.cssText += ';left:' + bsX + 'px;top:' + bsY + 'px;width:' + bs + 'px;height:' + bs + 'px';
        zone.style.left = zx + 'px'; zone.style.top = zy + 'px'; zone.style.width = zw + 'px'; zone.style.height = zh + 'px';
        handH = clamp(zh - 10, 44, 86);
        hand.textContent = ''; hand.appendChild(dartHTML(color(v.me), handH));
        hand.style.left = -(handH * 0.4 / 2) + 'px';
        var btnW = Math.max(6.4 * u, 96);
        btn.style.right = '10px'; btn.style.top = (zh - 48) / 2 + 'px'; btn.style.height = '48px';
        retry.style.right = '10px'; retry.style.top = (zh - 48) / 2 + 'px';
        var homeX = land ? zw * 0.3 : zw * 0.34;
        homeTip = { x: zx + homeX, y: zy + 5 };
        hint.style.right = (btnW + 20) + 'px'; hint.style.left = (homeX + handH * 0.2 + 6) + 'px'; hint.style.padding = '0';
        placeHand(0, 0, 0);
        updateZone(); renderScore();
        /* přeskládat zapíchnuté šipky podle nové velikosti (jsou v jednotkách terče, takže se jen přizpůsobí samy) */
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
        try { c.num.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); } catch (e) {}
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
          var active = !v.done && v.turn === r;
          c.box.style.borderColor = active ? color(r) : '#EFE2DC';
          c.box.style.background = active ? ui.light(r) : '#fff';
          c.box.style.boxShadow = active ? '0 6px 14px -10px ' + color(r) : 'none';
          var ls = (replaying && ov[r] !== undefined) ? '' : lastScore(r); c.sub.textContent = ls || (r === s.f ? 'začíná' : '');
          c.sub.style.color = ls === 'přehozeno' ? ROSE : '#6E595F';
        });
        if (shownBust) { midName.textContent = 'přehozeno'; midName.style.color = ROSE; midName.style.fontSize = '.95em'; midName.style.fontWeight = '800'; }
        else {
          midName.style.color = '#6E595F'; midName.style.fontSize = '.78em'; midName.style.fontWeight = '600';
          midName.textContent = v.done ? 'konec hry' : 'kolo ' + turnNo(v.turn === 'both' ? v.me : v.turn) + ' / ' + CAP_TURNS;
        }
        for (var i = 0; i < 3; i++) {
          var d = shownDarts[i], ch = chips[i];
          if (d) { var h = hit(d[0], d[1]), st = chipStyle(h); ch.val.textContent = h.s; ch.sub.textContent = h.k === 'S' ? '' : h.l; ch.box.style.background = st.bg; ch.box.style.borderColor = st.bd; ch.val.style.color = st.fg; ch.sub.style.color = st.fg; }
          else { ch.val.textContent = '·'; ch.sub.textContent = ''; ch.box.style.background = '#fff'; ch.box.style.borderColor = '#EFE2DC'; ch.val.style.color = '#C9B8B0'; }
        }
      }
      function setShown(arr, bust) { shownDarts = arr.slice(0, 3); shownBust = !!bust; renderScore(); }

      /* ---------- zóna / stavy ---------- */
      function ended() { return !!live && turnResult(live.darts, startRem()).ended; }
      function canThrow() { return !!live && v.myTurn && !v.done && !replaying && !flying && !committing && !commitFailed && !ended() && W > 0; }
      function updateZone() {
        var can = canThrow(), other = v.other, fem = other === 'teri';
        hand.style.display = can ? 'block' : 'none';
        btn.style.display = can ? 'flex' : 'none';
        retry.style.display = (live && v.myTurn && !v.done && commitFailed && !committing) ? 'flex' : 'none';
        var t = '';
        if (v.done) t = 'Hra skončila.';
        else if (replaying) t = v.names[other] + ' hodil' + (fem ? 'a' : '') + '… (ťukni = přeskočit)';
        else if (!v.myTurn) t = 'Hraje ' + v.names[other] + '. Teď nejde házet.';
        else if (committing || ended()) t = 'Odesílám tah…';
        else if (commitFailed) t = 'Tah se neodeslal. Zkus to znovu.';
        else if (can) t = 'Švihni šipkou nahoru ↑\nnebo ťukni na Hodit';
        hint.textContent = t; hint.style.whiteSpace = 'pre-line';
        zone.style.opacity = (v.myTurn && !v.done) || replaying ? '1' : '.6';
        zone.style.borderColor = can ? color(v.me) : '#E3D3CB';
      }

      /* ---------- šipky na terči ---------- */
      function stickDart(d, col, animate) {
        var g = sv('g', { transform: 'translate(' + d[0] + ' ' + d[1] + ') rotate(' + STUCK_ROT + ') scale(' + (DART_LEN / 100) + ')' }, dartsG);
        var inner = sv('g', { style: 'transform-origin:0 0' }, g);
        dartInner(col, inner);
        if (animate) { try { inner.animate([{ transform: 'scale(1.5)' }, { transform: 'scale(.95)', offset: 0.55 }, { transform: 'scale(1)' }], { duration: 200, easing: 'ease-out' }); } catch (e) {} }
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
      function impact(x, y) {
        var c = sv('circle', { cx: x, cy: y, r: 0.06, fill: 'none', stroke: '#fff', 'stroke-width': 0.02, style: 'transform-box:fill-box;transform-origin:center' }, fxG);
        try { var a = c.animate([{ transform: 'scale(.4)', opacity: 0.9 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 420, easing: 'ease-out' }); a.onfinish = function () { if (c.parentNode) c.parentNode.removeChild(c); }; } catch (e) { c.remove(); }
      }
      function popup(h, x, y, extra) {
        var st = chipStyle(h), p = toStage(x, y);
        var big = h.s >= 50;
        var txt = h.s === 0 ? 'mimo' : (h.k === 'S' ? String(h.s) : (h.k === 'ob' ? '25' : h.l + ' · ' + h.s));
        var e = el('div', { style: 'position:absolute;left:0;top:0;white-space:nowrap;font-weight:800;border-radius:14px;border:2px solid rgba(255,255,255,.9);box-shadow:0 8px 18px -8px rgba(43,30,34,.6);padding:.2em .65em;font-size:' + (big ? 1.5 : 1.2) + 'em;background:' + st.bg + ';color:' + st.fg, text: txt + (extra ? ' · ' + extra : '') });
        fx.appendChild(e);
        var w = e.offsetWidth;
        var px = clamp(p.x, w / 2 + 4, W - w / 2 - 4), py = Math.max(p.y - 0.3 * bs / 2.5, 26);
        var base = 'translate(' + (px - w / 2) + 'px,' + py + 'px)';
        try {
          var a = e.animate([{ transform: base + ' translateY(10px) scale(.6)', opacity: 0 }, { transform: base + ' translateY(-8px) scale(1.12)', opacity: 1, offset: 0.2 }, { transform: base + ' translateY(-18px) scale(1)', opacity: 1, offset: 0.7 }, { transform: base + ' translateY(-30px) scale(1)', opacity: 0 }], { duration: 1250, easing: 'ease-out' });
          a.onfinish = function () { if (e.parentNode) e.parentNode.removeChild(e); };
        } catch (er) { e.remove(); }
      }
      function stamp(text, col) {
        if (stampEl && stampEl.parentNode) stampEl.parentNode.removeChild(stampEl);
        var e = el('div', { style: 'position:absolute;left:' + (bsX + bs / 2) + 'px;top:' + (bsY + bs / 2) + 'px;white-space:nowrap;font-family:var(--serif),Fraunces,serif;font-weight:700;font-size:' + clamp(bs * 0.11, 22, 52) + 'px;color:' + col + ';background:rgba(251,245,240,.94);border:4px solid ' + col + ';border-radius:16px;padding:.1em .5em;box-shadow:0 14px 28px -12px rgba(43,30,34,.7)', text: text });
        e.style.transform = 'translate(-50%,-50%) rotate(-8deg)';
        fx.appendChild(e); stampEl = e;
        try { e.animate([{ transform: 'translate(-50%,-50%) rotate(-8deg) scale(2.2)', opacity: 0 }, { transform: 'translate(-50%,-50%) rotate(-8deg) scale(.92)', opacity: 1, offset: 0.35 }, { transform: 'translate(-50%,-50%) rotate(-8deg) scale(1)' }], { duration: 380, easing: 'ease-out' }); } catch (er) {}
        later(function () { try { var a = e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, fill: 'forwards' }); a.onfinish = function () { if (e.parentNode) e.parentNode.removeChild(e); if (stampEl === e) stampEl = null; }; } catch (er) { e.remove(); } }, 1900);
        return e;
      }
      function thud() {
        try { boardWrap.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(1.5px,-2.5px)' }, { transform: 'translate(-1px,1px)' }, { transform: 'translate(0,0)' }], { duration: 170 }); } catch (e) {}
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
        return {
          x: 0.62 * Math.sin(0.62 * t + PH[0]) + 0.2 * Math.sin(1.15 * t + PH[1]),
          y: 0.62 * Math.sin(0.81 * t + PH[2]) + 0.2 * Math.sin(1.05 * t + PH[3])
        };
      }
      function frame(now) {
        raf = 0; if (dead) return;
        var a = frozen || aimAt((now - T0) / 1000);
        aim.x = a.x; aim.y = a.y;
        var vis = canThrow();
        aimG.setAttribute('transform', 'translate(' + a.x + ' ' + a.y + ')');
        aimG.style.opacity = vis ? '1' : '0';
        if (live && v.myTurn && !v.done && document.visibilityState === 'visible') raf = requestAnimationFrame(frame);
      }
      function ensureLoop() { if (!raf && !dead) raf = requestAnimationFrame(frame); }

      /* ---------- hod ---------- */
      function persist() { lsSet(curKey(), JSON.stringify({ n: v.state.n, d: live.darts })); }
      function doThrow(info) {
        if (!canThrow()) return;
        var a = { x: aim.x, y: aim.y }, sc = noScatter ? 0 : 0.012;
        var x = a.x + info.ox + gauss() * sc, y = a.y + info.oy + gauss() * sc, r = Math.sqrt(x * x + y * y);
        if (r > 1.2) { x *= 1.2 / r; y *= 1.2 / r; }
        var d = [r3(x), r3(y), 0], h = hit(d[0], d[1]); d[2] = h.s;
        lastInfo = { aim: a, ox: info.ox, oy: info.oy, e: info.e, x: d[0], y: d[1], s: d[2], via: info.via, ratio: info.ratio, speed: info.speed };
        live.darts.push(d); persist();
        flying = true; updateZone();
        var P0 = info.P0 || handTipStage(), rot0 = info.rot || 0;
        hand.style.display = 'none';
        flyDart(P0, rot0, d, color(v.me), function () { landed(d, h, info); });
      }
      function landed(d, h, info) {
        flying = false;
        var tr = turnResult(live.darts, startRem());
        var extra = info && info.e < -1.3 ? 'slabě' : (info && info.e > 1.3 ? 'silně' : '');
        landFx(d, h, v.me, true, extra);
        ov[v.me] = tr.bust ? startRem() : tr.rem;
        setShown(live.darts, tr.bust);
        if (tr.bust) { stamp('přehozeno', ROSE); api.haptic(40); try { cards[v.me].box.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(0)' }], { duration: 360 }); } catch (e) {} }
        else if (tr.zero) stamp('Dohráno!', GREEN);
        updateZone();
        if (tr.ended) later(commitTurn, tr.bust ? 1900 : (tr.zero ? 1500 : 1100));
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
              if (isBustDart) stamp('přehozeno', ROSE);
              else if (i === n - 1 && v.done && v.winner === w) stamp('Dohráno!', GREEN);
            });
          }, 500 + i * 1000);
        });
        laterRep(function () { if (tok === repToken) finishReplay(keep, false); }, 500 + n * 1000 + (t.b ? 1800 : 1300));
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
        if (tr.bust) stamp('přehozeno', ROSE);
        updateZone(); showHand(false); ensureLoop();
        if (tr.ended) later(commitTurn, 600);
      }
      function sync() {
        if (!W) return;
        var s = v.state, t = lastTurn();
        if (replaying) { updateZone(); renderScore(); return; }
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
        ov = live && v.myTurn ? ov : {};
        renderScore(); updateZone(); ensureLoop();
      }

      /* ---------- gesto ---------- */
      function localXY(e) { var r = stage.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
      zone.addEventListener('pointerdown', function (e) {
        if (!canThrow()) {
          if (!v.done && !replaying && !v.myTurn) api.toast('Teď hraje ' + v.names[v.other] + '.');
          return;
        }
        if (e.target === btn || e.target === retry || drag) return;
        e.preventDefault();
        try { zone.setPointerCapture(e.pointerId); } catch (er) {}
        var p = localXY(e);
        drag = { id: e.pointerId, x0: p.x, y0: p.y, x: p.x, y: p.y, pts: [{ t: performance.now(), x: p.x, y: p.y }] };
      });
      zone.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var p = localXY(e); drag.x = p.x; drag.y = p.y;
        var now = performance.now(); drag.pts.push({ t: now, x: p.x, y: p.y }); if (drag.pts.length > 24) drag.pts.shift();
        var dx = p.x - drag.x0, dy = p.y - drag.y0;
        placeHand(dx, dy, clamp(dx / Math.max(40, -dy) * 28, -25, 25));
      });
      function endDrag(e, cancelled) {
        if (!drag || e.pointerId !== drag.id) return;
        var d = drag; drag = null;
        try { zone.releasePointerCapture(e.pointerId); } catch (er) {}
        var p = localXY(e); if (!cancelled && isFinite(p.x)) { d.x = p.x; d.y = p.y; }
        var up = d.y0 - d.y, dx = d.x - d.x0, now = performance.now();
        if (cancelled || up < 28 * k) { springBack(); if (!cancelled && up < 28 * k && Math.abs(dx) + Math.abs(up) > 6) api.toast('Švihni rychle nahoru.'); return; }
        var first = d.pts[0];
        for (var i = d.pts.length - 1; i >= 0; i--) { first = d.pts[i]; if (now - d.pts[i].t >= 110) break; }
        var dt = Math.max(30, now - first.t), speed = (first.y - d.y) / dt * 1000;  /* px/s nahoru */
        var sH = speed / H, ee = sH - NEUTRAL;
        var oy = -(ee < 0 ? -1 : 1) * Math.max(0, Math.abs(ee) - 1.0) * 0.26;
        oy = clamp(oy, -0.9, 0.9);
        var ratio = dx / up, ox = (ratio < 0 ? -1 : 1) * Math.max(0, Math.abs(ratio) - 0.14) * 0.6;
        ox = clamp(ox, -0.6, 0.6);
        var P0 = handTipStage(), rot = clamp(dx / Math.max(40, up) * 28, -25, 25);
        doThrow({ ox: ox, oy: oy, e: ee, via: 'flick', P0: P0, rot: rot, ratio: ratio, speed: sH });
      }
      function springBack() {
        var from = hand.style.transform;
        placeHand(0, 0, 0);
        try { hand.animate([{ transform: from }, { transform: hand.style.transform }], { duration: 180, easing: 'cubic-bezier(.3,1.4,.5,1)' }); } catch (e) {}
      }
      zone.addEventListener('pointerup', function (e) { endDrag(e, false); });
      zone.addEventListener('pointercancel', function (e) { endDrag(e, true); });
      btn.addEventListener('click', function () { if (canThrow()) doThrow({ ox: 0, oy: 0, e: 0, via: 'btn', P0: handTipStage(), rot: 0 }); });
      retry.addEventListener('click', function () { commitFailed = false; commitTurn(); updateZone(); });
      root.addEventListener('pointerdown', function () { if (replaying) finishReplay(v.done, true); });
      zone.addEventListener('contextmenu', function (e) { e.preventDefault(); });

      /* ---------- start ---------- */
      var ro = null;
      try { ro = new ResizeObserver(function () { layout(); sync(); }); ro.observe(stage); } catch (e) { window.addEventListener('resize', layout); }
      function onVis() { if (document.visibilityState === 'visible') ensureLoop(); }
      document.addEventListener('visibilitychange', onVis);
      /* smaž staré rozehrané hody jiných revizí téhle hry */
      try {
        var pre = 'tuk:sipky:cur:' + v.id + ':', rm = [];
        for (var li = 0; li < localStorage.length; li++) { var kk = localStorage.key(li); if (kk && kk.indexOf(pre) === 0 && kk !== curKey()) rm.push(kk); }
        rm.forEach(lsDel);
      } catch (e) {}
      layout(); sync();

      /* zkušební háček (hra na něm nezávisí) */
      window.__sipkyTest = {
        hit: hit, turnResult: turnResult,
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
