/* Souboje (duel) — jádro: seznam soubojů, obsah ze semínka, porovnání výsledků, stavový automat.
   Čisté funkce bez DOM (testuje se v node: tduel_unit.js). Stav je JSON, časy jsou v ms „serverového" času.
   Fáze (s.p.k): invite → ready → [round → res]×7 (→ rozstřel) → end → done. Round = úvodní karta do p.t0, pak hra p.t0 … p.t0+D.
   O kole rozhoduje jen výsledek naměřený v telefonu hráče, nikdy pořadí, v jakém dorazil na server. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var T = { FIRST: 5600, INTRO: 4600, GRACE: 3200, RES: 4600, END: 900 };
  var ROUNDS = 7;
  function other(r) { return r === 'miki' ? 'teri' : 'miki'; }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function hash(x) { var h = 2166136261; x = String(x); for (var i = 0; i < x.length; i++) { h ^= x.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rng(seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function shuffle(a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function int(r, a, b) { return a + Math.floor(r() * (b - a + 1)); }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function sec(ms, d) { return (Math.abs(ms) / 1000).toFixed(d === undefined ? 1 : d).replace('.', ','); }
  function dec(x, d) { return Number(x).toFixed(d).replace('.', ','); }
  function plural(n, a, b, c) { return n === 1 ? a : (n >= 2 && n <= 4 ? b : c); }

  /* ---------- souboje ----------
     D = délka hry v ms, low = vyhrává menší x (jinak větší); při shodě x rozhoduje menší y.
     Závody (race): x = čas v ms i s trestnými vteřinami; kdo nedokončil, je vždy za tím, kdo dokončil. */
  var LEFT = 100000;
  function race(n, m, ms, bad) { return { x: (m - n) * LEFT + Math.round(ms), y: 0, n: n, m: m, e: bad || 0 }; }
  function showRace(r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : r.n + ' z ' + r.m; }
  function noteRace(r) { return r.n < r.m ? 'nestihnuto' : (r.e ? r.e + ' ' + plural(r.e, 'chyba', 'chyby', 'chyb') : 'bez chyby'); }
  var D = {}, IDS = [];
  function def(id, o) { o.id = id; D[id] = o; IDS.push(id); }

  def('lampa', { name: 'Lampička', cat: 'ruka', D: 13000, low: true, rule: 'Jakmile se lampa rozsvítí, ťukni. Třikrát.', tip: 'Kdo ťukne dřív, dostane za pokus celou vteřinu.',
    MAX: 1000,
    gen: function (r) { var at = [], t = 1100 + r() * 2200; for (var i = 0; i < 3; i++) { at.push(Math.round(t)); t += 1000 + 900 + r() * 1900; } return { at: at }; },
    show: function (r) { return Math.round(r.x / 3) + ' ms'; }, note: function (r) { return r.e ? r.e + '× předčasně' : 'průměr ze tří'; } });

  def('rucicka', { name: 'Ručička', cat: 'cit', D: 15000, low: true, rule: 'Zastav ručičku co nejblíž u značky.', tip: 'Tři pokusy, pokaždé rychleji.',
    MISS: 900,
    gen: function (r) { return { a: [0.55, 0.74, 0.96].map(function (v) { return { v: v, g: Math.round((0.14 + r() * 0.72) * 1000) / 1000, s: r() < 0.5 ? 0 : 1 }; }) }; },
    show: function (r) { return dec(r.x / 10, 1) + '°'; }, note: function () { return 'odchylka celkem'; } });

  def('stopky', { name: 'Stopky v hlavě', cat: 'cit', D: 14000, low: true, rule: 'Zastav stopky přesně v zadaném čase.', tip: 'Číslice po chvíli zmizí. Počítej dál.',
    MISS: 9999, HIDE: 1900,
    gen: function (r) { return { n: int(r, 10, 18) * 500 }; },
    show: function (r) { return r.x >= 9999 ? 'nic' : sec(r.x, 2) + ' s'; }, note: function (r) { return r.x >= 9999 ? 'nezastaveno' : 'vedle, ' + (r.v < 0 ? 'moc brzy' : (r.v > 0 ? 'moc pozdě' : 'přesně')); } });

  def('kolik', { name: 'Kolik jich je?', cat: 'oko', D: 18000, low: true, rule: 'Spočítej je a ťukni na správné číslo.', tip: 'Tři obrázky. Chyba stojí 3 vteřiny.',
    PEN: 3000,
    gen: function (r) {
      return { q: [0, 1, 2].map(function (k) {
        var n = k === 0 ? int(r, 6, 9) : int(r, 7, 11), ex = k === 0 ? 0 : int(r, 5, 8), cells = [], i, two = shuffle([0, 1, 2], r);
        for (i = 0; i < 30; i++) cells.push(i); shuffle(cells, r);
        var it = []; for (i = 0; i < n + ex; i++) it.push([cells[i], i < n ? two[0] : two[1], Math.round((r() - 0.5) * 60) / 100, Math.round((r() - 0.5) * 60) / 100, int(r, 0, 11) * 30]);
        var lo = n - int(r, 0, 3), o = [lo, lo + 1, lo + 2, lo + 3];
        return { it: shuffle(it, r), n: n, c: two[0], mix: ex > 0 ? 1 : 0, o: o };
      }) };
    }, show: showRace, note: noteRace });

  def('jiny', { name: 'Kdo je jiný', cat: 'oko', D: 18000, low: true, rule: 'Jeden se liší. Najdi ho.', tip: 'Pět obrázků. Chyba stojí 2 vteřiny.',
    PEN: 2000,
    gen: function (r) {
      var kinds = shuffle(['hrnek', 'dum', 'houba', 'list', 'ryba', 'svicka'], r), size = [3, 3, 4, 4, 5];
      return { q: size.map(function (s, i) { return { k: kinds[i], s: s, i: int(r, 0, s * s - 1) }; }) };
    }, show: showRace, note: noteRace });

  def('ozvena', { name: 'Ozvěna', cat: 'hlava', D: 20000, low: true, rule: 'Zapamatuj si pořadí a zopakuj ho.', tip: 'Řada roste od tří do pěti. Po chybě ji uvidíš znovu.',
    LV: [3, 4, 5],
    gen: function (r) { var a = []; while (a.length < 5) { var v = int(r, 0, 3); if (a.length && a[a.length - 1] === v) continue; a.push(v); } return { a: a }; },
    show: function (r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : (r.n ? 'řada ' + D.ozvena.LV[r.n - 1] : 'nic'); }, note: function (r) { return r.n >= r.m ? 'celé hotovo' : 'nejdelší zopakovaná'; } });

  def('poradi', { name: 'Popořadě', cat: 'hlava', D: 20000, low: true, rule: 'Ťukej na čísla od nejmenšího po největší.', tip: 'Chyba stojí 1 vteřinu.',
    PEN: 1000,
    gen: function (r) { var a = [], v; while (a.length < 12) { v = int(r, 1, 79); if (a.indexOf(v) < 0) a.push(v); } return { a: a }; },
    show: showRace, note: noteRace });

  def('barvy', { name: 'Barva, ne slovo', cat: 'oko', D: 17000, low: true, rule: 'Ťukni na barvu, kterou je slovo napsané.', tip: 'Co slovo říká, neposlouchej. Chyba stojí 1,5 vteřiny.',
    PEN: 1500,
    gen: function (r) { var q = [], pc = -1; while (q.length < 9) { var w = int(r, 0, 3), c = int(r, 0, 3); if (c === pc || (w === c && r() < 0.85)) continue; pc = c; q.push([w, c]); } return { q: q, o: shuffle([0, 1, 2, 3], r) }; },
    show: showRace, note: noteRace });

  def('lano', { name: 'Přetahovaná', cat: 'ruka', D: 14600, low: false, rule: 'Ťukej přesně do rytmu a táhni lano.', tip: 'Zabírá jen přesný úder. Mimo rytmus síla ubývá.',
    WIN: 190, OFF: 25,
    gen: function (r) { var b = [], t = 1300, a = 640 + r() * 60, z = 430 + r() * 30, i = 0; while (t < 13600) { b.push(Math.round(t)); t += a + (z - a) * Math.min(1, i / 18); i++; } return { b: b }; },
    show: function (r) { return String(r.x); }, note: function (r) { return 'síla · ' + r.n + ' z ' + r.m + ' úderů'; } });

  def('pocty', { name: 'Rychlé počty', cat: 'hlava', D: 20000, low: true, rule: 'Spočítej příklad a ťukni na výsledek.', tip: 'Šest příkladů. Chyba stojí 2,5 vteřiny.',
    PEN: 2500,
    gen: function (r) {
      return { q: [0, 1, 2, 3, 4, 5].map(function (i) {
        var a, b, c, t, v;
        if (i % 3 === 0) { a = int(r, 13, 48); b = int(r, 6, 39); t = a + ' + ' + b; v = a + b; }
        else if (i % 3 === 1) { a = int(r, 31, 90); b = int(r, 6, 28); t = a + ' − ' + b; v = a - b; }
        else if (i === 2) { a = int(r, 3, 9); b = int(r, 4, 9); t = a + ' × ' + b; v = a * b; }
        else { a = int(r, 3, 8); b = int(r, 3, 7); c = int(r, 3, 15); t = a + ' × ' + b + ' + ' + c; v = a * b + c; }
        var o = [v], cand = shuffle([v + 1, v - 1, v + 2, v - 2, v + 10, v - 10, v + 3], r);
        for (var k = 0; o.length < 4; k++) if (cand[k] > 0 && o.indexOf(cand[k]) < 0) o.push(cand[k]);
        return { t: t, v: v, o: shuffle(o, r) };
      }) };
    }, show: showRace, note: noteRace });

  def('odoka', { name: 'Od oka', cat: 'cit', D: 20000, low: true, rule: 'Táhni prstem a nastav to podle oka.', tip: 'Tři úkoly. Rozhoduje součet chyb.',
    MISS: 500,
    gen: function (r) {
      var fr = pick(r, [[1, 3], [2, 5], [3, 4], [2, 3], [1, 5]]), f = function (x) { return Math.round(x * 1000) / 1000; };
      return { q: shuffle([
        { k: 'delka', g: f(0.3 + r() * 0.55), rot: pick(r, [-62, -48, 48, 62, 90]), s: f(r() < 0.5 ? 0.08 : 0.96) },
        { k: 'uhel', g: f(0.18 + r() * 0.66), rot: int(r, 100, 230), s: f(r() < 0.5 ? 0.05 : 0.97) },
        { k: 'dil', g: f(fr[0] / fr[1]), fr: fr, s: f(r() < 0.5 ? 0.06 : 0.94) }], r) };
    }, show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function () { return 'chyba celkem'; } });

  def('cesta', { name: 'Po cestičce', cat: 'ruka', D: 16000, low: true, rule: 'Proveď kuličku po cestě až do domku.', tip: 'Táhni prstem kdekoli. Mimo cestu se vrátíš na poslední patník.',
    gen: function (r) { var s = r() < 0.5 ? -1 : 1, f = function (x) { return Math.round(x * 1000) / 1000; }; return { a: f(s * (0.25 + r() * 0.06)), f: f(1.5 + r() * 0.5), b: f((r() < 0.5 ? -1 : 1) * (0.06 + r() * 0.05)), g: f(3 + r() * 0.8), h: f(r() * 0.6) }; },
    show: function (r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : r.n + ' %'; }, note: function (r) { return r.n < r.m ? 'cesty' : (r.e ? r.e + '× mimo' : 'bez zaváhání'); } });

  def('kastany', { name: 'Kaštany', cat: 'ruka', D: 16000, low: false, rule: 'Chytej kaštany do košíku. Kamenům uhni.', tip: 'Kámen v košíku stojí dva kaštany.',
    FALL: 1700,
    gen: function (r) {
      var a = [], t = 500, px = 0.5, i, n = 19, st = {}; while (Object.keys(st).length < 5) st[int(r, 3, n - 1)] = 1;
      for (i = 0; i < n; i++) {
        var x, gap = 820 - i * 14; do { x = 0.08 + r() * 0.84; } while (Math.abs(x - px) > gap / 1000 * 0.95 || Math.abs(x - px) < 0.07);
        a.push({ t: Math.round(t), x: Math.round(x * 1000) / 1000, k: st[i] ? 1 : 0, r: int(r, 0, 7) * 45 }); px = x; t += gap;
      }
      return { a: a };
    }, show: function (r) { return String(r.x); }, note: function (r) { return r.n + ' ' + plural(r.n, 'kaštan', 'kaštany', 'kaštanů') + (r.e ? ', ' + r.e + ' ' + plural(r.e, 'kámen', 'kameny', 'kamenů') : ''); } });

  def('ponozky', { name: 'Ztracená ponožka', cat: 'oko', D: 18000, low: true, rule: 'Najdi k ponožce na šňůře její dvojče.', tip: 'Šest párů. Chyba stojí 2 vteřiny.',
    PEN: 2000,
    gen: function (r) {
      return { q: [0, 1, 2, 3, 4, 5].map(function (i) {
        var all = [], c, p; for (c = 0; c < 4; c++) for (p = 0; p < 5; p++) all.push([c, p]); shuffle(all, r);
        var t = all[0], near = all.slice(1).filter(function (x) { return x[0] === t[0] || x[1] === t[1]; }), n = i < 2 ? 8 : 12, g = [t].concat(near.slice(0, 6));
        for (c = 1; g.length < n; c++) if (g.indexOf(all[c]) < 0) g.push(all[c]);
        shuffle(g, r); return { g: g, i: g.indexOf(t) };
      }) };
    }, show: showRace, note: noteRace });

  def('nalevani', { name: 'Po rysku', cat: 'cit', D: 17000, low: true, rule: 'Drž prst a nalej přesně po rysku.', tip: 'Tři sklenice. Jakmile pustíš, je dolito.',
    MISS: 500,
    gen: function (r) { var v = shuffle([0.3, 0.42, 0.56], r); return { q: v.map(function (x, i) { return { g: Math.round((0.42 + r() * 0.46) * 1000) / 1000, v: x, s: i }; }) }; },
    show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function (r) { return r.e ? r.e + '× přelito' : 'odchylka celkem'; } });

  /* ---------- výběr soubojů na zápas ----------
     7 kol + 1 na případný rozstřel, nic se neopakuje, souboje z minulého zápasu se vynechají (v rozstřelu až jako poslední možnost)
     a stejný druh nejde dvakrát za sebou, když to jde. */
  function draw(avoid, seed) {
    var r = rng(hash(seed + ':vyber')), av = {}; (avoid || []).forEach(function (x) { av[x] = 1; });
    var fresh = shuffle(IDS.filter(function (x) { return !av[x]; }), r), old = shuffle(IDS.filter(function (x) { return av[x]; }), r);
    var pool = fresh.concat(old), main = pool.slice(0, ROUNDS), spare = pool.slice(ROUNDS), best = null, bc = 1e9;
    for (var k = 0; k < 60 && bc > 0; k++) {
      var a = shuffle(main.slice(), r), c = 0; for (var i = 1; i < a.length; i++) if (D[a[i]].cat === D[a[i - 1]].cat) c++;
      if (c < bc) { bc = c; best = a; }
    }
    return best.concat([spare[0]]);
  }
  function content(s, i) { var d = D[s.list[i]]; return d.gen(rng(hash(s.seed + ':' + i + ':' + d.id + ':' + (s.tr || 0)))); }

  /* ---------- výsledky ---------- */
  function clean(r) {
    if (!r || typeof r.x !== 'number' || !isFinite(r.x)) return null;
    var o = { x: Math.round(r.x), y: typeof r.y === 'number' && isFinite(r.y) ? Math.round(r.y) : 0 };
    ['n', 'm', 'e', 'v'].forEach(function (k) { if (typeof r[k] === 'number' && isFinite(r[k])) o[k] = Math.round(r[k]); });
    return o;
  }
  /* kdo vyhrál kolo: jen podle naměřených výsledků; null = nehrál nikdo */
  function judge(id, r) {
    var a = r.teri, b = r.miki, low = D[id].low;
    if (!a && !b) return null; if (!b) return 'teri'; if (!a) return 'miki';
    if (a.x !== b.x) return (a.x < b.x) === !!low ? 'teri' : 'miki';
    if (a.y !== b.y) return a.y < b.y ? 'teri' : 'miki';
    return 'draw';
  }
  function pts(i) { return i === ROUNDS - 1 ? 2 : 1; }
  function score(s) {
    var o = { teri: 0, miki: 0 };
    s.hist.forEach(function (h, i) { if (h.w === 'draw') { o.teri += pts(i); o.miki += pts(i); } else if (h.w) o[h.w] += pts(i); });
    return o;
  }

  /* ---------- stav ---------- */
  function create(by, first, last) { return { v: 1, by: by, first: first === 'miki' ? 'miki' : 'teri', last: last || null, seed: '', list: [], hist: [], from: 0, tr: 0, hb: {}, p: { k: 'invite' } }; }
  function dur(s) { return D[s.list[s.p.i]].D; }
  function deadline(s) {
    var p = s.p;
    if (p.k === 'round') return p.t0 + dur(s) + T.GRACE;
    if (p.k === 'res') return p.t + T.RES;
    return null;
  }
  function finish(s, t) { var sc = score(s); s.p = { k: 'end', t: t, w: sc.teri === sc.miki ? 'draw' : (sc.teri > sc.miki ? 'teri' : 'miki') }; }
  function settle(s, t) {
    var p = s.p, id = s.list[p.i], w = judge(id, p.r);
    if (!w) { s.tr++; s.from = p.i; s.p = { k: 'ready', i: p.i, t: t, why: 'both' }; return; }      /* nehrál nikdo → kolo se zopakuje, až tu budou oba */
    s.hist[p.i] = { d: id, w: w, r: { teri: p.r.teri || null, miki: p.r.miki || null } };
    s.p = { k: 'res', i: p.i, t: t };
  }
  function afterRes(s, t) {
    var i = s.p.i, n = i + 1, h = s.hist.slice(s.from), sc = score(s);
    if (n === ROUNDS + 1 || (n === ROUNDS && sc.teri !== sc.miki)) return finish(s, t);
    var miss = ['teri', 'miki'].filter(function (w) { return h.length >= 2 && !h[h.length - 1].r[w] && !h[h.length - 2].r[w]; })[0];
    if (miss) { s.from = n; s.p = { k: 'ready', i: n, t: t, why: miss }; return; }       /* dvě kola po sobě bez jednoho hráče → počkat na něj */
    s.p = { k: 'round', i: n, t0: t + T.INTRO, r: {} };
  }
  /* dopočítá kroky, které plynou jen z času (čas konce fáze, ne čas toho, kdo to zrovna počítá) */
  function eff(s, now) {
    for (var g = 0; g < 60; g++) {
      var dl = deadline(s); if (dl === null || now < dl) break;
      if (s.p.k === 'round') settle(s, dl); else afterRes(s, dl);
    }
    return s;
  }
  var OK = { turn: 'both', push: '-' };
  /* jediná cesta, jak stav změnit: vrací null (neplatí), nebo { turn, winner?, push? } pro api.commit. c = { me, now, names } */
  function act(s, a, c) {
    var me = c.me, now = c.now, p;
    if (a.t === 'hb') { if (s.hb[me] && now - s.hb[me] < 4000) return null; s.hb[me] = now; return OK; }
    eff(s, now); p = s.p;
    switch (a.t) {
      case 'accept': {
        if (p.k !== 'invite' || me === s.by || !a.seed) return null;
        var l = s.last, m = a.last, av = l && m ? (l.at > m.at ? l : m) : (l || m);
        s.seed = String(a.seed); s.list = Z.core.draw(av && av.ids, s.seed); delete s.last;
        s.p = { k: 'ready', i: 0, t: now }; return { turn: 'both', push: c.names[me] + ' přijal' + (me === 'teri' ? 'a' : '') + ' výzvu. Pojď hrát!' };
      }
      case 'decline': if (p.k !== 'invite' || me === s.by) return null; s.p = { k: 'declined', t: now }; return { turn: 'both', push: c.names[me] + ' teď nemůže. Zkuste to později.' };
      case 'start': if (p.k !== 'ready') return null; s.p = { k: 'round', i: p.i, t0: now + T.FIRST, r: {} }; return OK;
      case 'res': {
        var r = clean(a.r); if (!r) return null;
        if (p.k === 'round' && p.i === a.i && (s.tr || 0) === (a.tr || 0)) {
          if (p.r[me] || now < p.t0) return null;
          p.r[me] = r; if (p.r[other(me)]) settle(s, now); return OK;
        }
        /* dorazilo pozdě, ale ještě se ukazuje výsledek kola → kolo se rozhodne znovu i s ním */
        if (p.k === 'res' && p.i === a.i && s.hist[a.i] && !s.hist[a.i].r[me]) { s.hist[a.i].r[me] = r; s.hist[a.i].w = judge(s.hist[a.i].d, s.hist[a.i].r); return OK; }
        return null;
      }
      case 'stop': if (p.k !== 'ready' || !s.hist.length) return null; finish(s, now); return OK;
      case 'final': if (p.k !== 'end' || now < p.t + T.END - 200) return null; s.p = { k: 'done', w: p.w, t: now }; return { turn: 'both', winner: p.w, push: '-' };
    }
    return null;
  }
  Z.core = { T: T, ROUNDS: ROUNDS, D: D, IDS: IDS, other: other, clone: clone, hash: hash, rng: rng, shuffle: shuffle, race: race, sec: sec, dec: dec, plural: plural,
    draw: draw, content: content, clean: clean, judge: judge, pts: pts, score: score, create: create, dur: dur, deadline: deadline, eff: eff, act: act };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — živé spojení. Používá kanál, který otevřené hře dává základ (api.link); stav hry je vždy na serveru.
   Po kanálu jde: 'dst' (čerstvý stav, ať soupeř nečeká na dotaz) a 'dpg' (průběžný postup v kole, jen na ukázku).
   Bez kanálu se dál hraje: stav se dotazuje po vteřině a přítomnost drží značka ve stavu (hb). */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  Z.rt = function (api, h) {
    var L = api.link || null, since = Date.now(), on = false, gone = 0, seen = 0;
    function up() { try { return !!(L && L.up()); } catch (e) { return false; } }
    function peer() { try { return !!(L && L.peer()); } catch (e) { return false; } }
    if (L) L.on = function (m) {
      if (m.e === 'dst' && m.g) api.apply(m.g);
      else if (m.e === 'dpg') h.prog(m);
    };
    return {
      state: function () { var g = api.game(); if (L && g && !g._pending) L.send('dst', { g: g }); },
      prog: function (d) { if (L) L.send('dpg', d); },
      mode: function () { return up() ? 'live' : (Date.now() - since < 5000 ? 'wait' : 'poll'); },
      peer: peer,
      /* hlídá změnu přítomnosti; vrací true, když se změnila */
      watch: function () { var p = peer(); if (p) seen = Date.now(); if (p === on) return false; on = p; if (!p) gone = Date.now(); return true; },
      /* před kolika ms byl soupeř naposledy na živém kanálu */
      quiet: function () { return Date.now() - seen; },
      away: function () { return peer() ? 0 : Date.now() - (gone || since); },
      destroy: function () { if (L) L.on = null; }
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — vlastní kresby (ploché SVG tvary v barvách appky). Funkce vrací text SVG. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var K = { ink: '#2B1E22', rose: '#BE4668', roseD: '#8F2F4C', roseL: '#F7E4E9', blue: '#3F6C8F', blueD: '#2C4F6B', blueL: '#E3ECF3', gold: '#E8B23A', goldL: '#FAE9BF', goldD: '#B9821B', green: '#4E8F6B', greenD: '#35694D', greenL: '#DFEDE4', brown: '#8A5A3C', brownD: '#5F3B26', tan: '#E9D3BF', sand: '#F3E6DA', line: '#EFE2DC', mut: '#CDBDB8', white: '#FFFFFF' };
  function svg(vb, inner, cls) { return '<svg viewBox="' + vb + '" class="' + (cls || '') + '" aria-hidden="true" focusable="false">' + inner + '</svg>'; }
  function r(x, y, w, h, rx, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function c(x, y, q, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function p(d, f, more) { return '<path d="' + d + '" fill="' + (f || 'none') + '" ' + (more || '') + '/>'; }
  function st(col, w) { return 'stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  var A = { K: K, svg: svg };

  /* lampička na stolku */
  A.lamp = function () {
    return svg('0 0 200 220', c(100, 78, 74, 'var(--lampbg)') + p('M100 92V176', null, st(K.brownD, 8)) + r(62, 172, 76, 14, 7, K.brownD) + r(20, 186, 160, 12, 6, K.brown) +
      p('M70 30h60q8 0 11 8l19 50q3 10-8 10H48q-11 0-8-10l19-50q3-8 11-8z', 'var(--shade)') + p('M52 82h96', null, st('var(--trim)', 5)) + c(124, 122, 5, K.gold) + p('M124 98v20', null, st(K.brownD, 2.5)));
  };
  /* lísteček (počítání) */
  var LC = [[K.rose, K.roseD], [K.blue, K.blueD], [K.gold, K.goldD]];
  A.leafIn = function (col) { return p('M0-19C13-12 15 6 0 17C-15 6-13-12 0-19z', LC[col][0]) + p('M0-10V22', null, st(LC[col][1], 2.6)); };

  /* „kdo je jiný": v = 1 je ten odlišný */
  A.odd = {
    hrnek: function (v) { var a = r(26, 30, 46, 48, 9, K.rose) + p('M72 40h8q9 0 9 11t-9 11h-8', null, st(K.rose, 7)) + r(26, 42, 46, 8, 0, K.roseL) + p('M40 22q-5-6 0-12M56 22q-5-6 0-12', null, st(K.mut, 4)); return svg('0 0 100 90', v ? '<g transform="translate(98 0) scale(-1 1)">' + a + '</g>' : a); },
    dum: function (v) { return svg('0 0 100 90', p('M14 42L50 12l36 30z', K.rose) + r(22, 40, 56, 40, 3, K.goldL) + r(v ? 32 : 54, 54, 14, 26, 2, K.brown) + r(v ? 54 : 32, 52, 14, 14, 2, K.blue) + r(66, 14, 8, 16, 1, K.brownD)); },
    houba: function (v) { return svg('0 0 100 90', p('M40 44h20l5 30q1 8-15 8t-15-8z', K.sand, st(K.tan, 2)) + p('M12 48Q14 10 50 10T88 48Q50 58 12 48z', K.rose) + c(36, 28, 6, '#fff') + c(62, 24, 6, '#fff') + c(50, 41, 5, '#fff') + (v ? '' : c(74, 41, 5, '#fff')) + c(25, 43, 4, '#fff')); },
    list: function (v) { return svg('0 0 100 90', p('M50 8C78 24 80 56 50 74C20 56 22 24 50 8z', K.green) + p('M50 24V84', null, st(K.greenD, 4)) + p('M50 40L64 30M50 54L66 44M50 42L36 32' + (v ? '' : 'M50 56L34 46'), null, st(K.greenD, 3.5))); },
    ryba: function (v) { return svg('0 0 100 90', p('M66 45L90 24v42z', K.blueD) + '<ellipse cx="44" cy="45" rx="34" ry="24" fill="' + K.blue + '"/>' + p(v ? 'M50 24q8 21 0 42' : 'M50 24q8 21 0 42M61 29q6 16 0 32', null, st(K.blueL, 4)) + c(26, 39, 5, '#fff') + c(25, 39, 2.4, K.ink)); },
    svicka: function (v) { return svg('0 0 100 90', r(38, 34, 24, 44, 4, K.blueL, 'stroke="' + K.blue + '" stroke-width="3"') + p('M50 34v-6', null, st(K.ink, 3)) + p(v ? 'M50 28q-10-8 3-22q10 13-3 22z' : 'M50 28q10-8-3-22q-10 13 3 22z', K.gold) + r(26, 76, 48, 8, 4, K.brown) + p('M44 34v14', null, st(K.blue, 3))); }
  };

  /* ponožka: barva 0–3, vzor 0–4 */
  var SC = [[K.rose, '#F3C9D4'], [K.blue, '#CFE0EC'], [K.green, '#CFE6D8'], [K.gold, '#8A5A3C']], nS = 0;
  A.sock = function (col, pat) {
    var id = 'duS' + (++nS), d = 'M34 8h30v38q0 6 5 9l17 11q9 6 6 15q-3 9-14 9H60q-8 0-14-5L38 78q-6-6-5-14z', a = SC[col][0], b = SC[col][1], g = '', i;
    if (pat === 0) for (i = 0; i < 6; i++) g += r(10, 24 + i * 12, 90, 5, 0, b);
    else if (pat === 1) [[44, 28], [57, 38], [43, 50], [56, 60], [46, 72], [66, 76], [80, 82], [70, 64]].forEach(function (q) { g += c(q[0], q[1], 4, b); });
    else if (pat === 2) g += p('M28 34l9-8 9 8 9-8 9 8 9-8M28 50l9-8 9 8 9-8 9 8 9-8', null, st(b, 4.5));
    else if (pat === 3) g += p('M49 62q-13-9-9-17q5-6 9 1q4-7 9-1q4 8-9 17z', b);
    return svg('0 0 100 96', '<defs><clipPath id="' + id + '"><path d="' + d + '"/></clipPath></defs>' + p(d, a) + '<g clip-path="url(#' + id + ')">' + g + (pat === 4 ? r(58, 60, 50, 40, 0, b) + r(28, 56, 14, 40, 0, a) : '') + '</g>' + r(31, 6, 36, 12, 5, pat === 4 ? b : a) + (pat === 4 ? '' : r(31, 6, 36, 12, 5, 'rgba(43,30,34,.16)')));
  };

  A.chestnut = function () { return svg('0 0 60 60', p('M30 6q24 6 24 28q0 20-24 20T6 34Q6 12 30 6z', K.brown) + p('M9 40q21-9 42 0q-5 14-21 14T9 40z', K.tan) + p('M17 24q3-7 9-9', null, st('#B98563', 4))); };
  A.stone = function () { return svg('0 0 60 60', p('M8 42q-2-16 12-24q12-8 24 2q12 8 10 24q-1 8-12 8H18q-9 0-10-10z', '#8D8790') + p('M19 28q5-6 12-5', null, st('#B9B3BB', 4))); };
  A.basket = function () { return svg('0 0 110 70', p('M22 26Q55-14 88 26', null, st(K.brownD, 5)) + p('M8 24h94l-9 36q-2 8-11 8H28q-9 0-11-8z', K.goldD) + p('M12 38h86M16 52h78', null, st(K.goldL, 3.5)) + p('M34 26l6 40M55 26v40M76 26l-6 40', null, st(K.goldL, 3)) + r(3, 18, 104, 11, 5.5, K.brown)); };
  A.houseIn = function () { return p('M-22 0L0-20L22 0z', K.rose) + r(-16, -1, 32, 24, 2, K.goldL) + r(-5, 8, 10, 15, 2, K.brown); };

  /* malé kresby na úvodní kartu */
  var E = {
    lampa: function () { return p('M44 24h32q5 0 7 5l11 28q2 6-5 6H31q-7 0-5-6l11-28q2-5 7-5z', K.gold) + p('M60 63v34', null, st(K.brownD, 6)) + r(38, 95, 44, 9, 4.5, K.brownD); },
    rucicka: function () { return p('M18 84a42 42 0 0 1 84 0', null, st(K.line, 14)) + p('M78 46a42 42 0 0 1 13 10', null, 'stroke="' + K.green + '" stroke-width="14"') + p('M60 84L82 52', null, st(K.ink, 6)) + c(60, 84, 9, K.rose); },
    stopky: function () { return r(53, 14, 14, 14, 3, K.brownD) + c(60, 66, 40, K.blue) + c(60, 66, 31, '#fff') + p('M60 66V46', null, st(K.ink, 5)) + p('M47 84q0-10 13-10', null, st(K.line, 5)) + c(60, 66, 5, K.rose); },
    kolik: function () { return '<g transform="translate(36 44) rotate(-20)">' + A.leafIn(0) + '</g><g transform="translate(76 36) rotate(30)">' + A.leafIn(1) + '</g><g transform="translate(58 84) rotate(8)">' + A.leafIn(0) + '</g><g transform="translate(94 82) rotate(-40)">' + A.leafIn(2) + '</g>'; },
    jiny: function () { var s = ''; [[40, 40], [80, 40], [40, 80]].forEach(function (q) { s += r(q[0] - 15, q[1] - 15, 30, 30, 8, K.blue); }); return s + c(80, 80, 16, K.rose); },
    ozvena: function () { return r(22, 22, 35, 35, 9, K.rose) + r(63, 22, 35, 35, 9, K.mut) + r(22, 63, 35, 35, 9, K.mut) + r(63, 63, 35, 35, 9, K.mut) + p('M40 78l16 0M50 71l8 7-8 7', null, st('#fff', 4)); },
    poradi: function () { var s = ''; [[10, 58, K.white], [44, 44, K.white], [78, 30, K.greenL]].forEach(function (q, i) { var x = q[0], y = q[1]; s += r(x, y + 5, 32, 38, 8, '#B59C98') + r(x, y, 32, 38, 8, q[2], 'stroke="#D9C6C0" stroke-width="2"') + p([ 'M14 14l4-3v17', 'M11 15q0-5 6-5t5 6q-1 3-11 12h12', 'M11 12q2-3 6-2q5 1 4 5t-6 4q7 0 7 5t-6 5q-4 0-6-3'][i], null, 'transform="translate(' + x + ' ' + y + ')" ' + st(i === 2 ? K.greenD : K.ink, 3.6)); }); return s; },
    barvy: function () { return r(16, 40, 88, 40, 12, '#fff', 'stroke="' + K.line + '" stroke-width="3"') + p('M32 60h16M56 60h10M74 60h14', null, st(K.green, 9)) + c(34, 98, 8, K.rose) + c(60, 98, 8, K.gold) + c(86, 98, 8, K.green); },
    lano: function () { var g = p('M6 62H114', null, st('#8E6438', 13)) + p('M6 61H114', null, st('#C9995F', 9)), x; for (x = 8; x < 112; x += 9) g += p('M' + x + ' 66q5-3 7-10', null, st('#8E6438', 2)); return g + c(24, 62, 14, K.roseD) + c(24, 60, 13, K.rose) + p('M14 56q14 4 14 16M20 49q14 7 13 21', null, st('#E58AA4', 3)) + c(96, 62, 14, K.blueD) + c(96, 60, 13, '#4A7FA6') + p('M86 56q14 4 14 16M92 49q14 7 13 21', null, st('#8FBAD8', 3)) + p('M50 66h20l-2 34-8-8-8 8z', K.gold) + r(52, 48, 16, 24, 4, K.gold) + p('M54 56h12M54 63h12', null, st(K.goldD, 2.5)); },
    pocty: function () { return r(10, 24, 100, 76, 10, K.brown) + r(18, 32, 84, 60, 5, '#28393A') + p('M36 52v18M27 61h18M55 61h14M80 55h12M80 67h12', null, st('#F4F1E6', 5)) + p('M34 82h52', null, st('#4C6263', 3)); },
    odoka: function () { return p('M24 92L58 26', null, st(K.blue, 10)) + p('M30 100h62', null, st(K.rose, 10)) + p('M92 88v24', null, st(K.ink, 4)); },
    cesta: function () { return p('M30 106Q30 78 60 74T84 34', null, st(K.tan, 20)) + c(33, 92, 9, K.rose) + '<g transform="translate(84 32)">' + A.houseIn() + '</g>'; },
    kastany: function () { return '<g transform="translate(24 50) scale(.66)">' + A.basket().replace(/<\/?svg[^>]*>/g, '') + '</g><g transform="translate(42 6) scale(.62)">' + A.chestnut().replace(/<\/?svg[^>]*>/g, '') + '</g>'; },
    ponozky: function () { return p('M8 24q52 14 104 0', null, st(K.brown, 3)) + '<g transform="translate(12 26) scale(.62)">' + A.sock(0, 0).replace(/<\/?svg[^>]*>/g, '') + '</g><g transform="translate(58 26) scale(.62)">' + A.sock(0, 0).replace(/<\/?svg[^>]*>/g, '') + '</g>'; },
    nalevani: function () { return p('M36 62h48l-5 42H41z', K.blue) + p('M32 22h56l-10 82H42z', 'none', st(K.mut, 5)) + p('M28 62h64', null, 'stroke="' + K.rose + '" stroke-width="4" stroke-dasharray="7 6"'); }
  };
  A.emblem = function (id) { return svg('0 0 120 120', E[id] ? E[id]() : ''); };
  /* znak hry: dvě zkřížené vařečky v barvách hráčů */
  A.mark = function () {
    function sp(col, dark, rot) { return '<g transform="translate(60 44) rotate(' + rot + ')">' + r(-4, -14, 8, 54, 4, col) + '<ellipse cx="0" cy="-24" rx="13" ry="17" fill="' + col + '"/><ellipse cx="0" cy="-24" rx="7" ry="10" fill="' + dark + '"/></g>'; }
    return svg('0 0 120 84', sp(K.rose, K.roseD, -42) + sp(K.blue, K.blueD, 42));
  };

  /* ---------- předměty do arény ---------- */
  function f1(x) { return Number(x).toFixed(1); }
  function ell(x, y, a, b, f, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + a + '" ry="' + b + '" fill="' + f + '" ' + (more || '') + '/>'; }

  /* lampička: zhasnutá a rozsvícená vrstva se jen překrývají (rozsvícení = změna průhlednosti) */
  A.lampScene = function (lit) {
    var sh = 'M76 66h88q9 0 13 9l23 58q4 12-9 12H49q-13 0-9-12l23-58q4-9 13-9z';
    var g = '';
    if (lit) g += p('M52 145L4 262H236L188 145z', '#FFE7A8', 'opacity=".2"') + p('M76 145L46 262H194L164 145z', '#FFE7A8', 'opacity=".22"') + p('M80 66L62 14h116l-18 52z', '#FFE7A8', 'opacity=".12"') + ell(120, 262, 112, 15, '#F6D67F', 'opacity=".55"');
    else g += ell(120, 262, 84, 9, '#21161B');
    /* stolek */
    g += r(14, 262, 212, 16, 6, lit ? '#A06C48' : '#5A4038') + r(14, 262, 212, 5, 2.5, lit ? '#C28C60' : '#6E5046') + r(34, 278, 10, 20, 3, lit ? '#6B452E' : '#43302B') + r(196, 278, 10, 20, 3, lit ? '#6B452E' : '#43302B');
    /* noha a podstavec */
    g += p('M120 140V246', null, st(lit ? '#B9821B' : '#6D5A52', 10)) + p('M117 142V244', null, st(lit ? '#F2CE7A' : '#8C776C', 2.5)) + ell(120, 186, 14, 9, lit ? '#D9A23A' : '#7A655B') + p('M80 262q0-18 40-18t40 18z', lit ? '#D9A23A' : '#7A655B') + p('M92 252q8-6 22-7', null, st(lit ? '#F8DC95' : '#97817A', 3));
    /* stínidlo */
    g += p(sh, lit ? '#FFD36B' : '#8E7378') + p('M76 66h22L84 145H49q-13 0-9-12l23-58q4-9 13-9z', lit ? '#FFE39A' : '#9C8287') + p('M164 66h0q9 0 13 9l23 58q4 12-9 12h-31z', lit ? '#F2BA45' : '#7D646A') + p('M54 132h132', null, st(lit ? '#B9821B' : '#5F4A50', 6)) + p('M74 76h92', null, st(lit ? '#B9821B' : '#5F4A50', 4)) + r(104, 56, 32, 12, 4, lit ? '#D9A23A' : '#7A655B');
    if (lit) g += ell(120, 146, 60, 5, '#FFF8DF');
    g += p('M156 146v34', null, st(lit ? '#F2CE7A' : '#8C776C', 2)) + c(156, 185, 6, lit ? '#FFD36B' : '#8C776C');
    return svg('0 0 240 300', g);
  };

  /* ručička: mosazný přístroj; ciferník a ručička jsou dvě vrstvy */
  A.gaugeFace = function () {
    var cx = 160, cy = 164, g = '', i, a;
    function pt(q, rad) { var an = Math.PI * (1 - q); return f1(cx + Math.cos(an) * rad) + ' ' + f1(cy - Math.sin(an) * rad); }
    g += r(2, 168, 316, 42, 12, '#6B452E') + r(2, 168, 316, 12, 6, '#8A5A3C') + c(22, 196, 4, '#3F2819') + c(298, 196, 4, '#3F2819');
    g += p('M2 176V164a158 158 0 0 1 316 0v12q0 6-6 6H8q-6 0-6-6z', '#C79A45') + p('M9 164a151 151 0 0 1 302 0', null, st('#F0D191', 4)) + p('M14 173V164a146 146 0 0 1 292 0v9z', '#FBF5F0');
    g += '<path d="M' + pt(0, 126) + 'A126 126 0 0 1 ' + pt(1, 126) + '" fill="none" stroke="#EFE0D0" stroke-width="30"/><path class="tg" fill="none" stroke="#4E8F6B" stroke-width="30"/>';
    for (i = 0; i <= 40; i++) { var big = i % 5 === 0; g += '<path d="M' + pt(i / 40, 141) + 'L' + pt(i / 40, big ? 130 : 135) + '" stroke="#2B1E22" stroke-width="' + (big ? 2.6 : 1.3) + '" stroke-opacity="' + (big ? 0.85 : 0.45) + '"/>'; }
    g += '<path class="tl" fill="none" stroke="#1F4A34" stroke-width="4" stroke-linecap="round"/>';
    g += r(134, 189, 52, 14, 4, '#C79A45') + c(140, 196, 2, '#6B452E') + c(180, 196, 2, '#6B452E');
    return svg('0 0 320 214', g);
  };
  /* náboj ručičky leží nad ní; ručička sama je úzký prvek, který se jen otáčí */
  A.gaugeHub = function (col) { return svg('0 0 320 214', c(160, 164, 17, '#C79A45') + c(160, 164, 11, col) + c(156, 160, 3, '#fff', 'opacity=".55"')); };

  /* mechanické stopky: pouzdro s korunkou, ciferník, ručička a kryt jsou zvlášť */
  A.watchCase = function (col) {
    var cx = 120, cy = 154, g = '', i, a;
    g += '<g class="crown">' + r(107, 4, 26, 22, 6, col) + p('M113 8v14M120 8v14M127 8v14', null, st('rgba(255,255,255,.45)', 2)) + '</g>' + r(110, 24, 20, 20, 3, '#A9A0A4') + c(cx, 24, 0, 'none');
    g += '<g transform="rotate(40 120 154)">' + r(110, 32, 20, 16, 4, '#8C8388') + r(114, 26, 12, 10, 3, '#C9C1C4') + '</g>';
    g += c(cx, cy, 112, '#8F868B') + c(cx, cy - 2, 109, '#D9D3D5') + c(cx, cy, 100, '#A79EA2') + c(cx, cy, 95, '#FBF5F0');
    g += p('M28 130a96 96 0 0 1 62-70', null, st('#FFFFFF', 6));
    for (i = 0; i < 50; i++) { a = i / 50 * Math.PI * 2; var big = i % 5 === 0, r1 = 88, r2 = big ? 76 : 82; g += p('M' + f1(cx + Math.sin(a) * r1) + ' ' + f1(cy - Math.cos(a) * r1) + 'L' + f1(cx + Math.sin(a) * r2) + ' ' + f1(cy - Math.cos(a) * r2), null, st(big ? '#2B1E22' : '#9B868B', big ? 3 : 1.6)); }
    return svg('0 0 240 272', g);
  };
  A.watchHub = function () { return svg('0 0 240 272', c(120, 154, 9, '#2B1E22') + c(120, 154, 3.5, '#D9D3D5')); };

  /* lano: pletené, dva týmy uzlů, praporek uprostřed */
  A.rope = function () {
    /* hřiště s čárou uprostřed a hranicemi obou stran (stojí), lano se posouvá */
    var g = p('M14 120H386L404 196H-4z', '#4F6647') + p('M14 120H200V196H-4z', '#BE4668', 'opacity=".16"') + p('M200 120H386L404 196H200z', '#3F6C8F', 'opacity=".22"') + p('M14 121H386', null, st('#708A62', 3)) + p('M-4 193H404', null, st('#36482F', 7)), x;
    g += p('M200 122V190', null, st('#FBF5F0', 6)) + p('M122 123L114 190M278 123L286 190', null, st('#FBF5F0', 3.5));
    [[34, 148], [70, 172], [158, 140], [236, 166], [322, 146], [366, 176]].forEach(function (q) { g += p('M' + (q[0] - 7) + ' ' + q[1] + 'l3-7 3 6 3-9 3 10', null, st('#7E9A68', 2)); });
    g += p('M200 6V40', null, 'stroke="#FBF5F0" stroke-opacity=".35" stroke-width="3" stroke-dasharray="5 7"');
    var m = '<ellipse cx="200" cy="158" rx="30" ry="6" fill="#21161B" opacity=".25"/>';
    m += p('M-90 70H490', null, 'stroke="#80582F" stroke-width="24"') + p('M-90 68H490', null, 'stroke="#C9995F" stroke-width="18"');
    for (x = -90; x < 490; x += 12) m += p('M' + x + ' 78q8-5 11-20', null, st('#8E6438', 3.6));
    m += p('M-90 62H490', null, 'stroke="#EBC791" stroke-width="2.4" stroke-dasharray="8 4"');
    /* uzel: koule ovinutá pramenem v barvě hráče */
    function knot(x, col, dark, hi) {
      return c(x, 71, 23, dark) + c(x, 68, 22, col) + p('M' + (x - 19) + ' 58q14 8 14 31M' + (x - 11) + ' 49q17 12 15 40M' + (x - 1) + ' 46q16 12 15 36', null, st(dark, 3)) + p('M' + (x - 21) + ' 71q14-12 41-8M' + (x - 19) + ' 81q17-10 38-5', null, st(hi, 3.4)) + p('M' + (x - 13) + ' 55q7-7 17-6', null, st('rgba(255,255,255,.55)', 3.5));
    }
    m += knot(46, K.rose, K.roseD, '#E58AA4') + knot(98, K.rose, K.roseD, '#E58AA4') + knot(302, '#4A7FA6', K.blueD, '#8FBAD8') + knot(354, '#4A7FA6', K.blueD, '#8FBAD8');
    m += p('M184 80h32l-4 58-12-14-12 14z', K.gold) + p('M200 82v40', null, st('#F5D27A', 3)) + r(186, 52, 28, 34, 7, K.gold) + p('M190 61q10 5 20 0M190 69q10 5 20 0M190 77q10 5 20 0', null, st(K.goldD, 3));
    return svg('0 0 400 200', g + '<g class="mv">' + m + '</g>');
  };
  /* bubínek pro rytmus */
  A.drum = function (col) {
    var g = c(120, 126, 66, '#1F1418') + c(120, 120, 66, '#8A5A3C') + c(120, 120, 60, '#C79A45') + c(120, 120, 54, '#F3E6D3') + c(120, 120, 54, 'none', 'stroke="' + col + '" stroke-width="7"') + c(120, 120, 24, col, 'opacity=".22"'), i, a;
    for (i = 0; i < 10; i++) { a = i / 10 * Math.PI * 2; g += c(f1(120 + Math.cos(a) * 63), f1(120 + Math.sin(a) * 63), 3, '#5F3B26'); }
    return svg('0 0 240 240', g);
  };
  /* nádoba se sklem, kohoutek a police */
  A.glass = function (i, shape, y, drink, light) {
    var id = 'duG' + i + shape.length, g = '';
    g += r(8, 250, 244, 20, 6, '#8A5A3C') + r(8, 250, 244, 6, 3, '#B07C55') + ell(130, 251, 76, 5, '#4A2F20');
    g += r(206, 6, 16, 244, 6, '#6B452E') + r(124, 8, 94, 17, 8, '#C79A45') + r(120, 8, 20, 36, 6, '#C79A45') + r(117, 40, 26, 8, 3, '#8E6D2C') + r(160, 0, 12, 12, 3, '#8E6D2C') + r(150, 0, 32, 6, 3, '#F0D191') + p('M126 14h84', null, st('#F0D191', 3));
    g += '<defs><clipPath id="' + id + '"><path d="' + shape + '"/></clipPath></defs>' + p(shape, 'rgba(251,245,240,.10)');
    g += '<g class="j" opacity="0"><g class="js" transform="translate(130 47) scale(1 1)"><rect x="-5" y="0" width="10" height="1" fill="' + drink + '"/></g></g>';
    g += '<g clip-path="url(#' + id + ')"><g class="w" transform="translate(0 0)"><rect x="40" y="240" width="180" height="190" fill="' + drink + '"/><rect x="40" y="237" width="180" height="6" fill="' + light + '"/></g></g>';
    g += p(shape, 'none', 'stroke="#E9DDD8" stroke-width="5" stroke-linejoin="round"') + p('M84 84l8 130', null, 'stroke="#fff" stroke-opacity=".35" stroke-width="7" stroke-linecap="round"');
    g += p('M22 ' + y + 'H198', null, 'stroke="' + K.gold + '" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"') + p('M12 ' + (y - 9) + 'l15 9-15 9z', K.gold);
    return svg('0 0 260 272', g);
  };
  /* podzimní obloha s větví pro kaštany */
  A.branch = function () {
    var g = p('M-6 14Q90 34 190 18T330 30', null, st(K.brownD, 9)) + p('M96 25q14 18 34 20M214 19q-6 18-26 24', null, st(K.brownD, 4));
    [[40, 34, 20, '#B9821B'], [78, 20, -30, '#8A5A3C'], [132, 46, 50, '#C9792E'], [168, 26, -10, '#B9821B'], [186, 45, 70, '#8A5A3C'], [250, 34, -40, '#C9792E'], [292, 40, 30, '#B9821B'], [14, 28, -60, '#C9792E']].forEach(function (q) {
      g += '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[2] + ')">' + p('M0-4q13 4 12 17q-1 10-12 17q-11-7-12-17Q-13 0 0-4z', q[3]) + p('M0 0v26', null, st('rgba(43,30,34,.35)', 1.6)) + '</g>';
    });
    return svg('0 0 320 66', g);
  };
  A.meadow = function () {
    var g = p('M0 22Q80 4 170 18T320 14V70H0z', '#7E9A68') + p('M0 36Q110 24 210 34T320 30V70H0z', '#5F7D50'), i;
    for (i = 0; i < 16; i++) g += p('M' + (8 + i * 20) + ' ' + (38 + (i * 7) % 11) + 'l3-10 3 9 4-12 2 13', null, st('#8FAE74', 2));
    [[52, 56, '#C9792E', 25], [204, 60, '#B9821B', -35], [276, 52, '#8A5A3C', 10]].forEach(function (q) { g += '<g transform="translate(' + q[0] + ' ' + q[1] + ') rotate(' + q[3] + ')">' + ell(0, 0, 11, 5, q[2]) + p('M-14 0h24', null, st(K.brownD, 1.4)) + '</g>'; });
    return svg('0 0 320 70', g).replace('<svg ', '<svg preserveAspectRatio="none" ');
  };
  Z.art = A;
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — styly. Nahoře skóre na světlém, pod ním jedna společná „aréna" (tmavá švestková deska), na které leží věci z každého souboje.
   Pohyb jen přes transform/opacity; hry.html při omezeném pohybu zkracuje všechny animace. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var CSS = [
    '.du{position:absolute;inset:0;display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:840px;margin:0 auto;padding:0 10px calc(14px + env(safe-area-inset-bottom));color:var(--ink);--me:#BE4668;--med:#8F2F4C;--mel:#F29BB4;--cream:#FBF5F0;--dim:#D3C1C6;--ar:#33242A;--ar2:#412F36;--brass:#C79A45}',
    '.du[data-me="miki"]{--me:#3F6C8F;--med:#2C4F6B;--mel:#9CC5E4}.du *{box-sizing:border-box}.du svg{display:block}',
    /* skóre */
    '.du-sb{flex:none;display:flex;align-items:center;gap:8px;height:52px;width:100%;max-width:600px;margin:0 auto}',
    '.du-pl{flex:none;display:flex;align-items:center;gap:8px;height:42px;padding:0 5px 0 13px;border-radius:21px;background:#BE4668;box-shadow:0 3px 0 #8F2F4C;color:#fff;font-size:14px;font-weight:600}',
    '.du-pl[data-pl="miki"]{background:#3F6C8F;box-shadow:0 3px 0 #2C4F6B;padding:0 13px 0 5px}',
    '.du-pl b{position:relative;display:flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:#FBF5F0;color:#8F2F4C;font:600 20px/1 var(--serif);font-variant-numeric:lining-nums}.du-pl[data-pl="miki"] b{color:#2C4F6B}',
    /* bod ještě letí: ukazuje se staré číslo */
    '.du-pl b.hold{color:transparent!important}.du-pl b.hold::after{content:attr(data-old);position:absolute;inset:0;display:flex;align-items:center;justify-content:center;color:#8F2F4C}.du-pl[data-pl="miki"] b.hold::after{color:#2C4F6B}',
    '.du-pl i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.35)}.du-pl i.on{background:#B9F0CE}',
    '.du-pips{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:clamp(3px,1.2vw,8px)}',
    '.du-pips span{flex:none;width:clamp(9px,2.9vw,14px);height:clamp(9px,2.9vw,14px);border-radius:50%;background:#E6D8D2;box-shadow:inset 0 2px 0 #D2BFB8}',
    '.du-pips span.last{width:26px;height:26px;background:#F3DFA8;box-shadow:inset 0 0 0 2px #C79A45;font:600 11.5px/26px var(--sans);color:#5F4510;text-align:center}',
    '.du-pips span.cur{box-shadow:inset 0 0 0 2.5px var(--ink);background:#fff}.du-pips span.last.cur{background:#F3DFA8}',
    '.du-pips span.teri{background:#BE4668;box-shadow:inset 0 -2px 0 #8F2F4C;color:#fff}.du-pips span.miki{background:#3F6C8F;box-shadow:inset 0 -2px 0 #2C4F6B;color:#fff}.du-pips span.draw{background:#B3A2A6;box-shadow:none;color:#fff}',
    /* aréna */
    '.du-ar{flex:1 1 0;min-height:0;position:relative;display:flex;flex-direction:column;padding:8px 8px 10px;border-radius:24px;background:var(--ar);box-shadow:0 6px 0 #1F1519,inset 0 1px 0 #5A444C;color:var(--cream);container-type:size;margin-top:4px}',
    '.du-ar::before{content:"";position:absolute;left:0;right:0;top:0;bottom:0;border-radius:24px;pointer-events:none;opacity:0;z-index:3}',
    '.du-ar[data-kind="dbl"]::before{opacity:1;box-shadow:inset 0 0 0 3px #C79A45}',
    '.du-ar[data-kind="tie"]::before{opacity:1;background:linear-gradient(90deg,#BE4668 50%,#3F6C8F 50%) top/100% 7px no-repeat,linear-gradient(90deg,#3F6C8F 50%,#BE4668 50%) bottom/100% 7px no-repeat}',
    '.du-hd{flex:none;display:flex;flex-direction:column;gap:5px;padding:0 4px 8px}',
    '.du-ask{display:flex;align-items:center;justify-content:center;min-height:24px;font:600 clamp(17px,4.6cqmin,26px)/1.2 var(--serif);text-align:center}',
    /* postup obou: můj výrazný, soupeřův tenčí a klidnější */
    '.du-lanes{display:grid;grid-template-columns:auto 1fr auto;column-gap:8px;row-gap:2px;align-items:center;font-size:12px;line-height:15px;color:var(--dim);font-variant-numeric:tabular-nums}',
    '.du-lanes .bar{height:8px;border-radius:4px;background:#1F1519;overflow:hidden}.du-lanes .bar i{display:block;height:100%;border-radius:4px;transform-origin:0 50%;transform:scaleX(0);transition:transform .22s ease-out}',
    '.du-lanes .bar i.teri{background:#D4607F}.du-lanes .bar i.miki{background:#5B93BD}.du-lanes .v{min-width:52px;text-align:right}.du-lanes .nm{font-weight:600;color:var(--cream)}',
    '.du-lanes .opp{color:#BCA8AE;font-weight:500}.du-lanes .bar.opp{height:4px;opacity:.8}',
    '.du-tm{height:3px;border-radius:2px;background:#1F1519;overflow:hidden;margin-top:2px}.du-tm i{display:block;height:100%;background:#E8B23A;transform-origin:0 50%}.du-tm.urg i{background:#EF6A55}',
    '.du-play{flex:1 1 0;min-height:0;position:relative;container-type:size;touch-action:none;width:100%}',
    '.du-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4cqh,22px);animation:duIn .18s ease-out}',
    '@keyframes duIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}',
    '.du button{touch-action:none}',
    /* karty (výzva, úvod kola, odhalení, konec) */
    '.du-ov{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;overflow-x:hidden;overflow-y:auto;width:100%}',
    '.du-card{width:100%;max-width:clamp(320px,72cqmin,520px);margin:auto;padding:clamp(8px,2.6cqh,24px) clamp(6px,3cqw,20px);text-align:center;display:flex;flex-direction:column;align-items:center;gap:clamp(7px,1.9cqh,16px)}',
    '.du-card.pop>*{animation:duUp .34s cubic-bezier(.2,.8,.2,1) both}.du-card.pop>:nth-child(2){animation-delay:.05s}.du-card.pop>:nth-child(3){animation-delay:.1s}.du-card.pop>:nth-child(4){animation-delay:.15s}.du-card.pop>:nth-child(n+5){animation-delay:.2s}',
    '@keyframes duUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
    '.du-card h3{margin:0;font:600 clamp(26px,8cqmin,44px)/1.12 var(--serif)}.du-card p{margin:0;font-size:clamp(15px,3.6cqmin,20px);line-height:1.4}.du-sm{font-size:clamp(13px,2.9cqmin,16px);line-height:1.4;color:var(--dim)}',
    '.du-em{flex:none;width:clamp(84px,25cqmin,180px);height:clamp(84px,25cqmin,180px);border-radius:50%;background:var(--cream);box-shadow:0 0 0 5px var(--brass),0 9px 0 5px #1F1519;padding:clamp(10px,3.4cqmin,24px);margin:6px 0 10px}.du-em svg{width:100%;height:100%}',
    '.du-mark{flex:none;width:clamp(100px,30cqmin,190px)}',
    '.du-cd{flex:none;width:clamp(52px,13cqmin,84px);height:clamp(52px,13cqmin,84px);border-radius:50%;background:var(--cream);color:var(--ar);box-shadow:0 5px 0 #1F1519;font:600 clamp(28px,7.6cqmin,48px)/1 var(--serif);display:flex;align-items:center;justify-content:center;margin-top:2px;font-variant-numeric:lining-nums}',
    '.du-tag{flex:none;font-size:13px;font-weight:600;letter-spacing:.02em;color:var(--cream);background:var(--ar2);border-radius:14px;padding:5px 13px}.du-tag.dbl{color:#2B1E22;background:#E8B23A;font-size:15px}.du-tag.tie{color:#fff;background:linear-gradient(90deg,#BE4668 50%,#3F6C8F 50%);font-size:15px}',
    '.du-row{display:flex;gap:10px;width:100%;margin-top:4px}.du-row .h-btn{flex:1 1 0;padding:0 12px;box-shadow:0 4px 0 #1F1519}.du-row .h-btn.ghost{background:var(--cream);border:0}',
    '.du-pres{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--dim)}.du-pres i{width:9px;height:9px;border-radius:50%;background:#7C666D}.du-pres i.on{background:#7FD3A2}',
    /* odhalení */
    '.du-vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%;margin:4px 0}',
    '.du-r{position:relative;padding:clamp(12px,3cqh,26px) 6px 12px;border-radius:18px;background:var(--ar2);box-shadow:0 5px 0 #1F1519;display:flex;flex-direction:column;align-items:center;gap:6px;min-width:0}',
    '.du-r .nm{font-size:14px;font-weight:600}.du-r[data-r="teri"] .nm{color:#F29BB4}.du-r[data-r="miki"] .nm{color:#9CC5E4}.du-r .v{font:600 clamp(23px,8cqmin,46px)/1.1 var(--serif);font-variant-numeric:lining-nums tabular-nums;white-space:nowrap;color:var(--dim)}.du-r .s{font-size:12px;line-height:1.3;color:var(--dim);min-height:16px}',
    '.du-r.win[data-r="teri"]{background:#BE4668;box-shadow:0 5px 0 #7E2942}.du-r.win[data-r="miki"]{background:#3F6C8F;box-shadow:0 5px 0 #274661}.du-r.win .nm,.du-r.win .v,.du-r.win .s{color:#fff!important}',
    '.du-pop .du-r.win{animation:duWin .5s .3s cubic-bezier(.3,1.5,.5,1) both}.du-pop .du-r:not(.win){animation:duLose .4s .3s ease-out both}',
    '@keyframes duWin{from{transform:none}to{transform:translateY(-8px) scale(1.04)}}@keyframes duLose{from{opacity:1;transform:none}to{opacity:.78;transform:scale(.95)}}',
    '.du-pt{height:30px;min-width:46px;padding:0 10px;border-radius:15px;font:600 17px/30px var(--serif);background:var(--cream);color:#2B1E22;font-variant-numeric:lining-nums}.du-pt.no{visibility:hidden}',
    '.du-fly{position:absolute;z-index:8;width:38px;height:38px;margin:-19px 0 0 -19px;border-radius:50%;border:3px solid #FBF5F0;color:#fff;font:600 17px/32px var(--serif);text-align:center;pointer-events:none;opacity:0;font-variant-numeric:lining-nums}',
    /* můj výsledek hotový, čeká se */
    '.du-done{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center}.du-slip{min-width:min(250px,90cqw);padding:20px 26px;border-radius:20px;background:var(--cream);color:#2B1E22;box-shadow:0 7px 0 #1F1519,inset 0 7px 0 var(--me);display:flex;flex-direction:column;gap:6px;animation:duStamp .34s cubic-bezier(.2,1.4,.4,1) both}.du-slip .v{font:600 clamp(40px,13cqmin,72px)/1.05 var(--serif);color:var(--med);font-variant-numeric:lining-nums tabular-nums}.du-slip .du-sm{color:#6E595F}.du-slip .du-tag{background:none;color:#6E595F;padding:0}',
    '@keyframes duStamp{from{opacity:0;transform:scale(1.18)}to{opacity:1;transform:none}}',
    '.du-wait{min-height:20px;color:var(--cream);animation:duBreath 1.6s ease-in-out infinite}@keyframes duBreath{50%{opacity:.6}}',
    /* konec */
    '.du-sum{width:100%;display:flex;flex-direction:column;text-align:left;font-size:13px;background:var(--cream);color:#2B1E22;border-radius:16px;padding:4px 12px}.du-sum div{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;padding:clamp(3px,.7cqh,8px) 0;border-top:1px solid #EADDD7;font-variant-numeric:tabular-nums lining-nums}.du-sum div:first-child{border-top:0}',
    '.du-sum .c{color:#6E595F;text-align:center;font-size:12px}.du-sum .b{text-align:right}.du-sum .w{font-weight:600}.du-sum .a.w{color:#A8365A}.du-sum .b.w{color:#2F5A7C}',
    '.du-fin{display:flex;align-items:center;gap:18px;margin:12px 0 6px;font:600 clamp(42px,14cqmin,80px)/1 var(--serif);font-variant-numeric:lining-nums}.du-fin .t,.du-fin .m{display:flex;align-items:center;justify-content:center;min-width:1.5em;height:1.4em;border-radius:18px;background:#BE4668;box-shadow:0 6px 0 #7E2942;color:#fff}.du-fin .m{background:#3F6C8F;box-shadow:0 6px 0 #274661}.du-fin .x{color:var(--dim);font-size:.55em}',
    '.du-fin .won{animation:duWon .7s .45s cubic-bezier(.3,1.6,.5,1) both}@keyframes duWon{from{transform:none}to{transform:translateY(-6px) scale(1.14)}}',
    '.du-off{position:absolute;left:18px;right:18px;bottom:calc(18px + env(safe-area-inset-bottom));z-index:5;padding:9px 12px;border-radius:14px;background:var(--cream);color:#2B1E22;box-shadow:0 4px 0 #1F1519;font-size:13px;line-height:1.35;text-align:center;pointer-events:none}',
    /* společné prvky: klávesy, velké tlačítko, dotek */
    '.du-k{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:16px;background:var(--cream);color:#2B1E22;box-shadow:0 5px 0 #B59C98;font-weight:600;transition:transform .07s}.du-k:active{transform:translateY(4px)}',
    '.du-k.bad{background:#F4C9C3!important;box-shadow:0 5px 0 #C0392B!important}.du-k.ok{background:#CDE5D6!important;box-shadow:0 2px 0 #4E8F6B!important;transform:translateY(3px)}.du-lock .du-k{pointer-events:none}',
    '.du-pen{position:absolute;left:50%;top:6%;transform:translateX(-50%);padding:8px 18px;border-radius:18px;background:#D8483A;box-shadow:0 4px 0 #8C261D;color:#fff;font:600 20px/1.2 var(--serif);pointer-events:none;z-index:4;font-variant-numeric:lining-nums tabular-nums;animation:duPen .8s ease-out both}',
    '@keyframes duPen{0%{opacity:0;transform:translate(-50%,10px) scale(.8)}18%{opacity:1;transform:translate(-50%,0) scale(1.1)}30%,75%{opacity:1;transform:translate(-50%,0)}100%{opacity:0;transform:translate(-50%,-14px)}}',
    '.du-ring{position:absolute;z-index:6;width:64px;height:64px;margin:-32px 0 0 -32px;border-radius:50%;border:3px solid var(--mel);pointer-events:none;opacity:0}',
    '.du-go{all:unset;box-sizing:border-box;cursor:pointer;flex:none;min-height:clamp(56px,11cqh,76px);min-width:min(230px,70cqw);padding:0 26px;border-radius:20px;background:var(--me);color:#fff;box-shadow:0 6px 0 var(--med),0 8px 0 #1F1519;font:600 clamp(19px,3.6cqmin,24px)/1 var(--serif);text-align:center;display:flex;align-items:center;justify-content:center;margin-bottom:8px;transition:transform .07s}.du-go:active,.du-go.hit{transform:translateY(5px)}',
    '.du-tri{flex:none;display:flex;gap:9px;justify-content:center}.du-tri span{min-width:clamp(76px,16cqw,104px);height:36px;padding:0 8px;border-radius:12px;background:#21161B;font-size:14px;font-weight:600;line-height:36px;text-align:center;color:#B39EA5;font-variant-numeric:tabular-nums}.du-tri span.f{background:var(--cream);color:#2B1E22;animation:duStamp .3s ease-out}.du-tri span.n{box-shadow:inset 0 -3px 0 var(--mel);color:var(--cream)}',
    '.du-full{position:absolute;inset:0;cursor:pointer}',
    /* lampička: dvě vrstvy, rozsvícení jen mění průhlednost */
    '.du-lamp{border-radius:18px}.du-lamp .glow{position:absolute;inset:0;border-radius:18px;background:#8A6A3C;opacity:0;will-change:opacity}.du-lamp.on .glow{opacity:1}',
    '.du-lamp .st{position:relative;width:min(92cqw,calc((100cqh - 130px) * .8));aspect-ratio:4/5;flex:none}.du-lamp .st>div{position:absolute;inset:0;will-change:opacity}.du-lamp .st svg{width:100%;height:100%}.du-lamp .lit{opacity:0}.du-lamp.on .lit{opacity:1}.du-lamp.on .dark{opacity:0}',
    '.du-lamp .m{position:relative;min-height:36px;font:600 clamp(24px,6cqmin,36px)/36px var(--serif);font-variant-numeric:lining-nums tabular-nums}.du-lamp.on .m{color:#fff}.du-lamp .du-tri{position:relative}',
    /* ručička */
    '.du-dial{position:relative;flex:none;width:min(97cqw,calc((100cqh - 156px) * 1.495),640px);aspect-ratio:320/214}.du-dial>.fc{position:absolute;inset:0}.du-dial svg{width:100%;height:100%}.du-dial .nd{position:absolute;left:48.8%;width:2.4%;top:17.3%;height:62.6%;transform-origin:50% 94.8%;background:#B8323A;clip-path:polygon(38% 0,62% 0,100% 96%,80% 100%,20% 100%,0 96%);will-change:transform}',
    /* stopky */
    '.du-watch{position:relative;flex:none;width:min(84cqw,calc((100cqh - 170px) * .882),420px);aspect-ratio:240/272;container-type:size}.du-watch>.fc,.du-watch>.d{position:absolute;inset:0}.du-watch svg{width:100%;height:100%}.du-watch .hand{position:absolute;left:49.2%;width:1.6%;top:26.5%;height:38.5%;border-radius:2px;transform-origin:50% 78%;will-change:transform;transition:opacity .4s}.du-watch .hand.gone{opacity:0}',
    '.du-watch .d{left:0;right:0;top:62%;bottom:auto;text-align:center;color:#2B1E22;font:600 17cqw/1 var(--serif);font-variant-numeric:tabular-nums lining-nums;transition:opacity .5s}.du-watch.stop .crown{transform:translateY(8px)}',
    '.du-goal{flex:none;display:flex;align-items:baseline;gap:10px;padding:7px 22px 9px;border-radius:10px;background:var(--brass);box-shadow:0 4px 0 #6D5024;color:#2B1E22;font-size:14px;font-weight:600}.du-goal b{font:600 26px/1 var(--serif);font-variant-numeric:lining-nums}',
    /* mřížky */
    '.du-g{display:grid;gap:clamp(5px,1.6cqmin,10px)}.du-g .du-k svg{width:80%;height:80%}',
    '.du-num .du-k{font:600 clamp(22px,8cqmin,44px)/1 var(--serif);font-variant-numeric:lining-nums}.du-num .du-k.ok{color:#3E7356}',
    '.du-o4{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:min(100%,560px);padding-bottom:5px}.du-o4 .du-k,.du-o2 .du-k{height:clamp(54px,13cqh,96px);font:600 clamp(26px,6cqmin,40px)/1 var(--serif);font-variant-numeric:lining-nums}.du-o2{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(100%,520px);padding-bottom:5px}.du-o2 .du-k{height:clamp(58px,18cqh,132px);font-size:clamp(28px,7cqmin,44px)}',
    '.du-say{flex:none;min-height:24px;font-size:clamp(16px,3.8cqmin,22px);font-weight:600;text-align:center}',
    '.du-field{flex:1 1 0;min-height:0;width:100%;max-width:640px;border-radius:16px;background:#F4E9DA;box-shadow:0 5px 0 #1F1519;padding:4px}.du-field svg{width:100%;height:100%}',
    /* barva, ne slovo */
    '.du-flash{flex:none;width:min(100%,520px);height:28cqh;border-radius:18px;background:#FFFCF8;box-shadow:0 6px 0 #1F1519;display:flex;align-items:center;justify-content:center}.du-word{font:700 clamp(40px,15cqw,104px)/1.1 var(--sans);letter-spacing:-.01em}',
    /* počty: břidlicová tabulka */
    '.du-slate{flex:none;position:relative;width:min(100%,520px);height:34cqh;border-radius:16px;background:#8A5A3C;box-shadow:0 6px 0 #1F1519,inset 0 2px 0 #B07C55;padding:10px}.du-slate>div{width:100%;height:100%;border-radius:9px;background:#28393A;box-shadow:inset 0 3px 0 #1C2A2B;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px}',
    '.du-big{font:600 clamp(34px,13cqmin,84px)/1.05 var(--serif);color:#F4F1E6;font-variant-numeric:lining-nums tabular-nums;text-align:center}.du-tally{display:flex;gap:7px;height:14px}.du-tally i{width:4px;height:14px;border-radius:2px;background:#4C6263;transform:rotate(12deg)}.du-tally i.f{background:#F4F1E6}',
    /* ponožky */
    '.du-clothes{position:relative;width:min(100%,520px);height:27cqh;flex:none}.du-clothes .l{position:absolute;left:0;right:0;top:0;width:100%;height:100%}.du-clothes .s{position:absolute;left:50%;top:12px;height:calc(100% - 14px);aspect-ratio:1;transform:translateX(-50%);transform-origin:50% 0;animation:duSwing .7s ease-out}.du-clothes .s svg{height:100%;width:100%}',
    '@keyframes duSwing{0%{transform:translateX(-50%) rotate(9deg)}35%{transform:translateX(-50%) rotate(-6deg)}65%{transform:translateX(-50%) rotate(3deg)}100%{transform:translateX(-50%)}}',
    /* ozvěna: skříňka se čtyřmi tlačítky */
    '.du-pads{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(96cqw,calc(100cqh - 90px),560px);aspect-ratio:1;padding:14px;border-radius:34px;background:#1F1519;box-shadow:0 6px 0 #150E11,inset 0 2px 0 #3A2A31}',
    '.du-pad{all:unset;box-sizing:border-box;cursor:pointer;border-radius:24px;display:flex;align-items:center;justify-content:center;background:var(--c);color:var(--i);box-shadow:0 6px 0 var(--d);transition:transform .07s}.du-pad svg{width:40%}',
    '.du-pad[data-i="0"]{--c:#7E3A4E;--d:#552432;--i:#C98394;--h:#F0668F}.du-pad[data-i="1"]{--c:#2F516B;--d:#1F374A;--i:#7FA3BF;--h:#57A6DE}.du-pad[data-i="2"]{--c:#8A6A24;--d:#5C4614;--i:#CFAE62;--h:#FFC93F}.du-pad[data-i="3"]{--c:#386049;--d:#244032;--i:#80AD92;--h:#5CC48B}',
    '.du-pad.on{background:var(--h);color:#fff;transform:translateY(3px) scale(1.035);box-shadow:0 3px 0 var(--d),0 0 0 4px #FBF5F0}',
    '.du-dots{flex:none;display:flex;gap:9px;height:14px}.du-dots i{width:14px;height:14px;border-radius:50%;background:#1F1519}.du-dots i.f{background:var(--mel)}',
    /* lano, bubínek */
    '.du-rope{flex:none;width:min(100%,76cqh,700px);border-radius:14px;overflow:hidden}.du-rope svg{width:100%;height:auto;max-height:38cqh}',
    '.du-beat{position:relative;flex:none;width:min(84cqw,calc(100cqh - min(50cqw,38cqh) - 64px),420px);aspect-ratio:1}.du-beat>*{position:absolute}.du-beat>.dr{inset:0}.du-beat>.dr svg{width:100%;height:100%}',
    '.du-beat .rg{left:27.5%;top:27.5%;width:45%;height:45%;border-radius:50%;border:4px solid var(--cream);opacity:0;will-change:transform}.du-beat .rg.b{border-width:2px;border-color:var(--mel)}.du-beat .fl{left:27.5%;top:27.5%;width:45%;height:45%;border-radius:50%;background:var(--me);opacity:0}',
    '.du-pow{flex:none;min-height:22px;font-size:clamp(15px,3.4cqmin,20px);font-weight:600;text-align:center}',
    /* kaštany */
    '.du-sky{position:absolute;top:0;bottom:6px;left:50%;transform:translateX(-50%);width:min(100%,460px);border-radius:18px;background:linear-gradient(#D9C3B4,#F6E9DA 70%);box-shadow:0 5px 0 #1F1519;overflow:hidden}.du-sky .br{position:absolute;left:0;right:0;top:-4px}.du-sky .br svg{width:100%;height:auto}.du-sky .gr{position:absolute;left:0;right:0;bottom:0;height:13%}.du-sky .gr svg{width:100%;height:100%}.du-sky .it{position:absolute;left:0;top:0;width:13%;will-change:transform}.du-sky .bk{position:absolute;left:0;bottom:7%;width:25%;will-change:transform}',
    '.du-glass{flex:none}.du-glass svg{height:min(calc(100cqh - 110px),96cqw,560px);width:auto}',
    '.du-eye{flex:none;border-radius:16px;background:#A9784F;box-shadow:0 6px 0 #1F1519,inset 0 2px 0 #C99A70;padding:9px}.du-eye svg{height:min(calc(100cqh - 196px),calc(86.6cqw - 18px),520px);width:auto;max-width:100%}',
    '.du-way svg{width:100%;height:100%}',
    /* „+1" nad košíkem */
    '.du-sky .pl{position:absolute;left:0;bottom:20%;width:25%;text-align:center;font:600 24px/1 var(--serif);color:#2F6B48;pointer-events:none;opacity:0;font-variant-numeric:lining-nums}.du-sky .pl.no{color:#A52A1E}',
    /* omezený pohyb: hry.html animace zkrátí na okamžik — hláška by zmizela a „čekám" by blikalo */
    '@media (prefers-reduced-motion:reduce){.du-pen,.du-wait{animation:none!important}}'
  ].join('\n');
  Z.addCss = function () { if (document.getElementById('du-css')) return; var s = document.createElement('style'); s.id = 'du-css'; s.textContent = CSS; document.head.appendChild(s); };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — hrací plochy, 1. část: reakce, odhad času a míry.
   Z.play[id](box, q, c) → { frame(t)?, force() }: q = obsah ze semínka, c = pomocníci (viz 50_view.js).
   c.done(res) ohlásí výsledek; force() ho vrátí ve chvíli, kdy vypršel čas. Časy jsou vždy místní měření telefonu. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play = {};
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  Z.clamp = clamp;
  /* tři políčka s výsledky pokusů */
  function tries(c, n) {
    var w = c.el('div', 'du-tri'), a = []; for (var i = 0; i < n; i++) { a.push(c.el('span', null, String(i + 1))); w.appendChild(a[i]); }
    return { el: w, set: function (list, fmt) { a.forEach(function (s, i) { s.className = i < list.length ? 'f' : (i === list.length ? 'n' : ''); s.textContent = i < list.length ? fmt(list[i]) : String(i + 1); }); } };
  }
  Z.tries = tries;
  function sum(a) { return a.reduce(function (x, y) { return x + y; }, 0); }

  P.lampa = function (box, q, c) {
    var MAX = C.D.lampa.MAX, r = c.saved || { a: [], e: 0 }, on = false, lit = 0, quiet = 0, m = c.el('div', 'm', 'Čekej…'), lamp = c.el('div', 'st', [c.el('div', 'dark'), c.el('div', 'lit')]), tr = tries(c, 3);
    lamp.firstChild.innerHTML = A.lampScene(false); lamp.lastChild.innerHTML = A.lampScene(true);
    var w = c.el('div', 'du-in du-lamp', [c.el('div', 'glow'), m, lamp, tr.el]); box.appendChild(w);
    function fmt(x) { return x >= MAX ? '—' : x + ' ms'; }
    function show() { tr.set(r.a, fmt); }
    function res() { var a = r.a.slice(); while (a.length < 3) a.push(MAX); return { x: sum(a), y: 0, n: r.a.length, m: 3, e: r.e }; }
    function push(ms, t, txt) {
      on = false; w.classList.remove('on'); r.a.push(ms); quiet = t + 550; m.textContent = txt; c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3');
      if (r.a.length >= 3) c.done(res());
    }
    show(); w.setAttribute('data-hit', '1');
    c.down(w, function (t) {
      if (r.a.length >= 3) return;
      if (on && t - lit >= 80) { c.haptic(12); push(clamp(Math.round(t - lit), 1, MAX), t, clamp(Math.round(t - lit), 1, MAX) + ' ms'); return; }
      if (!on && (t < quiet || t < 250)) return;             /* do 80 ms po rozsvícení to nemůže být reakce, jen tip */
      r.e++; c.haptic(40); c.shake(); push(MAX, t, 'Moc brzy');
    });
    return { frame: function (t) {
      var i = r.a.length; if (i >= 3) return;
      if (on) { if (t - lit >= MAX) push(MAX, t, 'Pozdě'); return; }
      if (t >= q.at[i]) { if (t - q.at[i] > 400) { push(MAX, t, 'Prošvihnuto'); return; } on = true; lit = t; w.classList.add('on'); m.textContent = 'Teď!'; }
      else if (t > quiet + 250 && m.textContent !== 'Čekej…') m.textContent = 'Čekej…';
    }, force: res };
  };

  P.rucicka = function (box, q, c) {
    var MISS = C.D.rucicka.MISS, LIM = 4000, r = c.saved || { a: [] }, t0 = Math.max(120, c.t()), stopped = 0, tr = tries(c, 3);
    var stopBtn = c.el('div', { class: 'du-go', role: 'button', text: 'Stop' }), dial = c.el('div', 'du-dial'), w = c.el('div', 'du-in', [dial, tr.el, stopBtn]), full = c.el('div', 'du-full');
    var face = c.el('div', 'fc'), nd = c.el('div', 'nd'), hub = c.el('div', 'fc'); face.innerHTML = A.gaugeFace(); hub.innerHTML = A.gaugeHub(c.me === 'teri' ? K.rose : K.blue); dial.appendChild(face); dial.appendChild(nd); dial.appendChild(hub);
    box.appendChild(w); box.appendChild(full);
    var tg = dial.querySelector('.tg'), tl = dial.querySelector('.tl');
    function pt(p, rad) { var a = Math.PI * (1 - p); return (160 + Math.cos(a) * rad).toFixed(1) + ' ' + (164 - Math.sin(a) * rad).toFixed(1); }
    function target() { var g = q.a[Math.min(2, r.a.length)].g; stopBtn.classList.remove('hit'); tg.setAttribute('d', 'M' + pt(g - 0.03, 126) + 'A126 126 0 0 1 ' + pt(g + 0.03, 126)); tl.setAttribute('d', 'M' + pt(g, 109) + 'L' + pt(g, 143)); }
    function pos(t) { var a = q.a[Math.min(2, r.a.length)], u = (a.s + Math.max(0, t - t0) / 1000 * a.v) % 2; return u < 1 ? u : 2 - u; }
    function draw(p) { nd.style.transform = 'rotate(' + ((p - 0.5) * 180).toFixed(2) + 'deg)'; }
    function show() { tr.set(r.a, function (x) { return x >= MISS ? '—' : C.dec(x / 10, 1) + '°'; }); }
    function res() { var a = r.a.slice(); while (a.length < 3) a.push(MISS); return { x: sum(a), y: 0, n: r.a.length, m: 3 }; }
    function stop(t, miss) {
      if (stopped || r.a.length >= 3 || t < t0 + 150) return; var p = pos(t), err = miss ? MISS : Math.min(MISS, Math.round(Math.abs(p - q.a[r.a.length].g) * 1800));
      draw(p); stopped = t; stopBtn.classList.add('hit'); r.a.push(err); c.haptic(err < 40 ? 30 : 12); c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3');
    }
    target(); show(); draw(pos(c.t())); c.down(full, function (t) { stop(t); }); full.setAttribute('data-hit', '1');
    return { frame: function (t) {
      if (stopped) { if (t - stopped > 850) { if (r.a.length >= 3) { c.done(res()); return; } stopped = 0; t0 = t; target(); } return; }
      if (t - t0 > LIM) { stop(t, true); return; }
      draw(pos(t));
    }, force: res, _pos: pos, _st: function () { return { n: r.a.length, stopped: !!stopped }; } };
  };

  P.stopky = function (box, q, c) {
    var HIDE = C.D.stopky.HIDE, MISS = C.D.stopky.MISS, d = c.el('div', 'd', '0,0'), over = false, col = c.me === 'teri' ? K.rose : K.blue;
    var cs = c.el('div', 'fc'), hand = c.el('div', 'hand'), hub = c.el('div', 'fc'), watch = c.el('div', 'du-watch', [cs, hand, hub, d]), go = c.el('div', { class: 'du-go', role: 'button', text: 'Stop' });
    cs.innerHTML = A.watchCase(col); hub.innerHTML = A.watchHub(); hand.style.background = col;
    var w = c.el('div', 'du-in', [watch, c.el('div', 'du-goal', [c.el('span', null, 'Zastav na'), c.el('b', null, C.sec(q.n, 1) + ' s')]), go]), full = c.el('div', 'du-full');
    box.appendChild(w); box.appendChild(full); full.setAttribute('data-hit', '1');
    c.down(full, function (t) {
      if (over || t < 700) return; over = true; c.haptic(16); var e = Math.round(t - q.n); go.classList.add('hit'); watch.classList.add('stop');
      c.done({ x: Math.min(MISS - 1, Math.abs(e)), y: 0, n: 1, m: 1, v: e });
    });
    /* ručička běží jen do zakrytí času, jinak by ho prozradila */
    return { frame: function (t) {
      var hid = t > HIDE; if (!hid) { d.textContent = C.sec(Math.max(0, t), 1); hand.style.transform = 'rotate(' + (Math.max(0, t) * 0.036).toFixed(1) + 'deg)'; }
      else if (!hand.classList.contains('gone')) hand.classList.add('gone');
      if (hid && d.textContent !== '?') { d.style.opacity = '0'; if (t > HIDE + 520) { d.textContent = '?'; d.style.opacity = '.45'; } } },
      force: function () { return { x: MISS, y: 0, n: 0, m: 1, v: 0 }; } };
  };

  P.odoka = function (box, q, c) {
    var MISS = C.D.odoka.MISS, r = c.saved || { a: [] }, val = 0, moved = false, showT = 0, ask = c.el('div', 'du-say'), eye = c.el('div', 'du-eye'), tr = tries(c, 3), col = c.me === 'teri' ? K.rose : K.blue;
    var go = c.el('button', { class: 'du-go', text: 'Hotovo', 'data-act': 'ok' }), full = c.el('div', { class: 'du-full', 'data-drag': '1' });
    var w = c.el('div', 'du-in', [ask, eye, tr.el, go]); box.appendChild(full); box.appendChild(w); w.style.pointerEvents = 'none'; go.style.pointerEvents = 'auto';
    var NM = { '1/3': 'třetinu', '2/5': 'dvě pětiny', '3/4': 'tři čtvrtiny', '2/3': 'dvě třetiny', '1/5': 'pětinu' };
    function Q() { return q.q[Math.min(2, r.a.length)]; }
    function wedge(cx, cy, rad, from, ang, stroke, wd) {
      var f = function (a) { a = a * Math.PI / 180; return (cx + Math.cos(a) * rad).toFixed(1) + ' ' + (cy - Math.sin(a) * rad).toFixed(1); }, ar = function (a) { a = a * Math.PI / 180; return (cx + Math.cos(a) * 30).toFixed(1) + ' ' + (cy - Math.sin(a) * 30).toFixed(1); };
      return '<path d="M' + ar(from) + 'A30 30 0 0 0 ' + ar(from + ang) + 'L' + cx + ' ' + cy + 'z" fill="' + stroke + '" fill-opacity=".2"/><path d="M' + f(from) + 'L' + cx + ' ' + cy + 'L' + f(from + ang) + '" fill="none" stroke="' + stroke + '" stroke-width="' + (wd || 8) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    }
    function ln(x1, y1, x2, y2, s, wd) { return '<path d="M' + x1 + ' ' + y1 + 'L' + x2 + ' ' + y2 + '" stroke="' + s + '" stroke-width="' + wd + '" stroke-linecap="round" fill="none"/>'; }
    /* bez dílků a mřížky — odhad musí zůstat od oka */
    var SHEET = '<rect x="0" y="0" width="300" height="260" rx="10" fill="#FBF5F0"/>' + [[13, 13], [287, 13], [13, 247], [287, 247]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="6" fill="#C79A45"/><circle cx="' + (p[0] - 1.5) + '" cy="' + (p[1] - 1.5) + '" r="2" fill="#F5DDA0"/>'; }).join('');
    function knob(x, y) { return '<circle cx="' + x + '" cy="' + (y + 3) + '" r="17" fill="#2B1E22" fill-opacity=".22"/><circle cx="' + x + '" cy="' + y + '" r="17" fill="' + col + '"/><circle cx="' + x + '" cy="' + y + '" r="10" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="3"/>'; }
    function draw(rev) {
      var x = Q(), g = '', L = 200, v = val, INK = '#2B1E22';
      if (x.k === 'delka') {
        var a = x.rot * Math.PI / 180, h = x.g * L / 2; ask.textContent = 'Stejně dlouhá čára';
        g = ln(150 - Math.cos(a) * h, 104 + Math.sin(a) * h, 150 + Math.cos(a) * h, 104 - Math.sin(a) * h, INK, 9);
        if (rev) g += ln(50, 246, 50 + x.g * L, 246, K.green, 9); g += ln(50, 228, 250, 228, '#E6D5C8', 4) + ln(50, 228, 50 + v * L, 228, col, 10) + knob(50 + v * L, 228);
      } else if (x.k === 'uhel') {
        ask.textContent = 'Stejně otevřený úhel';
        g = wedge(150, 78, 62, x.rot, x.g * 170, INK) + (rev ? wedge(150, 236, 84, 5, x.g * 170, K.green, 4) : '') + wedge(150, 236, 84, 5, v * 170, col);
        g += '<circle cx="150" cy="78" r="7" fill="#C79A45"/><circle cx="150" cy="236" r="7" fill="#C79A45"/>';
      } else {
        ask.textContent = 'Označ ' + NM[x.fr.join('/')] + ' zleva';
        g = '<rect x="30" y="124" width="240" height="44" rx="8" fill="#A9784F"/><rect x="30" y="114" width="240" height="44" rx="8" fill="#E7C9A0"/><path d="M30 122q0-8 8-8H' + (30 + v * 240) + 'V158H38q-8 0-8-8z" fill="' + col + '" fill-opacity=".8"/>' + (rev ? ln(30 + x.g * 240, 92, 30 + x.g * 240, 180, K.green, 6) : '') + ln(30 + v * 240, 100, 30 + v * 240, 188, INK, 5) + knob(30 + v * 240, 196);
      }
      eye.innerHTML = A.svg('0 0 300 260', SHEET + g); eye.setAttribute('data-v', v.toFixed(3));
    }
    function begin() { val = Q().s; moved = false; draw(); show(); go.textContent = 'Hotovo'; }
    function show() { tr.set(r.a, function (x) { return x >= MISS ? '—' : C.dec(x / 10, 1) + ' %'; }); }
    function err() { return moved ? Math.min(MISS, Math.round(Math.abs(val - Q().g) * 1000)) : MISS; }
    function res(cur) { var a = r.a.slice(); if (cur && a.length < 3 && !showT) a.push(err()); while (a.length < 3) a.push(MISS); return { x: sum(a), y: 0, n: r.a.length, m: 3 }; }
    function ok() { if (showT || r.a.length >= 3) return; if (!moved) { c.haptic(30); return; } var e = err(); draw(true); r.a.push(e); showT = c.t(); c.haptic(12); c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3'); }
    c.drag(full, function (dx) { if (showT) return; var W = eye.firstChild.getBoundingClientRect().width || 300; moved = true; val = clamp(val + dx / (W * (Q().k === 'dil' ? 0.8 : (Q().k === 'uhel' ? -0.75 : 0.667))), 0.02, 1); draw(); });
    c.down(go, ok); begin();
    return { frame: function (t) { if (showT && t - showT > 900) { showT = 0; if (r.a.length >= 3) c.done(res()); else begin(); } }, force: function () { return res(true); } };
  };

  P.nalevani = function (box, q, c) {
    var MISS = C.D.nalevani.MISS, r = c.saved || { a: [], e: 0 }, hold = 0, lvl = 0, showT = 0, say = c.el('div', 'du-say', 'Drž a nalévej'), gl = c.el('div', 'du-glass'), tr = tries(c, 3), full = c.el('div', { class: 'du-full', 'data-hit': '1' });
    /* vnitřek sklenice: y 240 (dno) … 60 (okraj) */
    var SH = ['M72 60H188L174 240H86z', 'M60 60H200V222q0 18-18 18H78q-18 0-18-18z', 'M88 60H172C172 110 204 130 204 180T170 240H90Q56 230 56 180T88 60z'];
    var drink = c.me === 'teri' ? K.rose : '#4A7FA6', light = c.me === 'teri' ? '#E58AA4' : '#8FBAD8';
    var w = c.el('div', 'du-in', [say, gl, tr.el]); box.appendChild(w); box.appendChild(full);
    function Q() { return q.q[Math.min(2, r.a.length)]; }
    function build() {
      var x = Q(); gl.innerHTML = A.glass(r.a.length, SH[x.s], 240 - x.g * 180, drink, light);
      lvl = 0; say.textContent = 'Drž a nalévej';
    }
    function level(t) { var d = Math.max(0, t - hold), v = Q().v / 1000; return d < 300 ? v * d * d / 600 : v * (d - 150); }      /* proud se půl okamžiku rozbíhá */
    function draw() { var y = 240 - Math.min(1, lvl) * 180; gl.querySelector('.w').setAttribute('transform', 'translate(0 ' + (y - 240).toFixed(1) + ')'); gl.querySelector('.j').setAttribute('opacity', hold ? '1' : '0'); gl.querySelector('.js').setAttribute('transform', 'translate(130 47) scale(1 ' + Math.max(0, y - 47).toFixed(1) + ')'); }
    function show() { tr.set(r.a, function (x) { return x >= MISS ? '—' : C.dec(x / 10, 1) + ' %'; }); }
    function err() { return Math.min(MISS, Math.round(Math.abs(Math.min(lvl, 1.05) - Q().g) * 1000)); }
    function res() { var a = r.a.slice(); if (hold) a.push(err()); while (a.length < 3) a.push(MISS); return { x: sum(a), y: 0, n: r.a.length, m: 3, e: r.e }; }
    function stop(t) {
      if (!hold) return; lvl = level(t); if (lvl < 0.02) { hold = 0; lvl = 0; draw(); return; }
      var over = lvl >= 1; hold = 0; draw(); if (over) { r.e++; c.shake(); } var e = err(), d = lvl - Q().g; r.a.push(e); showT = t; c.haptic(over ? 40 : 14); c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3');
      say.textContent = over ? 'Přelito' : (e < 8 ? 'Skoro na vlásek' : (d > 0 ? 'Trochu moc' : 'Trochu málo'));
    }
    build(); show();
    c.down(full, function (t) { if (showT || hold || r.a.length >= 3) return; hold = t; say.textContent = 'Pusť u rysky'; }, stop);
    return { frame: function (t) { if (hold) { lvl = level(t); if (lvl >= 1) { stop(t); return; } draw(); } else if (showT && t - showT > 900) { showT = 0; if (r.a.length >= 3) c.done(res()); else build(); } }, force: res, _level: function () { return lvl; } };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — hrací plochy, 2. část: hledání, počítání, paměť (závody s trestnými vteřinami). */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play;
  /* závod: n splněných z m, e chyb po pen ms */
  function racer(box, c, m, pen, next) {
    var r = c.saved || { n: 0, e: 0 }, lockT = 0;
    var R = { r: r,
      ok: function (t) { r.n++; c.save(r); c.haptic(10); c.prog(r.n / m, r.n + '/' + m); if (r.n >= m) c.done(C.race(m, m, t + r.e * pen, r.e)); else next(); },
      bad: function (btn) {
        r.e++; c.save(r); c.haptic(45); c.shake(); var b = c.el('div', 'du-pen', '+' + C.dec(pen / 1000, pen % 1000 ? 1 : 0) + ' s'); box.appendChild(b); setTimeout(function () { b.remove(); }, 800);
        if (btn) { btn.classList.add('bad'); setTimeout(function () { btn.classList.remove('bad'); }, 450); }
        lockT = c.t() + 450; box.classList.add('du-lock'); setTimeout(function () { box.classList.remove('du-lock'); }, 450);
      },
      locked: function () { return c.t() < lockT; },
      res: function () { return C.race(r.n, m, c.D + r.e * pen, r.e); } };
    if (r.n) c.prog(r.n / m, r.n + '/' + m);
    return R;
  }
  function wrap(box, kids) { box.textContent = ''; var w = Z.ui('div', 'du-in', kids); box.appendChild(w); return w; }
  /* strana čtvercového políčka mřížky, aby se vešla do plochy */
  function cell(box, cols, rows, gap, resW, resH, max) { var b = box.getBoundingClientRect(); return Math.floor(Math.min((b.width - resW - gap * (cols - 1)) / cols, (b.height - resH - gap * (rows - 1)) / rows, max)); }

  P.kolik = function (box, q, c) {
    var NM = ['červených', 'modrých', 'žlutých'], R;
    function next() {
      var x = q.q[R.r.n], g = x.it.map(function (i) { return '<g transform="translate(' + (30 + (i[0] % 6) * 60 + i[2] * 26).toFixed(1) + ' ' + (32 + Math.floor(i[0] / 6) * 60 + i[3] * 20).toFixed(1) + ') rotate(' + i[4] + ')">' + A.leafIn(i[1]) + '</g>'; }).join('');
      var f = c.el('div', 'du-field'); f.innerHTML = A.svg('0 0 360 304', g);
      var o = c.el('div', 'du-o4', x.o.map(function (v) { var b = c.el('button', { class: 'du-k', 'data-v': String(v), text: String(v) }); c.down(b, function (t) { if (R.locked()) return; if (v === x.n) R.ok(t); else R.bad(b); }); return b; }));
      wrap(box, [c.el('div', { class: 'du-say', text: x.mix ? 'Kolik je ' + NM[x.c] + ' lístků?' : 'Kolik je tu lístků?' }), f, o]).setAttribute('data-ok', String(x.n));
    }
    R = racer(box, c, 3, C.D.kolik.PEN, next); next();
    return { force: R.res };
  };

  P.jiny = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], s = cell(box, x.s, x.s, 9, 4, 12, 150), g = c.el('div', { class: 'du-g', style: 'gap:9px;grid-template-columns:repeat(' + x.s + ',' + s + 'px)' });
      for (var i = 0; i < x.s * x.s; i++) (function (i) {
        var b = c.el('button', { class: 'du-k', style: 'height:' + s + 'px', 'data-i': String(i), 'aria-label': 'obrázek ' + (i + 1) }); b.innerHTML = A.odd[x.k](i === x.i ? 1 : 0);
        c.down(b, function (t) { if (R.locked()) return; if (i === x.i) R.ok(t); else R.bad(b); }); g.appendChild(b);
      })(i);
      wrap(box, [g]).setAttribute('data-ok', String(x.i));
    }
    R = racer(box, c, 5, C.D.jiny.PEN, next); next();
    return { force: R.res };
  };

  P.poradi = function (box, q, c) {
    var ord = q.a.map(function (v, i) { return i; }).sort(function (x, y) { return q.a[x] - q.a[y]; }), R = racer(box, c, 12, C.D.poradi.PEN, function () { mark(); });
    var b0 = box.getBoundingClientRect(), wide = b0.width > b0.height * 1.1, cols = wide ? 4 : 3, rows = 12 / cols, sw = Math.min(170, (b0.width - 4 - 10 * (cols - 1)) / cols), sh = Math.min(170, (b0.height - 14 - 10 * (rows - 1)) / rows);
    var g = c.el('div', { class: 'du-g du-num', style: 'gap:10px;grid-template-columns:repeat(' + cols + ',' + Math.floor(sw) + 'px)' }), bs = q.a.map(function (v, i) {
      var b = c.el('button', { class: 'du-k', style: 'height:' + Math.floor(Math.min(sh, sw)) + 'px', 'data-v': String(v), text: String(v) });
      c.down(b, function (t) { if (R.locked() || ord.indexOf(i) < R.r.n || R.r.n >= 12) return; if (ord[R.r.n] === i) R.ok(t); else R.bad(b); }); g.appendChild(b); return b;
    });
    function mark() { ord.slice(0, R.r.n).forEach(function (i) { bs[i].classList.add('ok'); }); }
    wrap(box, [g]); mark();
    return { force: R.res };
  };

  P.barvy = function (box, q, c) {
    var NM = ['ČERVENÁ', 'MODRÁ', 'ZELENÁ', 'ŽLUTÁ'], CO = [K.rose, K.blue, K.green, K.gold], DK = [K.roseD, K.blueD, K.greenD, K.goldD], LB = ['červená', 'modrá', 'zelená', 'žlutá'], R, word = c.el('div', 'du-word');
    function next() { var x = q.q[R.r.n]; word.textContent = NM[x[0]]; word.style.color = x[1] === 3 ? '#D9981A' : CO[x[1]]; word.setAttribute('data-ok', String(x[1])); if (!c.reduced) try { word.animate([{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 110 }); } catch (e) {} }
    R = racer(box, c, 9, C.D.barvy.PEN, next);
    var o = c.el('div', 'du-o2', q.o.map(function (k) { var b = c.el('button', { class: 'du-k', style: 'background:' + CO[k] + ';box-shadow:0 6px 0 ' + DK[k], 'data-c': String(k), 'aria-label': LB[k] }); c.down(b, function (t) { if (R.locked() || R.r.n >= 9) return; if (q.q[R.r.n][1] === k) R.ok(t); else R.bad(null); }); return b; }));
    wrap(box, [c.el('div', 'du-flash', [word]), o]); next();
    return { force: R.res };
  };

  P.pocty = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], o = c.el('div', 'du-o2', x.o.map(function (v) { var b = c.el('button', { class: 'du-k', 'data-v': String(v), text: String(v) }); c.down(b, function (t) { if (R.locked()) return; if (v === x.v) R.ok(t); else R.bad(b); }); return b; }));
      var tl = c.el('div', 'du-tally'); for (var i = 0; i < 6; i++) tl.appendChild(c.el('i', i < R.r.n ? 'f' : ''));
      wrap(box, [c.el('div', 'du-slate', [c.el('div', null, [c.el('div', 'du-big', x.t), tl])]), o]).setAttribute('data-ok', String(x.v));
    }
    R = racer(box, c, 6, C.D.pocty.PEN, next); next();
    return { force: R.res };
  };

  P.ponozky = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], n = x.g.length, b0 = box.getBoundingClientRect(), wide = b0.width > b0.height * 1.25, cols = wide ? (n === 8 ? 4 : 6) : (n === 8 ? 3 : 3), rows = Math.ceil(n / cols);
      if (!wide) { cols = 4; rows = n / 4; }
      var s = cell(box, cols, rows, 9, 4, b0.height * 0.27 + 36, 140);
      var top = c.el('div', 'du-clothes'); top.innerHTML = '<svg class="l" viewBox="0 0 400 100" preserveAspectRatio="none"><path d="M16 9q184 14 368 0" fill="none" stroke="#C9995F" stroke-width="3" vector-effect="non-scaling-stroke"/><rect x="6" y="2" width="12" height="96" rx="3" fill="#8A5A3C"/><rect x="382" y="2" width="12" height="96" rx="3" fill="#8A5A3C"/></svg><div class="s">' + A.sock(x.g[x.i][0], x.g[x.i][1]) + '<svg viewBox="0 0 100 96" style="position:absolute;inset:0"><rect x="45" y="-8" width="9" height="24" rx="3" fill="#E7C9A0"/><rect x="45" y="3" width="9" height="4" fill="#8E6D2C"/></svg></div>';
      var g = c.el('div', { class: 'du-g', style: 'gap:9px;grid-template-columns:repeat(' + cols + ',' + s + 'px)' });
      x.g.forEach(function (k, i) { var b = c.el('button', { class: 'du-k', style: 'height:' + s + 'px', 'data-i': String(i), 'aria-label': 'ponožka ' + (i + 1) }); b.innerHTML = A.sock(k[0], k[1]); c.down(b, function (t) { if (R.locked()) return; if (i === x.i) R.ok(t); else R.bad(b); }); g.appendChild(b); });
      wrap(box, [top, g]).setAttribute('data-ok', String(x.i));
    }
    R = racer(box, c, 6, C.D.ponozky.PEN, next); next();
    return { force: R.res };
  };

  P.ozvena = function (box, q, c) {
    var LV = C.D.ozvena.LV, ON = 340, OFF = 100, mode = 'show', t0 = c.t() + 250, idx = 0, lit = -1, offT = 0, R;
    var say = c.el('div', 'du-say'), dots = c.el('div', 'du-dots'), SY = ['<circle cx="20" cy="20" r="13"/>', '<rect x="8" y="8" width="24" height="24" rx="4"/>', '<path d="M20 6l15 26H5z"/>', '<path d="M20 4l16 16-16 16L4 20z"/>'];
    var pads = [0, 1, 2, 3].map(function (i) { var b = c.el('button', { class: 'du-pad', 'data-i': String(i), 'aria-label': 'pole ' + (i + 1) }); b.innerHTML = '<svg viewBox="0 0 40 40" fill="currentColor" aria-hidden="true">' + SY[i] + '</svg>'; c.down(b, function (t) { tap(i, t); }); return b; });
    function light(i) { if (lit === i) return; if (lit >= 0) pads[lit].classList.remove('on'); lit = i; if (i >= 0) pads[i].classList.add('on'); }
    function draw() { var n = LV[Math.min(2, R.r.n)]; dots.textContent = ''; for (var i = 0; i < n; i++) dots.appendChild(c.el('i', mode === 'play' && i < idx ? 'f' : '')); }
    function start(delay, txt) { mode = 'show'; idx = 0; t0 = c.t() + delay; say.textContent = txt || 'Dívej se'; box.setAttribute('data-mode', 'show'); draw(); }
    function tap(i, t) {
      if (mode !== 'play') return; light(-1); light(i); offT = t + 160;
      if (q.a[idx] !== i) { R.r.e++; c.save(R.r); c.haptic(45); c.shake(); start(750, 'Vedle, ještě jednou'); return; }
      idx++; c.haptic(8); draw(); if (idx >= LV[R.r.n]) { mode = 'gap'; R.ok(t); }
    }
    R = racer(box, c, 3, 0, function () { start(600, 'Správně'); });
    wrap(box, [say, c.el('div', 'du-pads', pads), dots]); start(250);
    return { frame: function (t) {
      if (mode === 'show') {
        if (t < t0) { if (offT && t > offT) { light(-1); offT = 0; } return; }
        if (say.textContent !== 'Dívej se') say.textContent = 'Dívej se';
        var k = Math.floor((t - t0) / (ON + OFF)); if (k >= LV[R.r.n]) { light(-1); mode = 'play'; idx = 0; say.textContent = 'Teď ty'; box.setAttribute('data-mode', 'play'); draw(); return; }
        light((t - t0) - k * (ON + OFF) < ON ? q.a[k] : -1);
      } else if (offT && t > offT) { light(-1); offT = 0; }
    }, force: R.res };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — hrací plochy, 3. část: rytmus, cesta, chytání. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play, clamp = Z.clamp;

  P.lano = function (box, q, c) {
    var WIN = C.D.lano.WIN, OFF = C.D.lano.OFF, r = c.saved || { x: 0, n: 0, y: 0, i: 0 }, shown = 0, pow = c.el('div', 'du-pow', 'Ťukej, když se kruh dotkne okraje'), rope = c.el('div', 'du-rope'), beat = c.el('div', 'du-beat'), full = c.el('div', { class: 'du-full', 'data-hit': '1' });
    var hit = {}, lastTap = -1e9, mc = c.me === 'teri' ? K.rose : '#4A7FA6';
    rope.innerHTML = A.rope();
    var drum = c.el('div', 'dr'), ra = c.el('div', 'rg'), rb = c.el('div', 'rg b'), fl = c.el('div', 'fl'); drum.innerHTML = A.drum(mc); [drum, rb, ra, fl].forEach(function (e) { beat.appendChild(e); });
    box.appendChild(c.el('div', 'du-in', [rope, beat, pow])); box.appendChild(full);
    var mv = rope.querySelector('.mv');
    function res() { return { x: r.x, y: r.y, n: r.n, m: q.b.length }; }
    c.down(full, function (t) {
      if (t - lastTap < 90) return; lastTap = t; var b = -1, bd = 1e9; q.b.forEach(function (x, i) { var d = Math.abs(x - t); if (!hit[i] && i >= r.i && d < bd) { bd = d; b = i; } });
      var txt; if (b >= 0 && bd <= WIN) { hit[b] = 1; r.i = b + 1; var p = Math.round(100 * (1 - bd / WIN)); r.x += p; r.n++; txt = bd < 35 ? 'Přesně! +' + p : (q.b[b] > t ? 'Brzy +' : 'Pozdě +') + p; c.haptic(bd < 35 ? 18 : 8); fl.style.opacity = bd < 35 ? '.75' : '.35'; shown = t; if (!c.reduced) try { drum.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + (bd < 35 ? '.93' : '.97') + ')' }, { transform: 'scale(1)' }], { duration: 130 }); } catch (e) {} }
      else if (t > 600) { r.y++; r.x = Math.max(0, r.x - OFF); txt = 'Mimo −' + OFF; c.haptic(30); } else return;
      pow.textContent = txt; c.save(r); c.prog(Math.min(1, t / c.D), String(r.x), r.x);
    });
    var at = 0;
    return { frame: function (t) {
      if (shown && t - shown > 90) { fl.style.opacity = '0'; shown = 0; }
      var n = 0; while (n < q.b.length && q.b[n] < t - 60) n++;
      [ra, rb].forEach(function (e, k) { var d = q.b[n + k] === undefined ? 1e9 : q.b[n + k] - t; if (d > 900) { e.style.opacity = '0'; return; } e.style.opacity = k ? '.55' : '1'; e.style.transform = 'scale(' + ((54 + Math.max(-4, d) * 0.07) / 54).toFixed(3) + ')'; });
      var o = c.opp(), want = clamp(((c.me === 'teri' ? 1 : -1) * ((o && o.x) || 0) - (c.me === 'teri' ? 1 : -1) * r.x) * 0.16, -80, 80); at += (want - at) * 0.12; mv.setAttribute('transform', 'translate(' + at.toFixed(2) + ' 0)');
      if (t > q.b[q.b.length - 1] + WIN + 120) c.done(res());
    }, force: res };
  };

  P.cesta = function (box, q, c) {
    var N = 400, W = 300, H = 400, pts = [], i, s, HALF = 19, R = 10, r = c.saved || { n: 0, e: 0 }, say = null, freeze = 0, over = false;
    for (i = 0; i <= N; i++) { s = i / N; pts.push([W * (0.5 + q.a * Math.sin(Math.PI * 2 * q.f * s) + q.b * Math.sin(Math.PI * 2 * (q.g * s + q.h)) * Math.min(1, s * 6)), 374 - s * 326]); }
    /* délka podél cesty → postup v procentech je rovnoměrný */
    var len = [0]; for (i = 1; i <= N; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    function idxAt(f) { var L = len[N] * f; for (var j = 0; j <= N; j++) if (len[j] >= L) return j; return N; }
    var CP = [0, 0.2, 0.4, 0.6, 0.8].map(idxAt), at = CP[Math.min(4, Math.floor(r.n / 20))], x = pts[at][0], y = pts[at][1], d = 'M' + pts.filter(function (p, j) { return j % 4 === 0; }).map(function (p) { return p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join('L');
    var w = c.el('div', 'du-in du-way'), full = c.el('div', { class: 'du-full', 'data-drag': '1' }); box.appendChild(w); box.appendChild(full);
    w.innerHTML = A.svg('0 0 300 400', '<rect x="2" y="6" width="296" height="393" rx="20" fill="#2B3A2A"/><rect x="2" y="2" width="296" height="392" rx="20" fill="#5F7D50"/>' + [[34, 60], [262, 90], [46, 196], [256, 236], [30, 318], [268, 340], [150, 22], [120, 385]].map(function (p) { return '<path d="M' + (p[0] - 8) + ' ' + p[1] + 'l4-9 3 8 3-11 3 12" fill="none" stroke="#8FAE74" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>'; }).join('') + '<path d="' + d + '" fill="none" stroke="#3F5336" stroke-width="' + (HALF * 2 + 7) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#F6E9D2" stroke-width="' + HALF * 2 + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      CP.slice(1).map(function (k) { return '<circle cx="' + pts[k][0].toFixed(1) + '" cy="' + pts[k][1].toFixed(1) + '" r="6" fill="#A79E94"/><circle cx="' + pts[k][0].toFixed(1) + '" cy="' + (pts[k][1] - 2).toFixed(1) + '" r="4" fill="#D8D0C6"/>'; }).join('') + '<g transform="translate(' + pts[N][0].toFixed(1) + ' ' + (pts[N][1] - 8).toFixed(1) + ')">' + A.houseIn() + '</g><g class="ball"><ellipse cx="2" cy="5" rx="' + R + '" ry="7" fill="#2B1E22" fill-opacity=".25"/><circle r="' + R + '" fill="' + (c.me === 'teri' ? K.rose : K.blue) + '" stroke="#fff" stroke-width="3"/><circle cx="-3" cy="-3" r="2.8" fill="#fff" fill-opacity=".75"/></g>');
    var ball = w.querySelector('.ball'), sv = w.firstChild;
    function draw() { ball.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'); }
    function res() { return over ? over : C.race(Math.min(99, r.n), 100, c.D, r.e); }
    function step(nx, ny, t) {
      var b = at, bd = 1e9; for (var j = Math.max(0, at - 14); j <= Math.min(N, at + 14); j++) { var h = Math.hypot(pts[j][0] - nx, pts[j][1] - ny); if (h < bd) { bd = h; b = j; } }
      if (bd > HALF) { r.e++; c.haptic(40); c.shake(); freeze = t + 420; at = CP[Math.min(4, Math.floor(r.n / 20))]; x = pts[at][0]; y = pts[at][1]; c.save(r); draw(); return false; }
      x = nx; y = ny; at = b; var pc = Math.floor(len[at] / len[N] * 100 + 0.001); if (pc > r.n) { r.n = pc; c.save(r); c.prog(pc / 100, pc + ' %'); }
      if (at >= N - 6) { over = C.race(100, 100, t, r.e); draw(); c.done(over); return false; }
      return true;
    }
    c.drag(full, function (dx, dy, t) {
      if (over || t < freeze) return; var b = sv.getBoundingClientRect(), k = Math.min(b.width / W, b.height / H) || 1; dx /= k; dy /= k;
      var n = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 4)); for (var j = 0; j < n; j++) if (!step(x + dx / n, y + dy / n, t)) return; draw();
    });
    draw(); if (r.n) c.prog(r.n / 100, r.n + ' %');
    return { force: res, _way: { pts: pts, at: function () { return at; }, xy: function () { return [x, y]; } } };
  };

  P.kastany = function (box, q, c) {
    var FALL = C.D.kastany.FALL, r = c.saved || { n: 0, e: 0, y: 0, i: 0 }, sky = c.el('div', 'du-sky', [c.el('div', 'br'), c.el('div', 'gr')]), full = c.el('div', { class: 'du-full', 'data-drag': '1' }), bx = 0.5, tx = 0.5, bk = c.el('div', 'bk'), els = {}, last = c.t(), W = 0, H = 0;
    sky.firstChild.innerHTML = A.branch(); sky.lastChild.innerHTML = A.meadow(); var pl = c.el('div', 'pl'); bk.innerHTML = A.basket(); sky.appendChild(bk); sky.appendChild(pl);
    function pop(txt, bad) { if (c.reduced) return; pl.textContent = txt; pl.className = bad ? 'pl no' : 'pl'; var x = bx * W - pl.clientWidth / 2; try { pl.animate([{ opacity: 1, transform: 'translate(' + x + 'px,0)' }, { opacity: 0, transform: 'translate(' + x + 'px,-44px)' }], { duration: 520, easing: 'ease-out' }); } catch (e) {} } box.appendChild(sky); box.appendChild(full);
    function size() { W = sky.clientWidth; H = sky.clientHeight; } size();
    var CATCH = 0.80, HALF = 0.135;               /* výška okraje košíku (díl plochy), polovina záběru */
    function yOf(p) { return -0.12 + (CATCH + 0.12) * (0.35 * p + 0.65 * p * p); }
    function res() { return { x: r.n - 2 * r.e, y: r.y, n: r.n, m: 14, e: r.e }; }
    c.point(full, function (px) { var b = sky.getBoundingClientRect(); tx = clamp((px - b.left) / b.width, 0.1, 0.9); });
    return { frame: function (t) {
      if (!W || t - last > 500) size();
      bx += (tx - bx) * Math.min(1, (t - last) / 45); bk.style.transform = 'translate3d(' + (bx * W - bk.clientWidth / 2).toFixed(1) + 'px,0,0)';
      q.a.forEach(function (o, i) {
        if (i < r.i || t < o.t) return; var p = (t - o.t) / FALL, e = els[i];
        if (!e && p < 1.3 && !(els['x' + i])) { e = els[i] = c.el('div', 'it'); e.innerHTML = o.k ? A.stone() : A.chestnut(); sky.insertBefore(e, bk); }
        if (p >= 1 && !els['d' + i]) {
          els['d' + i] = 1; var d = Math.abs(o.x - bx), got = d <= HALF && (p - 1) * FALL < 260;
          if (got) { if (o.k) { r.e++; c.haptic(45); c.shake(); pop('−2', true); } else { r.n++; r.y += Math.round(d * 1000); c.haptic(10); pop('+1'); } if (e) { e.remove(); els['x' + i] = 1; delete els[i]; e = null; }
            if (!c.reduced) try { bk.firstChild.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(6px)' }, { transform: 'none' }], { duration: 140 }); } catch (x) {} }
          c.save({ n: r.n, e: r.e, y: r.y, i: i + 1 }); c.prog((i + 1) / q.a.length, String(r.n - 2 * r.e));
        }
        if (e) { if (p > 1.12) { e.remove(); els['x' + i] = 1; delete els[i]; return; } var s = e.clientWidth || W * 0.13; e.style.transform = 'translate3d(' + (o.x * W - s / 2).toFixed(1) + 'px,' + (yOf(p) * H - s * 0.7).toFixed(1) + 'px,0) rotate(' + (o.r + p * 160).toFixed(0) + 'deg)'; }
      });
      last = t; if (t > q.a[q.a.length - 1].t + FALL * 1.12 + 60) c.done(res());
    }, force: res, _x: function () { return bx; } };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — obrazovka: skóre, postup obou, karta kola, hrací plocha, odhalení, konec. Stav = view.state, zbytek se z něj dopočítá. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, T = C.T, A = Z.art;
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function lj(k) { try { return JSON.parse(ls(k) || 'null'); } catch (e) { return null; } }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }
  /* souboje minulého zápasu (telefon + uložená pozice na serveru, kvůli druhému zařízení) */
  Z.last = {
    get: function (r) { var a = lj('tuk:duel:last:' + r); return a && Array.isArray(a.ids) ? a : null; },
    put: function (r, a, api) { var c = Z.last.get(r); if (c && c.at >= a.at) return; ls('tuk:duel:last:' + r, JSON.stringify(a)); if (api) try { api.store.set('last', a).catch(function () {}); } catch (e) {} },
    pull: function (r, api) { try { return api.store.get('last').then(function (a) { if (a && Array.isArray(a.ids)) Z.last.put(r, a, null); }, function () {}); } catch (e) { return Promise.resolve(); } }
  };

  Z.mount = function (stage, api, view) {
    var ui = api.ui, el = ui.el, me = view.me, ot = view.other, names = view.names, v = view, dead = false, KEY = 'tuk:duel:r:' + view.id + ':' + me;
    Z.ui = el; Z.addCss();
    var a_ = function (r) { return r === 'teri' ? 'a' : ''; }, gen = { teri: 'Teri', miki: 'Mikiho' }, dat = { teri: 'Teri', miki: 'Mikimu' };
    var now = function () { return api.now(); };
    var pulled = Z.last.pull(me, api);

    /* ---------- kostra ---------- */
    var P = {}, pips = el('div', 'du-pips');
    ['teri', 'miki'].forEach(function (r) { var b = el('b', { 'data-score': r, text: '0' }), n = el('span', null, names[r]), d = r === me ? null : el('i'); P[r] = { b: b, d: d, n: 0, el: el('div', { class: 'du-pl', 'data-pl': r }, r === 'teri' ? [d, n, b] : [b, n, d]) }; });
    for (var i = 0; i < C.ROUNDS; i++) pips.appendChild(el('span', i === C.ROUNDS - 1 ? 'last' : '', i === C.ROUNDS - 1 ? '2×' : ''));
    var sb = el('div', 'du-sb', [P.teri.el, pips, P.miki.el]);
    function lane(r) { var f = el('i', r), val = el('span', 'v'); var o = r === me ? '' : ' opp'; return { f: f, v: val, kids: [el('span', 'nm' + o, r === me ? 'Ty' : names[r]), el('div', 'bar' + o, [f]), val] }; }
    var L = {}; L[me] = lane(me); L[ot] = lane(ot);
    var lanes = el('div', 'du-lanes du-hid', L[me].kids.concat(L[ot].kids)), tmI = el('i'), tm = el('div', 'du-tm du-hid', [tmI]), ask = el('div', 'du-ask'), play = el('div', 'du-play'), ov = el('div', 'du-ov'), off = el('div', { class: 'du-off', role: 'status', style: 'display:none' });
    var hd = el('div', 'du-hd', [ask, lanes, tm]), arena = el('div', 'du-ar', [hd, play, ov]);
    var root = el('div', { class: 'du', 'data-duel': view.id, 'data-me': me }, [sb, arena, off]);
    stage.appendChild(root);

    /* ---------- odesílání ---------- */
    var opp = null, myP = null, sentAt = 0, trail = 0;
    var rt = Z.rt(api, { prog: function (m) { if (typeof m.k !== 'string') return; opp = { k: m.k, f: Number(m.f) || 0, v: String(m.v || '').slice(0, 12), x: Number(m.x) || 0 }; drawLanes(); } });
    var chain = Promise.resolve();
    function doAct(a) {      /* vlastní změny jdou po jedné za sebou */
      var p = chain.then(function () { if (dead) return null; return api.commit(function (d) { return C.act(d, a, { me: me, now: now(), names: names }); }, { quiet: true }); }).then(function (r) { if (r && !dead) rt.state(); return r; }, function () { return null; });
      chain = p; return p;
    }
    var busy = false;
    function userAct(a) { if (busy) return Promise.resolve(null); busy = true; return doAct(a).then(function (r) { busy = false; if (!dead) { if (!r) api.refresh(true); paint(); } return r; }); }
    function hbAge() { var h = (v.state.hb || {})[ot]; return h ? now() - h : 1e12; }
    /* značka ve stavu platí, jen když je novější než chvíle, kdy soupeř zmizel z kanálu */
    function here() { return rt.peer() || hbAge() < Math.min(24000, rt.quiet()); }
    function sendProg() {
      if (!myP) return; var t = Date.now(); clearTimeout(trail);
      if (t - sentAt >= 110) { sentAt = t; rt.prog(myP); } else trail = setTimeout(sendProg, 115 - (t - sentAt));
    }

    /* ---------- drobná hnutí ---------- */
    function anim(e, frames, o) { if (reduced() || !e || !e.animate) return null; try { return e.animate(frames, o); } catch (x) { return null; } }
    /* kroužek pod prstem — jen ozdoba, čas dotyku se bere z události před ním */
    function ring(x, y) {
      if (reduced() || !(x || y)) return; var b = root.getBoundingClientRect(), k = el('div', { class: 'du-ring', 'aria-hidden': 'true' }); k.style.left = (x - b.left) + 'px'; k.style.top = (y - b.top) + 'px'; root.appendChild(k);
      anim(k, [{ opacity: .9, transform: 'scale(.25)' }, { opacity: 0, transform: 'scale(1.15)' }], { duration: 300, easing: 'ease-out' }); setTimeout(function () { k.remove(); }, 320);
    }
    /* bod po kole přeletí z vítězné desky do skóre; do té doby skóre ukazuje staré číslo */
    function flyPoint(w, pts) {
      if (reduced()) return;
      /* změří se až po příjezdu karty; když mezitím karta zmizí, nic neletí */
      setTimeout(function () {
        if (dead) return;
        (w === 'draw' ? ['teri', 'miki'] : [w]).forEach(function (r) {
          var from = ov.querySelector('.du-r[data-r="' + r + '"] .du-pt'); if (!from || !from.offsetParent) return;
          var rb = root.getBoundingClientRect(), a = from.getBoundingClientRect(), z = P[r].b.getBoundingClientRect(), f = el('div', { class: 'du-fly', 'aria-hidden': 'true', text: '+' + pts });
          var x0 = a.left + a.width / 2 - rb.left, y0 = a.top + a.height / 2 - rb.top, dx = z.left + z.width / 2 - rb.left - x0, dy = z.top + z.height / 2 - rb.top - y0;
          f.style.left = x0 + 'px'; f.style.top = y0 + 'px'; f.style.background = r === 'teri' ? '#BE4668' : '#3F6C8F'; root.appendChild(f);
          anim(f, [{ opacity: 0, transform: 'scale(.6)' }, { opacity: 1, transform: 'scale(1.35)', offset: .2 }, { opacity: 1, transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.8)' }], { duration: 700, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'both' });
          setTimeout(function () { f.remove(); }, 710);
        });
      }, 650);
    }
    function holdScore(r, old) {
      if (reduced()) return; var b = P[r].b; b.setAttribute('data-old', String(old)); b.classList.add('hold'); clearTimeout(P[r].h);
      P[r].h = setTimeout(function () { b.classList.remove('hold'); anim(b, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); }, 1350);
    }

    /* ---------- hra jednoho kola ---------- */
    var E = null, cur = null, raf = 0, sendAt = 0;
    /* cur = { key, i, tr, t0, D, base, inst, res, st } */
    function keyOf(s) { return s.p.i + '.' + (s.tr || 0); }
    function saveCur() { ls(KEY, JSON.stringify({ k: cur.key, st: cur.st || null, r: cur.res || null })); }
    function perf() { return performance.now(); }
    function helpers(q) {
      var c = { q: q, shake: function () { anim(play, [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(7px)' }, { transform: 'translateX(-4px)' }, { transform: 'none' }], { duration: 260 }); }, D: cur.D, C: C, me: me, ot: ot, el: el, saved: cur.st ? C.clone(cur.st) : null, reduced: reduced(), haptic: api.haptic,
        t: function () { return perf() - cur.base; },
        at: function (e) { var p = perf(), s = e && e.timeStamp; return (s > 0 && p - s >= 0 && p - s < 400 ? s : p) - cur.base; },
        save: function (o) { if (!cur || cur.key !== key) return; cur.st = C.clone(o); saveCur(); },
        prog: function (f, t, x) { if (!cur || cur.key !== key) return; myP = { k: key, f: f, v: t, x: x || 0 }; sendProg(); drawLanes(); },
        opp: function () { return opp && opp.k === key ? opp : null; },
        done: function (r) { if (cur && cur.key === key) finish(r); },
        down: function (e, fn, up) {
          e.addEventListener('pointerdown', function (ev) { if (ev.button > 0 || !cur || cur.key !== key || cur.res) return; ev.preventDefault(); if (up) try { e.setPointerCapture(ev.pointerId); } catch (x) {} fn(c.at(ev)); ring(ev.clientX, ev.clientY); });
          if (up) ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { e.addEventListener(n, function (ev) { if (cur && cur.key === key && !cur.res) up(c.at(ev)); }); });
          e.addEventListener('keydown', function (ev) { if ((ev.key === 'Enter' || ev.key === ' ') && !ev.repeat && cur && cur.key === key && !cur.res) { ev.preventDefault(); fn(c.at(ev)); } });
        },
        /* tažení prstem kdekoli v ploše: fn(dx, dy, t) */
        drag: function (e, fn) {
          var id = null, x = 0, y = 0; e.addEventListener('pointerdown', function (ev) { if (id !== null && !ev.isPrimary) return; ev.preventDefault(); id = ev.pointerId; x = ev.clientX; y = ev.clientY; try { e.setPointerCapture(id); } catch (z) {} });
          e.addEventListener('pointermove', function (ev) { if (ev.pointerId !== id || !cur || cur.key !== key || cur.res) return; var l = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null; (l && l.length ? l : [ev]).forEach(function (m) { var dx = m.clientX - x, dy = m.clientY - y; x = m.clientX; y = m.clientY; if ((dx || dy) && cur && !cur.res) fn(dx, dy, c.at(ev)); }); });
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { e.addEventListener(n, function (ev) { if (ev.pointerId === id) id = null; }); });
        },
        point: function (e, fn) { var on = false; e.addEventListener('pointerdown', function (ev) { ev.preventDefault(); on = true; try { e.setPointerCapture(ev.pointerId); } catch (z) {} fn(ev.clientX); }); e.addEventListener('pointermove', function (ev) { if (on || ev.pointerType === 'mouse') fn(ev.clientX); }); ['pointerup', 'pointercancel'].forEach(function (n) { e.addEventListener(n, function () { on = false; }); }); }
      }, key = cur.key;
      return c;
    }
    function begin() {
      var id = E.list[E.p.i]; play.textContent = ''; play.className = 'du-play'; play.removeAttribute('data-mode'); cur.base = perf() - (now() - cur.t0); myP = { k: cur.key, f: 0, v: '', x: 0 };
      if (cur.res) { showDone(); return; }
      cur.inst = Z.play[id](play, C.content(E, E.p.i), helpers(C.content(E, E.p.i))); Z._inst = cur.inst; api.haptic(18);
    }
    function finish(r) {
      if (!cur || cur.res) return; cur.res = C.clean(r) || C.clean(cur.inst.force()); cur.inst = null; saveCur();
      myP = { k: cur.key, f: 1, v: 'hotovo', x: myP ? myP.x : 0 }; sendProg(); showDone(); pushRes(); paint();
    }
    function showDone() {
      var d = C.D[E.list[cur.i]], r = cur.res; play.textContent = '';
      play.appendChild(el('div', { class: 'du-done', 'data-done': '' }, [el('div', 'du-slip', [el('div', 'du-tag', 'Tvůj výsledek'), el('div', 'v', d.show(r)), el('div', 'du-sm', d.note(r))]), el('div', { class: 'du-sm du-wait', 'data-wait': '' })]));
    }
    /* výsledek se posílá, dokud ho server nemá (výpadek sítě, souběh dvou odeslání) */
    function pushRes() {
      if (!cur || !cur.res || v.done) return; var s = C.eff(C.clone(v.state), now()), p = s.p, mine = (p.k === 'round' && keyOf(s) === cur.key) ? p.r[me] : (p.k === 'res' && p.i === cur.i && (s.tr || 0) === cur.tr ? s.hist[cur.i].r[me] : true);
      if (mine || Date.now() - sendAt < 1300) return; sendAt = Date.now();
      doAct({ t: 'res', i: cur.i, tr: cur.tr, r: cur.res }).then(function () { if (!dead) paint(); });
    }
    function frame() {
      raf = 0; if (dead || !cur || !E || E.p.k !== 'round') return;
      var t = now() - cur.t0;
      if (t < 0) { var cd = ov.querySelector('.du-cd'), n = String(Math.max(1, Math.ceil(-t / 1000))); if (cd && cd.textContent !== n) { cd.textContent = n; if (+n <= 3) { api.haptic(8); anim(cd, [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } } }
      else {
        if (!cur.on) { cur.on = true; paint(); begin(); }
        if (Math.abs((perf() - cur.base) - t) > 450) cur.base = perf() - t;       /* po uspání telefonu srovnat hodiny */
        if (cur.inst) { var lt = perf() - cur.base; if (lt >= cur.D) finish(cur.inst.force()); else if (cur.inst.frame) { try { cur.inst.frame(lt); } catch (e) { console.error(e); } } }
        var left = Math.max(0, 1 - t / cur.D); tmI.style.transform = 'scaleX(' + left.toFixed(4) + ')'; tm.classList.toggle('urg', left * cur.D < 4000);
      }
      raf = requestAnimationFrame(frame);
    }
    function drawLanes() {
      if (!cur || !E) return; var p = E.p;
      [me, ot].forEach(function (r) {
        var d = r === me ? myP : opp, k = d && d.k === cur.key ? d : null, fin = (p.k === 'round' && p.r[r]) || (r === me && cur.res), f = fin ? 1 : (k ? k.f : 0), t = fin ? 'hotovo' : (k && k.v ? k.v : (r === ot && !here() ? 'není tu' : ''));
        L[r].f.style.transform = 'scaleX(' + Math.max(0, Math.min(1, f)).toFixed(3) + ')'; if (L[r].v.textContent !== t) L[r].v.textContent = t;
      });
    }

    /* ---------- karty ---------- */
    var ovK = null;
    function card(key, build) { if (key === ovK) return false; ovK = key; ov.textContent = ''; if (key) ov.appendChild(build()); return true; }
    function box(kids, cls) { return el('div', 'du-card' + (cls || ''), kids); }
    function svg(html, cls) { var d = el('div', cls); d.innerHTML = html; return d; }
    function btn(cls, t, fn, at) { var a = { class: 'h-btn ' + cls, text: t, onclick: fn }; Object.keys(at || {}).forEach(function (k) { a[k] = at[k]; }); return el('button', a); }
    function pres() { var on = here(); return el('div', { class: 'du-pres', 'data-pres': on ? 'on' : 'off' }, [el('i', on ? 'on' : ''), names[ot] + (on ? ' je tady' : ' tu teď není')]); }
    function sure(t, fn) { var b = btn('ghost', t, function () { if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Opravdu?'; return; } fn(); }); return b; }
    function accept() { if (busy) return; Promise.race([pulled, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { return userAct({ t: 'accept', seed: String(view.id), last: Z.last.get(me) }); }); }
    function rival(st) {      /* výzva od soupeře založená po téhle hře (odveta), nebo souběžně s mojí výzvou */
      var c = api.game(), t0 = c ? Date.parse(c.created_at) || 0 : 0;
      return (api.games ? api.games() : []).filter(function (g) { return g.kind === 'duel' && g.id !== v.id && g.by === ot && g.state && g.state.p && g.state.p.k === 'invite' && Math.abs(st ? Date.parse(g.created_at) - t0 : 0) < 60000 && (st || Date.parse(g.created_at) >= t0); })[0] || null;
    }
    function openRe(id) { ls('tuk:duel:auto:' + id, '1'); api.open(id); }
    function rname(i) { return i >= C.ROUNDS ? 'Rozstřel' : (i === C.ROUNDS - 1 ? 'Poslední kolo, platí za dva' : 'Kolo ' + (i + 1) + ' ze ' + C.ROUNDS); }
    function resCell(r, h, i) {
      var d = C.D[h.d], x = h.r[r], win = h.w === r || h.w === 'draw';   /* remíza: bod berou oba, svítí obě desky */
      return el('div', { class: 'du-r' + (win ? ' win' : ''), 'data-r': r }, [el('div', 'nm', r === me ? 'Ty' : names[r]), el('div', 'v', x ? d.show(x) : '—'), el('div', 's', x ? d.note(x) : 'neodehráno'), el('div', { class: 'du-pt' + (win ? '' : ' no'), text: '+' + C.pts(i) })]);
    }

    /* ---------- vykreslení ---------- */
    var first = true, lastHap = '', flown = -1;
    function paint() {
      if (dead) return; var s = v.state, n = now(); E = C.eff(C.clone(s), n); var p = E.p, k = p.k, sc = C.score(E), playing = false;
      ['teri', 'miki'].forEach(function (r) {
        var q = P[r]; if (q.n !== sc[r]) { var old = q.n; q.n = sc[r]; q.b.textContent = String(sc[r]); if (!first && k === 'res' && sc[r] > old) holdScore(r, old); }
        if (q.d) { q.d.className = here() ? 'on' : ''; q.d.setAttribute('aria-label', here() ? 'je tady' : 'není tady'); }
      });
      for (var i = 0; i < C.ROUNDS; i++) { var h = E.hist[i], c = (i === C.ROUNDS - 1 ? 'last ' : '') + (h ? h.w : ((k === 'round' || k === 'ready') && p.i === i ? 'cur' : '')); if (pips.children[i].className !== c) pips.children[i].className = c; }
      var kind = (k === 'round' || k === 'res' || k === 'ready') && p.i !== undefined ? (p.i >= C.ROUNDS ? 'tie' : (p.i === C.ROUNDS - 1 ? 'dbl' : '')) : '';
      if ((arena.getAttribute('data-kind') || '') !== kind) arena.setAttribute('data-kind', kind);
      if (k === 'round') {
        var key = keyOf(E), id = E.list[p.i], d = C.D[id];
        if (!cur || cur.key !== key || cur.t0 !== p.t0) {
          var sv = lj(KEY); sv = sv && sv.k === key ? sv : {}; cur = { key: key, i: p.i, tr: E.tr || 0, t0: p.t0, D: d.D, st: sv.st || null, res: sv.r || (p.r[me] || null), inst: null, on: false }; myP = null; if (opp && opp.k !== key) opp = null;
        }
        playing = n >= p.t0;
        if (!playing) card('intro|' + key, function () {
          return box([el('div', { class: 'du-tag' + (p.i === C.ROUNDS - 1 ? ' dbl' : (p.i >= C.ROUNDS ? ' tie' : '')), text: rname(p.i) }), svg(A.emblem(id), 'du-em'), el('h3', { 'data-intro': id, text: d.name }), el('p', null, d.rule), el('div', 'du-sm', d.tip), el('div', 'du-cd', '')], ' pop');
        });
        else {
          card(null); if (ask.textContent !== d.name) ask.textContent = d.name;
          var w = play.querySelector('[data-wait]'); if (w) { var wt = p.r[ot] ? '' : (here() ? names[ot] + ' ještě hraje…' : names[ot] + ' tu teď není. Kolo se uzavře samo.'); if (w.textContent !== wt) w.textContent = wt; }
        }
        drawLanes(); if (!raf) raf = requestAnimationFrame(frame);
      } else {
        if (cur && k !== 'res') { cur = null; play.textContent = ''; }
        if (cur && cur.inst) { cur.inst = null; play.textContent = ''; }
      }
      if (k === 'invite' || k === 'ready' || k === 'declined') {
        var on = here();
        card([k, on, p.why || '', p.i].join('|'), function () {
          var stake = api.stake ? el('div', 'du-sm', 'Hraje se o: ' + api.stake) : null, mark = svg(A.mark(), 'du-mark');
          if (k === 'invite' && s.by === me) return box([mark, el('h3', null, 'Čekám na ' + gen[ot]), el('p', null, 'Sedm krátkých soubojů, hrajete oba naráz.'), stake, pres(), el('div', 'du-row', [sure('Zrušit výzvu', api.cancel)])]);
          if (k === 'invite') return box([mark, el('h3', null, names[ot] + ' tě vyzývá'), el('p', null, 'Sedm krátkých soubojů, hrajete oba naráz.'), stake, pres(), el('div', 'du-row', [btn('', 'Přijmout', accept, { 'data-act': 'accept' }), btn('ghost', 'Teď ne', function () { userAct({ t: 'decline' }); }, { 'data-act': 'decline' })])]);
          if (k === 'declined') return box([el('h3', null, s.by === me ? names[ot] + ' teď nemůže' : 'Výzvu jsi odmítl' + a_(me)), el('div', 'du-row', [s.by === me ? sure('Zrušit hru', api.cancel) : btn('ghost', 'Zpět do her', api.close)])]);
          if (!p.why) return box([mark, el('h3', null, on ? 'Začínáme' : 'Čekám na ' + gen[ot]), pres()]);
          var mine = p.why === 'both' || p.why === me, end = E.hist.length && !on ? sure('Ukončit zápas', function () { userAct({ t: 'stop' }); }) : null;
          return box([mark, el('h3', null, p.why === 'both' ? 'Pauza' : (mine ? 'Zmeškal' + a_(me) + ' jsi dvě kola' : 'Čekám na ' + gen[ot])), el('p', null, p.why === 'both' ? 'Tohle kolo nikdo neodehrál. Zopakujeme ho.' : 'Zápas počká, až tu budete oba.'), pres(),
            el('div', 'du-row', [mine && on ? btn('', 'Pokračovat', function () { userAct({ t: 'start' }); }, { 'data-act': 'go' }) : null, end])]);
        });
      } else if (k === 'res') {
        var hr = E.hist[p.i];
        var shown = card('res|' + p.i + '|' + JSON.stringify(hr.r), function () {
          var t = hr.w === 'draw' ? 'Nerozhodně' : (hr.w === me ? 'Kolo je tvoje' : 'Kolo bere ' + names[hr.w]);
          return box([el('div', 'du-tag', C.D[hr.d].name), el('h3', { 'data-round': hr.w, text: t }), el('div', 'du-vs', [resCell('teri', hr, p.i), resCell('miki', hr, p.i)]), el('div', 'du-sm', p.i === C.ROUNDS - 2 ? 'Další kolo platí za dva body.' : (p.i === C.ROUNDS - 1 && sc.teri === sc.miki ? 'Je to ' + sc.teri + ' : ' + sc.miki + '. Rozhodne rozstřel.' : 'Stav ' + sc.teri + ' : ' + sc.miki))], ' pop du-pop');
        });
        if (shown && !first && flown !== p.i) { flown = p.i; ov.style.display = ''; hd.style.display = play.style.display = 'none'; flyPoint(hr.w, C.pts(p.i)); }
        if (lastHap !== 'r' + p.i) { lastHap = 'r' + p.i; if (!first) api.haptic(hr.w === me ? 35 : 14); }
      } else if (k === 'end' || k === 'done') {
        var re = v.done ? rival(false) : null;
        if (!first || v.done) Z.last.put(me, { at: Math.round(p.t), ids: E.hist.slice(0, C.ROUNDS).map(function (h) { return h.d; }) }, api);
        card('end|' + v.done + '|' + (re ? re.id : ''), function () {
          var head = p.w === 'draw' ? 'Remíza' : (p.w === me ? 'Vyhrál' + a_(me) + ' jsi' : names[p.w] + ' vyhrál' + a_(p.w)), rows = E.hist.map(function (h) { var d = C.D[h.d], f = function (r) { return h.r[r] ? d.show(h.r[r]) : '—'; }; return el('div', null, [el('span', 'a' + (h.w === 'teri' || h.w === 'draw' ? ' w' : ''), f('teri')), el('span', 'c', d.name), el('span', 'b' + (h.w === 'miki' || h.w === 'draw' ? ' w' : ''), f('miki'))]); });
          var st = api.stake ? (p.w === 'draw' ? 'Sázka „' + api.stake + '“ propadá.' : names[C.other(p.w)] + ' dluží ' + dat[p.w] + ': ' + api.stake + '.') : '';
          return box([el('h3', { 'data-result': p.w, text: head }), el('div', 'du-fin', [el('span', 't' + (p.w === 'teri' ? ' won' : ''), String(sc.teri)), el('span', 'x', ':'), el('span', 'm' + (p.w === 'miki' ? ' won' : ''), String(sc.miki))]), st ? el('div', 'du-sm', st) : null, el('div', 'du-sum', rows), re ? el('div', 'du-sm', names[ot] + ' chce odvetu.') : null,
            v.done ? el('div', 'du-row', [re ? btn('', 'Přijmout odvetu', function () { openRe(re.id); }, { 'data-act': 'rematch-ok' }) : btn('', 'Odveta', function (ev) { ev.currentTarget.setAttribute('disabled', ''); api.rematch(C.other(s.first), null); }, { 'data-act': 'rematch' }), btn('ghost', 'Zpět do her', api.close)]) : null]);
        });
      }
      lanes.classList.toggle('du-hid', !playing); tm.classList.toggle('du-hid', !playing);
      hd.style.display = play.style.display = playing ? '' : 'none'; ov.style.display = playing ? 'none' : '';
      var o = ''; if (navigator.onLine === false) o = 'Jsi offline, zkouším se připojit…';
      else if ((k === 'round' || k === 'res') && !here() && rt.away() > (rt.mode() === 'live' ? 3500 : 15000)) o = names[ot] + ' se odpojil' + a_(ot) + '. Kolo běží dál.';
      if (off.textContent !== o) off.textContent = o; off.style.display = o && !(playing && cur && !cur.res) ? '' : 'none';
      root.setAttribute('data-ph', k === 'round' ? (playing ? 'play' : 'intro') : k); root.setAttribute('data-i', p.i === undefined ? '' : String(p.i)); root.setAttribute('data-rt', rt.mode()); root.setAttribute('data-here', here() ? '1' : '0');
      first = false;
    }

    /* ---------- hodiny: kroky z času a přítomnosti ---------- */
    var stamp = {}, pollAt = 0, hbT = 0, lm = '', pg = 0;
    function once(k, ms) { var t = Date.now(); if (stamp[k] && t - stamp[k] < ms) return false; stamp[k] = t; return true; }
    function tick() {
      if (dead) return; var s = v.state, mode = rt.mode(), vis = document.visibilityState === 'visible';
      if (mode !== lm) { if (lm && mode === 'live') api.refresh(true); lm = mode; }
      if (rt.watch() && rt.peer()) sendProg();
      if (vis) {
        var ev = mode === 'live' ? 0 : (mode === 'poll' ? 1000 : 2000); if (ev && Date.now() - pollAt >= ev) { pollAt = Date.now(); api.refresh(); }
        if (!v.done && !rt.peer() && Date.now() - hbT > (s.p.k === 'invite' ? 18000 : 8000)) { hbT = Date.now(); doAct({ t: 'hb' }); }
        if (cur && Date.now() - pg > 1000) { pg = Date.now(); sendProg(); }
      }
      /* vypršelo na pozadí → odeslat, co je */
      if (cur && cur.inst && now() - cur.t0 >= cur.D) finish(cur.inst.force());
      pushRes(); paint(); if (v.done || !E) return; var p = E.p, n = now();
      if (s.p.k === 'invite' && s.by !== me && ls('tuk:duel:auto:' + v.id) === '1') { ls('tuk:duel:auto:' + v.id, '0'); accept(); }
      /* oba poslali výzvu naráz → zůstane ta s menším id, druhá se zruší a její autor přejde do první */
      if (vis && s.p.k === 'invite' && s.by === me) {
        var rv = rival(true); if (rv && rv.id < v.id && once('merge', 60000)) { ls('tuk:duel:auto:' + rv.id, '1'); var go = function () { setTimeout(function () { api.open(rv.id); }, 350); }; api.cancel().then(go, go); return; }
      }
      if (vis && p.k === 'ready' && !p.why && here() && (s.by === me || n - p.t > 3500) && once('start', 2500)) doAct({ t: 'start' });
      if (p.k === 'end' && n >= p.t + T.END && ((p.w === 'draw' ? 'teri' : p.w) === me || n >= p.t + T.END + 3000) && once('final', 3000)) doAct({ t: 'final' });
    }
    var iv = setInterval(tick, 200);
    function onVis() { if (document.visibilityState === 'visible') { api.refresh(true); tick(); } }
    document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onVis); window.addEventListener('offline', paint);
    paint();
    return {
      update: function (nv) { v = nv; paint(); },
      destroy: function () { dead = true; clearInterval(iv); clearTimeout(trail); clearTimeout(P.teri.h); clearTimeout(P.miki.h); cancelAnimationFrame(raf); rt.destroy(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onVis); window.removeEventListener('offline', paint); },
      _E: function () { return E; }, _cur: function () { return cur; }, _now: now
    };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — registrace do her: dlaždice v lobby, nápověda. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  if (typeof document === 'undefined' || !G.TukGames) return;
  var C = Z.core;
  var RULES = 'Sedm krátkých soubojů naživo, oba hrajete totéž ve stejnou chvíli.\nKdo je v kole lepší, bere bod. Poslední kolo platí za dva.\nPři shodě po sedmi kolech rozhodne rozstřel.';
  Z.howto = function (el) {
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    sh.appendChild(el('div', { class: 'h-title', text: 'Jak se hrají Souboje' }));
    sh.appendChild(el('div', { style: 'font-size:14px;line-height:1.5;color:var(--muted);margin:10px 0 6px;white-space:pre-line', text: RULES + '\nVýsledek měří každý telefon sám, rychlost internetu nerozhoduje. V dalším zápase přijdou jiné souboje.' }));
    C.IDS.forEach(function (id) {
      var d = C.D[id], ic = el('div', { style: 'width:44px;height:44px;flex-shrink:0;border-radius:12px;background:var(--card);padding:4px;box-sizing:border-box' }); ic.innerHTML = Z.art.emblem(id);
      sh.appendChild(el('div', { style: 'display:flex;gap:12px;align-items:center;padding:7px 0' }, [ic, el('div', { style: 'font-size:14px;line-height:1.35' }, [el('b', null, d.name), el('div', { style: 'color:var(--muted);font-size:13px', text: d.rule })])]));
    });
    sh.appendChild(el('button', { class: 'h-btn dark', style: 'width:100%;margin-top:14px', text: 'Rozumím', onclick: function () { bg.remove(); } }));
    bg.appendChild(sh); document.body.appendChild(bg);
  };
  G.TukGames.register({
    id: 'duel', name: 'Souboje', icon: '\u2694\uFE0F', live: true,
    blurb: 'Naživo: sedm krátkých soubojů, pokaždé jiných.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, Z.last.get(c.me)); },
    firstTurn: function () { return 'both'; },
    help: function (el) { Z.howto(el); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
