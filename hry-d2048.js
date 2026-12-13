/* 2048 — hra na rekord pro TukGames (viz hry/SPEC.md + SPEC_SOLO.md)
   Klasické 2048: 4×4, tah = posun všeho na jednu stranu, stejné dlaždice se slučují (jednou za tah),
   po každém platném tahu přibude 2 (90 %) nebo 4 (10 %). Skóre = součet slitých hodnot. Konec = žádný tah.
   Uložená rozehraná hra (localStorage 'tuk:solo:d2048:<role>'):
     { v:1, b:[16 čísel, po řádcích], s:skóre, n:počet tahů, mt:nejvyšší dlaždice, w:1 oslaveno 2048,
       o:1 konec hry, sub:1 výsledek už odeslán, po:1 oslaveno překonání druhého, pm:1 oslaven osobní rekord,
       res:{best,prev,other,record,beat}|null výsledek odeslání } */
(function () {
  var N = 4;

  /* ---------- čistá logika (testovaná v node) ---------- */
  /* Sesune jednu řadu směrem k indexu 0. Vrací { out, gain, map, mergedAt }:
     map[i] = cílový index zdrojového políčka i (nebo -1, když bylo prázdné), mergedAt[j] = do cíle j se slily dvě dlaždice. */
  function slideLine(vals) {
    var out = [0, 0, 0, 0], merged = [false, false, false, false], map = [-1, -1, -1, -1], t = 0, gain = 0, i, v;
    for (i = 0; i < N; i++) {
      v = vals[i]; if (!v) continue;
      if (t > 0 && out[t - 1] === v && !merged[t - 1]) { out[t - 1] = v * 2; merged[t - 1] = true; map[i] = t - 1; gain += v * 2; }
      else { out[t] = v; map[i] = t; t++; }
    }
    return { out: out, gain: gain, map: map, mergedAt: merged };
  }
  function collapse(row) { return slideLine(row).out; }
  /* indexy políček v řadě k (0..3) pro směr; pořadí od okraje, ke kterému se táhne */
  function lineCells(dir, k) {
    var out = [], i, r, c;
    for (i = 0; i < N; i++) {
      if (dir === 'left') { r = k; c = i; } else if (dir === 'right') { r = k; c = N - 1 - i; }
      else if (dir === 'up') { r = i; c = k; } else { r = N - 1 - i; c = k; }
      out.push(r * N + c);
    }
    return out;
  }
  /* b = 16 čísel po řádcích. Vrací { board, gain, moved, plan:[{from,to,merge}] } (plan = každá neprázdná dlaždice) */
  function moveBoard(b, dir) {
    var nb = new Array(16).fill(0), gain = 0, moved = false, plan = [], k, i, cells, vals, res;
    for (k = 0; k < N; k++) {
      cells = lineCells(dir, k); vals = cells.map(function (ix) { return b[ix]; }); res = slideLine(vals);
      for (i = 0; i < N; i++) nb[cells[i]] = res.out[i];
      for (i = 0; i < N; i++) if (vals[i]) {
        var to = cells[res.map[i]]; plan.push({ from: cells[i], to: to, merge: res.mergedAt[res.map[i]] });
        if (to !== cells[i]) moved = true;
      }
      gain += res.gain;
    }
    return { board: nb, gain: gain, moved: moved, plan: plan };
  }
  function canMove(b) {
    var i, r, c;
    for (i = 0; i < 16; i++) {
      if (!b[i]) return true; r = (i / N) | 0; c = i % N;
      if (c < N - 1 && b[i + 1] === b[i]) return true;
      if (r < N - 1 && b[i + N] === b[i]) return true;
    }
    return false;
  }

  /* ---------- vzhled ---------- */
  var PAL = {
    2: ['#FFF4E6', '#5A4048'], 4: ['#FBE3C6', '#5A4048'], 8: ['#F5B887', '#4A2F2A'], 16: ['#EE9468', '#fff'],
    32: ['#E3735F', '#fff'], 64: ['#D4556A', '#fff'], 128: ['#BE4668', '#fff'], 256: ['#A83A5F', '#fff'],
    512: ['#8F2F4C', '#fff'], 1024: ['#6E2A55', '#F6D77A'], 2048: ['#E8B23A', '#4A2A12'], 4096: ['#D69A1F', '#3A200C'],
    8192: ['#3B1F3A', '#F6D77A']
  };
  var CSS_ID = 'd48-css';
  function css() {
    var s = '.d48-wrap{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;padding:6px 8px;box-sizing:border-box;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;--B:min(100cqw - 16px,100cqh - 108px,720px)}' +
      '.d48-hud{flex:none;width:var(--B);display:grid;grid-template-columns:1fr minmax(92px,30%);grid-template-areas:"score btn" "chips chips";gap:6px}' +
      '.d48-title{grid-area:title;display:none;font-family:var(--serif);font-weight:600;font-size:46px;line-height:1;color:var(--rose-d)}' +
      '.d48-title small{display:block;font-family:var(--sans);font-weight:400;font-size:13px;color:var(--muted);margin-top:6px}' +
      '.d48-score{grid-area:score;position:relative;height:52px;box-sizing:border-box;background:#fff;border:1px solid var(--line);border-radius:16px;padding:5px 14px;display:flex;flex-direction:column;justify-content:center;min-width:0}' +
      '.d48-lab{font-size:10px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--soft);line-height:1.1}' +
      '.d48-num{font-family:var(--serif);font-weight:600;font-size:27px;line-height:1.05;font-variant-numeric:tabular-nums;white-space:nowrap;transform-origin:left center}' +
      '.d48-float{position:absolute;right:12px;top:8px;font-family:var(--serif);font-weight:600;font-size:18px;color:var(--rose);pointer-events:none;opacity:0}' +
      '.d48-btn{all:unset;grid-area:btn;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:44px;border-radius:16px;background:var(--ink);color:#fff;font-weight:600;font-size:14px;text-align:center;transition:background .15s,transform .1s}' +
      '.d48-btn:active{transform:scale(.97)}.d48-btn.ask{background:var(--rose)}' +
      '.d48-chips{grid-area:chips;display:flex;gap:6px;min-width:0}' +
      '.d48-chip{flex:1 1 0;min-width:0;box-sizing:border-box;display:flex;align-items:center;gap:6px;height:30px;padding:0 10px;border-radius:12px;border:1px solid var(--line);background:#fff;font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden}' +
      '.d48-chip b{margin-left:auto;font-family:var(--serif);font-weight:600;font-size:14px;color:var(--ink);font-variant-numeric:tabular-nums}' +
      '.d48-chip i{flex:none;width:8px;height:8px;border-radius:50%}' +
      '.d48-board{position:relative;flex:none;width:var(--B);height:var(--B);container-type:size;box-sizing:border-box;border-radius:calc(var(--B)*.045);background:#E2CFC3;box-shadow:0 14px 28px -18px rgba(43,30,34,.55),0 0 0 1px #D6C0B2 inset;overflow:hidden}' +
      '.d48-in{position:absolute;inset:3%}' +
      '.d48-cell{position:absolute;width:22.624%;height:22.624%;border-radius:11%;background:#EBDCD1;box-shadow:0 1px 2px rgba(120,80,60,.12) inset}' +
      '.d48-tiles{position:absolute;inset:0;transition:opacity .35s,filter .35s}' +
      '.d48-over .d48-tiles{opacity:.45;filter:saturate(.5)}' +
      '.d48-t{position:absolute;left:0;top:0;width:22.624%;height:22.624%;transition:transform 110ms cubic-bezier(.3,.7,.4,1);will-change:transform}' +
      '.d48-t.dead{pointer-events:none}' +
      '.d48-i{width:100%;height:100%;box-sizing:border-box;border-radius:11%;display:flex;align-items:center;justify-content:center;font-family:var(--serif);font-weight:600;line-height:1;letter-spacing:-.01em;box-shadow:0 2px 0 rgba(90,50,40,.10),0 7px 12px -7px rgba(43,30,34,.45)}' +
      '.d48-i.d1,.d48-i.d2{font-size:10.5cqw}.d48-i.d3{font-size:8.6cqw}.d48-i.d4{font-size:7cqw}.d48-i.d5{font-size:5.8cqw}.d48-i.d6,.d48-i.d7{font-size:4.6cqw}' +
      '.d48-banner{position:absolute;left:50%;top:4%;transform:translateX(-50%);z-index:4;padding:8px 16px;border-radius:999px;background:rgba(43,30,34,.92);color:#fff;font-size:clamp(12px,3.8cqw,15px);font-weight:600;white-space:nowrap;pointer-events:none;box-shadow:0 8px 18px -8px rgba(43,30,34,.6)}' +
      '.d48-banner.gold{background:#E8B23A;color:#4A2A12}' +
      '.d48-ov{position:absolute;inset:0;z-index:6;display:flex;align-items:center;justify-content:center;background:rgba(251,245,240,.55);touch-action:none}' +
      '.d48-card{box-sizing:border-box;width:84%;max-height:92%;overflow:hidden;background:#fff;border:1px solid var(--line);border-radius:20px;padding:clamp(10px,3.4cqw,20px);display:flex;flex-direction:column;align-items:center;gap:clamp(4px,1.6cqw,10px);text-align:center;box-shadow:0 20px 40px -18px rgba(43,30,34,.55)}' +
      '.d48-card h3{margin:0;font-family:var(--serif);font-weight:600;font-size:clamp(15px,5cqw,22px);color:var(--rose-d);line-height:1.15}' +
      '.d48-big{font-family:var(--serif);font-weight:600;font-size:clamp(34px,13cqw,60px);line-height:1;font-variant-numeric:tabular-nums}' +
      '.d48-unit{font-size:clamp(11px,3.4cqw,14px);color:var(--muted);margin-top:-2px}' +
      '.d48-mini{display:flex;align-items:center;gap:8px;font-size:clamp(11px,3.4cqw,14px);color:var(--muted)}' +
      '.d48-mini .d48-i{width:38px;height:38px;flex:none;font-size:15px!important}.d48-mini .d48-i.d4{font-size:12px!important}.d48-mini .d48-i.d5,.d48-mini .d48-i.d6{font-size:10px!important}' +
      '.d48-ln{font-size:clamp(12px,3.9cqw,16px);color:var(--ink);line-height:1.3}.d48-ln.m{color:var(--muted)}' +
      '.d48-card .d48-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;width:100%;min-height:clamp(44px,12cqw,52px);border-radius:16px;background:var(--rose);color:#fff;font-weight:600;font-size:15px;margin-top:2px}' +
      '.d48-card .d48-btn.alt{background:var(--card);color:var(--rose-d);border:1px solid var(--line)}' +
      '@container (min-aspect-ratio:13/10){' +
      '.d48-wrap{flex-direction:row;gap:26px;--B:min(100cqh - 16px,100cqw - 340px,720px)}' +
      '.d48-hud{width:300px;grid-template-columns:1fr;grid-template-areas:"title" "score" "chips" "btn";gap:10px}' +
      '.d48-title{display:block}.d48-score{height:96px;padding:12px 18px}.d48-num{font-size:48px}.d48-lab{font-size:11px}.d48-float{font-size:24px;top:12px;right:16px}' +
      '.d48-chips{flex-direction:column}.d48-chip{height:44px;font-size:14px;flex:none}.d48-chip b{font-size:18px}' +
      '.d48-btn{min-height:48px}}';
    Object.keys(PAL).forEach(function (k) {
      var p = PAL[k], sh = '';
      if (k === '1024') sh = 'box-shadow:0 0 0 2px #E8B23A,0 0 16px rgba(232,178,58,.5),0 7px 12px -7px rgba(43,30,34,.45);';
      if (k === '2048') sh = 'box-shadow:0 0 0 2px #FFE9A8,0 0 24px rgba(232,178,58,.85),0 7px 12px -7px rgba(43,30,34,.45);';
      if (k === '4096') sh = 'box-shadow:0 0 0 2px #FFE9A8,0 0 24px rgba(232,178,58,.85),0 7px 12px -7px rgba(43,30,34,.45);';
      if (k === '8192') sh = 'box-shadow:0 0 0 2px #E8B23A,0 0 20px rgba(232,178,58,.6),0 7px 12px -7px rgba(43,30,34,.45);';
      s += '.d48-i.v' + k + '{background:' + p[0] + ';color:' + p[1] + ';' + sh + '}';
    });
    s += '.d48-i.vbig{background:#2B1E22;color:#F6D77A;box-shadow:0 0 0 2px #E8B23A,0 0 20px rgba(232,178,58,.6)}';
    return s;
  }
  function ensureCss() {
    if (document.getElementById(CSS_ID)) return;
    var st = document.createElement('style'); st.id = CSS_ID; st.textContent = css(); document.head.appendChild(st);
  }
  function h(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined && text !== null) e.textContent = text; return e; }
  function fmt(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ' '); }
  function bodu(n) { return n === 1 ? 'bod' : (n >= 2 && n <= 4 ? 'body' : 'bodů'); }
  function vcls(v) { return (PAL[v] ? 'v' + v : 'vbig') + ' d' + String(v).length; }
  var STEP = 114.0;                    /* krok dlaždice v % její velikosti (22.624 % + mezera 14 % = 114 %) */
  function tf(i) { return 'translate(' + ((i % N) * STEP) + '%,' + (((i / N) | 0) * STEP) + '%)'; }
  function fem(role) { return role === 'teri'; }
  function acc(role) { return role === 'teri' ? 'Teri' : 'Mikiho'; }
  function validBoard(b) {
    if (!Array.isArray(b) || b.length !== 16) return false;
    return b.every(function (v) { return v === 0 || (typeof v === 'number' && v >= 2 && v <= 131072 && (v & (v - 1)) === 0); });
  }

  /* ---------- hra ---------- */
  function mount(stage, api, info0) {
    ensureCss();
    var info = info0, role = info0.me, KEY = 'tuk:solo:d2048:' + role;
    var destroyed = false, timers = [], anims = [], keyH;
    var rng = Math.random;
    var G, cell = new Array(16).fill(null), uid = 0, dead = [], pend = [], settleAt = 0, settleT = 0, overT = 0, confirmT = 0, asking = false, banner = null, bannerAnim = null, ov = null;

    function later(fn, ms) { var t = setTimeout(function () { var ix = timers.indexOf(t); if (ix >= 0) timers.splice(ix, 1); if (!destroyed) fn(); }, ms); timers.push(t); return t; }
    function anim(node, frames, opts) { var a = null; try { a = node.animate(frames, opts); } catch (e) { return null; } anims.push(a); var rm = function () { var ix = anims.indexOf(a); if (ix >= 0) anims.splice(ix, 1); }; a.onfinish = rm; a.oncancel = rm; return a; }

    /* DOM */
    var wrap = h('div', 'd48-wrap'), hud = h('div', 'd48-hud');
    var title = h('div', 'd48-title', '2048'); title.appendChild(h('small', '', 'Spojuj stejná čísla.'));
    var scoreBox = h('div', 'd48-score'), numEl = h('div', 'd48-num', '0');
    scoreBox.appendChild(h('div', 'd48-lab', 'Skóre')); scoreBox.appendChild(numEl);
    var newBtn = h('button', 'd48-btn', 'Nová hra'); newBtn.type = 'button';
    var chips = h('div', 'd48-chips'), chipMe = h('div', 'd48-chip'), chipOt = h('div', 'd48-chip'), me = info.me;
    chips.appendChild(chipMe); chips.appendChild(chipOt);
    hud.appendChild(title); hud.appendChild(scoreBox); hud.appendChild(newBtn); hud.appendChild(chips);
    var board = h('div', 'd48-board'), inner = h('div', 'd48-in'), tiles = h('div', 'd48-tiles');
    board.setAttribute('role', 'application'); board.setAttribute('aria-label', 'Hrací plocha 2048');
    for (var ci = 0; ci < 16; ci++) { var cl = h('div', 'd48-cell'); cl.style.left = ((ci % N) * 25.792) + '%'; cl.style.top = (((ci / N) | 0) * 25.792) + '%'; inner.appendChild(cl); }
    var layer = h('div', ''); layer.style.cssText = 'position:absolute;inset:0';
    inner.appendChild(layer); tiles.appendChild(inner); board.appendChild(tiles);
    wrap.appendChild(hud); wrap.appendChild(board); stage.appendChild(wrap);

    /* ---- stav ---- */
    function fresh() { return { v: 1, b: new Array(16).fill(0), s: 0, n: 0, mt: 0, w: 0, o: 0, sub: 0, po: 0, pm: 0, res: null }; }
    function save() { try { localStorage.setItem(KEY, JSON.stringify(G)); } catch (e) {} }
    function load() {
      try {
        var raw = localStorage.getItem(KEY); if (!raw) return null; var g = JSON.parse(raw);
        if (!g || !validBoard(g.b) || typeof g.s !== 'number' || g.s < 0) return null;
        var d = fresh(); d.b = g.b.slice(); d.s = Math.round(g.s); d.n = g.n | 0; d.w = g.w ? 1 : 0; d.o = g.o ? 1 : 0; d.sub = g.sub ? 1 : 0; d.po = g.po ? 1 : 0; d.pm = g.pm ? 1 : 0;
        d.res = g.res && typeof g.res === 'object' ? g.res : null;
        d.mt = Math.max(g.mt | 0, Math.max.apply(null, d.b));
        if (!d.b.some(function (v) { return v; })) return null;
        return d;
      } catch (e) { return null; }
    }

    /* ---- dlaždice ---- */
    function mkTile(v, i, hidden) {
      var o = h('div', 'd48-t'), inn = h('div', 'd48-i ' + vcls(v), v);
      o.appendChild(inn); o.style.transform = tf(i); o.setAttribute('data-v', v); o.setAttribute('data-i', i);
      if (hidden) inn.style.visibility = 'hidden';
      layer.appendChild(o);
      return { id: ++uid, v: v, el: o, inn: inn };
    }
    function setPos(t, i) { t.el.style.transform = tf(i); t.el.setAttribute('data-i', i); }
    function reveal(t, kind) {
      t.inn.style.visibility = 'visible';
      if (kind === 'spawn') anim(t.inn, [{ transform: 'scale(.2)', opacity: 0 }, { transform: 'scale(1.06)', opacity: 1, offset: .7 }, { transform: 'scale(1)', opacity: 1 }], { duration: 170, easing: 'ease-out' });
      else if (kind === 'merge') anim(t.inn, [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: .45 }, { transform: 'scale(1)' }], { duration: 170, easing: 'ease-out' });
    }
    function clearTiles() { layer.textContent = ''; cell = new Array(16).fill(null); dead = []; pend = []; clearTimeout(settleT); }
    function buildFromBoard() {
      clearTiles();
      for (var i = 0; i < 16; i++) if (G.b[i]) cell[i] = mkTile(G.b[i], i, false);
    }
    /* dokončí rozběhnuté animace: odkryje nové dlaždice, slité staré odstraní (až dojedou) */
    function settle() {
      clearTimeout(settleT);
      var p = pend, d = dead; pend = []; dead = [];
      p.forEach(function (x) { reveal(x.t, x.kind); });
      var left = settleAt - performance.now();
      if (!d.length) return;
      var rm = function () { d.forEach(function (t) { if (t.el.parentNode) t.el.parentNode.removeChild(t.el); }); };
      if (left <= 4) rm(); else later(rm, left + 10);
    }
    function randEmpty() {
      var e = [], i; for (i = 0; i < 16; i++) if (!G.b[i]) e.push(i);
      return e.length ? e[Math.min(e.length - 1, Math.floor(rng() * e.length))] : -1;
    }
    function spawnVal() { return rng() < 0.9 ? 2 : 4; }

    /* ---- HUD ---- */
    function setNum() { numEl.textContent = fmt(G.s); numEl.style.fontSize = ''; var l = String(G.s).length; if (l >= 7) numEl.style.fontSize = '0.8em'; }
    function chipFill(c, color, label, val) {
      c.textContent = ''; var d = h('i'); d.style.background = color; c.appendChild(d); c.appendChild(h('span', '', label)); if (val !== null) c.appendChild(h('b', '', val));
    }
    var lastChipKey = '';
    function chipsRender() {
      var other = info.other, ob = info.otherBest, mb = info.myBest;
      var key = [mb, ob, G && G.po, G && G.pm].join('|'); if (key === lastChipKey) return; lastChipKey = key;
      chipFill(chipMe, api.ui.color(me), 'Tvůj rekord', mb === null || mb === undefined ? '–' : fmt(mb));
      if (ob === null || ob === undefined) chipFill(chipOt, api.ui.color(other), (info.names[other] || '') + (fem(other) ? ' ještě nehrála' : ' ještě nehrál'), null);
      else chipFill(chipOt, api.ui.color(other), (info.names[other] || '') + ' má', fmt(ob));
      if (G && G.po) chipOt.firstChild.style.boxShadow = '0 0 0 3px rgba(232,178,58,.5)';
    }
    function pulse(node) { anim(node, [{ transform: 'scale(1)' }, { transform: 'scale(1.08)', offset: .35 }, { transform: 'scale(1)' }], { duration: 520, easing: 'ease-out' }); }
    function showBanner(text, gold) {
      if (banner && banner.parentNode) banner.parentNode.removeChild(banner);
      if (bannerAnim) { try { bannerAnim.cancel(); } catch (e) {} }
      var b = h('div', 'd48-banner' + (gold ? ' gold' : ''), text); board.appendChild(b); banner = b;
      bannerAnim = anim(b, [{ opacity: 0, transform: 'translate(-50%,-14px) scale(.9)' }, { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: .12 }, { opacity: 1, transform: 'translate(-50%,0) scale(1)', offset: .8 }, { opacity: 0, transform: 'translate(-50%,-8px) scale(.98)' }], { duration: 2300, easing: 'ease-out' });
      if (bannerAnim) bannerAnim.onfinish = function () { if (b.parentNode) b.parentNode.removeChild(b); if (banner === b) banner = null; };
      else later(function () { if (b.parentNode) b.parentNode.removeChild(b); }, 2300);
    }
    function checkPass(live) {
      if (G.o) return;
      var ob = info.otherBest, mb = info.myBest;
      if (!G.po && ob !== null && ob !== undefined && G.s > ob) {
        G.po = 1; G.pm = 1; chipsRender(); lastChipKey = ''; chipsRender();
        if (live) { showBanner('Překonal' + (fem(me) ? 'a' : '') + ' jsi ' + acc(info.other) + '! 👑', true); pulse(chipOt); api.haptic(30); }
        save();
      } else if (!G.pm && mb !== null && mb !== undefined && mb > 0 && G.s > mb) {
        G.pm = 1; lastChipKey = ''; chipsRender();
        if (live) { showBanner('Osobní rekord!', true); pulse(chipMe); api.haptic(20); }
        save();
      }
    }
    function floatScore(g) {
      var f = h('div', 'd48-float', '+' + fmt(g)); scoreBox.appendChild(f);
      var a = anim(f, [{ opacity: 0, transform: 'translateY(8px) scale(.8)' }, { opacity: 1, transform: 'translateY(-4px) scale(1)', offset: .2 }, { opacity: 0, transform: 'translateY(-34px) scale(1)' }], { duration: 850, easing: 'ease-out' });
      if (a) a.onfinish = function () { if (f.parentNode) f.parentNode.removeChild(f); }; else later(function () { if (f.parentNode) f.parentNode.removeChild(f); }, 850);
      anim(numEl, [{ transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: .3 }, { transform: 'scale(1)' }], { duration: 260, easing: 'ease-out' });
    }
    function btnRender() { newBtn.textContent = asking ? 'Opravdu?' : 'Nová hra'; newBtn.className = 'd48-btn' + (asking ? ' ask' : ''); }
    function cancelAsk() { asking = false; clearTimeout(confirmT); btnRender(); }

    /* ---- tah ---- */
    function nudge(dir) {
      var dx = dir === 'left' ? -5 : dir === 'right' ? 5 : 0, dy = dir === 'up' ? -5 : dir === 'down' ? 5 : 0;
      anim(inner, [{ transform: 'translate(0,0)' }, { transform: 'translate(' + dx + 'px,' + dy + 'px)', offset: .4 }, { transform: 'translate(0,0)' }], { duration: 140, easing: 'ease-out' });
    }
    function doMove(dir) {
      if (destroyed || G.o) return false;
      settle();
      var r = moveBoard(G.b, dir);
      if (!r.moved) { nudge(dir); return false; }
      cancelAsk();
      var nc = new Array(16).fill(null), mergedTo = {}, merges = 0, big = 0, wonNow = false;
      r.plan.forEach(function (p) {
        var t = cell[p.from]; setPos(t, p.to);
        if (p.merge) { dead.push(t); t.el.classList.add('dead'); mergedTo[p.to] = true; } else nc[p.to] = t;
      });
      Object.keys(mergedTo).forEach(function (k) {
        var to = +k, v = r.board[to], t = mkTile(v, to, true); nc[to] = t; pend.push({ t: t, kind: 'merge' }); merges++;
        if (v > big) big = v; if (v > G.mt) G.mt = v; if (v >= 2048 && !G.w) { G.w = 1; wonNow = true; }
      });
      cell = nc; G.b = r.board; G.s += r.gain; G.n++;
      var sp = randEmpty();
      if (sp >= 0) { var sv = spawnVal(); G.b[sp] = sv; var st = mkTile(sv, sp, true); cell[sp] = st; pend.push({ t: st, kind: 'spawn' }); if (sv > G.mt) G.mt = sv; }
      settleAt = performance.now() + 110; clearTimeout(settleT); settleT = later(settle, 112);
      if (r.gain) floatScore(r.gain);
      setNum(); chipsRender();
      if (big >= 128) api.haptic(big >= 1024 ? 30 : 10);
      var over = !canMove(G.b);
      if (over) G.o = 1;
      checkPass(true);
      if (wonNow) later(function () { celebrate2048(); }, 130);
      save();
      if (over) endGame();
      return true;
    }
    function celebrate2048() {
      showBanner('2048! 🎉 Hraj dál', true); api.haptic(40);
      try { api.confetti(); } catch (e) {}
      cell.forEach(function (t) { if (t && t.v === 2048) anim(t.inn, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)', offset: .3 }, { transform: 'scale(1)' }, { transform: 'scale(1.1)', offset: .65 }, { transform: 'scale(1)' }], { duration: 800, easing: 'ease-in-out' }); });
    }

    /* ---- konec hry ---- */
    function submitScore(score) {
      var p; try { p = api.submit(score); } catch (e) { p = Promise.resolve({ failed: true }); }
      return Promise.resolve(p).then(function (r) {
        if (!destroyed) { try { info = api.info(); } catch (e) {} lastChipKey = ''; chipsRender(); }
        return r;
      });
    }
    function submitNow() {
      G.sub = 1; save();
      return submitScore(G.s);
    }
    function endGame() {
      var p = submitNow();
      later(function () { showOver(p); }, 520);
    }
    function lineFor(best, other, r) {
      /* porovnání mého rekordu s druhým */
      if (other === null || other === undefined) return '';
      var o = info.other;
      if (best > other) return 'Předháníš ' + acc(o) + ' o ' + fmt(best - other) + ' ' + bodu(best - other);
      if (best < other) return 'Do rekordu ' + acc(o) + ' ti chybí ' + fmt(other - best) + ' ' + bodu(other - best);
      return 'S rekordem ' + acc(o) + ' jste vyrovnaní';
    }
    function showOver(p) {
      if (destroyed || ov) return;
      board.classList.add('d48-over');
      ov = h('div', 'd48-ov'); var card = h('div', 'd48-card'); ov.appendChild(card); board.appendChild(ov);
      anim(card, [{ opacity: 0, transform: 'translateY(14px) scale(.94)' }, { opacity: 1, transform: 'translateY(0) scale(1)' }], { duration: 260, easing: 'cubic-bezier(.2,.9,.3,1.2)' });
      var head = h('h3', '', 'Konec hry'), big = h('div', 'd48-big', fmt(G.s)), unit = h('div', 'd48-unit', bodu(G.s));
      var mini = h('div', 'd48-mini'), tile = h('div', 'd48-i ' + vcls(G.mt), G.mt); mini.appendChild(tile); mini.appendChild(h('span', '', 'nejvyšší dlaždice'));
      var l1 = h('div', 'd48-ln', 'Ukládám…'), l2 = h('div', 'd48-ln m', '');
      var again = h('button', '', 'Hrát znovu'); again.type = 'button'; again.className = 'd48-btn';
      again.addEventListener('click', function () { newGame(); });
      var retry = h('button', '', 'Uložit znovu'); retry.type = 'button'; retry.className = 'd48-btn alt'; retry.style.display = 'none';
      [head, big, unit, mini, l1, l2, retry, again].forEach(function (n) { card.appendChild(n); });
      function fill(r) {
        if (destroyed) return;
        if (r.failed) { head.textContent = 'Konec hry'; l1.textContent = 'Výsledek se nepodařilo uložit.'; l2.textContent = ''; retry.style.display = 'flex'; return; }
        retry.style.display = 'none';
        var best = (r.best === null || r.best === undefined) ? Math.max(G.s, info.myBest || 0) : r.best;
        var other = (r.other === undefined) ? info.otherBest : r.other;
        if (r.beat) head.textContent = 'Překonal' + (fem(me) ? 'a' : '') + ' jsi ' + acc(info.other) + '! 👑';
        else if (r.record) head.textContent = (r.prev === null || r.prev === undefined) ? 'První výsledek!' : 'Nový rekord! 🏆';
        else head.textContent = 'Konec hry';
        if (r.record) l1.textContent = (r.prev === null || r.prev === undefined) ? 'Tvůj rekord: ' + fmt(best) : 'Dřív jsi měl' + (fem(me) ? 'a' : '') + ' ' + fmt(r.prev);
        else l1.textContent = 'Tvůj rekord: ' + fmt(best) + (best > G.s ? ' (chybělo ' + fmt(best - G.s) + ')' : '');
        l2.textContent = lineFor(best, other, r);
      }
      if (G.res) fill(G.res);
      else if (p) p.then(function (r) { r = r || {}; if (!r.failed) { G.res = { best: r.best, prev: r.prev, other: r.other, record: !!r.record, beat: !!r.beat }; save(); } fill(r); if (r.failed) { G.sub = 0; save(); } });
      else fill({ best: info.myBest, other: info.otherBest, record: false, beat: false });
      retry.addEventListener('click', function () {
        l1.textContent = 'Ukládám…'; retry.style.display = 'none';
        submitNow().then(function (r) { r = r || {}; if (!r.failed) { G.res = { best: r.best, prev: r.prev, other: r.other, record: !!r.record, beat: !!r.beat }; save(); } else { G.sub = 0; save(); } fill(r); });
      });
    }
    function hideOver() { if (ov && ov.parentNode) ov.parentNode.removeChild(ov); ov = null; board.classList.remove('d48-over'); }

    /* ---- nová hra ---- */
    function newGame() {
      cancelAsk(); hideOver(); clearTimeout(overT);
      if (banner && banner.parentNode) banner.parentNode.removeChild(banner); banner = null;
      G = fresh(); clearTiles();
      for (var k = 0; k < 2; k++) { var i = randEmpty(), v = spawnVal(); G.b[i] = v; var t = mkTile(v, i, true); cell[i] = t; reveal(t, 'spawn'); if (v > G.mt) G.mt = v; }
      lastChipKey = ''; setNum(); chipsRender(); btnRender(); save();
    }
    function onNewBtn() {
      if (G.o) { newGame(); return; }
      if (G.n === 0) return;
      if (!asking) { asking = true; btnRender(); clearTimeout(confirmT); confirmT = later(cancelAsk, 3200); return; }
      /* potvrzeno: opuštěná hra se započítá, pokud má skóre */
      cancelAsk();
      if (G.s > 0 && !G.sub) { G.sub = 1; submitScore(G.s); }
      newGame();
    }
    newBtn.addEventListener('click', onNewBtn);

    /* ---- vstup ---- */
    var gid = -1, gx = 0, gy = 0, gdone = false, TH = 24;
    function dirOf(dx, dy) { return Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }
    function pd(e) {
      if (e.target && e.target.closest && e.target.closest('button')) return;
      if (gid !== -1) return;
      gid = e.pointerId; gx = e.clientX; gy = e.clientY; gdone = false;
      try { wrap.setPointerCapture(e.pointerId); } catch (x) {}
    }
    function pm(e) {
      if (e.pointerId !== gid || gdone) return;
      var dx = e.clientX - gx, dy = e.clientY - gy;
      if (Math.max(Math.abs(dx), Math.abs(dy)) >= TH) { gdone = true; doMove(dirOf(dx, dy)); }
    }
    function pu(e) {
      if (e.pointerId !== gid) return;
      if (!gdone && e.type === 'pointerup') { var dx = e.clientX - gx, dy = e.clientY - gy; if (Math.max(Math.abs(dx), Math.abs(dy)) >= TH) doMove(dirOf(dx, dy)); }
      gid = -1; gdone = false;
    }
    wrap.addEventListener('pointerdown', pd); wrap.addEventListener('pointermove', pm);
    wrap.addEventListener('pointerup', pu); wrap.addEventListener('pointercancel', pu);
    keyH = function (e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      var d = e.key === 'ArrowLeft' ? 'left' : e.key === 'ArrowRight' ? 'right' : e.key === 'ArrowUp' ? 'up' : e.key === 'ArrowDown' ? 'down' : null;
      if (!d) return; e.preventDefault(); doMove(d);
    };
    window.addEventListener('keydown', keyH);

    /* ---- start / obnovení ---- */
    G = load();
    if (G) {
      buildFromBoard(); setNum(); chipsRender(); btnRender();
      if (G.o) { if (!G.sub) { var pp = submitNow(); showOver(pp); } else showOver(null); }
      else checkPass(false);
    } else newGame();

    /* zkušební háček: jen v ?dev režimu, hra na něm nezávisí */
    var hook = null;
    if (/[?&]dev(=|&|$)/.test(location.search)) {
      hook = window.__d2048Test = {
        state: function () { return JSON.parse(JSON.stringify(G)); },
        board: function () { return G.b.slice(); },
        rng: function (fn) { rng = fn || Math.random; },
        set: function (b, s, extra) {
          settle(); hideOver(); G = fresh(); G.b = b.slice(); G.s = s || 0; G.n = 1; G.mt = Math.max.apply(null, b); if (extra) Object.keys(extra).forEach(function (k) { G[k] = extra[k]; });
          buildFromBoard(); setNum(); lastChipKey = ''; chipsRender(); btnRender(); save();
          if (G.o) showOver(null);
        },
        move: function (d) { return doMove(d); },
        dom: function () {
          var live = [], deadN = 0; Array.prototype.forEach.call(layer.children, function (e) { if (e.classList.contains('dead')) deadN++; else live.push({ v: +e.getAttribute('data-v'), i: +e.getAttribute('data-i'), txt: e.textContent, hidden: e.firstChild.style.visibility === 'hidden' }); });
          return { live: live, dead: deadN, total: layer.children.length };
        },
        pending: function () { return pend.length + dead.length; }
      };
    }

    return {
      update: function (i) {
        info = i; if (destroyed) return;
        lastChipKey = ''; chipsRender(); checkPass(true);
      },
      destroy: function () {
        destroyed = true;
        timers.forEach(clearTimeout); timers = [];
        anims.slice().forEach(function (a) { try { a.cancel(); } catch (e) {} }); anims = [];
        window.removeEventListener('keydown', keyH);
        if (hook && window.__d2048Test === hook) { try { delete window.__d2048Test; } catch (e) { window.__d2048Test = undefined; } }
        if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
      }
    };
  }

  if (typeof TukGames !== 'undefined') {
    TukGames.registerSolo({
      id: 'd2048', name: '2048', icon: '🔢',
      blurb: 'Spojuj stejná čísla a dojdi co nejdál.',
      rules: 'Táhni prstem kamkoli na ploše — všechny dlaždice sjedou tím směrem.\nKdyž se srazí dvě stejné, spojí se v jednu s dvojnásobkem a přičtou se ti body.\nPo každém tahu přibude nová dvojka (nebo čtyřka). Hra končí, když už nejde žádný tah.\nPo dosažení 2048 můžeš hrát dál. Rozehranou hru si appka pamatuje.',
      unit: 'bodů',
      mount: mount
    });
  }
  if (typeof module === 'object' && module && module.exports) {
    module.exports = { slideLine: slideLine, collapse: collapse, moveBoard: moveBoard, canMove: canMove, lineCells: lineCells };
  }
})();
