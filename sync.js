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

  function isDenied(e) { return e && (e.code === '42501' || /not_member/.test(e.message || '')); }
  function flush() {
    if (S._busy || !S._out.length || S.mode !== 'on') return;
    S._busy = true;
    var batch = S._out.slice(0, 100);
    sb.rpc('tuk_apply', { ops: batch }).then(function (r) {
      if (r.error) throw r.error;
      S._out.splice(0, batch.length); saveOut(); S._fails = 0; S._busy = false;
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
    }).catch(function (e) {
      S._fails++;
      if (isDenied(e)) notMember();
    }).then(function () {
      S._pulling = false;
      if (S._again) { S._again = false; pull(); }
    });
  }
  S.refresh = function () { flush(); pull(); };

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
      if (page === 'tuk.html' || page === 'kupony.html' || (page === 'index.html' && ['nakup', 'doma', 'den', 'nalada'].indexOf(h) < 0)) location.replace('tvuj.html');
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
    var b1 = el('button', 'height:50px;border:none;border-radius:16px;background:#2B1E22;color:#FFFFFF;font:600 15px ' + FONT, 'Zavřít');
    var b2 = el('button', 'height:50px;border:1px solid #E6D6D0;border-radius:16px;background:#FFFFFF;color:#B03A3A;font:600 15px ' + FONT, 'Odhlásit se');
    b1.onclick = function () { bg.remove(); };
    b2.onclick = function () { bg.remove(); sb.auth.signOut().catch(function () {}); };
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
    S.mode = 'out'; S.role = null; S.v = 0; S.loaded = false; S._out = [];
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
    document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'visible') S.refresh(); });
    window.addEventListener('online', S.refresh);
    window.addEventListener('pageshow', S.refresh);
  }
  if (document.body) boot(); else document.addEventListener('DOMContentLoaded', boot);
})();
