/* Slova — hledání slov v mřížce 4×4 pro TukGames (viz hry/SPEC.md)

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

   PRAVIDLA: mřížka 4×4, každé kolo 90 s, hrají oba nezávisle na stejné mřížce; slova od 3 písmen, sousední dlaždice
   (8 směrů), každá dlaždice jen jednou; body 3→1, 4→2, 5→4, 6→7, 7→11, 8+→16. CH = dvě dlaždice C+H.

   STAV: { v:1, g:'16 malých písmen', checked:bool, res:{ teri?:{score,words:[…]}, miki?:{…} } }
   - create() udělá rychlou mřížku podle četnosti písmen (checked:false). Až je slovník načten, první hráč, který
     stiskne „Začít kolo“ (a nikdo ještě nemá výsledek), commitne vylepšenou mřížku (≥ 40 slov, ≥ 8 slov o 5+ písmenech;
     checked:true, turn zůstává 'both', push '-') a teprve potom se spustí časomíra. Mutátor je idempotentní.
   - Začátek kola se zapisuje do localStorage (klíč tuk:slova:<id hry>:<role>) včetně nalezených slov; po reloadu se kolo
     obnoví se zbývajícím časem, uplynulé kolo se hned odešle. Výsledek commituje mutátor jen jednou (res[me] už existuje → null).
   - Test hook: window.__slovaTest = { roundSec } (čte se jen při začátku kola, výchozí 90). */
