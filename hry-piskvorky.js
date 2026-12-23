/* Piškvorky (gomoku 15×15) — hra pro TukGames (viz hry/SPEC.md)
   state: { size:15, c:'<225 znaků: . prázdno, x křížek, o kolečko>', x:'teri'|'miki' (kdo hraje ✕ a začíná), last:[x,y]|null, n:<počet tahů> }
   (formát beze změny oproti 1. kolu) */
(function () {
  var N = 15, NS = 'http://www.w3.org/2000/svg';
  var DIRS = [[1, 0], [0, 1], [1, 1], [1, -1]];
  /* vzhled: čtverečkovaný blok, značky kreslené propiskou (tah se „píše" přes stroke-dashoffset) */
  var PAPER = '#FFFDF8', GRID = '#C3CFD6', EDGE = '#8FA0AB', COVER = '#33232A';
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
  /* drobná nepravidelnost ruky: stejné políčko se vždy nakreslí stejně */
  function rng(seed) { var t = (seed * 2654435761) >>> 0; return function () { t = (Math.imul(t ^ (t >>> 15), 2246822519) + 374761393) >>> 0; return (t >>> 8) / 16777216 - 0.5; }; }
  function f2(n) { return Math.round(n * 1000) / 1000; }
  function smooth(p) { /* Catmull–Rom → Bézier */
    var d = 'M' + f2(p[0][0]) + ' ' + f2(p[0][1]);
    for (var i = 0; i < p.length - 1; i++) {
      var a = p[i - 1] || p[i], b = p[i], c = p[i + 1], e = p[i + 2] || c;
      d += 'C' + f2(b[0] + (c[0] - a[0]) / 6) + ' ' + f2(b[1] + (c[1] - a[1]) / 6) + ' ' + f2(c[0] - (e[0] - b[0]) / 6) + ' ' + f2(c[1] - (e[1] - b[1]) / 6) + ' ' + f2(c[0]) + ' ' + f2(c[1]);
    }
    return d;
  }
  function strokesFor(ch, cx, cy, seed) {
    var r = rng(seed + 7);
    function j(k) { return r() * k; }
    if (ch === 'x') {
      var a = 0.31;
      return [
        smooth([[cx - a + j(.11), cy - a + j(.11)], [cx + j(.12), cy + j(.06)], [cx + a + j(.11), cy + a + j(.11)]]),
        smooth([[cx + a + j(.11), cy - a + j(.11)], [cx + j(.06), cy + j(.12)], [cx - a + j(.11), cy + a + j(.11)]])
      ];
    }
    var pts = [], start = -1.25 + j(.6), rx = 0.33 + j(.04), ry = 0.33 + j(.04);
    for (var i = 0; i <= 10; i++) {
      var t = start - i / 10 * Math.PI * 2.14, k = 1 + j(.07) - (i / 10) * 0.05 + 0.025;
      pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]);
    }
    return [smooth(pts)];
  }
  function markEl(ch, cx, cy, color, seed) {
    var g = svg('g', { 'data-mark': ch });
    strokesFor(ch, cx, cy, seed || 0).forEach(function (d) {
      g.appendChild(svg('path', { d: d, stroke: color, 'stroke-width': ch === 'x' ? 0.14 : 0.13, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }));
    });
    return g;
  }
  /* dokreslení tahu; po doběhnutí se čárkování zase odstraní */
  function ink(path, dur, delay) {
    path.setAttribute('pathLength', '1'); path.setAttribute('stroke-dasharray', '1 2');
    function clean() { path.removeAttribute('stroke-dasharray'); path.removeAttribute('pathLength'); }
    try {
      var a = path.animate([{ strokeDashoffset: 1.1 }, { strokeDashoffset: 0 }], { duration: dur, delay: delay || 0, fill: 'backwards', easing: 'cubic-bezier(.45,.1,.35,1)' });
      a.onfinish = clean;
    } catch (e) { clean(); }
  }
  function glyph(ch, color, px) {
    var s = svg('svg', { viewBox: '0 0 1 1', width: px, height: px, 'aria-hidden': 'true' });
    s.style.display = 'block';
    s.appendChild(markEl(ch, 0.5, 0.5, color, ch === 'x' ? 3 : 5));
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
      var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var uidn = ++uid, lastToast = 0;

      var wrap = el('div', { style: 'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:5px;box-sizing:border-box' });
      /* blok: zadní deska, hrany listů pod vrchním listem, list, hřbet se jmény */
      var pad = el('div', { style: 'position:relative;flex:none' });
      function layer() { var d = el('div', { 'aria-hidden': 'true', style: 'position:absolute;pointer-events:none;box-sizing:border-box' }); pad.appendChild(d); return d; }
      var cover = layer(), leaf2 = layer(), leaf1 = layer(), sheet = layer();
      var board = el('div', { role: 'application', 'aria-label': 'Hrací síť 15 krát 15', style: 'position:absolute;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent' });
      var s = svg('svg', { viewBox: '0 0 ' + N + ' ' + N, width: '100%', height: '100%', style: 'display:block;touch-action:none;overflow:visible' });
      var gGrid = svg('g'), gHint = svg('g'), gCross = svg('g'), gLast = svg('g'), gWin = svg('g'), gMarks = svg('g'), gPrev = svg('g'), gStrike = svg('g');
      /* čtverečky + tužkou obtažené hrací pole */
      var gl = { stroke: GRID, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke' };
      for (var i = 0; i <= N; i++) {
        gGrid.appendChild(svg('line', Object.assign({ x1: 0, y1: i, x2: N, y2: i }, gl)));
        gGrid.appendChild(svg('line', Object.assign({ x1: i, y1: 0, x2: i, y2: N }, gl)));
      }
      gGrid.appendChild(svg('rect', { x: 0, y: 0, width: N, height: N, fill: 'none', stroke: EDGE, 'stroke-width': 1.4, 'vector-effect': 'non-scaling-stroke' }));
      var gMargin = svg('g'); /* linky, které pokračují do okraje listu */
      gGrid.appendChild(gMargin);
      [gGrid, gHint, gCross, gLast, gWin, gMarks, gPrev, gStrike].forEach(function (g) { s.appendChild(g); });
      board.appendChild(s);
      pad.appendChild(board);
      var head = el('div', { style: 'position:absolute;left:0;top:0;right:0;display:flex;align-items:center;justify-content:space-between;box-sizing:border-box;background:' + COVER + ';border-radius:11px 11px 0 0;padding:0 10px;overflow:hidden' });
      var plaques = ['teri', 'miki'].map(function (who) {
        var tag = el('span', { style: 'flex:none;border-radius:4px;background:' + PAPER + ';display:flex;align-items:center;justify-content:center' });
        var nm = el('span', { text: v.names[who], style: 'font-family:var(--serif);font-weight:600;color:#FBF5F0;white-space:nowrap;line-height:1.15' });
        var bar = el('span', { style: 'position:absolute;left:0;right:0;bottom:0;height:3px;border-radius:3px 3px 0 0;background:' + ui.color(who) + ';transform:scaleX(0);transition:transform ' + (still ? '0s' : '.28s cubic-bezier(.3,.7,.3,1)') });
        var p = el('div', { 'data-player': who, style: 'position:relative;height:100%;display:flex;align-items:center;gap:7px;flex-direction:' + (who === 'teri' ? 'row' : 'row-reverse') }, [tag, nm, bar]);
        head.appendChild(p);
        return { who: who, tag: tag, nm: nm, bar: bar, p: p, ch: '' };
      });
      var perf = el('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;right:0;height:3px;pointer-events:none;background:repeating-linear-gradient(90deg,transparent 0 3px,#C9B9AF 3px 5px,transparent 5px 8px)' });
      pad.appendChild(head); pad.appendChild(perf);

      /* lupa nad prstem (jen když jsou políčka malá) */
      var M = 112;
      var mag = el('div', { 'aria-hidden': 'true', style: 'position:absolute;left:0;top:0;width:' + M + 'px;height:' + M + 'px;border-radius:14px;overflow:hidden;pointer-events:none;opacity:0;transform:scale(.85);transition:opacity .12s,transform .12s;background:' + PAPER + ';box-shadow:0 14px 26px -10px rgba(43,30,34,.55),0 2px 0 rgba(43,30,34,.12);z-index:5;box-sizing:border-box;border:1.5px solid ' + COVER + '' });
      var ms = svg('svg', { viewBox: '0 0 3 3', width: '100%', height: '100%' }); ms.style.display = 'block';
      var magStatic = gGrid.cloneNode(true), magDyn = svg('g');
      ms.appendChild(magStatic); ms.appendChild(magDyn); mag.appendChild(ms);
      var magCell = null, magOn = false;

      /* spodní řádek: počítadlo tahů + tlačítko */
      var chipTop = el('div', { style: 'display:flex;align-items:center;gap:4px;font:700 18px/1 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums' });
      var chipLbl = el('div', { style: 'font:600 11.5px/1 Inter,system-ui,sans-serif;letter-spacing:.06em;text-transform:uppercase;color:#6E595F;margin-top:3px' });
      var chip = el('div', { 'data-counter': '1', style: 'flex:none;min-width:68px;height:48px;padding:0 10px;box-sizing:border-box;border-radius:16px;background:' + PAPER + ';border:1px solid #EFE2DC;box-shadow:0 2px 0 #E7D9D0;display:flex;flex-direction:column;align-items:center;justify-content:center' }, [chipTop, chipLbl]);
      var btn = el('button', { type: 'button', style: 'all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;height:48px;border-radius:16px;display:flex;align-items:center;justify-content:center;font:600 15px Inter,system-ui,sans-serif;text-align:center;cursor:pointer;transition:background .15s,color .15s,transform .1s;-webkit-tap-highlight-color:transparent', 'data-confirm': '1' });
      btn.addEventListener('click', confirm);
      var row = el('div', { style: 'flex:none;display:flex;gap:8px;align-items:stretch;justify-content:center' }, [chip, btn]);
      wrap.appendChild(pad); wrap.appendChild(row); wrap.appendChild(mag); stage.appendChild(wrap);

      /* rozložení v pixelech: políčko na půlpixely, aby linky zůstaly ostré */
      var layKey = '';
      function layoutSizes() {
        var W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        var rowH = v.done ? 32 : 48, key = W + 'x' + H + ':' + rowH;
        if (key === layKey) return; layKey = key;
        var stack = 8, gap = H < 420 ? 7 : 12;
        var side = !v.done && W >= 800 && W > H * 1.45; // na šířku stojí tlačítko vedle bloku, ať je blok co největší
        var usedH = side ? 0 : gap + rowH;
        function fit(hh) { var c = Math.min((W - 10) / 15.45, (H - hh - stack - usedH - 10) / 15.45, 44); return Math.max(8, Math.floor(c * 2) / 2); }
        var hh = 34, c = fit(hh);
        if (c < 24) { hh = 24; c = fit(hh); }
        var strip = v.done && H < 320; if (strip) { hh = 9; c = fit(hh); } // po konci na malém displeji jen hřbet bez jmen, ať je vidět řada
        var m = Math.max(4, Math.round(c * 0.22)), B = c * N, w = B + 2 * m, h = hh + B + 2 * m;
        function box(e, x, y, bw, bh, extra) { e.style.left = x + 'px'; e.style.top = y + 'px'; e.style.width = bw + 'px'; e.style.height = bh + 'px'; if (extra) Object.assign(e.style, extra); }
        pad.style.width = w + 'px'; pad.style.height = (h + stack) + 'px';
        box(cover, 0, hh, w, h - hh + stack, { background: COVER, borderRadius: '0 0 11px 11px', boxShadow: '0 16px 22px -14px rgba(43,30,34,.6)' });
        box(leaf2, 3, hh, w - 6, h - hh + 5, { background: '#DDD0C6', borderRadius: '0 0 8px 8px' });
        box(leaf1, 1.5, hh, w - 3, h - hh + 2.5, { background: '#F0E7DE', borderRadius: '0 0 8px 8px', borderBottom: '1px solid #CDBEB3' });
        box(sheet, 0, hh, w, h - hh, { background: PAPER, borderRadius: '0 0 7px 7px', boxShadow: 'inset 0 -1px 0 #E4D8CE, inset 0 0 0 1px #EDE3DA' });
        box(board, m, hh + m, B, B);
        head.style.height = hh + 'px'; perf.style.top = (hh + 1) + 'px';
        plaques.forEach(function (p) { p.p.style.display = strip ? 'none' : 'flex'; });
        plaques.forEach(function (p) {
          var tg = hh < 30 ? 15 : 20;
          p.tag.style.width = p.tag.style.height = tg + 'px'; p.nm.style.fontSize = (hh < 30 ? 13 : 17) + 'px';
          if (p.tag.firstChild) { p.tag.firstChild.setAttribute('width', tg - 1); p.tag.firstChild.setAttribute('height', tg - 1); }
        });
        /* linky pokračují do okraje listu (jako na opravdovém čtverečkovaném papíru) */
        gMargin.textContent = '';
        var u = m / c, ml = { stroke: GRID, 'stroke-width': 1, 'vector-effect': 'non-scaling-stroke', opacity: 0.55 };
        for (var i = 0; i <= N; i++) {
          [[-u, i, 0, i], [N, i, N + u, i], [i, -u, i, 0], [i, N, i, N + u]].forEach(function (q) { gMargin.appendChild(svg('line', Object.assign({ x1: q[0], y1: q[1], x2: q[2], y2: q[3] }, ml))); });
        }
        wrap.style.flexDirection = side ? 'row' : 'column'; wrap.style.gap = side ? '22px' : '10px';
        row.style.flexDirection = side ? 'column-reverse' : 'row';
        row.style.width = side ? '190px' : Math.min(W - 10, Math.max(w, 280), 420) + 'px';
        btn.style.flex = side ? 'none' : '1 1 0';
      }

      function paintPlaques() {
        var active = v.done ? (v.winner === 'draw' ? '' : v.winner) : ownerOf(moverCh());
        plaques.forEach(function (p) {
          var ch = p.who === v.state.x ? 'x' : 'o';
          if (p.ch !== ch) { p.ch = ch; p.tag.textContent = ''; p.tag.appendChild(glyph(ch, ui.color(p.who), parseInt(p.tag.style.width, 10) - 1 || 15)); }
          p.bar.style.transform = p.who === active ? 'scaleX(1)' : 'scaleX(0)';
          p.p.style.opacity = !active || p.who === active ? '1' : '0.62';
        });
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
        [gCross, gLast, gWin, gMarks, gPrev].forEach(function (g) { magDyn.appendChild(g.cloneNode(true)); });
        magDyn.appendChild(svg('rect', { x: p[0], y: p[1], width: 1, height: 1, fill: 'none', stroke: ui.color(v.me), 'stroke-width': 0.05 }));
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
        if (!still && ex && !ex.g.getAnimations().length) try { ex.g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)' }, { transform: 'scale(.94)' }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' }); } catch (x) {}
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
        paintPlaques();
        paintChip();
        if (v.done) { btn.style.display = 'none'; return; }
        btn.style.display = 'flex';
        if (!v.myTurn) label = 'Hraje ' + v.names[v.other] + '…';
        else if (busy) label = 'Odesílám…';
        else if (!sel) label = v.state.n === 0 ? 'Začni třeba uprostřed' : 'Ťukni na políčko';
        else label = 'Potvrdit tah';
        btn.textContent = label;
        btn.style.background = on ? ui.color(v.me) : '#EFE5DF';
        btn.style.color = on ? '#fff' : '#6E595F';
        btn.style.boxShadow = on ? 'inset 0 -3px 0 rgba(0,0,0,.2), 0 8px 16px -12px rgba(43,30,34,.7)' : 'none';
        btn.style.cursor = on ? 'pointer' : 'default';
        btn.setAttribute('aria-disabled', on ? 'false' : 'true');
      }

      var chipKey = '';
      function paintChip() {
        var n = v.state.n, key = (v.done ? 'd' : moverCh() + v.turn) + n + v.me + v.state.x;
        if (key === chipKey) return; chipKey = key;
        chipTop.textContent = ''; chipLbl.textContent = '';
        chip.style.height = v.done ? '32px' : '48px'; chipLbl.style.display = v.done ? 'none' : 'block';
        if (v.done) { chip.style.boxShadow = 'none'; chipTop.style.cssText += ';font-size:13px;color:#6E595F'; chipTop.appendChild(document.createTextNode(n + ' ' + tahu(n))); return; }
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
        if (!still) try {
          ring.animate([{ transform: 'scale(.5)', opacity: 0.38 }, { transform: 'scale(1.7)', opacity: 0 }], { duration: 1800, iterations: Infinity, easing: 'ease-out' });
          dot.animate([{ transform: 'scale(.8)', opacity: 0.35 }, { transform: 'scale(1.15)', opacity: 0.75 }, { transform: 'scale(.8)', opacity: 0.35 }], { duration: 1800, iterations: Infinity, easing: 'ease-in-out' });
        } catch (e) {}
      }

      function paintPreview() {
        gCross.textContent = ''; gPrev.textContent = '';
        if (!sel || !canPlay()) return;
        var col = ui.color(v.me), x = sel[0], y = sel[1];
        gCross.appendChild(svg('rect', { x: 0, y: y, width: N, height: 1, fill: col, opacity: 0.09 }));
        gCross.appendChild(svg('rect', { x: x, y: 0, width: 1, height: N, fill: col, opacity: 0.09 }));
        var box = svg('rect', { x: x, y: y, width: 1, height: 1, fill: col, 'fill-opacity': 0.1, stroke: col, 'stroke-width': 1.5, 'vector-effect': 'non-scaling-stroke' });
        gCross.appendChild(box);
        var m = markEl(myCh(), x + 0.5, y + 0.5, col, y * N + x);
        m.setAttribute('opacity', '0.5');
        gPrev.appendChild(m);
        if (!still) {
          try { m.animate([{ opacity: 0 }, { opacity: 0.5 }], { duration: 140, easing: 'ease-out' }); } catch (e) {}
          box.style.transformBox = 'fill-box'; box.style.transformOrigin = '50% 50%';
          try { box.animate([{ transform: 'scale(1.7)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 160, easing: 'cubic-bezier(.2,.8,.3,1)' }); } catch (e) {}
        }
      }

      function draw(g, delay) {
        if (still) return;
        var ps = g.querySelectorAll('path'), two = ps.length > 1;
        Array.prototype.forEach.call(ps, function (p, k) { ink(p, two ? 170 : 320, (delay || 0) + k * 190); });
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 50%';
        try { g.animate([{ transform: 'scale(1.14)' }, { transform: 'scale(1)' }], { duration: 400, delay: delay || 0, fill: 'backwards', easing: 'ease-out' }); } catch (e) {}
      }

      function pulse(g, delay) {
        g.style.transformBox = 'fill-box'; g.style.transformOrigin = '50% 50%';
        try { g.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 340, delay: delay, easing: 'ease-in-out' }); } catch (e) {}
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
            var g = markEl(ch, (i % N) + 0.5, Math.floor(i / N) + 0.5, ui.color(ownerOf(ch)), i);
            gMarks.appendChild(g); marks[i] = ex = { g: g, ch: ch };
            if (animate && i === newest) draw(g, delay);
          }
          if (ex) ex.g.setAttribute('opacity', win && !inWin[i] ? '0.34' : '1');
        }
        // poslední tah: tah zvýrazňovačem pod značkou + (po tahu soupeře / otevření hry) rozbíhající se čtverec
        var key = st.n + ':' + (win ? 'w' : 'p') + ':' + v.me;
        if (key !== lastKey) {
          lastKey = key; gLast.textContent = '';
          if (st.last && !win && newestCh !== '.') {
            var lx = st.last[0], ly = st.last[1], own = ownerOf(newestCh), lc = ui.color(own);
            var hl = svg('path', { d: 'M' + (lx + 0.03) + ' ' + (ly + 0.09) + 'L' + (lx + 0.98) + ' ' + (ly + 0.03) + 'L' + (lx + 0.95) + ' ' + (ly + 0.93) + 'L' + (lx + 0.06) + ' ' + (ly + 0.98) + 'Z', fill: lc, 'fill-opacity': 0.28 });
            gLast.appendChild(hl);
            if (animate && !still) {
              hl.style.transformBox = 'fill-box'; hl.style.transformOrigin = '0 50%';
              try { hl.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 220, delay: delay, fill: 'backwards', easing: 'ease-out' }); } catch (e) {}
              var theirs = own !== v.me, rp = svg('rect', { x: lx, y: ly, width: 1, height: 1, fill: 'none', stroke: lc, 'stroke-width': 0.08, opacity: 0 });
              rp.style.transformBox = 'fill-box'; rp.style.transformOrigin = '50% 50%';
              gLast.appendChild(rp);
              try {
                var an = rp.animate([{ transform: 'scale(1)', opacity: 0.85 }, { transform: 'scale(2.4)', opacity: 0 }], { duration: 850, delay: delay + 300, iterations: theirs ? 3 : 1, fill: 'backwards', easing: 'ease-out' });
                an.onfinish = function () { if (rp.parentNode) rp.parentNode.removeChild(rp); };
              } catch (e) {}
            }
          }
        }
        // výherní řada: zlatý zvýrazňovač pod pětkou a přes ni jeden dlouhý tah propiskou vítěze
        var wk = win ? st.n + ':' + win.length : '';
        if (wk !== winKey) {
          winKey = wk; gWin.textContent = ''; gStrike.textContent = '';
          if (win) {
            var wd = animate ? 440 + delay : delay + 120;
            var f = win[0], l = win[win.length - 1];
            var dx = Math.sign(l[0] - f[0]), dy = Math.sign(l[1] - f[1]), ax = f[0] + 0.5, ay = f[1] + 0.5, bx = l[0] + 0.5, by = l[1] + 0.5;
            var band = svg('path', { d: 'M' + (ax - dx * 0.3) + ' ' + (ay - dy * 0.3) + 'L' + (bx + dx * 0.3) + ' ' + (by + dy * 0.3), fill: 'none', stroke: '#F2C14E', 'stroke-width': 0.86, 'stroke-linecap': 'round', opacity: 0.5 });
            gWin.appendChild(band);
            /* obtáhnutá smyčka kolem řady, na konci lehce přes začátek */
            var len = Math.hypot(bx - ax, by - ay), ex = (bx - ax) / len, ey = (by - ay) / len, rr = rng(f[0] * 31 + f[1] + 11), pts = [];
            var q = function (u, w) { var k = 0.05 * rr(); pts.push([ax + ex * u - ey * (w + k), ay + ey * u + ex * (w + k)]); };
            var R = 0.6, k;
            for (k = 0; k <= 4; k++) q(len * k / 4, -R);
            for (k = 1; k <= 3; k++) { var t = -Math.PI / 2 + k * Math.PI / 4; q(len + Math.cos(t) * R, Math.sin(t) * R); }
            for (k = 4; k >= 0; k--) q(len * k / 4, R);
            for (k = 1; k <= 3; k++) { var t2 = Math.PI / 2 + k * Math.PI / 4; q(Math.cos(t2) * R, Math.sin(t2) * R); }
            q(0, -R - 0.05); q(Math.min(len, 1.1), -R - 0.13);
            var d = smooth(pts);
            var line = svg('path', { d: d, fill: 'none', stroke: ui.color(ownerOf(c.charAt(f[1] * N + f[0]))), 'stroke-width': 0.12, 'stroke-linecap': 'round' });
            gStrike.appendChild(line);
            if (!still) {
              ink(band, 320, wd);
              ink(line, 520, wd + 240);
              win.forEach(function (p, k) { var mk = marks[p[1] * N + p[0]]; if (mk) pulse(mk.g, wd + 300 + k * 70); });
            }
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
      var ro = null;
      function relayout() { layoutSizes(); }
      try { ro = new ResizeObserver(relayout); ro.observe(stage); } catch (e) { window.addEventListener('resize', relayout); }
      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () { marks = {}; if (ro) ro.disconnect(); else window.removeEventListener('resize', relayout); }
      };
    }
  });
})();
