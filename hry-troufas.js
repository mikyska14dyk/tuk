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

/* Troufneš si? — jádro. Úkol → přihazování → „Ukaž!" → jeden předvádí. Kdo splní, co slíbil, má bod; jinak ho má soupeř. Hraje se na čtyři body.
   Fáze: invite → ready → [bid → play → res]×(4–7) → end → done. Čisté funkce (test: ttroufas_unit.js). */
(function (G) {
  'use strict';
  var Z = G.TukTROUFAS = G.TukTROUFAS || {}, R = G.TukRoom, int = R.int, plural = R.plural;
  var T = { INTRO: 6000, BID: 25000, LEAD: 3800, GRACE: 6000, RES: 6500 }, WIN = 4, VER = 1;
  var CAT = {
    staty: { q: 'Kolik evropských států vyjmenuješ', u: ['stát', 'státy', 'států'], l: 'Česko/Česká republika,Slovensko,Polsko,Německo,Rakousko,Maďarsko,Francie,Itálie,Španělsko,Portugalsko,Velká Británie/Británie/Spojené království/Anglie,Irsko,Island,Norsko,Švédsko,Finsko,Dánsko,Nizozemsko/Holandsko,Belgie,Lucembursko,Švýcarsko,Lichtenštejnsko,Monako,Andorra,San Marino,Vatikán,Malta,Řecko,Kypr,Turecko,Bulharsko,Rumunsko,Moldavsko,Ukrajina,Bělorusko,Rusko,Litva,Lotyšsko,Estonsko,Srbsko,Chorvatsko,Slovinsko,Bosna/Bosna a Hercegovina,Černá Hora,Albánie,Severní Makedonie/Makedonie,Kosovo' },
    mesta: { q: 'Kolik českých měst vyjmenuješ', u: ['město', 'města', 'měst'], l: 'Praha,Brno,Ostrava,Plzeň,Liberec,Olomouc,České Budějovice/Budějovice/Budějice,Hradec Králové/Hradec,Ústí nad Labem/Ústí,Pardubice,Zlín,Havířov,Kladno,Most,Opava,Frýdek-Místek/Frýdek,Jihlava,Karviná,Teplice,Karlovy Vary/Vary,Chomutov,Děčín,Jablonec/Jablonec nad Nisou,Mladá Boleslav/Boleslav,Prostějov,Přerov,Česká Lípa,Třebíč,Třinec,Tábor,Znojmo,Příbram,Cheb,Kolín,Trutnov,Písek,Kroměříž,Orlová,Vsetín,Šumperk,Břeclav,Uherské Hradiště,Hodonín,Český Těšín/Těšín,Litoměřice,Nový Jičín,Havlíčkův Brod,Krnov,Chrudim,Litvínov,Klatovy,Strakonice,Sokolov,Valašské Meziříčí/Valmez,Kopřivnice,Jindřichův Hradec,Žďár nad Sázavou/Žďár,Vyškov,Bohumín,Blansko,Kutná Hora,Kralupy/Kralupy nad Vltavou,Mělník,Nymburk,Náchod,Jirkov,Žatec,Beroun,Louny,Hranice,Otrokovice,Kadaň,Brandýs nad Labem/Brandýs,Poděbrady,Jičín,Slaný,Rakovník,Svitavy,Pelhřimov,Neratovice,Benešov,Roudnice/Roudnice nad Labem,Český Krumlov/Krumlov,Lysá nad Labem/Lysá,Milovice,Čelákovice,Říčany,Turnov,Semily,Vrchlabí,Mikulov,Telč,Třeboň,Litomyšl,Polička,Rokycany,Domažlice,Tachov,Mariánské Lázně,Františkovy Lázně,Luhačovice,Rožnov/Rožnov pod Radhoštěm,Jeseník,Bruntál,Šternberk,Zábřeh,Vysoké Mýto,Ústí nad Orlicí,Česká Třebová,Rychnov/Rychnov nad Kněžnou,Dvůr Králové,Nový Bor,Varnsdorf,Rumburk,Městec Králové,Sadská,Pečky,Český Brod' },
    jidlo: { q: 'Kolik druhů ovoce a zeleniny vyjmenuješ', u: ['druh', 'druhy', 'druhů'], l: 'jablko,hruška,švestka,meruňka,broskev,nektarinka,třešeň/třešně,višeň/višně,jahoda,malina,ostružina,borůvka,rybíz,angrešt,brusinka,hrozno/hroznové víno/víno/hrozen/hrozny,banán,pomeranč,mandarinka,citron/citrón,limetka/limeta,grep/grapefruit,pomelo,ananas,mango,papája,kiwi,avokádo,meloun,granátové jablko,fík,datle,kokos,liči,marakuja,karambola,kaki,rakytník,kdoule,mirabelka,blumy/bluma,rajče,okurka,paprika,mrkev,petržel,celer,brambora/brambory,batát,cibule,česnek,pórek,pažitka,ředkvička,ředkev,kedlubna/kedluben,květák,brokolice,zelí,kapusta,růžičková kapusta,pekingské zelí,salát/hlávkový salát,rukola,polníček,špenát,mangold,cuketa,dýně,lilek,patizon,hrášek/hrách,fazole,fazolky,čočka,cizrna,kukuřice,červená řepa/řepa,chřest,artyčok,fenykl,křen,zázvor,chilli/čili,olivy/oliva,tuřín,pastinák' },
    hp: { q: 'Kolik postav z Harryho Pottera vyjmenuješ', u: ['postavu', 'postavy', 'postav'], l: 'Harry/Harry Potter,Ron/Ron Weasley,Hermiona/Hermiona Grangerová/Hermione,Brumbál/Dumbledore/Albus Brumbál,Snape/Severus Snape,Hagrid,McGonagallová/McGonagall/Minerva,Voldemort/Tom Riddle/Tom Raddle,Draco/Draco Malfoy/Malfoy,Lucius/Lucius Malfoy,Narcissa,Crabbe,Goyle,Neville/Neville Longbottom,Lenka/Lenka Láskorádová/Luna/Luna Lovegood,Ginny/Ginny Weasleyová,Fred/Fred Weasley,George/George Weasley,Percy,Bill,Charlie,Molly/Molly Weasleyová,Arthur/Arthur Weasley,Sirius/Sirius Black,Lupin/Remus Lupin/Remus,Tonksová/Tonks/Nymfadora,Moody/Pošuk Moody/Pošuk/Mad Eye,Bellatrix/Belatrix,Červíček/Pettigrew/Peter Pettigrew/Wormtail,Dobby,Krátura/Kreacher,Winky,Quirrell/Quirrel,Lockhart/Zlatoslav Lockhart/Gilderoy,Umbridgeová/Umbridge/Dolores,Křiklan/Slughorn,Trelawneyová/Trelawney,Prýtová/Sprout,Kratiknot/Flitwick,Hoochová/Hooch,Filch,paní Norrisová,Cedric/Cedric Diggory/Diggory,Cho/Cho Changová,Krum/Viktor Krum,Fleur,Seamus,Dean/Dean Thomas,Levandule/Lavender,Parvati,Padma,Lily/Lily Potterová,James/James Potter,Dudley,Vernon,Petunie/Petunia,Popletal/Fudge,Brousek,Hedvika/Hedwig,Prašivka/Scabbers,Křivonožka/Crookshanks,Tesák/Fang,Chloupek/Fluffy,Klofan/Buckbeak,Aragog,Fawkes,Uršula/Ufňukaná Uršula/Myrtle,Skoro bezhlavý Nick/Nick,Protiva/Peeves,Ollivander,Griphook,Skrk/Skrček,Bagman,Holoubková/Rita Holoubková/Rita Skeeter,Pansy,Grindelwald,Aberforth,Lee Jordan,Oliver Wood/Wood,Angelina,Katie' },
    friends: { q: 'Kolik postav z Friends vyjmenuješ', u: ['postavu', 'postavy', 'postav'], l: 'Rachel/Rachel Green,Monica/Monica Geller,Phoebe/Phoebe Buffay,Joey/Joey Tribbiani,Chandler/Chandler Bing,Ross/Ross Geller,Gunther,Janice,Emma,Ben,Carol,Susan,Mike/Mike Hannigan,Emily,Richard,Tag,Estelle,Jack/Jack Geller,Judy/Judy Geller,Ursula,Frank/Frank Jr,Alice,Mona,Charlie,Paul,Barry,Mindy,Jill,Amy,David,Pete,Joshua,Paolo,Mark,Julie,Kathy,Janine,Eddie,Heckles/pan Heckles,Treeger,Marcel,Elizabeth,Erica,Nora/Nora Bing,Gavin,Doug,Bonnie,Joanna,Huggsy/Hugsy,Leonard Green,Sandra,Ginger,Tim,Fun Bobby/Bobby,Will,Gary,Danny,Kate,Erin,Benjamin' },
    disney: { q: 'Kolik animovaných filmů vyjmenuješ', u: ['film', 'filmy', 'filmů'], l: 'Lví král,Ledové království/Frozen,Shrek,Hledá se Nemo/Nemo,Hledá se Dory/Dory,Příběh hraček/Toy Story,Auta/Cars,Úžasňákovi/Incredibles,Ratatouille,Vall-I/Wall-E,Vzhůru do oblak/Up,V hlavě/Inside Out,Coco,Příšerky/Příšerky s.r.o./Monsters Inc,Univerzita pro příšerky,Rebelka/Brave,Luca,Já padouch,Mimoni,Madagaskar,Doba ledová,Kung Fu Panda,Jak vycvičit draka,Megamysl,Popelka,Sněhurka,Šípková Růženka/Růženka,Malá mořská víla,Kráska a zvíře,Aladin,Pocahontas,Mulan,Herkules,Tarzan,Lilo a Stitch,Princezna a žabák,Na vlásku,Raubíř Ralf,Velká šestka,Zootropolis,Odvážná Vaiana/Vaiana/Moana,Encanto,Raya,Bambi,Dumbo,Pinocchio,Petr Pan,Alenka v říši divů/Alenka,Kniha džunglí,101 dalmatinů/dalmatini,Lady a Tramp,Aristokočky,Robin Hood,Medvídek Pú,Medvěd Brumla/Brumla,Zvoník od Matky Boží/Zvoník,Černý kotel,Meč v kameni,Hotel Transylvánie,Včelí film/Pan Včelka,Lego příběh,Tajný život mazlíčků,Zpívej/Sing,Trollové,Kocour v botách,Život brouka,Rio,Happy Feet,Croodsovi,Mimi šéf,Elementální/Mezi živly,Elio,Proměna/Turning Red,Oliver a spol,Bernard a Bianka,Zachránci,Dinosaurus,Bolt,Spirited Away/Cesta do fantazie,Totoro/Můj soused Totoro,Koralína,Mrtvá nevěsta,Polární expres,Simpsonovi ve filmu,Fimfárum,Kozí příběh,Želvy ninja,Spider-Man Paralelní světy' }
  };
  Object.keys(CAT).forEach(function (k) { CAT[k].l = CAT[k].l.split(',').map(function (x) { return x.split('/'); }); });
  var LET = 'KPSVZBTDMNLOHR'.split('');
  /* ---------- úkoly ---------- n = kolik slíbil, a = upřesnění (písmeno, kategorie) */
  var K = {
    tuky: { name: 'Kulomet', u: ['ťuk', 'ťuky', 'ťuků'], q: function () { return 'Kolikrát ťukneš za 10 vteřin?'; }, how: 'Můžeš použít víc prstů.', min: 30, max: 300, start: 50, step: 5, dur: function () { return 10000; } },
    slova: { name: 'Slova na písmeno', u: ['slovo', 'slova', 'slov'], q: function (a) { return 'Kolik slov na ' + a + ' napíšeš za 40 vteřin?'; }, how: 'Aspoň tři písmena, bez háčků a čárek. Kočka a kočky je jen jedno slovo.', min: 2, max: 40, start: 5, step: 1, dur: function () { return 40000; }, args: LET },
    vyjmenuj: { name: 'Vyjmenuj', u: ['', '', ''], q: function (a) { return CAT[a].q + ' za 45 vteřin?'; }, how: 'Stačí bez háčků a čárek.', min: 2, max: 40, start: 5, step: 1, dur: function () { return 45000; }, args: Object.keys(CAT).filter(function (k) { return !CAT[k].off; }) },
    cisla: { name: 'Paměť na čísla', u: ['číslici', 'číslice', 'číslic'], q: function () { return 'Kolik číslic si zapamatuješ?'; }, how: 'Ukážou se najednou, pak zmizí a napíšeš je popořadě. Jedna chyba a konec.', min: 4, max: 24, start: 5, step: 1, dur: function (n) { return M.cisla.show(n) + 5000 + n * 1100; } },
    pocty: { name: 'Počítadlo', u: ['příklad', 'příklady', 'příkladů'], q: function () { return 'Kolik příkladů spočítáš za 25 vteřin?'; }, how: 'Sčítání a odčítání do padesáti.', min: 3, max: 40, start: 5, step: 1, dur: function () { return 25000; } },
    zong: { name: 'Žonglér', u: ['odpal', 'odpaly', 'odpalů'], q: function () { return 'Kolikrát odpálíš míč, než spadne?'; }, how: 'Ťukej na míč. S každým odpalem padá rychleji.', min: 5, max: 90, start: 10, step: 1, dur: function (n) { return 9000 + n * 1300; } },
    bubliny: { name: 'Bubliny', u: ['bublinu', 'bubliny', 'bublin'], q: function () { return 'Kolik bublin praskneš za 12 vteřin?'; }, how: 'Pořád se hýbou. Ťuknutí vedle tě na chvilku zdrží.', min: 6, max: 60, start: 12, step: 1, dur: function () { return 12000; } },
    drz: { name: 'Na stopě', u: ['vteřinu', 'vteřiny', 'vteřin'], q: function () { return 'Kolik vteřin udržíš prst na bodu?'; }, how: 'Bod jezdí a zrychluje. Sjedeš z něj a končíš.', min: 4, max: 60, start: 8, step: 1, dur: function (n) { return n * 1000 + 5000; } },
    poradi: { name: 'Opakuj po mně', u: ['krok', 'kroky', 'kroků'], q: function () { return 'Jak dlouhou řadu barev zopakuješ?'; }, how: 'Barvy se rozsvítí za sebou, pak je ťukáš ve stejném pořadí. Jedna chyba a konec.', min: 3, max: 25, start: 5, step: 1, dur: function (n) { return 1200 + n * 520 + 5000 + n * 1000; } }
  }, IDS = Object.keys(K);
  function unit(it) { return it.k === 'vyjmenuj' ? CAT[it.a].u : K[it.k].u; }
  function amount(it, n) { var u = unit(it); return n + ' ' + plural(n, u[0], u[1], u[2]); }
  function top(it) { return it.k === 'vyjmenuj' ? Math.min(40, CAT[it.a].l.length) : K[it.k].max; }

  /* ---------- modely úkolů ---------- */
  var M = {
    cisla: { show: function (n) { return 1500 + n * 520; }, gen: function (r) { var a = []; while (a.length < 24) { var v = int(r, 0, 9); if (a[a.length - 1] !== v) a.push(v); } return a; } },
    poradi: { ON: 520, gen: function (r) { var a = []; while (a.length < 25) { var v = int(r, 0, 3); if (a.length > 1 && a[a.length - 1] === v && a[a.length - 2] === v) continue; a.push(v); } return a; } },
    pocty: { gen: function (r) { var o = []; for (var i = 0; i < 40; i++) { var a, b; if (r() < 0.55) { a = int(r, 4, 32); b = int(r, 3, Math.min(18, 50 - a)); o.push([a + ' + ' + b, a + b]); } else { a = int(r, 12, 50); b = int(r, 3, Math.min(19, a - 1)); o.push([a + ' − ' + b, a - b]); } } return o; } },
    zong: { W: 100, H: 130, R: 9, HIT: 17, init: function () { return { x: 50, y: 30, vx: 0, vy: 0, n: 0, t: 0, dead: false, w: 0 }; },
      step: function (s, to) { var d = 0.008; while (s.t + 8 <= to && !s.dead) { s.t += 8; s.vy += (105 + Math.min(260, s.n * 5)) * d; s.x += s.vx * d; s.y += s.vy * d; if (s.x < 9) { s.x = 9; s.vx = Math.abs(s.vx) * 0.85; } if (s.x > 91) { s.x = 91; s.vx = -Math.abs(s.vx) * 0.85; } if (s.y < 9) { s.y = 9; s.vy = Math.abs(s.vy) * 0.4; } if (s.y > 130 + 9) s.dead = true; } return s; },
      tap: function (s, x, y) { if (s.dead || Math.hypot(x - s.x, y - s.y) > 17 || s.t < s.w) return false; s.n++; s.w = s.t + 140; s.vy = -(88 + Math.min(10, s.n)); s.vx = Math.max(-60, Math.min(60, s.vx * 0.3 + (s.x - x) * 4)); return true; } },
    bubliny: { N: 5, HIT: 12, gen: function (r) { var a = []; for (var s = 0; s < 5; s++) { var l = []; for (var i = 0; i < 24; i++) l.push([int(r, 20, 80), int(r, 22, 106), int(r, 8, 18), 0.8 + r() * 1.2, r() * 6.28, int(r, 8, 20), 0.7 + r() * 1.1, r() * 6.28]); a.push(l); } return a; },
      at: function (p, ms) { var s = ms / 1000; return [Math.max(9, Math.min(91, p[0] + p[2] * Math.sin(p[3] * s * 1.4 + p[4]))), Math.max(9, Math.min(121, p[1] + p[5] * Math.sin(p[6] * s * 1.4 + p[7])))]; },
      init: function () { return { s: [0, 1, 2, 3, 4].map(function (i) { return { k: 0, b: i * 60 }; }), n: 0, lock: 0 }; },
      pos: function (q, s, i, t) { var o = s.s[i]; return t < o.b ? null : M.bubliny.at(q[i][o.k % 24], t - o.b); },
      tap: function (q, s, x, y, t) { if (t < s.lock) return -2; var b = -1, bd = 12; for (var i = 0; i < 5; i++) { var p = M.bubliny.pos(q, s, i, t); if (!p) continue; var d = Math.hypot(p[0] - x, p[1] - y); if (d <= bd) { bd = d; b = i; } } if (b < 0) { s.lock = t + 300; return -1; } s.s[b].k++; s.s[b].b = t + 220; s.n++; return b; } },
    drz: { R: 15, SLIP: 280, WAIT: 4000, gen: function (r) { return { a: r() * 6.28, b: r() * 6.28, c: r() * 6.28, d: r() < 0.5 ? -1 : 1 }; },
      /* fáze roste zrychleně: první vteřiny skoro stojí */
      at: function (q, ms) { var s = ms / 1000, f = 0.55 * s + 0.030 * s * s; return [50 + q.d * (26 * Math.sin(f + q.a) - 26 * Math.sin(q.a) * Math.exp(-s) + 8 * Math.sin(2.3 * f + q.b)) , 65 + 34 * Math.sin(0.83 * f + q.c) + 6 * Math.sin(1.9 * f + q.a)]; } },
    slova: { min: 3,
      /* „moc podobné": kočka × kočky, kůň × koně; délkou blízká slova se stejným začátkem */
      same: function (a, b) { var i = 0, m = Math.min(a.length, b.length); while (i < m && a[i] === b[i]) i++; return a === b || (Math.abs(a.length - b.length) <= 2 && i >= Math.max(2, m - 1) && i >= Math.max(a.length, b.length) - 3 && (i >= 3 || a.length === b.length)); } }
  };
  function vyj(a, txt) { var n = R.norm(txt).replace(/ /g, ''), l = CAT[a].l, best = -1; if (n.length < 2) return -1; for (var i = 0; i < l.length; i++) for (var j = 0; j < l[i].length; j++) { var y = R.norm(l[i][j]).replace(/ /g, ''); if (y === n) return i; if (best < 0 && y.length >= 6 && n.length >= 5 && y[0] === n[0] && R.dist(y, n) <= 1) best = i; } return best; }

  /* ---------- stav ---------- */
  function draw(seed, seen) {
    var r = R.rng(R.hash(seed + ':ukoly')), age = {}; (seen || []).forEach(function (x, i) { age[x] = i + 1; });
    var ks = R.shuffle(IDS.slice(), r); ks.sort(function (a, b) { return (age[a] || 0) - (age[b] || 0); }); ks = R.shuffle(ks.slice(0, 7), r);
    /* dvakrát za sebou se nepíše na klávesnici, když to jde */
    var wr = { slova: 1, vyjmenuj: 1 }; for (var g = 0; g < 30; g++) { var bad = false; for (var i = 1; i < 7; i++) if (wr[ks[i]] && wr[ks[i - 1]]) bad = true; if (!bad) break; R.shuffle(ks, r); }
    return ks.map(function (k) { var o = { k: k }; if (K[k].args) { var a = R.shuffle(K[k].args.slice(), r); a.sort(function (x, y) { return (age[k + ':' + x] || 0) - (age[k + ':' + y] || 0); }); o.a = a[0]; } return o; });
  }
  function create(by, first, seen) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', seen: (seen || []).slice(-60), seed: '', l: [], log: [], tr: 0, hb: {}, p: { k: 'invite' } }; }
  function starter(s, i) { return i % 2 ? R.other(s.first) : s.first; }
  function score(s) { var o = { teri: 0, miki: 0 }; s.log.forEach(function (l) { o[l.ok ? l.w : R.other(l.w)]++; }); return o; }
  function finish(s, t) { var a = score(s), w = a.teri === a.miki ? 'draw' : (a.teri > a.miki ? 'teri' : 'miki'); s.p = { k: 'end', t: t, w: a.teri >= WIN || a.miki >= WIN ? w : 'draw', why: a.teri >= WIN || a.miki >= WIN ? '' : 'konec' }; }
  function next(s, i, t) { s.p = { k: 'bid', i: i, who: starter(s, i), b: [], t0: t + T.INTRO }; }
  function last(p) { return p.b.length ? p.b[p.b.length - 1] : null; }
  function low(s) { var p = s.p, it = s.l[p.i], q = last(p); return q ? q[1] + K[it.k].step : K[it.k].min; }
  function toPlay(s, t) { var q = last(s.p); s.p = { k: 'play', i: s.p.i, w: q[0], n: q[1], b: s.p.b, t0: t + T.LEAD }; }
  function deadline(s) { var p = s.p; return p.k === 'bid' ? p.t0 + T.BID : (p.k === 'play' ? p.t0 + K[s.l[p.i].k].dur(p.n) + T.GRACE : (p.k === 'res' ? p.t + T.RES : null)); }
  function eff(s, now) {
    for (var g = 0; g < 60; g++) {
      var d = deadline(s), p = s.p; if (d === null || now < d) break;
      if (p.k === 'bid') { if (last(p)) toPlay(s, d); else { s.tr++; s.p = { k: 'ready', i: p.i, t: d, why: p.who }; } }     /* mlčení po nabídce = „Ukaž!"; když nikdo nezačal, počká se */
      else if (p.k === 'play') { s.tr++; s.p = { k: 'ready', i: p.i, t: d, why: p.w }; }
      else { var a = score(s); if (a.teri >= WIN || a.miki >= WIN) finish(s, d); else next(s, p.i + 1, d); }
    }
    return s;
  }
  function act(s, a, c) {
    if ((s.v || 1) > VER) return null; if (a.t !== 'hb') eff(s, c.now);
    var g = { onAccept: function () { s.seed = String(a.seed); s.l = Z.core.draw(a.seed, (s.seen || []).concat(a.seen || [])); delete s.seen; }, onStart: function (s, now) { next(s, s.p.i || 0, now); }, finish: finish };
    var x = R.act(s, a, c, g); if (x !== undefined) return x;
    var p = s.p, me = c.me, now = c.now;
    switch (a.t) {
      case 'bid': if (p.k !== 'bid' || p.i !== a.i || p.who !== me || a.n !== Math.floor(a.n) || a.n < low(s) || a.n > top(s.l[p.i])) return null;
        p.b.push([me, a.n]); p.who = R.other(me); p.t0 = Math.max(now, p.b.length === 1 ? Math.min(p.t0, now) : now); if (low(s) > top(s.l[p.i])) toPlay(s, now); return R.OK;
      case 'show': if (p.k !== 'bid' || p.i !== a.i || p.who !== me || !last(p) || p.b.length !== a.b) return null; toPlay(s, now); return R.OK;
      case 'res': if (p.k !== 'play' || p.i !== a.i || p.w !== me || (s.tr || 0) !== a.tr || typeof a.x !== 'number' || now < p.t0) return null;
        s.log[p.i] = { w: me, n: p.n, x: Math.max(0, Math.floor(a.x)), ok: a.x >= p.n ? 1 : 0, c: p.b.length }; if (a.s) s.log[p.i].s = String(a.s).slice(0, 400); s.p = { k: 'res', i: p.i, t: now }; return R.OK;
    }
    return null;
  }
  Z.core = { VER: VER, T: T, WIN: WIN, K: K, IDS: IDS, CAT: CAT, M: M, vyj: vyj, unit: unit, amount: amount, top: top, draw: draw, create: create, starter: starter, score: score, low: low, last: last, eff: eff, act: act, content: function (s, i) { var it = s.l[i], m = M[it.k]; return m && m.gen ? m.gen(R.rng(R.hash(s.seed + ':' + i + ':' + (s.tr || 0)))) : null; } };
})(typeof window !== 'undefined' ? window : globalThis);

