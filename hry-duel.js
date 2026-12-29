/* Souboje (duel) — jádro: seznam soubojů, obsah ze semínka, porovnání výsledků, stavový automat.
   Čisté funkce bez DOM (testuje se v node: tduel_unit.js). Stav je JSON, časy jsou v ms „serverového" času.
   Fáze (s.p.k): invite → ready → [round → res]×7 (→ rozstřel) → end → done. Round = úvodní karta do p.t0, pak hra p.t0 … p.t0+D.
   O kole rozhoduje jen výsledek naměřený v telefonu hráče, nikdy pořadí, v jakém dorazil na server. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  /* VER = verze pravidel zápasu (s.ver; chybí = 1). Zápas si ji nese s sebou: starý běží postaru (krátké úvody, staré souboje),
     nový má dlouhé úvody s tlačítkem „Jasné" a historii kol v s.h místo s.hist — stará appka na tom spadne hned při otevření
     („Hra se nenačetla"), takže nikdy tiše neukáže jiný souboj ani jiný čas startu. */
  var VER = 3;     /* 3 = sada rozšířená o sedm soubojů z 13_models2.js, jinak stejná pravidla jako 2 */
  var T = { FIRST: 5600, INTRO: 4600, FIRST2: 10000, INTRO2: 9000, LEAD: 3400, GRACE: 3200, RES: 4600, END: 900 };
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
  /* IDS = souboje v losování, ALL = všechny, které umíme zobrazit, V1 = sada, kterou zná i stará appka */
  var D = {}, IDS = [], ALL = [], V1 = [], V2 = [], gen = 1;
  function def(id, o) { o.id = id; D[id] = o; ALL.push(id); if (o.off) return; IDS.push(id); if (gen === 1) V1.push(id); if (gen <= 2) V2.push(id); }
  function H(s) { return s.h || s.hist || []; }
  function ver(s) { return s.ver || 1; }
  function introLen(s, first) { return ver(s) >= 2 ? (first ? T.FIRST2 : T.INTRO2) : (first ? T.FIRST : T.INTRO); }

  def('lampa', { name: 'Lampička', cat: 'reflex', D: 13000, low: true, rule: 'Jakmile se lampa rozsvítí, ťukni. Třikrát.', how: 'Počítá se součet tří reakcí. Ťuknutí předem stojí celou vteřinu.',
    MAX: 1000,
    gen: function (r) { var at = [], t = 1100 + r() * 2200; for (var i = 0; i < 3; i++) { at.push(Math.round(t)); t += 1000 + 900 + r() * 1900; } return { at: at }; },
    show: function (r) { return Math.round(r.x / 3) + ' ms'; }, note: function (r) { return r.e ? r.e + '× předčasně' : 'průměr ze tří'; } });

  def('rucicka', { name: 'Ručička', cat: 'reflex', D: 15000, low: true, rule: 'Zastav ručičku co nejblíž u značky.', how: 'Tři pokusy, rozhoduje součet odchylek od značky.',
    MISS: 900,
    gen: function (r) { return { a: [0.55, 0.74, 0.96].map(function (v) { return { v: v, g: Math.round((0.14 + r() * 0.72) * 1000) / 1000, s: r() < 0.5 ? 0 : 1 }; }) }; },
    show: function (r) { return dec(r.x / 10, 1) + '°'; }, note: function () { return 'odchylka celkem'; } });

  def('stopky', { name: 'Stopky v hlavě', cat: 'odhad', D: 14000, low: true, rule: 'Zastav stopky přesně v zadaném čase.', how: 'Vyhrává, kdo je blíž. Číslice po chvíli zmizí.',
    MISS: 9999, HIDE: 1900,
    gen: function (r) { return { n: int(r, 10, 18) * 500 }; },
    show: function (r) { return r.x >= 9999 ? 'nic' : sec(r.x, 2) + ' s'; }, note: function (r) { return r.x >= 9999 ? 'nezastaveno' : 'vedle, ' + (r.v < 0 ? 'moc brzy' : (r.v > 0 ? 'moc pozdě' : 'přesně')); } });

  def('kolik', { name: 'Kolik jich je?', cat: 'oko', D: 18000, low: true, rule: 'Spočítej je a ťukni na správné číslo.', how: 'Tři obrázky, rozhoduje čas. Chyba přidá 3 vteřiny.',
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

  def('jiny', { name: 'Kdo je jiný', cat: 'oko', D: 18000, low: true, rule: 'Jeden se liší. Najdi ho.', how: 'Pět obrázků, rozhoduje čas. Chyba přidá 2 vteřiny.',
    PEN: 2000,
    gen: function (r) {
      var kinds = shuffle(['hrnek', 'dum', 'houba', 'list', 'ryba', 'svicka'], r), size = [3, 3, 4, 4, 5];
      return { q: size.map(function (s, i) { return { k: kinds[i], s: s, i: int(r, 0, s * s - 1) }; }) };
    }, show: showRace, note: noteRace });

  def('ozvena', { name: 'Ozvěna', cat: 'pamet', D: 20000, low: true, rule: 'Zapamatuj si pořadí a zopakuj ho.', how: 'Řady o třech, čtyřech a pěti krocích. Rozhoduje čas.',
    LV: [3, 4, 5],
    gen: function (r) { var a = []; while (a.length < 5) { var v = int(r, 0, 3); if (a.length && a[a.length - 1] === v) continue; a.push(v); } return { a: a }; },
    show: function (r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : (r.n ? 'řada ' + D.ozvena.LV[r.n - 1] : 'nic'); }, note: function (r) { return r.n >= r.m ? 'celé hotovo' : 'nejdelší zopakovaná'; } });

  def('poradi', { name: 'Popořadě', cat: 'hlava', D: 20000, low: true, rule: 'Ťukej na čísla od nejmenšího po největší.', how: 'Rozhoduje čas. Chyba přidá 1 vteřinu.',
    PEN: 1000,
    gen: function (r) { var a = [], v; while (a.length < 12) { v = int(r, 1, 79); if (a.indexOf(v) < 0) a.push(v); } return { a: a }; },
    show: showRace, note: noteRace });

  def('barvy', { name: 'Barva, ne slovo', cat: 'hlava', D: 17000, low: true, rule: 'Ťukni na barvu, kterou je slovo napsané.', how: 'Devět slov, rozhoduje čas. Chyba přidá 1,5 vteřiny.',
    PEN: 1500,
    gen: function (r) { var q = [], pc = -1; while (q.length < 9) { var w = int(r, 0, 3), c = int(r, 0, 3); if (c === pc || (w === c && r() < 0.85)) continue; pc = c; q.push([w, c]); } return { q: q, o: shuffle([0, 1, 2, 3], r) }; },
    show: showRace, note: noteRace });

  def('lano', { name: 'Přetahovaná', cat: 'rytmus', D: 14600, low: false, rule: 'Ťukej přesně do rytmu a táhni lano.', how: 'Čím přesnější úder, tím víc síly. Mimo rytmus ubývá.',
    WIN: 190, OFF: 25,
    gen: function (r) { var b = [], t = 1300, a = 640 + r() * 60, z = 430 + r() * 30, i = 0; while (t < 13600) { b.push(Math.round(t)); t += a + (z - a) * Math.min(1, i / 18); i++; } return { b: b }; },
    show: function (r) { return String(r.x); }, note: function (r) { return 'síla · ' + r.n + ' z ' + r.m + ' úderů'; } });

  def('pocty', { name: 'Rychlé počty', cat: 'hlava', D: 20000, low: true, rule: 'Spočítej příklad a ťukni na výsledek.', how: 'Šest příkladů, rozhoduje čas. Chyba přidá 2,5 vteřiny.',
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

  def('odoka', { name: 'Od oka', cat: 'odhad', D: 20000, low: true, rule: 'Táhni prstem a nastav to podle oka.', how: 'Tři úkoly, rozhoduje součet chyb.',
    MISS: 500,
    gen: function (r) {
      var fr = pick(r, [[1, 3], [2, 5], [3, 4], [2, 3], [1, 5]]), f = function (x) { return Math.round(x * 1000) / 1000; };
      return { q: shuffle([
        { k: 'delka', g: f(0.3 + r() * 0.55), rot: pick(r, [-62, -48, 48, 62, 90]), s: f(r() < 0.5 ? 0.08 : 0.96) },
        { k: 'uhel', g: f(0.18 + r() * 0.66), rot: int(r, 100, 230), s: f(r() < 0.5 ? 0.05 : 0.97) },
        { k: 'dil', g: f(fr[0] / fr[1]), fr: fr, s: f(r() < 0.5 ? 0.06 : 0.94) }], r) };
    }, show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function () { return 'chyba celkem'; } });

  def('cesta', { name: 'Po cestičce', cat: 'motor', D: 16000, low: true, rule: 'Proveď kuličku po cestě až do domku.', how: 'Rozhoduje čas. Mimo cestu se vrátíš k patníku.',
    gen: function (r) { var s = r() < 0.5 ? -1 : 1, f = function (x) { return Math.round(x * 1000) / 1000; }; return { a: f(s * (0.25 + r() * 0.06)), f: f(1.5 + r() * 0.5), b: f((r() < 0.5 ? -1 : 1) * (0.06 + r() * 0.05)), g: f(3 + r() * 0.8), h: f(r() * 0.6) }; },
    show: function (r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : r.n + ' %'; }, note: function (r) { return r.n < r.m ? 'cesty' : (r.e ? r.e + '× mimo' : 'bez zaváhání'); } });

  def('kastany', { name: 'Kaštany', off: true, cat: 'motor', D: 16000, low: false, rule: 'Chytej kaštany do košíku. Kamenům uhni.', how: 'Kámen v košíku stojí dva kaštany.',
    FALL: 1700,
    gen: function (r) {
      var a = [], t = 500, px = 0.5, i, n = 19, st = {}; while (Object.keys(st).length < 5) st[int(r, 3, n - 1)] = 1;
      for (i = 0; i < n; i++) {
        var x, gap = 820 - i * 14; do { x = 0.08 + r() * 0.84; } while (Math.abs(x - px) > gap / 1000 * 0.95 || Math.abs(x - px) < 0.07);
        a.push({ t: Math.round(t), x: Math.round(x * 1000) / 1000, k: st[i] ? 1 : 0, r: int(r, 0, 7) * 45 }); px = x; t += gap;
      }
      return { a: a };
    }, show: function (r) { return String(r.x); }, note: function (r) { return r.n + ' ' + plural(r.n, 'kaštan', 'kaštany', 'kaštanů') + (r.e ? ', ' + r.e + ' ' + plural(r.e, 'kámen', 'kameny', 'kamenů') : ''); } });

  def('ponozky', { name: 'Ztracená ponožka', cat: 'oko', D: 18000, low: true, rule: 'Najdi k ponožce na šňůře její dvojče.', how: 'Šest párů, rozhoduje čas. Chyba přidá 2 vteřiny.',
    PEN: 2000,
    gen: function (r) {
      return { q: [0, 1, 2, 3, 4, 5].map(function (i) {
        var all = [], c, p; for (c = 0; c < 4; c++) for (p = 0; p < 5; p++) all.push([c, p]); shuffle(all, r);
        var t = all[0], near = all.slice(1).filter(function (x) { return x[0] === t[0] || x[1] === t[1]; }), n = i < 2 ? 8 : 12, g = [t].concat(near.slice(0, 6));
        for (c = 1; g.length < n; c++) if (g.indexOf(all[c]) < 0) g.push(all[c]);
        shuffle(g, r); return { g: g, i: g.indexOf(t) };
      }) };
    }, show: showRace, note: noteRace });

  def('nalevani', { name: 'Po rysku', cat: 'odhad', D: 17000, low: true, rule: 'Drž prst a nalej přesně po rysku.', how: 'Tři sklenice, rozhoduje součet odchylek. Po puštění je dolito.',
    MISS: 500,
    gen: function (r) { var v = shuffle([0.3, 0.42, 0.56], r); return { q: v.map(function (x, i) { return { g: Math.round((0.42 + r() * 0.46) * 1000) / 1000, v: x, s: i }; }) }; },
    show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function (r) { return r.e ? r.e + '× přelito' : 'odchylka celkem'; } });

  /* ---------- výběr soubojů na zápas ----------
     7 kol + 1 na případný rozstřel, nic se neopakuje. avoid = souboje posledních (až tří) zápasů, nejnovější první
     ([[...],[...],[...]], nebo jeden prostý seznam). Nejdřív se berou ty, co nebyly; když nestačí, ty nejdéle neviděné.
     Druhy se v zápase míchají a stejný nejde dvakrát za sebou, když to jde. */
  function draw(avoid, seed, set) {
    var r = rng(hash(seed + ':vyber')), age = {}, ids = set || IDS;
    var groups = avoid && avoid.length ? (Array.isArray(avoid[0]) ? avoid.slice(0, 3) : [avoid]) : [];
    for (var g = groups.length - 1; g >= 0; g--) groups[g].forEach(function (x) { age[x] = g; });
    var pool = shuffle(ids.slice(), r), main = [], cats = {};
    /* nejnovější souboje mají přednost, ale nejvýš čtyři na zápas, ať se to míchá */
    function rank(x) { return age[x] === undefined ? (V2.indexOf(x) < 0 && main.filter(function (y) { return V2.indexOf(y) < 0; }).length < 4 ? 100 : 99) : age[x]; }
    function take() {
      var top = Math.max.apply(null, pool.map(rank)), best = -1;
      pool.forEach(function (x, i) { if (rank(x) === top && (best < 0 || (cats[D[x].cat] || 0) < (cats[D[pool[best]].cat] || 0))) best = i; });
      var x = pool.splice(best, 1)[0]; cats[D[x].cat] = (cats[D[x].cat] || 0) + 1; return x;
    }
    while (main.length < ROUNDS) main.push(take());
    var spare = take(), best = null, bc = 1e9;
    for (var k = 0; k < 80 && bc > 0; k++) {
      var a = shuffle(main.slice(), r), c = 0; for (var i = 1; i < a.length; i++) if (D[a[i]].cat === D[a[i - 1]].cat) c++;
      if (D[spare].cat === D[a[a.length - 1]].cat) c += 0.5;
      if (c < bc) { bc = c; best = a; }
    }
    return best.concat([spare]);
  }
  /* minulé zápasy z uložené pozice (i ze staré appky, která ukládá jen ten poslední) */
  function recent(last) { return last ? (Array.isArray(last.m) ? last.m : (last.ids ? [last.ids] : [])) : []; }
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
    H(s).forEach(function (h, i) { if (h.w === 'draw') { o.teri += pts(i); o.miki += pts(i); } else if (h.w) o[h.w] += pts(i); });
    return o;
  }

  /* ---------- stav ---------- */
  function create(by, first, last) { return { v: 1, app: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', last: last || null, seed: '', list: [], hist: [], from: 0, tr: 0, hb: {}, p: { k: 'invite' } }; }
  function dur(s) { return D[s.list[s.p.i]].D; }
  function deadline(s) {
    var p = s.p;
    if (p.k === 'round') return D[s.list[p.i]] ? p.t0 + dur(s) + T.GRACE : null;
    if (p.k === 'res') return p.t + T.RES;
    return null;
  }
  function finish(s, t) { var sc = score(s); s.p = { k: 'end', t: t, w: sc.teri === sc.miki ? 'draw' : (sc.teri > sc.miki ? 'teri' : 'miki') }; }
  function settle(s, t) {
    var p = s.p, id = s.list[p.i], w = judge(id, p.r);
    if (!w) { s.tr++; s.from = p.i; s.p = { k: 'ready', i: p.i, t: t, why: 'both' }; return; }      /* nehrál nikdo → kolo se zopakuje, až tu budou oba */
    H(s)[p.i] = { d: id, w: w, r: { teri: p.r.teri || null, miki: p.r.miki || null } };
    s.p = { k: 'res', i: p.i, t: t };
  }
  function afterRes(s, t) {
    var i = s.p.i, n = i + 1, h = H(s).slice(s.from), sc = score(s);
    if (n === ROUNDS + 1 || (n === ROUNDS && sc.teri !== sc.miki)) return finish(s, t);
    var miss = ['teri', 'miki'].filter(function (w) { return h.length >= 2 && !h[h.length - 1].r[w] && !h[h.length - 2].r[w]; })[0];
    if (miss) { s.from = n; s.p = { k: 'ready', i: n, t: t, why: miss }; return; }       /* dvě kola po sobě bez jednoho hráče → počkat na něj */
    s.p = { k: 'round', i: n, t0: t + introLen(s), r: {} };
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
    if (ver(s) > VER) return null;                 /* novější zápas, než umíme: nesahat */
    if (a.t === 'hb') { if (s.hb[me] && now - s.hb[me] < 4000) return null; s.hb[me] = now; return OK; }
    eff(s, now); p = s.p;
    switch (a.t) {
      case 'accept': {
        if (p.k !== 'invite' || me === s.by || !a.seed) return null;
        var l = s.last, m = a.last, av = l && m ? (l.at > m.at ? l : m) : (l || m);
        s.seed = String(a.seed);
        /* nová pravidla jen když výzvu založila i přijala nová appka; jinak zápas, který umí oba */
        if (s.app >= 2) { s.ver = s.app >= 3 ? 3 : 2; s.h = []; delete s.hist; s.list = Z.core.draw(recent(av), s.seed, s.ver >= 3 ? null : V2); }
        else s.list = Z.core.draw(recent(av), s.seed, V1);
        delete s.last;
        s.p = { k: 'ready', i: 0, t: now }; return { turn: 'both', push: c.names[me] + ' přijal' + (me === 'teri' ? 'a' : '') + ' výzvu. Pojď hrát!' };
      }
      case 'decline': if (p.k !== 'invite' || me === s.by) return null; s.p = { k: 'declined', t: now }; return { turn: 'both', push: c.names[me] + ' teď nemůže. Zkuste to později.' };
      case 'start': if (p.k !== 'ready') return null; s.p = { k: 'round', i: p.i, t0: now + introLen(s, true), r: {} }; return OK;
      /* „Jasné": až ho ťuknou oba, začne se za LEAD ms (3-2-1 a rezerva na doručení). Čas startu je ve stavu, tedy na obou stejný. */
      case 'rdy': {
        if (ver(s) < 2 || p.k !== 'round' || p.i !== a.i || (s.tr || 0) !== (a.tr || 0) || (p.rd && p.rd[me]) || now >= p.t0 - T.LEAD) return null;
        p.rd = p.rd || {}; p.rd[me] = 1; if (p.rd[other(me)]) { p.t0 = now + T.LEAD; p.go = 1; } return OK;
      }
      case 'res': {
        var r = clean(a.r); if (!r) return null;
        if (p.k === 'round' && p.i === a.i && (s.tr || 0) === (a.tr || 0)) {
          if (p.r[me] || now < p.t0) return null;
          p.r[me] = r; if (p.r[other(me)]) settle(s, now); return OK;
        }
        /* dorazilo pozdě, ale ještě se ukazuje výsledek kola → kolo se rozhodne znovu i s ním */
        var h = H(s)[a.i];
        if (p.k === 'res' && p.i === a.i && h && !h.r[me]) { h.r[me] = r; h.w = judge(h.d, h.r); return OK; }
        return null;
      }
      case 'stop': if (p.k !== 'ready' || !H(s).length) return null; finish(s, now); return OK;
      case 'final': if (p.k !== 'end' || now < p.t + T.END - 200) return null; s.p = { k: 'done', w: p.w, t: now }; return { turn: 'both', winner: p.w, push: '-' };
    }
    return null;
  }
  Z.core = { int: int, pick: pick, VER: VER, T: T, ROUNDS: ROUNDS, D: D, IDS: IDS, ALL: ALL, V1: V1, H: H, ver: ver, def: def, recent: recent, V2: V2, newSet: function () { gen++; }, other: other, clone: clone, hash: hash, rng: rng, shuffle: shuffle, race: race, sec: sec, dec: dec, plural: plural,
    draw: draw, content: content, clean: clean, judge: judge, pts: pts, score: score, create: create, dur: dur, deadline: deadline, eff: eff, act: act };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — modely nových soubojů (verze 2). Čisté funkce bez DOM: obsah ze semínka, pravidla a bodování.
   Vzdálenosti jsou v jednotkách desky (šířka 100, úhly v otáčkách), nikdy v pixelech — velikost telefonu nedává výhodu.
   Plynulé modely (Na vážkách, Kolovrátek) se počítají pevným krokem podle času, ne po snímcích.
   Testuje se v node se simulovanými hráči: tduel_unit.js. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, int = C.int, shuffle = C.shuffle, sec = C.sec, dec = C.dec, plural = C.plural;
  var M = Z.model = {};
  function clamp(x, a, b) { return x < a ? a : (x > b ? b : x); }
  function f2(x) { return Math.round(x * 100) / 100; }
  function rnd(r, a, b) { return f2(a + r() * (b - a)); }
  function showRace(r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : r.n + ' z ' + r.m; }
  function noteRace(r) { return r.n < r.m ? 'nestihnuto' : (r.e ? r.e + ' ' + plural(r.e, 'chyba', 'chyby', 'chyb') : 'bez chyby'); }
  /* závod: nedokončený má x stejné pro stejný počet, rozhodne y (menší = lepší) */
  function race(n, m, ms, D, e, left) { var r = C.race(n, m, n >= m ? ms : D, e); if (n < m) r.y = Math.round(left || 0); return r; }
  C.newSet();

  /* ---------- 1. Na vážkách: kulička na trámku, prstem nakláníš ---------- */
  var V = M.vaha = { STEP: 10, ZONE: 0.24, GRACE: 1000,
    gen: function (r) {
      var w = [0, 1, 2].map(function (i) { return [rnd(r, 0.34, 0.6), rnd(r, 0.25, 0.5) * (i + 1) * 0.55, rnd(r, 0, 6.28)]; }), g = [], t = 2200;
      for (var k = 0; t < 14000; k++) { g.push([Math.round(t), (r() < 0.5 ? -1 : 1) * rnd(r, 0.5, 0.85)]); t += int(r, 1400, 2400); }
      return { w: w, g: g };
    },
    init: function () { return { t: 0, u: 0, v: 0, th: 0, in: 0, off: 0, falls: 0, dead: 0, gi: 0 }; },
    wind: function (q, t) { var s = t / 1000; return q.w.reduce(function (a, w) { return a + w[0] * Math.sin(w[1] * s * 2 * Math.PI / 2.2 + w[2]); }, 0); },
    run: function (q, s, to) {
      var dt = V.STEP / 1000;
      while (s.t + V.STEP <= to) {
        s.t += V.STEP;
        while (s.gi < q.g.length && s.t >= q.g[s.gi][0]) { if (s.t >= s.dead) s.v += q.g[s.gi][1]; s.gi++; }
        if (s.t >= s.dead) {
          s.v += (2.6 * s.th + V.wind(q, s.t) - 1.1 * s.v) * dt; s.u += s.v * dt;
          if (Math.abs(s.u) > 1) { s.falls++; s.dead = s.t + 900; s.u = 0; s.v = 0; s.th = 0; }
          else if (s.t > V.GRACE) { if (Math.abs(s.u) <= V.ZONE) s.in += V.STEP; s.off += Math.abs(s.u) * V.STEP; }
        } else if (s.t > V.GRACE) s.off += V.STEP;
      }
      return s;
    },
    tilt: function (s, d) { if (s.t >= s.dead) s.th = clamp(s.th + d, -1, 1); },
    res: function (s) { return { x: s.in, y: Math.round(s.off), e: s.falls }; }
  };
  C.def('vaha', { name: 'Na vážkách', cat: 'motor', D: 15000, low: false, rule: 'Táhni prstem do stran a udrž kuličku uprostřed.', how: 'Počítá se čas v zeleném poli. Vítr a poryvy tě budou vyhazovat.',
    gen: V.gen, show: function (r) { return sec(r.x, 1) + ' s'; }, note: function (r) { return r.e ? r.e + '× spadla' : 'na středu'; } });

  /* ---------- 2. Balónek: nafukuj a včas pusť ---------- */
  var B = M.balonek = { N: 5, MIN: 0.06,
    gen: function (r) { var a = []; for (var i = 0; i < B.N; i++) a.push({ cap: rnd(r, 0.4, 1), rate: rnd(r, 0.34, 0.4), warn: rnd(r, 0.03, 0.22) }); return { a: a }; },
    air: function (b, ms) { return b.rate * ms / 1000; },
    init: function () { return { i: 0, bank: 0, pops: 0, got: [] }; },
    /* puštění po ms držení: vrací 'pop' | 'bank' | 'none' */
    release: function (q, s, ms) {
      var b = q.a[s.i]; if (!b) return 'none'; var a = B.air(b, ms);
      if (a >= b.cap) { s.pops++; s.got.push(0); s.i++; return 'pop'; }
      if (a < B.MIN) return 'none';
      s.got.push(Math.round(a * 1000)); s.bank += Math.round(a * 1000); s.i++; return 'bank';
    },
    res: function (s) { return { x: s.bank, y: s.pops, n: s.i, m: B.N, e: s.pops }; }
  };
  C.def('balonek', { name: 'Balónek', cat: 'riziko', D: 18000, low: false, rule: 'Drž a nafukuj. Pusť dřív, než balónek praskne.', how: 'Pět balónků, sčítá se vzduch. Prasklý nedá nic. Chvění varuje.',
    gen: B.gen, show: function (r) { return Math.round(r.x / 10) + ' ' + plural(Math.round(r.x / 10), 'bod', 'body', 'bodů'); }, note: function (r) { return r.e ? r.e + '× prasknul' : 'nic neprasklo'; } });

  /* ---------- 3. Stavitel: shazuj kostky na sebe ---------- */
  var T = M.kostky = { N: 9, W: 44, SNAP: 1.6, LIM: 2800, GAP: 280,
    gen: function (r) { var a = []; for (var i = 0; i < T.N; i++) a.push({ v: int(r, 46, 54) + i * 6, s: r() < 0.5 ? 0 : 1, o: rnd(r, 0, 0.35) }); return { a: a }; },
    init: function () { return { i: 0, w: T.W, px: (100 - T.W) / 2, sum: 0, t0: 0, last: 0, st: [] }; },
    /* levá hrana jedoucí kostky v čase t */
    pos: function (q, s, t) {
      var b = q.a[Math.min(T.N - 1, s.i)], span = 100 - s.w, u = (b.o + b.s + b.v * Math.max(0, t - s.t0) / 1000 / span) % 2;
      return (u < 1 ? u : 2 - u) * span;
    },
    drop: function (q, s, t) {
      if (s.i >= T.N || t < s.t0) return null;
      var x = T.pos(q, s, t), d = x - s.px, hit, perfect = Math.abs(d) <= T.SNAP;
      if (perfect) { x = s.px; hit = s.w; } else hit = Math.max(0, s.w - Math.abs(d));
      var out = { x: x, w: s.w, hit: hit, perfect: perfect, from: s.px };
      if (hit > 0) { s.px = Math.max(x, s.px); s.w = hit; s.sum += Math.round(hit * 10); s.st.push([f2(s.px), f2(hit)]); }
      s.i++; s.t0 = t + T.GAP; s.last = Math.round(t); return out;
    },
    res: function (s) { return { x: s.sum, y: s.last, n: s.i, m: T.N }; }
  };
  C.def('kostky', { name: 'Stavitel', cat: 'reflex', D: 16000, low: false, rule: 'Ťukni a polož jedoucí kostku přesně na věž.', how: 'Co přečnívá, odpadne. Vyhrává širší věž z devíti pater.',
    gen: T.gen, show: function (r) { return Math.round(r.x / (T.W * T.N * 10) * 100) + ' %'; }, note: function () { return 'dokonalé věže'; } });

  /* ---------- 4. Napůl: rozřízni tvar na dvě stejné poloviny ---------- */
  var H = M.puleni = { N: 3, MISS: 500, MINLEN: 18,
    gen: function (r) {
      return { q: [0, 1, 2].map(function (k) {
        var p = [], a = rnd(r, 0.12, 0.24), b = rnd(r, 0.08, 0.2), c = rnd(r, 0.04, 0.12), f = rnd(r, 0, 6.28), g = rnd(r, 0, 6.28), h = rnd(r, 0, 6.28), sx = rnd(r, 0.82, 1.06), n = 28;
        for (var i = 0; i < n; i++) { var t = i / n * 6.2832, R = 33 * (1 + a * Math.sin(t + f) + b * Math.sin(2 * t + g) + c * Math.sin(3 * t + h)); p.push([f2(50 + Math.cos(t) * R * sx), f2(50 + Math.sin(t) * R / sx * 0.96)]); }
        return { p: p, k: k };
      }) };
    },
    area: function (p) { var s = 0; for (var i = 0; i < p.length; i++) { var a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s) / 2; },
    /* část mnohoúhelníku na jedné straně přímky a–b */
    half: function (p, a, b, sg) {
      var dx = b[0] - a[0], dy = b[1] - a[1], out = [], i;
      function side(v) { return sg * (dx * (v[1] - a[1]) - dy * (v[0] - a[0])); }
      for (i = 0; i < p.length; i++) {
        var u = p[i], v = p[(i + 1) % p.length], su = side(u), sv = side(v);
        if (su >= 0) out.push(u);
        if ((su > 0 && sv < 0) || (su < 0 && sv > 0)) { var k = su / (su - sv); out.push([u[0] + (v[0] - u[0]) * k, u[1] + (v[1] - u[1]) * k]); }
      }
      return out;
    },
    /* chyba v desetinách procenta, null = tah tvar nerozřízl */
    cut: function (p, a, b) {
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < H.MINLEN) return null;
      var share = H.area(H.half(p, a, b, 1)) / H.area(p); if (share < 0.02 || share > 0.98) return null;
      return { share: share, err: Math.round(Math.abs(share - 0.5) * 1000) };
    },
    init: function () { return { a: [], last: 0 }; },
    res: function (s) { var a = s.a.slice(); while (a.length < H.N) a.push(H.MISS); return { x: a.reduce(function (x, y) { return x + y; }, 0), y: s.last, n: s.a.length, m: H.N }; }
  };
  C.def('puleni', { name: 'Napůl', cat: 'odhad', D: 16000, low: true, rule: 'Přejeď prstem a rozkroj tvar na dvě stejné půlky.', how: 'Tři tvary. Počítá se, o kolik se půlky liší od poloviny.',
    gen: H.gen, show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function () { return 'vedle celkem'; } });

  /* ---------- 5. Rozmotej: přetahej uzly, ať se šňůry nekříží ---------- */
  function cross(a, b, c, d) { function o(p, q, r) { return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); } return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
  var U = M.uzel = { W: 100, H: 120, MIND: 13,
    crossed: function (pts, e) { var bad = {}, n = 0; for (var i = 0; i < e.length; i++) for (var j = i + 1; j < e.length; j++) { var x = e[i], y = e[j]; if (x[0] === y[0] || x[0] === y[1] || x[1] === y[0] || x[1] === y[1]) continue; if (cross(pts[x[0]], pts[x[1]], pts[y[0]], pts[y[1]])) { n++; bad[i] = bad[j] = 1; } } return { n: n, bad: bad }; },
    /* rozmotáno: nic se nekříží, uzly nejsou na sobě a žádná šňůra nevede přes cizí uzel */
    solved: function (pts, e) {
      if (U.crossed(pts, e).n) return false;
      for (var i = 0; i < pts.length; i++) {
        for (var j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i][0] - pts[j][0], pts[i][1] - pts[j][1]) < U.MIND) return false;
        for (var k = 0; k < e.length; k++) { if (e[k][0] === i || e[k][1] === i) continue; var a = pts[e[k][0]], b = pts[e[k][1]], p = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1), 0, 1); if (Math.hypot(a[0] + dx * t - p[0], a[1] + dy * t - p[1]) < 4) return false; }
      }
      return true;
    },
    gen: function (r) {
      return { q: [{ n: 6, ch: 2, min: 4 }, { n: 6, ch: 3, min: 5 }].map(function (L) {
        /* nejdřív rovinný graf (kruh + nekřížící se tětivy), pak se uzly promíchají */
        var n = L.n, e = [], i, have = 0, lab = [], pos = [], tries = 0;
        for (i = 0; i < n; i++) { lab.push(i); var a = -Math.PI / 2 + i / n * 6.2832; pos.push([f2(50 + Math.cos(a) * 37 + (r() - 0.5) * 8), f2(60 + Math.sin(a) * 47 + (r() - 0.5) * 8)]); }
        shuffle(lab, r);                                   /* lab[i] = uzel na i-tém místě rozpleteného kruhu */
        for (i = 0; i < n; i++) e.push([lab[i], lab[(i + 1) % n]]);
        var ch = [];
        while (have < L.ch && tries++ < 60) {
          var x = int(r, 0, n - 1), y = (x + int(r, 2, n - 2)) % n, lo = Math.min(x, y), hi = Math.max(x, y);
          if (ch.some(function (c) { return (c[0] === lo && c[1] === hi) || (c[0] < lo && lo < c[1] && c[1] < hi) || (lo < c[0] && c[0] < hi && hi < c[1]); })) continue;
          ch.push([lo, hi]); e.push([lab[lo], lab[hi]]); have++;
        }
        var p, best = null, bn = -1;
        for (tries = 0; tries < 200; tries++) { var s = shuffle(pos.slice(), r), c = U.crossed(s, e).n; if (c > bn) { bn = c; best = s; } if (c >= L.min) break; }
        return { p: best, e: e, sol: lab };
      }) };
    },
    res: function (n, ms, D, left, last) { return race(n, 2, ms, D, 0, left * 100000 + (last || 0)); }
  };
  C.def('uzel', { name: 'Rozmotej', cat: 'prostor', D: 20000, low: true, rule: 'Přetahuj knoflíky, aby se šňůrky nikde nekřížily.', how: 'Dva uzly, rozhoduje čas. Červená šňůrka se ještě kříží.',
    gen: U.gen, show: showRace, note: function (r) { return r.n < r.m ? 'rozmotáno' : 'oba rozmotané'; } });

  /* ---------- 6. Zaklepej: zopakuj rytmus ---------- */
  var K = M.klepani = { MISS: 600, UNIT: 270, LEAD: 700, QUIET: 1500, WAIT: 4000,
    gen: function (r) {
      return { q: [5, 6].map(function (n) { var iv; do { iv = []; for (var i = 0; i < n - 1; i++) iv.push(K.UNIT * [1, 1, 2, 2, 3][int(r, 0, 4)]); } while (iv.every(function (x) { return x === iv[0]; })); return iv; }) };
    },
    /* průměrná chyba rozestupů v ms; chybějící úder = plná chyba */
    err: function (ref, taps) { var s = 0; for (var i = 0; i < ref.length; i++) s += taps.length > i + 1 ? Math.min(K.MISS, Math.abs(taps[i + 1] - taps[i] - ref[i])) : K.MISS; return Math.round(s / ref.length); },
    init: function () { return { a: [], last: 0 }; },
    res: function (s) { var a = s.a.slice(); while (a.length < 2) a.push(K.MISS); return { x: a[0] + a[1], y: s.last, n: s.a.length, m: 2 }; }
  };
  C.def('klepani', { name: 'Zaklepej', cat: 'rytmus', D: 18000, low: true, rule: 'Sleduj klepání a pak ho ťukáním zopakuj stejně.', how: 'Dva rytmy. Rozhoduje, jak přesně sedí mezery mezi údery.',
    gen: K.gen, show: function (r) { return Math.round(r.x / 2) + ' ms'; }, note: function () { return 'průměrná odchylka'; } });

  /* ---------- 7. Náprstky: pod kterými jsou knoflíky ---------- */
  var N = M.naprstky = { SHOW: 900, ANSWER: 4000, REVEAL: 800, LV: [{ n: 3, k: 5, d: 440, b: 1 }, { n: 5, k: 5, d: 390, b: 2 }, { n: 5, k: 7, d: 330, b: 2 }], TOTAL: 5,
    gen: function (r) {
      return { q: N.LV.map(function (L) {
        var all = []; for (var j = 0; j < L.n; j++) all.push(j);
        var at = shuffle(all.slice(), r).slice(0, L.b), pos = at.slice(), sw = [];
        for (var i = 0; i < L.k; i++) {
          var a, b, p = sw[i - 1];
          do { a = int(r, 0, L.n - 1); b = int(r, 0, L.n - 1); } while (a >= b || (p && p[0] === a && p[1] === b) || (i % 2 === 0 && pos.indexOf(a) < 0 && pos.indexOf(b) < 0));
          sw.push([a, b]); pos = pos.map(function (v) { return v === a ? b : (v === b ? a : v); });
        }
        return { n: L.n, at: at, sw: sw, d: L.d, end: pos };
      }) };
    },
    init: function () { return { i: 0, ok: 0, ms: 0 }; },
    /* odpověď na celé kolo: vybrané náprstky a čas od konce míchání */
    answer: function (q, s, slots, ms) { var end = q.q[s.i].end, good = slots.filter(function (v) { return end.indexOf(v) >= 0; }).length; s.ok += good; s.ms += Math.round(Math.min(N.ANSWER, ms)); s.i++; return good; },
    res: function (s) { return { x: s.ok, y: s.ms + (3 - s.i) * N.ANSWER, n: s.ok, m: N.TOTAL }; }
  };
  C.def('naprstky', { name: 'Náprstky', cat: 'oko', D: 19000, low: false, rule: 'Sleduj knoflíky pod náprstky a ťukni, kde skončily.', how: 'Tři míchání, pět knoflíků. Víc nalezených vyhrává, pak rychlost.',
    gen: N.gen, show: function (r) { return r.x + ' z 5'; }, note: function (r) { return r.y < 12000 ? 'za ' + sec(r.y, 1) + ' s' : 'nalezených'; } });

  /* ---------- 8. Paklíč: odemkni po citu ---------- */
  var L = M.paklic = { N: 5, TOL: 0.05, NEAR: 0.4, DROP: 800, JAM: 900,
    gen: function (r) { var a = []; for (var i = 0; i < L.N; i++) a.push(rnd(r, 0.35, 0.9)); return { a: a }; },
    /* jak silně se ozývá ručička: 0 daleko, 1 přesně */
    feel: function (h, lift) { if (lift >= h - L.TOL) return lift <= h + L.TOL ? 1 : 0; return Math.max(0, (lift - (h - L.NEAR)) / (L.NEAR - L.TOL)) * 0.85; },
    over: function (h, lift) { return lift > h + L.TOL; },
    ok: function (h, lift) { return Math.abs(lift - h) <= L.TOL; },
    res: function (n, last, D, jams) { var r = race(n, L.N, last, D, jams, last); return r; }
  };
  C.def('paklic', { name: 'Paklíč', cat: 'hmat', D: 20000, low: true, rule: 'Táhni nahoru, a až kolík zezlátne, pusť.', how: 'Pět kolíků, rozhoduje čas. Přetáhneš a kolík spadne.',
    gen: L.gen, show: showRace, note: function (r) { return r.n < r.m ? 'kolíků' : (r.e ? r.e + '× přetaženo' : 'čistá práce'); } });

  /* ---------- 9. Třídírna: knoflíky doleva, doprava ---------- */
  var S = M.trideni = { N: 18, SWITCH: 9, PEN: 2500,
    gen: function (r) {
      var q = []; for (var i = 0; i < S.N; i++) { var it; do { it = [int(r, 0, 1), int(r, 0, 1)]; } while (i >= 2 && S.side(q[i - 1], i) === S.side(it, i) && S.side(q[i - 2], i) === S.side(it, i)); q.push(it); }
      return { q: q };
    },
    /* [barva, tvar]: prvních devět podle barvy, pak podle tvaru; 0 = doleva */
    side: function (it, i) { return i < S.SWITCH ? it[0] : it[1]; }
  };
  C.def('trideni', { name: 'Třídírna', cat: 'hlava', D: 18000, low: true, rule: 'Švihni knoflík doleva, nebo doprava do správné krabičky.', how: 'Nejdřív podle barvy, pak podle tvaru. Chyba přidá 2,5 vteřiny.',
    gen: S.gen, show: showRace, note: noteRace });

  /* ---------- 10. Co se změnilo ---------- */
  var Q = M.zmena = { PEN: 3000, CURTAIN: 650, LV: [{ c: 3, r: 2, show: 2200 }, { c: 3, r: 3, show: 2800 }, { c: 3, r: 3, show: 2600 }],
    gen: function (r) {
      return { q: Q.LV.map(function (V, k) {
        var kinds = shuffle([0, 1, 2, 3, 4, 5, 6, 7], r), n = V.c * V.r, a = [], i;
        for (i = 0; i < n; i++) a.push([kinds[i % 8], int(r, 0, 3)]);
        var j = int(r, 0, n - 1), b = a.map(function (x) { return x.slice(); }), what = k === 0 ? 1 : int(r, 0, 1);
        if (what) { var free = kinds.filter(function (x) { return !a.some(function (y) { return y[0] === x; }); }); b[j][0] = free.length ? free[int(r, 0, free.length - 1)] : (a[j][0] + 1 + int(r, 0, 5)) % 8; }
        else b[j][1] = (a[j][1] + 1 + int(r, 0, 2)) % 4;
        return { a: a, b: b, j: j, c: V.c, show: V.show };
      }) };
    }
  };
  C.def('zmena', { name: 'Co se změnilo', cat: 'pamet', D: 20000, low: true, rule: 'Zapamatuj si polici a ťukni na věc, která se změnila.', how: 'Tři police. Počítá se jen tvůj čas na odpověď, chyba přidá 3 vteřiny.',
    gen: Q.gen, show: showRace, note: noteRace });

  /* ---------- 11. Šoupačka ---------- */
  var P = M.soupacka = {
    GOAL: '123456780', LV: [5, 8],
    moves: function (s) { var z = s.indexOf('0'), x = z % 3, y = Math.floor(z / 3), o = []; if (x > 0) o.push(z - 1); if (x < 2) o.push(z + 1); if (y > 0) o.push(z - 3); if (y < 2) o.push(z + 3); return o; },
    swap: function (s, i) { var a = s.split(''), z = s.indexOf('0'); a[z] = a[i]; a[i] = '0'; return a.join(''); },
    /* ťuknutí na dlaždici v řadě nebo sloupci s dírou posune všechno mezi tím */
    tap: function (s, i) {
      var z = s.indexOf('0'), d = i - z, step = 0; if (!d) return s;
      if (Math.floor(i / 3) === Math.floor(z / 3)) step = d > 0 ? 1 : -1; else if (i % 3 === z % 3) step = d > 0 ? 3 : -3; else return s;
      while (z !== i) { z += step; s = P.swap(s, z); } return s;
    },
    /* všechny pozice přesně k tahů od složené */
    layer: function (k) {
      var seen = {}, cur = [P.GOAL]; seen[P.GOAL] = 1;
      for (var d = 0; d < k; d++) { var nx = []; cur.forEach(function (s) { P.moves(s).forEach(function (i) { var t = P.swap(s, i); if (!seen[t]) { seen[t] = 1; nx.push(t); } }); }); cur = nx; }
      return cur;
    },
    far: function (s) { var d = 0; for (var i = 0; i < 9; i++) { var v = +s[i]; if (!v) continue; d += Math.abs(i % 3 - (v - 1) % 3) + Math.abs(Math.floor(i / 3) - Math.floor((v - 1) / 3)); } return d; },
    gen: function (r) { return { q: P.LV.map(function (k) { var a = P.layer(k); return a[int(r, 0, a.length - 1)]; }) }; },
    res: function (n, ms, D, left, last) { return race(n, 2, ms, D, 0, left * 100000 + (last || 0)); }
  };
  C.def('soupacka', { name: 'Šoupačka', cat: 'prostor', D: 20000, low: true, rule: 'Ťukáním posouvej dlaždice, ať jdou po řadě 1 až 8.', how: 'Dva hlavolamy, rozhoduje čas. Prázdné místo patří vpravo dolů.',
    gen: P.gen, show: showRace, note: function (r) { return r.n < r.m ? 'složeno' : 'oba složené'; } });

  /* ---------- 12. Od mantinelu ---------- */
  var O = M.odraz = { W: 100, H: 140, R: 3.5, BX: 50, BY: 128, LEN: 340, N: 4, MISS: 600, HIT: 6,
    /* dráha kuličky: odrazy od stěn, zídka kuličku zastaví. Vrací body zlomů a nejmenší vzdálenost od cíle. */
    path: function (s, ang) {
      var x = O.BX, y = O.BY, dx = Math.cos(ang), dy = -Math.sin(ang), left = O.LEN, pts = [[x, y]], best = 1e9, bat = 0, done = 0, R = O.R, w = s.wall;
      for (var k = 0; k < 8 && left > 0.01; k++) {
        var tx = dx > 1e-9 ? (O.W - R - x) / dx : (dx < -1e-9 ? (R - x) / dx : 1e9), ty = dy > 1e-9 ? (O.H - R - y) / dy : (dy < -1e-9 ? (R - y) / dy : 1e9), t = Math.min(tx, ty, left), stop = false;
        /* zídka = vodorovná úsečka */
        if (Math.abs(dy) > 1e-9) { var tw = (w[1] + (dy < 0 ? R : -R) - y) / dy; if (tw > 1e-6 && tw < t) { var hx = x + dx * tw; if (hx > w[0] - R && hx < w[2] + R) { t = tw; stop = true; } } }
        var u = clamp((s.t[0] - x) * dx + (s.t[1] - y) * dy, 0, t), d = Math.hypot(x + dx * u - s.t[0], y + dy * u - s.t[1]);
        if (d < best - 1e-9) { best = d; bat = done + u; }
        x += dx * t; y += dy * t; left -= t; done += t; pts.push([x, y]);
        if (stop) break; if (t === tx) dx = -dx; if (t === ty) dy = -dy;
      }
      return { pts: pts, d: best, at: bat, len: done };
    },
    score: function (d) { return d <= O.HIT ? Math.round(d * 2) : Math.min(O.MISS, Math.round(d * 10)); },
    gen: function (r) {
      var q = [];
      for (var i = 0; i < O.N; i++) {
        for (var tries = 0; tries < 80; tries++) {
          var tx = rnd(r, 14, 86), ty = rnd(r, 16, 52), wy = rnd(r, 74, 92), mid = O.BX + (tx - O.BX) * (O.BY - wy) / (O.BY - ty), hw = rnd(r, 11, 17);
          var s = { t: [tx, ty], wall: [f2(clamp(mid - hw, 0, 100)), wy, f2(clamp(mid + hw, 0, 100))] }, run = 0, best = 0;
          for (var a = 8; a <= 172; a += 0.8) { if (O.path(s, a * Math.PI / 180).d < 4) { run++; best = Math.max(best, run); } else run = 0; }
          if (best >= 2 || tries === 79) { q.push(s); break; }
        }
      }
      return { q: q };
    },
    init: function () { return { a: [], last: 0 }; },
    res: function (s) { var a = s.a.slice(); while (a.length < O.N) a.push(O.MISS); return { x: a.reduce(function (x, y) { return x + y; }, 0), y: s.last, n: s.a.length, m: O.N }; }
  };
  C.def('odraz', { name: 'Od mantinelu', cat: 'odhad', D: 19000, low: true, rule: 'Zamiř prstem, pusť a odrazem od stěny tref jamku.', how: 'Čtyři rány. Rozhoduje, jak blízko jamky kulička projede.',
    gen: O.gen, show: function (r) { return dec(r.x / 10, 1); }, note: function () { return 'vedle celkem'; } });

  /* ---------- 13. Mouchy ---------- */
  var F = M.mouchy = { W: 100, H: 130, HIT: 11, BACK: 260, SLOTS: 4, BEE: 3,
    gen: function (r) {
      var a = []; for (var s = 0; s < F.SLOTS; s++) { var l = []; for (var i = 0; i < 16; i++) l.push([rnd(r, 26, 74), rnd(r, 30, 100), rnd(r, 12, 20), rnd(r, 1.2, 2.3), rnd(r, 0, 6.28), rnd(r, 18, 26), rnd(r, 0.9, 1.9), rnd(r, 0, 6.28), rnd(r, 3, 7), rnd(r, 3.5, 5.5)]); a.push(l); }
      return { a: a };
    },
    at: function (p, ms) { var s = ms / 1000; return [clamp(p[0] + p[2] * Math.sin(p[3] * s + p[4]) + p[8] * Math.sin(p[9] * s), 8, 92), clamp(p[1] + p[5] * Math.sin(p[6] * s + p[7]) + p[8] * Math.cos(p[9] * s * 0.9), 8, 122)]; },
    init: function () { return { slot: [0, 1, 2, 3].map(function (i) { return { k: 0, born: i * 90 }; }), hit: 0, miss: 0, bee: 0, ms: 0, lock: 0 }; },
    pos: function (q, s, i, t) { var o = s.slot[i]; return t < o.born ? null : F.at(q.a[i][o.k % q.a[i].length], t - o.born); },
    /* ťuknutí v bodě (x, y) desky: {k:'fly'|'bee'|'miss', i} nebo null, když se po chybě ještě čeká */
    tap: function (q, s, x, y, t) {
      if (t < s.lock) return null; var best = -1, bd = F.HIT;
      for (var i = 0; i < F.SLOTS; i++) { var p = F.pos(q, s, i, t); if (!p) continue; var d = Math.hypot(p[0] - x, p[1] - y); if (d <= bd) { bd = d; best = i; } }
      if (best < 0) { s.miss++; s.lock = t + 320; return { k: 'miss' }; }
      var o = s.slot[best], kind = best === F.BEE ? 'bee' : 'fly';
      if (kind === 'bee') { s.bee++; s.lock = t + 500; } else { s.hit++; s.ms += Math.round(t - o.born); }
      o.k++; o.born = t + F.BACK; return { k: kind, i: best };
    },
    res: function (s) { return { x: s.hit * 100 - s.miss * 30 - s.bee * 200, y: s.ms, n: s.hit, m: s.miss, e: s.bee }; }
  };
  C.def('mouchy', { name: 'Mouchy', cat: 'reflex', D: 14000, low: false, rule: 'Plácej mouchy, včelu nech být.', how: 'Moucha je bod. Rána vedle ubere kousek, včela dva body.',
    gen: F.gen, show: function (r) { return dec(r.x / 100, 1) + ' b.'; }, note: function (r) { return (r.n || 0) + ' ' + plural(r.n || 0, 'moucha', 'mouchy', 'much') + (r.e ? ', ' + r.e + '× včela' : ''); } });

  /* ---------- 14. Kolovrátek: toč klikou správně rychle ---------- */
  var W = M.klika = { STEP: 50, WIN: 350, BAND: 0.16, GRACE: 1500, SEG: 3000,
    gen: function (r) { var v = [], x = rnd(r, 0.6, 0.9); v.push(x); while (v.length < 5) { var y; do { y = rnd(r, 0.45, 1.4); } while (Math.abs(y - v[v.length - 1]) < 0.3); v.push(y); } return { v: v }; },
    target: function (q, t) { return q.v[clamp(Math.floor((t - W.GRACE) / W.SEG), 0, q.v.length - 1)]; },
    init: function () { return { t: 0, ev: [], in: 0, dev: 0, n: 0, sp: 0 }; },
    /* otočení o d otáček (po směru hodin kladné) v čase t */
    turn: function (s, t, d) { s.ev.push([t, clamp(d, -0.3, 0.3)]); },
    speed: function (s, t) { var a = 0; for (var i = s.ev.length - 1; i >= 0; i--) { var e = s.ev[i]; if (e[0] > t) continue; if (e[0] <= t - W.WIN) break; a += e[1]; } return Math.max(0, a) / (W.WIN / 1000); },
    run: function (q, s, to) {
      while (s.t + W.STEP <= to) {
        s.t += W.STEP; s.sp = W.speed(s, s.t);
        if (s.t > W.GRACE) { var d = Math.abs(s.sp - W.target(q, s.t)); if (d <= W.BAND) s.in += W.STEP; s.dev += Math.min(2, d); s.n++; }
      }
      if (s.ev.length > 600) s.ev = s.ev.slice(-200);
      return s;
    },
    res: function (s) { return { x: s.in, y: s.n ? Math.round(1000 * s.dev / s.n) : 2000 }; }
  };
  C.def('klika', { name: 'Kolovrátek', cat: 'motor', D: 15000, low: false, rule: 'Toč prstem tak rychle, ať je ručička v zeleném.', how: 'Počítá se čas v zeleném. Správná rychlost se mění.',
    gen: W.gen, show: function (r) { return sec(r.x, 1) + ' s'; }, note: function () { return 've správném tempu'; } });
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — modely třetí sady (verze 3): sedm soubojů. Čisté funkce bez DOM, stejné zásady jako 12_models.js. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, M = Z.model, int = C.int, pick = C.pick, shuffle = C.shuffle, dec = C.dec, sec = C.sec, plural = C.plural;
  function showRace(r) { return r.n >= r.m ? sec(r.x, 2) + ' s' : r.n + ' z ' + r.m; }
  function noteRace(r) { return r.n < r.m ? 'nestihnuto' : (r.e ? r.e + ' ' + plural(r.e, 'chyba', 'chyby', 'chyb') : 'bez chyby'); }
  function f3(x) { return Math.round(x * 1000) / 1000; }
  C.newSet();

  /* ---------- Na koš: koš jezdí, míč letí rovně nahoru ---------- */
  var B = M.kos = { FLY: 520, LOAD: 260, HIT: 8.5, CLEAN: 3, AMP: 33,
    gen: function (r) { return { p: f3(r() * 6.283), d: r() < 0.5 ? -1 : 1, k: f3(0.95 + r() * 0.1), x: [0, 1, 2, 3, 4, 5, 6, 7].map(function () { return int(r, 36, 64); }) }; },
    hoop: function (q, t) { var s = t / 1000; return 50 + B.AMP * Math.sin(q.p + q.d * q.k * (2.5 * s + 0.055 * s * s)); },
    init: function () { return { n: 0, hit: 0, clean: 0, off: 0, last: -1e6 }; },
    x: function (q, s) { return q.x[s.n % q.x.length]; },
    can: function (s, t) { return t >= s.last + B.FLY + B.LOAD; },
    shoot: function (q, s, t) {
      if (!B.can(s, t) || t < 200) return null; var x = B.x(q, s), d = B.hoop(q, t + B.FLY) - x, a = Math.abs(d), k = a <= B.CLEAN ? 'clean' : (a <= B.HIT ? 'hit' : 'miss');
      s.n++; s.last = t; s.off += Math.round(Math.min(30, a) * 10); if (k !== 'miss') s.hit++; if (k === 'clean') s.clean++;
      return { k: k, x: x, d: d, t: t };
    },
    res: function (s) { return { x: s.hit * 2 + s.clean, y: s.n ? Math.round(s.off / s.n) : 999, n: s.hit, m: s.n, e: s.clean }; }
  };
  C.def('kos', { name: 'Na koš', cat: 'reflex', D: 16000, low: false, rule: 'Ťukni a vystřel, ať se míč potká s košem.', how: 'Koš jsou dva body, čistý zásah doprostřed tři.',
    gen: B.gen, show: function (r) { return r.x + ' ' + plural(r.x, 'bod', 'body', 'bodů'); }, note: function (r) { return r.n + ' z ' + r.m + ' střel' + (r.e ? ', ' + r.e + '× čistě' : ''); } });

  /* ---------- Kolečko od ruky: odchylka od nejbližší kružnice ---------- */
  var O = M.kruh = { N: 3, MISS: 500, MINR: 13,
    gen: function (r) { return { x: int(r, 46, 54), y: int(r, 52, 60) }; },
    /* p = [[x,y]…] v jednotkách desky → { err, c, r } (err v promile poloměru), nebo { why } */
    rate: function (p) {
      var i, a = [p[0]], L = 0; if (!p.length) return { why: 'short' };
      for (i = 1; i < p.length; i++) { var l = a[a.length - 1], d = Math.hypot(p[i][0] - l[0], p[i][1] - l[1]); if (d >= 1) { a.push(p[i]); L += d; } }
      if (a.length < 12 || L < 60) return { why: 'short' };
      /* stejně husté body podél čáry, ať nerozhoduje rychlost prstu */
      function even(q, n) {
        var s = [0], k; for (k = 1; k < q.length; k++) s.push(s[k - 1] + Math.hypot(q[k][0] - q[k - 1][0], q[k][1] - q[k - 1][1]));
        var o = [], j = 0; for (k = 0; k < n; k++) { var g = s[s.length - 1] * k / (n - 1); while (j < s.length - 2 && s[j + 1] < g) j++; var u = (g - s[j]) / Math.max(1e-9, s[j + 1] - s[j]); o.push([q[j][0] + (q[j + 1][0] - q[j][0]) * u, q[j][1] + (q[j + 1][1] - q[j][1]) * u]); } return o;
      }
      function fit(q) {
        var n = q.length, mx = 0, my = 0; q.forEach(function (z) { mx += z[0] / n; my += z[1] / n; });
        var uu = 0, uv = 0, vv = 0, a1 = 0, b1 = 0; q.forEach(function (z) { var u = z[0] - mx, v = z[1] - my, w = u * u + v * v; uu += u * u; uv += u * v; vv += v * v; a1 += u * w / 2; b1 += v * w / 2; });
        var D = uu * vv - uv * uv; if (Math.abs(D) < 1e-6) return null; var cx = (a1 * vv - b1 * uv) / D, cy = (b1 * uu - a1 * uv) / D;
        return { c: [cx + mx, cy + my], r: Math.sqrt(cx * cx + cy * cy + (uu + vv) / n) };
      }
      var e = even(a, 96), F = fit(e); if (!F) return { why: 'short' };
      /* co je přes celou otáčku, se nepočítá */
      var sw = 0, prev = null, cut = e.length; for (i = 0; i < e.length; i++) { var g = Math.atan2(e[i][1] - F.c[1], e[i][0] - F.c[0]); if (prev !== null) { var dg = g - prev; if (dg > Math.PI) dg -= 2 * Math.PI; if (dg < -Math.PI) dg += 2 * Math.PI; sw += dg; if (Math.abs(sw) > 6.4 && cut === e.length) cut = i; } prev = g; }
      if (Math.abs(sw) < 5.2) return { why: 'open' }; if (F.r < O.MINR) return { why: 'small' }; if (Math.abs(sw) > 9.5) return { why: 'twice' };
      e = even(e.slice(0, cut), 96); F = fit(e); var q2 = 0; e.forEach(function (z) { var d = Math.hypot(z[0] - F.c[0], z[1] - F.c[1]) - F.r; q2 += d * d; });
      var gap = Math.hypot(e[0][0] - e[95][0], e[0][1] - e[95][1]) / F.r;
      return { err: Math.min(O.MISS - 1, Math.round(1000 * Math.sqrt(q2 / 96) / F.r + 1000 * Math.max(0, gap - 0.15) * 0.12)), c: F.c, r: F.r };
    },
    res: function (a) { var x = 0; for (var i = 0; i < O.N; i++) x += i < a.length ? a[i] : O.MISS; return { x: x, y: 0, n: a.length, m: O.N }; }
  };
  C.def('kruh', { name: 'Kolečko od ruky', cat: 'motor', D: 17000, low: true, rule: 'Nakresli jedním tahem co nejkulatější kolečko.', how: 'Tři kolečka, rozhoduje součet odchylek. Na velikosti nezáleží, malinká ale neplatí.',
    gen: O.gen, show: function (r) { return dec(r.x / 10, 1) + ' %'; }, note: function (r) { return r.n < r.m ? r.n + ' z ' + r.m + ' koleček' : 'křivost celkem'; } });

  /* ---------- Okna v noci ---------- */
  var N = M.okna = { COLS: 4, ROWS: 5, LV: [4, 5, 6], SHOW: [1500, 1800, 2100], PEN: 1500,
    gen: function (r) { return { q: N.LV.map(function (n) { var a = []; for (var i = 0; i < 20; i++) a.push(i); return shuffle(a, r).slice(0, n).sort(function (x, y) { return x - y; }); }) }; } };
  C.def('okna', { name: 'Okna v noci', cat: 'pamet', D: 20000, low: true, rule: 'Zapamatuj si, kde se svítí. Pak ta okna rozsviť.', how: 'Tři domy, rozhoduje čas. Špatné okno přidá 1,5 vteřiny.',
    gen: N.gen, show: showRace, note: noteRace });

  /* ---------- Přesmyčka: každé slovo má ve slovníku jediné řešení (hlídá tduel_unit.js) ---------- */
  var S = M.slovo = { PEN: 1500, W: {"4":[["koza","zvíře"],["žába","zvíře"],["ovce","zvíře"],["tygr","zvíře"],["bobr","zvíře"],["slon","zvíře"],["dort","jídlo"],["rýže","jídlo"],["okno","v domě"],["stůl","v domě"],["klíč","v domě"],["mrak","v přírodě"],["řeka","v přírodě"],["kufr","na cestách"],["mapa","na cestách"],["šála","na sebe"],["boty","na sebe"]],"5":[["krtek","zvíře"],["ježek","zvíře"],["opice","zvíře"],["hroch","zvíře"],["želva","zvíře"],["panda","zvíře"],["zajíc","zvíře"],["motýl","zvíře"],["losos","zvíře"],["chléb","jídlo"],["pizza","jídlo"],["guláš","jídlo"],["vejce","jídlo"],["koláč","jídlo"],["toust","jídlo"],["banán","ovoce a zelenina"],["rajče","ovoce a zelenina"],["celer","ovoce a zelenina"],["hrách","ovoce a zelenina"],["skříň","v domě"],["talíř","v domě"],["strom","v přírodě"],["potok","v přírodě"],["měsíc","v přírodě"],["houba","v přírodě"],["tráva","v přírodě"],["sukně","na sebe"]],"6":[["pavouk","zvíře"],["medvěd","zvíře"],["křeček","zvíře"],["králík","zvíře"],["sýkora","zvíře"],["jogurt","jídlo"],["rohlík","jídlo"],["omáčka","jídlo"],["houska","jídlo"],["jablko","ovoce a zelenina"],["hruška","ovoce a zelenina"],["třešeň","ovoce a zelenina"],["jahoda","ovoce a zelenina"],["okurka","ovoce a zelenina"],["cibule","ovoce a zelenina"],["citron","ovoce a zelenina"],["česnek","ovoce a zelenina"],["postel","v domě"],["schody","v domě"],["peřina","v domě"],["pračka","v domě"],["hodiny","v domě"],["kbelík","v domě"],["jezero","v přírodě"],["bouřka","v přírodě"],["hvězda","v přírodě"],["slunce","v přírodě"],["přívěs","na cestách"],["čepice","na sebe"],["košile","na sebe"]]},
    gen: function (r) { return { q: [4, 5, 6].map(function (n) { var w = pick(r, S.W[n]), a = w[0].toUpperCase().split(''), o = a.map(function (x, i) { return i; }), k = 0; do { shuffle(o, r); k++; } while (k < 40 && o.filter(function (x, i) { return a[x] === a[i]; }).length > 1); return { w: w[0].toUpperCase(), k: w[1], o: o }; }) }; } };
  C.def('slovo', { name: 'Přesmyčka', cat: 'slova', D: 20000, low: true, rule: 'Ťukej na písmena, ať složíš slovo.', how: 'Tři slova, rozhoduje čas. Špatné písmeno přidá 1,5 vteřiny.',
    PEN: S.PEN, gen: S.gen, show: showRace, note: noteRace });

  /* ---------- Drobné: zaplať přesně ---------- */
  var D = M.drobne = { PEN: 1500, COINS: [1, 2, 5, 10, 20, 50],
    ways: function (c, v) { var n = 0, best = 9; for (var m = 1; m < 1 << c.length; m++) { var s = 0, k = 0; for (var i = 0; i < c.length; i++) if (m >> i & 1) { s += c[i]; k++; } if (s === v) { n++; best = Math.min(best, k); } } return { n: n, k: best }; },
    gen: function (r) {
      return { q: [2, 3, 3, 4].map(function (k) {
        for (;;) {
          var c = []; while (c.length < 8) { var v = pick(r, D.COINS); if (c.filter(function (x) { return x === v; }).length < 2) c.push(v); }
          var s = 0; for (var i = 0; i < k; i++) s += c[i]; if (s < 8 || D.ways(c, s).k !== k) continue; return { c: shuffle(c, r), v: s };
        }
      }) };
    } };
  C.def('drobne', { name: 'Drobné', cat: 'hlava', D: 20000, low: true, rule: 'Zaplať přesnou částku mincemi, které máš.', how: 'Čtyři nákupy, rozhoduje čas. Přeplatek přidá 1,5 vteřiny. Mince jde vzít zpátky.',
    PEN: D.PEN, gen: D.gen, show: showRace, note: noteRace });

  /* ---------- Kolik je hodin: slovy → ručičky ---------- */
  var H = M.hodiny = { PEN: 2500,
    NA: ['', 'jednu', 'dvě', 'tři', 'čtyři', 'pět', 'šest', 'sedm', 'osm', 'devět', 'deset', 'jedenáct', 'dvanáct'],
    PUL: ['', 'jedné', 'druhé', 'třetí', 'čtvrté', 'páté', 'šesté', 'sedmé', 'osmé', 'deváté', 'desáté', 'jedenácté', 'dvanácté'],
    TY: [['čtvrt na ', 'NA', 15, 45], ['půl ', 'PUL', 30, 0], ['tři čtvrtě na ', 'NA', 45, 15], ['za pět minut půl ', 'PUL', 25, 35], ['za deset minut ', 'JE', 50, 10]],
    gen: function (r) {
      var hs = shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], r);
      return { q: shuffle([0, 1, 2, 3, 4], r).map(function (ty, i) {
        var T = H.TY[ty], h = hs[i], b = (h - 1) * 60, m = function (x) { return (x + 720) % 720; }, v = m(b + T[2]);
        var o = shuffle([v, m(v + 60), m(b + T[3]), m(b + 60 + T[3])], r);
        return { t: T[0] + (T[1] === 'JE' ? (h === 1 ? 'jedna' : H.NA[h]) : H[T[1]][h]), v: v, o: o };
      }) };
    } };
  C.def('hodiny', { name: 'Kolik je hodin', cat: 'hlava', D: 20000, low: true, rule: 'Ťukni na hodiny, které ukazují napsaný čas.', how: 'Pět časů, rozhoduje čas. Chyba přidá 2,5 vteřiny.',
    PEN: H.PEN, gen: H.gen, show: showRace, note: noteRace });

  /* ---------- Otočený tvar: jeden je jen otočený, ostatní zrcadlové nebo jiné ---------- */
  var T = M.tvar = { PEN: 2500,
    norm: function (c) { var x = Math.min.apply(null, c.map(function (p) { return p[0]; })), y = Math.min.apply(null, c.map(function (p) { return p[1]; })); return c.map(function (p) { return [p[0] - x, p[1] - y]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }); },
    rot: function (c, k) { for (; k > 0; k--) c = c.map(function (p) { return [-p[1], p[0]]; }); return T.norm(c); },
    mir: function (c) { return T.norm(c.map(function (p) { return [-p[0], p[1]]; })); },
    key: function (c) { return [0, 1, 2, 3].map(function (k) { return T.rot(c, k).join(' '); }).sort()[0]; },
    grow: function (r, n) { var c = [[0, 0]]; while (c.length < n) { var p = pick(r, c), d = pick(r, [[1, 0], [-1, 0], [0, 1], [0, -1]]), z = [p[0] + d[0], p[1] + d[1]]; if (!c.some(function (q) { return q[0] === z[0] && q[1] === z[1]; })) c.push(z); } return T.norm(c); },
    ok: function (c) { return Math.max.apply(null, c.map(function (p) { return Math.max(p[0], p[1]); })) <= 3 && T.key(c) !== T.key(T.mir(c)) && T.rot(c, 2).join(' ') !== T.norm(c).join(' '); },
    gen: function (r) {
      return { q: [5, 5, 6, 6].map(function (n) {
        var a, b, i; do { a = T.grow(r, n); } while (!T.ok(a));
        /* podobný tvar: jedna kostička jinde */
        for (;;) { b = a.slice(); b.splice(int(r, 0, n - 1), 1); var p = pick(r, b), d = pick(r, [[1, 0], [-1, 0], [0, 1], [0, -1]]); b.push([p[0] + d[0], p[1] + d[1]]); b = T.norm(b);
          var seen = {}, st = [b[0]], cnt = 0; while (st.length) { var z = st.pop(), k = z.join(); if (seen[k] || !b.some(function (q) { return q[0] === z[0] && q[1] === z[1]; })) continue; seen[k] = 1; cnt++; st.push([z[0] + 1, z[1]], [z[0] - 1, z[1]], [z[0], z[1] + 1], [z[0], z[1] - 1]); }
          if (cnt === n && T.ok(b) && T.key(b) !== T.key(a) && T.key(b) !== T.key(T.mir(a))) break; }
        var ks = shuffle([0, 1, 2, 3], r), all = [{ c: T.rot(a, int(r, 1, 3)), y: 1 }, { c: T.rot(T.mir(a), ks[0]) }, { c: T.rot(T.mir(a), ks[1]) }, { c: T.rot(b, int(r, 0, 3)) }];
        shuffle(all, r); for (i = 0; i < 4; i++) if (all[i].y) break;
        return { a: a, o: all.map(function (x) { return x.c; }), i: i };
      }) };
    } };
  C.def('tvar', { name: 'Otočený tvar', cat: 'prostor', D: 20000, low: true, rule: 'Najdi stejný tvar, jen otočený.', how: 'Čtyři tvary, rozhoduje čas. Zrcadlový neplatí, chyba přidá 2,5 vteřiny.',
    PEN: T.PEN, gen: T.gen, show: showRace, note: noteRace });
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
  A.E = E;
  A.emblemIn = function (id) { return E[id] ? E[id]() : ''; };
  A.emblem = function (id) { return svg('0 0 120 120', A.emblemIn(id)); };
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

