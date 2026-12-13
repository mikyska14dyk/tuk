/* Piškvorky (gomoku 15×15) — hra pro TukGames (viz hry/SPEC.md)
   state: { size:15, c:'<225 znaků: . prázdno, x křížek, o kolečko>', x:'teri'|'miki' (kdo hraje ✕ a začíná), last:[x,y]|null, n:<počet tahů> } */
(function () {
  var N = 15, NS = 'http://www.w3.org/2000/svg';
  var DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  function oth(r) { return r === 'miki' ? 'teri' : 'miki'; }
  function at(c, x, y) { return (x < 0 || y < 0 || x >= N || y >= N) ? '' : c.charAt(y * N + x); }
  /* souvislá řada >= 5 stejných značek procházející políčkem (x,y); vrací pole políček nebo null */
  function runOf(c, x, y) {
    var ch = at(c, x, y); if (ch !== 'x' && ch !== 'o') return null;
    var best = null;
    for (var d = 0; d < 4; d++) {
      var dx = DIRS[d][0], dy = DIRS[d][1], cells = [[x, y]], k;
      for (k = 1; at(c, x + dx * k, y + dy * k) === ch; k++) cells.push([x + dx * k, y + dy * k]);
      for (k = 1; at(c, x - dx * k, y - dy * k) === ch; k++) cells.unshift([x - dx * k, y - dy * k]);
      if (cells.length >= 5 && (!best || cells.length > best.length)) best = cells;
    }
    return best;
  }
  function svg(tag, attrs) {
    var e = document.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) e.setAttribute(k, attrs[k]);
    return e;
  }
  function markEl(ch, cx, cy, color, w) {
    var g = svg('g', { 'data-mark': ch });
    if (ch === 'x') {
      var a = 0.27;
      g.appendChild(svg('path', { d: 'M' + (cx - a) + ' ' + (cy - a) + 'L' + (cx + a) + ' ' + (cy + a) + 'M' + (cx + a) + ' ' + (cy - a) + 'L' + (cx - a) + ' ' + (cy + a), stroke: color, 'stroke-width': w || 0.14, 'stroke-linecap': 'round', fill: 'none' }));
    } else {
      g.appendChild(svg('circle', { cx: cx, cy: cy, r: 0.29, stroke: color, 'stroke-width': w || 0.13, fill: 'none' }));
    }
    return g;
  }

  TukGames.register({
    id: 'piskvorky', name: 'Piškvorky', icon: '⭕',
    blurb: 'Pět v řadě dřív než ten druhý.',
    rules: 'Střídáte se v pokládání značek na síť 15×15. Kdo začíná, hraje křížky, druhý kolečka.\nNejdřív ťukni na políčko (ukáže se průhledná značka a zvýrazněný řádek a sloupec; můžeš ji posunout dalším ťuknutím nebo tažením), pak tah potvrď tlačítkem.\nVyhrává, kdo první spojí pět a víc svých značek v řadě — vodorovně, svisle nebo šikmo. Zaplněná síť je remíza.',
    create: function (ctx0) {
      return { size: N, c: new Array(N * N + 1).join('.'), x: ctx0.first, last: null, n: 0 };
    },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, sel = null, shownN = -1, firstPaint = true, busy = false, selN = -1;
      var marks = {}; // index -> element

      var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:6px 8px;box-sizing:border-box' });
      var boardSize = 'min(100cqw - 16px, 100cqh - 76px, 700px)';
      var board = el('div', { style: 'position:relative;flex:none;width:' + boardSize + ';height:' + boardSize + ';border-radius:12px;background:linear-gradient(135deg,#F9F0DE,#F3E6CC);box-shadow:0 14px 30px -18px rgba(43,30,34,.55),0 0 0 1px #E4D3B3 inset;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent' });
      var s = svg('svg', { viewBox: '0 0 ' + N + ' ' + N, width: '100%', height: '100%', style: 'display:block;touch-action:none' });
      var gGrid = svg('g'), gCross = svg('g'), gLast = svg('g'), gWin = svg('g'), gMarks = svg('g'), gPrev = svg('g');
      // mřížka
      var gl = { stroke: '#BBA67F', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', 'shape-rendering': 'crispEdges' };
      for (var i = 0; i < N; i++) {
        var a = Object.assign({}, gl);
        gGrid.appendChild(svg('line', Object.assign({ x1: 0.5, y1: i + 0.5, x2: N - 0.5, y2: i + 0.5 }, a)));
        gGrid.appendChild(svg('line', Object.assign({ x1: i + 0.5, y1: 0.5, x2: i + 0.5, y2: N - 0.5 }, a)));
      }
      [3, 7, 11].forEach(function (px) { [3, 7, 11].forEach(function (py) { gGrid.appendChild(svg('circle', { cx: px + 0.5, cy: py + 0.5, r: 0.09, fill: '#A89268' })); }); });
      [gGrid, gCross, gLast, gWin, gMarks, gPrev].forEach(function (g) { s.appendChild(g); });
      board.appendChild(s);

      var btn = el('button', { type: 'button', style: 'all:unset;box-sizing:border-box;flex:none;height:48px;width:min(100cqw - 16px, 360px);border-radius:16px;display:flex;align-items:center;justify-content:center;font:600 15px Inter,system-ui,sans-serif;text-align:center;cursor:pointer;transition:background .15s,color .15s,transform .1s;-webkit-tap-highlight-color:transparent', 'data-confirm': '1' });
      btn.addEventListener('click', confirm);
      wrap.appendChild(board); wrap.appendChild(btn); stage.appendChild(wrap);

      function canPlay() { return v.myTurn && !v.done && !busy; }
      function myCh() { return v.me === v.state.x ? 'x' : 'o'; }
      function ownerOf(ch) { return ch === 'x' ? v.state.x : oth(v.state.x); }

      function cellFromEvent(e) {
        var r = board.getBoundingClientRect();
        var x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
        if (x < 0 || y < 0 || x >= N || y >= N) return null;
        return [x, y];
      }
      var down = false;
      function aim(e) {
        var p = cellFromEvent(e); if (!p) return;
        if (v.state.c.charAt(p[1] * N + p[0]) !== '.') return;
        if (!sel || sel[0] !== p[0] || sel[1] !== p[1]) { sel = p; selN = v.state.n; api.haptic(6); paintPreview(); paintBtn(); }
      }
      board.addEventListener('pointerdown', function (e) {
        if (!canPlay()) { if (!v.done && !v.myTurn) api.toast('Teď hraje ' + v.names[v.other] + '.'); return; }
        down = true; try { board.setPointerCapture(e.pointerId); } catch (x) {}
        aim(e);
      });
      board.addEventListener('pointermove', function (e) { if (down && canPlay()) aim(e); });
      function up() { down = false; }
      board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);

      function confirm() {
        if (!canPlay() || !sel) return;
        var px = sel[0], py = sel[1], expN = v.state.n, idx = py * N + px;
        if (v.state.c.charAt(idx) !== '.') return;
        busy = true; api.haptic(14);
        var p = api.commit(function (d, vw) {
          if (!vw.myTurn || d.n !== expN || d.n >= N * N) return null;
          if ((d.n % 2 === 0 ? d.x : oth(d.x)) !== vw.me) return null;
          if (d.c.charAt(idx) !== '.') return null;
          var ch = vw.me === d.x ? 'x' : 'o';
          d.c = d.c.slice(0, idx) + ch + d.c.slice(idx + 1);
          d.last = [px, py]; d.n++;
          var fem = vw.me === 'teri', word = ch === 'x' ? 'křížek' : 'kolečko';
          if (runOf(d.c, px, py)) return { turn: vw.other, winner: vw.me, push: vw.names[vw.me] + ' spojil' + (fem ? 'a' : '') + ' pět v řadě!' };
          if (d.n >= N * N) return { turn: vw.other, winner: 'draw', push: 'Remíza, síť je plná.' };
          return { turn: vw.other, push: vw.names[vw.me] + ' položil' + (fem ? 'a' : '') + ' ' + word };
        });
        sel = null; paintPreview(); paintBtn();
        var rel = function () { busy = false; paintBtn(); };
        if (p && p.then) p.then(rel, rel); else rel();
      }

      function paintBtn() {
        var on = canPlay() && !!sel, label, bg, fg, shadow;
        if (v.done) { btn.style.display = 'none'; return; }
        btn.style.display = 'flex';
        if (!v.myTurn) { label = 'Hraje ' + v.names[v.other] + '…'; }
        else if (busy) label = 'Odesílám…';
        else if (!sel) label = 'Ťukni na políčko';
        else label = 'Potvrdit tah';
        btn.textContent = label;
        btn.style.background = on ? ui.color(v.me) : '#EFE2DC';
        btn.style.color = on ? '#fff' : '#6E595F';
        btn.style.boxShadow = on ? '0 10px 20px -12px ' + ui.color(v.me) : 'none';
        btn.style.cursor = on ? 'pointer' : 'default';
        btn.setAttribute('aria-disabled', on ? 'false' : 'true');
      }

      function paintPreview() {
        gCross.textContent = ''; gPrev.textContent = '';
        if (!sel || !canPlay()) return;
        var col = ui.color(v.me), x = sel[0], y = sel[1];
        gCross.appendChild(svg('rect', { x: 0, y: y, width: N, height: 1, fill: col, opacity: 0.13 }));
        gCross.appendChild(svg('rect', { x: x, y: 0, width: 1, height: N, fill: col, opacity: 0.13 }));
        gCross.appendChild(svg('rect', { x: x + 0.04, y: y + 0.04, width: 0.92, height: 0.92, rx: 0.14, fill: col, opacity: 0.22, stroke: col, 'stroke-width': 0.05 }));
        var m = markEl(myCh(), x + 0.5, y + 0.5, col, null);
        m.setAttribute('opacity', '0.6');
        m.style.transformBox = 'fill-box'; m.style.transformOrigin = '50% 50%';
        gPrev.appendChild(m);
        try { m.animate([{ transform: 'scale(.6)', opacity: 0.2 }, { transform: 'scale(1)', opacity: 0.6 }], { duration: 140, easing: 'ease-out' }); } catch (e) {}
      }

      function pop(g) {
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 50%';
        try { g.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.25)', opacity: 1, offset: 0.55 }, { transform: 'scale(1)', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.3,.7,.4,1)' }); } catch (e) {}
      }

      function paint() {
        var st = v.state, c = st.c, i, ch;
        var win = null;
        if (v.done && v.winner !== 'draw' && st.last) win = runOf(c, st.last[0], st.last[1]);
        var inWin = {};
        if (win) win.forEach(function (p) { inWin[p[1] * N + p[0]] = 1; });
        var newest = st.last ? st.last[1] * N + st.last[0] : -1;
        var animate = st.n !== shownN && newest >= 0 && (shownN >= 0 || (c.charAt(newest) && ownerOf(c.charAt(newest)) !== v.me));
        for (i = 0; i < N * N; i++) {
          ch = c.charAt(i);
          var ex = marks[i];
          if (ch === '.' || (ex && ex.ch !== ch)) { if (ex) { gMarks.removeChild(ex.g); delete marks[i]; ex = null; } }
          if (ch !== '.' && !ex) {
            var g = markEl(ch, (i % N) + 0.5, Math.floor(i / N) + 0.5, ui.color(ownerOf(ch)), null);
            gMarks.appendChild(g); marks[i] = ex = { g: g, ch: ch };
            if (animate && i === newest) pop(g);
          }
          if (ex) ex.g.setAttribute('opacity', win && !inWin[i] ? '0.4' : '1');
        }
        // poslední tah
        gLast.textContent = ''; gWin.textContent = '';
        if (st.last && !win) {
          var lx = st.last[0], ly = st.last[1], lc = ui.color(ownerOf(c.charAt(newest)));
          gLast.appendChild(svg('rect', { x: lx + 0.06, y: ly + 0.06, width: 0.88, height: 0.88, rx: 0.16, fill: lc, opacity: 0.2 }));
          if (animate) { var lr = gLast.lastChild; try { lr.animate([{ opacity: 0.6 }, { opacity: 0.2 }], { duration: 900 }); } catch (e) {} }
        }
        if (win) {
          win.forEach(function (p) { gWin.appendChild(svg('rect', { x: p[0] + 0.05, y: p[1] + 0.05, width: 0.9, height: 0.9, rx: 0.16, fill: '#E8B23A', opacity: 0.5 })); });
          var f = win[0], l = win[win.length - 1];
          var ln = svg('line', { x1: f[0] + 0.5, y1: f[1] + 0.5, x2: l[0] + 0.5, y2: l[1] + 0.5, stroke: '#E8B23A', 'stroke-width': 0.2, 'stroke-linecap': 'round', opacity: 0.85 });
          gWin.appendChild(ln);
          if (shownN !== st.n) { try { ln.animate([{ opacity: 0 }, { opacity: 0.85 }], { duration: 500 }); } catch (e) {} }
        }
        shownN = st.n;
      }

      function sync() {
        // zahoď náhled, když se změnil stav (soupeř táhl) nebo nejsem na tahu
        if (sel && (!canPlay() || selN !== v.state.n || v.state.c.charAt(sel[1] * N + sel[0]) !== '.')) { sel = null; paintPreview(); }
        paint(); paintBtn();
      }
      sync();
      return {
        update: function (nv) { var oldN = v.state.n; v = nv; if (v.state.n !== oldN) busy = busy && false; sync(); },
        destroy: function () { marks = {}; }
      };
    }
  });
})();
