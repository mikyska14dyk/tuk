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
    var get = function (f) { return fetch(f).then(function (r) { if (!r.ok) throw new Error('dict ' + r.status); return r.text(); }).then(function (t) { var a = t.split('\n'); if (a.length && a[a.length - 1] === '') a.pop(); return a; }); };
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

  /* ---------- modul ---------- */
  var mod = {
    id: 'slova', name: 'Slova', icon: '🔤',
    blurb: 'Najdi v mřížce co nejvíc českých slov za 90 vteřin.',
    rules: 'Oba hrajete stejnou mřížku 5×5, každý jedno kolo (90 s), kdy chcete.\nTáhni prstem po sousedních písmenech (i šikmo, každé jen jednou), slovo má aspoň 3 písmena. Pusť prst a slovo se odešle.\nBody: 3 písmena = 1, 4 = 2, 5 = 4, 6 = 7, 7 = 11, 8+ = 16. Kdo uhraje víc, vyhrává.\nKolo nejde opakovat ani zastavit — čas běží, i když appku zavřeš.',
    create: function () { return { v: 1, g: quickGrid(5), checked: false, res: {} }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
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
      function btn(text, onclick, extra) { return el('button', { style: 'all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:16px;background:#BE4668;color:#fff;font:600 16px/1 Inter,system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;' + (extra || ''), text: text, onclick: onclick }); }
      function setBtnState(b, text, disabled) { b.textContent = text; if (disabled) { b.setAttribute('disabled', ''); b.style.opacity = '.55'; b.style.pointerEvents = 'none'; } else { b.removeAttribute('disabled'); b.style.opacity = '1'; b.style.pointerEvents = 'auto'; } }
      function wordRow(w, dim) {
        return el('div', { style: 'display:flex;justify-content:space-between;gap:8px;padding:5px 2px;font-size:15px;line-height:1.2;border-bottom:1px solid #F4EAE4;' + (dim ? 'opacity:.38;' : '') }, [
          el('span', { style: 'font-weight:500;overflow:hidden;text-overflow:ellipsis', text: w }),
          el('span', { style: 'color:#6E595F;font-weight:600;font-variant-numeric:tabular-nums', text: '+' + pts(w.length) })
        ]);
      }
      function scroller(kids, bottom, maxw) { return el('div', { style: 'flex:1 1 0;min-height:0;width:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 14px ' + (bottom || 18) + 'px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;align-items:center' }, [el('div', { style: 'width:100%;max-width:' + (maxw || 560) + 'px;display:flex;flex-direction:column;gap:12px' }, kids)]); }
      function sub(t, extra) { return el('div', { style: 'font:600 12px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9B868B;' + (extra || ''), text: t }); }

      /* ---------- úvod: rozmazaná mřížka + Začít kolo ---------- */
      function buildIntro() {
        var other = v.other, otherDone = v.state.res && v.state.res[other], sec = v.state.sec || SEC();
        var ghost = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;filter:blur(2.5px);opacity:.75;pointer-events:none' });
        var gb = el('div', { style: 'width:min(100cqw - 40px, 100cqh - 40px, 420px);aspect-ratio:1;display:grid;grid-template-columns:repeat(' + sideOf(v.state.g) + ',1fr);gap:2.4%;padding:2.6%;box-sizing:border-box;background:#EAD9CF;border-radius:26px' });
        for (var i = 0; i < v.state.g.length; i++) gb.appendChild(el('div', { style: 'border-radius:18%;background:#FFF9EE;box-shadow:0 3px 0 #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 22px/1 Fraunces,Georgia,serif;color:#D9C6BC', text: '?' }));
        ghost.appendChild(gb);
        var go = btn('Načítám slovník…', onStart, 'width:100%;margin-top:6px');
        go.setAttribute('data-slova', 'start'); setBtnState(go, 'Načítám slovník…', true);
        var msg = el('div', { 'data-slova': 'msg', style: 'font-size:13px;line-height:1.4;color:#B03A2E;text-align:center;font-weight:600;display:none' });
        var retry = el('button', { style: 'all:unset;cursor:pointer;color:#8F2F4C;font:600 14px Inter,sans-serif;text-align:center;padding:8px;display:none', text: 'Slovník se nenačetl — zkusit znovu', onclick: retryDict });
        function rule(ic, html) {
          return el('div', { style: 'display:flex;gap:10px;align-items:flex-start;font-size:13.5px;line-height:1.4;color:#4B3A40' }, [
            el('div', { style: 'flex:0 0 26px;height:26px;border-radius:9px;background:#F7E4E9;display:flex;align-items:center;justify-content:center;font:700 13px/1 Inter,sans-serif;color:#8F2F4C', text: ic }),
            el('div', { style: 'flex:1 1 0;padding-top:1px' }, html)
          ]);
        }
        var b = function (t) { return el('b', { style: 'font-weight:700;color:#2B1E22', text: t }); };
        var info = card([
          el('div', { style: 'font:600 24px/1.15 Fraunces,Georgia,serif;text-align:center', text: 'Slova' }),
          el('div', { style: 'margin-top:12px;display:flex;flex-direction:column;gap:9px' }, [
            rule('🔤', [ui.names[other] + ' dostane ', b('úplně stejná písmena'), '. Vyhrává, kdo uhraje víc bodů.']),
            rule('⏱', ['Máš ', b(sec + ' vteřin'), '. Táhni prstem po sousedních písmenech (i šikmo), slova od 3 písmen.']),
            rule('1×', ['Kolo jde ', b('odehrát jen jednou'), '. Čas běží, i když appku zavřeš, a jinde se nezačne znovu.'])
          ]),
          otherDone ? el('div', { style: 'font-size:13px;line-height:1.4;color:' + ui.color(other) + ';text-align:center;margin-top:10px;font-weight:600', text: ui.names[other] + ' už ' + (other === 'teri' ? 'hrála' : 'hrál') + '. Kolik uhrál' + (other === 'teri' ? 'a' : '') + ', uvidíš po svém kole.' }) : null,
          el('div', { style: 'margin-top:14px;display:flex;flex-direction:column;gap:6px' }, [msg, go, retry])
        ], 'position:relative;padding:18px 18px 14px;width:min(100cqw - 32px, 380px);box-sizing:border-box;max-height:calc(100cqh - 16px);overflow-y:auto');
        var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center' }, [info]);
        var box = el('div', { style: 'position:absolute;inset:0' }, [ghost, wrap]);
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

      /* ---------- odpočet 3-2-1 ---------- */
      function buildCount() {
        var num = el('div', { style: 'font:600 min(34cqw,40cqh,170px)/1 Fraunces,Georgia,serif;color:#BE4668;font-variant-numeric:tabular-nums' });
        var box = el('div', { 'data-slova': 'count', style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;text-align:center' }, [
          el('div', { style: 'font:600 15px/1 Inter,sans-serif;color:#6E595F', text: 'Připrav se…' }), num,
          el('div', { style: 'font-size:13px;color:#9B868B', text: 'Písmena se ukážou, až doběhne odpočet.' })
        ]);
        return { node: box, num: num, last: null };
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
      function buildPlay() {
        var g = round.g, n = sideOf(g), tiles = [], found = {};
        round.words.forEach(function (w) { found[w] = 1; });
        var LAB = 'font:600 11.5px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9B868B;margin-bottom:3px;';
        var scoreEl = el('div', { 'data-slova': 'score', style: 'font:600 24px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;transform-origin:left center', text: String(scoreOf(round.words)) });
        var scoreLab = el('div', { style: LAB, text: 'Body' });
        var timeEl = el('div', { 'data-slova': 'time', style: 'font:600 30px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:center;transition:color .3s;min-width:3.2ch' });
        timeEl.textContent = fmt(round.start + round.sec * 1000 - Date.now());
        var cntEl = el('div', { style: 'font:600 24px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:right', text: String(round.words.length) });
        var cntLab = el('div', { style: LAB + 'text-align:right', text: 'Slov' });
        var bar = el('div', { style: 'height:100%;background:#BE4668;border-radius:6px;transform-origin:left center;transform:scaleX(1)' });
        var hud = el('div', { style: 'width:var(--S);display:flex;flex-direction:column;gap:7px;flex-shrink:0' }, [
          el('div', { style: 'display:grid;grid-template-columns:1fr auto 1fr;align-items:end' }, [el('div', null, [scoreLab, scoreEl]), timeEl, el('div', null, [cntLab, cntEl])]),
          el('div', { style: 'height:10px;border-radius:6px;background:#EFE2DC;overflow:hidden' }, [bar])
        ]);
        var wordEl = el('div', { 'data-slova': 'word', style: 'height:40px;display:flex;align-items:center;justify-content:center;flex-shrink:0;width:var(--S)' });
        var board = el('div', { 'data-slova': 'board', style: 'position:relative;width:var(--S);height:var(--S);background:#EAD9CF;border-radius:26px;padding:2.6%;box-sizing:border-box;display:grid;grid-template-columns:repeat(' + n + ',1fr);grid-template-rows:repeat(' + n + ',1fr);gap:' + (n > 4 ? '2.2' : '2.6') + '%;touch-action:none;-webkit-user-select:none;user-select:none;flex-shrink:0;box-shadow:0 18px 36px -22px rgba(43,30,34,.6);transition:background-color .6s' });
        for (var i = 0; i < g.length; i++) {
          var t = el('div', { 'data-t': i, style: 'border-radius:18%;background:#FFF9EE;box-shadow:0 3px 0 #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 calc(var(--S) * ' + (0.5 / n).toFixed(4) + ')/1 Fraunces,Georgia,serif;color:#2B1E22;text-transform:uppercase;pointer-events:none;will-change:transform' });
          t.textContent = g.charAt(i);
          tiles.push(t); board.appendChild(t);
        }
        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible');
        var line = document.createElementNS(svgNS, 'polyline');
        line.setAttribute('fill', 'none'); line.setAttribute('stroke-linecap', 'round'); line.setAttribute('stroke-linejoin', 'round'); line.setAttribute('stroke', 'rgba(190,70,104,.7)');
        svg.appendChild(line); board.appendChild(svg);
        var holder = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;padding:4px 12px 6px;box-sizing:border-box;--S:min(100cqw - 24px, 100cqh - 122px, 540px)' }, [hud, wordEl, board]);
        var P = { node: holder, tiles: tiles, board: board, svg: svg, line: line, wordEl: wordEl, scoreEl: scoreEl, cntEl: cntEl, timeEl: timeEl, bar: bar, found: found, kind: null };
        setWord(P, '');
        bindSwipe(P);
        return P;
      }
      /* stavy slova: idle | live | valid | dup | bad | short */
      var KIND = {
        live: { c: '#2B1E22', bg: 'transparent', line: 'rgba(190,70,104,.75)', tile: '#F7D5DF' },
        short: { c: '#9B868B', bg: 'transparent', line: 'rgba(190,70,104,.75)', tile: '#F7D5DF' },
        valid: { c: '#2E7A52', bg: '#DDF0E4', line: 'rgba(60,140,98,.9)', tile: '#CFE7D8' },
        dup: { c: '#9A6B00', bg: '#FBEFC8', line: 'rgba(214,160,30,.9)', tile: '#FBE7A6' },
        bad: { c: '#B03A2E', bg: '#F9E1DD', line: 'rgba(192,57,43,.7)', tile: '#F6C9C3' }
      };
      function setWord(P, txt, kind, tag) {
        P.wordEl.textContent = '';
        if (!txt) { P.wordEl.appendChild(el('span', { style: 'font:500 14px Inter,sans-serif;color:#B9A8AC', text: 'táhni prstem po písmenech' })); P.kind = null; return; }
        var K = KIND[kind || 'live'];
        var pill = el('span', { 'data-kind': kind || 'live', style: 'display:flex;align-items:center;gap:10px;padding:0 14px;height:38px;border-radius:15px;background:' + K.bg + ';color:' + K.c + ';transition:background-color .12s;max-width:100%;box-sizing:border-box' }, [
          el('span', { style: 'font:600 27px/1 Fraunces,Georgia,serif;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;overflow:hidden;text-overflow:clip', text: txt }),
          tag ? el('span', { style: 'font:700 15px Inter,sans-serif;letter-spacing:0;white-space:nowrap', text: tag }) : null
        ]);
        P.wordEl.appendChild(pill);
        if (kind === 'valid' && P.kind !== 'valid' && !REDUCED) pill.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1.06)', offset: .6 }, { transform: 'scale(1)' }], { duration: 200 });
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
        var pts = path.map(function (i) { return G.c[i].x.toFixed(1) + ',' + G.c[i].y.toFixed(1); }).join(' ');
        var ln = target || P.line;
        ln.setAttribute('points', pts); ln.setAttribute('stroke-width', (G.tile * (target ? 0.17 : 0.13)).toFixed(1));
        if (color) ln.setAttribute('stroke', color);
      }
      function paintTiles(P, path, tint) {
        for (var i = 0; i < P.tiles.length; i++) {
          var on = path.indexOf(i) >= 0, t = P.tiles[i];
          t.style.background = on ? (tint || '#F7D5DF') : '#FFF9EE';
          t.style.transform = on ? 'scale(.94)' : 'none';
          t.style.transition = 'transform .08s, background-color .08s';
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
          var c = curKind(), K = KIND[c.kind];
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
      function flash(P, G, idxs, color, tint, shake) {
        var ln = document.createElementNS('http://www.w3.org/2000/svg', 'polyline');
        ln.setAttribute('fill', 'none'); ln.setAttribute('stroke-linecap', 'round'); ln.setAttribute('stroke-linejoin', 'round');
        drawPath(P, G, idxs, color, ln); P.svg.appendChild(ln);
        var a = ln.animate([{ opacity: 1 }, { opacity: 1, offset: 0.45 }, { opacity: 0 }], { duration: 650, easing: 'ease-out' });
        a.onfinish = function () { if (ln.parentNode) ln.parentNode.removeChild(ln); };
        idxs.forEach(function (i, k) {
          var t = P.tiles[i];
          t.animate([{ backgroundColor: tint }, { backgroundColor: tint, offset: 0.5 }, { backgroundColor: '#FFF9EE' }], { duration: 650, easing: 'ease-out' });
          if (shake) t.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(-4px)' }, { transform: 'translateX(3px)' }, { transform: 'translateX(0)' }], { duration: 340 });
          else t.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: 0.35 }, { transform: 'scale(1)' }], { duration: 320, delay: k * 24 });
        });
      }
      function submit(P, G, idxs) {
        var w = idxs.map(function (i) { return round.g.charAt(i); }).join('');
        var tok = ++fbTok;
        function clearLater() { clearTimeout(fbTimer); fbTimer = setTimeout(function () { if (tok === fbTok) setWord(P, ''); }, 900); }
        if (w.length < MINLEN) { setWord(P, w, 'short', 'moc krátké'); clearLater(); return; }
        if (P.found[w]) { setWord(P, w, 'dup', 'už máš'); flash(P, G, idxs, 'rgba(232,178,58,.65)', '#FBE7A6', false); api.haptic(8); clearLater(); return; }
        if (!DICT) { if (!dictErr && pend.indexOf(w) < 0) pend.push(w); setWord(P, w, 'short', dictErr ? 'slovník chybí' : 'ověřím…'); clearLater(); return; }
        if (!isWord(w)) { setWord(P, w, 'bad', 'není ve slovníku'); flash(P, G, idxs, 'rgba(192,57,43,.5)', '#F6C9C3', true); api.haptic(25); clearLater(); return; }
        /* nové platné slovo */
        addWord(P, w);
        var p = pts(w.length);
        setWord(P, w, 'valid', '+' + p);
        flash(P, G, idxs, 'rgba(78,143,107,.6)', '#CFE7D8', false);
        api.haptic(14);
        P.cntEl.textContent = String(round.words.length);
        flyPoints(P, G, idxs, p);
        clearLater();
      }
      function flyPoints(P, G, idxs, p) {
        var sr = stage.getBoundingClientRect(), br = P.board.getBoundingClientRect(), tr = P.scoreEl.getBoundingClientRect();
        var mid = idxs[(idxs.length / 2) | 0], x0 = br.left - sr.left + G.c[mid].x, y0 = br.top - sr.top + G.c[mid].y;
        var x1 = tr.left - sr.left + tr.width / 2, y1 = tr.top - sr.top + tr.height / 2;
        var f = el('div', { style: 'position:absolute;left:0;top:0;z-index:5;pointer-events:none;font:700 26px/1 Fraunces,Georgia,serif;color:#4E8F6B;text-shadow:0 2px 0 #fff, 0 0 8px #fff;will-change:transform,opacity', text: '+' + p });
        stage.appendChild(f);
        var a = f.animate([
          { transform: 'translate(' + (x0 - 14) + 'px,' + (y0 - 14) + 'px) scale(.7)', opacity: 0 },
          { transform: 'translate(' + (x0 - 14) + 'px,' + (y0 - 40) + 'px) scale(1.25)', opacity: 1, offset: 0.25 },
          { transform: 'translate(' + (x1 - 12) + 'px,' + (y1 - 14) + 'px) scale(.8)', opacity: 1 }
        ], { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)' });
        a.onfinish = function () {
          if (f.parentNode) f.parentNode.removeChild(f);
          if (ref && ref.scoreEl === P.scoreEl) {
            P.scoreEl.textContent = String(scoreOf(round ? round.words : []));
            P.scoreEl.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)', color: '#4E8F6B' }, { transform: 'scale(1)' }], { duration: 300 });
          }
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
            ref.bar.style.background = low ? '#D6453D' : '#BE4668';
            ref.timeEl.style.color = low ? '#D6453D' : '#2B1E22';
            ref.board.style.background = low ? '#E6CFC6' : '#EAD9CF';
            if (low && !REDUCED) {      /* posledních 10 s: jemně pulzující červený lem plochy (nepřekáží, neblokuje dotyk) */
              var gl = el('div', { 'data-slova': 'glow', style: 'position:absolute;inset:0;pointer-events:none;z-index:4;box-shadow:inset 0 0 44px 4px rgba(214,69,61,.30);opacity:0' });
              root.appendChild(gl); ref.glow = gl;
              gl.animate([{ opacity: 0.15 }, { opacity: 1 }], { duration: 650, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
            }
          }
          if (low) { var sec = Math.ceil(rem / 1000); if (sec !== ref.lastSec) { ref.lastSec = sec; if (!REDUCED) ref.timeEl.animate([{ transform: 'scale(1.22)' }, { transform: 'scale(1)' }], { duration: 320, easing: 'ease-out' }); if (sec <= 3) api.haptic(10); } }
        }
        raf = requestAnimationFrame(tick);
      }
      function finishRound(resumed) {
        if (ended || !round) return;
        ended = true;
        if (ref && ref.cancelSwipe) ref.cancelSwipe();
        round.done = true; writeLS();
        if (!resumed && ref && ref.node) {
          if (ref.glow && ref.glow.parentNode) ref.glow.parentNode.removeChild(ref.glow);
          var ov = el('div', { 'data-slova': 'timeup', style: 'position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:rgba(251,245,240,.72);font:600 46px/1 Fraunces,Georgia,serif;color:#BE4668', text: 'Čas!' });
          stage.appendChild(ov);
          ov.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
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
        var list = r.words.slice().sort(function (a, b) { return pts(b.length) - pts(a.length) || (a < b ? -1 : 1); });
        var head = card([
          sub('Tvoje kolo', 'text-align:center'),
          el('div', { 'data-slova': 'myscore', style: 'font:600 56px/1.05 Fraunces,Georgia,serif;text-align:center;margin-top:6px;color:' + ui.color(me), text: String(r.score) }),
          el('div', { style: 'text-align:center;font-size:14px;color:#6E595F;margin-top:2px', text: bodu(r.score) + ' · ' + r.words.length + ' ' + slov(r.words.length) }),
          el('div', { 'data-slova': 'oppstate', style: 'text-align:center;font-size:14px;line-height:1.4;margin-top:12px;font-weight:600;color:' + ui.color(o), text: oppState() })
        ], 'padding:20px 18px 18px');
        var rows = list.length ? card(list.map(function (w) { return wordRow(w); }), 'padding:8px 16px') : null;
        return { node: el('div', { style: 'position:absolute;inset:0;display:flex' }, [scroller([head, rows ? sub('Tvoje slova', 'margin:4px 4px 0') : null, rows])]) };
      }

      /* závěrečné srovnání: velké součty nahoře (lepí se), pod nimi slova — jen jeden našel = barva hráče, oba = bledě */
      function buildDone() {
        var s = v.state, T = s.res.teri || { score: 0, words: [] }, M = s.res.miki || { score: 0, words: [] };
        var tset = {}, mset = {}; T.words.forEach(function (w) { tset[w] = 1; }); M.words.forEach(function (w) { mset[w] = 1; });
        var shared = 0; T.words.forEach(function (w) { if (mset[w]) shared++; });
        var R = { teri: T, miki: M }, SET = { teri: tset, miki: mset }, winner = v.winner, counters = [];
        function side(who) {
          var win = winner === who, sc = el('div', { 'data-slova': 'score-' + who, style: 'font:600 clamp(36px,10cqh,60px)/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;color:' + ui.color(who) + ';margin:6px 0 4px;transform-origin:center', text: REDUCED ? String(R[who].score) : '0' });
          counters.push({ el: sc, to: R[who].score, win: win });
          return el('div', { 'data-slova': 'side-' + who, style: 'text-align:center;padding:9px 4px 8px;border-radius:18px;background:' + (win ? ui.light(who) : 'transparent') + ';' + (win ? 'box-shadow:0 0 0 2px ' + ui.color(who) + ' inset' : 'box-shadow:0 0 0 1px #EFE2DC inset') }, [
            el('div', { style: 'font:700 12px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:' + ui.color(who), text: ui.names[who] + (win ? ' 🏆' : '') }),
            sc,
            el('div', { style: 'font-size:12px;color:#6E595F', text: R[who].words.length + ' ' + slov(R[who].words.length) })
          ]);
        }
        var diff = Math.abs(T.score - M.score);
        var mid = el('div', { style: 'text-align:center;min-width:54px' }, [
          el('div', { style: 'font:600 13px/1 Inter,sans-serif;color:#9B868B', text: winner === 'draw' ? 'remíza' : 'vs' }),
          winner === 'draw' ? null : el('div', { style: 'font:700 12px/1.2 Inter,sans-serif;color:#6E595F;margin-top:6px', text: '+' + diff })
        ]);
        var head = el('div', { 'data-slova': 'head', style: 'position:sticky;top:0;z-index:3;width:100%;box-sizing:border-box;background:#FBF5F0;padding:10px 14px 8px;display:flex;justify-content:center' }, [
          el('div', { style: 'width:100%;max-width:720px;display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:8px' }, [side('teri'), mid, side('miki')])
        ]);
        var rowsAll = [];
        function col(who) {
          var oset = SET[who === 'teri' ? 'miki' : 'teri'];
          var list = R[who].words.slice().sort(function (a, b) { return pts(b.length) - pts(a.length) || (a < b ? -1 : 1); });
          var rows = list.map(function (w) {
            var uniq = !oset[w];
            var row = el('div', { 'data-slova': uniq ? 'uniq' : 'shared', style: 'display:flex;justify-content:space-between;gap:8px;align-items:center;padding:6px 9px;border-radius:11px;font-size:15px;line-height:1.2;' + (uniq ? 'background:' + ui.light(who) + ';color:' + ui.color(who) + ';font-weight:700' : 'color:#2B1E22;opacity:.38;font-weight:500') }, [
              el('span', { style: 'overflow:hidden;text-overflow:ellipsis', text: w }),
              el('span', { style: 'font-weight:700;font-variant-numeric:tabular-nums;opacity:.85', text: '+' + pts(w.length) })
            ]);
            rowsAll.push({ el: row, op: uniq ? 1 : 0.38 });
            return row;
          });
          return el('div', { 'data-slova': 'col-' + who, style: 'flex:1 1 0;min-width:0;background:#fff;border:1px solid #EFE2DC;border-top:4px solid ' + ui.color(who) + ';border-radius:16px;padding:8px 6px;box-sizing:border-box;display:flex;flex-direction:column;gap:4px' }, list.length ? rows : [el('div', { style: 'text-align:center;color:#9B868B;font-size:13px;padding:10px 0', text: 'nic' })]);
        }
        var kids = [
          el('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, [col('teri'), col('miki')]),
          el('div', { style: 'display:flex;flex-wrap:wrap;justify-content:center;gap:4px 14px;font-size:12px;color:#6E595F' }, [
            el('span', { style: 'color:' + ui.color('teri') + ';font-weight:600', text: '● jen ' + ui.names.teri }),
            el('span', { style: 'color:' + ui.color('miki') + ';font-weight:600', text: '● jen ' + ui.names.miki }),
            el('span', { style: 'color:#9B868B', text: '○ bledě: našli oba' + (shared ? ' (' + shared + ')' : '') })
          ])
        ];
        /* Co šlo najít */
        var best = el('div', { 'data-slova': 'best', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' });
        var bestBox = card([sub('Co šlo najít', 'text-align:center;margin-bottom:10px'), best], 'padding:14px 12px');
        if (DICT) {
          var all = solveCached(s.g), pick = pickBest(all, 10);
          pick.forEach(function (w) {
            var t = !!tset[w], m = !!mset[w], tag = t && m ? '✓✓' : (t ? '✓ ' + ui.names.teri : (m ? '✓ ' + ui.names.miki : '')), none = !t && !m;
            var tc = t && m ? '#4E8F6B' : (t ? ui.color('teri') : ui.color('miki'));
            best.appendChild(el('div', { 'data-slova': none ? 'best-none' : 'best-found', style: 'display:flex;align-items:center;gap:7px;padding:7px 11px;border-radius:14px;background:' + (none ? '#FFF4D6' : '#F3EAE4') + ';border:1px solid ' + (none ? '#F1D88E' : '#EFE2DC') + ';font-size:15px;font-weight:600' }, [
              el('span', { text: w }), el('span', { style: 'font-size:12px;color:#6E595F', text: '+' + pts(w.length) }),
              tag ? el('span', { style: 'font-size:11px;color:' + tc, text: tag }) : null
            ]));
          });
          bestBox.appendChild(el('div', { style: 'text-align:center;font-size:12px;color:#9B868B;margin-top:10px', text: 'Na mřížce bylo celkem ' + all.length + ' ' + slov(all.length) + '. Zlatě: nikdo nenašel.' }));
        } else {
          best.appendChild(el('div', { style: 'font-size:13px;color:#9B868B', text: dictErr ? 'Slovník se nenačetl.' : 'Načítám slovník…' }));
        }
        var mini = el('div', { style: 'display:grid;grid-template-columns:repeat(' + sideOf(s.g) + ',1fr);gap:5px;width:152px;margin:0 auto 12px' });
        for (var i = 0; i < s.g.length; i++) mini.appendChild(el('div', { style: 'aspect-ratio:1;border-radius:9px;background:#FFF9EE;border:1px solid #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 16px/1 Fraunces,Georgia,serif;text-transform:uppercase', text: s.g.charAt(i) }));
        bestBox.insertBefore(mini, bestBox.children[1]);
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
        destroy: function () { destroyed = true; cancelAnimationFrame(raf); cancelAnimationFrame(revRaf); clearTimeout(cdTimer); clearTimeout(fbTimer); document.removeEventListener('visibilitychange', onVis); }
      };
    },
    _t: null
  };
  mod._t = { solve: solve, quickGrid: quickGrid, goodGrid: goodGrid, quality: quality, pts: pts, setDict: function (a) { DICT = a; }, setCommon: function (a) { COMMON = a; }, isWord: isWord, pickBest: pickBest };
  TukGames.register(mod);
})();
