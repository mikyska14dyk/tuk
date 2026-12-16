/* Věž — hra na rekord (viz hry/SPEC.md + SPEC_SOLO.md).
   Jeřáb houpe na laně patro jako kyvadlo, ťuknutí = pustit. Patro padá a drží si vodorovnou rychlost.
   Přesné dosednutí = „Perfektní!" (série → víc obyvatel, kteří přilétají na deštnících; občas i Missi).
   Ledabylé dosednutí = věž se víc kymácí (tlumené obrácené kyvadlo, „neklid" W roste), přesná je zase uklidní.
   Méně než půl patra na věži = patro sklouzne dolů, přijdeš o srdíčko (3). Konec: bez srdíček nebo když se věž zřítí.
   Skóre = počet položených pater (stejný význam jako dřív, uložené rekordy platí).
   Fyzika s pevným krokem 1/120 s je čistá (bez DOM) — sdílí ji hra, autopilot i simulace v Node (tools_vez). */
(function () {
  'use strict';

  /* ======================================================================
     1) FYZIKA A PRAVIDLA (jednotky: šířka patra = 1 u, y nahoru, 0 = ulice)
     ====================================================================== */
  var DT = 1 / 120;
  var FH = 0.56;            /* výška patra (u) */
  var DROPH = 1.25;         /* spodek visícího patra nad střechou věže v klidu */
  var LC = 2.7;             /* délka lana od kladky ke středu patra */
  var G = 24;               /* gravitace (u/s²) */
  var TUMBLE = 0.5;         /* posun nad půl patra = sklouzne dolů */
  var WMAX = 0.34;          /* neklid, při kterém se věž zřítí */
  var MAXF = 999;
  var LIVES = 3;
  var SPAWN_UP = 2.7;       /* nové patro sjíždí shora (u) */
  var READY_T = 0.34;       /* od kdy jde nové patro pustit */
  var LAND_T = 0.16;        /* pauza po dosednutí, než jeřáb sveze další */
  var TUMBLE_T = 0.55;      /* po sklouznutí o něco delší */
  var ROPE_K = 82, ROPE_C = 10.8;   /* pružnost lana (ζ ≈ 0.6) */
  var TWO_PI = 6.283185307179586;

  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function ramp(n, a, b, k) { return b + (a - b) * Math.exp(-Math.pow(n / k, 1.3)); }
  function rng32(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  /* obtížnost podle počtu položených pater n */
  function diff(n, o) {
    o.Ax = ramp(n, 0.36, 1.5, 20);                 /* vodorovný rozkmit kyvadla (u) */
    o.Tp = ramp(n, 2.9, 1.42, 21);                  /* perioda kyvadla (s) */
    o.pw = ramp(n, 0.115, 0.045, 20);               /* půlka okna „Perfektní" (u) */
    o.A0 = n < 6 ? 0 : Math.min(0.24, (n - 6) * 0.0065);   /* základní kývání vysoké věže (u) */
    o.Ts = 2.9 + Math.min(1.5, n * 0.022);         /* perioda kývání věže (s) */
    o.Ta = n < 22 ? 0 : Math.min(0.32, (n - 22) * 0.012);  /* od 22. patra jezdí i kočka jeřábu (u) */
    o.Tt = 7.0;                                    /* perioda pojezdu kočky (s) */
    o.thA = Math.asin(Math.min(0.9, o.Ax / LC));   /* úhlový rozkmit */
    o.om = TWO_PI / o.Tp; o.Om = TWO_PI / o.Ts;
    return o;
  }
  /* jak moc ledabylé dosednutí rozkývá věž */
  function sloppy(ad, pw, n) { var e = ad - pw; return e <= 0 ? 0 : 0.35 * e * e + 0.1 * e * (1 + Math.min(n, 60) / 60); }
  function residentsFor(perfect, combo) { return perfect ? Math.min(1 + (combo >> 1), 4) : 1; }
  /* tvar ohybu věže: posun ve výšce h (u) při posunu vršku U */
  function bend(h, top) { var r = top > 0 ? clamp(h / top, 0, 1) : 0; return Math.pow(r, 1.6); }
  function bendSlope(h, top) { var r = top > 0 ? clamp(h / top, 0, 1) : 0; return top > 0 ? 1.6 * Math.pow(r, 0.6) / top : 0; }

  var ST_SPAWN = 1, ST_HANG = 2, ST_FALL = 3, ST_LAND = 4, ST_OVER = 5;
  var EV_PERFECT = 1, EV_PLACED = 2, EV_TUMBLE = 3;

  function Sim(seed, noTx) { this.tx = noTx ? null : new Float32Array(MAXF + 2); this.D = {}; this.reset(seed || 1); }
  Sim.prototype.reset = function (seed) {
    this.seed = seed >>> 0; this.n = 0; this.lives = LIVES; this.combo = 0; this.bestCombo = 0; this.perfects = 0; this.tumbles = 0; this.pop = 0; this.hearts = 0;
    if (this.tx) { this.tx.fill(0); }
    this.topX = 0; this.U = 0; this.Uv = 0; this.W = 0;
    this.ph = Math.PI * 0.5; this.tp = 0; this.px = 0; this.pxv = 0;
    this.st = ST_SPAWN; this.stT = 0; this.e = -SPAWN_UP; this.ev = 0; this.t = 0;
    this.bx = 0; this.by = 0; this.bvx = 0; this.bvy = 0; this.ba = 0; this.bva = 0;
    this.evN = 0; this.evT = 0; this.evD = 0; this.evX = 0; this.evY = 0; this.evVX = 0; this.evVY = 0; this.evA = 0; this.evRes = 0; this.evHeart = 0; this.evCombo = 0; this.evTopX = 0; this.evU = 0;
    this.over = ''; this.releases = 0;
    diff(0, this.D); this.dn = 0;
  };
  var SIM_KEYS = ['seed', 'n', 'lives', 'combo', 'bestCombo', 'perfects', 'tumbles', 'pop', 'hearts', 'topX', 'U', 'Uv', 'W', 'ph', 'tp', 'px', 'pxv', 'st', 'stT', 'e', 'ev', 't',
    'bx', 'by', 'bvx', 'bvy', 'ba', 'bva', 'evN', 'evT', 'evD', 'over', 'releases', 'dn'];
  Sim.prototype.copyFrom = function (o) { for (var i = 0; i < SIM_KEYS.length; i++) this[SIM_KEYS[i]] = o[SIM_KEYS[i]]; diff(this.n, this.D); };
  Sim.prototype.topY = function () { return (this.n + 1) * FH; };
  Sim.prototype.pivotY = function () { return (this.n + 1) * FH + DROPH + FH * 0.5 + LC; };
  /* visící patro: střed a úhel lana pro fázi ph (pro vykreslení se fáze interpoluje) */
  var HP = { x: 0, y: 0, th: 0, vx: 0, vy: 0, thv: 0, L: 0 };
  Sim.prototype.hang = function (ph, out) {
    var D = this.D, th = D.thA * Math.sin(ph), thv = D.thA * Math.cos(ph) * D.om, L = LC + this.e, s = Math.sin(th), c = Math.cos(th);
    out.th = th; out.thv = thv; out.L = L;
    out.x = this.px + L * s; out.y = this.pivotY() - L * c;
    out.vx = L * c * thv + this.pxv + this.ev * s; out.vy = L * s * thv - this.ev * c;
    return out;
  };
  Sim.prototype.canRelease = function () { return this.st === ST_HANG; };
  Sim.prototype.release = function (lead) {
    if (this.st !== ST_HANG) return false;
    var ph = this.ph + (lead > 0 ? Math.min(lead, 0.034) * this.D.om : 0), h = this.hang(ph, HP);
    this.bx = h.x; this.by = h.y; this.bvx = h.vx; this.bvy = h.vy; this.ba = h.th * 0.3; this.bva = h.thv * 0.3;
    this.st = ST_FALL; this.stT = 0; this.releases++;
    return true;
  };
  Sim.prototype.step = function () {
    var dt = DT, D = this.D;
    this.t += dt; this.stT += dt;
    if (this.dn !== this.n) { diff(this.n, D); this.dn = this.n; }
    /* kyvadlo běží pořád (i bez patra), kočka jeřábu sleduje vršek věže */
    this.ph += D.om * dt; if (this.ph > 1e4) this.ph -= TWO_PI * 1000;
    this.tp += TWO_PI / D.Tt * dt;
    var tgt = this.topX + D.Ta * Math.sin(this.tp), npx = this.px + (tgt - this.px) * Math.min(1, dt * 3.2);
    this.pxv = (npx - this.px) / dt; this.px = npx;
    /* kývání věže: tlumený oscilátor s řízením amplitudy na A0 + neklid */
    var Om = D.Om, hf = Math.min(1, (this.n + 3) / 12), At = D.A0 + this.W * hf;
    var acc = -Om * Om * this.U - 2 * 0.05 * Om * this.Uv, Ac = Math.sqrt(this.U * this.U + (this.Uv / Om) * (this.Uv / Om));
    if (Ac > 1e-4) acc += 1.4 * Om * (At - Ac) / Ac * this.Uv;
    else if (At > 0.004) this.Uv += 0.01;
    this.Uv += acc * dt; this.U += this.Uv * dt;
    /* lano (pružné) */
    if (this.st === ST_SPAWN || this.st === ST_HANG) {
      this.ev += (-ROPE_K * this.e - ROPE_C * this.ev) * dt; this.e += this.ev * dt;
      if (this.st === ST_SPAWN && this.stT >= READY_T) { this.st = ST_HANG; this.stT = 0; }
    } else if (this.st === ST_FALL) {
      this.bvy -= G * dt; this.bx += this.bvx * dt; this.by += this.bvy * dt;
      this.bva += (-this.ba * 26 - this.bva * 7) * dt; this.ba += this.bva * dt;
      if (this.by - FH * 0.5 <= this.topY()) this.land();
    } else if (this.st === ST_LAND) {
      if (this.stT >= this.landWait) { this.st = ST_SPAWN; this.stT = 0; this.e = -SPAWN_UP; this.ev = 0; }
    }
  };
  Sim.prototype.land = function () {
    var D = this.D, rel = this.bx - (this.topX + this.U), ad = Math.abs(rel), ty = this.topY();
    this.evN++; this.evD = rel; this.evX = this.bx; this.evY = ty + FH * 0.5; this.evVX = this.bvx; this.evVY = this.bvy; this.evA = this.ba; this.evHeart = 0; this.evTopX = this.topX; this.evU = this.U;
    if (ad >= TUMBLE) {
      this.evT = EV_TUMBLE; this.lives--; this.tumbles++; this.combo = 0; this.evCombo = 0; this.evRes = 0;
      this.Uv += (rel > 0 ? 1 : -1) * 0.32; this.W += 0.015;
      if (this.lives <= 0) { this.st = ST_OVER; this.over = 'lives'; return; }
      this.st = ST_LAND; this.stT = 0; this.landWait = TUMBLE_T; return;
    }
    var d;
    if (ad <= D.pw) {
      d = 0; this.combo++; this.perfects++; if (this.combo > this.bestCombo) this.bestCombo = this.combo;
      this.W *= 0.5; this.evT = EV_PERFECT;
      if (this.combo % 5 === 0 && this.lives < LIVES) { this.lives++; this.hearts++; this.evHeart = 1; }
    } else {
      d = rel; this.combo = 0; this.evT = EV_PLACED;
      this.W += sloppy(ad, D.pw, this.n); if (ad < D.pw * 2) this.W *= 0.85;
      this.Uv += rel * 0.9;
    }
    this.evCombo = this.combo; this.evRes = residentsFor(this.evT === EV_PERFECT, this.combo); this.pop += this.evRes;
    this.n++; var nx = this.topX + d; if (this.tx) this.tx[this.n] = nx; this.topX = nx;
    if (this.W > WMAX) { this.st = ST_OVER; this.over = 'topple'; return; }
    if (this.n >= MAXF) { this.st = ST_OVER; this.over = 'max'; return; }
    this.st = ST_LAND; this.stT = 0; this.landWait = LAND_T;
  };

  /* ======================================================================
     2) AUTOPILOT / BOT: projde jednu periodu dopředu a najde čas puštění s nejmenším posunem
        (přesná předpověď stejnou fyzikou). Lidský hráč = tenhle čas + šum N(0, σ).
     ====================================================================== */
  var PA = null, PB = null;
  function plan(sim, minDelay, out) {
    if (!PA) { PA = new Sim(1, true); PB = new Sim(1, true); }
    PA.copyFrom(sim); var best = 1e9, bestK = -1, k0 = Math.max(0, Math.round(minDelay / DT)), kN = k0 + Math.round(sim.D.Tp / DT * 1.02) + 2, k = 0;
    while (k < kN && k < 2400) {
      if (PA.st === ST_HANG && k >= k0) {
        PB.copyFrom(PA); PB.release(0); var g = 0;
        while (PB.st === ST_FALL && g < 600) { PB.step(); g++; }
        var r = Math.abs(PB.evD); if (r < best) { best = r; bestK = k; }
      }
      if (PA.st === ST_OVER) break;
      PA.step(); k++;
    }
    out.k = bestK; out.err = best; return out;
  }
  /* jedna hra bota v Node: sigma (ms) časového šumu; react = min. čas od připravení */
  function gauss(r) { return Math.sqrt(-2 * Math.log(r() + 1e-12)) * Math.cos(TWO_PI * r()); }
  function botGame(sigmaMs, seed, maxT) {
    var r = rng32(seed * 7919 + 13), S = new Sim(seed), P = { k: 0, err: 0 }, sched = -1, k = 0, lim = (maxT || 900) / DT;
    while (S.st !== ST_OVER && k < lim) {
      if (S.st === ST_HANG && sched < 0) {
        plan(S, 0.35 + r() * 0.25, P);
        sched = k + Math.max(0, P.k + Math.round(gauss(r) * sigmaMs / 1000 / DT));
      }
      if (sched >= 0 && k >= sched && S.st === ST_HANG) { S.release(0); sched = -1; }
      S.step(); k++;
    }
    return { n: S.n, over: S.over, t: S.t, perfects: S.perfects, tumbles: S.tumbles, bestCombo: S.bestCombo, pop: S.pop, hearts: S.hearts };
  }

  var CORE = { DT: DT, FH: FH, DROPH: DROPH, LC: LC, G: G, TUMBLE: TUMBLE, WMAX: WMAX, LIVES: LIVES, MAXF: MAXF, diff: diff, sloppy: sloppy, bend: bend, bendSlope: bendSlope,
    Sim: Sim, plan: plan, botGame: botGame, rng32: rng32, ST: { SPAWN: ST_SPAWN, HANG: ST_HANG, FALL: ST_FALL, LAND: ST_LAND, OVER: ST_OVER }, EV: { PERFECT: EV_PERFECT, PLACED: EV_PLACED, TUMBLE: EV_TUMBLE } };

  /* ======================================================================
     3) MISSI — hlava zepředu převzatá ze hry Missi na útěku (utek.js), barvy = red merle ze hry Missi běží (missi.js), aby vypadala všude stejně.
     ====================================================================== */
  function hash(i, s) { var h = Math.imul(i ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(s + 0x632BE5AB, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x27D4EB2F); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function ell(c, x, y, rx, ry, r) { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 6.2832); }
  var MB = {                                   /* základní barvy (před tónováním denní dobou) */
    merle: '#B19C92', merleL: '#C8B7AD', merleD: '#6A4536', merleM: '#8C6656', speck: '#74493A', rust: '#9C5B3B', tan: '#B5784B', tanL: '#CC9567', rim: '#FFF4E2',
    white: '#F8F2EA', whiteS: '#E4D8CC', nose: '#5E3B31', noseL: '#8C5E50', iris: '#D6ECF5', irisD: '#5E8BA8', eyeW: '#EFE6DE', irisB: '#B67F3C', irisBD: '#6A4520', crown: '#B6A399', eye: '#271C19',
    earIn: '#D7AC8F', earBack: '#7A5646', blot: '#4A2E25', earL: '#E9D2BF', mask: '#5A3A2E', tongue: '#E97A8B', tongueD: '#C45569', mouth: '#5C2730', collar: '#8F2F4C', tick: '#A47866', peach: '#EBC7A6', tag: '#E8B23A',
    line: '#3E2C26', far: '#9A867C', farW: '#D8CDC2', farT: '#A0693F'
  };
  /* barvy tváře podle nových fotek: červený merle (béžová + čokoláda), čokoládová maska kolem modrého oka */
  var FACE_RED = { merle: '#B9A498', merleL: '#D3C3B7', merleD: '#6B4536', speck: '#8A5040', crown: '#BFA99C', blot: '#4E3026', mask: '#5A3A2E', earBack: '#8F6E60', earIn: '#E3B096', earL: '#F0D6C4', tan: '#C27B46', tanL: '#DE9A5E', line: '#3E2C26', collar: '#BE4668' };
  function Pose() { this.turn = 1; this.earN = 0; this.earF = 0; this.mouth = 0.25; this.tongue = 0; this.eye = 1; this.happy = 0; this.look = 0; this.tilt = 0; this.puppy = 0; }
  /* ---------- hlava: pseudo-3D koule (lebka) + zužující se válec (tlama), natočení θ ----------
     jednotky lebky (poloměr 1). θ = 0 čelní pohled, θ ≈ 1 tři čtvrtě doprava. Prvky na kouli mají zeměpisnou délku/šířku. */
  var PR = { x: 0, y: 0, z: 0 }, TH = 1;
  function pj(lon, lat, r) { var a = lon + TH, cl = Math.cos(lat); PR.x = r * Math.sin(a) * cl; PR.y = r * Math.sin(lat); PR.z = Math.cos(a) * cl; return PR.z; }
  function spot(c, lon, lat, r, rx, ry, rot) {
    /* skvrna na kouli (zkrácená podle natočení); přidá cestu */
    var z = pj(lon, lat, r); if (z < -0.15) return;
    var k = 0.35 + 0.65 * Math.max(0, z); ell(c, PR.x, PR.y, rx * k, ry, rot || 0);
  }
  function earDraw(c, lonC, back, MC, pass, out, fold) {
    /* ucho: základna na kouli kolem lonC, špička nahoru a ven; „back" sklopení dozadu */
    var z = pj(lonC, 0.6, 0.98); var bx = PR.x, by = PR.y + 0.02;
    var side = Math.sin(lonC + TH) >= 0 ? 1 : -1, face = Math.cos(lonC + TH);
    var wid = 0.34 + 0.2 * Math.abs(face);
    var spread = (0.6 + out) * side * Math.min(1, Math.abs(Math.sin(lonC + TH)) + 0.3) - back;
    var len = 1.3 - fold * 0.2, tx = bx + Math.sin(spread) * len, ty = by + Math.cos(spread) * len * 0.95;
    /* základna kolmo ke směru ucha; špička zakulacená */
    var dx = tx - bx, dy = ty - by, d = Math.sqrt(dx * dx + dy * dy), nx = -dy / d, ny = dx / d, ux = dx / d, uy = dy / d;
    var ax = bx + nx * wid, ay = by + ny * wid - 0.08, cx = bx - nx * wid, cy = by - ny * wid - 0.08;
    c.beginPath(); c.moveTo(ax, ay);
    c.quadraticCurveTo(ax + dx * 0.6 + nx * 0.06, ay + dy * 0.6 + ny * 0.06, tx + nx * 0.12 - ux * 0.12, ty + ny * 0.12 - uy * 0.12);
    c.quadraticCurveTo(tx + ux * 0.05, ty + uy * 0.05, tx - nx * 0.13 - ux * 0.1, ty - ny * 0.13 - uy * 0.1);
    c.quadraticCurveTo(cx + dx * 0.55 - nx * 0.1, cy + dy * 0.55 - ny * 0.1, cx, cy); c.closePath();
    if (pass === 0) { c.lineWidth = 0.16; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill(); return; }
    c.fillStyle = face > 0.05 ? MC.merle : MC.earBack; c.fill();
    if (face > 0.05) {
      /* vnitřek ucha (růžovo-tan) s chlupy */
      var iw = wid * 0.66, ix = bx + dx * 0.06, iy = by + dy * 0.06 - 0.06;
      c.beginPath(); c.moveTo(ix + nx * iw, iy + ny * iw);
      c.quadraticCurveTo(ix + dx * 0.55 + nx * iw * 0.45, iy + dy * 0.55 + ny * iw * 0.45, bx + dx * 0.84, by + dy * 0.84);
      c.quadraticCurveTo(ix + dx * 0.55 - nx * iw * 0.45, iy + dy * 0.55 - ny * iw * 0.45, ix - nx * iw, iy - ny * iw); c.closePath();
      c.fillStyle = MC.earIn; c.fill();
      c.beginPath(); c.moveTo(ix + nx * iw * 0.5, iy + ny * iw * 0.5); c.quadraticCurveTo(ix + dx * 0.4, iy + dy * 0.4, bx + dx * 0.66, by + dy * 0.66);
      c.quadraticCurveTo(ix + dx * 0.3 - nx * iw * 0.25, iy + dy * 0.3 - ny * iw * 0.25, ix - nx * iw * 0.5, iy - ny * iw * 0.5); c.closePath(); c.fillStyle = MC.earL; c.fill();
      /* chmýří u kořene ucha */
      c.beginPath(); for (var q = -2; q <= 2; q++) { var fx2 = ix + nx * iw * q * 0.32 + dx * 0.05, fy2 = iy + ny * iw * q * 0.32 + dy * 0.05; c.moveTo(fx2 + 0.08, fy2); c.arc(fx2, fy2, 0.08, 0, 6.2832); } c.fillStyle = MC.earL; c.fill();
      /* tmavší okraj */
      c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo(ax + dx * 0.6 + nx * 0.06, ay + dy * 0.6 + ny * 0.06, tx + nx * 0.1 - ux * 0.12, ty + ny * 0.1 - uy * 0.12);
      c.lineWidth = 0.07; c.strokeStyle = MC.earBack; c.stroke();
    }
  }
  function blazeW(lat) { return lat > 0.5 ? 0.09 + (lat - 0.5) * 0.12 : lat > 0.05 ? 0.075 : 0.075 + (0.05 - lat) * 0.45; }
  function neckRuff(c, st) { ell(c, -0.2 * st, -0.95, 0.82 - 0.2 * st, 0.42, 0); tufts(c, -0.2 * st, -1.0, 0.76 - 0.2 * st, 7, 3.45, 5.97); }
  var FLECK = [0.28, 0.93, 0.07, 0.048, 0.55, 1.08, 0.031, 0.034, 1.02, 0.85, 0.075, 0.023, -1.12, 0.48, 0.044, 0.047, 0.61, 0.44, 0.07, 0.024, 0.27, 0.41, 0.03, 0.046, -0.67, 0.48, 0.079, 0.046, -0.48, 1.12, 0.057, 0.04, -0.68, 1.1, 0.065, 0.049, 0.91, 0.55, 0.048, 0.025, -0.81, 0.36, 0.045, 0.038, -1.14, 0.88, 0.047, 0.029, 0.73, 0.71, 0.046, 0.034, 0.47, 0.35, 0.079, 0.021, 0.57, 1.02, 0.031, 0.044, -0.31, 0.79, 0.03, 0.021, -0.73, 1.11, 0.04, 0.043, 0.99, 1.1, 0.047, 0.031, -0.9, 0.94, 0.07, 0.046, -1.07, 1.1, 0.035, 0.03, 0.25, 1.08, 0.047, 0.048, -0.42, 0.45, 0.034, 0.024];
  function almond(c, x, y, rx, ry, tilt) {
    c.moveTo(x - rx, y - tilt); c.quadraticCurveTo(x - rx * 0.1, y + ry * 1.45, x + rx, y + tilt * 1.2);
    c.quadraticCurveTo(x + rx * 0.1, y - ry * 1.35, x - rx, y - tilt); c.closePath();
  }
  function eyeAt(c, lon, P, MC) {
    var z = pj(lon, 0.15, 0.97); if (z < 0.08) return;
    var k = 0.4 + 0.6 * z, rx = 0.13 * k, ry = 0.13, x = PR.x, y = PR.y, open = P.eye * (1 - P.happy), tl = 0.025 * (lon < 0 ? -1 : 1) * ct0;
    if (P.happy > 0.5 || open < 0.15) {
      c.beginPath(); c.lineWidth = 0.065; c.strokeStyle = MC.eye; c.lineCap = 'round';
      if (P.happy > 0.5) { c.moveTo(x - rx, y - ry * 0.3); c.quadraticCurveTo(x, y + ry * 1.3, x + rx, y - ry * 0.3); }
      else { c.moveTo(x - rx, y); c.quadraticCurveTo(x, y - ry * 0.8, x + rx, y); }
      c.stroke(); return;
    }
    var blue = lon < 0;   /* její pravé oko (vlevo při pohledu zepředu, blízké v běhu) je ledově modré, levé jantarové */
    var pp = P.puppy || 0, r = 0.13 * (1 + 0.14 * pp), lk = (Math.sin(TH) * 0.3 + P.look * 0.15) * r, oy2 = open;
    c.save(); c.translate(x, y); c.scale(k, oy2);
    c.beginPath(); c.arc(0, 0, r + 0.035, 0, 6.2832); c.fillStyle = MC.eye; c.fill();
    c.beginPath(); c.arc(0, 0, r, 0, 6.2832); c.fillStyle = MC.eyeW; c.fill();
    c.beginPath(); c.arc(lk, 0, r * 0.8, 0, 6.2832); c.fillStyle = blue ? MC.iris : MC.irisB; c.fill(); c.lineWidth = 0.022; c.strokeStyle = blue ? MC.irisD : MC.irisBD; c.stroke();
    c.beginPath(); c.arc(lk, -r * 0.05 * pp, r * (0.3 + 0.28 * pp), 0, 6.2832); c.fillStyle = MC.eye; c.fill();
    c.beginPath(); c.arc(lk - r * 0.28, r * 0.3, r * (0.17 + 0.07 * pp), 0, 6.2832); c.fillStyle = '#FFFFFF'; c.fill();
    if (pp > 0.3) { c.beginPath(); c.arc(lk + r * 0.25, -r * 0.25, r * 0.08, 0, 6.2832); c.fill(); }
    c.restore();
    c.beginPath(); c.arc(x, y + 0.01, r * k + 0.05, 0.35, 2.8); c.lineWidth = 0.035; c.strokeStyle = MC.eye; c.stroke();   /* horní víčko */
  }
  var ct0 = 1;
  /* lebka: klínovitá (užší nahoře), lícní chmýří po stranách */
  /* lebka: plošší temeno (superelipsa), klín dolů; v profilu se zadní část nevyboulí za ucho.
     Lícní a krční límec = měkké chomáčky (oblouky), ne zuby. Všechny tvary jen přidávají cesty. */
  var SK = { cx: 0, cy: 0.12, rx: 0.84, ry: 0.74 };
  function skullPath(c) {
    var st = Math.sin(TH), ct = ct0, i, a, x, y, co, si;
    SK.cx = 0.1 * st; SK.rx = 0.74 - 0.08 * st; SK.ry = 0.74;
    for (i = 0; i <= 32; i++) {
      a = i / 32 * 6.2832; co = Math.cos(a); si = Math.sin(a);
      x = Math.sign(co) * Math.pow(Math.abs(co), 0.8); y = Math.sign(si) * Math.pow(Math.abs(si), si > 0 ? 0.45 : 1) * (si > 0 ? 0.92 : 1);
      if (si < 0) { x *= 1 - 0.5 * Math.pow(-si, 1.3) * ct; y *= 1 + 0.35 * ct; }   /* klín dolů: líce se zužují až k čenichu */
      x = SK.cx + x * SK.rx; y = SK.cy + y * SK.ry;
      if (i === 0) c.moveTo(x, y); else c.lineTo(x, y);
    }
    c.closePath();
  }
  function tufts(c, cx, cy, r, n, a0, a1) {
    /* řada měkkých chomáčků podél oblouku (cx,cy,r) od a0 do a1 */
    for (var i = 0; i < n; i++) { var a = a0 + (a1 - a0) * (i + 0.5) / n, rr = r * (i % 2 ? 0.95 : 1.02), x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr, br = r * 0.24; c.moveTo(x + br, y); c.arc(x, y, br, 0, 6.2832); }
  }
  function ruff(c, st, ct) {
    /* lícní chmýří po stranách (v profilu jen za lící) + krk/límec dole */
    var z;
    for (var sd = -1; sd <= 1; sd += 2) {
      z = pj(sd * 1.05, -0.25, 0.86); if (z < -0.35) continue;
      var k = 0.5 + 0.5 * Math.max(0, z), out = PR.x > 0 ? 1 : -1;
      ell(c, PR.x, PR.y, 0.3 * k, 0.36, 0);
      tufts(c, PR.x, PR.y - 0.02, 0.3 * k + 0.02, 5, out > 0 ? -1.3 : 4.44, out > 0 ? 1.0 : 2.14);
    }
    ell(c, -0.12 * st, -0.4, 0.6 - 0.2 * st, 0.38 - 0.08 * st, 0);
    tufts(c, -0.12 * st, -0.43, 0.52 - 0.2 * st, 6, 3.6, 5.9);
  }
  /* tlama vyrůstající z lící: kapsle + „most" od čela (stop) k čenichu, horní linie hřbetu nosu je spojitá */
  function muzzleShape(c, st, ct) {
    capsule(c, MZ.bx, MZ.by, MZ.rb, MZ.tx, MZ.ty, MZ.rt);
    var fx = SK.cx + 0.58 * st, fy = 0.36 + 0.06 * st, wt = 0.08 + 0.02 * ct;          /* stop: mezi očima */
    var tx = MZ.tx - 0.05 * st, ty = MZ.ty + MZ.rt * (0.78 + 0.1 * ct);
    var wb = MZ.rt * ct * 0.85;
    /* stejný směr obíhání jako kapsle (jinak by vznikla díra) — body v opačném pořadí */
    var p0x = fx - wt * ct - 0.28 * st, p0y = fy - 0.1 * st, p2x = fx + wt * ct * 0.4 + 0.12 * st, p2y = fy - 0.02 * st;
    c.moveTo(MZ.bx - MZ.rb * 0.6 * st - wb, MZ.ty - MZ.rt * 0.3 * ct + (MZ.by - MZ.ty) * st * 0.6); c.lineTo(tx + wb, MZ.ty - MZ.rt * 0.3); c.lineTo(tx + wb, ty - 0.02);
    c.quadraticCurveTo(tx - 0.25 * st + wb * 0.7, ty + 0.06, p2x, p2y);
    c.quadraticCurveTo(fx + 0.02 * st, fy + 0.03, p0x, p0y);
    c.closePath();
  }
  /* tlama: tečny dvou kružnic (B rb) → (T rt) */
  var MZ = { bx: 0, by: 0, rb: 0, tx: 0, ty: 0, rt: 0 };
  function capsule(c, ax, ay, ra, bx, by, rb) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy);
    if (d < Math.abs(ra - rb) + 0.01) { if (ra >= rb) ell(c, ax, ay, ra, ra, 0); else ell(c, bx, by, rb, rb, 0); return; }
    var a = Math.atan2(dy, dx), g = Math.acos((ra - rb) / d);
    c.moveTo(ax + Math.cos(a + g) * ra, ay + Math.sin(a + g) * ra);
    c.arc(ax, ay, ra, a + g, a - g + 6.2832 * 0, false);
    c.arc(bx, by, rb, a - g, a + g, false);
    c.closePath();
  }
  /* ---------- hlava z profilu (běh, skok, pád) — samostatně kreslená, jednotky lebky, čumák doprava ----------
     délka hlavy ≈ 3.1, čenich od stopu ≈ 1.35 (≈ 44 %); barvy: merle jen na temeni a týlu, měděná líc a obočí,
     bílá lysina po hřbetu nosu přechází v bílou tlamu s pihami; mandlové oko šikmo; horní pysk přes spodní čelist */
  function profOutline(c, jaw) {
    /* lebka + čenich jedním tahem (bez švu) */
    c.moveTo(-0.95, 0.05);
    c.bezierCurveTo(-1.0, 0.55, -0.6, 0.86, -0.1, 0.88);          /* týl → temeno (ploché) */
    c.bezierCurveTo(0.3, 0.88, 0.55, 0.72, 0.72, 0.5);              /* čelo → stop */
    c.bezierCurveTo(0.85, 0.36, 1.3, 0.3, 1.86, 0.17);              /* hřbet nosu */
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
    /* velké ucho, široká základna, zakulacená špička; back = sklopení dozadu (rad) */
    c.save(); c.translate(x, y); c.rotate(0.12 + back * 0.9);
    c.beginPath(); c.moveTo(-0.42, 0); c.bezierCurveTo(-0.5, 0.55, -0.32, 1.0, -0.12, 1.22); c.quadraticCurveTo(-0.02, 1.32, 0.06, 1.2);
    c.bezierCurveTo(0.22, 0.9, 0.42, 0.45, 0.4, 0); c.closePath();
    if (pass === 0) { c.lineWidth = 0.16; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill(); c.restore(); return; }
    c.fillStyle = far ? MC.earBack : MC.merle; c.fill();
    if (!far) {
      c.fillStyle = MC.earBack; c.beginPath(); c.moveTo(-0.42, 0); c.bezierCurveTo(-0.5, 0.55, -0.32, 1.0, -0.12, 1.22); c.quadraticCurveTo(-0.2, 0.8, -0.22, 0.05); c.closePath(); c.fill();
      c.fillStyle = MC.tan; c.beginPath(); c.moveTo(0.4, 0); c.bezierCurveTo(0.42, 0.4, 0.25, 0.8, 0.1, 1.1); c.quadraticCurveTo(0.2, 0.6, 0.22, 0.02); c.closePath(); c.fill();
      /* chmýří u kořene */
    }
    c.restore();
  }
  function profileHead(c, P, MC, pass) {
    var jaw = Math.max(0, P.mouth - 0.05) * 1.1, i;
    var eb = -0.35 - P.earN * 0.55;                  /* uši: vzpřímené, při rychlosti/letu sklopené dozadu */
    if (pass === 0) {
      profEar(c, -0.05, 0.72, eb - 0.05, MC, true, 0); profEar(c, -0.42, 0.66, eb, MC, false, 0);
      c.beginPath(); profOutline(c, jaw); c.lineWidth = 0.16; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill();
      return;
    }
    profEar(c, -0.05, 0.72, eb - 0.05, MC, true, 1);      /* vzdálené ucho vykukuje */
    /* otevřená tlama: tmavý vnitřek + jazyk mezi pyskem a čelistí */
    c.beginPath(); profOutline(c, jaw); c.fillStyle = MC.merle; c.fill();
    c.save(); c.beginPath(); profOutline(c, jaw); c.clip();
    /* temeno a týl: šedomodrý merle, tmavé roztrhané skvrny jen nahoře a vzadu */
    c.fillStyle = MC.crown; c.beginPath(); ell(c, -0.2, 0.66, 0.75, 0.26, 0.08); c.fill();
    c.fillStyle = MC.merleD; c.beginPath(); torn(c, -0.55, 0.52, 0.24, 0.14, 1); torn(c, 0.12, 0.8, 0.16, 0.07, 2); torn(c, -0.85, 0.1, 0.13, 0.2, 3); torn(c, -0.28, 0.3, 0.1, 0.07, 4); c.fill();
    c.fillStyle = MC.blot; c.beginPath(); torn(c, 0.3, 0.84, 0.13, 0.06, 7); c.fill();
    c.fillStyle = MC.speck; c.beginPath(); torn(c, -0.15, 0.74, 0.06, 0.045, 5); torn(c, -0.68, 0.34, 0.05, 0.045, 6); c.fill();
    /* měď: líc pod okem až ke koutku a obočí — měkký okraj (dvě vrstvy) */
    c.fillStyle = MC.tan;
    for (var lay = 0; lay < 2; lay++) {
      var g = lay ? 1 : 1.12; c.globalAlpha = lay ? 1 : 0.45;
      c.beginPath(); c.moveTo(0.48 + (0.1 - 0.48) * g, 0.08); c.bezierCurveTo(0.35, 0.1 * g, 0.72, 0.04 * g, 0.95, -0.02);
      c.bezierCurveTo(0.98 + 0.04 * (g - 1), -0.28 * g, 0.85, -0.46 * g, 0.62, -0.5 * g); c.bezierCurveTo(0.35, -0.55 * g, 0.12, -0.42 * g, 0.02 - 0.1 * (g - 1), -0.2);
      c.closePath(); c.fill();
      c.beginPath(); ell(c, 0.47, 0.45, 0.17 * g, 0.075 * g, -0.3); c.fill();
    }
    c.globalAlpha = 1;
    /* tmavá břidlicová maska kolem modrého oka: nahoru ke kořeni ucha a dolů po líci jako pruh */
    c.fillStyle = MC.mask; c.beginPath();
    c.moveTo(0.72, 0.28); c.bezierCurveTo(0.68, 0.42, 0.45, 0.42, 0.2, 0.52); c.bezierCurveTo(0.0, 0.6, -0.2, 0.55, -0.22, 0.42);
    c.bezierCurveTo(-0.05, 0.3, 0.12, 0.2, 0.18, 0.05); c.bezierCurveTo(0.2, -0.12, 0.15, -0.3, 0.1, -0.42); c.bezierCurveTo(0.22, -0.36, 0.3, -0.15, 0.32, 0.04);
    c.bezierCurveTo(0.4, 0.1, 0.62, 0.08, 0.72, 0.28); c.closePath(); c.fill();
    /* bílá lysina po hřbetu nosu a bílá tlama */
    c.fillStyle = MC.white; c.beginPath();
    c.moveTo(0.42, 0.86); c.bezierCurveTo(0.6, 0.72, 0.7, 0.58, 0.8, 0.46); c.bezierCurveTo(1.0, 0.33, 1.5, 0.27, 2.2, 0.15);
    c.lineTo(2.2, -1.5); c.lineTo(0.95, -1.5); c.bezierCurveTo(0.92, -0.62, 1.0, -0.3, 1.05, -0.1); c.bezierCurveTo(1.0, 0.12, 0.82, 0.3, 0.72, 0.44); c.bezierCurveTo(0.6, 0.6, 0.48, 0.76, 0.36, 0.88); c.closePath(); c.fill();
    c.beginPath(); ell(c, 0.15, -0.88, 0.95, 0.24, 0); c.fill();
    /* pihy na tlamě (růžovo-šedé) a vousky */
    c.fillStyle = MC.tick; c.beginPath();
    for (i = 0; i < 34; i++) { var u = hash(i, 51), v = hash(i, 52); if (hash(i, 53) > 0.35 + 0.65 * u) continue; var px = 1.05 + u * 0.95, py = 0.2 - v * 0.62 - (px - 1.05) * 0.06; c.moveTo(px + 0.024, py); c.arc(px, py, 0.014 + 0.012 * hash(i, 54), 0, 6.2832); }
    c.fill();
    c.fillStyle = MC.speck; c.beginPath(); for (i = 0; i < 4; i++) { c.moveTo(1.55 + i * 0.08 + 0.02, -0.3 - (i % 2) * 0.07); c.arc(1.55 + i * 0.08, -0.3 - (i % 2) * 0.07, 0.02, 0, 6.2832); } c.fill();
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
    c.beginPath(); c.moveTo(1.98, -0.3); c.bezierCurveTo(1.9, -0.48, 1.6, -0.55, 1.3, -0.52); c.bezierCurveTo(1.05, -0.5, 0.85, -0.42, 0.72, -0.3);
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
      c.beginPath(); c.arc(0, -0.01, er * 0.82 + 0.05, 0.4, 2.7); c.lineWidth = 0.035; c.strokeStyle = MC.eye; c.stroke();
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
    if (P.turn < -0.1) { profileHead(c, P, MC, pass); return; }
    TH = 0.88 * (1 - P.turn);
    var st = Math.sin(TH), ct = Math.cos(TH); ct0 = ct;
    /* tlama */
    pj(0, -0.3 - 0.2 * ct * ct, 0.55); MZ.bx = PR.x; MZ.by = PR.y; MZ.rb = 0.47 - 0.15 * ct * ct;
    var L = 0.98; MZ.tx = MZ.bx + L * st; MZ.ty = MZ.by - 0.2 * L * st - 0.88 * ct * ct; MZ.rt = 0.33 - 0.02 * ct;
    var farL = 0.88, nearL = -0.88;              /* uši: daleké (vpravo při 3/4), blízké */
    if (pass === 0) {
      /* krk: hladký bílý přechod do hrudi (krátká srst, žádné chomáče) */
      c.beginPath(); ell(c, -0.15 * st, -0.95, 0.7 - 0.15 * st, 0.5, 0); c.fillStyle = MC.white; c.fill();
      earDraw(c, farL, P.earF, MC, 0, 0.55, 0.7); earDraw(c, nearL, P.earN, MC, 0, 0.12, 0);
      c.beginPath(); skullPath(c); muzzleShape(c, st, ct);
      c.lineWidth = 0.16; c.strokeStyle = MC.line; c.stroke(); c.fillStyle = MC.line; c.fill();
      if (P.mouth > 0.05) { c.beginPath(); jawPath(c, P, st, ct); c.lineWidth = 0.16; c.stroke(); c.fill(); }
      return;
    }
    if (pj(farL, 0.66, 1) < 0.35) earDraw(c, farL, P.earF, MC, 1, 0.55, 0.7);
    /* spodní čelist + jazyk (za tlamou) */
    if (P.mouth > 0.05) mouthDraw(c, P, MC, st, ct);
    /* lebka */
    c.beginPath(); skullPath(c); c.fillStyle = MC.merle; c.fill();
    c.save(); c.beginPath(); skullPath(c); c.clip();
    /* temeno: šedomodrý merle, tmavé roztrhané skvrny; téměř černá skvrna nahoře uprostřed, kde začíná lysina */
    c.fillStyle = MC.crown; c.beginPath(); spot(c, -0.05, 0.85, 1, 0.65, 0.3, 0); c.fill();
    var i; c.fillStyle = MC.merleD; c.beginPath();
    for (i = 0; i < FLECK.length; i += 4) { if (pj(FLECK[i], FLECK[i + 1], 1) > -0.1) torn(c, PR.x, PR.y, FLECK[i + 2] * 1.5 * (0.4 + 0.6 * Math.max(0, PR.z)), FLECK[i + 3] * 1.5, i); }
    c.fill();
    c.fillStyle = MC.blot; c.beginPath(); if (pj(0.05, 1.12, 1) > 0) torn(c, PR.x, PR.y, 0.26 * (0.5 + 0.5 * PR.z), 0.11, 9); c.fill();
    /* měď: obočí nad oběma očima, pás pod očima, líce vedle čenichu; u jantarového oka (její levé) víc mědi */
    c.fillStyle = MC.tan; c.beginPath();
    spot(c, 0.45, 0.02, 1, 0.42, 0.5, -0.2); spot(c, 0.75, -0.25, 1, 0.3, 0.45, 0);
    spot(c, -0.5, -0.35, 1, 0.34, 0.42, 0.3); spot(c, -0.35, -0.08, 1, 0.22, 0.12, 0);
    c.fill();
    c.fillStyle = MC.merleL; c.beginPath(); spot(c, 0.82, 0.25, 1, 0.14, 0.18, 0); spot(c, 0.6, -0.15, 1, 0.07, 0.06, 0); c.fill();
    /* tmavá břidlicová maska kolem modrého oka (její pravé): nahoru k uchu a dolů po vnější líci jako pruh */
    c.fillStyle = MC.mask; c.beginPath();
    spot(c, -0.45, 0.15, 1, 0.24, 0.22, 0); spot(c, -0.7, 0.45, 1, 0.2, 0.26, 0.4); spot(c, -0.82, 0.0, 1, 0.13, 0.3, 0); spot(c, -0.9, -0.32, 1, 0.1, 0.24, 0);
    c.fill();
    var pb = P.puppy || 0; c.fillStyle = MC.tan; c.beginPath(); spot(c, -0.4, 0.38 + 0.06 * pb, 1, 0.16, 0.08, 0.25 - 0.55 * pb); spot(c, 0.4, 0.38 + 0.06 * pb, 1, 0.19, 0.09, -0.25 + 0.55 * pb); c.fill();
    /* lysina: široká na čele, zúžená mezi očima, pak po celém hřbetu nosu a rozšíření do tlamy */
    c.fillStyle = MC.white; c.beginPath();
    var i2, lat;
    for (i2 = 0; i2 <= 10; i2++) { lat = 1.02 - i2 * 0.14; pj(-blazeW(lat), lat, 1.0); if (i2 === 0) c.moveTo(PR.x, PR.y); else c.lineTo(PR.x, PR.y); }
    for (i2 = 10; i2 >= 0; i2--) { lat = 1.02 - i2 * 0.14; pj(blazeW(lat) * 1.08, lat, 1.0); c.lineTo(PR.x, PR.y); }
    c.closePath(); c.fill();
    c.fillStyle = MC.tick; c.beginPath(); for (i = 0; i < 9; i++) { pj((hash(i, 31) - 0.5) * 0.2, -0.05 - hash(i, 32) * 0.35, 1); c.moveTo(PR.x + 0.02, PR.y); c.arc(PR.x, PR.y, 0.016 + 0.01 * hash(i, 33), 0, 6.2832); } c.fill();
    c.restore();
    if (pj(farL, 0.66, 1) >= 0.35) earDraw(c, farL, P.earF, MC, 1, 0.55, 0.7);
    earDraw(c, nearL, P.earN, MC, 1, 0.12, 0);
    /* oči (dalekou může překrýt tlama) */
    if (st > 0.3) { eyeAt(c, 0.42, P, MC); } else { eyeAt(c, 0.42, P, MC); eyeAt(c, -0.42, P, MC); }
    /* tlama: bílá, s tečkováním (vousky) */
    c.beginPath(); muzzleShape(c, st, ct); c.fillStyle = MC.tan; c.fill();
    c.save(); c.beginPath(); muzzleShape(c, st, ct); c.clip();
    c.fillStyle = MC.mask; c.beginPath(); ell(c, MZ.bx - 0.42 * ct - 0.2 * st, MZ.by + 0.05, 0.12, 0.3, 0.2); c.fill();
    c.fillStyle = MC.white; c.beginPath(); capsule(c, MZ.bx + 0.06 * st, MZ.by + 0.1, MZ.rb * (0.62 + 0.25 * st), MZ.tx, MZ.ty, MZ.rt * 1.02); c.fill();
    c.fillStyle = MC.whiteS; c.beginPath(); ell(c, (MZ.bx + MZ.tx) / 2, MZ.ty - MZ.rt * 0.85, 0.6, 0.16, 0); c.fill();
    /* husté šedohnědé tečkování: víc k nosu a po stranách */
    c.fillStyle = MC.tick; c.beginPath();
    for (i = 0; i < 46; i++) {
      var u = hash(i, 41), v = hash(i, 42), side = (v - 0.5) * 2, dens = 0.35 + 0.65 * Math.max(u, Math.abs(side));
      if (hash(i, 43) > dens) continue;
      var px2 = MZ.bx + (MZ.tx - MZ.bx) * u + ct * side * (MZ.rb + (MZ.rt - MZ.rb) * u) * 0.92, py2 = MZ.by + (MZ.ty - MZ.by) * u + (1 - ct) * side * 0.12 + 0.05;
      var rr2 = 0.014 + 0.014 * hash(i, 44); c.moveTo(px2 + rr2, py2); c.arc(px2, py2, rr2, 0, 6.2832);
    }
    c.fill();
    c.fillStyle = MC.speck; c.beginPath(); for (i = 0; i < 12; i++) { var u3 = 0.55 + hash(i, 45) * 0.4, s3 = (hash(i, 46) - 0.5) * 1.8; var px3 = MZ.bx + (MZ.tx - MZ.bx) * u3 + ct * s3 * MZ.rt, py3 = MZ.by + (MZ.ty - MZ.by) * u3 + 0.03; c.moveTo(px3 + 0.017, py3); c.arc(px3, py3, 0.017, 0, 6.2832); } c.fill();
    c.restore();
    if (st > 0.3) eyeAt(c, -0.42, P, MC);
    /* nos (játrový) */
    var nx = MZ.tx + st * (MZ.rt * 0.62), ny = MZ.ty + MZ.rt * 0.42 + 0.06 * ct, nw = 0.3 + 0.08 * ct - 0.06 * st, nh = 0.22 + 0.04 * ct;
    c.beginPath(); c.moveTo(nx - nw, ny + nh * 0.35); c.quadraticCurveTo(nx - nw * 0.95, ny + nh, nx, ny + nh * 0.95); c.quadraticCurveTo(nx + nw * 0.95, ny + nh, nx + nw, ny + nh * 0.35);
    c.quadraticCurveTo(nx + nw * 0.5, ny - nh * 0.7, nx, ny - nh * 0.75); c.quadraticCurveTo(nx - nw * 0.5, ny - nh * 0.7, nx - nw, ny + nh * 0.35); c.closePath();
    c.fillStyle = MC.nose; c.fill();
    c.beginPath(); ell(c, nx - nw * 0.25, ny + nh * 0.5, nw * 0.35, nh * 0.22, 0); c.fillStyle = MC.noseL; c.fill();
    c.fillStyle = MC.line; c.beginPath(); ell(c, nx - nw * 0.45 * ct + 0.08 * st, ny - nh * 0.05, nw * 0.2, nh * 0.15, 0.5); if (ct > 0.5) ell(c, nx + nw * 0.45, ny - nh * 0.05, nw * 0.2, nh * 0.15, -0.5); c.fill();
    /* ústa zavřená: od nosu dolů a k blízkému koutku */
    if (P.mouth <= 0.05) {
      var my2 = MZ.ty - MZ.rt * 0.62;
      c.beginPath(); c.moveTo(nx, ny - nh * 0.7); c.lineTo(nx, my2 + 0.02);
      c.quadraticCurveTo(nx - 0.1 * ct - 0.15 * st, my2 - 0.05, nx - 0.2 * ct - 0.4 * st, my2 + 0.03);
      if (st < 0.5) { c.moveTo(nx, my2 + 0.02); c.quadraticCurveTo(nx + 0.1 * ct, my2 - 0.05, nx + 0.2 * ct, my2 + 0.03); }
      c.lineWidth = 0.04; c.strokeStyle = MC.line; c.stroke();
    } else {
      c.beginPath(); c.moveTo(nx, ny - nh * 0.7); c.lineTo(nx, ny - nh * 1.35); c.lineWidth = 0.05; c.strokeStyle = MC.line; c.stroke();
    }
  }
  /* otevřená tlama: tmavý otvor, spodní čelist a jazyk — kreslí se PŘED tlamou (tlama je překryje shora) */
  function jawPath(c, P, st, ct) {
    var drop = 0.42 * P.mouth, cx = MZ.tx - st * 0.12, cy = MZ.ty - MZ.rt * 0.6;
    var wl = 0.4 + 0.25 * ct;
    c.moveTo(MZ.bx - 0.25 * ct - 0.1, MZ.by - MZ.rb * 0.4);
    c.quadraticCurveTo(cx - wl, cy - drop * 1.1, cx, cy - drop);
    c.quadraticCurveTo(cx + wl * ct + 0.1, cy - drop * 0.9, MZ.tx + st * MZ.rt * 0.5, cy + 0.05);
    c.lineTo(MZ.bx, MZ.by); c.closePath();
  }
  function mouthDraw(c, P, MC, st, ct) {
    c.beginPath(); jawPath(c, P, st, ct); c.fillStyle = MC.mouth; c.fill();
    var drop = 0.42 * P.mouth, cx = MZ.tx - st * 0.12, cy = MZ.ty - MZ.rt * 0.6;
    if (P.tongue > 0.02) {
      var tl = 0.2 + P.tongue * 0.75, tw2 = 0.2 + 0.06 * ct, tx = cx + 0.02 - st * 0.04, ty = cy - drop * 0.35;
      c.beginPath(); c.moveTo(tx - tw2, ty + 0.05); c.quadraticCurveTo(tx - tw2 * 1.1, ty - tl * 0.85, tx, ty - tl);
      c.quadraticCurveTo(tx + tw2 * 1.1, ty - tl * 0.85, tx + tw2, ty + 0.05); c.closePath(); c.fillStyle = MC.tongue; c.fill();
      c.beginPath(); c.moveTo(tx, ty); c.lineTo(tx, ty - tl * 0.6); c.lineWidth = 0.04; c.strokeStyle = MC.tongueD; c.stroke();
    }
    /* bílá brada (spodní čelist) */
    c.beginPath(); ell(c, cx - 0.05 * st, cy - drop - 0.02, 0.3 + 0.1 * ct, 0.13, 0); c.fillStyle = MC.white; c.fill();
  }

  /* ======================================================================
     4) KRESBA — vše se kreslí jednou do offscreen sprajtů (při mountu / změně velikosti),
        hlavní snímek pak jen skládá drawImage. Souřadnice patra: střed = 0, y dolů, šířka 1 u.
     ====================================================================== */
  var LINE = '#3E2C26', CREAM = '#FAF5EF', ROSE = '#BE4668', INK = '#2B1E22', GOLD = '#E8B23A';
  var FRAME = '#FBF6EE';
  var PALS = {
    cream: { body: '#F4E9DA', light: '#FFF8EE', shade: '#DFCDB8', slab: '#C9B49C', trim: ROSE, acc: ROSE, shut: '#E59AA8' },
    rose: { body: '#C9566F', light: '#DA7088', shade: '#AC435B', slab: '#8F3349', trim: CREAM, acc: '#F4C3CB', shut: '#F2D5DA' },
    ink: { body: '#3D2D33', light: '#524047', shade: '#2E2126', slab: '#22171A', trim: GOLD, acc: ROSE, shut: '#6C5660' },
    sage: { body: '#A6C09A', light: '#BED3B2', shade: '#89A57E', slab: '#718C67', trim: CREAM, acc: ROSE, shut: '#E8F0DF' },
    butter: { body: '#F1CF80', light: '#F9E2A7', shade: '#DBB466', slab: '#C29B4E', trim: CREAM, acc: ROSE, shut: '#C9566F' },
    sky: { body: '#9AB7D3', light: '#B5CBE1', shade: '#7E9CBB', slab: '#6784A3', trim: CREAM, acc: GOLD, shut: '#F3F7FB' },
    terra: { body: '#D98A6A', light: '#E7A486', shade: '#C07052', slab: '#A35B41', trim: CREAM, acc: LINE, shut: '#F6E2D6' },
    blush: { body: '#F1C0C5', light: '#F9D5D8', shade: '#DDA3AA', slab: '#C98A93', trim: CREAM, acc: ROSE, shut: '#BE4668' },
    lav: { body: '#B6A8D4', light: '#CBC0E3', shade: '#998ABC', slab: '#8172A5', trim: CREAM, acc: GOLD, shut: '#F1EDF8' }
  };
  /* typy pater: [návrh, paleta] — návrhy: 0 okna s okenicemi, 1 balkon, 2 kulatá okna, 3 markýzy, 4 zahrada, 5 cihly s oblouky */
  var TYPES = [[0, 'cream'], [0, 'rose'], [1, 'blush'], [1, 'sage'], [2, 'sky'], [2, 'ink'], [3, 'butter'], [3, 'cream'], [4, 'sage'], [4, 'terra'], [5, 'terra'], [5, 'rose'], [0, 'lav'], [3, 'ink'], [1, 'butter'], [2, 'lav']];
  /* čtvrti po 8 patrech: každá má svou sadu typů */
  var DISTRICTS = [[0, 2, 6, 8], [1, 4, 7, 9], [3, 5, 10, 6], [11, 12, 2, 14], [13, 15, 8, 0], [9, 1, 12, 7], [4, 10, 14, 3], [5, 11, 15, 13]];
  /* okna pro obyvatele: [x, y, tvar 0 obdélník / 1 kolo] (střed skla v souřadnicích patra); sklo 0.2 × 0.24, kolo ⌀ 0.22 */
  var GW = 0.2, GH = 0.24, GR = 0.11, GY = -0.025;
  var SLOTS = [
    [[-0.3, GY, 0], [0, GY, 0], [0.3, GY, 0]],
    [[-0.31, GY, 0], [0.31, GY, 0]],
    [[-0.3, GY, 1], [0, GY, 1], [0.3, GY, 1]],
    [[-0.3, GY + 0.02, 0], [0, GY + 0.02, 0], [0.3, GY + 0.02, 0]],
    [[-0.31, GY, 0], [0.31, GY, 0]],
    [[-0.3, GY + 0.025, 0], [0, GY + 0.025, 0], [0.3, GY + 0.025, 0]]
  ];
  var LOBBY_SLOTS = [];

  function mkCv(w, h) { var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.ceil(w)); cv.height = Math.max(1, Math.ceil(h)); return cv; }
  /* sprajt: plátno + kotva (v u) + měřítko k px/u */
  function Spr(wu, hu, ax, ay, k) { this.cv = mkCv(wu * k, hu * k); this.w = wu; this.h = hu; this.ax = ax; this.ay = ay; this.k = k; this.c = this.cv.getContext('2d'); this.c.setTransform(k, 0, 0, k, ax * k, ay * k); this.c.lineJoin = 'round'; this.c.lineCap = 'round'; }
  function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.arcTo(x + w, y, x + w, y + r, r); c.lineTo(x + w, y + h - r); c.arcTo(x + w, y + h, x + w - r, y + h, r); c.lineTo(x + r, y + h); c.arcTo(x, y + h, x, y + h - r, r); c.lineTo(x, y + r); c.arcTo(x, y, x + r, y, r); c.closePath(); }
  function fillStroke(c, f, lw, sc) { c.fillStyle = f; c.fill(); if (lw) { c.lineWidth = lw; c.strokeStyle = sc || LINE; c.stroke(); } }
  function hexRgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
  function mixHex(a, b, t) { var A = hexRgb(a), B = hexRgb(b); return 'rgb(' + Math.round(A[0] + (B[0] - A[0]) * t) + ',' + Math.round(A[1] + (B[1] - A[1]) * t) + ',' + Math.round(A[2] + (B[2] - A[2]) * t) + ')'; }
  var LW = 0.02;   /* tloušťka obrysu (u) */

  /* sklo: tmavé s odleskem, nebo rozsvícené */
  function glass(c, x, y, w, h, lit, round) {
    var g = c.createLinearGradient(0, y - h / 2, 0, y + h / 2);
    if (lit) { g.addColorStop(0, '#FFEDB5'); g.addColorStop(1, '#F4BE6C'); } else { g.addColorStop(0, '#63789A'); g.addColorStop(1, '#34405E'); }
    c.beginPath(); if (round) c.arc(x, y, w / 2, 0, 6.2832); else c.rect(x - w / 2, y - h / 2, w, h); c.fillStyle = g; c.fill();
    c.save(); c.clip();
    c.globalAlpha = lit ? 0.35 : 0.22; c.fillStyle = '#FFFFFF';
    c.beginPath(); c.moveTo(x - w / 2, y + h * 0.1); c.lineTo(x - w / 2 + w * 0.42, y - h / 2); c.lineTo(x - w / 2 + w * 0.62, y - h / 2); c.lineTo(x - w / 2, y + h * 0.42); c.closePath(); c.fill();
    c.globalAlpha = 1; c.restore();
  }
  function mullion(c, x, y, w, h) { c.beginPath(); c.moveTo(x, y - h / 2); c.lineTo(x, y + h / 2); c.moveTo(x - w / 2, y - h * 0.08); c.lineTo(x + w / 2, y - h * 0.08); c.lineWidth = 0.018; c.strokeStyle = FRAME; c.stroke(); }
  function window1(c, x, y, lit, P, opt) {
    opt = opt || 0;
    if (opt & 1) { /* okenice */
      for (var sd = -1; sd <= 1; sd += 2) {
        c.beginPath(); rr(c, x + sd * (GW / 2 + 0.03) - 0.025, y - GH / 2 - 0.01, 0.05, GH + 0.02, 0.008); fillStroke(c, P.shut, LW * 0.7);
        c.beginPath(); for (var q = 0; q < 5; q++) { var yy = y - GH / 2 + 0.03 + q * 0.045; c.moveTo(x + sd * (GW / 2 + 0.03) - 0.016, yy); c.lineTo(x + sd * (GW / 2 + 0.03) + 0.016, yy); } c.lineWidth = 0.008; c.strokeStyle = 'rgba(62,44,38,.35)'; c.stroke();
      }
    }
    c.beginPath(); rr(c, x - GW / 2 - 0.022, y - GH / 2 - 0.022, GW + 0.044, GH + 0.044, 0.02); fillStroke(c, FRAME, LW * 0.8);
    glass(c, x, y, GW, GH, lit, false);
    if (lit && (opt & 4)) { /* záclonky */
      c.fillStyle = 'rgba(255,255,255,.75)';
      c.beginPath(); c.moveTo(x - GW / 2, y - GH / 2); c.lineTo(x - GW * 0.12, y - GH / 2); c.quadraticCurveTo(x - GW * 0.3, y, x - GW / 2, y + GH * 0.3); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(x + GW / 2, y - GH / 2); c.lineTo(x + GW * 0.12, y - GH / 2); c.quadraticCurveTo(x + GW * 0.3, y, x + GW / 2, y + GH * 0.3); c.closePath(); c.fill();
    }
    mullion(c, x, y, GW, GH);
    c.beginPath(); c.rect(x - GW / 2, y - GH / 2, GW, GH); c.lineWidth = LW * 0.6; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); rr(c, x - GW / 2 - 0.04, y + GH / 2 + 0.012, GW + 0.08, 0.032, 0.01); fillStroke(c, FRAME, LW * 0.7);
    if (opt & 2) { /* truhlík s kytkami */
      c.beginPath(); rr(c, x - GW / 2 + 0.005, y + GH / 2 + 0.042, GW - 0.01, 0.045, 0.01); fillStroke(c, P.acc === LINE ? '#8C5E50' : '#9C6B4E', LW * 0.6);
      var cols = ['#F2A28B', ROSE, '#F2C744', '#FFFFFF', '#E58A9B'];
      for (var i = 0; i < 6; i++) { var fx = x - GW / 2 + 0.02 + i * (GW - 0.04) / 5, fy = y + GH / 2 + 0.036 - (i % 2) * 0.012; c.beginPath(); c.arc(fx, fy + 0.006, 0.02, 0, 6.2832); c.fillStyle = '#6E9A5B'; c.fill(); c.beginPath(); c.arc(fx, fy, 0.014, 0, 6.2832); fillStroke(c, cols[(i + Math.round(x * 10)) % 5], 0.006); }
    }
  }
  function roundWin(c, x, y, lit, P) {
    c.beginPath(); c.arc(x, y, GR + 0.03, 0, 6.2832); fillStroke(c, FRAME, LW * 0.8);
    glass(c, x, y, GR * 2, GR * 2, lit, true);
    c.beginPath(); c.arc(x, y, GR, 0, 6.2832); c.lineWidth = LW * 0.6; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); for (var a = 0; a < 8; a++) { var aa = a * 0.785 + 0.39; c.moveTo(x + Math.cos(aa) * (GR + 0.017) + 0.006, y + Math.sin(aa) * (GR + 0.017)); c.arc(x + Math.cos(aa) * (GR + 0.017), y + Math.sin(aa) * (GR + 0.017), 0.006, 0, 6.2832); } c.fillStyle = 'rgba(62,44,38,.45)'; c.fill();
  }
  function floorBody(c, P, bricks) {
    var h2 = FH / 2;
    c.beginPath(); c.rect(-0.5, -h2, 1, FH); c.fillStyle = P.body; c.fill();
    if (bricks) {
      c.fillStyle = P.shade; c.globalAlpha = 0.55;
      for (var r = 0; r < 9; r++) { var yy = -h2 + 0.07 + r * 0.05, off = (r % 2) * 0.045; for (var q = -1; q < 12; q++) { var xx = -0.5 + off + q * 0.09; if (xx > 0.49 || xx + 0.07 < -0.49) continue; c.fillRect(Math.max(-0.49, xx), yy, Math.min(0.07, 0.49 - Math.max(-0.49, xx)), 0.012); } }
      c.globalAlpha = 1;
    }
    c.fillStyle = P.light; c.fillRect(-0.5, -h2 + 0.05, 0.032, FH - 0.09);
    c.fillStyle = P.shade; c.fillRect(0.5 - 0.045, -h2 + 0.05, 0.045, FH - 0.09);
    c.fillStyle = P.slab; c.fillRect(-0.5, h2 - 0.042, 1, 0.042);
    c.beginPath(); c.rect(-0.5, -h2, 1, FH); c.lineWidth = LW; c.strokeStyle = LINE; c.stroke();
    /* římsa */
    c.beginPath(); rr(c, -0.518, -h2 - 0.014, 1.036, 0.06, 0.014); fillStroke(c, P.trim, LW * 0.9);
    c.fillStyle = 'rgba(255,255,255,.28)'; c.fillRect(-0.505, -h2 - 0.006, 1.01, 0.012);
  }
  /* jedno patro (typ t) do sprajtu */
  function drawFloor(c, t, rnd) {
    var d = TYPES[t][0], P = PALS[TYPES[t][1]], S = SLOTS[d], i, lit;
    floorBody(c, P, d === 5);
    if (d === 0) { for (i = 0; i < 3; i++) window1(c, S[i][0], S[i][1], rnd() < 0.35, P, 1 | (rnd() < 0.5 ? 2 : 0) | 4); }
    else if (d === 1) {
      for (i = 0; i < 2; i++) window1(c, S[i][0], S[i][1], rnd() < 0.35, P, 4);
      /* balkonové dveře + zábradlí s kytkami */
      var dx = 0, dw = 0.2, dt = GY - GH / 2, db = FH / 2 - 0.045;
      c.beginPath(); rr(c, dx - dw / 2 - 0.022, dt - 0.022, dw + 0.044, db - dt + 0.022, 0.02); fillStroke(c, FRAME, LW * 0.8);
      glass(c, dx, (dt + db) / 2, dw, db - dt, rnd() < 0.5, false); mullion(c, dx, (dt + db) / 2, dw, db - dt);
      c.beginPath(); c.rect(dx - dw / 2, dt, dw, db - dt); c.lineWidth = LW * 0.6; c.strokeStyle = LINE; c.stroke();
      var ry = 0.06, rx0 = -0.17, rx1 = 0.17;
      c.beginPath(); rr(c, rx0 - 0.02, db - 0.012, rx1 - rx0 + 0.04, 0.03, 0.01); fillStroke(c, P.trim === CREAM ? '#E9DED0' : P.trim, LW * 0.7);
      c.beginPath(); for (i = 0; i <= 8; i++) { var bx = rx0 + i * (rx1 - rx0) / 8; c.moveTo(bx, ry); c.lineTo(bx, db - 0.01); } c.lineWidth = 0.012; c.strokeStyle = LINE; c.stroke();
      c.beginPath(); rr(c, rx0 - 0.02, ry - 0.018, rx1 - rx0 + 0.04, 0.022, 0.01); fillStroke(c, FRAME, LW * 0.7);
      for (i = 0; i < 7; i++) { var fx = rx0 + 0.02 + i * 0.05, fy = ry - 0.03 - (i % 2) * 0.012; c.beginPath(); c.arc(fx, fy + 0.012, 0.024, 0, 6.2832); c.fillStyle = '#6E9A5B'; c.fill(); c.beginPath(); c.arc(fx, fy, 0.014, 0, 6.2832); fillStroke(c, ['#F2C744', ROSE, '#FFFFFF', '#F2A28B'][i % 4], 0.006); }
    } else if (d === 2) {
      c.fillStyle = P.light; c.globalAlpha = 0.6; c.fillRect(-0.48, GY + GR + 0.06, 0.96, 0.018); c.fillRect(-0.48, GY - GR - 0.07, 0.96, 0.012); c.globalAlpha = 1;
      for (i = 0; i < 3; i++) roundWin(c, S[i][0], S[i][1], rnd() < 0.35, P);
    } else if (d === 3) {
      for (i = 0; i < 3; i++) {
        var x = S[i][0], y = S[i][1]; window1(c, x, y, rnd() < 0.35, P, rnd() < 0.5 ? 2 : 0);
        /* markýza: pruhy + zoubky */
        var at = y - GH / 2 - 0.085, ab = y - GH / 2 - 0.02, aw = GW / 2 + 0.045;
        c.save(); c.beginPath(); c.moveTo(x - aw + 0.02, at); c.lineTo(x + aw - 0.02, at); c.lineTo(x + aw, ab); c.lineTo(x - aw, ab); c.closePath(); c.clip();
        for (var sq = 0; sq < 8; sq++) { c.fillStyle = sq % 2 ? CREAM : (P.acc === LINE || P.body === PALS.cream.body ? ROSE : P.acc === GOLD ? GOLD : ROSE); c.fillRect(x - aw + sq * aw * 2 / 7 - 0.01, at - 0.01, aw * 2 / 7 + 0.002, ab - at + 0.02); }
        c.restore();
        c.beginPath(); c.moveTo(x - aw + 0.02, at); c.lineTo(x + aw - 0.02, at); c.lineTo(x + aw, ab); c.lineTo(x - aw, ab); c.closePath(); c.lineWidth = LW * 0.7; c.strokeStyle = LINE; c.stroke();
        c.beginPath(); for (var z = 0; z < 7; z++) { var zx = x - aw + (z + 0.5) * aw * 2 / 7; c.moveTo(zx + aw / 7, ab); c.arc(zx, ab, aw / 7, 0, Math.PI); } c.fillStyle = z % 2 ? CREAM : ROSE; c.fillStyle = CREAM; c.fill(); c.lineWidth = LW * 0.5; c.stroke();
      }
    } else if (d === 4) {
      for (i = 0; i < 2; i++) window1(c, S[i][0], S[i][1], rnd() < 0.35, P, 4);
      /* zahrádka: velký truhlík s keři a popínavým břečťanem */
      c.beginPath(); rr(c, -0.16, 0.05, 0.32, 0.17, 0.02); fillStroke(c, '#9C6B4E', LW * 0.8);
      c.fillStyle = '#86593F'; c.fillRect(-0.15, 0.12, 0.3, 0.012);
      var greens = ['#5E8C4E', '#77A562', '#8DBB72'];
      for (i = 0; i < 9; i++) { var gx = -0.13 + (i % 5) * 0.065 + (i > 4 ? 0.03 : 0), gy = 0.04 - (i > 4 ? 0.07 : 0) - rnd() * 0.03; c.beginPath(); c.arc(gx, gy, 0.05 + rnd() * 0.02, 0, 6.2832); fillStroke(c, greens[i % 3], LW * 0.5); }
      for (i = 0; i < 5; i++) { c.beginPath(); c.arc(-0.12 + i * 0.06 + rnd() * 0.02, -0.05 + rnd() * 0.08, 0.015, 0, 6.2832); fillStroke(c, ['#F2C744', ROSE, '#FFFFFF'][i % 3], 0.006); }
      for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); for (i = 0; i < 6; i++) { var vx = sd * (0.465 - (i % 2) * 0.015), vy = -FH / 2 + 0.06 + i * 0.045; c.moveTo(vx + 0.022, vy); c.arc(vx, vy, 0.022, 0, 6.2832); } fillStroke(c, '#6E9A5B', LW * 0.5); }
      /* sedmikrásky na zábradlí */
    } else if (d === 5) {
      for (i = 0; i < 3; i++) {
        var ax = S[i][0], ay = S[i][1], top = ay - GH / 2;
        c.beginPath(); c.moveTo(ax - GW / 2 - 0.022, top); c.arc(ax, top, GW / 2 + 0.022, Math.PI, 0); c.closePath(); fillStroke(c, FRAME, LW * 0.8);
        c.beginPath(); c.moveTo(ax - GW / 2, top); c.arc(ax, top, GW / 2, Math.PI, 0); c.closePath(); c.fillStyle = '#4E5F80'; c.fill(); c.lineWidth = LW * 0.5; c.strokeStyle = LINE; c.stroke();
        c.beginPath(); c.moveTo(ax, top); c.lineTo(ax, top - GW / 2); c.moveTo(ax, top); c.lineTo(ax - GW * 0.36, top - GW * 0.36); c.moveTo(ax, top); c.lineTo(ax + GW * 0.36, top - GW * 0.36); c.lineWidth = 0.012; c.strokeStyle = FRAME; c.stroke();
        window1(c, ax, ay, rnd() < 0.35, P, 0);
      }
    }
  }
  /* přízemí (lobby) — stojí na ulici */
  function drawLobby(c) {
    var P = PALS.cream, h2 = FH / 2;
    floorBody(c, P, false);
    c.fillStyle = '#E9DCCB'; c.fillRect(-0.5, h2 - 0.12, 1, 0.08);
    /* výlohy */
    for (var sd = -1; sd <= 1; sd += 2) {
      var x = sd * 0.31;
      c.beginPath(); rr(c, x - 0.15, -0.12, 0.3, 0.3, 0.02); fillStroke(c, FRAME, LW * 0.8);
      glass(c, x, 0.03, 0.26, 0.26, true, false);
      c.beginPath(); c.rect(x - 0.13, -0.1, 0.26, 0.26); c.lineWidth = LW * 0.6; c.strokeStyle = LINE; c.stroke();
      /* kytky ve výloze */
      c.beginPath(); rr(c, x - 0.08, 0.1, 0.07, 0.06, 0.01); fillStroke(c, '#C9566F', LW * 0.5);
      c.beginPath(); c.arc(x - 0.045, 0.07, 0.045, 0, 6.2832); fillStroke(c, '#77A562', LW * 0.5);
      c.beginPath(); rr(c, x + 0.02, 0.06, 0.07, 0.1, 0.01); fillStroke(c, '#F4E9DA', LW * 0.5);
      c.beginPath(); c.arc(x + 0.055, 0.04, 0.03, 0, 6.2832); fillStroke(c, '#F2C744', LW * 0.5);
      /* markýza */
      c.save(); c.beginPath(); c.moveTo(x - 0.17, -0.2); c.lineTo(x + 0.17, -0.2); c.lineTo(x + 0.19, -0.13); c.lineTo(x - 0.19, -0.13); c.closePath(); c.clip();
      for (var q = 0; q < 9; q++) { c.fillStyle = q % 2 ? CREAM : ROSE; c.fillRect(x - 0.2 + q * 0.045, -0.21, 0.046, 0.09); }
      c.restore();
      c.beginPath(); c.moveTo(x - 0.17, -0.2); c.lineTo(x + 0.17, -0.2); c.lineTo(x + 0.19, -0.13); c.lineTo(x - 0.19, -0.13); c.closePath(); c.lineWidth = LW * 0.7; c.strokeStyle = LINE; c.stroke();
    }
    /* vchod */
    c.beginPath(); rr(c, -0.1, -0.17, 0.2, 0.42, 0.03); fillStroke(c, ROSE, LW * 0.9);
    c.beginPath(); rr(c, -0.075, -0.12, 0.15, 0.34, 0.02); fillStroke(c, '#8F2F4C', LW * 0.6);
    glass(c, 0, -0.04, 0.1, 0.12, true, false);
    c.beginPath(); c.arc(0.05, 0.08, 0.012, 0, 6.2832); fillStroke(c, GOLD, 0.006);
    /* srdíčko nad dveřmi */
    c.save(); c.translate(0, -0.2); c.scale(0.035, 0.035); heartPath(c); c.restore(); fillStroke(c, GOLD, LW * 0.6);
    c.beginPath(); rr(c, -0.15, h2 - 0.04, 0.3, 0.04, 0.01); fillStroke(c, '#D8CBB9', LW * 0.6);
  }
  function heartPath(c) { c.beginPath(); c.moveTo(0, 1); c.bezierCurveTo(-1.6, -0.1, -1.0, -1.4, 0, -0.55); c.bezierCurveTo(1.0, -1.4, 1.6, -0.1, 0, 1); c.closePath(); }
  /* střecha se zahrádkou, vodojemem a vlajkou se srdíčkem (kotva = spodní střed) */
  function drawRoof(c) {
    var y0 = 0;
    c.beginPath(); rr(c, -0.53, y0 - 0.09, 1.06, 0.09, 0.02); fillStroke(c, ROSE, LW);
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(-0.51, y0 - 0.08, 1.02, 0.014);
    /* zábradlí */
    c.beginPath(); for (var i = 0; i <= 14; i++) { var x = -0.5 + i / 14; c.moveTo(x, y0 - 0.09); c.lineTo(x, y0 - 0.2); } c.moveTo(-0.5, y0 - 0.2); c.lineTo(0.5, y0 - 0.2); c.lineWidth = 0.014; c.strokeStyle = LINE; c.stroke();
    /* vodojem */
    c.beginPath(); c.moveTo(0.18, y0 - 0.09); c.lineTo(0.22, y0 - 0.3); c.moveTo(0.38, y0 - 0.09); c.lineTo(0.34, y0 - 0.3); c.moveTo(0.2, y0 - 0.2); c.lineTo(0.36, y0 - 0.2); c.lineWidth = 0.018; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); rr(c, 0.16, y0 - 0.48, 0.24, 0.2, 0.04); fillStroke(c, '#C9956A', LW);
    c.fillStyle = '#B07C54'; c.fillRect(0.17, y0 - 0.42, 0.22, 0.015); c.fillRect(0.17, y0 - 0.35, 0.22, 0.015);
    c.beginPath(); c.moveTo(0.14, y0 - 0.47); c.lineTo(0.28, y0 - 0.56); c.lineTo(0.42, y0 - 0.47); c.closePath(); fillStroke(c, '#8F2F4C', LW);
    /* stromek v květináči a lavička */
    c.beginPath(); rr(c, -0.4, y0 - 0.2, 0.1, 0.11, 0.015); fillStroke(c, '#9C6B4E', LW * 0.8);
    c.beginPath(); c.arc(-0.35, y0 - 0.3, 0.09, 0, 6.2832); fillStroke(c, '#77A562', LW * 0.8);
    c.beginPath(); c.arc(-0.38, y0 - 0.33, 0.04, 0, 6.2832); c.fillStyle = '#8DBB72'; c.fill();
    c.beginPath(); rr(c, -0.2, y0 - 0.16, 0.22, 0.03, 0.01); fillStroke(c, GOLD, LW * 0.6);
    c.beginPath(); c.moveTo(-0.18, y0 - 0.13); c.lineTo(-0.18, y0 - 0.09); c.moveTo(0.0, y0 - 0.13); c.lineTo(0.0, y0 - 0.09); c.lineWidth = 0.014; c.stroke();
    /* stožár s vlajkou */
    c.beginPath(); c.moveTo(-0.06, y0 - 0.16); c.lineTo(-0.06, y0 - 0.78); c.lineWidth = 0.02; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); c.moveTo(-0.06, y0 - 0.77); c.quadraticCurveTo(0.06, y0 - 0.8, 0.16, y0 - 0.73); c.quadraticCurveTo(0.06, y0 - 0.68, -0.06, y0 - 0.64); c.closePath(); fillStroke(c, ROSE, LW * 0.7);
    c.save(); c.translate(0.04, y0 - 0.715); c.scale(0.022, 0.022); heartPath(c); c.restore(); c.fillStyle = CREAM; c.fill();
    c.beginPath(); c.arc(-0.06, y0 - 0.79, 0.018, 0, 6.2832); fillStroke(c, GOLD, 0.008);
  }
  /* hák jeřábu: kladka + hák (kotva = místo uchycení lana nahoře) */
  function drawHook(c) {
    c.beginPath(); rr(c, -0.1, 0, 0.2, 0.16, 0.04); fillStroke(c, GOLD, LW);
    c.fillStyle = '#C9922A'; c.fillRect(-0.09, 0.115, 0.18, 0.03);
    c.beginPath(); c.arc(0, 0.065, 0.045, 0, 6.2832); fillStroke(c, '#5C4A44', LW * 0.7);
    c.beginPath(); c.arc(0, 0.065, 0.015, 0, 6.2832); c.fillStyle = '#9C8A84'; c.fill();
    c.beginPath(); c.moveTo(-0.07, 0.035); c.lineTo(0.07, 0.035); c.lineWidth = 0.01; c.strokeStyle = 'rgba(255,255,255,.5)'; c.stroke();
    c.beginPath(); c.moveTo(0, 0.16); c.lineTo(0, 0.2); c.arc(-0.035, 0.24, 0.05, -0.9, 2.9, false); c.lineWidth = 0.028; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); c.moveTo(0, 0.16); c.lineTo(0, 0.2); c.arc(-0.035, 0.24, 0.05, -0.9, 2.9, false); c.lineWidth = 0.014; c.strokeStyle = '#A9A2A6'; c.stroke();
  }

  /* ---------- obyvatelé ---------- */
  var PEOPLE = [
    { skin: '#F2C9A8', hair: '#5C3A2A', style: 0, top: '#BE4668', leg: '#3F4A66', umb: 0 },
    { skin: '#E0A882', hair: '#2B1E22', style: 1, top: '#3F6C8F', leg: '#2B1E22', umb: 1 },
    { skin: '#F5D4B8', hair: '#D9A441', style: 2, top: '#4E8F6B', leg: '#6E595F', umb: 2 },
    { skin: '#C68B65', hair: '#2B1E22', style: 3, top: '#E8B23A', leg: '#3F4A66', umb: 3 },
    { skin: '#8D5B40', hair: '#1E1416', style: 4, top: '#7A6AA8', leg: '#2B1E22', umb: 4 },
    { skin: '#F2C9A8', hair: '#B9B2AE', style: 5, top: '#F2A28B', leg: '#6E595F', umb: 5 }
  ];
  var UMB = [[ROSE, CREAM], [GOLD, CREAM], ['#7FA8C4', CREAM], ['#7FB08F', CREAM], ['#F1C0C5', ROSE], [CREAM, ROSE]];
  var MISSI_ID = 6;
  function personHead(c, p, x, y, r, smile) {
    /* vlasy vzadu */
    if (p.style === 2) { c.beginPath(); c.ellipse(x, y + r * 0.5, r * 1.15, r * 1.25, 0, 0, 6.2832); fillStroke(c, p.hair, LW * 0.6); }
    if (p.style === 0) { c.beginPath(); c.arc(x, y - r * 1.05, r * 0.5, 0, 6.2832); fillStroke(c, p.hair, LW * 0.6); }
    c.beginPath(); c.arc(x, y, r, 0, 6.2832); fillStroke(c, p.skin, LW * 0.7);
    /* vlasy vpředu */
    c.beginPath();
    if (p.style === 3) { c.arc(x, y - r * 0.15, r * 1.04, Math.PI * 1.02, Math.PI * 1.98); c.lineTo(x + r * 1.5, y - r * 0.2); c.lineTo(x + r * 0.9, y - r * 0.2); c.closePath(); fillStroke(c, '#3F6C8F', LW * 0.6); }
    else if (p.style === 4) { for (var i = 0; i < 7; i++) { var a = Math.PI * (1.05 + i * 0.15); c.moveTo(x + Math.cos(a) * r * 0.95 + r * 0.32, y + Math.sin(a) * r * 0.95); c.arc(x + Math.cos(a) * r * 0.95, y + Math.sin(a) * r * 0.95, r * 0.32, 0, 6.2832); } fillStroke(c, p.hair, LW * 0.5); }
    else if (p.style === 5) { c.arc(x, y - r * 0.1, r * 1.02, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(x, y - r * 0.45, x - r * 0.98, y - r * 0.3); fillStroke(c, p.hair, LW * 0.6); }
    else { c.arc(x, y - r * 0.05, r * 1.04, Math.PI * 1.0, Math.PI * 2.0); c.quadraticCurveTo(x + r * 0.3, y - r * 0.55, x - r * 0.2, y - r * 0.35); c.quadraticCurveTo(x - r * 0.7, y - r * 0.4, x - r * 1.04, y - r * 0.05); fillStroke(c, p.hair, LW * 0.6); }
    /* obličej */
    c.fillStyle = INK; c.beginPath(); c.arc(x - r * 0.36, y + r * 0.1, r * 0.13, 0, 6.2832); c.arc(x + r * 0.36, y + r * 0.1, r * 0.13, 0, 6.2832); c.fill();
    if (p.style === 5) { c.beginPath(); c.arc(x - r * 0.36, y + r * 0.1, r * 0.28, 0, 6.2832); c.moveTo(x + r * 0.64, y + r * 0.1); c.arc(x + r * 0.36, y + r * 0.1, r * 0.28, 0, 6.2832); c.lineWidth = r * 0.08; c.strokeStyle = INK; c.stroke(); }
    c.fillStyle = 'rgba(232,120,130,.45)'; c.beginPath(); c.arc(x - r * 0.62, y + r * 0.42, r * 0.17, 0, 6.2832); c.arc(x + r * 0.62, y + r * 0.42, r * 0.17, 0, 6.2832); c.fill();
    c.beginPath(); c.arc(x, y + r * 0.3, r * (smile ? 0.32 : 0.22), 0.25, Math.PI - 0.25); c.lineWidth = r * 0.12; c.strokeStyle = INK; c.stroke();
  }
  /* obyvatel v okně (sprajt = přesně sklo; rozsvícené pozadí, osoba, příčky) */
  function drawOccupant(c, id, round, MC) {
    var w = round ? GR * 2 : GW, h = round ? GR * 2 : GH;
    c.save(); c.beginPath(); if (round) c.arc(0, 0, GR, 0, 6.2832); else c.rect(-w / 2, -h / 2, w, h); c.clip();
    var g = c.createLinearGradient(0, -h / 2, 0, h / 2); g.addColorStop(0, '#FFEFC0'); g.addColorStop(1, '#F6C16F'); c.fillStyle = g; c.fillRect(-w / 2, -h / 2, w, h);
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.arc(w * 0.22, -h * 0.28, w * 0.14, 0, 6.2832); c.fill();
    if (id === MISSI_ID) {
      c.save(); c.translate(0, h * 0.08); c.scale(0.06, -0.06);
      var P = new Pose(); P.turn = 1; P.earN = 0.35; P.earF = 0.35; P.mouth = 0.55; P.tongue = 0.7; P.eye = 1; P.happy = 0; headDraw(c, P, MC, 0); headDraw(c, P, MC, 1);
      c.restore();
      /* tlapky na parapetu */
      c.beginPath(); c.ellipse(-0.06, h / 2 - 0.006, 0.026, 0.018, 0, 0, 6.2832); c.moveTo(0.086, h / 2 - 0.006); c.ellipse(0.06, h / 2 - 0.006, 0.026, 0.018, 0, 0, 6.2832); fillStroke(c, MC.white, LW * 0.5, MC.line);
    } else {
      var p = PEOPLE[id];
      c.beginPath(); c.moveTo(-0.075, h / 2 + 0.01); c.quadraticCurveTo(-0.07, 0.03, 0, 0.03); c.quadraticCurveTo(0.07, 0.03, 0.075, h / 2 + 0.01); c.closePath(); fillStroke(c, p.top, LW * 0.6);
      personHead(c, p, 0, -0.012, 0.052, true);
      /* mávající ruka */
      c.beginPath(); c.moveTo(0.06, 0.06); c.quadraticCurveTo(0.09, 0.0, 0.075, -0.05); c.lineWidth = 0.022; c.strokeStyle = LINE; c.stroke(); c.lineWidth = 0.012; c.strokeStyle = p.skin; c.stroke();
      c.beginPath(); c.arc(0.075, -0.058, 0.017, 0, 6.2832); fillStroke(c, p.skin, LW * 0.4);
    }
    c.restore();
  }
  /* obyvatel na deštníku (kotva = rukojeť; deštník nahoře, postava visí dole) */
  function drawFlyer(c, id, MC) {
    var u = UMB[id === MISSI_ID ? 0 : PEOPLE[id].umb], R = 0.19;
    /* tyč */
    c.beginPath(); c.moveTo(0, 0.01); c.lineTo(0, -0.22); c.lineWidth = 0.016; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); c.arc(0.02, 0.01, 0.02, Math.PI, 0, true); c.lineWidth = 0.016; c.stroke();
    /* stříška */
    c.beginPath(); c.moveTo(-R, -0.2); c.bezierCurveTo(-R, -0.42, R, -0.42, R, -0.2);
    for (var i = 4; i > 0; i--) { var x1 = -R + (i - 1) * R / 2, xm = -R + (i - 0.5) * R / 2; c.quadraticCurveTo(xm, -0.24 + 0.0, x1, -0.2); }
    c.closePath(); c.fillStyle = u[0]; c.fill();
    c.save(); c.clip(); c.fillStyle = u[1];
    if (id % 2) { c.beginPath(); for (var d = 0; d < 9; d++) { var dx = -R + 0.03 + (d % 5) * 0.085, dy = -0.3 + Math.floor(d / 5) * 0.06; c.moveTo(dx + 0.018, dy); c.arc(dx, dy, 0.018, 0, 6.2832); } c.fill(); }
    else { c.beginPath(); c.moveTo(0, -0.4); c.quadraticCurveTo(-0.07, -0.3, -0.1, -0.2); c.lineTo(-0.02, -0.2); c.quadraticCurveTo(-0.01, -0.3, 0, -0.4); c.moveTo(0, -0.4); c.quadraticCurveTo(0.07, -0.3, 0.1, -0.2); c.lineTo(0.02, -0.2); c.quadraticCurveTo(0.01, -0.3, 0, -0.4); c.fill(); }
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-0.08, -0.32, 0.06, 0.025, -0.6, 0, 6.2832); c.fill();
    c.restore();
    c.beginPath(); c.moveTo(-R, -0.2); c.bezierCurveTo(-R, -0.42, R, -0.42, R, -0.2);
    for (i = 4; i > 0; i--) { x1 = -R + (i - 1) * R / 2; xm = -R + (i - 0.5) * R / 2; c.quadraticCurveTo(xm, -0.24, x1, -0.2); }
    c.closePath(); c.lineWidth = LW * 0.8; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); c.arc(0, -0.385, 0.014, 0, 6.2832); fillStroke(c, u[0], LW * 0.4);
    if (id === MISSI_ID) {
      /* Missi: tělíčko se zadními tlapkami, velká hlava pod rukojetí, přední tlapky drží rukojeť */
      c.beginPath(); c.ellipse(0, 0.29, 0.07, 0.07, 0, 0, 6.2832); fillStroke(c, MC.merle, LW * 0.6, MC.line);
      c.beginPath(); c.ellipse(0, 0.3, 0.045, 0.055, 0, 0, 6.2832); c.fillStyle = MC.white; c.fill();
      c.beginPath(); c.ellipse(-0.04, 0.355, 0.024, 0.02, 0.3, 0, 6.2832); c.moveTo(0.064, 0.355); c.ellipse(0.04, 0.355, 0.024, 0.02, -0.3, 0, 6.2832); fillStroke(c, MC.white, LW * 0.5, MC.line);
      c.save(); c.translate(0, 0.15); c.scale(0.095, -0.095);
      var P = new Pose(); P.turn = 1; P.mouth = 0.6; P.tongue = 0.8; P.earN = 0.3; P.earF = 0.3; headDraw(c, P, MC, 0); headDraw(c, P, MC, 1);
      c.restore();
      c.beginPath(); c.ellipse(-0.028, 0.02, 0.024, 0.028, 0, 0, 6.2832); c.moveTo(0.052, 0.02); c.ellipse(0.028, 0.02, 0.024, 0.028, 0, 0, 6.2832); fillStroke(c, MC.white, LW * 0.5, MC.line);
      return;
    }
    var p = PEOPLE[id];
    /* paže k rukojeti, tělo, nohy */
    c.beginPath(); c.moveTo(-0.02, 0.1); c.lineTo(0, 0.01); c.lineWidth = 0.034; c.strokeStyle = LINE; c.stroke(); c.lineWidth = 0.018; c.strokeStyle = p.top; c.stroke();
    c.beginPath(); c.arc(0, 0.008, 0.017, 0, 6.2832); fillStroke(c, p.skin, LW * 0.4);
    c.beginPath(); c.moveTo(-0.03, 0.24); c.lineTo(-0.04, 0.32); c.moveTo(0.02, 0.24); c.lineTo(0.035, 0.31); c.lineWidth = 0.034; c.strokeStyle = LINE; c.stroke(); c.lineWidth = 0.018; c.strokeStyle = p.leg; c.stroke();
    c.beginPath(); c.ellipse(-0.045, 0.325, 0.022, 0.012, 0.2, 0, 6.2832); c.moveTo(0.058, 0.312); c.ellipse(0.04, 0.315, 0.022, 0.012, -0.3, 0, 6.2832); c.fillStyle = INK; c.fill();
    c.beginPath(); c.moveTo(-0.055, 0.25); c.quadraticCurveTo(-0.05, 0.13, 0, 0.12); c.quadraticCurveTo(0.05, 0.13, 0.055, 0.25); c.closePath(); fillStroke(c, p.top, LW * 0.6);
    personHead(c, p, -0.005, 0.075, 0.05, true);
  }

  /* ---------- obloha, hvězdy, mraky, krajina ---------- */
  /* barvy oblohy podle výšky (v patrech) */
  var SKY = [[-30, '#FBEFE4'], [0, '#FBEFE4'], [4, '#DDEBF1'], [14, '#BCDAEB'], [26, '#A4C7E5'], [36, '#C8C6E0'], [43, '#F5C6A6'], [50, '#EE9F92'], [57, '#C47A9C'], [66, '#72608F'], [78, '#3C3564'], [92, '#211D3D'], [115, '#120F23'], [260, '#0B0916']];
  var SKY_LO = -30, SKY_HI = 260, SKY_PX = 4;
  function buildSkyStrip() {
    var n = (SKY_HI - SKY_LO) * SKY_PX, cv = mkCv(2, n), c = cv.getContext('2d'), g = c.createLinearGradient(0, n, 0, 0);
    for (var i = 0; i < SKY.length; i++) g.addColorStop((SKY[i][0] - SKY_LO) / (SKY_HI - SKY_LO), SKY[i][1]);
    c.fillStyle = g; c.fillRect(0, 0, 2, n); return cv;
  }
  function buildStars(w, h, k, seed) {
    var cv = mkCv(w * k, h * k), c = cv.getContext('2d'), r = rng32(seed); c.scale(k, k);
    var n = Math.round(w * h / 900);
    for (var i = 0; i < n; i++) {
      var x = r() * w, y = r() * h, s = r(), rad = s < 0.85 ? 0.6 + r() * 0.6 : 1.2 + r() * 0.9;
      c.fillStyle = s < 0.7 ? 'rgba(255,250,235,.85)' : s < 0.85 ? 'rgba(255,225,200,.9)' : 'rgba(220,230,255,.95)';
      c.beginPath(); c.arc(x, y, rad, 0, 6.2832); c.fill();
      if (rad > 1.6) { c.strokeStyle = 'rgba(255,250,235,.5)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(x - rad * 3, y); c.lineTo(x + rad * 3, y); c.moveTo(x, y - rad * 3); c.lineTo(x, y + rad * 3); c.stroke(); }
    }
    return cv;
  }
  function buildCloud(wpx, k, seed, tint) {
    var r = rng32(seed), hpx = wpx * 0.45, cv = mkCv(wpx * k, hpx * k), c = cv.getContext('2d'); c.scale(k, k);
    var base = hpx * 0.78, n = 5 + Math.floor(r() * 3), i, pts = [];
    for (i = 0; i < n; i++) { var t = (i + 0.5) / n, rad = wpx * (0.1 + 0.1 * Math.sin(t * Math.PI)) * (0.8 + r() * 0.4); pts.push([wpx * (0.24 + 0.52 * t), base - rad * (0.55 + r() * 0.35), rad * 0.85]); }
    c.fillStyle = tint || '#FFFFFF';
    c.beginPath(); for (i = 0; i < n; i++) { c.moveTo(pts[i][0] + pts[i][2], pts[i][1]); c.arc(pts[i][0], pts[i][1], pts[i][2], 0, 6.2832); } c.rect(wpx * 0.22, base - wpx * 0.07, wpx * 0.56, wpx * 0.07); c.fill();
    c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(160,170,200,.22)'; c.fillRect(0, base - wpx * 0.06, wpx, wpx * 0.1);
    c.fillStyle = 'rgba(255,255,255,.6)'; for (i = 0; i < n; i++) { c.beginPath(); c.arc(pts[i][0] - pts[i][2] * 0.25, pts[i][1] - pts[i][2] * 0.3, pts[i][2] * 0.55, 0, 6.2832); c.fill(); }
    c.globalCompositeOperation = 'source-over';
    return cv;
  }
  function buildGlow(rpx, k, col, core) {
    var cv = mkCv(rpx * 2 * k, rpx * 2 * k), c = cv.getContext('2d'); c.scale(k, k);
    var g = c.createRadialGradient(rpx, rpx, 0, rpx, rpx, rpx); g.addColorStop(0, col.replace('A', '1')); g.addColorStop(core, col.replace('A', '0.55')); g.addColorStop(1, col.replace('A', '0'));
    c.fillStyle = g; c.fillRect(0, 0, rpx * 2, rpx * 2); return cv;
  }
  function buildSun(rpx, k) {
    var cv = mkCv(rpx * 2 * k, rpx * 2 * k), c = cv.getContext('2d'); c.scale(k, k);
    var g = c.createRadialGradient(rpx, rpx, 0, rpx, rpx, rpx); g.addColorStop(0, 'rgba(255,236,190,1)'); g.addColorStop(0.22, 'rgba(255,214,150,.95)'); g.addColorStop(0.3, 'rgba(255,190,140,.45)'); g.addColorStop(1, 'rgba(255,170,140,0)');
    c.fillStyle = g; c.fillRect(0, 0, rpx * 2, rpx * 2); return cv;
  }
  function buildPlanet(rpx, k) {
    var cv = mkCv(rpx * 3 * k, rpx * 2 * k), c = cv.getContext('2d'); c.scale(k, k); c.translate(rpx * 1.5, rpx);
    c.lineJoin = 'round';
    c.save(); c.rotate(-0.35);
    c.beginPath(); c.ellipse(0, 0, rpx * 1.4, rpx * 0.36, 0, Math.PI, 0); c.lineWidth = rpx * 0.12; c.strokeStyle = '#E8B23A'; c.stroke();
    c.restore();
    c.beginPath(); c.arc(0, 0, rpx * 0.8, 0, 6.2832); var g = c.createLinearGradient(-rpx, -rpx, rpx, rpx); g.addColorStop(0, '#F4A3B4'); g.addColorStop(1, '#9B4A6E'); c.fillStyle = g; c.fill();
    c.save(); c.clip(); c.fillStyle = 'rgba(255,255,255,.18)'; c.fillRect(-rpx, -rpx * 0.35, rpx * 2, rpx * 0.16); c.fillRect(-rpx, rpx * 0.1, rpx * 2, rpx * 0.1); c.restore();
    c.save(); c.rotate(-0.35);
    c.beginPath(); c.ellipse(0, 0, rpx * 1.4, rpx * 0.36, 0, 0, Math.PI); c.lineWidth = rpx * 0.12; c.strokeStyle = '#E8B23A'; c.stroke();
    c.restore();
    return cv;
  }
  /* vzdálené město (pás W×h px, spodní hrana = zem) */
  function buildSkyline(w, h, k, seed, col, win, far) {
    var cv = mkCv(w * k, h * k), c = cv.getContext('2d'), r = rng32(seed); c.scale(k, k);
    var x = -10;
    while (x < w + 10) {
      var bw = (far ? 26 : 40) + r() * (far ? 34 : 50), bh = h * (far ? 0.3 + r() * 0.62 : 0.25 + r() * 0.55);
      c.fillStyle = col; c.beginPath();
      if (!far && r() < 0.5) { c.moveTo(x, h); c.lineTo(x, h - bh); c.lineTo(x + bw / 2, h - bh - bw * 0.35); c.lineTo(x + bw, h - bh); c.lineTo(x + bw, h); }
      else { c.rect(x, h - bh, bw, bh); if (far && r() < 0.3) c.rect(x + bw * 0.45, h - bh - 14, 3, 14); }
      c.fill();
      if (!far) { c.strokeStyle = 'rgba(62,44,38,.18)'; c.lineWidth = 1.5; c.stroke(); }
      c.fillStyle = win;
      for (var yy = h - bh + 8; yy < h - 8; yy += far ? 11 : 16) for (var xx = x + 5; xx < x + bw - 7; xx += far ? 8 : 12) if (r() < (far ? 0.35 : 0.55)) c.fillRect(xx, yy, far ? 3 : 5, far ? 4 : 7);
      x += bw + (far ? 2 : 4 + r() * 8);
    }
    return cv;
  }
  /* ulice: chodník, silnice, stromy, lampy, lavička (world-u; kotva x=0 → střed věže, y=0 → chodník) */
  function drawStreet(c, x0, x1) {
    var i;
    /* tráva / dvorek za chodníkem */
    c.fillStyle = '#B9D39C'; c.fillRect(x0, -0.22, x1 - x0, 0.22);
    c.fillStyle = '#A5C487'; for (i = Math.floor(x0); i < x1; i += 1) { c.beginPath(); c.ellipse(i + 0.4, -0.02, 0.5, 0.06, 0, 0, 6.2832); c.fill(); }
    /* chodník */
    c.fillStyle = '#E6DCCF'; c.fillRect(x0, 0, x1 - x0, 0.26);
    c.beginPath(); for (i = Math.floor(x0 * 3); i < x1 * 3; i++) { c.moveTo(i / 3, 0.02); c.lineTo(i / 3, 0.24); } c.lineWidth = 0.008; c.strokeStyle = 'rgba(62,44,38,.15)'; c.stroke();
    c.fillStyle = '#C9BBAA'; c.fillRect(x0, 0.24, x1 - x0, 0.06);
    /* silnice */
    c.fillStyle = '#8E8996'; c.fillRect(x0, 0.3, x1 - x0, 0.9);
    c.fillStyle = '#F4EADA'; for (i = Math.floor(x0 * 1.5); i < x1 * 1.5; i++) c.fillRect(i / 1.5 + 0.1, 0.72, 0.32, 0.04);
    c.fillStyle = '#C9BBAA'; c.fillRect(x0, 1.2, x1 - x0, 0.05);
    c.fillStyle = '#E6DCCF'; c.fillRect(x0, 1.25, x1 - x0, 0.8);
  }
  function tree(c, x, h, s) {
    c.beginPath(); c.moveTo(x - 0.035 * s, 0); c.lineTo(x - 0.02 * s, -h * 0.55); c.lineTo(x + 0.02 * s, -h * 0.55); c.lineTo(x + 0.035 * s, 0); c.closePath(); fillStroke(c, '#8C5E50', LW * 0.8);
    var cols = ['#6E9A5B', '#86B26F', '#9CC484'];
    for (var i = 0; i < 3; i++) { c.beginPath(); c.arc(x + (i - 1) * 0.16 * s, -h * (0.62 + (i === 1 ? 0.16 : 0)), 0.2 * s, 0, 6.2832); fillStroke(c, cols[i], LW * 0.8); }
    c.fillStyle = 'rgba(255,255,255,.18)'; c.beginPath(); c.arc(x - 0.08 * s, -h * 0.86, 0.08 * s, 0, 6.2832); c.fill();
    c.beginPath(); c.ellipse(x, 0.015, 0.14 * s, 0.025, 0, 0, 6.2832); c.fillStyle = 'rgba(62,44,38,.18)'; c.fill();
  }
  function lamp(c, x) {
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -1.05); c.quadraticCurveTo(x, -1.16, x + 0.1, -1.16); c.lineWidth = 0.03; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); rr(c, x + 0.05, -1.17, 0.12, 0.06, 0.02); fillStroke(c, '#5C4A44', LW * 0.6);
    c.beginPath(); c.arc(x + 0.11, -1.1, 0.03, 0, Math.PI); fillStroke(c, '#FFE7A8', LW * 0.4);
    c.beginPath(); rr(c, x - 0.04, -0.06, 0.08, 0.06, 0.01); fillStroke(c, '#5C4A44', LW * 0.6);
  }
  function bench(c, x) {
    c.beginPath(); rr(c, x - 0.2, -0.17, 0.4, 0.035, 0.01); fillStroke(c, '#C9956A', LW * 0.6);
    c.beginPath(); rr(c, x - 0.2, -0.27, 0.4, 0.035, 0.01); fillStroke(c, '#C9956A', LW * 0.6);
    c.beginPath(); c.moveTo(x - 0.16, -0.14); c.lineTo(x - 0.17, 0); c.moveTo(x + 0.16, -0.14); c.lineTo(x + 0.17, 0); c.moveTo(x - 0.16, -0.27); c.lineTo(x - 0.16, -0.14); c.moveTo(x + 0.16, -0.27); c.lineTo(x + 0.16, -0.14); c.lineWidth = 0.022; c.strokeStyle = LINE; c.stroke();
  }
  function flowerBed(c, x, w) {
    c.beginPath(); rr(c, x - w / 2, -0.07, w, 0.07, 0.02); fillStroke(c, '#C9B49C', LW * 0.6);
    for (var i = 0; i < w * 14; i++) { var fx = x - w / 2 + 0.04 + i / 14; c.beginPath(); c.arc(fx, -0.1 - (i % 2) * 0.02, 0.035, 0, 6.2832); c.fillStyle = '#77A562'; c.fill(); c.beginPath(); c.arc(fx, -0.12 - (i % 2) * 0.02, 0.018, 0, 6.2832); fillStroke(c, ['#F2C744', ROSE, '#FFFFFF', '#F2A28B'][i % 4], 0.006); }
  }
  /* letci v pozadí: 0 pták, 1 balón, 2 letadýlko s praporkem, 3 družice */
  function drawBird(c, f) {
    c.beginPath(); var w = f ? -0.06 : 0.07;
    c.moveTo(-0.12, w); c.quadraticCurveTo(-0.06, -0.02 + w * 0.3, 0, 0.02); c.quadraticCurveTo(0.06, -0.02 + w * 0.3, 0.12, w);
    c.lineWidth = 0.028; c.strokeStyle = '#5C4A44'; c.stroke();
  }
  function drawBalloon(c) {
    c.beginPath(); c.moveTo(-0.08, 0.3); c.lineTo(-0.05, 0.42); c.moveTo(0.08, 0.3); c.lineTo(0.05, 0.42); c.lineWidth = 0.012; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); rr(c, -0.07, 0.42, 0.14, 0.1, 0.02); fillStroke(c, '#C9956A', LW * 0.7);
    c.beginPath(); c.moveTo(-0.08, 0.3); c.bezierCurveTo(-0.38, 0.05, -0.3, -0.38, 0, -0.38); c.bezierCurveTo(0.3, -0.38, 0.38, 0.05, 0.08, 0.3); c.closePath();
    c.save(); c.clip(); var cols = [ROSE, CREAM, GOLD, CREAM, ROSE, CREAM, GOLD]; for (var i = 0; i < 7; i++) { c.fillStyle = cols[i]; c.fillRect(-0.35 + i * 0.1, -0.4, 0.1, 0.72); } c.restore();
    c.lineWidth = LW * 0.8; c.strokeStyle = LINE; c.stroke();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.beginPath(); c.ellipse(-0.12, -0.18, 0.05, 0.1, 0.3, 0, 6.2832); c.fill();
  }
  function drawPlane(c) {
    c.beginPath(); c.moveTo(0.28, 0); c.lineTo(0.7, -0.07); c.lineTo(0.7, 0.09); c.closePath(); c.fillStyle = 'rgba(62,44,38,.5)'; c.fill();
    c.beginPath(); c.moveTo(0.3, -0.08); c.quadraticCurveTo(0.5, -0.1, 0.72, -0.06); c.lineTo(0.75, 0.1); c.quadraticCurveTo(0.5, 0.14, 0.3, 0.1); c.closePath(); fillStroke(c, CREAM, LW * 0.7);
    c.save(); c.translate(0.52, 0.01); c.scale(0.045, 0.045); heartPath(c); c.restore(); c.fillStyle = ROSE; c.fill();
    c.beginPath(); c.moveTo(0.28, 0.0); c.lineTo(0.0, 0.0); c.lineWidth = 0.01; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); c.ellipse(-0.14, 0, 0.16, 0.05, 0, 0, 6.2832); fillStroke(c, '#FFFFFF', LW * 0.7);
    c.beginPath(); c.moveTo(-0.16, -0.01); c.lineTo(-0.2, -0.13); c.lineTo(-0.12, -0.13); c.lineTo(-0.08, -0.01); c.closePath(); fillStroke(c, ROSE, LW * 0.6);
    c.beginPath(); c.moveTo(-0.27, -0.02); c.lineTo(-0.32, -0.09); c.lineTo(-0.28, -0.09); c.lineTo(-0.24, -0.02); c.closePath(); fillStroke(c, ROSE, LW * 0.6);
    c.fillStyle = '#7FA8C4'; c.beginPath(); c.arc(-0.04, -0.01, 0.015, 0, 6.2832); c.arc(-0.09, -0.01, 0.015, 0, 6.2832); c.fill();
  }
  function drawSat(c) {
    c.beginPath(); c.rect(-0.36, -0.06, 0.22, 0.12); c.rect(0.14, -0.06, 0.22, 0.12); fillStroke(c, '#3F6C8F', LW * 0.6);
    c.beginPath(); c.moveTo(-0.25, -0.06); c.lineTo(-0.25, 0.06); c.moveTo(0.25, -0.06); c.lineTo(0.25, 0.06); c.lineWidth = 0.008; c.strokeStyle = '#9DB5CF'; c.stroke();
    c.beginPath(); c.moveTo(-0.14, 0); c.lineTo(0.14, 0); c.lineWidth = 0.014; c.strokeStyle = LINE; c.stroke();
    c.beginPath(); rr(c, -0.08, -0.09, 0.16, 0.18, 0.03); fillStroke(c, GOLD, LW * 0.6);
    c.beginPath(); c.moveTo(0, -0.09); c.lineTo(0, -0.17); c.lineWidth = 0.01; c.strokeStyle = LINE; c.stroke(); c.beginPath(); c.arc(0, -0.18, 0.02, 0, 6.2832); fillStroke(c, ROSE, 0.006);
  }

  CORE.art = { drawFloor: drawFloor, drawLobby: drawLobby, drawRoof: drawRoof, drawHook: drawHook, drawOccupant: drawOccupant, drawFlyer: drawFlyer, drawStreet: drawStreet, tree: tree, lamp: lamp, bench: bench,
    drawBalloon: drawBalloon, drawPlane: drawPlane, drawSat: drawSat, drawBird: drawBird, Spr: Spr, MB: MB, FACE: typeof FACE_RED !== 'undefined' ? FACE_RED : null, TYPES: TYPES, SLOTS: SLOTS, FH: FH };
  if (typeof window === 'undefined' || !window.TukGames) { if (typeof module !== 'undefined') module.exports = CORE; return; }
  if (window.TukGames._core) { window.TukGames._core(CORE); return; }

  /* ======================================================================
     5) HRA (mount)
     ====================================================================== */
  var CONF = ['#BE4668', '#3F6C8F', '#E8B23A', '#4E8F6B', '#F2A28B', '#7A6AA8'];
  var END_LINES = { lives: 'Došla srdíčka — střecha je nahoře.', topple: 'Věž se zřítila — všichni přistáli na deštnících.', max: 'Výš už jeřáb nedosáhne!' };
  function easeOut(t) { t = clamp(t, 0, 1); return 1 - (1 - t) * (1 - t); }
  function easeIO(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function pater(n) { return n === 1 ? 'patro' : (n >= 2 && n <= 4 ? 'patra' : 'pater'); }
  function heartSvg(col, stroke) { return '<svg viewBox="-1.7 -1.6 3.4 2.9" width="100%" height="100%" style="display:block"><path d="M0 1 C-1.6 -0.1 -1 -1.4 0 -0.55 C1 -1.4 1.6 -0.1 0 1Z" fill="' + col + '" stroke="' + stroke + '" stroke-width="0.22" stroke-linejoin="round"/></svg>'; }

  TukGames.registerSolo({
    id: 'vez', name: 'Věž', icon: '🏗️',
    blurb: 'Jeřáb houpe patro, ty ho pouštíš na věž. Kolik pater postavíš?',
    rules: 'Jeřáb houpe patro sem a tam. Ťukni kamkoli a pustíš ho — padá i s rozmachem, tak pouštěj s předstihem.\nPřesně na střed = Perfektní! Série přesných přiláká nové obyvatele a každá pátá vrátí srdíčko.\nLedabylé patro věž rozkývá, přesné ji uklidní. Přečnívá-li patro víc než napůl, spadne a přijdeš o srdíčko.\nKonec, když dojdou tři srdíčka nebo se věž zřítí. Skóre = počet pater.',
    unit: 'pater',
    mount: function (stage, api, info0) {
      var ui = api.ui, el = ui.el, info = info0, me = info0.me, other = info0.other, gone = false;
      var DEV = /[?&]dev\b/.test(location.search);

      /* ----- DOM ----- */
      var root = el('div', { style: 'position:absolute;inset:0;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;background:#DDEBF1;font-family:Inter,system-ui,sans-serif' });
      var cv = el('canvas', { style: 'position:absolute;left:0;top:0;width:100%;height:100%;display:block' });
      var ctx = cv.getContext('2d', { alpha: false });
      var hud = el('div', { style: 'position:absolute;left:0;right:0;top:0;padding:10px 12px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;transition:opacity .25s' });
      var scoreBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-start;gap:6px;min-width:0' });
      var scoreNum = el('div', { 'data-score': '', style: 'font:600 clamp(28px,8.5cqmin,46px)/1 Fraunces,Georgia,serif;color:#2B1E22;background:rgba(255,255,255,.86);border:1px solid #EFE2DC;border-radius:16px;padding:5px 12px 6px;box-shadow:0 6px 16px -12px rgba(43,30,34,.6);font-variant-numeric:tabular-nums;display:flex;align-items:baseline;gap:5px' });
      var scoreTxt = el('span', { text: '0' }), scoreUnit = el('span', { style: 'font:600 13px Inter,system-ui,sans-serif;color:#6E595F', text: 'pater' });
      scoreNum.appendChild(scoreTxt); scoreNum.appendChild(scoreUnit);
      var heartsBox = el('div', { 'data-hearts': '', style: 'display:flex;gap:4px;padding:4px 8px;border-radius:999px;background:rgba(255,255,255,.8);border:1px solid #EFE2DC' });
      var heartEls = [];
      for (var hi = 0; hi < LIVES; hi++) { var he = el('div', { style: 'width:22px;height:19px' }); he.innerHTML = heartSvg('#E0475F', '#8F2F4C'); heartsBox.appendChild(he); heartEls.push(he); }
      scoreBox.appendChild(scoreNum); scoreBox.appendChild(heartsBox);
      var rightBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:5px;min-width:0' });
      var recChips = {};
      ['teri', 'miki'].forEach(function (r) {
        var box = el('div', { 'data-rec': r, style: 'display:none;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.86);border:1px solid ' + ui.color(r) + ';font:600 12px Inter,system-ui,sans-serif;color:' + ui.color(r) + ';white-space:nowrap;transition:opacity .3s' });
        var t = el('span'); box.appendChild(t); recChips[r] = { box: box, t: t }; rightBox.appendChild(box);
      });
      var popChip = el('div', { 'data-pop': '', style: 'display:flex;align-items:center;gap:5px;padding:4px 10px;border-radius:999px;background:rgba(255,255,255,.86);border:1px solid #EFE2DC;font:600 12px Inter,system-ui,sans-serif;color:#6E595F;white-space:nowrap' });
      var popTxt = el('span', { text: '0' }); popChip.appendChild(el('span', { text: '🏠' })); popChip.appendChild(popTxt);
      rightBox.appendChild(popChip);
      hud.appendChild(scoreBox); hud.appendChild(rightBox);
      var warn = el('div', { 'data-warn': '', style: 'position:absolute;left:50%;bottom:5%;transform:translateX(-50%);pointer-events:none;opacity:0;white-space:nowrap;padding:6px 13px;border-radius:999px;background:#E8B23A;color:#2B1E22;font:700 13px Inter,system-ui,sans-serif;box-shadow:0 8px 18px -10px rgba(43,30,34,.6);transition:opacity .25s', text: '⚠ Věž se kymácí — trefuj přesně!' });
      var pop = el('div', { style: 'position:absolute;left:0;top:0;pointer-events:none;opacity:0;white-space:nowrap;font:700 clamp(19px,5.4cqmin,28px)/1 Fraunces,Georgia,serif;color:#fff;text-shadow:0 2px 0 #8F2F4C,0 -1px 0 #8F2F4C,2px 0 0 #8F2F4C,-2px 0 0 #8F2F4C,0 5px 12px rgba(43,30,34,.35)' });
      var banner = el('div', { style: 'position:absolute;left:50%;top:34%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;white-space:nowrap;background:#2B1E22;color:#FFE7A8;border-radius:18px;padding:9px 18px;font:600 clamp(17px,5cqmin,24px)/1.15 Fraunces,Georgia,serif;box-shadow:0 14px 30px -12px rgba(43,30,34,.6)' });
      var hint = el('div', { style: 'position:absolute;left:50%;bottom:6%;transform:translateX(-50%);pointer-events:none;white-space:nowrap;padding:10px 18px;border-radius:999px;background:rgba(255,255,255,.92);border:1px solid #EFE2DC;font:600 15px Inter,system-ui,sans-serif;color:#6E595F;box-shadow:0 8px 22px -12px rgba(43,30,34,.45);transition:opacity .3s', text: 'Ťukni a pusť patro' });
      var pauseEl = el('div', { 'data-pause': '', style: 'position:absolute;inset:0;display:none;align-items:center;justify-content:center;background:rgba(43,30,34,.28);pointer-events:none' }, [
        el('div', { style: 'padding:14px 22px;border-radius:20px;background:#fff;border:1px solid #EFE2DC;font:600 16px Inter,system-ui,sans-serif;color:#2B1E22;box-shadow:0 18px 40px -18px rgba(43,30,34,.5)', text: 'Pauza — ťukni a stav dál' })]);
      var cardWrap = el('div', { style: 'position:absolute;inset:0;display:flex;pointer-events:none;padding:10px;box-sizing:border-box' });
      var card = el('div', { 'data-card': '', style: 'pointer-events:auto;width:min(calc(100% - 4px),380px);max-height:calc(100cqh - 16px);overflow:hidden;box-sizing:border-box;display:none;background:#fff;border:1px solid #EFE2DC;border-radius:22px;padding:14px 16px;box-shadow:0 18px 40px -18px rgba(43,30,34,.5);cursor:default;animation:hUp .35s cubic-bezier(.2,.8,.2,1)' });
      cardWrap.appendChild(card);
      root.appendChild(cv); root.appendChild(hud); root.appendChild(warn); root.appendChild(pop); root.appendChild(banner); root.appendChild(hint); root.appendChild(pauseEl); root.appendChild(cardWrap);
      stage.appendChild(root);

      /* ----- stav ----- */
      var MC = {}; for (var mk in MB) MC[mk] = MB[mk]; if (typeof FACE_RED !== 'undefined') for (mk in FACE_RED) MC[mk] = FACE_RED[mk];
      var nextSeed = 0, seed = 1, sim = new Sim(1), rnd = Math.random;
      var ftype = new Uint8Array(MAXF + 2), occ = new Int8Array((MAXF + 2) * 3), occT = new Float32Array((MAXF + 2) * 3), missiAt = -1, missiCool = 0;
      var mode = 'play', T = 0, acc = 0, raf = 0, lastNow = 0, simWall = 0, stepN = 0, started = false, timeScale = 1, manual = false;
      var camX = 0, camY = FH, camZ = 1, shake = 0, landT = 9, landK = 0, flashT = 9, lastEv = 0, relT = 9, popShown = 0, scoreShown = -1;
      var endT = 0, endKind = '', endU = 0, collapse = null, roof = { st: 0, t: 0, y: 0, vy: 0, x: 0, landT: 9 }, overT = 0;
      var submitted = false, submits = 0, result = null, finalScore = 0, passedOther = false, passedMine = false, nextMile = 10, warnOn = false;
      var autoOn = false, autoSigma = 0, autoOff = 0, autoSched = -1, autoP = { k: 0, err: 0 };
      var W = 0, H = 0, dpr = 1, dpr0 = 0, dprK = 1, s = 100, ay = 0, sizeGen = 0, ro = null;

      function newRun() {
        seed = nextSeed || ((Date.now() ^ (Math.random() * 1e9)) >>> 0) || 7; nextSeed = 0;
        rnd = rng32(seed ^ 0x5bd1e995); sim.reset(seed);
        var prev = -1; for (var i = 1; i <= MAXF + 1; i++) { var D = DISTRICTS[Math.floor((i - 1) / 8) % DISTRICTS.length], t = D[Math.floor(rnd() * D.length)]; if (t === prev) t = D[(D.indexOf(t) + 1) % D.length]; ftype[i] = t; prev = t; }
        occ.fill(-1); occT.fill(-9); missiAt = -1; missiCool = 2;
        mode = 'play'; T = 0; acc = 0; stepN = 0; started = false; camX = 0; camY = FH; camZ = 1; shake = 0; landT = 9; flashT = 9; lastEv = 0; relT = 9; popShown = 0; scoreShown = -1;
        endT = 0; endKind = ''; endU = 0; collapse = null; roof.st = 0; submitted = false; result = null; finalScore = 0; passedOther = false; passedMine = false; nextMile = 10; warnOn = false; autoSched = -1;
        clearPools(); runStatReset(); playT = 0;
        card.style.display = 'none'; hint.style.opacity = '1'; hud.style.opacity = '1'; warn.style.opacity = '0'; pauseEl.style.display = 'none'; banner.style.opacity = '0'; pop.style.opacity = '0';
        hudUpdate(true);
      }

      /* ----- rozměry a sprajty ----- */
      var SP = null, buildMs = 0, builds = 0;
      function layout() {
        var w = root.clientWidth, h = root.clientHeight; if (!w || !h) return false;
        var changed = w !== W || h !== H;
        W = w; H = h; if (!dpr0) dpr0 = Math.min(window.devicePixelRatio || 1, 2); dpr = dpr0 * dprK;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        if (changed) {
          s = Math.min(W * 0.29, H * 0.185); ay = H * 0.64; sizeGen++;
          var t0 = performance.now(); buildSprites(); buildMs = performance.now() - t0; builds++;
          cardPlace();
        }
        return true;
      }
      function buildSprites() {
        var k = Math.min(s * dpr0, 420), i, sp, g;
        SP = { k: k, floors: [], occR: [], occC: [], fly: [] };
        for (i = 0; i < TYPES.length; i++) { sp = new Spr(1.1, FH + 0.1, 0.55, FH / 2 + 0.06, k); drawFloor(sp.c, i, rng32(i * 977 + 3)); SP.floors.push(sp); }
        sp = new Spr(1.1, FH + 0.1, 0.55, FH / 2 + 0.06, k); drawLobby(sp.c); SP.lobby = sp;
        sp = new Spr(1.16, 0.92, 0.58, 0.86, k); drawRoof(sp.c); SP.roof = sp;
        sp = new Spr(0.3, 0.34, 0.15, 0.02, k); drawHook(sp.c); SP.hook = sp;
        sp = new Spr(1.3, FH + 0.3, 0.65, FH / 2 + 0.15, k * 0.5); var fc = sp.c; g = fc.createRadialGradient(0, 0, 0.1, 0, 0, 0.62); g.addColorStop(0, 'rgba(255,250,225,1)'); g.addColorStop(0.7, 'rgba(255,240,200,.55)'); g.addColorStop(1, 'rgba(255,240,200,0)'); fc.scale(1, (FH + 0.3) / 1.3); fc.fillStyle = g; fc.beginPath(); fc.arc(0, 0, 0.65, 0, 6.2832); fc.fill(); SP.flash = sp;
        for (i = 0; i <= MISSI_ID; i++) {
          sp = new Spr(GW, GH, GW / 2, GH / 2, k); drawOccupant(sp.c, i, false, MC); SP.occR.push(sp);
          sp = new Spr(GR * 2, GR * 2, GR, GR, k); drawOccupant(sp.c, i, true, MC); SP.occC.push(sp);
          sp = new Spr(0.46, 0.82, 0.23, 0.45, k); drawFlyer(sp.c, i, MC); SP.fly.push(sp);
        }
        var pk = Math.min(k, 200);
        sp = new Spr(0.4, 0.4, 0.2, 0.2, pk); g = sp.c.createRadialGradient(0, 0, 0, 0, 0, 0.2); g.addColorStop(0, 'rgba(246,238,226,1)'); g.addColorStop(0.55, 'rgba(236,224,210,.75)'); g.addColorStop(1, 'rgba(236,224,210,0)'); sp.c.fillStyle = g; sp.c.fillRect(-0.2, -0.2, 0.4, 0.4); SP.dust = sp;
        sp = new Spr(0.2, 0.2, 0.1, 0.1, pk); sp.c.beginPath(); for (i = 0; i < 8; i++) { var a = i * 0.785, r2 = i % 2 ? 0.03 : 0.095; sp.c.lineTo(Math.cos(a) * r2, Math.sin(a) * r2); } sp.c.closePath(); sp.c.fillStyle = '#FFE08A'; sp.c.fill(); sp.c.lineWidth = 0.012; sp.c.strokeStyle = '#E8A93A'; sp.c.stroke(); SP.spark = sp;
        SP.conf = []; for (i = 0; i < CONF.length; i++) { sp = new Spr(0.1, 0.06, 0.05, 0.03, pk); sp.c.fillStyle = CONF[i]; sp.c.fillRect(-0.045, -0.025, 0.09, 0.05); SP.conf.push(sp); }
        var bk = dpr0 * 0.75;
        SP.sky = SP.sky || buildSkyStrip();
        SP.starsK = Math.min(dpr0, 1.5); SP.stars = buildStars(W, H, SP.starsK, 99);
        SP.clouds = []; for (i = 0; i < 3; i++) { var cw = Math.min(300, W * 0.5) * (0.75 + i * 0.2); SP.clouds.push({ cv: buildCloud(cw, bk, 11 + i * 7), w: cw }); }
        var sunR = Math.min(W, H) * 0.34; SP.sun = { cv: buildSun(sunR, bk), r: sunR };
        var plR = Math.min(W, H) * 0.12; SP.planet = { cv: buildPlanet(plR, dpr0), r: plR };
        var fw = Math.max(W, 420) + 60, fh = Math.min(H * 0.42, 260), mh = Math.min(H * 0.5, 320);
        SP.far = { cv: buildSkyline(fw, fh, bk, 5, '#C6D2E6', 'rgba(255,255,255,.55)', true), w: fw, h: fh };
        SP.mid = { cv: buildSkyline(fw, mh, bk, 8, '#E3C9BE', 'rgba(255,248,232,.85)', false), w: fw, h: mh };
        var hw = W / 2 / s + 1.5; sp = new Spr(hw * 2, 3.6, hw, 1.5, k * 0.75); drawStreet(sp.c, -hw, hw);
        var props = [[-1.15, 'tree', 1.5], [1.2, 'tree', 1.25], [-0.78, 'lamp'], [0.8, 'lamp'], [-1.9, 'bench'], [1.85, 'bed', 0.6], [-2.6, 'tree', 1.4], [2.55, 'tree', 1.6], [-3.4, 'lamp'], [3.3, 'bench'], [-4.2, 'tree', 1.3], [4.1, 'tree', 1.45]];
        for (i = 0; i < props.length; i++) { var pp = props[i]; if (Math.abs(pp[0]) > hw - 0.3) continue; if (pp[1] === 'tree') tree(sp.c, pp[0], pp[2], 1); else if (pp[1] === 'lamp') lamp(sp.c, pp[0]); else if (pp[1] === 'bench') bench(sp.c, pp[0]); else flowerBed(sp.c, pp[0], pp[2]); }
        SP.street = sp;
        sp = new Spr(0.3, 0.2, 0.15, 0.1, k * 0.6); drawBird(sp.c, 0); SP.bird0 = sp; sp = new Spr(0.3, 0.2, 0.15, 0.1, k * 0.6); drawBird(sp.c, 1); SP.bird1 = sp;
        sp = new Spr(0.8, 1.0, 0.4, 0.42, k * 0.6); drawBalloon(sp.c); SP.balloon = sp;
        sp = new Spr(1.15, 0.4, 0.38, 0.2, k * 0.6); drawPlane(sp.c); SP.plane = sp;
        sp = new Spr(0.8, 0.45, 0.4, 0.22, k * 0.6); drawSat(sp.c); SP.sat = sp;
        sp = new Spr(0.7, 0.7, 0.35, 0.35, k * 0.6); var mc = sp.c; mc.beginPath(); mc.arc(0, 0, 0.3, 0, 6.2832); mc.fillStyle = '#FFF2C9'; mc.fill(); mc.globalCompositeOperation = 'destination-out'; mc.beginPath(); mc.arc(0.13, -0.08, 0.26, 0, 6.2832); mc.fill(); mc.globalCompositeOperation = 'source-over'; SP.moon = sp;
      }

      /* ----- pooly (bez alokací během hry) ----- */
      var NP = 260, PX = new Float32Array(NP), PY = new Float32Array(NP), PVX = new Float32Array(NP), PVY = new Float32Array(NP), PT = new Float32Array(NP), PL = new Float32Array(NP), PR2 = new Float32Array(NP), PVR = new Float32Array(NP), PS = new Float32Array(NP), PK = new Int8Array(NP), PC = new Int8Array(NP), pHead = 0;
      function emit(kind, x, y, vx, vy, life, size, col) { var i = pHead; pHead = (pHead + 1) % NP; PK[i] = kind; PX[i] = x; PY[i] = y; PVX[i] = vx; PVY[i] = vy; PT[i] = 0; PL[i] = life; PS[i] = size; PC[i] = col || 0; PR2[i] = Math.random() * 6.28; PVR[i] = (Math.random() - 0.5) * 12; }
      var NQ = 40, QA = new Uint8Array(NQ), QX = new Float32Array(NQ), QY = new Float32Array(NQ), QVX = new Float32Array(NQ), QVY = new Float32Array(NQ), QAN = new Float32Array(NQ), QVA = new Float32Array(NQ), QT = new Int16Array(NQ), QM = new Uint8Array(NQ), QPX = new Float32Array(NQ), QPY = new Float32Array(NQ), QRX = new Float32Array(NQ), QW = new Float32Array(NQ);
      function piece(type, x, y, vx, vy, a, va) { for (var i = 0; i < NQ; i++) if (!QA[i]) { QA[i] = 1; QT[i] = type; QX[i] = x; QY[i] = y; QVX[i] = vx; QVY[i] = vy; QAN[i] = a; QVA[i] = va; QM[i] = 1; return i; } return -1; }
      var NR = 24, RA = new Uint8Array(NR), RID = new Int8Array(NR), RF = new Int16Array(NR), RSL = new Int8Array(NR), RT = new Float32Array(NR), RD = new Float32Array(NR), RX0 = new Float32Array(NR), RY0 = new Float32Array(NR), RX = new Float32Array(NR), RY = new Float32Array(NR), RPH = new Float32Array(NR), RAWAY = new Uint8Array(NR);
      function clearPools() { PT.fill(0); PL.fill(0); QA.fill(0); RA.fill(0); }

      /* pozice patra i ve světě (s kýváním) → FP */
      var FP = { x: 0, y: 0, a: 0 };
      function floorPos(i, U, topH) { var hc = (i + 0.5) * FH; FP.y = hc; FP.x = (i === 0 ? 0 : sim.tx[i]) + U * bend(hc, topH); FP.a = -Math.atan(U * bendSlope(hc, topH)); return FP; }
      function slotWorld(f, sl, U, topH, out) {
        var S0 = SLOTS[TYPES[ftype[f]][0]][sl]; floorPos(f, U, topH);
        var ca = Math.cos(FP.a), sa = Math.sin(FP.a), lx = S0[0], ly = -S0[1];
        out.x = FP.x + lx * ca - ly * sa; out.y = FP.y + lx * sa + ly * ca; return out;
      }
      var SW = { x: 0, y: 0 };

      /* ----- obyvatelé ----- */
      function freeSlot(f) { var n = SLOTS[TYPES[ftype[f]][0]].length, st = Math.floor(rnd() * n); for (var q = 0; q < n; q++) { var sl = (st + q) % n; if (occ[f * 3 + sl] === -1) return sl; } return -1; }
      function spawnResidents(f, count, perfect) {
        var made = 0;
        for (var tries = 0; made < count && tries < 8; tries++) {
          var ff = f - (tries > 2 ? tries - 2 : 0); if (ff < 1) break;
          var sl = freeSlot(ff); if (sl < 0) continue;
          var id = Math.floor(rnd() * 6);
          for (var rr = 0; rr < 4 && (occ[ff * 3] === id || occ[ff * 3 + 1] === id || occ[ff * 3 + 2] === id); rr++) id = (id + 1 + Math.floor(rnd() * 5)) % 6;
          if (perfect && missiCool <= 0 && made === 0 && rnd() < 0.55) { id = MISSI_ID; missiCool = 5 + Math.floor(rnd() * 4); }
          if (!perfect) { occ[ff * 3 + sl] = id; occT[ff * 3 + sl] = T; popShown++; made++; continue; }
          for (var i = 0; i < NR; i++) if (!RA[i]) {
            RA[i] = 1; RAWAY[i] = 0; RID[i] = id; RF[i] = ff; RSL[i] = sl; RT[i] = -made * 0.22; RD[i] = 1.6 + rnd() * 0.5; RPH[i] = rnd() * 6.28;
            var side = rnd() < 0.5 ? -1 : 1; RX0[i] = camX + side * (W / 2 / s + 0.4); RY0[i] = camY + 1.0 + rnd() * 1.2; RX[i] = RX0[i]; RY[i] = RY0[i];
            occ[ff * 3 + sl] = -2; made++; break;
          }
        }
        if (perfect) missiCool--;
      }
      function residentsAway(f0, f1) {
        for (var f = f0; f <= f1; f++) for (var sl = 0; sl < 3; sl++) {
          var o = occ[f * 3 + sl]; if (o < 0) continue;
          for (var i = 0; i < NR; i++) if (!RA[i]) { slotWorld(f, sl, endU, (sim.n + 1) * FH, SW); RA[i] = 1; RAWAY[i] = 1; RID[i] = o; RF[i] = f; RSL[i] = sl; RT[i] = 0; RD[i] = 3.2; RPH[i] = rnd() * 6.28; RX0[i] = SW.x; RY0[i] = SW.y; RX[i] = SW.x; RY[i] = SW.y; break; }
          occ[f * 3 + sl] = -1; if (missiAt === f * 3 + sl) missiAt = -1;
        }
      }
      function stepResidents(dt) {
        var topH = (sim.n + 1) * FH;
        for (var i = 0; i < NR; i++) {
          if (!RA[i]) continue; RT[i] += dt; var t = RT[i]; if (t < 0) continue;
          if (RAWAY[i]) { RX[i] = RX0[i] + Math.sin(t * 1.3 + RPH[i]) * 0.5 + (RPH[i] - 3) * 0.25 * t; RY[i] = RY0[i] - t * 1.1 + 0.6 * Math.min(1, t * 2); if (t >= RD[i]) RA[i] = 0; continue; }
          var u = t / RD[i], f = RF[i], sl = RSL[i];
          if (collapse && f > collapse.k) { RAWAY[i] = 1; RT[i] = 0; RD[i] = 3; RX0[i] = RX[i]; RY0[i] = RY[i]; occ[f * 3 + sl] = -1; continue; }
          slotWorld(f, sl, mode === 'play' || mode === 'pause' ? sim.U : endU, topH, SW);
          RX[i] = RX0[i] + (SW.x - RX0[i]) * easeIO(u) + Math.sin(t * 3.2 + RPH[i]) * 0.18 * (1 - u);
          RY[i] = RY0[i] + (SW.y - 0.02 - RY0[i]) * easeOut(u);
          if (u >= 1) {
            RA[i] = 0; occ[f * 3 + sl] = RID[i]; occT[f * 3 + sl] = T; popShown++;
            if (RID[i] === MISSI_ID) { if (missiAt >= 0 && missiAt !== f * 3 + sl) occ[missiAt] = Math.floor(rnd() * 6); missiAt = f * 3 + sl; }
            for (var q = 0; q < 4; q++) emit(1, SW.x, SW.y, (Math.random() - 0.5) * 1.6, 0.6 + Math.random() * 1.2, 0.5, 0.6);
            api.haptic(6);
          }
        }
      }

      /* ----- události simulace ----- */
      function onEvent() {
        var t = sim.evT, d = sim.evD, ad = Math.abs(d), n = sim.n, q;
        if (t === EV_TUMBLE) {
          var sd = d > 0 ? 1 : -1, ti = piece(ftype[n + 1], sim.evX, sim.evY, 0, 0, sim.evA, 0);
          if (ti >= 0) { QM[ti] = 0; QPX[ti] = sim.evTopX + sim.evU + sd * 0.5; QPY[ti] = sim.evY - FH * 0.5; QRX[ti] = sim.evX - QPX[ti]; QW[ti] = sd * 1.5; QAN[ti] = 0; }
          shake = Math.max(shake, 9); api.haptic(40);
          for (q = 0; q < 6; q++) emit(0, sim.evTopX + sim.evU + sd * 0.45, sim.evY - FH * 0.5, sd * (0.3 + Math.random()), Math.random() * 0.6, 0.7, 0.8 + Math.random() * 0.5);
          heartBreak(sim.lives); popText('Spadlo!', -1);
          return;
        }
        landT = 0; landK = clamp(0.35 + Math.abs(sim.evVY) * 0.04 + ad * 1.4, 0.35, 1);
        var cx = sim.topX + sim.U;
        if (t === EV_PERFECT) {
          flashT = 0; shake = Math.max(shake, 3.5);
          for (q = 0; q < 14; q++) { var a = q / 14 * 6.2832; emit(1, cx + Math.cos(a) * 0.55, n * FH + FH * 0.5 + Math.sin(a) * 0.3, Math.cos(a) * 2.2, Math.sin(a) * 1.6 + 0.6, 0.55, 0.8 + Math.random() * 0.5); }
          api.haptic(14 + Math.min(sim.combo, 6) * 4);
          popText(sim.combo >= 2 ? 'Perfektní! ×' + sim.combo : 'Perfektní!', sim.combo);
          spawnResidents(n, sim.evRes, true);
          if (sim.evHeart) { heartGain(sim.lives); banner0('+1 srdíčko', '#BE4668', 1.2); }
        } else {
          shake = Math.max(shake, 3 + ad * 18); api.haptic(Math.round(10 + ad * 50));
          spawnResidents(n, 1, false);
          if (ad > 0.28) popText(ad > 0.4 ? 'Uf, tak tak!' : 'Ujde to', -1);
        }
        for (q = 0; q < 5; q++) { var sx2 = q < 2 ? -1 : q < 4 ? 1 : 0; emit(0, cx + sx2 * 0.48, n * FH + 0.02, sx2 * (0.5 + Math.random() * 0.8), 0.1 + Math.random() * 0.3, 0.6, 0.6 + landK * 0.7); }
        if (n >= nextMile) { banner0(n + ' pater!', '#2B1E22', 1.4); nextMile += 10; confetti(40); api.haptic(25); }
        checkPass(n);
      }
      function checkPass(n) {
        var ob = info.otherBest, mb = info.myBest;
        if (!passedOther && ob !== null && ob !== undefined && ob > 0 && n > ob) { passedOther = true; if (mb !== null && mb !== undefined && n > mb) passedMine = true; banner0('Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + (other === 'teri' ? 'Teri' : 'Mikiho') + '! 👑', ui.color(other), 1.8); confetti(30); api.haptic(35); }
        else if (!passedMine && mb !== null && mb !== undefined && mb > 0 && n > mb) { passedMine = true; banner0('Tvůj rekord!', '#4E8F6B', 1.4); confetti(24); api.haptic(25); }
      }
      function confetti(nn) { for (var i = 0; i < nn; i++) emit(2, camX + (Math.random() - 0.5) * W / s, camY + ay / s * (0.7 + Math.random() * 0.4), (Math.random() - 0.5) * 3, -0.3 - Math.random() * 1.2, 2.6, 1, i % CONF.length); }

      /* ----- HUD ----- */
      var popTimer = 0, banT = 0;
      function popText(txt, combo) {
        pop.textContent = txt; var big = combo > 0 ? 1 + Math.min(combo, 8) * 0.05 : 0.85;
        var px = clamp(W / 2 + (sim.topX + sim.U - camX) * s * camZ, 90, W - 90), py = clamp(ay - FH * s * 1.9, 110, H);
        pop.style.left = px + 'px'; pop.style.top = py + 'px';
        if (pop.animate) pop.animate([{ opacity: 0, transform: 'translate(-50%,-50%) translateY(10px) scale(' + (0.6 * big) + ')' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(' + (1.12 * big) + ')', offset: 0.18 }, { opacity: 1, transform: 'translate(-50%,-50%) translateY(-6px) scale(' + big + ')', offset: 0.65 }, { opacity: 0, transform: 'translate(-50%,-50%) translateY(-22px) scale(' + big + ')' }], { duration: 950, easing: 'ease-out', fill: 'forwards' });
        else { pop.style.opacity = '1'; clearTimeout(popTimer); popTimer = setTimeout(function () { pop.style.opacity = '0'; }, 900); }
      }
      function banner0(txt, col, dur) {
        banner.textContent = txt; banner.style.background = col;
        if (banner.animate) banner.animate([{ opacity: 0, transform: 'translate(-50%,-50%) scale(.8)' }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1.06)', offset: 0.12 }, { opacity: 1, transform: 'translate(-50%,-50%) scale(1)', offset: 0.85 }, { opacity: 0, transform: 'translate(-50%,-60%) scale(1)' }], { duration: dur * 1000, easing: 'ease-out', fill: 'forwards' });
        else { banner.style.opacity = '1'; clearTimeout(banT); banT = setTimeout(function () { banner.style.opacity = '0'; }, dur * 1000); }
      }
      function heartBreak(lives) {
        var h0 = heartEls[lives]; if (!h0) return; h0.innerHTML = heartSvg('#EFE2DC', '#C9B6B0');
        if (h0.animate) h0.animate([{ transform: 'scale(1.6) rotate(-14deg)' }, { transform: 'scale(.8) rotate(8deg)' }, { transform: 'scale(1)' }], { duration: 450, easing: 'ease-out' });
        if (heartsBox.animate) heartsBox.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 320 });
      }
      function heartGain(lives) { var h0 = heartEls[lives - 1]; if (!h0) return; h0.innerHTML = heartSvg('#E0475F', '#8F2F4C'); if (h0.animate) h0.animate([{ transform: 'scale(.3)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 500, easing: 'ease-out' }); }
      var hP = -1, hM = '';
      function hudUpdate(force) {
        var shown = sim.n;
        if (shown !== scoreShown) { scoreShown = shown; scoreTxt.textContent = String(shown); scoreUnit.textContent = pater(shown); if (shown > 0 && scoreNum.animate) scoreNum.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 180, easing: 'ease-out' }); }
        if (!force && popShown === hP && mode === hM) return; hP = popShown; hM = mode;
        popTxt.textContent = String(popShown);
        if (force) for (var i = 0; i < LIVES; i++) heartEls[i].innerHTML = i < sim.lives ? heartSvg('#E0475F', '#8F2F4C') : heartSvg('#EFE2DC', '#C9B6B0');
        ['teri', 'miki'].forEach(function (r) {
          var v = info.best[r], ch = recChips[r];
          if (v === null || v === undefined) { ch.box.style.display = 'none'; return; }
          ch.box.style.display = 'flex'; ch.t.textContent = (r === me ? 'Ty' : ui.names[r]) + ' ' + v;
          ch.box.style.opacity = (mode === 'play' && sim.n > v) ? '.5' : '1';
        });
      }

      /* ----- vstup ----- */
      function onDown(e) {
        if (gone) return;
        if (e.target && e.target.closest && e.target.closest('[data-card]')) return;
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        if (e.cancelable) e.preventDefault();
        tapAt(e.timeStamp);
      }
      function tapAt(ts) {
        if (mode === 'pause') { mode = 'play'; pauseEl.style.display = 'none'; lastNow = 0; acc = 0; return; }
        if (mode !== 'play') return;
        var lead = ts ? (ts - simWall) / 1000 : 0; if (!(lead > 0)) lead = 0;
        if (sim.release(lead * timeScale)) { relT = 0; if (!started) { started = true; hint.style.opacity = '0'; } }
      }
      function onKey(e) {
        if (e.key !== ' ' && e.key !== 'Enter') return; if (e.repeat || !document.body.contains(stage)) return;
        var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'BUTTON' || t.tagName === 'TEXTAREA')) return;
        e.preventDefault(); if (mode === 'over') { if (T - overT > 0.4) restart(); return; } tapAt(e.timeStamp);
      }
      function onVis() { if (document.hidden && mode === 'play' && started) { mode = 'pause'; pauseEl.style.display = 'flex'; } lastNow = 0; acc = 0; }
      root.addEventListener('pointerdown', onDown, { passive: false });
      window.addEventListener('keydown', onKey);
      document.addEventListener('visibilitychange', onVis);
      ro = new ResizeObserver(function () { if (!gone) layout(); }); ro.observe(root);

      /* ----- konec hry: převalení / zřícení → střecha → oddálení → karta ----- */
      function startEnd() {
        mode = 'end'; endT = 0; endKind = sim.over; endU = sim.U; finalScore = sim.n; hint.style.opacity = '0'; warn.style.opacity = '0'; warnOn = false;
        lastStats.fps = ST.n ? 1000 / (ST.sum / ST.n) : 0; lastStats.h50 = ST.h50; lastStats.dpr = dpr;
        if (endKind === 'topple') {
          var n = sim.n, k = Math.max(0, n - Math.max(3, Math.round(n * 0.4)));
          collapse = { k: k, sd: endU >= 0 ? 1 : -1, a: 0, w: 0.25, broken: false };
          shake = Math.max(shake, 6); api.haptic(60); banner0('Věž se kácí!', '#BE4668', 1.4);
        } else if (endKind === 'lives' && sim.evN !== lastEv) { lastEv = sim.evN; onEvent(); }
        roof.st = 0; roof.t = 0;
        finish();
      }
      function finish() {
        if (submitted) return; submitted = true;
        if (finalScore <= 0) { result = { skipped: true }; return; }
        submits++;
        var rp; try { rp = api.submit(finalScore); } catch (e) { rp = Promise.resolve({ failed: true }); }
        Promise.resolve(rp).then(function (r) { if (gone) return; result = r || { failed: true }; info = api.info ? api.info() : info; if (mode === 'over') showCard(); hudUpdate(true); }, function () { if (gone) return; result = { failed: true }; if (mode === 'over') showCard(); });
      }
      function topStanding() { return collapse ? collapse.k : sim.n; }
      function stepEnd(dt) {
        endT += dt; var i, n = sim.n;
        endU *= Math.exp(-dt * (collapse ? 4 : 1.6));
        if (collapse && !collapse.broken) {
          collapse.w += dt * (2.6 + collapse.a * 6); collapse.a += collapse.w * dt;
          if (collapse.a > 0.5) {
            collapse.broken = true; var sd = collapse.sd, pxp = sim.tx[collapse.k] + sd * 0.5, pyp = (collapse.k + 1) * FH, ca = Math.cos(-sd * collapse.a), sa = Math.sin(-sd * collapse.a);
            for (i = collapse.k + 1; i <= n; i++) {
              var lx = sim.tx[i] - pxp, ly = (i + 0.5) * FH - pyp, wx = pxp + lx * ca - ly * sa, wy = pyp + lx * sa + ly * ca;
              piece(ftype[i], wx, wy, sd * collapse.w * Math.abs(ly) * 0.8 + (Math.random() - 0.5) * 0.6, Math.random() * 1.2, -sd * collapse.a, -sd * (1 + Math.random() * 3));
            }
            residentsAway(collapse.k + 1, n);
            for (i = 0; i < 16; i++) emit(0, pxp + (Math.random() - 0.5), pyp, (Math.random() - 0.5) * 2, Math.random(), 0.9, 1 + Math.random());
            shake = Math.max(shake, 14); api.haptic(80);
          }
        }
        var ready = collapse ? (collapse.broken && endT > 1.3) : endT > 0.9, ts = topStanding(), top = (ts + 1) * FH, rx0 = (ts ? sim.tx[ts] : 0) + endU;
        if (roof.st === 0 && ready) { roof.st = 1; roof.t = 0; roof.x = rx0; roof.y = top + 3.2; }
        if (roof.st === 1) { roof.t += dt; roof.x = rx0; roof.y = top + 0.95 + 2.25 * Math.pow(1 - easeOut(roof.t / 0.6), 2); if (roof.t > 0.85) { roof.st = 2; roof.vy = 0; } }
        else if (roof.st === 2) { roof.x = rx0; roof.vy -= G * dt; roof.y += roof.vy * dt; if (roof.y <= top) { roof.y = top; roof.st = 3; roof.landT = 0; shake = Math.max(shake, 5); api.haptic(30); for (i = 0; i < 12; i++) emit(1, roof.x + (Math.random() - 0.5) * 1.1, top + 0.3 + Math.random() * 0.4, (Math.random() - 0.5) * 2, 0.5 + Math.random() * 1.5, 0.7, 0.9); for (i = 0; i < 4; i++) emit(0, roof.x + (i < 2 ? -0.5 : 0.5), top, (i < 2 ? -1 : 1) * 0.7, 0.2, 0.6, 1); } }
        else if (roof.st === 3) { roof.x = rx0; roof.landT += dt; if (roof.landT > 0.5 && mode === 'end') { mode = 'over'; overT = T; showCard(); hudUpdate(true); } }
      }

      /* ----- výsledková karta (+ skrytá diagnostika: podržet číslo 1 s) ----- */
      var finalEl = null, diagEl = null, diagT = 0, lastStats = { fps: 0, h50: 0, dpr: 2 };
      function diagText() { var n = lastStats.h50, w = n === 1 ? 'zásek' : n >= 2 && n <= 4 ? 'záseky' : 'záseků'; return Math.round(lastStats.fps) + ' fps · ' + n + ' ' + w + ' · ' + (Math.round(lastStats.dpr * 10) / 10) + 'x'; }
      function showDiag() { if (gone || !diagEl) return; diagEl.textContent = diagText(); diagEl.style.display = 'block'; api.haptic(8); }
      function isLand() { return W > H * 1.2; }
      function cardPlace() {
        if (isLand()) { cardWrap.style.alignItems = 'center'; cardWrap.style.justifyContent = 'flex-end'; card.style.width = 'min(44%,380px)'; }
        else { cardWrap.style.alignItems = 'flex-end'; cardWrap.style.justifyContent = 'center'; card.style.width = 'min(calc(100% - 4px),380px)'; }
      }
      function showCard() {
        card.textContent = ''; card.style.display = 'block'; cardPlace();
        var r = result, sc = finalScore, oName = ui.names[other], oAcc = other === 'teri' ? 'Teri' : 'Mikiho', compact = H < 470;
        var top = el('div', { style: 'display:flex;align-items:center;gap:10px' }, [
          el('div', { style: 'font:600 13px/1.3 Inter,system-ui,sans-serif;color:#6E595F;flex:1 1 0;min-width:0', text: END_LINES[endKind] || '' }),
          r && r.record ? el('div', { 'data-newrec': '', style: 'padding:5px 11px;border-radius:999px;background:#E8B23A;color:#fff;font:700 13px Inter,system-ui,sans-serif;white-space:nowrap', text: 'Nový rekord!' }) : null
        ]);
        var pp = sim.pop, stats = pp + (pp >= 2 && pp <= 4 ? ' obyvatelé' : ' obyvatel') + '\n' + sim.perfects + '× perfektní' + (sim.bestCombo >= 2 ? ' · série ' + sim.bestCombo : '');
        var big = el('div', { style: 'display:flex;align-items:baseline;gap:6px;margin-top:' + (compact ? 2 : 4) + 'px' }, [
          finalEl = el('div', { 'data-final': String(sc), style: 'font:600 ' + (compact ? 38 : 44) + 'px/1.05 Fraunces,Georgia,serif;color:#2B1E22;-webkit-touch-callout:none', text: String(sc) }),
          el('div', { style: 'font:600 16px Inter,system-ui,sans-serif;color:#6E595F', text: pater(sc) }),
          el('div', { 'data-stats': '', style: 'margin-left:auto;font:500 12px/1.4 Inter,system-ui,sans-serif;color:#6E595F;text-align:right;white-space:pre-line', text: stats })
        ]);
        var myB = r && !r.failed && !r.skipped && r.best !== undefined && r.best !== null ? r.best : info.myBest, oB = r && r.other !== undefined && r.other !== null ? r.other : info.otherBest;
        function chip(label, val, col, bg, hi2) { return el('div', { style: 'flex:1 1 0;min-width:0;padding:7px 10px;border-radius:14px;background:' + bg + ';border:1px solid ' + (hi2 ? col : '#EFE2DC') + ';display:flex;align-items:baseline;gap:6px' }, [el('span', { style: 'font:600 12px Inter,system-ui,sans-serif;color:' + col, text: label }), el('span', { style: 'margin-left:auto;font:600 17px Fraunces,Georgia,serif;color:#2B1E22', text: val === null || val === undefined ? '–' : String(val) })]); }
        var chips = el('div', { style: 'display:flex;gap:8px;margin-top:' + (compact ? 7 : 10) + 'px' }, [chip('Ty', myB, ui.color(me), ui.light(me), true), chip(oName, oB, ui.color(other), '#fff', false)]);
        var msg = '';
        if (!r) msg = 'Ukládám…';
        else if (r.failed) msg = 'Výsledek se neuložil.';
        else if (r.skipped) msg = 'Ani jedno patro? Pouštěj s předstihem, patro letí i do strany.';
        else if (r.beat) msg = 'Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + oAcc + '! 👑';
        else if (oB !== null && oB !== undefined && sc < oB) msg = 'Na ' + oAcc + ' chybělo ' + (oB - sc) + ' ' + pater(oB - sc) + '.';
        else if (r.record && (r.prev === null || r.prev === undefined)) msg = 'První rekord — a je to tady.';
        else if (r.record) msg = 'Dřív ' + r.prev + ', teď ' + sc + '. Pěkné!';
        else if (myB !== null && myB !== undefined && sc < myB) msg = 'Na tvůj rekord chybělo ' + (myB - sc) + ' ' + pater(myB - sc) + '.';
        else msg = 'Ještě o patro výš?';
        var msgEl = el('div', { 'data-msg': '', style: 'font:500 13px/1.4 Inter,system-ui,sans-serif;color:#2B1E22;margin-top:' + (compact ? 7 : 10) + 'px', text: msg });
        var btns = el('div', { style: 'display:flex;gap:8px;margin-top:' + (compact ? 9 : 12) + 'px' });
        function btn(text, primary, fn, attr) {
          var o = { style: 'all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;min-height:48px;display:flex;align-items:center;justify-content:center;border-radius:16px;font:600 15px Inter,system-ui,sans-serif;' + (primary ? 'background:#BE4668;color:#fff' : 'background:#fff;color:#8F2F4C;border:1px solid #EFE2DC'), text: text };
          if (attr) o[attr] = ''; var bt = el('button', o);
          bt.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); bt.addEventListener('click', function (e) { e.stopPropagation(); fn(); });
          return bt;
        }
        if (r && r.failed) btns.appendChild(btn('Uložit znovu', false, function () { msgEl.textContent = 'Ukládám…'; submits++; Promise.resolve(api.submit(finalScore)).then(function (r2) { if (gone) return; result = r2 || { failed: true }; info = api.info ? api.info() : info; showCard(); hudUpdate(true); }, function () { if (gone) return; result = { failed: true }; showCard(); }); }, 'data-retry'));
        btns.appendChild(btn('Stavět znovu', true, function () { if (T - overT > 0.3) restart(); }, 'data-again'));
        diagEl = el('div', { 'data-diag': '', style: 'display:none;font:500 11px Inter,system-ui,sans-serif;color:#9B868B;margin-top:4px' });
        finalEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); clearTimeout(diagT); diagT = setTimeout(showDiag, 1000); });
        finalEl.addEventListener('pointerup', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointercancel', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointerleave', function () { clearTimeout(diagT); });
        finalEl.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        card.appendChild(top); card.appendChild(big); card.appendChild(chips); card.appendChild(msgEl); card.appendChild(btns); card.appendChild(diagEl);
        hud.style.opacity = '0';
      }
      function restart() { newRun(); }

      /* ----- simulace a efekty ----- */
      function advance(dt) {
        T += dt;
        if (mode === 'play') {
          acc += dt; var guard = 0;
          while (acc >= DT && guard < 12) {
            if (autoOn) autopilot();
            sim.step(); stepN++; acc -= DT; guard++;
            if (sim.evN !== lastEv && sim.st !== ST_OVER) { lastEv = sim.evN; onEvent(); }
            if (sim.st === ST_OVER) { startEnd(); break; }
          }
          if (acc > DT * 2) acc = DT * 0.5;
          var bad = mode === 'play' && sim.W > WMAX * 0.6;
          if (bad !== warnOn) { warnOn = bad; warn.style.opacity = bad ? '1' : '0'; if (bad) api.haptic(20); }
        } else if (mode === 'end' || mode === 'over') stepEnd(dt);
        relT += dt; landT += dt; flashT += dt;
        if (shake > 0) shake *= Math.exp(-dt * 7);
        stepParticles(dt); stepPieces(dt); stepResidents(dt);
        hudUpdate(false);
      }
      function autopilot() {
        if (sim.st === ST_HANG && autoSched < 0) {
          plan(sim, 0.3, autoP); var noise = 0;
          if (autoSigma > 0) { var u1 = Math.random() + 1e-9, u2 = Math.random(); noise = Math.sqrt(-2 * Math.log(u1)) * Math.cos(6.2832 * u2) * autoSigma / 1000; }
          noise += autoOff / 1000;
          autoSched = stepN + Math.max(0, autoP.k + Math.round(noise / DT));
        }
        if (autoSched >= 0 && stepN >= autoSched && sim.st === ST_HANG) { sim.release(0); autoSched = -1; relT = 0; if (!started) { started = true; hint.style.opacity = '0'; } }
        if (sim.st !== ST_HANG && sim.st !== ST_SPAWN) autoSched = -1;
      }
      function stepParticles(dt) {
        for (var i = 0; i < NP; i++) {
          if (PT[i] >= PL[i]) continue; PT[i] += dt;
          var k = PK[i];
          if (k === 0) { PVX[i] *= Math.exp(-dt * 3); PVY[i] *= Math.exp(-dt * 3); }
          else if (k === 1) { PVY[i] -= 4 * dt; PVX[i] *= Math.exp(-dt * 2); }
          else { PVY[i] -= 2.2 * dt; PVY[i] *= Math.exp(-dt * 1.6); PVX[i] *= Math.exp(-dt * 1.2); PVX[i] += Math.sin(PT[i] * 5 + i) * dt * 1.5; }
          PX[i] += PVX[i] * dt; PY[i] += PVY[i] * dt; PR2[i] += PVR[i] * dt;
        }
      }
      function stepPieces(dt) {
        var bottom = camY - (H - ay) / (s * camZ) - 2;
        for (var i = 0; i < NQ; i++) {
          if (!QA[i]) continue;
          if (QM[i] === 0) {   /* převalení přes hranu */
            QW[i] += (QW[i] > 0 ? 1 : -1) * 9 * dt; QAN[i] += QW[i] * dt;
            var ca = Math.cos(-QAN[i]), sa = Math.sin(-QAN[i]), ry = FH * 0.5; QX[i] = QPX[i] + QRX[i] * ca - ry * sa; QY[i] = QPY[i] + QRX[i] * sa + ry * ca;
            if (Math.abs(QAN[i]) > 0.75) { QM[i] = 1; QVX[i] = QW[i] * 0.35 + (QW[i] > 0 ? 0.4 : -0.4); QVY[i] = -0.3; QVA[i] = -QW[i]; QAN[i] = -QAN[i]; }
            continue;
          }
          QVY[i] -= G * 0.8 * dt; QX[i] += QVX[i] * dt; QY[i] += QVY[i] * dt; QAN[i] += QVA[i] * dt;
          if (QY[i] < bottom || QY[i] < -3) QA[i] = 0;
        }
      }

      /* ----- kreslení: jen drawImage + jedna cesta lana ----- */
      var S = 100, ax = 0, drawN = 0;
      function SX(x) { return ax + (x - camX) * S; }
      function SY(y) { return ay - (y - camY) * S; }
      function blit(sp, x, y, rot, sx, sy) {
        var f = S / sp.k * dpr; drawN++;
        if (rot) { var co = Math.cos(rot) * f, si = Math.sin(rot) * f; ctx.setTransform(co * sx, si * sx, -si * sy, co * sy, x * dpr, y * dpr); }
        else ctx.setTransform(f * sx, 0, 0, f * sy, x * dpr, y * dpr);
        ctx.drawImage(sp.cv, -sp.ax * sp.k, -sp.ay * sp.k);
      }
      function blitPx(cvs, x, y, w, h) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); drawN++; ctx.drawImage(cvs, x, y, w, h); }
      function bump(v, a, b, c, d) { return v <= a || v >= d ? 0 : v < b ? (v - a) / (b - a) : v > c ? (d - v) / (d - c) : 1; }
      function camUpdate(dt) {
        var tx, ty, tz, rate;
        if (mode === 'play' || mode === 'pause' || (mode === 'end' && roof.st === 0)) { tx = sim.topX; ty = (sim.n + 1) * FH; tz = clamp((W * 0.5 - 6) / ((sim.D.Ax + sim.D.Ta + 0.66) * s), 0.68, 1); rate = 4.2; if (collapse) ty = (collapse.k + 2) * FH; }
        else if (roof.st < 3) { tx = roof.x; ty = (topStanding() + 1) * FH + 0.3; tz = 1; rate = 4; }
        else {
          var land = isLand(), ts = topStanding(), hTop = (ts + 1) * FH + 0.95, ch = card.offsetHeight || 230, availH = land ? H * 0.86 : H - ch - 40, availW = land ? W * 0.5 : W * 0.9;
          var lo = 0, hi2 = 0; for (var i = 1; i <= ts; i++) { var x = sim.tx[i]; if (x < lo) lo = x; if (x > hi2) hi2 = x; }
          tz = clamp(Math.min(availH / ((hTop + 0.5) * s), availW / ((hi2 - lo + 1.6) * s)), 0.1, 1);
          var cyScr = land ? H * 0.52 : availH / 2 + 12, St = s * tz;
          ty = hTop / 2 - (ay - cyScr) / St; tx = (lo + hi2) / 2; if (land) tx += (W * 0.5 - W * 0.27) / St;
          rate = 2.6;
        }
        var f = 1 - Math.exp(-rate * dt);
        camX += (tx - camX) * f; camY += (ty - camY) * f; camZ += (tz - camZ) * f;
      }
      function render(alpha, dt) {
        drawN = 0; camUpdate(dt);
        S = s * camZ; ax = W / 2;
        var shx = 0, shy = 0; if (shake > 0.2) { shx = Math.sin(T * 61) * shake * 0.6; shy = Math.cos(T * 47) * shake; }
        var axs = ax, ays = ay; ax += shx; ay += shy;
        var lead = (1 - alpha) * DT, live = mode === 'play' || mode === 'pause';
        var U = live ? sim.U - sim.Uv * lead : endU, topH = (sim.n + 1) * FH, i;
        /* obloha (výřez svislého pruhu podle výšky) */
        var altTop = (camY + ay / S) / FH, altBot = (camY - (H - ay) / S) / FH, alt = camY / FH;
        var sh = SP.sky.height, y0 = (SKY_HI - altTop) * SKY_PX, y1 = (SKY_HI - altBot) * SKY_PX;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (y0 < 0 || y1 > sh) { ctx.fillStyle = y0 < 0 ? SKY[SKY.length - 1][1] : SKY[0][1]; ctx.fillRect(0, 0, W, H); }
        var cy0 = clamp(y0, 0, sh - 1), cy1 = clamp(y1, cy0 + 0.5, sh);
        ctx.drawImage(SP.sky, 0, cy0, 2, cy1 - cy0, 0, (cy0 - y0) / (y1 - y0) * H, W, (cy1 - cy0) / (y1 - y0) * H); drawN++;
        var sa = clamp((alt - 62) / 30, 0, 1);
        if (sa > 0.01) { var off = ((camY * S * 0.08) % H + H) % H; ctx.globalAlpha = sa; blitPx(SP.stars, 0, off - H, W, H); blitPx(SP.stars, 0, off, W, H); ctx.globalAlpha = 1; }
        var su = bump(alt, 30, 42, 54, 66);
        if (su > 0.01) { ctx.globalAlpha = su; var r = SP.sun.r; blitPx(SP.sun.cv, W * 0.74 - r, ay - (50 * FH - camY) * S * 0.12 - H * 0.25 - r, r * 2, r * 2); ctx.globalAlpha = 1; }
        var mo = bump(alt, 66, 80, 400, 420); if (mo > 0.01) { ctx.globalAlpha = mo; blit(SP.moon, W * 0.8, H * 0.22 + (alt - 80) * 0.4, 0, 1.3 / camZ, 1.3 / camZ); ctx.globalAlpha = 1; }
        var pl = clamp((alt - 95) / 25, 0, 1); if (pl > 0.01) { ctx.globalAlpha = pl; var pr = SP.planet.r; blitPx(SP.planet.cv, W * 0.18 - pr * 1.5, H * 0.3 - pr, pr * 3, pr * 2); ctx.globalAlpha = 1; }
        drawClouds(false, alt);
        drawFlyersBg();
        /* město a ulice */
        var gy = SY(0), camY0 = FH;
        var farB = gy - (camY - camY0) * S * 0.78, midB = gy - (camY - camY0) * S * 0.5;
        if (farB - SP.far.h * camZ < H) tileLayer(SP.far, farB);
        if (midB - SP.mid.h * camZ < H) tileLayer(SP.mid, midB);
        if (gy - 1.8 * S < H) {
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.fillStyle = '#B9D39C'; ctx.fillRect(0, gy - 0.22 * S, W, 0.22 * S + 1); ctx.fillStyle = '#E6DCCF'; ctx.fillRect(0, gy, W, 0.3 * S); ctx.fillStyle = '#8E8996'; ctx.fillRect(0, gy + 0.3 * S, W, 0.9 * S); ctx.fillStyle = '#E6DCCF'; ctx.fillRect(0, gy + 1.2 * S, W, Math.max(1, H - gy - 1.2 * S));
          blit(SP.street, SX(0), gy, 0, 1, 1);
        }
        /* věž — jen viditelná patra */
        var nTop = sim.n, i0 = Math.max(0, Math.floor((camY - (H - ay) / S) / FH) - 1), i1 = Math.min(nTop, Math.ceil((camY + ay / S) / FH) + 1);
        var sqA = landT < 0.5 ? landK * 0.16 * Math.exp(-landT * 9) * Math.cos(landT * 30) : 0;
        var cK = collapse ? collapse.k : 1e9, cBroken = collapse && collapse.broken;
        for (i = i0; i <= i1; i++) {
          if (i > cK && cBroken) break;
          var sp = i === 0 ? SP.lobby : SP.floors[ftype[i]];
          floorPos(i, U, topH);
          var fx = FP.x, fy = FP.y, fa = FP.a, sxs = 1, sys = 1;
          if (i > cK) {
            var sd = collapse.sd, pxp = sim.tx[cK] + sd * 0.5, pyp = (cK + 1) * FH, lx = sim.tx[i] - pxp, ly = fy - pyp, ca = Math.cos(-sd * collapse.a), sn = Math.sin(-sd * collapse.a);
            fx = pxp + lx * ca - ly * sn; fy = pyp + lx * sn + ly * ca; fa = -sd * collapse.a;
          }
          if (i === nTop && sqA !== 0 && live) { sxs = 1 + sqA * 0.6; sys = 1 - sqA; fy -= FH * 0.5 * sqA; }
          var scx = SX(fx), scy = SY(fy);
          if (scy < -S || scy > H + S) continue;
          blit(sp, scx, scy, -fa, sxs, sys);
          if (i > 0) drawOcc(i, scx, scy, -fa, sxs, sys);
          if (i === nTop && flashT < 0.4 && live) { ctx.globalAlpha = (1 - flashT / 0.4) * 0.7; blit(SP.flash, scx, scy, -fa, 1, 1); ctx.globalAlpha = 1; }
        }
        if (roof.st > 0) {
          var rsq = roof.st === 3 && roof.landT < 0.4 ? 0.14 * Math.exp(-roof.landT * 9) * Math.cos(roof.landT * 30) : 0, rx = SX(roof.x), ry = SY(roof.y);
          if (roof.st === 1) drawRope(rx, ry - 0.9 * S, 0);
          blit(SP.roof, rx, ry, 0, 1 + rsq * 0.5, 1 - rsq);
        }
        if (live) drawCrane(lead);
        if (sim.st === ST_FALL && live) blit(SP.floors[ftype[sim.n + 1]], SX(sim.bx - sim.bvx * lead), SY(sim.by - sim.bvy * lead), -(sim.ba - sim.bva * lead), 1, 1);
        for (i = 0; i < NQ; i++) if (QA[i]) blit(SP.floors[QT[i]], SX(QX[i]), SY(QY[i]), QM[i] === 0 ? QAN[i] : -QAN[i], 1, 1);
        for (i = 0; i < NR; i++) {
          if (!RA[i] || RT[i] < 0) continue;
          var u = RAWAY[i] ? 0 : RT[i] / RD[i], scl = u > 0.85 ? 1 - (u - 0.85) / 0.15 * 0.55 : 1, rot = Math.sin(RT[i] * 3.2 + RPH[i]) * 0.22 * (1 - u);
          if (u > 0.9) ctx.globalAlpha = clamp(1 - (u - 0.9) / 0.1, 0, 1);
          blit(SP.fly[RID[i]], SX(RX[i]), SY(RY[i]), rot, scl, scl); ctx.globalAlpha = 1;
        }
        for (i = 0; i < NP; i++) {
          if (PT[i] >= PL[i]) continue; var t = PT[i] / PL[i], k = PK[i], px = SX(PX[i]), py = SY(PY[i]);
          if (px < -40 || px > W + 40 || py < -40 || py > H + 40) continue;
          if (k === 0) { ctx.globalAlpha = (1 - t) * 0.85; var z = PS[i] * (0.6 + t * 1.2); blit(SP.dust, px, py, 0, z, z); }
          else if (k === 1) { ctx.globalAlpha = 1 - t * t; var z2 = PS[i] * (1 - t * 0.6); blit(SP.spark, px, py, PR2[i], z2, z2); }
          else { ctx.globalAlpha = t > 0.8 ? (1 - t) * 5 : 1; blit(SP.conf[PC[i]], px, py, PR2[i], 1 / camZ, (Math.abs(Math.sin(PT[i] * 7 + i)) * 0.9 + 0.1) / camZ); }
        }
        ctx.globalAlpha = 1;
        drawClouds(true, alt);
        ax = axs; ay = ays;
      }
      function tileLayer(L, bottom) {
        var w = L.w * camZ, h = L.h * camZ, x0 = W / 2 - w / 2 - ((camX * S * 0.3) % w);
        while (x0 > 0) x0 -= w;
        for (var x = x0; x < W; x += w - 1) blitPx(L.cv, x, bottom - h, w, h);
      }
      var CLOUDS = []; (function () { var r = rng32(4242); for (var i = 0; i < 22; i++) CLOUDS.push({ y: 5 + r() * 28, x: r(), sp: 0.006 + r() * 0.012, t: i % 3, sc: 0.7 + r() * 0.6, a: 0.75 + r() * 0.25 }); })();
      var FRONT = [{ y: 17, x: 0.3, sp: 0.01, t: 0, sc: 1.5 }, { y: 25, x: 0.75, sp: 0.014, t: 1, sc: 1.3 }, { y: 33, x: 0.1, sp: 0.012, t: 2, sc: 1.6 }];
      function drawClouds(front, alt) {
        var L = front ? FRONT : CLOUDS, n = L.length, fade = 1 - clamp((alt - 70) / 30, 0, 0.85);
        for (var i = 0; i < n; i++) {
          var c = L[i], cl = SP.clouds[c.t], w = cl.w * c.sc * (0.35 + 0.65 * camZ), h = w * 0.45;
          var y = front ? ay - (c.y - camY) * S * 1.35 - h * 0.7 : ay - (c.y - camY * 0.55) * S - h * 0.7;
          if (y > H || y + h < 0) continue;
          var span = W + w + 40, x = ((c.x * span + T * c.sp * W) % span + span) % span - w - 20;
          ctx.globalAlpha = (front ? 0.5 : c.a) * fade; blitPx(cl.cv, x, y, w, h);
        }
        ctx.globalAlpha = 1;
      }
      var FLY = [{ k: 0, y: 2.2, sp: 0.6, x: 0.2 }, { k: 0, y: 3.4, sp: -0.5, x: 0.7 }, { k: 0, y: 5.5, sp: 0.7, x: 0.5 }, { k: 1, y: 11, sp: 0.08, x: 0.25 }, { k: 1, y: 17, sp: -0.06, x: 0.8 }, { k: 2, y: 24, sp: 0.5, x: 0.1 }, { k: 3, y: 62, sp: 0.12, x: 0.6 }];
      function drawFlyersBg() {
        for (var i = 0; i < FLY.length; i++) {
          var f = FLY[i], y = ay - (f.y - camY * 0.8) * S;
          if (y < -80 || y > H + 80) continue;
          var span = W + 200, x = ((f.x * span + T * f.sp * 60) % span + span) % span - 100;
          var sp = f.k === 0 ? (Math.floor(T * 6 + i) % 2 ? SP.bird0 : SP.bird1) : f.k === 1 ? SP.balloon : f.k === 2 ? SP.plane : SP.sat;
          blit(sp, x, y + Math.sin(T * 0.8 + i) * 6, f.k === 3 ? T * 0.1 : 0, f.sp < 0 ? -0.8 : 0.8, 0.8);
        }
      }
      function drawOcc(i, scx, scy, rot, sxs, sys) {
        var SL = SLOTS[TYPES[ftype[i]][0]], f = S / SP.k * dpr, co = Math.cos(rot) * f, si = Math.sin(rot) * f;
        for (var q = 0; q < SL.length; q++) {
          var o = occ[i * 3 + q]; if (o < 0) continue;
          var sp = SL[q][2] ? SP.occC[o] : SP.occR[o], pt = T - occT[i * 3 + q], pk = pt < 0.35 ? 1 + Math.sin(pt / 0.35 * Math.PI) * 0.18 : 1;
          var lx = SL[q][0] * SP.k, ly = SL[q][1] * SP.k;
          ctx.setTransform(co * sxs, si * sxs, -si * sys, co * sys, scx * dpr, scy * dpr);
          if (pk !== 1) ctx.transform(pk, 0, 0, pk, lx * (1 - pk), ly * (1 - pk));
          ctx.drawImage(sp.cv, lx - sp.ax * sp.k, ly - sp.ay * sp.k); drawN++;
        }
      }
      function drawRope(hx, hy, th) {
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.beginPath(); ctx.moveTo(hx - Math.sin(th) * H * 2, hy - Math.cos(th) * H * 2); ctx.lineTo(hx, hy);
        ctx.lineWidth = Math.max(2, S * 0.022); ctx.strokeStyle = '#3E2C26'; ctx.stroke(); drawN++;
        blit(SP.hook, hx, hy, th, 1, 1);
      }
      var HPR = { x: 0, y: 0, th: 0, vx: 0, vy: 0, thv: 0, L: 0 };
      function drawCrane(lead) {
        var st = sim.st;
        if (st === ST_SPAWN || st === ST_HANG) {
          sim.hang(sim.ph - sim.D.om * lead, HPR);
          var bx = HPR.x, by = HPR.y + sim.ev * lead * 0, ba = HPR.th * 0.3, cb = Math.cos(ba), sb = Math.sin(ba), th = HPR.th;
          var hd = FH * 0.5 + 0.36, hx = bx - Math.sin(th) * hd, hy = by + Math.cos(th) * hd, X = SX(hx), Y = SY(hy);
          /* oka lana k horním rohům patra (rotace o ba kolem středu, y nahoru) */
          var tlx = bx - 0.4 * cb - FH * 0.5 * sb, tly = by - 0.4 * sb + FH * 0.5 * cb, trx = bx + 0.4 * cb - FH * 0.5 * sb, tryy = by + 0.4 * sb + FH * 0.5 * cb;
          var hbx = hx + Math.sin(th) * 0.24, hby = hy - Math.cos(th) * 0.24;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.beginPath();
          ctx.moveTo(X - Math.sin(th) * H * 2.2, Y - Math.cos(th) * H * 2.2); ctx.lineTo(X, Y);
          ctx.moveTo(SX(tlx), SY(tly)); ctx.lineTo(SX(hbx), SY(hby)); ctx.lineTo(SX(trx), SY(tryy));
          ctx.lineWidth = Math.max(2, S * 0.022); ctx.strokeStyle = '#3E2C26'; ctx.lineJoin = 'round'; ctx.stroke(); drawN++;
          blit(SP.hook, X, Y, -th, 1, 1);
          blit(SP.floors[ftype[sim.n + 1]], SX(bx), SY(by), -ba, 1, 1);
        } else {
          var r = clamp(relT / 0.45, 0, 1), up = r * r * 5;
          var hx2 = sim.px, hy2 = (st === ST_FALL ? sim.pivotY() : sim.pivotY() - FH) - LC + FH * 0.5 + 0.36 + up;
          drawRope(SX(hx2), SY(hy2), 0);
        }
      }

      /* ----- smyčka ----- */
      var frameMs = new Float32Array(900), workMs = new Float32Array(900), drawMs = new Float32Array(900), frameN = 0;
      function frame(now) {
        raf = 0; if (gone) return;
        raf = requestAnimationFrame(frame);
        if (!SP && !layout()) return;
        var dt = lastNow ? (now - lastNow) / 1000 : 0.016, rawDt = dt; lastNow = now;
        frameMs[frameN % 900] = dt * 1000; frameN++;
        if (dt > 0.1) dt = 0.1; if (dt < 0) dt = 0;
        var w0 = performance.now();
        if (!manual && mode !== 'pause') advance(dt * timeScale);
        simWall = now - acc / Math.max(timeScale, 1e-3) * 1000;
        render(mode === 'play' ? acc / DT : 1, mode === 'pause' ? 0 : dt * timeScale);
        var wk = performance.now() - w0;
        if (mode === 'play' && started && !manual) { runStat(rawDt * 1000, wk); adapt(rawDt * 1000, wk); }
        workMs[(frameN - 1) % 900] = wk; drawMs[(frameN - 1) % 900] = drawN;
      }
      /* statistiky (diagnostika + testy) */
      var ST = { n: 0, sum: 0, h25: 0, h50: 0, max: 0, wsum: 0, wmax: 0, dsum: 0, dmax: 0 }, STH = new Float32Array(6000), STW = new Float32Array(6000), runT = 0;
      function runStatReset() { ST.n = 0; ST.sum = 0; ST.h25 = 0; ST.h50 = 0; ST.max = 0; ST.wsum = 0; ST.wmax = 0; ST.dsum = 0; ST.dmax = 0; runT = 0; }
      function runStat(ms, wk) {
        runT += ms / 1000; if (runT < 0.3 || ms > 1000) return;
        if (ST.n < 6000) { STH[ST.n] = ms; STW[ST.n] = wk; }
        ST.n++; ST.sum += ms; if (ms > 25) ST.h25++; if (ms > 50) ST.h50++; if (ms > ST.max) ST.max = ms; ST.wsum += wk; if (wk > ST.wmax) ST.wmax = wk; ST.dsum += drawN; if (drawN > ST.dmax) ST.dmax = drawN;
      }
      /* adaptivní rozlišení (jako Missi běží): okna 2 s v prvních ~6 s hraní, max. 2 snížení; ustálených 30 fps (úsporný režim iOS) se nesnižuje */
      var AQ = new Float32Array(240), aqN = 0, aqWin = 0, aqW = 0, playT = 0, cap30 = false, qDrops = 0;
      function adapt(ms, wk) {
        playT += ms / 1000; if (playT < 0.8 || aqWin >= 3 || qDrops >= 2 || cap30) return;
        if (aqN < 240) AQ[aqN++] = ms; aqW += wk;
        var sum = 0; for (var i = 0; i < aqN; i++) sum += AQ[i];
        if (sum < 2000) return;
        var srt = Array.prototype.slice.call(AQ, 0, aqN).sort(function (x, y) { return x - y; }), med = srt[aqN >> 1], wkm = aqW / aqN;
        var in30 = 0; for (i = 0; i < aqN; i++) if (AQ[i] > 29 && AQ[i] < 38) in30++;
        if (in30 > aqN * 0.85 && wkm < 10) cap30 = true;
        else if ((sum / aqN > 20 || med > 19.5) && dprK > 0.6) { dprK = dprK > 0.9 ? 0.75 : 0.6; qDrops++; dpr = dpr0 * dprK; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
        aqN = 0; aqW = 0; aqWin++;
      }

      layout();
      newRun();
      raf = requestAnimationFrame(frame);

      /* ----- testovací háček (jen ?dev) ----- */
      if (DEV) {
        window.__vezTest = {
          seed: function (n) { nextSeed = n; },
          restart: function () { newRun(); },
          state: function () {
            return { mode: mode, st: sim.st, n: sim.n, lives: sim.lives, combo: sim.combo, bestCombo: sim.bestCombo, perfects: sim.perfects, tumbles: sim.tumbles, pop: sim.pop, popShown: popShown, W: sim.W, U: sim.U, over: sim.over, endKind: endKind,
              submitted: submitted, submits: submits, result: result, cardShown: card.style.display === 'block', finalScore: finalScore, seed: seed, T: T, started: started, raf: !!raf,
              Wpx: W, Hpx: H, s: s, dpr: dpr, qDrops: qDrops, cap30: cap30, builds: builds, buildMs: buildMs, camZ: camZ, roof: roof.st, collapse: !!collapse, missiAt: missiAt, releases: sim.releases, evN: sim.evN, lastD: sim.evD, pw: sim.D.pw, residents: RA.reduce(function (a, b) { return a + b; }, 0) };
          },
          hangScreen: function () { sim.hang(sim.ph, HPR); return { x: SX(HPR.x), y: SY(HPR.y), topX: SX(sim.topX + sim.U), topY: SY((sim.n + 1) * FH), canRelease: sim.st === ST_HANG }; },
          release: function () { tapAt(0); return sim.st; },
          autopilot: function (on, sigma, offMs) { autoOn = !!on; autoSigma = sigma || 0; autoOff = offMs || 0; autoSched = -1; },
          manual: function (on) { manual = !!on; },
          step: function (n, dt) { for (var i = 0; i < n; i++) { advance(dt || DT); render(mode === 'play' ? acc / DT : 1, dt || DT); } return mode; },
          timeScale: function (k) { timeScale = k; },
          setW: function (w) { sim.W = w; },
          setLives: function (l) { sim.lives = l; hudUpdate(true); },
          forceTopple: function () { sim.W = WMAX + 0.01; },
          forceOver: function (kind) { if (mode === 'play') { sim.st = ST_OVER; sim.over = kind || 'lives'; startEnd(); } },
          diag: function () { return diagText(); },
          frames: function (reset) { var n = Math.min(frameN, 900), a = []; for (var i = 0; i < n; i++) a.push(frameMs[i]); if (reset) frameN = 0; return a; },
          draws: function () { var n = Math.min(frameN, 900), a = []; for (var i = 0; i < n; i++) a.push(drawMs[i]); return a; },
          stats: function () {
            var n = Math.min(ST.n, 6000), a = Array.prototype.slice.call(STH, 0, n).sort(function (x, y) { return x - y; }), w = Array.prototype.slice.call(STW, 0, n).sort(function (x, y) { return x - y; });
            return { frames: ST.n, avgMs: ST.n ? ST.sum / ST.n : 0, p50: a[n >> 1] || 0, p95: a[Math.floor(n * 0.95)] || 0, max: ST.max, h25: ST.h25, h50: ST.h50, workAvg: ST.n ? ST.wsum / ST.n : 0, workP95: w[Math.floor(n * 0.95)] || 0, workMax: ST.wmax, drawAvg: ST.n ? ST.dsum / ST.n : 0, drawMax: ST.dmax, dpr: dpr, drops: qDrops, cap30: cap30, builds: builds };
          },
          dprK: function (k) { dprK = k; dpr = dpr0 * dprK; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); },
          jump: function (n) { for (var i = 0; i < n; i++) { sim.n++; sim.tx[sim.n] = sim.topX + (Math.random() - 0.5) * 0.06; sim.topX = sim.tx[sim.n]; var sl = freeSlot(sim.n); if (sl >= 0 && Math.random() < 0.6) { occ[sim.n * 3 + sl] = Math.floor(Math.random() * 6); popShown++; } } diff(sim.n, sim.D); sim.dn = sim.n; camY = (sim.n + 1) * FH; camX = sim.topX; sim.px = sim.topX; nextMile = Math.ceil((sim.n + 1) / 10) * 10; started = true; hint.style.opacity = '0'; hudUpdate(true); },
          missiIn: function () { missiCool = 0; var r0 = rnd; rnd = function () { return 0.01; }; spawnResidents(sim.n, 1, true); rnd = r0; }
        };
      }

      return {
        update: function (inf) { info = inf; me = inf.me; other = inf.other; hudUpdate(true); },
        destroy: function () {
          gone = true; if (raf) cancelAnimationFrame(raf); raf = 0; if (ro) ro.disconnect(); clearTimeout(diagT); clearTimeout(popTimer); clearTimeout(banT);
          root.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis);
          if (DEV && window.__vezTest) delete window.__vezTest;
          if (root.parentNode) root.parentNode.removeChild(root);
        }
      };
    }
  });

})();
