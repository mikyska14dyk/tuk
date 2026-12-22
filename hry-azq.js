/* Pyramida (azq) — jádro: geometrie pyramidy, spojení tří stran, kontrola odpovědí, výběr otázek, stavový automat.
   Čisté funkce bez DOM (testuje se i v node: tazq_unit.js). Stav je JSON, časy jsou v ms „serverového" času. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var N = 28, ROWS = 7, FREE = 0, BLACK = 3;
  var ROLE = { teri: 1, miki: 2 }, WHO = [null, 'teri', 'miki'];
  var T = { LEADQ: 1500, OFFERLEAD: 1700, OFFER: 8000, YN: 10000, RES: 3400, RESOVER: 6600, OVER: 6000, END: 4600, COUNT: 3800, GRACE: 1200, ABSENT: 45000, NEXT: 5200 };
  function other(r) { return r === 'miki' ? 'teri' : 'miki'; }

  /* ---------- geometrie ---------- */
  var RC = [], IDX = [];
  (function () { var i = 0; for (var r = 0; r < ROWS; r++) { IDX.push([]); for (var c = 0; c <= r; c++) { RC.push([r, c]); IDX[r].push(i++); } } })();
  function idx(r, c) { return (r < 0 || r >= ROWS || c < 0 || c > r) ? -1 : IDX[r][c]; }
  var NB = RC.map(function (p) {
    var r = p[0], c = p[1];
    return [idx(r, c - 1), idx(r, c + 1), idx(r - 1, c - 1), idx(r - 1, c), idx(r + 1, c), idx(r + 1, c + 1)].filter(function (x) { return x >= 0; });
  });
  /* strany: 1 = levá, 2 = pravá, 4 = spodní; rohy mají dvě */
  var SIDE = RC.map(function (p) { return (p[1] === 0 ? 1 : 0) | (p[1] === p[0] ? 2 : 0) | (p[0] === ROWS - 1 ? 4 : 0); });

  function comps(ok) {
    var seen = [], out = [];
    for (var i = 0; i < N; i++) {
      if (seen[i] || !ok(i)) continue;
      var st = [i], cells = [], m = 0; seen[i] = 1;
      while (st.length) { var x = st.pop(); cells.push(x); m |= SIDE[x]; NB[x].forEach(function (y) { if (!seen[y] && ok(y)) { seen[y] = 1; st.push(y); } }); }
      out.push({ cells: cells, mask: m });
    }
    return out;
  }
  /* vyhrál hráč v (1|2)? vrací pole výherní skupiny nebo null */
  function winGroup(b, v) { var cs = comps(function (i) { return b[i] === v; }); for (var k = 0; k < cs.length; k++) if (cs[k].mask === 7) return cs[k].cells.sort(function (a, c) { return a - c; }); return null; }
  /* může hráč v ještě spojit strany? (cizí pole jsou navždy cizí; černá jen pokud ještě jdou hrát) */
  function canStill(b, v, blackOpen) { return comps(function (i) { return b[i] === v || b[i] === FREE || (b[i] === BLACK && blackOpen); }).some(function (c) { return c.mask === 7; }); }
  function count(b, v) { var n = 0; for (var i = 0; i < N; i++) if (b[i] === v) n++; return n; }
  /* nejkratší spojnice tří stran uvnitř výherní skupiny, v pořadí pro animaci: levá strana → střed → pravá, střed → spodní */
  function winPath(b, v) {
    var g = winGroup(b, v); if (!g) return null;
    var inG = []; g.forEach(function (i) { inG[i] = 1; });
    function bfs(bit) {
      var d = [], prev = [], q = [];
      g.forEach(function (i) { if (SIDE[i] & bit) { d[i] = 0; prev[i] = -1; q.push(i); } });
      for (var h = 0; h < q.length; h++) { var x = q[h]; NB[x].forEach(function (y) { if (inG[y] && d[y] === undefined) { d[y] = d[x] + 1; prev[y] = x; q.push(y); } }); }
      return { d: d, prev: prev };
    }
    var L = bfs(1), R = bfs(2), B = bfs(4), best = -1, bs = 1e9;
    g.forEach(function (i) { var s = L.d[i] + R.d[i] + B.d[i]; if (s < bs) { bs = s; best = i; } });
    function walk(t) { var a = [], x = best; while (x !== -1) { a.push(x); x = t.prev[x]; } return a; } /* střed → strana */
    var l = walk(L), r = walk(R), bt = walk(B), order = [], at = {}, step = 0;
    l.slice().reverse().forEach(function (i) { if (at[i] === undefined) { at[i] = step++; order.push(i); } });
    var s2 = step; r.forEach(function (i, k) { if (at[i] === undefined) { at[i] = s2 + k - 1; order.push(i); step = Math.max(step, s2 + k); } });
    bt.forEach(function (i, k) { if (at[i] === undefined) { at[i] = s2 + k - 1; order.push(i); step = Math.max(step, s2 + k); } });
    return { cells: order, at: order.map(function (i) { return at[i]; }), steps: step, ends: [l[l.length - 1], r[r.length - 1], bt[bt.length - 1]], group: g };
  }
  /* výsledek desky: null = hraje se dál, jinak { w:'teri'|'miki'|'draw', how:'spoj'|'pole' } */
  function outcome(b, blackOpen) {
    if (winGroup(b, 1)) return { w: 'teri', how: 'spoj' };
    if (winGroup(b, 2)) return { w: 'miki', how: 'spoj' };
    var playable = false; for (var i = 0; i < N; i++) if (b[i] === FREE || (b[i] === BLACK && blackOpen)) playable = true;
    if (playable && (canStill(b, 1, blackOpen) || canStill(b, 2, blackOpen))) return null;
    var t = count(b, 1), m = count(b, 2);
    return { w: t === m ? 'draw' : (t > m ? 'teri' : 'miki'), how: 'pole' };
  }

  /* ---------- odpovědi ---------- */
  function norm(s) {
    s = String(s === null || s === undefined ? '' : s).toLowerCase();
    try { s = s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    return s.replace(/ß/g, 'ss').replace(/ł/g, 'l').replace(/đ/g, 'd').replace(/ø/g, 'o').replace(/æ/g, 'ae').replace(/[^a-z0-9]+/g, ' ').trim();
  }
  /* Damerau–Levenshtein (prohození dvou sousedních písmen = 1), s horní mezí */
  function dist(a, b, max) {
    var la = a.length, lb = b.length; if (Math.abs(la - lb) > max) return max + 1;
    var p2 = null, p1 = [], cur, i, j;
    for (j = 0; j <= lb; j++) p1[j] = j;
    for (i = 1; i <= la; i++) {
      cur = [i]; var lo = cur[0];
      for (j = 1; j <= lb; j++) {
        var c = a.charCodeAt(i - 1) === b.charCodeAt(j - 1) ? 0 : 1;
        var v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + c);
        if (p2 && i > 1 && j > 1 && a.charCodeAt(i - 1) === b.charCodeAt(j - 2) && a.charCodeAt(i - 2) === b.charCodeAt(j - 1)) v = Math.min(v, p2[j - 2] + 1);
        cur[j] = v; if (v < lo) lo = v;
      }
      if (lo > max) return max + 1;
      p2 = p1; p1 = cur;
    }
    return p1[lb];
  }
  var NUMW = ['nula', 'jedna', 'dva', 'tri', 'ctyri', 'pet', 'sest', 'sedm', 'osm', 'devet', 'deset', 'jedenact', 'dvanact', 'trinact', 'ctrnact', 'patnact', 'sestnact', 'sedmnact', 'osmnact', 'devatenact', 'dvacet'];
  var NUMALT = { jeden: 1, dve: 2, jedno: 1 };
  function numWord(s) { var k = NUMW.indexOf(s); if (k >= 0) return String(k); return NUMALT[s] !== undefined ? String(NUMALT[s]) : null; }
  function inits(n) { return n.split(' ').map(function (w) { return w.charAt(0); }).join(''); }
  function matchOne(ni, cand) {
    var nc = norm(cand); if (!nc || !ni) return false;
    if (ni === nc) return true;
    var ci = ni.replace(/ /g, ''), cc = nc.replace(/ /g, '');
    if (ci === cc) return true;
    if (/[0-9]/.test(nc)) {           /* čísla: žádné překlepy, jen číslo slovem (do dvaceti) nebo číslicí */
      if (/^[0-9]+$/.test(cc)) { var w = numWord(ni); return w !== null && w === String(parseInt(cc, 10)); }
      return false;
    }
    if (/^[0-9]+$/.test(ci)) { var w2 = numWord(nc); return w2 !== null && w2 === String(parseInt(ci, 10)); }
    var allow = cc.length >= 10 ? 2 : (cc.length >= 5 ? 1 : 0); if (!allow) return false;
    var wi = ni.split(' '), wc = nc.split(' ');
    if (wi.length === wc.length) {
      if (inits(ni) !== inits(nc)) return false;      /* počáteční písmena jsou nápověda — ta sedět musí */
      /* u víceslovných odpovědí smí být v jednom slově nejvýš jeden překlep (Karlovy Vary × Karlova Ves) */
      var tot = 0;
      for (var k = 0; k < wc.length; k++) { var d = dist(wi[k], wc[k], 2); if (d > (wc[k].length >= 5 ? (wc.length === 1 ? allow : 1) : 0)) return false; tot += d; }
      return tot <= allow;
    }
    return ci.charAt(0) === cc.charAt(0) && dist(ci, cc, allow) <= allow;
  }
  function match(input, q) {
    var ni = norm(input); if (!ni) return false;
    var c = [q.a].concat(q.alt || []);
    for (var i = 0; i < c.length; i++) if (matchOne(ni, c[i])) return true;
    return false;
  }
  function initials(a) {
    return String(a).split(/[\s\-–]+/).filter(Boolean).map(function (w) {
      var m = /^(ch|[^\W_]|.)/i.exec(w.replace(/^[^0-9A-Za-zÀ-ž]+/, '')); if (!m) return '';
      var s = m[1]; return (s.length === 2 ? 'Ch' : s.toUpperCase()) + '.';
    }).filter(Boolean).join(' ');
  }

  /* ---------- náhoda a výběr otázek ---------- */
  function hash(s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  /* 28 různých otázek rozprostřených přes kategorie a obtížnosti + zásoba ano/ne; přednost mají ty, které ani jeden neviděl */
  function select(bank, cats, seen, seed, nYn) {
    var rnd = rng(seed), seenSet = {}; (seen || []).forEach(function (id) { seenSet[id] = 1; });
    var catOk = function (x) { return !cats || !cats.length || cats.indexOf(x.cat) >= 0; };
    function pick(pool, n, target) {
      var cand = shuffle(pool.filter(catOk), rnd); if (cand.length < n) cand = cand.concat(shuffle(pool.filter(function (x) { return !catOk(x); }), rnd));
      var out = [], cc = {}, dc = {}, used = {};
      while (out.length < n && out.length < cand.length) {
        var best = -1, bc = 1e9;
        for (var i = 0; i < cand.length; i++) {
          var x = cand[i]; if (used[x.id]) continue;
          var d = x.d || 2, cost = (seenSet[x.id] ? 100 : 0) + (catOk(x) ? 0 : 500) + (cc[x.cat] || 0) * 3 + (target ? Math.max(0, (dc[d] || 0) + 1 - target[d]) * 4 : 0) + rnd();
          if (cost < bc) { bc = cost; best = i; }
        }
        if (best < 0) break;
        var p = cand[best]; used[p.id] = 1; cc[p.cat] = (cc[p.cat] || 0) + 1; dc[p.d || 2] = (dc[p.d || 2] || 0) + 1; out.push(p.id);
      }
      return shuffle(out, rnd);
    }
    var qs = pick(bank.q || [], N, { 1: 10, 2: 12, 3: 6 });
    for (var k = 0; qs.length < N && qs.length; k++) qs.push(qs[k]);          /* malá banka: otázky se zopakují */
    return { qs: qs, yn: pick(bank.yn || [], nYn || 12, null) };
  }

  /* ---------- stav ---------- */
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function zeros() { var a = []; for (var i = 0; i < N; i++) a.push(0); return a; }
  function cleanOpt(o) {
    o = o || {};
    return { cats: Array.isArray(o.cats) && o.cats.length ? o.cats.slice(0, 20) : null, time: [15, 20, 30].indexOf(o.time) >= 0 ? o.time : 20, rule: o.rule === 'loser' ? 'loser' : 'alt', bo: o.bo === 3 ? 3 : 1 };
  }
  /* nová hra = výzva; otázky vybere ten, kdo výzvu přijme (zná seznamy viděných otázek obou) */
  function create(by, first, opt, seen) {
    return { v: 1, opt: cleanOpt(opt), by: by, first: first, seen: (seen || []).slice(-260), r: 0, rounds: [], b: zeros(), qs: [], yn: [], yi: 0, used: [], log: [], rep: [], hb: {}, p: { k: 'invite' } };
  }
  function ansMs(s) { return s.opt.time * 1000; }
  function deadline(s) {
    var p = s.p;
    if (p.k === 'ans' || p.k === 'ans2') return p.t + ansMs(s);
    if (p.k === 'offer') return p.t + T.OFFER;
    if (p.k === 'yn') return p.t + T.YN;
    if (p.k === 'res') return p.t + p.d;
    return null;
  }
  function nextPicker(s, pk, owner) { return (s.opt.rule === 'loser' && owner) ? other(owner) : other(pk); }
  /* uzavření otázky: pole připadne owner ('teri'|'miki') nebo zčerná (null) */
  function settle(s, f, owner, pk, att, q, kind, t, said) {
    s.b[f] = owner ? ROLE[owner] : BLACK;
    s.log = s.log.filter(function (e) { return !(e.r === s.r && e.f === f && e.q === q.id); });
    s.log.push({ r: s.r, f: f, q: q.id, o: owner || null });
    var over = kind === 'q' && att.some(function (a) { return !a.ok && !a.ov && a.x; });
    var out = outcome(s.b, s.yi < s.yn.length);
    s.p = { k: 'res', f: f, o: owner || null, pk: pk, att: att, q: q, kind: kind, t: t, d: over ? T.RESOVER : T.RES, nx: nextPicker(s, pk, owner), end: out };
    if (said !== undefined) s.p.said = said;
  }
  /* dopočítá kroky, které plynou jen z času (vypršení odpovědi, nabídky, konec odhalení). grace = odklad v ms */
  function eff(s, now, grace) {
    grace = grace || 0;
    for (var guard = 0; guard < 8; guard++) {
      var p = s.p, dl = deadline(s);
      if (dl === null || now < dl + (p.k === 'res' ? 0 : grace)) break;
      if (p.k === 'ans') s.p = { k: 'offer', who: other(p.who), pk: p.who, f: p.f, q: p.q, att: [{ w: p.who, x: '', ok: 0, to: 1 }], t: dl + T.OFFERLEAD };
      else if (p.k === 'offer') settle(s, p.f, null, p.pk, p.att, p.q, 'q', dl);
      else if (p.k === 'ans2') settle(s, p.f, null, p.pk, p.att.concat([{ w: p.who, x: '', ok: 0, to: 1 }]), p.q, 'q', dl);
      else if (p.k === 'yn') settle(s, p.f, other(p.who), p.who, [{ w: p.who, x: '', ok: 0, to: 1 }], p.q, 'yn', dl);
      else if (p.k === 'res') {
        if (p.end) s.p = { k: 'end', w: p.end.w, how: p.end.how, t: dl, f: p.f };
        else s.p = { k: 'pick', who: p.nx, t0: dl };
      }
    }
    return s;
  }
  /* nápověda nesmí prozradit celou odpověď (v bance jsou letopočty s nápovědou „1989"): u čísel jen počet číslic */
  function hint(q) {
    var i = q.init || initials(q.a), ca = norm(q.a).replace(/ /g, '');
    if (ca.length > 1 && norm(i).replace(/ /g, '') === ca) return /^[0-9]+$/.test(ca) ? ca.replace(/./g, '_ ').trim() : initials(q.a);
    return i;
  }
  function stripQ(q, f) { return { id: q.id, cat: q.cat, d: q.d || 2, q: q.q, a: q.a, init: hint(q), alt: q.alt || [] }; }
  function matchScore(s) { var w = { teri: 0, miki: 0, draw: 0 }; s.rounds.forEach(function (x) { w[x]++; }); return w; }
  function matchOver(s) {
    var w = matchScore(s), need = s.opt.bo === 3 ? 2 : 1;
    if (w.teri >= need) return 'teri'; if (w.miki >= need) return 'miki';
    if (s.rounds.length >= s.opt.bo) return w.teri === w.miki ? 'draw' : (w.teri > w.miki ? 'teri' : 'miki');
    return null;
  }
  /* jediná cesta, jak stav změnit. a = { t:'…', … }, c = { me, now, bank(id), bankYn(id), select(seen, seed), fresh(used) }.
     Vrací null (neplatí) nebo { turn, winner?, push? } jako mutátor pro api.commit. */
  function act(s, a, c) {
    var me = c.me, now = c.now, p;
    if (a.t === 'hb') { s.hb = s.hb || {}; if (s.hb[me] && now - s.hb[me] < 4000) return null; s.hb[me] = now; return { turn: 'both', push: '-' }; }
    if (a.t === 'report') { if (!a.id || s.rep.some(function (x) { return x.q === a.id && x.w === me; })) return null; s.rep.push({ q: a.id, w: me, r: s.r }); return { turn: 'both', push: '-' }; }
    eff(s, now, a.grace || 0); p = s.p;
    switch (a.t) {
      case 'accept': {
        if (p.k !== 'invite' || me === s.by) return null;
        var seen = s.seen.concat(a.seen || []), sel = c.select(seen, s.opt.cats, a.seed);
        s.qs = sel.qs; s.yn = sel.yn; s.yi = 0; s.used = sel.qs.slice(); delete s.seen; s.seenAll = seen.slice(-400);
        s.p = { k: 'ready', t: now }; return { turn: 'both', push: c.names[me] + ' přijal' + (me === 'teri' ? 'a' : '') + ' výzvu — pojď hrát!' };
      }
      case 'decline': if (p.k !== 'invite' || me === s.by) return null; s.p = { k: 'declined', t: now }; return { turn: 'both', push: c.names[me] + ' teď nemůže. Zkuste to později.' };
      case 'start': if (p.k !== 'ready') return null; s.p = { k: 'pick', who: s.first, t0: now + T.COUNT, intro: 1 }; return { turn: 'both', push: '-' };
      case 'pick': {
        if (p.k !== 'pick' || p.who !== me || now < p.t0 - 300) return null;
        var f = a.f, v = s.b[f];
        if (v === FREE) {
          var q = c.bank(s.qs[f]) || c.fresh(s.used); if (!q) return null;
          if (s.used.indexOf(q.id) < 0) s.used.push(q.id);
          s.p = { k: 'ans', who: me, f: f, q: stripQ(q), t: now + T.LEADQ }; return { turn: 'both', push: '-' };
        }
        if (v === BLACK && s.yi < s.yn.length) {
          var y = c.bankYn(s.yn[s.yi]) || c.freshYn(s.used); if (!y) return null;
          s.yi++; s.used.push(y.id);
          s.p = { k: 'yn', who: me, f: f, q: { id: y.id, cat: y.cat, q: y.q, a: !!y.a, note: y.note || '' }, t: now + T.LEADQ }; return { turn: 'both', push: '-' };
        }
        return null;
      }
      case 'answer': {
        if ((p.k !== 'ans' && p.k !== 'ans2') || p.who !== me || p.f !== a.f) return null;
        var ok = match(a.x, p.q), at = { w: me, x: String(a.x || '').slice(0, 60), ok: ok ? 1 : 0 };
        if (!at.x) at.to = 1;
        if (p.k === 'ans') {
          if (ok) settle(s, p.f, me, me, [at], p.q, 'q', now);
          else s.p = { k: 'offer', who: other(me), pk: me, f: p.f, q: p.q, att: [at], t: now + T.OFFERLEAD };
        } else settle(s, p.f, ok ? me : null, p.pk, p.att.concat([at]), p.q, 'q', now);
        return { turn: 'both', push: '-' };
      }
      case 'offer': {
        if (p.k !== 'offer' || p.who !== me || p.f !== a.f) return null;
        if (a.yes) s.p = { k: 'ans2', who: me, pk: p.pk, f: p.f, q: p.q, att: p.att, t: Math.max(now, p.t - T.OFFERLEAD) + 500 };
        else settle(s, p.f, null, p.pk, p.att, p.q, 'q', now, 0);
        return { turn: 'both', push: '-' };
      }
      case 'yn': {
        if (p.k !== 'yn' || p.who !== me || p.f !== a.f) return null;
        var good = !!a.yes === !!p.q.a;
        settle(s, p.f, good ? me : other(me), me, [{ w: me, x: a.yes ? 'ano' : 'ne', ok: good ? 1 : 0 }], p.q, 'yn', now);
        return { turn: 'both', push: '-' };
      }
      case 'over': {      /* „Uznat": druhý hráč uzná odmítnutou odpověď */
        if (p.k === 'offer' && p.who === me && p.att[0].x && !p.att[0].ok) {
          var a0 = clone(p.att); a0[0].ov = 1; settle(s, p.f, a0[0].w, p.pk, a0, p.q, 'q', now); s.p.d = T.RES; return { turn: 'both', push: '-' };
        }
        if (p.k !== 'res' || p.kind !== 'q' || now > p.t + T.OVER + 1500) return null;
        var t = p.att[a.i]; if (!t || t.ok || t.ov || !t.x || t.w === me) return null;
        var att = clone(p.att); att[a.i].ov = 1;
        var first = att.filter(function (z) { return z.ok || z.ov; })[0];
        var t0 = p.t, d0 = p.d; settle(s, p.f, first.w, p.pk, att, p.q, 'q', t0); s.p.d = d0; s.p.ovr = 1;
        return { turn: 'both', push: '-' };
      }
      case 'skip': {      /* soupeř je pryč déle než 45 s a má vybírat pole → tah propadá */
        if (p.k !== 'pick' || p.who === me) return null;
        s.p = { k: 'pick', who: me, t0: now, skipped: p.who }; return { turn: 'both', push: '-' };
      }
      case 'final': {     /* konec kola: další kolo, nebo konec zápasu */
        if (p.k !== 'end' || now < p.t + T.END - 200) return null;
        s.rounds.push(p.w);
        var mw = matchOver(s);
        if (mw) { s.p = { k: 'done', w: mw, last: p.w, how: p.how, t: now }; return { turn: 'both', winner: mw }; }
        var sel2 = c.select((s.seenAll || []).concat(s.used), s.opt.cats, a.seed);
        s.r++; s.b = zeros(); s.qs = sel2.qs; s.yn = sel2.yn; s.yi = 0; s.used = s.used.concat(sel2.qs).slice(-200);
        var starter = other(s.r % 2 === 1 ? s.first : other(s.first));
        s.p = { k: 'pick', who: starter, t0: now + T.NEXT + T.COUNT, intro: 1, prev: p.w }; return { turn: 'both', push: '-' };
      }
    }
    return null;
  }

  Z.core = { N: N, ROWS: ROWS, FREE: FREE, BLACK: BLACK, ROLE: ROLE, WHO: WHO, T: T, RC: RC, NB: NB, SIDE: SIDE, idx: idx, other: other,
    winGroup: winGroup, winPath: winPath, canStill: canStill, count: count, outcome: outcome,
    norm: norm, dist: dist, match: match, initials: initials, hint: hint, hash: hash, rng: rng, shuffle: shuffle, select: select,
    create: create, cleanOpt: cleanOpt, eff: eff, act: act, deadline: deadline, ansMs: ansMs, matchScore: matchScore, matchOver: matchOver, clone: clone };
})(typeof window !== 'undefined' ? window : globalThis);

