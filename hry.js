/* Ťuk — hry: společný základ (lobby, tahy, sázky, skóre, vzkazy). Jednotlivé hry jsou v games/*.js */
(function () {
  'use strict';
  var NAMES = { teri: 'Teri', miki: 'Miki' };
  var STAKES = ['Masáž', 'Mačkání', 'Snídaně do postele', 'Nádobí', 'Výběr filmu', 'Den bez úklidu', 'Kytička', 'Pusa'];
  var SPOLU = { vlna: 1 };   /* společné hry: nemají výherce, do vzájemného skóre se nepočítají */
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
  /* ---------- klávesnice telefonu pro hry ----------
     Jedno neviditelné pole drží klávesnici otevřenou po celou hru. Hra dostává písmena (key), mazání (back) a odeslání (enter).
     Když klávesnice vyjede, celá hra se zmenší do místa nad ní. iPhone ji smí otevřít jen po klepnutí, proto „Klepni a piš". */
  var TukKb = window.TukKb = (function () {
    var F = {}, h = null, num = false, on = false, pills = [], typed = false, ov = 0, tBlur = 0, mv = null, K = {};
    var touch = false; try { touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0; } catch (e) {}
    function clean(s) { return String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(num ? /[^0-9]/g : /[^a-z0-9 ]/g, ''); }
    function field(n) {
      var k = n ? 'n' : 't'; if (F[k]) return F[k];
      var i = el('input', { class: 'h-kbin', type: 'text', inputmode: n ? 'numeric' : 'text', 'aria-label': n ? 'Piš číslice' : 'Piš písmena', name: 'tuk-hra-' + k, autocomplete: 'off', autocorrect: 'off', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'send', 'data-kb': k });
      i._l = '';
      i.addEventListener('input', function () {
        var v = clean(i.value), l = i._l, p = 0, a, b; if (v === l) return; typed = true;
        while (p < v.length && p < l.length && v[p] === l[p]) p++;
        i._l = v; if (h) { for (a = l.length; a > p && h; a--) h.back(); for (b = p; b < v.length && h; b++) h.key(v[b]); }
        show();
      });
      i.addEventListener('keydown', function (e) {
        if (e.key !== 'Enter') return; e.preventDefault(); if (e.repeat) return; typed = true; if (h) h.enter();
        if (!e.isComposing) { i.value = n ? '' : clean(i.value).trim().slice(-24) + ' '; i._l = i.value; }
      });
      i.addEventListener('focus', function () { end(i); fit(); });
      i.addEventListener('blur', function () { typed = false; setTimeout(fit, 0); });
      document.body.appendChild(i); F[k] = i; return i;
    }
    function end(i) { try { i.setSelectionRange(i.value.length, i.value.length); } catch (e) {} }
    function focused() { var a = document.activeElement; return a && (a === F.t || a === F.n) ? a : null; }
    function up() { return !!focused() && (ov > 0 || typed || !touch); }
    function show() { var u = up(); pills.forEach(function (p) { p.style.display = u ? 'none' : ''; }); }
    function fit() {
      var vv = K._vv || window.visualViewport, f = focused(), H = document.documentElement.clientHeight, o = f && vv ? Math.round(H - vv.height - vv.offsetTop) : 0; if (o < 50) o = 0;
      var t = o ? Math.max(0, Math.round(vv.offsetTop)) : 0;
      if (o !== ov || t !== K._t) { ov = o; K._t = t; root.style.bottom = o ? o + 'px' : ''; root.style.top = t ? t + 'px' : ''; root.classList.toggle('kbd', o > 0); root.classList.toggle('kbd-low', o > 0 && H - o < 640); root.classList.toggle('kbd-min', o > 0 && H - o < 440); }
      show();
    }
    function focus() {
      var i = field(num); clearTimeout(tBlur);
      if (document.activeElement === i) { if (up()) return; i.blur(); }   /* bez klávesnice, i když je vybrané: znovu otevřít */
      i.focus({ preventScroll: true }); end(i); fit();
    }
    function free(t) { return on && t && t.closest && !t.closest('button,a,input,textarea,.h-sheet-bg,.h-saybox'); }
    root.addEventListener('touchstart', function (e) { var t = e.touches[0]; mv = e.touches.length === 1 ? [t.clientX, t.clientY] : null; }, { passive: true });
    root.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], ok = mv && Math.hypot(t.clientX - mv[0], t.clientY - mv[1]) < 14; mv = null;
      if (ok && free(e.target)) { e.preventDefault(); focus(); }
    }, { passive: false });
    root.addEventListener('click', function (e) { if (free(e.target)) focus(); });
    if (window.visualViewport) { window.visualViewport.addEventListener('resize', fit); window.visualViewport.addEventListener('scroll', fit); }
    window.addEventListener('resize', fit);
    /* hra chce psát; hh = { key, back, enter }, bez hh jen připraví klávesnici dopředu */
    K.want = function (hh, n) {
      var was = focused(); clearTimeout(tBlur); h = hh || null; on = true; if (num !== !!n) typed = false; num = !!n; var i = field(num); i.value = i._l = '';
      if (was && was !== i && up()) i.focus({ preventScroll: true }); else if (!touch && !was) { var a = document.activeElement; if (!a || a === document.body || a.tagName === 'BUTTON') i.focus({ preventScroll: true }); }
      fit(); return hh;
    };
    /* konec psaní; keep = mezi koly ji nech otevřenou */
    K.off = function (hh, keep) { if (hh && hh !== h) return; h = null; on = !!keep; clearTimeout(tBlur); tBlur = setTimeout(function () { if (h) return; on = false; var f = focused(); if (f) f.blur(); fit(); }, keep ? 15000 : 120); };
    K.pill = function (t) {
      var b = el('button', { type: 'button', class: 'h-kbpill', 'data-kbpill': '1' }); b.innerHTML = '<svg width="24" height="18" viewBox="0 0 24 18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="1" y="1" width="22" height="16" rx="3.500"/><path d="M5 5.500h.01M9 5.500h.01M13 5.500h.01M17 5.500h.01M5 9h.01M9 9h.01M13 9h.01M19 9h.01M7 12.800h10"/></svg>';
      b.appendChild(el('span', null, t || 'Klepni a piš'));
      b.addEventListener('touchend', function (e) { e.preventDefault(); on = true; focus(); }, { passive: false }); b.addEventListener('click', function () { on = true; focus(); });
      pills = pills.filter(function (p) { return p.isConnected; }).concat(b); setTimeout(show, 0); return b;
    };
    K.reset = function () { h = null; on = false; clearTimeout(tBlur); var f = focused(); if (f) f.blur(); fit(); };
    K.fit = fit; K.up = up; return K;
  })();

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

  /* ---------- ikony her: vlastní kreslené SVG 48×48, světlo zleva shora, jeden stín. Bez gradientů a id, takže se můžou na stránce opakovat. ---------- */
  var ICONS = (function () {
    function tile(bg, body) { return '<svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><rect width="48" height="48" rx="12" fill="' + bg + '"/>' + body + '<rect x=".5" y=".5" width="47" height="47" rx="11.5" fill="none" stroke="#2B1E22" stroke-opacity=".16"/></svg>'; }
    function R(x, y, w, h, r, f, more) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + r + '" fill="' + f + '"' + (more || '') + '/>'; }
    function C(x, y, r, f, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"' + (more || '') + '/>'; }
    function P(d, f, more) { return '<path d="' + d + '" fill="' + f + '"' + (more || '') + '/>'; }
    function L(d, col, w, more) { return '<path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"' + (more || '') + '/>'; }
    function T(x, y, size, f, t) { return '<text x="' + x + '" y="' + y + '" text-anchor="middle" font-family="Inter,system-ui,sans-serif" font-weight="800" font-size="' + size + '" fill="' + f + '">' + t + '</text>'; }
    function G(tr, body) { return '<g transform="' + tr + '">' + body + '</g>'; }
    var SH = '#000" fill-opacity=".26';
    var I = {};

    /* Pyramida */
    I.azq = (function () {
      /* vlastní kamenná pyramida za soumraku: tři řady bloků, malinový a modrý už někomu patří */
      function b(x, y, f, t) { return R(x, y, 11, 9.500, .4, f) + P('M' + x + ' ' + y + 'l2.500-2.500h11l-2.500 2.500z', t); }
      var st = '#D9AE82', sl = '#F3D7B4', out = '';
      out += P('M.260 38.500H47.740A12 12 0 0 1 36 48H12A12 12 0 0 1 .260 38.500Z', '#3A2A3C') + P('M9 40.500H42.500L44.500 41.500 41.500 44Z', '#1F1520');
      function side(x, y) { return P('M' + x + ' ' + y + 'l2.500-2.500v9.500l-2.500 2.500z', '#7C5560'); }
      out += b(18, 12, st, sl) + side(29, 12);
      out += b(12.500, 21.500, '#BE4668', '#E48BA3') + b(23.500, 21.500, st, sl) + side(34.500, 21.500);
      out += b(7, 31, st, sl) + b(18, 31, st, sl) + b(29, 31, '#3F6C90', '#86AFCB') + side(40, 31);
      return tile('#573B55', out);
    })();

    /* Dobývání: hradní věž s praporem na dřevěném stole */
    I.dob = tile('#4A2D16',
      L('M0 15H48M0 32H48', '#38220F', 1.2) +
      P('M14 21V17h4.5v3H22v-3h4.500v3H30v-3h4.500h3v8H34.500l1.500 18H14l1.500-18H12.500V17Z', SH, ' transform="translate(2 1.500)"') +
      P('M15.500 24h17L34.500 43h-21Z', '#EFE0B8') + P('M26 24h6.500L34.500 43H26Z', '#C9B27F') +
      P('M12 16h5v3.500h4.500V16h5v3.500H31V16h5v9.500H12Z', '#EFE0B8') + P('M26.500 19.500H31V16h5v9.500h-9.500Z', '#C9B27F') +
      P('M20 43v-7a4 4 0 0 1 8 0v7Z', '#38220F') + R(22.600, 27.500, 2.800, 4.600, 1.400, '#38220F') +
      L('M24 16V5', '#EFE0B8', 1.800) + P('M25 5h13l-3.500 3.800L38 12.600H25Z', '#E57A32') + P('M25 9h13l-3.500-.2L38 12.600H25Z', '#C9622F'));

    /* Souboje: dvě zkřížené vařečky se stuhou v barvě hráče */
    I.duel = (function () {
      function spoon(rot, band) {
        return G('translate(24 24.500) rotate(' + rot + ')', R(-2.200, -6, 4.400, 26, 2.200, '#E0AE70') + R(0, -5, 2.200, 24.500, 1.100, '#B9854C') +
          '<ellipse cx="0" cy="-12" rx="6.400" ry="8.600" fill="#E0AE70"/>' + P('M0-20.600C3.6-20.600 6.400-16.800 6.400-12S3.6-3.4 0-3.4Z', '#B9854C') +
          '<ellipse cx="-.4" cy="-12.600" rx="3.600" ry="5.400" fill="#A9743F"/>' + '<ellipse cx=".3" cy="-11.800" rx="3" ry="4.600" fill="#C8955B"/>' +
          R(-2.700, 11.500, 5.400, 4.600, 1, band));
      }
      return tile('#3A272F', spoon(-40, '#5B8FB8') + G('translate(1.200 1.800)', G('translate(24 24.500) rotate(40)', R(-2.200, -6, 4.400, 26, 2.200, '#000', ' fill-opacity=".3"'))) + spoon(40, '#D4567A'));
    })();

    /* Kresli a hádej: papír s čárou a tužka */
    I.kresli = tile('#2E5A52', G('translate(1.200 1.800)', R(8, 9, 26, 30, 3, '#000', ' fill-opacity=".25"')) + R(8, 8, 26, 30, 3, '#FFFDF8') + L('M13 29c1.500-11 5-14 7.500-9s4 8 6 4 2.500-7 4-7', '#D8342F', 3) +
      G('translate(33 24) rotate(38)', R(-3.600, -17, 7.200, 24, 1, '#E8B23A') + R(0, -17, 3.600, 24, 0, '#C9921F') + R(-3.600, -17, 7.200, 4.500, 1, '#D4607F') + P('M-3.600 7H3.600L0 14Z', '#F2C9A5') + P('M-1.300 11.500H1.300L0 14Z', '#2B1E22')));

    /* Troufneš si?: dvě bubliny s čísly */
    I.troufas = tile('#2A3150', P('M6 8h21a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H15l-6 5.500V26H8a4 4 0 0 1-4-4V10a2 2 0 0 1 2-2Z', '#BE4668') + T(17.500, 22, 13, '#fff', '7?') +
      G('translate(1 1.500)', P('M42 22H22a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h12l6 5v-5h2a4 4 0 0 0 3-4v-9a4 4 0 0 0-3-4Z', '#000', ' fill-opacity=".28"')) + P('M41 21H21a4 4 0 0 0-4 4v9a4 4 0 0 0 4 4h12l6 5v-5h2a4 4 0 0 0 4-4v-9a4 4 0 0 0-4-4Z', '#5B93BD') + T(31, 34, 13, '#fff', '9!'));

    /* Na stejné vlně: moře ze dvou barev a korálek na hřebeni */
    I.vlna = tile('#1D4E5F', P('M0 29q6-9 12 0t12 0V48H12A12 12 0 0 1 0 36Z', '#58B4E8') + P('M24 29q6-26 12 0t12 0V36a12 12 0 0 1-12 12H24Z', '#F26B4B') + L('M0 36q6-6 12 0t12 0t12 0t12 0', '#FBF5F0', 1.6, ' stroke-opacity=".4"') +
      L('M1 28q5-7.500 11 1t12 0q6-26 12 0t11 .5', '#FBF5F0', 2.6) + C(30.600, 13.600, 6.600, '#000', ' fill-opacity=".25"') + C(30, 12, 6.600, '#FBF5F0') + C(30, 12, 4.700, '#F2B632'));

    I.bomba = tile('#6A3B2C', C(23.200, 30, 14.500, '#000', ' fill-opacity=".26"') + L('M29.500 15.500C31 10 35.500 8 39 11', '#DDBE8E', 2.600) + G('translate(39.500 11)', P('M0-6 1.500-2 5.500-3 3 0 5.500 3 1.500 2 0 6-1.500 2-5.500 3-3 0-5.500-3-1.500-2Z', '#F08A24') + C(0, 0, 2, '#FFF6DD')) +
      G('rotate(28 22 28)', R(17.500, 11, 9, 5, 1.500, '#5A617A')) + C(22, 28.500, 14.500, '#2C303F') + P('M35 22.200A14.300 14.300 0 0 1 11.900 38.600A17 17 0 0 0 35 22.200Z', '#1D2029') + L('M10.800 26.500A11.500 11.500 0 0 1 16 18.800', '#FFFFFF', 2, ' stroke-opacity=".85"') +
      C(18, 25, 2.600, '#FBF5F0') + C(26, 25, 2.600, '#FBF5F0') + C(18.300, 25.300, 1.300, '#14151C') + C(25.700, 25.300, 1.300, '#14151C') + L('M18.500 33.500q3.500 3 7 0', '#F7C93E', 2));

    /* Lžeš!: hlava, které roste nos */
    I.lzes = tile('#3F4729', G('translate(1.200 1.800)', C(18, 25, 12.500, '#000', ' fill-opacity=".26"') + L('M27 27.500H41', '#000', 5.400, ' stroke-opacity=".26"')) +
      C(5.800, 25.500, 2.900, '#A63A5A') + C(18, 25, 12.500, '#D4567A') + L('M27 28.300H41', '#A63A5A', 5.200) + L('M27 27H41', '#F0A3B7', 5.200) +
      C(14.600, 21.600, 3.300, '#FFFDF8') + C(22.400, 21.600, 3.300, '#FFFDF8') + C(15.900, 22.500, 1.500, '#1E2212') + C(23.700, 22.500, 1.500, '#1E2212') +
      L('M12 15.800q2.400-2.400 5-1.600M20.500 14.200q2.800-.4 4.800 1.800', '#1E2212', 1.500) + L('M14.500 32.200q1.400-1.800 2.600 0t2.600 0 2.600 0', '#1E2212', 1.700));

    /* Vzdušný hokej: javorový stůl s leštěnou deskou, dvě pálky a puk */
    I.hokej = tile('#4B3527', R(9.200, 4.800, 32, 41, 7, '#000', ' fill-opacity=".28"') + R(8, 3.500, 32, 41, 7, '#E2BE87') + R(11, 6.500, 26, 35, 4.500, '#EDF5F8') + L('M11.500 24H36.500', '#B48A52', 1.500) + C(24, 24, 4.200, 'none', ' stroke="#B48A52" stroke-width="1.300"') +
      R(18.500, 4, 11, 2.600, 1, '#3F6C8F') + R(18.500, 41.400, 11, 2.600, 1, '#BE4668') + C(18.600, 14.600, 5.400, '#000', ' fill-opacity=".2"') + C(18, 13.500, 5.400, '#3F6C8F') + C(18, 13.500, 2.300, '#E6C592') + C(30.100, 35.600, 5.900, '#000', ' fill-opacity=".2"') + C(29.500, 34.500, 5.900, '#BE4668') + C(29.500, 34.500, 2.500, '#E6C592') + C(27, 21.500, 3.300, '#2A262B', ' stroke="#E8B23A" stroke-width="1.200"'));

    /* My dva: dvě překrývající se bubliny */
    I.mydva = tile('#F3E3DC',
      P('M9 8h19a5 5 0 0 1 5 5v9a5 5 0 0 1-5 5H15l-7 6 1.500-6.500A5 5 0 0 1 4 22v-9a5 5 0 0 1 5-5Z', '#BE4668') +
      P('M20 18h19a5 5 0 0 1 5 5v9a5 5 0 0 1-4.500 5L41 43.500 33.500 37H20a5 5 0 0 1-5-5v-9a5 5 0 0 1 5-5Z', '#3F6C8F') +
      P('M20 18h13v4a5 5 0 0 1-5 5H15v-4a5 5 0 0 1 5-5Z', '#57324F') +
      T(29.500, 33.400, 14, '#FBF5F0', '?'));

    /* Čtyři v řadě: tmavý stojan s žetony, výherní úhlopříčka */
    I.c4 = (function () {
      var s = R(8.500, 34, 5, 9, 1, '#2B1E22') + R(34.500, 34, 5, 9, 1, '#2B1E22') + R(6, 41, 10, 3, 1.200, '#1B1115') + R(32, 41, 10, 3, 1.200, '#1B1115') +
        R(5, 9.500, 39.500, 29, 4.500, '#1B1115') + R(4, 7.500, 39.500, 29, 4.500, '#3D2A32');
      var map = ['...t', '.mtm', 'tmmt'], xs = [9.800, 19.100, 28.400, 37.700], ys = [13.300, 22, 30.700];
      map.forEach(function (row, y) {
        row.split('').forEach(function (v, x) {
          if (v === '.') s += C(xs[x], ys[y], 3.700, '#160D11');
          else s += C(xs[x], ys[y], 3.700, v === 't' ? '#A8365A' : '#356084') + C(xs[x] - .5, ys[y] - .6, 3, v === 't' ? '#E0607F' : '#62A0CC');
        });
      });
      return tile('#EBD9CD', s);
    })();

    /* Piškvorky: čtverečkovaný blok s křížky a kolečky */
    I.piskvorky = (function () {
      var s = R(9.500, 8.500, 32, 36, 2.500, '#000', ' fill-opacity=".22"') + R(8, 6.500, 32, 36, 2.500, '#FFFDF8');
      s += L('M8.500 20.500H39.500M8.500 31H39.500M18.700 12V42M29.300 12V42', '#B9C9D4', 1);
      s += R(8, 6.500, 32, 6, 2, '#3D2A32'); [13, 20.300, 27.700, 35].forEach(function (x) { s += R(x - 1, 3.800, 2, 6, 1, '#E8DCD2'); });
      function X(x, y) { return L('M' + (x - 3) + ' ' + (y - 3) + 'l6 6M' + (x + 3) + ' ' + (y - 3) + 'l-6 6', '#BE4668', 2.800); }
      function O(x, y) { return C(x, y, 3.400, 'none', ' stroke="#3F6C8F" stroke-width="2.600"'); }
      return tile('#7D97A6', s + X(13.400, 36.600) + X(24, 26) + X(34.600, 16.700) + O(24, 16.700) + O(34.600, 26) + O(34.600, 36.600));
    })();

    /* Lodě: loď shora na tmavém moři */
    I.lode = tile('#17344F',
      L('M0 16H48M0 32H48M16 0V48M32 0V48', '#FFFFFF', .7, ' stroke-opacity=".13"') +
      L('M7 11q2.500-2 5 0t5 0M29 40q2.500-2 5 0t5 0', '#8FBAD8', 1.400) +
      G('translate(24 24) rotate(-42)', P('M-19-6H9Q18-4.500 22 0Q18 4.500 9 6H-19Q-22 0-19-6Z', '#000', ' fill-opacity=".32" transform="translate(-1 3)"') +
        P('M-19-6.500H9Q18-5 22.500 0Q18 5 9 6.500H-19Q-22 0-19-6.500Z', '#CBD3DA') + P('M-20.400 0H22.500Q18 5 9 6.500H-19Q-20.200 4-20.400 0Z', '#8C9BA8') +
        R(-7, -3.800, 11, 7.600, 2, '#566878') + R(-4.500, -2.400, 5.500, 4.800, 1.400, '#E3E8EC') +
        C(10.500, 0, 2.900, '#566878') + L('M11 0H17', '#566878', 1.700) + C(-13.500, 0, 2.900, '#566878') + L('M-14 0H-19', '#566878', 1.700)) +
      C(39, 30, 3.400, '#FBF5F0') + C(39, 30, 2, '#BE4668'));

    /* Šipky: terč se zabodnutou šipkou */
    I.sipky = (function () {
      var cx = 22, cy = 26;
      function pt(r, a) { a = (a - 90) * Math.PI / 180; return (cx + r * Math.cos(a)).toFixed(2) + ' ' + (cy + r * Math.sin(a)).toFixed(2); }
      function wedge(r, i) { var a = i * 36 - 18, b = a + 36; return 'M' + cx + ' ' + cy + 'L' + pt(r, a) + 'A' + r + ' ' + r + ' 0 0 1 ' + pt(r, b) + 'Z'; }
      var s = C(cx + 1.400, cy + 1.800, 18, '#000', ' fill-opacity=".24"') + C(cx, cy, 18, '#2B1E22'), i;
      for (i = 0; i < 10; i++) s += P(wedge(15.800, i), i % 2 ? '#4E8F6B' : '#C4486A');
      for (i = 0; i < 10; i++) s += P(wedge(12.400, i), i % 2 ? '#F1E3CF' : '#33232A');
      s += C(cx, cy, 4.600, '#4E8F6B') + C(cx, cy, 2.300, '#C4486A');
      s += L('M23 25L32 16', '#DDD6D0', 1.600) + L('M29 19L35.500 12.500', '#6E595F', 4) +
        P('M34 14L34 6.500 39 2.500 39.500 8.500Z', '#F2C744') + P('M34 14L41.500 14 45.500 9 39.500 8.500Z', '#D99A22') + C(22.800, 25.200, 1.300, '#1B1115');
      return tile('#E9D6BD', s);
    })();

    /* Kelímky: tři kelímky na stole a míček */
    I.kelimky = (function () {
      function cup(x, y) {
        return G('translate(' + x + ' ' + y + ')', P('M-7.500 0H7.500L5.300 17Q0 19-5.300 17Z', '#C4486A') + P('M1.500 0H7.500L5.300 17Q3.500 17.800 1.500 18Z', '#963251') +
          L('M-6.600 6.500Q0 8.500 6.600 6.500', '#7F2943', 1) + '<ellipse cx="0" cy="0" rx="7.900" ry="2.700" fill="#FBF5F0"/><ellipse cx="0" cy=".3" rx="6" ry="1.700" fill="#7F2943"/>');
      }
      return tile('#D9AF76', L('M13 .8L5.400 45.500M35 .8L42.600 45.500', '#C3955C', 1.200) +
        '<ellipse cx="17" cy="42.500" rx="8" ry="2.500" fill="#000" fill-opacity=".2"/><ellipse cx="34" cy="42.500" rx="8" ry="2.500" fill="#000" fill-opacity=".2"/>' +
        cup(15.500, 25) + cup(31.500, 25) + cup(23.500, 9) + C(39.500, 10, 5, '#E4D8CC') + C(38.900, 9.400, 4.200, '#FFFFFF'));
    })();

    /* Slova: čtyři písmena a tah prstem přes ně */
    I.slova = (function () {
      function box(x, y, on) { return R(x, y + 2, 17, 17, 4, '#000', ' fill-opacity=".26"') + R(x, y, 17, 17, 4, on ? '#FFF4E2' : '#D9CBC0') + R(x, y + 14, 17, 3, 1.500, on ? '#E4CFA9' : '#BCABA0'); }
      function ch(x, y, c) { return T(x + 8.500, y + 12.600, 12.500, '#2B1E22', c); }
      return tile('#3F6C8F', box(5.500, 5, 1) + box(25.500, 5, 1) + box(5.500, 25, 0) + box(25.500, 25, 1) +
        L('M14 13.500H34V33.500', '#E58BA2', 6.500) + ch(5.500, 5, '\u0164') + ch(25.500, 5, 'U') + ch(5.500, 25, 'A') + ch(25.500, 25, 'K'));
    })();

    /* Minigolf: jamka s praporkem a míček na zeleném */
    I.minigolf = tile('#C9A574',
      R(4.500, 4.500, 39, 39, 8.500, '#77A562') + P('M43.500 14V35a8.500 8.500 0 0 1-8.500 8.500H14Q38 40 43.500 14Z', '#659454') +
      '<ellipse cx="29" cy="34" rx="8" ry="3.800" fill="#2F4A2A"/><ellipse cx="29" cy="34.900" rx="6.400" ry="2.600" fill="#16240F"/>' +
      P('M29 34L39 39 37 41Z', '#000', ' fill-opacity=".18"') + L('M29 34V9', '#FBF5F0', 2) + P('M28 8.500L12.500 14 28 19.500Z', '#D4567A') + P('M28 14H12.500L28 19.500Z', '#A8365A') +
      '<ellipse cx="14.800" cy="38" rx="5.500" ry="2" fill="#000" fill-opacity=".22"/>' + C(13.500, 33.500, 5.300, '#D9D3CD') + C(12.800, 32.800, 4.500, '#FFFFFF'));

    /* Pexeso: rub karty a otočená karta s deštníkem */
    I.pexeso = tile('#3A272F',
      G('rotate(-11 17 24)', R(7, 9, 21, 29, 3.500, '#BE4668') + R(9.500, 11.500, 16, 24, 2, 'none', ' stroke="#F7E4E9" stroke-width="1.300"') + C(17.500, 23.500, 4.800, '#FBF5F0') + C(17.500, 23.500, 2.200, '#BE4668')) +
      G('rotate(9 31 25)', R(21.500, 12.500, 21, 29, 3.500, '#000', ' fill-opacity=".3"') + R(20.500, 10.500, 21, 29, 3.500, '#FFFDF9') +
        P('M23.500 24Q24 16 31 16T38.500 24Q36 22 33.500 24Q31 22 28.500 24Q26 22 23.500 24Z', '#3F6C8F') + P('M31 16Q38 16 38.500 24Q36 22 33.500 24Q34 19 31 16Z', '#2D506C') +
        L('M31 23.500V32q0 2.500-2.200 2.500t-2.200-2', '#3D2A32', 1.700)));

    /* Šibenice: hořící svíčka ve svícnu */
    I.sibenice = tile('#2A1C23',
      C(24, 13, 11.500, '#F29A2E', ' fill-opacity=".16"') +
      P('M17 20Q17 18 19 18H29Q31 18 31 20V37H17Z', '#C4486A') + P('M25.500 18H29Q31 18 31 20V37H25.500Z', '#963251') +
      P('M17 20q0-2 2-2h10q2 0 2 2v1.500q-1.500.5-2 0v3.500q-1.300 2-2.600 0v-3h-4v6q-1.600 2.400-3.200 0v-5q-1.200 1-2.200 0Z', '#E0738F') +
      L('M24 18V15', '#1B1115', 1.700) + P('M24 3.500Q31 11 27.500 15Q24 18 20.500 15Q18 11 24 3.500Z', '#F29A2E') + P('M24 9Q27.500 13 26 15.200Q24 16.800 22 15.200Q20.800 13 24 9Z', '#FFE07A') +
      '<ellipse cx="24" cy="38.500" rx="14" ry="3.800" fill="#C59A55"/>' + P('M10 38.500Q12 43.500 24 43.500T38 38.500Q34 41.500 24 41.500T10 38.500Z', '#8E6A35') +
      L('M37.500 37.500q5-1 3.500-4.500t-4 0', '#C59A55', 2.200));

    /* Missi běží: hlava border kolie (jedno oko modré, jedno hnědé, jedno ucho zlomené) */
    I.missi = tile('#9CBBD6',
      P('M10.500 47Q11.500 36 17 32H31Q36.500 36 37.500 47Q36 47.600 33 47.600H15Q12 47.600 10.500 47Z', '#F8F2EA') + P('M31 32Q36.500 36 37.500 47Q36 47.600 33.500 47.600Q34 38 29 33Z', '#D9CCC0') +
      P('M11 22L9.500 3.500Q17 6.500 21 14Z', '#7A4C39') + P('M12.500 18L12 8Q16 10.500 18.500 14.500Z', '#E0AE97') +
      P('M27 14Q31 7 38 5.500L37 22Z', '#6A4536') + P('M29.500 14.500Q32 10 35.500 9L35 18Z', '#E0AE97') + P('M36 5Q42 6 42.500 14Q38 12.500 34 7.500Z', '#4E3026') +
      P('M24 10Q37 10 38 23Q37.500 29 32 34Q29 41 24 41T16 34Q10.500 29 10 23Q11 10 24 10Z', '#8C6656') +
      P('M24 10Q12 10 10 23Q10.500 29 16 34L22 20Z', '#64402F') + P('M24 10Q37 10 38 23Q37 26 35 27Q34 17 24 10Z', '#A9928A') +
      C(32, 15.500, 1.500, '#6A4536') + C(35, 20, 1, '#6A4536') + C(30, 12.500, .9, '#C8B7AD') + C(14, 17, 1, '#B19C92') +
      P('M11.500 27Q16 24 20 28L19.500 36L16 34Q13 31 11.500 27Z', '#C27B46') + P('M36.500 27Q32 24 28 28L28.500 36L32 34Q35 31 36.500 27Z', '#A9653A') +
      P('M22.800 10H25.200Q25 20 26.500 25Q32 32 29.500 37Q27 41.500 24 41.500T18.500 37Q16 32 21.500 25Q23 20 22.800 10Z', '#FDF8F1') +
      '<ellipse cx="17.600" cy="22" rx="3.300" ry="2" fill="#C27B46" transform="rotate(-15 17.600 22)"/><ellipse cx="30.400" cy="22" rx="3.300" ry="2" fill="#C27B46" transform="rotate(15 30.400 22)"/>' +
      C(17.800, 26, 3, '#271C19') + C(17.800, 26, 2, '#BFE3F2') + C(17.900, 26.100, 1, '#271C19') + C(30.200, 26, 3, '#271C19') + C(30.200, 26, 2, '#D29447') + C(30.300, 26.100, 1, '#271C19') +
      P('M20.500 32.500Q24 30.500 27.500 32.500Q27 36 24 36.500Q21 36 20.500 32.500Z', '#4A2E28') + L('M24 36.500V38.500M21.500 39q2.500 1 2.500-.5q0 1.500 2.500.5', '#4A2E28', 1));

    /* Missi na útěku: Missi zezadu běží po cestě vsí, před ní tenisák */
    I.utek = tile('#86AE66',
      P('M24 3H33L40 46.500Q38 47.600 36 47.600H12Q10 47.600 8.500 46.500Z', '#E3CB9B') + P('M29.500 3H33L40 46.500Q38 47.600 36 47.600H34Z', '#CDB07C') +
      C(28.500, 8, 3.800, '#C9E04A') + L('M25.600 6.500q2.900 2.200 5.800 0', '#F6FBDD', 1) +
      L('M4.500 7L13 22', '#8A5A33', 2.800) + P('M10.500 21.500L15.500 18.700 22 27.500 12.500 32.500Z', '#E8B23A') + P('M13.500 20L15.500 18.700 22 27.500 18 29.600Z', '#C9921F') +
      L('M14 23.500L14.500 30M16.500 23L18.800 28', '#A8781A', .9) + L('M10.800 22.300L15.800 19.500', '#BE4668', 2.600) +
      G('translate(3.500 2.200)', '<ellipse cx="25" cy="43" rx="10" ry="2.600" fill="#000" fill-opacity=".2"/>' +
        L('M19.500 34L17 41M28.500 34L31 39', '#8C6656', 4) + C(17, 41.500, 2.300, '#F8F2EA') + C(31.200, 39.500, 2.300, '#F8F2EA') +
        '<ellipse cx="24" cy="30" rx="8.500" ry="10" fill="#A9928A"/>' + P('M24 20Q32.500 20 32.500 30T24 40Q29 34 28 27Z', '#8C6656') +
        C(20.500, 29, 2.600, '#6A4536') + C(27, 34.500, 2, '#6A4536') + C(22, 36, 1.200, '#6A4536') +
        P('M18 21Q24 25 30 21L29 17H19Z', '#FDF8F1') +
        P('M17.500 16L14.500 6Q20 8 22 13Z', '#6A4536') + P('M30.500 16L33.500 6Q28 8 26 13Z', '#6A4536') + P('M33.500 6Q37 8 36 12Q34 10 31.500 8.500Z', '#4E3026') +
        C(24, 16.500, 6.300, '#8C6656') + P('M24 10.500Q29.500 10.500 30.300 16.500Q27 14 24 10.500Z', '#A9928A') + L('M24 11.500V15', '#FDF8F1', 1.600) +
        L('M24 32Q31 29 36 22', '#8C6656', 4.800) + L('M36 22q2-3 2.500-6', '#FDF8F1', 4.200)));

    /* Věž: patra domu a další na háku jeřábu */
    I.vez = (function () {
      function floor(x, y, body, shade, win) { return R(x, y, 20, 10, 1, body) + R(x + 13, y, 7, 10, 1, shade) + R(x - 1, y - 1.200, 22, 2.400, 1, '#FBF6EE') + R(x + 3, y + 3, 4, 5, .8, win) + R(x + 10, y + 3, 4, 5, .8, win); }
      return tile('#A9C6E0',
        C(8, 37, 7, '#FBF5F0', ' fill-opacity=".55"') + C(41, 24, 5, '#FBF5F0', ' fill-opacity=".55"') +
        L('M28 2V8M20 15L28 8 36 15', '#3D2D33', 1.500) + R(25.500, 5.500, 5, 4, 1.200, '#E8B23A') +
        floor(18, 14, '#D4607A', '#A93F59', '#FFE9A8') +
        floor(13, 27.500, '#F4E9DA', '#D5BFA6', '#46597C') + floor(15, 37.500, '#F1CF80', '#D3A854', '#46597C') + R(10, 46.200, 28, 1.500, .75, '#5E8C4E'));
    })();

    /* 2048: deska s dlaždicemi */
    I.d2048 = tile('#C9AE9D',
      R(5, 7, 38, 22, 4.500, '#000', ' fill-opacity=".22"') + R(5, 5, 38, 22, 4.500, '#E8B23A') + R(5, 23, 38, 4, 2, '#C9921F') + T(24, 20, 13.600, '#3A2108', '2048') +
      R(5, 31, 17.500, 13, 3.500, '#BE4668') + T(13.750, 41, 9.500, '#FFFFFF', '64') +
      R(25.500, 31, 17.500, 13, 3.500, '#F5B887') + T(34.250, 41, 9.500, '#4A2F2A', '8'));

    /* vyhraná sázka */
    I.kupon = tile('#F3E3DC',
      R(10.500, 22, 30, 22, 2, '#000', ' fill-opacity=".2"') + R(9, 21, 30, 21, 2, '#C4486A') + R(29, 21, 10, 21, 2, '#A8365A') +
      R(7, 14.500, 34, 9, 2, '#D4567A') + R(29, 14.500, 12, 9, 2, '#BE4668') + R(21, 14.500, 6, 27.500, 0, '#F2C744') +
      P('M24 14.500Q13 13.500 14 8.500Q17 4.500 24 14.500Q31 4.500 34 8.500Q35 13.500 24 14.500Z', '#F2C744') + C(24, 14, 2.400, '#D99A22'));
    return I;
  })();
  /* ikona hry: kreslená, pro neznámou hru zůstane emoji */
  function gameIcon(id, emoji, size, emojiAttrs) {
    if (!Object.prototype.hasOwnProperty.call(ICONS, id)) { var a = emojiAttrs; a.text = emoji; return el('div', a); }
    var d = el('div', { class: 'h-art', 'data-art': id, style: 'width:' + size + 'px;height:' + size + 'px' });
    d.innerHTML = ICONS[id]; return d;
  }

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
      svet: function () { return later(qs.get('svet') === '1' ? [{ k: 'n', d: '{"privitani":[1,"miki",{"zapnuto":true}]}' }] : []); },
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
      say: function (id, t) { var a = load(), g = a.filter(function (x) { return x.id === id; })[0]; if (g) { g.note = { who: devRole, txt: t.slice(0, 120), at: new Date().toISOString() }; save(a); } return later({ ok: true }); },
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
      svet: function () { return S().rpc('tuk_svet_klice', { p_svet: 'ostrov-2', p_klice: ['n'] }); },
      say: function (id, t, push) { return S().rpc('tuk_game_say', { p_id: id, p_text: t, p_push: !!push }); },
      react: function (id, e) { return S().rpc('tuk_game_react', { p_id: id, p_emoji: e }); },
      end: function (id, act) { return S().rpc('tuk_game_end', { p_id: id, p_action: act }); }
    };
  }

  /* ---------- hry se stahují až na požádání ----------
     Menu zná hry jen z katalogu (window.TUK_KATALOG, skládá build_hry.py). Kód hry se stáhne a spustí, až když ji hráč
     otevře; po odchodu se modul zahodí i s tím, co drží (slovník, banky otázek, obrázky, styly). Stažený kód zůstává
     v CacheStorage, takže jednou otevřená hra jde otevřít i bez signálu. */
  var KOD = 'tuk-hry-kod', lazy = {};
  (window.TUK_KATALOG || []).forEach(function (k) {
    var stub = { id: k.id, name: k.name, icon: k.icon, blurb: k.blurb };
    lazy[k.id] = { src: k.src, solo: !!k.solo, stub: stub, loaded: false, wait: null, globals: [], styles: [] };
    if (k.solo) { solos[k.id] = stub; soloOrder.push(k.id); } else { mods[k.id] = stub; order.push(k.id); }
  });
  function ready(id) { return !lazy[id] || lazy[id].loaded; }
  /* zapamatuj styly, které hra během fn přidala do stránky, ať je jde s ní zase odstranit */
  function ownStyles(id, fn) {
    var was = Array.prototype.slice.call(document.head.querySelectorAll('style'));
    try { return fn(); }
    finally { if (lazy[id]) Array.prototype.forEach.call(document.head.querySelectorAll('style'), function (s) { if (was.indexOf(s) < 0 && /-css\d*$/.test(s.id) && s.id.indexOf('tuk-') !== 0) lazy[id].styles.push(s); }); }
  }
  function kodZCache(src) {
    if (!window.caches) return Promise.resolve(null);
    return window.caches.open(KOD).then(function (c) { return c.match(src); }).then(function (r) { return r ? r.text() : null; }).catch(function () { return null; });
  }
  function kodZeSite(src) {
    var stop = window.AbortController ? new AbortController() : null, t = 0;
    var limit = new Promise(function (ok, no) { t = setTimeout(function () { if (stop) stop.abort(); no(new Error('timeout')); }, 30000); });
    var net = fetch(src, stop ? { signal: stop.signal } : {}).then(function (r) { if (!r.ok) throw new Error('http ' + r.status); return r.text(); });
    return Promise.race([net, limit]).then(function (x) { clearTimeout(t); return x; }, function (e) { clearTimeout(t); throw e; });
  }
  function ulozKod(src, code) {
    if (!window.caches) return;
    window.caches.open(KOD).then(function (c) {
      var full = new URL(src, location.href);
      return c.keys().then(function (ks) {
        return Promise.all(ks.filter(function (q) { var u = new URL(q.url); return u.pathname === full.pathname && u.href !== full.href; }).map(function (q) { return c.delete(q); }));
      }).then(function () { return c.put(src, new Response(code, { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } })); });
    }).catch(function () {});
  }
  function spust(id, code) {
    var L = lazy[id];
    if (L.loaded) return true;
    var was = Object.keys(window);
    ownStyles(id, function () {
      var s = document.createElement('script'); s.textContent = code + '\n//# sourceURL=' + L.src;
      document.head.appendChild(s); s.remove();
    });
    L.globals = Object.keys(window).filter(function (k) { return was.indexOf(k) < 0; });
    if (!L.loaded) release(id, true);
    return L.loaded;
  }
  /* Promise, který uspěje, až je hra spuštěná */
  function need(id) {
    var L = lazy[id];
    if (!L || L.loaded) return Promise.resolve();
    if (L.wait) return L.wait;
    var p = kodZCache(L.src).then(function (cached) {
      if (cached !== null) { if (spust(id, cached)) return; }
      return kodZeSite(L.src).then(function (code) { if (!spust(id, code)) throw new Error('hra ' + id + ' se nespustila'); ulozKod(L.src, code); });
    }).then(function () { L.wait = null; }, function (e) { L.wait = null; console.warn(e); throw e; });
    L.wait = p; return p;
  }
  /* zahoď modul hry (jen když zrovna není na obrazovce) */
  function release(id, force) {
    var L = lazy[id];
    if (!L || (!force && (!L.loaded || A.instKind === id))) return;
    L.loaded = false;
    if (L.solo) solos[id] = L.stub; else mods[id] = L.stub;
    L.globals.forEach(function (k) { try { delete window[k]; } catch (e) { window[k] = undefined; } });
    L.styles.forEach(function (s) { s.remove(); });
    L.globals = []; L.styles = [];
  }
  function loadBox(failed, retry) {
    if (!failed) return el('div', { role: 'status', 'data-load': 'wait', style: 'padding:48px 20px;text-align:center;color:var(--soft);font-size:14px', text: 'Stahuju hru…' });
    return el('div', { role: 'alert', 'data-load': 'fail', style: 'padding:32px 20px;display:flex;flex-direction:column;align-items:center;gap:14px;text-align:center;font-size:14px;color:var(--muted)' }, [
      el('div', { text: 'Hru se nepodařilo stáhnout. Zkontroluj připojení.' }),
      el('button', { class: 'h-btn', 'data-load-retry': '1', text: 'Zkusit znovu', onclick: retry })
    ]);
  }
  /* obrazovka hry, než se kód stáhne; překreslení lobby/dotazování ji nesmí stavět znovu */
  function loadScreen(key, kind, title) {
    if (A.instId === 'load:' + key) return;
    unmount(kind); root.textContent = '';
    var box = el('div', 'h-scroll h-wrap');
    root.appendChild(header(title, '', closeGame)); root.appendChild(box);
    A.instId = 'load:' + key;
    function here() { return A.instId === 'load:' + key && box.isConnected; }
    function go() {
      box.textContent = ''; box.appendChild(loadBox(false));
      need(kind).then(function () {
        if (here()) { A.instId = null; render(); } else release(kind);
      }, function () { if (here()) { box.textContent = ''; box.appendChild(loadBox(true, go)); } });
    }
    go(); devBar();
  }
  /* „Nová hra": nejdřív stáhnout, pak teprve list s nastavením výzvy */
  function challenge(id) {
    if (ready(id)) { newSheet(mods[id]); return; }
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) bg.remove(); } }), sh = el('div', 'h-sheet');
    bg.appendChild(sh); document.body.appendChild(bg);
    function go() {
      sh.textContent = ''; sh.appendChild(el('div', { class: 'h-title', text: lazy[id].stub.name })); sh.appendChild(loadBox(false));
      need(id).then(function () {
        if (!bg.isConnected) { release(id); return; }
        bg.remove(); if (A.view === 'lobby') newSheet(mods[id]); else release(id);
      }, function () { if (bg.isConnected) { sh.lastChild.remove(); sh.appendChild(loadBox(true, go)); } });
    }
    go();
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
      var sig = JSON.stringify([role, d.live.map(function (g) { return [g.id, g.rev, g.react && g.react.at, g.paid, g.note && g.note.at]; }), d.done.map(function (g) { return [g.id, g.paid, g.react && g.react.at, g.note && g.note.at]; }), d.score.length, (d.records || []).map(function (x) { return [x.kind, x.who, x.score]; })]);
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
      if (m.e === 'say') { if (typeof m.t === 'string' && m.t.trim()) { heardSay = { t: m.t.trim().slice(0, 120), at: Date.now() }; say(o, heardSay.t); } return; }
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
  /* zpráva odejde hned: kdo je ve hře, vidí ji okamžitě, jinak mu přijde upozornění. Uloží se i ke hře, takže se neztratí. */
  var heardSay = { t: '', at: 0 };
  function sendSay(t) {
    t = String(t || '').trim().slice(0, 120); var gid = A.gid; if (!t || !gid) return Promise.resolve(false);
    var on = !!(link && link.peer() && link.send('say', { t: t })); say(A.role, t); haptic(8);
    return B.say(gid, t, !on).then(function (o) { if (o && o.gone) { toast('Hra už neexistuje.'); return false; } if (link && A.gid === gid) link.send('st'); if (!on) toast('Odesláno. ' + NAMES[other(A.role)] + ' dostane upozornění.'); return true; }, function () {
      if (on) return true; var g = byId(gid), own = document.querySelector('.h-say'); if (own) own.remove();
      if (A.gid === gid) { A.note = t; saveNote(gid, t); if (gameDom) { gameDom.input.value = t; if (gameDom.typing) gameDom.typing(); } }
      toast(g && g.status === 'live' ? 'Zpráva se neodeslala. Zkus to znovu, jinak odejde s tvým příštím tahem.' : 'Zpráva se neodeslala. Zkus to znovu.'); return false;
    });
  }
  function toggleSay() {
    if (sayBox) { closeSay(); return; }
    var inp = el('input', { class: 'h-input', placeholder: 'Napiš zprávu…', maxlength: '120', enterkeyhint: 'send', 'aria-label': 'Zpráva', oninput: function () { sayDraft = inp.value; } });
    inp.value = sayDraft;
    function go() {
      var t = inp.value.trim(); if (!t) return;
      sendSay(t);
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
  /* keep = hra, která se hned kreslí znovu (nezahazovat) */
  function unmount(keep) {
    closeLink(); TukKb.reset();
    if (A.inst && A.inst.destroy) { try { A.inst.destroy(); } catch (e) {} }
    var kind = A.instKind, stage = (gameDom && gameDom.stage) || (soloDom && soloDom.stage);
    /* plátna uvolnit hned, iPhone na ně má malý strop a nečeká na úklid paměti */
    if (stage) Array.prototype.forEach.call(stage.querySelectorAll('canvas'), function (c) { c.width = c.height = 0; });
    A.inst = null; A.instId = null; A.instKind = null; gameDom = null; soloDom = null;
    if (kind && kind !== keep) release(kind);
  }

  function scoreOf() {
    var s = { teri: 0, miki: 0, draw: 0 }, streak = { who: null, n: 0 }, list = ((A.data && A.data.score) || []).filter(function (x) { return !SPOLU[x.kind]; });
    list.forEach(function (x) { if (s[x.winner] !== undefined) s[x.winner]++; });
    for (var i = 0; i < list.length; i++) { var w = list[i].winner; if (w === 'draw') continue; if (!streak.who) { streak.who = w; streak.n = 1; } else if (w === streak.who) streak.n++; else break; }
    return { s: s, streak: streak, n: list.length };
  }

  var svetStav = null;   /* null = ještě nevím, 0 = ptám se, true/false */
  function svetProTeri() {
    if (svetStav === null) {
      svetStav = 0;
      try { if (localStorage.getItem('tuk:svet:teri') === '1') svetStav = true; } catch (e) {}
      if (svetStav !== true && B.svet) B.svet().then(function (r) {
        var ano = false; (r || []).forEach(function (x) { try { var p = JSON.parse(x.d).privitani; if (p && p[2] && p[2].zapnuto) ano = true; } catch (e) {} });
        svetStav = ano; if (ano) { try { localStorage.setItem('tuk:svet:teri', '1'); } catch (e) {} if (A.view === 'lobby') renderLobby(); }
      }).catch(function () { svetStav = false; });
    }
    return svetStav === true;
  }
  function svetKarta() {
    var b = el('button', { 'data-svet': '1', 'aria-label': 'Náš svět', style: 'display:block;width:100%;margin-top:14px;padding:0;border:0;border-radius:22px;overflow:hidden;position:relative;height:148px;text-align:left;background:#8FC7E8;color:#fff;cursor:pointer', onclick: function () { location.href = 'svet.html'; } });
    b.innerHTML = '<svg viewBox="0 0 358 148" preserveAspectRatio="xMidYMid slice" aria-hidden="true" style="position:absolute;inset:0;width:100%;height:100%">' +
      '<defs><linearGradient id="svN" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5D6FB5"/><stop offset=".6" stop-color="#E9A9A8"/><stop offset="1" stop-color="#FBD9B0"/></linearGradient></defs><path fill="url(#svN)" d="M0 0h358v148H0z"/>' +
      '<circle cx="292" cy="40" r="15" fill="#FFF1D6"/><path fill="#fff" opacity=".5" d="M30 34h52v8H30zM46 27h26v7H46zM196 22h44v7h-44z"/>' +
      '<path fill="#8B7FA8" d="M214 104V70h10V54h12V42h22v8h12v14h12v18h10v22z"/><path fill="#F0B4AC" d="M238 74h18v18h-18z"/><path fill="#F7F3F6" d="M236 42h22v6h-22zM224 54h12v5h-12zM270 64h12v5h-12z"/>' +
      '<path fill="#4F9C93" d="M0 118h358v30H0z"/><path fill="#6FAE4E" d="M150 108h22v-8h46v-4h96v8h26v14H150z"/><path fill="#7B5238" d="M298 72h6v26h-6zM184 82h5v18h-5z"/><path fill="#F0A6B4" d="M284 58h34v18h-34zM291 50h20v8h-20z"/><path fill="#4E8E46" d="M174 66h25v18h-25zM179 59h15v7h-15z"/>' +
      '<path fill="#F4EBDD" d="M210 82h22v16h-22z"/><path fill="#B9533F" d="M206 82l15-12 15 12z"/><path fill="#FFD777" d="M217 87h8v11h-8z"/></svg>' +
      '<span style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(51,36,42,.62),rgba(51,36,42,.12) 62%,rgba(51,36,42,0))"></span>' +
      '<span style="position:absolute;left:20px;bottom:18px;display:block"><span style="display:block;font-family:var(--serif);font-size:27px;font-weight:600;line-height:1.1">Náš svět</span><span style="display:block;font-size:13px;margin-top:5px;opacity:.95">Ostrov jen pro nás dva. Otoč telefon na šířku.</span></span>';
    return b;
  }
  /* Městečko: samostatná stránka mesto.html. Jméno a co se děje z místní kopie, kterou si hra uloží (jen v tomhle telefonu). */
  function mestoKarta() {
    var k = null, veta = 'Postavte si spolu vlastní vesnici.'; try { k = JSON.parse(localStorage.getItem('tuk:mesto:karta') || 'null'); } catch (e) {}
    if (k && (k.kdo !== A.role || !k.jmeno)) k = null;
    if (k) {
      var ted = Date.now(), n = k.lidi || 0; veta = '';
      (k.vety || []).some(function (v) { if (v.do && v.do < ted) { if (v.po) { veta = v.po; return true; } return false; } veta = v.t; return true; });
      if (!veta) veta = n + ' ' + (n === 1 ? 'obyvatel' : n > 1 && n < 5 ? 'obyvatelé' : 'obyvatel') + '. Co je u vás nového?';
    }
    var b = el('button', { 'data-mesto': '1', 'aria-label': 'Městečko' + (k ? ' ' + k.jmeno : ''), style: 'display:block;width:100%;margin-top:14px;padding:0;border:0;border-radius:22px;overflow:hidden;position:relative;height:148px;text-align:left;background:#CFE3C0;color:#2B1E22;cursor:pointer', onclick: function () { location.href = 'mesto.html'; } });
    b.innerHTML = '<img src="mesto-karta.webp?v=1" alt="" style="position:absolute;inset:0;width:100%;height:100%;object-fit:cover;object-position:right center">' +
      '<span style="position:absolute;inset:0;background:linear-gradient(90deg,rgba(251,245,240,.94),rgba(251,245,240,.72) 46%,rgba(251,245,240,0) 72%)"></span>' +
      '<span style="position:absolute;left:20px;right:42%;bottom:18px;display:block"><span data-n style="display:block;font-family:var(--serif);font-size:25px;font-weight:600;line-height:1.1;overflow-wrap:anywhere"></span><span data-v style="display:block;font-size:13px;line-height:1.35;margin-top:5px;color:var(--muted)"></span></span>';
    b.querySelector('[data-n]').textContent = k ? k.jmeno : 'Městečko'; b.querySelector('[data-v]').textContent = veta;
    return b;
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
    w.appendChild(mestoKarta());
    /* Náš svět: Miki ho vidí vždy, Teri až když jí Miki v nabídce hry zapne vánoční přivítání */
    if (me === 'miki' || svetProTeri()) w.appendChild(svetKarta());
    /* rozehrané */
    var mine = A.data.live.filter(function (g) { return g.turn === me || g.turn === 'both'; }), theirs = A.data.live.filter(function (g) { return g.turn === o; });
    function rowOf(g, hot) {
      var m = mods[g.kind] || { icon: '🎲' };
      return el('button', { class: 'h-row', style: hot ? 'border-color:var(--rose);box-shadow:0 0 0 1px var(--rose) inset' : '', onclick: function () { openGame(g.id); } }, [
        gameIcon(g.kind, m.icon, 48, { class: 'h-ico' }),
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
      grid.appendChild(el('button', { class: 'h-tile', 'data-game': id, onclick: function () { challenge(id); } }, [
        gameIcon(id, m.icon, 56, { style: 'font-size:30px;line-height:56px;height:56px' }),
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
          gameIcon(id, m.icon, 56, { style: 'font-size:30px;line-height:56px;height:56px' }),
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
          gameIcon('kupon', '🎁', 48, { class: 'h-ico' }),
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
          gameIcon(g.kind, m.icon, 48, { class: 'h-ico' }),
          el('div', { style: 'flex:1 1 0;min-width:0' }, [
            el('div', { style: 'font-size:15px;font-weight:600', text: g.name }),
            el('div', { style: 'font-size:12px;color:var(--muted);margin-top:2px', text: ago(g.updated_at) + (g.stake ? ' · o: ' + g.stake : '') })
          ]),
          el('div', { class: 'h-pill', style: g.winner === 'draw' ? 'color:var(--muted)' : ('color:' + UI.color(g.winner)), text: g.winner === 'draw' ? ((g.state && g.state.spolu) || 'remíza') : NAMES[g.winner] + ' 🏆' })
        ]));
      });
      w.appendChild(bh);
    }
    devBar();
  }

  function newSheet(m) {
    var o = other(A.role), stake = null, first = 'rnd', custom;
    var bg = el('div', { class: 'h-sheet-bg', onclick: function (e) { if (e.target === bg) { bg.remove(); release(m.id); } } }), sh = el('div', 'h-sheet');
    function chips(list, get, set) {
      var box = el('div', { style: 'display:flex;flex-wrap:wrap;gap:8px' });
      function draw() { box.textContent = ''; list.forEach(function (x) { box.appendChild(el('button', { class: 'h-chip' + (get() === x[0] ? ' on' : ''), text: x[1], onclick: function () { set(x[0]); draw(); } })); }); }
      draw(); return box;
    }
    sh.appendChild(el('div', { style: 'display:flex;align-items:center;gap:12px;margin-bottom:6px' }, [gameIcon(m.id, m.icon, 56, { class: 'h-ico', style: 'background:var(--card)' }), el('div', null, [el('div', { class: 'h-title', text: m.name }), el('div', { class: 'h-sub', text: m.blurb || '' })])]));
    if (!SPOLU[m.id]) sh.appendChild(el('div', { class: 'h-sec', text: 'O co hrajete' }));
    custom = el('input', { class: 'h-input', style: 'flex:none;width:100%;margin-top:10px;display:none', placeholder: 'Vlastní sázka…', maxlength: '50' });
    if (!SPOLU[m.id]) sh.appendChild(chips([[null, 'Jen tak']].concat(STAKES.map(function (s) { return [s, s]; })).concat([['__c', 'Vlastní…']]), function () { return stake; }, function (v) { stake = v; custom.style.display = v === '__c' ? 'block' : 'none'; if (v === '__c') setTimeout(function () { custom.focus(); }, 30); }));
    sh.appendChild(custom);
    /* hra může do výzvy přidat vlastní nastavení: options(ctx) → { get() } */
    var extra = null;
    if (m.options) { try { extra = ownStyles(m.id, function () { return m.options({ el: el, chips: chips, sheet: sh, me: A.role, other: o, names: NAMES }); }); } catch (e) { console.error(e); } }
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
    if (!ready(A.sid)) { loadScreen('s:' + A.sid, A.sid, m.name); return; }
    if (A.instId !== 'solo:' + A.sid) {
      unmount(A.sid); root.textContent = '';
      var more = el('button', { class: 'h-round', 'aria-label': 'Pravidla', onclick: function () { soloMenu(m); } }, '⋯');
      var stage = el('div', 'h-stage'), strip = el('div', { style: 'display:flex;gap:8px' });
      root.appendChild(header(m.name, 'na rekord · kdo dá víc', closeGame, more));
      root.appendChild(el('div', 'h-game', [stage, el('div', 'h-foot h-wrap', [strip])]));
      soloDom = { stage: stage, strip: strip }; gameDom = null; A.instId = 'solo:' + A.sid; A.instKind = m.id;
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
      try { A.inst = ownStyles(m.id, function () { return m.mount(stage, api, soloInfo(m.id)); }) || null; } catch (e) { console.error(e); stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--warn)', text: 'Hra se nenačetla.' })); }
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
    var g = byId(A.gid);
    if (!ready(g.kind)) { loadScreen('g:' + g.id, g.kind, g.name); return; }
    var m = mods[g.kind];
    if (A.instId !== g.id) {
      unmount(g.kind); root.textContent = '';
      var more = el('button', { class: 'h-round', 'aria-label': 'Možnosti', onclick: function () { gameMenu(byId(A.gid)); } }, '⋯');
      /* živé hry: nápověda vedle „…", podtitul jen když se o něco hraje */
      if (m && m.live && m.help) more = el('div', { style: 'display:flex;gap:8px;flex-shrink:0' }, [el('button', { class: 'h-round', 'aria-label': 'Jak se hraje', style: 'font-weight:600;font-size:16px;color:#6E595F', onclick: function () { ownStyles(m.id, function () { m.help(el); }); } }, '?'), more]);
      if (m && m.live) {
        var sayB = el('button', { class: 'h-round', 'aria-label': 'Poslat zprávu', 'data-say': '1', onclick: function () { toggleSay(); } });
        sayB.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>';
        more = el('div', { style: 'display:flex;gap:8px;flex-shrink:0' }, [sayB, more]);
      }
      var top = header(g.name, g.stake ? 'hraje se o: ' + g.stake : (m && m.live ? '' : 'jen tak'), closeGame, more);
      var status = el('div', { class: 'h-wrap', style: 'padding:2px 20px 8px;display:flex;justify-content:center;flex-shrink:0' });
      var stage = el('div', 'h-stage');
      var noteBox = el('div', { style: 'display:none' });
      var input = el('input', { class: 'h-input', placeholder: 'Zpráva…', maxlength: '120', 'aria-label': 'Zpráva', oninput: function () { A.note = input.value; saveNote(A.gid, A.note); } });
      var emo = el('div', 'h-emorow');
      EMOJI.forEach(function (e) { emo.appendChild(el('button', { class: 'h-emo', 'aria-label': 'Reakce ' + e, text: e, onclick: function () { react(e); } })); });
      input.setAttribute('enterkeyhint', 'send');
      var sendB = el('button', { class: 'h-btn', type: 'button', 'data-send': '1', style: 'height:44px;min-height:0;padding:0 18px;border-radius:22px;flex-shrink:0;display:none', text: 'Poslat', onclick: function () { sendNote(); } });
      function typing() { var on = !!input.value.trim(); sendB.style.display = on ? '' : 'none'; emo.querySelectorAll('.h-emo').forEach(function (b) { b.style.display = on ? 'none' : ''; }); }
      function sendNote() { var t = input.value.trim(); if (!t) return; input.value = ''; A.note = ''; saveNote(A.gid, ''); typing(); input.blur(); sendSay(t); }
      input.addEventListener('input', typing); input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); sendNote(); } });
      emo.appendChild(input); emo.appendChild(sendB);
      var foot = el('div', 'h-foot h-wrap', [noteBox, emo]);
      var wrap = el('div', 'h-game', [status, stage, foot]);
      root.appendChild(top); root.appendChild(wrap);
      gameDom = { status: status, stage: stage, noteBox: noteBox, input: input, foot: foot, emo: emo, typing: typing, end: null, live: !!(m && m.live) };
      if (gameDom.live) { status.style.display = 'none'; foot.style.display = 'none'; }
      A.instId = g.id; A.instKind = g.kind;
      if (!m) { stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--muted)', text: 'Tuhle hru tahle verze appky ještě neumí. Zavři a otevři Ťuk znovu.' })); }
      else {
        var api = { commit: function (mut, o) { return commit(g.id, mut, o); }, toast: toast, haptic: haptic, confetti: confetti, ui: UI };
        api.link = openLink(g.id);
        if (m.live) liveApi(api, g, m);
        try { A.inst = ownStyles(m.id, function () { return m.mount(stage, api, mkView(g)); }) || null; } catch (e) { console.error(e); stage.appendChild(el('div', { style: 'padding:40px 20px;text-align:center;color:var(--warn)', text: 'Hra se nenačetla.' })); }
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
      if (sn !== nv) { try { localStorage.setItem(nk, nv); } catch (e) {} if (gameDom.noteSeen !== nv) { gameDom.noteSeen = nv; if (!(heardSay.t === g.note.txt && Date.now() - heardSay.at < 60000)) say(o, g.note.txt); } }
    }
    if (document.activeElement !== gameDom.input) { gameDom.input.value = A.note || ''; gameDom.typing(); }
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
          m ? el('button', { class: 'h-btn', style: 'flex:1 1 0', text: 'Odveta', onclick: function () { var loser = g.winner === 'draw' ? other(g.by) : other(g.winner); need(g.kind).then(function () { A.view = 'lobby'; startGame(mods[g.kind], loser, g.stake); }, function () { toast('Hru se nepodařilo stáhnout. Zkontroluj připojení.'); }); } }) : null,
          el('button', { class: 'h-btn ghost', style: 'flex:1 1 0', text: 'Zpět do her', onclick: closeGame }),
          null
        ])
      ]);
      gameDom.end = card; gameDom.foot.insertBefore(card, gameDom.foot.firstChild);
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
    register: function (m) {
      if (!m || !m.id) return;
      var L = lazy[m.id];
      if (L && !L.solo) { L.loaded = true; mods[m.id] = m; return; }
      if (mods[m.id]) return; mods[m.id] = m; order.push(m.id); if (A.data && A.view === 'lobby') renderLobby();
    },
    registerSolo: function (m) {
      if (!m || !m.id) return;
      var L = lazy[m.id];
      if (L && L.solo) { L.loaded = true; solos[m.id] = m; return; }
      if (solos[m.id]) return; solos[m.id] = m; soloOrder.push(m.id); if (A.data && A.view === 'lobby') renderLobby();
    },
    /* pro testy */
    _debug: function () { return { A: A, mods: mods, solos: solos, lazy: lazy, need: need, B: B, refresh: refresh, openGame: openGame }; }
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