(function () {
  'use strict';
  var N = 4, CELLS = 16, MINLEN = 3;
  var PTS = { 3: 1, 4: 2, 5: 4, 6: 7, 7: 11 };
  function pts(len) { return len >= 8 ? 16 : (PTS[len] || 0); }
  function bodu(n) { return n === 1 ? 'bod' : (n >= 2 && n <= 4 ? 'body' : 'bodů'); }
  function slov(n) { return n === 1 ? 'slovo' : (n >= 2 && n <= 4 ? 'slova' : 'slov'); }

  /* ---------- slovník (modulová cache) ---------- */
  var DICT = null, dictP = null;
  function loadDict() {
    if (DICT) return Promise.resolve(DICT);
    if (dictP) return dictP;
    dictP = fetch('hry-slova-slovnik.txt').then(function (r) { if (!r.ok) throw new Error('dict ' + r.status); return r.text(); }).then(function (t) {
      var a = t.split('\n'); if (a.length && a[a.length - 1] === '') a.pop();
      DICT = a; return a;
    }).catch(function (e) { dictP = null; throw e; });
    return dictP;
  }
  function lb(a, p) { var lo = 0, hi = a.length; while (lo < hi) { var m = (lo + hi) >> 1; if (a[m] < p) lo = m + 1; else hi = m; } return lo; }
  function isWord(w) { var i = lb(DICT, w); return i < DICT.length && DICT[i] === w; }

  /* ---------- mřížka ---------- */
  var NB = []; (function () { for (var i = 0; i < CELLS; i++) { var r = (i / N) | 0, c = i % N, l = []; for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) { if (!dr && !dc) continue; var rr = r + dr, cc = c + dc; if (rr >= 0 && rr < N && cc >= 0 && cc < N) l.push(rr * N + cc); } NB.push(l); } })();
  function adjacent(a, b) { return NB[a].indexOf(b) >= 0; }
  var VOW = 'aeiouyáéěíóúůý', RARE = 'ďťňóúfg';
  var LET = [['a', 8], ['e', 7.5], ['o', 8], ['i', 5.5], ['u', 3], ['y', 3.4], ['á', 1.8], ['é', 1.1], ['ě', 1.5], ['í', 3], ['ý', 1.5], ['ů', 0.8], ['ú', 0.25], ['ó', 0.05],
    ['n', 6.5], ['t', 5.5], ['s', 5.5], ['v', 4.8], ['r', 4.5], ['l', 4], ['k', 3.8], ['d', 3.7], ['p', 3.4], ['m', 3.3], ['c', 3], ['z', 3], ['j', 2.3], ['h', 2.4], ['b', 1.8],
    ['č', 1.1], ['š', 1], ['ř', 1.2], ['ž', 1], ['ň', 0.3], ['ť', 0.05], ['ď', 0.03], ['f', 0.4], ['g', 0.2]];
  var LTOT = LET.reduce(function (s, x) { return s + x[1]; }, 0);
  function pick() { var r = Math.random() * LTOT; for (var i = 0; i < LET.length; i++) { r -= LET[i][1]; if (r <= 0) return LET[i][0]; } return 'e'; }
  function quickGrid() {
    for (var t = 0; t < 200; t++) {
      var a = [], vow = 0, rare = 0, cnt = {}, ok = true;
      for (var i = 0; i < CELLS; i++) { var l = pick(); a.push(l); if (VOW.indexOf(l) >= 0) vow++; if (RARE.indexOf(l) >= 0) rare++; cnt[l] = (cnt[l] || 0) + 1; if (cnt[l] > 3) ok = false; }
      if (ok && vow >= 5 && vow <= 8 && rare <= 1) return a.join('');
    }
    return 'slovanotekarimuz';
  }
  /* všechna slova na mřížce (vyžaduje načtený slovník) */
  function solve(g) {
    var found = {}, used = [], i;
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
    for (i = 0; i < CELLS; i++) dfs(i, '');
    return Object.keys(found);
  }
  function quality(list) { var l5 = 0, tot = 0; list.forEach(function (w) { tot += pts(w.length); if (w.length >= 5) l5++; }); return { n: list.length, l5: l5, pts: tot }; }
  function goodGrid(budgetMs) {
    var t0 = Date.now(), best = null, bestScore = -1, tries = 0;
    while (true) {
      var g = quickGrid(), q = quality(solve(g)), sc = Math.min(q.n, 60) + 3 * Math.min(q.l5, 10);
      tries++;
      if (sc > bestScore) { bestScore = sc; best = g; }
      if (q.n >= 40 && q.l5 >= 8) return { g: g, q: q, tries: tries };
      if (Date.now() - t0 > budgetMs) break;
    }
    return { g: best, q: null, tries: tries };
  }

  function anyRes(s) { return !!(s.res && (s.res.teri || s.res.miki)); }
  function scoreOf(words) { var t = 0; words.forEach(function (w) { t += pts(w.length); }); return t; }

  /* ---------- modul ---------- */
  var mod = {
    id: 'slova', name: 'Slova', icon: '🔤',
    blurb: 'Najdi v mřížce co nejvíc českých slov za 90 vteřin.',
    rules: 'Každý hraje jedno kolo (90 s) na stejné mřížce 4×4, kdy chce.\nTáhni prstem po sousedních písmenech (i šikmo, každé jen jednou), slovo má aspoň 3 písmena. Pusť prst a slovo se odešle.\nBody: 3 písmena = 1, 4 = 2, 5 = 4, 6 = 7, 7 = 11, 8+ = 16. Kdo uhraje víc, vyhrává.\nKolo nejde opakovat ani zastavit — čas běží, i když appku zavřeš.',
    create: function () { return { v: 1, g: quickGrid(), checked: false, res: {} }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view;
      var root = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;overflow:hidden;font-family:var(--sans);color:#2B1E22' });
      stage.appendChild(root);
      var LSKEY = 'tuk:slova:' + view.id + ':' + view.me;
      var round = null;            // { start, sec, g, words:[] }  – aktivní kolo na tomto zařízení
      var shownKey = null, ref = null, raf = 0, destroyed = false, committing = false, starting = false, ended = false, dictErr = false;
      var swipe = null, fbTimer = 0, fbTok = 0, score = 0;

      /* --- úložiště kola --- */
      function readLS() { try { var r = JSON.parse(localStorage.getItem(LSKEY) || 'null'); return r && r.start && r.g ? r : null; } catch (e) { return null; } }
      function writeLS() { try { localStorage.setItem(LSKEY, JSON.stringify(round)); } catch (e) {} }
      function myRes(vw) { var s = (vw || v).state; return s.res && s.res[(vw || v).me] ? s.res[(vw || v).me] : null; }

      /* --- slovník --- */
      loadDict().then(function () { if (!destroyed) sync(); }, function () { dictErr = true; if (!destroyed) sync(); });
      function retryDict() { dictErr = false; sync(); loadDict().then(function () { if (!destroyed) sync(); }, function () { dictErr = true; if (!destroyed) sync(); }); }

      /* --- obnovení rozehraného kola --- */
      var saved = readLS();
      if (saved && !myRes() && !v.done) round = saved;

      /* ---------- pomocné UI ---------- */
      function card(kids, style) { return el('div', { style: 'background:#fff;border:1px solid #EFE2DC;border-radius:20px;box-shadow:0 10px 26px -18px rgba(43,30,34,.45);' + (style || '') }, kids); }
      function btn(text, onclick, extra) { return el('button', { style: 'all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:52px;padding:0 26px;border-radius:16px;background:#BE4668;color:#fff;font:600 16px/1 Inter,system-ui,sans-serif;text-align:center;-webkit-tap-highlight-color:transparent;' + (extra || ''), text: text, onclick: onclick }); }
      function setBtnState(b, text, disabled) { b.textContent = text; if (disabled) { b.setAttribute('disabled', ''); b.style.opacity = '.55'; b.style.pointerEvents = 'none'; } else { b.removeAttribute('disabled'); b.style.opacity = '1'; b.style.pointerEvents = 'auto'; } }
      function wordRow(w, dim, found) {
        return el('div', { style: 'display:flex;justify-content:space-between;gap:8px;padding:5px 2px;font-size:15px;line-height:1.2;border-bottom:1px solid #F4EAE4;' + (dim ? 'opacity:.38;' : '') }, [
          el('span', { style: 'font-weight:500;overflow:hidden;text-overflow:ellipsis', text: w }),
          el('span', { style: 'color:#6E595F;font-weight:600;font-variant-numeric:tabular-nums', text: '+' + pts(w.length) })
        ]);
      }
      function scroller(kids, bottom) { return el('div', { style: 'flex:1 1 0;min-height:0;width:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;touch-action:pan-y;padding:10px 14px ' + (bottom || 18) + 'px;box-sizing:border-box;display:flex;flex-direction:column;gap:12px;align-items:center' }, [el('div', { style: 'width:100%;max-width:560px;display:flex;flex-direction:column;gap:12px' }, kids)]); }

      /* ---------- úvod: rozmazaná mřížka + Začít kolo ---------- */
      function buildIntro() {
        var other = v.other, otherDone = v.state.res && v.state.res[other];
        var ghost = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;filter:blur(2.5px);opacity:.75;pointer-events:none' });
        var gb = el('div', { style: 'width:min(100cqw - 40px, 100cqh - 40px, 420px);aspect-ratio:1;display:grid;grid-template-columns:repeat(4,1fr);gap:2.6%;padding:2.6%;box-sizing:border-box;background:#EAD9CF;border-radius:26px' });
        for (var i = 0; i < CELLS; i++) gb.appendChild(el('div', { style: 'border-radius:18%;background:#FFF9EE;box-shadow:0 3px 0 #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 28px/1 Fraunces,Georgia,serif;color:#D9C6BC', text: '?' }));
        ghost.appendChild(gb);
        var go = btn('Načítám slovník…', onStart, 'width:100%;margin-top:6px');
        go.setAttribute('data-slova', 'start'); setBtnState(go, 'Načítám slovník…', true);
        var retry = el('button', { style: 'all:unset;cursor:pointer;color:#8F2F4C;font:600 14px Inter,sans-serif;text-align:center;padding:8px;display:none', text: 'Slovník se nenačetl — zkusit znovu', onclick: retryDict });
        var info = card([
          el('div', { style: 'font:600 24px/1.15 Fraunces,Georgia,serif;text-align:center', text: 'Slova' }),
          el('div', { style: 'font-size:14px;line-height:1.45;color:#6E595F;text-align:center;margin-top:8px', text: 'Máš ' + (window.__slovaTest && window.__slovaTest.roundSec ? window.__slovaTest.roundSec : 90) + ' vteřin. Táhni prstem po sousedních písmenech a skládej česká slova od 3 písmen. Kolo jde odehrát jen jednou.' }),
          otherDone ? el('div', { style: 'font-size:13px;line-height:1.4;color:' + ui.color(other) + ';text-align:center;margin-top:8px;font-weight:600', text: ui.names[other] + ' už ' + (other === 'teri' ? 'hrála' : 'hrál') + '. Kolik uhrál' + (other === 'teri' ? 'a' : '') + ', uvidíš po svém kole.' }) : null,
          el('div', { style: 'margin-top:14px;display:flex;flex-direction:column;gap:4px' }, [go, retry])
        ], 'position:relative;padding:20px 20px 16px;width:min(100cqw - 48px, 360px);box-sizing:border-box');
        var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center' }, [info]);
        var box = el('div', { style: 'position:absolute;inset:0' }, [ghost, wrap]);
        return { node: box, go: go, retry: retry };
      }
      function refreshIntro() {
        if (!ref || !ref.go) return;
        if (starting) return;
        if (dictErr) { setBtnState(ref.go, 'Načítám slovník…', true); ref.retry.style.display = 'block'; }
        else if (!DICT) { setBtnState(ref.go, 'Načítám slovník…', true); ref.retry.style.display = 'none'; }
        else { setBtnState(ref.go, 'Začít kolo', false); ref.retry.style.display = 'none'; }
      }
      function onStart() {
        if (starting || !DICT || round || myRes()) return;
        starting = true; setBtnState(ref.go, 'Připravuju mřížku…', true);
        api.haptic(12);
        var go = function () {
          if (destroyed) return;
          if (myRes() || v.done) { starting = false; sync(); return; }
          var sec = Math.max(1, Math.min(600, Number(window.__slovaTest && window.__slovaTest.roundSec) || 90));
          round = { start: Date.now(), sec: sec, g: v.state.g, words: [] };
          writeLS(); starting = false; ended = false; sync();
        };
        var s = v.state;
        if (s.checked || anyRes(s)) { go(); return; }
        /* první hráč: vylepši mřížku (slovník už je načtený) a teprve potom spusť čas */
        setTimeout(function () {
          var cand = goodGrid(450).g;
          api.commit(function (d) {
            if (d.checked || anyRes(d)) return null;
            d.g = cand; d.checked = true;
            return { turn: 'both', push: '-' };
          }).then(go, go);
        }, 30);
      }

      /* ---------- kolo ---------- */
      function buildPlay() {
        var g = round.g, tiles = [], found = {};
        round.words.forEach(function (w) { found[w] = 1; });
        var scoreEl = el('div', { style: 'font:600 26px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;transform-origin:left center', text: String(scoreOf(round.words)) });
        var scoreLab = el('div', { style: 'font:600 10px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9B868B;margin-bottom:3px', text: 'Body' });
        var timeEl = el('div', { style: 'font:600 26px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:center;transition:color .3s', text: '1:30' });
        var cntEl = el('div', { style: 'font:600 26px/1 Fraunces,Georgia,serif;font-variant-numeric:tabular-nums;text-align:right', text: String(round.words.length) });
        var cntLab = el('div', { style: 'font:600 10px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9B868B;margin-bottom:3px;text-align:right', text: 'Slov' });
        var bar = el('div', { style: 'height:100%;background:#BE4668;border-radius:5px;transform-origin:left center;transform:scaleX(1)' });
        var hud = el('div', { style: 'width:var(--S);display:flex;flex-direction:column;gap:7px;flex-shrink:0' }, [
          el('div', { style: 'display:grid;grid-template-columns:1fr auto 1fr;align-items:end' }, [el('div', null, [scoreLab, scoreEl]), timeEl, el('div', null, [cntLab, cntEl])]),
          el('div', { style: 'height:8px;border-radius:5px;background:#EFE2DC;overflow:hidden' }, [bar])
        ]);
        var wordEl = el('div', { 'data-slova': 'word', style: 'height:44px;display:flex;align-items:center;justify-content:center;gap:10px;font:600 30px/1 Fraunces,Georgia,serif;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap;flex-shrink:0;width:var(--S);overflow:hidden' });
        var board = el('div', { 'data-slova': 'board', style: 'position:relative;width:var(--S);height:var(--S);background:#EAD9CF;border-radius:26px;padding:2.6%;box-sizing:border-box;display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:repeat(4,1fr);gap:2.6%;touch-action:none;-webkit-user-select:none;user-select:none;flex-shrink:0;box-shadow:0 18px 36px -22px rgba(43,30,34,.6)' });
        for (var i = 0; i < CELLS; i++) {
          var t = el('div', { 'data-t': i, style: 'border-radius:18%;background:#FFF9EE;box-shadow:0 3px 0 #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 min(11cqw, 5.2cqh, 50px)/1 Fraunces,Georgia,serif;color:#2B1E22;text-transform:uppercase;pointer-events:none;will-change:transform' });
          t.textContent = g.charAt(i);
          tiles.push(t); board.appendChild(t);
        }
        var svgNS = 'http://www.w3.org/2000/svg';
        var svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('style', 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;overflow:visible');
        var line = document.createElementNS(svgNS, 'polyline');
        line.setAttribute('fill', 'none'); line.setAttribute('stroke-linecap', 'round'); line.setAttribute('stroke-linejoin', 'round'); line.setAttribute('stroke', 'rgba(190,70,104,.5)');
        svg.appendChild(line); board.appendChild(svg);
        var holder = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:6px 12px 8px;box-sizing:border-box;--S:min(100cqw - 24px, 100cqh - 128px, 480px)' }, [hud, wordEl, board]);
        var P = { node: holder, tiles: tiles, board: board, svg: svg, line: line, wordEl: wordEl, scoreEl: scoreEl, cntEl: cntEl, timeEl: timeEl, bar: bar, scoreBox: scoreEl, found: found, geo: null };
        bindSwipe(P);
        return P;
      }
      function setWord(P, txt, color, tag) {
        P.wordEl.textContent = '';
        if (!txt) return;
        P.wordEl.appendChild(el('span', { style: 'color:' + (color || '#2B1E22'), text: txt }));
        if (tag) P.wordEl.appendChild(el('span', { style: 'font:600 15px Inter,sans-serif;letter-spacing:0;text-transform:none;color:' + color, text: tag }));
      }
      function geometry(P) {
        var br = P.board.getBoundingClientRect(), c = [];
        for (var i = 0; i < CELLS; i++) { var r = P.tiles[i].getBoundingClientRect(); c.push({ x: r.left + r.width / 2 - br.left, y: r.top + r.height / 2 - br.top, w: r.width }); }
        var pitch = Math.abs(c[1].x - c[0].x);
        return { br: br, c: c, pitch: pitch, tile: c[0].w };
      }
      function hitTile(G, x, y, rad) { var best = -1, bd = rad * rad; for (var i = 0; i < CELLS; i++) { var dx = G.c[i].x - x, dy = G.c[i].y - y, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = i; } } return best; }
      function drawPath(P, G, path, color, target) {
        var pts = path.map(function (i) { return G.c[i].x.toFixed(1) + ',' + G.c[i].y.toFixed(1); }).join(' ');
        var ln = target || P.line;
        ln.setAttribute('points', pts); ln.setAttribute('stroke-width', (G.tile * 0.30).toFixed(1));
        if (color) ln.setAttribute('stroke', color);
      }
      function paintTiles(P, path) {
        for (var i = 0; i < CELLS; i++) {
          var on = path.indexOf(i) >= 0, t = P.tiles[i];
          t.style.background = on ? '#F7D5DF' : '#FFF9EE';
          t.style.transform = on ? 'scale(.93)' : 'none';
          t.style.transition = 'transform .08s, background-color .08s';
        }
      }
      function bindSwipe(P) {
        var board = P.board, path = [], last = null, G = null, pid = null;
        function R() { return G.pitch * 0.36; }
        function step(x, y) {
          var i = hitTile(G, x, y, R()); if (i < 0) return;
          var l = path[path.length - 1]; if (i === l) return;
          if (path.length >= 2 && i === path[path.length - 2]) { path.pop(); upd(); return; }
          if (path.indexOf(i) >= 0 || !adjacent(l, i)) return;
          path.push(i); api.haptic(3); upd();
        }
        function upd() { drawPath(P, G, path, 'rgba(190,70,104,.5)'); paintTiles(P, path); setWord(P, path.map(function (i) { return round.g.charAt(i); }).join('')); }
        function feed(x, y) {
          if (last) {
            var dx = x - last.x, dy = y - last.y, d = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(d / (R() * 0.5)));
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
        if (w.length < MINLEN) { setWord(P, w, '#9B868B', 'moc krátké'); clearLater(); return; }
        if (P.found[w]) { setWord(P, w, '#B8860B', 'už máš'); flash(P, G, idxs, 'rgba(232,178,58,.65)', '#FBE7A6', false); api.haptic(8); clearLater(); return; }
        if (!DICT || !isWord(w)) { setWord(P, w, '#C0392B', 'není ve slovníku'); flash(P, G, idxs, 'rgba(192,57,43,.5)', '#F6C9C3', true); api.haptic(25); clearLater(); return; }
        /* nové platné slovo */
        P.found[w] = 1; round.words.push(w); writeLS();
        var p = pts(w.length);
        setWord(P, w, '#4E8F6B', '+' + p);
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
          }
          if (low) { var sec = Math.ceil(rem / 1000); if (sec !== ref.lastSec) { ref.lastSec = sec; ref.timeEl.animate([{ transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 300, easing: 'ease-out' }); } }
        }
        raf = requestAnimationFrame(tick);
      }
      function finishRound(resumed) {
        if (ended || !round) return;
        ended = true;
        if (ref && ref.cancelSwipe) ref.cancelSwipe();
        round.done = true; writeLS();
        if (!resumed && ref && ref.node) {
          var ov = el('div', { style: 'position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:rgba(251,245,240,.72);font:600 46px/1 Fraunces,Georgia,serif;color:#BE4668', text: 'Čas!' });
          stage.appendChild(ov);
          ov.animate([{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
          setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); doCommit(); }, 900);
        } else doCommit();
      }
      function doCommit() {
        if (committing || destroyed || !round) return;
        if (myRes()) { sync(); return; }
        committing = true;
        var words = round.words.slice(), g = round.g;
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
          el('div', { style: 'font:600 12px/1 Inter,sans-serif;letter-spacing:.08em;text-transform:uppercase;color:#9B868B;text-align:center', text: 'Tvoje kolo' }),
          el('div', { 'data-slova': 'myscore', style: 'font:600 56px/1.05 Fraunces,Georgia,serif;text-align:center;margin-top:6px;color:' + ui.color(me), text: String(r.score) }),
          el('div', { style: 'text-align:center;font-size:14px;color:#6E595F;margin-top:2px', text: bodu(r.score) + ' · ' + r.words.length + ' ' + slov(r.words.length) }),
          el('div', { style: 'text-align:center;font-size:14px;line-height:1.4;margin-top:12px;font-weight:600;color:' + ui.color(o), text: 'Teď hraje ' + ui.names[o] + '. Výsledky uvidíte oba, až dohraje.' })
        ], 'padding:20px 18px 18px');
        var rows = list.length ? card(list.map(function (w) { return wordRow(w); }), 'padding:8px 16px') : null;
        return { node: el('div', { style: 'position:absolute;inset:0;display:flex' }, [scroller([head, rows ? el('div', { style: 'font:600 12px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9B868B;margin:4px 4px 0', text: 'Tvoje slova' }) : null, rows])]) };
      }
      function buildDone() {
        var s = v.state, T = s.res.teri || { score: 0, words: [] }, M = s.res.miki || { score: 0, words: [] };
        var tset = {}, mset = {}; T.words.forEach(function (w) { tset[w] = 1; }); M.words.forEach(function (w) { mset[w] = 1; });
        function col(who, R, otherSet) {
          var win = v.winner === who;
          var list = R.words.slice().sort(function (a, b) { return pts(b.length) - pts(a.length) || (a < b ? -1 : 1); });
          return el('div', { 'data-slova': 'col-' + who, style: 'flex:1 1 0;min-width:0;background:#fff;border:1px solid ' + (win ? ui.color(who) : '#EFE2DC') + ';border-radius:18px;padding:12px 12px 8px;box-sizing:border-box' + (win ? ';box-shadow:0 0 0 1px ' + ui.color(who) + ' inset' : '') }, [
            el('div', { style: 'text-align:center;font:600 13px/1 Inter,sans-serif;color:' + ui.color(who), text: ui.names[who] + (win ? ' 🏆' : '') }),
            el('div', { style: 'text-align:center;font:600 40px/1.1 Fraunces,Georgia,serif;margin:6px 0 2px', text: String(R.score) }),
            el('div', { style: 'text-align:center;font-size:12px;color:#6E595F;margin-bottom:8px', text: R.words.length + ' ' + slov(R.words.length) }),
            el('div', null, list.length ? list.map(function (w) { return wordRow(w, !!otherSet[w]); }) : [el('div', { style: 'text-align:center;color:#9B868B;font-size:13px;padding:8px 0', text: 'nic' })])
          ]);
        }
        var common = 0; T.words.forEach(function (w) { if (mset[w]) common++; });
        var kids = [
          el('div', { style: 'display:flex;gap:10px;align-items:flex-start' }, [col('teri', T, mset), col('miki', M, tset)]),
          common ? el('div', { style: 'text-align:center;font-size:12px;color:#9B868B', text: 'Zeslabená slova našli oba (' + common + ').' }) : null
        ];
        /* Co šlo najít */
        var best = el('div', { 'data-slova': 'best', style: 'display:flex;flex-wrap:wrap;gap:8px;justify-content:center' });
        var bestBox = card([
          el('div', { style: 'font:600 12px/1 Inter,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#9B868B;text-align:center;margin-bottom:10px', text: 'Co šlo najít' }),
          best
        ], 'padding:14px 12px');
        if (DICT) {
          var all = solve(s.g).sort(function (a, b) { return pts(b.length) - pts(a.length) || b.length - a.length || (a < b ? -1 : 1); });
          all.slice(0, 8).forEach(function (w) {
            var t = !!tset[w], m = !!mset[w], tag = t && m ? '✓✓' : (t ? '✓ ' + ui.names.teri : (m ? '✓ ' + ui.names.miki : ''));
            best.appendChild(el('div', { style: 'display:flex;align-items:center;gap:7px;padding:7px 11px;border-radius:14px;background:' + (t || m ? '#F3EAE4' : '#FFF4D6') + ';border:1px solid ' + (t || m ? '#EFE2DC' : '#F1D88E') + ';font-size:15px;font-weight:600' }, [
              el('span', { text: w }), el('span', { style: 'font-size:12px;color:#6E595F', text: '+' + pts(w.length) }),
              tag ? el('span', { style: 'font-size:11px;color:' + (t && m ? '#4E8F6B' : (t ? ui.color('teri') : ui.color('miki'))), text: tag }) : null
            ]));
          });
          bestBox.appendChild(el('div', { style: 'text-align:center;font-size:12px;color:#9B868B;margin-top:10px', text: 'Na mřížce bylo celkem ' + all.length + ' ' + slov(all.length) + '. Zlatě: nikdo nenašel.' }));
        } else {
          best.appendChild(el('div', { style: 'font-size:13px;color:#9B868B', text: dictErr ? 'Slovník se nenačetl.' : 'Načítám slovník…' }));
        }
        /* mřížka */
        var mini = el('div', { style: 'display:grid;grid-template-columns:repeat(4,1fr);gap:5px;width:152px;margin:0 auto 12px' });
        for (var i = 0; i < CELLS; i++) mini.appendChild(el('div', { style: 'aspect-ratio:1;border-radius:9px;background:#FFF9EE;border:1px solid #E4D2C7;display:flex;align-items:center;justify-content:center;font:600 16px/1 Fraunces,Georgia,serif;text-transform:uppercase', text: s.g.charAt(i) }));
        bestBox.insertBefore(mini, bestBox.children[1]);
        kids.push(bestBox);
        return { node: el('div', { style: 'position:absolute;inset:0;display:flex' }, [scroller(kids, 210)]) };
      }

      /* ---------- řízení režimů ---------- */
      function want() {
        if (v.done) return 'done';
        if (myRes()) return 'wait';
        if (round) return round.done ? 'sending' : 'play';
        return 'intro';
      }
      function keyFor(m) {
        var s = v.state;
        if (m === 'done') return 'done|' + JSON.stringify(s.res) + '|' + s.g + '|' + (DICT ? 1 : 0) + (dictErr ? 'e' : '');
        if (m === 'wait') return 'wait|' + JSON.stringify(myRes());
        if (m === 'sending') return 'sending|' + (committing ? 1 : 0);
        if (m === 'play') return 'play|' + round.start;
        return 'intro|' + !!(s.res && s.res[v.other]);
      }
      function sync() {
        if (destroyed) return;
        var m = want();
        /* kolo, které už vypršelo (po reloadu / po návratu do appky) */
        if (m === 'play' && Date.now() >= round.start + round.sec * 1000) { finishRound(true); m = want(); }
        var k = keyFor(m);
        if (k !== shownKey) {
          shownKey = k;
          if (ref && ref.cancelSwipe) ref.cancelSwipe();
          cancelAnimationFrame(raf); raf = 0;
          root.textContent = '';
          ref = m === 'intro' ? buildIntro() : m === 'play' ? buildPlay() : m === 'sending' ? buildSending() : m === 'wait' ? buildWait() : buildDone();
          if (m === 'intro') { starting = false; }
          root.appendChild(ref.node);
          if (m === 'play') { ref.low = null; raf = requestAnimationFrame(tick); }
          if (m === 'done' || m === 'wait') root.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 220 });
        }
        if (m === 'intro') refreshIntro();
        if (m === 'play' && !raf && !ended) raf = requestAnimationFrame(tick);
        /* odeslání, které přežilo reload / selhalo */
        if (m === 'sending' && !committing && round && round.done && !myRes() && !ref.manual) { /* čeká se na ruční „odeslat znovu“ jen po selhání */ }
      }
      function onVis() { if (!destroyed && document.visibilityState === 'visible') sync(); }
      document.addEventListener('visibilitychange', onVis);

      /* reload po vypršení: odešli hned */
      if (round && !myRes() && Date.now() >= round.start + round.sec * 1000) { sync(); }
      else sync();
      if (round && round.done && !myRes() && !committing) doCommit();

      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () { destroyed = true; cancelAnimationFrame(raf); clearTimeout(fbTimer); document.removeEventListener('visibilitychange', onVis); }
      };
    },
    _t: null
  };
  mod._t = { solve: solve, quickGrid: quickGrid, goodGrid: goodGrid, quality: quality, pts: pts, setDict: function (a) { DICT = a; }, isWord: isWord };
  TukGames.register(mod);
})();
