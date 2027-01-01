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

/* Lžeš! — otázky. Řádek: otázka|pravda|lež|lež|lež|vysvětlení. Skupiny: slovo (zapomenutá a cizí slova), vec (zajímavosti), cislo. Jen ověřitelné věci.
   Pravda i lži mají stejný tvar, aby je neprozradil sloh. Pozor: id otázky je otisk jejího textu, změna textu ji zařadí znovu mezi neviděné. */
(function (G) {
  'use strict';
  var Z = G.TukLZES = G.TukLZES || {};
  Z.data = {
    slovo: [
      'Co znamená slovo „rozšafný“?|Rozvážný a rozumný|Lehkomyslný|Rozhazovačný|Pořád veselý|Zní to jako pravý opak, proto se tak často plete.',
      'Co znamená slovo „zevrubný“?|Podrobný|Hrubý|Povrchní|Venkovský|Zevrubný popis je popis do posledního detailu.',
      'Co znamená slovo „liknavý“?|Pomalý a váhavý|Lichotivý|Lepkavý|Vlídný|Liknavý člověk všechno odkládá, dokud to jde.',
      'Co znamená slovo „kýžený“?|Vytoužený|Kyselý|Zakázaný|Ukradený|Souvisí se slůvkem kéž: kéž by už přišel ten kýžený den.',
      'Co znamená slovo „čacký“?|Statečný|Chudý|Upovídaný|Vychytralý|Čacký rytíř byl udatný a řádný rytíř.',
      'Co znamená slovo „vezdejší“?|Každodenní|Vznešený|Nebeský|Čerstvý|Známe ho z modlitby: chléb náš vezdejší.',
      'Co znamená slovo „přičinlivý“?|Pilný|Zvědavý|Hádavý|Protivný|Přičinlivý člověk se snaží a práce se nebojí.',
      'Co znamená slovo „nevrlý“?|Mrzutý|Nezkušený|Nehezký|Nemotorný|Nevrlý člověk je podrážděný a na všechno brblá.',
      'Co znamená slovo „vrtkavý“?|Nestálý|Zvědavý|Ospalý|Tvrdohlavý|O štěstí se říká, že je vrtkavé, protože se rychle obrátí.',
      'Co znamená staré slovo „jářku“?|Povídám|Na jaře|Za úsvitu|Počkej|Vzniklo stažením slov „já řku“, tedy já říkám.',
      'Co znamená staré slovo „arci“?|Ovšem|Nikdy|Potají|Bohužel|Najdeš ho hlavně ve starých knížkách, třeba u Jiráska.',
      'Co znamená staré slovo „anžto“?|Protože|Přestože|Kdykoli|Okamžitě|Knižní spojka, která dnes přežívá hlavně v žertu.',
      'Co znamená moravské slovo „včil“?|Teď|Včera|Trochu|Venku|Včil slyšíš hlavně na Slovácku a na Valašsku.',
      'Co znamená slovo „onehdy“?|Nedávno|Příště|Málokdy|Pozítří|Onehdy je před pár dny, ne za dávných časů.',
      'Co dělá člověk, který „žehrá“?|Stěžuje si|Zahřívá se u ohně|Modlí se|Šetří|Žehrat na osud znamená naříkat, že je nespravedlivý.',
      'Co dělá člověk, který „hartusí“?|Hlasitě se zlobí|Šustí papírem|Sbírá harampádí|Hraje na harfu|Kdo hartusí, láteří a rozčiluje se tak, že je ho slyšet.',
      'Co dělá člověk, který „brebentí“?|Rychle a hodně mluví|Potichu si zpívá|Třese se zimou|Chodí po špičkách|Brebentit umí hlavně malé děti, a to bez nádechu.',
      'Co znamená slovo „šalba“?|Klam|Sláva|Tanec|Úspora|Spojení šalba a klam řekne totéž dvakrát.',
      'Co jsou „pletichy“?|Úskoky a intriky|Pletené ponožky|Drobné copánky|Proutěné košíky|Pletichy se dodnes pletou, jen na ně není potřeba vlna.',
      'Co je „pápěří“?|Jemné drobné peří|Starý papír|Levná krajka|Suché listí|Nejlehčí prachové peříčko, které odnese každé fouknutí.',
      'Co je „cancour“?|Cár látky|Ošklivý tanec|Drobná mince|Falešný tón|Cancoury visí třeba z roztrhaného rukávu.',
      'Kdo je „škarohlíd“?|Člověk, co vidí všechno černě|Muž, který špatně vidí|Hlídač na hradbách|Člověk s ošklivým písmem|Starý český výraz pro pesimistu.',
      'Kdo je „hejsek“?|Švihák|Hlídač hus|Malý kluk|Nemluva|Hejsek dbal na vzhled a nejradši se předváděl.',
      'Kdo je „písmák“?|Venkovský samouk a čtenář|Výrobce razítek|Úředník na poště|Malíř reklam|Písmáci četli, opisovali knihy a psali vlastní kroniky.',
      'Kdo byl „uhlíř“?|Muž, který pálil dřevěné uhlí|Majitel dolu|Prodavač kamen|Kominík na zámku|Uhlí vznikalo v milířích, tedy v zakrytých hranicích dřeva.',
      'Co vyráběl „platnéř“?|Brnění|Plátno|Plachty|Talíře|V Praze po nich zůstalo jméno Platnéřské ulice.',
      'Co vyráběl „kolář“?|Vozy a dřevěná kola|Límce|Koláče|Krojové zástěry|Jméno Kolář proto s koláči nic společného nemá.',
      'Co vyráběl „soukeník“?|Vlněnou látku|Sudy|Sukně na zakázku|Svíčky|Sukno je hustá vlněná látka. Připomíná ho třeba Soukenická ulice.',
      'S čím pracoval „jirchář“?|S jemnou kůží|S vápnem|S peřím|S medem|Jircháři vydělávali kůži kamencem, takže zůstala měkká a světlá.',
      'Čím obchodoval „handlíř“?|Dobytkem|Kořením|Kartami|Porcelánem|Handlovat znamená smlouvat a vyměňovat.',
      'Čím se živil „hokynář“?|Drobným prodejem potravin|Opravou hodin|Vyráběním hokejek|Převozem přes řeku|Hokynářství byl krámek se vším možným pro celou ulici.',
      'Co dělal „forman“?|Převážel zboží koňským vozem|Lil kovové formy|Vedl vojenskou hudbu|Dohlížel na les|Po cestě formani nocovali v zájezdních hostincích.',
      'Co dělal „vetešník“?|Prodával staré věci|Větral sklepy|Předpovídal počasí|Mlel mouku|Veteš jsou staré, opotřebované krámy.',
      'Co je „kratiknot“?|Nůžky na knot svíčky|Druh sovy|Krátká povídka|Malý uzel|Proto se tak v českém překladu jmenuje profesor z Harryho Pottera.',
      'Co je „žejdlík“?|Stará míra, asi půl litru|Malá židle|Druh rohlíku|Hedvábný šátek|Na žejdlíky se měřilo hlavně pivo a mléko.',
      'Co je „verpánek“?|Ševcovská stolička|Dětská čepička|Drobný hlodavec|Plátěný pytlík|Nízká třínohá stolička, na které švec celý den seděl.',
      'Co je „fěrtoch“?|Zástěra|Větrák|Uzenka|Klobouk|Přišlo z němčiny, kde Vortuch znamená šátek vpředu.',
      'Co je „kacabajka“?|Teplý ženský kabátek|Dřevěná loutka|Kočičí hračka|Lidová pohádka|Prošívaný nebo podšitý kabátek nosily hlavně babičky na vsi.',
      'Co je „štucel“?|Rukávník na zahřátí rukou|Úder do ramene|Dětská stolička|Krátký dopis|Kožešinový válec, do kterého dáma strčila obě ruce.',
      'Co je „fiží“?|Krajková ozdoba na prsou|Šumivý nápoj|Lehký sníh|Jemný účes|Nabíraná krajka zdobila výstřih košile, hlavně v 18. století.',
      'Co je „vrkoč“?|Cop|Hrnec|Holub|Vůz|Spletený cop, často ozdobený stuhami.',
      'Co je „chřípí“?|Nosní dírky|Suché listí|Chraplavý hlas|Koňská hříva|Nejčastěji se s ním setkáš u koní: chvějící se chřípí.',
      'Co jsou „skráně“?|Spánky|Kolena|Kotníky|Lopatky|Místo mezi okem a uchem. Básníci na skráně rádi kladou dlaně.',
      'Co je „tlumok“?|Batoh|Tlumič|Vesnický buben|Hrubý hlas|S tlumokem na zádech vyráželi do světa tovaryši.',
      'Co je „rumpál“?|Zařízení na vytahování vody ze studny|Pirátská loď|Starý plot|Karetní hra|Hřídel s klikou, na kterou se navíjí řetěz s vědrem.',
      'Co je „žentour“?|Stroj poháněný chůzí zvířat|Ženský spolek|Výlet pro dámy|Francouzský tanec|Kůň chodil dokola a otáčel hřídelí, třeba kvůli mlácení.',
      'Co je „řebřiňák“?|Vůz se žebřinami po stranách|Nálevka na řepu|Vysoký žebřík|Druh sýra|Vozilo se na něm hlavně seno a sláma.',
      'Co je „louč“?|Smolná tříska na svícení|Okraj louky|Dlouhý provaz|Část kola|Hořící louč osvětlovala chalupy, než zlevnily svíčky a petrolej.',
      'Na co je „trdlice“?|Na lámání lnu|Na pečení trdelníku|Na chytání ryb|Na mletí máku|Dřevěný nástroj, který zbavil stonky lnu tvrdé slupky.',
      'Co jsou „došky“?|Slaměné snopky na střechu|Malé dveře|Krátké dopisy|Letní boty|Dobře položená došková střecha vydrží desítky let.',
      'Co je „mázhaus“?|Vstupní síň měšťanského domu|Domácí mazanec|Sklad oleje|Hostinec za městem|V mázhausu se obchodovalo a často i čepovalo pivo.',
      'Co je „vejminek“?|Bydlení pro staré rodiče na statku|Výjimka ze zákona|Stodola na vejce|Přestávka při žních|Hospodář předal statek dětem a sám se odstěhoval na vejminek.',
      'Co se dělalo na „přástkách“?|Předla se vlna a len|Tloukly se ořechy|Pralo se prádlo|Pekl se chléb|Hlavně se u toho ale zpívalo, vyprávělo a namlouvalo.',
      'Co jsou „šibřinky“?|Sokolský maškarní ples|Slané tyčinky|Drobné ryby|Dětské housle|Sokolové je pořádají od 19. století v době masopustu.',
      'Co je „oukrop“?|Česneková polévka|Vařící mléko|Tvrdý chléb|Okraj pole|Chudá polévka z vody, česneku a chleba.',
      'Co je na Plzeňsku „vošouch“?|Bramborák|Ovčí sýr|Ošoupaný kabát|Lenoch|Jinde mu říkají cmunda, strouhanec nebo kremzlík.',
      'Co jsou „boží milosti“?|Smažené křehké pečivo|Svatební slib|Odpuštěné dluhy|Jarní květiny|Tradiční masopustní dobrota obalená v cukru.',
      'Co je „žahour“?|Hustá borůvková omáčka|Pálivá hořčice|Popálenina od kopřivy|Lesní strašidlo|Patří k Jindřichovu Hradci, jí se s knedlíky nebo lívanci.',
      'Co je „hohol“?|Kachna|Účes|Klobouk|Vodní vír|Hohol severní hnízdí v dutinách stromů, třeba na Třeboňsku.',
      'Co je „lelek“?|Noční pták|Dlouhý rukáv|Rybářský háček|Bahnitá cesta|Přes den sedí bez hnutí na větvi.',
      'Co je „piskoř“?|Ryba|Krtek|Píšťalka|Hromada písku|Hadovitá ryba, která při vytažení z vody pískavě vypouští vzduch.',
      'Co je „kulíšek“?|Nejmenší česká sova|Dětský přesýpací míč|Drobný knedlíček|Lesní houba|Je o něco málo větší než vrabec.',
      'Co znamená slovinské slovo „otrok“?|Dítě|Dělník|Obruč|Dědeček|Dětské hřiště se tam řekne otroško igrišče.',
      'Co znamená ruské slovo „užasnyj“?|Hrozný|Krásný|Úzký|Večerní|Pochvala „úžasný“ by proto v Rusku mohla urazit.',
      'Co znamená polské slovo „czerstwy“?|Okoralý|Čerstvý|Červený|Čtvrtý|Kdo si v Polsku řekne o czerstwy chleb, dostane starý.',
      'Co znamená polské slovo „dywan“?|Koberec|Pohovka|Divadlo|Polštář|Obě slova pocházejí z perštiny, jen se každé usadilo jinde.',
      'Co znamená srbské slovo „vredan“?|Pilný|Zlobivý|Zraněný|Líný|Kdo ti v Srbsku řekne, že jsi vredan, ten tě chválí.',
      'Co znamená chorvatské slovo „pravo“?|Rovně|Doprava|Zpátky|Pomalu|Česká auta kvůli tomu už zabloudila mnohokrát. Doprava je desno.',
      'Který měsíc je chorvatský „listopad“?|Říjen|Prosinec|Září|Duben|Na jihu padá listí jindy. Náš listopad je tam studeni.',
      'Co znamená litevské slovo „ačiū“?|Děkuji|Na zdraví|Promiňte|Dobrou noc|Čte se skoro přesně jako kýchnutí.',
      'Co znamená japonské slovo „tsundoku“?|Hromadění nepřečtených knih|Usínání ve vlaku|Umění balit dárky|Jedení ve stoje|Kupuješ knihy, skládáš je na hromádky a čteš něco jiného.',
      'Co znamená japonské slovo „komorebi“?|Slunce prosvítající listím|První sníh v roce|Vůně čaje|Ticho po dešti|Čeština na to jedno slovo nemá.',
      'Co znamená švédské slovo „lagom“?|Tak akorát|Moc drahé|Velmi hlasité|Skoro hotové|Nic moc, nic málo. Švédové v tom vidí celý životní styl.',
      'Co znamená brazilské slovo „cafuné“?|Hlazení někoho ve vlasech|Druhá ranní káva|Šeptání do ucha|Tanec naboso|Něžné probírání prstů vlasy toho, koho máš rád.',
      'Co znamená filipínské slovo „gigil“?|Chuť zmáčknout něco roztomilého|Hlasitý smích|Strach z výšek|Únava po jídle|Přesně ten pocit, když vidíš štěně nebo buclaté miminko.',
      'Co znamená skotské slovo „tartle“?|Zaváhat, když si nevybavíš jméno|Ztratit klíče od domu|Zakopnout o práh|Přijít pozdě na čaj|Ta trapná vteřina, než někoho představíš.',
      'Co znamená německé slovo „Kummerspeck“?|Kila přibraná ze smutku|Slanina k snídani|Nudný dopis|Hlučný soused|Doslova slanina ze žalu.',
      'Co doslova znamená nizozemské slovo pro zavináč?|Opičí ocásek|Kočičí ucho|Sloní chobot|Myší díra|Nizozemsky se řekne apenstaartje. Italové v zavináči vidí šneka.',
      'Co doslova znamená název Lego?|Hraj si dobře|Malá kostka|Postav dům|Pevný spoj|Dánské leg godt, zkrácené do jednoho slova.',
      'Co znamená slovo „petrichor“?|Vůně po dešti|Kamenná zahrada|Ozvěna v horách|Ranní mlha|Vědci ho složili v roce 1964 z řeckých slov.'
    ],
    vec: [
      'Jakou barvu má kůže ledního medvěda?|Černou|Růžovou|Bílou|Šedomodrou|Chlupy jsou průsvitné a duté, bíle jen vypadají.',
      'Jaký tvar má trus vombata?|Kostky|Hvězdičky|Spirály|Dokonalé kuličky|Kostičky se nekutálejí, takže si jimi vombat značí kameny.',
      'Jakou barvu má krev chobotnice?|Modrou|Zelenou|Černou|Žlutou|Kyslík v ní váže měď, u nás je to železo.',
      'Čím motýl ochutnává list, na který si sedne?|Nohama|Očima|Ušima|Chloupky na zádech|Na nohou má chuťová čidla, takže samička hned pozná, jestli je na správné rostlině.',
      'Jakou barvu mají čerstvě vylíhlí plameňáci?|Šedou|Růžovou|Žlutou|Černou|Zrůžoví až časem díky barvivům v potravě.',
      'Které zvíře má otisky prstů skoro jako člověk?|Koala|Mýval|Klokan|Surikata|Pod mikroskopem si je může splést i odborník.',
      'Jakou chuť kočky necítí?|Sladkou|Slanou|Kyselou|Hořkou|Chybí jim funkční receptor. O dort jim jde nejspíš kvůli tuku.',
      'Jaké pohlaví mívají skoro všechny tříbarevné kočky?|Samičí|Samčí|Půl na půl|Neurčité|Barvu nese chromozom X. Tříbarevný kocour je velká vzácnost.',
      'Čím se pes potí?|Tlapkami|Ušima|Ocasem|Jazykem|Potní žlázy má hlavně na polštářcích. Chladí se ale dýcháním.',
      'Co má každý pes jedinečné jako člověk otisk prstu?|Otisk čenichu|Tvar ocasu|Barvu jazyka|Počet vousků|Podle otisku čenichu se psi dají i evidovat.',
      'Jakou barvu má jazyk čau-čaua?|Modročernou|Sytě oranžovou|Bílou|Zelenou|Štěňata se rodí s růžovým, ztmavne až po pár týdnech.',
      'Čím si tučňák kroužkový namlouvá samici?|Oblázkem|Rybí hlavou|Kouskem ledu|Peříčkem|Z kamínků staví hnízdo, takže hezký oblázek je vážná nabídka.',
      'Kdo zahřívá vejce tučňáka císařského?|Samec|Samice|Starší sourozenci|Sluncem ohřátý písek|Asi dva měsíce ho drží na nohou a celou dobu nejí.',
      'Co se stane, když skupince klaunů očkatých zmizí samice?|Z největšího samce bude samice|Ryby se rozplavou|Vyberou si sasanku jako matku|Přestanou být oranžoví|Hledá se Nemo by se tak podle biologie odehrál trochu jinak.',
      'Který pták umí létat i pozadu?|Kolibřík|Rorýs|Vlaštovka|Sýkora|Křídly opisuje ležatou osmičku a umí i viset na místě.',
      'Co má pštros menší než jedno své oko?|Mozek|Srdce|Vejce|Žaludek|Oko má v průměru asi pět centimetrů, je největší ze všech suchozemských zvířat.',
      'Jakou barvu má tekutina, kterou se hroch „potí“?|Červenou|Modrou|Zelenou|Černou jako inkoust|Není to krev ani pot. Chrání kůži před sluncem a bakteriemi.',
      'Co krokodýl nedokáže?|Vypláznout jazyk|Zavřít oči|Plavat ve slané vodě|Běhat po souši|Jazyk má blánou přirostlý ke spodní čelisti.',
      'Co se stane se zlatou rybkou, když žije dlouho ve tmě?|Zbledne|Zmodrá|Začne svítit|Zdvojnásobí váhu|Barvivo v kůži se tvoří díky světlu.',
      'Z čeho je roh nosorožce?|Ze stejné látky jako nehty|Z pravé kosti|Ze slonoviny|Ze zkamenělé kůže|Je to keratin a roste po celý život.',
      'Co si vrány dokážou pamatovat celé roky?|Lidské obličeje|Názvy ulic|Telefonní čísla|Data narozenin|Kdo je naštve, toho poznají a varují před ním i ostatní.',
      'Co se holubi při pokusu naučili rozlišovat?|Obrazy Moneta a Picassa|Staré a nové mince|Češtinu a němčinu|Pravé a falešné bankovky|Japonský pokus z roku 1995. Poznali i obrazy, které předtím neviděli.',
      'Jak reaguje potkan na lechtání?|Směje se ultrazvukem|Usne|Začne kýchat|Ztuhne jako kámen|Píská tak vysoko, že to člověk bez přístroje neslyší.',
      'Jak se delfíni navzájem oslovují?|Vlastním hvizdem jako jménem|Klepnutím ploutví|Počtem bublin|Barvou břicha|Na napodobený vlastní hvizd delfín odpoví, na cizí ne.',
      'Jak spí delfín?|Jen jednou polovinou mozku|Zahrabaný v písku|Vůbec nespí|Hlavou dolů u dna|Druhá půlka hlídá, aby se včas nadechl.',
      'Co občas dělají mořské vydry, když spí na hladině?|Drží se za tlapky|Chrápou ve sboru|Dýchají pod vodou|Vrtí ocasem jako pes|Díky tomu je proud neodnese od sebe.',
      'Jakou zorničku má koza?|Vodorovný obdélník|Svislou čárku|Hvězdičku|Písmeno V|Vidí tak do široka a snáz si všimne nebezpečí.',
      'Co mořské hvězdici úplně chybí?|Mozek|Ústa|Žaludek|Nohy|Obejde se bez něj, stačí jí nervový prstenec. Nemá ani krev.',
      'Čím umí některé sladkovodní želvy dýchat pod vodou?|Zadečkem|Krunýřem|Drápy|Očima|Kyslík přijímají přes kloaku. Hodí se to hlavně při zimování.',
      'Co umí medúza Turritopsis dohrnii?|Znovu omládnout|Létat nad hladinou|Mluvit s rybami|Žít na souši|V nouzi se vrátí do stadia polypa a začne růst nanovo.',
      'Čím láká samec japonského čtverzubce samici?|Kruhovým obrazcem v písku|Zpěvem pod korálem|Skládáním mušlí do věže|Svítícím břichem|Kruh má asi dva metry a kreslí ho ploutvemi zhruba týden.',
      'Kdo se jako první proletěl horkovzdušným balonem?|Ovce, kachna a kohout|Dva bratři a pes|Francouzská hraběnka|Koza a opice|Letěli v roce 1783 z Versailles a let přežili.',
      'Která zvířata se do vesmíru dostala jako první?|Octomilky|Myši|Opice|Žáby|Američané je vyslali v roce 1947 a vrátily se živé.',
      'Jaké zvíře je národním symbolem Skotska?|Jednorožec|Ovce|Jelen|Rys|Na skotských znacích se objevuje už od středověku.',
      'Čeho musí mít ve Švýcarsku majitel aspoň dva kusy?|Morčat|Koček|Zlatých hodinek|Kol na jednu rodinu|Morčata jsou společenská a zákon jim osamělost zakazuje.',
      'Kdo je čestným členem norské královské gardy?|Tučňák|Sob|Husky|Papoušek|Tučňák Nils Olav žije v zoo v Edinburghu a byl i povýšen.',
      'Kdo pomáhá sázet stromy tím, že zapomíná?|Veverka|Bobr|Jezevec|Zajíc|Zahrabe si oříšky a část z nich už nikdy nenajde.',
      'Co je z botanického pohledu banán?|Bobule|Oříšek|Lusk|Peckovice|Roste navíc na bylině, ne na stromě.',
      'Co jsou skutečné plody jahody?|Tečky na povrchu|Zelené lístky|Bílý střed|Celá červená část|Každá tečka je jedna malá nažka. Červená dužina je zduřelé lůžko květu.',
      'K jakým rostlinám patří arašídy?|K luštěninám|K ořechům|K bramborám|K obilí|Jsou příbuzné hrachu a zrají pod zemí.',
      'Z jaké rostliny je pravá vanilka?|Z orchideje|Z růže|Z kaktusu|Z cukrové třtiny|Lusky se sklízejí zelené a voní až po dlouhém sušení.',
      'Co jsou kapary?|Poupata|Semínka|Drobné olivy|Mladé hrášky|Sbírají se ručně, než květ kaparovníku rozkvete.',
      'Z čeho je šafrán?|Z blizen krokusu|Z kůry stromu|Z kořene zázvoru|Z pylu slunečnic|Na jediný gram je potřeba víc než sto květů.',
      'Na čem roste ananas?|Na bylině u země|Na vysoké palmě|Na popínavé liáně|Na keři s trny|Každá rostlina nese obvykle jen jeden ananas.',
      'Co většinou bývá ve „wasabi“ v restauraci?|Obarvený křen|Rozmačkaný hrášek|Zelený zázvor|Avokádo se špenátem|Pravé wasabi je drahé a chuť po nastrouhání rychle ztrácí.',
      'Odkud pochází předchůdce croissantu?|Z Rakouska|Z Portugalska|Z Egypta|Z Belgie|Francouzi navázali na vídeňský rohlíček zvaný Kipferl.',
      'Ve které zemi vznikla pizza Havaj?|V Kanadě|Na Havaji|V Itálii|V Austrálii|Ananas na ni dal v roce 1962 Sam Panopoulos, rodák z Řecka.',
      'Ve které zemi vznikl salát Caesar?|V Mexiku|V Itálii|Ve Francii|V Řecku|Vymyslel ho restauratér Caesar Cardini v Tijuaně.',
      'Ve které zemi vznikla Fanta?|V Německu|V Brazílii|Ve Španělsku|V Itálii|Vyráběla se z toho, co zrovna bylo, třeba ze syrovátky a jablek.',
      'Odkud byl sládek, který uvařil první plzeňský ležák?|Z Bavorska|Z Plzně|Z Belgie|Z Moravy|Josef Groll ho uvařil v roce 1842.',
      'Ve kterém městě vznikla první kostka cukru?|V Dačicích|V Kolíně|V Paříži|V Pardubicích|Jakub Kryštof Rad na ni získal výsadu v roce 1843. Má tam i pomníček.',
      'Díky čemu vznikla Kofola?|Zbyl kofein z pražení kávy|Rozbila se linka na sirup|Zkažená várka piva|Prohraná sázka chemiků|Chemici hledali, jak ten odpadní kofein využít, a namíchali sirup.',
      'Co chybí v bílé čokoládě?|Kakaový prášek|Cukr|Mléko|Kakaové máslo|Je z kakaového másla, mléka a cukru, proto není hnědá.',
      'Co uvnitř zrnka udělá z kukuřice popcorn?|Voda|Olej|Vzduch|Cukr|Změní se v páru, tlak vzroste a slupka praskne.',
      'Jakou barvu měla kdysi většina mrkve?|Fialovou nebo žlutou|Zelenou|Růžovou|Modrou|Oranžová se rozšířila až díky nizozemským pěstitelům.',
      'Kde roste kešu oříšek?|Venku pod kešu jablkem|Pod zemí na kořenech|V trojici v ostnaté slupce|Uvnitř velkého melounu|Jablko i oříšek visí spolu, oříšek trčí dolů.',
      'Čím měla původně být bublinková fólie?|Tapetou|Matrací|Pláštěnkou|Filmovým plátnem|Vynálezci v roce 1957 slepili dva sprchové závěsy.',
      'K čemu původně sloužila modelína Play-Doh?|K čištění tapet|K těsnění oken|K pečení|K léčbě kopyt|Stíraly se s ní saze ze stěn. Pak ji děti začaly používat ve školce.',
      'Co inspirovalo vynálezce suchého zipu?|Plody lopuchu v psí srsti|Včelí plástev|Pavoučí síť|Hřbet ježka|Švýcar George de Mestral si je po procházce prohlédl pod mikroskopem.',
      'Co přivedlo inženýra k vynálezu mikrovlnky?|Roztavená tyčinka v kapse|Popálená ruka|Bouřka nad laboratoří|Rozbitá trouba|Percy Spencer zrovna stál u součástky pro radar.',
      'Co mělo původně vzniknout místo lepidla na samolepicí lístečky?|Velmi silné lepidlo|Lak na vlasy|Průhledná barva|Zubní pasta|Lepilo slabě a dlouho nikdo nevěděl, k čemu to je.',
      'Co sledovala první webkamera na světě?|Konvici s kávou|Dveře do banky|Akvárium|Londýnské počasí|Vědci v Cambridgi chtěli vědět, jestli má smysl jít do kuchyňky.',
      'Z čeho byla první počítačová myš?|Ze dřeva|Ze skla|Z gumy|Z porcelánu|Douglas Engelbart ji v 60. letech navrhl jako krabičku s kolečky.',
      'Co se jako první prodalo na eBay?|Rozbité laserové ukazovátko|Plyšový medvěd|Stará gramodeska|Kolo bez sedla|Kupující tvrdil, že rozbitá ukazovátka sbírá.',
      'Na čem byl čárový kód poprvé namarkován v obchodě?|Na žvýkačkách|Na mléce|Na mýdle|Na novinách|Stalo se to v roce 1974 v americkém státě Ohio.',
      'Kde se natočilo první video na YouTube?|V zoo u slonů|Na svatbě|V garáži|Na pláži|Má 19 vteřin a mluví v něm spoluzakladatel Jawed Karim.',
      'Co stálo v první SMS na světě?|Veselé Vánoce|Haló, slyšíš mě|Jsi doma|Zkouška jedna dva|Přišla v prosinci 1992 na telefon ředitele z Vodafonu.',
      'Po kom se jmenuje Bluetooth?|Po dánském králi|Po modrém žralokovi|Po psu vynálezce|Po zubaři z Texasu|Harald Modrozub sjednotil Dány. Logo tvoří jeho runy.',
      'Jak se původně jmenoval vyhledávač Google?|BackRub|FindMe|WebCat|Lucky|Znamená to masáž zad a šlo o hodnocení zpětných odkazů.',
      'Co původně vyrábělo Nintendo?|Hrací karty|Deštníky|Čajové konvice|Hodinky|Firma vznikla už v roce 1889 v Kjótu.',
      'Jaké povolání měl Mario v první hře Donkey Kong?|Tesař|Instalatér|Kuchař|Pošťák|Instalatérem se stal až později. A ještě se nejmenoval Mario.',
      'Čeho vyrábí Lego víc než kdokoli jiný na světě?|Pneumatik|Koleček na kufry|Knoflíků|Plastových lžiček|Jsou malinké, ale ročně jich jsou stovky milionů.',
      'Jaké zvuky použili tvůrci Jurského parku pro raptory?|Páření želv|Vrzání dveří|Štěkot jezevčíka|Nakřápnutou trubku|Prozradil to zvukař filmu Gary Rydstrom.',
      'Po kom dostal jméno Indiana Jones?|Po psu George Lucase|Po Lucasově dědečkovi|Po indickém náčelníkovi|Po kapele|Stejný pes, malamut Indiana, byl i předlohou pro Chewbaccu.',
      'Čí ruce kreslí Rose ve filmu Titanic?|Režiséra Jamese Camerona|Leonarda DiCapria|Pouličního malíře|Kate Winslet|Cameron nakreslil i samotný portrét.',
      'Co zachránilo Příběh hraček 2 po smazání dat?|Záloha doma u kolegyně|Kopie v kině|Tajná disketa režiséra|Papírové kresby|Měla malé dítě, a tak pracovala i z domova.',
      'Jak se měl původně jmenovat seriál Přátelé?|Insomnia Cafe|Central Perk|Six in the City|Coffee People|Vystřídal několik názvů, než zbylo jen Friends.',
      'Z čeho se za druhé světové války dělaly sošky Oscara?|Z malované sádry|Ze dřeva|Ze skla|Z čokolády|Kovu byl nedostatek. Po válce si je herci vyměnili za pravé.',
      'Jak se měl původně jmenovat Mickey Mouse?|Mortimer|Melvin|Marvin|Maurice|Podle tradovaného příběhu si změnu vyžádala manželka Walta Disneyho.',
      'Kdo ve 30. letech mluvil za Mickeyho Mouse?|Walt Disney|Charlie Chaplin|Disneyho manželka|Neznámý telefonista|Hlas mu půjčoval až do 40. let. Úplně první slova ale namluvil skladatel Stalling.',
      'Z jakého slova pochází jméno Shrek?|Ze slova pro strach|Ze slova pro bažinu|Ze slova pro cibuli|Ze slova pro zeleň|Odpovídá mu německé Schreck, tedy leknutí.',
      'Za co se kdysi rozdávaly olympijské medaile?|Za malování a básně|Za vaření|Za šachy|Za nejhezčí dres|Umělecké soutěže byly součástí her v letech 1912 až 1948.',
      'Který sport býval oficiálně na olympiádě?|Přetahování lanem|Skákání v pytlích|Chůze na chůdách|Hod vejcem|Soutěžilo se v něm mezi lety 1900 a 1920.',
      'Z čeho je hlavně olympijská zlatá medaile?|Ze stříbra|Z mědi|Z ryzího zlata|Z niklu|Zlata je na ní jen pár gramů na povrchu.',
      'Co posloužilo jako první basketbalový koš?|Bedýnka na broskve|Kbelík od mléka|Klobouk|Rybářská síť|Bylo to v roce 1891 a dno koše původně zůstalo.',
      'Jakou barvu měly míčky na Wimbledonu ještě v roce 1985?|Bílou|Oranžovou|Žlutou|Zelenou|Žluté se tam poprvé objevily o rok později.',
      'Co měla původně pro Paříž být Eiffelova věž?|Stavba na dvacet let|Maják pro lodě|Obří hodiny|Dar pro Anglii|Zachránilo ji hlavně to, že se hodila jako anténa.',
      'Jakou barvu měla nová Socha Svobody?|Měděně hnědou|Zelenou|Bílou|Zlatou|Zezelenala až časem, jak měď reagovala se vzduchem.',
      'Kdo vymyslel slovo robot?|Malíř Josef Čapek|Spisovatel Isaac Asimov|Inženýr Emil Škoda|Herec Jan Werich|Karel hledal jméno pro bytosti v R.U.R. a bratr mu poradil.',
      'Ze jména jakého města vzniklo slovo dolar?|Z Jáchymova|Z Kutné Hory|Z Drážďan|Z Dallasu|Ze stříbrných jáchymovských tolarů, německy Joachimsthaler.',
      'Z čeho Otto Wichterle postavil stroj na kontaktní čočky?|Ze stavebnice Merkur|Z šicího stroje|Z gramofonu|Z mlýnku na maso|Bylo to o Vánocích 1961 doma v kuchyni.',
      'Co přivedlo Zdeňka Milera na nápad kreslit krtka?|Zakopl o krtinec|Přání dcery|Zpráva v novinách|Krtek ve sklepě|Hledal zvířátko, které ještě nepoužil Disney.',
      'Jaký světový rekord drží Hranická propast?|Nejhlubší zatopená jeskyně|Nejteplejší jezero|Nejstarší pramen|Nejužší kaňon|Robot v ní v roce 2022 klesl do 450 metrů a dna nedosáhl.',
      'Co pohánělo první pražskou tramvaj?|Koně|Pára|Vítr|Řetěz pod dlažbou|Koňka vyjela v roce 1875 z Karlína k rozestavěnému Národnímu divadlu.',
      'Podle čeho se jmenuje měsíc září?|Podle jelení říje|Podle ranní záře|Podle hvězd|Podle ohňů na polích|Vzniklo ze slov „za říje“. Od říje je i říjen.',
      'Jaké jméno nese planetka číslo 7796?|Járacimrman|Švejk|Krteček|Saxana|Objevili ji na jihočeské hvězdárně Kleť.',
      'Podle čeho se tradičně řadí lidé v islandském telefonním seznamu?|Podle křestních jmen|Podle povolání|Podle věku|Podle ulice|Většina Islanďanů nemá rodné příjmení, jen jméno po otci nebo matce.',
      'Co má Bolívie, i když neleží u moře?|Námořnictvo|Velrybářské muzeum|Továrnu na ponorky|Flotilu ledoborců|Lodě cvičí na jezeře Titicaca a na řekách.',
      'Jak si norské městečko Rjukan v zimě přivádí slunce na náměstí?|Zrcadly na kopci|Obří žárovkou|Bílou střechou radnice|Balonem s lampou|Od podzimu do jara tam kvůli horám jinak slunce nedosáhne.',
      'Která země má nejvíc ostrovů?|Švédsko|Indonésie|Řecko|Filipíny|Napočítali jich tam přes 260 tisíc, většina je neobydlená.',
      'Která země má nejvíc časových pásem?|Francie|Rusko|USA|Čína|Má jich dvanáct díky územím roztroušeným po světě.',
      'Která země má víc pyramid než Egypt?|Súdán|Libye|Maroko|Turecko|Súdánské pyramidy jsou menší a stavěli je vládci Kuše.',
      'Která poušť je na světě největší?|Antarktida|Sahara|Gobi|Arabská|Poušť se pozná podle srážek, ne podle horka.',
      'Co je zvláštní na vlajce Nepálu?|Není čtyřúhelníková|Má na každé straně jinou barvu|Je průhledná|Nemá žádnou barvu kromě bílé|Tvoří ji dva trojúhelníky nad sebou.',
      'Co v Bulharsku tradičně znamená kývnutí hlavou?|Ne|Děkuji|Pojď sem|Zaplatím|A zavrtění zase znamená ano.',
      'Kdo bývá nejblíž bodu Nemo uprostřed Tichého oceánu?|Kosmonauti na oběžné dráze|Rybáři z Chile|Strážci majáku|Vědci na Antarktidě|Nejbližší pevnina je přes 2 600 km daleko, stanice létá asi 400 km vysoko.',
      'Co trvá Venuši déle než celý oběh kolem Slunce?|Jedna otočka kolem osy|Jeden východ slunce|Jedna písečná bouře|Oběh jejího měsíce|Otočka jí zabere 243 pozemských dní, oběh kolem Slunce jen 225.',
      'Jakou barvu má západ slunce na Marsu?|Modrou|Zelenou|Fialovou|Sytě rudou|Jemný prach ve vzduchu propouští kolem slunce hlavně modré světlo.',
      'Která planeta by plavala na vodě, kdyby byla dost velká vana?|Saturn|Mars|Merkur|Venuše|Má menší průměrnou hustotu než voda.',
      'Která planeta se kolem Slunce spíš kutálí po boku?|Uran|Jupiter|Mars|Merkur|Osa rotace je skloněná asi o 98 stupňů.',
      'Čím podle kosmonautů páchne skafandr po výstupu do vesmíru?|Spáleným masem a kovem|Shnilými vejci|Mořem|Levandulí|Někdo tu vůni přirovnává i ke svařování.',
      'Co se stane s diamantem, když ho na vzduchu hodně rozpálíš?|Shoří|Zčerná a ztvrdne|Roztaje na sklo|Nic|Je to čistý uhlík, takže po něm zbyde hlavně oxid uhličitý.',
      'Který kov ti roztaje v dlani?|Gallium|Cín|Olovo|Hliník|Stačí mu necelých 30 stupňů.',
      'Jaký tvar má velká padající dešťová kapka?|Zploštělé housky|Slzy se špičkou|Dokonalé koule|Tenké jehličky|Zespodu ji zmáčkne odpor vzduchu.',
      'Jaký tvar má duha viděná z letadla?|Celý kruh|Rovná čára|Trojúhelník|Dva oblouky do kříže|Ze země jen polovinu zakryje obzor.',
      'Co se v Oregonu rozrostlo skoro na deset kilometrů čtverečních?|Podhoubí jedné václavky|Kořeny jedné sekvoje|Jediný keř borůvky|Mraveniště|Je to největší známá houba na světě a většina z ní je schovaná pod zemí.',
      'Čeho je na Zemi víc než hvězd v Mléčné dráze?|Stromů|Lidí|Aut|Velryb|Stromů je asi tři biliony, hvězd nejvýš několik set miliard.',
      'Čím je ve skutečnosti „květ“ slunečnice?|Stovkami drobných kvítků|Jedním velkým listem|Zdřevnatělou houbou|Shlukem kořínků|Z každého kvítku uvnitř může být jedno semínko.',
      'Co vidíš pořád, ale mozek to přehlíží?|Vlastní nos|Vlastní uši|Mrkání druhých|Barvu nebe|Zavři jedno oko a hned ho uvidíš.',
      'Kde máš nejmenší kost v těle?|V uchu|V nose|V malíčku na noze|V zápěstí|Jmenuje se třmínek a měří asi tři milimetry.',
      'Které zvíře ještě žilo, když se stavěly pyramidy?|Mamut|Tyranosaurus|Trilobit|Archeopteryx|Poslední mamuti přežívali na Wrangelově ostrově.',
      'Co je starší než říše Aztéků?|Výuka na Oxfordu|Sixtinská kaple|Tištěné noviny|Dalekohled|V Oxfordu se učilo už v 11. století, Aztékové založili Tenochtitlán až ve 14.',
      'K čemu měla Kleopatra časově blíž než ke stavbě Cheopsovy pyramidy?|K přistání na Měsíci|K vynálezu kola|K vynálezu písma|K době dinosaurů|Pyramida stála asi 2 500 let před ní, Měsíc přišel 2 000 let po ní.',
      'Za co museli filmaři platit ještě v roce 2014?|Za píseň Happy Birthday|Za slovo haló|Za hymnu Anglie|Za Betlémskou hvězdu|Vydavatel přišel o práva až u soudu v roce 2015.'
    ],
    cislo: [
      'Kolik očí má včela?|5|2|4|8|Dvě velké složené po stranách a tři malé jednoduché na temeni.',
      'Kolik krčních obratlů má žirafa?|7|14|21|32|Přesně jako člověk, jen je každý dlouhý asi čtvrt metru.',
      'O kolik stupňů umí sova otočit hlavu?|Asi o 270|Asi o 120|Asi o 180|O celých 360|Očima totiž skoro nehne, tak musí hýbat celou hlavou.',
      'Kolik zubů má dospělý pes?|42|28|36|52|Dospělá kočka jich má jen 30.',
      'Kolik prstů má kočka obvykle dohromady?|18|16|20|24|Vpředu má na každé tlapce pět, vzadu jen čtyři.',
      'Kolik prstů má pštros na jedné noze?|2|3|4|5|Většina ptáků má čtyři. Pštrosovi méně prstů pomáhá běhat.',
      'Kolik zoubků má hlemýžď?|Tisíce|Žádný|Přesně 4|Asi 60|Sedí v řadách na drsném jazýčku, kterým strouhá listy.',
      'Kolik hraček poznala podle jména border kolie Chaser?|Přes 1 000|Asi 60|Asi 150|Přes 10 000|Učil ji psycholog v důchodu, několik hodin denně.',
      'Jak často chodí lenochod na záchod?|Asi jednou týdně|Dvakrát za hodinu|Každé ráno|Jednou za půl roku|Kvůli tomu pomalu sleze ze stromu až na zem.',
      'Kolik medu vyrobí jedna včela za celý život?|Zlomek čajové lžičky|Asi půl sklenice|Asi dvě polévkové lžíce|Asi hrneček|Uvádí se asi dvanáctina lžičky. Sklenice je dílo stovek včel.',
      'Kolik hodin denně prospí koala?|Až 20|Nejvýš 6|Asi 9|Asi 12|Listy blahovičníku dávají málo energie, tak s ní šetří.',
      'Jak dlouhý jazyk má žirafa?|Asi půl metru|Asi 15 cm|Asi 2 metry|Asi 1,5 metru|A je tmavý, nejspíš aby se nespálil na slunci.',
      'Jak dlouho vydrží rorýs ve vzduchu bez přistání?|Až 10 měsíců|Nejvýš 5 hodin|Asi 2 dny|Asi týden|Jí, pije i spí za letu.',
      'Kolika let se může dožít žralok grónský?|Přes 250|Asi 40|Asi 70|Nejvýš 120|Je to nejdéle žijící známý obratlovec. Roste asi centimetr za rok.',
      'O kolik centimetrů může bambus vyrůst za den?|Asi o 90|Asi o 2|Asi o 10|Asi o 25|Platí to pro nejrychlejší druhy v ideálních podmínkách.',
      'Kolik let má nejstarší známá živá borovice?|Přes 4 800|Asi 700|Asi 1 500|Přes 12 000|Roste v Kalifornii, říká se jí Metuzalém a místo se tají.',
      'Kolik kostí má dospělý člověk?|206|106|312|418|Přes polovinu z nich máš v rukou a v nohou.',
      'Kolik slin vyrobí člověk za den?|Asi litr|Asi 5 litrů|Asi 3 lžíce|Asi decilitr|Za život by to vydalo na slušný bazén.',
      'Kolik procent energie spotřebuje v klidu mozek?|Asi 20|Asi 3|Asi 45|Asi 70|Váží přitom jen asi dvě procenta těla.',
      'O kolik centimetrů může kosmonaut ve vesmíru vyrůst?|Až o 5|Až o 20|Až o 12|Až o 30|Páteř se bez tíže natáhne. Po návratu se zase zkrátí.',
      'Kolik východů slunce za den zažije posádka vesmírné stanice?|16|2|7|48|Zemi oblétne jednou za hodinu a půl.',
      'O kolik se od nás každý rok vzdálí Měsíc?|Asi o 4 cm|Asi o 3 metry|Asi o 120 metrů|Asi o 2 km|Měří se to laserem, který odrážejí zrcátka po kosmonautech.',
      'Kolik golfových míčků nechal na Měsíci Alan Shepard?|2|7|12|18|Odpálil je v roce 1971 během mise Apollo 14.',
      'Kolik Zemí by se objemem vešlo do Slunce?|Asi 1,3 milionu|Asi 900|Asi 20 tisíc|Asi 150 milionů|Na samotný průměr Slunce by se jich vešlo asi 109.',
      'Kolik váží obyčejný kupovitý mrak?|Asi 500 tun|Asi 30 kg|Asi 800 kg|Asi 5 tun|Voda je v něm rozptýlená do drobných kapiček, proto nespadne.',
      'Kolikrát je blesk žhavější než povrch Slunce?|Asi 5krát|Je naopak chladnější|Asi 50krát|Asi 300krát|Vzduch v něm se ohřeje asi na 30 tisíc stupňů.',
      'Při jaké teplotě ukazují Celsius i Fahrenheit totéž?|Při −40|Při 0|Při 100|Při −273|Jinde se obě stupnice nikdy nepotkají.',
      'O kolik povyroste Eiffelova věž v létě?|Až o 15 cm|Až o 1 mm|Až o 2 metry|Až o 5 metrů|Železo se teplem roztahuje.',
      'Kolik lidí stačí, aby dva měli spíš než ne narozeniny ve stejný den?|23|58|183|366|S 23 lidmi je šance těsně nad padesát procent.',
      'Kolikrát bys musel přeložit papír, aby dosáhl na Měsíc?|42krát|Asi tisíckrát|Asi 3 000krát|Přes milionkrát|S každým přeložením se tloušťka zdvojnásobí. V praxi to samozřejmě nejde.',
      'Kolik čtverců všech velikostí je na šachovnici?|204|64|65|128|Kromě 64 polí se počítají i čtverce 2 × 2, 3 × 3 a tak dál.',
      'Kolik strun má velká koncertní harfa?|47|24|36|88|K tomu má sedm pedálů, které mění ladění.',
      'Kolik je dohromady teček na sadě domina od 0 do 6?|168|84|112|252|Kamenů je 28 a každé číslo je v sadě osmkrát.',
      'Kolik let bylo chlapci, který vymyslel nanuk?|11|24|17|33|Frank Epperson nechal venku přes noc limonádu s míchátkem.',
      'Kolik let bylo chlapci, který vymyslel slovo googol?|9|14|19|27|Googol je jednička a sto nul. Vymyslel ho synovec matematika Kasnera.',
      'Kolika způsoby jde spojit šest stejných kostek Lega 2 × 4?|Přes 900 milionů|Asi 700|Asi 24 tisíc|Asi 2 miliony|Přesně 915 103 765. Lego dlouho uvádělo menší číslo.',
      'Kolik hráčů má jedno družstvo ve famfrpálu?|7|5|9|11|Tři střelci, dva odrážeči, brankář a chytač. Chytačem byl Harry Potter.',
      'Kolik kusů měl mandel?|15|10|24|100|Čtyři mandele byly jedna kopa, tedy šedesát.',
      'Kolik kusů má veletucet?|144|24|120|1 200|Je to dvanáct tuctů.',
      'Kolik měřil starý pražský loket?|Asi 59 cm|Asi 31 cm|Asi 1 metr|Asi 22 cm|Železný vzor je dodnes zazděný ve věži Novoměstské radnice.',
      'Kolik miminek leze po žižkovské věži?|10|5|8|14|Vytvořil je David Černý. Dnešní jsou novější kopie.',
      'Z kterého roku je nejstarší část pražského orloje?|1410|1257|1526|1689|Je to nejstarší orloj na světě, který ještě funguje.',
      'Od kterého roku jezdí pražské metro?|1974|1961|1968|1983|Začínalo linkou C mezi Sokolovskou, dnes Florencí, a Kačerovem.',
      'Kolik výrazů pro sníh napočítali vědci ve skotštině?|421|18|64|3 500|Napočítali je na univerzitě v Glasgow v roce 2015.',
      'Kolika jazyky se mluví na Papui Nové Guineji?|Přes 800|Asi 12|Asi 40|Asi 150|Je to nejvíc ze všech zemí na světě.',
      'Kolik písmen má nejdelší název kopce na Novém Zélandu?|85|28|41|142|Je maorský a vypráví příběh náčelníka, který hrál na flétnu.',
      'Kolik procent lidí žije na severní polokouli?|Skoro 90|Asi 52|Asi 65|Asi 40|Na severu je totiž i mnohem víc pevniny.',
      'Kolik časových pásem má oficiálně Čína?|Jedno|Dvě|Tři|Pět|Celá země jede podle Pekingu, na západě proto v zimě svítá až po desáté.'
    ]
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* Lžeš! — jádro. Deset kol, v odpovídání se střídají: jeden vidí otázku i pravdu a řekne pravdu, nebo lež; druhý věří, nebo ne, a vsadí 1–3.
   Fáze: invite → ready → [tell → guess → res]×10 → end → done. Bez časomíry, kolo počká. Čisté funkce (test: tlzes_unit.js).
   Bodování: kdo hádá a trefí, má 1/2/3 body; když mine, má body ten druhý, a to 1/3/6. Pravda i lež platí stejně, takže:
   – kdo odpovídá, je nejhůř čitelný, když střídá zhruba půl na půl (rovnováha hry, hodnota 0);
   – kdo nic netuší, má vsadit 1; na 2 se vyplatí jistota přes 2/3 a na 3 přes 3/4. */
(function (G) {
  'use strict';
  var Z = G.TukLZES = G.TukLZES || {}, R = G.TukRoom;
  var T = { RES: 45000, RESMIN: 2500 }, N = 10, LEN = 40, VER = 1, WIN = [0, 1, 2, 3], LOSE = [0, 1, 3, 6], CAT = { slovo: 'Slovo', vec: 'Zajímavost', cislo: 'Číslo' };
  var P = [], IX = {};
  Object.keys(Z.data).forEach(function (k) { Z.data[k].forEach(function (l) { var a = l.split('|'), o = { id: R.hash(a[0]).toString(36).slice(-6), k: k, q: a[0], a: a[1], l: [a[2], a[3], a[4]], e: a[5] }; P.push(o); IX[o.id] = o; }); });
  function teller(s, i) { return i % 2 ? R.other(s.first) : s.first; }
  /* 10 otázek po dvojicích ze stejné skupiny (oba mají stejně těžké), 2 na výměnu; nejdřív neviděné, pak nejdéle neviděné */
  function pick(seed, seen) {
    var r = R.rng(R.hash(seed + ':lzes')), av = {}, by = {}; (seen || []).forEach(function (x, i) { av[x] = i + 1; });
    Object.keys(CAT).forEach(function (k) { var a = P.filter(function (p) { return p.k === k; }).map(function (p) { return p.id; }); R.shuffle(a, r); by[k] = a.sort(function (x, y) { return (av[x] || 0) - (av[y] || 0); }); });
    var o = []; R.shuffle(['slovo', 'slovo', 'vec', 'vec', 'cislo'], r).forEach(function (k) { o.push(by[k].shift(), by[k].shift()); });
    return { o: o, alt: by.vec.splice(0, 2) };
  }
  function create(by, first, seen) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', seen: (seen || []).slice(-250), o: [], alt: [], sw: {}, log: [], hb: {}, p: { k: 'invite' } }; }
  /* l = { w: kdo odpovídal, c: co řekl, l: 1 lež, m: 1 vlastní lež, g: 1 věřil, b: sázka } */
  function hit(l) { return !!l.l !== !!l.g; }
  function gain(l) { return hit(l) ? { who: R.other(l.w), n: WIN[l.b] } : { who: l.w, n: LOSE[l.b] }; }
  function score(s, skip) { var o = { teri: 0, miki: 0 }; s.log.forEach(function (l, i) { if (i === skip) return; var g = gain(l); o[g.who] += g.n; }); return o; }
  function finish(s, t) { var a = score(s); s.p = { k: 'end', t: t, w: a.teri === a.miki ? 'draw' : (a.teri > a.miki ? 'teri' : 'miki'), why: s.log.length < N ? 'konec' : '' }; }
  function toTell(s, i, t) { s.p = { k: 'tell', i: i, t: t }; }
  function next(s, t) { if (s.p.i + 1 >= N) finish(s, t); else toTell(s, s.p.i + 1, t); }
  function eff(s, now) { if (s.p.k === 'res' && now >= s.p.t + T.RES) next(s, s.p.t + T.RES); return s; }

  /* ---------- lež ---------- */
  function cap(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function num(t) { var m = String(t).replace(/(\d)[ \u00a0.](?=\d{3})/g, '$1').match(/\d+(?:[.,]\d+)?/); return m ? m[0].replace(',', '.') : null; }
  /* úprava, aby lež nepoznal podle velkého písmene, tečky na konci nebo chybějící jednotky */
  function clean(t, id) {
    t = String(t === undefined || t === null ? '' : t).replace(/\s+/g, ' ').trim().replace(/[\s.,;:]+$/, ''); if (!t) return '';
    var a = IX[id] ? IX[id].a : '', m = a.match(/^(\D*)([\d ]*\d)(\D*)$/);
    if (m && /^\d[\d ]*$/.test(t) && +t.replace(/ /g, '') >= 5) t = m[1] + t + (/^ [a-zá-ž]{3,}/.test(m[3]) && +num(a) < 5 ? '' : m[3]);
    return cap(t);
  }
  function bad(t, id) {
    var p = IX[id], c = clean(t, id), n = R.norm(c), a = R.norm(p.a); if (!c) return 'Napiš nějakou lež'; if (c.length > LEN) return 'Moc dlouhé, vejde se ' + LEN + ' znaků'; if (!n) return 'Napiš to slovem nebo číslem';
    var na = num(p.a), nc = num(c);
    if (n === a && (na === null || nc === na) || na !== null && nc === na || a.length >= 4 && na === null && (a.length >= 7 && R.dist(n, a) <= 1 || (' ' + n + ' ').indexOf(' ' + a + ' ') >= 0)) return 'To je přece pravda, zkus něco jiného';
    return '';
  }

  function act(s, a, c) {
    if ((s.v || 1) > VER) return null; if (a.t !== 'hb') eff(s, c.now);
    var x = R.act(s, a, c, { onAccept: function () { var o = pick(a.seed, (s.seen || []).concat(a.seen || [])); s.o = o.o; s.alt = o.alt; delete s.seen; }, onStart: function (s, now) { toTell(s, s.p.i || 0, now); }, finish: finish });
    if (x !== undefined) return x;
    var p = s.p, me = c.me, now = c.now; if (p.i === undefined || a.i !== p.i) return null; var mine = teller(s, p.i) === me;
    function push(t) { return { turn: 'both', push: a.away ? t : '-' }; }   /* upozornění jen když druhý u hry není */
    switch (a.t) {
      case 'swap': if (p.k !== 'tell' || !mine || s.sw[me] || !s.alt.length) return null; s.o[p.i] = s.alt.shift(); s.sw[me] = 1; return R.OK;
      case 'tell': var id = s.o[p.i]; if (p.k !== 'tell' || !mine || a.o !== id || a.l && bad(a.c, id)) return null;
        s.p = { k: 'guess', i: p.i, c: a.l ? clean(a.c, id) : IX[id].a, l: a.l ? 1 : 0, t: now }; if (a.l && IX[id].l.map(cap).indexOf(s.p.c) < 0) s.p.m = 1; return push(c.names[me] + ' ti odpověděl' + (me === 'teri' ? 'a' : '') + '. Věříš tomu?');
      case 'guess': if (p.k !== 'guess' || mine || !(a.b === 1 || a.b === 2 || a.b === 3) || !(a.g === 0 || a.g === 1)) return null;
        s.log[p.i] = { w: teller(s, p.i), c: p.c, l: p.l, g: a.g, b: a.b }; if (p.m) s.log[p.i].m = 1; s.p = { k: 'res', i: p.i, t: now, ok: {} }; return push('Kolo ' + (p.i + 1) + ' je rozhodnuté. Pojď se podívat!');
      case 'next': if (p.k !== 'res' || now < p.t + T.RESMIN || p.ok[me]) return null; p.ok[me] = 1; if (p.ok[R.other(me)]) next(s, now); return R.OK;
    }
    return null;
  }

  /* ---------- kdo líp lže ---------- */
  function stats(s) {
    var o = {}; ['teri', 'miki'].forEach(function (r) { o[r] = { lies: 0, pass: 0, truth: 0, doubt: 0, got: 0, asked: 0, own: 0 }; });
    s.log.forEach(function (l) { var t = o[l.w], g = o[R.other(l.w)]; g.asked++; if (hit(l)) g.got++; if (l.l) { t.lies++; if (l.g) { t.pass++; t.own += l.m || 0; } } else { t.truth++; if (!l.g) t.doubt++; } }); return o;
  }
  /* víc prošlých lží; při shodě ten, komu jich míň prasklo; '' = nastejno, null = nikdo neprolhal nic */
  function liar(s) { var o = stats(s), a = o.teri, b = o.miki; if (!a.pass && !b.pass) return null; if (a.pass !== b.pass) return a.pass > b.pass ? 'teri' : 'miki'; if (a.lies !== b.lies) return a.lies < b.lies ? 'teri' : 'miki'; return ''; }
  function bestLie(s) { var b = null; s.log.forEach(function (l, i) { if (l.l && l.g && (!b || l.b > b.b || l.b === b.b && (l.m || 0) > (b.m || 0))) { b = R.clone(l); b.i = i; } }); return b; }
  Z.core = { VER: VER, T: T, N: N, LEN: LEN, WIN: WIN, LOSE: LOSE, CAT: CAT, P: P, IX: IX, teller: teller, pick: pick, create: create, hit: hit, gain: gain, score: score, finish: finish, eff: eff, act: act, clean: clean, bad: bad, stats: stats, liar: liar, bestLie: bestLie };
})(typeof window !== 'undefined' ? window : globalThis);

/* Lžeš! — sukno, otázka na kartičce a hlava, které lží roste nos. Druhý vidí naživo, kam se kloníš. */
(function (G) {
  'use strict';
  var Z = G.TukLZES = G.TukLZES || {}, R = G.TukRoom, C = Z.core, T = C.T;
  if (typeof document === 'undefined') return;
  Z.memo = R.memo('lzes', 230);
  var COL = { teri: ['#D4567A', '#A63A5A', '#F0A3B7'], miki: ['#4F86AF', '#34617F', '#A5CBE4'] }, INK = '#1E2212', OK = '#2F7D5B', NO = '#CF4327';
  var RT = { STAMP: 2600, PTS: 3200, ALL: 3700 }, SAY = ['Přísahám!', 'To ví každý', 'Koukej mi do očí'];

  /* ---------- hlava ---------- hledí doprava, nos je čára, která se natahuje; m = nálada: think, say, sus, lie, truth */
  function eyes(m) {
    if (m === 'truth') return '<path d="M42 54q8-10 16 0M70 54q8-10 16 0" fill="none" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>';
    var p = { think: [2, -5], say: [3, 0], sus: [-3, 1], lie: [5, 4] }[m], big = m === 'lie' || m === 'sus' ? 1.5 : 0;
    return [50, 78].map(function (x) { return '<ellipse cx="' + x + '" cy="50" rx="' + (9.5 + big) + '" ry="' + (11.5 + big) + '" fill="#FFFDF8"/><circle class="lz-pu" cx="' + (x + p[0]) + '" cy="' + (50 + p[1]) + '" r="' + (big ? 4 : 5) + '" fill="' + INK + '"/>'; }).join('');
  }
  var MOUTH = { think: 'M58 92h18', say: 'M52 88q14 13 28 1', sus: 'M54 92q5-6 9 0t9 0 9 0', lie: 'M52 92q5-7 9 0t9 0 9 0 9 0', truth: 'M48 85q17 20 34 0' };
  var BROW = { think: 'M41 32q9-6 17-2M71 28q9-5 17 1', say: 'M41 34q9-5 17-1M71 33q9-4 17 1', sus: 'M41 33q8-8 17-7M70 26q9-1 17 7', lie: 'M40 32q8-10 18-9M70 23q10-1 18 9', truth: 'M41 37q9-7 17-3M71 34q9-4 17 3' };
  function head(who, m, nose, w) {
    var c = COL[who], x = 100 + (nose || 8); return '<svg class="lz-hd" viewBox="0 0 ' + (w || 360) + ' 120" preserveAspectRatio="xMinYMid meet" aria-hidden="true"><ellipse cx="62" cy="113" rx="42" ry="5" fill="#000" fill-opacity=".2"/><circle cx="17" cy="64" r="11" fill="' + c[1] + '"/><circle cx="62" cy="62" r="46" fill="' + c[0] + '"/><path d="M106 74A46 46 0 0 1 22 85a52 52 0 0 0 84-11Z" fill="' + c[1] + '" fill-opacity=".55"/>' +
      '<g class="lz-m">' + face(m) + '</g>' + '<path class="lz-n0" d="M97 74H' + x + '" stroke="' + c[1] + '" stroke-width="18" stroke-linecap="round"/><path class="lz-n1" d="M97 70H' + x + '" stroke="' + c[2] + '" stroke-width="18" stroke-linecap="round"/></svg>';
  }
  function face(m) { return eyes(m) + '<path d="' + MOUTH[m] + '" fill="' + (m === 'truth' ? '#FFFDF8' : 'none') + '" stroke="' + INK + '" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"/><path d="' + BROW[m] + '" fill="none" stroke="' + INK + '" stroke-width="4" stroke-linecap="round"/>' + (m === 'lie' || m === 'sus' ? '<path d="M27 34c5 7 7 10 7 14a7 7 0 0 1-14 0c0-4 2-7 7-14z" fill="#CDEBFA"/>' : ''); }
  function setNose(svg, n) { svg.querySelector('.lz-n0').setAttribute('d', 'M97 74H' + (100 + n).toFixed(1)); svg.querySelector('.lz-n1').setAttribute('d', 'M97 70H' + (100 + n).toFixed(1)); }
  /* délka nosu v čase odhalení; do STAMP je stejná pro pravdu i lež, takže nic neprozradí */
  function noseAt(u, lie, max) {
    if (u < 500) return 8; var s = u - 500, L = RT.STAMP - 500;
    if (u < RT.STAMP) return 8 + (Math.sin(s / L * Math.PI * 5 - Math.PI / 2) + 1) * (6 + 26 * s / L) + Math.sin(u / 23) * 1.5;
    var v = (u - RT.STAMP) / 1000, a = 8 + (Math.sin(Math.PI * 4.5) + 1) * 32, z = lie ? max : 6; return z + (a - z) * Math.exp(-7 * v) * Math.cos(lie ? 13 * v : 0);
  }
  function mark() { return '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="56" fill="' + '#5C6640' + '"/>' + head('teri', 'lie', 90, 210).replace('<svg class="lz-hd" viewBox="0 0 210 120" preserveAspectRatio="xMinYMid meet" aria-hidden="true">', '<g transform="translate(9 31) scale(.5)">').replace('</svg>', '</g>') + '</svg>'; }
  Z.head = head;

  var CSS = [
    '.lzes{--ar:#3F4729;--ar2:#566038;--sh:#23280F;--dim:#DDE1C6;--ok:' + OK + ';--no:' + NO + '}',
    '.lz-pp{display:flex;gap:3px;align-items:center}.lz-pp i{width:clamp(5px,1.5vw,9px);height:16px;border-radius:3px;background:#E4D8CF}.lz-pp i.teri{background:#BE4668}.lz-pp i.miki{background:#3F6C8F}.lz-pp i.cur{background:var(--ink)}',
    '.lz-g{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:clamp(8px,1.8cqh,18px)}.lz-g>*{width:100%;max-width:620px}.lz-l{flex:1 1 0;min-height:0;display:flex;flex-direction:column;justify-content:center;gap:clamp(8px,1.8cqh,20px)}.lz-r{flex:none;display:flex;flex-direction:column;gap:clamp(7px,1.4cqh,14px)}',
    '.lz-q{flex:none;position:relative;padding:clamp(11px,2.2cqh,24px) clamp(14px,4cqmin,28px) clamp(13px,2.4cqh,26px);border-radius:16px;background:#FBF5EA;color:#2B1E22;box-shadow:0 4px 0 var(--sh)}.lz-q h3{margin:0;font:600 clamp(21px,6cqmin,36px)/1.17 var(--serif);text-wrap:balance;font-variant-numeric:lining-nums}.lz-q small{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:18px;margin-bottom:5px;font-size:clamp(13px,2.6cqmin,16px);line-height:18px;color:#75685A}',
    '.lz-sw{all:unset;box-sizing:border-box;cursor:pointer;position:relative;font-weight:600;color:#6A4A12;padding:4px 10px;margin:-5px -6px -5px 0;border-radius:11px;background:#F0E2C2}.lz-sw::after{content:"";position:absolute;inset:-10px -8px}.lz-sw:active{background:#E4D2A8}',
    '.lz-bb{flex:none;position:relative;align-self:flex-start;max-width:100%;margin-left:clamp(0px,2cqw,20px);padding:clamp(9px,1.7cqh,16px) clamp(16px,4.4cqmin,26px) clamp(11px,1.9cqh,18px);border-radius:20px;color:#fff;font:600 clamp(24px,7.4cqmin,42px)/1.14 var(--serif);font-variant-numeric:lining-nums;box-shadow:0 4px 0 var(--sh);text-wrap:balance;overflow-wrap:anywhere}.lz-bb.teri{background:#BE4668}.lz-bb.miki{background:#3F6C8F}.lz-bb::after{content:"";position:absolute;left:clamp(34px,10cqmin,64px);bottom:-13px;border:solid transparent;border-width:14px 9px 0 9px;border-top-color:#BE4668;transform:skewX(-14deg)}.lz-bb.miki::after{border-top-color:#3F6C8F}',
    '.lz-fc{flex:0 1 clamp(84px,min(24cqh,37cqw),210px);min-height:70px;position:relative;display:flex}.lz-fc .lz-hd{height:100%;width:100%;overflow:visible}.lz-fc>div:first-child{width:100%;height:100%}.lz-hd{display:block}.lz-hd path[class]{fill:none}',
    '.lz-sd{position:absolute;left:41%;right:0;top:0;bottom:0;display:flex;flex-direction:column;align-items:flex-start;justify-content:center;gap:4px;font-size:clamp(16px,4.2cqmin,23px);line-height:1.3;text-wrap:balance}.lz-sd b{font:600 clamp(21px,6cqmin,34px)/1.12 var(--serif)}.lz-sd span{color:var(--dim)}',
    '.lz-says{display:inline-block;padding:7px 14px 8px;border-radius:15px;background:var(--cream);color:#2B1E22;font:600 clamp(18px,5cqmin,26px)/1.15 var(--serif);box-shadow:0 3px 0 var(--sh)}',
    '.lz-st{position:absolute;right:3%;z-index:2;top:50%;padding:.1em .42em .16em;border-radius:.28em;color:#fff;font:700 clamp(42px,14.500cqmin,88px)/1 var(--serif);transform:translateY(-50%) rotate(-7deg);box-shadow:0 5px 0 var(--sh),inset 0 0 0 4px rgba(255,255,255,.85);visibility:hidden}.lz-st.on{visibility:visible}.lz-st.t{background:var(--ok);font-size:clamp(34px,11.500cqmin,72px)}.lz-st.l{background:var(--no);right:15%}',
    /* volby toho, kdo odpovídá */
    '.lz-o{all:unset;box-sizing:border-box;position:relative;width:100%;border-radius:18px;background:var(--ar2);box-shadow:0 4px 0 var(--sh);padding:9px 14px 11px 50px}.lz-o::before{content:"";position:absolute;left:14px;top:12px;width:22px;height:22px;border-radius:50%;box-shadow:inset 0 0 0 2.500px var(--dim)}.lz-o.on{outline:3px solid var(--gold)}.lz-o.on::before{background:var(--cream);box-shadow:inset 0 0 0 6px var(--gold)}.lz-o small{display:block;font-size:14px;line-height:1.3;font-weight:600;color:var(--dim)}button.lz-o{cursor:pointer;touch-action:manipulation}button.lz-o b{display:block;font:600 clamp(21px,5.800cqmin,30px)/1.18 var(--serif);font-variant-numeric:lining-nums}',
    'div.lz-o{padding:9px 10px 10px}div.lz-o>small{padding-left:40px;min-height:24px;display:flex;align-items:center}.lz-in{all:unset;box-sizing:border-box;display:block;width:100%;height:50px;margin-top:5px;padding:0 14px;border-radius:13px;background:var(--cream);color:#2B1E22;font:600 19px/50px var(--sans);-webkit-user-select:text;user-select:text;cursor:text}.lz-in::placeholder{color:#75665A;font-weight:500;font-size:16px}.lz-in:focus{box-shadow:0 0 0 3px var(--gold)}',
    '.lz-hi{min-height:18px;margin:5px 4px 0;font-size:14px;line-height:18px;color:var(--dim)}.lz-hi.er{color:#FFD0A6;font-weight:600}.lz-tip{display:flex;flex-wrap:wrap;gap:7px;margin-top:6px}.lz-tip button{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 auto;min-height:44px;padding:5px 12px;border-radius:13px;background:var(--ar);box-shadow:0 2px 0 var(--sh);color:var(--cream);font-size:clamp(15px,3.200cqmin,18px);font-weight:600;line-height:1.2;display:flex;align-items:center;justify-content:center;text-align:center;touch-action:manipulation}.lz-tip button:active{transform:translateY(2px)}.lz-tip button.on{background:var(--cream);color:#2B1E22}',
    '.lz-b{all:unset;box-sizing:border-box;cursor:pointer;width:100%;min-height:clamp(52px,8cqh,66px);padding:4px 18px;border-radius:18px;background:var(--me);box-shadow:0 4px 0 var(--med),0 6px 0 var(--sh);color:#fff;font-weight:600;font-size:clamp(18px,4.200cqmin,22px);display:flex;align-items:center;justify-content:center;text-align:center;touch-action:manipulation}.lz-b:active{transform:translateY(3px)}.lz-b[disabled]{background:var(--ar2);box-shadow:0 4px 0 var(--sh);color:var(--dim);pointer-events:none}.lz-b:focus-visible,.lz-v:focus-visible,.lz-c:focus-visible,button.lz-o:focus-visible,.lz-tip button:focus-visible,.lz-sw:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    /* věřím × lžeš, žetony */
    '.lz-vs{display:flex;gap:10px}.lz-v{all:unset;box-sizing:border-box;flex:1 1 0;min-height:clamp(58px,10cqh,84px);border-radius:19px;color:#fff;font:600 clamp(26px,7.400cqmin,38px)/1 var(--serif);display:flex;align-items:center;justify-content:center;touch-action:manipulation;transition:opacity .15s}button.lz-v,.lz-c{cursor:pointer}.lz-v.g1{background:var(--ok);box-shadow:0 5px 0 #1B5A3F}.lz-v.g0{background:var(--no);box-shadow:0 5px 0 #8E2914}.lz-vs.has .lz-v:not(.on){opacity:.52}.lz-v.on{outline:4px solid var(--gold);outline-offset:0}button.lz-v:active{transform:translateY(3px)}.lz-vs.pas .lz-v{min-height:54px;font-size:clamp(22px,6cqmin,30px)}.lz-vs.pas:not(.has) .lz-v{opacity:.55}',
    '.lz-cs{display:grid;grid-template-columns:auto 1fr 1fr 1fr;gap:0 8px;align-items:stretch}.lz-cl{display:grid;grid-template-rows:1fr 24px 24px;padding:6px 2px 7px;font-size:14px;line-height:24px;color:var(--dim)}.lz-cl b{align-self:center;color:var(--cream);font-size:16px}.lz-c{all:unset;box-sizing:border-box;cursor:pointer;display:grid;grid-template-rows:1fr 24px 24px;justify-items:center;padding:6px 4px 7px;border-radius:18px;background:var(--ar2);box-shadow:0 4px 0 var(--sh);touch-action:manipulation}.lz-c:active{transform:translateY(2px)}.lz-c.on{outline:4px solid var(--gold)}.lz-c u{text-decoration:none;font-size:16px;font-weight:600;line-height:20px;height:20px;align-self:center;padding:0 10px;border-radius:10px;color:#fff;font-variant-numeric:lining-nums}.lz-c u.teri{background:#BE4668}.lz-c u.miki{background:#3F6C8F}',
    '.lz-ch{display:block;width:clamp(44px,7.600cqh,64px);height:clamp(44px,7.600cqh,64px);margin-bottom:3px}.lz-ch text{font:700 19px Fraunces,Georgia,serif;font-variant-numeric:lining-nums}.lz-pk{display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;font-size:clamp(15px,3.600cqmin,20px);color:var(--dim)}.lz-pk .lz-ch{margin:0;width:44px;height:44px}',
    '.lz-sy{display:flex;gap:8px}.lz-sy button{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 auto;min-height:52px;padding:4px 8px;border-radius:15px;background:var(--cream);color:#2B1E22;box-shadow:0 4px 0 var(--sh);font-size:clamp(14px,3.400cqmin,19px);font-weight:600;line-height:1.2;text-align:center;display:flex;align-items:center;justify-content:center;touch-action:manipulation}.lz-sy button:active{transform:translateY(3px)}.lz-sy button[disabled]{opacity:.45;pointer-events:none}.lz-cap{font-size:clamp(14px,3.200cqmin,18px);line-height:1.35;color:var(--dim);text-align:center;text-wrap:balance}',
    /* odhalení */
    '.lz-out{display:flex;flex-direction:column;gap:clamp(7px,1.500cqh,14px);min-height:clamp(196px,34cqh,270px);justify-content:flex-end}.lz-out>*{visibility:hidden}.lz-out>.on{visibility:visible}.lz-pt{display:flex;align-items:center;gap:12px;font:600 clamp(20px,5.600cqmin,29px)/1.15 var(--serif)}.lz-pt b{flex:none;padding:7px 14px 8px;border-radius:16px;color:#fff;font-size:1.100em;font-variant-numeric:lining-nums}.lz-pt b.teri{background:#BE4668}.lz-pt b.miki{background:#3F6C8F}.lz-ex{padding:11px 15px 12px;border-radius:16px;background:var(--ar2);font-size:clamp(15px,3.500cqmin,20px);line-height:1.4}.lz-ex b{display:block;font:600 clamp(19px,5cqmin,27px)/1.2 var(--serif);margin-bottom:3px;font-variant-numeric:lining-nums}',
    '.lz-bet{display:flex;align-items:center;gap:8px;font-size:clamp(15px,3.600cqmin,20px);color:var(--dim)}.lz-bet em{font-style:normal;font-weight:600;color:#fff;padding:4px 11px 5px;border-radius:11px}.lz-bet em.g1{background:var(--ok)}.lz-bet em.g0{background:var(--no)}.lz-bet .lz-ch{width:34px;height:34px;margin:0}',
    /* konec */
    '.lz-fi{display:flex;flex-direction:column;gap:9px;width:100%;max-width:520px}.lz-fi>div{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.150fr);align-items:center;gap:12px;padding:6px 12px 5px 10px;border-radius:18px;background:var(--ar2);text-align:left}.lz-fi .lz-hd{width:100%;height:auto}.lz-fi b{display:block;font:600 clamp(19px,5cqmin,26px)/1.15 var(--serif);font-variant-numeric:lining-nums}.lz-fi span{display:block;text-wrap:balance;font-size:clamp(14px,3cqmin,17px);line-height:1.35;color:var(--dim)}.lz-ti{font:600 clamp(21px,5.800cqmin,31px)/1.15 var(--serif)}',
    /* klávesnice: zůstane otázka, pravda, pole a tlačítko */
    '.lz-g.kb{gap:6px}.lz-g.kb .lz-tip,.lz-g.kb .lz-q small,.lz-g.kb div.lz-o>small,.lz-g.kb div.lz-o::before,.lz-g.kb .lz-fc{display:none}.lz-g.kb .lz-q{padding:7px 13px 9px}.lz-g.kb .lz-q h3{font-size:18px}.lz-g.kb .lz-r{gap:6px}.lz-g.kb div.lz-o{padding:6px}.lz-g.kb .lz-in{margin:0;height:46px;line-height:46px}.lz-g.kb .lz-hi{margin-top:2px}.lz-g.kb button.lz-o{padding:9px 12px 10px 46px;min-height:44px}.lz-g.kb button.lz-o small{display:none}.lz-g.kb button.lz-o b{font-size:18px}.lz-g.kb .lz-b{min-height:46px}.lz-g.kb .lz-l{justify-content:flex-end}',
    '.lz-g.te .lz-fc{display:none}@container (min-height:600px){.lz-g.te:not(.kb) .lz-fc{display:flex}}@container (min-width:640px) and (min-height:760px){.lz-o small,.lz-hi{font-size:17px;line-height:24px}.lz-o::before{top:13px}.lz-in{height:58px;line-height:58px;font-size:23px}.lz-in::placeholder{font-size:20px}.lz-tip button{min-height:54px;font-size:20px}.lz-cl,.lz-c{grid-template-rows:1fr 32px 32px;line-height:32px}.lz-cl{font-size:18px}.lz-cl b{font-size:21px}.lz-c u{font-size:20px;line-height:27px;height:27px;padding:0 14px;border-radius:13px}.lz-g{padding:14px 0 6px}}','@container (min-width:760px) and (max-height:640px){.lz-g.te:not(.kb) .lz-fc{display:flex}.lz-fc{flex-basis:min(26cqh,14.500cqw)}.lz-fi{flex-direction:row;max-width:none}.lz-fi>div{flex:1 1 0}.lzes .tr-fin{font-size:58px}.lzes .tr-card{gap:11px}.lzes .tr-row{max-width:520px}.lz-q h3{font-size:30px}.lz-bb{font-size:36px}.lz-g{flex-direction:row;align-items:stretch;gap:26px;padding:6px 12px}.lz-g>*{max-width:none;flex:1 1 0;width:auto;min-width:0}.lz-r{justify-content:center}.lz-out{justify-content:center}.lz-tip button{flex:1 1 100%}.lz-g.kb .lz-l{justify-content:flex-start}.lz-g.kb .lz-r{justify-content:flex-end}.lz-g.kb .lz-q h3{font-size:26px}}',
    '@media (max-width:500px){.lzes .tr-off{max-width:calc(100% - 246px);padding:3px 7px;font-size:12px;line-height:15px}}',
    '@container (max-height:540px) and (max-width:700px){.lz-q h3{font-size:20px}.lz-fc{min-height:56px}}'
  ].join('\n');
  function chip(n, c) { var s = '', i, u; for (i = 0; i < 8; i++) { u = i * 45; s += '<rect x="25.500" y="2.500" width="9" height="9" rx="1.500" fill="#FBF5EA" transform="rotate(' + u + ' 30 30)"/>'; } return '<svg class="lz-ch" viewBox="0 0 60 63" aria-hidden="true"><circle cx="30" cy="33" r="28" fill="#1E2212"/><circle cx="30" cy="30" r="28" fill="' + (c || '#C98A1B') + '"/>' + s + '<circle cx="30" cy="30" r="17" fill="#FBF5EA"/><text x="30" y="36.500" text-anchor="middle" fill="#2B1E22">' + n + '</text></svg>'; }
  /* jednopísmenné předložky nezůstanou na konci řádku */
  function nb(t) { return String(t).replace(/(^|[\s„])([kosuvzai])\s/gi, '$1$2\u00a0').replace(/(\d) (?=\d|cm|kg|km|×)/g, '$1\u00a0'); }

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, KD = 'tuk:lzes:d:' + view.id, pips, D = null, sel = null, live = { g: null, b: 0 }, resI = -1, resT = 0, raf = 0, seen = {}, saw = false, shown = -1;
    function E() { return X.E(); }
    function perf() { return performance.now(); }
    function act(a) { a.away = X.here() ? 0 : 1; return X.userAct(a); }
    function btn(cls, kids, fn, at) { var a = { type: 'button', class: cls }; Object.keys(at || {}).forEach(function (k) { a[k] = at[k]; }); var b = el('button', a, kids); b.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); fn(b); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(b); } }); return b; }
    function svg(h, cls) { return X.svg(h, cls || ''); }
    function failed() { X.toast('Neodeslalo se. Zkus to ještě jednou.'); }
    /* rozepsaná lež i rozmyšlená sázka přežijí znovuotevření */
    function draft(i, k) { var d = R.lj(KD); return d && d.i === i && d.k === k ? d : null; }
    function save() { if (sel) R.ls(KD, JSON.stringify(sel)); }

    function qCard(E, i, swap) {
      var p = C.IX[E.o[i]] || { q: 'Otázka', a: '', l: [], e: '', k: 'vec' };
      return el('div', { class: 'lz-q', 'data-q': E.o[i] }, [el('small', null, [el('span', null, 'Kolo ' + (i + 1) + ' z ' + C.N + ' · ' + C.CAT[p.k].toLowerCase()), swap || null]), el('h3', null, nb(p.q))]);
    }
    function bubble(who, c) { return el('div', { class: 'lz-bb ' + who, 'data-claim': '' }, '„' + nb(c) + '“'); }
    function faceRow(who, mood, side) { var h = svg(head(who, mood, 8, 130)); D.hd = h.firstChild; return D.fc = el('div', 'lz-fc', [h, D.sd = el('div', 'lz-sd', side || [])]); }
    function mount(l, r, cls) { D.g = el('div', 'lz-g ' + (cls || ''), [el('div', 'lz-l', l), el('div', 'lz-r', r)]); X.play.textContent = ''; X.play.appendChild(D.g); }

    /* ---------- odpovídáš ---------- */
    function hint(t, er) { if (!D.hint) return; D.hint.textContent = t; D.hint.className = 'lz-hi' + (er ? ' er' : ''); }
    function lieHint() { var id = D.id, t = sel.c || '', c = C.clean(t, id); if (sel.s === 'l' && c && R.norm(c) !== R.norm(t)) hint('Zazní: „' + c + '“'); else hint('Ať je ve stejném stylu jako pravda.'); }
    function pickT(s, c) {
      sel.s = s; if (c !== undefined) { sel.c = c; if (D.inp.value !== c) D.inp.value = c; } save();
      D.ot.classList.toggle('on', s === 't'); D.ol.classList.toggle('on', s === 'l'); D.ot.setAttribute('aria-pressed', String(s === 't')); Array.prototype.forEach.call(D.tips.children, function (b) { b.classList.toggle('on', s === 'l' && b.textContent === sel.c); });
      var ok = s === 't' || s === 'l' && !!C.clean(sel.c, D.id); if (ok) D.go.removeAttribute('disabled'); else D.go.setAttribute('disabled', ''); D.go.textContent = ok ? 'Odpovědět ' + (ot === 'miki' ? 'Mikimu' : 'Teri') : 'Vyber pravdu, nebo lež'; lieHint();
    }
    function sendTell() {
      if (!D || D.busy || !sel.s) return; var l = sel.s === 'l'; if (l) { var b = C.bad(sel.c, D.id); if (b) { hint(b, true); X.haptic(25); R.anim(D.inp, [{ transform: 'none' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 }); return; } }
      var d = D; d.busy = true; X.haptic(20); act({ t: 'tell', i: d.i, o: d.id, l: l ? 1 : 0, c: l ? sel.c : '' }).then(function (r) { d.busy = false; if (r) { d.inp.blur(); fit(); } else if (D === d) failed(); });
    }
    function buildTell(E) {
      var i = E.p.i, id = E.o[i], p = C.IX[id]; D.id = id; sel = draft(i, 't'); if (!sel || sel.o !== id) sel = { i: i, k: 't', o: id, s: null, c: '' };
      var sw = E.sw[me] ? null : btn('lz-sw', 'Jiná otázka', function () { if (D.busy) return; X.haptic(12); act({ t: 'swap', i: i }).then(function (r) { if (!r) failed(); }); }, { 'data-act': 'swap' });
      D.ot = btn('lz-o', [el('small', null, 'Říct pravdu'), el('b', null, nb(p.a))], function () { X.haptic(8); D.inp.blur(); pickT('t'); }, { 'data-act': 'truth' });
      D.inp = el('input', { class: 'lz-in', type: 'text', maxlength: String(C.LEN), placeholder: 'Vymysli vlastní', 'aria-label': 'Tvoje lež', enterkeyhint: 'send', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false' });
      D.inp.addEventListener('input', function () { var v = D.inp.value; pickT(v.trim() ? 'l' : null, v); }); D.inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); if (sel.s === 'l') sendTell(); } });
      D.inp.addEventListener('focus', function () { if (sel.c.trim()) pickT('l'); fit(); setTimeout(fit, 120); setTimeout(fit, 420); }); D.inp.addEventListener('blur', function () { setTimeout(fit, 60); });
      D.tips = el('div', 'lz-tip', R.shuffle(p.l.slice(), R.rng(R.hash(id + view.id))).map(function (t) { return btn('', t, function () { X.haptic(8); pickT('l', t); }, { 'data-tip': '' }); }));
      D.ol = el('div', 'lz-o', [el('small', null, 'Zalhat'), D.inp, D.hint = el('div', { class: 'lz-hi', role: 'status' }), D.tips]); D.go = btn('lz-b', '', sendTell, { 'data-act': 'tell' });
      mount([qCard(E, i, sw), faceRow(me, 'think', [el('b', null, 'Pravda, nebo lež?'), el('span', null, X.names[ot] + ' uvidí jen tvoji odpověď.')])], [D.ot, D.ol, D.go], 'te'); if (sel.c) D.inp.value = sel.c; pickT(sel.s);
      /* kliknutí kamkoli do rámečku lži otevře psaní */
      D.ol.addEventListener('pointerdown', function (e) { if (e.target === D.ol || e.target.tagName === 'SMALL') { e.preventDefault(); D.inp.focus(); } });
    }
    function buildWaitTell(E) { mount([qCard(E, E.p.i), faceRow(ot, 'think', [el('b', null, X.names[ot] + ' přemýšlí'), el('span', null, 'Zatím si tipni sám' + (me === 'teri' ? 'a' : '') + ', co je správně.')])], []); }

    /* ---------- hádáš ---------- */
    function lean() { X.send('lv', { i: D.i, g: sel.g, b: sel.b }); }
    function pickG(q) {
      Object.keys(q).forEach(function (k) { sel[k] = q[k]; }); save(); D.v[1].classList.toggle('on', sel.g === 1); D.v[0].classList.toggle('on', sel.g === 0); D.vs.classList.toggle('has', sel.g !== null); [1, 2, 3].forEach(function (b) { D.c[b].classList.toggle('on', sel.b === b); D.c[b].setAttribute('aria-pressed', String(sel.b === b)); }); [0, 1].forEach(function (g) { D.v[g].setAttribute('aria-pressed', String(sel.g === g)); });
      var ok = sel.g !== null && sel.b; if (ok) D.go.removeAttribute('disabled'); else D.go.setAttribute('disabled', ''); D.go.textContent = ok ? 'Vsadit ' + sel.b + ' na ' + (sel.g ? 'Věřím' : 'Lžeš!') : (sel.g === null ? 'Věříš, nebo ne?' : 'Kolik si vsadíš?');
    }
    function buildGuess(E) {
      var i = E.p.i; sel = draft(i, 'g') || { i: i, k: 'g', g: null, b: 0 }; D.v = []; D.c = [];
      function v(g, t) { return D.v[g] = btn('lz-v g' + g, t, function () { X.haptic(10); pickG({ g: g }); lean(); }, { 'data-act': g ? 'verim' : 'lzes' }); }
      D.vs = el('div', 'lz-vs', [v(1, 'Věřím'), v(0, 'Lžeš!')]);
      var cs = el('div', 'lz-cs', [el('div', 'lz-cl', [el('b', null, 'Sázka'), el('span', null, 'Trefíš'), el('span', null, 'Mineš')])].concat([1, 2, 3].map(function (b) { return D.c[b] = btn('lz-c', [svg(chip(b)), el('u', me, '+' + C.WIN[b]), el('u', ot, '+' + C.LOSE[b])], function () { X.haptic(10); pickG({ b: b }); lean(); }, { 'data-bet': String(b), 'aria-label': 'Sázka ' + b + ': když trefíš, ' + C.WIN[b] + ' pro tebe, když mineš, ' + C.LOSE[b] + ' pro ' + (ot === 'teri' ? 'Teri' : 'Mikiho') }); })));
      D.go = btn('lz-b', '', function () { if (D.busy || sel.g === null || !sel.b) return; var d = D; d.busy = true; X.haptic(30); act({ t: 'guess', i: i, g: sel.g, b: sel.b }).then(function (r) { d.busy = false; if (!r && D === d) failed(); }); }, { 'data-act': 'guess' });
      mount([qCard(E, i), bubble(ot, E.p.c), faceRow(ot, 'say', [el('span', null, X.names[ot] + ' tvrdí tohle.'), el('b', null, 'Věříš?')])], [D.vs, cs, D.go]); pickG({}); if (sel.g !== null || sel.b) lean(); X.haptic(25);
      R.anim(D.g.querySelector('.lz-bb'), [{ transform: 'scale(.6)', opacity: 0, transformOrigin: '50px 100%' }, { transform: 'scale(1.05)', opacity: 1, transformOrigin: '50px 100%', offset: 0.7 }, { transform: 'none', transformOrigin: '50px 100%' }], { duration: 300, easing: 'ease-out' });
    }
    function showLean() {
      if (!D || !D.pk) return; var g = live.g, b = live.b; D.vs.classList.toggle('has', g !== null); D.v[1].classList.toggle('on', g === 1); D.v[0].classList.toggle('on', g === 0);
      var k = g + '|' + b; if (D.pk._k === k) return; D.pk._k = k; D.pk.textContent = ''; if (b) D.pk.appendChild(svg(chip(b))); D.pk.appendChild(el('span', null, g === null && !b ? X.names[ot] + ' ještě váhá' : (b ? (b === 1 ? 'Jen opatrně' : (b === 2 ? 'Docela si věří' : 'Je si jist' + (ot === 'teri' ? 'á' : 'ý'))) : 'A kolik vsadí?')));
    }
    function buildWaitGuess(E) {
      var i = E.p.i; live = { g: null, b: 0 }; D.v = [el('div', 'lz-v g0', 'Lžeš!'), el('div', 'lz-v g1', 'Věřím')]; D.vs = el('div', 'lz-vs pas', [D.v[1], D.v[0]]); D.pk = el('div', { class: 'lz-pk', role: 'status' });
      var sy = el('div', 'lz-sy', SAY.map(function (t, n) { return btn('', t, function () { if (!X.once('say', 1500)) return; X.haptic(12); X.send('ls', { i: i, n: n }); wiggle(); Array.prototype.forEach.call(sy.children, function (b) { b.setAttribute('disabled', ''); }); setTimeout(function () { Array.prototype.forEach.call(sy.children, function (b) { b.removeAttribute('disabled'); }); }, 1500); }, { 'data-say2': String(n) }); }));
      mount([qCard(E, i), bubble(me, E.p.c), faceRow(me, 'say', [el('b', null, 'Tvař se nevinně'), el('span', null, 'Tohle teď vidí ' + X.names[ot] + '.')])], [D.vs, D.pk, el('div', 'lz-cap', 'Přesvědč ' + (ot === 'teri' ? 'ji' : 'ho') + ':'), sy]); showLean(); X.send('lq', { i: i });
    }
    function wiggle() { if (D && D.hd) R.anim(D.hd.parentNode, [{ transform: 'none' }, { transform: 'translateY(-7px) rotate(-2deg)' }, { transform: 'translateY(0) rotate(1.500deg)' }, { transform: 'none' }], { duration: 320, easing: 'ease-out' }); }
    function msg(m) {
      var e = E(); if (!e || !D || m.i !== e.p.i || e.p.k !== 'guess') return; var mine = C.teller(e, m.i) === me;
      if (m.e === 'lv' && mine) { live = { g: m.g === 1 || m.g === 0 ? m.g : null, b: m.b === 1 || m.b === 2 || m.b === 3 ? m.b : 0 }; showLean(); X.haptic(6); }
      else if (m.e === 'lq' && !mine && sel && sel.k === 'g') lean();
      else if (m.e === 'ls' && !mine && SAY[m.n]) { var d = D; d.sd.textContent = ''; var s = el('div', { class: 'lz-says', 'data-heard': '' }, SAY[m.n]); d.sd.appendChild(s); R.anim(s, [{ transform: 'scale(.5)' }, { transform: 'scale(1.08)' }, { transform: 'none' }], { duration: 260 }); wiggle(); X.haptic(15); }
    }

    /* ---------- odhalení ---------- */
    function said(l) { var g = R.other(l.w), f = g === 'teri' ? 'a' : ''; return X.names[g] + (l.l ? (l.g ? ' skočil' + f + ' na lež' : ' prokoukl' + f + ' lež') : (l.g ? ' poznal' + f + ' pravdu' : ' nevěřil' + f + ' pravdě')); }
    function buildRes(E) {
      var i = E.p.i, l = E.log[i], p = C.IX[E.o[i]] || { a: '', e: '' }, g = R.other(l.w), x = C.gain(l);
      D.mood = 'say'; D.st = el('div', { class: 'lz-st ' + (l.l ? 'l' : 't'), 'data-verdict': l.l ? 'lez' : 'pravda' }, l.l ? 'Lež' : 'Pravda'); D.l = l;
      var bet = el('div', 'lz-bet', [el('span', null, X.names[g] + ':'), el('em', 'g' + l.g, l.g ? 'Věřím' : 'Lžeš!'), svg(chip(l.b))]);
      D.pt = el('div', { class: 'lz-pt', 'data-gain': x.who + x.n }, [el('b', x.who, '+' + x.n + ' ' + X.names[x.who]), el('span', null, said(l))]); D.ex = el('div', 'lz-ex', [l.l ? el('b', null, 'Správně: ' + nb(p.a)) : null, el('span', null, nb(p.e))]);
      D.nx = btn('lz-b', '', function () { if (D.busy || D.nx.hasAttribute('disabled')) return; var d = D; d.busy = true; X.haptic(12); act({ t: 'next', i: i }).then(function () { d.busy = false; }); }, { 'data-act': 'next' });
      mount([qCard(E, i), bubble(l.w, l.c), faceRow(l.w, 'say'), bet], [el('div', 'lz-out', [D.pt, D.ex, D.nx])], 're'); D.fc.appendChild(D.st); D.sd.remove(); D.lb = D.g.firstChild;
      if (!R.reduced() && perf() - resT < RT.STAMP && D.g.lastChild.offsetTop > D.lb.offsetTop + 40) { D.lb.style.transform = 'translateY(' + Math.round(D.g.lastChild.offsetHeight * 0.42) + 'px)'; } step(E);
    }
    function step(E) {
      if (!D || D.k !== 'res') return; var u = R.reduced() ? 1e6 : perf() - resT, l = D.l, m = u < 500 ? 'say' : (u < RT.STAMP ? 'sus' : (l.l ? 'lie' : 'truth')); setNose(D.hd, noseAt(u, l.l, D.max || (D.max = Math.min(420, D.fc.clientWidth * 120 / (D.fc.clientHeight || 120) - 118))));
      if (D.mood !== m) { D.mood = m; D.hd.querySelector('.lz-m').innerHTML = face(m); }
      if (u >= RT.STAMP && !D.did) { D.did = 1; D.st.classList.add('on'); if (u < RT.STAMP + 900) { R.anim(D.st, [{ transform: 'translateY(-50%) rotate(8deg) scale(2.600)', opacity: 0 }, { transform: 'translateY(-50%) rotate(-7deg) scale(.92)', opacity: 1, offset: 0.7 }, { transform: 'translateY(-50%) rotate(-7deg)' }], { duration: 280, easing: 'ease-in' }); R.anim(X.arena, [{ transform: 'none' }, { transform: 'translate(-5px,3px)' }, { transform: 'translate(4px,-2px)' }, { transform: 'none' }], { duration: 260, delay: 190 }); X.haptic(l.l ? [40, 50, 90] : 45); } }
      if (u >= RT.PTS - 260 && D.lb.style.transform) { D.lb.style.transition = 'transform .3s cubic-bezier(.3,.8,.3,1)'; D.lb.style.transform = ''; }
      if (u >= RT.PTS && !D.pt.classList.contains('on')) { D.pt.classList.add('on'); shown = D.i; if (u < RT.PTS + 900) R.anim(D.pt, [{ transform: 'translateY(12px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 240 }); X.paint(); }
      if (u >= RT.ALL && !D.ex.classList.contains('on')) { D.ex.classList.add('on'); D.nx.classList.add('on'); }
      var ok = E.p.ok && E.p.ok[me], t = ok ? 'Čekám na ' + X.gen[ot] : (D.i + 1 >= C.N ? 'Kdo líp lže?' : 'Další kolo'); if (D.nx.textContent !== t) { D.nx.textContent = t; if (ok) D.nx.setAttribute('disabled', ''); else D.nx.removeAttribute('disabled'); }
    }
    function frame() { raf = 0; var e = E(); if (!D || D.k !== 'res' || !e || e.p.k !== 'res') return; step(e); if (perf() - resT < 6000) raf = requestAnimationFrame(frame); }

    /* klávesnice telefonu: otázka, pravda, pole i tlačítko se vejdou do místa nad ní */
    function fit() {
      if (!D || !D.g) return; var vv = Z._vv || G.visualViewport, on = !!D.inp && document.activeElement === D.inp, r = X.arena.getBoundingClientRect(), kb = 0, tp = 0;
      if (vv && on) { kb = Math.round(r.bottom - 10 - (vv.offsetTop + vv.height - 8)); if (kb < 50) kb = 0; if (kb) tp = Math.max(0, Math.round(vv.offsetTop + 6 - (r.top + 8))); }
      X.arena.scrollTop = 0; D.g.classList.toggle('kb', kb > 0); D.g.style.bottom = kb + 'px'; D.g.style.top = tp + 'px';
    }

    var g = {
      id: 'lzes', VER: C.VER, act: C.act, eff: C.eff, css: CSS, mark: mark, memo: Z.memo, text: 'Jeden odpovídá na otázku a může si vymýšlet. Druhý pozná, jestli lže, a vsadí na to.',
      /* body naskočí, až když je kolo opravdu odhalené */
      score: function (s) { return C.score(s, s.p.k === 'res' && shown !== s.p.i && !R.reduced() ? s.p.i : -1); },
      busyPhase: function (k) { return k === 'tell' || k === 'guess'; },
      init: function (x) { X = x; el = x.el; pips = el('div', { class: 'lz-pp', 'aria-hidden': 'true' }); for (var i = 0; i < C.N; i++) pips.appendChild(el('i')); x.mid.appendChild(pips); },
      msg: msg, joined: function () { var e = E(); if (!e || !D || e.p.k !== 'guess') return; if (C.teller(e, e.p.i) === me) X.send('lq', { i: e.p.i }); else if (sel && sel.k === 'g') lean(); },
      paint: function (E, k, n, x) {
        var p = E.p, i, play = k === 'tell' || k === 'guess' || k === 'res';
        if (play) {
          var key = k + p.i + (k === 'tell' ? E.o[p.i] : ''), mine = C.teller(E, p.i) === me;
          if (!D || D.key !== key) {
            D = { key: key, k: k, i: p.i }; if (!seen[E.o[p.i]]) { seen[E.o[p.i]] = 1; Z.memo.add(me, [E.o[p.i]], x.api); }
            x.card(null); x.show(true);
            if (k === 'tell') { if (mine) buildTell(E); else buildWaitTell(E); } else if (k === 'guess') { if (mine) buildWaitGuess(E); else buildGuess(E); }
            else { if (resI !== p.i) { resI = p.i; saw = true; resT = perf() - (n - p.t > 6000 ? 1e6 : 0); } buildRes(E); if (!raf) raf = requestAnimationFrame(frame); }
          } else if (k === 'res') step(E);
        } else if (D) { cancelAnimationFrame(raf); raf = 0; D = null; x.play.textContent = ''; }
        for (i = 0; i < C.N; i++) { var l = E.log[i], c = l && !(k === 'res' && i === p.i && shown !== i) ? C.gain(l).who : (p.i === i ? 'cur' : ''); if (pips.children[i].className !== c) pips.children[i].className = c; }
      },
      head: function (E) { return E.p.why === 'konec' ? 'Hra ukončena' : null; },
      done: function (E, x) {
        var o = C.stats(E), w = C.liar(E), b = C.bestLie(E), S = function (n) { return R.plural(n, 'lež', 'lži', 'lží'); };
        var rows = el('div', 'lz-fi', (w === 'miki' ? ['miki', 'teri'] : ['teri', 'miki']).map(function (r) { var a = o[r], f = r === 'teri' ? 'a' : ''; return el('div', { 'data-liar': r, 'data-pass': String(a.pass) }, [x.svg(head(r, a.pass ? (r === w ? 'truth' : 'say') : 'think', 8 + a.pass * 22, 236)), el('div', null, [el('b', null, !a.lies ? 'Vůbec nelhal' + f : (!a.pass ? 'Všechno prasklo' : R.plural(a.pass, 'Prošla', 'Prošly', 'Prošlo') + ' ' + a.pass + ' ' + S(a.pass))), el('span', null, (a.lies ? 'Lhal' + f + ' ' + a.lies + 'krát, ' : '') + 'uhodl' + f + '\u00a0' + a.got + '\u00a0z\u00a0' + a.asked)])]); }));
        return [el('div', { class: 'lz-ti', 'data-best': w === null ? '-' : w || '=' }, w === null ? 'Žádná lež neprošla' : (w ? 'Líp lže ' + x.names[w] : 'Lžete stejně dobře')), rows, b ? el('p', null, ['Lež zápasu: „' + nb(b.c) + '“']) : null, b ? el('div', 'tr-sm', nb(C.IX[E.o[b.i]].q) + ' ' + x.names[b.w] + ' za ni má ' + C.LOSE[b.b] + ' ' + R.plural(C.LOSE[b.b], 'bod', 'body', 'bodů') + '.') : null];
      },
      destroy: function () { cancelAnimationFrame(raf); if (G.visualViewport) { G.visualViewport.removeEventListener('resize', fit); G.visualViewport.removeEventListener('scroll', fit); } window.removeEventListener('resize', fit); D = null; }
    };
    if (G.visualViewport) { G.visualViewport.addEventListener('resize', fit); G.visualViewport.addEventListener('scroll', fit); } window.addEventListener('resize', fit);
    var o = R.mount(stage, api, view, g); o._z = { fit: fit, live: function () { return live; }, D: function () { return D; } }; return o;
  };
  var RULES = 'Deset kol, v odpovídání se střídáte.\nKdo odpovídá, vidí otázku i správnou odpověď. Buď řekne pravdu, nebo si vymyslí lež. Když nic nenapadá, hra tři lži nabídne.\nDruhý řekne Věřím, nebo Lžeš! a vsadí 1 až 3.\nKdo hádá a trefí, získá, kolik vsadil. Když mine, body bere ten druhý: 1, 3 nebo 6.\nPravda i lež se cení stejně, takže se vyplatí je střídat. Kdo lže pořád, nebo nikdy, toho druhý brzy prokoukne.\nKdo si není jistý, ať vsadí 1. Na trojku si věř aspoň ze tří čtvrtin.\nJednou za zápas si můžeš otázku vyměnit. Na čas se nehraje.';
  if (G.TukGames) G.TukGames.register({
    id: 'lzes', name: 'Lžeš!', icon: '🤥', live: true,
    blurb: 'Naživo: řekni pravdu, nebo si vymýšlej. Pozná to?',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, Z.memo.get(c.me)); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Lžeš!', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
