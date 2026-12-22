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
    poradi: function () { return r(16, 66, 26, 30, 7, K.blueL) + r(47, 46, 26, 50, 7, '#A9C3D6') + r(78, 24, 26, 72, 7, K.blue); },
    barvy: function () { return r(16, 40, 88, 40, 12, '#fff', 'stroke="' + K.line + '" stroke-width="3"') + p('M32 60h16M56 60h10M74 60h14', null, st(K.green, 9)) + c(34, 98, 8, K.rose) + c(60, 98, 8, K.gold) + c(86, 98, 8, K.green); },
    lano: function () { return p('M8 60q26-9 52 0t52 0', null, st(K.tan, 10)) + p('M8 60q26-9 52 0t52 0', null, 'stroke="' + K.brown + '" stroke-width="3" stroke-dasharray="3 9"') + r(54, 44, 12, 34, 4, K.rose) + c(20, 58, 11, K.rose) + c(100, 61, 11, K.blue); },
    pocty: function () { return r(20, 18, 80, 86, 14, K.green) + p('M36 44h16M44 36v16M68 44h16M38 72l12 12M50 72L38 84M68 74h16M68 84h16', null, st('#fff', 5)); },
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
  Z.art = A;
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — styly (barvy a písma z hry.html). */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var CSS = [
    '.du{position:absolute;inset:0;display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:600px;margin:0 auto;padding:2px 14px calc(12px + env(safe-area-inset-bottom));color:var(--ink);--me:var(--rose);--mel:var(--rose-l)}',
    '.du *{box-sizing:border-box}.du[data-me="miki"]{--me:var(--miki);--mel:var(--miki-l)}.du svg{display:block}',
    /* skóre */
    '.du-sb{flex:none;display:flex;align-items:center;gap:8px;height:50px}',
    '.du-pl{flex:none;display:flex;align-items:center;gap:8px;height:42px;padding:0 6px 0 12px;border-radius:21px;background:var(--teri-l);color:var(--rose-d);font-size:14px;font-weight:600}',
    '.du-pl[data-pl="miki"]{background:var(--miki-l);color:#2C4F6B;padding:0 12px 0 6px}',
    '.du-pl b{display:flex;align-items:center;justify-content:center;min-width:32px;height:32px;padding:0 6px;border-radius:16px;background:var(--teri);color:#fff;font:600 18px/1 var(--serif);font-variant-numeric:lining-nums}.du-pl[data-pl="miki"] b{background:var(--miki)}',
    '.du-pl i{width:8px;height:8px;border-radius:50%;background:#C9BBB7}.du-pl i.on{background:var(--ok)}',
    '.du-pips{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:clamp(3px,1.3cqw,7px)}',
    '.du-pips span{flex:none;width:clamp(9px,3cqw,13px);height:clamp(9px,3cqw,13px);border-radius:50%;background:#fff;border:2px solid #E0D0CA;transition:background .25s,border-color .25s}',
    '.du-pips span.last{width:clamp(18px,6cqw,24px);height:clamp(18px,6cqw,24px);font:600 10px/1 var(--sans);color:var(--muted);display:flex;align-items:center;justify-content:center}',
    '.du-pips span.cur{border-color:var(--ink)}.du-pips span.teri{background:var(--teri);border-color:var(--teri);color:#fff}.du-pips span.miki{background:var(--miki);border-color:var(--miki);color:#fff}.du-pips span.draw{background:#C9BBB7;border-color:#C9BBB7;color:#fff}',
    /* postup obou */
    '.du-lanes{flex:none;display:grid;grid-template-columns:auto 1fr auto;column-gap:8px;row-gap:3px;align-items:center;padding:4px 2px 6px;font-size:12px;line-height:15px;color:var(--muted);font-variant-numeric:tabular-nums}',
    '.du-lanes .bar{height:7px;border-radius:4px;background:#F0E4DE;overflow:hidden}.du-lanes .bar i{display:block;height:100%;border-radius:4px;transform-origin:0 50%;transform:scaleX(0);transition:transform .22s ease-out}',
    '.du-lanes .bar i.teri{background:var(--teri)}.du-lanes .bar i.miki{background:var(--miki)}.du-lanes .v{min-width:64px;text-align:right}.du-lanes .nm{font-weight:600;color:var(--ink)}',
    '.du-tm{flex:none;height:5px;border-radius:3px;background:#F0E4DE;overflow:hidden}.du-tm i{display:block;height:100%;background:var(--gold,#E8B23A);transform-origin:0 50%}.du-tm.urg i{background:var(--warn)}',
    '.du-hid{visibility:hidden}',
    '.du-ask{flex:none;min-height:40px;padding:8px 6px 4px;text-align:center;font:600 18px/1.25 var(--serif)}',
    '.du-play{flex:1 1 0;min-height:0;position:relative;container-type:size;touch-action:none;width:100%}',
    '.du-in{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2.4cqh,18px);animation:duIn .18s ease-out}',
    '@keyframes duIn{from{opacity:0;transform:scale(.97)}to{opacity:1;transform:none}}',
    '.du button{touch-action:none}',
    /* karty (výzva, úvod kola, odhalení, konec) */
    '.du-ov{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow-y:auto;width:100%}',
    '.du-card{width:100%;max-width:400px;margin:auto;padding:22px 20px;border-radius:22px;background:var(--card);border:1px solid var(--line);text-align:center;display:flex;flex-direction:column;align-items:center;gap:10px}',
    '.du-card.pop{animation:hUp .28s cubic-bezier(.2,.8,.2,1)}',
    '.du-card h3{margin:0;font:600 24px/1.2 var(--serif)}.du-card p{margin:0;font-size:15px;line-height:1.45}.du-sm{font-size:13px;line-height:1.4;color:var(--muted)}',
    '.du-em{width:clamp(76px,22cqh,132px);height:clamp(76px,22cqh,132px);border-radius:26px;background:var(--bg);padding:8px}.du-em svg{width:100%;height:100%}.du-mark{width:104px}',
    '.du-cd{width:54px;height:54px;border-radius:50%;background:var(--ink);color:#fff;font:600 26px/54px var(--serif);text-align:center;margin-top:4px;font-variant-numeric:lining-nums}',
    '.du-tag{font-size:12px;font-weight:600;letter-spacing:.03em;color:var(--muted)}.du-tag.dbl{color:var(--rose-d);background:var(--rose-l);border-radius:12px;padding:4px 10px}',
    '.du-row{display:flex;gap:10px;width:100%;margin-top:6px}.du-row .h-btn{flex:1 1 0;padding:0 12px}',
    '.du-pres{display:inline-flex;align-items:center;gap:7px;font-size:13px;color:var(--muted)}.du-pres i{width:9px;height:9px;border-radius:50%;background:#C9BBB7}.du-pres i.on{background:var(--ok)}',
    /* odhalení */
    '.du-vs{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:100%}',
    '.du-r{padding:14px 8px 12px;border-radius:18px;border:2px solid var(--line);background:var(--bg);display:flex;flex-direction:column;align-items:center;gap:3px;min-width:0}',
    '.du-r .nm{font-size:13px;font-weight:600}.du-r[data-r="teri"] .nm{color:var(--teri)}.du-r[data-r="miki"] .nm{color:var(--miki)}.du-r .v{font:600 clamp(22px,7.4cqw,30px)/1.15 var(--serif);font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}.du-r .s{font-size:12px;line-height:1.3;color:var(--muted);min-height:16px}',
    '.du-r.win[data-r="teri"]{background:var(--teri-l);border-color:var(--teri)}.du-r.win[data-r="miki"]{background:var(--miki-l);border-color:var(--miki)}',
    '.du-pt{height:26px;padding:0 10px;border-radius:13px;font-size:13px;font-weight:600;line-height:26px;color:#fff;background:var(--teri)}.du-r[data-r="miki"] .du-pt{background:var(--miki)}.du-pt.no{visibility:hidden}',
    /* můj výsledek hotový, čeká se */
    '.du-done{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;animation:duIn .2s ease-out}.du-done .v{font:600 44px/1.1 var(--serif);color:var(--me);font-variant-numeric:lining-nums tabular-nums}',
    /* konec */
    '.du-sum{width:100%;display:flex;flex-direction:column;text-align:left;font-size:13px}.du-sum div{display:grid;grid-template-columns:minmax(0,1fr) auto minmax(0,1fr);gap:8px;align-items:center;padding:5px 2px;border-top:1px solid var(--line);font-variant-numeric:tabular-nums lining-nums}.du-sum div:first-child{border-top:0}',
    '.du-sum .c{color:var(--muted);text-align:center;font-size:12px}.du-sum .b{text-align:right}.du-sum .w{font-weight:600}.du-sum .a.w{color:var(--teri)}.du-sum .b.w{color:var(--miki)}',
    '.du-fin{display:flex;align-items:center;gap:14px;font:600 46px/1 var(--serif);font-variant-numeric:lining-nums}.du-fin .t{color:var(--teri)}.du-fin .m{color:var(--miki)}.du-fin .x{color:var(--soft);font-size:28px}',
    '.du-off{position:absolute;left:14px;right:14px;bottom:calc(10px + env(safe-area-inset-bottom));z-index:5;padding:9px 12px;border-radius:14px;background:var(--ink);color:#fff;font-size:13px;line-height:1.35;text-align:center;pointer-events:none}',
    /* společné prvky soubojů */
    '.du-k{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;border-radius:16px;background:var(--card);border:1px solid var(--line);font-weight:600;transition:transform .08s}.du-k:active{transform:scale(.95)}',
    '.du-k.bad{background:#F6DDDA!important;border-color:var(--warn)!important}.du-k.ok{background:#DFEDE4!important;border-color:var(--ok)!important}.du-lock .du-k{pointer-events:none}',
    '.du-pen{position:absolute;left:50%;top:8%;transform:translateX(-50%);padding:6px 14px;border-radius:16px;background:var(--warn);color:#fff;font-weight:600;font-size:15px;pointer-events:none;z-index:4;font-variant-numeric:tabular-nums}',
    '.du-go{all:unset;box-sizing:border-box;cursor:pointer;min-height:54px;min-width:180px;padding:0 26px;border-radius:18px;background:var(--me);color:#fff;font-weight:600;font-size:17px;text-align:center;display:flex;align-items:center;justify-content:center}.du-go:active{transform:scale(.97)}',
    '.du-tri{display:flex;gap:8px;justify-content:center}.du-tri span{min-width:74px;height:34px;padding:0 8px;border-radius:17px;border:1px solid var(--line);background:var(--card);font-size:13px;font-weight:600;line-height:32px;text-align:center;color:var(--soft);font-variant-numeric:tabular-nums}.du-tri span.f{color:var(--ink);border-color:var(--mut,#CDBDB8)}.du-tri span.n{border-color:var(--ink);color:var(--ink)}',
    '.du-big{font:600 clamp(30px,11cqw,52px)/1.1 var(--serif);font-variant-numeric:lining-nums tabular-nums;text-align:center}',
    '.du-full{position:absolute;inset:0;cursor:pointer}',
    /* lampička */
    '.du-lamp{border-radius:22px;background:#E4D9D6;--lampbg:#DBCDCA;--shade:#A8979B;--trim:#8E7C81}.du-lamp.on{background:#FBE3A6;--lampbg:#FFF3CF;--shade:#E8B23A;--trim:#B9821B}.du-lamp svg{height:min(56cqh,74cqw);width:auto}.du-lamp .m{height:28px;font-size:20px;font-weight:600}',
    /* ručička */
    '.du-dial svg{width:min(96cqw,128cqh,460px);height:auto}',
    /* stopky */
    '.du-watch{position:relative;width:min(58cqh,74cqw,300px);aspect-ratio:1;border-radius:50%;background:var(--card);border:10px solid var(--miki);display:flex;flex-direction:column;align-items:center;justify-content:center}.du-watch .d{font:600 clamp(34px,13cqh,58px)/1 var(--serif);font-variant-numeric:tabular-nums lining-nums;transition:opacity .5s}.du-watch .g{font-size:14px;color:var(--muted);margin-top:8px}',
    /* mřížky */
    '.du-g{display:grid;gap:clamp(5px,1.6cqmin,10px)}.du-g .du-k svg{width:82%;height:82%}',
    '.du-num .du-k{font:600 clamp(20px,7cqmin,30px)/1 var(--serif);font-variant-numeric:lining-nums}.du-num .du-k.ok{color:var(--ok)}',
    '.du-o4{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:min(100%,440px)}.du-o4 .du-k,.du-o2 .du-k{height:clamp(52px,14cqh,72px);font:600 24px/1 var(--serif);font-variant-numeric:lining-nums}.du-o2{display:grid;grid-template-columns:1fr 1fr;gap:10px;width:min(100%,400px)}.du-o2 .du-k{height:clamp(58px,19cqh,96px);font-size:28px}',
    '.du-field{flex:1 1 0;min-height:0;width:100%}.du-field svg{width:100%;height:100%}',
    '.du-word{font:600 clamp(40px,15cqw,72px)/1.1 var(--sans);letter-spacing:-.01em}.du-clothes{position:relative;width:min(100%,400px);height:27cqh;flex:none}.du-clothes .l{position:absolute;left:0;right:0;top:0;width:100%;height:20px}.du-clothes .s{position:absolute;left:50%;top:4px;height:calc(100% - 4px);aspect-ratio:1;transform:translateX(-50%)}.du-clothes .s svg{height:100%;width:100%}',
    /* ozvěna */
    '.du-pads{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(96cqw,74cqh,400px);aspect-ratio:1}.du-pad{all:unset;box-sizing:border-box;cursor:pointer;border-radius:26px;display:flex;align-items:center;justify-content:center;transition:transform .08s}.du-pad svg{width:44%;opacity:.75}.du-pad.on{transform:scale(1.04)}',
    '.du-pad[data-i="0"]{background:#EBCBD4;color:#BE4668}.du-pad[data-i="1"]{background:#CBDAE6;color:#3F6C8F}.du-pad[data-i="2"]{background:#F6E1AE;color:#B9821B}.du-pad[data-i="3"]{background:#C9E0D2;color:#4E8F6B}.du-pad[data-i="0"].on{background:#BE4668}.du-pad[data-i="1"].on{background:#3F6C8F}.du-pad[data-i="2"].on{background:#E8B23A}.du-pad[data-i="3"].on{background:#4E8F6B}.du-pad.on{color:#fff}.du-pad.on svg{opacity:1}',
    '.du-dots{display:flex;gap:7px;height:12px}.du-dots i{width:12px;height:12px;border-radius:50%;background:#E6D8D2}.du-dots i.f{background:var(--me)}',
    '.du-say{min-height:24px;font-size:16px;font-weight:600}',
    /* lano, kaštany, sklenice */
    '.du-rope{width:min(100%,520px)}.du-beat{height:min(50cqh,72cqw);width:auto}.du-pow{font-size:15px;font-weight:600;min-height:22px}',
    '.du-sky{position:absolute;top:0;bottom:0;left:50%;transform:translateX(-50%);width:min(100%,460px);border-radius:22px;background:#EAF1EC;overflow:hidden}.du-sky .gr{position:absolute;left:0;right:0;bottom:0;height:11%;background:#BFD8C8}.du-sky .it{position:absolute;left:0;top:0;width:13%;will-change:transform}.du-sky .bk{position:absolute;left:0;bottom:7%;width:25%;will-change:transform}',
    '.du-glass svg{height:min(70cqh,100cqw);width:auto}.du-eye svg{height:min(calc(100cqh - 166px),100cqw,440px);width:auto;max-width:100%}.du-way svg{width:100%;height:100%}'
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
    var MAX = C.D.lampa.MAX, r = c.saved || { a: [], e: 0 }, on = false, lit = 0, quiet = 0, m = c.el('div', 'm', 'Čekej…'), lamp = c.el('div'), tr = tries(c, 3);
    lamp.innerHTML = A.lamp();
    var w = c.el('div', 'du-in du-lamp', [m, lamp, tr.el]); box.appendChild(w);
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
      r.e++; c.haptic(40); push(MAX, t, 'Moc brzy');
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
    var dial = c.el('div', 'du-dial'), w = c.el('div', 'du-in', [dial, tr.el, c.el('div', { class: 'du-go', role: 'button', text: 'Stop' })]), full = c.el('div', 'du-full');
    dial.innerHTML = A.svg('0 0 320 186', '<path d="M34 164a126 126 0 0 1 252 0" fill="none" stroke="#EADBD3" stroke-width="30"/><path class="tg" fill="none" stroke="#4E8F6B" stroke-width="30"/><path class="tl" stroke="#fff" stroke-width="4"/>' +
      '<g class="gh" opacity="0"><path d="M160 164L160 34" stroke="#2B1E22" stroke-opacity=".25" stroke-width="5" stroke-linecap="round"/></g><g class="nd"><path d="M160 164L160 34" stroke="#2B1E22" stroke-width="7" stroke-linecap="round"/></g><circle cx="160" cy="164" r="14" fill="' + (c.me === 'teri' ? K.rose : K.blue) + '"/>');
    box.appendChild(w); box.appendChild(full);
    var nd = dial.querySelector('.nd'), tg = dial.querySelector('.tg'), tl = dial.querySelector('.tl');
    function pt(p, rad) { var a = Math.PI * (1 - p); return (160 + Math.cos(a) * rad).toFixed(1) + ' ' + (164 - Math.sin(a) * rad).toFixed(1); }
    function target() { var g = q.a[Math.min(2, r.a.length)].g; tg.setAttribute('d', 'M' + pt(g - 0.03, 126) + 'A126 126 0 0 1 ' + pt(g + 0.03, 126)); tl.setAttribute('d', 'M' + pt(g, 111) + 'L' + pt(g, 141)); }
    function pos(t) { var a = q.a[Math.min(2, r.a.length)], u = (a.s + Math.max(0, t - t0) / 1000 * a.v) % 2; return u < 1 ? u : 2 - u; }
    function draw(p) { nd.setAttribute('transform', 'rotate(' + ((p - 0.5) * 180).toFixed(2) + ' 160 164)'); }
    function show() { tr.set(r.a, function (x) { return x >= MISS ? '—' : C.dec(x / 10, 1) + '°'; }); }
    function res() { var a = r.a.slice(); while (a.length < 3) a.push(MISS); return { x: sum(a), y: 0, n: r.a.length, m: 3 }; }
    function stop(t, miss) {
      if (stopped || r.a.length >= 3 || t < t0 + 150) return; var p = pos(t), err = miss ? MISS : Math.min(MISS, Math.round(Math.abs(p - q.a[r.a.length].g) * 1800));
      draw(p); stopped = t; r.a.push(err); c.haptic(err < 40 ? 30 : 12); c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3');
    }
    target(); show(); draw(pos(c.t())); c.down(full, function (t) { stop(t); }); full.setAttribute('data-hit', '1');
    return { frame: function (t) {
      if (stopped) { if (t - stopped > 850) { if (r.a.length >= 3) { c.done(res()); return; } stopped = 0; t0 = t; target(); } return; }
      if (t - t0 > LIM) { stop(t, true); return; }
      draw(pos(t));
    }, force: res, _pos: pos, _st: function () { return { n: r.a.length, stopped: !!stopped }; } };
  };

  P.stopky = function (box, q, c) {
    var HIDE = C.D.stopky.HIDE, MISS = C.D.stopky.MISS, d = c.el('div', 'd', '0,0'), over = false;
    var w = c.el('div', 'du-in', [c.el('div', 'du-watch', [d, c.el('div', { class: 'g', text: 'cíl' }), c.el('div', { style: 'font:600 24px/1.2 var(--serif);font-variant-numeric:lining-nums', text: C.sec(q.n, 1) + ' s' })]), c.el('div', { class: 'du-go', role: 'button', text: 'Stop' })]), full = c.el('div', 'du-full');
    box.appendChild(w); box.appendChild(full); full.setAttribute('data-hit', '1');
    c.down(full, function (t) {
      if (over || t < 700) return; over = true; c.haptic(16); var e = Math.round(t - q.n);
      c.done({ x: Math.min(MISS - 1, Math.abs(e)), y: 0, n: 1, m: 1, v: e });
    });
    return { frame: function (t) { var hid = t > HIDE; if (!hid) d.textContent = C.sec(Math.max(0, t), 1); if (hid && d.textContent !== '?') { d.style.opacity = '0'; if (t > HIDE + 520) { d.textContent = '?'; d.style.opacity = '.35'; } } },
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
    function draw(rev) {
      var x = Q(), g = '', L = 200, v = val;
      if (x.k === 'delka') {
        var a = x.rot * Math.PI / 180, h = x.g * L / 2; ask.textContent = 'Stejně dlouhá čára';
        g = ln(150 - Math.cos(a) * h, 104 + Math.sin(a) * h, 150 + Math.cos(a) * h, 104 - Math.sin(a) * h, K.green, 10);
        if (rev) g += ln(50, 246, 50 + x.g * L, 246, K.green, 10); g += ln(50, 228, 50 + v * L, 228, col, 10) + '<circle cx="' + (50 + v * L) + '" cy="228" r="13" fill="' + col + '"/>';
      } else if (x.k === 'uhel') {
        ask.textContent = 'Stejně otevřený úhel';
        g = wedge(150, 78, 62, x.rot, x.g * 170, K.green) + (rev ? wedge(150, 236, 84, 5, x.g * 170, K.green, 4) : '') + wedge(150, 236, 84, 5, v * 170, col);
      } else {
        ask.textContent = 'Označ ' + NM[x.fr.join('/')] + ' zleva';
        g = '<rect x="30" y="118" width="240" height="44" rx="12" fill="#fff" stroke="#CDBDB8" stroke-width="3"/><path d="M30 130q0-12 12-12H' + (30 + v * 240) + 'V162H42q-12 0-12-12z" fill="' + col + '" fill-opacity=".25"/>' + (rev ? ln(30 + x.g * 240, 96, 30 + x.g * 240, 184, K.green, 6) : '') + ln(30 + v * 240, 104, 30 + v * 240, 176, col, 8) + '<circle cx="' + (30 + v * 240) + '" cy="188" r="13" fill="' + col + '"/>';
      }
      eye.innerHTML = A.svg('0 0 300 260', g); eye.setAttribute('data-v', v.toFixed(3));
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
    var w = c.el('div', 'du-in', [say, gl, tr.el]); box.appendChild(w); box.appendChild(full);
    function Q() { return q.q[Math.min(2, r.a.length)]; }
    function build() {
      var x = Q(), y = 240 - x.g * 180, id = 'duG' + r.a.length;
      gl.innerHTML = A.svg('0 0 260 262', '<defs><clipPath id="' + id + '"><path d="' + SH[x.s] + '"/></clipPath></defs><path d="' + SH[x.s] + '" fill="#fff"/><g clip-path="url(#' + id + ')"><rect class="w" x="40" y="240" width="180" height="182" fill="' + K.blue + '"/><rect class="h" x="40" y="236" width="180" height="5" fill="#8FB2CC"/></g><rect class="j" x="125" y="0" width="10" height="240" rx="5" fill="' + K.blue + '" opacity="0"/><path d="' + SH[x.s] + '" fill="none" stroke="#CDBDB8" stroke-width="6" stroke-linejoin="round"/>' +
        '<path d="M30 ' + y + 'H230" stroke="' + K.rose + '" stroke-width="4" stroke-dasharray="9 7" stroke-linecap="round"/><path d="M24 ' + (y - 8) + 'l12 8-12 8z" fill="' + K.rose + '"/>');
      lvl = 0; say.textContent = 'Drž a nalévej';
    }
    function level(t) { var d = Math.max(0, t - hold), v = Q().v / 1000; return d < 300 ? v * d * d / 600 : v * (d - 150); }      /* proud se půl okamžiku rozbíhá */
    function draw() { var y = 240 - Math.min(1, lvl) * 180; gl.querySelector('.w').setAttribute('y', y); gl.querySelector('.h').setAttribute('y', y); gl.querySelector('.j').setAttribute('opacity', hold ? '1' : '0'); gl.querySelector('.j').setAttribute('height', Math.max(0, y)); }
    function show() { tr.set(r.a, function (x) { return x >= MISS ? '—' : C.dec(x / 10, 1) + ' %'; }); }
    function err() { return Math.min(MISS, Math.round(Math.abs(Math.min(lvl, 1.05) - Q().g) * 1000)); }
    function res() { var a = r.a.slice(); if (hold) a.push(err()); while (a.length < 3) a.push(MISS); return { x: sum(a), y: 0, n: r.a.length, m: 3, e: r.e }; }
    function stop(t) {
      if (!hold) return; lvl = level(t); if (lvl < 0.02) { hold = 0; lvl = 0; draw(); return; }
      var over = lvl >= 1; hold = 0; draw(); if (over) r.e++; var e = err(), d = lvl - Q().g; r.a.push(e); showT = t; c.haptic(over ? 40 : 14); c.save(r); show(); c.prog(r.a.length / 3, r.a.length + '/3');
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
        r.e++; c.save(r); c.haptic(45); var b = c.el('div', 'du-pen', '+' + C.dec(pen / 1000, pen % 1000 ? 1 : 0) + ' s'); box.appendChild(b); setTimeout(function () { b.remove(); }, 800);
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
      wrap(box, [c.el('div', { class: 'du-say', style: 'color:var(--ink)', text: x.mix ? 'Kolik je ' + NM[x.c] + ' lístků?' : 'Kolik je tu lístků?' }), f, o]).setAttribute('data-ok', String(x.n));
    }
    R = racer(box, c, 3, C.D.kolik.PEN, next); next();
    return { force: R.res };
  };

  P.jiny = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], s = cell(box, x.s, x.s, 8, 4, 8, 118), g = c.el('div', { class: 'du-g', style: 'gap:8px;grid-template-columns:repeat(' + x.s + ',' + s + 'px)' });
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
    var b0 = box.getBoundingClientRect(), wide = b0.width > b0.height * 1.1, cols = wide ? 4 : 3, rows = 12 / cols, sw = Math.min(120, (b0.width - 10 * (cols - 1)) / cols), sh = Math.min(120, (b0.height - 8 - 10 * (rows - 1)) / rows);
    var g = c.el('div', { class: 'du-g du-num', style: 'gap:10px;grid-template-columns:repeat(' + cols + ',' + Math.floor(sw) + 'px)' }), bs = q.a.map(function (v, i) {
      var b = c.el('button', { class: 'du-k', style: 'height:' + Math.floor(Math.min(sh, sw)) + 'px', 'data-v': String(v), text: String(v) });
      c.down(b, function (t) { if (R.locked() || ord.indexOf(i) < R.r.n || R.r.n >= 12) return; if (ord[R.r.n] === i) R.ok(t); else R.bad(b); }); g.appendChild(b); return b;
    });
    function mark() { ord.slice(0, R.r.n).forEach(function (i) { bs[i].classList.add('ok'); }); }
    wrap(box, [g]); mark();
    return { force: R.res };
  };

  P.barvy = function (box, q, c) {
    var NM = ['ČERVENÁ', 'MODRÁ', 'ZELENÁ', 'ŽLUTÁ'], CO = [K.rose, K.blue, K.green, K.gold], LB = ['červená', 'modrá', 'zelená', 'žlutá'], R, word = c.el('div', 'du-word');
    function next() { var x = q.q[R.r.n]; word.textContent = NM[x[0]]; word.style.color = CO[x[1]]; word.setAttribute('data-ok', String(x[1])); if (!c.reduced) try { word.animate([{ transform: 'translateX(24px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 110 }); } catch (e) {} }
    R = racer(box, c, 9, C.D.barvy.PEN, next);
    var o = c.el('div', 'du-o2', q.o.map(function (k) { var b = c.el('button', { class: 'du-k', style: 'background:' + CO[k] + ';border:4px solid ' + CO[k], 'data-c': String(k), 'aria-label': LB[k] }); c.down(b, function (t) { if (R.locked() || R.r.n >= 9) return; if (q.q[R.r.n][1] === k) R.ok(t); else R.bad(null); }); return b; }));
    wrap(box, [c.el('div', { style: 'height:26cqh;display:flex;align-items:center' }, [word]), o]); next();
    return { force: R.res };
  };

  P.pocty = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], o = c.el('div', 'du-o2', x.o.map(function (v) { var b = c.el('button', { class: 'du-k', 'data-v': String(v), text: String(v) }); c.down(b, function (t) { if (R.locked()) return; if (v === x.v) R.ok(t); else R.bad(b); }); return b; }));
      wrap(box, [c.el('div', { class: 'du-big', style: 'height:26cqh;display:flex;align-items:center', text: x.t }), o]).setAttribute('data-ok', String(x.v));
    }
    R = racer(box, c, 6, C.D.pocty.PEN, next); next();
    return { force: R.res };
  };

  P.ponozky = function (box, q, c) {
    var R;
    function next() {
      var x = q.q[R.r.n], n = x.g.length, b0 = box.getBoundingClientRect(), wide = b0.width > b0.height * 1.25, cols = wide ? (n === 8 ? 4 : 6) : (n === 8 ? 3 : 3), rows = Math.ceil(n / cols);
      if (!wide) { cols = 4; rows = n / 4; }
      var s = cell(box, cols, rows, 8, 4, b0.height * 0.27 + 26, 112);
      var top = c.el('div', 'du-clothes'); top.innerHTML = '<svg class="l" viewBox="0 0 400 20" preserveAspectRatio="none"><path d="M0 4q200 14 400 0" fill="none" stroke="' + K.brown + '" stroke-width="3"/></svg><div class="s">' + A.sock(x.g[x.i][0], x.g[x.i][1]) + '</div>';
      var g = c.el('div', { class: 'du-g', style: 'gap:8px;grid-template-columns:repeat(' + cols + ',' + s + 'px)' });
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
      if (q.a[idx] !== i) { R.r.e++; c.save(R.r); c.haptic(45); start(750, 'Vedle, ještě jednou'); return; }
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
    var hit = {}, lastTap = -1e9, mc = c.me === 'teri' ? K.rose : K.blue;
    rope.innerHTML = A.svg('0 0 400 74', '<path d="M200 8V66" stroke="#CDBDB8" stroke-width="3" stroke-dasharray="5 6"/><path d="M120 60V68M280 60V68" stroke="#CDBDB8" stroke-width="4"/><g class="mv"><path d="M-60 36H460" stroke="' + K.tan + '" stroke-width="13"/><path d="M-60 36H460" stroke="' + K.brown + '" stroke-width="3" stroke-dasharray="4 11"/><rect x="192" y="18" width="16" height="42" rx="5" fill="' + K.gold + '"/><circle cx="62" cy="36" r="17" fill="' + K.rose + '"/><circle cx="96" cy="36" r="17" fill="' + K.rose + '"/><circle cx="304" cy="36" r="17" fill="' + K.blue + '"/><circle cx="338" cy="36" r="17" fill="' + K.blue + '"/></g>');
    beat.innerHTML = A.svg('0 0 240 240', '<circle cx="120" cy="120" r="54" fill="' + (c.me === 'teri' ? K.roseL : K.blueL) + '" stroke="' + mc + '" stroke-width="7"/><circle class="a" cx="120" cy="120" r="0" fill="none" stroke="' + mc + '" stroke-width="6"/><circle class="b" cx="120" cy="120" r="0" fill="none" stroke="' + mc + '" stroke-width="4" opacity=".35"/><circle class="h" cx="120" cy="120" r="50" fill="' + mc + '" opacity="0"/>');
    beat.style.height = 'auto'; beat.firstChild.style.height = 'min(50cqh,72cqw)'; beat.firstChild.style.width = 'auto';
    box.appendChild(c.el('div', 'du-in', [rope, beat, pow])); box.appendChild(full);
    var mv = rope.querySelector('.mv'), ra = beat.querySelector('.a'), rb = beat.querySelector('.b'), fl = beat.querySelector('.h');
    function res() { return { x: r.x, y: r.y, n: r.n, m: q.b.length }; }
    c.down(full, function (t) {
      if (t - lastTap < 90) return; lastTap = t; var b = -1, bd = 1e9; q.b.forEach(function (x, i) { var d = Math.abs(x - t); if (!hit[i] && i >= r.i && d < bd) { bd = d; b = i; } });
      var txt; if (b >= 0 && bd <= WIN) { hit[b] = 1; r.i = b + 1; var p = Math.round(100 * (1 - bd / WIN)); r.x += p; r.n++; txt = bd < 35 ? 'Přesně! +' + p : (q.b[b] > t ? 'Brzy +' : 'Pozdě +') + p; c.haptic(bd < 35 ? 18 : 8); fl.setAttribute('opacity', bd < 35 ? '.55' : '.25'); shown = t; }
      else if (t > 600) { r.y++; r.x = Math.max(0, r.x - OFF); txt = 'Mimo −' + OFF; c.haptic(30); } else return;
      pow.textContent = txt; c.save(r); c.prog(Math.min(1, t / c.D), String(r.x), r.x);
    });
    var at = 0;
    return { frame: function (t) {
      if (shown && t - shown > 90) { fl.setAttribute('opacity', '0'); shown = 0; }
      var n = 0; while (n < q.b.length && q.b[n] < t - 60) n++;
      [ra, rb].forEach(function (e, k) { var d = q.b[n + k] === undefined ? 1e9 : q.b[n + k] - t; e.setAttribute('r', d > 900 ? 0 : (54 + Math.max(-4, d) * 0.07).toFixed(1)); });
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
    w.innerHTML = A.svg('0 0 300 400', '<rect x="2" y="2" width="296" height="396" rx="22" fill="#DDEBDF"/><path d="' + d + '" fill="none" stroke="' + K.goldD + '" stroke-opacity=".5" stroke-width="' + (HALF * 2 + 6) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="#F6E9D2" stroke-width="' + HALF * 2 + '" stroke-linecap="round" stroke-linejoin="round"/>' +
      CP.slice(1).map(function (k) { return '<circle cx="' + pts[k][0].toFixed(1) + '" cy="' + pts[k][1].toFixed(1) + '" r="5" fill="' + K.goldD + '" opacity=".55"/>'; }).join('') + '<g transform="translate(' + pts[N][0].toFixed(1) + ' ' + (pts[N][1] - 8).toFixed(1) + ')">' + A.houseIn() + '</g><circle class="ball" r="' + R + '" fill="' + (c.me === 'teri' ? K.rose : K.blue) + '" stroke="#fff" stroke-width="3"/>');
    var ball = w.querySelector('.ball'), sv = w.firstChild;
    function draw() { ball.setAttribute('transform', 'translate(' + x.toFixed(1) + ' ' + y.toFixed(1) + ')'); }
    function res() { return over ? over : C.race(Math.min(99, r.n), 100, c.D, r.e); }
    function step(nx, ny, t) {
      var b = at, bd = 1e9; for (var j = Math.max(0, at - 14); j <= Math.min(N, at + 14); j++) { var h = Math.hypot(pts[j][0] - nx, pts[j][1] - ny); if (h < bd) { bd = h; b = j; } }
      if (bd > HALF) { r.e++; c.haptic(40); freeze = t + 420; at = CP[Math.min(4, Math.floor(r.n / 20))]; x = pts[at][0]; y = pts[at][1]; c.save(r); draw(); return false; }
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
    var FALL = C.D.kastany.FALL, r = c.saved || { n: 0, e: 0, y: 0, i: 0 }, sky = c.el('div', 'du-sky', [c.el('div', 'gr')]), full = c.el('div', { class: 'du-full', 'data-drag': '1' }), bx = 0.5, tx = 0.5, bk = c.el('div', 'bk'), els = {}, last = c.t(), W = 0, H = 0;
    bk.innerHTML = A.basket(); sky.appendChild(bk); box.appendChild(sky); box.appendChild(full);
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
          if (got) { if (o.k) { r.e++; c.haptic(45); } else { r.n++; r.y += Math.round(d * 1000); c.haptic(10); } if (e) { e.remove(); els['x' + i] = 1; delete els[i]; e = null; }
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
    function lane(r) { var f = el('i', r), val = el('span', 'v'); return { f: f, v: val, kids: [el('span', 'nm', r === me ? 'Ty' : names[r]), el('div', 'bar', [f]), val] }; }
    var L = {}; L[me] = lane(me); L[ot] = lane(ot);
    var lanes = el('div', 'du-lanes du-hid', L[me].kids.concat(L[ot].kids)), tmI = el('i'), tm = el('div', 'du-tm du-hid', [tmI]), ask = el('div', 'du-ask'), play = el('div', 'du-play'), ov = el('div', 'du-ov'), off = el('div', { class: 'du-off', role: 'status', style: 'display:none' });
    var root = el('div', { class: 'du', 'data-duel': view.id, 'data-me': me }, [sb, lanes, tm, ask, play, ov, off]);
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

    /* ---------- hra jednoho kola ---------- */
    var E = null, cur = null, raf = 0, sendAt = 0;
    /* cur = { key, i, tr, t0, D, base, inst, res, st } */
    function keyOf(s) { return s.p.i + '.' + (s.tr || 0); }
    function saveCur() { ls(KEY, JSON.stringify({ k: cur.key, st: cur.st || null, r: cur.res || null })); }
    function perf() { return performance.now(); }
    function helpers(q) {
      var c = { q: q, D: cur.D, C: C, me: me, ot: ot, el: el, saved: cur.st ? C.clone(cur.st) : null, reduced: reduced(), haptic: api.haptic,
        t: function () { return perf() - cur.base; },
        at: function (e) { var p = perf(), s = e && e.timeStamp; return (s > 0 && p - s >= 0 && p - s < 400 ? s : p) - cur.base; },
        save: function (o) { if (!cur || cur.key !== key) return; cur.st = C.clone(o); saveCur(); },
        prog: function (f, t, x) { if (!cur || cur.key !== key) return; myP = { k: key, f: f, v: t, x: x || 0 }; sendProg(); drawLanes(); },
        opp: function () { return opp && opp.k === key ? opp : null; },
        done: function (r) { if (cur && cur.key === key) finish(r); },
        down: function (e, fn, up) {
          e.addEventListener('pointerdown', function (ev) { if (ev.button > 0 || !cur || cur.key !== key || cur.res) return; ev.preventDefault(); if (up) try { e.setPointerCapture(ev.pointerId); } catch (x) {} fn(c.at(ev)); });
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
      play.appendChild(el('div', { class: 'du-done', 'data-done': '' }, [el('div', 'du-tag', 'Tvůj výsledek'), el('div', 'v', d.show(r)), el('div', 'du-sm', d.note(r)), el('div', { class: 'du-sm', 'data-wait': '', style: 'margin-top:14px' })]));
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
      if (t < 0) { var cd = ov.querySelector('.du-cd'), n = String(Math.max(1, Math.ceil(-t / 1000))); if (cd && cd.textContent !== n) { cd.textContent = n; if (+n <= 3) api.haptic(8); } }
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
      var d = C.D[h.d], x = h.r[r], win = h.w === r || h.w === 'draw';
      return el('div', { class: 'du-r' + (h.w === r ? ' win' : ''), 'data-r': r }, [el('div', 'nm', r === me ? 'Ty' : names[r]), el('div', 'v', x ? d.show(x) : '—'), el('div', 's', x ? d.note(x) : 'neodehráno'), el('div', { class: 'du-pt' + (win ? '' : ' no'), text: '+' + C.pts(i) })]);
    }

    /* ---------- vykreslení ---------- */
    var first = true, lastHap = '', cheered = false;
    function paint() {
      if (dead) return; var s = v.state, n = now(); E = C.eff(C.clone(s), n); var p = E.p, k = p.k, sc = C.score(E), playing = false;
      ['teri', 'miki'].forEach(function (r) {
        var q = P[r]; if (q.n !== sc[r]) { q.n = sc[r]; q.b.textContent = String(sc[r]); if (!first && !reduced()) try { q.b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.4)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); } catch (e) {} }
        if (q.d) { q.d.className = here() ? 'on' : ''; q.d.setAttribute('aria-label', here() ? 'je tady' : 'není tady'); }
      });
      for (var i = 0; i < C.ROUNDS; i++) { var h = E.hist[i], c = (i === C.ROUNDS - 1 ? 'last ' : '') + (h ? h.w : ((k === 'round' || k === 'ready') && p.i === i ? 'cur' : '')); if (pips.children[i].className !== c) pips.children[i].className = c; }
      if (k === 'round') {
        var key = keyOf(E), id = E.list[p.i], d = C.D[id];
        if (!cur || cur.key !== key || cur.t0 !== p.t0) {
          var sv = lj(KEY); sv = sv && sv.k === key ? sv : {}; cur = { key: key, i: p.i, tr: E.tr || 0, t0: p.t0, D: d.D, st: sv.st || null, res: sv.r || (p.r[me] || null), inst: null, on: false }; myP = null; if (opp && opp.k !== key) opp = null;
        }
        playing = n >= p.t0;
        if (!playing) card('intro|' + key, function () {
          return box([el('div', { class: 'du-tag' + (p.i === C.ROUNDS - 1 ? ' dbl' : ''), text: rname(p.i) }), svg(A.emblem(id), 'du-em'), el('h3', { 'data-intro': id, text: d.name }), el('p', null, d.rule), el('div', 'du-sm', d.tip), el('div', 'du-cd', '')], ' pop');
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
        card('res|' + p.i + '|' + JSON.stringify(hr.r), function () {
          var t = hr.w === 'draw' ? 'Nerozhodně' : (hr.w === me ? 'Kolo je tvoje' : 'Kolo bere ' + names[hr.w]);
          return box([el('div', 'du-tag', C.D[hr.d].name), el('h3', { 'data-round': hr.w, text: t }), el('div', 'du-vs', [resCell('teri', hr, p.i), resCell('miki', hr, p.i)]), el('div', 'du-sm', p.i === C.ROUNDS - 2 ? 'Další kolo platí za dva body.' : (p.i === C.ROUNDS - 1 && sc.teri === sc.miki ? 'Je to ' + sc.teri + ' : ' + sc.miki + '. Rozhodne rozstřel.' : 'Stav ' + sc.teri + ' : ' + sc.miki))], ' pop');
        });
        if (lastHap !== 'r' + p.i) { lastHap = 'r' + p.i; if (!first) api.haptic(hr.w === me ? 35 : 14); }
      } else if (k === 'end' || k === 'done') {
        var re = v.done ? rival(false) : null;
        if (!first || v.done) Z.last.put(me, { at: Math.round(p.t), ids: E.hist.slice(0, C.ROUNDS).map(function (h) { return h.d; }) }, api);
        if (p.w === me && !first && !cheered) { cheered = true; api.confetti(); }
        card('end|' + v.done + '|' + (re ? re.id : ''), function () {
          var head = p.w === 'draw' ? 'Remíza' : (p.w === me ? 'Vyhrál' + a_(me) + ' jsi' : names[p.w] + ' vyhrál' + a_(p.w)), rows = E.hist.map(function (h) { var d = C.D[h.d], f = function (r) { return h.r[r] ? d.show(h.r[r]) : '—'; }; return el('div', null, [el('span', 'a' + (h.w === 'teri' || h.w === 'draw' ? ' w' : ''), f('teri')), el('span', 'c', d.name), el('span', 'b' + (h.w === 'miki' || h.w === 'draw' ? ' w' : ''), f('miki'))]); });
          var st = api.stake ? (p.w === 'draw' ? 'Sázka „' + api.stake + '“ propadá.' : names[C.other(p.w)] + ' dluží ' + dat[p.w] + ': ' + api.stake + '.') : '';
          return box([el('h3', { 'data-result': p.w, text: head }), el('div', 'du-fin', [el('span', 't', String(sc.teri)), el('span', 'x', ':'), el('span', 'm', String(sc.miki))]), st ? el('div', 'du-sm', st) : null, el('div', 'du-sum', rows), re ? el('div', 'du-sm', names[ot] + ' chce odvetu.') : null,
            v.done ? el('div', 'du-row', [re ? btn('', 'Přijmout odvetu', function () { openRe(re.id); }, { 'data-act': 'rematch-ok' }) : btn('', 'Odveta', function (ev) { ev.currentTarget.setAttribute('disabled', ''); api.rematch(C.other(s.first), null); }, { 'data-act': 'rematch' }), btn('ghost', 'Zpět do her', api.close)]) : null]);
        });
      }
      lanes.classList.toggle('du-hid', !playing); tm.classList.toggle('du-hid', !playing);
      ask.style.display = play.style.display = playing ? '' : 'none'; ov.style.display = playing ? 'none' : '';
      lanes.style.display = tm.style.display = k === 'end' || k === 'done' ? 'none' : '';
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
      destroy: function () { dead = true; clearInterval(iv); clearTimeout(trail); cancelAnimationFrame(raf); rt.destroy(); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onVis); window.removeEventListener('offline', paint); },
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
