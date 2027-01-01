/* Živá místnost pro dva — společný základ her Kresli a hádej a Troufneš si?: výzva, přítomnost, odesílání tahů, karty, konec, odveta.
   Stav je vždy na serveru (view.state), kanál (api.link) nese jen to, co má být vidět hned. Zdroj: hry/lib/room.js (do her vede odkaz 05_room.js). */
(function (G) {
  'use strict';
  if (G.TukRoom) return;
  var R = G.TukRoom = {};
  R.other = function (r) { return r === 'miki' ? 'teri' : 'miki'; };
  R.clone = function (o) { return JSON.parse(JSON.stringify(o)); };
  R.hash = function (s) { var h = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  R.rng = function (seed) { var a = seed >>> 0; return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  R.shuffle = function (a, r) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  R.int = function (r, a, b) { return a + Math.floor(r() * (b - a + 1)); };
  R.plural = function (n, a, b, c) { return n === 1 ? a : (n >= 2 && n <= 4 ? b : c); };
  R.norm = function (s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ').replace(/ +/g, ' ').trim(); };
  R.dist = function (a, b) { var p = [], i, j; for (j = 0; j <= b.length; j++) p[j] = j; for (i = 1; i <= a.length; i++) { var d = p[0]; p[0] = i; for (j = 1; j <= b.length; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, d + (a[i - 1] === b[j - 1] ? 0 : 1)); d = t; } } return p[b.length]; };
  var OK = { turn: 'both', push: '-' };
  R.OK = OK;
  /* společné akce; vrací undefined, když akce patří hře. g = { onAccept(s,a,c), onStart(s,now), END } */
  R.act = function (s, a, c, g) {
    var me = c.me, now = c.now, p = s.p, f = me === 'teri' ? 'a' : '';
    switch (a.t) {
      case 'hb': if (s.hb[me] && now - s.hb[me] < 4000) return null; s.hb[me] = now; return OK;
      case 'accept': if (p.k !== 'invite' || me === s.by) return null; g.onAccept(s, a, c); s.p = { k: 'ready', t: now }; return { turn: 'both', push: c.names[me] + ' přijal' + f + ' výzvu. Pojď hrát!' };
      case 'decline': if (p.k !== 'invite' || me === s.by) return null; s.p = { k: 'declined', t: now }; return { turn: 'both', push: c.names[me] + ' teď nemůže. Zkuste to později.' };
      case 'start': if (p.k !== 'ready') return null; g.onStart(s, now); return OK;
      case 'stop': if (p.k !== 'ready' || !p.why) return null; g.finish(s, now); return OK;
      case 'final': if (p.k !== 'end' || now < p.t + 700) return null; s.p = R.clone(p); s.p.k = 'done'; return { turn: 'both', winner: p.w, push: '-' };
    }
  };
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }
  function lj(k) { try { return JSON.parse(ls(k) || 'null'); } catch (e) { return null; } }
  R.ls = ls; R.lj = lj;
  /* co už tu bylo (slova, úkoly): telefon + server, kvůli druhému zařízení */
  R.memo = function (id, max) {
    var K = 'tuk:' + id + ':seen:';
    return {
      get: function (r) { var a = lj(K + r); return Array.isArray(a) ? a : []; },
      add: function (r, l, api) { var a = this.get(r).filter(function (x) { return l.indexOf(x) < 0; }).concat(l).slice(-max); ls(K + r, JSON.stringify(a)); try { api.store.set('seen', a).catch(function () {}); } catch (e) {} },
      pull: function (r, api) { var self = this; try { return api.store.get('seen').then(function (a) { if (Array.isArray(a)) { var b = self.get(r); ls(K + r, JSON.stringify(a.filter(function (x) { return b.indexOf(x) < 0; }).concat(b).slice(-max))); } }, function () {}); } catch (e) { return Promise.resolve(); } }
    };
  };

  var CSS = [
    '.tr{position:absolute;inset:0;display:flex;flex-direction:column;box-sizing:border-box;width:100%;max-width:1000px;margin:0 auto;padding:0 10px calc(12px + env(safe-area-inset-bottom));color:var(--ink);--me:#BE4668;--med:#8F2F4C;--cream:#FBF5F0;--dim:#C9CFD0;--ar:#28424A;--ar2:#36545D;--sh:#17282D;--gold:#E8B23A;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.tr[data-me="miki"]{--me:#3F6C8F;--med:#2C4F6B}.tr *{box-sizing:border-box}.tr svg{display:block}.tr button{touch-action:manipulation}',
    '.tr-sb{flex:none;display:flex;align-items:center;gap:8px;height:52px;width:100%;max-width:600px;margin:0 auto}',
    '.tr-pl{flex:none;display:flex;align-items:center;gap:8px;height:42px;padding:0 5px 0 13px;border-radius:21px;background:#BE4668;box-shadow:0 3px 0 #8F2F4C;color:#fff;font-size:14px;font-weight:600}.tr-pl[data-pl="miki"]{background:#3F6C8F;box-shadow:0 3px 0 #2C4F6B;padding:0 13px 0 5px}',
    '.tr-pl b{display:flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:#FBF5F0;color:#8F2F4C;font:600 20px/1 var(--serif);font-variant-numeric:lining-nums}.tr-pl[data-pl="miki"] b{color:#2C4F6B}.tr-pl i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.35)}.tr-pl i.on{background:#B9F0CE}',
    '.tr-mid{flex:1 1 0;min-width:0;display:flex;align-items:center;justify-content:center;gap:clamp(3px,1.2vw,8px)}',
    '.tr-ar{flex:1 1 0;min-height:0;position:relative;display:flex;flex-direction:column;padding:8px 8px 10px;border-radius:24px;background:var(--ar);box-shadow:0 6px 0 var(--sh);color:var(--cream);container-type:size;margin-top:4px;overflow:hidden}',
    '.tr-play{flex:1 1 0;min-height:0;position:relative;width:100%}',
    '.tr-ov{flex:1 1 0;min-height:0;display:flex;flex-direction:column;align-items:center;overflow-x:hidden;overflow-y:auto;width:100%}',
    '.tr-card{width:100%;max-width:clamp(320px,76cqmin,560px);margin:auto;padding:clamp(8px,2.6cqh,24px) clamp(6px,3cqw,20px);text-align:center;display:flex;flex-direction:column;align-items:center;gap:clamp(8px,2cqh,18px)}.tr-card.wide{max-width:860px}',
    '.tr-card.pop>*{animation:trUp .34s cubic-bezier(.2,.8,.2,1) both}.tr-card.pop>:nth-child(2){animation-delay:.06s}.tr-card.pop>:nth-child(3){animation-delay:.12s}.tr-card.pop>:nth-child(n+4){animation-delay:.18s}@keyframes trUp{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}',
    '.tr-card h3{margin:0;font:600 clamp(26px,8cqmin,44px)/1.12 var(--serif);text-wrap:balance}.tr-card p{margin:0;font-size:clamp(16px,3.8cqmin,21px);line-height:1.4;text-wrap:balance}.tr-sm{font-size:clamp(14px,3cqmin,17px);line-height:1.4;color:var(--dim);text-wrap:balance}',
    '.tr-tag{flex:none;font-size:14px;font-weight:600;color:var(--cream);background:var(--ar2);border-radius:14px;padding:5px 13px}.tr-mark{flex:none;width:clamp(104px,32cqmin,200px)}',
    '.tr-row{display:flex;gap:10px;width:100%;margin-top:4px}.tr-row .h-btn{flex:1 1 0;padding:0 12px;box-shadow:0 4px 0 var(--sh)}.tr-row .h-btn.ghost{background:var(--cream);border:0}',
    '.tr-pres{display:inline-flex;align-items:center;gap:7px;font-size:14px;color:var(--dim)}.tr-pres i{width:9px;height:9px;border-radius:50%;background:#6E858B}.tr-pres i.on{background:#7FD3A2}',
    '.tr-fin{display:flex;align-items:baseline;justify-content:center;gap:14px;font:600 clamp(54px,17cqmin,96px)/1 var(--serif);font-variant-numeric:lining-nums}.tr-fin .x{opacity:.5;font-size:.7em}.tr-fin span:not(.x){min-width:1.1em;padding:.08em .16em;border-radius:22px;background:var(--ar2)}.tr-fin .t.won{background:#BE4668}.tr-fin .m.won{background:#3F6C8F}',
    /* hláška o spojení leží nahoře mezi jmény a nechytá dotyk: dole zakrývala tlačítka a klávesnici */
    '.tr-off{position:absolute;left:0;right:0;top:4px;z-index:9;width:fit-content;max-width:min(380px,calc(100% - 212px));margin:0 auto;pointer-events:none;background:#FBF5F0;color:#2B1E22;border-radius:14px;padding:5px 9px;font-size:13px;line-height:1.25;text-align:center;text-wrap:balance;box-shadow:0 3px 10px rgba(0,0,0,.3)}',
    /* klávesnice */
    '.tr-kb{flex:none;display:flex;flex-direction:column;gap:6px;width:100%;max-width:560px;margin:0 auto;touch-action:none}.tr-kb>div{display:flex;gap:4px;justify-content:center}',
    '.tr-kb button{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;max-width:52px;height:clamp(42px,6.4cqh,54px);border-radius:9px;background:var(--cream);color:#2B1E22;box-shadow:0 3px 0 var(--sh);font:600 19px/1 var(--sans);display:flex;align-items:center;justify-content:center;touch-action:none}.tr-kb button:active,.tr-kb button.dn{transform:translateY(2px);background:#E9DCD3}.tr-kb button.w2{flex:1.6 1 0;max-width:86px;background:#D8CBC2;font-size:15px}.tr-kb button.sp{flex:4 1 0;max-width:none;font-size:14px;font-weight:500;color:#6E595F}.tr-kb button.go{flex:2.4 1 0;max-width:none;background:var(--me);color:#fff;box-shadow:0 3px 0 var(--med);font-size:16px}',
    '.tr-nk{flex:none;width:100%;max-width:560px;margin:0 auto}.kbd .tr-nk{display:none}.kbd .tr{padding-bottom:7px}.kbd-low .tr-sb{height:44px}.kbd-low .tr-pl{height:34px;border-radius:17px}.kbd-low .tr-pl b{height:27px;min-width:28px;font-size:17px}.kbd .tr-ar{border-radius:18px}',
    '.tr-kb.num button{max-width:none;height:clamp(50px,9cqh,74px);font:600 26px/1 var(--serif);font-variant-numeric:lining-nums}.tr-kb.num{max-width:380px}'
  ].join('\n');
  R.css = function (id, txt) { if (document.getElementById(id)) return; var s = document.createElement('style'); s.id = id; s.textContent = txt; document.head.appendChild(s); };
  R.reduced = function () { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } };
  R.anim = function (e, f, o) { if (R.reduced() || !e || !e.animate) return null; try { return e.animate(f, o); } catch (x) { return null; } };

  /* klávesnice telefonu (TukKb v hry.js); na počítači se píše rovnou */
  R.phone = function (el, h, o) {
    var K = G.TukKb, kb = el('div', 'tr-nk', [K.pill(o.num ? 'Klepni a piš číslice' : 'Klepni a piš')]); K.want(h, o.num);
    function key(e) {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; var k = e.key;
      if (k === 'Backspace') { e.preventDefault(); h.back(); } else if (k === 'Enter') { if (e.target && e.target.tagName === 'BUTTON') return; e.preventDefault(); h.enter(); } else if (k.length === 1) { var n = k === ' ' ? ' ' : R.norm(k); if (n && (o.num ? /\d/ : /[a-z0-9 ]/).test(n)) { e.preventDefault(); h.key(n); } }
    }
    document.addEventListener('keydown', key); kb._off = function (keep) { document.removeEventListener('keydown', key); K.off(h, keep === true); };
    return kb;
  };
  /* písmenková klávesnice (bez háčků — hry je nepotřebují), nebo číselník. h.key(ch), h.back(), h.enter() */
  R.keyboard = function (el, h, o) {
    o = o || {}; if (G.TukKb) return R.phone(el, h, o);
    var kb = el('div', 'tr-kb' + (o.num ? ' num' : '')), rows = o.num ? ['123', '456', '789', '<0'] : ['qwertzuiop', 'asdfghjkl', 'yxcvbnm<'];
    function fire(b, fn) { b.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); b.classList.add('dn'); setTimeout(function () { b.classList.remove('dn'); }, 90); fn(); }); }
    rows.forEach(function (r) { var d = el('div'); r.split('').forEach(function (ch) { var b = el('button', { type: 'button', 'data-k': ch, class: ch === '<' && !o.num ? 'w2' : '', 'aria-label': ch === '<' ? 'smazat' : ch, text: ch === '<' ? '⌫' : ch.toUpperCase() }); fire(b, function () { if (ch === '<') h.back(); else h.key(ch); }); d.appendChild(b); }); if (o.num && r === '<0') d.appendChild(el('span', { style: 'flex:1 1 0' })); kb.appendChild(d); });
    if (!o.num) { var d = el('div'), s = el('button', { type: 'button', class: 'sp', 'data-k': ' ', text: 'mezera' }), g = el('button', { type: 'button', class: 'go', 'data-k': 'go', text: o.go || 'Zkusit' }); fire(s, function () { h.key(' '); }); fire(g, h.enter); d.appendChild(s); d.appendChild(g); kb.appendChild(d); }
    kb._key = function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey || (e.target && /INPUT|TEXTAREA/.test(e.target.tagName))) return; var k = e.key;
      if (k === 'Backspace') { e.preventDefault(); h.back(); } else if (k === 'Enter') { e.preventDefault(); h.enter(); } else if (k.length === 1) { var n = k === ' ' ? ' ' : R.norm(k); if (n && (o.num ? /\d/ : /[a-z0-9 ]/).test(n)) { e.preventDefault(); h.key(n); } }
    };
    document.addEventListener('keydown', kb._key); kb._off = function () { document.removeEventListener('keydown', kb._key); };
    return kb;
  };

  R.help = function (el, title, rules) {
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    sh.appendChild(el('div', { class: 'h-title', text: title })); sh.appendChild(el('div', { style: 'font-size:15px;line-height:1.5;color:var(--muted);margin:10px 0 16px;white-space:pre-line', text: rules }));
    sh.appendChild(el('button', { class: 'h-btn dark', style: 'width:100%', text: 'Rozumím', onclick: function () { bg.remove(); } })); bg.appendChild(sh); document.body.appendChild(bg);
  };

  /* g.coop = společná hra: bez výherce, bez skóre proti sobě, vlastní texty výzvy a opakování (výsledek píše hra v g.head a g.done) */
  /* g = { id, act, eff, score, text, mark(), accept(me), msg(m), paint(E,k,n,x), done(E,x), tick(E,n,x), lead(E)→kdo posílá kroky z času } */
  R.mount = function (stage, api, view, g) {
    var el = api.ui.el, me = view.me, ot = view.other, names = view.names, v = view, dead = false, E = null;
    R.css('tr-css', CSS); if (g.css) R.css('tr-css-' + g.id, g.css);
    var a_ = function (r) { return r === 'teri' ? 'a' : ''; }, gen = { teri: 'Teri', miki: 'Mikiho' }, dat = { teri: 'Teri', miki: 'Mikimu' };
    function now() { return api.now(); }
    var P = {}, mid = el('div', 'tr-mid');
    ['teri', 'miki'].forEach(function (r) { var b = el('b', { 'data-score': r, text: '0' }), n = el('span', null, names[r]), d = r === me ? null : el('i'); P[r] = { b: b, d: d, n: 0, el: el('div', { class: 'tr-pl', 'data-pl': r }, r === 'teri' ? [d, n, b] : [b, n, d]) }; });
    var play = el('div', 'tr-play'), ov = el('div', 'tr-ov'), off = el('div', { class: 'tr-off', role: 'status', style: 'display:none' }), arena = el('div', 'tr-ar', [play, ov]);
    var root = el('div', { class: 'tr ' + g.id, 'data-me': me, 'data-room': view.id }, [el('div', 'tr-sb', [P.teri.el, mid, P.miki.el]), arena, off]);
    stage.appendChild(root);

    /* ---------- spojení ---------- */
    var L = api.link || null, since = Date.now(), seen = 0, wasOn = false, goneAt = 0;
    function up() { try { return !!(L && L.up()); } catch (e) { return false; } }
    function peer() { try { return !!(L && L.peer()); } catch (e) { return false; } }
    if (L) L.on = function (m) { if (m.e === 'rst' && m.g) api.apply(m.g); else if (g.msg) g.msg(m, x); };
    function mode() { return up() ? 'live' : (Date.now() - since < 5000 ? 'wait' : 'poll'); }
    function hbAge() { var h = (v.state.hb || {})[ot]; return h ? now() - h : 1e12; }
    function here() { return peer() || hbAge() < Math.min(24000, Date.now() - seen); }
    var chain = Promise.resolve();
    function act(a) {
      var p = chain.then(function () { if (dead) return null; return api.commit(function (d) { return g.act(d, a, { me: me, now: now(), names: names }); }, { quiet: true }); }).then(function (r) { if (r && !dead) { var c = api.game(); if (L && c && !c._pending) L.send('rst', { g: c }); } return r; }, function () { return null; });
      chain = p; return p;
    }
    var busy = false;
    function userAct(a) { if (busy) return Promise.resolve(null); busy = true; return act(a).then(function (r) { busy = false; if (!dead) { if (!r) api.refresh(true); paint(); } return r; }); }

    /* ---------- karty ---------- */
    var ovK = null;
    function card(key, build) { if (key === ovK) return false; ovK = key; ov.textContent = ''; if (key) { ov.appendChild(build()); ov.scrollTop = 0; } return true; }
    function box(kids, cls) { return el('div', 'tr-card' + (cls || ''), kids); }
    function svg(html, cls) { var d = el('div', cls); d.innerHTML = html; return d; }
    function btn(cls, t, fn, at) { var a = { class: 'h-btn ' + cls, text: t, onclick: fn }; Object.keys(at || {}).forEach(function (k) { a[k] = at[k]; }); return el('button', a); }
    function sure(t, fn) { var b = btn('ghost', t, function () { if (b.getAttribute('data-sure') !== '1') { b.setAttribute('data-sure', '1'); b.textContent = 'Opravdu?'; return; } fn(); }); return b; }
    function pres() { var on = here(); return el('div', { class: 'tr-pres' }, [el('i', on ? 'on' : ''), names[ot] + (on ? ' je tady' : ' tu teď není')]); }
    var pulled = g.memo ? g.memo.pull(me, api) : Promise.resolve();
    function accept() { if (busy) return; Promise.race([pulled, new Promise(function (ok) { setTimeout(ok, 1500); })]).then(function () { return userAct({ t: 'accept', seed: String(view.id), seen: g.memo ? g.memo.get(me) : [] }); }); }
    function rival(st) {
      var c = api.game(), t0 = c ? Date.parse(c.created_at) || 0 : 0;
      return (api.games ? api.games() : []).filter(function (q) { return q.kind === g.id && q.id !== v.id && q.by === ot && q.state && q.state.p && q.state.p.k === 'invite' && Math.abs(st ? Date.parse(q.created_at) - t0 : 0) < 60000 && (st || Date.parse(q.created_at) >= t0); })[0] || null;
    }
    var x = { el: el, me: me, ot: ot, names: names, a_: a_, gen: gen, dat: dat, now: now, act: act, userAct: userAct, here: here, live: up, root: root, arena: arena, play: play, ov: ov, mid: mid, card: card, box: box, svg: svg, btn: btn, haptic: api.haptic, toast: api.toast, api: api, id: view.id,
      send: function (e, d) { return L ? L.send(e, d) : false; }, view: function () { return v; }, E: function () { return E; }, paint: function () { paint(); },
      show: function (playing) { play.style.display = playing ? '' : 'none'; ov.style.display = playing ? 'none' : ''; } };

    var first = true;
    function paint() {
      if (dead) return; var s = v.state, n = now();
      if ((s.v || 1) > g.VER) { card('old', function () { return box([el('h3', null, 'Nová verze'), el('p', null, 'Tahle hra potřebuje novější Ťuk. Zavři appku a otevři ji znovu.')]); }); x.show(false); E = null; return; }
      E = g.eff(R.clone(s), n); var p = E.p, k = p.k, sc = g.score(E);
      ['teri', 'miki'].forEach(function (r) { var q = P[r]; if (q.n !== sc[r]) { q.n = sc[r]; q.b.textContent = String(sc[r]); if (!first) R.anim(q.b, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); } if (q.d) q.d.className = here() ? 'on' : ''; });
      if (k === 'invite' || k === 'ready' || k === 'declined') {
        var on = here(); x.show(false);
        card([k, on, p.why || ''].join('|'), function () {
          var stake = api.stake ? el('div', 'tr-sm', 'Hraje se o: ' + api.stake) : null, mark = svg(g.mark(), 'tr-mark');
          if (k === 'invite' && s.by === me) return box([mark, el('h3', null, 'Čekám na ' + gen[ot]), el('p', null, g.text), stake, pres(), el('div', 'tr-row', [sure('Zrušit výzvu', api.cancel)])]);
          if (k === 'invite') return box([mark, el('h3', null, names[ot] + (g.coop ? ' tě zve ke hře' : ' tě vyzývá')), el('p', null, g.text), stake, pres(), el('div', 'tr-row', [btn('', 'Přijmout', accept, { 'data-act': 'accept' }), btn('ghost', 'Teď ne', function () { userAct({ t: 'decline' }); }, { 'data-act': 'decline' })])]);
          if (k === 'declined') return box([el('h3', null, s.by === me ? names[ot] + ' teď nemůže' : 'Výzvu jsi odmítl' + a_(me)), el('div', 'tr-row', [s.by === me ? sure('Zrušit hru', api.cancel) : btn('ghost', 'Zpět do her', api.close)])]);
          if (!p.why) return box([mark, el('h3', null, on ? 'Začínáme' : 'Čekám na ' + gen[ot]), pres()]);
          return box([mark, el('h3', null, 'Pauza'), el('p', null, on ? 'Můžeme pokračovat tam, kde to skončilo.' : 'Hra počká, až tu budete oba.'), pres(), el('div', 'tr-row', [on ? btn('', 'Pokračovat', function () { userAct({ t: 'start' }); }, { 'data-act': 'go' }) : null, sure('Ukončit hru', function () { userAct({ t: 'stop' }); })])]);
        });
      } else if (k === 'end' || k === 'done') {
        x.show(false); var re = v.done ? rival(false) : null;
        card('end|' + v.done + '|' + (re ? re.id : ''), function () {
          var head = g.head ? g.head(E, x) : null; if (!head) head = p.w === 'draw' ? 'Remíza' : (p.w === me ? 'Vyhrál' + a_(me) + ' jsi' : names[p.w] + ' vyhrál' + a_(p.w));
          var st = api.stake && !g.coop ? (p.w === 'draw' ? 'Sázka „' + api.stake + '“ propadá.' : names[R.other(p.w)] + ' dluží ' + dat[p.w] + ': ' + api.stake + '.') : '';
          var kids = [el('h3', { 'data-result': p.w, text: head }), g.coop ? null : el('div', 'tr-fin', [el('span', 't' + (p.w === 'teri' ? ' won' : ''), String(sc.teri)), el('span', 'x', ':'), el('span', 'm' + (p.w === 'miki' ? ' won' : ''), String(sc.miki))]), st ? el('div', 'tr-sm', st) : null].concat(g.done(E, x));
          if (re) kids.push(el('div', 'tr-sm', names[ot] + (g.coop ? ' chce hrát ještě jednou.' : ' chce odvetu.')));
          if (v.done) kids.push(el('div', 'tr-row', [re ? btn('', g.coop ? 'Jdu do toho' : 'Přijmout odvetu', function () { ls('tuk:' + g.id + ':auto:' + re.id, '1'); api.open(re.id); }, { 'data-act': 'rematch-ok' }) : btn('', g.coop ? 'Ještě jednou' : 'Odveta', function (ev) { ev.currentTarget.setAttribute('disabled', ''); api.rematch(R.other(s.first), null); }, { 'data-act': 'rematch' }), btn('ghost', 'Zpět do her', api.close)]));
          return box(kids, ' wide');
        });
        if (v.done && p.w === me && !first && !x.cheer) { x.cheer = 1; api.confetti(); }
      }
      g.paint(E, k, n, x);
      var o = ''; if (navigator.onLine === false) o = 'Jsi offline, zkouším se připojit…'; else if (g.busyPhase(k) && !here() && Date.now() - (goneAt || since) > (up() ? 4000 : 15000)) o = names[ot] + ' se odpojil' + a_(ot) + '.';
      if (off.textContent !== o) off.textContent = o; off.style.display = o ? '' : 'none';
      root.setAttribute('data-ph', k); root.setAttribute('data-i', p.i === undefined ? '' : String(p.i)); root.setAttribute('data-here', here() ? '1' : '0'); root.setAttribute('data-rt', mode()); first = false;
    }
    var stamp = {}, pollAt = 0, hbT = 0, lm = '';
    function once(k, ms) { var t = Date.now(); if (stamp[k] && t - stamp[k] < ms) return false; stamp[k] = t; return true; } x.once = once;
    function tick() {
      if (dead) return; var s = v.state, m = mode(), vis = document.visibilityState === 'visible', pr = peer();
      if (pr) seen = Date.now(); if (pr !== wasOn) { wasOn = pr; if (!pr) goneAt = Date.now(); else if (g.joined) g.joined(x); }
      if (m !== lm) { if (lm && m === 'live') api.refresh(true); lm = m; }
      if (vis) {
        var ev = m === 'live' ? 0 : (m === 'poll' ? 1000 : 2000); if (ev && Date.now() - pollAt >= ev) { pollAt = Date.now(); api.refresh(); }
        if (!v.done && !pr && Date.now() - hbT > (s.p.k === 'invite' ? 18000 : 8000)) { hbT = Date.now(); act({ t: 'hb' }); }
      }
      paint(); if (v.done || !E) return; var p = E.p, n = now();
      if (s.p.k === 'invite' && s.by !== me && ls('tuk:' + g.id + ':auto:' + v.id) === '1') { ls('tuk:' + g.id + ':auto:' + v.id, '0'); accept(); }
      if (vis && s.p.k === 'invite' && s.by === me) { var rv = rival(true); if (rv && rv.id < v.id && once('merge', 60000)) { ls('tuk:' + g.id + ':auto:' + rv.id, '1'); var go = function () { setTimeout(function () { api.open(rv.id); }, 350); }; api.cancel().then(go, go); return; } }
      if (vis && p.k === 'ready' && !p.why && here() && (s.by === me || n - p.t > 3500) && once('start', 2500)) act({ t: 'start' });
      if (p.k === 'end' && n >= p.t + 900 && ((p.w === 'draw' ? 'teri' : p.w) === me || n >= p.t + 3900) && once('final', 3000)) act({ t: 'final' });
      if (g.tick) g.tick(E, n, x);
    }
    var iv = setInterval(tick, 200);
    function onVis() { if (document.visibilityState === 'visible') { api.refresh(true); tick(); } }
    document.addEventListener('visibilitychange', onVis); window.addEventListener('online', onVis); window.addEventListener('offline', paint);
    if (g.init) g.init(x); paint();
    return { update: function (nv) { v = nv; paint(); }, destroy: function () { dead = true; clearInterval(iv); if (L) L.on = null; if (g.destroy) g.destroy(x); document.removeEventListener('visibilitychange', onVis); window.removeEventListener('online', onVis); window.removeEventListener('offline', paint); }, _E: function () { return E; }, _x: x, _g: g };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Bomba — kousky slov podle obtížnosti (tools_azq/bomba_slabiky.py): kousek:tři ukázky */
(function (G) {
  var Z = G.TukBOMBA = G.TukBOMBA || {};
  Z.data = [
    'ac:palác spacák houpačka,ad:kamarád tradice zahrádka,al:hala malíček opálení,am:kamera náměstí kamarádka,an:slanina tchán grilování,ar:aréna vařečka gepard,as:pastelka krása šťastný,at:počítat zpívat houpat,av:pravidlo prodavač zvědavost,az:provázek vzkaz pláž,ce:ohníček morče vinice,ch:ucho chalupa chodba,ci:marcipán číst odpočinek,da:ohrada středa křída,de:deka pondělí děkovat,di:pudink hodinky lodička,do:vodopád domino dort,ec:červenec prosinec potápěč,ed:med obědvat neposeda,ej:nejhezčí nejlepší aleje,ek:stromeček vánek párek,el:železnice tunel přítelkyně,em:nemluvně džem pozemek,en:sněženka zelenina bydlení,er:ještěrka čerstvý univerzita,es:nevěsta kreslit město,et:světluška květen léto,ez:stezka hvězda vynález,ha:pohár harmonika stuha,ho:knihovna jahoda holka,ic:ložnice ředkvička písnička,il:vanilka silnice film,im:podzimní miminko objímat,in:šupina trampolína jelínek,is:přístav pískoviště talisman,it:zítřek tlačítko vítěz,je:jelen jeskyně jezevec,ji:najít jiskra vajíčko,ka:pekárna kaše skluzavka,ko:konvička korálky kobylka,ku:kuře kuřátka okurka,ky:ponožky fazolky hranolky,la:sladký planeta labuť,le:lev pohled led,li:oslík mandolína mazlíček,lo:loutka kolotoč plot,ma:malířka mandle magnet,me:medvěd teploměr pramen,mi:milý míček míč,na:námořník ozvěna rostlina,ne:nosánek bratranec prstýnek,ni:tenis přání slovník,no:půlnoc ponožka nos,ny:ovocný těstoviny výborný,ob:obor obloha obrys,od:modrý podzim hodný,ol:stodola polárka batole,om:strom kompas pomůcka,or:semafor horizont ponorka,os:pošta termoska kosmonaut,ou:soutěž soused soumrak,ov:azurový sportovec filmový,oz:stonožka rozvrh rozinka,pa:křupavý krumpáč park,po:polévka pošťák polštář,pr:prasátko prsten překvapení,ra:žralok šafrán králík,re:zvíře řeka dřevo,ri:bříza tričko modřín,ro:fronta metro vyrobit,se:šestka zkoušet sušenka,si:silvestr šipka sirup,st:ostružina inkoust stavebnice,ta:ústa výtah buchta,te:úterý terč teta,ti:kytice vtipný fotit,to:topení ubytování autobus,tr:vítr sestra trůn,us:úsměv letuška džus,va:vývar akvárium chvála,ve:vesmír večer skvělý,vi:vidle barvička vila,vo:závod pivo zvon,vy:výlet žvýkačka vysavač,za:záclona žák zápas,ze:žezlo rýže bazén,zi:zip benzín židle',
    'ab:kabelka ďábelské tábor,ah:jahůdka náhrdelník zahrada,aj:zajíc tajemný čabajka,ak:raketoplán mrak táborák,ala:koala nálada salaš,ali:maličký konvalinka talířek,ani:tkanička cestování hranice,ap:paprika okap fotoaparát,ast:vlaštovka pastelky zástěra,ava:oslava plavat výprava,ba:svatba bageta balkon,be:příběh běhat koloběžka,bi:rybička hřebínek bílý,bo:šroubovák robotický klobouk,bu:buben hamburger cibule,by:byt obývák bylinky,cha:kuchař blecha střecha,cho:chodník lenochod chobotnice,del:neděle delfín anděl,du:dům vzducholoď duha,ech:střecha blecha dech,eh:sněhuláci jehličí přehrada,eni:ženich koření narozeniny,ep:teplo samolepka slepičí,est:restaurace přestávka cesta,ete:větev pletení štětec,ev:mrkev levný broskev,hod:náhoda pohodlný schody,hu:sněhulák hustý hudba,hy:pohyb chytrý kuchyně,id:křídlo vyhlídka řidič,ik:dortík rybník mozaika,ila:pila víla gorila,ili:lilie pilina chvilinka,ir:prostírání rytíř talíř,ist:list turista přístroj,ite:učitel skřítek stavitel,iv:usmívat oliva slíva,iz:žížala televizor uklízet,ke:loket hokej raketka,lu:žalud žlutý sluníčko,ly:lyže pomalý lyžovat,men:umění jméno odměna,mo:moře pyžamo pomoc,mu:pomůcka rytmus muzeum,my:myš myšička myška,nes:nesměj doneslo přinese,nou:uhodnout fanoušek uniknout,nu:nudle nůžky šňůra,oc:vánočka kočárek oceán,oh:oheň tvaroh pohoda,oj:pokoj sojka orloj,ok:hokejka skokan klokan,on:symfonie poník žonglér,op:kopec opice popcorn,ost:ostrov prostor most,ot:potoky hotel fotografie,ova:sova plovárna cestovat,ove:pověst ovečka sportovec,pe:pětka srpen perla,pi:čepice písek pizza,pra:pravítko přátelství pračka,pre:předsíň překvapení přehrada,pri:princ přítel přihrávka,pro:prodavač provázek procházka,pu:punč pusa puzzle,ran:granule rande brankář,rat:vrata kuřátko vyhrát,rav:tráva mravenec karavan,roz:mrož rozhledna rozcvička,ru:koruna rukáv truhlář,ry:moudrý strýc rybář,sa:sázet šatna sáňky,so:losos vysoký zásoba,sta:šťáva stan postava,ste:štěstí kostel prsten,sti:hostina listí náměstí,str:pstruh stříbrný struna,tra:sestra tráva vatra,tu:kaktus tulipán tužka,ty:tygr motýl boty,uc:vzduch gauč kuchařka,ud:sud štrúdl hudba,uj:cestující půjdu půjčil,uk:sukně ruka cukrárna,ul:levandule sůl tabulka,um:guma humr průzkum,up:lupa sirup houpací,ur:kocour bouřka jogurty,ut:útes auto útulek,uv:zásuvka průvodce borůvka,uz:růže uzel žaluzie,val:konvalinka karneval válec,vat:schovat obědvat křižovatka,ved:medvěd vědec zvědavost,yc:tyč rychlý strýc,ys:plyšák obrys myš',
    'abi:nabídka krabice babička,ace:mráček organizace ptáček,ach:plachta šachy kachna,aci:palačinka nafukovací houpací,ada:limonáda náklaďák záda,ade:naděje nádech akademie,adi:rádio hladit kladivo,adn:pokladna radnice nákladní,aji:zajíček vajíčka krajina,ale:vynálezce válec zalévat,alo:malovat fialový chaloupka,ame:oznámení rameno plameňák,ane:snídaně beránek tanečnice,ara:karavan kytara náramek,ari:vařit září tvářička,asi:strašidlo hasič lasice,ate:instalatér přátelství spisovatel,ati:tatínek matematika zaplatím,ave:mravenec vyprávět stavět,avi:opravit zavináč rukavice,aze:pohlazení obrázek smažený,azi:nádraží fantazie podlaží,bra:obrázky branka zebra,cen:cvičení kačenka povlečení,chy:chytrý kuchyně šachy,cil:namočil označil čili,cit:učitelka citrusy naučit,cka:rozcvička prodavačka pračka,cky:kopačky svíčky čočky,dal:sandál dalekohled podala,dav:prodavačka zvědavost davem,dej:orchidej naděje čaroděj,des:deštníky jdeš nepojedeš,dil:andílek vyřídil nechodila,dit:probudit hladit posadit,div:dívat přezdívka kladivo,dne:odpoledne poledne dnešní,dni:lednice zahradnice zedník,dov:dovolená budově nedovolím,ecn:společnost statečný báječný,eda:abeceda medaile sedačka,ede:leden neděle vědec,edn:průhledný lednice jednorožec,edo:jedovatý ledový bezvědomí,eho:lehoučký všeho celého,ela:kapela libela marmeláda,ele:telefon omeleta celer,eli:pampelišky igelit zelí,eme:ementál země esemeska,ena:štěňátko odměna špenát,ene:trenér štěně peněženka,eno:lenost seno koleno,ent:lentilky ementál dokumentu,eny:inženýr zelený červený,ere:herec dveře večeře,eri:šeřík baterie peřina,hla:hlava jehla truhla,hle:výhled chleba hlemýžď,hov:šachovnice rozhovor schovat,hra:výhra hrad hračka,ice:holubice kukuřice sestřenice,ich:smích ženich přicházím,ici:cestující slepičí jehličí,ick:srdíčko holčička klubíčko,ika:klika muzika štika,ilo:pilot grilování nestačilo,ime:kelímek přímé nedozvíme,ina:vzpomínat mikina květina,ine:kabinet jelínek kamínek,inu:minulost hodinu hlínu,ita:svítání počítač kapitán,iva:lívanec lokomotiva slíva,jed:jedle jednorožec pojeďme,jte:nehrajte nechejte zadejte,kaz:překážka vzkaz dokažte,kla:klavír poklad nákladní,kol:koláč kolébka kolíček,kon:konvice koník konev,kou:kouzlo zeměkoule kouř,kov:svíčková lískový háčkování,kra:cukrář královna kráva,lad:čokoláda sladký marmeláda,las:vlasy guláš rozhlas,lat:salát látka zlatý,lec:umělec klec povlečení,led:průhledný dalekohled led,len:sklenice koleno lentilky,let:vymyslet letadlo flétna,lic:ulice polička malíček,lit:bruslit satelit igelit,lni:kouzelník pilník vrtulník,lou:velbloud louka louže,lov:slovo malování královská,mil:roztomilý milý milí,min:jasmín semínko maminka,mys:vymyslet myška myšička,nal:nálada vynález překonala,nam:poznámka známka oznámení,nap:nápad nápoj naplň,nas:gymnastika ananas nastav,nec:zvoneček tanec věnec,ned:hnědý knedlík neděle,neh:sněhuláci divného nehraju,nej:nejhezčí nejlepší nejspíš,nem:nemluvně řekneme nemusel,nen:zasnění panenka nenajdeš,nep:neposeda nepůjdete neprosil,nev:pánev konev nevěsta,nez:peněženka sněženka nezájem,nic:rolnička kvasnice solnička,nik:zahradník piknik deštník,nim:snímky vlastním místními,nit:nitka snít vlastníte,nos:ohňostroj listonoš nosánek,och:pochoutka socha punčocha,oci:počítat odpočívat kočičí,ode:model čaroděj podepíšu,odi:lodička hodinky melodie,odn:vodník závodník hodný,odp:odpad odpoledne odpustila,oje:dojemný vývoje spojená,ole:fazole pole olej,oli:police údolí kolík,ome:teploměr omeleta stromeček,ora:brambora oranžový hora,ous:sousedka ubrousek housle,out:proutek kohout soutěž,ouz:kouzelný kroužek louže,ovi:cukroví borovice povidla,ovn:knihovnice šachovnice slovník,ovo:slovo ovoce dovolená,pad:listopad odpad západ,pat:pátek spát chlupatý,pla:plavání raketoplán plachta,poc:pochoutka počítač odpočinek,pod:podzim hospoda podnos,pok:poklad pokrývka pokoj,pol:polštářek polévka police,pom:pomoc pomáhat pomůcka,por:portrét porcelán sportovec,pos:postel posezení neposeda,pot:kompot potok potraviny,pov:pověst povídat povlečení,poz:pozdravit pozvánka pozemek,pus:pusinka pusa pustina,rad:radost zahrada tradice,ral:král korálky žralok,raz:obrazovka mráz prázdniny,red:ředkvička středa předsíň,rel:orel zavřela relativní,ren:kořen aréna sestřenice,res:angrešt adresa třešeň,ril:gorila grilování rozšířila,ris:bříško hřiště turista,rit:vařit přítelkyně skřítek,rod:příroda rodina prodavačka,ros:rosa prostor rostlina,rov:žárovka darovat cukroví,sil:košile silvestr silnice,sim:prosím nejlepším vyzkouším,ska:skautka houska výška,sko:škola pískoviště lískový,sla:slavík slanina oslava,sle:slepice mušle šlehačka,slo:slon máslo veslo,sou:soumrak sousedka soutěž,spo:společnost hospoda sportovec,sto:těsto vlaštovka stolek,stu:stužka studánka stůl,tal:instalatér talířek katalog,tan:fontána kaštan stánek,tar:start nektar kytara,tat:šeptat koťátko statečný,tav:výstava vstávat stavba,tec:otec štětec statečný,tel:tele postel kostel,ter:utěrka baterie termoska,til:svítilna lentilky nezjistil,tni:deštníky chobotnice místního,tov:ubytování cestování těstoviny,tre:zítřek třešeň středa,tri:tričko stříbrný sestřička,tro:citron metro ostrov,uci:pavučina naučit učitel,uje:popisuje vykazuje trénuje,uji:cestující přikazuji fungující,use:ubrousek zkoušet soused,usi:pusinka usínat nemusí,ust:ústa inkoust hustý,uzi:kružítko ostružina užitek,van:pruhovaný malování vyučování,ver:veranda veverka dveře,vet:věta svetr stavět,vez:věž hvězda vězení,vid:pravidlo vidle medvídek,vil:víla zamluvil nastavil,vin:noviny vinice těstoviny,vit:pravítko vítr svítit,vla:vlaky vlajka vlasy,vni:slovník šachovnice knihovnice,vol:volejbal dovolená nezavolá,vra:vrabec vrata nevrátili,vyp:vyprávět vypadal vyptával,vys:vysavač výška výstava,ych:rychlý dýchejte divných,ysl:myslivec vymyslet výsledky,zac:záclona organizace zachraň,zap:zápisník zápas zapomenou,zas:zásuvka úžasný zástěra,zav:závoj závěs skluzavka,zel:želva kouzelný petržel,zen:bazén inženýr smažený,zil:založil prožila ublížil,zit:kružítko zítřek univerzita,zna:odznak známka poznámka,zni:ložnice železnice vzniká',
    'vor:javor rozhovor novoroční,nov:novoroční novinář malinovka,ocn:ovocný novoroční ročníku,dem:démon akademie pojedeme,tim:zajistím předtím optimista,din:rodina hodiny dinosaurus,nek:zvonek stánek šnek,ile:košile medaile andílek,enk:letenka panenka vstupenka,zis:režisér získáš narazíš,adu:úřadům náhradu odpadu,aku:zákusek nakupovat diváků,rec:dáreček recept herečka,lek:stolek útulek mléko,oma:pomalý domácím romantiku,eci:pečivo věcičky přečíst,uze:kouzelná muzeum uzel,zat:lízátko zátoka prokázat,dno:uhodnout jednorožec podnos,avo:laskavost javorový pavouk,cku:jedničku sestřičku klapačku,ank:strouhanka pomazánka pozvánka,dis:nechodíš uvidíš provádíš,ske:basketbal ďábelské šampaňské,aje:tajemství báječný zajetí,bav:ukolébavka zábavná bavilo,moc:pomoc pravomoc emoční,cim:něčím cvičím točíme,otr:potraviny otřesné kmotra,obe:oběd koberec koloběžka,jim:objímat zajímal jimi,emu:nemusel jinému každému,lik:knoflík kolík truhlík,ohr:ohrada prohrál pohromadě,hat:chata poslouchat pomáhat,dra:pozdravit sádra drak,eji:nepřeji nejraději snadněji,anc:tancovat pomeranč šance,ata:táta katalog vata,esl:veslo křeslo odnesli,net:internet kabinet magnet,rni:perníček jitrnice větrník,cis:číst vyčistit narcis,poj:nepojedeš připojení pojďme,dam:sundáme nedám pořádáme,aln:totální morálně virtuální,uti:autíčko přinutí utíkám,ezn:princezna železnice běžný,vyr:vyrobit vyrůstali výrazy,uto:auto dohodnuto tuto,tek:užitek krtek čtvrtek,ezi:režisér důležité nezískal,zve:ozvěna zvědavost zveřejnit,jem:tajemství pijeme zdrojem,sed:sedlo soused sedačka,dna:rozhledna pokladna jedná,nyc:černých špatných slavných,pou:rampouch papoušek použijte,edu:pojedu medu sledujete,lez:vynálezce železnice záležet,ive:myslivec přívěsek univerzita,ama:lama pamatovat kamarád,odu:produkci rozhoduje módu,ant:fantazie pantofle vstaňte,kat:skákat muškát katalog,udi:budík pudink probudit,dpo:odpočívat podporou předpověď,ezd:hvězdička přezdívka jezdíme,ola:školák čokoláda stodola,cet:natáčet vracet třicet,rem:krém mistrem sýrem,nut:nutné minut přinutili,cin:svačinka pavučina palačinka,aro:jaro čaroděj darovat,dos:radost dostanete doslovně,zov:křížovka rybízový obrazovka,tne:nutně samotného čestné,nad:nádobí nádherný nádraží,elk:velký veselka manželka,ozv:ozvěna rozvrh pozvánka,par:parta parfém gepard,ret:portrét večeřet kopretina,obr:obr obraz bobr,kem:zázrakem tatínkem výsledkem,cov:vyučování mincovna tancovat,kam:kamna kámen kamarádka,bil:mobil bílý bílém,zde:jízdenka hvězdě projížděl,vel:velryba skvělý velbloud,mis:miska umístil mísu,tka:kytka kostka šestka,ide:medvídek jídelna orchidej,ami:keramika maminka kamínek,oho:pohovka kohout dohodě,lal:volal odvolali udělala,ote:otec kotě hotel,iku:chodníku podniku zákazníků,zar:žárovka září požár,set:zkoušet přinesete slyšet,lem:hlemýžď máslem číslem,kre:krém křeček křeslo,rin:skříň princ mandarinka,vyc:tvých vychoval švýcarsku,oup:koupelna houpat chaloupka,nce:koncert slunce princezna,rek:rekord párek překážka,ram:tramvaj keramika rameno,iny:noviny ostružiny potraviny,rid:křídlo řidič přidělili,vyh:výhled výhra vyhovět,ira:pirát žirafa zvířátko,poh:pohádka pohyb pohlazení,nku:jízdenku spánku banku,zra:žralok zázračný zrak,oto:fotograf potok motorka,chl:chlup chlapec chléb,ero:jezero pero veškerou,rak:raketa traktor buráky,osl:oslava poslouchat oslík,zne:přiznej obrazně lázně,zda:jízda hvězda nevzdáš,tah:výtah stáhne vztahu,nav:náves voňavý poznávám,ern:perník nádherný internet,dom:domeček domov domino,mel:čmelák melodie umělec,zko:zkoušet vyzkoušej rozkošný,vyk:žvýkačka vykládal vykopal,ije:říjen nepřežije přijeďte,cke:organické praktické typické,oru:korunka borůvka oboru,pal:palma opálení palác,yst:výstava kdybyste slyšte,obo:klobouky sobota robot,pop:popcorn popadnout popřít,vaz:váza provázek navázat,dob:ozdoba dobrota nádobí,izi:cizinec cizí divizi,lil:lilie zvolili sdělil,vam:dávám omlouvám používáme,stv:čerstvý tajemství přátelství,ise:píseň oříšek pelíšek,uch:suché ucho vzducholoď,aka:kakao lákadlo plakát,ink:skříňka vzpomínka holínky,mer:směr kamera pomeranč,lan:lano plán porcelán,ten:pletení letenka tenis,rej:neotvírej zítřejší přejdeme,luv:nemluvně mluvily vymluvit,aza:váza pomazánka zakázané,vis:višeň pískoviště odpovíš,dop:dopis dopravník vodopád,nar:novinář náramek narozeniny,hli:rohlík hlína uhlí,hal:hala chaloupka přísahali,zam:zámek pyžamo zamířil,zem:zeměkoule džem pozemek,tez:stezka vítěz soutěž,haz:procházka nacházíte odcházela,lin:byliny malinovka zmrzlina,kom:komín kompot komoda,edl:kedluben jedle knedlík,dec:vědec dědeček vděčná,tor:laboratoř motorka traktor,tit:svítit fotit zjistíte,vyb:výborný vybrala vybereme,lim:kelímek limonáda zabalím,tac:ptáček počítač stačit,apa:západ mapa nápad,ako:makovec zákonem opakovat,uka:mouka rukavice louka,eka:pekař sekačka lékárna,ven:červenec dřevěný věnec,iti:svítilna kritickém vycítit,omo:domov lokomotiva komoda,ric:sestřička skořice kukuřice,ack:šlehačka sedačka houpačky,nat:usínat ochutnat vzpomínat,neu:neuslyší neuměla neudělají,tak:pošťák takovéhle takže,edi:medvědi jediný mediální,atk:telátko křižovatka lízátko,spe:šperk špendlík úspěch,eve:dřevěný jezevec veverka,chu:chuť ochutnat chůze,any:lanýž pruhovaný slaný,ziv:životě živého používáš,ano:lanovka fanoušek ráno,naz:naznačil snažíš názorů,lav:plavky lavice slavit,zaj:zajíček zajdeme zajedu,asn:básnička úžasný krásný,nci:mincí tanci koncích,ozn:poznámka hrozny oznámení,epr:nepracuji zepředu vepředu,rom:strom kompromis soukromí,jen:říjen jenže zapojení,tvo:vytvořena stvořit tvora,ner:trenér neřeknu neradi'
  ];
})(typeof window !== 'undefined' ? window : globalThis);

/* Bomba — jádro. Bomba má skrytou zápalnou šňůru (ms), která hoří jen tomu, kdo ji drží a vidí. Slovo s daným kouskem ji pošle druhému.
   Fáze: invite → ready → [hold → … → boom]×(3–5) → end → done. Test: tbomba_unit.js */
(function (G) {
  'use strict';
  var Z = G.TukBOMBA = G.TukBOMBA || {}, R = G.TukRoom;
  var T = { NEW: 3800, FLY: 450, GRACE: 7000, LATE: 20000, BOOM: 5200, MIN: 14000, MAX: 34000, FLOOR: 4200, FLOORMIN: 2000 }, LIVES = 3, VER = 1;
  var S = [], IX = {}; Z.data.forEach(function (l, i) { l.split(',').forEach(function (x) { var a = x.split(':'); IX[a[0]] = S.length; S.push({ s: a[0], ex: a[1].split(' '), l: i }); }); });
  function rnd(s, k) { return R.rng(R.hash(s.seed + ':' + k)); }
  function level(b, n) { return Math.min(3, Math.floor((b - 1) * 0.6 + n / 4)); }
  function pickS(s, b, n) { var r = rnd(s, 's' + b + '.' + n), l = level(b, n), a = S.filter(function (x) { return x.l === l && s.sy.indexOf(x.s) < 0; }); if (!a.length) a = S.filter(function (x) { return x.l === l; }); return a[Math.floor(r() * a.length)].s; }
  function create(by, first) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', seed: '', li: { teri: LIVES, miki: LIVES }, w: [], sy: [], log: [], c: { teri: 0, miki: 0 }, lg: null, hb: {}, p: { k: 'invite' } }; }
  /* s0 = kdy bomba začala hořet (jen pro výraz, šňůru neprozrazuje); po pauze je šňůra jiná, proto sy.length v semínku */
  function light(s, b, who, t) { var r = rnd(s, 'f' + b + '.' + s.sy.length), f = Math.round(T.MIN + r() * (T.MAX - T.MIN)), y = pickS(s, b, 0); s.sy.push(y); s.p = { k: 'hold', b: b, n: 0, who: who, left: f, t0: t + T.NEW, s0: t + T.NEW, s: y }; }
  function finish(s, t) { var a = s.li, over = !a.teri || !a.miki; s.p = { k: 'end', t: t, w: over ? (a.teri ? 'teri' : 'miki') : 'draw', why: over ? '' : 'konec' }; }
  function boom(s, t) { var p = s.p; s.li[p.who]--; s.log.push([p.b, p.who, p.n, p.s]); s.p = { k: 'boom', b: p.b, who: p.who, s: p.s, n: p.n, t: t, lw: p.lw }; }
  function deadline(s) { var p = s.p; return p.k === 'hold' ? p.t0 + p.left + T.GRACE : (p.k === 'boom' ? p.t + T.BOOM : null); }
  function eff(s, now) {
    for (var g = 0; g < 30; g++) { var d = deadline(s), p = s.p; if (d === null || now < d) break;
      if (p.k === 'hold') { s.p = { k: 'ready', b: p.b, who: p.who, t: d, why: p.who }; }   /* držitel se neozval vůbec → pauza, ne ztráta života */
      else if (!s.li.teri || !s.li.miki) finish(s, d); else light(s, p.b + 1, p.who, d); }
    return s;
  }
  /* další bomba po výbuchu vzniká z času, ve stavu na serveru je zatím pořád výbuch */
  function settle(s, now) { if (s.p.k === 'boom' && now >= deadline(s)) eff(s, deadline(s)); return s; }
  function act(s, a, c) {
    if ((s.v || 1) > VER) return null;
    /* slovo nebo výbuch, o kterém telefon držitele rozhodl včas, platí i když ho pomalá síť doručí po lhůtě (dokud nikdo nepokračoval) */
    if (a.t === 'pass' || a.t === 'boom') settle(s, c.now);
    var q = s.p, late = (a.t === 'pass' || a.t === 'boom') && q.k === 'hold' && q.who === c.me && q.b === a.b && q.n === a.n && c.now < deadline(s) + T.LATE;
    if (a.t !== 'hb' && !late) eff(s, c.now);
    var g = { onAccept: function () { s.seed = String(a.seed); }, onStart: function (s, now) { light(s, s.p.b || 1, s.p.who || s.first, now); }, finish: finish };
    var x = R.act(s, a, c, g); if (x !== undefined) return x;
    var p = s.p, me = c.me, now = c.now; if (p.k !== 'hold' || p.who !== me || p.b !== a.b || p.n !== a.n) return null;
    if (a.t === 'boom') { if (!(a.ms >= p.left)) return null; boom(s, now); return R.OK; }
    if (a.t === 'pass') {
      var w = R.norm(a.w || '').replace(/ /g, ''); if (w.indexOf(p.s) < 0 || w.length < 3 || w.length > 30 || s.w.indexOf(w) >= 0 || !(a.ms >= 0) || a.ms >= p.left) return null;
      s.w.push(w); s.c[me]++; var lw = String(a.w).replace(/ /g, '').slice(0, 30); if (!s.lg || w.length > R.norm(s.lg[1]).length) s.lg = [me, lw]; if (s.w.length > 260) s.w.shift(); var n = p.n + 1, y = pickS(s, p.b, n); s.sy.push(y); if (s.sy.length > 80) s.sy.shift();
      /* kdo bombu chytí, má vždy aspoň chvilku; čím déle lítá, tím kratší */
      s.p = { k: 'hold', b: p.b, n: n, who: R.other(me), left: Math.max(Math.max(T.FLOORMIN, T.FLOOR - n * 180), Math.round(p.left - a.ms)), t0: now + T.FLY, s0: p.s0, s: y, lw: lw }; return R.OK;
    }
    return null;
  }
  Z.core = { VER: VER, T: T, LIVES: LIVES, S: S, IX: IX, level: level, create: create, eff: eff, act: act, settle: settle, score: function (s) { return s.li; }, ex: function (y) { return S[IX[y]].ex; } };
})(typeof window !== 'undefined' ? window : globalThis);

/* Bomba — scéna s bombou na polštářích, psaní slov naživo, výbuch a karty. */
(function (G) {
  'use strict';
  var Z = G.TukBOMBA = G.TukBOMBA || {}, R = G.TukRoom, C = Z.core, T = C.T;
  if (typeof document === 'undefined') return;
  var MOOD = [6000, 13000, 21000], SHOW = 1500, OUT = '#14151C';   /* výraz se řídí jen tím, jak dlouho bomba hoří, ne kolik zbývá */

  /* ---------- slovník hry Slova: jeden dlouhý text a hledání v něm (270 tisíc slov by jako seznam zabralo zbytečně moc paměti) ---------- */
  var RAW = null, FLAT = null, wait = null;
  Z.dict = function () {
    if (FLAT) return Promise.resolve(true); if (wait) return wait;
    wait = fetch('hry-slova-slovnik.txt').then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      t = '\n' + t.replace(/\r/g, '').toLowerCase().normalize('NFC') + '\n'; var f = t.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); RAW = f.length === t.length ? t : f; FLAT = f; wait = null; return true;
    }).catch(function () { wait = null; return false; });
    return wait;
  };
  /* slovo i s háčky; null = neznám; undefined = slovník není (pak se uzná vše, co vypadá jako slovo) */
  Z.look = function (w) { if (!FLAT) return /[aeiouylr]/.test(w) && !/(.)\1\1/.test(w) ? undefined : null; var i = FLAT.indexOf('\n' + w + '\n'); return i < 0 ? null : RAW.substr(i + 1, w.length); };

  /* ---------- kresby ---------- */
  function star(cx, cy, n, a, b, rot) { var s = ''; for (var i = 0; i < n * 2; i++) { var r = i % 2 ? b : a * (i % 4 ? 0.84 : 1), u = (rot || 0) + Math.PI * i / n; s += (i ? 'L' : 'M') + (cx + r * Math.sin(u)).toFixed(1) + ' ' + (cy - r * Math.cos(u)).toFixed(1); } return s + 'Z'; }
  var EYE = function (dx, rx, ry, pr, px, py) { return '<ellipse cx="' + (100 + dx) + '" cy="91" rx="' + rx + '" ry="' + ry + '" fill="#FBF5F0"/><circle cx="' + (100 + dx + px) + '" cy="' + (91 + py) + '" r="' + pr + '" fill="' + OUT + '"/><circle cx="' + (100 + dx + px - pr * 0.3) + '" cy="' + (91 + py - pr * 0.35) + '" r="' + (pr * 0.32).toFixed(1) + '" fill="#fff"/>'; };
  var DROP = function (x, y, k) { return '<path d="M' + x + ' ' + y + 'c' + 6 * k + ' ' + 9 * k + ' ' + 8 * k + ' ' + 12 * k + ' ' + 8 * k + ' ' + 17 * k + 'a' + 8 * k + ' ' + 8 * k + ' 0 0 1 ' + -16 * k + ' 0c0 ' + -5 * k + ' ' + 2 * k + ' ' + -8 * k + ' ' + 8 * k + ' ' + -17 * k + 'z" fill="#A9D8F2"/>'; };
  var LIN = function (d, w) { return '<path d="' + d + '" fill="none" stroke="#FBF5F0" stroke-width="' + (w || 5) + '" stroke-linecap="round" stroke-linejoin="round"/>'; };
  var FACE = [
    EYE(-25, 11, 13, 6.5, 1, 1) + EYE(25, 11, 13, 6.5, -1, 1) + LIN('M84 176q16 13 32 0'),
    EYE(-25, 12, 14, 6, 3, 2) + EYE(25, 12, 14, 6, 3, 2) + LIN('M66 74q8-7 17-4M117 70q9-3 17 4', 4.5) + LIN('M88 181h24'),
    EYE(-25, 13, 15, 5, 0, -1) + EYE(25, 13, 15, 5, 0, -1) + LIN('M64 76q8-9 19-9M117 67q11 0 19 9', 4.5) + LIN('M80 181q6-8 11 0t11 0 11 0 7-3') + DROP(158, 84, 0.8),
    EYE(-26, 15, 17, 4, 0, 0) + EYE(26, 15, 17, 4, 0, 0) + LIN('M58 78q6-14 20-15M122 63q14 1 20 15', 5) + '<ellipse cx="100" cy="184" rx="15" ry="11.500" fill="#FBF5F0"/><ellipse cx="100" cy="187" rx="10" ry="6.500" fill="#D4567A"/>' + DROP(163, 80, 1) + DROP(150, 160, 0.6)
  ];
  function bombSvg(txt, face) {
    return '<svg viewBox="0 0 200 222" aria-hidden="true"><path d="M139 43C146 22 164 14 176 25" fill="none" stroke="#8E6B40" stroke-width="10" stroke-linecap="round"/><path d="M139 43C146 22 164 14 176 25" fill="none" stroke="#DDBE8E" stroke-width="6.500" stroke-linecap="round" stroke-dasharray="4.500 5"/>' +
      '<g class="bo-sp"><path d="' + star(177, 26, 8, 22, 9) + '" fill="#F08A24"/><path d="' + star(177, 26, 7, 14, 6, 0.3) + '" fill="#F7C93E"/><circle cx="177" cy="26" r="4.500" fill="#FFFDF8"/></g>' +
      '<g transform="rotate(28 100 132)"><rect x="78" y="36" width="44" height="24" rx="6" fill="#4C5268" stroke="' + OUT + '" stroke-width="3"/><rect x="83" y="40" width="9" height="13" rx="3" fill="#8B92AB"/></g>' +
      '<circle cx="100" cy="134" r="83" fill="#2C303F" stroke="' + OUT + '" stroke-width="3"/><path d="M174 98A82 82 0 0 1 42 192A92 92 0 0 0 174 98Z" fill="#1D2029"/>' +
      '<path d="M31 124A71 71 0 0 1 66 71" fill="none" stroke="#fff" stroke-opacity=".82" stroke-width="10" stroke-linecap="round"/><circle cx="30.500" cy="144" r="5" fill="#fff" fill-opacity=".82"/>' +
      (face === undefined ? FACE.map(function (f, i) { return '<g class="bo-f f' + i + '">' + f + '</g>'; }).join('') : FACE[face]) +
      '<text class="bo-tx" x="100" y="154" text-anchor="middle" font-size="54" fill="#F7C93E" style="font-family:Fraunces,Georgia,serif;font-weight:600">' + txt + '</text></svg>';
  }
  function mark() { return bombSvg('KOL', 0); }
  function pillow(c, d, l) { return '<svg viewBox="0 0 220 74" aria-hidden="true"><ellipse cx="110" cy="66" rx="98" ry="7" fill="#000" fill-opacity=".22"/><path d="M14 22c-8-9 2-17 11-10C60 4 160 4 195 12c9-7 19 1 11 10 6 14 6 24 0 34 8 9-2 15-11 9-35 6-135 6-170 0-9 6-19 0-11-9-6-10-6-20 0-34Z" fill="' + c + '"/><path d="M14 56c-8 9 2 15 11 9 35 6 135 6 170 0 9 6 19 0 11-9 4-6 5-12 4-19-6 12-12 15-22 17-40 6-116 6-156 0-10-2-16-5-22-17-1 7 0 13 4 19Z" fill="' + d + '"/><path d="M40 17q70-10 140 0" fill="none" stroke="' + l + '" stroke-width="4" stroke-linecap="round"/></svg>'; }
  var HP = 'M12 21C5.500 16.200 2 12.600 2 8.400 2 5.300 4.300 3 7.200 3c2 0 3.800 1.100 4.800 2.900C13 4.100 14.800 3 16.800 3 19.700 3 22 5.300 22 8.400c0 4.200-3.500 7.800-10 12.600z';
  function heart(on, brk) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (brk ? '<g class="bo-hl"><path d="M12 21C5.500 16.200 2 12.600 2 8.400 2 5.300 4.300 3 7.200 3c2 0 3.800 1.100 4.800 2.900l-2 4 3.500 3-2.500 3.500z" fill="#E8556F"/></g><g class="bo-hr"><path d="M12 21l-1-4.600 2.500-3.500-3.500-3 2-4C13 4.100 14.800 3 16.800 3 19.700 3 22 5.300 22 8.400c0 4.200-3.500 7.800-10 12.600z" fill="#C73A58"/></g>' : '<path d="' + HP + '" ' + (on ? 'fill="#FF8FA3" stroke="#fff" stroke-width="1.400"' : 'fill="#000" fill-opacity=".16" stroke="#fff" stroke-opacity=".55" stroke-width="1.400"') + '/>') + '</svg>'; }
  function hearts(n, brk) { var h = ''; for (var i = 0; i < C.LIVES; i++) h += heart(i < n, brk && i === n); return h; }
  function burst() { return '<svg viewBox="0 0 300 300" aria-hidden="true"><path d="' + star(150, 150, 12, 148, 98) + '" fill="#D8542A"/><path d="' + star(150, 150, 11, 120, 78, 0.2) + '" fill="#F08A24"/><path d="' + star(150, 150, 10, 92, 60, 0.1) + '" fill="#F7C93E"/><path d="' + star(150, 150, 9, 66, 44, 0.3) + '" fill="#FFF6DD"/><text x="150" y="167" text-anchor="middle" font-size="46" fill="#7A2B12" transform="rotate(-8 150 150)" style="font-family:Fraunces,Georgia,serif;font-weight:600">BUM</text></svg>'; }

  var CSS = [
    '.bomba{--ar:#6A3B2C;--ar2:#80503F;--sh:#3A1E15;--dim:#EBD3C6}.bomba .tr-pl b{display:none}.bomba .tr-pl{padding:0 12px!important}.bomba .tr-fin{display:none}.bomba .tr-row{max-width:460px}.bomba .tr-off{bottom:auto;top:62px;max-width:420px;margin:0 auto;pointer-events:none}.bomba .tr-kb .sp{display:none}.bomba .tr-kb button{height:clamp(44px,6.4cqh,56px)}',
    '.bo-hs{display:flex;gap:2px}.bo-hs svg{width:18px;height:18px}.bo-no{font-size:13px;font-weight:600;color:var(--muted);white-space:nowrap}',
    '.bo-g{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px;align-items:center}',
    '.bo-st{flex:1 1 0;min-height:0;width:100%;max-width:780px;position:relative;container-type:size;--s:min(49cqw,64cqh,340px)}',
    '.bo-pi{position:absolute;bottom:0;width:44cqw;max-width:calc(var(--s)*1.3);left:26cqw;transform:translateX(-50%)}.bo-pi.miki{left:74cqw}.bo-pi>div{transform-origin:50% 100%}.bo-pi span{position:absolute;left:0;right:0;bottom:27%;text-align:center;color:#fff;font:600 clamp(14px,calc(var(--s)*.1),25px)/1 var(--serif)}',
    '.bo-bm{position:absolute;left:calc(26cqw - var(--s)/2);bottom:calc(var(--s)*.27);width:var(--s);z-index:3;pointer-events:none}.bo-bm.miki{left:calc(74cqw - var(--s)/2)}.bo-bm svg{width:100%;height:auto;overflow:visible}.bo-bm.out{visibility:hidden}.bo-bd{transform-origin:50% 96%}',
    '.bo-f{display:none}.bo-bd[data-m="0"] .f0,.bo-bd[data-m="1"] .f1,.bo-bd[data-m="2"] .f2,.bo-bd[data-m="3"] .f3{display:inline}.bo-bd[data-m="1"]{animation:boA 1.1s ease-in-out infinite}.bo-bd[data-m="2"]{animation:boB .42s ease-in-out infinite}.bo-bd[data-m="3"]{animation:boC .2s linear infinite}',
    '@keyframes boA{50%{transform:scale(1.025,.98)}}@keyframes boB{0%,100%{transform:rotate(-1.200deg)}50%{transform:rotate(1.200deg)}}@keyframes boC{0%,100%{transform:rotate(-1.800deg)}50%{transform:rotate(1.800deg) translateX(1.500px)}}',
    '.bo-sp{transform-origin:177px 26px;animation:boS .34s steps(1) infinite}@keyframes boS{0%{transform:scale(1)}25%{transform:scale(.8) rotate(24deg)}50%{transform:scale(1.14) rotate(8deg)}75%{transform:scale(.9) rotate(40deg)}}',
    '.bo-lw{position:absolute;bottom:calc(var(--s)*.46);left:26cqw;transform:translateX(-50%);max-width:46cqw;text-align:center}.bo-lw.miki{left:74cqw}.bo-lw>div{display:inline-block;max-width:100%;padding:.34em .7em .4em;border-radius:.8em;background:var(--cream);color:#2B1E22;font:600 20px/1.15 var(--serif);white-space:nowrap;box-shadow:0 3px 0 var(--sh)}.bo-lw em,.bo-w em{font-style:normal;color:#B5421B}',
    '.bo-ln{flex:none;height:24px;font-size:clamp(15px,2.6cqmin,19px);line-height:24px;text-align:center;color:var(--cream);white-space:nowrap}.bo-ln b{font-weight:600;color:var(--gold)}.bo-ln.no{color:#2B1E22;background:#FFC9A8;border-radius:12px;padding:0 14px;font-weight:600}',
    '.bo-in{flex:none;width:100%;max-width:560px;height:clamp(46px,7cqh,62px);border-radius:14px;background:var(--sh);display:flex;align-items:center;justify-content:center;font:600 26px/1 var(--serif);text-transform:uppercase;letter-spacing:.03em;overflow:hidden;white-space:nowrap;padding:0 12px;box-shadow:inset 0 0 0 2px transparent}.bo-in.me{box-shadow:inset 0 0 0 2px var(--gold)}.bo-in em{font-style:normal;color:var(--gold)}.bo-in.empty{font:500 15px/1 var(--sans);text-transform:none;letter-spacing:0;color:var(--dim)}.bo-in.old{color:#C9A493}.bo-in.old em{color:inherit}.bo-in.me:not(.empty):not(.old)::after{content:"";width:2px;height:25px;margin-left:2px;background:var(--gold);animation:boD 1s steps(1) infinite}@keyframes boD{50%{opacity:0}}',
    '.kbd .bo-g{gap:5px}.kbd .bo-in{height:44px}.bo-g.wait .tr-kb{opacity:.3;pointer-events:none;transition:opacity .16s}',
    '.bo-fx{position:absolute;left:26cqw;bottom:calc(var(--s)*.27);width:calc(var(--s)*1.5);height:calc(var(--s)*1.5);margin-left:calc(var(--s)*-.75);margin-bottom:calc(var(--s)*-.1);z-index:4;pointer-events:none}.bo-fx.miki{left:74cqw}.bo-fx svg{width:100%;height:100%;overflow:visible}.bo-fx i{position:absolute;left:50%;top:50%;width:14%;height:14%;margin:-7%;border-radius:50%;background:#2C303F}.bo-fx i.s{background:#CDB3A6;width:26%;height:26%;margin:-13%}',
    '.bo-big{display:flex;gap:clamp(8px,2.4cqmin,16px);justify-content:center}.bo-big svg{width:clamp(40px,12cqmin,70px);height:auto;overflow:visible}.bo-hl,.bo-hr{transform-origin:12px 20px}.bo-hl{animation:boL .5s .35s cubic-bezier(.3,1.500,.5,1) both}.bo-hr{animation:boR .5s .35s cubic-bezier(.3,1.500,.5,1) both}@keyframes boL{to{transform:translateX(-.6px) rotate(-9deg)}}@keyframes boR{to{transform:translateX(.6px) rotate(9deg)}}',
    '.bo-ws{display:flex;flex-wrap:wrap;gap:9px;justify-content:center}.bo-w{padding:8px 15px 9px;border-radius:15px;background:var(--cream);color:#2B1E22;font:600 clamp(20px,5.4cqmin,29px)/1.15 var(--serif);box-shadow:0 4px 0 var(--sh)}',
    '.bo-two{display:flex;gap:12px;width:100%;max-width:460px}.bo-two>div{flex:1 1 0;min-width:0;padding:11px 8px 12px;border-radius:18px;background:#BE4668;color:#fff;font-size:14px;display:flex;flex-direction:column;align-items:center;gap:7px}.bo-two>.miki{background:#3F6C8F}.bo-two b{font:600 20px/1 var(--serif)}.bo-two .bo-hs svg{width:26px;height:26px}',
    '.bo-log{display:flex;flex-direction:column;gap:6px;width:100%;max-width:460px}.bo-log div{display:flex;align-items:center;gap:10px;padding:7px 13px;border-radius:13px;background:var(--ar2);font-size:15px;text-align:left}.bo-log i{flex:none;width:12px;height:12px;border-radius:50%;background:#E48BA3}.bo-log i.miki{background:#8CBDE0}.bo-log span{flex:1 1 0}',
    '@media (prefers-reduced-motion:reduce){.bomba *{animation:none!important;transition:none!important}.bo-hl{transform:translateX(-.6px) rotate(-9deg)}.bo-hr{transform:translateX(.6px) rotate(9deg)}}'
  ].join('\n');

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, KEY = 'tuk:bomba:h:' + view.id + ':' + me, HS = {}, no, D = null;
    var sh = null, hold = null, pend = null, landAt = 0, buf = '', old = false, err = '', errT = 0, peer = { k: '', t: '', no: '', at: 0 }, boomK = '', boomAt = 0, sentT = 0, trail = 0, brT = 0, visAt = Infinity;
    /* sh = co je nakreslené { k, b, n, who }, hold = { k, at } od kdy bombu opravdu vidím, pend = rozhodnutý tah, který se musí doručit */
    function kOf(p) { return p.b + '.' + p.n + '.' + p.t0; }
    function cur() { var E = X && X.E(); return E && E.p.k === 'hold' ? E.p : null; }
    function vis() { return document.visibilityState === 'visible'; }
    function up(s) { return s.toUpperCase(); }
    function save() { R.ls(KEY, JSON.stringify({ h: hold, p: pend })); }
    (function () { var s = R.lj(KEY); if (s) { hold = s.h || null; pend = s.p || null; } })();

    /* ---------- čas držení: jen u toho, kdo drží, a jen od chvíle, kdy to vidí; schovaná appka ho ale nezastaví ----------
       visAt = od kdy je appka bez přestávky vidět. Když byla vidět už před příletem, zpoždění způsobila síť a nepočítá se.
       Kdo měl appku schovanou nebo ji otevřel znovu, má k dobru jen 2,5 s. */
    function since(p, n) { return visAt <= p.t0 ? n : Math.min(n, p.t0 + 2500); }
    function held(p, n) { return Math.max(0, n - (hold && hold.k === kOf(p) ? hold.at : since(p, n))); }
    function onVis() { visAt = vis() ? X.now() : Infinity; }
    function clock() {
      var p = cur(), n = X.now(); if (!p || p.who !== me || n < p.t0 || n >= p.t0 + p.left + T.GRACE) return; var k = kOf(p); if (pend && pend.k === k) return;
      if ((!hold || hold.k !== k) && vis() && sh && sh.k === k && performance.now() >= landAt) { hold = { k: k, at: since(p, n) }; save(); }
      var ms = held(p, n); if (ms >= p.left) decide(p, { t: 'boom', b: p.b, n: p.n, ms: Math.round(ms) });
    }
    function decide(p, a) { pend = { k: kOf(p), a: a, at: 0, t: Date.now(), on: false }; save(); deliver(); }
    function deliver() {
      if (!pend || pend.on || Date.now() - (pend.at || 0) < 1200) return; var s = C.settle(R.clone(X.view().state), X.now()), q = pend;
      if (s.p.k !== 'hold' || kOf(s.p) !== q.k) return;
      if (!C.act(s, q.a, { me: me, now: X.now(), names: X.names })) { pend = null; save(); return; }
      q.at = Date.now(); q.on = true; X.act(q.a).then(function () { q.on = false; X.paint(); });
    }

    /* ---------- psaní ---------- */
    function mine() { var p = cur(); return p && p.who === me && !(pend && pend.k === kOf(p)) && sh && sh.k === kOf(p) && (p.n > 0 || X.now() >= p.t0) ? p : null; }
    function tell(why) {
      var p = cur(); if (!p || p.who !== me) return; clearTimeout(trail); var t = Date.now();
      if (why || t - sentT >= 90) { sentT = t; X.send('bt', { k: kOf(p), t: buf, o: old ? 1 : 0, no: why || '' }); } else trail = setTimeout(tell, 95 - (t - sentT));
    }
    function key(ch) { if (!mine() || !/^[a-z]$/.test(ch)) return; if (old) { buf = ''; old = false; } if (buf.length < 24) buf += ch; err = ''; line(); tell(); }
    function back() { if (!mine() || !buf) return; old = false; buf = buf.slice(0, -1); err = ''; line(); tell(); }
    function bad(t) { err = t; errT = Date.now(); old = true; X.haptic(25); line(); shake(D.inp); tell(t); }
    function shake(e) { R.anim(e, [{ transform: 'translateX(0)' }, { transform: 'translateX(-9px)' }, { transform: 'translateX(8px)' }, { transform: 'translateX(-5px)' }, { transform: 'none' }], { duration: 260 }); }
    function enter() {
      var p = mine(), w = buf, s; if (!p || !w || old) return; s = X.E();
      if (w.indexOf(p.s) < 0) return bad('Chybí tam ' + up(p.s)); if (w.length < 3) return bad('Aspoň tři písmena'); if (s.w.indexOf(w) >= 0) return bad('Už bylo');
      var o = Z.look(w); if (o === undefined) Z.dict(); if (o === null) return bad('Tohle slovo neznám');
      var ms = Math.round(held(p, X.now())); if (ms >= p.left) return; X.haptic(12); decide(p, { t: 'pass', b: p.b, n: p.n, w: o || w, ms: ms });
    }
    function msg(m) {
      if (m.e !== 'bt' || typeof m.k !== 'string') return; peer = { k: m.k, t: R.norm(String(m.t || '')).replace(/ /g, '').slice(0, 24), o: !!m.o, no: String(m.no || '').slice(0, 30), at: Date.now() };
      var p = cur(); if (D && p && p.who === ot && kOf(p) === m.k) { line(); if (m.no) shake(D.inp); }
    }

    /* ---------- scéna ---------- */
    function hl(box, w, s) { var i = R.norm(w).indexOf(s); box.textContent = ''; if (i < 0 || R.norm(w).length !== w.length) { box.textContent = w; return box; } box.appendChild(document.createTextNode(w.slice(0, i))); box.appendChild(el('em', null, w.substr(i, s.length))); box.appendChild(document.createTextNode(w.slice(i + s.length))); return box; }
    function build() {
      var pi = {}, st = el('div', 'bo-st'); ['teri', 'miki'].forEach(function (r) { var d = X.svg(r === 'teri' ? pillow('#CB5276', '#9C3553', '#E48BA3') : pillow('#4A7BA1', '#315A7A', '#86AFCB')); pi[r] = el('div', 'bo-pi ' + r, [d, el('span', null, X.names[r])]); pi[r]._s = d; st.appendChild(pi[r]); });
      var bd = X.svg(bombSvg(''), 'bo-bd'), bm = el('div', 'bo-bm', [bd]), lw = el('div', 'bo-lw', [el('div')]), fx = el('div', 'bo-fx'), ln = el('div', { class: 'bo-ln', role: 'status' }), inp = el('div', { class: 'bo-in empty', 'data-in': '1' }), kb = R.keyboard(el, { key: key, back: back, enter: enter }, { go: 'Poslat bombu' });
      [bm, lw, fx].forEach(function (e) { st.appendChild(e); }); D = { st: st, pi: pi, bm: bm, bd: bd, tx: bd.querySelector('.bo-tx'), lw: lw, fx: fx, ln: ln, inp: inp, kb: kb, g: el('div', 'bo-g wait', [st, ln, inp, kb]) };
      X.play.textContent = ''; X.play.appendChild(D.g);
    }
    function drop(keep) { if (D) { D.kb._off(keep); D = null; X.play.textContent = ''; } sh = null; }
    function text(t) { if (D._t === t) return; D._t = t; D.tx.textContent = t; D.tx.setAttribute('font-size', t.length < 3 ? 66 : (/[MW]/.test(t) ? 47 : 54)); D.tx.setAttribute('y', t.length < 3 ? 158 : 154); }
    function squash(r) { R.anim(D.pi[r]._s, [{ transform: 'none' }, { transform: 'scale(1.06,.8)' }, { transform: 'scale(.98,1.05)' }, { transform: 'none' }], { duration: 340, easing: 'ease-out' }); }
    /* nová bomba spadne shora, přihraná přeletí obloukem */
    function place(p) {
      if (sh && sh.b === p.b && sh.n === p.n && sh.who === p.who) { sh.k = kOf(p); return; }   /* totéž, jen si server přepsal čas */
      var from = sh, k = kOf(p), W = D.st.clientWidth, S = D.bm.clientWidth, H = D.st.clientHeight, a = null, fresh = X.now() < p.t0 + 900; D.bm.className = 'bo-bm ' + p.who; D.fx.textContent = '';
      if (from && from.b === p.b && from.who !== p.who && p.n > 0) {
        var dx = W * 0.48 * (p.who === 'miki' ? -1 : 1), hgt = Math.min(S * 0.75, Math.max(S * 0.2, H - S * 1.38 + 6)), f = [], rot = p.who === 'miki' ? 1 : -1;
        for (var i = 0; i <= 12; i++) { var u = i / 12; f.push({ transform: 'translate(' + (dx * (1 - u)).toFixed(1) + 'px,' + (-4 * hgt * u * (1 - u)).toFixed(1) + 'px) rotate(' + (rot * 16 * Math.sin(u * Math.PI * 2)).toFixed(1) + 'deg)' }); }
        a = R.anim(D.bm, f, { duration: T.FLY, easing: 'linear' }); landAt = performance.now() + (a ? T.FLY : 0);
      } else if (fresh) { a = R.anim(D.bm, [{ transform: 'translateY(' + -(H + 30) + 'px)', easing: 'cubic-bezier(.5,0,.9,.6)' }, { transform: 'none', offset: 0.55, easing: 'ease-out' }, { transform: 'translateY(-7%)', offset: 0.75, easing: 'ease-in' }, { transform: 'none' }], { duration: 640 }); landAt = performance.now() + (a ? 360 : 0); } else landAt = performance.now();
      if (a) setTimeout(function () { if (D && sh && sh.k === k) { squash(p.who); if (p.who === me) X.haptic(p.n ? 30 : 15); } }, Math.max(0, landAt - performance.now())); else if (p.who === me) X.haptic(20);
      sh = { k: k, b: p.b, n: p.n, who: p.who }; buf = ''; old = false; err = '';
      var E = X.E(), ps = E.sy[E.sy.length - 2], w = p.lw || ''; D.lw.style.display = p.n && w ? '' : 'none'; D.lw.className = 'bo-lw ' + R.other(p.who);
      if (p.n && w) { hl(D.lw.firstChild, w, ps); D.lw.firstChild.style.fontSize = Math.min(27, Math.max(17, W * 0.05), W * 0.7 / (w.length + 1.5)).toFixed(1) + 'px'; R.anim(D.lw.firstChild, [{ transform: 'scale(.5)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 260, easing: 'ease-out' }); }
    }
    function put(e, cls, kids) { var j = cls + '|' + (typeof kids === 'string' ? kids : kids[0] + '|' + kids[1]); if (e._j === j) return; e._j = j; e.className = cls; if (typeof kids === 'string') e.textContent = kids; else hl(e, kids[0], kids[1]); }
    function line() {
      var p = cur(); if (!D || !p) return; var my = p.who === me, n = X.now(), S = up(p.s), intro = p.n === 0 && n < p.t0, sending = my && pend && pend.k === kOf(p) && Date.now() - pend.t > 700, q = peer.k === kOf(p) ? peer : { t: '', no: '', at: 0 };
      var why = my ? (err && Date.now() - errT < 2200 ? err : '') : (q.no && Date.now() - q.at < 2200 ? q.no : ''); if (why) put(D.ln, 'bo-ln no', why);
      else if (intro) put(D.ln, 'bo-ln', p.b === 1 ? (my ? 'Začínáš. ' : 'Začíná ' + X.names[p.who] + '. ') + 'Najdi slovo s kouskem na bombě' : (my ? 'Bomba ' + p.b + ' začíná u tebe' : 'Bomba ' + p.b + ' začíná u ' + X.gen[p.who]));
      else { var j = 'L' + my + S + sending; if (D.ln._j !== j) { D.ln._j = j; D.ln.className = 'bo-ln'; D.ln.textContent = ''; if (sending) D.ln.textContent = 'Posílám, jen co se chytne síť'; else { D.ln.appendChild(document.createTextNode(my ? 'Napiš slovo, kde je ' : X.names[ot] + ' hledá slovo, kde je ')); D.ln.appendChild(el('b', null, S)); } } }
      var t = my ? buf : q.t, o = my ? old : q.o; if (intro) put(D.inp, 'bo-in empty', 'Připrav se'); else if (sending) put(D.inp, 'bo-in empty', ' '); else if (!t) put(D.inp, 'bo-in empty' + (my ? ' me' : ''), my ? 'Piš slovo' : X.names[ot] + ' přemýšlí'); else { put(D.inp, 'bo-in' + (my ? ' me' : '') + (o ? ' old' : ''), [t, p.s]); if (D._len !== t.length) { D._len = t.length; D.inp.style.fontSize = t.length > 10 ? Math.min(26, (D.inp.clientWidth - 34) / (t.length * 0.86)).toFixed(1) + 'px' : ''; } }
      if (D._len && /empty/.test(D.inp.className)) { D._len = 0; D.inp.style.fontSize = ''; }   /* dlouhé slovo se zmenší, ať nejsou uříznuté kraje */
      D.g.classList.toggle('wait', !mine());
    }
    function frame() {
      var p = cur(); if (!D || !p || !sh || sh.k !== kOf(p)) return; var n = X.now(), t = p.t0 - n, a = n - (p.s0 || p.t0), m = 0;
      text(p.n === 0 && t > 0 ? (t > 3000 ? '?' : String(Math.ceil(t / 1000))) : up(p.s)); while (m < 3 && a >= MOOD[m]) m++; if (D._m !== m) { D._m = m; D.bd.setAttribute('data-m', String(m)); }
      line();
    }
    function explode(p) {
      D.bm.className = 'bo-bm out ' + p.who; D.lw.style.display = 'none'; D.g.classList.add('wait'); D.fx.className = 'bo-fx ' + p.who; D.fx.innerHTML = burst(); var b = D.fx.firstChild, S = D.bm.clientWidth, i, e;
      put(D.ln, 'bo-ln', p.who === me ? 'Bouchla ti!' : 'Bouchla u ' + X.gen[p.who]); put(D.inp, 'bo-in empty', ' ');
      if (R.reduced()) { X.haptic(40); return; }
      X.haptic([90, 40, 180]);
      R.anim(b, [{ transform: 'scale(.15) rotate(-25deg)', easing: 'cubic-bezier(.1,.8,.3,1)' }, { transform: 'scale(1.16) rotate(4deg)', offset: 0.17 }, { transform: 'scale(1) rotate(0)', offset: 0.3 }, { transform: 'scale(1.03)', opacity: 1, offset: 0.8 }, { transform: 'scale(1.12)', opacity: 0 }], { duration: SHOW, fill: 'forwards' });
      for (i = 0; i < 16; i++) { var u = i / 16 * 6.283 + 0.2, r = S * (i % 2 ? 0.75 : 1.05); e = el('i', i % 2 ? 's' : ''); D.fx.insertBefore(e, b); R.anim(e, [{ transform: 'scale(.4)', opacity: 1 }, { transform: 'translate(' + (Math.cos(u) * r).toFixed(0) + 'px,' + (Math.sin(u) * r * 0.8 + (i % 2 ? -S * 0.2 : S * 0.25)).toFixed(0) + 'px) scale(' + (i % 2 ? 1.5 : 0.6) + ')', opacity: 0 }], { duration: i % 2 ? 1250 : 800, easing: 'cubic-bezier(.1,.7,.4,1)', fill: 'forwards' }); }
      var k = p.who === me ? 11 : 6; R.anim(X.arena, [0, -1, 0.9, -0.7, 0.55, -0.4, 0.2, 0].map(function (q, j) { return { transform: 'translate(' + (q * k).toFixed(1) + 'px,' + (j % 2 ? q * k * 0.6 : -q * k * 0.4).toFixed(1) + 'px)' }; }), { duration: 520 }); squash(p.who);
    }
    function words(y) { return el('div', 'bo-ws', C.ex(y).map(function (w) { return hl(el('div', 'bo-w'), w, y); })); }

    var g = {
      id: 'bomba', VER: C.VER, act: C.act, eff: C.eff, score: C.score, css: CSS, mark: mark, text: 'Posílejte si bombu slovy. Každý má tři srdíčka a u koho bouchne, o jedno přijde.',
      busyPhase: function (k) { return k === 'hold' || k === 'boom'; },
      init: function (x) { X = x; el = x.el; onVis(); document.addEventListener('visibilitychange', onVis); no = el('div', 'bo-no'); x.mid.appendChild(no); ['teri', 'miki'].forEach(function (r) { var h = HS[r] = el('div', { class: 'bo-hs', 'data-hs': r }), q = x.root.querySelector('[data-pl="' + r + '"]'); q.insertBefore(h, q.querySelector('b')); }); Z.dict(); },
      msg: msg, joined: function () { if (mine()) tell(); },
      paint: function (E, k, n, x) {
        var p = E.p;
        /* rozhodnutý tah se vrátil, protože síť selhala: nech ho nakreslený (jinak by bomba skákala tam a zpátky) a zkoušej dál */
        if (pend) { if (k !== 'hold' || kOf(p) !== pend.k) pend.shown = true; else if (pend.shown) { if (D) line(); return; } }
        ['teri', 'miki'].forEach(function (r) { var h = HS[r], v = E.li[r]; if (h._n === v) return; var less = h._n > v; h._n = v; h.setAttribute('aria-label', 'životy: ' + v); h.innerHTML = hearts(v); if (less) R.anim(h.children[v], [{ transform: 'scale(1)' }, { transform: 'scale(1.9)' }, { transform: 'scale(1)' }], { duration: 600, easing: 'ease-out' }); });
        var bn = (k === 'hold' || k === 'boom') ? 'Bomba ' + p.b : ''; if (no.textContent !== bn) no.textContent = bn;
        if (k === 'hold') {
          x.show(true); x.card(null); if (!D) build(); boomK = '';
          if (!sh || sh.k !== kOf(p)) place(p);
          frame();
        } else if (k === 'boom') {
          if (boomK !== p.b + '.' + p.t && !(boomK && boomK.split('.')[0] === String(p.b))) { boomK = p.b + '.' + p.t; boomAt = Date.now(); if (D && sh && sh.b === p.b && n - p.t < 3000) { sh = null; x.card(null); x.show(true); explode(p); } else boomAt = 0; }
          if (Date.now() - boomAt < (R.reduced() ? 900 : SHOW)) return;
          x.show(false); var over = !E.li[p.who];
          x.card('boom|' + p.b, function () { return x.box([el('div', 'tr-tag', p.n ? p.n + ' ' + R.plural(p.n, 'slovo', 'slova', 'slov') + ' a dost' : 'Hned na začátku'), el('h3', { 'data-boom': p.who, text: p.who === me ? 'Bouchla ti!' : 'Bouchla u ' + x.gen[p.who] }), x.svg(hearts(E.li[p.who], true), 'bo-big'), el('p', null, 'Na ' + up(p.s) + ' šlo třeba'), words(p.s), over ? null : el('div', 'tr-sm', p.who === me ? 'Další bomba začíná u tebe.' : 'Další bomba začíná u ' + x.gen[p.who] + '.')], ' pop'); });
        } else drop();
      },
      tick: function () { deliver(); if (!FLAT && X.once('dict', 4000)) Z.dict(); },
      head: function (E) { return E.p.why === 'konec' ? 'Hra ukončena' : null; },
      done: function (E, x) {
        var two = el('div', 'bo-two', ['teri', 'miki'].map(function (r) { var h = x.svg(hearts(E.li[r]), 'bo-hs'); return el('div', r, [el('b', null, x.names[r]), h, el('span', null, E.c[r] + ' ' + R.plural(E.c[r], 'slovo', 'slova', 'slov'))]); }));
        return [two, E.lg ? el('p', null, 'Nejdelší slovo: ' + E.lg[1] + ' (' + x.names[E.lg[0]] + ')') : null, el('div', 'bo-log', E.log.map(function (l) { return el('div', null, [el('i', l[1]), el('span', null, 'Bouchla u ' + x.gen[l[1]] + ' na ' + up(l[3])), el('span', { style: 'flex:none;color:var(--dim)' }, l[2] + ' ' + R.plural(l[2], 'slovo', 'slova', 'slov'))]); }))];
      },
      destroy: function () { document.removeEventListener('visibilitychange', onVis); clearInterval(iv); clearTimeout(trail); if (D) D.kb._off(); D = null; }
    };
    var iv = setInterval(function () { if (!X || !X.E()) return; clock(); frame(); if (X.E().p.k === 'boom' && boomAt && Date.now() - boomAt < SHOW + 200) X.paint(); }, 60);
    var o = R.mount(stage, api, view, g); o._z = { sh: function () { return sh; }, hold: function () { return hold; }, pend: function () { var p = cur(); return pend && p && pend.k === kOf(p) ? pend : null; }, buf: function () { return buf; }, held: function () { var p = cur(); return p ? held(p, X.now()) : null; } }; return o;
  };
  var RULES = 'Bomba s kouskem slova, třeba KOL, je u jednoho z vás. Napiš české slovo, které ten kousek obsahuje, třeba školka, a bomba přeletí k druhému s novým kouskem.\nSlovo musí mít aspoň tři písmena a v jednom zápase smí padnout jen jednou. Háčky a čárky psát nemusíš.\nDoutnák je skrytý. Bomba se tváří čím dál hůř, ale kdy přesně bouchne, neprozradí.\nU koho bouchne, přijde o srdíčko. Kdo přijde o všechna tři, prohrál.\nPomalý internet nevadí: čas běží, až když bombu opravdu vidíš.';
  if (G.TukGames) G.TukGames.register({
    id: 'bomba', name: 'Bomba', icon: '💣', live: true,
    blurb: 'Naživo: najdi slovo a pošli bombu dál, než bouchne.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Bomba', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
