/* Slova — hledání slov v mřížce 5×5 (starší hry 4×4) pro TukGames (viz hry/SPEC.md)

   SLOVNÍK (asset hry/assets/hry-slova-slovnik.txt, řazený seznam slovních tvarů, jeden na řádek, UTF-8):
   - zdroj: hunspell český slovník `dictionary-cs` 4.0.0 (npm; Miroslav Pošta 2021, původ Ispell/P. Kolář), licence GPL-2.0.
     Soubory .aff/.dic jsem offline rozbalil vlastním unmunchem (tools_slova/expand.js) na všechny tvary (předpony ne-/nej-,
     pády, slovesné tvary…), jen slova s malým počátečním písmenem (žádná vlastní jména).
   - filtr: jen písmena použitelná v mřížce, délka 3–10 a navíc tvar musí být doložen ve frekvenčním seznamu
     hermitdave/FrequencyWords (cs, OpenSubtitles 2018, CC-BY-SA-4.0; použit jen jako filtr při sestavení, ve hře není):
     délka ≤5 alespoň 1×, 6–7 alespoň 2×, 8–10 alespoň 3× — tím zmizí přegenerované kuriozity z affixových pravidel.
   - Čeština pro soukromou hru páru, soubor se nešíří dál; GPL-2.0 vyžaduje při šíření zachovat licenci.
   - Za běhu: stahuje se při otevření hry (fetch), drží se v modulové proměnné jako seřazené pole; ověřování slov
     a hledání předpon jde půlením intervalu (žádný Set, malá paměť).

   PRAVIDLA: mřížka 5×5 (nové hry; strana se odvozuje z délky state.g: 16 → 4×4, 25 → 5×5), každé kolo 90 s, hrají oba nezávisle na stejné mřížce; slova od 3 písmen, sousední dlaždice
   (8 směrů), každá dlaždice jen jednou; body 3→1, 4→2, 5→4, 6→7, 7→11, 8+→16. CH = dvě dlaždice C+H.

   STAV: { v:1, g:'16 malých písmen', checked:bool, sec?:90, st?:{ teri?:ms, miki?:ms }, res:{ teri?:{score,words:[…]}, miki?:{…} } }
   - create() udělá rychlou mřížku podle četnosti písmen (checked:false). „Začít kolo“ commitne ZNAČKU ZAČÁTKU st[me]=Date.now()
     (turn zůstává 'both', push '-'); první hráč v témže commitu uloží i vylepšenou mřížku (≥ 40 slov, ≥ 8 slov o 5+ písmenech,
     checked:true; po vzniku st/res se mřížka už nemění). Kolo i časomíra se spustí AŽ po úspěšném commitu; při selhání zůstane
     úvod s chybou a „Zkusit znovu“. Písmena se odkryjí po odpočtu 3-2-1 (LEAD 2,4 s po st[me]), čas kola běží od st[me]+LEAD.
   - Kdo otevře hru se st[me] a bez výsledku (reload, jiné zařízení), pokračuje se zbývajícím časem spočteným z st[me];
     vypršelé kolo se hned odešle (na jiném zařízení bez lokálně uložených slov prázdné). Hry z 1. kola (bez st) se čtou z localStorage.
   - localStorage (tuk:slova:<id hry>:<role>) drží jen nalezená slova kola a příznak „odesláno“ (klíč start musí sedět se st[me]+LEAD).
     Výsledek commituje mutátor jen jednou (res[me] už existuje → null).
   - Test hooky: window.__slovaTest = { roundSec (výchozí 90), lead (ms odpočtu, výchozí 2400) } – čtou se jen při startu kola. */
