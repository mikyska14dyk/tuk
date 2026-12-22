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
      /* ---------- vzhled: deska s kulatými otvory, žetony padají ZA čelní deskou ---------- */
      var NS = 'http://www.w3.org/2000/svg', me = view.me, L = null, aim = null, colH = [];
      var still = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var wrap = el('div', 'c4');
      wrap.appendChild(el('style', { text: [
        '.c4{position:absolute;inset:0;overflow:hidden}',
        '.c4 div,.c4 span{box-sizing:border-box}',
        '.c4-a{position:absolute;pointer-events:none}',
        '.c4-col{all:unset;position:absolute;top:0;cursor:pointer;z-index:2;touch-action:none}',
        '.c4-col:focus-visible{outline:2px solid #2B1E22;outline-offset:-2px;border-radius:12px}',
        '.c4-cell{position:absolute;border-radius:50%;pointer-events:none}',
        '.c4-disc{position:absolute;inset:-2px;border-radius:50%}',
        '.c4-face{position:absolute;left:17%;top:17%;width:66%;height:66%;border-radius:50%}',
        '.c4-mark{position:absolute;left:34%;top:34%;width:32%;height:32%;border-radius:50%;background:#FBF5F0;display:none}',
        '.c4-ring{position:absolute;inset:2px;border-radius:50%;display:none}',
        '.c4-p{position:absolute;display:flex;pointer-events:none}',
        '.c4-nm{font-family:var(--serif);font-weight:600;line-height:1.1;color:#2B1E22;white-space:nowrap}',
        '.c4-rack{display:flex}',
        '.c4-rack i{display:block;flex-shrink:0;border-radius:2px}',
        '.c4-bar{position:absolute;border-radius:3px;transition:opacity .2s}'
      ].join('') }));
      function box(cls, parent, z) { var d = el('div', cls); if (z !== undefined) d.style.zIndex = z; parent.appendChild(d); return d; }
      function css(e, o) { for (var k in o) e.style[k] = typeof o[k] === 'number' && k !== 'zIndex' && k !== 'opacity' ? o[k] + 'px' : o[k]; }
      /* žeton: okraj, zapuštěný střed, žádné přechody */
      function skin(d, who, size) {
        var k = function (f) { return Math.max(1, Math.round(size * f * 10) / 10) + 'px'; };
        d.style.background = ui.color(who);
        d.style.boxShadow = 'inset 0 -' + k(.075) + ' 0 rgba(0,0,0,.24), inset 0 ' + k(.05) + ' 0 rgba(255,255,255,.3), inset 0 0 0 1px rgba(0,0,0,.28)';
        var f = d.querySelector('.c4-face');
        if (!f) { f = el('span', 'c4-face'); d.insertBefore(f, d.firstChild); }
        f.style.boxShadow = 'inset 0 ' + k(.05) + ' 0 rgba(0,0,0,.26), 0 ' + k(.028) + ' 0 rgba(255,255,255,.28)';
      }
      var rig = box('c4-a', wrap); rig.style.pointerEvents = 'auto';
      var floor = box('c4-a', rig, 0), stand = box('c4-a', rig, 0), side = box('c4-a', rig, 1), well = box('c4-a', rig, 1);
      for (var c = 0; c < W; c++) {
        var col = el('button', { class: 'c4-col', 'aria-label': 'Sloupec ' + (c + 1), 'data-col': c });
        col.addEventListener('click', click.bind(null, c));
        var colCells = [];
        for (var r = H - 1; r >= 0; r--) { var hole = el('div', 'c4-cell'); col.appendChild(hole); colCells[r] = hole; }
        cells.push(colCells); colH.push(col); rig.appendChild(col);
      }
      var plate = document.createElementNS(NS, 'svg'); plate.setAttribute('aria-hidden', 'true'); plate.style.cssText = 'position:absolute;left:0;pointer-events:none;z-index:3;overflow:visible'; rig.appendChild(plate);
      var lane = box('c4-a', rig, 4); lane.style.cssText += ';background:rgba(251,245,240,.11);border-radius:999px;opacity:0;transition:opacity .12s';
      var ghost = box('c4-a', rig, 4); ghost.style.cssText += ';border-radius:50%;opacity:0';
      var hand = box('c4-a', rig, 4); hand.style.cssText += ';border-radius:50%;opacity:0;transition:transform .1s ease-out, opacity .12s';
      var line = box('c4-a', rig, 5); line.style.cssText += ';display:none;transform-origin:0 50%';
      var lineIn = box('c4-a', line); lineIn.style.cssText += ';inset:0;background:#FBF5F0;border-radius:999px;transform-origin:0 50%;box-shadow:0 0 0 2px #150D10, 0 2px 8px rgba(0,0,0,.5)';
      /* jmenovky se zásobníkem zbývajících žetonů */
      var plaques = ['teri', 'miki'].map(function (who) {
        var p = el('div', { class: 'c4-p', 'data-c4-fit': '1' }), dot = el('div', { style: 'border-radius:50%;position:relative;flex-shrink:0' }),
          nm = el('div', { class: 'c4-nm', text: v.names[who] }), rack = el('div', { class: 'c4-rack', 'aria-hidden': 'true' }), bar = el('div', { class: 'c4-bar', style: 'background:' + ui.color(who) }), chips = [];
        for (var i = 0; i < W * H / 2; i++) { var ch = el('i'); rack.appendChild(ch); chips.push(ch); }
        p.appendChild(dot); p.appendChild(nm); p.appendChild(rack); p.appendChild(bar); wrap.appendChild(p);
        return { who: who, p: p, dot: dot, nm: nm, rack: rack, bar: bar, chips: chips };
      });
      stage.appendChild(wrap);

      function hx(c) { return L.pad + c * L.pit + L.pit / 2; }
      function hy(r) { return L.rail + L.pad + (H - 1 - r) * L.pit + L.pit / 2; }
      function railY() { return Math.round(L.rail / 2); }
      function circle(x, y, q) { return 'M' + (x - q) + ' ' + y + 'a' + q + ' ' + q + ' 0 1 0 ' + 2 * q + ' 0a' + q + ' ' + q + ' 0 1 0 ' + -2 * q + ' 0z'; }
      function path(d, a) { var p = document.createElementNS(NS, 'path'); p.setAttribute('d', d); for (var k in a) p.setAttribute(k, a[k]); plate.appendChild(p); return p; }
      function rrect(x, y, w, h, q) { return 'M' + (x + q) + ' ' + y + 'h' + (w - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + q + ' ' + q + 'v' + (h - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + -q + ' ' + q + 'h' + -(w - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + -q + ' ' + -q + 'v' + -(h - 2 * q) + 'a' + q + ' ' + q + ' 0 0 1 ' + q + ' ' + -q + 'z'; }
      function drawPlate() {
        while (plate.firstChild) plate.removeChild(plate.firstChild);
        var bw = L.bw, bh = L.bh, rad = L.rad, q = L.h / 2, face = rrect(0, 0, bw, bh, rad), holes = '', shade = '', lip = '', sink = '';
        var k = Math.max(2, L.h * .12), dx = Math.sqrt(q * q - k * k / 4);
        for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) {
          var x = hx(c), y = hy(r) - L.rail;
          holes += circle(x, y, q);
          sink += circle(x, y, q + 1.5);
          /* stín od tloušťky desky nahoře v otvoru a světlá hrana dole */
          shade += 'M' + (x - dx) + ' ' + (y + k / 2) + 'A' + q + ' ' + q + ' 0 1 1 ' + (x + dx) + ' ' + (y + k / 2) + 'A' + q + ' ' + q + ' 0 0 0 ' + (x - dx) + ' ' + (y + k / 2) + 'z';
          var e = q + 2.6, sx = e * .82, sy = e * .57;
          lip += 'M' + (x - sx) + ' ' + (y + sy) + 'A' + e + ' ' + e + ' 0 0 0 ' + (x + sx) + ' ' + (y + sy);
        }
        plate.setAttribute('width', bw); plate.setAttribute('height', bh); plate.setAttribute('viewBox', '0 0 ' + bw + ' ' + bh); plate.style.top = L.rail + 'px';
        path(face + holes, { fill: '#33232A', 'fill-rule': 'evenodd' });
        path(sink, { fill: 'none', stroke: '#1B1115', 'stroke-width': 3 });
        path(shade, { fill: 'rgba(0,0,0,.38)' });
        path(lip, { fill: 'none', stroke: 'rgba(255,255,255,.2)', 'stroke-width': 1.4, 'stroke-linecap': 'round' });
        path(rrect(1, 1, bw - 2, bh - 2, rad - 1), { fill: 'none', stroke: 'rgba(255,255,255,.09)', 'stroke-width': 1.5 });
      }
      /* rozložení v celých pixelech — otvory jsou tak vždy přesné kruhy */
      function layout() {
        var SW = stage.clientWidth, SH = stage.clientHeight; if (!SW || !SH) return;
        var wide = SW >= 900 || SW > SH * 1.55, done = !!v.done;
        var sideW = wide ? 150 : 0, availW = SW - (wide ? 2 * sideW + 24 : 12);
        var railF = done ? .12 : .98, footF = .34;
        var room = function (top) { return Math.floor(Math.min(availW / 7.3, (SH - top - 10) / (6.3 + railF + footF), 92)); };
        var top = wide ? 0 : SH >= 640 ? 112 : SH >= 540 ? 92 : SH >= 370 ? 54 : 0;
        var pit = Math.max(9, room(top));
        /* když by jmenovky desku zmenšily o moc, ustoupí */
        if (top > 54 && room(54) > pit + 3) { top = 54; pit = room(54); }
        if (top && room(0) > pit + 7) { top = 0; pit = room(0); }
        var pad = Math.max(2, Math.round(pit * .15)), h = Math.round(pit * .8);
        var bw = 7 * pit + 2 * pad, bh = 6 * pit + 2 * pad, rail = Math.round(pit * railF), thick = Math.max(Math.min(5, Math.round(pit * .2)), Math.round(pit * .13));
        var spare = SH - top - rail - bh - 10;
        var foot = Math.round(Math.max(pit * .24, Math.min(pit * .8, spare - (top ? 16 : 0))));
        var total = rail + bh + foot, free = SH - top - total;
        var gap = top ? Math.max(0, Math.min(56, Math.round(free * .42))) : 0;
        var y0 = Math.max(0, Math.round((SH - top - gap - total) / 2));
        L = { pit: pit, pad: pad, h: h, bw: bw, bh: bh, rail: rail, rad: Math.round(pit * .34), thick: thick };
        var x0 = Math.floor((SW - bw) / 2);
        css(rig, { left: x0, top: y0 + top + gap, width: bw, height: total });
        css(well, { left: 1, top: rail + 1, width: bw - 2, height: bh - 2, borderRadius: L.rad, background: '#150D10' });
        css(side, { left: 0, top: rail + thick, width: bw, height: bh, borderRadius: L.rad, background: '#1B1115' });
        /* podstavec: dvě nohy a stín na zemi */
        var legW = Math.round(pit * .7), legH = Math.max(6, foot - thick);
        stand.textContent = '';
        [Math.round(pit * .45), bw - Math.round(pit * .45) - legW].forEach(function (x) {
          var leg = box('c4-a', stand); css(leg, { left: x, top: rail + bh, width: legW, height: thick + legH, background: '#2B1E22' });
          var sh = box('c4-a', stand); css(sh, { left: x - Math.round(pit * .3), top: rail + bh + thick + legH - 5, width: legW + Math.round(pit * .6), height: 7, borderRadius: '6px 6px 3px 3px', background: '#1B1115' });
        });
        css(floor, { left: Math.round(bw * .04), top: rail + bh + thick + legH - 3, width: Math.round(bw * .92), height: 6, borderRadius: '50%', boxShadow: '0 5px 16px 3px rgba(43,30,34,.3)' });
        for (var c = 0; c < W; c++) {
          css(colH[c], { left: pad + c * pit, width: pit, height: rail + bh });
          for (var r = 0; r < H; r++) {
            var cl = cells[c][r]; css(cl, { left: (pit - h) / 2, top: hy(r) - h / 2, width: h, height: h });
            if (cl.firstChild) skin(cl.firstChild, cl.firstChild.getAttribute('data-who'), h + 4);
          }
        }
        drawPlate();
        css(hand, { left: 0, top: railY() - (h + 4) / 2, width: h + 4, height: h + 4 }); skin(hand, me, h + 4);
        css(ghost, { width: h, height: h, border: Math.max(2, Math.round(h * .08)) + 'px solid #FBF5F0', background: ui.color(me) });
        css(lane, { width: pit - 2, top: rail + pad - 2, height: 6 * pit + 4 });
        /* jmenovky */
        plaques.forEach(function (P, i) {
          var p = P.p; p.style.display = top || (wide && SH >= 130) ? 'flex' : 'none';
          if (wide) {
            var low = SH < 320, ph = Math.min(SH - 8, 388), pw = Math.min(sideW, x0 - 12), sz = low ? 30 : 56, fs = low ? 20 : 30, gp = low ? 4 : 10;
            var ch = Math.max(1, Math.min(8, Math.floor((ph - sz - fs * 1.1 - 4 - 3 * gp) / 21) - (low ? 1 : 2)));
            var used = Math.min(ph, Math.ceil(sz + fs * 1.1 + 4 + 3 * gp + 21 * ch + 20 * (low ? 1 : 2)));
            css(p, { left: i ? x0 + bw + Math.round((x0 - pw) / 2) : Math.round((x0 - pw) / 2), top: Math.max(4, Math.round((SH - used) / 2)), width: pw, height: used, flexDirection: 'column', flexWrap: 'nowrap', justifyContent: 'flex-start', alignItems: 'center', gap: gp });
            css(P.dot, { width: sz, height: sz, order: 0 }); skin(P.dot, P.who, sz); css(P.nm, { fontSize: fs, order: 0 });
            css(P.rack, { flexDirection: 'column-reverse', gap: low ? 1 : 2, order: 0, width: 'auto' });
            P.chips.forEach(function (x) { css(x, { width: 56, height: ch }); });
            css(P.bar, { position: 'static', width: 56, height: 4, flexShrink: '0', order: 4 });
          } else if (top) {
            var big = top > 70, huge = top > 100, half = Math.floor(bw / 2) - 6, sz2 = huge ? 44 : big ? 34 : 24, chh = huge ? 24 : big ? 20 : 8;
            css(p, { left: i ? x0 + bw - half : x0, top: y0, width: half, height: top, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', alignContent: 'flex-start', justifyContent: i ? 'flex-end' : 'flex-start', gap: 8 });
            css(P.dot, { width: sz2, height: sz2, order: i ? 2 : 0 }); skin(P.dot, P.who, sz2);
            css(P.nm, { fontSize: huge ? 34 : big ? 28 : 20, order: 1 });
            var cw = Math.max(3, Math.min(6, Math.floor((half - 20 * 2) / 21)));
            css(P.rack, { flexDirection: i ? 'row-reverse' : 'row', gap: 2, order: 3, width: '100%', justifyContent: 'flex-start' });
            P.chips.forEach(function (x) { css(x, { width: cw, height: chh }); });
            css(P.bar, { position: 'absolute', left: i ? half - 21 * cw - 40 : 0, width: 21 * cw + 40, top: Math.min(top - 4, Math.max(sz2, huge ? 38 : 32) + 8 + chh + 6), height: 4 });
          }
        });
        deco();
      }
      /* věci, které se mění se stavem: jmenovky, čára výhry, náhled */
      function deco() {
        if (!L) return;
        var s = v.state;
        plaques.forEach(function (P) {
          var used = 0; for (var c = 0; c < W; c++) for (var r = 0; r < s.b[c].length; r++) if (s.b[c][r] === P.who) used++;
          P.chips.forEach(function (x, i) { x.style.background = i < W * H / 2 - used ? ui.color(P.who) : '#E8D9D2'; });
          var on = v.done ? v.winner === P.who : (v.turn === P.who || v.turn === 'both');
          P.bar.style.opacity = on ? '1' : '0';
        });
        var win = null; /* čáru nekreslíme, výhru nesou kroužky */
        if (win) {
          var x1 = hx(win[0][0]), y1 = hy(win[0][1]), x2 = hx(win[3][0]), y2 = hy(win[3][1]), t = Math.max(4, Math.round(L.pit * .09)), ext = L.h * .22;
          var len = Math.sqrt((x2 - x1) * (x2 - x1) + (y2 - y1) * (y2 - y1)) + 2 * ext, ang = Math.atan2(y2 - y1, x2 - x1);
          css(line, { display: 'block', left: x1 - Math.cos(ang) * ext, top: y1 - Math.sin(ang) * ext - t / 2, width: len, height: t, transform: 'rotate(' + ang + 'rad)' });
        } else line.style.display = 'none';
        preview();
      }
      /* náhled: nad deskou můj žeton, pod prstem sloupec a místo dopadu */
      function preview() {
        if (!L) return;
        var can = v.myTurn && !v.done, c = aim === null ? 3 : aim, free = can && aim !== null ? v.state.b[c].length : H;
        hand.style.opacity = can ? (aim === null ? '.92' : free < H ? '1' : '.25') : '0';
        hand.style.transform = 'translateX(' + (hx(c) - (L.h + 4) / 2) + 'px)';
        lane.style.opacity = can && aim !== null && free < H ? '1' : '0';
        css(lane, { left: hx(c) - L.pit / 2 + 1 });
        ghost.style.opacity = free < H ? '.6' : '0';
        if (free < H) css(ghost, { left: hx(c) - L.h / 2, top: hy(free) - L.h / 2 });
      }
      /* ---------- prst: drž a posouvej, pustíš = hod ---------- */
      var press = null, handled = 0;
      function colAt(e) { var b = rig.getBoundingClientRect(); return Math.max(0, Math.min(W - 1, Math.floor((e.clientX - b.left - L.pad) / L.pit))); }
      function inside(e) { var b = rig.getBoundingClientRect(), m = L.pit * .7; return e.clientX > b.left - m && e.clientX < b.right + m && e.clientY > b.top - m && e.clientY < b.top + L.rail + L.bh + m; }
      rig.addEventListener('pointerdown', function (e) {
        if (!L || press !== null || e.button > 0 || !e.target.closest('.c4-col')) return;
        press = e.pointerId; aim = colAt(e); preview();
        try { rig.setPointerCapture(e.pointerId); } catch (x) {}
      });
      rig.addEventListener('pointermove', function (e) { if (press !== e.pointerId) return; var n = inside(e) ? colAt(e) : null; if (n !== aim) { aim = n; preview(); } });
      rig.addEventListener('pointerup', function (e) {
        if (press !== e.pointerId) return;
        var n = inside(e) ? colAt(e) : null; press = null; handled = Date.now(); aim = null;
        if (n !== null) drop(n);
        preview();
      });
      rig.addEventListener('pointercancel', function (e) { if (press !== e.pointerId) return; press = null; aim = null; preview(); });
      /* klik po doteku už je vyřízený; samotný klik = klávesnice nebo čtečka */
      function click(c) { if (Date.now() - handled < 700) return; drop(c); }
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
      /* pád s gravitací a dvěma malými odskoky */
      function fall(disc, r) {
        if (still || !L) return 0;
        var dist = hy(r) - railY(); if (dist <= 0) return 0;
        var t1 = Math.round(150 + 24 * Math.sqrt(dist)), b1 = Math.min(L.h * .26, dist * .12), b2 = b1 * .25;
        var tb1 = Math.round(48 * Math.sqrt(b1)), tb2 = Math.round(48 * Math.sqrt(b2)), T = Math.min(790, Math.max(270, t1 + 2 * tb1 + 2 * tb2));
        var sum = t1 + 2 * tb1 + 2 * tb2, down = 'cubic-bezier(.33,0,.67,.33)', up = 'cubic-bezier(.33,.67,.67,1)';
        var y = function (px) { return 'translateY(' + px + 'px)'; }, at = function (ms) { return Math.min(1, ms / sum); };
        disc.animate([
          { transform: y(-dist), offset: 0, easing: down },
          { transform: y(0), offset: at(t1), easing: up },
          { transform: y(-b1), offset: at(t1 + tb1), easing: down },
          { transform: y(0), offset: at(t1 + 2 * tb1), easing: up },
          { transform: y(-b2), offset: at(t1 + 2 * tb1 + tb2), easing: down },
          { transform: y(0), offset: 1 }
        ], { duration: T });
        return T;
      }
      function paint() {
        var s = v.state, win = null, landed = 0;
        if (v.done && v.winner !== 'draw') win = winLine(s.b, v.winner);
        for (var c = 0; c < W; c++) for (var r = 0; r < H; r++) {
          var who = s.b[c][r] || null, hole = cells[c][r], disc = hole.firstChild;
          if (disc && disc.getAttribute('data-who') !== who) { hole.removeChild(disc); disc = null; }
          if (!who) continue;
          if (!disc) {
            disc = el('div', { class: 'c4-disc', 'data-who': who }, [el('span', 'c4-ring'), el('span', 'c4-mark')]);
            skin(disc, who, (L ? L.h : 40) + 4);
            hole.appendChild(disc);
            var fresh = shownN >= 0 || (seenN < s.n && who !== v.me && !v.done);
            if (fresh && s.last && s.last[0] === c && s.last[1] === r) landed = fall(disc, r);
          }
          var isWin = win && win.some(function (x) { return x[0] === c && x[1] === r; });
          var isLast = !win && s.last && s.last[0] === c && s.last[1] === r;
          var ring = disc.querySelector('.c4-ring');
          ring.style.display = isWin ? 'block' : 'none';
          ring.style.boxShadow = 'inset 0 0 0 ' + Math.max(2, Math.round((L ? L.h : 40) * .085)) + 'px #FBF5F0';
          disc.querySelector('.c4-mark').style.display = isLast ? 'block' : 'none';
          disc.style.opacity = win && !isWin ? '.42' : '1';
        }
        deco();
        if (win && !wonShown) {
          wonShown = true;
          if (!still) try {
            win.forEach(function (x, k) { var d = cells[x[0]][x[1]].firstChild; if (d) d.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.17)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 420, delay: landed + k * 90 }); });
            lineIn.animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: 240, delay: landed + 120, easing: 'cubic-bezier(.3,.7,.3,1)', fill: 'backwards' });
          } catch (e) {}
        }
        shownN = s.n; var sn = s.n; clearTimeout(seenT); seenT = setTimeout(function () { writeSeen(sn); }, 1600);
      }
      layout(); paint();
      var ro = null, onSize = function () { layout(); paint(); };
      if (window.ResizeObserver) { ro = new ResizeObserver(onSize); ro.observe(stage); } else window.addEventListener('resize', onSize);
      return { update: function (nv) { var was = v.done; v = nv; if (was !== v.done) layout(); paint(); }, destroy: function () { clearTimeout(seenT); if (ro) ro.disconnect(); else window.removeEventListener('resize', onSize); } };
    }
  });
})();
