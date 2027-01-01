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

/* Na stejné vlně — dvojice pólů „vlevo|vpravo". Stav hry drží jen čísla řádků, proto nové dvojice přidávej jen na konec seznamu
   (obecné do OB, osobní do MY; osobní mají čísla od 1000). */
(function (G) {
  'use strict';
  var Z = G.TukVLNA = G.TukVLNA || {};
  var OB = [
    'studené|horké', 'tiché|hlasité', 'malinké|obrovské', 'pomalé|rychlé', 'měkké|tvrdé', 'lehké jako pírko|těžké jako slon', 'hladké|pichlavé', 'sladké|slané', 'suché|mokré', 'kulaté|hranaté',
    'voní|smrdí', 'roztomilé|děsivé', 'nuda|napětí', 'trapné|frajerské', 'zbytečnost|nutnost', 'pro děti|pro dospělé', 'levné|drahé', 'z pravěku|z budoucnosti', 'obyčejné|vzácné', 'jednoduché|složité',
    'čisté|špinavé', 'křehké|nerozbitné', 'ošklivé|krásné', 'smutné|veselé', 'k snídani|k večeři', 'na léto|na zimu', 'brzo ráno|pozdě v noci', 'městské|vesnické', 'dělá se doma|dělá se venku', 'typicky kočičí|typicky psí',
    'patří na zem|patří do vzduchu', 'pod hladinu|do vesmíru', 'pro samotáře|pro velkou partu', 'pro miminko|pro dědečka', 'hloupý nápad|geniální nápad', 'neškodné|nebezpečné', 'klidné|divoké', 'poctivá práce|podfuk', 'romantické|praktické', 'nenápadné|do očí bijící',
    'matné|lesklé', 'stydlivé|drzé', 'líné|pracovité', 'skromné|namyšlené', 'na chvilku|na celý život', 'trvá vteřinu|trvá věčnost', 'vyrobené ručně|vyrobené strojem', 'přírodní|umělé', 'přeceňované|nedoceněné', 'nechutné|lahodné',
    'malá svačinka|velká hostina', 'jí se rukama|jí se příborem', 'předkrm|dezert', 'na pizzu nepatří|na pizzu patří', 'jemné|pálivé', 'do hrnku|do skleničky', 'lepší studené|lepší teplé', 'lepší čerstvé|lepší odleželé', 'na jedno kousnutí|na celý týden', 'v tepláčkách|v obleku',
    'na pláž|na ples', 'dárek z nouze|dárek snů', 'lichotka|urážka', 'bílá lež|velké tajemství', 'malý přešlap|obří průšvih', 'na pokárání|na medaili', 'zvládne každý|zvládne jen profík', 'sport pro lenochy|sport pro blázny', 'procházka parkem|výstup na Everest', 'cíl na víkend|cesta snů',
    'dojdu pěšky|musím letadlem', 'stan v lese|luxusní hotel', 'turistická past|skrytý poklad', 'ukolébavka|metalový koncert', 'jen k poslechu|jen k tancování', 'film na usnutí|film na okraji sedačky', 'komedie|horor', 'béčkový film|filmová klasika', 'záporák|hrdina', 'vedlejší role|hlavní hvězda',
    'nikdo ho nezná|zná ho celý svět', 'pohádka|skutečnost', 'selský rozum|vysoká věda', 've škole k ničemu|ve škole důležité', 'práce za trest|práce snů', 'pondělí|pátek', 'povinnost|zábava', 'dobrý zvyk|hrozný zlozvyk', 'domácí mazlíček|divoká šelma', 'chytré zvíře|popletené zvíře',
    'do kabelky|do náklaďáku', 'má to každý|nemá to nikdo', 'rovnou vyhodit|schovat na památku', 'hračka|nářadí', 'na půdu|na výstavu', 'módní přešlap|vždycky slušivé', 'barva na ponožky|barva na celý pokoj', 'počasí na deku|počasí pod deku', 'jarní|podzimní', 'Vánoce|léto u moře',
    'schopnost k ničemu|superschopnost snů', 'na pustém ostrově k ničemu|na pustém ostrově záchrana', 'drobná radost|životní událost', 'k pousmání|k popukání', 'uspí|nakopne', 'uklidní|rozčílí', 'vydrží den|vydrží navždy', 'u stolu slušné|u stolu neslušné', 'řeknu šéfovi|řeknu jen kamarádovi', 'v tramvaji v pohodě|v tramvaji ostuda',
    'přijdu pozdě|přijdu hodinu předem', 'umím i poslepu|neumím ani s návodem', 'tajná vášeň|veřejná chlouba', 'rodinná oslava|divoký večírek', 'dělá nepořádek|uklízí', 'na očích|schované pod postelí', 'nosí smůlu|nosí štěstí', 'babská rada|ověřený fakt', 'mluví o tom všichni|nemluví o tom nikdo', 'do deště|na sluníčko',
    'dá se ukrást|musí se vydřít', 'sbírá prach|používám denně'
  ];
  var MY = [
    'spíš Teri|spíš Miki', 'na gauč|do hor', 'odpustím hned|pamatuju si to roky', 'doma to dělá Teri|doma to dělá Miki', 'víc to baví Teri|víc to baví Miki', 'v obchodě to vezme Teri|v obchodě to vezme Miki', 'Missi to miluje|Missi před tím uteče', 'jen pro Missi|jen pro lidi',
    'rande na gauči|rande ve velkém stylu', 'snídaně do postele|večeře ve městě', 'řeknu ti hned|překvapení k výročí', 'na první rande|na zlatou svatbu', 'k nám domů určitě|k nám domů nikdy', 'radši spolu|radši každý zvlášť', 'u nás pravidlo|u nás zakázané', 'tomu se smějeme|kvůli tomu se škorpíme',
    'stihneme to dnes|stihneme to v důchodu', 'zabalit na dovolenou|nechat doma', 'víkend ve dvou|víkend s celou partou', 'malá pusa|obří objetí', 'romantika podle Teri|romantika podle Mikiho', 'u toho usneme|u toho ani nedýcháme', 'připomíná mi tebe|to vůbec nejsi ty', 'umí líp Teri|umí líp Miki', 'drobnost pro radost|největší důkaz lásky'
  ];
  /* zlatá tu schválně není, patří jen čtyřce; barvy moře vlevo, uprostřed a vpravo; osobní mají Teri a Mikiho */
  var COL = [['#58B4E8', '#B79AD6', '#F26B4B'], ['#8E7BE6', '#D487C0', '#F0806A'], ['#35B8A2', '#8FA6DC', '#EE6590'], ['#4FB58A', '#5FA9D0', '#8478E0'], ['#67BF6B', '#6FB0D6', '#C878C4']], MYCOL = ['#E26C8C', '#A98CC6', '#5298CE'];
  function mk(s, id, col) { var a = s.split('|'); return { id: id, a: a[0], b: a[1], col: col, my: id >= 1000 }; }
  Z.data = OB.map(function (s, i) { return mk(s, i, COL[i % COL.length]); }).concat(MY.map(function (s, i) { return mk(s, 1000 + i, MYCOL); }));
})(typeof window !== 'undefined' ? window : globalThis);

/* Na stejné vlně — jádro společné hry. Osm kol, nápovědu dávají střídavě. Bez časomíry: kolo počká, dokud ho oba nedohrají.
   Fáze: invite → ready → [clue → guess → res]×8 → end → done. Čisté funkce (test: tvlna_unit.js). */
