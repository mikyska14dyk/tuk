/* Pexeso — hra pro TukGames (viz hry/SPEC.md). 15 dvojic, po každém pokusu (dvě karty) se commituje. */
(function () {
  'use strict';
  var N = 15, TOTAL = 30, K = '#2B1E22';

  /* ---------- motivy: 15 SVG ve stejném stylu (plné barvy, tmavý obrys 2.4, kulaté spoje) ---------- */
  var SW = ' stroke="' + K + '" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"';
  function A(x) {
    if (x === 0) return '';
    if (!x) return SW;
    var o = ' stroke-linejoin="round" stroke-linecap="round"';
    if (x.indexOf('stroke=') < 0) o += ' stroke="' + K + '"';
    if (x.indexOf('stroke-width') < 0) o += ' stroke-width="2.4"';
    return o + x;
  }
  function P(d, f, x) { return '<path d="' + d + '" fill="' + f + '"' + A(x) + '/>'; }
  function C(cx, cy, r, f, x) { return '<circle cx="' + cx + '" cy="' + cy + '" r="' + r + '" fill="' + f + '"' + A(x) + '/>'; }
  function E(cx, cy, rx, ry, f, x) { return '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '" fill="' + f + '"' + A(x) + '/>'; }
  function R(x, y, w, h, rx, f) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + rx + '" fill="' + f + '"' + SW + '/>'; }
  function L(d, col, w) { return '<path d="' + d + '" fill="none" stroke="' + K + '" stroke-width="' + (w + 3) + '" stroke-linecap="round" stroke-linejoin="round"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function T(d, w, col) { return '<path d="' + d + '" fill="none" stroke="' + (col || K) + '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round"/>'; }
  function pol(cx, cy, r, deg) { var a = deg * Math.PI / 180; return (Math.round((cx + r * Math.cos(a)) * 10) / 10) + ' ' + (Math.round((cy + r * Math.sin(a)) * 10) / 10); }
  var ROSE = '#BE4668', ROSED = '#8F2F4C', BLUE = '#3F6C8F', GOLD = '#E8B23A', GREEN = '#4E8F6B', PEACH = '#F2A28B', CREAM = '#FBF5F0', ORANGE = '#E7893B', BROWN = '#8A5A44', PINK = '#E58AA3';
  var MOTIFS = [
    { n: 'srdce', s: function () { return P('M32 56 C9 40 5 26 11 17 C17 9 29 11 32 21 C35 11 47 9 53 17 C59 26 55 40 32 56Z', ROSE) + T('M16 22 C17 18 21 17 24 18', 2.6, '#F7C9D4'); } },
    { n: 'Missi', s: function () { return '<path d="M11 36 C7 26 7 14 9 3 C19 6 27 13 30 22Z" fill="#B9774A" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M53 36 C57 26 57 14 55 3 C45 6 37 13 34 22Z" fill="#B9774A" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M12 28 C11 21 11 14 11.6 9 C17 11 22 15 25 21Z" fill="#EBBE92"/><path d="M52 28 C53 21 53 14 52.4 9 C47 11 42 15 39 21Z" fill="#EBBE92"/><path d="M32 13 C46 13 53 23 52 35 C51 47 43 55 32 55 C21 55 13 47 12 35 C11 23 18 13 32 13Z" fill="#B7A094" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M15 25 C15 19 21 16 26 17 C25 23 21 26 15 25Z" fill="#8C5C4B"/><path d="M49 24 C49 18 43 15 38 16 C39 22 43 25 49 24Z" fill="#8C5C4B"/><circle cx="19.5" cy="21" r="1.6" fill="#5E4842"/><circle cx="45" cy="21.5" r="1.4" fill="#5E4842"/><circle cx="14.8" cy="33" r="2.2" fill="#6F5750"/><circle cx="49.4" cy="31" r="2.4" fill="#6F5750"/><circle cx="26" cy="19" r="1.1" fill="#CDBBB0"/><circle cx="39" cy="18.5" r="1.1" fill="#CDBBB0"/><path d="M13 37 C13.5 31 19 31 23.5 35 C25 41 23.5 47 20 50 C16 47 13 43 13 37Z" fill="#D68A4E"/><path d="M51 37 C50.5 31 45 31 40.5 35 C39 41 40.5 47 44 50 C48 47 51 43 51 37Z" fill="#D68A4E"/><ellipse cx="23.5" cy="27.8" rx="3.3" ry="1.9" fill="#D68A4E"/><ellipse cx="40.5" cy="27.8" rx="3.3" ry="1.9" fill="#D68A4E"/><path d="M32 14 C34.5 21 35.5 27 38.6 34 C42.5 40 42 54 32 54 C22 54 21.5 40 25.4 34 C28.5 27 29.5 21 32 14Z" fill="#FFFFFF"/><path d="M32 13 C46 13 53 23 52 35 C51 47 43 55 32 55 C21 55 13 47 12 35 C11 23 18 13 32 13Z" fill="none" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M19 32.6 C20.8 29.4 26.4 29.4 28.2 32.6 C26.4 36 20.8 36 19 32.6Z" fill="#fff" stroke="#2B1E22" stroke-width="1.5" stroke-linejoin="round"/><circle cx="23.6" cy="32.7" r="2.8" fill="#93C8EE"/><circle cx="23.7" cy="32.8" r="1.25" fill="#2B1E22"/><circle cx="22.9" cy="31.9" r=".6" fill="#fff"/><path d="M35.8 32.6 C37.6 29.4 43.2 29.4 45 32.6 C43.2 36 37.6 36 35.8 32.6Z" fill="#fff" stroke="#2B1E22" stroke-width="1.5" stroke-linejoin="round"/><circle cx="40.4" cy="32.7" r="2.8" fill="#A9682A"/><circle cx="40.3" cy="32.8" r="1.25" fill="#2B1E22"/><circle cx="39.6" cy="31.9" r=".6" fill="#fff"/><path d="M28.6 50 C28 57 30 61 32.4 61 C35 61 36.4 57 35.4 50Z" fill="#EE7F96" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><path d="M32.2 52.5 V57" fill="none" stroke="#C4566F" stroke-width="1.3" stroke-linecap="round"/><path d="M32 46 V50 M25.5 49.5 C27.5 52.5 30.5 52.2 32 50 C33.5 52.2 36.5 52.5 38.5 49.5" fill="none" stroke="#2B1E22" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M26.8 42.6 C26.8 40.6 29 39.6 32 39.6 C35 39.6 37.2 40.6 37.2 42.6 C37.2 45.6 34.4 47.6 32 47.6 C29.6 47.6 26.8 45.6 26.8 42.6Z" fill="#8A4F48" stroke="#2B1E22" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/><ellipse cx="29.8" cy="41.2" rx="1.9" ry=".9" fill="#D2A096"/>'; } },
    { n: 'míč', s: function () { return C(32, 32, 24, ORANGE) + T('M32 8 V56 M8 32 H56 M15 15 C25 24 25 40 15 49 M49 15 C39 24 39 40 49 49', 2.4); } },
    { n: 'káva', s: function () {
      return L('M44 28 C55 27 55 43 43 43', BLUE, 4) + P('M12 25 H46 V37 C46 48 39 54 29 54 C19 54 12 48 12 37Z', BLUE) + E(29, 25, 17, 4, BROWN) +
        E(29, 57, 20, 3.6, CREAM) + T('M22 7 C17 12 27 14 22 19 M33 7 C28 12 38 14 33 19', 2.4) + T('M18 33 V40', 2.6, '#9FBBD3'); } },
    { n: 'kytka', s: function () {
      var o = '', k; for (k = 0; k < 5; k++) { var a = -90 + k * 72, x = 32 + 10.5 * Math.cos(a * Math.PI / 180), y = 23 + 10.5 * Math.sin(a * Math.PI / 180); o += C(Math.round(x * 10) / 10, Math.round(y * 10) / 10, 8.2, PINK); }
      return L('M32 33 C32 43 31 50 31 59', GREEN, 3.4) + P('M31 49 C21 50 16 44 15 38 C25 38 31 42 31 49Z', GREEN) + o + C(32, 23, 6.5, GOLD); } },
    { n: 'pizza', s: function () {
      return P('M32 58 L9 17 C22 8 42 8 55 17Z', GOLD) + P('M9 17 C22 8 42 8 55 17 L52 24 C41 16 23 16 12 24Z', '#C98A4A') +
        C(25, 31, 4.6, ROSE) + C(39, 29, 4.6, ROSE) + C(32, 43, 4.6, ROSE) + C(31, 22, 1.4, ROSED, 0); } },
    { n: 'kolo', s: function () {
      return C(15, 43, 11.5, '#fff') + C(49, 43, 11.5, '#fff') + L('M15 43 L28 43 L37 25 L49 43 M28 43 L23 26 M37 25 L43 25', ROSE, 3.4) +
        T('M19 25 H27', 3.8) + C(15, 43, 2.4, K, 0) + C(49, 43, 2.4, K, 0) + C(28, 43, 3, GOLD); } },
    { n: 'slunce', s: function () {
      var o = '', k; for (k = 0; k < 8; k++) { var a = k * 45; o += P('M' + pol(32, 32, 28, a) + ' L' + pol(32, 32, 19, a - 12) + ' L' + pol(32, 32, 19, a + 12) + 'Z', GOLD); }
      return o + C(32, 32, 14, GOLD) + C(27.5, 30, 1.7, K, 0) + C(36.5, 30, 1.7, K, 0) + T('M27 36 C30 39.5 34 39.5 37 36', 2) + C(24.5, 35.5, 2.2, PEACH, 0) + C(39.5, 35.5, 2.2, PEACH, 0); } },
    { n: 'měsíc', s: function () {
      return P('M40 7 C23 9 12 23 14 38 C16 52 29 59 44 56 C52 54 56 50 58 47 C44 50 30 42 30 29 C30 19 35 11 40 7Z', '#B7C7DB') + P('M50 12 L52 17 L57 19 L52 21 L50 26 L48 21 L43 19 L48 17Z', GOLD) + P('M54 36 L55.2 39 L58 40 L55.2 41 L54 44 L52.8 41 L50 40 L52.8 39Z', GOLD, ' stroke-width="1.6"'); } },
    { n: 'kočka', s: function () {
      return P('M13 31 L15 8 L29 21Z', ORANGE) + P('M51 31 L49 8 L35 21Z', ORANGE) + P('M17 24 L18 14 L24 20Z', PEACH, 0) + P('M47 24 L46 14 L40 20Z', PEACH, 0) +
        E(32, 37, 20, 17, ORANGE) + E(24, 33, 3, 3.8, '#CFE3B4') + E(40, 33, 3, 3.8, '#CFE3B4') + E(24, 33, 1, 3, K, 0) + E(40, 33, 1, 3, K, 0) +
        P('M29.5 40 H34.5 L32 43Z', ROSE) + T('M32 43 V45 M27 46 C29 48 31 47 32 45 C33 47 35 48 37 46', 1.9) + T('M10 38 L20 39 M10 45 L20 43 M54 38 L44 39 M54 45 L44 43', 1.7); } },
    { n: 'dort', s: function () {
      return E(32, 55, 25, 4.2, CREAM) + R(11, 33, 42, 21, 4, '#F6E3C5') + P('M11 40 H53', 'none', ' stroke-width="1.8" stroke="#C9803A"') +
        P('M11 36 C11 27 53 27 53 36 C53 40 49 40 49 36 C49 43 43 43 43 36 C43 40 38 40 38 36 C38 44 31 44 31 36 C31 40 26 40 26 36 C26 43 20 43 20 36 C20 40 15 40 15 36 C15 39 11 39 11 36Z', PINK) +
        R(29.5, 14, 5, 13, 1.5, BLUE) + P('M32 5 C36 10 36 13 32 13 C28 13 28 10 32 5Z', GOLD) + C(21, 48, 1.8, ROSE, 0) + C(32, 48, 1.8, GREEN, 0) + C(43, 48, 1.8, BLUE, 0); } },
    { n: 'deštník', s: function () {
      return L('M32 31 V50 C32 57 23 57 23 50', BROWN, 3.2) +
        P('M7 34 C7 17 57 17 57 34 C53 29 48 29 44.5 34 C41 29 36 29 32 34 C28 29 23 29 19.5 34 C16 29 11 29 7 34Z', BLUE) +
        P('M32 20 C27 22 24 28 25 33 M32 20 C37 22 40 28 39 33', 'none', ' stroke-width="1.8"') + P('M32 20 V34', 'none', ' stroke-width="1.8"') + T('M32 14 V19', 2.8); } },
    { n: 'domek', s: function () {
      return R(43, 12, 7, 14, 1, BROWN) + R(13, 29, 38, 27, 2, '#F6E3C5') + P('M7 31 L32 9 L57 31Z', ROSE) + R(27, 40, 11, 16, 2, BROWN) + C(35.5, 49, 1.2, GOLD, 0) +
        R(16.5, 36, 8, 8, 1.5, '#BFD5E6') + R(41.5, 36, 6, 8, 1.5, '#BFD5E6') + C(32, 22, 3.2, CREAM); } },
    { n: 'hvězda', s: function () {
      var pts = [], k; for (k = 0; k < 10; k++) pts.push(pol(32, 34, k % 2 ? 11.5 : 26, -90 + k * 36));
      return P('M' + pts.join(' L') + 'Z', GOLD) + T('M25 28 L29 20', 2.6, '#FBE3A0'); } },
    { n: 'třešně', s: function () {
      return L('M20 40 C22 26 30 16 40 9', GREEN, 2.4) + L('M44 42 C44 29 42 19 40 9', GREEN, 2.4) + P('M40 9 C46 4 54 6 56 12 C50 15 43 13 40 9Z', GREEN) +
        C(20, 47, 10, '#C23A55') + C(44, 49, 10, '#C23A55') + T('M15 44 C15 42 16.5 40.5 18.5 40', 2.2, '#F2B5C0') + T('M39 46 C39 44 40.5 42.5 42.5 42', 2.2, '#F2B5C0'); } }
  ];
  function motifSvg(m) { return '<svg class="pxm pxm-' + m + '" viewBox="0 0 64 64" aria-hidden="true" focusable="false">' + MOTIFS[m].s() + '</svg>'; }

  /* ---------- pomocné ---------- */
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function pairsWord(n) { return n === 1 ? 'pár' : (n >= 2 && n <= 4 ? 'páry' : 'párů'); }
  function fem(r) { return r === 'teri'; }
  function pnum(n) { return n === 1 ? '1 pár' : n + ' ' + pairsWord(n); }

  /* rub karet: drobný kosočtverečný vzor (vlastní kresba) */
  var BACK = 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="12" height="12" viewBox="0 0 12 12"><path d="M0 6L6 0L12 6L6 12Z" fill="none" stroke="#F4C9D3" stroke-opacity=".42" stroke-width="1"/><circle cx="6" cy="6" r="1.15" fill="#F4C9D3" fill-opacity=".55"/></svg>') + '")';
  var CSS = '.px-root{position:absolute;inset:0;overflow:hidden;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent;font-family:Inter,system-ui,sans-serif}' +
    '.px-hd{position:absolute;left:10px;right:10px;top:8px;height:52px;display:flex;gap:8px}' +
    '.px-root.cmp .px-hd{height:44px}.px-root.cmp .px-pile{transform:scale(.82);transform-origin:left center;margin-right:-6px}.px-root.cmp .px-pn.r .px-pile{transform-origin:right center;margin-left:-6px;margin-right:0}.px-root.cmp .px-n{font-size:21px}.px-root.cmp .px-nm{font-size:11.5px}.px-root.cmp .px-cap{height:22px;font-size:12px}' +
    '.px-pn{position:relative;flex:1 1 0;min-width:0;display:flex;align-items:center;gap:8px;padding:3px 9px;border-radius:14px;background:#fff;color:#2B1E22;box-shadow:inset 0 0 0 1px #EFE2DC;box-sizing:border-box}' +
    '.px-pn.on{background:var(--pc);color:#FFF8F4;box-shadow:0 3px 0 var(--pd),0 8px 14px -8px rgba(43,30,34,.6)}.px-pn.r{flex-direction:row-reverse;text-align:right}' +
    '.px-pn.win{box-shadow:0 0 0 2.5px #E0A92E,0 3px 0 2.5px #9C7416}' +
    '.px-pile{position:relative;width:38px;height:42px;flex:none}.px-pc{position:absolute;width:24px;height:32px;border-radius:4px;border:2px solid #FBF1E6;box-sizing:border-box;box-shadow:0 1px 0 #BBA594,0 2px 3px rgba(20,10,14,.35)}' +
    '.px-pe{position:absolute;left:5px;bottom:4px;width:24px;height:32px;border-radius:4px;border:1.5px dashed #C9B4AE;box-sizing:border-box}.px-pn.on .px-pe{border-color:rgba(255,255,255,.55)}' +
    '.px-nm{font-size:12px;font-weight:700;line-height:1.1;color:var(--pc)}.px-pn.on .px-nm{color:#FFF8F4}.px-n{font-family:var(--serif,Fraunces,Georgia,serif);font-size:24px;font-weight:600;line-height:1.05}.px-n small{font-family:Inter,system-ui,sans-serif;font-size:11.5px;font-weight:500;opacity:.85;margin-left:3px}' +
    '.px-cap{position:absolute;left:10px;right:10px;top:62px;height:28px;z-index:3;pointer-events:none;display:flex;align-items:center;justify-content:center;gap:10px;font-size:13px;font-weight:600;color:#6E595F;text-align:center}' +
    '.px-cap span.t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.px-skip{all:unset;box-sizing:border-box;cursor:pointer;pointer-events:auto;position:relative;flex:none;height:44px;margin:-8px 0;padding:0 4px;display:flex;align-items:center}.px-skip i{font-style:normal;font-size:13px;font-weight:600;color:#8F2F4C;background:#F7E4E9;border-radius:999px;padding:6px 14px}' +
    /* stůl: tmavé švestkové sukno s lemem v barvě hráče na tahu */
    '.px-mat{position:absolute;background:#33242A;border-radius:18px;box-shadow:inset 0 1px 0 #56404A,0 4px 0 #20151A,0 12px 20px -12px rgba(43,30,34,.55);pointer-events:none}' +
    '.px-rim{position:absolute;inset:0;border-radius:inherit;box-shadow:inset 0 0 0 3px var(--pc);opacity:0;transition:opacity .25s}.px-rim.on{opacity:1}' +
    '.px-grid{position:absolute;display:grid;touch-action:none}' +
    '.px-slot{position:relative;border-radius:var(--rr,8px);background:#291C22;box-shadow:inset 0 1.5px 0 #1C1217;touch-action:none;cursor:pointer}' +
    '.px-lift{position:absolute;inset:0}.px-sha{position:absolute;inset:3% 2% 0;border-radius:var(--rr,8px);background:#0E070A;opacity:.34;transform:translateY(3px)}' +
    '.px-wrap{position:absolute;inset:0;perspective:var(--pp,500px);-webkit-perspective:var(--pp,500px)}' +
    '.px-card{position:absolute;inset:0;transform-style:preserve-3d;-webkit-transform-style:preserve-3d;transition:transform .29s cubic-bezier(.45,.05,.25,1)}.px-card.up{transform:rotateY(180deg)}' +
    '.px-b,.px-f{position:absolute;inset:0;border-radius:var(--rr,8px);-webkit-backface-visibility:hidden;backface-visibility:hidden;box-sizing:border-box}' +
    '.px-b{transform:translateZ(1.6px);background:#A93A5A ' + BACK + ';background-size:12px 12px;border:var(--bd,2px) solid #FBF1E6;box-shadow:0 2px 0 #B59C8B;overflow:hidden}' +
    '.px-b .fr{position:absolute;inset:8%;border:1px solid rgba(251,241,230,.7);border-radius:calc(var(--rr,8px) * .5)}' +
    '.px-b .mo{position:absolute;left:50%;top:50%;width:var(--mo,30px);height:var(--mo,30px);margin:calc(var(--mo,30px) / -2) 0 0 calc(var(--mo,30px) / -2);border-radius:50%;background:#FBF1E6;color:#8F2F4C;display:flex;align-items:center;justify-content:center;font-family:var(--serif,Fraunces,Georgia,serif);font-weight:600;font-size:var(--mf,20px);line-height:1;box-shadow:0 0 0 2px #8F2F4C,0 0 0 3px rgba(251,241,230,.75)}' +
    '.px-f{transform:rotateY(180deg) translateZ(1.6px);background:#FFFAF4;box-shadow:0 2px 0 #C4AD9B,inset 0 0 0 1px #E9D9CC;display:flex;align-items:center;justify-content:center}' +
    '.px-f svg.pxm{width:84%;height:84%;display:block}' +
    /* hrana karty: dva úzké boky, které jsou vidět při otáčení */
    '.px-ed{position:absolute;top:8%;bottom:8%;width:3.2px;margin-left:-1.6px;background:#E5D3C3;transform:rotateY(90deg);left:0}.px-ed.r{left:100%}' +
    '.px-fchip{position:absolute;left:50%;top:-1px;transform:translate(-50%,-50%);padding:1px 7px;border-radius:999px;color:#fff;font-size:11.5px;font-weight:700;line-height:14px;white-space:nowrap;z-index:3;box-shadow:0 0 0 1.5px #fff}' +
    '.px-root.last .px-b .fr{border:1.5px solid #F2C55C}' +
    '.px-mk{position:absolute;right:5%;bottom:5%;width:var(--mk,16px);height:var(--mk,16px);border-radius:50%;color:#fff;font-size:max(11.5px,calc(var(--mk,16px) * .62));font-weight:700;display:flex;align-items:center;justify-content:center;box-shadow:0 0 0 1.5px #fff}' +
    '.px-ring{position:absolute;inset:0;border-radius:var(--rr,8px);pointer-events:none}.px-ring.fl{box-shadow:inset 0 0 0 3px var(--fc,#BE4668),0 0 0 1.5px #fff;z-index:2}' +
    '@media (prefers-reduced-motion:reduce){.px-card{transition-duration:.01s}.px-rim{transition:none}}';
  function injectCss() {
    if (document.getElementById('px-css')) return;
    var s = document.createElement('style'); s.id = 'px-css'; s.textContent = CSS; document.head.appendChild(s);
  }

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }

  TukGames.register({
    id: 'pexeso', name: 'Pexeso', icon: '🃏',
    blurb: 'Najdi víc dvojic než ten druhý.',
    rules: 'Na tahu otočíš dvě karty. Když tvoří pár, bereš ho a hraješ dál. Když ne, karty se otočí zpět a hraje druhý.\nPamatuj si, co otáčel ten druhý — jeho tah se ti přehraje.\nVyhrává, kdo má nakonec víc párů (je jich 15).',
    create: function () {
      var o = []; for (var i = 0; i < N; i++) { o.push(i); o.push(i); }
      var own = []; for (var k = 0; k < TOTAL; k++) own.push(0);
      return { order: shuffle(o), own: own, sc: { teri: 0, miki: 0 }, tp: 0, k: 0, lg: { w: null, a: [] } };
    },
    mount: function (stage, api, view) {
      injectCss();
      var ui = api.ui, el = ui.el, v = view, me = view.me;
      var destroyed = false, timers = [], token = 0;
      var cards = [], up = {}, hold = {}, flash = {}, painted = false;
      var first = null, pend = false, show = false, att = null, wake = null;
      var mseq = 0, rq = [], playing = false, rtotal = 0, rdone = 0, replayWho = null, qmax = 0, seen = 0, flashWho = null;
      var gid = view.id, flashT = 0;
      var KEY_SEEN = 'tuk:pexeso:seen:' + gid + ':' + me, KEY_F = 'tuk:pexeso:first:' + gid + ':' + me;
      seen = parseInt(lsGet(KEY_SEEN) || '0', 10) || 0; qmax = seen;

      /* ----- DOM ----- */
      var root = el('div', { class: 'px-root' });
      var pn = {}, pile = {}, nmEl = {}, numEl = {};
      function panel(role, right) {
        pile[role] = el('div', { class: 'px-pile' });
        nmEl[role] = el('div', { class: 'px-nm', text: ui.names[role] });
        numEl[role] = el('div', { class: 'px-n' });
        pn[role] = el('div', { class: 'px-pn' + (right ? ' r' : ''), 'data-pn': role, style: '--pc:' + ui.color(role) }, [pile[role], el('div', { style: 'min-width:0' }, [nmEl[role], numEl[role]])]);
        return pn[role];
      }
      var hd = el('div', { class: 'px-hd' }, [panel('teri', false), panel('miki', true)]);
      var capT = el('span', { class: 't', 'data-cap': '' });
      var skipB = el('button', { class: 'px-skip', 'data-skip': '', 'aria-label': 'Přeskočit přehrání', style: 'display:none', onclick: function () { skipReplay(); } }, [el('i', { text: 'Přeskočit' })]);
      var cap = el('div', { class: 'px-cap' }, [capT, skipB]);
      var grid = el('div', { class: 'px-grid' });
      var rim = { teri: el('div', { class: 'px-rim', style: '--pc:#E4587C' }), miki: el('div', { class: 'px-rim', style: '--pc:#6FA6D3' }) };
      var mat = el('div', { class: 'px-mat' }, [rim.teri, rim.miki]);
      root.appendChild(mat); root.appendChild(hd); root.appendChild(cap); root.appendChild(grid); stage.appendChild(root);
      var REDUCED = false; try { REDUCED = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) {}

      for (var i = 0; i < TOTAL; i++) (function (i) {
        var slot = el('div', { class: 'px-slot', 'data-i': i, role: 'button', 'aria-label': 'Karta ' + (i + 1) });
        var lift = el('div', { class: 'px-lift' }), wrap = el('div', { class: 'px-wrap' }), card = el('div', { class: 'px-card' });
        var back = el('div', { class: 'px-b' }, [el('div', { class: 'fr' }), el('div', { class: 'mo', text: 'Ť' })]);
        var sha = el('div', { class: 'px-sha' });
        var face = el('div', { class: 'px-f' });
        card.appendChild(back); card.appendChild(face); card.appendChild(el('div', { class: 'px-ed' })); card.appendChild(el('div', { class: 'px-ed r' })); wrap.appendChild(card); lift.appendChild(sha); lift.appendChild(wrap); slot.appendChild(lift); grid.appendChild(slot);
        slot.addEventListener('pointerdown', function (e) { e.preventDefault(); tap(i); });
        cards.push({ slot: slot, lift: lift, card: card, face: face, sha: sha, mode: 'down', tk: 0, slotW: 0 });
      })(i);

      /* ----- rozložení: 5×6 / 6×5 / 10×3; hlavička nahoře, na široké ploše panely po stranách mřížky ----- */
      var lay = { w: 0, h: 0 };
      function bestGrid(aw, ah, g) {
        var best = null;
        [[5, 6], [6, 5], [10, 3], [3, 10]].forEach(function (cr) {
          var c = cr[0], r = cr[1], cw = (aw - (c - 1) * g) / c, ch = (ah - (r - 1) * g) / r;
          var w = Math.min(cw, ch * 1.25), h = Math.min(ch, cw / 0.72), sc = w * h;
          if (!best || sc > best.sc) best = { c: c, r: r, w: Math.floor(w), h: Math.floor(h), sc: sc };
        });
        return best;
      }
      function layout() {
        var W = stage.clientWidth, H = stage.clientHeight; if (!W || !H) return;
        var cmp = H < 470, g = Math.max(4, Math.min(11, Math.round(Math.min(W, H) * 0.018))), mp = Math.max(5, Math.min(14, Math.round(Math.min(W, H) * 0.022))), padB = 10;
        /* po konci na malém displeji zabírá místo výsledková karta: panely schovej (skóre říká popisek), ať jsou karty čitelné */
        var endC = H < 380 && finalOn();
        var topY = endC ? 34 : (cmp ? 80 : 94), aw = W - 16 - mp * 2, ah;
        if (endC) padB = 2;
        if (cmp) padB = Math.min(padB, 6);
        ah = H - topY - padB - mp * 2; var best = bestGrid(aw, ah, g);
        /* panely se skóre: nejvýš 460 px a vystředěné (na široké ploše se nenatahují přes celou šířku) */
        var hw = Math.min(W - 20, 460); hd.style.left = Math.round((W - hw) / 2) + 'px'; hd.style.width = hw + 'px'; hd.style.right = 'auto';
        hd.style.top = cmp ? '6px' : '8px'; hd.style.display = endC ? 'none' : ''; cap.style.top = endC ? '4px' : (cmp ? '54px' : '62px');
        root.classList.toggle('cmp', cmp);
        var gw = best.c * best.w + (best.c - 1) * g, gh = best.r * best.h + (best.r - 1) * g;
        var gx = Math.round((W - gw) / 2), gy = Math.round(topY + mp + Math.max(0, (ah - gh) / 2));
        mat.style.cssText = 'left:' + (gx - mp) + 'px;top:' + (gy - mp) + 'px;width:' + (gw + mp * 2) + 'px;height:' + (gh + mp * 2) + 'px';
        var m = Math.min(best.w, best.h);
        grid.style.cssText = 'left:' + gx + 'px;top:' + gy + 'px;width:' + gw + 'px;height:' + gh + 'px;grid-template-columns:repeat(' + best.c + ',' + best.w + 'px);grid-template-rows:repeat(' + best.r + ',' + best.h + 'px);gap:' + g + 'px;' +
          '--rr:' + Math.round(m * 0.13) + 'px;--bd:' + Math.max(1.5, Math.min(4, m * 0.035)).toFixed(1) + 'px;--pp:' + Math.round(best.w * 6) + 'px;--mo:' + Math.round(m * 0.42) + 'px;--mf:' + Math.round(m * 0.3) + 'px;--mk:' + Math.max(14, Math.round(m * 0.24)) + 'px';
        lay = { w: W, h: H, end: endC, c: best.c, r: best.r, cw: best.w, ch: best.h, cmp: cmp, gx: gx, gy: gy, gw: gw, gh: gh, top: topY };
      }
      var ro = null;
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { layout(); }); ro.observe(stage); }
      layout();

      /* ----- časování ----- */
      function sleep(ms) { return new Promise(function (ok) { var t = setTimeout(function () { ok(); }, ms); timers.push(t); }); }
      function sleepS(ms) { return new Promise(function (ok) { var t = setTimeout(function () { wake = null; ok(); }, ms); timers.push(t); wake = function () { clearTimeout(t); wake = null; ok(); }; }); }
      function clearTimers() { timers.forEach(clearTimeout); timers = []; wake = null; }

      /* ----- vykreslení karet ----- */
      function cancelAnims(c) { try { c.lift.getAnimations().forEach(function (a) { a.cancel(); }); } catch (e) {} }
      function ensureFace(c, i, fin) {
        var okr = c.face.querySelector('.px-ring.ok'); if (okr) okr.remove();
        var m = v.state.order[i];
        if (!c.face.firstChild || c.face.getAttribute('data-m') === null) { c.face.innerHTML = motifSvg(m); c.face.setAttribute('data-m', '1'); }
        var mk = c.face.querySelector('.px-mk'), ring = c.face.querySelector('.px-ring:not(.fl):not(.ok)');
        if (fin) {
          var o = v.state.own[i], col = o === 't' ? ui.color('teri') : ui.color('miki');
          if (!ring) { ring = el('div', { class: 'px-ring' }); c.face.appendChild(ring); }
          ring.style.boxShadow = 'inset 0 0 0 3px ' + col;
          if (!mk) { mk = el('div', { class: 'px-mk' }); c.face.appendChild(mk); }
          mk.style.background = col; mk.textContent = o === 't' ? 'T' : 'M';
        } else { if (mk) mk.remove(); if (ring) ring.remove(); }
        c.slot.setAttribute('aria-label', 'Karta ' + (i + 1) + ': ' + MOTIFS[m].n);
      }
      function applyMode(i, mode, instant, delay) {
        var c = cards[i]; if (c.mode === mode) { return; }
        var prev = c.mode; c.mode = mode; c.tk++; var tk = c.tk;
        if (mode === 'fin' || mode === 'taken' || prev === 'taken') cancelAnims(c);
        if (instant) c.card.style.transition = 'none';
        if (delay) c.card.style.transitionDelay = delay + 'ms';
        if (mode === 'taken') {
          cancelAnims(c); c.lift.style.visibility = 'hidden'; c.card.classList.remove('up'); c.face.textContent = ''; c.face.removeAttribute('data-m');
          c.slot.style.cursor = 'default'; c.slot.setAttribute('aria-label', 'Prázdné místo ' + (i + 1));
        } else {
          if (prev === 'taken') { cancelAnims(c); }
          c.lift.style.visibility = 'visible';
          if (mode === 'up' || mode === 'fin') {
            ensureFace(c, i, mode === 'fin');
            if (!instant) void c.card.offsetWidth;
            c.card.classList.add('up');
            c.slot.style.cursor = mode === 'fin' ? 'default' : 'pointer';
          } else {
            c.card.classList.remove('up'); c.slot.style.cursor = 'pointer'; c.slot.setAttribute('aria-label', 'Karta ' + (i + 1));
            setTimeout(function () { if (c.tk === tk && c.mode === 'down') { c.face.textContent = ''; c.face.removeAttribute('data-m'); } }, 360);
          }
        }
        if (instant) { void c.card.offsetWidth; c.card.style.transition = ''; }
        if (delay) setTimeout(function () { if (c.tk === tk) c.card.style.transitionDelay = ''; }, delay + 400);
        if (!instant && !REDUCED && ((prev === 'down' && mode === 'up') || (prev === 'up' && mode === 'down'))) {
          var hi = mode === 'up' ? 1.12 : 1.06;      /* karta se nadzvedne, stín pod ní zůstane na stole */
          try {
            c.lift.animate([{ transform: 'scale(1)' }, { transform: 'scale(' + hi + ')', offset: 0.5 }, { transform: 'scale(1)' }], { duration: 290, delay: delay || 0, easing: 'ease-in-out' });
            c.sha.animate([{ transform: 'translateY(3px) scale(1)', opacity: .34 }, { transform: 'translateY(11px) scale(.9)', opacity: .5, offset: 0.5 }, { transform: 'translateY(3px) scale(1)', opacity: .34 }], { duration: 290, delay: delay || 0, easing: 'ease-in-out' });
          } catch (e) {}
        }
      }
      function holdCount() { return Object.keys(hold).length; }
      function counts() {
        var c = { teri: 0, miki: 0 }; v.state.own.forEach(function (o, i) { if (o && !hold[i]) c[o === 't' ? 'teri' : 'miki'] += 0.5; }); return c;
      }
      var shownCnt = { teri: -1, miki: -1 }, lastAct = null;
      function drawPile(role, n) {
        var p = pile[role]; p.textContent = '';
        if (!n) { p.appendChild(el('div', { class: 'px-pe' })); return; }
        var layers = Math.min(n, 5), col = ui.color(role);
        for (var k = 0; k < layers; k++) p.appendChild(el('div', { class: 'px-pc', style: 'left:' + (4 + k * 1.1) + 'px;bottom:' + (3 + k * 1.9) + 'px;background:' + col + ' ' + BACK + ';background-size:7px 7px;transform:rotate(' + (k === layers - 1 ? -6 : (k % 2 ? 4 : -3)) + 'deg)' }));
      }
      function drawHeader() {
        var c = counts();
        ['teri', 'miki'].forEach(function (r) {
          if (shownCnt[r] !== c[r]) {
            var grew = shownCnt[r] >= 0 && c[r] > shownCnt[r];
            drawPile(r, c[r]); numEl[r].innerHTML = ''; numEl[r].appendChild(document.createTextNode(String(c[r]))); numEl[r].appendChild(el('small', { text: pairsWord(c[r]) }));
            if (grew) { try { pile[r].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.22)', offset: 0.4 }, { transform: 'scale(1)' }], { duration: 340, easing: 'ease-out' }); } catch (e) {} }
            shownCnt[r] = c[r];
          }
        });
        var act = v.done ? null : (playing || rq.length ? replayWho : v.turn);
        ['teri', 'miki'].forEach(function (r) {
          var on = act === r, won = v.done && !playing && !rq.length && v.winner === r;
          pn[r].style.setProperty('--pc', ui.color(r)); pn[r].style.setProperty('--pd', r === 'teri' ? '#8F2F4C' : '#2B4C68');
          pn[r].className = 'px-pn' + (r === 'miki' ? ' r' : '') + (on || won ? ' on' : '') + (won ? ' win' : '');
          rim[r].className = 'px-rim' + (on || won ? ' on' : '');
        });
        /* zřetelné předání tahu: panel nového hráče povyskočí */
        if (act && lastAct && act !== lastAct && !REDUCED) { try { pn[act].animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-3px) scale(1.07)', offset: 0.4 }, { transform: 'translateY(0) scale(1)' }], { duration: 420, easing: 'ease-out' }); } catch (e) {} }
        if (act) lastAct = act;
      }
      function finalOn() { return v.done && !holdCount() && !playing && !rq.length && !show && !pend; }
      function leftPairs() { var n = 0; for (var i = 0; i < TOTAL; i++) if (!v.state.own[i] || hold[i]) n++; return n / 2; }
      var lastOn = false;
      function paint() {
        var s = v.state, fin = finalOn();
        if (lay.h && lay.end !== (lay.h < 380 && fin)) layout();
        var cc = lay.c || 5;
        for (var i = 0; i < TOTAL; i++) {
          var mode;
          if (fin) mode = 'fin';
          else if (s.own[i] && !hold[i]) mode = 'taken';
          else mode = (up[i] || flash[i]) ? 'up' : 'down';
          var wave = 0;
          if (fin && painted && cards[i].mode !== 'fin') {
            wave = ((i / cc | 0) + (i % cc)) * 42;
            if (cards[i].mode === 'taken') try { cards[i].lift.animate([{ opacity: 0, transform: 'scale(.82)' }, { opacity: 1, transform: 'scale(1)' }], { duration: 240, delay: wave, easing: 'ease-out', fill: 'backwards' }); } catch (e) {}
          }
          applyMode(i, mode, !painted, wave);
        }
        var lp = leftPairs(), last = !v.done && lp > 0 && lp <= 3;
        if (last !== lastOn) {
          lastOn = last; root.classList.toggle('last', last);
        }
        for (var q = 0; q < TOTAL; q++) decorFlash(q);
        painted = true; drawHeader(); setCap();
      }
      function decorFlash(i) {
        var c = cards[i], on = !!flash[i] && c.mode === 'up', ring = c.face.querySelector('.px-ring.fl'), chip = c.face.querySelector('.px-fchip');
        if (on) {
          var col = ui.color(flashWho || v.other);
          if (!ring) { ring = el('div', { class: 'px-ring fl' }); c.face.appendChild(ring); }
          ring.style.setProperty('--fc', col);
          if (!chip) { chip = el('div', { class: 'px-fchip' }); c.face.appendChild(chip); }
          chip.style.background = col; chip.textContent = ui.names[flashWho || v.other];
        } else { if (ring) ring.remove(); if (chip) chip.remove(); }
      }

      /* ----- titulek pod hlavičkou ----- */
      function setCap() {
        var o = v.other, txt, showSkip = false, names = ui.names, lp = leftPairs(), left = lp === 1 ? 'Poslední pár!' : 'Zbývají ' + pnum(lp);
        if (holdCount() && (playing || rq.length) || playing || rq.length) { txt = names[replayWho || o] + ' otáčí karty · ' + Math.min(rdone + 1, rtotal) + '/' + rtotal; showSkip = true; }
        else if (Object.keys(flash).length) { txt = 'Tohle ' + names[flashWho || o] + ' otočil' + (fem(flashWho || o) ? 'a' : '') + ' · ťukni a hraj'; }
        else if (v.done) { var sc = v.state.sc; txt = 'Konec · ' + names.teri + ' ' + sc.teri + ' : ' + sc.miki + ' ' + names.miki; }
        else if (att) { txt = att.m ? 'Pár! Hraješ dál' : 'Nic. Zapamatuj si je'; }
        else if (!v.myTurn) { txt = 'Hraje ' + names[o] + ' · ' + (lp <= 3 ? left : 'sleduj, co otáčí'); }
        else if (first !== null) { txt = 'Teď druhou kartu'; }
        else { txt = (lp <= 3 ? left : 'Jsi na tahu') + ' · otoč dvě karty'; }
        if (capT.textContent !== txt) capT.textContent = txt;
        skipB.style.display = showSkip ? 'flex' : 'none';
      }

      /* ----- animace přesunu do hromádky a pulz ----- */
      function pulse(idx) {
        /* pár: obě karty vyskočí a zůstanou nadzvednuté v rámečku */
        idx.forEach(function (i) {
          var c = cards[i];
          if (!c.face.querySelector('.px-ring.ok')) c.face.appendChild(el('div', { class: 'px-ring ok', style: 'box-shadow:inset 0 0 0 3px #E0A92E' }));
          if (REDUCED) return;
          try { c.lift.animate([{ transform: 'translateY(0) scale(1)' }, { transform: 'translateY(-9%) scale(1.14)', offset: 0.4 }, { transform: 'translateY(0) scale(1.03)', offset: 0.7 }, { transform: 'translateY(-4%) scale(1.07)' }], { duration: 420, easing: 'ease-out', fill: 'forwards' }); } catch (e) {}
        });
      }
      function fly(idx, who, f) {
        var dur = Math.round(460 * Math.max(0.55, f || 1));
        var pr = pile[who].getBoundingClientRect(), px = pr.left + pr.width / 2, py = pr.top + pr.height / 2;
        idx.forEach(function (i, n) {
          var c = cards[i], r = c.slot.getBoundingClientRect(), dx = px - (r.left + r.width / 2), dy = py - (r.top + r.height / 2);
          var end = Math.min(1, 26 / (r.width || 60));
          c.slot.style.zIndex = '5';
          if (!REDUCED) try { c.lift.animate([{ transform: 'translate(0,0) scale(1.07) rotate(0deg)', opacity: 1 }, { transform: 'translate(' + (dx * 0.4) + 'px,' + (dy * 0.45 - 16) + 'px) scale(' + (1 + end) / 1.7 + ') rotate(' + (n ? 11 : -9) + 'deg)', opacity: 1, offset: 0.45 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + end + ') rotate(' + (n ? 4 : -5) + 'deg)', opacity: 1, offset: 0.93 }, { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(' + end + ')', opacity: 0 }], { duration: dur, delay: n * 60, easing: 'cubic-bezier(.45,.05,.55,.95)', fill: 'forwards' }); } catch (e) {}
          setTimeout(function () { c.slot.style.zIndex = ''; }, 700);
        });
        return dur + 60;
      }
      /* nepovedený pokus: klidné zavrtění, žádné poplašné třesení */
      function shake(idx) {
        if (REDUCED) return;
        idx.forEach(function (i) { try { cards[i].lift.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(-3deg)' }, { transform: 'rotate(2.500deg)' }, { transform: 'rotate(0deg)' }], { duration: 420, easing: 'ease-in-out' }); } catch (e) {} });
      }

      /* ----- přehrání soupeřových pokusů ----- */
      function enqueue() {
        var s = v.state, lg = s.lg; if (!lg || !lg.w || lg.w === me) return;
                lg.a.forEach(function (e) {
          if (e.k > qmax) {
            var m = s.order[e.i] === s.order[e.j];
            rq.push({ k: e.k, i: e.i, j: e.j, w: lg.w, m: m, n: m ? mseq++ : 0 }); qmax = e.k; rtotal++; replayWho = lg.w;
            if (m) { hold[e.i] = 1; hold[e.j] = 1; }
          }
        });
        if (rq.length && !playing) pump();
      }
      async function pump() {
        playing = true; var tk = token;
        while (rq.length) {
          var e = rq[0];
          await playAttempt(e, tk); if (tk !== token || destroyed) return;
          rq.shift(); rdone++; seen = Math.max(seen, e.k); lsSet(KEY_SEEN, String(seen));
        }
        playing = false; rtotal = 0; rdone = 0; mseq = 0; paint();
      }
      /* tempo přehrání: shody (zbytečné si pamatovat) se při dlouhé sérii zrychlují, nepovedený pokus je vždy v plné délce */
      function paceFor(e) {
        if (!e.m) return 1;
        var n = e.n || 0;
        return n === 0 ? 1 : n === 1 ? 0.6 : n === 2 ? 0.42 : 0.3;
      }
      async function playAttempt(e, tk) {
        var f = paceFor(e);
        up[e.i] = 1; paint(); api.haptic(5); await sleep(Math.max(140, 420 * f));
        up[e.j] = 1; paint(); api.haptic(5); await sleep(e.m ? Math.max(260, 1000 * f) : 1150);
        if (e.m) {
          pulse([e.i, e.j]); api.haptic(14); await sleep(Math.max(150, 440 * f));
          var d = fly([e.i, e.j], e.w, f); await sleep(d - 40);
          delete hold[e.i]; delete hold[e.j]; delete up[e.i]; delete up[e.j]; paint(); await sleep(f < 1 ? 60 : 140);
        } else {
          delete up[e.i]; delete up[e.j]; paint(); await sleep(520);
        }
      }
      function skipReplay() {
        if (!playing && !rq.length) return;
        token++; clearTimers();
        var w = replayWho, any = false;
        rq.forEach(function (e) { seen = Math.max(seen, e.k); if (!e.m) { flash[e.i] = 1; flash[e.j] = 1; any = true; } });
        lsSet(KEY_SEEN, String(seen));
        rq = []; playing = false; rtotal = 0; rdone = 0; mseq = 0; hold = {}; Object.keys(up).forEach(function (k) { if (parseInt(k, 10) !== first) delete up[k]; });
        /* karty, které hned po přeskočení patří do hromádky, nesmí blikat */
        Object.keys(flash).forEach(function (k) { if (v.state.own[k]) delete flash[k]; });
        flashWho = w; flashT = Date.now(); paint();
        if (any && Object.keys(flash).length) { var t = setTimeout(clearFlash, 4200); timers.push(t); }
        else { flash = {}; paint(); }
      }
      function clearFlash() { if (!Object.keys(flash).length) return; flash = {}; paint(); }
      var MINV = 900, HOLD = 1300;   /* můj nepovedený tah: nejméně 0.9 s od otočení druhé karty, běžně 1.3 s */

      /* ----- vlastní tah ----- */
      function store(obj) { lsSet(KEY_F, JSON.stringify(obj)); }
      function restore() {
        if (first !== null || att || pend || show || !v.myTurn || v.done) return;
        var raw = lsGet(KEY_F); if (!raw) return; var o; try { o = JSON.parse(raw); } catch (e) { return; }
        if (!o || o.rev !== v.rev || v.state.own[o.i] || (o.j !== null && v.state.own[o.j])) { lsDel(KEY_F); return; }
        if (o.j === null || o.j === undefined) { first = o.i; up[o.i] = 1; }
        else { up[o.i] = 1; up[o.j] = 1; startAttempt(o.i, o.j, true); }
      }
      function tap(i) {
        if (destroyed) return;
        if (Object.keys(flash).length) { if (Date.now() - flashT < 600) return; clearFlash(); if (cards[i].mode !== 'down') return; }
        if (att && !att.m && show) { att.skip = true; if (wake && Date.now() - att.t0 >= MINV) wake(); return; }
        var c = cards[i];
        if (v.done) return;
        if (!v.myTurn) { if (!playing && !rq.length && !att) api.toast('Teď hraje ' + ui.names[v.other] + '.'); return; }
        if (playing || rq.length || pend || show || att) return;
        if (c.mode !== 'down' || v.state.own[i] || i === first) return;
        if (first === null) {
          first = i; up[i] = 1; store({ rev: v.rev, i: i, j: null }); api.haptic(8); paint();
        } else {
          var a = first; first = null; up[i] = 1; api.haptic(8); startAttempt(a, i, false);
        }
      }
      function startAttempt(a, b, restored) {
        var s = v.state, m = s.order[a] === s.order[b];
        att = { i: a, j: b, m: m, skip: false, k0: s.k, tries: 0, t0: Date.now() };
        show = true; pend = true;
        store({ rev: v.rev, i: a, j: b });
        if (m) { hold[a] = 1; hold[b] = 1; }
        paint();
        send(att);
        runMine(att, restored);
      }
      function send(a) {
        var i = a.i, j = a.j; a.tries++;
        var p = api.commit(function (s, vw) {
          if (!vw.myTurn || vw.done) return null;
          if (i === j || s.own[i] || s.own[j]) return null;
          var m = s.order[i] === s.order[j], me2 = vw.me, who = me2 === 'teri' ? 't' : 'm';
          if (s.lg.w !== me2) { s.lg = { w: me2, a: [] }; s.tp = 0; }
          s.k++; s.lg.a.push({ k: s.k, i: i, j: j });
          if (m) {
            s.own[i] = who; s.own[j] = who; s.sc[me2]++; s.tp++;
            if (s.sc.teri + s.sc.miki >= N) {
              var win = s.sc.teri > s.sc.miki ? 'teri' : 'miki';
              return { turn: vw.other, winner: win, push: 'Konec! ' + vw.names[win] + ' vyhrál' + (win === 'teri' ? 'a' : '') + ' ' + Math.max(s.sc.teri, s.sc.miki) + ':' + Math.min(s.sc.teri, s.sc.miki) };
            }
            return { turn: me2, push: '-' };
          }
          var n = s.tp; s.tp = 0;
          return { turn: vw.other, push: n > 0 ? vw.names[me2] + ' našl' + (me2 === 'teri' ? 'a' : '') + ' ' + pnum(n) + ', teď ty' : vw.names[me2] + ' nenašl' + (me2 === 'teri' ? 'a' : '') + ' žádný pár, teď ty' };
        });
        function failed() {
          if (destroyed) return;
          var lg = v.state.lg, got = lg && lg.w === me && lg.a.some(function (e) { return e.i === i && e.j === j && e.k > a.k0; });
          if (got) { ok(); return; }
          if (a.tries < 8) { var t = setTimeout(function () { if (!destroyed) send(a); }, 1800); timers.push(t); }
          else { api.toast('Tah se neodeslal. Zavři a znovu otevři hru.'); }
        }
        function ok() { pend = false; lsDel(KEY_F); seen = Math.max(seen, v.state.k); lsSet(KEY_SEEN, String(seen)); setCap(); }
        p.then(function (res) { if (destroyed) return; if (res) ok(); else failed(); }, failed);
      }
      async function runMine(a, restored) {
        var tk = token;
        if (a.m) {
          await sleep(restored ? 300 : 520); if (destroyed) return;
          pulse([a.i, a.j]); api.haptic(25); await sleep(430);
          show = false; var d = fly([a.i, a.j], me); setCap(); await sleep(d - 40); if (destroyed) return;
          delete hold[a.i]; delete hold[a.j]; delete up[a.i]; delete up[a.j]; att = null; paint();
        } else {
          await sleep(300); if (destroyed) return;
          shake([a.i, a.j]); api.haptic(12);
          var el1 = Date.now() - a.t0; if (el1 < MINV) await sleep(MINV - el1);   /* spravedlivý pohled: nejde přeskočit dřív */
          if (destroyed) return;
          if (!a.skip) { var el2 = Date.now() - a.t0; if (el2 < HOLD) await sleepS(HOLD - el2); }
          if (destroyed) return;
          delete up[a.i]; delete up[a.j]; paint(); await sleep(300); if (destroyed) return;
          show = false; att = null; paint();
        }
      }

      /* ----- aktualizace z hry ----- */
      function sync() {
        if (!v.myTurn && first !== null && !att) { delete up[first]; first = null; }
        enqueue(); restore(); paint();
      }
      sync();
      if (/[?&]dev(=|&|$)/.test(location.search)) window.__pexesoTest = { again: function () { sync(); }, modes: function () { return cards.map(function (c) { return c.mode; }); }, flags: function () { return { first: first, pend: pend, show: show, att: !!att, playing: playing, rq: rq.length, seen: seen }; }, layout: function () { return lay; } };
      return {
        update: function (nv) { v = nv; sync(); },
        destroy: function () { destroyed = true; token++; clearTimers(); if (ro) ro.disconnect(); try { delete window.__pexesoTest; } catch (e) {} }
      };
    }
  });
})();
