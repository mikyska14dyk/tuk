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

/* Vzdušný hokej — jádro. Do sedmi gólů. Do stavu jde jen gól, pauza a konec; pohyb nese živý kanál (20_eng.js).
   Fáze: invite → ready → play(i = kolikátý puk) … → end → done. Čisté funkce (test: thokej_unit.js). */
(function (G) {
  'use strict';
  var Z = G.TukHOKEJ = G.TukHOKEJ || {}, R = G.TukRoom;
  var WIN = 7, VER = 1, T = { FIRST: 3600, GAP: 2900, BOTH: 4000 };
  function create(by, first, bonus) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', b: bonus === false ? 0 : 1, seed: '', log: [], hb: {}, p: { k: 'invite' } }; }
  function score(s) { var o = { teri: 0, miki: 0 }; s.log.forEach(function (l) { o[R.other(l.l)]++; }); return o; }
  /* podává ten, komu padl gól */
  function server(s, i) { return i > 0 && s.log[i - 1] ? s.log[i - 1].l : s.first; }
  /* bonus platí pro celý puk a pro oba stejně; první dva puky jsou vždy obyčejné, dva bonusy po sobě nepřijdou */
  function bonus(s, i) {
    if (!s.b) return ''; var last = '', b = '';
    for (var j = 2; j <= i; j++) { var r = R.rng(R.hash(s.seed + ':bonus:' + j)); b = !last && r() < 0.42 ? (r() < 0.5 ? 'dva' : 'siroka') : ''; last = b; }
    return i < 2 ? '' : b;
  }
  function next(s, t, gap) { s.p = { k: 'play', i: s.log.length, t0: t + gap }; }
  function finish(s, t) { var a = score(s), full = a.teri >= WIN || a.miki >= WIN; s.p = { k: 'end', t: t, w: full ? (a.teri > a.miki ? 'teri' : 'miki') : 'draw', why: full ? '' : 'konec' }; }
  function eff(s) { return s; }
  function act(s, a, c) {
    if ((s.v || 1) > VER) return null;
    var x = R.act(s, a, c, { onAccept: function () { s.seed = String(a.seed); }, onStart: function (s, now) { next(s, now, T.FIRST); }, finish: finish }); if (x !== undefined) return x;
    var p = s.p, me = c.me, now = c.now, l;
    if (p.k !== 'play') return null;
    if (a.t === 'pauza') { if (a.i !== p.i) return null; s.p = { k: 'ready', i: p.i, t: now, why: me }; return R.OK; }
    if (a.t === 'gol') {      /* hlásí ho jen ten, komu padl */
      if (a.i === p.i) { if (now < p.t0) return null; }
      else { l = s.log[a.i]; if (a.i !== p.i - 1 || !l || l.b !== 'dva' || l.l === me || l.d || now - l.t > T.BOTH) return null; }   /* dva puky: oba góly ve stejné chvíli platí */
      l = { l: me, t: now, r: Math.max(0, Math.min(999, Math.round(a.r) || 0)) }; if (a.i === p.i) { var b = bonus(s, p.i); if (b) l.b = b; } else l.d = 1;
      s.log.push(l); var q = score(s); if (q.teri >= WIN || q.miki >= WIN) finish(s, now); else next(s, now, T.GAP); return R.OK;
    }
    return null;
  }
  Z.core = { VER: VER, WIN: WIN, T: T, create: create, score: score, server: server, bonus: bonus, eff: eff, act: act };
})(typeof window !== 'undefined' ? window : globalThis);

/* Vzdušný hokej — fyzika a síť. Bez obrazu, čas dostává zvenku (test: thokej_unit.js hraje robot proti robotovi).

   Kdo má puk na své půlce, ten ho počítá. U půlicí čáry ho předá zprávou (kde, jak rychle, kdy) a druhý v něm pokračuje PŘESNĚ OD ČÁRY,
   ať zpráva letěla jakkoli dlouho. Zpoždění tedy nikomu neubírá čas na zákrok, „zmizí" na cizí půlce: tam se puk kreslí z předpovědi
   a o tu chvíli zpomalí. Předání se opakuje, dokud ho druhý nepotvrdí (n = kolikátá výměna; sudá patří podávajícímu).
   Každý počítá ve vlastní soustavě: svou branku má dole. Zprávy druhého se otočí o 180°. Časy ve zprávách jsou hodiny odesílatele. */