(function (G) {
  'use strict';
  var Z = G.TukVLNA = G.TukVLNA || {}, R = G.TukRoom;
  var T = { RES: 20000, RESMIN: 1200 }, N = 8, MAX = N * 4, LEN = 24, VER = 1, BAND = [4, 9, 15, 22];
  var P = Z.data, IX = {}; P.forEach(function (p) { IX[p.id] = p; });
  function giver(s, i) { return i % 2 ? R.other(s.first) : s.first; }
  function pts(t, x) { var d = Math.abs(t - x); for (var i = 0; i < 4; i++) if (d <= BAND[i]) return 4 - i; return 0; }
  /* 8 dvojic + 8 náhradních na výměnu; nejdřív ty, co ještě nebyly, pak nejdéle neviděné. V zápase jsou vždy dvě osobní. */
  function options(seed, seen) {
    var r = R.rng(R.hash(seed + ':vlna')), av = {}; (seen || []).forEach(function (x, i) { av[x] = i + 1; });
    function line(my) { var a = P.filter(function (p) { return p.my === my; }).map(function (p) { return p.id; }); R.shuffle(a, r); return a.sort(function (x, y) { return (av[x] || 0) - (av[y] || 0); }); }
    var ob = line(false), my = line(true), o = ob.splice(0, 6).concat(my.splice(0, 2)); R.shuffle(o, r);
    var tg = [], t; for (var i = 0; i < N; i++) { do t = R.int(r, 3, 97); while (i && Math.abs(t - tg[i - 1]) < 12); tg.push(t); }
    return { o: o, alt: ob.splice(0, 7).concat(my.splice(0, 1)), tg: tg };
  }
  function create(by, first, seen) { return { v: VER, by: by, first: first === 'miki' ? 'miki' : 'teri', seen: (seen || []).slice(-200), o: [], alt: [], tg: [], log: [], rk: {}, hb: {}, p: { k: 'invite' } }; }
  function total(s) { return s.log.reduce(function (a, l) { return a + pts(l.t, l.x); }, 0); }
  function score(s) { var t = total(s); return { teri: t, miki: t }; }
  /* nejlepší společný výsledek před tímhle zápasem; null = zatím žádný, nebo ho ještě nikdo neposlal */
  function best(s) { var a = Math.max(s.rk.teri || 0, s.rk.miki || 0); return a > 0 ? a : null; }
  function finish(s, t) { s.p = { k: 'end', t: t, w: 'draw', why: s.log.length < N ? 'konec' : '' }; s.spolu = total(s) + ' z ' + MAX; }
  function toClue(s, i, t) { s.p = { k: 'clue', i: i, t: t }; }
  function next(s, t) { if (s.p.i + 1 >= N) finish(s, t); else toClue(s, s.p.i + 1, t); }
  function eff(s, now) { if (s.p.k === 'res' && now >= s.p.t + T.RES) next(s, s.p.t + T.RES); return s; }

  /* ---------- pravidla nápovědy ---------- vrací '' nebo důvod, proč neplatí */
  var NUM = 'nula nultý jedna jeden jedno jednička dva dvě dvojka druhý tři trojka třetí čtyři čtyřka čtvrtý pět pětka pátý šest šestka šestý sedm sedmička sedmý osm osmička osmý devět devítka devátý deset desítka desátý jedenáct dvanáct třináct čtrnáct patnáct šestnáct sedmnáct osmnáct devatenáct dvacet třicet čtyřicet padesát šedesát sedmdesát osmdesát devadesát sto stovka stý tisíc milion milión miliarda procento procent procenta půl půlka polovina polovic polovička třetina čtvrtina tucet'.split(' ').map(R.norm);
  var STOP = 'na do se si to je jen ho mi ti ty ja s z v u k i ke ve ze za pro pod po ani uz jako nas nam lepsi vic spis pred ma nema'.split(' ');
  function words(t) { return R.norm(t).split(' ').filter(Boolean); }
  function isNum(w) { return /\d/.test(w) || NUM.indexOf(w) >= 0 || /^(dva|tri|ctyri|pade|sede|sedm|osm|deva|sest|se)(desat|dcet|cet|sat)/.test(w); }
  function akin(w, y) {      /* w = slovo nápovědy, y = slovo ze stupnice: stejný základ? */
    if (w === y) return true; if (y.length < 3) return false; w = w.replace(/^nej(?=.{4})/, '');
    if (y.length === 3) return w.indexOf(y) === 0 && w.length <= 4;
    if (y.length === 4) return w.indexOf(y.slice(0, 3)) === 0 && w.length <= 5 && w.length >= 4;
    var st = y.slice(0, y.length >= 7 ? -2 : -1); return st.length >= 5 ? w.indexOf(st) >= 0 : w.indexOf(st) === 0;
  }
  function clean(t) { return String(t === undefined || t === null ? '' : t).replace(/\s+/g, ' ').trim(); }
  function bad(t, id) {
    t = clean(t); var w = words(t), p = IX[id], i, j, raw = t.split(/[\s,.;:!?\/+&–—-]+/).filter(function (x) { return /[^\s]/.test(x); });
    if (!t) return 'Napiš jedno nebo dvě slova'; if (/[\d%½¼¾²³¹]/.test(t)) return 'Čísla neplatí';
    if (!w.length) return 'Napiš to slovem'; if (raw.length > 2 || w.length > 2) return 'Nejvýš dvě slova'; if (t.length > LEN) return 'Moc dlouhé, vejde se ' + LEN + ' znaků';
    for (i = 0; i < w.length; i++) if (isNum(w[i])) return 'Čísla neplatí ani slovem';
    var y = words(p.a + ' ' + p.b).filter(function (x) { return STOP.indexOf(x) < 0; });
    for (i = 0; i < w.length; i++) for (j = 0; j < y.length; j++) if (akin(w[i], y[j])) return 'To je slovo ze stupnice, zkus jiné';
    return '';
  }

  function okX(x) { return typeof x === 'number' && x >= 0 && x <= 100 && Math.round(x) === x; }
  function act(s, a, c) {
    if ((s.v || 1) > VER) return null; if (a.t !== 'hb') eff(s, c.now);
    var x = R.act(s, a, c, { onAccept: function () { var o = options(a.seed, (s.seen || []).concat(a.seen || [])); s.o = o.o; s.alt = o.alt; s.tg = o.tg; delete s.seen; }, onStart: function (s, now) { toClue(s, 0, now); }, finish: finish });
    if (x !== undefined) { if (x && a.t === 'final' && s.spolu) x.push = 'Společně máte ' + s.spolu + '.'; return x; }
    var p = s.p, me = c.me, now = c.now, mine = p.i !== undefined && giver(s, p.i) === me;
    if (a.t === 'rek') { if (['clue', 'guess', 'res', 'end'].indexOf(p.k) < 0 || s.rk[me] !== undefined || !(a.b >= 0 && a.b <= MAX)) return null; s.rk[me] = Math.round(a.b); return R.OK; }
    if (a.i !== p.i || p.i === undefined) return null;
    function push(t) { return { turn: 'both', push: a.away ? t : '-' }; }   /* upozornění jen když druhý u hry není */
    switch (a.t) {
      case 'swap': if (p.k !== 'clue' || !mine || p.sw) return null; s.o[p.i] = s.alt[p.i]; p.sw = 1; return R.OK;
      case 'clue': if (p.k !== 'clue' || !mine || bad(a.c, s.o[p.i])) return null; s.p = { k: 'guess', i: p.i, c: clean(a.c), t: now }; return push('Nápověda je „' + s.p.c + '“. Kam patří?');
      case 'pos': if (p.k !== 'guess' || mine || !okX(a.x) || p.x === a.x) return null; p.x = a.x; return R.OK;
      case 'lock':
        if (p.k !== 'guess' || mine || !okX(a.x)) return null;
        s.log[p.i] = { g: giver(s, p.i), o: s.o[p.i], t: s.tg[p.i], c: p.c, x: a.x }; s.p = { k: 'res', i: p.i, t: now, ok: {} }; return push('Kolo ' + (p.i + 1) + ' je odkryté. Pojď se podívat!');
      case 'next': if (p.k !== 'res' || now < p.t + T.RESMIN || p.ok[me]) return null; p.ok[me] = 1; if (p.ok[R.other(me)]) next(s, now); return R.OK;
    }
    return null;
  }
  /* slovní hodnocení podle společných bodů */
  var VERD = [[32, 'Jedna duše ve dvou tělech', 'Víc už to nejde. Tohle si zarámujte.'], [26, 'Čtete si myšlenky', 'Mluvit spolu vlastně ani nemusíte.'], [20, 'Na stejné vlně', 'Rozumíte si skoro beze slov.'], [14, 'Ladíte se', 'Chvílemi souzvuk, chvílemi šum.'], [8, 'Slabý signál', 'Zkuste spolu víc mluvit. Třeba hned teď.'], [0, 'Každý na jiné stanici', 'Aspoň je pořád co objevovat.']];
  function verdict(n) { return VERD.filter(function (v) { return n >= v[0]; })[0]; }
  Z.core = { VER: VER, T: T, N: N, MAX: MAX, LEN: LEN, BAND: BAND, P: P, IX: IX, giver: giver, pts: pts, options: options, create: create, total: total, score: score, best: best, finish: finish, eff: eff, act: act, bad: bad, clean: clean, verdict: verdict };
})(typeof window !== 'undefined' ? window : globalThis);