/* Pyramida — banka otázek: líně stažená z hry-azq-otazky.json (a uložená v Cache API), jinak malá vestavěná ukázka. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var SAMPLE = { version: 0, sample: true,
    categories: [{ id: 'zem', name: 'Zeměpis' }, { id: 'his', name: 'Historie' }, { id: 'pri', name: 'Příroda' }, { id: 'kul', name: 'Kultura' }, { id: 'spo', name: 'Sport' }, { id: 'ved', name: 'Věda' }],
    q: [
      { id: 's01', cat: 'zem', d: 1, q: 'Lázeňské město na soutoku Ohře a Teplé', a: 'Karlovy Vary', init: 'K. V.', alt: ['Karlsbad'] },
      { id: 's02', cat: 'zem', d: 1, q: 'Nejvyšší hora České republiky', a: 'Sněžka', init: 'S.' },
      { id: 's03', cat: 'zem', d: 1, q: 'Hlavní město Itálie', a: 'Řím', init: 'Ř.', alt: ['Roma'] },
      { id: 's04', cat: 'zem', d: 2, q: 'Nejdelší řeka, která celá teče Českem', a: 'Vltava', init: 'V.' },
      { id: 's05', cat: 'zem', d: 2, q: 'Hlavní město Portugalska', a: 'Lisabon', init: 'L.', alt: ['Lisboa'] },
      { id: 's06', cat: 'zem', d: 3, q: 'Nejvyšší hora Afriky', a: 'Kilimandžáro', init: 'K.', alt: ['Kilimanjaro'] },
      { id: 's07', cat: 'his', d: 1, q: 'Král a císař, kterému se říká Otec vlasti', a: 'Karel IV.', init: 'K. IV.', alt: ['Karel Čtvrtý', 'Karel 4'] },
      { id: 's08', cat: 'his', d: 1, q: 'První československý prezident', a: 'Tomáš Garrigue Masaryk', init: 'T. G. M.', alt: ['Masaryk', 'TGM', 'Tomáš Masaryk', 'T. G. Masaryk'] },
      { id: 's09', cat: 'his', d: 2, q: 'Kazatel upálený roku 1415 v Kostnici', a: 'Jan Hus', init: 'J. H.', alt: ['Mistr Jan Hus', 'Hus'] },
      { id: 's10', cat: 'his', d: 2, q: 'Rok vzniku samostatného Československa', a: '1918', init: '1…' },
      { id: 's11', cat: 'his', d: 3, q: 'Husitský vojevůdce, který nikdy neprohrál bitvu', a: 'Jan Žižka', init: 'J. Ž.', alt: ['Žižka', 'Jan Žižka z Trocnova'] },
      { id: 's12', cat: 'pri', d: 1, q: 'Největší žijící savec na Zemi', a: 'plejtvák obrovský', init: 'P. O.', alt: ['modrá velryba', 'plejtvák'] },
      { id: 's13', cat: 'pri', d: 1, q: 'Strom, jehož plodem je žalud', a: 'dub', init: 'D.' },
      { id: 's14', cat: 'pri', d: 2, q: 'Nejrychlejší suchozemské zvíře', a: 'gepard', init: 'G.', alt: ['gepard štíhlý'] },
      { id: 's15', cat: 'pri', d: 2, q: 'Národní strom České republiky', a: 'lípa', init: 'L.', alt: ['lípa srdčitá'] },
      { id: 's16', cat: 'pri', d: 3, q: 'Jediný savec, který umí aktivně létat', a: 'netopýr', init: 'N.', alt: ['letoun', 'kaloň'] },
      { id: 's17', cat: 'kul', d: 1, q: 'Autorka Babičky', a: 'Božena Němcová', init: 'B. N.', alt: ['Němcová'] },
      { id: 's18', cat: 'kul', d: 1, q: 'Skladatel cyklu Má vlast', a: 'Bedřich Smetana', init: 'B. S.', alt: ['Smetana'] },
      { id: 's19', cat: 'kul', d: 2, q: 'Spisovatel, který dal světu slovo robot', a: 'Karel Čapek', init: 'K. Č.', alt: ['Čapek'] },
      { id: 's20', cat: 'kul', d: 2, q: 'Malíř Slovanské epopeje', a: 'Alfons Mucha', init: 'A. M.', alt: ['Mucha'] },
      { id: 's21', cat: 'kul', d: 3, q: 'Autor románu Nesnesitelná lehkost bytí', a: 'Milan Kundera', init: 'M. K.', alt: ['Kundera'] },
      { id: 's22', cat: 'spo', d: 1, q: 'Sport, ve kterém se hraje o Stanley Cup', a: 'lední hokej', init: 'L. H.', alt: ['hokej'] },
      { id: 's23', cat: 'spo', d: 2, q: 'Běžec přezdívaný česká lokomotiva', a: 'Emil Zátopek', init: 'E. Z.', alt: ['Zátopek'] },
      { id: 's24', cat: 'spo', d: 2, q: 'Japonské město zimních her 1998, kde čeští hokejisté získali zlato', a: 'Nagano', init: 'N.' },
      { id: 's25', cat: 'spo', d: 1, q: 'Kolik hráčů jednoho týmu je na hřišti při fotbale', a: '11', init: '1…', alt: ['jedenáct'] },
      { id: 's26', cat: 'ved', d: 1, q: 'Planeta, které se říká rudá', a: 'Mars', init: 'M.' },
      { id: 's27', cat: 'ved', d: 2, q: 'Chemický prvek se značkou Au', a: 'zlato', init: 'Z.' },
      { id: 's28', cat: 'ved', d: 2, q: 'Český chemik, vynálezce měkkých kontaktních čoček', a: 'Otto Wichterle', init: 'O. W.', alt: ['Wichterle'] },
      { id: 's29', cat: 'ved', d: 3, q: 'Zakladatel genetiky, který v Brně křížil hrách', a: 'Gregor Johann Mendel', init: 'G. J. M.', alt: ['Mendel', 'Gregor Mendel', 'Johann Gregor Mendel'] },
      { id: 's30', cat: 'ved', d: 1, q: 'Kolik minut má jedna hodina', a: '60', init: '6…', alt: ['šedesát'] }
    ],
    yn: [
      { id: 'sy01', cat: 'zem', q: 'Leží Brno na řece Svratce?', a: true, note: 'Protéká jím Svratka i Svitava.' },
      { id: 'sy02', cat: 'zem', q: 'Je Austrálie větší než Evropa?', a: false, note: 'Evropa má asi 10 milionů km², Austrálie necelých 8.' },
      { id: 'sy03', cat: 'his', q: 'Stál Karlův most už za vlády Karla IV.?', a: true, note: 'Stavět se začal roku 1357.' },
      { id: 'sy04', cat: 'his', q: 'Rozdělilo se Československo v roce 1989?', a: false, note: 'Až k 1. lednu 1993.' },
      { id: 'sy05', cat: 'pri', q: 'Je rajče z botanického hlediska ovoce?', a: true, note: 'Je to bobule — plod.' },
      { id: 'sy06', cat: 'pri', q: 'Má pavouk šest nohou?', a: false, note: 'Pavouci mají osm nohou.' },
      { id: 'sy07', cat: 'kul', q: 'Napsal Máj Karel Hynek Mácha?', a: true, note: 'Vyšel roku 1836.' },
      { id: 'sy08', cat: 'kul', q: 'Složil operu Rusalka Bedřich Smetana?', a: false, note: 'Rusalku složil Antonín Dvořák.' },
      { id: 'sy09', cat: 'spo', q: 'Trvá maraton přes 42 kilometrů?', a: true, note: 'Přesně 42,195 km.' },
      { id: 'sy10', cat: 'ved', q: 'Vaří se voda na Sněžce při nižší teplotě než u moře?', a: true, note: 'S výškou klesá tlak, a tím i bod varu.' },
      { id: 'sy11', cat: 'ved', q: 'Je Slunce planeta?', a: false, note: 'Slunce je hvězda.' },
      { id: 'sy12', cat: 'zem', q: 'Je Sněžka vyšší než 1600 metrů?', a: true, note: 'Měří 1603 m.' }
    ] };
  var bank = null, loading = null, idxQ = {}, idxY = {};
  function valid(b) { return b && Array.isArray(b.q) && b.q.length >= 20 && Array.isArray(b.yn) && b.yn.length >= 5 && b.q.every(function (x) { return x && x.id && x.q && x.a; }); }
  function use(b) { bank = b; idxQ = {}; idxY = {}; b.q.forEach(function (x) { idxQ[x.id] = x; }); b.yn.forEach(function (x) { idxY[x.id] = x; }); return b; }
  var URL_ = 'hry-azq-otazky.json';
  function fetchJson() {
    if (typeof fetch !== 'function') return Promise.reject(new Error('nofetch'));
    var net = function () { return fetch(URL_, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.clone().json().then(function (j) { if (!valid(j)) throw new Error('bad'); try { if (G.caches) G.caches.open('tuk-azq').then(function (c) { c.put(URL_, r); }).catch(function () {}); } catch (e) {} return j; }); }); };
    var cached = function () { if (!G.caches) return Promise.reject(new Error('nocache')); return G.caches.open('tuk-azq').then(function (c) { return c.match(URL_); }).then(function (r) { if (!r) throw new Error('miss'); return r.json(); }).then(function (j) { if (!valid(j)) throw new Error('bad'); return j; }); };
    return net().catch(function () { return cached(); });
  }
  Z.bank = {
    sample: SAMPLE,
    /* vrátí Promise s bankou; stahuje se jen jednou */
    load: function () {
      if (bank && !bank.sample) return Promise.resolve(bank);
      if (!loading) loading = fetchJson().then(use, function () { loading = null; return bank || use(SAMPLE); });
      return loading;
    },
    get: function () { return bank || use(SAMPLE); },
    q: function (id) { Z.bank.get(); return idxQ[id] || null; },
    yn: function (id) { Z.bank.get(); return idxY[id] || null; },
    fresh: function (used) { var b = Z.bank.get(), u = {}; (used || []).forEach(function (i) { u[i] = 1; }); var a = b.q.filter(function (x) { return !u[x.id]; }); a = a.length ? a : b.q; return a[Math.floor(Math.random() * a.length)] || null; },
    freshYn: function (used) { var b = Z.bank.get(), u = {}; (used || []).forEach(function (i) { u[i] = 1; }); var a = b.yn.filter(function (x) { return !u[x.id]; }); a = a.length ? a : b.yn; return a[Math.floor(Math.random() * a.length)] || null; },
    catName: function (id) { var c = (Z.bank.get().categories || []).filter(function (x) { return x.id === id; })[0]; return c ? c.name : ''; },
    _set: function (b) { loading = null; return use(b); }
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Pyramida — živé spojení dvou telefonů.
   Přednostně Supabase Realtime (broadcast + presence na kanálu hry), ve zkušebním režimu BroadcastChannel mezi panely.
   Když živý kanál nejde (nebo spadne), hra dál běží přes dotazování stavu po 1 s — pravdu vždy drží uložený stav hry. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var PING = 3000, ALIVE = 9500, WAIT = 6000;
  /* h = { msg(m), change() }  →  { send(e, data), mode(), peerOn(), peerSeen(), poke(), destroy() } */
  Z.rt = function (api, gid, me, h) {
    var other = me === 'miki' ? 'teri' : 'miki', topic = 'azq:' + gid;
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
    } else if (api.net && !G.__azqNoRt) openSupa();
    send('hi', { ask: 1 });
    timers.push(setInterval(function () {
      if (dead) return;
      if (document.visibilityState === 'visible') send('hi');
      /* kanál dlouho nenaskočil → postav ho znovu (po výpadku sítě, po návratu z pozadí) */
      if (!bc && !up && api.net && !G.__azqNoRt && Date.now() - downAt > 12000) { downAt = Date.now(); closeSupa(); openSupa(); }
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

/* Pyramida — vzhled: televizní kvízová deska. Modrotyrkysová stěna s plástvemi, dlaždice s tenkým okrajem na tmavé mřížce
   (bílá volná, oranžová Teri, tyrkysová Miki, černá propadlá), šestiúhelníkové jmenovky se spojkou k dlaždici s počtem polí,
   tmavý klidný panel pod otázkou. Čáry mají jen dvě síly: 3 px stříbrný rám (jmenovky, spojka, časomíra) a 2 px světlá linka (panely, strany pyramidy).
   Barvy: jen bílá, oranžová, tyrkysová, černá a tmavě modrá; červená pouze pro posledních pět vteřin a chyby.
   Hýbe se jen transform a opacity; všechno ctí prefers-reduced-motion. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  /* plástev na pozadí: jedna malá SVG dlaždice, opakuje se */
  var HC = "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 173.2 300'%3E%3Cpath d='M86.6 0L173.2 50V150L86.6 200L0 150V50Z' fill='%23fff' fill-opacity='.045'/%3E%3Cpath d='M86.6 0L173.2 50V150L86.6 200L0 150V50ZM86.6 200V300' fill='none' stroke='%23fff' stroke-opacity='.24' stroke-width='3'/%3E%3C/svg%3E\")";
  var HEXV = 'polygon(50% 0,100% 25%,100% 75%,50% 100%,0 75%,0 25%)', HEXH = 'polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)';
  function plate(e) { return 'polygon(' + e + ' 0,calc(100% - ' + e + ') 0,100% 50%,calc(100% - ' + e + ') 100%,' + e + ' 100%,0 50%)'; }
  Z.css = [
    /* ---------- základ, barvy, pozadí ---------- */
    '.azq{position:absolute;inset:0;display:flex;flex-direction:column;padding:0 16px calc(16px + env(safe-area-inset-bottom));padding:0 var(--px) calc(16px + env(safe-area-inset-bottom));color:#fff;font:400 16px/1.35 var(--sans);',
    '--px:max(16px,calc(50cqw - 304px));--s:13px;--m:16px;--l:24px;--ink:#0B1B33;--mut:#C3D8F5;--c1:#FF9410;--c2:#35B9D1;--red:#FF4A38;--grn:#2BE07A;--cw:#fff;',
    '--g1:linear-gradient(100deg,#FFB424,#FF9208 45%,#FF7A00);--g2:linear-gradient(100deg,#A9F0FB,#4FBBD8 45%,#1D84AE);--gw:linear-gradient(135deg,#fff,#FCFCFD 50%,#D8DBDF 82%,#9AA0A7);--gs:linear-gradient(180deg,#C6CBD1,#8D949C);--gm:var(--g1);--ln:rgba(255,255,255,.34);',
    '--bev:inset 0 2px 0 rgba(255,255,255,.6),inset 0 -2px 0 rgba(4,20,60,.2),0 2px 0 rgba(2,10,36,.45);',
    '--bg:' + HC + ' 50% 0/84px 145.5px,radial-gradient(120% 52% at 50% 32%,rgba(120,225,250,.42),rgba(120,225,250,0) 72%),linear-gradient(180deg,#125CA8 0%,#1784BC 40%,#149AB2 76%,#0B6C8A 100%);background:var(--bg)}',
    '.azq,.azq *,.azq *::before,.azq *::after{box-sizing:border-box}',
    '.azq[data-me="miki"]{--gm:var(--g2)}.azq[data-who="teri"]{--cw:var(--c1)}.azq[data-who="miki"]{--cw:var(--c2)}',

    /* ---------- jmenovky: šestiúhelníkový štítek se jménem + malá dlaždice s počtem polí ---------- */
    '.azq-sb{flex:none;height:52px;display:flex;align-items:center;justify-content:space-between;gap:8px}',
    '.azq-pl{position:relative;isolation:isolate;display:flex;align-items:center;gap:10px;white-space:nowrap;transition:transform .25s;transform-origin:0 50%}.azq-pl.r{transform-origin:100% 50%}',
    /* spojka mezi štítkem a dlaždicí */
    '.azq-pl::before{content:"";position:absolute;z-index:-1;left:30px;right:30px;top:50%;height:3px;margin-top:-1.5px;background:#A3A9B0}',
    /* tři vrstvy: stříbrný rám, tenká tmavá linka, plocha v barvě hráče */
    '.azq-pl .nm,.azq-pl .ct{position:relative;isolation:isolate;display:flex;align-items:center;justify-content:center;background:var(--gs);color:#05070B;font-weight:900}',
    '.azq-pl .nm::before,.azq-pl .ct::before,.azq-pl .nm::after,.azq-pl .ct::after{content:"";position:absolute;z-index:-1}',
    '.azq-pl .nm::before,.azq-pl .ct::before{inset:3px;background:#0A3560}.azq-pl .nm::after,.azq-pl .ct::after{inset:4px;background:var(--g1)}.azq-pl[data-pl="miki"] .nm::after,.azq-pl[data-pl="miki"] .ct::after{background:var(--g2)}',
    '.azq-pl .nm{height:34px;min-width:84px;padding:0 20px;font-size:16px;letter-spacing:.02em;text-transform:uppercase;clip-path:' + plate('14px') + '}',
    '.azq-pl .nm::before{clip-path:' + plate('12.3px') + '}.azq-pl .nm::after{clip-path:' + plate('11.7px') + '}',
    '.azq-pl .ct{flex:none;width:44px;height:38px;font-size:17px;line-height:1;font-variant-numeric:tabular-nums;clip-path:' + HEXH + ';will-change:transform}',
    '.azq-pl .ct::before,.azq-pl .ct::after{clip-path:' + HEXH + '}',
    /* kdo je na tahu, svítí; ten druhý ustoupí */
    '.azq-pl.on{transform:scale(1.06)}.azq-pl.on .nm,.azq-pl.on .ct{background:#fff}.azq-pl.on::before{background:#fff}.azq-pl.off{filter:brightness(.8)}',
    /* tečka přítomnosti soupeře: malé světlo na rohu dlaždice s počtem polí */
    '.azq-pl .dot{position:absolute;z-index:1;top:-3px;right:1px;width:13px;height:13px;border-radius:50%;border:2px solid #fff;background:#7C8796;box-shadow:0 0 0 1px rgba(4,20,56,.6)}.azq-pl.r .dot{right:auto;left:1px}.azq-pl .dot.on{background:var(--grn)}',
    '.azq-mid{flex:none;min-width:0}.azq-mid .ms{display:block;padding:3px 9px;border-radius:999px;background:rgba(5,20,58,.6);font-size:var(--s);font-weight:800;font-variant-numeric:tabular-nums;white-space:nowrap}.azq-mid .ms:empty{display:none}',
    '.azq-ban{flex:none;height:28px;display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:700;white-space:nowrap;min-width:0}',
    '.azq-ban .tx{max-width:100%;overflow:hidden;text-overflow:ellipsis;padding:3px 12px;border-radius:999px;background:rgba(5,20,58,.6)}.azq-ban .tx:empty{display:none}',
    /* hláška o spojení: malý štítek v prázdném rohu vedle špičky pyramidy */
    '.azq-off{position:absolute;left:var(--px);top:84px;z-index:6;max-width:136px;padding:6px 10px;border-radius:10px;background:#8E1D14;color:#fff;font-size:12px;font-weight:600;line-height:1.3;pointer-events:none}',

    /* ---------- deska ---------- */
    '.azq-bd{flex:0 1 auto;width:100%;aspect-ratio:678/588;min-height:0;margin:auto 0;transform-origin:50% 0}',
    '.azq-bd svg{width:100%;height:100%;display:block;overflow:visible;touch-action:manipulation}',
    '.azq-bd .hx{cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.azq-bd .hx-in,.azq-bd .hx-tm,.azq-bd .hx-fx{transform-origin:0 0}',
    '.azq-bd .hx-in{transition:transform .3s cubic-bezier(.3,1.45,.5,1),opacity .3s}',
    '.azq-bd .hx-sh{fill:#0E4F74}',
    '.azq-bd .hx-rim{fill:url(#azq-r0)}',
    '.azq-bd .hx-bg{fill:url(#azq-g0)}',
    '.azq-bd .hx-n{font:900 41px/1 var(--sans);letter-spacing:-.03em;fill:#05070B;text-anchor:middle;dominant-baseline:central;pointer-events:none;font-variant-numeric:tabular-nums}',
    /* obsazená pole: bez čísla; černé pole si bílé číslo nechává */
    '.azq-bd .hx.o1 .hx-rim{fill:url(#azq-r1)}.azq-bd .hx.o1 .hx-bg{fill:url(#azq-g1)}.azq-bd .hx.o2 .hx-rim{fill:url(#azq-r2)}.azq-bd .hx.o2 .hx-bg{fill:url(#azq-g2)}.azq-bd .hx.o3 .hx-rim{fill:url(#azq-r3)}.azq-bd .hx.o3 .hx-bg{fill:url(#azq-g3)}',
    '.azq-bd .hx.o1 .hx-n,.azq-bd .hx.o2 .hx-n{opacity:0}.azq-bd .hx.o3 .hx-n{fill:#fff}',
    /* probliknutí při zisku (bk) a hrané pole (open) vypadají jako volná bílá dlaždice */
    '.azq-bd .hx.bk .hx-rim,.azq-bd .hx.open .hx-rim{fill:url(#azq-r0)}.azq-bd .hx.bk .hx-bg,.azq-bd .hx.open .hx-bg{fill:url(#azq-g0)}.azq-bd .hx.bk .hx-n,.azq-bd .hx.open .hx-n{fill:#05070B;opacity:1}',
    /* hrané pole: zvětšené, navrchu, uvnitř kruh časomíry v barvě odpovídajícího a první písmena odpovědi */
    '.azq-bd .hx.open .hx-in{transform:scale(1.42)}.azq-bd .hx.open .hx-sh{fill:#0A3A5C}',
    '.azq-bd .hx-tm{display:none;pointer-events:none}.azq-bd .hx.open .hx-tm{display:block}',
    '.azq-bd .hx-td{fill:#C5CAD0;stroke:#0C3148;stroke-width:1.6}.azq-bd .hx-tp{fill:none;stroke:var(--c2);stroke-width:7}.azq-bd .hx.w1 .hx-tp{stroke:var(--c1)}.azq-bd .hx.urg .hx-tp{stroke:var(--red)}',
    '.azq-bd .hx-ti{fill:#fff;stroke:#0C3148;stroke-width:1.6}',
    /* výběr pole: moje vybrané se zvedne a obrys pulzuje v barvě toho, kdo vybírá; soupeřovo zvažované má obrys čárkovaný */
    '.azq-bd .hx-ring{fill:none;stroke:var(--cw);stroke-width:8;stroke-linejoin:round;opacity:0;pointer-events:none}',
    '.azq-bd .hx.sel .hx-in{transform:scale(1.24)}.azq-bd .hx.sel .hx-ring{opacity:1;animation:azq-sel .7s ease-in-out infinite alternate}',
    '.azq-bd .hx.sel2 .hx-ring{opacity:1;stroke-dasharray:14 9;animation:azq-sel .7s ease-in-out infinite alternate}',
    '@keyframes azq-sel{from{opacity:1}to{opacity:.5}}',
    /* nabídka druhému hráči: ostatní pole ustoupí; konec kola: spojnice svítí, zbytek ztmavne, spojnice zabliká celá najednou */
    '.azq-bd.dim .hx:not(.open) .hx-in{opacity:.78}.azq-bd.fin .hx:not(.win) .hx-in{opacity:.55}',
    '.azq-bd .hx.win .hx-ring{opacity:1;stroke:#fff;stroke-width:5}',
    '.azq-bd.fin .hx.win .hx-in{animation:azq-fl .32s steps(1,end) 4}@keyframes azq-fl{0%{opacity:1}50%{opacity:.3}}',
    '.azq-bd .side{stroke:var(--ln);stroke-width:2px;vector-effect:non-scaling-stroke;stroke-linecap:round;fill:none;transition:stroke .3s}.azq-bd .side.lit{stroke:#fff}',
    '.azq-bd .hx-fx{fill:none;stroke-width:5;opacity:0;pointer-events:none}',

    /* ---------- spodní panel: čas, otázka, písmena, okno pro odpověď ---------- */
    '.azq-dock{flex:1 0 184px;min-height:0;max-height:264px;display:flex;flex-direction:column;gap:8px;margin:0 calc(-1*var(--px)) calc(-16px - env(safe-area-inset-bottom));padding:12px var(--px) calc(16px + env(safe-area-inset-bottom));',
    'background:linear-gradient(180deg,#0A2562,#061640);border-top:2px solid var(--ln);border-radius:18px 18px 0 0;will-change:transform}',
    '.azq.kb .azq-dock{flex:0 0 auto;min-height:0;max-height:none;justify-content:flex-end;margin-top:auto}.azq.kb .azq-bd{margin:0}',
    '.azq-tb{flex:none;height:14px;border-radius:7px;border:3px solid #8D949C;background:linear-gradient(180deg,#3A3F46,#0B0C0E 55%,#000);overflow:hidden;position:relative;margin-bottom:2px}',
    '.azq-tb.off{visibility:hidden}',
    '.azq-tb i{position:absolute;inset:0;background:linear-gradient(180deg,rgba(255,255,255,.6),rgba(255,255,255,0) 62%),var(--cw);transform-origin:0 50%;will-change:transform}',
    '.azq-tb.urg i{background:linear-gradient(180deg,rgba(255,255,255,.5),rgba(255,255,255,0) 62%),var(--red)}',
    '.azq-body{flex:none;display:flex;flex-direction:column;gap:8px;min-height:0}',
    '.azq-q{font-size:17px;font-weight:600;line-height:1.3;text-wrap:balance;overflow:hidden;display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical}',
    '.azq-ini{font-size:var(--l);font-weight:800;line-height:1.2;letter-spacing:.08em;white-space:nowrap;color:var(--cw)}',
    '.azq-big{font-size:var(--l);font-weight:800;line-height:1.2;text-wrap:balance}',
    '.azq-sm,.azq-live{font-size:var(--s);line-height:1.4;color:var(--mut)}.azq-live{min-height:18px}',
    '.azq-row{flex:none;display:flex;gap:8px}',
    /* okno a tlačítka: stejná výška, stejné zkosení jako dlaždice */
    '.azq-in{flex:1 1 0;min-width:0;height:48px;border-radius:12px;border:0;background:var(--gw);box-shadow:var(--bev);padding:0 16px;font:600 17px var(--sans);color:var(--ink);outline:none;-webkit-appearance:none;appearance:none;-webkit-user-select:text;user-select:text}',
    '.azq-in::placeholder{color:#667284;font-weight:500;opacity:1}.azq-in:focus{box-shadow:var(--bev),0 0 0 3px rgba(255,255,255,.4)}',
    '.azq-btn{all:unset;box-sizing:border-box;cursor:pointer;height:48px;padding:0 18px;border-radius:12px;background:var(--gm);box-shadow:var(--bev);color:var(--ink);font:800 16px var(--sans);display:flex;align-items:center;justify-content:center;white-space:nowrap;position:relative;overflow:hidden;-webkit-tap-highlight-color:transparent}',
    '.azq-btn:active{transform:translateY(1px)}.azq-btn.f{flex:1 1 0;min-width:0}',
    '.azq-btn.wt{background:var(--gw)}',
    '.azq-btn.gh{background:rgba(255,255,255,.1);color:#fff;font-weight:700;box-shadow:inset 0 0 0 2px var(--ln)}',
    '.azq-btn[disabled]{opacity:.45;pointer-events:none}',
    '.azq-btn .dr{position:absolute;left:0;bottom:0;height:3px;width:100%;background:#fff;transform-origin:0 50%}',
    /* řádky s odpověďmi po odkrytí */
    '.azq-att{display:flex;align-items:center;gap:8px;min-height:24px;font-size:var(--m)}',
    '.azq-att .tx{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;flex:1 1 0}',
    '.azq-att .mk{flex:none;width:18px;height:18px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:800;line-height:1;background:#fff;color:var(--ink)}.azq-att .mk.no{background:var(--red)}',
    '.azq-att .azq-btn{height:40px;flex:none}',
    '.azq-link{all:unset;cursor:pointer;font-size:var(--s);color:var(--mut);text-decoration:underline;text-underline-offset:2px;min-height:24px;display:inline-flex;align-items:center;white-space:nowrap;align-self:flex-start}',
    '.azq-link.done{text-decoration:none;cursor:default}',

    /* ---------- čekárna, výzva, odpočet ---------- */
    '.azq-ov{position:absolute;inset:0;z-index:8;display:flex;flex-direction:column;justify-content:center;padding:24px 16px;background:var(--bg)}',
    '.azq-card{width:100%;max-width:400px;margin:0 auto;max-height:100%;overflow-y:auto;padding:20px;border-radius:18px;background:linear-gradient(180deg,rgba(10,37,98,.94),rgba(6,22,64,.96));border:2px solid var(--ln)}',
    '.azq-emb{display:block;width:112px;margin:0 auto 12px}',
    '.azq-card h3{margin:0 0 16px;font-size:var(--l);font-weight:800;line-height:1.2;text-align:center;text-wrap:balance}',
    '.azq-opts{display:grid;grid-template-columns:auto 1fr;gap:8px 16px;margin:0 0 16px;font-size:15px}.azq-opts dt{color:var(--mut);white-space:nowrap}.azq-opts dd{margin:0;font-weight:600}',
    '.azq-pres{display:flex;align-items:center;justify-content:center;gap:8px;font-size:var(--s);font-weight:600;color:var(--mut);margin-bottom:20px}.azq-pres .dot{width:10px;height:10px;border-radius:50%;border:2px solid var(--mut);flex:none}.azq-pres .dot.on{background:var(--grn);border-color:var(--grn)}.azq-pres[data-pres="on"]{color:#fff}',
    '.azq-card>:last-child{margin-bottom:0}',
    '.azq-cd{position:absolute;inset:0;z-index:9;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;background:rgba(4,14,44,.8);pointer-events:none}',
    /* odpočet 3-2-1: velká bílá dlaždice */
    '.azq-cd .n{position:relative;isolation:isolate;width:150px;height:173px;display:grid;place-items:center;background:var(--gs);clip-path:' + HEXV + ';color:#05070B;font-size:96px;font-weight:900;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums;white-space:nowrap;will-change:transform,opacity}',
    '.azq-cd .n::before{content:"";position:absolute;z-index:-1;inset:6px;background:var(--gw);clip-path:' + HEXV + '}',
    '.azq-cd .n.w{font-size:38px}',
    '.azq-cd .l{font-size:var(--m);font-weight:700;text-align:center;padding:0 16px}',

    /* ---------- větší plocha (iPad) ---------- */
    '@container (min-width:600px){.azq{--s:15px;--m:18px;--l:28px}.azq-sb{height:72px}.azq-pl{gap:14px}.azq-pl .nm{height:42px;min-width:120px;padding:0 28px;font-size:20px;clip-path:' + plate('17px') + '}.azq-pl .nm::before{clip-path:' + plate('15.3px') + '}.azq-pl .nm::after{clip-path:' + plate('14.7px') + '}.azq-pl .ct{width:54px;height:46px;font-size:21px}',
    '.azq-ban{height:32px;font-size:16px}.azq-off{top:104px;max-width:180px;font-size:14px}.azq-dock{flex-basis:232px;max-height:320px;padding-top:16px}.azq-pl .dot{width:15px;height:15px}.azq-q{font-size:20px}.azq-in,.azq-btn{font-size:18px}.azq-emb{width:150px}}',
    /* vysoký telefon: větší jmenovky a otázka, panel jen tak vysoký, jak je potřeba; volné místo se rozdělí kolem desky */
    '@container (min-height:640px) and (max-width:599px){.azq-sb{height:64px}.azq-ban{height:32px}.azq-dock{flex:0 0 auto;min-height:252px;max-height:none;padding-top:16px;gap:10px}.azq-body{gap:10px}.azq-q{font-size:19px}.azq-in,.azq-btn{height:52px}.azq-att .azq-btn{height:40px}}',
    /* úzký telefon: jmenovky i skóre zápasu se musí vejít vedle sebe */
    '@container (max-width:359px){.azq-pl .nm{min-width:0;padding:0 15px;font-size:14px}.azq-pl .ct{width:38px;height:34px;font-size:15px}.azq-pl{gap:6px}.azq-pl::before{left:20px;right:20px}.azq-q{font-size:16px}}',

    /* ---------- iPad na šířku: deska uprostřed, pod ní po stranách jmenovky a úplně dole časomíra přes celou šířku, stav vlevo nahoře,
       otázka s oknem vpravo nahoře (panel zasahuje do prázdného rohu vedle špičky pyramidy) ---------- */
    '.azq.ls{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);grid-template-rows:auto minmax(0,1fr) auto auto;padding:24px 24px calc(20px + env(safe-area-inset-bottom));',
    '--bh:min(calc(100cqh - 150px - env(safe-area-inset-bottom)),calc((100cqw - 440px)/1.153));--bw:calc(var(--bh)*1.153);--in:calc(var(--bw)*-.27)}',
    '.azq.ls .azq-sb{display:contents}',
    '.azq.ls .azq-bd{margin:0;grid-column:2;grid-row:1/3;width:var(--bw);height:var(--bh);aspect-ratio:auto;align-self:center}',
    '.azq.ls .azq-ban{grid-column:1;grid-row:1;justify-content:flex-start;margin-right:var(--in);position:relative;z-index:2}',
    '.azq.ls .azq-mid{grid-column:1;grid-row:2;align-self:start;justify-self:start;margin-top:8px}',
    '.azq.ls .azq-pl{grid-row:3;align-self:end;margin-top:14px}.azq.ls .azq-pl[data-pl="teri"]{grid-column:1;justify-self:start}.azq.ls .azq-pl[data-pl="miki"]{grid-column:3;justify-self:end}',
    '.azq.ls .azq-dock{grid-column:3;grid-row:1/3;align-self:start;flex:none;min-width:0;min-height:0;max-height:none;margin:0 0 0 var(--in);padding:14px;border:2px solid var(--ln);border-radius:16px;background:linear-gradient(180deg,rgba(10,37,98,.94),rgba(6,22,64,.96));transform:none!important;will-change:auto;position:relative;z-index:2}',
    '.azq.ls .azq-dock.mt{display:none}.azq.ls .azq-tb{grid-column:1/4;grid-row:4;margin:14px 0 0}',
    '.azq.ls .azq-q{font-size:19px;line-height:1.25;-webkit-line-clamp:4}.azq.ls .azq-live{min-height:0}.azq.ls .azq-live:empty{display:none}',
    '.azq.ls .azq-row{flex-wrap:wrap}.azq.ls .azq-in{flex:1 1 150px}.azq.ls .azq-btn{flex:1 1 auto}.azq.ls .azq-att .azq-btn{flex:none}',
    '.azq.ls .azq-off{top:auto;left:24px;bottom:calc(128px + env(safe-area-inset-bottom))}',
    /* jmenovky jako ve studiu: dlouhý štítek a vedle něj dlaždice s počtem polí */
    '.azq.ls .azq-pl{gap:18px}.azq.ls .azq-pl::before{left:40px;right:40px}.azq.ls .azq-pl .nm{height:52px;min-width:176px;padding:0 34px;font-size:25px;clip-path:' + plate('21px') + '}.azq.ls .azq-pl .nm::before{clip-path:' + plate('19.3px') + '}.azq.ls .azq-pl .nm::after{clip-path:' + plate('18.7px') + '}.azq.ls .azq-pl .ct{width:66px;height:57px;font-size:25px}.azq.ls .azq-ban{font-size:18px;height:36px}',

    /* ---------- telefon otočený na šířku: stejné rozložení jako na výšku, jen se dá posouvat ---------- */
    /* telefon na výšku: deska přes celou šířku displeje */
    '@container (max-width:599px){.azq:not(.ls) .azq-bd{width:calc(100% + 28px);margin:auto -14px}.azq.kb:not(.ls) .azq-bd{margin:0 -14px}}',
    '@container (max-height:470px){.azq{overflow-y:auto;-webkit-overflow-scrolling:touch}.azq-bd{flex:none;width:min(100%,400px);margin:0 auto 8px}.azq-dock{flex:none;min-height:184px;max-height:none}}',

    /* ---------- klid pro ty, kdo nechtějí pohyb ---------- */
    '@media (prefers-reduced-motion:reduce){.azq *,.azq *::before,.azq *::after{animation:none!important;transition:none!important}}',

    /* ---------- nápověda (světlý list her): jen obrázek pyramidy ---------- */
    '.azq-how svg{display:block;width:100%;max-width:280px;margin:16px auto 8px}',
    '.azq-how ul{margin:16px 0 0;padding-left:20px;font-size:14px;line-height:1.45;color:var(--muted)}.azq-how li{margin:0 0 8px}'
  ].join('');
  Z.addCss = function () {
    if (document.getElementById('azq-css')) return;
    var st = document.createElement('style'); st.id = 'azq-css'; st.textContent = Z.css; document.head.appendChild(st);
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Pyramida — deska: 28 šestiúhelníkových dlaždic v SVG (ostré na každém displeji) a jejich animace.
   Každé pole = tmavý podklad (dohromady tvoří mřížku pod pyramidou), tenký okraj, plocha, obrys výběru, kruh časomíry a číslo. Žádné SVG filtry;
   hýbe se jen transform, opacity, stroke-dashoffset a třídy. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var C = Z.core, NS = 'http://www.w3.org/2000/svg', R = 50, W = 86.6, RH = 48;
  function cx(i) { var p = C.RC[i]; return 303 + (p[1] - p[0] / 2) * W; }
  function cy(i) { return 50 + C.RC[i][0] * 75; }
  function hexPts(r) { var a = []; for (var k = 0; k < 6; k++) { var t = (-90 + 60 * k) * Math.PI / 180; a.push((r * Math.cos(t)).toFixed(1) + ',' + (r * Math.sin(t)).toFixed(1)); } return a.join(' '); }
  var HEX = hexPts(RH), FACE = hexPts(RH - 3.4), BASE = hexPts(R + 0.4), RING = hexPts(RH + 1);
  /* kruh časomíry uvnitř hraného pole: světlá dráha s tmavým obrysem, ubývající prstenec v barvě hráče, bílý střed s písmeny */
  var TD = 38, TR = 33.75, TI = 29.5, TC = 2 * Math.PI * TR;
  var FS = [0, 40, 36, 27, 21, 17], FIT = 2 * TI - 8;
  /* přechody: g = plocha, r = tenký okraj; 0 volné, 1 oranžová, 2 tyrkysová, 3 černé. Směr: d = z levého horního rohu do pravého dolního, v = shora dolů */
  var GRAD = {
    g0: ['d', [0, '#FFFFFF'], [0.5, '#FCFCFD'], [0.8, '#D8DBDF'], [1, '#868C93']], r0: ['d', [0, '#F2F4F6'], [0.5, '#C9CDD2'], [1, '#70767D']],
    g1: ['d', [0, '#FF7A00'], [0.5, '#FF9208'], [1, '#FFB424']], r1: ['d', [0, '#FFB95A'], [0.5, '#F28A10'], [1, '#D96400']],
    g2: ['v', [0, '#A9F0FB'], [0.45, '#4FBBD8'], [1, '#1D84AE']], r2: ['v', [0, '#C9F7FF'], [0.5, '#7AD6EA'], [1, '#3FA9C8']],
    g3: ['d', [0, '#7A8088'], [0.28, '#1D1F22'], [1, '#000000']], r3: ['d', [0, '#E3E6E9'], [0.5, '#9AA0A7'], [1, '#4A4F55']]
  };
  var COL = ['#FFFFFF', '#FF8A00', '#3DB4D4', '#15171A'];
  var VB = [-36, -22, 678, 588];
  /* tři strany trojúhelníku [levá, pravá, spodní]: stejně silné linky rovnoběžné s řadami polí, stejně daleko od nich a přesně na délku krajní řady */
  var SIDES = (function () {
    var d = R + 10, h = W / 2, ux = -0.5, uy = 0.866, nx = -0.866, ny = -0.5, x1 = 303, y1 = 50, x2 = 303 - 3 * W, y2 = 500;
    var L = [x1 + nx * d - ux * h, y1 + ny * d - uy * h, x2 + nx * d + ux * h, y2 + ny * d + uy * h];
    return [L, [606 - L[0], L[1], 606 - L[2], L[3]], [x2 - h, 500 + d, 606 - x2 + h, 500 + d]].map(function (l) { return l.map(function (v) { return +v.toFixed(1); }); });
  })();
  function sv(tag, at, kids) { var e = document.createElementNS(NS, tag); if (at) Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); (kids || []).forEach(function (c) { e.appendChild(c); }); return e; }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  function anim(el, kf, o) { try { return el.animate(kf, o); } catch (e) { return null; } }
  /* <defs> jako text: pro živou desku (předpona azq) i pro statické obrázky (vlastní předpona, aby se id nepletla) */
  function defsStr(pre) {
    var s = '';
    Object.keys(GRAD).forEach(function (k) {
      s += '<linearGradient id="' + pre + '-' + k + '" x1="0" y1="0" x2="' + (GRAD[k][0] === 'd' ? 1 : 0) + '" y2="1">';
      GRAD[k].slice(1).forEach(function (c) { s += '<stop offset="' + c[0] + '" stop-color="' + c[1] + '"/>'; });
      s += '</linearGradient>';
    });
    return s;
  }
  /* jedna statická dlaždice jako text (nápověda, znak v čekárně) */
  function tileStr(pre, v, x, y, mark) {
    return '<g transform="translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')"><polygon points="' + BASE + '" fill="#0E4F74"/>' +
      '<polygon points="' + HEX + '" fill="url(#' + pre + '-r' + v + ')"/><polygon points="' + FACE + '" fill="url(#' + pre + '-g' + v + ')"/>' +
      (mark ? '<polygon points="' + HEX + '" fill="none" stroke="#0B1B33" stroke-width="7" stroke-linejoin="round"/>' : '') + '</g>';
  }

  Z.board = function (host, onTap) {
    var svg = sv('svg', { viewBox: VB.join(' '), preserveAspectRatio: 'xMidYMid meet', role: 'group', 'aria-label': 'Pyramida' });
    var gs = sv('g'), gh = sv('g'), gt = sv('g');     /* strany, pole, pole vytažená navrch */
    var sides = SIDES.map(function (s, k) { var l = sv('line', { x1: s[0], y1: s[1], x2: s[2], y2: s[3], 'class': 'side', 'data-side': k }); gs.appendChild(l); return l; });
    var cells = [], cur = [], label = {}, up = {}, timers = [], openF = -1, lastOff = '';
    for (var i = 0; i < C.N; i++) (function (i) {
      var n = sv('text', { 'class': 'hx-n', y: 2 }); n.textContent = String(i + 1);
      var tp = sv('circle', { 'class': 'hx-tp', r: TR, transform: 'rotate(-90)', 'stroke-dasharray': TC.toFixed(1), 'stroke-dashoffset': 0 });
      var tm = sv('g', { 'class': 'hx-tm' }, [sv('circle', { 'class': 'hx-td', r: TD }), tp, sv('circle', { 'class': 'hx-ti', r: TI })]);
      var inn = sv('g', { 'class': 'hx-in' }, [sv('polygon', { 'class': 'hx-sh', points: BASE }), sv('polygon', { 'class': 'hx-rim', points: HEX }), sv('polygon', { 'class': 'hx-bg', points: FACE }),
        sv('polygon', { 'class': 'hx-ring', points: RING }), tm, n]);
      var fx = sv('polygon', { 'class': 'hx-fx', points: HEX });
      var g = sv('g', { 'class': 'hx', 'data-f': i, 'data-o': 0, transform: 'translate(' + cx(i).toFixed(1) + ' ' + cy(i).toFixed(1) + ')', role: 'button', 'aria-label': 'Pole ' + (i + 1) }, [fx, inn]);
      g.addEventListener('click', function () { onTap(i); });
      gh.appendChild(g); cells.push({ g: g, inn: inn, n: n, fx: fx, tp: tp, tm: tm }); cur.push(0);
    })(i);
    var defs = sv('defs'); defs.innerHTML = defsStr('azq');
    svg.appendChild(defs); svg.appendChild(gs); svg.appendChild(gh); svg.appendChild(gt);
    host.appendChild(svg);
    function later(fn, ms) { var t = setTimeout(function () { timers = timers.filter(function (x) { return x !== t; }); fn(); }, ms); timers.push(t); }
    function cls(i, v) { var g = cells[i].g; g.classList.remove('o1', 'o2', 'o3'); if (v) g.classList.add('o' + v); g.setAttribute('data-o', v); }
    /* pole navrch (zvětšené nesmí zakrýt sousedé) a zpět na své místo v pořadí */
    function lift(i, on) {
      if (!!up[i] === on) return; up[i] = on; var g = cells[i].g;
      if (on) { gt.appendChild(g); g.getBoundingClientRect(); return; }     /* přečtení = přechod zvětšení se po přesunu opravdu přehraje */
      var nx = null; for (var j = i + 1; j < C.N; j++) if (!up[j]) { nx = cells[j].g; break; }
      gh.insertBefore(g, nx);
    }
    function settle(i) { var l = cells[i].g.classList; if (!l.contains('open') && !l.contains('sel') && !l.contains('win')) lift(i, false); }
    function ripple(i, color) {
      var c = cells[i]; c.fx.style.stroke = color;
      anim(c.fx, [{ transform: 'scale(1)', opacity: 0.9 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 620, easing: 'cubic-bezier(.2,.7,.3,1)' });
    }
    /* pole několikrát problikne mezi bílou a novou dlaždicí a v nové zůstane; pak zavolá done */
    function blink(i, v, n, step, wait, done) {
      if (reduced()) { cls(i, v); return; }
      var g = cells[i].g;
      later(function () {
        cls(i, v);
        for (var k = 0; k < n; k++) (function (k) { later(function () { g.classList.add('bk'); }, (k + 0.5) * step); later(function () { g.classList.remove('bk'); }, (k + 1) * step); })(k);
        later(done, n * step);
      }, wait);
    }
    /* zisk pole: čtyři probliknutí, pak se usadí s malým poskočením a vlnou v barvě hráče */
    function capture(i, v, wait) {
      blink(i, v, 4, 170, wait, function () {
        anim(cells[i].inn, [{ transform: 'scale(1)' }, { transform: 'scale(1.2)', offset: 0.35 }, { transform: 'scale(.97)', offset: 0.75 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
        ripple(i, COL[v]);
      });
    }
    /* pole zčerná: tři probliknutí a krátký tupý dopad celé desky */
    function thud(i, wait) {
      blink(i, 3, 3, 190, wait, function () {
        anim(cells[i].inn, [{ transform: 'scale(1.14)' }, { transform: 'scale(.94)', offset: 0.45 }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' });
        anim(host, [{ transform: 'translateY(0)' }, { transform: 'translateY(6px)', offset: 0.3 }, { transform: 'translateY(-2px)', offset: 0.65 }, { transform: 'translateY(0)' }], { duration: 300, easing: 'ease-out', composite: 'add' });
      });
    }
    var api = {
      svg: svg, cells: cells,
      /* nastaví vlastníky polí; animate = přehraj změny oproti tomu, co je vidět. Právě hrané pole se nejdřív zmenší zpátky. */
      set: function (b, animate) {
        var ch = [];
        for (var i = 0; i < C.N; i++) {
          if (cur[i] === b[i]) continue;
          var wait = label[i] ? 300 : 0;
          if (animate && b[i] === 3) thud(i, wait); else if (animate && b[i]) capture(i, b[i], wait); else cls(i, b[i]);
          ch.push(i); cur[i] = b[i];
        }
        return ch;
      },
      shown: function () { return cur.slice(); },
      /* kruh v hraném poli: frac 1 → 0, urg = posledních pět vteřin */
      timer: function (frac, urg) {
        if (openF < 0) return; var c = cells[openF], o = (TC * (1 - Math.max(0, Math.min(1, frac)))).toFixed(1);
        if (o !== lastOff) { lastOff = o; c.tp.setAttribute('stroke-dashoffset', o); }
        if (c.g.classList.contains('urg') !== !!urg) c.g.classList.toggle('urg', !!urg);
      },
      /* tiknutí vteřiny v závěru: kruh krátce poskočí */
      tick: function () { if (openF >= 0 && !reduced()) anim(cells[openF].tm, [{ transform: 'scale(1.16)' }, { transform: 'scale(1)' }], { duration: 340, easing: 'cubic-bezier(.2,.8,.3,1)' }); },
      open: function (f, txt, who) {
        if (f !== openF) lastOff = '';
        openF = f;
        for (var i = 0; i < C.N; i++) {
          var on = i === f, c = cells[i], l = c.g.classList, t = on && txt ? txt : String(i + 1);
          if (c.n.textContent !== t) {
            c.n.textContent = t; c.n.removeAttribute('textLength'); c.n.removeAttribute('lengthAdjust'); c.n.style.fontSize = on ? FS[Math.min(5, t.length)] + 'px' : '';
          }
          if (on && !label[i]) {
            lift(i, true); l.add('open');
            try { if (c.n.getComputedTextLength() > FIT) { c.n.setAttribute('textLength', FIT); c.n.setAttribute('lengthAdjust', 'spacingAndGlyphs'); } } catch (e) {}
          }
          if (!on && label[i]) { l.remove('open', 'urg'); (function (i) { later(function () { settle(i); }, 280); })(i); }
          l.toggle('w1', on && who === 1); l.toggle('w2', on && who === 2);
          label[i] = on;
        }
      },
      sel: function (f, mine) {
        for (var i = 0; i < C.N; i++) {
          var l = cells[i].g.classList, a = !!mine && i === f, b = !mine && i === f;
          if (a && !l.contains('sel')) { lift(i, true); l.add('sel'); }
          else if (!a && l.contains('sel')) { l.remove('sel'); (function (i) { later(function () { settle(i); }, 220); })(i); }
          if (l.contains('sel2') !== b) l.toggle('sel2', b);
        }
      },
      dim: function (on) { host.classList.toggle('dim', !!on); },
      /* vítězná spojnice se rozsvítí pole po poli od strany ke straně; nakonec zabliká celá najednou */
      win: function (path, animate) {
        if (!path) { api.clearWin(); return; }
        var step = reduced() || !animate ? 0 : 170;
        host.setAttribute('data-win', path.cells.join(','));
        path.cells.forEach(function (i, k) {
          var go = function () {
            var c = cells[i]; lift(i, true); c.g.classList.add('win');
            if (step) anim(c.inn, [{ transform: 'scale(1)' }, { transform: 'scale(1.26)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
            path.ends.forEach(function (e, s) { if (e === i) sides[s].classList.add('lit'); });
          };
          if (step) later(go, 250 + path.at[k] * step); else go();
        });
        var total = 250 + (path.steps + 1) * step;
        var fin = function () { host.classList.add('fin'); host.setAttribute('data-win-done', '1'); };
        if (step) later(fin, total + 200); else fin();
        return total + 400;
      },
      clearWin: function () {
        host.classList.remove('fin'); host.removeAttribute('data-win'); host.removeAttribute('data-win-done');
        cells.forEach(function (c, i) { if (c.g.classList.contains('win')) { c.g.classList.remove('win'); settle(i); } }); sides.forEach(function (s) { s.classList.remove('lit'); });
      },
      reset: function () {
        timers.forEach(clearTimeout); timers = []; cells.forEach(function (c) { c.g.classList.remove('bk'); }); api.clearWin();
        for (var i = 0; i < C.N; i++) { cls(i, 0); cur[i] = 0; } api.open(-1); api.sel(-1); api.dim(false);
        timers.forEach(clearTimeout); timers = []; for (var j = 0; j < C.N; j++) settle(j);
      },
      destroy: function () { timers.forEach(clearTimeout); timers = []; }
    };
    return api;
  };
  /* malý statický obrázek pyramidy do nápovědy: stejné dlaždice, vítězná spojnice má tmavý obrys */
  Z.miniBoard = function (b, win) {
    var s = '<svg viewBox="' + VB.join(' ') + '" aria-hidden="true"><defs>' + defsStr('azqm') + '</defs>', top = '';
    SIDES.forEach(function (l) { s += '<line x1="' + l[0] + '" y1="' + l[1] + '" x2="' + l[2] + '" y2="' + l[3] + '" stroke="#0B1B33" stroke-opacity=".55" stroke-width="4" stroke-linecap="round"/>'; });
    for (var i = 0; i < C.N; i++) { var t = tileStr('azqm', b[i], cx(i), cy(i), win.indexOf(i) >= 0); if (win.indexOf(i) >= 0) top += t; else s += t; }
    return s + top + '</svg>';
  };
  /* znak hry do čekárny: tři řady dlaždic */
  Z.emblem = function () {
    var b = [0, 1, 2, 0, 2, 1], s = '<svg class="azq-emb" viewBox="160 -4 286 264" aria-hidden="true"><defs>' + defsStr('azqe') + '</defs>';
    for (var i = 0; i < 6; i++) s += tileStr('azqe', b[i], cx(i), cy(i), false);
    return s + '</svg>';
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Pyramida — obrazovka hry: jmenovky, deska, časomíra, otázky, živé spojení. Stav = view.state, vše ostatní se z něj dopočítá. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var C = Z.core, T = C.T;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  /* otázky, které už hráč viděl: v telefonu (localStorage) + na serveru přes uložené pozice her (tuk_save) */
  Z.seen = {
    get: function (role) { try { var a = JSON.parse(ls('tuk:azq:seen:' + role) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } },
    put: function (role, a) { ls('tuk:azq:seen:' + role, JSON.stringify(a.slice(-400))); },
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
  function mmss(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }

  Z.optText = function (o, stake, first, names) {
    var cats = o.cats ? o.cats.map(Z.bank.catName).filter(Boolean).join(', ') : 'Všechny';
    return [['Kategorie', cats || 'Všechny'], ['Čas', o.time + ' s na odpověď'], ['Tahy', o.rule === 'loser' ? 'Hraje soupeř toho, kdo pole získal' : 'Střídáte se'],
      ['Zápas', o.bo === 3 ? 'Na dvě vítězná kola' : 'Jedna hra'], ['Začíná', names[first]]].concat(stake ? [['Hraje se o', stake]] : []);
  };

  Z.mount = function (stage, api, view) {
    Z._el = api.ui.el;
    var ui = api.ui, el = ui.el, me = view.me, ot = view.other, names = view.names, v = view, dead = false;
    var fem = function (r) { return r === 'teri'; }, a_ = function (r) { return fem(r) ? 'a' : ''; };
    var gen = { teri: 'Teri', miki: 'Mikiho' }, dat = { teri: 'Teri', miki: 'Mikimu' };
    var now = function () { return api.now(); };
    Z.addCss(); Z.bank.load().then(function () { if (!dead) paint(); }); Z.seen.pull(me, api);

    /* ---------- DOM ---------- */
    function panel(r, right) {
      /* štítek se jménem a malá dlaždice s počtem polí; u soupeře na jejím rohu světlo přítomnosti */
      var dot = r === me ? null : el('span', 'dot'), ct = el('span', { class: 'ct', 'data-count': r, text: '0' }), nm = el('span', { class: 'nm', text: names[r] });
      var p = el('div', { class: 'azq-pl' + (right ? ' r' : ''), 'data-pl': r }, right ? [ct, nm, dot] : [nm, ct, dot]);
      return { el: p, dot: dot, ct: ct, n: -1 };
    }
    var P = { teri: panel('teri', false), miki: panel('miki', true) };
    var ms = el('div', 'ms'), mid = el('div', 'azq-mid', [ms]);
    var sb = el('div', 'azq-sb', [P.teri.el, mid, P.miki.el]);
    var banTx = el('span', 'tx'), ban = el('div', { class: 'azq-ban', 'data-ban': '' }, [banTx]);
    var bd = el('div', 'azq-bd'), board = Z.board(bd, tapField);
    var barI = el('i'), tm = el('div', 'azq-tb off', [barI]);
    var body = el('div', 'azq-body'), act = el('div', 'azq-row');
    var input = el('input', { class: 'azq-in', type: 'text', inputmode: 'text', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send', maxlength: '60', placeholder: 'Odpověď', 'aria-label': 'Tvoje odpověď' });
    var sendB = el('button', { class: 'azq-btn', text: 'Odpovědět', onclick: function () { submit(false); } });
    var inRow = el('div', { class: 'azq-row', style: 'display:none' }, [input, sendB]);
    var dock = el('div', 'azq-dock', [tm, body, inRow, act]);
    var off = el('div', { class: 'azq-off', style: 'display:none' }, [el('span')]);
    var root = el('div', { class: 'azq', 'data-azq': view.id, 'data-me': me }, [sb, ban, bd, off, dock]);
    stage.appendChild(root);
    input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); submit(false); } });
    var tyAt = 0;
    input.addEventListener('input', function () { if (Date.now() - tyAt > 700) { tyAt = Date.now(); rt.send('ty', { n: input.value.length }); } });

    /* ---------- živé spojení ---------- */
    var peerTy = 0, peerSel = -1, lastMode = '';
    var rt = Z.rt(api, view.id, me, {
      msg: function (m) {
        if (m.e === 'st' && m.g) api.apply(m.g);
        else if (m.e === 'ty') { peerTy = Date.now(); paint(); }
        else if (m.e === 'sel') { peerSel = typeof m.f === 'number' ? m.f : -1; paint(); }
      },
      change: function () { if (!dead) paint(); }
    });
    function ctx() {
      return { me: me, now: now(), names: names, bank: Z.bank.q, bankYn: Z.bank.yn, fresh: Z.bank.fresh, freshYn: Z.bank.freshYn,
        select: function (seen, cats, seed) { return C.select(Z.bank.get(), cats, seen, seed, 12); } };
    }
    function pushState() { var g = api.game(); if (g && !g._pending) rt.send('st', { g: g }); }
    function doAct(a, quiet) {
      return api.commit(function (d) { return C.act(d, a, ctx()); }, { quiet: !!quiet }).then(function (r) { if (r && !dead) pushState(); return r; }, function () { return null; });
    }
    var busy = false;
    function userAct(a) { if (busy) return Promise.resolve(null); busy = true; return doAct(a).then(function (r) { busy = false; return r; }, function () { busy = false; return null; }); }
    function hbAt() { var h = v.state.hb || {}; return h[ot] || 0; }
    function peerHere() { return rt.peerOn() || (hbAt() && now() - hbAt() < 26000); }
    function peerAway() { if (peerHere()) return 0; var a = Date.now() - rt.peerGone(); if (hbAt()) a = Math.min(a, now() - hbAt()); return Math.max(0, a); }

    /* ---------- časomíra: jedna smyčka, počítá jen ze serverových časů ve stavu ---------- */
    var tmr = null, raf = 0, lastSec = null, lastUrg = false;
    function setTimer(t0, t1, mineUrg) {
      if (!t1) { tmr = null; tm.classList.add('off'); tm.classList.remove('urg'); root.removeAttribute('data-left'); lastSec = null; lastUrg = false; return; }
      var same = tmr && tmr.t0 === t0 && tmr.t1 === t1; tmr = { t0: t0, t1: t1, mine: mineUrg };
      tm.classList.remove('off');
      if (!same) { lastSec = null; lastUrg = false; }
      if (!raf) raf = requestAnimationFrame(frame);
    }
    function frame() {
      raf = 0; if (dead || !tmr) return;
      var n = now(), left = Math.max(0, tmr.t1 - Math.max(n, tmr.t0)), frac = left / (tmr.t1 - tmr.t0), sec = Math.ceil(left / 1000);
      barI.style.transform = 'scaleX(' + frac.toFixed(4) + ')'; board.timer(n < tmr.t0 ? 1 : frac, left <= 5000);
      if (sec !== lastSec) {
        var running = n >= tmr.t0 && left > 0, u = (running && sec <= 5) || left <= 0;
        root.setAttribute('data-left', String(sec)); tm.setAttribute('aria-label', 'Zbývá ' + sec + ' s');
        if (u !== lastUrg) { lastUrg = u; tm.classList.toggle('urg', u); }
        /* posledních pět vteřin: linka i kruh v poli zčervenají a s každou vteřinou „tiknou" */
        if (running && u && lastSec !== null) { if (!reduced()) anim(tm, [{ transform: 'scaleY(2.2)' }, { transform: 'scaleY(1)' }], { duration: 320, easing: 'cubic-bezier(.2,.8,.3,1)' }); board.tick(); if (tmr.mine) api.haptic(sec <= 3 ? 22 : 12); }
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
    function btn(cls, text, fn, attrs) { var a = { class: 'azq-btn ' + cls, text: text, onclick: fn }; if (attrs) Object.keys(attrs).forEach(function (k) { a[k] = attrs[k]; }); return el('button', a); }
    function drain(node, t0, t1) {   /* ubývající proužek na tlačítku (Uznat) */
      var d = el('span', 'dr'); node.appendChild(d); var n = now(), dur = Math.max(0, t1 - n);
      if (!anim(d, [{ transform: 'scaleX(' + Math.min(1, dur / (t1 - t0)).toFixed(3) + ')' }, { transform: 'scaleX(0)' }], { duration: dur, easing: 'linear', fill: 'forwards' })) d.style.display = 'none';
    }
    var ov = null, ovKey = null;
    function overlay(key, build) {
      if (key === ovKey) return; ovKey = key; if (ov) { ov.remove(); ov = null; }
      if (!key) return; ov = build(); root.appendChild(ov);
    }
    var cd = null, cdTxt = null;
    function countdown(txt, label) {
      if (txt === null) { if (cd) { cd.remove(); cd = null; cdTxt = null; } return; }
      if (!cd) { cd = el('div', 'azq-cd', [el('div', 'n'), el('div', 'l')]); root.appendChild(cd); }
      cd.lastChild.textContent = label || '';
      if (txt !== cdTxt) {
        cdTxt = txt; var n = cd.firstChild; n.textContent = txt; n.classList.toggle('w', txt.length > 2); cd.setAttribute('data-cd', txt);
        if (!reduced()) anim(n, [{ transform: 'scale(1.6)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' });
        api.haptic(txt.length > 2 ? 30 : 10);
      }
    }
    function optList(s) {
      var dl = el('dl', 'azq-opts');
      Z.optText(s.opt, api.stake, s.first, names).forEach(function (r) { dl.appendChild(el('dt', null, r[0])); dl.appendChild(el('dd', null, r[1])); });
      return dl;
    }
    function presLine() { var on = peerHere(); return el('div', { class: 'azq-pres', 'data-pres': on ? 'on' : 'off' }, [el('span', 'dot' + (on ? ' on' : '')), names[ot] + (on ? ' je tady' : ' tu teď není')]); }
    function card(kids) { var e = el('div'); e.innerHTML = Z.emblem(); return el('div', 'azq-ov', [el('div', 'azq-card', [e.firstChild].concat(kids))]); }
    function row(kids) { return el('div', 'azq-row', kids); }

    /* ---------- akce hráče ---------- */
    var sf = -1, sentKey = null, firstDone = false, E = null;
    function tapField(f) {
      if (!E || E.p.k !== 'pick' || v.done) return;
      if (E.p.who !== me) { api.toast('Teď vybírá ' + names[ot] + '.'); return; }
      if (now() < E.p.t0) return;
      var val = E.b[f];
      if (val === 1 || val === 2) { api.toast('Tohle pole už je obsazené.'); return; }
      if (val === 3 && E.yi >= E.yn.length) { api.toast('Náhradní otázky došly, černá pole už hrát nejdou.'); return; }
      if (sf === f) { confirmPick(); return; }
      sf = f; api.haptic(8); rt.send('sel', { f: f }); paint();
    }
    function confirmPick() {
      if (sf < 0 || busy || !E || E.p.k !== 'pick' || E.p.who !== me) return;
      var f = sf, free = E.b[f] === 0; api.haptic(14);
      if (free) { input.value = ''; inRow.style.display = 'flex'; try { input.focus({ preventScroll: true }); } catch (e) {} }   /* klávesnice naskočí rovnou s otázkou */
      userAct({ t: 'pick', f: f }).then(function (r) { sf = -1; rt.send('sel', { f: -1 }); if (!r) { try { input.blur(); } catch (e) {} } paint(); });
    }
    function submit(auto) {
      if (!E || (E.p.k !== 'ans' && E.p.k !== 'ans2') || E.p.who !== me) return;
      var x = input.value.trim(), key = E.p.k + E.p.f + ':' + v.state.r;
      if (!x) { if (!auto) { anim(input, [{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 220 }); } return; }
      if (sentKey === key) return; sentKey = key;
      try { input.blur(); } catch (e) {}
      doAct({ t: 'answer', f: E.p.f, x: x, grace: auto ? 500 : 0 }, auto).then(function (r) { if (!r) sentKey = null; input.value = ''; });
    }

    /* ---------- vykreslení ---------- */
    var shownR = -1, lastK = '', winShown = '', cheered = false, reported = {};
    function paint() {
      if (dead) return;
      var s = v.state, n = now(); E = C.eff(C.clone(s), n, T.GRACE);
      var p = E.p, k = p.k, mine = p.who === me, b = E.b, f = typeof p.f === 'number' ? p.f : -1;
      /* skóre */
      ['teri', 'miki'].forEach(function (r) {
        var c = C.count(b, C.ROLE[r]), pp = P[r];
        if (c !== pp.n) { if (pp.n >= 0 && firstDone && !reduced()) anim(pp.ct, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 460, delay: 900, easing: 'cubic-bezier(.2,.8,.3,1)' }); pp.n = c; pp.ct.textContent = String(c); }
        var turn = (k === 'pick' || k === 'ans' || k === 'ans2' || k === 'offer' || k === 'yn') && !(k === 'pick' && n < p.t0), on = turn && p.who === r;
        pp.el.classList.toggle('on', on); pp.el.classList.toggle('off', turn && !on);
        var here = r === me ? true : peerHere(); if (pp.dot) { pp.dot.className = 'dot' + (here ? ' on' : ''); pp.dot.setAttribute('aria-label', here ? 'je tady' : 'není tady'); }
        pp.el.setAttribute('data-here', here ? '1' : '0');
      });
      var w = C.matchScore(E), msT = E.opt.bo === 3 ? (w.teri + ' : ' + w.miki) : '';
      if (ms.textContent !== msT) ms.textContent = msT;
      /* deska */
      if (shownR !== E.r) { board.reset(); board.set(b, false); shownR = E.r; winShown = ''; }
      else board.set(b, firstDone);
      var lab = null;
      if (k === 'ans' || k === 'ans2' || k === 'offer') lab = String(p.q.init || '').replace(/[.\s…_]/g, '').slice(0, 5) || '?'; else if (k === 'yn') lab = '?';
      board.open(lab ? f : -1, lab, p.who === 'miki' ? 2 : 1);
      board.dim(k === 'offer');
      board.sel(k === 'pick' ? (mine ? sf : peerSel) : -1, mine);
      if (k !== 'pick') { sf = -1; peerSel = -1; }
      if (p.q && p.q.id) Z.seen.add(me, p.q.id, api);
      /* fáze */
      var banT = '', cdN = null, cdL = '', ovK = null, ovB = null, pos = String(f + 1);
      if (k === 'invite' || k === 'ready' || k === 'declined') {
        setTimer(0, 0); setBody('idle', function () { return {}; });
        var here = peerHere();
        ovK = k + '|' + (here ? 1 : 0) + '|' + (Z.bank.get().sample ? 's' : 'b');
        ovB = function () {
          if (k === 'invite' && s.by === me) return card([el('h3', null, 'Čekám na ' + gen[ot]), optList(s), presLine(), row([cancelBtn('Zrušit výzvu')])]);
          if (k === 'invite') return card([el('h3', null, names[ot] + ' tě vyzývá'), optList(s), presLine(),
            row([btn('f', 'Přijmout', accept, { 'data-act': 'accept' }), btn('gh', 'Teď ne', function () { userAct({ t: 'decline' }); }, { 'data-act': 'decline' })])]);
          if (k === 'ready') return card([el('h3', null, here ? 'Začínáme' : 'Čekám na ' + gen[ot]), presLine()]);
          return card([el('h3', null, s.by === me ? names[ot] + ' teď nemůže' : 'Výzvu jsi odmítl' + a_(me)), row([s.by === me ? cancelBtn('Zrušit hru') : btn('gh f', 'Zpět do her', api.close)])]);
        };
      } else if (k === 'pick') {
        setTimer(0, 0);
        if (n < p.t0) {
          var left = p.t0 - n;
          if (p.prev !== undefined && left > T.COUNT) { cdN = w.teri + ' : ' + w.miki; cdL = (p.prev === 'draw' ? 'Kolo skončilo remízou' : 'Kolo získává ' + names[p.prev]) + ' · ' + (E.r + 1) + '. kolo'; }
          else { cdN = left <= 320 ? 'Start' : String(Math.min(3, Math.max(1, Math.ceil((left - 320) / 1160)))); cdL = mine ? 'Začínáš ty' : 'Začíná ' + names[p.who]; }
          setBody('cd', function () { return {}; });
        } else if (mine) {
          banT = 'Vybíráš pole';
          setBody('pick|me|' + sf, function () { return sf < 0 ? {} : { act: [btn('f', 'Hrát pole ' + (sf + 1) + (b[sf] === 3 ? ' · ano/ne' : ''), confirmPick, { 'data-act': 'go' })] }; });
        } else {
          banT = names[ot] + ' vybírá pole';
          setBody('pick|ot', function () { return {}; });
        }
      } else if (k === 'ans' || k === 'ans2') {
        banT = (mine ? 'Odpovídáš ty' : 'Odpovídá ' + names[p.who]) + (k === 'ans2' ? ' · druhá šance' : '');
        setTimer(p.t, p.t + C.ansMs(E), mine);
        var typing = !mine && Date.now() - peerTy < 2400;
        setBody(k + '|' + f + '|' + E.r + '|' + (mine ? 'm' : 'o'), function () {
          return { body: [el('div', { class: 'azq-q', 'data-q': p.q.id, text: p.q.q }), el('div', { class: 'azq-ini', 'data-init': '', text: p.q.init }), mine ? null : el('div', { class: 'azq-live', 'data-live': '' })] };
        });
        var lv = body.querySelector('[data-live]'); if (lv) { var lt = typing ? names[ot] + ' píše…' : ''; if (lv.textContent !== lt) lv.textContent = lt; }
        /* automatické odeslání rozepsané odpovědi těsně před koncem */
        if (mine && s.p.k === k && n >= p.t + C.ansMs(E) - 140 && input.value.trim()) submit(true);
      } else if (k === 'offer') {
        var a0 = p.att[0], why = a0.to ? names[a0.w] + ' to nestihl' + a_(a0.w) : names[a0.w] + ': „' + a0.x + '" je špatně';
        banT = mine ? 'Chceš odpovídat?' : names[p.who] + ' se rozhoduje';
        setTimer(p.t, p.t + T.OFFER, mine);
        setBody('offer|' + f + '|' + E.r + '|' + (mine ? 'm' : 'o'), function () {
          var base = [el('div', { class: 'azq-q', text: p.q.q }), el('div', 'azq-ini', p.q.init), el('div', { class: 'azq-sm', 'data-said': '' }, why)];
          if (!mine) return { body: base };
          return { body: base, act: [btn('f', 'Odpovím', function () { inRow.style.display = 'flex'; act.style.display = 'none'; input.value = ''; try { input.focus({ preventScroll: true }); } catch (e) {} userAct({ t: 'offer', f: f, yes: true }).then(function (r) { if (!r) { try { input.blur(); } catch (e) {} } }); }, { 'data-act': 'yes' }),
            btn('gh', 'Ne', function () { userAct({ t: 'offer', f: f, yes: false }); }, { 'data-act': 'no' }),
            a0.x ? btn('gh', 'Uznat', function () { userAct({ t: 'over', i: 0 }); }, { 'data-act': 'over0', 'aria-label': 'Uznat odpověď: ' + a0.x }) : null] };
        });
      } else if (k === 'yn') {
        banT = (mine ? 'Odpovídáš ty' : 'Odpovídá ' + names[p.who]) + ' · ano, nebo ne';
        setTimer(p.t, p.t + T.YN, mine);
        setBody('yn|' + f + '|' + E.r + '|' + (mine ? 'm' : 'o'), function () {
          var q = [el('div', { class: 'azq-q', 'data-q': p.q.id, text: p.q.q })];
          if (!mine) return { body: q };
          return { body: q, act: [btn('wt f', 'Ano', function () { userAct({ t: 'yn', f: f, yes: true }); }, { 'data-act': 'yn1' }), btn('wt f', 'Ne', function () { userAct({ t: 'yn', f: f, yes: false }); }, { 'data-act': 'yn0' })] };
        });
      } else if (k === 'res') {
        setTimer(0, 0);
        banT = p.o ? 'Pole ' + pos + ' má ' + names[p.o] : 'Pole ' + pos + ' zčernalo';
        var ovs = p.att.map(function (a) { return a.ov ? 1 : 0; }).join('');
        if (firstDone && lastK !== 'res' + f + ovs) api.haptic(p.o === me ? 30 : 14);
        setBody('res|' + f + '|' + E.r + '|' + ovs + '|' + (reported[p.q.id] ? 1 : 0), function () {
          var rows = [];
          if (p.kind === 'yn') {
            var a = p.att[0];
            rows.push(el('div', { class: 'azq-big', 'data-answer': '' }, p.q.a ? 'Ano' : 'Ne'));
            if (p.q.note) rows.push(el('div', 'azq-sm', p.q.note));
            rows.push(attRow(a, -1, a.to ? names[a.w] + ' to nestihl' + a_(a.w) : names[a.w] + ': ' + a.x));
          } else {
            rows.push(el('div', { class: 'azq-big', 'data-answer': '' }, p.q.a));
            p.att.forEach(function (a, i) { rows.push(attRow(a, i, a.x ? null : names[a.w] + ' to nestihl' + a_(a.w))); });
            if (p.said === 0) rows.push(el('div', 'azq-sm', names[C.other(p.att[0].w)] + ' odpovídat nechtěl' + a_(C.other(p.att[0].w))));
          }
          rows.push(reported[p.q.id] ? el('span', { class: 'azq-link done', text: 'Nahlášeno' }) : el('button', { class: 'azq-link', 'data-act': 'report', text: 'Nahlásit chybu', onclick: function () { reported[p.q.id] = 1; doAct({ t: 'report', id: p.q.id }, true); paint(); } }));
          return { body: rows };
        });
      } else if (k === 'end' || k === 'done') {
        setTimer(0, 0);
        var rw = k === 'done' ? p.last : p.w, how = p.how, tc = C.count(b, 1), mc = C.count(b, 2);
        banT = rw === 'draw' ? 'Stejně polí' : (how === 'spoj' ? names[rw] + ' spojil' + a_(rw) + ' tři strany' : 'Víc polí má ' + names[rw]);
        var wk = E.r + ':' + rw;
        if (winShown !== wk) { winShown = wk; if (how === 'spoj' && rw !== 'draw') board.win(C.winPath(b, C.ROLE[rw]), firstDone && k === 'end'); if (k === 'end' && firstDone) api.haptic(40); }
        if (k === 'end') setBody('end|' + wk, function () { return {}; });
        else {
          var mw = p.w, re = rematchGame();
          if (mw === me && firstDone && !cheered && lastK === 'end') { cheered = true; api.confetti(); }
          setBody('done|' + (re ? re.id : ''), function () {
            var head = mw === 'draw' ? 'Remíza' : (mw === me ? 'Vyhrál' + a_(me) + ' jsi' : names[mw] + ' vyhrál' + a_(mw));
            var sub = (E.opt.bo === 3 ? 'Na kola ' + w.teri + ' : ' + w.miki : 'Pole ' + tc + ' : ' + mc) + (api.stake ? ' · ' + (mw === 'draw' ? 'sázka „' + api.stake + '" propadá' : names[C.other(mw)] + ' dluží ' + dat[mw] + ': ' + api.stake) : '');
            return { body: [el('div', { class: 'azq-big', 'data-result': mw, text: head }), el('div', 'azq-sm', sub + (re ? ' · ' + names[ot] + ' chce odvetu' : ''))],
              act: [re ? btn('f', 'Přijmout odvetu', function () { ls('tuk:azq:auto:' + re.id, '1'); api.open(re.id); }, { 'data-act': 'rematch-ok' })
                : btn('f', 'Odveta', function (ev) { ev.currentTarget.setAttribute('disabled', ''); api.rematch(mw === 'draw' ? C.other(s.first) : C.other(mw), s.opt); }, { 'data-act': 'rematch' }),
                btn('gh', 'Zpět do her', api.close)] };
          });
        }
      }
      overlay(ovK, ovB); countdown(cdN, cdL);
      if (banTx.textContent !== banT) { banTx.textContent = banT; ban.setAttribute('data-ban', k); }
      /* okno pro odpověď */
      var wantIn = (k === 'ans' || k === 'ans2') && mine;
      if (wantIn) { if (inRow.style.display === 'none') { input.value = ''; inRow.style.display = 'flex'; } }
      else if (!(busy && inRow.style.display !== 'none')) { if (inRow.style.display !== 'none') { inRow.style.display = 'none'; try { input.blur(); } catch (e) {} } }
      /* hlášky o spojení */
      var offT = '', away = peerAway();
      if (navigator.onLine === false) offT = 'Jsi offline, zkouším se připojit…';
      else if (!v.done && k !== 'invite' && k !== 'ready' && k !== 'declined' && away > 4000) offT = names[ot] + ' se odpojil' + a_(ot) + ', čekám…' + (k === 'pick' && !mine && n >= p.t0 ? ' Tah propadne za ' + mmss(T.ABSENT - away) : '');
      else if (k === 'pick' && p.skipped && n - p.t0 < 6000) offT = p.skipped === me ? 'Byl' + a_(me) + ' jsi dlouho pryč, tah propadl.' : names[p.skipped] + ' byl' + a_(p.skipped) + ' dlouho pryč, tah propadl.';
      if (off.firstChild.textContent !== offT) off.firstChild.textContent = offT; off.style.display = offT ? 'block' : 'none'; root.setAttribute('data-off', offT ? '1' : '0');
      root.setAttribute('data-ph', k); root.setAttribute('data-who', p.who || ''); root.setAttribute('data-rt', rt.mode()); root.setAttribute('data-board', b.join(''));
      lastK = k === 'res' ? 'res' + f + p.att.map(function (a) { return a.ov ? 1 : 0; }).join('') : k;
      dock.classList.toggle('mt', !body.firstChild && !act.firstChild && inRow.style.display === 'none');
      firstDone = true; fitKb();
    }
    function attRow(a, i, plain) {
      var okk = a.ok || a.ov, canOv = i >= 0 && !okk && a.x && a.w !== me && E.p.k === 'res' && now() < E.p.t + T.OVER;
      var r = el('div', 'azq-att', [el('span', { class: 'mk ' + (okk ? 'ok' : 'no'), text: okk ? '✓' : '✗' }),
        el('span', 'tx', plain ? plain : [names[a.w] + ': ' + a.x + (a.ov ? ' · uznáno' : '')])]);
      if (canOv) { var b = el('button', { class: 'azq-btn gh', 'data-act': 'over' + i, text: 'Uznat', onclick: function () { userAct({ t: 'over', i: i }); } }); drain(b, E.p.t, E.p.t + T.OVER); r.appendChild(b); setTimeout(function () { if (b.parentNode) b.remove(); }, Math.max(0, E.p.t + T.OVER - now())); }
      return r;
    }
    function cancelBtn(text) {
      var b = btn('gh f', text, function () { if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Opravdu? Ťukni znovu'; return; } api.cancel(); }, null);
      return b;
    }
    function accept() {
      if (busy) return;
      Z.bank.load().then(function () { return userAct({ t: 'accept', seen: Z.seen.get(me).slice(-260), seed: (Math.random() * 4294967296) >>> 0 }); });
    }
    function rematchGame() {
      /* odveta je jen výzva založená po téhle hře, ne stará nepřijatá */
      var cur = api.game(), t0 = cur ? Date.parse(cur.created_at) || 0 : 0;
      var gs = (api.games ? api.games() : []).filter(function (g) { return g.kind === 'azq' && g.id !== v.id && !(Date.parse(g.created_at) < t0) && g.by === ot && g.state && g.state.p && g.state.p.k === 'invite'; });
      return gs[0] || null;
    }

    /* ---------- klávesnice: otázka, čas i okno zůstanou vidět nad ní ---------- */
    /* iPad na šířku: deska uprostřed, jmenovky dole po stranách, otázka vpravo nahoře, časomíra dole přes celou šířku; telefon má vždy rozložení na výšku */
    var wide = false;
    function lay() { var w = G.innerWidth > G.innerHeight && G.innerHeight >= 600 && G.innerWidth >= 900; if (w === wide) return; wide = w; root.classList.toggle('ls', w); if (w) root.appendChild(tm); else dock.insertBefore(tm, dock.firstChild); }
    function fitKb() {
      lay();
      var vv = Z._vv || G.visualViewport, shift = 0, sc = 1, r = root.getBoundingClientRect();
      if (vv && !wide) shift = Math.max(0, Math.round((r.bottom - 16) - (vv.offsetTop + vv.height - 8)));
      if (shift < 40) shift = 0;
      /* na šířku se nic neposouvá (otázka je nahoře); pyramida se jen zmenší do místa nad klávesnicí */
      if (vv && wide && r.bottom - (vv.offsetTop + vv.height) > 60) sc = Math.max(0.3, Math.min(1, (vv.offsetTop + vv.height - 6 - bd.getBoundingClientRect().top) / bd.offsetHeight));
      var cur = dock._shift || 0, csc = dock._sc || 1; if (cur === shift && shift === 0 && csc === sc && sc === 1) return;
      dock._shift = shift; dock._sc = sc; root.classList.toggle('kb', !!shift); dock.style.transform = shift ? 'translateY(' + (-shift) + 'px)' : '';
      if (shift) {     /* pyramida se zmenší do místa, které nad otázkou zbylo */
        var top = bd.getBoundingClientRect().top, avail = tm.getBoundingClientRect().top - top - 16, h = bd.offsetHeight; sc = Math.max(0.2, Math.min(1, avail / h));
        bd.style.transform = 'scale(' + sc.toFixed(3) + ')'; bd.style.visibility = avail < 72 ? 'hidden' : '';
      } else { bd.style.transform = sc < 1 ? 'scale(' + sc.toFixed(3) + ')' : ''; bd.style.visibility = ''; }
      root.setAttribute('data-kb', String(shift));
    }
    var vvT = G.visualViewport; Z._fit = fitKb;
    if (vvT) { vvT.addEventListener('resize', fitKb); vvT.addEventListener('scroll', fitKb); }
    window.addEventListener('resize', fitKb); lay();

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
      if (s.p.k === 'invite' && s.by !== me && ls('tuk:azq:auto:' + v.id) === '1') { ls('tuk:azq:auto:' + v.id, '0'); accept(); }
      if (p.k === 'ready' && peerHere() && (s.by === me || n - p.t > 3500) && once('start', 2500)) doAct({ t: 'start' }, true);
      if (p.k === 'end' && n >= p.t + T.END) {
        var lead = p.w === 'draw' ? 'teri' : p.w;
        if ((lead === me || n >= p.t + T.END + 3500) && once('final', 3000)) Z.bank.load().then(function () { doAct({ t: 'final', seed: (Math.random() * 4294967296) >>> 0 }, true); });
      }
      if (p.k === 'pick' && p.who === ot && n >= p.t0 && peerAway() > T.ABSENT && once('skip', 4000)) doAct({ t: 'skip' }, true);
    }
    var iv = setInterval(tick, 250);
    function onVis() { if (document.visibilityState === 'visible') { api.refresh(true); paint(); } }
    document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onVis); window.addEventListener('offline', paint);
    paint();
    return {
      update: function (nv) { v = nv; paint(); },
      destroy: function () {
        dead = true; window.removeEventListener('resize', fitKb); clearInterval(iv); cancelAnimationFrame(raf); rt.destroy(); board.destroy();
        document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onVis); window.removeEventListener('offline', paint); window.removeEventListener('resize', fitKb);
        if (vvT) { vvT.removeEventListener('resize', fitKb); vvT.removeEventListener('scroll', fitKb); }
      },
      _rt: rt
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Pyramida — registrace do her: dlaždice v lobby, nastavení výzvy, nápověda. */
(function (G) {
  'use strict';
  var Z = G.TukAZQ = G.TukAZQ || {};
  var C = Z.core;
  if (typeof document === 'undefined' || !G.TukGames) return;
  var RULES = 'Kvíz naživo pro vás dva. Kdo je na tahu, vybere pole a dostane otázku s prvními písmeny odpovědi.\n' +
    'Správně = pole je tvoje. Špatně nebo pozdě = šanci dostane ten druhý. Když neodpoví nikdo, pole zčerná.\n' +
    'Černé pole jde hrát znovu: náhradní otázka ano/ne. Správně je tvoje, špatně ho získá soupeř.\n' +
    'Vyhrává, kdo první spojí svými poli všechny tři strany pyramidy (roh patří k oběma stranám).';
  Z.howto = function (el) {
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet azq-how');
    var b = []; for (var i = 0; i < C.N; i++) b.push(0);
    var win = [7, 8, 9, 10, 13, 18, 24].map(function (n) { return n - 1; }); win.forEach(function (i) { b[i] = 1; });
    [5, 12, 14, 17, 19, 26].forEach(function (n) { b[n - 1] = 2; }); [3, 23].forEach(function (n) { b[n - 1] = 3; });
    var pic = el('div'); pic.innerHTML = Z.miniBoard(b, win);
    sh.appendChild(el('div', { class: 'h-title', text: 'Jak se hraje Pyramida' }));
    sh.appendChild(pic);
    sh.appendChild(el('div', { style: 'font-size:13px;color:var(--muted);text-align:center;line-height:1.35', text: 'Oranžová spojila levou, pravou i spodní stranu — vyhrává.' }));
    var ul = el('ul');
    ['Kdo je na tahu, ťukne na pole a potvrdí. Otázku vidíte oba, v poli svítí první písmena odpovědi.',
      'Odpověď napiš, než doběhne čas. Na háčky, čárky a malý překlep se nehraje.',
      'Špatně nebo pozdě? Soupeř dostane nabídku „Chceš odpovídat?". Když neuspěje ani on, pole zčerná.',
      'Černé pole = náhradní otázka ano/ne. Správně je tvoje, špatně připadne soupeři.',
      'Vyhrává, kdo první propojí všechny tři strany. Rohové pole se počítá ke dvěma stranám.',
      'Appka odpověď neuznala, i když byla dobře? Ten druhý má pár vteřin na tlačítko „Uznat".'].forEach(function (t) { ul.appendChild(el('li', null, t)); });
    sh.appendChild(ul);
    sh.appendChild(el('button', { class: 'h-btn dark', style: 'width:100%;margin-top:16px', text: 'Rozumím', onclick: function () { bg.remove(); } }));
    bg.appendChild(sh); document.body.appendChild(bg);
  };
  G.TukGames.register({
    id: 'azq', name: 'Pyramida', icon: '🔺', live: true,
    blurb: 'Kvíz naživo: odpovídej a spoj tři strany pyramidy.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, c.opts, Z.seen.get(c.me).slice(-260)); },
    firstTurn: function () { return 'both'; },
    /* nastavení výzvy: kategorie, čas na odpověď, kdo je na tahu, délka zápasu */
    options: function (x) {
      var el = x.el, o = { time: 20, rule: 'alt', bo: 1 }, offCats = {}, box = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px', 'data-azq-cats': '' });
      function cats() { return (Z.bank.get().categories || []); }
      function draw() {
        box.textContent = '';
        cats().forEach(function (c) {
          box.appendChild(el('button', { class: 'h-chip' + (offCats[c.id] ? '' : ' on'), text: c.name, 'data-cat': c.id, onclick: function () {
            var on = cats().filter(function (k) { return !offCats[k.id]; });
            if (!offCats[c.id] && on.length <= 1) return;       /* aspoň jedna kategorie musí zůstat */
            offCats[c.id] = !offCats[c.id]; draw();
          } }));
        });
      }
      draw(); Z.bank.load().then(draw);
      x.sheet.appendChild(el('div', { class: 'h-sec', text: 'Okruhy otázek' })); x.sheet.appendChild(box);
      x.sheet.appendChild(el('div', { class: 'h-sec', text: 'Čas na odpověď' }));
      x.sheet.appendChild(x.chips([[15, '15 s'], [20, '20 s'], [30, '30 s']], function () { return o.time; }, function (v) { o.time = v; }));
      x.sheet.appendChild(el('div', { class: 'h-sec', text: 'Kdo je na tahu' }));
      x.sheet.appendChild(x.chips([['alt', 'Střídáme se'], ['loser', 'Soupeř toho, kdo získal pole']], function () { return o.rule; }, function (v) { o.rule = v; }));
      x.sheet.appendChild(el('div', { class: 'h-sec', text: 'Zápas' }));
      x.sheet.appendChild(x.chips([[1, 'Jedna hra'], [3, 'Na dvě vítězná']], function () { return o.bo; }, function (v) { o.bo = v; }));
      return { get: function () { var on = cats().filter(function (c) { return !offCats[c.id]; }).map(function (c) { return c.id; }); return { cats: on.length === cats().length ? null : on, time: o.time, rule: o.rule, bo: o.bo }; } };
    },
    help: function (el) { Z.howto(el); },
    mount: function (stage, api, view) { return Z.mount(stage, api, view); }
  });
})(typeof window !== 'undefined' ? window : globalThis);