(function (G) {
  'use strict';
  var Z = G.TukHOKEJ = G.TukHOKEJ || {};
  var F = { W: 600, H: 940, M: 470, RP: 27, RM: 46, RC: 80, GW: 236, GB: 350, NET: 58, VM: 2800, CAP: 1120, MAX: 1720, UP: 0.03, E: 0.8, WALL: 0.93, FR: 0.1 };
  var DT = 1000 / 240, RS = F.RP + F.RM, LEAD = 120, HOLD = 7000, BACK = 1800, SILENT = 1000, SEND = 66, IDLE = 200, MINGAP = 30;
  F.HOLD = HOLD; F.RS = RS;
  function cap(n) { return Math.min(F.MAX, F.CAP * (1 + F.UP * n)); }
  function r1(v) { return Math.round(v * 10) / 10; }
  /* puk o h ms dál: tření, mantinely, oblé rohy, tyče. Vrací sílu nárazu. noGoal = za brankovou čáru ho nepustí (cizí půlka, gól musí potvrdit druhý) */
  function move(p, h, gw, noGoal) {
    var s = h / 1000, k = Math.exp(-F.FR * s), W = F.W, H = F.H, r = F.RP, hit = 0, top = p.y < H / 2, cx = W / 2, g = gw / 2;
    p.x += p.vx * s; p.y += p.vy * s; p.vx *= k; p.vy *= k;
    var y = top ? p.y : H - p.y, vy = top ? p.vy : -p.vy, x = p.x, vx = p.vx, q;     /* y = vzdálenost od bližší čáry */
    if (y < 0) { q = g - r; if (x < cx - q) { x = cx - q; if (vx < 0) { hit = -vx; vx = -vx * 0.5; } } else if (x > cx + q) { x = cx + q; if (vx > 0) { hit = vx; vx = -vx * 0.5; } } }
    else {
      var ax = x < cx ? x : W - x, sx = x < cx ? 1 : -1, C = F.RC;
      if (ax < C && y < C) { var dx = C - ax, dy = C - y, d = Math.hypot(dx, dy); if (d > C - r) { var nx = dx / d * sx, ny = dy / d, vn = vx * nx + vy * ny; ax = C - dx / d * (C - r); y = C - dy / d * (C - r); x = sx > 0 ? ax : W - ax; if (vn < 0) { hit = -vn; vx -= (1 + F.WALL) * vn * nx; vy -= (1 + F.WALL) * vn * ny; } } }
      else {
        if (ax < r) { x = sx > 0 ? r : W - r; if (vx * sx < 0) { hit = Math.abs(vx); vx = -vx * F.WALL; } }
        if (y < r) {
          var off = Math.abs(x - cx); if (off >= g) { y = r; if (vy < 0) { hit = -vy; vy = -vy * F.WALL; } }
          else { var px = x < cx ? cx - g : cx + g, ex = x - px, e = Math.hypot(ex, y); if (e < r && e > 0.01) { var mx = ex / e, my = y / e, vm = vx * mx + vy * my; x = px + mx * r; y = my * r; if (vm < 0) { hit = -vm; vx -= (1 + F.WALL) * vm * mx; vy -= (1 + F.WALL) * vm * my; } } }
        }
      }
    }
    if (noGoal && y < 3) { y = 3; }
    p.x = x; p.y = top ? y : H - y; p.vx = vx; p.vy = top ? vy : -vy; return hit;
  }
  function flip(a) { return { x: F.W - a[0], y: F.H - a[1], vx: -a[2], vy: -a[3] }; }
  function put(p, s) { p.x = s.x; p.y = s.y; p.vx = s.vx; p.vy = s.vy; }

  /* o = { now, sid, send(zpráva), fx(co, x, y, síla, čí), goal({ i, r }), peerGoal(i) } */
  function Eng(o) {
    this.o = o; this.T = o.now; this.now = o.now; this.i = -1; this.gw = F.GW; this.P = [];
    this.m = { x: F.W / 2, y: F.H - 150, vx: 0, vy: 0 }; this.tg = { x: F.W / 2, y: F.H - 150 }; this.path = [];
    this.om = { x: F.W / 2, y: 150, q: [] };
    this.off = null; this.offT = 0; this.pOff = null; this.tr = []; this.lastIn = -1e9; this.lastT = -1e9; this.ps = null; this.pz = 0; this.oi = -1;
    this.start = Infinity; this.frz = false; this.cd = null; this.dead = false; this.gm = null; this.pg = false; this.sent = -1e9; this.evt = false; this.sm = { x: 0, y: 0 }; this.count = 0;
  }
  var E = Eng.prototype;
  E.mineAt = function (p, n) { return (n % 2 === 0) === p.sv; };
  /* nový puk (bod): i = pořadí, sv = podávám já, bon = bonus, start = kdy se smí hrát, sav = uložený rozehraný stav */
  E.point = function (i, sv, bon, start, sav) {
    var self = this, L = bon === 'dva' ? [sv, !sv] : [sv]; this.i = i; this.gw = bon === 'siroka' ? F.GB : F.GW; this.start = start; this.dead = false; this.gm = null; this.pg = false; this.cd = null; this.frz = false;
    this.P = L.map(function (s, k) { var x = F.W / 2, y = F.M + (s ? 150 : -150); return { id: k, sv: s, n: 0, own: s, x: x, y: y, vx: 0, vy: 0, ex: 0, ey: 0, hold: 0, t0: 0, rel: null, hand: null, ack: true, inc: null, q: [], d: null, est: null, sync: true, rate: 1, hk: null, lk: -1e12, lag: 0 }; });
    if (sav && sav.i === i && sav.P && sav.P.length === this.P.length) { sav.P.forEach(function (q, k) { var p = self.P[k]; p.n = q.n; p.own = q.own && self.mineAt(p, q.n); put(p, q); p.hold = q.hold || 0; if (q.hand) { p.hand = { n: q.hand.n, t: self.now, x: q.hand.x, y: q.hand.y, vx: q.hand.vx, vy: q.hand.vy }; p.ack = false; } }); this.frz = true; if (sav.gm) { this.gm = sav.gm; this.dead = true; } }
    this.evt = true;
  };
  E.save = function () { return { i: this.i, gm: this.gm, P: this.P.map(function (p) { var h = p.rel || (p.ack ? null : p.hand), o = p.own && !p.rel; return { n: p.rel ? p.rel.n : p.n, own: o, x: r1(p.x), y: r1(p.y), vx: r1(p.vx), vy: r1(p.vy), hold: Math.round(p.hold), hand: h }; }) }; };
  /* prst: body v jednotkách hřiště, popořadě tak, jak přišly */
  E.aim = function (x, y) { this.path.push(x, y); };
  E.run = function () { return !this.frz && !this.dead && this.T >= this.start; };
  E.alive = function (now) { return now - this.lastIn < SILENT; };

  E.mallet = function (x, y) {
    var m = this.m, s = DT / 1000, dx = x - m.x, dy = y - m.y, d = Math.hypot(dx, dy), mx = F.VM * s; if (d > mx) { dx *= mx / d; dy *= mx / d; }
    m.vx += (dx / s - m.vx) * 0.22; m.vy += (dy / s - m.vy) * 0.22; m.x += dx; m.y += dy; this.keep();
  };
  E.keep = function () {
    var m = this.m, r = F.RM; m.x = Math.max(r, Math.min(F.W - r, m.x)); m.y = Math.max(F.M + F.NET, Math.min(F.H - r, m.y));
    var ax = Math.min(m.x, F.W - m.x), ay = F.H - m.y, C = F.RC; if (ax < C && ay < C) { var dx = C - ax, dy = C - ay, d = Math.hypot(dx, dy); if (d > C - r) { ax = C - dx / d * (C - r); m.y = F.H - (C - dy / d * (C - r)); m.x = m.x < F.W / 2 ? ax : F.W - ax; } }
  };
  E.touch = function (p, solid) {
    var m = this.m, dx = p.x - m.x, dy = p.y - m.y, d = Math.hypot(dx, dy); if (d >= RS) return; if (d < 0.01) { dx = 0; dy = -1; d = 1; }
    var nx = dx / d, ny = dy / d, into = m.vx * nx + m.vy * ny;
    if (!solid) {
      var vn = (p.vx - m.vx) * nx + (p.vy - m.vy) * ny;
      if (vn < 0) {
        p.vx -= (1 + F.E) * vn * nx; p.vy -= (1 + F.E) * vn * ny; var v = Math.hypot(p.vx, p.vy), c = cap(p.n); if (v > c) { p.vx *= c / v; p.vy *= c / v; }
        if (-vn > 60) { p.hk = { t: this.T, x: p.x, y: p.y, vx: p.vx, vy: p.vy }; this.evt = true; this.o.fx('hit', m.x + nx * F.RM, m.y + ny * F.RM, -vn, true); }
      }
      if (into < 60) { p.x = m.x + nx * RS; p.y = m.y + ny * RS; move(p, 0, this.gw); if (Math.hypot(p.x - m.x, p.y - m.y) > RS - 0.5) return; dx = p.x - m.x; dy = p.y - m.y; d = Math.hypot(dx, dy) || 1; nx = dx / d; ny = dy / d; }
    }
    /* pálka puk nepřeskočí ani neprotlačí, zastaví se o něj */
    m.x = p.x - nx * RS; m.y = p.y - ny * RS; this.keep();
  };
  /* převzetí puku u čáry (test ho umí vyměnit za jinou variantu) */
  E.take = function (p, h) { put(p, h); };
  E.step = function () {
    var i, p, run, self = this; this.T += DT; run = this.run();
    for (i = 0; i < this.P.length; i++) {
      p = this.P[i];
      if (p.inc && run && this.off !== null && this.T >= p.inc.t + this.off + p.lag) { var ox = p.x + p.ex, oy = p.y + p.ey; this.take(p, p.inc); p.n = p.inc.n; p.own = true; p.t0 = this.T; p.hold = 0; p.lag = 0; p.hk = null; p.inc = null; p.hand = null; p.ack = true; p.rel = null; p.q = []; p.ex = ox - p.x; p.ey = oy - p.y; if (Math.hypot(p.ex, p.ey) > 160) p.ex = p.ey = 0; this.evt = true; }
      if (!p.own) continue;
      if (p.rel) { this.fly(p, DT); this.touch(p, true); if (this.T >= p.rel.t) this.give(p); continue; }
      if (!run) { this.touch(p, true); continue; }
      this.fly(p, DT); this.touch(p, false); p.hold += DT;
      if (p.y > F.H + F.RP * 0.7) { this.dead = true; this.gm = { i: this.i, r: p.n, id: p.id }; this.evt = true; this.o.goal(this.gm); return; }
      if (p.hold > HOLD) { p.vx = p.x < F.W / 2 ? 90 : -90; p.vy = -620; this.commit(p, true); this.o.fx('push', p.x, p.y, 300, true); continue; }
      if (p.vy < 0) { if (p.y <= F.M) this.commit(p); else if (-p.vy > 350 && (p.y - F.M) / -p.vy * 1000 <= LEAD) this.commit(p); }
    }
    if (run && this.P.length === 2 && this.P[0].own && this.P[1].own && !this.P[0].rel && !this.P[1].rel) this.pair(this.P[0], this.P[1]);
  };
  E.fly = function (p, h) { var f = move(p, h, this.gw); if (f > 90) this.o.fx('wall', p.x, p.y, f, p.own); };
  E.pair = function (a, b) {
    var dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy), R = 2 * F.RP; if (d >= R || d < 0.01) return; var nx = dx / d, ny = dy / d, v = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny, z = (R - d) / 2;
    a.x -= nx * z; a.y -= ny * z; b.x += nx * z; b.y += ny * z; if (v < 0) { a.vx += v * nx; a.vy += v * ny; b.vx -= v * nx; b.vy -= v * ny; this.evt = true; if (v < -60) this.o.fx('hit', a.x + nx * F.RP, a.y + ny * F.RP, -v, true); }
  };
  /* předání: kousek před čárou je osud puku daný, zpráva tak vyrazí až o LEAD dřív a schová výkyvy sítě */
  E.commit = function (p) { var c = { x: p.x, y: p.y, vx: p.vx, vy: p.vy }, k = 0; while (c.y > F.M && k < 900) { move(c, DT, this.gw); k++; } p.rel = { n: p.n + 1, t: this.T + k * DT, x: r1(c.x), y: r1(c.y), vx: r1(c.vx), vy: r1(c.vy), hk: p.hk && this.T - p.hk.t < 700 ? p.hk : null }; this.evt = true; };
  E.give = function (p) { var h = p.rel; put(p, h); p.own = false; p.n = h.n; p.hand = h; p.ack = false; p.rel = null; p.hk = null; p.lag = 0; p.q = []; p.est = p.pre && p.pre.n === h.n ? p.pre.t0 : h.t + (this.pOff === null ? 0 : this.pOff); p.sync = !!(p.pre && p.pre.n === h.n); if (p.sync) p.ack = true; p.d = p.est; p.rate = 1; };

  /* ---------- zprávy ---------- */
  E.pack = function () {
    var self = this, z = this.frz ? (this.cd === null ? -1 : Math.max(1, Math.round(this.cd - this.now))) : 0;
    var k = { s: this.o.sid, t: r1(this.T), f: this.off === null ? null : r1(this.off), i: this.i, z: z, m: [r1(this.m.x), r1(this.m.y), Math.round(this.m.vx), Math.round(this.m.vy)] };
    if (this.gm) k.g = this.gm.r + 1;
    k.p = this.P.map(function (p) {
      var a, h = p.rel || (p.ack ? null : p.hand); if (h) a = [h.n, 2, r1(h.t), h.x, h.y, h.vx, h.vy]; else if (p.own) a = [p.n, 1, r1(p.t0), r1(p.x), r1(p.y), r1(p.vx), r1(p.vy)]; else return [p.n, 0, r1(p.x), r1(p.y), r1(p.vx), r1(p.vy)];
      h = h ? h.hk : (p.hk && self.T - p.hk.t < 220 ? p.hk : null); if (h) a.push(r1(h.t), r1(h.x), r1(h.y), r1(h.vx), r1(h.vy)); return a;
    });
    return k;
  };
  E.flush = function (now) {
    var g = now - this.sent, act = Math.hypot(this.m.x - this.sm.x, this.m.y - this.sm.y) > 1 || this.P.some(function (p) { return p.own && (p.vx || p.vy) || !p.ack; });
    if (g < MINGAP || !(this.evt || g >= (act ? SEND : IDLE))) return; this.sent = now; this.evt = false; this.sm = { x: this.m.x, y: this.m.y }; this.count++; this.o.send(this.pack());
  };
  E.hear = function (k, now) {
    var self = this; if (!k || typeof k.t !== 'number' || !Array.isArray(k.m) || !Array.isArray(k.p)) return;
    if (k.s !== this.ps) { this.ps = k.s; this.tr = []; this.off = null; this.lastT = -1e9; this.om.q = []; this.P.forEach(function (p) { p.q = []; p.lk = -1e12; p.lag = 0; if (p.inc) p.inc.t = k.t; if (!p.own) { p.d = null; p.est = null; p.sync = true; } }); }
    this.lastIn = now; this.tr.push(now - k.t); if (this.tr.length > 30) this.tr.shift(); var a = this.tr.slice().sort(function (x, y) { return x - y; }); this.offT = a[Math.floor((a.length - 1) * 0.9)] + 14; if (this.off === null) this.off = this.offT;
    if (typeof k.f === 'number') this.pOff = k.f; var fresh = k.t > this.lastT; if (fresh) { this.lastT = k.t; this.pz = k.z; this.oi = k.i; this.om.q.push({ t: k.t, x: F.W - k.m[0], y: F.H - k.m[1], vx: -k.m[2], vy: -k.m[3] }); if (this.om.q.length > 12) this.om.q.shift(); }
    if (k.i !== this.i) return;
    if (k.g && !this.pg) { this.pg = true; this.dead = true; this.o.peerGoal(this.i); }
    k.p.forEach(function (e, j) {
      var p = self.P[j]; if (!p || !Array.isArray(e)) return;
      /* po díře ve zprávách se nic nedohání zrychleně: přehrává se dál od místa, kde obraz zůstal stát */
      if (!p.own && p.d !== null && p.sync && !self.pz) { var miss = now - self.off - p.lag - p.d; if (miss > 60) p.lag = Math.min(900, p.lag + miss); }
      var n = e[0], y = e[1], mine = self.mineAt(p, n);
      function kf(t, s, h) {
        if (h) { if (t <= p.lk) return; p.lk = t; if (p.d !== null && p.d > t + 12) { var z = Math.min(p.d - t, 900 - p.lag); if (z > 0) { p.lag += z; p.d -= z; } } }      /* o ráně se dozvídám pozdě: ukážu ji od pálky, ať mám na zákrok stejně času jako vždycky */
        s.t = t; s.h = h; p.q.push(s); p.q.sort(function (a, b) { return a.t - b.t; }); if (p.q.length > 16) p.q.shift(); }
      if (y === 2) {
        if (!mine || n < p.n || (n === p.n && p.own) || (p.inc && p.inc.n >= n)) return; if (p.own) p.own = false; if (e.length > 7) kf(e[7], flip([e[8], e[9], e[10], e[11]]), 1);
        var s = flip([e[3], e[4], e[5], e[6]]); s.n = n; s.t = e[2]; s.at = now; p.inc = s;
      } else if (y === 1) {
        if (mine) return;
        if (p.rel && n === p.rel.n) { p.pre = { n: n, t0: e[2] }; p.ack = true; }     /* převzal dřív, než u mě doletěl k čáře */
        else {
          if (n < p.n || p.rel) return; if (n > p.n || p.own) { p.n = n; p.own = false; p.inc = null; p.hand = null; p.q = []; p.d = null; p.est = null; p.sync = true; }
          p.ack = true; if (!p.sync) { p.sync = true; if (p.d !== null) p.d += e[2] - p.est; }
        }
        if (e.length > 7) kf(e[7], flip([e[8], e[9], e[10], e[11]]), 1); if (fresh) kf(k.t, flip([e[3], e[4], e[5], e[6]]), 0);
      } else if (y === 0 && mine && !p.own && !p.inc && !p.rel && n >= p.n && (n > 0 || p.sv)) {       /* druhý ví, že puk mám já, ale já jsem o něj přišel (znovuotevřená appka) */
        put(p, flip([e[2], e[3], e[4], e[5]])); if (p.y < F.M) p.y = F.M; p.n = n; p.own = true; p.t0 = self.T; p.hold = 0; p.hand = null; p.ack = true; p.q = []; self.frz = true; self.cd = null; self.evt = true;
      } else if (y === 0 && p.own && n > p.n && mine) { put(p, flip([e[2], e[3], e[4], e[5]])); if (p.y < F.M) p.y = F.M; p.n = n; p.t0 = self.T; self.frz = true; self.cd = null; self.evt = true; }
    });
  };

  /* ---------- cizí půlka: přehrávání z předpovědi ---------- */
  E.remote = function (p, f) {
    if (this.off === null || !this.alive(this.now)) return; p.lag = Math.max(0, p.lag - f * 0.05); var rt = this.now - this.off - p.lag, k, w;
    if (p.d === null) { k = p.q.pop(); p.q = []; if (!k) return; put(p, k); p.ex = p.ey = 0; p.d = rt; return; }
    if (this.pz || this.dead) { if (this.pz) { k = p.q.pop(); p.q = []; if (k) { this.jump(p, k); p.d = rt; } } return; }
    if (!p.sync && rt > p.est + 30) { w = rt - 30 - p.est; p.est += w; p.d += w; }                     /* ještě ho nepřevzal: předpověď počká */
    var a = p.d - rt, S = 140, zone = Math.max(60, Math.min(this.om.y + RS, F.M - 40));
    if (p.vy < -40) S = (p.y > zone ? p.y - zone : Math.max(4, p.y)) / -p.vy * 1000;
    w = a > 1 ? S / (S + a) : (a < -1 ? Math.min(1.35, 1 - a / 160) : 1); if (p.d > Math.max(this.lastT, p.est === null ? -1e12 : p.est) + 170 + (p.sync ? 0 : 600)) w = 0;
    p.rate += (w - p.rate) * (1 - Math.exp(-f / 45)); if (a < -500) { p.d = rt; p.rate = 1; }
    var to = p.d + f * p.rate, at = p.d;
    while (p.q.length && p.q[0].t <= to) { k = p.q.shift(); if (k.t > at) { this.glide(p, k.t - at); at = k.t; this.jump(p, k); } else { this.jump(p, k, at - k.t); } if (k.h) this.o.fx('hit', k.x, k.y, Math.hypot(k.vx, k.vy), false); }
    this.glide(p, to - at); p.d = to;
  };
  E.glide = function (p, ms) { while (ms > 0.01) { var h = Math.min(ms, DT), f = move(p, h, this.gw, true); if (f > 90) this.o.fx('wall', p.x, p.y, f, false); if (p.y > F.M && p.vy > 0) { p.y = F.M; return; } ms -= h; } };
  E.jump = function (p, k, late) { var ox = p.x + p.ex, oy = p.y + p.ey; put(p, k); if (late) { var h; while (late > 0.01) { h = Math.min(late, DT); move(p, h, this.gw, true); late -= h; } } p.ex = ox - p.x; p.ey = oy - p.y; if (Math.hypot(p.ex, p.ey) > 260) p.ex = p.ey = 0; };

  /* jeden snímek; vis = appka je vidět */
  E.frame = function (now, vis) {
    var f = now - this.now, self = this, i, n; this.now = now; if (f < 0) f = 0;
    if (f > 1200) { this.frz = true; this.cd = null; this.T = now; this.tr = []; f = 0; }                   /* appka spala: čas se nedohání */
    var ok = vis !== false && this.alive(now);
    if (!ok) { if (now >= this.start - 200 || this.frz) { this.frz = true; this.cd = null; } }
    else if (this.frz) { if (this.cd === null) { this.cd = Math.max(now + BACK, this.start); this.evt = true; } if (now >= this.cd) { this.frz = false; this.cd = null; this.evt = true; } }
    if (this.off !== null) { var dd = this.offT - this.off, lim = this.frz ? 1e9 : 0.08 * f; this.off += Math.abs(dd) > 500 ? dd : Math.max(-lim, Math.min(lim, dd)); }
    n = Math.floor((now - this.T) / DT); if (n > 24) { this.T = now - 24 * DT; n = 24; }                    /* zaseknutý snímek hráči nevezme víc než 100 ms */
    var pts = this.path, L = pts.length / 2, lx = this.tg.x, ly = this.tg.y;
    if (n > 0) {
      for (i = 0; i < n; i++) { if (L) { var u = (i + 1) / n * L, a = Math.min(L - 1, Math.ceil(u) - 1), b = u - a, x0 = a ? pts[2 * a - 2] : lx, y0 = a ? pts[2 * a - 1] : ly; this.tg.x = x0 + (pts[2 * a] - x0) * b; this.tg.y = y0 + (pts[2 * a + 1] - y0) * b; } this.mallet(this.tg.x, this.tg.y); this.step(); }
      this.path = [];
    }
    for (i = 0; i < this.P.length; i++) { var p = this.P[i], g = Math.exp(-f / 70); p.ex *= g; p.ey *= g; if (!p.own) this.remote(p, f); }
    this.opp(f); this.flush(now);
  };
  E.opp = function (f) {
    var q = this.om.q, o = this.om; if (!q.length || this.off === null) return; var rt = this.now - this.off, i = q.length - 1, x, y; while (i > 0 && q[i].t > rt) i--;
    var a = q[i], b = q[i + 1]; if (b && a.t <= rt) { var u = (rt - a.t) / (b.t - a.t); x = a.x + (b.x - a.x) * u; y = a.y + (b.y - a.y) * u; } else { var e = Math.max(0, Math.min(90, rt - a.t)) / 1000 * 0.8; x = a.x + a.vx * e; y = a.y + a.vy * e; }
    x = Math.max(F.RM, Math.min(F.W - F.RM, x)); y = Math.max(F.RM, Math.min(F.M - F.NET, y)); var g = 1 - Math.exp(-f / 22); o.x += (x - o.x) * g; o.y += (y - o.y) * g;
  };
  /* kde puk kreslit právě teď (dopočte zbytek pevného kroku) */
  E.at = function (p) { var r = p.own && (this.run() || p.rel) ? (this.now - this.T) / 1000 : 0; return { x: p.x + p.ex + p.vx * r, y: p.y + p.ey + p.vy * r }; };
  Z.F = F; Z.Eng = Eng; Z.move = move; Z.cap = cap; Z.net = { DT: DT, LEAD: LEAD, BACK: BACK, SILENT: SILENT };
})(typeof window !== 'undefined' ? window : globalThis);