/* Na stejné vlně — moře mezi dvěma póly, korálek naživo, odkrytí a společný konec. */
(function (G) {
  'use strict';
  var Z = G.TukVLNA = G.TukVLNA || {}, R = G.TukRoom, C = Z.core, T = C.T;
  if (typeof document === 'undefined') return;
  var CREAM = '#FBF5F0', WHO = { teri: '#BE4668', miki: '#3F6C8F' }, RT = { CALM: 550, RISE: 1500, OPEN: 1300, SAY: 1750, END: 4200 };
  Z.memo = R.memo('vlna', 160);

  /* ---------- kreslení moře ----------
     o = { cols:[vlevo,uprostřed,vpravo], t: čas ms, x: korálek (null = není), who, bands: cíl nebo null, open: 0–1 rozevření pásem, up: 0–1 vzedmutí, r: ms od vzedmutí (kapky), hits: body, mini } */
  Z.sea = function (cv, o) {
    var W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return; var d = Math.min(2, G.devicePixelRatio || 1), w = Math.round(W * d), h = Math.round(H * d); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    var c = cv.getContext('2d'); c.setTransform(d, 0, 0, d, 0, 0); c.clearRect(0, 0, W, H);
    var m = o.mini ? 8 : Z.pad(W), A = Math.min(o.mini ? 3 : 11, H * 0.055), base = H * (o.mini ? 0.66 : 0.54), U = (W - 2 * m) / 100, tt = (o.t || 0) / 1000, L = o.mini ? 44 : Math.max(120, Math.min(210, W / 3)), hill = (base - (o.mini ? 9 : 42)) * 0.56, tx = o.bands === null || o.bands === undefined ? 0 : m + o.bands * U, wid = 11 * U;
    function X(v) { return m + v * U; }
    function Y(x, k) { k = k || 0; var y = base + A * (0.62 * Math.sin(x / L * 6.283 + tt * 1.1 + k * 0.9) + 0.38 * Math.sin(x / L * 10.1 - tt * 0.8 + k * 1.7)); if (o.up) { var q = (x - tx) / wid; y -= hill * o.up * Math.exp(-q * q / 1.6) * (1 - k * 0.13); y += hill * 0.13 * o.up * Math.exp(-Math.pow(Math.abs(q) - 2.5, 2)); } return y; }
    function line(k, dy, a, b) { var s = o.mini ? 3 : 5; for (var x = a; x < b; x += s) c.lineTo(x, Y(x, k) + dy); c.lineTo(b, Y(b, k) + dy); }
    var gr = c.createLinearGradient(m, 0, W - m, 0); gr.addColorStop(0, o.cols[0]); gr.addColorStop(0.5, o.cols[1]); gr.addColorStop(1, o.cols[2]);
    /* zadní vlna */
    if (!o.mini) { c.globalAlpha = 0.34; c.fillStyle = gr; c.beginPath(); c.moveTo(0, H); line(3.2, -A * 1.5, 0, W); c.lineTo(W, H); c.fill(); c.globalAlpha = 1; }
    c.fillStyle = gr; c.beginPath(); c.moveTo(0, H); line(0, 0, 0, W); c.lineTo(W, H); c.fill();
    /* ozvěny vlny v hloubce */
    if (!o.mini) { c.lineWidth = 2; c.strokeStyle = CREAM; for (var e = 1; e <= 4; e++) { c.globalAlpha = 0.3 - e * 0.055; c.beginPath(); line(e * 0.55, e * (H - base) * 0.2, 0, W); c.stroke(); } c.globalAlpha = 1; }
    /* pásma 1–2–3–4 kolem cíle */
    if (o.open > 0) {
      var f = ['rgba(251,245,240,.38)', 'rgba(251,245,240,.66)', '#F8E2A0', '#F2B632'];
      for (var i = 3; i >= 0; i--) { var a = Math.max(0, X(o.bands - (C.BAND[i] + 0.5) * o.open)), b = Math.min(W, X(o.bands + (C.BAND[i] + 0.5) * o.open)); c.fillStyle = f[3 - i]; c.beginPath(); c.moveTo(a, H); line(0, 0, a, b); c.lineTo(b, H); c.fill(); }
      if (!o.mini && o.open > 0.85) {
        c.globalAlpha = Math.min(1, (o.open - 0.85) / 0.12); c.fillStyle = '#2B1E22'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; var ly = H - 13;
        [[0, 4]].concat([1, 2, 3].reduce(function (z, j) { var q = (C.BAND[j - 1] + C.BAND[j] + 1) / 2; return z.concat([[-q, 4 - j], [q, 4 - j]]); }, [])).forEach(function (z) { var v = o.bands + z[0], px = X(v); if (px < 8 || px > W - 8) return; c.font = '600 ' + Math.round((z[1] === 4 ? 19 : 14) * (W > 640 ? 1.35 : 1)) + 'px ' + 'Inter,system-ui,sans-serif'; c.fillText(String(z[1]), px, ly); }); c.globalAlpha = 1;
      }
    }
    c.lineJoin = c.lineCap = 'round'; c.lineWidth = o.mini ? 2 : 4; c.strokeStyle = CREAM; c.beginPath(); line(0, 0, 0, W); c.stroke();
    /* kapky při vzedmutí */
    if (o.r > 0 && o.r < 1500 && o.hits) { var n = o.hits * 7, s0 = o.r / 1000, rnd = R.rng(77 + o.bands), ty = base - hill; for (var k = 0; k < n; k++) { var an = -1.57 + (rnd() - 0.5) * 1.9, sp = 130 + rnd() * 190, x = tx + Math.cos(an) * sp * s0, y = ty + Math.sin(an) * sp * s0 + 330 * s0 * s0, z = 2.5 + rnd() * 3.5; c.globalAlpha = Math.max(0, 1 - s0 / 1.5); c.fillStyle = k % 3 ? CREAM : '#F2B632'; c.beginPath(); c.arc(x, y, z, 0, 7); c.fill(); } c.globalAlpha = 1; }
    /* korálek plave na hladině */
    if (o.x !== null && o.x !== undefined) {
      var bx = X(o.x), r = o.mini ? 5.5 : (o.big ? 25 : 21) * (W > 640 ? 1.25 : 1), by = Y(bx) - r * 0.45;
      if (!o.mini) { c.strokeStyle = 'rgba(43,30,34,.55)'; c.lineWidth = 2.5; c.setLineDash([2, 7]); c.beginPath(); c.moveTo(bx, by + r + 5); c.lineTo(bx, H - (o.open > 0 ? 34 : 12)); c.stroke(); c.setLineDash([]); c.fillStyle = 'rgba(20,14,16,.26)'; c.beginPath(); c.arc(bx, by + 4, r + 1, 0, 7); c.fill(); }
      c.fillStyle = CREAM; c.beginPath(); c.arc(bx, by, r, 0, 7); c.fill(); c.fillStyle = WHO[o.who]; c.beginPath(); c.arc(bx, by, r * 0.76, 0, 7); c.fill();
      if (!o.mini) { c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(bx - r * 0.27, by - r * 0.32, r * 0.22, r * 0.14, -0.7, 0, 7); c.fill(); }
    }
  };
  Z.pad = function (W) { return Math.max(27, W * 0.05); };

  var CSS = [
    '.vlna{--ar:#1D4E5F;--ar2:#2B6478;--sh:#0F303C;--dim:#C2DBE2}.vlna .tr-pl b,.vlna .tr-fin,.vlna .tr-fin+.tr-sm{display:none}.vlna .tr-pl[data-pl]{padding:0 14px}',
    '.vlna .tr-off{top:57px;bottom:auto;left:50%;right:auto;transform:translateX(-50%);max-width:92%;white-space:nowrap;padding:5px 13px;font-size:13px;line-height:18px}.vlna:has(.tr-off:not([style*="none"])) .vl-tag{visibility:hidden}',
    '.vl-tot{display:flex;align-items:baseline;gap:4px;font-size:13px;color:var(--muted);white-space:nowrap}.vl-tot b{display:inline-block;font:600 29px/1 var(--serif);color:var(--ink);font-variant-numeric:lining-nums}',
    '.vl-bars{display:flex;align-items:flex-end;gap:3px;height:26px;margin-left:6px}.vl-bars i{width:clamp(5px,1.7vw,8px);height:4px;border-radius:3px;background:#DCCCC5;transition:height .5s cubic-bezier(.2,1.5,.4,1)}.vl-bars i.cur{background:var(--ink)}.vl-bars i.p0{background:#A9969A}.vl-bars i.p1,.vl-bars i.p2,.vl-bars i.p3,.vl-bars i.p4{background:#2F7F96}.vl-bars i.p4{background:#D99A1C}.vl-bars i.p1{height:9px}.vl-bars i.p2{height:14px}.vl-bars i.p3{height:20px}.vl-bars i.p4{height:26px}',
    '.vl-g{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;gap:clamp(7px,1.6cqh,14px)}.vl-g>*{width:100%;max-width:900px}',
    '.vl-tag{flex:none;text-align:center;font-size:14px;line-height:1.3;color:var(--dim);padding-top:2px}.vl-tag b{color:var(--cream);font-weight:600}',
    '.vl-po{flex:none;display:flex;justify-content:space-between;align-items:stretch;gap:14px;padding:0 4px}.vl-po div{flex:1 1 0;min-width:0;display:flex;flex-direction:column;justify-content:flex-end;gap:7px;font:600 clamp(20px,5.7cqmin,34px)/1.12 var(--serif);overflow-wrap:break-word;text-wrap:balance}.vl-po div:last-child{text-align:right}.vl-po i{display:block;height:6px;border-radius:3px;width:clamp(44px,14cqw,110px)}.vl-po div:last-child i{align-self:flex-end}',
    '.vl-sea{flex:1 1 0;min-height:0;position:relative;border-radius:20px;overflow:hidden;background:#123B49}.vl-sea canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:none;outline:none}.vl-sea canvas:focus-visible{box-shadow:inset 0 0 0 3px var(--gold);border-radius:20px}.vl-sea.my canvas{cursor:grab}',
    '.vl-clue{position:absolute;left:10px;right:10px;top:12px;display:flex;justify-content:center;pointer-events:none}.vl-clue span{max-width:100%;padding:8px 17px 10px;border-radius:18px;background:var(--cream);color:#2B1E22;font:600 clamp(23px,7cqmin,40px)/1.14 var(--serif);text-align:center;overflow-wrap:anywhere;box-shadow:0 4px 0 rgba(10,30,38,.5)}.vl-clue:empty{display:none}.vl-say{position:absolute;left:16px;right:16px;top:clamp(10px,6%,26px);text-align:center;font-size:clamp(16px,4.2cqmin,21px);line-height:1.35;color:var(--cream);text-wrap:balance;pointer-events:none}.vl-g.kb .vl-say{display:none}',
    '.vl-ft{flex:none;min-height:clamp(136px,23cqh,176px);max-width:560px!important;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px;text-align:center}.vl-ft p{margin:0;font-size:clamp(16px,4cqmin,20px);line-height:1.35;text-wrap:balance}.vl-ft .big{font:600 clamp(25px,7.4cqmin,38px)/1.12 var(--serif)}',
    '.vl-form{display:flex;gap:8px;width:100%}.vl-form input{all:unset;box-sizing:border-box;flex:1 1 0;min-width:0;height:54px;border-radius:17px;background:var(--cream);color:#2B1E22;padding:0 16px;font:600 20px/54px var(--sans);text-align:left;-webkit-user-select:text;user-select:text;cursor:text}.vl-form input::placeholder{color:#7C686D;font-weight:500;font-size:16px}.vl-form input:focus{box-shadow:0 0 0 3px var(--gold)}',
    '.vl-b{all:unset;box-sizing:border-box;cursor:pointer;flex:none;min-height:54px;padding:4px 22px;border-radius:17px;background:var(--me);box-shadow:0 4px 0 var(--med);color:#fff;font-weight:600;font-size:17px;display:flex;align-items:center;justify-content:center;text-align:center;touch-action:manipulation}.vl-b:active{transform:translateY(3px);box-shadow:0 1px 0 var(--med)}.vl-b.w{width:100%;max-width:420px;font-size:19px}.vl-b[disabled]{background:var(--ar2);box-shadow:0 4px 0 var(--sh);color:var(--dim);pointer-events:none}.vl-b:focus-visible,.vl-q:focus-visible{outline:3px solid var(--gold);outline-offset:2px}',
    '.vl-q{all:unset;box-sizing:border-box;cursor:pointer;min-height:44px;padding:0 18px;border-radius:15px;background:var(--ar2);color:var(--cream);font-size:15px;font-weight:600;display:flex;align-items:center;gap:8px;touch-action:manipulation}.vl-q:active{transform:translateY(2px)}.vl-hint{min-height:20px;font-size:15px;line-height:20px;color:var(--dim)}.vl-hint.err{color:#FFC48F;font-weight:600}',
    '.vl-au{width:min(200px,50cqw);height:5px;border-radius:3px;background:var(--sh);overflow:hidden}.vl-au i{display:block;height:100%;background:var(--gold);transform-origin:0 50%}',
    '.vl-g.kb{gap:7px}.vl-g.kb .vl-tag,.vl-g.kb .vl-q{display:none}.vl-g.kb .vl-ft{min-height:0;gap:5px}.vl-g.kb .vl-po div{font-size:19px;gap:4px}',
    '.vl-sum{font:600 clamp(58px,17cqmin,96px)/.95 var(--serif);font-variant-numeric:lining-nums}.vl-sum small{font-size:.4em;color:var(--dim);font-weight:600}.vl-rec{padding:7px 15px;border-radius:15px;background:var(--ar2);font-size:15px;font-weight:600}.vl-rec.new{background:var(--gold);color:#2B1E22}',
    '.vl-gal{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;width:100%}.vl-gi{all:unset;box-sizing:border-box;cursor:pointer;min-width:0;border-radius:13px;background:#123B49;overflow:hidden;position:relative;display:flex;flex-direction:column}.vl-gi canvas{display:block;width:100%;height:clamp(44px,8.4cqh,74px)}.vl-gi b{display:flex;align-items:center;justify-content:center;font-size:13px;line-height:1.15;font-weight:600;height:36px;padding:0 5px;background:var(--ar2);text-align:center;overflow:hidden;overflow-wrap:anywhere}.vl-gi u{position:absolute;right:5px;top:5px;min-width:21px;height:21px;border-radius:11px;background:var(--cream);color:#2B1E22;font-size:13px;font-weight:600;line-height:21px;text-align:center;text-decoration:none}.vl-gi u.l{right:auto;left:5px}.vl-gi u.p4{background:var(--gold)}.vl-gi:focus-visible{outline:3px solid var(--gold)}',
    '.vl-zoom{position:absolute;inset:0;z-index:8;background:var(--ar);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:18px 14px;cursor:pointer}.vl-zoom>*{width:100%;max-width:760px}.vl-zoom .vl-sea{flex:0 1 min(300px,46cqh)}',
    '@container (min-width:700px){.vl-tag{font-size:17px}.vl-hint{font-size:17px}.vl-gal{gap:12px}.vl-gi b{font-size:15px}}',
    '@container (max-height:520px){.vl-ft{min-height:118px;gap:7px}}'
  ].join('\n');
  function mark() { return '<svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="#123B49" stroke="#0F303C" stroke-width="4"/><path d="M10 66q12-17 25 0t25 0V112A52 52 0 0 1 10 66Z" fill="#58B4E8"/><path d="M60 66q12-44 25 0t25 0A52 52 0 0 1 60 112Z" fill="#F26B4B"/><path d="M10 66q12-17 25 0t25 0q12-44 25 0t25 0" fill="none" stroke="#FBF5F0" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="72" cy="39" r="12" fill="#F2B632" stroke="#FBF5F0" stroke-width="5"/></svg>'; }

  Z.mount = function (stage, api, view) {
    var X, el, me = view.me, ot = view.other, KX = 'tuk:vlna:x:' + view.id, KD = 'tuk:vlna:d:' + view.id, KR = 'tuk:vlna:rekord';
    var D = null, raf = 0, mine = false, pos = 50, shown = 50, moved = false, posI = -1, sentT = 0, trail = 0, savT = 0, typAt = 0, resI = -1, resT = 0, saw = false, seenP = {}, own = null, own0 = 0, ownOk = false, KS = 'tuk:vlna:s:' + view.id, sawI = parseInt(R.ls(KS), 10), zm = null, fix = null, fixT = 0, fixAt = 0, fixOn = false, wait = false, paintK = '', tot, bars, drawT = 0, dragging = false;
    function perf() { return performance.now(); }
    function E() { return X.E(); }
    function act(a) { a.away = X.here() ? 0 : 1; return X.userAct(a); }
    function clue(E, i) { return E.log[i] ? E.log[i].c : (E.p.k === 'guess' && E.p.i === i ? E.p.c : ''); }

    /* ---------- společný rekord: každý telefon ho má u sebe i na serveru a do hry pošle svůj, platí ten vyšší ---------- */
    function pull() { var l = parseInt(R.ls(KR), 10) || 0; own = own0 = l; try { api.store.get('rekord').then(function (v) { own = own0 = Math.max(l, v && v.b > 0 ? Math.min(C.MAX, v.b) : 0); ownOk = true; }, function () { ownOk = l > 0; }); } catch (e) { ownOk = l > 0; } }
    function keepBest(E) { if (E.log.length < C.N || !ownOk) return; var b = Math.max(C.total(E), C.best(E) || 0, own); if (b <= own) return; own = b; R.ls(KR, String(b)); try { api.store.set('rekord', { b: b }).catch(function () {}); } catch (e) {} }

    /* ---------- korálek ---------- */
    function pushPos(force) { clearTimeout(trail); var t = Date.now(); if (force || t - sentT >= 45) { sentT = t; X.send('vp', { i: posI, x: Math.round(pos * 10) / 10 }); } else trail = setTimeout(function () { pushPos(true); }, 48 - (t - sentT)); }
    function setPos(v) {
      v = Math.max(0, Math.min(100, v)); if (Math.floor(v / 5) !== Math.floor(pos / 5)) X.haptic(4); pos = v; if (!moved) { moved = true; foot(); } pushPos(); drawT = 0;
    }
    function savePos() { R.ls(KX, JSON.stringify({ i: posI, x: Math.round(pos), l: fixed() ? 1 : 0 })); }
    /* fix = potvrzený tip. Doručuje se, dokud ho server nevezme, a cíl se ukáže až potom: při výpadku by jinak šlo cíl zahlédnout a tip změnit. */
    function fixed() { return !!fix && fix.i === posI; }
    function canDrag() { var e = E(); return !!(D && e && e.p.k === 'guess' && !mine && !fixed()); }
    function bind(cv) {
      var id = null; function v(ev) { var b = cv.getBoundingClientRect(), m = Z.pad(b.width); return (ev.clientX - b.left - m) / (b.width - 2 * m) * 100; }
      cv.addEventListener('pointerdown', function (ev) { if (ev.button > 0 || id !== null || !canDrag()) return; ev.preventDefault(); id = ev.pointerId; dragging = true; try { cv.setPointerCapture(id); } catch (z) {} setPos(v(ev)); });
      cv.addEventListener('pointermove', function (ev) { if (ev.pointerId !== id) return; if (!canDrag()) { end(); return; } setPos(v(ev)); });
      function end() { if (id === null) return; id = null; dragging = false; pushPos(true); savePos(); }
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { cv.addEventListener(n, function (ev) { if (ev.pointerId === id) end(); }); });
      cv.addEventListener('keydown', function (ev) { var k = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -10, PageUp: 10 }[ev.key]; if (!k || !canDrag()) return; ev.preventDefault(); setPos(Math.round(pos) + k); savePos(); });
    }
    function lock() { if (!canDrag() || !moved) return; var v = Math.round(pos); pos = v; fix = { i: posI, x: v }; fixT = Date.now(); fixAt = 0; pushPos(true); savePos(); X.haptic(30); foot(); sendLock(); }
    function sendLock() {
      var e = E(); if (!fix || fixOn || !e || e.p.k !== 'guess' || e.p.i !== fix.i || Date.now() - fixAt < 2000) return;
      fixOn = true; fixAt = Date.now(); X.act({ t: 'lock', i: fix.i, x: fix.x, away: X.here() ? 0 : 1 }).then(function () { fixOn = false; X.paint(); });
    }

    /* ---------- zprávy kanálem ---------- */
    function msg(m) {
      var e = E(); if (!e || typeof m.i !== 'number' || m.i !== e.p.i) return;
      if (m.e === 'vp' && mine && e.p.k === 'guess' && typeof m.x === 'number') { pos = Math.max(0, Math.min(100, m.x)); if (!moved) { moved = true; foot(); } }
      else if (m.e === 'vask' && !mine && moved) pushPos(true);
      else if (m.e === 'vt' && !mine && e.p.k === 'clue') { typAt = Date.now(); foot(); }
    }

    /* ---------- obrazovka kola ---------- */
    function button(cls, t, fn, act_) { var b = el('button', { type: 'button', class: cls, text: t, 'data-act': act_ }); b.addEventListener('pointerdown', function (e) { if (e.button > 0) return; e.preventDefault(); fn(b); }); b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(b); } }); return b; }
    function build(E) {
      var i = E.p.i, cv = el('canvas', { tabindex: '0', role: 'slider', 'aria-label': 'Vlna mezi dvěma póly', 'aria-valuemin': '0', 'aria-valuemax': '100' }), pa = el('div'), pb = el('div'), cl = el('div', { class: 'vl-clue', 'data-clue': '' }), say = el('div', 'vl-say'), ft = el('div', 'vl-ft'), sea = el('div', 'vl-sea', [cv, cl, say]), tag = el('div', 'vl-tag');
      X.play.textContent = ''; D = { i: i, say: say, cv: cv, pa: pa, pb: pb, cl: cl, ft: ft, sea: sea, tag: tag, fk: '', pair: -1, ck: '', inp: null, g: el('div', 'vl-g', [tag, el('div', 'vl-po', [pa, pb]), sea, ft]) };
      X.play.appendChild(D.g); bind(cv); mine = C.giver(E, i) === me;
      pos = shown = 50; moved = false; if (posI !== i || posI < 0) posI = i; var sv = R.lj(KX); if (!mine && sv && sv.i === i && E.p.k === 'guess') { pos = shown = sv.x; moved = true; if (sv.l) { fix = { i: i, x: sv.x }; fixT = Date.now(); } } else if (E.p.k === 'guess' && E.p.x !== undefined) { pos = shown = E.p.x; moved = true; }
      if (mine && E.p.k === 'guess') X.send('vask', { i: i });
    }
    function pole(d, t, c) { d.textContent = t.replace(/(^|\s)([kosuvzai])\s/gi, '$1$2\u00a0'); d.appendChild(el('i', { style: 'background:' + c })); }
    function top(E) {
      var id = E.o[D.i], p = C.IX[id] || { a: '?', b: '?', col: ['#58B4E8', '#B79AD6', '#F26B4B'] }; if (D.pair !== id) { var ch = D.pair !== -1; D.pair = id; D.p = p; pole(D.pa, p.a, p.col[0]); pole(D.pb, p.b, p.col[2]); if (ch) { R.anim(D.pa, [{ opacity: 0, transform: 'translateX(-24px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); R.anim(D.pb, [{ opacity: 0, transform: 'translateX(24px)' }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }); } }
      var tg = mine ? 'nápovědu dáváš ty' : 'nápovědu dává ' + X.names[ot]; if (D.tk !== tg) { D.tk = tg; D.tag.textContent = ''; D.tag.appendChild(el('b', null, 'Kolo ' + (D.i + 1) + ' z ' + C.N)); D.tag.appendChild(document.createTextNode(' · ' + tg)); }
      var c = clue(E, D.i); if (D.ck !== c) { D.ck = c; D.cl.textContent = ''; if (c) { var s = el('span', null, c); D.cl.appendChild(s); R.anim(s, [{ opacity: 0, transform: 'translateY(-18px) scale(.8)' }, { opacity: 1, transform: 'none' }], { duration: 320, easing: 'cubic-bezier(.2,1.4,.4,1)' }); if (!mine) X.haptic(25); } }
      var sy = mine && E.p.k === 'clue' ? 'Tajné místo je u čtyřky. Jaké slovo tam patří?' : ''; if (D.sy !== sy) { D.sy = sy; D.say.textContent = sy; }
      D.sea.className = 'vl-sea' + (canDrag() ? ' my' : '');
    }
    function hint(t, err) { if (!D || !D.hint) return; D.hint.textContent = t; D.hint.className = 'vl-hint' + (err ? ' err' : ''); }
    var HINT = 'Nejvýš dvě slova, bez čísel a slov ze stupnice.';
    function sendClue() {
      var e = E(); if (!e || !D || !D.inp || D.busy) return; var t = C.clean(D.inp.value), b = C.bad(t, e.o[D.i]); if (b) { hint(b, true); X.haptic(25); R.anim(D.inp, [{ transform: 'translateX(0)' }, { transform: 'translateX(-7px)' }, { transform: 'translateX(6px)' }, { transform: 'none' }], { duration: 200 }); return; }
      D.busy = true; var inp = D.inp; act({ t: 'clue', i: D.i, c: t }).then(function (r) { if (!D) return; D.busy = false; if (r) { R.ls(KD, ''); inp.blur(); } else X.toast('Neodeslalo se. Zkus to ještě jednou.'); });
    }
    /* spodní část se staví znovu jen při změně kroku, ať psaní a klávesnice nezmizí */
    function foot() {
      var e = E(); if (!e || !D || wait || D.i !== e.p.i) return; var p = e.p, k = p.k, dl = k === 'res' ? perf() - resT : 0, said = k === 'res' && (dl >= RT.SAY || R.reduced()), typ = k === 'clue' && !mine && Date.now() - typAt < 2500, okm = k === 'res' && p.ok[me], on = X.here(), lk = k === 'guess' && !mine && fixed(), slow = lk && Date.now() - fixT > 1500;
      var key = [k, mine, k === 'guess' ? moved + '|' + lk + '|' + slow + '|' + on : '', typ, said, okm ? 1 : 0, k === 'clue' && p.sw ? 1 : 0].join('|');
      if (said && sawI !== p.i && document.visibilityState === 'visible') sawRes(p.i);
      if (D.fk === key) return; var was = D.fk; D.fk = key;
      if (k === 'clue' && mine && D.inp && was.indexOf('clue|') === 0) { if (p.sw && D.swap) { D.swap.remove(); D.swap = null; } return; }
      var f = D.ft; f.textContent = ''; D.inp = D.hint = D.swap = D.au = null;
      if (k === 'clue' && mine) {
        var sv = R.lj(KD), inp = D.inp = el('input', { type: 'text', maxlength: String(C.LEN), placeholder: 'Tvoje nápověda', 'aria-label': 'Nápověda, jedno nebo dvě slova', enterkeyhint: 'send', autocomplete: 'off', autocorrect: 'off', autocapitalize: 'none', spellcheck: 'false' });
        if (sv && sv.i === D.i) inp.value = sv.t; inp.addEventListener('input', function () { R.ls(KD, JSON.stringify({ i: D.i, t: inp.value })); hint(HINT); if (X.once('typ', 900)) X.send('vt', { i: D.i }); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); sendClue(); } }); inp.addEventListener('focus', function () { fit(); setTimeout(fit, 120); setTimeout(fit, 420); }); inp.addEventListener('blur', function () { setTimeout(fit, 60); });
        f.appendChild(el('div', 'vl-form', [inp, button('vl-b', 'Poslat', sendClue, 'clue')])); f.appendChild(D.hint = el('div', { class: 'vl-hint', role: 'status', text: HINT }));
        if (!p.sw) f.appendChild(D.swap = button('vl-q', 'Vyměnit stupnici', function () { if (D.busy) return; act({ t: 'swap', i: D.i }).then(function (r) { if (r && D && D.inp) { D.inp.value = ''; R.ls(KD, ''); hint(HINT); X.haptic(12); } else if (!r) X.toast('Nevyměnilo se. Zkus to ještě jednou.'); }); }, 'swap'));
      } else if (k === 'clue') {
        f.appendChild(el('p', 'big', X.names[ot] + (typ ? ' píše…' : ' vymýšlí nápovědu'))); f.appendChild(el('div', 'vl-hint', p.sw ? 'Stupnici si vyměnil' + X.a_(ot) + '. Ty pak najdeš místo na vlně.' : 'Vidí tajné místo na vlně. Ty ho budeš hledat.'));
      } else if (k === 'guess' && !mine) {
        f.appendChild(el('p', null, slow ? 'Posílám, jen co se chytne síť.' : moved ? (on ? 'Sedí to? ' + X.names[ot] + ' tě vidí, ale nesmí radit.' : 'Sedí to? Odkryj to, i když tu ' + X.names[ot] + ' není.') : 'Táhni korálek po vlně tam, kam nápověda patří.')); var b = button('vl-b w', lk ? 'Odkrývám…' : 'Tady to je', lock, 'lock'); if (!moved || lk) b.setAttribute('disabled', ''); f.appendChild(b);
      } else if (k === 'guess') {
        f.appendChild(el('p', 'big', on ? X.names[ot] + (moved ? ' hledá místo' : ' přemýšlí') : 'Na tahu je ' + X.names[ot])); f.appendChild(el('div', 'vl-hint', on ? 'Dívej se, ale neraď. Ani obličejem.' : 'Teď tu není. Kolo počká.'));
      } else if (!said) f.appendChild(el('p', 'big', 'Vlna se zvedá…'));
      else {
        var l = e.log[p.i], n = C.pts(l.t, l.x), hd = el('p', { class: 'big', 'data-pts': String(n), text: (n ? '+' + n + ' ' + R.plural(n, 'bod', 'body', 'bodů') : 'Bez bodu') + '. ' + (l.t === l.x ? 'Na chlup přesně!' : ['Tohle byla jiná vlna', 'Aspoň kousek', 'Blízko', 'Skoro přesně', 'Úplná trefa!'][n]) }), nx = button('vl-b w', okm ? 'Čekám na ' + X.gen[ot] : (p.i + 1 < C.N ? 'Další kolo' : 'Jak jsme dopadli'), function () { act({ t: 'next', i: D.i }); }, 'next');
        if (okm) nx.setAttribute('disabled', ''); f.appendChild(hd); f.appendChild(nx); f.appendChild(el('div', 'vl-au', [D.au = el('i')])); if (!okm) { R.anim(hd, [{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.6 }, { transform: 'none', opacity: 1 }], { duration: 380 }); }
      }
      fit();
    }
    /* klávesnice telefonu: celé kolo se vejde do místa, které nad ní zbylo */
    function fit() {
      if (!D) return; var vv = Z._vv || G.visualViewport, on = !!D.inp && document.activeElement === D.inp, r = X.arena.getBoundingClientRect(), kb = 0, tp = 0;
      if (vv && on) { kb = Math.round(r.bottom - 10 - (vv.offsetTop + vv.height - 8)); if (kb < 50) kb = 0; if (kb) tp = Math.max(0, Math.round(vv.offsetTop + 6 - (r.top + 8))); }
      X.arena.scrollTop = 0; D.g.classList.toggle('kb', kb > 0); D.g.style.bottom = kb + 'px'; D.g.style.top = tp + 'px'; drawT = 0;
    }

    /* ---------- snímek ---------- */
    function ease(u) { u = Math.max(0, Math.min(1, u)); return 1 - Math.pow(1 - u, 3); }
    function scene(E, now) {
      var p = E.p, k = p.k, id = D.i, o = { cols: D.p.col, t: R.reduced() ? 0 : now, x: null, who: mine ? ot : me, bands: null, open: 0, up: 0, r: 0, hits: 0, big: dragging }, tt = E.tg[id];
      if (mine) { o.bands = tt; o.open = 1; }
      if (k === 'guess') { if (mine) { shown += (pos - shown) * 0.3; if (Math.abs(pos - shown) < 0.05) shown = pos; o.x = shown; } else o.x = shown = pos; }
      if (k === 'res') {
        var l = E.log[id], u = now - resT, s = (u - RT.CALM) / 1000; if (R.reduced()) u = 1e6, s = 1e3; shown += (l.x - shown) * 0.3; o.x = shown; o.bands = l.t; o.up = s <= 0 ? 0 : 1 - Math.exp(-4.2 * s) * Math.cos(6.2 * s); if (!mine) o.open = s <= 0 ? 0 : ease((s * 1000 - 180) / RT.OPEN); o.r = s * 1000 - 200; o.hits = C.pts(l.t, l.x);
      }
      return o;
    }
    function frame() {
      raf = 0; var e = E(); if (!D || !e || document.visibilityState !== 'visible') return; raf = requestAnimationFrame(frame); if (wait || ['clue', 'guess', 'res'].indexOf(e.p.k) < 0 || e.p.i !== D.i) return;
      var now = perf(), busy = dragging || e.p.k === 'res' && now - resT < RT.END || shown !== pos; if (now - drawT < (R.reduced() && !busy ? 240 : busy ? 0 : 30)) return; drawT = now; Z.sea(D.cv, scene(e, now));
      if (e.p.k === 'res') foot(); D.cv.setAttribute('aria-valuenow', String(Math.round(pos)));
    }
    function run() { if (!raf && D) raf = requestAnimationFrame(frame); }

    function still(l, mini) { var cv = el('canvas', { 'aria-hidden': 'true' }), p = C.IX[l.o]; function go() { Z.sea(cv, { cols: p.col, t: 900, x: l.x, who: R.other(l.g), bands: l.t, open: 1, up: 1, mini: mini }); } requestAnimationFrame(go); cv._go = go; return cv; }
    function sawRes(i) { sawI = i; R.ls(KS, String(i)); }
    function unzoom() { if (zm) { zm.remove(); zm = null; } }
    function zoom(l, i) {
      unzoom();
      var p = C.IX[l.o], a = el('div'), b = el('div'), n = C.pts(l.t, l.x); pole(a, p.a, p.col[0]); pole(b, p.b, p.col[2]);
      var z = el('div', { class: 'vl-zoom', role: 'button', 'aria-label': 'zavřít', onclick: unzoom }, [el('div', 'vl-tag', [el('b', null, 'Kolo ' + (i + 1)), ' · napovídal' + X.a_(l.g) + ' ' + X.names[l.g] + ', ' + (n ? n + ' ' + R.plural(n, 'bod', 'body', 'bodů') : 'bez bodu')]), el('div', 'vl-po', [a, b]), el('div', 'vl-sea', [still(l, false), el('div', 'vl-clue', [el('span', null, l.c)])]), el('div', { class: 'vl-hint', style: 'text-align:center', text: 'Ťuknutím zavřeš' })]); zm = z; X.arena.appendChild(z);
    }

    var g = {
      id: 'vlna', coop: true, VER: C.VER, act: C.act, eff: C.eff, score: C.score, css: CSS, mark: mark, memo: Z.memo, text: 'Hrajete spolu. Jeden napoví slovem, druhý najde to správné místo na vlně.',
      busyPhase: function (k) { return k === 'clue' || k === 'guess'; },
      init: function (x) { X = x; el = x.el; tot = el('b', { 'data-tot': '', text: '0' }); bars = el('div', { class: 'vl-bars', 'aria-hidden': 'true' }); for (var i = 0; i < C.N; i++) bars.appendChild(el('i')); x.mid.appendChild(el('div', 'vl-tot', [tot, el('span', null, 'z ' + C.MAX)])); x.mid.appendChild(bars); pull(); },
      msg: msg, joined: function () { var e = E(); if (!e || e.p.k !== 'guess' || !D) return; if (mine) X.send('vask', { i: e.p.i }); else if (moved) pushPos(true); },
      paint: function (E, k, n, x) {
        var p = E.p, i, play = k === 'clue' || k === 'guess' || k === 'res', gm = x.api.game && x.api.game();
        wait = k === 'res' && !!fix && fix.i === p.i && !!(gm && gm._pending); if (wait) return;   /* tip je na cestě, ještě nic neodkrývej */
        if (fix && (k !== 'guess' || fix.i !== p.i)) fix = null; if (k === 'res' || k === 'end') { if (paintK !== k) unzoom(); } paintK = k;
        if (play) {
          if (!D || D.i !== p.i) build(E); if (k === 'res' && resI !== p.i) { resI = p.i; saw = true; resT = perf() - (n - p.t > 5000 ? 1e6 : 0); if (D.inp) D.inp.blur(); }
          if (k === 'guess') resI = -1;
          if (k === 'guess' && mine && p.x !== undefined && !x.live()) { pos = p.x; moved = true; }
          if (!seenP[E.o[p.i]]) { seenP[E.o[p.i]] = 1; Z.memo.add(me, [E.o[p.i]], x.api); }
          x.card(null); x.show(true); top(E); foot(); if (D.au) D.au.style.transform = 'scaleX(' + Math.max(0, Math.min(1, (p.t + T.RES - n) / (T.RES - RT.SAY))).toFixed(3) + ')'; run();
          /* odkrytí proběhlo, když jsem tu nebyl: ukaž ho dodatečně */
          var li = E.log.length - 1; if (k !== 'res' && li >= 0 && !(sawI >= li) && document.visibilityState === 'visible') { sawRes(li); zoom(E.log[li], li); }
        } else if (D) { cancelAnimationFrame(raf); raf = 0; D = null; x.play.textContent = ''; }
        /* součet nahoře naskočí, až když se vlna zvedne */
        var hold = k === 'res' && perf() - resT < RT.SAY && !R.reduced() ? p.i : -1, sum = 0;
        for (i = 0; i < C.N; i++) { var l = E.log[i], q = l && i !== hold ? C.pts(l.t, l.x) : null, c = q === null ? (p.i === i ? 'cur' : '') : 'p' + q; if (q) sum += q; if (bars.children[i].className !== c) bars.children[i].className = c; }
        if (tot.textContent !== String(sum)) { tot.textContent = String(sum); if (k === 'res') { R.anim(tot, [{ transform: 'scale(1)' }, { transform: 'scale(1.5)' }, { transform: 'scale(1)' }], { duration: 420, easing: 'ease-out' }); x.haptic(sum && C.pts(E.log[p.i].t, E.log[p.i].x) === 4 ? 45 : 18); } }
      },
      tick: function (E, n, x) {
        var p = E.p, k = p.k; if ((k === 'clue' || k === 'guess' || k === 'end') && ownOk && E.rk[me] === undefined && x.once('rek', 2500)) x.act({ t: 'rek', b: own0 });
        if (k === 'guess' && !mine && D && !x.live() && moved && !fixed() && !dragging && Date.now() - savT > 1500 && p.x !== Math.round(pos)) { savT = Date.now(); x.act({ t: 'pos', i: p.i, x: Math.round(pos) }); }
        if (k === 'end') keepBest(E); sendLock();
      },
      head: function (E) { return E.p.why === 'konec' ? 'Hra ukončena' : C.verdict(C.total(E))[1]; },
      done: function (E, x) {
        var n = C.total(E), b = C.best(E), full = E.log.length === C.N, nw = full && n > 0 && (b === null || n > b); keepBest(E);
        if (saw && full && (nw && b !== null || n >= 20)) { saw = false; setTimeout(function () { x.api.confetti(); }, 350); }
        var rec = b === null ? 'První zápis. Příště ho zkuste překonat.' : (n > b ? 'Nový společný rekord! Dosud to bylo ' + b + '.' : (n === b ? 'Vyrovnali jste svůj společný rekord' : 'Váš společný rekord je ' + b + ' z ' + C.MAX));
        return [el('div', { class: 'vl-sum', 'data-sum': String(n) }, [String(n), el('small', null, ' z ' + C.MAX)]), el('p', null, C.verdict(n)[2]), full ? el('div', { class: 'vl-rec' + (nw && b !== null ? ' new' : ''), 'data-rec': b === null ? '' : String(b), text: rec }) : null, el('div', 'vl-gal', E.log.map(function (l, i) { var q = C.pts(l.t, l.x); return el('button', { type: 'button', class: 'vl-gi', 'aria-label': 'Kolo ' + (i + 1) + ', ' + l.c + ', bodů ' + q, onclick: function () { zoom(l, i); } }, [still(l, true), el('b', null, l.c), el('u', 'p' + q + (l.t > 50 ? ' l' : ''), String(q))]); }))];
      },
      destroy: function () { cancelAnimationFrame(raf); clearTimeout(trail); if (G.visualViewport) { G.visualViewport.removeEventListener('resize', fit); G.visualViewport.removeEventListener('scroll', fit); } window.removeEventListener('resize', onSize); D = null; }
    };
    function onSize() { fit(); if (X) Array.prototype.forEach.call(X.arena.querySelectorAll('.vl-gi canvas,.vl-zoom canvas'), function (c) { if (c._go) c._go(); }); }
    if (G.visualViewport) { G.visualViewport.addEventListener('resize', fit); G.visualViewport.addEventListener('scroll', fit); } window.addEventListener('resize', onSize);
    var o = R.mount(stage, api, view, g); o._z = { pos: function () { return pos; }, shown: function () { return shown; }, mine: function () { return mine; }, fit: fit, D: function () { return D; } }; return o;
  };
  var RULES = 'Hrajete spolu, ne proti sobě. Osm kol, v nápovědách se střídáte.\nJeden vidí tajné místo na vlně mezi dvěma póly, třeba studené a horké, a napíše k němu jedno nebo dvě slova. Čísla a slova ze stupnice neplatí.\nDruhý podle nápovědy posune korálek. První se dívá naživo, ale nesmí radit.\nČím blíž, tím víc společných bodů: 4, 3, 2, 1 nebo nic. Nejvíc jde získat 32.\nKdyž ti stupnice nesedí, můžeš ji jednou za kolo vyměnit. Na čas se nehraje.';
  if (G.TukGames) G.TukGames.register({
    id: 'vlna', name: 'Na stejné vlně', icon: '🌊', live: true,
    blurb: 'Naživo spolu: slovo napoví místo na vlně.',
    rules: RULES,
    create: function (c) { return C.create(c.me, c.first, Z.memo.get(c.me)); },
    firstTurn: function () { return 'both'; },
    help: function (el) { R.help(el, 'Na stejné vlně', RULES); },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
