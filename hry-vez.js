/* Věž — jedním ťuknutím stavíš věž; co přečuhuje, odpadne (viz hry/SPEC.md + SPEC_SOLO.md). Canvas = svět, DOM = HUD a výsledek. */
(function () {
  'use strict';

  /* ---------- pravidla a ladění (jednotky: šířka základny = 1 u, výška patra = 1 patro) ---------- */
  var RANGE = 0.72;          // blok jezdí ±RANGE kolem středu spodního patra
  var TOL = 0.04;            // tolerance „přesně" (v u)
  var GROW = 0.04, GROW_FROM = 3;   // od série 3 přesných se blok o kousek zvětší
  var MINW = 0.03;           // užší než to = konec
  var V0 = 0.75, VMAX = 2.65, TAU = 22;   // rychlost (u/s): V0 → VMAX, v závislosti na patře
  var JSTART = 12, JGROW = 0.006, JMAX = 0.14;   // od 12. patra rychlost kolísá o ±(max 14 %)
  var DROP_T = 0.09;         // délka pádu položeného bloku (s)
  var GRAV = 55;             // gravitace odpadlých kusů (pater/s²)

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mulberry(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hx(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mixA(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function rgb(c, al) { return (al === undefined || al >= 1) ? 'rgb(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ')' : 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + al + ')'; }
  function pater(n) { return n === 1 ? 'patro' : (n >= 2 && n <= 4 ? 'patra' : 'pater'); }

  /* ---------- barvy bloků: růžová → meruňka → zlatá → šalvěj → prachová modrá → levandule → … (cyklus 64 pater) ---------- */
  var STOPS = [[0, '#E58A9B'], [7, '#F0A080'], [14, '#E8B246'], [22, '#A2BE82'], [32, '#7FA8C4'], [44, '#A394C9'], [56, '#D78CB0'], [64, '#E58A9B']].map(function (s) { return [s[0], hx(s[1])]; });
  function blockColor(k) {
    var p = k % 64;
    for (var i = 1; i < STOPS.length; i++) if (p <= STOPS[i][0]) return mixA(STOPS[i - 1][1], STOPS[i][1], (p - STOPS[i - 1][0]) / (STOPS[i][0] - STOPS[i - 1][0]));
    return STOPS[0][1];
  }
  var SKY = [[0, '#F7E9E3', '#FBF5F0'], [15, '#F3D8D0', '#FCEBDD'], [35, '#D9C4DD', '#F5D9D0'], [60, '#7683B4', '#CDB8D8'], [90, '#2E3A68', '#6A6FA3']].map(function (s) { return [s[0], hx(s[1]), hx(s[2])]; });
  function skyAt(h) {
    for (var i = 1; i < SKY.length; i++) if (h <= SKY[i][0]) { var t = (h - SKY[i - 1][0]) / (SKY[i][0] - SKY[i - 1][0]); return [mixA(SKY[i - 1][1], SKY[i][1], t), mixA(SKY[i - 1][2], SKY[i][2], t)]; }
    return [SKY[SKY.length - 1][1], SKY[SKY.length - 1][2]];
  }

  /* ---------- čistá logika hry (bez DOM; používá ji i simulace obtížnosti) ---------- */
  function speedFor(L, k) {
    var b = V0 + (VMAX - V0) * (1 - Math.exp(-(k - 1) / TAU)), jit = 0;
    if (k >= JSTART) jit = Math.min(JMAX, (k - JSTART + 1) * JGROW) * (L.rnd() * 2 - 1);
    return b * (1 + jit);
  }
  function spawn(L) {
    var k = L.n + 1, side = (k % 2 === 1) ? -1 : 1;
    L.cur = { s: side * RANGE, dir: -side, v: speedFor(L, k), w: L.tower[L.tower.length - 1].w };
  }
  function makeLogic(rnd) { var L = { rnd: rnd, tower: [{ x: 0, w: 1 }], n: 0, streak: 0, cur: null }; spawn(L); return L; }
  function advance(L, dt) {
    var c = L.cur; c.s += c.dir * c.v * dt;
    if (c.s > RANGE) { c.s = 2 * RANGE - c.s; c.dir = -1; } else if (c.s < -RANGE) { c.s = -2 * RANGE - c.s; c.dir = 1; }
  }
  /* položí aktuální blok; vrací { type:'perfect'|'cut'|'miss', piece:{x,w}|null, ... } */
  function place(L) {
    var c = L.cur, top = L.tower[L.tower.length - 1], s = c.s, w = c.w, e = Math.abs(s), bx = top.x + s;
    var out = { s: s, w: w, px: top.x, bx: bx };
    if (w - e < MINW) { out.type = 'miss'; out.piece = { x: bx, w: w }; L.streak = 0; return out; }
    if (e <= TOL) {
      L.streak++;
      var nw = Math.min(1, w + (L.streak >= GROW_FROM ? GROW : 0));
      out.type = 'perfect'; out.piece = null; out.streak = L.streak; out.grew = nw > w + 1e-9;
      L.tower.push({ x: top.x, w: nw }); L.n++; spawn(L); return out;
    }
    var lo = Math.max(top.x - top.w / 2, bx - w / 2), hi = Math.min(top.x + top.w / 2, bx + w / 2);
    var pl, ph;
    if (s > 0) { pl = hi; ph = bx + w / 2; } else { pl = bx - w / 2; ph = lo; }
    out.type = 'cut'; out.piece = { x: (pl + ph) / 2, w: ph - pl }; L.streak = 0;
    L.tower.push({ x: (lo + hi) / 2, w: hi - lo }); L.n++; spawn(L); return out;
  }
  /* simulace hráče: ťuká na zarovnání s chybou ~N(0, σ ms); vrací počet pater */
  function simGame(sigmaMs, rnd) {
    var L = makeLogic(rnd), cap = 400;
    while (L.n < cap) {
      var g = Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
      L.cur.s = L.cur.v * g * sigmaMs / 1000 * (rnd() < 0.5 ? 1 : -1);
      if (place(L).type === 'miss') break;
    }
    return L.n;
  }

  /* ---------- hra ---------- */
  TukGames.registerSolo({
    id: 'vez', name: 'Věž', icon: '🧱',
    blurb: 'Ťukáním stavíš věž — co přečuhuje, odpadne. Kolik pater to dáš?',
    rules: 'Blok jezdí sem a tam. Ťukni kamkoli a pustíš ho na věž.\nCo přečuhuje, odpadne a věž se zúží. Trefíš-li se přesně, nic se neutrne — a série přesných blok zase kousek zvětší.\nMineš-li věž úplně, je konec. Skóre = počet pater.',
    unit: 'pater',
    mount: function (stage, api, info0) {
      var el = api.ui.el, info = info0, dead = false, raf = 0, ro = null;
      var W = 0, H = 0, dpr = 1, Wb = 100, bh = 30;

      /* --- DOM --- */
      stage.style.cssText += ';touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#FBF5F0';
      var cv = el('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none' });
      var ctx = cv.getContext('2d');
      var hudScore = el('div', { style: 'position:absolute;left:0;right:0;text-align:center;font-family:var(--serif),Fraunces,Georgia,serif;font-weight:600;line-height:1;pointer-events:none;color:#2B1E22;font-variant-numeric:tabular-nums', text: '0' });
      var hudCombo = el('div', { style: 'position:absolute;left:0;right:0;text-align:center;font-weight:700;pointer-events:none;opacity:0;color:#C98A12;white-space:nowrap' });
      var hudBanner = el('div', { style: 'position:absolute;left:50%;transform:translateX(-50%);pointer-events:none;opacity:0;white-space:nowrap;padding:7px 14px;border-radius:999px;font-weight:700;font-size:14px;color:#fff;box-shadow:0 8px 20px -8px rgba(43,30,34,.5)' });
      var hudHint = el('div', { style: 'position:absolute;left:50%;transform:translateX(-50%);pointer-events:none;white-space:nowrap;padding:9px 18px;border-radius:999px;background:rgba(255,255,255,.88);border:1px solid #EFE2DC;font-weight:600;font-size:15px;color:#6E595F;box-shadow:0 8px 22px -12px rgba(43,30,34,.4)', text: 'Ťukni a stav' });
      var hud = el('div', { style: 'position:absolute;inset:0;pointer-events:none;overflow:hidden' }, [hudScore, hudCombo, hudBanner, hudHint]);
      var cardBox = el('div', { 'data-ui': '1', style: 'position:absolute;pointer-events:none' });
      stage.appendChild(cv); stage.appendChild(hud); stage.appendChild(cardBox);

      /* --- stav --- */
      var seed = (Date.now() ^ (Math.random() * 1e9)) >>> 0, rnd = mulberry(seed);
      var L, mode, T = 0, tMode = 0, lastTs = 0, lastLead = 0, timeScale = 1, ignoreUntil = 0;
      var blocks, cuts, rings, parts, C, shake, flashT, flashA, bgRnd, clouds, stars, skyH, submitted, resultP, result, cardShown, cardT, passedOther, passedMine, scoreShown, comboT;

      function reset() {
        L = makeLogic(rnd); mode = 'ready'; tMode = T;
        blocks = [{ k: 0, x: 0, w: 1, t0: -9, pt: -9 }]; cuts = []; rings = []; parts = [];
        C = { x: 0, y: 1, z: 1, ax: W / 2, ay: H * 0.62 };
        shake = 0; flashT = -9; flashA = 0; skyH = 0; submitted = false; resultP = null; result = null; cardShown = false; cardT = 0;
        passedOther = false; passedMine = false; scoreShown = -1; comboT = -9;
        cardBox.textContent = ''; cardBox.style.pointerEvents = 'none';
        hudHint.style.opacity = '1'; hudBanner.style.opacity = '0'; hudCombo.style.opacity = '0'; hud.style.transition = ''; hudScore.style.opacity = '1';
        setScore(0); ignoreUntil = T + 0.22;
      }
      function setScore(n) {
        if (n === scoreShown) return; scoreShown = n; hudScore.textContent = String(n);
        if (n > 0 && hudScore.animate) hudScore.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
      }

      /* --- rozměry --- */
      function layout() {
        W = stage.clientWidth || 300; H = stage.clientHeight || 400;
        dpr = Math.min(window.devicePixelRatio || 1, 2);
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        Wb = Math.min(W * 0.44, H * 0.52); bh = Math.min(H * 0.068, Wb * 0.27);
        var fs = clamp(H * 0.09, 34, 66);
        hudScore.style.fontSize = fs + 'px'; hudScore.style.top = Math.round(H * 0.035) + 'px';
        var cy = Math.round(H * 0.035 + fs * 1.08);
        hudCombo.style.top = cy + 'px'; hudCombo.style.fontSize = clamp(H * 0.045, 17, 26) + 'px';
        hudBanner.style.top = (cy + clamp(H * 0.045, 17, 26) * 1.5 + 4) + 'px';
        hudHint.style.bottom = Math.round(H * 0.1) + 'px';
        if (L && mode !== 'dying' && mode !== 'over') { C.ax = W / 2; C.ay = H * 0.62; }
      }

      /* --- kamera --- */
      function X(u) { return C.ax + (u - C.x) * Wb * C.z; }
      function Y(f) { return C.ay - (f - C.y) * bh * C.z; }
      function overArea() {
        var land = W > H * 1.15, est = H < 470 ? 206 : 238;
        return land ? { ax: (W - 310) / 2, top: H * 0.05, h: H * 0.9 } : { ax: W / 2, top: H * 0.04, h: H - est - H * 0.04 - 16 };
      }
      function stepCamera(dt) {
        var tx, ty, tz, tax, tay, rate;
        var top = L.tower[L.tower.length - 1];
        if (mode === 'ready' || mode === 'play' || (mode === 'dying' && T - tMode < 0.55)) {
          tx = top.x; ty = L.n + 1; tz = 1; tax = W / 2; tay = H * 0.62; rate = 5.5;
        } else {
          var a = overArea(), tot = L.n + 3.2;
          tz = Math.min(1, (a.h * 0.94) / (tot * bh));
          tx = L.tower.reduce(function (s, b) { return s + b.x; }, 0) / L.tower.length; ty = (L.n + 1) / 2 + 0.2; tax = a.ax; tay = a.top + a.h * 0.5; rate = 3.2;
        }
        var f = 1 - Math.exp(-rate * dt);
        C.x += (tx - C.x) * f; C.y += (ty - C.y) * f; C.z += (tz - C.z) * f; C.ax += (tax - C.ax) * f; C.ay += (tay - C.ay) * f;
      }

      /* --- vstup --- */
      function sliderPos() { return L.tower[L.tower.length - 1].x + L.cur.s; }
      function drop(ts) {
        if (dead || T < ignoreUntil) return;
        if (mode !== 'ready' && mode !== 'play') return;
        var lead = clamp(((ts || lastTs) - lastTs) / 1000, 0, 0.04) * timeScale;
        if (lead > 0) { advance(L, lead); }
        var n0 = L.n, topBefore = L.tower[L.tower.length - 1];
        var r = place(L), yTop = n0 + 2;
        if (mode === 'ready') { mode = 'play'; tMode = T; hudHint.style.transition = 'opacity .25s'; hudHint.style.opacity = '0'; }
        if (r.type === 'miss') {
          cuts.push(makeCut(r.piece, yTop, n0 + 1, r.s));
          shake = 8; api.haptic(45); die(); return;
        }
        var nb = { k: L.n, x: L.tower[L.n].x, w: L.tower[L.n].w, t0: T, pt: -9 };
        blocks.push(nb);
        if (r.piece) cuts.push(makeCut(r.piece, yTop, n0 + 1, r.s));
        if (r.type === 'perfect') {
          nb.pt = T; shake = Math.max(shake, 4.5); flashT = T; flashA = 0.2 + Math.min(0.12, r.streak * 0.02);
          rings.push({ x: nb.x, w: nb.w, y: L.n, t0: T });
          for (var i = 0; i < 12; i++) parts.push(spark(nb.x + (rnd() - 0.5) * nb.w, L.n + 0.5 + (rnd() - 0.5) * 0.7, (rnd() - 0.5) * 2.2, 1.5 + rnd() * 2.5, 0.5 + rnd() * 0.3, [255, 226, 140], 0.07));
          api.haptic(22 + Math.min(r.streak, 6) * 5);
          combo(r.streak);
        } else {
          shake = Math.max(shake, 2.6); api.haptic(9);
        }
        setScore(L.n);
        checkPass();
      }
      function makeCut(piece, yBottom, restY, s) {
        var side = s >= 0 ? 1 : -1;
        return { x: piece.x, w: piece.w, y: yBottom - 0, vx: side * (0.25 + rnd() * 0.35), vy: 0.4, r: 0, vr: side * (1.2 + rnd() * 1.6), k: restY, born: T };
      }
      function spark(x, y, vx, vy, life, col, al) { return { x: x, y: y, vx: vx, vy: vy, life: life, t0: T, col: col, g: al * 55, sq: rnd() < 0.5 }; }
      function die() {
        mode = 'dying'; tMode = T; hudHint.style.opacity = '0';
        if (L.n > 0 && !submitted) {
          submitted = true;
          var p;
          try { p = api.submit(L.n); } catch (e) { console.error(e); p = null; }
          resultP = p && p.then ? p : Promise.resolve(null);
          var my = L.n;
          resultP.then(function (r) { if (dead) return; result = r || { failed: true }; if (cardShown) renderCard(); }, function () { if (dead) return; result = { failed: true }; if (cardShown) renderCard(); });
          resultP._score = my;
        }
      }
      function combo(streak) {
        var txt = streak >= 2 ? 'Přesně! ×' + streak : 'Přesně!';
        hudCombo.textContent = txt; comboT = T;
        var big = 1 + Math.min(streak, 8) * 0.07;
        hudCombo.style.color = streak >= 5 ? '#D4701C' : '#C98A12';
        if (hudCombo.animate) hudCombo.animate([
          { opacity: 0, transform: 'translateY(8px) scale(' + (0.7 * big) + ')' },
          { opacity: 1, transform: 'translateY(0) scale(' + (1.12 * big) + ')', offset: 0.18 },
          { opacity: 1, transform: 'translateY(-2px) scale(' + big + ')', offset: 0.6 },
          { opacity: 0, transform: 'translateY(-14px) scale(' + big + ')' }], { duration: 950, easing: 'ease-out', fill: 'forwards' });
        else { hudCombo.style.opacity = '1'; }
      }
      function banner(txt, col) {
        hudBanner.textContent = txt; hudBanner.style.background = col;
        if (hudBanner.animate) hudBanner.animate([
          { opacity: 0, transform: 'translateX(-50%) translateY(-8px) scale(.8)' },
          { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1.06)', offset: 0.15 },
          { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)', offset: 0.8 },
          { opacity: 0, transform: 'translateX(-50%) translateY(-6px) scale(1)' }], { duration: 2300, easing: 'ease-out', fill: 'forwards' });
        else hudBanner.style.opacity = '1';
      }
      function acc(role) { return role === 'teri' ? 'Teri' : 'Mikiho'; }
      function checkPass() {
        var n = L.n, me = info.me, ot = info.other;
        if (!passedOther && info.otherBest !== null && info.otherBest !== undefined && n > info.otherBest) {
          passedOther = true; passedMine = passedMine || (info.myBest !== null && n > info.myBest);
          banner('Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + acc(ot) + '! 👑', api.ui.color(me));
          api.haptic(60); burstAt(info.otherBest + 1, api.ui.color(ot));
        } else if (!passedMine && info.myBest !== null && info.myBest !== undefined && n > info.myBest) {
          passedMine = true; banner('Tvůj rekord!', '#4E8F6B'); api.haptic(40); burstAt(info.myBest + 1, api.ui.color(me));
        }
      }
      function burstAt(fl, col) {
        var c = hx(col), cols = [c, [232, 178, 58], [255, 255, 255], [78, 143, 107]];
        var cx = L.tower[L.tower.length - 1].x;
        for (var i = 0; i < 34; i++) { var k = cols[i % cols.length]; var p = spark(cx + (rnd() - 0.5) * 2.2, fl, (rnd() - 0.5) * 3.2, 2 + rnd() * 4, 0.9 + rnd() * 0.6, k, 0.09); p.big = true; parts.push(p); }
      }

      function onDown(e) {
        if (e.target && e.target.closest && e.target.closest('[data-ui]') && e.target.closest('button')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.cancelable) e.preventDefault();
        drop(e.timeStamp);
      }
      function onKey(e) { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat && document.body.contains(stage)) { var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'BUTTON' || t.tagName === 'TEXTAREA')) return; e.preventDefault(); drop(); } }
      function onVis() { lastTs = 0; ignoreUntil = Math.max(ignoreUntil, T + 0.35); }
      stage.addEventListener('pointerdown', onDown, { passive: false });
      document.addEventListener('keydown', onKey);
      document.addEventListener('visibilitychange', onVis);

      /* --- výsledková karta --- */
      function chip(label, val, col, bg, strong) {
        return el('div', { style: 'flex:1 1 0;min-width:0;display:flex;align-items:baseline;gap:6px;padding:7px 10px;border-radius:13px;background:' + bg + ';border:1px solid ' + (strong ? col : '#EFE2DC') }, [
          el('span', { style: 'font-size:12px;font-weight:600;color:' + col + ';white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text: label }),
          el('span', { style: 'margin-left:auto;font-family:var(--serif),Fraunces,serif;font-size:19px;font-weight:600;color:#2B1E22', text: val })
        ]);
      }
      function renderCard() {
        var me = info.me, ot = info.other, nm = info.names || { teri: 'Teri', miki: 'Miki' }, n = L.n, r = result;
        var land = W > H * 1.15, compact = H < 470 || land && H < 560;
        cardBox.textContent = '';
        var st = land ? 'right:16px;top:50%;transform:translateY(-50%);width:' + Math.min(290, W * 0.3) + 'px' : 'left:50%;bottom:' + (compact ? 10 : 14) + 'px;transform:translateX(-50%);width:min(' + (W - 24) + 'px,360px)';
        cardBox.style.cssText = 'position:absolute;pointer-events:auto;' + st;
        var kids = [];
        var head = [el('span', { style: 'font-family:var(--serif),Fraunces,serif;font-size:' + (compact ? 38 : 46) + 'px;font-weight:600;line-height:1;color:#2B1E22', text: String(n) }), el('span', { style: 'font-size:15px;color:#6E595F;margin-left:7px', text: pater(n) })];
        var topRow = [el('div', { style: 'display:flex;align-items:baseline' }, head)];
        if (r && r.record) topRow.push(el('div', { style: 'margin-left:auto;align-self:center;padding:5px 11px;border-radius:999px;background:#E8B23A;color:#fff;font-weight:700;font-size:13px;animation:hUp .35s cubic-bezier(.2,.8,.2,1)', text: 'Nový rekord!' }));
        kids.push(el('div', { style: 'display:flex;align-items:center;gap:8px' }, topRow));
        var myB = r && !r.failed && r.best !== undefined && r.best !== null ? r.best : info.myBest, otB = r && !r.failed && r.other !== undefined ? r.other : info.otherBest;
        if (myB === undefined) myB = null; if (otB === undefined) otB = null;
        kids.push(el('div', { style: 'display:flex;gap:8px' }, [
          chip('Ty · rekord', myB === null ? '–' : String(myB), api.ui.color(me), api.ui.light(me), true),
          chip(nm[ot], otB === null ? '–' : String(otB), api.ui.color(ot), '#fff', false)]));
        var msg = '';
        if (n === 0) msg = 'Hned první blok vedle. Zkus to znovu!';
        else if (r && r.failed) msg = 'Výsledek se neuložil.';
        else if (!r) msg = 'Ukládám…';
        else if (r.beat) msg = 'Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + acc(ot) + '! 👑';
        else if (r.record && r.prev !== null && r.prev !== undefined) msg = 'Dřív ' + r.prev + ', teď ' + n + '. Pěkné!';
        else if (r.record) msg = 'První rekord — a začátek je tady.';
        else if (otB !== null && n < otB && otB >= (myB || 0)) msg = 'Chybělo ti ' + (otB - n) + ' na ' + acc(ot) + '.';
        else if (myB !== null && n < myB) msg = 'Chybělo ti ' + (myB - n) + ' na tvůj rekord.';
        else if (otB !== null && n === otB) msg = 'Přesně tolik co ' + (ot === 'teri' ? 'Teri' : 'Miki') + '.';
        else msg = 'Ještě o patro výš?';
        kids.push(el('div', { style: 'font-size:14px;color:#6E595F;line-height:1.3;min-height:18px', text: msg }));
        var btns = [];
        if (r && r.failed && n > 0) btns.push(el('button', { style: btnCss('#fff', '#8F2F4C', true), text: 'Uložit znovu', onpointerdown: function (e) { e.stopPropagation(); retry(); } }));
        btns.push(el('button', { style: btnCss('#BE4668', '#fff', false), text: 'Hrát znovu', onpointerdown: function (e) { e.stopPropagation(); e.preventDefault(); again(); } }));
        kids.push(el('div', { style: 'display:flex;gap:8px' }, btns));
        var card = el('div', { 'data-ui': '1', style: 'box-sizing:border-box;display:flex;flex-direction:column;gap:' + (compact ? 7 : 10) + 'px;padding:' + (compact ? '12px 14px' : '16px') + ';border-radius:22px;background:#fff;border:1px solid #EFE2DC;box-shadow:0 18px 40px -18px rgba(43,30,34,.45);' + (cardShown === 'anim' ? '' : 'animation:hUp .32s cubic-bezier(.2,.8,.2,1)') }, kids);
        cardBox.appendChild(card); cardShown = true;
      }
      function btnCss(bg, col, ghost) { return 'all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 18px;border-radius:16px;background:' + bg + ';color:' + col + ';font-weight:600;font-size:16px;' + (ghost ? 'border:1px solid #EFE2DC;' : '') + 'touch-action:manipulation'; }
      function retry() {
        if (!resultP || dead) return; result = null; renderCard();
        var p; try { p = api.submit(L.n); } catch (e) { p = Promise.resolve({ failed: true }); }
        p.then(function (r) { if (dead) return; result = r || { failed: true }; renderCard(); }, function () { if (dead) return; result = { failed: true }; renderCard(); });
      }
      function again() { if (mode !== 'over') return; reset(); }

      /* --- kreslení --- */
      function drawBlk(c, x, y, w, h, col, glow, ao) {
        var ox = h * 0.36, oy = h * 0.28, base = glow > 0 ? mixA(col, [255, 255, 255], Math.min(0.75, glow * 0.8)) : col;
        var top = mixA(base, [255, 255, 255], 0.28), side = mixA(base, [60, 35, 55], 0.2);
        c.fillStyle = rgb(side); c.beginPath(); c.moveTo(x + w - 0.5, y); c.lineTo(x + w + ox, y - oy); c.lineTo(x + w + ox, y + h - oy); c.lineTo(x + w - 0.5, y + h); c.closePath(); c.fill();
        c.fillStyle = rgb(top); c.beginPath(); c.moveTo(x, y + 0.5); c.lineTo(x + ox, y - oy); c.lineTo(x + w + ox, y - oy); c.lineTo(x + w, y + 0.5); c.closePath(); c.fill();
        c.fillStyle = rgb(base); c.fillRect(x, y, w, h);
        if (ao !== false) { var g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, 'rgba(255,255,255,.14)'); g.addColorStop(0.18, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(60,35,55,0)'); g.addColorStop(1, 'rgba(60,35,55,.13)'); c.fillStyle = g; c.fillRect(x, y, w, h); }
      }
      function drawBg(c, dt) {
        skyH += (L.n - skyH) * (1 - Math.exp(-1.6 * dt));
        var sk = skyAt(skyH), g = c.createLinearGradient(0, 0, 0, H);
        g.addColorStop(0, rgb(sk[0])); g.addColorStop(1, rgb(sk[1])); c.fillStyle = g; c.fillRect(-20, -20, W + 40, H + 40);
        var lum = (0.3 * sk[0][0] + 0.59 * sk[0][1] + 0.11 * sk[0][2]) / 255, night = smooth(0.62, 0.38, lum);
        // hvězdy (s výškou přibývají)
        var sA = smooth(28, 70, skyH);
        if (sA > 0.01) {
          var P = H * 1.4, shift = C.y * bh * C.z * 0.07;
          for (var i = 0; i < stars.length; i++) {
            var s = stars[i], sy = ((s.y * P + shift) % P + P) % P - P * 0.12;
            if (sy < -4 || sy > H + 4) continue;
            var tw = 0.65 + 0.35 * Math.sin(T * s.sp + s.ph);
            c.fillStyle = 'rgba(255,248,230,' + (sA * tw * s.a).toFixed(3) + ')';
            c.beginPath(); c.arc(s.x * W, sy, s.r, 0, 6.2832); c.fill();
          }
          var mA = smooth(50, 85, skyH);
          if (mA > 0.01) { var mg = c.createRadialGradient(W * 0.8, H * 0.2, 2, W * 0.8, H * 0.2, Math.min(W, H) * 0.12); mg.addColorStop(0, 'rgba(255,246,214,' + (0.95 * mA) + ')'); mg.addColorStop(0.3, 'rgba(255,240,200,' + (0.5 * mA) + ')'); mg.addColorStop(1, 'rgba(255,240,200,0)'); c.fillStyle = mg; c.beginPath(); c.arc(W * 0.8, H * 0.2, Math.min(W, H) * 0.12, 0, 6.2832); c.fill(); }
        }
        // mraky: dvě vrstvy s paralaxou
        var cA = 1 - smooth(55, 100, skyH) * 0.8, shiftPx = C.y * bh * C.z;
        for (var j = 0; j < clouds.length; j++) {
          var cl = clouds[j], P2 = H * 1.35, cy = ((cl.y * P2 + shiftPx * cl.f) % P2 + P2) % P2 - P2 * 0.18;
          var r = cl.s * Math.min(W, H) * 0.075;
          if (cy < -r * 2 || cy > H + r * 2) continue;
          var cxx = (((cl.x * (W + 300) + T * cl.d) % (W + 300)) + (W + 300)) % (W + 300) - 150;
          var al = cl.a * cA * (1 - night * 0.25);
          c.fillStyle = night > 0.3 ? 'rgba(220,214,240,' + al.toFixed(3) + ')' : 'rgba(255,255,255,' + al.toFixed(3) + ')';
          c.beginPath(); c.ellipse(cxx, cy, r * 1.9, r * 0.55, 0, 0, 6.2832); c.arc(cxx - r * 0.7, cy - r * 0.2, r * 0.7, 0, 6.2832); c.moveTo(cxx + r * 0.1 + r * 0.95, cy - r * 0.45); c.arc(cxx + r * 0.1, cy - r * 0.45, r * 0.95, 0, 6.2832); c.moveTo(cxx + r * 1.0 + r * 0.7, cy - r * 0.1); c.arc(cxx + r * 1.0, cy - r * 0.1, r * 0.7, 0, 6.2832); c.fill();
        }
        return night;
      }
      function drawGround(c) {
        var gy = Y(0); if (gy > H + 40) return;
        // vzdálené kopce (paralaxa) a země
        var hg = clamp(gy, -50, H + 50);
        c.fillStyle = 'rgba(214,170,160,.35)'; c.beginPath(); c.ellipse(W * 0.2, hg + 6, W * 0.45, H * 0.06 * C.z + 6, 0, Math.PI, 0); c.fill();
        c.fillStyle = 'rgba(200,175,150,.32)'; c.beginPath(); c.ellipse(W * 0.82, hg + 4, W * 0.5, H * 0.045 * C.z + 5, 0, Math.PI, 0); c.fill();
        var gg = c.createLinearGradient(0, gy, 0, gy + Math.max(60, H - gy)); gg.addColorStop(0, '#E9D3C2'); gg.addColorStop(1, '#D9BFAE');
        c.fillStyle = gg; c.fillRect(-20, gy, W + 40, Math.max(0, H + 40 - gy));
        c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-20, gy, W + 40, 1.5);
        // stín pod věží
        c.fillStyle = 'rgba(70,45,55,.16)'; c.beginPath(); c.ellipse(X(0.1), gy + bh * C.z * 0.22, Wb * C.z * 0.74, bh * C.z * 0.3, 0, 0, 6.2832); c.fill();
      }
      function drawMarkers(c, night) {
        var list = [], nm = info.names || { teri: 'Teri', miki: 'Miki' };
        if (info.myBest) list.push({ f: info.myBest, col: api.ui.color(info.me), label: 'Ty ' + info.myBest, left: true });
        if (info.otherBest) list.push({ f: info.otherBest, col: api.ui.color(info.other), label: nm[info.other] + ' ' + info.otherBest, left: false });
        var fs = clamp(Math.round(H * 0.03), 11, 14);
        c.font = '700 ' + fs + 'px Inter,system-ui,sans-serif'; c.textBaseline = 'middle';
        list.forEach(function (m) {
          var y = Y(m.f + 1), pinned = false;
          if (y < fs + 12) { y = fs + 12; pinned = true; }
          if (y > H + 20) return;
          if (!pinned) { c.strokeStyle = rgb(hx(m.col), 0.75); c.lineWidth = 2; c.setLineDash([7, 6]); c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); c.setLineDash([]); }
          var txt = (pinned ? '↑ ' : '') + m.label, tw = c.measureText(txt).width + 16, th = fs + 9;
          var bx = m.left ? 8 : W - tw - 8;
          c.fillStyle = m.col; rr(c, bx, y - th / 2, tw, th, th / 2); c.fill();
          c.fillStyle = '#fff'; c.textAlign = 'left'; c.fillText(txt, bx + 8, y + 0.5);
        });
      }
      function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
      function draw(dt) {
        var c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
        var sh = shake * (0.4 + 0.6 * 1), sx = 0, sy = 0;
        if (shake > 0.05) { sx = (rnd() - 0.5) * 2 * shake; sy = (rnd() - 0.5) * 2 * shake; c.translate(sx, sy); }
        var night = drawBg(c, dt);
        drawGround(c);
        drawMarkers(c, night);
        var z = C.z, h = bh * z, wpx;
        var fTop = C.y + C.ay / (bh * z) + 2, fBot = C.y - (H - C.ay) / (bh * z) - 2;
        // stín věže na pozadí (jedna sjednocená plocha)
        c.fillStyle = 'rgba(70,45,60,.08)'; c.beginPath();
        var lo = Math.max(0, Math.floor(fBot)), hi = Math.min(blocks.length - 1, Math.ceil(fTop));
        for (var i = lo; i <= hi; i++) { var b = blocks[i]; c.rect(X(b.x - b.w / 2) + h * 0.9, Y(i + 1) + h * 0.15, b.w * Wb * z, h); }
        c.fill();
        // bloky
        for (i = lo; i <= hi; i++) {
          b = blocks[i];
          var age = T - b.t0, off = 0;
          if (age < DROP_T) { var q = 1 - age / DROP_T; off = q * q; }
          var g = b.pt > -5 ? Math.max(0, 1 - (T - b.pt) / 0.38) : 0, sq = 1;
          if (age >= DROP_T && age < DROP_T + 0.16) sq = 1 - 0.08 * Math.sin((age - DROP_T) / 0.16 * Math.PI);
          var hh = h * sq;
          drawBlk(c, X(b.x - b.w / 2), Y(i + 1 + off) + (h - hh), b.w * Wb * z, hh, blockColor(b.k), g);
        }
        // kruhy po přesném položení
        for (i = rings.length - 1; i >= 0; i--) {
          var rg = rings[i], p = (T - rg.t0) / 0.5;
          if (p >= 1) { rings.splice(i, 1); continue; }
          var ex = (0.05 + p * 0.3) * h, a = Math.pow(1 - p, 1.6);
          c.strokeStyle = 'rgba(255,240,190,' + a.toFixed(3) + ')'; c.lineWidth = 3 * z + 1;
          rr(c, X(rg.x - rg.w / 2) - ex, Y(rg.y + 1) - ex, rg.w * Wb * z + ex * 2, h + ex * 2, h * 0.2 + ex * 0.5); c.stroke();
        }
        // jezdící blok
        if (mode === 'ready' || mode === 'play') {
          var cur = L.cur, topB = L.tower[L.tower.length - 1];
          drawBlk(c, X(topB.x + cur.s - cur.w / 2), Y(L.n + 2), cur.w * Wb * z, h, blockColor(L.n + 1), 0);
        }
        // odpadlé kusy
        for (i = cuts.length - 1; i >= 0; i--) {
          var ct = cuts[i];
          if (Y(ct.y) > H + h * 4) { cuts.splice(i, 1); continue; }
          var cw = ct.w * Wb * z;
          c.save(); c.translate(X(ct.x), Y(ct.y + 0.5)); c.rotate(ct.r);
          var fade = clamp(1 - (T - ct.born - 1.4) / 0.6, 0, 1); c.globalAlpha = fade;
          drawBlk(c, -cw / 2, -h / 2, cw, h, blockColor(ct.k), 0);
          c.restore(); c.globalAlpha = 1;
        }
        // jiskry / konfety
        for (i = parts.length - 1; i >= 0; i--) {
          var pt = parts[i], ag = T - pt.t0;
          if (ag > pt.life) { parts.splice(i, 1); continue; }
          var a2 = 1 - ag / pt.life, px = X(pt.x + pt.vx * ag), py = Y(pt.y + pt.vy * ag - 0.5 * pt.g * ag * ag);
          c.fillStyle = rgb(pt.col, a2); var sz = (pt.big ? 5 : 3.2) * Math.max(0.6, z);
          if (pt.sq) c.fillRect(px - sz / 2, py - sz / 2, sz, sz); else { c.beginPath(); c.arc(px, py, sz / 2, 0, 6.2832); c.fill(); }
        }
        // záblesk
        var fa = flashA * Math.max(0, 1 - (T - flashT) / 0.22);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (fa > 0.003) { c.fillStyle = 'rgba(255,250,235,' + fa.toFixed(3) + ')'; c.fillRect(0, 0, W, H); }
        // barva čísla podle oblohy
        var tcol = night > 0.5 ? '#FFF6EC' : '#2B1E22';
        if (hudScore._c !== tcol) { hudScore._c = tcol; hudScore.style.color = tcol; hudCombo.style.textShadow = night > 0.5 ? '0 1px 8px rgba(0,0,0,.35)' : 'none'; }
      }

      /* --- smyčka --- */
      var auto = null;
      function etaOf() { var c = L.cur, s = c.s; return (c.dir * s < 0) ? Math.abs(s) / c.v : ((RANGE - Math.abs(s)) + RANGE) / c.v; }
      function gauss() { return Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); }
      function step(dt) {
        T += dt;
        if (mode === 'ready' || mode === 'play') advance(L, dt);
        if (auto && (mode === 'ready' || mode === 'play') && L.n < auto.max) {   // jen zkušební hráč (viz __vezTest.auto)
          if (auto.cur !== L.cur) { auto.cur = L.cur; auto.t = etaOf() + gauss() * auto.sigma / 1000; }
          auto.t -= dt; if (auto.t <= 0 && T >= ignoreUntil) drop();
        }
        stepCamera(dt);
        shake *= Math.exp(-dt * 14);
        for (var i = 0; i < cuts.length; i++) { var k = cuts[i]; k.vy -= GRAV * dt; k.y += k.vy * dt; k.x += k.vx * dt; k.r += k.vr * dt; }
        if (mode === 'dying' && T - tMode > 1.55 && !cardShown) {
          if (result || T - tMode > 4 || L.n === 0 || !resultP) { mode = 'over'; hudScore.style.transition = 'opacity .3s'; hudScore.style.opacity = '0'; renderCard(); }
        }
      }
      function frame(ts) {
        if (dead) return; raf = requestAnimationFrame(frame);
        var dt = lastTs ? (ts - lastTs) / 1000 : 0; lastTs = ts;
        if (document.hidden) { lastTs = 0; return; }
        dt = Math.min(dt, 0.05) * timeScale;
        step(dt); draw(dt);
      }

      /* --- pozadí: pevně vygenerované mraky a hvězdy --- */
      bgRnd = mulberry(20260612);
      clouds = []; for (var ci = 0; ci < 7; ci++) clouds.push({ x: bgRnd(), y: bgRnd(), s: 0.9 + bgRnd() * 0.7, f: 0.16 + bgRnd() * 0.06, a: 0.5 + bgRnd() * 0.15, d: 3 + bgRnd() * 3 });
      for (ci = 0; ci < 6; ci++) clouds.push({ x: bgRnd(), y: bgRnd(), s: 0.55 + bgRnd() * 0.45, f: 0.38 + bgRnd() * 0.1, a: 0.7 + bgRnd() * 0.2, d: 7 + bgRnd() * 5 });
      stars = []; for (ci = 0; ci < 55; ci++) stars.push({ x: bgRnd(), y: bgRnd(), r: 0.6 + bgRnd() * 1.1, a: 0.5 + bgRnd() * 0.5, sp: 1 + bgRnd() * 2, ph: bgRnd() * 6 });

      layout(); reset();
      ro = window.ResizeObserver ? new ResizeObserver(function () { if (!dead && (stage.clientWidth !== W || stage.clientHeight !== H)) { layout(); if (mode === 'over') renderCard(); } }) : null;
      if (ro) ro.observe(stage);
      raf = requestAnimationFrame(frame);

      /* --- zkušební háček (hra na něm nezávisí) --- */
      /* zkušební háček jen ve zkušebním režimu (?dev) — v ostré appce neexistuje */
      if (/[?&]dev\b/.test(location.search)) window.__vezTest = {
        get: function () { var tp = L.tower[L.tower.length - 1]; return { mode: mode, n: L.n, s: L.cur.s, dir: L.cur.dir, v: L.cur.v, w: L.cur.w, prevX: tp.x, prevW: tp.w, streak: L.streak, range: RANGE, tol: TOL, T: T, tower: L.tower.map(function (b) { return [b.x, b.w]; }), cuts: cuts.length, cardShown: !!cardShown, submitted: submitted, passedOther: passedOther, passedMine: passedMine, scale: C.z, W: W, H: H, Wb: Wb, bh: bh }; },
        /* za kolik herních sekund bude blok přesně nad spodním */
        eta: function (offsetMs) { var c = L.cur, s = c.s, v = c.v; var t = (c.dir * s < 0) ? Math.abs(s) / v : ((RANGE - Math.abs(s)) + RANGE) / v; return t + (offsetMs || 0) / 1000; },
        timeScale: function (k) { timeScale = k; },
        setRnd: function (sd) { rnd = mulberry(sd); },
        sim: function (sigma, games, sd) { var r = mulberry(sd || 1), out = []; for (var i = 0; i < games; i++) out.push(simGame(sigma, r)); return out; },
        tap: function () { drop(); },
        auto: function (sigmaMs, maxFloors) { auto = sigmaMs === null ? null : { sigma: sigmaMs, max: maxFloors === undefined ? 1e9 : maxFloors, cur: null, t: 0 }; },
        logicCounts: function () { return { cuts: cuts.length, parts: parts.length, rings: rings.length }; },
        isRaf: function () { return raf; }
      };

      return {
        update: function (inf) { info = inf; },
        destroy: function () {
          dead = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect();
          stage.removeEventListener('pointerdown', onDown); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis);
          try { delete window.__vezTest; } catch (e) { window.__vezTest = undefined; }
        }
      };
    }
  });
})();
