/* Piškvorky (gomoku 15×15) — hra pro TukGames (viz hry/SPEC.md)
   state: { size:15, c:'<225 znaků: . prázdno, x křížek, o kolečko>', x:'teri'|'miki' (kdo hraje ✕ a začíná), last:[x,y]|null, n:<počet tahů> }
   (formát beze změny oproti 1. kolu) */
(function () {
  var N = 15, NS = 'http://www.w3.org/2000/svg';
  var DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  var BOARD_BG = 'linear-gradient(135deg,#F9F0DE,#F3E6CC)';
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
  /* značka: ✕ nebo ○, vykreslená z jedné čáry; zabírá ~0.72 políčka, aby byla čitelná i na malém telefonu */
  function markEl(ch, cx, cy, color) {
    var g = svg('g', { 'data-mark': ch });
    if (ch === 'x') {
      var a = 0.31;
      g.appendChild(svg('path', { d: 'M' + (cx - a) + ' ' + (cy - a) + 'L' + (cx + a) + ' ' + (cy + a) + 'M' + (cx + a) + ' ' + (cy - a) + 'L' + (cx - a) + ' ' + (cy + a), stroke: color, 'stroke-width': 0.18, 'stroke-linecap': 'round', fill: 'none' }));
    } else {
      g.appendChild(svg('circle', { cx: cx, cy: cy, r: 0.32, stroke: color, 'stroke-width': 0.16, fill: 'rgba(249,240,222,.92)' }));
    }
    return g;
  }
  function glyph(ch, color, px) {
    var s = svg('svg', { viewBox: '0 0 1 1', width: px, height: px, 'aria-hidden': 'true' });
    s.style.display = 'block';
    s.appendChild(markEl(ch, 0.5, 0.5, color));
    return s;
  }
  function tahu(n) { return n === 1 ? 'tah' : (n >= 2 && n <= 4 ? 'tahy' : 'tahů'); }
  var uid = 0;

  TukGames.register({
    id: 'piskvorky', name: 'Piškvorky', icon: '⭕',
    blurb: 'Pět v řadě dřív než ten druhý.',
    rules: 'Střídáte se v pokládání značek na síť 15×15. Kdo začíná, hraje křížky, druhý kolečka.\nNejdřív ťukni na políčko (ukáže se průhledná značka a zvýrazněný řádek a sloupec; můžeš ji posunout dalším ťuknutím nebo tažením, nad prstem se ukáže lupa), pak tah potvrď tlačítkem.\nVyhrává, kdo první spojí pět a víc svých značek v řadě — vodorovně, svisle nebo šikmo. Zaplněná síť je remíza.',
    create: function (ctx0) {
      return { size: N, c: new Array(N * N + 1).join('.'), x: ctx0.first, last: null, n: 0 };
    },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, sel = null, shownN = -1, busy = false, selN = -1, lastKey = '', hintKey = '', winKey = '';
      var marks = {}; // index -> {g, ch}
      var uidn = ++uid, lastToast = 0;

      var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:6px 8px;box-sizing:border-box' });
      var board = el('div', { role: 'application', 'aria-label': 'Hrací síť 15 krát 15', style: 'position:relative;flex:none;border-radius:12px;background:' + BOARD_BG + ';box-shadow:0 14px 30px -18px rgba(43,30,34,.55),0 0 0 1px #E4D3B3 inset;overflow:hidden;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent' });
      var s = svg('svg', { viewBox: '0 0 ' + N + ' ' + N, width: '100%', height: '100%', style: 'display:block;touch-action:none' });
      var gGrid = svg('g'), gHint = svg('g'), gCross = svg('g'), gLast = svg('g'), gWin = svg('g'), gMarks = svg('g'), gPrev = svg('g');
      // mřížka
      var gl = { stroke: '#BBA67F', 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', 'shape-rendering': 'crispEdges' };
      for (var i = 0; i < N; i++) {
        gGrid.appendChild(svg('line', Object.assign({ x1: 0.5, y1: i + 0.5, x2: N - 0.5, y2: i + 0.5 }, gl)));
        gGrid.appendChild(svg('line', Object.assign({ x1: i + 0.5, y1: 0.5, x2: i + 0.5, y2: N - 0.5 }, gl)));
      }
      [3, 7, 11].forEach(function (px) { [3, 7, 11].forEach(function (py) { gGrid.appendChild(svg('circle', { cx: px + 0.5, cy: py + 0.5, r: px === 7 && py === 7 ? 0.13 : 0.09, fill: '#A89268' })); }); });
      [gGrid, gHint, gCross, gLast, gWin, gMarks, gPrev].forEach(function (g) { s.appendChild(g); });
      board.appendChild(s);

      /* lupa nad prstem (jen když jsou políčka malá) */
      var M = 116;
      var mag = el('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;top:0;width:' + M + 'px;height:' + M + 'px;border-radius:28px;overflow:hidden;pointer-events:none;opacity:0;transform:scale(.85);transition:opacity .12s,transform .12s;background:#FFFAF0;box-shadow:0 16px 30px -10px rgba(43,30,34,.6),0 0 0 2px rgba(255,255,255,.85);z-index:5;box-sizing:border-box;border:3px solid #BE4668' });
      var ms = svg('svg', { viewBox: '0 0 3 3', width: '100%', height: '100%' }); ms.style.display = 'block';
      var magStatic = gGrid.cloneNode(true), magDyn = svg('g');
      ms.appendChild(magStatic); ms.appendChild(magDyn); mag.appendChild(ms);
      var magCell = null, magOn = false;

      /* spodní řádek: počítadlo tahů + tlačítko */
      var chipTop = el('div', { style: 'display:flex;align-items:center;gap:4px;font:700 18px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums' });
      var chipLbl = el('div', { style: 'font:600 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6E595F;margin-top:3px' });
      var chip = el('div', { 'data-counter': '1', style: 'flex:none;min-width:68px;height:48px;padding:0 10px;box-sizing:border-box;border-radius:16px;background:#fff;border:1px solid #EFE2DC;display:flex;flex-direction:column;align-items:center;justify-content:center' }, [chipTop, chipLbl]);
      var btn = el('button', { type: 'button', style: 'all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;font:600 15px Inter,system-ui,sans-serif;text-align:center;cursor:pointer;transition:background .15s,color .15s,transform .1s;-webkit-tap-highlight-color:transparent', 'data-confirm': '1' });
      btn.addEventListener('click', confirm);
      var row = el('div', { style: 'flex:none;display:flex;gap:8px;align-items:stretch;justify-content:center' }, [chip, btn]);
      wrap.appendChild(board); wrap.appendChild(row); wrap.appendChild(mag); stage.appendChild(wrap);

      function layoutSizes() {
        var reserve = v.done ? 60 : 76;
        board.style.width = board.style.height = 'min(100cqw - 16px, 100cqh - ' + reserve + 'px, 700px)';
        row.style.width = 'min(100cqw - 16px, 420px)';
      }

      function canPlay() { return v.myTurn && !v.done && !busy; }
      function myCh() { return v.me === v.state.x ? 'x' : 'o'; }
      function ownerOf(ch) { return ch === 'x' ? v.state.x : oth(v.state.x); }
      function moverCh() { return (v.state.n % 2 === 0) ? 'x' : 'o'; }

      function cellFromEvent(e) {
        var r = board.getBoundingClientRect();
        var x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
        if (x < 0 || y < 0 || x >= N || y >= N) return null;
        return [x, y];
      }
      function cellPx() { return board.getBoundingClientRect().width / N; }

      /* ---- lupa ---- */
      function magRefresh(p) {
        magDyn.textContent = '';
        [gCross, gLast, gMarks, gPrev].forEach(function (g) { magDyn.appendChild(g.cloneNode(true)); });
        magDyn.appendChild(svg('rect', { x: p[0] + 0.05, y: p[1] + 0.05, width: 0.9, height: 0.9, rx: 0.16, fill: 'none', stroke: ui.color(v.me), 'stroke-width': 0.07 }));
        ms.setAttribute('viewBox', (p[0] - 1) + ' ' + (p[1] - 1) + ' 3 3');
      }
      function magMove(e, p) {
        if (cellPx() >= 34) return;
        var sr = wrap.getBoundingClientRect(), fx = e.clientX - sr.left, fy = e.clientY - sr.top;
        var left = Math.max(4, Math.min(sr.width - M - 4, fx - M / 2)), top = fy - M - 30;
        if (top < 4) { // u horního okraje: vedle prstu
          top = Math.max(4, Math.min(sr.height - M - 4, fy - M / 2));
          left = Math.max(4, Math.min(sr.width - M - 4, fx > sr.width / 2 ? fx - M - 46 : fx + 46));
        }
        mag.style.left = left + 'px'; mag.style.top = top + 'px';
        mag.style.borderColor = ui.color(v.me);
        if (!magCell || magCell[0] !== p[0] || magCell[1] !== p[1]) { magCell = p; magRefresh(p); }
        if (!magOn) { magOn = true; mag.style.opacity = '1'; mag.style.transform = 'scale(1)'; }
      }
      function magHide() { magOn = false; magCell = null; mag.style.opacity = '0'; mag.style.transform = 'scale(.85)'; }

      var down = false;
      function aim(e) {
        var p = cellFromEvent(e); if (!p) return;
        magMove(e, p);
        var idx = p[1] * N + p[0];
        if (v.state.c.charAt(idx) !== '.') return;
        if (!sel || sel[0] !== p[0] || sel[1] !== p[1]) {
          sel = p; selN = v.state.n; api.haptic(6); paintPreview(); paintBtn(); paintHint();
          if (magOn) { magRefresh(p); }
        }
      }
      function nudgeOccupied(e) {
        var p = cellFromEvent(e); if (!p) return;
        var ex = marks[p[1] * N + p[0]];
        if (ex && !ex.g.getAnimations().length) try { ex.g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } catch (x) {}
      }
      board.addEventListener('pointerdown', function (e) {
        if (!canPlay()) {
          var t = Date.now();
          if (!v.done && !v.myTurn && t - lastToast > 2500) { lastToast = t; api.toast('Teď hraje ' + v.names[v.other] + '.'); }
          return;
        }
        down = true; try { board.setPointerCapture(e.pointerId); } catch (x) {}
        var p = cellFromEvent(e);
        if (p && v.state.c.charAt(p[1] * N + p[0]) !== '.') nudgeOccupied(e);
        aim(e);
      });
      board.addEventListener('pointermove', function (e) { if (down && canPlay()) aim(e); });
      function up() { down = false; magHide(); }
      board.addEventListener('pointerup', up); board.addEventListener('pointercancel', up);
      board.addEventListener('lostpointercapture', up);

      function confirm() {
        if (!canPlay() || !sel) return;
        var px = sel[0], py = sel[1], expN = v.state.n, idx = py * N + px, refused = false;
        if (v.state.c.charAt(idx) !== '.') return;
        busy = true; api.haptic(14);
        var p = api.commit(function (d, vw) {
          if (!vw.myTurn || d.n !== expN || d.n >= N * N) { refused = true; return null; }
          if ((d.n % 2 === 0 ? d.x : oth(d.x)) !== vw.me) { refused = true; return null; }
          if (d.c.charAt(idx) !== '.') { refused = true; return null; }
          var ch = vw.me === d.x ? 'x' : 'o';
          d.c = d.c.slice(0, idx) + ch + d.c.slice(idx + 1);
          d.last = [px, py]; d.n++;
          var fem = vw.me === 'teri', word = ch === 'x' ? 'křížek' : 'kolečko';
          if (runOf(d.c, px, py)) return { turn: vw.other, winner: vw.me, push: vw.names[vw.me] + ' spojil' + (fem ? 'a' : '') + ' pět v řadě!' };
          if (d.n >= N * N) return { turn: vw.other, winner: 'draw', push: 'Remíza, síť je plná.' };
          return { turn: vw.other, push: vw.names[vw.me] + ' položil' + (fem ? 'a' : '') + ' ' + word };
        });
        sel = null; paintPreview(); paintBtn(); paintHint();
        var rel = function () { busy = false; if (refused) api.toast('Tah už neplatí, zkus to znovu.'); sync(); };
        if (p && p.then) p.then(rel, rel); else rel();
      }

      function paintBtn() {
        var on = canPlay() && !!sel, label;
        layoutSizes();
        paintChip();
        if (v.done) { btn.style.display = 'none'; return; }
        btn.style.display = 'flex';
        if (!v.myTurn) label = 'Hraje ' + v.names[v.other] + '…';
        else if (busy) label = 'Odesílám…';
        else if (!sel) label = v.state.n === 0 ? 'Začni třeba uprostřed' : 'Ťukni na políčko';
        else label = 'Potvrdit tah';
        btn.textContent = label;
        btn.style.background = on ? ui.color(v.me) : '#EFE2DC';
        btn.style.color = on ? '#fff' : '#6E595F';
        btn.style.boxShadow = on ? '0 10px 20px -12px ' + ui.color(v.me) : 'none';
        btn.style.cursor = on ? 'pointer' : 'default';
        btn.setAttribute('aria-disabled', on ? 'false' : 'true');
      }

      var chipKey = '';
      function paintChip() {
        var n = v.state.n, key = (v.done ? 'd' : moverCh() + v.turn) + n + v.me + v.state.x;
        if (key === chipKey) return; chipKey = key;
        chipTop.textContent = ''; chipLbl.textContent = '';
        chip.style.height = v.done ? '32px' : '48px'; chipLbl.style.display = v.done ? 'none' : 'block';
        if (v.done) { chipTop.style.cssText += ';font-size:13px;color:#6E595F'; chipTop.appendChild(document.createTextNode(n + ' ' + tahu(n))); return; }
        chipTop.style.fontSize = '18px';
        var mc = moverCh(), who = mc === 'x' ? v.state.x : oth(v.state.x);
        chipTop.style.color = ui.color(who);
        chipTop.appendChild(glyph(mc, ui.color(who), 16));
        chipTop.appendChild(document.createTextNode(String(n + 1)));
        chipLbl.textContent = 'tah';
      }

      /* jemně pulzující střed na prázdné síti: zve k prvnímu tahu */
      function paintHint() {
        var st = v.state, tgt = -1;
        if (canPlay() && !sel && st.n < 2) tgt = st.c.charAt(7 * N + 7) === '.' ? 7 * N + 7 : (st.c.charAt(8 * N + 8) === '.' ? 8 * N + 8 : -1);
        var key = String(tgt);
        if (key === hintKey) return; hintKey = key;
        gHint.textContent = '';
        if (tgt < 0) return;
        var cx = (tgt % N) + 0.5, cy = Math.floor(tgt / N) + 0.5, col = ui.color(v.me);
        var ring = svg('circle', { cx: cx, cy: cy, r: 0.34, fill: col, opacity: 0.0 });
        ring.style.transformBox = 'fill-box'; ring.style.transformOrigin = '50% 50%';
        var dot = svg('circle', { cx: cx, cy: cy, r: 0.16, fill: col, opacity: 0.5 });
        dot.style.transformBox = 'fill-box'; dot.style.transformOrigin = '50% 50%';
        gHint.appendChild(ring); gHint.appendChild(dot);
        try {
          ring.animate([{ transform: 'scale(.5)', opacity: 0.38 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 1800, iterations: Infinity, easing: 'ease-out' });
          dot.animate([{ transform: 'scale(.8)', opacity: 0.35 }, { transform: 'scale(1.15)', opacity: 0.75 }, { transform: 'scale(.8)', opacity: 0.35 }], { duration: 1800, iterations: Infinity, easing: 'ease-in-out' });
        } catch (e) {}
      }

      function paintPreview() {
        gCross.textContent = ''; gPrev.textContent = '';
        if (!sel || !canPlay()) return;
        var col = ui.color(v.me), x = sel[0], y = sel[1];
        gCross.appendChild(svg('rect', { x: 0, y: y, width: N, height: 1, fill: col, opacity: 0.12 }));
        gCross.appendChild(svg('rect', { x: x, y: 0, width: 1, height: N, fill: col, opacity: 0.12 }));
        gCross.appendChild(svg('rect', { x: x + 0.05, y: y + 0.05, width: 0.9, height: 0.9, rx: 0.16, fill: col, opacity: 0.2, stroke: col, 'stroke-width': 0.06, 'stroke-dasharray': '0.18 0.12' }));
        var m = markEl(myCh(), x + 0.5, y + 0.5, col);
        m.setAttribute('opacity', '0.62');
        m.style.transformBox = 'fill-box'; m.style.transformOrigin = '50% 50%';
        gPrev.appendChild(m);
        try { m.animate([{ transform: 'scale(.6)', opacity: 0.2 }, { transform: 'scale(1.08)', opacity: 0.7, offset: 0.7 }, { transform: 'scale(1)', opacity: 0.62 }], { duration: 170, easing: 'ease-out' }); } catch (e) {}
      }

      function pop(g, delay) {
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 50%';
        try { g.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: 0.55 }, { transform: 'scale(1)', opacity: 1 }], { duration: 400, delay: delay || 0, fill: 'backwards', easing: 'cubic-bezier(.3,.7,.4,1)' }); } catch (e) {}
      }
      function pulse(g, delay) {
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 50%';
        try { g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 380, delay: delay, easing: 'ease-in-out' }); } catch (e) {}
      }

      function paint() {
        var st = v.state, c = st.c, i, ch;
        var win = null;
        if (v.done && v.winner !== 'draw' && st.last) win = runOf(c, st.last[0], st.last[1]);
        var inWin = {};
        if (win) win.forEach(function (p) { inWin[p[1] * N + p[0]] = 1; });
        var newest = st.last ? st.last[1] * N + st.last[0] : -1;
        var newestCh = newest >= 0 ? c.charAt(newest) : '.';
        var animate = st.n !== shownN && newest >= 0 && newestCh !== '.' && (shownN >= 0 || ownerOf(newestCh) !== v.me || !!win);
        var reopen = shownN < 0;          // první vykreslení po otevření hry: krátké zpoždění, ať oko stihne najít desku
        var delay = reopen ? 280 : 0;
        for (i = 0; i < N * N; i++) {
          ch = c.charAt(i);
          var ex = marks[i];
          if (ch === '.' || (ex && ex.ch !== ch)) { if (ex) { gMarks.removeChild(ex.g); delete marks[i]; ex = null; } }
          if (ch !== '.' && !ex) {
            var g = markEl(ch, (i % N) + 0.5, Math.floor(i / N) + 0.5, ui.color(ownerOf(ch)));
            gMarks.appendChild(g); marks[i] = ex = { g: g, ch: ch };
            if (animate && i === newest) pop(g, delay);
          }
          if (ex) ex.g.setAttribute('opacity', win && !inWin[i] ? '0.4' : '1');
        }
        // poslední tah: pevný rámeček + (po tahu soupeře / otevření hry) třikrát se rozbíhající kruh
        var key = st.n + ':' + (win ? 'w' : 'p') + ':' + v.me;
        if (key !== lastKey) {
          lastKey = key; gLast.textContent = '';
          if (st.last && !win && newestCh !== '.') {
            var lx = st.last[0], ly = st.last[1], own = ownerOf(newestCh), lc = ui.color(own);
            gLast.appendChild(svg('rect', { x: lx + 0.06, y: ly + 0.06, width: 0.88, height: 0.88, rx: 0.17, fill: lc, 'fill-opacity': 0.16, stroke: lc, 'stroke-width': 0.08, 'stroke-opacity': 0.85 }));
            if (animate) {
              var theirs = own !== v.me, rp = svg('circle', { cx: lx + 0.5, cy: ly + 0.5, r: 0.36, fill: 'none', stroke: lc, 'stroke-width': 0.1, opacity: 0 });
              rp.style.transformBox = 'fill-box'; rp.style.transformOrigin = '50% 50%';
              gLast.appendChild(rp);
              try {
                var an = rp.animate([{ transform: 'scale(.8)', opacity: 0.85 }, { transform: 'scale(3)', opacity: 0 }], { duration: 950, delay: delay + 250, iterations: theirs ? 3 : 1, fill: 'backwards', easing: 'ease-out' });
                an.onfinish = function () { if (rp.parentNode) rp.parentNode.removeChild(rp); };
              } catch (e) {}
            }
          }
        }
        // výherní řada: zlaté podložení + čára, která se „dokreslí"
        var wk = win ? st.n + ':' + win.length : '';
        if (wk !== winKey) {
          winKey = wk; gWin.textContent = '';
          if (win) {
            var wd = animate ? 380 + delay : delay + 200;
            win.forEach(function (p, k) {
              var r = svg('rect', { x: p[0] + 0.05, y: p[1] + 0.05, width: 0.9, height: 0.9, rx: 0.16, fill: '#E8B23A', opacity: 0.55 });
              gWin.appendChild(r);
              try { r.animate([{ opacity: 0 }, { opacity: 0.55 }], { duration: 260, delay: wd + k * 80, fill: 'backwards' }); } catch (e) {}
              var mk = marks[p[1] * N + p[0]]; if (mk) pulse(mk.g, wd + k * 80);
            });
            var f = win[0], l = win[win.length - 1];
            var ln = svg('line', { x1: f[0] + 0.5, y1: f[1] + 0.5, x2: l[0] + 0.5, y2: l[1] + 0.5, stroke: '#E8B23A', 'stroke-width': 0.2, 'stroke-linecap': 'round', opacity: 0.9, pathLength: 1, 'stroke-dasharray': '1 1' });
            gWin.appendChild(ln);
            try { ln.animate([{ strokeDashoffset: 1, opacity: 0.9 }, { strokeDashoffset: 0, opacity: 0.9 }], { duration: 120 + win.length * 80, delay: wd, fill: 'backwards', easing: 'ease-out' }); } catch (e) {}
          }
        }
        shownN = st.n;
      }

      function sync() {
        // zahoď náhled, když se změnil stav (soupeř táhl) nebo nejsem na tahu
        if (sel && (!canPlay() || selN !== v.state.n || v.state.c.charAt(sel[1] * N + sel[0]) !== '.')) { sel = null; paintPreview(); }
        paint(); paintBtn(); paintHint();
      }
      sync();
      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () { marks = {}; }
      };
    }
  });
})();
