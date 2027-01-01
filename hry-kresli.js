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

/* Kresli a hádej — jádro. Osm kol, kreslíři se střídají, dvojice kol má stejnou obtížnost. Čisté funkce (test: tkresli_unit.js).
   Fáze: invite → ready → [pick → draw → res]×8 → end → done. Slova jsou čísla do banky W (jen se přidává na konec). */
(function (G) {
  'use strict';
  var Z = G.TukKRESLI = G.TukKRESLI || {}, R = G.TukRoom;
  var T = { PICK: 15000, LEAD: 1600, D: 80000, F3: 25000, F2: 50000, H1: 35000, H2: 60000, GRACE: 2500, RES: 7000 }, N = 8, NEED = 5, VER = 1;
  /* slovo/jiné uznané názvy */
  var L1 = 'slunce,dům/domek,strom,auto,kočka,pes,ryba,jablko,květina/kytka,srdce,hvězda,měsíc,míč/balón,loď/lodička,vlak,letadlo,kolo/bicykl,klíč,hodiny,židle,stůl,postel,lampa,okno,dveře,kniha/knížka,tužka/pastelka,nůžky,brýle,klobouk,bota/boty,ponožka/ponožky,tričko/triko,kalhoty,šaty,deštník,kabelka/taška,koruna,prsten/prstýnek,svíčka/svíce,dárek,dort,zmrzlina,pizza,banán,hruška,třešně/třešeň,jahoda,mrkev,houba/muchomůrka/hřib,vejce/vajíčko,sýr,hrnek/hrneček,sklenice/sklenička,láhev/lahev/flaška,vidlička,lžíce/lžička,nůž,had,motýl,pavouk,včela,žába,myš,králík/zajíc,kráva,prase/prasátko,ovce/ovečka,kůň,slon,žirafa,lev,medvěd/méďa,opice/opička,tučňák,kachna/kachnička,sova,šnek/hlemýžď,želva,krab,velryba,žralok,chobotnice,duha,mrak/mráček,blesk,oheň/táborák,hora/hory,ostrov,most,hrad/zámek,kostel,stan,raketa,autobus,traktor,vrtulník/helikoptéra,robot,duch/strašidlo,sněhulák,vánoční stromek/stromeček/vánoční strom,kladivo,pila,žebřík,kbelík/kýbl,koště/metla,vlajka/prapor,mobil/telefon,počítač/notebook,televize/telka,kytara,buben/bubny,klavír/piano,nota/noty,ruka,noha,oko/oči,nos,ucho/uši,pusa/ústa/rty,zub,kost,lebka,polštář,vana,záchod/toaleta,zrcadlo,hřeben,plot,semafor,kotva,ponorka,hamburger/burger,hranolky,lízátko,ananas,meloun,hroznové víno/hrozny,kukuřice,kaktus,palma,pavučina,mince/peníze,kostka/hrací kostka,sáňky/sáně,brusle,lyže,rukavice/rukavička,čepice/kulich';
  var L2 = 'klokan,velbloud,krokodýl,papoušek,netopýr,ježek,veverka,páv,labuť,mořská panna,jednorožec,čarodějnice,pirát,princezna,rytíř,kovboj,klaun/šašek,astronaut/kosmonaut,mimozemšťan/ufon,hasič,kuchař,doktor/lékař,policista,král,ninja,zombie,mumie,anděl,čert,Mikuláš,kominík,malíř,rybář,zahradník,baletka/baletka/balerína,jeptiška,námořník,sopka,vodopád,poušť,pyramida/pyramidy,Eiffelovka/Eiffelova věž,Karlštejn,maják,větrný mlýn/mlýn,iglú,kolotoč/řetízkák,cirkus,hřbitov,vězení,nemocnice,knihovna,kino,pláž,les,jeskyně,hřiště,bazén,zoo,letiště,vlakové nádraží/nádraží,garáž,balkon,komín,schody,výtah,houpačka,skluzavka/klouzačka,pískoviště,trampolína,strašák,skleník,hnízdo/ptačí hnízdo,včelí úl/úl,mraveniště,krtek,kopretina,pampeliška,tulipán,slunečnice,růže,čtyřlístek/jetel,bouřka,tornádo,povodeň,sníh/sněžení,rampouch,ledovec,koupelna,kuchyň,lednice/lednička,pračka,vysavač,žehlička,žehlička na vlasy,fén,mikrovlnka,toustovač,konvice,struhadlo,vývrtka,otvírák,váha,teploměr,lékárnička,náplast,injekce/injekční stříkačka,stetoskop,berle,vozík/invalidní vozík,kočárek,dudlík,plenka,kaluž,lupa,dalekohled,mikroskop,kompas,batoh,kufr,pas,palubní lístek,lano,uzel,past na myši/pastička,rybářský prut/prut,udice,luk a šíp/luk,štít,meč,dělo,poklad/truhla s pokladem,koruna stromu,trubka,housle,harfa,mikrofon,sluchátka,gramofon,diskokoule,ohňostroj,maska,kravata,motýlek,plavky,bikiny,pyžamo,svatební šaty,župan,pásek,náhrdelník,náušnice,hodinky,snubní prsten,kytice,svatební dort,basketbal/košíková,fotbal,tenis,hokej,golf,bowling,box,plavání,jóga,surfování/surf,potápění/potápěč,horolezec/lezení,skok do vody,činka/činky,pohár,medaile,šachy,karty,puzzle,domino,šipky,kuželky,palačinka/palačinky,špagety,sushi,svíčková,knedlík/knedlíky,řízek,toust,sendvič,klobása,míchaná vajíčka/vajíčka,čokoláda,žvýkačka,cukrová vata,perníček/perník,vánoční cukroví/cukroví,kapr,koktejl,pivo,káva,čaj s citronem/čaj';
  L2 = L2.replace('baletka/baletka/balerína', 'baletka/balerína').replace(',žehlička na vlasy', '').replace(',udice', '').replace(',koruna stromu', '').replace(',Karlštejn', '').replace('rybářský prut/prut', 'rybářský prut/prut/udice');
  var L3 = 'rande,líbánky/svatební cesta,objetí,polibek/pusa,žárlivost,zamilovanost/láska,hádka,překvapení,nuda,stres,ticho,hluk,sen,noční můra,chrápání,kýchnutí/kýchání,rýma,bolest hlavy,opalování/spálenina,smích,pláč,tanec,karaoke,výlet,stěhování,úklid,mytí nádobí,nákup/nakupování,dopravní zácpa/kolona,pokuta,zpoždění,řidičák/řidičský průkaz,autoškola,zkouška/státnice,přednáška,škola,prázdniny,dovolená,výplata/plat,daně,sleva,dražba/aukce,schůzka/porada,pohovor,šéf,kancelář,tajemství,tajný agent/špion,zloděj,detektiv,lež,sázka,výhra,prohra,štěstí,smůla,osud,horoskop,věštkyně,kouzlo/kouzelník,hypnóza,neviditelnost,gravitace,cestování časem/stroj času,vesmír,černá díra,konec světa,ozvěna,stín,odraz,vítr,podzim,jaro,Silvestr/Nový rok,Vánoce,Velikonoce/pomlázka,Halloween,narozeniny,maturita,ples/maškarní ples,divadlo,opera,natáčení filmu/film,hororový film/horor,pohádka,Harry Potter,Popelka,Sněhurka,Červená karkulka/karkulka,Perníková chaloupka/chaloupka,Krteček,Titanic,Hvězdné války/Star Wars,Pán prstenů,Medvídek Pú,James Bond,Batman,Superman,Spiderman,Shrek,Paříž,Londýn,New York,Praha/Karlův most,Egypt,Itálie,Řecko,Austrálie,zeměkoule/planeta/Země,vegetarián/vegan,dieta,posilovna,maraton,kocovina,grilování,piknik,hon za pokladem,schovávaná/hra na schovávanou,kámen nůžky papír,šibenice,lavina,zatmění slunce/zatmění,západ slunce,padající hvězda,přechod pro chodce,otisk prstu,selfie,heslo,internet/wifi,videohovor,emoji/smajlík,influencer,reklama,recyklace/třídění odpadu,veterinář,psí hřiště/venčení psa,hlídání dětí,ukolébavka,snídaně do postele,první rande,tchyně,rodinná fotka';
  L3 = L3.replace('polibek/pusa', 'polibek/líbání').replace('ples/maškarní ples', 'maškarní ples/maškarní').replace(',psí hřiště/venčení psa', ',venčení psa').replace(',první rande', '').replace(',daně', '');
  var W = []; [L1, L2, L3].forEach(function (l, i) { l.split(',').forEach(function (w) { var a = w.split('/'); W.push({ w: a[0], alt: a.slice(1), l: i + 1 }); }); });
  var LV = [1, 1, 1, 1, 2, 2, 3, 3];
  function drawer(s, i) { return i % 2 ? R.other(s.first) : s.first; }
  function options(seed, seen) {
    var r = R.rng(R.hash(seed + ':slova')), av = {}; (seen || []).forEach(function (x, i) { av[x] = i + 1; });   /* vyšší = viděno později */
    var by = [1, 2, 3].map(function (l) { var a = []; W.forEach(function (w, i) { if (w.l === l) a.push(i); }); R.shuffle(a, r); a.sort(function (x, y) { return (av[x] || 0) - (av[y] || 0); }); return a; });
    return LV.map(function (l) { return by[l - 1].splice(0, 3); });
  }
  function create(by, first, seen) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', seen: (seen || []).slice(-260), o: [], log: [], hb: {}, p: { k: 'invite' } }; }
  function tier(ms) { return ms <= T.F3 ? 3 : (ms <= T.F2 ? 2 : 1); }
  function score(s) { var o = { teri: 0, miki: 0 }; s.log.forEach(function (l) { if (l.ok) { o[R.other(l.d)] += tier(l.ms); o[l.d] += 1; } }); return o; }
  function times(s) { var o = { teri: 0, miki: 0 }; s.log.forEach(function (l) { o[R.other(l.d)] += l.ok ? l.ms : T.D; }); return o; }
  function hits(s) { return s.log.filter(function (l) { return l.ok; }).length; }
  function finish(s, t) {
    var a = score(s), q = times(s), w = a.teri !== a.miki ? (a.teri > a.miki ? 'teri' : 'miki') : (q.teri === q.miki ? 'draw' : (q.teri < q.miki ? 'teri' : 'miki')), why = a.teri === a.miki ? 'cas' : '';
    if (s.log.length < N) { w = 'draw'; why = 'konec'; } else if (hits(s) < NEED) { w = 'draw'; why = 'malo'; }
    s.p = { k: 'end', t: t, w: w, why: why };
  }
  function toDraw(s, w, t) { s.p = { k: 'draw', i: s.p.i, w: w, t0: t + T.LEAD }; }
  function toRes(s, t, ok, ms) { var p = s.p, l = { d: drawer(s, p.i), w: p.w, ok: ok ? 1 : 0, ms: ok ? Math.round(ms) : T.D }; if (p.ink) l.ink = p.ink; s.log[p.i] = l; s.p = { k: 'res', i: p.i, t: t }; }
  function deadline(s) { var p = s.p; return p.k === 'pick' ? p.t0 + T.PICK : (p.k === 'draw' ? p.t0 + T.D + T.GRACE : (p.k === 'res' ? p.t + T.RES : null)); }
  function idle(s, i) { var l = s.log[i]; return l && !l.ok && !l.ink; }
  function eff(s, now) {
    for (var n = 0; n < 60; n++) {
      var d = deadline(s), p = s.p; if (d === null || now < d) break;
      if (p.k === 'pick') toDraw(s, s.o[p.i][0], d); else if (p.k === 'draw') toRes(s, d, false);
      else if (p.i + 1 >= N) finish(s, d);
      else if (idle(s, p.i)) { s.log.length = p.i; s.p = { k: 'ready', i: p.i, t: d, why: 'nikdo' }; }        /* nikdo nic nenakreslil → kolo se zopakuje, až tu budou oba */
      else s.p = { k: 'pick', i: p.i + 1, t0: d };
    }
    return s;
  }
  function okInk(k) { return Array.isArray(k) && k.length <= 700 && JSON.stringify(k).length <= 16000; }
  function act(s, a, c) {
    if ((s.v || 1) > VER) return null; if (a.t !== 'hb') eff(s, c.now);
    var g = { onAccept: function () { s.o = options(a.seed, (s.seen || []).concat(a.seen || [])); delete s.seen; }, onStart: function (s, now) { s.p = { k: 'pick', i: s.p.i || 0, t0: now + (s.p.why ? 0 : 1500) }; }, finish: finish };
    var x = R.act(s, a, c, g); if (x !== undefined) return x;
    var p = s.p, me = c.me, now = c.now, l;
    switch (a.t) {
      case 'pick': if (p.k !== 'pick' || p.i !== a.i || drawer(s, p.i) !== me || s.o[p.i].indexOf(a.w) < 0) return null; toDraw(s, a.w, now); return R.OK;
      case 'hit':
        if (typeof a.ms !== 'number' || !(a.ms >= 0 && a.ms <= T.D) || a.i !== p.i || drawer(s, p.i) === me) return null;
        if (p.k === 'draw') { toRes(s, now, true, a.ms); return R.OK; }
        if (p.k === 'res' && !(l = s.log[p.i]).ok) { l.ok = 1; l.ms = Math.round(a.ms); return R.OK; }   /* uhodnuto včas, zpráva došla pozdě */
        return null;
      case 'pass': if (p.k !== 'draw' || a.i !== p.i || drawer(s, p.i) === me || now < p.t0 + 20000) return null; toRes(s, now, false); return R.OK;
      case 'ink':
        if (!okInk(a.ink) || a.i === undefined || drawer(s, a.i) !== me) return null;
        if (p.k === 'draw' && p.i === a.i) { p.ink = a.ink; return R.OK; }
        if (s.log[a.i] && (p.k === 'res' || p.k === 'pick' || p.k === 'draw' || p.k === 'end')) { s.log[a.i].ink = a.ink; return R.OK; }
        return null;
    }
    return null;
  }
  /* ---------- hádání ---------- */
  function sq(x) { return R.norm(x).replace(/ /g, ''); }
  function exact(t, w) { var n = sq(t); return !!n && [w.w].concat(w.alt).some(function (x) { return sq(x) === n; }); }
  function match(t, w) { if (exact(t, w)) return true; var n = sq(t); return n.length >= 5 && [w.w].concat(w.alt).some(function (x) { var y = sq(x); return y.length >= 6 && y[0] === n[0] && R.dist(n, y) <= 1; }); }
  function near(t, w) { var n = sq(t); return n.length >= 3 && [w.w].concat(w.alt).some(function (x) { var y = sq(x); return R.dist(n, y) <= (y.length >= 6 ? 2 : 1) || (n.length >= 4 && (y.indexOf(n) >= 0 || n.indexOf(y) >= 0)); }); }
  /* nápověda: počet písmen, po 35 s první, po 60 s ještě jedno uprostřed */
  function hint(w, ms) { var c = w.w.split(''), let_ = c.map(function (x, i) { return x === ' ' ? -1 : i; }).filter(function (i) { return i >= 0; }), show = {}; if (ms >= T.H1) show[let_[0]] = 1; if (ms >= T.H2) show[let_[Math.max(1, Math.floor(let_.length / 2))]] = 1; return c.map(function (x, i) { return x === ' ' ? ' ' : (show[i] ? x : '_'); }); }
  /* ---------- čára ---------- tah = [barva, tloušťka, x0, y0, x1, y1…] v 0–1000; [-1] = smazat vše */
  function simplify(op, tol) {
    if (op.length < 8) return op; var n = (op.length - 2) / 2, keep = [], st = [[0, n - 1]]; keep[0] = keep[n - 1] = 1; function X(i) { return op[2 + 2 * i]; } function Y(i) { return op[3 + 2 * i]; }
    while (st.length) { var q = st.pop(), a = q[0], b = q[1], dx = X(b) - X(a), dy = Y(b) - Y(a), L = Math.hypot(dx, dy), m = 0, mi = -1; for (var i = a + 1; i < b; i++) { var d = L < 1 ? Math.hypot(X(i) - X(a), Y(i) - Y(a)) : Math.abs(dx * (Y(i) - Y(a)) - dy * (X(i) - X(a))) / L; if (d > m) { m = d; mi = i; } } if (m > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); } }
    var o = op.slice(0, 2); for (var j = 0; j < n; j++) if (keep[j]) o.push(X(j), Y(j)); return o;
  }
  function pack(ops) { var last = -1; ops.forEach(function (o, i) { if (o[0] === -1) last = i; }); var a = ops.slice(last + 1), tol = 2.5, r; do { r = a.map(function (o) { return simplify(o, tol); }); tol *= 1.6; } while (JSON.stringify(r).length > 15000 && tol < 60); while (JSON.stringify(r).length > 15000) r.shift(); return r.slice(-700); }
  Z.core = { VER: VER, T: T, N: N, NEED: NEED, W: W, LV: LV, drawer: drawer, options: options, create: create, tier: tier, score: score, times: times, hits: hits, eff: eff, act: act, exact: exact, match: match, near: near, hint: hint, simplify: simplify, pack: pack, sq: sq };
})(typeof window !== 'undefined' ? window : globalThis);