(function () {
  'use strict';
  var MINLEN = 3;
  function sideOf(g) { return g.length >= 25 ? 5 : 4; }
  var PTS = { 3: 1, 4: 2, 5: 4, 6: 7, 7: 11 };
  function pts(len) { return len >= 8 ? 16 : (PTS[len] || 0); }
  function bodu(n) { return n === 1 ? 'bod' : (n >= 2 && n <= 4 ? 'body' : 'bodů'); }
  function slov(n) { return n === 1 ? 'slovo' : (n >= 2 && n <= 4 ? 'slova' : 'slov'); }

  /* ---------- slovník (modulová cache) ---------- */
  var DICT = null, COMMON = null, dictP = null;
  function loadDict() {
    if (DICT) return Promise.resolve(DICT);
    if (dictP) return dictP;
    /* po odchodu ze hry se slovník z paměti zahodí → kopie v CacheStorage, ať jde hrát znovu i bez signálu */
    var text = function (f) {
      return fetch(f).then(function (r) {
        if (!r.ok) throw new Error('dict ' + r.status);
        try { if (window.caches) { var copy = r.clone(); window.caches.open('tuk-slova').then(function (c) { return c.put(f, copy); }).catch(function () {}); } } catch (e) {}
        return r.text();
      }).catch(function (e) {
        if (!window.caches) throw e;
        return window.caches.open('tuk-slova').then(function (c) { return c.match(f); }).then(function (r) { if (!r) throw e; return r.text(); });
      });
    };
    var get = function (f) { return text(f).then(function (t) { var a = t.split('\n'); if (a.length && a[a.length - 1] === '') a.pop(); return a; }); };
    /* běžná slova (malý seznam) slouží jen k výběru mřížky a k nápovědě „Co šlo najít“; když se nenačte, hra jede dál */
    dictP = Promise.all([get('hry-slova-slovnik.txt'), get('hry-slova-bezna.txt').catch(function () { return null; })]).then(function (r) {
      COMMON = r[1]; DICT = r[0]; return DICT;
    }).catch(function (e) { dictP = null; throw e; });
    return dictP;
  }
  function lb(a, p) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < p) lo = m + 1; else hi = m; } return lo; }
  function isWord(w) { var i = lb(DICT, w); return i < DICT.length && DICT[i] === w; }
  function isCommon(w) { if (!COMMON) return true; var i = lb(COMMON, w); return i < COMMON.length && COMMON[i] === w; }

  /* ---------- mřížka ---------- */
  var NBC = {};
  function nbOf(n) {
    if (NBC[n]) return NBC[n];
    var NB = [];
    for (var i = 0; i < n * n; i++) { var r = (i / n) | 0, c = i % n, l = []; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; var rr = r + dr, cc = c + dc; if (rr >= 0 && rr < n && cc >= 0 && cc < n) l.push(rr * n + cc); } NB.push(l); }
    return (NBC[n] = NB);
  }
  var VOW = 'aeiouyáéěíóúůý', RARE = 'ďťňóúfg';
  var LET = [['a', 8], ['e', 7.5], ['o', 8], ['i', 5.5], ['u', 3], ['y', 3.4], ['á', 1.8], ['é', 1.1], ['ě', 1.5], ['í', 3], ['ý', 1.5], ['ů', 0.8], ['ú', 0.25], ['ó', 0.05],
    ['n', 6.5], ['t', 5.5], ['s', 5.5], ['v', 4.8], ['r', 4.5], ['l', 4], ['k', 3.8], ['d', 3.7], ['p', 3.4], ['m', 3.3], ['c', 3], ['z', 3], ['j', 2.3], ['h', 2.4], ['b', 1.8],
    ['č', 1.1], ['š', 1], ['ř', 1.2], ['ž', 1], ['ň', 0.3], ['ť', 0.05], ['ď', 0.03], ['f', 0.4], ['g', 0.2]];
  var LTOT = LET.reduce(function (s, x) { return s + x[1]; }, 0);
  function pick() { var r = Math.random() * LTOT; for (var i = 0; i < LET.length; i++) { r -= LET[i][1]; if (r <= 0) return LET[i][0]; } return 'e'; }
  /* parametry generování podle velikosti: počet samohlásek, max. stejných písmen, max. vzácných; kvalita = prahy na počet slov */
  var GP = {
    4: { vmin: 5, vmax: 8, same: 3, rare: 1, fb: 'slovanotekarimuz', th: { n: 40, l5: 8, l6: 0 } },
    5: { vmin: 8, vmax: 12, same: 4, rare: 2, fb: 'slovanotekarimuzbedlpshc', th: { n: 100, l5: 26, l6: 6, c: 55, c5: 10 } }
  };
  function quickGrid(n) {
    n = n || 5; var P = GP[n], cells = n * n;
    for (var t = 0; t < 200; t++) {
      var a = [], vow = 0, rare = 0, cnt = {}, ok = true;
      for (var i = 0; i < cells; i++) { var l = pick(); a.push(l); if (VOW.indexOf(l) >= 0) vow++; if (RARE.indexOf(l) >= 0) rare++; cnt[l] = (cnt[l] || 0) + 1; if (cnt[l] > P.same) ok = false; }
      if (ok && vow >= P.vmin && vow <= P.vmax && rare <= P.rare) return a.join('');
    }
    return P.fb;
  }
  /* všechna slova na mřížce (vyžaduje načtený slovník) */
  function solve(g) {
    var found = {}, used = [], i, NB = nbOf(sideOf(g));
    function dfs(i, pre) {
      pre += g.charAt(i);
      var k = lb(DICT, pre);
      if (k >= DICT.length || DICT[k].lastIndexOf(pre, 0) !== 0) return;
      if (pre.length >= MINLEN && DICT[k] === pre) found[pre] = 1;
      if (pre.length >= 10) return;
      used[i] = 1;
      var nb = NB[i];
      for (var j = 0; j < nb.length; j++) if (!used[nb[j]]) dfs(nb[j], pre);
      used[i] = 0;
    }
    for (i = 0; i < g.length; i++) dfs(i, '');
    return Object.keys(found);
  }
  function quality(list) { var l5 = 0, l6 = 0, tot = 0, c = 0, c5 = 0; list.forEach(function (w) { tot += pts(w.length); if (w.length >= 5) l5++; if (w.length >= 6) l6++; if (COMMON && isCommon(w)) { c++; if (w.length >= 5) c5++; } }); return { n: list.length, l5: l5, l6: l6, pts: tot, c: c, c5: c5 }; }
  /* s načteným seznamem běžných slov rozhoduje hlavně on: mřížka má mít hodně slov, která každý zná */
  function passes(q, n) { var th = GP[n].th; if (COMMON && th.c) return q.c >= th.c && q.c5 >= th.c5 && q.n >= th.n; return q.n >= th.n && q.l5 >= th.l5 && q.l6 >= th.l6; }
  function goodGrid(budgetMs, n) {
    n = n || 5; var t0 = Date.now(), best = null, bestScore = -1, tries = 0, th = GP[n].th;
    while (true) {
      var g = quickGrid(n), q = quality(solve(g)), sc = (COMMON && th.c) ? (Math.min(q.c / th.c, 1.5) * 12 + Math.min(q.c5 / th.c5, 1.5) * 6 + Math.min(q.n / th.n, 1.2) * 2) : (Math.min(q.n / th.n, 1.5) * 10 + Math.min(q.l5 / th.l5, 1.5) * 5 + (th.l6 ? Math.min(q.l6 / th.l6, 1.5) * 5 : 0));
      tries++;
      if (sc > bestScore) { bestScore = sc; best = g; }
      if (passes(q, n)) return { g: g, q: q, tries: tries };
      if (Date.now() - t0 > budgetMs) break;
    }
    return { g: best, q: null, tries: tries };
  }

  function anyRes(s) { return !!(s.res && (s.res.teri || s.res.miki)); }
  function scoreOf(words) { var t = 0; words.forEach(function (w) { t += pts(w.length); }); return t; }

  /* společný začátek řetězců (pro výběr „plných“ slov) */
  function cpl(a, b) { var n = Math.min(a.length, b.length), i = 0; while (i < n && a.charAt(i) === b.charAt(i)) i++; return i; }
  /* Co šlo najít: delší a „obyčejnější“ slova. Obyčejné = existuje jiný tvar téhož kmene (společný začátek ≥ 3 a ≤ 2 písmena rozdílu);
     tvary začínající „ne“ jdou dozadu; z podobných tvarů (zadusí/zadusíš) se bere jen jeden. */
  function pickBest(all, n) {
    /* nápověda ukazuje jen slova, která každý zná (když je jich dost) */
    if (COMMON) { var com = all.filter(isCommon); if (com.length >= Math.min(n, 4)) all = com; }
    var sc = all.map(function (w) {
      var s = w.length * 10, plain = false;
      for (var i = 0; i < all.length && !plain; i++) { var u = all[i]; if (u === w) continue; var c = cpl(u, w); if (c >= 3 && c >= Math.max(u.length, w.length) - 2) plain = true; }
      if (plain) s += 14;
      if (w.length > 4 && w.lastIndexOf('ne', 0) === 0) s -= 40;
      return { w: w, s: s };
    }).sort(function (a, b) { return b.s - a.s || (a.w < b.w ? -1 : 1); });
    var out = [];
    for (var i = 0; i < sc.length && out.length < n; i++) {
      var w = sc[i].w;
      if (out.some(function (o) { return cpl(o, w) >= Math.max(3, Math.min(o.length, w.length) - 1); })) continue;
      out.push(w);
    }
    return out;
  }
  var solveCache = { g: null, list: null };
  function solveCached(g) { if (solveCache.g !== g) { solveCache.list = solve(g); solveCache.g = g; } return solveCache.list; }

  function anySt(s) { return !!(s.st && (s.st.teri || s.st.miki)); }
  var IS_DEV = /[?&]dev(=|&|$)/.test(location.search);
  function SEC() { var h = IS_DEV ? window.__slovaTest : null; return Math.max(1, Math.min(600, Number(h && h.roundSec) || 90)); }
  function LEAD() { var h = IS_DEV ? window.__slovaTest : null; return h && h.lead != null ? Math.max(0, Number(h.lead)) : 2400; }   /* odpočet 3-2-1 před odkrytím písmen */
  var REDUCED = false; try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

  /* ---------- vzhled ---------- */
  function grain(paths) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none" fill="none" stroke="#8A5A2E" stroke-width="1.1" stroke-linecap="round">' + paths + '</svg>') + '")'; }
  var GRAIN = [
    grain('<path opacity=".22" d="M-4 18C24 12 52 26 104 15M-4 29C30 25 60 38 104 28"/><path opacity=".14" d="M-4 71C20 78 66 66 104 76M-4 86C34 82 58 92 104 87"/>'),
    grain('<path opacity=".2" d="M14 -4C8 30 22 62 13 104M25 -4C21 34 33 66 27 104"/><path opacity=".13" d="M78 -4C86 28 72 70 82 104M90 -4C95 40 88 72 93 104"/>'),
    grain('<path opacity=".2" d="M-4 82C22 66 44 96 104 72M-4 93C30 80 56 104 104 86"/><path opacity=".12" d="M-4 11C40 20 64 2 104 9"/>'),
    grain('<path opacity=".18" d="M-4 40C18 34 26 8 52 -4M-4 53C28 46 36 14 68 -4"/><path opacity=".14" d="M62 104C70 84 86 76 104 74"/>')
  ];
  var CSS = '.sl-tray{position:relative;box-sizing:border-box;background:#33242A;border-radius:calc(var(--S) * .06);box-shadow:inset 0 1px 0 #56404A,0 5px 0 #20151A,0 14px 22px -12px rgba(43,30,34,.6);padding:calc(var(--S) * .03);flex:none}' +
    '.sl-board{position:relative;width:100%;height:100%;display:grid;gap:calc(var(--S) * .012);touch-action:none;-webkit-user-select:none;user-select:none;background:#251920;border-radius:calc(var(--S) * .038);padding:calc(var(--S) * .014);box-sizing:border-box;box-shadow:inset 0 2px 0 #170F12}' +
    '.sl-t{position:relative;pointer-events:none;min-width:0;min-height:0}' +
    '.sl-b,.sl-ch,.sl-tint{position:absolute;left:3.5%;right:3.5%;top:2.5%;bottom:8%;border-radius:19%}' +
    '.sl-b{background-color:#F3E4C8;background-size:100% 100%;box-shadow:0 1px 0 #FFF7E6 inset,0 calc(var(--S) * .012) 0 #B08A5C,0 calc(var(--S) * .022) 0 rgba(0,0,0,.28);}' +
    '.sl-tint{opacity:0;left:0;right:0;top:0;bottom:0;border-radius:inherit;pointer-events:none}' +
    '.sl-ch{z-index:2;display:flex;align-items:center;justify-content:center;font:600 calc(var(--S) * var(--fs))/1 Fraunces,Georgia,serif;text-transform:uppercase;color:#33242A;text-shadow:0 1px 0 #FFF8E8}' +
    '.sl-t.on .sl-b{transform:translateY(calc(var(--S) * .009)) scale(.955);background-color:var(--on);box-shadow:0 1px 0 #FFF7E6 inset,0 calc(var(--S) * .003) 0 #9A7449}' +
    '.sl-t.on .sl-ch{transform:translateY(calc(var(--S) * .009)) scale(.955)}' +
    '.sl-back .sl-b{background-color:#5A3F49;box-shadow:0 1px 0 #6E505B inset,0 calc(var(--S) * .012) 0 #1A1015}.sl-back .sl-b:after{content:"";position:absolute;inset:22%;border:1.5px solid #7A5A66;border-radius:22%}' +
    '.sl-svg{position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible;z-index:1}' +
    '.sl-rim{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 calc(var(--S) * .017) #E4574E;pointer-events:none;z-index:4}' +
    '.sl-ghostn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:600 calc(var(--S) * .72)/1 Fraunces,Georgia,serif;color:#B8243A;opacity:0;pointer-events:none;z-index:3}' +
    '.sl-chip{display:inline-flex;align-items:baseline;gap:5px;padding:4px 8px 5px;border-radius:7px;background:#F3E4C8;box-shadow:0 2px 0 #B08A5C;font:600 14px/1.1 Inter,system-ui,sans-serif;color:#33242A;white-space:nowrap}' +
    '.sl-chip i{font-style:normal;font-size:11.5px;color:#6B4E55;font-variant-numeric:tabular-nums}' +
    '.sl-mini{display:inline-flex;gap:2px;flex-wrap:nowrap}.sl-mini b{width:var(--m,21px);height:var(--m,21px);border-radius:5px;background:#F3E4C8;box-shadow:0 2px 0 #B08A5C;display:flex;align-items:center;justify-content:center;font:600 calc(var(--m,21px) * .68)/1 Fraunces,Georgia,serif;text-transform:uppercase;color:#33242A}' +
    '.sl-plate{background:#33242A;color:#FBF5F0;border-radius:20px;box-shadow:inset 0 1px 0 #56404A,0 4px 0 #20151A,0 12px 20px -12px rgba(43,30,34,.55)}';
  function injectCss() { if (document.getElementById('slova-css')) return; var st = document.createElement('style'); st.id = 'slova-css'; st.textContent = CSS; document.head.appendChild(st); }
  /* drobné kresby (vlastní SVG) */
  function draw(body, w, h, vb) { var d = document.createElement('span'); d.setAttribute('aria-hidden', 'true'); d.style.cssText = 'display:inline-flex;flex:none;width:' + w + 'px;height:' + h + 'px'; d.innerHTML = '<svg viewBox="' + (vb || '0 0 24 24') + '" width="' + w + '" height="' + h + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' + body + '</svg>'; return d; }
  var ART = {
    same: '<rect x="1.5" y="6" width="13" height="13" rx="3" fill="#B08A5C"/><rect x="1.5" y="4" width="13" height="13" rx="3" fill="#F3E4C8"/><path d="M5 14L8 7l3 7M6.2 11.6h3.6" stroke="#33242A" stroke-width="1.6"/><rect x="11" y="11" width="11.5" height="11.5" rx="3" fill="#B08A5C"/><rect x="11" y="9.5" width="11.5" height="11.5" rx="3" fill="#F3E4C8" stroke="#33242A" stroke-width=".8"/><path d="M14.2 18.4l2.5-5.800 2.5 5.800M15.200 16.500h3" stroke="#33242A" stroke-width="1.4"/>',
    watch: '<path d="M10 2h4M12 2v3M18.5 6.500L20 5" stroke="#33242A" stroke-width="2"/><circle cx="12" cy="14" r="8.5" fill="#F3E4C8" stroke="#33242A" stroke-width="1.8"/><path d="M12 14V8.5A5.500 5.500 0 0 1 17.500 14Z" fill="#BE4668"/><circle cx="12" cy="14" r="1.400" fill="#33242A"/>',
    once: '<path d="M3 6h18v4a2.200 2.200 0 0 0 0 4.400V19H3v-4.600a2.200 2.200 0 0 0 0-4.400Z" fill="#F3E4C8" stroke="#33242A" stroke-width="1.6"/><path d="M10.200 10.500l2.300-1.700v7.400" stroke="#BE4668" stroke-width="2.200"/>',
    ok: '<circle cx="12" cy="12" r="10" fill="#fff"/><path d="M7 12.500l3.500 3.500L17 8.500" stroke="#2F7A50" stroke-width="3"/>',
    dup: '<rect x="3" y="3" width="13" height="13" rx="3" stroke="#4A3400" stroke-width="2.200"/><rect x="8" y="8" width="13" height="13" rx="3" fill="#4A3400"/>',
    bad: '<circle cx="12" cy="12" r="10" fill="#fff"/><path d="M8 8l8 8M16 8l-8 8" stroke="#A93327" stroke-width="3"/>',
    cup: '<path d="M7 4h10v5a5 5 0 0 1-10 0Z" fill="#E8B23A"/><path d="M7 6H3.500c0 3 1.500 4.500 4 4.800M17 6h3.500c0 3-1.500 4.500-4 4.800" stroke="#E8B23A" stroke-width="1.800"/><path d="M12 14v4M8 20h8" stroke="#E8B23A" stroke-width="2.400"/>'
  };

  /* ---------- modul ---------- */
  var mod = {
    id: 'slova', name: 'Slova', icon: '🔤',
    blurb: 'Najdi v mřížce co nejvíc českých slov za 90 vteřin.',
    rules: 'Oba hrajete stejnou mřížku 5×5, každý jedno kolo (90 s), kdy chcete.\nTáhni prstem po sousedních písmenech (i šikmo, každé jen jednou), slovo má aspoň 3 písmena. Pusť prst a slovo se odešle.\nBody: 3 písmena = 1, 4 = 2, 5 = 4, 6 = 7, 7 = 11, 8+ = 16. Kdo uhraje víc, vyhrává.\nKolo nejde opakovat ani zastavit — čas běží, i když appku zavřeš.',
    create: function () { return { v: 1, g: quickGrid(5), checked: false, res: {} }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
      injectCss();
      var ui = api.ui, el = ui.el, v = view;
      var root = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:hidden;font-family:var(--sans);color:#2B1E22' });
      stage.appendChild(root);
      var LSKEY = 'tuk:slova:' + view.id + ':' + view.me;
      var round = null;            // { start, sec, g, words:[] } – aktivní kolo; start = okamžik odkrytí písmen (st[me] + LEAD)
      var shownKey = null, ref = null, raf = 0, cdTimer = 0, revRaf = 0, destroyed = false, committing = false, starting = false, ended = false, dictErr = false, startErr = false;
      var fbTimer = 0, fbTok = 0, cand = null, armedAt = Date.now() + 600;

      /* --- úložiště kola (jen slova a příznak „odesláno“; čas je ve stavu hry) --- */
      function readLS() { try { var r = JSON.parse(localStorage.getItem(LSKEY) || 'null'); return r && r.start && r.g ? r : null; } catch (e) { return null; } }
      function writeLS() { try { localStorage.setItem(LSKEY, JSON.stringify(round)); } catch (e) {} }
      function myRes(vw) { var s = (vw || v).state; return s.res && s.res[(vw || v).me] ? s.res[(vw || v).me] : null; }

      /* --- slovník --- */
      loadDict().then(function () { if (!destroyed) { processPending(); sync(); } }, function () { dictErr = true; if (!destroyed) sync(); });
      function retryDict() { dictErr = false; sync(); loadDict().then(function () { if (!destroyed) { processPending(); sync(); } }, function () { dictErr = true; if (!destroyed) sync(); }); }
      /* slova potažená dřív, než se dočetl slovník (např. kolo obnovené po reloadu): ověří se hned po načtení, nezamítnou se */
      var pend = [];
      function addWord(P, w) { P.found[w] = 1; round.words.push(w); writeLS(); }
      function processPending() {
        if (!DICT || !pend.length) return; var list = pend; pend = [];
        list.forEach(function (w) {
          if (!round || round.done || !ref || !ref.found || ref.found[w] || !isWord(w)) return;
          addWord(ref, w); ref.cntEl.textContent = String(round.words.length); ref.scoreEl.textContent = String(scoreOf(round.words));
          addChip(ref, w);
          setWord(ref, w, 'valid', '+' + pts(w.length)); clearTimeout(fbTimer); fbTimer = setTimeout(function () { if (ref && ref.wordEl) setWord(ref, ''); }, 900);
        });
      }

      /* --- obnovení kola: čas určuje značka st[me] ve stavu hry (platí na každém zařízení); hry bez st (kolo 1) čtou jen localStorage --- */
      function ensureRound() {
        if (round || starting || v.done || myRes()) return;
        var s = v.state, t = s.st && s.st[v.me], r = readLS();
        if (t) {
          var start = t + LEAD(), same = r && r.start === start;
          round = { start: start, sec: s.sec || 90, g: s.g, words: same && r.words ? r.words : [], done: !!(same && r.done) };
          ended = false; writeLS();
        } else if (r) { round = r; ended = false; }
      }
      ensureRound();

      /* ---------- pomocné UI ---------- */
      function card(kids, style) { return el('div', { style: 'background:#fff;border:1px solid #EFE2DC;border-radius:20px;box-shadow:0 10px 26px -18px rgba(43,30,34,.45);' + (style || '') }, kids); }
      function btn(text, onclick, extra) { return el('button', { style: 'all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:16px;background:#BE4668;box-shadow:0 4px 0 #8F2F4C;color:#fff;font:600 16px/1 Inter,system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;' + (extra || ''), text: text, onclick: onclick }); }
      function setBtnState(b, text, disabled) { b.textContent = text; if (disabled) { b.setAttribute('disabled', ''); b.style.opacity = '.55'; b.style.pointerEvents = 'none'; } else { b.removeAttribute('disabled'); b.style.opacity = '1'; b.style.pointerEvents = 'auto'; } }
      function chip(w, extra) { var c = el('span', { class: 'sl-chip' }, [el('span', { text: w }), el('i', { text: '+' + pts(w.length) })]); if (extra) c.style.cssText = extra; return c; }
      function mini(w, size) { var m = el('span', { class: 'sl-mini' }); if (size) m.style.setProperty('--m', size + 'px'); for (var i = 0; i < w.length; i++) m.appendChild(el('b', { text: w.charAt(i) })); return m; }
      function scroller(kids, bottom, maxw) { return el('div', { style: 'flex:1 1 0;min-height:0;width:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 14px ' + (bottom || 18) + 'px;box-sizing:border-box;display:flex;flex-direction:column;gap:14px;align-items:center' }, [el('div', { style: 'width:100%;max-width:' + (maxw || 560) + 'px;display:flex;flex-direction:column;gap:14px' }, kids)]); }
      function sub(t, extra) { return el('div', { style: 'font:600 12px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#7E686E;' + (extra || ''), text: t }); }
      function sorted(words) { return words.slice().sort(function (a, b) { return pts(b.length) - pts(a.length) || (a < b ? -1 : 1); }); }

      /* dřevěná kostka: tělo (stiskne se), písmeno leží nad stopou prstu */
      function tileEl(ch, i, back) {
        var t = el('div', { class: 'sl-t', 'data-t': i });
        var b = el('div', { class: 'sl-b' }), l = el('div', { class: 'sl-ch' }), tint = el('div', { class: 'sl-tint' });
        if (!back) { b.style.backgroundImage = GRAIN[(i * 7 + 3) % GRAIN.length]; l.textContent = ch; }
        b.appendChild(tint); t.appendChild(b); t.appendChild(l); t._tint = tint;
        return t;
      }
      function trayEl(g, back) {
        var n = sideOf(g), tiles = [];
        var board = el('div', { class: 'sl-board' + (back ? ' sl-back' : ''), style: 'grid-template-columns:repeat(' + n + ',1fr);grid-template-rows:repeat(' + n + ',1fr)' });
        for (var i = 0; i < g.length; i++) { var t = tileEl(g.charAt(i), i, back); tiles.push(t); board.appendChild(t); }
        var tray = el('div', { class: 'sl-tray', style: 'width:var(--S);height:var(--S)' }, [board]);
        tray.style.setProperty('--fs', (0.52 / n).toFixed(4));
        return { tray: tray, board: board, tiles: tiles };
      }

      /* ---------- úvod: zavřená krabička kostek + Začít kolo ---------- */
      function buildIntro() {
        var other = v.other, otherDone = v.state.res && v.state.res[other], sec = v.state.sec || SEC();
        var go = btn('Načítám slovník…', onStart, 'width:100%;margin-top:6px');
        go.setAttribute('data-slova', 'start'); setBtnState(go, 'Načítám slovník…', true);
        var msg = el('div', { 'data-slova': 'msg', style: 'font-size:13px;line-height:1.4;color:#B03A2E;text-align:center;font-weight:600;display:none' });
        var retry = el('button', { style: 'all:unset;cursor:pointer;color:#8F2F4C;font:600 14px Inter,sans-serif;text-align:center;padding:8px;display:none', text: 'Slovník se nenačetl — zkusit znovu', onclick: retryDict });
        function rule(ic, html) {
          return el('div', { style: 'display:flex;gap:11px;align-items:flex-start;font-size:13.5px;line-height:1.4;color:#4B3A40' }, [
            draw(ART[ic], 30, 30),
            el('div', { style: 'flex:1 1 0;padding-top:1px' }, html)
          ]);
        }
        var b = function (t) { return el('b', { style: 'font-weight:700;color:#2B1E22', text: t }); };
        /* název vyložený z kostek na tmavé liště; písmena mřížky se tu neukazují */
        var rack = el('div', { class: 'sl-plate', style: 'display:flex;justify-content:center;gap:6px;padding:14px 10px 16px;flex:none' });
        var tl = [-4, 3, -2, 4, -3];
        'SLOVA'.split('').forEach(function (c, i) {
          var t = el('span', { style: 'width:clamp(34px,11cqw,50px);height:clamp(36px,11.6cqw,53px);border-radius:10px;background:#F3E4C8 ' + GRAIN[i % GRAIN.length] + ';background-size:100% 100%;box-shadow:0 4px 0 #B08A5C,0 7px 0 rgba(0,0,0,.3);display:flex;align-items:center;justify-content:center;font:600 clamp(22px,7cqw,31px)/1 Fraunces,Georgia,serif;color:#33242A;transform:rotate(' + tl[i] + 'deg)', text: c });
          rack.appendChild(t);
          if (!REDUCED) t.animate([{ transform: 'translateY(-16px) rotate(0deg)', opacity: 0 }, { transform: 'translateY(0) rotate(' + tl[i] + 'deg)', opacity: 1 }], { duration: 260, delay: 60 + i * 60, easing: 'cubic-bezier(.3,1.4,.5,1)', fill: 'backwards' });
        });
        var info = el('div', { style: 'width:min(100cqw - 16px, 412px);max-height:calc(100cqh - 8px);overflow-y:auto;overflow-x:hidden;display:flex;flex-direction:column;gap:14px;padding:4px 6px 10px;box-sizing:border-box' }, [
          rack,
          card([
            el('div', { style: 'display:flex;flex-direction:column;gap:10px' }, [
              rule('same', [ui.names[other] + ' dostane ', b('úplně stejná písmena'), '. Vyhrává, kdo uhraje víc bodů.']),
              rule('watch', ['Máš ', b(sec + ' vteřin'), '. Táhni prstem po sousedních písmenech (i šikmo), slova od 3 písmen.']),
              rule('once', ['Kolo jde ', b('odehrát jen jednou'), '. Čas běží, i když appku zavřeš, a jinde se nezačne znovu.'])
            ]),
            otherDone ? el('div', { style: 'font-size:13px;line-height:1.4;color:' + ui.color(other) + ';text-align:center;margin-top:10px;font-weight:600', text: ui.names[other] + ' už ' + (other === 'teri' ? 'hrála' : 'hrál') + '. Kolik uhrál' + (other === 'teri' ? 'a' : '') + ', uvidíš po svém kole.' }) : null,
            el('div', { style: 'margin-top:14px;display:flex;flex-direction:column;gap:6px' }, [msg, go, retry])
          ], 'padding:16px 16px 14px;flex:none')
        ]);
        var box = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center' }, [info]);
        return { node: box, go: go, retry: retry, msg: msg };
      }
      function refreshIntro() {
        if (!ref || !ref.go) return;
        ref.msg.style.display = startErr && !starting ? 'block' : 'none';
        ref.msg.textContent = 'Kolo se nepodařilo spustit (zkontroluj připojení). Čas ti neběží, zkus to znovu.';
        if (starting) { setBtnState(ref.go, 'Připravuju mřížku…', true); ref.retry.style.display = 'none'; return; }
        if (dictErr) { setBtnState(ref.go, 'Načítám slovník…', true); ref.retry.style.display = 'block'; }
        else if (!DICT) { setBtnState(ref.go, 'Načítám slovník…', true); ref.retry.style.display = 'none'; }
        else { setBtnState(ref.go, startErr ? 'Zkusit znovu' : 'Začít kolo', Date.now() < armedAt); ref.retry.style.display = 'none'; }
      }
      function onStart() {
        if (starting || !DICT || round || myRes() || v.done) return;
        if (Date.now() < armedAt) return;              /* ochrana proti ťuknutí „ze setrvačnosti“ při otevření hry */
        starting = true; startErr = false; refreshIntro();
        api.haptic(12);
        /* Značka začátku (st[me]) se commitne PŘED spuštěním času; u prvního hráče spolu s vylepšenou mřížkou.
           Kolo se spustí až po úspěšném commitu (ensureRound ze stavu); při selhání zůstane úvod s chybou a tlačítkem „Zkusit znovu“. */
        setTimeout(function () {
          if (destroyed) return;
          if (myRes() || v.done) { starting = false; sync(); return; }
          var s0 = v.state;
          if (!cand && !s0.checked && !anyRes(s0) && !anySt(s0)) cand = goodGrid(650, 5).g;
          var fin = function () {
            starting = false; if (destroyed) return;
            var st = v.state.st; if (!(st && st[v.me]) && !myRes()) startErr = true;
            shownKey = null; sync();
          };
          api.commit(function (d, vw) {
            if (d.res && d.res[vw.me]) return null;
            if (!d.st) d.st = {};
            if (d.st[vw.me]) return null;                                  /* už začal (např. na jiném zařízení) */
            if (!d.checked) { if (!anyRes(d) && !anySt(d) && cand) d.g = cand; d.checked = true; }
            if (!d.sec) d.sec = SEC();
            d.st[vw.me] = Date.now();
            return { turn: 'both', push: '-' };
          }).then(fin, fin);
        }, 30);
      }

      /* ---------- rozložení hracího stolu (stejné pro odpočet i hru, ať nic neposkočí) ---------- */
      function arrange(P) {
        var W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        var wide = W >= 560 && W > H * 1.12, cmp = H < 470, S, st = P.holder.style;
        if (wide) {
          S = Math.floor(Math.min(H - 22, W - 280, 660));
          var side = Math.min(320, W - S - 56);
          st.flexDirection = 'row'; st.gap = '24px';
          P.side.style.cssText = 'display:flex;flex-direction:column;gap:12px;width:' + side + 'px;height:' + S + 'px;min-height:0;order:0';
          P.side.appendChild(P.hud); P.side.appendChild(P.wordEl); P.side.appendChild(P.listEl); P.holder.appendChild(P.tray);
          P.listEl.style.display = 'flex';
        } else {
          var hudH = cmp ? 46 : 56, wordH = cmp ? 34 : 46, gap = cmp ? 4 : 8, listMin = H >= 540 ? 68 : 0;
          S = Math.floor(Math.min(W - (cmp ? 16 : 20), H - hudH - wordH - listMin - gap * 3 - 14, 660));
          st.flexDirection = 'column'; st.gap = gap + 'px';
          P.side.style.cssText = 'display:none';
          P.holder.appendChild(P.hud); P.holder.appendChild(P.wordEl); P.holder.appendChild(P.tray); P.holder.appendChild(P.listEl);
          var left = H - hudH - wordH - S - gap * 3 - 18;
          P.listEl.style.display = left >= 28 ? 'flex' : 'none';
          P.listEl.style.height = Math.max(0, left) + 'px';
        }
        /* je-li dost místa, leží nalezené lístky v mělké misce */
        var dish = wide || (H - (cmp ? 46 : 56) - (cmp ? 34 : 46) - S - 30) >= 60;
        P.listEl.style.background = dish ? '#F0E4DD' : 'transparent'; P.listEl.style.boxShadow = dish ? 'inset 0 2px 0 #E0CFC5' : 'none';
        P.listEl.style.borderRadius = '14px'; P.listEl.style.padding = dish ? '10px 8px' : '2px 0 3px';
        st.setProperty('--S', S + 'px');
        P.wordEl.style.height = (cmp && !wide ? 34 : 46) + 'px';
        P.cmp = cmp && !wide; P.wide = wide;
        P.hud.style.width = wide ? '100%' : S + 'px'; P.wordEl.style.width = wide ? '100%' : S + 'px';
        P.listEl.style.width = wide ? '100%' : S + 'px'; P.listEl.style.flex = wide ? '1 1 0' : '0 0 auto';
        P.timeEl.style.fontSize = P.cmp ? '24px' : '32px';
      }
      var ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!destroyed && ref && ref.holder) arrange(ref); }); ro.observe(stage); }

      function buildTable(g, back) {
        var LAB = 'font:600 11.5px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#C9B2B8;';
        var NUM = 'font:600 21px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;';
        var scoreEl = el('div', { 'data-slova': 'score', style: NUM + 'transform-origin:left center', text: round ? String(scoreOf(round.words)) : '0' });
        var cntEl = el('div', { style: NUM + 'transform-origin:right center', text: round ? String(round.words.length) : '0' });
        var timeEl = el('div', { 'data-slova': 'time', style: 'font:600 32px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:center;min-width:3.2ch' });
        timeEl.textContent = fmt(back ? round.sec * 1000 : round.start + round.sec * 1000 - Date.now());
        var bar = el('div', { style: 'position:absolute;inset:0;background:#E87A97;transform-origin:left center;transform:scaleX(1)' });
        var ticks = el('div', { style: 'position:absolute;inset:0;background:repeating-linear-gradient(90deg,transparent 0 calc(100% / 9 - 2px),#1B1115 calc(100% / 9 - 2px) calc(100% / 9))' });
        var hud = el('div', { class: 'sl-plate', style: 'box-sizing:border-box;padding:6px 14px 8px;display:flex;flex-direction:column;gap:5px;flex:none;border-radius:16px' }, [
          el('div', { style: 'display:grid;grid-template-columns:1fr auto 1fr;align-items:center' }, [
            el('div', { style: 'display:flex;align-items:baseline;gap:7px' }, [el('div', { style: LAB, text: 'Body' }), scoreEl]),
            timeEl,
            el('div', { style: 'display:flex;align-items:baseline;gap:7px;justify-content:flex-end' }, [el('div', { style: LAB, text: 'Slov' }), cntEl])
          ]),
          el('div', { style: 'position:relative;height:7px;border-radius:4px;background:#1B1115;overflow:hidden' }, [bar, ticks])
        ]);
        var wordEl = el('div', { 'data-slova': 'word', style: 'display:flex;align-items:center;justify-content:center;flex-shrink:0;max-width:100%' });
        var listEl = el('div', { 'data-slova': 'list', 'aria-label': 'Nalezená slova', style: 'display:flex;flex-wrap:wrap;gap:6px 5px;align-content:flex-start;justify-content:center;overflow:hidden;min-height:0;padding:2px 0 3px;box-sizing:border-box' });
        var T = trayEl(g, back);
        var side = el('div', { style: 'display:none' });
        var holder = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:4px 0 6px;box-sizing:border-box' }, [side]);
        return { node: holder, holder: holder, side: side, hud: hud, tray: T.tray, board: T.board, tiles: T.tiles, wordEl: wordEl, listEl: listEl, scoreEl: scoreEl, cntEl: cntEl, timeEl: timeEl, bar: bar };
      }

      /* ---------- odpočet 3-2-1 ---------- */
      function buildCount() {
        var P = buildTable(round.g, true);
        var num = el('div', { style: 'font:600 calc(var(--S) * .34)/1 Fraunces,Georgia,serif;color:#BE4668;font-variant-numeric:tabular-nums' });
        var disc = el('div', { style: 'width:calc(var(--S) * .56);height:calc(var(--S) * .56);border-radius:50%;background:#FBF5F0;box-shadow:0 5px 0 #B9A49B,0 16px 24px -10px rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center' }, [num]);
        P.tray.appendChild(el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:5' }, [disc]));
        P.wordEl.appendChild(el('div', { style: 'font:600 15px/1 Inter,sans-serif;color:#6E595F', text: 'Připrav se…' }));
        P.listEl.appendChild(el('div', { style: 'font-size:13px;line-height:1.35;color:#7E686E;text-align:center', text: 'Písmena se ukážou, až doběhne odpočet.' }));
        P.node.setAttribute('data-slova', 'count');
        P.num = num; P.last = null;
        return P;
      }
      function countTick() {
        cdTimer = 0;
        if (destroyed || !round || !ref || !ref.num) return;
        var rem = round.start - Date.now();
        if (rem <= 0) { shownKey = null; sync(); return; }
        var n = Math.ceil(rem / 800);
        if (n !== ref.last) { ref.last = n; ref.num.textContent = String(n); if (!REDUCED) ref.num.animate([{ transform: 'scale(1.35)', opacity: .2 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.8,.3,1)' }); api.haptic(6); }
        cdTimer = setTimeout(countTick, 60);
      }

      /* ---------- kolo ---------- */
      function addChip(P, w) { var c = chip(w); c.setAttribute('data-w', w); P.listEl.insertBefore(c, P.listEl.firstChild); return c; }
      function buildPlay() {
        var found = {};
        var P = buildTable(round.g, false);
        round.words.forEach(function (w) { found[w] = 1; addChip(P, w); });
        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('class', 'sl-svg');
        /* stuha: stín, tělo a světlý steh */
        function path(tag, extra) { var n = document.createElementNS(svgNS, tag); n.setAttribute('fill', 'none'); n.setAttribute('stroke-linecap', 'round'); n.setAttribute('stroke-linejoin', 'round'); if (extra) n.setAttribute('style', extra); svg.appendChild(n); return n; }
        var shade = path('polyline', 'stroke:#2A0E17;stroke-opacity:.34'), line = path('polyline', 'stroke-opacity:.9'), stitch = path('polyline', 'stroke:#FFF3E4;stroke-opacity:.8'), knot = path('circle', 'display:none');
        P.board.appendChild(svg);
        P.board.setAttribute('data-slova', 'board');
        P.svg = svg; P.line = line; P.shade = shade; P.stitch = stitch; P.knot = knot; P.found = found; P.kind = null;
        setWord(P, '');
        bindSwipe(P);
        /* kostky se po odpočtu otočí lícem nahoru */
        if (!REDUCED && Date.now() - round.start < 600) {
          var n = sideOf(round.g);
          P.tiles.forEach(function (t, i) { t.animate([{ transform: 'scale(.1,.96)', opacity: 0 }, { transform: 'scale(1,1)', opacity: 1 }], { duration: 170, delay: ((i / n | 0) + i % n) * 22, easing: 'ease-out', fill: 'backwards' }); });
        }
        return P;
      }
      /* stavy slova: idle | live | valid | dup | bad | short */
      function kindOf(k) {
        var mine = v.me === 'teri';
        var live = { c: '#FBF5F0', bg: '#33242A', line: mine ? '#BE4668' : '#3F6C8F', tile: mine ? '#F6CBD6' : '#C9DCEB' };
        if (k === 'valid') return { c: '#fff', bg: '#2F7A50', line: '#2F7A50', tile: '#C5E3CB', ic: 'ok' };
        if (k === 'dup') return { c: '#3D2B00', bg: '#EDBB47', line: '#C58A10', tile: '#FADF8E', ic: 'dup' };
        if (k === 'bad') return { c: '#fff', bg: '#A93327', line: '#A93327', tile: '#F2B4AB', ic: 'bad' };
        if (k === 'short') { live.c = '#D9C4CA'; }
        return live;
      }
      function setWord(P, txt, kind, tag) {
        P.wordEl.textContent = '';
        if (!txt) { P.wordEl.appendChild(el('span', { style: 'font:500 14px Inter,sans-serif;color:#7E686E', text: 'táhni prstem po písmenech' })); P.kind = null; return; }
        var K = kindOf(kind || 'live'), long = txt.length > 7;
        var pill = el('span', { 'data-kind': kind || 'live', style: 'display:flex;align-items:center;gap:' + (long ? 6 : 9) + 'px;padding:0 ' + (long ? 9 : 14) + 'px;height:100%;max-height:42px;border-radius:12px;background:' + K.bg + ';color:' + K.c + ';max-width:100%;box-sizing:border-box;box-shadow:0 3px 0 rgba(30,18,23,.45)' }, [
          K.ic ? draw(ART[K.ic], 20, 20) : null,
          el('span', { style: 'font:600 ' + (long ? 21 : 25) + 'px/1 Fraunces,Georgia,serif;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:clip;min-width:0' + (kind === 'bad' ? ';text-decoration:line-through;text-decoration-thickness:2.5px' : ''), text: txt }),
          tag ? el('span', { style: 'font:700 ' + (long ? 12.5 : 15) + 'px Inter,sans-serif;letter-spacing:0;white-space:nowrap', text: tag }) : null
        ]);
        P.wordEl.appendChild(pill);
        if (!REDUCED) {
          if (kind === 'valid' && P.kind !== 'valid') pill.animate([{ transform: 'scale(.9)' }, { transform: 'scale(1.07)', offset: .6 }, { transform: 'scale(1)' }], { duration: 200 });
          else if (kind === 'bad') pill.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-11px)' }, { transform: 'translateX(10px)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(4px)' }, { transform: 'translateX(0)' }], { duration: 360 });
          else if (kind === 'dup') pill.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1,.9)' }, { transform: 'scale(.95,1.05)' }, { transform: 'scale(1)' }], { duration: 300 });
        }
        P.kind = kind || 'live';
      }
      function geometry(P) {
        var br = P.board.getBoundingClientRect(), c = [];
        for (var i = 0; i < P.tiles.length; i++) { var r = P.tiles[i].getBoundingClientRect(); c.push({ x: r.left + r.width / 2 - br.left, y: r.top + r.height / 2 - br.top, w: r.width }); }
        var pitch = Math.abs(c[1].x - c[0].x);
        return { br: br, c: c, pitch: pitch, tile: c[0].w };
      }
      function hitTile(G, x, y, rad) { var best = -1, bd = rad * rad; for (var i = 0; i < G.c.length; i++) { var dx = G.c[i].x - x, dy = G.c[i].y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; }
      function drawPath(P, G, path, color, target) {
        var pts = '';
        for (var k = 0; k < path.length; k++) { var c = G.c[path[k]]; pts += c.x.toFixed(1) + ',' + c.y.toFixed(1) + ' '; }
        if (target) { target.setAttribute('points', pts); target.setAttribute('stroke-width', (G.tile * 0.2).toFixed(1)); if (color) target.setAttribute('stroke', color); return; }
        var w = G.tile * 0.2;
        P.shade.setAttribute('points', pts); P.shade.setAttribute('stroke-width', (w + 2).toFixed(1)); P.shade.setAttribute('transform', 'translate(0 ' + (G.tile * 0.06).toFixed(1) + ')');
        P.line.setAttribute('points', pts); P.line.setAttribute('stroke-width', w.toFixed(1));
        P.stitch.setAttribute('points', pts); P.stitch.setAttribute('stroke-width', '1.6'); P.stitch.setAttribute('stroke-dasharray', '5 6');
        if (color) { P.line.setAttribute('stroke', color); P.knot.setAttribute('fill', color); }
        if (path.length) { var e = G.c[path[path.length - 1]]; P.knot.setAttribute('cx', e.x.toFixed(1)); P.knot.setAttribute('cy', e.y.toFixed(1)); P.knot.setAttribute('r', (w * 0.72).toFixed(1)); P.knot.style.display = ''; }
        else { P.knot.style.display = 'none';  }
      }
      function paintTiles(P, path, tint) {
        if (tint) P.board.style.setProperty('--on', tint);
        for (var i = 0; i < P.tiles.length; i++) {
          var on = path.indexOf(i) >= 0, t = P.tiles[i];
          if (t._on !== on) { t._on = on; if (on) t.classList.add('on'); else t.classList.remove('on'); }
        }
      }
      function bindSwipe(P) {
        var board = P.board, path = [], last = null, G = null, pid = null;
        function R() { return G.pitch * 0.42; }          /* kruhy o poloměru 0,42 rozteče se nepřekrývají a leží uvnitř dlaždice */
        /* kandidáti jsou jen sousedé poslední dlaždice (nebo krok zpět): nesousední dlaždice u dráhy prstu nikdy nepřebijí správného souseda */
        function step(x, y) {
          if (!path.length) { var f = hitTile(G, x, y, R()); if (f >= 0) { path.push(f); api.haptic(3); upd(); } return; }
          var l = path[path.length - 1], nb = nbOf(sideOf(round.g))[l], best = -1, bd = R() * R(), back = path.length >= 2 ? path[path.length - 2] : -1;
          for (var k = 0; k < nb.length; k++) {
            var j = nb[k]; if (j !== back && path.indexOf(j) >= 0) continue;
            var dx = G.c[j].x - x, dy = G.c[j].y - y, d = dx * dx + dy * dy;
            if (d < bd) { bd = d; best = j; }
          }
          if (best < 0) return;
          if (best === back) path.pop(); else { path.push(best); api.haptic(3); }
          upd();
        }
        function curKind() {
          var w = path.map(function (i) { return round.g.charAt(i); }).join('');
          if (w.length < MINLEN) return { w: w, kind: w.length ? 'short' : 'live' };
          if (P.found[w]) return { w: w, kind: 'dup' };
          if (DICT && isWord(w)) return { w: w, kind: 'valid' };
          return { w: w, kind: 'live' };
        }
        function upd() {
          var c = curKind(), K = kindOf(c.kind);
          drawPath(P, G, path, K.line); paintTiles(P, path, K.tile);
          if (c.kind === 'valid' && P.kind !== 'valid') api.haptic(7);
          setWord(P, c.w, c.kind, c.kind === 'valid' ? '+' + pts(c.w.length) : (c.kind === 'dup' ? 'už máš' : ''));
        }
        function feed(x, y) {
          if (last) {
            var dx = x - last.x, dy = y - last.y, d = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(d / (R() * 0.4)));
            for (var k = 1; k <= n; k++) step(last.x + dx * k / n, last.y + dy * k / n);
          }
          last = { x: x, y: y };
        }
        function local(e) { return { x: e.clientX - G.br.left, y: e.clientY - G.br.top }; }
        board.addEventListener('pointerdown', function (e) {
          if (pid !== null || !round || ended) return;
          G = geometry(P); var p = local(e), i = hitTile(G, p.x, p.y, G.pitch * 0.5);
          e.preventDefault();
          pid = e.pointerId; try { board.setPointerCapture(pid); } catch (x) {}
          clearTimeout(fbTimer); fbTok++;
          path = []; last = null;
          if (i >= 0) { path = [i]; api.haptic(3); upd(); }
          last = p;
        });
        board.addEventListener('pointermove', function (e) {
          if (e.pointerId !== pid || !G) return; e.preventDefault();
          var evs = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
          if (evs && evs.length) for (var k = 0; k < evs.length; k++) { var p = local(evs[k]); feed(p.x, p.y); }
          else { var q = local(e); feed(q.x, q.y); }
        });
        function end(e, cancel) {
          if (e.pointerId !== pid) return; pid = null;
          try { board.releasePointerCapture(e.pointerId); } catch (x) {}
          var pp = path; path = []; last = null;
          drawPath(P, G, [], null); paintTiles(P, []);
          if (cancel || !pp.length) { setWord(P, ''); return; }
          submit(P, G, pp);
        }
        board.addEventListener('pointerup', function (e) { end(e, false); });
        board.addEventListener('pointercancel', function (e) { end(e, true); });
        board.addEventListener('contextmenu', function (e) { e.preventDefault(); });
        P.cancelSwipe = function () { pid = null; path = []; last = null; if (G) { drawPath(P, G, [], null); paintTiles(P, []); } };
      }
      /* zpětná vazba na kostkách; kromě barvy se liší i pohybem: uznané poskočí po řadě, opakované se jen stisknou, neuznané se zatřesou */
      function flash(P, G, idxs, color, tint, how) {
        var ln = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        ln.setAttribute('fill', 'none'); ln.setAttribute('stroke-linecap', 'round'); ln.setAttribute('stroke-linejoin', 'round');
        if (how === 'shake') ln.setAttribute('stroke-dasharray', '2 ' + (G.tile * 0.34).toFixed(0));
        drawPath(P, G, idxs, color, ln); P.svg.appendChild(ln);
        var a = ln.animate([{ opacity: .9 }, { opacity: .9, offset: 0.45 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' });
        a.onfinish = function () { if (ln.parentNode) ln.parentNode.removeChild(ln); };
        idxs.forEach(function (i, k) {
          var t = P.tiles[i];
          t._tint.style.background = tint; t._tint.style.mixBlendMode = 'multiply';
          t._tint.animate([{ opacity: 1 }, { opacity: 1, offset: 0.5 }, { opacity: 0 }], { duration: 620, easing: 'ease-out' });
          if (REDUCED) return;
          if (how === 'shake') t.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 340 });
          else if (how === 'press') t.animate([{ transform: 'scale(1)' }, { transform: 'scale(.9)', offset: 0.3 }, { transform: 'scale(1)', offset: .55 }, { transform: 'scale(.94)', offset: .75 }, { transform: 'scale(1)' }], { duration: 380 });
          else t.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-16%) scale(1.06)', offset: 0.45 }, { transform: 'translateY(0)' }], { duration: 300, delay: k * 32, easing: 'ease-out' });
        });
      }
      function submit(P, G, idxs) {
        var w = idxs.map(function (i) { return round.g.charAt(i); }).join('');
        var tok = ++fbTok;
        function clearLater() { clearTimeout(fbTimer); fbTimer = setTimeout(function () { if (tok === fbTok) setWord(P, ''); }, 900); }
        if (w.length < MINLEN) { setWord(P, w, 'short', 'moc krátké'); clearLater(); return; }
        if (P.found[w]) {
          setWord(P, w, 'dup', 'už máš'); flash(P, G, idxs, '#C58A10', '#F6D36B', 'press'); api.haptic(8); clearLater();
          var had = P.listEl.querySelector('[data-w="' + w + '"]');
          if (had && !REDUCED) had.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.24) rotate(-3deg)', offset: .35 }, { transform: 'scale(1) rotate(0deg)' }], { duration: 420 });
          return;
        }
        if (!DICT) { if (!dictErr && pend.indexOf(w) < 0) pend.push(w); setWord(P, w, 'short', dictErr ? 'slovník chybí' : 'ověřím…'); clearLater(); return; }
        if (!isWord(w)) { setWord(P, w, 'bad', 'není ve slovníku'); flash(P, G, idxs, '#A93327', '#EF9B90', 'shake'); api.haptic(25); clearLater(); return; }
        /* nové platné slovo */
        addWord(P, w);
        var p = pts(w.length);
        setWord(P, w, 'valid', '+' + p);
        flash(P, G, idxs, '#2F7A50', '#AEDBB8', 'hop');
        api.haptic(14);
        P.cntEl.textContent = String(round.words.length);
        flyWord(P, w);
        clearLater();
      }
      function bumpScore(P) {
        if (!ref || ref.scoreEl !== P.scoreEl) return;
        P.scoreEl.textContent = String(scoreOf(round ? round.words : []));
        if (!REDUCED) P.scoreEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.45)' }, { transform: 'scale(1)' }], { duration: 300 });
      }
      /* slovo odletí jako lístek do seznamu (když na seznam není místo, do počítadla slov) */
      function flyWord(P, w) {
        var c = addChip(P, w);
        if (REDUCED) { bumpScore(P); return; }
        var sr = stage.getBoundingClientRect(), from = P.wordEl.getBoundingClientRect();
        var listed = P.listEl.style.display !== 'none', to = (listed ? c : P.cntEl).getBoundingClientRect();
        var f = chip(w, 'position:absolute;left:0;top:0;z-index:5;pointer-events:none;will-change:transform,opacity');
        stage.appendChild(f);
        var fw = f.offsetWidth, fh = f.offsetHeight;
        var x0 = from.left - sr.left + from.width / 2 - fw / 2, y0 = from.top - sr.top + from.height / 2 - fh / 2;
        var x1 = to.left - sr.left + to.width / 2 - fw / 2, y1 = to.top - sr.top + to.height / 2 - fh / 2;
        if (listed) c.style.opacity = '0';
        var a = f.animate([
          { transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(1.25)', opacity: 0 },
          { transform: 'translate(' + x0 + 'px,' + (y0 - 6) + 'px) scale(1.4) rotate(-4deg)', opacity: 1, offset: 0.3 },
          { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(' + (listed ? 1 : .5) + ')', opacity: 1 }
        ], { duration: 560, easing: 'cubic-bezier(.45,0,.25,1)' });
        a.onfinish = a.oncancel = function () {
          if (f.parentNode) f.parentNode.removeChild(f);
          c.style.opacity = '';
          bumpScore(P);
        };
      }

      /* ---------- časomíra ---------- */
      function fmt(ms) { var s = Math.max(0, Math.ceil(ms / 1000)); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + (s % 60); }
      function tick() {
        raf = 0;
        if (destroyed || !round || ended) return;
        var rem = round.start + round.sec * 1000 - Date.now();
        if (rem <= 0) { finishRound(false); return; }
        if (ref && ref.bar) {
          ref.bar.style.transform = 'scaleX(' + (rem / (round.sec * 1000)).toFixed(4) + ')';
          var t = fmt(rem); if (ref.timeEl.textContent !== t) ref.timeEl.textContent = t;
          var low = rem <= 10000;
          if (low !== ref.low) {
            ref.low = low;
            ref.bar.style.background = low ? '#FF5F52' : '#E87A97';
            ref.timeEl.style.color = low ? '#FF8A7E' : '#FBF5F0';
            if (low) {      /* posledních 10 s: červený lem krabičky, s pohybem tepe po vteřinách */
              var gl = el('div', { class: 'sl-rim', 'data-slova': 'glow' });
              ref.tray.appendChild(gl); ref.glow = gl;
              if (!REDUCED) gl.animate([{ opacity: 1 }, { opacity: .25 }], { duration: 1000, iterations: Infinity, easing: 'ease-out' });
            }
          }
          if (low) {
            var sec = Math.ceil(rem / 1000);
            if (sec !== ref.lastSec) {
              ref.lastSec = sec;
              if (!REDUCED) {
                ref.timeEl.animate([{ transform: 'scale(1.28)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' });
                if (sec <= 5) {
                  var gn = el('div', { class: 'sl-ghostn', text: String(sec) }); ref.tray.appendChild(gn);
                  var ga = gn.animate([{ opacity: .34, transform: 'scale(1.3)' }, { opacity: .2, transform: 'scale(1)', offset: .35 }, { opacity: 0, transform: 'scale(.92)' }], { duration: 800, easing: 'ease-out' });
                  ga.onfinish = ga.oncancel = (function (n) { return function () { if (n.parentNode) n.parentNode.removeChild(n); }; })(gn);
                }
              }
              if (sec <= 3) api.haptic(10);
            }
          }
        }
        raf = requestAnimationFrame(tick);
      }
      function finishRound(resumed) {
        if (ended || !round) return;
        ended = true;
        if (ref && ref.cancelSwipe) ref.cancelSwipe();
        round.done = true; writeLS();
        if (!resumed && ref && ref.node) {
          var plaque = el('div', { class: 'sl-plate', style: 'font:600 46px/1 Fraunces,Georgia,serif;padding:22px 40px 24px', text: 'Čas!' });
          var shadeEl = el('div', { style: 'position:absolute;inset:0;background:#FBF5F0;opacity:.6' });
          var ov = el('div', { 'data-slova': 'timeup', style: 'position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center' }, [shadeEl, el('div', { style: 'position:relative' }, [plaque])]);
          stage.appendChild(ov);
          if (!REDUCED) {
            shadeEl.animate([{ opacity: 0 }, { opacity: .6 }], { duration: 200 });
            plaque.animate([{ opacity: 0, transform: 'translateY(-60px) rotate(-7deg)' }, { opacity: 1, transform: 'translateY(6px) rotate(1.500deg)', offset: .7 }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' });
          }
          api.haptic(30);
          setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); doCommit(); }, 900);
        } else doCommit();
      }
      function doCommit() {
        if (committing || destroyed || !round) return;
        if (myRes()) { sync(); return; }
        processPending();
        committing = true;
        var words = round.words.slice();
        shownKey = null; sync();   /* překresli na „odesílám“ */
        api.commit(function (d, vw) {
          if (!d.res) d.res = {};
          if (d.res[vw.me]) return null;                       /* výsledek se zapisuje jen jednou */
          var seen = {}, clean = [];
          words.forEach(function (w) { if (!seen[w] && w.length >= MINLEN) { seen[w] = 1; clean.push(w); } });
          var mine = { score: scoreOf(clean), words: clean };
          d.res[vw.me] = mine;
          var o = d.res[vw.other], nm = vw.names, fem = vw.me === 'teri';
          if (!o) return { turn: vw.other, push: nm[vw.me] + (fem ? ' uhrála ' : ' uhrál ') + mine.score + ' ' + bodu(mine.score) + '. Dokážeš víc?' };
          var win = mine.score > o.score ? vw.me : (mine.score < o.score ? vw.other : 'draw');
          var a = Math.max(mine.score, o.score), b = Math.min(mine.score, o.score);
          return { turn: vw.other, winner: win, push: win === 'draw' ? 'Slova: remíza ' + a + ' : ' + b : 'Slova: ' + nm[win] + (win === 'teri' ? ' vyhrála ' : ' vyhrál ') + a + ' : ' + b };
        }).then(function () { committing = false; if (!destroyed) { shownKey = null; sync(); } }, function () { committing = false; if (!destroyed) { shownKey = null; sync(); } });
      }

      /* ---------- čekání a výsledky ---------- */
      function oppState() {
        var o = v.other, s = v.state, t = s.st && s.st[o], fem = o === 'teri', nm = ui.names[o];
        if (!t) return nm + ' ještě ' + (fem ? 'nezačala' : 'nezačal') + '. Výsledky uvidíte oba, až dohraje' + (fem ? '' : '') + '.';
        var endAt = t + LEAD() + (s.sec || 90) * 1000;
        if (Date.now() < endAt + 2000) return nm + ' právě hraje. Výsledky uvidíte oba, až dohraje.';
        return nm + ' už své kolo ' + (fem ? 'odehrála' : 'odehrál') + '. Výsledek přijde, jakmile ' + (fem ? 'otevře' : 'otevře') + ' appku.';
      }
      function buildSending() {
        var retry = btn('Odeslat výsledek znovu', function () { ended = false; shownKey = null; doCommit(); }, 'margin-top:14px');
        var box = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:24px' }, [
          el('div', { style: 'font:600 22px/1.2 Fraunces,Georgia,serif', text: committing ? 'Odesílám výsledek…' : 'Výsledek se neodeslal' }),
          committing ? null : el('div', { style: 'font-size:14px;color:#6E595F', text: 'Zkontroluj připojení, nalezená slova mám uložená.' }),
          committing ? null : retry
        ]);
        return { node: box };
      }
      function buildWait() {
        var me = v.me, r = myRes(), o = v.other;
        var list = sorted(r.words);
        var accent = me === 'teri' ? '#F08AA6' : '#93C0E4';
        var head = el('div', { class: 'sl-plate', style: 'padding:18px 18px 20px;text-align:center' }, [
          sub('Tvoje kolo', 'color:#C9B2B8'),
          el('div', { 'data-slova': 'myscore', style: 'font:600 64px/1.05 Fraunces,Georgia,serif;margin-top:8px;color:' + accent, text: String(r.score) }),
          el('div', { style: 'font-size:14px;color:#E4D5D9;margin-top:2px', text: bodu(r.score) + ' · ' + r.words.length + ' ' + slov(r.words.length) })
        ]);
        /* soupeřova zavřená krabička — žádná slova ani body */
        var opp = card([
          draw('<rect x="3" y="9" width="26" height="17" rx="4" fill="#20151A"/><rect x="3" y="6" width="26" height="17" rx="4" fill="#33242A"/><path d="M10 14.500h12" stroke="' + ui.color(o) + '" stroke-width="3"/>', 40, 40, '0 0 32 32'),
          el('div', { 'data-slova': 'oppstate', style: 'flex:1 1 0;font-size:14px;line-height:1.4;font-weight:600;color:' + ui.color(o), text: oppState() })
        ], 'padding:12px 14px;display:flex;align-items:center;gap:12px');
        var rows = list.length ? el('div', { style: 'display:flex;flex-wrap:wrap;justify-content:center;gap:9px 7px;padding:0 2px 4px' }, list.map(function (w) { return chip(w); })) : null;
        if (rows && !REDUCED) Array.prototype.forEach.call(rows.childNodes, function (n, i) { n.animate([{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: 120 + Math.min(i * 35, 700), easing: 'ease-out', fill: 'backwards' }); });
        return { node: el('div', { style: 'position:absolute;inset:0;display:flex' }, [scroller([head, opp, rows ? sub('Tvoje slova', 'text-align:center;margin:2px 0 -4px') : null, rows])]) };
      }

      /* závěrečné srovnání: součty na tmavé liště, nejdelší slova, jedinečná slova po hráčích, společná zvlášť, co šlo najít */
      function buildDone() {
        var s = v.state, T = s.res.teri || { score: 0, words: [] }, M = s.res.miki || { score: 0, words: [] };
        var tset = {}, mset = {}; T.words.forEach(function (w) { tset[w] = 1; }); M.words.forEach(function (w) { mset[w] = 1; });
        var both = sorted(T.words.filter(function (w) { return mset[w]; }));
        var R = { teri: T, miki: M }, SET = { teri: tset, miki: mset }, winner = v.winner, counters = [];
        var LIGHT = { teri: '#F6A8BD', miki: '#A8CDEB' };
        function side(who) {
          var win = winner === who, sc = el('div', { 'data-slova': 'score-' + who, style: 'font:600 clamp(38px,10cqh,60px)/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;color:' + LIGHT[who] + ';margin:5px 0 3px;transform-origin:center', text: REDUCED ? String(R[who].score) : '0' });
          counters.push({ el: sc, to: R[who].score, win: win });
          return el('div', { 'data-slova': 'side-' + who, style: 'position:relative;text-align:center;padding:9px 4px 8px;border-radius:13px;background:' + (win ? '#4A3440' : 'transparent') + ';box-shadow:' + (win ? '0 3px 0 ' + ui.color(who) : 'none') }, [
            el('div', { style: 'display:flex;gap:5px;align-items:center;justify-content:center;font:700 12px/16px Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:' + LIGHT[who] }, [el('span', { text: ui.names[who] }), win ? draw(ART.cup, 16, 16) : null]),
            sc,
            el('div', { style: 'font-size:12px;color:#D9C4CA', text: R[who].words.length + ' ' + slov(R[who].words.length) })
          ]);
        }
        var diff = Math.abs(T.score - M.score);
        var mid = el('div', { style: 'text-align:center;min-width:54px' }, [
          el('div', { style: 'font:600 13px/1 Inter,sans-serif;color:#C9B2B8', text: winner === 'draw' ? 'remíza' : 'vs' }),
          winner === 'draw' ? null : el('div', { style: 'font:700 12px/1.2 Inter,sans-serif;color:#FBF5F0;margin-top:6px', text: '+' + diff })
        ]);
        var head = el('div', { 'data-slova': 'head', style: 'position:sticky;top:0;z-index:3;width:100%;box-sizing:border-box;background:#FBF5F0;padding:6px 14px 10px;display:flex;justify-content:center' }, [
          el('div', { class: 'sl-plate', style: 'width:100%;max-width:720px;box-sizing:border-box;padding:6px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:6px' }, [side('teri'), mid, side('miki')])
        ]);
        var rowsAll = [];
        function track(n) { rowsAll.push({ el: n, op: 1 }); return n; }
        /* nejdelší slovo každého, vyložené z kostek */
        function longest(who) {
          var w = R[who].words.slice().sort(function (a, b) { return b.length - a.length || (a < b ? -1 : 1); })[0];
          return el('div', { 'data-slova': 'long-' + who, style: 'display:flex;align-items:center;gap:10px;min-height:26px' }, [
            el('span', { style: 'flex:0 0 36px;font:700 12px/1 Inter,sans-serif;color:' + ui.color(who), text: ui.names[who] }),
            w ? track(mini(w, w.length > 8 ? 18 : 22)) : el('span', { style: 'font-size:13px;color:#7E686E', text: 'nic' }),
            w ? el('span', { style: 'margin-left:auto;font:600 12px/1 Inter,sans-serif;color:#6E595F;white-space:nowrap', text: '+' + pts(w.length) }) : null
          ]);
        }
        var longBox = card([sub('Nejdelší slovo', 'margin-bottom:11px'), el('div', { style: 'display:flex;flex-direction:column;gap:9px' }, [longest('teri'), longest('miki')])], 'padding:13px 12px 12px');
        function col(who) {
          var oset = SET[who === 'teri' ? 'miki' : 'teri'];
          var list = sorted(R[who].words.filter(function (w) { return !oset[w]; }));
          var rows = list.map(function (w) {
            return track(el('div', { 'data-slova': 'uniq', style: 'display:flex;justify-content:space-between;gap:6px;align-items:center;padding:6px 8px;border-radius:8px;font-size:15px;line-height:1.2;background:' + ui.light(who) + ';color:#2B1E22;font-weight:600;box-shadow:inset 3px 0 0 ' + ui.color(who) }, [
              el('span', { style: 'overflow:hidden;text-overflow:ellipsis', text: w }),
              el('span', { style: 'font-weight:700;font-size:12px;font-variant-numeric:tabular-nums;color:' + ui.color(who), text: '+' + pts(w.length) })
            ]));
          });
          return el('div', { 'data-slova': 'col-' + who, style: 'flex:1 1 0;min-width:0;display:flex;flex-direction:column;gap:4px' }, [sub('Jen ' + ui.names[who], 'color:' + ui.color(who) + ';margin:0 2px 3px')].concat(list.length ? rows : [el('div', { style: 'color:#7E686E;font-size:13px;padding:6px 2px', text: 'nic' })]));
        }
        var sharedBox = card([
          sub('Našli oba' + (both.length ? ' (' + both.length + ')' : ''), 'margin-bottom:10px'),
          both.length ? el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px 6px' }, both.map(function (w) { var c = track(chip(w, 'background:#EDE3DE;box-shadow:0 2px 0 #CBB9B1')); c.setAttribute('data-slova', 'shared'); return c; })) : el('div', { style: 'font-size:13px;color:#7E686E', text: 'nic' })
        ], 'padding:13px 12px');
        var kids = [longBox, card([el('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, [col('teri'), col('miki')])], 'padding:13px 10px 12px'), sharedBox];
        /* Co šlo najít */
        var best = el('div', { 'data-slova': 'best', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' });
        var bestBox = card([sub('Co šlo najít', 'text-align:center;margin-bottom:10px'), best], 'padding:14px 12px');
        if (DICT) {
          var all = solveCached(s.g), pick = pickBest(all, 10);
          pick.forEach(function (w) {
            var t = !!tset[w], m = !!mset[w], tag = t && m ? '✓✓' : (t ? '✓ ' + ui.names.teri : (m ? '✓ ' + ui.names.miki : '')), none = !t && !m;
            var tc = t && m ? '#2F7A50' : (t ? ui.color('teri') : ui.color('miki'));
            best.appendChild(el('div', { 'data-slova': none ? 'best-none' : 'best-found', style: 'display:flex;align-items:center;gap:7px;padding:6px 10px;border-radius:10px;background:' + (none ? '#FCEFC6' : '#F3EAE4') + ';border:1px ' + (none ? 'dashed #C58A10' : 'solid #EFE2DC') + ';font-size:15px;font-weight:600' }, [
              el('span', { text: w }), el('span', { style: 'font-size:12px;color:#6E595F', text: '+' + pts(w.length) }),
              tag ? el('span', { style: 'font-size:11.5px;color:' + tc, text: tag }) : null
            ]));
          });
          bestBox.appendChild(el('div', { style: 'text-align:center;font-size:12px;color:#7E686E;margin-top:10px', text: 'Na mřížce bylo celkem ' + all.length + ' ' + slov(all.length) + '. Zlatě: nikdo nenašel.' }));
        } else {
          best.appendChild(el('div', { style: 'font-size:13px;color:#7E686E', text: dictErr ? 'Slovník se nenačetl.' : 'Načítám slovník…' }));
        }
        var gm = trayEl(s.g, false); gm.tray.style.setProperty('--S', '164px'); gm.tray.style.margin = '0 auto 16px';
        bestBox.insertBefore(gm.tray, bestBox.children[1]);
        kids.push(bestBox);
        var sc = scroller(kids, 24, 720); sc.style.padding = '2px 14px 24px';
        var node = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:stretch' }, [el('div', { 'data-slova': 'donescroll', style: 'flex:1 1 0;min-height:0;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;display:flex;flex-direction:column' }, [head, sc])]);
        sc.style.flex = '0 0 auto'; sc.style.overflow = 'visible';
        return { node: node, reveal: function () { reveal(counters, rowsAll); } };
      }
      function reveal(counters, rows) {
        if (REDUCED) { counters.forEach(function (c) { c.el.textContent = String(c.to); }); return; }
        rows.forEach(function (r, i) { r.el.animate([{ opacity: 0, transform: 'translateY(8px)' }, { opacity: r.op, transform: 'none' }], { duration: 300, delay: 250 + Math.min(i * 40, 800), easing: 'ease-out', fill: 'backwards' }); });
        var t0 = performance.now() + 150, DUR = 1000;
        function f(now) {
          revRaf = 0;
          var k = Math.max(0, Math.min(1, (now - t0) / DUR)), e = 1 - Math.pow(1 - k, 3), fin = k >= 1;
          counters.forEach(function (c) { c.el.textContent = String(fin ? c.to : Math.round(c.to * e)); });
          if (!fin) { revRaf = requestAnimationFrame(f); return; }
          counters.forEach(function (c) { if (c.win) c.el.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: .4 }, { transform: 'scale(1)' }], { duration: 480, easing: 'ease-out' }); });
        }
        revRaf = requestAnimationFrame(f);
      }

      /* ---------- řízení režimů ---------- */
      function want() {
        if (v.done) return 'done';
        if (myRes()) return 'wait';
        if (round) return round.done ? 'sending' : (Date.now() < round.start ? 'count' : 'play');
        return 'intro';
      }
      function keyFor(m) {
        var s = v.state;
        if (m === 'done') return 'done|' + JSON.stringify(s.res) + '|' + s.g + '|' + (DICT ? 1 : 0) + (dictErr ? 'e' : '');
        if (m === 'wait') return 'wait|' + JSON.stringify(myRes()) + '|' + oppState();
        if (m === 'sending') return 'sending|' + (committing ? 1 : 0);
        if (m === 'play') return 'play|' + round.start;
        if (m === 'count') return 'count|' + round.start;
        return 'intro|' + !!(s.res && s.res[v.other]);
      }
      function sync() {
        if (destroyed) return;
        ensureRound();
        var m = want();
        /* kolo, které už vypršelo (po reloadu / po návratu do appky / na jiném zařízení) */
        if ((m === 'play' || m === 'count') && Date.now() >= round.start + round.sec * 1000) { finishRound(true); m = want(); }
        var k = keyFor(m);
        if (k !== shownKey) {
          shownKey = k;
          if (ref && ref.cancelSwipe) ref.cancelSwipe();
          cancelAnimationFrame(raf); raf = 0; clearTimeout(cdTimer); cdTimer = 0; cancelAnimationFrame(revRaf); revRaf = 0;
          root.textContent = '';
          ref = m === 'intro' ? buildIntro() : m === 'count' ? buildCount() : m === 'play' ? buildPlay() : m === 'sending' ? buildSending() : m === 'wait' ? buildWait() : buildDone();
          root.appendChild(ref.node);
          if (ref.holder) arrange(ref);
          if (m === 'play') { ref.low = null; raf = requestAnimationFrame(tick); }
          if (m === 'count') countTick();
          if (m === 'done' || m === 'wait') root.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
          if (m === 'done' && ref.reveal) ref.reveal();
        }
        if (m === 'intro') refreshIntro();
        if (m === 'play' && !raf && !ended) raf = requestAnimationFrame(tick);
      }
      function onVis() { if (!destroyed && document.visibilityState === 'visible') sync(); }
      document.addEventListener('visibilitychange', onVis);
      setTimeout(function () { if (!destroyed && ref && ref.go) refreshIntro(); }, 620);   /* tlačítko se „odjistí“ po 0,6 s */

      sync();
      if (round && round.done && !myRes() && !committing) doCommit();

      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () { destroyed = true; if (ro) ro.disconnect(); cancelAnimationFrame(raf); cancelAnimationFrame(revRaf); clearTimeout(cdTimer); clearTimeout(fbTimer); document.removeEventListener('visibilitychange', onVis); }
      };
    },
    _t: null
  };
  mod._t = { solve: solve, quickGrid: quickGrid, goodGrid: goodGrid, quality: quality, pts: pts, setDict: function (a) { DICT = a; }, setCommon: function (a) { COMMON = a; }, isWord: isWord, pickBest: pickBest };
  TukGames.register(mod);
})();
