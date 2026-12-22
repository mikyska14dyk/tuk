/* Ťuk — hry: společný základ (lobby, tahy, sázky, skóre, vzkazy). Jednotlivé hry jsou v games/*.js */
(function () {
  'use strict';
  var NAMES = { teri: 'Teri', miki: 'Miki' };
  var STAKES = ['Masáž', 'Mačkání', 'Snídaně do postele', 'Nádobí', 'Výběr filmu', 'Den bez úklidu', 'Kytička', 'Pusa'];
  var EMOJI = ['❤️', '😂', '😮', '😈', '👏'];
  var qs = new URLSearchParams(location.search);
  var DEV = qs.has('dev');
  var root = document.getElementById('hry');
  var mods = {}, order = [], solos = {}, soloOrder = [];

  /* ---------- drobní pomocníci (k dispozici i hrám přes TukGames.ui) ---------- */
  function el(tag, attrs, kids) {
    var e = document.createElement(tag);
    if (typeof attrs === 'string') e.className = attrs;
    else if (attrs) Object.keys(attrs).forEach(function (k) {
      var v = attrs[k];
      if (k === 'style' && typeof v === 'object') Object.assign(e.style, v);
      else if (k === 'style') e.style.cssText = v;
      else if (k === 'text') e.textContent = v;
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2).toLowerCase(), v);
      else if (v !== null && v !== undefined && v !== false) e.setAttribute(k, v === true ? '' : v);
    });
    (Array.isArray(kids) ? kids : (kids === undefined || kids === null ? [] : [kids])).forEach(function (c) {
      if (c === null || c === undefined || c === false) return;
      e.appendChild(typeof c === 'object' ? c : document.createTextNode(String(c)));
    });
    return e;
  }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function uuid() { return (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); })); }
  function other(r) { return r === 'miki' ? 'teri' : 'miki'; }
  function fem(r) { return r === 'teri'; }
  function ago(at) {
    var s = Math.max(0, (Date.now() - new Date(at).getTime()) / 1000);
    if (s < 60) return 'právě teď'; if (s < 3600) return 'před ' + Math.floor(s / 60) + ' min';
    if (s < 86400) return 'před ' + Math.floor(s / 3600) + ' h';
    var d = Math.floor(s / 86400); return d === 1 ? 'včera' : 'před ' + d + ' dny';
  }
  function haptic(ms) { try { if (navigator.vibrate) navigator.vibrate(ms || 10); } catch (e) {} }
  var toastT = 0;
  function toast(t) {
    if (window.TukSync && window.TukSync.toast) { window.TukSync.toast(t); return; }
    var e = document.getElementById('h-toast');
    if (!e) { e = el('div', { id: 'h-toast', role: 'status', style: 'position:fixed;left:16px;right:16px;top:calc(14px + env(safe-area-inset-top));z-index:900;margin:0 auto;max-width:440px;background:#2B1E22;color:#fff;border-radius:16px;padding:13px 16px;font:500 14px/1.35 Inter,system-ui,sans-serif;transition:opacity .25s;opacity:0;pointer-events:none' }); document.body.appendChild(e); }
    e.textContent = t; e.style.opacity = '1'; clearTimeout(toastT); toastT = setTimeout(function () { e.style.opacity = '0'; }, 3200);
  }
  function confetti() {
    var cols = ['#BE4668', '#3F6C8F', '#E8B23A', '#4E8F6B', '#F2A28B', '#7A6AA8'];
    for (var i = 0; i < 46; i++) {
      var c = el('div', 'h-conf'), a = Math.random() * Math.PI * 2, d = 120 + Math.random() * 240;
      c.style.background = cols[i % cols.length];
      c.style.setProperty('--dx', Math.cos(a) * d + 'px'); c.style.setProperty('--dy', (Math.sin(a) * d + 160) + 'px'); c.style.setProperty('--r', (Math.random() * 720 - 360) + 'deg');
      c.style.animationDelay = (Math.random() * 0.15) + 's';
      document.body.appendChild(c); setTimeout(function (n) { n.remove(); }.bind(null, c), 1900);
    }
  }
  /* reakce: malá bublina nahoře pod lištou, nic nezakrývá */
  function fly(emoji, who) {
    var old = document.querySelector('.h-fly'); if (old) old.remove();
    var f = el('div', { class: 'h-fly', role: 'status' }, [who ? el('span', { class: 'n', text: who }) : null, el('span', { text: emoji })]);
    document.body.appendChild(f); setTimeout(function () { f.remove(); }, 2200);
  }
  var UI = { el: el, clone: clone, haptic: haptic, toast: toast, confetti: confetti, names: NAMES, other: other,
    color: function (r) { return r === 'teri' ? '#BE4668' : '#3F6C8F'; }, light: function (r) { return r === 'teri' ? '#F7E4E9' : '#E3ECF3'; } };

  /* ---------- úložiště her: ostrý server, nebo zkušební (v prohlížeči, ?dev) ---------- */
  var B;
  if (DEV) {
    var KEY = 'tuk:hry:dev';
    var load = function () { try { return JSON.parse(localStorage.getItem(KEY) || '[]'); } catch (e) { return []; } };
    var save = function (a) { localStorage.setItem(KEY, JSON.stringify(a)); };
    var devRole = qs.get('dev') === 'miki' ? 'miki' : 'teri';
    try { var sr = sessionStorage.getItem('tuk:hry:devrole'); if (sr) devRole = sr; } catch (e) {}
    var later = function (v) { return new Promise(function (ok) { setTimeout(function () { ok(clone(v)); }, 40); }); };
    B = {
      dev: true,
      role: function () { return devRole; },
      setRole: function (r) { devRole = r; try { sessionStorage.setItem('tuk:hry:devrole', r); } catch (e) {} },
      ready: function () { return Promise.resolve(); },
      onChange: function (fn) { window.addEventListener('storage', function (e) { if (e.key === KEY) fn(); }); },
      list: function () {
        var a = load(), done = a.filter(function (g) { return g.status === 'done'; }).sort(function (x, y) { return x.updated_at < y.updated_at ? 1 : -1; });
        var recs = []; try { recs = JSON.parse(localStorage.getItem(KEY + ':rec') || '[]'); } catch (e) {}
        return later({ role: devRole, records: recs, live: a.filter(function (g) { return g.status === 'live'; }).sort(function (x, y) { return x.updated_at < y.updated_at ? 1 : -1; }), done: done.slice(0, 12),
          score: done.map(function (g) { return { kind: g.kind, winner: g.winner, at: g.updated_at, stake: g.stake, paid: g.paid, id: g.id }; }) });
      },
      create: function (id, kind, name, state, turn, stake) {
        var a = load(), now = new Date().toISOString();
        var g = { id: id, kind: kind, name: name, state: state, turn: turn, status: 'live', winner: null, stake: stake || null, paid: false, rev: 1, by: devRole, react: null, note: null, created_at: now, updated_at: now };
        a.push(g); save(a); return later(g);
      },
      move: function (id, rev, state, turn, winner, push, note) {
        var a = load(), g = a.filter(function (x) { return x.id === id; })[0];
        if (!g) return later({ gone: true });
        if (g.rev !== rev || g.status !== 'live' || (g.turn !== 'both' && g.turn !== devRole)) return later({ conflict: true, game: g });
        g.state = state; g.turn = turn; g.rev++; g.updated_at = new Date().toISOString(); g.status = winner ? 'done' : 'live'; g.winner = winner || null;
        if (note && note.trim()) g.note = { who: devRole, txt: note.trim().slice(0, 120), at: g.updated_at };
        g._push = push || null; save(a); return later({ game: g });
      },
      record: function (kind, name, score) {
        var recs = []; try { recs = JSON.parse(localStorage.getItem(KEY + ':rec') || '[]'); } catch (e) {}
        var mine = recs.filter(function (x) { return x.kind === kind && x.who === devRole; })[0], oth = recs.filter(function (x) { return x.kind === kind && x.who !== devRole; })[0];
        var prev = mine ? mine.score : null, ob = oth ? oth.score : null;
        if (!mine) { mine = { kind: kind, who: devRole, score: score, plays: 0, at: new Date().toISOString() }; recs.push(mine); }
        mine.plays++; var rec = prev === null || score > prev; if (rec) { mine.score = score; mine.at = new Date().toISOString(); }
        localStorage.setItem(KEY + ':rec', JSON.stringify(recs));
        return later({ best: mine.score, prev: prev, other: ob, record: rec, beat: rec && ob !== null && score > ob && (prev === null || prev <= ob) });
      },
      react: function (id, e) { var a = load(), g = a.filter(function (x) { return x.id === id; })[0]; if (g) { g.react = { who: devRole, e: e, at: new Date().toISOString() }; save(a); } return later(null); },
      end: function (id, act) {
        var a = load();
        if (act === 'delete') a = a.filter(function (x) { return !(x.id === id && x.status === 'live'); });
        else a.forEach(function (x) { if (x.id === id) x.paid = act === 'paid'; });
        save(a); return later(null);
      }
    };
  } else {
    var S = function () { return window.TukSync; };
    B = {
      role: function () { return S() && S().role; },
      ready: function () { return new Promise(function (ok) { (function w() { if (S() && S().role && S().mode === 'on') ok(); else setTimeout(w, 250); })(); }); },
      onChange: function (fn) { if (S() && S().on) S().on(fn); },
      list: function () { return S().rpc('tuk_game_list'); },
      create: function (id, kind, name, state, turn, stake) { return S().rpc('tuk_game_new', { p_id: id, p_kind: kind, p_name: name, p_state: state, p_turn: turn, p_stake: stake || null }); },
      move: function (id, rev, state, turn, winner, push, note) { return S().rpc('tuk_game_move', { p_id: id, p_rev: rev, p_state: state, p_turn: turn, p_winner: winner || null, p_push: push || null, p_note: note || null }); },
      record: function (kind, name, score) { return S().rpc('tuk_record_put', { p_kind: kind, p_name: name, p_score: score }); },
      saveGet: function (kind, key) { return S().rpc('tuk_save_get', { p_kind: kind, p_key: key }); },
      savePut: function (kind, key, value) { return S().rpc('tuk_save_put', { p_kind: kind, p_key: key, p_value: value }); },
      react: function (id, e) { return S().rpc('tuk_game_react', { p_id: id, p_emoji: e }); },
      end: function (id, act) { return S().rpc('tuk_game_end', { p_id: id, p_action: act }); }
    };
  }

  /* ---------- stav ---------- */
  var A = { data: null, role: null, view: 'lobby', gid: null, inst: null, instId: null, note: '', seenReact: {}, busy: false, endShown: {}, failed: false };
  function games() { return A.data ? A.data.live.concat(A.data.done) : []; }
  function byId(id) { return games().filter(function (g) { return g.id === id; })[0] || null; }
  function put(g) {
    if (!A.data || !g) return;
    ['live', 'done'].forEach(function (k) { A.data[k] = A.data[k].filter(function (x) { return x.id !== g.id; }); });
    A.data[g.status === 'done' ? 'done' : 'live'].unshift(g);
  }
  function mkView(g) {
    return { state: g.state, me: A.role, other: other(A.role), turn: g.turn, myTurn: g.status === 'live' && (g.turn === A.role || g.turn === 'both'), done: g.status === 'done', winner: g.winner, names: NAMES, rev: g.rev, stake: g.stake, id: g.id };
  }
  var refreshing = false, lastSig = '';
  /* odhad serverového času (hry v reálném čase počítají limity z něj, ne z hodin telefonu) */
  var skew = 0, skewRtt = Infinity;
  function srvNow() { return Date.now() + skew; }
  function refresh(force) {
    if (refreshing) return Promise.resolve();
    refreshing = true; var t0 = Date.now();
    return B.list().then(function (d) {
      refreshing = false; A.failed = false;
      if (d && d.now) { var t1 = Date.now(), rtt = t1 - t0, sv = Date.parse(d.now); if (!isNaN(sv) && (rtt <= skewRtt + 120 || Math.abs(sv - (t0 + t1) / 2 - skew) > 1500)) { skew = sv - (t0 + t1) / 2; skewRtt = Math.min(skewRtt, rtt); } }
      var role = B.role() || d.role;
      var sig = JSON.stringify([role, d.live.map(function (g) { return [g.id, g.rev, g.react && g.react.at, g.paid]; }), d.done.map(function (g) { return [g.id, g.paid]; }), d.score.length, (d.records || []).map(function (x) { return [x.kind, x.who, x.score]; })]);
      if (!force && sig === lastSig && A.data) return;
      /* nepřepisuj tah, který právě odesílám */
      if (A.busy && A.data) return;
      lastSig = sig; A.data = d; A.role = role; render();
    }, function (e) { refreshing = false; if (!A.data) { A.failed = true; render(); } });
  }

  /* ---------- živé spojení otevřené hry ----------
     Jen zrychluje: „změnilo se to" → druhý telefon si stav hned stáhne ze serveru. Pravdu dál drží server; bez kanálu jede dotazování. */
  var link = null;
  function openLink(gid) {
    closeLink();
    var me = A.role, o = other(me), topic = 'hra:' + gid, bc = null, ch = null, up = false, dead = false, last = 0, bad = 0, L = { on: null };
    function heard(m) {
      if (dead || !m || m.from !== o) return;
      last = Date.now();
      if (m.e === 'hi') { if (m.ask) L.send('hi'); return; }
      if (m.e === 'bye') { last = 0; return; }
      if (m.e === 'st') { pullNow(); return; }
      if (m.e === 'say') { if (typeof m.t === 'string' && m.t.trim()) say(o, m.t.trim().slice(0, 120)); return; }
      if (L.on) { try { L.on(m); } catch (e) { console.error(e); } }
    }
    L.send = function (e, d) {
      var m = d || {}; m.e = e; m.from = me;
      try { if (bc) { bc.postMessage(m); return true; } if (ch && up) { ch.send({ type: 'broadcast', event: 'm', payload: m }); return true; } } catch (x) {}
      return false;
    };
    L.up = function () { return !!(bc || up); };
    L.peer = function () { return L.up() && Date.now() - last < 9500; };
    function open() {
      var S = window.TukSync; if (dead || !S || !S.channel) return;
      try {
        var c = ch = S.channel(topic, { config: { broadcast: { self: false, ack: false } } }); bad = Date.now();
        c.on('broadcast', { event: 'm' }, function (x) { heard(x && x.payload); });
        c.subscribe(function (st) { if (c !== ch || dead) return; var was = up; up = st === 'SUBSCRIBED'; if (up && !was) { L.send('hi', { ask: 1 }); pullNow(); } if (!up && was) bad = Date.now(); });
      } catch (e) { ch = null; }
    }
    function shut() { var c = ch; ch = null; up = false; if (c && window.TukSync && window.TukSync.removeChannel) window.TukSync.removeChannel(c); }
    if (DEV) { try { bc = new BroadcastChannel('tuk-' + topic); bc.onmessage = function (ev) { heard(ev.data); }; L.send('hi', { ask: 1 }); } catch (e) { bc = null; } } else open();
    var t = setInterval(function () {
      if (document.visibilityState !== 'visible') return;
      L.send('hi'); if (!bc && !up && Date.now() - bad > 12000) { shut(); open(); }
    }, 3000);
    function vis() { if (document.visibilityState === 'visible') L.send('hi', { ask: 1 }); else L.send('bye'); }
    document.addEventListener('visibilitychange', vis);
    L.close = function () { L.send('bye'); dead = true; clearInterval(t); document.removeEventListener('visibilitychange', vis); if (bc) bc.close(); shut(); };
    link = L; return L;
  }
  function closeLink() { if (link) { var l = link; link = null; l.close(); } closeSay(); }
  /* stáhni stav hned; když zrovna běží starší dotaz, zeptej se po něm ještě jednou */
  function pullNow() { if (refreshing || A.busy) { setTimeout(pullNow, 80); return; } refresh(); }

  /* ---------- zprávy v živých hrách ---------- */
  var sayBox = null, sayDraft = '';
  function say(who, txt) {
    var old = document.querySelector('.h-say'); if (old) old.remove();
    var b = el('div', { class: 'h-say', role: 'status' }, [el('b', { text: (who === A.role ? 'Ty' : NAMES[who]) + ': ' }), el('span', { text: txt })]);
    b.style.borderColor = UI.color(who); document.body.appendChild(b); if (who !== A.role) haptic(12);
    setTimeout(function () { b.remove(); }, 4200 + txt.length * 40);
  }
  function closeSay() { if (sayBox) { sayBox.remove(); sayBox = null; } }
  function toggleSay() {
    if (sayBox) { closeSay(); return; }
    var inp = el('input', { class: 'h-input', placeholder: 'Napiš zprávu…', maxlength: '120', enterkeyhint: 'send', 'aria-label': 'Zpráva', oninput: function () { sayDraft = inp.value; } });
    inp.value = sayDraft;
    function go() {
      var t = inp.value.trim(); if (!t) return;
      /* druhý není připojený → zpráva odejde s příštím tahem */
      if (link && link.peer() && link.send('say', { t: t })) say(A.role, t); else { A.note = t; toast('Druhý teď není ve hře. Zpráva odejde s tvým příštím tahem.'); }
      sayDraft = ''; closeSay();
    }
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
    var row = el('div', { style: 'display:flex;gap:6px;justify-content:space-between' });
    EMOJI.forEach(function (e) { row.appendChild(el('button', { class: 'h-emo', 'aria-label': 'Reakce ' + e, text: e, onclick: function () { react(e); closeSay(); } })); });
    sayBox = el('div', { class: 'h-saybox' }, [el('div', { style: 'display:flex;gap:8px' }, [inp, el('button', { class: 'h-btn', style: 'height:40px;padding:0 16px;flex-shrink:0', text: 'Poslat', onclick: go })]), row]);
    document.body.appendChild(sayBox); inp.focus();
  }
  function react(e) { haptic(8); fly(e); B.react(A.gid, e).then(function () { if (link) link.send('st'); }).catch(function () {}); }

  /* ---------- tah ---------- */
  function commit(gid, mutator, o) {
    var tries = 0, quiet = o && o.quiet;
    function attempt() {
      var g = byId(gid); if (!g || g.status !== 'live') return Promise.resolve(null);
      var draft = clone(g.state), res;
      try { res = mutator(draft, mkView(g)); } catch (e) { console.error(e); return Promise.reject(e); }
      if (!res) return Promise.resolve(null);
      var prev = clone(g), note = A.note; A.busy = true;
      /* optimisticky hned ukaž */
      var opt = clone(g); opt.state = draft; opt.turn = res.turn; if (res.winner) { opt.status = 'done'; opt.winner = res.winner; } opt._pending = true; put(opt); syncGame();
      return B.move(gid, g.rev, draft, res.turn, res.winner || null, res.push || null, note).then(function (out) {
        A.busy = false;
        if (out && out.game && !out.conflict) { A.note = ''; saveNote(gid, ''); put(out.game); lastSig = ''; if (link && A.gid === gid) link.send('st'); syncGame(); return mkView(out.game); }
        if (out && out.conflict && out.game) { put(out.game); syncGame(); if (++tries < 4 && (out.game.turn === 'both' || out.game.turn === A.role) && out.game.status === 'live') return attempt(); if (!quiet) toast('Tah se nepovedl, zkus to znovu.'); return null; }
        put(prev); syncGame(); if (!quiet) toast('Hra už neexistuje.'); return null;
      }, function (e) { A.busy = false; put(prev); syncGame(); if (!quiet) toast('Tah se neodeslal. Zkontroluj připojení.'); return (o && o.fail) ? Promise.reject(e) : null; });
    }
    return attempt();
  }

  /* ---------- vykreslení ---------- */
  function header(title, sub, onBack, right) {
    return el('div', 'h-top h-wrap', [
      el('button', { class: 'h-round', 'aria-label': 'Zpět', onclick: onBack }, svgBack()),
      el('div', { style: 'flex:1 1 0;min-width:0' }, [el('div', { class: 'h-title', text: title }), sub ? el('div', { class: 'h-sub', text: sub }) : null]),
      right || null
    ]);
  }
  function svgBack() { var d = el('div'); d.innerHTML = '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#6E595F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 6l-6 6 6 6"></path></svg>'; return d.firstChild; }
  function goHome() { if (window.__tukBack) window.__tukBack(A.role === 'miki' ? 'tvuj.html' : './'); else if (history.length > 1 && document.referrer) history.back(); else location.href = A.role === 'miki' ? 'tvuj.html' : './'; }

  function render() {
    if (A.view === 'game' && A.gid && byId(A.gid)) { renderGame(); return; }
    if (A.view === 'solo' && A.sid && solos[A.sid]) { renderSolo(); return; }
    A.view = 'lobby'; unmount(); renderLobby();
  }
  function unmount() { closeLink(); if (A.inst && A.inst.destroy) { try { A.inst.destroy(); } catch (e) {} } A.inst = null; A.instId = null; }

  function scoreOf() {
    var s = { teri: 0, miki: 0, draw: 0 }, streak = { who: null, n: 0 }, list = (A.data && A.data.score) || [];
    list.forEach(function (x) { if (s[x.winner] !== undefined) s[x.winner]++; });
    for (var i = 0; i < list.length; i++) { var w = list[i].winner; if (w === 'draw') continue; if (!streak.who) { streak.who = w; streak.n = 1; } else if (w === streak.who) streak.n++; else break; }
    return { s: s, streak: streak, n: list.length };
  }

  function renderLobby() {
    root.textContent = '';
    root.appendChild(header('Hry', 'jen my dva · na tahy', goHome));
    var sc = el('div', 'h-scroll'), w = el('div', 'h-wrap');
    sc.appendChild(w); root.appendChild(sc);
    if (!A.data) { w.appendChild(el('div', { style: 'padding:60px 10px;text-align:center;color:var(--soft);font-size:14px', text: A.failed ? 'Hry se nepodařilo načíst. Zkontroluj připojení.' : 'Načítám…' })); devBar(); return; }
    var me = A.role, o = other(me), so = scoreOf();
    /* skóre */
    var lead = so.s.teri === so.s.miki ? 'Je to vyrovnané' : (NAMES[so.s.teri > so.s.miki ? 'teri' : 'miki'] + ' vede');
    w.appendChild(el('div', { class: 'h-card', style: 'padding:18px 20px;display:flex;align-items:center;gap:14px' }, [
      el('div', { style: 'flex:1 1 0;text-align:center' }, [el('div', { style: 'font-size:12px;font-weight:600;color:var(--teri)', text: 'Teri' }), el('div', { style: 'font-family:var(--serif);font-size:40px;font-weight:600;line-height:1.1', text: String(so.s.teri) })]),
      el('div', { style: 'text-align:center;min-width:110px' }, [
        el('div', { style: 'font-size:13px;font-weight:600', text: so.n ? lead : 'Zatím 0 : 0' }),
        el('div', { style: 'font-size:12px;color:var(--muted);margin-top:3px', text: so.streak.n >= 2 ? (NAMES[so.streak.who] + ' ' + so.streak.n + '× v řadě 🔥') : (so.n ? so.n + ' ' + (so.n === 1 ? 'zápas' : so.n < 5 ? 'zápasy' : 'zápasů') + (so.s.draw ? ' · ' + so.s.draw + '× remíza' : '') : 'vyzvi ' + (o === 'teri' ? 'Teri' : 'Mikiho')) })
      ]),
      el('div', { style: 'flex:1 1 0;text-align:center' }, [el('div', { style: 'font-size:12px;font-weight:600;color:var(--miki)', text: 'Miki' }), el('div', { style: 'font-family:var(--serif);font-size:40px;font-weight:600;line-height:1.1', text: String(so.s.miki) })])
    ]));
    /* rozehrané */
    var mine = A.data.live.filter(function (g) { return g.turn === me || g.turn === 'both'; }), theirs = A.data.live.filter(function (g) { return g.turn === o; });
    function rowOf(g, hot) {
      var m = mods[g.kind] || { icon: '🎲' };
      return el('button', { class: 'h-row', style: hot ? 'border-color:var(--rose);box-shadow:0 0 0 1px var(--rose) inset' : '', onclick: function () { openGame(g.id); } }, [
        el('div', { class: 'h-ico', text: m.icon }),
        el('div', { style: 'flex:1 1 0;min-width:0' }, [
          el('div', { style: 'font-size:15px;font-weight:600', text: g.name }),
          el('div', { style: 'font-size:12px;color:var(--muted);margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis', text: (g.stake ? 'o: ' + g.stake + ' · ' : '') + ago(g.updated_at) })
        ]),
        el('div', { class: 'h-pill', style: hot ? 'background:var(--rose);color:#fff;border-color:var(--rose)' : 'color:var(--muted)', text: hot ? 'Hraj' : 'čeká' })
      ]);
    }
    if (mine.length) { w.appendChild(el('div', { class: 'h-sec', text: 'Jsi na tahu' })); var b1 = el('div', { style: 'display:flex;flex-direction:column;gap:10px' }); mine.forEach(function (g) { b1.appendChild(rowOf(g, true)); }); w.appendChild(b1); }
    if (theirs.length) { w.appendChild(el('div', { class: 'h-sec', text: 'Čeká se na ' + (o === 'teri' ? 'Teri' : 'Mikiho') })); var b2 = el('div', { style: 'display:flex;flex-direction:column;gap:10px' }); theirs.forEach(function (g) { b2.appendChild(rowOf(g, false)); }); w.appendChild(b2); }
    if (!A.data.live.length && !so.n) w.appendChild(el('div', { style: 'margin:16px 4px 0;font-size:14px;line-height:1.5;color:var(--muted)', text: 'Vyber hru a vyzvi ' + (o === 'teri' ? 'Teri' : 'Mikiho') + '. Hraje se na tahy — odehraješ, kdy máš chvilku, a ' + (o === 'teri' ? 'Teri' : 'Mikimu') + ' přijde upozornění. Můžete hrát i o kupón.' }));
    /* nová hra */
    w.appendChild(el('div', { class: 'h-sec', text: 'Nová hra' }));
    var grid = el('div', 'h-grid');
    order.forEach(function (id) {
      var m = mods[id];
      grid.appendChild(el('button', { class: 'h-tile', 'data-game': id, onclick: function () { newSheet(m); } }, [
        el('div', { style: 'font-size:30px;line-height:1', text: m.icon }),
        el('div', { style: 'font-size:15px;font-weight:600;margin-top:4px', text: m.name }),
        el('div', { style: 'font-size:12px;color:var(--muted);line-height:1.35', text: m.blurb || '' }),
        (function () {
          var t = { teri: 0, miki: 0 }; (A.data.score || []).forEach(function (x) { if (x.kind === id && t[x.winner] !== undefined) t[x.winner]++; });
          if (!t.teri && !t.miki) return null;
          return el('div', { style: 'margin-top:auto;padding-top:6px;font-size:12px;font-weight:600;display:flex;gap:6px;align-items:center' }, [
            el('span', { style: 'color:var(--teri)', text: 'Teri ' + t.teri }), el('span', { style: 'color:var(--soft)', text: ':' }), el('span', { style: 'color:var(--miki)', text: t.miki + ' Miki' })]);
        })()
      ]));
    });
    w.appendChild(grid);
    /* hry na rekord */
    if (soloOrder.length) {
      w.appendChild(el('div', { class: 'h-sec', text: 'Na rekord' }));
      var sg = el('div', 'h-grid');
      soloOrder.forEach(function (id) {
        var m = solos[id], b = bestOf(id), lead = b.teri === null && b.miki === null ? null : ((b.teri || 0) === (b.miki || 0) ? 'draw' : ((b.teri || 0) > (b.miki || 0) ? 'teri' : 'miki'));
        sg.appendChild(el('button', { class: 'h-tile', 'data-solo': id, onclick: function () { openSolo(id); } }, [
          el('div', { style: 'font-size:30px;line-height:1', text: m.icon }),
          el('div', { style: 'font-size:15px;font-weight:600;margin-top:4px', text: m.name }),
          el('div', { style: 'font-size:12px;color:var(--muted);line-height:1.35', text: m.blurb || '' }),
          el('div', { style: 'margin-top:auto;padding-top:6px;font-size:12px;font-weight:600;display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, lead === null ? [el('span', { style: 'color:var(--soft)', text: 'zatím bez rekordu' })] : [
            el('span', { style: 'color:var(--teri)', text: (lead === 'teri' ? '👑 ' : '') + 'Teri ' + (b.teri === null ? '–' : b.teri) }), el('span', { style: 'color:var(--soft)', text: '·' }),
            el('span', { style: 'color:var(--miki)', text: (lead === 'miki' ? '👑 ' : '') + 'Miki ' + (b.miki === null ? '–' : b.miki) })])
        ]));
      });
      w.appendChild(sg);
    }
    /* dluhy ze sázek */
    var debts = (A.data.score || []).filter(function (x) { return x.stake && !x.paid && (x.winner === 'teri' || x.winner === 'miki'); });
    if (debts.length) {
      w.appendChild(el('div', { class: 'h-sec', text: 'Vyhrané sázky' }));
      var bd = el('div', { style: 'display:flex;flex-direction:column;gap:10px' });
      debts.slice(0, 8).forEach(function (x) {
        var loser = other(x.winner);
        bd.appendChild(el('div', { class: 'h-row', style: 'cursor:default' }, [
          el('div', { class: 'h-ico', text: '🎁' }),
          el('div', { style: 'flex:1 1 0;min-width:0' }, [
            el('div', { style: 'font-size:15px;font-weight:600', text: x.stake }),
            el('div', { style: 'font-size:12px;color:var(--muted);margin-top:2px', text: NAMES[loser] + ' dluží ' + (x.winner === 'teri' ? 'Teri' : 'Mikimu') + ' · ' + ((mods[x.kind] || {}).name || 'hra') })
          ]),
          el('button', { class: 'h-chip', text: 'Splněno ✓', onclick: function () { B.end(x.id, 'paid').then(function () { toast('Sázka splněna ♥'); refresh(true); }); } })
        ]));
      });
      w.appendChild(bd);
    }
    /* poslední zápasy */
    if (A.data.done.length) {
      w.appendChild(el('div', { class: 'h-sec', text: 'Poslední zápasy' }));
      var bh = el('div', { style: 'display:flex;flex-direction:column;gap:10px' });
      A.data.done.slice(0, 6).forEach(function (g) {
        var m = mods[g.kind] || { icon: '🎲' };
        bh.appendChild(el('button', { class: 'h-row', onclick: function () { openGame(g.id); } }, [
          el('div', { class: 'h-ico', text: m.icon }),
          el('div', { style: 'flex:1 1 0;min-width:0' }, [
            el('div', { style: 'font-size:15px;font-weight:600', text: g.name }),
            el('div', { style: 'font-size:12px;color:var(--muted);margin-top:2px', text: ago(g.updated_at) + (g.stake ? ' · o: ' + g.stake : '') })
          ]),
          el('div', { class: 'h-pill', style: g.winner === 'draw' ? 'color:var(--muted)' : ('color:' + UI.color(g.winner)), text: g.winner === 'draw' ? 'remíza' : NAMES[g.winner] + ' 🏆' })
        ]));
      });
      w.appendChild(bh);
    }
    devBar();
  }

  function newSheet(m) {
    var o = other(A.role), stake = null, first = 'rnd', custom;
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    function chips(list, get, set) {
      var box = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' });
      function draw() { box.textContent = ''; list.forEach(function (x) { box.appendChild(el('button', { class: 'h-chip' + (get() === x[0] ? ' on' : ''), text: x[1], onclick: function () { set(x[0]); draw(); } })); }); }
      draw(); return box;
    }
    sh.appendChild(el('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:6px' }, [el('div', { class: 'h-ico', style: 'background:var(--card)', text: m.icon }), el('div', null, [el('div', { class: 'h-title', text: m.name }), el('div', { class: 'h-sub', text: m.blurb || '' })])]));
    sh.appendChild(el('div', { class: 'h-sec', text: 'O co hrajete' }));
    custom = el('input', { class: 'h-input', style: 'flex:none;width:100%;margin-top:10px;display:none', placeholder: 'Vlastní sázka…', maxlength: '50' });
    sh.appendChild(chips([[null, 'Jen tak']].concat(STAKES.map(function (s) { return [s, s]; })).concat([['__c', 'Vlastní…']]), function () { return stake; }, function (v) { stake = v; custom.style.display = v === '__c' ? 'block' : 'none'; if (v === '__c') setTimeout(function () { custom.focus(); }, 30); }));
    sh.appendChild(custom);
    /* hra může do výzvy přidat vlastní nastavení: options(ctx) → { get() } */
    var extra = null;
    if (m.options) { try { extra = m.options({ el: el, chips: chips, sheet: sh, me: A.role, other: o, names: NAMES }); } catch (e) { console.error(e); } }
    sh.appendChild(el('div', { class: 'h-sec', text: 'Kdo začíná' }));
    sh.appendChild(chips([['rnd', 'Náhodně'], ['me', 'Já'], ['o', NAMES[o]]], function () { return first; }, function (v) { first = v; }));
    var go = el('button', { class: 'h-btn', style: 'margin-top:22px;width:100%', text: 'Vyzvat ' + (o === 'teri' ? 'Teri' : 'Mikiho'), onclick: function () {
      go.setAttribute('disabled', ''); go.textContent = 'Zakládám…';
      var st = stake === '__c' ? custom.value.trim() : stake;
      var f = first === 'me' ? A.role : first === 'o' ? o : (Math.random() < 0.5 ? 'teri' : 'miki');
      startGame(m, f, st || null, extra && extra.get ? extra.get() : null).then(function () { bg.remove(); }, function () { go.removeAttribute('disabled'); go.textContent = 'Zkusit znovu'; toast('Hru se nepodařilo založit.'); });
    } });
    sh.appendChild(go);
    bg.appendChild(sh); document.body.appendChild(bg);
  }
  function startGame(m, first, stake, opts) {
    var ctx0 = { first: first, players: ['teri', 'miki'], me: A.role, opts: opts || null };
    var state = m.create(ctx0), turn = m.firstTurn ? m.firstTurn(state, ctx0) : first;
    return B.create(uuid(), m.id, m.name, state, turn, stake).then(function (g) { put(g); lastSig = ''; openGame(g.id); });
  }

  /* ---------- hry na rekord (jeden hráč, společná tabulka) ---------- */
  function bestOf(kind) {
    var b = { teri: null, miki: null }; ((A.data && A.data.records) || []).forEach(function (x) { if (x.kind === kind && b[x.who] !== undefined) b[x.who] = x.score; });
    return b;
  }
  function soloInfo(id) { var b = bestOf(id); return { me: A.role, other: other(A.role), best: b, myBest: b[A.role], otherBest: b[other(A.role)], names: NAMES }; }
  function openSolo(id) { A.view = 'solo'; A.sid = id; try { history.pushState({ solo: id }, ''); A.hist = true; } catch (e) { A.hist = false; } render(); }
  var soloDom = null;
  function soloStrip() {
    if (!soloDom) return; var b = bestOf(A.sid), m = solos[A.sid], box = soloDom.strip; box.textContent = '';
    ['teri', 'miki'].forEach(function (r) {
      var lead = b[r] !== null && (b[other(r)] === null || b[r] > b[other(r)]);
      box.appendChild(el('div', { style: 'flex:1 1 0;min-width:0;padding:9px 12px;border-radius:16px;background:' + (r === A.role ? UI.light(r) : 'var(--card)') + ';border:1px solid ' + (r === A.role ? UI.color(r) : 'var(--line)') + ';display:flex;align-items:baseline;gap:8px', 'data-best': r }, [
        el('span', { style: 'font-size:12px;font-weight:600;color:' + UI.color(r), text: (lead ? '👑 ' : '') + NAMES[r] + (r === A.role ? ' (ty)' : '') }),
        el('span', { style: 'margin-left:auto;font-family:var(--serif);font-size:20px;font-weight:600', text: b[r] === null ? '–' : String(b[r]) }),
        el('span', { style: 'font-size:11px;color:var(--muted)', text: b[r] === null ? '' : (m.unit || '') })
      ]));
    });
  }
  function renderSolo() {
    var m = solos[A.sid];
    if (A.instId !== 'solo:' + A.sid) {
      unmount(); root.textContent = '';
      var more = el('button', { class: 'h-round', 'aria-label': 'Pravidla', onclick: function () { soloMenu(m); } }, '⋯');
      var stage = el('div', 'h-stage'), strip = el('div', { style: 'display:flex;gap:8px' });
      root.appendChild(header(m.name, 'na rekord · kdo dá víc', closeGame, more));
      root.appendChild(el('div', 'h-game', [stage, el('div', 'h-foot h-wrap', [strip])]));
      soloDom = { stage: stage, strip: strip }; gameDom = null; A.instId = 'solo:' + A.sid;
      var api = { toast: toast, haptic: haptic, confetti: confetti, ui: UI, info: function () { return soloInfo(m.id); },
        store: B.saveGet ? { get: function (key) { return B.saveGet(m.id, key); }, set: function (key, value) { return B.savePut(m.id, key, value); } } : null,
        submit: function (score) {
          score = Math.max(0, Math.round(Number(score) || 0));
          return B.record(m.id, m.name, score).then(function (r) {
            r = r || {}; A.data.records = (A.data.records || []).filter(function (x) { return !(x.kind === m.id && x.who === A.role); });
            A.data.records.push({ kind: m.id, who: A.role, score: r.best === undefined ? score : r.best }); lastSig = ''; soloStrip();
            if (r.record && r.prev !== null) confetti();
            if (r.beat) toast('Překonal' + (fem(A.role) ? 'a' : '') + ' jsi ' + (other(A.role) === 'teri' ? 'Teri' : 'Mikiho') + '! 👑');
            return { best: r.best, prev: r.prev, other: r.other, record: !!r.record, beat: !!r.beat };
          }, function () { toast('Výsledek se neuložil. Zkontroluj připojení.'); return { best: null, record: false, beat: false, failed: true }; });
        } };
      try { A.inst = m.mount(stage, api, soloInfo(m.id)) || null; } catch (e) { console.error(e); stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--warn)', text: 'Hra se nenačetla.' })); }
      devBar();
    }
    soloStrip();
    if (A.inst && A.inst.update) { try { A.inst.update(soloInfo(m.id)); } catch (e) { console.error(e); } }
  }
  function soloMenu(m) {
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    sh.appendChild(el('div', { class: 'h-title', text: m.name }));
    sh.appendChild(el('div', { style: 'font-size:14px;line-height:1.5;color:var(--muted);margin:10px 0 16px;white-space:pre-line', text: (m.rules || m.blurb || '') + '\n\nHraje každý sám. Počítá se nejlepší výsledek — když toho druhého překonáš, přijde mu upozornění.' }));
    sh.appendChild(el('button', { class: 'h-btn dark', style: 'width:100%', text: 'Zavřít', onclick: function () { bg.remove(); } }));
    bg.appendChild(sh); document.body.appendChild(bg);
  }

  function noteKey(id) { return 'tuk:vzkaz:' + id; }
  function saveNote(id, t) { try { if (t) localStorage.setItem(noteKey(id), t); else localStorage.removeItem(noteKey(id)); } catch (e) {} }
  function openGame(id) { A.view = 'game'; A.gid = id; A.note = ''; try { A.note = localStorage.getItem(noteKey(id)) || ''; } catch (e) {} try { history.pushState({ hra: id }, ''); A.hist = true; } catch (e) { A.hist = false; } render(); }
  function closeGame() { if (A.hist) { A.hist = false; try { history.back(); return; } catch (e) {} } leaveGame(); }
  function leaveGame() { A.view = 'lobby'; A.gid = null; A.sid = null; unmount(); render(); refresh(true); }
  window.addEventListener('popstate', function () { if (A.view === 'game' || A.view === 'solo') { A.hist = false; leaveGame(); } });

  var gameDom = null;
  function renderGame() {
    var g = byId(A.gid), m = mods[g.kind];
    if (A.instId !== g.id) {
      unmount(); root.textContent = '';
      var more = el('button', { class: 'h-round', 'aria-label': 'Možnosti', onclick: function () { gameMenu(byId(A.gid)); } }, '⋯');
      /* živé hry: nápověda vedle „…", podtitul jen když se o něco hraje */
      if (m && m.live && m.help) more = el('div', { style: 'display:flex;gap:8px;flex-shrink:0' }, [el('button', { class: 'h-round', 'aria-label': 'Jak se hraje', style: 'font-weight:600;font-size:16px;color:#6E595F', onclick: function () { m.help(el); } }, '?'), more]);
      if (m && m.live) {
        var sayB = el('button', { class: 'h-round', 'aria-label': 'Poslat zprávu', 'data-say': '1', onclick: function () { toggleSay(); } });
        sayB.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>';
        more = el('div', { style: 'display:flex;gap:8px;flex-shrink:0' }, [sayB, more]);
      }
      var top = header(g.name, g.stake ? 'hraje se o: ' + g.stake : (m && m.live ? '' : 'jen tak'), closeGame, more);
      var status = el('div', { class: 'h-wrap', style: 'padding:2px 20px 8px;display:flex;justify-content:center;flex-shrink:0' });
      var stage = el('div', 'h-stage');
      var noteBox = el('div', { style: 'display:none' });
      var input = el('input', { class: 'h-input', placeholder: 'Vzkaz k tahu…', maxlength: '120', 'aria-label': 'Vzkaz k tahu', oninput: function () { A.note = input.value; saveNote(A.gid, A.note); } });
      var emo = el('div', 'h-emorow');
      EMOJI.forEach(function (e) { emo.appendChild(el('button', { class: 'h-emo', 'aria-label': 'Reakce ' + e, text: e, onclick: function () { react(e); } })); });
      emo.appendChild(input);
      var foot = el('div', 'h-foot h-wrap', [noteBox, emo]);
      var wrap = el('div', 'h-game', [status, stage, foot]);
      root.appendChild(top); root.appendChild(wrap);
      gameDom = { status: status, stage: stage, noteBox: noteBox, input: input, foot: foot, emo: emo, end: null, live: !!(m && m.live) };
      if (gameDom.live) { status.style.display = 'none'; foot.style.display = 'none'; }
      A.instId = g.id;
      if (!m) { stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--muted)', text: 'Tuhle hru tahle verze appky ještě neumí. Zavři a otevři Ťuk znovu.' })); }
      else {
        var api = { commit: function (mut, o) { return commit(g.id, mut, o); }, toast: toast, haptic: haptic, confetti: confetti, ui: UI };
        api.link = openLink(g.id);
        if (m.live) liveApi(api, g, m);
        try { A.inst = m.mount(stage, api, mkView(g)) || null; } catch (e) { console.error(e); stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--warn)', text: 'Hra se nenačetla.' })); }
      }
      devBar();
    }
    syncGame();
  }
  function syncGame() {
    if (A.view !== 'game' || !gameDom) return;
    var g = byId(A.gid); if (!g) { leaveGame(); return; }
    var v = mkView(g), o = v.other;
    /* stavový řádek */
    gameDom.status.textContent = '';
    var txt, col;
    if (v.done) { txt = g.winner === 'draw' ? 'Remíza' : (g.winner === v.me ? 'Vyhráváš 🎉' : NAMES[g.winner] + ' vyhrává'); col = g.winner === 'draw' ? '#9B868B' : UI.color(g.winner); }
    else if (g.turn === 'both') { txt = 'Hrajete oba'; col = '#E8B23A'; }
    else if (v.myTurn) { txt = 'Jsi na tahu'; col = UI.color(v.me); }
    else { txt = 'Hraje ' + NAMES[o] + '…'; col = UI.color(o); }
    gameDom.status.appendChild(el('div', { class: 'h-pill', 'data-status': v.done ? 'done' : (v.myTurn ? 'my' : 'wait') }, [el('span', { class: 'h-dot', style: 'background:' + col + (v.myTurn && !v.done ? ';animation:hPulse 1.4s ease infinite' : '') }), txt]));
    /* vzkaz od druhého */
    if (g.note && g.note.who === o && g.note.txt) { gameDom.noteBox.style.display = 'block'; gameDom.noteBox.className = 'h-note'; gameDom.noteBox.textContent = NAMES[o] + ': ' + g.note.txt; }
    else gameDom.noteBox.style.display = 'none';
    if (gameDom.live && g.note && g.note.who === o && g.note.txt) {
      var nk = 'tuk:say:' + g.id, nv = String(g.note.at || g.note.txt), sn = null; try { sn = localStorage.getItem(nk); } catch (e) {}
      if (sn !== nv) { try { localStorage.setItem(nk, nv); } catch (e) {} if (gameDom.noteSeen !== nv) { gameDom.noteSeen = nv; say(o, g.note.txt); } }
    }
    if (document.activeElement !== gameDom.input) gameDom.input.value = A.note || '';
    /* reakce od druhého */
    if (g.react && g.react.who === o && A.seenReact[g.id] !== g.react.at) {
      var fresh = (Date.now() - new Date(g.react.at).getTime()) < 5 * 60 * 1000;
      if (A.seenReact[g.id] !== undefined || fresh) { fly(g.react.e, NAMES[o]); haptic(12); }
      A.seenReact[g.id] = g.react.at;
    } else if (A.seenReact[g.id] === undefined) A.seenReact[g.id] = (g.react && g.react.at) || null;
    /* hra */
    if (A.inst && A.inst.update) { try { A.inst.update(v); } catch (e) { console.error(e); } }
    /* konec (živé hry si výsledek kreslí samy) */
    if (v.done && !gameDom.end && !gameDom.live) {
      var won = g.winner === v.me;
      if (won && !A.endShown[g.id] && !g._pending) confetti();
      A.endShown[g.id] = true;
      var m = mods[g.kind];
      var card = el('div', 'h-end', [
        el('div', { style: 'font-family:var(--serif);font-size:22px;font-weight:600', text: g.winner === 'draw' ? 'Remíza' : (won ? 'Vyhrál' + (fem(v.me) ? 'a' : '') + ' jsi! 🎉' : NAMES[g.winner] + ' vyhrál' + (fem(g.winner) ? 'a' : '')) }),
        el('div', { style: 'font-size:13px;color:var(--muted);margin-top:4px;line-height:1.4', text: g.stake ? (g.winner === 'draw' ? 'Sázka „' + g.stake + '" propadá.' : NAMES[other(g.winner)] + ' dluží ' + (g.winner === 'teri' ? 'Teri' : 'Mikimu') + ': ' + g.stake) : 'Hrálo se jen tak.' }),
        el('div', { style: 'display:flex;gap:10px;margin-top:14px' }, [
          m ? el('button', { class: 'h-btn', style: 'flex:1 1 0', text: 'Odveta', onclick: function () { var loser = g.winner === 'draw' ? other(g.by) : other(g.winner); A.view = 'lobby'; startGame(m, loser, g.stake); } }) : null,
          el('button', { class: 'h-btn ghost', style: 'flex:1 1 0', text: 'Zpět do her', onclick: closeGame }),
          null
        ])
      ]);
      gameDom.end = card; gameDom.foot.insertBefore(card, gameDom.foot.firstChild); gameDom.input.style.display = 'none'; gameDom.emo.style.justifyContent = 'center';
    }
  }
  /* ---------- rozšíření pro hry v reálném čase (m.live) ---------- */
  function liveApi(api, g, m) {
    api.dev = !!B.dev; api.now = srvNow;
    api.refresh = function (force) { return refresh(force); };
    /* čerstvý stav hry přišel živým kanálem dřív než dotazem */
    api.apply = function (row) {
      if (!row || row.id !== g.id || !A.data || A.busy) return false;
      var cur = byId(row.id); if (cur && !(row.rev > cur.rev) && !cur._pending) return false;
      put(row); lastSig = ''; if (A.view === 'game' && A.gid === row.id) syncGame(); return true;
    };
    api.game = function () { return byId(g.id); };
    api.games = function () { return A.data ? A.data.live.slice() : []; };
    api.open = function (id) { if (!byId(id)) return refresh(true).then(function () { if (byId(id)) { A.view = 'lobby'; openGame(id); return true; } return false; }); A.view = 'lobby'; openGame(id); return Promise.resolve(true); };
    api.close = closeGame;
    api.cancel = function () { return B.end(g.id, 'delete').then(function () { if (A.data) A.data.live = A.data.live.filter(function (x) { return x.id !== g.id; }); closeGame(); }); };
    api.rematch = function (first, opts) { A.view = 'lobby'; return startGame(m, first, g.stake, opts); };
    api.menu = function () { gameMenu(byId(g.id)); };
    api.stake = g.stake; api.by = g.by;
    api.store = { get: function (key) { return B.saveGet ? B.saveGet(m.id, key) : Promise.resolve(null); }, set: function (key, value) { return B.savePut ? B.savePut(m.id, key, value) : Promise.resolve(null); } };
    api.net = { channel: function (topic, opts) { var S = window.TukSync; return S && S.channel ? S.channel(topic, opts) : null; }, remove: function (ch) { var S = window.TukSync; if (S && S.removeChannel) S.removeChannel(ch); } };
  }

  function gameMenu(g) {
    if (!g) return;
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    var m = mods[g.kind];
    sh.appendChild(el('div', { class: 'h-title', text: g.name }));
    if (m && m.rules) sh.appendChild(el('div', { style: 'font-size:14px;line-height:1.5;color:var(--muted);margin:10px 0 4px;white-space:pre-line', text: m.rules }));
    var col = el('div', { style: 'display:flex;flex-direction:column;gap:10px;margin-top:16px' });
    if (g.status === 'live') {
      var del = el('button', { class: 'h-btn ghost', style: 'color:var(--warn)', text: 'Zrušit tuhle hru', onclick: function () {
        if (del.dataset.sure !== '1') { del.dataset.sure = '1'; del.textContent = 'Opravdu zrušit? Ťukni znovu'; return; }
        B.end(g.id, 'delete').then(function () { bg.remove(); toast('Hra zrušena.'); A.data.live = A.data.live.filter(function (x) { return x.id !== g.id; }); closeGame(); });
      } });
      col.appendChild(del);
    }
    col.appendChild(el('button', { class: 'h-btn dark', text: 'Zavřít', onclick: function () { bg.remove(); } }));
    sh.appendChild(col); bg.appendChild(sh); document.body.appendChild(bg);
  }

  /* ---------- zkušební přepínač hráče (?dev) ---------- */
  function devBar() {
    if (!DEV) return;
    var old = document.getElementById('h-dev'); if (old) old.remove();
    var b = el('button', { id: 'h-dev', style: 'all:unset;position:fixed;right:70px;top:calc(4px + env(safe-area-inset-top));z-index:800;cursor:pointer;padding:5px 10px;border-radius:12px;background:#2B1E22;color:#fff;font:600 11px Inter,sans-serif;opacity:.85', text: 'hraju za: ' + NAMES[B.role()] + ' ⇄', onclick: function () {
      B.setRole(other(B.role())); A.role = B.role(); A.instId = null; lastSig = ''; refresh(true).then(function () { A.instId = null; render(); });
    } });
    document.body.appendChild(b);
  }

  /* ---------- registrace her a start ---------- */
  window.TukGames = {
    ui: UI,
    register: function (m) { if (!m || !m.id || mods[m.id]) return; mods[m.id] = m; order.push(m.id); if (A.data && A.view === 'lobby') renderLobby(); },
    registerSolo: function (m) { if (!m || !m.id || solos[m.id]) return; solos[m.id] = m; soloOrder.push(m.id); if (A.data && A.view === 'lobby') renderLobby(); },
    /* pro testy */
    _debug: function () { return { A: A, mods: mods, B: B, refresh: refresh, openGame: openGame }; }
  };
  renderLobby();
  B.ready().then(function () {
    A.role = B.role();
    B.onChange(function () { refresh(); });
    /* odkaz z notifikace (?g=): když první načtení selže, zkoušej to dál, dokud se hra nenajde nebo neotevřeš něco jiného */
    var wantT = Date.now();
    (function openWant() {
      refresh(true).then(function () {
        var want = qs.get('g'); if (want && A.view === 'lobby') { if (byId(want)) openGame(want); else if (Date.now() - wantT < 15000) setTimeout(openWant, 900); }
        var ws = qs.get('solo'); if (ws && solos[ws] && A.view === 'lobby') openSolo(ws);
      });
    })();
    /* v otevřené hře bez živého kanálu se ptej častěji */
    var tickN = 0;
    setInterval(function () { if (document.visibilityState !== 'visible') return; tickN++; if ((link && !link.up()) || tickN % 3 === 0) refresh(); }, DEV ? 400 : 1400);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') refresh(true); });
  });
})();
