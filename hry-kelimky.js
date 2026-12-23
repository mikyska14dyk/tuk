/* Kelímky — pong o kelímky (viz hry/SPEC.md). Canvas = stůl, kelímky, míček; DOM = HUD. */
(function () {
  'use strict';

  /* ---------- svět: x ∈ [-.5,.5] šířka stolu, d ∈ [0,D] vzdálenost od hráče, h výška ---------- */
  var D = 1.5, K = 0.47, VK = 0.5;
  var R = 0.094, RB = 0.045, HC = 0.19, DX = 0.214, DZ = 0.196, DBACK = 1.3;
  var HIT_X = 0.086, HIT_D = 0.098;           // zóna zásahu (elipsa ≈ ústí kelímku) — viz ladění v hlášení
  var START_D = -0.14, START_H = 0.10;
  var FLIGHT = 700;
  /* převod švihu na dopad: délka (px) a rychlost puštění (px/ms, posledních ~80 ms) → síla 0..1 → dálka */
  var G_L0 = 90, G_L1 = 300, G_V0 = 0.8, G_V1 = 5.5, G_WS = 0.5, DLO = 0.55, DHI = 1.76;
  var TUNE = { few: 3, slope: 0.12 };           // při ≤ few kelímcích je zásah shovívavější (zoneK)
  var ROWS = [4, 3, 2, 1];
  var CUPS = [];
  (function () { for (var r = 0, k = 0; r < 4; r++) for (var j = 0; j < ROWS[r]; j++, k++) CUPS.push({ x: (j - (ROWS[r] - 1) / 2) * DX, d: DBACK - r * DZ }); })();
  var FULL = 1023, XK = 1.6;   // boční výchylka dopadu = XK · (d − START_D) · tan(úhel) — stejná obtížnost na všech zařízeních
  var CREAM = '#FFF1DA';

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function bits(m) { var n = 0; while (m) { n += m & 1; m >>= 1; } return n; }
  function hx(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mixc(a, b, t, al) { var x = hx(a), y = hx(b); return 'rgba(' + Math.round(x[0] + (y[0] - x[0]) * t) + ',' + Math.round(x[1] + (y[1] - x[1]) * t) + ',' + Math.round(x[2] + (y[2] - x[2]) * t) + ',' + (al === undefined ? 1 : al) + ')'; }
  function hitMaskOf(th) { var m = 0; th.forEach(function (t) { if (t[2] >= 0) m |= 1 << t[2]; }); return m; }
  function hitsOf(th) { return th.filter(function (t) { return t[2] >= 0; }).length; }
  function zoneK(n) { return n > TUNE.few ? 1 : 1 + TUNE.slope * (TUNE.few + 1 - n); }   // 3 → 1.12, 2 → 1.24, 1 → 1.36
  function hitTest(x, d, mask) {
    var best = -1, bv = 1, zk = zoneK(bits(mask));
    for (var i = 0; i < 10; i++) {
      if (!(mask >> i & 1)) continue;
      var a = (x - CUPS[i].x) / (HIT_X * zk), b = (d - CUPS[i].d) / (HIT_D * zk), q = a * a + b * b;
      if (q < bv) { bv = q; best = i; }
    }
    return best;
  }
  function apex(dl) { return 0.55 + 0.25 * clamp(dl, 0.4, 1.8); }
  function sAt(d) { return 1 / (1 + K * d / D); }
  /* krok toho, co se děje po hodu: 'win' | 'bonus' | 'end' | 'next' */
  function stepOf(th, oppMask) {
    if (!oppMask) return 'win';
    if (th.length === 2 && hitsOf(th) === 2) return 'bonus';
    if (th.length >= 4 || th.length === 2) return 'end';
    return 'next';
  }
  function cupWord(n) { return n === 1 ? 'kelímek' : (n >= 2 && n <= 4 ? 'kelímky' : 'kelímků'); }

  /* ---------- dohra míčku po dopadu (deterministická, předpočítaná) ---------- */
  function simRoll(th, mask) {
    var T = FLIGHT / 1000, xl = th[0] / 1000, dl = th[1] / 1000, Hp = apex(dl);
    var vx = xl / T, vd = (dl - START_D) / T, vh0 = 4 * Hp / T, g = 8 * Hp / (T * T);
    var on = Math.abs(xl) <= 0.5 && dl >= 0 && dl <= D, vh;
    if (on) { vx *= 0.34; vd *= 0.34; vh = 0.42 * vh0; } else vh = -vh0 * 0.9;
    var x = xl, d = dl, h = 0, t = 0, dt = 1 / 60, pts = [[x, d, h]], events = [], lastBump = {}, fell = false;
    for (var step = 0; step < 150; step++) {
      t += dt; vh -= g * dt; h += vh * dt; x += vx * dt; d += vd * dt;
      if (on && (Math.abs(x) > 0.5 || d < 0 || d > D)) on = false;
      if (on && h <= 0 && vh < 0) { h = 0; vh = -vh * 0.42; vx *= 0.72; vd *= 0.72; if (vh < 0.25) vh = 0; }
      if (on && h < 0.002 && vh === 0) { var f = Math.exp(-2.6 * dt); vx *= f; vd *= f; }
      if (on && h < HC * 0.9) {
        for (var i = 0; i < 10; i++) {
          if (!(mask >> i & 1)) continue;
          var ddx = x - CUPS[i].x, ddd = d - CUPS[i].d, dist = Math.sqrt(ddx * ddx + ddd * ddd), mn = R + RB * 0.9;
          if (dist < mn && dist > 1e-6) {
            var nx = ddx / dist, nd = ddd / dist, vn = vx * nx + vd * nd;
            x = CUPS[i].x + nx * mn; d = CUPS[i].d + nd * mn;
            if (vn < 0) { vx -= 1.55 * vn * nx; vd -= 1.55 * vn * nd; }
            if (!lastBump[i] || t - lastBump[i] > 0.25) { lastBump[i] = t; events.push({ t: t, cup: i, first: !events.length }); if (h < 0.03 && vh <= 0.2) vh = 0.8; }
          }
        }
      }
      pts.push([x, d, h]);
      if (!on && h < -0.7) { fell = true; break; }
      if (on && h === 0 && vh === 0 && Math.abs(vx) + Math.abs(vd) < 0.02 && t > 0.25) break;
    }
    return { pts: pts, dt: dt, dur: t, events: events, fell: fell };
  }

  /* ---------- hra ---------- */
  TukGames.register({
    id: 'kelimky', name: 'Kelímky', icon: '🥤',
    blurb: 'Švihni míčkem a vyřaď všech 10 kelímků soupeře.',
    rules: 'Každý má 10 kelímků v trojúhelníku. Na tahu máš 2 hody: švihni míčkem nahoru — směr je zamíření, rychlost a délka švihu určují dálku.\nZasažený kelímek zmizí a už se nestaví zpět.\nPokud trefíš oba hody, dostaneš míčky zpět a házíš ještě dvakrát (jen jednou za tah).\nVyhrává, kdo první vyřadí všech 10 kelímků soupeře.',
    create: function () { return { c: { teri: FULL, miki: FULL }, n: 0, last: null }; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, dead = false;
      var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var dpr = Math.min(window.devicePixelRatio || 1, 2.5);
      var W = 0, H = 0, Ly = null, tableCv = null;
      var KS = 'tuk:kelimky:';
      function ls(k, val) { try { if (val === undefined) return localStorage.getItem(k); if (val === null) localStorage.removeItem(k); else localStorage.setItem(k, val); } catch (e) {} return null; }

      /* ----- DOM ----- */
      var root = el('div', { style: 'position:absolute;inset:0;overflow:hidden;font-family:Inter,system-ui,sans-serif' });
      var room = el('div', { style: 'position:absolute;left:4px;right:4px;top:0;bottom:2px;border-radius:20px;background:radial-gradient(75% 48% at 50% 34%,rgba(255,218,170,.24),rgba(255,218,170,.07) 60%,rgba(255,218,170,0)) #33242A;box-shadow:inset 0 1px 0 rgba(255,255,255,.08),inset 0 -5px 0 rgba(0,0,0,.28);pointer-events:none' });
      var cv = el('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none;-webkit-user-select:none;user-select:none', 'aria-label': 'Stůl s kelímky — švihni míčkem nahoru' });
      var ctx = cv.getContext('2d');
      var hud = el('div', { style: 'position:absolute;left:50%;transform:translateX(-50%);width:100%;max-width:640px;box-sizing:border-box;top:0;padding:8px 10px 0;display:flex;justify-content:space-between;gap:8px;pointer-events:none' });
      var chips = {};
      function mkChip(who, align) {
        var pips = el('div', { style: 'display:flex;gap:2px;margin-top:4px' }), num = el('span', { style: 'font:700 22px/1 Fraunces,Georgia,serif;margin-left:auto' });
        var ps = [];
        for (var i = 0; i < 10; i++) { var p = el('span', { style: 'width:9px;height:11px;display:block;background:#FFF1DA;clip-path:polygon(0 0,100% 0,80% 100%,20% 100%);transition:opacity .25s' }); ps.push(p); pips.appendChild(p); }
        var box = el('div', { style: 'background:' + ui.color(who) + ';color:#fff;border:2px solid transparent;border-radius:14px;padding:5px 10px 8px;box-shadow:inset 0 -4px 0 rgba(0,0,0,.24),0 8px 14px -8px rgba(0,0,0,.8)' }, [
          el('div', { style: 'display:flex;align-items:center;gap:6px;font-size:13px;font-weight:800;letter-spacing:.02em' }, [el('span', { text: ui.names[who] }), num]),
          pips]);
        chips[who] = { box: box, num: num, pips: ps };
        return box;
      }
      hud.appendChild(mkChip(v.me)); hud.appendChild(mkChip(v.other));
      var ballsEl = el('div', { style: 'position:absolute;left:calc(50% - min(50%,320px) + 14px);bottom:14px;display:flex;gap:6px;align-items:center;pointer-events:none;transition:opacity .2s' });
      var ballDots = [0, 1].map(function () { var b = el('span', { style: 'width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,#F1E4D2);border:1px solid #D9C7B2;display:block;transition:opacity .2s,transform .2s' }); ballsEl.appendChild(b); return b; });
      var cap = el('div', { style: 'position:absolute;left:50%;bottom:8px;transform:translateX(-50%);width:max-content;box-sizing:border-box;max-width:calc(100% - 100px);text-align:center;font-size:12px;line-height:1.3;font-weight:600;color:#F6EADB;background:rgba(24,15,19,.82);border-radius:12px;padding:3px 10px;pointer-events:none;opacity:0;transition:opacity .25s;white-space:normal' });
      var banner = el('div', { style: 'position:absolute;left:50%;top:44%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;white-space:nowrap;background:#E8B23A;color:#2B1E22;border:3px solid #FFE3A0;border-radius:18px;padding:10px 20px;font:700 30px/1.1 Fraunces,Georgia,serif;box-shadow:inset 0 -5px 0 rgba(0,0,0,.2),0 18px 30px -10px rgba(0,0,0,.85)' });
      var skipEl = el('button', { type: 'button', 'aria-label': 'Přeskočit přehrání', style: 'position:absolute;right:calc(50% - min(50%,320px) + 12px);bottom:10px;min-height:44px;min-width:104px;padding:0 16px;border-radius:22px;border:1px solid #EFE2DC;background:rgba(255,255,255,.94);color:#8F2F4C;font:600 14px Inter,system-ui,sans-serif;display:none;align-items:center;justify-content:center;gap:6px;box-shadow:0 8px 18px -12px rgba(43,30,34,.55);cursor:pointer;touch-action:manipulation', text: 'Přeskočit ⏭' });
      skipEl.addEventListener('click', function (e) { e.preventDefault(); endReplay(); });
      root.appendChild(room); root.appendChild(cv); root.appendChild(hud); root.appendChild(ballsEl); root.appendChild(cap); root.appendChild(banner); root.appendChild(skipEl); stage.appendChild(root);

      /* ----- stav zobrazení ----- */
      var vis = { teri: v.state.c.teri, miki: v.state.c.miki };
      var mode = 'throw', modeT0 = -9999;
      var actor = null, ghosts = [], parts = [], floats = [], bumps = {}, timers = [];
      var pulseT0 = -9999, hintN = 0, local = null, committing = false, ballReady = false, popT0 = 0, drag = null, pullX = 0, pullY = 0, replay = null, watch = null /* soupeřův tah naživo: { n, got, i, busy, hold, summary } */, capTimer = 0, lastSig = '', toastAt = 0;
      var seen = parseInt(ls(KS + 'seen:' + v.id + ':' + v.me), 10); if (isNaN(seen)) seen = -1;
      hintN = parseInt(ls(KS + 'hint'), 10) || 0;
      var raf = 0;

      /* ----- rozložení ----- */
      function layout() {
        W = stage.clientWidth; H = stage.clientHeight; if (!W || !H) return false;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        var Wpx = Math.min(W * 0.94, H * 1.08), sF = 1 / (1 + K), s0 = sAt(START_D), c = (s0 - 1) / (1 - sF);
        var ballY = H - 64, yG0 = ballY + START_H * s0 * Wpx * VK;
        var sb = sAt(DBACK), A = ((1 - sb) + R * K / D * sb * sb) / (1 - sF), TOP = 76;
        /* horní řada kelímků i dalekou hranu stolu držíme pod lištou HUD */
        var Ytab = Math.min((yG0 - HC * sb * Wpx * VK - TOP) / (c + A), (yG0 - TOP + 8) / (1 + c), Wpx * 1.5);
        Ly = { W: W, H: H, Wpx: Wpx, sF: sF, Ytab: Ytab, cx: W / 2, yNear: yG0 - Ytab * c, ballY: ballY, kdy: Ytab / (1 - sF) * (K / D) };
        banner.style.top = Math.round(groundY(0.5)) + 'px';
        buildTable(); return true;
      }
      function PR(x, d, h, flip) {
        if (flip) { x = -x; d = D - d; }
        var s = sAt(d);
        return { X: Ly.cx + x * s * Ly.Wpx, Y: Ly.yNear - Ly.Ytab * (1 - s) / (1 - Ly.sF) - h * s * Ly.Wpx * VK, s: s };
      }
      function groundY(d) { var s = sAt(d); return Ly.yNear - Ly.Ytab * (1 - s) / (1 - Ly.sF); }

      function buildTable() {
        tableCv = document.createElement('canvas'); tableCv.width = cv.width; tableCv.height = cv.height;
        var c = tableCv.getContext('2d'); c.scale(dpr, dpr);
        var nl = PR(-0.5, 0, 0), nr = PR(0.5, 0, 0), fr = PR(0.5, D, 0), fl = PR(-0.5, D, 0), th = Ly.Wpx * 0.06;
        function rp(pts, r) {
          c.beginPath();
          for (var i = 0; i < pts.length; i++) {
            var p0 = pts[(i + pts.length - 1) % pts.length], p1 = pts[i], p2 = pts[(i + 1) % pts.length];
            var a = Math.hypot(p1.X - p0.X, p1.Y - p0.Y), b = Math.hypot(p2.X - p1.X, p2.Y - p1.Y), rr = Math.min(r, a / 2, b / 2);
            var sx = p1.X + (p0.X - p1.X) * rr / a, sy = p1.Y + (p0.Y - p1.Y) * rr / a, ex = p1.X + (p2.X - p1.X) * rr / b, ey = p1.Y + (p2.Y - p1.Y) * rr / b;
            if (i === 0) c.moveTo(sx, sy); else c.lineTo(sx, sy);
            c.quadraticCurveTo(p1.X, p1.Y, ex, ey);
          }
          c.closePath();
        }
        var off = function (p, dy) { return { X: p.X, Y: p.Y + dy }; };
        /* stín stolu na podlaze + masivní čelní hrana */
        c.save(); c.shadowColor = 'rgba(0,0,0,.6)'; c.shadowBlur = 24; c.shadowOffsetY = 12;
        rp([off(nl, th), off(nr, th), fr, fl], 12); c.fillStyle = '#4A2C1E'; c.fill(); c.restore();
        var g0 = c.createLinearGradient(0, nl.Y, 0, nl.Y + th); g0.addColorStop(0, '#7A4A2E'); g0.addColorStop(.5, '#5E3722'); g0.addColorStop(1, '#3B2116');
        rp([off(nl, -8), off(nr, -8), off(nr, th), off(nl, th)], 9); c.fillStyle = g0; c.fill();
        /* deska z tmavého dřeva */
        var gt = c.createLinearGradient(0, fl.Y, 0, nl.Y); gt.addColorStop(0, '#7E5138'); gt.addColorStop(.45, '#9A6845'); gt.addColorStop(1, '#8B5B3C');
        rp([nl, nr, fr, fl], 10); c.fillStyle = gt; c.fill();
        c.save(); rp([nl, nr, fr, fl], 10); c.clip();
        var line = function (a, b, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(a.X, a.Y); c.lineTo(b.X, b.Y); c.stroke(); };
        for (var i = 0; i < 6; i++) if (i % 2) { var x0 = -0.5 + i / 6, x1 = x0 + 1 / 6, q0 = PR(x0, 0, 0), q1 = PR(x1, 0, 0), q2 = PR(x1, D, 0), q3 = PR(x0, D, 0); c.beginPath(); c.moveTo(q0.X, q0.Y); c.lineTo(q1.X, q1.Y); c.lineTo(q2.X, q2.Y); c.lineTo(q3.X, q3.Y); c.closePath(); c.fillStyle = 'rgba(48,24,10,.11)'; c.fill(); }
        for (var k = 1; k < 6; k++) { var xx = -0.5 + k / 6; line(PR(xx, 0, 0), PR(xx, D, 0), 'rgba(40,20,8,.42)', 1.4); line(PR(xx + 0.006, 0, 0), PR(xx + 0.006, D, 0), 'rgba(255,220,180,.1)', 1); }
        /* léta: jemné vlnky v prknech (pevné, bez náhody) */
        for (var n = 0; n < 34; n++) {
          var gx = -0.47 + ((n * 37) % 95) / 100, gd = ((n * 53) % 100) / 100 * D, gl = 0.1 + ((n * 29) % 17) / 100;
          var a1 = PR(gx, gd, 0), a2 = PR(gx + 0.012 * ((n % 3) - 1), gd + gl / 2, 0), a3 = PR(gx, gd + gl, 0);
          c.beginPath(); c.moveTo(a1.X, a1.Y); c.quadraticCurveTo(a2.X, a2.Y, a3.X, a3.Y); c.strokeStyle = n % 4 ? 'rgba(45,22,8,.2)' : 'rgba(255,214,170,.13)'; c.lineWidth = 1.1; c.stroke();
        }
        /* lampa nad kelímky a stmívání ke krajům */
        var lc = PR(0, DBACK - 0.3, 0), lg = c.createRadialGradient(lc.X, lc.Y, 0, lc.X, lc.Y, Ly.Wpx * 0.72);
        lg.addColorStop(0, 'rgba(255,224,172,.36)'); lg.addColorStop(.55, 'rgba(255,224,172,.08)'); lg.addColorStop(1, 'rgba(20,8,4,.24)');
        c.fillStyle = lg; c.fillRect(0, 0, W, H);
        c.restore();
        /* lesklá hrana a herní lajna */
        line(off(nl, -7), off(nr, -7), 'rgba(255,226,190,.55)', 1.6);
        line(nl, fl, 'rgba(255,226,190,.28)', 1.6); line(fr, nr, 'rgba(0,0,0,.35)', 2); line(fl, fr, 'rgba(255,226,190,.22)', 1.4);
        var q = 0.035, i1 = PR(-0.5 + q, q + 0.03, 0), i2 = PR(0.5 - q, q + 0.03, 0), i3 = PR(0.5 - q, D - q, 0), i4 = PR(-0.5 + q, D - q, 0);
        c.beginPath(); c.moveTo(i1.X, i1.Y); c.lineTo(i2.X, i2.Y); c.lineTo(i3.X, i3.Y); c.lineTo(i4.X, i4.Y); c.closePath(); c.strokeStyle = 'rgba(255,238,212,.34)'; c.lineWidth = 2; c.stroke();
      }

      /* ----- kreslení ----- */
      function ease(t) { t = clamp(t, 0, 1); return 1 - Math.pow(1 - t, 3); }
      function drawBall(X, Y, r, alpha) {
        if (r < 0.5 || alpha <= 0) return;
        ctx.save(); ctx.globalAlpha *= alpha;
        var g = ctx.createRadialGradient(X - r * .36, Y - r * .44, r * .06, X - r * .08, Y - r * .1, r * 1.12);
        g.addColorStop(0, '#FFFFFF'); g.addColorStop(.5, '#FBF1E2'); g.addColorStop(.82, '#DCC6A6'); g.addColorStop(1, '#9E8266');
        ctx.beginPath(); ctx.arc(X, Y, r, 0, 6.2832); ctx.fillStyle = g; ctx.fill();
        ctx.beginPath(); ctx.arc(X, Y, r * .8, 0.35, 1.9); ctx.lineWidth = Math.max(.8, r * .09); ctx.strokeStyle = 'rgba(255,214,168,.55)'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(X - r * .36, Y - r * .44, r * .2, r * .13, -0.6, 0, 6.2832); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
      }
      function ballPose(a, now) {
        var t = (now - a.t0) * (a.k || 1); if (t < 0) return null;
        var th = a.th, xl = th[0] / 1000, dl = th[1] / 1000, Hp = apex(dl);
        if (t < FLIGHT) {
          var u = t / FLIGHT, hEnd = th[2] >= 0 ? HC : 0;
          var o = 1 - clamp(u / 0.3, 0, 1);
          return { x: xl * u, d: START_D + (dl - START_D) * u, h: START_H * (1 - u) + hEnd * u + 4 * Hp * u * (1 - u), alpha: 1, offX: a.offX * o, offY: a.offY * o, flight: true };
        }
        var e = t - FLIGHT;
        if (th[2] >= 0) {
          var c = CUPS[th[2]], w = ease(e / 200);
          return { x: xl + (c.x - xl) * w, d: dl + (c.d - dl) * w, h: HC - (HC - 0.0) * w, alpha: e > 280 ? 0 : 1, sink: th[2], offX: 0, offY: 0 };
        }
        var p = a.path, idx = e / 1000 / p.dt, i0 = Math.floor(idx);
        if (i0 >= p.pts.length - 1) { var lp = p.pts[p.pts.length - 1], rest = e / 1000 - p.dur; return { x: lp[0], d: lp[1], h: lp[2], alpha: p.fell ? 0 : clamp(1 - (rest - 0.2) / 0.3, 0, 1), offX: 0, offY: 0, still: true }; }
        var f = idx - i0, A = p.pts[i0], B = p.pts[i0 + 1];
        var h = A[2] + (B[2] - A[2]) * f;
        return { x: A[0] + (B[0] - A[0]) * f, d: A[1] + (B[1] - A[1]) * f, h: h, alpha: h < 0 ? clamp(1 + h / 0.5, 0, 1) : 1, offX: 0, offY: 0 };
      }

      function drawCup(i, owner, flip, ex, now) {
        var c = CUPS[i], p = PR(c.x, c.d, 0, flip), X = p.X, Y = p.Y, sc = p.s * Ly.Wpx, dy = Ly.kdy * p.s * p.s;
        var rx = R * sc, ry = R * dy, rbx = rx * 0.64, rby = ry * 0.64, hp = HC * sc * VK * (ex.scale || 1);
        var col = ui.color(owner);
        ctx.save();
        ctx.globalAlpha *= ex.alpha === undefined ? 1 : ex.alpha;
        /* stín na stole (světlo shora zleva) */
        ctx.beginPath(); ctx.ellipse(X + rx * 0.3, Y + ry * 0.16, rx * 1.08, ry * 0.84, 0, 0, 6.2832); ctx.fillStyle = 'rgba(22,8,3,.3)'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(X + rx * 0.06, Y + ry * 0.06, rbx * 1.12, rby * 1.1, 0, 0, 6.2832); ctx.fillStyle = 'rgba(18,6,2,.42)'; ctx.fill();
        var lift = (ex.lift || 0) * sc * VK; Y -= lift; X += (ex.dx || 0) * rx;
        if (ex.rot) { ctx.translate(X, Y); ctx.rotate(ex.rot); ctx.translate(-X, -Y); }
        var Yt = Y - hp;
        var g = ctx.createLinearGradient(X - rx, 0, X + rx, 0);
        g.addColorStop(0, mixc(col, '#1A0C10', .28)); g.addColorStop(.2, mixc(col, '#FFFFFF', .26)); g.addColorStop(.3, mixc(col, '#FFFFFF', .08)); g.addColorStop(.62, col); g.addColorStop(.9, mixc(col, '#1A0C10', .5)); g.addColorStop(1, mixc(col, '#1A0C10', .32));
        var body = function () { ctx.beginPath(); ctx.moveTo(X - rx, Yt); ctx.lineTo(X - rbx, Y); ctx.ellipse(X, Y, rbx, rby, 0, Math.PI, 0, true); ctx.lineTo(X + rx, Yt); ctx.ellipse(X, Yt, rx, ry, 0, 0, Math.PI, false); ctx.closePath(); };
        body(); ctx.fillStyle = g; ctx.fill();
        /* prolisy: stín a pod ním lesk */
        ctx.lineWidth = Math.max(1, rx * 0.055);
        [0.3, 0.64].forEach(function (f) {
          var yy = Y - hp * f, rr = rbx + (rx - rbx) * f, ey = ry * (0.64 + 0.36 * f);
          ctx.strokeStyle = 'rgba(20,6,10,.3)'; ctx.beginPath(); ctx.ellipse(X, yy, rr, ey, 0, 0.06, Math.PI - 0.06, false); ctx.stroke();
          ctx.strokeStyle = 'rgba(255,255,255,.26)'; ctx.beginPath(); ctx.ellipse(X, yy + ctx.lineWidth, rr, ey, 0, 0.1, Math.PI - 0.1, false); ctx.stroke();
        });
        /* vnitřek: bílá stěna, na dně nápoj */
        var gi = ctx.createLinearGradient(X - rx, Yt - ry, X + rx * 0.4, Yt + ry);
        gi.addColorStop(0, '#6E5C55'); gi.addColorStop(.45, '#B3A196'); gi.addColorStop(1, '#F1E7DA');
        ctx.beginPath(); ctx.ellipse(X, Yt, rx, ry, 0, 0, 6.2832); ctx.fillStyle = gi; ctx.fill();
        ctx.save(); ctx.beginPath(); ctx.ellipse(X, Yt, rx * 0.93, ry * 0.91, 0, 0, 6.2832); ctx.clip();
        var ly = Yt + ry * 0.74;
        ctx.beginPath(); ctx.ellipse(X, ly, rx * 0.86, ry * 0.86, 0, 0, 6.2832); ctx.fillStyle = '#C8861F'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(X, ly + ry * 0.1, rx * 0.62, ry * 0.56, 0, 0, 6.2832); ctx.fillStyle = '#E3A634'; ctx.fill();
        ctx.beginPath(); ctx.ellipse(X - rx * 0.24, ly - ry * 0.14, rx * 0.24, ry * 0.11, -0.2, 0, 6.2832); ctx.fillStyle = 'rgba(255,244,214,.75)'; ctx.fill();
        if (ex.ball) drawBall(ex.ball.X, ex.ball.Y - lift, ex.ball.r, 1);
        ctx.restore();
        /* ohnutý lem v barvě hráče, na hraně tenký lesk */
        ctx.beginPath(); ctx.ellipse(X, Yt, rx, ry, 0, 0, 6.2832); ctx.lineWidth = Math.max(2.4, rx * 0.2); ctx.strokeStyle = mixc(col, '#FFFFFF', .12); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(X, Yt, rx * 1.05, ry * 1.06, 0, Math.PI * 0.62, Math.PI * 1.42); ctx.lineWidth = Math.max(1, rx * 0.06); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.stroke();
        ctx.beginPath(); ctx.ellipse(X, Yt, rx * 0.9, ry * 0.88, 0, 0, 6.2832); ctx.lineWidth = Math.max(1, rx * 0.04); ctx.strokeStyle = 'rgba(40,12,18,.35)'; ctx.stroke();
        if (ex.flash > 0) { ctx.beginPath(); ctx.ellipse(X, Yt, rx * 1.02, ry * 1.02, 0, 0, 6.2832); ctx.lineWidth = Math.max(2.4, rx * 0.2); ctx.strokeStyle = 'rgba(255,214,107,' + ex.flash + ')'; ctx.stroke(); }
        if (ex.ring !== undefined) {
          var rt = ex.ring; ctx.beginPath(); ctx.ellipse(X, Yt, rx * (0.6 + rt * 1.3), ry * (0.6 + rt * 1.3), 0, 0, 6.2832);
          ctx.lineWidth = Math.max(1.8, rx * 0.14) * (1 - rt * 0.5); ctx.strokeStyle = 'rgba(255,246,225,' + ((ex.ringA || 0.9) * (1 - rt)) + ')'; ctx.stroke();
        }
        ctx.restore();
        return { X: X, Y: Yt, rx: rx, ry: ry, sc: sc };
      }

      function rrect(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
      /* štítek „čí kelímky": leží na stole před kelímky */
      function drawTag(owner) {
        var txt = mode === 'defend' ? 'Tvoje kelímky' : (owner === 'miki' ? 'Mikiho kelímky' : 'Teriny kelímky'), p = PR(0, 0.27, 0, false), col = ui.color(owner);
        ctx.save(); ctx.font = '700 12px Inter,system-ui,sans-serif'; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        var tw = ctx.measureText(txt).width, w = tw + 26, h = 24, x = p.X - w / 2, y = p.Y - h / 2;
        rrect(x, y + 3, w, h, 8); ctx.fillStyle = 'rgba(20,8,4,.45)'; ctx.fill();
        rrect(x, y, w, h, 8); ctx.fillStyle = col; ctx.fill();
        ctx.fillStyle = '#FFFFFF'; ctx.fillText(txt, x + 13, p.Y + 0.5); ctx.restore();
      }
      /* značka dopadu: prstenec se před dopadem stahuje, po dopadu se rozlétne jako prach */
      function drawLanding(a, now, flip) {
        var lx = a.th[0] / 1000, ld = a.th[1] / 1000; if (Math.abs(lx) > 0.5 || ld < 0 || ld > D) return;
        var t = (now - a.t0) * (a.k || 1), u = t / FLIGHT, sp = PR(lx, ld, 0, flip), rx = RB * sp.s * Ly.Wpx, ratio = Ly.kdy * sp.s / Ly.Wpx, al = 0, r = 0;
        if (u >= 0.35 && u < 1) { var f = (u - 0.35) / 0.65; al = 0.14 + 0.3 * f; r = rx * (2.3 - 1.1 * f); }
        else if (u >= 1 && t - FLIGHT < 380) { var g = (t - FLIGHT) / 380; al = 0.4 * (1 - g); r = rx * (1.2 + 1.9 * ease(g)); }
        if (al <= 0) return;
        ctx.beginPath(); ctx.ellipse(sp.X, sp.Y, r, r * ratio, 0, 0, 6.2832); ctx.lineWidth = Math.max(1.4, rx * 0.3); ctx.strokeStyle = 'rgba(255,236,204,' + Math.min(1, al * 1.5) + ')'; ctx.stroke();
      }
      function wobble(t, A) { return A * Math.exp(-5 * t) * Math.sin(32 * t); }

      function draw(now) {
        if (!Ly) return;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, W, H);
        var mt = clamp((now - modeT0) / 380, 0, 1), fa = ease(mt);
        ctx.save(); ctx.globalAlpha = fa;
        var zs = (mt < 1 ? 0.965 + 0.035 * fa : 1) * (1 + 0.022 * Math.sin(Math.PI * clamp((now - pulseT0) / 340, 0, 1)));
        if (zs !== 1) { ctx.translate(W / 2, H * 0.6); ctx.scale(zs, zs); ctx.translate(-W / 2, -H * 0.6); }
        ctx.drawImage(tableCv, 0, 0, W, H);
        var owner = mode === 'throw' ? v.other : v.me, flip = false, mask = vis[owner];   /* obránce vidí svůj stojan ze strany hodícího → stejná scéna, stejná velikost */
        var pose = actor && actor.owner === owner && actor.flip === flip ? ballPose(actor, now) : null;
        if (mask) drawTag(owner);
        if (pose && actor.th) drawLanding(actor, now, flip);
        /* stín míčku */
        if (pose && pose.h >= -0.001 && Math.abs(pose.x) <= 0.5 && pose.d >= 0 && pose.d <= D) {
          var sp = PR(pose.x, pose.d, 0, flip), shA = 0.55 * (1 - clamp(pose.h * 0.7, 0, 0.75)) * pose.alpha, sr = RB * sp.s * Ly.Wpx;
          ctx.beginPath(); ctx.ellipse(sp.X, sp.Y, sr * (1 + pose.h * 0.5), sr * 0.55, 0, 0, 6.2832); ctx.fillStyle = 'rgba(16,5,2,' + shA + ')'; ctx.fill();
        }
        /* kelímky + míček seřazené do hloubky */
        var items = [], i;
        for (i = 0; i < 10; i++) if (mask >> i & 1) items.push({ k: 'cup', i: i, z: flip ? D - CUPS[i].d : CUPS[i].d });
        ghosts.forEach(function (gh) { if (gh.owner === owner) items.push({ k: 'ghost', g: gh, i: gh.i, z: flip ? D - CUPS[gh.i].d : CUPS[gh.i].d }); });
        if (pose && pose.sink === undefined || (pose && pose.sink !== undefined && pose.alpha < 1)) items.push({ k: 'ball', z: (flip ? D - pose.d : pose.d) - 0.9 * Math.max(0, pose.h) });
        items.sort(function (a, b) { return b.z - a.z; });
        items.forEach(function (it) {
          if (it.k === 'cup') {
            var ex = {}, bt = bumps[owner + ':' + it.i];
            if (bt !== undefined) { var s = (now - bt) / 1000; if (s < 0.9 && !still) ex.rot = wobble(s, 0.15); if (s >= 0 && s < 0.38) { ex.ring = s / 0.38; ex.ringA = 0.8; } if (s >= 0 && s < 0.3) ex.flash = 1 - s / 0.3; }
            if (pose && pose.sink === it.i) { var sp2 = PR(pose.x, pose.d, pose.h, flip); ex.ball = { X: sp2.X, Y: sp2.Y, r: RB * sp2.s * Ly.Wpx }; }
            drawCup(it.i, owner, flip, ex, now);
          } else if (it.k === 'ghost') {
            var gh = it.g, t = (now - gh.t0) / 1000, ex2 = { rot: still ? 0 : wobble(t, 0.2), flash: Math.max(0, 1 - t / 0.35) };
            if (t > 0.42) { var f = clamp((t - 0.42) / 0.36, 0, 1), side = CUPS[it.i].x < 0 ? -1 : 1; ex2.alpha = 1 - f * f; if (!still) { ex2.lift = 0.34 * Math.sin(f * 1.9); ex2.dx = side * 3.2 * f * f; ex2.rot = side * 0.75 * f; } }
            if (t >= 0 && t < 0.55 && !still) ex2.ring = t / 0.55;
            if (pose && pose.sink === it.i && pose.alpha > 0) { var sp3 = PR(pose.x, pose.d, pose.h, flip); ex2.ball = { X: sp3.X, Y: sp3.Y, r: RB * sp3.s * Ly.Wpx }; }
            if (t < 0.8) drawCup(it.i, owner, flip, ex2, now);
          } else if (pose) {
            var bp = PR(pose.x, pose.d, pose.h, flip);
            if (pose.flight && !still) for (var tk = 3; tk >= 1; tk--) {
              var q = ballPose(actor, now - tk * 24); if (!q || !q.flight) continue;
              var qp = PR(q.x, q.d, q.h, flip);
              drawBall(qp.X + q.offX, qp.Y + q.offY, RB * qp.s * Ly.Wpx * (1 + 0.45 * Math.max(0, q.h)) * (1 - tk * 0.12), 0.34 - tk * 0.09);
            }
            drawBall(bp.X + pose.offX, bp.Y + pose.offY, RB * bp.s * Ly.Wpx * (1 + 0.45 * Math.max(0, pose.h)), pose.alpha);
          }
        });
        /* částice, plovoucí texty */
        parts.forEach(function (p) {
          var t = (now - p.t0) / 1000; if (t < 0) return;
          var life = t / p.life; if (life >= 1) return;
          ctx.beginPath(); ctx.arc(p.x + p.vx * t, p.y + p.vy * t + 0.5 * p.g * t * t, p.r * (1 - life * 0.4), 0, 6.2832); ctx.fillStyle = p.c; ctx.globalAlpha = fa * (1 - life); ctx.fill();
        });
        ctx.globalAlpha = fa;
        floats.forEach(function (f) {
          var t = (now - f.t0) / 800; if (t < 0 || t >= 1) return;
          ctx.globalAlpha = fa * (1 - t * t); ctx.font = '800 ' + Math.round(22 * (still ? 1 : 1 + 0.5 * Math.max(0, 1 - t * 6))) + 'px Inter,system-ui,sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round'; ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(43,30,34,.85)'; ctx.fillStyle = '#FFE08A';
          var fy = Math.max(f.y - 10, 104) - 24 * ease(t); ctx.strokeText(f.text, f.x, fy); ctx.fillText(f.text, f.x, fy);
        });
        ctx.restore();
        /* odpočívající míček + zaměřovač */
        if (mode === 'throw' && ballReady && !actor && local && !local.finished) {
          var s0 = sAt(START_D), br = RB * s0 * Ly.Wpx, bx = Ly.cx, by = Ly.ballY;
          var pp = clamp((now - popT0) / 300, 0, 1), sc2 = pp < 1 ? 1 + 2.70158 * Math.pow(pp - 1, 3) + 1.70158 * Math.pow(pp - 1, 2) : 1;
          if (drag) {
            var aim = aimOf(drag);
            if (aim) {
              var gp = PR(XK * (1.1 - START_D) * Math.tan(aim.theta), 1.1, 0, false), gdx = gp.X - bx, gdy = gp.Y - by, gl = Math.hypot(gdx, gdy), dxv = gdx / gl, dyv = gdy / gl;
              for (var k = 1; k <= 9; k++) {
                var dist = br * 1.7 + k * Ly.H * 0.042; ctx.beginPath(); ctx.arc(bx + dxv * dist + pullX, by + dyv * dist + pullY, 2.6 - k * 0.12, 0, 6.2832);
                ctx.fillStyle = 'rgba(255,241,218,' + (0.9 - k * 0.075) + ')'; ctx.fill();
              }
            }
          }
          if (!drag && hintN < 3) {
            var ph = (now % 1500) / 1500;
            for (var hk = 0; hk < 4; hk++) { var hp = clamp(ph * 1.25 - hk * 0.12, 0, 1); if (hp > 0 && hp < 1) { ctx.beginPath(); ctx.arc(bx, by - br * 1.5 - hp * Ly.H * 0.3, 3.2 - hk * 0.4, 0, 6.2832); ctx.fillStyle = 'rgba(255,241,218,' + (0.75 * Math.sin(hp * Math.PI)) + ')'; ctx.fill(); }
            }
          }
          ctx.beginPath(); ctx.ellipse(bx + pullX * 0.5, groundY(START_D) - 2 + pullY * 0.2, br * 0.95, br * 0.4, 0, 0, 6.2832); ctx.fillStyle = 'rgba(10,3,3,.45)'; ctx.fill();
          drawBall(bx + pullX, by + pullY, br * Math.max(sc2, 0.01) * (drag ? 1.08 : 1), 1);
        }
      }

      /* ----- smyčka ----- */
      function active(now) {
        return actor || ghosts.length || parts.length || floats.length || timers.length || drag || (now - modeT0 < 420) || (now - pulseT0 < 360) || (hintN < 3 && ballReady && mode === 'throw' && local && !local.finished) || (ballReady && now - popT0 < 320) || Object.keys(bumps).length;
      }
      function frame() {
        raf = 0; if (dead) return;
        var now = performance.now();
        /* časovače */
        var due = timers.filter(function (t) { return t.t <= now; });
        if (due.length) { timers = timers.filter(function (t) { return t.t > now; }); due.sort(function (a, b) { return a.t - b.t; }).forEach(function (t) { if (!dead) t.f(); }); }
        /* události míčku */
        if (actor) {
          var a = actor, e = (now - a.t0) * (a.k || 1);
          while (a.events.length && a.events[0].t <= e) { var ev = a.events.shift(); ev.f(); }
          if (e >= a.endT && !a.ended) { a.ended = true; actor = null; var cb = a.onEnd; if (cb) cb(); }
        }
        ghosts = ghosts.filter(function (g) { return now - g.t0 < 900; });
        parts = parts.filter(function (p) { return now - p.t0 < p.life * 1000 + 40; });
        floats = floats.filter(function (f) { return now - f.t0 < 820; });
        Object.keys(bumps).forEach(function (k) { if (now - bumps[k] > 950) delete bumps[k]; });
        draw(now);
        if (active(now) && !dead) raf = requestAnimationFrame(frame);
      }
      function kick() { if (!raf && !dead) raf = requestAnimationFrame(frame); }
      function later(ms, f) { timers.push({ t: performance.now() + ms, f: f }); kick(); }

      /* ----- HUD ----- */
      function paintHud() {
        [v.me, v.other].forEach(function (who) {
          var m = vis[who], c = chips[who], n = bits(m);
          c.num.textContent = String(n);
          c.pips.forEach(function (p, i) { var on = m >> i & 1; p.style.opacity = on ? '1' : '.24'; });
        });
        var own = mode === 'throw' ? v.other : v.me;
        [v.me, v.other].forEach(function (who) { chips[who].box.style.borderColor = who === own ? '#FBF1E4' : 'transparent'; });
        skipEl.style.display = replay ? 'flex' : 'none'; cap.style.maxWidth = replay ? 'calc(100% - 140px)' : 'calc(100% - 100px)'; cap.style.left = replay ? 'calc(50% - min(50%,320px) + 12px)' : '50%'; cap.style.transform = replay ? 'none' : 'translateX(-50%)'; cap.style.textAlign = replay ? 'left' : 'center';
        var show = mode === 'throw' && local && !local.finished && !v.done && !replay;
        ballsEl.style.opacity = show ? '1' : '0';
        if (local) {
          var phaseLeft = local.th.length < 2 ? 2 - local.th.length : (local.th.length < 4 && stepOf(local.th.slice(0, 2), 1) === 'bonus' ? 4 - local.th.length : 0);
          ballDots.forEach(function (b, i) { var on = i < phaseLeft; b.style.opacity = on ? '1' : '.22'; b.style.transform = on ? 'scale(1)' : 'scale(.7)'; });
        }
      }
      function setCap(text, ms) {
        clearTimeout(capTimer);
        if (!text) { cap.style.opacity = '0'; return; }
        cap.textContent = text; cap.style.opacity = '1';
        if (ms) capTimer = setTimeout(function () { autoCap(); }, ms);
      }
      function autoCap() {
        if (dead) return;
        var o = v.names[v.other];
        if (replay) { setCap(o + ' hází na tvoje kelímky…'); return; }
        if (watch) { if (!watch.summary) setCap(o + ' hází na tvoje kelímky…'); return; }
        if (v.done) { setCap(''); return; }
        if (!v.myTurn) { setCap('Čeká se na ' + (v.other === 'teri' ? 'Teri' : 'Mikiho') + '.'); return; }
        if (ballReady && hintN < 4) setCap('Švihni míčkem nahoru ↑'); else setCap('');
      }
      function showBanner(text) {
        banner.textContent = text;
        banner.animate(still ? [{ opacity: 0 }, { opacity: 1, offset: .15 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translate(-50%,-50%) scale(.45) rotate(-4deg)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.14) rotate(1.5deg)', offset: .22 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1) rotate(0)', offset: .38 }, { opacity: 1, transform: 'translate(-50%,-52%) scale(1)', offset: .72 }, { opacity: 0, transform: 'translate(-50%,-66%) scale(.96)' }], { duration: 1000, easing: 'cubic-bezier(.2,.8,.3,1)' });
      }
      function burst(X, Y, n, cols, spd, life) {
        if (still) return;
        var now = performance.now();
        for (var i = 0; i < n; i++) { var a = Math.random() * 6.2832, sp = spd * (0.4 + Math.random() * 0.8); parts.push({ x: X, y: Y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - spd * 0.5, g: spd * 2.2, r: 2.2 + Math.random() * 2.2, c: cols[i % cols.length], t0: now, life: life * (0.7 + Math.random() * 0.6) }); }
        kick();
      }
      /* cákanec z kelímku: kapky vystříknou vzhůru a spadnou */
      function splash(X, Y, k) {
        if (still) return;
        var now = performance.now(), cols = ['#F2B944', '#FFD77A', '#FFF6E4', '#D9951F'];
        for (var i = 0; i < 24; i++) { var a = -1.5708 + (Math.random() - 0.5) * 2.1, sp = (130 + Math.random() * 210) * k; parts.push({ x: X + (Math.random() - 0.5) * 18 * k, y: Y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, g: 900 * k, r: (2.2 + Math.random() * 3.2) * k, c: cols[i % cols.length], t0: now, life: 0.45 + Math.random() * 0.3 }); }
        kick();
      }
      function setMode(m) { if (m !== mode) { mode = m; modeT0 = performance.now(); kick(); } paintHud(); }
      function wantMode() { return (replay || watch || (v.done && v.winner !== v.me && v.winner !== 'draw')) ? 'defend' : 'throw'; }

      /* ----- stav tahu: ukládání ----- */
      function tkey() { return KS + 't:' + v.id + ':' + v.me + ':' + v.rev; }
      function saveLocal() { if (local) ls(tkey(), JSON.stringify({ n: local.n, th: local.th })); }
      function clearLocal() { ls(tkey(), null); }
      function cleanOld() {
        try { var pre = KS + 't:' + v.id + ':' + v.me + ':', cur = tkey(); for (var i = localStorage.length - 1; i >= 0; i--) { var k = localStorage.key(i); if (k && k.indexOf(pre) === 0 && k !== cur) localStorage.removeItem(k); } } catch (e) {}
      }
      function markSeen(n) { if (n > seen) { seen = n; ls(KS + 'seen:' + v.id + ':' + v.me, String(n)); } }

      function syncVis() {
        vis.teri = v.state.c.teri; vis.miki = v.state.c.miki;
        if (local && !local.committed) vis[v.other] &= ~hitMaskOf(local.th);
        paintHud(); kick();
      }

      function initLocal() {
        if (local || replay || !v.myTurn || v.done) return;
        local = { n: v.state.n, th: [], finished: false, celebrated: false };
        cleanOld();
        var raw = ls(tkey()), d = null; try { d = raw ? JSON.parse(raw) : null; } catch (e) { d = null; }
        if (d && d.n === local.n && Array.isArray(d.th) && d.th.length <= 4) local.th = d.th;
        syncVis();
        if (local.th.length) {
          var st = stepOf(local.th, vis[v.other]);
          if (st === 'win' || st === 'end') { local.finished = true; later(200, tryCommit); }
          else { local.celebrated = st === 'bonus' || local.th.length > 2; readyBall(); }
        } else readyBall();
        paintHud();
      }
      function readyBall() { ballReady = true; popT0 = performance.now(); autoCap(); kick(); paintHud(); }

      /* ----- házení ----- */
      function canThrow() { return !!(v.myTurn && !v.done && local && !local.finished && ballReady && !actor && !replay && mode === 'throw' && Ly); }
      function aimOf(dr) {
        var a = dr.pts[0], b = dr.pts[dr.pts.length - 1], dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy);
        if (len < 10 || dy > -len * 0.2) return null;
        return { theta: clamp(Math.atan2(dx, -dy), -0.9, 0.9), len: len };
      }
      function throwFrom(theta, p) {
        var d = DLO + p * (DHI - DLO);
        return { x: clamp(XK * (d - START_D) * Math.tan(theta), -0.95, 0.95), d: d };
      }
      /* css px jsou na telefonu i iPadu zhruba fyzické → jednotka švihu se jen mírně zvětšuje s plochou */
      function devUnit() { return clamp(Math.pow(Math.min(W, H) / 375, 0.4), 1, 1.25); }
      /* pts: [{x,y,t(ms)}]; rychlost = nejlepší okno ≤ 80 ms končící v posledních 100 ms (snese krátkou pauzu před zvednutím) */
      function measure(pts) {
        var n = pts.length, last = pts[n - 1], first = pts[0], len = Math.hypot(last.x - first.x, last.y - first.y), best = 0, k, j;
        for (k = n - 1; k > 0 && last.t - pts[k].t <= 100; k--) {
          j = k; while (j > 0 && pts[k].t - pts[j - 1].t <= 80) j--;
          if (j === k) continue;
          var dt = Math.max(pts[k].t - pts[j].t, 12), sp = Math.hypot(pts[k].x - pts[j].x, pts[k].y - pts[j].y) / dt;
          if (k === n - 1) sp = Math.max(sp, 0); else sp *= 0.92;     // okno před koncem lehce znevýhodněno
          if (sp > best) best = sp;
        }
        if (!best && n > 1) best = len / Math.max(last.t - first.t, 12);
        return { len: len, v: best };
      }
      function powerOf(len, v, us) {
        return G_WS * clamp((v / us - G_V0) / (G_V1 - G_V0), 0, 1) + (1 - G_WS) * clamp((len / us - G_L0) / (G_L1 - G_L0), 0, 1);
      }
      function ptOf(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, t: e.timeStamp || performance.now() }; }
      cv.addEventListener('pointerdown', function (e) {
        e.preventDefault();
        if (replay) { endReplay(); return; }
        if (!canThrow()) { if (!v.myTurn && !v.done && performance.now() - toastAt > 2500) { toastAt = performance.now(); api.toast('Teď hraje ' + v.names[v.other] + '.'); } return; }
        if (drag) return;
        drag = { id: e.pointerId, pts: [ptOf(e)] }; pullX = pullY = 0;
        try { cv.setPointerCapture(e.pointerId); } catch (x) {}
        kick();
      });
      cv.addEventListener('pointermove', function (e) {
        if (!drag || e.pointerId !== drag.id) return; e.preventDefault();
        drag.pts.push(ptOf(e)); if (drag.pts.length > 40) drag.pts.splice(1, 1);
        var a = drag.pts[0], b = drag.pts[drag.pts.length - 1];
        pullX = clamp((b.x - a.x) * 0.12, -16, 16); pullY = clamp((b.y - a.y) * 0.12, -16, 16);
        kick();
      });
      function endDrag(e, cancel) {
        if (!drag || e.pointerId !== drag.id) return;
        var dr = drag; drag = null; pullX = pullY = 0; kick();
        if (cancel) return;
        dr.pts.push(ptOf(e));
        release(dr);
      }
      cv.addEventListener('pointerup', function (e) { endDrag(e, false); });
      cv.addEventListener('pointercancel', function (e) { endDrag(e, true); });
      function release(dr) {
        if (!canThrow()) return;
        var us = devUnit(), m = measure(dr.pts), aim = aimOf(dr);
        if (!aim || m.len < 55 * us || m.v < 0.5) { setCap('Švihni rychleji a nahoru ↑', 1600); return; }
        doThrow(aim.theta, powerOf(m.len, m.v, us));
      }
      function doThrow(theta, p) {
        var land = throwFrom(theta, p), x = Math.round(land.x * 1000), d = Math.round(land.d * 1000);
        var hit = hitTest(x / 1000, d / 1000, vis[v.other]), th = [x, d, hit];
        local.th.push(th); saveLocal();
        hintN++; ls(KS + 'hint', String(hintN));
        ballReady = false; setCap(''); api.haptic(6); paintHud();
        if (api.link) api.link.send('throw', { n: v.state.n, k: local.th.length - 1, th: th.slice() });
        playThrow(th, { owner: v.other, flip: false, mine: true, onEnd: afterThrow });
      }
      function afterThrow() {
        if (dead || !local) return;
        syncVisSoft();
        var st = stepOf(local.th, vis[v.other]);
        if (st === 'win' || st === 'end') { local.finished = true; paintHud(); later(300, tryCommit); }
        else if (st === 'bonus') {
          if (!local.celebrated) { local.celebrated = true; ballsBack(false); }
          later(150, readyBall); paintHud();
        } else later(70, readyBall);
      }
      function syncVisSoft() { paintHud(); }
      /* „Míčky zpět!": krátký (≈0,6 s) zlatý záblesk — nápis, konfety ze tří míst, puls stolu, míčky v liště zacinkají */
      function ballsBack(theirs) {
        var now = performance.now(), cols = ['#E8B23A', '#FFD77A', '#FFF1DA'];
        showBanner(theirs ? v.names[v.other] + ': míčky zpět!' : 'Míčky zpět!'); pulseT0 = now;
        [[-0.3, 0.95], [0, 1.1], [0.3, 0.95]].forEach(function (q, i) { var b = PR(q[0], q[1], 0.15, false); setTimeout(function () { if (!dead) burst(b.X, b.Y, 8, cols, 190, 0.75); }, i * 70); });
        api.haptic(26); setTimeout(function () { api.haptic(16); }, 90);
        if (!theirs && !still) ballDots.forEach(function (b, i) { b.animate([{ transform: 'scale(.4)', boxShadow: '0 0 0 0 rgba(232,178,58,.9)' }, { transform: 'scale(1.7)', boxShadow: '0 0 0 7px rgba(232,178,58,0)', offset: .5 }, { transform: 'scale(1)', boxShadow: '0 0 0 0 rgba(232,178,58,0)' }], { duration: 520, delay: 120 + i * 110, easing: 'ease-out', fill: 'backwards' }); });
      }

      /* přehrání jednoho hodu (můj i soupeřův) */
      function playThrow(th, o) {
        var now = performance.now(), a = { th: th, owner: o.owner, flip: o.flip, t0: now + (o.delay || 0), k: o.k || 1, events: [], onEnd: o.onEnd, offX: o.offX || 0, offY: o.offY || 0, ended: false };
        a.path = th[2] >= 0 ? null : simRoll(th, vis[o.owner]);
        if (th[2] >= 0) {
          a.events.push({ t: FLIGHT, f: function () { hitCup(a, th[2], o); } });
          a.endT = FLIGHT + (o.mine ? 360 : 520);
        } else {
          a.path.events.forEach(function (ev) { a.events.push({ t: FLIGHT + ev.t * 1000, f: function () { bumps[o.owner + ':' + ev.cup] = performance.now(); if (ev.first && ev.t < 0.3) rimTink(o, ev.cup); else { api.haptic(8); var bc = PR(CUPS[ev.cup].x, CUPS[ev.cup].d, HC, o.flip); burst(bc.X, bc.Y, 4, ['#FFF6E4', '#FFD77A'], 70 * bc.s, 0.3); } kick(); } }); });
          a.endT = FLIGHT + a.path.dur * 1000 + (a.path.fell ? 160 : 380);
          a.events.push({ t: FLIGHT, f: function () { api.haptic(5); } });
        }
        a.events.sort(function (x, y) { return x.t - y.t; });
        actor = a; kick();
      }
      /* ťuknutí o okraj hned po dopadu = „těsně!" */
      function rimTink(o, i) {
        var c = CUPS[i], p = PR(c.x, c.d, HC, o.flip), now = performance.now();
        floats.push({ text: 'Těsně!', x: p.X, y: p.Y - 6, t0: now });
        burst(p.X, p.Y, 7, ['#FFF6E4', '#FFFFFF', '#E8B23A'], 85 * p.s * 1.4, 0.45);
        api.haptic(14); kick();
      }
      function hitCup(a, i, o) {
        var now = performance.now();
        vis[o.owner] &= ~(1 << i); ghosts.push({ owner: o.owner, i: i, t0: now });
        var c = CUPS[i], p = PR(c.x, c.d, HC, o.flip);
        splash(p.X, p.Y, p.s * 1.35);
        if (o.mine) floats.push({ text: 'Trefa!', x: p.X, y: p.Y, t0: now });
        if (o.mine && local && !local.celebrated && local.th.length === 2 && hitsOf(local.th) === 2 && vis[o.owner]) { local.celebrated = true; ballsBack(false); } else api.haptic(o.mine ? 24 : 18);
        paintHud(); kick();
      }

      /* ----- odeslání tahu ----- */
      function tryCommit() {
        if (dead || committing || !local || !local.finished || !v.myTurn || v.state.n !== local.n) return;
        committing = true;
        var th = local.th.map(function (t) { return t.slice(); }), n0 = local.n;
        Promise.resolve(api.commit(function (s, vw) {
          if (s.n !== n0 || !s.c[vw.other]) return null;
          var hm = hitMaskOf(th);
          if ((s.c[vw.other] & hm) !== hm) return null;
          s.c[vw.other] &= ~hm; s.n = n0 + 1;
          s.last = { by: vw.me, n: s.n, th: th };
          var hits = hitsOf(th), left = bits(s.c[vw.other]), nm = vw.names[vw.me], g = vw.me === 'teri' ? 'a' : '';
          if (!left) return { turn: vw.other, winner: vw.me, push: nm + ' trefil' + g + ' poslední kelímek a vyhrál' + g + '!' };
          var txt = hits ? nm + ' trefil' + g + ' ' + hits + ' ' + cupWord(hits) + (th.length === 4 ? ' (míčky zpět!)' : '') + ', zbývá ti ' + left : nm + ' netrefil' + g + ' nic';
          return { turn: vw.other, push: txt };
        })).then(function (r) {
          committing = false;
          if (dead) return;
          if (r) { markSeen(n0 + 1); clearLocal(); return; }
          if (local && v.myTurn && v.state.n === local.n) later(2500, tryCommit);
        }, function () { committing = false; if (!dead) later(3000, tryCommit); });
      }

      /* ----- přehrání soupeřova tahu (pohled obránce) ----- */
      function startReplay() {
        var s = v.state, last = s.last, th = last.th, me = v.me;
        replay = { n: last.n }; local = null; ballReady = false; drag = null;
        vis[me] = s.c[me] | hitMaskOf(th); setMode('defend'); paintHud(); autoCap();
        var o = v.names[v.other], g = v.other === 'teri' ? 'a' : '';
        var step = function (i) {
          if (dead || !replay || replay.n !== last.n) return;
          if (i >= th.length) {
            var h = hitsOf(th);
            setCap(h ? o + ' trefil' + g + ' ' + h + ' ' + cupWord(h) + '.' : o + ' netrefil' + g + ' nic.');
            later(550, function () { if (replay && replay.n === last.n) endReplay(); });
            return;
          }
          playThrow(th[i], { owner: me, flip: false, mine: false, k: 1.6, onEnd: function () {
            if (i === 1 && th.length > 2) { ballsBack(true); later(500, function () { step(i + 1); }); } else later(80, function () { step(i + 1); });
          } });
        };
        later(150, function () { step(0); });
      }
      function endReplay() {
        if (!replay) return;
        var n = replay.n; replay = null; timers = []; actor = null; ghosts = []; markSeen(n);
        syncVis(); setMode(wantMode());
        initLocal(); autoCap(); paintHud();
      }

      /* ----- soupeřův tah naživo -----
         Hody po drátě jen ukazujeme; platí až uložený stav. Když cokoli nesedí, tah se přehraje normálně. */
      function onThrow(m) {
        if (dead || !Ly || v.done || v.myTurn || replay || !m || m.e !== 'throw' || document.visibilityState === 'hidden') return;
        var n = v.state.n, t = m.th, got = watch ? watch.got : [];
        if (m.n !== n || (watch && watch.n !== n) || m.k !== got.length) return;
        if (!Array.isArray(t) || t.length !== 3 || !t.every(function (a) { return typeof a === 'number' && Math.floor(a) === a; })) return;
        if (Math.abs(t[0]) > 950 || t[1] < Math.round(DLO * 1000) || t[1] > Math.round(DHI * 1000)) return;
        var left = v.state.c[v.me] & ~hitMaskOf(got);
        if (got.length) { var st = stepOf(got, left); if (st !== 'next' && st !== 'bonus') return; }
        if (t[2] !== hitTest(t[0] / 1000, t[1] / 1000, left)) return;
        if (!watch) {
          if (actor) return;
          watch = { n: n, got: [], i: 0, busy: false, hold: false, summary: false };
          vis[v.me] = v.state.c[v.me]; setMode('defend');
          watch.got.push(t.slice()); autoCap(); watch.busy = true;
          var w0 = watch; later(200, function () { if (watch === w0) { w0.busy = false; nextWatch(); } });
          return;
        }
        watch.got.push(t.slice()); nextWatch();
      }
      function nextWatch() {
        var w = watch;
        if (!w || w.busy) return;
        if (w.i >= w.got.length) { if (w.hold) { w.hold = false; reconcile(); } return; }
        w.busy = true; w.summary = false; autoCap();
        var i = w.i;
        playThrow(w.got[i], { owner: v.me, flip: false, mine: false, k: 1.25, onEnd: function () {
          if (watch !== w) return;
          var next = function () { if (watch !== w) return; w.i++; w.busy = false; nextWatch(); };
          var done = w.got.slice(0, i + 1), st = stepOf(done, vis[v.me]);
          if (st === 'bonus') { ballsBack(true); later(500, next); }
          else if (st === 'next') later(80, next);
          else {
            var h = hitsOf(done), o = v.names[v.other], g = v.other === 'teri' ? 'a' : '';
            w.summary = true; setCap(h ? o + ' trefil' + g + ' ' + h + ' ' + cupWord(h) + '.' : o + ' netrefil' + g + ' nic.');
            later(550, next);
          }
        } });
      }
      function dropWatch() {
        if (!watch) return;
        watch = null; timers = []; actor = null; ghosts = [];
        syncVis(); setMode(wantMode());
      }
      function onVis() {
        if (document.visibilityState !== 'hidden' || !watch) return;   // skrytou stránku jsi neviděl
        dropWatch(); reconcile();
      }

      /* ----- aktualizace z hry ----- */
      function sig() { var s = v.state; return [v.rev, v.turn, v.done, v.winner, s.n, s.c.teri, s.c.miki, v.myTurn].join('|'); }
      function reconcile() {
        var s = v.state;
        if (local && s.n !== local.n) { local = null; clearLocal(); ballReady = false; }
        if (s.last && s.last.by === v.me) markSeen(s.last.n);
        if (watch) {
          var w = watch, theirs = !!(s.last && s.last.by !== v.me && s.n === w.n + 1 && s.last.n === s.n);
          if (theirs && (w.busy || w.i < w.got.length)) { w.hold = true; return; }           // nech doletět
          if (theirs && JSON.stringify(w.got) === JSON.stringify(s.last.th)) { markSeen(s.last.n); watch = null; }   // všechno viděno
          else if (s.n === w.n && !v.done) return;                                           // tah ještě běží
          else dropWatch();
        }
        if (!replay && s.last && s.last.by !== v.me && s.last.n > seen) { startReplay(); return; }
        if (replay) return;
        if (!actor) syncVis();
        setMode(wantMode());
        initLocal();
        if (!v.myTurn) ballReady = false;
        autoCap(); paintHud();
      }

      /* ----- start ----- */
      var ro = null;
      function boot() {
        if (!layout()) return;
        if (!ro && window.ResizeObserver) { ro = new ResizeObserver(function () { if (!dead && (stage.clientWidth !== W || stage.clientHeight !== H)) { layout(); kick(); draw(performance.now()); } }); ro.observe(stage); }
        reconcile(); modeT0 = -9999; draw(performance.now()); kick();
      }
      lastSig = sig();
      if (api.link) api.link.on = onThrow;
      document.addEventListener('visibilitychange', onVis);
      if (!layout()) { var tries = 0, wait = function () { if (dead) return; if (layout()) boot(); else if (tries++ < 40) setTimeout(wait, 50); }; wait(); }
      else boot();

      /* ----- zkušební háček (hra na něm nezávisí) ----- */
      if (/[?&]dev(=|&|$)/.test(location.search)) window.__kelimkyTest = {
        info: function () { return { mode: mode, th: local ? local.th : null, vis: { teri: vis.teri, miki: vis.miki }, ballReady: ballReady, busy: !!actor, replay: !!replay, finished: local ? local.finished : null, committing: committing, W: W, H: H, Ly: Ly, seen: seen, myTurn: v.myTurn, turn: v.turn, rev: v.rev, n: v.state.n, last: v.state.last && [v.state.last.by, v.state.last.n], ln: local && local.n, role: v.me, done: v.done }; },
        cup: function (i) { return CUPS[i]; },
        tune: function (o) { for (var k in o) TUNE[k] = o[k]; return TUNE; },
        /* swipe, který míří na (x,d) na světě; vrací souřadnice na stránce */
        swipeFor: function (x, d, ms, dTheta, dP) {
          var p = clamp((d - DLO) / (DHI - DLO) + (dP || 0), 0, 1), us = devUnit();
          var theta = Math.atan(x / (XK * (d - START_D))) + (dTheta || 0);
          var len = (G_L0 + p * (G_L1 - G_L0)) * us, vv = (G_V0 + p * (G_V1 - G_V0)) * us, r = cv.getBoundingClientRect(), sx = r.left + Ly.cx, sy = r.top + Ly.ballY + 12;
          return { sx: sx, sy: sy, ex: sx + Math.sin(theta) * len, ey: sy - Math.cos(theta) * len, ms: ms || len / vv, theta: theta, p: p };
        },
        /* čistý výpočet z bodů [[t_ms,x,y],…] bez vedlejších účinků */
        calc: function (pp, mask) {
          var pts = pp.map(function (a) { return { t: a[0], x: a[1], y: a[2] }; }), dr = { pts: pts }, m = measure(pts), aim = aimOf(dr), us = devUnit();
          if (!aim || m.len < 55 * us || m.v < 0.5) return { ok: false, len: m.len, v: m.v };
          var p = powerOf(m.len, m.v, us), l = throwFrom(aim.theta, p), x = Math.round(l.x * 1000) / 1000, d = Math.round(l.d * 1000) / 1000;
          return { ok: true, len: m.len, v: m.v, p: p, x: x, d: d, theta: aim.theta, hit: mask === undefined ? -1 : hitTest(x, d, mask) };
        },
        /* syntetický „palec": rozmach q 0..1 → délka 120..300 px za 220..100 ms, zrychlující profil, oblouk, šum vzorkování */
        flick: function (q, o) {
          o = o || {}; var rnd = o.rnd || Math.random, us = devUnit();
          function gs() { var u = 0, w = 0; while (!u) u = rnd(); while (!w) w = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(6.2832 * w); }
          var L = (120 + 180 * q) * us * Math.exp(gs() * (o.sL || 0)), dur = (220 - 120 * q) * Math.exp(gs() * (o.sD || 0)), th = (o.theta || 0) + gs() * (o.sTh || 0), curve = (o.curve === undefined ? (rnd() - .5) * 0.12 : o.curve);
          var expo = o.expo || [1.3, 1.8, 2.4][Math.floor(rnd() * 3)], hold = o.hold === undefined ? (rnd() < 0.2 ? 40 + rnd() * 50 : 0) : o.hold;
          var dx = Math.sin(th), dy = -Math.cos(th), nx = Math.cos(th), ny = Math.sin(th), t = 0, out = [];
          for (;;) {
            var tau = Math.min(t / dur, 1), sc = Math.pow(tau, expo), lat = curve * L * Math.sin(Math.PI * tau);
            out.push([t, Ly.cx + dx * L * sc + nx * lat + gs() * 0.4, Ly.ballY + dy * L * sc + ny * lat + gs() * 0.4]);
            if (tau >= 1) break; t = Math.min(t + 8 + rnd() * 8, dur);
          }
          if (hold) { var lp = out[out.length - 1]; for (var h = 12; h <= hold; h += 12) out.push([dur + h, lp[1], lp[2]]); out.push([dur + hold + 4, lp[1], lp[2]]); }
          return out;
        },
        /* střední dálka švihu pro rozmach q (bez šumu, expo 1.8) */
        dOfQ: function (q) { var o = { sL: 0, sD: 0, sTh: 0, curve: 0, expo: 1.8, hold: 0 }, r = this.calc(this.flick(q, o)); return r.ok ? r.d : null; },
        qOfD: function (d) {
          var lo = 0, hi = 1, i;
          for (i = 0; i < 24; i++) { var mid = (lo + hi) / 2, dd = this.dOfQ(mid); if (dd === null || dd < d) lo = mid; else hi = mid; }
          return (lo + hi) / 2;
        },
        /* Monte Carlo hráče: cíl vybere policy ('rand' | 'easy'), šum sL/sD (relativní), sTh (rad) */
        rate: function (n, sk, mask, policy) {
          var list = [], i, hits = 0, tab = {}; for (i = 0; i < 10; i++) if (mask >> i & 1) list.push(i);
          for (var k = 0; k < n; k++) {
            var ci = pickCup(list, policy), c = CUPS[ci]; if (!tab[ci]) tab[ci] = { q: this.qOfD(c.d), th: Math.atan(c.x / (XK * (c.d - START_D))) };
            var f = this.flick(tab[ci].q, { sL: sk.sL, sD: sk.sD, sTh: sk.sTh, theta: tab[ci].th }), r = this.calc(f, mask);
            if (r.ok && r.hit >= 0) hits++;
          }
          return hits / n;
        },
        /* celé partie dvou stejných hráčů: vrací počty tahů vítěze a míru zásahů */
        games: function (n, sk, policy) {
          var self = this, tabs = {}, out = [], thr = 0, hts = 0, byLeft = {};
          function shoot(mask) {
            var list = []; for (var i = 0; i < 10; i++) if (mask >> i & 1) list.push(i);
            var ci = pickCup(list, policy), c = CUPS[ci]; if (!tabs[ci]) tabs[ci] = { q: self.qOfD(c.d), th: Math.atan(c.x / (XK * (c.d - START_D))) };
            var r = self.calc(self.flick(tabs[ci].q, { sL: sk.sL, sD: sk.sD, sTh: sk.sTh, theta: tabs[ci].th }), mask), h = r.ok ? r.hit : -1;
            var left = list.length; byLeft[left] = byLeft[left] || [0, 0]; byLeft[left][0]++; thr++; if (h >= 0) { byLeft[left][1]++; hts++; }
            return h;
          }
          for (var g = 0; g < n; g++) {
            var m = [1023, 1023], who = 0, turns = [0, 0], done = false;
            while (!done && turns[0] + turns[1] < 400) {
              var o = 1 - who, seq = [], hitsT = 0; turns[who]++;
              for (var t = 0; t < 4 && !done; t++) {
                var h = shoot(m[o]); if (h >= 0) { m[o] &= ~(1 << h); hitsT++; if (!m[o]) { done = true; break; } }
                if (t === 1 && hitsT < 2) break;
              }
              if (done) { out.push(turns[who]); break; }
              who = o;
            }
          }
          out.sort(function (a, b) { return a - b; });
          var by = {}; Object.keys(byLeft).forEach(function (k) { by[k] = Math.round(byLeft[k][1] / byLeft[k][0] * 1000) / 1000; });
          var mean = out.reduce(function (a, b) { return a + b; }, 0) / out.length;
          return { n: n, mean: mean, median: out[Math.floor(out.length / 2)], p90: out[Math.floor(out.length * 0.9)], max: out[out.length - 1], over14: out.filter(function (x) { return x > 14; }).length / out.length, hitRate: hts / thr, byLeft: by };
        }
      };
      function pickCup(list, policy) {
        if (policy === 'easy') { var b = list[0]; list.forEach(function (i) { var a = CUPS[i], c = CUPS[b]; if (a.d < c.d - 0.01 || (Math.abs(a.d - c.d) <= 0.01 && Math.abs(a.x) < Math.abs(c.x))) b = i; }); return b; }
        return list[Math.floor(Math.random() * list.length)];
      }

      return {
        update: function (nv) {
          v = nv; var sg = sig(); if (sg === lastSig) return; lastSig = sg;
          if (!Ly) return;
          reconcile();
        },
        destroy: function () { dead = true; document.removeEventListener('visibilitychange', onVis); if (raf) cancelAnimationFrame(raf); if (ro) ro.disconnect(); timers = []; try { delete window.__kelimkyTest; } catch (e) { window.__kelimkyTest = undefined; } }
      };
    }
  });
})();