/* Troufneš si? — úkoly, přihazování a předvádění naživo. */
(function (G) {
  'use strict';
  var Z = G.TukTROUFAS = G.TukTROUFAS || {}, R = G.TukRoom, C = Z.core, T = C.T, K = C.K, M = C.M;
  if (typeof document === 'undefined') return;
  Z.memo = R.memo('troufas', 60);
  function ic(b) { return '<svg viewBox="0 0 100 100" aria-hidden="true">' + b + '</svg>'; }
  var INK = '#1C2136', PAL = ['#D8342F', '#F2B632', '#3E9B62', '#3B79B8'];
  var IC = {
    tuky: '<circle cx="50" cy="56" r="33" fill="#8F2F4C"/><circle cx="50" cy="49" r="33" fill="#D4567A"/><path d="M50 27v14M34 33l8 10M66 33l-8 10" stroke="#fff" stroke-width="6" stroke-linecap="round"/><circle cx="50" cy="56" r="8" fill="#fff"/>',
    slova: '<rect x="14" y="24" width="72" height="52" rx="8" fill="#fff" stroke="' + INK + '" stroke-width="4"/><text x="34" y="62" font-size="34" font-weight="800" text-anchor="middle" fill="#D4567A">K</text><path d="M50 60h10M66 60h10" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/>',
    vyjmenuj: '<rect x="20" y="12" width="60" height="76" rx="8" fill="#fff" stroke="' + INK + '" stroke-width="4"/><path d="M44 32h24M44 50h24M44 68h14" stroke="' + INK + '" stroke-width="5" stroke-linecap="round"/><path d="M29 32l3 4 6-8M29 50l3 4 6-8" stroke="#3E9B62" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="34" cy="68" r="4" fill="#C9BDB6"/>',
    cisla: '<rect x="8" y="30" width="84" height="40" rx="10" fill="#17282D"/><text x="50" y="59" font-size="26" font-weight="800" text-anchor="middle" fill="#F2B632" letter-spacing="3">4 8 1</text>',
    pocty: '<rect x="18" y="10" width="64" height="80" rx="9" fill="#5B93BD" stroke="' + INK + '" stroke-width="4"/><rect x="27" y="20" width="46" height="18" rx="4" fill="#DDF0E3"/><path d="M36 50v14M29 57h14M57 57h14M31 72l10 10M41 72l-10 10M57 73h14M57 81h14" stroke="#fff" stroke-width="5" stroke-linecap="round"/>',
    zong: '<circle cx="50" cy="34" r="21" fill="#F2B632" stroke="' + INK + '" stroke-width="4"/><path d="M31 27q19 12 38 0M50 13v42" stroke="' + INK + '" stroke-width="3.500" fill="none"/><path d="M28 84q22-20 44 0" stroke="' + INK + '" stroke-width="5" fill="none" stroke-linecap="round" stroke-dasharray="2 10"/>',
    bubliny: '<g stroke="#fff" stroke-width="4"><circle cx="36" cy="58" r="24" fill="#8EC5E8"/><circle cx="70" cy="34" r="16" fill="#B9DDF3"/><circle cx="74" cy="72" r="10" fill="#8EC5E8"/></g><path d="M24 52q4-10 12-11M62 30q3-5 8-5" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round"/>',
    drz: '<path d="M14 70C30 20 46 92 62 48S84 30 86 34" stroke="#C9BDB6" stroke-width="6" fill="none" stroke-dasharray="3 11" stroke-linecap="round"/><circle cx="60" cy="52" r="19" fill="#3E9B62" opacity=".35"/><circle cx="60" cy="52" r="10" fill="#3E9B62"/>',
    poradi: [[14, 14], [53, 14], [14, 53], [53, 53]].map(function (p, i) { return '<rect x="' + p[0] + '" y="' + p[1] + '" width="33" height="33" rx="8" fill="' + PAL[i] + '"' + (i === 1 ? ' stroke="#fff" stroke-width="5"' : '') + '/>'; }).join('')
  };
  Z.icon = function (k) { return ic(IC[k]); };
  function mark() { return '<svg viewBox="0 0 120 120"><g stroke="#12172A" stroke-width="4" stroke-linejoin="round"><path d="M10 22h62a9 9 0 0 1 9 9v26a9 9 0 0 1-9 9H36L20 80V66h-10a0 0 0 0 1 0 0z" fill="#BE4668"/><path d="M110 52H50a9 9 0 0 0-9 9v26a9 9 0 0 0 9 9h36l15 14V96h9z" fill="#3F6C8F"/></g><text x="43" y="54" text-anchor="middle" font-size="27" font-weight="800" fill="#fff" font-family="Inter,sans-serif">7?</text><text x="77" y="85" text-anchor="middle" font-size="27" font-weight="800" fill="#fff" font-family="Inter,sans-serif">9!</text></svg>'; }
  var CSS = [
    '.troufas{--ar:#2A3150;--ar2:#3B446B;--sh:#161B30;--dim:#C3C9E0}',
    '.tf-dots{display:flex;gap:5px;align-items:center}.tf-dots i{width:clamp(9px,2.8vw,13px);height:clamp(9px,2.8vw,13px);border-radius:50%;background:#E6D8D2}.tf-dots i.teri{background:#BE4668}.tf-dots i.miki{background:#3F6C8F}.tf-dots span{font-size:12px;color:var(--muted);margin:0 3px}',
    '.tf-ic{flex:none;width:clamp(84px,25cqmin,150px);height:clamp(84px,25cqmin,150px);border-radius:26px;background:#F3EEE6;box-shadow:0 5px 0 var(--sh);padding:clamp(9px,2.6cqmin,16px)}.tf-ic svg{width:100%;height:100%}.tr-card h3.tf-q{font-size:clamp(23px,7cqmin,38px);line-height:1.16}',
    '.tf-bids{display:flex;flex-wrap:wrap;gap:7px;justify-content:center;min-height:42px;align-items:center}.tf-bids span{padding:7px 13px;border-radius:15px;font:600 17px/1.2 var(--serif);color:#fff;opacity:.6;font-variant-numeric:lining-nums}.tf-bids span:last-child{opacity:1;font-size:21px;padding:9px 17px}.tf-bids .teri{background:#BE4668}.tf-bids .miki{background:#3F6C8F}.tf-bids em{font-size:15px;color:var(--dim)}',
    '.tf-st{display:flex;align-items:center;justify-content:center;gap:12px;width:100%}.tf-st button{all:unset;box-sizing:border-box;cursor:pointer;flex:none;width:62px;height:62px;border-radius:19px;background:var(--ar2);color:var(--cream);font:600 32px/58px var(--sans);text-align:center;box-shadow:0 4px 0 var(--sh)}.tf-st button:active{transform:translateY(3px)}.tf-st button:disabled{opacity:.35}.tf-st b{min-width:2.1em;font:600 clamp(50px,15cqmin,78px)/1 var(--serif);text-align:center;font-variant-numeric:lining-nums}',
    '.tf-go{display:flex;gap:10px;width:100%}.tf-go button{all:unset;box-sizing:border-box;cursor:pointer;flex:1 1 0;min-height:clamp(58px,9cqh,74px);padding:6px 10px;border-radius:19px;background:var(--me);color:#fff;box-shadow:0 5px 0 var(--med),0 7px 0 var(--sh);font:600 clamp(19px,5.4cqmin,27px)/1.15 var(--serif);text-align:center;display:flex;align-items:center;justify-content:center;font-variant-numeric:lining-nums}.tf-go button.sh{background:var(--gold);color:#2B1E22;box-shadow:0 5px 0 #A97C17,0 7px 0 var(--sh)}.tf-go button:active{transform:translateY(4px)}.tf-go button:disabled{opacity:.4}',
    '.tf-pt{width:min(240px,64cqw);height:7px;border-radius:4px;background:var(--sh);overflow:hidden}.tf-pt i{display:block;height:100%;background:var(--gold);transform-origin:0 50%}',
    '.tf-cd{width:clamp(74px,22cqmin,120px);height:clamp(74px,22cqmin,120px);border-radius:50%;background:var(--cream);color:var(--ar);font:600 clamp(40px,12cqmin,66px)/clamp(74px,22cqmin,120px) var(--serif);text-align:center;font-variant-numeric:lining-nums}',
    /* předvádění */
    '.tf-w{position:absolute;inset:0;display:flex;flex-direction:column;gap:8px}.tf-hd{flex:none;display:flex;align-items:flex-end;justify-content:space-between;gap:10px;padding:2px 6px 0}.tf-hd .q{font-size:15px;line-height:1.25;color:var(--dim)}.tf-hd .n{flex:none;font:600 34px/1 var(--serif);font-variant-numeric:lining-nums;white-space:nowrap}.tf-hd .n small{font-size:.6em;opacity:.7}.tf-hd .n.ok{color:#8FE0AE}',
    '.tf-tm{flex:none;height:8px;border-radius:4px;background:var(--sh);overflow:hidden;margin:0 4px}.tf-tm i{display:block;height:100%;background:var(--gold);transform-origin:0 50%}.tf-tm.urg i{background:#EF6A55}',
    '.tf-b{flex:1 1 0;min-height:0;position:relative;container-type:size;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:clamp(8px,2cqh,18px);touch-action:none}',
    '.tf-tap{all:unset;box-sizing:border-box;cursor:pointer;touch-action:none;width:min(88cqw,82cqh);height:min(88cqw,82cqh);border-radius:50%;background:#D4567A;box-shadow:0 14px 0 #8F2F4C;color:#fff;font:600 clamp(60px,26cqmin,150px)/min(88cqw,82cqh) var(--serif);text-align:center;font-variant-numeric:lining-nums}.tf-tap.dn{transform:translateY(8px);box-shadow:0 6px 0 #8F2F4C}',
    '.tf-in{flex:none;width:100%;max-width:560px;height:54px;border-radius:14px;background:var(--sh);display:flex;align-items:center;justify-content:center;font:600 27px/1 var(--serif);text-transform:uppercase;letter-spacing:.03em;overflow:hidden;white-space:nowrap}.tf-in.empty{font:500 15px/1 var(--sans);text-transform:none;letter-spacing:0;color:var(--dim)}.tf-in.num{font-variant-numeric:lining-nums;letter-spacing:.12em;max-width:380px}',
    '.kbd .tf-in{height:46px}.kbd .tf-b{gap:6px}.kbd .tf-w{gap:5px}.tf-ws{flex:1 1 0;min-height:0;width:100%;max-width:640px;display:flex;flex-wrap:wrap;gap:6px;justify-content:center;align-content:flex-end;overflow:hidden}.tf-ws span{padding:5px 11px;border-radius:12px;background:var(--ar2);font-size:16px;font-weight:600}.tf-ws.mid{align-content:center}.tf-say{flex:none;min-height:21px;font-size:15px;color:#FFC9A8;text-align:center}',
    '.tf-big{font:600 clamp(48px,17cqmin,110px)/1.1 var(--serif);text-align:center;font-variant-numeric:lining-nums}.tf-num{display:flex;flex-wrap:wrap;justify-content:center;gap:4px 22px;font:600 clamp(36px,12.5cqw,84px)/1.15 var(--serif);font-variant-numeric:lining-nums tabular-nums;letter-spacing:.06em;max-width:92cqw}',
    '.tf-sv{display:block;width:min(100cqw,calc(100cqh*.769));height:min(100cqh,calc(100cqw*1.3));border-radius:20px;touch-action:none;box-shadow:0 5px 0 var(--sh)}',
    '.tf-pads{display:grid;grid-template-columns:1fr 1fr;gap:12px;width:min(94cqw,calc(100cqh - 50px));height:min(94cqw,calc(100cqh - 50px))}.tf-pad{all:unset;cursor:pointer;border-radius:24px;opacity:.42;touch-action:none;box-shadow:inset 0 -8px 0 rgba(0,0,0,.22)}.tf-pad.on{opacity:1;box-shadow:0 0 0 6px #fff,inset 0 -8px 0 rgba(0,0,0,.14)}.tf-ask .tf-pad{opacity:.86}.tf-ask .tf-pad.on{opacity:1}',
    /* divák */
    '.tf-vw{text-align:center}.tf-vw .c{font:600 clamp(84px,34cqmin,200px)/1 var(--serif);font-variant-numeric:lining-nums}.tf-vw .c small{font-size:.38em;opacity:.65}.tf-tease{all:unset;box-sizing:border-box;cursor:pointer;flex:none;min-height:54px;padding:0 24px;border-radius:18px;background:var(--ar2);color:var(--cream);font-size:17px;font-weight:600;display:flex;align-items:center;gap:8px;box-shadow:0 4px 0 var(--sh)}.tf-tease:active{transform:translateY(3px)}.tf-tease:disabled{opacity:.4}',
    '.tf-fly{position:absolute;z-index:7;font-size:min(34vw,180px);line-height:1;pointer-events:none;left:0;top:20%}'
  ].join('\n');

  /* ---------- hřiště úkolů ---------- P[k](box, q, n, c) → { frame(t), force(), off() }; c.count(x, text), c.done(x, text) */
  var P = Z.play = {};
  function press(e, fn) { e.addEventListener('pointerdown', function (ev) { if (ev.button > 0) return; ev.preventDefault(); fn(ev); }); }
  P.tuky = function (box, q, n, c) {
    var x = 0, b = c.el('button', { class: 'tf-tap', 'aria-label': 'ťukej', text: '0' }); box.appendChild(b);
    press(box, function () { if (c.t() < 0) return; x++; b.textContent = String(x); b.classList.add('dn'); clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('dn'); }, 45); c.count(x); });
    return { force: function () { return x; } };
  };
  function writer(box, n, c, test, ph) {
    var got = [], buf = '', ws = c.el('div', 'tf-ws'), say = c.el('div', { class: 'tf-say', role: 'status' }), inp = c.el('div', { class: 'tf-in empty', text: ph });
    function show() { inp.className = 'tf-in' + (buf ? '' : ' empty'); inp.textContent = buf || ph; }
    var kb = R.keyboard(c.el, { key: function (ch) { if (buf.length < 24 && !(ch === ' ' && !buf)) buf += ch; say.textContent = ''; show(); }, back: function () { buf = buf.slice(0, -1); show(); }, enter: function () {
      var t = buf.trim(); if (!t) return; buf = ''; var r = test(t, got); show();
      if (r.no) { say.textContent = r.no; c.haptic(25); R.anim(inp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 }); return; }
      got.push(r); var w = c.el('span', null, r.t); ws.appendChild(w); R.anim(w, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 160 }); while (ws.scrollHeight > ws.clientHeight + 4 && ws.children.length > 1) ws.firstChild.remove(); c.haptic(8); c.count(got.length, r.t);
    } }, { go: 'Zapsat' });
    box.appendChild(ws); box.appendChild(say); box.appendChild(inp); box.appendChild(kb);
    return { force: function () { return got.length; }, note: function () { return got.map(function (g) { return g.t; }).join(', '); }, off: kb._off };
  }
  /* slovník hry Slova; stáhne se jednou, drží se jen slova na dané písmeno */
  var DICT = null, DL = {};
  Z.dict = function (L) { if (DL[L]) return Promise.resolve(DL[L]); DICT = DICT || fetch('hry-slova-slovnik.txt').then(function (r) { if (!r.ok) throw 0; return r.text(); }); return DICT.then(function (t) { var o = {}, l = L.toLowerCase(); t.split('\n').forEach(function (w) { var y = R.norm(w); if (y[0] === l && y.length >= 3) o[y] = 1; }); DL[L] = o; return o; }, function () { DICT = null; return null; }); };
  P.slova = function (box, q, n, c) {
    var L = c.it.a.toLowerCase();
    return writer(box, n, c, function (t, got) {
      var y = R.norm(t).replace(/ /g, ''), d = DL[c.it.a]; if (y[0] !== L) return { no: 'Musí začínat na ' + c.it.a }; if (y.length < 3) return { no: 'Aspoň tři písmena' };
      if (d && !d[y]) return { no: '„' + t + '“ neznám' }; var s = got.filter(function (g) { return M.slova.same(g.y, y); })[0]; if (s) return { no: s.y === y ? 'To už tu je' : 'Moc podobné slovu ' + s.t }; return { y: y, t: t };
    }, 'Slova na ' + c.it.a);
  };
  P.vyjmenuj = function (box, q, n, c) {
    return writer(box, n, c, function (t, got) { var i = C.vyj(c.it.a, t); if (i < 0) return { no: '„' + t + '“ neuznávám' }; if (got.some(function (g) { return g.y === i; })) return { no: 'To už tu je' }; return { y: i, t: C.CAT[c.it.a].l[i][0] }; }, 'Piš a potvrzuj');
  };
  P.cisla = function (box, q, n, c) {
    var x = 0, show = M.cisla.show(n), mode = 'look', num = c.el('div', 'tf-num'), g; for (g = 0; g < n; g += 3) num.appendChild(c.el('span', null, q.slice(g, Math.min(n, g + 3)).join(''))); var say = c.el('div', 'tr-sm', 'Zapamatuj si je'), inp, kb; box.appendChild(say); box.appendChild(num);
    function ask() {
      mode = 'ask'; box.textContent = ''; box.setAttribute('data-mode', 'ask'); inp = c.el('div', { class: 'tf-in num empty', text: 'Teď je napiš popořadě' });
      kb = R.keyboard(c.el, { key: function (ch) { if (mode !== 'ask') return; if (+ch !== q[x]) { mode = 'end'; inp.className = 'tf-in num'; inp.textContent = (x ? q.slice(Math.max(0, x - 8), x).join('') : '') + ' ✗ ' + q[x]; c.haptic(40); c.done(x); return; } x++; inp.className = 'tf-in num'; inp.textContent = q.slice(Math.max(0, x - 12), x).join(''); c.haptic(8); c.count(x); }, back: function () {}, enter: function () {} }, { num: 1 }); box.appendChild(inp); box.appendChild(kb);
    }
    return { frame: function (t) { if (mode === 'look' && t >= show) ask(); }, force: function () { return x; }, off: function () { if (kb) kb._off(); } };
  };
  P.pocty = function (box, q, n, c) {
    var x = 0, i = 0, buf = '', ex = c.el('div', 'tf-big'), inp = c.el('div', 'tf-in num'); function next() { ex.textContent = q[i][0]; buf = ''; inp.textContent = '?'; } next();
    var kb = R.keyboard(c.el, { key: function (ch) { buf += ch; inp.textContent = buf; var w = String(q[i][1]); if (buf === w) { x++; i++; c.haptic(8); c.count(x, ''); next(); } else if (buf.length >= w.length) { c.haptic(25); buf = ''; R.anim(inp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-8px)' }, { transform: 'translateX(7px)' }, { transform: 'none' }], { duration: 200 }); setTimeout(function () { if (!buf) inp.textContent = '?'; }, 180); } }, back: function () { buf = buf.slice(0, -1); inp.textContent = buf || '?'; }, enter: function () {} }, { num: 1 });
    box.appendChild(ex); box.appendChild(inp); box.appendChild(kb); return { force: function () { return x; }, off: kb._off, _a: function () { return String(q[i][1]); } };
  };
  function board(box, c, bg, g) { var d = document.createElement('div'); d.innerHTML = '<svg class="tf-sv" viewBox="0 0 100 130"><rect width="100" height="130" fill="' + bg + '"/>' + g + '</svg>'; var s = d.firstChild; box.appendChild(s); return { svg: s, q: function (z) { return s.querySelector(z); }, unit: function (e) { var b = s.getBoundingClientRect(); return [(e.clientX - b.left) / b.width * 100, (e.clientY - b.top) / b.height * 130]; }, px: function (x, y) { var b = s.getBoundingClientRect(); return [b.left + x * b.width / 100, b.top + y * b.height / 130]; } }; }
  function mv(e, x, y, m) { e.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ')' + (m || '')); }
  P.zong = function (box, q, n, c) {
    var s = M.zong.init(), W = board(box, c, '#8CC3E4', '<path d="M0 104q25-10 50 0t50 0v26H0z" fill="#6BA85A"/><path d="M0 116q25-8 50 0t50 0v14H0z" fill="#4F8E45"/><g class="b"><circle r="9" fill="#F2B632" stroke="#1C2136" stroke-width="1.600"/><path d="M-8 -3q8 5 16 0M0 -9v18" stroke="#1C2136" stroke-width="1.400" fill="none"/></g>'), b = W.q('.b'), fin = 0;
    press(box, function (e) { M.zong.step(s, c.t()); var u = W.unit(e); if (M.zong.tap(s, u[0], u[1])) { c.haptic(10); c.count(s.n); } });
    return { frame: function (t) { M.zong.step(s, t); mv(b, s.x, s.y, ' rotate(' + (s.x * 9).toFixed(0) + ')'); if (s.dead && !fin) { fin = 1; c.haptic(40); c.done(s.n); } }, force: function () { return s.n; }, _s: s, _b: W };
  };
  P.bubliny = function (box, q, n, c) {
    var s = M.bubliny.init(), g = ''; for (var i = 0; i < 5; i++) g += '<g class="b"><circle r="9.500" fill="#A9D8F2" fill-opacity=".85" stroke="#fff" stroke-width="1.500"/><path d="M-6 -2q1-4 5-5" stroke="#fff" stroke-width="2" fill="none" stroke-linecap="round"/></g>'; var W = board(box, c, '#34588C', g + '<g class="fx"></g>'), bs = W.svg.querySelectorAll('.b'), fx = W.q('.fx');
    press(box, function (e) { var t = c.t(), u = W.unit(e), k = M.bubliny.tap(q, s, u[0], u[1], t); if (k === -2) return; fx.insertAdjacentHTML('beforeend', k >= 0 ? '<circle cx="' + u[0].toFixed(1) + '" cy="' + u[1].toFixed(1) + '" r="10" fill="none" stroke="#fff" stroke-width="2.500" stroke-dasharray="4 5"/>' : '<path d="M-3 -3L3 3M3 -3L-3 3" transform="translate(' + u[0].toFixed(1) + ' ' + u[1].toFixed(1) + ')" stroke="#F2A0A0" stroke-width="2"/>'); var f = fx.lastChild; setTimeout(function () { f.remove(); }, 190); if (k >= 0) { c.haptic(8); c.count(s.n); } });
    return { frame: function (t) { for (var i = 0; i < 5; i++) { var p = M.bubliny.pos(q, s, i, t); if (!p) bs[i].style.display = 'none'; else { bs[i].style.display = ''; mv(bs[i], p[0], p[1], ' scale(' + Math.min(1, (t - s.s[i].b) / 140 + 0.2).toFixed(2) + ')'); } } }, force: function () { return s.n; }, _s: s, _b: W };
  };
  P.drz = function (box, q, n, c) {
    var D = M.drz, W = board(box, c, '#3A4A44', '<circle class="a" r="15" fill="#8FE0AE" fill-opacity=".25" stroke="#8FE0AE" stroke-width="1.200"/><circle class="d" r="6.500" fill="#8FE0AE"/><text class="h" x="50" y="22" text-anchor="middle" font-size="7.500" font-weight="600" fill="#fff">Polož prst na bod a drž</text>'), a = W.q('.a'), d = W.q('.d'), h = W.q('.h'), id = null, f = null, t0 = 0, bad = 0, on = false, x = 0, fin = 0;
    function pos(t) { return D.at(q, on ? t - t0 : 0); }
    function end() { if (fin) return; fin = 1; c.haptic(40); a.setAttribute('stroke', '#EF6A55'); d.setAttribute('fill', '#EF6A55'); c.done(x); }
    box.addEventListener('pointerdown', function (e) { if (e.button > 0 || id !== null) return; e.preventDefault(); var u = W.unit(e), p = pos(c.t()); if (!on && Math.hypot(u[0] - p[0], u[1] - p[1]) > D.R) return; id = e.pointerId; try { box.setPointerCapture(id); } catch (z) {} f = u; if (!on) { on = true; t0 = c.t(); h.style.display = 'none'; c.haptic(12); } });
    box.addEventListener('pointermove', function (e) { if (e.pointerId === id) f = W.unit(e); }); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (z) { box.addEventListener(z, function (e) { if (e.pointerId === id) { id = null; f = null; } }); });
    return { frame: function (t) {
      if (fin) return; var p = pos(t); mv(a, p[0], p[1]); mv(d, p[0], p[1]); if (!on) { if (t > D.WAIT) end(); return; }
      if (f && Math.hypot(f[0] - p[0], f[1] - p[1]) <= D.R) bad = 0; else { if (!bad) bad = t; if (t - bad > D.SLIP) { end(); return; } }
      a.setAttribute('stroke', bad ? '#EF6A55' : '#8FE0AE'); var y = Math.floor((t - t0) / 1000); if (y > x) { x = y; c.count(x); }
    }, force: function () { return x; }, _p: function () { return W.px.apply(null, pos(c.t())); } };
  };
  P.poradi = function (box, q, n, c) {
    var x = 0, mode = 'look', say = c.el('div', 'tr-sm', 'Dívej se'), g = c.el('div', 'tf-pads'), last = -1, pads = PAL.map(function (p, i) { var b = c.el('button', { class: 'tf-pad', style: 'background:' + p, 'data-i': String(i), 'aria-label': ['červená', 'žlutá', 'zelená', 'modrá'][i] }); g.appendChild(b); press(b, function () { if (mode !== 'ask') return; lit(i, 170); if (i !== q[x]) { mode = 'end'; c.haptic(40); say.textContent = 'Vedle!'; setTimeout(function () { lit(q[x], 700); }, 220); c.done(x); return; } x++; c.haptic(8); c.count(x); }); return b; });
    function lit(i, ms) { var b = pads[i]; b.classList.remove('on'); void b.offsetWidth; b.classList.add('on'); clearTimeout(b._t); b._t = setTimeout(function () { b.classList.remove('on'); }, ms); }
    box.appendChild(say); box.appendChild(g);
    return { frame: function (t) { if (mode !== 'look') return; var k = Math.floor((t - 700) / M.poradi.ON); if (k > last && k >= 0) { last = k; if (k < n) lit(q[k], M.poradi.ON - 150); else { mode = 'ask'; box.classList.add('tf-ask'); box.setAttribute('data-mode', 'ask'); say.textContent = 'Teď ty'; } } }, force: function () { return x; } };
  };

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, KEY = 'tuk:troufas:r:' + view.id, dots, val = null, valK = '', cur = null, vw = null, sentT = 0, trail = 0, raf = 0, resAt = 0, teased = 0, seenR = {};
    /* cur = { key, i, tr, t0, D, n, base, inst, x, res, s } — moje předvádění */
    function keyOf(E) { return E.p.i + '.' + (E.tr || 0); }
    function saveCur() { R.ls(KEY, JSON.stringify({ k: cur.key, x: cur.x, r: cur.res, s: cur.s || '' })); }
    function push(txt) { if (!cur) return; cur.q = cur.q || []; if (txt) cur.q.push(txt); var t = Date.now(); clearTimeout(trail); if (t - sentT >= 90) { sentT = t; X.send('tp', { k: cur.key, x: cur.x, w: cur.q.splice(0), d: cur.res !== null ? 1 : 0 }); } else trail = setTimeout(push, 95 - (t - sentT)); }
    function amount(E, n) { return C.amount(E.l[E.p.i], n); }
    function label(it) { return it.k === 'slova' ? 'Slova na ' + it.a : K[it.k].name; }
    function finish(x) {
      if (!cur || cur.res !== null) return; cur.res = Math.max(cur.x, x || 0); cur.x = cur.res; if (cur.inst && cur.inst.note) cur.s = cur.inst.note(); saveCur(); push();
      var c = cur; setTimeout(function () { if (cur === c && c.inst) { if (c.inst.off) c.inst.off(); c.inst = null; } }, 900); sendRes();
    }
    function sendRes() { if (!cur || cur.res === null || Date.now() - resAt < 1200) return; if (perf() - (cur.fin || (cur.fin = perf())) < 0) return; resAt = Date.now(); X.act({ t: 'res', i: cur.i, tr: cur.tr, x: cur.res, s: cur.s || '' }).then(function () { X.paint(); }); }
    function perf() { return performance.now(); }
    function head(E) {
      var it = E.l[E.p.i], n = el('div', { class: 'n', 'data-n': '' }), i = el('i'), tm = el('div', 'tf-tm', [i]);
      return { n: n, i: i, tm: tm, kids: [el('div', 'tf-hd', [el('div', 'q', label(it) + ' · ' + (E.p.w === me ? 'slíbil' + X.a_(me) + ' jsi ' : X.names[E.p.w] + ' slíbil' + X.a_(E.p.w) + ' ') + amount(E, E.p.n)), n]), tm] };
    }
    function setN(h, x, n) { var t = x + '|' + n; if (h.v === t) return; h.v = t; h.n.textContent = String(x); h.n.appendChild(el('small', null, ' z ' + n)); h.n.classList.toggle('ok', x >= n); }
    function begin(E) {
      var it = E.l[E.p.i], box = el('div', { class: 'tf-b', 'data-task': it.k }), h = head(E), k = cur.key; cur.h = h; X.play.textContent = ''; X.play.appendChild(el('div', 'tf-w', h.kids.concat([box]))); setN(h, cur.x, cur.n); X.haptic(18);
      function live() { return cur && cur.key === k && cur.res === null; }
      cur.inst = P[it.k](box, C.content(E, E.p.i), E.p.n, { el: el, it: it, haptic: X.haptic, t: function () { return perf() - cur.base; },
        count: function (x, txt) { if (!live()) return; cur.x = x; setN(h, x, cur.n); if (x === cur.n) { X.haptic(50); R.anim(h.n, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 350 }); } push(txt); saveCur(); if (x >= cur.n) finish(x); }, done: function (x) { if (live()) finish(x); } });
      box.addEventListener('pointerdown', function (e) { if (cur && cur.res !== null) { e.stopPropagation(); } }, true); Z._inst = cur.inst;
    }
    function frame() {
      raf = 0; var E = X.E(); if (!E || E.p.k !== 'play') return; var t = X.now() - E.p.t0, D = K[E.l[E.p.i].k].dur(E.p.n), h = null;
      if (t < 0) { var cd = X.ov.querySelector('.tf-cd'), s = String(Math.max(1, Math.min(3, Math.ceil(-t / 1000)))); if (cd && cd.textContent !== s) { cd.textContent = s; X.haptic(8); R.anim(cd, [{ transform: 'scale(1.3)' }, { transform: 'scale(1)' }], { duration: 240 }); } }
      else if (cur && cur.key === keyOf(E)) {
        if (!cur.on) { cur.on = true; cur.base = perf() - t; X.paint(); if (cur.res === null && cur.x === null) { cur.x = 0; saveCur(); begin(E); } else if (cur.res === null) finish(cur.x); }
        if (cur.inst) { if (Math.abs(perf() - cur.base - t) > 450) cur.base = perf() - t; if (cur.res === null) { var lt = perf() - cur.base; if (lt >= cur.D) finish(cur.inst.force()); else if (cur.inst.frame) { try { cur.inst.frame(lt); } catch (e) { console.error(e); } } } } h = cur.h;
      } else if (vw) h = vw.h;
      if (h && !(cur && cur.res !== null) && !(vw && vw.end)) { var u = Math.max(0, 1 - t / D); h.i.style.transform = 'scaleX(' + u.toFixed(4) + ')'; h.tm.classList.toggle('urg', u * D < 4000); }
      raf = requestAnimationFrame(frame);
    }
    /* ---------- divák ---------- */
    function watch(E) {
      var it = E.l[E.p.i], h = head(E), c = el('div', 'c', '0'), ws = el('div', 'tf-ws mid'), tease = el('button', { class: 'tf-tease', 'data-act': 'tease', onclick: function () { if (teased >= 3) return; teased++; X.send('tz', { n: teased }); X.haptic(12); tl(); } });
      function tl() { tease.textContent = teased >= 3 ? 'Víc už ne' : '😜 Rozhodit ' + X.gen[ot] + ' (' + (3 - teased) + ')'; tease.disabled = teased >= 3; } teased = 0; tl();
      vw = { key: keyOf(E), h: h, c: c, ws: ws, x: 0, end: false }; X.play.textContent = '';
      X.play.appendChild(el('div', 'tf-w', h.kids.concat([el('div', { class: 'tf-b', 'data-view': it.k }, [it.k === 'slova' || it.k === 'vyjmenuj' ? null : X.svg(ic(IC[it.k]), 'tf-ic'), el('div', 'tf-vw', [c, el('div', 'tr-sm', X.names[ot] + ' předvádí')]), it.k === 'slova' || it.k === 'vyjmenuj' ? ws : null, tease])])));
      seeN(E, 0);
    }
    function seeN(E, x) { vw.x = x; setN(vw.h, x, E.p.n); vw.c.textContent = String(x); vw.c.appendChild(el('small', null, ' z ' + E.p.n)); }
    function msg(m) {
      var E = X.E(); if (!E || E.p.k !== 'play') return;
      if (m.e === 'tz') { if (E.p.w === me && cur && cur.res === null && cur.on) fly(m.n); return; }
      if (m.e === 'tp' && vw && m.k === vw.key) { if (typeof m.x === 'number' && m.x !== vw.x) { seeN(E, m.x); R.anim(vw.c, [{ transform: 'scale(1.18)' }, { transform: 'none' }], { duration: 160 }); if (m.x === E.p.n) X.haptic(40); } (m.w || []).forEach(function (w) { vw.ws.appendChild(el('span', null, String(w).slice(0, 30))); while (vw.ws.children.length > 24) vw.ws.firstChild.remove(); }); if (m.d) vw.end = true; }
    }
    function fly(n) { var f = el('div', { class: 'tf-fly', 'aria-hidden': 'true', text: ['😜', '🤪', '🙈'][(n - 1) % 3] }), w = X.arena.clientWidth; X.arena.appendChild(f); X.haptic(25); if (!R.anim(f, [{ transform: 'translateX(' + -w * 0.5 + 'px) rotate(-20deg)' }, { transform: 'translateX(' + w * 0.25 + 'px) rotate(10deg)', offset: 0.5 }, { transform: 'translateX(' + w * 1.1 + 'px) rotate(35deg)' }], { duration: 1300, easing: 'linear' })) f.style.left = '30%'; setTimeout(function () { f.remove(); }, 1300); }

    /* ---------- přihazování ---------- */
    function bids(E) { var b = E.p.b; return el('div', { class: 'tf-bids', 'data-bids': String(b.length) }, b.length ? b.slice(-5).map(function (x) { return el('span', x[0], (x[0] === me ? 'Ty: ' : X.names[x[0]] + ': ') + x[1]); }) : [el('em', null, E.p.who === me ? 'Začínáš. Kolik zvládneš?' : 'Začíná ' + X.names[E.p.who])]); }
    function bidCard(E) {
      var p = E.p, it = E.l[p.i], k = K[it.k], mine = p.who === me, bar = el('div', 'tf-pt', [el('i')]), a = [el('div', 'tr-tag', 'Kolo ' + (p.i + 1)), X.svg(ic(IC[it.k]), 'tf-ic'), el('h3', { class: 'tf-q', 'data-q': it.k, text: k.q(it.a) }), el('div', 'tr-sm', k.how), bids(E)];
      if (mine) {
        var lo = C.low(E), hi = C.top(it), key = keyOf(E) + '|' + p.b.length; if (valK !== key) { valK = key; val = p.b.length ? lo : Math.max(lo, k.start); }
        var n = el('b', { 'data-val': '' }), dn = el('button', { type: 'button', 'aria-label': 'méně', 'data-act': 'dn', text: '−', onclick: function () { val = Math.max(lo, val - k.step); sync(); } }), up = el('button', { type: 'button', 'aria-label': 'víc', 'data-act': 'up', text: '+', onclick: function () { val = Math.min(hi, val + k.step); sync(); } });
        var go = el('button', { type: 'button', 'data-act': 'bid', onclick: function () { X.userAct({ t: 'bid', i: p.i, n: val }); } }); function sync() { n.textContent = String(val); go.textContent = 'Dám ' + val; dn.disabled = val <= lo; up.disabled = val >= hi; } sync();
        a.push(el('div', 'tf-st', [dn, n, up]), el('div', 'tf-go', [go, p.b.length ? el('button', { type: 'button', class: 'sh', 'data-act': 'show', text: 'Ukaž!', onclick: function () { X.userAct({ t: 'show', i: p.i, b: p.b.length }); } }) : null]));
        if (p.b.length) a.push(el('div', 'tr-sm', '„Ukaž!“ znamená, že ' + X.names[ot] + ' musí předvést ' + amount(E, C.last(p)[1]) + '.'));
      } else a.push(el('div', 'tr-sm', X.names[p.who] + (p.b.length ? ' se rozhoduje, jestli přihodí.' : ' vymýšlí první nabídku.')));
      a.push(bar); return X.box(a, p.b.length ? '' : ' pop');
    }

    var g = {
      id: 'troufas', VER: C.VER, act: C.act, eff: C.eff, score: C.score, css: CSS, mark: mark, memo: Z.memo, text: 'Přihazujete, kolik toho zvládnete. Kdo to přežene, dá bod druhému.',
      busyPhase: function (k) { return k === 'bid' || k === 'play' || k === 'res'; },
      init: function (x) { X = x; el = x.el; dots = el('div', 'tf-dots'); x.mid.appendChild(dots); }, msg: msg, joined: function () { if (cur && cur.on) push(); },
      paint: function (E, k, n, x) {
        var p = E.p, sc = C.score(E), dk = sc.teri + ':' + sc.miki; if (dots._k !== dk) { dots._k = dk; dots.textContent = ''; for (var i = C.WIN - 1; i >= 0; i--) dots.appendChild(el('i', i < sc.teri ? 'teri' : '')); dots.appendChild(el('span', null, 'do 4')); for (i = 0; i < C.WIN; i++) dots.appendChild(el('i', i < sc.miki ? 'miki' : '')); }
        if (k !== 'play') { if (cur) { if (cur.inst && cur.inst.off) cur.inst.off(); cur = null; } if (vw) vw = null; if (k !== 'play' && x.play.firstChild) x.play.textContent = ''; }
        if (k === 'bid') {
          x.show(false); x.card(['bid', keyOf(E), p.who, p.b.length].join('|'), function () { return bidCard(E); });
          var b = x.ov.querySelector('.tf-pt i'); if (b) b.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (p.t0 + T.BID - n) / T.BID)).toFixed(3) + ')';
          var it = E.l[p.i]; if (it.k === 'slova') Z.dict(it.a); if (!seenR[p.i]) { seenR[p.i] = 1; Z.memo.add(me, it.a ? [it.k, it.k + ':' + it.a] : [it.k], x.api); }
        } else if (k === 'play') {
          var key = keyOf(E), t = E.l[p.i];
          if (p.w === me && (!cur || cur.key !== key)) { var sv = R.lj(KEY); sv = sv && sv.k === key ? sv : {}; cur = { key: key, i: p.i, tr: E.tr || 0, n: p.n, D: K[t.k].dur(p.n), x: sv.x === undefined ? null : sv.x, res: sv.r === undefined ? null : sv.r, s: sv.s || '', inst: null, on: false }; }
          if (p.w !== me && (!vw || vw.key !== key)) { watch(E); }
          var pl = n >= p.t0; if (!pl) x.card('go|' + key, function () { return x.box([el('div', 'tr-tag', K[t.k].name), x.svg(ic(IC[t.k]), 'tf-ic'), el('h3', { class: 'tf-q', 'data-go': p.w, text: p.w === me ? 'Ukaž, že dáš ' + amount(E, p.n) + '!' : x.names[p.w] + ' musí dát ' + amount(E, p.n) }), el('p', null, p.w === me ? (t.a && t.k === 'vyjmenuj' ? C.CAT[t.a].q + '.' : k_(t)) : 'Dívej se. Třikrát můžeš zkusit ' + x.gen[p.w] + ' rozhodit.'), el('div', 'tf-cd', '3'), p.w === me && G.TukKb && /^(slova|vyjmenuj|pocty)$/.test(t.k) ? (G.TukKb.want(null, t.k === 'pocty'), G.TukKb.pill('Připravit klávesnici')) : null], ' pop'); });
          else x.card(null); x.show(pl); if (!raf) raf = requestAnimationFrame(frame);
        } else if (k === 'res') {
          x.show(false); var l = E.log[p.i], w = l.ok ? l.w : R.other(l.w);
          var nw = x.card('res|' + p.i, function () { return x.box([el('div', 'tr-tag', label(E.l[p.i])), el('h3', { 'data-win': w, text: l.ok ? x.names[l.w] + ' to dal' + x.a_(l.w) + '!' : x.names[l.w] + ' to nedal' + x.a_(l.w) }), el('div', 'tf-big', [String(l.x), el('small', { style: 'font-size:.45em;opacity:.65' }, ' z ' + l.n)]), l.s ? el('div', 'tr-sm', l.s) : null, el('div', 'kr-plus', [el('span', { style: 'display:inline-block;padding:9px 18px;border-radius:17px;font:600 20px/1.1 var(--serif);color:#fff;background:' + (w === 'teri' ? '#BE4668' : '#3F6C8F'), text: 'Bod má ' + x.names[w] })])], ' pop'); });
          if (nw) x.haptic(w === me ? 35 : 14);
        }
      },
      tick: function (E) { if (E.p.k === 'play' && cur && cur.key === keyOf(E)) { if (cur.on && cur.res === null && cur.inst && X.now() - E.p.t0 >= cur.D) finish(cur.inst.force()); if (cur.res !== null) sendRes(); else if (X.once('tp', 1000) && cur.on) push(); } },
      head: function (E) { return E.p.why === 'konec' ? 'Hra ukončena' : null; },
      done: function (E, x) { return [el('div', { style: 'display:flex;flex-direction:column;gap:7px;width:100%;max-width:460px' }, E.log.map(function (l, i) { var w = l.ok ? l.w : R.other(l.w); return el('div', { style: 'display:flex;align-items:center;gap:10px;padding:8px 13px;border-radius:14px;background:var(--ar2);font-size:15px;text-align:left' }, [el('span', { style: 'flex:none;width:12px;height:12px;border-radius:50%;background:' + (w === 'teri' ? '#D4607F' : '#5B93BD') }), el('span', { style: 'flex:1 1 0;min-width:0' }, label(E.l[i])), el('span', { style: 'color:var(--dim)' }, x.names[l.w] + ' ' + l.x + ' z ' + l.n + (l.ok ? ' ✓' : ' ✗'))]); }))]; },
      destroy: function () { cancelAnimationFrame(raf); clearTimeout(trail); if (cur && cur.inst && cur.inst.off) cur.inst.off(); }
    };
    function k_(t) { return K[t.k].how; }
    var o = R.mount(stage, api, view, g); o._cur = function () { return cur; }; return o;
  };
  var RULES = 'Ukáže se úkol, třeba „Kolik slov na K napíšeš za 40 vteřin?“. Střídavě přihazujete, kolik zvládnete.\nKdyž druhému nevěříš, řekni „Ukaž!“ a on to musí naživo předvést.\nZvládne, co slíbil: bod má on. Nezvládne: bod máš ty.\nHraje se na čtyři body, remíza není. Kdo předvádí, toho můžeš třikrát zkusit rozhodit.\nKdyž na nabídku 25 vteřin nikdo neodpoví, bere se to jako „Ukaž!“.';
  if (G.TukGames) G.TukGames.register({
    id: 'troufas', name: 'Troufneš si?', icon: '😏', live: true,
    blurb: 'Naživo: přihazuj, co zvládneš, a pak to ukaž.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, Z.memo.get(c.me)); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Troufneš si?', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
