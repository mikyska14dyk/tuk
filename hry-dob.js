/* Dobývání (dob) — jádro: mapa krajů, pravidla, výběr otázek, stavový automat.
   Čisté funkce bez DOM (testuje se i v node: tdob_unit.js). Stav je JSON, časy jsou v ms „serverového" času.
   Fáze (s.p.k): invite → ready → base (2×) → [tip → tipres → pick (3×)]×4 → [atk → abcd → abres (→ tip → tipres)]×12 → end → done. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var ROLE = { teri: 1, miki: 2 }, WHO = [null, 'teri', 'miki'];
  var T = { BASE: 15000, TIP: 15000, PICK: 10000, ATK: 10000, ABCD: 15000, LEAD: 1200, TIPRES: 3800, ABRES: 3200, SKIP: 2600, COUNT: 3800, GRACE: 1200, END: 1500 };
  var TURNS = 12, TOWERS = 3, PTS = { SPREAD: 200, TAKE: 400, DEF: 100, BASE: 1000 };
  function other(r) { return r === 'miki' ? 'teri' : 'miki'; }

  /* ---------- mapa ---------- */
  var ADJ = {}, IDS = [];
  'PHA:STC|STC:PHA,JHC,PLK,ULK,LBK,HKK,PAK,VYS|JHC:STC,PLK,VYS,JHM|PLK:STC,JHC,KVK,ULK|KVK:PLK,ULK|ULK:KVK,PLK,STC,LBK|LBK:ULK,STC,HKK|HKK:LBK,STC,PAK|PAK:HKK,STC,VYS,JHM,OLK|VYS:STC,JHC,JHM,PAK|JHM:JHC,VYS,PAK,OLK,ZLK|OLK:PAK,JHM,ZLK,MSK|ZLK:JHM,OLK,MSK|MSK:OLK,ZLK'
    .split('|').forEach(function (x) { var a = x.split(':'); IDS.push(a[0]); ADJ[a[0]] = a[1].split(','); });
  var NAMES = { PHA: 'Praha', STC: 'Středočeský', JHC: 'Jihočeský', PLK: 'Plzeňský', KVK: 'Karlovarský', ULK: 'Ústecký', LBK: 'Liberecký', HKK: 'Královéhradecký', PAK: 'Pardubický', VYS: 'Vysočina', JHM: 'Jihomoravský', OLK: 'Olomoucký', ZLK: 'Zlínský', MSK: 'Moravskoslezský' };
  /* registr map: pravidla se ptají jen na definici mapy uloženou ve stavu (s.map), nic o českých krajích v nich není */
  Z.maps = Z.maps || {};
  Z.maps.cz = { id: 'cz', ids: IDS, adj: ADJ, noBase: ['PHA', 'STC'], names: NAMES };
  function mapOf(s) { return Z.maps[(s && s.map) || 'cz'] || Z.maps.cz; }
  function freeList(s) { return mapOf(s).ids.filter(function (r) { return !s.own[r]; }); }
  function terr(s, v) { return mapOf(s).ids.filter(function (r) { return s.own[r] === v; }); }
  function touches(s, r, v) { return mapOf(s).adj[r].some(function (x) { return s.own[x] === v; }); }
  /* kde smí mít hráč základnu: volný kraj, ne Praha ani Středočeský, ne vedle základny soupeře */
  function baseLegal(s, who) {
    var ob = s.base[ROLE[other(who)]], M = mapOf(s);
    return M.ids.filter(function (r) { return !s.own[r] && M.noBase.indexOf(r) < 0 && r !== ob && !(ob && M.adj[ob].indexOf(r) >= 0); });
  }
  /* rozebírání: volné kraje sousedící s vlastním územím; když žádný takový není, kterýkoli volný */
  function pickLegal(s, who) {
    var v = ROLE[who], f = freeList(s), near = f.filter(function (r) { return touches(s, r, v); });
    return near.length ? near : f;
  }
  /* útok: soupeřovy kraje sousedící s vlastním územím */
  function atkLegal(s, who) { var v = ROLE[who], o = ROLE[other(who)]; return mapOf(s).ids.filter(function (r) { return s.own[r] === o && touches(s, r, v); }); }
  function score(s) {
    var out = { teri: 0, miki: 0 };
    mapOf(s).ids.forEach(function (r) { var v = s.own[r]; if (v) out[WHO[v]] += s.val[r] || 0; });
    out.teri += (s.def[1] || 0) * PTS.DEF; out.miki += (s.def[2] || 0) * PTS.DEF;
    return out;
  }
  function count(s, v) { return terr(s, v).length; }

  /* počet kol rozdělování: volných krajů je (počet − 2 základny), za kolo se rozeberou 3 (vítěz 2, poražený 1); poslední kolo dá, co zbylo */
  function rounds(s) { return Math.ceil((mapOf(s).ids.length - 2) / 3); }
  /* ---------- náhoda a výběr otázek ---------- */
  function hash(x) { var h = 2166136261; x = String(x); for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* pořadí otázek na celou hru: závisí jen na semínku (id hry), bez opakování, nedávno viděné až na konec, kategorie se střídají */
  function pickIds(pool, n, seenSet, rnd) {
    var cand = shuffle(pool.slice(), rnd), out = [], cc = {}, used = {};
    while (out.length < n && out.length < cand.length) {
      var best = -1, bc = 1e9;
      for (var i = 0; i < cand.length; i++) {
        var x = cand[i]; if (used[x.id]) continue;
        var cost = (seenSet[x.id] ? 100 : 0) + (cc[x.cat] || 0) * 3 + rnd();
        if (cost < bc) { bc = cost; best = i; }
      }
      if (best < 0) break;
      var p = cand[best]; used[p.id] = 1; cc[p.cat] = (cc[p.cat] || 0) + 1; out.push(p.id);
    }
    return out;
  }
  function select(bankA, bankT, seen, seed) {
    var seenSet = {}; (seen || []).forEach(function (id) { seenSet[id] = 1; });
    var h = hash(seed);
    return { qa: pickIds(bankA || [], 40, seenSet, rng(h)), qt: pickIds(bankT || [], 30, seenSet, rng(h ^ 0x9E3779B9)) };
  }
  /* další otázka: z připraveného pořadí; když dojde, první nepoužitá z banky (stejně na obou zařízeních) */
  function nextQ(s, c, kind) {
    var list = kind === 'a' ? s.qa : s.qt, ptr = kind === 'a' ? s.ia : s.it, look = kind === 'a' ? c.abcd : c.tip, q = null;
    if (ptr < list.length) q = look(list[ptr]);
    else {
      var pool = (kind === 'a' ? c.poolA() : c.poolT()) || [], un = pool.filter(function (x) { return s.used.indexOf(x.id) < 0; });
      if (!un.length) un = pool;
      if (un.length) q = un[hash(s.seed + ':' + kind + ptr) % un.length];
    }
    if (!q) return null;
    if (kind === 'a') s.ia++; else s.it++;
    if (s.used.indexOf(q.id) < 0) s.used.push(q.id);
    if (kind === 't') return { id: q.id, cat: q.cat || '', q: q.q, a: Number(q.a), unit: q.unit || '' };
    var perm = shuffle([0, 1, 2, 3], rng(hash(s.seed + ':' + q.id)));      /* v bance je správná odpověď první → zamíchat */
    return { id: q.id, cat: q.cat || '', q: q.q, o: perm.map(function (i) { return q.o[i]; }), c: perm.indexOf(0) };
  }
  /* číselný tip: jen číslice, mezery se smí; jinak null */
  function parseTip(x) {
    var t = String(x === null || x === undefined ? '' : x).replace(/[\s\u00a0\u202f]/g, '');
    return /^[0-9]{1,12}$/.test(t) ? Number(t) : null;
  }
  function auto(list, s, salt) { return list[hash(s.seed + ':' + salt) % list.length]; }

  /* ---------- stav ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function assign(s, b) { Object.keys(s).forEach(function (k) { delete s[k]; }); Object.keys(b).forEach(function (k) { s[k] = b[k]; }); }
  /* nová hra = výzva; otázky se vyberou, až ji druhý přijme (zná seznamy viděných otázek obou) */
  function create(by, first, opt, seen) {
    var mid = opt && opt.map && Z.maps[opt.map] ? opt.map : 'cz', own = {}, val = {}; Z.maps[mid].ids.forEach(function (r) { own[r] = 0; val[r] = 0; });
    return { v: 1, map: mid, by: by, first: first === 'miki' ? 'miki' : 'teri', seen: (seen || []).slice(-200), seed: '', own: own, val: val, base: { 1: null, 2: null }, tw: { 1: TOWERS, 2: TOWERS }, def: { 1: 0, 2: 0 },
      sr: 0, turn: 0, qa: [], qt: [], ia: 0, it: 0, used: [], hb: {}, p: { k: 'invite' } };
  }
  function attacker(s) { return s.turn % 2 === 0 ? s.first : other(s.first); }
  function pickWho(p) { return p.ord[p.i]; }
  /* čí je teď vstup (pro view): role, 'both', nebo null */
  function actor(s) {
    var p = s.p;
    if (p.k === 'base' || p.k === 'atk' || p.k === 'skip') return p.who;
    if (p.k === 'pick') return pickWho(p);
    if (p.k === 'tip' || p.k === 'abcd') return 'both';
    return null;
  }
  var INPUT = { base: 1, tip: 1, pick: 1, atk: 1, abcd: 1 };
  function deadline(s) {
    var p = s.p;
    if (p.k === 'base') return p.t0 + T.BASE;
    if (p.k === 'pick') return p.t0 + T.PICK;
    if (p.k === 'atk') return p.t0 + T.ATK;
    if (p.k === 'tip') return p.t + T.TIP;
    if (p.k === 'abcd') return p.t + T.ABCD;
    if (p.k === 'tipres' || p.k === 'abres' || p.k === 'skip') return p.t + p.d;
    return null;
  }

  /* ---------- kroky (každý vrací false, když chybí otázka z banky → krok se neprovede) ---------- */
  function finish(s, t, how, w) {
    var sc = score(s);
    s.p = { k: 'end', w: w || (sc.teri === sc.miki ? 'draw' : (sc.teri > sc.miki ? 'teri' : 'miki')), how: how, t: t, sc: sc };
    return true;
  }
  function startTip(s, c, ctx, t, extra) {
    var q = nextQ(s, c, 't'); if (!q) return false;
    s.p = { k: 'tip', ctx: ctx, q: q, t: t + T.LEAD, ans: {} };
    if (extra) { s.p.att = extra.att; s.p.r = extra.r; s.p.n = extra.n; }
    return true;
  }
  function startAbcd(s, c, att, r, n, t) {
    var q = nextQ(s, c, 'a'); if (!q) return false;
    s.p = { k: 'abcd', att: att, r: r, n: n, q: q, t: t + T.LEAD, ans: {} };
    return true;
  }
  function startTurn(s, c, t) {
    if (s.turn >= TURNS) return finish(s, t, 'body');
    var who = attacker(s);
    if (!atkLegal(s, who).length) s.p = { k: 'skip', who: who, t: t, d: T.SKIP };
    else s.p = { k: 'atk', who: who, t0: t };
    return true;
  }
  function doBase(s, c, who, r, t) {
    var v = ROLE[who]; s.own[r] = v; s.base[v] = r; s.val[r] = PTS.BASE;
    if (!s.base[ROLE[other(who)]]) { s.p = { k: 'base', who: other(who), t0: t }; return true; }
    return startTip(s, c, 'spread', t);
  }
  function doPick(s, c, r, t) {
    var p = s.p, v = ROLE[pickWho(p)]; s.own[r] = v; s.val[r] = PTS.SPREAD;
    if (!freeList(s).length) return startTurn(s, c, t);
    if (p.i + 1 >= p.ord.length) { s.sr++; return startTip(s, c, 'spread', t); }
    s.p = { k: 'pick', ord: p.ord, i: p.i + 1, t0: t };
    return true;
  }
  /* výsledek jedné otázky v bitvě: vrací 'keep' | 'take' | 'tower' | 'conquer' */
  function applyOut(s, att, r, attWon) {
    var va = ROLE[att], vd = ROLE[other(att)];
    if (!attWon) { s.def[vd]++; return 'keep'; }
    if (r === s.base[vd]) {
      s.tw[vd]--;
      if (s.tw[vd] > 0) return 'tower';
      mapOf(s).ids.forEach(function (x) { if (s.own[x] === vd) s.own[x] = va; });      /* základna padla: všechno území připadá útočníkovi */
      return 'conquer';
    }
    s.own[r] = va; s.val[r] = PTS.TAKE; return 'take';
  }
  function afterBattle(s, c, p, t) {
    if (p.res === 'tower') return startAbcd(s, c, p.att, p.r, (p.n || 0) + 1, t);
    if (p.res === 'conquer') return finish(s, t, 'base', p.att);
    s.turn++; return startTurn(s, c, t);
  }
  function dist(p, who) { var a = p.ans[who]; return a ? Math.abs(a.x - p.q.a) : null; }
  /* kdo byl blíž: menší vzdálenost; stejná → dřívější odpověď; bez odpovědi prohrává */
  function tipWinner(s, p) {
    var a = p.ans.teri, b = p.ans.miki, fallback = p.ctx === 'battle' ? other(p.att) : (hash(s.seed + ':' + p.q.id) & 1 ? 'teri' : 'miki');
    if (a && !b) return 'teri'; if (b && !a) return 'miki'; if (!a && !b) return fallback;
    var da = dist(p, 'teri'), db = dist(p, 'miki');
    if (da !== db) return da < db ? 'teri' : 'miki';
    if (a.t !== b.t) return a.t < b.t ? 'teri' : 'miki';
    return fallback;
  }
  function tipSettle(s, t) {
    var p = s.p, w = tipWinner(s, p), n = { k: 'tipres', ctx: p.ctx, q: p.q, ans: p.ans, w: w, t: t, d: T.TIPRES };
    if (p.ctx === 'battle') { n.att = p.att; n.r = p.r; n.n = p.n; n.res = applyOut(s, p.att, p.r, w === p.att); }
    s.p = n; return true;
  }
  function abSettle(s, t) {
    var p = s.p, def = other(p.att), ca = !!(p.ans[p.att] && p.ans[p.att].i === p.q.c), cd = !!(p.ans[def] && p.ans[def].i === p.q.c);
    var out = ca && cd ? 'tie' : (ca ? 'att' : 'def');
    s.p = { k: 'abres', att: p.att, r: p.r, n: p.n, q: p.q, ans: p.ans, out: out, res: out === 'tie' ? null : applyOut(s, p.att, p.r, out === 'att'), t: t, d: T.ABRES };
    return true;
  }
  /* jeden krok, který plyne jen z času; dl = konec fáze */
  function advance(s, c, dl) {
    var p = s.p, t = INPUT[p.k] ? dl + T.GRACE : dl;
    if (p.k === 'base') return doBase(s, c, p.who, auto(baseLegal(s, p.who), s, 'b' + p.who), t);
    if (p.k === 'pick') return doPick(s, c, auto(pickLegal(s, pickWho(p)), s, 'p' + s.sr + '.' + p.i), t);
    if (p.k === 'atk') return startAbcd(s, c, p.who, auto(atkLegal(s, p.who), s, 'a' + s.turn), 0, t);
    if (p.k === 'tip') return tipSettle(s, t);
    if (p.k === 'abcd') return abSettle(s, t);
    if (p.k === 'skip') { s.turn++; return startTurn(s, c, t); }
    if (p.k === 'tipres') {
      if (p.ctx === 'battle') return afterBattle(s, c, p, t);
      s.p = { k: 'pick', ord: [p.w, other(p.w), p.w], i: 0, t0: t }; return true;
    }
    if (p.k === 'abres') return p.out === 'tie' ? startTip(s, c, 'battle', t, { att: p.att, r: p.r, n: p.n }) : afterBattle(s, c, p, t);
    return false;
  }
  /* dopočítá kroky, které plynou jen z času (automatické tahy, konec odhalení). grace = odklad v ms u fází se vstupem hráče.
     c = { abcd(id), tip(id), poolA(), poolT() } */
  function eff(s, now, grace, c) {
    grace = grace || 0;
    for (var guard = 0; guard < 400; guard++) {
      var p = s.p, dl = deadline(s);
      if (dl === null || now < dl + (INPUT[p.k] ? grace : 0)) break;
      var b = clone(s);
      if (!advance(b, c, dl)) break;
      assign(s, b);
    }
    return s;
  }
  var OK = { turn: 'both', push: '-' };
  /* jediná cesta, jak stav změnit. a = { t:'…', … }, c = { me, now, names, abcd, tip, poolA, poolT, select(seen, seed) }.
     Vrací null (neplatí) nebo { turn, winner?, push? } jako mutátor pro api.commit. */
  function act(s, a, c) {
    var me = c.me, now = c.now, p;
    if (a.t === 'hb') { s.hb = s.hb || {}; if (s.hb[me] && now - s.hb[me] < 4000) return null; s.hb[me] = now; return OK; }
    eff(s, now, a.grace || 0, c); p = s.p;
    switch (a.t) {
      case 'accept': {
        if (p.k !== 'invite' || me === s.by || !a.seed) return null;
        var seen = (s.seen || []).concat(a.seen || []), sel = c.select(seen, a.seed);
        if (!sel.qa.length || !sel.qt.length) return null;
        s.seed = String(a.seed); s.qa = sel.qa; s.qt = sel.qt; s.ia = 0; s.it = 0; s.used = []; delete s.seen;
        s.p = { k: 'ready', t: now }; return { turn: 'both', push: c.names[me] + ' přijal' + (me === 'teri' ? 'a' : '') + ' výzvu — pojď hrát!' };
      }
      case 'decline': if (p.k !== 'invite' || me === s.by) return null; s.p = { k: 'declined', t: now }; return { turn: 'both', push: c.names[me] + ' teď nemůže. Zkuste to později.' };
      case 'start': if (p.k !== 'ready') return null; s.p = { k: 'base', who: s.first, t0: now + T.COUNT }; return OK;
      case 'base':
        if (p.k !== 'base' || p.who !== me || now < p.t0 - 300 || baseLegal(s, me).indexOf(a.r) < 0) return null;
        return doBase(s, c, me, a.r, now) ? OK : null;
      case 'pick':
        if (p.k !== 'pick' || pickWho(p) !== me || pickLegal(s, me).indexOf(a.r) < 0) return null;
        return doPick(s, c, a.r, now) ? OK : null;
      case 'atk':
        if (p.k !== 'atk' || p.who !== me || atkLegal(s, me).indexOf(a.r) < 0) return null;
        return startAbcd(s, c, me, a.r, 0, now) ? OK : null;
      case 'tip': {
        if (p.k !== 'tip' || p.q.id !== a.id || p.ans[me]) return null;
        var x = parseTip(a.x); if (x === null) return null;
        p.ans[me] = { x: x, t: now };
        if (p.ans[other(me)]) tipSettle(s, now);
        return OK;
      }
      case 'abcd': {
        if (p.k !== 'abcd' || p.q.id !== a.id || p.ans[me] || [0, 1, 2, 3].indexOf(a.i) < 0) return null;
        p.ans[me] = { i: a.i, t: now };
        if (p.ans[other(me)]) abSettle(s, now);
        return OK;
      }
      case 'final':      /* konec: zapsat výsledek do řádku hry */
        if (p.k !== 'end' || now < p.t + T.END - 200) return null;
        s.p = { k: 'done', w: p.w, how: p.how, t: now, sc: p.sc }; return { turn: 'both', winner: p.w };
    }
    return null;
  }

  Z.core = { IDS: IDS, ADJ: ADJ, NAMES: NAMES, ROLE: ROLE, WHO: WHO, T: T, TURNS: TURNS, TOWERS: TOWERS, PTS: PTS, other: other,
    mapOf: mapOf, rounds: rounds, freeList: freeList, terr: terr, baseLegal: baseLegal, pickLegal: pickLegal, atkLegal: atkLegal, score: score, count: count,
    hash: hash, rng: rng, shuffle: shuffle, select: select, parseTip: parseTip, tipWinner: tipWinner, dist: dist,
    create: create, eff: eff, act: act, deadline: deadline, attacker: attacker, pickWho: pickWho, actor: actor, clone: clone };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — pravidla pro mapu Evropy: území, sousednost (včetně spojů přes moře) a území, která nesmí být základnou (6 a více sousedů, a dvě nejmenší, kam by se hrad nevešel).
   Stejný tvar jako TukDOB.maps.cz v 10_core.js. Kreslení je ve 42_map_eu.js. Spoje přes moře: BRI–FRA, BRI–BNL, DAN–SKA, FIN–BAL, SKA–FIN, PYR–ITA. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  Z.maps = Z.maps || {};
  Z.maps.eu = {
    id: 'eu',
    ids: ['PYR', 'FRA', 'BRI', 'BNL', 'GER', 'ALP', 'ITA', 'CZS', 'POL', 'SKA', 'FIN', 'DAN', 'BAL', 'BLR', 'UKR', 'HUN', 'ROM', 'ZBK', 'BGR', 'RUS'],
    adj: {
      PYR: ['FRA', 'ITA'],
      FRA: ['PYR', 'BRI', 'BNL', 'GER', 'ALP', 'ITA'],
      BRI: ['FRA', 'BNL'],
      BNL: ['FRA', 'BRI', 'GER'],
      GER: ['FRA', 'BNL', 'ALP', 'CZS', 'POL', 'DAN'],
      ALP: ['FRA', 'GER', 'ITA', 'CZS', 'HUN', 'ZBK'],
      ITA: ['PYR', 'FRA', 'ALP', 'ZBK'],
      CZS: ['GER', 'ALP', 'POL', 'UKR', 'HUN'],
      POL: ['GER', 'CZS', 'BAL', 'BLR', 'UKR'],
      SKA: ['FIN', 'DAN'],
      FIN: ['SKA', 'BAL', 'RUS'],
      DAN: ['GER', 'SKA'],
      BAL: ['POL', 'FIN', 'BLR', 'RUS'],
      BLR: ['POL', 'BAL', 'UKR', 'RUS'],
      UKR: ['CZS', 'POL', 'BLR', 'HUN', 'ROM', 'RUS'],
      HUN: ['ALP', 'CZS', 'UKR', 'ROM', 'ZBK'],
      ROM: ['UKR', 'HUN', 'ZBK', 'BGR'],
      ZBK: ['ALP', 'ITA', 'HUN', 'ROM', 'BGR'],
      BGR: ['ROM', 'ZBK'],
      RUS: ['FIN', 'BAL', 'BLR', 'UKR']
    },
    noBase: ['FRA', 'BNL', 'GER', 'ALP', 'DAN', 'UKR'],
    names: { PYR: 'Pyrenejský poloostrov', FRA: 'Francie', BRI: 'Britské ostrovy', BNL: 'Benelux', GER: 'Německo', ALP: 'Alpy', ITA: 'Itálie', CZS: 'Česko a Slovensko', POL: 'Polsko', SKA: 'Skandinávie', FIN: 'Finsko', DAN: 'Dánsko', BAL: 'Pobaltí', BLR: 'Bělorusko', UKR: 'Ukrajina', HUN: 'Maďarsko', ROM: 'Rumunsko', ZBK: 'Západní Balkán', BGR: 'Bulharsko a Řecko', RUS: 'Rusko' }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — pravidla pro mapu Středočeského kraje po okresech: okresy a jejich sousednost (podle skutečných hranic; Praha se nehraje).
   Stejný tvar jako TukDOB.maps.cz v 10_core.js. Kreslení je ve 43_map_sc.js. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  Z.maps = Z.maps || {};
  Z.maps.sc = {
    id: 'sc',
    ids: ['BEN', 'BER', 'KLA', 'KOL', 'KHO', 'MEL', 'MBO', 'NYM', 'PHV', 'PHZ', 'PRI', 'RAK'],
    adj: {
      BEN: ['KHO', 'PHV', 'PHZ', 'PRI'],
      BER: ['KLA', 'PHZ', 'PRI', 'RAK'],
      KLA: ['BER', 'MEL', 'PHZ', 'RAK'],
      KOL: ['KHO', 'NYM', 'PHV'],
      KHO: ['BEN', 'KOL', 'PHV'],
      MEL: ['KLA', 'MBO', 'PHV', 'PHZ'],
      MBO: ['MEL', 'NYM', 'PHV'],
      NYM: ['KOL', 'MBO', 'PHV'],
      PHV: ['BEN', 'KOL', 'KHO', 'MEL', 'MBO', 'NYM', 'PHZ'],
      PHZ: ['BEN', 'BER', 'KLA', 'MEL', 'PHV', 'PRI'],
      PRI: ['BEN', 'BER', 'PHZ'],
      RAK: ['BER', 'KLA']
    },
    noBase: [],
    names: { BEN: 'Benešov', BER: 'Beroun', KLA: 'Kladno', KOL: 'Kolín', KHO: 'Kutná Hora', MEL: 'Mělník', MBO: 'Mladá Boleslav', NYM: 'Nymburk', PHV: 'Praha-východ', PHZ: 'Praha-západ', PRI: 'Příbram', RAK: 'Rakovník' }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — banky otázek: líně stažené z hry-dob-abcd.json a hry-dob-tip.json (a uložené v Cache API), jinak malá vestavěná ukázka. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var SAMPLE = { sample: true,
    abcd: [
      { id: 'sa01', cat: 'zem', q: 'Které město je hlavním městem Slovenska?', o: ['Bratislava', 'Košice', 'Žilina', 'Nitra'] },
      { id: 'sa02', cat: 'zem', q: 'Která řeka protéká Prahou?', o: ['Vltava', 'Labe', 'Morava', 'Ohře'] },
      { id: 'sa03', cat: 'his', q: 'Kdo byl prvním československým prezidentem?', o: ['Tomáš Garrigue Masaryk', 'Edvard Beneš', 'Emil Hácha', 'Václav Havel'] },
      { id: 'sa04', cat: 'his', q: 'Ve kterém městě byl upálen Jan Hus?', o: ['Kostnice', 'Řím', 'Praha', 'Vídeň'] },
      { id: 'sa05', cat: 'pri', q: 'Které zvíře je nejrychlejší na souši?', o: ['Gepard', 'Lev', 'Antilopa', 'Kůň'] },
      { id: 'sa06', cat: 'pri', q: 'Plodem kterého stromu je žalud?', o: ['Dub', 'Buk', 'Javor', 'Lípa'] },
      { id: 'sa07', cat: 'kul', q: 'Kdo napsal Babičku?', o: ['Božena Němcová', 'Karolina Světlá', 'Eliška Krásnohorská', 'Alois Jirásek'] },
      { id: 'sa08', cat: 'kul', q: 'Kdo složil cyklus Má vlast?', o: ['Bedřich Smetana', 'Antonín Dvořák', 'Leoš Janáček', 'Bohuslav Martinů'] },
      { id: 'sa09', cat: 'spo', q: 'Ve kterém sportu se hraje o Stanley Cup?', o: ['Lední hokej', 'Basketbal', 'Baseball', 'Americký fotbal'] },
      { id: 'sa10', cat: 'ved', q: 'Který prvek má značku Au?', o: ['Zlato', 'Stříbro', 'Hliník', 'Argon'] }
    ],
    tip: [
      { id: 'st01', cat: 'zem', q: 'Kolik metrů měří Sněžka?', a: 1603, unit: 'm' },
      { id: 'st02', cat: 'zem', q: 'Kolik krajů má Česká republika?', a: 14, unit: '' },
      { id: 'st03', cat: 'his', q: 'Ve kterém roce vzniklo Československo?', a: 1918, unit: '' },
      { id: 'st04', cat: 'his', q: 'Ve kterém roce byla založena Univerzita Karlova?', a: 1348, unit: '' },
      { id: 'st05', cat: 'zem', q: 'Kolik kilometrů měří Vltava?', a: 430, unit: 'km' },
      { id: 'st06', cat: 'spo', q: 'Kolik metrů měří maratonská trať (bez posledních 195 m)?', a: 42000, unit: 'm' },
      { id: 'st07', cat: 'ved', q: 'Kolik minut má jeden den?', a: 1440, unit: 'min' },
      { id: 'st08', cat: 'ved', q: 'Kolik kostí má dospělý člověk?', a: 206, unit: '' },
      { id: 'st09', cat: 'kul', q: 'Ve kterém roce vyšel Máchův Máj?', a: 1836, unit: '' },
      { id: 'st10', cat: 'zem', q: 'Kolik metrů měří Petřínská rozhledna?', a: 60, unit: 'm' }
    ] };
  var CATS = { zem: 'Zeměpis', his: 'Historie', pri: 'Příroda', kul: 'Kultura', spo: 'Sport', ved: 'Věda' };
  function okA(x) { return x && x.id && x.q && Array.isArray(x.o) && x.o.length === 4; }
  function okT(x) { return x && x.id && x.q && typeof x.a === 'number' && isFinite(x.a) && Math.floor(x.a) === x.a; }
  function validA(b) { return b && Array.isArray(b.q) && b.q.length >= 10 && b.q.every(okA); }
  function validT(b) { return b && Array.isArray(b.q) && b.q.length >= 10 && b.q.every(okT); }
  var bank = null, loading = null, idxA = {}, idxT = {};
  function use(b) {
    bank = b; idxA = {}; idxT = {};
    SAMPLE.abcd.concat(b.abcd).forEach(function (x) { idxA[x.id] = x; });       /* ukázka zůstává dohledatelná (hra založená bez sítě) */
    SAMPLE.tip.concat(b.tip).forEach(function (x) { idxT[x.id] = x; });
    return b;
  }
  function fetchJson(url, valid) {
    if (typeof fetch !== 'function') return Promise.reject(new Error('nofetch'));
    var net = function () { return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.clone().json().then(function (j) { if (!valid(j)) throw new Error('bad'); try { if (G.caches) G.caches.open('tuk-dob').then(function (c) { c.put(url, r); }).catch(function () {}); } catch (e) {} return j; }); }); };
    var cached = function () { if (!G.caches) return Promise.reject(new Error('nocache')); return G.caches.open('tuk-dob').then(function (c) { return c.match(url); }).then(function (r) { if (!r) throw new Error('miss'); return r.json(); }).then(function (j) { if (!valid(j)) throw new Error('bad'); return j; }); };
    return net().catch(function () { return cached(); });
  }
  Z.bank = {
    sample: SAMPLE, cats: CATS,
    /* vrátí Promise s bankami; stahuje se jen jednou */
    load: function () {
      if (bank && !bank.sample) return Promise.resolve(bank);
      if (!loading) loading = Promise.all([fetchJson('hry-dob-abcd.json', validA), fetchJson('hry-dob-tip.json', validT)])
        .then(function (r) { return use({ abcd: r[0].q, tip: r[1].q }); }, function () { loading = null; return bank || use(SAMPLE); });
      return loading;
    },
    get: function () { return bank || use(SAMPLE); },
    abcd: function (id) { Z.bank.get(); return idxA[id] || null; },
    tip: function (id) { Z.bank.get(); return idxT[id] || null; },
    poolA: function () { return Z.bank.get().abcd; },
    poolT: function () { return Z.bank.get().tip; },
    catName: function (id) { return CATS[id] || ''; },
    _set: function (b) { loading = null; return use(b); }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — živé spojení dvou telefonů.
   Přednostně Supabase Realtime (broadcast + presence na kanálu hry), ve zkušebním režimu BroadcastChannel mezi panely.
   Když živý kanál nejde (nebo spadne), hra dál běží přes dotazování stavu po 1 s — pravdu vždy drží uložený stav hry. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var PING = 3000, ALIVE = 9500, WAIT = 6000;
  /* h = { msg(m), change() }  →  { send(e, data), mode(), peerOn(), peerSeen(), poke(), destroy() } */
  Z.rt = function (api, gid, me, h) {
    var other = me === 'miki' ? 'teri' : 'miki', topic = 'dob:' + gid;
    var ch = null, bc = null, up = false, dead = false, last = 0, gone = 0, present = false, since = Date.now(), downAt = Date.now(), timers = [];
    function fire() { try { h.change && h.change(); } catch (e) { console.error(e); } }
    function heard(m) {
      if (!m || m.from !== other) return;
      var was = peerOn();
      if (m.e === 'bye') { last = 0; present = false; gone = Date.now(); if (was) fire(); return; }
      last = Date.now();
      if (m.e === 'hi') { if (m.ask) send('hi'); } else { try { h.msg(m); } catch (e) { console.error(e); } }
      if (!was) fire();
    }
    function raw(m) {
      try {
        if (bc) { bc.postMessage(m); return true; }
        if (ch && up) { ch.send({ type: 'broadcast', event: 'm', payload: m }); return true; }
      } catch (e) {}
      return false;
    }
    function send(e, data) { var m = data || {}; m.e = e; m.from = me; return raw(m); }
    function peerOn() { return Date.now() - last < ALIVE; }
    function setUp(v) { if (up === v) return; up = v; if (!v) downAt = Date.now(); else { send('hi', { ask: 1 }); } fire(); }
    function openSupa() {
      if (dead) return;
      try {
        ch = api.net.channel(topic, { config: { broadcast: { self: false, ack: false }, presence: { key: me } } });
        if (!ch) return;
        var mine = ch;
        ch.on('broadcast', { event: 'm' }, function (x) { heard(x && x.payload); });
        ch.on('presence', { event: 'sync' }, function () {
          var st = {}; try { st = mine.presenceState() || {}; } catch (e) {}
          var p = !!(st[other] && st[other].length), was = peerOn();
          if (p && !present) last = Date.now();
          if (!p && present) { last = 0; gone = Date.now(); }
          present = p; if (was !== peerOn()) fire();
        });
        ch.subscribe(function (status) {
          if (mine !== ch || dead) return;
          if (status === 'SUBSCRIBED') { setUp(true); try { mine.track({ r: me, at: Date.now() }); } catch (e) {} }
          else setUp(false);
        });
      } catch (e) { ch = null; }
    }
    function closeSupa() { var c = ch; ch = null; up = false; if (c) { try { c.untrack(); } catch (e) {} try { api.net.remove(c); } catch (e) {} } }
    if (api.dev && typeof BroadcastChannel === 'function') {
      try { bc = new BroadcastChannel('tuk-' + topic); bc.onmessage = function (ev) { heard(ev.data); }; up = true; } catch (e) { bc = null; }
    } else if (api.net && !G.__dobNoRt) openSupa();
    send('hi', { ask: 1 });
    timers.push(setInterval(function () {
      if (dead) return;
      if (document.visibilityState === 'visible') send('hi');
      /* kanál dlouho nenaskočil → postav ho znovu (po výpadku sítě, po návratu z pozadí) */
      if (!bc && !up && api.net && !G.__dobNoRt && Date.now() - downAt > 12000) { downAt = Date.now(); closeSupa(); openSupa(); }
    }, PING));
    var wasOn = false;
    timers.push(setInterval(function () { var on = peerOn(); if (on !== wasOn) { wasOn = on; if (!on && !gone) gone = Date.now(); fire(); } }, 1000));
    function vis() { if (document.visibilityState === 'hidden') send('bye'); else send('hi', { ask: 1 }); }
    function bye() { send('bye'); }
    document.addEventListener('visibilitychange', vis); window.addEventListener('pagehide', bye);
    return {
      send: send,
      /* 'live' = živý kanál běží; 'poll' = jede se přes dotazování */
      mode: function () { return (bc || up) ? 'live' : (Date.now() - since < WAIT ? 'wait' : 'poll'); },
      peerOn: peerOn,
      /* kdy jsme soupeře naposledy slyšeli / kdy zmizel (ms místního času; 0 = nikdy) */
      peerSeen: function () { return last; }, peerGone: function () { return peerOn() ? 0 : (gone || since); },
      kind: function () { return bc ? 'BroadcastChannel' : (ch ? 'Supabase Realtime' : 'none'); },
      destroy: function () { dead = true; send('bye'); timers.forEach(clearInterval); document.removeEventListener('visibilitychange', vis); window.removeEventListener('pagehide', bye); if (bc) { try { bc.close(); } catch (e) {} } closeSupa(); }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — vzhled rámu hry: stará ručně kreslená mapa na tmavém dřevěném stole.
   Dřevo (prkna, léta, vinětace) je jen pár přechodů a jedna malá SVG dlaždice. Jmenovky = látkové praporce se zlatým lemem,
   body = mosazný štít, věže základny = kamenné věžičky (zbořená spadne a zůstane suť), stav = pergamenová stuha,
   panel dole = list pergamenu s trhaným horním okrajem, možnosti = pergamenové dlaždice s erbovním písmenem
   (vybraná = pečeť z vosku v barvě hráče, správná = zelený vosk, špatná = tmavě červená), čas = mosazná lišta s plamenem,
   čekárna = svitek s pečetí, odpočet = velká vosková pečeť.
   Paleta je společná s mapou (SPEC.md, UPDATE 22 Dec). Žádná webová písma. Hýbe se jen transform a opacity;
   všechno ctí prefers-reduced-motion. Rozložení řídí kontejner .h-stage (container-type:size).
   Samotné SVG mapy si styluje 40_map.js (TukDOB.mapCss); tady je jen velikost jejího hostitele (poměr stran --dob-ar nastavuje mapa). */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  function uri(w, h, body) {
    return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' width='" + w + "' height='" + h + "' viewBox='0 0 " + w + ' ' + h + "'>" + body + '</svg>').replace(/%20/g, ' ').replace(/%3D/g, '=').replace(/%3A/g, ':').replace(/%2F/g, '/').replace(/%2C/g, ',') + '")';
  }
  var INK = '#2B1A0C', PL = '#E8D8B0';
  var SERIF = 'Georgia,Gelasio,"Palatino Linotype",Palatino,"Book Antiqua",serif';
  /* dřevo: jen tiché spáry prken (po 112 px) a pár jemných let; žádné suky ani hřeby */
  var WOOD = uri(480, 224,
    "<g fill='none' stroke='#000' stroke-opacity='.16' stroke-width='1'>" +
    "<path d='M0 30c90-4 170 5 260 1s150-4 220-1'/><path d='M0 74c70 4 190-4 300 0s120 3 180 0'/><path d='M0 142c110 4 200-4 290 0s130 3 190 0'/><path d='M0 188c80-4 180 4 280 1s140-3 200-1'/></g>" +
    "<path d='M0 .5H480M0 112.5H480' stroke='#000' stroke-opacity='.34'/><path d='M0 1.5H480M0 113.5H480' stroke='#FFE9C4' stroke-opacity='.035'/>");
  /* trhaný okraj pergamenu (navazuje po 160 px), pod ním ostrý tenký stín */
  var EDGE = 'l6-1 5 2 7-3 6 1 4-2 8 3 6-2 5 1 7-3 6 2 8-1 5 2 6-3 7 2 5-1 8 2 6-2 5 1 7-2 6 3 8-2 5 1 6-1 9 2 4-1 5 2';
  var DECKLE = uri(160, 10, "<path d='M0 10V4" + EDGE + "V10z' fill='#000' fill-opacity='.35'/><path d='M0 10V5" + EDGE + "V10z' fill='" + PL + "'/>");
  /* kamenná věžička a suť po ní */
  var TOWER = uri(12, 16, "<path d='M1.5 15.5V6H.5V.5h2.4v2h2V.5h2.2v2h2V.5h2.4V6h-1v9.5z' fill='#DCD2BA' stroke='" + INK + "' stroke-linejoin='round'/><path d='M4.9 15.5v-3.6a1.1 1.1 0 0 1 2.2 0v3.6z' fill='" + INK + "'/>");
  var RUBBLE = uri(12, 16, "<path d='M.6 15.5l1.2-2.6 2-.4.8-1.9 2.2.5 1.1 1.7 2.1.3 1.4 2.4z' fill='#8F8672' stroke='" + INK + "' stroke-linejoin='round'/>");

  var PENNANT = 'polygon(0 0,100% 0,100% 100%,50% calc(100% - 8px),0 100%)';
  function ribbon(e) { return 'polygon(0 0,100% 0,calc(100% - ' + e + ') 50%,100% 100%,0 100%,' + e + ' 50%)'; }
  var BLOB = '47% 53% 51% 49%/52% 47% 53% 48%';
  var SHIELD = '3px 3px 50% 50%/3px 3px 60% 60%';
  var HAIR = 'rgba(43,26,12,.6)';

  Z.css = [
    /* ---------- barvy jednou pro vše; inkousty hráčů jsou stejné jako v mapě ---------- */
    '.dob{position:absolute;inset:0;display:flex;flex-direction:column;padding:0 16px calc(16px + env(safe-area-inset-bottom));padding:0 var(--px) calc(16px + env(safe-area-inset-bottom));overflow:hidden;',
    'color:var(--pl);font:400 16px/1.35 ' + SERIF + ';font-variant-numeric:tabular-nums lining-nums;-webkit-text-size-adjust:100%;',
    '--px:max(16px,calc(50cqw - 304px));--serif:' + SERIF + ';',
    '--ink:' + INK + ';--ink2:#4A3018;--hair:' + HAIR + ';--pl:' + PL + ';--ph:#F4EACD;--pd:#DCC896;',
    '--gold:#C9A227;--goldh:#E3C45A;--goldd:#7A5A12;--wax:#8E1B16;--waxd:#6E120E;--grn:#2F6B2A;',
    '--c1:#C9622F;--c1d:#9A4318;--c2:#3E8DA6;--c2d:#2A6A80;--me:var(--c1);--med:var(--c1d);',
    '--wood:radial-gradient(130% 90% at 50% 40%,rgba(0,0,0,0) 55%,rgba(0,0,0,.38) 100%),' + WOOD + ' 0 0/480px 224px,linear-gradient(180deg,#38220F,#2A1A0E);background:var(--wood)}',
    '.dob,.dob *,.dob *::before,.dob *::after{box-sizing:border-box}',
    '.dob[data-me="miki"]{--me:var(--c2);--med:var(--c2d)}',

    /* ---------- záhlaví aplikace, dokud je hra na obrazovce: tmavé dřevo, pergamenový nadpis (jen přes :has, samo se vrátí) ---------- */
    'html:has(.dob),html:has(.dob) body,#hry:has(.dob){background:#38220F}',
    '#hry:has(.dob) .h-top .h-title{color:' + PL + ';font-family:' + SERIF + ';font-weight:700;letter-spacing:.01em}#hry:has(.dob) .h-top .h-sub{color:#B9A377}',
    '#hry:has(.dob) .h-top .h-round{background:rgba(232,216,176,.08);box-shadow:inset 0 0 0 1px rgba(232,216,176,.28);color:' + PL + '!important}#hry:has(.dob) .h-top .h-round svg{stroke:' + PL + '}',

    /* ---------- horní lišta: praporec se jménem, mosazný štít s body, pod nimi věže; uprostřed tiše kolo hry ---------- */
    '.dob-sb{flex:none;position:relative;height:72px;display:flex;align-items:flex-start;justify-content:space-between;gap:8px}',
    '.dob-pl{position:relative;display:flex;align-items:flex-start;gap:8px;white-space:nowrap;transition:opacity .25s;--c:var(--c1);--cd:var(--c1d)}',
    '.dob-pl[data-pl="miki"]{--c:var(--c2);--cd:var(--c2d)}',
    '.dob-pl .nm{min-width:72px;height:44px;padding:0 12px 8px;display:flex;align-items:center;justify-content:center;background:linear-gradient(180deg,var(--cd) 0,var(--cd) 3px,var(--c) 3px);clip-path:' + PENNANT + ';color:#1E1006;font-size:13px;font-weight:700;letter-spacing:.1em;line-height:1;text-transform:uppercase}',
    '.dob-pl .sc{flex:none;margin-top:2px;min-width:56px;height:36px;padding:0 8px 4px;display:flex;align-items:center;justify-content:center;border:1px solid #5E4410;border-radius:' + SHIELD + ';background:linear-gradient(180deg,#E3C45A,#C9A227);box-shadow:inset 0 1px 0 rgba(255,246,205,.7),0 1px 0 rgba(0,0,0,.5);color:var(--ink);font-size:15px;font-weight:700;line-height:1;will-change:transform}',
    /* věže základny: stojící věž je ::before, suť ::after — zbořená věž se skácí a zůstane hromádka */
    '.dob-pl .tw{position:absolute;left:0;top:48px;display:flex;align-items:flex-end;gap:4px;height:16px}.dob-pl.r .tw{left:auto;right:0}',
    '.dob-pl .tw i{position:relative;display:block;width:12px;height:16px}',
    '.dob-pl .tw i::before,.dob-pl .tw i::after{content:"";position:absolute;inset:0;background:' + TOWER + ' 50% 100%/100% 100% no-repeat;transform-origin:50% 100%;transition:transform .55s cubic-bezier(.55,0,.9,.45),opacity .45s .1s}',
    '.dob-pl .tw i::after{background-image:' + RUBBLE + ';opacity:0;transition:opacity .3s .35s}',
    '.dob-pl .tw i.x::before{transform:translate(3px,4px) rotate(52deg) scale(.7);opacity:0}.dob-pl.r .tw i.x::before{transform:translate(-3px,4px) rotate(-52deg) scale(.7)}.dob-pl .tw i.x::after{opacity:.85}',
    '.dob-pl.off{opacity:.62}',
    /* přítomnost soupeře: tečka vedle věží */
    '.dob-pl .dot{position:absolute;top:52px;left:56px;width:8px;height:8px;border-radius:50%;background:#7A6E5C}.dob-pl.r .dot{left:auto;right:56px}.dob-pl .dot.on{background:#6FB552}',
    '.dob-mid{position:absolute;left:50%;top:48px;height:16px;transform:translateX(-50%);display:flex;align-items:center;gap:6px;max-width:calc(100% - 152px);white-space:nowrap;line-height:16px}',
    '.dob-turn{font-size:11px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#CDB98A}',
    '.dob-turn-s{font-size:11px;font-style:italic;color:#B9A377;overflow:hidden;text-overflow:ellipsis}.dob-turn-s:empty{display:none}',

    /* stavová stuha: rovný pruh pergamenu se zastřiženými konci; má vlastní řádek, mapu nikdy nepřekrývá */
    '.dob-ban{flex:none;height:32px;margin:8px 0;display:flex;align-items:center;justify-content:center;min-width:0}',
    '.dob-ban .tx{max-width:100%;height:32px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;padding:0 28px;color:var(--ink);font-size:14px;font-weight:700;line-height:32px;background:linear-gradient(90deg,#C4AE7C 0,#C4AE7C 14px,' + PL + ' 14px,' + PL + ' calc(100% - 14px),#C4AE7C calc(100% - 14px));clip-path:' + ribbon('8px') + '}.dob-ban .tx:empty{display:none}',
    '.dob-off{position:absolute;right:var(--px);top:128px;z-index:6;max-width:168px;padding:8px 12px;border-radius:3px;background:#8E1B16;box-shadow:0 2px 0 rgba(0,0,0,.4);color:#F4EACD;font-size:12px;line-height:1.3;pointer-events:none}',

    /* ---------- hostitel mapy: celá šířka, svisle uprostřed volného místa; poměr stran si říká mapa (--dob-ar) ---------- */
    '.dob-bd,.dob-map{flex:0 1 auto;width:100%;aspect-ratio:var(--dob-ar,1028/617);min-height:0;min-width:0;margin:auto 0;transform-origin:50% 0;will-change:transform}',
    '.dob-emb{display:block;width:144px;max-width:60%;height:auto;margin:0 auto 16px}',

    /* ---------- spodní panel: list pergamenu s trhaným horním okrajem ---------- */
    '.dob-dock{position:relative;flex:0 0 auto;min-height:152px;display:flex;flex-direction:column;gap:8px;margin:16px calc(-1*var(--px)) calc(-16px - env(safe-area-inset-bottom));padding:8px var(--px) calc(16px + env(safe-area-inset-bottom));color:var(--ink);background:var(--pl);will-change:transform}',
    '.dob-dock::before{content:"";position:absolute;left:0;right:0;top:-9px;height:10px;background:' + DECKLE + ' 0 0/160px 10px repeat-x;pointer-events:none}',
    /* čas: tenká linka, plamen ubývá; posledních pět vteřin je vosková červeň a klidně pulzuje */
    '.dob-tb{flex:none;position:relative;height:6px;margin:4px 0;border-radius:3px;background:rgba(43,26,12,.18);overflow:hidden;transition:opacity .2s}',
    '.dob-tb.off{opacity:0}',
    '.dob-tb i{display:block;position:absolute;inset:0;border-radius:3px;background:#D9822B;transform-origin:0 50%;will-change:transform}',
    '.dob-tb.urg i{background:#A5170F;animation:dob-flick .6s ease-in-out infinite alternate}',
    '@keyframes dob-flick{from{opacity:1}to{opacity:.55}}',
    '.dob-body{flex:none;display:flex;flex-direction:column;gap:8px;min-height:0}.dob-body:empty{display:none}',
    '.dob-cat{max-width:100%;color:#741410;font-size:11px;font-weight:700;letter-spacing:.14em;line-height:16px;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.dob-q{font-size:17px;font-weight:700;line-height:1.3;text-wrap:balance;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
    '.dob-big{font-size:20px;font-weight:700;line-height:1.2;text-wrap:balance}',
    '.dob-sm,.dob-live{font-size:13px;line-height:1.4;color:var(--ink2)}.dob-live{min-height:18px;font-style:italic}.dob-live:empty{min-height:0}',
    '.dob-sm[data-out]{font-size:15px;font-weight:700;color:#741410}',
    '.dob-row{flex:none;display:flex;gap:8px;align-items:center}',

    /* okno pro tip */
    '.dob-in{flex:1 1 0;min-width:0;height:48px;border-radius:4px;border:1px solid var(--hair);background:var(--ph);padding:0 16px;font:700 20px var(--serif);font-variant-numeric:tabular-nums lining-nums;color:var(--ink);caret-color:#8E1B16;outline:none;-webkit-appearance:none;appearance:none;-moz-appearance:textfield;-webkit-user-select:text;user-select:text}',
    '.dob-in::-webkit-outer-spin-button,.dob-in::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}',
    '.dob-in::placeholder{color:#5A4024;font-weight:400;font-style:italic;font-size:16px;opacity:1}.dob-in:focus{border:2px solid var(--ink);padding:0 15px}.dob-in[disabled]{opacity:.6}',
    '.dob-unit{flex:none;max-width:30%;font-size:16px;font-style:italic;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dob-unit:empty{display:none}',
    /* tlačítka: hlavní = mosaz (jediné zlato v panelu), vedlejší = jen vlasová linka */
    '.dob-btn{all:unset;box-sizing:border-box;cursor:pointer;position:relative;height:48px;padding:0 16px;border-radius:4px;border:1px solid #7A5A12;background:linear-gradient(180deg,#E3C45A,#C9A227);box-shadow:0 2px 0 #7A5A12;',
    'color:var(--ink);font:700 14px var(--serif);letter-spacing:.08em;text-transform:uppercase;display:block;line-height:46px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-tap-highlight-color:transparent;transition:transform .08s}',
    '.dob-btn[data-act="go"]{font-size:16px;letter-spacing:.01em;text-transform:none}',
    '.dob-btn:active{transform:translateY(2px)}.dob-btn.f{flex:1 1 0;min-width:0}',
    '.dob-btn.gh{background:none;border-color:var(--hair);box-shadow:none;font-weight:400}',
    '.dob-btn[disabled]{opacity:.5;pointer-events:none}',

    /* čtyři možnosti: světlé dlaždice s vlasovou linkou a písmenem v malém erbu; stejná výška, text svisle uprostřed, nejvýš dva řádky */
    '.dob-opts{display:grid;grid-template-columns:1fr 1fr;grid-auto-rows:1fr;gap:8px}',
    '.dob-opt{all:unset;box-sizing:border-box;cursor:pointer;position:relative;min-width:0;min-height:48px;padding:4px 8px;border-radius:4px;border:1px solid var(--hair);background:var(--ph);box-shadow:0 1px 0 rgba(43,26,12,.3);color:var(--ink);font-family:var(--serif);display:flex;align-items:center;gap:8px;-webkit-tap-highlight-color:transparent;transition:opacity .2s,transform .1s}',
    '.dob-opt:active{transform:translateY(1px)}',
    '.dob-opt .k{flex:none;width:22px;height:24px;padding-bottom:2px;display:grid;place-items:center;border-radius:' + SHIELD + ';background:var(--ink);color:var(--ph);font-size:12px;font-weight:700;line-height:1}',
    '.dob-opt .t{flex:1 1 0;min-width:0;font-size:15px;line-height:1.2;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow-wrap:anywhere}',
    /* kdo ji zvolil: malé pečeti na horní hraně dlaždice */
    '.dob-opt .who{position:absolute;top:-7px;right:8px;display:flex;gap:4px}.dob-opt .who:empty{display:none}',
    '.dob-opt .who i{display:block;width:14px;height:14px;border-radius:' + BLOB + ';border:2px solid var(--pl)}.dob-opt .who .p1{background:var(--c1)}.dob-opt .who .p2{background:var(--c2)}',
    '.dob-opt[disabled]{cursor:default;pointer-events:none}',
    /* moje volba: silná linka v mé barvě, erb se změní ve voskovou pečeť */
    '.dob-opt.chosen,.dob-opt.ok,.dob-opt.bad{border-width:2px;padding:3px 7px;box-shadow:none;opacity:1}',
    '.dob-opt.chosen{border-color:var(--me);background:var(--pd)}',
    '.dob-opt.chosen .k,.dob-opt.ok .k,.dob-opt.bad .k{width:24px;height:24px;margin:0 -1px;padding:0;border-radius:' + BLOB + '}',
    '.dob-opt.chosen .k{background:var(--me);color:#1E1006;animation:dob-seal .28s cubic-bezier(.3,1.4,.5,1) 1}',
    '@keyframes dob-seal{from{transform:scale(1.7);opacity:.3}to{transform:scale(1);opacity:1}}',
    '.dob-opt.dim{opacity:.45;box-shadow:none}',
    '.dob-opt.ok{border-color:var(--grn);background:#DDE6BA}.dob-opt.ok .k{background:var(--grn);color:#F4EACD}',
    '.dob-opt.bad{border-color:var(--waxd);background:var(--wax);color:#F4EACD}.dob-opt.bad .k{background:var(--waxd);color:#F4EACD}',
    '.dob-opt.ok.mine{animation:dob-ok .42s cubic-bezier(.3,1.45,.5,1) 1}@keyframes dob-ok{from{transform:scale(1.05)}to{transform:scale(1)}}',

    /* odhalení tipů: řádek účetní knihy — Teri | správně | Miki, vlasové linky */
    '.dob-tips{display:grid;grid-template-columns:1fr 1fr 1fr;align-items:stretch;border-top:1px solid var(--hair);border-bottom:1px solid var(--hair)}',
    '.dob-tip{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 4px;text-align:center;transition:opacity .25s;--c:var(--ink)}',
    '.dob-tip.p1{--c:var(--c1)}.dob-tip.p2{--c:var(--c2)}',
    '.dob-tip+.dob-tip{border-left:1px solid rgba(43,26,12,.3)}',
    '.dob-tip .nm{display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;letter-spacing:.12em;line-height:16px;text-transform:uppercase;white-space:nowrap}',
    '.dob-tip.p1 .nm::before,.dob-tip.p2 .nm::before{content:"";width:8px;height:8px;border-radius:50%;background:var(--c)}',
    '.dob-tip .v{max-width:100%;font-size:20px;font-weight:700;line-height:24px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.dob-tip .df{font-size:12px;font-style:italic;line-height:16px;white-space:nowrap;min-height:16px;color:var(--ink2)}',
    '.dob-tip.ans .nm,.dob-tip.ans .v{color:#741410}',
    /* kdo byl blíž: světlejší pole a silná linka v jeho barvě */
    '.dob-tip.win{background:var(--ph);box-shadow:inset 0 -2px 0 var(--c)}',
    '.dob-tip.none{opacity:.5}',
    '.dob-sm[data-tipline]{text-align:center;font-style:italic}',

    /* výsledek: praporec vítěze a dvě tabule s body */
    '.dob-big[data-result]{align-self:center;max-width:100%;height:40px;padding:0 32px;margin:8px 0;background:#4A3018;color:#F4EACD;clip-path:' + ribbon('12px') + ';font-size:19px;line-height:40px;letter-spacing:.03em;text-align:center;white-space:nowrap}',
    '.dob-big[data-result="teri"]{background:var(--c1);color:#1E1006}.dob-big[data-result="miki"]{background:var(--c2);color:#1E1006}',
    '.dob-res{display:grid;grid-template-columns:1fr 1fr;gap:8px}',
    '.dob-res-pl{position:relative;min-width:0;display:flex;flex-direction:column;align-items:center;padding:0 8px 8px;border:1px solid var(--hair);border-radius:4px;background:var(--ph);color:var(--ink);text-align:center;overflow:hidden;--c:var(--c1)}',
    '.dob-res-pl.p2{--c:var(--c2)}',
    '.dob-res-pl .nm{align-self:stretch;margin:0 -8px 8px;height:24px;background:var(--c);color:#1E1006;font-size:11px;font-weight:700;letter-spacing:.14em;line-height:24px;text-transform:uppercase}',
    '.dob-res-pl .v{font-size:28px;font-weight:700;line-height:32px}.dob-res-pl .s{font-size:12px;font-style:italic;line-height:16px;color:var(--ink2)}',
    '.dob-res-pl.win{border:2px solid var(--gold);padding:0 7px 7px}.dob-res-pl.win .nm{margin:0 -7px 8px}',
    '.dob-res-pl:not(.win){opacity:.55}',
    '.dob[data-ph="end"] .dob-body>.dob-sm,.dob[data-ph="done"] .dob-body>.dob-sm{text-align:center}',

    /* ---------- čekárna a výzva: svitek pergamenu s pečetí ---------- */
    '.dob-ov{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;padding:32px 24px;overflow-y:auto;background:var(--wood)}',
    '.dob-card{position:relative;flex:none;width:100%;max-width:384px;margin:auto;padding:32px 24px;color:var(--ink);background:var(--pl)}',
    '.dob-card::before,.dob-card::after{content:"";position:absolute;left:-8px;right:-8px;height:16px;border-radius:8px;background:linear-gradient(180deg,#F4EACD,#DCC896 45%,#B99A5E);box-shadow:0 2px 0 rgba(0,0,0,.35)}',
    '.dob-card::before{top:-8px}.dob-card::after{bottom:-8px}',
    '.dob-card h3{margin:0 0 8px;font-size:24px;font-weight:700;line-height:1.2;text-align:center;text-wrap:balance}',
    '.dob-card h3::after{content:"D";position:absolute;z-index:1;right:24px;bottom:-24px;width:48px;height:48px;display:grid;place-items:center;border-radius:' + BLOB + ';background:radial-gradient(circle at 36% 30%,#B4322A,#8E1B16 60%);box-shadow:inset 0 0 0 5px rgba(0,0,0,.12),0 2px 0 rgba(0,0,0,.35);color:#E4A498;font-size:22px;font-weight:700;line-height:1;transform:rotate(-12deg)}',
    '.dob-card .dob-sm{text-align:center;margin-bottom:8px;font-size:14px}',
    '.dob-pres{display:flex;align-items:center;justify-content:center;gap:8px;font-size:13px;font-style:italic;color:var(--ink2);margin:0 0 24px}',
    '.dob-pres .dot{width:8px;height:8px;border-radius:50%;background:#A8946A;flex:none}.dob-pres .dot.on{background:#4F9A38}.dob-pres[data-pres="on"]{color:var(--ink)}',
    '.dob-card .dob-row{flex-wrap:wrap;margin-top:16px}.dob-card .dob-pres+.dob-row{margin-top:0}.dob-card .dob-row .dob-btn{flex:1 1 auto}',
    '.dob-card>:last-child{margin-bottom:0}',
    /* odpočet 3-2-1: velká vosková pečeť, pod ní stuha */
    '.dob-cd{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(24,13,5,.82);pointer-events:none}',
    '.dob-cd .n{width:160px;height:160px;display:grid;place-items:center;border-radius:' + BLOB + ';background:radial-gradient(circle at 36% 30%,#B4322A,#8E1B16 60%);box-shadow:inset 0 0 0 12px rgba(0,0,0,.12),0 4px 0 rgba(0,0,0,.4);color:#F4D6C8;font-size:88px;font-weight:700;line-height:1;white-space:nowrap;will-change:transform,opacity}',
    '.dob-cd .n.w{font-size:34px;letter-spacing:.06em;text-transform:uppercase}',
    '.dob-cd .l{max-width:calc(100% - 32px);height:32px;padding:0 28px;color:var(--ink);font-size:15px;font-weight:700;line-height:32px;text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;background:linear-gradient(90deg,#C4AE7C 0,#C4AE7C 14px,' + PL + ' 14px,' + PL + ' calc(100% - 14px),#C4AE7C calc(100% - 14px));clip-path:' + ribbon('8px') + '}.dob-cd .l:empty{display:none}',

    /* ---------- klávesnice: panel jen tak vysoký, jak je potřeba; otázka a okno zůstávají vidět ---------- */
    '.dob.kb .dob-dock{min-height:0;margin-top:auto}.dob.kb .dob-bd,.dob.kb .dob-map{margin:0;flex:none}.dob.kb .dob-q{-webkit-line-clamp:2}.dob.kb .dob-live{display:none}',

    /* ---------- telefon na výšku: mapa od kraje do kraje (jen 4 px okraj) ---------- */
    '@container (max-width:599px){.dob-bd,.dob-map{width:calc(100% + 24px);margin:auto -12px}.dob.kb .dob-bd,.dob.kb .dob-map{margin:0 -12px}}',
    /* vysoký telefon: větší otázka a tlačítka; panel drží výšku, aby mapa mezi fázemi neskákala */
    '@container (min-height:640px) and (max-width:599px){.dob:not(.kb) .dob-dock{min-height:272px;padding-top:16px}.dob-q{font-size:19px}.dob-opt{min-height:56px}.dob-opt .t{font-size:16px}.dob-in,.dob-btn{height:56px}.dob-btn{line-height:54px}}',
    /* úzký telefon */
    '@container (max-width:359px){.dob-pl{gap:6px}.dob-pl .nm{min-width:60px;padding:0 8px 8px;font-size:12px;letter-spacing:.06em}.dob-pl .sc{min-width:50px;padding:0 6px 4px;font-size:14px}.dob-pl .dot{left:52px}.dob-pl.r .dot{right:52px}.dob-mid{max-width:calc(100% - 136px);gap:4px}.dob-turn{font-size:10px;letter-spacing:.08em}.dob-turn-s{font-size:10px}',
    '.dob-q{font-size:16px}.dob-opt .t{font-size:14px}.dob-tip .v{font-size:17px}.dob-btn{padding:0 12px;font-size:13px;letter-spacing:.05em}.dob-ban .tx{font-size:13px;padding:0 22px}.dob-cd .n{width:128px;height:128px;font-size:72px}.dob-cd .n.w{font-size:28px}.dob-big[data-result]{font-size:17px;padding:0 24px}}',
    /* nízká plocha (malý telefon, telefon na šířku): všechno těsněji */
    '@container (max-height:520px){.dob-ban{height:28px;margin:4px 0}.dob-ban .tx{height:28px;line-height:28px;font-size:13px}.dob-dock{margin-top:12px;padding-bottom:calc(8px + env(safe-area-inset-bottom))}.dob-body{gap:6px}.dob-q{-webkit-line-clamp:2}.dob-tb{margin:2px 0}.dob-opt{min-height:44px}.dob-live{min-height:0}.dob-off{top:116px}.dob-big[data-result]{height:32px;line-height:32px;margin:0}}',

    /* ---------- větší plocha (iPad) ---------- */
    '@container (min-width:600px){.dob-sb{height:96px}.dob-pl{gap:12px}',
    '.dob-pl .nm{min-width:120px;height:56px;padding:0 24px 8px;font-size:18px}.dob-pl .sc{min-width:80px;height:48px;margin-top:2px;padding:0 12px 6px;font-size:20px}',
    '.dob-pl .tw{top:64px;gap:6px;height:24px}.dob-pl .tw i{width:18px;height:24px}.dob-pl .dot{top:72px;left:80px;width:10px;height:10px}.dob-pl.r .dot{left:auto;right:80px}',
    '.dob-mid{top:64px;height:24px;gap:8px;max-width:calc(100% - 240px)}.dob-turn{font-size:13px}.dob-turn-s{font-size:13px}',
    '.dob-ban{height:40px}.dob-ban .tx{height:40px;line-height:40px;font-size:17px;padding:0 36px;clip-path:' + ribbon('10px') + '}.dob-off{top:160px;max-width:216px;font-size:14px}',
    '.dob-dock{min-height:328px;padding-top:16px;gap:12px}.dob-body{gap:12px}.dob-q{font-size:23px}.dob-big{font-size:26px}.dob-sm,.dob-live{font-size:15px}.dob-cat{font-size:13px}.dob-in,.dob-btn{height:56px;font-size:16px}.dob-btn{line-height:54px}.dob-btn[data-act="go"]{font-size:18px}.dob-in{font-size:24px}',
    '.dob-opts{gap:12px}.dob-opt{min-height:64px;padding:8px 16px;gap:12px}.dob-opt.chosen,.dob-opt.ok,.dob-opt.bad{padding:7px 15px}.dob-opt .k{width:28px;height:30px;font-size:15px}.dob-opt.chosen .k,.dob-opt.ok .k,.dob-opt.bad .k{width:30px;height:30px}.dob-opt .t{font-size:19px}.dob-opt .who{top:-9px}.dob-opt .who i{width:18px;height:18px}',
    '.dob-tip{padding:12px 8px}.dob-tip .nm{font-size:13px}.dob-tip .v{font-size:28px;line-height:32px}.dob-tip .df{font-size:14px}',
    '.dob-res{gap:16px}.dob-res-pl .v{font-size:36px;line-height:40px}.dob-res-pl .nm{font-size:13px;height:32px;line-height:32px}.dob-res-pl .s{font-size:15px;line-height:24px}.dob-big[data-result]{font-size:24px;height:48px;line-height:48px;padding:0 44px}.dob-sm[data-out]{font-size:18px}',
    '.dob-card{max-width:456px;padding:40px 32px}.dob-card h3{font-size:30px}.dob-card .dob-sm{font-size:16px}.dob-emb{width:208px}.dob-cd .n{width:208px;height:208px;font-size:120px}.dob-cd .n.w{font-size:46px}.dob-cd .l{font-size:18px;height:40px;line-height:40px}}',

    /* ---------- iPad na šířku: mapa vlevo přes celou výšku, vpravo list pergamenu položený na stole ---------- */
    '@container (min-width:900px) and (min-height:560px) and (orientation:landscape){',
    '.dob{display:grid;grid-template-columns:minmax(0,1fr) minmax(344px,34%);grid-template-rows:auto auto minmax(0,1fr);column-gap:24px;padding:0 24px calc(24px + env(safe-area-inset-bottom))}',
    '.dob-sb{grid-column:1/3;grid-row:1;height:64px}.dob-pl .tw{top:8px;left:calc(100% + 16px)}.dob-pl.r .tw{left:auto;right:calc(100% + 16px)}.dob-pl .dot{top:40px;left:calc(100% + 16px)}.dob-pl.r .dot{left:auto;right:calc(100% + 16px)}',
    '.dob-mid{top:8px;height:40px;flex-direction:column;justify-content:center;gap:0;max-width:calc(100% - 640px)}.dob-mid>*{line-height:20px}.dob-ban{grid-column:1;grid-row:2;margin:8px 0 16px}',
    '.dob-bd,.dob-map{grid-column:1;grid-row:3;margin:0;width:100%;height:100%;aspect-ratio:auto;transform:none!important}',
    '.dob-dock{grid-column:2;grid-row:2/4;align-self:start;min-height:0;margin:16px 0 0;padding:16px 24px 24px;box-shadow:0 2px 0 rgba(0,0,0,.4);transform:none!important;will-change:auto}',
    '.dob-dock::after{content:"";position:absolute;left:0;right:0;bottom:-9px;height:10px;background:' + DECKLE + ' 40px 0/160px 10px repeat-x;transform:scaleY(-1);pointer-events:none}',
    '.dob-dock.mt{visibility:hidden}.dob-q{font-size:21px;-webkit-line-clamp:5}.dob-opts{grid-template-columns:1fr}.dob-opt{min-height:56px}.dob-off{top:auto;right:auto;left:24px;bottom:calc(24px + env(safe-area-inset-bottom))}',
    '.dob-inrow{flex-wrap:wrap}.dob-inrow .dob-in{flex:1 1 140px}.dob-inrow .dob-btn{flex:1 1 100%}.dob-act{flex-wrap:wrap}.dob-act .dob-btn{flex:1 1 100%}.dob-tip .v{font-size:22px;line-height:28px}.dob-tip .df{font-size:12px}}',

    /* ---------- telefon otočený na šířku: mapa vlevo, list vpravo, bez stuhy ---------- */
    '@container (max-height:470px) and (min-width:560px){',
    '.dob{display:grid;grid-template-columns:minmax(0,1fr) minmax(250px,42%);grid-template-rows:auto minmax(0,1fr);column-gap:16px;padding:0 12px calc(8px + env(safe-area-inset-bottom))}',
    '.dob-sb{grid-column:1;grid-row:1}.dob-ban{display:none}.dob-bd,.dob-map{grid-column:1;grid-row:2;margin:0;width:100%;height:100%;aspect-ratio:auto;min-height:0}',
    '.dob-dock{grid-column:2;grid-row:1/3;align-self:stretch;min-height:0;margin:8px 0 0;padding:8px 12px;overflow-y:auto;transform:none!important}.dob-dock::before{display:none}.dob-q{font-size:15px}.dob-opt{min-height:40px}.dob-pl .nm{min-width:60px;padding:0 8px 8px;font-size:12px}.dob-pl .sc{min-width:50px;font-size:14px}.dob-pl .dot{left:52px}.dob-pl.r .dot{right:52px}}',

    /* ---------- klid pro ty, kdo nechtějí pohyb ---------- */
    '@media (prefers-reduced-motion:reduce){.dob *,.dob *::before,.dob *::after{animation:none!important;transition:none!important}}',

    /* ---------- nápověda (světlý list her) ---------- */
    '.dob-how ul{margin:16px 0 0;padding-left:4px;list-style:none;font:400 15px/1.45 ' + SERIF + ';color:#3A2413}.dob-how li{position:relative;margin:0 0 8px;padding-left:20px}',
    '.dob-how li::before{content:"";position:absolute;left:4px;top:.55em;width:6px;height:6px;background:#8E1B16;transform:rotate(45deg)}'
  ].join('');
  Z.addCss = function () {
    if (typeof document === 'undefined' || document.getElementById('dob-css')) return;
    var st = document.createElement('style'); st.id = 'dob-css'; st.textContent = Z.css; document.head.appendChild(st);
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — mapa: čistá stará mapa ležící na stole. Území v SVG, hrady se třemi věžemi, výběr území a animace.
   Vzhled (paleta ze SPEC.md, barvy ztlumené, aby seděly k sobě jako inkousty na jednom pergamenu): volná země = pergamen, Teri = terakota, Miki = modrá.
   Jedna soustava čar: vnitřní hranice tenké (1,1 px, inkoust 70 %), pobřeží o něco silnější (2 px), pod mapou ostrý posunutý stín — žádné rozmazání, žádné filtry.
   Na mapě není text: jména území ukazuje hra v proužku. Jen území, o které se bojuje, dostane malou jmenovku, pečeť se zkříženými meči a tenký zlatý obrys
   (barvu majitele si nechává). Malá území (Praha, Dánsko…) mají drobný kroužek ve své barvě a neviditelný větší terč pro prst.
   Nic se nepřekrývá: pečeť i jmenovka si hledají místo vedle hradu a značek (viz place()); hrad se zmenší podle velikosti území.
   Tvary krajů: Natural Earth (admin-1, 1:10m), volné dílo (public domain, naturalearthdata.com) — zjednodušeno a zaokrouhleno, sdílené hranice zůstaly společné.
   Hýbe se jen transform a opacity přes třídy, výplně se přepínají atributem. Vše ctí prefers-reduced-motion.
   Styl mapy si modul nese sám (TukDOB.mapCss, vloží se jednou jako <style id="dob-map-css">) — 30_css.js mapu neřeší.
   Mapy jsou data: TukDOB.mapDefs = { cz, eu, sc } (další se registrují ze 42_map_eu.js, 43_map_sc.js). Definice mapy:
     { id, w, h (plátno), vb [x,y,š,v] (viewBox), ids, name, short, P (cesty), C (střed území = místo hradu a pečeti), I (poloměr vepsané kružnice v C),
       call { id: { hit } } (malé území: kroužek + neviditelný terč o poloměru hit), links [[x1,y1,x2,y2]] (čárkované mořské spoje),
       land (cesta nehratelné pevniny), mark { d, at:[x,y] } (nehratelné místo, např. Praha), rose [x,y,r] (větrná růžice), cs (největší měřítko hradu) }
   Api: TukDOB.map.create(host, {onPick, map:'cz'|'eu'|'sc'}) -> { set, pickable, focus, capture, tower, conquer, destroy } (viz SPEC.md). */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var NS = 'http://www.w3.org/2000/svg';
  /* plátno 1000 × 569 jednotek; cesty jsou relativní (M x y l dx dy …) */
  var P = {
    PHA: 'M372 239l-9 0-5 4-17 4-7 3-3-2 0-7-4-4-6-12 0-4-5-5 3-3 7-2 7 1 3-6 19-6 11 1 6 7 4 1 10 8-1 3-5 6 1 10-1 2z',
    STC: 'M504 267l-1 6-4 4-2 7-8 2-6 5-11 6-7 0-2 4-5 6 0 5 7 5 2 9-11 6-11 0-7 1-8-3-1 5-8 8-6-6-7-2-2-3-7-5-6 5 0 7-15 9-6 1-2-3-17 1-10-2-10 4-6-7-8-1-6 4-9 2-10-2-3-2-5 2-2 5-12 5-15-5-9 5 2-10-4-6 0-8-5-6 1-5-3-3 2-3-2-3 2-4 8-3 6-5-3-5 2-8 0-5 2-11 4-1-3-13-8-4-2-4-5-1-6-6-5-2-11-1-7-7-7-2-8 2 0-8-1-5 7-4 7-7 4-7 10-5 10-7 8 0 14-7 6 1 4-4 9-6 6-1 2-8 9-1 10 2 12-2 5 2 7-5 9-1 3-5-1-13 5 1 8-6 2-8 2-2 15 0 1 5 4 0 14-4 18-11 12-15 6 0 9 2 4 5 6-1 3 10 5 4-2 5 3 7 1 13-3 6 0 9 7 3 3 3 1 6 12 2 6-1 4 1 1 10 4 12-4 7 6 6 2 6-2 2 0 10-8 4 3 3 9 5 12 11zM372 239l8-1 1-2-1-10 5-6 1-3-10-8-4-1-6-7-11-1-19 6-3 6-7-1-7 2-3 3 5 5 0 4 6 12 4 4 0 7 3 2 7-3 17-4 5-4z',
    JHC: 'M214 474l3-9 8-11-1-7 3-8 6-3 5-9 5-5-3-4 1-5 0-6 5-4 6-14-1-11 1-11-4-12 9-5 15 5 12-5 2-5 5-2 3 2 10 2 9-2 6-4 8 1 6 7 10-4 10 2 17-1 2 3 6-1 15-9 0-7 6-5 7 5 2 3 7 2 6 6 3 4-1 3-7 3 2 8 1 8-4 12 5 9 1 9 8 7 8-3 10 7 4 5 6 4 6-5 10 5 9 2 3 11 7 7 13 1 8-2 8 10-7 2-2 6-5 7-1 4 4 4 5 1 2 3-4 15-3-2-8-6-20-9-11-2-3 8-15 3 1-7-1-6-12-1-8-3-3 1-3 8 1 20-5 19 2 5-4 4-8-3-10 0-4 12-8 7-2 4-2 20-5 2-4-5-4-1-4-4-8 3-6-4-4-4-2 2-3 9-3 2-13 7-14-6-21-2-5-2-6-9 4-3-7-12-10-6-9-6-6-2-3-3-10-20-11-4-4-6-2-8-3 0z',
    PLK: 'M66 260l7 1 7-5 11 1 6-6 11 1 5 3 5-3 8 2 4-12 13-7 6-5 10 2 5 6 6-1-2-7 1-4 9-2-2-6 4-5 3 5 8 3 6-3 1 5 0 8 8-2 7 2 7 7 11 1 5 2 6 6 5 1 2 4 8 4 3 13-4 1-2 11 0 5-2 8 3 5-6 5-8 3-2 4 2 3-2 3 3 3-1 5 5 6 0 8 4 6-2 10 4 12-1 11 1 11-6 14-5 4 0 6-1 5 3 4-5 5-5 9-6 3-3 8 1 7-8 11-3 9-3 1-3 7-8-5-7-8-1-10-11-13-5-3-9 0-4-3-4-8-14-19-7-7-1-6-12-9-5-1-2 3-11-1-6-3-4-11-3-3-10-6-2-7-1-11-4-2-5-8-1-8-8-8-1-11-11-7-6-10 2-3 9-5 1-12 3 1 5-10z',
    KVK: 'M131 145l7 5 10 1 6 7 8 1 6 2 2 2 2 22-1 3 6 14-4 6 7 5-4 5 2 6-9 2-1 4 2 7-6 1-5-6-10-2-6 5-13 7-4 12-8-2-5 3-5-3-11-1-6 6-11-1-7 5-7-1-9-6 1-9-33-17-2-8-6-5-2-4 1-12-7-9-7-5-1-2 4-5 0-6-5-6 11 1 3 2 1 8 10 3-2 5 4 5 4 11 4-1-1-7 5-14 4-5 5-8 10-7 1-5 5-5 6-2 11 0 8 1 4-2 3-5 4-2 11-2 14 8z',
    ULK: 'M375 43l-3 4-5 1-2 8-4 2-8-8-3 1-1 9-4 9-4 4-6 12 8 26 11 9 1 5-2 2-2 8-8 6-5-1 1 13-3 5-9 1-7 5-5-2-12 2-10-2-9 1-2 8-6 1-9 6-4 4-6-1-14 7-8 0-10 7-10 5-4 7-7 7-7 4-6 3-8-3-3-5-7-5 4-6-6-14 1-3-2-22-2-2-6-2-8-1-6-7-10-1-7-5 5-6 2-14 9 1 6-2 7 0 6-6 5-13 8 3 3-2 2-6 9-5 4 6 6 0 7-7 0-3 4-4-1-7 6-4 7-1 13 0 8-2 13-1 7-4 2-9 4 1 6-5 11-1 23-10 6-7 5-1 12 1 4-4 1-6-9-4-4-3 1-4-9-3 4-9 3-3 5-1 5 2 6 4 10-1 3-4 2 4 7 4 4 6 1 5-4 9 2 2 8-4 2 3z',
    LBK: 'M375 43l13 8 11 1 5-10 9-2 17 1 0-13 2-3 0-6-5-8 5-4 11 2 5 5 4-6 4-1 2 7 8 0 6 6-2 9 2 7 3 6 8 6 2 4-1 7 3 2 5-6 6 0 12 4 2 7 5 9-1 13 3 7 0 12 5 12-2 6-11-2-5-4-6 1-2 9-3 4-4-3-8-8-9-2-7 8-2-1-9-7-4 0-5-4-3-10-6 1-4-5-9-2-6 0-12 15-18 11-14 4-4 0-1-5-15 0-1-5-11-9-8-26 6-12 4-4 4-9 1-9 3-1 8 8 4-2 2-8 5-1z',
    HKK: 'M510 59l17 6 7 6 12-3 4 3 8 13 5 0 9-3 4 2 3 7 1 5-2 5 6-1 9-9 6 1 7 4 5-3 2-5 7 0 9 4 13 13 1 4-4 2-1 9-6 6-7 0-3 3-10 7-4 6 2 4 5 1 4 9 11-2 2 3 1 6 2 3 10 5 10 16 4 5 4 12 4 6-16-5-3 9-16 8-2 5-4 3-13 2-5 2-10-9-6-3-3-5-8-2-4-11-4-1-8 1-9 9-4-3-3-7-7 2-3 9-3 0-7-4-7 1-6-2-5 1-9 9-9-3-2-6-6-6 4-7-4-12-1-10-4-1-6 1-12-2-1-6-3-3-7-3 0-9 3-6-1-13-3-7 2-5 4 0 9 7 2 1 7-8 9 2 8 8 4 3 3-4 2-9 6-1 5 4 11 2 2-6-5-12 0-12-3-7 1-13-5-9z',
    PAK: 'M667 209l5 5 6 3 6 0 8-9 6-10 3-2 8-1-6 14-3 12 0 9-12 10 3 17 0 12-2 9 9 17 0 4 6 5 1 8-5 5-3 11-12-4-21-2-5 7-21 2-15-8-4-5-7-6-8-3-7 1-6-6-11-4-3 4-8 5-10-2-2-5-8-6-5-7-4-1-9-6-11 1-9-12-7-4 3-17-12-11-9-5-3-3 8-4 0-10 2-2 9 3 9-9 5-1 6 2 7-1 7 4 3 0 3-9 7-2 3 7 4 3 9-9 8-1 4 1 4 11 8 2 3 5 6 3 10 9 5-2 13-2 4-3 2-5 16-8 3-9z',
    VYS: 'M638 331l-3 9 5 7 0 8-6 2 1 15 3 10 0 4-13 8-4 6 1 8-5 5 0 8 4 5-3 5 1 9-5 8-10 3-7 7-10-2-4 3-6 0-3-4-6 5-4 1-3 6-5-1-4 2-11 10-6-4-3 0-7 5-2-4-6 0-2-3-5-1-4-4 1-4 5-7 2-6 7-2-8-10-8 2-13-1-7-7-3-11-9-2-10-5-6 5-6-4-4-5-10-7-8 3-8-7-1-9-5-9 4-12-1-8-2-8 7-3 1-3-3-4 8-8 1-5 8 3 7-1 11 0 11-6-2-9-7-5 0-5 5-6 2-4 7 0 11-6 6-5 8-2 2-7 4-4 1-6 7 4 9 12 11-1 9 6 4 1 5 7 8 6 2 5 10 2 8-5 3-4 11 4 6 6 7-1 8 3 7 6 4 5z',
    JHM: 'M513 490l4-15 6 0 2 4 7-5 3 0 6 4 11-10 4-2 5 1 3-6 4-1 6-5 3 4 6 0 4-3 10 2 7-7 10-3 5-8-1-9 3-5-4-5 0-8 5-5-1-8 4-6 13-8 0-4-3-10-1-15 6-2 0-8-5-7 3-9 21-2 5-7 21 2 12 4-3 6-6 0 3 6 6 7-2 6 4 10-2 10 8 6 4-2 4-5-1-8-3-9 5-3 5 3 3 3 4 12 7 6 0 8 4 4 9 4 4 9 0 4-2 5 1 8 4 7 3 2 2 4-7 5-6 9 4 5 12-2 0 10 2 3 6 2 9 2 2 7 6 3 4 4 8-2 8 2 3 8 9 3 3 4 3 10-17 6-5-1-7-6-11 6-17-9-7-2-7 2-8 6-2 6-7 7-4 7-7 22-5 6 0 4-5-6-2-15-4-5-11 2-10-5-10-2-3-9-19-6-9 1-2 2-8 13-4 2-26-4-14 0-8-3-18-14-4-5-6-2-4-5-5 0-8 4-7-1-11-7z',
    OLK: 'M786 176l2 13-5 6-3-1-5 6-12 6-3 6-3 9 1 9-9 13-1 5 6 6-5 8-1 11 3 3 6 1 3 5 12 6 8-2 11 12 10 2 5-3 5 4 9-2 5 2 4 5 0 11 8 0 4 9 6 3 5 6 2 6 4 2 4 4-2 6-9-3-6 9 0 7-4 1-13-2-7 2 2 4-4 4-10 0-7 4-6 5-11-5-3-3-6-2-1 8 2 6-8 11-12 0-3 7-4-1 0-4-4-9-9-4-4-4 0-8-7-6-4-12-3-3-5-3-5 3 3 9 1 8-4 5-4 2-8-6 2-10-4-10 2-6-6-7-3-6 6 0 3-6 3-11 5-5-1-8-6-5 0-4-9-17 2-9 0-12-3-17 12-10 0-9 3-12 6-14 7-6 6 0 0-4 7 5-3-17-9-8-4-13-5-7 0-3 8-2 6 3 4 0 15 4 5 4 8 0 5 10 9 4 7 0 3 6 0 5 3 4 1-4z',
    ZLK: 'M824 504l-3-10-3-4-9-3-3-8-8-2-8 2-4-4-6-3-2-7-9-2-6-2-2-3 0-10-12 2-4-5 6-9 7-5-2-4-3-2-4-7-1-8 2-5 4 1 3-7 12 0 8-11-2-6 1-8 6 2 3 3 11 5 6-5 7-4 10 0 4-4-2-4 7-2 13 2 4-1 0-7 6-9 9 3 2-6 7 0 3 6 3 1 23-2 7 4 11 0 3 2 3 6 5 4 3 12 3 1 0 8-9 7-20 8-8 10-4 15-1 17-1 5-7 10-5 2-8-1-7 3-2 4-2 11-4 5-9 1-8 11-2 2z',
    MSK: 'M933 381l-3-1-3-12-5-4-3-6-3-2-11 0-7-4-23 2-3-1-3-6-7 0-4-4-4-2-2-6-5-6-6-3-4-9-8 0 0-11-4-5-5-2-9 2-5-4-5 3-10-2-11-12-8 2-12-6-3-5-6-1-3-3 1-11 5-8-6-6 1-5 9-13-1-9 3-9 3-6 12-6 5-6 3 1 5-6-2-13 4 7 3 0 5-6 7 0 13 2 6-3 5-9 4 0 4 5-2 11 4 5-2 4-9 6-13 3 0 4 7 9 6 0 8 3-1 3 3 4 3 9 11 11 6 1 5-1 4-4 9-1 6-2-2-4-3 0 0-5 4 1 9 5 1 7 9 2 7 5 7 3 2 6 3 2 12-5 5 2 11 6 4 0 6-4 2 2 1 10 4 2-4 5 0 6 6 14 1 7 3 3 7 1 7 6 7-1 2 3 1 8 3 8 3 10-1 9-8 1-7 5-4 1-9-4-6 2-7-1-3 2-3 9-5 3-9 10-5-1z'
  };
  var IDS = ['PHA', 'STC', 'JHC', 'PLK', 'KVK', 'ULK', 'LBK', 'HKK', 'PAK', 'VYS', 'JHM', 'OLK', 'ZLK', 'MSK'];
  var NAME = { PHA: 'Praha', STC: 'Středočeský', JHC: 'Jihočeský', PLK: 'Plzeňský', KVK: 'Karlovarský', ULK: 'Ústecký', LBK: 'Liberecký', HKK: 'Královéhradecký', PAK: 'Pardubický', VYS: 'Vysočina', JHM: 'Jihomoravský', OLK: 'Olomoucký', ZLK: 'Zlínský', MSK: 'Moravskoslezský' };
  /* krátké popisky do mapy */
  var SHORT = { PHA: 'PHA', STC: 'STČ', JHC: 'JČ', PLK: 'PLZ', KVK: 'KV', ULK: 'ÚST', LBK: 'LIB', HKK: 'HK', PAK: 'PCE', VYS: 'VYS', JHM: 'JM', OLK: 'OL', ZLK: 'ZL', MSK: 'MS' };
  /* střed popisku (a hradu) každého kraje; Praha má zvětšený terč vedle sebe s vodicí čárkou */
  var C = { PHA: [356, 223], STC: [455, 262], JHC: [334, 451], PLK: [161, 321], KVK: [104, 197], ULK: [251, 124], LBK: [383, 87], HKK: [562, 155], PAK: [643, 275], VYS: [551, 379], JHM: [681, 450], OLK: [760, 332], ZLK: [825, 427], MSK: [888, 299] };
  var I = { PHA: 19, STC: 54, JHC: 96, PLK: 76, KVK: 51, ULK: 50, LBK: 36, HKK: 48, PAK: 46, VYS: 70, JHM: 63, OLK: 45, ZLK: 52, MSK: 50 };
  /* barvy: 0 volné (pergamen), 1 Teri, 2 Miki; EDGE = tmavší vnitřní okraj, FLAG = praporek a plná barva hráče */
  var FILL = ['#E8D8B0', '#C9622F', '#3E8DA6'], EDGE = ['#A88B55', '#7E3815', '#1D566B'], FLAG = ['#D9C28E', '#B4481A', '#256F88'];
  var INK = '#2B1A0C', FADE = '#6B4A2A', GOLD = '#F1D67A', BRASS = '#C9A227', SEAL = '#8E1B16', SERIF = 'Georgia,"Palatino Linotype",Palatino,"Book Antiqua",serif';
  var T = { blink: 780, pop: 300, tower: 620, wave: 90, fall: 700 };
  var uid = 0;
  var DEFS = Z.mapDefs = Z.mapDefs || {};
  DEFS.cz = { id: 'cz', w: 1000, h: 569, vb: [-16, -18, 1032, 569 + 52], ids: IDS, name: NAME, short: SHORT, P: P, C: C, I: I, call: { PHA: { hit: 56 } }, links: [], land: '', cs: 1 };

  /* ---------- styl mapy ---------- */
  var S = '.dob-svg.dm';
  Z.mapCss = [
    S + '{display:block;width:100%;height:100%;overflow:visible;touch-action:manipulation;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none;shape-rendering:geometricPrecision}',
    /* ostrý posunutý stín, pobřeží, nehratelná pevnina */
    S + ' .dob-sh{fill:#120A04;fill-opacity:.55;stroke:none;pointer-events:none}',
    S + ' .dob-slab{fill:' + INK + ';stroke:' + INK + ';stroke-width:4px;vector-effect:non-scaling-stroke;stroke-linejoin:round}',
    S + ' .dob-land{fill:#7A5A36;fill-opacity:.22;stroke:none;pointer-events:none}',
    /* území: plochá barva, jemný tmavší vnitřní okraj, jedna tenká hranice */
    S + ' .dob-r{transform-box:fill-box;transform-origin:50% 50%;transition:opacity .2s}',
    S + ' .dob-r .f{stroke:none}',
    S + ' .dob-r .ie{fill:none;stroke-width:9px;stroke-opacity:.2;stroke-linejoin:round;pointer-events:none}',
    S + ' .dob-r .b2{fill:none;stroke:' + INK + ';stroke-opacity:.7;stroke-width:1.1px;vector-effect:non-scaling-stroke;stroke-linejoin:round;pointer-events:none}',
    S + ' .dob-r .ov{opacity:0;pointer-events:none;stroke:none}',
    /* výběr: území, na která lze ťuknout, mají tenký zlatý pulzující obrys; ostatní ustoupí */
    S + '[data-pick="1"] .dob-r:not(.pick),' + S + '[data-pick="2"] .dob-r:not(.pick){opacity:.72}',
    S + ' .dob-r.pick .f,' + S + ' .dob-lb.pick .hit{cursor:pointer}',
    S + ' .dob-pk,' + S + ' .dob-pk0,' + S + ' .dob-fo,' + S + ' .dob-fo0{fill:none;stroke:none;opacity:0;pointer-events:none;stroke-linejoin:round;vector-effect:non-scaling-stroke}',
    S + ' .dob-pk0.on{stroke:' + INK + ';stroke-width:3.4px;opacity:1}',
    S + ' .dob-pk.on{fill:' + GOLD + ';fill-opacity:.16;stroke:' + GOLD + ';stroke-width:1.7px;animation:dob-pk .8s ease-in-out infinite alternate}',
    '@keyframes dob-pk{from{opacity:1}to{opacity:.35}}',
    /* území, o které se bojuje: barvu si nechává, jen tenký zlatý obrys */
    S + ' .dob-fo0.on{stroke:' + INK + ';stroke-width:3.8px;opacity:1}',
    S + ' .dob-fo.on{stroke:' + GOLD + ';stroke-width:2px;animation:dob-fo .8s ease-in-out infinite alternate}@keyframes dob-fo{from{opacity:1}to{opacity:.55}}',
    /* převzetí: třikrát blikne novou barvou, pak se usadí s malým poskočením */
    S + ' .dob-r.cap .ov{animation:dob-cap .78s steps(1,end) 1 forwards}@keyframes dob-cap{0%,34%,68%{opacity:1}17%,51%,85%{opacity:0}100%{opacity:1}}',
    S + ' .dob-r.pop{animation:dob-pop .28s cubic-bezier(.3,1.3,.5,1)}@keyframes dob-pop{from{transform:scale(1.06)}to{transform:scale(1)}}',
    /* mořské spoje: tenká čárkovaná linka s tečkami na koncích (světlý inkoust, aby byl vidět na tmavém stole) */
    S + ' .lk{fill:none;stroke:#D9C28E;stroke-opacity:.9;stroke-width:1.2px;stroke-dasharray:4 3;vector-effect:non-scaling-stroke}',
    S + ' .lkp{fill:#D9C28E}',
    S + ' .dob-lb,' + S + ' .dob-lks,' + S + ' .dob-mk,' + S + ' .dob-rose,' + S + ' .dob-tag{pointer-events:none}',
    /* malé území: drobný kroužek v barvě území, větší terč je neviditelný */
    S + ' .dob-lb .dc{stroke:' + INK + ';stroke-width:1.2px;vector-effect:non-scaling-stroke}',
    S + ' .dob-lb .dc2{fill:' + INK + ';fill-opacity:.75}',
    S + ' .dob-lb[data-base="1"] .dc,' + S + ' .dob-lb[data-base="2"] .dc,' + S + ' .dob-lb[data-base="1"] .dc2,' + S + ' .dob-lb[data-base="2"] .dc2{opacity:0}',
    S + ' .dob-lb .hit{fill:#fff;fill-opacity:0;pointer-events:none}' + S + ' .dob-lb.pick .hit{pointer-events:all}',
    /* nehratelné místo (město) */
    S + ' .dob-mk .ar{fill:#4A3A28;stroke:' + INK + ';stroke-opacity:.7;stroke-width:1.1px;vector-effect:non-scaling-stroke;stroke-linejoin:round}',
    S + ' .dob-mk .ic{fill:#D9C28E;stroke:none}',
    /* kamenný hrad se třemi věžemi a praporkem */
    S + ' .dob-cs{pointer-events:none}' + S + ' .dob-cs .in{transform-box:fill-box;transform-origin:50% 100%}',
    S + ' .dob-cs path{stroke:' + INK + ';stroke-width:1.2px;vector-effect:non-scaling-stroke;stroke-linejoin:round;stroke-linecap:round}',
    S + ' .dob-cs .wl,' + S + ' .dob-cs .tb{fill:#F4EEE0}' + S + ' .dob-cs .gt{fill:' + INK + ';stroke:none}' + S + ' .dob-cs .st{fill:#A79C88}' + S + ' .dob-cs .pl{fill:none}',
    S + ' .dob-cs .tw{transform-box:fill-box;transform-origin:50% 100%}' + S + ' .dob-cs .tw.gone{opacity:0}',
    S + ' .dob-cs .tw.fall{animation:dob-fall .62s cubic-bezier(.5,0,.9,.5) 1 forwards}@keyframes dob-fall{0%{transform:none;opacity:1}18%{transform:rotate(-7deg)}100%{transform:translateY(22px) rotate(34deg) scale(.7);opacity:0}}',
    S + ' .dob-cs.hit .in{animation:dob-hit .45s linear 1}@keyframes dob-hit{0%,100%{transform:none}25%{transform:translateX(-4px)}60%{transform:translateX(4px)}}',
    S + ' .dob-cs.down .in{animation:dob-down .7s ease-in 1 forwards}@keyframes dob-down{0%{transform:none;opacity:1}100%{transform:translateY(12px) scale(1,.2);opacity:0}}',
    /* značka boje: zkřížené meče na voskové pečeti */
    S + ' .dob-sw{pointer-events:none}' + S + ' .dob-sw .in{animation:dob-sw .8s ease-in-out infinite alternate}@keyframes dob-sw{from{transform:scale(1)}to{transform:scale(1.06)}}',
    S + ' .dob-sw .bg{fill:' + SEAL + ';stroke:#4E0C09;stroke-width:1.2px;vector-effect:non-scaling-stroke}' + S + ' .dob-sw .rg{fill:none;stroke:#B8473F;stroke-width:1px;vector-effect:non-scaling-stroke}',
    S + ' .dob-sw .bl{fill:none;stroke:#F6E9BE;stroke-width:6px;stroke-linecap:round}' + S + ' .dob-sw .hl{fill:none;stroke:' + BRASS + ';stroke-width:5px;stroke-linecap:round}',
    /* jmenovka bojovaného území */
    S + ' .dob-tag rect{fill:#F3E7C6;stroke:' + INK + ';stroke-width:1.1px;vector-effect:non-scaling-stroke}',
    S + ' .dob-tag text{font-family:' + SERIF + ';font-weight:700;letter-spacing:.02em;fill:' + INK + '}',
    /* větrná růžice */
    S + ' .dob-rose .a{fill:' + BRASS + ';stroke:none}' + S + ' .dob-rose .b{fill:#D9C28E;fill-opacity:.55;stroke:none}',
    S + ' .dob-rose circle{fill:none;stroke:#D9C28E;stroke-opacity:.45;stroke-width:1px;vector-effect:non-scaling-stroke}',
    '@media (prefers-reduced-motion:reduce){' + S + ' *{animation:none!important;transition:none!important}}'
  ].join('');
  Z.addMapCss = function () {
    if (typeof document === 'undefined' || document.getElementById('dob-map-css')) return;
    var st = document.createElement('style'); st.id = 'dob-map-css'; st.textContent = Z.mapCss; document.head.appendChild(st);
  };

  function el(tag, at, par) { var e = document.createElementNS(NS, tag); for (var k in at) e.setAttribute(k, at[k]); if (par) par.appendChild(e); return e; }
  function calm() { try { return G.matchMedia && G.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function ownerNo(w) { return w === 'teri' ? 1 : w === 'miki' ? 2 : (w === 1 || w === 2 || w === '1' || w === '2') ? +w : 0; }

  /* hrad: hradba s bránou a tři věže, na prostřední praporek v barvě majitele; počátek = střed dole, šířka 78, výška 84 (s praporkem).
     Tvary jsou schválně hrubé, aby byl čitelný i ve 28 px. Věže padají v pořadí pravá, levá, prostřední (ta stojí poslední). */
  var TW = ['M-38-18v-26h7v6h6v-6h7v26z', 'M-11-18v-42h8v7h6v-7h8v42z', 'M18-18v-26h7v6h6v-6h7v26z'];
  var STUB = ['M-38-18v-8l7 4l6-5l7 3v6z', 'M-11-18v-9l7 4l7-5l8 4v6z', 'M18-18v-7l6 3l7-5l7 4v5z'];
  var TW_ORDER = [1, 0, 2], CW = 39, CH = 84;
  function castle(par, o) {
    var out = el('g', { 'class': 'dob-cs', 'data-o': o }, par), mid = el('g', {}, out), g = el('g', { 'class': 'in' }, mid), tw = [];
    for (var i = 0; i < 3; i++) {
      el('path', { 'class': 'st', d: STUB[i] }, g);   /* pahýl zůstane po spadlé věži */
      var t = el('g', { 'class': 'tw', 'data-i': i }, g);
      if (i === 1) { el('path', { 'class': 'pl', d: 'M0-60v-22' }, t); el('path', { 'class': 'fg', d: 'M0-82l23 7l-23 8z', fill: FLAG[o] }, t); }
      el('path', { 'class': 'tb', d: TW[i] }, t);
      tw.push(t);
    }
    el('path', { 'class': 'wl', d: 'M-38 0v-20h76v20z' }, g);
    el('path', { 'class': 'gt', d: 'M-7 0v-8a7 7 0 0 1 14 0v8z' }, g);
    return { g: out, sc: mid, tw: tw };
  }
  var SR = 30, MR = 10;   /* poloměr pečeti a kroužku malého území */
  function hits(a, b) { return a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; }

  function create(host, opts) {
    opts = opts || {};
    Z.addMapCss();
    var def = DEFS[opts.map] || DEFS.cz, IDS = def.ids, P = def.P, C = def.C, NAME = def.name, CALL = def.call || {}, INR = def.I || {}, VB = def.vb;
    var id = 'dobm' + (++uid), dead = false, timers = [];
    var own = {}, base = { 1: null, 2: null }, towers = { 1: 3, 2: 3 }, pick = {}, pickWho = 0, foc = null, busy = {};
    var R = {};   /* id -> { g, f, ie, ov, pk, pk0, lb, disc } */
    var svg = el('svg', { 'class': 'dob-svg dm', 'data-map': def.id, 'data-pick': 0, viewBox: VB.join(' '), preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': 'Mapa území' });
    /* poměr stran hostitele podle mapy (CSS hostitele: aspect-ratio:var(--dob-ar)) */
    try { host.style.setProperty('--dob-ar', VB[2] + '/' + VB[3]); host.setAttribute('data-map', def.id); } catch (e) {}
    var defs = el('defs', {}, svg);
    var all = IDS.map(function (k) { return P[k]; }).join('');
    /* nehratelná pevnina kolem (jen pro orientaci) */
    if (def.land) el('path', { 'class': 'dob-land', d: def.land }, svg);
    /* ostrý posunutý stín a pobřeží */
    el('path', { 'class': 'dob-sh', d: all, transform: 'translate(0 9)' }, svg);
    el('path', { 'class': 'dob-slab', d: all }, svg);
    var LR = el('g', { 'class': 'dob-rs' }, svg), LM = el('g', { 'class': 'dob-mk' }, svg), LP = el('g', { 'class': 'dob-pks' }, svg), LK = el('g', { 'class': 'dob-lks' }, svg), LL = el('g', { 'class': 'dob-lbs' }, svg);
    /* pevné překážky pro pečeť a jmenovku: [x0,y0,x1,y1] v jednotkách mapy */
    var FIXED = [];
    /* mořské spoje: tenká čárkovaná čára s tečkami na koncích */
    (def.links || []).forEach(function (l) {
      el('path', { 'class': 'lk', d: 'M' + l[0] + ' ' + l[1] + 'L' + l[2] + ' ' + l[3] }, LK);
      el('circle', { 'class': 'lkp', cx: l[0], cy: l[1], r: 3 }, LK); el('circle', { 'class': 'lkp', cx: l[2], cy: l[3], r: 3 }, LK);
    });
    /* nehratelné místo uprostřed (město): tmavá plocha s věžičkami */
    if (def.mark) {
      var mk = def.mark;
      if (mk.d) el('path', { 'class': 'ar', d: mk.d }, LM);
      el('path', { 'class': 'ic', transform: 'translate(' + mk.at[0] + ' ' + mk.at[1] + ')', d: 'M-22 12v-16h6v-10l5-8l5 8v10h3v-20l3-9l3 9v20h3v-10l5-8l5 8v10h6v16z' }, LM);
      FIXED.push([mk.at[0] - 24, mk.at[1] - 34, mk.at[0] + 24, mk.at[1] + 14]);
    }
    /* větrná růžice v prázdném rohu */
    if (def.rose) {
      var rz = def.rose, rg = el('g', { 'class': 'dob-rose', transform: 'translate(' + rz[0] + ' ' + rz[1] + ')' }, svg), q = rz[2], w = q * 0.16, h = q * 0.46, w2 = q * 0.11;
      el('circle', { r: q * 0.6 }, rg);
      el('path', { 'class': 'b', d: 'M' + h + ' ' + (-h) + 'L' + w2 + ' 0L' + h + ' ' + h + 'L0 ' + w2 + 'L' + (-h) + ' ' + h + 'L' + (-w2) + ' 0L' + (-h) + ' ' + (-h) + 'L0 ' + (-w2) + 'z' }, rg);
      el('path', { 'class': 'a', d: 'M0 ' + (-q) + 'L' + w + ' ' + (-w) + 'L' + q + ' 0L' + w + ' ' + w + 'L0 ' + q + 'L' + (-w) + ' ' + w + 'L' + (-q) + ' 0L' + (-w) + ' ' + (-w) + 'z' }, rg);
      FIXED.push([rz[0] - q, rz[1] - q, rz[0] + q, rz[1] + q]);
    }
    IDS.forEach(function (k) {
      el('path', { d: P[k], 'clip-rule': 'evenodd' }, el('clipPath', { id: id + 'c' + k }, defs));
      var g = el('g', { 'class': 'dob-r', 'data-id': k, 'data-o': 0 }, LR);
      var f = el('path', { 'class': 'f', d: P[k], fill: FILL[0], 'fill-rule': 'evenodd', 'data-id': k }, g);
      var ie = el('path', { 'class': 'ie', d: P[k], stroke: EDGE[0], 'clip-path': 'url(#' + id + 'c' + k + ')' }, g);
      var ov = el('path', { 'class': 'ov', d: P[k], 'fill-rule': 'evenodd' }, g);
      el('path', { 'class': 'b2', d: P[k] }, g);
      var pk0 = el('path', { 'class': 'dob-pk0', d: P[k] }, LP);
      var pk = el('path', { 'class': 'dob-pk', d: P[k], 'fill-rule': 'evenodd', 'data-id': k }, LP);
      var r = R[k] = { g: g, f: f, ie: ie, ov: ov, pk: pk, pk0: pk0 };
      var co = CALL[k];
      if (co) {
        /* malé území: drobný kroužek v jeho barvě; terč pro prst je větší a neviditelný */
        var lb = r.lb = el('g', { 'class': 'dob-lb co', 'data-id': k, 'data-base': 0, transform: 'translate(' + C[k][0] + ' ' + C[k][1] + ')' }, LL);
        r.disc = el('circle', { 'class': 'dc', r: MR, fill: FILL[0] }, lb);
        el('circle', { 'class': 'dc2', r: 3 }, lb);
        el('circle', { 'class': 'hit', r: co.hit, 'data-id': k }, lb);
      }
      el('title', {}, f).textContent = NAME[k];
    });
    /* obrys bojovaného území (jeden, přepíná se mu cesta) */
    var FO0 = el('path', { 'class': 'dob-fo0' }, LP), FO = el('path', { 'class': 'dob-fo' }, LP);
    /* hrady obou hráčů, pečeť a jmenovka se jen přesouvají */
    var CS = { 1: castle(LL, 1), 2: castle(LL, 2) };
    var SW = el('g', { 'class': 'dob-sw', visibility: 'hidden' }, LL);
    var swi = el('g', { 'class': 'in' }, SW);
    el('circle', { 'class': 'bg', r: SR }, swi); el('circle', { 'class': 'rg', r: SR - 5 }, swi);
    /* dva meče hrotem vzhůru: čepel a záštita */
    el('path', { 'class': 'bl', d: 'M-14-15L13 12M14-15L-13 12' }, swi);
    el('path', { 'class': 'hl', d: 'M2 13L13 2M-2 13L-13 2' }, swi);
    var TG = el('g', { 'class': 'dob-tag', visibility: 'hidden' }, LL), TGR = el('rect', { rx: 5, ry: 5 }, TG), TGT = el('text', { 'text-anchor': 'middle', dy: '.35em' }, TG);
    var TFS = 25; TGT.style.fontSize = TFS + 'px';

    function later(fn, ms) { var t = setTimeout(function () { if (!dead) fn(); }, ms); timers.push(t); return t; }
    function paint(k) {
      var r = R[k], o = own[k] || 0;
      r.g.setAttribute('data-o', o); r.f.setAttribute('fill', FILL[o]); r.ie.setAttribute('stroke', EDGE[o]);
      if (r.disc) r.disc.setAttribute('fill', FILL[o]);
    }
    /* měřítko hradu podle velikosti území (malé území = menší hrad, aby nepřesahoval k sousedům) */
    function csk(b) { return Math.max(0.55, Math.min(def.cs || 1, (INR[b] || 60) / 46)); }
    function csBox(o) { var b = base[o]; if (!b || !C[b]) return null; var k = csk(b), y = C[b][1] + 34 * k; return [C[b][0] - CW * k - 2, y - CH * k - 2, C[b][0] + CW * k + 2, y + 2]; }
    function drawCastles() {
      [1, 2].forEach(function (o) {
        var c = CS[o], b = base[o], n = towers[o];
        if (!b || !C[b]) { c.g.removeAttribute('data-at'); c.g.setAttribute('visibility', 'hidden'); return; }
        var k = csk(b);
        c.g.setAttribute('visibility', 'visible'); c.g.setAttribute('data-at', b); c.g.setAttribute('data-left', n);
        c.g.setAttribute('transform', 'translate(' + C[b][0] + ' ' + Math.round(C[b][1] + 34 * k) + ')'); c.sc.setAttribute('transform', 'scale(' + k.toFixed(2) + ')');
        TW_ORDER.forEach(function (ti, rank) { var e = c.tw[ti]; if (e.getAttribute('data-fall')) return; e.setAttribute('class', 'tw' + (rank < n ? '' : ' gone')); });
      });
      IDS.forEach(function (k) { if (R[k].lb) R[k].lb.setAttribute('data-base', base[1] === k ? 1 : base[2] === k ? 2 : 0); });
      placeFocus();
    }
    /* najde místo pro obdélník š×v: zkouší nabídnutá místa, bere první, které leží v mapě a nic nezakrývá; jinak to nejméně špatné */
    function place(w, h, cands, obst) {
      var best = null, bs = 1e9;
      for (var i = 0; i < cands.length; i++) {
        var x = cands[i][0], y = cands[i][1];
        x = Math.max(VB[0] + 2 + w / 2, Math.min(VB[0] + VB[2] - 2 - w / 2, x)); y = Math.max(VB[1] + 2 + h / 2, Math.min(VB[1] + VB[3] - 2 - h / 2, y));
        var bx = [x - w / 2, y - h / 2, x + w / 2, y + h / 2], n = 0;
        for (var j = 0; j < obst.length; j++) if (hits(bx, obst[j])) n++;
        if (!n) return [x, y];
        if (n < bs) { bs = n; best = [x, y]; }
      }
      return best;
    }
    function ring(o, w, h, g) {   /* místa kolem obdélníku o pro obdélník š×v s mezerou g */
      var cx = (o[0] + o[2]) / 2, cy = (o[1] + o[3]) / 2, dx = (o[2] - o[0]) / 2 + w / 2 + g, dy = (o[3] - o[1]) / 2 + h / 2 + g;
      return [[cx + dx, o[1] + h / 2], [cx - dx, o[1] + h / 2], [cx + dx, cy], [cx - dx, cy], [cx, cy - dy], [cx, cy + dy], [cx + dx, cy - dy], [cx - dx, cy - dy], [cx + dx, cy + dy], [cx - dx, cy + dy]];
    }
    /* pečeť a jmenovka bojovaného území: nikdy na hradu ani na kroužku */
    function placeFocus() {
      if (!foc || !C[foc.id]) {
        SW.setAttribute('visibility', 'hidden'); SW.removeAttribute('data-kind'); SW.removeAttribute('data-at'); TG.setAttribute('visibility', 'hidden');
        FO.setAttribute('class', 'dob-fo'); FO0.setAttribute('class', 'dob-fo0'); return;
      }
      var k = foc.id, x = C[k][0], y = C[k][1], obst = FIXED.slice(), own0 = null, o, b;
      for (o = 1; o <= 2; o++) { b = csBox(o); if (b) { obst.push(b); if (base[o] === k) own0 = b; } }
      IDS.forEach(function (i) { if (CALL[i] && base[1] !== i && base[2] !== i) { var m = [C[i][0] - MR - 2, C[i][1] - MR - 2, C[i][0] + MR + 2, C[i][1] + MR + 2]; obst.push(m); if (i === k) own0 = m; } });
      var D = 2 * SR + 6, sp = own0 ? place(D, D, ring(own0, D, D, 3), obst) : (place(D, D, [[x, y]].concat(ring([x - 1, y - 1, x + 1, y + 1], D, D, 30)), obst));
      SW.setAttribute('visibility', 'visible'); SW.setAttribute('data-kind', foc.kind || 'attack'); SW.setAttribute('data-at', k);
      SW.setAttribute('transform', 'translate(' + Math.round(sp[0]) + ' ' + Math.round(sp[1]) + ')');
      /* jmenovka: pod pečetí, jinak nad ní nebo vedle */
      var nm = NAME[k] || k, tw = Math.round(nm.length * TFS * 0.6 + 22), th = TFS + 14, sb = [sp[0] - D / 2, sp[1] - D / 2, sp[0] + D / 2, sp[1] + D / 2];
      obst.push(sb);
      var un = own0 ? [Math.min(sb[0], own0[0]), Math.min(sb[1], own0[1]), Math.max(sb[2], own0[2]), Math.max(sb[3], own0[3])] : sb;
      var c1 = ring(un, tw, th, 4), c2 = ring(sb, tw, th, 4);
      var tp = place(tw, th, [c1[5], c1[4], c2[5], c2[4], c1[2], c1[3], c2[2], c2[3], c1[8], c1[9], c1[6], c1[7]], obst);
      TGT.textContent = nm; TGR.setAttribute('x', -tw / 2); TGR.setAttribute('y', -th / 2); TGR.setAttribute('width', tw); TGR.setAttribute('height', th);
      TG.setAttribute('visibility', 'visible'); TG.setAttribute('data-at', k); TG.setAttribute('transform', 'translate(' + Math.round(tp[0]) + ' ' + Math.round(tp[1]) + ')');
      FO.setAttribute('d', P[k]); FO0.setAttribute('d', P[k]); FO.setAttribute('class', 'dob-fo on'); FO0.setAttribute('class', 'dob-fo0 on');
    }

    var api = {
      /* celý stav najednou; opakované volání nic nerozbije */
      set: function (s) {
        s = s || {};
        var o = s.owner || {}, b = s.base || {}, t = s.towers || {};
        IDS.forEach(function (k) { own[k] = ownerNo(o[k]); if (!busy[k]) paint(k); });
        base[1] = b[1] || b['1'] || null; base[2] = b[2] || b['2'] || null;
        [1, 2].forEach(function (n) { var v = t[n]; towers[n] = (v === undefined || v === null) ? 3 : Math.max(0, Math.min(3, +v)); });
        drawCastles();
      },
      /* území, na která lze ťuknout; [] výběr zruší */
      pickable: function (list, who) {
        pick = {}; pickWho = ownerNo(who); (list || []).forEach(function (k) { if (R[k]) pick[k] = 1; });
        var any = false;
        IDS.forEach(function (k) {
          var on = !!pick[k]; any = any || on;
          R[k].pk.setAttribute('class', 'dob-pk' + (on ? ' on' : '')); R[k].pk0.setAttribute('class', 'dob-pk0' + (on ? ' on' : ''));
          R[k].g.classList.toggle('pick', on); if (R[k].lb) R[k].lb.classList.toggle('pick', on);
        });
        svg.setAttribute('data-pick', any ? (pickWho || 1) : 0);
      },
      /* území, o které se bojuje: zlatý obrys, pečeť se zkříženými meči a jmenovka */
      focus: function (k, kind) {
        if (foc && R[foc.id]) R[foc.id].g.classList.remove('fx');
        foc = (k && R[k] && kind !== null) ? { id: k, kind: kind || 'attack' } : null;
        if (foc) R[k].g.classList.add('fx');
        placeFocus();
      },
      /* převzetí území: zabliká novou barvou, pak se usadí s malým poskočením; vrací délku v ms */
      capture: function (k, o, delay) {
        var r = R[k]; if (!r) return 0;
        o = ownerNo(o); own[k] = o;
        if (calm()) { paint(k); return 0; }
        var d = delay || 0, tok = busy[k] = {};
        later(function () {
          if (busy[k] !== tok) return;
          r.ov.style.fill = FILL[o];
          r.g.classList.remove('pop'); r.g.classList.remove('cap');
          void r.g.getBoundingClientRect(); r.g.classList.add('cap');
        }, d);
        later(function () {
          if (busy[k] !== tok) return;
          delete busy[k]; paint(k);
          r.g.classList.remove('cap'); r.ov.style.fill = '';
          LR.appendChild(r.g); r.g.classList.add('pop');
          later(function () { r.g.classList.remove('pop'); }, T.pop + 40);
        }, d + T.blink);
        return d + T.blink + T.pop;
      },
      /* pád věže: hráči „owner" zbývá „left" věží */
      tower: function (o, left) {
        o = ownerNo(o); if (!CS[o]) return 0;
        left = Math.max(0, Math.min(3, +left)); var was = towers[o]; towers[o] = left;
        if (calm() || left >= was || !base[o]) { drawCastles(); return 0; }
        var c = CS[o];
        TW_ORDER.forEach(function (ti, rank) {
          if (rank < left || rank >= was) return;
          var e = c.tw[ti]; e.setAttribute('data-fall', 1); e.setAttribute('class', 'tw fall');
          later(function () { e.removeAttribute('data-fall'); drawCastles(); }, T.tower);
        });
        c.g.classList.remove('hit'); void c.g.getBoundingClientRect(); c.g.classList.add('hit');
        later(function () { c.g.classList.remove('hit'); }, T.tower);
        c.g.setAttribute('data-left', left);
        return T.tower;
      },
      /* pád hradu: všechna území poraženého se ve vlně od jeho hradu přebarví */
      conquer: function (from, to) {
        from = ownerNo(from); to = ownerNo(to);
        var b = base[from], o = b && C[b] ? C[b] : [def.w / 2, def.h / 2], list = IDS.filter(function (k) { return own[k] === from; });
        list.sort(function (a, c) { return Math.hypot(C[a][0] - o[0], C[a][1] - o[1]) - Math.hypot(C[c][0] - o[0], C[c][1] - o[1]); });
        var end = 0, c = CS[from];
        if (!calm() && b) {
          towers[from] = 0; c.g.classList.add('down');
          later(function () { base[from] = null; c.g.classList.remove('down'); drawCastles(); }, T.fall);
          end = T.fall;
        } else { towers[from] = 0; base[from] = null; drawCastles(); }
        list.forEach(function (k, i) { end = Math.max(end, api.capture(k, to, 120 + i * T.wave)); });
        return end;
      },
      destroy: function () {
        dead = true; timers.forEach(clearTimeout); timers = [];
        svg.removeEventListener('click', onClick);
        if (svg.parentNode) svg.parentNode.removeChild(svg);
      },
      el: svg, def: def
    };
    function onClick(e) {
      var t = e.target, k = null;
      while (t && t !== svg) { if (t.getAttribute && t.getAttribute('data-id')) { k = t.getAttribute('data-id'); break; } t = t.parentNode; }
      if (k && pick[k] && typeof opts.onPick === 'function') opts.onPick(k);
    }
    svg.addEventListener('click', onClick);
    host.appendChild(svg);
    api.set({});
    return api;
  }

  /* znak do karty čekárny: malá mapa rozdělená mezi oba hráče */
  Z.emblem = function () {
    var o = { KVK: 1, PLK: 1, ULK: 1, JHC: 1, STC: 1, PHA: 1, LBK: 0, HKK: 0, VYS: 0, PAK: 2, JHM: 2, OLK: 2, ZLK: 2, MSK: 2 }, s = '';
    IDS.forEach(function (k) { s += '<path d="' + P[k] + '" fill="' + FILL[o[k]] + '" fill-rule="evenodd" stroke="' + INK + '" stroke-width="6" stroke-linejoin="round"/>'; });
    return '<svg class="dob-emb" viewBox="-14 -14 1028 ' + (569 + 44) + '" aria-hidden="true"><path d="' + IDS.map(function (k) { return P[k]; }).join('') + '" transform="translate(0 14)" fill="#000" fill-opacity=".3" stroke="#000" stroke-opacity=".3" stroke-width="10"/>' + s + '</svg>';
  };

  /* IDS/NAME/SHORT patří české mapě (kvůli starším voláním); ostatní mapy přes defs[id] */
  Z.map = { create: create, IDS: IDS, NAME: NAME, SHORT: SHORT, T: T, defs: DEFS };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — mapa Evropy: 20 území (malé státy sloučené do bloků), výřez pevninské Evropy, Rusko a sever Skandinávie oříznuté okrajem mapy.
   Tvary: Natural Earth (admin-0, 1:50m), volné dílo (public domain, naturalearthdata.com) — Lambertovo azimutální zobrazení, bloky slité, zjednodušeno, celá čísla.
   Malá území mají zvětšený terč (call); čárkované spoje (links) jsou sousedství přes moře. Pravidla (sousednost) jsou ve 12_maps_eu.js. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var DEFS = Z.mapDefs = Z.mapDefs || {};
  DEFS.eu = {
    id: 'eu', w: 1000, h: 855, vb: [-16, -16, 1032, 901],
    ids: ['PYR', 'FRA', 'BRI', 'BNL', 'GER', 'ALP', 'ITA', 'CZS', 'POL', 'SKA', 'FIN', 'DAN', 'BAL', 'BLR', 'UKR', 'HUN', 'ROM', 'ZBK', 'BGR', 'RUS'],
    name: { PYR: 'Pyrenejský poloostrov', FRA: 'Francie', BRI: 'Britské ostrovy', BNL: 'Benelux', GER: 'Německo', ALP: 'Alpy', ITA: 'Itálie', CZS: 'Česko a Slovensko', POL: 'Polsko', SKA: 'Skandinávie', FIN: 'Finsko', DAN: 'Dánsko', BAL: 'Pobaltí', BLR: 'Bělorusko', UKR: 'Ukrajina', HUN: 'Maďarsko', ROM: 'Rumunsko', ZBK: 'Západní Balkán', BGR: 'Bulharsko a Řecko', RUS: 'Rusko' },
    short: { PYR: 'ES', FRA: 'FR', BRI: 'GB', BNL: 'BNL', GER: 'DE', ALP: 'ALP', ITA: 'IT', CZS: 'ČS', POL: 'PL', SKA: 'SKAND', FIN: 'FI', DAN: 'DK', BAL: 'BALT', BLR: 'BY', UKR: 'UA', HUN: 'HU', ROM: 'RO', ZBK: 'BALK', BGR: 'BG', RUS: 'RU' },
    P: {
    PYR: 'M325 734l7 2-6 10-4 2-7-4-2-5-6-2 10-6 9-2zM74 610l-1-5 5-4 1-11-4 0 3-5-5-8 3-5 7-3 7 2 7-1 1-4 13-2 8 8 33 10 23 11 21 2 10 7 5-1 10 6 12 0 8 7-3 4 15 7 3 5 6 1 5 5 15 3 2-5 14 7 1 4 0 4 6-1 6 6 4-1 8 3 9-2 5 2-1 14-6 5-17 6-6 5-24 3-8 5 3 4-7 2-19 19-8 10 1 14 8 10-15 7-8 8-7 16-12-2-13 7-5 8-7 5-9-4-5 1-11-3-5 0-9-4-13-1-8 4-13-1-6 8-7 1-9-7-2-14-3-1 0-10-7-10-12-3-12 2-16-9-10 0 7-10 3-9 0-7 3-6 1-8-8-2 1-7 7-2 3-6-7 7-7-2 7-17 7-5 11-14 0-2 12-23 2-25z',
    FRA: 'M477 659l1 19-5 13-5 10-8-7 2-3-6-7 2-5-2-8 4-6 9-5 4 2 2-10zM448 512l-5 4-7-2-2 5-22 25 0 8 8-7 7 1-1 7 5 8-5 6 6 10-2 5-9 2 1 6 6 7-5 6 2 7 15 7-5 10-7 2-16 13-8 2-16-6-6-7-10 0-12-8-19 10-5 8-1 9 2 6-5-2-9 2-8-3-4 1-6-6-6-3-1-4-14-7-2 5-15-3-5-5-6-1-3-5-15-7 3-4-8-7 8-3 6-13 9-33 5-11 5 8-1-7-5-6 3-1 1-17-12-9-3-10 2-6-3-5 5-3-7-1 0-6-7-3-6-7-14-8-8-1-6-8 8-3-6-7 1-5 14-2 7 2 10-2 4 3 4 8 6-2 21 5-3-6 2-11-2-16 11 3 1 9 18 6 12-2-5-3 2-5 9-3 13-2 7-7 3-14 7-7 12-1 0 7 4 5 6-1 2 8 6 3 0 4 10 4-2 8 10 0 4-3-1 10 8 5 3 5 6 0 11 4 6 9 14 2 3 3 10 3-6 10-6 14-3 14z',
    BRI: 'M269 361l-13 4-5-2-8-10-9-4-6 1-4-9 4-2 14-3 10-8 0-12-11 1 13-10 18-1 7-9-1-5 5-7-6 0-4-12 6-14-10 3-10-2-4-3-3 4-2-6 13-17-2-7 3-10-7 3 2-6-4 2-2 7-6 10-4 0 9-19 7-13 5-6-9 5-6-8 14-12-3-6 5-4-2-4 4-5 7 2-2-7 2-5 6 1 1-8 5 2 26 3-4 9-15 7 1 5-6 6 12-1 5 2 16 3 3 7-12 17-8 8-11 2 9 4-14 6 5 4 7-1 7 6 6 14 1 22 9 10 7 14-2 2 3 14-7-4 6 8 2 10-7 6 4 4 6-4 9 2 9 8 1 9-6 11-6 6-10 1 1 6-6 0 1 4 14 4-1 5-10 6-15 2-7-3-11 0-11-7-3 4-10-1-1 3-9-2-8-5-8 1-5 8-5 2-6-7-13 1-9 5-5-7 4 0 19-12 2-6 8-4 6 0 13 4 17-13zM217 238l14-1 5 3 4 13-4 3 5 2-4 12-9 4-3-2-3 2 0 13-3 20-7 10-6 5 2 3-23-2-3 3-24 5-9-1-10-2 7-5-11 0 12-5-9 0-5-5 10-5-7-2 6-3 6 3-1-5 7-3 15 1-3-3-4 2-7-2-7 0 9-4 7-8 7-1-9-4-3-6-5-2 1-4 7 0-2-4 7-3-6-1 3-7-1-5 12 3 13 6-1-4 11-6-10-4 8-4 5-7 12 2 6-3 4 5z',
    BNL: 'M417 450l-6 0-3-5-8-5 1-10-4 3-10 0 2-8-10-4 0-4-6-3-2-8-6 1-4-5 0-7 17-6 9 6 7-4-7-2-7-5 14 0-3-6 11-14 6-14 13-8 4-4 10-3 14 0 6 5-1 9-4 11-5-1-1 5 5 3-6 8 0 6-16 3 4 8-2 11-5 4 1 7 4 5 2 9-6 5 0 5 6 6-3 10z',
    GER: 'M486 517l-6-5-7 0-5-4-4 5-16-1-2-3 3-14 6-14 6-10-10-3-3-3-14-2-6-9 3-10-6-6 0-5 6-5-2-9-4-5-1-7 5-4 2-11-4-8 16-3 0-6 6-8-5-3 1-5 5 1 4-11 1-9-2-3 5-8 12 0 4 8 5-2 3-10 12 1-7-5 1-7-5-5 6-2-4-13 11 4 7 0 5 4-3 6 5 0 10 6 5-2-3 11 9 2 7-5 6-1 8-9 8 2 7 8 5 0 3 9 7 4 3 13-5 12 9 11-1 6 3 7-3 8 3 9 5 8-3 12-10-5 1 4-16 6-1 2-20 8-3 5 4 9-2 5 4 8 6 4 10 12 8 5-3 8-4-2-2 5-12 7-1 3 6 11-2 7-5-6-10-1-1 2-9 1-9 5-6 0-2-4-9-1-3 7-11-8z',
    ALP: 'M504 538l-1 9-7-2 1 11-4-4-9 2-5-6-1 6-5 7-2 6-9-13-2-6-6 5 1 3-8 6-5-2-11 1-5-8 1-7-7-1-8 7 0-8 22-25 2-5 7 2 5-4 16 1 4-5 5 4 7 0 6 5 5-1 11 8 3-7 9 1 2 4 6 0 9-5 9-1 1-2 10 1 5 6 2-7-6-11 1-3 12-7 2-5 4 2 3-8 4 5 13 0 5-5 0-6 7 0 15 6 8-2 9 3 1 3-2 5 7 13-2 9-13 1 5 2-4 7 1 11-8 5-2 6-20 2-10 6-17-3-27-6-5-7 1-4-9 2-13 1-3 5z',
    ITA: 'M431 561l11-1 5 2 8-6-1-3 6-5 2 6 9 13 2-6 5-7 1-6 5 6 9-2 4 4-1-11 7 2 1-9 11 3 3-5 13-1 9-2-1 4 5 7 27 6-7 8 6 2-4 4 2 7 7 6-4 1-2-6-8 0-4 4-16 6-1 6 6 8-6 8 3 15 6 7 19 13 5 11 4 15 4 6 16 13 7 4 17-1 5 5-5 5 2 5 25 10 9 7 11 5 9 8 4 8-3 8-6-3-5-10-10-1-6-4-6 1-9 18 2 7 12 7 2 11-10 4-4 5 0 9-6 5-6 10-7 0-3-7 5-4 3-12 5-2-4-17-8-19-10-3-8-5 1-4-5-8-10 2 3-4-8-3-9-12-11-2-3 1-11-7-12-14-6-4-4-7-7-4-13-16-4-1 1-5-4-12-2-10-4-5-6-3-9-7-12-4-4 2-11 12-14 4 5-10-15-7-2-7 5-6-6-7-1-6 9-2 2-5-6-10zM615 799l-8 13-3 10 5 13-5 10-15-3-8-10-6 1-24-15-5 0-6-7 3-7 4-4 4 4 6-4 5 0 8 6 19-2 8-4 7 1 9-4zM477 716l4 10-4 9 1 5-3 22-4 6-10-3-4 9-6 0-5-9 0-9 4-10-3-3 3-11-6-11 1-8 8 3 6-3 10-8 8 8z',
    CZS: 'M672 457l6 3 5-7 7 7 0 5 6 0 2-4 9-3 7 1 2-3 11-1 8 5 10 3-5 21-7 3-7-6-8 2-11 1-3 7-8 6-6-3-3 4-11 2-3 9-20 1-12-6-7-13 2-5-1-3-9-3-8 2-15-6-7 0 0 6-5 5-13 0-4-5-8-5-10-12-6-4-4-8 2-5-4-9 3-5 20-8 1-2 16-6-1-4 10 5 3-5 7 6 13 6 8 1-4 5 9 9 6-4-2-6 10 5 6-2-2 5 5 5 3-2 11 4z',
    POL: 'M757 387l2 7 10 12-1 14-5 1-11 16-6 12 5 15-6-1-10-3-8-5-11 1-2 3-7-1-9 3-2 4-6 0 0-5-7-7-5 7-6-3-6-11-11-4-3 2-5-5 2-5-6 2-10-5 2 6-6 4-9-9 4-5-8-1-13-6-7-6-3 5 3-12-5-8-3-9 3-8-3-7 1-6-9-11 5-12-3-13 6 2-1-5-6-2 9-4 26-9 6-8 12-6 18-4 7 12 6 2 10-4 19 0 37-3 4 0 9 5 1 6 8 20 4 13 0 5-7 4-4 9 8 4z',
    SKA: 'M659 206l-4 4 2 9-12 16 2-5-3-6 0-9 6-8zM576 0l96 0 3 7-5 7-3 9-10 9-2 5-5 0-4 7-6 2-1 9-8 2 2 7-6 5-2-2 2 11-2 9 2 5-5 4 3 26 7 4 4-1 13 14 4 10-11 10 4 1-2 9-13 8-7 6-12 1 9 2-2 4 2 7-3 12 2 9-2 8 1 5-3 11-5 15-22 3-8 9 2 10-3 3-6 0-8 2-8-2 2-10-8-17 5 1-2-5 4-5-8-9-10-25-1-8-3-4-3-11 0-18 3 1-9-5-3-12-7 17-9 2-19 18-6 4-11 3-7-1-1-4-6 0-2-4-10-9-2-7 2-8 7 5-2-6 1-7 8-7-17 10-3-2 4-12 7 0 7-4-7-2 8-11 6-4-1 7 5-10-10 4-12 14-6 4 3-12 4-2-3-5 2-7-3-5 1-10 14 0 16 2 7-2-12-2-20 1-4-5 1-5 5-1-5-8 0-5 8 1 7 4 2-2-13-5 1-6 11-6 2 2 5-7 18 2-1-2 7-3-18 1 4-8 8-3 8 1 6 8-6-10 7-4-2-7 6-3 6 3 5-2 4 7 10-1 0-5 9-5 0-7-6 3 0 5-8 5-6 2-3-9 13-18 14-10z',
    FIN: 'M793 0l-4 7 8 6 12 6 7 8-1 10-14 35-4 9-10 14-6 13-8 1-22 11-18 11-13 4-7 6 3-7-6-5-5 6 0-10-5 0-13-5-2-11 1-19-6-11 1-7-5-12 1-5 5-8-2-5 10-4 2-11 8-8 10-19z',
    DAN: 'M553 271l-6 9 3 6-6 2-1 12-3 1-3-13-6-1-5-15 6-1 3-6 3 1 2 7 1-8 6-5 6 2zM503 298l-7 0-11-4 0-16-8-6 3-11-1-5 1-14 9 4 7-8 2 3 1-10-4 0-4 8-5 2-3-6 6-7 11-1 5-2 7-10 9-4-1 5 1 9-5 8 0 11 9 3 0 7-9 2-3 11-11 10 1 7-4 7 4 2zM520 275l3 9-1 5-6 2-8-3-1-11z',
    BAL: 'M792 198l8 5 1 14 2-1 7 9 3 12-4 2-3 10-9 0-7 7 0 10 5 1-2 5-5 0-6 8-3 18-12 13-22 4-1-6-9-5-4 0-37 3-19 0 6-9 0-5 9-4 11 1 0-10-5-24-2-22 4-7 0-9 4-8 13-6 11 11 3 7 6 2 5-1 6-11-4-16 1-15-6 4-6-2-4-6-3-10 0-9 8-4 4-6 16-4 0-3 17-1 6 2 14-1 1-3-4 24 4 15 7 11-4 2zM712 177l11 3-7 9-9 3-5-3-1-7z',
    BLR: 'M902 342l-13 5-4 8-1 7 2 10-8-5-15 6-5-6-6 4-11 0-17 3-3-4-13 1-10-2-12 1-17 5-6 10-5-1-1 3-3-17-8-4 4-9 7-4 0-5-4-13-8-20 22-4 12-13 3-18 6-8 5 0 2-5-5-1 0-10 7-7 9 0 3-10 4-2 7 0 5 3 4-3 6 1 3 8 6-7 9 0 9 4 1 9 4 6-1 9 7 3 8 12 7 2 2 8 12 0 7 9-7 10-9-1-5 2-1 5 6 5 4 14z',
    UKR: 'M829 476l-6 3-2 6-13 5-11 8-7-6-8 2-15 0-6-3-5 5-3-4-13-8 5-21 6 1-5-15 6-12 11-16 5-1 1-14-10-12-2-7 1-3 5 1 6-10 17-5 12-1 10 2 13-1 3 4 17-3 11 0 6-4 5 6 15-6 8 5-2-10 1-7 4-8 13-5 9-3 3-7 7 0 4-4 10-3 17 13-4 5 5 12 10-1 6-2 5 3 7 14 6 4 3-4 10 2 0 137-3-3-15 0 0 4-9 0-14 6-15-4 3-4-9-1 16-2 4-5-9 3-13 1-14 7-3 14-4 8-12 9 5 12-3-3-8 1-8 7-7-1-6-4-5-15 0-14-6-15-5-4-13-13-10-14z',
    HUN: 'M740 484l13 8 3 4-3 5-8 3-5 7-3 12-8 17-1 6-4 5-16 6-15 0-7 5-6 2-9 6-14 0-10-6-13-12-4-2-6-11-4 0 8-5-1-11 4-7-5-2 13-1 2-9 12 6 20-1 3-9 11-2 3-4 6 3 8-6 3-7 11-1 8-2 7 6z',
    ROM: 'M876 553l6 4 7 1 8-7 8-1 3 3 0 13-11 4-1-5-4 21 1 16-12 0-4-4-10 1-8-3-18 8-7 8-7 4-23 0-4 2-22-1-7 2 2-7-8-4-5-6 4-5-5-3-8 6-17-8 3-8-16-9-1-8-12-10 16-6 4-5 1-6 8-17 3-12 5-7 8-3 3-5 5-5 6 3 15 0 8-2 7 6 11-8 13-5 2-6 6-3 8 2 10 14 13 13 5 4 6 15 0 14z',
    ZBK: 'M765 608l-5 7 0 9 4 7 11 7-5 10-6 2 3 12-4 4 12 8 5 8-1 12-9 7-12 2-8 8-13 2 2 7-5 5-3 10-7 5 2 4-4 6-5-1-4-10-9-4-4-12 2-10-1-14 2-11-6-3-10-10-9-5-2-4-19-10-16-13-11-4-9 1-1-5-10-7-8-10 7-1-13-13-1-11-10-8-8 16-8-9-1-12 3-2 4-1-7-6-2-7 4-4-6-2 7-8 17 3 10-6 20-2 2-6 4 0 6 11 4 2 13 12 10 6 14 0 9-6 6-2 7-5 15 0 12 10 1 8 16 9-3 8 17 8 8-6 5 3-4 5z',
    BGR: 'M799 763l1 3 10 4 6 0 5 13 7 1 0 5-8-3-5-8-6 1-14-11-9-1 10-6zM854 672l6 2 2 6-6 6 2 8-4 7-6-2-18-2-7 5-9 0-6 7-8 0 4 9-3 5 6 4 1 5-8-7-6-1 1 9-3-7-10-4 0-6-6 4 0 13 9 12 10 9-11 2 4 6-8 6 16 5 11 7 7 2 4 16-2 2-10-9-13 5 5 8 7 4-7 4-10-6 0 6 7 10 1 15-6-7-4 0-5 9 0-6-8-9-3 2-1 8-8-10 2-7-4-7-11-8 6-11 6 0 3-5 18 5 9 3 5-7-5 0-13-6-2 3-9-1-11 4-9-1-9-15 7 0 1-4-8 1-12-8-8-11 5 1 4-6-2-4 7-5 3-10 5-5-2-7 13-2 8-8 12-2 9-7 1-12-5-8-12-8 4-4-3-12 6-2 5-10-11-7-4-7 0-9 5-7 8 4-2 7 7-2 22 1 4-2 23 0 7-4 7-8 18-8 8 3 10-1 4 4 12 0 0 11-7 2-4 7 2 13-8 10 6 2 7 8-9 6-6-4-15 6z',
    RUS: 'M1000 371l-10-2-3 4-6-4-7-14-5-3-6 2-10 1-5-12 4-5-17-13-10 3-4 4-7 0-3 7-9 3-5-6-4-14-6-5 1-5 5-2 9 1 7-10-7-9-12 0-2-8-7-2-8-12-7-3 1-9-4-6-1-9-9-4-9 0-6 7-3-8-6-1-4 3-5-3-7 0-3-12-7-9-2 1-1-14-8-5 1-8 4-2-7-11-4-15 4-24-1-7 5 0 2-5 6-1 2-5 15 0 0-3-8-5-9 2-8-4-4-8-9 6 6-13 10-14 4-9 14-35 1-10-7-8-12-6-8-6 4-7 207 0zM982 509l0-4 15 0 3 3 0 49-10-2 1-12-2-5-9-1-6-3-9 1 10-14 9-8z'
  },
    C: { PYR: [152, 693], FRA: [343, 509], BRI: [292, 331], BNL: [403, 410], GER: [505, 390], ALP: [552, 526], ITA: [505, 606], CZS: [592, 442], POL: [679, 375], SKA: [558, 99], FIN: [745, 57], DAN: [498, 259], BAL: [744, 264], BLR: [832, 315], UKR: [923, 433], HUN: [701, 526], ROM: [807, 557], ZBK: [690, 617], BGR: [812, 662], RUS: [904, 159] },
    I: { PYR: 99, FRA: 77, BRI: 32, BNL: 20, GER: 61, ALP: 22, ITA: 27, CZS: 26, POL: 66, SKA: 64, FIN: 56, DAN: 16, BAL: 41, BLR: 55, UKR: 71, HUN: 29, ROM: 58, ZBK: 50, BGR: 40, RUS: 94 },
    call: { BNL: {'hit': 46}, DAN: {'hit': 46}, BRI: {'hit': 46}, ALP: {'hit': 46}, ITA: {'hit': 46}, CZS: {'hit': 46}, HUN: {'hit': 46}, BGR: {'hit': 46} },
    links: [[303, 402, 297, 443], [352, 362, 398, 380], [520, 236, 546, 222], [733, 131, 736, 148], [632, 92, 684, 92], [330, 660, 440, 725]],
    land: 'M1000 795l-4-1-3 0-7 1-8 1-1 2 1 8 0 3 0 4-1 1-1 1-3 0-1-1-3 3-7 4-2 0-9-1-3-1-3-2-1-3-2-2 0-2-1-1-2 0-1 1-2 0-2 0-7-2-4 1-2 4-2 2-2 0 0-1 1-2-6 1-4 3-3 0-2-1 0-1 2 0 2-2 7-2 2-1 1-2 3-3 1-1-3 0-11 3-8 1 0 1-2 0 0-3 1-1 1 0 4-2-1-3-3-1 0-1-3 0-1-1-1-3-2-3-2-1 0-1 3-2 0-4-1-3-2 0-5-1-2 0-2-2-3-1-1 1-1 0-1 0-3-1-2 0-1-1 0-3 2 0 0-3-2-3 0-2 2-1 1 0 2 2 1 2 0 2 2 2 0 1 1-3 1 1 3 0 5-2 1-2-4 1-2-1-2-2-1-2-1-2 0-1 3-1 2-4-1-1-2 0-1 0-1-1-1-1 1-1 0-2-4-4-1-1 1-1 2-3 2-3-1-1-2 0-7 2-3 2-6 1 0-1 0-2 1-3-2-6 1-4 3-1 2-6 5-7 7-1 2-2 4-1 0 1 1 1 4 2 5-2 2-1 1-1-3-2 0-1 3-1 2 0 1 1-1 1 0 2 8-2 7-1 3-1 6-1 1-1-2-1-2 0-1-1-2 0 3-4 3-1 9-4 8-2 0-1-1 0-10 1-3-1-4-2-1 0-1-2 0-2 1-3 0-1 4-1 14-1 9-3 11 1 10-3 2-2 1-6 12-11 4-5 5-4 8-4 1-1zM890 657l0 4 2 3 5 5 3 2 15 4 2 0 0 3 0 2-1 2-3 2-12-1-3 0-1 1-4 3-4 0-5 2-1 4-3 6-6 4-4 3-6 8-3 5-1 1-1 1 0-2 1-2-1-2 0-2 2-2 2-2 5-4 2-3-5 1-5 1-3 1-3 0-1-2-1-1 1 0 1-1 1-2 1-2 2-3 0-1 0-1-1-1 0-1 0-1-1-3 5-4 1-1 0-1-1-3-1-3-2-1-1 0-1-1-2 0 0-1 0-1 1-1 3-1 0-1 0-2 1-1 0-1 2 0 3-1 1-1 2-1 1-1 4-1 1-1 1 0 2 1 3 2 1 1 1-1 2-1 1 0 2 0 0-1 1-1zM437 855l1 0 1-6 0-1-1-1-2-2 0-1 4-3 2-3 2-1 2-1 0-2 0-1 6-2 6-4 2-1 13-4 2 1 2 1-1 1-1 1 1 3 2-2 0-2 2 0 3 1 2 1 0 5 3 5-1 3 3 2 2-2 2-3 5-1 4-4 3 0 0 3 1 3-1 1-3 3-4 7-4 2-3 3 0 1zM176 850l1 2 1 2 1 1-124 0 5-4 14-16 16-24 1-3 5 1 3 0 2 0 4-2 3 2-2 1-1 3 1 5 3 5 5 7 5 3 7 3 8 0 5 1 3 0 2 2 4 1 5 0 4-1 3-2 0 1 0 2 0 1 1 3 0 2 3 0 2 1 5 1zM446 833l0 1 0 2-2 1-2 1-2 3-4 3 0 1 2 2 1 1 0 1-1 6-1 0-258 0-1-1-1-2-1-2 5 1 3 1 6-2 5-2 4-1 4-4 3-2 5-1 13-4 2 1 3 2 4 0 2-2 4-4 4-2 5-2 7-2 5-2 7-1 18 1 9 1 6 1 7-3 3-1 13 1 7-2 23 3 3 1 3 2 4 5 2 1 4 0 7-3 9-1 4-2 2-3 4-1 2 3 9 3 5 0 2-1 0-4 5 2 4 2 4 4 3 1 6-1z',
    rose: [78, 96, 44], cs: 0.85
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — mapa Středočeského kraje po okresech: 12 okresů, Praha uprostřed jako nehratelné město.
   Tvary jsou skutečné hranice okresů: ČÚZK, INSPIRE Územní správní jednotky (CC BY 4.0), převzato ze siwekm/czech-geojson (CC BY 4.0) —
   zjednodušeno a zaokrouhleno, sdílené hranice zůstaly společné. Pravidla (sousednost) jsou ve 12_maps_sc.js. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var DEFS = Z.mapDefs = Z.mapDefs || {};
  DEFS.sc = {
    id: 'sc', w: 1000, h: 811, vb: [-16, -16, 1032, 857],
    ids: ['BEN', 'BER', 'KLA', 'KOL', 'KHO', 'MEL', 'MBO', 'NYM', 'PHV', 'PHZ', 'PRI', 'RAK'],
    name: { BEN: 'Benešov', BER: 'Beroun', KLA: 'Kladno', KOL: 'Kolín', KHO: 'Kutná Hora', MEL: 'Mělník', MBO: 'Mladá Boleslav', NYM: 'Nymburk', PHV: 'Praha-východ', PHZ: 'Praha-západ', PRI: 'Příbram', RAK: 'Rakovník' },
    short: { BEN: 'BENEŠOV', BER: 'BEROUN', KLA: 'KLADNO', KOL: 'KOLÍN', KHO: 'K. HORA', MEL: 'MĚLNÍK', MBO: 'ML. BOLESLAV', NYM: 'NYMBURK', PHV: 'VÝCHOD', PHZ: 'ZÁPAD', PRI: 'PŘÍBRAM', RAK: 'RAKOVNÍK' },
    P: {
    BEN: 'M475 605l-1 13 5 2 3 6-8 1-3 3 4 8-2 4 8 4 5-4-1 8 8 5 4-1 3 4-1 7 7 2 0-8 8 0 5-4 3 14 9 16-6 0 3 8-11 5 0 4 7 8-1 5 7 5-6 1-1 5 15 3 4 1 0 5 6 2 4 18 3 7 3 0 2 6 1 9-3 3 1 5-9 11 5 3 12-3 12 3 2 9 4 2 4-8 0-4 4-7 3 1 10-8 1-4 7 3 13-8-6-7-1-14 5-1-3-5 1-7 8 1-1-7 9-3 2-4 6 8 11 3 5-1 3 8 11 11 5-9 10 1-2 6 5 2 2 11 7 11 9 1 5-4 0-6 6 1-4-7 1-10 9 3 16-4-5-7-6-3 3-6 13-3 1 5 8 3 7-4 8 6 12-2 10-8 17 6 5-1 2 7 6 2-1-6 4-5-1-5 9-7 5 5 10 1 4-6 5-2 4-5-2-5 3-3-7-9-1-8-8-1-4 2-6-7-5 4-2-6-1-15-5 0-7-4 0-3-13-1-15-6-2-7-8-3-4-9-10-2 0-7-6 1 4-6-10 2 1-6-6-3 0-3-5 1 3-4 1-8-5-2-3 3-3-5-10 6-6-8 2-6-5-3 7-5-12-3 4-7-1-8-7 0-4-3 4-3 0-9 2-3-7-3 6-3-4-5 2-5-6-3-6 2 1 3-6 2-7 6-4-2 0-5-11-2-5 1-6-4-6 1-7 6-1 6-11 0-5-8-10 0-4 5-8 1-4-3 3-8-3-3 5-1-6-9-13-2-2 2 7 10-1 5-8 8-5-6-8-3-1 6-4-2 1 5-5-5-4 1-6-4 0 6-6-2-5 3-6-1-3-3-5 4-3 4 3 11-9 2-9 3-6-2-2-9-5 6-6-3-10 2-1 5 5-3 6 5-3 7 4 4-5 4 0 6-6-2-4 10 6 9-3 3-7 0z',
    BER: 'M342 416l-4-3 2-2-8-3-3 3-7-3-16 6-6-3-5 1-6 10-10 4-3 12 3 3-6 3-6 0-6-10-6 1-2 8 6 2-5 5-1 5-7 5-4 6 4-1-6 9 3 5-10 2-9-1 1-3-7-4-8 3-6-1-2-3-6 4-5-1-3 5 1 7 9 3-1 6-4 6 11 0-6 3 0 13 3 4 1 16 3 7-12 0 1 10-4 8 2 5-5 5 2 5 3 1-2 12-6 2 1 9 4 6-3 9-6 2 0 5 8-5 7 4 3 6-1 4 9 30 4 0 9-7 1-9 2-6 5 7 7-2 2-3-5-4 0-7 2-4 12-4 4-4-1-10-4-2 4-16 5-4 11-2 7-10 5 5 4-1 6 14 3-1-1 8 7-4 1 3 8 3-2 3 6 4 7-10 4 1-3-7-4-1 11-10 6 3-2-5 2-7 8-6 5-8 2 2 3-8 6-4 0-4 6 0 6 4 4-7 10-11 4-3-3-5 2-4-1-6 4-7 7-1-4-6 4-3 2 6 3-1 7-8-2-4 2-5-9-3 3-4-5-2 6-4-4-8 6 2-4-6-10-2-3-3 4-4-2-9-12 1-3 7-7-4 5-4 1-6-7 2-5-8-6 2 1-6z',
    KLA: 'M392 345l-4-1-2-7 5-9 6 1 2-11 6-4 5 0 1-13 13-4-3-2-4-1-3-7-11 1-7-5-8-1-1-7 7-3 0-11 8 1 7-2-2-5 5 1 12-24-2-11-6 0 0-7-2-3-2 4-13-4-4-4-12-5-2 4-9-3 3-3-8-1 0 8-17 1-13 0 0-2-20 0-4-4-6 0-8-4-2 4-6-6-10 5-2 4-5 2 0 8 4 3 0 11-10 1-9-3 3 10-6 3-2 6-6 1-7 5 1-3-17 4-6 8 0 11 4 3 12-5 0 2-11 4 3 2 8-3 1 4 2 10 6 1 1 7 7-3-1 3 8 12 2-1 3 11-6-4 0 7-7 4 0 8 2 0 2 10 5 1-3 3 0 6-6 2-5 4-2-3-6 0-7-6-6 2-1 3 4 6-4 2-2 6 7 11 7 5 3 7 11 5 2 14 10 2 6-1 0 4 6 2 5 7 10-4 6-10 5-1 6 3 16-6 7 3 3-3 8 3 6-3 11-2-5-6 2-6 6 0 2 0 0-14 5 2 12-8 2-8-1-4 7-5 1-7z',
    KOL: 'M938 436l-10-5-9-12 7-4 7 2 5-2-13-6 3-4 15-2 0-8-4-5 5-5 0-4-8-1 7-9 6 6 4-2 0-9 6-7-11-4-10-8 0 4-6-2-4-5-5 1-10-2-11-1-12-7-4 4-6 1 2 7-7 2 8 9-1 6-5 2 0 5-6-2 0 3-7 0 0 6-13-7-14-1 2 5-7-1 1 4-8 3-1-4-13 2-5-4-2 14-4 0-3-7-15-3 2-7-5-1-4 4-4 0 0-8-5-3-4 4-10-3 0 10-3 4-18-6 1 6-4 0 0 6-11-2-2-5 3-6 7-4-4-7-5 3-4-2-6 3 2 2-6 2 2 5-8 0-10 5-12-5-2-2-13-3-1-3-6-1-1 2-10 3-4 7-11 4-2 5 1 4 5-1-3 9 7 0-3 4 4 9-2 13 2 5 3 3 0 8 4 2 9-3 8 2 0 3 5-1 7-6 11 1 1-5-3-3 1-4 8 2-1 14 7 2 4 11 12 1 2 5 7-5 1 6-3 3 0 15-4 13-3-9-9 3-5 8 8 15 6-1 0-4 7 4 1 8 3 3-2 5 7 5 2-5 8 1 0-4 6 0 1 7 4 7 7 0 1-11 5-4-2-3 3-5-2-7 6-4 3 5 6 4 7 1 4-7 7 0 5 3 0-9 5-2-2-6 8-6 0-4 12 2 3-7 4 1 5 2 1 5 8-4 12-3 2-10 8-1 3 6 5-1-2-5 5-8 2-7 4-2 8 3 6-3-1-5 9-2-5-8 2-4 4 2 4-7 7-1 12 7 7 6z',
    KHO: 'M881 449l-4 2-2 7-5 8 2 5-5 1-3-6-8 1-2 10-12 3-8 4-1-5-5-2-4-1-3 7-12-2 0 4-8 6 2 6-5 2 0 9-5-3-7 0-4 7-7-1-6-4-3-5-6 4 2 7-3 5 2 3-5 4-1 11-7 0-4-7-1-7-6 0 0 4-8-1-2 5-7-5 2-5-3-3-1-8-4 5-5 0 1 5-5 8 6 3-2 5 4 5-6 3 7 3-2 3 0 9-4 3 4 3 7 0 1 8-4 7 12 3-7 5 5 3-2 6 6 8 10-6 3 5 3-3 5 2-1 8-3 4 5-1 0 3 6 3-1 6 10-2-4 6 6-1 0 7 10 2 4 9 8 3 2 7 15 6 13 1 0 3 7 4 5 0 2-11 5 0 6-9 5-2-1-9 6-3-3-7 8-4 5-4 3 1-3 5 9 1 7-3 1-5 6-2 8 1 9-7 6 5 6-8 3 3 2-9 5-9 3 0 9 5 8 1 5-5-3-12-4 0-2-9 15-12 12 1 0-5 9-1 1-6 3-2-3-6 5-9-3-10 6-1 3-10 4-3 4-8-9-10 8-8-3-9-8-4-4 2-19-15 6-5 1-5-4-4-4 7-2-4 3-3-3-3-4 4-10-4 3-3-5-1-6-4-2 3-4 1-7-6-12-7-7 1-4 7-4-2-2 4 5 8-9 2 1 5-6 3z',
    MEL: 'M451 299l1-5 5-1 4-5 7 2 0-14-2 0-3-9 10-7 6 13 3 1 6-8 14 0-1 9 4 1 6-3-2 7 9 6 5-2 4 6 10-1 9 2 0 3 9 6 5-6 8-5 2-9-6-5 5-5 10-15-3-9 8 2-2-3 10-8-6-1-5-6 7-4-7-7-1-4 9-12 11 2 5-5 4 2 6 1 4-5 5 0 4-11-2-3-11-4-8-9 3-7 5 3 5-10-6-4 0-3-7-10-10-5-2-4 5 0 2-5-3-3 5-6-3-3 5-4 11 4-11-13-7-5-12 1-1 4-9-5 0 3-9 3-2 2-7-2-2 2-6-12 2-5 0-9-5 0-1 4-8 1 2 5-10 0-2-6-8-3-5 13-8-10-6-2 2 7-9 2 8 16-1 4 1 14-5 0-7-3 1 5-4 0-8-5 1 10-7 7 6 2-3 5-10-4-8-7-9 5 3 2 1 6 5 5-4 0-3 4 6 9 1 12-5-1 2 14-2 5-11-1-2-2-8-1 0 3-7-2-6 5-10-4-11 19 13 4 2-4 2 3 0 7 6 0 2 11-12 24-5-1 2 5-7 2-8-1 0 11-7 3 1 7 8 1 7 5 11-1 3 7 4 1 6 3 10-4z',
    MBO: 'M641 301l2-5 5-2-4-5 1-11 3-5 13-2 4-2-3-2 5-2-3-7 4 3 2-5 10 2 4-1 5 7 10-4 12 9 8 2 2-2 3 2 5-2 12 3-2-5 3-16 7-4-2-7 5-5-5-3 8-1 2-3 6 1 2-3 6 1-1-6 5-2-1-5 6-1-3-8 5-4 11 1 3 3 6-7 5 2 2-4-4-12-7-8 7-9 6 2 6-1-3-6 0-6 8-3 4-14-6-3 2-5-3-6-7 0 1-19 4-2-8-3 4-3-1-4-7-6-2-6 13-5-1-11-11-4-9-1-1-14-13-9-1-3-12 4-1-9-10-7-5-12-5 3-10-2-2 6-5 0-6-3 5-1-3-5-4 2-5-3 1-7-11 0 4 8-6 0-2 4 4 9-7 7-9-1-4 4-9 2 1 5 5 4-15 15-12-8-24-5-1 7 5 13-4 10-11-3-4 15-14 5 2 9 11 13-11-4-5 4 3 3-5 6 3 3-2 5-5 0 2 4 10 5 7 10 0 3 6 4-5 10-5-3-3 7 8 9 11 4 2 3-4 11-5 0-4 5-6-1-4-2-5 5-11-2-9 12 1 4 7 7-7 4 5 6 6 1 6 0 12 4-4 3 11-1 4 6-2 2 9 4 3 17-24 26 6 2-3 2 4 11 10 3 7-5z',
    NYM: 'M913 343l4-1 8-8-9-3 5-3 2-5 3 1 5-8 1-7 3-3 0-7-2-8-10-6 2-4-1-11 5-6-3-4 0-17-10-5-1-5-16 4-2 5-4 3-4-4-19-5-8 3-2 3-14-8 0-12 5-4-8-5-3-5-6 3 4-8-9-3-1-2-6 5-12-5-1-2-2 4-5-2-6 7-3-3-11-1-5 4 3 8-6 1 1 5-5 2 1 6-6-1-2 3-6-1-2 3-8 1 5 3-5 5 2 7-7 4-3 16 2 5-12-3-5 2-3-2-2 2-8-2-12-9-10 4-5-7-4 1-10-2-2 5-4-3 3 7-5 2 3 2-4 2-13 2-3 5-1 11 4 5-5 2-2 5 6 10-3 5 9 3 2 13 4 2-1 5 4-2 3 4-1 7 5 5 0 4-16-4-4 3 5 5-2 4 6 1 1 3 13 3 2 2 12 5 10-5 8 0-2-5 6-2-2-2 6-3 4 2 5-3 4 7-7 4-3 6 2 5 11 2 0-6 4 0-1-6 18 6 3-4 0-10 10 3 4-4 5 3 0 8 4 0 4-4 5 1-2 7 15 3 3 7 4 0 2-14 5 4 13-2 1 4 8-3-1-4 7 1-2-5 14 1 13 7 0-6 7 0 0-3 6 2 0-5 5-2 1-6-8-9 7-2-2-7 6-1 4-4 12 7z',
    PHV: 'M667 532l5-1 11 2 0 5 4 2 7-6 6-2-1-3 6-2 5-8-1-5 5 0 4-5-7-4 0 4-6 1-8-15 5-8 9-3 3 9 4-13 0-15 3-3-1-6-7 5-2-5-12-1-4-11-7-2 1-14-8-2-1 4 3 3-1 5-11-1-7 6-5 1 0-3-8-2-9 3-4-2 0-8-3-3-2-5 2-13-4-9 3-4-7 0 3-9-5 1-1-4 2-5 11-4 4-7 10-3 1-2 2-4-5-5 4-3 16 4 0-4-5-5 1-7-3-4-4 2 1-5-4-2-2-13-9-3 3-5-6-10-10 10-7 5-10-3-4-11 3-2-6-2 24-26-3-17-9-4 2-2-4-6-11 1 4-3-12-4-6 0-10 8 2 3-8-2 3 9-10 15-5 5 6 5-2 9-8 5-5 6-9-6 0-3-9-2-10 1-4-6-5 2-9-6 2-7-6 3-4-1 1-9-14 0-6 8-3-1-6-13-10 7 3 9 2 0 0 14-7-2-4 5-5 1-1 5 8 10-3 7-7 3-3 4 4 4 7-3 11 0 3 7-3 14 12-5 2-5 11 0 6-2 1-7 6-2 13 1 1-2 11-2 1 11 8-3 4 3 1 8 17-3-5 6 1 5 5 7 4 2 11-2 1 4 11 1-1 9 4 6 12 1-1 3 7 4 2 3-4 11-4 0-24 11 2 11 5-6 6 8-5 1 0 5 5 8-4 11-4-3-5 2 4 5-4 3-17-5 0-6-4 2-6-3 0-4-6 7 0 4 5 7-10 4 4 2 0 12-3 10-7 2 0 4-6 7 5 5-4 8-5 1 3 6-1 5 5 4 5 0-1 6-3 2 3 3 6 1 5-3 6 2 0-6 6 4 4-1 5 5-1-5 4 2 1-6 8 3 5 6 8-8 1-5-7-10 2-2 13 2 6 9-5 1 3 3-3 8 4 3 8-1 4-5 10 0 5 8 11 0 1-6 7-6 6-1z',
    PHZ: 'M535 533l3-2 1-6-5 0-5-4 1-5-3-6 5-1 4-8-5-5 6-7 0-4 7-2 3-10 0-12-4-2 10-4-5-7 0-4-7-4-1 3-7-2-7 3 4 5-10 6-1-4-11 4 2 5-10 3-2 7-8-2-2 3-10 5-8-6-3 13 0 8-3-5-7 2-3-3-3 2-11 0-6-8 5-6 4 0 1-5-9 2 6-7-2-9-8 3-2-4-9-5 3-7 5 3 2-12-9-1-5-2-7-7-1-8 1-4-11-3 5-5 0-5 15-1-2-6-5 0-1-4-6 0 0-6-5-6-12 0 26-11 2 2 6-4 2-6 7 1 2 10 3-1 16 0-3-6 1-12 2-4 11 0 6 2 3-14-3-7-11 0-7 3-4-4 3-4 7-3 3-7-8-10-14-5-10 4-6-3 3 2-13 4-1 13-5 0-6 4-2 11-6-1-5 9 2 7 4 1-4 5-1 7-7 5 1 4-2 8-12 8-5-2 0 14-2 0-6 0-2 6 5 6-11 2-6 3-2 2 4 3 11 10-1 6 6-2 5 8 7-2-1 6-5 4 7 4 3-7 12-1 2 9-4 4 3 3 10 2 4 6-6-2 4 8-6 4 5 2-3 4 9 3-2 5 2 4-7 8-3 1-2-6-4 3 4 6-7 1-4 7 1 6-2 4 3 5-4 3 6 4 1 5-5 5-17 11 3 4 4 8 4 2 13-4 4-4 5 3 13-5 6 2 4 5 1 8 8-1 10 7 11-2 1 3 8 1-8 13 2 6 7 3 0-3 15 2 0-6 7 0 3-3-6-9 4-10 6 2 0-6 5-4-4-4 3-7-6-5-5 3 1-5 10-2 6 3 5-6 2 9 6 2 9-3 9-2-3-11 3-4z',
    PRI: 'M397 566l-5-3-4 4-13 4-4-2-4-8-3-4 17-11 5-5-1-5-6-4-10 11-4 7-6-4-6 0 0 4-6 4-3 8-2-2-5 8-8 6-2 7 2 5-6-3-11 10 4 1 3 7-4-1-7 10-6-4 2-3-8-3-1-3-7 4 1-8-3 1-6-14-4 1-5-5-7 10-11 2-5 4-4 16 4 2 1 10-4 4-12 4-2 4 0 7 5 4-2 3-7 2-5-7-2 6-1 9-9 7-4 0 1 7-6 4-1 3-8-5-9 8 3 4-8 5-6 11 0 5 4 7-6 0-4 4 1 4-5 3 5 2-3 7 2 11-6 6 2 8-2 10 3 1-1 7 2-1 8 5-1 6 5 1-3 16 8 4 3-8 8 2 8-7 4 6 1 5 9-2 4-9 9 3 1 6 8 0-1 3 9 5 9-2-1-5 7-4 2 3 11 2 5-12 4 6 2-3-2-6 5 1 3-7-2-8 7 2 5-6 12-5 3 5-1 18 10 3 7-1-1-4 5 4 7 1-2-7 14 5 7-3 16-2 4 4 0-5 8-9-1-6 7-3-1 4 13-7 13 6 0 9 12 0 2 5 6 1-3 3 0 6 7-4 1 2 7-2 3 4 2-6 4-5 5-1 6 1 2-3-4-6 7-1 6 9 7-4 1 5 5 2 1 4 9-3 0-6 10 4 6-3 3 7 8-2 7 4 5 1 11-5 3-5 3-3-1-9-2-6-3 0-3-7-4-18-6-2 0-5-4-1-15-3 1-5 6-1-7-5 1-5-7-8 0-4 11-5-3-8 6 0-9-16-3-14-5 4-8 0 0 8-7-2 1-7-3-4-4 1-8-5 1-8-5 4-8-4 2-4-4-8 3-3 8-1-3-6-5-2 1-13-15-2 0 3-7-3-2-6 8-13-8-1-1-3-11 2-10-7-8 1-1-8-4-5-6-2z',
    RAK: 'M279 426l-5-7-6-2 0-4-6 1-10-2-2-14-11-5-3-7-7-5-7-11 2-6 4-2-4-6 1-3 6-2 7 6 6 0 2 3 5-4 6-2 0-6 3-3-5-1-2-10-2 0 0-8 7-4 0-7 6 4-3-11-2 1-8-12 1-3-7 3-1-7-6-1-2-10-1-4-8 3-3-2 11-4 0-2-12 5-4-3-12 3-6-15-4-2-8 3-1 3-14 17-4-6-3 4-1 8-14-1-13 3-7-4-3 3-1-12-8 9-3 6-4 1-3 6-6-1 2 5-11 6-6 5-9 2-4-5-11 2 0 4-10 5 2 3-5 4-8 0 1 17-3 0 3 11-7 2-3-5-2 3 2 11-5 1 1 5-8-1-3-3-6 1 0 4-8 6-1 10 4-1 2 5 4 1 1 10-8-1-1 9-4 3-2 10 12-2 0 5 5 0 5-10 16 2 3 5 6-5 10-1 1 5 4 2-11 0-3 6 7 1 2 5 7-1 10 6-1 2 7 7 19 2 10-3 6-5 11 4 2 11 5 4 4-1 4 6 0 6 11-4 7 3 4-2 3 6-2 6 1 7 6-3 12 6 9 6 4-6 1-6-9-3-1-7 3-5 5 1 6-4 2 3 6 1 8-3 7 4-1 3 9 1 10-2-3-5 6-9-4 1 4-6 7-5 1-5 5-5-6-2 2-8 6-1 6 10 6 0 6-3-3-3z'
  },
    C: { BEN: [615, 636], BER: [306, 501], KLA: [321, 280], KOL: [774, 437], KHO: [873, 547], MEL: [522, 189], MBO: [712, 139], NYM: [809, 301], PHV: [644, 486], PHZ: [446, 531], PRI: [379, 673], RAK: [142, 372] },
    I: { BEN: 96, BER: 65, KLA: 66, KOL: 55, KHO: 72, MEL: 64, MBO: 92, NYM: 74, PHV: 44, PHZ: 42, PRI: 94, RAK: 79 },
    call: {}, links: [], land: '',
    mark: { d: 'M468 345l-6-2-11 0-2 4-1 12 3 6-16 0-3 1-2-10-7-1-2 6-6 4-2-2-26 11 12 0 5 6 0 6 6 0 1 4 5 0 2 6-15 1 0 5-5 5 11 3-1 4 1 8 7 7 5 2 9 1-2 12-5-3-3 7 9 5 2 4 8-3 2 9-6 7 9-2-1 5-4 0-5 6 6 8 11 0 3-2 3 3 7-2 3 5 0-8 3-13 8 6 10-5 2-3 8 2 2-7 10-3-2-5 11-4 1 4 10-6-4-5 7-3 7 2 1-3 7 4 6-7 0 4 6 3 4-2 0 6 17 5 4-3-4-5 5-2 4 3 4-11-5-8 0-5 5-1-6-8-5 6-2-11 24-11 4 0 4-11-2-3-7-4 1-3-12-1-4-6 1-9-11-1-1-4-11 2-4-2-5-7-1-5 5-6-17 3-1-8-4-3-8 3-1-11-11 2-1 2-13-1-6 2-1 7-6 2-11 0-2 5z', at: [501, 401] },
    cs: 1
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — obrazovka hry: lišta se skóre, mapa, časomíra, otázky, živé spojení. Stav = view.state, vše ostatní se z něj dopočítá.
   Struktura a třídy jsou popsané v CLASSES.md (styly dodává 30_css.js). */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var C = Z.core, T = C.T;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  /* otázky, které už hráč viděl: v telefonu (localStorage) + na serveru přes uložené pozice her (tuk_save) */
  Z.seen = {
    get: function (role) { try { var a = JSON.parse(ls('tuk:dob:seen:' + role) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    put: function (role, a) { ls('tuk:dob:seen:' + role, JSON.stringify(a.slice(-240))); },
    add: function (role, id, api) {
      var a = Z.seen.get(role); if (a.indexOf(id) >= 0) return; a.push(id); Z.seen.put(role, a);
      clearTimeout(Z.seen._t); Z.seen._t = setTimeout(function () { try { api.store.set('seen', { ids: Z.seen.get(role) }).catch(function () {}); } catch (e) {} }, 2500);
    },
    pull: function (role, api) {
      try { return api.store.get('seen').then(function (v) { if (!v || !Array.isArray(v.ids)) return; var a = Z.seen.get(role), has = {}; a.forEach(function (i) { has[i] = 1; }); v.ids.forEach(function (i) { if (!has[i]) a.unshift(i); }); Z.seen.put(role, a); }, function () {}); } catch (e) { return Promise.resolve(); }
    }
  };
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function anim(e, kf, o) { try { return e.animate(kf, o); } catch (x) { return null; } }
  /* čísla: od deseti tisíc s mezerami po tisících (letopočty zůstanou vcelku) */
  function fmt(n) { var t = String(n); return Math.abs(n) >= 10000 ? t.replace(/\B(?=(\d{3})+(?!\d))/g, '\u00a0') : t; }

  Z.mount = function (stage, api, view) {
    var ui = api.ui, el = ui.el, me = view.me, ot = view.other, names = view.names, v = view, dead = false;
    var fem = function (r) { return r === 'teri'; }, a_ = function (r) { return fem(r) ? 'a' : ''; };
    var gen = { teri: 'Teri', miki: 'Mikiho' }, dat = { teri: 'Teri', miki: 'Mikimu' };
    var now = function () { return api.now(); };
    if (Z.addCss) Z.addCss();
    Z.bank.load().then(function () { if (!dead) paint(); }); Z.seen.pull(me, api);

    /* ---------- DOM ---------- */
    function panel(r, right) {
      var dot = r === me ? null : el('span', 'dot'), sc = el('span', { class: 'sc', 'data-score': r, text: '0' }), nm = el('span', { class: 'nm', text: names[r] });
      var tw = el('span', 'tw', [el('i'), el('i'), el('i')]);
      var p = el('div', { class: 'dob-pl' + (right ? ' r' : ''), 'data-pl': r }, right ? [tw, sc, nm, dot] : [nm, sc, tw, dot]);
      return { el: p, dot: dot, sc: sc, tw: tw, n: -1, t: -1 };
    }
    var P = { teri: panel('teri', false), miki: panel('miki', true) };
    var turnEl = el('div', 'dob-turn'), turnS = el('div', 'dob-turn-s'), mid = el('div', 'dob-mid', [turnEl, turnS]);
    var sb = el('div', 'dob-sb', [P.teri.el, mid, P.miki.el]);
    var banTx = el('span', 'tx'), ban = el('div', { class: 'dob-ban', 'data-ban': '' }, [banTx]);
    var bd = el('div', 'dob-bd'), map = Z.map.create(bd, { onPick: tapRegion, map: (view.state && view.state.map) || 'cz' });
    var barI = el('i'), tm = el('div', 'dob-tb off', [barI]);
    var body = el('div', 'dob-body'), act = el('div', { class: 'dob-row dob-act', style: 'display:none' });
    var input = el('input', { class: 'dob-in', type: 'text', inputmode: 'numeric', pattern: '[0-9 ]*', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'send', maxlength: '15', placeholder: 'Tvůj tip', 'aria-label': 'Tvůj tip (číslo)' });
    var unitEl = el('span', 'dob-unit');
    var sendB = el('button', { class: 'dob-btn', 'data-act': 'tip', text: 'Tipnout', onclick: function () { submitTip(false); } });
    var inRow = el('div', { class: 'dob-row dob-inrow', style: 'display:none' }, [input, unitEl, sendB]);
    var dock = el('div', 'dob-dock', [tm, body, inRow, act]);
    var off = el('div', { class: 'dob-off', style: 'display:none' }, [el('span')]);
    var root = el('div', { class: 'dob', 'data-dob': view.id, 'data-me': me }, [sb, ban, bd, off, dock]);
    stage.appendChild(root);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submitTip(false); } });
    var tyAt = 0;
    input.addEventListener('input', function () {
      var c = input.value.replace(/[^0-9 ]/g, ''); if (c !== input.value) input.value = c;       /* jen číslice a mezery */
      if (Date.now() - tyAt > 700) { tyAt = Date.now(); rt.send('ty', {}); }
    });

    /* ---------- živé spojení ---------- */
    var peerTy = 0, lastMode = '';
    var rt = Z.rt(api, view.id, me, {
      msg: function (m) { if (m.e === 'st' && m.g) api.apply(m.g); else if (m.e === 'ty') { peerTy = Date.now(); paint(); } },
      change: function () { if (!dead) paint(); }
    });
    function ctx() {
      return { me: me, now: now(), names: names, abcd: Z.bank.abcd, tip: Z.bank.tip, poolA: Z.bank.poolA, poolT: Z.bank.poolT,
        select: function (seen, seed) { return C.select(Z.bank.poolA(), Z.bank.poolT(), seen, seed); } };
    }
    function pushState() { var g = api.game(); if (g && !g._pending) rt.send('st', { g: g }); }
    function doAct(a, quiet) {
      return api.commit(function (d) { return C.act(d, a, ctx()); }, { quiet: !!quiet }).then(function (r) { if (r && !dead) pushState(); return r; }, function () { return null; });
    }
    var busy = false;
    function userAct(a) { if (busy) return Promise.resolve(null); busy = true; return doAct(a).then(function (r) { busy = false; if (!dead) paint(); return r; }, function () { busy = false; return null; }); }
    function hbAt() { var h = v.state.hb || {}; return h[ot] || 0; }
    function peerHere() { return rt.peerOn() || (hbAt() && now() - hbAt() < 26000); }
    function peerAway() { if (peerHere()) return 0; var a = Date.now() - rt.peerGone(); if (hbAt()) a = Math.min(a, now() - hbAt()); return Math.max(0, a); }

    /* ---------- časomíra: jedna smyčka, počítá jen ze serverových časů ve stavu ---------- */
    var tmr = null, raf = 0, lastSec = null, lastUrg = false;
    function setTimer(t0, t1, mineUrg) {
      if (!t1) { tmr = null; tm.classList.add('off'); tm.classList.remove('urg'); root.removeAttribute('data-left'); lastSec = null; lastUrg = false; return; }
      var same = tmr && tmr.t0 === t0 && tmr.t1 === t1; tmr = { t0: t0, t1: t1, mine: mineUrg };
      tm.classList.remove('off');
      if (!same) { lastSec = null; lastUrg = false; tm.classList.remove('urg'); }
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function frame() {
      raf = 0; if (dead || !tmr) return;
      var n = now(), left = Math.max(0, tmr.t1 - Math.max(n, tmr.t0)), frac = left / (tmr.t1 - tmr.t0), sec = Math.ceil(left / 1000);
      barI.style.transform = 'scaleX(' + frac.toFixed(4) + ')';
      if (sec !== lastSec) {
        var running = n >= tmr.t0 && left > 0, u = (running && sec <= 5) || left <= 0;
        root.setAttribute('data-left', String(sec)); tm.setAttribute('aria-label', 'Zbývá ' + sec + ' s');
        if (u !== lastUrg) { lastUrg = u; tm.classList.toggle('urg', u); }
        if (running && u && lastSec !== null && tmr.mine) api.haptic(sec <= 3 ? 22 : 12);
        lastSec = sec;
      }
      if (left > 0 || n < tmr.t0) raf = requestAnimationFrame(frame);
    }

    /* ---------- drobné stavební kameny ---------- */
    var bodyKey = null;
    function setBody(key, build) {
      if (key === bodyKey) return false; bodyKey = key; body.textContent = ''; act.textContent = '';
      var r = build() || {}; (r.body || []).forEach(function (n) { if (n) body.appendChild(n); }); (r.act || []).forEach(function (n) { if (n) act.appendChild(n); });
      act.style.display = (r.act && r.act.length) ? 'flex' : 'none'; dock.setAttribute('data-dock', key.split('|')[0]);
      return true;
    }
    function btn(cls, text, fn, attrs) { var a = { class: 'dob-btn ' + cls, text: text, onclick: fn }; if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; }); return el('button', a); }
    var ov = null, ovKey = null;
    function overlay(key, build) {
      if (key === ovKey) return; ovKey = key; if (ov) { ov.remove(); ov = null; }
      if (!key) return; ov = build(); root.appendChild(ov);
    }
    var cd = null, cdTxt = null;
    function countdown(txt, label) {
      if (txt === null) { if (cd) { cd.remove(); cd = null; cdTxt = null; } return; }
      if (!cd) { cd = el('div', 'dob-cd', [el('div', 'n'), el('div', 'l')]); root.appendChild(cd); }
      cd.lastChild.textContent = label || '';
      if (txt !== cdTxt) {
        cdTxt = txt; var n = cd.firstChild; n.textContent = txt; n.classList.toggle('w', txt.length > 2); cd.setAttribute('data-cd', txt);
        if (!reduced()) anim(n, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
        api.haptic(txt.length > 2 ? 30 : 10);
      }
    }
    function presLine() { var on = peerHere(); return el('div', { class: 'dob-pres', 'data-pres': on ? 'on' : 'off' }, [el('span', 'dot' + (on ? ' on' : '')), names[ot] + (on ? ' je tady' : ' tu teď není')]); }
    function card(kids) {
      var em = null; if (Z.emblem) { var e = el('div'); e.innerHTML = Z.emblem(); em = e.firstChild; }
      return el('div', 'dob-ov', [el('div', 'dob-card', (em ? [em] : []).concat(kids))]);
    }
    function row(kids) { return el('div', 'dob-row', kids); }
    function M() { return C.mapOf(v.state); }
    function rn(r) { var m = M(); return m.names[r] + (m.id !== 'cz' || r === 'PHA' || r === 'VYS' ? '' : ' kraj'); }

    /* ---------- akce hráče ---------- */
    var sel = null, sentTip = null, myOpt = {}, firstDone = false, E = null;
    function myTurnKind() {      /* která akce na mapě je teď moje: 'base' | 'pick' | 'atk' | null */
      if (!E || v.done) return null; var p = E.p, n = now();
      if (p.k === 'base' && p.who === me && n >= p.t0) return 'base';
      if (p.k === 'pick' && C.pickWho(p) === me) return 'pick';
      if (p.k === 'atk' && p.who === me) return 'atk';
      return null;
    }
    function legal(kind) { return kind === 'base' ? C.baseLegal(E, me) : (kind === 'pick' ? C.pickLegal(E, me) : (kind === 'atk' ? C.atkLegal(E, me) : [])); }
    function tapRegion(id) {
      var kind = myTurnKind(); if (!kind || legal(kind).indexOf(id) < 0) return;
      if (sel === id) { confirmSel(); return; }
      sel = id; api.haptic(8); paint();
    }
    function confirmSel() {
      var kind = myTurnKind(); if (!kind || !sel || busy) return;
      var r = sel; api.haptic(14);
      userAct({ t: kind, r: r }).then(function () { sel = null; paint(); });
    }
    function submitTip(auto) {
      if (!E || E.p.k !== 'tip' || E.p.ans[me]) return;
      var x = C.parseTip(input.value), id = E.p.q.id;
      if (x === null) { if (!auto) anim(input, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 }); return; }
      if (sentTip && sentTip.id === id) return; sentTip = { id: id, x: x };
      try { input.blur(); } catch (e) {}
      doAct({ t: 'tip', id: id, x: x, grace: auto ? 500 : 0 }, auto).then(function (r) { if (!r && sentTip && sentTip.id === id && !(v.state.p.ans && v.state.p.ans[me])) sentTip = null; input.value = ''; if (!dead) paint(); });
      paint();
    }
    function chooseOpt(i) {
      if (!E || E.p.k !== 'abcd' || E.p.ans[me]) return; var id = E.p.q.id;
      if (myOpt[id] !== undefined) return; myOpt[id] = i; api.haptic(12); paint();
      doAct({ t: 'abcd', id: id, i: i }).then(function (r) { if (!r && !(v.state.p.ans && v.state.p.ans[me])) { delete myOpt[id]; if (!dead) paint(); } });
    }

    /* ---------- mapa: stav + animace změn ---------- */
    var shown = null, pickKey = '', focKey = '', safeT = 0;
    function mapState(s) { return { owner: s.own, base: s.base, towers: s.tw }; }
    function syncMap(s) {
      var cur = JSON.stringify(mapState(s)); if (shown && shown.key === cur) return;
      var prev = shown; shown = { key: cur, own: C.clone(s.own), base: C.clone(s.base), tw: C.clone(s.tw) };
      if (!prev || !firstDone) { map.set(mapState(s)); return; }
      var ch = M().ids.filter(function (r) { return prev.own[r] !== s.own[r]; }), baseCh = prev.base[1] !== s.base[1] || prev.base[2] !== s.base[2], animated = false;
      [1, 2].forEach(function (o) {
        if (s.tw[o] < prev.tw[o]) { map.tower(o, s.tw[o]); animated = true; if (s.tw[o] === 0) { map.conquer(o, o === 1 ? 2 : 1); ch = []; } }
      });
      if (baseCh) { map.set(mapState(s)); return; }
      if (ch.length && ch.length <= 2) { ch.forEach(function (r) { map.capture(r, s.own[r]); }); animated = true; }
      else if (ch.length) { map.set(mapState(s)); return; }
      /* pojistka: po doběhnutí animací srovnat mapu s uloženým stavem */
      if (animated) { clearTimeout(safeT); safeT = setTimeout(function () { if (!dead && E) map.set(mapState(E)); }, 3600); }
    }

    /* ---------- vykreslení ---------- */
    var lastK = '', cheered = false;
    function paint() {
      if (dead) return;
      var s = v.state, n = now(); E = C.eff(C.clone(s), n, T.GRACE, ctx());
      var p = E.p, k = p.k, actor = C.actor(E), sc = C.score(E), battleTip = (k === 'tip' || k === 'tipres') && p.ctx === 'battle';
      var inBattle = k === 'atk' || k === 'abcd' || k === 'abres' || k === 'skip' || battleTip;
      if (k === 'base' && n < p.t0) actor = null;
      /* lišta */
      ['teri', 'miki'].forEach(function (r) {
        var pp = P[r], o = C.ROLE[r];
        if (sc[r] !== pp.n) { if (pp.n >= 0 && firstDone && !reduced()) anim(pp.sc, [{ transform: 'scale(1)' }, { transform: 'scale(1.35)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.3,1)' }); pp.n = sc[r]; pp.sc.textContent = String(sc[r]); }
        if (E.tw[o] !== pp.t) { pp.t = E.tw[o]; for (var i = 0; i < 3; i++) pp.tw.children[i].className = i < E.tw[o] ? '' : 'x'; pp.tw.setAttribute('aria-label', 'věže: ' + E.tw[o]); }
        pp.tw.style.visibility = E.base[o] ? '' : 'hidden';
        var on = actor === 'both' || actor === r;
        pp.el.classList.toggle('on', !!actor && on); pp.el.classList.toggle('off', !!actor && !on);
        var here = r === me ? true : peerHere(); if (pp.dot) { pp.dot.className = 'dot' + (here ? ' on' : ''); pp.dot.setAttribute('aria-label', here ? 'je tady' : 'není tady'); }
        pp.el.setAttribute('data-here', here ? '1' : '0');
      });
      var tT = '', tS = '';
      if (k === 'base') tT = 'Základny';
      else if (k === 'pick' || ((k === 'tip' || k === 'tipres') && !battleTip)) tT = 'Rozdělování ' + Math.min(C.rounds(E), E.sr + 1) + '/' + C.rounds(E);
      else if (inBattle) { tT = 'Útok ' + Math.min(C.TURNS, E.turn + 1) + '/' + C.TURNS; tS = 'útočí ' + names[C.attacker(E)]; }
      else if (k === 'end' || k === 'done') tT = 'Konec';
      if (turnEl.textContent !== tT) turnEl.textContent = tT; if (turnS.textContent !== tS) turnS.textContent = tS;
      /* mapa */
      syncMap(E);
      var kind = myTurnKind(), lg = legal(kind);
      if (sel && lg.indexOf(sel) < 0) sel = null;
      var pk = kind ? lg.join(',') : ''; if (pk !== pickKey) { pickKey = pk; map.pickable(kind ? lg : [], C.ROLE[me]); }
      var fId = null, fKind = null;
      if (k === 'abcd' || k === 'abres' || battleTip) { fId = p.r; fKind = p.att === me ? 'attack' : 'defend'; }
      else if (kind === 'atk' && sel) { fId = sel; fKind = 'attack'; }
      var fk = fId ? fId + fKind : ''; if (fk !== focKey) { focKey = fk; map.focus(fId, fKind); }
      if (p.q && p.q.id) Z.seen.add(me, p.q.id, api);
      /* fáze */
      var banT = '', cdN = null, cdL = '', ovK = null, ovB = null, wantIn = false;
      if (k === 'invite' || k === 'ready' || k === 'declined') {
        setTimer(0, 0); setBody('idle', function () { return {}; });
        var here = peerHere();
        ovK = k + '|' + (here ? 1 : 0);
        ovB = function () {
          var stake = api.stake ? el('div', 'dob-sm', 'Hraje se o: ' + api.stake) : null, first = el('div', 'dob-sm', 'Začíná ' + names[s.first]);
          if (k === 'invite' && s.by === me) return card([el('h3', null, 'Čekám na ' + gen[ot]), first, stake, presLine(), row([cancelBtn('Zrušit výzvu')])]);
          if (k === 'invite') return card([el('h3', null, names[ot] + ' tě vyzývá'), first, stake, presLine(),
            row([btn('f', 'Přijmout', accept, { 'data-act': 'accept' }), btn('gh', 'Teď ne', function () { userAct({ t: 'decline' }); }, { 'data-act': 'decline' })])]);
          if (k === 'ready') return card([el('h3', null, here ? 'Začínáme' : 'Čekám na ' + gen[ot]), presLine()]);
          return card([el('h3', null, s.by === me ? names[ot] + ' teď nemůže' : 'Výzvu jsi odmítl' + a_(me)), row([s.by === me ? cancelBtn('Zrušit hru') : btn('gh f', 'Zpět do her', api.close)])]);
        };
      } else if (k === 'base' || k === 'pick' || k === 'atk') {
        var who = k === 'pick' ? C.pickWho(p) : p.who, mine = who === me, t0 = p.t0, dur = k === 'base' ? T.BASE : (k === 'pick' ? T.PICK : T.ATK);
        if (k === 'base' && n < t0) {
          var left = t0 - n; setTimer(0, 0);
          cdN = left <= 320 ? 'Start' : String(Math.min(3, Math.max(1, Math.ceil((left - 320) / 1160)))); cdL = mine ? 'Základnu vybíráš první ty' : 'Základnu vybírá první ' + names[who];
          setBody('cd', function () { return {}; });
        } else {
          setTimer(t0, t0 + dur, mine);
          var head, sub, goT = '';
          if (k === 'base') { head = mine ? 'Vyber si základnu' : names[who] + ' vybírá základnu'; sub = mine ? 'Ťukni na kraj. Základna má tři věže a je za 1000 bodů.' : 'Základny nesmí sousedit.'; goT = 'Základna: '; banT = mine ? 'Vyber si základnu' : names[who] + ' vybírá základnu'; }
          else if (k === 'pick') { var rest = p.ord.slice(p.i).filter(function (x) { return x === who; }).length; head = mine ? 'Vyber si území' : names[who] + ' vybírá území'; sub = mine ? 'Zbývá ti vybrat: ' + rest : ''; goT = 'Zabrat: '; banT = head; }
          else { head = mine ? 'Kam zaútočíš?' : names[who] + ' vybírá, kam zaútočí'; sub = mine ? 'Ťukni na soupeřův kraj vedle svého území.' : ''; goT = 'Zaútočit: '; banT = mine ? 'Útočíš' : 'Útočí ' + names[who]; }
          setBody(k + '|' + who + '|' + (k === 'pick' ? E.sr + '.' + p.i : E.turn) + '|' + (mine ? sel || '' : ''), function () {
            return { body: [el('div', 'dob-big', head), sub ? el('div', 'dob-sm', sub) : null], act: mine && sel ? [btn('f', goT + M().names[sel], confirmSel, { 'data-act': 'go', 'data-r': sel })] : [] };
          });
        }
      } else if (k === 'skip') {
        setTimer(0, 0); banT = 'Tah propadá';
        setBody('skip|' + E.turn, function () { return { body: [el('div', 'dob-big', names[p.who] + ' nemá kam zaútočit'), el('div', 'dob-sm', 'Tah propadá.')] }; });
      } else if (k === 'tip') {
        var mineA = p.ans[me] || (sentTip && sentTip.id === p.q.id ? sentTip : null), otA = p.ans[ot];
        banT = battleTip ? 'Rozstřel o ' + rn(p.r) : 'Kdo je blíž?';
        setTimer(p.t, p.t + T.TIP, !mineA);
        setBody('tip|' + p.q.id + '|' + (mineA ? 1 : 0), function () {
          return { body: [el('div', 'dob-cat', battleTip ? 'Rozstřel' : 'Tipovačka'), el('div', { class: 'dob-q', 'data-q': p.q.id, text: p.q.q }),
            mineA ? el('div', { class: 'dob-sm', 'data-mytip': String(mineA.x) }, 'Tvůj tip: ' + fmt(mineA.x) + (p.q.unit ? ' ' + p.q.unit : '') + '. Čekám na ' + gen[ot] + '…') : null,
            el('div', { class: 'dob-live', 'data-live': '' })] };
        });
        var lv = body.querySelector('[data-live]'); if (lv) { var lt = otA ? names[ot] + ' už tipnul' + a_(ot) : (Date.now() - peerTy < 2400 ? names[ot] + ' píše…' : ''); if (lv.textContent !== lt) lv.textContent = lt; }
        wantIn = !mineA; if (unitEl.textContent !== (p.q.unit || '')) unitEl.textContent = p.q.unit || '';
        /* automatické odeslání rozepsaného tipu těsně před koncem */
        if (wantIn && n >= p.t + T.TIP - 140 && C.parseTip(input.value) !== null) submitTip(true);
      } else if (k === 'tipres') {
        setTimer(0, 0);
        banT = (p.w === me ? 'Blíž jsi byl' + a_(me) + ' ty' : 'Blíž byl' + a_(p.w) + ' ' + names[p.w]) + (battleTip ? (p.res === 'keep' ? ' — ubráněno' : (p.res === 'take' ? ' — kraj dobyt' : (p.res === 'tower' ? ' — padla věž' : ' — základna padla'))) : '');
        if (firstDone && lastK !== 'tipres' + p.q.id) api.haptic(p.w === me ? 30 : 14);
        setBody('tipres|' + p.q.id, function () {
          var u = p.q.unit ? ' ' + p.q.unit : '';
          function cell(r) {
            var a = p.ans[r], d = a ? Math.abs(a.x - p.q.a) : null;
            return el('div', { class: 'dob-tip p' + C.ROLE[r] + (p.w === r ? ' win' : '') + (a ? '' : ' none'), 'data-tip': r }, [el('span', 'nm', r === me ? 'Ty' : names[r]), el('span', 'v', a ? fmt(a.x) : '—'), el('span', 'df', a ? (d === 0 ? 'přesně!' : 'o ' + fmt(d) + ' vedle') : '')]);
          }
          function tv(r) { return (r === me ? 'ty ' : names[r] + ' ') + (p.ans[r] ? fmt(p.ans[r].x) : '—'); }
          return { body: [el('div', { class: 'dob-q', text: p.q.q }),
            el('div', 'dob-tips', [cell('teri'), el('div', 'dob-tip ans', [el('span', 'nm', 'Správně'), el('span', { class: 'v', 'data-answer': String(p.q.a) }, fmt(p.q.a) + u)]), cell('miki')]),
            el('div', { class: 'dob-sm', 'data-tipline': '' }, tv(me) + ' · ' + tv(ot) + ' · správně ' + fmt(p.q.a) + u)] };
        });
      } else if (k === 'abcd' || k === 'abres') {
        var def = C.other(p.att), isBase = p.r === E.base[C.ROLE[def]] || p.res === 'conquer', rev = k === 'abres';
        var myI = p.ans[me] ? p.ans[me].i : (myOpt[p.q.id] !== undefined ? myOpt[p.q.id] : -1), otI = p.ans[ot] ? p.ans[ot].i : -1;
        banT = (p.att === me ? 'Útočíš na ' : names[p.att] + ' útočí na ') + (isBase ? 'základnu' : rn(p.r));
        if (rev) setTimer(0, 0); else setTimer(p.t, p.t + T.ABCD, myI < 0);
        setBody('abcd|' + p.q.id, function () {
          var fallen = isBase ? (C.TOWERS - E.tw[C.ROLE[def]]) : 0;
          return { body: [el('div', 'dob-cat', isBase ? 'Útok na základnu · věž ' + Math.min(3, fallen + 1) + '/3' : 'Bitva o ' + rn(p.r)), el('div', { class: 'dob-q', 'data-q': p.q.id, text: p.q.q }),
            el('div', 'dob-opts', p.q.o.map(function (t, i) { return el('button', { class: 'dob-opt', 'data-i': String(i), onclick: function () { chooseOpt(i); } }, [el('span', 'k', 'ABCD'.charAt(i)), el('span', 't', t), el('span', 'who')]); })),
            el('div', { class: 'dob-live', 'data-live': '' }), el('div', { class: 'dob-sm', 'data-out': '' })] };
        });
        var bs = body.querySelectorAll('.dob-opt');
        for (var bi = 0; bi < bs.length; bi++) {
          var b = bs[bi], cls = 'dob-opt', whoT = '';
          if (!rev) { if (myI === bi) cls += ' chosen'; else if (myI >= 0) cls += ' dim'; }
          else {
            if (bi === p.q.c) cls += ' ok'; else if (myI === bi || otI === bi) cls += ' bad'; else cls += ' dim';
            if (myI === bi) cls += ' mine'; if (otI === bi) cls += ' opp';
            ['teri', 'miki'].forEach(function (r) { if (p.ans[r] && p.ans[r].i === bi) whoT += r === 'teri' ? '1' : '2'; });
          }
          if (b.className !== cls) b.className = cls;
          if (myI >= 0 || rev) b.setAttribute('disabled', ''); else b.removeAttribute('disabled');
          var wEl = b.lastChild; if (wEl.getAttribute('data-w') !== whoT) { wEl.setAttribute('data-w', whoT); wEl.textContent = ''; whoT.split('').forEach(function (c) { if (c) wEl.appendChild(el('i', 'p' + c)); }); }
        }
        var lv2 = body.querySelector('[data-live]'), lt2 = rev ? '' : (otI >= 0 ? names[ot] + ' už odpověděl' + a_(ot) : (myI >= 0 ? 'Čekám na ' + gen[ot] + '…' : ''));
        if (lv2 && lv2.textContent !== lt2) lv2.textContent = lt2;
        var oe = body.querySelector('[data-out]'), oT = '';
        if (rev) {
          oT = p.out === 'tie' ? 'Oba správně — rozstřel!' : (p.res === 'take' ? names[p.att] + ' dobývá ' + rn(p.r) : (p.res === 'tower' ? 'Padla věž! Útok pokračuje.' : (p.res === 'conquer' ? 'Základna padla!' : names[def] + ' se ubránil' + a_(def))));
          if (firstDone && lastK !== 'abres' + p.q.id) api.haptic(p.out === 'tie' ? 14 : ((p.out === 'att') === (p.att === me) ? 30 : 14));
        }
        if (oe && oe.textContent !== oT) { oe.textContent = oT; oe.setAttribute('data-out', rev ? (p.out === 'tie' ? 'tie' : p.res) : ''); }
      } else if (k === 'end' || k === 'done') {
        setTimer(0, 0);
        var w = p.w, re = rematchGame();
        banT = p.how === 'base' ? names[w] + ' dobyl' + a_(w) + ' základnu' : (w === 'draw' ? 'Stejně bodů' : 'Víc bodů má ' + names[w]);
        if (w === me && firstDone && !cheered && lastK && lastK !== 'end' && lastK !== 'done') { cheered = true; api.confetti(); }
        setBody('end|' + k + '|' + (re ? re.id : ''), function () {
          var head = w === 'draw' ? 'Remíza' : (w === me ? 'Vyhrál' + a_(me) + ' jsi' : names[w] + ' vyhrál' + a_(w));
          function pl(r) { var c = C.count(E, C.ROLE[r]); return el('div', 'dob-res-pl p' + C.ROLE[r] + (w === r ? ' win' : ''), [el('span', 'nm', names[r]), el('span', 'v', String(sc[r])), el('span', 's', c + (c === 1 ? ' kraj' : (c >= 2 && c <= 4 ? ' kraje' : ' krajů')))]); }
          var sub = (p.how === 'base' ? 'Dobytím základny hra končí.' : 'Odehráno všech ' + C.TURNS + ' útoků.') + (api.stake ? ' ' + (w === 'draw' ? 'Sázka „' + api.stake + '" propadá.' : names[C.other(w)] + ' dluží ' + dat[w] + ': ' + api.stake + '.') : '') + (re ? ' ' + names[ot] + ' chce odvetu.' : '');
          return { body: [el('div', { class: 'dob-big', 'data-result': w, text: head }), el('div', 'dob-res', [pl('teri'), pl('miki')]), el('div', 'dob-sm', sub)],
            act: k === 'end' ? [] : [re ? btn('f', 'Přijmout odvetu', function () { ls('tuk:dob:auto:' + re.id, '1'); api.open(re.id); }, { 'data-act': 'rematch-ok' })
              : btn('f', 'Odveta', function (ev) { ev.currentTarget.setAttribute('disabled', ''); api.rematch(C.other(s.first), null); }, { 'data-act': 'rematch' }),
              btn('gh', 'Zpět do her', api.close)] };
        });
      }
      overlay(ovK, ovB); countdown(cdN, cdL);
      if (banTx.textContent !== banT) banTx.textContent = banT; if (ban.getAttribute('data-ban') !== k) ban.setAttribute('data-ban', k);
      /* řádek s tipem */
      if (wantIn) { if (inRow.style.display === 'none') { input.value = ''; inRow.style.display = 'flex'; if (n >= p.t - 200) { try { input.focus({ preventScroll: true }); } catch (e) {} } } }
      else if (inRow.style.display !== 'none') { inRow.style.display = 'none'; try { input.blur(); } catch (e) {} }
      /* hlášky o spojení */
      var offT = '', away = peerAway();
      if (navigator.onLine === false) offT = 'Jsi offline, zkouším se připojit…';
      else if (!v.done && k !== 'end' && k !== 'invite' && k !== 'ready' && k !== 'declined' && away > 4000) offT = names[ot] + ' se odpojil' + a_(ot) + ' — čas běží dál, appka hraje za ' + (ot === 'teri' ? 'ni' : 'něj') + '.';
      if (off.firstChild.textContent !== offT) off.firstChild.textContent = offT; off.style.display = offT ? 'block' : 'none'; root.setAttribute('data-off', offT ? '1' : '0');
      root.setAttribute('data-ph', k); root.setAttribute('data-who', actor && actor !== 'both' ? actor : (actor || '')); root.setAttribute('data-rt', rt.mode());
      root.setAttribute('data-own', M().ids.map(function (r) { return E.own[r]; }).join('')); root.setAttribute('data-turn', String(E.turn)); root.setAttribute('data-sr', String(E.sr));
      lastK = (k === 'tipres' || k === 'abres') ? k + p.q.id : k;
      dock.classList.toggle('mt', !body.firstChild && !act.firstChild && inRow.style.display === 'none');
      firstDone = true; fitKb();
    }
    function cancelBtn(text) {
      var b = btn('gh f', text, function () { if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Opravdu? Ťukni znovu'; return; } api.cancel(); }, null);
      return b;
    }
    function accept() {
      if (busy) return;
      /* semínko výběru otázek = id hry → obě zařízení dojdou ke stejným otázkám */
      Z.bank.load().then(function () { return userAct({ t: 'accept', seen: Z.seen.get(me).slice(-200), seed: String(view.id) }); });
    }
    function rematchGame() {
      /* odveta je jen výzva založená po téhle hře, ne stará nepřijatá */
      var cur = api.game(), t0 = cur ? Date.parse(cur.created_at) || 0 : 0;
      var gs = (api.games ? api.games() : []).filter(function (g) { return g.kind === 'dob' && g.id !== v.id && !(Date.parse(g.created_at) < t0) && g.by === ot && g.state && g.state.p && g.state.p.k === 'invite'; });
      return gs[0] || null;
    }

    /* ---------- klávesnice: otázka, čas i okno s tipem zůstanou vidět nad ní; mapa se zmenší do zbylého místa ---------- */
    function fitKb() {
      var vv = Z._vv || G.visualViewport, shift = 0, r = root.getBoundingClientRect();
      if (vv) shift = Math.max(0, Math.round((r.bottom - 16) - (vv.offsetTop + vv.height - 8)));
      if (shift < 40) shift = 0;
      var cur = dock._shift || 0; if (cur === shift && shift === 0) return;
      dock._shift = shift; root.classList.toggle('kb', !!shift); dock.style.transform = shift ? 'translateY(' + (-shift) + 'px)' : '';
      if (shift) {
        var top = bd.getBoundingClientRect().top, avail = dock.getBoundingClientRect().top - top - 8, h = bd.offsetHeight, sc = Math.max(0.2, Math.min(1, avail / (h || 1)));
        bd.style.transformOrigin = '50% 0'; bd.style.transform = 'scale(' + sc.toFixed(3) + ')'; bd.style.visibility = avail < 60 ? 'hidden' : '';
      } else { bd.style.transform = ''; bd.style.visibility = ''; }
      root.setAttribute('data-kb', String(shift));
    }
    var vvT = G.visualViewport; Z._fit = fitKb;
    if (vvT) { vvT.addEventListener('resize', fitKb); vvT.addEventListener('scroll', fitKb); }
    window.addEventListener('resize', fitKb);

    /* ---------- hodiny hry: kroky, které plynou z času a z přítomnosti ---------- */
    var autoAt = {}, pollAt = 0, hbT = 0;
    function once(key, ms) { var t = Date.now(); if (autoAt[key] && t - autoAt[key] < ms) return false; autoAt[key] = t; return true; }
    function tick() {
      if (dead) return;
      var n = now(), s = v.state, mode = rt.mode();
      if (mode !== lastMode) { if (lastMode && mode === 'live') api.refresh(true); lastMode = mode; }
      if (document.visibilityState === 'visible') {
        var every = v.done ? 2500 : (mode === 'poll' ? 1000 : (mode === 'wait' ? 2000 : 0));
        if (every && Date.now() - pollAt >= every) { pollAt = Date.now(); api.refresh(); }
        if (!v.done && (mode !== 'live' || !rt.peerOn()) && Date.now() - hbT > (s.p.k === 'invite' ? 20000 : 9000)) { hbT = Date.now(); doAct({ t: 'hb' }, true); }
      }
      paint();
      if (v.done || !E) return;
      var p = E.p;
      if (s.p.k === 'invite' && s.by !== me && ls('tuk:dob:auto:' + v.id) === '1') { ls('tuk:dob:auto:' + v.id, '0'); accept(); }
      if (p.k === 'ready' && peerHere() && (s.by === me || n - p.t > 3500) && once('start', 2500)) doAct({ t: 'start' }, true);
      if (p.k === 'end' && n >= p.t + T.END) {
        var lead = p.w === 'draw' ? 'teri' : p.w;
        if ((lead === me || n >= p.t + T.END + 3500) && once('final', 3000)) doAct({ t: 'final' }, true);
      }
    }
    var iv = setInterval(tick, 250);
    function onVis() { if (document.visibilityState === 'visible') { api.refresh(true); paint(); } }
    document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onVis); window.addEventListener('offline', paint);
    paint();
    return {
      update: function (nv) { v = nv; paint(); },
      destroy: function () {
        dead = true; clearInterval(iv); clearTimeout(safeT); cancelAnimationFrame(raf); rt.destroy(); map.destroy();
        document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onVis); window.removeEventListener('offline', paint); window.removeEventListener('resize', fitKb);
        if (vvT) { vvT.removeEventListener('resize', fitKb); vvT.removeEventListener('scroll', fitKb); }
      },
      _rt: rt, _tap: tapRegion, _legal: function () { var k = myTurnKind(); return k ? legal(k) : []; }, _E: function () { return E; }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Dobývání — registrace do her: dlaždice v lobby, nápověda. */
(function (G) {
  'use strict';
  var Z = G.TukDOB = G.TukDOB || {};
  var C = Z.core;
  if (typeof document === 'undefined' || !G.TukGames) return;
  var RULES = 'Kvíz naživo pro vás dva o mapu českých krajů.\n' +
    'Nejdřív si každý vybere základnu, pak si tipovacími otázkami rozeberete volné kraje.\n' +
    'Potom se střídáte v útocích: kdo odpoví správně, kraj získá nebo ubrání. Dobytím základny hra končí.\n' +
    'Jinak po 12 útocích vyhrává ten, kdo má víc bodů.';
  var HOW = ['Základna: každý si vybere jeden kraj (ne Prahu ani Středočeský, a ne vedle soupeře). Má tři věže a je za 1000 bodů.',
    'Rozdělování: oba tipujete číslo. Kdo je blíž, bere dva volné kraje, druhý jeden. Při stejné odchylce vyhrává rychlejší. Kraj je za 200 bodů.',
    'Útok: střídáte se, každý má 6 útoků. Útočník vybere soupeřův kraj vedle svého území a oba dostanete stejnou otázku se čtyřmi možnostmi.',
    'Správně jen útočník = kraj je jeho (+400). Správně jen obránce nebo oba špatně = ubráněno (+100). Oba správně = rozstřel tipovačkou.',
    'Útok na základnu: každá výhra útočníka shodí jednu věž a hned přijde další otázka. Třetí věž = základna padla, útočník bere všechno a hra končí.',
    'Na každý krok běží čas. Když ho nestihneš, appka vybere za tebe a na otázku se počítá, že jsi neodpověděl.'];
  Z.howto = function (el) {
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet dob-how');
    sh.appendChild(el('div', { class: 'h-title', text: 'Jak se hraje Dobývání' }));
    var ul = el('ul'); HOW.forEach(function (t) { ul.appendChild(el('li', null, t)); });
    sh.appendChild(ul);
    sh.appendChild(el('button', { class: 'h-btn dark', style: 'width:100%;margin-top:16px', text: 'Rozumím', onclick: function () { bg.remove(); } }));
    bg.appendChild(sh); document.body.appendChild(bg);
  };
  G.TukGames.register({
    id: 'dob', name: 'Dobývání', icon: '\u265C', live: true,
    blurb: 'Kvíz naživo: dobývej kraje a ubraň svou základnu.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, c.opts, Z.seen.get(c.me).slice(-200)); },
    firstTurn: function () { return 'both'; },
    /* nastavení výzvy: mapa (nabízí se jen ty, které mají pravidla i kresbu) */
    options: function (x) {
      var o = { map: 'cz' }, all = [['cz', 'Česko'], ['eu', 'Evropa'], ['sc', 'Střední Čechy']];
      var list = all.filter(function (m) { return Z.maps[m[0]] && (m[0] === 'cz' || (Z.mapDefs && Z.mapDefs[m[0]])); });
      if (list.length > 1) { x.sheet.appendChild(x.el('div', { class: 'h-sec', text: 'Mapa' })); x.sheet.appendChild(x.chips(list, function () { return o.map; }, function (v) { o.map = v; })); }
      return { get: function () { return { map: o.map }; } };
    },
    help: function (el) { Z.howto(el); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
