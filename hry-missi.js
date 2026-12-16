/* Missi běží — hra na rekord (viz hry/SPEC.md + SPEC_SOLO.md).
   Missi (border kolie, red merle) sama běží zleva doprava, hráč ťuká = skok.
   Krátké ťuknutí = nízký skok, držení = vyšší a delší, ťuknutí ve vzduchu = dvojskok s otočkou.
   Svět je v jednotkách u (výška Missi ≈ 1 u). Fyzika s pevným krokem 1/120 s je sdílená s řešičem
   (solve) a generátorem tratě: každý vzor tratě se při generování ověří řešičem s přísnějšími
   hitboxy, takže nikdy nevznikne nesplnitelná situace. Kreslení = canvas, vše vektorově v kódu. */
(function () {
  'use strict';

  /* ======================================================================
     1) FYZIKA (čisté funkce — používá je hra, řešič, generátor i testy)
     ====================================================================== */
  var DT = 1 / 120;
  /* TS: časové měřítko — výhled 3.35 u místo 4.2 u (větší Missi na telefonu), rychlosti ÷TS a fyzika pomalejší ×TS,
     takže reakční doba (výhled ÷ rychlost) i tvar skoků vůči překážkám zůstávají stejné */
  var TS = 4.2 / 3.35;
  var P = {
    J: 8.6 / TS, GH: 14 / (TS * TS), HOLD: 0.24 * TS, MINH: 0.05 * TS, GR: 80 / (TS * TS), GF: 46 / (TS * TS), VT: -13 / TS,   // skok: rychlost, gravitace při držení, max držení, min. ťuk, gravitace po puštění, při pádu
    J2: 7.4 / TS, HOLD2: 0.16 * TS, COY: 0.08, BUF: 0.1                          // dvojskok, coyote time, buffer
  };
  var V0 = 3.6 / TS, V1 = 6.0 / TS, VD = 500, ZOOM = 1.45, MPU = 1.7 * TS;           // rychlost u/s: start, limit, náběh; zoomies ×; metrů na u
  var BX0 = -0.28, BX1 = 0.34, BY0 = 0.06, BY1 = 0.58;                 // tělo (hitbox) vůči nohám
  var FX0 = -0.26, FX1 = 0.30;                                         // rozpětí tlap (opora)
  var M_GAME = 0.05, M_SOLVE = -0.05;                                  // hra je shovívavá, řešič přísný → rezerva 0.1 u
  var DEADLY = 1, SOLID = 2, PLAT = 3;
  function speedAt(x) { return V0 + (V1 - V0) * (1 - Math.exp(-(x > 0 ? x : 0) / VD)); }

  var KIND = {
    mole: { w: 0.44, h: 0.2, c: SOLID }, log: { w: 0.95, h: 0.36, c: SOLID }, bale: { w: 0.78, h: 0.72, c: SOLID },
    stack: { w: 0.84, h: 1.2, c: SOLID }, fence: { w: 0.34, h: 0.54, c: DEADLY }, hurdle: { w: 0.22, h: 0.64, c: DEADLY },
    hog: { w: 0.46, h: 0.3, c: DEADLY }, cat: { w: 0.62, h: 0.32, c: DEADLY }, sheep: { w: 0.98, h: 0.78, c: DEADLY },
    puddle: { w: 1.0, h: 0, c: 0 }, stone: { w: 0.56, h: 0.1, c: PLAT, top: -0.04 }, plank: { w: 1.6, h: 0.12, c: PLAT },
    stream: { w: 1.4, h: 0, c: 0, gap: true }
  };

  function Body() {
    this.x = 0; this.y = 0; this.vy = 0; this.px = 0; this.py = 0; this.gr = true; this.air = 0; this.buf = -1;
    this.jmp = 0; this.hT = 0; this.dbl = false; this.dead = 0; this.zoom = 0; this.inv = 0; this.i0 = 0; this.sup = 0; this.off = false; this.hitE = null;
  }
  function copyBody(a, b) {
    b.x = a.x; b.y = a.y; b.vy = a.vy; b.px = a.px; b.py = a.py; b.gr = a.gr; b.air = a.air; b.buf = a.buf;
    b.jmp = a.jmp; b.hT = a.hT; b.dbl = a.dbl; b.dead = a.dead; b.zoom = a.zoom; b.inv = a.inv; b.i0 = a.i0; b.sup = a.sup; b.off = a.off; b.hitE = a.hitE; return b;
  }
  /* nejvyšší povrch pod rozpětím tlap [fl,fr] s vrškem v intervalu [lo,hi]; -99 = nic */
  function surface(W, b, fl, fr, lo, hi, m) {
    var E = W.ents, best = -99, inGap = false, n = E.length;
    while (b.i0 < n && E[b.i0].x + E[b.i0].w < b.x - 3) b.i0++;
    for (var j = b.i0; j < n; j++) {
      var e = E[j]; if (e.x > fr + 0.1) break;
      if (e.x + e.w < fl) continue;
      if (e.gap) { if (fl >= e.x && fr <= e.x + e.w) inGap = true; continue; }
      if (e.c !== SOLID && e.c !== PLAT) continue;
      if (fr < e.x + m || fl > e.x + e.w - m) continue;       /* m<0 (řešič) = užší… viz níže */
      if (e.top <= hi && e.top >= lo && e.top > best) best = e.top;
    }
    if (!inGap && 0 <= hi && 0 >= lo && 0 > best) best = 0;
    return best;
  }
  function floorBelow(W, b, m) { return surface(W, b, b.x + FX0 - m, b.x + FX1 + m, -9, b.y + 1e-6, -m); }
  function doJump(b, vy, kind) { b.vy = vy; b.gr = false; b.jmp = kind; b.hT = 0; b.air = 0; b.buf = -1; b.sup = 0; b.off = false; }
  /* jeden krok fyziky. press = v tomto kroku ťuknuto, held = prst dole, m = okraj (+ hra, − řešič).
     vrací bitové události: 1 skok, 2 dvojskok, 4 dopad, 8 konec (náraz/voda), 16 pád do vody, 32 buffer */
  function step(b, press, held, W, m) {
    var ev = 0, v = speedAt(b.x) * (b.zoom > 0 ? ZOOM : 1);
    b.px = b.x; b.py = b.y;
    if (b.buf >= 0) { b.buf -= DT; if (b.buf < 0) b.buf = -1; }
    if (press && !b.dead) {
      if (b.gr || (b.off && b.air < P.COY)) { doJump(b, P.J, 1); ev |= 1; }
      else if (!b.dbl && !(b.vy < 0 && b.y - floorBelow(W, b, m) < 0.32)) { doJump(b, P.J2, 2); b.dbl = true; ev |= 2; }
      else { b.buf = P.BUF; ev |= 32; }
    }
    if (b.jmp) {
      b.hT += DT;
      if (!((held || b.hT < P.MINH) && b.hT < (b.jmp === 1 ? P.HOLD : P.HOLD2) && b.vy > 0)) b.jmp = 0;
    }
    if (!b.gr) {
      b.air += DT;
      b.vy -= (b.vy > 0 ? (b.jmp ? P.GH : P.GR) : P.GF) * DT;
      if (b.vy < P.VT) b.vy = P.VT;
    }
    b.x += v * DT; b.y += b.vy * DT;
    var fl = b.x + FX0 - m, fr = b.x + FX1 + m;
    if (b.gr) {
      /* stojím — mám pořád oporu? */
      var s = surface(W, b, fl, fr, b.y - 0.002, b.y + 0.002, -m);
      if (s === -99) {
        if (b.zoom > 0 && b.y <= 0.001) { /* zoomies: přes potok po hladině */ }
        else { b.gr = false; b.air = 0; b.vy = 0; b.jmp = 0; b.off = true; }
      }
    } else if (b.vy <= 0) {
      var t = surface(W, b, fl, fr, b.y, b.py + 1e-6, -m);
      if (t === -99 && b.zoom > 0 && b.py >= 0 && b.y <= 0) t = 0;
      if (t !== -99) {
        b.y = t; b.vy = 0; b.gr = true; b.dbl = false; b.jmp = 0; b.off = false; ev |= 4;
        if (b.buf >= 0) { doJump(b, P.J, 1); b.hT = held ? 0 : P.MINH; ev |= 1 | 32; }
      }
    }
    if (b.inv > 0) b.inv -= DT;
    if (b.zoom > 0 || b.inv > 0) return ev;
    /* náraz z boku */
    var bx0 = b.x + BX0, bx1 = b.x + BX1, by0 = b.y + BY0, by1 = b.y + BY1, E = W.ents, n = E.length;
    for (var j = b.i0; j < n; j++) {
      var e = E[j]; if (e.x > bx1 + 0.1) break;
      if (e.gap) {
        if (b.y < -0.03 && bx1 - m > e.x + e.w && bx0 < e.x + e.w) { b.dead = 2; return ev | 8; }
        if (b.y < -0.32 && b.x > e.x - 0.5 && b.x < e.x + e.w + 0.5) { b.dead = 2; return ev | 8 | 16; }
        continue;
      }
      if (e.c !== DEADLY && e.c !== SOLID) continue;
      if (bx1 > e.x + m && bx0 < e.x + e.w - m && by0 < e.top - m && by1 > e.y0 + m) {
        if (e.c === SOLID && ((b.gr && Math.abs(b.y - e.top) < 0.003) || b.py + BY0 >= e.top - m || b.px + BX1 > e.x + m + 0.1)) continue;   /* na balíku / už za čelem / sešla z hrany: bokem nenarazí */
        b.dead = 1; b.hitE = e; return ev | 8;
      }
    }
    if (b.y < -1.2) { b.dead = 2; return ev | 8; }
    return ev;
  }

  /* ======================================================================
     2) ŘEŠIČ — existuje vstup (časy ťuknutí, délky držení, dvojskoky), který projde úsekem?
        Používá přísné hitboxy (M_SOLVE). Vrací plán prvního skoku nebo null.
     ====================================================================== */
  function tk(n) { return Math.round(n * TS); }
  var HOLDS = [tk(6), tk(11), tk(16), tk(22), tk(29)];          /* v krocích (1/120 s): plné držení … ťuk */
  var AIRT = [tk(40), tk(47), tk(54), tk(61), tk(69)];           /* přibližná doba letu pro dané držení (kroky) */
  var HOLDS2 = [tk(19), tk(12), tk(6)];
  var ORD = [];                              /* pořadí zkoušení: od „středu" okna ven */
  (function () { ORD.push(0); for (var i = 1; i < 80; i++) { ORD.push(i); ORD.push(-i); } })();
  function Solver() { this.pool = []; this.memo = {}; this.ticks = 0; this.budget = 0; this.m = M_SOLVE; }
  Solver.prototype.get = function (d) { while (this.pool.length <= d) this.pool.push(new Body()); return this.pool[d]; };
  /* simuluje od stavu b (zkopírovaného do tmp) s jedním skokem (stisk v kroku t0, držení h) a volitelným
     dvojskokem (t1 kroků po t0, držení h2) až do dopadu. vrací 1 = dopad, 0 = konec, 2 = došla za xEnd */
  Solver.prototype.sim = function (b, W, t0, h, t1, h2, xEnd, tmp) {
    copyBody(b, tmp); var k = 0, maxK = t0 + tk(360), m = this.m;
    for (; k < maxK; k++) {
      var press = k === t0 || (t1 >= 0 && k === t0 + t1);
      var held = (k >= t0 && k < t0 + h) || (t1 >= 0 && k >= t0 + t1 && k < t0 + t1 + h2);
      step(tmp, press, held, W, m); this.ticks++;
      if (tmp.dead) return 0;
      if (k > t0 + 1 && tmp.gr && (t1 < 0 || k > t0 + t1)) return tmp.x >= xEnd ? 2 : 1;
      if (k < t0 && tmp.x >= xEnd && tmp.gr) return 2;
    }
    return 0;
  };
  Solver.prototype.dfs = function (b, W, xEnd, d, out) {
    if (b.x >= xEnd && b.gr) return true;
    if (this.ticks > this.budget || d > 16) return false;
    var key = Math.round(b.x * 40) + ':' + Math.round(b.y * 100);
    if (this.memo[key]) return false;
    var run = this.get(d * 3 + 1), tmp = this.get(d * 3 + 2), m = this.m;
    /* 1) jen běžet: kdy (a jestli) to skončí */
    copyBody(b, run); var T = 0;
    for (; T < tk(900); T++) { step(run, false, false, W, m); this.ticks++; if (run.dead) break; if (run.x >= xEnd && run.gr) { if (out) { out.wait = T + 1; out.t = -1; } return true; } }
    /* 2) jeden skok: stisk v kroku t z okna před nárazem, nejdřív kolem „ideálu" */
    var r, t, i, j, k, o, c;
    for (i = 0; i < HOLDS.length; i++) {
      c = T - Math.round(AIRT[i] * 0.45);
      for (o = 0; o < ORD.length; o++) {
        t = c + ORD[o] * 2; if (t < 0 || t > T || t < T - AIRT[i] - tk(8)) continue;
        r = this.sim(b, W, t, HOLDS[i], -1, 0, xEnd, tmp);
        if (r === 2 || (r === 1 && this.dfs(copyBody(tmp, this.get(d * 3 + 3)), W, xEnd, d + 1, null))) { if (out) { out.t = t; out.h = HOLDS[i]; out.t1 = -1; out.wait = 0; } return true; }
        if (this.ticks > this.budget) return false;
      }
    }
    /* 3) skok + dvojskok */
    c = T - tk(40);
    for (o = 0; o < ORD.length; o++) {
      t = c + ORD[o] * 3; if (t < 0 || t > T || t < T - tk(125)) continue;
      for (i = 4; i >= 0; i -= 2) for (j = tk(34); j >= tk(10); j -= tk(6)) for (k = 0; k < HOLDS2.length; k++) {
        r = this.sim(b, W, t, HOLDS[i], j, HOLDS2[k], xEnd, tmp);
        if (r === 2 || (r === 1 && this.dfs(copyBody(tmp, this.get(d * 3 + 3)), W, xEnd, d + 1, null))) { if (out) { out.t = t; out.h = HOLDS[i]; out.t1 = j; out.h2 = HOLDS2[k]; out.wait = 0; } return true; }
        if (this.ticks > this.budget) return false;
      }
      for (i = 4; i >= 2; i -= 2) for (j = tk(40); j <= tk(64); j += tk(8)) {
        r = this.sim(b, W, t, HOLDS[i], j, HOLDS2[0], xEnd, tmp);
        if (r === 2 || (r === 1 && this.dfs(copyBody(tmp, this.get(d * 3 + 3)), W, xEnd, d + 1, null))) { if (out) { out.t = t; out.h = HOLDS[i]; out.t1 = j; out.h2 = HOLDS2[0]; out.wait = 0; } return true; }
        if (this.ticks > this.budget) return false;
      }
    }
    this.memo[key] = 1;
    return false;
  };
  /* vrací 1 = průchozí, 0 = neprůchozí, −1 = vyčerpán rozpočet (bereme jako neprůchozí) */
  Solver.prototype.solve = function (b, W, xEnd, budget, out, margin) {
    this.memo = {}; this.ticks = 0; this.budget = budget || 4e6; this.m = margin === undefined ? M_SOLVE : margin;
    var start = copyBody(b, this.get(3)); start.dead = 0; start.inv = 0; start.zoom = 0; start.i0 = 0;
    var ok = this.dfs(start, W, xEnd, 1, out || null);
    return ok ? 1 : (this.ticks > this.budget ? -1 : 0);
  };

  /* ======================================================================
     3) GENERÁTOR TRATĚ — ručně navržené vzory, parametry z fyziky, každý ověřen řešičem
     ====================================================================== */
  function rng32(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function Gen(seed) {
    this.seed = seed; this.r = rng32(seed); this.x = 0; this.n = 0; this.sinceBreath = 0; this.sinceBone = 0; this.zoneEnd = -1;
    this.solver = new Solver(); this.rejects = 0; this.made = 0; this.log = null; this.bounds = []; this.lastKind = '';
  }
  function diffAt(x) { var m = x * MPU; return m < 60 ? 0 : Math.min(1, (m - 60) / 1500); }
  function mkEnt(k, x, o) {
    var K = KIND[k], e = { k: k, x: x, w: K.w, h: K.h, c: K.c, y0: 0, top: K.h, gap: !!K.gap, seed: 0, taken: false, v: 0, t: 0, flip: 0 };
    if (k === 'stone') { e.top = K.top; e.y0 = K.top - 0.1; }
    if (o) for (var q in o) e[q] = o[q];
    if (k === 'plank') { e.y0 = e.top - 0.12; }
    return e;
  }
  /* sbírací předměty: mic (0.18), frisbee, kost */
  function mkItem(k, x, y) { return { k: k, x: x, y: y, w: 0, gap: false, c: 0, taken: false, t: 0, item: true }; }

  Gen.prototype.pick = function (list) { var tot = 0, i; for (i = 0; i < list.length; i += 2) tot += list[i + 1]; var u = this.r() * tot; for (i = 0; i < list.length; i += 2) { u -= list[i + 1]; if (u <= 0) return list[i]; } return list[0]; };
  Gen.prototype.rr = function (a, b) { return a + (b - a) * this.r(); };
  /* jeden vzor: vrací {ents:[], items:[], len} v souřadnicích od 0 */
  Gen.prototype.pattern = function (kind, v, D) {
    var E = [], I = [], r = this, x = 0, L;
    var vj = v * TS, air = 0.6 * vj, tap = 0.34 * vj;                    /* délka plného skoku / ťuku v u */
    var lead = v * this.rr(0.55, 0.75 + 0.9 * (1 - D));   /* náběh před první překážkou */
    function ob(k, xx, o) { var e = mkEnt(k, xx, o); E.push(e); return e; }
    function balls(x0, y0, n, dx, arc) { for (var i = 0; i < n; i++) { var u = n > 1 ? i / (n - 1) : 0.5; I.push(mkItem('ball', x0 + i * dx, y0 + (arc ? arc * 4 * u * (1 - u) : 0))); } }
    function lowRandom() { return r.pick(['mole', 3, 'log', 4, 'hog', 3, 'cat', 2, 'fence', 2 * D + 0.5]); }
    x = lead;
    switch (kind) {
      case 'flat': {
        L = v * r.rr(1.2, 1.9); var nb = 3 + Math.floor(r.r() * 3), hy = r.r() < 0.5 ? 0.3 : 1.15;
        balls(L * 0.3, hy, nb, 0.42, hy > 1 ? 0.25 : 0); return { ents: E, items: I, len: L };
      }
      case 'single': {
        var k = r.pick(['mole', 2.5 - 2 * D, 'log', 3, 'hog', 2.5, 'cat', 1.5 + D, 'fence', 1 + D, 'bale', D > 0.05 ? 2 + D : 0.6, 'hurdle', D > 0.1 ? 2 : 0, 'sheep', v > 4.0 ? 1.5 + 2 * D : 0]);
        var e = ob(k, x); if (k === 'sheep') e.flip = r.r() < 0.3 ? 1 : 0;
        if (r.r() < 0.45) balls(x + e.w / 2 - 0.3, e.h + 0.55, 3, 0.3, 0.12);
        x += e.w; break;
      }
      case 'puddle': {
        ob('puddle', x); x += 1.0;
        if (r.r() < 0.5) { var e2 = ob(lowRandom(), x + v * r.rr(0.55, 0.9)); x = e2.x + e2.w; }
        break;
      }
      case 'pair': {
        var a = ob(lowRandom(), x); x += a.w;
        var close = r.r() < 0.45 && a.h < 0.4;
        var g = close ? r.rr(0.1, 0.35) : vj * r.rr(0.42 - 0.1 * D, 0.7 - 0.2 * D) + 0.2;
        var b2 = ob(close ? r.pick(['mole', 1, 'hog', 1, 'log', 1]) : lowRandom(), x + g); x = b2.x + b2.w;
        if (!close && r.r() < 0.35) balls(a.x + a.w + g / 2 - 0.15, 0.3, 2, 0.3, 0);
        break;
      }
      case 'hurdles': {
        var n = 3, gh = vj * r.rr(0.5 - 0.1 * D, 0.62 - 0.08 * D) + 0.15;
        for (var i = 0; i < n; i++) { ob('hurdle', x); if (i === 1) balls(x - 0.06, 1.15, 1, 0, 0); x += KIND.hurdle.w + (i < n - 1 ? gh : 0); }
        break;
      }
      case 'stack': {                         /* stoh balíků: vyskoč nahoru, přeběhni, seskoč (nebo dvojskok) */
        var pre = r.r() < 0.5; if (pre) { ob('bale', x); x += KIND.bale.w + r.rr(0, 0.1); }
        var s = ob('stack', x); x += s.w;
        if (r.r() < 0.5) { ob('bale', x + r.rr(0, 0.15)); x += KIND.bale.w + 0.1; }
        I.push(mkItem('ball', s.x + s.w / 2, s.h + 0.5));
        break;
      }
      case 'flock': {                         /* stádo ovcí: 2 ovce těsně u sebe → plný skok + dvojskok */
        var n2 = 2, ox = x;
        for (var q = 0; q < n2; q++) { var sh = ob('sheep', x, { flip: r.r() < 0.35 ? 1 : 0 }); x += sh.w + r.rr(0.05, 0.2); }
        balls(ox + 0.5, 1.9, 3, 0.45, 0.25);
        x -= 0.1; break;
      }
      case 'stream': {
        var w = Math.min(air * r.rr(0.45, 0.62), 2.6);
        ob('stream', x, { w: w }); balls(x + w / 2 - 0.3, 0.9, 3, 0.3, 0.2); x += w; break;
      }
      case 'stones': {                        /* širší potok s kameny */
        var ns = D > 0.45 && r.r() < 0.5 ? 2 : 1, gs = air * r.rr(0.36, 0.5), sx = x;
        var total = ns * KIND.stone.w + (ns + 1) * gs;
        ob('stream', x, { w: total });
        for (var p = 0; p < ns; p++) { var st = ob('stone', sx + gs + p * (KIND.stone.w + gs)); I.push(mkItem('ball', st.x + st.w / 2, 0.75)); }
        x += total; break;
      }
      case 'planks': {                        /* lávky v různých výškách nad potokem */
        var pw = r.rr(1.3, 1.8), h1 = r.rr(0.5, 0.75), g1 = air * r.rr(0.3, 0.42);
        var tot2 = g1 + pw + g1 * 1.05 + pw * 0.9 + g1;
        ob('stream', x, { w: tot2 });
        var p1 = ob('plank', x + g1, { w: pw, top: h1 });
        var h2 = h1 + r.rr(-0.25, 0.45); if (h2 < 0.45) h2 = 0.45;
        var p2 = ob('plank', p1.x + pw + g1 * 1.05, { w: pw * 0.9, top: h2 });
        balls(p1.x + 0.3, h1 + 0.35, 3, 0.4, 0); balls(p2.x + 0.3, h2 + 0.35, 2, 0.4, 0);
        x += tot2; break;
      }
      case 'climb': {                         /* lávka nad zvířátky: buď na lávku, nebo přes ně */
        var ph = r.rr(0.95, 1.2), pw2 = r.rr(1.8, 2.4);
        var pl = ob('plank', x, { w: pw2, top: ph });
        ob(r.pick(['hog', 1, 'cat', 1]), x + pw2 * 0.25); ob('fence', x + pw2 * 0.68);
        balls(x + 0.3, ph + 0.35, 4, 0.45, 0);
        x += pw2; break;
      }
      case 'frisbee': {
        L = vj * 2.4; I.push(mkItem('frisbee', L * 0.45, r.rr(3.05, 3.35))); return { ents: E, items: I, len: L };
      }
      case 'bone': {
        L = v * 1.3; I.push(mkItem('bone', L * 0.5, 0.95)); return { ents: E, items: I, len: L, bone: true };
      }
    }
    /* doběh: místo na dopad i plného dvojskoku */
    return { ents: E, items: I, len: x + vj * 0.5 + 0.6 };
  };
  Gen.prototype.choose = function (v, D) {
    if (this.sinceBreath > 5 + 5 * (1 - D) && this.r() < 0.5) { this.sinceBreath = 0; return this.sinceBone > 7 && this.r() < 0.35 ? 'bone' : (this.r() < 0.45 + 0.2 * D ? 'frisbee' : 'flat'); }
    return this.pick(['single', 5 - 2.5 * D, 'pair', 1 + 3 * D, 'puddle', 0.8, 'hurdles', D > 0.12 ? 1 + 1.5 * D : 0, 'stream', D > 0.08 ? 1.2 + D : 0,
      'stones', D > 0.3 ? 1 + 1.5 * D : 0, 'stack', D > 0.22 ? 0.8 + 1.4 * D : 0, 'flock', D > 0.4 ? 0.6 + 1.6 * D : 0,
      'planks', D > 0.5 ? 0.8 + 1.4 * D : 0, 'climb', D > 0.35 ? 0.7 + 1.3 * D : 0]);
  };
  /* přidá další vzor do světa W; ověří ho řešičem (instance, přesná rychlost) — když neprojde, zkusí jiný */
  Gen.prototype.next = function (W) {
    var x0 = this.x, v = speedAt(x0 + 4), D = diffAt(x0), tries = 0, pat, kind;
    if (x0 < 1) { pat = { ents: [], items: [], len: V0 * 2.2 }; kind = 'intro'; }   /* úvodní rozběh */
    else for (;;) {
      kind = tries < 6 ? this.choose(v, D) : 'single';
      if (tries >= 9) { kind = 'safe'; pat = { ents: [mkEnt('log', v * 1.2)], items: [], len: v * 1.2 + 0.95 + v * 0.6 + 0.6 }; break; }
      if (kind === this.lastKind && (kind === 'flock' || kind === 'stack' || kind === 'planks' || kind === 'stones') && tries < 6) { tries++; continue; }
      pat = this.pattern(kind, v, D);
      if (!pat.ents.length) break;
      if (this.verify(pat, x0, W)) break;
      this.rejects++; tries++;
    }
    this.place(pat, x0, W); this.lastKind = kind; this.made++; this.n++; this.sinceBreath++; this.sinceBone++;
    if (pat.bone) this.sinceBone = 0;
    if (this.log) this.log.push([kind, Math.round(x0 * 100) / 100, Math.round(v * 100) / 100, tries]);
    return kind;
  };
  Gen.prototype.verify = function (pat, x0, W) {
    var T = { ents: [] }, i;
    for (i = 0; i < pat.ents.length; i++) { var e = pat.ents[i], c = {}; for (var q in e) c[q] = e[q]; c.x += x0; T.ents.push(c); }
    T.ents.sort(function (a, b) { return a.x - b.x; });
    var b = new Body(); b.x = x0; b.y = 0; b.gr = true;
    return this.solver.solve(b, T, x0 + pat.len, 2.5e5) === 1;
  };
  Gen.prototype.place = function (pat, x0, W) {
    var i;
    for (i = 0; i < pat.ents.length; i++) { pat.ents[i].x += x0; pat.ents[i].seed = (this.r() * 1e6) | 0; W.ents.push(pat.ents[i]); }
    for (i = 0; i < pat.items.length; i++) { pat.items[i].x += x0; W.items.push(pat.items[i]); }
    W.ents.sort(function (a, b) { return a.x - b.x; });
    this.x = x0 + pat.len; W.bounds.push(this.x);
  };
  function World() { this.ents = []; this.items = []; this.bounds = []; }

  /* ======================================================================
     4) ROZHRANÍ PRO TESTY V NODE (tools_missi/*.js)
     ====================================================================== */
  var CORE = { TS: TS, tk: tk, DT: DT, P: P, V0: V0, V1: V1, MPU: MPU, KIND: KIND, M_GAME: M_GAME, M_SOLVE: M_SOLVE, speedAt: speedAt, Body: Body, copyBody: copyBody, step: step,
    Solver: Solver, Gen: Gen, World: World, mkEnt: mkEnt, diffAt: diffAt, rng32: rng32 };

  /* ======================================================================
     5) MISSI — kreslená postava (vektorově, skelet + IK, souřadnice u, y nahoru, počátek = tlapy)
     ====================================================================== */
  var MB = {                                   /* základní barvy (před tónováním denní dobou) */
    merle: '#B19C92', merleL: '#C8B7AD', merleD: '#6A4536', merleM: '#8C6656', speck: '#74493A', rust: '#9C5B3B', tan: '#B5784B', tanL: '#CC9567', rim: '#FFF4E2',
    white: '#F8F2EA', whiteS: '#E4D8CC', nose: '#5E3B31', noseL: '#8C5E50', iris: '#D6ECF5', irisD: '#5E8BA8', eyeW: '#EFE6DE', irisB: '#B67F3C', irisBD: '#6A4520', crown: '#B6A399', eye: '#271C19',
    earIn: '#D7AC8F', earBack: '#7A5646', blot: '#4A2E25', earL: '#E9D2BF', mask: '#5A3A2E', tongue: '#E97A8B', tongueD: '#C45569', mouth: '#5C2730', collar: '#8F2F4C', tick: '#A47866', peach: '#EBC7A6', tag: '#E8B23A',
    line: '#3E2C26', far: '#9A867C', farW: '#E8DED4', farT: '#A0693F'
  };
  function Pose() {
    this.ox = 0; this.oy = 0; this.rot = 0; this.rcx = 0; this.rcy = 0.5; this.sx = 1; this.sy = 1;
    this.pitch = 0; this.shY = 0.55; this.hipY = 0.53; this.flex = 0; this.sit = 0;
    this.f1x = 0.24; this.f1y = 0; this.f2x = 0.18; this.f2y = 0; this.h1x = -0.26; this.h1y = 0; this.h2x = -0.3; this.h2y = 0;
    this.fw1 = 0; this.fw2 = 0; this.hk1 = 0; this.hk2 = 0;          /* ohnutí zápěstí / hlezna (0..1) */
    this.hx = 0; this.hy = 0; this.ha = 0; this.turn = 0; this.tilt = 0;
    this.earN = 0; this.earF = 0; this.mouth = 0.25; this.tongue = 0; this.eye = 1; this.happy = 0; this.look = 0;
    this.tailA = 0.25; this.tailC = 0.4; this.tailW = 0; this.tailPh = 0; this.fur = 0; this.wet = 0;
  }
  var POSE_KEYS = Object.keys(new Pose());
  function lerpPose(a, b, t, o) { for (var i = 0; i < POSE_KEYS.length; i++) { var k = POSE_KEYS[i]; o[k] = a[k] + (b[k] - a[k]) * t; } return o; }
  function copyPose(a, o) { for (var i = 0; i < POSE_KEYS.length; i++) o[POSE_KEYS[i]] = a[POSE_KEYS[i]]; return o; }

  /* merle skvrny (podle fotky 03 zrcadleně a 12): absolutní souřadnice trupu při flex 0 [x, y, rx, ry, rot, tón 0 čokoláda / 3 středně hnědá / 1 světlá];
     při kreslení se posouvají s lopatkou/kyčlí. Tři velké (lopatka, sedlo, bedra+záď), střední fleky mezi nimi, drobné pihy. */
  var PATCH = (function () {
    /* 3 velké skvrny (lopatka, sedlo, bedra) + rovnoměrně rozházené střední fleky (mřížka s náhodným posunem) */
    var out = [[0.06, 0.475, 0.045, 0.07, 0.42, 0], [-0.07, 0.59, 0.06, 0.032, -0.06, 0], [-0.285, 0.51, 0.06, 0.068, -0.45, 0]], r = rng32(2207);
    for (var gx = 0; gx < 10; gx++) for (var gy = 0; gy < 4; gy++) {
      var x = -0.385 + gx * 0.062 + (r() - 0.5) * 0.04, y = 0.355 + gy * 0.075 + (r() - 0.5) * 0.045;
      if (y < 0.4 && x > -0.2) continue;                        /* spodek hrudníku/břicha bez skvrn */
      if (x > 0.12 && y < 0.47) continue;                       /* bílá hruď */
      if (r() < 0.18) continue;
      out.push([x, y, 0.016 + r() * 0.016, 0.012 + r() * 0.01, r() * 3, r() < 0.75 ? 0 : 3]);
    }
    return out;
  })();
  var SPECK = (function () {   /* drobné čokoládové pihy po celém merle (deterministicky) */
    var r = rng32(4127), out = [];
    for (var i = 0; i < 46; i++) { var x = -0.39 + r() * 0.56; out.push([x, (x < -0.2 ? 0.33 : 0.37) + r() * 0.27, 0.006 + r() * 0.008, 0.55 + r() * 0.5, r() * 3]); }
    return out;
  })();
  var TICKS = (function () {   /* jemné tečkování (krátká srst): drobné tmavé a světlé body */
    var r = rng32(5521), out = [];
    for (var i = 0; i < 90; i++) { var x = -0.4 + r() * 0.58; out.push([x, (x < -0.2 ? 0.32 : 0.37) + r() * 0.27, 0.0035 + r() * 0.0035, r() < 0.7 ? 0 : 1]); }
    return out;
  })();
  var MOTT = (function () {   /* jemné mramorování: světle hnědé chuchvalce mezi skvrnami */
    var r = rng32(913), out = [];
    for (var i = 0; i < 14; i++) out.push([-0.37 + r() * 0.55, 0.37 + r() * 0.27, 0.016 + r() * 0.016, 0.009 + r() * 0.01, r() * 3]);
    return out;
  })();
  /* roztrhaná skvrna (nepravidelný okraj: nízké harmonické + náhodné zuby), rot v radiánech */
  function rag(c, x, y, rx, ry, rot, seed) {
    var cr = Math.cos(rot), sr = Math.sin(rot), p1 = hash(1, seed) * 6.28, p2 = hash(2, seed) * 6.28, N = 18;
    for (var i = 0; i <= N; i++) {
      var a = i / N * 6.2832, k = 1 + 0.15 * Math.sin(2 * a + p1) + 0.1 * Math.sin(3 * a + p2) + 0.22 * (hash(i % N, seed + 11) - 0.5);
      var px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k, X = x + px * cr - py * sr, Y = y + px * sr + py * cr;
      if (i === 0) c.moveTo(X, Y); else c.lineTo(X, Y);
    }
    c.closePath();
  }

  /* scratch (bez alokací v kreslení) */
  var J = { sx: 0, sy: 0, hx: 0, hy: 0, cx: 0, cy: 0, ex: 0, ey: 0, kx: 0, ky: 0 };
  var TA = new Float32Array(16), TX = new Float32Array(16), TY = new Float32Array(16);
  function rotp(px, py, cx, cy, a, out, kx, ky) { var c = Math.cos(a), s = Math.sin(a), dx = px - cx, dy = py - cy; out[kx] = cx + dx * c - dy * s; out[ky] = cy + dx * s + dy * c; }
  /* 2-kloubová IK: z (ax,ay) k cíli (tx,ty), délky l1 l2, dir = ±1 strana ohybu → J.kx,J.ky = kloub, J.ex,J.ey = konec */
  function ik(ax, ay, tx, ty, l1, l2, dir) {
    var dx = tx - ax, dy = ty - ay, d = Math.sqrt(dx * dx + dy * dy), mx = l1 + l2 - 0.002;
    if (d > mx) { tx = ax + dx / d * mx; ty = ay + dy / d * mx; dx = tx - ax; dy = ty - ay; d = mx; }
    if (d < 0.02) d = 0.02;
    var a = Math.atan2(dy, dx), c = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d); c = c > 1 ? 1 : c < -1 ? -1 : c;
    var b = Math.acos(c) * dir;
    J.kx = ax + Math.cos(a + b) * l1; J.ky = ay + Math.sin(a + b) * l1; J.ex = tx; J.ey = ty;
  }
  /* zúžená končetina A→B (šířky wa, wb) jako cesta (bez beginPath) */
  function limb(c, ax, ay, bx, by, wa, wb) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy) || 1e-4, nx = -dy / d, ny = dx / d;
    c.moveTo(ax + nx * wa, ay + ny * wa); c.lineTo(bx + nx * wb, by + ny * wb);
    c.arc(bx, by, wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
    c.lineTo(ax - nx * wa, ay - ny * wa);
    c.arc(ax, ay, wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
    c.closePath();
  }
  function ell(c, x, y, rx, ry, r) { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 6.2832); }

  /* ---------- noha: přední (loket dozadu) ---------- */
  /* elipsa s opačným směrem obíhání (stejným jako mlimb) — v jedné cestě s končetinou nevzniknou díry */
  function ellr(c, x, y, rx, ry, r) { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 6.2832, true); }
  /* svalnatý článek A→B: šířky wa/wb, vyboulení vpředu (bF) a vzadu (bB) v 35 % délky; „vpředu" = strana k +x */
  function mlimb(c, ax, ay, bx, by, wa, wb, bF, bB) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy) || 1e-4, nx = -dy / d, ny = dx / d;
    var p = nx >= 0 ? bF : bB, q = nx >= 0 ? bB : bF, u = 0.35, wm = wa + (wb - wa) * u, mx = ax + dx * u, my = ay + dy * u;
    c.moveTo(ax + nx * wa, ay + ny * wa);
    c.quadraticCurveTo(mx + nx * (wm + 2 * p), my + ny * (wm + 2 * p), bx + nx * wb, by + ny * wb);
    c.arc(bx, by, wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
    c.quadraticCurveTo(mx - nx * (wm + 2 * q), my - ny * (wm + 2 * q), ax - nx * wa, ay - ny * wa);
    c.arc(ax, ay, wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
    c.closePath();
  }
  /* tlapa: kompaktní oválná, prsty k zemi, mírně dopředu */
  function pawPath(c, x, y, a) { ellr(c, x + Math.cos(a) * 0.026, y + Math.sin(a) * 0.022, 0.052, 0.028, a); }
  function toes(c, x, y, a, MC) {
    var ca = Math.cos(a), sa = Math.sin(a), px0 = x + ca * 0.026, py0 = y + sa * 0.022;
    c.strokeStyle = MC.whiteS; c.lineWidth = 0.008; c.beginPath();
    for (var t = 0; t < 3; t++) { var o = 0.0 + t * 0.017; c.moveTo(px0 + ca * o - sa * 0.024, py0 + sa * o + ca * 0.024); c.lineTo(px0 + ca * o - sa * 0.004, py0 + sa * o + ca * 0.004); }
    c.stroke();
  }
  /* ---------- noha: přední (loket dozadu) ---------- */
  var LEG = { nbx: 0, nby: 0, tbx: 0, tby: 0, fx: 0, fy: 0, fo: 0 };
  function frontLeg(c, P, jx, jy, tx, ty, fold, pass, far, MC) {
    /* 3 články: rameno → loket (dozadu) → zápěstí (carpus) → tlapa. Ve švihu se záprstí přehne dozadu pod tělo. */
    var pa = -1.38 - fold * 2.1, pl = 0.085;
    var cxT = tx - Math.cos(-1.38) * pl + fold * 0.04, cyT = ty - Math.sin(-1.38) * pl + fold * 0.05;
    ik(jx, jy, cxT, cyT, 0.215, 0.205, -1);
    var kx = J.kx, ky = J.ky, wx = J.ex, wy = J.ey, ex = wx + Math.cos(pa) * pl, ey = wy + Math.sin(pa) * pl;
    var pad = pa + 1.45;
    var fdx = wx - kx, fdy = wy - ky, fd = Math.sqrt(fdx * fdx + fdy * fdy) || 1, bnx = -fdy / fd, bny = fdx / fd;
    if (bnx > 0) { bnx = -bnx; bny = -bny; }               /* bn = zadní strana předloktí */
    var ox = kx + bnx * 0.03 + fdx / fd * 0.005, oy = ky + bny * 0.03 + fdy / fd * 0.005;   /* hrot lokte */
    c.beginPath();
    mlimb(c, jx, jy, kx, ky, 0.066, 0.042, 0.004, 0.006);
    mlimb(c, kx, ky, wx, wy, 0.04, 0.025, 0.007, 0.003);  /* předloktí: sval nahoře, štíhlé k zápěstí */
    ellr(c, ox, oy, 0.034, 0.034, 0); ellr(c, wx, wy, 0.03, 0.032, 0);
    mlimb(c, wx, wy, ex, ey + 0.024, 0.026, 0.024, 0, 0);
    pawPath(c, ex, ey + 0.018, pad);
    if (pass === 0) { c.fillStyle = MC.line; c.fill(); c.lineWidth = 0.026; c.strokeStyle = MC.line; c.stroke(); return; }
    c.fillStyle = far ? MC.farW : MC.white; c.fill();
    /* horní část: měď (rameno, loket a horní předloktí) */
    c.beginPath(); mlimb(c, jx, jy, kx, ky, 0.066, 0.042, 0.004, 0.006); ellr(c, ox, oy, 0.034, 0.034, 0);
    mlimb(c, kx, ky, kx + fdx * 0.58, ky + fdy * 0.58, 0.04, 0.031, 0.007, 0.003); c.fillStyle = far ? MC.farT : MC.tan; c.fill();
    if (!far) {
      /* kloub zápěstí: jemná linka; rezavé pihy na bílé */
      c.beginPath(); c.moveTo(wx - bnx * 0.024, wy - bny * 0.024 + 0.004); c.quadraticCurveTo(wx + fdx / fd * 0.012, wy + fdy / fd * 0.012, wx + bnx * 0.02, wy + bny * 0.02);
      c.lineWidth = 0.007; c.strokeStyle = MC.whiteS; c.stroke();
      c.fillStyle = MC.rust; c.beginPath();
      for (var i = 0; i < 7; i++) { var u2 = 0.62 + hash(i, 5) * 0.36, sd = (hash(i, 6) - 0.5) * 0.03; ellr(c, kx + fdx * u2 - bnx * sd, ky + fdy * u2 - bny * sd, 0.006 + 0.003 * hash(i, 7), 0.006, 0); }
      for (i = 0; i < 3; i++) { var u3 = 0.2 + i * 0.3; ellr(c, wx + (ex - wx) * u3 + 0.006 * (i % 2), wy + (ey - wy) * u3, 0.006, 0.006, 0); }
      c.fill();
      toes(c, ex, ey + 0.018, pad, MC);
    }
  }
  /* ---------- noha: zadní (koleno dopředu, hlezno dozadu) ---------- */
  function hindLeg(c, P, jx, jy, tx, ty, hk, pass, far, MC) {
    /* hlezno nad tlapou, šikmo dozadu; hk = 0 stojí, 1 složené (švih) */
    var ha = 2.0 + hk * 0.8 - (P.sit * 1.6), hx = tx + Math.cos(ha) * 0.155 * (1 - P.sit * 0.2), hy = ty + Math.sin(ha) * 0.155;   /* hlezno (hock) zřetelně za a nad tlapou */
    if (P.sit > 0.5) { hx = tx - 0.17; hy = ty + 0.04; }
    ik(jx, jy, hx, hy, 0.2, 0.205, 1);
    var kx = J.kx, ky = J.ky;
    var gdx = hx - kx, gdy = hy - ky, gd = Math.sqrt(gdx * gdx + gdy * gdy) || 1, bnx = -gdy / gd, bny = gdx / gd; if (bnx > 0) { bnx = -bnx; bny = -bny; }
    var hpx = hx + bnx * 0.02 - gdx / gd * 0.008, hpy = hy + bny * 0.02 - gdy / gd * 0.008;    /* hrot hlezna */
    var pa = Math.atan2(ty - hy, tx - hx) + 1.57;
    c.beginPath();
    mlimb(c, jx, jy, kx, ky, 0.095, 0.05, 0.01, 0.012);           /* stehno */
    ellr(c, kx, ky, 0.05, 0.05, 0);                               /* koleno */
    mlimb(c, kx, ky, hx, hy, 0.046, 0.024, 0.0, 0.016);            /* holeň: lýtkový sval vzadu */
    ellr(c, hpx, hpy, 0.03, 0.03, 0);
    mlimb(c, hx, hy, tx, ty + 0.02, 0.025, 0.023, 0, 0);           /* záprstí */
    pawPath(c, tx, ty + 0.021, 0.0);
    if (pass === 0) { c.fillStyle = MC.line; c.fill(); c.lineWidth = 0.026; c.strokeStyle = MC.line; c.stroke(); return; }
    c.fillStyle = far ? MC.far : MC.merle; c.fill();
    /* měď na zadní straně holeně + bílé záprstí a tlapka */
    c.beginPath(); mlimb(c, kx + gdx * 0.2 + bnx * 0.022, ky + gdy * 0.2 + bny * 0.022, hpx + bnx * 0.002, hpy + bny * 0.002, 0.022, 0.02, 0, 0.008); c.fillStyle = far ? MC.farT : MC.tan; c.fill();
    c.beginPath(); pawPath(c, tx, ty + 0.021, 0.0); mlimb(c, hx + (tx - hx) * 0.16, hy + (ty - hy) * 0.16, tx, ty + 0.02, 0.025, 0.024, 0, 0); c.fillStyle = far ? MC.farW : MC.white; c.fill();
    if (!far) {
      c.fillStyle = MC.rust; c.beginPath();
      for (var sq = 0; sq < 5; sq++) { var uu = 0.25 + sq * 0.15; ellr(c, hx + (tx - hx) * uu + 0.008 * (sq % 2) - 0.004, hy + (ty - hy) * uu, 0.006 + 0.002 * (sq % 2), 0.006, 0); }
      c.fill();
      /* linka kolene a přední hrany stehna (sval) */
      c.globalAlpha = 0.5; c.lineWidth = 0.01; c.strokeStyle = MC.merleD; c.beginPath();
      c.moveTo(jx + (kx - jx) * 0.25 + 0.05, jy + (ky - jy) * 0.25); c.quadraticCurveTo(kx + 0.05, ky + 0.06, kx + 0.02, ky - 0.03); c.stroke(); c.globalAlpha = 1;
      toes(c, tx, ty + 0.021, 0.0, MC);
    }
  }

  /* ---------- srst: jemné merle tečkování (vzorek), stín břicha, světelný lem hřbetu — vše se peče do sprite ---------- */
  var TICK = null, TICKW = null;
  function tickPat(c, MC) {
    if (typeof document === 'undefined') return null;
    if (!TICK) {
      var cv = document.createElement('canvas'); cv.width = cv.height = 96; var q = cv.getContext('2d'), r = rng32(77);
      for (var i = 0; i < 260; i++) { var x = r() * 96, y = r() * 96, k = r(); q.fillStyle = k < 0.45 ? 'rgba(60,44,40,0.5)' : k < 0.75 ? 'rgba(90,80,84,0.45)' : 'rgba(255,248,240,0.4)'; q.beginPath(); q.ellipse(x, y, 0.9 + r() * 1.4, 0.6 + r() * 0.8, r() * 3, 0, 6.2832); q.fill(); }
      TICK = cv;
    }
    var pt = c.createPattern(TICK, 'repeat'); if (pt && pt.setTransform && typeof DOMMatrix !== 'undefined') pt.setTransform(new DOMMatrix([0.004, 0, 0, 0.004, 0, 0]));
    return pt;
  }
  function coatFX(c, MC, topY, botY) {
    /* jen jemný stín břicha (žádná textura přes celý trup — skvrny musí být čisté a ostré) */
  }
  /* ---------- trup (cesta) ---------- */
  var BP = new Float32Array(40);
  function torsoPts(P) {
    /* poměry podle fotky 03: délka trupu ≈ 1.05–1.1 × kohoutek, hluboký hrudník (spodek ≈ polovina výšky), vtažené břicho */
    var f = P.flex, Sx = 0.155 + 0.045 * f, Sy = P.shY, Hx = -0.205 - 0.045 * f, Hy = P.hipY, mx = (Sx + Hx) / 2, my = (Sy + Hy) / 2, s = P.sit;
    var i = 0;
    BP[i++] = Sx - 0.03; BP[i++] = Sy + 0.075;                         /* 0 kohoutek */
    BP[i++] = mx; BP[i++] = my + 0.052 + 0.035 * Math.max(0, -f) - 0.008 * Math.max(0, f);   /* 1 hřbet (při shrnutí se klene) */
    BP[i++] = Hx + 0.03; BP[i++] = Hy + 0.065;                         /* 2 záď */
    BP[i++] = Hx - 0.14 - s * 0.03; BP[i++] = Hy - 0.03;               /* 3 zadek (sedací hrbol) */
    BP[i++] = Hx - 0.1 - s * 0.02; BP[i++] = Hy - 0.225 - s * 0.03;    /* 4 stehno vzadu dole */
    BP[i++] = Hx + 0.08 + s * 0.08; BP[i++] = Hy - 0.195 + s * 0.04;  /* 5 slabina / koleno */
    BP[i++] = mx - 0.06; BP[i++] = Math.min(Sy, Hy) - 0.14;          /* 6 břicho (vtažené) */
    BP[i++] = Sx - 0.035; BP[i++] = Sy - 0.28;                        /* 7 spodek hrudníku za loktem */
    BP[i++] = Sx + 0.125; BP[i++] = Sy - 0.1;                          /* 8 hruď vpředu (prsní kost) */
    BP[i++] = Sx + 0.115; BP[i++] = Sy + 0.02;                         /* 9 krk dole */
  }
  function torsoPath(c) {
    c.moveTo(BP[0], BP[1]);
    c.bezierCurveTo(BP[0] - 0.08, BP[1] + 0.005, BP[2] + 0.1, BP[3] + 0.005, BP[2], BP[3]);
    c.bezierCurveTo(BP[2] - 0.1, BP[3] - 0.005, BP[4] + 0.07, BP[5] + 0.03, BP[4], BP[5]);
    c.bezierCurveTo(BP[4] - 0.035, BP[5] - 0.025, BP[6] + 0.03, BP[7] + 0.09, BP[6], BP[7]);
    c.bezierCurveTo(BP[6] - 0.02, BP[7] - 0.06, BP[8] - 0.05, BP[9] - 0.045, BP[8], BP[9]);
    c.bezierCurveTo(BP[8] + 0.05, BP[9] - 0.03, BP[10] - 0.05, BP[11] - 0.04, BP[10], BP[11]);
    c.bezierCurveTo(BP[10] + 0.04, BP[11] + 0.03, BP[12] - 0.06, BP[13] - 0.005, BP[12], BP[13]);
    c.bezierCurveTo(BP[12] + 0.07, BP[13] - 0.005, BP[14] - 0.1, BP[15] + 0.0, BP[14], BP[15]);
    c.bezierCurveTo(BP[14] + 0.08, BP[15] + 0.015, BP[16] - 0.0, BP[17] - 0.07, BP[16], BP[17]);
    c.bezierCurveTo(BP[16] + 0.012, BP[17] + 0.04, BP[18] + 0.01, BP[19] - 0.05, BP[18], BP[19]);
    c.closePath();
  }

  /* ---------- ocas (řetěz článků) ---------- */
  var TAILN = 8;
  function tailChain(P, bx, by, t) {
    /* nasazení ocasu: vodorovně až mírně vzhůru (prapor), konec se zvedá */
    var a = Math.PI - 0.72 + P.tailA, seg = 0.058;
    TX[0] = bx; TY[0] = by;
    for (var i = 1; i <= TAILN; i++) {
      var u = i / TAILN;
      a += P.tailC * 0.2 * u + Math.sin(P.tailPh - i * 0.75) * P.tailW * (0.1 + 0.1 * u);   /* vlna putuje ke špičce, konec se víc ohýbá */
      TA[i] = a; TX[i] = TX[i - 1] + Math.cos(a) * seg; TY[i] = TY[i - 1] + Math.sin(a) * seg;
      if (TY[i] < 0.03 - P.oy) { TY[i] = 0.03 - P.oy; }
    }
  }
  /* prapor: horní hrana hladká, spodní (strana +n) s chomáči opeření; fr = 0 bez chomáčů */
  function tailPath(c, from, to, wmul, fr) {
    var i, w, nx, ny, a, a2, w2;
    for (i = from; i <= to; i++) {
      a = TA[Math.max(1, i)]; w = tw(i) * wmul; nx = -Math.sin(a); ny = Math.cos(a);
      if (i === from) c.moveTo(TX[i] + nx * w, TY[i] + ny * w); else c.lineTo(TX[i] + nx * w, TY[i] + ny * w);
      if (fr && i < to && i >= 3) {   /* chomáč mezi články: špička ven a dozadu */
        a2 = TA[i + 1]; w2 = (tw(i) + tw(i + 1)) * 0.5 * wmul * (1.1 + 0.05 * (i % 2));
        var mx2 = (TX[i] + TX[i + 1]) * 0.5 + Math.cos(a2) * 0.03, my2 = (TY[i] + TY[i + 1]) * 0.5 + Math.sin(a2) * 0.03;
        c.lineTo(mx2 - Math.sin(a2) * w2, my2 + Math.cos(a2) * w2);
      }
    }
    a = TA[to]; c.arc(TX[to], TY[to], tw(to) * wmul, a + 1.5708, a - 1.5708, true);
    for (i = to; i >= from; i--) { a = TA[Math.max(1, i)]; w = tw(i) * wmul; nx = -Math.sin(a); ny = Math.cos(a); c.lineTo(TX[i] - nx * w, TY[i] - ny * w); }
    c.closePath();
  }
  function tw(i) { var u = i / TAILN; return 0.019 + 0.043 * Math.sin(Math.min(1, u * 1.08) * 2.9); }

  var PR = { x: 0, y: 0, z: 0 };   /* scratch bod */
  /* FACE2 >>> sdílený čelní portrét a sed čelem (stejná Missi jako ve hře Útěk). NEUPRAVOVAT ZDE —
     zkopírováno skriptem tools_missi/sync_face2.py z tools_utek/src/32_face2.js (2026-12-16 10:38), 35_frontsit.js (2026-12-16 10:39), 21_rear2d.js */
  var MC2 = {
    /* červený (čokoládový) merle podle fotek: teplá růžovošedá béžová, čokoládové skvrny, měď na stehnech a hleznech */
    merle: '#B9A498', merleL: '#D3C3B7', merleD: '#6B4536', merleB: '#8A5E4C', merleS: '#A69083', copper: '#C27B46', copperD: '#9A5A30',
    white: '#F8F2EA', cream: '#EDE3D6', creamS: '#D8CBBD', line: '#3B2A25', pad: '#4E3A36', earIn: '#E3B096', speck: '#9A5A40', nose: '#6A3F33'
  };
  function lw2(c, w) { c.lineWidth = w || 0.024; c.strokeStyle = MC2.line; c.lineJoin = 'round'; c.lineCap = 'round'; }
  function ol2(c, fill, w) { lw2(c, w); c.stroke(); c.fillStyle = fill; c.fill(); }
  function torn2(c, x, y, rx, ry, rot, seed) {
    var cr = Math.cos(rot), sr = Math.sin(rot);
    for (var i = 0; i <= 14; i++) { var a = i / 14 * 6.2832, k = 0.72 + 0.5 * hash(i % 14, seed), px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; var X = x + px * cr - py * sr, Y = y + px * sr + py * cr; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
    c.closePath();
  }
  function cloud2(c, x, y, rx, ry, seed, C) {
    var i, n = 6;
    c.globalAlpha = 0.45; c.fillStyle = C.merleB; c.beginPath();
    for (i = 0; i < n; i++) { var a = i / n * 6.2832 + hash(i, seed) * 0.8, d = 0.45 + 0.3 * hash(i, seed + 1); torn2(c, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, rx * (0.45 + 0.2 * hash(i, seed + 2)), ry * (0.45 + 0.2 * hash(i, seed + 3)), a, seed + 10 + i); }
    c.fill();
    c.globalAlpha = 0.55; c.fillStyle = C.merleD; c.beginPath();
    for (i = 0; i < 4; i++) { var a2 = i / 4 * 6.2832 + hash(i, seed + 4), d2 = 0.3 * hash(i, seed + 5); torn2(c, x + Math.cos(a2) * rx * d2, y + Math.sin(a2) * ry * d2, rx * (0.35 + 0.2 * hash(i, seed + 6)), ry * (0.35 + 0.2 * hash(i, seed + 7)), a2, seed + 20 + i); }
    c.fill(); c.globalAlpha = 1;
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, x - rx * 1.1, x + rx * 1.1, y - ry * 1.1, y + ry * 1.1, 10, seed + 40, Math.min(rx, ry) * 0.18); c.fill();
  }
  function flecks2(c, x0, x1, y0, y1, n, seed, sz) {
    for (var i = 0; i < n; i++) { var r = sz * (0.35 + 0.65 * hash(i, seed + 2)); torn2(c, x0 + (x1 - x0) * hash(i, seed), y0 + (y1 - y0) * hash(i, seed + 1), r * (0.8 + 0.6 * hash(i, seed + 3)), r * 0.7, hash(i, seed + 4) * 3, seed + 5 + i); }
  }
  var FC = { merle: '#AE988B', merleL: '#C9B9AD', merleM: '#9C8476', choc: '#5E3B2D', chocD: '#46291F', chocM: '#7A5242', chocE: '#86604F', copper: '#AE6B3B', copperL: '#C68650', copperE: '#BE7C48', white: '#FAF5EE', whiteS: '#E3D6C8',
    earIn: '#E0A99A', earTan: '#A9724A', earTanL: '#C79368', earFur: '#ECD6C2', earBack: '#6A4637', earBackL: '#8C6556', blue: '#BCDDEE', blueD: '#4F86AD', amber: '#C98A2E', amberL: '#E0AE55', amberD: '#73461C', ring: '#F4EFE7', pupil: '#1E1411',
    nose: '#64392E', noseL: '#8E5E4F', lip: '#B99593', mouth: '#5C2730', tongue: '#E9798C', tongueD: '#C45569', speck: '#8A5541', line: '#3B2A25' };
  function fol(c, f, w) { c.lineWidth = w || 0.05; c.strokeStyle = FC.line; c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); if (f) { c.fillStyle = f; c.fill(); } }
  /* obrys hlavy (obkreslený z fotky 08, mřížka 0,1 jednotky) */
  var SKR = [[0, 0.92], [0.26, 0.93], [0.48, 0.9], [0.62, 0.8], [0.8, 0.68], [0.91, 0.42], [0.95, 0.14], [0.97, -0.02], [0.96, -0.1], [0.91, -0.22],
    [0.76, -0.44], [0.58, -0.66], [0.46, -0.84], [0.37, -0.97], [0.22, -1.05], [0, -1.05]];
  function face2Skull(c) {
    var R = SKR;
    c.moveTo(R[0][0], R[0][1]);
    c.bezierCurveTo(R[1][0], R[1][1], R[2][0], R[2][1], R[3][0], R[3][1]);
    c.bezierCurveTo(R[4][0], R[4][1], R[5][0], R[5][1], R[6][0], R[6][1]);
    c.bezierCurveTo(R[7][0], R[7][1], R[8][0], R[8][1], R[9][0], R[9][1]);
    c.lineTo(R[10][0], R[10][1]); c.lineTo(R[11][0], R[11][1]);
    c.quadraticCurveTo(R[12][0] + 0.02, R[12][1], R[13][0], R[13][1]);
    c.quadraticCurveTo(R[14][0] + 0.06, R[14][1] - 0.02, R[15][0], R[15][1]);
    c.quadraticCurveTo(-R[14][0] - 0.06, R[14][1] - 0.02, -R[13][0], R[13][1]);
    c.quadraticCurveTo(-R[12][0] - 0.02, R[12][1], -R[11][0], R[11][1]);
    c.lineTo(-R[10][0], R[10][1]); c.lineTo(-R[9][0], R[9][1]);
    c.bezierCurveTo(-R[8][0], R[8][1], -R[7][0], R[7][1], -R[6][0], R[6][1]);
    c.bezierCurveTo(-R[5][0], R[5][1], -R[4][0], R[4][1], -R[3][0], R[3][1]);
    c.bezierCurveTo(-R[2][0], R[2][1], -R[1][0], R[1][1], R[0][0], R[0][1]); c.closePath();
  }
  /* geometrie ucha (sdílená s chomáči u kořene) */
  var EG = { Ax: 0, Ay: 0, Bx: 0, By: 0, Tx: 0, Ty: 0, ux: 0, uy: 0, nx: 0, ny: 0 };
  function earGeom(sd, raise, out) {
    var Ax = sd * 0.4, Ay = 0.92, Bx = sd * 0.92, By = 0.38, Mx = (Ax + Bx) / 2, My = (Ay + By) / 2;
    var ang = sd * (0.42 + out - 0.05 * raise), L = 1.18 + 0.07 * raise;
    var ux = Math.sin(ang), uy = Math.cos(ang);
    EG.Ax = Ax; EG.Ay = Ay; EG.Bx = Bx; EG.By = By; EG.Tx = Mx + ux * L; EG.Ty = My + uy * L; EG.ux = ux; EG.uy = uy; EG.L = L; EG.ang = ang;
    EG.nx = sd * uy; EG.ny = -sd * ux;      /* kolmice ven (od vnitřní hrany k vnější) */
  }
  /* bod na hraně ucha: side -1 vnitřní, +1 vnější; t 0 kořen .. 1 špička; vypouklost bul */
  function earPt(side, t, bul) {
    var E = EG, sx = side < 0 ? E.Ax : E.Bx, sy = side < 0 ? E.Ay : E.By, b = (bul || 0) * Math.sin(Math.min(1, t) * 2.7) * side;
    return [sx + (E.Tx - sx) * t + E.nx * b, sy + (E.Ty - sy) * t + E.ny * b];
  }
  function face2Ear(c, sd, raise, fold, out) {
    earGeom(sd, raise, out);
    var E = EG, q = fold > 0.04 ? 0.64 : 1, i, t;
    function edge(side, t0, t1, n) { for (var k = 0; k <= n; k++) { var p = earPt(side, t0 + (t1 - t0) * k / n, side < 0 ? 0.08 : 0.15); c.lineTo(p[0], p[1]); } }
    function lower() {
      c.moveTo(E.Ax, E.Ay); edge(-1, 0, q < 1 ? q : 0.9, 10);
      if (q < 1) { var a = earPt(-1, q, 0.08), b = earPt(1, q, 0.15); c.quadraticCurveTo((a[0] + b[0]) / 2 + E.ux * 0.04, (a[1] + b[1]) / 2 + E.uy * 0.04, b[0], b[1]); }
      else { var p1 = earPt(-1, 0.9, 0.08), p2 = earPt(1, 0.9, 0.15); c.bezierCurveTo(p1[0] + E.ux * 0.1, p1[1] + E.uy * 0.1, p2[0] + E.ux * 0.1, p2[1] + E.uy * 0.1, p2[0], p2[1]); }
      for (var k = 10; k >= 0; k--) { var p = earPt(1, (q < 1 ? q : 0.9) * k / 10, 0.15); c.lineTo(p[0], p[1]); }
      c.quadraticCurveTo(sd * 0.6, 0.6, E.Ax, E.Ay); c.closePath();
    }
    /* hřbet a okraj: tmavě hnědý */
    c.beginPath(); lower(); fol(c, FC.earBack, 0.05);
    c.save(); c.beginPath(); lower(); c.clip();
    /* vnitřek: hnědo-měděná srst, odsazená od okrajů (vnější okraj širší tmavý) */
    var qq = q < 1 ? q : 0.92, P1 = [], P2 = [];
    for (t = 0; t <= 1.0001; t += 0.1) { var a1 = earPt(-1, t * qq, 0.08), b1 = earPt(1, t * qq, 0.15); P1.push([a1[0] + (b1[0] - a1[0]) * 0.08, a1[1] + (b1[1] - a1[1]) * 0.08]); P2.push([a1[0] + (b1[0] - a1[0]) * (0.8 - 0.12 * t), a1[1] + (b1[1] - a1[1]) * (0.8 - 0.12 * t)]); }
    c.beginPath(); c.moveTo(P1[0][0], P1[0][1] - 0.12); for (t = 0; t < P1.length; t++) c.lineTo(P1[t][0], P1[t][1]);
    for (t = P2.length - 1; t >= 0; t--) c.lineTo(P2[t][0], P2[t][1]); c.lineTo(P2[0][0], P2[0][1] - 0.12); c.closePath();
    c.fillStyle = FC.earTan; c.fill();
    /* růžová jen uprostřed */
    var cx0 = (E.Ax + E.Bx) / 2, cy0 = (E.Ay + E.By) / 2;
    c.fillStyle = FC.earIn; c.beginPath(); ell(c, cx0 + E.ux * E.L * 0.42 - E.nx * 0.02, cy0 + E.uy * E.L * 0.42 - E.ny * 0.02, 0.09, E.L * 0.24 * qq, -E.ang); c.fill();
    c.fillStyle = FC.earTanL; c.globalAlpha = 0.5; c.beginPath(); ell(c, cx0 + E.ux * 0.2 - E.nx * 0.04, cy0 + E.uy * 0.2 - E.ny * 0.04, 0.12, 0.2, -E.ang); c.fill(); c.globalAlpha = 1;
    /* srst z vnitřní hrany přes růžovou (světlé chomáčky) */
    c.strokeStyle = FC.earFur; c.lineWidth = 0.016; c.globalAlpha = 0.5; c.beginPath();
    for (i = 0; i < 3; i++) { var p = earPt(-1, (0.08 + i * 0.1 + hash(i, 160 + sd) * 0.04) * qq, 0.08), fl = 0.1 + 0.09 * hash(i, 162 + sd), x0 = p[0] + E.nx * 0.04, y0 = p[1] + E.ny * 0.04; c.moveTo(x0, y0); c.quadraticCurveTo(x0 + E.nx * fl * 0.6, y0 + E.ny * fl * 0.6 + 0.02, x0 + E.nx * fl + E.ux * fl * 0.5, y0 + E.ny * fl + E.uy * fl * 0.5); }
    c.stroke(); c.globalAlpha = 1;
    c.strokeStyle = FC.earTan; c.lineWidth = 0.016; c.beginPath();
    for (i = 0; i < 0; i++) { p = earPt(1, (0.2 + i * 0.12) * qq, 0.15); x0 = p[0] - E.nx * 0.1; y0 = p[1] - E.ny * 0.1; c.moveTo(x0, y0); c.lineTo(x0 - E.nx * 0.08 + E.ux * 0.05, y0 - E.ny * 0.08 + E.uy * 0.05); }
    c.stroke();
    /* pihy na tmavém okraji */
    c.fillStyle = FC.earBackL; c.beginPath(); for (i = 0; i < 12; i++) { var pq = earPt(1, (0.1 + hash(i, 90 + sd) * 0.85) * qq, 0.15); ell(c, pq[0] - E.nx * 0.04, pq[1] - E.ny * 0.04, 0.018, 0.016, 0); } c.fill();
    c.restore();
    if (q < 1) {
      /* měkce překlopená horní třetina: zakulacený lalok, vidíme pihovatý hřbet ucha */
      var b2 = earPt(-1, q, 0.08), d2 = earPt(1, q, 0.15), fmx = (b2[0] + d2[0]) / 2, fmy = (b2[1] + d2[1]) / 2;
      var rot = -sd * (1.5 + fold * 0.9), rl = E.L * (1 - q) * 0.95, vx = E.ux * Math.cos(rot) - E.uy * Math.sin(rot), vy = E.ux * Math.sin(rot) + E.uy * Math.cos(rot);
      var T2x = fmx + vx * rl, T2y = fmy + vy * rl, wx = -vy * sd, wy = vx * sd;
      var Wx = d2[0] - b2[0], Wy = d2[1] - b2[1], dvw = Wx * vx + Wy * vy, px2 = Wx - dvw * vx, py2 = Wy - dvw * vy, pl = Math.sqrt(px2 * px2 + py2 * py2) || 1, Wl = Math.sqrt(Wx * Wx + Wy * Wy);
      px2 /= pl; py2 /= pl; var hw2 = Wl * 0.62;
      c.beginPath(); c.moveTo(b2[0], b2[1]);
      var Mx2 = fmx + vx * rl * 1.15, My2 = fmy + vy * rl * 1.15;
      c.quadraticCurveTo(b2[0] + vx * rl * 1.15, b2[1] + vy * rl * 1.15, Mx2, My2);
      c.quadraticCurveTo(d2[0] + vx * rl * 1.15, d2[1] + vy * rl * 1.15, d2[0], d2[1]);
      T2x = Mx2; T2y = My2;
      c.quadraticCurveTo(fmx + E.ux * 0.06, fmy + E.uy * 0.06, b2[0], b2[1]); c.closePath(); fol(c, FC.earBack, 0.045);
      c.fillStyle = FC.earBackL; c.beginPath(); for (i = 0; i < 7; i++) { var w = 0.15 + hash(i, 95) * 0.7, w2 = (hash(i, 96) - 0.5) * 0.12; ell(c, fmx + (T2x - fmx) * w + wx * w2, fmy + (T2y - fmy) * w + wy * w2, 0.02, 0.017, 0); } c.fill();
      c.strokeStyle = FC.chocD; c.lineWidth = 0.02; c.beginPath(); c.moveTo(fmx + E.ux * 0.03 - (d2[0] - b2[0]) * 0.3, fmy + E.uy * 0.03 - (d2[1] - b2[1]) * 0.3); c.quadraticCurveTo(fmx + E.ux * 0.07, fmy + E.uy * 0.07, fmx + E.ux * 0.03 + (d2[0] - b2[0]) * 0.3, fmy + E.uy * 0.03 + (d2[1] - b2[1]) * 0.3); c.stroke();
    }
  }
  /* chomáč srsti vyčnívající z obrysu: p bod obrysu, (nx,ny) ven, (tx,ty) podél, h výška, col barva srsti */
  function tuft(c, px, py, nx, ny, tx, ty, h, w, col) {
    var kx = px + nx * h + tx * w * 0.5, ky = py + ny * h + ty * w * 0.5;
    c.beginPath(); c.moveTo(px - tx * w * 1.1 - nx * 0.045, py - ty * w * 1.1 - ny * 0.045); c.lineTo(px - tx * w, py - ty * w);
    c.quadraticCurveTo(px - tx * w * 0.2 + nx * h * 0.5, py - ty * w * 0.2 + ny * h * 0.5, kx, ky);
    c.quadraticCurveTo(px + tx * w * 0.5 + nx * h * 0.3, py + ty * w * 0.5 + ny * h * 0.3, px + tx * w, py + ty * w);
    c.lineTo(px + tx * w * 1.1 - nx * 0.045, py + ty * w * 1.1 - ny * 0.045); c.closePath(); c.fillStyle = col; c.fill();
    c.beginPath(); c.moveTo(px - tx * w, py - ty * w); c.quadraticCurveTo(px - tx * w * 0.2 + nx * h * 0.5, py - ty * w * 0.2 + ny * h * 0.5, kx, ky);
    c.quadraticCurveTo(px + tx * w * 0.5 + nx * h * 0.3, py + ty * w * 0.5 + ny * h * 0.3, px + tx * w, py + ty * w);
    c.lineWidth = 0.05; c.strokeStyle = FC.line; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
  /* chomáče na kořenech uší a na lících (srst, ne plast) */
  function faceTufts(c) {
    var T = [ /* x, y, úhel normály, výška, šířka, barva vlevo, vpravo */
      [0.56, 0.86, 0.55, 0.14, 0.08, FC.choc, FC.merle], [0.74, 0.72, 0.75, 0.13, 0.08, FC.choc, FC.chocM], [0.86, 0.54, 0.9, 0.1, 0.07, FC.choc, FC.chocM],
      [0.95, -0.1, 1.95, 0.09, 0.07, FC.choc, FC.copper], [0.82, -0.34, 2.2, 0.08, 0.06, FC.copper, FC.copper]];
    for (var i = 0; i < T.length; i++) for (var sd = -1; sd <= 1; sd += 2) {
      var a = T[i][2], nx = sd * Math.sin(a), ny = Math.cos(a), tx = -ny * sd, ty = nx * sd;
      tuft(c, sd * T[i][0], T[i][1], nx, ny, tx * -1, ty * -1, T[i][3], T[i][4], sd < 0 ? T[i][5] : T[i][6]);
    }
  }
  /* nepravidelná skvrna z bodů (roztřepený okraj) */
  function blot2(c, pts, seed, j) {
    var n = pts.length, i, k;
    for (i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      if (!i) c.moveTo(a[0], a[1]);
      for (k = 1; k <= 3; k++) { var t = k / 4, dx = b[0] - a[0], dy = b[1] - a[1], r = (hash(i * 4 + k, seed) - 0.5) * (j || 0.06); c.lineTo(a[0] + dx * t - dy * r * 2, a[1] + dy * t + dx * r * 2); }
      c.lineTo(b[0], b[1]);
    }
    c.closePath();
  }
  /* měkká skvrna: tenký světlejší okraj + tmavé jádro + světlejší vnitřní tón (ne „vystřižený papír") */
  function softBlot(c, pts, seed, j, col, edge, inner) {
    c.beginPath(); blot2(c, pts, seed, j); c.fillStyle = col; c.fill();
    c.lineWidth = 0.035; c.strokeStyle = edge; c.lineJoin = 'round'; c.stroke();
    if (inner) {
      var cx = 0, cy = 0, n = pts.length, i, P = [];
      for (i = 0; i < n; i++) { cx += pts[i][0] / n; cy += pts[i][1] / n; }
      for (i = 0; i < n; i++) P.push([cx + (pts[i][0] - cx) * 0.5 + (hash(i, seed + 3) - 0.5) * 0.04, cy + (pts[i][1] - cy) * 0.45]);
      c.globalAlpha = 0.35; c.beginPath(); blot2(c, P, seed + 7, j); c.fillStyle = inner; c.fill(); c.globalAlpha = 1;
    }
  }
  var SMALL = false;
  function face2(c, P, MC) {
    var tongue = P.tongue || 0, pp = P.puppy || 0, eye = P.eye === undefined ? 1 : P.eye, i, x, y, u, v;
    var happy = (P.mouth || 0) > 0.2;
    var TM0 = c.getTransform ? c.getTransform() : null, UPX = TM0 ? Math.sqrt(TM0.a * TM0.a + TM0.b * TM0.b) : 100; SMALL = UPX < 45;
    var twL = P.earF || 0, twR = P.earN || 0;
    /* uši (za hlavou): obě se mírně kloní ven; její levé (vpravo na obrázku) se ve třetině překlápí; psí oči = uši níž a do stran */
    face2Ear(c, -1, twR * 0.8 - pp * 0.6, 0, -0.02 + pp * 0.28);
    face2Ear(c, 1, twL * 0.8 - pp * 0.6, Math.max(0, 0.6 - twL * 0.6) + pp * 0.15, 0.06 + pp * 0.24);
    /* lebka */
    c.beginPath(); face2Skull(c); fol(c, FC.merle, 0.06);
    c.save(); c.beginPath(); face2Skull(c); c.clip();
    /* světlejší a tmavší merle tečky po celé béžové hlavě */
    c.fillStyle = FC.merleL; c.beginPath(); for (i = 0; i < 16; i++) torn2(c, (hash(i, 50) - 0.5) * 1.7, -0.1 + hash(i, 51) * 0.95, 0.03 + 0.04 * hash(i, 52), 0.025, hash(i, 53) * 3, 54 + i); c.fill();
    c.fillStyle = FC.merleM; c.beginPath(); for (i = 0; i < 20; i++) torn2(c, (hash(i, 150) - 0.5) * 1.7, -0.1 + hash(i, 151) * 0.95, 0.025 + 0.03 * hash(i, 152), 0.02, hash(i, 153) * 3, 154 + i); c.fill();
    c.fillStyle = FC.chocM; c.beginPath(); for (i = 0; i < 30; i++) { x = (hash(i, 55) - 0.5) * 1.8; y = -0.2 + hash(i, 56) * 1.05; torn2(c, x, y, 0.018 + 0.026 * hash(i, 57), 0.014 + 0.014 * hash(i, 58), hash(i, 59) * 3, 60 + i); } c.fill();
    c.fillStyle = FC.choc; c.beginPath(); for (i = 0; i < 44; i++) { x = (hash(i, 61) - 0.5) * 1.8; y = -0.1 + hash(i, 62) * 0.95; ell(c, x, y, 0.012 + 0.014 * hash(i, 63), 0.01 + 0.011 * hash(i, 64), hash(i, 65) * 3); } c.fill();
    if (!SMALL) { c.globalAlpha = 0.7; c.fillStyle = FC.chocM; c.beginPath(); for (i = 0; i < 60; i++) ell(c, (hash(i, 180) - 0.5) * 1.9, -0.25 + hash(i, 181) * 1.15, 0.009 + 0.01 * hash(i, 182), 0.008 + 0.007 * hash(i, 183), hash(i, 184) * 3); c.fill();
    c.fillStyle = FC.merleL; c.beginPath(); for (i = 0; i < 40; i++) ell(c, (hash(i, 185) - 0.5) * 1.9, -0.25 + hash(i, 186) * 1.15, 0.008 + 0.008 * hash(i, 187), 0.007, hash(i, 188) * 3); c.fill(); c.globalAlpha = 1; }
    /* tmavší merle na spánku a vnější líci u jantarového oka */
    c.globalAlpha = 0.5; c.fillStyle = FC.merleM; c.beginPath(); blot2(c, [[0.56, 0.66], [0.78, 0.62], [0.94, 0.3], [0.94, -0.06], [0.8, -0.04], [0.6, 0.12], [0.54, 0.36]], 105, 0.08); c.fill(); c.globalAlpha = 1;
    if (!SMALL) { c.fillStyle = FC.chocM; c.beginPath(); for (i = 0; i < 46; i++) { var tq = hash(i, 190), tr = hash(i, 191); torn2(c, 0.56 + tq * 0.38, -0.06 + tr * 0.7 - tq * 0.1, 0.014 + 0.02 * hash(i, 192), 0.012 + 0.014 * hash(i, 193), hash(i, 194) * 3, 195 + i); } c.fill();
      c.fillStyle = FC.choc; c.beginPath(); for (i = 0; i < 18; i++) ell(c, 0.6 + hash(i, 240) * 0.32, 0.0 + hash(i, 241) * 0.6, 0.01 + 0.008 * hash(i, 242), 0.009, hash(i, 243) * 3); c.fill(); }
    else { c.fillStyle = FC.chocM; c.beginPath(); blot2(c, [[0.6, 0.6], [0.86, 0.5], [0.92, 0.1], [0.72, 0.0], [0.6, 0.3]], 106, 0.1); c.fill(); }
    c.fillStyle = FC.merleL; c.beginPath(); for (i = 0; i < 8; i++) torn2(c, 0.62 + hash(i, 106) * 0.28, 0.0 + hash(i, 107) * 0.55, 0.025, 0.02, 0, 108 + i); c.fill();
    /* menší čokoládové skvrny: temeno a u jantarového oka (tmavé čárky pod okem) */
    softBlot(c, [[0.3, 0.9], [0.5, 0.9], [0.55, 0.76], [0.4, 0.74]], 70, 0.08, FC.choc, FC.chocE, FC.chocM);
    softBlot(c, [[0.7, 0.52], [0.86, 0.5], [0.92, 0.28], [0.8, 0.24]], 71, 0.08, FC.choc, FC.chocE, null);
    c.fillStyle = FC.choc; c.beginPath();
    for (i = 0; i < 4; i++) blot2(c, [[0.24 + i * 0.07, 0.03 - hash(i, 79) * 0.04], [0.28 + i * 0.07, 0.04], [0.24 + i * 0.07, -0.12 - hash(i, 78) * 0.1], [0.22 + i * 0.07, -0.1]], 100 + i, 0.03);
    c.fill();
    /* čokoládová maska kolem jejího pravého (modrého) oka: od kořene ucha přes oko dolů po vnější líci */
    var mx = -0.4, my = 0.15;
    softBlot(c, [[-0.17, 0.92], [-0.48, 0.96], [-0.82, 0.72], [-0.98, 0.36], [-0.98, -0.02], [-0.9, -0.3], [-0.78, -0.28], [-0.64, -0.08], [-0.5, 0.0], [-0.28, 0.0], [-0.2, 0.12], [-0.22, 0.3], [-0.17, 0.52]], 73, 0.11, FC.choc, FC.chocE, FC.chocM);
    c.fillStyle = FC.chocD; c.beginPath(); blot2(c, [[mx - 0.2, my + 0.2], [mx + 0.13, my + 0.17], [mx + 0.16, my - 0.1], [mx - 0.05, my - 0.17], [mx - 0.24, my - 0.04]], 74, 0.08); blot2(c, [[-0.32, 0.9], [-0.62, 0.9], [-0.72, 0.66], [-0.48, 0.64]], 75, 0.08); c.fill();
    c.fillStyle = FC.merle; c.beginPath(); torn2(c, -0.66, 0.5, 0.06, 0.04, 0.4, 76); torn2(c, -0.86, 0.12, 0.04, 0.06, 0, 77); torn2(c, -0.52, 0.76, 0.045, 0.03, 0, 78); torn2(c, -0.76, 0.32, 0.03, 0.03, 0, 79); c.fill();
    c.fillStyle = FC.merleL; c.beginPath(); for (i = 0; i < 12; i++) ell(c, -0.52 - hash(i, 66) * 0.42, 0.02 + hash(i, 67) * 0.78, 0.011 + 0.006 * hash(i, 68), 0.01, 0); c.fill();
    c.fillStyle = FC.choc; c.beginPath(); for (i = 0; i < 14; i++) torn2(c, -0.12 - hash(i, 110) * 0.5, 0.45 + hash(i, 111) * 0.42, 0.018 + 0.018 * hash(i, 112), 0.016, 0, 113 + i); c.fill();
    /* měděné skvrny nad očima (obočí): od lysiny šikmo nad oko */
    softBlot(c, [[-0.11, 0.48], [-0.22, 0.55], [-0.4, 0.46], [-0.47, 0.32], [-0.3, 0.29], [-0.12, 0.32]], 80, 0.04, FC.copper, FC.copperE, FC.copperL);
    softBlot(c, [[0.11, 0.5], [0.24, 0.57], [0.44, 0.47], [0.5, 0.32], [0.32, 0.29], [0.12, 0.32]], 81, 0.04, FC.copper, FC.copperE, FC.copperL);
    /* měděné líce: od oka dolů a ven až k obrysu, vedle bílé tlamy */
    softBlot(c, [[-0.16, 0.0], [-0.5, 0.0], [-0.66, -0.1], [-0.88, -0.24], [-0.8, -0.5], [-0.58, -0.78], [-0.4, -0.9], [-0.32, -0.6], [-0.24, -0.36]], 82, 0.05, FC.copper, FC.copperE, FC.copperL);
    softBlot(c, [[0.18, 0.0], [0.52, 0.02], [0.76, -0.06], [0.92, -0.18], [0.82, -0.48], [0.6, -0.78], [0.42, -0.9], [0.34, -0.6], [0.26, -0.36]], 83, 0.05, FC.copper, FC.copperE, FC.copperL);
    /* druhý, tmavší pruhovaný tón mědi na lících (srst směřuje dolů a ven) */
    c.strokeStyle = '#8F5530'; c.lineCap = 'round'; c.globalAlpha = 0.7;
    for (i = 0; i < (SMALL ? 0 : 22); i++) {
      var sg = i % 2 ? 1 : -1, t0 = hash(i, 170), xs = sg * (0.3 + t0 * 0.5), ys = -0.08 - hash(i, 171) * 0.66;
      if (Math.abs(xs) < 0.3 + (-ys) * 0.12) continue;
      c.lineWidth = 0.022 + 0.022 * hash(i, 172); c.beginPath(); c.moveTo(xs, ys); c.quadraticCurveTo(xs + sg * 0.03, ys - 0.06, xs + sg * 0.02 - sg * 0.04 * (ys < -0.4 ? 1 : 0), ys - 0.13 - 0.06 * hash(i, 173)); c.stroke();
    }
    c.globalAlpha = 1;
    c.fillStyle = FC.choc; c.beginPath(); for (i = 0; i < 12; i++) { var s3 = hash(i, 86) < 0.5 ? -1 : 1; ell(c, s3 * (0.42 + hash(i, 87) * 0.36), -0.1 - hash(i, 88) * 0.55, 0.013, 0.011, 0); } c.fill();
    /* lysina: tmavá skvrna nahoře, úzký pruh mezi očima, pak bílá tupá tlama */
    c.fillStyle = FC.white; c.beginPath();
    c.moveTo(-0.11, 0.95); c.quadraticCurveTo(-0.1, 0.58, -0.07, 0.36); c.quadraticCurveTo(-0.06, 0.14, -0.1, 0.0);
    c.bezierCurveTo(-0.2, -0.16, -0.3, -0.3, -0.33, -0.5); c.quadraticCurveTo(-0.37, -0.74, -0.46, -0.86); c.lineTo(-0.52, -1.2); c.lineTo(0.52, -1.2); c.lineTo(0.48, -0.86);
    c.quadraticCurveTo(0.39, -0.74, 0.35, -0.5); c.bezierCurveTo(0.32, -0.3, 0.22, -0.16, 0.12, 0.0); c.quadraticCurveTo(0.08, 0.14, 0.09, 0.36); c.quadraticCurveTo(0.12, 0.58, 0.12, 0.95); c.closePath(); c.fill();
    c.strokeStyle = FC.whiteS; c.lineWidth = 0.02; c.stroke();
    softBlot(c, [[-0.16, 0.95], [0.16, 0.95], [0.14, 0.8], [0.02, 0.74], [-0.12, 0.8]], 89, 0.1, FC.chocD, FC.chocE, null);
    c.fillStyle = FC.choc; c.beginPath(); torn2(c, 0.05, 0.62, 0.03, 0.025, 0, 90); torn2(c, -0.02, 0.48, 0.022, 0.02, 0, 91); c.fill();
    /* pihy na bílé tlamě: husté po stranách tlamy, řidší k hřbetu nosu */
    c.fillStyle = FC.speck; c.beginPath();
    for (i = 0; i < (SMALL ? 70 : 190); i++) {
      u = hash(i, 92); v = Math.sqrt(hash(i, 93)); y = 0.3 - v * 1.38; var hw = y > 0 ? 0.08 : Math.min(0.46, 0.1 + (-y) * 0.52); x = (u - 0.5) * 2 * hw;
      var side = Math.abs(x) / hw; if (hash(i, 97) > 0.25 + 0.75 * side) continue;
      if (Math.abs(x) < 0.23 && y < -0.42 && y > -0.8) continue;
      if (y < -0.86 && Math.abs(x) < 0.26) continue;
      var rr = 0.007 + 0.013 * hash(i, 94) * hash(i, 95) * (0.6 + side * 0.6); ell(c, x, y, rr * 1.2, rr, hash(i, 96) * 3);
    }
    c.fill();
    c.fillStyle = FC.whiteS; c.globalAlpha = 0.7; c.beginPath(); ell(c, 0, -1.0, 0.24, 0.07, 0); c.fill(); c.globalAlpha = 1;
    c.restore();
    /* chomáče srsti: kořeny uší a lícní kosti (aby nebyla „plastová") */
    /* oči: kulaté, doširoka otevřené, tmavý okraj a jasný světlý prstenec; modré (vlevo na obrázku), jantarové */
    /* malé velikosti (start, šatník): oči o něco větší a sytější, aby modrá vs. jantarová zůstala čitelná */
    var TM = c.getTransform ? c.getTransform() : null, upx = TM ? Math.sqrt(TM.a * TM.a + TM.b * TM.b) : 100, sm = Math.max(0, Math.min(1, (70 - upx) / 40));
    for (var sd = -1; sd <= 1; sd += 2) {
      var ex = sd * 0.4, ey = 0.15, r = 0.12 * (1 + 0.08 * pp) * (1 + 0.28 * sm), blue = sd < 0, op = eye * (P.happy > 0.5 ? 0.15 : 1);
      if (op < 0.2) { c.beginPath(); c.moveTo(ex - r, ey); c.quadraticCurveTo(ex, ey - (P.happy > 0.5 ? -0.07 : 0.05), ex + r, ey); fol(c, null, 0.045); continue; }
      c.save(); c.translate(ex, ey); c.scale(1, op);
      c.beginPath(); ell(c, 0, 0, r + 0.034, r + 0.034, 0); c.fillStyle = FC.pupil; c.fill();
      c.beginPath(); ell(c, 0, 0, r, r, 0); c.fillStyle = FC.ring; c.fill();
      var ir = r * (0.66 + 0.06 * sm);
      c.beginPath(); ell(c, 0.006 * sd, -0.004, ir, ir, 0); c.fillStyle = blue ? (sm > 0.3 ? '#9FCDEB' : FC.blue) : (sm > 0.3 ? '#D9891C' : FC.amber); c.fill(); c.lineWidth = 0.018; c.strokeStyle = blue ? FC.blueD : FC.amberD; c.stroke();
      if (!blue) { c.fillStyle = FC.amberL; c.beginPath(); ell(c, 0.006 * sd, -0.035, ir * 0.62, ir * 0.36, 0); c.fill(); }
      c.beginPath(); ell(c, 0.006 * sd, -0.004, r * (0.28 + 0.18 * pp), r * (0.28 + 0.18 * pp), 0); c.fillStyle = FC.pupil; c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); ell(c, -r * 0.22, r * 0.22, r * (0.12 + 0.07 * pp), r * (0.12 + 0.07 * pp), 0); if (pp > 0.3) ell(c, r * 0.26, -r * 0.22, r * 0.07, r * 0.07, 0); c.fill();
      c.restore();
      /* obočí jen jako výraz: psí oči = vnitřní konce nahoru */
      if (pp > 0.05) { c.globalAlpha = Math.min(1, pp * 1.5); c.beginPath(); c.moveTo(ex - sd * 0.13, ey + 0.22 + 0.08 * pp); c.quadraticCurveTo(ex, ey + 0.22 + 0.02 * pp, ex + sd * 0.13, ey + 0.19 - 0.03 * pp); fol(c, null, 0.03); c.globalAlpha = 1; }
    }
    /* nos: menší, srdčitý, s nosními dírkami */
    c.beginPath(); c.moveTo(0, -0.47); c.bezierCurveTo(-0.06, -0.43, -0.2, -0.43, -0.2, -0.53); c.bezierCurveTo(-0.2, -0.64, -0.08, -0.72, 0, -0.75);
    c.bezierCurveTo(0.08, -0.72, 0.2, -0.64, 0.2, -0.53); c.bezierCurveTo(0.2, -0.43, 0.06, -0.43, 0, -0.47); c.closePath(); fol(c, FC.nose, 0.038);
    c.fillStyle = FC.noseL; c.beginPath(); ell(c, -0.1, -0.49, 0.05, 0.022, 0.15); ell(c, 0.08, -0.49, 0.035, 0.018, -0.15); c.fill();
    c.fillStyle = FC.pupil; c.beginPath(); c.moveTo(-0.03, -0.6); c.quadraticCurveTo(-0.1, -0.56, -0.13, -0.6); c.quadraticCurveTo(-0.1, -0.64, -0.03, -0.62); c.closePath();
    c.moveTo(0.03, -0.6); c.quadraticCurveTo(0.1, -0.56, 0.13, -0.6); c.quadraticCurveTo(0.1, -0.64, 0.03, -0.62); c.closePath(); c.fill();
    /* tlama */
    if (happy) {
      var o2 = Math.min(1, (P.mouth - 0.2) * 2.5);
      c.beginPath(); c.moveTo(0, -0.75); c.lineTo(0, -0.8); fol(c, null, 0.03);
      c.beginPath(); c.moveTo(-0.42, -0.76); c.quadraticCurveTo(-0.3, -0.98 - 0.12 * o2, 0, -1.01 - 0.14 * o2); c.quadraticCurveTo(0.3, -0.98 - 0.12 * o2, 0.42, -0.76); c.quadraticCurveTo(0.16, -0.86, 0, -0.8); c.quadraticCurveTo(-0.16, -0.86, -0.42, -0.76); c.closePath(); fol(c, FC.mouth, 0.04);
      if (tongue > 0.1) {
        var tl = 0.16 + tongue * 0.4;
        c.beginPath(); c.moveTo(-0.15, -0.86); c.bezierCurveTo(-0.21, -0.98 - tl * 0.6, -0.17, -1.0 - tl, 0, -1.0 - tl); c.bezierCurveTo(0.17, -1.0 - tl, 0.21, -0.98 - tl * 0.6, 0.15, -0.86); c.closePath(); fol(c, FC.tongue, 0.035);
        c.beginPath(); c.moveTo(0, -0.9); c.lineTo(0, -0.92 - tl * 0.7); c.lineWidth = 0.022; c.strokeStyle = FC.tongueD; c.stroke();
      }
    } else {
      /* zavřená: šedorůžový spodní ret, koutky mírně dolů, filtrum */
      c.fillStyle = FC.lip; c.globalAlpha = 0.75; c.beginPath(); c.moveTo(-0.18, -0.9); c.quadraticCurveTo(-0.1, -0.88, 0, -0.878); c.quadraticCurveTo(0.1, -0.88, 0.18, -0.9); c.quadraticCurveTo(0.1, -0.955, 0, -0.96); c.quadraticCurveTo(-0.1, -0.955, -0.18, -0.9); c.closePath(); c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.moveTo(0, -0.75); c.lineTo(0, -0.875); c.moveTo(-0.25, -0.91); c.quadraticCurveTo(-0.13, -0.87, 0, -0.875); c.quadraticCurveTo(0.13, -0.87, 0.25, -0.91); fol(c, null, 0.032);
    }
  }
  var FHS = 0.2, FHY = 0.92;
  function drawFrontSit(c, P, C, MC, outfit, t) {
    /* podle fotek 06/08: štíhlá, vzpřímená, velká bílá hruď, přední nohy rovně u sebe, stehno vidět z jedné strany s mědí */
    var C2 = MC2, wag = Math.sin(t * 9) * 0.05, i, sd;
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = 'rgba(43,30,34,0.16)'; c.beginPath(); ell(c, -0.02, 0.01, 0.34, 0.045, 0); c.fill();
    /* ocas: vychází zpoza pravého boku (na obrázku vpravo) a stáčí se dopředu k tlapkám, bílá špička */
    var X = [], Y = [], Wd = [], N = 10;
    for (i = 0; i <= N; i++) { var u = i / N; X.push(0.2 - 0.16 * u + (u > 0.65 ? wag * (u - 0.65) * 3 : 0)); Y.push(0.16 - 0.13 * Math.sin(u * 2.0) + 0.0 * u); Wd.push(0.015 + 0.035 * Math.sin(Math.min(1, u * 0.9 + 0.1) * 3.1416)); }
    function tp(from, g) { for (var k = from; k <= N; k++) { c.moveTo(X[k] + Wd[k] + g, Y[k]); c.ellipse(X[k], Y[k], Wd[k] + g, Wd[k] * 0.85 + g, 0, 0, 6.2832); } }
    /* stehna: levé (vlevo na obrázku) velké kulaté s měděnou skvrnou a čokoládou, pravé jen kousek za tělem */
    c.beginPath(); ell(c, 0.16, 0.12, 0.08, 0.11, 0); ol2(c, C2.merle);
    c.save(); c.clip(); c.fillStyle = C2.merleD; c.beginPath(); torn2(c, 0.19, 0.16, 0.05, 0.05, 0, 39); c.fill(); c.restore();
    c.beginPath(); ell(c, -0.2, 0.14, 0.12, 0.14, 0.15); ol2(c, C2.merle);
    c.save(); c.clip();
    cloud2(c, -0.23, 0.22, 0.07, 0.06, 40, C2);
    c.fillStyle = C2.copper; c.beginPath(); blot2(c, [[-0.22, 0.2], [-0.13, 0.14], [-0.14, 0.02], [-0.26, 0.0], [-0.31, 0.08]], 41, 0.05); c.fill();
    c.fillStyle = C2.merleD; c.beginPath(); for (i = 0; i < 9; i++) ell(c, -0.27 + hash(i, 42) * 0.16, 0.03 + hash(i, 43) * 0.24, 0.006 + 0.006 * hash(i, 44), 0.005, 0); c.fill();
    lw2(c, 0.008); c.strokeStyle = 'rgba(59,42,37,0.4)'; c.beginPath(); c.moveTo(-0.08, 0.26); c.quadraticCurveTo(-0.2, 0.25, -0.26, 0.12); c.stroke();
    c.restore();
    /* trup: štíhlý, vzpřímený, hluboká hruď */
    c.beginPath(); c.moveTo(-0.13, 0.04); c.bezierCurveTo(-0.17, 0.2, -0.22, 0.36, -0.205, 0.47); c.bezierCurveTo(-0.19, 0.56, -0.13, 0.6, -0.12, 0.7); c.quadraticCurveTo(-0.11, 0.8, -0.115, 0.88); c.lineTo(0.115, 0.88); c.quadraticCurveTo(0.11, 0.8, 0.12, 0.7); c.bezierCurveTo(0.13, 0.6, 0.19, 0.56, 0.205, 0.47); c.bezierCurveTo(0.22, 0.36, 0.17, 0.2, 0.13, 0.04); c.closePath(); ol2(c, C2.merle);
    c.save(); c.clip();
    /* boky: měkký přechod hnědá (vnější okraj, hřbet) → taupe (ke hrudi), pár měkkých skvrn a jemné tečky */
    var gL = c.createLinearGradient(-0.22, 0, -0.08, 0); gL.addColorStop(0, '#6E4838'); gL.addColorStop(0.5, '#8C6858'); gL.addColorStop(1, 'rgba(185,164,152,0)');
    c.fillStyle = gL; c.fillRect(-0.3, 0, 0.24, 0.8);
    var gR = c.createLinearGradient(0.22, 0, 0.1, 0); gR.addColorStop(0, '#7A5646'); gR.addColorStop(0.6, 'rgba(185,164,152,0)'); gR.addColorStop(1, 'rgba(185,164,152,0)');
    c.fillStyle = gR; c.fillRect(0.06, 0, 0.24, 0.8);
    cloud2(c, -0.17, 0.52, 0.045, 0.07, 44, C2); cloud2(c, 0.18, 0.48, 0.035, 0.05, 45, C2); cloud2(c, 0.17, 0.24, 0.03, 0.04, 46, C2); cloud2(c, -0.17, 0.3, 0.03, 0.04, 43, C2);
    c.fillStyle = C2.merleL; c.beginPath(); torn2(c, -0.18, 0.44, 0.02, 0.03, 0, 47); torn2(c, -0.16, 0.58, 0.015, 0.02, 0, 48); c.fill();
    c.fillStyle = C2.merleD; c.beginPath(); for (i = 0; i < 26; i++) { var fx = (hash(i, 81) < 0.5 ? -1 : 1) * (0.11 + hash(i, 82) * 0.11); ell(c, fx, 0.12 + hash(i, 83) * 0.55, 0.006 + 0.007 * hash(i, 84), 0.005 + 0.005 * hash(i, 85), hash(i, 86) * 3); } c.fill();
    /* velká bílá náprsenka: od brady široce přes krk, dolů mezi přední nohy */
    c.fillStyle = C2.white; c.beginPath(); c.moveTo(-0.105, 0.9); c.quadraticCurveTo(-0.1, 0.74, -0.115, 0.66);
    c.bezierCurveTo(-0.17, 0.6, -0.13, 0.5, -0.125, 0.42); c.bezierCurveTo(-0.12, 0.35, -0.06, 0.3, 0, 0.3);
    c.bezierCurveTo(0.06, 0.3, 0.12, 0.35, 0.125, 0.42); c.bezierCurveTo(0.13, 0.5, 0.17, 0.6, 0.115, 0.66); c.quadraticCurveTo(0.1, 0.74, 0.105, 0.9); c.closePath(); c.fill();
    c.restore();
    /* tlapka levé zadní nohy: vidět, bílá s pihami */
    c.beginPath(); ell(c, -0.22, 0.026, 0.065, 0.03, 0); ol2(c, C2.white);
    c.fillStyle = C2.speck; c.beginPath(); ell(c, -0.2, 0.034, 0.006, 0.006, 0); ell(c, -0.245, 0.03, 0.006, 0.006, 0); ell(c, -0.23, 0.045, 0.005, 0.005, 0); c.fill();
    /* přední nohy: lokty přitažené u hrudi, mírně zúžené k zápěstí, prstíky, mezera se stínem */
    c.fillStyle = 'rgba(70,45,38,0.16)'; c.beginPath(); ell(c, 0, 0.17, 0.018, 0.13, 0); c.fill();
    for (sd = -1; sd <= 1; sd += 2) {
      var lx = sd * 0.058;
      function legP() { c.moveTo(lx + sd * 0.05, 0.46); c.bezierCurveTo(lx + sd * 0.052, 0.34, lx + sd * 0.03, 0.2, lx + sd * 0.024, 0.1); c.quadraticCurveTo(lx + sd * 0.03, 0.06, lx + sd * 0.03, 0.045);
        c.lineTo(lx - sd * 0.026, 0.045); c.quadraticCurveTo(lx - sd * 0.023, 0.08, lx - sd * 0.021, 0.11); c.bezierCurveTo(lx - sd * 0.02, 0.2, lx - sd * 0.024, 0.32, lx - sd * 0.024, 0.46); c.closePath(); }
      c.fillStyle = C2.white; c.beginPath(); legP(); c.fill();
      lw2(c, 0.015); c.beginPath(); c.moveTo(lx + sd * 0.056, 0.42); c.bezierCurveTo(lx + sd * 0.05, 0.3, lx + sd * 0.03, 0.2, lx + sd * 0.024, 0.1); c.quadraticCurveTo(lx + sd * 0.03, 0.06, lx + sd * 0.03, 0.045);
      c.moveTo(lx - sd * 0.022, 0.3); c.bezierCurveTo(lx - sd * 0.024, 0.24, lx - sd * 0.02, 0.18, lx - sd * 0.021, 0.11); c.quadraticCurveTo(lx - sd * 0.023, 0.08, lx - sd * 0.026, 0.045); c.stroke();
      /* zápěstí: drobný ohyb */
      lw2(c, 0.007); c.strokeStyle = C2.creamS; c.beginPath(); c.moveTo(lx - 0.014, 0.105); c.quadraticCurveTo(lx, 0.095, lx + 0.014, 0.105); c.stroke();
      c.fillStyle = C2.speck; c.beginPath(); for (i = 0; i < 18; i++) ell(c, lx + (hash(i, 70 + sd) - 0.5) * 0.045, 0.06 + hash(i, 72 + sd) * 0.36, 0.0035 + 0.004 * hash(i, 74 + sd), 0.0045 + 0.004 * hash(i, 76 + sd), 0); c.fill();
      /* tlapka s prstíky */
      c.beginPath(); c.moveTo(lx - 0.045, 0.018); c.quadraticCurveTo(lx - 0.048, 0.055, lx - 0.02, 0.058); c.lineTo(lx + 0.02, 0.058); c.quadraticCurveTo(lx + 0.048, 0.055, lx + 0.045, 0.018); c.quadraticCurveTo(lx, 0.002, lx - 0.045, 0.018); c.closePath(); ol2(c, C2.white, 0.015);
      lw2(c, 0.007); c.beginPath(); c.moveTo(lx - 0.016, 0.01); c.lineTo(lx - 0.014, 0.034); c.moveTo(lx + 0.016, 0.01); c.lineTo(lx + 0.014, 0.034); c.moveTo(lx, 0.006); c.lineTo(lx, 0.03); c.stroke();
      c.fillStyle = C2.speck; c.beginPath(); ell(c, lx + 0.026, 0.04, 0.004, 0.004, 0); ell(c, lx - 0.024, 0.044, 0.004, 0.004, 0); c.fill();
    }
    c.beginPath(); tp(0, 0.012); c.fillStyle = C2.line; c.fill();
    c.beginPath(); tp(0, 0); c.fillStyle = C2.merle; c.fill(); c.fillStyle = C2.merleD; c.beginPath(); for (i = 1; i < N - 3; i += 2) torn2(c, X[i] + (hash(i, 31) - 0.5) * 0.02, Y[i], Wd[i] * 0.55, Wd[i] * 0.45, 0, 32 + i); c.fill(); c.beginPath(); tp(N - 3, 0); c.fillStyle = C2.white; c.fill();
    /* hlava (schválená tvář, barvy podle fotek) */
    c.save(); c.translate(0, FHY); c.rotate(P.tilt || 0); c.scale(FHS, FHS);
    face2(c, P, MC);
    c.restore();
  }
  /* <<< FACE2 */
  /* sdílený portrét kreslí pevnými barvami (FC, MC2) — pro denní dobu je přetónujeme stejně jako MC (podle poměru bílé) */
  var FC0 = null, MC20 = null, faceKey = '';
  function rgb3(s) { if (s.charAt(0) === '#') { var n = parseInt(s.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; } var m = s.match(/[\d.]+/g); return [+m[0], +m[1], +m[2]]; }
  function faceTint(MC) {
    var key = MC.white + MC.line; if (key === faceKey) return; faceKey = key;
    if (!FC0) { FC0 = {}; MC20 = {}; for (var k in FC) FC0[k] = FC[k]; for (k in MC2) MC20[k] = MC2[k]; }
    var a = rgb3(MB.white), b = rgb3(MC.white), f = [b[0] / a[0], b[1] / a[1], b[2] / a[2]];
    for (k in FC0) FC[k] = k === 'line' ? MC.line : tint3(FC0[k], f);
    for (k in MC20) MC2[k] = k === 'line' ? MC.line : tint3(MC20[k], f);
  }
  function tint3(h, f) { var v = rgb3(h); return 'rgb(' + Math.min(255, v[0] * f[0] | 0) + ',' + Math.min(255, v[1] * f[1] | 0) + ',' + Math.min(255, v[2] * f[2] | 0) + ')'; }
  /* sed čelem k nám (úvod, po pádu): sdílené tělo + tvář; jednotky hry u (0 = tlapy), FSK = měřítko vůči Útěku */
  var FSK = 0.82;
  function drawFrontSitM(c, P, MC, time) {
    faceTint(MC);
    var look = P.turn > 1 ? 1 : P.turn < 0 ? 0 : P.turn;
    c.save(); c.scale(FSK, FSK);
    /* pohled stranou (idle): jen lehké natočení/posun hlavy — tvář zůstává čelní */
    var pt = P.tilt; P.tilt = (P.tilt || 0) + (1 - look) * 0.18;
    drawFrontSit(c, P, MC2, MC, null, time);
    P.tilt = pt;
    c.restore();
  }
  /* ---------- hlava z profilu (běh, skok, pád) — samostatně kreslená, jednotky lebky, čumák doprava ----------
     délka hlavy ≈ 3.1, čenich od stopu ≈ 1.35 (≈ 44 %); barvy: merle jen na temeni a týlu, měděná líc a obočí,
     bílá lysina po hřbetu nosu přechází v bílou tlamu s pihami; mandlové oko šikmo; horní pysk přes spodní čelist */
  function profOutline(c, jaw) {
    /* lebka + čenich jedním tahem (bez švu) */
    c.moveTo(-0.95, 0.05);
    c.bezierCurveTo(-1.0, 0.55, -0.6, 0.86, -0.1, 0.88);          /* týl → temeno (ploché) */
    c.bezierCurveTo(0.32, 0.88, 0.58, 0.74, 0.78, 0.5);             /* čelo → mírný stop (plynulý přechod) */
    c.bezierCurveTo(0.95, 0.33, 1.32, 0.29, 1.86, 0.17);            /* hřbet nosu */
    c.bezierCurveTo(2.02, 0.14, 2.14, 0.05, 2.12, -0.12);           /* špička nosu */
    c.bezierCurveTo(2.1, -0.3, 2.0, -0.38, 1.9, -0.4);              /* pod nosem */
    c.bezierCurveTo(1.88, -0.5, 1.7, -0.56, 1.45, -0.55);           /* horní pysk (převislý) */
    c.bezierCurveTo(1.2, -0.53, 0.95, -0.48, 0.78, -0.38);          /* ke koutku */
    var j = jaw * 0.5;
    c.lineTo(0.7, -0.45 - j * 0.3);
    c.bezierCurveTo(1.0, -0.6 - j * 0.9, 1.35, -0.7 - j * 1.4, 1.62, -0.68 - j * 1.7);   /* spodní čelist / brada */
    c.bezierCurveTo(1.55, -0.8 - j * 1.6, 1.2, -0.85 - j * 1.0, 0.7, -0.82 - j * 0.4);
    c.bezierCurveTo(0.2, -0.85, -0.4, -0.8, -0.7, -0.55);          /* hrdlo */
    c.bezierCurveTo(-0.9, -0.4, -0.95, -0.2, -0.95, 0.05);
    c.closePath();
  }
  function profEar(c, x, y, back, MC, far, pass) {
    /* ucho (menší, tmavé čokoládové merle, zakulacená špička); back = sklopení dozadu (rad) */
    c.save(); c.translate(x, y); c.rotate(0.02 + back * 0.45); c.scale(0.84, 1.26);
    c.beginPath(); c.moveTo(-0.4, 0); c.bezierCurveTo(-0.48, 0.55, -0.3, 1.0, -0.1, 1.2); c.quadraticCurveTo(-0.01, 1.3, 0.06, 1.18);
    c.bezierCurveTo(0.22, 0.9, 0.4, 0.45, 0.38, 0); c.closePath();
    if (pass === 0) { c.lineWidth = 0.19; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill(); c.restore(); return; }
    c.fillStyle = far ? MC.merleM : MC.merle; c.fill();
    if (!far) {
      c.save(); c.clip();
      c.fillStyle = MC.earBack; c.beginPath(); c.moveTo(-0.4, 0); c.bezierCurveTo(-0.48, 0.55, -0.3, 1.0, -0.1, 1.2); c.quadraticCurveTo(-0.2, 0.8, -0.24, 0.05); c.closePath(); c.fill();
      c.fillStyle = MC.merleD; c.beginPath(); rag(c, -0.12, 0.85, 0.12, 0.18, 0.3, 71); rag(c, 0.1, 0.3, 0.1, 0.09, 0, 72); rag(c, 0.0, 0.55, 0.05, 0.06, 0, 74); c.fill();
      c.fillStyle = MC.merleM; c.beginPath(); rag(c, 0.06, 0.62, 0.08, 0.1, 0, 73); c.fill();
      c.fillStyle = MC.tan; c.beginPath(); c.moveTo(0.38, 0); c.bezierCurveTo(0.4, 0.4, 0.24, 0.8, 0.08, 1.1); c.quadraticCurveTo(0.18, 0.6, 0.2, 0.02); c.closePath(); c.fill();
      c.restore();
    }
    c.restore();
  }
  function profileHead(c, P, MC, pass) {
    var jaw = Math.max(0, P.mouth - 0.05) * 1.1, i;
    var eb = -0.35 - P.earN * 0.55;                  /* uši: vzpřímené, při rychlosti/letu sklopené dozadu */
    if (pass === 0) {
      profEar(c, 0.14, 0.74, eb + 0.06, MC, true, 0); profEar(c, -0.42, 0.66, eb, MC, false, 0);
      c.beginPath(); profOutline(c, jaw); c.lineWidth = 0.16; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill();
      return;
    }
    profEar(c, 0.14, 0.74, eb + 0.06, MC, true, 1);      /* vzdálené ucho vykukuje před blízkým */
    /* otevřená tlama: tmavý vnitřek + jazyk mezi pyskem a čelistí */
    c.beginPath(); profOutline(c, jaw); c.fillStyle = MC.merle; c.fill();
    c.save(); c.beginPath(); profOutline(c, jaw); c.clip();
    /* temeno a týl: šedomodrý merle, tmavé roztrhané skvrny jen nahoře a vzadu */
    c.fillStyle = MC.crown; c.beginPath(); ell(c, -0.2, 0.66, 0.75, 0.26, 0.08); c.fill();
    c.fillStyle = MC.merleD; c.beginPath(); torn(c, -0.55, 0.52, 0.24, 0.14, 1); torn(c, 0.12, 0.8, 0.16, 0.07, 2); torn(c, -0.85, 0.1, 0.13, 0.2, 3); torn(c, -0.28, 0.3, 0.1, 0.07, 4); c.fill();
    c.fillStyle = MC.blot; c.beginPath(); torn(c, 0.3, 0.84, 0.13, 0.06, 7); c.fill();
    c.fillStyle = MC.speck; c.beginPath(); torn(c, -0.15, 0.74, 0.06, 0.045, 5); torn(c, -0.68, 0.34, 0.05, 0.045, 6); c.fill();
    var tp = tickPat(c, MC); if (tp) { c.save(); c.scale(0.2, 0.2); c.fillStyle = tp; c.fillRect(-6, 0.5, 9, 4.5); c.restore(); }
    /* měď: líc pod okem až ke koutku a obočí — měkký okraj (dvě vrstvy) */
    c.fillStyle = MC.tan;
    for (var lay = 0; lay < 2; lay++) {
      var g = lay ? 1 : 1.12; c.globalAlpha = lay ? 1 : 0.45;
      c.beginPath(); ell(c, 0.54, -0.2, 0.5 * g, 0.32 * g, 0.12); ell(c, 0.9, -0.16, 0.2 * g, 0.26 * g, 0); c.fill();
      c.beginPath(); ell(c, 0.47, 0.45, 0.17 * g, 0.075 * g, -0.3); c.fill();
    }
    c.globalAlpha = 1;
    /* tmavá břidlicová maska kolem modrého oka: nahoru ke kořeni ucha a dolů po líci jako pruh */
    c.globalAlpha = 0.95; c.fillStyle = MC.mask; c.beginPath();
    c.moveTo(0.72, 0.28); c.bezierCurveTo(0.68, 0.42, 0.45, 0.42, 0.2, 0.52); c.bezierCurveTo(0.0, 0.6, -0.2, 0.55, -0.22, 0.42);
    c.bezierCurveTo(-0.05, 0.3, 0.12, 0.2, 0.18, 0.05); c.bezierCurveTo(0.2, -0.08, 0.17, -0.18, 0.14, -0.26); c.bezierCurveTo(0.24, -0.2, 0.3, -0.1, 0.32, 0.04);
    c.bezierCurveTo(0.4, 0.1, 0.62, 0.08, 0.72, 0.28); c.closePath(); c.fill(); c.globalAlpha = 1;
    /* bílá lysina po hřbetu nosu a bílá tlama */
    c.fillStyle = MC.white; c.beginPath();
    c.moveTo(0.42, 0.86); c.bezierCurveTo(0.6, 0.72, 0.7, 0.58, 0.8, 0.46); c.bezierCurveTo(1.0, 0.33, 1.5, 0.27, 2.2, 0.15);
    c.lineTo(2.2, -1.5); c.lineTo(0.95, -1.5); c.bezierCurveTo(0.92, -0.62, 1.0, -0.3, 1.05, -0.1); c.bezierCurveTo(1.0, 0.12, 0.82, 0.3, 0.72, 0.44); c.bezierCurveTo(0.6, 0.6, 0.48, 0.76, 0.36, 0.88); c.closePath(); c.fill();
    c.beginPath(); ell(c, 0.15, -0.88, 0.95, 0.24, 0); c.fill();
    /* pihy na tlamě (růžovo-šedé) a vousky */
    c.fillStyle = MC.tick; c.beginPath();
    for (i = 0; i < 34; i++) { var u = hash(i, 51), v = hash(i, 52); if (hash(i, 53) > 0.35 + 0.65 * u) continue; var px = 1.05 + u * 0.95, py = 0.2 - v * 0.62 - (px - 1.05) * 0.06; c.moveTo(px + 0.024, py); c.arc(px, py, 0.014 + 0.012 * hash(i, 54), 0, 6.2832); }
    c.fill();
    c.fillStyle = MC.speck; c.beginPath(); for (i = 0; i < 9; i++) { var wx2 = 1.45 + (i % 3) * 0.1 + Math.floor(i / 3) * 0.04, wy2 = -0.12 - Math.floor(i / 3) * 0.08 - (i % 3) * 0.015; c.moveTo(wx2 + 0.022, wy2); c.arc(wx2, wy2, 0.022, 0, 6.2832); } c.fill();   /* vousové tečky v řadách */
    c.restore();
    /* tlama otevřená: tmavý klín mezi pyskem a čelistí + jazyk */
    if (jaw > 0.02) {
      var j = jaw * 0.5;
      c.beginPath(); c.moveTo(0.78, -0.4); c.bezierCurveTo(1.1, -0.5, 1.5, -0.56, 1.8, -0.5); c.bezierCurveTo(1.6, -0.62 - j * 1.4, 1.2, -0.62 - j * 1.1, 0.72, -0.47 - j * 0.3); c.closePath();
      c.fillStyle = MC.mouth; c.fill();
      if (P.tongue > 0.02) {
        var tl = 0.15 + P.tongue * 0.45;
        c.beginPath(); c.moveTo(0.95, -0.5 - j * 0.4); c.bezierCurveTo(1.25, -0.55 - j * 0.8, 1.5, -0.6 - j * 1.1, 1.55, -0.62 - j * 1.2 - tl * 0.5);
        c.bezierCurveTo(1.58, -0.75 - j * 1.2 - tl * 0.9, 1.35, -0.8 - j * 1.2 - tl * 0.95, 1.28, -0.66 - j * 1.1 - tl * 0.6);
        c.bezierCurveTo(1.2, -0.6 - j, 1.0, -0.58 - j * 0.6, 0.9, -0.55 - j * 0.4); c.closePath();
        c.fillStyle = MC.tongue; c.fill(); c.lineWidth = 0.05; c.strokeStyle = MC.line; c.stroke();
        c.beginPath(); c.moveTo(1.15, -0.6 - j * 0.8); c.quadraticCurveTo(1.35, -0.68 - j, 1.42, -0.7 - j * 1.1 - tl * 0.6); c.lineWidth = 0.035; c.strokeStyle = MC.tongueD; c.stroke();
      }
    }
    /* linie úst: od nosu dolů, pod pyskem dozadu a nahoru do koutku */
    c.beginPath(); c.moveTo(1.98, -0.3); c.bezierCurveTo(1.9, -0.48, 1.6, -0.55, 1.3, -0.52); c.bezierCurveTo(1.05, -0.5, 0.82, -0.42, 0.7, -0.3); c.quadraticCurveTo(0.6, -0.2, 0.52, -0.24);   /* koutek pod okem */
    c.lineWidth = 0.06; c.strokeStyle = MC.line; c.stroke();
    /* nos: velký, játrový, vystupující, s odleskem a nozdrou */
    c.beginPath(); c.moveTo(1.84, 0.16); c.bezierCurveTo(2.0, 0.22, 2.2, 0.12, 2.2, -0.06); c.bezierCurveTo(2.2, -0.22, 2.08, -0.3, 1.94, -0.27); c.bezierCurveTo(1.86, -0.2, 1.8, 0.0, 1.84, 0.16); c.closePath();
    c.fillStyle = MC.nose; c.fill(); c.lineWidth = 0.05; c.strokeStyle = MC.line; c.stroke();
    c.fillStyle = MC.noseL; c.beginPath(); ell(c, 2.0, 0.1, 0.09, 0.04, -0.2); c.fill();
    c.fillStyle = MC.line; c.beginPath(); ell(c, 2.12, -0.12, 0.05, 0.035, 0.6); c.fill();
    /* oko: šikmá mandle (modré = její pravé = blízké) */
    var ox = 0.5, oy = 0.22, open = P.eye * (1 - P.happy);
    c.save(); c.translate(ox, oy); c.rotate(0.22);
    if (P.happy > 0.5 || open < 0.15) {
      c.beginPath(); c.moveTo(-0.15, 0); c.quadraticCurveTo(0, P.happy > 0.5 ? 0.12 : -0.06, 0.15, 0); c.lineWidth = 0.06; c.strokeStyle = MC.eye; c.lineCap = 'round'; c.stroke();
    } else {
      var er = 0.12;
      c.save(); c.scale(0.82, open);
      c.beginPath(); c.arc(0, 0, er + 0.035, 0, 6.2832); c.fillStyle = MC.eye; c.fill();
      c.beginPath(); c.arc(0, 0, er, 0, 6.2832); c.fillStyle = MC.eyeW; c.fill();
      c.beginPath(); c.arc(0.03, 0, er * 0.8, 0, 6.2832); c.fillStyle = MC.iris; c.fill(); c.lineWidth = 0.02; c.strokeStyle = MC.irisD; c.stroke();
      c.beginPath(); c.arc(0.04, 0, er * 0.3, 0, 6.2832); c.fillStyle = MC.eye; c.fill();
      c.beginPath(); c.arc(0.0, er * 0.3, er * 0.17, 0, 6.2832); c.fillStyle = '#FFFFFF'; c.fill();
      c.restore();
      c.beginPath(); c.arc(0, -0.01, er * 0.82 + 0.05, 0.4, 2.7); c.lineWidth = 0.05; c.strokeStyle = MC.eye; c.stroke();
      c.beginPath(); c.arc(0, 0.01, er * 0.82 + 0.06, 3.5, 5.9); c.lineWidth = 0.03; c.strokeStyle = MC.eye; c.stroke();   /* tmavý lem i dole */
    }
    c.restore();
    /* blízké ucho (posazené vzadu) */
    profEar(c, -0.42, 0.66, eb, MC, false, 1);
    /* lícní chmýří za lící, přechod do krku */
  }
  /* skvrna s roztrhaným okrajem (deterministická podle seed) */
  function torn(c, x, y, rx, ry, seed) {
    for (var i = 0; i <= 12; i++) {
      var a = i / 12 * 6.2832, k = 0.75 + 0.5 * hash(i % 12, seed * 7 + 3), px = x + Math.cos(a) * rx * k, py = y + Math.sin(a) * ry * k;
      if (i === 0) c.moveTo(px, py); else c.lineTo(px, py);
    }
    c.closePath();
  }
  function headDraw(c, P, MC, pass) {
    /* z profilu (běh, skok, pád); pohled do kamery (turn > 0.5) = sdílená čelní tvář */
    if (P.turn <= 0.5) { profileHead(c, P, MC, pass); return; }
    if (pass === 0) return;
    faceTint(MC); c.save(); c.translate(0.1, 0.02); c.scale(0.95, 0.95); face2(c, P, MC); c.restore();
  }

  /* ---------- celá Missi ---------- */
  var HS = 0.113;                       /* velikost lebky v u */
  /* posun bodu srsti (souřadnice trupu při flex 0) s lopatkou a kyčlí aktuální pózy → PR.x, PR.y */
  var FL = { dSx: 0, dHx: 0, dSy: 0, dHy: 0 };
  function patchXY(x, y) { var t = (0.17 - x) / 0.39; t = t < -0.3 ? -0.3 : t > 1.4 ? 1.4 : t; PR.x = x + FL.dSx * (1 - t) + FL.dHx * t; PR.y = y + FL.dSy * (1 - t) + FL.dHy * t; }
  /* hranice bílé (límec → přední hrana lopatky → spodní hrudník → linie břicha → slabina), flex-0 souřadnice */
  var WB = [0.118, 0.80, 0.142, 0.63, 0.192, 0.54, 0.245, 0.462, 0.248, 0.40, 0.17, 0.352, 0.06, 0.338, -0.04, 0.352, -0.09, 0.37, -0.12, 0.36, -0.135, 0.29];
  function whitePath(c) {
    patchXY(0.7, 1.3); c.moveTo(PR.x, PR.y);
    for (var i = 0; i < WB.length; i += 2) {
      patchXY(WB[i], WB[i + 1]);
      if (i > 0) {   /* roztřepený přechod: 2 mezikroky s malými zuby */
        var x0 = WB[i - 2], y0 = WB[i - 1];
        for (var k = 1; k < 3; k++) { var u = k / 3, j = (hash(i * 3 + k, 97) - 0.5) * 0.022; var qx = PR.x, qy = PR.y; patchXY(x0 + (WB[i] - x0) * u + j, y0 + (WB[i + 1] - y0) * u - j * 0.6); c.lineTo(PR.x, PR.y); patchXY(WB[i], WB[i + 1]); }
      }
      c.lineTo(PR.x, PR.y);
    }
    patchXY(-0.19, -0.2); c.lineTo(PR.x, PR.y); patchXY(0.7, -0.2); c.lineTo(PR.x, PR.y); c.closePath();
  }
  function drawMissi(c, P, MC, time) {
    c.save();
    c.translate(P.ox, P.oy);
    if (P.rot) { c.translate(P.rcx, P.rcy); c.rotate(P.rot); c.translate(-P.rcx, -P.rcy); }
    if (P.sx !== 1 || P.sy !== 1) c.scale(P.sx, P.sy);
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (P.sit > 0.5) { drawFrontSitM(c, P, MC, time); c.restore(); return; }   /* sed = čelem k nám (sdílený portrét) */
    torsoPts(P);
    FL.dSx = BP[14] + 0.035 - 0.17; FL.dHx = BP[4] - 0.03 + 0.22; FL.dSy = P.shY - 0.55; FL.dHy = P.hipY - 0.53;
    var pc = Math.cos(P.pitch), ps = Math.sin(P.pitch), CX = -0.02, CY = (P.shY + P.hipY) / 2;
    /* klouby (v rámu trupu, pak natočení) */
    var dx, dy;
    dx = BP[14] - 0.03 - CX; dy = P.shY - 0.06 - CY; var fsx = CX + dx * pc - dy * ps, fsy = CY + dx * ps + dy * pc;
    dx = BP[4] + 0.12 - CX; dy = P.hipY - 0.05 - CY; var hjx = CX + dx * pc - dy * ps, hjy = CY + dx * ps + dy * pc;
    dx = BP[18] - 0.02 - CX; dy = BP[19] + 0.05 - CY; LEG.nbx = CX + dx * pc - dy * ps; LEG.nby = CY + dx * ps + dy * pc;
    dx = BP[4] - 0.035 - CX; dy = BP[5] - 0.025 - CY; LEG.tbx = CX + dx * pc - dy * ps; LEG.tby = CY + dx * ps + dy * pc;
    /* hlava: pozice báze krku → střed lebky */
    var hcx = LEG.nbx + 0.14 + P.hx + 0.03 * P.turn, hcy = LEG.nby + 0.065 + P.hy;
    tailChain(P, LEG.tbx, LEG.tby, time);

    /* 1) vzdálené nohy */
    var pass;
    for (pass = 0; pass < 2; pass++) {
      hindLeg(c, P, hjx + 0.03, hjy + 0.01, P.h2x, P.h2y, P.hk2, pass, true, MC);
      frontLeg(c, P, fsx + 0.03, fsy, P.f2x, P.f2y, P.fw2, pass, true, MC);
    }
    /* 2) ocas: prapor s opeřenou spodní stranou, merle u kořene, bílá poslední třetina */
    var q;
    c.beginPath(); tailPath(c, 0, TAILN, 1.0, 1); c.lineWidth = 0.026; c.strokeStyle = MC.line; c.stroke();
    c.fillStyle = MC.merle; c.fill();
    c.save(); c.clip();
    c.fillStyle = MC.merleD; c.beginPath(); rag(c, TX[1], TY[1], 0.05, 0.035, TA[1], 31); rag(c, TX[3], TY[3] + 0.01, 0.03, 0.022, TA[3], 32); c.fill();
    c.lineWidth = 0.2; c.strokeStyle = MC.white; c.lineCap = 'butt';
    for (q = 0; q < 3; q++) {   /* bílá poslední třetina: měkký, šikmý přechod (3 vrstvy) */
      var s0 = 5.1 + q * 0.35, i0 = Math.floor(s0), fr0 = s0 - i0;
      c.globalAlpha = q < 2 ? 0.4 : 1; c.beginPath(); c.moveTo(TX[i0] + (TX[i0 + 1] - TX[i0]) * fr0, TY[i0] + (TY[i0 + 1] - TY[i0]) * fr0 - 0.02);
      c.lineTo(TX[TAILN] + Math.cos(TA[TAILN]) * 0.1, TY[TAILN] + Math.sin(TA[TAILN]) * 0.1); c.stroke();
    }
    c.globalAlpha = 1; c.lineCap = 'round';
    c.restore();

    /* 3) obrys trupu+krku a blízkých nohou (vnější), pak výplň nohou, nakonec trup přes horní konce nohou */
    c.save(); c.translate(CX, CY); c.rotate(P.pitch); c.translate(-CX, -CY);
    c.beginPath(); torsoPath(c); neckPath(c, P, pc, ps, CX, CY, hcx, hcy);
    c.lineWidth = 0.026; c.strokeStyle = MC.line; c.stroke();
    c.restore();
    hindLeg(c, P, hjx, hjy, P.h1x, P.h1y, P.hk1, 0, false, MC);
    frontLeg(c, P, fsx, fsy, P.f1x, P.f1y, P.fw1, 0, false, MC);
    hindLeg(c, P, hjx, hjy, P.h1x, P.h1y, P.hk1, 1, false, MC);
    frontLeg(c, P, fsx, fsy, P.f1x, P.f1y, P.fw1, 1, false, MC);
    c.save(); c.translate(CX, CY); c.rotate(P.pitch); c.translate(-CX, -CY);
    c.beginPath(); torsoPath(c); neckPath(c, P, pc, ps, CX, CY, hcx, hcy);
    c.fillStyle = MC.merle; c.fill();
    c.save(); c.clip();
    /* merle: světlejší mramorování, velké roztrhané čokoládové skvrny, střední fleky, drobné pihy */
    var p, pt;
    /* skvrny = překrývající se poloprůhledné laloky: světlejší okraj (středně hnědá) → tmavší jádro; vše v několika málo cestách */
    c.globalAlpha = 0.42; c.fillStyle = MC.merleM; c.beginPath();
    for (p = 0; p < PATCH.length; p++) { pt = PATCH[p]; patchXY(pt[0], pt[1]); rag(c, PR.x, PR.y, pt[2] * 1.22 + 0.004, pt[3] * 1.25 + 0.004, pt[4], p * 7 + 21); }
    c.fill();
    c.globalAlpha = 0.8; c.fillStyle = MC.merleD; c.beginPath();
    for (p = 0; p < PATCH.length; p++) { pt = PATCH[p]; if (pt[5] !== 0) continue; patchXY(pt[0], pt[1]); var ca2 = Math.cos(pt[4]), sa2 = Math.sin(pt[4]), ox2 = pt[2] * 0.32;
      rag(c, PR.x - ca2 * ox2, PR.y - sa2 * ox2, pt[2] * 0.72, pt[3] * 0.85, pt[4] + 0.3, p * 7 + 20); rag(c, PR.x + ca2 * ox2, PR.y + sa2 * ox2 + pt[3] * 0.1, pt[2] * 0.7, pt[3] * 0.8, pt[4] - 0.2, p * 7 + 22); }
    c.fill();
    c.globalAlpha = 0.7; c.beginPath();
    for (p = 0; p < PATCH.length; p++) { pt = PATCH[p]; if (pt[5] !== 0) continue; patchXY(pt[0], pt[1]); rag(c, PR.x, PR.y, pt[2] * 0.55, pt[3] * 0.6, pt[4], p * 7 + 23); }
    c.fill(); c.globalAlpha = 1;
    c.fillStyle = MC.merleD; c.beginPath();
    for (p = 0; p < SPECK.length; p++) { var sp = SPECK[p]; patchXY(sp[0], sp[1]); rag(c, PR.x, PR.y, sp[2] * 1.2, sp[2] * sp[3], sp[4], p + 300); }
    c.fill();
    c.globalAlpha = 0.14; c.fillStyle = MC.merleM; c.beginPath();
    for (p = 0; p < MOTT.length; p++) { var mt = MOTT[p]; patchXY(mt[0], mt[1]); rag(c, PR.x, PR.y, mt[2], mt[3], mt[4], p + 400); }
    c.fill();
    /* tečkování a světlejší spodek trupu (měkce, bez pruhu) */
    c.globalAlpha = 0.55; c.fillStyle = MC.merleD; c.beginPath();
    for (p = 0; p < TICKS.length; p++) { var tk2 = TICKS[p]; if (tk2[3]) continue; patchXY(tk2[0], tk2[1]); ell(c, PR.x, PR.y, tk2[2], tk2[2] * 0.8, 0); }
    c.fill(); c.fillStyle = MC.merleL; c.beginPath();
    for (p = 0; p < TICKS.length; p++) { var tk3 = TICKS[p]; if (!tk3[3]) continue; patchXY(tk3[0], tk3[1]); ell(c, PR.x, PR.y, tk3[2] * 1.2, tk3[2], 0); }
    c.fill();
    c.fillStyle = MC.merleL;
    for (p = 0; p < 4; p++) { c.globalAlpha = 0.08; c.beginPath(); ell(c, (BP[12] + BP[14]) / 2 + 0.02, BP[13] - 0.015, 0.22 - p * 0.03, 0.05 - p * 0.01, 0); c.fill(); }
    c.globalAlpha = 1;
    coatFX(c, MC, BP[1], BP[13]);
    /* měď: zadní strana stehna nad kolenem a loket */
    c.fillStyle = MC.tan; c.beginPath(); rag(c, BP[8] + 0.02, BP[9] + 0.035, 0.032, 0.06, 0.25, 91); rag(c, BP[14] + 0.065, BP[15] + 0.035, 0.035, 0.026, 0, 92); c.fill();
    /* bílá: celý límec kolem krku, přední strana hrudi, spodek hrudníku a linie břicha; malá bílá ve slabině */
    c.fillStyle = MC.white; c.beginPath(); whitePath(c); c.fill();
    c.beginPath(); neckPath(c, P, pc, ps, CX, CY, hcx, hcy); c.fill();
    /* svaly: zadní hrana lopatky/tricepsu a přední hrana stehna */
    c.globalAlpha = 0.55; c.lineWidth = 0.012; c.strokeStyle = MC.merleD; c.beginPath();
    c.moveTo(BP[14] - 0.035, BP[15] + 0.16); c.quadraticCurveTo(BP[14] - 0.03, BP[15] + 0.08, BP[14] + 0.02, BP[15] + 0.06);
    c.stroke(); c.globalAlpha = 1;
    c.restore();
    c.restore();
    /* 6) hlava */
    c.save(); c.translate(hcx, hcy); c.rotate(P.ha + P.tilt); c.scale(HS, HS);
    headDraw(c, P, MC, 0); headDraw(c, P, MC, 1);
    c.restore();
    c.restore();
  }
  function neckPath(c, P, pc, ps, CX, CY, hcx, hcy) {
    /* krátký silný krk v souřadnicích trupu: od kohoutku/hrudi k hlavě (hlavu převedeme zpět do rámu trupu) */
    var dx = hcx - CX, dy = hcy - CY, hx = CX + dx * pc + dy * ps, hy = CY - dx * ps + dy * pc;
    var ang = P.ha - P.pitch, ca = Math.cos(ang), sa = Math.sin(ang), k = HS / 0.158;
    var tx = hx + (-0.15 * ca - 0.02 * sa) * k, ty = hy + (-0.15 * sa + 0.02 * ca) * k;   /* týl */
    var fx = hx + (0.05 * ca + 0.13 * sa) * k, fy = hy + (0.05 * sa - 0.13 * ca) * k;     /* hrdlo pod čelistí */
    /* stejný směr obíhání jako trup (jinak by překryv udělal díru) */
    c.moveTo(BP[0] + 0.04, BP[1] - 0.035);
    c.lineTo(BP[16] - 0.02, BP[17] + 0.06);
    c.bezierCurveTo(BP[16] + 0.015, BP[17] + 0.06, fx - 0.01, fy - 0.08, fx, fy);
    c.lineTo(hx + 0.02, hy - 0.02); c.lineTo(tx, ty);
    c.bezierCurveTo(tx - 0.07, ty + 0.005, BP[0] + 0.08, BP[1] + 0.03, BP[0] - 0.03, BP[1] - 0.004);
    c.closePath();
  }

  /* ---------- pózy ---------- */
  /* rotační cval: zadní pár odráží (posun 10 %) [0,.37] → krátká natažená fáze → přední pár dopadá postupně (posun 12 %) [.44,.83] → shrnutá fáze letu (záď pod tělem) */
  var DUTY = 0.27;
  function strideOf(v) { return 0.72; }   /* konstantní → póza běhu závisí jen na fázi (předkreslené snímky) */
  function foot(p, off, kind, stride) {
    var q = p - off; q -= Math.floor(q);
    var x, y, fold;
    if (q < DUTY) { var u = q / DUTY; x = stride * (0.5 - u); y = 0; fold = 0; }
    else { var u2 = (q - DUTY) / (1 - DUTY); var e = 0.5 - 0.5 * Math.cos(u2 * Math.PI); x = stride * (-0.5 + e); y = Math.sin(u2 * Math.PI) * (kind ? 0.2 : 0.2) + (kind ? 0.04 : -0.03) * Math.sin(u2 * Math.PI * 2); fold = Math.sin(Math.min(1, u2 * 1.3) * Math.PI) * (u2 < 0.6 ? 1 : 0.7); }
    LEG.fx = x; LEG.fy = y; LEG.fo = fold;
  }
  /* cval: fáze p ∈ [0,1), rychlost v (u/s), vrací do P */
  function poseRun(P, p, v, time) {
    var stride = strideOf(v);
    foot(p, 0.0, 0, stride); P.h2x = -0.27 + LEG.fx; P.h2y = LEG.fy; P.hk2 = LEG.fo;
    foot(p, 0.1, 0, stride); P.h1x = -0.23 + LEG.fx; P.h1y = LEG.fy; P.hk1 = LEG.fo;
    foot(p, 0.44, 1, stride); P.f2x = 0.24 + LEG.fx; P.f2y = LEG.fy; P.fw2 = LEG.fo;
    foot(p, 0.56, 1, stride); P.f1x = 0.27 + LEG.fx; P.f1y = LEG.fy; P.fw1 = LEG.fo;
    var w = p * 6.2832;
    P.flex = Math.cos(w - 2.4) * 0.95;                     /* + natažená (p≈.38), − shrnutá (p≈.88) */
    P.oy = 0.035 + Math.cos(2 * w - 4.8) * 0.03; P.ox = 0;  /* nahoře v obou fázích letu */
    P.pitch = Math.sin(w - 0.9) * 0.07;
    P.shY = 0.55; P.hipY = 0.53; P.sit = 0;
    P.hx = 0.0; P.hy = -0.04 - Math.cos(2 * w - 4.8) * 0.022; P.ha = -0.12 - P.pitch * 0.8; P.turn = -0.25;   /* hlava proti pohybu ramen, stálý pohled */ P.tilt = 0;
    P.earN = 0.35 + Math.cos(w - 2.9) * 0.18; P.earF = 0.3 + Math.cos(w - 3.1) * 0.15;
    P.mouth = 0.55; P.tongue = 0.5 + 0.15 * Math.sin(w * 2 + 2.5); P.eye = 1; P.happy = 0; P.look = 0.3;
    P.tailA = 0.7 + Math.cos(w - 2.4) * 0.1; P.tailC = -0.3; P.tailW = 0.42; P.tailPh = w + 1.2;
    P.rot = 0; P.sx = 1; P.sy = 1; P.fur = 0;
  }
  /* klus (rozběh): diagonální páry, bez fáze letu */
  function poseTrot(P, p, time) {
    poseRun(P, p, 0, time);
    var st = 0.5, i, q, u, x, y, fo, offs = [0, 0.5, 0.5, 0];   /* h2 s f1, h1 s f2 */
    for (i = 0; i < 4; i++) {
      q = p - offs[i]; q -= Math.floor(q);
      if (q < 0.55) { u = q / 0.55; x = st * (0.5 - u); y = 0; fo = 0; }
      else { u = (q - 0.55) / 0.45; x = st * (-0.5 + (0.5 - 0.5 * Math.cos(u * Math.PI))); y = Math.sin(u * Math.PI) * 0.12; fo = Math.sin(u * Math.PI) * 0.8; }
      if (i === 0) { P.h2x = -0.27 + x; P.h2y = y; P.hk2 = fo * 0.7; } else if (i === 1) { P.h1x = -0.23 + x; P.h1y = y; P.hk1 = fo * 0.7; }
      else if (i === 2) { P.f2x = 0.24 + x; P.f2y = y; P.fw2 = fo; } else { P.f1x = 0.27 + x; P.f1y = y; P.fw1 = fo; }
    }
    var w = p * 6.2832;
    P.flex = 0.05 * Math.sin(w * 2); P.oy = 0.015 + 0.012 * Math.cos(w * 2); P.pitch = 0.0;
    P.ha = -0.05 + 0.02 * Math.sin(w * 2); P.hy = -0.03; P.earN = 0.15; P.earF = 0.12; P.mouth = 0.5; P.tongue = 0.4;
    P.tailA = 1.02 + 0.08 * Math.sin(w); P.tailC = -0.55; P.tailW = 0.5; P.tailPh = w * 2;
  }
  /* přikrčení před odrazem (jen vizuál, skok je okamžitý) a doskok */
  function poseCrouch(P, time) {
    poseRun(P, 0.12, 0, time);
    P.h1x = -0.12; P.h1y = 0; P.hk1 = 0.8; P.h2x = -0.16; P.h2y = 0; P.hk2 = 0.85; P.f1x = 0.22; P.f1y = 0; P.fw1 = 0; P.f2x = 0.17; P.f2y = 0; P.fw2 = 0;
    P.hipY = 0.43; P.shY = 0.47; P.flex = -0.7; P.oy = 0.0; P.pitch = 0.1; P.ha = 0.05; P.earN = 0.5; P.earF = 0.5; P.tailA = 0.35;
  }
  function poseLand(P, time) {
    poseRun(P, 0.5, 0, time);
    P.f1x = 0.3; P.f1y = 0; P.fw1 = 0; P.f2x = 0.22; P.f2y = 0; P.fw2 = 0; P.h1x = -0.42; P.h1y = 0.12; P.hk1 = 0.5; P.h2x = -0.38; P.h2y = 0.15; P.hk2 = 0.6;
    P.shY = 0.47; P.hipY = 0.53; P.flex = 0.3; P.oy = 0.0; P.pitch = -0.1; P.ha = -0.2; P.earN = 0.1; P.earF = 0.1; P.tailA = 0.9;
  }
  /* ve vzduchu: vy → stoupání (nohy dopředu/dozadu natažené) vs pád (přední nohy k dopadu) */
  function poseAir(P, vy, time) {
    var up = vy > 0 ? Math.min(1, vy / 6) : 0, dn = vy < 0 ? Math.min(1, -vy / 7) : 0;
    P.ox = 0; P.oy = 0.04;
    /* odraz: zadní nohy natažené dozadu-dolů, přední složené; vrchol: vše skrčené; pád: přední se natahují k zemi, zadní pod tělem */
    var top = 1 - Math.max(up, dn);
    /* odraz (up): zadní natažené dozadu, přední složené pod hrudí; vrchol (top): zadní složené pod břichem (foto 10),
       přední skrčené; pád (dn): přední se natahují dopředu-dolů k dopadu, zadní zůstávají pod tělem */
    P.f1x = 0.34 + up * 0.04 + dn * 0.16; P.f1y = 0.26 + up * 0.06 - dn * 0.24 + top * 0.02; P.fw1 = 0.8 * up + 0.75 * top + 0.0 * dn;
    P.f2x = 0.28 + up * 0.04 + dn * 0.12; P.f2y = 0.29 + up * 0.04 - dn * 0.18 + top * 0.02; P.fw2 = 0.85 * up + 0.8 * top + 0.1 * dn;
    P.h1x = -0.5 - up * 0.2 + top * 0.36 + dn * 0.3; P.h1y = 0.12 - up * 0.02 + top * 0.0 + dn * 0.02; P.hk1 = 0.1 + top * 0.95 + dn * 0.85;
    P.h2x = -0.47 - up * 0.17 + top * 0.31 + dn * 0.27; P.h2y = 0.15 - up * 0.02 + top * 0.0 + dn * 0.02; P.hk2 = 0.2 + top * 0.85 + dn * 0.75;
    P.flex = 0.6 * up - 0.3 * dn + 0.2; P.pitch = 0.12 * up - 0.12 * dn;
    P.shY = 0.55; P.hipY = 0.53; P.sit = 0;
    P.hx = 0.0; P.hy = -0.03; P.ha = -0.05 + 0.1 * up - 0.15 * dn; P.turn = -0.25; P.tilt = 0;
    P.earN = 0.55 + up * 0.25 - dn * 0.35; P.earF = 0.5 + up * 0.25 - dn * 0.3;
    P.mouth = 0.5; P.tongue = 0.3 + dn * 0.3; P.eye = 1; P.happy = 0; P.look = 0.2 - dn * 0.2;
    P.tailA = 0.3 - up * 0.1 + dn * 0.3; P.tailC = -0.6; P.tailW = 0.15; P.tailPh = time * 6;
    P.rot = 0; P.sx = 1; P.sy = 1;
  }
  /* stoj / sedání z boku (mezikrok po pádu): k = 0 stojí na všech čtyřech, 1 = záď dole (ještě boční kresba, sit < 0.5) */
  function poseStand(P, k) {
    poseRun(P, 0.5, 0, 0);
    P.ox = 0; P.oy = 0; P.rot = 0; P.sx = 1; P.sy = 1; P.flex = -0.15 * k; P.pitch = 0.32 * k; P.sit = 0.4 * k;
    P.shY = 0.55 + 0.03 * k; P.hipY = 0.53 - 0.16 * k;
    P.f1x = 0.25 - 0.04 * k; P.f1y = 0; P.fw1 = 0; P.f2x = 0.19 - 0.03 * k; P.f2y = 0; P.fw2 = 0;
    P.h1x = -0.24 + 0.1 * k; P.h1y = 0; P.hk1 = 0.5 * k; P.h2x = -0.28 + 0.1 * k; P.h2y = 0; P.hk2 = 0.5 * k;
    P.hx = 0; P.hy = 0; P.ha = 0.05 - 0.25 * k; P.turn = -0.25; P.tilt = 0;
    P.earN = 0.1; P.earF = 0.1; P.mouth = 0.15; P.tongue = 0; P.happy = 0; P.look = 0;
    P.tailA = 0.35; P.tailC = 0.2; P.tailW = 0.3; P.tailPh = 0;
  }
  /* sed (úvodní obrazovka / po pádu) */
  function poseSit(P, time, tilt, wag, lookCam) {
    P.ox = 0; P.oy = 0; P.rot = 0; P.sx = 1; P.sy = 1;
    P.sit = 1; P.pitch = 0.9; P.flex = -0.2; P.shY = 0.62; P.hipY = 0.46; P.ox = 0.08; P.oy = -0.06;
    P.f1x = 0.24; P.f1y = 0; P.fw1 = 0; P.f2x = 0.18; P.f2y = 0; P.fw2 = 0;
    P.h1x = 0.0; P.h1y = 0; P.hk1 = 0; P.h2x = -0.04; P.h2y = 0; P.hk2 = 0;
    P.hx = -0.1; P.hy = -0.06; P.ha = -0.08 + tilt * 0.35; P.turn = lookCam; P.tilt = tilt * 0.25;
    P.earN = 0.05 - tilt * 0.1; P.earF = 0.0 + tilt * 0.15;
    P.mouth = 0.5; P.tongue = 0.55; P.eye = 1; P.happy = 0; P.look = 0;
    P.tailA = 1.15; P.tailC = 1.7; P.tailW = wag; P.tailPh = time * 11;
  }
  /* tónování barev podle denní doby: amb = [r,g,b], amt 0..1 */
  function tintSet(base, amb, amt, out) {
    for (var k in base) {
      var h = base[k], n = parseInt(h.slice(1), 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255;
      r = r * (1 - amt) + r * amb[0] / 255 * amt; g = g * (1 - amt) + g * amb[1] / 255 * amt; b = b * (1 - amt) + b * amb[2] / 255 * amt;
      out[k] = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (b | 0) + ')';
    }
    return out;
  }
  CORE.art = { poseTrot: poseTrot, poseCrouch: poseCrouch, poseLand: poseLand, drawHead: function (c, P, MC) { c.save(); c.scale(HS, HS); headDraw(c, P, MC, 0); headDraw(c, P, MC, 1); c.restore(); }, MB: MB, Pose: Pose, lerpPose: lerpPose, copyPose: copyPose, drawMissi: drawMissi, poseRun: poseRun, poseAir: poseAir, poseSit: poseSit, tintSet: tintSet };

  /* ======================================================================
     6) SVĚT — paleta denní doby, vrstvy krajiny, překážky, předměty
     ====================================================================== */
  function hx3(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  var PKEYS = ['skyT', 'skyM', 'skyB', 'sun', 'far', 'farD', 'mid', 'midD', 'near', 'nearD', 'grass', 'grassD', 'path', 'pathD', 'water', 'waterL', 'cloud', 'haze', 'amb'];
  /* [pozice v cyklu, barvy…, množství tónu, noc 0..1, výška slunce] */
  var PAL = [
    [0.00, '#A8D4EE', '#CFE6F0', '#FCEBD7', '#FFF4D0', '#B3C6D4', '#9EB2C3', '#A7C08E', '#86A672', '#86AE68', '#6E9A56', '#92C062', '#6FA04C', '#E2C89E', '#C9A97C', '#8CC4DE', '#D8EEF6', '#FFFFFF', '#F4EBDF', '#FFFFFF', 0.0, 0, 0.45],
    [0.20, '#86BFE8', '#B5DAF0', '#EEF3E6', '#FFF6D8', '#ABC2D2', '#95AEC2', '#9FBE84', '#7FA569', '#80AB60', '#66954D', '#8CBF58', '#69A046', '#E0C696', '#C6A574', '#86C0DC', '#D4ECF6', '#FFFFFF', '#EEF0E6', '#FFFFFF', 0.0, 0, 0.78],
    [0.40, '#8FB4DA', '#E8CFA8', '#FFD9A0', '#FFD27A', '#C2B3A9', '#AE9C94', '#B1B57A', '#8F9A5E', '#93A55A', '#768A48', '#A7BA5A', '#869848', '#E6C28A', '#C99C68', '#9DB8C8', '#F6E2C4', '#FFF0D8', '#FBE3C2', '#FFC27A', 0.14, 0, 0.3],
    [0.52, '#5C6BA6', '#E98E7E', '#FFC27E', '#FF8F58', '#8A6F8E', '#6F5878', '#7E7568', '#625E55', '#66704F', '#515C40', '#76834C', '#5D6B3E', '#C79676', '#A0745A', '#9A8EA8', '#F2B9A0', '#F6A99A', '#F7B892', '#FF946A', 0.24, 0, 0.05],
    [0.62, '#27315F', '#6C5C8A', '#C47F8A', '#FF7A5A', '#4A4466', '#3B3656', '#3C4658', '#323B4C', '#33433F', '#2A3834', '#3F5442', '#334636', '#6E6276', '#5A4E62', '#4A5A80', '#8A90B8', '#6A6488', '#7A6A90', '#6A70B8', 0.36, 0.55, -0.25],
    [0.72, '#0F172E', '#1B2848', '#2C3B66', '#FF7A5A', '#263050', '#1D2642', '#1E2A40', '#182236', '#1A2733', '#15202B', '#26393A', '#1E2F30', '#454A60', '#363A4E', '#2A3A60', '#5A6A98', '#2E3860', '#2A3660', '#6070B8', 0.42, 1, -0.5],
    [0.86, '#121A34', '#1E2C4E', '#34406C', '#FF7A5A', '#2A3354', '#202946', '#212E44', '#1A2539', '#1C2A35', '#16222C', '#283C3B', '#203131', '#474C62', '#383C50', '#2C3C62', '#5C6C9A', '#323C64', '#2E3A64', '#6474BA', 0.4, 0.95, -0.4],
    [0.95, '#5468A0', '#B9A0B8', '#F7C4AE', '#FFC9A0', '#8C93B0', '#7880A0', '#7E8E80', '#66766A', '#6C8466', '#587052', '#7A9C5E', '#5F8048', '#CBB096', '#A88E78', '#9AAFC8', '#F0D4C8', '#F4C8C0', '#F0C8B8', '#FFB8A8', 0.14, 0.12, 0.06],
    [1.00, '#A8D4EE', '#CFE6F0', '#FCEBD7', '#FFF4D0', '#B3C6D4', '#9EB2C3', '#A7C08E', '#86A672', '#86AE68', '#6E9A56', '#92C062', '#6FA04C', '#E2C89E', '#C9A97C', '#8CC4DE', '#D8EEF6', '#FFFFFF', '#F4EBDF', '#FFFFFF', 0.0, 0, 0.45]
  ];
  var PALN = PAL.map(function (k) { return k.map(function (v, i) { return i >= 1 && i <= PKEYS.length ? hx3(v) : v; }); });
  var CYCLE_M = 1200;                                  /* metrů na celý den */
  var STEPS = 60;                                      /* kvantování palety (přepočet jen při změně kroku) */
  function palAt(cyc, out) {
    var i = 0; while (i < PALN.length - 2 && PALN[i + 1][0] <= cyc) i++;
    var a = PALN[i], b = PALN[i + 1], t = (cyc - a[0]) / (b[0] - a[0]); t = t < 0 ? 0 : t > 1 ? 1 : t; t = t * t * (3 - 2 * t);
    for (var k = 0; k < PKEYS.length; k++) {
      var x = a[k + 1], y = b[k + 1], r = x[0] + (y[0] - x[0]) * t, g = x[1] + (y[1] - x[1]) * t, bb = x[2] + (y[2] - x[2]) * t;
      out[PKEYS[k]] = 'rgb(' + (r | 0) + ',' + (g | 0) + ',' + (bb | 0) + ')'; out['_' + PKEYS[k]] = [r, g, bb];
    }
    var n = PKEYS.length;
    out.amt = a[n + 1] + (b[n + 1] - a[n + 1]) * t; out.night = a[n + 2] + (b[n + 2] - a[n + 2]) * t; out.sunY = a[n + 3] + (b[n + 3] - a[n + 3]) * t;
    out.cyc = cyc;
    return out;
  }
  function rgba(arr, al) { return 'rgba(' + (arr[0] | 0) + ',' + (arr[1] | 0) + ',' + (arr[2] | 0) + ',' + al + ')'; }
  function hash(i, s) { var h = Math.imul(i ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(s + 0x632BE5AB, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x27D4EB2F); h ^= h >>> 16; return (h >>> 0) / 4294967296; }

  /* barvy objektů (tónované) — základ */
  var OB = {
    bark: '#8A5A3A', barkD: '#6A4128', barkL: '#B07A50', ring: '#D9B07A', ringD: '#B88A55', moss: '#7FA64E',
    hay: '#E8C35E', hayD: '#C79A3A', hayL: '#F6DC8A', twine: '#B0533A', wood: '#A9784C', woodD: '#7C5434', woodL: '#C99A68',
    white: '#FFFFFF', red: '#D2453F', redD: '#A8322E', pole: '#F4EEE6', poleD: '#CFC4B8',
    hog: '#7A5A44', hogD: '#4E382A', hogL: '#B08A6A', hogF: '#E6CDB0', nose: '#2B1E22',
    catG: '#9A9590', catGD: '#6E6A66', woolB: '#4A403C', cat: '#E59A55', catD: '#C47432', catL: '#F6C894', catW: '#FFF3E4',
    wool: '#F6F1E8', woolS: '#DDD3C6', sheepF: '#3A302C', sheepFL: '#5A4C46',
    dirt: '#8B6343', dirtD: '#6B4A30', dirtL: '#A98060', stone: '#9C9A94', stoneD: '#7A7872', stoneL: '#BEBCB4',
    ball: '#D4E157', ballD: '#AFC03A', ballL: '#F0F7A8', fris: '#BE4668', frisD: '#8F2F4C', frisL: '#E88AA4', bone: '#FFF7EA', boneD: '#E4D6C0',
    pink: '#F2A0A8', eye: '#2B1E22', leaf: '#D98A3A', leaf2: '#C8642E', leaf3: '#E8B23A'
  };

  /* ---------- vrstvy krajiny ---------- */
  function hillY(u, seed, amp) { return amp * (0.55 * Math.sin(u * 0.17 + seed) + 0.3 * Math.sin(u * 0.41 + seed * 2.3) + 0.15 * Math.sin(u * 1.1 + seed * 0.7)); }
  /* hory na obzoru (Krkonoše v oparu) */
  /* krajina se mění po 500 m: 0 pole a vesnice, 1 sad, 2 rybník, 3 kraj lesa, 4 vesnice s kostelem */
  var WINTER = (function () { try { var m = new Date().getMonth(); return m === 11 || m <= 1; } catch (e) { return false; } })();
  function biomeAt(u, sk, f, s) { var x = u * sk / (f * s); return Math.floor(((x > 0 ? x : 0) * MPU + 120) / 500) % 5; }
  function conifer(c, x, y, h) { c.moveTo(x, y - h); c.lineTo(x + h * 0.28, y - h * 0.35); c.lineTo(x + h * 0.18, y - h * 0.38); c.lineTo(x + h * 0.36, y); c.lineTo(x - h * 0.36, y); c.lineTo(x - h * 0.18, y - h * 0.38); c.lineTo(x - h * 0.28, y - h * 0.35); c.closePath(); }
  function drawMount(V) {
    var c = V.c, s = V.s, k = 0.55 * V.bgk, f = 0.02, sk = s * k, base = V.hz - 0.35 * s * V.bgk, off = V.camX * f * s;
    var u0 = (V.camX * f) / k - 2, u1 = u0 + V.W / sk + 4;
    c.beginPath(); c.moveTo(-2, V.gy);
    for (var u = Math.floor(u0 / 0.6) * 0.6; u <= u1; u += 0.6) c.lineTo(u * sk - off, base - (1.1 + 0.55 * Math.sin(u * 0.11 + 2) + 0.35 * Math.sin(u * 0.29) + 0.12 * Math.sin(u * 0.83)) * sk);
    c.lineTo(V.W + 2, V.gy); c.closePath(); c.fillStyle = V.mount; c.fill();
    if (WINTER) {
      c.beginPath(); var first = true, u2;
      for (u2 = Math.floor(u0 / 0.6) * 0.6; u2 <= u1; u2 += 0.6) { var hh = 1.1 + 0.55 * Math.sin(u2 * 0.11 + 2) + 0.35 * Math.sin(u2 * 0.29) + 0.12 * Math.sin(u2 * 0.83), X2 = u2 * sk - off, Y2 = base - hh * sk; if (first) { c.moveTo(X2, Y2); first = false; } else c.lineTo(X2, Y2); }
      for (u2 -= 0.6; u2 >= Math.floor(u0 / 0.6) * 0.6 - 1e-6; u2 -= 0.6) { var hh2 = 1.1 + 0.55 * Math.sin(u2 * 0.11 + 2) + 0.35 * Math.sin(u2 * 0.29) + 0.12 * Math.sin(u2 * 0.83); c.lineTo(u2 * sk - off, base - hh2 * sk + Math.max(0.03, (hh2 - 0.9) * 0.35) * sk); }
      c.closePath(); c.fillStyle = V.snow; c.fill();
    }
  }
  /* vzdálené kopce s vesnicí (kostel s cibulovou věží, domky s červenými střechami, v noci svítí okna) */
  function drawFar(V) {
    var c = V.c, s = V.s, k = 0.5 * V.bgk, f = 0.05, pl = V.pal, sk = s * k, base = V.hz;
    var u0 = (V.camX * f) / k - 2, u1 = u0 + V.W / sk + 4, step = 0.45, u, X, Y;
    c.beginPath(); c.moveTo(-2, V.H);
    for (u = Math.floor(u0 / step) * step; u <= u1; u += step) { X = u * sk - V.camX * f * s; Y = base - (0.9 + hillY(u, 1.7, 0.75)) * sk; c.lineTo(X, Y); }
    c.lineTo(V.W + 2, V.H); c.closePath(); c.fillStyle = pl.far; c.fill();
    /* vesnice */
    var cell = 16, i0 = Math.floor(u0 / cell), i1 = Math.ceil(u1 / cell);
    for (var i = i0; i <= i1; i++) {
      var bm = biomeAt(i * cell + 7, sk, f, s);
      if (bm === 3) {   /* kraj lesa: řada smrků */
        c.fillStyle = pl.farD; c.beginPath();
        for (var ft = 0; ft < 26; ft++) { var fu = i * cell + ft * 0.62 + hash(i * 31 + ft, 19) * 0.3; conifer(c, fu * sk - V.camX * f * s, base - (0.9 + hillY(fu, 1.7, 0.75)) * sk + 0.1 * sk, (0.42 + hash(ft, i) * 0.3) * sk); }
        c.fill(); continue;
      }
      if (hash(i, 11) > (bm === 0 || bm === 4 ? 0.85 : 0.35)) continue;
      var vu = i * cell + 3 + hash(i, 12) * 8, gyv = base - (0.9 + hillY(vu, 1.7, 0.75)) * sk + 0.12 * sk, vx = vu * sk - V.camX * f * s;
      var n = 3 + (hash(i, 13) * 4 | 0), ch = (hash(i, 14) * n) | 0;
      for (var h = 0; h < n; h++) {
        var hxp = vx + (h - n / 2) * 0.62 * sk + hash(i * 7 + h, 15) * 0.2 * sk, hw = (0.42 + hash(i * 7 + h, 16) * 0.2) * sk, hh = (0.32 + hash(i * 7 + h, 17) * 0.12) * sk;
        var yb = gyv + Math.abs(h - n / 2) * 0.05 * sk;
        if (h === ch) {
          /* kostel: loď + věž s cibulí */
          c.fillStyle = pl.farD; c.fillRect(hxp - hw * 0.6, yb - hh * 1.1, hw * 1.6, hh * 1.1);
          c.beginPath(); c.moveTo(hxp - hw * 0.7, yb - hh * 1.1); c.lineTo(hxp + hw * 0.4, yb - hh * 1.65); c.lineTo(hxp + hw * 1.1, yb - hh * 1.1); c.fill();
          var tw = hw * 0.42, tx = hxp - hw * 0.55, th = hh * 2.9;
          c.fillRect(tx - tw / 2, yb - th, tw, th);
          c.beginPath(); c.ellipse(tx, yb - th - tw * 0.35, tw * 0.62, tw * 0.55, 0, 0, 6.2832); c.fill();
          c.beginPath(); c.moveTo(tx - tw * 0.3, yb - th - tw * 0.6); c.quadraticCurveTo(tx, yb - th - tw * 1.6, tx, yb - th - tw * 2.0); c.quadraticCurveTo(tx, yb - th - tw * 1.6, tx + tw * 0.3, yb - th - tw * 0.6); c.fill();
          c.fillRect(tx - 0.6, yb - th - tw * 2.5, 1.2, tw * 0.55); c.fillRect(tx - tw * 0.18, yb - th - tw * 2.3, tw * 0.36, 1.2);
          if (pl.night > 0.3) { c.fillStyle = '#FFD682'; c.globalAlpha = Math.min(1, (pl.night - 0.3) * 1.6); c.fillRect(tx - tw * 0.12, yb - th * 0.7, tw * 0.24, tw * 0.4); c.globalAlpha = 1; }
        } else {
          c.fillStyle = pl.farD; c.fillRect(hxp - hw / 2, yb - hh, hw, hh);
          c.beginPath(); c.moveTo(hxp - hw * 0.62, yb - hh); c.lineTo(hxp, yb - hh - hw * 0.5); c.lineTo(hxp + hw * 0.62, yb - hh); c.closePath();
          c.fillStyle = V.roof; c.fill();
          if (pl.night > 0.3 && hash(i * 7 + h, 18) > 0.35) { c.fillStyle = '#FFD682'; c.globalAlpha = Math.min(1, (pl.night - 0.3) * 1.6); c.fillRect(hxp - hw * 0.18, yb - hh * 0.65, hw * 0.16, hh * 0.28); c.fillRect(hxp + hw * 0.08, yb - hh * 0.65, hw * 0.16, hh * 0.28); c.globalAlpha = 1; }
        }
      }
      /* stromy u vesnice */
      c.fillStyle = pl.farD;
      for (var t2 = 0; t2 < 3; t2++) { var txx = vx + (n / 2 + 0.6 + t2 * 0.5) * 0.62 * sk * (t2 % 2 ? -1 : 1); c.beginPath(); c.arc(txx, gyv - 0.22 * sk, 0.2 * sk, 0, 6.2832); c.fill(); c.fillRect(txx - 0.02 * sk, gyv - 0.1 * sk, 0.04 * sk, 0.12 * sk); }
    }
  }
  /* střední pás: pole v pruzích, stromořadí, topoly */
  function drawMid(V) {
    var c = V.c, s = V.s, k = 0.7 * V.bgk, f = 0.16, pl = V.pal, sk = s * k, base = V.hz + 0.55 * s * Math.sqrt(V.bgk);
    var u0 = (V.camX * f) / k - 2, u1 = u0 + V.W / sk + 4, step = 0.35, u, X, Y, off = V.camX * f * s;
    c.beginPath(); c.moveTo(-2, V.H);
    for (u = Math.floor(u0 / step) * step; u <= u1; u += step) { X = u * sk - off; Y = base - (0.55 + hillY(u, 4.1, 0.45)) * sk; c.lineTo(X, Y); }
    c.lineTo(V.W + 2, V.H); c.closePath(); c.fillStyle = pl.mid; c.fill();
    /* pole: pruhy rovnoběžné s kopcem */
    var cell = 7, i0 = Math.floor(u0 / cell), i1 = Math.ceil(u1 / cell);
    for (var i = i0; i <= i1; i++) {
      var r = hash(i, 21), a0 = i * cell + hash(i, 22) * 1.5, a1 = a0 + 3 + hash(i, 23) * 3, d0 = 0.12 + hash(i, 24) * 0.12, d1 = d0 + 0.14 + hash(i, 25) * 0.12;
      if (r < 0.25) continue;
      c.beginPath();
      for (u = a0; u <= a1 + 1e-6; u += 0.5) { X = u * sk - off; Y = base - (0.55 + hillY(u, 4.1, 0.45) - d0) * sk; if (u === a0) c.moveTo(X, Y); else c.lineTo(X, Y); }
      for (u = a1; u >= a0 - 1e-6; u -= 0.5) { X = u * sk - off; Y = base - (0.55 + hillY(u, 4.1, 0.45) - d1) * sk; c.lineTo(X, Y); }
      c.closePath(); c.fillStyle = r < 0.5 ? V.field1 : r < 0.75 ? V.field2 : V.field3; c.fill();
    }
    /* stromy */
    var tc = 2.2, j0 = Math.floor(u0 / tc), j1 = Math.ceil(u1 / tc);
    c.fillStyle = pl.midD;
    for (var j = j0; j <= j1; j++) {
      var q = hash(j, 31), bm2 = biomeAt(j * tc, sk, f, s);
      if (q > (bm2 === 3 ? 0.97 : bm2 === 1 ? 0.9 : 0.55)) continue;
      var tu = j * tc + hash(j, 32) * (bm2 === 1 ? 0.3 : 1.5), ty = base - (0.55 + hillY(tu, 4.1, 0.45)) * sk + 0.04 * sk, tx = tu * sk - off;
      c.beginPath();
      if (bm2 === 3) { conifer(c, tx, ty, (0.6 + q * 0.5) * sk); conifer(c, tx + 0.45 * sk, ty + 0.02 * sk, (0.5 + hash(j, 34) * 0.4) * sk); c.fill(); continue; }
      if (bm2 === 1) { var ro = 0.26 * sk; c.arc(tx, ty - ro * 1.3, ro, 0, 6.2832); c.fill(); c.fillRect(tx - 0.025 * sk, ty - 0.35 * sk, 0.05 * sk, 0.35 * sk); c.fillStyle = V.apple; c.beginPath(); for (var ap = 0; ap < 4; ap++) { c.moveTo(tx + (hash(j * 5 + ap, 35) - 0.5) * ro * 1.4 + 0.03 * sk, ty - ro * 1.3 + (hash(j * 5 + ap, 36) - 0.5) * ro * 1.2); c.arc(tx + (hash(j * 5 + ap, 35) - 0.5) * ro * 1.4, ty - ro * 1.3 + (hash(j * 5 + ap, 36) - 0.5) * ro * 1.2, 0.03 * sk, 0, 6.2832); } c.fill(); c.fillStyle = pl.midD; continue; }
      if (q < 0.18) { c.ellipse(tx, ty - 0.55 * sk, 0.13 * sk, 0.5 * sk, 0, 0, 6.2832); }
      else { var rr = (0.22 + hash(j, 33) * 0.12) * sk; c.arc(tx, ty - rr * 1.25, rr, 0, 6.2832); c.arc(tx - rr * 0.7, ty - rr * 0.9, rr * 0.7, 0, 6.2832); c.arc(tx + rr * 0.7, ty - rr * 0.9, rr * 0.72, 0, 6.2832); }
      c.fill(); c.fillRect(tx - 0.025 * sk, ty - 0.3 * sk, 0.05 * sk, 0.3 * sk);
    }
  }
  /* blízký pás: keře, jabloně, plot z kůlů, boží muka */
  function drawNear(V) {
    var c = V.c, s = V.s, k = 0.92 * Math.sqrt(V.bgk), f = 0.45, pl = V.pal, sk = s * k, base = V.gy - 0.04 * s, off = V.camX * f * s;
    var u0 = (V.camX * f) / k - 3, u1 = u0 + V.W / sk + 6;
    /* nízký val trávy */
    c.beginPath(); c.moveTo(-2, V.gy + 2);
    for (var u = Math.floor(u0 / 0.5) * 0.5; u <= u1; u += 0.5) c.lineTo(u * sk - off, base - (0.18 + 0.08 * Math.sin(u * 0.9) + 0.05 * Math.sin(u * 2.3)) * sk);
    c.lineTo(V.W + 2, V.gy + 2); c.closePath(); c.fillStyle = pl.near; c.fill();
    var cell = 3.1, i0 = Math.floor(u0 / cell), i1 = Math.ceil(u1 / cell);
    for (var i = i0; i <= i1; i++) {
      var r = hash(i, 41), x = (i * cell + hash(i, 42) * 1.6) * sk - off, y = base - 0.12 * sk, bm = biomeAt(i * cell, sk, f, s);
      if (bm === 2 && r < 0.45) {                      /* rybník s rákosím */
        var pw2 = (1.2 + hash(i, 46) * 0.8) * sk;
        c.fillStyle = V.waterN; c.beginPath(); c.ellipse(x + pw2 * 0.5, y + 0.06 * sk, pw2 * 0.6, 0.1 * sk, 0, 0, 6.2832); c.fill();
        c.fillStyle = pl.near; c.globalAlpha = 0.5; c.beginPath(); c.ellipse(x + pw2 * 0.35, y + 0.05 * sk, pw2 * 0.22, 0.025 * sk, 0, 0, 6.2832); c.fill(); c.globalAlpha = 1;
        c.strokeStyle = pl.nearD; c.lineWidth = Math.max(1, 0.025 * sk); c.beginPath();
        for (var rd = 0; rd < 6; rd++) { var rx = x + (rd < 3 ? -0.05 + rd * 0.07 : pw2 * 1.02 + (rd - 3) * 0.07) * (rd < 3 ? sk : 1) + (rd < 3 ? 0 : 0); c.moveTo(rx, y + 0.05 * sk); c.quadraticCurveTo(rx + 0.03 * sk, y - 0.2 * sk, rx + 0.06 * sk * (rd % 2 ? 1 : -0.3), y - (0.35 + 0.08 * rd % 3) * sk); }
        c.stroke(); continue;
      }
      if (bm === 3 && r < 0.6) { c.fillStyle = pl.nearD; c.beginPath(); conifer(c, x, y + 0.08 * sk, (1.1 + hash(i, 47) * 0.6) * sk); conifer(c, x + 0.5 * sk, y + 0.08 * sk, (0.8 + hash(i, 48) * 0.5) * sk); c.fill(); continue; }
      if (bm === 1 && r < 0.5) r = 0.1;
      if (r < 0.22) {                                  /* jabloň */
        c.fillStyle = V.trunk; c.fillRect(x - 0.06 * sk, y - 0.9 * sk, 0.12 * sk, 0.9 * sk);
        c.fillStyle = pl.nearD; c.beginPath(); c.arc(x, y - 1.15 * sk, 0.48 * sk, 0, 6.2832); c.arc(x - 0.4 * sk, y - 0.92 * sk, 0.34 * sk, 0, 6.2832); c.arc(x + 0.42 * sk, y - 0.95 * sk, 0.36 * sk, 0, 6.2832); c.fill();
        c.fillStyle = V.apple; for (var a = 0; a < 5; a++) { c.beginPath(); c.arc(x + (hash(i * 9 + a, 43) - 0.5) * 0.9 * sk, y - (0.8 + hash(i * 9 + a, 44) * 0.6) * sk, 0.045 * sk, 0, 6.2832); c.fill(); }
      } else if (r < 0.5) {                            /* keř */
        c.fillStyle = pl.nearD; c.beginPath(); var bw = (0.26 + hash(i, 45) * 0.2) * sk;
        c.arc(x, y - bw * 0.85, bw, 0, 6.2832); c.arc(x + bw * 0.85, y - bw * 0.6, bw * 0.72, 0, 6.2832); c.arc(x - bw * 0.8, y - bw * 0.55, bw * 0.65, 0, 6.2832); c.fill(); c.fillRect(x - bw * 1.3, y - bw * 0.6, bw * 2.7, bw * 0.6 + 0.12 * sk);
      } else if (r < 0.72) {                           /* dřevěný plot */
        c.fillStyle = V.trunk;
        for (var p = 0; p < 4; p++) c.fillRect(x + p * 0.42 * sk, y - 0.5 * sk, 0.06 * sk, 0.5 * sk);
        c.fillRect(x - 0.05 * sk, y - 0.4 * sk, 1.4 * sk, 0.045 * sk); c.fillRect(x - 0.05 * sk, y - 0.22 * sk, 1.4 * sk, 0.045 * sk);
      } else if (r < 0.77) {                           /* boží muka / křížek */
        c.fillStyle = V.trunk; c.fillRect(x - 0.035 * sk, y - 1.0 * sk, 0.07 * sk, 1.0 * sk); c.fillRect(x - 0.18 * sk, y - 0.82 * sk, 0.36 * sk, 0.06 * sk);
        c.fillStyle = pl.nearD; c.beginPath(); c.arc(x - 0.25 * sk, y - 0.1 * sk, 0.2 * sk, Math.PI, 0); c.arc(x + 0.25 * sk, y - 0.1 * sk, 0.18 * sk, Math.PI, 0); c.fill();
      }
    }
  }
  /* cesta a louka (parallax 1); flowers v popředí */
  function drawGround(V) {
    var c = V.c, s = V.s, gy = V.gy + V.camY * s, off = V.camX * s, pl = V.pal, W = V.W;
    var pathH = 0.16 * s;
    c.fillStyle = pl.path; c.fillRect(0, gy, W, pathH + 1);
    c.fillStyle = V.meadowG; c.fillRect(0, gy + pathH, W, V.H - gy - pathH + 2);
    /* horní hrana cesty, kamínky */
    c.fillStyle = pl.pathD; c.fillRect(0, gy, W, Math.max(1, 0.018 * s));
    var cell = 0.9, i0 = Math.floor(V.camX / cell) - 1, i1 = Math.ceil((V.camX + W / s) / cell) + 1, i, x;
    c.beginPath();
    for (i = i0; i <= i1; i++) { if (hash(i, 51) > 0.6) continue; x = (i * cell + hash(i, 52) * cell) * s - off; c.ellipse(x, gy + (0.05 + hash(i, 53) * 0.08) * s, (0.025 + hash(i, 54) * 0.03) * s, 0.016 * s, 0, 0, 6.2832); }
    c.fillStyle = pl.pathD; c.fill();
    /* tráva na hraně louky (zubatá) */
    c.beginPath(); c.moveTo(-2, gy + pathH + 0.06 * s);
    var bl = 0.09, j0 = Math.floor(V.camX / bl) - 1, j1 = Math.ceil((V.camX + W / s) / bl) + 1;
    for (i = j0; i <= j1; i++) { x = i * bl * s - off; c.lineTo(x, gy + pathH + 0.05 * s); c.lineTo(x + bl * 0.5 * s, gy + pathH - (0.025 + hash(i, 55) * 0.05) * s); }
    c.lineTo(W + 2, gy + pathH + 0.06 * s); c.lineTo(W + 2, gy + pathH + 0.12 * s); c.lineTo(-2, gy + pathH + 0.12 * s); c.closePath();
    c.fillStyle = pl.grass; c.fill();
  }
  /* květiny a trsy trávy v popředí (parallax > 1 podle hloubky) */
  function drawFore(V) {
    var c = V.c, s = V.s, gy = V.gy + V.camY * s + 0.16 * s, pl = V.pal, H = V.H;
    var room = (H - gy) / s; if (room < 0.25) return;
    for (var layer = V.foreLayer, ll = 0; ll < 1; ll++) {
      var f = V.foreFlat ? 1 : layer ? 1.35 : 1.12, cell = (layer ? 1.6 : 0.8) / Math.min(1.6, Math.max(1, room / 1.4)), off = V.camX * f * s, i0 = Math.floor(V.camX * f / cell) - 1, i1 = Math.ceil((V.camX * f + V.W / s) / cell) + 1;
      for (var i = i0; i <= i1; i++) {
        var r = hash(i, 61 + layer * 5), x = (i * cell + hash(i, 62 + layer) * cell) * s - off;
        var y = gy + (0.08 + (layer ? 0.55 : 0.18) * Math.min(1, room / 1.6) + hash(i, 63) * Math.min(0.9, room * 0.5)) * s;
        if (y > H + 0.1 * s) continue;
        var sz = (layer ? 1.25 : 0.9) * s;
        if (r < 0.45) {                                  /* trs trávy */
          c.strokeStyle = layer ? pl.grassD : pl.grass; c.lineWidth = Math.max(1, 0.018 * sz); c.beginPath();
          for (var b = 0; b < 5; b++) { var bx = x + (b - 2) * 0.03 * sz, sw = Math.sin(V.t * 1.3 + i + b) * 0.02 * sz; c.moveTo(bx, y); c.quadraticCurveTo(bx + sw, y - 0.1 * sz, bx + (b - 2) * 0.03 * sz + sw * 2, y - (0.14 + 0.04 * (b % 2)) * sz); }
          c.stroke();
        } else if (r < 0.8) {                            /* květina */
          var kind = (hash(i, 64) * 4) | 0, col = kind === 0 ? V.fl0 : kind === 1 ? V.fl1 : kind === 2 ? V.fl2 : V.fl3, sw2 = Math.sin(V.t * 1.6 + i) * 0.012 * sz;
          c.strokeStyle = pl.grassD; c.lineWidth = Math.max(1, 0.012 * sz); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + sw2, y - 0.06 * sz, x + sw2 * 2, y - 0.12 * sz); c.stroke();
          var fx = x + sw2 * 2, fy = y - 0.12 * sz, pr = 0.022 * sz;
          c.fillStyle = col; c.beginPath();
          for (var p = 0; p < 5; p++) { var an = p * 1.2566 + i; c.moveTo(fx + Math.cos(an) * pr * 1.6 + pr * 0.9, fy + Math.sin(an) * pr * 1.6); c.arc(fx + Math.cos(an) * pr * 1.6, fy + Math.sin(an) * pr * 1.6, pr * 0.9, 0, 6.2832); }
          c.fill(); c.fillStyle = kind === 1 ? '#3A2A20' : '#F2C744'; c.beginPath(); c.arc(fx, fy, pr * 0.75, 0, 6.2832); c.fill();
        }
      }
    }
  }
  /* ---------- překážky (souřadnice u, y nahoru) ---------- */
  var OL = 0.022;
  var SHX = [-0.36, -0.2, -0.02, 0.16, 0.32, -0.28, -0.06, 0.18, 0.04], SHY = [0.45, 0.6, 0.66, 0.62, 0.48, 0.32, 0.36, 0.34, 0.5], SHR = [0.15, 0.16, 0.16, 0.15, 0.14, 0.14, 0.16, 0.15, 0.2];                         /* obrys */
  function olFill(c, O, col) { c.lineWidth = OL; c.strokeStyle = O.line; c.stroke(); c.fillStyle = col; c.fill(); }
  function drawEnt(c, e, V, t) {
    var O = V.O, x = e.x, w = e.w, h = e.h, i;
    switch (e.k) {
      case 'mole': {
        c.beginPath(); c.moveTo(x - 0.03, 0); c.bezierCurveTo(x + 0.02, h * 1.15, x + w - 0.02, h * 1.15, x + w + 0.03, 0); c.closePath(); olFill(c, O, O.dirt);
        c.fillStyle = O.dirtL; c.beginPath(); ell(c, x + w * 0.4, h * 0.62, 0.07, 0.035, 0.2); c.fill();
        c.fillStyle = O.dirtD; c.beginPath(); for (i = 0; i < 4; i++) ell(c, x + 0.06 + i * 0.1, 0.03 + (i % 2) * 0.05, 0.025, 0.018, 0); c.fill();
        /* krtek vykukuje */
        var pk = e.react > 0 ? 0 : Math.max(0, Math.sin(t * 1.3 + e.seed) * 1.4 - 0.4);
        if (pk > 0.05) {
          var mx = x + w * 0.55, my = h * 0.85 + pk * 0.06;
          c.beginPath(); ell(c, mx, my, 0.075, 0.06, 0); c.fillStyle = '#4A3A3C'; c.fill();
          c.beginPath(); ell(c, mx - 0.07, my - 0.01, 0.025, 0.02, 0); c.fillStyle = O.pink; c.fill();
          c.fillStyle = O.eye; c.beginPath(); c.arc(mx - 0.03, my + 0.025, 0.009, 0, 6.2832); c.fill();
        }
        break;
      }
      case 'log': {
        var r = h / 2;
        c.beginPath(); c.moveTo(x + r * 0.6, 0); c.lineTo(x + w - r * 0.4, 0); c.ellipse(x + w - r * 0.4, r, r * 0.42, r, 0, -1.5708, 1.5708); c.lineTo(x + r * 0.6, h);
        c.ellipse(x + r * 0.6, r, r * 0.42, r, 0, 1.5708, 4.7124); c.closePath(); olFill(c, O, O.bark);
        c.strokeStyle = O.barkD; c.lineWidth = 0.016; c.beginPath();
        for (i = 0; i < 4; i++) { var ly = h * (0.22 + i * 0.19); c.moveTo(x + 0.12 + (i % 2) * 0.1, ly); c.lineTo(x + w * (0.45 + (i % 2) * 0.2), ly + 0.01); }
        c.stroke();
        c.beginPath(); ell(c, x + w - r * 0.4, r, r * 0.42, r * 0.97, 0); olFill(c, O, O.ring);
        c.strokeStyle = O.ringD; c.lineWidth = 0.012; c.beginPath(); ell(c, x + w - r * 0.4, r, r * 0.27, r * 0.62, 0); ell(c, x + w - r * 0.4, r, r * 0.12, r * 0.3, 0); c.stroke();
        c.fillStyle = O.moss; c.beginPath(); ell(c, x + w * 0.3, h - 0.01, 0.1, 0.03, 0); c.fill();
        /* hříbek */
        if (e.seed % 3 === 0) { c.fillStyle = O.white; c.fillRect(x + w * 0.62, h - 0.01, 0.025, 0.06); c.beginPath(); c.ellipse(x + w * 0.62 + 0.012, h + 0.055, 0.05, 0.03, 0, 0, 3.1416); c.fillStyle = O.red; c.fill(); }
        break;
      }
      case 'bale': {
        var R = Math.min(w, h) / 2, cx = x + w / 2, cy = R + (h - 2 * R) / 2;
        c.beginPath(); ell(c, cx, cy + 0.005, w / 2, h / 2, 0); olFill(c, O, O.hay);
        c.strokeStyle = O.hayD; c.lineWidth = 0.018; c.beginPath();
        for (var a = 0; a < 18; a += 0.4) { var rr = 0.02 + a * 0.019; if (a === 0) c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * rr * w / h, cy + Math.sin(a) * rr); }
        c.stroke();
        c.strokeStyle = O.hayL; c.lineWidth = 0.012; c.beginPath(); c.arc(cx, cy, h * 0.42, 2.2, 3.4); c.stroke();
        break;
      }
      case 'stack': {
        var bh = h / 2;
        for (i = 0; i < 2; i++) {
          var y0 = i * bh, ox = i ? 0.03 : 0;
          c.beginPath(); c.rect(x + ox, y0, w - 0.03, bh - 0.01); olFill(c, O, O.hay);
          c.strokeStyle = O.hayD; c.lineWidth = 0.012; c.beginPath();
          for (var q = 1; q < 6; q++) { c.moveTo(x + ox + 0.03, y0 + q * bh / 6); c.lineTo(x + ox + w - 0.06, y0 + q * bh / 6 + ((q + i) % 2 ? 0.01 : -0.01)); }
          c.stroke();
          c.fillStyle = O.twine; c.fillRect(x + ox + w * 0.25, y0, 0.025, bh - 0.01); c.fillRect(x + ox + w * 0.7, y0, 0.025, bh - 0.01);
          c.strokeStyle = O.hayL; c.lineWidth = 0.014; c.beginPath(); c.moveTo(x + ox + 0.02, y0 + bh - 0.03); c.lineTo(x + ox + w - 0.05, y0 + bh - 0.03); c.stroke();
        }
        /* stébla nahoře */
        c.strokeStyle = O.hayD; c.lineWidth = 0.01; c.beginPath(); c.moveTo(x + 0.2, h); c.lineTo(x + 0.16, h + 0.05); c.moveTo(x + 0.5, h); c.lineTo(x + 0.55, h + 0.04); c.stroke();
        break;
      }
      case 'fence': {
        /* dřevěná ohrádka v perspektivě: přední a zadní kůl, dvě příčky */
        var dx = 0.12, dy = 0.07;
        c.beginPath(); c.rect(x + w - 0.07, dy, 0.07, h - dy + 0.03); olFill(c, O, O.woodD);
        for (i = 0; i < 2; i++) { var yy = h * (0.42 + i * 0.4); c.beginPath(); c.moveTo(x + 0.02, yy - 0.03); c.lineTo(x + w - 0.02, yy - 0.03 + dy); c.lineTo(x + w - 0.02, yy + 0.03 + dy); c.lineTo(x + 0.02, yy + 0.03); c.closePath(); olFill(c, O, O.wood); }
        c.beginPath(); c.rect(x, 0, 0.08, h + 0.02); olFill(c, O, O.wood);
        c.fillStyle = O.woodL; c.fillRect(x + 0.012, 0.02, 0.02, h - 0.02);
        break;
      }
      case 'hurdle': {
        /* agility překážka: dva bílé stojany, červenobílá tyč */
        var px = 0.07, py = 0.08;
        c.beginPath(); c.rect(x + w - 0.04, py, 0.035, h + 0.06 - py); olFill(c, O, O.poleD);
        c.beginPath(); c.moveTo(x + w - 0.1, py); c.lineTo(x + w + 0.04, py); c.lineWidth = 0.03; c.strokeStyle = O.poleD; c.stroke();
        /* tyč */
        var bx0 = x + 0.02, by0 = h - 0.03, bx1 = x + w - 0.02, by1 = h - 0.03 + py;
        c.save(); c.beginPath(); c.moveTo(bx0, by0 - 0.028); c.lineTo(bx1, by1 - 0.028); c.lineTo(bx1, by1 + 0.028); c.lineTo(bx0, by0 + 0.028); c.closePath(); olFill(c, O, O.white); c.clip();
        c.fillStyle = O.red; for (i = 0; i < 4; i++) { var u0 = i / 4, u1 = u0 + 0.125; c.beginPath(); c.moveTo(bx0 + (bx1 - bx0) * u0, -1); c.lineTo(bx0 + (bx1 - bx0) * u1, -1); c.lineTo(bx0 + (bx1 - bx0) * u1, 2); c.lineTo(bx0 + (bx1 - bx0) * u0, 2); c.fill(); }
        c.restore();
        c.beginPath(); c.rect(x, 0, 0.04, h + 0.06); olFill(c, O, O.pole);
        c.beginPath(); c.moveTo(x - 0.07, 0.01); c.lineTo(x + 0.11, 0.01); c.lineWidth = 0.035; c.strokeStyle = O.pole; c.stroke();
        break;
      }
      case 'hog': {
        var curl = Math.min(1, (e.react || 0) * 3), hcx = x + w * 0.55, hy = 0.13;
        /* bodliny */
        c.beginPath(); c.moveTo(x + 0.02, 0.02);
        for (i = 0; i <= 10; i++) { var an = 3.1416 - i * 0.314, rr2 = (i % 2 ? 0.26 : 0.3) - curl * 0.02; c.lineTo(hcx + Math.cos(an) * rr2 * 1.05 - 0.02, 0.02 + Math.sin(an) * rr2 * (i % 2 ? 1 : 1.12)); }
        c.closePath(); olFill(c, O, O.hogD);
        c.beginPath(); ell(c, hcx - 0.03, 0.11, 0.2, 0.11, 0); c.fillStyle = O.hog; c.fill();
        c.strokeStyle = O.hogL; c.lineWidth = 0.012; c.beginPath(); for (i = 0; i < 6; i++) { c.moveTo(hcx - 0.18 + i * 0.06, 0.08 + (i % 2) * 0.05); c.lineTo(hcx - 0.15 + i * 0.06, 0.16 + (i % 2) * 0.05); } c.stroke();
        if (curl < 0.5) {
          /* hlavička vlevo (k Missi) */
          var sn = Math.sin(t * 3 + e.seed) * 0.012;
          c.beginPath(); c.moveTo(x + 0.12, 0.17); c.quadraticCurveTo(x - 0.02, 0.12 + sn, x - 0.05, 0.06 + sn); c.quadraticCurveTo(x + 0.03, 0.01, x + 0.14, 0.03); c.closePath(); olFill(c, O, O.hogF);
          c.fillStyle = O.nose; c.beginPath(); c.arc(x - 0.05, 0.065 + sn, 0.018, 0, 6.2832); c.fill(); c.beginPath(); c.arc(x + 0.05, 0.1 + sn * 0.5, 0.012, 0, 6.2832); c.fill();
          c.fillStyle = O.hogD; c.fillRect(x + 0.08, 0, 0.025, 0.03); c.fillRect(x + w - 0.12, 0, 0.025, 0.03);
        }
        break;
      }
      case 'cat': {
        /* spící kočka stočená do bochníku, ocas kolem, Zzz */
        var awake = (e.react || 0) > 0, grey = e.seed % 3 === 1;
        c.beginPath(); c.moveTo(x + 0.04, 0); c.bezierCurveTo(x - 0.02, 0.2, x + 0.18, h + 0.02, x + w * 0.55, h); c.bezierCurveTo(x + w * 0.85, h, x + w + 0.02, 0.18, x + w - 0.02, 0); c.closePath(); olFill(c, O, grey ? O.catG : O.cat);
        c.strokeStyle = grey ? O.catGD : O.catD; c.lineWidth = 0.03; c.beginPath(); c.moveTo(x + w * 0.45, h - 0.01); c.lineTo(x + w * 0.42, h * 0.62); c.moveTo(x + w * 0.62, h - 0.01); c.lineTo(x + w * 0.6, h * 0.6); c.moveTo(x + w * 0.78, h * 0.86); c.lineTo(x + w * 0.74, h * 0.55); c.stroke();
        /* ocas */
        c.beginPath(); c.moveTo(x + w - 0.04, 0.04); c.quadraticCurveTo(x + w * 0.5, -0.03, x + 0.16, 0.05); c.lineWidth = 0.07; c.strokeStyle = O.line; c.stroke(); c.lineWidth = 0.045; c.strokeStyle = O.catD; c.stroke();
        /* hlava vlevo */
        var hx2 = x + 0.12, hy2 = 0.15;
        c.beginPath(); c.moveTo(hx2 - 0.12, hy2 + 0.07); c.lineTo(hx2 - 0.1, hy2 + 0.17); c.lineTo(hx2 - 0.03, hy2 + 0.1); c.lineTo(hx2 + 0.05, hy2 + 0.12); c.lineTo(hx2 + 0.08, hy2 + 0.05);
        c.quadraticCurveTo(hx2 + 0.1, hy2 - 0.1, hx2 - 0.02, hy2 - 0.11); c.quadraticCurveTo(hx2 - 0.16, hy2 - 0.1, hx2 - 0.12, hy2 + 0.07); c.closePath(); olFill(c, O, O.cat);
        c.beginPath(); ell(c, hx2 - 0.03, hy2 - 0.06, 0.06, 0.035, 0); c.fillStyle = O.catW; c.fill();
        c.strokeStyle = O.eye; c.lineWidth = 0.014; c.beginPath();
        if (awake) { c.moveTo(hx2 - 0.085, hy2 + 0.01); c.arc(hx2 - 0.07, hy2 + 0.01, 0.016, 0, 6.2832); c.moveTo(hx2 + 0.025, hy2 + 0.01); c.arc(hx2 + 0.01, hy2 + 0.01, 0.016, 0, 6.2832); c.fillStyle = O.eye; c.fill(); }
        else { c.moveTo(hx2 - 0.09, hy2 + 0.01); c.quadraticCurveTo(hx2 - 0.07, hy2 - 0.01, hx2 - 0.05, hy2 + 0.01); c.moveTo(hx2 - 0.01, hy2 + 0.01); c.quadraticCurveTo(hx2 + 0.01, hy2 - 0.01, hx2 + 0.03, hy2 + 0.01); c.stroke(); }
        c.fillStyle = O.pink; c.beginPath(); c.arc(hx2 - 0.03, hy2 - 0.03, 0.012, 0, 6.2832); c.fill();
        break;
      }
      case 'sheep': {
        var fl = e.flip ? -1 : 1, cx2 = x + w / 2, bob = Math.sin(t * 2 + e.seed) * 0.01, gr = Math.max(0, Math.sin(t * 0.9 + e.seed * 0.3)) * (e.react > 0 ? 0 : 1);
        c.save(); c.translate(cx2, 0); c.scale(fl, 1);
        /* nohy */
        c.fillStyle = O.sheepF; c.fillRect(-0.32, 0, 0.055, 0.3); c.fillRect(-0.16, 0, 0.055, 0.3); c.fillRect(0.14, 0, 0.055, 0.3); c.fillRect(0.28, 0, 0.055, 0.3);
        /* vlna */
        c.beginPath();
        for (i = 0; i < SHX.length; i++) { c.moveTo(SHX[i] + SHR[i], SHY[i] + bob); c.arc(SHX[i], SHY[i] + bob, SHR[i], 0, 6.2832); }
        olFill(c, O, e.seed % 5 === 2 ? O.woolB : O.wool);
        c.fillStyle = e.seed % 5 === 2 ? O.sheepFL : O.woolS; c.beginPath(); ell(c, 0, 0.33 + bob, 0.32, 0.06, 0); c.fill();
        /* hlava (k Missi = vlevo, pokud není otočená) */
        var hx3 = -0.47, hy3 = 0.5 - gr * 0.22 + bob;
        c.beginPath(); ell(c, hx3, hy3, 0.11, 0.135, -0.5 - gr * 0.5); olFill(c, O, O.sheepF);
        c.beginPath(); ell(c, hx3 + 0.08, hy3 + 0.08, 0.08, 0.035, 0.6); c.fillStyle = O.sheepFL; c.fill();
        c.beginPath(); ell(c, hx3 + 0.05, hy3 + 0.12, 0.09, 0.06, 0); c.fillStyle = O.wool; c.fill();
        c.fillStyle = O.white; c.beginPath(); c.arc(hx3 - 0.03, hy3 + 0.02, 0.022, 0, 6.2832); c.fill(); c.fillStyle = O.eye; c.beginPath(); c.arc(hx3 - 0.035, hy3 + 0.02, 0.011, 0, 6.2832); c.fill();
        c.restore();
        break;
      }
      case 'puddle': {
        c.beginPath(); ell(c, x + w / 2, -0.03, w / 2, 0.055, 0); c.fillStyle = V.pal.water; c.fill();
        c.beginPath(); ell(c, x + w * 0.4, -0.02, w * 0.2, 0.015, 0); c.fillStyle = V.pal.waterL; c.fill();
        var rp = (t * 0.6 + e.seed * 0.1) % 1; c.beginPath(); ell(c, x + w * 0.65, -0.03, 0.05 + rp * 0.15, 0.012 + rp * 0.02, 0); c.strokeStyle = V.pal.waterL; c.globalAlpha = 1 - rp; c.lineWidth = 0.01; c.stroke(); c.globalAlpha = 1;
        break;
      }
      case 'stone': {
        c.beginPath(); c.moveTo(x - 0.02, -0.2); c.quadraticCurveTo(x - 0.04, e.top + 0.02, x + w * 0.3, e.top + 0.01); c.quadraticCurveTo(x + w * 0.7, e.top + 0.03, x + w + 0.02, e.top - 0.02);
        c.quadraticCurveTo(x + w + 0.06, -0.12, x + w, -0.22); c.closePath(); olFill(c, O, O.stone);
        c.fillStyle = O.stoneL; c.beginPath(); ell(c, x + w * 0.4, e.top - 0.015, w * 0.25, 0.012, 0); c.fill();
        c.fillStyle = O.moss; c.beginPath(); ell(c, x + w * 0.75, e.top - 0.01, 0.06, 0.018, 0); c.fill();
        break;
      }
      case 'plank': {
        var tp = e.top;
        c.beginPath(); c.rect(x + 0.08, -0.4, 0.07, tp + 0.4); c.rect(x + w - 0.15, -0.4, 0.07, tp + 0.4); olFill(c, O, O.woodD);
        c.beginPath(); c.moveTo(x + 0.11, tp * 0.45); c.lineTo(x + w - 0.12, tp * 0.75); c.lineWidth = 0.03; c.strokeStyle = O.woodD; c.stroke();
        c.beginPath(); c.rect(x, tp - 0.1, w, 0.1); olFill(c, O, O.wood);
        c.fillStyle = O.woodL; c.fillRect(x + 0.02, tp - 0.03, w - 0.04, 0.018);
        c.strokeStyle = O.woodD; c.lineWidth = 0.01; c.beginPath(); for (i = 1; i < 4; i++) { c.moveTo(x + w * i / 4, tp - 0.1); c.lineTo(x + w * i / 4, tp); } c.stroke();
        break;
      }
    }
  }
  /* potok: zářez do cesty i louky, voda teče k divákovi */
  function drawStream(c, e, V, t, bottom) {
    var x = e.x, w = e.w, pl = V.pal, wt = -0.1;
    c.fillStyle = V.earthD; c.beginPath(); c.moveTo(x - 0.06, 0.005); c.lineTo(x + w + 0.06, 0.005); c.lineTo(x + w + 0.02, wt); c.lineTo(x - 0.02, wt); c.closePath(); c.fill();
    c.fillStyle = pl.water; c.fillRect(x - 0.02, bottom, w + 0.04, wt - bottom);
    /* proudění: světlé čárky jedou dolů */
    c.strokeStyle = pl.waterL; c.lineWidth = 0.018; c.beginPath();
    var depth = wt - bottom;
    for (var i = 0; i < 7; i++) {
      var u = ((t * 0.35 + i / 7 + e.seed * 0.013) % 1), yy = wt - u * depth, xx = x + w * (0.15 + ((i * 37) % 70) / 100), ln = 0.08 + u * 0.12;
      c.moveTo(xx, yy); c.lineTo(xx + 0.01, yy - ln);
    }
    c.stroke();
    /* břehy */
    c.fillStyle = V.earth; c.beginPath(); c.moveTo(x - 0.08, 0.01); c.quadraticCurveTo(x + 0.02, -0.05, x + 0.01, bottom); c.lineTo(x - 0.1, bottom); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(x + w + 0.08, 0.01); c.quadraticCurveTo(x + w - 0.02, -0.05, x + w - 0.01, bottom); c.lineTo(x + w + 0.1, bottom); c.closePath(); c.fill();
    /* rákos */
    c.strokeStyle = pl.grassD; c.lineWidth = 0.02; c.beginPath();
    for (var r = 0; r < 3; r++) { var rx = x - 0.04 - r * 0.05, sw = Math.sin(t * 1.4 + r) * 0.02; c.moveTo(rx, 0); c.quadraticCurveTo(rx + sw, 0.15, rx + sw * 2 + 0.02, 0.28 + r * 0.04); }
    c.stroke();
    c.fillStyle = V.O.barkD; c.beginPath(); ell(c, x - 0.04 + Math.sin(t * 1.4) * 0.04 + 0.02, 0.29, 0.018, 0.05, 0.1); c.fill();
  }
  /* sbírací předměty */
  function drawItem(c, it, V, t) {
    var O = V.O, x = it.x, y = it.y;
    if (it.k === 'ball') {
      y += Math.sin(t * 3 + x) * 0.03;
      c.beginPath(); c.arc(x, y, 0.1, 0, 6.2832); olFill(c, O, O.ball);
      c.beginPath(); c.arc(x - 0.025, y + 0.03, 0.045, 0, 6.2832); c.fillStyle = O.ballL; c.fill();
      c.beginPath(); c.arc(x - 0.13, y, 0.1, -0.7, 0.7); c.arc(x + 0.13, y, 0.1, 2.44, 3.84); c.strokeStyle = O.white; c.lineWidth = 0.016; c.stroke();
    } else if (it.k === 'frisbee') {
      y += Math.sin(t * 2.2 + x) * 0.06; var sp = Math.sin(t * 7);
      c.save(); c.translate(x, y); c.rotate(0.18 + Math.sin(t * 1.5) * 0.08);
      c.beginPath(); ell(c, 0, 0, 0.2, 0.065 + sp * 0.006, 0); olFill(c, O, O.fris);
      c.beginPath(); ell(c, 0, 0.012, 0.13, 0.035, 0); c.fillStyle = O.frisL; c.fill();
      c.beginPath(); ell(c, 0.05 * sp, 0.015, 0.03, 0.01, 0); c.fillStyle = O.white; c.fill();
      c.restore();
      /* třpyt */
      var gl = (t * 1.3 + x) % 1; if (gl < 0.3) { c.fillStyle = '#FFFFFF'; c.globalAlpha = 1 - gl / 0.3; c.save(); c.translate(x + 0.16, y + 0.08); c.rotate(gl * 3); c.fillRect(-0.04, -0.006, 0.08, 0.012); c.fillRect(-0.006, -0.04, 0.012, 0.08); c.restore(); c.globalAlpha = 1; }
    } else if (it.k === 'bone') {
      y += Math.sin(t * 2.6) * 0.05;
      c.save(); c.translate(x, y); c.rotate(Math.sin(t * 2) * 0.25);
      c.beginPath(); c.arc(0, 0, 0.3, 0, 6.2832); c.fillStyle = '#FFECAA'; c.globalAlpha = 0.25 + 0.12 * Math.sin(t * 6); c.fill(); c.globalAlpha = 1;
      c.beginPath(); c.rect(-0.14, -0.035, 0.28, 0.07); c.arc(-0.15, 0.035, 0.045, 0, 6.2832); c.arc(-0.15, -0.035, 0.045, 0, 6.2832); c.arc(0.15, 0.035, 0.045, 0, 6.2832); c.arc(0.15, -0.035, 0.045, 0, 6.2832);
      c.lineWidth = OL * 2; c.strokeStyle = O.line; c.stroke(); c.fillStyle = O.bone; c.fill();
      c.fillStyle = O.boneD; c.fillRect(-0.12, -0.03, 0.24, 0.02);
      c.restore();
    }
  }


  if (typeof window === 'undefined' || !window.TukGames) { if (typeof module !== 'undefined') module.exports = CORE; return; }
  if (window.TukGames._core) { window.TukGames._core(CORE); return; }
  /* ======================================================================
     7) HRA (mount)
     ====================================================================== */
  var AHEAD = 3.35, NOSE = 0.62, TAILB = 0.78, BEHIND = 0.1, VIEWW = BEHIND + TAILB + NOSE + AHEAD;   /* TAILB 0.78: celý ocas (až −0.82 u) se vejde i na úzký telefon; */ /* stejný výhled dopředu na všech zařízeních */
  var ZLEN = 20;                                       /* zoomies: min. délka (u), končí na hranici vzoru */
  var FAIL_LINES = ['Hups! Missi to otřepala.', 'Missi si sedla a vrtí ocasem.', 'Nevadí — Missi to bere sportovně.', 'Missi už zase chce běžet.'];
  var CONF = ['#BE4668', '#3F6C8F', '#E8B23A', '#4E8F6B', '#F2A28B', '#7A6AA8'];
  function nf(n) { n = Math.max(0, Math.floor(n)); var s = String(n); return s.length > 3 ? s.slice(0, s.length - 3) + ' ' + s.slice(s.length - 3) : s; }
  function easeIO(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  TukGames.registerSolo({
    id: 'missi', name: 'Missi běží', icon: '🐕',
    blurb: 'Skákej s Missi přes klády, ovce i potoky.',
    rules: 'Missi běží sama — ťukni kamkoli a skočí. Čím déle držíš, tím výš a dál skočí.\nVe vzduchu ťukni znovu: dvojskok s otočkou. Na balíky, klády a lávky se dá doskočit.\nMíček +2 m, frisbee +10 m, kost +5 m a zoomies (chvíli ji nic nezastaví).\nSkóre = uběhnuté metry + bonusové metry. Náraz nebo potok běh ukončí.',
    unit: 'm',
    mount: function (stage, api, info0) {
      var ui = api.ui, el = ui.el, info = info0, me = info0.me, other = info0.other, gone = false;
      var DEV = /[?&]dev\b/.test(location.search);
      /* ----- DOM ----- */
      var root = el('div', { style: 'position:absolute;inset:0;overflow:hidden;font-family:Inter,system-ui,sans-serif;touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;cursor:pointer' });
      var cv = el('canvas', { style: 'position:absolute;top:0;right:0;width:100%;height:100%;display:block;touch-action:none', 'aria-label': 'Missi běží — ťukni pro skok' });
      var sideCv = el('canvas', { style: 'position:absolute;top:0;left:0;height:100%;display:none;touch-action:none' });
      var c = cv.getContext('2d', { alpha: false });
      /* počítadlo kreslicích volání na hlavní plátno (pro skrytou diagnostiku) */
      var dcCount = 0;
      (function () {   /* bez `arguments` (žádné alokace) */
        var di = c.drawImage, fi = c.fill, fr = c.fillRect, sk = c.stroke;
        c.drawImage = function (a, b2, c2, d, e, f, g, h, i) { dcCount++; if (f !== undefined) di.call(c, a, b2, c2, d, e, f, g, h, i); else if (d !== undefined) di.call(c, a, b2, c2, d, e); else di.call(c, a, b2, c2); };
        c.fill = function (a) { dcCount++; if (a) fi.call(c, a); else fi.call(c); };
        c.fillRect = function (a, b2, c2, d) { dcCount++; fr.call(c, a, b2, c2, d); };
        c.stroke = function () { dcCount++; sk.call(c); };
      })();
      var hud = el('div', { style: 'position:absolute;left:0;right:0;top:0;padding:10px 12px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;transition:opacity .3s' });
      var distBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-start;gap:5px' });
      var distEl = el('div', { 'data-dist': '', style: 'font:600 clamp(26px,8.5cqmin,46px)/1 Fraunces,Georgia,serif;color:#2B1E22;background:rgba(255,255,255,.82);border:1px solid #EFE2DC;border-radius:16px;padding:5px 12px 6px;box-shadow:0 6px 16px -12px rgba(43,30,34,.6);font-variant-numeric:tabular-nums;transition:transform .18s' });
      var distNum = el('span', { text: '0' }); distEl.appendChild(distNum); distEl.appendChild(el('span', { style: 'font:600 .45em Inter,system-ui,sans-serif;color:#6E595F;margin-left:3px', text: 'm' }));
      var loot = el('div', { style: 'display:flex;gap:6px;font:600 12px/1 Inter,system-ui,sans-serif;color:#2B1E22' });
      function lootChip(kind) {
        var ic = kind === 'ball' ? el('span', { style: 'width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#F0F7A8,#D4E157 55%,#AFC03A);box-shadow:inset 0 0 0 1px rgba(62,44,38,.35)' })
          : el('span', { style: 'width:15px;height:7px;border-radius:50%;background:#BE4668;box-shadow:inset 0 0 0 1px rgba(62,44,38,.35)' });
        var n = el('span', { text: '0' }), b = el('div', { style: 'display:none;align-items:center;gap:5px;background:rgba(255,255,255,.82);border:1px solid #EFE2DC;border-radius:999px;padding:4px 9px' }, [ic, n]);
        return { box: b, n: n };
      }
      var ballChip = lootChip('ball'), frisChip = lootChip('fris'); loot.appendChild(ballChip.box); loot.appendChild(frisChip.box);
      distBox.appendChild(distEl); distBox.appendChild(loot);
      var recBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:5px' });
      var recChips = {};
      ['teri', 'miki'].forEach(function (r) {
        var dot = el('span', { style: 'width:8px;height:8px;border-radius:50%;background:' + ui.color(r) });
        var t = el('span', { text: '' });
        var b = el('div', { 'data-rec': r, style: 'display:none;align-items:center;gap:6px;font:600 12px/1 Inter,system-ui,sans-serif;color:' + ui.color(r) + ';background:rgba(255,255,255,.82);border:1px solid #EFE2DC;border-radius:999px;padding:5px 10px;transition:opacity .3s' }, [dot, t]);
        recChips[r] = { box: b, t: t }; recBox.appendChild(b);
      });
      hud.appendChild(distBox); hud.appendChild(recBox);
      var banner = el('div', { style: 'position:absolute;left:50%;top:30%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;white-space:nowrap;background:#2B1E22;color:#FFE7A8;border-radius:18px;padding:9px 18px;font:600 clamp(17px,5cqmin,24px)/1.15 Fraunces,Georgia,serif;box-shadow:0 14px 30px -12px rgba(43,30,34,.6)' });
      var startEl = el('div', { style: 'position:absolute;left:50%;top:24%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;text-align:center;width:min(92%,420px)' }, [
        el('div', { style: 'font:600 clamp(30px,10cqmin,52px)/1 Fraunces,Georgia,serif;color:#2B1E22;text-shadow:0 2px 0 rgba(255,255,255,.9),0 0 22px rgba(255,255,255,.85);letter-spacing:-.01em', text: 'Missi běží' }),
        el('div', { style: 'font:600 clamp(17px,5cqmin,24px)/1.1 Inter,system-ui,sans-serif;color:#fff;background:#BE4668;border-radius:999px;padding:10px 22px;box-shadow:0 10px 24px -12px rgba(143,47,76,.8);animation:mbPulse 1.6s ease-in-out infinite', text: 'Ťukni a běž!' }),
        el('div', { style: 'font:500 12.5px/1.4 Inter,system-ui,sans-serif;color:#2B1E22;background:rgba(255,255,255,.78);border-radius:999px;padding:5px 12px;white-space:nowrap', text: 'ťuk = skok · drž = výš · ve vzduchu znovu = dvojskok' })
      ]);
      var countEl = el('div', { style: 'position:absolute;left:50%;top:38%;transform:translate(-50%,-50%);pointer-events:none;display:none;font:600 clamp(46px,16cqmin,84px)/1 Fraunces,Georgia,serif;color:#2B1E22;text-shadow:0 2px 0 #fff,0 0 18px rgba(255,255,255,.9)' });
      var cardWrap = el('div', { style: 'position:absolute;left:0;right:0;top:max(8px,min(7%,40px));display:flex;justify-content:center;pointer-events:none' });
      var card = el('div', { style: 'pointer-events:auto;width:min(calc(100% - 24px),380px);max-height:calc(100cqh - 16px);overflow:hidden;box-sizing:border-box;display:none;background:#fff;border:1px solid #EFE2DC;border-radius:22px;padding:14px 16px 14px;box-shadow:0 18px 40px -18px rgba(43,30,34,.5);cursor:default;animation:hUp .35s cubic-bezier(.2,.8,.2,1)' });
      var styleEl = el('style', { text: '@keyframes mbPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}@keyframes mbPop{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}15%{transform:translate(-50%,-50%) scale(1.08);opacity:1}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}' });
      root.appendChild(styleEl); root.appendChild(sideCv); root.appendChild(cv); root.appendChild(hud); root.appendChild(banner); root.appendChild(startEl); root.appendChild(countEl); cardWrap.appendChild(card); root.appendChild(cardWrap);
      stage.appendChild(root);

      /* ----- rozložení ----- */
      var W = 0, H = 0, dpr = 1, dprK = 1, s = 60, gy = 0, missiSX = 0, viewAbove = 4;
      function layout() {
        var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return false;
        /* na velmi širokých plochách se hraje v užším poli vpravo; vlevo je statická (jednou předkreslená) krajina — méně pixelů na snímek */
        var pw = w > h * MAXASP ? Math.round(h * MAXASP) : w;
        var ns = Math.min(pw / VIEWW, h / 3.95), changed = pw !== W || h !== H || ns !== s;
        stageW = w; W = pw; H = h; w = pw;
        cv.style.width = pw + 'px'; sideCv.style.display = pw < stageW ? 'block' : 'none'; sideCv.style.width = (stageW - pw + 1) + 'px'; sideStep = -1; if (!dpr0 || changed) dpr0 = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(PXBUDGET / (w * h))); dpr = dpr0 * dprK;   /* rozpočet pixelů: široké plochy se renderují v nižší hustotě */
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        s = Math.min(W / VIEWW, H / 3.95);
        missiSX = W - (AHEAD + NOSE) * s;                 /* výhled dopředu je vždy AHEAD u — širší displej vidí víc za Missi, ne před ni */
        var tot = H / s, extra = Math.max(0, tot - 3.95);
        gy = H - (0.55 + extra * 0.56) * s; viewAbove = gy / s; V.bgk = Math.max(1, Math.min(2.2, viewAbove / 4.2));
        if (changed) { sizeGen++; msGen = sizeGen; msK = Math.min(s * dpr0, 200); entK = Math.min(s * dpr0, 200); labFont = '600 ' + Math.round(clamp(s * 0.16, 10, 14)) + 'px Inter,system-ui,sans-serif'; layersLayout(); palStep = -1; }
        var wide = W / H > 1.5; cardWrap.style.justifyContent = wide ? 'flex-end' : 'center'; cardWrap.style.paddingRight = wide ? '4px' : '0';
        return true;
      }
      var ro = new ResizeObserver(function () { if (layout() && !raf && !gone) raf = requestAnimationFrame(frame); });
      ro.observe(stage);

      /* ----- stav běhu ----- */
      var mode = 'start', T = 0, runT = 0, acc = 0, timeScale = 1, manual = false, raf = 0, lastNow = 0;
      var Wd, G, b = new Body(), seed = 0, nextSeed = null, score = 0, bonus = 0, balls = 0, fris = 0, bones = 0, zoomUntil = 0;
      var submitted = false, submits = 0, resultP = null, result = null, cardT = 0, overT = 0, finalScore = 0, failLine = '';
      var markers = [], celebrations = 0, held = 0, pressQ = false, ptrs = {};
      /* prezentace Missi */
      var Pz = new Pose(), Pr = new Pose(), Pa = new Pose(), Ps = new Pose(), Pt = new Pose(), Pst = new Pose();
      var gait = 0, airK = 0, spinT = 9, landT = 9, landAmp = 0, happyT = 9, jumpT = 9, blinkT = 2, blinkD = 0, idleT = 0;
      var fail = { t: 0, kind: 0, x: 0, y: 0, x0: 0, y0: 0, x1: 0, vx: 0, gap: null, e: null, shook: false, puff: false };
      var camX = -missiSX / s, camY = 0, shake = 0;
      var MC = {}, O = {}, pal = {}, palStep = -1, skyG = null, glowG = null, meadowG = null;
      var V = { snow: '', waterN: '', bgk: 1, mount: '', sunA: '', sunB: '', c: c, W: 0, H: 0, s: 0, gy: 0, hz: 0, camX: 0, camY: 0, pal: pal, O: O, t: 0, roof: '', field1: '', field2: '', field3: '', trunk: '', apple: '', earth: '', earthD: '', meadowG: null, fl0: '', fl1: '', fl2: '', fl3: '' };
      var solver = new Solver();
      /* měkká záře (noc) — předkreslená jednou */
      var glowCv = document.createElement('canvas'); glowCv.width = 128; glowCv.height = 96;
      (function () { var g = glowCv.getContext('2d'), rg = g.createRadialGradient(64, 48, 4, 64, 48, 62); rg.addColorStop(0, 'rgba(225,232,255,0.55)'); rg.addColorStop(0.5, 'rgba(215,225,255,0.22)'); rg.addColorStop(1, 'rgba(215,225,255,0)'); g.setTransform(1, 0, 0, 0.75, 0, 12); g.fillStyle = rg; g.fillRect(0, 0, 128, 128); })();
      /* částice (pevný pool, bez alokací) */
      var PN = 220, px = new Float32Array(PN), py = new Float32Array(PN), pvx = new Float32Array(PN), pvy = new Float32Array(PN), pl = new Float32Array(PN), pm = new Float32Array(PN), psz = new Float32Array(PN), prot = new Float32Array(PN), pk = new Uint8Array(PN), pc = new Uint8Array(PN), pHead = 0;
      function emit(kind, x, y, vx, vy, life, size, col) { var i = pHead; pHead = (pHead + 1) % PN; px[i] = x; py[i] = y; pvx[i] = vx; pvy[i] = vy; pl[i] = life; pm[i] = life; psz[i] = size; prot[i] = Math.random() * 6; pk[i] = kind; pc[i] = col || 0; }
      /* ambientní život */
      var bfly = [{ x: 3, y: 0.7, p: 0, c: 0 }, { x: 7, y: 1.1, p: 2, c: 1 }], birds = { t: -1, x: 0, y: 0, n: 0 }, ambT = 0;
      var PXBUDGET = 1.3e6, MAXASP = 1.7, stageW = 0, sideStep = -1, fogG = null, labFont = '600 12px Inter,system-ui,sans-serif', qDrops = 0, frameMs = new Float32Array(900), workMs = new Float32Array(900), frameN = 0;

      /* ----- paleta ----- */
      function updatePal(dist) {
        var cyc = ((dist * 1 + 60) / CYCLE_M) % 1, st = Math.floor(cyc * STEPS);
        if (st === palStep) return;
        palStep = st; palAt(st / STEPS, pal);
        var amb = pal._amb;
        tintSet(MB, amb, pal.amt * 0.7, MC); tintSet(OB, amb, pal.amt * 0.85, O); O.line = MC.line;
        var dim = 1 - pal.night * 0.35;
        MC.line = O.line = 'rgb(' + Math.round(62 * dim) + ',' + Math.round(44 * dim) + ',' + Math.round(38 * dim) + ')';
        meadowG = c.createLinearGradient(0, gy, 0, H); meadowG.addColorStop(0, pal.grass); meadowG.addColorStop(1, pal.grassD);
        function mixA(base, k) { var r = hx3(base); return 'rgb(' + ((r[0] * (1 - k) + r[0] * amb[0] / 255 * k) | 0) + ',' + ((r[1] * (1 - k) + r[1] * amb[1] / 255 * k) | 0) + ',' + ((r[2] * (1 - k) + r[2] * amb[2] / 255 * k) | 0) + ')'; }
        function mixP(a, b2, k) { return 'rgb(' + ((a[0] + (b2[0] - a[0]) * k) | 0) + ',' + ((a[1] + (b2[1] - a[1]) * k) | 0) + ',' + ((a[2] + (b2[2] - a[2]) * k) | 0) + ')'; }
        var hz = pal._haze, nk = pal.night;
        V.roof = mixP(hx3('#B8674C'), pal._farD, 0.45 + nk * 0.4); V.field1 = mixP(hx3('#E6CF62'), pal._mid, 0.35 + nk * 0.55); V.field2 = mixP(hx3('#B9CF7A'), pal._mid, 0.3 + nk * 0.55);
        V.field3 = mixP(hx3('#B48C68'), pal._mid, 0.35 + nk * 0.55); V.trunk = mixP(hx3('#7A5838'), pal._nearD, 0.35 + nk * 0.4); V.apple = mixP(hx3('#D2453F'), pal._nearD, 0.25 + nk * 0.5);
        V.earth = mixP(hx3('#8B6343'), pal._pathD, 0.3 + nk * 0.3); V.earthD = mixP(hx3('#5E4130'), pal._pathD, 0.25 + nk * 0.4);
        V.fl0 = mixA('#FFFFFF', pal.amt + nk * 0.3); V.fl1 = mixA('#D9463C', pal.amt + nk * 0.4); V.fl2 = mixA('#5D7FD6', pal.amt + nk * 0.4); V.fl3 = mixA('#F2C744', pal.amt + nk * 0.4);
        V.mount = mixP(pal._far, pal._skyB, 0.55); V.snow = mixP(hx3('#F4F6FA'), pal._skyB, 0.25 + nk * 0.4); V.waterN = mixP(pal._water, pal._skyB, 0.3);
        V.meadowG = meadowG; V.pal = pal; V.O = O; V.sunA = rgba(pal._sun, 0.22); V.sunB = rgba(pal._sun, 0.35);
      }

      /* ----- svět ----- */
      function newRun() {
        seed = nextSeed !== null ? nextSeed : ((Math.random() * 2147483647) | 0); nextSeed = null;
        for (var ep = 0; ep < entPool.length; ep++) { if (entPool[ep].e) entPool[ep].e.spr = null; entPool[ep].e = null; }
        Wd = new World(); G = new Gen(seed);
        b = new Body(); b.x = 0; b.y = 0; b.gr = true;
        nextMile = 250; hafT = 9; for (var fj = 0; fj < FU.length; fj++) FU[fj].t = 9;
        score = 0; bonus = 0; balls = 0; fris = 0; bones = 0; runT = 0; acc = 0; zoomUntil = 0;
        submitted = false; resultP = null; result = null; cardT = 0; finalScore = 0;
        gait = 0; airK = 0; spinT = 9; landT = 9; happyT = 9; jumpT = 9; shake = 0;
        for (var i = 0; i < PN; i++) pl[i] = 0;
        while (G.x < 26) G.next(Wd);
        buildMarkers(); hudUpdate(true);
      }
      function buildMarkers() {
        markers.length = 0;
        ['teri', 'miki'].forEach(function (r) { var v = info.best[r]; if (v !== null && v !== undefined && v > 0) markers.push({ who: r, rec: v, x: v / MPU, dx: v / MPU, passed: false, popT: 9 }); });
      }
      function genAhead() { if (G.x < b.x + 34) G.next(Wd); if (G.x < b.x + 14) { while (G.x < b.x + 14) G.next(Wd); } }

      /* ----- vstup ----- */
      function inCard(e) { var t = e.target; while (t && t !== root) { if (t.tagName === 'BUTTON') return true; t = t.parentNode; } return false; }
      function onDown(e) {
        if (gone || inCard(e)) return;
        if (e.cancelable) e.preventDefault();
        ptrs[e.pointerId] = 1; held = Object.keys(ptrs).length;
        press();
      }
      function press() {
        if (mode === 'start') { startRun(); return; }
        if (mode === 'run') { pressQ = true; return; }
        if (mode === 'over' && T - overT > 0.35) { restart(); }
      }
      function onUp(e) { delete ptrs[e.pointerId]; held = Object.keys(ptrs).length; }
      function onKey(e) {
        if (e.repeat || (e.key !== ' ' && e.key !== 'ArrowUp' && e.key !== 'Enter')) return;
        if (e.target && /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
        e.preventDefault(); if (e.type === 'keydown') { ptrs.k = 1; held = Object.keys(ptrs).length; press(); }
      }
      function onKeyUp(e) { if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'Enter') { delete ptrs.k; held = Object.keys(ptrs).length; } }
      root.addEventListener('pointerdown', onDown, { passive: false });
      window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
      window.addEventListener('keydown', onKey); window.addEventListener('keyup', onKeyUp);
      function onVis() {
        if (document.visibilityState === 'hidden') { if (mode === 'run' || mode === 'count') { mode = 'pause'; ptrs = {}; held = 0; pressQ = false; } }
        else if (mode === 'pause') { mode = 'count'; countT = 1.8; lastNow = 0; }
      }
      var countT = 0;
      document.addEventListener('visibilitychange', onVis);

      function startRun() { msPrepare(-1); runStatReset(); mode = 'run'; runT = 0; startEl.style.display = 'none'; hud.style.opacity = '1'; acc = 0; }
      function restart() { card.style.display = 'none'; newRun(); msPrepare(-1); runStatReset(); mode = 'run'; runT = 0; acc = 0; }

      /* ----- krok hry ----- */
      function tick() {
        var press = pressQ, hold = held > 0; pressQ = false;
        if (autoOn) { autoInput(); press = autoPress; hold = autoHeld; }
        var v = speedAt(b.x) * (b.zoom > 0 ? ZOOM : 1);
        var ev = step(b, press, hold, Wd, M_GAME);
        if (autoOn && autoPlan && autoPlan.t >= 0) { var at = autoPlan.k - 1 - autoPlan.t; if (at > 2 && (autoPlan.t1 < 0 || at > autoPlan.t1 + 1) && b.gr) autoPlan = null; }
        runT += DT; spinT += DT; landT += DT; happyT += DT; jumpT += DT;
        if (ev & 1) { jumpT = 0; for (var i = 0; i < 4; i++) emit(0, b.px - 0.1 + i * 0.08, b.py + 0.02, -v * 0.25 - Math.random(), 0.4 + Math.random() * 0.4, 0.45, 0.06 + Math.random() * 0.04, 0); }
        if (ev & 2) { spinT = 0; emit(8, b.x, b.y + 0.4, 0, 0, 0.35, 0.3, 0); }
        if (ev & 4) { landT = 0; landAmp = clamp(-b.py + b.y, 0, 1) > 0 ? 1 : 1; landAmp = 1; for (var j = 0; j < 6; j++) emit(0, b.x + (j - 2.5) * 0.08, b.y + 0.02, (j - 2.5) * 0.5, 0.3 + Math.random() * 0.4, 0.5, 0.06 + Math.random() * 0.05, 0); }
        if (b.gr) {
          var stride = strideOf(v), ph0 = gait;
          gait += DT * v * DUTY / stride * (b.zoom > 0 ? 1.0 : 1);
          /* prach od tlap při dopadu nohou (fáze 0 a 0.48) */
          if (Math.floor(ph0 * 2 + 0.06) !== Math.floor(gait * 2 + 0.06) && Math.random() < 0.8) emit(0, b.x - 0.1, b.y + 0.02, -v * 0.3, 0.25 + Math.random() * 0.3, 0.4, 0.04 + Math.random() * 0.04, 0);
        }
        /* louže / potok — šplouchnutí */
        if (b.gr && b.y <= 0.001) {
          for (var k = b.i0; k < Wd.ents.length; k++) {
            var e = Wd.ents[k]; if (e.x > b.x + 0.3) break;
            if (e.k === 'puddle' && b.x > e.x && b.x < e.x + e.w && Math.random() < 0.5) emit(1, b.x + 0.1, 0.02, -1 + Math.random() * 2, 1.2 + Math.random(), 0.5, 0.035, 0);
            if (e.gap && b.zoom > 0 && b.x > e.x && b.x < e.x + e.w && Math.random() < 0.6) emit(1, b.x, 0.0, -1 + Math.random() * 2, 1.5 + Math.random(), 0.5, 0.04, 0);
          }
        }
        /* zoomies */
        if (b.zoom > 0) {
          if (Math.random() < 0.5) emit(5, b.x - 0.5, b.y + 0.2 + Math.random() * 0.5, -v * 0.6, 0, 0.3, 0.4 + Math.random() * 0.4, 0);
          if (b.x >= zoomUntil && b.gr && b.y === 0) { b.zoom = 0; banner0('Zoomies konec!', 0, 0.9); }
        }
        pickups();
        var dist = Math.floor(b.x * MPU);
        if (dist >= nextMile) { banner0(nf(nextMile) + ' m!', '#4E8F6B', 1.1); nextMile += 250; for (var cq = 0; cq < 12; cq++) emit(3, b.x + 0.6, b.y + 1.2, (Math.random() - 0.5) * 2.5, 1 + Math.random() * 2, 1.1, 0.05, cq % CONF.length); }
        score = dist + bonus;
        checkMarkers();
        if (ev & 8) startFail();
        genAhead();
      }
      function pickups() {
        var I = Wd.items, bx0 = b.x - 0.3, bx1 = b.x + 0.62, by0 = b.y + 0.05, by1 = b.y + 1.02;
        for (var i = 0; i < I.length; i++) {
          var it = I[i]; if (it.taken) continue; if (it.x > bx1 + 0.4) break; if (it.x < bx0 - 0.4) continue;
          var r = it.k === 'ball' ? 0.13 : 0.2;
          if (it.x + r > bx0 && it.x - r < bx1 && it.y + r > by0 && it.y - r < by1) {
            it.taken = true; it.t = T; happyT = 0;
            if (it.k === 'ball') { balls++; bonus += 2; flyUp(it.x, it.y, '+2'); }
            else if (it.k === 'frisbee') { fris++; bonus += 10; flyUp(it.x, it.y, '+10'); hafT = 0; api.haptic(10); }
            else if (it.k === 'bone') { bones++; bonus += 5; flyUp(it.x, it.y, '+5'); startZoom(); }
            for (var q = 0; q < 7; q++) { var a = q * 0.9; emit(2, it.x, it.y, Math.cos(a) * 1.4, Math.sin(a) * 1.4 + 0.5, 0.5, 0.05, 0); }
            hudPop();
          }
        }
      }
      /* autopilot (jen ?dev, pro měření výkonu): plánovač řešiče řídí skoky; jeho čas se do práce snímku nepočítá */
      var autoOn = false, autoPlan = null, autoPress = false, autoHeld = false, autoMs = 0;
      function autoInput() {
        autoPress = false; autoHeld = false;
        if (!autoPlan && b.zoom <= 0 && (b.gr || (b.off && b.air < P.COY))) {
          var t0 = performance.now(), B = Wd.bounds, xe = B[B.length - 1];
          for (var i = 0; i < B.length; i++) if (B[i] > b.x + 0.5) { xe = B[Math.min(B.length - 1, i + 1)]; break; }
          var out = {}, r = solver.solve(b, Wd, xe, 3e6, out, M_GAME);
          autoMs += performance.now() - t0;
          if (r === 1) autoPlan = out.t < 0 ? { t: -1, wait: Math.max(1, Math.min(out.wait, 60)), k: 0 } : { t: out.t, h: out.h, t1: out.t1, h2: out.h2 || 0, k: 0 };
        }
        if (!autoPlan) return;
        var p = autoPlan;
        if (p.t < 0) { if (p.k >= p.wait - 1) autoPlan = null; }
        else { var t = p.k - p.t; autoPress = t === 0 || (p.t1 >= 0 && t === p.t1); autoHeld = (t >= 0 && t < p.h) || (p.t1 >= 0 && t >= p.t1 && t < p.t1 + p.h2); }
        p.k++;
      }
      function startZoom() {
        b.zoom = 1; var xz = b.x + ZLEN, B = Wd.bounds; zoomUntil = B[B.length - 1];
        for (var i = 0; i < B.length; i++) if (B[i] >= xz) { zoomUntil = B[i]; break; }
        banner0('Zoomies! +5 m', 0, 1.1); api.haptic(15);
      }
      function checkMarkers() {
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i]; m.x = (m.rec - bonus) / MPU;
          if (!m.passed && score > m.rec) {
            m.passed = true; m.popT = 0; celebrations++;
            for (var q = 0; q < 26; q++) emit(3, m.dx, 1.3, (Math.random() - 0.5) * 3, 1.5 + Math.random() * 2.5, 1.4, 0.05, q % CONF.length);
            if (m.who === other) { banner0('Předběhl' + (me === 'teri' ? 'a' : '') + ' jsi ' + (other === 'teri' ? 'Teri' : 'Mikiho') + '!', ui.color(other), 1.8); api.haptic(30); }
            else { banner0('Nový osobní rekord!', '#4E8F6B', 1.6); api.haptic(15); }
          }
        }
      }
      var bannerT = 0;
      function banner0(text, col, dur) {
        banner.textContent = text; banner.style.background = col || '#2B1E22'; banner.style.color = col ? '#fff' : '#FFE7A8';
        banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = 'mbPop ' + (dur || 1.4) + 's ease forwards';
      }
      var popT = 9, popOn = false;
      function hudPop() { popT = 0; }
      var hS = -1, hB = -1, hF = -1, hM = '';
      function hudUpdate(force) {
        var shown = mode === 'start' ? 0 : (mode === 'run' || mode === 'pause' || mode === 'count' ? score : finalScore);
        if (!force && shown === hS && balls === hB && fris === hF && mode === hM) return; hS = shown; hB = balls; hF = fris; hM = mode;
        distNum.textContent = nf(shown);
        ballChip.box.style.display = balls ? 'flex' : 'none'; ballChip.n.textContent = String(balls);
        frisChip.box.style.display = fris ? 'flex' : 'none'; frisChip.n.textContent = String(fris);
        ['teri', 'miki'].forEach(function (r) {
          var v = info.best[r], ch = recChips[r];
          if (v === null || v === undefined) { ch.box.style.display = 'none'; return; }
          ch.box.style.display = 'flex'; ch.t.textContent = (r === me ? 'Ty' : ui.names[r]) + ' ' + nf(v) + ' m';
          ch.box.style.opacity = (mode === 'run' && shown > v) ? '.55' : '1';
        });
      }

      /* ----- pád (nenásilný): odkutálí se, sedne, otřepe se, podívá se na tebe, vrtí ocasem ----- */
      function startFail() {
        mode = 'fail'; fail.t = 0; fail.kind = b.dead; fail.x = fail.x0 = b.x; fail.y = fail.y0 = b.y; fail.vx = speedAt(b.x); fail.shook = false; fail.puff = false;
        fail.e = b.hitE || null; fail.gap = null;
        if (fail.e) fail.e.react = 1;
        for (var i = 0; i < Wd.ents.length; i++) { var e = Wd.ents[i]; if (e.gap && b.x > e.x - 0.6 && b.x < e.x + e.w + 0.6) { fail.gap = e; break; } }
        if (fail.kind === 2 && fail.gap) {
          fail.x1 = fail.gap.x - 0.5;
          for (var q = 0; q < 16; q++) emit(1, b.x + 0.1, -0.05, (Math.random() - 0.5) * 3, 2 + Math.random() * 2.5, 0.8, 0.05, 0);
        } else {
          var xe = b.x - 0.55; for (var j = 0; j < Wd.ents.length; j++) { var g = Wd.ents[j]; if (g.gap && xe > g.x - 0.45 && xe < g.x + g.w + 0.2) xe = g.x - 0.5; } fail.x1 = xe;
          for (var k = 0; k < 6; k++) emit(2, b.x + 0.45, b.y + 0.5, Math.cos(k) * 1.2, Math.sin(k) * 1.2, 0.45, 0.05, 0);
          shake = 0.12;
        }
        api.haptic(25);
        lastStats.fps = ST.n ? 1000 / (ST.sum / ST.n) : 0; lastStats.h50 = ST.h50; lastStats.dpr = dpr; lastStats.dc = ST.n ? ST.dc / ST.n : 0;
        finalScore = score; failLine = fail.kind === 2 ? 'Žbluňk! Missi se otřepala.' : FAIL_LINES[(Math.random() * FAIL_LINES.length) | 0];
        finish();
      }
      function finish() {
        if (submitted) return; submitted = true;
        if (finalScore <= 0) { result = { skipped: true }; return; }
        submits++;
        try { resultP = api.submit(finalScore); } catch (e) { resultP = Promise.resolve({ failed: true }); }
        Promise.resolve(resultP).then(function (r) { if (gone) return; result = r || { failed: true }; info = api.info ? api.info() : info; if (mode === 'over') showCard(); hudUpdate(true); });
      }
      function failUpdate(dt) {
        fail.t += dt * 1.45; var t = fail.t;   /* rychlejší reakce: karta do ~1.2 s */
        if (fail.kind === 2 && fail.gap) {
          if (t < 0.5) { fail.x += (fail.x1 + 0.9 - fail.x) * Math.min(1, dt * 3); fail.y = -0.3 + Math.sin(t * 9) * 0.02; }
          else if (t < 0.95) { var u = (t - 0.5) / 0.45, xs = fail.gap.x + 0.3; fail.x = xs + (fail.x1 - xs) * easeIO(u); fail.y = -0.3 + 0.3 * u + Math.sin(u * Math.PI) * 0.55; }
          else { fail.x = fail.x1; fail.y = 0; if (!fail.puff) { fail.puff = true; dust(fail.x, 6); } }
        } else {
          if (t < 0.62) { var u2 = t / 0.62; fail.x = fail.x0 + (fail.x1 - fail.x0) * (1 - Math.pow(1 - u2, 2)); fail.y = fail.y0 * (1 - u2) + Math.sin(u2 * Math.PI) * 0.55; }
          else { fail.x = fail.x1; fail.y = 0; if (!fail.puff) { fail.puff = true; dust(fail.x, 7); } }
        }
        /* otřepání: srst / kapky */
        if (t > 1.0 && t < 1.55 && Math.random() < 0.7) { var a = Math.random() * 6.28; emit(fail.kind === 2 ? 1 : 4, fail.x + Math.cos(a) * 0.3, 0.5 + Math.sin(a) * 0.3, Math.cos(a) * 2.2, Math.sin(a) * 2 + 1, 0.5, fail.kind === 2 ? 0.04 : 0.035, 0); }
        if (mode === 'fail' && t > 1.75) { mode = 'over'; overT = T; showCard(); hudUpdate(true); }
      }
      function dust(x, n) { for (var i = 0; i < n; i++) emit(0, x + (i - n / 2) * 0.1, 0.03, (i - n / 2) * 0.6, 0.3 + Math.random() * 0.5, 0.6, 0.07 + Math.random() * 0.05, 0); }

      /* skrytá diagnostika: podržení čísla na výsledkové kartě 1 s → „58 fps · 3 záseky · 2x" */
      var finalEl = null, diagEl = null, diagT = 0, lastStats = { fps: 0, h50: 0, dpr: 2, dc: 0 };
      function diagText() { var n = lastStats.h50, w = n === 1 ? 'zásek' : n >= 2 && n <= 4 ? 'záseky' : 'záseků'; return Math.round(lastStats.fps) + ' fps · ' + n + ' ' + w + ' · ' + (Math.round(lastStats.dpr * 10) / 10) + 'x · ' + Math.round(lastStats.dc) + ' dc'; }
      function showDiag() { if (gone || !diagEl) return; diagEl.textContent = diagText(); diagEl.style.display = 'block'; api.haptic(8); }
      /* ----- výsledková karta ----- */
      function showCard() {
        cardT = T; card.textContent = ''; card.style.display = 'block';
        var r = result, sc = finalScore, oName = ui.names[other], oAcc = other === 'teri' ? 'Teri' : 'Mikiho';
        var top = el('div', { style: 'display:flex;align-items:center;gap:10px' }, [
          el('div', { style: 'font:600 13px Inter,system-ui,sans-serif;color:#6E595F;flex:1 1 0;min-width:0', text: failLine }),
          r && r.record ? el('div', { 'data-newrec': '', style: 'padding:5px 11px;border-radius:999px;background:#E8B23A;color:#fff;font:700 13px Inter,system-ui,sans-serif;white-space:nowrap;animation:mbPulse 1.4s ease-in-out infinite', text: 'Nový rekord!' }) : null
        ]);
        var big = el('div', { style: 'display:flex;align-items:baseline;gap:6px;margin-top:4px' }, [
          finalEl = el('div', { 'data-final': String(sc), style: 'font:600 44px/1.05 Fraunces,Georgia,serif;color:#2B1E22;-webkit-touch-callout:none', text: nf(sc) }),
          el('div', { style: 'font:600 16px Inter,system-ui,sans-serif;color:#6E595F', text: 'm' }),
          el('div', { style: 'margin-left:auto;font:500 12px/1.35 Inter,system-ui,sans-serif;color:#6E595F;text-align:right', text: (balls ? balls + '× míček' : '') + (fris ? (balls ? ' · ' : '') + fris + '× frisbee' : '') + (bones ? ((balls || fris) ? ' · ' : '') + bones + '× kost' : '') + (bonus ? '\n bonus +' + bonus + ' m' : '') })
        ]);
        big.lastChild.style.whiteSpace = 'pre-line';
        var myB = r && !r.failed && !r.skipped && r.best !== undefined && r.best !== null ? r.best : info.myBest, oB = r && r.other !== undefined && r.other !== null ? r.other : info.otherBest;
        function chip(label, val, col, bg, hi) { return el('div', { style: 'flex:1 1 0;min-width:0;padding:7px 10px;border-radius:14px;background:' + bg + ';border:1px solid ' + (hi ? col : '#EFE2DC') + ';display:flex;align-items:baseline;gap:6px' }, [el('span', { style: 'font:600 12px Inter,system-ui,sans-serif;color:' + col, text: label }), el('span', { style: 'margin-left:auto;font:600 17px Fraunces,Georgia,serif;color:#2B1E22', text: val === null || val === undefined ? '–' : nf(val) })]); }
        var chips = el('div', { style: 'display:flex;gap:8px;margin-top:10px' }, [chip('Ty', myB, ui.color(me), ui.light(me), true), chip(oName, oB, ui.color(other), '#fff', false)]);
        var msg = '';
        if (!r) msg = 'Ukládám…';
        else if (r.failed) msg = 'Výsledek se neuložil.';
        else if (r.skipped) msg = 'Missi ještě ani nezačala. Zkus to znovu!';
        else if (r.beat) msg = 'Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + oAcc + '! 👑';
        else if (oB !== null && oB !== undefined && sc < oB) msg = 'Na ' + oAcc + ' chybělo ' + nf(oB - sc) + ' m.';
        else if (r.record && r.prev === null) msg = 'První rekord — a je to tady.';
        else if (r.record) msg = 'Tvůj nový rekord!';
        else if (myB !== null && myB !== undefined) msg = 'Na tvůj rekord chybělo ' + nf(myB - sc) + ' m.';
        var msgEl = el('div', { style: 'font:500 13px/1.4 Inter,system-ui,sans-serif;color:#2B1E22;margin-top:10px', text: msg });
        var btns = el('div', { style: 'display:flex;gap:8px;margin-top:12px' });
        function btn(text, primary, fn, attr) {
          var o = { style: 'all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;min-height:48px;display:flex;align-items:center;justify-content:center;border-radius:16px;font:600 15px Inter,system-ui,sans-serif;' + (primary ? 'background:#BE4668;color:#fff' : 'background:#fff;color:#8F2F4C;border:1px solid #EFE2DC'), text: text };
          if (attr) o[attr] = ''; var bt = el('button', o);
          bt.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); bt.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
          return bt;
        }
        if (r && r.failed) btns.appendChild(btn('Uložit znovu', false, function () { msgEl.textContent = 'Ukládám…'; Promise.resolve(api.submit(finalScore)).then(function (r2) { if (gone) return; result = r2 || { failed: true }; info = api.info ? api.info() : info; showCard(); hudUpdate(true); }); }, 'data-retry'));
        btns.appendChild(btn('Běžet znovu', true, function () { if (T - overT > 0.25) restart(); }, 'data-again'));
        diagEl = el('div', { 'data-diag': '', style: 'display:none;font:500 11px Inter,system-ui,sans-serif;color:#9B868B;margin-top:2px' });
        finalEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); clearTimeout(diagT); diagT = setTimeout(showDiag, 1000); });
        finalEl.addEventListener('pointerup', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointercancel', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointerleave', function () { clearTimeout(diagT); });
        card.appendChild(top); card.appendChild(big); card.appendChild(diagEl); card.appendChild(chips); card.appendChild(msgEl); card.appendChild(btns);
        card.appendChild(el('div', { style: 'font:500 11px Inter,system-ui,sans-serif;color:#9B868B;text-align:center;margin-top:8px', text: 'nebo ťukni kamkoli' }));
      }

      /* ----- póza Missi pro tento snímek ----- */
      function blink(dt) { blinkT -= dt; if (blinkT < 0) { blinkD = 0.13; blinkT = 2.2 + Math.random() * 3.2; } if (blinkD > 0) blinkD -= dt; return blinkD > 0 ? 0 : 1; }
      function poseNow(dt, mx, my) {
        var eye = blink(dt), P = Pz;
        if (mode === 'start') {
          idleT += dt; var cyc = idleT % 7.5, tilt = 0, look = 0.9;
          if (cyc > 2.2 && cyc < 3.4) tilt = Math.sin((cyc - 2.2) / 1.2 * Math.PI);
          if (cyc > 4.6 && cyc < 6.2) look = 0.9 - 0.75 * Math.sin((cyc - 4.6) / 1.6 * Math.PI);
          poseSit(P, T, tilt, 0.7 + 0.3 * Math.sin(T * 0.7), look); P.eye = eye;
          P.earN += Math.max(0, Math.sin(T * 1.9) - 0.9) * 2; return P;
        }
        if (mode === 'fail' || mode === 'over') return poseFail(P, eye);
        var v = speedAt(b.x) * (b.zoom > 0 ? ZOOM : 1);
        var target = b.gr ? 0 : 1; airK += (target - airK) * Math.min(1, dt * (target ? 14 : 22));
        poseRun(Pr, gait % 1, v, T);
        if (airK > 0.01) { poseAir(Pa, b.vy * TS, T); lerpPose(Pr, Pa, airK, P); } else copyPose(Pr, P);
        if (spinT < 0.38) { var u = spinT / 0.38; P.rot = -6.2832 * (1 - Math.pow(1 - u, 2.2)); P.rcx = 0.02; P.rcy = 0.5; P.earN += 0.6; P.earF += 0.6; P.f1x -= 0.1; P.h1x += 0.12; P.h2x += 0.1; }
        var lk = Math.exp(-landT / 0.07) * landAmp; if (landT < 0.4) { P.sy = 1 - 0.16 * lk; P.sx = 1 + 0.1 * lk; P.earN -= 0.3 * lk; }
        if (jumpT < 0.12) { var jk = 1 - jumpT / 0.12; P.sy = 1 + 0.1 * jk; P.sx = 1 - 0.06 * jk; }
        if (happyT < 0.5) { P.happy = 1; P.tongue = 1; P.mouth = 0.75; }
        if (b.zoom > 0) { P.earN += 0.45; P.earF += 0.45; P.oy -= 0.03; P.tongue = 0.9; P.mouth = 0.7; P.tailA += 0.25; P.ha -= 0.08; }
        P.eye = Math.min(P.eye, eye);
        if (runT < 0.28) { poseSit(Ps, T, 0, 0.6, 0.9); lerpPose(Ps, P, easeIO(runT / 0.28), Pt); copyPose(Pt, P); }
        if (runT < 0.14) P.sx = 0.3 + 0.7 * easeIO(runT / 0.14);   /* otočení z čelního sedu do běhu z boku (jen šířka snímku) */
        return P;
      }
      function poseFail(P, eye) {
        var t = fail.t;
        poseSit(Ps, T, 0, 0.9, 1);
        if (fail.kind === 2) {
          if (t < 0.95) { poseAir(Pa, t < 0.5 ? 2 : 6 - 12 * (t - 0.5) / 0.45, T); copyPose(Pa, P); P.earN = -0.2; P.earF = -0.2; P.mouth = 0.3; P.tongue = 0; P.eye = t < 0.5 ? 0.6 : 1; P.turn = t < 0.5 ? 0.7 : 0.15; return P; }
        } else if (t < 0.62) {
          poseAir(Pa, 3, T); copyPose(Pa, P); var u = t / 0.62;
          P.rot = 6.2832 * easeIO(u) * 0.92; P.rcx = 0; P.rcy = 0.45; P.f1x = 0.2; P.f1y = 0.3; P.f2x = 0.15; P.f2y = 0.32; P.h1x = -0.1; P.h1y = 0.28; P.h2x = -0.15; P.h2y = 0.3; P.eye = 0; P.mouth = 0.1; P.tongue = 0;
          P.earN = 0.9; P.earF = 0.9; return P;
        }
        var t2 = t - (fail.kind === 2 ? 0.95 : 0.62);
        copyPose(Ps, P);
        /* mezikrok (stejných 0.4 s jako dřív): dopad na nohy z boku → sednutí z boku → otočení k nám (zúžení a rozšíření) → sed čelem */
        if (t2 < 0.16) { poseStand(Pst, 0); lerpPose(Pa, Pst, easeIO(t2 / 0.16), P); P.rot = 0; P.eye = 0.4; P.tongue = 0; return P; }
        if (t2 < 0.26) { var k3 = (t2 - 0.16) / 0.1; poseStand(P, easeIO(k3)); P.eye = 0.35; P.tongue = 0; return P; }
        if (t2 < 0.4) {                      /* tři čtvrtě: tělo z boku se natáčí (zkrácené), hlava už k nám (sdílená tvář, mírně natočená) */
          var k4 = easeIO((t2 - 0.26) / 0.14); poseStand(P, 1); P.sx = 1 - 0.3 * k4; P.ox = 0.06 * k4; P.turn = 0.8; P.ha = 0.05; P.tilt = 0.12 * (1 - k4);
          P.hx = -0.03 * k4; P.hy = 0.02; P.eye = 0.6; P.tongue = 0; P.mouth = 0.1; P.earN = 0.1; P.earF = 0.1; return P;
        }
        if (t2 < 0.95) {                     /* otřepání */
          var k = (t2 - 0.4) / 0.55, osc = Math.sin(k * 38) * (1 - k * 0.6);
          P.turn = 0.5 + 0.5 * osc; P.rot = osc * 0.06; P.rcy = 0.3; P.tilt = osc * 0.25; P.earN = 0.5 * osc + 0.3; P.earF = -0.5 * osc + 0.3; P.eye = 0; P.mouth = 0.2; P.tongue = 0; P.ox += osc * 0.02;
          return P;
        }
        /* podívá se na tebe, jazyk, vrtí */
        var k2 = Math.min(1, (t2 - 0.95) / 0.25); P.turn = 0.5 + 0.5 * k2; P.eye = eye; P.tailW = 1; P.tilt = Math.sin(T * 1.3) * 0.15 * k2;
        if (((T * 0.5) % 3) < 0.4) P.happy = 1;
        return P;
      }

      /* ----- kreslení ----- */
      var lastDt = 0.016, lastMode = '';
      /* ======== VYKRESLOVÁNÍ ========
         Výkon: během běhu se kreslí skoro jen drawImage. Pozadí = dlaždice (TW px) jednotlivých vrstev, předkreslené
         a posouvané (nové se dokreslí dopředu, max. 1 za snímek; při změně palety se staré obnovují postupně),
         obloha + slunce/měsíc + hvězdy = jedna bitmapa na krok palety, překážky = bitmapa pro každou překážku
         (dokreslí se dopředu, než přijedou na obrazovku), Missi = předkreslené snímky cvalu a skoku (denní sada
         a noční sada, mezi kterými se plynule přechází průhledností). Během běhu se nic z toho nepřestavuje
         naráz — žádné periodické záseky. */
      var TW = 256, rframe = 0, staleBudget = 0, sizeGen = 0, dpr0 = 0, tileBudget = 0, tileRenders = 0, tileRendersRun = 0;
      function mkLayer(fn, f, far) { return { fn: fn, f: f, far: far, res: 1, y0: 0, y1: 0, pool: [] }; }
      function drawGroundAll(V) { drawGround(V); V.foreFlat = 1; V.foreLayer = 0; drawFore(V); V.foreLayer = 1; drawFore(V); V.foreFlat = 0; }
      var LAYB = [mkLayer(drawMount, 0.02, 1), mkLayer(drawFar, 0.05, 1), mkLayer(drawMid, 0.16, 1), mkLayer(drawNear, 0.45, 0), mkLayer(drawGroundAll, 1, 0)];
      function layersLayout() {
        var all = LAYB, nk = Math.sqrt(V.bgk) * 0.92 * s;
        for (var i = 0; i < all.length; i++) {
          var L = all[i];
          L.res = L.far ? dpr * 0.62 : dpr;   /* vzdálené vrstvy jsou měkké — stačí nižší rozlišení */
          if (L.far) {
            var bk = V.bgk, hz = gy - 0.3 * s * bk;
            L.y0 = L.fn === drawMount ? hz - 0.35 * s * bk - 2.15 * 0.55 * bk * s : L.fn === drawFar ? hz - 3.7 * 0.5 * bk * s : hz + 0.55 * s * Math.sqrt(bk) - 2.15 * 0.7 * bk * s;
            L.y0 = Math.max(0, Math.floor(L.y0 - 4)); L.y1 = Math.ceil(Math.min(H, gy + s));
          }
          else if (L.fn === drawNear) { L.y0 = Math.floor(gy - 1.75 * nk - 0.1 * s); L.y1 = Math.ceil(gy + 3); }
          else { L.y0 = Math.ceil(gy); L.y1 = Math.ceil(H + 2); L.opaque = true; }
          var bk2 = V.bgk, hz2 = gy - 0.3 * s * bk2;
          L.cov = L.fn === drawMount ? hz2 - 0.15 * 0.5 * bk2 * s : L.fn === drawFar ? hz2 + 0.55 * s * Math.sqrt(bk2) - 0.1 * 0.7 * bk2 * s : L.fn === drawMid ? gy - 0.04 * s - 0.05 * nk : 1e9;
          L.covNear = L.fn === drawMid; L.covSky = hz2 - 0.35 * s * bk2 - 0.08 * 0.55 * bk2 * s;
          var n = Math.ceil(W / TW) + 3;
          while (L.pool.length < n) L.pool.push({ i: -1e9, cv: null, cx: null, step: -1, gen: -1 });
        }
      }
      function renderTile(L, t, i) {
        var hh = L.y1 - L.y0, k = L.res;
        if (!t.cv) { t.cv = document.createElement('canvas'); t.cx = t.cv.getContext('2d', L.opaque ? { alpha: false } : undefined); }
        var cw = Math.ceil(TW * k), ch = Math.ceil(hh * k);
        if (t.cv.width !== cw || t.cv.height !== ch) { t.cv.width = cw; t.cv.height = ch; }
        var tc = t.cx; tc.setTransform(1, 0, 0, 1, 0, 0); tc.clearRect(0, 0, cw, ch); tc.setTransform(k, 0, 0, k, 0, -L.y0 * k);
        var oc = V.c, oW = V.W, oX = V.camX, oY = V.camY, oG = V.gy, oZ = V.hz, oT = V.t;
        V.c = tc; V.W = TW; V.camX = i * TW / (L.f * s); V.camY = 0; V.gy = gy; V.hz = gy - 0.3 * s * V.bgk; V.t = 0;
        L.fn(V);
        V.c = oc; V.W = oW; V.camX = oX; V.camY = oY; V.gy = oG; V.hz = oZ; V.t = oT;
        t.i = i; t.step = palStep >> 1; t.gen = sizeGen; t.res = L.res; tileRenders++; if (mode === 'run') tileRendersRun++;
      }
      function getTile(L, i, i0, i1, must) {
        var P = L.pool, j, t, free = null;
        for (j = 0; j < P.length; j++) { t = P[j]; if (t.i === i && t.gen === sizeGen) break; if (!free && (t.gen !== sizeGen || t.i < i0 - 1 || t.i > i1 + 1)) free = t; }
        if (j < P.length) {
          if ((t.step !== (palStep >> 1) || t.res !== L.res) && staleBudget > 0) { staleBudget--; tileBudget--; renderTile(L, t, i); }   /* obnova po změně palety: pomalu, 1 dlaždice za 3 snímky */
          return t;
        }
        if (!must && tileBudget <= 0) return null;
        if (!must) tileBudget--;
        if (!free) { free = { i: -1e9, cv: null, cx: null, step: -1, gen: -1 }; P.push(free); }
        renderTile(L, free, i); return free;
      }
      function drawLayer(L, dy, dyNext) {
        /* kreslí se jen část dlaždice, kterou nepřekryje následující (bližší) neprůhledná vrstva — šetří plnění pixelů */
        var off = camX * L.f * s, i0 = Math.floor(off / TW), i1 = Math.floor((off + W) / TW);
        var bot = Math.min(L.y1, L.cov + dyNext - dy + 2), hh = Math.max(1, Math.ceil(bot - L.y0)), sh2 = Math.min(Math.ceil(hh * L.res), Math.ceil((L.y1 - L.y0) * L.res));
        hh = sh2 / L.res;
        for (var i = i0; i <= i1; i++) { var t = getTile(L, i, i0, i1, true), tr = t.res, sh3 = Math.min(Math.ceil(hh * tr), t.cv.height); var dx0 = Math.round((i * TW - off) * dpr), dx1 = Math.round(((i + 1) * TW - off) * dpr); c.drawImage(t.cv, 0, 0, t.cv.width, sh3, dx0 / dpr, Math.round((L.y0 + dy) * dpr) / dpr, (dx1 - dx0 + 1) / dpr, sh3 / tr); }
        getTile(L, i1 + 1, i0, i1 + 1, false);                 /* dopředu */
      }
      /* obloha (přechod, hvězdy, slunce, měsíc) — jedna bitmapa na krok palety */
      var skyRes = 1, skyCv = null, skyCx = null, skyStep = -1, skyGen = -1, cloudCv = null, cloudStep = -1, cloudGen = -1, cloudR = 0;
      function buildSky() {
        if (!skyCv) { skyCv = document.createElement('canvas'); skyCx = skyCv.getContext('2d'); }
        var k = Math.min(dpr, 1), cw = Math.ceil(W * k), ch = Math.ceil((gy + 2) * k); skyRes = k;
        if (skyCv.width !== cw || skyCv.height !== ch) { skyCv.width = cw; skyCv.height = ch; }
        var q = skyCx, pl2 = pal, hz = gy - 0.3 * s * V.bgk;
        q.setTransform(k, 0, 0, k, 0, 0);
        var g = q.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, pal.skyT); g.addColorStop(0.62, pal.skyM); g.addColorStop(1, pal.skyB);
        q.fillStyle = g; q.fillRect(0, 0, W, gy + 2);
        if (pl2.night > 0.02) { q.fillStyle = '#FFFAEB'; for (var i = 0; i < 70; i++) { q.globalAlpha = pl2.night * (0.45 + hash(i, 74) * 0.5); var r = 0.6 + hash(i, 75) * 1.3; q.fillRect(hash(i, 71) * W - r / 2, hash(i, 72) * gy * 0.8 - r / 2, r, r); } q.globalAlpha = 1; }
        var sunX = W * 0.74, sy2 = hz - pl2.sunY * (hz - H * 0.1), rr2 = Math.max(16, s * 0.36, H * 0.05);
        if (pl2.sunY > -0.25) {
          q.fillStyle = V.sunA; q.beginPath(); q.arc(sunX, sy2, rr2 * 2.1, 0, 6.2832); q.fill();
          q.fillStyle = V.sunB; q.beginPath(); q.arc(sunX, sy2, rr2 * 1.45, 0, 6.2832); q.fill();
          q.fillStyle = pal.sun; q.beginPath(); q.arc(sunX, sy2, rr2, 0, 6.2832); q.fill();
        }
        if (pl2.night > 0.25) {
          var mxp = W * 0.26, myp = H * 0.14 + (1 - pl2.night) * H * 0.2, mr = Math.max(13, s * 0.26, H * 0.035);
          q.fillStyle = '#FFF8E1'; q.globalAlpha = 0.18 * pl2.night; q.beginPath(); q.arc(mxp, myp, mr * 2, 0, 6.2832); q.fill();
          q.globalAlpha = Math.min(1, pl2.night * 1.2); q.beginPath(); q.arc(mxp, myp, mr, 0, 6.2832); q.fill(); q.globalAlpha = 1;
          q.save(); q.beginPath(); q.arc(mxp, myp, mr + 0.5, 0, 6.2832); q.clip(); q.fillStyle = g; q.beginPath(); q.arc(mxp + mr * 0.42, myp - mr * 0.18, mr * 0.86, 0, 6.2832); q.fill(); q.restore();
        }
        skyStep = palStep; skyGen = sizeGen;
      }
      function buildCloud() {
        if (!cloudCv) cloudCv = document.createElement('canvas');
        cloudR = Math.max(8, s * 0.5); var cs = cloudR, w = Math.ceil(cs * 4.2), h = Math.ceil(cs * 2.6);
        if (cloudCv.width !== w * dpr0 || cloudCv.height !== h * dpr0) { cloudCv.width = w * dpr0; cloudCv.height = h * dpr0; }
        var q = cloudCv.getContext('2d'); q.setTransform(dpr0, 0, 0, dpr0, 0, 0); q.clearRect(0, 0, w, h); q.fillStyle = pal.cloud;
        var cx = w / 2, cy = h * 0.45;
        q.beginPath(); q.arc(cx, cy, cs, 0, 6.2832); q.arc(cx + cs * 0.9, cy + cs * 0.2, cs * 0.75, 0, 6.2832); q.arc(cx - cs * 0.9, cy + cs * 0.25, cs * 0.7, 0, 6.2832); q.arc(cx + cs * 0.2, cy + cs * 0.35, cs * 0.8, 0, 6.2832); q.fill();
        cloudStep = palStep; cloudGen = sizeGen;
      }
      function drawClouds() {
        if (cloudStep !== palStep || cloudGen !== sizeGen) buildCloud();
        var w = cloudCv.width / dpr0, h = cloudCv.height / dpr0;
        c.globalAlpha = 0.85 - pal.night * 0.45;
        for (var j = 0; j < 8; j++) {
          var span = W + 6 * s, cx = ((hash(j, 81) * span - camX * s * 0.03 - T * (6 + j * 2)) % span + span) % span - 3 * s, cy = V.gy * (0.12 + hash(j, 82) * 0.45);
          var k = (0.35 + hash(j, 83) * 0.35) * Math.sqrt(V.bgk) * (j > 5 ? 0.6 : 1) * s / cloudR;
          c.drawImage(cloudCv, cx - w * k / 2, cy - h * 0.45 * k, w * k, h * k);
        }
        c.globalAlpha = 1;
      }
      /* překážky: bitmapa pro každou (kreslí se dopředu, max. 1 za snímek; viditelná bez bitmapy se dokreslí hned) */
      var entPool = [], entBudget = 0, entBuilds = 0, entBuildsRun = 0, entK = 1;
      function entBounds(e) {
        var x0 = e.x - 0.62, x1 = e.x + e.w + 0.4, y0 = -0.45, y1 = (e.k === 'plank' || e.k === 'stone' ? e.top : e.h) + 0.7;
        if (e.k === 'sheep') { x0 = e.x - 0.75; x1 = e.x + e.w + 0.65; y1 = 1.15; }
        if (e.k === 'log') y1 = e.h + 0.25;
        EB[0] = x0; EB[1] = x1; EB[2] = y0; EB[3] = y1;
      }
      var EB = [0, 0, 0, 0];
      function buildEnt(e) {
        entBounds(e);
        var sp = null; for (var i = 0; i < entPool.length; i++) if (!entPool[i].e) { sp = entPool[i]; break; }
        if (!sp) { sp = { e: null, cv: document.createElement('canvas'), gen: -1, x0: 0, y1: 0, w: 0, h: 0 }; entPool.push(sp); }
        var w = EB[1] - EB[0], h = EB[3] - EB[2], cw = Math.ceil(w * entK), ch = Math.ceil(h * entK);
        if (sp.cv.width < cw || sp.cv.height < ch) { sp.cv.width = Math.max(sp.cv.width, cw); sp.cv.height = Math.max(sp.cv.height, ch); }
        var q = sp.cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, sp.cv.width, sp.cv.height);
        q.setTransform(entK, 0, 0, -entK, -EB[0] * entK, EB[3] * entK); q.lineJoin = 'round'; q.lineCap = 'round';
        drawEnt(q, e, V, (e.seed % 7) * 0.9);
        sp.k = entK; sp.e = e; sp.gen = sizeGen; sp.x0 = EB[0]; sp.y1 = EB[3]; sp.w = w; sp.h = h; sp.cw = cw; sp.ch = ch; e.spr = sp;
        entBuilds++; if (mode === 'run') entBuildsRun++;
      }
      function releaseEnts(xmin) {
        for (var i = 0; i < entPool.length; i++) { var sp = entPool[i]; if (sp.e && (sp.e.x + sp.e.w < xmin || sp.gen !== sizeGen || Wd.ents.indexOf(sp.e) < 0 && sp.e.x < xmin + 40)) { sp.e.spr = null; sp.e = null; } }
      }
      function drawEntSpr(e, gyS) {
        var sp = e.spr; c.drawImage(sp.cv, 0, 0, sp.cw, sp.ch, Math.round((sp.x0 - camX) * s * dpr) / dpr, Math.round((gyS - sp.y1 * s) * dpr) / dpr, sp.cw / sp.k * s, sp.ch / sp.k * s);
      }
      /* sbírací předměty a drobné bitmapy (míček, frisbee, kost, stín, tečka) — krok palety */
      var itemSpr = { ball: null, frisbee: null, bone: null }, itemStep = -1, itemGen = -1, shadowCv = null, dotCv = [null, null, null], dotStep = -1;
      function buildItems() {
        var k = entK, defs = [['ball', 0.16], ['frisbee', 0.26], ['bone', 0.34]];
        for (var i = 0; i < 3; i++) {
          var key = defs[i][0], r = defs[i][1], cv = itemSpr[key] || document.createElement('canvas'), n = Math.ceil(r * 2 * k);
          if (cv.width !== n) { cv.width = n; cv.height = n; }
          var q = cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, n); q.setTransform(k, 0, 0, -k, r * k, r * k);
          ITEM.k = key; ITEM.x = 0; ITEM.y = 0; drawItem(q, ITEM, V, 0.25); itemSpr[key] = cv; cv.r = r;
        }
        for (var d = 0; d < 3; d++) {
          var dc = dotCv[d] || document.createElement('canvas'); dc.width = 16; dc.height = 16;
          var dq = dc.getContext('2d'); dq.fillStyle = d === 0 ? pal.pathD : d === 1 ? pal.waterL : MC.merleL; dq.beginPath(); dq.arc(8, 8, 7.5, 0, 6.2832); dq.fill(); dotCv[d] = dc;
        }
        itemStep = palStep; itemGen = sizeGen;
      }
      var ITEM = { k: 'ball', x: 0, y: 0, t: 0, taken: false };
      function buildShadow() {
        shadowCv = document.createElement('canvas'); shadowCv.width = 64; shadowCv.height = 16;
        var q = shadowCv.getContext('2d'), g = q.createRadialGradient(32, 8, 2, 32, 8, 32); g.addColorStop(0, 'rgba(43,30,34,1)'); g.addColorStop(0.6, 'rgba(43,30,34,0.75)'); g.addColorStop(1, 'rgba(43,30,34,0)');
        q.setTransform(1, 0, 0, 0.25, 0, 6); q.fillStyle = g; q.fillRect(0, -24, 64, 64);
      }
      /* Missi: předkreslené snímky (RN fází cvalu + AN póz ve vzduchu), denní sada + noční sada v poloviční velikosti */
      /* sady: cval RN, klus TN, vzduch AN, přikrčení, doskok; pak „šťastná" varianta (oči ^^, jazyk) cvalu a vzduchu */
      var RN = 22, TN = 12, AN = 10, J0 = RN + TN, JC = J0 + AN, JL = JC + 1, HB = JL + 1, NSP = HB + RN + AN, SX0 = 1.25, SY0 = 1.8, SW = 2.4, SH = 2.05;
      var MSP = [], MSN = [], msGen = -1, msBuildsRun = 0, msBuilds = 0, liveRun = 0, sprPose = new Pose(), MCday = {}, MCnight = {}, msK = 1;
      for (var mi = 0; mi < NSP; mi++) { MSP.push({ cv: null, gen: -1 }); MSN.push({ cv: null, gen: -1 }); }
      function airVy(j) { return 8.6 - j * (21.6 / (AN - 1)); }   /* vy·TS od +8.6 (odraz) po −13 (pád) */
      function msPose(j) {
        var happy = j >= HB; if (happy) j = j - HB < RN ? j - HB : J0 + (j - HB - RN);
        if (j < RN) poseRun(sprPose, j / RN, 0, 0); else if (j < J0) poseTrot(sprPose, (j - RN) / TN, 0); else if (j < JC) poseAir(sprPose, airVy(j - J0), 0);
        else if (j === JC) poseCrouch(sprPose, 0); else poseLand(sprPose, 0);
        if (happy) { sprPose.happy = 1; sprPose.tongue = 1; sprPose.mouth = 0.75; }
      }
      function buildMs(j, night) {
        var f = night ? MSN[j] : MSP[j], k = night ? msK * 0.55 : msK;
        if (!f.cv) f.cv = document.createElement('canvas');
        var w = Math.ceil(SW * k), h = Math.ceil(SH * k);
        if (f.cv.width !== w || f.cv.height !== h) { f.cv.width = w; f.cv.height = h; }
        var q = f.cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h); q.setTransform(k, 0, 0, -k, SX0 * k, SY0 * k);
        msPose(j); drawMissi(q, sprPose, night ? MCnight : MCday, 0);
        f.gen = msGen; msBuilds++; if (mode === 'run') msBuildsRun++;
      }
      function msPrepare(maxN) {      /* dostaví chybějící snímky; maxN < 0 = všechny */
        var n = 0;
        for (var j = 0; j < NSP; j++) {
          if (MSP[j].gen !== msGen) { buildMs(j, false); if (++n === maxN) return false; }
          if (MSN[j].gen !== msGen) { buildMs(j, true); if (++n === maxN) return false; }
        }
        return true;
      }
      function msPrepareT(ms) { var t0 = performance.now(); while (performance.now() - t0 < ms) { if (msPrepare(1)) return; } }
      function msBlit(f, k, x, y, w, h, rot, rcx, rcy) {
        if (rot) { c.save(); c.translate(rcx, rcy); c.rotate(rot); c.translate(-rcx, -rcy); c.drawImage(f.cv, x, y, w, h); c.restore(); }
        else c.drawImage(f.cv, x, y, w, h);
      }
      function drawMissiSpr(P, mx, my, gyS) {
        var j, hap = happyT < 0.5 || blinkD > 0;
        if (airK > 0.5) {
          if (jumpT < 0.06 && b.jmp === 1) { j = JC; hap = false; }
          else { j = J0 + Math.max(0, Math.min(AN - 1, Math.round((8.6 - b.vy * TS) / (21.6 / (AN - 1))))); if (hap) j = HB + RN + (j - J0); }
        } else if (landT < 0.09) { j = JL; }
        else if (runT < 0.75) j = RN + Math.floor((gait % 1) * TN) % TN;
        else { j = Math.floor((gait % 1) * RN) % RN; if (hap) j += HB; }
        var fd = MSP[j], fn = MSN[j];
        if (fd.gen !== msGen) { buildMs(j, false); }
        if (fn.gen !== msGen) { buildMs(j, true); }
        var sx = P.sx, sy = P.sy, w = SW * sx * s, h = SH * sy * s, X = Math.round((mx - SX0 * sx - camX) * s * dpr) / dpr, Y = Math.round((gyS - (my + SY0 * sy) * s) * dpr) / dpr;
        var rot = -P.rot, rcx = (mx + P.rcx - camX) * s, rcy = gyS - (my + P.rcy) * s;
        msBlit(fd, msK, X, Y, w, h, rot, rcx, rcy);
        var nw = Math.min(1, pal.amt / 0.42);
        if (nw > 0.03) { c.globalAlpha = nw; msBlit(fn, msK, X, Y, w, h, rot, rcx, rcy); c.globalAlpha = 1; }
      }
      function prepColors() {
        tintSet(MB, [255, 255, 255], 0, MCday); MCday.line = '#3E2C26';
        var np = {}; palAt(0.75, np); tintSet(MB, np._amb, np.amt * 0.7, MCnight);
        var dim = 1 - np.night * 0.35; MCnight.line = 'rgb(' + Math.round(62 * dim) + ',' + Math.round(44 * dim) + ',' + Math.round(38 * dim) + ')';
      }
      prepColors();

      function render(alpha) {
        if (!W || !Wd) return;
        var dist = mode === 'start' ? 0 : b.x * MPU;
        updatePal(mode === 'fail' || mode === 'over' ? fail.x0 * MPU : dist);
        var mx, my;
        if (mode === 'fail' || mode === 'over') { mx = fail.x; my = fail.y; }
        else if (mode === 'start') { mx = 0; my = 0; }
        else { mx = b.px + (b.x - b.px) * alpha; my = b.py + (b.y - b.py) * alpha; }
        var camT = mx - missiSX / s; camX = mode === 'fail' || mode === 'over' ? camX + (camT - camX) * Math.min(1, lastDt * 3) : camT;
        var cyT = Math.max(0, my + 1.25 - viewAbove + 0.2); camY += (cyT - camY) * Math.min(1, lastDt * 6);
        var sh = shake > 0 ? Math.sin(T * 90) * shake * s * 0.25 : 0;
        V.W = W; V.H = H; V.s = s; V.camX = camX; V.camY = camY; V.t = T; V.gy = gy + camY * s; V.hz = gy - 0.3 * s * V.bgk + camY * s * 0.4;
        var gyS = gy + camY * s + sh, live = mode !== 'run' && mode !== 'count' && mode !== 'pause';
        tileBudget = 1; entBudget = 1; staleBudget = (++rframe % 3 === 0) ? 1 : 0;
        if (skyStep !== palStep || skyGen !== sizeGen || skyRes !== Math.min(dpr, 1)) { buildSky(); tileBudget = 0; entBudget = 0; staleBudget = 0; }   /* drahé kroky nerozkládat do jednoho snímku */
        if (!itemSpr.ball || itemGen !== sizeGen) buildItems(); else if (itemStep !== palStep && tileBudget > 0) { buildItems(); tileBudget = 0; }
        if (mode === 'start' || mode === 'over') msPrepareT(5);
        var dyF0 = camY * s * 0.4;
        c.setTransform(dpr, 0, 0, dpr, 0, sh * dpr);
        { var skyB = Math.min(gy + 2, LAYB[0].covSky + dyF0 + 2), skH = Math.ceil(skyB * skyRes); c.drawImage(skyCv, 0, 0, skyCv.width, Math.min(skH, skyCv.height), 0, 0, W, Math.min(skH, skyCv.height) / skyRes); drawClouds(); }
        var dyF = camY * s * 0.4, dyN = camY * s;
        drawLayer(LAYB[0], dyF, dyF); drawLayer(LAYB[1], dyF, dyF); drawLayer(LAYB[2], dyF, dyN); drawLayer(LAYB[3], dyN, dyN); drawLayer(LAYB[4], dyN, dyN);
        /* svět */
        var x0 = camX - 1.5, x1 = camX + W / s + 1.5, E = Wd.ents, i, e, bottom = -(H - V.gy) / s - 0.2, k = s * dpr;
        releaseEnts(camX - 2);
        for (i = b.i0 > 4 ? b.i0 - 4 : 0; i < E.length; i++) {
          e = E[i]; if (e.x > x1 + 8) break; if (e.x + e.w < x0 || e.gap || e.spr) continue;
          if (e.x < x1) buildEnt(e); else if (entBudget > 0) { entBudget--; buildEnt(e); }
        }
        c.setTransform(k, 0, 0, -k, -camX * k, gyS * dpr);
        for (i = 0; i < E.length; i++) { e = E[i]; if (e.x > x1) break; if (e.x + e.w < x0) continue; if (e.gap) drawStream(c, e, V, T, bottom); }
        drawMarkers(x0, x1);
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        for (i = 0; i < E.length; i++) {
          e = E[i]; if (e.x > x1) break; if (e.x + e.w < x0 || e.gap) continue;
          if (live && e.react > 0) { c.setTransform(k, 0, 0, -k, -camX * k, gyS * dpr); drawEnt(c, e, V, T); drawReact(e); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
          else drawEntSpr(e, gyS);
        }
        var I = Wd.items;
        for (i = 0; i < I.length; i++) {
          var it = I[i]; if (it.x > x1) break; if (it.x < x0) continue;
          var cv = itemSpr[it.k], r = cv.r, sc = 1, a = 1, yy = it.y + (it.k === 'ball' ? Math.sin(T * 3 + it.x) * 0.03 : it.k === 'frisbee' ? Math.sin(T * 2.2 + it.x) * 0.06 : Math.sin(T * 2.6) * 0.05);
          if (it.taken) { a = (T - it.t) / 0.35; if (a >= 1) continue; sc = 1 + a; yy = it.y + a * 0.4; a = 1 - a; }
          if (a < 1) c.globalAlpha = a;
          c.drawImage(cv, (it.x - r * sc - camX) * s, gyS - (yy + r * sc) * s, 2 * r * sc * s, 2 * r * sc * s);
          if (a < 1) c.globalAlpha = 1;
        }
        /* stín + Missi */
        var P = poseNow(lastDt, mx, my), fy = mode === 'run' || mode === 'pause' || mode === 'count' ? floorUnder(mx, my) : (fail.kind === 2 && fail.t < 0.95 ? -0.12 : 0);
        if (fy > -1) { var hgt = Math.max(0, my - fy), sa = Math.max(0, 0.22 - hgt * 0.08), sw2 = 0.95 - Math.min(0.45, hgt * 0.18); c.globalAlpha = sa; c.drawImage(shadowCv, (mx + 0.02 - sw2 / 2 - camX) * s, gyS - (fy + 0.06) * s, sw2 * s, 0.12 * s); c.globalAlpha = 1; }
        if (pal.night > 0.1) { c.globalAlpha = pal.night * 0.5; c.drawImage(glowCv, (mx - 1.0 - camX) * s, gyS - (my + 1.35) * s, 2.1 * s, 1.6 * s); c.globalAlpha = 1; }
        if (b.zoom > 0 && mode === 'run') { c.globalAlpha = 0.55; c.drawImage(glowCv, (mx - 1.6 - camX) * s, gyS - (my + 0.9) * s, 1.6 * s, 0.8 * s); c.globalAlpha = 1; }
        if (!live) drawMissiSpr(P, mx, my, gyS);
        else { c.setTransform(k, 0, 0, -k, -camX * k, gyS * dpr); c.translate(mx, my); drawMissi(c, P, MC, T); if (mode === 'run') liveRun++; }
        c.setTransform(k, 0, 0, -k, -camX * k, gyS * dpr);
        if (mode === 'fail' || mode === 'over') { if (fail.kind === 2 && fail.gap && fail.t < 0.6) { c.fillStyle = pal.water; c.globalAlpha = 0.88; c.fillRect(fail.gap.x - 0.02, -0.1, fail.gap.w + 0.04, -0.6); c.globalAlpha = 1; } }
        else if (my < -0.02) { for (i = 0; i < E.length; i++) { e = E[i]; if (e.gap && mx > e.x - 0.3 && mx < e.x + e.w + 0.3) { c.fillStyle = pal.water; c.globalAlpha = 0.88; c.fillRect(e.x - 0.02, -0.1, e.w + 0.04, -0.9); c.globalAlpha = 1; } } }
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawParticles(gyS);
        /* popředí (obrazovka) */
        c.setTransform(dpr, 0, 0, dpr, 0, sh * dpr);
        drawAmbient();
        drawMarkerLabels();
        drawFlyUps(mx, my);
        if (stageW > W) { if (sideStep !== palStep) drawSide(); c.setTransform(dpr, 0, 0, dpr, 0, 0); c.fillStyle = fogG; c.fillRect(0, 0, 90, H); }
      }
      /* statický boční panel (široké plochy): obloha, pásy kopců a louka v barvách aktuální palety + mlžný přechod */
      function drawSide() {
        sideStep = palStep;
        var sw = stageW - W + 1, k = 1, q = sideCv.getContext('2d');
        if (sideCv.width !== Math.ceil(sw * k) || sideCv.height !== Math.ceil(H * k)) { sideCv.width = Math.ceil(sw * k); sideCv.height = Math.ceil(H * k); }
        q.setTransform(k, 0, 0, k, 0, 0);
        var g = q.createLinearGradient(0, 0, 0, gy); g.addColorStop(0, pal.skyT); g.addColorStop(0.62, pal.skyM); g.addColorStop(1, pal.skyB); q.fillStyle = g; q.fillRect(0, 0, sw, gy + 1);
        function band(col, y0, amp, ph) { q.fillStyle = col; q.beginPath(); q.moveTo(0, H); for (var x = 0; x <= sw + 8; x += 8) q.lineTo(x, y0 - amp * (0.5 + 0.5 * Math.sin(x / sw * 4 + ph))); q.lineTo(sw, H); q.closePath(); q.fill(); }
        var hz = gy - 0.3 * s * V.bgk;
        band(V.mount, hz - 0.7 * s, 0.4 * s, 1); band(pal.far, hz - 0.3 * s, 0.3 * s, 2.3); band(pal.mid, hz + 0.25 * s, 0.25 * s, 0.7); band(pal.near, gy - 0.12 * s, 0.08 * s, 4);
        q.fillStyle = pal.path; q.fillRect(0, gy, sw, 0.16 * s); var mg = q.createLinearGradient(0, gy, 0, H); mg.addColorStop(0, pal.grass); mg.addColorStop(1, pal.grassD); q.fillStyle = mg; q.fillRect(0, gy + 0.16 * s, sw, H);
        q.fillStyle = 'rgba(255,255,255,0.5)'; q.fillRect(0, 0, sw, H);
        var fg = q.createLinearGradient(sw - 40, 0, sw, 0); fg.addColorStop(0, 'rgba(255,255,255,0)'); fg.addColorStop(1, 'rgba(255,255,255,0.25)'); q.fillStyle = fg; q.fillRect(sw - 40, 0, 40, H);
        fogG = c.createLinearGradient(0, 0, 90, 0); fogG.addColorStop(0, 'rgba(255,255,255,0.62)'); fogG.addColorStop(1, 'rgba(255,255,255,0)');
      }
      /* odlétající „+2" u sebraných věcí a „haf!" bublina (pevný pool) */
      var FU = [], hafT = 9, nextMile = 250;
      for (var fi = 0; fi < 8; fi++) FU.push({ x: 0, y: 0, t: 9, txt: '' });
      function flyUp(x, y, txt) { var o = FU[0]; for (var i = 1; i < FU.length; i++) if (FU[i].t > o.t) o = FU[i]; o.x = x; o.y = y; o.t = 0; o.txt = txt; }
      function drawFlyUps(mx, my) {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        for (var i = 0; i < FU.length; i++) {
          var o = FU[i]; if (o.t > 0.8) continue; o.t += lastDt;
          var X = (o.x - camX) * s, Y = V.gy - (o.y + 0.3 + o.t * 0.9) * s;
          c.globalAlpha = Math.min(1, (0.8 - o.t) * 3); c.font = FU_FONT; c.lineWidth = 3; c.strokeStyle = '#FFFFFF'; c.strokeText(o.txt, X, Y); c.fillStyle = '#8F2F4C'; c.fillText(o.txt, X, Y);
        }
        hafT += lastDt;
        if (hafT < 0.75 && mode === 'run') {
          var hx = (mx + 0.75 - camX) * s, hy = V.gy - (my + 1.45 + hafT * 0.25) * s, sc2 = hafT < 0.12 ? hafT / 0.12 : 1;
          c.globalAlpha = Math.min(1, (0.75 - hafT) * 4); c.fillStyle = '#fff'; rr(hx - 22 * sc2, hy - 13 * sc2, 44 * sc2, 26 * sc2, 13 * sc2); c.fill();
          c.beginPath(); c.moveTo(hx - 12, hy + 10); c.lineTo(hx - 18, hy + 19); c.lineTo(hx - 4, hy + 11); c.fill();
          c.fillStyle = '#2B1E22'; c.font = FU_FONT; c.fillText('haf!', hx, hy + 1);
        }
        c.globalAlpha = 1;
      }
      var FU_FONT = '700 15px Inter,system-ui,sans-serif';
      var sl0 = [0, 0, 0, 0];
      var tmpB = new Body();
      function floorUnder(x, y) { tmpB.x = x; tmpB.y = y + 0.01; tmpB.i0 = b.i0 > 3 ? b.i0 - 3 : 0; var f = floorBelow(Wd, tmpB, M_GAME); return f; }
      function drawReact(e) {
        var t = (T - (e.reactT || (e.reactT = T)));
        if (e.k !== 'sheep' && e.k !== 'cat' && e.k !== 'hog') return;
        var txt = e.k === 'sheep' ? 'bée!' : e.k === 'cat' ? '?!' : '…';
        var a = Math.min(1, t * 4) * (t > 2.5 ? Math.max(0, 1 - (t - 2.5) * 2) : 1); if (a <= 0) return;
        bubbles.push(e.x + e.w * 0.3, e.h + 0.35 + Math.min(0.15, t * 0.3), a, txt);
      }
      var bubbles = [];
      function drawMarkers(x0, x1) {
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i]; m.dx += (m.x - m.dx) * Math.min(1, lastDt * 5); var x = m.dx;
          if (x < x0 - 1 || x > x1 + 1) continue;
          var col = ui.color(m.who), wave = Math.sin(T * 5 + i) * 0.04, pop = m.popT < 0.6 ? 1 + Math.sin(m.popT / 0.6 * Math.PI) * 0.35 : 1;
          c.fillStyle = O.woodD; c.fillRect(x - 0.025, 0, 0.05, 1.45);
          c.save(); c.translate(x + 0.025, 1.42); c.scale(pop, pop);
          c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(0.25, -0.05 + wave, 0.5, -0.12 + wave * 2); c.quadraticCurveTo(0.25, -0.2 - wave, 0, -0.3); c.closePath();
          c.fillStyle = col; c.fill(); c.restore();
          c.beginPath(); c.arc(x, 1.47, 0.035, 0, 6.2832); c.fillStyle = '#E8B23A'; c.fill();
          /* čára přes cestu */
          c.fillStyle = col; c.globalAlpha = 0.55; c.fillRect(x - 0.02, -0.16, 0.04, 0.16); c.globalAlpha = 1;
          m.popT += lastDt;
        }
      }
      function drawMarkerLabels() {
        c.font = labFont; c.textBaseline = 'middle';
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i], X = (m.dx - camX) * s, Y = V.gy - 1.75 * s;
          if (X < -60 || X > W + 60) continue;
          if (m.txtRec !== m.rec || m.font !== labFont) { m.txt = (m.who === me ? 'Ty' : ui.names[m.who]) + ': ' + nf(m.rec) + ' m'; m.tw = c.measureText(m.txt).width; m.txtRec = m.rec; m.font = labFont; }
          var txt = m.txt, tw = m.tw;
          c.fillStyle = 'rgba(255,255,255,.9)'; rr(X - tw / 2 - 8, Y - 11, tw + 16, 22, 11); c.fill();
          c.fillStyle = ui.color(m.who); c.textAlign = 'center'; c.fillText(txt, X, Y + 0.5);
        }
        /* bubliny zvířátek */
        for (var j = 0; j < bubbles.length; j += 4) {
          var bx = (bubbles[j] - camX) * s, by = V.gy - bubbles[j + 1] * s, al = bubbles[j + 2], t2 = bubbles[j + 3], w2 = c.measureText(t2).width;
          c.globalAlpha = al; c.fillStyle = '#fff'; rr(bx - w2 / 2 - 7, by - 11, w2 + 14, 22, 11); c.fill(); c.fillStyle = '#2B1E22'; c.textAlign = 'center'; c.fillText(t2, bx, by + 0.5); c.globalAlpha = 1;
        }
        bubbles.length = 0;
      }
      function rr(x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
      function drawZoomTrail(mx, my) {
        c.fillStyle = 'rgba(255,231,168,0.35)';
        for (var i = 1; i <= 4; i++) { c.beginPath(); ell(c, mx - i * 0.28, my + 0.48, 0.4 - i * 0.05, 0.2 - i * 0.03, 0); c.fill(); }
      }
      function drawParticles(gyS) {
        for (var i = 0; i < PN; i++) {
          if (pl[i] <= 0) continue;
          var a = pl[i] / pm[i], k = pk[i], X = (px[i] - camX) * s, Y = gyS - py[i] * s, r = psz[i] * s;
          if (k === 0) { c.globalAlpha = a * 0.7; r *= 1.6 - a * 0.6; c.drawImage(dotCv[0], X - r, Y - r, 2 * r, 2 * r); }
          else if (k === 1) { c.globalAlpha = Math.min(1, a * 1.5); c.drawImage(dotCv[1], X - r, Y - r, 2 * r, 2 * r); }
          else if (k === 4) { c.globalAlpha = a; c.drawImage(dotCv[2], X - r, Y - r * 0.5, 2 * r, r); }
          else if (k === 2) { c.globalAlpha = a; c.fillStyle = '#FFE7A8'; c.fillRect(X - r, Y - r * 0.25, 2 * r, r * 0.5); c.fillRect(X - r * 0.25, Y - r, r * 0.5, 2 * r); }
          else if (k === 3) { c.globalAlpha = Math.min(1, a * 2); c.fillStyle = CONF[pc[i]]; var fw = 0.06 * s * (0.3 + 0.7 * Math.abs(Math.cos(prot[i]))); c.fillRect(X - fw / 2, Y - 0.045 * s, fw, 0.09 * s); }
          else if (k === 5) { c.globalAlpha = a * 0.7; c.fillStyle = '#FFFFFF'; c.fillRect(X - r, Y - 1, r, 2); }
          else if (k === 8) { c.globalAlpha = a * 0.8; c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.03 * s; c.beginPath(); c.arc(X, Y, r * (1.8 - a), 0, 6.2832); c.stroke(); }
        }
        c.globalAlpha = 1;
      }
      function updParticles(dt) {
        for (var i = 0; i < PN; i++) {
          if (pl[i] <= 0) continue; pl[i] -= dt; var k = pk[i];
          px[i] += pvx[i] * dt; py[i] += pvy[i] * dt; prot[i] += dt * 6;
          if (k === 1 || k === 3 || k === 4) pvy[i] -= (k === 3 ? 4 : 9) * dt;
          if (k === 0) { pvx[i] *= 1 - dt * 3; pvy[i] *= 1 - dt * 2; }
          if (k === 3) { pvx[i] *= 1 - dt * 1.5; if (pvy[i] < -1.2) pvy[i] = -1.2; }
        }
      }
      /* motýli, ptáci, listí, světlušky (obrazovkové souřadnice) */
      function drawAmbient() {
        var i, night = pal.night;
        if (night < 0.5) {
          for (i = 0; i < bfly.length; i++) {
            var bf = bfly[i], X = (bf.x - camX) * s, Y = V.gy - bf.y * s, fl = Math.abs(Math.sin(T * 14 + bf.p)), sz = s * 0.07;
            if (X < -20 || X > W + 20) continue;
            c.fillStyle = bf.c ? '#F2C744' : '#F4F0FF'; c.globalAlpha = 1 - night * 2;
            c.beginPath(); c.ellipse(X - sz * 0.5 * fl, Y, sz * fl, sz * 0.7, -0.3, 0, 6.2832); c.ellipse(X + sz * 0.5 * fl, Y, sz * fl, sz * 0.7, 0.3, 0, 6.2832); c.fill();
            c.fillStyle = '#3A2A26'; c.fillRect(X - 0.8, Y - sz * 0.5, 1.6, sz);
          }
          if (birds.t >= 0) {
            c.strokeStyle = pal.farD; c.lineWidth = 1.5; c.globalAlpha = 1;
            for (i = 0; i < birds.n; i++) { var bx = birds.x + i * 18 + (i % 2) * 6, by = birds.y + (i % 2) * 8 + i * 3, w = 6 + (i % 3), fl2 = Math.sin(T * 9 + i) * 3; c.beginPath(); c.moveTo(bx - w, by - fl2); c.quadraticCurveTo(bx - w * 0.4, by - 2, bx, by); c.quadraticCurveTo(bx + w * 0.4, by - 2, bx + w, by - fl2); c.stroke(); }
          }
        } else {
          for (i = 0; i < 9; i++) {
            var fx = ((hash(i, 91) * W * 1.3 - camX * s * 0.9 - T * 8) % (W * 1.3) + W * 1.3) % (W * 1.3) - W * 0.15, fy = V.gy - (0.3 + hash(i, 92) * 1.4 + Math.sin(T * 1.3 + i) * 0.15) * s, ga = (0.5 + 0.5 * Math.sin(T * 3 + i * 2)) * night;
            c.globalAlpha = ga * 0.35; c.fillStyle = '#E8F59A'; c.beginPath(); c.arc(fx, fy, 6, 0, 6.2832); c.fill(); c.globalAlpha = ga; c.beginPath(); c.arc(fx, fy, 1.8, 0, 6.2832); c.fill();
          }
        }
        /* listí v podvečer */
        if (pal.cyc > 0.3 && pal.cyc < 0.62) {
          for (i = 0; i < 6; i++) {
            var lu = ((T * (0.08 + hash(i, 95) * 0.06) + hash(i, 96)) % 1), lx = ((hash(i, 97) * W * 1.4 - camX * s * 0.6 + Math.sin(T + i) * 20) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2, ly = lu * (V.gy + 0.2 * s);
            c.globalAlpha = Math.min(1, (1 - lu) * 3) * 0.9; c.fillStyle = i % 3 === 0 ? O.leaf : i % 3 === 1 ? O.leaf2 : O.leaf3;
            c.save(); c.translate(lx, ly); c.rotate(Math.sin(T * 3 + i) * 1.2); c.beginPath(); c.ellipse(0, 0, s * 0.05, s * 0.025, 0, 0, 6.2832); c.fill(); c.restore();
          }
        }
        c.globalAlpha = 1;
      }
      function ambient(dt) {
        for (var i = 0; i < bfly.length; i++) {
          var bf = bfly[i]; bf.x += (0.5 + Math.sin(T * 0.7 + i) * 0.6) * dt; bf.y += Math.sin(T * 2.3 + bf.p) * dt * 0.5; bf.y = clamp(bf.y, 0.25, 1.6);
          if ((bf.x - camX) * s < -30) { bf.x = camX + W / s + 1 + Math.random() * 6; bf.y = 0.4 + Math.random(); bf.c = Math.random() < 0.5 ? 1 : 0; }
        }
        if (birds.t < 0) { if (Math.random() < dt * 0.06) { birds.t = 0; birds.x = W + 30; birds.y = V.gy * (0.15 + Math.random() * 0.3); birds.n = 3 + (Math.random() * 3 | 0); } }
        else { birds.t += dt; birds.x -= dt * (40 + s * 0.5); if (birds.x < -120) birds.t = -1; }
      }

      /* ----- smyčka ----- */
      function advance(dt) {
        T += dt; lastDt = dt;
        if (mode === 'run') {
          acc += dt; var n = 0;
          while (acc >= DT - 1e-9 && n < 6 && mode === 'run') { tick(); acc -= DT; n++; }
          if (acc > DT * 2) acc = DT * 0.5;   /* po dlouhém snímku nedoháníme dávkou kroků — jen zahodíme zbytek */
        } else if (mode === 'fail' || mode === 'over') failUpdate(dt);
        else if (mode === 'count') { countT -= dt; countEl.style.display = 'block'; countEl.textContent = String(Math.max(1, Math.ceil(countT / 0.6))); if (countT <= 0) { mode = 'run'; acc = 0; countEl.style.display = 'none'; } }
        if (mode !== 'count' && mode !== lastMode) { countEl.style.display = mode === 'pause' ? 'block' : 'none'; if (mode === 'pause') countEl.textContent = '❚❚'; }
        lastMode = mode;
        if (shake > 0) shake = Math.max(0, shake - dt * 0.6);
        popT += dt; if (popT < 0.18) { distEl.style.transform = 'scale(' + (1 + Math.sin(popT / 0.18 * Math.PI) * 0.08).toFixed(3) + ')'; popOn = true; } else if (popOn) { distEl.style.transform = ''; popOn = false; }
        updParticles(dt); ambient(dt);
        hudUpdate(false);
      }
      function frame(now) {
        raf = 0; if (gone) return;
        raf = requestAnimationFrame(frame);
        if (!W && !layout()) return;
        var dt = lastNow ? (now - lastNow) / 1000 : 0.016, rawDt = dt; lastNow = now;
        frameMs[frameN % 900] = dt * 1000; frameN++;
        if (dt > 0.1) dt = 0.1; if (dt < 0) dt = 0;
        var w0 = performance.now(); dcCount = 0;
        if (!manual) advance(dt * timeScale);
        render(mode === 'run' ? acc / DT : 1);
        var wk = performance.now() - w0 - autoMs; autoMs = 0; dcFrame = dcCount;
        if (DEV && wk > 5 && mode === 'run') { (window.__slow = window.__slow || []).push([+wk.toFixed(1), tileRenders - sl0[0], entBuilds - sl0[1], msBuilds - sl0[2], palStep !== sl0[3] ? 1 : 0, Math.round(b.x * MPU), dcCount]); }
        sl0[0] = tileRenders; sl0[1] = entBuilds; sl0[2] = msBuilds; sl0[3] = palStep;
        if (mode === 'run' && !manual) { runStat(rawDt * 1000, wk); adapt(rawDt * 1000, wk); }
        workMs[(frameN - 1) % 900] = wk;
      }

      /* statistiky běhu (pro diagnostiku na výsledkové kartě a testy) */
      var dcFrame = 0, ST = { dc: 0, n: 0, sum: 0, h25: 0, h50: 0, max: 0, wsum: 0, wmax: 0 }, STH = new Float32Array(4000), STW = new Float32Array(4000);
      function runStatReset() { ST.dc = 0; ST.n = 0; ST.sum = 0; ST.h25 = 0; ST.h50 = 0; ST.max = 0; ST.wsum = 0; ST.wmax = 0; liveRun = 0; msBuildsRun = 0; entBuildsRun = 0; tileRendersRun = 0; }
      function runStat(ms, wk) {
        if (runT < 0.3 || ms > 1000) return;
        if (ST.n < 4000) { STH[ST.n] = ms; STW[ST.n] = wk; }
        ST.n++; ST.dc += dcFrame; ST.sum += ms; if (ms > 25) ST.h25++; if (ms > 50) ST.h50++; if (ms > ST.max) ST.max = ms; ST.wsum += wk; if (wk > ST.wmax) ST.wmax = wk;
      }
      /* adaptivní rozlišení: rozhoduje se brzy (okna 2 s v prvních ~6 s hraní), max. 2 snížení; ustálených 30 fps
         (iOS úsporný režim) se nepovažuje za problém. Snížení mění jen velikost hlavního plátna, mezipaměti zůstávají. */
      var AQ = new Float32Array(240), aqN = 0, aqWin = 0, aqW = 0, playT = 0, cap30 = false;
      function adapt(ms, wk) {
        playT += ms / 1000; if (playT < 0.8 || aqWin >= 3 || qDrops >= 2 || cap30) return;
        if (aqN < 240) AQ[aqN++] = ms; aqW += wk;
        var sum = 0; for (var i = 0; i < aqN; i++) sum += AQ[i];
        if (sum < 2000) return;
        var srt = Array.prototype.slice.call(AQ, 0, aqN).sort(function (x, y) { return x - y; }), med = srt[aqN >> 1], wkm = aqW / aqN;
        var in30 = 0; for (i = 0; i < aqN; i++) if (AQ[i] > 29 && AQ[i] < 38) in30++;
        if (in30 > aqN * 0.85 && wkm < 10) cap30 = true;   /* ustálených 30 fps (úsporný režim iOS) — nesnižovat */
        else if ((sum / aqN > 20 || med > 19.5) && dprK > 0.6) { dprK = dprK > 0.9 ? 0.75 : 0.6; qDrops++; layout(); for (var li = 0; li < LAYB.length; li++) LAYB[li].res = LAYB[li].far ? dpr * 0.62 : dpr; entK = Math.min(s * dpr, 200); }
        aqN = 0; aqW = 0; aqWin++;
      }
      buildShadow();
      newRun();
      layout();
      raf = requestAnimationFrame(frame);

      /* ----- testovací háček (jen ?dev) ----- */
      if (DEV) {
        window.__missiTest = {
          seed: function (n) { nextSeed = n; },
          start: function () { if (mode === 'start') startRun(); },
          state: function () {
            return { mode: mode, x: b.x, y: b.y, vy: b.vy, gr: b.gr, zoom: b.zoom, score: score, finalScore: finalScore, bonus: bonus, balls: balls, fris: fris, bones: bones, dead: b.dead, submitted: submitted, submits: submits,
              qDrops: qDrops, cap30: cap30, tileRenders: tileRenders, msBuilds: msBuilds, entBuilds: entBuilds, result: result, cardShown: card.style.display === 'block', seed: seed, T: T, runT: runT, s: s, W: W, H: H, gy: gy, missiSX: missiSX, dpr: dpr, aheadU: (W - missiSX) / s - NOSE, missiPx: s * 1.05,
              celebrations: celebrations, markers: markers.map(function (m) { return { who: m.who, rec: m.rec, x: m.x, passed: m.passed }; }), held: held, cyc: pal.cyc, night: pal.night, pats: G.made, rejects: G.rejects, raf: !!raf };
          },
          manual: function (on) { manual = !!on; },
          step: function (n) { for (var i = 0; i < n; i++) advance(DT); render(mode === 'run' ? acc / DT : 1); return mode; },
          timeScale: function (k) { timeScale = k; },
          diag: function () { return diagText(); },
          frames: function (reset) { var n = Math.min(frameN, 900), a = []; for (var i = 0; i < n; i++) a.push(frameMs[i]); if (reset) frameN = 0; return a; },
          stats: function () {
            var n = Math.min(ST.n, 4000), a = Array.prototype.slice.call(STH, 0, n).sort(function (x, y) { return x - y; }), w = Array.prototype.slice.call(STW, 0, n).sort(function (x, y) { return x - y; });
            return { frames: ST.n, avgMs: ST.n ? ST.sum / ST.n : 0, p50: a[n >> 1] || 0, p95: a[Math.floor(n * 0.95)] || 0, max: ST.max, h25: ST.h25, h50: ST.h50,
              dcAvg: ST.n ? ST.dc / ST.n : 0, workAvg: ST.n ? ST.wsum / ST.n : 0, workP95: w[Math.floor(n * 0.95)] || 0, workMax: ST.wmax, liveRun: liveRun, msBuildsRun: msBuildsRun, entBuildsRun: entBuildsRun, tileRendersRun: tileRendersRun, dpr: dpr, drops: qDrops, cap30: cap30 };
          },
          layers: function () { return LAYB.map(function (L) { return { y0: L.y0, y1: L.y1, cov: L.cov, covSky: L.covSky, res: L.res, n: L.pool.length, tiles: L.pool.map(function (t) { return [t.i, t.gen, t.step, t.cv && t.cv.width, t.cv && t.cv.height]; }) }; }).concat([{ gy: gy, H: H, s: s, bgk: V.bgk, sizeGen: sizeGen, camY: camY }]); },
          tileTimeX: function () { return LAYB.map(function (L) { var t = { i: -1e9, cv: null, cx: null }, a = performance.now(); for (var r = 0; r < 5; r++) renderTile(L, t, 3 + r); return (performance.now() - a) / 5; }); },
          autopilot: function (on) { autoOn = !!on; autoPlan = null; },
          work: function () { var n = Math.min(frameN, 900), a = []; for (var i = 0; i < n; i++) a.push(workMs[i]); return a; },
          plan: function () {
            if (mode !== 'run') return { mode: mode };
            if (!b.gr && !(b.off && b.air < P.COY)) return { wait: 1, air: true };
            if (b.zoom > 0) return { wait: 6, zoom: true };
            var B = Wd.bounds, xe = B[B.length - 1]; for (var i = 0; i < B.length; i++) if (B[i] > b.x + 0.5) { xe = B[Math.min(B.length - 1, i + 1)]; break; }
            var out = {}, r = solver.solve(b, Wd, xe, 3e6, out, M_GAME);
            if (r !== 1) { out = {}; r = solver.solve(b, Wd, xe, 3e6, out); }
            if (r !== 1) return { fail: true, x: b.x };
            if (out.t < 0) return { wait: Math.max(1, Math.min(out.wait, 60)) };
            return { t: out.t, h: out.h, t1: out.t1, h2: out.h2 };
          },
          ents: function (ahead) { return Wd.ents.filter(function (e) { return e.x > b.x - 1 && e.x < b.x + (ahead || 8); }).map(function (e) { return [e.k, +e.x.toFixed(2), +e.w.toFixed(2), +(e.top || 0).toFixed(2)]; }); },
          dprK: function (k) { dprK = k; layout(); },
          fastDist: function (metres) { /* jen pro snímky denní doby: přesun bez hraní */ var x = metres / MPU; b.x = x; b.px = x; while (G.x < x + 30) G.next(Wd); for (var i = 0; i < Wd.ents.length; i++) { if (Wd.ents[i].x > x - 2 && Wd.ents[i].x < x + 1.5) Wd.ents[i].x += 3; } Wd.ents.sort(function (a, c2) { return a.x - c2.x; }); b.i0 = 0; },
          forceFail: function () { if (mode === 'run') { b.dead = 1; startFail(); } }
        };
      }

      return {
        update: function (inf) { info = inf; me = inf.me; other = inf.other; if (mode !== 'run' && mode !== 'pause' && mode !== 'count') buildMarkers(); else { for (var i = 0; i < markers.length; i++) { var v = inf.best[markers[i].who]; if (v && !markers[i].passed) markers[i].rec = v; } } hudUpdate(true); },
        destroy: function () {
          gone = true; if (raf) cancelAnimationFrame(raf); raf = 0; ro.disconnect(); clearTimeout(diagT);
          root.removeEventListener('pointerdown', onDown); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
          window.removeEventListener('keydown', onKey); window.removeEventListener('keyup', onKeyUp); document.removeEventListener('visibilitychange', onVis);
          if (DEV && window.__missiTest) delete window.__missiTest;
          if (root.parentNode) root.parentNode.removeChild(root);
        }
      };
    }
  });

})();
