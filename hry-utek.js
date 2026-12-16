/* Missi na útěku — hra na rekord (viz hry/SPEC.md + SPEC_SOLO.md).
   Běh ve třech pruzích, kamera za Missi (pseudo-3D). Missi utíká babičce (pokakaná zahrádka) a honí kočku.
   Ovládání: tah doleva/doprava = pruh, nahoru (nebo ťuk) = skok, dolů = podklouznutí (ve vzduchu = střemhlav dolů).
   Výkon: všechno (Missi, překážky, kulisy, zem, obloha) se předkreslí do bitmap jednou pro velikost plochy;
   snímek hry = jen drawImage. Fyzika s pevným krokem 1/120 s + interpolace. Jádro (fyzika, generátor, bot) je
   čisté a běží i v Node (tools_utek/bot.js). Soubor se skládá z tools_utek/src/*.js (tools_utek/build.py). */
(function () {
  'use strict';

  /* ======================================================================
     1) JÁDRO — fyzika (čisté funkce, sdílí hra, bot i testy)
     ====================================================================== */
  var DT = 1 / 120;
  var V0 = 9, V1 = 17.5, VRAMP = 1900;                 /* rychlost m/s: start → strop za ~1900 m (≈ 2,5 min) */
  /* nekonečná část: po ~2 km už hra neplochne — E roste 0→1 (6 km ≈ 0,39, 15 km ≈ 0,80, 25 km ≈ 0,94) a s ním rychlost, hustota i vzory */
  var V2 = 24, EZ0 = 2000, EZK = 8000;
  function endAt(z) { return z <= EZ0 ? 0 : 1 - Math.exp(-(z - EZ0) / EZK); }
  function speedAt(z) { var u = z > 0 ? z / VRAMP : 0; if (u > 1) u = 1; return V0 + (V1 - V0) * (u * (2 - u)) + (V2 - V1) * endAt(z); }
  var TJ = 0.6, JH = 1.05, JV = 4 * JH / TJ, GRAV = 8 * JH / (TJ * TJ);   /* skok: doba ve vzduchu, výška */
  var TSL = 0.62, TLANE = 0.11, DIVE = 2.4;            /* podklouznutí, přechod pruhu, střemhlav (× rychlost skoku) */
  var MB0 = -0.3, MB1 = 0.38, MHW = 0.22;              /* Missi: tělo za/před bodem z, poloviční šířka (pruh = 1 m) */
  var OHW = 0.4;                                        /* poloviční šířka překážky */
  var M_GAME = 0.07, M_BOT = -0.04;                     /* hra je shovívavá, bot přísnější */
  var LOW = 1, HIGH = 2, BLOCK = 3;
  var KIND = {
    log: { c: LOW, h: 0.42, d: 0.55 }, puddle: { c: LOW, h: 0.07, d: 1.25 }, hog: { c: LOW, h: 0.34, d: 0.5 }, pot: { c: LOW, h: 0.5, d: 0.45 },
    line: { c: HIGH, y0: 0.55, d: 0.3 }, branch: { c: HIGH, y0: 0.58, d: 0.45 }, bar: { c: HIGH, y0: 0.52, d: 0.24 },
    barrow: { c: BLOCK, h: 1.5, d: 1.15 }, bin: { c: BLOCK, h: 1.5, d: 0.7 }, gnomes: { c: BLOCK, h: 1.5, d: 0.75 }, bike: { c: BLOCK, h: 1.5, d: 1.5 }
  };
  var LOWK = ['log', 'puddle', 'hog', 'pot'], HIGHK = ['line', 'branch', 'bar'], BLOCKK = ['barrow', 'bin', 'gnomes', 'bike'];
  /* události kroku (bity) */
  var EV_JUMP = 1, EV_SLIDE = 2, EV_LAND = 4, EV_LANE = 8, EV_HIT = 16, EV_CAUGHT = 32, EV_SHIELD = 64, EV_BUMP = 128, EV_KNOCK = 256, EV_NEAR = 512, EV_GOT = 1024, EV_CAT = 2048, EV_WALL = 4096, EV_POWER = 8192;
  var CAT_EVERY = 250, CAT_OFF = 125;   /* kočka je skoro chycená v 125, 375, 625 … m (mezi milníky po 250 m) */

  function Body() {
    this.z = 0; this.pz = 0; this.x = 0; this.px = 0; this.lane = 1; this.xf = 0; this.lt = 9; this.lprev = 1;
    this.y = 0; this.py = 0; this.vy = 0; this.air = false; this.drop = false; this.slide = 0; this.slT = 9;
    this.vm = 1; this.stum = 0; this.inv = 0; this.close = 0; this.caught = false;
    this.zoom = 0; this.mag = 0; this.shield = 0; this.x2 = 0; this.sq = 0; this.buf = 0; this.bufT = 0;
    this.balls = 0; this.bones = 0; this.bonus = 0; this.bonusF = 0; this.jumps = 0; this.slides = 0; this.hits = 0; this.near = 0; this.cats = 0; this.powers = 0;
    this.cleanZ = 0; this.bestClean = 0; this.i0 = 0; this.j0 = 0; this.hitO = null; this.t = 0; this.lastAct = 0;
  }
  function laneX(l) { return l - 1; }
  /* cfg: délky vylepšení */
  function Cfg() { this.mag = 8; this.shield = 14; this.x2 = 10; this.zoom = 3.2; this.sq = 6; }
  function easeOut(u) { return u >= 1 ? 1 : 1 - (1 - u) * (1 - u) * (1 - u); }

  /* vstup: 1 vlevo, 2 vpravo, 3 nahoru (skok), 4 dolů (podklouznutí / střemhlav) */
  function input(b, a) {
    var ev = 0; if (b.caught) return 0;
    b.lastAct = a;
    if (a === 1 || a === 2) {
      var nl = b.lane + (a === 1 ? -1 : 1);
      if (nl < 0 || nl > 2) return EV_WALL;
      b.lprev = b.lane; b.lane = nl; b.xf = b.x; b.lt = 0; ev |= EV_LANE;
    } else if (a === 3) {
      if (!b.air) { doJump(b); ev |= EV_JUMP; } else { b.buf = 3; b.bufT = 0.3; }
    } else if (a === 4) {
      if (b.air) { if (b.vy > -JV * DIVE) b.vy = -JV * DIVE; b.drop = true; }
      else { if (b.slide <= 0) { b.slides++; ev |= EV_SLIDE; } b.slide = TSL; b.slT = 0; }
    }
    return ev;
  }
  function doJump(b) { b.air = true; b.vy = JV; b.slide = 0; b.drop = false; b.jumps++; }

  /* jeden krok: W = {obs, items}, m = okraj hitboxu (+ hra shovívavá, − bot přísný) */
  function step(b, W, m, cfg) {
    var ev = 0; if (b.caught) return 0;
    b.pz = b.z; b.px = b.x; b.py = b.y; b.t += DT;
    /* rychlost: zakopnutí zpomalí a pomalu se vrací, zoomies zrychlí */
    var tgt = b.zoom > 0 ? 1.55 : 1;
    if (b.stum > 0) { b.stum -= DT; tgt = 0.55 + 0.45 * Math.max(0, 1 - b.stum / 0.55) * 0; }
    b.vm += (tgt - b.vm) * Math.min(1, DT * (b.stum > 0 ? 30 : tgt > b.vm ? 3.5 : 2.2));
    var v = speedAt(b.z) * b.vm;
    b.z += v * DT;
    if (b.sq > 0) { b.bonusF += v * DT; }
    /* pruh */
    if (b.lt < TLANE) { b.lt += DT; b.x = b.xf + (laneX(b.lane) - b.xf) * easeOut(b.lt / TLANE); } else b.x = laneX(b.lane);
    /* skok / pád / podklouznutí */
    if (b.air) {
      b.vy -= GRAV * (b.drop ? 1.6 : 1) * DT; b.y += b.vy * DT;
      if (b.y <= 0) {
        b.y = 0; b.vy = 0; b.air = false; ev |= EV_LAND;
        if (b.drop) { b.drop = false; b.slide = TSL; b.slT = 0; b.slides++; ev |= EV_SLIDE; }
        else if (b.buf === 3 && b.bufT > 0) { doJump(b); ev |= EV_JUMP; }
        b.buf = 0;
      }
    } else if (b.slide > 0) { b.slide -= DT; b.slT += DT; }
    if (b.bufT > 0) { b.bufT -= DT; if (b.bufT <= 0) b.buf = 0; }
    if (b.inv > 0) b.inv -= DT;
    if (b.close > 0) b.close -= DT;
    if (b.zoom > 0) { b.zoom -= DT; if (b.zoom <= 0) b.inv = Math.max(b.inv, 0.8); }
    if (b.mag > 0) b.mag -= DT; if (b.x2 > 0) b.x2 -= DT; if (b.sq > 0) b.sq -= DT;
    if (b.shield > 0) b.shield -= DT;
    /* kočka: každých 250 m ji Missi skoro chytí */
    if (Math.floor((b.z + CAT_OFF) / CAT_EVERY) > b.cats) { b.cats++; b.bonus += 25; ev |= EV_CAT; }
    ev |= collide(b, W, m);
    ev |= collect(b, W, cfg);
    var cz = b.z - b.cleanZ; if (cz > b.bestClean) b.bestClean = cz;
    return ev;
  }
  function collide(b, W, m) {
    var O = W.obs, n = O.length, ev = 0, z0 = b.z + MB0 + m, z1 = b.z + MB1 - m, pz0 = b.pz + MB0 + m, pz1 = b.pz + MB1 - m;
    while (b.i0 < n && O[b.i0].z + O[b.i0].d < b.z - 3) b.i0++;
    var top = b.slide > 0 && !b.air ? 0.32 : b.y + 0.68, lw = OHW + MHW - m;
    for (var i = b.i0; i < n; i++) {
      var o = O[i]; if (o.z > z1 + 0.5) break;
      if (o.hit) continue;
      var lx = laneX(o.lane), zo = z1 > o.z && z0 < o.z + o.d;
      if (!zo) {
        if (!o.passed && z0 >= o.z + o.d) { o.passed = true; if (o.nearF) { b.near++; b.bonus += 2; ev |= EV_NEAR; } }
        continue;
      }
      var dx = Math.abs(b.x - lx), vert;
      if (o.c === LOW) vert = b.y < o.h - m; else if (o.c === HIGH) vert = top > o.y0 + m; else vert = true;
      if (dx < lw && vert) {
        if (b.zoom > 0) { o.hit = 2; ev |= EV_KNOCK; continue; }
        if (b.inv > 0) continue;
        /* náraz bokem do blokující překážky vedle (při změně pruhu) → odraz zpět + zakopnutí */
        var side = o.c === BLOCK && pz1 > o.z && pz0 < o.z + o.d && Math.abs(b.px - lx) >= lw - 0.02;
        if (side) { b.lane = b.lprev; b.xf = b.x; b.lt = 0; ev |= EV_BUMP; } else o.hit = 1;
        b.hitO = o; b.hits++; b.cleanZ = b.z;
        if (b.shield > 0) { b.shield = 0; b.inv = 1.0; ev |= EV_SHIELD; continue; }
        if (b.close > 0) { b.caught = true; return ev | EV_HIT | EV_CAUGHT; }
        b.stum = 0.5; b.vm = 0.55; b.inv = 1.1; b.close = 5.5; ev |= EV_HIT;
        if (side) o.nearF = false;
        continue;
      }
      /* těsně: o kousek vedle nebo těsně nad */
      if (!o.nearF && b.inv <= 0 && b.zoom <= 0) {
        /* těsně: uhnula z pruhu překážky na poslední chvíli, přeskočila nízko, nebo podklouzla na poslední chvíli */
        if (dx >= lw && dx < 1.2 && b.lt < 0.24 && b.lprev === o.lane && o.c === BLOCK) o.nearF = true;
        else if (dx < lw && o.c === LOW && b.y < o.h + 0.12 && Math.abs(b.z - o.z - o.d * 0.5) < 0.12) o.nearF = true;
        else if (dx < lw && o.c === HIGH && b.slide > 0 && b.slT < 0.2) o.nearF = true;
      }
    }
    return ev;
  }
  var ITEMR = { ball: 0.36, gold: 0.42, sq: 0.42, bone: 0.42, mag: 0.48, shield: 0.48, x2: 0.48, zoom: 0.48 };
  function collect(b, W, cfg) {
    var I = W.items, n = I.length, ev = 0, pull = b.mag > 0 || b.zoom > 0;
    while (b.j0 < n && I[b.j0].z < b.z - 4) b.j0++;
    var top = b.slide > 0 && !b.air ? 0.45 : b.y + 0.9;
    for (var i = b.j0; i < n; i++) {
      var it = I[i]; if (it.z > b.z + 12) break;
      if (it.got) continue;
      var near = it.z > b.z + MB0 - 0.2 && it.z < b.z + MB1 + 0.25, r = ITEMR[it.k];
      var hitm = near && Math.abs(b.x - laneX(it.lane)) < r + MHW && it.y > b.y - 0.35 && it.y < top + 0.2;
      var mg = pull && (it.k === 'ball' || it.k === 'gold' || (b.zoom > 0 && it.k !== 'zoom')) && it.z < b.z + (b.zoom > 0 ? 9 : 7) && it.z > b.z - 0.5;
      if (!hitm && !mg) continue;
      it.got = mg && !hitm ? 2 : 1; it.gz = b.z; ev |= EV_GOT;
      var mul = b.x2 > 0 ? 2 : 1;
      switch (it.k) {
        case 'ball': b.balls += mul; b.bonus += mul; break;
        case 'gold': b.balls += 10 * mul; b.bonus += 10 * mul; break;
        case 'bone': b.bones += 1; b.bonus += 5; break;
        case 'sq': b.sq = cfg.sq; b.bonus += 3; b.powers++; ev |= EV_POWER; break;
        case 'mag': b.mag = cfg.mag; b.powers++; b.bonus += 3; ev |= EV_POWER; break;
        case 'shield': b.shield = cfg.shield; b.powers++; b.bonus += 3; ev |= EV_POWER; break;
        case 'x2': b.x2 = cfg.x2; b.powers++; b.bonus += 3; ev |= EV_POWER; break;
        case 'zoom': b.zoom = cfg.zoom; b.powers++; b.bonus += 3; b.vm = Math.max(b.vm, 1.2); ev |= EV_POWER; break;
      }
    }
    return ev;
  }
  function scoreOf(b) { return Math.floor(b.z) + b.bonus + Math.floor(b.bonusF); }

  /* ======================================================================
     2) GENERÁTOR — řady překážek zarovnané napříč pruhy; vždy existuje průchozí cesta
        (stavba po „bezpečné stopě" + bot v tools_utek/bot.js to ověřuje fyzikou hry)
     ====================================================================== */
  function rng32(seed) {
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  function World() { this.obs = []; this.items = []; this.rows = []; }
  /* odemykání vzorů po vzdálenosti (nový typ zhruba každých 150–200 m) */
  var UNLOCK = [['jump1', 0], ['dodge1', 140], ['slide1', 300], ['double', 460], ['wallL', 620], ['mixed', 790], ['wallH', 950], ['zigzag', 1120], ['combo', 1300], ['tunnel', 1480]];
  function Gen(seed) {
    this.r = rng32(seed); this.z = 34; this.p = 1; this.pAct = 0; this.pZ = 0; this.pD = 0; this.n = 0; this.log = null;
    this.nextBone = 300; this.nextPow = 330; this.nextGold = 520; this.nextSq = 700; this.since = 0; this.made = 0; this.last = '';
    this.powIdx = Math.floor(this.r() * 4);
  }
  Gen.prototype.rr = function (a, b) { return a + (b - a) * this.r(); };
  Gen.prototype.ri = function (n) { return Math.floor(this.r() * n); };
  Gen.prototype.pick = function (a) { return a[Math.floor(this.r() * a.length)]; };
  function diffAt(z) { var d = (z - 80) / 2000; return d < 0 ? 0 : d > 1 ? 1 : d; }
  /* časová rezerva mezi akcemi na stopě (s) — lidská reakce + doba akce */
  function needT(prevAct, act, lanes, D, E) {
    E = E || 0;
    var t = 0.36 - 0.06 * D + lanes * 0.13;   /* fyzická rezerva se s E nezkracuje (ověřeno botem) */
    if (prevAct === 1 && act === 1) t = Math.max(t, 0.62);
    else if (prevAct && act) t = Math.max(t, 0.6);   /* dvě akce po sobě: nikdy pod 0,6 s (bot) */
    return t + (1 - D) * 0.22;
  }
  /* přidá jednu řadu v z: cells = [kind|null ×3]; vrací max hloubku */
  Gen.prototype.row = function (W, z, cells) {
    var dm = 0, row = { z: z, k: [null, null, null], d: 0 };
    for (var l = 0; l < 3; l++) {
      var k = cells[l]; if (!k) continue; var K = KIND[k];
      W.obs.push({ z: z, lane: l, k: k, c: K.c, h: K.h || 0, y0: K.y0 || 0, d: K.d, hit: 0, passed: false, nearF: false, seed: (this.r() * 1e6) | 0 });
      row.k[l] = k; if (K.d > dm) dm = K.d;
    }
    row.d = dm; W.rows.push(row); return dm;
  };
  Gen.prototype.item = function (W, k, lane, z, y) { W.items.push({ k: k, lane: lane, z: z, y: y, got: 0, gz: 0 }); };
  /* míčky po stopě od z0 do z1 v pruhu (mimo překážky) */
  Gen.prototype.trail = function (W, lane, z0, z1, gap) {
    for (var z = z0; z <= z1; z += gap || 1.7) this.item(W, 'ball', lane, z, 0.32);
  };
  /* oblouk míčků přes nízkou překážku — učí, kdy skočit */
  Gen.prototype.arc = function (W, lane, zo, v) {
    var zt = zo - v * 0.16;
    for (var i = 0; i < 5; i++) { var t = 0.06 + i * 0.12, y = JV * t - GRAV * t * t / 2; this.item(W, 'ball', lane, zt + v * t + 0.3, 0.32 + y * 0.92); }
  };
  Gen.prototype.unlocked = function (z) { var a = []; for (var i = 0; i < UNLOCK.length; i++) if (z >= UNLOCK[i][1]) a.push(UNLOCK[i][0]); return a; };
  Gen.prototype.choose = function (z) {
    var u = this.unlocked(z), D = diffAt(z), E = endAt(z), w = [], i;
    for (i = 0; i < u.length; i++) {
      var k = u[i], wt = { jump1: 3 - 2 * D - 0.6 * E, dodge1: 3 - 1.8 * D - 0.7 * E, slide1: 2.2 - 1 * D - 0.6 * E, double: 3, wallL: 1.2 + 0.5 * E, mixed: 1.8 + D + E, wallH: 1.1 + 0.5 * E, zigzag: 1 + 1.5 * D + 1.5 * E, combo: 0.8 + 1.4 * D + 1.8 * E, tunnel: 0.8 + D + E }[k];
      if (k === this.last && (k === 'zigzag' || k === 'combo' || k === 'tunnel' || k === 'wallL' || k === 'wallH')) wt *= 0.15;
      /* nově odemčený vzor se ukáže hned */
      for (var q = 0; q < UNLOCK.length; q++) if (UNLOCK[q][0] === k && z - UNLOCK[q][1] < 60 && this.last !== k) wt += 25;
      w.push(k, wt);
    }
    if (this.since > 7 - 2 * D + 4 * E && this.r() < 0.4 - 0.15 * E) return 'breath';
    var tot = 0; for (i = 1; i < w.length; i += 2) tot += w[i];
    var x = this.r() * tot; for (i = 0; i < w.length; i += 2) { x -= w[i + 1]; if (x <= 0) return w[i]; }
    return w[0];
  };
  /* další řada na stopě: vrátí z řady s dodrženou rezervou od předchozí akce */
  Gen.prototype.rowZ = function (act, lanes, gapK) {
    var z = this.pZ, v = speedAt(z), D = diffAt(z), E = endAt(z);
    /* rytmus: prvních 300 m klidně, kolem 600 m ~1 s mezi řadami, u stropu rychlosti ~0,6 s */
    var gT = (z < 300 ? 1.35 : z < 600 ? 1.35 - 0.33 * (z - 300) / 300 : Math.max(0.6, 1.02 - 0.42 * (z - 600) / 1300) - 0.15 * E) * (gapK || 1);
    var t = Math.max(gT, needT(this.pAct, act, lanes, D, E));
    return this.pZ + this.pD + 0.75 + v * t;
  };
  Gen.prototype.advance = function (z, d, lane, act) { this.pZ = z; this.pD = d; this.p = lane; this.pAct = act; };
  /* náhodná nová stopa (o 0–1 pruh, výjimečně 2) */
  Gen.prototype.newLane = function (allow2) {
    var p = this.p, c = [];
    for (var l = 0; l < 3; l++) { var dl = Math.abs(l - p); if (dl === 0) c.push(l); if (dl === 1) c.push(l, l); if (dl === 2 && allow2) c.push(l); }
    return this.pick(c);
  };
  Gen.prototype.others = function (p) { return p === 0 ? [1, 2] : p === 1 ? [0, 2] : [0, 1]; };
  Gen.prototype.next = function (W) {
    var kind = !this.made ? 'intro' : this.choose(this.z), D = diffAt(this.z), r = this, i, z, l, p, cells, d, v;
    if (this.pZ === 0) { this.pZ = this.z - 20; this.pD = 0; }
    var z0 = this.z, add2 = this.r() < 0.15 + 0.25 * D + 0.3 * endAt(this.z);
    function filler(c) { /* náhodná překážka do volného pruhu podle obtížnosti */
      var u = r.r(); if (c === 'block' || (c === undefined && u < 0.45 + 0.2 * D + 0.1 * endAt(r.z))) return r.pick(BLOCKK);
      if (c === 'low' || (c === undefined && u < 0.75)) return r.pick(LOWK); return r.pick(HIGHK);
    }
    switch (kind) {
      case 'intro': {
        this.trail(W, 1, 8, 30, 1.8); this.pZ = 30; this.pD = 0; this.z = 38; this.last = kind; this.made++; return kind;
      }
      case 'breath': {
        v = speedAt(this.pZ); z = this.pZ + this.pD + 1;
        var len = v * this.rr(1.3, 2.0), lane = this.newLane(true);
        this.trail(W, lane, z + 2, z + len - 2, 1.6);
        this.specials(W, lane, z + len * 0.5, true);
        this.pZ = z + len - v * 0.8; this.pD = 0; this.p = lane; this.pAct = 0; this.since = 0; this.z = this.pZ;
        break;
      }
      case 'jump1': case 'slide1': case 'dodge1': {
        var act = kind === 'jump1' ? 1 : kind === 'slide1' ? 2 : 0;
        p = this.newLane(false); z = this.rowZ(act, Math.abs(p - this.p));
        cells = [null, null, null];
        if (act === 1) { cells[p] = this.pick(LOWK); if (D > 0.15 && this.r() < 0.5) cells[this.pick(this.others(p))] = filler(); }
        else if (act === 2) { cells[p] = this.pick(HIGHK); if (D > 0.15 && this.r() < 0.5) cells[this.pick(this.others(p))] = filler(); }
        else { var o = this.pick(this.others(p)); cells[o] = this.pick(BLOCKK); if (D > 0.2 && this.r() < 0.4) { var o2 = this.others(p); cells[o2[0] === o ? o2[1] : o2[0]] = filler(); } }
        d = this.row(W, z, cells); this.lead(W, p, z, act);
        this.advance(z, d, p, act); break;
      }
      case 'double': {
        p = this.newLane(add2); var lanes = Math.abs(p - this.p), act2 = this.r() < 0.35 + 0.3 * D ? (this.r() < 0.5 ? 1 : 2) : 0;
        z = this.rowZ(act2, lanes); cells = [null, null, null];
        var oo = this.others(p); cells[oo[0]] = filler(); cells[oo[1]] = filler();
        if (act2 === 1) cells[p] = this.pick(LOWK); else if (act2 === 2) cells[p] = this.pick(HIGHK);
        d = this.row(W, z, cells); this.lead(W, p, z, act2); this.advance(z, d, p, act2); break;
      }
      case 'wallL': case 'wallH': {
        var a3 = kind === 'wallL' ? 1 : 2; p = this.newLane(false); z = this.rowZ(a3, Math.abs(p - this.p), 1.1);
        var kk = a3 === 1 ? this.pick(['log', 'log', 'pot', 'hog']) : this.pick(['line', 'line', 'bar']);
        cells = [kk, kk, kk]; if (a3 === 1 && this.r() < 0.4) cells[this.ri(3)] = this.pick(LOWK);
        d = this.row(W, z, cells); this.lead(W, p, z, a3); this.advance(z, d, p, a3); break;
      }
      case 'mixed': {
        p = this.newLane(add2); var a4 = this.r() < 0.5 ? 1 : 2; z = this.rowZ(a4, Math.abs(p - this.p));
        cells = [null, null, null]; cells[p] = a4 === 1 ? this.pick(LOWK) : this.pick(HIGHK);
        var o4 = this.others(p), sw = this.r() < 0.5;
        cells[o4[sw ? 0 : 1]] = this.pick(BLOCKK); cells[o4[sw ? 1 : 0]] = a4 === 1 ? this.pick(HIGHK) : this.pick(LOWK);
        d = this.row(W, z, cells); this.lead(W, p, z, a4); this.advance(z, d, p, a4); break;
      }
      case 'zigzag': {
        var nz = 3 + (D > 0.5 && this.r() < 0.5 ? 1 : 0);
        for (i = 0; i < nz; i++) {
          p = this.newLane(false); if (i > 0 && p === this.p) p = this.p === 1 ? (this.r() < 0.5 ? 0 : 2) : 1;
          z = this.rowZ(0, Math.abs(p - this.p), 0.85); cells = [null, null, null];
          var oz = this.others(p); cells[oz[0]] = this.pick(BLOCKK); cells[oz[1]] = this.pick(BLOCKK);
          d = this.row(W, z, cells); this.lead(W, p, z, 0); this.advance(z, d, p, 0);
        }
        break;
      }
      case 'combo': {                             /* skok a hned podklouznutí (nebo naopak) — střemhlav dolů */
        var first = this.r() < 0.6 ? 1 : 2;
        for (i = 0; i < 2; i++) {
          var a5 = i === 0 ? first : 3 - first; p = i === 0 ? this.newLane(false) : this.p;
          z = this.rowZ(a5, Math.abs(p - this.p), 0.8);
          var k5 = a5 === 1 ? this.pick(['log', 'pot']) : this.pick(['line', 'bar']);
          cells = [k5, k5, k5]; if (this.r() < 0.5) { cells[this.pick(this.others(p))] = this.pick(BLOCKK); }
          d = this.row(W, z, cells); this.lead(W, p, z, a5); this.advance(z, d, p, a5);
        }
        break;
      }
      case 'tunnel': {                            /* řada zaparkovaných věcí v jednom pruhu, vedle skoky/podklouznutí */
        var bl = this.pick(this.others(this.p)), nt = 3;
        for (i = 0; i < nt; i++) {
          var cand = [0, 1, 2].filter(function (x) { return x !== bl; });
          p = Math.abs(cand[0] - this.p) <= Math.abs(cand[1] - this.p) ? (this.r() < 0.7 ? cand[0] : cand[1]) : (this.r() < 0.7 ? cand[1] : cand[0]);
          if (Math.abs(p - this.p) > 1) p = 1;
          var a6 = this.r() < 0.55 ? (this.r() < 0.5 ? 1 : 2) : 0;
          z = this.rowZ(a6, Math.abs(p - this.p), 0.8); cells = [null, null, null]; cells[bl] = this.pick(['bike', 'barrow', 'bin']);
          var on = 3 - bl - p; cells[on] = this.r() < 0.6 ? filler() : null;
          if (a6 === 1) cells[p] = this.pick(LOWK); else if (a6 === 2) cells[p] = this.pick(HIGHK);
          d = this.row(W, z, cells); this.lead(W, p, z, a6); this.advance(z, d, p, a6);
        }
        break;
      }
    }
    this.z = this.pZ; this.since++; this.made++; this.last = kind;
    if (this.log) this.log.push([kind, Math.round(z0)]);
    return kind;
  };
  /* míčky vedoucí do volného pruhu / oblouk přes skok / řada pod šňůrou + občas zvláštní předmět */
  Gen.prototype.lead = function (W, p, z, act) {
    var v = speedAt(z), zs = this.pZ + this.pD + 1.6;
    if (act === 1) { if (zs < z - v * 0.2 - 2) this.trail(W, p, zs, z - v * 0.2 - 1.2, 1.7); this.arc(W, p, z, v); }
    else if (act === 2) { this.trail(W, p, Math.max(zs, z - 6), z + 1.0, 1.5); }
    else if (this.r() < 0.8) this.trail(W, p, Math.max(zs, z - 9), z + 1, 1.7);
    var mid = (this.pZ + this.pD + z) / 2;
    if (mid - this.pZ > 5) this.specials(W, p, mid, false);
  };
  Gen.prototype.specials = function (W, lane, z, free) {
    var I = W.items;
    function clearAt(zz, l) { for (var i = I.length - 1; i >= 0 && I[i].z > zz - 2; i--) if (I[i].lane === l && Math.abs(I[i].z - zz) < 1.2) I.splice(i, 1); }
    if (z >= this.nextPow) { clearAt(z, lane); this.item(W, ['mag', 'shield', 'x2', 'zoom'][this.powIdx++ % 4], lane, z, 0.45); this.nextPow = z + this.rr(340, 480); return; }
    if (z >= this.nextGold) { clearAt(z, lane); this.item(W, 'gold', lane, z, 0.45); this.nextGold = z + this.rr(480, 680); return; }
    if (z >= this.nextSq) { clearAt(z, lane); this.item(W, 'sq', lane, z, 0.45); this.nextSq = z + this.rr(500, 700); return; }
    if (z >= this.nextBone) {
      var l2 = free ? lane : lane;       /* kostička na stopě (vzácná, ale dosažitelná) */
      clearAt(z, l2); this.item(W, 'bone', l2, z, 0.42); this.nextBone = z + this.rr(260, 420);
    }
  };

  /* ======================================================================
     3) BOT — hraje jen podle překážek (ne podle stopy generátoru), s lidskými časy.
        Používá ho Node test férovosti (tools_utek/bot.js) i dev autopilot (měření výkonu).
     ====================================================================== */
  function cellOf(W, ri, l) { var r = W.rows[ri]; return r ? r.k[l] : null; }
  function clsOf(k) { return k ? KIND[k].c : 0; }
  /* plán: pro řady od ri dál vybere pruh a akci (DP přes 4 řady) */
  function Bot(W) { this.W = W; this.ri = 0; this.plan = []; this.planRi = -1; this.cool = 0; this.react = 0.0; }
  Bot.prototype.feasible = function (r0, l0, a0, r1, l1, a1) {
    var W = this.W, R0 = W.rows[r0], R1 = W.rows[r1], v = speedAt(R1.z) * 1.0;
    var free = (R1.z - (R0.z + R0.d) - 0.75) / v;
    var need = Math.abs(l1 - l0) * 0.13 + 0.08;
    if (a1 === 1) need += 0.17; if (a1 === 2) need += 0.2;
    if (a0 === 1 && a1 === 1) need = Math.max(need, TJ - 0.17 - (R0.d + 0.7) / v + 0.17);
    /* přes pruh se dá přejít jen tam, kde v řadě r0 není blok (ten už je za námi) — mezi řadami je volno */
    return free >= need - 0.02;
  };
  Bot.prototype.options = function (ri, l) {
    var c = clsOf(cellOf(this.W, ri, l));
    return c === 0 ? 0 : c === LOW ? 1 : c === HIGH ? 2 : -1;
  };
  Bot.prototype.replan = function (b, ri) {
    var W = this.W, N = Math.min(4, W.rows.length - ri), best = null;
    if (N <= 0) { this.plan = []; return; }
    var cur = b.lane, self = this;
    function rec(k, prevL, prevA, acc, cost) {
      if (k === N) { if (!best || cost < best.c) best = { c: cost, p: acc.slice() }; return; }
      for (var l = 0; l < 3; l++) {
        var a = self.options(ri + k, l); if (a < 0) continue;
        if (k === 0) { if (Math.abs(l - cur) > 2) continue; }
        else if (!self.feasible(ri + k - 1, prevL, prevA, ri + k, l, a)) continue;
        acc.push([l, a]); rec(k + 1, l, a, acc, cost + Math.abs(l - prevL) + (a ? 0.3 : 0)); acc.pop();
      }
    }
    rec(0, cur, 0, [], 0);
    this.plan = best ? best.p : []; this.planRi = ri;
  };
  /* vrátí akci pro tento krok (0 = nic) */
  Bot.prototype.act = function (b) {
    var W = this.W, R = W.rows;
    while (this.ri < R.length && R[this.ri].z + R[this.ri].d < b.z + MB0 - 0.05) this.ri++;
    if (this.ri >= R.length) return 0;
    if (this.planRi !== this.ri) this.replan(b, this.ri);
    if (this.cool > 0) { this.cool -= DT; return 0; }
    var P = this.plan[0]; if (!P) return 0;
    var row = R[this.ri], v = speedAt(b.z) * b.vm, dist = row.z - (b.z + MB1), L = P[0], A = P[1];
    /* do pruhu: jen když je mezi námi a cílem volno (blok v sousedním pruhu nesmí překrývat tělo) */
    if (b.lane !== L) {
      var nl = b.lane + (L > b.lane ? 1 : -1), ok = true;
      for (var i = Math.max(0, this.ri - 2); i < Math.min(R.length, this.ri + 2); i++) {
        var k = R[i].k[nl]; if (!k) continue;
        var o0 = R[i].z, o1 = R[i].z + R[i].d, zz0 = b.z + MB0 - 0.15, zz1 = b.z + MB1 + v * (TLANE + 0.06);
        if (zz1 > o0 && zz0 < o1) { var c = KIND[k].c; if (c === BLOCK || (c === LOW && !(b.air && b.y > 0.5)) || (c === HIGH && !(b.slide > 0.2 && !b.air))) ok = false; }
      }
      if (ok) { this.cool = 0.03; return L > b.lane ? 2 : 1; }
    }
    if (A === 1 && dist < v * 0.15 && dist > -0.2 && !(b.air && b.y > 0.45)) { this.cool = 0.05; return 3; }
    if (A === 2 && dist < v * (b.air ? 0.32 : 0.17) && dist > -0.2 && !(b.slide > 0.25 && !b.air)) { this.cool = 0.05; return 4; }
    return 0;
  };

  /* ======================================================================
     4) MINI 3D — pravoúhlé promítání pro předkreslené sprity (kreslí se jen při stavbě bitmap)
        souřadnice objektu: x vpravo, y nahoru, z dopředu (od kamery). Kamera je za objektem a výš (elevace e),
        yaw = pohled mírně zboku (objekt v jiném pruhu než kamera), roll = náklon.
     ====================================================================== */
  var G3 = { ce: 1, se: 0, cy: 1, sy: 0, cr: 1, sr: 0, x: 0, y: 0, z: 0, sh: false, shx: 0, shy: 0, D: 0, f: 1, bx: 0, by: 0, bz: 0 };
  function view3(elev, yaw, roll, dist) { G3.sh = false; G3.D = dist || 0; G3.ce = Math.cos(elev); G3.se = Math.sin(elev); G3.cy = Math.cos(yaw); G3.sy = Math.sin(yaw); G3.cr = Math.cos(roll || 0); G3.sr = Math.sin(roll || 0); }
  /* šikmé promítání, které odpovídá kameře hry (svislá průmětna): x' = x + shx·z, y' = y + shy·z */
  function viewShear(shx, shy) { G3.sh = true; G3.shx = shx; G3.shy = shy; G3.sy = -shx; }
  function pr3(x, y, z) {
    if (G3.sh) { G3.x = x + G3.shx * z; G3.y = y + G3.shy * z; G3.z = z - x * G3.shx; G3.f = 1; return; }
    var x1 = x * G3.cy + z * G3.sy, z1 = -x * G3.sy + z * G3.cy;
    var sy = y * G3.ce + z1 * G3.se, d = z1 * G3.ce - y * G3.se;
    var f = G3.D ? G3.D / (G3.D + d) : 1; G3.f = f;
    G3.x = (x1 * G3.cr - sy * G3.sr) * f; G3.y = (x1 * G3.sr + sy * G3.cr) * f; G3.z = d;
  }
  var PA = new Float64Array(6);
  function pv3(x, y, z, o) { var ox = G3.x, oy = G3.y, oz = G3.z, of = G3.f; pr3(G3.bx, G3.by, G3.bz); var X0 = G3.x, Y0 = G3.y; pr3(G3.bx + x, G3.by + y, G3.bz + z); PA[o] = G3.x - X0; PA[o + 1] = G3.y - Y0; G3.x = ox; G3.y = oy; G3.z = oz; G3.f = of; }
  /* elipsoid (střed + 3 poloosy jako vektory) → elipsa (kovariance průmětu) */
  function ellip3(c, cx, cy, cz, ax, ay, az, bx, by, bz, gx, gy, gz, grow) {
    G3.bx = cx; G3.by = cy; G3.bz = cz; pr3(cx, cy, cz); var X = G3.x, Y = G3.y, fz = G3.f;
    pv3(ax, ay, az, 0); pv3(bx, by, bz, 2); pv3(gx, gy, gz, 4);
    var m11 = PA[0] * PA[0] + PA[2] * PA[2] + PA[4] * PA[4], m12 = PA[0] * PA[1] + PA[2] * PA[3] + PA[4] * PA[5], m22 = PA[1] * PA[1] + PA[3] * PA[3] + PA[5] * PA[5];
    var tr = (m11 + m22) / 2, det = m11 * m22 - m12 * m12, ds = Math.sqrt(Math.max(0, tr * tr - det));
    var r1 = Math.sqrt(tr + ds) + (grow || 0) * fz, r2 = Math.sqrt(Math.max(1e-8, tr - ds)) + (grow || 0) * fz, ang = 0.5 * Math.atan2(2 * m12, m11 - m22);
    c.moveTo(X + r1 * Math.cos(ang), Y + r1 * Math.sin(ang)); c.ellipse(X, Y, r1, r2, ang, 0, 6.2832);
  }
  /* osový elipsoid podél úsečky p0→p1 (šířka rw do stran, výška rh) */
  var TV = new Float64Array(9);
  function blob3(c, x0, y0, z0, x1, y1, z1, rw, rh, grow) {
    var ax = (x1 - x0) / 2, ay = (y1 - y0) / 2, az = (z1 - z0) / 2, al = Math.sqrt(ax * ax + ay * ay + az * az) || 1e-6;
    /* B = osa × nahoru (do stran), C = B × osa */
    var bx = az * 1 - ay * 0, by = 0, bz = -ax; var bl = Math.sqrt(bx * bx + bz * bz);
    if (bl < 1e-6) { bx = 1; bz = 0; bl = 1; }
    bx /= bl; bz /= bl;
    var gx = by * az - bz * ay, gy = bz * ax - bx * az, gz = bx * ay - by * ax, gl = Math.sqrt(gx * gx + gy * gy + gz * gz) || 1;
    ellip3(c, (x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2, ax, ay, az, bx * rw, by * rw, bz * rw, gx / gl * rh, gy / gl * rh, gz / gl * rh, grow);
  }
  function sph3(c, x, y, z, r, grow) { ellip3(c, x, y, z, r, 0, 0, 0, r, 0, 0, 0, r, grow); }
  /* zúžená končetina mezi body (2D v průmětu) */
  function limb2(c, ax, ay, bx, by, wa, wb) {
    var dx = bx - ax, dy = by - ay, d = Math.sqrt(dx * dx + dy * dy) || 1e-5, nx = -dy / d, ny = dx / d;
    c.moveTo(ax + nx * wa, ay + ny * wa); c.lineTo(bx + nx * wb, by + ny * wb);
    c.arc(bx, by, wb, Math.atan2(ny, nx), Math.atan2(-ny, -nx), true);
    c.lineTo(ax - nx * wa, ay - ny * wa);
    c.arc(ax, ay, wa, Math.atan2(-ny, -nx), Math.atan2(ny, nx), true);
    c.closePath();
  }
  var LP = new Float64Array(6);
  function limb3(c, x0, y0, z0, x1, y1, z1, wa, wb, grow) {
    pr3(x0, y0, z0); LP[0] = G3.x; LP[1] = G3.y; var f0 = G3.f; pr3(x1, y1, z1); LP[2] = G3.x; LP[3] = G3.y;
    limb2(c, LP[0], LP[1], LP[2], LP[3], (wa + (grow || 0)) * f0, (wb + (grow || 0)) * G3.f);
  }
  /* mnohoúhelník z 3D bodů (pole [x,y,z,…]) */
  function poly3(c, P) { for (var i = 0; i < P.length; i += 3) { pr3(P[i], P[i + 1], P[i + 2]); if (i === 0) c.moveTo(G3.x, G3.y); else c.lineTo(G3.x, G3.y); } c.closePath(); }
  /* kvádr: střed dole (x, y0, z), rozměry; barvy vršku / čela (k nám) / boků; viditelné stěny */
  function box3(c, x, y, z, w, h, d, top, front, side, line, lw) {
    var x0 = x - w / 2, x1 = x + w / 2, z0 = z - d / 2, z1 = z + d / 2, y1 = y + h;
    c.lineWidth = lw; c.strokeStyle = line; c.lineJoin = 'round';
    /* boky (podle yaw) */
    pr3(1, 0, 0); var sx = G3.x;
    c.beginPath(); if (G3.sy > 0) poly3(c, [x0, y, z0, x0, y1, z0, x0, y1, z1, x0, y, z1]); else poly3(c, [x1, y, z0, x1, y1, z0, x1, y1, z1, x1, y, z1]);
    c.fillStyle = side; c.fill(); c.stroke();
    c.beginPath(); poly3(c, [x0, y, z0, x1, y, z0, x1, y1, z0, x0, y1, z0]); c.fillStyle = front; c.fill(); c.stroke();
    c.beginPath(); poly3(c, [x0, y1, z0, x1, y1, z0, x1, y1, z1, x0, y1, z1]); c.fillStyle = top; c.fill(); c.stroke();
    return sx;
  }
  /* válec (osa p0→p1, poloměr r) — plášť + čelní podstava */
  var CV = new Float64Array(8);
  function cylEll(cx, cy, cz, ux, uy, uz, wx, wy, wz, o) {
    /* kružnice (u, w poloosy) → kovariance; uloží střed a matici do CV[o..] */
    G3.bx = cx; G3.by = cy; G3.bz = cz; pr3(cx, cy, cz); CV[o] = G3.x; CV[o + 1] = G3.y;
    pv3(ux, uy, uz, 0); pv3(wx, wy, wz, 2);
    CV[o + 2] = PA[0] * PA[0] + PA[2] * PA[2]; CV[o + 3] = PA[0] * PA[1] + PA[2] * PA[3]; CV[o + 4] = PA[1] * PA[1] + PA[3] * PA[3];
  }
  function ellFromCov(c, X, Y, m11, m12, m22) {
    var tr = (m11 + m22) / 2, det = m11 * m22 - m12 * m12, ds = Math.sqrt(Math.max(0, tr * tr - det));
    var r1 = Math.sqrt(tr + ds), r2 = Math.sqrt(Math.max(1e-8, tr - ds)), ang = 0.5 * Math.atan2(2 * m12, m11 - m22);
    c.moveTo(X + r1 * Math.cos(ang), Y + r1 * Math.sin(ang)); c.ellipse(X, Y, r1, r2, ang, 0, 6.2832);
  }
  function supp(m11, m12, m22, nx, ny) { var qx = m11 * nx + m12 * ny, qy = m12 * nx + m22 * ny, s = Math.sqrt(Math.max(1e-10, nx * qx + ny * qy)); TV[0] = qx / s; TV[1] = qy / s; }
  function cyl3(c, x0, y0, z0, x1, y1, z1, r, side, cap, line, lw) {
    var ax = x1 - x0, ay = y1 - y0, az = z1 - z0, al = Math.sqrt(ax * ax + ay * ay + az * az);
    ax /= al; ay /= al; az /= al;
    var ux, uy, uz; if (Math.abs(ay) < 0.9) { ux = az; uy = 0; uz = -ax; } else { ux = 1; uy = 0; uz = 0; }
    var ul = Math.sqrt(ux * ux + uy * uy + uz * uz); ux /= ul; uy /= ul; uz /= ul;
    var wx = ay * uz - az * uy, wy = az * ux - ax * uz, wz = ax * uy - ay * ux;
    cylEll(x0, y0, z0, ux * r, uy * r, uz * r, wx * r, wy * r, wz * r, 0);
    var A0x = CV[0], A0y = CV[1], a11 = CV[2], a12 = CV[3], a22 = CV[4];
    cylEll(x1, y1, z1, ux * r, uy * r, uz * r, wx * r, wy * r, wz * r, 0);
    var A1x = CV[0], A1y = CV[1];
    var dx = A1x - A0x, dy = A1y - A0y, dl = Math.sqrt(dx * dx + dy * dy) || 1e-6, nx = -dy / dl, ny = dx / dl;
    supp(a11, a12, a22, nx, ny); var sx = TV[0], sy = TV[1];
    pr3(x0, y0, z0); var d0 = G3.z; pr3(x1, y1, z1); var d1 = G3.z;
    c.lineWidth = lw; c.strokeStyle = line;
    c.beginPath(); c.moveTo(A0x + sx, A0y + sy); c.lineTo(A1x + sx, A1y + sy); c.lineTo(A1x - sx, A1y - sy); c.lineTo(A0x - sx, A0y - sy); c.closePath();
    ellFromCov(c, d0 > d1 ? A0x : A1x, d0 > d1 ? A0y : A1y, a11, a12, a22);
    c.fillStyle = side; c.fill(); c.stroke();
    /* bližší podstava */
    c.beginPath(); ellFromCov(c, d0 > d1 ? A1x : A0x, d0 > d1 ? A1y : A0y, a11, a12, a22); c.fillStyle = cap; c.fill(); c.stroke();
  }
  function hash(i, s) { var h = Math.imul(i ^ 0x9E3779B9, 0x85EBCA6B) ^ Math.imul(s + 0x632BE5AB, 0xC2B2AE35); h ^= h >>> 13; h = Math.imul(h, 0x27D4EB2F); h ^= h >>> 16; return (h >>> 0) / 4294967296; }
  function pell(c, rx, ry) { ell(c, G3.x, G3.y, rx * G3.f, ry * G3.f, 0); }
  function ell(c, x, y, rx, ry, r) { c.moveTo(x + rx * Math.cos(r), y + rx * Math.sin(r)); c.ellipse(x, y, rx, ry, r, 0, 6.2832); }

  /* ======================================================================
     5b) MISSI ZEZADU — ruční 2D ilustrace (pohled honící kamery: zezadu a mírně shora).
         Jednotky ≈ metry, y nahoru, 0 = zem, střed mezi zadními tlapami. Výška po špičky uší ~1.2, záď ~0.74 široká.
         Vrstvy: přední tlapky (daleko) → hřbet → hlava a uši → bílá hříva → záď se stehny → zadní nohy (opřená pod zádí,
         odkopnutá přes ni s polštářky k nám) → ocas (z vršku zádi, esovitě nahoru do strany, bílá špička).
     ====================================================================== */
  var MC2 = {
    /* červený (čokoládový) merle podle fotek: teplá růžovošedá béžová, čokoládové skvrny, měď na stehnech a hleznech */
    merle: '#B9A498', merleL: '#D3C3B7', merleD: '#6B4536', merleB: '#8A5E4C', merleS: '#A69083', copper: '#C27B46', copperD: '#9A5A30',
    white: '#F8F2EA', cream: '#EDE3D6', creamS: '#D8CBBD', line: '#3B2A25', pad: '#4E3A36', earIn: '#E3B096', speck: '#9A5A40', nose: '#6A3F33'
  };
  var OL = 0.011;
  function clamp2(v, a, b) { return v < a ? a : v > b ? b : v; }
  var RS = { ph: 0, mode: 0, turn: 0, u: 0 };    /* mode: 0 běh, 1 skok, 2 podklouznutí, 3 zakopnutí, 4 stání */
  function lw2(c, w) { c.lineWidth = w || 0.024; c.strokeStyle = MC2.line; c.lineJoin = 'round'; c.lineCap = 'round'; }
  function ol2(c, fill, w) { lw2(c, w); c.stroke(); c.fillStyle = fill; c.fill(); }
  /* roztřepená skvrna */
  function torn2(c, x, y, rx, ry, rot, seed) {
    var cr = Math.cos(rot), sr = Math.sin(rot);
    for (var i = 0; i <= 14; i++) { var a = i / 14 * 6.2832, k = 0.72 + 0.5 * hash(i % 14, seed), px = Math.cos(a) * rx * k, py = Math.sin(a) * ry * k; var X = x + px * cr - py * sr, Y = y + px * sr + py * cr; if (i) c.lineTo(X, Y); else c.moveTo(X, Y); }
    c.closePath();
  }
  /* měkký merle „mrak": překrývající se poloprůhledné laloky (světlejší okraj, tmavší jádro) místo jedné vystřižené skvrny */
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
  /* mnoho drobných nepravidelných merle teček (přidá cestu; barvu nastaví volající) */
  function flecks2(c, x0, x1, y0, y1, n, seed, sz) {
    for (var i = 0; i < n; i++) { var r = sz * (0.35 + 0.65 * hash(i, seed + 2)); torn2(c, x0 + (x1 - x0) * hash(i, seed), y0 + (y1 - y0) * hash(i, seed + 1), r * (0.8 + 0.6 * hash(i, seed + 3)), r * 0.7, hash(i, seed + 4) * 3, seed + 5 + i); }
  }
  /* póza: všechny klíčové body do jedné struktury (bez alokací při stavbě snímků to nevadí, ale držíme ji sdílenou) */
  var RP2 = { sqh: 1, wx: 0, tailLag: 0, bob: 0, sq: 0, rx: 0, hipY: 0, shY: 0, shW: 0, hx: 0, hy: 0, tilt: 0, legs: [{}, {}], fr: [{}, {}], earL: 0, earR: 0, earLb: 0, earRb: 0, tailA: 0, tailS: 0, tailUp: 0, flat: 0, roll: 0 };
  function pose2(mode, ph, turn) {
    var P = RP2, w = ph * 6.2832, i;
    P.flat = 0; P.roll = 0; P.tilt = turn * 0.08;
    if (mode === 0 || mode === 3 || mode === 4) {
      var run = mode !== 4, w2 = 2 * w;
      /* dvě došlápnutí za cyklus (ph 0 a 0.5): záď nejníž a nejvíc stlačená při došlapu, natažená v letu */
      P.bob = run ? 0.032 * Math.cos(w2) : 0; P.sq = run ? 0.02 * Math.sin(w2 - 0.6) : 0;
      P.sqh = run ? 1 + 0.05 * Math.cos(w2 + 3.1416) : 1;            /* < 1 při došlapu (stlačení), > 1 ve vzduchu */
      P.wx = run ? 0.028 * Math.cos(w) : 0;                          /* přenos váhy: horní tělo se kývá nad opřenou nohu */
      P.hipY = 0.55 + P.bob; P.shY = 0.86 + P.bob * 0.5 + P.sq; P.shW = 0.155;
      P.hx = turn * 0.06 + P.wx * 1.4; P.hy = 0.99 + P.bob * 0.35 + P.sq * 1.2;
      for (i = 0; i < 2; i++) {
        var L = P.legs[i], f = ((ph + (i ? 0.5 : 0)) % 1 + 1) % 1, sd = i ? 1 : -1, cx = turn * 0.05;
        if (!run) { L.px = sd * 0.11; L.py = 0; L.hk = 0.14; L.lift = 0; L.pads = 0; L.back = 0; }
        else if (f < 0.5) { var u = f / 0.5; L.px = sd * (0.105 + 0.015 * u) + cx * (sd === turn ? 0.4 : 1.6); L.py = -0.03 * u; L.hk = 0.14 - 0.02 * Math.sin(u * Math.PI); L.lift = 0; L.pads = 0; L.back = u; }
        else { var u2 = (f - 0.5) / 0.5, s = Math.sin(u2 * Math.PI); L.px = sd * (0.12 - 0.035 * s) + cx * (sd === turn ? 0.4 : 1.6); L.py = 0.04 + 0.22 * Math.pow(s, 0.8) - 0.03 * (1 - u2); L.hk = 0.15 + 0.04 * s; L.lift = s; L.pads = u2 > 0.1 && u2 < 0.82 ? 1 : 0; L.back = 1 - u2; }
        var F2 = P.fr[i], ff = ((ph + 0.27 + (i ? 0.5 : 0)) % 1 + 1) % 1;
        F2.vis = run ? (ff < 0.45 ? 1 : 0) : 1; F2.x = sd * 0.055 + P.wx; F2.y = run ? 0.05 + 0.045 * Math.sin(ff / 0.45 * Math.PI) : 0.04;
      }
      /* uši se zpožděním ~2–3 snímků za tělem (setrvačnost), klapnou při došlapu */
      var we = w2 - 0.85;
      P.earL = -0.78 + (run ? 0.1 * Math.sin(we) : 0) + turn * 0.1; P.earR = 0.3 + (run ? 0.09 * Math.sin(we + 0.4) : 0) + turn * 0.1;
      P.earLb = run ? 0.14 + 0.13 * Math.max(0, Math.sin(we)) : 0; P.earRb = run ? 0.12 + 0.12 * Math.max(0, Math.sin(we + 0.4)) : 0;
      var sw0 = run ? Math.sin(w + 0.2244) : Math.sin(w * 2 + 0.2244);   /* půl snímku posunuto: žádný snímek nemá ocas přesně uprostřed */
      P.tailS = clamp2((sw0 < 0 ? -1 : 1) * Math.pow(Math.abs(sw0), 0.35) * 0.85 - turn * 0.5, -1, 1);
      var sw1 = run ? Math.sin(w + 0.2244 - 0.55) : Math.sin(w * 2 + 0.2244 - 0.55); P.tailLag = clamp2((sw1 < 0 ? -1 : 1) * Math.pow(Math.abs(sw1), 0.35) * 0.85 - turn * 0.5, -1, 1);   /* špička dobíhá */
      P.tailUp = run ? 0.14 + 0.04 * Math.cos(w2) : 0.2; P.tailA = w;
      if (mode === 3) {   /* zakopnutí: přední část klesne, záď se zvedne a stočí, kotrmelec do strany a zpět */
        var uu = RS.u, k = Math.sin(Math.min(1, uu * 1.25) * Math.PI), dir = 1;
        P.hy -= 0.26 * k; P.hx += 0.12 * k; P.shY -= 0.12 * k; P.hipY += 0.06 * k; P.roll = 0.32 * Math.sin(uu * 6.2832) * (1 - uu * 0.5) * dir; P.tilt += 0.6 * k;
        P.earL -= 0.6 * k; P.earR += 0.7 * k; P.earLb += 0.4; P.earRb += 0.4; P.sqh = 1 - 0.08 * k;
        P.legs[0].py = 0.14 * k; P.legs[0].pads = 1; P.legs[1].px = 0.26; P.legs[1].py = 0.04 * k; P.tailS = Math.sin(uu * 14) > 0 ? 0.9 : -0.9; P.tailLag = P.tailS * 0.6; P.tailUp = 0.12 + 0.08 * k;
      }
    } else if (mode === 1) {   /* skok: u 0 odraz → 1 dopad; zadní nohy schoulené, polštářky k nám */
      var uj = RS.u, up = uj < 0.35 ? 1 - uj / 0.35 : 0, dn = uj > 0.65 ? (uj - 0.65) / 0.35 : 0, top = 1 - Math.max(up, dn);
      P.bob = 0; P.sq = 0.03 * top; P.hipY = 0.55; P.shY = 0.88 + 0.02 * top; P.shW = 0.155; P.hx = turn * 0.05; P.hy = 1.02 + 0.03 * top - 0.04 * dn;
      for (i = 0; i < 2; i++) {
        var Lj = P.legs[i], sdj = i ? 1 : -1;
        Lj.px = sdj * (0.095 + 0.03 * up); Lj.py = 0.26 * top + 0.06 * up + 0.08 * dn - 0.04 * up; Lj.hk = 0.2; Lj.lift = top; Lj.pads = top > 0.3 ? 1 : 0; Lj.back = up;
        P.fr[i].vis = dn > 0.3 ? 1 : 0; P.fr[i].x = sdj * 0.06; P.fr[i].y = 0.1 - 0.06 * dn;
      }
      P.earL = -0.75 - 0.15 * top; P.earR = 0.25 + 0.15 * top; P.earLb = 0.35; P.earRb = 0.3;
      P.tailS = 0.75 - turn * 0.4; P.tailLag = P.tailS + 0.25 * (up - dn); P.tailUp = 0.08 + 0.06 * top; P.tailA = uj * 4; P.wx = 0; P.sqh = 1 + 0.06 * up - 0.04 * dn;
    } else if (mode === 5) {   /* přikrčení před odrazem (u 0) / ztlumení dopadu (u 1): záď nízko, zadní nohy pod tělem, uši dopředu */
      var cu = RS.u;
      P.bob = -0.05; P.sq = -0.04; P.sqh = 0.92; P.wx = 0; P.hipY = 0.46; P.shY = 0.78; P.shW = 0.16; P.hx = turn * 0.05; P.hy = 0.9 - 0.02 * cu;
      for (i = 0; i < 2; i++) { var Lc = P.legs[i], sdc = i ? 1 : -1; Lc.px = sdc * 0.12; Lc.py = 0; Lc.hk = 0.11; Lc.lift = 0; Lc.pads = 0; Lc.back = 0; P.fr[i].vis = 1; P.fr[i].x = sdc * 0.06; P.fr[i].y = 0.03; }
      P.earL = -0.7 - 0.2 * cu; P.earR = 0.2 + 0.2 * cu; P.earLb = 0.05 + 0.3 * cu; P.earRb = 0.05 + 0.3 * cu;
      P.tailS = 0.5; P.tailLag = 0.3 + 0.5 * cu; P.tailUp = 0.0; P.tailA = 0;
    } else {                   /* podklouznutí: břichem na zemi, zadní nohy roztažené do stran s polštářky, uši sklopené */
      var us = RS.u, wob = Math.sin(us * 6.2832 * 2) * 0.01;
      P.flat = 1; P.bob = wob; P.sq = 0; P.hipY = 0.27 + wob; P.shY = 0.47; P.shW = 0.19; P.hx = turn * 0.04; P.hy = 0.58 + wob;
      for (i = 0; i < 2; i++) { var Ls = P.legs[i], sds = i ? 1 : -1; Ls.px = sds * 0.34; Ls.py = 0.05; Ls.hk = 0.1; Ls.lift = 0; Ls.pads = 1; Ls.back = 0; P.fr[i].vis = 0; }
      P.earL = -1.3; P.earR = 1.25; P.earLb = 0.75; P.earRb = 0.75; P.tailS = 0.8 + 0.15 * Math.sin(us * 12); P.tailLag = P.tailS - 0.2; P.tailUp = -0.06; P.tailA = us * 12; P.wx = 0; P.sqh = 1;
    }
    return P;
  }
  /* --- části --- */
  var LG = { tx: 0, topY: 0, kx: 0, ky: 0, hx: 0, hy: 0 };
  function legGeo2(L, sd, P) {
    /* stehno vychází z vnějšího dolního rohu pánve (ne zpod koule), široké nahoře, zužuje se ke kolenu */
    var topY = P.hipY - 0.055 - P.flat * 0.07, tx = sd * 0.08 + (P.flat ? sd * 0.115 : 0), hx = L.px * 1.04, hy = L.hk + (L.lift ? 0.05 * L.lift : 0);
    if (P.flat) { hx = sd * 0.26; hy = 0.08; }
    if (!L.pads && !P.flat) hx = L.px + sd * 0.004;            /* spodní noha (nárt) svisle */
    /* úhlení: stehno → koleno (mírně ven) → bérec šikmo dozadu k hleznu */
    LG.tx = tx; LG.topY = topY; LG.hx = hx; LG.hy = hy; LG.kx = tx + (hx - tx) * 0.45 + sd * 0.018; LG.ky = (P.hipY - 0.07 - P.flat * 0.06) + (hy - (P.hipY - 0.07 - P.flat * 0.06)) * 0.4;
  }
  function legPath2(c, L, sd, P) { legGeo2(L, sd, P); limb2(c, LG.tx, LG.topY, LG.kx, LG.ky, 0.06, 0.042); limb2(c, LG.kx, LG.ky, LG.hx, LG.hy, 0.038, 0.024); }
  function rumpPath2(c, P) { c.save(); c.scale(-1, 1); haunchPath2(c, P); c.restore();   /* zrcadlově = stejný směr obcházení jako limb2 (souměrný tvar), jinak by se překryv při výplni vyrušil */
    legPath2(c, P.legs[0], -1, P); legPath2(c, P.legs[1], 1, P); }
  function hindLeg2(c, L, sd, P, C) {
    /* dlouhá štíhlá zadní noha: stehno měděné zezadu (béžový okraj z boku), výrazné hlezno, bílá pihovatá spodní část */
    /* stehno a bérec jsou součást společné siluety se zádí (legPath2 v drawMissiRear); tady jen kresba na nich a spodní část nohy */
    legGeo2(L, sd, P); var topY = LG.topY, tx = LG.tx, hx = LG.hx, hy = LG.hy, px = L.px, py = L.py, kx = LG.kx, ky = LG.ky;
    if (L.pads && !P.flat) {
      /* odkopnutá noha míří k nám přes záď: bérec má vlastní obrys, stehno splývá se zádí */
      c.beginPath(); limb2(c, kx, ky, hx, hy, 0.038, 0.024); ol2(c, C.merle);
      c.fillStyle = C.merle; c.beginPath(); ell(c, kx, ky, 0.036, 0.03, 0); c.fill();
    }
    /* měď na zadní/vnitřní straně bérce: nepravidelná plocha */
    c.fillStyle = C.copper; c.beginPath(); blot2(c, [[kx - sd * 0.04, ky + 0.03], [kx - sd * 0.045, ky - 0.02], [hx - sd * 0.026, hy + 0.05], [hx - sd * 0.006, hy + 0.025], [hx - sd * 0.0, hy + 0.07], [kx - sd * 0.012, ky - 0.03], [kx - sd * 0.016, ky + 0.01]], 60 + sd, 0.04); c.fill();
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, tx - 0.04, tx + 0.04, ky, topY, 5, 70 + sd * 3, 0.01); c.fill();
    c.fillStyle = C.speck; c.beginPath(); for (var q0 = 0; q0 < 3; q0++) { var uq = 0.3 + q0 * 0.2; ell(c, kx + (hx - kx) * uq + (q0 % 2 ? 0.01 : -0.008) * sd, ky + (hy - ky) * uq, 0.005, 0.005, 0); } c.fill();
    if (!L.pads) {
      c.beginPath(); limb2(c, hx, hy, px, py + 0.035, 0.03, 0.028); ell(c, px, py + 0.028, 0.046, 0.032, 0); ol2(c, C.white);
      c.beginPath(); ell(c, hx - sd * 0.004, hy + 0.012, 0.03, 0.03, 0); c.fillStyle = C.copper; c.fill(); lw2(c, 0.011); c.beginPath(); c.arc(hx - sd * 0.004, hy + 0.012, 0.03, 3.6, 5.8); c.stroke();
      c.fillStyle = C.speck; c.beginPath(); for (var q = 0; q < 6; q++) ell(c, hx + (px - hx) * (0.25 + q * 0.12) + (q % 2 ? 0.01 : -0.01), hy + (py + 0.035 - hy) * (0.25 + q * 0.12), 0.006, 0.006, 0); c.fill();
      c.strokeStyle = C.creamS; c.lineWidth = 0.007; c.beginPath(); c.moveTo(px - 0.014, py + 0.01); c.lineTo(px - 0.014, py + 0.038); c.moveTo(px + 0.014, py + 0.01); c.lineTo(px + 0.014, py + 0.038); c.stroke();
    } else {
      c.beginPath(); limb2(c, hx, hy, px, py, 0.03, 0.034); ell(c, px, py, 0.05, 0.044, 0); ol2(c, C.white);
      c.beginPath(); ell(c, hx, hy + 0.006, 0.03, 0.028, 0); c.fillStyle = C.copper; c.fill();
      c.fillStyle = C.pad; c.beginPath(); ell(c, px, py - 0.006, 0.022, 0.017, 0); ell(c, px - 0.029, py + 0.017, 0.01, 0.01, 0); ell(c, px - 0.01, py + 0.031, 0.01, 0.01, 0); ell(c, px + 0.01, py + 0.031, 0.01, 0.01, 0); ell(c, px + 0.029, py + 0.017, 0.01, 0.01, 0); c.fill();
    }
  }
  function frontPaw2(c, F2, C, topY) {
    if (!F2.vis) return;
    /* přední noha vede až nahoru pod tělo (horní konec schová záď a stehna) — nesmí viset ve vzduchu */
    var ty = Math.max(F2.y + 0.2, topY || 0), tx = F2.x * 0.72;
    c.beginPath(); limb2(c, tx, ty, F2.x, F2.y + 0.03, 0.032, 0.025); ell(c, F2.x, F2.y + 0.025, 0.036, 0.024, 0); ol2(c, C.white);
    /* horní část nohy měděná jako u zadních, dole bílá s tečkami */
    var mx = tx + (F2.x - tx) * 0.45, my = ty + (F2.y + 0.03 - ty) * 0.45; c.beginPath(); limb2(c, tx, ty, mx, my, 0.022, 0.017); c.fillStyle = C.copper; c.fill();
    c.fillStyle = C.speck; c.beginPath(); ell(c, F2.x - 0.01, F2.y + 0.09, 0.006, 0.006, 0); ell(c, F2.x + 0.008, F2.y + 0.12, 0.006, 0.006, 0); c.fill();
  }
  function torsoPath2(c, P) {
    var hy = P.hipY, sy = P.shY, sw = P.shW, f = P.flat;
    c.moveTo(-0.14 - f * 0.08, hy + 0.04); c.bezierCurveTo(-0.17 - f * 0.06, hy + 0.14, -0.175 - f * 0.04, (hy + sy) / 2, -sw, sy - 0.04);
    c.quadraticCurveTo(-sw * 0.6, sy + 0.07, 0, sy + 0.075); c.quadraticCurveTo(sw * 0.6, sy + 0.07, sw, sy - 0.04);
    c.bezierCurveTo(0.175 + f * 0.04, (hy + sy) / 2, 0.17 + f * 0.06, hy + 0.14, 0.14 + f * 0.08, hy + 0.04); c.closePath();
  }
  function haunchPath2(c, P) {
    var hy = P.hipY, f = P.flat, sq = P.sqh || 1, rx = (0.098 + f * 0.06) * (1 + (1 - sq) * 0.6), ry = (0.145 - f * 0.03) * sq;
    c.moveTo(0, hy + ry * 0.62); c.bezierCurveTo(-rx * 0.6, hy + ry * 1.02, -rx * 1.08, hy + ry * 0.55, -rx * 1.12 - 0.035, hy - ry * 0.05);
    c.bezierCurveTo(-rx * 1.12 - 0.035, hy - ry * 0.6, -rx * 0.6, hy - ry * 1.0, -0.04, hy - ry * 0.85);
    c.quadraticCurveTo(0, hy - ry * 0.7, 0.04, hy - ry * 0.85);
    c.bezierCurveTo(rx * 0.6, hy - ry * 1.0, rx * 1.12 + 0.035, hy - ry * 0.6, rx * 1.12 + 0.035, hy - ry * 0.05);
    c.bezierCurveTo(rx * 1.08, hy + ry * 0.55, rx * 0.6, hy + ry * 1.02, 0, hy + ry * 0.62); c.closePath();
  }
  function earPath2(c, bx, by, ang, len, wid, sd) {
    /* široká základna, zakulacená špička; ang = odklon od svislice (− doleva) */
    var ux = Math.sin(ang), uy = Math.cos(ang), nx = uy, ny = -ux, tx = bx + ux * len, ty = by + uy * len;
    c.moveTo(bx - nx * wid, by - ny * wid);
    c.bezierCurveTo(bx - nx * wid * 0.95 + ux * len * 0.5, by - ny * wid * 0.95 + uy * len * 0.5, tx - nx * wid * 0.55, ty - ny * wid * 0.55, tx - nx * wid * 0.2 + ux * 0.02, ty - ny * wid * 0.2 + uy * 0.02);
    c.bezierCurveTo(tx + ux * 0.03, ty + uy * 0.03, tx + ux * 0.02 + nx * wid * 0.25, ty + uy * 0.02 + ny * wid * 0.25, tx + nx * wid * 0.42, ty + ny * wid * 0.42);
    c.bezierCurveTo(bx + nx * wid * 0.75 + ux * len * 0.45, by + ny * wid * 0.75 + uy * len * 0.45, bx + nx * wid, by + ny * wid + 0.02, bx + nx * wid, by + ny * wid);
    c.closePath();
  }
  function ears2(c, P, C) {
    var hx = P.hx, hy = P.hy, L = 0.18;
    for (var sd = -1; sd <= 1; sd += 2) {
      var ang = sd < 0 ? P.earL : P.earR, back = sd < 0 ? P.earLb : P.earRb, len = L * (1 - back * 0.25), bx = hx + sd * 0.095, by = hy + 0.06;
      c.beginPath(); earPath2(c, bx, by, ang, len, 0.085, sd); ol2(c, C.merleB);
      c.save(); c.beginPath(); earPath2(c, bx, by, ang, len, 0.085, sd); c.clip();
      /* vnitřní růžovo-měděný okraj prosvítá na vnější hraně (u vyklopeného levého víc) */
      var ux = Math.sin(ang), uy = Math.cos(ang), nx = uy * -sd, ny = -ux * -sd;
      c.fillStyle = C.earIn; c.beginPath(); ell(c, bx + ux * len * 0.52 - nx * 0.075, by + uy * len * 0.52 - ny * 0.075, 0.016, len * 0.4, -ang); c.fill();
      c.fillStyle = C.merleD; c.beginPath(); ell(c, bx - nx * 0.06, by - ny * 0.06 + 0.01, 0.05, 0.05, -ang); torn2(c, bx + ux * len * 0.55 + nx * 0.02, by + uy * len * 0.55 + ny * 0.02, 0.03, 0.04, -ang, sd + 7); c.fill();
      c.fillStyle = C.merleD; c.beginPath(); for (var e3 = 0; e3 < 6; e3++) torn2(c, bx + ux * len * (0.2 + hash(e3, sd + 30) * 0.7) + nx * (hash(e3, sd + 31) - 0.5) * 0.09, by + uy * len * (0.2 + hash(e3, sd + 30) * 0.7) + ny * (hash(e3, sd + 31) - 0.5) * 0.09, 0.014, 0.011, 0, 40 + e3 + sd * 7); c.fill();
      c.fillStyle = C.merleS; c.beginPath(); for (var e2 = 0; e2 < 7; e2++) ell(c, bx + ux * len * (0.25 + hash(e2, sd + 20) * 0.55) + nx * (hash(e2, sd + 21) - 0.5) * 0.1, by + uy * len * (0.25 + hash(e2, sd + 20) * 0.55) + ny * (hash(e2, sd + 21) - 0.5) * 0.1, 0.008, 0.008, 0); c.fill();
      c.restore();
    }
  }
  function head2(c, P, C, turn) {
    var hx = P.hx, hy = P.hy;
    /* náznak tlamy a líce při pohledu do strany */
    if (turn) {
      /* pohled do strany: dlouhá úzká bílá tlama s pihami, měděná líc, játrový nos, tmavá skvrna kolem oka k uchu */
      var mx = hx + turn * 0.2, my = hy - 0.07;
      c.beginPath(); c.moveTo(hx + turn * 0.06, hy - 0.01); c.quadraticCurveTo(mx + turn * 0.08, my + 0.04, mx + turn * 0.13, my - 0.005); c.quadraticCurveTo(mx + turn * 0.14, my - 0.05, mx + turn * 0.07, my - 0.055); c.quadraticCurveTo(hx + turn * 0.08, my - 0.06, hx + turn * 0.04, hy - 0.09); c.closePath(); ol2(c, C.white);
      c.fillStyle = C.speck; c.beginPath(); for (var t3 = 0; t3 < 5; t3++) ell(c, mx + turn * (t3 * 0.015 - 0.02), my - 0.01 - (t3 % 2) * 0.012, 0.005, 0.005, 0); c.fill();
      c.beginPath(); ell(c, mx + turn * 0.13, my - 0.008, 0.03, 0.024, 0); c.fillStyle = C.nose; c.fill();
      c.fillStyle = C.copper; c.beginPath(); ell(c, hx + turn * 0.08, hy - 0.05, 0.045, 0.04, 0); c.fill();
    }
    c.beginPath(); c.moveTo(hx - 0.075, hy - 0.13); c.bezierCurveTo(hx - 0.12, hy - 0.09, hx - 0.15, hy - 0.03, hx - 0.14, hy + 0.03); c.bezierCurveTo(hx - 0.13, hy + 0.1, hx - 0.07, hy + 0.125, hx, hy + 0.125);
    c.bezierCurveTo(hx + 0.07, hy + 0.125, hx + 0.13, hy + 0.1, hx + 0.14, hy + 0.03); c.bezierCurveTo(hx + 0.15, hy - 0.03, hx + 0.12, hy - 0.09, hx + 0.075, hy - 0.13); c.closePath();
    ol2(c, C.merle);
    c.save(); c.clip();
    cloud2(c, hx + 0.08, hy + 0.0, 0.05, 0.06, 3, C); cloud2(c, hx - 0.09, hy + 0.06, 0.035, 0.03, 4, C);
    c.fillStyle = C.merleL; c.beginPath(); flecks2(c, hx - 0.12, hx + 0.12, hy - 0.08, hy + 0.11, 10, 210, 0.014); c.fill();
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, hx - 0.13, hx + 0.13, hy - 0.1, hy + 0.11, 22, 200, 0.011); c.fill();
    /* týl: lehký stín, kde se lebka zužuje do krku */
    c.globalAlpha = 0.18; c.fillStyle = C.line; c.beginPath(); ell(c, hx, hy - 0.13, 0.09, 0.04, 0); c.fill(); c.globalAlpha = 1;
    if (turn) { cloud2(c, hx + turn * 0.11, hy + 0.01, 0.04, 0.045, 8, C); c.fillStyle = C.white; c.beginPath(); ell(c, hx + turn * 0.14, hy - 0.06, 0.025, 0.05, turn * 0.3); c.fill(); }
    /* bílá lysina sahá přes čelo až na temeno */
    c.fillStyle = C.white; c.beginPath(); c.moveTo(hx - 0.022, hy + 0.135); c.quadraticCurveTo(hx - 0.02, hy + 0.08, hx - 0.012, hy + 0.04); c.lineTo(hx + 0.012, hy + 0.04); c.quadraticCurveTo(hx + 0.022, hy + 0.08, hx + 0.026, hy + 0.135); c.closePath(); c.fill();
    c.restore();
  }
  function mane2(c, P, C) {
    /* bílý límec kolem celého krku (krátká srst): pás mezi týlem a lopatkami, po stranách krku čokoládová skvrna pod uchem */
    var sy = P.shY, hx = P.hx * 0.7, hy = P.hy, w = P.shW - 0.012 + P.flat * 0.02, i, top = hy - 0.075;
    function shape() {
      c.moveTo(hx - w * 0.82, top + 0.01); c.quadraticCurveTo(hx, top - 0.04, hx + w * 0.82, top + 0.01);
      c.quadraticCurveTo(hx + w + 0.006, (top + sy) / 2, hx + w, sy - 0.02);
      c.quadraticCurveTo(hx + w * 0.5, sy - 0.08, hx, sy - 0.075); c.quadraticCurveTo(hx - w * 0.5, sy - 0.08, hx - w, sy - 0.02);
      c.quadraticCurveTo(hx - w - 0.006, (top + sy) / 2, hx - w * 0.82, top + 0.01); c.closePath();
    }
    c.beginPath(); shape(); c.fillStyle = C.white; c.fill();
    lw2(c, 0.01); c.strokeStyle = C.line; c.beginPath(); c.moveTo(hx + w, sy - 0.02); c.quadraticCurveTo(hx + w + 0.006, (top + sy) / 2, hx + w * 0.82, top + 0.01); c.moveTo(hx - w * 0.82, top + 0.01); c.quadraticCurveTo(hx - w - 0.006, (top + sy) / 2, hx - w, sy - 0.02); c.stroke();
    /* čokoládová skvrna na boku krku pod levým uchem (jako na fotkách) */
    c.fillStyle = C.merleD; c.beginPath(); torn2(c, hx - w * 0.78, (top + sy) / 2 + 0.01, 0.03, 0.045, 0.2, 51); c.fill();
  }
  function tail2(c, P, C) {
    /* chochol z vršku zádi: stoupá do strany (nikdy přes krk/hlavu), měkký roztřepený okraj, velká bílá špička (poslední třetina) */
    var bx = 0, by = P.hipY + 0.14, s = P.tailS, sL = P.tailLag === undefined ? P.tailS : P.tailLag, up = P.tailUp, wv = Math.sin(P.tailA * 2) * 0.02, X = [], Y = [], Wd = [], N = 16, sg = s >= 0 ? 1 : -1;
    var sT = s + (sL - s) * 0.7, aT = Math.abs(sT), xTop = aT * 0.44, hMax = (P.shY - 0.04 - by) + Math.max(0, xTop - 0.14) * 2.2;
    for (var i = 0; i <= N; i++) {
      var u = i / N, sU = s + (sL - s) * u * u * 0.7, aS = Math.abs(sU);
      var x = bx + sU * (0.4 * Math.pow(u, 1.15) - 0.03 * Math.sin(u * 6.2832) * (1 - u)) + wv * u;
      var h = Math.min((0.18 + up) * (0.3 + 0.7 * aS), hMax);
      var y = by + h * Math.sin(u * 1.5708) - 0.08 * aS * u * u + (P.flat ? -0.18 * u : 0);
      X.push(x); Y.push(y); Wd.push(0.016 + 0.05 * Math.pow(Math.sin(Math.min(1, u * 0.88 + 0.12) * 3.1416), 0.65));
    }
    function path(from, g, tuft) {
      var k, nx, ny, dx, dy, d, w;
      for (k = from; k <= N; k++) { var a = Math.max(1, k); dx = X[a] - X[a - 1]; dy = Y[a] - Y[a - 1]; d = Math.sqrt(dx * dx + dy * dy) || 1e-5; nx = -dy / d; ny = dx / d; w = Wd[k] + g; if (k === from) c.moveTo(X[k] + nx * w, Y[k] + ny * w); else c.lineTo(X[k] + nx * w, Y[k] + ny * w); }
      dx = X[N] - X[N - 1]; dy = Y[N] - Y[N - 1]; d = Math.sqrt(dx * dx + dy * dy) || 1e-5; c.lineTo(X[N] + dx / d * 0.035, Y[N] + dy / d * 0.035);
      for (k = N; k >= from; k--) {
        var a2 = Math.max(1, k); dx = X[a2] - X[a2 - 1]; dy = Y[a2] - Y[a2 - 1]; d = Math.sqrt(dx * dx + dy * dy) || 1e-5; nx = -dy / d; ny = dx / d;
        w = (Wd[k] + g) * (tuft && k > 2 && k < N ? (k % 2 ? 1.18 : 0.94) : 1);   /* spodní okraj: chomáčky */
        c.lineTo(X[k] - nx * w, Y[k] - ny * w);
      }
      c.closePath();
    }
    c.beginPath(); path(0, 0, true); ol2(c, C.merle);
    c.save(); c.beginPath(); path(0, 0, true); c.clip();
    c.fillStyle = C.merleD; c.beginPath(); torn2(c, X[3], Y[3], 0.045, 0.032, 0.4, 11); torn2(c, X[7], Y[7], 0.03, 0.025, 0, 12); for (var q2 = 1; q2 < N - 5; q2++) torn2(c, X[q2] + (hash(q2, 15) - 0.5) * 0.05, Y[q2] + (hash(q2, 16) - 0.5) * 0.05, 0.012, 0.01, 0, 17 + q2); c.fill();
    c.fillStyle = C.speck; c.beginPath(); for (var q = 2; q < N - 5; q++) ell(c, X[q] + (hash(q, 13) - 0.5) * 0.04, Y[q] + (hash(q, 14) - 0.5) * 0.04, 0.007, 0.007, 0); c.fill();
    c.fillStyle = C.white; c.beginPath(); path(N - 5, 0.02, true); c.fill();
    c.strokeStyle = C.creamS; c.lineWidth = 0.006; c.beginPath(); for (q = N - 4; q < N; q++) { c.moveTo(X[q], Y[q]); c.lineTo(X[q + 1] + 0.01, Y[q + 1] - 0.01); } c.stroke();
    c.restore();
  }
  /* celé: mode/ph/u v RS, turn −1/0/1, outfit */
  function drawMissiRear(c, mode, ph, u, turn, outfit) {
    var C = MC2; RS.mode = mode; RS.ph = ph; RS.u = u; RS.turn = turn;
    var P = pose2(mode, ph, turn), i;
    c.save();
    if (P.roll) c.rotate(P.roll);
    /* přední tlapky (nejdál, mezi zadníma) */
    frontPaw2(c, P.fr[0], C, P.hipY - 0.06); frontPaw2(c, P.fr[1], C, P.hipY - 0.06);
    /* horní tělo (hřbet, hlava, hříva) se kývá s přenosem váhy */
    c.save(); if (P.wx) c.translate(P.wx, 0);
    /* hřbet */
    c.beginPath(); torsoPath2(c, P); ol2(c, C.merle);
    c.save(); c.beginPath(); torsoPath2(c, P); c.clip();
    c.fillStyle = C.merleL; c.beginPath(); c.moveTo(-0.06, P.hipY + 0.12); c.quadraticCurveTo(-0.1, (P.hipY + P.shY) / 2, -0.05, P.shY + 0.06); c.lineTo(0.05, P.shY + 0.06); c.quadraticCurveTo(0.1, (P.hipY + P.shY) / 2, 0.06, P.hipY + 0.12); c.closePath(); c.fill();
    var my2 = (P.hipY + P.shY) / 2;
    cloud2(c, -0.12, my2 + 0.06, 0.1, 0.09, 21, C); cloud2(c, 0.13, P.shY - 0.06, 0.08, 0.07, 22, C); cloud2(c, 0.04, my2 - 0.06, 0.06, 0.05, 23, C);
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY + 0.1, P.shY + 0.04, 34, 120, 0.016);
    torn2(c, -0.05, P.shY - 0.02, 0.03, 0.022, 0.2, 24); torn2(c, 0.2, my2 - 0.05, 0.025, 0.035, 0.1, 25); torn2(c, -0.22, P.hipY + 0.13, 0.02, 0.03, 0, 26); torn2(c, 0.04, my2 + 0.07, 0.018, 0.014, 0, 27); c.fill();
    c.fillStyle = C.speck; c.beginPath(); for (var pk = 0; pk < 22; pk++) ell(c, (hash(pk, 91) - 0.5) * 0.36, P.hipY + 0.12 + hash(pk, 92) * (P.shY - P.hipY - 0.1), 0.005 + 0.005 * hash(pk, 93), 0.005, 0); c.fill();
    c.fillStyle = C.merleB; c.beginPath(); torn2(c, 0.1, (P.hipY + P.shY) / 2 - 0.02, 0.05, 0.035, 0.2, 23); c.fill();
    c.fillStyle = C.merleB; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY + 0.1, P.shY + 0.04, 22, 240, 0.016); c.fill();
    c.fillStyle = C.merleL; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY + 0.1, P.shY + 0.04, 14, 320, 0.012); c.fill();
    c.globalAlpha = 0.18; c.fillStyle = C.line; c.beginPath(); ell(c, -0.23, P.hipY + 0.12, 0.06, 0.18, 0.2); ell(c, 0.23, P.hipY + 0.12, 0.06, 0.18, -0.2); c.fill(); c.globalAlpha = 1;
    c.restore();
    /* hlava, uši, hříva */
    c.save(); c.translate(P.hx, P.hy); c.scale(0.8, 0.8); c.translate(-P.hx, -P.hy);
    ears2(c, P, C);
    if (P.tilt) { c.translate(P.hx, P.hy - 0.1); c.rotate(-P.tilt); c.translate(-P.hx, -P.hy + 0.1); }
    head2(c, P, C, RS.turn); if (outfit) outfitHead2(c, P, C, outfit);
    c.restore();
    mane2(c, P, C);
    if (outfit && outfit.neck) bandRear2(c, P, C, outfit.neck);
    c.restore();
    /* opřené nohy pod zádí, záď, odkopnuté nohy přes ni */
    /* záď a obě stehna = jedna hmota se společným obrysem (žádná čára mezi zádí a nohama), srst přes ně plynule pokračuje */
    c.beginPath(); rumpPath2(c, P); ol2(c, C.merle);
    c.save(); c.beginPath(); rumpPath2(c, P); c.clip();
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY - 0.34, P.hipY - 0.12, 16, 410, 0.011); c.fill();
    c.fillStyle = C.merleB; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY - 0.34, P.hipY - 0.12, 9, 430, 0.012); c.fill();
    c.fillStyle = C.merleL; c.beginPath(); flecks2(c, -0.2, 0.2, P.hipY - 0.34, P.hipY - 0.12, 7, 450, 0.01); c.fill();
    cloud2(c, -0.1, P.hipY + 0.05, 0.06, 0.055, 31, C); cloud2(c, 0.12, P.hipY - 0.03, 0.045, 0.055, 32, C);
    c.fillStyle = C.merleD; c.beginPath(); flecks2(c, -0.22, 0.22, P.hipY - 0.12, P.hipY + 0.14, 40, 160, 0.013);
    c.fill();
    c.fillStyle = C.speck; c.beginPath(); for (var pk2 = 0; pk2 < 24; pk2++) ell(c, (hash(pk2, 95) - 0.5) * 0.28, P.hipY - 0.1 + hash(pk2, 96) * 0.22, 0.004 + 0.004 * hash(pk2, 97), 0.004, 0); c.fill();
    c.fillStyle = C.merleB; c.beginPath(); torn2(c, 0.09, P.hipY + 0.09, 0.035, 0.028, 0, 33); flecks2(c, -0.22, 0.22, P.hipY - 0.12, P.hipY + 0.14, 20, 280, 0.015); c.fill();
    c.fillStyle = C.merleL; c.beginPath(); flecks2(c, -0.22, 0.22, P.hipY - 0.12, P.hipY + 0.14, 14, 300, 0.012); c.fill();
    /* měď na vnitřní zadní straně stehen (dolní část zádi u rýhy), jinak merle */
    c.fillStyle = C.copper; c.beginPath(); c.moveTo(-0.01, P.hipY - 0.03); c.quadraticCurveTo(-0.055, P.hipY - 0.07, -0.055, P.hipY - 0.17); c.lineTo(0.055, P.hipY - 0.17); c.quadraticCurveTo(0.055, P.hipY - 0.07, 0.01, P.hipY - 0.03); c.closePath(); c.fill();
    c.restore();
    /* rýha mezi stehny */
    lw2(c, 0.009); c.beginPath(); c.moveTo(0, P.hipY + 0.04); c.quadraticCurveTo(-0.006, P.hipY - 0.03, 0, P.hipY - 0.11); c.stroke();
    for (i = 0; i < 2; i++) if (!P.legs[i].pads || P.flat) hindLeg2(c, P.legs[i], i ? 1 : -1, P, C);
    if (outfit && outfit.body === 'raincoat') coatRear2(c, P, C);
    if (outfit && outfit.body === 'cape') capeRear2(c, P, C, 1);
    for (i = 0; i < 2; i++) if (P.legs[i].pads && !P.flat) hindLeg2(c, P.legs[i], i ? 1 : -1, P, C);
    tail2(c, P, C);
    if (outfit && outfit.body === 'cape') capeRear2(c, P, C, 2);   /* ocas jde za znakem pláště */
    if (P.flat) { /* podklouznutí: srst čeří vítr — světlé tahy po bocích */
      lw2(c, 0.012); c.strokeStyle = 'rgba(255,255,255,0.85)'; c.beginPath();
      for (var st2 = 0; st2 < 5; st2++) { var sx2 = (st2 - 2) * 0.12, sy3 = P.hipY + 0.2 + (st2 % 2) * 0.05; c.moveTo(sx2, sy3); c.lineTo(sx2 * 1.25, sy3 - 0.12); } c.stroke();
    }
    c.restore();
  }
  /* --- oblečky zezadu --- */
  function outfitHead2(c, P, C, o) {
    var hx = P.hx, hy = P.hy;
    if (o.face === 'glasses') {
      /* brýle vyhrnuté na čele, nožičky za ušima */
      lw2(c, 0.012); c.strokeStyle = OC.glass; c.beginPath(); c.moveTo(hx - 0.1, hy + 0.06); c.quadraticCurveTo(hx - 0.13, hy + 0.02, hx - 0.135, hy - 0.03); c.moveTo(hx + 0.1, hy + 0.06); c.quadraticCurveTo(hx + 0.13, hy + 0.02, hx + 0.135, hy - 0.03); c.stroke();
      c.beginPath(); ell(c, hx - 0.05, hy + 0.085, 0.045, 0.032, 0.1); ell(c, hx + 0.05, hy + 0.085, 0.045, 0.032, -0.1); ol2(c, OC.glass, 0.02);
      c.fillStyle = OC.glassL; c.beginPath(); ell(c, hx - 0.06, hy + 0.095, 0.015, 0.008, -0.4); ell(c, hx + 0.04, hy + 0.095, 0.015, 0.008, -0.4); c.fill();
      lw2(c, 0.014); c.strokeStyle = OC.glass; c.beginPath(); c.moveTo(hx - 0.008, hy + 0.09); c.lineTo(hx + 0.008, hy + 0.09); c.stroke();
    }
    if (o.head === 'bow') {
      var bx = hx - 0.03, by = hy + 0.13;
      c.beginPath(); ell(c, bx - 0.065, by + 0.01, 0.065, 0.048, -0.3); ell(c, bx + 0.065, by + 0.01, 0.065, 0.048, 0.3); ol2(c, OC.bow);
      c.fillStyle = OC.dot; c.beginPath(); dots(c, bx - 0.067, by + 0.01, 0.05, 0.035, 7, 0.009, 3); dots(c, bx + 0.067, by + 0.01, 0.05, 0.035, 7, 0.009, 9); c.fill();
      c.beginPath(); ell(c, bx, by + 0.006, 0.024, 0.028, 0); ol2(c, OC.bowD);
    } else if (o.head === 'santa') {
      /* čepice na hlavě, špička s bambulí se převaluje dozadu k nám */
      var sx = hx, sy2 = hy + 0.09;
      c.beginPath(); c.moveTo(sx - 0.12, sy2); c.quadraticCurveTo(sx - 0.1, sy2 + 0.17, sx + 0.04, sy2 + 0.16); c.quadraticCurveTo(sx + 0.16, sy2 + 0.12, sx + 0.18, sy2 - 0.02); c.quadraticCurveTo(sx + 0.1, sy2 + 0.06, sx + 0.12, sy2); c.closePath(); ol2(c, OC.santa);
      c.beginPath(); c.moveTo(sx - 0.135, sy2 + 0.012); c.quadraticCurveTo(sx, sy2 + 0.05, sx + 0.135, sy2 + 0.012); c.lineTo(sx + 0.13, sy2 - 0.035); c.quadraticCurveTo(sx, sy2 - 0.005, sx - 0.13, sy2 - 0.035); c.closePath(); ol2(c, OC.fur);
      c.beginPath(); ell(c, sx + 0.18, sy2 - 0.035, 0.04, 0.04, 0); ol2(c, OC.fur);
    } else if (o.head === 'crown') {
      for (var i = 0; i < 7; i++) {
        var a = -1.1 + i * 0.367, fx = hx + Math.sin(a) * 0.12, fy = hy + 0.075 + Math.cos(a) * 0.035, col = OC.fl[i % 5];
        c.fillStyle = OC.leaf; c.beginPath(); ell(c, fx + 0.025, fy - 0.01, 0.025, 0.01, 0.4); c.fill();
        c.fillStyle = col; c.beginPath(); for (var pq = 0; pq < 5; pq++) { var pa = pq * 1.2566 + i; ell(c, fx + Math.cos(pa) * 0.016, fy + Math.sin(pa) * 0.016, 0.014, 0.014, 0); } ol2(c, col, 0.008);
        c.fillStyle = '#F2C744'; c.beginPath(); ell(c, fx, fy, 0.009, 0.009, 0); c.fill();
      }
    }
  }
  function bandRear2(c, P, C, kind) {
    var B = BAND[kind]; if (!B) return;
    var sy = P.shY + 0.05, hx = P.hx * 0.6;
    c.beginPath(); c.moveTo(hx - 0.175, sy + 0.02); c.quadraticCurveTo(hx, sy - 0.05, hx + 0.175, sy + 0.02); c.lineTo(hx + 0.165, sy + 0.07); c.quadraticCurveTo(hx, sy + 0.0, hx - 0.165, sy + 0.07); c.closePath(); ol2(c, B[0]);
    c.beginPath(); c.moveTo(hx - 0.02, sy); c.lineTo(hx - 0.1, sy - 0.12); c.lineTo(hx - 0.04, sy - 0.13); c.closePath(); c.moveTo(hx + 0.02, sy); c.lineTo(hx + 0.09, sy - 0.13); c.lineTo(hx + 0.03, sy - 0.12); c.closePath(); ol2(c, B[0]);
    c.beginPath(); ell(c, hx, sy + 0.0, 0.032, 0.026, 0); ol2(c, B[1]);
    c.fillStyle = '#FFFFFF'; c.beginPath(); for (var i = 0; i < 6; i++) ell(c, hx - 0.14 + i * 0.056, sy + 0.035 - Math.abs(i - 2.5) * 0.008, 0.008, 0.008, 0); c.fill();
  }
  function coatRear2(c, P, C) {
    /* pláštěnka: kryje hřbet i horní polovinu zádi, lem v oblouku nad stehny, reflexní pruh, šev uprostřed; kapuce shrnutá na krku */
    var hy = P.hipY, sy = P.shY, wx = P.wx || 0;
    c.beginPath(); c.moveTo(-0.22 + wx, sy + 0.02);
    c.quadraticCurveTo(0 + wx, sy + 0.1, 0.22 + wx, sy + 0.02);
    c.bezierCurveTo(0.25, (hy + sy) / 2, 0.26, hy + 0.12, 0.25, hy + 0.04);
    c.quadraticCurveTo(0.2, hy - 0.02, 0.13, hy + 0.0); c.quadraticCurveTo(0.06, hy + 0.04, 0, hy + 0.02);
    c.quadraticCurveTo(-0.06, hy + 0.04, -0.13, hy + 0.0); c.quadraticCurveTo(-0.2, hy - 0.02, -0.25, hy + 0.04);
    c.bezierCurveTo(-0.26, hy + 0.12, -0.25, (hy + sy) / 2, -0.22 + wx, sy + 0.02); c.closePath(); ol2(c, OC.coat);
    c.save(); c.clip();
    c.fillStyle = OC.coatD; c.globalAlpha = 0.35; c.beginPath(); ell(c, -0.23, hy + 0.1, 0.06, 0.18, 0.2); ell(c, 0.23, hy + 0.1, 0.06, 0.18, -0.2); c.fill(); c.globalAlpha = 1;
    c.fillStyle = OC.coatL; c.beginPath(); ell(c, -0.08 + wx, (hy + sy) / 2 + 0.06, 0.05, 0.11, 0.15); c.fill();
    lw2(c, 0.026); c.strokeStyle = '#E8ECEF'; c.beginPath(); c.moveTo(-0.26, hy + 0.09); c.quadraticCurveTo(0, hy + 0.13, 0.26, hy + 0.09); c.stroke();
    c.restore();
    lw2(c, 0.008); c.strokeStyle = OC.coatD; c.beginPath(); c.moveTo(wx, sy + 0.08); c.quadraticCurveTo(wx * 0.5, (hy + sy) / 2, 0, hy + 0.02); c.stroke();
    /* shrnutá kapuce za krkem (přes spodek hřívy) */
    var kx = wx * 1.2, ky = sy + 0.05;
    c.beginPath(); c.moveTo(kx - 0.15, ky); c.bezierCurveTo(kx - 0.16, ky + 0.09, kx - 0.06, ky + 0.12, kx, ky + 0.1); c.bezierCurveTo(kx + 0.06, ky + 0.12, kx + 0.16, ky + 0.09, kx + 0.15, ky);
    c.quadraticCurveTo(kx, ky + 0.035, kx - 0.15, ky); c.closePath(); ol2(c, OC.coat);
    lw2(c, 0.009); c.strokeStyle = OC.coatD; c.beginPath(); c.moveTo(kx - 0.1, ky + 0.05); c.quadraticCurveTo(kx, ky + 0.085, kx + 0.1, ky + 0.05); c.stroke();
  }
  function capeRear2(c, P, C, part) {
    var hy = P.hipY, sy = P.shY, fl = Math.sin(RS.ph * 6.2832 * 2) * 0.025;
    if (part !== 2) {
    c.beginPath(); c.moveTo(-0.16, sy + 0.04); c.quadraticCurveTo(0, sy + 0.08, 0.16, sy + 0.04);
    c.bezierCurveTo(0.24, sy - 0.1, 0.27 + fl, hy + 0.1, 0.27 + fl, hy - 0.01);
    c.quadraticCurveTo(0.13, hy + 0.04 - fl, 0, hy); c.quadraticCurveTo(-0.13, hy + 0.04 + fl, -0.27 - fl, hy - 0.01);
    c.bezierCurveTo(-0.27 - fl, hy + 0.1, -0.24, sy - 0.1, -0.16, sy + 0.04); c.closePath(); ol2(c, OC.cape);
    lw2(c, 0.012); c.strokeStyle = OC.capeD; c.beginPath(); c.moveTo(-0.08, sy + 0.02); c.lineTo(-0.13 - fl, hy + 0.03); c.moveTo(0.08, sy + 0.02); c.lineTo(0.13 + fl, hy + 0.03); c.stroke();
    }
    if (part === 1) return;
    var ex = 0, ey = (hy + sy) / 2 + 0.05;
    lw2(c, 0.014); c.beginPath(); ell(c, ex, ey, 0.06, 0.05, 0); c.stroke();
    c.fillStyle = OC.gold; c.beginPath(); ell(c, ex, ey, 0.06, 0.05, 0); c.fill();
    c.fillStyle = OC.capeD; c.beginPath(); ell(c, ex, ey - 0.01, 0.02, 0.016, 0); ell(c, ex - 0.025, ey + 0.015, 0.009, 0.009, 0); ell(c, ex - 0.009, ey + 0.026, 0.009, 0.009, 0); ell(c, ex + 0.009, ey + 0.026, 0.009, 0.009, 0); ell(c, ex + 0.025, ey + 0.015, 0.009, 0.009, 0); c.fill();
  }
  /* --- kočka zezadu (2D): kulatý zadek, střídavé zadní nohy, ocas nahoru s háčkem --- */
  function drawCat2(c, p, jmp) {
    var C = KC, w = p * 6.2832, bob = Math.abs(Math.sin(w)) * 0.03;
    function o(f) { lw2(c, 0.02); c.stroke(); c.fillStyle = f; c.fill(); }
    if (jmp) { /* skok do strany: natažená */
      c.beginPath(); ell(c, 0, 0.3, 0.22, 0.12, 0.5); o(C.fur);
      c.beginPath(); ell(c, 0.2, 0.42, 0.08, 0.07, 0); o(C.fur);
      c.beginPath(); c.moveTo(-0.15, 0.22); c.quadraticCurveTo(-0.35, 0.3, -0.42, 0.5); lw2(c, 0.06); c.stroke(); c.lineWidth = 0.035; c.strokeStyle = C.fur; c.stroke();
      return;
    }
    for (var i = 0; i < 2; i++) { var sd = i ? 1 : -1, f = Math.sin(w + (i ? Math.PI : 0)), up = Math.max(0, f) * 0.09; c.beginPath(); limb2(c, sd * 0.07, 0.16, sd * 0.075, 0.03 + up, 0.035, 0.028); ell(c, sd * 0.075, 0.025 + up, 0.035, 0.024, 0); o(C.fur); if (up > 0.04) { c.fillStyle = C.pink; c.beginPath(); ell(c, sd * 0.075, 0.03 + up, 0.016, 0.012, 0); c.fill(); } }
    c.beginPath(); ell(c, 0, 0.35 + bob, 0.075, 0.07, 0); o(C.fur);
    for (var sd2 = -1; sd2 <= 1; sd2 += 2) { c.beginPath(); c.moveTo(sd2 * 0.065, 0.38 + bob); c.lineTo(sd2 * 0.06, 0.46 + bob); c.lineTo(sd2 * 0.015, 0.41 + bob); c.closePath(); o(C.furD); }
    c.beginPath(); c.moveTo(-0.13, 0.12); c.bezierCurveTo(-0.16, 0.26, -0.08, 0.34 + bob, 0, 0.33 + bob); c.bezierCurveTo(0.08, 0.34 + bob, 0.16, 0.26, 0.13, 0.12); c.quadraticCurveTo(0, 0.08, -0.13, 0.12); c.closePath(); o(C.fur);
    c.strokeStyle = C.furD; c.lineWidth = 0.02; c.beginPath(); for (var q = 0; q < 3; q++) { var y = 0.18 + q * 0.05 + bob * 0.5; c.moveTo(-0.11 + q * 0.01, y); c.quadraticCurveTo(0, y + 0.03, 0.11 - q * 0.01, y); } c.stroke();
    var ta = Math.sin(w * 0.5) * 0.08;
    c.beginPath(); c.moveTo(0, 0.2); c.bezierCurveTo(0.02 + ta, 0.36, -0.02 + ta, 0.52, 0.05 + ta, 0.6); c.quadraticCurveTo(0.1 + ta, 0.64, 0.09 + ta, 0.56);
    lw2(c, 0.07); c.stroke(); c.lineWidth = 0.045; c.strokeStyle = C.fur; c.stroke();
    c.lineWidth = 0.045; c.strokeStyle = C.furD; c.beginPath(); c.moveTo(0.0 + ta, 0.42); c.lineTo(0.0 + ta, 0.46); c.moveTo(0.02 + ta, 0.52); c.lineTo(0.03 + ta, 0.55); c.stroke();
  }

  /* ======================================================================
     6) OBLEČKY — zezadu (ve hře) i zepředu (portrét). outfit = { head: 'bow'|'santa'|'crown', face: 'glasses', neck: 'red'|'blue'|'yellow'|'green', body: 'raincoat'|'cape' }
     ====================================================================== */
  var BAND = { red: ['#D2453F', '#A8322E'], blue: ['#3F78B8', '#2C5687'], yellow: ['#EDB832', '#C08F1C'], green: ['#4E9A6B', '#367250'] };
  var OC = { bow: '#D63A3A', bowD: '#A42828', dot: '#FFFFFF', santa: '#D23A36', santaD: '#A52A27', fur: '#FBF7F0', furS: '#E2D8CC', coat: '#F2C230', coatD: '#C99A1A', coatL: '#FFE27A', cape: '#C8364A', capeD: '#93243A', gold: '#E8B23A', goldD: '#B88616', glass: '#2B2530', glassL: '#6E7FA0', leaf: '#6FA04C', fl: ['#F28BA8', '#FFFFFF', '#F2C744', '#A889E0', '#F59A5B'] };
  function dots(c, x, y, rx, ry, n, r, seed) { for (var i = 0; i < n; i++) { var a = hash(i, seed) * 6.2832, d = Math.sqrt(hash(i, seed + 1)) * 0.85; ell(c, x + Math.cos(a) * rx * d, y + Math.sin(a) * ry * d, r, r, 0); } }
  /* --- zepředu (portrét) --- */
  function frontNeck(c, C, kind, nx, ny) {
    var B = BAND[kind]; if (!B) return;
    c.lineWidth = OL * 2; c.strokeStyle = C.line;
    c.beginPath(); c.moveTo(nx - 0.11, ny + 0.02); c.quadraticCurveTo(nx, ny - 0.03, nx + 0.11, ny + 0.02); c.lineTo(nx + 0.02, ny - 0.17); c.quadraticCurveTo(nx, ny - 0.19, nx - 0.02, ny - 0.17); c.closePath(); c.stroke(); c.fillStyle = B[0]; c.fill();
    c.beginPath(); c.moveTo(nx - 0.11, ny + 0.02); c.quadraticCurveTo(nx, ny - 0.03, nx + 0.11, ny + 0.02); c.lineWidth = 0.018; c.strokeStyle = B[1]; c.stroke();
    c.fillStyle = '#FFFFFF'; c.beginPath(); for (var i = 0; i < 9; i++) { var u = hash(i, 61), v = hash(i, 62); var y = ny - 0.02 - v * 0.14, half = 0.09 * (1 - v * 1.05); ell(c, nx + (u - 0.5) * 2 * Math.max(0.005, half), y, 0.008, 0.008, 0); } c.fill();
  }
  function frontHead(c, P, MC, o) {
    TH = 0; ct0 = 1;   /* čelní pohled (nová tvář face2 nenastavuje natočení koule) */
    var L = MC.line;
    if (o.face === 'glasses') {
      var ax = 0.4, ay = 0.15, bx = -0.4, by = 0.15;   /* oči tváře face2 */
      c.lineWidth = 0.07; c.strokeStyle = OC.glass; c.beginPath(); c.moveTo(ax - 0.14, ay + 0.06); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 0.12, bx + 0.14, by + 0.06); c.stroke();
      c.fillStyle = OC.glass; c.beginPath(); ell(c, ax, ay, 0.23, 0.2, 0); ell(c, bx, by, 0.23, 0.2, 0); c.fill();
      c.fillStyle = OC.glassL; c.globalAlpha = 0.8; c.beginPath(); ell(c, ax - 0.07, ay + 0.07, 0.07, 0.04, -0.5); ell(c, bx - 0.07, by + 0.07, 0.07, 0.04, -0.5); c.fill(); c.globalAlpha = 1;
      c.lineWidth = 0.05; c.strokeStyle = OC.glass; c.beginPath(); c.moveTo(ax + 0.2, ay + 0.05); c.lineTo(ax + 0.54, ay + 0.2); c.moveTo(bx - 0.2, by + 0.05); c.lineTo(bx - 0.54, by + 0.2); c.stroke();
    }
    if (o.head === 'bow') {
      pj(-0.55, 0.9, 1.0); var X = PR.x - 0.05, Y = PR.y + 0.28;
      c.save(); c.translate(X, Y); c.rotate(0.25);
      c.lineWidth = 0.08; c.strokeStyle = L;
      c.beginPath(); ell(c, -0.36, 0.05, 0.36, 0.28, -0.35); ell(c, 0.36, 0.05, 0.36, 0.28, 0.35); c.stroke(); c.fillStyle = OC.bow; c.fill();
      c.fillStyle = OC.dot; c.beginPath(); dots(c, -0.38, 0.05, 0.3, 0.22, 8, 0.05, 3); dots(c, 0.38, 0.05, 0.3, 0.22, 8, 0.05, 9); c.fill();
      c.beginPath(); ell(c, 0, 0.03, 0.13, 0.16, 0); c.stroke(); c.fillStyle = OC.bowD; c.fill();
      c.restore();
    } else if (o.head === 'santa') {
      c.save(); c.translate(0.05, 0.84); c.rotate(-0.18);
      c.lineWidth = 0.08; c.strokeStyle = L;
      c.beginPath(); c.moveTo(-0.62, 0.05); c.quadraticCurveTo(-0.3, 1.0, 0.25, 1.15); c.quadraticCurveTo(0.9, 1.1, 1.05, 0.55); c.quadraticCurveTo(0.6, 0.85, 0.62, 0.05); c.closePath(); c.stroke(); c.fillStyle = OC.santa; c.fill();
      c.beginPath(); c.moveTo(0.2, 0.95); c.quadraticCurveTo(0.6, 1.0, 0.9, 0.62); c.lineWidth = 0.06; c.strokeStyle = OC.santaD; c.stroke();
      c.lineWidth = 0.08; c.strokeStyle = L;
      c.beginPath(); c.moveTo(-0.72, 0.12); c.quadraticCurveTo(0, 0.28, 0.72, 0.12); c.lineTo(0.7, -0.14); c.quadraticCurveTo(0, 0.0, -0.7, -0.14); c.closePath(); c.stroke(); c.fillStyle = OC.fur; c.fill();
      c.beginPath(); ell(c, 1.08, 0.5, 0.2, 0.2, 0); c.stroke(); c.fill();
      c.restore();
    } else if (o.head === 'crown') {
      for (var i = 0; i < 9; i++) {
        var lon = -0.95 + i * 0.2375, z = pj(lon, 0.78 + 0.05 * Math.cos(lon * 3), 1.02); if (z < -0.1) continue;
        var fx = PR.x, fy = PR.y + 0.06, col = OC.fl[i % 5];
        c.fillStyle = OC.leaf; c.beginPath(); ell(c, fx + 0.12, fy - 0.03, 0.12, 0.05, -0.4); c.fill();
        c.lineWidth = 0.035; c.strokeStyle = L; c.fillStyle = col; c.beginPath();
        for (var pq = 0; pq < 5; pq++) { var pa = pq * 1.2566 + i; ell(c, fx + Math.cos(pa) * 0.08, fy + Math.sin(pa) * 0.08, 0.07, 0.07, 0); }
        c.stroke(); c.fill(); c.fillStyle = '#F2C744'; c.beginPath(); ell(c, fx, fy, 0.045, 0.045, 0); c.fill();
      }
    }
  }

  /* ======================================================================
     7) MISSI ZEPŘEDU — hlava převzatá beze změny tvaru ze hry Missi běží (schválená tvář: klínovitá hlava,
        kulaté oči modré/jantarové, lysina, pihy na tlamě, břidlicová maska u modrého oka, měděné líce a obočí).
        Navíc: „psí oči" (puppy) pro konec, kdy ji babička chytí.
     ====================================================================== */
  var MB = {                                   /* základní barvy (před tónováním denní dobou) */
    merle: '#A8907F', merleL: '#C4B3A5', merleD: '#6E4E40', speck: '#5A3F33', tan: '#BF733E', tanL: '#DE9A58',
    white: '#F8F2EA', whiteS: '#E4D8CC', nose: '#5E3B31', noseL: '#8C5E50', iris: '#D6ECF5', irisD: '#5E8BA8', eyeW: '#EFE6DE', irisB: '#B67F3C', irisBD: '#6A4520', crown: '#A9A5A6', eye: '#271C19',
    earIn: '#D7AC8F', earBack: '#8B6E60', blot: '#2E2828', earL: '#E9D2BF', mask: '#4F4B52', tongue: '#E97A8B', tongueD: '#C45569', mouth: '#5C2730', collar: '#8F2F4C', tick: '#C7AEA8', peach: '#EBC7A6', tag: '#E8B23A',
    line: '#3E2C26', far: '#8C7A70', farW: '#D6CBBF', farT: '#A8683A'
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
     7b) MISSI ZEPŘEDU — sdílená tvář (r8) podle fotek 06/08 a portrétu zepředu (2D, jednotky ≈ lebka, y nahoru, střed 0,0)
         obrys obkreslený z fotky 08: jeden souvislý klín — plošší temeno mezi ušima, nejširší v lícních kostech těsně pod očima,
         pak skoro rovné boky k široké, tupé tlamě (konec tlamy ≈ 45 % šířky lící), žádný pas mezi lebkou a tlamou.
         Uši: tlusté chlupaté kořeny vyrůstající z rohů hlavy (zakryté chomáči), vypouklé vnější hrany, měkké kulaté špičky,
         uvnitř hnědo-měděná srst a růžová jen uprostřed, tmavý pihovatý okraj; její levé (vpravo na obrázku) se ve třetině měkce překlápí.
         Oči větší s tmavým okrajem a světlým prstencem („vyjukaný pohled"), modré vlevo na obrázku, jantarové vpravo.
         Kresba skvrn: čokoládová maska kolem modrého oka k uchu a po vnější líci, měděné obočí a líce, béžové temeno s tečkami,
         tmavá skvrna na začátku lysiny, bílá pihovatá tlama (pihy hustší po stranách), menší srdčitý játrový nos, rty šedorůžové.
     ====================================================================== */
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

  /* ---------- Missi sedí čelem k nám (portrét: úvod, výsledek, šatník, konec s babičkou) — 2D kresba ----------
     y nahoru, 0 = zem. Bílá náprsenka a hříva, přední nohy s pihovatými ponožkami stojí vpředu, stehna po stranách,
     ocas stočený u tlapky; hlava = schválená headDraw ze hry Missi běží. */
  var FHS = 0.2, FHY = 0.92;
  function drawFrontSit(c, P, C, MC, outfit, t) {
    /* podle fotek 06/08: štíhlá, vzpřímená, velká bílá hruď, přední nohy rovně u sebe, stehno vidět z jedné strany s mědí */
    var C2 = MC2, wag = Math.sin(t * 9) * 0.05, i, sd;
    c.lineJoin = 'round'; c.lineCap = 'round';
    c.fillStyle = 'rgba(43,30,34,0.16)'; c.beginPath(); ell(c, -0.02, 0.01, 0.34, 0.045, 0); c.fill();
    if (outfit && outfit.body === 'cape') frontCape2(c, t);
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
    if (outfit && outfit.body === 'raincoat') frontCoat2(c);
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
    if (outfit) frontHead(c, P, MC, outfit);
    c.restore();
    if (outfit && outfit.neck) frontNeck(c, C2, outfit.neck, 0, 0.665);
  }
  function frontCape2(c, t) {
    var fl = Math.sin(t * 5) * 0.02;
    c.beginPath(); c.moveTo(-0.13, 0.6); c.quadraticCurveTo(-0.38, 0.46, -0.42 + fl, 0.04); c.lineTo(0.42 - fl, 0.04); c.quadraticCurveTo(0.38, 0.46, 0.13, 0.6); c.closePath(); ol2(c, OC.capeD);
    c.fillStyle = OC.cape; c.beginPath(); c.moveTo(-0.13, 0.6); c.quadraticCurveTo(-0.35, 0.46, -0.38 + fl, 0.06); c.lineTo(-0.3, 0.06); c.quadraticCurveTo(-0.24, 0.38, -0.09, 0.58); c.closePath(); c.moveTo(0.13, 0.6); c.quadraticCurveTo(0.35, 0.46, 0.38 - fl, 0.06); c.lineTo(0.3, 0.06); c.quadraticCurveTo(0.24, 0.38, 0.09, 0.58); c.closePath(); c.fill();
    c.beginPath(); ell(c, 0, 0.6, 0.03, 0.03, 0); ol2(c, OC.gold, 0.015);
  }
  function frontCoat2(c) {
    /* žlutá pláštěnka přes ramena a boky, otevřená vpředu (náprsenka vidět), reflexní pruh, knoflíky */
    for (var sd = -1; sd <= 1; sd += 2) {
      c.beginPath(); c.moveTo(sd * 0.085, 0.61); c.quadraticCurveTo(sd * 0.17, 0.62, sd * 0.175, 0.5); c.bezierCurveTo(sd * 0.19, 0.38, sd * 0.2, 0.22, sd * 0.19, 0.12); c.lineTo(sd * 0.11, 0.13); c.bezierCurveTo(sd * 0.11, 0.3, sd * 0.1, 0.45, sd * 0.085, 0.61); c.closePath(); ol2(c, OC.coat);
      lw2(c, 0.02); c.strokeStyle = '#E8ECEF'; c.beginPath(); c.moveTo(sd * 0.112, 0.26); c.lineTo(sd * 0.19, 0.26); c.stroke();
      c.fillStyle = OC.coatD; c.beginPath(); ell(c, sd * 0.105, 0.42, 0.01, 0.01, 0); ell(c, sd * 0.11, 0.33, 0.01, 0.01, 0); c.fill();
    }
  }

  /* ======================================================================
     8) PŘEKÁŽKY A PŘEDMĚTY — kreslení v metrech (y nahoru, z od kamery), počátek = střed pruhu u čela překážky
     ====================================================================== */
  var OCOL = {
    line: '#3E2C26', bark: '#8A5A3A', barkD: '#6A4128', barkL: '#B07A50', ring: '#E2BC86', ringD: '#B88A55', moss: '#7FA64E',
    water: '#8FC3DA', waterD: '#5E93B0', waterL: '#D8F0F8', mud: '#8B6A4A', mudD: '#6B4E34',
    hog: '#7A5A44', hogD: '#4E382A', hogL: '#C9A27E', hogF: '#E9CFB2', nose: '#2B1E22',
    pot: '#C8653E', potD: '#9C4A2A', potL: '#E08A5E', leaf: '#5E9A44', leafD: '#3F7530', leafL: '#86BE5A', red: '#D8403A', pink: '#F08AA8',
    post: '#9C7650', postD: '#74552F', rope: '#F4EEE6', shirt: '#7FB6E0', shirtD: '#5A90BC', sock: '#F2C744', towel: '#F08AA8', towelD: '#C9607E',
    bar: '#D8403A', barW: '#FBF7F0', green: '#4E9A6B', greenD: '#357050', greenL: '#7CC394', metal: '#9AA4AA', metalD: '#6A757C', soil: '#6B4E34', pump: '#E8893A',
    gnome: '#D8403A', gnomeB: '#FBF7F0', skin: '#F2C7A6', gnomeC: '#3F78B8', gnomeC2: '#4E9A6B', grass: '#7DB356', grassD: '#5E9440',
    bike: '#3F78B8', bikeD: '#2C5687', tyre: '#2E2A2C', basket: '#C99A5A', basketD: '#9C7440', apple: '#D8403A'
  };
  var OLW = 0.022;                                 /* obrys v metrech */
  function oFill(c, col, line) { c.lineWidth = OLW; c.strokeStyle = line || OCOL.line; c.stroke(); c.fillStyle = col; c.fill(); }
  /* meze spritu (m, vůči počátku): [x0, x1, y0 (dole), y1 (nahoře)] ještě před šikmením */
  var OBOX = {
    log: [-0.56, 0.56, -0.12, 0.62], puddle: [-0.55, 0.55, -0.12, 0.2], hog: [-0.4, 0.4, -0.12, 0.5], pot: [-0.4, 0.4, -0.12, 0.85],
    line: [-0.62, 0.62, -0.12, 1.85], branch: [-0.72, 0.65, -0.12, 1.9], bar: [-0.6, 0.6, -0.12, 0.95],
    barrow: [-0.5, 0.5, -0.12, 0.95], bin: [-0.42, 0.42, -0.12, 1.3], gnomes: [-0.5, 0.5, -0.12, 1.0], bike: [-0.62, 0.62, -0.12, 1.15]
  };
  /* stín v pruhu pod překážkou (čitelnost, ve kterém pruhu je) */
  function laneShadow(c, d, w) {
    c.fillStyle = 'rgba(43,30,34,0.22)'; c.beginPath();
    var hw = w || 0.44; pr3(-hw, 0, -0.06); c.moveTo(G3.x, G3.y); pr3(hw, 0, -0.06); c.lineTo(G3.x, G3.y); pr3(hw, 0, d + 0.06); c.lineTo(G3.x, G3.y); pr3(-hw, 0, d + 0.06); c.lineTo(G3.x, G3.y); c.closePath(); c.fill();
  }
  function drawObs(c, k, seed) {
    var O = OCOL, K = KIND[k], d = K.d, i, q;
    c.lineJoin = 'round'; c.lineCap = 'round';
    switch (k) {
      case 'log': {
        laneShadow(c, d);
        var r = 0.21, zc = d / 2, near = G3.shx > 0 ? 1 : -1;   /* ke kameře bližší čelo */
        /* kmen: plášť + čela */
        function capE(x, g) { pr3(x, r, zc); var X = G3.x, Y = G3.y; pv3(0, r, 0, 0); pv3(0, 0, r, 2); ellFromCov(c, X, Y, PA[0] * PA[0] + PA[2] * PA[2] + g, PA[0] * PA[1] + PA[2] * PA[3], PA[1] * PA[1] + PA[3] * PA[3] + g); }
        c.beginPath(); capE(-near * 0.47, 0); oFill(c, O.barkD);
        c.beginPath(); pr3(-0.47, 2 * r, zc - 0.02); c.moveTo(G3.x, G3.y); pr3(0.47, 2 * r, zc - 0.02); c.lineTo(G3.x, G3.y); pr3(0.47, 0, zc); c.lineTo(G3.x, G3.y); pr3(-0.47, 0, zc); c.lineTo(G3.x, G3.y); c.closePath(); oFill(c, O.bark);
        c.strokeStyle = O.barkD; c.lineWidth = 0.02; c.beginPath();
        for (i = 0; i < 6; i++) { var xx = -0.4 + i * 0.16 + hash(i, seed) * 0.05; pr3(xx, 0.06 + hash(i, seed + 1) * 0.1, zc - 0.1); c.moveTo(G3.x, G3.y); pr3(xx + 0.1, 0.1 + hash(i, seed + 2) * 0.2, zc - 0.1); c.lineTo(G3.x, G3.y); }
        c.stroke();
        c.fillStyle = O.barkL; c.beginPath(); pr3(-0.45, 0.34, zc - 0.12); c.moveTo(G3.x, G3.y); pr3(0.45, 0.34, zc - 0.12); c.lineTo(G3.x, G3.y); pr3(0.45, 0.38, zc - 0.07); c.lineTo(G3.x, G3.y); pr3(-0.45, 0.38, zc - 0.07); c.lineTo(G3.x, G3.y); c.closePath(); c.fill();
        c.beginPath(); capE(near * 0.47, 0); oFill(c, O.ring);
        pr3(near * 0.47, r, zc); var cx = G3.x, cy = G3.y; c.strokeStyle = O.ringD; c.lineWidth = 0.014; c.beginPath(); pv3(0, r, 0, 0); pv3(0, 0, r, 2);
        for (q = 1; q <= 2; q++) { var f = q * 0.3; ellFromCov(c, cx, cy, (PA[0] * PA[0] + PA[2] * PA[2]) * f * f, (PA[0] * PA[1] + PA[2] * PA[3]) * f * f, (PA[1] * PA[1] + PA[3] * PA[3]) * f * f); } c.stroke();
        /* mech a houbička */
        c.fillStyle = O.moss; c.beginPath(); pr3(-0.15, 0.4, zc - 0.05); ell(c, G3.x, G3.y, 0.09, 0.035, 0); pr3(0.2, 0.41, zc); ell(c, G3.x, G3.y, 0.06, 0.025, 0); c.fill();
        pr3(0.05, 0.42, zc - 0.02); c.beginPath(); c.moveTo(G3.x - 0.015, G3.y); c.lineTo(G3.x - 0.012, G3.y + 0.06); c.lineTo(G3.x + 0.012, G3.y + 0.06); c.lineTo(G3.x + 0.015, G3.y); c.closePath(); oFill(c, O.barW);
        c.beginPath(); c.moveTo(G3.x - 0.06, G3.y + 0.055); c.quadraticCurveTo(G3.x, G3.y + 0.13, G3.x + 0.06, G3.y + 0.055); c.closePath(); oFill(c, O.red);
        c.fillStyle = '#fff'; c.beginPath(); ell(c, G3.x - 0.02, G3.y + 0.08, 0.01, 0.01, 0); ell(c, G3.x + 0.025, G3.y + 0.075, 0.008, 0.008, 0); c.fill();
        break;
      }
      case 'puddle': {
        c.beginPath(); pr3(0, 0, d / 2); var X = G3.x, Y = G3.y; pv3(0.47, 0, 0, 0); pv3(0, 0, d / 2, 2);
        ellFromCov(c, X, Y, PA[0] * PA[0] + PA[2] * PA[2], PA[0] * PA[1] + PA[2] * PA[3], PA[1] * PA[1] + PA[3] * PA[3]); c.fillStyle = O.mud; c.fill();
        c.beginPath(); ellFromCov(c, X, Y + 0.005, (PA[0] * PA[0] + PA[2] * PA[2]) * 0.78, (PA[0] * PA[1] + PA[2] * PA[3]) * 0.78, (PA[1] * PA[1] + PA[3] * PA[3]) * 0.72); c.fillStyle = O.water; c.fill();
        c.lineWidth = 0.012; c.strokeStyle = O.waterD; c.stroke();
        c.save(); c.clip();
        c.fillStyle = O.waterL; c.globalAlpha = 0.85; c.beginPath(); pr3(-0.12, 0, d * 0.65); ell(c, G3.x, G3.y, 0.2, 0.018, 0); pr3(0.15, 0, d * 0.35); ell(c, G3.x, G3.y, 0.14, 0.014, 0); c.fill(); c.globalAlpha = 1;
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 0.012; c.beginPath(); pr3(0.18, 0, d * 0.7); ell(c, G3.x, G3.y, 0.05, 0.02, 0); c.stroke();
        c.restore();
        break;
      }
      case 'hog': {
        laneShadow(c, d, 0.3);
        pr3(0, 0.17, d * 0.5); var hx2 = G3.x, hy2 = G3.y;
        /* bodlinky (vějíř trojúhelníků) */
        c.beginPath(); for (i = 0; i < 15; i++) { var a = 0.25 + i * 0.19, rr = 0.2 + 0.05 * hash(i, seed); c.moveTo(hx2 + Math.cos(a) * 0.12, hy2 + Math.sin(a) * 0.1); c.lineTo(hx2 + Math.cos(a + 0.09) * rr * 1.25, hy2 + Math.sin(a + 0.09) * rr); c.lineTo(hx2 + Math.cos(a + 0.2) * 0.12, hy2 + Math.sin(a + 0.2) * 0.1); }
        c.closePath(); oFill(c, O.hogD);
        c.beginPath(); ell(c, hx2, hy2 - 0.01, 0.2, 0.15, 0); oFill(c, O.hog);
        c.fillStyle = O.hogL; c.beginPath(); for (i = 0; i < 9; i++) { var a2 = 0.5 + i * 0.27; ell(c, hx2 + Math.cos(a2) * 0.14, hy2 + Math.sin(a2) * 0.1, 0.02, 0.008, a2); } c.fill();
        /* čumáček k nám */
        c.beginPath(); ell(c, hx2, hy2 - 0.07, 0.12, 0.08, 0); oFill(c, O.hogF);
        c.beginPath(); ell(c, hx2, hy2 - 0.1, 0.035, 0.028, 0); c.fillStyle = O.nose; c.fill();
        c.beginPath(); ell(c, hx2 - 0.055, hy2 - 0.04, 0.016, 0.02, 0); ell(c, hx2 + 0.055, hy2 - 0.04, 0.016, 0.02, 0); c.fill();
        c.fillStyle = '#fff'; c.beginPath(); ell(c, hx2 - 0.05, hy2 - 0.032, 0.006, 0.006, 0); ell(c, hx2 + 0.06, hy2 - 0.032, 0.006, 0.006, 0); c.fill();
        c.fillStyle = O.pink; c.globalAlpha = 0.6; c.beginPath(); ell(c, hx2 - 0.08, hy2 - 0.08, 0.02, 0.012, 0); ell(c, hx2 + 0.08, hy2 - 0.08, 0.02, 0.012, 0); c.fill(); c.globalAlpha = 1;
        c.beginPath(); pr3(-0.08, 0.02, d * 0.3); ell(c, G3.x, G3.y, 0.035, 0.022, 0); pr3(0.08, 0.02, d * 0.3); ell(c, G3.x, G3.y, 0.035, 0.022, 0); oFill(c, O.hogD);
        break;
      }
      case 'pot': {
        laneShadow(c, d, 0.3);
        pr3(0, 0, d / 2); var bx = G3.x, by = G3.y; pr3(0, 0.36, d / 2); var tx = G3.x, ty = G3.y; var tq = 0.06 * (G3.shy || 0.3) + 0.03;
        c.beginPath(); c.moveTo(tx - 0.2, ty); c.lineTo(bx - 0.14, by); c.quadraticCurveTo(bx, by - 0.04, bx + 0.14, by); c.lineTo(tx + 0.2, ty); c.closePath(); oFill(c, O.pot);
        c.fillStyle = O.potD; c.beginPath(); c.moveTo(tx + 0.2, ty); c.lineTo(bx + 0.14, by); c.quadraticCurveTo(bx + 0.08, by - 0.03, bx + 0.06, by - 0.03); c.lineTo(tx + 0.1, ty); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(tx - 0.23, ty - 0.02); c.lineTo(tx + 0.23, ty - 0.02); c.lineTo(tx + 0.23, ty + 0.07); c.lineTo(tx - 0.23, ty + 0.07); c.closePath(); oFill(c, O.potL);
        c.beginPath(); ell(c, tx, ty + 0.07, 0.22, 0.03 + tq, 0); c.fillStyle = O.soil; c.fill();
        /* muškáty */
        c.beginPath(); for (i = 0; i < 7; i++) { var lx = (hash(i, seed) - 0.5) * 0.38, ly = 0.12 + hash(i, seed + 3) * 0.14; ell(c, tx + lx, ty + ly, 0.07, 0.05, 0); } oFill(c, O.leaf);
        c.fillStyle = O.leafD; c.beginPath(); for (i = 0; i < 5; i++) ell(c, tx + (hash(i, seed + 9) - 0.5) * 0.3, ty + 0.12 + hash(i, seed + 8) * 0.06, 0.03, 0.02, 0); c.fill();
        for (q = 0; q < 3; q++) {
          var fx = tx + (q - 1) * 0.13 + (hash(q, seed + 4) - 0.5) * 0.04, fy = ty + 0.3 + hash(q, seed + 5) * 0.12;
          c.beginPath(); for (i = 0; i < 6; i++) { var a3 = i * 1.047; ell(c, fx + Math.cos(a3) * 0.035, fy + Math.sin(a3) * 0.035, 0.03, 0.03, 0); } oFill(c, q === 1 ? O.pink : O.red);
          c.fillStyle = '#FBE7A8'; c.beginPath(); ell(c, fx, fy, 0.014, 0.014, 0); c.fill();
        }
        break;
      }
      case 'line': {
        laneShadow(c, d, 0.46);
        var zc2 = d / 2;
        for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); limb3(c, sd * 0.5, 0, zc2, sd * 0.5, 1.75, zc2, 0.035, 0.03); oFill(c, O.post); }
        pr3(-0.5, 1.6, zc2); var ax = G3.x, ay = G3.y; pr3(0.5, 1.6, zc2); var bx2 = G3.x, by2 = G3.y;
        c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx2) / 2, (ay + by2) / 2 - 0.16, bx2, by2); c.lineWidth = 0.03; c.strokeStyle = O.line; c.stroke(); c.lineWidth = 0.014; c.strokeStyle = O.rope; c.stroke();
        function sag(u) { return (1 - 4 * (u - 0.5) * (u - 0.5)) * 0.08; }
        /* prádlo: košile, ponožky, ručník — spodní okraj nad 0.6 m */
        var items = [[0.18, 0.3, 0.62, O.shirt, O.shirtD, 0], [0.5, 0.12, 0.72, O.sock, '#C99A1A', 1], [0.64, 0.12, 0.74, O.sock, '#C99A1A', 1], [0.84, 0.2, 0.64, O.towel, O.towelD, 2]];
        for (i = 0; i < items.length; i++) {
          var it = items[i], u0 = it[0] - it[1] / 2, u1 = it[0] + it[1] / 2;
          var p0x = ax + (bx2 - ax) * u0, p0y = ay + (by2 - ay) * u0 - sag(u0), p1x = ax + (bx2 - ax) * u1, p1y = ay + (by2 - ay) * u1 - sag(u1);
          pr3(0, it[2], zc2); var bot = G3.y + (p0y - ay) * 0.4;
          c.beginPath();
          if (it[5] === 0) { c.moveTo(p0x, p0y); c.lineTo(p1x, p1y); c.lineTo(p1x + 0.06, p1y - 0.12); c.lineTo(p1x - 0.03, p1y - 0.1); c.lineTo(p1x - 0.02, bot); c.lineTo(p0x + 0.02, bot); c.lineTo(p0x + 0.03, p0y - 0.1); c.lineTo(p0x - 0.06, p0y - 0.12); c.closePath(); }
          else if (it[5] === 1) { c.moveTo(p0x, p0y); c.lineTo(p1x, p1y); c.lineTo(p1x - 0.01, bot + 0.06); c.quadraticCurveTo(p1x + 0.02, bot - 0.02, p0x - 0.04, bot + 0.01); c.lineTo(p0x, p0y - 0.12); c.closePath(); }
          else { c.moveTo(p0x, p0y); c.lineTo(p1x, p1y); c.lineTo(p1x, bot); c.lineTo(p0x, bot); c.closePath(); }
          oFill(c, it[3]);
          c.strokeStyle = it[4]; c.lineWidth = 0.016; c.beginPath();
          if (it[5] === 2) { c.moveTo(p0x, bot + 0.06); c.lineTo(p1x, bot + 0.06); c.moveTo(p0x, bot + 0.1); c.lineTo(p1x, bot + 0.1); } else { c.moveTo((p0x + p1x) / 2, (p0y + p1y) / 2 - 0.02); c.lineTo((p0x + p1x) / 2, bot + 0.04); }
          c.stroke();
          c.fillStyle = '#E7DCCB'; c.beginPath(); ell(c, p0x + 0.02, p0y + 0.01, 0.012, 0.025, 0); ell(c, p1x - 0.02, p1y + 0.01, 0.012, 0.025, 0); c.fill();
        }
        break;
      }
      case 'branch': {
        laneShadow(c, d, 0.46);
        var zc3 = d / 2;
        c.beginPath(); limb3(c, -0.62, 0, zc3, -0.6, 1.8, zc3, 0.1, 0.08); oFill(c, O.bark);
        c.fillStyle = O.barkD; c.beginPath(); pr3(-0.62, 0.5, zc3 - 0.1); ell(c, G3.x, G3.y, 0.02, 0.08, 0); c.fill();
        pr3(-0.6, 1.0, zc3); var b0x = G3.x, b0y = G3.y; pr3(0.0, 0.86, zc3); var b1x = G3.x, b1y = G3.y; pr3(0.6, 0.82, zc3); var b2x = G3.x, b2y = G3.y;
        c.beginPath(); c.moveTo(b0x, b0y + 0.07); c.quadraticCurveTo(b1x, b1y + 0.05, b2x, b2y + 0.025); c.lineTo(b2x, b2y - 0.02); c.quadraticCurveTo(b1x, b1y - 0.07, b0x, b0y - 0.09); c.closePath(); oFill(c, O.bark);
        c.beginPath(); for (i = 0; i < 11; i++) { var u4 = 0.1 + i * 0.085, lx2 = b0x + (b2x - b0x) * u4, ly2 = b0y + (b2y - b0y) * u4 - 0.02 + (hash(i, seed) - 0.3) * 0.12; ell(c, lx2, ly2 + 0.05, 0.09, 0.07, 0); } oFill(c, O.leaf);
        c.fillStyle = O.leafL; c.beginPath(); for (i = 0; i < 8; i++) { var u5 = 0.12 + i * 0.11; ell(c, b0x + (b2x - b0x) * u5, b0y + (b2y - b0y) * u5 + 0.1, 0.04, 0.025, 0.3); } c.fill();
        for (i = 0; i < 4; i++) { var u6 = 0.2 + i * 0.22; c.beginPath(); ell(c, b0x + (b2x - b0x) * u6, b0y + (b2y - b0y) * u6 - 0.1 - hash(i, seed + 2) * 0.05, 0.04, 0.04, 0); oFill(c, O.apple); }
        c.beginPath(); pr3(-0.6, 1.75, zc3); ell(c, G3.x, G3.y, 0.3, 0.2, 0); oFill(c, O.leaf);
        break;
      }
      case 'bar': {
        laneShadow(c, d, 0.46);
        var zc4 = d / 2;
        for (var s4 = -1; s4 <= 1; s4 += 2) { c.beginPath(); limb3(c, s4 * 0.47, 0, zc4, s4 * 0.47, 0.82, zc4, 0.035, 0.032); oFill(c, O.post); c.fillStyle = O.postD; c.beginPath(); pr3(s4 * 0.47, 0.82, zc4); ell(c, G3.x, G3.y, 0.034, 0.016, 0); c.fill(); }
        pr3(-0.5, 0.57, zc4); var lx0 = G3.x, ly0 = G3.y; pr3(0.5, 0.57, zc4); var lx1 = G3.x, ly1 = G3.y; var hh = 0.17;
        c.beginPath(); c.moveTo(lx0, ly0); c.lineTo(lx1, ly1); c.lineTo(lx1, ly1 + hh); c.lineTo(lx0, ly0 + hh); c.closePath(); oFill(c, O.barW);
        c.save(); c.clip(); c.fillStyle = O.bar; c.beginPath();
        for (i = -2; i < 8; i++) { var x0 = lx0 + i * 0.17; c.moveTo(x0, ly0); c.lineTo(x0 + 0.085, ly0); c.lineTo(x0 + 0.085 + 0.08, ly0 + hh); c.lineTo(x0 + 0.08, ly0 + hh); c.closePath(); }
        c.fill(); c.restore();
        c.beginPath(); c.moveTo(lx0, ly0); c.lineTo(lx1, ly1); c.lineTo(lx1, ly1 + hh); c.lineTo(lx0, ly0 + hh); c.closePath(); c.lineWidth = OLW; c.strokeStyle = O.line; c.stroke();
        break;
      }
      case 'barrow': {
        laneShadow(c, d, 0.42);
        /* kolečko vpředu (dál), vana, rukojeti k nám */
        pr3(0, 0.2, d - 0.15); c.beginPath(); ell(c, G3.x, G3.y, 0.05, 0.2, 0); oFill(c, O.tyre);
        c.beginPath(); limb3(c, -0.22, 0.05, 0.4, -0.22, 0.4, 0.45, 0.025, 0.025); limb3(c, 0.22, 0.05, 0.4, 0.22, 0.4, 0.45, 0.025, 0.025); oFill(c, O.metalD);
        /* vana: lichoběžník */
        var T = [-0.4, 0.82, 0.15, 0.4, 0.82, 0.15, 0.36, 0.82, d - 0.1, -0.36, 0.82, d - 0.1];
        c.beginPath(); poly3(c, [-0.4, 0.82, 0.15, 0.4, 0.82, 0.15, 0.26, 0.4, 0.3, -0.26, 0.4, 0.3]); oFill(c, O.green);
        c.beginPath(); poly3(c, T); oFill(c, O.greenD);
        c.beginPath(); poly3(c, [-0.33, 0.84, 0.2, 0.33, 0.84, 0.2, 0.31, 0.84, d - 0.15, -0.31, 0.84, d - 0.15]); c.fillStyle = O.soil; c.fill();
        /* dýně */
        for (i = 0; i < 3; i++) { pr3(-0.17 + i * 0.17, 0.88, 0.45 + (i % 2) * 0.25); c.beginPath(); ell(c, G3.x, G3.y + 0.05, 0.12, 0.09, 0); oFill(c, O.pump); c.strokeStyle = '#C56A22'; c.lineWidth = 0.014; c.beginPath(); c.moveTo(G3.x, G3.y - 0.03); c.lineTo(G3.x, G3.y + 0.13); c.stroke(); c.fillStyle = O.leafD; c.beginPath(); ell(c, G3.x, G3.y + 0.15, 0.02, 0.03, 0); c.fill(); }
        c.fillStyle = O.greenL; c.beginPath(); pr3(-0.3, 0.66, 0.2); ell(c, G3.x, G3.y, 0.04, 0.12, 0.3); c.fill();
        /* rukojeti */
        c.beginPath(); limb3(c, -0.3, 0.75, 0.2, -0.38, 0.62, -0.25, 0.028, 0.03); limb3(c, 0.3, 0.75, 0.2, 0.38, 0.62, -0.25, 0.028, 0.03); oFill(c, O.post);
        c.beginPath(); pr3(-0.38, 0.62, -0.25); ell(c, G3.x, G3.y, 0.04, 0.035, 0); pr3(0.38, 0.62, -0.25); ell(c, G3.x, G3.y, 0.04, 0.035, 0); oFill(c, O.tyre);
        break;
      }
      case 'bin': {
        laneShadow(c, d, 0.36);
        c.beginPath(); pr3(-0.22, 0.07, 0.05); ell(c, G3.x, G3.y, 0.06, 0.07, 0); pr3(0.22, 0.07, 0.05); ell(c, G3.x, G3.y, 0.06, 0.07, 0); oFill(c, O.tyre);
        box3(c, 0, 0.05, d / 2, 0.62, 0.95, 0.6, O.greenD, O.green, O.greenD, O.line, OLW);
        c.strokeStyle = O.greenD; c.lineWidth = 0.02; c.beginPath(); for (i = 0; i < 3; i++) { pr3(-0.18 + i * 0.18, 0.2, d / 2 - 0.3); c.moveTo(G3.x, G3.y); pr3(-0.18 + i * 0.18, 0.8, d / 2 - 0.3); c.lineTo(G3.x, G3.y); } c.stroke();
        box3(c, 0, 1.0, d / 2 + 0.02, 0.68, 0.08, 0.66, O.greenL, O.greenD, O.greenD, O.line, OLW);
        c.beginPath(); pr3(-0.1, 1.08, d / 2 - 0.3); var hx3 = G3.x, hy3 = G3.y; pr3(0.1, 1.08, d / 2 - 0.3); c.moveTo(hx3, hy3); c.lineTo(G3.x, G3.y); c.lineWidth = 0.05; c.strokeStyle = O.line; c.stroke(); c.lineWidth = 0.025; c.strokeStyle = O.metal; c.stroke();
        /* kočičí tlapky? — nálepka s kytkou */
        pr3(0, 0.55, d / 2 - 0.3); c.fillStyle = '#FBF7F0'; c.beginPath(); ell(c, G3.x, G3.y, 0.09, 0.09, 0); c.fill(); c.fillStyle = O.pink; c.beginPath(); for (i = 0; i < 5; i++) { var a4 = i * 1.2566; ell(c, G3.x + Math.cos(a4) * 0.035, G3.y + Math.sin(a4) * 0.035, 0.028, 0.028, 0); } c.fill(); c.fillStyle = '#F2C744'; c.beginPath(); ell(c, G3.x, G3.y, 0.02, 0.02, 0); c.fill();
        break;
      }
      case 'gnomes': {
        laneShadow(c, d, 0.44);
        c.beginPath(); pr3(0, 0.02, d / 2); var gx = G3.x, gy = G3.y; pv3(0.48, 0, 0, 0); pv3(0, 0, d / 2, 2); ellFromCov(c, gx, gy, PA[0] * PA[0] + PA[2] * PA[2] + 0.002, PA[0] * PA[1] + PA[2] * PA[3], PA[1] * PA[1] + PA[3] * PA[3] + 0.004); oFill(c, O.grass);
        var G = [[-0.22, 0.5, 0.95, O.gnomeC], [0.22, 0.45, 0.85, O.gnomeC2], [0.0, 0.2, 1.0, O.gnomeC]];
        for (i = 0; i < 3; i++) {
          var g = G[i]; pr3(g[0], 0.05, g[1]); var X2 = G3.x, Y2 = G3.y, s = g[2];
          c.beginPath(); c.moveTo(X2 - 0.13 * s, Y2); c.quadraticCurveTo(X2 - 0.15 * s, Y2 + 0.35 * s, X2, Y2 + 0.38 * s); c.quadraticCurveTo(X2 + 0.15 * s, Y2 + 0.35 * s, X2 + 0.13 * s, Y2); c.closePath(); oFill(c, g[3]);
          c.beginPath(); ell(c, X2, Y2 + 0.43 * s, 0.09 * s, 0.08 * s, 0); oFill(c, O.skin);
          c.beginPath(); c.moveTo(X2 - 0.1 * s, Y2 + 0.42 * s); c.quadraticCurveTo(X2, Y2 + 0.12 * s, X2 + 0.1 * s, Y2 + 0.42 * s); c.quadraticCurveTo(X2, Y2 + 0.36 * s, X2 - 0.1 * s, Y2 + 0.42 * s); c.closePath(); oFill(c, O.gnomeB);
          c.beginPath(); c.moveTo(X2 - 0.11 * s, Y2 + 0.48 * s); c.quadraticCurveTo(X2 - 0.02 * s, Y2 + 0.62 * s, X2 + 0.05 * s, Y2 + 0.86 * s); c.quadraticCurveTo(X2 + 0.08 * s, Y2 + 0.62 * s, X2 + 0.11 * s, Y2 + 0.48 * s); c.closePath(); oFill(c, O.gnome);
          c.fillStyle = O.nose; c.beginPath(); ell(c, X2 - 0.035 * s, Y2 + 0.45 * s, 0.012, 0.012, 0); ell(c, X2 + 0.035 * s, Y2 + 0.45 * s, 0.012, 0.012, 0); c.fill();
          c.fillStyle = '#E79A86'; c.beginPath(); ell(c, X2, Y2 + 0.41 * s, 0.025 * s, 0.02 * s, 0); c.fill();
        }
        break;
      }
      case 'bike': {
        laneShadow(c, d, 0.5);
        var zc5 = d / 2;
        function wheel(x) { pr3(x, 0.3, zc5); var X = G3.x, Y = G3.y; pv3(0, 0.3, 0, 0); pv3(0, 0, 0.3, 2); var m11 = PA[0] * PA[0] + PA[2] * PA[2] + 1e-5, m12 = PA[0] * PA[1] + PA[2] * PA[3], m22 = PA[1] * PA[1] + PA[3] * PA[3];
          /* kolo stojí napříč pruhem → v pohledu zezadu je to úzká elipsa; přidáme šířku pláště */
          c.beginPath(); ellFromCov(c, X, Y, m11 + 0.0016, m12, m22 + 0.0016); c.lineWidth = 0.06; c.strokeStyle = O.line; c.stroke(); c.lineWidth = 0.04; c.strokeStyle = O.tyre; c.stroke(); }
        /* kolo je zaparkované napříč pruhem: kola v x = ±0.38 */
        wheel(-0.36);
        c.lineWidth = 0.05; c.strokeStyle = O.line; c.beginPath();
        var F = [[-0.36, 0.3], [-0.05, 0.32], [0.18, 0.72], [-0.12, 0.7], [-0.05, 0.32], [0.36, 0.3], [0.2, 0.75], [0.16, 0.86]];
        for (i = 0; i < F.length; i++) { pr3(F[i][0], F[i][1], zc5); if (i === 0) c.moveTo(G3.x, G3.y); else c.lineTo(G3.x, G3.y); }
        c.stroke(); c.lineWidth = 0.03; c.strokeStyle = O.bike; c.stroke();
        pr3(-0.12, 0.74, zc5); c.beginPath(); ell(c, G3.x, G3.y, 0.08, 0.03, 0); oFill(c, '#5A3F33');
        pr3(0.16, 0.86, zc5); c.beginPath(); c.moveTo(G3.x - 0.08, G3.y); c.lineTo(G3.x + 0.08, G3.y); c.lineWidth = 0.05; c.strokeStyle = O.line; c.stroke(); c.lineWidth = 0.028; c.strokeStyle = O.metalD; c.stroke();
        wheel(0.36);
        /* košík s květinami vpředu */
        pr3(0.38, 0.8, zc5); var kx = G3.x, ky = G3.y;
        c.beginPath(); c.moveTo(kx - 0.12, ky + 0.12); c.lineTo(kx + 0.12, ky + 0.12); c.lineTo(kx + 0.09, ky - 0.06); c.lineTo(kx - 0.09, ky - 0.06); c.closePath(); oFill(c, O.basket);
        c.strokeStyle = O.basketD; c.lineWidth = 0.012; c.beginPath(); c.moveTo(kx - 0.1, ky + 0.05); c.lineTo(kx + 0.1, ky + 0.05); c.moveTo(kx - 0.095, ky - 0.0); c.lineTo(kx + 0.095, ky); c.stroke();
        c.beginPath(); for (i = 0; i < 4; i++) ell(c, kx - 0.08 + i * 0.055, ky + 0.16 + (i % 2) * 0.03, 0.035, 0.035, 0); oFill(c, i % 2 ? O.pink : '#F2C744');
        c.fillStyle = O.leaf; c.beginPath(); ell(c, kx - 0.1, ky + 0.13, 0.03, 0.015, 0.5); ell(c, kx + 0.1, ky + 0.13, 0.03, 0.015, -0.5); c.fill();
        break;
      }
    }
  }
  /* sbírací předměty (čelem ke kameře): r = poloměr v m, fáze otočení 0..1 */
  var ITC = { ball: '#D4E157', ballD: '#AFC03A', ballL: '#F0F7A8', seam: '#FFFFFF', gold: '#F2C744', goldD: '#C99A1A', goldL: '#FFF3B0', sq: '#F07AA0', sqD: '#C9507A', sqL: '#FFC2D6', bone: '#FFF7EA', boneD: '#E4D6C0' };
  var ITEMS = { ball: 0.13, gold: 0.17, sq: 0.17, bone: 0.3, mag: 0.27, shield: 0.27, x2: 0.27, zoom: 0.27 };
  function drawItem(c, k, ph) {
    var C = ITC, L = OCOL.line, i;
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (k === 'ball' || k === 'gold' || k === 'sq') {
      var r = ITEMS[k], col = C[k], colD = C[k + 'D'], colL = C[k + 'L'];
      c.beginPath(); ell(c, 0, 0, r, r, 0); c.lineWidth = 0.026; c.strokeStyle = L; c.stroke(); c.fillStyle = col; c.fill();
      c.save(); c.clip();
      c.fillStyle = colD; c.beginPath(); ell(c, r * 0.3, -r * 0.35, r * 0.85, r * 0.75, 0); c.fill();
      c.fillStyle = col; c.beginPath(); ell(c, -r * 0.1, r * 0.05, r * 0.85, r * 0.8, 0); c.fill();
      if (k === 'ball') {   /* šev tenisáku, otáčí se */
        var a = ph * 6.2832; c.strokeStyle = C.seam; c.lineWidth = r * 0.13; c.beginPath();
        for (i = 0; i <= 16; i++) { var t = i / 16 * 6.2832, x = Math.sin(t) * r * 0.95, y = Math.cos(t + a) * Math.sin(t * 2) * r * 0.45 + Math.cos(a) * r * 0.2 * Math.cos(t); if (i) c.lineTo(x, y); else c.moveTo(x, y); }
        c.stroke();
      } else if (k === 'gold') {
        c.strokeStyle = C.goldD; c.lineWidth = r * 0.1; c.beginPath(); c.moveTo(-r, -r * 0.2); c.quadraticCurveTo(0, r * 0.4, r, -r * 0.2); c.stroke();
      } else {
        c.fillStyle = colL; for (i = 0; i < 6; i++) { c.beginPath(); ell(c, Math.cos(i * 1.05 + ph * 6) * r * 0.55, Math.sin(i * 1.05 + ph * 6) * r * 0.55, r * 0.14, r * 0.14, 0); c.fill(); }
      }
      c.fillStyle = 'rgba(255,255,255,0.75)'; c.beginPath(); ell(c, -r * 0.38, r * 0.4, r * 0.22, r * 0.14, -0.6); c.fill();
      c.restore();
      if (k === 'gold') { c.fillStyle = '#FFFFFF'; c.beginPath(); star(c, r * 0.75, r * 0.75, r * 0.32, r * 0.08); star(c, -r * 0.9, -r * 0.4, r * 0.2, r * 0.05); c.fill(); }
      if (k === 'sq') { c.fillStyle = L; c.beginPath(); ell(c, -r * 0.3, r * 0.05, r * 0.08, r * 0.1, 0); ell(c, r * 0.3, r * 0.05, r * 0.08, r * 0.1, 0); c.fill(); c.beginPath(); c.arc(0, -r * 0.1, r * 0.25, 3.5, 5.9); c.lineWidth = r * 0.08; c.strokeStyle = L; c.stroke(); }
      return;
    }
    if (k === 'bone') {
      c.save(); c.rotate(0.35 + Math.sin(ph * 6.2832) * 0.15);
      c.beginPath(); boneP(c, 0); c.lineWidth = 0.028; c.strokeStyle = L; c.stroke(); c.fillStyle = C.bone; c.fill();
      c.fillStyle = C.boneD; c.beginPath(); c.moveTo(-0.17, -0.025); c.lineTo(0.17, -0.025); c.lineTo(0.17, -0.045); c.lineTo(-0.17, -0.045); c.fill();
      c.restore(); return;
    }
    /* vylepšení: bublina s ikonou */
    var R0 = 0.27, bg = { mag: '#E25A5A', shield: '#E8B23A', x2: '#4E8F6B', zoom: '#3F78B8' }[k];
    c.beginPath(); ell(c, 0, 0, R0, R0, 0); c.lineWidth = 0.03; c.strokeStyle = L; c.stroke(); c.fillStyle = '#FFFFFF'; c.fill();
    c.beginPath(); ell(c, 0, 0, R0 * 0.82, R0 * 0.82, 0); c.fillStyle = bg; c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); ell(c, -R0 * 0.3, R0 * 0.38, R0 * 0.32, R0 * 0.16, -0.5); c.fill();
    c.lineWidth = 0.022; c.strokeStyle = L;
    if (k === 'mag') {
      c.beginPath(); c.arc(0, 0.02, 0.12, 3.1416, 0, true); c.lineWidth = 0.075; c.strokeStyle = L; c.stroke(); c.lineWidth = 0.05; c.strokeStyle = '#FFFFFF'; c.stroke();
      c.fillStyle = '#B8C2C8'; c.fillRect(-0.145, 0.0, 0.05, 0.08); c.fillRect(0.095, 0.0, 0.05, 0.08);
    } else if (k === 'shield') {
      c.beginPath(); c.moveTo(-0.15, 0.08); c.quadraticCurveTo(0, 0.02, 0.15, 0.08); c.lineTo(0.02, -0.14); c.quadraticCurveTo(0, -0.16, -0.02, -0.14); c.closePath(); c.stroke(); c.fillStyle = '#FFF3B0'; c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); star(c, 0.1, 0.12, 0.06, 0.018); c.fill();
    } else if (k === 'x2') {
      c.fillStyle = '#FFFFFF'; c.font = '700 0.2px Inter,system-ui,sans-serif'; c.save(); c.scale(1, -1); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 0.03; c.strokeText('2×', 0, 0.01); c.fillText('2×', 0, 0.01); c.restore();
    } else {
      c.beginPath(); c.moveTo(0.04, 0.17); c.lineTo(-0.09, -0.01); c.lineTo(0.0, -0.01); c.lineTo(-0.05, -0.17); c.lineTo(0.1, 0.03); c.lineTo(0.01, 0.03); c.closePath(); c.stroke(); c.fillStyle = '#FFE27A'; c.fill();
    }
  }
  function boneP(c, g) {
    c.moveTo(-0.17, 0.03 + g); c.lineTo(0.17, 0.03 + g); c.arc(0.2, 0.05, 0.05 + g, 3.6, 1.2 + 6.2832 - 6.2832, false);
    c.arc(0.22, -0.04, 0.05 + g, 1.2, -2.0 + 6.2832 - 6.2832, true);
    c.lineTo(-0.17, -0.03 - g);
    c.arc(-0.22, -0.04, 0.05 + g, -1.2, 2.0, true);
    c.arc(-0.2, 0.05, 0.05 + g, -2.0 - 3.6 + 6.2832, 0.0 - 0.2, true);
    c.closePath();
  }
  function star(c, x, y, R, r) { for (var i = 0; i < 8; i++) { var a = i * 0.7854, q = i % 2 ? r : R; if (i) c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); else c.moveTo(x + q, y); } c.closePath(); }

  /* ======================================================================
     9) KULISY — billboardy po stranách cesty (3 úseky: zahrádky, náves, sad), obloha, zem
     ====================================================================== */
  var SC = {
    leaf: '#5E9A44', leafD: '#3F7530', leafL: '#86BE5A', leafLL: '#A9D477', trunk: '#7A5838', trunkD: '#5A3F26',
    picket: '#FBF7F0', picketS: '#DCD0C2', rose: '#E04A5A', roseL: '#F59AAA', sun: '#F2C744', sunD: '#C9862A', hive: '#E8B23A', hiveD: '#B88616',
    wall: ['#F6E7C8', '#E9C9A8', '#CFE0E8', '#F2D0D8', '#FBF7F0'], wallS: '#D8C4A4', roof: '#C8553E', roofD: '#9E3E2C', roofL: '#E07A5E', win: '#7FA8C8', winF: '#FBF7F0', door: '#8A5A3A',
    lamp: '#3E4A52', lampL: '#FFE7A8', hay: '#E8C35E', hayD: '#C79A3A', hayL: '#F6DC8A', apple: '#D8403A', pear: '#C9C24A', wood: '#A9784C', woodD: '#7C5434', bench: '#B07A50',
    stone: '#B8B2A8', stoneD: '#8E877C', water: '#8FC3DA', fl: ['#F28BA8', '#FFFFFF', '#F2C744', '#A889E0', '#E0503A']
  };
  /* druh billboardu: [boční vzdálenost od středu cesty (m), výška (m), šířka (m)] */
  var BB = {
    hedge: [2.15, 0.9, 1.3], rose: [2.05, 0.9, 0.8], sunfl: [2.05, 1.7, 0.7], picket: [2.6, 0.95, 1.8], hive: [2.5, 0.9, 0.7], shed: [3.9, 2.6, 2.4], appleT: [3.4, 3.6, 2.8],
    house: [5.0, 5.0, 4.6], lamp: [1.95, 2.6, 0.5], linden: [3.6, 4.4, 3.2], bench: [2.25, 0.9, 1.3], well: [3.0, 1.9, 1.4],
    pearT: [3.2, 3.4, 2.4], hay: [3.6, 1.6, 2.0], wild: [2.0, 0.55, 0.9], post: [2.05, 1.0, 0.3], mill: [9.0, 7.0, 4.0],
    catFence: [2.6, 1.4, 1.8], laundry: [3.2, 1.9, 2.0], hens: [2.5, 0.6, 1.2], mailbox: [1.95, 1.25, 0.4], pond: [4.2, 0.5, 3.4]
  };
  var THEMES = [
    { name: 'Zahrádky', near: ['hedge', 'rose', 'sunfl', 'catFence', 'hive', 'picket', 'mailbox'], far: ['appleT', 'shed', 'laundry', 'house', 'hens'] },
    { name: 'Náves', near: ['lamp', 'bench', 'mailbox', 'catFence', 'rose'], far: ['house', 'pond', 'linden', 'well', 'laundry'] },
    { name: 'Sad', near: ['wild', 'post', 'hens', 'hedge', 'hive'], far: ['appleT', 'pearT', 'hay', 'pond', 'mill'] }
  ];
  var THEME_LEN = 420;
  function themeAt(z) { return Math.floor(Math.max(0, z) / THEME_LEN) % 3; }
  function drawBill(c, k, seed) {
    var S = SC, L = OCOL.line, i, q, X, Y, B = BB[k];
    c.lineJoin = 'round'; c.lineCap = 'round';
    function blobs(x, y, w, h, n, col, sd) { c.beginPath(); for (var j = 0; j < n; j++) { var a = j / n * 6.2832, r = 0.55 + 0.25 * hash(j, sd); ell(c, x + Math.cos(a) * w * 0.5 * r, y + Math.sin(a) * h * 0.45 * r, w * 0.32, h * 0.3, 0); } ell(c, x, y, w * 0.45, h * 0.42, 0); oFill(c, col); }
    function shade(x, y, w, h, n, col, sd) { c.fillStyle = col; c.beginPath(); for (var j = 0; j < n; j++) ell(c, x + (hash(j, sd) - 0.5) * w * 0.8, y + (hash(j, sd + 1) - 0.5) * h * 0.7, w * 0.12, h * 0.08, 0); c.fill(); }
    function shadowE(w) { c.fillStyle = 'rgba(43,30,34,0.18)'; c.beginPath(); pr3(0, 0, 0.3); ell(c, G3.x, G3.y, w * 0.55, w * 0.18, 0); c.fill(); }
    function tree(h, w, fruit) {
      shadowE(w);
      c.beginPath(); limb3(c, 0, 0, 0.3, 0, h * 0.5, 0.3, 0.16, 0.12); oFill(c, S.trunk);
      pr3(0, h * 0.62, 0.3); X = G3.x; Y = G3.y;
      blobs(X, Y, w, h * 0.62, 7, S.leaf, seed);
      c.fillStyle = S.leafL; c.beginPath(); for (q = 0; q < 6; q++) ell(c, X - w * 0.2 + (hash(q, seed + 3) - 0.5) * w * 0.4, Y + h * 0.08 + hash(q, seed + 4) * h * 0.15, w * 0.12, h * 0.05, -0.3); c.fill();
      shade(X, Y - h * 0.08, w, h * 0.5, 6, S.leafD, seed + 7);
      if (fruit) { for (q = 0; q < 9; q++) { c.beginPath(); ell(c, X + (hash(q, seed + 11) - 0.5) * w * 0.75, Y + (hash(q, seed + 12) - 0.5) * h * 0.4, 0.1, 0.1, 0); oFill(c, fruit); } }
    }
    switch (k) {
      case 'hedge': shadowE(B[2]); pr3(0, 0.45, 0.3); blobs(G3.x, G3.y, B[2], 0.95, 8, S.leaf, seed); shade(G3.x, G3.y - 0.1, B[2], 0.6, 7, S.leafD, seed); c.fillStyle = S.leafL; c.beginPath(); ell(c, G3.x - 0.2, G3.y + 0.25, 0.3, 0.08, -0.2); c.fill(); break;
      case 'rose': shadowE(0.8); pr3(0, 0.42, 0.3); X = G3.x; Y = G3.y; blobs(X, Y, 0.85, 0.85, 7, S.leafD, seed); for (q = 0; q < 7; q++) { c.beginPath(); ell(c, X + (hash(q, seed) - 0.5) * 0.6, Y + (hash(q, seed + 1) - 0.4) * 0.55, 0.075, 0.07, 0); oFill(c, q % 3 ? S.rose : S.roseL); } break;
      case 'sunfl':
        for (q = 0; q < 3; q++) {
          var sx = (q - 1) * 0.25, h2 = 1.3 + q % 2 * 0.3; c.beginPath(); limb3(c, sx, 0, 0.3, sx, h2, 0.3, 0.025, 0.02); oFill(c, S.leafD);
          pr3(sx, h2, 0.3); X = G3.x; Y = G3.y; c.fillStyle = S.leaf; c.beginPath(); ell(c, X - 0.12, Y - 0.4, 0.12, 0.05, 0.5); ell(c, X + 0.1, Y - 0.6, 0.1, 0.045, -0.5); c.fill();
          c.beginPath(); for (i = 0; i < 12; i++) { var a = i * 0.5236; ell(c, X + Math.cos(a) * 0.15, Y + Math.sin(a) * 0.15, 0.08, 0.04, a); } oFill(c, S.sun);
          c.beginPath(); ell(c, X, Y, 0.09, 0.09, 0); oFill(c, S.sunD);
        }
        break;
      case 'picket': {        /* plaňkový plot kolmo k cestě (hranice zahrádky), branka */
        var x0 = -0.9, x1 = 0.9; c.beginPath(); pr3(x0, 0.35, 0.3); c.moveTo(G3.x, G3.y); pr3(x1, 0.35, 0.3); c.lineTo(G3.x, G3.y); pr3(x0, 0.75, 0.3); c.moveTo(G3.x, G3.y); pr3(x1, 0.75, 0.3); c.lineTo(G3.x, G3.y); c.lineWidth = 0.08; c.strokeStyle = L; c.stroke(); c.lineWidth = 0.05; c.strokeStyle = S.picketS; c.stroke();
        for (i = 0; i < 9; i++) { var px = x0 + i * 0.225; pr3(px, 0, 0.3); X = G3.x; Y = G3.y; c.beginPath(); c.moveTo(X - 0.06, Y); c.lineTo(X - 0.06, Y + 0.85); c.lineTo(X, Y + 0.95); c.lineTo(X + 0.06, Y + 0.85); c.lineTo(X + 0.06, Y); c.closePath(); oFill(c, S.picket); }
        break;
      }
      case 'hive': shadowE(0.7); for (q = 0; q < 3; q++) { pr3(0, 0.15 + q * 0.22, 0.3); c.beginPath(); ell(c, G3.x, G3.y, 0.34 - q * 0.05, 0.13, 0); oFill(c, q === 2 ? S.hiveD : S.hive); } pr3(0, 0.15, 0.3); c.fillStyle = L; c.beginPath(); ell(c, G3.x, G3.y - 0.04, 0.05, 0.035, 0); c.fill(); pr3(0, 0.7, 0.3); c.beginPath(); ell(c, G3.x, G3.y, 0.12, 0.1, 0); oFill(c, S.hiveD); break;
      case 'shed': {
        shadowE(2.4);
        box3(c, 0, 0, 1.0, 2.2, 1.7, 1.6, S.woodD, S.wood, S.woodD, L, OLW * 2);
        pr3(-1.25, 1.7, 0.2); var r0x = G3.x, r0y = G3.y; pr3(1.25, 1.7, 0.2); var r1x = G3.x, r1y = G3.y; pr3(0, 2.6, 0.2);
        c.beginPath(); c.moveTo(r0x, r0y); c.lineTo(G3.x, G3.y); c.lineTo(r1x, r1y); c.closePath(); oFill(c, S.roof);
        pr3(-0.3, 0, 0.2); X = G3.x; Y = G3.y; c.beginPath(); c.rect(X, Y, 0.6, 1.2); oFill(c, S.door);
        pr3(0.55, 0.9, 0.2); c.beginPath(); c.rect(G3.x - 0.2, G3.y, 0.4, 0.35); oFill(c, S.win); break;
      }
      case 'appleT': tree(3.4, 2.6, S.apple); break;
      case 'pearT': tree(3.2, 2.2, S.pear); break;
      case 'linden': tree(4.4, 3.2, null); break;
      case 'house': {
        var wc = S.wall[Math.floor(hash(1, seed) * S.wall.length)], hw = 2.1, hh = 3.0, dd = 3.0;
        shadowE(4.4);
        box3(c, 0, 0, dd / 2, hw * 2, hh, dd, wc, wc, S.wallS, L, OLW * 2);
        /* štít s červenou střechou (střecha jde do hloubky) */
        pr3(-hw - 0.15, hh, 0); var ax = G3.x, ay = G3.y; pr3(hw + 0.15, hh, 0); var bx = G3.x, by = G3.y; pr3(0, hh + 1.9, 0); var tx = G3.x, ty = G3.y;
        pr3(0, hh + 1.9, dd); var t2x = G3.x, t2y = G3.y; pr3(G3.sy > 0 ? -hw - 0.15 : hw + 0.15, hh, dd); var cx = G3.x, cy = G3.y;
        c.beginPath(); c.moveTo(G3.sy > 0 ? ax : bx, G3.sy > 0 ? ay : by); c.lineTo(tx, ty); c.lineTo(t2x, t2y); c.lineTo(cx, cy); c.closePath(); oFill(c, S.roofD);
        c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(bx, by); c.closePath(); oFill(c, wc);
        c.strokeStyle = S.roof; c.lineWidth = 0.22; c.beginPath(); c.moveTo(ax, ay); c.lineTo(tx, ty); c.lineTo(bx, by); c.stroke();
        c.strokeStyle = L; c.lineWidth = OLW * 2; c.stroke();
        /* okna, dveře, kytky v truhlíku */
        for (q = 0; q < 2; q++) { pr3(-1.3 + q * 2.0, 1.3, 0); X = G3.x; Y = G3.y; c.beginPath(); c.rect(X - 0.35, Y, 0.7, 0.85); oFill(c, S.win); c.strokeStyle = S.winF; c.lineWidth = 0.08; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 0.85); c.moveTo(X - 0.35, Y + 0.45); c.lineTo(X + 0.35, Y + 0.45); c.stroke(); c.beginPath(); c.rect(X - 0.42, Y - 0.18, 0.84, 0.18); oFill(c, S.wood); for (i = 0; i < 4; i++) { c.fillStyle = S.fl[(i + q) % 5]; c.beginPath(); ell(c, X - 0.3 + i * 0.2, Y + 0.05, 0.08, 0.08, 0); c.fill(); } }
        pr3(0.15, 0, 0); X = G3.x; Y = G3.y; c.beginPath(); c.rect(X - 0.4, Y, 0.8, 1.9); oFill(c, S.door);
        pr3(0, hh + 0.75, 0); c.beginPath(); ell(c, G3.x, G3.y, 0.3, 0.3, 0); oFill(c, S.win);
        break;
      }
      case 'lamp': pr3(0, 0, 0.3); X = G3.x; Y = G3.y; c.beginPath(); limb2(c, X, Y, X, Y + 2.3, 0.07, 0.045); oFill(c, S.lamp); c.beginPath(); c.moveTo(X - 0.18, Y + 2.3); c.lineTo(X + 0.18, Y + 2.3); c.lineTo(X + 0.12, Y + 2.55); c.lineTo(X - 0.12, Y + 2.55); c.closePath(); oFill(c, S.lampL); c.beginPath(); c.moveTo(X - 0.22, Y + 2.55); c.lineTo(X, Y + 2.72); c.lineTo(X + 0.22, Y + 2.55); c.closePath(); oFill(c, S.lamp); break;
      case 'bench': shadowE(1.3); box3(c, 0, 0.42, 0.3, 1.3, 0.08, 0.4, S.bench, S.woodD, S.woodD, L, OLW * 2); box3(c, 0, 0.6, 0.48, 1.3, 0.3, 0.06, S.bench, S.bench, S.woodD, L, OLW * 2); for (q = -1; q <= 1; q += 2) box3(c, q * 0.55, 0, 0.3, 0.06, 0.42, 0.35, S.lamp, S.lamp, S.lamp, L, OLW); break;
      case 'well': shadowE(1.4); cyl3(c, 0, 0, 0.6, 0, 0.75, 0.6, 0.6, S.stone, S.stoneD, L, OLW * 2); for (q = -1; q <= 1; q += 2) { c.beginPath(); limb3(c, q * 0.55, 0.7, 0.6, q * 0.55, 1.6, 0.6, 0.05, 0.05); oFill(c, S.woodD); } pr3(-0.75, 1.55, 0.6); X = G3.x; Y = G3.y; pr3(0.75, 1.55, 0.6); c.beginPath(); c.moveTo(X, Y); c.lineTo((X + G3.x) / 2, Y + 0.45); c.lineTo(G3.x, G3.y); c.closePath(); oFill(c, S.roof); break;
      case 'hay': shadowE(2.0); pr3(0, 0.0, 0.5); X = G3.x; Y = G3.y; c.beginPath(); c.moveTo(X - 1.0, Y); c.quadraticCurveTo(X - 0.95, Y + 1.5, X, Y + 1.6); c.quadraticCurveTo(X + 0.95, Y + 1.5, X + 1.0, Y); c.closePath(); oFill(c, S.hay); c.strokeStyle = S.hayD; c.lineWidth = 0.04; c.beginPath(); for (q = 0; q < 7; q++) { var hx2 = X - 0.7 + q * 0.23; c.moveTo(hx2, Y + 0.1); c.lineTo(hx2 + 0.1, Y + 0.3 + hash(q, seed) * 0.8); } c.stroke(); c.fillStyle = S.hayL; c.beginPath(); ell(c, X - 0.3, Y + 1.1, 0.3, 0.12, -0.4); c.fill(); break;
      case 'wild': for (q = 0; q < 9; q++) { pr3((hash(q, seed) - 0.5) * 0.8, 0, 0.3); X = G3.x; Y = G3.y; var h3 = 0.25 + hash(q, seed + 1) * 0.3; c.strokeStyle = S.leafD; c.lineWidth = 0.025; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + 0.04, Y + h3); c.stroke(); c.fillStyle = S.fl[q % 5]; c.beginPath(); ell(c, X + 0.04, Y + h3, 0.06, 0.06, 0); c.fill(); } c.fillStyle = S.leaf; c.beginPath(); pr3(0, 0.05, 0.3); ell(c, G3.x, G3.y, 0.5, 0.1, 0); c.fill(); break;
      case 'post': pr3(0, 0, 0.3); X = G3.x; Y = G3.y; c.beginPath(); c.rect(X - 0.07, Y, 0.14, 0.95); oFill(c, S.wood); c.beginPath(); c.rect(X - 0.6, Y + 0.6, 1.2, 0.1); oFill(c, S.wood); c.beginPath(); c.rect(X - 0.6, Y + 0.3, 1.2, 0.1); oFill(c, S.wood); break;
      case 'catFence': {
        /* plaňkový plot s mourovatou kočkou na sloupku */
        drawBill(c, 'picket', seed);
        pr3(0.65, 0.95, 0.3); X = G3.x; Y = G3.y;
        c.beginPath(); ell(c, X, Y + 0.14, 0.13, 0.15, 0); oFill(c, '#9A9590');
        c.beginPath(); ell(c, X, Y + 0.34, 0.1, 0.09, 0); oFill(c, '#9A9590');
        c.beginPath(); c.moveTo(X - 0.08, Y + 0.38); c.lineTo(X - 0.07, Y + 0.47); c.lineTo(X - 0.02, Y + 0.41); c.closePath(); c.moveTo(X + 0.08, Y + 0.38); c.lineTo(X + 0.07, Y + 0.47); c.lineTo(X + 0.02, Y + 0.41); c.closePath(); oFill(c, '#6E6A66');
        c.fillStyle = '#6E6A66'; c.beginPath(); for (q = 0; q < 3; q++) ell(c, X, Y + 0.05 + q * 0.07, 0.11 - q * 0.02, 0.012, 0); c.fill();
        c.fillStyle = '#3E7A3A'; c.beginPath(); ell(c, X - 0.035, Y + 0.35, 0.016, 0.02, 0); ell(c, X + 0.035, Y + 0.35, 0.016, 0.02, 0); c.fill();
        c.beginPath(); c.moveTo(X + 0.1, Y + 0.05); c.quadraticCurveTo(X + 0.28, Y - 0.05, X + 0.24, Y - 0.3); c.lineWidth = 0.06; c.strokeStyle = L; c.stroke(); c.lineWidth = 0.035; c.strokeStyle = '#9A9590'; c.stroke();
        break;
      }
      case 'laundry': {
        /* šňůra s prádlem na dvorku (kolmo k cestě) */
        shadowE(2.0);
        for (q = -1; q <= 1; q += 2) { c.beginPath(); limb3(c, q * 0.95, 0, 0.3, q * 0.95, 1.8, 0.3, 0.05, 0.045); oFill(c, S.wood); }
        pr3(-0.95, 1.7, 0.3); X = G3.x; Y = G3.y; pr3(0.95, 1.7, 0.3);
        c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo((X + G3.x) / 2, Y - 0.15, G3.x, G3.y); c.lineWidth = 0.025; c.strokeStyle = L; c.stroke();
        var LC2 = ['#7FB6E0', '#F2C744', '#F08AA8', '#FFFFFF', '#86BE5A'];
        for (i = 0; i < 5; i++) { var lu = 0.12 + i * 0.19, lx = X + (G3.x - X) * lu, ly = Y + (G3.y - Y) * lu - (1 - 4 * (lu - 0.5) * (lu - 0.5)) * 0.15; c.beginPath(); c.moveTo(lx - 0.13, ly); c.lineTo(lx + 0.13, ly); c.lineTo(lx + 0.11 + (i % 2) * 0.03, ly - 0.42 - (i % 3) * 0.08); c.lineTo(lx - 0.11, ly - 0.38 - (i % 2) * 0.1); c.closePath(); oFill(c, LC2[i]); }
        break;
      }
      case 'hens': {
        /* slepičky na trávě */
        for (q = 0; q < 3; q++) {
          pr3(-0.4 + q * 0.4, 0, 0.3 + (q % 2) * 0.3); X = G3.x; Y = G3.y; var hf = q === 1 ? -1 : 1, hc = q === 2 ? '#B07A50' : '#FBF7F0';
          c.fillStyle = 'rgba(43,30,34,0.15)'; c.beginPath(); ell(c, X, Y, 0.18, 0.04, 0); c.fill();
          c.lineWidth = 0.02; c.strokeStyle = '#E8B23A'; c.beginPath(); c.moveTo(X - 0.03, Y); c.lineTo(X - 0.03, Y + 0.1); c.moveTo(X + 0.04, Y); c.lineTo(X + 0.04, Y + 0.1); c.stroke();
          c.beginPath(); ell(c, X, Y + 0.2, 0.17, 0.12, 0); oFill(c, hc);
          c.beginPath(); c.moveTo(X - hf * 0.14, Y + 0.24); c.lineTo(X - hf * 0.24, Y + 0.38); c.lineTo(X - hf * 0.18, Y + 0.2); c.closePath(); oFill(c, hc);
          c.beginPath(); ell(c, X + hf * 0.14, Y + 0.33, 0.07, 0.07, 0); oFill(c, hc);
          c.fillStyle = '#D8403A'; c.beginPath(); ell(c, X + hf * 0.14, Y + 0.41, 0.03, 0.025, 0); ell(c, X + hf * 0.17, Y + 0.28, 0.018, 0.025, 0); c.fill();
          c.fillStyle = '#E8B23A'; c.beginPath(); c.moveTo(X + hf * 0.2, Y + 0.34); c.lineTo(X + hf * 0.26, Y + 0.32); c.lineTo(X + hf * 0.2, Y + 0.3); c.closePath(); c.fill();
          c.fillStyle = L; c.beginPath(); ell(c, X + hf * 0.16, Y + 0.35, 0.012, 0.012, 0); c.fill();
        }
        break;
      }
      case 'mailbox': {
        pr3(0, 0, 0.3); X = G3.x; Y = G3.y;
        c.beginPath(); c.rect(X - 0.04, Y, 0.08, 0.85); oFill(c, S.woodD);
        c.beginPath(); c.moveTo(X - 0.2, Y + 0.85); c.lineTo(X + 0.2, Y + 0.85); c.lineTo(X + 0.2, Y + 1.08); c.quadraticCurveTo(X, Y + 1.22, X - 0.2, Y + 1.08); c.closePath(); oFill(c, '#D8403A');
        c.beginPath(); c.rect(X - 0.12, Y + 0.97, 0.24, 0.03); c.fillStyle = L; c.fill();
        c.beginPath(); ell(c, X + 0.12, Y + 1.05, 0.03, 0.03, 0); oFill(c, '#F2C744');
        break;
      }
      case 'pond': {
        /* návesní rybníček s rákosím a kachnou */
        pr3(0, 0, 1.4); X = G3.x; Y = G3.y; pv3(1.6, 0, 0, 0); pv3(0, 0, 1.2, 2);
        c.beginPath(); ellFromCov(c, X, Y, PA[0] * PA[0] + PA[2] * PA[2] + 0.02, PA[0] * PA[1] + PA[2] * PA[3], PA[1] * PA[1] + PA[3] * PA[3] + 0.01); oFill(c, '#9FC27E');
        c.beginPath(); ellFromCov(c, X, Y + 0.02, (PA[0] * PA[0] + PA[2] * PA[2]) * 0.8, (PA[0] * PA[1] + PA[2] * PA[3]) * 0.8, (PA[1] * PA[1] + PA[3] * PA[3]) * 0.7); c.fillStyle = '#8FC3DA'; c.fill(); c.lineWidth = 0.03; c.strokeStyle = '#5E93B0'; c.stroke();
        c.fillStyle = '#D8F0F8'; c.beginPath(); ell(c, X - 0.4, Y + 0.05, 0.4, 0.04, 0); ell(c, X + 0.5, Y - 0.08, 0.3, 0.03, 0); c.fill();
        c.lineWidth = 0.03; c.strokeStyle = '#4E8F3A'; c.beginPath(); for (q = 0; q < 7; q++) { var rx2 = X - 1.4 + q * 0.07; c.moveTo(rx2, Y); c.lineTo(rx2 + (q % 2 ? 0.04 : -0.03), Y + 0.5 + (q % 3) * 0.12); } c.stroke();
        c.fillStyle = '#7A5838'; c.beginPath(); for (q = 0; q < 3; q++) ell(c, X - 1.36 + q * 0.12, Y + 0.6 + (q % 2) * 0.1, 0.025, 0.07, 0); c.fill();
        c.beginPath(); ell(c, X + 0.3, Y + 0.12, 0.17, 0.09, 0); oFill(c, '#FBF7F0'); c.beginPath(); ell(c, X + 0.43, Y + 0.24, 0.07, 0.065, 0); oFill(c, '#FBF7F0');
        c.fillStyle = '#E8893A'; c.beginPath(); c.moveTo(X + 0.49, Y + 0.25); c.lineTo(X + 0.57, Y + 0.23); c.lineTo(X + 0.49, Y + 0.21); c.closePath(); c.fill(); c.fillStyle = L; c.beginPath(); ell(c, X + 0.45, Y + 0.26, 0.012, 0.012, 0); c.fill();
        break;
      }
      case 'mill': pr3(0, 0, 0.3); X = G3.x; Y = G3.y; c.beginPath(); c.moveTo(X - 1.2, Y); c.lineTo(X - 0.8, Y + 4.5); c.lineTo(X + 0.8, Y + 4.5); c.lineTo(X + 1.2, Y); c.closePath(); oFill(c, S.wall[4]); c.beginPath(); c.moveTo(X - 1.0, Y + 4.4); c.lineTo(X, Y + 5.6); c.lineTo(X + 1.0, Y + 4.4); c.closePath(); oFill(c, S.roof); c.lineWidth = 0.12; c.strokeStyle = L; c.beginPath(); for (q = 0; q < 4; q++) { var a2 = q * 1.5708 + 0.4; c.moveTo(X, Y + 4.6); c.lineTo(X + Math.cos(a2) * 2.3, Y + 4.6 + Math.sin(a2) * 2.3); } c.stroke(); c.lineWidth = 0.06; c.strokeStyle = S.winF; c.stroke(); break;
    }
  }
  /* --- zem (cesta, obrubník, tráva) ve světě: periodická v z s periodou GPZ --- */
  var GPZ = 2.4, ROADW = 1.55;
  /* textura: nejdřív statická část podle x, pak periodická část podle (x, z mod GPZ), slábne s dálkou */
  function groundTex(x, zp, dz, out, theme) {
    var ax = x < 0 ? -x : x, r, g, b, w = dz < 6 ? 1 : dz > 13 ? 0 : (13 - dz) / 7, n;
    var u = zp / GPZ;
    if (ax < ROADW) {
      /* udusaná hlína / štěrk, vyjeté koleje mezi pruhy, příčné pásy (pohyb) */
      r = 218; g = 194; b = 150;
      var lx = ax - 0.5, rut = Math.exp(-lx * lx / 0.012) * 0.0 + Math.exp(-((ax % 1) - 0.5) * ((ax % 1) - 0.5) / 0.03) * 0;
      var lane = Math.abs(((x + 0.5) % 1 + 1) % 1 - 0.5); /* 0 u hranice pruhů */
      var groove = Math.exp(-lane * lane / 0.0018) * 0.09;
      r -= groove * 160; g -= groove * 150; b -= groove * 120;
      n = hash((x * 37) | 0, (zp * 23) | 0) - 0.5;
      var band = Math.cos(u * 6.2832 * 2) * 0.5 + 0.5, pebble = hash((x * 11 + 200) | 0, (zp * 9) | 0) > 0.9 ? 1 : 0;
      r += w * (n * 14 - band * 10 - pebble * 22); g += w * (n * 12 - band * 10 - pebble * 22); b += w * (n * 10 - band * 8 - pebble * 18);
    } else if (ax < ROADW + 0.16) {
      /* obrubník z kamenů (spáry každých 0,6 m) */
      var j = ((zp / 0.6) % 1 + 1) % 1, joint = j < 0.06 ? 1 : 0, sh = (ax - ROADW) / 0.16;
      r = 196 - sh * 18; g = 190 - sh * 18; b = 180 - sh * 18;
      r -= joint * 40 * w; g -= joint * 40 * w; b -= joint * 40 * w;
    } else {
      /* tráva: pruhy sekání podél cesty + květinky a stébla (pohyb) */
      var stripe = Math.floor((ax - ROADW) / 0.9) % 2;
      r = stripe ? 140 : 128; g = stripe ? 190 : 178; b = stripe ? 92 : 82;
      n = hash((x * 29 + 999) | 0, (zp * 17) | 0) - 0.5;
      var fl = hash((x * 5 + 77) | 0, (zp * 4) | 0), cell = 0;
      r += w * n * 26; g += w * n * 22; b += w * n * 14;
      if (fl > 0.985 && w > 0) { var col = SC.fl[Math.floor(fl * 1000) % 5]; var cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16); r += (cr - r) * w; g += (cg - g) * w; b += (cb - b) * w; }
      if (ax < ROADW + 0.3) { var e = (ROADW + 0.3 - ax) / 0.14; r -= e * 18; g -= e * 14; b -= e * 10; }
    }
    out[0] = r; out[1] = g; out[2] = b;
  }
  /* ======================================================================
     9b) OKOLÍ CESTY — pastviny s ovcemi, okraj vsi, sad a louka
     Všechno po stranách jsou „karty" otočené ke kameře (přesné v perspektivě bez zapečeného úhlu):
     ovce, stromy, keře, balíky, kůly… Kreslí se v metrech, y nahoru, kotva (0,0) = bod na zemi.
     Ploty a zídky podél cesty a boční stěny stavení se kreslí za běhu jako pár čtyřúhelníků (61_envrt.js).
     ====================================================================== */
  var EC = {
    wool: '#F7F2E9', woolS: '#DCD2C3', woolB: '#51443E', woolBS: '#3C312C', face: '#3A302C', faceL: '#6A5850', faceB: '#2A211E', pinkE: '#E7A9A0',
    wood: '#B58656', woodD: '#8A6238', woodL: '#D2A878', stone: '#BDB7AC', stoneD: '#948D82', stoneL: '#D8D3C9',
    hutW: '#6FA7A0', hutD: '#4F827C', hutR: '#3E5F68', hutRD: '#2F4A52', barn: '#C2573F', barnD: '#983F2C', barnR: '#5B4A44', barnRD: '#453732', trim: '#FBF7F0',
    crow: '#2E2A2C', shd: 'rgba(43,30,34,0.20)'
  };
  var ELW = 0.05;   /* obrys kulis: lineWidth (viditelná je vnější polovina) */
  function eFill(c, col, lw) { c.lineWidth = lw || ELW; c.strokeStyle = OCOL.line; c.lineJoin = 'round'; c.stroke(); c.fillStyle = col; c.fill(); }
  function eShadow(c, x, w, h) { c.fillStyle = EC.shd; c.beginPath(); ell(c, x, 0.01, w, h || w * 0.2, 0); c.fill(); }
  function ePoly(c, P) { c.moveTo(P[0], P[1]); for (var i = 2; i < P.length; i += 2) c.lineTo(P[i], P[i + 1]); c.closePath(); }
  /* vlna: obláček z koleček se společným obrysem */
  function wool(c, cx, cy, rx, ry, n, sd, col, shade) {
    var j, a;
    c.beginPath();
    for (j = 0; j < n; j++) { a = j / n * 6.2832 + 0.35; var rr = 0.34 + 0.07 * hash(j, sd); ell(c, cx + Math.cos(a) * rx * 0.7, cy + Math.sin(a) * ry * 0.66, rx * rr, ry * (rr + 0.1), 0); }
    ell(c, cx, cy, rx * 0.8, ry * 0.8, 0);
    eFill(c, col);
    c.fillStyle = shade; c.beginPath(); ell(c, cx - rx * 0.06, cy - ry * 0.6, rx * 0.6, ry * 0.2, 0); c.fill();
    c.strokeStyle = shade; c.lineWidth = 0.022; c.lineCap = 'round'; c.beginPath();
    for (j = 0; j < 5; j++) { var ux = cx + (hash(j, sd + 5) - 0.5) * rx * 1.15, uy = cy + (hash(j, sd + 6) - 0.25) * ry * 0.85; c.moveTo(ux - 0.055, uy); c.quadraticCurveTo(ux, uy + 0.07, ux + 0.055, uy); }
    c.stroke();
  }
  /* hlava ovce čelem ke kameře (s = měřítko, flick = cuknutí uchem, chew = posun čenichu) */
  function sheepHead(c, x, y, s, flick, black, lookX) {
    var fc = black ? EC.faceB : EC.face, i, lx = (lookX || 0) * 0.02 * s;
    for (i = -1; i <= 1; i += 2) {
      var up = flick && i > 0 ? 0.75 : 0;
      c.save(); c.translate(x + i * 0.115 * s, y + 0.045 * s); c.rotate(i * (-0.35 + up)); c.beginPath(); ell(c, i * 0.085 * s, 0, 0.1 * s, 0.05 * s, 0); eFill(c, fc, 0.04);
      c.fillStyle = EC.pinkE; c.beginPath(); ell(c, i * 0.09 * s, -0.005 * s, 0.055 * s, 0.022 * s, 0); c.fill(); c.restore();
    }
    c.beginPath(); ell(c, x, y, 0.125 * s, 0.165 * s, 0); eFill(c, fc, 0.045);
    c.fillStyle = EC.faceL; c.beginPath(); ell(c, x + lx, y - 0.085 * s, 0.075 * s, 0.06 * s, 0); c.fill();
    c.fillStyle = fc; c.beginPath(); ell(c, x + lx - 0.025 * s, y - 0.075 * s, 0.012 * s, 0.016 * s, 0.4); ell(c, x + lx + 0.025 * s, y - 0.075 * s, 0.012 * s, 0.016 * s, -0.4); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); ell(c, x - 0.055 * s + lx, y + 0.035 * s, 0.034 * s, 0.038 * s, 0); ell(c, x + 0.055 * s + lx, y + 0.035 * s, 0.034 * s, 0.038 * s, 0); c.fill();
    c.fillStyle = '#1E1614'; c.beginPath(); ell(c, x - 0.05 * s + lx * 1.6, y + 0.03 * s, 0.018 * s, 0.022 * s, 0); ell(c, x + 0.06 * s + lx * 1.6, y + 0.03 * s, 0.018 * s, 0.022 * s, 0); c.fill();
    /* čupřina vlny */
    c.beginPath(); ell(c, x - 0.065 * s, y + 0.145 * s, 0.075 * s, 0.065 * s, 0); ell(c, x + 0.065 * s, y + 0.145 * s, 0.075 * s, 0.065 * s, 0); ell(c, x, y + 0.185 * s, 0.085 * s, 0.07 * s, 0);
    eFill(c, black ? EC.woolB : EC.wool, 0.04);
  }
  function sheepLeg(c, x, h, col) { c.beginPath(); limb2(c, x, 0.03, x, h, 0.036, 0.046); eFill(c, col, 0.04); c.fillStyle = '#1E1614'; c.beginPath(); c.rect(x - 0.04, 0, 0.08, 0.05); c.fill(); }
  /* ovce: pose 0 pase se (z boku, hlava dole), 1 dívá se (z boku, hlava ke kameře), 2 = 1 + cuknutí uchem, 3 leží, 4 čelem, 5 čelem + ucho,
     6 dívá se do strany k cestě (hlava z profilu), 7 pase se – žvýká (hlava o kousek výš) */
  function drawSheep(c, pose, black, sd) {
    var W1 = black ? EC.woolB : EC.wool, W2 = black ? EC.woolBS : EC.woolS, fc = black ? EC.faceB : EC.face, fl = black ? EC.face : EC.faceL;
    if (pose === 3) {
      eShadow(c, 0, 0.62, 0.11);
      c.beginPath(); ell(c, 0.4, 0.07, 0.11, 0.05, 0); eFill(c, fc, 0.04);
      wool(c, -0.02, 0.3, 0.54, 0.27, 9, sd, W1, W2);
      c.beginPath(); ell(c, -0.52, 0.34, 0.09, 0.08, 0); eFill(c, W1, 0.04);
      sheepHead(c, 0.4, 0.55, 1, false, black, 0);
      return;
    }
    if (pose === 4 || pose === 5) {
      eShadow(c, 0, 0.5, 0.1);
      sheepLeg(c, -0.25, 0.3, fl); sheepLeg(c, 0.25, 0.3, fl);
      wool(c, 0, 0.6, 0.45, 0.37, 9, sd, W1, W2);
      sheepLeg(c, -0.13, 0.34, fc); sheepLeg(c, 0.13, 0.34, fc);
      c.beginPath(); ell(c, -0.13, 0.36, 0.1, 0.09, 0); ell(c, 0.13, 0.36, 0.1, 0.09, 0); ell(c, 0, 0.4, 0.14, 0.1, 0); c.fillStyle = W1; c.fill();
      sheepHead(c, 0, 0.78, 1.05, pose === 5, black, 0);
      return;
    }
    eShadow(c, 0, 0.62, 0.11);
    sheepLeg(c, -0.24, 0.36, fl); sheepLeg(c, 0.3, 0.36, fl);
    c.beginPath(); ell(c, -0.55, 0.66, 0.09, 0.1, 0); eFill(c, W1, 0.04);
    wool(c, 0, 0.62, 0.54, 0.33, 10, sd, W1, W2);
    sheepLeg(c, -0.36, 0.36, fc); sheepLeg(c, 0.2, 0.36, fc);
    c.beginPath(); ell(c, -0.3, 0.38, 0.12, 0.08, 0); ell(c, 0.24, 0.38, 0.12, 0.08, 0); c.fillStyle = W1; c.fill();
    if (pose === 0 || pose === 7) {
      /* hlava dole u trávy */
      var hy = pose === 7 ? 0.3 : 0.22, hx = 0.64;
      c.beginPath(); ell(c, 0.5, 0.47, 0.17, 0.2, 0.6); eFill(c, W1, 0.04);
      c.save(); c.translate(hx - 0.07, hy + 0.2); c.rotate(-0.5); c.beginPath(); ell(c, -0.07, 0, 0.1, 0.05, 0); eFill(c, fc, 0.04); c.restore();
      c.save(); c.translate(hx, hy); c.rotate(-0.55); c.beginPath(); ell(c, 0, 0, 0.115, 0.17, 0); eFill(c, fc, 0.045);
      c.fillStyle = fl; c.beginPath(); ell(c, 0, -0.1, 0.07, 0.055, 0); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); ell(c, 0.02, 0.06, 0.03, 0.034, 0); c.fill(); c.fillStyle = '#1E1614'; c.beginPath(); ell(c, 0.03, 0.05, 0.016, 0.02, 0); c.fill(); c.restore();
      c.beginPath(); ell(c, hx - 0.1, hy + 0.17, 0.085, 0.075, 0); eFill(c, W1, 0.04);
      if (pose === 7) { c.strokeStyle = SC.leafD; c.lineWidth = 0.022; c.beginPath(); c.moveTo(hx + 0.07, hy - 0.13); c.lineTo(hx + 0.13, hy - 0.2); c.moveTo(hx + 0.05, hy - 0.14); c.lineTo(hx + 0.06, hy - 0.23); c.stroke(); }
    } else if (pose === 6) {
      /* hlava zvednutá, z profilu (kouká po cestě) */
      c.beginPath(); ell(c, 0.47, 0.78, 0.16, 0.19, -0.5); eFill(c, W1, 0.04);
      c.save(); c.translate(0.55, 0.99); c.rotate(0.5); c.beginPath(); ell(c, -0.08, 0, 0.1, 0.05, 0); eFill(c, fc, 0.04); c.restore();
      c.save(); c.translate(0.64, 0.92); c.rotate(-1.15); c.beginPath(); ell(c, 0, 0, 0.115, 0.17, 0); eFill(c, fc, 0.045);
      c.fillStyle = fl; c.beginPath(); ell(c, 0, -0.1, 0.07, 0.055, 0); c.fill();
      c.fillStyle = '#FFFFFF'; c.beginPath(); ell(c, 0.025, 0.05, 0.03, 0.034, 0); c.fill(); c.fillStyle = '#1E1614'; c.beginPath(); ell(c, 0.032, 0.04, 0.016, 0.02, 0); c.fill(); c.restore();
      c.beginPath(); ell(c, 0.55, 1.03, 0.085, 0.07, 0); eFill(c, W1, 0.04);
    } else {
      c.beginPath(); ell(c, 0.46, 0.78, 0.17, 0.19, -0.3); eFill(c, W1, 0.04);
      sheepHead(c, 0.5, 0.92, 1, pose === 2, black, 0);
    }
  }
  function drawLamb(c, pose, sd) {
    /* jehně: menší, delší nohy, velká hlava; pose 0 stojí, 1 poskakuje */
    var hop = pose ? 0.16 : 0;
    eShadow(c, 0, 0.36 - hop * 0.5, 0.07);
    c.save(); c.translate(0, hop); if (pose) c.rotate(0.12);
    function lg(x, col, a) { c.save(); c.translate(x, 0.3); c.rotate(a || 0); c.beginPath(); limb2(c, 0, -0.27, 0, 0, 0.026, 0.034); eFill(c, col, 0.035); c.restore(); }
    lg(-0.15, EC.faceL, pose ? -0.5 : 0); lg(0.2, EC.faceL, pose ? 0.5 : 0);
    wool(c, 0, 0.42, 0.32, 0.2, 8, sd, EC.wool, EC.woolS);
    lg(-0.22, EC.face, pose ? -0.3 : 0); lg(0.13, EC.face, pose ? 0.35 : 0);
    c.beginPath(); ell(c, -0.33, 0.47, 0.05, 0.09, 0.5); eFill(c, EC.wool, 0.035);
    sheepHead(c, 0.3, 0.64, 0.78, pose === 1, false, 0);
    c.restore();
  }
  /* --- drobnosti u cesty a na pastvině --- */
  function drawTuft(c, sd, flowers) {
    var q, n = 9;
    c.fillStyle = SC.leafD; c.beginPath(); ell(c, 0, 0.04, 0.42, 0.07, 0); c.fill();
    for (q = 0; q < n; q++) {
      var x = (q / (n - 1) - 0.5) * 0.7 + (hash(q, sd) - 0.5) * 0.08, h = 0.16 + hash(q, sd + 1) * 0.2, lean = (hash(q, sd + 2) - 0.5) * 0.3;
      c.beginPath(); c.moveTo(x - 0.045, 0); c.quadraticCurveTo(x - 0.02 + lean * 0.5, h * 0.6, x + lean, h); c.quadraticCurveTo(x + 0.03 + lean * 0.4, h * 0.5, x + 0.045, 0); c.closePath();
      eFill(c, q % 3 === 0 ? SC.leafL : q % 3 === 1 ? SC.leaf : '#4F8A3A', 0.022);
    }
    if (flowers) for (q = 0; q < 5; q++) {
      var fx = (hash(q, sd + 7) - 0.5) * 0.7, fy = 0.24 + hash(q, sd + 8) * 0.26;
      c.strokeStyle = SC.leafD; c.lineWidth = 0.025; c.beginPath(); c.moveTo(fx, 0.05); c.lineTo(fx, fy); c.stroke();
      c.beginPath(); ell(c, fx, fy, 0.065, 0.065, 0); eFill(c, SC.fl[(q + sd) % 5], 0.03);
      c.fillStyle = SC.sunD; c.beginPath(); ell(c, fx, fy, 0.022, 0.022, 0); c.fill();
    }
  }
  function drawRock(c, sd) {
    eShadow(c, 0.05, 0.5, 0.08);
    c.beginPath(); ePoly(c, [-0.42, 0, -0.38, 0.22, -0.2, 0.4, 0.08, 0.46, 0.32, 0.3, 0.44, 0.1, 0.4, 0]); eFill(c, EC.stone);
    c.fillStyle = EC.stoneL; c.beginPath(); ePoly(c, [-0.3, 0.22, -0.17, 0.36, 0.06, 0.41, 0.0, 0.26]); c.fill();
    c.fillStyle = EC.stoneD; c.beginPath(); ePoly(c, [0.1, 0.03, 0.3, 0.26, 0.4, 0.09, 0.37, 0.03]); c.fill();
    c.beginPath(); ePoly(c, [0.3, 0, 0.34, 0.14, 0.5, 0.2, 0.62, 0.1, 0.6, 0]); eFill(c, EC.stoneD);
    c.fillStyle = SC.leaf; c.beginPath(); ell(c, -0.36, 0.03, 0.14, 0.05, 0); ell(c, 0.2, 0.02, 0.16, 0.04, 0); c.fill();
  }
  function drawSign(c, sd) {
    eShadow(c, 0, 0.22, 0.05);
    c.beginPath(); c.rect(-0.05, 0, 0.1, 1.75); eFill(c, EC.woodD);
    c.beginPath(); ePoly(c, [-0.1, 1.25, 0.62, 1.25, 0.8, 1.42, 0.62, 1.59, -0.1, 1.59]); eFill(c, EC.woodL);
    c.beginPath(); ePoly(c, [0.1, 0.82, -0.56, 0.82, -0.72, 0.97, -0.56, 1.12, 0.1, 1.12]); eFill(c, EC.wood);
    /* ovečka a tlapka místo nápisu */
    c.beginPath(); ell(c, 0.26, 1.43, 0.13, 0.085, 0); ell(c, 0.18, 1.47, 0.07, 0.06, 0); ell(c, 0.33, 1.47, 0.07, 0.06, 0); c.fillStyle = EC.wool; c.fill(); c.lineWidth = 0.02; c.strokeStyle = OCOL.line; c.stroke();
    c.fillStyle = EC.face; c.beginPath(); ell(c, 0.42, 1.43, 0.045, 0.055, 0); c.rect(0.19, 1.31, 0.025, 0.06); c.rect(0.31, 1.31, 0.025, 0.06); c.fill();
    c.fillStyle = EC.woodD; c.beginPath(); ell(c, -0.3, 0.95, 0.055, 0.045, 0); ell(c, -0.38, 1.02, 0.022, 0.025, 0); ell(c, -0.32, 1.05, 0.022, 0.025, 0); ell(c, -0.25, 1.04, 0.022, 0.025, 0); c.fill();
    c.fillStyle = OCOL.line; c.beginPath(); ell(c, 0, 1.5, 0.02, 0.02, 0); ell(c, 0, 1.03, 0.02, 0.02, 0); c.fill();
  }
  function drawTrough(c) {
    eShadow(c, 0, 0.9, 0.12);
    c.beginPath(); c.rect(-0.68, 0, 0.1, 0.3); c.rect(0.58, 0, 0.1, 0.3); eFill(c, EC.woodD);
    c.beginPath(); ePoly(c, [-0.82, 0.2, 0.82, 0.2, 0.9, 0.5, -0.9, 0.5]); eFill(c, EC.wood);
    c.beginPath(); ePoly(c, [-0.9, 0.5, 0.9, 0.5, 0.78, 0.66, -0.78, 0.66]); eFill(c, EC.woodD);
    c.beginPath(); ePoly(c, [-0.8, 0.52, 0.8, 0.52, 0.7, 0.63, -0.7, 0.63]); c.fillStyle = SC.water; c.fill();
    c.fillStyle = '#D8F0F8'; c.beginPath(); ell(c, -0.25, 0.575, 0.22, 0.018, 0); ell(c, 0.35, 0.585, 0.14, 0.014, 0); c.fill();
    c.strokeStyle = EC.woodD; c.lineWidth = 0.025; c.beginPath(); c.moveTo(-0.84, 0.35); c.lineTo(0.84, 0.35); c.stroke();
  }
  function drawBale(c, sd) {
    /* kulatý balík slámy (čelem) */
    eShadow(c, 0.1, 0.8, 0.12);
    c.beginPath(); ePoly(c, [0.0, 0.03, 0.62, 0.1, 0.78, 0.72, 0.7, 1.2, 0.2, 1.3]); eFill(c, SC.hayD);
    c.beginPath(); ell(c, 0, 0.64, 0.64, 0.64, 0); eFill(c, SC.hay);
    c.strokeStyle = SC.hayD; c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath();
    for (var t = 0; t < 34; t++) { var a = t * 0.5, r = 0.05 + t * 0.016; if (t === 0) c.moveTo(Math.cos(a) * r, 0.64 + Math.sin(a) * r); else c.lineTo(Math.cos(a) * r, 0.64 + Math.sin(a) * r); }
    c.stroke();
    c.fillStyle = SC.hayL; c.beginPath(); ell(c, -0.26, 0.92, 0.2, 0.08, -0.6); c.fill();
    c.strokeStyle = SC.hayL; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-0.5, 0.02); c.lineTo(-0.62, 0.12); c.moveTo(0.3, 0.02); c.lineTo(0.36, 0.14); c.moveTo(-0.2, 0.01); c.lineTo(-0.22, 0.1); c.stroke();
  }
  function drawCrate(c, sd) {
    eShadow(c, 0, 0.55, 0.08);
    c.beginPath(); ePoly(c, [-0.42, 0, 0.42, 0, 0.46, 0.36, -0.46, 0.36]); eFill(c, EC.wood);
    c.strokeStyle = EC.woodD; c.lineWidth = 0.03; c.beginPath(); c.moveTo(-0.44, 0.13); c.lineTo(0.44, 0.13); c.moveTo(-0.45, 0.25); c.lineTo(0.45, 0.25); c.stroke();
    for (var q = 0; q < 7; q++) { c.beginPath(); ell(c, -0.33 + q * 0.11, 0.4 + (q % 2) * 0.05, 0.075, 0.075, 0); eFill(c, q % 3 ? SC.apple : '#E8893A', 0.03); }
    c.beginPath(); c.rect(-0.46, 0.3, 0.92, 0.08); eFill(c, EC.woodL, 0.035);
  }
  function drawScarecrow(c, sd) {
    eShadow(c, 0, 0.4, 0.07);
    c.beginPath(); c.rect(-0.045, 0, 0.09, 1.5); eFill(c, EC.woodD);
    c.beginPath(); c.rect(-0.8, 1.22, 1.6, 0.08); eFill(c, EC.woodD);
    c.beginPath(); ePoly(c, [-0.72, 1.36, 0.72, 1.36, 0.74, 1.12, 0.3, 1.14, 0.34, 0.55, -0.34, 0.55, -0.3, 1.14, -0.74, 1.12]); eFill(c, '#D8553E');
    c.fillStyle = '#F2C744'; c.beginPath(); c.rect(-0.12, 0.72, 0.2, 0.16); c.fill();
    c.strokeStyle = SC.hay; c.lineWidth = 0.035; c.lineCap = 'round'; c.beginPath();
    for (var q = 0; q < 4; q++) { c.moveTo(-0.74, 1.14 + q * 0.06); c.lineTo(-0.92, 1.08 + q * 0.08); c.moveTo(0.74, 1.14 + q * 0.06); c.lineTo(0.92, 1.08 + q * 0.08); c.moveTo(-0.25 + q * 0.16, 0.55); c.lineTo(-0.3 + q * 0.19, 0.4); }
    c.stroke();
    c.beginPath(); ell(c, 0, 1.6, 0.21, 0.22, 0); eFill(c, '#F1DDB0');
    c.fillStyle = OCOL.line; c.beginPath(); ell(c, -0.07, 1.63, 0.025, 0.03, 0); ell(c, 0.07, 1.63, 0.025, 0.03, 0); c.fill();
    c.strokeStyle = OCOL.line; c.lineWidth = 0.022; c.beginPath(); c.moveTo(-0.08, 1.52); c.quadraticCurveTo(0, 1.47, 0.08, 1.52); c.stroke();
    c.beginPath(); ePoly(c, [-0.36, 1.76, 0.36, 1.76, 0.2, 1.82, 0.14, 2.06, -0.14, 2.06, -0.2, 1.82]); eFill(c, SC.hayD);
  }
  function drawCrowPost(c, sd) {
    /* vrána na kůlu ohrady */
    c.beginPath(); c.rect(-0.075, 0, 0.15, 1.12); eFill(c, EC.woodD);
    c.beginPath(); ell(c, 0.02, 1.27, 0.17, 0.12, 0.25); eFill(c, EC.crow, 0.035);
    c.beginPath(); ePoly(c, [-0.12, 1.24, -0.36, 1.16, -0.14, 1.34]); eFill(c, EC.crow, 0.035);
    c.beginPath(); ell(c, 0.16, 1.4, 0.085, 0.08, 0); eFill(c, EC.crow, 0.035);
    c.beginPath(); ePoly(c, [0.23, 1.42, 0.36, 1.38, 0.23, 1.36]); c.fillStyle = '#E8B23A'; c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); ell(c, 0.18, 1.42, 0.022, 0.022, 0); c.fill();
    c.strokeStyle = '#E8B23A'; c.lineWidth = 0.02; c.beginPath(); c.moveTo(0, 1.16); c.lineTo(0, 1.12); c.moveTo(0.06, 1.16); c.lineTo(0.06, 1.12); c.stroke();
  }
  /* strom: kmen + koruna z koleček; tvar 0 kulatá, 1 topol (úzký), 2 dub (široký) */
  function drawTree(c, h, w, sd, fruit, shape, leaf, leafD, leafL) {
    var q, a, lf = leaf || SC.leaf, ld = leafD || SC.leafD, ll = leafL || SC.leafL;
    eShadow(c, 0.1, w * 0.52, w * 0.085);
    var th = shape === 1 ? h * 0.2 : h * 0.42, tw = shape === 2 ? 0.26 : 0.17;
    c.beginPath(); ePoly(c, [-tw * 1.25, 0, -tw * 0.8, th, -tw * 1.4, th + h * 0.14, tw * 1.4, th + h * 0.14, tw * 0.8, th, tw * 1.25, 0]); eFill(c, SC.trunk);
    c.fillStyle = SC.trunkD; c.beginPath(); ePoly(c, [tw * 0.2, 0.02, tw * 0.25, th, tw * 0.75, th, tw * 1.1, 0.02]); c.fill();
    var cy = shape === 1 ? h * 0.58 : h * 0.66, ry = shape === 1 ? h * 0.44 : h * 0.34, rx = w * 0.5, n = shape === 2 ? 10 : 8;
    c.beginPath();
    for (q = 0; q < n; q++) { a = q / n * 6.2832 + hash(q, sd) * 0.3; var rr = 0.34 + 0.1 * hash(q, sd + 1); ell(c, Math.cos(a) * rx * 0.66, cy + Math.sin(a) * ry * 0.64, rx * rr, ry * rr, 0); }
    ell(c, 0, cy, rx * 0.78, ry * 0.78, 0);
    eFill(c, lf, 0.06);
    c.fillStyle = ld; c.beginPath(); for (q = 0; q < 7; q++) ell(c, (hash(q, sd + 3) - 0.35) * rx * 1.1, cy - ry * 0.35 + (hash(q, sd + 4) - 0.5) * ry * 0.7, rx * 0.2, ry * 0.11, -0.2); c.fill();
    c.fillStyle = ll; c.beginPath(); for (q = 0; q < 6; q++) ell(c, (hash(q, sd + 5) - 0.7) * rx * 1.0, cy + ry * 0.3 + (hash(q, sd + 6) - 0.5) * ry * 0.5, rx * 0.17, ry * 0.085, -0.3); c.fill();
    if (fruit) for (q = 0; q < 10; q++) { c.beginPath(); ell(c, (hash(q, sd + 11) - 0.5) * rx * 1.5, cy + (hash(q, sd + 12) - 0.5) * ry * 1.2, 0.1, 0.1, 0); eFill(c, fruit, 0.03); }
  }
  function drawBush(c, w, h, sd, berries) {
    eShadow(c, 0.05, w * 0.55, 0.09);
    var q, a; c.beginPath();
    for (q = 0; q < 8; q++) { a = q / 8 * 3.1416; ell(c, Math.cos(a) * w * 0.34, h * 0.42 + Math.sin(a) * h * 0.3, w * 0.2, h * 0.28, 0); }
    ell(c, 0, h * 0.32, w * 0.46, h * 0.32, 0);
    eFill(c, SC.leaf);
    c.fillStyle = SC.leafD; c.beginPath(); for (q = 0; q < 6; q++) ell(c, (hash(q, sd) - 0.4) * w * 0.7, h * 0.22 + hash(q, sd + 1) * h * 0.25, w * 0.1, h * 0.06, -0.2); c.fill();
    c.fillStyle = SC.leafL; c.beginPath(); for (q = 0; q < 4; q++) ell(c, (hash(q, sd + 2) - 0.7) * w * 0.6, h * 0.55 + hash(q, sd + 3) * h * 0.2, w * 0.09, h * 0.05, -0.3); c.fill();
    if (berries) for (q = 0; q < 8; q++) { c.beginPath(); ell(c, (hash(q, sd + 4) - 0.5) * w * 0.75, h * 0.25 + hash(q, sd + 5) * h * 0.45, 0.055, 0.055, 0); eFill(c, berries, 0.025); }
  }
  /* vzdálený remízek (řada stromů dál od cesty) — světlejší, bez obrysů */
  function drawClump(c, sd, orchard) {
    var q, n = 6, cols = ['#7FA569', '#6E9A56', '#8DB274', '#5F8C4C'];
    c.fillStyle = 'rgba(43,30,34,0.13)'; c.beginPath(); ell(c, 0.2, 0.02, 4.0, 0.3, 0); c.fill();
    for (q = 0; q < n; q++) {
      var x = (q / (n - 1) - 0.5) * 6.4 + (hash(q, sd) - 0.5) * 0.6, h = 2.6 + hash(q, sd + 1) * 2.2, w = 1.5 + hash(q, sd + 2) * 0.9;
      c.fillStyle = '#7A6248'; c.fillRect(x - 0.12, 0, 0.24, h * 0.5);
      c.fillStyle = cols[(q + sd) % 4]; c.beginPath(); ell(c, x, h * 0.66, w * 0.62, h * 0.36, 0); ell(c, x - w * 0.3, h * 0.5, w * 0.4, h * 0.22, 0); ell(c, x + w * 0.32, h * 0.54, w * 0.4, h * 0.22, 0); c.fill();
      c.fillStyle = 'rgba(255,255,255,0.14)'; c.beginPath(); ell(c, x - w * 0.18, h * 0.78, w * 0.3, h * 0.12, -0.3); c.fill();
      if (orchard) { c.fillStyle = '#D8403A'; c.beginPath(); for (var f = 0; f < 5; f++) ell(c, x + (hash(f, sd + q * 7) - 0.5) * w, h * 0.5 + hash(f, sd + q * 9) * h * 0.3, 0.075, 0.075, 0); c.fill(); }
    }
  }
  /* --- průčelí stavení (štít ke kameře); boční stěna a střecha se dokreslí za běhu v přesné perspektivě --- */
  /* BLD: polovina šířky, výška stěny, výška štítu, hloubka, přesah střechy, barvy boku / střechy z boku, okno v boku */
  var BLD = {
    hut: { hw: 1.25, y0: 0.55, hh: 2.35, rise: 0.55, dep: 3.6, ov: 0.14, side: EC.hutD, roof: EC.hutRD, win: 1 },
    barn: { hw: 2.7, y0: 0, hh: 3.0, rise: 2.0, dep: 6.5, ov: 0.25, side: EC.barnD, roof: EC.barnRD, win: 0 },
    cot: { hw: 2.1, y0: 0, hh: 2.7, rise: 1.9, dep: 4.2, ov: 0.2, side: SC.wallS, roof: SC.roofD, win: 2 },
    shed: { hw: 1.15, y0: 0, hh: 1.75, rise: 0.85, dep: 2.2, ov: 0.14, side: EC.woodD, roof: SC.roofD, win: 0 }
  };
  function gable(c, B, col, roofCol) {
    var e = B.ov, sl = B.rise / B.hw;
    c.beginPath(); ePoly(c, [-B.hw, B.y0, B.hw, B.y0, B.hw, B.hh, 0, B.hh + B.rise, -B.hw, B.hh]); eFill(c, col, 0.07);
    /* čelní hrana střechy */
    c.beginPath(); ePoly(c, [-B.hw - e, B.hh - e * sl, 0, B.hh + B.rise, B.hw + e, B.hh - e * sl, B.hw + e, B.hh - e * sl - 0.2, 0, B.hh + B.rise - 0.24, -B.hw - e, B.hh - e * sl - 0.2]); eFill(c, roofCol, 0.06);
  }
  function drawHutF(c) {
    var B = BLD.hut, q;
    eShadow(c, 0.3, 1.9, 0.22);
    /* kola a oj */
    for (q = -1; q <= 1; q += 2) { c.beginPath(); ell(c, q * 0.95, 0.36, 0.36, 0.36, 0); eFill(c, EC.woodD, 0.06); c.beginPath(); ell(c, q * 0.95, 0.36, 0.2, 0.2, 0); c.fillStyle = EC.woodL; c.fill(); c.fillStyle = OCOL.line; c.beginPath(); ell(c, q * 0.95, 0.36, 0.06, 0.06, 0); c.fill(); }
    c.beginPath(); c.rect(-1.1, 0.42, 2.2, 0.16); eFill(c, EC.woodD);
    /* čelo s obloukovou střechou */
    c.beginPath(); c.moveTo(-B.hw, B.y0); c.lineTo(B.hw, B.y0); c.lineTo(B.hw, B.hh); c.quadraticCurveTo(0, B.hh + B.rise * 2, -B.hw, B.hh); c.closePath(); eFill(c, EC.hutW, 0.07);
    c.strokeStyle = EC.hutD; c.lineWidth = 0.03; c.beginPath(); for (q = -3; q <= 3; q++) { c.moveTo(q * 0.31, B.y0 + 0.05); c.lineTo(q * 0.31, B.hh + 0.3 - Math.abs(q) * 0.06); } c.stroke();
    c.beginPath(); c.moveTo(-B.hw - 0.14, B.hh - 0.06); c.quadraticCurveTo(0, B.hh + B.rise * 2 + 0.1, B.hw + 0.14, B.hh - 0.06); c.lineTo(B.hw + 0.14, B.hh - 0.24); c.quadraticCurveTo(0, B.hh + B.rise * 2 - 0.14, -B.hw - 0.14, B.hh - 0.24); c.closePath(); eFill(c, EC.hutR, 0.06);
    /* dveře s okénkem, schůdky */
    c.beginPath(); c.rect(-0.42, B.y0, 0.84, 1.55); eFill(c, EC.trim, 0.055);
    c.beginPath(); c.rect(-0.26, B.y0 + 0.85, 0.52, 0.5); eFill(c, SC.win, 0.04);
    c.strokeStyle = EC.trim; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0, B.y0 + 0.85); c.lineTo(0, B.y0 + 1.35); c.stroke();
    c.fillStyle = SC.sunD; c.beginPath(); ell(c, 0.3, B.y0 + 0.7, 0.04, 0.04, 0); c.fill();
    c.beginPath(); c.rect(-0.5, 0.26, 1.0, 0.12); eFill(c, EC.wood, 0.045); c.beginPath(); c.rect(-0.56, 0.02, 1.12, 0.12); eFill(c, EC.wood, 0.045);
    /* komínek */
    c.beginPath(); c.rect(0.62, B.hh + 0.28, 0.14, 0.5); eFill(c, '#6A757C', 0.045); c.beginPath(); c.rect(0.57, B.hh + 0.76, 0.24, 0.07); eFill(c, '#4A5358', 0.04);
  }
  function drawBarnF(c) {
    var B = BLD.barn, q;
    eShadow(c, 0.5, 3.6, 0.35);
    gable(c, B, EC.barn, EC.barnR);
    c.strokeStyle = EC.barnD; c.lineWidth = 0.035; c.beginPath(); for (q = -6; q <= 6; q++) { c.moveTo(q * 0.4, 0.05); c.lineTo(q * 0.4, B.hh + B.rise * (1 - Math.abs(q) * 0.4 / B.hw) - 0.3); } c.stroke();
    /* vrata s kříži */
    c.beginPath(); c.rect(-1.25, 0, 2.5, 2.45); eFill(c, EC.trim, 0.06);
    for (q = -1; q <= 1; q += 2) {
      var x0 = q < 0 ? -1.15 : 0.05;
      c.beginPath(); c.rect(x0, 0.08, 1.1, 2.27); eFill(c, EC.barnD, 0.045);
      c.strokeStyle = EC.trim; c.lineWidth = 0.09; c.beginPath(); c.moveTo(x0 + 0.06, 0.14); c.lineTo(x0 + 1.04, 2.29); c.moveTo(x0 + 1.04, 0.14); c.lineTo(x0 + 0.06, 2.29); c.stroke();
    }
    /* okénko seníku se senem */
    c.beginPath(); c.rect(-0.5, 3.15, 1.0, 0.8); eFill(c, '#3A302C', 0.055);
    c.beginPath(); ell(c, 0, 3.24, 0.44, 0.2, 0); c.fillStyle = SC.hay; c.fill();
    c.strokeStyle = EC.trim; c.lineWidth = 0.07; c.strokeRect(-0.5, 3.15, 1.0, 0.8);
  }
  function drawCotF(c, v) {
    var B = BLD.cot, wc = SC.wall[v % SC.wall.length], q, i;
    eShadow(c, 0.4, 3.0, 0.3);
    gable(c, B, wc, SC.roof);
    c.fillStyle = SC.wallS; c.beginPath(); c.rect(-B.hw + 0.035, 0.035, B.hw * 2 - 0.07, 0.3); c.fill();
    for (q = 0; q < 2; q++) {
      var X = -1.25 + q * 2.5, Y = 1.05;
      if (q === 0 || v % 2 === 0) {
        c.beginPath(); c.rect(X - 0.4, Y, 0.8, 0.95); eFill(c, SC.win, 0.055);
        c.strokeStyle = SC.winF; c.lineWidth = 0.07; c.beginPath(); c.moveTo(X, Y); c.lineTo(X, Y + 0.95); c.moveTo(X - 0.4, Y + 0.5); c.lineTo(X + 0.4, Y + 0.5); c.stroke();
        c.beginPath(); c.rect(X - 0.5, Y - 0.22, 1.0, 0.22); eFill(c, EC.wood, 0.045);
        for (i = 0; i < 5; i++) { c.beginPath(); ell(c, X - 0.38 + i * 0.19, Y + 0.05, 0.09, 0.09, 0); eFill(c, SC.fl[(i + q + v) % 5], 0.025); }
      }
    }
    var dx = v % 2 === 0 ? 0 : 1.1;
    c.beginPath(); c.rect(dx - 0.45, 0, 0.9, 1.95); eFill(c, v % 3 === 0 ? '#4E8F6B' : SC.door, 0.06);
    c.fillStyle = SC.sunD; c.beginPath(); ell(c, dx + 0.28, 0.95, 0.05, 0.05, 0); c.fill();
    c.beginPath(); c.rect(dx - 0.6, 0, 1.2, 0.1); eFill(c, EC.stone, 0.04);
    c.beginPath(); ell(c, 0, B.hh + 0.75, 0.32, 0.32, 0); eFill(c, SC.win, 0.055);
    /* komín */
    c.beginPath(); c.rect(-1.25, B.hh + 0.9, 0.42, 0.95); eFill(c, EC.barn, 0.05); c.beginPath(); c.rect(-1.31, B.hh + 1.8, 0.54, 0.12); eFill(c, EC.barnD, 0.045);
  }
  function drawShedF(c) {
    var B = BLD.shed, q;
    eShadow(c, 0.2, 1.6, 0.18);
    gable(c, B, EC.wood, SC.roof);
    c.strokeStyle = EC.woodD; c.lineWidth = 0.03; c.beginPath(); for (q = -3; q <= 3; q++) { c.moveTo(q * 0.3, 0.05); c.lineTo(q * 0.3, B.hh + B.rise * (1 - Math.abs(q) * 0.3 / B.hw) - 0.25); } c.stroke();
    c.beginPath(); c.rect(-0.75, 0, 0.75, 1.4); eFill(c, EC.woodD, 0.05);
    c.beginPath(); c.rect(0.25, 0.85, 0.55, 0.45); eFill(c, SC.win, 0.045);
    /* opřené hrábě */
    c.strokeStyle = OCOL.line; c.lineWidth = 0.07; c.beginPath(); c.moveTo(1.0, 0.02); c.lineTo(0.72, 1.7); c.stroke(); c.strokeStyle = EC.woodL; c.lineWidth = 0.035; c.stroke();
  }
  /* --- seznam karet: b = [x0, x1, y1] rozsah kresby (m), la = nejmenší boční vzdálenost od cesty, kde se používá (podle ní rozlišení),
         d = kresba(c, seed), old = druh ze starých kulis (drawBill bez zkosení) --- */
  var CARD = {
    shG: { b: [-0.8, 0.95, 1.1], la: 3.3, d: function (c) { drawSheep(c, 0, false, 3); } },
    shG2: { b: [-0.8, 0.95, 1.1], la: 3.3, d: function (c) { drawSheep(c, 7, false, 3); } },
    shL: { b: [-0.8, 0.95, 1.3], la: 3.3, d: function (c) { drawSheep(c, 1, false, 3); } },
    shL2: { b: [-0.8, 0.95, 1.3], la: 3.3, d: function (c) { drawSheep(c, 2, false, 3); } },
    shP: { b: [-0.8, 0.95, 1.3], la: 3.3, d: function (c) { drawSheep(c, 6, false, 5); } },
    shLie: { b: [-0.8, 0.8, 0.95], la: 3.3, d: function (c) { drawSheep(c, 3, false, 9); } },
    shF: { b: [-0.65, 0.65, 1.3], la: 3.3, d: function (c) { drawSheep(c, 4, false, 4); } },
    shF2: { b: [-0.65, 0.65, 1.3], la: 3.3, d: function (c) { drawSheep(c, 5, false, 4); } },
    shBG: { b: [-0.8, 0.95, 1.1], la: 3.3, d: function (c) { drawSheep(c, 0, true, 6); } },
    shBL: { b: [-0.8, 0.95, 1.3], la: 3.3, d: function (c) { drawSheep(c, 1, true, 6); } },
    lamb: { b: [-0.5, 0.6, 0.95], la: 3.3, d: function (c) { drawLamb(c, 0, 8); } },
    lamb2: { b: [-0.5, 0.6, 1.1], la: 3.3, d: function (c) { drawLamb(c, 1, 8); } },
    /* ovce s jehnětem (jedna karta = jedna kresba) */
    ewe: { b: [-1.25, 0.95, 1.3], la: 3.3, d: function (c) { drawSheep(c, 1, false, 12); c.save(); c.translate(-0.78, 0); c.scale(-1, 1); drawLamb(c, 0, 5); c.restore(); } },
    tuft: { b: [-0.5, 0.5, 0.5], la: 1.9, d: function (c, s) { drawTuft(c, s, false); } },
    flow: { b: [-0.5, 0.5, 0.65], la: 1.9, d: function (c, s) { drawTuft(c, s + 3, true); } },
    rock: { b: [-0.6, 0.75, 0.6], la: 1.9, d: drawRock },
    sign: { b: [-0.65, 0.7, 1.45], la: 2.3, d: function (c, s) { c.save(); c.scale(0.76, 0.76); drawSign(c, s); c.restore(); } },
    crow: { b: [-0.45, 0.45, 1.6], la: 2.5, d: drawCrowPost },
    trough: { b: [-1.05, 1.05, 0.8], la: 3.2, d: drawTrough },
    bale: { b: [-0.85, 1.0, 1.45], la: 3.3, d: drawBale },
    crate: { b: [-0.65, 0.65, 0.6], la: 1.95, d: drawCrate },
    scare: { b: [-1.0, 1.0, 2.2], la: 3.4, d: drawScarecrow },
    bush: { b: [-0.95, 0.95, 1.2], la: 1.95, d: function (c, s) { drawBush(c, 1.6, 1.1, s, null); } },
    berry: { b: [-0.8, 0.8, 1.1], la: 1.95, d: function (c, s) { drawBush(c, 1.3, 1.0, s, SC.rose); } },
    oak: { b: [-2.6, 2.7, 5.4], la: 5.5, d: function (c, s) { drawTree(c, 5.2, 4.8, s, null, 2); } },
    birch: { b: [-1.5, 1.6, 4.3], la: 3.6, d: function (c, s) { drawTree(c, 4.1, 2.6, s, null, 0, '#79B052', '#5A9440', '#A5D474'); } },
    appleT: { b: [-1.6, 1.7, 3.7], la: 3.3, d: function (c, s) { drawTree(c, 3.5, 2.8, s, SC.apple, 0); } },
    pearT: { b: [-1.4, 1.5, 3.5], la: 3.3, d: function (c, s) { drawTree(c, 3.3, 2.4, s, SC.pear, 0); } },
    linden: { b: [-1.9, 2.0, 4.7], la: 4.5, d: function (c, s) { drawTree(c, 4.5, 3.4, s, null, 0); } },
    poplar: { b: [-1.0, 1.1, 6.6], la: 8, d: function (c, s) { drawTree(c, 6.4, 1.7, s, null, 1, '#6FA353', '#52853E', '#93C46B'); } },
    clump: { b: [-4.3, 4.5, 5.2], la: 11, d: function (c, s) { drawClump(c, s, false); } },
    clumpO: { b: [-4.3, 4.5, 5.2], la: 11, d: function (c, s) { drawClump(c, s + 2, true); } },
    hutF: { b: [-1.7, 2.3, 3.8], la: 5.2, d: drawHutF, bld: 'hut' },
    barnF: { b: [-3.2, 4.2, 5.2], la: 8, d: drawBarnF, bld: 'barn' },
    cotA: { b: [-2.5, 3.5, 5.0], la: 5.8, d: function (c) { drawCotF(c, 0); }, bld: 'cot' },
    cotB: { b: [-2.5, 3.5, 5.0], la: 5.8, d: function (c) { drawCotF(c, 1); }, bld: 'cot' },
    cotC: { b: [-2.5, 3.5, 5.0], la: 5.8, d: function (c) { drawCotF(c, 2); }, bld: 'cot' },
    cotD: { b: [-2.5, 3.5, 5.0], la: 5.8, d: function (c) { drawCotF(c, 3); }, bld: 'cot' },
    shedF: { b: [-1.5, 2.0, 2.8], la: 4.2, d: drawShedF, bld: 'shed' },
    /* osvědčené kusy ze starých kulis (kreslí se bez zkosení = karta) */
    rose: { b: [-0.6, 0.6, 1.05], la: 1.95, old: 'rose' }, sunfl: { b: [-0.55, 0.55, 1.95], la: 1.95, old: 'sunfl' }, hive: { b: [-0.5, 0.5, 0.95], la: 1.95, old: 'hive' },
    lamp: { b: [-0.35, 0.35, 2.85], la: 1.95, old: 'lamp' }, mailbox: { b: [-0.3, 0.3, 1.35], la: 1.95, old: 'mailbox' }, bench: { b: [-0.8, 0.8, 1.1], la: 1.95, old: 'bench', shy: 0.3 },
    well: { b: [-0.95, 0.95, 2.2], la: 3.4, old: 'well', shy: 0.25 }, hay: { b: [-1.15, 1.15, 1.8], la: 3.4, old: 'hay' }, hens: { b: [-0.75, 0.75, 0.75], la: 1.95, old: 'hens' },
    laundry: { b: [-1.2, 1.2, 2.0], la: 3.3, old: 'laundry' }, catFence: { b: [-1.1, 1.1, 1.6], la: 3.3, old: 'catFence' }, mill: { b: [-2.6, 2.6, 7.2], la: 9, old: 'mill' }
  };
  function drawCard(c, kind, seed) {
    var K = CARD[kind];
    c.lineJoin = 'round'; c.lineCap = 'round';
    if (K.old) { viewShear(0, K.shy || 0); drawBill(c, K.old, seed); return; }
    K.d(c, seed);
  }

  /* ======================================================================
     10) POSTAVY — kočka (zezadu, utíká), babička (zezadu za Missi; zepředu na úvodu a na konci), hromádka s kytičkou
     ====================================================================== */
  var KC = { fur: '#E59A55', furD: '#C47432', furL: '#F6C894', white: '#FFF3E4', line: '#3E2C26', pink: '#F2A0A8', eye: '#3E7A3A' };
  /* babička zezadu: velká postava u spodního okraje; arm = 0..1 (koště nahoře → švih) */
  var LC = { scarf: '#3F78B8', scarfD: '#2C5687', dot: '#FFFFFF', hair: '#D9D4CF', hairD: '#B8B1AA', cardi: '#9C7DB8', cardiD: '#7A5E96', skin: '#F2C7A6', skinD: '#D9A07E', apron: '#F6EFE2', apronD: '#E4D6C0', broom: '#C99A5A', broomD: '#9C7440', straw: '#E8C35E', strawD: '#C79A3A', line: '#3E2C26', glass: '#6E7FA0', red: '#D8403A', mouth: '#7A2E3A', shoe: '#5A3F33', skirt: '#5E6E8A' };
  function drawLadyBack(c, arm) {
    var C = LC; c.lineJoin = 'round'; c.lineCap = 'round'; c.lineWidth = 0.025; c.strokeStyle = C.line;
    /* koště (za hlavou, švih) */
    c.save(); c.translate(0.32, 1.05); c.rotate(-0.5 + arm * 1.3);
    c.beginPath(); c.rect(-0.025, 0, 0.05, 0.95); c.fillStyle = C.broom; c.fill(); c.stroke();
    c.beginPath(); c.moveTo(-0.08, 0.92); c.lineTo(0.08, 0.92); c.lineTo(0.2, 1.38); c.quadraticCurveTo(0, 1.45, -0.2, 1.38); c.closePath(); c.fillStyle = C.straw; c.fill(); c.stroke();
    c.strokeStyle = C.strawD; c.lineWidth = 0.015; c.beginPath(); for (var i = 0; i < 6; i++) { c.moveTo(-0.05 + i * 0.02, 0.97); c.lineTo(-0.15 + i * 0.06, 1.38); } c.stroke();
    c.fillStyle = C.red; c.beginPath(); c.rect(-0.09, 0.9, 0.18, 0.06); c.fill(); c.lineWidth = 0.02; c.strokeStyle = C.line; c.stroke();
    c.restore();
    c.lineWidth = 0.025; c.strokeStyle = C.line;
    /* ruka s koštětem */
    c.beginPath(); c.moveTo(0.28, 0.8); c.quadraticCurveTo(0.42, 0.95, 0.34, 1.1); c.lineWidth = 0.13; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
    c.beginPath(); ell(c, 0.33, 1.1, 0.06, 0.055, 0); c.fillStyle = C.skin; c.fill(); c.lineWidth = 0.02; c.strokeStyle = C.line; c.stroke();
    /* trup (svetr), tkanice zástěry, sukně */
    c.beginPath(); c.moveTo(-0.34, 0); c.quadraticCurveTo(-0.38, 0.55, -0.27, 0.82); c.quadraticCurveTo(0, 0.92, 0.27, 0.82); c.quadraticCurveTo(0.38, 0.55, 0.34, 0); c.closePath(); c.fillStyle = C.cardi; c.fill(); c.lineWidth = 0.025; c.strokeStyle = C.line; c.stroke();
    c.strokeStyle = C.cardiD; c.lineWidth = 0.015; c.beginPath(); for (i = 0; i < 4; i++) { c.moveTo(-0.3 + i * 0.03, 0.1 + i * 0.15); c.quadraticCurveTo(0, 0.14 + i * 0.16, 0.3 - i * 0.03, 0.1 + i * 0.15); } c.stroke();
    c.beginPath(); c.moveTo(-0.33, 0.28); c.quadraticCurveTo(0, 0.24, 0.33, 0.28); c.lineWidth = 0.04; c.strokeStyle = C.apron; c.stroke();
    c.beginPath(); c.moveTo(0, 0.26); c.quadraticCurveTo(-0.1, 0.18, -0.12, 0.05); c.moveTo(0, 0.26); c.quadraticCurveTo(0.1, 0.18, 0.1, 0.03); c.lineWidth = 0.03; c.stroke();
    c.beginPath(); ell(c, -0.05, 0.27, 0.05, 0.03, 0.3); ell(c, 0.05, 0.27, 0.05, 0.03, -0.3); c.fillStyle = C.apron; c.fill(); c.lineWidth = 0.012; c.strokeStyle = C.apronD; c.stroke();
    /* druhá ruka (pumpuje) */
    c.beginPath(); c.moveTo(-0.3, 0.75); c.quadraticCurveTo(-0.45, 0.55 - arm * 0.1, -0.38, 0.38); c.lineWidth = 0.13; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
    /* hlava: šátek se zavázaným uzlem pod bradou (zezadu cípy), drdol */
    c.beginPath(); ell(c, 0, 1.0, 0.2, 0.21, 0); c.fillStyle = C.scarf; c.fill(); c.lineWidth = 0.025; c.strokeStyle = C.line; c.stroke();
    c.fillStyle = C.dot; c.beginPath(); dots(c, 0, 1.02, 0.17, 0.17, 14, 0.016, 5); c.fill();
    c.beginPath(); c.moveTo(-0.06, 0.83); c.lineTo(-0.16, 0.68); c.lineTo(-0.02, 0.72); c.closePath(); c.moveTo(0.06, 0.83); c.lineTo(0.15, 0.66); c.lineTo(0.03, 0.71); c.closePath(); c.fillStyle = C.scarfD; c.fill(); c.stroke();
    c.beginPath(); ell(c, 0, 0.84, 0.13, 0.05, 0); c.fillStyle = C.hair; c.fill(); c.stroke();
  }
  /* babička zepředu: mode 0 = křičí s koštětem nahoře, 1 = hrozí prstem (fin = úhel prstu) */
  function drawLadyFront(c, mode, fin) {
    var C = LC; c.lineJoin = 'round'; c.lineCap = 'round';
    function ln(w) { c.lineWidth = w || 0.025; c.strokeStyle = C.line; c.stroke(); }
    /* nohy, boty */
    c.beginPath(); c.rect(-0.16, 0.0, 0.1, 0.35); c.rect(0.06, 0.0, 0.1, 0.35); c.fillStyle = '#E8D3C0'; c.fill(); ln();
    c.beginPath(); ell(c, -0.13, 0.02, 0.1, 0.045, 0); ell(c, 0.13, 0.02, 0.1, 0.045, 0); c.fillStyle = C.shoe; c.fill(); ln();
    /* sukně + zástěra s kytkami */
    c.beginPath(); c.moveTo(-0.3, 0.3); c.lineTo(-0.24, 0.85); c.lineTo(0.24, 0.85); c.lineTo(0.3, 0.3); c.quadraticCurveTo(0, 0.25, -0.3, 0.3); c.fillStyle = C.skirt; c.fill(); ln();
    c.beginPath(); c.moveTo(-0.19, 0.34); c.lineTo(-0.16, 0.85); c.lineTo(0.16, 0.85); c.lineTo(0.19, 0.34); c.quadraticCurveTo(0, 0.3, -0.19, 0.34); c.fillStyle = C.apron; c.fill(); ln(0.018);
    for (var i = 0; i < 5; i++) { var fx = -0.1 + (i % 3) * 0.1, fy = 0.45 + Math.floor(i / 3) * 0.17 + (i % 2) * 0.05; c.fillStyle = SC.fl[i % 5 === 1 ? 0 : i % 5]; c.beginPath(); for (var q = 0; q < 5; q++) { var a = q * 1.2566; ell(c, fx + Math.cos(a) * 0.018, fy + Math.sin(a) * 0.018, 0.015, 0.015, 0); } c.fill(); }
    /* svetr */
    c.beginPath(); c.moveTo(-0.26, 0.82); c.quadraticCurveTo(-0.3, 1.15, -0.2, 1.24); c.quadraticCurveTo(0, 1.3, 0.2, 1.24); c.quadraticCurveTo(0.3, 1.15, 0.26, 0.82); c.closePath(); c.fillStyle = C.cardi; c.fill(); ln();
    c.fillStyle = C.cardiD; c.beginPath(); for (i = 0; i < 3; i++) ell(c, 0, 0.92 + i * 0.1, 0.018, 0.018, 0); c.fill();
    /* ruce */
    if (mode === 0) {
      /* koště nad hlavou v pravé ruce (z našeho pohledu vlevo), druhá ruka v bok */
      c.save(); c.translate(-0.34, 1.52); c.rotate(0.35 + (fin || 0) * 0.25);
      c.beginPath(); c.rect(-0.025, -0.5, 0.05, 0.95); c.fillStyle = C.broom; c.fill(); ln();
      c.beginPath(); c.moveTo(-0.08, 0.42); c.lineTo(0.08, 0.42); c.lineTo(0.22, 0.85); c.quadraticCurveTo(0, 0.92, -0.22, 0.85); c.closePath(); c.fillStyle = C.straw; c.fill(); ln();
      c.strokeStyle = C.strawD; c.lineWidth = 0.014; c.beginPath(); for (i = 0; i < 6; i++) { c.moveTo(-0.05 + i * 0.02, 0.47); c.lineTo(-0.16 + i * 0.065, 0.86); } c.stroke();
      c.restore();
      c.beginPath(); c.moveTo(-0.22, 1.18); c.quadraticCurveTo(-0.38, 1.3, -0.36, 1.5); c.lineWidth = 0.13; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
      c.beginPath(); ell(c, -0.35, 1.52, 0.06, 0.06, 0); c.fillStyle = C.skin; c.fill(); ln(0.02);
      c.beginPath(); c.moveTo(0.22, 1.18); c.quadraticCurveTo(0.42, 1.0, 0.26, 0.86); c.lineWidth = 0.13; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
    } else {
      /* ruka v bok + zdvižený ukazováček (kývá se) */
      c.beginPath(); c.moveTo(-0.22, 1.18); c.quadraticCurveTo(-0.42, 1.0, -0.26, 0.86); c.lineWidth = 0.13; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
      c.beginPath(); c.moveTo(0.22, 1.18); c.quadraticCurveTo(0.38, 1.25, 0.36, 1.42); c.lineWidth = 0.13; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.09; c.strokeStyle = C.cardi; c.stroke();
      c.save(); c.translate(0.36, 1.45); c.rotate(fin || 0);
      c.beginPath(); ell(c, 0, 0, 0.06, 0.055, 0); c.fillStyle = C.skin; c.fill(); ln(0.02);
      c.beginPath(); c.rect(-0.016, 0.03, 0.032, 0.13); c.fill(); ln(0.018); c.beginPath(); ell(c, 0, 0.16, 0.016, 0.016, 0); c.fill();
      c.restore();
    }
    /* hlava */
    c.beginPath(); ell(c, 0, 1.45, 0.17, 0.19, 0); c.fillStyle = C.skin; c.fill(); ln();
    c.fillStyle = '#F2A0A8'; c.globalAlpha = 0.6; c.beginPath(); ell(c, -0.1, 1.38, 0.04, 0.025, 0); ell(c, 0.1, 1.38, 0.04, 0.025, 0); c.fill(); c.globalAlpha = 1;
    /* brýle, oči, obočí (zlobivé), pusa */
    c.lineWidth = 0.015; c.strokeStyle = C.glass; c.beginPath(); ell(c, -0.065, 1.47, 0.05, 0.04, 0); ell(c, 0.065, 1.47, 0.05, 0.04, 0); c.moveTo(-0.015, 1.47); c.lineTo(0.015, 1.47); c.stroke();
    c.fillStyle = C.line; c.beginPath(); ell(c, -0.065, 1.47, 0.014, 0.017, 0); ell(c, 0.065, 1.47, 0.014, 0.017, 0); c.fill();
    c.beginPath(); c.moveTo(-0.11, 1.54); c.lineTo(-0.03, 1.52); c.moveTo(0.11, 1.54); c.lineTo(0.03, 1.52); c.lineWidth = 0.02; c.strokeStyle = C.hairD; c.stroke();
    c.beginPath(); ell(c, 0, 1.4, 0.022, 0.03, 0); c.fillStyle = C.skinD; c.fill();
    if (mode === 0) { c.beginPath(); ell(c, 0, 1.32, 0.05, 0.045, 0); c.fillStyle = C.mouth; c.fill(); ln(0.015); }
    else { c.beginPath(); c.moveTo(-0.04, 1.32); c.quadraticCurveTo(0, 1.3, 0.04, 1.32); c.lineWidth = 0.018; c.strokeStyle = C.line; c.stroke(); }
    /* šátek */
    c.beginPath(); c.moveTo(-0.2, 1.36); c.quadraticCurveTo(-0.24, 1.72, 0, 1.7); c.quadraticCurveTo(0.24, 1.72, 0.2, 1.36); c.quadraticCurveTo(0.17, 1.6, 0, 1.6); c.quadraticCurveTo(-0.17, 1.6, -0.2, 1.36); c.closePath(); c.fillStyle = C.scarf; c.fill(); ln();
    c.fillStyle = C.dot; c.beginPath(); dots(c, 0, 1.66, 0.17, 0.04, 9, 0.014, 4); c.fill();
    c.fillStyle = C.hair; c.beginPath(); ell(c, -0.13, 1.55, 0.04, 0.05, 0.3); ell(c, 0.13, 1.55, 0.04, 0.05, -0.3); c.fill();
    c.beginPath(); c.moveTo(-0.05, 1.27); c.lineTo(-0.12, 1.18); c.lineTo(0, 1.24); c.lineTo(0.12, 1.18); c.lineTo(0.05, 1.27); c.closePath(); c.fillStyle = C.scarfD; c.fill(); ln(0.015);
  }
  /* kočka z boku (sedí / skáče), dívá se k nám */
  function drawCatSide(c, pose) {
    var C = KC; c.lineJoin = 'round'; c.lineCap = 'round';
    function ln() { c.lineWidth = 0.022; c.strokeStyle = C.line; c.stroke(); }
    if (pose === 0) {
      c.beginPath(); c.moveTo(-0.16, 0.02); c.quadraticCurveTo(-0.3, 0.1, -0.28, 0.32); c.quadraticCurveTo(-0.22, 0.42, -0.3, 0.5); c.lineWidth = 0.06; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.035; c.strokeStyle = C.fur; c.stroke();
      c.beginPath(); ell(c, -0.04, 0.16, 0.14, 0.16, 0); c.fillStyle = C.fur; c.fill(); ln();
      c.beginPath(); ell(c, 0.05, 0.12, 0.05, 0.12, 0); c.fillStyle = C.white; c.fill();
      c.beginPath(); ell(c, 0.05, 0.36, 0.1, 0.09, 0); c.fillStyle = C.fur; c.fill(); ln();
    } else {
      c.beginPath(); c.moveTo(-0.25, 0.18); c.quadraticCurveTo(-0.45, 0.3, -0.5, 0.45); c.lineWidth = 0.06; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.035; c.strokeStyle = C.fur; c.stroke();
      c.beginPath(); c.moveTo(0.12, 0.12); c.lineTo(0.32, 0.02); c.moveTo(-0.18, 0.12); c.lineTo(-0.38, 0.04); c.lineWidth = 0.06; c.strokeStyle = C.line; c.stroke(); c.lineWidth = 0.035; c.strokeStyle = C.fur; c.stroke();
      c.beginPath(); ell(c, -0.03, 0.17, 0.24, 0.09, 0.05); c.fillStyle = C.fur; c.fill(); ln();
      c.beginPath(); ell(c, 0.2, 0.25, 0.09, 0.08, 0); c.fillStyle = C.fur; c.fill(); ln();
    }
    var hx = pose === 0 ? 0.05 : 0.2, hy = pose === 0 ? 0.36 : 0.25;
    c.fillStyle = C.fur; for (var sd = -1; sd <= 1; sd += 2) { c.beginPath(); c.moveTo(hx + sd * 0.07, hy + 0.04); c.lineTo(hx + sd * 0.06, hy + 0.13); c.lineTo(hx + sd * 0.01, hy + 0.07); c.closePath(); c.fill(); ln(); }
    c.fillStyle = C.eye; c.beginPath(); ell(c, hx - 0.035, hy + 0.01, 0.018, 0.022, 0); ell(c, hx + 0.035, hy + 0.01, 0.018, 0.022, 0); c.fill();
    c.fillStyle = C.line; c.beginPath(); ell(c, hx - 0.035, hy + 0.01, 0.006, 0.016, 0); ell(c, hx + 0.035, hy + 0.01, 0.006, 0.016, 0); c.fill();
    c.fillStyle = C.pink; c.beginPath(); ell(c, hx, hy - 0.03, 0.014, 0.01, 0); c.fill();
    c.strokeStyle = C.furD; c.lineWidth = 0.015; c.beginPath(); c.moveTo(hx - 0.04, hy + 0.06); c.lineTo(hx - 0.02, hy + 0.04); c.moveTo(hx + 0.04, hy + 0.06); c.lineTo(hx + 0.02, hy + 0.04); c.stroke();
  }
  /* hromádka s kytičkou (decentně) */
  function drawPile(c) {
    var L = OCOL.line; c.lineJoin = 'round';
    c.fillStyle = 'rgba(43,30,34,0.18)'; c.beginPath(); ell(c, 0, 0.0, 0.16, 0.035, 0); c.fill();
    c.beginPath(); ell(c, 0, 0.04, 0.12, 0.045, 0); ell(c, 0.005, 0.085, 0.085, 0.035, 0); ell(c, 0.01, 0.12, 0.05, 0.026, 0); c.moveTo(0.01, 0.14); c.quadraticCurveTo(0.03, 0.18, 0.045, 0.165);
    c.lineWidth = 0.018; c.strokeStyle = L; c.stroke(); c.fillStyle = '#8A5A3A'; c.fill();
    c.fillStyle = '#B07A50'; c.beginPath(); ell(c, -0.04, 0.06, 0.03, 0.01, 0); ell(c, -0.02, 0.1, 0.022, 0.008, 0); c.fill();
    /* kytička */
    c.beginPath(); c.moveTo(0.2, 0); c.quadraticCurveTo(0.21, 0.1, 0.2, 0.2); c.lineWidth = 0.014; c.strokeStyle = '#4E8F3A'; c.stroke();
    c.fillStyle = '#5E9A44'; c.beginPath(); ell(c, 0.23, 0.07, 0.03, 0.012, 0.6); c.fill();
    c.fillStyle = '#FFFFFF'; c.beginPath(); for (var q = 0; q < 7; q++) { var a = q * 0.8976; ell(c, 0.2 + Math.cos(a) * 0.028, 0.2 + Math.sin(a) * 0.028, 0.018, 0.01, a); } c.fill(); c.lineWidth = 0.006; c.strokeStyle = L; c.stroke();
    c.fillStyle = '#F2C744'; c.beginPath(); ell(c, 0.2, 0.2, 0.012, 0.012, 0); c.fill();
  }

  /* ======================================================================
     11) PENĚŽENKA, ŠATNÍK, VYLEPŠENÍ, DENNÍ ÚKOLY (čisté funkce + ukládání)
     ====================================================================== */
  /* ceny: běžný běh (~600–1000 m) dá ~80–150 míčků a 1–3 kostičky → první šátek po 2–3 bězích, plášť za ~2 týdny */
  var SHOP = [
    { id: 'band-red', slot: 'neck', val: 'red', name: 'Šátek červený', b: 250, k: 0 },
    { id: 'band-blue', slot: 'neck', val: 'blue', name: 'Šátek modrý', b: 400, k: 0 },
    { id: 'band-green', slot: 'neck', val: 'green', name: 'Šátek zelený', b: 550, k: 1 },
    { id: 'band-yellow', slot: 'neck', val: 'yellow', name: 'Šátek žlutý', b: 700, k: 2 },
    { id: 'bow', slot: 'head', val: 'bow', name: 'Mašle s puntíky', b: 900, k: 3 },
    { id: 'glasses', slot: 'face', val: 'glasses', name: 'Sluneční brýle', b: 1300, k: 5 },
    { id: 'crown', slot: 'head', val: 'crown', name: 'Věneček z kytek', b: 1800, k: 8 },
    { id: 'santa', slot: 'head', val: 'santa', name: 'Čepice Santa', b: 2400, k: 12 },
    { id: 'raincoat', slot: 'body', val: 'raincoat', name: 'Pláštěnka', b: 3200, k: 18 },
    { id: 'cape', slot: 'body', val: 'cape', name: 'Superhrdinský plášť', b: 5000, k: 30 }
  ];
  var UPG = [
    { id: 'mag', name: 'Magnet', icon: '🧲', base: 8, per: 1.6, txt: 'přitáhne míčky ze všech pruhů' },
    { id: 'shield', name: 'Štít', icon: '🛡️', base: 14, per: 3, txt: 'jeden náraz zdarma' },
    { id: 'x2', name: '2× míčky', icon: '✨', base: 10, per: 2, txt: 'dvojnásobek míčků' },
    { id: 'zoom', name: 'Zoomies', icon: '⚡', base: 3.2, per: 0.6, txt: 'sprint, nic ji nezastaví' }
  ];
  var UPG_COST = [[300, 0], [700, 2], [1400, 5], [2600, 9], [4200, 15]];
  function upgDur(u, lvl) { return Math.round((u.base + u.per * lvl) * 10) / 10; }
  /* denní úkoly: 3 na den, deterministicky podle data */
  var GOALS = [
    { id: 'balls', txt: 'Posbírej {n} míčků', n: [50, 80, 120], r: [90, 0] },
    { id: 'clean', txt: 'Uběhni {n} m bez nárazu', n: [300, 500, 800], r: [100, 1] },
    { id: 'dist', txt: 'Uběhni dnes celkem {n} m', n: [1500, 2500, 4000], r: [120, 1] },
    { id: 'run', txt: 'Doběhni v jednom běhu {n} m', n: [600, 900, 1300], r: [110, 1] },
    { id: 'jumps', txt: 'Skoč {n}×', n: [30, 50, 80], r: [70, 0] },
    { id: 'slides', txt: 'Podklouzni {n}×', n: [20, 35, 55], r: [70, 0] },
    { id: 'bones', txt: 'Najdi {n} kostičky', n: [2, 3, 5], r: [60, 2] },
    { id: 'cats', txt: 'Skoro chyť kočku {n}×', n: [2, 4, 6], r: [100, 1] },
    { id: 'power', txt: 'Seber {n} vylepšení', n: [2, 4, 6], r: [80, 1] },
    { id: 'near', txt: 'Uteč o fous {n}× („Těsně!")', n: [3, 6, 10], r: [80, 1] }
  ];
  function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
  function goalsFor(day) {
    var seed = 0; for (var i = 0; i < day.length; i++) seed = (seed * 31 + day.charCodeAt(i)) | 0;
    var r = rng32(seed), pool = GOALS.slice(), out = [];
    for (var k = 0; k < 3; k++) { var j = Math.floor(r() * pool.length), g = pool.splice(j, 1)[0], lv = Math.floor(r() * 3); out.push({ id: g.id, n: g.n[lv], txt: g.txt.replace('{n}', g.n[lv]), rb: g.r[0] + lv * 30, rk: g.r[1] + (lv === 2 ? 1 : 0) }); }
    return out;
  }
  /* výsledek běhu → přírůstek do úkolů (kumulativní vs. nejlepší v jednom běhu) */
  function goalValue(id, run, cur) {
    switch (id) {
      case 'balls': return cur + run.balls; case 'dist': return cur + run.dist; case 'jumps': return cur + run.jumps; case 'slides': return cur + run.slides;
      case 'bones': return cur + run.bones; case 'cats': return cur + run.cats; case 'power': return cur + run.powers; case 'near': return cur + run.near;
      case 'clean': return Math.max(cur, run.clean); case 'run': return Math.max(cur, run.dist);
    }
    return cur;
  }
  function newSave() { return { v: 1, rev: 0, balls: 0, bones: 0, owned: {}, eq: { head: '', face: '', neck: '', body: '' }, up: { mag: 0, shield: 0, x2: 0, zoom: 0 }, goals: { day: '', p: [0, 0, 0], done: [0, 0, 0] }, runs: 0, total: 0, hints: {}, banked: { id: '', b: 0, k: 0 } }; }
  function normSave(s) {
    var d = newSave(); if (!s || typeof s !== 'object') return d;
    for (var k in d) if (s[k] === undefined || s[k] === null || typeof s[k] !== typeof d[k]) s[k] = d[k];
    s.balls = Math.max(0, s.balls | 0); s.bones = Math.max(0, s.bones | 0);
    for (var e in d.eq) if (typeof s.eq[e] !== 'string') s.eq[e] = '';
    for (var u in d.up) s.up[u] = Math.max(0, Math.min(5, s.up[u] | 0));
    if (!s.goals.p || s.goals.p.length !== 3) s.goals = d.goals;
    return s;
  }
  function outfitOf(save) { var o = { head: save.eq.head, face: save.eq.face, neck: save.eq.neck, body: save.eq.body }; return (o.head || o.face || o.neck || o.body) ? o : null; }

  /* ======================================================================
     ROZHRANÍ PRO TESTY V NODE (tools_utek/*.js)
     ====================================================================== */
  var CORE = { DT: DT, V0: V0, V1: V1, speedAt: speedAt, TJ: TJ, JV: JV, GRAV: GRAV, TSL: TSL, TLANE: TLANE, KIND: KIND, LOW: LOW, HIGH: HIGH, BLOCK: BLOCK,
    M_GAME: M_GAME, M_BOT: M_BOT, Body: Body, Cfg: Cfg, input: input, step: step, scoreOf: scoreOf, rng32: rng32, World: World, Gen: Gen, Bot: Bot, UNLOCK: UNLOCK,
    art: { view3: view3, MB: MB, Pose: Pose, drawFrontSit: drawFrontSit, drawMissiRear: drawMissiRear, FACE_RED: FACE_RED, drawCat2: drawCat2, MC2: MC2, CARD: CARD, drawCard: drawCard },
    EV: { JUMP: EV_JUMP, SLIDE: EV_SLIDE, LAND: EV_LAND, HIT: EV_HIT, CAUGHT: EV_CAUGHT, NEAR: EV_NEAR, CAT: EV_CAT, BUMP: EV_BUMP } };
  if (typeof window === 'undefined' || !window.TukGames) { if (typeof module !== 'undefined') module.exports = CORE; return; }
  if (window.TukGames._core) { window.TukGames._core(CORE); return; }

  /* ======================================================================
     12) HRA (mount)
     ====================================================================== */
  var CONF = ['#BE4668', '#3F6C8F', '#E8B23A', '#4E8F6B', '#F2A28B', '#7A6AA8'];
  var DZM = 6.5;                                   /* hloubka Missi před kamerou (m) */
  var DZB = [4.2, 5.4, 7, 9, 11.7, 15.2, 19.8, 25.7, 33.4, 43.4, 56, 72];   /* hloubky košů velikostí spritů */
  var SNOW = new Date().getMonth() === 11;
  var DC = [0, 0, 0], DCM = [0, 0, 0, 0, 0, 0], DRAW_CAP = 74, JUMP_VIS = 0.72, GBANDS = 5, GBE = [0, 0.28, 0.5, 0.69, 0.86, 1];
  var DRAW_FAR = 62, ITEM_FAR = 27, RUN_N = 18, JUMP_N = 12, SLIDE_N = 6, STUM_N = 8, STAND_N = 6, CROUCH_N = 2, GK_N = 24;
  var FAIL_LINES = ['Babička tě chytila!', 'Mám tě, ty jedna!', 'A je to — chycená!'];
  function nf(n) { n = Math.max(0, Math.floor(n)); var s = String(n); return s.length > 3 ? s.slice(0, s.length - 3) + ' ' + s.slice(s.length - 3) : s; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function easeIO(t) { t = t < 0 ? 0 : t > 1 ? 1 : t; return t * t * (3 - 2 * t); }
  function bucketOf(dz) { var b = 0; while (b < DZB.length - 1 && DZB[b + 1] <= dz) b++; return b; }

  TukGames.registerSolo({
    id: 'utek', name: 'Missi na útěku', icon: '🐾',
    blurb: 'Missi utíká babičce a honí kočku. Uhýbej, skákej, podkluzuj.',
    rules: 'Táhni prstem doleva/doprava = jiný pruh, nahoru (nebo ťukni) = skok, dolů = podklouznutí; ve vzduchu dolů = střemhlav k zemi.\nPrvní náraz = zakopnutí a babička je hned za Missi. Druhý, dokud je blízko = chycená.\nMíčky a kostičky se ukládají — v Šatníku za ně koupíš oblečky a vylepšení.\nSkóre = uběhnuté metry + malý bonus za sbírání.',
    unit: 'm',
    mount: function (stage, api, info0) {
      var ui = api.ui, el = ui.el, info = info0, me = info0.me, other = info0.other, gone = false;
      var DEV = /[?&]dev\b/.test(location.search);
      var KEY = 'tuk:utek:' + me;
      /* ---------------- uložená data ---------------- */
      var save = newSave(), saves = 0, storeWrites = 0;
      try { var raw = localStorage.getItem(KEY); if (raw) save = normSave(JSON.parse(raw)); } catch (e) { save = newSave(); }
      function persist() {
        save.rev++; saves++;
        try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {}
        if (api.store && api.store.set) { try { storeWrites++; Promise.resolve(api.store.set('save', JSON.parse(JSON.stringify(save)))).catch(function () {}); } catch (e) {} }
      }
      if (api.store && api.store.get) {
        try {
          Promise.resolve(api.store.get('save')).then(function (v) {
            if (gone || !v || typeof v !== 'object') { if (!gone && save.rev > 0) persist(); return; }
            var s2 = normSave(v); if (s2.rev > save.rev && mode !== 'run') { save = s2; try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} applyOutfit(); refreshMeta(); }
            else if (save.rev > s2.rev) persist();
          }).catch(function () {});
        } catch (e) {}
      }
      function checkDay() { var d = dayKey(); if (save.goals.day !== d) { save.goals = { day: d, p: [0, 0, 0], done: [0, 0, 0] }; } return goalsFor(d); }
      var goals = checkDay();
      function cfgNow() { var c2 = new Cfg(); c2.mag = upgDur(UPG[0], save.up.mag); c2.shield = upgDur(UPG[1], save.up.shield); c2.x2 = upgDur(UPG[2], save.up.x2); c2.zoom = upgDur(UPG[3], save.up.zoom); return c2; }

      /* ---------------- DOM ---------------- */
      var F_SER = 'Fraunces,Georgia,serif', F_SANS = 'Inter,system-ui,sans-serif';
      var root = el('div', { style: 'position:absolute;inset:0;overflow:hidden;font-family:' + F_SANS + ';touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;background:#CFE6F0' });
      var cv = el('canvas', { style: 'position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:none', 'aria-label': 'Missi na útěku — táhni prstem' });
      var c = cv.getContext('2d', { alpha: false });
      var pill = 'background:rgba(255,255,255,.86);border:1px solid #EFE2DC;border-radius:999px;';
      var hud = el('div', { style: 'position:absolute;left:0;right:0;top:0;padding:10px 12px 0;display:flex;justify-content:space-between;align-items:flex-start;gap:8px;pointer-events:none;opacity:0;transition:opacity .25s' });
      var distBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-start;gap:5px;min-width:0' });
      var distEl = el('div', { 'data-dist': '', style: 'font:600 clamp(24px,7.5cqmin,42px)/1 ' + F_SER + ';color:#2B1E22;background:rgba(255,255,255,.86);border:1px solid #EFE2DC;border-radius:16px;padding:5px 12px 6px;font-variant-numeric:tabular-nums;box-shadow:0 6px 16px -12px rgba(43,30,34,.6)' });
      var distNum = el('span', { text: '0' }); distEl.appendChild(distNum); distEl.appendChild(el('span', { style: 'font:600 .45em ' + F_SANS + ';color:#6E595F;margin-left:3px', text: 'm' }));
      function chipEl(ic, attr) { var n = el('span', { text: '0' }), o = { style: 'display:flex;align-items:center;gap:5px;font:600 13px/1 ' + F_SANS + ';color:#2B1E22;' + pill + 'padding:4px 9px' }; if (attr) o[attr] = ''; return { box: el('div', o, [ic, n]), n: n }; }
      function ballIc(sz) { return el('span', { style: 'flex:none;width:' + sz + 'px;height:' + sz + 'px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#F0F7A8,#D4E157 55%,#AFC03A);box-shadow:inset 0 0 0 1px rgba(62,44,38,.4)' }); }
      function boneIc(sz) { return el('span', { style: 'flex:none;font-size:' + sz + 'px;line-height:1', text: '🦴' }); }
      var ballChip = chipEl(ballIc(12), 'data-hud-balls'), boneChip = chipEl(boneIc(12), 'data-hud-bones');
      var lootRow = el('div', { style: 'display:flex;gap:6px' }, [ballChip.box, boneChip.box]);
      var powRow = el('div', { style: 'display:flex;flex-direction:column;gap:4px' });
      var POWS = [['mag', '🧲', '#E25A5A'], ['shield', '🛡️', '#E8B23A'], ['x2', '✨', '#4E8F6B'], ['zoom', '⚡', '#3F78B8'], ['sq', '🔔', '#F07AA0']].map(function (p) {
        var bar = el('div', { style: 'position:absolute;left:0;top:0;bottom:0;width:100%;background:' + p[2] + ';opacity:.85;transform-origin:left center' });
        var sec = el('span', { style: 'min-width:22px;text-align:right;font:700 12px/1 ' + F_SANS + ';color:#2B1E22;font-variant-numeric:tabular-nums', text: '' });
        var box = el('div', { 'data-pow': p[0], style: 'display:none;align-items:center;gap:6px;font:600 12px/1 ' + F_SANS + ';' + pill + 'padding:4px 9px 4px 6px;border-color:' + p[2] }, [el('span', { style: 'font-size:16px', text: p[1] }), el('div', { style: 'position:relative;width:64px;height:8px;border-radius:4px;background:#EFE2DC;overflow:hidden' }, [bar]), sec]);
        powRow.appendChild(box); return { id: p[0], box: box, bar: bar, sec: sec, s: -1, q: -1, on: false };
      });
      distBox.appendChild(distEl); distBox.appendChild(lootRow); distBox.appendChild(powRow);
      var recBox = el('div', { style: 'display:flex;flex-direction:column;align-items:flex-end;gap:5px' }), recChips = {};
      ['teri', 'miki'].forEach(function (r) {
        var t = el('span', { text: '' }), b2 = el('div', { 'data-rec': r, style: 'display:none;align-items:center;gap:6px;font:600 12px/1 ' + F_SANS + ';color:' + ui.color(r) + ';' + pill + 'padding:5px 10px' }, [el('span', { style: 'width:8px;height:8px;border-radius:50%;background:' + ui.color(r) }), t]);
        recChips[r] = { box: b2, t: t }; recBox.appendChild(b2);
      });
      hud.appendChild(distBox); hud.appendChild(recBox);
      var banner = el('div', { style: 'position:absolute;left:50%;top:27%;transform:translate(-50%,-50%);pointer-events:none;opacity:0;white-space:nowrap;background:#2B1E22;color:#FFE7A8;border-radius:18px;padding:9px 18px;font:600 clamp(17px,5cqmin,24px)/1.15 ' + F_SER + ';box-shadow:0 14px 30px -12px rgba(43,30,34,.6)' });
      var countEl = el('div', { style: 'position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);pointer-events:none;display:none;font:600 clamp(46px,16cqmin,84px)/1 ' + F_SER + ';color:#2B1E22;text-shadow:0 2px 0 #fff,0 0 18px rgba(255,255,255,.9)' });
      var skipEl = el('button', { 'data-skip': '', style: 'all:unset;position:absolute;right:10px;bottom:10px;display:none;cursor:pointer;min-height:44px;padding:0 16px;display:none;align-items:center;font:600 14px ' + F_SANS + ';color:#2B1E22;' + pill, text: 'Přeskočit ›' });
      var styleEl = el('style', { text: '@keyframes utPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}@keyframes utPop{0%{transform:translate(-50%,-50%) scale(.6);opacity:0}15%{transform:translate(-50%,-50%) scale(1.08);opacity:1}25%{transform:translate(-50%,-50%) scale(1)}80%{opacity:1}100%{opacity:0;transform:translate(-50%,-62%) scale(1)}}@keyframes utUp{0%{transform:translateY(14px);opacity:0}100%{transform:none;opacity:1}}' +
        '.ut-btn{all:unset;box-sizing:border-box;cursor:pointer;min-height:48px;display:flex;align-items:center;justify-content:center;gap:6px;border-radius:16px;font:600 15px ' + F_SANS + ';padding:0 14px;text-align:center;line-height:1.15}.ut-btn.p{background:#BE4668;color:#fff;box-shadow:0 10px 22px -12px rgba(143,47,76,.85)}.ut-btn.s{background:#fff;color:#8F2F4C;border:1px solid #EFE2DC}.ut-btn[disabled]{opacity:.45;cursor:default}' +
        '.ut-card{pointer-events:auto;box-sizing:border-box;background:#FAF5EF;border:1px solid #EFE2DC;border-radius:22px;box-shadow:0 18px 40px -18px rgba(43,30,34,.55);cursor:default;animation:utUp .3s cubic-bezier(.2,.8,.2,1)}' +
        '.ut-g{display:flex;align-items:center;gap:8px;font:500 12.5px/1.25 ' + F_SANS + ';color:#2B1E22}.ut-g .bar{flex:none;width:52px;height:6px;border-radius:3px;background:#EFE2DC;overflow:hidden}.ut-g .bar i{display:block;height:100%;background:#4E8F6B}' });
      var hintArrow = el('div', { style: 'font:700 26px/1 ' + F_SANS + ';color:#BE4668;animation:utPulse .8s ease-in-out infinite', text: '↑' }), hintTxt = el('div', { style: 'font:600 14px ' + F_SANS + ';color:#2B1E22', text: '' });
      var hintEl = el('div', { 'data-hint': '', style: 'position:absolute;left:50%;bottom:8px;transform:translate(-50%,0);display:none;flex-direction:row;align-items:center;gap:8px;white-space:nowrap;pointer-events:none;' + pill + 'border-radius:16px;padding:6px 12px' }, [hintArrow, hintTxt]);
      root.appendChild(styleEl); root.appendChild(cv); root.appendChild(hud); root.appendChild(banner); root.appendChild(countEl); root.appendChild(skipEl); root.appendChild(hintEl);
      var startWrap = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px;box-sizing:border-box;pointer-events:none' });
      var cardWrap = el('div', { style: 'position:absolute;inset:0;display:none;align-items:flex-end;justify-content:center;padding:10px;box-sizing:border-box;pointer-events:none' });
      var shopWrap = el('div', { style: 'position:absolute;inset:0;display:none;background:#FAF5EF;pointer-events:auto;overflow:hidden' });
      root.appendChild(startWrap); root.appendChild(cardWrap); root.appendChild(shopWrap);
      stage.appendChild(root);

      /* ---------------- rozložení a projekce ---------------- */
      var W = 0, H = 0, dpr = 1, dpr0 = 0, dprK = 1, sizeGen = 0;
      var CAM_F = 0.6, CAM_UP = 0.3, CAM_DIP = 0.16;   /* kamera: podíl bočního sledování Missi, zdvih při skoku, pokles při podklouznutí (m) */
      var LP = { yBot: 600, lane: 100, hz: 150, feet: 480, camH: 2.6, F: 500, cx: 195, gx0: 0, gx1: 390, gk: 1, yNear: 300, wide: false, Z: 1, pan: 0 };
      function layout() {
        var w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return false;
        if (!dpr0) dpr0 = Math.min(window.devicePixelRatio || 1, 2);
        var nd = dpr0 * dprK, changed = w !== W || h !== H;
        W = w; H = h; dpr = nd;
        cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
        if (changed) {
          var wide = W / H > 1.45;
          /* kamera jako v Subway Surfers: výš a dál za Missi (nohy ~82 % výšky), víc cesty před ní */
          LP.wide = wide; LP.lane = Math.min(W * 0.265, H * (wide ? 0.215 : 0.185), 160);
          LP.hz = Math.round(H * (wide ? 0.25 : 0.27)); LP.feet = Math.round(H * (wide ? 0.83 : 0.82));
          LP.camH = (LP.feet - LP.hz) / LP.lane; LP.F = LP.lane * DZM; LP.cx = W / 2;
          LP.yBot = Math.ceil(LP.hz + (H + 1 - LP.hz) / (1 - CAM_DIP / LP.camH - 0.01));   /* zem sahá pod okraj: kamera při podklouznutí klesá */
          var mg = CAM_F * LP.lane * (LP.yBot - LP.hz) / (LP.feet - LP.hz) * 1.1 + W * 0.04; LP.gx0 = -mg; LP.gx1 = W + mg;
          LP.yNear = LP.hz + LP.camH * LP.F / 13.5;
          var px = (LP.gx1 - LP.gx0) * (LP.yBot - LP.yNear); LP.gk = Math.min(dpr0, 1.25, Math.sqrt(330000 / px));
          sizeGen++; invalidate();
        }
        cardWrap.style.justifyContent = LP.wide ? 'flex-end' : 'center'; cardWrap.style.alignItems = LP.wide ? 'center' : 'flex-end';
        return true;
      }
      var ro = new ResizeObserver(function () { if (layout() && !raf && !gone) raf = requestAnimationFrame(frame); });
      ro.observe(stage);

      /* ---------------- sprity (stavba jen mimo běh) ---------------- */
      function Spr() { this.cv = null; this.ax = 0; this.ay = 0; this.k = 1; this.w = 0; this.h = 0; }
      function mkSpr(sp, x0, x1, y0, y1, k, fn) {
        if (!sp) sp = new Spr(); if (!sp.cv) sp.cv = document.createElement('canvas');
        var w = Math.max(2, Math.ceil((x1 - x0) * k) + 2), h = Math.max(2, Math.ceil((y1 - y0) * k) + 2);
        if (sp.cv.width !== w || sp.cv.height !== h) { sp.cv.width = w; sp.cv.height = h; }
        var q = sp.cv.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, w, h);
        q.setTransform(k, 0, 0, -k, -x0 * k + 1, y1 * k + 1); fn(q);
        sp.ax = -x0 * k + 1; sp.ay = y1 * k + 1; sp.k = k; sp.w = w; sp.h = h; builds++; if (mode === 'run') buildsRun++;
        return sp;
      }
      var builds = 0, buildsRun = 0, jobs = [], jobGen = -1, ready = false, missiGen = -1;
      var SKY = [null, null, null], BACK = [null, null, null], GT = null, GFAR = null, GFR = [], MS = [], OBS = {}, BILL = {}, ITM = {}, CAT = [], LADY = [], MISC = {};
      function invalidate() { jobGen = -1; ready = false; }
      function queueAll() {
        jobs.length = 0; jobGen = sizeGen;
        jobs.push(buildMisc); for (var t = 0; t < 3; t++) jobs.push(buildSky.bind(null, t)); for (t = 0; t < 3; t++) jobs.push(buildBack.bind(null, t));
        jobs.push(buildGroundTable); jobs.push(buildGroundFar); for (var g = 0; g < GK_N; g++) jobs.push(buildGround.bind(null, g));
        queueMissi();
        Object.keys(KIND).forEach(function (k) { jobs.push(buildObs.bind(null, k, 0)); jobs.push(buildObs.bind(null, k, 1)); });
        Object.keys(CARD).forEach(function (k) { jobs.push(buildCard.bind(null, k)); });
        Object.keys(ITEMS).forEach(function (k) { jobs.push(buildItem.bind(null, k)); });
        jobs.push(buildCat); jobs.push(buildLady); jobs.push(buildPairs);
      }
      function queueMissi() { for (var i = 0; i < MS_TOTAL; i += 3) { var f = buildMs.bind(null, i, Math.min(MS_TOTAL, i + 3)); f.isMs = true; jobs.push(f); } missiGen = sizeGen * 100 + outfitGen; }
      function pump(budget) {
        if (jobGen !== sizeGen) queueAll();
        var t0 = performance.now();
        while (jobs.length && (budget < 0 || performance.now() - t0 < budget)) jobs.shift()();
        ready = jobs.length === 0;
        return ready;
      }
      /* drobnosti: stín, prach, jiskry, konfety, číslice +1, rychlostní čáry, tónování */
      function buildMisc() {
        var k = dpr0;
        MISC.shadow = mkSpr(MISC.shadow, -1, 1, -0.3, 0.3, 64, function (q) { var g = q.createRadialGradient(0, 0, 0.05, 0, 0, 1); g.addColorStop(0, 'rgba(43,30,34,0.5)'); g.addColorStop(0.6, 'rgba(43,30,34,0.3)'); g.addColorStop(1, 'rgba(43,30,34,0)'); q.scale(1, 0.3); q.fillStyle = g; q.beginPath(); q.arc(0, 0, 1, 0, 6.2832); q.fill(); });
        MISC.dust = mkSpr(MISC.dust, -1, 1, -1, 1, 24, function (q) { q.fillStyle = '#E8D8BC'; q.beginPath(); ell(q, -0.3, 0, 0.6, 0.55, 0); ell(q, 0.35, 0.15, 0.55, 0.5, 0); ell(q, 0.1, -0.3, 0.5, 0.45, 0); q.fill(); });
        MISC.spark = mkSpr(MISC.spark, -1, 1, -1, 1, 24, function (q) { q.fillStyle = '#FFE7A8'; q.beginPath(); star(q, 0, 0, 1, 0.25); q.fill(); q.fillStyle = '#FFFFFF'; q.beginPath(); star(q, 0, 0, 0.5, 0.15); q.fill(); });
        MISC.drop = mkSpr(MISC.drop, -1, 1, -1, 1, 16, function (q) { q.fillStyle = '#BFE3F2'; q.beginPath(); ell(q, 0, 0, 0.8, 0.8, 0); q.fill(); });
        MISC.conf = []; for (var i = 0; i < CONF.length; i++) MISC.conf.push(mkSpr(null, -1, 1, -0.5, 0.5, 8, function (q) { q.fillStyle = CONF[i]; q.fillRect(-1, -0.5, 2, 1); }));
        MISC.streak = mkSpr(MISC.streak, -1, 1, -0.05, 0.05, 60, function (q) { var g = q.createLinearGradient(-1, 0, 1, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.7, 'rgba(255,255,255,0.85)'); g.addColorStop(1, 'rgba(255,255,255,0)'); q.fillStyle = g; q.fillRect(-1, -0.05, 2, 0.1); });
        MISC.px = mkSpr(MISC.px, 0, 1, 0, 1, 2, function (q) { q.fillStyle = '#fff'; q.fillRect(0, 0, 1, 1); });
        MISC.tintW = mkSpr(MISC.tintW, 0, 1, 0, 1, 2, function (q) { q.fillStyle = '#FF9A40'; q.fillRect(0, 0, 1, 1); });
        MISC.tintC = mkSpr(MISC.tintC, 0, 1, 0, 1, 2, function (q) { q.fillStyle = '#9CB8FF'; q.fillRect(0, 0, 1, 1); });
        MISC.vig = mkSpr(MISC.vig, -1, 1, -1, 1, 64, function (q) { var g = q.createRadialGradient(0, 0, 0.55, 0, 0, 1.45); g.addColorStop(0, 'rgba(190,70,104,0)'); g.addColorStop(1, 'rgba(190,70,104,0.75)'); q.fillStyle = g; q.fillRect(-1, -1, 2, 2); });
        MISC.glow = mkSpr(MISC.glow, -1, 1, -1, 1, 48, function (q) { var g = q.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, 'rgba(255,226,122,0.95)'); g.addColorStop(0.5, 'rgba(255,214,90,0.5)'); g.addColorStop(1, 'rgba(255,214,90,0)'); q.fillStyle = g; q.fillRect(-1, -1, 2, 2); });
        MISC.flag = {};
        /* sezónní vrstva: v prosinci padá sníh (jedna dlaždice přes celou plochu, kreslí se 2×) */
        if (SNOW) MISC.snow = mkSpr(MISC.snow, 0, W, -H, 0, Math.min(dpr0, 1.5), function (q) {
          q.setTransform(Math.min(dpr0, 1.5), 0, 0, Math.min(dpr0, 1.5), 1, 1);
          for (var i = 0; i < 46; i++) { var r = 1.2 + hash(i, 301) * 2.4, x = hash(i, 302) * W, y = hash(i, 303) * H; q.globalAlpha = 0.55 + 0.4 * hash(i, 304); q.fillStyle = '#FFFFFF'; q.beginPath(); q.arc(x, y, r, 0, 6.2832); q.fill(); }
        });
        var TXT = ['+1', '+2', '+5', '+10', '+20', '+25', 'Těsně!', '+3'];
        MISC.txt = {};
        TXT.forEach(function (t) {
          var cvT = document.createElement('canvas'), q = cvT.getContext('2d'), fs = Math.round(16 * k), font = '700 ' + fs + 'px Inter,system-ui,sans-serif';
          q.font = font; var tw = Math.ceil(q.measureText(t).width) + 8 * k; cvT.width = tw; cvT.height = Math.ceil(fs * 1.5);
          q.font = font; q.textAlign = 'center'; q.textBaseline = 'middle'; q.lineJoin = 'round'; q.lineWidth = 4 * k; q.strokeStyle = '#FFFFFF'; q.strokeText(t, tw / 2, cvT.height / 2); q.fillStyle = t === 'Těsně!' ? '#3F6C8F' : '#8F2F4C'; q.fillText(t, tw / 2, cvT.height / 2);
          MISC.txt[t] = { cv: cvT, w: tw / k, h: cvT.height / k }; builds++;
        });
      }
      /* obloha: ráno / poledne / zlatá hodina */
      var SKYC = [['#B9D8F0', '#DDEBF2', '#FBEBDA', '#FFF2D0', 0.62], ['#86BFE8', '#B5DAF0', '#EEF3E6', '#FFF6D8', 0.8], ['#8FB0DA', '#F0D3B0', '#FFD9A0', '#FFC870', 0.42]];
      function buildSky(t) {
        var top = 0, bot = LP.hz + 4, x0 = -W * 0.2, x1 = W * 1.2, k = Math.min(dpr0, 1);
        SKY[t] = mkSpr(SKY[t], x0, x1, -bot, -top, k, function (q) {
          q.setTransform(k, 0, 0, k, -x0 * k + 1, 1);
          var C = SKYC[t], g = q.createLinearGradient(0, 0, 0, bot); g.addColorStop(0, C[0]); g.addColorStop(0.6, C[1]); g.addColorStop(1, C[2]);
          q.fillStyle = g; q.fillRect(x0, 0, x1 - x0, bot);
          var sx = W * 0.72, sy = LP.hz * (1 - C[4]) + 18, r = Math.max(16, LP.lane * 0.3);
          q.fillStyle = 'rgba(255,248,220,0.25)'; q.beginPath(); q.arc(sx, sy, r * 2.2, 0, 6.2832); q.fill();
          q.fillStyle = 'rgba(255,248,220,0.4)'; q.beginPath(); q.arc(sx, sy, r * 1.5, 0, 6.2832); q.fill();
          q.fillStyle = C[3]; q.beginPath(); q.arc(sx, sy, r, 0, 6.2832); q.fill();
          q.fillStyle = 'rgba(255,255,255,0.88)';
          for (var i = 0; i < 6; i++) { var cx2 = x0 + (x1 - x0) * hash(i, 51 + t), cy = LP.hz * (0.12 + hash(i, 52) * 0.45), cs = LP.lane * (0.25 + hash(i, 53) * 0.25); q.beginPath(); q.arc(cx2, cy, cs, 0, 6.2832); q.arc(cx2 + cs * 0.9, cy + cs * 0.2, cs * 0.75, 0, 6.2832); q.arc(cx2 - cs * 0.9, cy + cs * 0.25, cs * 0.7, 0, 6.2832); q.arc(cx2 + cs * 0.2, cy + cs * 0.35, cs * 0.8, 0, 6.2832); q.fill(); }
        });
        SKY[t].css = 1 / k; SKY[t].top = 0;
      }
      /* pozadí na obzoru podle úseku: kopce + siluety (zahrádky: stromy, náves: střechy a kostel, sad: řady stromů a větrník) */
      function buildBack(t) {
        var x0 = -W * 0.2, x1 = W * 1.2, hb = Math.max(40, LP.hz * 0.5), k = Math.min(dpr0, 1);
        BACK[t] = mkSpr(BACK[t], x0, x1, -LP.hz - 3, -LP.hz + hb, k, function (q) {
          q.setTransform(k, 0, 0, k, -x0 * k + 1, (hb) * k + 1); q.translate(0, -LP.hz);   /* y dolů, obzor = LP.hz */
          var hz = LP.hz, i, x, u = LP.lane * 0.14;
          function hy(x, amp, base, sd) { return hz - base - amp * (0.55 * Math.sin(x * 0.011 + sd) + 0.3 * Math.sin(x * 0.027 + sd * 2) + 0.15 * Math.sin(x * 0.07 + sd)); }
          function hills(col, amp, base, sd) { q.fillStyle = col; q.beginPath(); q.moveTo(x0, hz + 3); for (x = x0; x <= x1; x += 6) q.lineTo(x, hy(x, amp, base, sd)); q.lineTo(x1, hz + 3); q.closePath(); q.fill(); }
          hills('#B7C9D6', hb * 0.34, hb * 0.46, 1 + t); hills('#A3C0A6', hb * 0.2, hb * 0.32, 5 + t);
          /* zvlněné pastviny s políčky a mezemi */
          var mA = hb * 0.13, mB = hb * 0.2, mS = 3 + t * 2;
          q.save(); hills('#A6C987', mA, mB, mS); q.clip();
          var PC = ['#B8D592', '#9BC27B', '#CFDD9A', '#93BC74', '#C2D98F'];
          for (i = 0; i < 16; i++) { x = x0 + (x1 - x0) * (i + hash(i, 61 + t)) / 16; var py = hy(x, mA, mB, mS) + u * (0.6 + hash(i, 62 + t) * 1.6); q.fillStyle = PC[(i + t) % 5]; q.beginPath(); q.ellipse(x, py, u * (2.6 + hash(i, 63) * 2.6), u * (0.45 + hash(i, 64) * 0.5), (hash(i, 65) - 0.5) * 0.25, 0, 6.2832); q.fill(); }
          q.strokeStyle = '#7FA86A'; q.lineWidth = Math.max(1, u * 0.13); q.beginPath();
          for (i = 0; i < 7; i++) { x = x0 + (x1 - x0) * (i + hash(i, 66 + t)) / 7; q.moveTo(x, hy(x, mA, mB, mS) - 2); q.quadraticCurveTo(x + u * 2 * (hash(i, 67) - 0.5), hz - mB * 0.5, x + u * 5 * (hash(i, 68) - 0.5), hz + 2); }
          q.stroke(); q.restore();
          for (i = 0; i < 12; i++) { x = x0 + (x1 - x0) * hash(i, 5 + t); var r = u * (0.45 + hash(i, 6) * 0.5), ty = hy(x, mA, mB, mS) + u * hash(i, 7) * 0.8; q.fillStyle = i % 2 ? '#7FA569' : '#6E9A56'; q.beginPath(); q.arc(x, ty - r * 0.7, r, 0, 6.2832); q.arc(x + r * 0.9, ty - r * 0.5, r * 0.75, 0, 6.2832); q.fill(); }
          if (t === 0) {
            /* stáda v dálce: bílé tečky s tmavou hlavou */
            for (i = 0; i < 46; i++) {
              var gx = x0 + (x1 - x0) * hash(i >> 2, 70), sx2 = gx + (hash(i, 71) - 0.5) * u * 5, hy0 = hy(sx2, mA, mB, mS), sy2 = hy0 + 3 + (hz - 6 - hy0) * Math.min(1, Math.max(0, 0.15 + hash(i >> 2, 72) * 0.6 + (hash(i, 73) - 0.5) * 0.3)), sr = Math.max(1.3, u * 0.17);
              q.fillStyle = i % 9 === 4 ? '#5A4C46' : '#FBF8F1'; q.beginPath(); q.ellipse(sx2, sy2, sr * 1.35, sr, 0, 0, 6.2832); q.fill();
              q.fillStyle = '#3A302C'; q.beginPath(); q.arc(sx2 + (i % 2 ? 1 : -1) * sr * 1.3, sy2 - sr * 0.2, sr * 0.5, 0, 6.2832); q.fill();
            }
          }
          else if (t === 1) {
            for (i = 0; i < 9; i++) { x = x0 + (x1 - x0) * (i + 0.5) / 9 + (hash(i, 8) - 0.5) * 30; var hw = u * (1.6 + hash(i, 9)), hh = u * 1.2; q.fillStyle = '#E9D9C4'; q.fillRect(x - hw, hz - hh, hw * 2, hh + 2); q.fillStyle = '#C8705A'; q.beginPath(); q.moveTo(x - hw * 1.1, hz - hh); q.lineTo(x, hz - hh - hw * 0.8); q.lineTo(x + hw * 1.1, hz - hh); q.closePath(); q.fill(); }
            var cx3 = W * 0.38; q.fillStyle = '#EFE6D6'; q.fillRect(cx3 - u, hz - u * 5, u * 2, u * 5); q.fillStyle = '#5E7F6E'; q.beginPath(); q.moveTo(cx3 - u * 1.2, hz - u * 5); q.lineTo(cx3, hz - u * 8.5); q.lineTo(cx3 + u * 1.2, hz - u * 5); q.closePath(); q.fill(); q.fillStyle = '#B8863A'; q.beginPath(); q.arc(cx3, hz - u * 3.6, u * 0.5, 0, 6.2832); q.fill();
          } else {
            for (i = 0; i < 22; i++) { x = x0 + (x1 - x0) * i / 22; q.fillStyle = '#86A672'; q.beginPath(); q.arc(x, hz - u * 0.9, u * 0.9, 0, 6.2832); q.fill(); q.fillStyle = '#D8403A'; q.beginPath(); q.arc(x + u * 0.3, hz - u * 1.1, u * 0.12, 0, 6.2832); q.fill(); }
            var mx = W * 0.2; q.fillStyle = '#F2EBDF'; q.beginPath(); q.moveTo(mx - u, hz); q.lineTo(mx - u * 0.6, hz - u * 4); q.lineTo(mx + u * 0.6, hz - u * 4); q.lineTo(mx + u, hz); q.closePath(); q.fill();
            q.strokeStyle = '#8A7A6A'; q.lineWidth = Math.max(1.5, u * 0.18); q.beginPath(); for (i = 0; i < 4; i++) { var a = i * 1.5708 + 0.3; q.moveTo(mx, hz - u * 4); q.lineTo(mx + Math.cos(a) * u * 2.6, hz - u * 4 + Math.sin(a) * u * 2.6); } q.stroke();
          }
          q.fillStyle = '#9FC27E'; q.fillRect(x0, hz - 1, x1 - x0, 4);
        });
        BACK[t].css = 1 / k; BACK[t].top = LP.hz - hb;
      }
      /* zem: tabulka textury ve světě (statická část podle x + detail periodický v z), pak snímky fáze */
      var GT_X = 0, GT_DX = 0.025, GT_NZ = 96, GT_DZ = GPZ / 96, gBase = null, gDet = null, gCols = 0;
      function vnoise(x, z, s) { var xi = Math.floor(x), zi = Math.floor(z), fx = x - xi, fz = z - zi; fx = fx * fx * (3 - 2 * fx); fz = fz * fz * (3 - 2 * fz); var nzp = Math.round(GPZ / GT_DZ);
        var a = hash(xi & 4095, (zi % s + s) % s), b = hash((xi + 1) & 4095, (zi % s + s) % s), c2 = hash(xi & 4095, ((zi + 1) % s + s) % s), d = hash((xi + 1) & 4095, ((zi + 1) % s + s) % s);
        return a + (b - a) * fx + (c2 - a) * fz + (a - b - c2 + d) * fx * fz; }
      function buildGroundTable() {
        var dzB = LP.camH * LP.F / Math.max(1, LP.yNear - LP.hz), xm = Math.max(Math.abs(LP.gx0 - LP.cx), Math.abs(LP.gx1 - LP.cx)) * dzB / LP.F + 1;
        GT_X = Math.min(30, xm); gCols = Math.ceil(GT_X * 2 / GT_DX) + 2;
        gBase = new Float32Array(gCols * 3); gDet = new Float32Array(gCols * GT_NZ * 3);
        var o = [0, 0, 0], o2 = [0, 0, 0];
        for (var i = 0; i < gCols; i++) {
          var x = -GT_X + i * GT_DX; groundTex2(x, 0, 99, o); gBase[i * 3] = o[0]; gBase[i * 3 + 1] = o[1]; gBase[i * 3 + 2] = o[2];
          for (var j = 0; j < GT_NZ; j++) { groundTex2(x, j * GT_DZ, 0, o2); var p = (j * gCols + i) * 3; gDet[p] = o2[0] - o[0]; gDet[p + 1] = o2[1] - o[1]; gDet[p + 2] = o2[2] - o[2]; }
        }
        builds++;
      }
      /* jemný šum místo hash buněk: textura z groundTex, ale náhodné složky hladké */
      function groundTex2(x, zp, dz, out) {
        var ax = x < 0 ? -x : x, w = dz < 6 ? 1 : dz > 13 ? 0 : (13 - dz) / 7, nzs = Math.round(GPZ / 0.08), r, g, b;
        if (ax < ROADW) {
          r = 214; g = 190; b = 148;
          var lane = Math.abs(((x + 0.5) % 1 + 1) % 1 - 0.5), groove = Math.exp(-lane * lane / 0.002) * 0.1;
          r -= groove * 170; g -= groove * 160; b -= groove * 130;
          var rut = Math.abs(((x + 1.5) % 1 + 1) % 1 - 0.5); var rr = Math.exp(-(rut - 0.25) * (rut - 0.25) / 0.003) * 0.05; r -= rr * 120; g -= rr * 110; b -= rr * 90;
          var n = vnoise(x / 0.06, zp / 0.06, Math.round(GPZ / 0.06)) - 0.5, n2 = vnoise(x / 0.25 + 50, zp / 0.3, Math.round(GPZ / 0.3)) - 0.5;
          var band = Math.pow(Math.cos(zp / GPZ * 6.2832) * 0.5 + 0.5, 3);
          var peb = vnoise(x / 0.045 + 300, zp / 0.045, Math.round(GPZ / 0.045)); peb = peb > 0.78 ? (peb - 0.78) * 4.5 : 0;
          r += w * (n * 16 + n2 * 22 - band * 14 - peb * 40); g += w * (n * 14 + n2 * 20 - band * 13 - peb * 38); b += w * (n * 12 + n2 * 16 - band * 10 - peb * 30);
        } else if (ax < ROADW + 0.17) {
          var j2 = ((zp / 0.6) % 1 + 1) % 1, joint = Math.exp(-Math.min(j2, 1 - j2) * Math.min(j2, 1 - j2) / 0.0012), sh = (ax - ROADW) / 0.17;
          r = 200 - sh * 22; g = 194 - sh * 22; b = 184 - sh * 22; r -= joint * 46 * w; g -= joint * 46 * w; b -= joint * 46 * w;
        } else {
          var stripe = Math.floor((ax - ROADW - 0.17) / 0.9) % 2;
          r = stripe ? 140 : 127; g = stripe ? 192 : 179; b = stripe ? 92 : 82;
          var gn = vnoise(x / 0.05 + 900, zp / 0.05, Math.round(GPZ / 0.05)) - 0.5, gn2 = vnoise(x / 0.3 + 700, zp / 0.4, Math.round(GPZ / 0.4)) - 0.5;
          r += w * (gn * 26 + gn2 * 18); g += w * (gn * 26 + gn2 * 22); b += w * (gn * 14 + gn2 * 10);
          var fl = vnoise(x / 0.07 + 1300, zp / 0.07, Math.round(GPZ / 0.07));
          if (fl > 0.86 && w > 0) { var col = SC.fl[(Math.floor(x * 7 + zp * 3) % 5 + 5) % 5], cr = parseInt(col.slice(1, 3), 16), cg = parseInt(col.slice(3, 5), 16), cb = parseInt(col.slice(5, 7), 16), m = Math.min(1, (fl - 0.86) * 9) * w; r += (cr - r) * m; g += (cg - g) * m; b += (cb - b) * m; }
          if (ax < ROADW + 0.34) { var e = (ROADW + 0.34 - ax) / 0.17; r -= e * 20; g -= e * 16; b -= e * 12; }
        }
        out[0] = r; out[1] = g; out[2] = b;
      }
      function groundImg(sp, y0, y1, phaseZ, wOn, ovl) {
        var k = LP.gk, w = Math.ceil((LP.gx1 - LP.gx0) * k), h = Math.max(1, Math.ceil((y1 - y0) * k));
        if (!sp) sp = { cv: document.createElement('canvas'), y0: y0, k: k };
        if (sp.cv.width !== w || sp.cv.height !== h) { sp.cv.width = w; sp.cv.height = h; }
        var q = sp.cv.getContext('2d', ovl ? undefined : { alpha: false }), im = q.createImageData(w, h), D = im.data, F = LP.F, cH = LP.camH, cx = LP.cx, gx0 = LP.gx0, hz = LP.hz;
        for (var row = 0; row < h; row++) {
          var Y = y0 + (row + 0.5) / k, dz = cH * F / Math.max(0.5, Y - hz), z = phaseZ + dz, wz = wOn ? (dz < 6 ? 1 : dz > 13 ? 0 : (13 - dz) / 7) : 0;
          var zf = ((z % GPZ) + GPZ) % GPZ / GT_DZ, z0 = Math.floor(zf), fz = zf - z0, z1 = (z0 + 1) % GT_NZ; z0 = z0 % GT_NZ;
          var r0 = z0 * gCols * 3, r1 = z1 * gCols * 3, sc = dz / F / k / GT_DX, xb = ((gx0 + 0.5 / k - cx) * dz / F + GT_X) / GT_DX;
          /* mírné zesvětlení do dálky (vzdušná perspektiva) */
          var haze = dz > 8 ? Math.min(0.45, (dz - 8) / 70) : 0;
          for (var col = 0, p = row * w * 4; col < w; col++, p += 4) {
            var xf = xb + col * sc, xi = xf | 0; if (xi < 0) xi = 0; if (xi > gCols - 2) xi = gCols - 2; var fx = xf - xi; if (fx < 0) fx = 0; if (fx > 1) fx = 1;
            var i0 = xi * 3, i1 = i0 + 3, R = gBase[i0] + (gBase[i1] - gBase[i0]) * fx, G = gBase[i0 + 1] + (gBase[i1 + 1] - gBase[i0 + 1]) * fx, B = gBase[i0 + 2] + (gBase[i1 + 2] - gBase[i0 + 2]) * fx;
            if (wz > 0) {
              var a0 = r0 + i0, a1 = r1 + i0;
              var d0 = gDet[a0] + (gDet[a0 + 3] - gDet[a0]) * fx, d1 = gDet[a1] + (gDet[a1 + 3] - gDet[a1]) * fx; R += wz * (d0 + (d1 - d0) * fz);
              d0 = gDet[a0 + 1] + (gDet[a0 + 4] - gDet[a0 + 1]) * fx; d1 = gDet[a1 + 1] + (gDet[a1 + 4] - gDet[a1 + 1]) * fx; G += wz * (d0 + (d1 - d0) * fz);
              d0 = gDet[a0 + 2] + (gDet[a0 + 5] - gDet[a0 + 2]) * fx; d1 = gDet[a1 + 2] + (gDet[a1 + 5] - gDet[a1 + 2]) * fx; B += wz * (d0 + (d1 - d0) * fz);
            }
            if (haze) { R += (226 - R) * haze; G += (234 - G) * haze; B += (228 - B) * haze; }
            if (ovl) {
              /* jen detail jako průhledná vrstva: ztmavení = černá s alfou, zesvětlení = bílá, barevné (kytky) = barva */
              var b0 = gBase[i0] + (gBase[i1] - gBase[i0]) * fx, b1 = gBase[i0 + 1] + (gBase[i1 + 1] - gBase[i0 + 1]) * fx, b2 = gBase[i0 + 2] + (gBase[i1 + 2] - gBase[i0 + 2]) * fx;
              if (haze) { b0 += (226 - b0) * haze; b1 += (234 - b1) * haze; b2 += (228 - b2) * haze; }
              var e0 = R - b0, e1 = G - b1, e2 = B - b2, dm = (e0 + e1 + e2) / 3, ch = Math.max(Math.abs(e0 - dm), Math.abs(e1 - dm), Math.abs(e2 - dm)), bm = (b0 + b1 + b2) / 3;
              if (ch > 18) { D[p] = R; D[p + 1] = G; D[p + 2] = B; D[p + 3] = Math.min(255, ch * 6); }
              else if (dm < -0.6) { D[p] = 0; D[p + 1] = 0; D[p + 2] = 0; D[p + 3] = Math.min(255, -dm / bm * 255); }
              else if (dm > 0.6) { D[p] = 255; D[p + 1] = 255; D[p + 2] = 255; D[p + 3] = Math.min(255, dm / (255 - bm) * 255); }
              else D[p + 3] = 0;
              continue;
            }
            D[p] = R; D[p + 1] = G; D[p + 2] = B; D[p + 3] = 255;
          }
        }
        q.putImageData(im, 0, 0); sp.y0 = y0; sp.k = k; builds++; if (mode === 'run') buildsRun++;
        return sp;
      }
      function buildGroundFar() { GFAR = groundImg(GFAR, LP.hz, LP.yBot, 0, false, false); }       /* celá zem bez detailu (statická) */
      function buildGround(i) { GFR[i] = groundImg(GFR[i], LP.yNear, LP.yBot, i * GPZ / GK_N, true, true); }   /* detail (průhledný) jen blízko */
      /* Missi: snímky (běh ×3 natočení, skok, podklouznutí, zakopnutí, stání) */
      var MS_RUN = 0, MS_JUMP = RUN_N * 3, MS_SLIDE = MS_JUMP + JUMP_N, MS_STUM = MS_SLIDE + SLIDE_N, MS_STAND = MS_STUM + STUM_N, MS_CROUCH = MS_STAND + STAND_N, MS_TOTAL = MS_CROUCH + CROUCH_N;
      function wideK() { return 1.12; }
      var outfit = outfitOf(save), outfitGen = 0, MSC = wideK();   /* Missi: 2D ilustrace zezadu; na telefonu ~27 % výšky plochy */
      function msArgs(i) {
        if (i < MS_JUMP) { var v = Math.floor(i / RUN_N); MA[0] = 0; MA[1] = (i % RUN_N) / RUN_N; MA[2] = 0; MA[3] = v === 1 ? -1 : v === 2 ? 1 : 0; }
        else if (i < MS_SLIDE) { MA[0] = 1; MA[1] = 0; MA[2] = (i - MS_JUMP) / (JUMP_N - 1); MA[3] = 0; }
        else if (i < MS_STUM) { MA[0] = 2; MA[1] = 0; MA[2] = (i - MS_SLIDE) / SLIDE_N; MA[3] = 0; }
        else if (i < MS_STAND) { MA[0] = 3; MA[1] = (i - MS_STUM) / STUM_N * 1.3; MA[2] = (i - MS_STUM) / (STUM_N - 1); MA[3] = 0; }
        else if (i < MS_CROUCH) { MA[0] = 4; MA[1] = (i - MS_STAND) / STAND_N; MA[2] = 0; MA[3] = 0; }
        else { MA[0] = 5; MA[1] = 0; MA[2] = i - MS_CROUCH; MA[3] = 0; }
      }
      var MA = [0, 0, 0, 0];
      function buildMs(a, b) {
        var k = LP.lane * dpr0 * MSC;
        for (var i = a; i < b; i++) { msArgs(i); MS[i] = mkSpr(MS[i], -0.62, 0.8, -0.1, 1.42, k, function (q) { drawMissiRear(q, MA[0], MA[1], MA[2], MA[3], outfit); }); }
      }
      /* překážky: koše hloubek × (střední pruh, levý pruh; pravý = zrcadlo levého) */
      function buildObs(kind, side) {
        var B = OBOX[kind], d = KIND[kind].d, arr = OBS[kind] || (OBS[kind] = [[], []]);
        for (var b = 0; b < DZB.length; b++) {
          var dz = DZB[b], k = Math.min(LP.F / dz * Math.min(dpr0, 1.6), 900), shx = side ? 1 / dz : 0, shy = LP.camH / dz;
          var x0 = B[0] + Math.min(0, shx * d) - 0.05, x1 = B[1] + Math.max(0, shx * d) + 0.05 + (side ? 0.1 : 0), y1 = B[3] + shy * (d + 0.1);
          arr[side][b] = mkSpr(arr[side][b], x0, x1, B[2] - shy * 0.1, y1, k, function (q) { viewShear(shx, shy); drawObs(q, kind, 7); });
        }
      }
      function buildItem(kind) {
        var r = ITEMS[kind] + 0.05, arr = ITM[kind] || (ITM[kind] = []), nph = kind === 'ball' || kind === 'sq' ? 4 : 1;
        for (var b = 0; b < DZB.length; b++) {
          var k = Math.min(LP.F / DZB[b] * dpr0, 400); arr[b] = arr[b] || [];
          for (var p = 0; p < nph; p++) arr[b][p] = mkSpr(arr[b][p], -r, r, -r, r, k, function (q) { drawItem(q, kind, p / nph); });
        }
      }
      /* páry míčků (dva po sobě v pruhu) jako jeden sprite pro vzdálené řady — šetří kreslení */
      var PAIR_G = [1.5, 1.6, 1.7, 1.8], PAIR_MIN = 10, PAIRS = [];
      function buildPairs() {
        var r = ITEMS.ball + 0.05;
        for (var b = bucketOf(PAIR_MIN); b < DZB.length; b++) {
          PAIRS[b] = PAIRS[b] || [[], []];
          for (var side = 0; side < 2; side++) for (var g = 0; g < PAIR_G.length; g++) (function (b, side, g) {
            var dz = DZB[b], G = PAIR_G[g], shx = side ? 1 / dz : 0, shy = LP.camH / dz, k = Math.min(LP.F / dz * dpr0, 400), s2 = dz / (dz + G);
            /* kotva = bližší míček (0,0,0); vzdálenější v (0,0,G) zmenšený podle hloubky */
            PAIRS[b][side][g] = mkSpr(PAIRS[b][side][g], -r, r + shx * G * 1.1, -r, r + shy * G * 1.1, k, function (q) {
              var fx = shx * G * s2 * 0 + (side ? G / (dz + G) : 0), fy = LP.camH * G / (dz + G);
              q.save(); q.translate(fx, fy); q.scale(s2, s2); drawItem(q, 'ball', 0); q.restore();
              drawItem(q, 'ball', 0.25);
            });
          })(b, side, g);
        }
      }
      var CAT_B = [3.5, 6, 10, 16, 26, 42], CATSC = 1.3;
      function buildCat() {
        for (var b = 0; b < CAT_B.length; b++) {
          var k = Math.min(LP.F / CAT_B[b] * dpr0 * CATSC, 500); CAT[b] = CAT[b] || [];
          for (var f = 0; f < 9; f++) CAT[b][f] = mkSpr(CAT[b][f], -0.5, 0.5, -0.05, 0.72, k, function (q) { drawCat2(q, f / 8, f === 8 ? 1 : 0); });
        }
      }
      function buildLady() {
        var k = LP.lane * 1.1 * Math.min(dpr0, 1.5);
        for (var f = 0; f < 4; f++) LADY[f] = mkSpr(LADY[f], -0.62, 0.95, -0.05, 2.0, k, function (q) { drawLadyBack(q, f / 3); });
        LADY.shadow = mkSpr(LADY.shadow, -1, 1, -1, 1, 64, function (q) { var g = q.createRadialGradient(0, 0, 0.1, 0, 0, 1); g.addColorStop(0, 'rgba(43,30,34,0.55)'); g.addColorStop(1, 'rgba(43,30,34,0)'); q.fillStyle = g; q.beginPath(); q.ellipse(0, 0, 1, 1, 0, 0, 6.2832); q.fill(); });
      }
      function applyOutfit() { outfit = outfitOf(save); outfitGen++; if (jobGen === sizeGen) { for (var i = jobs.length - 1; i >= 0; i--) if (jobs[i].isMs) jobs.splice(i, 1); queueMissi(); ready = false; } portraitDirty = true; }

      /* ---------------- stav ---------------- */
      var mode = 'start', T = 0, raf = 0, lastNow = 0, acc = 0, manual = false, timeScale = 1;
      var Wd = null, G = null, b = new Body(), cfg = cfgNow(), seed = 0, nextSeed = null, runId = '', runT = 0;
      var submitted = false, submits = 0, result = null, finalScore = 0, failLine = '', overT = 0, earnSaved = 0, goalsDone = [];
      var gait = 0, turnT = 9, turnDir = 0, lean = 0, stumT = 9, landT = 9, jumpT = 9, catPh = 0, catGap = 26, catX = 0, catY = 0, catJump = -1, catLane = 1, ladyGap = 14, shake = 0, zoomFx = 0, camPan = 0;
      var FX = { wide: 1, tint: 1, bills: 1, ground: 1, back: 1 }, hintT = 0, snowOn = SNOW, slowAt = -9, slowT = 0, flashT = 0, speedCue = 0, combo = 0, hintOn = '', hintObs = null;
      var markers = [], celebrations = 0, introT = 0, introDone = false, endT = 0, countT = 0, nextMile = 250, lastBank = 0;
      function newRun() {
        seed = nextSeed !== null ? nextSeed : ((Math.random() * 2147483647) | 0); nextSeed = null;
        Wd = new World(); G = new Gen(seed); b = new Body(); cfg = cfgNow();
        while (G.z < 120) G.next(Wd);
        submitted = false; result = null; finalScore = 0; runT = 0; acc = 0; gait = 0; turnT = 9; lean = 0; stumT = 9; landT = 9; jumpT = 9;
        catGap = 26; catX = 0; catY = 0; catJump = -1; combo = 0; slowT = 0; flashT = 0; speedCue = 0; hintHide(); ladyGap = 14; shake = 0; zoomFx = 0; nextMile = 250; earnSaved = 0; goalsDone = []; endT = 0;
        runId = Date.now().toString(36) + Math.floor(Math.random() * 1e6).toString(36);
        for (var i = 0; i < PN; i++) pl[i] = 0; for (i = 0; i < FU.length; i++) FU[i].t = 9;
        buildMarkers(); hudUpdate(true);
      }
      function buildMarkers() {
        markers.length = 0;
        ['teri', 'miki'].forEach(function (r) { var v = info.best[r]; if (v !== null && v !== undefined && v > 0) markers.push({ who: r, rec: v, passed: false }); });
      }

      /* ---------------- vstup: tah (rozpozná se už během pohybu), ťuk = skok ---------------- */
      var sw = { id: -1, x: 0, y: 0, t: 0, fired: false };
      function inUi(e) { var t = e.target; while (t && t !== root) { if (t.tagName === 'BUTTON' || t === startWrap.firstChild || t === shopWrap || (t.className && String(t.className).indexOf('ut-card') >= 0)) return true; t = t.parentNode; } return false; }
      function onDown(e) {
        if (gone || inUi(e)) return;
        if (e.cancelable) e.preventDefault();
        if (mode === 'intro') { skipIntro(); return; }
        if (mode === 'start') return;
        sw.id = e.pointerId; sw.x = e.clientX; sw.y = e.clientY; sw.t = performance.now(); sw.fired = false;
        if (mode === 'over' && T - overT > 0.5) { /* ťuk mimo kartu nic nedělá — karta má tlačítka */ }
      }
      function onMove(e) {
        if (e.pointerId !== sw.id || sw.fired) return;
        var dx = e.clientX - sw.x, dy = e.clientY - sw.y, ax = dx < 0 ? -dx : dx, ay = dy < 0 ? -dy : dy;
        if (ax < 18 && ay < 18) return;
        sw.fired = true; act(ax > ay ? (dx < 0 ? 1 : 2) : (dy < 0 ? 3 : 4));
      }
      function onUp(e) {
        if (e.pointerId !== sw.id) return; sw.id = -1;
        if (!sw.fired && performance.now() - sw.t < 350) act(3);
      }
      function onKey(e) {
        if (e.target && /INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) return;
        var a = e.key === 'ArrowLeft' ? 1 : e.key === 'ArrowRight' ? 2 : (e.key === 'ArrowUp' || e.key === ' ') ? 3 : e.key === 'ArrowDown' ? 4 : 0;
        if (!a || e.repeat) return; e.preventDefault();
        if (mode === 'intro') { skipIntro(); return; }
        act(a);
      }
      var acts = 0;
      function act(a) {
        if (mode !== 'run' || b.caught) return;
        acts++;
        var ev = input(b, a);
        if (ev & EV_LANE) { turnT = 0; turnDir = a === 1 ? -1 : 1; api.haptic(6); }
        if (ev & EV_WALL) { shake = 0.08; api.haptic(12); }
        if (ev & EV_JUMP) { jumpT = 0; dust(b.x, 4); }
        if (ev & EV_SLIDE) { dust(b.x, 5); }
      }
      root.addEventListener('pointerdown', onDown, { passive: false });
      window.addEventListener('pointermove', onMove, { passive: true }); window.addEventListener('pointerup', onUp); window.addEventListener('pointercancel', onUp);
      window.addEventListener('keydown', onKey);
      function onVis() {
        if (document.visibilityState === 'hidden') { if (mode === 'run' || mode === 'count') { mode = 'pause'; sw.id = -1; bank(false); } else if (mode === 'caught' || mode === 'over') bank(true); }
        else if (mode === 'pause') { mode = 'count'; countT = 1.8; lastNow = 0; }
      }
      function onHide() { if (mode === 'run' || mode === 'count' || mode === 'pause') bank(false); }
      document.addEventListener('visibilitychange', onVis); window.addEventListener('pagehide', onHide);

      /* ---------------- výdělek běhu: ukládá se průběžně (skrytí stránky) i na konci, nikdy dvakrát ---------------- */
      function bank(final) {
        if (!runId) return;
        var bb = b.balls, bk = b.bones;
        if (save.banked.id !== runId) save.banked = { id: runId, b: 0, k: 0 };
        var db = bb - save.banked.b, dk = bk - save.banked.k;
        if (db <= 0 && dk <= 0 && !final) return;
        save.balls += Math.max(0, db); save.bones += Math.max(0, dk); save.banked.b = bb; save.banked.k = bk;
        persist();
      }
      function finishRun() {
        if (submitted) return; submitted = true;
        finalScore = scoreOf(b);
        goals = checkDay();
        var run = { balls: b.balls, bones: b.bones, dist: Math.floor(b.z), clean: Math.floor(b.bestClean), jumps: b.jumps, slides: b.slides, cats: b.cats, powers: b.powers, near: b.near };
        goalsDone = [];
        for (var i = 0; i < 3; i++) {
          var g = goals[i], cur = save.goals.p[i], nv = goalValue(g.id, run, cur); save.goals.p[i] = nv;
          if (!save.goals.done[i] && nv >= g.n) { save.goals.done[i] = 1; save.balls += g.rb; save.bones += g.rk; goalsDone.push(g); }
        }
        save.runs++; save.total += Math.floor(b.z);
        bank(true); earnSaved++;
        runId = '';
        lastStats.fps = ST.n ? 1000 / (ST.sum / ST.n) : 0; lastStats.h50 = ST.h50; lastStats.dpr = dpr; lastStats.dr = ST.n ? ST.dsum / ST.n : 0; lastStats.drM = ST.dmax;
        if (finalScore <= 0) { result = { skipped: true }; return; }
        submits++;
        var rp; try { rp = api.submit(finalScore); } catch (e) { rp = Promise.resolve({ failed: true }); }
        Promise.resolve(rp).then(function (r) { if (gone) return; result = r || { failed: true }; info = api.info ? api.info() : info; if (mode === 'over') showCard(); hudUpdate(true); }, function () { if (gone) return; result = { failed: true }; if (mode === 'over') showCard(); });
      }

      /* ---------------- krok hry ---------------- */
      var autoOn = false, bot = null;
      function tick() {
        if (autoOn) { if (!bot || bot.W !== Wd) bot = new Bot(Wd); var a = bot.act(b); if (a) act(a); }
        var wasSl = b.slide > 0 && !b.air;
        var ev = step(b, Wd, M_GAME, cfg);
        if (wasSl && b.slide <= 0 && !b.air) { landT = 0; gait = Math.floor(gait) + 0.04; }   /* konec podklouznutí → přechodová póza */
        runT += DT; turnT += DT; stumT += DT; landT += DT; jumpT += DT;
        var v = speedAt(b.z) * b.vm;
        if (!b.air && b.slide <= 0) { var g0 = gait; gait += DT * (3.1 + 0.0365 * (v - V0));   /* cval: na startu 3,1 cyklu/s (dřív 2,8 = působilo zpomaleně), ve V1 stejně jako dřív */ if (Math.floor(g0 * 2) !== Math.floor(gait * 2) && Math.random() < 0.7) dust(b.x, 1); }
        if (ev & EV_LAND) { landT = 0; dust(b.x, 5); gait = Math.floor(gait) + 0.04; }   /* fáze cvalu navazuje na pózu dopadu (ocas vpravo) */
        if (ev & EV_JUMP) jumpT = 0;
        if (ev & EV_HIT) {
          if (ev & EV_CAUGHT) { startCaught(); return; }
          stumT = 0; shake = 0.25; api.haptic(30); for (var q = 0; q < 8; q++) emitW(2, b.x + (Math.random() - 0.5) * 0.6, 0.4 + Math.random() * 0.3, b.z + 0.5, (Math.random() - 0.5) * 3, 2 + Math.random() * 2, 0, 0.5, 0.14);
          banner0(ev & EV_BUMP ? 'Au! Bok!' : 'Zakopla! Babička je blízko!', '#BE4668', 1.3);
        }
        if (ev & EV_SHIELD) { banner0('Štít to vzal!', '#E8B23A', 1.0); api.haptic(15); for (q = 0; q < 10; q++) emitW(1, b.x, 0.5, b.z + 0.4, Math.cos(q) * 3, Math.sin(q) * 3 + 1, 0, 0.5, 0.12); }
        if (ev & EV_KNOCK) { shake = Math.max(shake, 0.08); }
        if (ev & EV_NEAR) { flyUpW(b.x, 1.0, b.z, 'Těsně!'); api.haptic(8); if (T - slowAt > 4) { slowAt = T; slowT = 0.2; flashT = 0.18; } }
        if (ev & EV_GOT) pickupFx();
        if (ev & EV_POWER) api.haptic(12);
        if (ev & EV_CAT) { catJump = 0; banner0('Skoro ji máš! +25', '#4E8F6B', 1.2); api.haptic(20); }
        var dist = Math.floor(b.z);
        if (dist >= nextMile) { banner0(nf(nextMile) + ' m!' + (speedAt(b.z) < V2 - 0.3 ? ' · rychleji!' : ''), '#3F6C8F', 1.1); nextMile += 250; confetti(14); api.haptic(10); speedCue = 0.9; }
        /* kombo: míčky sebrané v řadě bez vynechání */
        var I2 = Wd.items;
        for (var ci = b.j0; ci < I2.length; ci++) { var ib = I2[ci]; if (ib.z > b.z + 1) break; if (ib.k !== 'ball' || ib.cm) continue;
          if (ib.got) { ib.cm = 1; combo++; if (combo % 15 === 0) { b.bonus += 5; banner0('Kombo ×' + combo + '! +5', '#E8B23A', 0.9); api.haptic(10); } }
          else if (ib.z < b.z - 0.6) { ib.cm = 1; combo = 0; } }
        hintCheck();
        checkMarkers();
        if (G.z < b.z + 110) G.next(Wd);
        /* kočka: běží vpředu, před každou „skoro chycenou" zpomalí */
        var toCat = CAT_EVERY - ((b.z + CAT_OFF) % CAT_EVERY), tg = catJump >= 0 ? 34 : toCat < 38 ? 2.6 + toCat * 0.55 : 23;
        catGap += (tg - catGap) * Math.min(1, DT * (catJump >= 0 ? 0.6 : 4));
        catPh += DT * (2.6 + 0.12 * v);
        if (catJump >= 0) { catJump += DT; if (catJump > 1.4) catJump = -1; }
        /* babička: dojíždí, když je Missi „blízko" */
        var lt = b.close > 0 ? 1.15 + Math.sin(T * 3) * 0.12 : 14;
        ladyGap += (lt - ladyGap) * Math.min(1, DT * (b.close > 0 ? 2.5 : 0.7));
        if (b.zoom > 0) zoomFx = Math.min(1, zoomFx + DT * 3); else zoomFx = Math.max(0, zoomFx - DT * 2);
      }
      var MS_TXT = ['+1', '+2', '+5', '+10', '+20', '+3'];
      function pickupFx() {
        var I = Wd.items;
        for (var i = b.j0; i < I.length; i++) {
          var it = I[i]; if (it.z > b.z + 10) break; if (it.got && !it.fx) {
            it.fx = 1; it.gt = T; var x2 = b.x2 > 0;
            var txt = it.k === 'ball' ? (x2 ? '+2' : '+1') : it.k === 'gold' ? (x2 ? '+20' : '+10') : it.k === 'bone' ? '+5' : '+3';
            if (it.k !== 'ball' || Math.random() < 0.6) flyUpW(b.x + (b.x > 0.5 ? -0.55 : 0.55), 0.55, b.z + 0.6, txt);   /* číslo vedle Missi, ne přes hlavu */
            emitW(1, b.x + (it.lane - 1 - b.x) * 0.5, 0.12, b.z + 1.3, 0, 0.8, 1.5, 0.25, it.k === 'ball' ? 0.1 : 0.18);   /* jiskra před ní u země */
            if (it.k === 'bone' || it.k === 'gold') { banner0(it.k === 'bone' ? 'Kostička! 🦴' : 'Zlatý míček! +10', '#E8B23A', 1.0); api.haptic(15); }
            else if (it.k === 'sq') banner0('Pískací míček: 2× metry!', '#F07AA0', 1.1);
            else if (it.k === 'mag') banner0('Magnet!', '#E25A5A', 0.9); else if (it.k === 'shield') banner0('Štít!', '#E8B23A', 0.9);
            else if (it.k === 'x2') banner0('2× míčky!', '#4E8F6B', 0.9); else if (it.k === 'zoom') banner0('Zoomies!!', '#3F78B8', 1.0);
          }
        }
      }
      function checkMarkers() {
        var sc = scoreOf(b);
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i];
          if (!m.passed && sc > m.rec) {
            m.passed = true; celebrations++; confetti(22);
            if (m.who === other) { banner0('Předběhl' + (me === 'teri' ? 'a' : '') + ' jsi ' + (other === 'teri' ? 'Teri' : 'Mikiho') + '!', ui.color(other), 1.8); api.haptic(30); }
            else { banner0('Nový osobní rekord!', '#4E8F6B', 1.6); api.haptic(15); }
          }
        }
      }
      /* jednorázové nápovědy pro první překážky každého druhu (uloží se do profilu, podruhé se neukážou) */
      var HINTS = { 1: ['low', '↑', 'Táhni nahoru — přeskoč'], 2: ['high', '↓', 'Táhni dolů — podklouzni'], 3: ['block', '← →', 'Táhni do strany — uhni'] };
      function hintCheck() {
        if (!save.hints) save.hints = {};
        if (hintObs) { if (hintObs.passed || hintObs.hit || hintObs.z < b.z - 0.5 || T - hintT > 3.5 || (hintOn === 'block' && b.lane !== hintObs.lane)) { save.hints[hintOn] = 1; hintHide(); } return; }
        var O = Wd.obs;
        for (var i = b.i0; i < O.length; i++) { var o = O[i]; if (o.z > b.z + 18) break; if (o.z < b.z + 5 || o.lane !== b.lane || o.hit) continue;
          var Hh = HINTS[o.c]; if (!Hh || save.hints[Hh[0]]) continue;
          hintObs = o; hintT = T; hintOn = Hh[0]; hintArrow.textContent = Hh[1]; hintTxt.textContent = Hh[2]; hintEl.style.display = 'flex'; return; }
      }
      function hintHide() { hintObs = null; hintOn = ''; if (hintEl) hintEl.style.display = 'none'; }
      function banner0(text, col, dur) {
        banner.textContent = text; banner.style.background = col || '#2B1E22'; banner.style.color = col ? '#fff' : '#FFE7A8';
        banner.style.animation = 'none'; void banner.offsetWidth; banner.style.animation = 'utPop ' + (dur || 1.4) + 's ease forwards';
      }

      /* ---------------- částice (pevný pool) ---------------- */
      var PN = 72, px = new Float32Array(PN), py = new Float32Array(PN), pz = new Float32Array(PN), pvx = new Float32Array(PN), pvy = new Float32Array(PN), pvz = new Float32Array(PN), pl = new Float32Array(PN), pm = new Float32Array(PN), ps = new Float32Array(PN), pk = new Uint8Array(PN), pcol = new Uint8Array(PN), pHead = 0;
      /* kind: 0 prach, 1 jiskra, 2 hvězdička nárazu, 3 konfeta (obrazovka), 4 kapka */
      function emitW(kind, x, y, z, vx, vy, vz, life, size, col) { var i = pHead; pHead = (pHead + 1) % PN; px[i] = x; py[i] = y; pz[i] = z; pvx[i] = vx; pvy[i] = vy; pvz[i] = vz; pl[i] = life; pm[i] = life; ps[i] = size; pk[i] = kind; pcol[i] = col || 0; }
      function dust(x, n) { for (var i = 0; i < n; i++) emitW(0, x + (Math.random() - 0.5) * 0.4, 0.05, b.z - 0.25 + Math.random() * 0.2, (Math.random() - 0.5) * 1.2, 0.4 + Math.random() * 0.6, -1.5 - Math.random() * 2, 0.45, 0.12 + Math.random() * 0.1); }
      function confetti(n) { for (var i = 0; i < n; i++) emitW(3, W * (0.2 + Math.random() * 0.6), H * 0.28, 0, (Math.random() - 0.5) * 380, -150 - Math.random() * 260, Math.random() * 8, 1.4, 5 + Math.random() * 4, i % CONF.length); }
      function updParticles(dt) {
        for (var i = 0; i < PN; i++) {
          if (pl[i] <= 0) continue; pl[i] -= dt; var k = pk[i];
          px[i] += pvx[i] * dt; py[i] += pvy[i] * dt;
          if (k === 3) { pvy[i] += 420 * dt; pvx[i] *= 1 - dt * 1.2; pz[i] += pvz[i] * dt; }
          else { pz[i] += pvz[i] * dt; if (k === 0) { pvx[i] *= 1 - dt * 3; pvy[i] *= 1 - dt * 2; } else pvy[i] -= 9 * dt; }
        }
      }
      var FU = []; for (var fi = 0; fi < 10; fi++) FU.push({ x: 0, y: 0, z: 0, t: 9, txt: '+1' });
      function flyUpW(x, y, z, txt) { var o = FU[0]; for (var i = 1; i < FU.length; i++) if (FU[i].t > o.t) o = FU[i]; o.x = x; o.y = y; o.z = z; o.t = 0; o.txt = txt; }

      /* ---------------- vykreslení ---------------- */
      var camZ = 0, mxI = 0, myI = 0, mzI = 0;
      /* pomocné: projekce světa → obrazovka (css px, před zoomem) */
      var PX = 0, PY = 0, PK = 0;
      var camX = 0, camVX = 0, camY = 0, camVY = 0, camHe = 3;
      function proj(x, y, dz) { PK = LP.F / dz; PX = LP.cx + (x - camX) * PK; PY = LP.hz + (camHe - y) * PK; }
      /* kamera: kriticky tlumené sledování (bez překmitu) — do strany za Missi, nahoru při skoku, dolů při podklouznutí */
      function camStep(dt) {
        var on = mode === 'run' || mode === 'pause' || mode === 'count' || mode === 'caught' || mode === 'over';
        var tx = on ? CAM_F * b.x : 0, ty = on ? (b.air ? CAM_UP * Math.max(0, b.y) : b.slide > 0 ? -CAM_DIP : 0) : 0;
        if (dt > 0.05) dt = 0.05;
        var w = 13, d = camX - tx, e = Math.exp(-w * dt), tmp = (camVX + w * d) * dt; camVX = (camVX - w * tmp) * e; camX = tx + (d + tmp) * e;
        w = 11; d = camY - ty; e = Math.exp(-w * dt); tmp = (camVY + w * d) * dt; camVY = (camVY - w * tmp) * e; camY = ty + (d + tmp) * e;
        if (camY < -CAM_DIP) camY = -CAM_DIP;
      }
      /* finální transformace: zoom kolem úběžníku + posun kamery; vše v device px, zaokrouhleno */
      var Zf = 1, oX = 0, oY = 0;
      function sx(x) { return Math.round((x * Zf + oX) * dpr); }
      function sy(y) { return Math.round((y * Zf + oY) * dpr); }
      function blit(sp, X, Y, kw, mirror) {
        /* sp kotva → (X,Y) css; kw = požadovaných css px na metr */
        /* poloha se NEzaokrouhluje: sprity se stejně mění měřítkem, zaokrouhlení kotvy a rozměru zvlášť dělalo drobné cukání */
        var m = kw * Zf * dpr / sp.k, dx = (X * Zf + oX) * dpr, dy = (Y * Zf + oY) * dpr;
        if (mirror) { c.setTransform(-m, 0, 0, m, dx + sp.ax * m, dy - sp.ay * m); c.drawImage(sp.cv, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); }
        else c.drawImage(sp.cv, dx - sp.ax * m, dy - sp.ay * m, sp.w * m, sp.h * m);
        if (PROBE && PTAG) PROBE.push([PTAG, mirror ? dx + sp.ax * m - sp.w * m : dx - sp.ax * m, dy - sp.ay * m, sp.w * m, sp.h * m, mirror ? sp.w - sp.ax : sp.ax, sp.ay, sp.k, camZ, camX, camHe, Zf, oX, oY, dpr, m]);
        draws++;
      }
      var PROBE = null, PTAG = '';
      /* ostrý blit na celé pixely (Missi v měřítku 1:1) */
      function blitR(sp, X, Y, kw) {
        var m = kw * Zf * dpr / sp.k;
        c.drawImage(sp.cv, sx(X) - Math.round(sp.ax * m), sy(Y) - Math.round(sp.ay * m), sp.w * m, sp.h * m); draws++;
      }
      var draws = 0, todBlend = 0;
      function render(alpha) {
        if (!W || !Wd) return;
        if (!ready && mode !== 'run' && mode !== 'pause' && mode !== 'count') pump(9);
        draws = 0;
        var run = mode === 'run' || mode === 'pause' || mode === 'count' || mode === 'caught' || mode === 'over';
        mzI = b.pz + (b.z - b.pz) * alpha; mxI = b.px + (b.x - b.px) * alpha; myI = b.py + (b.y - b.py) * alpha;
        if (mode === 'start' || mode === 'intro' || mode === 'shop') { mzI = 0; mxI = laneX(1); myI = 0; }
        camZ = mzI - DZM;
        /* kamera: mírně za Missi do strany + lehký zoom s rychlostí */
        var spd = mode === 'run' ? clamp((speedAt(b.z) - V0) / (V1 - V0), 0, 1) : 0;
        camHe = LP.camH + camY; camPan = -camX * LP.lane * 0.25;   /* camPan = jen paralaxa oblohy a obzoru */
        var shk = shake > 0 ? Math.sin(T * 70) * shake * 10 : 0;
        Zf = 1 + 0.05 * spd + 0.06 * zoomFx;
        oX = LP.cx * (1 - Zf) + shk; oY = LP.hz * (1 - Zf);
        c.setTransform(1, 0, 0, 1, 0, 0);
        if (!ready) { c.fillStyle = '#CFE6F0'; c.fillRect(0, 0, cv.width, cv.height); return; }
        /* obloha + pozadí úseku (prolínání) */
        var cyc = ((mzI + 200) / 2400) % 1, sA, sB, sT;
        if (cyc < 0.33) { sA = 0; sB = 1; sT = cyc / 0.33; } else if (cyc < 0.66) { sA = 1; sB = 2; sT = (cyc - 0.33) / 0.33; } else { sA = 2; sB = 0; sT = (cyc - 0.66) / 0.34; }
        sT = easeIO(Math.max(0, (sT - 0.7) / 0.3));   /* obloha se prolíná jen v posledních 30 % úseku */
        var skyOx = Math.round(camPan * 0.4 * dpr);
        drawFlat(SKY[sA], skyOx, 1);
        if (sT > 0.01) { c.globalAlpha = sT; drawFlat(SKY[sB], skyOx, 1); c.globalAlpha = 1; }
        var th = themeAt(mzI + 30), tz = (mzI + 30) % THEME_LEN, tb = tz < 40 ? 1 - tz / 40 : 0, thPrev = (th + 2) % 3;
        drawFlat(BACK[th], Math.round(camPan * dpr), 2);
        if (tb > 0.01 && mzI > 40) { c.globalAlpha = tb; drawFlat(BACK[thPrev], Math.round(camPan * dpr), 2); c.globalAlpha = 1; }
        /* zem */
        /* zem je předkreslená pro kameru uprostřed a ve výšce camH; posun kamery do strany = zkosení obrazu podle výšky pod obzorem,
           změna výšky kamery = svislé měřítko kolem obzoru (obojí přesně odpovídá perspektivě roviny) */
        var gw = (LP.gx1 - LP.gx0), gcs = camHe / LP.camH, gsh = -camX / LP.camH, ga = dpr * Zf, gf0 = dpr * (Zf * LP.hz * (1 - gcs) + oY), gd = ga * gcs;
        gf0 += Math.round(gd * LP.hz + gf0) - (gd * LP.hz + gf0);   /* obzor na celý pixel */
        c.setTransform(ga, 0, ga * gsh, gd, dpr * (oX - Zf * gsh * LP.hz), gf0);
        c.drawImage(GFAR.cv, LP.gx0, LP.hz, gw, LP.yBot - LP.hz); draws++;
        /* detail země: snímek fáze + přesný posun o zbytek fáze po pásech (svisle i vodorovně podle skutečné perspektivy) */
        var ph = (((camZ % GPZ) + GPZ) % GPZ) / GPZ * GK_N, g0 = Math.floor(ph), dl = (ph - g0) * GPZ / GK_N, gc = GFR[g0 % GK_N].cv, gk = GFR[0].k, cH = LP.camH * LP.F;
        for (var bi = 0; bi < (FX.ground ? GBANDS : 0); bi++) {
          var ya = LP.yNear + (LP.yBot - LP.yNear) * GBE[bi], yb = LP.yNear + (LP.yBot - LP.yNear) * GBE[bi + 1];
          var dzA = cH / (ya - LP.hz), dzB = cH / (yb - LP.hz), dzC = cH / ((ya + yb) / 2 - LP.hz);
          var ya2 = LP.hz + cH / (dzA - dl), yb2 = LP.hz + cH / (dzB - dl), scx = dzC / (dzC - dl);
          var sr0 = Math.round((ya - LP.yNear) * gk), sr1 = Math.min(gc.height, Math.round((yb - LP.yNear) * gk)); if (sr1 <= sr0) continue;
          var X0 = LP.cx + (LP.gx0 - LP.cx) * scx, X1 = LP.cx + (LP.gx1 - LP.cx) * scx;
          c.drawImage(gc, 0, sr0, gc.width, sr1 - sr0, X0, ya2, X1 - X0, yb2 - ya2); draws++;
        }
        c.setTransform(1, 0, 0, 1, 0, 0);
        /* kulisy (daleko → blízko), pak cesta s překážkami, předměty, kočkou a Missi */
        DC[0] = draws; if (FX.bills) drawEnv();
        DC[1] = draws; drawRoad(run); DC[2] = draws;
        /* tónování podle denní doby */
        var warm = sA === 2 ? 1 - sT : sB === 2 ? sT : 0, cool = sA === 0 ? 1 - sT : sB === 0 ? sT : 0;
        if (warm > 0.02 && FX.tint) { c.globalAlpha = warm * 0.13; c.drawImage(MISC.tintW.cv, 0, 0, cv.width, cv.height); draws++; }
                c.globalAlpha = 1;
        if (run) drawLady();
        drawParticles(); if (mode === 'run' || mode === 'pause' || mode === 'count') drawFlyUps();
        if (snowOn && MISC.snow && mode !== 'shop') { var sn = MISC.snow, sy0 = ((T * 34 + camZ * 0.4) % H + H) % H, sxo = Math.sin(T * 0.6) * 12 - camPan * 0.2; c.globalAlpha = 0.8;
          c.drawImage(sn.cv, Math.round(sxo * dpr), Math.round((sy0 - H) * dpr), Math.round(W * dpr), Math.round(H * dpr)); c.drawImage(sn.cv, Math.round(sxo * dpr), Math.round(sy0 * dpr), Math.round(W * dpr), Math.round(H * dpr)); c.globalAlpha = 1; draws += 2; }
        if (flashT > 0 && mode === 'run') { c.globalAlpha = flashT * 1.2; c.drawImage(MISC.px.cv, 0, 0, cv.width, cv.height); c.globalAlpha = 1; draws++; flashT -= lastDt; }
        if (speedCue > 0 && mode === 'run') { zoomFx = Math.max(zoomFx, speedCue * 0.6); speedCue -= lastDt; }
        if (zoomFx > 0.01) drawStreaks();
        if (b.close > 0 && mode === 'run') { c.globalAlpha = Math.min(1, b.close / 1.5) * (0.35 + 0.15 * Math.sin(T * 8)); c.drawImage(MISC.vig.cv, 0, 0, cv.width, cv.height); c.globalAlpha = 1; draws++; }
        if (draws > DCM[5] && mode === 'run') { DCM[0] = DC[0]; DCM[1] = DC[1] - DC[0]; DCM[2] = DC[2] - DC[1]; DCM[3] = draws - DC[2]; DCM[5] = draws; }
        if (mode === 'intro') drawIntro();
        if (mode === 'caught' || mode === 'over') drawEnding();
      }
      function drawFlat(sp, ox, kind) {
        /* obloha a pozadí: vlastní rozlišení, vodorovně jen paralaxa, zoom kolem obzoru */
        var k = sp.css, X = Math.round((-W * 0.2 * Zf + oX) * dpr) + ox, Y = sy(sp.top);
        c.drawImage(sp.cv, X, Y, Math.round(sp.w * k * Zf * dpr), Math.round(sp.h * k * Zf * dpr)); draws++;
      }
      /* cesta: překážky, předměty a kočka seřazené podle z (od nejvzdálenějších), Missi mezi nimi */
      function drawRoad(run) {
        var O = Wd.obs, I = Wd.items, oi = O.length - 1, ii = I.length - 1, zMax = camZ + DRAW_FAR, zIMax = camZ + ITEM_FAR, zMin = camZ + 1.2;
        while (oi >= 0 && O[oi].z > zMax) oi--; while (ii >= 0 && I[ii].z > zIMax) ii--;
        var catZ = run ? mzI + catGap : 1e9, catDone = !run || catGap > 60, missiDone = false, zM = mzI - 0.05;
        drawMarkers();
        for (;;) {
          var zo = oi >= 0 ? O[oi].z + O[oi].d * 0.5 : -1e9, zi = ii >= 0 ? I[ii].z : -1e9, zc = catDone ? -1e9 : catZ, zm = missiDone ? -1e9 : zM;
          var mx = Math.max(zo, zi, zc, zm); if (mx < zMin) break;
          if (mx === zm) { drawMissi(); missiDone = true; }
          else if (mx === zc) { drawCatW(catZ); catDone = true; }
          else if (mx === zo) { drawObsW(O[oi]); oi--; }
          else {
            /* pár míčků: tento (vzdálenější) a předchozí v poli (bližší) ve stejném pruhu */
            var it1 = I[ii], it0 = ii > 0 ? I[ii - 1] : null, pg = -1;
            if (it0 && it1.k === 'ball' && it0.k === 'ball' && !it1.got && !it0.got && it0.lane === it1.lane && it0.y === it1.y && it0.z - camZ > PAIR_MIN) {
              var gz = it1.z - it0.z; for (var gi = 0; gi < PAIR_G.length; gi++) if (Math.abs(gz - PAIR_G[gi]) < 0.03) pg = gi;
            }
            if (pg >= 0 && it0.z - camZ < ITEM_FAR - 5) { drawPairW(it0, pg); ii -= 2; }
            else { drawItemW(it1); ii--; }
          }
        }
        if (!missiDone) drawMissi();
      }
      function drawObsW(o) {
        var dz = o.z - camZ; if (dz < 1.2) return;
        var lx = o.lane - 1, bk = bucketOf(dz), side = lx !== 0 ? 1 : 0, sp = OBS[o.k][side][bk];
        if (o.hit) {
          /* odhozená překážka: odletí do strany a zmizí */
          var t2 = (mzI - o.z) / 6; if (t2 > 1) return;
          if (t2 > 0) { c.globalAlpha = Math.max(0, 1 - t2); proj(lx + (o.lane === 0 ? -1 : o.lane === 2 ? 1 : (o.seed & 1 ? 1 : -1)) * t2 * 2.5, t2 * 1.2, dz); blit(sp, PX, PY, PK, lx > 0); c.globalAlpha = 1; return; }
        }
        proj(lx, 0, dz); blit(sp, PX, PY, PK, lx > 0);
      }
      function drawPairW(it, g) {
        var dz = it.z - camZ, lx = it.lane - 1, bk = bucketOf(dz), sp = PAIRS[bk] && PAIRS[bk][lx !== 0 ? 1 : 0][g];
        if (!sp) { drawItemW(it); return; }
        proj(lx, it.y + Math.sin(T * 3.2 + it.z) * 0.05, dz); blit(sp, PX, PY, PK, lx > 0);
      }
      function drawItemW(it) {
        var dz, x, y, a = 1, sc = 1;
        if (it.got) {
          var t = T - (it.gt || T); if (t > 0.22 || !it.fx) return;
          /* letí k Missi a zmizí */
          var u = t / 0.22; x = (it.lane - 1) + (mxI - (it.lane - 1)) * u; y = it.y + (myI + 0.5 - it.y) * u; dz = (it.got === 2 ? it.z + (mzI + 0.3 - it.z) * u : it.z) - camZ; a = 1 - u * 0.6; sc = 1 - u * 0.4;
        } else { dz = it.z - camZ; x = it.lane - 1; y = it.y + Math.sin(T * 3.2 + it.z) * 0.05; }
        if (dz < 1.5) return;
        if (dz > ITEM_FAR - 5) a *= Math.max(0, (ITEM_FAR - dz) / 5);   /* plynulé objevení v dálce (žádné vyskočení) */
        var bk = bucketOf(dz), arr = ITM[it.k][bk], ph = arr.length > 1 ? Math.floor((T * 6 + it.z) % arr.length) : 0;
        proj(x, y, dz);
        c.globalAlpha = a;
        if (it.k !== 'ball' && !it.got && dz < 24) { c.globalAlpha = 0.45 + 0.25 * Math.sin(T * 5 + it.z); blit(MISC.glow, PX, PY, PK * 0.45, false); c.globalAlpha = a; }
        blit(arr[ph], PX, PY, PK * sc, false);
        c.globalAlpha = 1;
      }
      function drawCatW(cz) {
        var dz = cz - camZ; if (dz < 2.5) return;
        var x = catX, y = 0, f = Math.floor(catPh * 8) % 8;
        /* pruh kočky: volný pruh nejbližší řady před ní */
        var R = Wd.rows, tl = 1; for (var i = 0; i < R.length; i++) { if (R[i].z > cz - 1) { var r = R[i]; tl = !r.k[catLane] ? catLane : !r.k[1] ? 1 : !r.k[0] ? 0 : 2; break; } }
        catLane = tl; catX += ((catLane - 1) - catX) * Math.min(1, lastDt * 4); x = catX;
        if (catJump >= 0) { var u = Math.min(1, catJump / 0.8); x = catX + (catX >= 0 ? 1 : -1) * u * 2.4; y = Math.sin(u * Math.PI) * 1.4; f = 8; if (catJump > 0.8) return; }
        else y = Math.abs(Math.sin(catPh * Math.PI)) * 0.08;
        var bk = 0; while (bk < CAT_B.length - 1 && CAT_B[bk + 1] <= dz) bk++;
        proj(x, 0, dz); c.globalAlpha = 0.5; blit(MISC.shadow, PX, PY, PK * 0.45, false); c.globalAlpha = 1;
        proj(x, y, dz); blit(CAT[bk][f], PX, PY, PK * CATSC, false);
      }
      function msIndex() {
        if (mode === 'start' || mode === 'shop' || mode === 'intro') return MS_STAND + Math.floor(T * 5) % STAND_N;
        if (stumT < 0.62) return MS_STUM + Math.min(STUM_N - 1, Math.floor(stumT / 0.62 * STUM_N));
        if (b.air) {
          if (b.drop) return MS_JUMP + JUMP_N - 1;
          if (jumpT < 0.045) return MS_CROUCH;                                  /* odraz: přikrčení (vizuální, skok sám je okamžitý) */
          var u = clamp((JV - b.vy) / (2 * JV), 0, 1); return MS_JUMP + Math.round(u * (JUMP_N - 1));
        }
        if (b.slide > 0) return b.slT < 0.05 ? MS_CROUCH + 1 : MS_SLIDE + Math.floor(b.slT * 14) % SLIDE_N;
        if (landT < 0.085) return MS_CROUCH + 1;                                /* dopad: ztlumení */
        var v = turnT < 0.24 ? (turnDir < 0 ? 1 : 2) : 0;
        return MS_RUN + v * RUN_N + Math.floor((gait % 1) * RUN_N) % RUN_N;
      }
      function drawMissi() {
        var X, Y, sp = MS[msIndex()];
        proj(mxI, 0, DZM); var gx = PX, gy = PY;
        /* stín */
        var hg = Math.max(0, myI), hp = mode === 'run' && !b.air && b.slide <= 0 ? 0.5 + 0.5 * Math.cos(gait * 12.566) : 0; c.globalAlpha = Math.max(0.3, 0.7 - hg * 0.3 - hp * 0.08); blit(MISC.shadow, gx, gy, LP.lane * (0.36 - Math.min(0.12, hg * 0.1) - hp * 0.025), false); c.globalAlpha = 1;
        if (b.shield > 0 && mode === 'run') { c.globalAlpha = 0.55 + 0.25 * Math.sin(T * 7); proj(mxI, myI * JUMP_VIS + 0.62, DZM + 0.1); blit(MISC.glow, PX, PY, LP.lane * 0.45, false); c.globalAlpha = 1; }
        if (b.inv > 0 && stumT > 0.55 && mode === 'run' && (Math.floor(T * 14) % 2)) c.globalAlpha = 0.55;
        /* pohup těla v rytmu cvalu (dvě došlápnutí za cyklus), výraznější v pomalém běhu; stín se s ním lehce zmenšuje */
        var hop = 0;
        if (mode === 'run' && !b.air && b.slide <= 0 && stumT > 0.62 && landT > 0.085) hop = (0.055 - 0.03 * clamp((speedAt(b.z) - V0) / (V1 - V0), 0, 1)) * (0.5 + 0.5 * Math.cos(gait * 12.566));
        proj(mxI, myI * JUMP_VIS + hop, DZM); X = PX; Y = PY;   /* výška skoku v kresbě úměrná menší Missi (fyzika beze změny) */
        /* náklon při změně pruhu */
        var lt = turnT < 0.3 ? Math.sin(Math.min(1, turnT / 0.3) * Math.PI) * turnDir : 0; lean += (lt - lean) * Math.min(1, lastDt * 18);
        var rot = lean * 0.2;   /* náklon do zatáčky */
        if (Math.abs(rot) > 0.004) {
          var m = LP.lane * MSC * Zf * dpr / sp.k, cs = Math.cos(rot), sn = Math.sin(rot), ox = sx(X), oy = sy(Y);
          c.setTransform(cs, sn, -sn, cs, ox, oy); c.drawImage(sp.cv, -Math.round(sp.ax * m), -Math.round(sp.ay * m), sp.w * m, sp.h * m); c.setTransform(1, 0, 0, 1, 0, 0); draws++;
        } else blitR(sp, X, Y, LP.lane * MSC);
        c.globalAlpha = 1;
      }
      function drawLady() {
        if (mode === 'caught' || mode === 'over') return;
        var v = clamp((9 - ladyGap) / 7.5, 0, 1); if (v <= 0.01) return;
        var k = LP.lane * 1.25, X = LP.cx + (mxI > 0.2 ? -1 : 1) * LP.lane * 0.95 + mxI * LP.lane * 0.2, feet = H + 1.75 * k - v * Math.min(H * 0.3, k * 1.25);
        /* stín babičky na cestě směrem k Missi */
        c.globalAlpha = 0.45 * v;
        var sw2 = LP.lane * 1.6, sh2 = LP.lane * (0.45 + 0.6 * v);
        c.drawImage(LADY.shadow.cv, sx(X - sw2 * 0.3), sy(H - sh2 * 0.8), Math.round(sw2 * Zf * dpr), Math.round(sh2 * 1.6 * Zf * dpr)); draws++;
        c.globalAlpha = 1;
        blit(LADY[LADY_SEQ[Math.floor(T * 9) % 6]], X, feet, k, false);
      }
      var LADY_SEQ = [0, 1, 2, 3, 2, 1];
      function drawMarkers() {
        /* praporky s rekordy u kraje cesty (ve vzdálenosti, kde skóre dosáhne rekordu) */
        for (var i = 0; i < markers.length; i++) {
          var m = markers[i]; if (m.passed) continue;
          var bonus = scoreOf(b) - Math.floor(b.z), z = m.rec - bonus, dz = z - camZ; if (dz < 2 || dz > DRAW_FAR) continue;
          var fl = MISC.flag[m.who]; if (!fl) continue;
          proj(-1.85, 0, dz); blit(fl, PX, PY, PK, false);
        }
      }
      function drawParticles() {
        for (var i = 0; i < PN; i++) {
          if (pl[i] <= 0) continue;
          if (draws >= DRAW_CAP) break;   /* strop kreseb: efekty se ořežou, hra ne */
          var a = pl[i] / pm[i], k = pk[i];
          if (k === 3) { c.globalAlpha = Math.min(1, a * 2); var sp = MISC.conf[pcol[i]], w = ps[i] * dpr * (0.4 + 0.6 * Math.abs(Math.cos(pz[i]))); c.drawImage(sp.cv, Math.round(px[i] * dpr), Math.round(py[i] * dpr), w, ps[i] * 0.6 * dpr); draws++; continue; }
          var dz = pz[i] - camZ; if (dz < 1) continue;
          proj(px[i], py[i], dz);
          if (k === 0) { c.globalAlpha = a * 0.55; blit(MISC.dust, PX, PY, PK * ps[i] * (1.6 - a * 0.6), false); }
          else if (k === 4) { c.globalAlpha = a; blit(MISC.drop, PX, PY, PK * ps[i], false); }
          else { c.globalAlpha = Math.min(1, a * 1.6); blit(MISC.spark, PX, PY, PK * ps[i] * (k === 2 ? 1.4 : 1) * (0.6 + a * 0.6), false); }
        }
        c.globalAlpha = 1;
      }
      function drawFlyUps() {
        for (var i = 0; i < FU.length; i++) {
          var o = FU[i]; if (o.t > 0.7) continue; o.t += lastDt; if (draws >= DRAW_CAP + 2) continue;
          var dz = o.z - camZ; if (dz < 1.5) dz = 1.5; proj(o.x, o.y + o.t * 1.2, dz);
          var tx = MISC.txt[o.txt]; if (!tx) continue;
          c.globalAlpha = Math.min(1, (0.7 - o.t) * 4); var s2 = o.t < 0.08 ? 0.6 + o.t * 5 : 1;
          c.drawImage(tx.cv, sx(PX) - Math.round(tx.w * s2 * dpr / 2), sy(PY) - Math.round(tx.h * s2 * dpr / 2), Math.round(tx.w * s2 * dpr), Math.round(tx.h * s2 * dpr)); draws++;
        }
        c.globalAlpha = 1;
      }
      function drawStreaks() {
        var sp = MISC.streak, n = Math.min(8, Math.max(0, DRAW_CAP + 8 - draws));
        for (var i = 0; i < n; i++) {
          var side = i % 2 ? 1 : -1, u = ((T * 2.6 + hash(i, 33)) % 1), y = H * (0.22 + hash(i, 34) * 0.7), x = side < 0 ? W * (0.03 + hash(i, 35) * 0.16) : W * (0.81 + hash(i, 35) * 0.16);
          /* čáry míří od úběžníku ven (rychlost) */
          var ang = Math.atan2(y - LP.hz, x - LP.cx), len = W * (0.14 + 0.08 * hash(i, 36)), dd = u * 60;
          c.globalAlpha = zoomFx * Math.sin(u * Math.PI);
          c.setTransform(Math.cos(ang), Math.sin(ang), -Math.sin(ang), Math.cos(ang), Math.round((x + Math.cos(ang) * dd) * dpr), Math.round((y + Math.sin(ang) * dd) * dpr));
          c.drawImage(sp.cv, -len * dpr / 2, -2 * dpr, len * dpr, 4 * dpr); draws++;
        }
        c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1;
      }

      /* ======================================================================
         OKOLÍ CESTY ZA BĚHU
         - karty (ovce, stromy, keře…): jeden sprite na druh + 2 zmenšeniny (mip), kreslí se v přesné perspektivě
           bez zaokrouhlování → žádné přeskakování tvaru mezi koši vzdálenosti, žádné cukání
         - v dálce se karty plynule objevují (každá na trochu jiné vzdálenosti), žádné vyskočení
         - ploty / zídky podél cesty a boky stavení = pár čtyřúhelníků za snímek v přesné perspektivě
         - řady podle vzdálenosti od cesty se kreslí od vnější k vnitřní (to je správné pořadí překryvu pro kameru na cestě)
         ====================================================================== */
      var CARDS = {}, FENCE_L = 2.9, ENV_FAR = 64;
      function buildCard(kind) {
        var K = CARD[kind], B = K.b, hwi = Math.max(-B[0], B[1]) * 0.5, y0 = -0.22;
        var dmin = Math.max(4.6, (K.la - CAM_F - 0.3 - hwi) * LP.F / (W / 2 + 10));
        var k = Math.min(LP.F / dmin * Math.min(dpr0, 1.5), 250, Math.sqrt(420000 / ((B[1] - B[0]) * (B[2] - y0))));
        var arr = CARDS[kind] || (CARDS[kind] = []), sp = mkSpr(arr[0], B[0], B[1], y0, B[2], k, function (q) { drawCard(q, kind, 11); });
        arr[0] = sp; arr.length = 1;
        for (var i = 1; i < 3; i++) {
          var p = arr[i - 1]; if (p.w < 48 && p.h < 48) break;
          var m = new Spr(); m.cv = document.createElement('canvas'); m.w = Math.ceil(p.w / 2); m.h = Math.ceil(p.h / 2); m.cv.width = m.w; m.cv.height = m.h;
          var q2 = m.cv.getContext('2d'); q2.imageSmoothingQuality = 'high'; q2.drawImage(p.cv, 0, 0, p.w, p.h, 0, 0, p.w / 2, p.h / 2);
          m.ax = p.ax / 2; m.ay = p.ay / 2; m.k = p.k / 2; arr[i] = m; builds++; if (mode === 'run') buildsRun++;
        }
      }
      /* řady: rozteč (m), nejmenší boční vzdálenost, rozptyl, dohled; alt = strany se střídají; wide = jen na šířku */
      var ROWS = [
        { id: 'w', sp: 18, lat: 18.5, lr: 6, far: 64, wide: 1 },
        { id: 'd', sp: 12, lat: 12.2, lr: 3.6, far: 64 },
        { id: 'm', sp: 10, lat: 7.6, lr: 2.0, far: 64 },
        { id: 'p', sp: 5, lat: 4.3, lr: 2.3, far: 60 },
        { id: 'f', sp: 5, lat: 3.4, lr: 0.3, far: 52 },
        { id: 'v', sp: 4, lat: 2.22, lr: 0.16, far: 40, alt: 1 }
      ];
      /* co kde roste: úsek → řada → [pravděpodobnost obsazení, druhy…] (opakování = větší váha) */
      var ENVT = [
        { /* 0 pastviny s ovcemi */
          w: [0.7, 'clump', 'clump', 'oak', 'poplar'],
          d: [0.65, 'clump', 'clump', 'oak', 'poplar', 'barnF', 'clump'],
          m: [0.72, 'oak', 'birch', 'linden', 'hutF', 'ewe', 'shG', 'bush', 'birch', 'shLie', 'bale'],
          p: [0.78, 'shG', 'shG', 'shG', 'shL', 'shP', 'shLie', 'shBG', 'ewe', 'lamb', 'shG', 'shF', 'trough', 'rock', 'shL', 'lamb'],
          f: [0.45, 'shF', 'shF', 'shL', 'shP', 'lamb', 'crow', 'shG', 'bush'],
          v: [0.8, 'tuft', 'flow', 'flow', 'tuft', 'rock', 'flow', 'berry', 'sign', 'tuft', 'flow', 'flow', 'tuft', 'rock', 'flow', 'tuft', 'berry']
        },
        { /* 1 okraj vsi: chalupy, zahrádky, prádlo */
          w: [0.7, 'clump', 'linden', 'poplar', 'clump'],
          d: [0.6, 'clump', 'linden', 'poplar', 'clump', 'clump', 'linden'],
          m: [0.7, 'cotA', 'cotB', 'cotC', 'cotD', 'linden', 'appleT', 'birch', 'pearT', 'birch', 'appleT'],
          p: [0.55, 'laundry', 'appleT', 'well', 'hens', 'shedF', 'sunfl', 'catFence', 'hive', 'pearT', 'laundry', 'bush'],
          f: [0.45, 'sunfl', 'rose', 'hens', 'berry', 'hive', 'sunfl', 'rose', 'bush'],
          v: [0.8, 'flow', 'rose', 'lamp', 'mailbox', 'bench', 'flow', 'tuft', 'flow', 'lamp', 'tuft']
        },
        { /* 2 sad a senná louka */
          w: [0.7, 'clumpO', 'clumpO', 'poplar', 'clump'],
          d: [0.65, 'clumpO', 'mill', 'clumpO', 'poplar', 'clumpO', 'barnF'],
          m: [0.7, 'appleT', 'pearT', 'hay', 'bale', 'appleT', 'pearT', 'scare', 'bale', 'appleT'],
          p: [0.7, 'appleT', 'pearT', 'bale', 'hay', 'appleT', 'pearT', 'scare', 'shG', 'crate', 'bale', 'lamb'],
          f: [0.4, 'crate', 'berry', 'flow', 'hive', 'bale', 'bush', 'hive'],
          v: [0.8, 'flow', 'flow', 'tuft', 'crate', 'rock', 'flow', 'tuft', 'tuft', 'flow', 'berry']
        }
      ];
      var envDraws = 0;
      function mipOf(arr, need) { var i = arr.length - 1; while (i > 0 && arr[i].k < need * 0.9) i--; return arr[i]; }
      /* karta na zemi v (x, dz); a = průhlednost (objevování v dálce); vrací false, když je mimo obraz */
      function cardAt(kind, x, dz, mirror, a) {
        var B = CARD[kind].b; proj(x, 0, dz);
        var k = PK * Zf, X = PX * Zf + oX, l = X + (mirror ? -B[1] : B[0]) * k, r = X + (mirror ? -B[0] : B[1]) * k;
        if (r < -2 || l > W + 2) return false;
        if (a < 1) c.globalAlpha = a;
        blit(mipOf(CARDS[kind], k * dpr), PX, PY, PK, mirror);
        if (a < 1) c.globalAlpha = 1;
        return true;
      }
      /* boční stěna a střecha stavení v přesné perspektivě (štít je karta) */
      var QP = new Float64Array(8);
      function q4(i, x, y, dz) { proj(x, y, dz); QP[i * 2] = (PX * Zf + oX) * dpr; QP[i * 2 + 1] = (PY * Zf + oY) * dpr; }
      function qPath() { c.moveTo(QP[0], QP[1]); c.lineTo(QP[2], QP[3]); c.lineTo(QP[4], QP[5]); c.lineTo(QP[6], QP[7]); c.closePath(); }
      function bldSide(B, sd, lat, dz, a) {
        var xi = sd * (lat - B.hw), d1 = dz + B.dep, lw = Math.max(1, 0.035 * LP.F / dz * Zf * dpr), sl = B.rise / B.hw;
        /* vidět je jen část blíž ke středu obrazu; když je i vzdálený roh stěny mimo obraz, nic se nekreslí */
        proj(xi, 0, d1); var Xf = PX * Zf + oX; if ((sd < 0 && Xf < -2) || (sd > 0 && Xf > W + 2)) return;
        if (a < 1) c.globalAlpha = a;
        c.lineJoin = 'round'; c.lineWidth = lw; c.strokeStyle = OCOL.line;
        q4(0, xi, B.y0, dz); q4(1, xi, B.hh, dz); q4(2, xi, B.hh, d1); q4(3, xi, B.y0, d1);
        c.beginPath(); qPath(); c.fillStyle = B.side; c.fill(); c.stroke(); draws++;
        if (B.win && dz < 24) {
          c.beginPath();
          for (var i = 0; i < B.win; i++) { var z0 = dz + B.dep * (B.win === 1 ? 0.36 : 0.16 + i * 0.44), z1 = z0 + B.dep * 0.26, h0 = B.y0 + (B.hh - B.y0) * 0.42, h1 = B.y0 + (B.hh - B.y0) * 0.8; q4(0, xi, h0, z0); q4(1, xi, h1, z0); q4(2, xi, h1, z1); q4(3, xi, h0, z1); qPath(); }
          c.fillStyle = SC.win; c.fill(); c.lineWidth = lw * 0.7; c.stroke(); c.lineWidth = lw; draws++;
        }
        var xe = sd * (lat - B.hw - B.ov), ye = B.hh - B.ov * sl, xr = sd * lat, yr = B.hh + B.rise;
        q4(0, xe, ye, dz); q4(1, xr, yr, dz); q4(2, xr, yr, d1 + 0.1); q4(3, xe, ye, d1 + 0.1);
        c.beginPath(); qPath(); c.fillStyle = B.roof; c.fill(); c.stroke(); draws++;
        if (a < 1) c.globalAlpha = 1;
      }
      /* jeden slot řady: co tam je (deterministicky z čísla slotu), kde a jak */
      var LIFT = { shG: 'shL', shBG: 'shBL' };
      function envSlot(R, ri, j, sd, z) {
        var dz = z - camZ, hs = sd > 0 ? 1 : 0, h0 = hash(j, 700 + ri * 16 + hs);
        var far = R.far * (0.62 + 0.38 * hash(j, 701 + ri * 16 + hs)); if (dz > far) return;
        var zb = ((z + 30) % THEME_LEN + THEME_LEN) % THEME_LEN - 30;            /* poloha vůči nejbližší hranici úseků (−30 … THEME_LEN−30) */
        if (zb > -7.5 && zb < 7.5 && ri >= 3 && z > 60) return;                   /* u hranice úseků stojí „brána" ze stromů */
        var L = ENVT[themeAt(z + (hash(j, 702 + ri * 16 + hs) - 0.5) * 44)][R.id];
        if (h0 > L[0]) return;
        var kind = L[1 + Math.floor(hash(j, 703 + ri * 16 + hs) * (L.length - 1))], K = CARD[kind];
        var lat = R.lat + R.lr * hash(j, 704 + ri * 16 + hs), a = Math.min(1, (far - dz) / 9);
        if (lat < K.la) lat = K.la + (lat - R.lat) * 0.3;
        if (kind === 'crow') { lat = FENCE_L; z = Math.round(z / 2.5) * 2.5; dz = z - camZ; if (themeAt(z) !== 0 || dz < 2.6) return; }
        if (K.bld) {
          var B = BLD[K.bld]; if (lat - B.hw < 5.4 && K.bld !== 'shed') lat = 5.4 + B.hw + R.lr * 0.3 * hash(j, 705);
          if (dz + B.dep < 2.6) return; if (dz < 2.6) dz = 2.6;
          if (FX.bld !== 0) bldSide(B, sd, lat, dz, a);
        }
        /* ovce: zvedne hlavu, když se Missi blíží; občas cukne uchem, jehně poskakuje */
        var h5 = hash(j, 706 + ri * 16 + hs);
        if (LIFT[kind]) { if (h5 < 0.5 && dz < 13 + h5 * 14) kind = LIFT[kind]; else if (kind === 'shG' && ((T * 0.45 + h5 * 9) % 1) < 0.35) kind = 'shG2'; }
        if (kind === 'shL' && ((T * 0.5 + h5 * 7) % 1) < 0.09) kind = 'shL2';
        else if (kind === 'shF' && ((T * 0.5 + h5 * 7) % 1) < 0.09) kind = 'shF2';
        else if (kind === 'lamb' && h5 < 0.6 && ((T * 1.7 + h5 * 5) % 1) < 0.42) kind = 'lamb2';
        if (dz < 2.6) return;
        if (PROBE) PTAG = R.id + j + '_' + hs + '_' + kind + '_' + z + '_' + (sd * lat);
        cardAt(kind, sd * lat, dz, sd > 0, a); PTAG = '';
      }
      function envRow(ri) {
        if (FX['row' + ri] === 0) return;
        var R = ROWS[ri], j1 = Math.floor((camZ + R.far) / R.sp), j0 = Math.ceil((camZ + 2.2) / R.sp) - (ri < 3 ? 1 : 0), j, z;
        for (j = j1; j >= j0; j--) {
          z = j * R.sp + (ri * 1.37) % R.sp;
          if (R.alt) envSlot(R, ri, j, j & 1 ? 1 : -1, z);
          else { envSlot(R, ri, j, -1, z); envSlot(R, ri, j, 1, z + R.sp * 0.5); }
        }
      }
      /* „brána" na hranici úseků: velké stromy a keře po obou stranách, ploty tu končí a začínají */
      function envGates(inner) {
        var n1 = Math.floor((camZ + ENV_FAR) / THEME_LEN), n0 = Math.max(1, Math.ceil((camZ - 4) / THEME_LEN));
        for (var n = n1; n >= n0; n--) {
          var z = n * THEME_LEN, dz = z - camZ, a = Math.min(1, (ENV_FAR - dz) / 9);
          for (var sd = -1; sd <= 1; sd += 2) {
            if (inner) { if (dz - 3.6 > 2.6) cardAt('bush', sd * 2.75, dz + 3.6, sd > 0, a); if (dz - 3.6 > 2.6) { cardAt('berry', sd * 2.6, dz - 3.6, sd < 0, a); } }
            else { if (dz + 2 > 2.6) cardAt('linden', sd * 5.9, dz + 2, sd > 0, a); if (dz > 2.6) cardAt('oak', sd * 4.3, dz, sd < 0, a); }
          }
        }
      }
      /* --- ploty a zídky podél cesty: pro každý viditelný úsek pár výplní (tmavý obrys, pak barva) --- */
      var FX0 = 0, FY0 = 0, FA = 0, FXR = 0;
      function fq(h0, h1, dA, dB) {   /* pás ve výšce h0…h1 od hloubky dA do dB na aktuální boční vzdálenosti */
        var xa = FX0 + FXR * FA / dA, xb = FX0 + FXR * FA / dB;
        /* směr obcházení stejný jako u c.rect (jinak by se překryv sloupku a pásu při výplni vyrušil) */
        if (FXR < 0) { c.moveTo(xa, FY0 + (camHe - h1) * FA / dA); c.lineTo(xb, FY0 + (camHe - h1) * FA / dB); c.lineTo(xb, FY0 + (camHe - h0) * FA / dB); c.lineTo(xa, FY0 + (camHe - h0) * FA / dA); }
        else { c.moveTo(xb, FY0 + (camHe - h1) * FA / dB); c.lineTo(xa, FY0 + (camHe - h1) * FA / dA); c.lineTo(xa, FY0 + (camHe - h0) * FA / dA); c.lineTo(xb, FY0 + (camHe - h0) * FA / dB); }
        c.closePath();
      }
      function fpost(dz, hw, h0, h1) { var s = FA / dz, x = FX0 + FXR * s; c.rect(x - hw * s, FY0 + (camHe - h1) * s, 2 * hw * s, (h1 - h0) * s); }
      function fside(sd, lat) { FXR = sd * lat - camX; }
      var FENCE_FAR = 76;
      function drawFences() {
        FX0 = (LP.cx * Zf + oX) * dpr; FY0 = (LP.hz * Zf + oY) * dpr; FA = LP.F * Zf * dpr;
        var zA = camZ + 2.6, zB = camZ + FENCE_FAR, n0 = Math.floor(zA / THEME_LEN), n1 = Math.floor(zB / THEME_LEN);
        for (var n = n1; n >= n0; n--) {
          var s0 = Math.max(zA, n > 0 ? n * THEME_LEN + 7 : -1e9), s1 = Math.min(zB, (n + 1) * THEME_LEN - 7); if (s1 - s0 < 0.5) continue;
          var th = ((n % 3) + 3) % 3, dA = s0 - camZ, dB = s1 - camZ;
          if (th === 0) fenceRail(s0, s1, dA, dB); else if (th === 1) fencePicket(s0, s1, dA, dB); else fenceWall(s0, s1, dA, dB);
        }
      }
      function eachPost(s0, s1, step, maxD, fn) {
        var k1 = Math.floor(Math.min(s1, camZ + maxD) / step), k0 = Math.ceil(s0 / step);
        for (var k = k1; k >= k0; k--) fn(k * step - camZ, k);
      }
      /* dřevěná ohrada: kůly po 2,5 m a dvě břevna */
      function fenceRail(s0, s1, dA, dB) {
        var sd, e = 0.022;
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); fq(0.4 - e, 0.54 + e, dA, dB); fq(0.78 - e, 0.92 + e, dA, dB); eachPost(s0, s1, 2.5, 44, function (dz) { fpost(dz, 0.075 + e, 0, 1.12 + e); }); }
        c.fillStyle = OCOL.line; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); fq(0.4, 0.54, dA, dB); fq(0.78, 0.92, dA, dB); }
        c.fillStyle = EC.woodL; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); eachPost(s0, s1, 2.5, 44, function (dz) { fpost(dz, 0.075, 0, 1.12); }); }
        c.fillStyle = EC.wood; c.fill(); draws += 3;
      }
      /* bílý plaňkový plot zahrádek: pás planěk, sloupky po 2 m, mezery mezi plaňkami jen blízko (plynule mizí) */
      function fencePicket(s0, s1, dA, dB) {
        var sd, e = 0.022;
        c.beginPath();
        /* obrys jen jako tenké pásky nad a pod (velká plocha se nekreslí dvakrát) */
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); fq(0.9, 0.9 + e, dA, dB); fq(0.1 - e, 0.1, dA, dB); eachPost(s0, s1, 2, 44, function (dz) { fpost(dz, 0.07 + e, 0, 1.08 + e); }); }
        c.fillStyle = OCOL.line; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); fq(0.1, 0.9, dA, dB); eachPost(s0, s1, 2, 44, function (dz) { fpost(dz, 0.07, 0, 1.08); }); }
        c.fillStyle = SC.picket; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) {
          fside(sd, FENCE_L); fq(0.3, 0.36, dA, dB); fq(0.66, 0.72, dA, dB);
          eachPost(s0, s1, 0.25, 14, function (dz, k) { if (k % 8 === 0) return; var t = dz > 9 ? (14 - dz) / 5 : 1; fpost(dz, 0.022 * t, 0.1, 0.9); });
        }
        c.fillStyle = SC.picketS; c.fill(); draws += 3;
      }
      /* kamenná zídka sadu: čelo, vršek (má tloušťku), spáry jen blízko */
      function fenceWall(s0, s1, dA, dB) {
        var sd, e = 0.025, hW = 0.78, tW = 0.42;
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) {
          fside(sd, FENCE_L); fq(-e, 0, dA, dB);
          /* vršek: čtyřúhelník mezi vnitřní a vnější hranou ve výšce zídky */
          var xi = sd * FENCE_L - camX, xo = sd * (FENCE_L + tW + e) - camX, ya = FY0 + (camHe - hW) * FA / dA, yb = FY0 + (camHe - hW) * FA / dB;
          c.moveTo(FX0 + xi * FA / dA, ya); c.lineTo(FX0 + xo * FA / dA, ya - e * FA / dA); c.lineTo(FX0 + xo * FA / dB, yb - e * FA / dB); c.lineTo(FX0 + xi * FA / dB, yb); c.closePath();
        }
        c.fillStyle = OCOL.line; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) { fside(sd, FENCE_L); fq(0, hW, dA, dB); }
        c.fillStyle = EC.stone; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) {
          var xi2 = sd * (FENCE_L + 0.02) - camX, xo2 = sd * (FENCE_L + tW) - camX, ya2 = FY0 + (camHe - hW) * FA / dA, yb2 = FY0 + (camHe - hW) * FA / dB;
          c.moveTo(FX0 + xi2 * FA / dA, ya2); c.lineTo(FX0 + xo2 * FA / dA, ya2); c.lineTo(FX0 + xo2 * FA / dB, yb2); c.lineTo(FX0 + xi2 * FA / dB, yb2); c.closePath();
        }
        c.fillStyle = EC.stoneL; c.fill();
        c.beginPath();
        for (sd = -1; sd <= 1; sd += 2) {
          fside(sd, FENCE_L); fq(0.37, 0.41, dA, dB);
          eachPost(s0, s1, 0.45, 15, function (dz, k) { var t = dz > 10 ? (15 - dz) / 5 : 1, up = k & 1; fpost(dz + (hash(k, 77) - 0.5) * 0.12, 0.014 * t, up ? 0.41 : 0.02, up ? hW - 0.02 : 0.37); });
        }
        c.fillStyle = EC.stoneD; c.fill(); draws += 4;
      }
      function drawEnv() {
        var ri;
        for (ri = LP.wide && FX.wide ? 0 : 1; ri < 3; ri++) envRow(ri);
        envGates(false);
        envRow(3); envRow(4);
        if (FX.fence !== 0) drawFences();
        envGates(true);
        envRow(5);
      }

      /* ---------------- portrét (úvodní obrazovka, karta, šatník): Missi sedí čelem ---------------- */
      var portraitDirty = true, MCf = {}; for (var mk in MB) MCf[mk] = MB[mk]; for (mk in FACE_RED) MCf[mk] = FACE_RED[mk];
      var PP = new Pose();
      function drawPortrait(cvP, size, o, opts) {
        opts = opts || {};
        var k = Math.min(window.devicePixelRatio || 1, 2), n = Math.round(size * k);
        if (cvP.width !== n || cvP.height !== n) { cvP.width = n; cvP.height = n; }
        var q = cvP.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, n, n);
        PP.turn = opts.turn === undefined ? 1 : opts.turn; PP.mouth = opts.mouth === undefined ? 0.45 : opts.mouth; PP.tongue = opts.tongue === undefined ? 0.45 : opts.tongue;
        PP.eye = opts.eye === undefined ? 1 : opts.eye; PP.happy = 0; PP.look = 0; PP.tilt = opts.tilt || 0; PP.puppy = opts.puppy || 0; PP.earN = opts.earN !== undefined ? opts.earN : (opts.ear || 0) * 0.2; PP.earF = opts.ear || 0;
        var s = n / 1.34; q.setTransform(s, 0, 0, -s, n / 2, n * 0.975);
        drawFrontSit(q, PP, MC2, MCf, o, opts.t || 0);
      }
      /* ---------------- úvodní obrazovka ---------------- */
      var startCard = null, startPortrait = null, startWallet = null, startGoals = null;
      function goalRows(box, compact) {
        box.textContent = ''; goals = checkDay();
        for (var i = 0; i < 3; i++) {
          var g = goals[i], p = Math.min(1, save.goals.p[i] / g.n), done = save.goals.done[i];
          box.appendChild(el('div', { class: 'ut-g', 'data-goal': String(i) }, [
            el('span', { style: 'flex:none;width:16px;text-align:center', text: done ? '✅' : '🎯' }),
            el('span', { style: 'flex:1 1 0;min-width:0;' + (done ? 'color:#6E595F;text-decoration:line-through' : ''), text: g.txt }),
            compact ? null : el('span', { style: 'flex:none;color:#6E595F;font-size:11px', text: '+' + g.rb + (g.rk ? ' · ' + g.rk + '🦴' : '') }),
            el('span', { class: 'bar' }, [el('i', { style: 'width:' + Math.round(p * 100) + '%;background:' + (done ? '#4E8F6B' : '#E8B23A') })])
          ]));
        }
      }
      function walletEl() {
        return el('div', { style: 'display:flex;gap:6px;justify-content:center;flex-wrap:wrap' }, [
          el('div', { 'data-wallet-balls': String(save.balls), style: 'display:flex;align-items:center;gap:5px;font:600 14px ' + F_SANS + ';' + pill + 'padding:5px 11px' }, [ballIc(13), el('span', { text: nf(save.balls) })]),
          el('div', { 'data-wallet-bones': String(save.bones), style: 'display:flex;align-items:center;gap:5px;font:600 14px ' + F_SANS + ';' + pill + 'padding:5px 11px' }, [boneIc(13), el('span', { text: String(save.bones) })])
        ]);
      }
      function buildStart() {
        startWrap.textContent = '';
        var small = H < 520, land = LP.wide, ps = small ? (land ? 120 : 92) : Math.min(170, Math.round(H * 0.24));
        startPortrait = el('canvas', { style: 'width:' + ps + 'px;height:' + ps + 'px;flex:none' });
        var title = el('div', { style: 'font:600 ' + (small ? 24 : 30) + 'px/1.05 ' + F_SER + ';color:#2B1E22;letter-spacing:-.01em;text-align:center', text: 'Missi na útěku' });
        var story = el('div', { style: 'font:500 12.5px/1.35 ' + F_SANS + ';color:#6E595F;text-align:center;max-width:300px', text: 'Missi nadělala babičce na záhon. Babička s koštětem za ní, Missi za kočkou!' });
        startGoals = el('div', { style: 'display:flex;flex-direction:column;gap:5px;width:100%' }); goalRows(startGoals, small);
        var go = el('button', { class: 'ut-btn p', 'data-go': '', style: 'flex:1 1 0;font-size:17px;min-height:' + (small ? 48 : 54) + 'px' }, '🐾 Běž!');
        var shop = el('button', { class: 'ut-btn s', 'data-shop': '', style: 'flex:1 1 0' }, 'Šatník a obchod');
        go.addEventListener('click', function (e) { e.stopPropagation(); startRun(true); });
        shop.addEventListener('click', function (e) { e.stopPropagation(); openShop('start'); });
        var btns = el('div', { style: 'display:flex;gap:8px;width:100%' }, [go, shop]);
        var head = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px' }, [title, small ? null : story, walletEl()]);
        var body = land || small && land ? el('div', { style: 'display:flex;gap:14px;align-items:center;width:100%' }, [startPortrait, el('div', { style: 'flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:8px' }, [head, startGoals])])
          : el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:' + (small ? 6 : 8) + 'px;width:100%' }, [startPortrait, head, startGoals]);
        startCard = el('div', { class: 'ut-card', 'data-start': '', style: 'width:min(100%,' + (land ? 560 : 380) + 'px);max-height:100%;overflow:auto;padding:' + (small ? '10px 12px' : '14px 16px') + ';display:flex;flex-direction:column;gap:' + (small ? 8 : 12) + 'px' }, [body, btns]);
        startWrap.appendChild(startCard); portraitDirty = true;
      }
      function refreshMeta() { if (mode === 'start') buildStart(); if (shopWrap.style.display !== 'none') renderShop(); }

      /* ---------------- šatník a obchod ---------------- */
      var newItemT = -9, shopFrom = 'start', shopTab = 'wear', shopPortrait = null, tryOn = null;
      function openShop(from) { shopFrom = from; tryOn = null; shopWrap.style.display = 'block'; startWrap.style.display = 'none'; cardWrap.style.display = 'none'; mode = 'shop'; hud.style.opacity = '0'; renderShop(); }
      function closeShop() {
        shopWrap.style.display = 'none'; tryOn = null;
        if (shopFrom === 'over') { mode = 'over'; cardWrap.style.display = 'flex'; showCard(); }
        else { mode = 'start'; startWrap.style.display = 'flex'; buildStart(); }
      }
      function canPay(bc, kc) { return save.balls >= bc && save.bones >= kc; }
      function priceEl(bc, kc) { return el('span', { style: 'display:inline-flex;align-items:center;gap:4px;white-space:nowrap' }, [ballIc(11), el('span', { text: nf(bc) }), kc ? el('span', { text: ' · ' + kc + ' 🦴' }) : null]); }
      function renderShop() {
        shopWrap.textContent = '';
        var land = LP.wide, small = H < 520;
        var back = el('button', { class: 'ut-btn s', 'data-shop-back': '', style: 'flex:none;padding:0 14px' }, '‹ Zpět');
        back.addEventListener('click', function (e) { e.stopPropagation(); closeShop(); });
        var top = el('div', { style: 'display:flex;align-items:center;gap:8px;padding:10px 12px 8px;border-bottom:1px solid #EFE2DC;background:#FAF5EF' }, [back, el('div', { style: 'flex:1 1 0;min-width:0;font:600 19px ' + F_SER + ';color:#2B1E22;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text: W < 440 ? 'Šatník' : 'Šatník a obchod' }), walletEl()]);
        var ps = small ? 96 : land ? Math.min(210, H - 120) : Math.min(180, Math.round(H * 0.22));
        shopPortrait = el('canvas', { 'data-shop-portrait': '', style: 'width:' + ps + 'px;height:' + ps + 'px;flex:none;align-self:center' });
        var tabs = el('div', { style: 'display:flex;gap:6px' });
        [['wear', 'Šatník'], ['up', 'Vylepšení']].forEach(function (t) {
          var bt = el('button', { class: 'ut-btn ' + (shopTab === t[0] ? 'p' : 's'), 'data-tab': t[0], style: 'flex:1 1 0;min-height:44px' }, t[1]);
          bt.addEventListener('click', function (e) { e.stopPropagation(); shopTab = t[0]; renderShop(); }); tabs.appendChild(bt);
        });
        var list = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(' + (land ? 200 : 150) + 'px,1fr));gap:8px' });
        if (shopTab === 'wear') SHOP.forEach(function (it) {
          var owned = !!save.owned[it.id], worn = save.eq[it.slot] === it.val, can = canPay(it.b, it.k);
          var label = worn ? 'Svléct' : owned ? 'Obléct' : can ? 'Koupit' : 'Chybí';
          var bt = el('button', { class: 'ut-btn ' + (worn ? 's' : owned || can ? 'p' : 's'), 'data-buy': it.id, style: 'min-height:48px;width:100%' + (!owned && !can ? ';opacity:.5' : '') }, label);
          bt.addEventListener('click', function (e) {
            e.stopPropagation();
            if (worn) { save.eq[it.slot] = ''; persist(); applyOutfit(); renderShop(); return; }
            if (!owned) { if (!can) { tryOn = it; renderShop(); return; } save.balls -= it.b; save.bones -= it.k; save.owned[it.id] = 1; newItemT = T; api.haptic(20); banner0('Nové: ' + it.name + '!', '#4E8F6B', 1.2); }
            save.eq[it.slot] = it.val; tryOn = null; persist(); applyOutfit(); renderShop();
          });
          var cardI = el('div', { 'data-item': it.id, style: 'display:flex;flex-direction:column;gap:6px;padding:9px;border-radius:16px;background:#fff;border:1px solid ' + (worn ? '#BE4668' : '#EFE2DC') }, [
            el('div', { style: 'font:600 13.5px/1.2 ' + F_SANS + ';color:#2B1E22', text: it.name }),
            el('div', { style: 'font:500 12px ' + F_SANS + ';color:#6E595F;min-height:16px' }, [owned ? el('span', { text: worn ? 'Má ho na sobě' : 'Máš ho' }) : priceEl(it.b, it.k)]), bt]);
          cardI.addEventListener('click', function () { tryOn = it; drawShopPortrait(); });
          list.appendChild(cardI);
        });
        else UPG.forEach(function (u) {
          var lvl = save.up[u.id], max = lvl >= 5, cost = max ? null : UPG_COST[lvl], can = cost && canPay(cost[0], cost[1]);
          var bt = el('button', { class: 'ut-btn ' + (can ? 'p' : 's'), 'data-up': u.id, style: 'min-height:48px;width:100%' + (!can && !max ? ';opacity:.5' : '') }, max ? 'Maximum' : can ? 'Vylepšit' : 'Chybí');
          if (max) bt.disabled = true;
          bt.addEventListener('click', function (e) { e.stopPropagation(); if (!can) return; save.balls -= cost[0]; save.bones -= cost[1]; save.up[u.id] = lvl + 1; persist(); api.haptic(20); renderShop(); });
          var pipsEl = el('div', { style: 'display:flex;gap:3px' }); for (var i = 0; i < 5; i++) pipsEl.appendChild(el('span', { style: 'width:14px;height:6px;border-radius:3px;background:' + (i < lvl ? '#4E8F6B' : '#EFE2DC') }));
          list.appendChild(el('div', { 'data-upg': u.id, style: 'display:flex;flex-direction:column;gap:6px;padding:9px;border-radius:16px;background:#fff;border:1px solid #EFE2DC' }, [
            el('div', { style: 'font:600 13.5px/1.2 ' + F_SANS + ';color:#2B1E22', text: u.icon + ' ' + u.name }),
            el('div', { style: 'font:500 11.5px/1.3 ' + F_SANS + ';color:#6E595F', text: u.txt + ' · ' + upgDur(u, lvl) + ' s' + (max ? '' : ' → ' + upgDur(u, lvl + 1) + ' s') }),
            pipsEl, el('div', { style: 'font:500 12px ' + F_SANS + ';color:#6E595F;min-height:16px' }, [max ? el('span', { text: 'Plně vylepšeno' }) : priceEl(cost[0], cost[1])]), bt]));
        });
        var hint = el('div', { 'data-try': '', style: 'font:500 12px/1.3 ' + F_SANS + ';color:#6E595F;text-align:center;min-height:16px', text: tryOn ? 'Zkouška: ' + tryOn.name + (save.owned[tryOn.id] ? '' : ' — za ' + nf(tryOn.b) + ' míčků' + (tryOn.k ? ' a ' + tryOn.k + ' kostiček' : '')) : 'Ťukni na kartičku a Missi si to vyzkouší.' });
        var left = el('div', { style: 'display:flex;flex-direction:column;align-items:center;gap:6px;' + (land ? 'flex:none;width:' + (ps + 30) + 'px' : '') }, [shopPortrait, hint]);
        var right = el('div', { style: 'display:flex;flex-direction:column;gap:8px;' + (land ? 'flex:1 1 0;min-width:0' : '') }, [tabs, list]);
        var scroll = el('div', { 'data-shop-scroll': '', style: 'position:absolute;left:0;right:0;top:66px;bottom:0;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 12px 16px;box-sizing:border-box' }, [el('div', { style: 'display:flex;gap:14px;' + (land ? 'align-items:flex-start' : 'flex-direction:column') }, [left, right])]);
        shopWrap.appendChild(top); shopWrap.appendChild(scroll);
        drawShopPortrait();
      }
      function drawShopPortrait() {
        if (!shopPortrait) return;
        var o = outfitOf(save) || {}, o2 = { head: o.head || '', face: o.face || '', neck: o.neck || '', body: o.body || '' };
        if (tryOn) o2[tryOn.slot] = tryOn.val;
        drawPortrait(shopPortrait, parseFloat(shopPortrait.style.width), o2, idleOpts(T, T - newItemT < 4));
        var h = shopWrap.querySelector('[data-try]'); if (h && tryOn) h.textContent = 'Zkouška: ' + tryOn.name + (save.owned[tryOn.id] ? '' : ' — za ' + nf(tryOn.b) + ' míčků' + (tryOn.k ? ' a ' + tryOn.k + ' kostiček' : ''));
      }

      /* ---------------- úvod (2–3 s, přeskočitelný) ---------------- */
      var INTRO = { built: false, lady: null, lady2: null, pile: null, catS: null, catR: null, m1: null, m2: null, bub: null };
      function buildIntro() {
        var k = Math.min(dpr0, 2), u = Math.min(W, H) * 0.5;
        INTRO.lady = mkSpr(INTRO.lady, -0.6, 0.6, -0.05, 2.1, u * k / 2.1 * 1.1, function (q) { drawLadyFront(q, 0, 0); });
        INTRO.lady2 = mkSpr(INTRO.lady2, -0.6, 0.6, -0.05, 2.1, u * k / 2.1 * 1.1, function (q) { drawLadyFront(q, 0, 1); });
        INTRO.pile = mkSpr(INTRO.pile, -0.2, 0.3, -0.05, 0.28, u * k, function (q) { drawPile(q); });
        INTRO.catS = mkSpr(INTRO.catS, -0.4, 0.4, -0.05, 0.6, u * k * 0.7, function (q) { drawCatSide(q, 0); });
        INTRO.catR = mkSpr(INTRO.catR, -0.6, 0.45, -0.05, 0.6, u * k * 0.7, function (q) { drawCatSide(q, 1); });
        INTRO.fence = mkSpr(INTRO.fence, -1.0, 1.0, -0.05, 1.05, u * k * 0.5, function (q) { viewShear(0, 0); drawBill(q, 'picket', 1); });
        var mk2 = function (turn) { var cvM = document.createElement('canvas'); drawPortrait(cvM, u * 0.95, null, { turn: turn, mouth: 0.4, tongue: turn > 0.8 ? 0.6 : 0.1 }); return { cv: cvM, w: cvM.width / Math.min(window.devicePixelRatio || 1, 2) }; };
        INTRO.m1 = mk2(1); INTRO.m2 = mk2(0.25);
        INTRO.bub = bubble('Missi!!', '#BE4668');
        INTRO.built = true; INTRO.gen = sizeGen;
      }
      function bubble(txt, col) {
        var k = Math.min(dpr0, 2), fs = Math.round(Math.max(18, Math.min(30, W * 0.06)) * k), cvB = document.createElement('canvas'), q = cvB.getContext('2d'), font = '700 ' + fs + 'px Fraunces,Georgia,serif';
        q.font = font; var tw = Math.ceil(q.measureText(txt).width), w = tw + fs * 1.3, h = fs * 1.9; cvB.width = Math.ceil(w); cvB.height = Math.ceil(h);
        q.font = font; q.fillStyle = '#fff'; q.strokeStyle = '#2B1E22'; q.lineWidth = 2 * k;
        q.beginPath(); q.moveTo(fs * 0.5, 2); q.arcTo(w - 2, 2, w - 2, h * 0.75, fs * 0.5); q.arcTo(w - 2, h * 0.75, 2, h * 0.75, fs * 0.5); q.lineTo(fs * 1.2, h * 0.75); q.lineTo(fs * 0.5, h - 2); q.lineTo(fs * 0.75, h * 0.75); q.arcTo(2, h * 0.75, 2, 2, fs * 0.5); q.arcTo(2, 2, w - 2, 2, fs * 0.5); q.closePath(); q.fill(); q.stroke();
        q.fillStyle = col; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(txt, w / 2, h * 0.39); builds++;
        return { cv: cvB, w: w / k, h: h / k };
      }
      function img(o, X, Y, w, h, a) { if (a !== undefined) c.globalAlpha = a; c.drawImage(o.cv, Math.round(X * dpr), Math.round(Y * dpr), Math.round(w * dpr), Math.round(h * dpr)); c.globalAlpha = 1; draws++; }
      function sprAt(sp, X, Y, scale, mirror) { /* kotva spritu do (X,Y) css, scale = css px na jednotku spritu */ var m = scale * dpr / sp.k; if (mirror) { c.setTransform(-1, 0, 0, 1, Math.round(X * dpr) + Math.round(sp.ax * m), Math.round(Y * dpr) - Math.round(sp.ay * m)); c.drawImage(sp.cv, 0, 0, sp.w * m, sp.h * m); c.setTransform(1, 0, 0, 1, 0, 0); } else c.drawImage(sp.cv, Math.round(X * dpr - sp.ax * m), Math.round(Y * dpr - sp.ay * m), sp.w * m, sp.h * m); draws++; }
      var INTRO_LEN = 3.0;
      function drawIntro() {
        if (!INTRO.built || INTRO.gen !== sizeGen) buildIntro();
        var t = introT, u = Math.min(W, H) * 0.5, gy = H * 0.86, k = Math.min(dpr0, 2);
        /* závoj přes cestu (zahrádka) */
        c.globalAlpha = 0.55 * Math.min(1, t * 4) * (t > INTRO_LEN - 0.4 ? (INTRO_LEN - t) / 0.4 : 1); c.drawImage(MISC.px.cv, 0, 0, cv.width, cv.height); c.globalAlpha = 1; draws++;
        var fade = t > INTRO_LEN - 0.45 ? Math.max(0, (INTRO_LEN - t) / 0.45) : 1;
        /* plot vpravo a kočka na něm; po 1.5 s skočí a uteče */
        var fx = W * 0.8; sprAt(INTRO.fence, fx, gy - u * 0.12, u * 0.5, false);
        if (t < 1.55) sprAt(INTRO.catS, fx + u * 0.05, gy - u * 0.12 - u * 0.48, u * 0.7, true);
        else { var cu = (t - 1.55) / 0.6; if (cu < 1) sprAt(INTRO.catR, fx + u * 0.05 + cu * W * 0.5, gy - u * 0.12 - u * 0.48 + Math.sin(cu * Math.PI) * -u * 0.3 + cu * u * 0.35, u * 0.7, false); }
        /* Missi sedí u hromádky s kytičkou */
        var mx = W * 0.5, mw = INTRO.m1.w, dash = t > 2.2 ? (t - 2.2) / 0.8 : 0;
        c.globalAlpha = fade; sprAt(INTRO.pile, mx + mw * 0.42, gy - u * 0.02, u * 0.9, false); c.globalAlpha = 1;
        var mi = t > 1.45 ? INTRO.m2 : INTRO.m1, bob = t > 1.45 && t < 2.2 ? Math.sin(t * 30) * 2 : 0;
        img(mi, mx - mw / 2 + dash * W * 0.6, gy - mw * 0.95 + bob - dash * 20, mw, mw, fade);
        /* babička přiběhne zleva a křičí */
        if (t > 0.55) {
          var lu = Math.min(1, (t - 0.55) / 0.35), lx = -u * 0.6 + lu * (W * 0.16 + u * 0.6), sw3 = Math.sin(t * 16) > 0;
          sprAt(sw3 ? INTRO.lady : INTRO.lady2, lx, gy, u * 0.55, false);
          if (t > 0.8) { var bu = Math.min(1, (t - 0.8) / 0.15), bw = INTRO.bub.w * bu, bh = INTRO.bub.h * bu; img(INTRO.bub, lx + u * 0.08, gy - u * 1.2 - bh, bw, bh, fade); }
        }
      }
      function skipIntro() { if (mode !== 'intro') return; introT = INTRO_LEN; }

      /* ---------------- konec: babička hrozí prstem, Missi dělá psí oči ---------------- */
      var END = { gen: -1, m: [], lady: [] };
      function buildEnd() {
        var u = Math.min(W, H) * 0.6, k = Math.min(dpr0, 2);
        END.m = [0, 1].map(function (bl) { var cvM = document.createElement('canvas'); drawPortrait(cvM, u, outfit, { turn: 1, puppy: 1, mouth: 0.08, tongue: 0, eye: bl ? 0.12 : 1, ear: -0.35, earN: -0.35, tilt: 0.12 }); return { cv: cvM, w: cvM.width / Math.min(window.devicePixelRatio || 1, 2) }; });
        END.lady = [-0.35, 0, 0.35].map(function (a) { return mkSpr(null, -0.6, 0.6, -0.05, 2.1, u * k / 2.1 * 1.15, function (q) { drawLadyFront(q, 1, a); }); });
        END.bub = bubble('Ty jedna, ty jedna!', '#2B1E22');
        END.gen = sizeGen * 100 + outfitGen;
      }
      function startCaught() {
        mode = 'caught'; endT = 0; shake = 0.3; api.haptic(40); banner.style.animation = 'none'; banner.style.opacity = '0';
        hud.style.opacity = '0'; failLine = FAIL_LINES[(Math.random() * FAIL_LINES.length) | 0];
        if (END.gen !== sizeGen * 100 + outfitGen) buildEnd();
        finishRun();
      }
      function drawEnding() {
        /* scéna nad kartou (na šířku vlevo od karty) */
        var t = endT, a = Math.min(1, t * 3), availW = LP.wide ? W * 0.58 : W, availH = LP.wide ? H : H - Math.min(H * 0.56, 330);
        c.globalAlpha = 0.5 * a; c.drawImage(MISC.px.cv, 0, 0, cv.width, cv.height); c.globalAlpha = 1; draws++;
        var sH = Math.max(120, availH * 0.82), gy = availH * 0.96, cxs = availW * 0.5, in1 = easeIO(Math.min(1, t / 0.45));
        var mw = Math.min(sH * 0.8, availW * 0.48) * (0.75 + 0.25 * in1), mi = END.m[(t % 3.2) > 3.0 ? 1 : 0];
        img(mi, cxs + mw * 0.05, gy - mw * 0.97, mw, mw, a);
        var fin = Math.sin(t * 9), li = fin > 0.35 ? 2 : fin < -0.35 ? 0 : 1, ls = sH * 0.78 / 2.0, lx = cxs - mw * 0.32 - (1 - in1) * availW * 0.5;
        sprAt(END.lady[li], lx, gy + 2, ls, false);
        if (t > 0.6) { var bu = Math.min(1, (t - 0.6) / 0.15), bw = END.bub.w * bu, bh = END.bub.h * bu; img(END.bub, clamp(lx - bw * 0.2, 4, W - bw - 4), Math.max(4, gy - ls * 2.0 - bh - 4), bw, bh, 1); }
      }

      /* nečinná animace portrétu (jen mimo běh, ~10 snímků/s): mrkání, cuk uchem, naklonění hlavy, vrtění; po koupi funí s jazykem */
      var IO = { t: 0, eye: 1, ear: 0, tilt: 0, mouth: 0.45, tongue: 0.45 };
      function idleOpts(t, excited) {
        var c7 = t % 7;
        IO.t = t; IO.eye = (t % 3.7) < 0.13 ? 0.1 : 1;
        IO.ear = c7 > 2.0 && c7 < 2.25 ? 0.35 : 0;
        IO.tilt = c7 > 4 && c7 < 5.6 ? Math.sin((c7 - 4) / 1.6 * Math.PI) * 0.18 : 0;
        var pant = excited ? 1 : 0.35; IO.mouth = 0.4 + 0.12 * pant * Math.sin(t * 14); IO.tongue = 0.3 + 0.4 * pant + 0.1 * Math.sin(t * 14);
        return IO;
      }
      /* ---------------- HUD ---------------- */
      var hS = -1, hB = -1, hK = -1, hM = '';
      function hudUpdate(force) {
        var shown = mode === 'run' || mode === 'pause' || mode === 'count' ? scoreOf(b) : finalScore;
        if (force || shown !== hS || b.balls !== hB || b.bones !== hK || mode !== hM) {
          hS = shown; hB = b.balls; hK = b.bones; hM = mode;
          distNum.textContent = nf(shown); ballChip.n.textContent = String(b.balls); boneChip.n.textContent = String(b.bones);
          boneChip.box.style.display = b.bones ? 'flex' : 'none';
          ['teri', 'miki'].forEach(function (r) {
            var v = info.best[r], ch = recChips[r];
            if (v === null || v === undefined) { ch.box.style.display = 'none'; return; }
            ch.box.style.display = 'flex'; ch.t.textContent = (r === me ? 'Ty' : ui.names[r]) + ' ' + nf(v) + ' m'; ch.box.style.opacity = shown > v ? '.5' : '1';
          });
        }
        /* časovače vylepšení (aktualizace jen při změně kroku) */
        var vals = [b.mag / cfg.mag, b.shield / cfg.shield, b.x2 / cfg.x2, b.zoom / cfg.zoom, b.sq / cfg.sq], secs = [b.mag, b.shield, b.x2, b.zoom, b.sq];
        for (var i = 0; i < POWS.length; i++) {
          var p = POWS[i], v2 = mode === 'run' || mode === 'pause' || mode === 'count' ? vals[i] : 0, on = v2 > 0, q = on ? Math.ceil(v2 * 40) : -1;
          if (on !== p.on) { p.on = on; p.box.style.display = on ? 'flex' : 'none'; }
          if (on && q !== p.q) { p.q = q; p.bar.style.transform = 'scaleX(' + (q / 40) + ')'; }
          var sc2 = on ? Math.ceil(secs[i]) : -1; if (on && sc2 !== p.s) { p.s = sc2; p.sec.textContent = sc2 + ' s'; p.box.style.opacity = secs[i] < 1.5 ? '.6' : '1'; }
        }
      }
      /* ---------------- výsledková karta ---------------- */
      var finalEl = null, diagEl = null, diagT = 0, lastStats = { fps: 0, h50: 0, dpr: 2, dr: 0, drM: 0 };
      function diagText() { var n = lastStats.h50, w = n === 1 ? 'zásek' : n >= 2 && n <= 4 ? 'záseky' : 'záseků'; return Math.round(lastStats.fps) + ' fps · ' + n + ' ' + w + ' · ' + (Math.round(lastStats.dpr * 10) / 10) + 'x · ' + Math.round(lastStats.dr || 0) + ' kreseb (max ' + (lastStats.drM || 0) + ')'; }
      function showDiag() { if (gone || !diagEl) return; diagEl.textContent = diagText(); diagEl.style.display = 'block'; api.haptic(8); }
      var cardEl = null;
      function showCard() {
        cardWrap.textContent = ''; cardWrap.style.display = 'flex';
        var r = result, sc = finalScore, oName = ui.names[other], oAcc = other === 'teri' ? 'Teri' : 'Mikiho', small = H < 520;
        var top = el('div', { style: 'display:flex;align-items:center;gap:10px' }, [
          el('div', { style: 'font:600 13px ' + F_SANS + ';color:#6E595F;flex:1 1 0;min-width:0', text: failLine }),
          r && r.record ? el('div', { 'data-newrec': '', style: 'padding:5px 11px;border-radius:999px;background:#E8B23A;color:#fff;font:700 13px ' + F_SANS + ';white-space:nowrap;animation:utPulse 1.4s ease-in-out infinite', text: 'Nový rekord!' }) : null
        ]);
        finalEl = el('div', { 'data-final': String(sc), style: 'font:600 ' + (small ? 36 : 44) + 'px/1.05 ' + F_SER + ';color:#2B1E22;-webkit-touch-callout:none;touch-action:none', text: nf(sc) });
        var earn = el('div', { 'data-earn': b.balls + ',' + b.bones, style: 'margin-left:auto;display:flex;flex-direction:column;align-items:flex-end;gap:3px;font:600 13px ' + F_SANS + ';color:#2B1E22' }, [
          el('div', { style: 'display:flex;align-items:center;gap:5px' }, [ballIc(12), el('span', { text: '+' + b.balls })]),
          b.bones ? el('div', { style: 'display:flex;align-items:center;gap:5px' }, [boneIc(12), el('span', { text: '+' + b.bones })]) : null]);
        var big = el('div', { style: 'display:flex;align-items:baseline;gap:6px;margin-top:2px' }, [finalEl, el('div', { style: 'font:600 16px ' + F_SANS + ';color:#6E595F', text: 'm' }), earn]);
        diagEl = el('div', { 'data-diag': '', style: 'display:none;font:500 11px ' + F_SANS + ';color:#9B868B;margin-top:2px' });
        finalEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); clearTimeout(diagT); diagT = setTimeout(showDiag, 1000); });
        finalEl.addEventListener('pointerup', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointercancel', function () { clearTimeout(diagT); }); finalEl.addEventListener('pointerleave', function () { clearTimeout(diagT); });
        var myB = r && !r.failed && !r.skipped && r.best !== undefined && r.best !== null ? r.best : info.myBest, oB = r && r.other !== undefined && r.other !== null ? r.other : info.otherBest;
        function chip(label, val, col, bg, hi) { return el('div', { 'data-chip': label, style: 'flex:1 1 0;min-width:0;padding:7px 10px;border-radius:14px;background:' + bg + ';border:1px solid ' + (hi ? col : '#EFE2DC') + ';display:flex;align-items:baseline;gap:6px' }, [el('span', { style: 'font:600 12px ' + F_SANS + ';color:' + col, text: label }), el('span', { style: 'margin-left:auto;font:600 17px ' + F_SER + ';color:#2B1E22;white-space:nowrap', text: val === null || val === undefined ? '–' : nf(val) + ' m' })]); }
        var chips = el('div', { style: 'display:flex;gap:8px;margin-top:8px' }, [chip('Ty', myB, ui.color(me), ui.light(me), true), chip(oName, oB, ui.color(other), '#fff', false)]);
        var msg = '';
        if (!r) msg = 'Ukládám…'; else if (r.failed) msg = 'Výsledek se neuložil.'; else if (r.skipped) msg = 'Missi ani nevyběhla. Zkus to znovu!';
        else if (r.beat) msg = 'Překonal' + (me === 'teri' ? 'a' : '') + ' jsi ' + oAcc + '! 👑';
        else if (oB !== null && oB !== undefined && sc < oB) msg = 'Na ' + oAcc + ' chybělo ' + nf(oB - sc) + ' m.';
        else if (r.record && r.prev === null) msg = 'První rekord — a je to tady.'; else if (r.record) msg = 'Tvůj nový rekord!';
        else if (myB !== null && myB !== undefined) msg = 'Na tvůj rekord chybělo ' + nf(myB - sc) + ' m.';
        var msgEl = el('div', { 'data-msg': '', style: 'font:500 13px/1.35 ' + F_SANS + ';color:#2B1E22;margin-top:8px', text: msg });
        var gBox = el('div', { style: 'display:flex;flex-direction:column;gap:4px;margin-top:8px' }); goalRows(gBox, true);
        if (goalsDone.length) gBox.insertBefore(el('div', { 'data-goal-done': '', style: 'font:600 12.5px ' + F_SANS + ';color:#4E8F6B', text: 'Splněno: ' + goalsDone.map(function (g) { return g.txt + ' (+' + g.rb + (g.rk ? ', ' + g.rk + ' 🦴' : '') + ')'; }).join(', ') }), gBox.firstChild);
        var btns = el('div', { style: 'display:flex;gap:8px;margin-top:10px' });
        if (r && r.failed) { var rb = el('button', { class: 'ut-btn s', 'data-retry': '', style: 'flex:1 1 0' }, 'Uložit znovu'); rb.addEventListener('click', function (e) { e.stopPropagation(); msgEl.textContent = 'Ukládám…'; Promise.resolve(api.submit(finalScore)).then(function (r2) { if (gone) return; result = r2 || { failed: true }; info = api.info ? api.info() : info; showCard(); }); }); btns.appendChild(rb); }
        var again = el('button', { class: 'ut-btn p', 'data-again': '', style: 'flex:1 1 0' }, 'Běžet znovu');
        var shop = el('button', { class: 'ut-btn s', 'data-shop': '', style: 'flex:1 1 0' }, 'Šatník a obchod');
        again.addEventListener('click', function (e) { e.stopPropagation(); if (T - overT > 0.3) startRun(false); });
        shop.addEventListener('click', function (e) { e.stopPropagation(); openShop('over'); });
        btns.appendChild(again); btns.appendChild(shop);
        cardEl = el('div', { class: 'ut-card', 'data-card': '', style: 'width:min(100%,' + (LP.wide ? 400 : 380) + 'px);max-height:100%;overflow:auto;padding:' + (small ? '10px 12px' : '14px 16px') }, [top, big, diagEl, chips, msgEl, gBox, btns]);
        cardWrap.appendChild(cardEl);
      }
      /* ---------------- přechody ---------------- */
      function startRun(withIntro) {
        if (!ready) pump(-1);
        if (!MISC.flag.teri) buildFlags();
        cardWrap.style.display = 'none'; startWrap.style.display = 'none'; shopWrap.style.display = 'none';
        newRun();
        if (withIntro && !introDone) { mode = 'intro'; introT = 0; skipEl.style.display = 'flex'; hud.style.opacity = '0'; }
        else beginRun();
      }
      function beginRun() { mode = 'run'; skipEl.style.display = 'none'; hud.style.opacity = '1'; acc = 0; runStatReset(); introDone = true; hudUpdate(true); zoomFx = 0.7; dust(b.x, 6); }   /* vyražení ze startu: krátký záběr + prach */
      skipEl.addEventListener('click', function (e) { e.stopPropagation(); skipIntro(); });
      skipEl.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
      function buildFlags() {
        ['teri', 'miki'].forEach(function (r) {
          var v = info.best[r]; var label = (r === me ? 'Ty' : ui.names[r]) + (v ? ' ' + nf(v) + ' m' : '');
          MISC.flag[r] = mkSpr(MISC.flag[r], -0.1, 1.4, -0.05, 2.1, Math.min(LP.F / 6 * dpr0, 260), function (q) {
            q.fillStyle = '#7C5434'; q.fillRect(-0.03, 0, 0.06, 2.0);
            q.beginPath(); q.moveTo(0.03, 1.98); q.lineTo(1.3, 1.98); q.lineTo(1.3, 1.55); q.lineTo(0.03, 1.55); q.closePath(); q.fillStyle = ui.color(r); q.fill();
            q.save(); q.scale(1, -1); q.fillStyle = '#fff'; q.font = '700 0.26px Inter,system-ui,sans-serif'; q.textBaseline = 'middle'; q.fillText(label, 0.1, -1.765, 1.15); q.restore();
          });
        });
      }

      /* ---------------- smyčka ---------------- */
      var lastDt = 0.016;
      function advance(dt) {
        T += dt; lastDt = dt; camStep(dt);
        if (mode === 'run') {
          acc += dt; var n = 0;
          while (acc >= DT - 1e-9 && n < 8 && mode === 'run') { tick(); acc -= DT; n++; }
          if (acc > DT * 2) acc = DT * 0.5;
        } else if (mode === 'intro') { introT += dt; if (introT >= INTRO_LEN) beginRun(); }
        else if (mode === 'caught') { endT += dt; if (endT > 1.9) { mode = 'over'; overT = T; showCard(); } }
        else if (mode === 'over') endT += dt;
        else if (mode === 'count') { countT -= dt; countEl.style.display = 'block'; countEl.textContent = String(Math.max(1, Math.ceil(countT / 0.6))); if (countT <= 0) { mode = 'run'; acc = 0; countEl.style.display = 'none'; } }
        if (mode === 'pause') { countEl.style.display = 'block'; countEl.textContent = '❚❚'; } else if (mode !== 'count' && countEl.style.display !== 'none') countEl.style.display = 'none';
        if (shake > 0) shake = Math.max(0, shake - dt * 0.9);
        updParticles(dt);
        if (mode === 'run' || mode === 'count' || mode === 'pause') hudUpdate(false);
        if (mode === 'start' && startPortrait && (portraitDirty || Math.floor(T / 0.1) !== Math.floor((T - dt) / 0.1))) { portraitDirty = false; drawPortrait(startPortrait, parseFloat(startPortrait.style.width), outfit, idleOpts(T, false)); }
        if (mode === 'shop' && shopPortrait && Math.floor(T / 0.1) !== Math.floor((T - dt) / 0.1)) drawShopPortrait();
      }
      var frameMs = new Float32Array(900), workMs = new Float32Array(900), drawN = new Uint16Array(900), frameN = 0;
      function frame(now) {
        raf = 0; if (gone) return;
        raf = requestAnimationFrame(frame);
        if (!W && !layout()) return;
        var dt = lastNow ? (now - lastNow) / 1000 : 0.016, rawDt = dt; lastNow = now;
        if (dt > 0.1) dt = 0.1; if (dt < 0) dt = 0;
        var w0 = performance.now();
        if (!manual) advance(dt * timeScale);
        render(mode === 'run' ? acc / DT : 1);
        var wk = performance.now() - w0;
        frameMs[frameN % 900] = rawDt * 1000; workMs[frameN % 900] = wk; drawN[frameN % 900] = draws; frameN++;
        if (mode === 'run' && !manual) { runStat(rawDt * 1000, wk); adapt(rawDt * 1000, wk); }
      }
      var ST = { n: 0, sum: 0, h25: 0, h50: 0, max: 0, wsum: 0, wmax: 0, dmax: 0, dsum: 0 }, STH = new Float32Array(6000), STW = new Float32Array(6000);
      function runStatReset() { ST.n = 0; ST.sum = 0; ST.h25 = 0; ST.h50 = 0; ST.max = 0; ST.wsum = 0; ST.wmax = 0; ST.dmax = 0; ST.dsum = 0; buildsRun = 0; }
      function runStat(ms, wk) {
        if (runT < 0.3 || ms > 1000) return;
        if (ST.n < 6000) { STH[ST.n] = ms; STW[ST.n] = wk; }
        ST.n++; ST.sum += ms; if (ms > 25) ST.h25++; if (ms > 50) ST.h50++; if (ms > ST.max) ST.max = ms; ST.wsum += wk; if (wk > ST.wmax) ST.wmax = wk; ST.dsum += draws; if (draws > ST.dmax) ST.dmax = draws;
      }
      /* adaptivní rozlišení (jako Missi běží): rozhoduje se brzy, max. 2 snížení; ustálených 30 fps (úsporný režim) se nesnižuje */
      var AQ = new Float32Array(240), aqN = 0, aqWin = 0, aqW = 0, playT = 0, cap30 = false, qDrops = 0;
      function adapt(ms, wk) {
        playT += ms / 1000; if (playT < 0.8 || aqWin >= 3 || qDrops >= 2 || cap30) return;
        if (aqN < 240) AQ[aqN++] = ms; aqW += wk;
        var sum = 0; for (var i = 0; i < aqN; i++) sum += AQ[i];
        if (sum < 2000) return;
        var srt = Array.prototype.slice.call(AQ, 0, aqN).sort(function (x, y) { return x - y; }), med = srt[aqN >> 1], wkm = aqW / aqN;
        var in30 = 0, slow = 0; for (i = 0; i < aqN; i++) { if (AQ[i] > 29 && AQ[i] < 38) in30++; if (AQ[i] > 40) slow++; }
        if (wkm < 10 && ((in30 > aqN * 0.92 && slow === 0) || (in30 > aqN * 0.85 && slow < aqN * 0.02 && dprK < 1))) cap30 = true;   /* ustálených 30 fps i po snížení rozlišení = úsporný režim */
        else if ((sum / aqN > 20 || med > 19.5) && dprK > 0.6) { dprK = dprK > 0.9 ? 0.75 : 0.6; qDrops++; layoutCanvasOnly(); }
        aqN = 0; aqW = 0; aqWin++;
      }
      function layoutCanvasOnly() { dpr = dpr0 * dprK; cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }

      newRun();
      layout();
      buildStart();
      raf = requestAnimationFrame(frame);

      /* ---------------- testovací háček (jen ?dev) ---------------- */
      if (DEV) {
        window.__utekTest = {
          seed: function (n) { nextSeed = n; },
          start: function (intro) { if (mode === 'start' || mode === 'over') startRun(!!intro); },
          skipIntro: function () { skipIntro(); },
          state: function () {
            return { mode: mode, z: b.z, x: b.x, y: b.y, lane: b.lane, air: b.air, slide: b.slide, stum: b.stum, close: b.close, caught: b.caught, hits: b.hits, score: scoreOf(b), finalScore: finalScore,
              balls: b.balls, bones: b.bones, bonus: b.bonus, jumps: b.jumps, slides: b.slides, near: b.near, cats: b.cats, powers: b.powers, mag: b.mag, shield: b.shield, zoom: b.zoom, x2: b.x2,
              submitted: submitted, submits: submits, result: result, cardShown: cardWrap.style.display !== 'none' && !!cardWrap.firstChild, ready: ready, jobs: jobs.length, builds: builds, buildsRun: buildsRun,
              W: W, H: H, dpr: dpr, lanePx: LP.lane, hz: LP.hz, feet: LP.feet, seed: seed, T: T, runT: runT, raf: !!raf, saves: saves, storeWrites: storeWrites, earnSaved: earnSaved, acts: acts,
              hints: save.hints, hintOn: hintOn, hintT: hintT, wallet: { balls: save.balls, bones: save.bones }, eq: save.eq, owned: save.owned, up: save.up, goals: save.goals, catGap: catGap, ladyGap: ladyGap, introT: introT, qDrops: qDrops, cap30: cap30, draws: draws, outfit: outfit };
          },
          manual: function (on) { manual = !!on; },
          step: function (n) { for (var i = 0; i < n; i++) advance(DT); render(mode === 'run' ? acc / DT : 1); return mode; },
          render: function () { render(mode === 'run' ? acc / DT : 1); return draws; },
          act: function (a) { act(a); },
          timeScale: function (k) { timeScale = k; },
          autopilot: function (on) { autoOn = !!on; bot = null; },
          teleport: function (m) { b.z = m; b.pz = m; b.i0 = 0; b.j0 = 0; G = new Gen(seed); Wd = new World(); G.z = m + 30; G.pZ = m + 10; G.made = 1; while (G.z < m + 120) G.next(Wd); bot = null; },
          forceHit: function () { if (mode !== 'run') return; var o = { z: b.z, lane: b.lane, k: 'log', c: LOW, h: 0.42, y0: 0, d: 0.55, hit: 0, passed: false, nearF: false, seed: 1 }; Wd.obs.splice(b.i0, 0, o); b.y = 0; b.air = false; b.inv = 0; },
          give: function (bb, kk) { save.balls += bb; save.bones += kk; persist(); refreshMeta(); },
          diag: function () { return diagText(); },
          stats: function () {
            var n = Math.min(ST.n, 6000), a = Array.prototype.slice.call(STH, 0, n).sort(function (x, y) { return x - y; }), w = Array.prototype.slice.call(STW, 0, n).sort(function (x, y) { return x - y; });
            return { frames: ST.n, avgMs: ST.n ? ST.sum / ST.n : 0, p50: a[n >> 1] || 0, p95: a[Math.floor(n * 0.95)] || 0, max: ST.max, h25: ST.h25, h50: ST.h50, workAvg: ST.n ? ST.wsum / ST.n : 0, workP95: w[Math.floor(n * 0.95)] || 0, workMax: ST.wmax, drawAvg: ST.n ? ST.dsum / ST.n : 0, drawMax: ST.dmax, buildsRun: buildsRun, dpr: dpr, drops: qDrops, cap30: cap30 };
          },
          frames: function (reset) { var n = Math.min(frameN, 900), a = [], w = [], d = []; for (var i = 0; i < n; i++) { a.push(frameMs[i]); w.push(workMs[i]); d.push(drawN[i]); } if (reset) frameN = 0; return { ms: a, work: w, draws: d }; },
          buildAll: function () { var t0 = performance.now(); pump(-1); return performance.now() - t0; },
          invalidate: function () { invalidate(); },
          dprK: function (k) { dprK = k; layoutCanvasOnly(); },
          outfit: function (o) { save.eq = { head: o.head || '', face: o.face || '', neck: o.neck || '', body: o.body || '' }; applyOutfit(); },
          obs: function (ahead) { return Wd.obs.filter(function (o) { return o.z > b.z - 1 && o.z < b.z + (ahead || 30); }).map(function (o) { return [o.k, o.lane, +o.z.toFixed(1)]; }); },
          dcm: function () { return DCM.slice(); },
          plog: function (on) { var l = PROBE; PROBE = on ? [] : null; return l; },
          cam: function () { return { x: camX, y: camY, he: camHe, Zf: Zf, F: LP.F, camH: LP.camH, cx: LP.cx, hz: LP.hz, lane: LP.lane, feet: LP.feet }; },
          snow: function (on) { snowOn = !!on; },
          fx: function (o) { for (var k in o) FX[k] = o[k]; },
          goalNear: function () { goals = checkDay(); for (var i = 0; i < 3; i++) save.goals.p[i] = goals[i].n; return goals.map(function (g) { return [g.id, g.n, g.rb, g.rk]; }); },
          power: function (k) { b[k] = cfg[k]; if (k === 'zoom') b.vm = 1.2; },
          bot: function () { return bot ? { plan: bot.plan, ri: bot.ri } : null; },
          probe: function () { /* poloha Missi a nejbližší překážky na obrazovce (css px) pro test plynulosti */
            var a = 0; proj(mxI, myI * JUMP_VIS, DZM); var mX = PX * Zf + oX, mY = PY * Zf + oY, o = null;
            for (var i = b.i0; i < Wd.obs.length; i++) { if (Wd.obs[i].z > mzI + 3) { o = Wd.obs[i]; break; } }
            var oy = null, ok = null; if (o) { proj(o.lane - 1, 0, o.z - camZ); oy = PY * Zf + oY; ok = PK * Zf; }
            return { mX: mX, mY: mY, oY: oy, oK: ok, ok: o ? o.k : null, camZ: camZ, gph: (((camZ % GPZ) + GPZ) % GPZ) / GPZ * GK_N, idx: msIndex() };
          }
        };
      }

      return {
        update: function (inf) { info = inf; me = inf.me; other = inf.other; if (mode !== 'run' && mode !== 'pause' && mode !== 'count') { buildMarkers(); MISC.flag = {}; } hudUpdate(true); },
        destroy: function () {
          if (mode === 'run' || mode === 'pause' || mode === 'count') bank(false);
          gone = true; if (raf) cancelAnimationFrame(raf); raf = 0; ro.disconnect(); clearTimeout(diagT);
          root.removeEventListener('pointerdown', onDown); window.removeEventListener('pointermove', onMove); window.removeEventListener('pointerup', onUp); window.removeEventListener('pointercancel', onUp);
          window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('pagehide', onHide);
          if (DEV && window.__utekTest) delete window.__utekTest;
          if (root.parentNode) root.parentNode.removeChild(root);
        }
      };
    }
  });
})();