/* Vzdušný hokej — kresba: javorový rám, leštěná ledová deska, soustružené pálky, puk, třísky a jiskry. Souřadnice hřiště 600 × 940, rám kolem 28. */
(function (G) {
  'use strict';
  var Z = G.TukHOKEJ = G.TukHOKEJ || {}, F = Z.F, R = G.TukRoom;
  if (typeof document === 'undefined') return;
  var RAIL = 28, FW = F.W + 2 * RAIL, FH = F.H + 2 * RAIL, COL = { teri: { a: '#D86885', b: '#BE4668', c: '#8F2F4C', t: '190,70,104' }, miki: { a: '#6D9CC0', b: '#3F6C8F', c: '#2A4C68', t: '63,108,143' } };
  Z.art = { RAIL: RAIL, FW: FW, FH: FH, COL: COL };
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function fit(cv, w, h) { var d = Math.min(3, G.devicePixelRatio || 1), W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; } return W / FW; }
  /* stůl: me dole, ot nahoře; gw = šířka branky */
  Z.art.table = function (cv, w, h, me, ot, gw) {
    var k = fit(cv, w, h), c = cv.getContext('2d'), r = R.rng(41), i, x, y, g; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, RAIL * k, RAIL * k);
    /* rám z javoru: spodní hrana, léta, lesk */
    rr(c, -RAIL, -RAIL, FW, FH, 58); c.save(); c.clip(); g = c.createLinearGradient(-RAIL, 0, F.W + RAIL, F.H); g.addColorStop(0, '#F0D6A8'); g.addColorStop(0.45, '#E2BE87'); g.addColorStop(1, '#D2A66B'); c.fillStyle = g; c.fillRect(-RAIL, -RAIL, FW, FH);
    c.lineWidth = 1.1; for (i = 0; i < 46; i++) { x = -RAIL + r() * FW; c.strokeStyle = 'rgba(132,84,38,' + (0.07 + r() * 0.15).toFixed(3) + ')'; c.beginPath(); c.moveTo(x, -RAIL); c.bezierCurveTo(x + 14 * (r() - 0.5), F.H * 0.3, x + 18 * (r() - 0.5), F.H * 0.7, x + 10 * (r() - 0.5), F.H + RAIL); c.stroke(); }
    for (i = 0; i < 2; i++) { y = i ? F.H : -RAIL; c.fillStyle = i ? '#D9B079' : '#EACB98'; c.fillRect(54, y, F.W - 108, RAIL); for (var j = 0; j < 9; j++) { c.strokeStyle = 'rgba(132,84,38,' + (0.08 + r() * 0.13).toFixed(3) + ')'; var q = y + 2 + r() * (RAIL - 4); c.beginPath(); c.moveTo(54, q); c.bezierCurveTo(200, q + 3 * (r() - 0.5), 400, q + 5 * (r() - 0.5), F.W - 54, q + 3 * (r() - 0.5)); c.stroke(); } c.strokeStyle = 'rgba(96,58,24,.45)'; c.beginPath(); c.moveTo(54, y); c.lineTo(54, y + RAIL); c.moveTo(F.W - 54, y); c.lineTo(F.W - 54, y + RAIL); c.stroke(); }
    c.restore(); c.lineWidth = 2.5; c.strokeStyle = 'rgba(255,247,226,.75)'; rr(c, -RAIL + 2.5, -RAIL + 2.5, FW - 5, FH - 5, 55); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(92,55,24,.55)'; rr(c, -RAIL + 1, -RAIL + 1, FW - 2, FH - 2, 57); c.stroke();
    /* leštěná deska */
    rr(c, 0, 0, F.W, F.H, F.RC); c.save(); c.clip(); g = c.createLinearGradient(0, 0, F.W, F.H); g.addColorStop(0, '#F9FCFD'); g.addColorStop(0.5, '#EAF2F5'); g.addColorStop(1, '#DCE9EE'); c.fillStyle = g; c.fillRect(0, 0, F.W, F.H);
    c.fillStyle = 'rgba(88,126,142,.20)'; for (y = 20; y < F.H; y += 30) for (x = 15; x < F.W; x += 30) { c.beginPath(); c.arc(x, y, 1.7, 0, 7); c.fill(); }
    /* čáry pod lakem */
    [[ot, 0, 1], [me, F.H, -1]].forEach(function (z) { var o = COL[z[0]]; c.fillStyle = z[0] === 'teri' ? 'rgba(244,150,176,.36)' : 'rgba(120,178,220,.34)'; c.beginPath(); c.arc(F.W / 2, z[1], gw / 2 + 34, 0, 7); c.fill(); c.strokeStyle = 'rgba(' + o.t + ',.62)'; c.lineWidth = 5; c.stroke(); c.strokeStyle = 'rgba(' + o.t + ',.34)'; c.lineWidth = 4; c.beginPath(); c.moveTo(0, z[1] + z[2] * 262); c.lineTo(F.W, z[1] + z[2] * 262); c.stroke(); });
    c.strokeStyle = 'rgba(151,106,52,.62)'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, F.M); c.lineTo(F.W, F.M); c.stroke(); c.lineWidth = 5; c.beginPath(); c.arc(F.W / 2, F.M, 92, 0, 7); c.stroke(); c.fillStyle = 'rgba(151,106,52,.62)'; c.beginPath(); c.arc(F.W / 2, F.M, 11, 0, 7); c.fill();
    /* odlesk okna a jemné škrábance */
    c.save(); c.rotate(-0.42); g = c.createLinearGradient(-60, 0, 210, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.35, 'rgba(255,255,255,.62)'); g.addColorStop(0.65, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(-60, -300, 270, 1700); c.fillStyle = 'rgba(255,255,255,.34)'; c.fillRect(262, -300, 34, 1700); c.restore();
    c.lineWidth = 0.9; for (i = 0; i < 46; i++) { x = r() * F.W; y = r() * F.H; var an = r() * 6.28, l = 20 + r() * 70; c.strokeStyle = r() < 0.5 ? 'rgba(255,255,255,.75)' : 'rgba(110,146,160,.16)'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + Math.cos(an + 0.2) * l / 2, y + Math.sin(an + 0.2) * l / 2, x + Math.cos(an) * l, y + Math.sin(an) * l); c.stroke(); }
    c.restore();
    /* stín mantinelu na desce */
    rr(c, 0, 0, F.W, F.H, F.RC); c.save(); c.clip(); for (i = 0; i < 6; i++) { c.strokeStyle = 'rgba(70,54,38,.075)'; c.lineWidth = 4 + i * 4.5; rr(c, -1, -3, F.W + 5, F.H + 7, F.RC); c.stroke(); } c.restore(); c.strokeStyle = '#8C6031'; c.lineWidth = 3; rr(c, 0, 0, F.W, F.H, F.RC); c.stroke();
    /* branky: tmavá kapsa v rámu, barevné tyče */
    [[ot, 0], [me, 1]].forEach(function (z) {
      var o = COL[z[0]], a = F.W / 2 - gw / 2, y0 = z[1] ? F.H : -RAIL; c.fillStyle = '#33241B'; c.fillRect(a, z[1] ? F.H - 2 : -RAIL + 5, gw, RAIL - 3); g = c.createLinearGradient(0, y0, 0, y0 + RAIL); g.addColorStop(z[1] ? 1 : 0, 'rgba(' + o.t + ',.95)'); g.addColorStop(z[1] ? 0 : 1, 'rgba(' + o.t + ',.15)'); c.fillStyle = g; c.fillRect(a, z[1] ? F.H - 2 : -RAIL + 5, gw, RAIL - 3);
      [a, a + gw].forEach(function (x) { c.fillStyle = 'rgba(50,34,22,.35)'; c.beginPath(); c.arc(x + 1.5, z[1] * F.H + 3, 12, 0, 7); c.fill(); c.fillStyle = o.c; c.beginPath(); c.arc(x, z[1] * F.H, 11.5, 0, 7); c.fill(); c.fillStyle = o.a; c.beginPath(); c.arc(x - 1.2, z[1] * F.H - 1.6, 8, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.6)'; c.beginPath(); c.arc(x - 3.2, z[1] * F.H - 4, 2.6, 0, 7); c.fill(); });
    });
  };
  /* předkreslené kotouče (jednou na velikost) */
  function disc(k, r, f) { var cv = document.createElement('canvas'), s = Math.ceil((r + 4) * 2 * k); cv.width = cv.height = s; var c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, s / 2, s / 2); f(c); cv._r = s / 2 / k; return cv; }
  function circ(c, x, y, r, f) { c.beginPath(); c.arc(x, y, r, 0, 7); c.fillStyle = f; c.fill(); }
  Z.art.sprites = function (k) {
    var S = { k: k };
    ['teri', 'miki'].forEach(function (w) {
      var o = COL[w]; S[w] = disc(k, F.RM, function (c) {
        var g; circ(c, 0, 0, F.RM, o.c); g = c.createLinearGradient(-30, -40, 30, 40); g.addColorStop(0, o.a); g.addColorStop(1, o.b); circ(c, 0, -1.5, F.RM - 3, g); c.lineWidth = 2; c.strokeStyle = 'rgba(255,255,255,.38)'; c.beginPath(); c.arc(0, -1.5, F.RM - 6, 3.5, 5.4); c.stroke();
        circ(c, 0, 0, 31, o.c); g = c.createRadialGradient(0, 0, 14, 0, 0, 30); g.addColorStop(0, o.c); g.addColorStop(1, o.b); circ(c, 0, 0, 29.5, g); circ(c, 3, 5, 21, 'rgba(30,18,12,.3)');
        g = c.createRadialGradient(-7, -9, 2, 0, 0, 22); g.addColorStop(0, '#FBE9C8'); g.addColorStop(0.55, '#E6C592'); g.addColorStop(1, '#C49355'); circ(c, 0, 0, 20.5, g); c.strokeStyle = 'rgba(132,84,38,.34)'; c.lineWidth = 1.2; [6, 11, 16].forEach(function (r) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }); circ(c, -7, -8, 4, 'rgba(255,255,255,.6)');
      });
    });
    ['#E8B23A', '#F3E7D3'].forEach(function (rg, n) { S['puck' + n] = disc(k, F.RP, function (c) { var g; circ(c, 0, 0, F.RP, '#1E1B1F'); g = c.createLinearGradient(-16, -20, 16, 22); g.addColorStop(0, '#5B545C'); g.addColorStop(1, '#2A262B'); circ(c, 0, -1, F.RP - 2, g); c.strokeStyle = rg; c.lineWidth = 3.6; c.beginPath(); c.arc(0, -0.500, 16, 0, 7); c.stroke(); circ(c, 0, -0.5, 6, rg); c.strokeStyle = 'rgba(255,255,255,.4)'; c.lineWidth = 1.8; c.beginPath(); c.arc(0, -1, F.RP - 4, 3.6, 5.2); c.stroke(); }); });
    return S;
  };
  function spr(c, s, x, y) { c.drawImage(s, x - s._r, y - s._r, 2 * s._r, 2 * s._r); }
  function shadow(c, x, y, r) { circ(c, x + 5, y + 8, r, 'rgba(58,44,34,.20)'); circ(c, x + 2.5, y + 4, r, 'rgba(58,44,34,.20)'); }
  /* o = { pucks:[{x,y,trail,hold,heat,a}], m, om, me, ot, sparks, flash } */
  Z.art.scene = function (cv, w, h, o) {
    var k = fit(cv, w, h), c = cv.getContext('2d'), i; if (!Z.art.S || Math.abs(Z.art.S.k - k) > 0.001) Z.art.S = Z.art.sprites(k); var S = Z.art.S;
    c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height); c.setTransform(k, 0, 0, k, RAIL * k, RAIL * k);
    if (o.flash) { c.globalAlpha = Math.max(0, o.flash.a); var fy = o.flash.top ? 0 : F.H, fg = c.createRadialGradient(F.W / 2, fy, 20, F.W / 2, fy, 330); fg.addColorStop(0, 'rgba(255,213,122,.95)'); fg.addColorStop(1, 'rgba(255,213,122,0)'); c.fillStyle = fg; c.save(); rr(c, 0, 0, F.W, F.H, F.RC); c.clip(); c.fillRect(0, 0, F.W, F.H); c.restore(); c.globalAlpha = 1; }
    o.pucks.forEach(function (p) { var t = p.trail; if (!t || t.length < 4) return; c.lineCap = 'butt'; for (i = 2; i < t.length; i += 2) { var u = i / t.length; c.strokeStyle = 'rgba(' + p.heat + ',' + (0.34 * u * u).toFixed(3) + ')'; c.lineWidth = F.RP * 1.5 * (0.25 + 0.75 * u); c.beginPath(); c.moveTo(t[i - 2], t[i - 1]); c.lineTo(t[i], t[i + 1]); c.stroke(); } });
    shadow(c, o.om.x, o.om.y, F.RM); shadow(c, o.m.x, o.m.y, F.RM);
    o.pucks.forEach(function (p) { c.globalAlpha = p.a; shadow(c, p.x, p.y, F.RP); spr(c, S['puck' + (p.id ? 1 : 0)], p.x, p.y); if (p.hold > 0) { c.strokeStyle = '#D8342F'; c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); c.arc(p.x, p.y, F.RP + 9, -1.57, -1.57 + 6.283 * p.hold); c.stroke(); } c.globalAlpha = 1; });
    c.globalAlpha = o.oa; spr(c, S[o.ot], o.om.x, o.om.y); c.globalAlpha = 1; spr(c, S[o.me], o.m.x, o.m.y);
    for (i = 0; i < o.sparks.length; i++) { var s = o.sparks[i], l = Math.max(0, 1 - s.t / s.l); c.globalAlpha = Math.min(1, l * 1.6); c.strokeStyle = s.c; c.lineWidth = s.w * (0.4 + 0.6 * l); c.lineCap = 'round'; c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 0.022, s.y - s.vy * 0.022); c.stroke(); } c.globalAlpha = 1;
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Vzdušný hokej — stůl, prst, hlášky, odolnost proti výpadkům a registrace v TukGames. */
(function (G) {
  'use strict';
  var Z = G.TukHOKEJ = G.TukHOKEJ || {}, R = G.TukRoom, C = Z.core, F = Z.F;
  if (typeof document === 'undefined') return;
  var A = Z.art, KB = 'tuk:hokej:bonus', PAUSE = 15000;
  var CSS = [
    '.hokej{--ar:#4B3527;--ar2:#654A38;--sh:#2C1E15;--dim:#E2CFBE;--gold:#E8B23A}.hk-to{font-size:13px;color:var(--muted);white-space:nowrap}',
    '.hk-g{position:absolute;inset:0;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}.hk-t{position:absolute;will-change:transform}.hk-t canvas{position:absolute;inset:0;width:100%;height:100%}.hk-t canvas.s{border-radius:9% / 5.900%;box-shadow:0 7px 0 #2C1E15,0 16px 20px rgba(0,0,0,.28)}',
    '.hk-b{position:absolute;display:flex;align-items:center;justify-content:center;pointer-events:none}.hk-w{position:relative;display:flex;justify-content:space-between;align-items:center;width:min(300px,86%);height:24px}.hk-w::before{content:"";position:absolute;left:-8px;right:-8px;top:50%;height:3px;margin-top:-1.500px;border-radius:2px;background:#C9A46C}.hk-w i{position:relative;width:20px;height:20px;border-radius:50%;background:#7A5B45;box-shadow:inset 0 -3px 0 rgba(0,0,0,.22);transition:background .3s,transform .3s}.hk-w i.on{transform:scale(1.2)}.hk-m .teri,.hk-m .miki{box-shadow:0 5px 0 rgba(60,40,28,.35)}.teri .hk-w i.on{background:#D4567A}.miki .hk-w i.on{background:#5B93BD}',
    '.hk-b.v .hk-w{flex-direction:column;width:34px;height:min(470px,84%)}.hk-b.v .hk-w::before{left:50%;right:auto;top:-8px;bottom:-8px;width:3px;height:auto;margin:0 0 0 -1.500px}.hk-b.v .hk-w i{width:34px;height:34px}',
    '.hk-m{position:absolute;left:0;right:0;top:50%;display:flex;justify-content:center;pointer-events:none;transform:translateY(-50%);z-index:3}.hk-m>div{max-width:86%;padding:13px 24px 15px;border-radius:22px;background:#FBF5F0;color:#2B1E22;text-align:center;box-shadow:0 5px 0 #C7B097}.hk-m b{display:block;font:600 clamp(25px,8cqw,42px)/1.1 var(--serif);text-wrap:balance}.hk-m small{display:block;margin-top:5px;font-size:clamp(14px,3.8cqw,18px);line-height:1.3;color:#6E595F;text-wrap:balance}.hk-m .teri{background:#BE4668;color:#fff}.hk-m .miki{background:#3F6C8F;color:#fff}.hk-m .teri small,.hk-m .miki small{color:#fff}',
    '.hk-m .n{width:96px;height:96px;padding:0;border-radius:50%;display:flex;align-items:center;justify-content:center}.hk-m .n b{font-size:54px;font-variant-numeric:lining-nums}',
    '.hk-no{position:absolute;inset:0;z-index:8;border-radius:inherit;background:var(--ar);display:flex;align-items:center;justify-content:center;padding:18px;overflow-y:auto}.hk-seq{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;max-width:420px}.hk-seq span{width:26px;height:26px;border-radius:50%;font:600 13px/26px var(--sans);text-align:center;color:#fff;font-variant-numeric:lining-nums}.hk-seq .teri{background:#BE4668}.hk-seq .miki{background:#3F6C8F}'
  ].join('\n');
  function mark() { return '<svg viewBox="0 0 120 120"><rect x="12" y="6" width="96" height="108" rx="20" fill="#E2BE87" stroke="#2C1E15" stroke-width="4"/><rect x="22" y="16" width="76" height="88" rx="13" fill="#EDF5F8" stroke="#8C6031" stroke-width="2.500"/><path d="M23 60h74" stroke="#B48A52" stroke-width="4"/><circle cx="60" cy="60" r="12" fill="none" stroke="#B48A52" stroke-width="3"/><path d="M45 15h30" stroke="#3F6C8F" stroke-width="6"/><path d="M45 105h30" stroke="#BE4668" stroke-width="6"/><circle cx="46" cy="36" r="12" fill="#3F6C8F"/><circle cx="46" cy="36" r="5" fill="#E6C592"/><circle cx="72" cy="85" r="13" fill="#BE4668"/><circle cx="72" cy="85" r="5.500" fill="#E6C592"/><circle cx="66" cy="55" r="7.500" fill="#2A262B" stroke="#E8B23A" stroke-width="2.500"/></svg>'; }

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, KEY = 'tuk:hokej:' + me + ':' + view.id, D = null, raf = 0, eng = null, sid = Math.floor(Math.random() * 1e9), sparks = [], trails = {}, ghost = null, shake = 0, flash = null, goalAt = -1e9, goalWho = '', goalR = 0, pushAt = -1e9, geo = { u: 1, x: 0, y: 0, w: 1, h: 1 }, seenI = -1, upAt = 0, mountAt = perf(), lastF = 0, gone = 0, lastHit = 0, tm = { f: [], last: 0 };
    function perf() { return performance.now(); }
    function calm() { return R.reduced(); }
    function E() { return X.E(); }

    /* ---------- jiskry, otřes, vibrace ---------- */
    function burst(x, y, n, v, cols) { if (calm()) return; for (var i = 0; i < n && sparks.length < 90; i++) { var a = Math.random() * 6.283, s = v * (0.35 + Math.random() * 0.9); sparks.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, l: 220 + Math.random() * 260, w: 2.5 + Math.random() * 3.5, c: cols[i % cols.length] }); } }
    var CHIP = ['#E8B23A', '#FFF3D6', '#C98F3C'], ICE = ['#FFFFFF', '#BFD6DF', '#9DBBC8'];
    function fx(k, x, y, v, mine) {
      var t = perf(), s = Math.min(1, v / 2200);
      if (k === 'hit') { if (mine && t - lastHit < 45) return; if (mine) { lastHit = t; X.haptic(Math.round(6 + 16 * s)); } burst(x, y, Math.round(4 + 12 * s), 260 + 420 * s, CHIP); if (s > 0.5) shake = Math.max(shake, 5 * s); }
      else if (k === 'wall') { if (v > 260) burst(x, y, Math.round(2 + 6 * s), 160 + 260 * s, ICE); if (mine && v > 700) X.haptic(4); }
      else if (k === 'push') { pushAt = t; X.haptic(20); }
    }
    function goalFx(mine, x) {
      if (goalAt > perf() - 1500) return; goalAt = perf(); var q = null; eng.P.forEach(function (p) { var a = eng.at(p); if (!q || (mine ? a.y > q.y : a.y < q.y)) q = { x: a.x, y: a.y, id: p.id }; });
      if (q) { var g = eng.gw / 2 - F.RP; ghost = { x: q.x, y: q.y, id: q.id, tx: Math.max(F.W / 2 - g, Math.min(F.W / 2 + g, q.x)), ty: mine ? F.H + 6 : -6 }; if (x === undefined) x = ghost.tx; }     /* puk doletí do branky i tomu, kdo gól dal */
      flash = { top: !mine, t: goalAt, a: 1 }; shake = 13; burst(x === undefined ? F.W / 2 : x, mine ? F.H - 8 : 8, 46, 760, ['#E8B23A', '#FFF3D6', A.COL[mine ? ot : me].a, '#C98F3C']); X.haptic(mine ? [70, 50, 70] : [35, 40, 35, 40, 90]); }

    function boot() {
      eng = new Z.Eng({ now: perf(), sid: sid, send: function (k) { X.send('hp', k); }, fx: fx,
        goal: function (g) { goalWho = ot; goalR = g.r; var q = eng.P[g.id]; goalFx(true, q.x); keep(); X.act({ t: 'gol', i: g.i, r: g.r }).then(function () { X.paint(); }); },
        peerGoal: function () { goalWho = me; goalR = 0; goalFx(false); } });
    }
    function keep() { if (eng && eng.i >= 0) R.ls(KEY, JSON.stringify(eng.save())); }
    /* nový puk: stav stolu se zakládá podle hry ze serveru, rozehraný se obnoví z telefonu */
    function point(e) {
      var p = e.p, first = seenI < 0, l = e.log[p.i - 1]; if (!eng) boot();
      if (!first && l && goalAt < perf() - 1800) { goalWho = R.other(l.l); goalFx(l.l === me); } if (l) goalR = l.r;
      seenI = p.i; trails = {}; eng.point(p.i, C.server(e, p.i) === me, C.bonus(e, p.i), perf() + (p.t0 - X.now()), first ? R.lj(KEY) : null); layout(true);
    }

    /* ---------- stůl ---------- */
    function build() {
      var s = el('canvas', { class: 's' }), d = el('canvas', { class: 'd', 'aria-label': 'Stůl na vzdušný hokej, svou pálku táhni prstem', role: 'img' }), t = el('div', 'hk-t', [s, d]), msg = el('div', { class: 'hk-m', role: 'status' });
      function beads(w) { var q = el('div', 'hk-w'); for (var i = 0; i < C.WIN; i++) q.appendChild(el('i')); return el('div', { class: 'hk-b ' + w, 'aria-hidden': 'true' }, [q]); }
      D = { s: s, d: d, t: t, msg: msg, mk: '', bt: beads(ot), bm: beads(me), g: null, lk: '' }; D.g = el('div', 'hk-g', [t, D.bt, D.bm, msg]); X.play.textContent = ''; X.play.appendChild(D.g); bind(D.g); layout(true);
    }
    /* branky se na bonusovou šířku přestaví, až když dozní oslava gólu */
    function gwOf() { if (D && eng && (!D.gw || perf() - goalAt > 1450)) D.gw = eng.gw; return D && D.gw || F.GW; }
    function layout(force) {
      if (!D) return; var W = D.g.clientWidth, H = D.g.clientHeight, ratio = A.FH / A.FW, lk = W + 'x' + H + ':' + gwOf() + ':' + (G.devicePixelRatio || 1); if (!W || !H || (!force && lk === D.lk)) return; if (D.lk === lk) return; D.lk = lk;
      var h = Math.min(H - 8, W * ratio), w, wide = W > H * 0.95, rows = false; if (!wide && (H - 8 - h >= 74 || H > 800)) { rows = true; h = Math.min(h, H - 82); } w = h / ratio;
      var x = (W - w) / 2, y = Math.max(0, (H - 8 - h) / 2); geo = { u: w / A.FW, x: x, y: y, w: w, h: h }; D.t.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
      [D.bt, D.bm].forEach(function (b, i) { b.style.display = rows || wide ? '' : 'none'; b.classList.toggle('v', wide); var left = (i ? me : ot) === 'teri'; b.style.cssText = (rows || wide ? '' : 'display:none;') + (wide ? 'top:0;bottom:0;width:' + Math.min(130, x) + 'px;' + (left ? 'left' : 'right') + ':' + Math.max(0, x - 130) + 'px' : 'left:0;right:0;height:' + y + 'px;' + (i ? 'top:' + (y + h + 8) + 'px' : 'top:0')); });
      A.table(D.s, w, h, me, ot, gwOf());
    }
    function beads(e) { if (!D) return; var s = C.score(e), k = s.teri + ':' + s.miki; if (D.bk === k) return; D.bk = k;[[D.bt, ot], [D.bm, me]].forEach(function (z) { var q = z[0].firstChild.children; for (var i = 0; i < q.length; i++) q[i].className = i < s[z[1]] ? 'on' : ''; }); }

    /* ---------- prst ---------- pálka je kousek nad prstem, ať je vidět; všechny mezipolohy dotyku jdou do fyziky */
    function bind(g) {
      var id = null, r = null;
      function push(e) { if (!eng) return; var u = geo.u, px = e.clientX - r.left - geo.x, py = e.clientY - r.top - geo.y, lift = e.pointerType === 'mouse' ? 0 : 30 * Math.max(0, Math.min(1, (geo.h - py) / 110)); eng.aim(px / u - A.RAIL, (py - lift) / u - A.RAIL); }
      g.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); id = e.pointerId; r = g.getBoundingClientRect(); try { g.setPointerCapture(id); } catch (z) {} push(e); });
      g.addEventListener('pointermove', function (e) { if (e.pointerId !== id) return; var l = e.getCoalescedEvents ? e.getCoalescedEvents() : null; if (l && l.length) l.forEach(push); else push(e); });
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { g.addEventListener(n, function (e) { if (e.pointerId === id) id = null; }); });
      g.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false }); g.addEventListener('contextmenu', function (e) { e.preventDefault(); });
    }

    /* ---------- hlášky nad stolem ---------- */
    function say(k, cls, big, small) { if (!D || D.mk === k) return; D.mk = k; D.msg.textContent = ''; if (!k) return; var b = el('div', cls, [el('b', null, big), small ? el('small', null, small) : null]); D.msg.appendChild(b); R.anim(b, [{ opacity: 0, transform: 'scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,1.3,.4,1)' }); }
    function count(ms) { var s = String(Math.max(1, Math.ceil(ms / 600))); say('n' + s, 'n', s); }
    function status(e, t) {
      var p = e.p, left = eng.start - t, alive = eng.alive(t), b;
      if (t - goalAt < 1500) { say('g' + goalAt, goalWho, goalWho === me ? 'Dal' + X.a_(me) + ' jsi gól' : X.names[ot] + ' dal' + X.a_(ot) + ' gól', goalR > 5 ? 'Po ' + goalR + ' výměnách' : ''); return; }
      if (D.fin) return; b = C.bonus(e, p.i);
      if (left > 0) {
        if (p.i === 0 && left < 1800) { count(left); return; } if (p.i > 0 && left < 250) { say('', '', ''); return; }
        var sv = C.server(e, p.i) === me ? 'Podáváš ty' : 'Podává ' + X.names[ot];
        if (b === 'dva') say('dva', '', 'Dva puky', 'Každý podává ten svůj'); else if (b) say('sir', '', 'Velké branky', sv); else say('sv' + p.i, '', sv, p.i === 0 ? 'Svou pálku máš dole' : ''); return;
      }
      if (eng.dead) { say('', '', ''); return; }
      if (!alive) { if (t - eng.lastIn > 1100) say('wait', '', 'Čekám na ' + X.gen[ot], 'Hra stojí, nic ti neuteče'); return; }
      if (eng.frz && eng.cd !== null) { count(eng.cd - t); return; }
      var idle = !eng.P.some(function (q) { return q.own; }), pz = eng.pz > 0 ? eng.pz - (t - eng.lastIn) : 0;      /* druhý ještě stojí; komu puk leží u nohou, hraje */
      if (idle && pz > 0) { count(pz); return; } if (idle && eng.pz < 0) { say('wait', '', 'Čekám na ' + X.gen[ot], 'Hra stojí, nic ti neuteče'); return; }
      if (t - pushAt < 1100) { say('push', '', 'Moc dlouho u tebe', 'Puk jede na druhou půlku'); return; }
      say('', '', '');
    }

    /* ---------- snímek ---------- */
    function frame() {
      raf = 0; var e = E(); if (!D || !eng || !e || (e.p.k === 'play' ? eng.i !== e.p.i : !D.fin)) return; raf = requestAnimationFrame(frame);
      var t = perf(), f = Math.min(60, t - lastF), i; if (tm.last) { tm.f.push(t - tm.last); if (tm.f.length > 600) tm.f.shift(); } tm.last = t; lastF = t;
      eng.frame(t, document.visibilityState === 'visible'); layout(false); status(e, t);
      for (i = sparks.length - 1; i >= 0; i--) { var s = sparks[i]; s.t += f; if (s.t > s.l) { sparks.splice(i, 1); continue; } var q = f / 1000, dr = Math.exp(-3.2 * q); s.x += s.vx * q; s.y += s.vy * q; s.vx *= dr; s.vy *= dr; }
      if (flash) { flash.a = 1 - (t - flash.t) / 620; if (flash.a <= 0) flash = null; }
      if (shake > 0.3 && !calm()) { D.t.style.transform = 'translate(' + ((Math.random() - 0.5) * shake).toFixed(1) + 'px,' + ((Math.random() - 0.5) * shake).toFixed(1) + 'px)'; shake *= Math.exp(-f / 70); } else if (shake) { shake = 0; D.t.style.transform = ''; }
      var after = t - goalAt, pk = eng.P.map(function (p) {
        var a = eng.at(p), tr = trails[p.id] || (trails[p.id] = []), sp = Math.hypot(p.vx, p.vy), al = eng.dead || D.fin ? 0 : Math.max(0, Math.min(1, (after - 650) / 250));
        if (calm() || eng.dead || (tr.length && Math.hypot(tr[tr.length - 2] - a.x, tr[tr.length - 1] - a.y) > 90)) tr.length = 0; else { tr.push(a.x, a.y); while (tr.length > (sp > 500 ? 18 : 6)) tr.splice(0, 2); }
        return { id: p.id, x: a.x, y: a.y, trail: sp > 260 ? tr : null, heat: p.n > 14 ? '226,112,48' : (p.n > 7 ? '232,168,58' : '120,158,174'), hold: p.own && eng.run() ? Math.max(0, (p.hold - (F.HOLD - 3000)) / 3000) : 0, a: al };
      });
      if (ghost) { var gu = Math.min(1, after / 130); if (after > 420) ghost = null; else pk.push({ id: ghost.id, x: ghost.x + (ghost.tx - ghost.x) * gu, y: ghost.y + (ghost.ty - ghost.y) * gu, trail: null, heat: '', hold: 0, a: Math.min(1, (420 - after) / 200) }); }
      A.scene(D.d, geo.w, geo.h, { pucks: pk, m: eng.m, om: eng.om, me: me, ot: ot, sparks: sparks, flash: flash, oa: eng.alive(t) ? 1 : 0.45 }); tm.w = perf() - t;
    }
    function run() { if (!raf && D) { lastF = perf(); tm.last = 0; raf = requestAnimationFrame(frame); } }

    /* ---------- bez živého spojení se nehraje ---------- */
    var no = null;
    function live(k) {
      var on = X.live(); if (on) { upAt = perf(); } var need = !on && ['invite', 'ready', 'play'].indexOf(k) >= 0 && perf() - Math.max(upAt, mountAt) > 5000;
      if (need === !!no) return; if (!need) { no.remove(); no = null; return; }
      no = el('div', { class: 'hk-no', 'data-nolive': '1' }, [X.box([X.svg(mark(), 'tr-mark'), el('h3', null, 'Chybí živé spojení'), el('p', null, 'Hokej potřebuje, aby se telefony slyšely hned. Teď to nejde, puk by skákal a nebylo by to fér.'), el('div', 'tr-sm', upAt ? 'Zkouším se připojit znovu. Rozehraná hra počká.' : 'Zkouším to dál. Pomůže lepší signál nebo wifi, zatím si zahrajte něco jiného.'), el('div', 'tr-row', [X.btn('ghost', 'Zpět do her', api.close, { 'data-act': 'back' })])])]); X.arena.appendChild(no);
    }

    function onHide() { if (document.visibilityState !== 'visible') keep(); }
    document.addEventListener('visibilitychange', onHide); G.addEventListener('pagehide', keep);
    var b = !!view.state.b;
    var g = {
      id: 'hokej', VER: C.VER, act: C.act, eff: C.eff, score: C.score, css: CSS, mark: mark, text: 'Do sedmi gólů. ' + (b ? 'Občas přijdou velké branky nebo dva puky.' : 'Bez bonusů.'),
      busyPhase: function () { return false; },
      init: function (x) { X = x; el = x.el; x.mid.appendChild(el('div', 'hk-to', 'do ' + C.WIN)); R.ls(KB, b ? '1' : '0'); },
      msg: function (m) { if (m.e === 'hp' && eng) eng.hear(m, perf()); },
      paint: function (e, k, n, x) {
        live(k);
        /* poslední gól se ještě dohraje na stole, výsledek přijde po něm */
        if (D && eng && (k === 'end' || k === 'done') && e.p.why !== 'konec') { if (!D.fin) { D.fin = 1; var l = e.log[e.log.length - 1]; goalWho = R.other(l.l); goalR = l.r; goalFx(l.l === me); D.end = perf() + 1500; } if (perf() < D.end) { x.show(true); beads(e); run(); return; } }
        if (k !== 'play') { if (D) { cancelAnimationFrame(raf); raf = 0; if (eng) keep(); D = null; x.play.textContent = ''; seenI = -1; eng = null; } return; }
        x.card(null); x.show(true); if (!D) build(); if (seenI !== e.p.i) point(e); beads(e); run();
      },
      tick: function (e, n, x) {
        if (e.p.k !== 'play' || !eng) return; var p = e.p, t = perf(); keep();
        if (eng.gm && eng.gm.i === p.i && n >= p.t0 && x.once('gol', 1300)) x.act({ t: 'gol', i: p.i, r: eng.gm.r });          /* neodeslaný gól se zkouší dál, i po znovuotevření */
        if ((eng.oi > eng.i || eng.pg) && x.once('ref', 900)) api.refresh(true);
        if (n < p.t0 || eng.alive(t) || document.visibilityState !== 'visible' || !x.live()) gone = t; else if (t - gone > PAUSE && x.once('pauza', 4000)) x.act({ t: 'pauza', i: p.i });
      },
      head: function (e) { return e.p.why === 'konec' ? 'Hra ukončena' : null; },
      done: function (e, x) {
        R.ls(KEY, ''); if (!e.log.length) return []; var o = { teri: 0, miki: 0 }, top = Math.max.apply(null, e.log.map(function (l) { return l.r; }));
        return [el('div', { class: 'hk-seq', 'aria-label': 'Jak padaly góly' }, e.log.map(function (l) { var w = R.other(l.l); o[w]++; return el('span', w, String(o[w])); })), top > 1 ? el('p', null, 'Nejdelší přestřelka měla ' + top + ' ' + R.plural(top, 'výměnu', 'výměny', 'výměn') + '.') : null];
      },
      destroy: function () { cancelAnimationFrame(raf); keep(); document.removeEventListener('visibilitychange', onHide); G.removeEventListener('pagehide', keep); D = null; }
    };
    var o = R.mount(stage, api, view, g); o._z = { eng: function () { return eng; }, geo: function () { return geo; }, D: function () { return D; }, tm: tm }; return o;
  };
  var RULES = 'Svou branku máš dole, pálku táhneš prstem po své půlce. Kdo dá sedm gólů, vyhrál.\nPuk se s každou výměnou zrychluje. Podává ten, kdo dostal gól.\nPuk u sebe můžeš mít nejvýš sedm vteřin, pak odjede k druhému sám.\nObčas přijde bonus, vždycky pro oba stejný: velké branky, nebo dva puky naráz. Dá se vypnout, když hru zakládáš.\nHraje se jen naživo. Pomalejší internet nikomu neubírá čas na zákrok, puk jen na druhé půlce trochu zpomalí. Když někdo odejde, hra počká.';
  if (G.TukGames) G.TukGames.register({
    id: 'hokej', name: 'Vzdušný hokej', icon: '🏒', live: true,
    blurb: 'Naživo: dvě pálky, jeden puk, do sedmi gólů.',
    rules: RULES,
    options: function (x) {
      var b = R.ls(KB) !== '0'; x.sheet.appendChild(x.el('div', { class: 'h-sec', text: 'Bonusy' })); x.sheet.appendChild(x.chips([[true, 'S bonusy'], [false, 'Bez bonusů']], function () { return b; }, function (v) { b = v; }));
      x.sheet.appendChild(x.el('div', { style: 'margin:8px 4px 0;font-size:14px;line-height:1.4;color:var(--muted)', text: 'Velké branky nebo dva puky, pro oba stejně.' })); return { get: function () { return { b: b }; } };
    },
    create: function (c) { return C.create(c.me, c.first, c.opts ? c.opts.b !== false : R.ls(KB) !== '0'); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Vzdušný hokej', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
