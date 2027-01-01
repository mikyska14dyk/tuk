/* Ťuk — sdílená data mezi dvěma telefony (Supabase). */
(function () {
  var CFG = window.TUK_CFG;
  if (!CFG || !window.supabase) return;
  var LSC = 'tuk:sync:cache', LSO = 'tuk:sync:outbox';
  var NAME = { teri: 'Teri', miki: 'Miki' };
  var S = {
    mode: 'loading', role: null, v: 0, loaded: false,
    data: { events: [], lists: [], items: [], moods: [] },
    _ls: [], _out: [], _busy: false, _pulling: false, _again: false, _fails: 0, _first: true
  };
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  S.today = function (d) { d = d || new Date(); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  S.dayOf = function (iso) { return S.today(new Date(iso)); };
  S.hm = function (iso) { var d = new Date(iso); return d.getHours() + ':' + pad(d.getMinutes()); };
  S.uuid = function () {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    var b = new Uint8Array(16); (window.crypto || {}).getRandomValues ? crypto.getRandomValues(b) : b.forEach(function (_, i) { b[i] = Math.random() * 256; });
    b[6] = (b[6] & 15) | 64; b[8] = (b[8] & 63) | 128;
    var h = Array.prototype.map.call(b, function (x) { return (x < 16 ? '0' : '') + x.toString(16); }).join('');
    return h.slice(0, 8) + '-' + h.slice(8, 12) + '-' + h.slice(12, 16) + '-' + h.slice(16, 20) + '-' + h.slice(20);
  };
  S.name = function (r) { return NAME[r] || ''; };
  S.me = function () { return NAME[S.role] || ''; };
  S.other = function () { return S.role === 'miki' ? 'teri' : 'miki'; };
  S.on = function (fn) { S._ls.push(fn); return function () { S._ls = S._ls.filter(function (f) { return f !== fn; }); }; };
  function emit() { S._ls.slice().forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } }); }

  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function saveCache() { lsSet(LSC, { role: S.role, v: S.v, data: S.data }); }
  function saveOut() { lsSet(LSO, S._out); }

  function applyLocal(op) {
    var d = S.data, it, l, now = op.at || new Date().toISOString();
    if (op.t === 'event') {
      if (!d.events.some(function (e) { return e.id === op.id; })) d.events.push({ id: op.id, at: now, who: S.role, kind: op.kind, txt: op.txt || null, data: op.data || null });
    } else if (op.t === 'event_del') {
      d.events = d.events.filter(function (e) { return e.id !== op.id; });
    } else if (op.t === 'item') {
      it = d.items.filter(function (x) { return x.id === op.id; })[0];
      if (it) {
        if (op.txt) it.txt = op.txt;
        if ('who' in op) it.who = op.who;
        if ('done' in op) { it.done = !!op.done; it.done_by = op.done ? (op.done_by || S.role) : null; it.done_at = op.done ? now : null; }
      } else if (op.list && op.txt) {
        d.items.push({ id: op.id, list: op.list, txt: op.txt, done: !!op.done, who: op.who || null, added_by: S.role, done_by: null, done_at: null, created_at: now });
      }
    } else if (op.t === 'item_del') {
      d.items = d.items.filter(function (x) { return x.id !== op.id; });
    } else if (op.t === 'list') {
      l = d.lists.filter(function (x) { return x.id === op.id; })[0];
      if (l) l.name = op.name; else d.lists.push({ id: op.id, name: op.name, pos: 1e9, created_at: now });
    } else if (op.t === 'mood') {
      d.moods = d.moods.filter(function (m) { return !(m.who === S.role && m.day === op.day); });
      d.moods.push({ who: S.role, day: op.day, mood: op.mood, energy: op.energy, tags: op.tags || [], note: op.note || null, at: now });
    }
  }
  function push(op) {
    if (S.mode !== 'on' || !S.role) return;
    op.at = op.at || new Date().toISOString();
    applyLocal(op); S._out.push(op); saveOut(); saveCache(); emit(); flush();
  }
  S.ev = function (kind, txt, data, id) { id = id || S.uuid(); push({ t: 'event', id: id, kind: kind, txt: txt || null, data: data || undefined }); return id; };
  S.evDel = function (id) { push({ t: 'event_del', id: id }); };
  S.item = function (o) { var op = { t: 'item' }; for (var k in o) op[k] = o[k]; if (!op.id) op.id = S.uuid(); push(op); return op.id; };
  S.itemDel = function (id) { push({ t: 'item_del', id: id }); };
  S.list = function (id, name) { push({ t: 'list', id: id, name: name }); };
  S.mood = function (m) { push({ t: 'mood', day: S.today(), mood: m.mood, energy: m.energy, tags: m.tags || [], note: m.note || '' }); };

  var sb = window.supabase.createClient(CFG.url, CFG.key, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'tuk-auth' } });

  var NOTIFY = { tuk: 1, vzkaz: 1, ps: 1, menu: 1, kupon: 1, kresba: 1, ok: 1 };
  S.drawPut = function (id, data) { return sb.rpc('tuk_draw_put', { p_id: id, p_data: data }).then(function (r) { if (r.error) throw r.error; }); };
  S.rpc = function (name, args) { return sb.rpc(name, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; }); };
  /* živé kanály (Supabase Realtime: broadcast + presence) pro hry v reálném čase */
  S.channel = function (name, opts) { return sb.channel(name, opts); };
  S.removeChannel = function (ch) { try { return sb.removeChannel(ch); } catch (e) { return null; } };
  S.drawList = function () { return sb.rpc('tuk_draw_list').then(function (r) { if (r.error) throw r.error; return r.data || []; }); };
  S.drawThumb = function (id, th) { return sb.rpc('tuk_draw_thumb', { p_id: id, p_th: th }).then(function (r) { if (r.error) throw r.error; }); };
  S.drawGet = function (id) { return sb.rpc('tuk_draw_get', { p_id: id }).then(function (r) { if (r.error || !r.data) throw (r.error || new Error('none')); return r.data; }); };

  /* ---------- upozornění ---------- */
  var PUSH_OK = ('serviceWorker' in navigator) && ('PushManager' in window) && ('Notification' in window);
  var swP = null;
  /* ťuknutí na upozornění: otevřená appka přejde tam, kam upozornění míří (např. do her) */
  if ('serviceWorker' in navigator) {
    try { navigator.serviceWorker.addEventListener('message', function (ev) {
      var d = ev.data || {}; if (!d.tukGo) return;
      var want = String(d.tukGo).split('/').pop().split('?')[0] || 'index.html', here = (location.pathname.split('/').pop() || 'index.html');
      if (want === 'index.html' || want === '' || want === '.') return;
      if (want !== here) (window.top || window).location.href = d.tukGo;
    }); } catch (e) {}
  }
  function swReg() {
    if (!('serviceWorker' in navigator)) return Promise.reject(new Error('nosw'));
    if (!swP) swP = navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; });
    return swP;
  }
  function b64u(str) {
    var pad = '='.repeat((4 - str.length % 4) % 4), raw = atob((str + pad).replace(/-/g, '+').replace(/_/g, '/'));
    var out = new Uint8Array(raw.length); for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i); return out;
  }
  function newSub(reg) {
    return sb.functions.invoke('tuk-push', { body: { action: 'key' } }).then(function (r) {
      if (r.error || !r.data || !r.data.key) throw (r.error || new Error('nokey'));
      return reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64u(r.data.key) });
    });
  }
  function regSub(sub) {
    var j = sub.toJSON();
    return sb.rpc('tuk_push_sub2', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth }).then(function (r) { if (r.error) throw r.error; return r.data; });
  }
  /* Ohlásí zařízení serveru. Když server ví, že Apple starou adresu zrušil, založí se nová. */
  function subscribe(fresh) {
    return swReg().then(function (reg) {
      try { reg.update(); } catch (e) {}
      return reg.pushManager.getSubscription().then(function (sub) {
        if (sub && fresh) return sub.unsubscribe().catch(function () {}).then(function () { return newSub(reg); });
        return sub || newSub(reg);
      }).then(function (sub) {
        return regSub(sub).then(function (st) {
          if (st !== 'dead') return st;
          return sub.unsubscribe().catch(function () {}).then(function () { return newSub(reg); }).then(regSub);
        });
      });
    }).then(function (st) { S._pushOn = true; S._pushAt = Date.now(); return st; });
  }
  S.pushTest = function () {
    return subscribe().then(function () { return sb.functions.invoke('tuk-push', { body: { action: 'test' } }); }).then(function (r) {
      if (r.error) throw r.error; return r.data || {};
    });
  };
  S.pushReset = function () { return subscribe(true); };
  S.pushState = function () { return !PUSH_OK ? 'unsupported' : Notification.permission; };
  S.pushEnable = function () {
    if (!PUSH_OK) return Promise.reject(new Error('unsupported'));
    var p; try { p = Notification.requestPermission(); } catch (e) { return Promise.reject(e); }
    return Promise.resolve(p).then(function (res) { if (res !== 'granted') throw new Error('denied'); return subscribe(); });
  };
  function pushOff() {
    if (!PUSH_OK) return Promise.resolve();
    return swReg().then(function (reg) { return reg.pushManager.getSubscription(); }).then(function (sub) {
      if (!sub) return; var ep = sub.endpoint;
      return sb.rpc('tuk_push_gone', { p_endpoint: ep }).then(function () { return sub.unsubscribe(); });
    }).catch(function () {});
  }
  function pushBanner() {
    var old = document.getElementById('tuk-push'); if (old) old.remove();
    if (!PUSH_OK || S.mode !== 'on' || !S.role) return;
    if (Notification.permission === 'granted') { subscribe().catch(function () {}); return; }
    var later = 0; try { later = +localStorage.getItem('tuk:push:later') || 0; } catch (e) {}
    if (Notification.permission !== 'default' || Date.now() - later < 3 * 86400000) return;
    var b = el('div', 'position:fixed;left:12px;right:12px;bottom:calc(84px + env(safe-area-inset-bottom));z-index:890;margin:0 auto;max-width:440px;box-sizing:border-box;background:#2B1E22;color:#FFFFFF;border-radius:18px;padding:14px;box-shadow:0 14px 34px -14px rgba(43,30,34,.7);font-family:' + FONT);
    b.id = 'tuk-push';
    b.appendChild(el('div', 'font:600 15px ' + FONT, 'Zapnout upozornění?'));
    b.appendChild(el('div', 'font:400 13px/1.4 ' + FONT + ';color:#D9C6C9;margin-top:3px', 'Ať ti ťuk nebo vzkaz pípne, i když je Ťuk zavřený.'));
    var row = el('div', 'display:flex;gap:8px;margin-top:11px');
    var y = el('button', 'flex:1.4;height:46px;border:none;border-radius:14px;background:#BE4668;color:#FFFFFF;font:600 15px ' + FONT, 'Zapnout');
    var n = el('button', 'flex:1;height:46px;border:none;border-radius:14px;background:rgba(255,255,255,.12);color:#FFFFFF;font:500 14px ' + FONT, 'Teď ne');
    y.onclick = function () { y.disabled = true; y.textContent = 'Zapínám…'; S.pushEnable().then(function () { b.remove(); toast('Upozornění jsou zapnutá ♥'); }).catch(function () { b.remove(); toast(Notification.permission === 'denied' ? 'Upozornění jsou zakázaná v Nastavení telefonu.' : 'Upozornění se nepodařilo zapnout.'); }); };
    n.onclick = function () { try { localStorage.setItem('tuk:push:later', String(Date.now())); } catch (e) {} b.remove(); };
    row.appendChild(y); row.appendChild(n); b.appendChild(row); document.body.appendChild(b);
  }

  /* upozornění druhému: fronta přežije zavření appky a zkouší se znovu */
  S._ntf = []; try { S._ntf = JSON.parse(localStorage.getItem('tuk:ntf') || '[]') || []; } catch (e) {}
  function saveNtf() { try { localStorage.setItem('tuk:ntf', JSON.stringify(S._ntf.slice(-40))); } catch (e) {} }
  function notifyFlush() {
    if (S._ntfBusy || !S._ntf.length || S.mode !== 'on') return;
    S._ntfBusy = true;
    var ids = S._ntf.slice(0, 20);
    var done = function (ok) {
      S._ntfBusy = false;
      if (ok) { S._ntf = S._ntf.filter(function (x) { return ids.indexOf(x) < 0; }); saveNtf(); if (S._ntf.length) notifyFlush(); }
    };
    try {
      sb.functions.invoke('tuk-push', { body: { action: 'notify', ids: ids } }).then(function (r) { done(!r.error); }, function () { done(false); });
    } catch (e) { done(false); }
  }
  /* zařízení s povoleným upozorněním se při každém otevření znovu ohlásí (adresa se může změnit) */
  function pushRefresh() {
    if (!PUSH_OK || S._pushBusy || S.mode !== 'on' || !S.role) return;
    if (Notification.permission !== 'granted') return;
    if (S._pushAt && Date.now() - S._pushAt < 5 * 60 * 1000) return;
    S._pushBusy = true;
    subscribe().then(function () { S._pushBusy = false; }, function () { S._pushBusy = false; });
  }
  function isDenied(e) { return e && (e.code === '42501' || /not_member/.test(e.message || '')); }
  function flush() {
    if (S._busy || !S._out.length || S.mode !== 'on') return;
    S._busy = true;
    var batch = S._out.slice(0, 100);
    sb.rpc('tuk_apply', { ops: batch }).then(function (r) {
      if (r.error) throw r.error;
      S._out.splice(0, batch.length); saveOut(); S._fails = 0; S._busy = false;
      var ids = batch.filter(function (op) { return op.t === 'event' && NOTIFY[op.kind]; }).map(function (op) { return op.id; });
      if (ids.length) { S._ntf = S._ntf.concat(ids); saveNtf(); }
      notifyFlush();
      if (S._out.length) flush(); else pull();
    }).catch(function (e) {
      S._busy = false; S._fails++;
      if (isDenied(e)) notMember();
    });
  }
  function pull() {
    if (S.mode !== 'on') return;
    if (S._pulling) { S._again = true; return; }
    S._pulling = true;
    sb.rpc('tuk_sync', { have: S.v }).then(function (r) {
      if (r.error) throw r.error;
      var d = r.data || {}, changed = false;
      if (d.role && d.role !== S.role) { S.role = d.role; changed = true; }
      if (!d.same) {
        var prev = {}; S.data.events.forEach(function (e) { prev[e.id] = 1; });
        var wasLoaded = S.loaded;
        S.v = d.v; S.data = { events: d.events || [], lists: d.lists || [], items: d.items || [], moods: d.moods || [] };
        S._out.forEach(function (op) { applyLocal(JSON.parse(JSON.stringify(op))); });
        if (wasLoaded) announce(prev);
        changed = true;
      }
      if (!S.loaded) { S.loaded = true; changed = true; }
      S._fails = 0;
      if (changed) { saveCache(); route(); overlays(); emit(); }
      if (!S._pushAsked && S.role) { S._pushAsked = true; setTimeout(pushBanner, 1200); }
      pushRefresh(); notifyFlush(); gameBadge();
    }).catch(function (e) {
      S._fails++;
      if (isDenied(e)) notMember();
    }).then(function () {
      S._pulling = false;
      if (S._again) { S._again = false; pull(); }
    });
  }
  S.refresh = function () { flush(); pull(); };

  /* ---------- odznak u Her: kolik partií čeká na můj tah ---------- */
  var gbAt = 0, gbV = -1, gbObs = null;
  function gbPaint() {
    var n = S.gameTurns || 0, ls = document.querySelectorAll('a[href="hry.html"]');
    for (var i = 0; i < ls.length; i++) {
      var cur = ls[i].getAttribute('data-hry');
      if (n > 0 && cur !== String(n)) ls[i].setAttribute('data-hry', String(n));
      else if (!n && cur !== null) ls[i].removeAttribute('data-hry');
    }
  }
  function gameBadge() {
    if (S.mode !== 'on' || !S.role) return;
    if (!document.getElementById('tuk-hry-css')) {
      var st = document.createElement('style'); st.id = 'tuk-hry-css';
      st.textContent = 'a[href="hry.html"]{position:relative}a[href="hry.html"][data-hry]::after{content:attr(data-hry);position:absolute;top:50%;right:14px;transform:translateY(-50%);min-width:20px;height:20px;padding:0 6px;box-sizing:border-box;border-radius:10px;background:#BE4668;color:#fff;font:600 12px/20px Inter,system-ui,sans-serif;text-align:center}nav a[href="hry.html"][data-hry]::after{top:2px;right:calc(50% - 24px);transform:none;min-width:17px;height:17px;border-radius:9px;font-size:10.5px;line-height:17px;padding:0 4px}';
      document.head.appendChild(st);
    }
    if (!gbObs && window.MutationObserver) { var app = document.getElementById('app'); if (app) { gbObs = new MutationObserver(gbPaint); gbObs.observe(app, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-hry'] }); } }
    gbPaint();
    if (S.v === gbV && Date.now() - gbAt < 60000) return;
    gbV = S.v; gbAt = Date.now();
    sb.rpc('tuk_game_turns').then(function (r) { if (!r.error) { S.gameTurns = r.data || 0; gbPaint(); } }, function () {});
  }

  /* ---------- malá hláška o novince od toho druhého ---------- */
  function announce(prev) {
    var news = S.data.events.filter(function (e) { return !prev[e.id] && e.who !== S.role; });
    if (!news.length) return;
    var e = news[news.length - 1], n = NAME[e.who], fem = e.who === 'teri', t = '';
    if (e.kind === 'tuk') t = n + ' ti ' + (fem ? 'ťukla' : 'ťukl') + ' ♥' + (e.txt ? ' — „' + e.txt + '“' : '');
    else if (e.kind === 'vzkaz') t = 'Vzkaz od ' + (fem ? 'Teri' : 'Mikiho') + ': „' + e.txt + '“';
    else if (e.kind === 'ps') t = n + ' ti ' + (fem ? 'připsala' : 'připsal') + ' P. S.: „' + e.txt + '“';
    else if (e.kind === 'menu') t = n + ' ' + (fem ? 'vybrala' : 'vybral') + ' večer: ' + e.txt;
    else if (e.kind === 'kupon') t = n + ' ' + (fem ? 'uplatnila' : 'uplatnil') + ' kupón: ' + e.txt;
    else if (e.kind === 'kresba') t = n + ' ti něco ' + (fem ? 'nakreslila' : 'nakreslil') + ' ✏️';
    else if (e.kind === 'ok') t = n + (e.data && e.data.of === 'kupon' ? ' splní kupón: ' : (fem ? ' potvrdila večer: ' : ' potvrdil večer: ')) + (e.txt || '');
    if (t) toast(t);
  }
  var toastT = 0;
  function toast(t) {
    var el = document.getElementById('tuk-toast');
    if (!el) {
      el = document.createElement('div'); el.id = 'tuk-toast'; el.setAttribute('role', 'status');
      el.style.cssText = 'position:fixed;left:16px;right:16px;top:calc(14px + env(safe-area-inset-top));z-index:900;margin:0 auto;max-width:440px;background:#2B1E22;color:#FFFFFF;border-radius:16px;padding:13px 16px;font:500 14px/1.35 Inter,system-ui,sans-serif;box-shadow:0 12px 30px -12px rgba(43,30,34,.6);transition:opacity .25s, transform .25s;opacity:0;transform:translateY(-10px);pointer-events:none';
      document.body.appendChild(el);
    }
    el.textContent = t.length > 140 ? t.slice(0, 137) + '…' : t;
    requestAnimationFrame(function () { el.style.opacity = '1'; el.style.transform = 'none'; });
    clearTimeout(toastT); toastT = setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translateY(-10px)'; }, 4200);
  }
  S.toast = toast;

  /* ---------- kdo kam patří ---------- */
  function route() {
    if (!S.role) return;
    var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var h = location.hash.replace('#', '');
    if (S.role === 'miki') {
      if (page === 'tuk.html' || page === 'kupony.html' || (page === 'index.html' && ['nakup', 'doma', 'den', 'nalada', 'kreslo', 'galerie'].indexOf(h) < 0 && h.indexOf('kresba-') !== 0)) location.replace('tvuj.html');
    } else if (page === 'tvuj.html') location.replace('./');
  }

  /* ---------- přihlášení ---------- */
  var FONT = 'Inter,system-ui,-apple-system,sans-serif';
  function el(tag, css, txt) { var e = document.createElement(tag); if (css) e.style.cssText = css; if (txt) e.textContent = txt; return e; }
  function overlays() {
    var wait = document.getElementById('tuk-wait'), login = document.getElementById('tuk-login');
    var needWait = S.mode === 'loading' || (S.mode === 'on' && !S.role);
    if (needWait && !wait) {
      wait = el('div', 'position:fixed;inset:0;z-index:950;background:#FBF5F0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-family:' + FONT);
      wait.id = 'tuk-wait';
      wait.appendChild(el('div', 'font-family:Fraunces,Georgia,serif;font-size:44px;font-weight:600;color:#BE4668', 'Ťuk'));
      wait.appendChild(el('div', 'font-size:13px;color:#857076', 'chviličku…'));
      document.body.appendChild(wait);
    } else if (!needWait && wait) wait.remove();
    if (S.mode === 'out' && !login) showLogin(); else if (S.mode !== 'out' && login) login.remove();
  }
  function showLogin(msg) {
    var old = document.getElementById('tuk-login'); if (old) old.remove();
    var box = el('div', 'position:fixed;inset:0;z-index:1000;background:#FBF5F0;display:flex;align-items:center;justify-content:center;padding:24px;overflow:auto;font-family:' + FONT);
    box.id = 'tuk-login';
    var f = el('form', 'width:100%;max-width:340px;display:flex;flex-direction:column;gap:12px');
    f.setAttribute('autocomplete', 'on');
    f.appendChild(el('div', 'font-family:Fraunces,Georgia,serif;font-size:46px;font-weight:600;color:#BE4668;line-height:1', 'Ťuk'));
    f.appendChild(el('div', 'font-size:14px;line-height:1.45;color:#6E595F;margin-bottom:6px', 'Jen pro nás dva. Přihlas se, ať víme, kdo jsi.'));
    var inCss = 'display:block;width:100%;box-sizing:border-box;height:52px;margin-top:6px;border:1.5px solid #E6D6D0;border-radius:16px;background:#FFFFFF;padding:0 15px;font:400 16px ' + FONT + ';color:#2B1E22;outline:none';
    var l1 = el('label', 'font-size:13px;font-weight:600;color:#2B1E22', 'E-mail');
    var e1 = el('input', inCss); e1.type = 'email'; e1.name = 'email'; e1.autocomplete = 'username'; e1.required = true; e1.setAttribute('autocapitalize', 'none'); e1.setAttribute('inputmode', 'email');
    l1.appendChild(e1); f.appendChild(l1);
    var l2 = el('label', 'font-size:13px;font-weight:600;color:#2B1E22', 'Heslo');
    var e2 = el('input', inCss); e2.type = 'password'; e2.name = 'password'; e2.autocomplete = 'current-password'; e2.required = true;
    l2.appendChild(e2); f.appendChild(l2);
    var err = el('div', 'min-height:20px;font-size:13px;color:#B03A3A', msg || ''); err.setAttribute('role', 'alert'); f.appendChild(err);
    var btn = el('button', 'height:54px;border:none;border-radius:17px;background:#BE4668;color:#FFFFFF;font:600 16px ' + FONT + ';cursor:pointer', 'Přihlásit se'); btn.type = 'submit'; f.appendChild(btn);
    var mode = 'in';
    var sw = el('button', 'min-height:44px;border:none;background:transparent;color:#8F2F4C;font:600 14px ' + FONT + ';cursor:pointer', 'Jsem tu poprvé: nastavit heslo'); sw.type = 'button'; f.appendChild(sw);
    function setMode(m) {
      mode = m; btn.disabled = false;
      btn.textContent = m === 'in' ? 'Přihlásit se' : 'Nastavit heslo';
      sw.textContent = m === 'in' ? 'Jsem tu poprvé: nastavit heslo' : 'Už heslo mám: přihlásit se';
      l2.firstChild.nodeValue = m === 'in' ? 'Heslo' : 'Vymysli si heslo (aspoň 8 znaků)';
      e2.autocomplete = m === 'in' ? 'current-password' : 'new-password';
    }
    sw.onclick = function () { err.textContent = ''; err.style.color = '#B03A3A'; setMode(mode === 'in' ? 'up' : 'in'); };
    f.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var em = e1.value.trim(), pw = e2.value;
      if (!em || !pw) { err.textContent = 'Vyplň e-mail i heslo.'; return; }
      err.style.color = '#B03A3A';
      if (mode === 'up') {
        if (pw.length < 8) { err.textContent = 'Heslo musí mít aspoň 8 znaků.'; return; }
        btn.disabled = true; btn.textContent = 'Nastavuju…'; err.textContent = '';
        sb.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: location.origin + location.pathname.replace(/[^/]*$/, '') } }).then(function (r) {
          if (r.error) throw r.error;
          if (r.data && r.data.session) return;
          e2.value = ''; setMode('in'); err.style.color = '#3F7559';
          err.textContent = 'Skoro hotovo. Přišel ti e-mail, klikni v něm na potvrzení a pak se tady přihlas.';
        }).catch(function (e) {
          setMode('up');
          var m = (e && e.message) || '';
          err.textContent = /database error|not allowed|disabled/i.test(m) ? 'Tenhle e-mail do Ťuku nepatří.' : /already/i.test(m) ? 'Účet už existuje, přihlas se.' : /rate|seconds/i.test(m) ? 'Moc pokusů. Zkus to za chvíli znovu.' : /password/i.test(m) ? 'Heslo je moc slabé, zkus delší.' : 'Nejde se připojit. Zkus to za chvilku znovu.';
        });
        return;
      }
      btn.disabled = true; btn.textContent = 'Přihlašuju…'; err.textContent = '';
      sb.auth.signInWithPassword({ email: em, password: pw }).then(function (r) {
        if (r.error) throw r.error;
      }).catch(function (e) {
        btn.disabled = false; btn.textContent = 'Přihlásit se';
        var m = (e && e.message) || '';
        err.textContent = /invalid|credentials/i.test(m) ? 'E-mail nebo heslo nesedí.' : /confirm/i.test(m) ? 'Účet ještě není potvrzený.' : 'Nejde se připojit. Zkus to za chvilku znovu.';
      });
    });
    box.appendChild(f); document.body.appendChild(box);
  }
  function notMember() {
    if (S._kick) return; S._kick = true;
    sb.auth.signOut().catch(function () {}).then(function () { S._kick = false; signedOut('Tenhle účet do Ťuku nepatří.'); });
  }
  S.menu = function () {
    var old = document.getElementById('tuk-menu'); if (old) { old.remove(); return; }
    var bg = el('div', 'position:fixed;inset:0;z-index:980;background:rgba(43,30,34,.45);display:flex;align-items:flex-end;justify-content:center;font-family:' + FONT);
    bg.id = 'tuk-menu';
    var sh = el('div', 'width:100%;max-width:520px;box-sizing:border-box;background:#FBF5F0;border-radius:26px 26px 0 0;padding:20px 22px calc(22px + env(safe-area-inset-bottom));display:flex;flex-direction:column;gap:10px');
    sh.appendChild(el('div', 'font-family:Fraunces,Georgia,serif;font-size:20px;font-weight:600;color:#2B1E22', 'Jsi přihlášen' + (S.role === 'teri' ? 'á' : '') + ' jako ' + S.me()));
    sh.appendChild(el('div', 'font-size:13px;color:#6E595F;margin-bottom:6px', S._out.length ? 'Čeká na odeslání: ' + S._out.length : 'Všechno je uložené a sdílené.'));
    var ps = S.pushState();
    var isStandalone = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || window.navigator.standalone === true;
    sh.appendChild(el('div', 'font-size:13px;color:#6E595F;margin-bottom:6px', 'Upozornění: ' + (ps === 'granted' ? 'zapnutá' : ps === 'denied' ? 'zakázaná v Nastavení telefonu' : ps === 'default' ? 'vypnutá' : (isStandalone ? 'tohle zařízení je neumí' : 'fungují jen z ikony na ploše'))));
    if (ps === 'default') {
      var bp = el('button', 'height:50px;border:none;border-radius:16px;background:#BE4668;color:#FFFFFF;font:600 15px ' + FONT, 'Zapnout upozornění');
      bp.onclick = function () { bg.remove(); S.pushEnable().then(function () { toast('Upozornění jsou zapnutá ♥'); var x = document.getElementById('tuk-push'); if (x) x.remove(); }).catch(function () { toast('Upozornění se nepodařilo zapnout.'); }); };
      sh.appendChild(bp);
    }
    if (ps === 'granted') {
      var bt = el('button', 'height:50px;border:1px solid #E6D6D0;border-radius:16px;background:#FFFFFF;color:#8F2F4C;font:600 15px ' + FONT, 'Vyzkoušet upozornění');
      var info = el('div', 'font-size:12px;line-height:1.45;color:#6E595F;display:none');
      bt.onclick = function () {
        bt.disabled = true; bt.textContent = 'Posílám zkoušku…'; info.style.display = 'block'; info.textContent = '';
        S.pushTest().then(function (d) {
          var bad = (d.results || []).filter(function (x) { return !(x.status >= 200 && x.status < 300); });
          var gone = bad.some(function (x) { return x.status === 404 || x.status === 410; });
          if (gone) return S.pushReset().then(function () { return S.pushTest(); });
          return d;
        }).then(function (d) {
          bt.disabled = false; bt.textContent = 'Vyzkoušet upozornění';
          var bad = (d.results || []).filter(function (x) { return !(x.status >= 200 && x.status < 300); });
          info.textContent = d.sent ? ('Odesláno na ' + d.sent + (d.sent === 1 ? ' tvoje zařízení' : ' tvoje zařízení') + '. Zamkni telefon – do pár vteřin má přijít „Ťuk · zkouška".' + (bad.length ? ' Neprošlo: ' + bad.map(function (x) { return x.status; }).join(', ') + '.' : ''))
            : ('Zkouška neprošla (' + (bad.map(function (x) { return x.status + (x.err ? ' ' + String(x.err).slice(0, 60) : ''); }).join('; ') || d.error || 'žádné zařízení') + '). Pošli Mikimu screenshot.');
        }).catch(function (e) {
          bt.disabled = false; bt.textContent = 'Vyzkoušet upozornění';
          info.textContent = 'Zkoušku se nepodařilo odeslat (' + String((e && e.message) || e).slice(0, 80) + ').';
        });
      };
      sh.appendChild(bt); sh.appendChild(info);
    }
    var b1 = el('button', 'height:50px;border:none;border-radius:16px;background:#2B1E22;color:#FFFFFF;font:600 15px ' + FONT, 'Zavřít');
    var b2 = el('button', 'height:50px;border:1px solid #E6D6D0;border-radius:16px;background:#FFFFFF;color:#B03A3A;font:600 15px ' + FONT, 'Odhlásit se');
    b1.onclick = function () { bg.remove(); };
    b2.onclick = function () { bg.remove(); pushOff().then(function () { return sb.auth.signOut(); }).catch(function () {}); };
    bg.onclick = function (e) { if (e.target === bg) bg.remove(); };
    sh.appendChild(b1); sh.appendChild(b2); bg.appendChild(sh); document.body.appendChild(bg);
  };

  function start() {
    if (S.mode === 'on') return;
    S.mode = 'on';
    overlays(); route(); emit(); flush(); pull();
    try {
      sb.channel('tuk-meta').on('postgres_changes', { event: '*', schema: 'public', table: 'tuk_meta' }, function () { pull(); }).subscribe();
    } catch (e) {}
  }
  function signedOut(msg) {
    S.mode = 'out'; S.role = null; S.v = 0; S.loaded = false; S._out = []; S._ntf = []; saveNtf(); S._pushAt = 0; S._pushAsked = false; var pb = document.getElementById('tuk-push'); if (pb) pb.remove();
    S.data = { events: [], lists: [], items: [], moods: [] };
    try { localStorage.removeItem(LSC); localStorage.removeItem(LSO); } catch (e) {}
    try { sb.removeAllChannels(); } catch (e) {}
    overlays(); if (msg) showLogin(msg); emit();
  }

  var c = lsGet(LSC);
  if (c && c.role && c.data) { S.role = c.role; S.v = c.v || 0; S.data = c.data; S.loaded = true; }
  S._out = lsGet(LSO) || [];
  window.TukSync = S;

  function boot() {
    overlays();
    sb.auth.getSession().then(function (r) {
      if (r.data && r.data.session) start(); else signedOut();
    }).catch(function () { signedOut(); });
    sb.auth.onAuthStateChange(function (ev) {
      setTimeout(function () {
        if (ev === 'SIGNED_OUT') { if (S.mode !== 'out') signedOut(); }
        else if (ev === 'SIGNED_IN' && S.mode !== 'on') start();
      }, 0);
    });
    setInterval(function () { if (document.visibilityState === 'visible' && S.mode === 'on') { flush(); pull(); } }, 5000);
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') { S.refresh(); pushRefresh(); notifyFlush(); } });
    window.addEventListener('online', S.refresh);
    window.addEventListener('pageshow', S.refresh);
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
