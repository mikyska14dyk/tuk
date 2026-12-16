/* Čtyři v řadě — vzorová hra pro TukGames (viz hry/SPEC.md) */
(function () {
  var W = 7, H = 6;
  function winLine(b, who) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) {
      if (b[c][r] !== who) continue;
      for (var d = 0; d < 4; d++) {
        var cells = [[c, r]];
        for (var k = 1; k < 4; k++) { var cc = c + dirs[d][0] * k, rr = r + dirs[d][1] * k; if (cc < 0 || cc >= W || rr < 0 || rr >= H || b[cc][rr] !== who) break; cells.push([cc, rr]); }
        if (cells.length === 4) return cells;
      }
    }
    return null;
  }
  TukGames.register({
    id: 'c4', name: 'Čtyři v řadě', icon: '🔴',
    blurb: 'Házej žetony, spoj čtyři dřív než ten druhý.',
    rules: 'Střídáte se. Žeton spadne na dno sloupce.\nVyhrává, kdo první spojí čtyři své žetony v řadě — vodorovně, svisle nebo šikmo.',
    create: function () { var b = []; for (var c = 0; c < W; c++) b.push([]); return { b: b, last: null, n: 0 }; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, cells = [], shownN = -1, v = view, wonShown = false;
      /* naposledy ukázaný tah na tomto zařízení: po otevření hry se přehraje jen tah soupeře, který jsem ještě neviděl */
      var seenKey = 'tuk:c4:seen:' + view.id + ':' + view.me;
      function readSeen() { try { var n = parseInt(localStorage.getItem(seenKey), 10); return isNaN(n) ? -1 : n; } catch (e) { return -1; } }
      function writeSeen(n) { try { localStorage.setItem(seenKey, String(n)); } catch (e) {} }
      var seenN = readSeen(), seenT = 0;
      var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:10px 8px 14px;box-sizing:border-box' });
      var board = el('div', { style: 'position:relative;width:min(100cqw - 16px, (100cqh - 24px) * 7 / 6, 620px);aspect-ratio:7/6;background:#2B1E22;border-radius:22px;padding:2.2%;box-sizing:border-box;display:grid;grid-template-columns:repeat(7,1fr);gap:1.2%;box-shadow:0 18px 36px -20px rgba(43,30,34,.7)' });
      for (var c = 0; c < W; c++) {
        var col = el('button', { style: 'all:unset;cursor:pointer;display:grid;grid-template-rows:repeat(6,1fr);gap:4%;border-radius:999px;transition:background .15s', 'aria-label': 'Sloupec ' + (c + 1), 'data-col': c });
        col.addEventListener('click', drop.bind(null, c));
        var colCells = [];
        for (var r = H - 1; r >= 0; r--) { var hole = el('div', { style: 'border-radius:50%;background:#FBF5F0;position:relative;overflow:visible' }); col.appendChild(hole); colCells[r] = hole; }
        cells.push(colCells); board.appendChild(col);
      }
      wrap.appendChild(board); stage.appendChild(wrap);
      function drop(c) {
        if (!v.myTurn || v.done || v.state.b[c].length >= H) { if (!v.myTurn && !v.done) api.toast('Teď hraje ' + v.names[v.other] + '.'); return; }
        api.haptic(10);
        api.commit(function (s, vw) {
          if (s.b[c].length >= H) return null;
          s.b[c].push(vw.me); s.last = [c, s.b[c].length - 1]; s.n++;
          if (winLine(s.b, vw.me)) return { turn: vw.other, winner: vw.me, push: 'Čtyři v řadě!' };
          if (s.n >= W * H) return { turn: vw.other, winner: 'draw' };
          return { turn: vw.other, push: vw.names[vw.me] + ' hodil' + (vw.me === 'teri' ? 'a' : '') + ' žeton do ' + (c + 1) + '. sloupce' };
        });
      }
      function paint() {
        var s = v.state, win = null;
        if (v.done && v.winner !== 'draw') win = winLine(s.b, v.winner);
        for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) {
          var who = s.b[c][r] || null, hole = cells[c][r], disc = hole.firstChild;
          if (!who) { if (disc) hole.removeChild(disc); continue; }
          if (!disc) {
            disc = el('div', { style: 'position:absolute;inset:0;border-radius:50%;background:' + ui.color(who) + ';box-shadow:inset 0 -6% 0 rgba(0,0,0,.18), inset 0 6% 0 rgba(255,255,255,.25)' });
            hole.appendChild(disc);
            var fresh = shownN >= 0 || (seenN < s.n && who !== v.me && !v.done);
            if (fresh && s.last && s.last[0] === c && s.last[1] === r) {
              var rows = H - r;
              disc.animate([{ transform: 'translateY(' + (-rows * 112) + '%)' }, { transform: 'translateY(0)', offset: 0.8 }, { transform: 'translateY(-7%)', offset: 0.9 }, { transform: 'translateY(0)' }], { duration: 260 + rows * 55, easing: 'cubic-bezier(.4,0,.9,.6)' });
            }
          }
          var isWin = win && win.some(function (x) { return x[0] === c && x[1] === r; });
          var isLast = !win && s.last && s.last[0] === c && s.last[1] === r;
          disc.style.outline = isWin ? '4px solid #FFFFFF' : (isLast ? '3px solid rgba(255,255,255,.75)' : 'none');
          disc.style.outlineOffset = isWin ? '-7px' : '-6px';
          disc.style.opacity = win && !isWin ? '.45' : '1';
        }
        if (win && !wonShown) {
          wonShown = true;
          win.forEach(function (x, k) { var d = cells[x[0]][x[1]].firstChild; if (d) try { d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, delay: 380 + k * 90 }); } catch (e) {} });
        }
        shownN = s.n; var sn = s.n; clearTimeout(seenT); seenT = setTimeout(function () { writeSeen(sn); }, 1600);
      }
      paint();
      return { update: function (nv) { v = nv; paint(); }, destroy: function () { clearTimeout(seenT); } };
    }
  });
})();