/* Souboje — kresby na úvodní kartu nových soubojů (stejné předměty jako ve hře; "mv" jede s prstem, "gr" roste). */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var A = Z.art, K = A.K, E = A.E;
  function R(x, y, w, h, rx, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function C(x, y, q, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function P(d, f, more) { return '<path d="' + d + '" fill="' + (f || 'none') + '" ' + (more || '') + '/>'; }
  function S(c, w) { return 'stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  E.vaha = function () { return P('M60 66L76 98H44z', K.brown) + R(10, 98, 100, 8, 4, K.ink) + '<g transform="rotate(-7 60 62)">' + R(8, 57, 104, 10, 5, '#C9995F') + R(44, 57, 32, 10, 0, K.green) + '<g class="mv">' + C(30, 47, 10, K.rose) + '</g></g>' + C(60, 62, 4, K.gold); };
  E.balonek = function () { return R(50, 100, 20, 12, 3, K.gold) + '<g class="gr" style="transform-origin:60px 100px">' + P('M60 100C50 96 24 78 24 50C24 26 40 10 60 10S96 26 96 50C96 78 70 96 60 100Z', K.rose) + P('M36 46q0-18 16-26', null, S('#F7E4E9', 6)) + '</g>'; };
  E.kostky = function () { return R(20, 100, 80, 10, 4, K.brown) + R(32, 84, 56, 15, 3, K.rose) + R(36, 68, 50, 15, 3, '#E7C9A0') + R(42, 52, 44, 15, 3, K.rose) + R(20, 22, 44, 15, 3, '#E7C9A0') + P('M72 30h22M87 23l8 7-8 7', null, S(K.mut, 5)); };
  E.puleni = function () { return P('M60 16C88 14 108 40 102 64S76 108 52 102S12 82 16 58S36 18 60 16Z', '#A9743F') + P('M60 12C88 10 108 36 102 60S76 104 52 98S12 78 16 54S36 14 60 12Z', '#E7C08A') + C(44, 40, 4, '#A9743F') + C(76, 46, 4, '#A9743F') + C(60, 76, 4, '#A9743F') + P('M34 100L86 14', null, S(K.ink, 4) + ' stroke-dasharray="8 7"'); };
  E.uzel = function () { return P('M22 30L98 90M98 30L22 90', null, S('#C0392B', 5)) + P('M22 30H98M22 90H98', null, S(K.green, 5)) + [[22, 90], [98, 30], [98, 90]].map(function (p) { return C(p[0], p[1], 11, K.ink) + C(p[0], p[1], 7, K.rose); }).join('') + '<g class="mv">' + C(22, 30, 11, K.ink) + C(22, 30, 7, K.blue) + '</g>'; };
  E.klepani = function () { return R(24, 8, 72, 104, 8, K.brown) + R(34, 18, 52, 30, 4, K.brownD) + C(60, 56, 6, K.goldD) + P('M46 60q0 28 14 28t14-28', null, S(K.gold, 6)) + C(60, 88, 6, K.goldL); };
  E.naprstky = function () { function th(x, y) { return '<g transform="translate(' + x + ' ' + y + ')">' + P('M-16 0L-12-38Q-11-48 0-48T12-38L16 0Z', '#B9AFB3') + R(-18, -8, 36, 10, 5, '#8F868B') + R(-13, -26, 26, 6, 0, K.rose) + '</g>'; } return R(4, 92, 112, 12, 4, K.brown) + th(22, 94) + th(98, 94) + th(60, 74) + C(60, 86, 8, K.gold); };
  E.paklic = function () { var g = R(8, 36, 104, 64, 10, K.gold), i; for (i = 0; i < 4; i++) { var x = 26 + i * 23; g += R(x - 8, 42, 16, 52, 3, K.ink) + R(x - 5, i < 2 ? 46 : 62, 10, 28, 3, i < 2 ? K.goldL : '#C9C1C4'); } return g + P('M72 94v8q0 8 8 8h30', null, S('#8F868B', 6)) + P('M94 26V8M86 16l8-9 8 9', null, S(K.ink, 5)); };
  E.trideni = function () { return R(2, 66, 34, 40, 6, K.brown) + R(84, 66, 34, 40, 6, K.brown) + C(19, 66, 12, K.rose) + C(101, 66, 12, K.blue) + '<g class="mv">' + C(60, 40, 22, K.rose) + C(54, 34, 3, K.ink) + C(66, 34, 3, K.ink) + C(54, 46, 3, K.ink) + C(66, 46, 3, K.ink) + '</g>' + P('M36 92H20M26 86l-7 6 7 6', null, S(K.mut, 4)); };
  E.zmena = function () { var g = ''; [[30, 30], [66, 30], [30, 66], [66, 66]].forEach(function (p, i) { g += R(p[0] - 15, p[1] - 15, 32, 32, 7, '#fff', 'stroke="#D9C6C0" stroke-width="2"') + (i === 3 ? C(p[0] + 1, p[1] + 1, 10, K.gold) : (i === 1 ? R(p[0] - 8, p[1] - 8, 18, 18, 3, K.blue) : C(p[0] + 1, p[1] + 1, 10, i ? K.green : K.rose))); }); return g + P('M92 92q16-6 12-24', null, S(K.ink, 4)); };
  E.soupacka = function () { var g = R(12, 12, 96, 96, 10, K.brownD), n = 0, i; var P2 = ['M-3-5l5-4v18', 'M-6-4q0-6 6-6t6 6q0 4-12 13h13', 'M-6-9h11l-7 8q9-1 8 6t-12 4']; for (i = 0; i < 9; i++) { if (i === 5) continue; var x = 16 + (i % 3) * 30, y = 16 + Math.floor(i / 3) * 30; g += R(x, y, 28, 28, 5, '#F3E6DA'); } g += [0, 1, 2].map(function (k) { return '<path d="' + P2[k] + '" transform="translate(' + (30 + k * 30) + ' 30)" fill="none" ' + S(K.ink, 3.4) + '/>'; }).join(''); return g; };
  E.odraz = function () { return R(14, 4, 92, 112, 10, K.gold) + R(18, 8, 84, 104, 7, '#3F5F48') + C(78, 30, 9, '#141C16') + R(42, 56, 52, 8, 4, K.brown) + P('M50 98L22 62L70 36', null, S('#FBF5F0', 3) + ' stroke-dasharray="1 8"') + C(50, 98, 8, K.rose); };
  E.mouchy = function () { function fl(x, y, bee) { return '<g transform="translate(' + x + ' ' + y + ') scale(1.7)"><ellipse cx="-6" cy="-2" rx="5.500" ry="3.200" transform="rotate(25 -6 -2)" fill="#fff" stroke="#9C8287"/><ellipse cx="6" cy="-2" rx="5.500" ry="3.200" transform="rotate(-25 6 -2)" fill="#fff" stroke="#9C8287"/><ellipse rx="' + (bee ? 5.2 : 3.8) + '" ry="6" fill="' + (bee ? K.gold : K.ink) + '"/>' + (bee ? P('M-5-1.500H5M-5 2.500H5', null, S(K.ink, 2)) : '') + C(0, -6, 2.8, K.ink) + '</g>'; } return fl(36, 40) + fl(86, 74) + fl(34, 90, 1); };
  E.klika = function () { return C(60, 64, 46, K.brownD) + C(60, 64, 40, K.gold) + C(60, 64, 30, K.goldL) + R(56, 30, 8, 36, 4, '#6D5024') + C(60, 64, 7, '#6D5024') + '<g class="mv">' + C(60, 30, 11, K.rose) + '</g>' + P('M84 22q20 14 22 36M112 50l-6 11-9-8', null, S(K.ink, 4)); };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — ukázka gesta na úvodní kartě: zmenšený skutečný předmět a kreslený prst, který dokola ukazuje, co dělat.
   Z.gest[id] v souřadnicích plochy 160×120 (kresba 120×120 leží uprostřed): tap = [[x,y,kdy 0..1]], hold = [x,y], drag = cesta.
   Hýbe se jen transformací a průhledností. Prvek se třídou "mv" v obrázku jede s prstem, "gr" při držení roste. */
(function (G0) {
  'use strict';
  var Z = G0.TukDUEL = G0.TukDUEL || {};
  var A = Z.art;
  var G = Z.gest = {
    lampa: { tap: [[80, 70, 0.6]], ms: 2200 }, rucicka: { tap: [[96, 76, 0.55]], ms: 1800 }, stopky: { tap: [[92, 72, 0.7]], ms: 2400 },
    kolik: { tap: [[104, 80, 0.6]], ms: 2200 }, jiny: { tap: [[100, 80, 0.6]], ms: 2000 }, ozvena: { tap: [[62, 42, 0.2], [101, 42, 0.5], [101, 81, 0.8]], ms: 2600 },
    poradi: { tap: [[46, 70, 0.2], [80, 56, 0.5], [114, 42, 0.8]], ms: 2600 }, barvy: { tap: [[80, 78, 0.6]], ms: 2000 }, lano: { tap: [[106, 74, 0.15], [106, 74, 0.45], [106, 74, 0.75]], ms: 2100 },
    pocty: { tap: [[104, 74, 0.6]], ms: 2200 }, odoka: { drag: [[52, 88], [104, 88]], ms: 2400 }, cesta: { drag: [[50, 86], [52, 78], [80, 74], [96, 62], [104, 34]], ms: 2600 },
    kastany: { drag: [[50, 82], [112, 82]], ms: 2000 }, ponozky: { tap: [[105, 72, 0.6]], ms: 2200 }, nalevani: { hold: [108, 70], ms: 2600 }
  };
  /* prst: špička ukazuje do bodu (0,0) */
  function finger() {
    return '<svg viewBox="0 0 160 120" aria-hidden="true"><path transform="scale(.7)" d="M-5 1C-6-6 6-6 6 1L8 22Q9 26 12 24Q17 21 19 26Q25 23 27 29Q33 28 34 35L32 48Q30 57 22 62L4 62Q-2 56-8 44L-13 33Q-14 26-7 29L-4 34Z" fill="#E9B997" stroke="#8A5A3C" stroke-width="1.8" stroke-linejoin="round"/><path transform="scale(.7)" d="M-3 0C-3-3 3-3 3 0L3.400 5Q0 7-3.400 5Z" fill="#F7D9C4"/></svg>';
  }
  function pos(x, y) { return 'translate(' + (x / 1.6).toFixed(2) + '%,' + (y / 1.2).toFixed(2) + '%)'; }
  /* kreslený prst je o něco menší než jednotka plochy, ať nezakrývá předmět a nevyčuhuje z karty */
  Z.demo = function (id, el, anim) {
    var d = el('div', { class: 'du-demo', 'data-demo': id, 'aria-hidden': 'true' }), g = G[id] || { tap: [[80, 60, 0.5]], ms: 2000 };
    d.innerHTML = '<svg viewBox="0 0 160 120"><g transform="translate(20 0)">' + A.emblemIn(id) + '</g></svg>';
    var fg = el('div', 'fg'); fg.innerHTML = finger();
    var mv = d.querySelector('.mv'), gr = d.querySelector('.gr');
    function ring(x, y, at, ms) {
      var r = el('div', 'rp'); r.innerHTML = '<svg viewBox="0 0 160 120"><circle cx="' + x + '" cy="' + y + '" r="13" fill="none" stroke="#2B1E22" stroke-width="3"/></svg>'; d.appendChild(r); r.style.transformOrigin = (x / 1.6) + '% ' + (y / 1.2) + '%';
      var a = Math.max(0.01, at - 0.01), z = Math.min(0.99, at + 0.18);
      anim(r, [{ opacity: 0, transform: 'scale(.4)', offset: 0 }, { opacity: 0, transform: 'scale(.4)', offset: a }, { opacity: 0.8, transform: 'scale(.6)', offset: at }, { opacity: 0, transform: 'scale(1.6)', offset: z }, { opacity: 0, transform: 'scale(1.6)', offset: 1 }], { duration: ms, iterations: Infinity });
    }
    var k = [], start;
    if (g.tap) {
      start = [g.tap[0][0], g.tap[0][1]];
      k.push({ offset: 0, transform: pos(start[0] + 10, start[1] + 14) });
      g.tap.forEach(function (t) { k.push({ offset: t[2] - 0.12, transform: pos(t[0] + 6, t[1] + 10) }, { offset: t[2], transform: pos(t[0], t[1]) }, { offset: t[2] + 0.07, transform: pos(t[0] + 6, t[1] + 10) }); ring(t[0], t[1], t[2], g.ms); });
      k.push({ offset: 1, transform: pos(start[0] + 10, start[1] + 14) });
    } else if (g.hold) {
      start = g.hold;
      k = [{ offset: 0, transform: pos(start[0] + 8, start[1] + 12) }, { offset: 0.18, transform: pos(start[0], start[1]) }, { offset: 0.72, transform: pos(start[0], start[1]) }, { offset: 0.84, transform: pos(start[0] + 8, start[1] + 12) }, { offset: 1, transform: pos(start[0] + 8, start[1] + 12) }];
      ring(start[0], start[1], 0.2, g.ms);
      if (gr) anim(gr, [{ offset: 0, transform: 'scale(.55)' }, { offset: 0.18, transform: 'scale(.55)' }, { offset: 0.72, transform: 'scale(1)' }, { offset: 1, transform: 'scale(1)' }], { duration: g.ms, iterations: Infinity });
    } else {
      var p = g.drag, n = p.length - 1; start = p[0];
      var ks = [{ offset: 0, transform: pos(p[0][0] + 6, p[0][1] + 10) }], mk = [{ offset: 0, transform: 'translate(0px,0px)' }, { offset: 0.14, transform: 'translate(0px,0px)' }];
      p.forEach(function (q, i) { var o = 0.14 + 0.66 * i / n; ks.push({ offset: o, transform: pos(q[0], q[1]) }); if (i) mk.push({ offset: o, transform: 'translate(' + (q[0] - p[0][0]) + 'px,' + (q[1] - p[0][1]) + 'px)' }); });
      ks.push({ offset: 0.9, transform: pos(p[n][0] + 6, p[n][1] + 10) }, { offset: 1, transform: pos(p[n][0] + 6, p[n][1] + 10) });
      mk.push({ offset: 1, transform: 'translate(' + (p[n][0] - p[0][0]) + 'px,' + (p[n][1] - p[0][1]) + 'px)' }); k = ks;
      if (mv) anim(mv, mk, { duration: g.ms, iterations: Infinity });
    }
    fg.style.transform = pos(start[0], start[1]); d.appendChild(fg);
    anim(fg, k, { duration: g.ms, iterations: Infinity });
    return d;
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — gesta pro ukázku nových soubojů (viz 27_demo.js) */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var g = Z.gest;
  g.vaha = { drag: [[60, 80], [100, 80]], ms: 2200 }; g.balonek = { hold: [86, 66], ms: 2600 }; g.kostky = { tap: [[94, 74, 0.6]], ms: 1700 };
  g.puleni = { drag: [[58, 92], [104, 18]], ms: 2200 }; g.uzel = { drag: [[42, 30], [44, 66]], ms: 2400 };
  g.klepani = { tap: [[80, 74, 0.2], [80, 74, 0.38], [80, 74, 0.72]], ms: 2200 }; g.naprstky = { tap: [[80, 70, 0.65]], ms: 2400 };
  g.paklic = { drag: [[112, 84], [112, 50]], ms: 2400 }; g.trideni = { drag: [[80, 40], [38, 56]], ms: 2000 }; g.zmena = { tap: [[88, 66, 0.65]], ms: 2400 };
  g.soupacka = { tap: [[104, 60, 0.6]], ms: 2000 }; g.odraz = { drag: [[72, 80], [50, 66]], ms: 2400 }; g.mouchy = { tap: [[56, 40, 0.3], [106, 74, 0.75]], ms: 2200 };
  g.klika = { drag: [[80, 30], [104, 40], [114, 64], [104, 88], [80, 98]], ms: 2400 };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — kresby a gesta na úvodní kartu třetí sady */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var A = Z.art, K = A.K, E = A.E, g = Z.gest;
  function R(x, y, w, h, rx, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '" ' + (more || '') + '/>'; }
  function P(d, f, more) { return '<path d="' + d + '" fill="' + (f || 'none') + '" ' + (more || '') + '/>'; }
  function S(c, w) { return 'stroke="' + c + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"'; }
  function X(x, y, z, t, f) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-size="' + z + '" font-weight="700" fill="' + (f || K.ink) + '">' + t + '</text>'; }
  E.kos = function () { return R(28, 6, 64, 42, 5, '#fff', S(K.ink, 3)) + R(46, 24, 28, 18, 0, 'none', S(K.rose, 3)) + P('M42 48L48 72M54 48L56 74M66 48L64 74M78 48L72 72M44 56H76M46 65H74', null, S('#B9AFB3', 2.5)) + R(38, 45, 44, 6, 3, '#C0392B') + '<g transform="translate(60 98)">' + (Z.ball ? Z.ball(15) : '') + '</g>'; };
  E.kruh = function () { return R(8, 8, 104, 104, 8, '#FFFDF8', 'stroke="#D9C6C0" stroke-width="2"') + '<circle cx="60" cy="60" r="36" fill="none" ' + S(K.green, 3) + ' stroke-dasharray="7 7"/>' + P('M60 23C84 22 98 42 96 61S78 98 59 96S22 80 24 58S42 25 62 24', null, S(K.rose, 6)); };
  E.okna = function () { var o = P('M10 34L24 12H96L110 34Z', K.roseD) + R(16, 32, 88, 80, 4, '#3A2A4A'), i; for (i = 0; i < 9; i++) o += R(24 + (i % 3) * 26, 38 + Math.floor(i / 3) * 24, 20, 19, 3, [1, 3, 8].indexOf(i) >= 0 ? '#FFD667' : '#55446A'); return o; };
  E.slovo = function () { return [['S', 12, 14], ['L', 46, 8], ['O', 80, 14]].map(function (z) { return R(z[1], z[2], 30, 34, 7, '#fff', 'stroke="#D9C6C0" stroke-width="2"') + X(z[1] + 15, z[2] + 25, 24, z[0]); }).join('') + R(6, 78, 24, 28, 5, K.greenL) + X(18, 99, 20, 'O', K.greenD) + R(34, 78, 24, 28, 5, K.greenL) + X(46, 99, 20, 'S', K.greenD) + P('M66 104H86M92 104H112', null, S(K.mut, 5)) + P('M60 54v14M54 62l6 7 6-7', null, S(K.mut, 4)); };
  E.drobne = function () { function c(x, y, q, a, b, t) { return '<circle cx="' + x + '" cy="' + y + '" r="' + q + '" fill="' + b + '"/><circle cx="' + x + '" cy="' + y + '" r="' + (q - 4) + '" fill="' + a + '"/>' + X(x, y + 8, 23, t); } return c(38, 38, 28, '#E8C35A', '#A9821F', '20') + c(86, 50, 24, '#C98A5A', '#8A5A3C', '10') + c(52, 88, 23, '#C9C1C4', '#8F868B', '5'); };
  E.hodiny = function () { return '<g transform="translate(6 6) scale(1.080)"><circle cx="50" cy="50" r="47" fill="#8A5A3C"/><circle cx="50" cy="50" r="42" fill="#FFFDF8"/>' + [0, 1, 2, 3].map(function (i) { return '<path d="M50 11V19" transform="rotate(' + i * 90 + ' 50 50)" ' + S(K.ink, 4) + '/>'; }).join('') + '<path d="M50 52V29" transform="rotate(142.500 50 50)" ' + S(K.ink, 6.5) + '/><path d="M50 54V17" transform="rotate(270 50 50)" ' + S(K.rose, 4) + '/><circle cx="50" cy="50" r="4.500" fill="#2B1E22"/></g>'; };
  E.tvar = function () { function b(x, y, f) { return R(x, y, 18, 18, 4, f, 'stroke="#2B1E22" stroke-width="2"'); } return [[8, 12], [8, 31], [8, 50], [27, 50]].map(function (p) { return b(p[0], p[1], K.gold); }).join('') + [[56, 88], [75, 88], [94, 88], [56, 69]].map(function (p) { return b(p[0], p[1] - 0, K.rose); }).join('') + P('M58 22q34-4 40 30M88 44l10 9 8-11', null, S(K.ink, 4)); };
  g.kos = { tap: [[96, 84, 0.55]], ms: 2000 }; g.kruh = { drag: [[80, 24], [108, 34], [116, 60], [106, 86], [80, 96], [54, 86], [44, 60], [54, 34], [80, 24]], ms: 2800 };
  g.okna = { tap: [[82, 50, 0.25], [56, 74, 0.5], [110, 98, 0.75]], ms: 2600 }; g.slovo = { tap: [[116, 34, 0.25], [48, 34, 0.5], [82, 28, 0.75]], ms: 2600 };
  g.drobne = { tap: [[60, 42, 0.3], [74, 92, 0.65]], ms: 2300 }; g.hodiny = { tap: [[98, 78, 0.6]], ms: 2000 }; g.tvar = { tap: [[106, 98, 0.6]], ms: 2100 };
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
    /* úvod kola */
    '.du-card.du-intro{gap:clamp(5px,1.5cqh,14px);padding-top:clamp(4px,1.6cqh,18px);padding-bottom:clamp(6px,1.8cqh,20px)}.du-intro h3{font-size:clamp(25px,7.4cqmin,42px)}',
    '.du-card p.du-rule{font-size:clamp(17px,5.6cqmin,27px);line-height:1.3;font-weight:600;text-wrap:balance}.du-how{font-size:clamp(14px,4.3cqmin,20px);line-height:1.35;color:var(--dim);text-wrap:balance}',
    '.du-demo{position:relative;flex:none;width:min(84cqw,clamp(150px,39cqh,420px));aspect-ratio:160/120;border-radius:18px;background:var(--cream);box-shadow:0 0 0 4px var(--brass),0 6px 0 4px #1F1519;margin:4px 0 6px;overflow:hidden}.du-demo>svg{position:absolute;inset:0;width:100%;height:100%}',
    '.du-demo .fg{position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none;will-change:transform}.du-demo .fg svg,.du-demo .rp svg{width:100%;height:100%}.du-demo .rp{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0;pointer-events:none}',
    '.du-rrow{display:flex;align-items:center;gap:14px;margin-top:2px}',
    '.du-rdy{all:unset;box-sizing:border-box;cursor:pointer;min-width:min(190px,52cqw);height:clamp(54px,9cqh,70px);padding:0 22px;border-radius:19px;background:var(--me);color:#fff;box-shadow:0 5px 0 var(--med),0 7px 0 #1F1519;font:600 clamp(20px,4cqmin,26px)/1 var(--serif);text-align:center;display:flex;align-items:center;justify-content:center;transition:transform .07s}.du-rdy:active{transform:translateY(4px)}.du-rdy.on{background:var(--ar2);color:var(--cream);box-shadow:0 2px 0 #1F1519;transform:translateY(3px);cursor:default}.du-rdy:disabled{cursor:default}',
    '.du-other{min-height:19px}',
    '.du-cd{flex:none;width:clamp(52px,13cqmin,76px);height:clamp(52px,13cqmin,76px);border-radius:50%;background:var(--cream);color:var(--ar);box-shadow:0 5px 0 #1F1519;font:600 clamp(28px,7.6cqmin,44px)/1 var(--serif);display:flex;align-items:center;justify-content:center;font-variant-numeric:lining-nums}',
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

/* Souboje — styly nových soubojů: desky s pevným poměrem stran a pár vlastních prvků. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var CSS = [
    '.du-bd{flex:none;width:min(100cqw,calc((100cqh - var(--r)) * var(--a)),560px);aspect-ratio:var(--a);position:relative}.du-bd>svg{width:100%;height:100%;overflow:visible}',
    '.du-bd.du-plate{border-radius:50%;background:radial-gradient(circle,#FBF5F0 62%,#E6D5C8 63%,#FBF5F0 68%);box-shadow:0 6px 0 #1F1519}',
    '.du-tri.five{gap:6px}.du-tri.five span{min-width:clamp(46px,15cqw,72px)}.du-tri span.x{background:#5A2A30;color:#FFD9D2}',
    '.du-rel{position:relative;flex:none;display:flex;justify-content:center}.du-slots{position:absolute;inset:0;display:flex}.du-slot{all:unset;box-sizing:border-box;flex:1 1 0;min-height:56px;cursor:pointer}',
    /* třídírna */
    '.du-rulebar{flex:none;padding:6px 16px;border-radius:14px;background:var(--ar2);font:600 clamp(18px,4.6cqmin,26px)/1.3 var(--serif)}.du-rulebar.two{background:#E8B23A;color:#2B1E22}',
    '.du-belt{position:relative;flex:none;width:min(46cqw,34cqh,230px);aspect-ratio:1;pointer-events:none}.du-card2{position:absolute;inset:0;will-change:transform}.du-card2 svg,.du-peek svg{width:100%;height:100%}.du-peek{position:absolute;left:108%;width:36%;height:36%;top:4%;opacity:.45}',
    '.du-bins{flex:none;display:flex;justify-content:space-between;width:min(100%,520px);gap:12px;padding-bottom:6px;margin-top:clamp(4px,3cqh,30px)}.du-bin{all:unset;box-sizing:border-box;position:relative;cursor:pointer;width:44%;height:clamp(84px,22cqh,160px);border-radius:18px;background:#8A5A3C;box-shadow:0 6px 0 #1F1519,inset 0 6px 0 #B07C55;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;font-size:14px;font-weight:600;color:#FBF5F0}.du-bin svg{width:clamp(34px,10cqmin,60px);height:clamp(34px,10cqmin,60px)}.du-bin>*{pointer-events:none}',
    '.du-in>.du-full~*{pointer-events:none}.du-in>.du-full~.du-bins button{pointer-events:auto}',
    /* police */
    '.du-look{width:min(60%,260px);height:6px;flex:none}.du-shelf .du-k svg{width:76%;height:76%}.du-shelf .du-k.shut{background:#6B452E!important;box-shadow:0 5px 0 #1F1519!important}.du-shelf .du-k.shut svg{opacity:0}',
    /* šoupačka */
    '.du-slide{position:relative;flex:none;width:min(94cqw,calc(100cqh - 80px),460px);aspect-ratio:1;border-radius:20px;background:#5F3B26;box-shadow:0 6px 0 #1F1519;border:8px solid #5F3B26}.du-tile{all:unset;box-sizing:border-box;position:absolute;left:0;top:0;width:33.3333%;height:33.3333%;cursor:pointer;display:flex;align-items:center;justify-content:center;font:600 clamp(30px,11cqmin,60px)/1 var(--serif);font-variant-numeric:lining-nums;color:#2B1E22;transition:transform .09s ease-out;background:#F3E6DA;background-clip:padding-box;border:3px solid transparent;border-radius:14px;box-shadow:inset 0 -5px 0 #C9B0A0}.du-tile.home{background-color:#CDE5D6;color:#2F6B48;box-shadow:inset 0 -5px 0 #8FBBA0}'
  ].join('\n');
  var add = Z.addCss;
  Z.addCss = function () { add(); if (document.getElementById('du-css2')) return; var s = document.createElement('style'); s.id = 'du-css2'; s.textContent = CSS; document.head.appendChild(s); };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — styly třetí sady */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var CSS = [
    '.du-house{position:relative;flex:none;--w:min(74cqw,calc((100cqh - 84px)*.76),420px);width:var(--w);background:#3A2A4A;border-radius:6px 6px 4px 4px;box-shadow:0 6px 0 #1F1519;margin-top:calc(var(--w)*.13);padding:calc(var(--w)*.05);box-sizing:border-box}.du-roof{position:absolute;left:-5%;right:-5%;bottom:calc(100% - 1px);height:calc(var(--w)*.13);background:#8F2F4C;clip-path:polygon(12% 0,88% 0,100% 100%,0 100%)}',
    '.du-okna{display:grid;grid-template-columns:repeat(4,1fr);gap:calc(var(--w)*.03)}.du-okno{all:unset;box-sizing:border-box;cursor:pointer;aspect-ratio:1/1.08;border-radius:7px;background:linear-gradient(#251A30,#251A30) center/3px 100% no-repeat,linear-gradient(#251A30,#251A30) center/100% 3px no-repeat,#55446A;border:3px solid #251A30}.du-okno.lit{background-color:#FFD667;box-shadow:0 0 16px rgba(255,214,103,.55)}.du-okno.bad{background-color:#C0392B}.du-lock .du-okno{pointer-events:none}',
    '.du-slova{flex:none;display:flex;gap:clamp(5px,1.8cqw,12px);justify-content:center}.du-slova span{width:clamp(38px,12.5cqw,68px);height:clamp(46px,15cqw,80px);border-radius:12px;background:rgba(251,245,240,.14);border-bottom:4px solid rgba(251,245,240,.5);box-sizing:border-box;display:flex;align-items:center;justify-content:center;font:600 clamp(26px,8cqw,46px)/1 var(--serif)}.du-slova span.f{background:#CDE5D6;color:#2F6B48;border-color:#4E8F6B}',
    '.du-pism{flex:none;display:grid;grid-template-columns:repeat(var(--n),1fr);gap:clamp(9px,2.6cqmin,16px);width:min(92cqw,calc((100cqh - 190px)*1.5),460px);margin-top:clamp(6px,3cqh,30px);padding-bottom:6px}.du-pism .du-k{height:clamp(56px,15cqh,120px);font:600 clamp(30px,10cqmin,56px)/1 var(--serif)}',
    '.du-uct{flex:none;display:flex;gap:12px}.du-uct>div{min-width:clamp(120px,36cqw,200px);background:rgba(251,245,240,.12);border-radius:16px;padding:8px 14px;text-align:center}.du-uct span{display:block;font-size:14px;opacity:.85}.du-uct strong,.du-uct b{font:600 clamp(28px,8cqmin,44px)/1.15 var(--serif);font-variant-numeric:lining-nums;white-space:nowrap}.du-uct strong{color:#F5CB66}',
    '.du-mince{flex:none;display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(8px,2.6cqmin,18px);width:min(96cqw,calc((100cqh - 130px)*1.7),520px)}.du-minc{all:unset;box-sizing:border-box;cursor:pointer;aspect-ratio:1/1.04;border-radius:50%;transition:transform .1s,box-shadow .1s;min-height:44px}.du-minc>*{pointer-events:none}.du-minc svg{display:block;width:100%;height:100%}.du-minc.on{transform:translateY(-5px) scale(.94);box-shadow:0 0 0 5px #7CC79C}.du-minc.bad{box-shadow:0 0 0 5px #C0392B}.du-lock .du-minc{pointer-events:none}',
    '.du-cas{flex:none;font:600 clamp(24px,7.4cqw,42px)/1.15 var(--serif);text-align:center;min-height:1.2em}',
    '.du-ctyri{flex:none;display:grid;grid-template-columns:1fr 1fr;gap:clamp(9px,2.6cqmin,18px);padding-bottom:6px;width:min(90cqw,calc(100cqh - 90px),520px)}.du-ctyri .du-k{aspect-ratio:1;border-radius:20px}.du-ctyri svg{width:86%;height:86%}.du-ctyri.tv{width:min(84cqw,calc((100cqh - 60px)*.68),460px)}.du-ctyri.tv svg{width:78%;height:78%}',
    '.du-vzor{flex:none;width:min(34cqw,26cqh,190px);aspect-ratio:1;background:rgba(251,245,240,.14);border-radius:18px;padding:6px;box-sizing:border-box}.du-vzor svg{width:100%;height:100%}',
    '@container (min-aspect-ratio:5/4){.du-ctyri{grid-template-columns:repeat(4,1fr);width:min(94cqw,calc((100cqh - 90px)*3.2),900px)}.du-ctyri.tv{width:min(94cqw,calc((100cqh - 60px)*2.2),860px)}.du-pism{grid-template-columns:repeat(6,1fr);width:min(92cqw,700px)}}'
  ].join('\n');
  var add = Z.addCss;
  Z.addCss = function () { add(); if (document.getElementById('du-css3')) return; var s = document.createElement('style'); s.id = 'du-css3'; s.textContent = CSS; document.head.appendChild(s); };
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

  Z.racer = racer;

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

/* Souboje — hrací plochy verze 2, 1. část. Pravidla a body jsou v 12_models.js, tady jen kresba a prst.
   Deska má pevný poměr stran a vlastní jednotky (šířka 100), takže na obou telefonech znamená stejný pohyb totéž. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play, M = Z.model, clamp = Z.clamp;
  function f1(x) { return (+x).toFixed(1); }
  function col(c) { return c.me === 'teri' ? K.rose : '#4A7FA6'; }
  /* deska w×h jednotek; res = kolik px výšky zabere text pod a nad ní */
  function board(c, w, h, res, inner, cls) {
    var b = c.el('div', { class: 'du-bd' + (cls ? ' ' + cls : ''), style: '--a:' + (w / h) + ';--r:' + res + 'px' });
    b.innerHTML = A.svg('0 0 ' + w + ' ' + h, inner);
    var sv = b.firstChild;
    return { el: b, svg: sv, q: function (s) { return sv.querySelector(s); }, all: function (s) { return sv.querySelectorAll(s); },
      unit: function (x, y) { var r = sv.getBoundingClientRect(), k = w / (r.width || w); return [(x - r.left) * k, (y - r.top) * k]; },
      px: function (u, v) { var r = sv.getBoundingClientRect(), k = (r.width || w) / w; return [r.left + u * k, r.top + v * k]; } };
  }
  function move(e, x, y, more) { e.setAttribute('transform', 'translate(' + f1(x) + ' ' + f1(y) + ')' + (more || '')); }
  function stage(c, box, kids, full) { var w = c.el('div', 'du-in', kids); box.appendChild(w); if (full) box.appendChild(full); return w; }
  function overlay(c) { return c.el('div', { class: 'du-full', 'data-drag': '1' }); }
  function anim(c, e, k, o) { if (c.reduced || !e || !e.animate) return; try { e.animate(k, o); } catch (x) {} }
  Z.kit = { board: board, move: move, stage: stage, overlay: overlay, anim: anim, col: col, f1: f1 };

  /* ---------- Na vážkách ---------- */
  P.vaha = function (box, q, c) {
    var V = M.vaha, s = V.init(), sv = c.saved, t = c.t(), lastSave = 0, falls = 0, mc = col(c);
    if (sv) { s.in = sv.in; s.off = sv.off; s.falls = falls = sv.falls; s.t = Math.floor(Math.max(0, t) / V.STEP) * V.STEP; while (s.gi < q.g.length && q.g[s.gi][0] <= s.t) s.gi++; }
    var g = '<rect x="4" y="66" width="92" height="6" rx="3" fill="#1F1519"/><path d="M50 46L62 68H38z" fill="#8A5A3C"/><path d="M50 46L38 68h8z" fill="#A9754F"/>' +
      '<g class="beam"><rect x="3" y="39" width="94" height="7" rx="3.500" fill="#C9995F"/><rect x="3" y="43" width="94" height="3" rx="1.500" fill="#8E6438"/><rect x="' + (50 - V.ZONE * 43) + '" y="39" width="' + (V.ZONE * 86) + '" height="7" fill="#4E8F6B"/><rect x="3" y="33" width="4" height="9" rx="2" fill="#8A5A3C"/><rect x="93" y="33" width="4" height="9" rx="2" fill="#8A5A3C"/>' +
      '<g class="ball"><circle r="6.500" fill="' + mc + '"/><path d="M-4-2.500q2-3 5-3" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="1.700" stroke-linecap="round"/></g></g>' +
      '<circle cx="50" cy="44" r="3" fill="#E8B23A"/><g class="wind"><path d="M-9 0H6M2-4l6 4-6 4" fill="none" stroke="#D3C1C6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></g>';
    var B = board(c, 100, 78, 84, g), beam = B.q('.beam'), ball = B.q('.ball'), wind = B.q('.wind'), out = c.el('div', 'du-say'), full = overlay(c);
    stage(c, box, [out, B.el, c.el('div', 'du-sm', 'Táhni kdekoli doleva a doprava')], full);
    function draw() {
      var ang = s.th * 11, dead = s.t < s.dead;
      beam.setAttribute('transform', 'rotate(' + f1(ang) + ' 50 44)');
      if (dead) { var k = 1 - (s.dead - s.t) / 900; move(ball, 50, 32.5 - (k > 0.6 ? (1 - k) * 60 : 0)); ball.setAttribute('opacity', k > 0.6 ? '1' : '0'); }
      else { move(ball, 50 + s.u * 43, 32.5); ball.setAttribute('opacity', '1'); }
      var w = V.wind(q, s.t); move(wind, 50, 12, ' scale(' + f1(w < 0 ? -1 : 1) + ' 1) scale(' + f1(0.4 + Math.min(1.2, Math.abs(w))) + ' 1)');
      var txt = dead ? 'Spadla!' : C.sec(s.in, 1) + ' s v zeleném'; if (out.textContent !== txt) out.textContent = txt;
    }
    function upd(t) {
      V.run(q, s, Math.min(t, c.D)); if (s.falls !== falls) { falls = s.falls; c.haptic(40); c.shake(); }
      if (t - lastSave > 500) { lastSave = t; c.save({ in: s.in, off: Math.round(s.off), falls: s.falls }); c.prog(Math.min(1, t / c.D), C.sec(s.in, 1) + ' s', s.in); }
    }
    c.drag(full, function (dx, dy, t) { upd(t); var w = B.svg.getBoundingClientRect().width || 300; V.tilt(s, dx / w * 2.4); draw(); });
    draw();
    return { frame: function (t) { upd(t); draw(); }, force: function () { V.run(q, s, c.D); return V.res(s); }, _s: s, _b: B };
  };

  /* ---------- Balónek ---------- */
  P.balonek = function (box, q, c) {
    var Bm = M.balonek, s = c.saved || Bm.init(), press = -1, doneAt = 0, warned = false, mc = col(c), md = c.me === 'teri' ? K.roseD : K.blueD;
    var g = '<ellipse cx="50" cy="126" rx="30" ry="4" fill="#1F1519"/><rect x="42" y="113" width="16" height="12" rx="3" fill="#C79A45"/><rect x="39" y="110" width="22" height="5" rx="2.500" fill="#F0D191"/>' +
      '<g class="all"><g class="bl"><path d="M0 0C-8-3-34-22-34-52C-34-74-19-88 0-88S34-74 34-52C34-22 8-3 0 0Z" fill="' + mc + '"/><path d="M0 0C8-3 34-22 34-52C34-74 19-88 0-88C16-80 24-68 24-52C24-28 10-8 0 0Z" fill="' + md + '" opacity=".55"/><path d="M-24-56q0-17 15-24" fill="none" stroke="#fff" stroke-opacity=".6" stroke-width="5" stroke-linecap="round"/></g><path d="M-4 3L0-2L4 3Z" fill="' + md + '"/></g><g class="bits" opacity="0">' +
      [[-22, -60], [18, -66], [-4, -40], [24, -38], [-20, -24], [4, -74]].map(function (p, i) { return '<path class="bit" d="M' + (50 + p[0]) + ' ' + (110 + p[1]) + 'l9 3-4 9-7-5z" fill="' + (i % 2 ? md : mc) + '"/>'; }).join('') + '</g>';
    var B = board(c, 100, 130, 112, g), all = B.q('.all'), bits = B.q('.bits'), say = c.el('div', 'du-say'), row = c.el('div', 'du-tri five'), full = c.el('div', { class: 'du-full', 'data-hit': '1' });
    var cells = []; for (var i = 0; i < Bm.N; i++) { cells.push(c.el('span', null, '')); row.appendChild(cells[i]); }
    stage(c, box, [say, B.el, row], full);
    function cellsDraw() { cells.forEach(function (e, i) { var v = s.got[i]; e.className = v === undefined ? (i === s.i ? 'n' : '') : (v ? 'f' : 'x'); e.textContent = v === undefined ? String(i + 1) : (v ? String(Math.round(v / 10)) : '✕'); }); }
    function draw(air, t) {
      var b = q.a[Math.min(s.i, Bm.N - 1)], k = 0.34 + Math.min(1, air) * 0.66, j = 0, r = 0;
      if (press >= 0 && air > b.cap - b.warn) { var amp = Math.min(1, (air - (b.cap - b.warn)) / 0.1); j = Math.sin(t / 17) * (0.5 + amp * 1.8); r = Math.sin(t / 23) * (1 + amp * 3); if (!warned) { warned = true; c.haptic(20); say.textContent = 'Chvěje se!'; } }
      all.setAttribute('transform', 'translate(' + f1(50 + j) + ' 110) rotate(' + f1(r) + ') scale(' + k.toFixed(3) + ')');
    }
    function after(what, t) {
      press = -1; warned = false; c.save(s); cellsDraw(); c.prog(s.i / Bm.N, String(Math.round(s.bank / 10)), s.bank);
      if (what === 'pop') {
        c.haptic(60); c.shake(); say.textContent = 'Prásk!'; all.setAttribute('opacity', '0'); bits.setAttribute('opacity', '1');
        B.all('.bit').forEach(function (e, i) { anim(c, e, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + ((i % 3 - 1) * 26) + 'px,' + (30 + i * 5) + 'px)', opacity: 0 }], { duration: 600, easing: 'ease-in', fill: 'forwards' }); });
      } else { c.haptic(14); say.textContent = 'V bezpečí: ' + Math.round(s.got[s.got.length - 1] / 10); anim(c, B.q('.bl'), [{ transform: 'translateY(0)', opacity: 1 }, { transform: 'translateY(-60px)', opacity: 0 }], { duration: 420, easing: 'ease-in' }); all.setAttribute('opacity', c.reduced ? '1' : '1'); }
      doneAt = t;
    }
    function fresh() { doneAt = 0; all.setAttribute('opacity', '1'); bits.setAttribute('opacity', '0'); say.textContent = 'Drž a nafukuj'; draw(0, 0); }
    c.down(full, function (t) {
      if (doneAt && t - doneAt > 180 && s.i < Bm.N) fresh(); if (doneAt || press >= 0 || s.i >= Bm.N) return; press = t; say.textContent = 'Pusť včas…';
    }, function (t) {
      if (press < 0) return; var what = Bm.release(q, s, t - press);
      if (what === 'none') { press = -1; draw(0, 0); say.textContent = 'Drž déle'; return; } after(what, t);
    });
    fresh(); cellsDraw();
    return { frame: function (t) {
      if (press >= 0) { var air = Bm.air(q.a[s.i], t - press); if (air >= q.a[s.i].cap) { after(Bm.release(q, s, t - press), t); } else draw(air, t); }
      else if (doneAt && t - doneAt > 650) { if (s.i >= Bm.N) c.done(Bm.res(s)); else fresh(); }
    }, force: function () { if (press >= 0) { Bm.release(q, s, c.D - press); press = -1; } return Bm.res(s); }, _s: s, _b: B, _air: function (t) { return press < 0 ? 0 : Bm.air(q.a[s.i], t - press); } };
  };

  /* ---------- Stavitel ---------- */
  P.kostky = function (box, q, c) {
    var T = M.kostky, s = c.saved || T.init(), endAt = 0, mc = col(c), BH = 9.4, Y0 = 118;
    if (c.saved) s.t0 = Math.max(s.t0, c.t() + 300);
    function yk(k) { return Y0 - BH * (k + 1); }
    function block(x, y, w, fill) { return '<g class="bk" transform="translate(' + f1(x) + ' ' + f1(y) + ')"><rect width="' + f1(w) + '" height="' + (BH - 0.6) + '" rx="1.600" fill="' + fill + '"/><rect width="' + f1(w) + '" height="2" rx="1" fill="#fff" opacity=".28"/><rect y="' + (BH - 3) + '" width="' + f1(w) + '" height="2.400" rx="1.200" fill="#000" opacity=".22"/></g>'; }
    function fillOf(k) { return k % 2 ? '#E7C9A0' : mc; }
    var base = '<rect x="0" y="' + (Y0 + 8) + '" width="100" height="6" rx="3" fill="#1F1519"/><rect x="28" y="' + Y0 + '" width="44" height="10" rx="1.600" fill="#8A5A3C"/><rect x="28" y="' + Y0 + '" width="44" height="2" rx="1" fill="#C9995F"/>';
    var B = board(c, 100, 132, 66, base + '<g class="tw">' + s.st.map(function (b, i) { return block(b[0], yk(i), b[1], fillOf(i)); }).join('') + '</g><g class="mv"></g><g class="fx"></g>'), tw = B.q('.tw'), mv = B.q('.mv'), fx = B.q('.fx');
    var say = c.el('div', 'du-say'), full = c.el('div', { class: 'du-full', 'data-hit': '1' }), floor = 0;
    stage(c, box, [say, B.el], full);
    function spawn() { mv.innerHTML = s.i < T.N ? block(0, yk(s.st.length) - 3, s.w, fillOf(s.st.length)) : ''; say.textContent = s.i < T.N ? 'Kostka ' + (s.i + 1) + ' z ' + T.N : 'Hotovo'; }
    function drop(t) {
      if (s.i >= T.N) return; var lvl = s.st.length, o = T.drop(q, s, t); if (!o) return; var y = yk(lvl);
      if (o.hit > 0) { tw.insertAdjacentHTML('beforeend', block(s.px, y, s.w, fillOf(lvl))); anim(c, tw.lastChild.firstChild, [{ transform: 'translateY(-3px)' }, { transform: 'translateY(0)' }], { duration: 110 }); }
      if (!o.perfect) {
        var lw = o.w - o.hit, lx = o.hit > 0 ? (o.x < o.from ? o.x : o.x + o.hit) : o.x;
        fx.innerHTML = block(lx, y, lw, fillOf(lvl)); var piece = fx.firstChild.firstChild;
        anim(c, fx, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + (o.x < o.from ? -5 : 5) + 'px,' + 34 + 'px)', opacity: 0 }], { duration: 420, easing: 'ease-in', fill: 'forwards' }); if (c.reduced || !piece) fx.innerHTML = '';
        c.haptic(o.hit > 0 ? 14 : 45); if (o.hit <= 0) c.shake();
      } else { c.haptic(8); say.textContent = 'Přesně!'; }
      c.save(s); c.prog(s.i / T.N, Math.round(s.sum / (T.W * T.N * 10) * 100) + ' %', s.sum); mv.innerHTML = ''; if (s.i >= T.N) endAt = t;
    }
    c.down(full, function (t) { if (t >= s.t0 + 120) drop(t); });
    spawn(); var shown = s.i;
    return { frame: function (t) {
      if (s.i >= T.N) { if (endAt && t - endAt > 700) c.done(T.res(s)); else if (!endAt) c.done(T.res(s)); return; }
      if (t < s.t0) return;
      if (t - s.t0 > T.LIM) { drop(s.t0 + T.LIM); return; }
      if (shown !== s.i || !mv.firstChild) { shown = s.i; spawn(); }
      move(mv.firstChild, T.pos(q, s, t), yk(s.st.length) - 3);
    }, force: function () { return T.res(s); }, _s: s, _b: B };
  };

  /* ---------- Napůl ---------- */
  P.puleni = function (box, q, c) {
    var H = M.puleni, s = c.saved || H.init(), a = null, showAt = 0, mc = col(c), FL = [['#E7C08A', '#A9743F'], ['#E58AA4', '#8F2F4C'], ['#B9D3A0', '#4E7A45']];
    var B = board(c, 100, 100, 108, '<g class="sh"></g><path class="ln" d="" stroke="#FBF5F0" stroke-width="1.400" stroke-linecap="round" stroke-dasharray="3 2.500" fill="none"/>', 'du-plate'), sh = B.q('.sh'), ln = B.q('.ln');
    var say = c.el('div', 'du-say'), tr = Z.tries(c, 3), full = overlay(c);
    stage(c, box, [say, B.el, tr.el], full);
    function pts(p) { return p.map(function (v) { return f1(v[0]) + ' ' + f1(v[1]); }).join('L'); }
    function piece(p, k) { var F = FL[k]; return '<g><path d="M' + pts(p) + 'Z" fill="' + F[1] + '" transform="translate(0 3.500)"/><path d="M' + pts(p) + 'Z" fill="' + F[0] + '"/></g>'; }
    function seeds(p, k) { var o = ''; for (var i = 0; i < p.length; i += 4) o += '<circle cx="' + f1(50 + (p[i][0] - 50) * 0.62) + '" cy="' + f1(50 + (p[i][1] - 50) * 0.62) + '" r="1.800" fill="' + FL[k][1] + '"/>'; return o; }
    function show() { tr.set(s.a, function (x) { return x >= H.MISS ? '—' : C.dec(x / 10, 1) + ' %'; }); }
    function draw() { var k = Math.min(2, s.a.length), p = q.q[k].p; sh.innerHTML = piece(p, k) + seeds(p, k); ln.setAttribute('d', ''); say.textContent = 'Rozkroj napůl'; show(); }
    function cut(p0, p1, t) {
      var k = s.a.length, p = q.q[k].p, r = H.cut(p, p0, p1); if (!r) { ln.setAttribute('d', ''); say.textContent = 'Veď řez přes celý tvar'; return; }
      s.a.push(r.err); s.last = Math.round(t); showAt = t; c.haptic(r.err < 20 ? 30 : 14); c.save(s); c.prog(s.a.length / 3, s.a.length + '/3');
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, one = H.half(p, p0, p1, 1), two = H.half(p, p0, p1, -1);
      sh.innerHTML = piece(one, k) + piece(two, k); move(sh.children[0], nx * 3, ny * 3); move(sh.children[1], -nx * 3, -ny * 3); ln.setAttribute('d', '');
      var a1 = Math.round(r.share * 1000); say.textContent = C.dec(a1 / 10, 1) + ' % a ' + C.dec((1000 - a1) / 10, 1) + ' %'; show();
    }
    c.touch(full, {
      down: function (x, y) { if (!showAt && s.a.length < 3) a = B.unit(x, y); },
      move: function (x, y) { if (a) { var b = B.unit(x, y); ln.setAttribute('d', 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'L' + f1(b[0]) + ' ' + f1(b[1])); } },
      up: function (x, y, t, cancelled) { if (!a) return; var p0 = a; a = null; if (cancelled) { ln.setAttribute('d', ''); return; } cut(p0, B.unit(x, y), t); }
    });
    draw();
    return { frame: function (t) { if (showAt && t - showAt > 1000) { showAt = 0; if (s.a.length >= 3) c.done(H.res(s)); else draw(); } }, force: function () { return H.res(s); }, _s: s, _b: B };
  };

  /* ---------- Rozmotej ---------- */
  P.uzel = function (box, q, c) {
    var U = M.uzel, sv = c.saved || { n: 0, last: 0, p: null }, n = sv.n, pts, held = -1, off = [0, 0], okAt = 0, mc = col(c), left = 0;
    var B = board(c, 100, 120, 42, '<rect x="1" y="1" width="98" height="118" rx="9" fill="#2A1D22"/><g class="ed"></g><g class="nd"></g>'), ed = B.q('.ed'), nd = B.q('.nd'), say = c.el('div', 'du-say'), full = overlay(c);
    stage(c, box, [say, B.el], full);
    var qi = 0;                                       /* který uzel je právě na desce (n se zvýší hned po rozmotání) */
    function Q() { return q.q[qi]; }
    function draw() {
      var x = U.crossed(pts, Q().e); left = x.n;
      Q().e.forEach(function (e, i) { var l = ed.children[i], a = pts[e[0]], b = pts[e[1]]; ['x1', 'y1', 'x2', 'y2'].forEach(function (k, j) { l.setAttribute(k, f1([a[0], a[1], b[0], b[1]][j])); }); l.setAttribute('stroke', x.bad[i] ? '#E2685B' : '#8FD0A8'); });
      pts.forEach(function (p, i) { move(nd.children[i], p[0], p[1], i === held ? ' scale(1.2)' : ''); });
      var txt = okAt ? 'Rozmotáno!' : 'Uzel ' + (qi + 1) + ' ze 2 · křížení: ' + x.n; if (say.textContent !== txt) say.textContent = txt;
    }
    function build(keep) {
      qi = Math.min(1, n);
      pts = (keep || Q().p).map(function (p) { return p.slice(); });
      ed.innerHTML = Q().e.map(function () { return '<line stroke-width="2.400" stroke-linecap="round"/>'; }).join('');
      nd.innerHTML = pts.map(function () { return '<g><circle cy="1.800" r="7.500" fill="#000" opacity=".3"/><circle r="7.500" fill="#FBF5F0"/><circle r="5" fill="' + mc + '"/><circle cx="-1.500" r="1" fill="#FBF5F0"/><circle cx="1.500" r="1" fill="#FBF5F0"/></g>'; }).join('');
      draw();
    }
    function save() { c.save({ n: n, last: sv.last, p: pts }); c.prog(n / 2, n + '/2'); }
    c.touch(full, {
      down: function (x, y) { if (okAt || n >= 2) return; var u = B.unit(x, y), bd = 14; held = -1; pts.forEach(function (p, i) { var d = Math.hypot(p[0] - u[0], p[1] - u[1]); if (d < bd) { bd = d; held = i; } }); if (held >= 0) { off = [pts[held][0] - u[0], pts[held][1] - u[1]]; c.haptic(6); draw(); } },
      move: function (x, y) { if (held < 0) return; var u = B.unit(x, y); pts[held] = [clamp(u[0] + off[0], 8, 92), clamp(u[1] + off[1], 8, 112)]; draw(); },
      up: function (x, y, t) {
        if (held < 0) return; held = -1; sv.last = Math.round(t); if (U.solved(pts, Q().e)) { n++; okAt = t; c.haptic(30); } draw(); save();
      }
    });
    build(sv.p);
    return { frame: function (t) { if (okAt && t - okAt > 600) { okAt = 0; if (n >= 2) c.done(U.res(2, sv.last, c.D, 0, sv.last)); else { build(); save(); } } },
      force: function () { return U.res(n, sv.last, c.D, n >= 2 ? 0 : (okAt ? 0 : left), sv.last); }, _s: function () { return { n: n, p: pts, sol: Q().sol, ok: !!okAt }; }, _b: B };
  };

  /* ---------- Zaklepej ---------- */
  P.klepani = function (box, q, c) {
    var Km = M.klepani, s = c.saved || Km.init(), mode = 'show', t0 = c.t() + Km.LEAD, k = 0, taps = [], at = 0, mc = col(c);
    var g = '<rect x="14" y="4" width="72" height="104" rx="8" fill="#5F3B26"/><rect x="19" y="9" width="62" height="99" rx="5" fill="#8A5A3C"/><rect x="26" y="17" width="48" height="34" rx="4" fill="#77492F"/><rect x="26" y="66" width="48" height="34" rx="4" fill="#77492F"/><circle cx="70" cy="60" r="3.400" fill="#E8B23A"/>' +
      '<g class="rp" opacity="0"><circle cx="50" cy="62" r="17" fill="none" stroke="#FBF5F0" stroke-width="2.200"/></g><circle cx="50" cy="31" r="6" fill="#C79A45"/><g class="kn"><path d="M38 35q0 27 12 27t12-27" fill="none" stroke="#E8B23A" stroke-width="5" stroke-linecap="round"/><circle cx="50" cy="61" r="5" fill="#F0D191"/></g><circle class="pad" cx="50" cy="64" r="6" fill="#C79A45"/>';
    var B = board(c, 100, 112, 80, g), kn = B.q('.kn'), rp = B.q('.rp'), say = c.el('div', 'du-say'), dots = c.el('div', 'du-dots'), full = c.el('div', { class: 'du-full', 'data-hit': '1' });
    stage(c, box, [say, B.el, dots], full);
    function Q() { return q.q[Math.min(1, s.a.length)]; }
    function knock() {
      c.haptic(18); kn.style.transformOrigin = '50px 33px';
      anim(c, kn, [{ transform: 'scale(1,1)' }, { transform: 'scale(1.06,.86)', offset: .35 }, { transform: 'scale(1,1)' }], { duration: 170 });
      anim(c, rp, [{ opacity: .9, transform: 'scale(.7)' }, { opacity: 0, transform: 'scale(1.35)' }], { duration: 250, easing: 'ease-out' }); rp.style.transformOrigin = '50px 62px';
      if (c.reduced) { rp.setAttribute('opacity', '.9'); setTimeout(function () { rp.setAttribute('opacity', '0'); }, 120); }
    }
    function marks(done) { dots.textContent = ''; for (var i = 0; i < Q().length + 1; i++) dots.appendChild(c.el('i', i < done ? 'f' : '')); }
    function start(delay) { mode = 'show'; t0 = c.t() + delay; k = 0; taps = []; box.setAttribute('data-mode', 'show'); say.textContent = 'Poslouchej očima'; marks(0); }
    function finish(t) {
      var e = Km.err(Q(), taps); s.a.push(e); s.last = Math.round(t); mode = 'res'; at = t; c.save(s); c.prog(s.a.length / 2, s.a.length + '/2'); box.setAttribute('data-mode', 'res');
      say.textContent = e < 45 ? 'Na chlup! ' + e + ' ms' : 'Odchylka ' + e + ' ms';
    }
    c.down(full, function (t) {
      if (mode !== 'play') return; taps.push(Math.round(t)); knock(); marks(taps.length); if (taps.length >= Q().length + 1) finish(t);
    });
    start(Km.LEAD); say.textContent = 'Sleduj';
    return { frame: function (t) {
      if (mode === 'show') {
        var iv = Q(), due = t0; for (var i = 0; i < k; i++) due += iv[i] || 0;
        if (k <= iv.length && t >= due) { knock(); k++; marks(k); say.textContent = 'Sleduj'; }
        else if (k > iv.length && t >= due + 650) { mode = 'play'; at = t; taps = []; marks(0); say.textContent = 'Teď ty'; box.setAttribute('data-mode', 'play'); }
      } else if (mode === 'play') { if ((taps.length && t - taps[taps.length - 1] > Km.QUIET) || (!taps.length && t - at > Km.WAIT)) finish(t); }
      else if (t - at > 900) { if (s.a.length >= 2) c.done(Km.res(s)); else start(300); }
    }, force: function () { if (mode === 'play' && taps.length > 1) { s.a.push(Km.err(Q(), taps)); s.last = c.D; mode = 'res'; } return Km.res(s); }, _b: B };
  };

  /* ---------- Náprstky ---------- */
  P.naprstky = function (box, q, c) {
    var N = M.naprstky, s = c.saved || N.init(), mode, t0, sw, order, pick = [], mc = col(c), W = 100, H = 62, Y = 44;
    var B = board(c, W, H, 70, '<rect x="1" y="' + (Y + 2) + '" width="98" height="14" rx="4" fill="#5F3B26"/><rect x="1" y="' + Y + '" width="98" height="6" rx="3" fill="#8A5A3C"/><g class="bt"></g><g class="th"></g>', 'wide');
    var bt = B.q('.bt'), th = B.q('.th'), say = c.el('div', 'du-say'), btns = c.el('div', 'du-slots'), wrap = c.el('div', 'du-rel', [B.el, btns]), prog = c.el('div', 'du-dots');
    stage(c, box, [say, wrap, prog]);
    function Q() { return q.q[Math.min(2, s.i)]; }
    function x(slot) { return 100 / Q().n * (slot + 0.5); }
    function thimble() { return '<g><g class="up"><path d="M-8.500 0L-6.500-21Q-6-26 0-26T6.500-21L8.500 0Z" fill="#C9C1C4"/><path d="M1-26q5.500 0 5.500 5L8.500 0H3Z" fill="#A79EA2"/><rect x="-9.500" y="-4" width="19" height="5" rx="2.500" fill="#E9DDD8"/><rect x="-7.300" y="-14" width="14.600" height="3" fill="' + mc + '"/><path d="M-4-22q1.500-2 4-2" fill="none" stroke="#fff" stroke-width="1.600" stroke-linecap="round"/></g></g>'; }
    function lift(i, on) { var u = th.children[i].firstChild; u.style.transition = c.reduced ? 'none' : 'transform .22s ease-out'; u.style.transform = on ? 'translateY(-15px)' : 'none'; }
    /* order[místo] = který náprstek tam stojí */
    function setup(t) {
      var z = Q(), i; order = []; th.innerHTML = ''; bt.innerHTML = ''; btns.textContent = ''; pick = []; sw = 0;
      for (i = 0; i < z.n; i++) {
        order.push(i); th.insertAdjacentHTML('beforeend', thimble()); move(th.children[i], x(i), Y + 1);
        (function (i) { var b = c.el('button', { class: 'du-slot', 'data-i': String(i), 'aria-label': 'náprstek ' + (i + 1) }); c.down(b, function (t) { tap(i, t); }); btns.appendChild(b); })(i);
      }
      z.at.forEach(function (p) { bt.insertAdjacentHTML('beforeend', '<g data-th="' + p + '" transform="translate(' + f1(x(p)) + ' ' + (Y - 1) + ')"><ellipse rx="5" ry="3.800" fill="#B9821B"/><ellipse cy="-.8" rx="5" ry="3.800" fill="#E8B23A"/><circle cx="-1.600" cy="-.8" r=".9" fill="#5F4510"/><circle cx="1.600" cy="-.8" r=".9" fill="#5F4510"/></g>'); });
      mode = 'show'; t0 = t; z.at.forEach(function (p) { lift(p, true); }); bt.setAttribute('opacity', '1'); say.textContent = z.at.length > 1 ? 'Zapamatuj si oba' : 'Zapamatuj si, kde je'; box.setAttribute('data-mode', 'show');
      prog.textContent = ''; for (i = 0; i < 3; i++) prog.appendChild(c.el('i', i < s.i ? 'f' : ''));
    }
    function tap(i, t) {
      if (mode !== 'ask' || pick.indexOf(i) >= 0) return; pick.push(i); var id = order[i]; lift(id, true); c.haptic(8);
      var z = Q(); if (pick.length < z.at.length) { say.textContent = 'Ještě jeden'; return; }
      var good = N.answer(q, s, pick, t - t0); mode = 'reveal'; t0 = t; box.setAttribute('data-mode', 'reveal'); reveal(z, good);
    }
    function reveal(z, good) {
      order.forEach(function (id, slot) { if (z.end.indexOf(slot) >= 0) lift(id, true); });
      z.end.forEach(function (slot, k) { var g = bt.children[k]; if (g) move(g, x(slot), Y - 1); }); bt.setAttribute('opacity', '1');
      say.textContent = good === z.end.length ? 'Správně!' : (good ? 'Jeden sedí' : 'Vedle'); c.save(s); c.prog(s.i / 3, s.ok + ' z ' + N.TOTAL, s.ok); c.haptic(good ? 20 : 40);
    }
    setup(c.t() + 100);
    return { frame: function (t) {
      var z = mode === 'reveal' ? q.q[s.i - 1] : Q();
      if (mode === 'show') { if (t - t0 > N.SHOW) { z.at.forEach(function (p) { lift(p, false); }); if (t - t0 > N.SHOW + 260) { bt.setAttribute('opacity', '0'); mode = 'mix'; t0 = t; say.textContent = 'Míchám…'; box.setAttribute('data-mode', 'mix'); } } }
      else if (mode === 'mix') {
        var i = Math.floor((t - t0) / z.d);
        while (sw < Math.min(i, z.sw.length)) { var p = z.sw[sw], tmp = order[p[0]]; order[p[0]] = order[p[1]]; order[p[1]] = tmp; move(th.children[order[p[0]]], x(p[0]), Y + 1); move(th.children[order[p[1]]], x(p[1]), Y + 1); sw++; }
        if (sw >= z.sw.length) { mode = 'ask'; t0 = t; say.textContent = z.end.length > 1 ? 'Kde jsou oba?' : 'Kde je knoflík?'; box.setAttribute('data-mode', 'ask'); return; }
        var w = z.sw[sw], k = clamp(((t - t0) - sw * z.d) / (z.d * 0.88), 0, 1), e = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k), arc = Math.sin(Math.PI * e) * 7;
        move(th.children[order[w[0]]], x(w[0]) + (x(w[1]) - x(w[0])) * e, Y + 1 + arc); move(th.children[order[w[1]]], x(w[1]) + (x(w[0]) - x(w[1])) * e, Y + 1 - arc);
      }
      else if (mode === 'ask') { if (t - t0 > N.ANSWER) { var good = N.answer(q, s, pick, N.ANSWER); mode = 'reveal'; t0 = t; reveal(z, good); } }
      else if (t - t0 > N.REVEAL) { if (s.i >= 3) c.done(N.res(s)); else setup(t); }
    }, force: function () { return N.res(s); }, _s: function () { return { mode: mode, i: s.i, end: Q() && Q().end }; } };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — hrací plochy verze 2, 2. část: paklíč, třídírna, paměť, šoupačka, mantinel, mouchy, kolovrátek. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play, M = Z.model, clamp = Z.clamp;
  var kit = Z.kit, board = kit.board, move = kit.move, stage = kit.stage, overlay = kit.overlay, anim = kit.anim, col = kit.col, f1 = kit.f1;

  /* ---------- Paklíč ---------- */
  P.paklic = function (box, q, c) {
    var L = M.paklic, s = c.saved || { n: 0, last: 0, jams: 0 }, y0 = null, lift = 0, lock = 0, jam = false, over = 0, TOP = 50, TR = 52;
    var pins = '', i; for (i = 0; i < L.N; i++) { var x = 14 + i * 18; pins += '<rect x="' + (x - 6) + '" y="30" width="12" height="76" rx="3" fill="#2A1D22"/><g class="pin"><path d="M' + (x - 2) + ' 34l4 4-4 4 4 4-4 4 4 4" fill="none" stroke="#A79EA2" stroke-width="1.400" transform="translate(0 0)"/><path d="M' + (x - 4.500) + ' ' + TOP + 'h9v36l-4.500 7-4.500-7z" fill="#C9C1C4"/><rect x="' + (x - 4.500) + '" y="' + TOP + '" width="3" height="36" fill="#fff" opacity=".35"/></g>'; }
    var g = '<rect x="1" y="24" width="98" height="92" rx="12" fill="#C79A45"/><rect x="1" y="24" width="98" height="8" rx="4" fill="#F0D191"/>' + pins +
      '<g class="pick"><path d="M0 0v6q0 5 5 5h13" fill="none" stroke="#E9DDD8" stroke-width="3.400" stroke-linecap="round" stroke-linejoin="round"/></g>' +
      '<path d="M24 20a26 26 0 0 1 52 0" transform="translate(0 0)" fill="none" stroke="#1F1519" stroke-width="5" stroke-linecap="round"/><path d="M70 6a26 26 0 0 1 6 14" fill="none" stroke="#E8B23A" stroke-width="5" stroke-linecap="round"/><g class="nd"><rect x="49" y="-3" width="2" height="22" rx="1" fill="#FBF5F0"/></g><circle cx="50" cy="20" r="3.500" fill="#C79A45"/>';
    var B = board(c, 100, 126, 74, '<g transform="translate(0 9)">' + g + '</g>'), pin = B.all('.pin'), pick = B.q('.pick'), nd = B.q('.nd'), say = c.el('div', 'du-say'), dots = c.el('div', 'du-dots'), full = overlay(c);
    stage(c, box, [say, B.el, dots], full);
    function setPin(i, v, set) { var e = pin[i]; e.setAttribute('transform', 'translate(0 ' + f1(-v * TR * 0.38) + ')'); e.children[1].setAttribute('fill', set === 2 ? '#E2685B' : (set ? '#E8B23A' : '#C9C1C4')); }
    function draw(t) {
      var h = q.a[Math.min(L.N - 1, s.n)], feel = lift > 0 ? L.feel(h, lift) : 0, gold = lift > 0 && L.ok(h, lift);
      for (var i = 0; i < L.N; i++) setPin(i, i < s.n ? q.a[i] : (i === s.n ? lift : 0), i < s.n ? 1 : (i === s.n && jam ? 2 : (i === s.n && gold ? 1 : 0)));
      if (s.n < L.N) move(pick, 14 + s.n * 18, 95 - lift * TR * 0.38);
      var shake = feel > 0.3 && !gold ? Math.sin(t / 19) * feel * 5 : 0;
      nd.setAttribute('transform', 'rotate(' + f1(-78 + (gold ? 140 : feel * 110) + shake) + ' 50 20)');
    }
    function info() { dots.textContent = ''; for (var i = 0; i < L.N; i++) dots.appendChild(c.el('i', i < s.n ? 'f' : '')); say.textContent = 'Kolík ' + Math.min(L.N, s.n + 1) + ' z ' + L.N; }
    c.touch(full, {
      down: function (x, y, t) { if (t < lock || s.n >= L.N) return; y0 = y; lift = 0; jam = false; info(); },
      move: function (x, y, t) {
        if (y0 === null) return; var h = q.a[s.n], H = B.svg.getBoundingClientRect().height || 1;
        lift = clamp((y0 - y) / (H * 0.42), 0, 1.02); if (!(lift > 0)) lift = 0;
        if (L.over(h, lift)) { s.jams++; lock = t + L.JAM; y0 = null; jam = true; over = t; c.haptic(45); c.shake(); say.textContent = 'Moc! Kolík spadl'; c.save(s); }
        draw(t);
      },
      up: function (x, y, t, cancelled) {
        if (y0 === null) return; y0 = null;
        if (!cancelled && L.ok(q.a[s.n], lift)) { s.n++; s.last = Math.round(t); lift = 0; c.haptic(24); c.save(s); info(); say.textContent = 'Cvak!'; c.prog(s.n / L.N, s.n + '/' + L.N); if (s.n >= L.N) { say.textContent = 'Odemčeno!'; over = t; } }
        else if (lift > 0.05) { lock = t + L.DROP; lift = 0; c.haptic(18); say.textContent = 'Pustil' + (c.me === 'teri' ? 'a' : '') + ' jsi brzy'; }
        else lift = 0; draw(t);
      }
    });
    info(); draw(0);
    return { frame: function (t) {
      if (jam && t - over > 380) { jam = false; lift = 0; }
      draw(t); if (s.n >= L.N && t - over > 700) c.done(L.res(L.N, s.last, c.D, s.jams));
    }, force: function () { return L.res(s.n, s.last, c.D, s.jams); }, _s: function () { return { n: s.n, lock: lock, lift: lift }; }, _b: B };
  };

  /* ---------- Třídírna ---------- */
  P.trideni = function (box, q, c) {
    var S = M.trideni, r = c.saved || { n: 0, e: 0, last: 0 }, lockT = 0, x0 = null, dx = 0, COL = [K.rose, '#4A7FA6'], DK = [K.roseD, K.blueD];
    function button(it, size) {
      var shape = it[1] ? '<rect x="8" y="12" width="84" height="84" rx="14" fill="' + DK[it[0]] + '"/><rect x="8" y="6" width="84" height="84" rx="14" fill="' + COL[it[0]] + '"/><rect x="20" y="18" width="60" height="60" rx="8" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>'
        : '<circle cx="50" cy="54" r="45" fill="' + DK[it[0]] + '"/><circle cx="50" cy="48" r="45" fill="' + COL[it[0]] + '"/><circle cx="50" cy="48" r="32" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="4"/>';
      return A.svg('0 0 100 102', shape + [[40, 38], [60, 38], [40, 58], [60, 58]].map(function (p) { return '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="5.500" fill="#2B1E22" fill-opacity=".75"/>'; }).join(''), size);
    }
    function icon(phase, side) {
      var body = phase === 0 ? '<rect x="8" y="8" width="84" height="84" rx="26" fill="' + COL[side] + '"/>' : (side ? '<rect x="14" y="14" width="72" height="72" rx="10" fill="#FBF5F0"/>' : '<circle cx="50" cy="50" r="40" fill="#FBF5F0"/>');
      return A.svg('0 0 100 100', body);
    }
    var say = c.el('div', 'du-rulebar'), card = c.el('div', 'du-card2'), peek = c.el('div', 'du-peek'), left = c.el('button', { class: 'du-bin l', 'data-side': '0' }), right = c.el('button', { class: 'du-bin r', 'data-side': '1' }), full = overlay(c);
    var w = stage(c, box, [say, c.el('div', 'du-belt', [peek, card]), c.el('div', 'du-bins', [left, right])]);
    w.insertBefore(full, w.firstChild); var bins = [left, right];
    function phase() { return r.n < S.SWITCH ? 0 : 1; }
    function draw() {
      if (r.n >= S.N) { card.textContent = ''; peek.textContent = ''; return; }
      var ph = phase(); say.textContent = ph ? 'Teď podle TVARU' : 'Podle BARVY'; say.className = 'du-rulebar' + (ph ? ' two' : '');
      bins.forEach(function (b, i) { b.innerHTML = icon(ph, i) + '<span>' + (ph ? (i ? 'hranaté' : 'kulaté') : (i ? 'modré' : 'malinové')) + '</span>'; });
      card.style.transform = 'none'; card.innerHTML = button(q.q[r.n]); peek.innerHTML = r.n + 1 < S.N ? button(q.q[r.n + 1]) : '';
    }
    function choose(side, t) {
      if (t < lockT || r.n >= S.N) return; var it = q.q[r.n];
      if (side !== S.side(it, r.n)) { r.e++; lockT = t + 450; c.save(r); c.haptic(45); c.shake(); card.style.transform = 'none'; var pen = c.el('div', 'du-pen', '+2,5 s'); box.appendChild(pen); setTimeout(function () { pen.remove(); }, 800); return; }
      r.n++; r.last = Math.round(t); c.save(r); c.haptic(8); c.prog(r.n / S.N, r.n + '/' + S.N);
      var ghost = c.el('div', 'du-card2 ghost'); ghost.innerHTML = button(it); card.parentNode.appendChild(ghost);
      anim(c, ghost, [{ transform: 'translate(0,0)', opacity: 1 }, { transform: 'translate(' + (side ? 160 : -160) + '%,40%)', opacity: 0 }], { duration: 230, easing: 'ease-in', fill: 'forwards' }); setTimeout(function () { ghost.remove(); }, c.reduced ? 0 : 240);
      if (r.n === S.SWITCH) { c.haptic(30); anim(c, say, [{ transform: 'scale(1.35)' }, { transform: 'scale(1)' }], { duration: 420 }); }
      draw(); if (r.n >= S.N) c.done(res(t));
    }
    function res(t) { var o = C.race(r.n, S.N, (r.n >= S.N ? t : c.D) + r.e * S.PEN, r.e); if (r.n < S.N) o.y = r.last; return o; }
    bins.forEach(function (b, i) { c.down(b, function (t) { choose(i, t); }); });
    c.touch(full, {
      down: function (x) { x0 = x; dx = 0; },
      move: function (x) { if (x0 === null) return; dx = x - x0; card.style.transform = 'translateX(' + f1(dx) + 'px) rotate(' + f1(dx / 14) + 'deg)'; },
      up: function (x, y, t, cancelled) { if (x0 === null) return; dx = x - x0; x0 = null; var W = box.getBoundingClientRect().width || 300; if (!cancelled && Math.abs(dx) > W * 0.1) choose(dx > 0 ? 1 : 0, t); else card.style.transform = 'none'; }
    });
    draw();
    return { force: function () { return res(c.D); }, _s: function () { return { n: r.n, side: r.n < S.N ? S.side(q.q[r.n], r.n) : 0 }; } };
  };

  /* ---------- Co se změnilo ---------- */
  var THINGS = [
    function (a, b) { return '<rect x="22" y="30" width="46" height="50" rx="9" fill="' + a + '"/><path d="M68 40h6q11 0 11 12t-11 12h-6" fill="none" stroke="' + a + '" stroke-width="8"/><rect x="22" y="44" width="46" height="8" fill="' + b + '"/>'; },
    function (a, b) { return '<path d="M12 46L50 14l38 32z" fill="' + b + '"/><rect x="22" y="42" width="56" height="42" rx="4" fill="' + a + '"/><rect x="43" y="58" width="15" height="26" rx="2" fill="#FBF5F0"/>'; },
    function (a) { return '<path d="M50 86C20 66 10 50 12 36C15 16 40 14 50 32C60 14 85 16 88 36C90 50 80 66 50 86Z" fill="' + a + '"/>'; },
    function (a, b) { return '<path d="M50 8C82 24 84 62 50 80C16 62 18 24 50 8z" fill="' + a + '"/><path d="M50 28V94M50 48L66 36M50 64L32 50" fill="none" stroke="' + b + '" stroke-width="5" stroke-linecap="round"/>'; },
    function (a, b) { return '<path d="M64 50L92 26v48z" fill="' + b + '"/><ellipse cx="42" cy="50" rx="34" ry="25" fill="' + a + '"/><circle cx="24" cy="43" r="6" fill="#FBF5F0"/><circle cx="23" cy="43" r="2.800" fill="#2B1E22"/>'; },
    function (a) { return '<circle cx="30" cy="34" r="18" fill="none" stroke="' + a + '" stroke-width="11"/><path d="M42 46l36 36M66 70l11-11M76 80l11-11" fill="none" stroke="' + a + '" stroke-width="11" stroke-linecap="round"/>'; },
    function (a, b) { return '<path d="M62 10a40 40 0 1 0 28 58A34 34 0 0 1 62 10z" fill="' + a + '"/><circle cx="34" cy="58" r="6" fill="' + b + '"/><circle cx="46" cy="76" r="4" fill="' + b + '"/>'; },
    function (a, b) { return '<circle cx="50" cy="54" r="34" fill="' + a + '"/><path d="M28 30q22-18 44 0" fill="none" stroke="' + b + '" stroke-width="9" stroke-linecap="round"/><path d="M19 52q31 18 62 0M24 70q26 14 52 0" fill="none" stroke="' + b + '" stroke-width="6" stroke-linecap="round"/>'; }];
  var TC = [['#BE4668', '#8F2F4C'], ['#3F6C8F', '#2C4F6B'], ['#4E8F6B', '#35694D'], ['#D9981A', '#8A5A3C']];
  Z.thing = function (it) { return A.svg('0 0 100 100', THINGS[it[0]](TC[it[1]][0], TC[it[1]][1])); };
  P.zmena = function (box, q, c) {
    var Q = M.zmena, s = c.saved || { n: 0, e: 0, ms: 0 }, mode, t0, t1, tiles, say = c.el('div', 'du-say'), bar = c.el('div', 'du-tm du-look', [c.el('i')]), lockT = 0;
    function cur() { return q.q[Math.min(2, s.n)]; }
    function build(t) {
      var x = cur(), b = box.getBoundingClientRect(), rows = x.a.length / x.c, sz = Math.floor(Math.min((b.width - 8 - 9 * (x.c - 1)) / x.c, (b.height - 80 - 9 * (rows - 1)) / rows, 130));
      var g = c.el('div', { class: 'du-g du-shelf', style: 'gap:9px;grid-template-columns:repeat(' + x.c + ',' + sz + 'px)' });
      tiles = x.a.map(function (it, i) { var k = c.el('button', { class: 'du-k', style: 'height:' + sz + 'px', 'data-i': String(i), 'aria-label': 'věc ' + (i + 1) }); k.innerHTML = Z.thing(it); c.down(k, function (t) { tap(i, t); }); g.appendChild(k); return k; });
      box.textContent = ''; box.appendChild(c.el('div', 'du-in', [say, bar, g]));
      mode = 'show'; t0 = t; say.textContent = 'Zapamatuj si polici ' + (s.n + 1) + ' ze 3'; box.setAttribute('data-mode', 'show'); box.setAttribute('data-ok', String(x.j)); bar.style.visibility = '';
    }
    function res() { var o = C.race(s.n, 3, (s.n >= 3 ? s.ms : c.D) + s.e * Q.PEN, s.e); if (s.n < 3) o.y = s.e * 100000 + Math.round(s.ms); return o; }
    function tap(i, t) {
      if (mode !== 'ask' || t < lockT) return; var x = cur();
      if (i !== x.j) { s.e++; lockT = t + 450; c.haptic(45); c.shake(); tiles[i].classList.add('bad'); var k = tiles[i]; setTimeout(function () { k.classList.remove('bad'); }, 450); var p = c.el('div', 'du-pen', '+3 s'); box.appendChild(p); setTimeout(function () { p.remove(); }, 800); c.save(s); return; }
      s.ms += Math.round(t - t1); s.n++; c.haptic(16); tiles[i].classList.add('ok'); c.save(s); c.prog(s.n / 3, s.n + '/3'); mode = 'good'; t0 = t; say.textContent = 'Správně';
    }
    build(c.t());
    return { frame: function (t) {
      if (mode === 'show') { bar.firstChild.style.transform = 'scaleX(' + Math.max(0, 1 - (t - t0) / cur().show).toFixed(3) + ')'; if (t - t0 > cur().show) { mode = 'curtain'; t0 = t; bar.style.visibility = 'hidden'; say.textContent = '…'; tiles.forEach(function (k) { k.classList.add('shut'); }); box.setAttribute('data-mode', 'curtain'); } }
      else if (mode === 'curtain' && t - t0 > Q.CURTAIN) { var x = cur(); tiles.forEach(function (k, i) { k.innerHTML = Z.thing(x.b[i]); k.classList.remove('shut'); }); mode = 'ask'; t1 = t; say.textContent = 'Co se změnilo?'; box.setAttribute('data-mode', 'ask'); }
      else if (mode === 'good' && t - t0 > 450) { if (s.n >= 3) c.done(res()); else build(t); }
    }, force: res, _s: function () { return { mode: mode, n: s.n, j: cur().j }; } };
  };

  /* ---------- Šoupačka ---------- */
  P.soupacka = function (box, q, c) {
    var Pz = M.soupacka, s = c.saved || { n: 0, last: 0, st: null }, st = s.st || q.q[Math.min(1, s.n)], okAt = 0, say = c.el('div', 'du-say'), fr = c.el('div', 'du-slide'), tiles = {};
    stage(c, box, [say, fr, c.el('div', 'du-sm', 'Cíl: 1 2 3 · 4 5 6 · 7 8 a prázdné')]);
    for (var v = 1; v <= 8; v++) (function (v) { var t = c.el('button', { class: 'du-tile', 'data-v': String(v), text: String(v) }); tiles[v] = t; fr.appendChild(t); c.down(t, function (at) { tap(v, at); }); })(v);
    function draw() {
      for (var i = 0; i < 9; i++) { var v = +st[i]; if (!v) continue; tiles[v].style.transform = 'translate(' + (i % 3) * 100 + '%,' + Math.floor(i / 3) * 100 + '%)'; tiles[v].classList.toggle('home', v === i + 1); }
      var txt = okAt ? 'Složeno!' : 'Hlavolam ' + (Math.min(1, s.n) + 1) + ' ze 2'; say.textContent = txt;
    }
    function save() { s.st = st; c.save(s); c.prog((s.n + (s.n < 2 ? Math.max(0, 1 - Pz.far(st) / 12) * 0.9 : 0)) / 2, s.n + '/2'); }
    function tap(v, t) {
      if (okAt || s.n >= 2) return; var nx = Pz.tap(st, st.indexOf(String(v))); if (nx === st) { c.haptic(20); return; }
      st = nx; s.last = Math.round(t); c.haptic(6); if (st === Pz.GOAL) { s.n++; okAt = t; c.haptic(30); } draw(); save();
    }
    function res() { return Pz.res(s.n, s.last, c.D, s.n >= 2 ? 0 : (st === Pz.GOAL ? 0 : Pz.far(st)), s.last); }
    draw();
    return { frame: function (t) { if (okAt && t - okAt > 700) { okAt = 0; if (s.n >= 2) c.done(res()); else { st = q.q[1]; draw(); save(); } } }, force: res, _s: function () { return { n: s.n, st: st, ok: !!okAt }; } };
  };

  /* ---------- Od mantinelu ---------- */
  P.odraz = function (box, q, c) {
    var O = M.odraz, s = c.saved || O.init(), ang = null, fly = null, mc = col(c), aiming = false;
    var B = board(c, 100, 140, 92, '<rect x="0" y="0" width="100" height="140" rx="7" fill="#C79A45"/><rect x="2" y="2" width="96" height="136" rx="5" fill="#3F5F48"/><rect x="2" y="2" width="96" height="3" fill="#2C4434"/>' +
      '<g class="tg"><ellipse rx="7" ry="6.400" fill="#2C4434"/><circle r="4.500" fill="#141C16"/><path d="M0 0v-16" stroke="#FBF5F0" stroke-width="1.400" stroke-linecap="round"/><path d="M0-16l10 3.500-10 3.500z" fill="#E8B23A"/></g><g class="wall"><rect height="6" rx="3" fill="#8A5A3C"/><rect height="2.200" rx="1.100" fill="#C9995F"/></g>' +
      '<path class="trail" fill="none" stroke="#FBF5F0" stroke-opacity=".35" stroke-width="1.200" stroke-linejoin="round"/><path class="aim" fill="none" stroke="#FBF5F0" stroke-width="1.800" stroke-linecap="round" stroke-dasharray="0.100 5"/><g class="ball"><ellipse cx="1" cy="2.500" rx="3.800" ry="2.500" fill="#000" opacity=".3"/><circle r="' + O.R + '" fill="' + mc + '" stroke="#FBF5F0" stroke-width="1"/></g>');
    var tg = B.q('.tg'), wall = B.q('.wall'), aim = B.q('.aim'), trail = B.q('.trail'), ball = B.q('.ball'), say = c.el('div', 'du-say'), tr = Z.tries(c, O.N), full = overlay(c); tr.el.className += ' five';
    stage(c, box, [say, B.el, tr.el], full);
    function Q() { return q.q[Math.min(O.N - 1, s.a.length)]; }
    function show() { tr.set(s.a, function (x) { return C.dec(x / 10, 1); }); }
    function setup() { var x = Q(); move(tg, x.t[0], x.t[1]); [].forEach.call(wall.children, function (e, i) { e.setAttribute('x', f1(x.wall[0])); e.setAttribute('y', f1(x.wall[1] - 3 + (i ? 0.6 : 0))); e.setAttribute('width', f1(x.wall[2] - x.wall[0])); }); move(ball, O.BX, O.BY); aim.setAttribute('d', ''); trail.setAttribute('d', ''); say.textContent = 'Zamiř a pusť'; show(); }
    function aimAt(x, y) {
      var u = B.unit(x, y), a = Math.atan2(O.BY - u[1], u[0] - O.BX); if (a < 0) a = u[0] < O.BX ? Math.PI : 0; ang = clamp(a, 0.14, Math.PI - 0.14);
      aim.setAttribute('d', 'M' + f1(O.BX + Math.cos(ang) * 6) + ' ' + f1(O.BY - Math.sin(ang) * 6) + 'L' + f1(O.BX + Math.cos(ang) * 34) + ' ' + f1(O.BY - Math.sin(ang) * 34));
    }
    c.touch(full, {
      down: function (x, y) { if (fly || s.a.length >= O.N) return; aiming = true; aimAt(x, y); },
      move: function (x, y) { if (aiming) aimAt(x, y); },
      up: function (x, y, t, cancelled) {
        if (!aiming) return; aiming = false; if (cancelled) { aim.setAttribute('d', ''); ang = null; return; }
        var p = O.path(Q(), ang), sc = O.score(p.d); fly = { p: p, t: t, sc: sc, dur: p.len / O.LEN * 950, told: false }; s.a.push(sc); s.last = Math.round(t); c.save(s); c.haptic(14); aim.setAttribute('d', ''); c.prog(s.a.length / O.N, s.a.length + '/' + O.N);
      }
    });
    setup();
    return { frame: function (t) {
      if (!fly) return; var k = clamp((t - fly.t) / fly.dur, 0, 1), left = (1 - (1 - k) * (1 - k * 0.4)) * fly.p.len, pts = fly.p.pts, d = 'M' + f1(pts[0][0]) + ' ' + f1(pts[0][1]), x = pts[0][0], y = pts[0][1];
      for (var i = 1; i < pts.length; i++) { var seg = Math.hypot(pts[i][0] - x, pts[i][1] - y); if (left >= seg) { left -= seg; x = pts[i][0]; y = pts[i][1]; d += 'L' + f1(x) + ' ' + f1(y); } else { var f = seg ? left / seg : 0; x += (pts[i][0] - x) * f; y += (pts[i][1] - y) * f; d += 'L' + f1(x) + ' ' + f1(y); break; } }
      move(ball, x, y); trail.setAttribute('d', d);
      if (k >= 1 && !fly.told) { fly.told = true; say.textContent = fly.p.d <= O.HIT ? 'V jamce!' : (fly.sc < 150 ? 'Těsně!' : 'Vedle'); show(); if (fly.p.d <= O.HIT) c.haptic(30); }
      if (t - fly.t > fly.dur + 550) { fly = null; if (s.a.length >= O.N) c.done(O.res(s)); else setup(); }
    }, force: function () { return O.res(s); }, _s: function () { return { i: s.a.length, fly: !!fly }; }, _b: B };
  };

  /* ---------- Mouchy ---------- */
  P.mouchy = function (box, q, c) {
    var F = M.mouchy, s = c.saved || F.init(), full = c.el('div', { class: 'du-full', 'data-hit': '1' });
    function fly(bee) {
      return '<g>' + '<ellipse cx="1.500" cy="7" rx="5" ry="2" fill="#000" opacity=".16"/><g class="wg"><ellipse cx="-5.500" cy="-2" rx="5" ry="3" transform="rotate(25 -5.500 -2)" fill="#fff" stroke="#9C8287" stroke-width=".6"/><ellipse cx="5.500" cy="-2" rx="5" ry="3" transform="rotate(-25 5.500 -2)" fill="#fff" stroke="#9C8287" stroke-width=".6"/></g>' +
        (bee ? '<ellipse rx="5.200" ry="6.800" fill="#E8B23A"/><path d="M-4.800-2H4.800M-5 2H5" stroke="#2B1E22" stroke-width="2.200"/><circle cy="-6.500" r="3" fill="#2B1E22"/><path d="M-1.500 6.500L0 9.500L1.500 6.500z" fill="#2B1E22"/>' : '<ellipse rx="3.800" ry="5.400" fill="#2B1E22"/><circle cy="-5.500" r="2.800" fill="#2B1E22"/><circle cx="-1.600" cy="-6.300" r="1.100" fill="#B8323A"/><circle cx="1.600" cy="-6.300" r="1.100" fill="#B8323A"/>') + '</g>';
    }
    var cloth = '<rect width="100" height="130" rx="8" fill="#F4E9DA"/>', i; for (i = 1; i < 5; i++) cloth += '<rect x="' + (i * 20 - 4) + '" width="8" height="130" fill="#BE4668" opacity=".08"/>'; for (i = 1; i < 7; i++) cloth += '<rect y="' + (i * 19 - 4) + '" width="100" height="8" fill="#BE4668" opacity=".08"/>';
    var B = board(c, 100, 130, 46, cloth + '<g class="fx"></g><g class="bugs">' + fly(0) + fly(0) + fly(0) + fly(1) + '</g>'), bugs = B.q('.bugs'), fx = B.q('.fx'), say = c.el('div', 'du-say');
    stage(c, box, [say, B.el], full);
    function info() { say.textContent = s.hit + ' ' + C.plural(s.hit, 'moucha', 'mouchy', 'much') + (s.miss ? ' · ' + s.miss + '× vedle' : '') + (s.bee ? ' · ' + s.bee + '× včela' : ''); }
    function splat(x, y, hit) {
      fx.insertAdjacentHTML('beforeend', '<g transform="translate(' + f1(x) + ' ' + f1(y) + ')"><g>' + (hit ? '<path d="M-7-2L-3-3L-2-8L1-4L6-6L4-1L9 1L4 3L5 8L0 4L-5 7L-4 2L-9 1Z" fill="#8F2F4C" opacity=".75"/>' : '<circle r="7" fill="none" stroke="#9C8287" stroke-width="1.600"/>') + '</g></g>');
      var e = fx.lastChild; anim(c, e, [{ opacity: 1 }, { opacity: 0 }], { duration: 700, fill: 'forwards' }); setTimeout(function () { e.remove(); }, 720);
    }
    function draw(t) {
      for (var i = 0; i < F.SLOTS; i++) {
        var p = F.pos(q, s, i, t), e = bugs.children[i]; if (!p) { e.setAttribute('opacity', '0'); continue; }
        var n = F.pos(q, s, i, t + 60) || p; e.setAttribute('opacity', '1'); move(e, p[0], p[1], ' rotate(' + f1(Math.atan2(n[0] - p[0], p[1] - n[1]) * 180 / Math.PI) + ')');
        e.children[1].setAttribute('opacity', (Math.floor(t / 45) + i) % 2 && !c.reduced ? '.45' : '.85');
      }
    }
    c.touch(full, { down: function (x, y, t) {
      var u = B.unit(x, y), r = F.tap(q, s, u[0], u[1], t); if (!r) return; splat(u[0], u[1], r.k !== 'miss');
      if (r.k === 'fly') c.haptic(12); else { c.haptic(45); c.shake(); }
      info(); if (r.k === 'bee') say.textContent = 'Au, včela!'; c.save(s); c.prog(Math.min(1, t / c.D), String(s.hit), s.hit); draw(t);
    } });
    info(); draw(c.t());
    return { frame: function (t) { draw(t); }, force: function () { return F.res(s); }, _s: s, _b: B };
  };

  /* ---------- Kolovrátek ---------- */
  P.klika = function (box, q, c) {
    var W = M.klika, s = W.init(), sv = c.saved, t0 = c.t(), last = null, wheel = 0, seg = -9, lastSave = 0, mc = col(c), MAX = 1.8, CX = 50, CY = 88;
    if (sv) { s.in = sv.in; s.dev = sv.dev; s.n = sv.n; s.t = Math.floor(Math.max(0, t0) / W.STEP) * W.STEP; }
    function ang(v) { return -90 + clamp(v / MAX, 0, 1) * 180; }
    function arc(a, b, r, cy) { function p(d) { var x = (d - 90) * Math.PI / 180; return f1(50 + Math.cos(x) * r) + ' ' + f1(cy + Math.sin(x) * r); } return 'M' + p(a) + 'A' + r + ' ' + r + ' 0 0 1 ' + p(b); }
    var g = '<rect x="6" y="46" width="88" height="86" rx="10" fill="#8A5A3C"/><rect x="6" y="46" width="88" height="8" rx="4" fill="#B07C55"/><path d="M11 40a39 39 0 0 1 78 0z" fill="#FBF5F0"/><path d="' + arc(-90, 90, 33, 40) + '" fill="none" stroke="#EFE0D0" stroke-width="9"/><path class="band" fill="none" stroke="#4E8F6B" stroke-width="9"/><g class="nd"><rect x="48.900" y="8" width="2.200" height="33" rx="1.100" fill="#B8323A"/></g><circle cx="50" cy="40" r="5" fill="#C79A45"/>' +
      '<circle cx="50" cy="' + CY + '" r="36" fill="#5F3B26"/><circle cx="50" cy="' + CY + '" r="32" fill="#C79A45"/><circle cx="50" cy="' + CY + '" r="26" fill="#F0D191"/><path d="M' + (CX - 19) + ' ' + (CY - 14) + 'a24 24 0 0 1 14-9" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/><g class="wh"><rect x="47.500" y="' + (CY - 28) + '" width="5" height="30" rx="2.500" fill="#6D5024"/><circle cx="50" cy="' + (CY - 27) + '" r="7.500" fill="' + mc + '"/><circle cx="48" cy="' + (CY - 29) + '" r="2" fill="#fff" opacity=".6"/></g><circle cx="50" cy="' + CY + '" r="5" fill="#6D5024"/>';
    var B = board(c, 100, 134, 74, g), band = B.q('.band'), nd = B.q('.nd'), wh = B.q('.wh'), say = c.el('div', 'du-say'), full = overlay(c);
    stage(c, box, [say, B.el, c.el('div', 'du-sm', 'Toč po směru hodinových ručiček')], full);
    function draw(t) {
      var v = W.target(q, t), i = Math.floor((t - W.GRACE) / W.SEG); nd.setAttribute('transform', 'rotate(' + f1(ang(s.sp)) + ' 50 40)');
      if (v !== seg) { seg = v; band.setAttribute('d', arc(ang(v - W.BAND), ang(v + W.BAND), 33, 40)); anim(c, band, [{ opacity: 0 }, { opacity: 1 }], { duration: 300 }); if (i > 0) c.haptic(14); }
      var d = s.sp - v, txt = t < W.GRACE ? 'Roztoč to' : (Math.abs(d) <= W.BAND ? 'Takhle! ' + C.sec(s.in, 1) + ' s' : (d < 0 ? 'Rychleji' : 'Pomaleji')); if (say.textContent !== txt) say.textContent = txt;
    }
    function turnTo(x, y, t) {
      var u = B.unit(x, y), dx = u[0] - CX, dy = u[1] - CY; if (Math.hypot(dx, dy) < 6) { last = null; return; }
      var a = Math.atan2(dy, dx) / (2 * Math.PI);
      if (last !== null) { var d = a - last; if (d > 0.5) d -= 1; if (d < -0.5) d += 1; W.turn(s, t, d); wheel += d * 360; wh.setAttribute('transform', 'rotate(' + f1(wheel) + ' ' + CX + ' ' + CY + ')'); }
      last = a;
    }
    c.touch(full, { down: function (x, y, t) { last = null; turnTo(x, y, t); }, move: function (x, y, t) { turnTo(x, y, t); }, up: function () { last = null; } });
    draw(t0);
    return { frame: function (t) {
      W.run(q, s, Math.min(t, c.D)); draw(t);
      if (t - lastSave > 500) { lastSave = t; c.save({ in: s.in, dev: s.dev, n: s.n }); c.prog(Math.min(1, t / c.D), C.sec(s.in, 1) + ' s', s.in); }
    }, force: function () { W.run(q, s, c.D); return W.res(s); }, _s: s, _b: B, _c: [CX, CY] };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Souboje — hrací plochy třetí sady. Pravidla a body jsou v 13_models2.js. */
(function (G) {
  'use strict';
  var Z = G.TukDUEL = G.TukDUEL || {};
  var C = Z.core, A = Z.art, K = A.K, P = Z.play, M = Z.model, kit = Z.kit, board = kit.board, move = kit.move, stage = kit.stage, anim = kit.anim, col = kit.col, f1 = kit.f1;
  function show(c, box, kids) { box.textContent = ''; var w = c.el('div', 'du-in', kids); box.appendChild(w); return w; }
  function ball(r) { return '<circle r="' + r + '" fill="#D9793A"/><path d="M' + -r + ' 0H' + r + 'M0 ' + -r + 'V' + r + 'M' + -r * 0.7 + ' ' + -r * 0.7 + 'Q0 0 ' + -r * 0.7 + ' ' + r * 0.7 + 'M' + r * 0.7 + ' ' + -r * 0.7 + 'Q0 0 ' + r * 0.7 + ' ' + r * 0.7 + '" fill="none" stroke="#5F3B26" stroke-width="' + f1(r * 0.13) + '"/>'; }
  Z.ball = ball;

  /* ---------- Na koš ---------- */
  P.kos = function (box, q, c) {
    var B = M.kos, s = c.saved || B.init(), full = c.el('div', { class: 'du-full', 'data-hit': '1' }), shot = null, HY = 34, BY = 116;
    var floor = '<rect width="100" height="130" rx="8" fill="#E7C08A"/>'; for (var i = 1; i < 6; i++) floor += '<path d="M' + i * 16.7 + ' 0V130" stroke="#D3A768" stroke-width=".8"/>';
    floor += '<path d="M14 130V112a36 36 0 0 1 72 0V130" fill="none" stroke="#fff" stroke-width="1.6" opacity=".8"/>';
    var g = floor + '<g class="hb"><rect x="-17" y="-26" width="34" height="23" rx="2.5" fill="#fff" stroke="#2B1E22" stroke-width="1.6"/><rect x="-7" y="-15" width="14" height="10" fill="none" stroke="#BE4668" stroke-width="1.6"/></g><g class="bl">' + ball(6.4) + '</g>' +
      '<g class="hf"><path d="M-9.500 0L-6 13M-4 0L-2.500 14M4 0L2.500 14M9.500 0L6 13M-8.500 4H8.500M-7.300 9H7.300" stroke="#fff" stroke-width="1.100" fill="none"/><rect x="-10.500" y="-1.600" width="21" height="3.400" rx="1.700" fill="#C0392B"/></g><g class="fx"></g>';
    var W = board(c, 100, 130, 46, g), hb = W.q('.hb'), hf = W.q('.hf'), bl = W.q('.bl'), fx = W.q('.fx'), say = c.el('div', 'du-say');
    stage(c, box, [say, W.el], full);
    function info(t) { var x = B.res(s).x; say.textContent = t || (x + ' ' + C.plural(x, 'bod', 'body', 'bodů')); }
    function pop(x, txt, cl) { fx.insertAdjacentHTML('beforeend', '<text x="' + f1(x) + '" y="24" text-anchor="middle" font-size="13" font-weight="700" fill="' + cl + '" stroke="#fff" stroke-width="3" paint-order="stroke">' + txt + '</text>'); var e = fx.lastChild; anim(c, e, [{ opacity: 1, transform: 'translateY(0)' }, { opacity: 0, transform: 'translateY(-12px)' }], { duration: 700, fill: 'forwards' }); setTimeout(function () { e.remove(); }, 700); }
    function draw(t) {
      var hx = B.hoop(q, t); move(hb, hx, HY); move(hf, hx, HY);
      if (!shot) { move(bl, B.x(q, s), BY); return; }
      var u = (t - shot.t) / B.FLY, x = shot.x, y, k = 1;
      if (u < 1) { y = BY + (HY - BY) * (1 - (1 - u) * (1 - u)) - 10 * Math.sin(Math.PI * u); k = 1 - 0.18 * u; }
      else {
        if (!shot.said) { shot.said = 1; if (shot.k === 'miss') { c.haptic(8); info(Math.abs(shot.d) < 13 ? 'O obroučku!' : 'Vedle'); } else { c.haptic(shot.k === 'clean' ? 40 : 20); pop(hx, shot.k === 'clean' ? '+3' : '+2', shot.k === 'clean' ? '#B9821B' : '#35694D'); info(); } }
        var w = (t - shot.t - B.FLY) / B.LOAD; k = 0.82;
        if (shot.k === 'miss') { x = shot.x - (shot.d > 0 ? 1 : -1) * 22 * w; y = HY + 40 * w * w; } else { x = shot.x + (hx - shot.x) * Math.min(1, w * 2); y = HY + 26 * w; }
        if (w >= 1) { shot = null; move(bl, B.x(q, s), BY); return; }
      }
      move(bl, x, y, ' scale(' + k.toFixed(2) + ')');
    }
    c.down(full, function (t) { var r = B.shoot(q, s, t); if (!r) return; shot = r; c.save(s); c.haptic(10); var x = B.res(s).x; c.prog(Math.min(1, t / c.D), String(x), x); });
    info(s.n ? '' : 'Ťukni a hoď'); draw(c.t());
    return { frame: draw, force: function () { return B.res(s); }, _s: s, _b: W };
  };

  /* ---------- Kolečko od ruky ---------- */
  P.kruh = function (box, q, c) {
    var O = M.kruh, a = (c.saved && c.saved.a) || [], pts = null, lock = 0, mc = col(c), full = c.el('div', { class: 'du-full', 'data-drag': '1' }), tr = Z.tries(c, O.N), say = c.el('div', 'du-say', 'Nakresli kolečko jedním tahem');
    var lines = ''; for (var i = 1; i < 11; i++) lines += '<path d="' + (i < 10 ? 'M' + i * 10 + ' 0V110' : '') + 'M0 ' + i * 10 + 'H100" stroke="#E6DCCF" stroke-width=".6"/>';
    var W = board(c, 100, 110, 104, '<rect width="100" height="110" rx="6" fill="#FFFDF8"/>' + lines + '<circle class="id" fill="none" stroke="#4E8F6B" stroke-width="1.200" stroke-dasharray="3 2.500" opacity="0"/><path class="ln" fill="none" stroke="' + mc + '" stroke-width="2.600" stroke-linecap="round" stroke-linejoin="round"/>'), ln = W.q('.ln'), id = W.q('.id');
    stage(c, box, [say, W.el, tr.el], full);
    function fmt(x) { return C.dec(x / 10, 1) + ' %'; }
    function show() { tr.set(a, fmt); }
    function path() { ln.setAttribute('d', pts && pts.length ? 'M' + pts.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') : ''); }
    function add(x, y) { var u = W.unit(x, y), l = pts[pts.length - 1]; u = [Math.max(0, Math.min(100, u[0])), Math.max(0, Math.min(110, u[1]))]; if (!l || Math.hypot(u[0] - l[0], u[1] - l[1]) > 0.5) pts.push(u); }
    c.touch(full, {
      down: function (x, y, t) { if (t < lock || a.length >= O.N) return; pts = []; id.setAttribute('opacity', '0'); add(x, y); path(); say.textContent = 'A dokola…'; },
      move: function (x, y) { if (!pts) return; add(x, y); path(); },
      up: function (x, y, t) {
        if (!pts) return; var r = O.rate(pts); pts = null;
        if (r.why) { say.textContent = { open: 'Dotáhni ho až dokola', small: 'Větší! Tohle je puntík', twice: 'Stačí jednou dokola', short: 'Kresli jedním tahem' }[r.why]; c.haptic(30); return; }
        a.push(r.err); lock = t + 420; id.setAttribute('cx', f1(r.c[0])); id.setAttribute('cy', f1(r.c[1])); id.setAttribute('r', f1(r.r)); id.setAttribute('opacity', '1');
        say.textContent = r.err < 25 ? 'Jako podle kružítka!' : (r.err < 50 ? 'Pěkné kolečko' : (r.err < 90 ? 'Trochu šišaté' : 'Spíš brambora')); c.haptic(r.err < 50 ? 30 : 12); c.save({ a: a }); show(); c.prog(a.length / O.N, a.length + '/' + O.N);
        if (a.length >= O.N) setTimeout(function () { c.done(O.res(a)); }, 650);
      } });
    show();
    return { force: function () { return O.res(a); }, _a: a, _b: W };
  };

  /* ---------- Okna v noci ---------- */
  P.okna = function (box, q, c) {
    var N = M.okna, R, lit = {}, mode = 'look', from = 0, btn = [], say, look;
    function build() {
      lit = {}; btn = []; mode = 'look'; from = c.t(); say = c.el('div', 'du-say', 'Zapamatuj si, kde se svítí'); look = c.el('div', 'du-look', [c.el('i')]);
      var g = c.el('div', 'du-okna'); for (var i = 0; i < 20; i++) (function (i) { var b = c.el('button', { class: 'du-okno', 'data-i': String(i), 'aria-label': 'okno ' + (i + 1) }); c.down(b, function (t) { tap(i, b, t); }); btn.push(b); g.appendChild(b); })(i);
      q.q[R.r.n].forEach(function (i) { btn[i].classList.add('lit'); });
      show(c, box, [say, c.el('div', 'du-house', [c.el('div', 'du-roof'), g]), look]); box.setAttribute('data-mode', 'look');
    }
    function tap(i, b, t) {
      if (mode !== 'ask' || R.locked() || lit[i]) return; var w = q.q[R.r.n];
      if (w.indexOf(i) < 0) { R.bad(b); return; } lit[i] = 1; b.classList.add('lit'); c.haptic(8);
      if (Object.keys(lit).length >= w.length) { mode = 'wait'; R.ok(t); }
    }
    R = Z.racer(box, c, 3, N.PEN, build); build();
    return { frame: function (t) {
      if (mode !== 'look') return; var u = (t - from) / N.SHOW[R.r.n]; look.firstChild.style.transform = 'scaleX(' + Math.max(0, 1 - u).toFixed(3) + ')';
      if (u >= 1) { mode = 'ask'; box.setAttribute('data-mode', 'ask'); look.style.visibility = 'hidden'; btn.forEach(function (b) { b.classList.remove('lit'); }); say.textContent = 'Rozsviť ' + q.q[R.r.n].length + ' ' + C.plural(q.q[R.r.n].length, 'okno', 'okna', 'oken'); }
    }, force: R.res, _st: function () { return { mode: mode, n: R.r.n, left: (q.q[R.r.n] || []).filter(function (i) { return !lit[i]; }) }; } };
  };

  /* ---------- Přesmyčka ---------- */
  P.slovo = function (box, q, c) {
    var R, k = 0;
    function next() {
      k = 0; var x = q.q[R.r.n], n = x.w.length, sl = [], i, row = c.el('div', 'du-slova'), ks = c.el('div', { class: 'du-pism', style: '--n:' + (n > 4 ? 3 : 2) });
      for (i = 0; i < n; i++) { sl.push(c.el('span')); row.appendChild(sl[i]); }
      x.o.forEach(function (j) { var ch = x.w[j], b = c.el('button', { class: 'du-k', 'data-v': ch, text: ch }); c.down(b, function (t) {
        if (R.locked() || b.classList.contains('ok')) return; if (ch !== x.w[k]) { R.bad(b); return; }
        b.classList.add('ok'); sl[k].textContent = ch; sl[k].className = 'f'; k++; if (k >= n) R.ok(t); else c.haptic(8); }); ks.appendChild(b); });
      show(c, box, [c.el('div', { class: 'du-say', text: 'Nápověda: ' + x.k }), row, ks]);
    }
    R = Z.racer(box, c, 3, M.slovo.PEN, next); next();
    return { force: R.res, _st: function () { var x = q.q[R.r.n]; return { n: R.r.n, ch: x && x.w[k] }; } };
  };

  /* ---------- Drobné ---------- */
  var CO = { 1: ['#C9C1C4', '#8F868B', 40], 2: ['#C9C1C4', '#8F868B', 43], 5: ['#C9C1C4', '#8F868B', 46], 10: ['#C98A5A', '#8A5A3C', 46], 20: ['#E8C35A', '#A9821F', 48], 50: ['#E8C35A', '#8A5A3C', 50] };
  function coin(v) { var o = CO[v], in50 = v === 50 ? '<circle cx="50" cy="50" r="33" fill="#C98A5A"/>' : ''; return A.svg('0 0 100 104', '<circle cx="50" cy="54" r="' + (o[2] - 1) + '" fill="#1F1519" opacity=".35"/><circle cx="50" cy="50" r="' + (o[2] - 1) + '" fill="' + o[1] + '"/><circle cx="50" cy="50" r="' + (o[2] - 5) + '" fill="' + o[0] + '"/>' + in50 + '<text x="50" y="64" text-anchor="middle" font-size="40" font-weight="700" fill="#2B1E22">' + v + '</text>'); }
  Z.coin = coin;
  P.drobne = function (box, q, c) {
    var R, on, sum;
    function next() {
      on = {}; sum = 0; var x = q.q[R.r.n], have = c.el('b', null, '0 Kč'), g = c.el('div', 'du-mince');
      x.c.forEach(function (v, i) { var b = c.el('button', { class: 'du-minc', 'data-i': String(i), 'data-v': String(v), 'aria-label': v + ' korun' }); b.innerHTML = coin(v); c.down(b, function (t) {
        if (R.locked()) return;
        if (on[i]) { delete on[i]; sum -= v; b.classList.remove('on'); }
        else { if (sum + v > x.v) { R.bad(); b.classList.add('bad'); setTimeout(function () { b.classList.remove('bad'); }, 450); return; } on[i] = 1; sum += v; b.classList.add('on'); }
        have.textContent = sum + ' Kč'; if (sum === x.v) R.ok(t); else c.haptic(8); }); g.appendChild(b); });
      show(c, box, [c.el('div', 'du-uct', [c.el('div', null, [c.el('span', null, 'Zaplať'), c.el('strong', null, x.v + ' Kč')]), c.el('div', null, [c.el('span', null, 'Dáváš'), have])]), g]);
    }
    R = Z.racer(box, c, 4, M.drobne.PEN, next); next();
    return { force: R.res, _st: function () { var x = q.q[R.r.n]; if (!x) return null; for (var m = 1; m < 256; m++) { var s = 0, l = []; for (var i = 0; i < 8; i++) if (m >> i & 1) { s += x.c[i]; l.push(i); } if (s === x.v && Object.keys(on).every(function (k) { return m >> k & 1; })) return { n: R.r.n, left: l.filter(function (i) { return !on[i]; }) }; } return { n: R.r.n, left: [], back: Object.keys(on)[0] }; } };
  };

  /* ---------- Kolik je hodin ---------- */
  function clock(m) {
    var g = '<circle cx="50" cy="50" r="47" fill="#8A5A3C"/><circle cx="50" cy="50" r="42" fill="#FFFDF8"/>', i;
    for (i = 0; i < 12; i++) g += '<path d="M50 ' + (i % 3 ? 11 : 10) + 'V' + (i % 3 ? 15 : 19) + '" transform="rotate(' + i * 30 + ' 50 50)" stroke="#2B1E22" stroke-width="' + (i % 3 ? 2 : 4) + '" stroke-linecap="round"/>';
    return g + '<path d="M50 52V29" transform="rotate(' + m / 2 + ' 50 50)" stroke="#2B1E22" stroke-width="6.500" stroke-linecap="round"/><path d="M50 54V17" transform="rotate(' + (m % 60) * 6 + ' 50 50)" stroke="#BE4668" stroke-width="3.600" stroke-linecap="round"/><circle cx="50" cy="50" r="4.500" fill="#2B1E22"/>';
  }
  Z.clock = clock;
  function four(c, box, R, top, list, ok, cls) {
    var g = c.el('div', 'du-ctyri ' + cls); list.forEach(function (h, i) { var b = c.el('button', { class: 'du-k', 'data-i': String(i), 'aria-label': 'možnost ' + (i + 1) }); b.innerHTML = h; c.down(b, function (t) { if (R.locked()) return; if (i === ok) R.ok(t); else R.bad(b); }); g.appendChild(b); });
    show(c, box, [top, g]).setAttribute('data-ok', String(ok));
  }
  P.hodiny = function (box, q, c) {
    var R; function next() { var x = q.q[R.r.n]; four(c, box, R, c.el('div', 'du-cas', x.t), x.o.map(function (m) { return A.svg('0 0 100 100', clock(m)); }), x.o.indexOf(x.v), 'hod'); }
    R = Z.racer(box, c, 5, M.hodiny.PEN, next); next(); return { force: R.res };
  };

  /* ---------- Otočený tvar ---------- */
  function cells(a, fill) { var w = 0, h = 0; a.forEach(function (p) { w = Math.max(w, p[0] + 1); h = Math.max(h, p[1] + 1); }); return A.svg('-2 -2 84 84', a.map(function (p) { return '<rect x="' + ((4 - w) * 10 + p[0] * 20 + 0.8) + '" y="' + ((4 - h) * 10 + p[1] * 20 + 0.8) + '" width="18.400" height="18.400" rx="4" fill="' + fill + '" stroke="#2B1E22" stroke-width="1.600"/>'; }).join('')); }
  Z.cells = cells;
  P.tvar = function (box, q, c) {
    var R; function next() { var x = q.q[R.r.n], t = c.el('div', 'du-vzor'); t.innerHTML = cells(x.a, '#E8B23A'); four(c, box, R, t, x.o.map(function (o) { return cells(o, col(c)); }), x.i, 'tv'); }
    R = Z.racer(box, c, 4, M.tvar.PEN, next); next(); return { force: R.res };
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
    /* drží se poslední tři zápasy (ids = ten poslední, tomu rozumí i stará appka) */
    put: function (r, a, api) { var c = Z.last.get(r); if (c && c.at >= a.at) return; a = { at: a.at, ids: a.ids, m: [a.ids].concat(C.recent(c)).slice(0, 3) }; ls('tuk:duel:last:' + r, JSON.stringify(a)); if (api) try { api.store.set('last', a).catch(function () {}); } catch (e) {} },
    pull: function (r, api) { try { return api.store.get('last').then(function (a) { var c = Z.last.get(r); if (a && Array.isArray(a.ids) && !(c && c.at >= a.at)) ls('tuk:duel:last:' + r, JSON.stringify(a)); }, function () {}); } catch (e) { return Promise.resolve(); } }
  };

  Z.mount = function (stage, api, view) {
    var ui = api.ui, el = ui.el, me = view.me, ot = view.other, names = view.names, v = view, dead = false, KEY = 'tuk:duel:r:' + view.id + ':' + me;
    Z.ui = el; Z.addCss();
    var a_ = function (r) { return r === 'teri' ? 'a' : ''; }, gen = { teri: 'Teri', miki: 'Mikiho' }, dat = { teri: 'Teri', miki: 'Mikimu' };
    var now = function () { return api.now(); };
    var pulled = Z.last.pull(me, api), H = C.H;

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
        /* prst se souřadnicemi: h.down/move/up(x, y, t); druhý prst se nepočítá */
        touch: function (e, h) {
          var id = null, live = function () { return cur && cur.key === key && !cur.res; };
          e.addEventListener('pointerdown', function (ev) { if (ev.button > 0 || !live() || (id !== null && !ev.isPrimary)) return; ev.preventDefault(); id = ev.pointerId; try { e.setPointerCapture(id); } catch (z) {} if (h.down) h.down(ev.clientX, ev.clientY, c.at(ev)); });
          e.addEventListener('pointermove', function (ev) { if (ev.pointerId !== id || !live() || !h.move) return; var l = ev.getCoalescedEvents ? ev.getCoalescedEvents() : null; (l && l.length ? l : [ev]).forEach(function (m) { if (live()) h.move(m.clientX, m.clientY, c.at(ev)); }); });
          ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { e.addEventListener(n, function (ev) { if (ev.pointerId !== id) return; id = null; if (live() && h.up) h.up(ev.clientX, ev.clientY, c.at(ev), n !== 'pointerup'); }); });
        },
        ring: ring,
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
      if (!cur || !cur.res || v.done) return; var s = C.eff(C.clone(v.state), now()), p = s.p, mine = (p.k === 'round' && keyOf(s) === cur.key) ? p.r[me] : (p.k === 'res' && p.i === cur.i && (s.tr || 0) === cur.tr ? H(s)[cur.i].r[me] : true);
      if (mine || Date.now() - sendAt < 1300) return; sendAt = Date.now();
      doAct({ t: 'res', i: cur.i, tr: cur.tr, r: cur.res }).then(function () { if (!dead) paint(); });
    }
    function frame() {
      raf = 0; if (dead || !cur || !E || E.p.k !== 'round') return;
      var t = now() - cur.t0;
      if (t < 0) { var cd = ov.querySelector('.du-cd'), n = String(Math.max(1, Math.min(E.p.go ? 3 : 99, Math.ceil(-t / 1000)))); if (cd && cd.textContent !== n) { cd.textContent = n; if (+n <= 3) { api.haptic(8); anim(cd, [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } } }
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
    /* ---------- úvod kola: co dělat, jak se boduje, ukázka gesta a „Jasné" ---------- */
    function introCard(p, id, d) {
      var rdy = C.ver(E) >= 2 ? el('button', { class: 'du-rdy', 'data-act': 'rdy', text: 'Jasné', onclick: function () { var s = E; userAct({ t: 'rdy', i: s.p.i, tr: s.tr || 0 }); } }) : null;
      return box([el('div', { class: 'du-tag' + (p.i === C.ROUNDS - 1 ? ' dbl' : (p.i >= C.ROUNDS ? ' tie' : '')), text: rname(p.i) }), el('h3', { 'data-intro': id, text: d.name }), Z.demo(id, el, anim), el('p', 'du-rule', d.rule), el('div', 'du-how', d.how),
        el('div', 'du-rrow', [el('div', 'du-cd', ''), rdy]), rdy ? el('div', { class: 'du-sm du-other', role: 'status' }) : null], ' pop du-intro');
    }
    function paintReady(p, n) {
      var b = ov.querySelector('.du-rdy'), o = ov.querySelector('.du-other'); if (!b || !o) return;
      var rd = p.rd || {}, mine = !!rd[me], theirs = !!rd[ot], go = !!p.go, late = n >= p.t0 - T.LEAD;
      var txt = go ? 'Jdeme na to' : (mine ? 'Připraven' + a_(me) : 'Jasné'); if (b.textContent !== txt) b.textContent = txt;
      b.disabled = mine || go || late; b.classList.toggle('on', mine || go);
      var w = go || late ? '' : (mine ? names[ot] + ' ještě čte…' : (theirs ? names[ot] + ' už je připraven' + a_(ot) + '.' : (here() ? 'Až ťuknete oba, začne to hned.' : names[ot] + ' tu teď není.')));
      if (o.textContent !== w) o.textContent = w;
    }
    function resCell(r, h, i) {
      var d = C.D[h.d], x = h.r[r], win = h.w === r || h.w === 'draw';   /* remíza: bod berou oba, svítí obě desky */
      return el('div', { class: 'du-r' + (win ? ' win' : ''), 'data-r': r }, [el('div', 'nm', r === me ? 'Ty' : names[r]), el('div', 'v', x ? d.show(x) : '—'), el('div', 's', x ? d.note(x) : 'neodehráno'), el('div', { class: 'du-pt' + (win ? '' : ' no'), text: '+' + C.pts(i) })]);
    }

    /* ---------- vykreslení ---------- */
    var first = true, lastHap = '', flown = -1;
    function paint() {
      if (dead) return; var s = v.state, n = now();
      /* zápas z novější verze, než je tahle stránka: nic nehrát, jen říct, co s tím */
      if (C.ver(s) > C.VER || (s.list || []).some(function (x) { return !C.D[x]; })) {
        card('old', function () { return box([el('h3', null, 'Nová verze'), el('p', null, 'Tenhle zápas potřebuje novější Ťuk. Zavři appku a otevři ji znovu.')]); });
        hd.style.display = play.style.display = 'none'; ov.style.display = ''; E = null; return;
      }
      E = C.eff(C.clone(s), n); var p = E.p, k = p.k, sc = C.score(E), playing = false;
      ['teri', 'miki'].forEach(function (r) {
        var q = P[r]; if (q.n !== sc[r]) { var old = q.n; q.n = sc[r]; q.b.textContent = String(sc[r]); if (!first && k === 'res' && sc[r] > old) holdScore(r, old); }
        if (q.d) { q.d.className = here() ? 'on' : ''; q.d.setAttribute('aria-label', here() ? 'je tady' : 'není tady'); }
      });
      for (var i = 0; i < C.ROUNDS; i++) { var h = H(E)[i], c = (i === C.ROUNDS - 1 ? 'last ' : '') + (h ? h.w : ((k === 'round' || k === 'ready') && p.i === i ? 'cur' : '')); if (pips.children[i].className !== c) pips.children[i].className = c; }
      var kind = (k === 'round' || k === 'res' || k === 'ready') && p.i !== undefined ? (p.i >= C.ROUNDS ? 'tie' : (p.i === C.ROUNDS - 1 ? 'dbl' : '')) : '';
      if ((arena.getAttribute('data-kind') || '') !== kind) arena.setAttribute('data-kind', kind);
      if (k === 'round') {
        var key = keyOf(E), id = E.list[p.i], d = C.D[id];
        if (!cur || cur.key !== key || cur.t0 !== p.t0) {
          var sv = lj(KEY); sv = sv && sv.k === key ? sv : {}; cur = { key: key, i: p.i, tr: E.tr || 0, t0: p.t0, D: d.D, st: sv.st || null, res: sv.r || (p.r[me] || null), inst: null, on: false }; myP = null; if (opp && opp.k !== key) opp = null;
        }
        playing = n >= p.t0;
        if (!playing) {
          card('intro|' + key, function () { return introCard(p, id, d); });
          paintReady(p, n);
        }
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
          var mine = p.why === 'both' || p.why === me, end = H(E).length && !on ? sure('Ukončit zápas', function () { userAct({ t: 'stop' }); }) : null;
          return box([mark, el('h3', null, p.why === 'both' ? 'Pauza' : (mine ? 'Zmeškal' + a_(me) + ' jsi dvě kola' : 'Čekám na ' + gen[ot])), el('p', null, p.why === 'both' ? 'Tohle kolo nikdo neodehrál. Zopakujeme ho.' : 'Zápas počká, až tu budete oba.'), pres(),
            el('div', 'du-row', [mine && on ? btn('', 'Pokračovat', function () { userAct({ t: 'start' }); }, { 'data-act': 'go' }) : null, end])]);
        });
      } else if (k === 'res') {
        var hr = H(E)[p.i];
        var shown = card('res|' + p.i + '|' + JSON.stringify(hr.r), function () {
          var t = hr.w === 'draw' ? 'Nerozhodně' : (hr.w === me ? 'Kolo je tvoje' : 'Kolo bere ' + names[hr.w]);
          return box([el('div', 'du-tag', C.D[hr.d].name), el('h3', { 'data-round': hr.w, text: t }), el('div', 'du-vs', [resCell('teri', hr, p.i), resCell('miki', hr, p.i)]), el('div', 'du-sm', p.i === C.ROUNDS - 2 ? 'Další kolo platí za dva body.' : (p.i === C.ROUNDS - 1 && sc.teri === sc.miki ? 'Je to ' + sc.teri + ' : ' + sc.miki + '. Rozhodne rozstřel.' : 'Stav ' + sc.teri + ' : ' + sc.miki))], ' pop du-pop');
        });
        if (shown && !first && flown !== p.i) { flown = p.i; ov.style.display = ''; hd.style.display = play.style.display = 'none'; flyPoint(hr.w, C.pts(p.i)); }
        if (lastHap !== 'r' + p.i) { lastHap = 'r' + p.i; if (!first) api.haptic(hr.w === me ? 35 : 14); }
      } else if (k === 'end' || k === 'done') {
        var re = v.done ? rival(false) : null;
        if (!first || v.done) Z.last.put(me, { at: Math.round(p.t), ids: H(E).map(function (h) { return h.d; }) }, api);
        card('end|' + v.done + '|' + (re ? re.id : ''), function () {
          var head = p.w === 'draw' ? 'Remíza' : (p.w === me ? 'Vyhrál' + a_(me) + ' jsi' : names[p.w] + ' vyhrál' + a_(p.w)), rows = H(E).map(function (h) { var d = C.D[h.d], f = function (r) { return h.r[r] ? d.show(h.r[r]) : '—'; }; return el('div', null, [el('span', 'a' + (h.w === 'teri' || h.w === 'draw' ? ' w' : ''), f('teri')), el('span', 'c', d.name), el('span', 'b' + (h.w === 'miki' || h.w === 'draw' ? ' w' : ''), f('miki'))]); });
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
    sh.appendChild(el('div', { style: 'font-size:14px;line-height:1.5;color:var(--muted);margin:10px 0 6px;white-space:pre-line', text: RULES + '\nVýsledek měří každý telefon sám, rychlost internetu nerozhoduje. Před každým kolem je vysvětlení a ukázka. Když oba ťuknete na „Jasné“, začne se hned.\nVe čtyřech zápasech po sobě přijdou pokaždé jiné souboje.' }));
    C.IDS.forEach(function (id) {
      var d = C.D[id], ic = el('div', { style: 'width:44px;height:44px;flex-shrink:0;border-radius:12px;background:var(--card);padding:4px;box-sizing:border-box' }); ic.innerHTML = Z.art.emblem(id);
      sh.appendChild(el('div', { style: 'display:flex;gap:12px;align-items:center;padding:7px 0' }, [ic, el('div', { style: 'font-size:14px;line-height:1.35' }, [el('b', null, d.name), el('div', { style: 'color:var(--muted);font-size:13px', text: d.rule + ' ' + d.how })])]));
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
