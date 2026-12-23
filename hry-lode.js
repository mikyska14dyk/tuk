/* Lodě — Battleship pro TukGames (viz hry/SPEC.md)
   state = { phase:'rozm'|'boj', first:'teri'|'miki', ready:{teri,miki}, ships:{teri:null|[ship],miki:null|[ship]},
             shots:[{w,x,y,r,l?}] }       ship = {x,y,l,h}  (h=1 vodorovně), r: 0 voda, 1 zásah, 2 zásah+potopena (l = délka) */
(function () {
  var N = 10, FLEET = [5, 4, 3, 3, 2], TOTAL = 17, LET = 'ABCDEFGHIJ';
  /* ---------- kresby (vlastní SVG, pohled shora) ----------
     Loď se kreslí naležato (příď vpravo), 100 jednotek = 1 políčko; svislá je tatáž kresba otočená o 90°.
     Barvy jdou z CSS proměnných (--h trup, --d paluba, --s nástavby, --k tmavé detaily, --e hrana),
     takže vrak a „sem nejde" jsou jen jiná paleta. */
  function P(c, d, extra) { return '<path class="' + c + '" d="' + d + '"' + (extra || '') + '/>'; }
  function R(c, x, y, w, h, r) { return '<rect class="' + c + '" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + (r || 0) + '"/>'; }
  function O(c, x, y, rx, ry) { return '<ellipse class="' + c + '" cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + (ry || rx) + '"/>'; }
  /* dělová věž: hlavně míří ve směru d (1 = k přídi, -1 = k zádi) */
  function turret(x, r, d, twin) {
    var len = r * 2.1, bx = d > 0 ? x + r * .5 : x - r * .5 - len, g = '';
    if (twin) g += R('sk', bx, 50 - r * .55, len, 6, 2) + R('sk', bx, 50 + r * .55 - 6, len, 6, 2);
    else g += R('sk', bx, 46.5, len, 7, 2);
    return g + P('ss se', 'M' + (x - r) + ' ' + (50 - r * .6) + 'L' + (x - r * .5) + ' ' + (50 - r) + 'H' + (x + r * .5) + 'L' + (x + r) + ' ' + (50 - r * .6) + 'V' + (50 + r * .6) + 'L' + (x + r * .5) + ' ' + (50 + r) + 'H' + (x - r * .5) + 'L' + (x - r) + ' ' + (50 + r * .6) + 'Z');
  }
  var SHIPS = [
    /* 0: letadlová loď (5) */
    { l: 5,
      hull: 'M7 24L20 15H150L168 11H318L334 15H442L494 38V62L442 85H352L338 90H262L248 85H20L7 76Z',
      top: P('sd', 'M16 27L25 22H438L482 42V58L438 78H25L16 73Z') +
        P('sk', 'M34 66L292 24L298 31L40 73Z', ' opacity=".55"') +
        [52, 100, 148, 196, 244, 292, 340, 388].map(function (x) { return R('ss', x, 48, 26, 5); }).join('') +
        P('ss se', 'M262 63H336L346 70V88H270L262 80Z') + R('sk', 286, 69, 30, 12, 3) + O('ss', 328, 76, 6) +
        P('sk', 'M438 40L462 50L438 60L443 50Z') + P('sk', 'M398 24L420 32L398 40L402 32Z') + R('sk', 458, 49, 20, 3) },
    /* 1: bitevní loď (4) */
    { l: 4,
      hull: 'M6 30Q10 19 28 18L238 13Q332 17 397 50Q332 83 238 87L28 82Q10 81 6 70Z',
      top: P('sd', 'M16 33Q20 27 32 26L238 22Q316 26 374 50Q316 74 238 78L32 74Q20 73 16 67Z') +
        turret(70, 21, -1, true) + turret(306, 19, 1, true) + turret(262, 21, 1, true) +
        P('ss se', 'M128 34H206L228 50L206 66H128L116 50Z') + R('sd se', 168, 38, 36, 24, 5) + R('sk', 186, 24, 7, 52, 2) +
        O('sk', 140, 50, 13, 10) + O('sh', 140, 50, 6, 4) },
    /* 2: křižník (3) */
    { l: 3,
      hull: 'M6 33L22 24L172 20Q246 26 297 50Q246 74 172 80L22 76L6 67Z',
      top: P('sd', 'M16 37L27 31L172 28Q232 33 274 50Q232 67 172 72L27 69L16 63Z') +
        turret(52, 16, -1, false) + turret(218, 17, 1, true) +
        P('ss se', 'M146 35H176L188 50L176 65H146Z') + R('sk', 156, 27, 6, 46, 2) +
        R('ss se', 88, 37, 24, 26, 12) + R('sk', 93, 43, 14, 14, 7) + R('ss se', 118, 37, 22, 26, 11) + R('sk', 122, 43, 14, 14, 7) },
    /* 3: ponorka (3) */
    { l: 3,
      hull: 'M7 50Q30 34 82 31H214Q282 32 295 50Q282 68 214 69H82Q30 66 7 50Z',
      under: P('sk se', 'M22 47L30 24H47L54 40Z') + P('sk se', 'M22 53L30 76H47L54 60Z') + P('sk se', 'M206 34L216 20H230L234 33Z') + P('sk se', 'M206 66L216 80H230L234 67Z'),
      top: P('sd', 'M48 50Q70 41 100 40H216Q264 42 276 50Q264 58 216 60H100Q70 59 48 50Z') +
        R('sk', 58, 48.5, 204, 3) + R('ss se', 138, 35, 62, 30, 15) + R('sh', 150, 41, 30, 18, 9) + O('sk', 186, 50, 6) + O('ss', 166, 50, 4) +
        O('sk', 100, 50, 6) + O('sk', 244, 50, 6) },
    /* 4: torpédoborec (2) */
    { l: 2,
      hull: 'M6 31L18 27L112 24Q164 30 196 50Q164 70 112 76L18 73L6 69Z',
      top: P('sd', 'M15 36L24 34L112 32Q150 37 174 50Q150 63 112 68L24 66L15 64Z') +
        R('sk', 24, 38, 34, 6, 3) + R('sk', 24, 47, 34, 6, 3) + R('sk', 24, 56, 34, 6, 3) +
        R('ss se', 66, 39, 22, 22, 11) + R('sk', 71, 44, 12, 12, 6) +
        P('ss se', 'M96 34H118L128 50L118 66H96Z') + R('sk', 104, 28, 5, 44, 2) +
        turret(146, 12, 1, false) }
  ];
  function typeOf(ships, i) {
    var l = ships[i].l; if (l === 5) return 0; if (l === 4) return 1; if (l === 2) return 4;
    for (var k = 0; k < i; k++) if (ships[k].l === 3) return 3;
    return 2;
  }
  var TYPES = [0, 1, 2, 3, 4];
  function shipSVG(t, h) {
    var d = SHIPS[t], W = d.l * 100;
    var g = '<path class="sw" d="' + d.hull + '" transform="translate(' + (h ? '6 9' : '9 -6') + ')"/>' + (d.under || '') + P('sh se', d.hull) + d.top +
      '<rect class="so" x="' + (t === 3 ? 66 : t === 0 ? 27 : 17) + '" y="' + (t === 3 ? 42 : 38) + '" width="9" height="' + (t === 3 ? 16 : 24) + '" rx="2"/>' +
      '';
    return '<svg class="lo-sv" viewBox="0 0 ' + (h ? W + ' 100' : '100 ' + W) + '" preserveAspectRatio="none" aria-hidden="true">' +
      (h ? g : '<g transform="translate(100 0) rotate(90)">' + g + '</g>') + '</svg>';
  }
  /* vrak: trup rozlomený ve dví (dvě poloviny téže kresby) a pod ním olejová skvrna */
  function wreckHTML(t, h) {
    var l = SHIPS[t].l, at = [46, 55, 52, 45, 54][t], gap = 22 / l, svgS = shipSVG(t, h);
    function poly(pts) { return 'polygon(' + pts.map(function (q) { var a = q[0] + '%', b = q[1] + '%'; return h ? a + ' ' + b : (100 - q[1]) + '% ' + a; }).join(',') + ')'; }
    var A = poly([[-8, -40], [at + 1, -40], [at - 4, 28], [at + 2, 47], [at - 3, 70], [at, 140], [-8, 140]]);
    var B = poly([[108, -40], [at + gap + 3, -40], [at + gap - 2, 30], [at + gap + 4, 52], [at + gap - 1, 73], [at + gap + 2, 140], [108, 140]]);
    function half(clip, origin, rot) {
      return '<div class="lo-half" style="-webkit-clip-path:' + clip + ';clip-path:' + clip + ';transform-origin:' + (h ? origin + '% 50%' : '50% ' + origin + '%') + ';transform:rotate(' + rot + 'deg)">' + svgS + '</div>';
    }
    return '<div class="lo-wk wr"><i class="lo-oil' + (h ? '' : ' v') + '"></i>' + half(A, 22, l > 3 ? -2.6 : -5) + half(B, 78, l > 3 ? 3.2 : 6) + '</div>';
  }
  /* potápějící se loď nakrájená od zádi k přídi: díly mizí pod hladinou jeden po druhém */
  var SLICES = 5;
  function sinkHTML(t, h) {
    var one = shipSVG(t, h) + '<div class="lo-shade">' + dropSVG(t, h) + '</div>', out = '';
    for (var i = 0; i < SLICES; i++) {
      var a = i === 0 ? -30 : i * 100 / SLICES, b = i === SLICES - 1 ? -30 : 100 - (i + 1) * 100 / SLICES;
      var c = h ? 'inset(-30% ' + b + '% -30% ' + a + '%)' : 'inset(' + a + '% -30% ' + b + '% -30%)';
      out += '<div class="lo-slice" style="-webkit-clip-path:' + c + ';clip-path:' + c + '">' + one + '</div>';
    }
    return '<div class="lo-go">' + out + '</div>';
  }
  function miniSVG(t) {
    var d = SHIPS[t];
    return '<svg viewBox="0 8 ' + d.l * 100 + ' 84" preserveAspectRatio="none" aria-hidden="true">' + (d.under || '') + P('sh', d.hull) + d.top + '</svg>';
  }
  function svg(body, cls) { return '<svg class="' + (cls || '') + '" viewBox="0 0 100 100" width="100%" height="100%" aria-hidden="true">' + body + '</svg>'; }
  /* nepravidelný oblý tvar (pokaždé stejný pro stejné semínko) */
  function blob(seed, n, r, jit, cx, cy) {
    var pts = [], i, d = '';
    for (i = 0; i < n; i++) {
      var w = Math.sin(seed * 91.7 + i * 47.3) * 43758.5; w -= Math.floor(w);
      var a = i / n * Math.PI * 2 + seed, q = r * (1 - jit + w * jit * 2);
      pts.push([(cx || 50) + Math.cos(a) * q, (cy || 50) + Math.sin(a) * q]);
    }
    function mid(a, b) { return ((a[0] + b[0]) / 2).toFixed(1) + ' ' + ((a[1] + b[1]) / 2).toFixed(1); }
    d = 'M' + mid(pts[n - 1], pts[0]);
    for (i = 0; i < n; i++) d += 'Q' + pts[i][0].toFixed(1) + ' ' + pts[i][1].toFixed(1) + ' ' + mid(pts[i], pts[(i + 1) % n]);
    return d + 'Z';
  }
  /* obrázek do pozadí: prohlížeč ho rozkreslí jednou a pak jen posouvá a zvětšuje */
  function img(body) { return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none">' + body + '</svg>') + '")'; }
  /* lalok s měkkým okrajem: stops = [[poloha, barva, krytí], …] */
  function soft(d, stops, cx, cy) {
    return '<radialGradient id="g" cx="' + (cx || .5) + '" cy="' + (cy || .5) + '" r=".52">' + stops.map(function (q) { return '<stop offset="' + q[0] + '" stop-color="' + q[1] + '" stop-opacity="' + q[2] + '"/>'; }).join('') + '</radialGradient><path d="' + d + '" fill="url(#g)"/>';
  }
  function plume(seed) {
    var d = 'M38 96C40 80 ' + (37 + seed * 3) + ' 66 43 52C' + (40 + seed * 2) + ' 40 47 34 46 22C48 16 47 9 ' + (49 + seed * 2) + ' 3C53 10 52 18 56 25C54 36 61 42 56 53C' + (63 - seed * 3) + ' 68 59 80 63 96Z';
    return '<linearGradient id="g" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".5" stop-color="#E4F3FC" stop-opacity=".95"/><stop offset="1" stop-color="#BFE0F4" stop-opacity=".2"/></linearGradient><path d="' + d + '" fill="url(#g)"/>' +
      '<circle cx="' + (38 + seed * 5) + '" cy="30" r="2.6" fill="#EAF7FF"/><circle cx="' + (63 - seed * 4) + '" cy="44" r="2" fill="#EAF7FF"/><circle cx="' + (44 + seed * 6) + '" cy="9" r="1.7" fill="#EAF7FF"/>';
  }
  var IMG = {
    flash: img(soft(blob(1, 11, 46, .16), [[0, '#FFFFFF', 1], [.55, '#FFFDF0', 1], [.78, '#FFE9A8', .7], [1, '#FFC45A', 0]])),
    core: img(soft(blob(2, 9, 44, .24), [[0, '#FFFBE8', 1], [.45, '#FFE58F', 1], [.75, '#FFB23E', .9], [1, '#F0761F', 0]])),
    fire: img(soft(blob(3, 9, 45, .28), [[0, '#FFCB5C', 1], [.4, '#F8862A', 1], [.75, '#D2491A', .92], [1, '#8E2A12', 0]])),
    fire2: img(soft(blob(7, 10, 45, .3), [[0, '#FFA93C', 1], [.45, '#E35D1E', 1], [.78, '#A52F14', .9], [1, '#5A170C', 0]], .42, .56)),
    red: img(soft(blob(5, 9, 45, .28), [[0, '#C9491D', 1], [.45, '#8E2714', .96], [.8, '#4A140D', .85], [1, '#2A0E0A', 0]])),
    soot: img(soft(blob(4, 10, 45, .26), [[0, '#2B1F1B', .96], [.55, '#1C1614', .9], [1, '#14100F', 0]])),
    smoke: img(soft(blob(6, 10, 45, .24), [[0, '#6D727B', .95], [.55, '#4D525B', .8], [1, '#3A3F48', 0]], .44, .42)),
    haze: img(soft(blob(8, 9, 44, .26), [[0, '#B4B9C2', .9], [.55, '#8A909A', .6], [1, '#6E747F', 0]], .45, .42)),
    foam: img(soft(blob(9, 19, 40, .46), [[0, '#FFFFFF', 1], [.55, '#EAF7FF', .9], [.82, '#C4E2F5', .55], [1, '#A9D3EC', 0]]) + '<g fill="#EAF7FF"><circle cx="9" cy="40" r="2.6"/><circle cx="88" cy="63" r="2"/><circle cx="67" cy="10" r="2.3"/><circle cx="24" cy="87" r="1.8"/><circle cx="91" cy="31" r="1.4"/></g>'),
    jet1: img(plume(0)), jet2: img(plume(1)), jet3: img(plume(2)),
    ring: img('<path d="' + blob(2.4, 19, 45, .11) + '" fill="none" stroke="#DCF0FC" stroke-width="2.4" stroke-dasharray="58 3 71 5" opacity=".75"/><path d="' + blob(5.1, 15, 38, .16) + '" fill="none" stroke="#BFDFF4" stroke-width="1.2" stroke-dasharray="11 14 26 19" opacity=".65"/>'),
    /* ohořelé místo po zásahu: nepravidelná skvrna, žhavý okraj a pár úlomků */
    char: img(soft(blob(3.3, 13, 41, .34, 47, 49), [[0, '#0B0708', 1], [.55, '#170C0B', 1], [.76, '#5C1F12', .92], [1, '#8C3218', 0]]) + '<path d="' + blob(7.7, 11, 22, .72, 55, 55) + '" fill="#140A09" opacity=".94"/><path d="' + blob(5.5, 9, 14, .75, 36, 60) + '" fill="#140A09" opacity=".85"/>' +
      '<path d="' + blob(1.7, 9, 24, .42, 47, 53) + '" fill="#090506"/><path d="M11 39L24 34L19 38ZM72 76L86 79L76 80ZM31 84L36 73L35 81ZM78 30L89 36L80 35ZM63 12L66 21L62 18Z" fill="#A7B4C0"/>'),
    /* žhnutí: nepravidelné ohnisko, mimo střed, s bledým jádrem */
    ember: img(soft(blob(6.2, 9, 32, .55, 47, 55), [[0, '#FFC34C', 1], [.55, '#F06A1F', .95], [1, '#B02E10', 0]]) +
      '<path d="' + blob(2.9, 7, 11, .45, 46, 56) + '" fill="#FFF0B8"/><path d="' + blob(4.4, 6, 6, .4, 64, 44) + '" fill="#FFB347"/><path d="' + blob(8.1, 6, 4.5, .4, 36, 38) + '" fill="#FF8A2E"/>'),
    smudge: img(soft(blob(2.2, 11, 40, .3), [[0, '#070A0D', .85], [.6, '#0B1015', .6], [1, '#0B1015', 0]])),
    oil: img(soft(blob(4.9, 15, 47, .2), [[0, '#030609', .7], [.6, '#060B10', .55], [.8, '#2F6478', .6], [.9, '#6A578F', .42], [1, '#4A3F66', 0]]))
  };
  var IMGCSS = Object.keys(IMG).map(function (k) { return '.lo-i-' + k + '{background:' + IMG[k] + ' center/100% 100% no-repeat}'; }).join('');
  /* voda: klidná stopa po dopadu; zásah: ohořelé místo, žhnutí a tenký kouř; vrak: jen tmavá šmouha */
  var SVG_MISS = svg('<circle cx="50" cy="50" r="33" fill="#06131F" fill-opacity=".42" stroke="#A9D3EC" stroke-opacity=".5" stroke-width="3.5"/><circle cx="50" cy="50" r="19" fill="none" stroke="#CDE8F8" stroke-width="5"/><circle cx="50" cy="50" r="6.5" fill="#F1FAFF"/>');
  var SVG_HIT = '<i class="lo-char lo-i-char"></i><i class="lo-fire lo-i-ember"></i><i class="lo-plume"><i class="lo-i-haze p1"></i><i class="lo-i-haze p2"></i><i class="lo-i-haze p3"></i></i>' +
    '<i class="lo-smoke lo-i-haze"></i><i class="lo-smoke lo-i-haze s2"></i><i class="lo-smoke lo-i-haze s3"></i>';
  var SVG_SUNK = '<i class="lo-smudge lo-i-smudge"></i>';
  var SVG_AIM = svg('<g fill="none" stroke="#06121D" stroke-width="10" opacity=".55"><circle cx="50" cy="50" r="33"/><path d="M50 -4V28M50 72V104M-4 50H28M72 50H104"/></g><g fill="none" stroke="#FF7497" stroke-width="4.5"><circle cx="50" cy="50" r="33"/><path d="M50 -4V28M50 72V104M-4 50H28M72 50H104"/><path d="M4 20V4H20M80 4H96V20M96 80V96H80M20 96H4V80"/></g><circle cx="50" cy="50" r="5" fill="#fff"/>', 'lo-ret');
  /* tmavý granát s krátkou stopovkou za sebou (špička nahoru) */
  var SVG_SHELL = svg('<g transform="translate(50 46) scale(1.18) translate(-50 -46)"><linearGradient id="lo-tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFF0C2"/><stop offset=".45" stop-color="#FFB454" stop-opacity=".7"/><stop offset="1" stop-color="#FFB454" stop-opacity="0"/></linearGradient><path d="M46.5 52H53.5L50.6 112H49.4Z" fill="url(#lo-tr)"/><path d="M50 28Q57 35 57 44V54Q57 57 53 57H47Q43 57 43 54V44Q43 35 50 28Z" fill="#0D1319"/><path d="M47 38Q46 43 46 52" fill="none" stroke="#B9C6D2" stroke-width="2.6" stroke-linecap="round"/></g>');
  var SVG_SHADE = svg('<ellipse cx="50" cy="50" rx="13" ry="17" fill="#01060C"/>');
  /* moře: několik tichých vlnek, rozhozených pokaždé stejně */
  var WAVES = (function () {
    var p = '', i, j, x, y;
    for (j = 0; j < 6; j++) for (i = 0; i < 4; i++) {
      x = i * 250 + 30 + ((j * 97 + i * 53) % 150); y = j * 166 + 45 + ((i * 71 + j * 37) % 90);
      p += 'M' + x + ' ' + y + 'q11 -9 22 0t22 0';
      if ((i + j) % 3 === 0) p += 'M' + (x + 18) + ' ' + (y + 17) + 'q8 -7 16 0';
    }
    return 'url("data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" preserveAspectRatio="none"><path d="' + p + '" fill="none" stroke="#8FC4E4" stroke-opacity=".2" stroke-width="3.4" stroke-linecap="round"/></svg>') + '")';
  })();
  var FALL = 360;   /* od výstřelu po dopad */
  var SVG_SHADE = svg('<circle cx="50" cy="50" r="24" fill="#02080F"/>');
  function dropSVG(t, h) {
    var d = SHIPS[t], W = d.l * 100;
    return '<svg class="lo-drop" viewBox="0 0 ' + (h ? W + ' 100' : '100 ' + W) + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d.hull + '"' + (h ? '' : ' transform="translate(100 0) rotate(90)"') + '/></svg>';
  }
  /* pár vlnek, které se sotva znatelně pohupují: [x %, y %, perioda s, posun s] */
  var DRIFT = [[12, 17, 8, 0], [63, 9, 9.5, 3], [34, 44, 7.5, 5], [81, 52, 10, 1], [17, 74, 9, 6], [57, 83, 8.5, 2], [78, 30, 11, 4]];

  function cname(x, y) { return LET.charAt(x) + (y + 1); }
  function cellsOf(s) { var a = []; for (var i = 0; i < s.l; i++) a.push(s.h ? [s.x + i, s.y] : [s.x, s.y + i]); return a; }
  function fits(s) { return s.x >= 0 && s.y >= 0 && (s.h ? (s.x + s.l <= N && s.y < N) : (s.y + s.l <= N && s.x < N)); }
  function cp(s) { return { x: s.x, y: s.y, l: s.l, h: s.h ? 1 : 0 }; }
  function occ(list, skip) { var o = {}; list.forEach(function (s, i) { if (i !== skip) cellsOf(s).forEach(function (c) { o[c[0] + ',' + c[1]] = 1; }); }); return o; }
  function collides(list, i, s) { var o = occ(list, i); return cellsOf(s).some(function (c) { return o[c[0] + ',' + c[1]]; }); }
  function randomFleet() {
    for (var tries = 0; tries < 50; tries++) {
      var out = [], ok = true;
      for (var k = 0; k < FLEET.length && ok; k++) {
        var placed = false;
        for (var t = 0; t < 200 && !placed; t++) {
          var h = Math.random() < 0.5 ? 1 : 0, l = FLEET[k];
          var s = { x: Math.floor(Math.random() * (h ? N - l + 1 : N)), y: Math.floor(Math.random() * (h ? N : N - l + 1)), l: l, h: h };
          if (!collides(out.concat([s]), out.length, s)) { out.push(s); placed = true; }
        }
        if (!placed) ok = false;
      }
      if (ok) return out;
    }
    return FLEET.map(function (l, i) { return { x: 0, y: i * 2, l: l, h: 1 }; });
  }
  function validFleet(a) {
    if (!Array.isArray(a) || a.length !== FLEET.length) return false;
    var ls = a.map(function (s) { return s && s.l; }).sort().join(), want = FLEET.slice().sort().join();
    if (ls !== want) return false;
    for (var i = 0; i < a.length; i++) { if (!fits(a[i]) || collides(a, i, a[i])) return false; }
    return true;
  }
  function sunkOf(ships, list) {
    var set = {}; list.forEach(function (e) { set[e.x + ',' + e.y] = 1; });
    var r = []; ships.forEach(function (s, i) { if (cellsOf(s).every(function (c) { return set[c[0] + ',' + c[1]]; })) r.push(i); });
    return r;
  }
  function shipIndexAt(ships, x, y) { for (var i = 0; i < ships.length; i++) if (cellsOf(ships[i]).some(function (c) { return c[0] === x && c[1] === y; })) return i; return -1; }
  function fem(r) { return r === 'teri'; }
  function gen(r) { return r === 'teri' ? 'Teri' : 'Mikiho'; }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  function plural(n, a, b, c) { return n === 1 ? a : (n >= 2 && n <= 4 ? b : c); }
  /* otočení lodi: zkusí všechny polohy otočené lodi, které zahrnují ťuknuté políčko (nejdřív nejblíž), vždy uvnitř moře */
  function rotateFind(list, i, c) {
    var s = list[i], nh = s.h ? 0 : 1, w = nh ? s.l : 1, hh = nh ? 1 : s.l, best = null, bd = 1e9;
    for (var k = 0; k < s.l; k++) {
      var n = { x: nh ? c.x - k : c.x, y: nh ? c.y : c.y - k, l: s.l, h: nh };
      if (n.x < 0 || n.y < 0 || n.x + w > N || n.y + hh > N) continue;
      if (collides(list, i, n)) continue;
      var d = Math.abs(n.x - s.x) + Math.abs(n.y - s.y);
      if (d < bd) { bd = d; best = n; }
    }
    return best;
  }

  var CSS = [
    '.lo-root{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;font-family:Inter,system-ui,sans-serif;color:#2B1E22;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}',
    '.lo-root *{box-sizing:border-box}',
    '.lo-root>*{flex:none}',
    /* rám jako stůl s mapou: souřadnice jsou vyryté v něm */
    '.lo-sea{position:relative;flex:none;border-radius:14px;background:#1B2430;box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 -3px 0 rgba(0,0,0,.34),0 12px 18px -12px rgba(27,22,30,.6)}',
    '.lo-sea.turn{box-shadow:inset 0 1px 0 rgba(255,255,255,.14),inset 0 -3px 0 rgba(0,0,0,.34),0 0 0 2.5px #BE4668,0 12px 18px -12px rgba(190,70,104,.75)}',
    '.lo-board{position:absolute;overflow:hidden;border-radius:5px;background-color:#123048;background-image:linear-gradient(to right,rgba(176,214,240,.15) 1px,transparent 1px),linear-gradient(to bottom,rgba(176,214,240,.15) 1px,transparent 1px),' + WAVES + ',linear-gradient(165deg,#173A55,#0E273D);background-size:10% 100%,100% 10%,100% 100%,100% 100%;box-shadow:0 0 0 1px #07111B}',
    '.lo-layer{position:absolute;inset:0;pointer-events:none}',
    '.lo-ship{position:absolute;--h:#8494A3;--d:#A6B3BF;--s:#D8DFE5;--k:#3F4D5B;--e:#111C27;transition:opacity .2s,transform .16s}',
    '.lo-ship.drag{z-index:5}',
    '.lo-hull{position:absolute;inset:0;transition:transform .16s cubic-bezier(.2,.8,.3,1)}',
    '.lo-ship.drag>.lo-hull{transform:translateY(calc(var(--c)*-.12)) scale(1.09)}',
    '.lo-drop{position:absolute;inset:0;width:100%;height:100%;overflow:visible;fill:#020810;fill-opacity:.48;opacity:0;transition:opacity .16s,transform .16s cubic-bezier(.2,.8,.3,1)}',
    '.lo-ship.drag>.lo-drop{opacity:1;transform:translate(calc(var(--c)*.2),calc(var(--c)*.3))}',
    '.lo-ship.drag .sw{opacity:0}',
    '.lo-sv{position:absolute;inset:0;width:100%;height:100%;overflow:visible}',
    '.lo-ship .sh{fill:var(--h)}.lo-ship .sd{fill:var(--d)}.lo-ship .ss{fill:var(--s)}.lo-ship .sk{fill:var(--k)}',
    '.lo-ship .se{stroke:var(--e);stroke-width:1px;vector-effect:non-scaling-stroke}',
    '.lo-ship .sw{fill:#030B13;fill-opacity:.5}.lo-ship .so{fill:var(--own,#8494A3)}',
    '.lo-ship.bad{--h:#B94C5B;--d:#D2737F;--s:#F4C3C8;--k:#63202C;--e:#3A0F17}',
    '.lo-ship .wr{--h:#48545F;--d:#586572;--s:#6E7C89;--k:#141C24;--e:#A3B8C9}',
    '.lo-ship .wr .so{fill:#4C3B45}.lo-ship .wr .sw{fill-opacity:.28}',
    '.lo-wk,.lo-half,.lo-go,.lo-slice{position:absolute;inset:0}',
    '.lo-oil{position:absolute;left:-7%;top:-22%;width:114%;height:144%;transform:rotate(-2deg)}',
    '.lo-oil.v{left:-22%;top:-7%;width:144%;height:114%}',
    '.lo-shade{position:absolute;inset:0;opacity:0;will-change:opacity}.lo-shade>.lo-drop{opacity:1;fill:#050C14;fill-opacity:1;transition:none}',
    '.lo-go,.lo-slice{will-change:transform,opacity}',
    '.lo-ship.reveal .lo-hull{opacity:.46}',
    '.lo-ship.shake{animation:loShake .28s}',
    '@keyframes loShake{0%,100%{transform:translateX(0)}25%{transform:translateX(-4px)}75%{transform:translateX(4px)}}',
    '.lo-slot{position:absolute;border-radius:calc(var(--c)*.28);border:1.5px dashed #7BE0AC;background:rgba(123,224,172,.17)}',
    '.lo-slot.bad{border-color:#FF8295;background:rgba(255,130,149,.2)}',
    '.lo-mark{position:absolute;width:10%;height:10%;display:flex;align-items:center;justify-content:center}',
    '.lo-mark>.m{position:relative;width:88%;height:88%}',
    '.lo-mark>.m>svg{position:absolute;inset:0}',
    '.lo-mark>.m i{position:absolute;display:block}',
    '.lo-char{left:-4%;top:-4%;width:108%;height:108%}',
    '.lo-smudge{left:8%;top:8%;width:84%;height:84%}',
    '.lo-fire{left:0;top:0;width:100%;height:100%;transform-origin:47% 58%;animation:loFire 1.3s ease-in-out infinite}',
    '@keyframes loFire{0%,100%{transform:scale(1) rotate(0deg);opacity:1}22%{transform:scale(.86,.95) rotate(-7deg);opacity:.82}47%{transform:scale(1.08,1.02) rotate(3deg);opacity:1}71%{transform:scale(.93,.88) rotate(8deg);opacity:.88}}',
    /* stálý tenký pruh kouře (čitelný i bez pohybu a bez barev) a přes něj stoupající obláčky */
    '.lo-plume{left:0;top:0;width:100%;height:100%}',
    '.lo-plume>i{width:36%;height:34%}.lo-plume>.p1{left:47%;top:20%;opacity:.95}.lo-plume>.p2{left:65%;top:-1%;width:44%;height:40%;opacity:.8}.lo-plume>.p3{left:87%;top:-24%;width:52%;height:46%;opacity:.55}',
    '.lo-smoke{left:40%;top:30%;width:30%;height:30%;opacity:0;animation:loSmoke 3.4s linear infinite}',
    '.lo-smoke.s2{animation-delay:-1.13s}.lo-smoke.s3{animation-delay:-2.26s}',
    '@keyframes loSmoke{0%{transform:translate(0,0) scale(.45);opacity:0}16%{opacity:.8}100%{transform:translate(190%,-215%) scale(1.75);opacity:0}}',
    '.lo-mark.last::after{content:"";position:absolute;inset:1px;background:' + (function () {
      var c = 'linear-gradient(#FFF6EC,#FFF6EC)', a = [];
      ['0 0', '100% 0', '0 100%', '100% 100%'].forEach(function (p) { a.push(c + ' ' + p + '/30% 1.5px no-repeat', c + ' ' + p + '/1.5px 30% no-repeat'); });
      return a.join(',');
    })() + '}',
    '.lo-fx{position:absolute;pointer-events:none;}',
    '.lo-fxl{position:absolute;z-index:12;pointer-events:none}',
    '.lo-drift{position:absolute;width:7%;opacity:.3;animation:loDrift 8s ease-in-out infinite alternate}',
    '.lo-drift svg{display:block;width:100%;height:auto}',
    '@keyframes loDrift{0%{transform:translate(-22%,0);opacity:.12}50%{opacity:.46}100%{transform:translate(22%,-18%);opacity:.18}}',
    '.lo-hidden *{animation-play-state:paused!important}',
    '.lo-dim{position:absolute;inset:0;background:#040A12;opacity:.3;pointer-events:none}',
    '.lo-ring{border-radius:50%;border:1.5px solid #D5EEFD}',
    IMGCSS,
    '.lo-shock{border-radius:50%;border:1px solid #E8F6FF}',
    '.lo-spark{position:absolute;left:48.2%;width:3.6%;border-radius:2px;background:linear-gradient(to bottom,#FFF4CE,#FFAA42 40%,rgba(255,120,40,0))}',
    '.lo-aimring{position:absolute;width:10%;height:10%}',
    '.lo-ret{display:block;overflow:visible}',
    '.lo-band{position:absolute;background:rgba(255,116,151,.12)}',
    '.lo-ax{position:absolute;font:600 11.5px/1 Inter,sans-serif;color:#B7C7D6;display:flex;align-items:center;justify-content:center}',
    '.lo-banner{position:absolute;left:50%;z-index:20;pointer-events:none;display:flex;align-items:center;gap:8px;padding:8px 14px;border-radius:999px;background:#fff;border:1px solid #EFE2DC;box-shadow:0 10px 18px -10px rgba(5,14,24,.75);font:600 14px/1.1 Inter,sans-serif;color:#2B1E22;white-space:nowrap;max-width:96%}',
    '.lo-banner i{display:block;width:10px;height:10px;border-radius:50%;flex:none}',
    '.lo-seg{display:flex;background:#F1E6E0;border-radius:14px;padding:3px;gap:3px;flex:none}',
    '.lo-seg button{all:unset;cursor:pointer;box-sizing:border-box;flex:1 1 0;text-align:center;height:36px;line-height:36px;padding:0 6px;border-radius:11px;font:600 14px/36px Inter,sans-serif;color:#6E595F}',
    '.lo-seg button.on{background:#fff;color:#2B1E22;box-shadow:0 1px 4px rgba(43,30,34,.14)}',
    '.lo-head{display:flex;align-items:center;gap:8px;min-height:22px;width:100%}',
    '.lo-cap{flex:1 1 0;min-width:0;font:600 13px/1.1 Inter,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '.lo-card{display:flex;flex-wrap:wrap;align-items:center;column-gap:10px;row-gap:6px;min-height:42px;padding:7px 12px;border-radius:14px;background:#fff;border:1px solid #EFE2DC;flex:none;box-shadow:0 6px 16px -14px rgba(43,30,34,.5)}',
    '.lo-dot{width:10px;height:10px;border-radius:50%;flex:none;background:#BE4668;transition:background .2s}',
    '.lo-card[data-tone=wait] .lo-dot{background:#6F9AB5}.lo-card[data-tone=hit] .lo-dot{background:#D4503F}.lo-card[data-tone=miss] .lo-dot{background:#6F9AB5}.lo-card[data-tone=done] .lo-dot{background:#E8B23A}',
    '.lo-card[data-tone=hit]{background:#FFF1EA;border-color:#F0B9A6}',
    '.lo-card.pop{animation:loPop .45s cubic-bezier(.2,.9,.3,1.3)}',
    '@keyframes loPop{0%{transform:scale(.94)}60%{transform:scale(1.03)}100%{transform:scale(1)}}',
    '.lo-info{flex:1 1 90px;min-width:0;font:500 13.5px/1.25 Inter,sans-serif;color:#5A464C}',
    '.lo-info b{color:#2B1E22;font-weight:700}',
    '.lo-nocnt .lo-head .lo-fcnt{display:none}',
    '.lo-fw{display:flex;align-items:center;gap:8px;flex:none}',
    '.lo-fcap{display:none;font:600 12px/1 Inter,sans-serif;color:#6E595F}',
    '.lo-card.roomy .lo-fw{flex:1 0 100%;justify-content:space-between;padding-top:6px;border-top:1px solid #F1E6E0}',
    '.lo-card.roomy .lo-fcnt{font-size:13px}',
    '.lo-bar .lo-fcnt{display:none}.lo-bar .lo-fw{background:#F1E6E0;border-radius:12px;padding:9px 10px}',
    '.lo-fcnt{font:500 12px/1 Inter,sans-serif;color:#6E595F;white-space:nowrap}.lo-fcnt b{font-weight:700;color:#2B1E22;font-size:13px}',
    '.lo-fleet{display:flex;gap:7px;flex:none;align-items:center}',
    '.lo-fl{display:flex;position:relative}',
    '.lo-fl svg.x{position:absolute;left:0;top:0;opacity:0;--h:#DCC9CF;--d:#E7D8DC;--s:#F6EEF0;--k:#CBB3BA}',
    '.lo-fl b{position:absolute;left:-1px;right:-1px;top:50%;height:2px;margin-top:-1px;background:#A8405D;transform:rotate(-9deg) scaleX(0)}',
    '.lo-fl.dead svg.x{opacity:1}.lo-fl.dead b{transform:rotate(-9deg) scaleX(1)}',
    '.lo-fl.live svg.x{transition:opacity .35s .15s}.lo-fl.live b{transition:transform .25s .25s}',
    '.lo-fl svg{display:block;height:calc(var(--p,7px)*1.5);--h:#33465A;--d:#4A6076;--s:#AFC0CF;--k:#1C2835}',
    '.lo-fl .sh{fill:var(--h)}.lo-fl .sd{fill:var(--d)}.lo-fl .ss{fill:var(--s)}.lo-fl .sk{fill:var(--k)}',
    '.lo-bar{display:flex;align-items:center;justify-content:center;gap:10px;min-height:48px;flex:none}',
    '.lo-btn{all:unset;box-sizing:border-box;cursor:pointer;display:flex;align-items:center;justify-content:center;min-height:48px;padding:0 20px;border-radius:16px;background:#BE4668;color:#fff;font:600 15px Inter,sans-serif;text-align:center;white-space:nowrap;transition:opacity .15s,transform .1s}',
    '.lo-btn:active{transform:scale(.97)}',
    '.lo-bar.tight .lo-fleet{gap:5px}.lo-bar.tight .lo-fw{padding:9px 6px}.lo-bar.tight .lo-btn{padding:0 10px;font-size:14px;min-width:0}',
    '.lo-btn.ghost{background:#fff;color:#8F2F4C;border:1px solid #EFE2DC}',
    '.lo-btn[disabled]{opacity:.42;pointer-events:none}',
    '.lo-dots span{display:inline-block;animation:loDot 1.2s infinite;opacity:.25}',
    '.lo-dots span:nth-child(2){animation-delay:.2s}.lo-dots span:nth-child(3){animation-delay:.4s}',
    '@keyframes loDot{0%,100%{opacity:.25}50%{opacity:1}}',
    '@media (prefers-reduced-motion:reduce){.lo-hull,.lo-drop,.lo-fl.live svg.x,.lo-fl.live b{transition:none}.lo-drift{animation:none}.lo-fire,.lo-smoke,.lo-ship.shake,.lo-dots span,.lo-card.pop{animation:none}.lo-smoke{display:none}}'
  ].join('\n');

  TukGames.register({
    id: 'lode', name: 'Lodě', icon: '🚢',
    blurb: 'Rozmísti flotilu a potop tu soupeřovu.',
    rules: 'Každý si tajně rozmístí 5 lodí (5, 4, 3, 3, 2) na moře 10×10. Lodě se smí dotýkat.\nStřídáte se ve střelbě: ťukni na políčko a potvrď „Vypálit“.\nZásah znamená další výstřel, voda předá tah.\nVyhrává, kdo první potopí všechny soupeřovy lodě.',
    create: function (ctx0) { return { phase: 'rozm', first: ctx0.first, ready: { teri: false, miki: false }, ships: { teri: null, miki: null }, shots: [] }; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) {
      var ui = api.ui, el = ui.el, v = view, me = v.me, ot = v.other, gid = v.id;
      var destroyed = false, timers = [];
      /* obrázky efektů rozkódovat předem, ať první výstřel neškubne */
      var warm = Object.keys(IMG).map(function (k) { var i = new Image(); i.src = IMG[k].slice(5, -2); if (i.decode) i.decode().catch(function () {}); return i; });
      var calm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
      var MYC = ui.color(me), OTC = ui.color(ot);
      var DRAFT = 'tuk:lode:draft:' + gid + ':' + me, SEEN = 'tuk:lode:seen:' + gid + ':' + me;
      function hap(ms) { if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return; api.haptic(ms); }
      function later(fn, ms) { var t = setTimeout(function () { if (!destroyed) fn(); }, ms); timers.push(t); return t; }

      var style = el('style', { text: CSS }); stage.appendChild(style);
      var root = el('div', { class: 'lo-root' }); stage.appendChild(root);
      var cur = null, kind = null, SZ = { W: 0, H: 0 };
      function onVis() { root.classList.toggle('lo-hidden', document.visibilityState === 'hidden'); }
      document.addEventListener('visibilitychange', onVis); onVis();

      /* ---------- moře (jedna deska) ---------- */
      function makeSea() {
        var wrap = el('div', { class: 'lo-sea' });
        var board = el('div', { class: 'lo-board' });
        var slotL = el('div', { class: 'lo-layer' }), shipL = el('div', { class: 'lo-layer' }), markL = el('div', { class: 'lo-layer' }), aimL = el('div', { class: 'lo-layer' }), fxL = el('div', { class: 'lo-layer' });
        var seaL = el('div', { class: 'lo-layer' });
        DRIFT.forEach(function (d) {
          var w = el('i', { class: 'lo-drift', style: 'left:' + d[0] + '%;top:' + d[1] + '%;animation-duration:' + d[2] + 's;animation-delay:-' + d[3] + 's' });
          w.innerHTML = '<svg viewBox="0 0 44 16" aria-hidden="true"><path d="M2 9q10 -8 20 0t20 0" fill="none" stroke="#A8D6F2" stroke-width="2.6" stroke-linecap="round"/></svg>';
          seaL.appendChild(w);
        });
        [seaL, slotL, shipL, markL, aimL].forEach(function (l) { board.appendChild(l); });
        fxL.className = 'lo-fxl';
        var axes = el('div', { style: 'position:absolute;inset:0;pointer-events:none' });
        wrap.appendChild(axes); wrap.appendChild(board); wrap.appendChild(fxL);
        var sea = { wrap: wrap, board: board, ships: {}, marks: {}, inited: false, quiet: false, S: 0, L: 0, B: 0, aim: null, slot: null, lastKey: null, bannerEl: null };
        sea.anim = function () { return sea.inited && !sea.quiet && !calm; };
        /* jednorázový efekt nad políčkem (x, y); zmizí sám */
        function fx(x, y, html, frames, opt, cls) {
          var e = el('div', { class: 'lo-fx' + (cls ? ' ' + cls : ''), style: 'left:' + x * 10 + '%;top:' + y * 10 + '%;width:10%;height:10%' });
          if (html) e.innerHTML = html; if (opt.delay) e.style.opacity = '0'; fxL.appendChild(e); opt.fill = 'forwards';
          e.animate(frames, opt).onfinish = function () { e.remove(); };
          return e;
        }
        function mv(a, b, sc, rot) { return 'translate(' + Math.round(a) + '%,' + Math.round(b) + '%) scale(' + sc + ')' + (rot === undefined ? '' : ' rotate(' + rot + 'deg)'); }
        /* granát: letí obloukem, stín běží po hladině a v dopadu se s ním sejde */
        function shell(x, y, fromTop) {
          var dx = (4.5 - x) * 100, dy = ((fromTop ? -1.8 : 10.8) - y) * 100, T = FALL - 30, ang = Math.round(Math.atan2(-dx, dy) * 180 / Math.PI);
          fx(x, y, SVG_SHADE, [{ transform: mv(dx, dy, .7, ang), opacity: .2 }, { transform: mv(dx * .46, dy * .46, 1, ang), opacity: .45, offset: .55 }, { transform: mv(0, 0, 1.25, ang), opacity: .85, offset: .97 }, { transform: mv(0, 0, 1.25, ang), opacity: 0 }], { duration: T, easing: 'linear' });
          fx(x, y, SVG_SHELL, [{ transform: mv(dx, dy, .75, ang), opacity: 0 }, { opacity: 1, offset: .12 }, { transform: mv(dx * .46, dy * .46 - 120, 1.35, ang), opacity: 1, offset: .55 }, { transform: mv(0, 0, .8, ang), opacity: 1, offset: .96 }, { transform: mv(0, 0, .6, ang), opacity: 0 }], { duration: T, easing: 'linear' });
          fx(x, y, '', [{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(1.4)', opacity: .55, offset: .55 }, { transform: 'scale(.35)', opacity: .9, offset: .97 }, { transform: 'scale(.3)', opacity: 0 }], { duration: FALL, easing: 'ease-in' }, 'lo-shock').style.borderColor = '#FF9AB1';
        }
        /* dopad do vody: roztřepená pěna, několik různě vysokých gejzírů, kapky a rozbíhající se pěnové kruhy */
        function splash(x, y) {
          fx(x, y, '', [{ transform: 'scale(.4) rotate(0deg)', opacity: 1 }, { transform: 'scale(1.45) rotate(9deg)', opacity: 1, offset: .35 }, { transform: 'scale(1.75) rotate(14deg)', opacity: 0 }], { duration: 640, delay: FALL, easing: 'ease-out' }, 'lo-i-foam');
          /* [posun x %, posun y %, šířka, výška, zpoždění, trvání, náklon, kresba] */
          [[0, 0, 1.15, 2.3, 0, 560, 1, 1], [-22, 6, .85, 1.45, 30, 470, -11, 2], [20, 2, .9, 1.75, 15, 510, 9, 3], [-10, -10, .7, 1.9, 70, 500, -4, 3], [32, 16, .65, 1.05, 60, 400, 22, 2], [-33, 18, .6, .9, 45, 380, -25, 1], [6, 18, 1, 1.1, 90, 420, 3, 2]].forEach(function (j) {
            var e = fx(x + j[0] / 100, y + j[1] / 100, '', [{ transform: 'rotate(' + j[6] + 'deg) scale(' + j[2] * .7 + ',.12)', opacity: 1 }, { transform: 'rotate(' + j[6] + 'deg) scale(' + j[2] + ',' + j[3] + ')', opacity: 1, offset: .38 }, { transform: 'rotate(' + j[6] * 1.3 + 'deg) scale(' + j[2] * 1.25 + ',' + j[3] * .72 + ')', opacity: .75, offset: .66 }, { transform: 'rotate(' + j[6] * 1.5 + 'deg) scale(' + j[2] * 1.6 + ',.18)', opacity: 0 }], { duration: j[5], delay: FALL + j[4], easing: 'cubic-bezier(.2,.7,.5,1)' }, 'lo-i-jet' + j[7]);
            e.style.transformOrigin = '50% 82%'; e.style.marginTop = '-3.2%';
          });
          for (var i = 0; i < 11; i++) {
            var a = i * 2.4 + x, r = 70 + (i * 37) % 80, sc = .07 + (i % 3) * .025;
            fx(x, y, '', [{ transform: mv(0, 0, sc), opacity: 1 }, { transform: mv(Math.cos(a) * r, Math.sin(a) * r * .8 - 30, sc), opacity: .9, offset: .55 }, { transform: mv(Math.cos(a) * r * 1.3, Math.sin(a) * r, sc * .5), opacity: 0 }], { duration: 520, delay: FALL + (i % 4) * 25, easing: 'ease-out' }, 'lo-i-foam');
          }
          [[200, 2.5, 700], [340, 3.2, 760], [520, 2.1, 640]].forEach(function (q, i) {
            fx(x, y, '', [{ transform: 'rotate(' + i * 70 + 'deg) scale(.6)', opacity: .95 }, { transform: 'rotate(' + (i * 70 + 18) + 'deg) scale(' + q[1] + ')', opacity: 0 }], { duration: q[2], delay: FALL + q[0], easing: 'ease-out' }, 'lo-i-ring');
          });
        }
        /* výbuch: bílý záblesk, ohnivá koule z několika laloků, tlaková vlna, jiskry a kouř po větru */
        function blast(x, y, k, wait) {
          fx(x, y, '', [{ transform: mv(0, 0, 1.5 * k), opacity: 1 }, { transform: mv(0, 0, 2 * k), opacity: 1, offset: .45 }, { transform: mv(0, 0, 2.3 * k), opacity: 0 }], { duration: 110, delay: wait, easing: 'linear' }, 'lo-i-flash');
          fx(x, y, '', [{ transform: 'scale(.5)', opacity: .85 }, { transform: 'scale(' + 3.8 * k + ')', opacity: 0 }], { duration: 340, delay: wait + 20, easing: 'cubic-bezier(.1,.6,.4,1)' }, 'lo-shock');
          /* [druh, x %, y %, velikost, zpoždění, trvání, natočení] */
          [['soot', -20, 14, 1.7, 90, 720, 40], ['soot', 24, -18, 1.55, 130, 760, 200], ['red', 18, 16, 1.45, 30, 560, 130], ['red', -22, -12, 1.35, 45, 540, 310], ['fire2', 4, -22, 1.4, 15, 450, 250], ['fire', -14, 4, 1.55, 0, 430, 20], ['fire', 16, 2, 1.25, 25, 400, 160], ['core', -3, -3, 1.2, 0, 300, 80]].forEach(function (q) {
            var ox = q[1] * k, oy = q[2] * k, sz = q[3] * k;
            fx(x, y, '', [{ transform: mv(0, 0, sz * .25, q[6]), opacity: 1 }, { transform: mv(ox, oy, sz, q[6] + 14), opacity: 1, offset: .34 }, { transform: mv(ox * 1.5 + 8, oy * 1.5 - 8, sz * 1.18, q[6] + 26), opacity: 0 }], { duration: q[5], delay: wait + q[4], easing: 'cubic-bezier(.15,.7,.45,1)' }, 'lo-i-' + q[0]);
          });
          var n = k > 1.2 ? 14 : 11;
          for (var i = 0; i < n; i++) {
            var deg = Math.round(i * 360 / n + ((i * 53 + x * 17 + y * 29) % 23) - 11), len = 22 + (i * 41) % 44, r = (80 + (i * 67) % 110) * k;
            fx(x, y, '<i class="lo-spark" style="top:' + (50 - len) + '%;height:' + len + '%"></i>', [{ transform: 'rotate(' + deg + 'deg) translateY(-8%) scaleY(.5)', opacity: 1 }, { transform: 'rotate(' + deg + 'deg) translateY(' + -r * .75 + '%) scaleY(1)', opacity: 1, offset: .5 }, { transform: 'rotate(' + deg + 'deg) translateY(' + -r + '%) scaleY(.25)', opacity: 0 }], { duration: 260 + (i * 29) % 200, delay: wait + 10, easing: 'cubic-bezier(.1,.6,.5,1)' });
          }
          [[0, 0, 1.1, 190], [18, -12, 1, 300], [-6, -4, .85, 420], [30, -30, .8, 520]].forEach(function (q) {
            fx(x, y, '', [{ transform: mv(q[0], q[1], q[2] * .6 * k), opacity: 0 }, { opacity: .85, offset: .22 }, { transform: mv(q[0] + 95 * k, q[1] - 70 * k, q[2] * 1.75 * k), opacity: 0 }], { duration: 900, delay: wait + q[3], easing: 'ease-out' }, 'lo-i-smoke');
          });
        }
        /* loď jde ke dnu: druhý výbuch uprostřed, pěna podél trupu a bubliny */
        sea.founder = function (s, wait) {
          blast(s.x + (s.h ? (s.l - 1) / 2 : 0), s.y + (s.h ? 0 : (s.l - 1) / 2), 1.05, wait + 270);
          for (var i = 0; i < s.l * 2; i++) {
            var c = i / 2, side = i % 2 ? 1 : -1, cx = s.x + (s.h ? c - .25 : side * .3), cy = s.y + (s.h ? side * .3 : c - .25);
            fx(cx, cy, '', [{ transform: mv(0, 0, .2, i * 47), opacity: 0 }, { transform: mv(0, 0, .5, i * 47 + 15), opacity: .7, offset: .35 }, { transform: mv(s.h ? 0 : side * 24, s.h ? side * 24 : 0, .85, i * 47 + 30), opacity: 0 }], { duration: 950, delay: wait + 380 + Math.floor(c) * 130, easing: 'ease-out' }, 'lo-i-foam');
          }
          for (i = 0; i < s.l * 3; i++) {
            var k = Math.floor(i / 3), bx = s.x + (s.h ? k : 0), by = s.y + (s.h ? 0 : k), ox = ((i * 37) % 70) - 35, oy = ((i * 53) % 60) - 30, sc = .1 + (i % 3) * .05;
            fx(bx, by, '', [{ transform: mv(ox, oy, .04), opacity: 0 }, { transform: mv(ox, oy - 10, sc), opacity: .9, offset: .45 }, { transform: mv(ox * 1.2, oy - 22, sc * 1.6), opacity: 0 }], { duration: 560, delay: wait + 620 + k * 130 + ((i * 97) % 420), easing: 'ease-out' }, 'lo-ring');
          }
        };
        /* kroužky po položení lodě na hladinu */
        sea.ripple = function (s) {
          if (calm) return;
          var r = el('div', { class: 'lo-fx lo-ring', style: 'left:' + s.x * 10 + '%;top:' + s.y * 10 + '%;width:' + (s.h ? s.l : 1) * 10 + '%;height:' + (s.h ? 1 : s.l) * 10 + '%' });
          fxL.appendChild(r);
          r.animate([{ transform: 'scale(.92)', opacity: .9 }, { transform: 'scale(' + (s.h ? '1.12,1.55' : '1.55,1.12') + ')', opacity: 0 }], { duration: 520, easing: 'ease-out' }).onfinish = function () { r.remove(); };
        };
        /* vítězná salva: záblesk z děl, obláček a světlice vzhůru */
        sea.salute = function (list) {
          if (calm) return;
          list.forEach(function (s, n) {
            var cs = cellsOf(s);
            [cs[0], cs[cs.length - 1]].forEach(function (c, k) {
              var d = n * 130 + k * 90;
              [d, d + 620].forEach(function (at) {
                fx(c[0], c[1], '', [{ transform: 'scale(.4) rotate(' + at % 360 + 'deg)', opacity: 1 }, { transform: 'scale(1.15) rotate(' + at % 360 + 'deg)', opacity: 0 }], { duration: 200, delay: at, easing: 'ease-out' }, 'lo-i-core');
                fx(c[0], c[1], SVG_SHELL, [{ transform: 'translate(0,0) scale(.5)', opacity: 1 }, { transform: 'translate(' + (k ? 70 : -70) + '%,-260%) scale(.9)', opacity: 0 }], { duration: 520, delay: at, easing: 'ease-out' });
                fx(c[0], c[1], '<i class="lo-i-haze" style="position:absolute;inset:0"></i>', [{ transform: 'scale(.3)', opacity: .7 }, { transform: 'translate(30%,-60%) scale(1.7)', opacity: 0 }], { duration: 900, delay: at + 80, easing: 'ease-out' });
              });
            });
          });
        };
        /* prohra: moře potemní */
        sea.setDim = function (on) {
          if (!on) return; if (sea.dim) return;
          sea.dim = el('div', { class: 'lo-dim' }); board.insertBefore(sea.dim, aimL);
          if (sea.anim()) sea.dim.animate([{ opacity: 0 }, { opacity: .3 }], { duration: 1400, delay: FALL, fill: 'backwards' });
        };
        sea.setSize = function (S) {
          if (S === sea.S) return; sea.S = S;
          var bare = S < 200, L = bare ? 4 : S < 260 ? 16 : 19, E = bare ? 4 : S < 260 ? 4 : 6; sea.L = L; var B = S - L - E, c = B / N; sea.B = B;
          wrap.style.width = S + 'px'; wrap.style.height = S + 'px'; wrap.style.setProperty('--c', c + 'px');
          [board, fxL].forEach(function (b) { b.style.left = L + 'px'; b.style.top = L + 'px'; b.style.width = B + 'px'; b.style.height = B + 'px'; });
          axes.textContent = '';
          for (var i = 0; i < N && !bare; i++) {
            axes.appendChild(el('div', { class: 'lo-ax', style: 'left:' + (L + c * i) + 'px;top:0;width:' + c + 'px;height:' + L + 'px', text: LET.charAt(i) }));
            axes.appendChild(el('div', { class: 'lo-ax', style: 'top:' + (L + c * i) + 'px;left:0;height:' + c + 'px;width:' + L + 'px', text: String(i + 1) }));
          }
        };
        function box(e, s) { e.style.left = s.x * 10 + '%'; e.style.top = s.y * 10 + '%'; e.style.width = (s.h ? s.l : 1) * 10 + '%'; e.style.height = (s.h ? 1 : s.l) * 10 + '%'; }
        sea.setShips = function (items) {
          var keep = {};
          items.forEach(function (it) {
            keep[it.key] = 1; var rec = sea.ships[it.key], fresh = false, sunk = /sunk/.test(it.cls || ''), h = it.s.h ? 1 : 0;
            if (!rec) { rec = { el: el('div', {}, [el('div', { class: 'lo-hull' })]), sig: '', pos: null }; shipL.appendChild(rec.el); sea.ships[it.key] = rec; fresh = true; }
            var hull = rec.el.lastChild, sig = it.t + ',' + h + ',' + (sunk ? 1 : 0), was = rec.sig, turned = !fresh && was.split(',')[1] !== String(h);
            if (was !== sig) {
              rec.sig = sig;
              /* potopení: vrak leží pod celou lodí, která se nakloní a zmizí pod hladinou */
              var sinking = sunk && sea.anim() && (fresh ? !!it.fade : was.split(',')[2] === '0');
              hull.innerHTML = sunk ? wreckHTML(it.t, h) + (sinking ? sinkHTML(it.t, h) : '') : shipSVG(it.t, h);
              if (rec.el.firstChild !== hull) rec.el.removeChild(rec.el.firstChild);
              if (it.drop) rec.el.insertAdjacentHTML('afterbegin', dropSVG(it.t, h));
              if (sinking) {
                var go = hull.lastChild, tilt = (h ? 1 : -1) * (it.s.l > 3 ? 2.5 : 5), roll = h ? '1,.78' : '.78,1', back = h ? '-3%,3%' : '3%,-3%';
                hull.firstChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 850, delay: FALL + 800, fill: 'backwards' });
                /* náklon na bok */
                go.animate([{ transform: 'none' }, { transform: 'rotate(' + tilt + 'deg) scale(' + roll + ')', offset: .42 }, { transform: 'translate(' + back + ') rotate(' + tilt * 1.6 + 'deg) scale(' + (h ? '.95,.66' : '.66,.95') + ')' }], { duration: 1500, delay: FALL + 260, easing: 'ease-in-out', fill: 'both' });
                /* tmavne a mizí pod hladinou od zádi */
                Array.prototype.forEach.call(go.children, function (sl, i) {
                  sl.lastChild.animate([{ opacity: 0 }, { opacity: .78 }], { duration: 520, delay: FALL + 330 + i * 115, fill: 'both' });
                  var a = sl.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 520, delay: FALL + 640 + i * 150, easing: 'ease-in', fill: 'both' });
                  if (i === SLICES - 1) a.onfinish = function () { go.remove(); };
                });
                sea.founder(it.s, FALL);
              }
            }
            if (fresh && !sunk && sea.anim() && it.fade) hull.animate([{ opacity: 0, transform: 'scale(1.12)' }, { opacity: /reveal/.test(it.cls) ? .46 : 1, transform: 'scale(1)' }], { duration: 420, delay: FALL, fill: 'backwards', easing: 'cubic-bezier(.2,.8,.3,1)' });
            rec.el.className = 'lo-ship ' + (it.cls || ''); rec.el.setAttribute('data-ship', it.t);
            if (it.own) rec.el.style.setProperty('--own', it.own);
            var w = (h ? it.s.l : 1) * 10, ht = (h ? 1 : it.s.l) * 10, l = it.at ? it.at.l : it.s.x * 10, t = it.at ? it.at.t : it.s.y * 10, o = rec.pos;
            rec.el.style.left = l + '%'; rec.el.style.top = t + '%'; rec.el.style.width = w + '%'; rec.el.style.height = ht + '%';
            /* po puštění nebo „Náhodně" doklouže na místo */
            /* otočení kolem středu / doklouzání na místo (po puštění, „Náhodně") */
            if (o && !it.at && sea.anim()) {
              var mx = (o.l + o.w / 2 - l - w / 2) / w * 100, my = (o.t + o.ht / 2 - t - ht / 2) / ht * 100;
              if (turned) rec.el.animate([{ transform: 'translate(' + mx + '%,' + my + '%) rotate(' + (h ? 90 : -90) + 'deg) scale(1.08)' }, { transform: 'none' }], { duration: 280, easing: 'cubic-bezier(.3,.9,.3,1)' });
              else if (o.l !== l || o.t !== t) rec.el.animate([{ transform: 'translate(' + mx + '%,' + my + '%)' }, { transform: 'none' }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' });
            }
            rec.pos = { l: l, t: t, w: w, ht: ht };
          });
          Object.keys(sea.ships).forEach(function (k) { if (!keep[k]) { sea.ships[k].el.remove(); delete sea.ships[k]; } });
        };
        sea.setSlot = function (s, bad) {
          if (!s) { if (sea.slot) { sea.slot.remove(); sea.slot = null; } return; }
          if (!sea.slot) { sea.slot = el('div', { class: 'lo-slot' }); slotL.appendChild(sea.slot); }
          box(sea.slot, s); sea.slot.className = 'lo-slot' + (bad ? ' bad' : '');
        };
        sea.syncMarks = function (want, shot, fromTop) {
          var had = shot !== null && !!sea.marks[shot];
          Object.keys(sea.marks).forEach(function (k) { if (want[k] !== sea.marks[k].t) { sea.marks[k].el.remove(); delete sea.marks[k]; } });
          Object.keys(want).forEach(function (k) {
            if (sea.marks[k]) return;
            var x = k % N, y = Math.floor(k / N), t = want[k];
            var m = el('div', { class: 'lo-mark', 'data-x': x, 'data-y': y, 'data-m': t, style: 'left:' + x * 10 + '%;top:' + y * 10 + '%' });
            var inner = el('div', { class: 'm' }); inner.innerHTML = t === 'h' ? SVG_HIT : t === 's' ? SVG_SUNK : SVG_MISS;
            /* každé ohořelé místo leží trochu jinak */
            if (t === 'h') inner.firstChild.style.transform = 'rotate(' + (x * 73 + y * 131) % 360 + 'deg)';
            m.appendChild(inner); markL.appendChild(m); sea.marks[k] = { t: t, el: m };
            if (!sea.anim()) return;
            var fresh = +k === shot && !had;
            var wait = FALL + (t === 's' ? 1500 : fresh && t === 'm' ? 260 : fresh ? 100 : 0);
            inner.animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.12)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 300, delay: wait, fill: 'backwards', easing: 'ease-out' });
            if (!fresh) return;
            shell(x, y, fromTop);
            if (t === 'm') splash(x, y); else blast(x, y, t === 's' ? 1.35 : 1, FALL);
          });
        };
        sea.setLast = function (k) {
          if (sea.lastKey === k && (k === null || (sea.marks[k] && sea.marks[k].el.classList.contains('last')))) return;
          if (sea.lastKey !== null && sea.marks[sea.lastKey]) sea.marks[sea.lastKey].el.classList.remove('last');
          sea.lastKey = k; if (k !== null && sea.marks[k]) sea.marks[k].el.classList.add('last');
        };
        sea.setAim = function (a) {
          if (!a) { if (sea.aim) { sea.aim.remove(); sea.aim = null; } sea.aimXY = null; return; }
          if (!sea.aim) { var ring = el('div', { class: 'lo-aimring' }); ring.innerHTML = SVG_AIM; sea.aim = el('div', { class: 'lo-layer' }, [el('div', { class: 'lo-band', style: 'left:0;width:100%;height:10%' }), el('div', { class: 'lo-band', style: 'top:0;height:100%;width:10%' }), ring]); aimL.appendChild(sea.aim); }
          var k = a.x + ',' + a.y; if (sea.aimXY === k) return; sea.aimXY = k;
          var ch = sea.aim.children; ch[0].style.top = a.y * 10 + '%'; ch[1].style.left = a.x * 10 + '%'; ch[2].style.left = a.x * 10 + '%'; ch[2].style.top = a.y * 10 + '%';
          if (!calm) ch[2].animate([{ transform: 'scale(2.1) rotate(45deg)', opacity: 0 }, { transform: 'scale(1) rotate(0deg)', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(.2,.8,.3,1)' });
        };
        /* hláška přímo na moři; nad/pod střelou, aby ji nezakryla */
        sea.banner = function (html, color, ms, cellY, wait) {
          if (sea.bannerEl) { sea.bannerEl.remove(); sea.bannerEl = null; }
          var b = el('div', { class: 'lo-banner' }, [el('i', { style: 'background:' + color })]); var t = el('span'); t.innerHTML = html; b.appendChild(t);
          var top = (cellY !== undefined && cellY < 5) ? sea.L + sea.B * .66 : sea.L + sea.B * .14; b.style.top = top + 'px'; b.style.marginLeft = '0'; b.style.transform = 'translateX(-50%)';
          wrap.appendChild(b); sea.bannerEl = b;
          var a = b.animate([{ opacity: 0, transform: 'translateX(-50%) translateY(8px) scale(.9)' }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)', offset: .14 }, { opacity: 1, transform: 'translateX(-50%) translateY(0) scale(1)', offset: .78 }, { opacity: 0, transform: 'translateX(-50%) translateY(-6px) scale(.98)' }], { duration: ms || 1800, delay: calm ? 0 : wait || 0, easing: 'ease-out', fill: 'both' });
          a.onfinish = function () { if (sea.bannerEl === b) sea.bannerEl = null; b.remove(); };
        };
        sea.shake = function () { if (calm) return; wrap.animate([{ transform: 'translate(0,0)' }, { transform: 'translate(-3px,1px)' }, { transform: 'translate(3px,-1px)' }, { transform: 'translate(-1.5px,0)' }, { transform: 'translate(0,0)' }], { duration: 260, delay: FALL }); };
        sea.cellAt = function (e, clamp) {
          var r = board.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * N), y = Math.floor((e.clientY - r.top) / r.height * N);
          if (clamp) return { x: Math.min(N - 1, Math.max(0, x)), y: Math.min(N - 1, Math.max(0, y)) };
          if (x < 0 || y < 0 || x >= N || y >= N) return null; return { x: x, y: y };
        };
        return sea;
      }
      /* ukazatel flotily: pět lodí ve skutečných délkách, potopené vyšedlé a přeškrtnuté */
      function mkFleet(capText) {
        var cap = el('span', { class: 'lo-fcap', text: capText }), cnt = el('span', { class: 'lo-fcnt' }), strip = el('div', { class: 'lo-fleet' });
        return { root: el('div', { class: 'lo-fw' }, [cnt, strip]), cap: cap, cnt: cnt, strip: strip, k: null };
      }
      function fleetPaint(f, sunk) {
        var key = sunk.slice().sort().join(); if (f.k === key) return; var first = f.k === null; f.k = key;
        if (first) TYPES.forEach(function (t) {
          var p = el('div', { class: 'lo-fl', 'data-ship': t }); p.innerHTML = miniSVG(t) + miniSVG(t).replace('<svg ', '<svg class="x" ') + '<b></b>';
          [p.children[0], p.children[1]].forEach(function (g) { g.style.width = 'calc(var(--p,7px)*' + SHIPS[t].l + ')'; }); f.strip.appendChild(p);
        });
        TYPES.forEach(function (t) {
          var p = f.strip.children[t], dead = sunk.indexOf(t) >= 0;
          if (!first && dead !== p.classList.contains('dead')) p.classList.add('live');
          p.classList.toggle('dead', dead);
        });
        var alive = FLEET.length - sunk.length;
        f.cnt.innerHTML = 'zbývá <b>' + alive + '</b> z ' + FLEET.length;
        f.root.setAttribute('aria-label', 'Zbývá ' + alive + ' z ' + FLEET.length + ' lodí');
      }

      /* ---------- fáze 1: rozmístění ---------- */
      function buildPlace() {
        var draft = null, drag = null, locked = false, hintT = 0, HINT = 'Přetáhni loď prstem, ťuknutím ji otočíš.';
        var saved = lsGet(DRAFT);
        if (saved) { try { var d = JSON.parse(saved); if (validFleet(d)) draft = d.map(cp); } catch (e) {} }
        if (!draft) { draft = randomFleet(); lsSet(DRAFT, JSON.stringify(draft)); }
        var hint = el('div', { style: 'font:500 13px/1.35 Inter,sans-serif;color:#6E595F;text-align:center;min-height:36px;padding:0 8px;display:flex;align-items:center;justify-content:center', text: HINT });
        var sea = makeSea(); sea.board.style.touchAction = 'none';
        var rnd = el('button', { class: 'lo-btn ghost', 'data-act': 'random', style: 'flex:1 1 0', text: 'Náhodně' });
        var done = el('button', { class: 'lo-btn', 'data-act': 'ready', style: 'flex:1 1 0', text: 'Hotovo' });
        var bar = el('div', { class: 'lo-bar', style: 'gap:12px' }, [rnd, done]);
        root.appendChild(hint); root.appendChild(sea.wrap); root.appendChild(bar);
        function say(t, bad) { hint.textContent = t; hint.style.color = bad ? '#B0434F' : '#6E595F'; clearTimeout(hintT); if (bad) hintT = later(function () { say(HINT); }, 1900); }
        function paintDraft() {
          sea.setShips(draft.map(function (s, i) {
            var it = { key: 'p' + i, s: s, t: typeOf(draft, i), own: MYC, cls: '', drop: true };
            if (drag && drag.i === i && drag.moved) { it.cls = 'drag' + (drag.bad ? ' bad' : ''); it.at = drag.at; }
            return it;
          }));
          sea.setSlot(drag && drag.moved ? drag.cur : null, drag && drag.bad); sea.inited = true;
        }
        function save() { lsSet(DRAFT, JSON.stringify(draft)); }
        function bump(i) { var r = sea.ships['p' + i]; if (r) { r.el.classList.remove('shake'); void r.el.offsetWidth; r.el.classList.add('shake'); } }
        /* loď dosedne na vodu */
        function settle(i) {
          var r = sea.ships['p' + i]; if (!r || calm) return;
          r.el.lastChild.animate([{ transform: 'scale(1.07)' }, { transform: 'scale(.965)', offset: .6 }, { transform: 'scale(1)' }], { duration: 300, delay: 90, easing: 'ease-out' });
          later(function () { if (sea.board.isConnected) sea.ripple(draft[i]); }, 180);
        }
        function tryRotate(i, c) {
          var n = rotateFind(draft, i, c);
          if (n) { draft[i] = n; save(); hap(8); paintDraft(); settle(i); return true; }
          bump(i); hap(20); say('Tady se loď otočit nedá.', true); return false;
        }
        var bd = sea.board;
        bd.addEventListener('pointerdown', function (e) {
          if (locked || drag) return; var c = sea.cellAt(e); if (!c) return; var i = shipIndexAt(draft, c.x, c.y); if (i < 0) return;
          e.preventDefault(); try { bd.setPointerCapture(e.pointerId); } catch (x) {}
          var r = bd.getBoundingClientRect(), cw = r.width / N, s = draft[i];
          drag = { i: i, id: e.pointerId, sx: e.clientX, sy: e.clientY, moved: false, c: c, r: r, cw: cw, touch: e.pointerType !== 'mouse',
            ox: e.clientX - r.left - s.x * cw, oy: e.clientY - r.top - s.y * cw, cur: cp(s), bad: false, at: null };
        });
        bd.addEventListener('pointermove', function (e) {
          if (!drag || e.pointerId !== drag.id) return;
          var dist = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
          if (!drag.moved && dist < 6) return;
          if (!drag.moved) hap(6);
          drag.moved = true; var s = draft[drag.i], w = s.h ? s.l : 1, hh = s.h ? 1 : s.l, cw = drag.cw, B = cw * N;
          /* loď sleduje prst plynule (a prst ji nezakrývá: při dotyku je kousek nad ním), přistávací pole se přichytává k mřížce */
          var lift = drag.touch ? Math.min(1, dist / 24) * cw * .45 : 0;
          var px = e.clientX - drag.r.left - drag.ox, py = e.clientY - drag.r.top - drag.oy - lift;
          px = Math.min(Math.max(px, 0), B - w * cw); py = Math.min(Math.max(py, 0), B - hh * cw);
          drag.at = { l: px / B * 100, t: py / B * 100 };
          var n = { x: Math.min(Math.max(Math.round(px / cw), 0), N - w), y: Math.min(Math.max(Math.round(py / cw), 0), N - hh), l: s.l, h: s.h };
          drag.cur = n; drag.bad = collides(draft, drag.i, n); paintDraft();
        });
        function release(e, cancel) {
          if (!drag || e.pointerId !== drag.id) return; var d = drag; drag = null; try { bd.releasePointerCapture(e.pointerId); } catch (x) {}
          if (!d.moved) { if (!cancel) tryRotate(d.i, d.c); return; }
          if (cancel) { paintDraft(); return; }
          if (d.bad) { paintDraft(); bump(d.i); hap(20); say('Tam je obsazeno, loď se vrátila.', true); return; }
          draft[d.i] = d.cur; save(); hap(10); paintDraft(); settle(d.i);
        }
        bd.addEventListener('pointerup', function (e) { release(e, false); });
        bd.addEventListener('pointercancel', function (e) { release(e, true); });
        rnd.addEventListener('click', function () { if (locked) return; draft = randomFleet(); save(); hap(8); say(HINT); paintDraft(); });
        done.addEventListener('click', function () {
          if (locked || !validFleet(draft)) return; locked = true; done.setAttribute('disabled', ''); rnd.setAttribute('disabled', ''); hap(12);
          var mine = draft.map(cp);
          api.commit(function (s, vw) {
            if (s.phase !== 'rozm' || s.ready[vw.me] || !validFleet(mine)) return null;
            s.ships[vw.me] = mine.map(cp); s.ready[vw.me] = true;
            var nm = vw.names[vw.me], ready = nm + (fem(vw.me) ? ' je připravená' : ' je připravený');
            if (s.ready[vw.other]) { s.phase = 'boj'; return { turn: s.first, push: ready + ', boj začíná' + (s.first === vw.other ? ' — střílíš první!' : '. ' + nm + ' střílí první.') }; }
            return { turn: 'both', push: ready + ', rozmísti lodě' };
          }).then(function (r) { if (r) lsDel(DRAFT); else if (!destroyed) { locked = false; done.removeAttribute('disabled'); rnd.removeAttribute('disabled'); say('Nepovedlo se, zkus to znovu.', true); } },
            function () { if (!destroyed) { locked = false; done.removeAttribute('disabled'); rnd.removeAttribute('disabled'); } });
        });
        paintDraft();
        return {
          layout: function (W, H) { var S = Math.floor(Math.max(180, Math.min(W - 24, H - 36 - 48 - 24, 520))); sea.setSize(S); bar.style.width = Math.min(S, 360) + 'px'; hint.style.width = S + 'px'; },
          paint: function () {}, destroy: function () { clearTimeout(hintT); }
        };
      }

      /* ---------- čekání na soupeře ---------- */
      function buildWait() {
        var sea = makeSea(), name = v.names[ot];
        var msg = el('div', { style: 'font:500 14px/1.4 Inter,sans-serif;color:#6E595F;text-align:center;min-height:40px;display:flex;align-items:center;justify-content:center;flex-direction:column;gap:2px' }, [
          el('div', { style: 'color:#4E8F6B;font-weight:600', text: 'Hotovo, lodě jsou v pozici.' }),
          el('div', { class: 'lo-dots' }, ['Čekáš, až ' + name + ' rozmístí lodě', el('span', { text: '.' }), el('span', { text: '.' }), el('span', { text: '.' })])
        ]);
        root.appendChild(msg); root.appendChild(sea.wrap);
        return {
          layout: function (W, H) { sea.setSize(Math.floor(Math.max(180, Math.min(W - 24, H - 40 - 16, 460)))); },
          paint: function () { var mine = v.state.ships[me] || []; sea.setShips(mine.map(function (s, i) { return { key: 'w' + i, s: s, t: typeOf(mine, i), own: MYC, cls: '' }; })); sea.inited = true; },
          destroy: function () {}
        };
      }

      /* ---------- fáze 2: boj ---------- */
      function buildBoj() {
        var enemy = makeSea(), mine = makeSea(), pumping = false, replayed = false, flash = null, flashT = 0, aim = null, firing = false, stepT = 0, lastTone = '';
        var holdUntil = 0, holdT = 0, revealT = 0, sunkE = [], sunkM = [];
        var saluted = false, picks = 0, SAL = 'tuk:lode:salut:' + gid + ':' + me;
        var viewName = 'enemy', tab = true, inited = false, mineCount = 0, S0 = v.state.shots, autoT = 0, replayTotal = 0, replayFrom = 0;
        var nmO = v.names[ot];
        /* kolik tahů soupeře už jsem viděl */
        var lastMine = -1; S0.forEach(function (e, i) { if (e.w === me) lastMine = i; });
        var seen = parseInt(lsGet(SEEN) || '0', 10) || 0;
        var rev = Math.min(S0.length, Math.max(seen, lastMine + 1));

        var fE = mkFleet('Flotila ' + gen(ot)), fM = mkFleet('Moje flotila'), cE = mkFleet('Flotila ' + gen(ot)), cM = mkFleet('Moje flotila');
        function mkHead(txt, f) { return el('div', { class: 'lo-head' }, [el('div', { class: 'lo-cap', text: txt }), f.root]); }
        var hE = mkHead('Moře ' + gen(ot), fE), hM = mkHead('Moje moře', fM);
        var pE = el('div', { 'data-panel': 'enemy', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hE, enemy.wrap]);
        var pM = el('div', { 'data-panel': 'mine', style: 'display:flex;flex-direction:column;gap:6px;align-items:center' }, [hM, mine.wrap]);
        enemy.board.setAttribute('data-sea', 'enemy'); mine.board.setAttribute('data-sea', 'mine'); enemy.board.style.touchAction = 'manipulation';
        var segE = el('button', { 'data-view': 'enemy', text: 'Střílím' }), segM = el('button', { 'data-view': 'mine', text: 'Moje moře' });
        var seg = el('div', { class: 'lo-seg' }, [segE, segM]);
        var info = el('div', { class: 'lo-info', 'data-info': '' }), dot = el('span', { class: 'lo-dot' });
        var fwBox = el('div', { style: 'display:contents' }, [cE.root, cM.root]);
        var card = el('div', { class: 'lo-card', 'data-tone': 'my' }, [dot, info, fwBox]);
        var row = el('div', { style: 'display:flex;gap:16px;align-items:flex-start;justify-content:center' }, [pE, pM]);
        var fire = el('button', { class: 'lo-btn', 'data-act': 'fire', text: 'Vypálit' });
        var skip = el('button', { class: 'lo-btn ghost', 'data-act': 'skip', text: 'Přeskočit' });
        var back = el('button', { class: 'lo-btn ghost', 'data-act': 'back', text: 'Zpět ke střelbě' });
        var bar = el('div', { class: 'lo-bar' }, [fire, skip, back]);
        root.appendChild(seg); root.appendChild(card); root.appendChild(row); root.appendChild(bar);

        function setView(n) { viewName = n; applyView(); }
        function applyView() {
          segE.className = viewName === 'enemy' ? 'on' : ''; segM.className = viewName === 'mine' ? 'on' : '';
          pE.style.display = (!tab || viewName === 'enemy') ? '' : 'none'; pM.style.display = (!tab || viewName === 'mine') ? '' : 'none';
          seg.style.display = tab ? '' : 'none';
          hE.style.display = tab ? 'none' : ''; hM.style.display = tab ? 'none' : '';
          cE.root.style.display = tab && viewName === 'enemy' ? '' : 'none'; cM.root.style.display = tab && viewName === 'mine' ? '' : 'none';
          fwBox.style.display = tab ? 'contents' : 'none';
          refreshUI();
        }
        segE.addEventListener('click', function () { picks++; if (pumping) skipReplay(); setView('enemy'); }); segM.addEventListener('click', function () { picks++; setView('mine'); });
        back.addEventListener('click', function () { setView('enemy'); });
        skip.addEventListener('click', function () { skipReplay(); });

        function setFlash(t, ms, tone) { flash = { t: t, tone: tone || 'wait', until: Date.now() + (ms || 3200) }; clearTimeout(flashT); flashT = later(refreshUI, (ms || 3200) + 30); refreshUI(); }
        function describeTheirs(e) {
          var f = fem(ot);
          if (e.r === 2) return { t: '<b>' + nmO + (f ? ' potopila' : ' potopil') + ' tvou loď (' + e.l + ')!</b>', tone: 'hit', b: 'Potopena loď (' + e.l + ')', c: '#A8405D' };
          if (e.r) return { t: nmO + (f ? ' střílela' : ' střílel') + ' na ' + cname(e.x, e.y) + ': <b>zásah!</b>', tone: 'hit', b: cname(e.x, e.y) + ' · zásah', c: '#D4503F' };
          return { t: nmO + (f ? ' střílela' : ' střílel') + ' na ' + cname(e.x, e.y) + ': voda', tone: 'miss', b: cname(e.x, e.y) + ' · voda', c: '#6F9AB5' };
        }
        function canFire() { return v.myTurn && !v.done && v.state.phase === 'boj' && !firing && !pumping; }
        function refreshUI() {
          if (destroyed) return; var h, tone, f = flash && flash.until > Date.now() ? flash : null, shots = v.state.shots, ls = shots.length ? shots[shots.length - 1] : null;
          /* dokud granát letí, nic neprozradit: text, flotila ani rámeček moře se nemění */
          var held = holdUntil > Date.now() || (inited && !calm && !pumping && shots.filter(function (q) { return q.w === me; }).length > mineCount);
          if (pumping) { h = f ? f.t : 'Přehrávám tahy ' + nmO + '…'; tone = f ? f.tone : 'wait'; }
          else if (v.done) { h = v.winner === me ? '<b>Flotila ' + gen(ot) + ' je na dně!</b> Bledé lodě zůstaly nepotopené.' : '<b>' + nmO + (fem(ot) ? ' potopila' : ' potopil') + ' celou tvou flotilu.</b> Bledé lodě zůstaly nepotopené.'; tone = 'done'; }
          else if (f) { h = f.t; tone = f.tone; }
          else if (!v.myTurn) { h = 'Hraje <b>' + nmO + '</b>…'; tone = 'wait'; }
          else if (aim) { h = 'Zaměřeno: <b>' + cname(aim.x, aim.y) + '</b>. Vypálit?'; tone = 'my'; }
          else if (ls && ls.w === me && ls.r) { h = ls.r === 2 ? '<b>Potopena loď (' + ls.l + ')! Střílej znovu.</b>' : '<b>Zásah! Střílej znovu.</b>'; tone = 'hit'; }
          else { h = 'Jsi na tahu. Ťukni na políčko a zamiř.'; tone = 'my'; }
          if (!held && info._h !== h) { info._h = h; info.innerHTML = h; }
          if (!held && card.getAttribute('data-tone') !== tone) { card.setAttribute('data-tone', tone); if (tone === 'hit' && lastTone !== 'hit' && inited) { card.classList.remove('pop'); void card.offsetWidth; card.classList.add('pop'); } lastTone = tone; }
          var showFire = !v.done && !pumping && (!tab || viewName === 'enemy');
          fire.style.display = showFire ? '' : 'none'; skip.style.display = pumping ? '' : 'none';
          back.style.display = (tab && viewName === 'mine' && !pumping && !v.done && v.myTurn) ? '' : 'none';
          bar.style.display = v.done ? 'none' : '';
          if (canFire() && aim) fire.removeAttribute('disabled'); else fire.setAttribute('disabled', '');
          fire.textContent = (v.myTurn && !v.done && aim) ? 'Vypálit ' + cname(aim.x, aim.y) : 'Vypálit';
          var on = !!(v.myTurn && !v.done && !pumping); if (on || !held) { enemy.board.classList.toggle('turn', on); enemy.wrap.classList.toggle('turn', on); }
        }

        function paintFleets() { if (holdUntil > Date.now()) return; fleetPaint(fE, sunkE); fleetPaint(cE, sunkE); fleetPaint(fM, sunkM); fleetPaint(cM, sunkM); }
        function hold() { if (calm) return; holdUntil = Date.now() + FALL; clearTimeout(holdT); holdT = later(function () { holdUntil = 0; paintFleets(); refreshUI(); }, FALL + 10); }

        /* mířit a pálit */
        enemy.board.addEventListener('click', function (e) {
          if (v.done) return;
          if (pumping) skipReplay();
          if (!v.myTurn) { setFlash('Teď hraje ' + nmO + '.', 1800, 'wait'); return; }
          if (firing) return;
          var c = enemy.cellAt(e); if (!c) return;
          var dup = v.state.shots.some(function (s) { return s.w === me && s.x === c.x && s.y === c.y; });
          if (dup) { setFlash('Sem už ' + (fem(me) ? 'jsi střílela' : 'jsi střílel') + '. Vyber jiné políčko.', 1800, 'my'); return; }
          flash = null; aim = c; hap(5); enemy.setAim(aim); refreshUI();
        });
        fire.addEventListener('click', function () {
          if (!canFire() || !aim) return; var a = aim; aim = null; firing = true; enemy.setAim(null); hap(15); refreshUI();
          api.commit(function (s, vw) {
            if (s.phase !== 'boj' || vw.turn !== vw.me) return null;
            if (a.x < 0 || a.y < 0 || a.x >= N || a.y >= N) return null;
            if (s.shots.some(function (e) { return e.w === vw.me && e.x === a.x && e.y === a.y; })) return null;
            var ens = s.ships[vw.other]; if (!ens) return null;
            var e = { w: vw.me, x: a.x, y: a.y, r: 0 }, i = shipIndexAt(ens, a.x, a.y), mineBefore = s.shots.filter(function (q) { return q.w === vw.me; });
            var nm = vw.names[vw.me], f = fem(vw.me);
            if (i >= 0) {
              e.r = 1; var all = mineBefore.concat([e]);
              if (sunkOf(ens, all).indexOf(i) >= 0) { e.r = 2; e.l = ens[i].l; }
            }
            s.shots.push(e);
            if (e.r && sunkOf(ens, mineBefore.concat([e])).length === FLEET.length) return { turn: vw.other, winner: vw.me, push: nm + (f ? ' potopila' : ' potopil') + ' tvou poslední loď. Konec hry.' };
            if (e.r) return { turn: vw.me, push: '-' };
            /* voda: shrň, co se povedlo v téhle sérii */
            var run = []; for (var k = s.shots.length - 2; k >= 0 && s.shots[k].w === vw.me; k--) run.push(s.shots[k]);
            var sunk = run.filter(function (q) { return q.r === 2; }).map(function (q) { return q.l; });
            var text;
            if (sunk.length) text = nm + (f ? ' potopila' : ' potopil') + ' tvou loď (' + sunk.join(', ') + '), pak voda';
            else if (run.length) text = nm + (f ? ' trefila' : ' trefil') + ' tvou loď, pak voda';
            else text = nm + (f ? ' střílela' : ' střílel') + ': voda';
            return { turn: vw.other, push: text };
          }).then(function () { firing = false; refreshUI(); }, function () { firing = false; refreshUI(); });
        });

        /* přehrání tahů soupeře (svižně; jde přeskočit) */
        function pump() {
          if (pumping) return; var shots = v.state.shots;
          if (rev > shots.length) rev = shots.length;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) { if (rev > seen) { seen = rev; lsSet(SEEN, String(seen)); } return; }
          replayFrom = rev; replayTotal = shots.slice(rev).filter(function (q) { return q.w === ot; }).length;
          pumping = true; replayed = true; if (tab && viewName !== 'mine') setView('mine'); refreshUI();
          stepT = later(step, inited ? 120 : 520);
        }
        function finishReplay() {
          pumping = false; replayed = false; var shots = v.state.shots; while (rev < shots.length && shots[rev].w === me) rev++;
          seen = rev; lsSet(SEEN, String(seen)); mine.quiet = false; flash = null; paint(); refreshUI();
          if (v.myTurn && !v.done) { clearTimeout(autoT); autoT = later(function () { if (tab && viewName === 'mine') setView('enemy'); enemy.banner('Jsi na tahu', MYC, 1500); }, 250); }
        }
        function step() {
          var shots = v.state.shots;
          while (rev < shots.length && shots[rev].w === me) rev++;
          if (rev >= shots.length) { finishReplay(); return; }
          var e = shots[rev], left = shots.slice(rev).filter(function (q) { return q.w === ot; }).length; rev++; seen = rev; lsSet(SEEN, String(seen));
          hold(); paint();
          var d = describeTheirs(e);
          if (e.r) { mine.shake(); later(function () { hap(e.r === 2 ? 60 : 28); }, FALL); }
          mine.banner(d.b, d.c, left > 2 ? 600 : 1000, e.y, FALL);
          clearTimeout(revealT); if (calm) setFlash(d.t, 4000, d.tone); else revealT = later(function () { setFlash(d.t, 4000, d.tone); }, FALL);
          pumping = true;
          var fast = left > 2 ? .6 : 1;
          stepT = later(step, left === 1 ? (e.r === 2 ? 700 : 400) : (e.r === 2 ? 760 : e.r ? 560 : 440) * fast);
        }
        function skipReplay() {
          if (!pumping) return; clearTimeout(stepT); clearTimeout(revealT); clearTimeout(holdT); holdUntil = 0; var shots = v.state.shots, arr = shots.slice(replayFrom).filter(function (q) { return q.w === ot; }), f = fem(ot);
          if (mine.bannerEl) { mine.bannerEl.remove(); mine.bannerEl = null; }
          var firstSkipped = rev; mine.quiet = true;
          rev = shots.length; seen = rev; lsSet(SEEN, String(seen));
          pumping = false; replayed = false; paint(); mine.quiet = false;
          if (arr.length) {
            var hits = arr.filter(function (q) { return q.r; }).length, sunk = arr.filter(function (q) { return q.r === 2; });
            var t = nmO + (f ? ' střílela ' : ' střílel ') + arr.length + '×: ' + (hits ? hits + ' ' + plural(hits, 'zásah', 'zásahy', 'zásahů') : 'samá voda') + (sunk.length ? ', ' + (f ? 'potopila ' : 'potopil ') + (sunk.length === 1 ? 'tvou loď (' + sunk[0].l + ')' : sunk.length + ' tvé lodě') : '') + '.';
            setFlash(t, 4200, hits ? 'hit' : 'miss');
          } else refreshUI();
          if (v.myTurn && !v.done) { clearTimeout(autoT); autoT = later(function () { if (tab && viewName === 'mine' && !pumping) setView('enemy'); enemy.banner('Jsi na tahu', MYC, 1500); }, 450); }
        }

        function paint() {
          var s = v.state, shots = s.shots, ens = s.ships[ot] || [], mys = s.ships[me] || [];
          if (inited && shots.filter(function (e) { return e.w === me; }).length > mineCount) hold();
          /* moře soupeře: jen moje střely + potopené (po konci vše) */
          var my = shots.filter(function (e) { return e.w === me; }), want = {}, lastMy = null;
          var sk = sunkOf(ens, my), items = [], sunkCell = {};
          sk.forEach(function (i) { cellsOf(ens[i]).forEach(function (c) { sunkCell[c[1] * N + c[0]] = 1; }); });
          my.forEach(function (e) { var k = e.y * N + e.x; want[k] = sunkCell[k] ? 's' : e.r ? 'h' : 'm'; lastMy = k; });
          enemy.syncMarks(want, lastMy); enemy.setLast(lastMy);
          ens.forEach(function (sh, i) { var sunk = sk.indexOf(i) >= 0; if (sunk) items.push({ key: 'e' + i, s: sh, t: typeOf(ens, i), own: OTC, cls: 'sunk', fade: true }); else if (v.done) items.push({ key: 'e' + i, s: sh, t: typeOf(ens, i), own: OTC, cls: 'reveal', fade: true }); });
          enemy.setShips(items);
          sunkE = sk.map(function (i) { return typeOf(ens, i); });
          if (!inited) mineCount = my.length;
          else if (my.length > mineCount) {
            var e = my[my.length - 1]; mineCount = my.length; var fm = fem(me);
            if (e.r) { enemy.shake(); var buzz = e.r === 2 ? 60 : 28; later(function () { hap(buzz); }, FALL); }
            if (e.r === 2 && v.done) enemy.banner('Poslední loď potopena!', '#A8405D', 2200, e.y, FALL);
            else if (e.r === 2) { enemy.banner('Potopena loď (' + e.l + ')! Střílej znovu', '#A8405D', 2000, e.y, FALL); setFlash('<b>Potopena loď (' + e.l + ')! Střílej znovu.</b>', 3200, 'hit'); }
            else if (e.r) { enemy.banner('Zásah! Střílej znovu', '#D4503F', 1800, e.y, FALL); setFlash('<b>Zásah! Střílej znovu.</b>', 3200, 'hit'); }
            else { enemy.banner('Voda · hraje ' + nmO, OTC, 1900, e.y, FALL); setFlash('Voda. Teď hraje <b>' + nmO + '</b>.', 2400, 'miss'); }
          }
          if (aim && (!v.myTurn || v.done || my.some(function (q) { return q.x === aim.x && q.y === aim.y; }))) { aim = null; }
          enemy.setAim(aim);
          /* moje moře: střely soupeře do rev */
          var theirs = shots.filter(function (e, i) { return e.w === ot && i < rev; }), want2 = {}, lastTh = null;
          var sk2 = sunkOf(mys, theirs), sc2 = {};
          sk2.forEach(function (i) { cellsOf(mys[i]).forEach(function (c) { sc2[c[1] * N + c[0]] = 1; }); });
          theirs.forEach(function (e) { var k = e.y * N + e.x; want2[k] = sc2[k] ? 's' : e.r ? 'h' : 'm'; lastTh = k; });
          mine.syncMarks(want2, lastTh, true); mine.setLast(rev > 0 && shots[rev - 1] && shots[rev - 1].w === ot ? lastTh : null);
          mine.setShips(mys.map(function (sh, i) { var sunk = sk2.indexOf(i) >= 0; return { key: 'm' + i, s: sh, t: typeOf(mys, i), own: MYC, cls: sunk ? 'sunk' : '' }; }));
          sunkM = sk2.map(function (i) { return typeOf(mys, i); }); paintFleets();
          if (v.done) {
            if (v.winner === me) {
              if (!saluted && lsGet(SAL) !== '1') {
                saluted = true; lsSet(SAL, '1');
                /* nejdřív doběhne poslední potopení, pak se ukáže vlastní flotila */
                later(function () {
                  var moved = tab && viewName === 'enemy', n = picks;
                  if (moved) setView('mine');
                  mine.salute(mys.filter(function (sh, i) { return sk2.indexOf(i) < 0; }));
                  /* po salvě zpět na odkrytou soupeřovu flotilu, pokud mezitím nepřepnul(a) sám */
                  if (moved) later(function () { if (tab && picks === n) setView('enemy'); }, 2200);
                }, inited ? 2300 : 500);
              }
            } else if (v.winner === ot && !pumping) mine.setDim(true);
          }
          enemy.inited = true; mine.inited = true; inited = true;
        }

        return {
          layout: function (W, H) {
            var padB = v.done ? 12 : 0; H -= padB; root.style.paddingBottom = padB + 'px';
            var pad = 12, gap = 16, GP = 6, CARD = 48, BAR = v.done ? 0 : 48, SEG = 42, HEAD = 28, hasBar = !v.done;
            var tabS = Math.min(W - pad * 2, H - (SEG + CARD + BAR + GP * (hasBar ? 3 : 2)), 520);
            var stackS = Math.min(W - pad * 2, (H - (CARD + BAR + GP * (hasBar ? 4 : 3)) - 2 * HEAD) / 2, 520);
            var sideS = Math.min((W - pad * 2 - gap) / 2, H - (CARD + HEAD + BAR + GP * (hasBar ? 3 : 2)), 520);
            var both = Math.max(stackS, sideS), mode = 'tab', S = tabS;
            if (W >= 600 && (both >= 330 || both >= tabS)) { mode = stackS > sideS ? 'stack' : 'side'; S = both; }
            tab = mode === 'tab'; S = Math.floor(Math.max(S, v.done ? 130 : 170)); /* po konci ubere místo výsledková karta a reakce */
            enemy.setSize(S); mine.setSize(S); pE.style.width = S + 'px'; pM.style.width = S + 'px';
            row.style.flexDirection = mode === 'stack' ? 'column' : 'row'; row.style.gap = mode === 'stack' ? GP + 'px' : gap + 'px'; row.style.alignItems = mode === 'stack' ? 'center' : 'flex-start';
            var tw = mode === 'side' ? S * 2 + gap : S; var cw = tab ? Math.min(W - pad * 2, Math.max(S, 360)) : tw; card.style.width = cw + 'px'; bar.style.width = cw + 'px';
            var spare = tab ? H - (SEG + CARD + BAR + GP * (hasBar ? 3 : 2)) - S : 0, roomy = tab && spare >= 34;
            card.classList.toggle('roomy', roomy); var inBar = tab && !roomy; if (inBar && fwBox.parentNode !== bar) bar.insertBefore(fwBox, bar.firstChild); else if (!inBar && fwBox.parentNode !== card) card.appendChild(fwBox); root.classList.toggle('lo-nocnt', !tab && S < 360); seg.style.width = Math.min(cw, 360) + 'px';
            var tight = W < 350; bar.classList.toggle('tight', tight); var p = tight ? 6 : roomy ? 11 : (tab ? 7 : (S < 360 ? 7 : 9)); [cE, cM, fE, fM].forEach(function (f) { f.root.style.setProperty('--p', p + 'px'); });
            fire.style.flex = '1 1 0'; fire.style.maxWidth = '360px'; skip.style.flex = '1 1 0'; skip.style.maxWidth = '360px'; back.style.flex = '1 1 0'; back.style.maxWidth = '360px';
            var sp = Math.max(0, H - (tab ? SEG + CARD + BAR + S : mode === 'stack' ? CARD + BAR + 2 * (S + HEAD) : CARD + BAR + S + HEAD));
            root.style.gap = Math.max(GP, Math.min(12, Math.floor(sp / 5))) + 'px';
            applyView();
          },
          paint: function () { pump(); paint(); refreshUI(); },
          init: function () { if (rev < v.state.shots.length) viewName = 'mine'; },
          destroy: function () { clearTimeout(flashT); clearTimeout(autoT); clearTimeout(stepT); }
        };
      }

      /* ---------- řízení ---------- */
      function kindOf(vw) { var s = vw.state; return s.phase === 'rozm' ? (s.ready[me] ? 'wait' : 'place') : 'boj'; }
      function ensure() {
        var k = kindOf(v);
        if (k !== kind) {
          if (cur && cur.destroy) cur.destroy();
          root.textContent = ''; kind = k;
          cur = k === 'place' ? buildPlace() : k === 'wait' ? buildWait() : buildBoj();
          if (cur.init) cur.init();
          if (SZ.W) cur.layout(SZ.W, SZ.H);
        }
      }
      function measure() { SZ.W = stage.clientWidth; SZ.H = stage.clientHeight; if (cur && SZ.W) { cur.layout(SZ.W, SZ.H); cur.paint(); } }
      var ro = null, lastDone = !!view.done;
      if (window.ResizeObserver) { ro = new ResizeObserver(function () { if (!destroyed) measure(); }); ro.observe(stage); }
      SZ.W = stage.clientWidth; SZ.H = stage.clientHeight;
      ensure(); cur.paint();
      if (!ro || !SZ.W) later(measure, 50);

      return {
        update: function (nv) { v = nv; ensure(); if (kind === 'boj' && nv.done !== lastDone) { lastDone = nv.done; if (SZ.W) cur.layout(SZ.W, SZ.H); } cur.paint(); },
        destroy: function () { destroyed = true; document.removeEventListener('visibilitychange', onVis); timers.forEach(clearTimeout); if (ro) ro.disconnect(); if (cur && cur.destroy) cur.destroy(); style.remove(); root.remove(); }
      };
    }
  });
})();