/* Kresli a hádej — plátno, hádání, karty mezi koly a galerie na konci. */
(function (G) {
  'use strict';
  var Z = G.TukKRESLI = G.TukKRESLI || {}, R = G.TukRoom, C = Z.core, T = C.T;
  if (typeof document === 'undefined') return;
  var COL = ['#2B1E22', '#D8342F', '#F08A24', '#F7C93E', '#4B9B4A', '#7CC4E8', '#2F5FA8', '#8B5BB0', '#F19BB6', '#8A5A3C', '#F2C9A5', '#FFFDF8'], CN = ['černá', 'červená', 'oranžová', 'žlutá', 'zelená', 'světle modrá', 'modrá', 'fialová', 'růžová', 'hnědá', 'tělová', 'guma'], WD = [7, 16, 38];
  Z.memo = R.memo('kresli', 260);
  Z.render = function (cv, ops, px) {
    var d = Math.min(2.5, G.devicePixelRatio || 1), S = Math.round(px * d); if (cv.width !== S) { cv.width = S; cv.height = S; }
    var x = cv.getContext('2d'), k = S / 1000; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = COL[11]; x.fillRect(0, 0, S, S); x.setTransform(k, 0, 0, k, 0, 0); x.lineCap = x.lineJoin = 'round';
    (ops || []).forEach(function (o) {
      if (o[0] === -1) { x.fillStyle = COL[11]; x.fillRect(0, 0, 1000, 1000); return; }
      x.strokeStyle = x.fillStyle = COL[o[0]] || COL[0]; x.lineWidth = o[1]; var n = o.length;
      if (n < 6 || (n === 6 && o[2] === o[4] && o[3] === o[5])) { x.beginPath(); x.arc(o[2], o[3], o[1] / 2, 0, 7); x.fill(); return; }
      x.beginPath(); x.moveTo(o[2], o[3]); for (var i = 4; i < n - 2; i += 2) x.quadraticCurveTo(o[i], o[i + 1], (o[i] + o[i + 2]) / 2, (o[i + 1] + o[i + 3]) / 2); x.lineTo(o[n - 2], o[n - 1]); x.stroke();
    });
  };
  var CSS = [
    '.kresli{--ar:#2E5A52;--ar2:#3C6E64;--sh:#1A3732;--dim:#C6DAD4}',
    '.kr-dots{display:flex;gap:clamp(3px,1vw,6px);align-items:center}.kr-dots span{width:clamp(9px,2.8vw,14px);height:clamp(9px,2.8vw,14px);border-radius:4px;background:#E6D8D2}.kr-dots span.cur{background:#fff;box-shadow:inset 0 0 0 2.5px var(--ink)}.kr-dots span.ok{background:#4E8F6B}.kr-dots span.no{background:#B9A6A0}',
    '.kr-g{position:absolute;inset:0;display:flex;flex-direction:column;gap:7px}.kr-hd{flex:none;display:flex;flex-direction:column;align-items:center;gap:6px}.kr-word{font:600 clamp(23px,6.6cqmin,38px)/1.15 var(--serif);text-align:center}.kr-word small{font:500 14px/1 var(--sans);color:var(--dim);margin-right:8px;vertical-align:middle}',
    '.kr-hint{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;min-height:32px;align-items:flex-end}.kr-hint span{min-width:clamp(13px,4.2cqw,24px);height:30px;border-bottom:3px solid var(--cream);font:600 22px/28px var(--serif);text-align:center;text-transform:uppercase}.kr-hint span.sp{border:0;min-width:10px}.kr-hint em{font:500 13px/30px var(--sans);color:var(--dim);margin-left:8px}',
    '.kr-tm{position:relative;display:flex;gap:4px;width:100%;max-width:560px}.kr-tm>div{position:relative;height:17px;border-radius:7px;background:var(--sh);overflow:hidden}.kr-tm i{position:absolute;inset:0;background:var(--gold);transform-origin:0 50%}.kr-tm b{position:absolute;inset:0;font:600 11.5px/17px var(--sans);text-align:center;color:#2B1E22}.kr-tm .off b{color:var(--dim)}',
    '.kr-main{flex:1 1 0;min-height:0;min-width:0;position:relative;container-type:size;display:flex;align-items:center;justify-content:center}.kr-pap{position:relative;width:min(100cqw,100cqh);height:min(100cqw,100cqh);border-radius:14px;overflow:hidden;background:#FFFDF8;box-shadow:0 4px 0 var(--sh)}.kr-pap canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none}.kr-pap.me{box-shadow:0 4px 0 var(--sh),0 0 0 3px var(--gold)}',
    '.kr-bub{position:absolute;left:8px;top:8px;right:8px;display:flex;flex-direction:column;align-items:flex-start;gap:5px;pointer-events:none}.kr-bub span{max-width:100%;padding:5px 11px;border-radius:13px;background:rgba(43,30,34,.86);color:#fff;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.kr-bub span.hot{background:#C2501C}.kr-bub span.cold{background:#2F5FA8}',
    '.kr-tl{flex:none;display:flex;flex-direction:column;gap:8px;align-items:center;width:100%;max-width:560px;margin:0 auto}.kr-cols{display:grid;grid-template-columns:repeat(6,1fr);gap:7px;width:100%}.kr-c{all:unset;box-sizing:border-box;cursor:pointer;height:clamp(38px,5.6cqh,50px);border-radius:12px;box-shadow:inset 0 -3px 0 rgba(0,0,0,.18);display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:600;color:#2B1E22}.kr-c.on{box-shadow:0 0 0 3px #2E5A52,0 0 0 6px #fff}',
    '.kr-btns{display:flex;gap:7px;width:100%}.kr-b{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;height:48px;border-radius:13px;background:var(--ar2);color:var(--cream);display:flex;align-items:center;justify-content:center;font-size:14px;font-weight:600;text-align:center}.kr-b.on{background:var(--cream);color:#2B1E22}.kr-b i{display:block;border-radius:50%;background:currentColor}.kr-b.sure{background:#C0392B}',
    '.kr-gs{flex:none;display:flex;flex-direction:column;gap:7px;width:100%;max-width:560px;margin:0 auto}.kr-in{height:46px;border-radius:13px;background:#1A3732;display:flex;align-items:center;justify-content:center;gap:2px;font:600 24px/1 var(--serif);text-transform:uppercase;letter-spacing:.03em;padding:0 10px;overflow:hidden;white-space:nowrap}.kr-in.empty{font:500 15px/1 var(--sans);text-transform:none;letter-spacing:0;color:var(--dim)}.kr-in:not(.empty)::after{content:"";width:2px;height:24px;background:var(--gold);animation:krC 1s steps(1) infinite}@keyframes krC{50%{opacity:0}}',
    '.kr-pass{all:unset;cursor:pointer;align-self:center;font-size:14px;color:var(--dim);padding:7px 14px;text-decoration:underline}',
    '.kr-opts{display:flex;flex-direction:column;gap:12px;width:100%;max-width:400px}.kr-o{all:unset;box-sizing:border-box;cursor:pointer;min-height:clamp(58px,10cqh,78px);padding:8px 14px;border-radius:19px;background:var(--cream);color:#2B1E22;box-shadow:0 5px 0 var(--sh);font:600 clamp(22px,6cqmin,30px)/1.15 var(--serif);text-align:center;display:flex;align-items:center;justify-content:center}.kr-o:active{transform:translateY(3px)}.kr-pt{width:min(220px,60cqw);height:6px;border-radius:3px;background:var(--sh);overflow:hidden}.kr-pt i{display:block;height:100%;background:var(--gold);transform-origin:0 50%}',
    '.kr-th{position:relative;border-radius:14px;overflow:hidden;background:#FFFDF8;box-shadow:0 4px 0 var(--sh)}.kr-th canvas{display:block;width:100%;height:100%}.kr-big{width:min(62cqw,44cqh,360px);aspect-ratio:1}.kr-plus{display:flex;gap:10px;justify-content:center;flex-wrap:wrap}.kr-plus span{padding:8px 16px;border-radius:17px;font:600 19px/1.1 var(--serif);color:#fff;font-variant-numeric:lining-nums}.kr-plus .teri{background:#BE4668}.kr-plus .miki{background:#3F6C8F}',
    '.kr-gal{display:grid;grid-template-columns:repeat(4,1fr);gap:9px;width:100%}.kr-gi{all:unset;box-sizing:border-box;cursor:pointer;display:flex;flex-direction:column;gap:4px;min-width:0}.kr-gi .kr-th{aspect-ratio:1;border:3px solid #7C958F}.kr-gi.teri .kr-th{border-color:#BE4668}.kr-gi.miki .kr-th{border-color:#5B93BD}.kr-gi.no .kr-th{opacity:.55}.kr-gi b{font-size:12.5px;font-weight:600;text-align:center;line-height:1.2;overflow-wrap:anywhere}.kr-zoom{position:absolute;inset:0;z-index:8;background:rgba(20,40,36,.93);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border-radius:24px;cursor:pointer}.kr-zoom .kr-th{width:min(90cqw,74cqh);aspect-ratio:1}.kr-zoom b{font:600 26px/1.2 var(--serif)}',
    '.kbd .kr-gs{flex-direction:row;align-items:center}.kbd .kr-in{flex:1 1 0;min-width:0;height:44px}.kbd .kr-pass{flex:none;padding:7px 4px;font-size:13px;max-width:96px;text-align:center}.kbd .kr-pass[style*=hidden]{display:none}.kbd .kr-g{gap:5px}',
    '@container (min-aspect-ratio:11/10) and (min-width:600px){.kr-g.w{display:grid;grid-template-columns:minmax(0,1fr) minmax(300px,40%);grid-template-rows:auto minmax(0,1fr);column-gap:14px}.kr-g.w .kr-main{grid-column:1;grid-row:1/3}.kr-g.w .kr-hd{grid-column:2;grid-row:1;padding-top:8px}.kr-g.w .kr-tl,.kr-g.w .kr-gs{grid-column:2;grid-row:2;align-self:end;padding-bottom:6px}.kr-gal{max-width:560px}}'
  ].join('\n');
  function mark() { return '<svg viewBox="0 0 120 120"><rect x="14" y="16" width="78" height="86" rx="8" fill="#FFFDF8" stroke="#17302B" stroke-width="4"/><path d="M28 78c4-30 12-40 20-28s6 24 14 20 8-26 18-24" fill="none" stroke="#D8342F" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/><g transform="rotate(38 92 60)"><rect x="84" y="14" width="17" height="66" rx="3" fill="#E8B23A" stroke="#17302B" stroke-width="4"/><path d="M84 80h17l-8.500 18z" fill="#F2C9A5" stroke="#17302B" stroke-width="4" stroke-linejoin="round"/><rect x="84" y="14" width="17" height="11" fill="#D4607F" stroke="#17302B" stroke-width="4"/></g></svg>'; }

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, INK = 'tuk:kresli:ink:' + view.id;
    var ops = [], opsI = -1, cur = null, sent = { n: 0, l: 0 }, raf = 0, D = null, dots, got = null, hitAt = 0, saved = '', savT = 0, fullT = 0, fullV = '', ver = 0, askT = 0, col = 0, wd = 1, buf = '', tried = [], seenW = {};
    function draw() { return X.E() && X.E().p.k === 'draw' ? X.E().p : null; }
    function reset(i) { ops = []; opsI = i; col = 0; wd = 1; cur = null; sent = { n: 0, l: 0 }; ver++; got = null; buf = ''; tried = []; saved = ''; }
    function dirty() { ver++; if (!raf) raf = requestAnimationFrame(function () { raf = 0; if (D) Z.render(D.cv, ops, D.cv.clientWidth || 300); }); }
    /* ---------- přenos čáry ---------- */
    function flush() { if (!cur) return; var n = ops.length - 1, o = ops[n], f = sent.n === n ? sent.l : 2; if (o.length > f || sent.n !== n) { X.send('kd', { i: opsI, n: n, h: [o[0], o[1]], f: f, p: o.slice(f) }); sent = { n: n, l: o.length }; } }
    function full(force) { var j = opsI + ':' + ver; if (!force && j === fullV) return; fullV = j; fullT = Date.now(); X.send('kf', { i: opsI, ops: ops.length > 400 || JSON.stringify(ops).length > 90000 ? C.pack(ops) : ops }); }
    function ask(i) { if (Date.now() - askT > 500) { askT = Date.now(); X.send('kask', { i: i }); } }
    function msg(m) {
      var E = X.E(); if (!E) return; var p = E.p, mine = p.i !== undefined && C.drawer(E, p.i) === me;
      if (m.e === 'kask') { if (mine && opsI === m.i) full(true); return; }
      if (m.e === 'kg') { if (mine && p.k === 'draw') bubble(String(m.t || '').slice(0, 30), ''); return; }
      if (m.e === 'kr') { if (!mine && p.k === 'draw') bubble(m.h ? '🔥 Přihořívá!' : '💧 Samá voda', m.h ? 'hot' : 'cold'); return; }
      if (mine || typeof m.i !== 'number') return;
      if (m.i !== opsI) { if (m.i < opsI) return; reset(m.i); }
      if (m.e === 'kf' && Array.isArray(m.ops)) { ops = m.ops; dirty(); }
      else if (m.e === 'kd' && m.h) { if (m.n > ops.length || (m.n === ops.length && m.f !== 2) || (m.n < ops.length && ops[m.n].length !== m.f)) { ask(m.i); return; } if (m.n === ops.length) ops.push(m.h.slice()); Array.prototype.push.apply(ops[m.n], m.p); dirty(); }
      else if (m.e === 'kc') { ops.push([-1]); dirty(); } else if (m.e === 'ku') { if (m.n > ops.length) ask(m.i); else { ops.length = m.n; dirty(); } }
    }
    function bubble(t, c) { if (!D || !t) return; var s = el('span', c, t); D.bub.appendChild(s); while (D.bub.children.length > 3) D.bub.firstChild.remove(); R.anim(s, [{ opacity: 0, transform: 'translateX(-14px)' }, { opacity: 1, transform: 'none' }], { duration: 180 }); setTimeout(function () { s.remove(); }, 4200); X.haptic(8); }

    /* ---------- kreslení prstem ---------- */
    function bind(cv) {
      var id = null; function pt(e) { var b = cv.getBoundingClientRect(); return [Math.max(0, Math.min(1000, Math.round((e.clientX - b.left) / b.width * 1000))), Math.max(0, Math.min(1000, Math.round((e.clientY - b.top) / b.height * 1000)))]; }
      function on() { var p = draw(); return p && p.i === opsI && X.now() >= p.t0 - 400 && !got; }
      cv.addEventListener('pointerdown', function (e) { if (e.button > 0 || !on() || (id !== null && !e.isPrimary)) return; e.preventDefault(); id = e.pointerId; try { cv.setPointerCapture(id); } catch (z) {} var q = pt(e); cur = [col, WD[wd], q[0], q[1]]; ops.push(cur); dirty(); });
      cv.addEventListener('pointermove', function (e) { if (e.pointerId !== id || !cur) return; if (!on()) { end(); return; } var l = e.getCoalescedEvents ? e.getCoalescedEvents() : null; (l && l.length ? l : [e]).forEach(function (m) { var q = pt(m), n = cur.length; if (Math.hypot(q[0] - cur[n - 2], q[1] - cur[n - 1]) >= 4) cur.push(q[0], q[1]); }); dirty(); });
      function end() { if (cur) { flush(); cur = null; keep(); } id = null; }
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function (e) { if (e.pointerId === id) end(); }); });
    }
    function keep() { R.ls(INK, JSON.stringify({ i: opsI, o: C.pack(ops) })); }
    function undo() { if (!ops.length || cur) return; ops.pop(); sent = { n: -1, l: 0 }; X.send('ku', { i: opsI, n: ops.length }); dirty(); keep(); }
    function wipe() { if (!ops.length || cur) return; ops.push([-1]); X.send('kc', { i: opsI }); dirty(); keep(); }

    /* ---------- hádání ---------- */
    function hit(ms) { got = { i: opsI, ms: Math.max(0, Math.min(T.D, Math.round(ms))) }; X.haptic(45); sendHit(); if (D) { D.inp.className = 'kr-in'; D.inp.textContent = 'Uhodnuto!'; } }
    function sendHit() { if (Date.now() - hitAt < 1200) return; hitAt = Date.now(); X.act({ t: 'hit', i: got.i, ms: got.ms }).then(function () { X.paint(); }); }
    function key(ch) { var p = draw(); if (!p || got || !D || D.mine) return; if (buf.length < 28 && !(ch === ' ' && !buf)) buf += ch; var ms = X.now() - p.t0; if (C.exact(buf, C.W[p.w]) && ms <= T.D) { hit(ms); return; } showBuf(); }
    function enter() {
      var p = draw(), t = buf.trim(); if (!p || got || !D || D.mine || !t) return; var ms = X.now() - p.t0, w = C.W[p.w]; if (C.match(t, w) && ms <= T.D) { hit(ms); return; }
      buf = ''; X.send('kg', { t: t }); if (C.near(t, w)) bubble(t + ' — skoro!', 'hot'); else bubble(t + ' ✗', ''); showBuf(); R.anim(D.inp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 });
    }
    function showBuf() { D.inp.className = 'kr-in' + (buf ? '' : ' empty'); D.inp.textContent = buf || 'Piš, co to je'; }

    /* nástroje reagují už na dotyk, ne až na puštění: hned po tahu prohlížeč klepnutí občas spolkne */
    function tool(at, kids, fn) { var b = el('button', at, kids); b.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); if (cur) { flush(); cur = null; } fn(b); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(b); } }); return b; }
    /* ---------- obrazovka kola ---------- */
    function build(p, mine) {
      var w = C.W[p.w], cv = el('canvas', { 'aria-label': mine ? 'Plátno, kresli prstem' : 'Kresba' }), bub = el('div', 'kr-bub'), segs = [[T.F3, '3 body'], [T.F2 - T.F3, '2 body'], [T.D - T.F2, '1 bod']].map(function (s) { var i = el('i'); return { i: i, el: el('div', { style: 'flex:' + s[0] + ' 1 0' }, [i, el('b', null, s[1])]) }; });
      var word = mine ? el('div', 'kr-word', [el('small', null, 'Nakresli'), w.w]) : el('div', 'kr-hint'), kb = null, foot, inp = null;
      if (mine) {
        var cb = COL.map(function (c, i) { return tool({ class: 'kr-c' + (i === col ? ' on' : ''), style: 'background:' + c, 'aria-label': CN[i], 'data-col': String(i), text: i === 11 ? 'guma' : '' }, null, function () { col = i; cb.forEach(function (b, j) { b.classList.toggle('on', j === i); }); }); });
        var wb = WD.map(function (q, i) { return tool({ class: 'kr-b' + (i === wd ? ' on' : ''), 'aria-label': ['tenká čára', 'střední čára', 'tlustá čára'][i] }, [el('i', { style: 'width:' + [6, 12, 22][i] + 'px;height:' + [6, 12, 22][i] + 'px' })], function () { wd = i; wb.forEach(function (b, j) { b.classList.toggle('on', j === i); }); }); });
        var clr = tool({ class: 'kr-b', 'data-act': 'clear', text: 'Smazat' }, null, function () { if (!clr.classList.contains('sure')) { clr.classList.add('sure'); clr.textContent = 'Vše?'; setTimeout(function () { clr.classList.remove('sure'); clr.textContent = 'Smazat'; }, 1800); return; } clr.classList.remove('sure'); clr.textContent = 'Smazat'; wipe(); });
        function say(h) { return tool({ class: 'kr-b', 'data-say': h ? 'hot' : 'cold', text: h ? '🔥 Přihořívá' : '💧 Samá voda' }, null, function (b) { if (X.once('say', 700)) { X.send('kr', { h: h }); X.haptic(8); R.anim(b, [{ transform: 'scale(.94)' }, { transform: 'none' }], { duration: 160 }); } }); }
        foot = el('div', 'kr-tl', [el('div', 'kr-cols', cb), el('div', 'kr-btns', wb.concat([tool({ class: 'kr-b', 'data-act': 'undo', text: 'Zpět' }, null, undo), clr])), el('div', 'kr-btns', [say(1), say(0)])]);
      } else {
        inp = el('div', { class: 'kr-in empty', 'data-in': '1' }); kb = R.keyboard(el, { key: key, back: function () { if (!got && D && !D.mine) { buf = buf.slice(0, -1); showBuf(); } }, enter: enter });
        var ps = el('button', { class: 'kr-pass', style: 'visibility:hidden', text: 'Nevím, vzdávám to', onclick: function () { if (ps.getAttribute('data-sure') !== '1') { ps.setAttribute('data-sure', '1'); ps.textContent = 'Opravdu vzdát?'; return; } X.userAct({ t: 'pass', i: opsI }); } });
        foot = el('div', 'kr-gs', [inp, kb, ps]);
      }
      X.play.textContent = ''; if (D && D.kb) D.kb._off(); D = { i: p.i, w: p.w, mine: mine, cv: cv, bub: bub, segs: segs, word: word, inp: inp, kb: kb, pass: ps, hint: '' };
      X.play.appendChild(el('div', 'kr-g w', [el('div', 'kr-hd', [word, el('div', 'kr-tm', segs.map(function (s) { return s.el; }))]), el('div', 'kr-main', [el('div', 'kr-pap' + (mine ? ' me' : ''), [cv, bub])]), foot]));
      if (mine) bind(cv); else showBuf(); dirty();
    }
    function frame(p, n) {
      var ms = Math.max(0, n - p.t0), a = 0; [T.F3, T.F2, T.D].forEach(function (b, k) { var u = Math.max(0, Math.min(1, (b - ms) / (b - a))); D.segs[k].i.style.transform = 'scaleX(' + u.toFixed(3) + ')'; D.segs[k].el.className = u < 0.5 ? 'off' : ''; a = b; });
      if (!D.mine) {
        var h = C.hint(C.W[p.w], ms), j = h.join(''); if (D.hint !== j) { D.hint = j; D.word.textContent = ''; h.forEach(function (c) { D.word.appendChild(el('span', c === ' ' ? 'sp' : '', c === '_' || c === ' ' ? '' : c)); }); var cnt = h.filter(function (c) { return c !== ' '; }).length; D.word.appendChild(el('em', null, String(cnt))); }
        D.pass.style.visibility = ms > 20000 && !got ? 'visible' : 'hidden';
      }
    }
    function thumb(ink, cls) { var cv = el('canvas'), t = el('div', 'kr-th ' + cls, [cv]); requestAnimationFrame(function () { Z.render(cv, ink, cv.clientWidth || 160); }); return t; }

    var g = {
      id: 'kresli', VER: C.VER, act: C.act, eff: C.eff, score: C.score, css: CSS, mark: mark, memo: Z.memo, text: 'Jeden kreslí, druhý naživo hádá. Osm kol, střídáte se.',
      busyPhase: function (k) { return k === 'pick' || k === 'draw' || k === 'res'; },
      init: function (x) { X = x; el = x.el; dots = el('div', 'kr-dots'); for (var i = 0; i < C.N; i++) dots.appendChild(el('span')); x.mid.appendChild(dots); },
      msg: msg, joined: function () { var E = X.E(); if (!E || E.p.i === undefined) return; if (C.drawer(E, E.p.i) === me) { if (opsI === E.p.i) full(true); } else X.send('kask', { i: E.p.i }); },
      paint: function (E, k, n, x) {
        var p = E.p, i, mine = p.i !== undefined && E.o.length && C.drawer(E, p.i) === me;
        for (i = 0; i < C.N; i++) { var l = E.log[i], c = l ? (l.ok ? 'ok' : 'no') : ((k === 'pick' || k === 'draw') && p.i === i ? 'cur' : ''); if (dots.children[i].className !== c) dots.children[i].className = c; }
        if (k === 'pick') {
          x.show(false); var left = Math.max(0, Math.min(1, (p.t0 + T.PICK - n) / T.PICK));
          x.card('pick|' + p.i + '|' + mine, function () {
            var tag = el('div', 'tr-tag', 'Kolo ' + (p.i + 1) + ' z ' + C.N), bar = el('div', 'kr-pt', [el('i')]);
            if (mine) return x.box([tag, el('h3', null, 'Co nakreslíš?'), el('div', 'kr-opts', E.o[p.i].map(function (w) { return el('button', { class: 'kr-o', 'data-w': String(w), text: C.W[w].w, onclick: function () { x.userAct({ t: 'pick', i: p.i, w: w }); } }); })), bar, el('div', 'tr-sm', 'Písmena ani číslice nekresli.')], ' pop');
            return x.box([tag, x.svg(mark(), 'tr-mark'), el('h3', null, x.names[ot] + ' vybírá slovo'), el('p', null, 'Budeš hádat ty. Čím dřív, tím víc bodů.'), bar, G.TukKb ? G.TukKb.pill('Připravit klávesnici') : null], ' pop');
          });
          var bi = x.ov.querySelector('.kr-pt i'); if (bi) bi.style.transform = 'scaleX(' + left.toFixed(3) + ')';
        } else if (k === 'draw') {
          if (opsI !== p.i) { reset(p.i); var sv = R.lj(INK); if (mine && sv && sv.i === p.i && Array.isArray(sv.o) && p.t0 < n - 1500) { ops = sv.o; dirty(); } if (!mine) { ask(p.i); if (p.ink) ops = p.ink; } }
          if (!mine && p.ink && !x.live()) { var j = JSON.stringify(p.ink); if (j !== saved) { saved = j; ops = p.ink; dirty(); } }
          if (!D || D.i !== p.i || D.w !== p.w || D.mine !== mine) build(p, mine);
          x.card(null); x.show(true); frame(p, n);
        } else if (D && k !== 'draw') { if (D.kb) D.kb._off(); D = null; x.play.textContent = ''; }
        if (k === 'res') {
          x.show(false); var r = E.log[p.i], w = C.W[r.w], h = R.other(r.d), ink = opsI === p.i && ops.length ? ops : r.ink;
          x.card('res|' + p.i + '|' + r.ok + '|' + (ink ? 1 : 0), function () {
            var pt = C.tier(r.ms), secs = (r.ms / 1000).toFixed(1).replace('.', ',');
            return x.box([el('div', 'tr-tag', r.ok ? x.names[h] + ' uhodl' + x.a_(h) + ' za ' + secs + ' s' : 'Neuhodnuto'), el('h3', { 'data-word': w.w, text: w.w }), thumb(ink, 'kr-big'), r.ok ? el('div', 'kr-plus', [el('span', h, x.names[h] + ' +' + pt), el('span', r.d, x.names[r.d] + ' +1')]) : el('p', null, 'Bod nedostal nikdo.'), el('div', 'tr-sm', 'Uhodnuto ' + C.hits(E) + ' z ' + E.log.length + (p.i < C.N - 1 ? '. Teď ' + (h === me ? 'kreslíš ty.' : 'kreslí ' + x.names[h] + '.') : '.'))], ' pop');
          });
        }
      },
      tick: function (E, n, x) {
        var p = E.p, k = p.k, mine = p.i !== undefined && E.o.length && C.drawer(E, p.i) === me;
        if (k === 'draw' && mine && opsI === p.i) { if (Date.now() - fullT > 1500 && !cur) full(false); if (!x.live() && !cur && Date.now() - savT > 2500 && ops.length) { var q = C.pack(ops), j = JSON.stringify(q); if (j !== saved) { saved = j; savT = Date.now(); x.act({ t: 'ink', i: p.i, ink: q }); } } }
        if (got && k === 'draw' && got.i === p.i) sendHit(); if (got && k === 'res' && got.i === p.i && !E.log[p.i].ok) sendHit();
        /* obrázek kola uloží kreslíř; dokud ve stavu není, zkouší to znovu */
        if ((k === 'res' || k === 'pick' || k === 'draw' || k === 'end') && opsI >= 0) { var i = k === 'res' ? p.i : opsI, l = x.view().state.log[i]; if (l && !l.fin && l.d === me && opsI === i && ops.length && !fin[i] && x.once('fin' + i, 1500)) { x.act({ t: 'ink', i: i, ink: C.pack(ops) }).then(function (r) { if (r) fin[i] = 1; }); } }
        if (k === 'draw' && !seenW[p.w]) { seenW[p.w] = 1; Z.memo.add(me, [p.w], x.api); }
      },
      head: function (E) { return E.p.why === 'malo' ? 'Tentokrát nikdo' : (E.p.why === 'konec' ? 'Hra ukončena' : null); },
      done: function (E, x) {
        var h = C.hits(E), t = C.times(E), s = E.p.why === 'malo' ? 'Uhodli jste jen ' + h + ' z ' + C.N + '. K výhře je potřeba aspoň ' + C.NEED + '.' : 'Dohromady jste uhodli ' + h + ' z ' + E.log.length + '.' + (E.p.why === 'cas' && E.p.w !== 'draw' ? ' Body stejně, rozhodl rychlejší čas.' : '');
        var gal = el('div', 'kr-gal', E.log.map(function (l) { var w = C.W[l.w].w, ink = l.ink; return el('button', { class: 'kr-gi ' + l.d + (l.ok ? '' : ' no'), 'aria-label': w, onclick: function () { var z = el('div', { class: 'kr-zoom', onclick: function () { z.remove(); } }, [thumb(ink, ''), el('b', null, w), el('div', 'tr-sm', 'Kreslil' + x.a_(l.d) + ' ' + x.names[l.d])]); x.arena.appendChild(z); } }, [thumb(ink, ''), el('b', null, w + (l.ok ? '' : ' ✗'))]); }));
        return [el('p', null, s), gal];
      },
      destroy: function () { cancelAnimationFrame(raf); clearInterval(iv); if (D && D.kb) D.kb._off(); }
    }, fin = {};
    var iv = setInterval(function () { flush(); var p = X && draw(); if (p && D) frame(p, X.now()); }, 50);
    var o = R.mount(stage, api, view, g); o._z = { ops: function () { return ops; }, D: function () { return D; } }; return o;
  };
  var RULES = 'Jeden vybere slovo ze tří a kreslí, druhý to naživo vidí a hádá. Osm kol, střídáte se.\nKdo uhodne: 3 body do 25 vteřin, 2 body do 50 vteřin, pak 1 bod.\nKdo kreslil: 1 bod, když druhý uhodne.\nAby někdo vyhrál, musíte dohromady uhodnout aspoň 5 z 8 slov. Při shodě bodů rozhodne kratší čas hádání.\nPísmena a číslice se nekreslí.';
  if (G.TukGames) G.TukGames.register({
    id: 'kresli', name: 'Kresli a hádej', icon: '🎨', live: true,
    blurb: 'Naživo: jeden kreslí, druhý hádá.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, Z.memo.get(c.me)); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Kresli a hádej', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
