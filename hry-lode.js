/* Lodě — Battleship pro TukGames (viz hry/SPEC.md)
   state = { phase:'rozm'|'boj', first:'teri'|'miki', ready:{teri,miki}, ships:{teri:null|[ship],miki:null|[ship]},
             shots:[{w,x,y,r,l?}] }       ship = {x,y,l,h}  (h=1 vodorovně), r: 0 voda, 1 zásah, 2 zásah+potopena (l = délka) */
(function () {
  var N = 10, FLEET = [5, 4, 3, 3, 2], TOTAL = 17, LET = 'ABCDEFGHIJ';
  var FLAME = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M12 1.500C12.900 5.800 18.200 7.600 18.200 13.700a6.200 6.200 0 0 1-12.400 0c0-3.200 1.900-4.600 3.200-6.800 1 1.900 1.800 2 2.100 3.200C12.200 7.100 11.300 4 12 1.500z" fill="#E4572E"/><path d="M12 22.300a3.600 3.600 0 0 1-3.600-3.600c0-2.100 2-3.100 3.600-5.300 1.600 2.200 3.600 3.200 3.600 5.300a3.600 3.600 0 0 1-3.600 3.600z" fill="#F8C24D"/></svg>';

  function cname(x, y) { return LET.charAt(x) + (y + 1); }
  function cellsOf(s) { var a = []; for (var i = 0; i < s.l; i++) a.push(s.h ? [s.x + i, s.y] : [s.x, s.y + i]); return a; }
  function fits(s) { return s.x >= 0 && s.y >= 0 && (s.h ? (s.x + s.l <= N && s.y < N) : (s.y + s.l <= N && s.x < N)); }
  function cp(s) { return { x: s.x, y: s.y, l: s.l, h: s.h ? 1 : 0 }; }
  function occ(list, skip) { var o = {}; list.forEach(function (s, i) { if (i !== skip) cellsOf(s).forEach(function (c) { o[c[0] + ',' + c[1]] = 1; }); }); return o; }
  function collides(list, i, s) { var o = occ(list, i); return cellsOf(s).some(function (c) { return o[c[0] + ',' + c[1]]; }); }
  function randomFleet() {
    for (var tries = 0; tries < 50; tries++) {
      var out = [], ok = true;
      for (var k = 0; k < FLEET.length && ok; k++) {
        var placed = false;
        for (var t = 0; t < 200 && !placed; t++) {
          var h = Math.random() < 0.5 ? 1 : 0, l = FLEET[k];
          var s = { x: Math.floor(Math.random() * (h ? N - l + 1 : N)), y: Math.floor(Math.random() * (h ? N : N - l + 1)), l: l, h: h };
          if (!collides(out.concat([s]), out.length, s)) { out.push(s); placed = true; }
        }
        if (!placed) ok = false;
      }
      if (ok) return out;
    }
    return FLEET.map(function (l, i) { return { x: 0, y: i * 2, l: l, h: 1 }; });
  }
  function validFleet(a) {
    if (!Array.isArray(a) || a.length !== FLEET.length) return false;
    var ls = a.map(function (s) { return s && s.l; }).sort().join(), want = FLEET.slice().sort().join();
    if (ls !== want) return false;
    for (var i = 0; i < a.length; i++) { if (!fits(a[i]) || collides(a, i, a[i])) return false; }
    return true;
  }
  function sunkOf(ships, list) {
    var set = {}; list.forEach(function (e) { set[e.x + ',' + e.y] = 1; });
    var r = []; ships.forEach(function (s, i) { if (cellsOf(s).every(function (c) { return set[c[0] + ',' + c[1]]; })) r.push(i); });
    return r;
  }
  function shipIndexAt(ships, x, y) { for (var i = 0; i < ships.length; i++) if (cellsOf(ships[i]).some(function (c) { return c[0] === x && c[1] === y; })) return i; return -1; }
  function fem(r) { return r === 'teri'; }
  function gen(r) { return r === 'teri' ? 'Teri' : 'Mikiho'; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var CSS = [
    '.lo-root{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:Inter,system-ui,sans-serif;color:#2B1E22;-webkit-user-select:none;user-select:none}',
    '.lo-root *{box-sizing:border-box}',
    '.lo-board{position:absolute;overflow:hidden;border-radius:12px;border:1px solid #C3D8E2;background-color:#DDEBF1;background-image:linear-gradient(to right,rgba(96,140,168,.26) 1px,transparent 1px),linear-gradient(to bottom,rgba(96,140,168,.26) 1px,transparent 1px),linear-gradient(180deg,#E7F1F5,#D3E5EE);background-size:10% 100%,100% 10%,100% 100%;box-shadow:0 10px 22px -16px rgba(43,30,34,.55)}',
    '.lo-layer{position:absolute;inset:0;pointer-events:none}',
    '.lo-ship{position:absolute;transition:left .17s ease,top .17s ease,width .17s ease,height .17s ease,opacity .2s}',
    '.lo-ship.drag{transition:none;z-index:5;filter:drop-shadow(0 7px 7px rgba(43,30,34,.38))}',
    '.lo-hull{position:absolute;inset:calc(var(--c)*.1);border-radius:calc(var(--c)*.42);background-color:#41485F;background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.55) 0 10%,transparent 11%),linear-gradient(#515A78,#383E55);box-shadow:inset 0 calc(var(--c)*-.09) 0 rgba(0,0,0,.2)}',
    '.lo-ship.bad .lo-hull{background-color:#B0434F;background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.55) 0 10%,transparent 11%),linear-gradient(#DB7480,#B0434F)}',
    '.lo-ship.sunk .lo-hull{box-shadow:inset 0 0 0 2px #E4572E,inset 0 calc(var(--c)*-.09) 0 rgba(0,0,0,.25)}',
    '.lo-ship.reveal .lo-hull{opacity:.5}',
    '.lo-ship.shake{animation:loShake .28s}',
    '@keyframes loShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '.lo-mark{position:absolute;width:10%;height:10%;display:flex;align-items:center;justify-content:center}',
    '.lo-miss{width:24%;height:24%;border-radius:50%;background:#6F9AB5;box-shadow:0 0 0 calc(var(--c)*.1) rgba(111,154,181,.22)}',
    '.lo-hit{width:78%;height:78%;filter:drop-shadow(0 1px 2px rgba(120,30,10,.45))}',
    '.lo-lab{position:absolute;display:flex;align-items:center;justify-content:center;pointer-events:none}',
    '.lo-lab span{font:700 8px/1 Inter,sans-serif;letter-spacing:.05em;text-transform:uppercase;color:#fff;background:rgba(43,30,34,.82);padding:3px 3px;border-radius:7px;white-space:nowrap}',
    '.lo-lab.v span{writing-mode:vertical-rl;padding:3px 3px}',
    '.lo-aimring{position:absolute;width:10%;height:10%;border:2px solid #BE4668;border-radius:50%;background:rgba(190,70,104,.14);animation:loPulse 1.2s ease-in-out infinite}',
    '.lo-aimring::before,.lo-aimring::after{content:"";position:absolute;background:#BE4668;left:50%;top:50%}',
    '.lo-aimring::before{width:140%;height:2px;margin:-1px 0 0 -70%}',
    '.lo-aimring::after{height:140%;width:2px;margin:-70% 0 0 -1px}',
    '.lo-band{position:absolute;background:rgba(190,70,104,.09)}',
    '@keyframes loPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}',
    '.lo-ax{position:absolute;font:600 10px/1 Inter,sans-serif;color:#6E595F;display:flex;align-items:center;justify-content:center}',
    '.lo-seg{display:flex;background:#F1E6E0;border-radius:14px;padding:3px;gap:3px}',
    '.lo-seg button{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 0;text-align:center;height:36px;line-height:36px;padding:0 6px;border-radius:11px;font:600 14px/36px Inter,sans-serif;color:#6E595F}',
    '.lo-seg button.on{background:#fff;color:#2B1E22;box-shadow:0 1px 4px rgba(43,30,34,.14)}',
    '.lo-head{display:flex;align-items:center;gap:8px;height:22px;width:100%}',
    '.lo-cap{flex:1 1 0;min-width:0;font:600 13px/1 Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.lo-fleet{display:flex;gap:6px;flex:none}',
    '.lo-fl{display:flex;gap:1px;position:relative}',
    '.lo-fl i{display:block;width:5px;height:9px;border-radius:2px;background:#41485F}',
    '.lo-fl.dead i{background:#CDBCC1}',
    '.lo-fl.dead::after{content:"";position:absolute;left:-2px;right:-2px;top:50%;height:2px;margin-top:-1px;background:#BE4668;transform:rotate(-9deg);border-radius:2px}',
    '.lo-bar{display:flex;align-items:center;gap:10px;min-height:48px}',
    '.lo-info{flex:1 1 0;min-width:0;font:500 13px/1.3 Inter,sans-serif;color:#6E595F}',
    '.lo-info b{color:#2B1E22;font-weight:600}',
    '.lo-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border-radius:16px;background:#BE4668;color:#fff;font:600 15px Inter,sans-serif;text-align:center;white-space:nowrap;transition:opacity .15s,transform .1s}',
    '.lo-btn:active{transform:scale(.97)}',
    '.lo-btn.ghost{background:#fff;color:#8F2F4C;border:1px solid #EFE2DC}',
    '.lo-btn[disabled]{opacity:.42;pointer-events:none}',
    '.lo-dots span{display:inline-block;animation:loDot 1.2s infinite;opacity:.25}',
    '.lo-dots span:nth-child(2){animation-delay:.2s}.lo-dots span:nth-child(3){animation-delay:.4s}',
    '@keyframes loDot{0%,100%{opacity:.25}50%{opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.lo-aimring{animation:none}}'
  ].join('\n');

  TukGames.register({
    id: 'lode', name: 'Lodě', icon: '🚢',
    blurb: 'Rozmísti flotilu a potop tu soupeřovu.',
    rules: 'Každý si tajně rozmístí 5 lodí (5, 4, 3, 3, 2) na moře 10×10. Lodě se smí dotýkat.\nStřídáte se ve střelbě: ťukni na políčko a potvrď „Vypálit“.\nZásah znamená další výstřel, voda předá tah.\nVyhrává, kdo první potopí všechny soupeřovy lodě.',
    create: function (ctx0) { return { phase: 'rozm', first: ctx0.first, ready: { teri: false, miki: false }, ships: { teri: null, miki: null }, shots: [] }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, me = v.me, ot = v.other, gid = v.id;
      var destroyed = false, timers = [];
      var DRAFT = 'tuk:lode:draft:' + gid + ':' + me, SEEN = 'tuk:lode:seen:' + gid + ':' + me;
      function later(fn, ms) { var t = setTimeout(function () { if (!destroyed) fn(); }, ms); timers.push(t); return t; }

      var style = el('style', { text: CSS }); stage.appendChild(style);
      var root = el('div', { class: 'lo-root' }); stage.appendChild(root);
      var cur = null, kind = null, SZ = { W: 0, H: 0 };

      /* ---------- moře (jedna deska) ---------- */
      function makeSea() {
        var wrap = el('div', { style: 'position:relative;flex:none' });
        var board = el('div', { class: 'lo-board' });
        var shipL = el('div', { class: 'lo-layer' }), markL = el('div', { class: 'lo-layer' }), lblL = el('div', { class: 'lo-layer' }), aimL = el('div', { class: 'lo-layer' });
        [shipL, markL, lblL, aimL].forEach(function (l) { board.appendChild(l); });
        var axes = el('div', { style: 'position:absolute;inset:0;pointer-events:none' });
        wrap.appendChild(axes); wrap.appendChild(board);
        var sea = { wrap: wrap, board: board, ships: {}, marks: {}, inited: false, S: 0, L: 0, aim: null };
        sea.setSize = function (S) {
          if (S === sea.S) return; sea.S = S;
          var L = S < 260 ? 14 : 18; sea.L = L; var B = S - L, c = B / N;
          wrap.style.width = S + 'px'; wrap.style.height = S + 'px'; wrap.style.setProperty('--c', c + 'px');
          board.style.left = L + 'px'; board.style.top = L + 'px'; board.style.width = B + 'px'; board.style.height = B + 'px';
          axes.textContent = '';
          for (var i = 0; i < N; i++) {
            axes.appendChild(el('div', { class: 'lo-ax', style: 'left:' + (L + c * i) + 'px;top:0;width:' + c + 'px;height:' + L + 'px', text: LET.charAt(i) }));
            axes.appendChild(el('div', { class: 'lo-ax', style: 'top:' + (L + c * i) + 'px;left:0;height:' + c + 'px;width:' + L + 'px', text: String(i + 1) }));
          }
        };
        function box(e, s) { e.style.left = s.x * 10 + '%'; e.style.top = s.y * 10 + '%'; e.style.width = (s.h ? s.l : 1) * 10 + '%'; e.style.height = (s.h ? 1 : s.l) * 10 + '%'; }
        sea.setShips = function (items) {
          var keep = {};
          items.forEach(function (it) {
            keep[it.key] = 1; var rec = sea.ships[it.key];
            if (!rec) {
              rec = { el: el('div', {}, [el('div', { class: 'lo-hull' })]), lab: null }; shipL.appendChild(rec.el); sea.ships[it.key] = rec;
              if (sea.inited && it.fade) rec.el.animate([{ opacity: 0, transform: 'scale(.88)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 380, easing: 'ease-out' });
            }
            var cls = 'lo-ship ' + (it.cls || ''); if (rec.el.className !== cls) rec.el.className = cls;
            box(rec.el, it.s);
            rec.el.firstChild.style.backgroundSize = (it.s.h ? (100 / it.s.l) + '% 100%,100% 100%' : '100% ' + (100 / it.s.l) + '%,100% 100%');
            if (it.label) {
              if (!rec.lab) { rec.lab = el('div', { class: 'lo-lab' + (it.s.h ? '' : ' v') }, [el('span', { text: it.label })]); lblL.appendChild(rec.lab); }
              box(rec.lab, it.s); rec.lab.className = 'lo-lab' + (it.s.h ? '' : ' v');
            } else if (rec.lab) { rec.lab.remove(); rec.lab = null; }
          });
          Object.keys(sea.ships).forEach(function (k) { if (!keep[k]) { sea.ships[k].el.remove(); if (sea.ships[k].lab) sea.ships[k].lab.remove(); delete sea.ships[k]; } });
        };
        sea.syncMarks = function (want) {
          Object.keys(sea.marks).forEach(function (k) { if (want[k] !== sea.marks[k].t) { sea.marks[k].el.remove(); delete sea.marks[k]; } });
          Object.keys(want).forEach(function (k) {
            if (sea.marks[k]) return;
            var x = k % N, y = Math.floor(k / N), t = want[k];
            var m = el('div', { class: 'lo-mark', 'data-x': x, 'data-y': y, 'data-m': t, style: 'left:' + x * 10 + '%;top:' + y * 10 + '%' });
            var inner = el('div', { class: t === 'h' ? 'lo-hit' : 'lo-miss' }); if (t === 'h') inner.innerHTML = FLAME;
            m.appendChild(inner); markL.appendChild(m); sea.marks[k] = { t: t, el: m };
            if (sea.inited) {
              if (t === 'h') inner.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .55 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
              else {
                inner.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
                var ring = el('div', { style: 'position:absolute;inset:8%;border-radius:50%;border:2px solid rgba(111,154,181,.7);pointer-events:none' }); m.appendChild(ring);
                ring.animate([{ transform: 'scale(.3)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = function () { ring.remove(); };
              }
            }
          });
        };
        sea.setAim = function (a) {
          if (!a) { if (sea.aim) { sea.aim.remove(); sea.aim = null; } sea.aimXY = null; return; }
          if (!sea.aim) { sea.aim = el('div', { class: 'lo-layer' }, [el('div', { class: 'lo-band', style: 'left:0;width:100%;height:10%' }), el('div', { class: 'lo-band', style: 'top:0;height:100%;width:10%' }), el('div', { class: 'lo-aimring' })]); aimL.appendChild(sea.aim); }
          var k = a.x + ',' + a.y; if (sea.aimXY === k) return; sea.aimXY = k;
          var ch = sea.aim.children; ch[0].style.top = a.y * 10 + '%'; ch[1].style.left = a.x * 10 + '%'; ch[2].style.left = a.x * 10 + '%'; ch[2].style.top = a.y * 10 + '%';
        };
        sea.shake = function () { board.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 300 }); };
        sea.cellAt = function (e, clamp) {
          var r = board.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
          if (clamp) return { x: Math.min(N - 1, Math.max(0, x)), y: Math.min(N - 1, Math.max(0, y)) };
          if (x < 0 || y < 0 || x >= N || y >= N) return null; return { x: x, y: y };
        };
        return sea;
      }
      function fleetPaint(host, sunkLens) {
        var key = sunkLens.slice().sort().join(); if (host._k === key) return; host._k = key; host.textContent = '';
        var rem = sunkLens.slice();
        FLEET.forEach(function (l) {
          var idx = rem.indexOf(l), dead = idx >= 0; if (dead) rem.splice(idx, 1);
          var p = el('div', { class: 'lo-fl' + (dead ? ' dead' : '') }); for (var i = 0; i < l; i++) p.appendChild(el('i')); host.appendChild(p);
        });
        host.setAttribute('aria-label', 'Zbývá ' + (FLEET.length - sunkLens.length) + ' z 5 lodí');
      }

      /* ---------- fáze 1: rozmístění ---------- */
      function buildPlace() {
        var draft = null, drag = null, locked = false, hintT = 0;
        var saved = lsGet(DRAFT);
        if (saved) { try { var d = JSON.parse(saved); if (validFleet(d)) draft = d.map(cp); } catch (e) {} }
        if (!draft) { draft = randomFleet(); lsSet(DRAFT, JSON.stringify(draft)); }
        var hint = el('div', { style: 'font:500 13px/1.35 Inter,sans-serif;color:#6E595F;text-align:center;min-height:36px;padding:0 8px;display:flex;align-items:center;justify-content:center', text: 'Rozmísti lodě. Táhni lodí, ťuknutím ji otočíš.' });
        var sea = makeSea(); sea.board.style.touchAction = 'none';
        var rnd = el('button', { class: 'lo-btn ghost', 'data-act': 'random', style: 'flex:1 1 0', text: 'Náhodně' });
        var done = el('button', { class: 'lo-btn', 'data-act': 'ready', style: 'flex:1 1 0', text: 'Hotovo' });
        var bar = el('div', { class: 'lo-bar', style: 'gap:12px' }, [rnd, done]);
        root.appendChild(hint); root.appendChild(sea.wrap); root.appendChild(bar);
        function say(t, bad) { hint.textContent = t; hint.style.color = bad ? '#B0434F' : '#6E595F'; clearTimeout(hintT); if (bad) hintT = later(function () { say('Rozmísti lodě. Táhni lodí, ťuknutím ji otočíš.'); }, 1800); }
        function paintDraft() {
          sea.setShips(draft.map(function (s, i) {
            if (drag && drag.i === i && drag.moved) return { key: 'p' + i, s: drag.cur, cls: 'drag' + (drag.bad ? ' bad' : '') };
            return { key: 'p' + i, s: s, cls: '' };
          })); sea.inited = true;
        }
        function save() { lsSet(DRAFT, JSON.stringify(draft)); }
        function bump(i) { var r = sea.ships['p' + i]; if (r) { r.el.classList.remove('shake'); void r.el.offsetWidth; r.el.classList.add('shake'); } }
        function tryRotate(i, c) {
          var s = draft[i], k = s.h ? c.x - s.x : c.y - s.y, nh = s.h ? 0 : 1;
          var cands = [{ x: nh ? c.x - k : c.x, y: nh ? c.y : c.y - k, l: s.l, h: nh }, { x: s.x, y: s.y, l: s.l, h: nh }];
          for (var j = 0; j < cands.length; j++) {
            var n = cands[j], w = n.h ? n.l : 1, hh = n.h ? 1 : n.l;
            n.x = Math.min(Math.max(n.x, 0), N - w); n.y = Math.min(Math.max(n.y, 0), N - hh);
            if (!collides(draft, i, n)) { draft[i] = n; save(); api.haptic(8); paintDraft(); return true; }
          }
          bump(i); api.haptic(20); say('Tady se loď otočit nedá.', true); return false;
        }
        var bd = sea.board;
        bd.addEventListener('pointerdown', function (e) {
          if (locked || drag) return; var c = sea.cellAt(e); if (!c) return; var i = shipIndexAt(draft, c.x, c.y); if (i < 0) return;
          e.preventDefault(); try { bd.setPointerCapture(e.pointerId); } catch (x) {}
          drag = { i: i, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, gx: c.x - draft[i].x, gy: c.y - draft[i].y, cur: cp(draft[i]), bad: false, c: c };
        });
        bd.addEventListener('pointermove', function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
          drag.moved = true; var c = sea.cellAt(e, true), s = draft[drag.i], w = s.h ? s.l : 1, hh = s.h ? 1 : s.l;
          var n = { x: Math.min(Math.max(c.x - drag.gx, 0), N - w), y: Math.min(Math.max(c.y - drag.gy, 0), N - hh), l: s.l, h: s.h };
          drag.cur = n; drag.bad = collides(draft, drag.i, n); paintDraft();
        });
        function release(e, cancel) {
          if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; try { bd.releasePointerCapture(e.pointerId); } catch (x) {}
          if (!d.moved) { if (!cancel) tryRotate(d.i, d.c); return; }
          if (cancel) { paintDraft(); return; }
          if (d.bad) { paintDraft(); bump(d.i); api.haptic(20); say('Tam je obsazeno, loď se vrátila.', true); return; }
          draft[d.i] = d.cur; save(); api.haptic(6); paintDraft();
        }
        bd.addEventListener('pointerup', function (e) { release(e, false); });
        bd.addEventListener('pointercancel', function (e) { release(e, true); });
        rnd.addEventListener('click', function () { if (locked) return; draft = randomFleet(); save(); api.haptic(8); say('Rozmísti lodě. Táhni lodí, ťuknutím ji otočíš.'); paintDraft(); });
        done.addEventListener('click', function () {
          if (locked || !validFleet(draft)) return; locked = true; done.setAttribute('disabled', ''); rnd.setAttribute('disabled', ''); api.haptic(12);
          var mine = draft.map(cp);
          api.commit(function (s, vw) {
            if (s.phase !== 'rozm' || s.ready[vw.me] || !validFleet(mine)) return null;
            s.ships[vw.me] = mine.map(cp); s.ready[vw.me] = true;
            var nm = vw.names[vw.me], ready = nm + (fem(vw.me) ? ' je připravená' : ' je připravený');
            if (s.ready[vw.other]) { s.phase = 'boj'; return { turn: s.first, push: ready + ', boj začíná' + (s.first === vw.other ? ' — střílíš první!' : '. ' + nm + ' střílí první.') }; }
            return { turn: 'both', push: ready + ', rozmísti lodě' };
          }).then(function (r) { if (r) lsDel(DRAFT); else if (!destroyed) { locked = false; done.removeAttribute('disabled'); rnd.removeAttribute('disabled'); say('Nepovedlo se, zkus to znovu.', true); } },
            function () { if (!destroyed) { locked = false; done.removeAttribute('disabled'); rnd.removeAttribute('disabled'); } });
        });
        paintDraft();
        return {
          layout: function (W, H) { var S = Math.floor(Math.max(180, Math.min(W - 24, H - 36 - 48 - 24, 520))); sea.setSize(S); bar.style.width = Math.min(S, 360) + 'px'; hint.style.width = S + 'px'; },
          paint: function () {}, destroy: function () { clearTimeout(hintT); }
        };
      }

      /* ---------- čekání na soupeře ---------- */
      function buildWait() {
        var sea = makeSea(), name = v.names[ot];
        var msg = el('div', { style: 'font:500 14px/1.4 Inter,sans-serif;color:#6E595F;text-align:center;min-height:40px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px' }, [
          el('div', { style: 'color:#4E8F6B;font-weight:600', text: 'Hotovo, lodě jsou v pozici.' }),
          el('div', { class: 'lo-dots' }, ['Čekáš, až ' + name + ' rozmístí lodě', el('span', { text: '.' }), el('span', { text: '.' }), el('span', { text: '.' })])
        ]);
        root.appendChild(msg); root.appendChild(sea.wrap);
        return {
          layout: function (W, H) { sea.setSize(Math.floor(Math.max(180, Math.min(W - 24, H - 40 - 16, 460)))); },
          paint: function () { var mine = v.state.ships[me] || []; sea.setShips(mine.map(function (s, i) { return { key: 'w' + i, s: s, cls: '' }; })); sea.inited = true; },
          destroy: function () {}
        };
      }

      /* ---------- fáze 2: boj ---------- */
      function buildBoj() {
        var enemy = makeSea(), mine = makeSea(), pumping = false, replayed = false, flash = null, flashT = 0, aim = null, firing = false;
        var viewName = 'enemy', wide = false, inited = false, mineCount = 0, S0 = v.state.shots, autoT = 0;
        /* kolik tahů soupeře už jsem viděl */
        var lastMine = -1; S0.forEach(function (e, i) { if (e.w === me) lastMine = i; });
        var seen = parseInt(lsGet(SEEN) || '0', 10) || 0;
        var rev = Math.min(S0.length, Math.max(seen, lastMine + 1));

        function mkHead(txt) { var cap = el('div', { class: 'lo-cap', text: txt }), fl = el('div', { class: 'lo-fleet' }); return { root: el('div', { class: 'lo-head' }, [cap, fl]), cap: cap, fl: fl }; }
        var hE = mkHead('Střílím · moře ' + gen(ot)), hM = mkHead('Moje moře');
        var pE = el('div', { 'data-panel': 'enemy', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hE.root, enemy.wrap]);
        var pM = el('div', { 'data-panel': 'mine', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hM.root, mine.wrap]);
        enemy.board.setAttribute('data-sea', 'enemy'); mine.board.setAttribute('data-sea', 'mine'); enemy.board.style.touchAction = 'manipulation';
        var segE = el('button', { 'data-view': 'enemy', text: 'Střílím' }), segM = el('button', { 'data-view': 'mine', text: 'Moje moře' });
        var seg = el('div', { class: 'lo-seg' }, [segE, segM]);
        var row = el('div', { style: 'display:flex;gap:16px;align-items:flex-start;justify-content:center' }, [pE, pM]);
        var info = el('div', { class: 'lo-info', 'data-info': '' });
        var fire = el('button', { class: 'lo-btn', 'data-act': 'fire', text: 'Vypálit' });
        var bar = el('div', { class: 'lo-bar' }, [info, fire]);
        root.appendChild(seg); root.appendChild(row); root.appendChild(bar);

        function setView(n) { viewName = n; applyView(); }
        function applyView() {
          segE.className = viewName === 'enemy' ? 'on' : ''; segM.className = viewName === 'mine' ? 'on' : '';
          pE.style.display = (wide || viewName === 'enemy') ? '' : 'none'; pM.style.display = (wide || viewName === 'mine') ? '' : 'none';
          seg.style.display = wide ? 'none' : ''; hE.root.style.display = ''; refreshUI();
        }
        segE.addEventListener('click', function () { setView('enemy'); }); segM.addEventListener('click', function () { setView('mine'); });

        function setFlash(t, ms) { flash = { t: t, until: Date.now() + (ms || 3200) }; clearTimeout(flashT); flashT = later(refreshUI, (ms || 3200) + 30); refreshUI(); }
        function describeTheirs(e) {
          var nm = v.names[ot], who = nm + (fem(ot) ? ' střílela' : ' střílel') + ' na ' + cname(e.x, e.y) + ': ';
          if (e.r === 2) return '<b>' + nm + (fem(ot) ? ' potopila' : ' potopil') + ' tvou loď (' + e.l + ')!</b>';
          return who + (e.r ? '<b>zásah!</b>' : 'voda');
        }
        function canFire() { return v.myTurn && !v.done && v.state.phase === 'boj' && !firing && !pumping; }
        function refreshUI() {
          if (destroyed) return; var h, f = flash && flash.until > Date.now() ? flash.t : null;
          if (v.done) h = 'Konec hry. Obě flotily jsou odhaleny.';
          else if (pumping) h = flash ? flash.t : 'Přehrávám tahy ' + v.names[ot] + '…';
          else if (f) h = f;
          else if (!v.myTurn) h = 'Hraje ' + v.names[ot] + '…';
          else if (aim) h = 'Zaměřeno: <b>' + cname(aim.x, aim.y) + '</b>';
          else h = 'Jsi na tahu. Ťukni na políčko a zamiř.';
          if (info._h !== h) { info._h = h; info.innerHTML = h; }
          var showBtn = wide || viewName === 'enemy';
          fire.style.display = showBtn && !v.done ? '' : 'none';
          if (canFire() && aim) fire.removeAttribute('disabled'); else fire.setAttribute('disabled', '');
          if (v.myTurn && !v.done) { fire.textContent = aim ? 'Vypálit ' + cname(aim.x, aim.y) : 'Vypálit'; } else fire.textContent = 'Vypálit';
        }

        /* mířit a pálit */
        enemy.board.addEventListener('click', function (e) {
          if (v.done) return;
          if (!v.myTurn) { setFlash('Teď hraje ' + v.names[ot] + '.', 1800); return; }
          if (pumping || firing) return;
          var c = enemy.cellAt(e); if (!c) return;
          var dup = v.state.shots.some(function (s) { return s.w === me && s.x === c.x && s.y === c.y; });
          if (dup) { setFlash('Sem už ' + (fem(me) ? 'jsi střílela' : 'jsi střílel') + '.', 1800); return; }
          aim = c; api.haptic(5); enemy.setAim(aim); refreshUI();
        });
        fire.addEventListener('click', function () {
          if (!canFire() || !aim) return; var a = aim; aim = null; firing = true; enemy.setAim(null); api.haptic(15); refreshUI();
          api.commit(function (s, vw) {
            if (s.phase !== 'boj' || vw.turn !== vw.me) return null;
            if (a.x < 0 || a.y < 0 || a.x >= N || a.y >= N) return null;
            if (s.shots.some(function (e) { return e.w === vw.me && e.x === a.x && e.y === a.y; })) return null;
            var ens = s.ships[vw.other]; if (!ens) return null;
            var e = { w: vw.me, x: a.x, y: a.y, r: 0 }, i = shipIndexAt(ens, a.x, a.y), mineBefore = s.shots.filter(function (q) { return q.w === vw.me; });
            var nm = vw.names[vw.me], f = fem(vw.me);
            if (i >= 0) {
              e.r = 1; var all = mineBefore.concat([e]);
              if (sunkOf(ens, all).indexOf(i) >= 0) { e.r = 2; e.l = ens[i].l; }
            }
            s.shots.push(e);
            if (e.r && sunkOf(ens, mineBefore.concat([e])).length === FLEET.length) return { turn: vw.other, winner: vw.me, push: nm + (f ? ' potopila' : ' potopil') + ' tvou poslední loď. Konec hry.' };
            if (e.r) return { turn: vw.me, push: '-' };
            /* voda: shrň, co se povedlo v téhle sérii */
            var run = []; for (var k = s.shots.length - 2; k >= 0 && s.shots[k].w === vw.me; k--) run.push(s.shots[k]);
            var sunk = run.filter(function (q) { return q.r === 2; }).map(function (q) { return q.l; });
            var text;
            if (sunk.length) text = nm + (f ? ' potopila' : ' potopil') + ' tvou loď (' + sunk.join(', ') + '), pak voda';
            else if (run.length) text = nm + (f ? ' trefila' : ' trefil') + ' tvou loď, pak voda';
            else text = nm + (f ? ' střílela' : ' střílel') + ': voda';
            return { turn: vw.other, push: text };
          }).then(function () { firing = false; refreshUI(); }, function () { firing = false; refreshUI(); });
        });

        /* přehrání tahů soupeře */
        function pump() {
          if (pumping) return; var shots = v.state.shots;
          if (rev > shots.length) rev = shots.length;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) { if (rev > seen) { seen = rev; lsSet(SEEN, String(seen)); } return; }
          pumping = true; replayed = true; if (viewName !== 'mine') setView('mine'); refreshUI();
          later(step, inited ? 350 : 700);
        }
        function step() {
          var shots = v.state.shots;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) {
            pumping = false; seen = rev; lsSet(SEEN, String(seen)); paint(); refreshUI();
            if (replayed) { replayed = false; if (v.myTurn && !v.done) autoT = later(function () { if (viewName === 'mine') setView('enemy'); }, 700); }
            return;
          }
          var e = shots[rev]; rev++; seen = rev; lsSet(SEEN, String(seen));
          paint();
          if (e.r) { mine.shake(); api.haptic(e.r === 2 ? 60 : 28); }
          setFlash(describeTheirs(e), 4000); pumping = true;
          later(step, e.r ? 1000 : 700);
        }

        function paint() {
          var s = v.state, shots = s.shots, ens = s.ships[ot] || [], mys = s.ships[me] || [];
          /* moře soupeře: jen moje střely + potopené (po konci vše) */
          var my = shots.filter(function (e) { return e.w === me; }), want = {};
          my.forEach(function (e) { want[e.y * N + e.x] = e.r ? 'h' : 'm'; });
          enemy.syncMarks(want);
          var sk = sunkOf(ens, my), items = [];
          ens.forEach(function (sh, i) { var sunk = sk.indexOf(i) >= 0; if (sunk) items.push({ key: 'e' + i, s: sh, cls: 'sunk', label: 'potopena', fade: true }); else if (v.done) items.push({ key: 'e' + i, s: sh, cls: 'reveal', fade: true }); });
          enemy.setShips(items);
          fleetPaint(hE.fl, sk.map(function (i) { return ens[i].l; }));
          if (!inited) mineCount = my.length;
          else if (my.length > mineCount) {
            var e = my[my.length - 1]; mineCount = my.length;
            if (e.r) { enemy.shake(); api.haptic(e.r === 2 ? 60 : 28); }
            setFlash(e.r === 2 ? '<b>Potopen' + (fem(me) ? 'a' : '') + ' loď (' + e.l + ')!</b> Střílej znovu.' : e.r ? '<b>Zásah!</b> Střílej znovu.' : 'Voda. Teď hraje ' + v.names[ot] + '.', 3200);
          }
          if (aim && (!v.myTurn || v.done || my.some(function (q) { return q.x === aim.x && q.y === aim.y; }))) { aim = null; }
          enemy.setAim(aim);
          /* moje moře: střely soupeře do rev */
          var theirs = shots.filter(function (e, i) { return e.w === ot && i < rev; }), want2 = {};
          theirs.forEach(function (e) { want2[e.y * N + e.x] = e.r ? 'h' : 'm'; });
          mine.syncMarks(want2);
          var sk2 = sunkOf(mys, theirs);
          mine.setShips(mys.map(function (sh, i) { var sunk = sk2.indexOf(i) >= 0; return { key: 'm' + i, s: sh, cls: sunk ? 'sunk' : '' }; }));
          fleetPaint(hM.fl, sk2.map(function (i) { return mys[i].l; }));
          enemy.inited = true; mine.inited = true; inited = true;
        }

        return {
          layout: function (W, H) {
            wide = W >= 600; var gap = 16, chrome = 22 + 6 + 48 + 8 * 2 + (wide ? 0 : 42 + 8);
            var S = wide ? Math.min((W - gap * 3) / 2, H - chrome, 560) : Math.min(W - 24, H - chrome, 520);
            S = Math.floor(Math.max(S, 170)); enemy.setSize(S); mine.setSize(S);
            pE.style.width = S + 'px'; pM.style.width = S + 'px';
            var bw = wide ? S * 2 + gap : S; bar.style.width = bw + 'px'; seg.style.width = Math.min(S, 360) + 'px';
            fire.style.minWidth = '132px'; applyView();
          },
          paint: function () { pump(); paint(); refreshUI(); },
          init: function () { if (rev < v.state.shots.length) viewName = 'mine'; },
          destroy: function () { clearTimeout(flashT); clearTimeout(autoT); }
        };
      }

      /* ---------- řízení ---------- */
      function kindOf(vw) { var s = vw.state; return s.phase === 'rozm' ? (s.ready[me] ? 'wait' : 'place') : 'boj'; }
      function ensure() {
        var k = kindOf(v);
        if (k !== kind) {
          if (cur && cur.destroy) cur.destroy();
          root.textContent = ''; kind = k;
          cur = k === 'place' ? buildPlace() : k === 'wait' ? buildWait() : buildBoj();
          if (cur.init) cur.init();
          if (SZ.W) cur.layout(SZ.W, SZ.H);
        }
      }
      function measure() { SZ.W = stage.clientWidth; SZ.H = stage.clientHeight; if (cur && SZ.W) { cur.layout(SZ.W, SZ.H); cur.paint(); } }
      var ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!destroyed) measure(); }); ro.observe(stage); }
      SZ.W = stage.clientWidth; SZ.H = stage.clientHeight;
      ensure(); cur.paint();
      if (!ro || !SZ.W) later(measure, 50);

      return {
        update: function (nv) { v = nv; ensure(); cur.paint(); },
        destroy: function () { destroyed = true; timers.forEach(clearTimeout); if (ro) ro.disconnect(); if (cur && cur.destroy) cur.destroy(); style.remove(); root.remove(); }
      };
    }
  });
})();
