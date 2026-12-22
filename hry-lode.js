/* Lodě — Battleship pro TukGames (viz hry/SPEC.md)
   state = { phase:'rozm'|'boj', first:'teri'|'miki', ready:{teri,miki}, ships:{teri:null|[ship],miki:null|[ship]},
             shots:[{w,x,y,r,l?}] }       ship = {x,y,l,h}  (h=1 vodorovně), r: 0 voda, 1 zásah, 2 zásah+potopena (l = délka) */
(function () {
  var N = 10, FLEET = [5, 4, 3, 3, 2], TOTAL = 17, LET = 'ABCDEFGHIJ';
  /* značky: zásah = červený kolík, potopená loď = tmavě růžový trup s křížky, voda = kruh vln */
  var SVG_HIT = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><circle cx="12" cy="12" r="8.6" fill="#D4503F" stroke="#FFF5EC" stroke-width="2"/><circle cx="9.3" cy="9.2" r="2.4" fill="#F4A58F" opacity=".85"/></svg>';
  var SVG_SUNK = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><path d="M7.5 7.5l9 9M16.5 7.5l-9 9" stroke="#FFF5EC" stroke-width="3" stroke-linecap="round" fill="none"/></svg>';
  var SVG_MISS = '<svg viewBox="0 0 24 24" width="100%" height="100%" aria-hidden="true"><circle cx="12" cy="12" r="6.2" fill="rgba(255,255,255,.55)" stroke="#6F9AB5" stroke-width="2"/><circle cx="12" cy="12" r="1.9" fill="#6F9AB5"/></svg>';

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

  function plural(n, a, b, c) { return n === 1 ? a : (n >= 2 && n <= 4 ? b : c); }
  /* otočení lodi: zkusí všechny polohy otočené lodi, které zahrnují ťuknuté políčko (nejdřív nejblíž), vždy uvnitř moře */
  function rotateFind(list, i, c) {
    var s = list[i], nh = s.h ? 0 : 1, w = nh ? s.l : 1, hh = nh ? 1 : s.l, best = null, bd = 1e9;
    for (var k = 0; k < s.l; k++) {
      var n = { x: nh ? c.x - k : c.x, y: nh ? c.y : c.y - k, l: s.l, h: nh };
      if (n.x < 0 || n.y < 0 || n.x + w > N || n.y + hh > N) continue;
      if (collides(list, i, n)) continue;
      var d = Math.abs(n.x - s.x) + Math.abs(n.y - s.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  var CSS = [
    '.lo-root{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:Inter,system-ui,sans-serif;color:#2B1E22;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.lo-root *{box-sizing:border-box}',
    '.lo-root>*{flex:none}',
    '.lo-board{position:absolute;overflow:hidden;border-radius:12px;border:1px solid #C3D8E2;background-color:#DDEBF1;background-image:linear-gradient(to right,rgba(96,140,168,.26) 1px,transparent 1px),linear-gradient(to bottom,rgba(96,140,168,.26) 1px,transparent 1px),linear-gradient(180deg,#E7F1F5,#D3E5EE);background-size:10% 100%,100% 10%,100% 100%;box-shadow:0 10px 22px -16px rgba(43,30,34,.55);transition:border-color .3s,box-shadow .3s}',
    '.lo-board.turn{border-color:#BE4668;box-shadow:0 0 0 2px rgba(190,70,104,.55),0 10px 22px -14px rgba(190,70,104,.6)}',
    '.lo-layer{position:absolute;inset:0;pointer-events:none}',
    '.lo-ship{position:absolute;transition:left .18s cubic-bezier(.2,.8,.3,1),top .18s cubic-bezier(.2,.8,.3,1),width .18s,height .18s,opacity .2s,transform .16s}',
    '.lo-ship.drag{transition:transform .14s;z-index:5;transform:scale(1.07);filter:drop-shadow(0 10px 9px rgba(43,30,34,.42))}',
    '.lo-hull{position:absolute;inset:calc(var(--c)*.1);border-radius:calc(var(--c)*.42);background-color:#41485F;background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.55) 0 10%,transparent 11%),linear-gradient(#515A78,#383E55);box-shadow:inset 0 calc(var(--c)*-.09) 0 rgba(0,0,0,.2)}',
    '.lo-ship.bad .lo-hull{background-color:#B0434F;background-image:radial-gradient(circle at 50% 50%,rgba(255,255,255,.55) 0 10%,transparent 11%),linear-gradient(#DB7480,#B0434F)}',
    '.lo-ship.sunk .lo-hull{background-image:linear-gradient(#A8405D,#742842);box-shadow:inset 0 0 0 2px rgba(255,245,236,.9)}',
    '.lo-ship.reveal .lo-hull{opacity:.5}',
    '.lo-ship.shake{animation:loShake .28s}',
    '@keyframes loShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '.lo-slot{position:absolute;border-radius:calc(var(--c)*.34);border:2px dashed #4E8F6B;background:rgba(78,143,107,.26);transition:left .09s,top .09s}',
    '.lo-slot.bad{border-color:#B0434F;background:rgba(176,67,79,.26)}',
    '.lo-mark{position:absolute;width:10%;height:10%;display:flex;align-items:center;justify-content:center}',
    '.lo-mark>.m{width:74%;height:74%}',
    '.lo-mark.last::after{content:"";position:absolute;inset:3%;border-radius:50%;border:2px solid #FFF5EC;box-shadow:0 0 0 1.5px rgba(43,30,34,.55)}',
    '.lo-mark[data-m=s]>.m{width:64%;height:64%}',
    '.lo-aimring{position:absolute;width:10%;height:10%;border:2px solid #BE4668;border-radius:50%;background:rgba(190,70,104,.14);animation:loPulse 1.2s ease-in-out infinite}',
    '.lo-aimring::before,.lo-aimring::after{content:"";position:absolute;background:#BE4668;left:50%;top:50%}',
    '.lo-aimring::before{width:140%;height:2px;margin:-1px 0 0 -70%}',
    '.lo-aimring::after{height:140%;width:2px;margin:-70% 0 0 -1px}',
    '.lo-band{position:absolute;background:rgba(190,70,104,.09)}',
    '@keyframes loPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.12)}}',
    '.lo-ax{position:absolute;font:600 11.5px/1 Inter,sans-serif;color:#6E595F;display:flex;align-items:center;justify-content:center}',
    '.lo-banner{position:absolute;left:50%;z-index:20;pointer-events:none;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#fff;border:1px solid #EFE2DC;box-shadow:0 10px 24px -10px rgba(43,30,34,.55);font:600 14px/1.1 Inter,sans-serif;color:#2B1E22;white-space:nowrap;max-width:96%}',
    '.lo-banner i{display:block;width:10px;height:10px;border-radius:50%;flex:none}',
    '.lo-seg{display:flex;background:#F1E6E0;border-radius:14px;padding:3px;gap:3px;flex:none}',
    '.lo-seg button{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 0;text-align:center;height:36px;line-height:36px;padding:0 6px;border-radius:11px;font:600 14px/36px Inter,sans-serif;color:#6E595F}',
    '.lo-seg button.on{background:#fff;color:#2B1E22;box-shadow:0 1px 4px rgba(43,30,34,.14)}',
    '.lo-head{display:flex;align-items:center;gap:8px;min-height:22px;width:100%}',
    '.lo-cap{flex:1 1 0;min-width:0;font:600 13px/1.1 Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.lo-card{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;row-gap:6px;min-height:42px;padding:7px 12px;border-radius:14px;background:#fff;border:1px solid #EFE2DC;flex:none;box-shadow:0 6px 16px -14px rgba(43,30,34,.5)}',
    '.lo-dot{width:10px;height:10px;border-radius:50%;flex:none;background:#BE4668;transition:background .2s}',
    '.lo-card[data-tone=wait] .lo-dot{background:#6F9AB5}.lo-card[data-tone=hit] .lo-dot{background:#D4503F}.lo-card[data-tone=miss] .lo-dot{background:#6F9AB5}.lo-card[data-tone=done] .lo-dot{background:#E8B23A}',
    '.lo-card[data-tone=hit]{background:#FFF1EA;border-color:#F0B9A6}',
    '.lo-card.pop{animation:loPop .45s cubic-bezier(.2,.9,.3,1.3)}',
    '@keyframes loPop{0%{transform:scale(.94)}60%{transform:scale(1.03)}100%{transform:scale(1)}}',
    '.lo-info{flex:1 1 90px;min-width:0;font:500 13.5px/1.25 Inter,sans-serif;color:#5A464C}',
    '.lo-info b{color:#2B1E22;font-weight:700}',
    '.lo-nocnt .lo-head .lo-fcnt{display:none}',
    '.lo-fw{display:flex;align-items:center;gap:8px;flex:none}',
    '.lo-fcap{display:none;font:600 12px/1 Inter,sans-serif;color:#6E595F}',
    '.lo-card.roomy .lo-fw{flex:1 0 100%;justify-content:space-between;padding-top:6px;border-top:1px solid #F1E6E0}',
    '.lo-card.roomy .lo-fcnt{font-size:13px}',
    '.lo-bar .lo-fcnt{display:none}.lo-bar .lo-fw{background:#F1E6E0;border-radius:12px;padding:9px 10px}',
    '.lo-fcnt{font:500 12px/1 Inter,sans-serif;color:#6E595F;white-space:nowrap}.lo-fcnt b{font-weight:700;color:#2B1E22;font-size:13px}',
    '.lo-fleet{display:flex;gap:7px;flex:none;align-items:center}',
    '.lo-fl{display:flex;gap:1px;position:relative}',
    '.lo-fl i{display:block;width:var(--p,7px);height:calc(var(--p,7px)*1.5);border-radius:calc(var(--p,7px)*.34);background:#41485F}',
    '.lo-fl.dead i{background:#E3CFD5}',
    '.lo-fl.dead::after{content:"";position:absolute;left:-2px;right:-2px;top:50%;height:2px;margin-top:-1px;background:#A8405D;transform:rotate(-12deg);border-radius:2px}',
    '.lo-bar{display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;flex:none}',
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
      function hap(ms) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; api.haptic(ms); }
      function later(fn, ms) { var t = setTimeout(function () { if (!destroyed) fn(); }, ms); timers.push(t); return t; }

      var style = el('style', { text: CSS }); stage.appendChild(style);
      var root = el('div', { class: 'lo-root' }); stage.appendChild(root);
      var cur = null, kind = null, SZ = { W: 0, H: 0 };

      /* ---------- moře (jedna deska) ---------- */
      function makeSea() {
        var wrap = el('div', { style: 'position:relative;flex:none' });
        var board = el('div', { class: 'lo-board' });
        var slotL = el('div', { class: 'lo-layer' }), shipL = el('div', { class: 'lo-layer' }), markL = el('div', { class: 'lo-layer' }), aimL = el('div', { class: 'lo-layer' });
        [slotL, shipL, markL, aimL].forEach(function (l) { board.appendChild(l); });
        var axes = el('div', { style: 'position:absolute;inset:0;pointer-events:none' });
        wrap.appendChild(axes); wrap.appendChild(board);
        var sea = { wrap: wrap, board: board, ships: {}, marks: {}, inited: false, quiet: false, S: 0, L: 0, B: 0, aim: null, slot: null, lastKey: null, bannerEl: null };
        sea.anim = function () { return sea.inited && !sea.quiet; };
        sea.setSize = function (S) {
          if (S === sea.S) return; sea.S = S;
          var L = S < 260 ? 14 : 18; sea.L = L; var B = S - L, c = B / N; sea.B = B;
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
            keep[it.key] = 1; var rec = sea.ships[it.key], fresh = false;
            if (!rec) {
              rec = { el: el('div', {}, [el('div', { class: 'lo-hull' })]), cls: '' }; shipL.appendChild(rec.el); sea.ships[it.key] = rec; fresh = true;
              if (sea.anim() && it.fade) rec.el.firstChild.animate([{ opacity: 0, transform: 'scale(1.18)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 420, easing: 'cubic-bezier(.2,.8,.3,1)' });
            }
            var cls = 'lo-ship ' + (it.cls || ''); if (rec.el.className !== cls) {
              var wasSunk = rec.el.classList.contains('sunk'); rec.el.className = cls;
              if (!fresh && !wasSunk && /sunk/.test(cls) && sea.anim()) rec.el.firstChild.animate([{ transform: 'scale(1.16)', filter: 'brightness(1.5)' }, { transform: 'scale(1)', filter: 'brightness(1)' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.3,1)' });
            }
            if (it.at) { rec.el.style.left = it.at.l + '%'; rec.el.style.top = it.at.t + '%'; rec.el.style.width = (it.s.h ? it.s.l : 1) * 10 + '%'; rec.el.style.height = (it.s.h ? 1 : it.s.l) * 10 + '%'; }
            else box(rec.el, it.s);
            rec.el.firstChild.style.backgroundSize = /sunk/.test(it.cls || '') ? '100% 100%' : (it.s.h ? (100 / it.s.l) + '% 100%,100% 100%' : '100% ' + (100 / it.s.l) + '%,100% 100%');
          });
          Object.keys(sea.ships).forEach(function (k) { if (!keep[k]) { sea.ships[k].el.remove(); delete sea.ships[k]; } });
        };
        sea.setSlot = function (s, bad) {
          if (!s) { if (sea.slot) { sea.slot.remove(); sea.slot = null; } return; }
          if (!sea.slot) { sea.slot = el('div', { class: 'lo-slot' }); slotL.appendChild(sea.slot); }
          box(sea.slot, s); sea.slot.className = 'lo-slot' + (bad ? ' bad' : '');
        };
        sea.syncMarks = function (want) {
          Object.keys(sea.marks).forEach(function (k) { if (want[k] !== sea.marks[k].t) { sea.marks[k].el.remove(); delete sea.marks[k]; } });
          Object.keys(want).forEach(function (k) {
            if (sea.marks[k]) return;
            var x = k % N, y = Math.floor(k / N), t = want[k];
            var m = el('div', { class: 'lo-mark', 'data-x': x, 'data-y': y, 'data-m': t, style: 'left:' + x * 10 + '%;top:' + y * 10 + '%' });
            var inner = el('div', { class: 'm' }); inner.innerHTML = t === 'h' ? SVG_HIT : t === 's' ? SVG_SUNK : SVG_MISS;
            m.appendChild(inner); markL.appendChild(m); sea.marks[k] = { t: t, el: m };
            if (sea.anim()) {
              if (t === 'h') {
                inner.animate([{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.3)', opacity: 1, offset: .55 }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' });
                var burst = el('div', { style: 'position:absolute;inset:6%;border-radius:50%;border:2px solid rgba(212,80,63,.8);pointer-events:none' }); m.appendChild(burst);
                burst.animate([{ transform: 'scale(.5)', opacity: .9 }, { transform: 'scale(1.9)', opacity: 0 }], { duration: 560, easing: 'ease-out' }).onfinish = function () { burst.remove(); };
              } else if (t === 's') inner.animate([{ transform: 'scale(.3) rotate(-40deg)', opacity: 0 }, { transform: 'scale(1) rotate(0)', opacity: 1 }], { duration: 300, easing: 'ease-out' });
              else {
                inner.animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], { duration: 260, easing: 'ease-out' });
                var ring = el('div', { style: 'position:absolute;inset:8%;border-radius:50%;border:2px solid rgba(111,154,181,.7);pointer-events:none' }); m.appendChild(ring);
                ring.animate([{ transform: 'scale(.3)', opacity: .9 }, { transform: 'scale(1.5)', opacity: 0 }], { duration: 650, easing: 'ease-out' }).onfinish = function () { ring.remove(); };
              }
            }
          });
        };
        sea.setLast = function (k) {
          if (sea.lastKey === k && (k === null || (sea.marks[k] && sea.marks[k].el.classList.contains('last')))) return;
          if (sea.lastKey !== null && sea.marks[sea.lastKey]) sea.marks[sea.lastKey].el.classList.remove('last');
          sea.lastKey = k; if (k !== null && sea.marks[k]) sea.marks[k].el.classList.add('last');
        };
        sea.setAim = function (a) {
          if (!a) { if (sea.aim) { sea.aim.remove(); sea.aim = null; } sea.aimXY = null; return; }
          if (!sea.aim) { sea.aim = el('div', { class: 'lo-layer' }, [el('div', { class: 'lo-band', style: 'left:0;width:100%;height:10%' }), el('div', { class: 'lo-band', style: 'top:0;height:100%;width:10%' }), el('div', { class: 'lo-aimring' })]); aimL.appendChild(sea.aim); }
          var k = a.x + ',' + a.y; if (sea.aimXY === k) return; sea.aimXY = k;
          var ch = sea.aim.children; ch[0].style.top = a.y * 10 + '%'; ch[1].style.left = a.x * 10 + '%'; ch[2].style.left = a.x * 10 + '%'; ch[2].style.top = a.y * 10 + '%';
        };
        /* hláška přímo na moři; nad/pod střelou, aby ji nezakryla */
        sea.banner = function (html, color, ms, cellY) {
          if (sea.bannerEl) { sea.bannerEl.remove(); sea.bannerEl = null; }
          var b = el('div', { class: 'lo-banner' }, [el('i', { style: 'background:' + color })]); var t = el('span'); t.innerHTML = html; b.appendChild(t);
          var top = (cellY !== undefined && cellY < 5) ? sea.L + sea.B * .66 : sea.L + sea.B * .14; b.style.top = top + 'px'; b.style.marginLeft = '0'; b.style.transform = 'translateX(-50%)';
          wrap.appendChild(b); sea.bannerEl = b;
          var a = b.animate([{ opacity: 0, transform: 'translateX(-50%) translateY(8px) scale(.9)' }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)', offset: .14 }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)', offset: .78 }, { opacity: 0, transform: 'translateX(-50%) translateY(-6px) scale(.98)' }], { duration: ms || 1800, easing: 'ease-out', fill: 'forwards' });
          a.onfinish = function () { if (sea.bannerEl === b) sea.bannerEl = null; b.remove(); };
        };
        sea.shake = function () { board.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'translateX(-3px)' }, { transform: 'translateX(0)' }], { duration: 300 }); };
        sea.cellAt = function (e, clamp) {
          var r = board.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
          if (clamp) return { x: Math.min(N - 1, Math.max(0, x)), y: Math.min(N - 1, Math.max(0, y)) };
          if (x < 0 || y < 0 || x >= N || y >= N) return null; return { x: x, y: y };
        };
        return sea;
      }
      /* ukazatel flotily: pět lodí ve skutečných délkách, potopené vyšedlé a přeškrtnuté */
      function mkFleet(capText) {
        var cap = el('span', { class: 'lo-fcap', text: capText }), cnt = el('span', { class: 'lo-fcnt' }), strip = el('div', { class: 'lo-fleet' });
        return { root: el('div', { class: 'lo-fw' }, [cnt, strip]), cap: cap, cnt: cnt, strip: strip, k: null };
      }
      function fleetPaint(f, sunkLens) {
        var key = sunkLens.slice().sort().join(); if (f.k === key) return; f.k = key; f.strip.textContent = '';
        var rem = sunkLens.slice();
        FLEET.forEach(function (l) {
          var idx = rem.indexOf(l), dead = idx >= 0; if (dead) rem.splice(idx, 1);
          var p = el('div', { class: 'lo-fl' + (dead ? ' dead' : '') }); for (var i = 0; i < l; i++) p.appendChild(el('i')); f.strip.appendChild(p);
        });
        var alive = FLEET.length - sunkLens.length;
        f.cnt.innerHTML = 'zbývá <b>' + alive + '</b> z ' + FLEET.length;
        f.root.setAttribute('aria-label', 'Zbývá ' + alive + ' z ' + FLEET.length + ' lodí');
      }

      /* ---------- fáze 1: rozmístění ---------- */
      function buildPlace() {
        var draft = null, drag = null, locked = false, hintT = 0, HINT = 'Přetáhni loď prstem, ťuknutím ji otočíš.';
        var saved = lsGet(DRAFT);
        if (saved) { try { var d = JSON.parse(saved); if (validFleet(d)) draft = d.map(cp); } catch (e) {} }
        if (!draft) { draft = randomFleet(); lsSet(DRAFT, JSON.stringify(draft)); }
        var hint = el('div', { style: 'font:500 13px/1.35 Inter,sans-serif;color:#6E595F;text-align:center;min-height:36px;padding:0 8px;display:flex;align-items:center;justify-content:center', text: HINT });
        var sea = makeSea(); sea.board.style.touchAction = 'none';
        var rnd = el('button', { class: 'lo-btn ghost', 'data-act': 'random', style: 'flex:1 1 0', text: 'Náhodně' });
        var done = el('button', { class: 'lo-btn', 'data-act': 'ready', style: 'flex:1 1 0', text: 'Hotovo' });
        var bar = el('div', { class: 'lo-bar', style: 'gap:12px' }, [rnd, done]);
        root.appendChild(hint); root.appendChild(sea.wrap); root.appendChild(bar);
        function say(t, bad) { hint.textContent = t; hint.style.color = bad ? '#B0434F' : '#6E595F'; clearTimeout(hintT); if (bad) hintT = later(function () { say(HINT); }, 1900); }
        function paintDraft() {
          sea.setShips(draft.map(function (s, i) {
            if (drag && drag.i === i && drag.moved) return { key: 'p' + i, s: s, cls: 'drag' + (drag.bad ? ' bad' : ''), at: drag.at };
            return { key: 'p' + i, s: s, cls: '' };
          }));
          sea.setSlot(drag && drag.moved ? drag.cur : null, drag && drag.bad); sea.inited = true;
        }
        function save() { lsSet(DRAFT, JSON.stringify(draft)); }
        function bump(i) { var r = sea.ships['p' + i]; if (r) { r.el.classList.remove('shake'); void r.el.offsetWidth; r.el.classList.add('shake'); } }
        function tryRotate(i, c) {
          var n = rotateFind(draft, i, c);
          if (n) { draft[i] = n; save(); hap(8); paintDraft(); return true; }
          bump(i); hap(20); say('Tady se loď otočit nedá.', true); return false;
        }
        var bd = sea.board;
        bd.addEventListener('pointerdown', function (e) {
          if (locked || drag) return; var c = sea.cellAt(e); if (!c) return; var i = shipIndexAt(draft, c.x, c.y); if (i < 0) return;
          e.preventDefault(); try { bd.setPointerCapture(e.pointerId); } catch (x) {}
          var r = bd.getBoundingClientRect(), cw = r.width / N, s = draft[i];
          drag = { i: i, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, c: c, r: r, cw: cw, touch: e.pointerType !== 'mouse',
            ox: e.clientX - r.left - s.x * cw, oy: e.clientY - r.top - s.y * cw, cur: cp(s), bad: false, at: null };
        });
        bd.addEventListener('pointermove', function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          var dist = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
          if (!drag.moved && dist < 6) return;
          if (!drag.moved) hap(6);
          drag.moved = true; var s = draft[drag.i], w = s.h ? s.l : 1, hh = s.h ? 1 : s.l, cw = drag.cw, B = cw * N;
          /* loď sleduje prst plynule (a prst ji nezakrývá: při dotyku je kousek nad ním), přistávací pole se přichytává k mřížce */
          var lift = drag.touch ? Math.min(1, dist / 24) * cw * .45 : 0;
          var px = e.clientX - drag.r.left - drag.ox, py = e.clientY - drag.r.top - drag.oy - lift;
          px = Math.min(Math.max(px, 0), B - w * cw); py = Math.min(Math.max(py, 0), B - hh * cw);
          drag.at = { l: px / B * 100, t: py / B * 100 };
          var n = { x: Math.min(Math.max(Math.round(px / cw), 0), N - w), y: Math.min(Math.max(Math.round(py / cw), 0), N - hh), l: s.l, h: s.h };
          drag.cur = n; drag.bad = collides(draft, drag.i, n); paintDraft();
        });
        function release(e, cancel) {
          if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; try { bd.releasePointerCapture(e.pointerId); } catch (x) {}
          if (!d.moved) { if (!cancel) tryRotate(d.i, d.c); return; }
          if (cancel) { paintDraft(); return; }
          if (d.bad) { paintDraft(); bump(d.i); hap(20); say('Tam je obsazeno, loď se vrátila.', true); return; }
          draft[d.i] = d.cur; save(); hap(10); paintDraft();
        }
        bd.addEventListener('pointerup', function (e) { release(e, false); });
        bd.addEventListener('pointercancel', function (e) { release(e, true); });
        rnd.addEventListener('click', function () { if (locked) return; draft = randomFleet(); save(); hap(8); say(HINT); paintDraft(); });
        done.addEventListener('click', function () {
          if (locked || !validFleet(draft)) return; locked = true; done.setAttribute('disabled', ''); rnd.setAttribute('disabled', ''); hap(12);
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
        var enemy = makeSea(), mine = makeSea(), pumping = false, replayed = false, flash = null, flashT = 0, aim = null, firing = false, stepT = 0, lastTone = '';
        var viewName = 'enemy', tab = true, inited = false, mineCount = 0, S0 = v.state.shots, autoT = 0, replayTotal = 0, replayFrom = 0;
        var nmO = v.names[ot], MYC = ui.color(me), OTC = ui.color(ot);
        /* kolik tahů soupeře už jsem viděl */
        var lastMine = -1; S0.forEach(function (e, i) { if (e.w === me) lastMine = i; });
        var seen = parseInt(lsGet(SEEN) || '0', 10) || 0;
        var rev = Math.min(S0.length, Math.max(seen, lastMine + 1));

        var fE = mkFleet('Flotila ' + gen(ot)), fM = mkFleet('Moje flotila'), cE = mkFleet('Flotila ' + gen(ot)), cM = mkFleet('Moje flotila');
        function mkHead(txt, f) { return el('div', { class: 'lo-head' }, [el('div', { class: 'lo-cap', text: txt }), f.root]); }
        var hE = mkHead('Moře ' + gen(ot), fE), hM = mkHead('Moje moře', fM);
        var pE = el('div', { 'data-panel': 'enemy', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hE, enemy.wrap]);
        var pM = el('div', { 'data-panel': 'mine', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hM, mine.wrap]);
        enemy.board.setAttribute('data-sea', 'enemy'); mine.board.setAttribute('data-sea', 'mine'); enemy.board.style.touchAction = 'manipulation';
        var segE = el('button', { 'data-view': 'enemy', text: 'Střílím' }), segM = el('button', { 'data-view': 'mine', text: 'Moje moře' });
        var seg = el('div', { class: 'lo-seg' }, [segE, segM]);
        var info = el('div', { class: 'lo-info', 'data-info': '' }), dot = el('span', { class: 'lo-dot' });
        var fwBox = el('div', { style: 'display:contents' }, [cE.root, cM.root]);
        var card = el('div', { class: 'lo-card', 'data-tone': 'my' }, [dot, info, fwBox]);
        var row = el('div', { style: 'display:flex;gap:16px;align-items:flex-start;justify-content:center' }, [pE, pM]);
        var fire = el('button', { class: 'lo-btn', 'data-act': 'fire', text: 'Vypálit' });
        var skip = el('button', { class: 'lo-btn ghost', 'data-act': 'skip', text: 'Přeskočit' });
        var back = el('button', { class: 'lo-btn ghost', 'data-act': 'back', text: 'Zpět ke střelbě' });
        var bar = el('div', { class: 'lo-bar' }, [fire, skip, back]);
        root.appendChild(seg); root.appendChild(card); root.appendChild(row); root.appendChild(bar);

        function setView(n) { viewName = n; applyView(); }
        function applyView() {
          segE.className = viewName === 'enemy' ? 'on' : ''; segM.className = viewName === 'mine' ? 'on' : '';
          pE.style.display = (!tab || viewName === 'enemy') ? '' : 'none'; pM.style.display = (!tab || viewName === 'mine') ? '' : 'none';
          seg.style.display = tab ? '' : 'none';
          hE.style.display = tab ? 'none' : ''; hM.style.display = tab ? 'none' : '';
          cE.root.style.display = tab && viewName === 'enemy' ? '' : 'none'; cM.root.style.display = tab && viewName === 'mine' ? '' : 'none';
          fwBox.style.display = tab ? 'contents' : 'none';
          refreshUI();
        }
        segE.addEventListener('click', function () { if (pumping) skipReplay(); setView('enemy'); }); segM.addEventListener('click', function () { setView('mine'); });
        back.addEventListener('click', function () { setView('enemy'); });
        skip.addEventListener('click', function () { skipReplay(); });

        function setFlash(t, ms, tone) { flash = { t: t, tone: tone || 'wait', until: Date.now() + (ms || 3200) }; clearTimeout(flashT); flashT = later(refreshUI, (ms || 3200) + 30); refreshUI(); }
        function describeTheirs(e) {
          var f = fem(ot);
          if (e.r === 2) return { t: '<b>' + nmO + (f ? ' potopila' : ' potopil') + ' tvou loď (' + e.l + ')!</b>', tone: 'hit', b: 'Potopena loď (' + e.l + ')', c: '#A8405D' };
          if (e.r) return { t: nmO + (f ? ' střílela' : ' střílel') + ' na ' + cname(e.x, e.y) + ': <b>zásah!</b>', tone: 'hit', b: cname(e.x, e.y) + ' · zásah', c: '#D4503F' };
          return { t: nmO + (f ? ' střílela' : ' střílel') + ' na ' + cname(e.x, e.y) + ': voda', tone: 'miss', b: cname(e.x, e.y) + ' · voda', c: '#6F9AB5' };
        }
        function canFire() { return v.myTurn && !v.done && v.state.phase === 'boj' && !firing && !pumping; }
        function refreshUI() {
          if (destroyed) return; var h, tone, f = flash && flash.until > Date.now() ? flash : null, shots = v.state.shots, ls = shots.length ? shots[shots.length - 1] : null;
          if (pumping) { h = f ? f.t : 'Přehrávám tahy ' + nmO + '…'; tone = f ? f.tone : 'wait'; }
          else if (v.done) { h = v.winner === me ? '<b>Flotila ' + gen(ot) + ' je na dně!</b> Šedé lodě zůstaly nepotopené.' : '<b>' + nmO + (fem(ot) ? ' potopila' : ' potopil') + ' celou tvou flotilu.</b> Šedé lodě zůstaly nepotopené.'; tone = 'done'; }
          else if (f) { h = f.t; tone = f.tone; }
          else if (!v.myTurn) { h = 'Hraje <b>' + nmO + '</b>…'; tone = 'wait'; }
          else if (aim) { h = 'Zaměřeno: <b>' + cname(aim.x, aim.y) + '</b>. Vypálit?'; tone = 'my'; }
          else if (ls && ls.w === me && ls.r) { h = ls.r === 2 ? '<b>Potopena loď (' + ls.l + ')! Střílej znovu.</b>' : '<b>Zásah! Střílej znovu.</b>'; tone = 'hit'; }
          else { h = 'Jsi na tahu. Ťukni na políčko a zamiř.'; tone = 'my'; }
          if (info._h !== h) { info._h = h; info.innerHTML = h; }
          if (card.getAttribute('data-tone') !== tone) { card.setAttribute('data-tone', tone); if (tone === 'hit' && lastTone !== 'hit' && inited) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); } lastTone = tone; }
          var showFire = !v.done && !pumping && (!tab || viewName === 'enemy');
          fire.style.display = showFire ? '' : 'none'; skip.style.display = pumping ? '' : 'none';
          back.style.display = (tab && viewName === 'mine' && !pumping && !v.done && v.myTurn) ? '' : 'none';
          bar.style.display = v.done ? 'none' : '';
          if (canFire() && aim) fire.removeAttribute('disabled'); else fire.setAttribute('disabled', '');
          fire.textContent = (v.myTurn && !v.done && aim) ? 'Vypálit ' + cname(aim.x, aim.y) : 'Vypálit';
          enemy.board.classList.toggle('turn', !!(v.myTurn && !v.done && !pumping));
        }

        /* mířit a pálit */
        enemy.board.addEventListener('click', function (e) {
          if (v.done) return;
          if (pumping) skipReplay();
          if (!v.myTurn) { setFlash('Teď hraje ' + nmO + '.', 1800, 'wait'); return; }
          if (firing) return;
          var c = enemy.cellAt(e); if (!c) return;
          var dup = v.state.shots.some(function (s) { return s.w === me && s.x === c.x && s.y === c.y; });
          if (dup) { setFlash('Sem už ' + (fem(me) ? 'jsi střílela' : 'jsi střílel') + '. Vyber jiné políčko.', 1800, 'my'); return; }
          flash = null; aim = c; hap(5); enemy.setAim(aim); refreshUI();
        });
        fire.addEventListener('click', function () {
          if (!canFire() || !aim) return; var a = aim; aim = null; firing = true; enemy.setAim(null); hap(15); refreshUI();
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

        /* přehrání tahů soupeře (svižně; jde přeskočit) */
        function pump() {
          if (pumping) return; var shots = v.state.shots;
          if (rev > shots.length) rev = shots.length;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) { if (rev > seen) { seen = rev; lsSet(SEEN, String(seen)); } return; }
          replayFrom = rev; replayTotal = shots.slice(rev).filter(function (q) { return q.w === ot; }).length;
          pumping = true; replayed = true; if (tab && viewName !== 'mine') setView('mine'); refreshUI();
          stepT = later(step, inited ? 120 : 520);
        }
        function finishReplay() {
          pumping = false; replayed = false; var shots = v.state.shots; while (rev < shots.length && shots[rev].w === me) rev++;
          seen = rev; lsSet(SEEN, String(seen)); mine.quiet = false; flash = null; paint(); refreshUI();
          if (v.myTurn && !v.done) { clearTimeout(autoT); autoT = later(function () { if (tab && viewName === 'mine') setView('enemy'); enemy.banner('Jsi na tahu', MYC, 1500); }, 250); }
        }
        function step() {
          var shots = v.state.shots;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) { finishReplay(); return; }
          var e = shots[rev], left = shots.slice(rev).filter(function (q) { return q.w === ot; }).length; rev++; seen = rev; lsSet(SEEN, String(seen));
          paint();
          var d = describeTheirs(e);
          if (e.r) { mine.shake(); hap(e.r === 2 ? 60 : 28); }
          mine.banner(d.b, d.c, left > 2 ? 600 : 1000, e.y);
          setFlash(d.t, 4000, d.tone); pumping = true;
          var fast = left > 2 ? .6 : 1;
          stepT = later(step, left === 1 ? (e.r === 2 ? 700 : 400) : (e.r === 2 ? 760 : e.r ? 560 : 440) * fast);
        }
        function skipReplay() {
          if (!pumping) return; clearTimeout(stepT); var shots = v.state.shots, arr = shots.slice(replayFrom).filter(function (q) { return q.w === ot; }), f = fem(ot);
          if (mine.bannerEl) { mine.bannerEl.remove(); mine.bannerEl = null; }
          var firstSkipped = rev; mine.quiet = true;
          rev = shots.length; seen = rev; lsSet(SEEN, String(seen));
          pumping = false; replayed = false; paint(); mine.quiet = false;
          if (arr.length) {
            var hits = arr.filter(function (q) { return q.r; }).length, sunk = arr.filter(function (q) { return q.r === 2; });
            var t = nmO + (f ? ' střílela ' : ' střílel ') + arr.length + '×: ' + (hits ? hits + ' ' + plural(hits, 'zásah', 'zásahy', 'zásahů') : 'samá voda') + (sunk.length ? ', ' + (f ? 'potopila ' : 'potopil ') + (sunk.length === 1 ? 'tvou loď (' + sunk[0].l + ')' : sunk.length + ' tvé lodě') : '') + '.';
            setFlash(t, 4200, hits ? 'hit' : 'miss');
          } else refreshUI();
          if (v.myTurn && !v.done) { clearTimeout(autoT); autoT = later(function () { if (tab && viewName === 'mine' && !pumping) setView('enemy'); enemy.banner('Jsi na tahu', MYC, 1500); }, 450); }
        }

        function paint() {
          var s = v.state, shots = s.shots, ens = s.ships[ot] || [], mys = s.ships[me] || [];
          /* moře soupeře: jen moje střely + potopené (po konci vše) */
          var my = shots.filter(function (e) { return e.w === me; }), want = {}, lastMy = null;
          var sk = sunkOf(ens, my), items = [], sunkCell = {};
          sk.forEach(function (i) { cellsOf(ens[i]).forEach(function (c) { sunkCell[c[1] * N + c[0]] = 1; }); });
          my.forEach(function (e) { var k = e.y * N + e.x; want[k] = sunkCell[k] ? 's' : e.r ? 'h' : 'm'; lastMy = k; });
          enemy.syncMarks(want); enemy.setLast(lastMy);
          ens.forEach(function (sh, i) { var sunk = sk.indexOf(i) >= 0; if (sunk) items.push({ key: 'e' + i, s: sh, cls: 'sunk', fade: true }); else if (v.done) items.push({ key: 'e' + i, s: sh, cls: 'reveal', fade: true }); });
          enemy.setShips(items);
          var sl = sk.map(function (i) { return ens[i].l; }); fleetPaint(fE, sl); fleetPaint(cE, sl);
          if (!inited) mineCount = my.length;
          else if (my.length > mineCount) {
            var e = my[my.length - 1]; mineCount = my.length; var fm = fem(me);
            if (e.r) { enemy.shake(); hap(e.r === 2 ? 60 : 28); }
            if (e.r === 2 && v.done) enemy.banner('Poslední loď potopena!', '#A8405D', 2200, e.y);
            else if (e.r === 2) { enemy.banner('Potopena loď (' + e.l + ')! Střílej znovu', '#A8405D', 2000, e.y); setFlash('<b>Potopena loď (' + e.l + ')! Střílej znovu.</b>', 3200, 'hit'); }
            else if (e.r) { enemy.banner('Zásah! Střílej znovu', '#D4503F', 1800, e.y); setFlash('<b>Zásah! Střílej znovu.</b>', 3200, 'hit'); }
            else { enemy.banner('Voda · hraje ' + nmO, OTC, 1900, e.y); setFlash('Voda. Teď hraje <b>' + nmO + '</b>.', 2400, 'miss'); }
          }
          if (aim && (!v.myTurn || v.done || my.some(function (q) { return q.x === aim.x && q.y === aim.y; }))) { aim = null; }
          enemy.setAim(aim);
          /* moje moře: střely soupeře do rev */
          var theirs = shots.filter(function (e, i) { return e.w === ot && i < rev; }), want2 = {}, lastTh = null;
          var sk2 = sunkOf(mys, theirs), sc2 = {};
          sk2.forEach(function (i) { cellsOf(mys[i]).forEach(function (c) { sc2[c[1] * N + c[0]] = 1; }); });
          theirs.forEach(function (e) { var k = e.y * N + e.x; want2[k] = sc2[k] ? 's' : e.r ? 'h' : 'm'; lastTh = k; });
          mine.syncMarks(want2); mine.setLast(rev > 0 && shots[rev - 1] && shots[rev - 1].w === ot ? lastTh : null);
          mine.setShips(mys.map(function (sh, i) { var sunk = sk2.indexOf(i) >= 0; return { key: 'm' + i, s: sh, cls: sunk ? 'sunk' : '' }; }));
          var sl2 = sk2.map(function (i) { return mys[i].l; }); fleetPaint(fM, sl2); fleetPaint(cM, sl2);
          enemy.inited = true; mine.inited = true; inited = true;
        }

        return {
          layout: function (W, H) {
            var padB = v.done ? 12 : 0; H -= padB; root.style.paddingBottom = padB + 'px';
            var pad = 12, gap = 16, GP = 6, CARD = 48, BAR = v.done ? 0 : 48, SEG = 42, HEAD = 28, hasBar = !v.done;
            var tabS = Math.min(W - pad * 2, H - (SEG + CARD + BAR + GP * (hasBar ? 3 : 2)), 520);
            var stackS = Math.min(W - pad * 2, (H - (CARD + BAR + GP * (hasBar ? 4 : 3)) - 2 * HEAD) / 2, 520);
            var sideS = Math.min((W - pad * 2 - gap) / 2, H - (CARD + HEAD + BAR + GP * (hasBar ? 3 : 2)), 520);
            var both = Math.max(stackS, sideS), mode = 'tab', S = tabS;
            if (W >= 600 && (both >= 330 || both >= tabS)) { mode = stackS > sideS ? 'stack' : 'side'; S = both; }
            tab = mode === 'tab'; S = Math.floor(Math.max(S, v.done ? 130 : 170)); /* po konci ubere místo výsledková karta a reakce */
            enemy.setSize(S); mine.setSize(S); pE.style.width = S + 'px'; pM.style.width = S + 'px';
            row.style.flexDirection = mode === 'stack' ? 'column' : 'row'; row.style.gap = mode === 'stack' ? GP + 'px' : gap + 'px'; row.style.alignItems = mode === 'stack' ? 'center' : 'flex-start';
            var tw = mode === 'side' ? S * 2 + gap : S; var cw = tab ? Math.min(W - pad * 2, Math.max(S, 360)) : tw; card.style.width = cw + 'px'; bar.style.width = cw + 'px';
            var spare = tab ? H - (SEG + CARD + BAR + GP * (hasBar ? 3 : 2)) - S : 0, roomy = tab && spare >= 34;
            card.classList.toggle('roomy', roomy); var inBar = tab && !roomy; if (inBar && fwBox.parentNode !== bar) bar.insertBefore(fwBox, bar.firstChild); else if (!inBar && fwBox.parentNode !== card) card.appendChild(fwBox); root.classList.toggle('lo-nocnt', !tab && S < 360); seg.style.width = Math.min(cw, 360) + 'px';
            var p = roomy ? 11 : (tab ? 7 : (S < 360 ? 7 : 9)); [cE, cM, fE, fM].forEach(function (f) { f.root.style.setProperty('--p', p + 'px'); });
            fire.style.flex = '1 1 0'; fire.style.maxWidth = '360px'; skip.style.flex = '1 1 0'; skip.style.maxWidth = '360px'; back.style.flex = '1 1 0'; back.style.maxWidth = '360px';
            var sp = Math.max(0, H - (tab ? SEG + CARD + BAR + S : mode === 'stack' ? CARD + BAR + 2 * (S + HEAD) : CARD + BAR + S + HEAD));
            root.style.gap = Math.max(GP, Math.min(12, Math.floor(sp / 5))) + 'px';
            applyView();
          },
          paint: function () { pump(); paint(); refreshUI(); },
          init: function () { if (rev < v.state.shots.length) viewName = 'mine'; },
          destroy: function () { clearTimeout(flashT); clearTimeout(autoT); clearTimeout(stepT); }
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
      var ro = null, lastDone = !!view.done;
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!destroyed) measure(); }); ro.observe(stage); }
      SZ.W = stage.clientWidth; SZ.H = stage.clientHeight;
      ensure(); cur.paint();
      if (!ro || !SZ.W) later(measure, 50);

      return {
        update: function (nv) { v = nv; ensure(); if (kind === 'boj' && nv.done !== lastDone) { lastDone = nv.done; if (SZ.W) cur.layout(SZ.W, SZ.H); } cur.paint(); },
        destroy: function () { destroyed = true; timers.forEach(clearTimeout); if (ro) ro.disconnect(); if (cur && cur.destroy) cur.destroy(); style.remove(); root.remove(); }
      };
    }
  });
})();
