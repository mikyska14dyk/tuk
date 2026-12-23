/* My dva — pravidla bez obrazovky: výběr karet, body, sladěnost, změny stavu. Běží i v Node (testy). */
(function (G) {
  'use strict';
  var Z = G.TukMYDVA = G.TukMYDVA || {};
  var N = 8, R = ['teri', 'miki'];
  var MAX = { p: 3, t: 2, s: 3, o: 3, k: 2 };      /* nejvíc bodů za kartu dohromady (u „kdo z nás" 1 + 1) */
  var FORM = { teri: { N: 'Teri', G: 'Teri', D: 'Teri', I: 'Teri' }, miki: { N: 'Miki', G: 'Mikiho', D: 'Mikimu', I: 'Mikim' } };
  function other(r) { return r === 'teri' ? 'miki' : 'teri'; }
  function a(r) { return r === 'teri' ? 'a' : ''; }
  /* doplní jména a rod; s = o kom karta je */
  function fill(t, s) {
    var o = FORM[other(s)], m = FORM[s];
    return String(t).replace(/\{o([NGDI])\}/g, function (_, k) { return o[k]; }).replace(/\{([NGDI])\}/g, function (_, k) { return m[k]; })
      .replace(/\{([^{}|]*)\|([^{}|]*)\}/g, function (_, x, y) { return s === 'teri' ? y : x; });
  }
  function shuffle(l, rnd) { l = l.slice(); for (var i = l.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), x = l[i]; l[i] = l[j]; l[j] = x; } return l; }

  /* ---------- výběr karet ----------
     used = seznam 'id:r' od nejstarší po nejnovější (r = o kom byla). Nejdřív jen karty, které ještě nebyly; po vyčerpání ty nejdávnější. */
  function usedMap(used) { var m = {}; (used || []).forEach(function (u, i) { var p = String(u).split(':'); m[p[0]] = { i: i, r: p[1] }; }); return m; }
  function draw(pool, type, n, um, rnd) {
    var all = pool.filter(function (c) { return c.t === type; }), fresh = shuffle(all.filter(function (c) { return !um[c.id]; }), rnd).slice(0, n);
    if (fresh.length < n) {
      var need = n - fresh.length, old = all.filter(function (c) { return um[c.id]; }).sort(function (x, y) { return um[x.id].i - um[y.id].i; });
      fresh = fresh.concat(shuffle(old.slice(0, Math.max(need, Math.floor(all.length / 3))), rnd).slice(0, need));
    }
    return fresh;
  }
  /* 3 dvojice (oba hádají stejný druh karty, takže mají stejnou šanci na body) + 2 karty pro oba */
  function deal(pool, first, used, rnd) {
    rnd = rnd || Math.random; var um = usedMap(used), sec = other(first);
    var kinds = shuffle(['p'].concat(shuffle(['t', 's', 'o'], rnd).slice(0, 2)), rnd), joint = draw(pool, 'k', 2, um, rnd), out = [];
    kinds.forEach(function (k, i) {
      var c = draw(pool, k, 2, um, rnd), same = function (x, r) { return um[x.id] && um[x.id].r === r; };
      if ((same(c[0], first) || same(c[1], sec)) && !same(c[1], first) && !same(c[0], sec)) c.reverse();
      out.push(card(c[0], first), card(c[1], sec)); if (i < 2) out.push(card(joint[i], null));
    });
    return out;
  }
  function card(c, s) { var x = { id: c.id, t: c.t, c: c.c, q: c.q, s: s }; if (c.g) x.g = c.g; if (c.o) x.o = c.o.slice(); return x; }
  function mergeUsed(x, y) { var m = usedMap(y); return (x || []).filter(function (u) { return !m[String(u).split(':')[0]]; }).concat(y || []); }

  function create(pool, first, used, hist, now, rnd) {
    var c = deal(pool, first, used, rnd);
    return { v: 1, at: now, f: first, c: c, a: c.map(function () { return {}; }), re: c.map(function () { return {}; }), sn: { teri: 0, miki: 0 }, end: {},
      u: mergeUsed(used, c.map(function (x) { return x.id + ':' + (x.s || 'k'); })), h: (hist || []).slice(-HMAX) };
  }

  /* ---------- body ---------- */
  function valid(c, v) {
    if (c.t === 'k') return v === 'teri' || v === 'miki';
    if (c.t === 'o') return Array.isArray(v) && v.length === 3 && v.slice().sort().join() === '0,1,2';
    if (typeof v !== 'number' || Math.floor(v) !== v) return false;
    return c.t === 's' ? v >= 1 && v <= 10 : v >= 0 && v < c.o.length;
  }
  function both(s, i) { return !!(s.a[i] && s.a[i].teri !== undefined && s.a[i].miki !== undefined); }
  /* { teri, miki, got, max, hit: 2 trefa / 1 skoro / 0 vedle } */
  function points(c, x) {
    var p = 0, r = { teri: 0, miki: 0, max: MAX[c.t] };
    if (c.t === 'k') { p = x.teri === x.miki ? 1 : 0; r.teri = r.miki = p; r.got = 2 * p; r.hit = p * 2; return r; }
    if (c.t === 's') p = Math.max(0, 3 - Math.abs(x.teri - x.miki));
    else if (c.t === 'o') { var n = x.teri.filter(function (y, i) { return y === x.miki[i]; }).length; p = n === 3 ? 3 : n; }
    else p = x.teri === x.miki ? MAX[c.t] : 0;
    r[other(c.s)] = p; r.got = p; r.hit = p === r.max ? 2 : (p ? 1 : 0); return r;
  }
  /* součet za prvních n karet, které už jsou odhalené */
  function score(s, n) {
    var r = { teri: 0, miki: 0, got: 0, max: 0 };
    for (var i = 0; i < (n === undefined ? N : n); i++) if (both(s, i)) { var p = points(s.c[i], s.a[i]); r.teri += p.teri; r.miki += p.miki; r.got += p.got; r.max += p.max; }
    r.pct = r.max ? Math.round(100 * r.got / r.max) : null; return r;
  }
  function count(s, r) { return s.a.filter(function (x) { return x[r] !== undefined; }).length; }
  function nextFor(s, r) { for (var i = 0; i < N; i++) if (s.a[i][r] === undefined) return i; return -1; }
  function allOpen(s) { for (var i = 0; i < N; i++) if (!both(s, i)) return false; return true; }
  function winner(s) { var x = score(s); return x.teri === x.miki ? 'draw' : (x.teri > x.miki ? 'teri' : 'miki'); }

  /* ---------- změna stavu ----------
     p = { i, val, re: {i: klíč}, sn, end }; vrací { turn, winner, push } nebo null, když se nic nezměnilo. here = druhý je právě ve hře */
  function act(s, me, p, here) {
    var o = other(me), ch = false, push = '-', nm = FORM[me].N;
    if (p.i !== undefined && s.c[p.i] && s.a[p.i][me] === undefined && valid(s.c[p.i], p.val)) {
      s.a[p.i][me] = p.val; ch = true; var m = count(s, me), n = count(s, o);
      if (!here) {
        if (m === N && n === N) push = 'Všechny karty jsou odhalené. Pojď se podívat, jak to dopadlo.';
        else if (m === N) push = nm + ' má odpovězeno na všechno. Teď ty.';
        else if (m === n) push = nm + ' tě dohnal' + a(me) + '. Čekají na tebe odhalené karty.';
        else if (m === 1 && n === 0) push = nm + ' už odpověděl' + a(me) + ' na první kartu. Přidáš se?';
      }
    }
    Object.keys(p.re || {}).forEach(function (i) { if (s.re[i] && RE[p.re[i]] && s.re[i][me] !== p.re[i]) { s.re[i][me] = p.re[i]; ch = true; } });
    if (p.sn > s.sn[me]) s.sn[me] = Math.min(N, p.sn);            /* jen se sveze s jinou změnou */
    if (p.end && allOpen(s) && !s.end[me]) { s.end[me] = 1; s.sn[me] = N; ch = true; }
    if (!ch) return null;
    if (s.end.teri && s.end.miki) return { turn: o, winner: winner(s), push: 'Sladěnost ' + score(s).pct + ' %. Mrkni na výsledek.' };
    var td = function (r) { return count(s, r) < N || (allOpen(s) && !s.end[r]); }, A = td(me), B = td(o);
    return { turn: A && B ? 'both' : (A ? me : o), push: push };
  }
  var RE = { vedel: 'To jsem věděl{|a}', necekal: 'To jsem nečekal{|a}', vic: 'Povíš mi víc?', mile: 'To je milé' };

  /* ---------- historie: [id hry, čas, sladěnost, vítěz] od nejstarší ---------- */
  var HMAX = 60;
  function mergeHist() {
    var m = {}; [].slice.call(arguments).forEach(function (l) { (Array.isArray(l) ? l : []).forEach(function (x) { if (Array.isArray(x) && x[0] && typeof x[2] === 'number') m[x[0]] = x; }); });
    return Object.keys(m).map(function (k) { return m[k]; }).sort(function (x, y) { return x[1] - y[1]; }).slice(-HMAX);
  }
  function histRow(id, s) { return [String(id).slice(0, 8), s.at, score(s).pct, winner(s)]; }

  function text(c, me) { var t = rawText(c, me), nb = function (x) { return x.replace(/(^| )([ksvzouaiKSVZOUAI]) /g, '$1$2\u00a0'); }; return { q: nb(t.q), sub: nb(t.sub) }; }   /* jednopísmenná předložka nezůstane na konci řádku */
  function rawText(c, me) {     /* nadpis a pokyn podle toho, kdo se dívá */
    var mine = c.s === me, s = c.s;
    if (c.t === 'k') return { q: ('Kdo z nás spíš ' + c.q + '?').replace(/spíš (se|si) /, '$1 spíš '), sub: 'Odpovídáte oba. Bod máte, když se shodnete.' };
    if (c.t === 't') return { q: c.q, sub: mine ? 'Co si vybereš?' : fill('Co si vybere {N}?', s) };
    if (c.t === 'o') return { q: c.q, sub: mine ? 'Ťukej od nejoblíbenějšího.' : fill('Jak to seřadí {N}? Ťukej od nejoblíbenějšího.', s) };
    return { q: fill(mine ? c.q : c.g, s), sub: '' };
  }
  Z.core = { N: N, R: R, MAX: MAX, FORM: FORM, RE: RE, other: other, a: a, fill: fill, deal: deal, draw: draw, usedMap: usedMap, mergeUsed: mergeUsed, create: create, valid: valid, both: both, points: points, score: score,
    count: count, nextFor: nextFor, allOpen: allOpen, winner: winner, act: act, mergeHist: mergeHist, histRow: histRow, text: text };
})(typeof window !== 'undefined' ? window : globalThis);

/* My dva — karty. t: p = jedna ze čtyř, t = to nebo ono, s = stupnice 1–10, o = seřaď tři, k = kdo z nás spíš.
   q = pro toho, o kom karta je; g = pro toho, kdo tipuje. Značky: {N} {G} {D} {I} jméno toho, o kom karta je (1., 2./4., 3., 6./7. pád), {oN}… jméno druhého, {muž|žena} tvar podle rodu.
   Čísla karet neměnit (podle nich se hlídá opakování), nové přidávat na konec skupiny. */
(function (G) {
  'use strict';
  var Z = G.TukMYDVA = G.TukMYDVA || {};
  Z.karty = [
    {"id": "p01", "t": "p", "c": "jidlo", "q": "Co si dáš ke snídani, když nikam nespěcháš?", "g": "Co si dá {N} ke snídani, když nikam nespěchá?", "o": ["Něco sladkého", "Vajíčka", "Pečivo s něčím slaným", "Jen něco k pití"]},
    {"id": "p02", "t": "p", "c": "jidlo", "q": "Která příloha tě nikdy neomrzí?", "g": "Která příloha {G} nikdy neomrzí?", "o": ["Brambory", "Rýže", "Těstoviny", "Knedlíky"]},
    {"id": "p03", "t": "p", "c": "jidlo", "q": "Co si nejspíš objednáš v kavárně?", "g": "Co si {N} nejspíš objedná v kavárně?", "o": ["Kávu s mlékem", "Černou kávu", "Čaj", "Horkou čokoládu"]},
    {"id": "p04", "t": "p", "c": "jidlo", "q": "Jakou zmrzlinu si vybereš?", "g": "Jakou zmrzlinu si vybere {N}?", "o": ["Čokoládovou", "Ovocnou", "Vanilkovou", "Oříškovou"]},
    {"id": "p05", "t": "p", "c": "jidlo", "q": "Je půlnoc a máš hlad. Po čem sáhneš?", "g": "Je půlnoc a {N} má hlad. Po čem sáhne?", "o": ["Po sýru", "Po něčem sladkém", "Po zbytcích od večeře", "Po ničem, jde se spát"]},
    {"id": "p06", "t": "p", "c": "jidlo", "q": "Která kuchyně u tebe vyhrává?", "g": "Která kuchyně u {G} vyhrává?", "o": ["Česká", "Italská", "Asijská", "Mexická"]},
    {"id": "p07", "t": "p", "c": "jidlo", "q": "Co nesmí chybět na tvojí pizze?", "g": "Co nesmí chybět na pizze, kterou si vybere {N}?", "o": ["Hodně sýra", "Šunka nebo salám", "Houby", "Něco pálivého"]},
    {"id": "p08", "t": "p", "c": "jidlo", "q": "Která polévka tě potěší nejvíc?", "g": "Která polévka {G} potěší nejvíc?", "o": ["Vývar s nudlemi", "Česnečka", "Gulášovka", "Krémová zeleninová"]},
    {"id": "p09", "t": "p", "c": "jidlo", "q": "Co nejradši děláš při společném vaření?", "g": "Co {N} nejradši dělá při společném vaření?", "o": ["Krájet", "Míchat a ochutnávat", "Velet", "Povídat a dělat společnost"]},
    {"id": "p10", "t": "p", "c": "jidlo", "q": "Co si vezmeš do kina?", "g": "Co si vezme do kina {N}?", "o": ["Slaný popcorn", "Něco sladkého", "Nachos", "Stačí pití"]},
    {"id": "p11", "t": "p", "c": "jidlo", "q": "Které cukroví zmizí první, když jsi poblízku?", "g": "Které cukroví zmizí první, když je poblízku {N}?", "o": ["Linecké", "Vanilkové rohlíčky", "Vosí hnízda", "Perníčky"]},
    {"id": "p12", "t": "p", "c": "cesty", "q": "Kam bys nejradši vyrazil{|a} na týden?", "g": "Kam by {N} nejradši vyrazil{|a} na týden?", "o": ["K moři", "Do hor", "Do velkého města", "Na chalupu"]},
    {"id": "p13", "t": "p", "c": "cesty", "q": "Co si nejradši vozíš z dovolené?", "g": "Co si {N} nejradši vozí z dovolené?", "o": ["Magnet", "Něco k jídlu", "Hromadu fotek", "Kamínek nebo mušli"]},
    {"id": "p14", "t": "p", "c": "cesty", "q": "Na co se na cestách těšíš nejvíc?", "g": "Na co se {N} na cestách těší nejvíc?", "o": ["Na jídlo", "Na památky", "Na přírodu", "Na nicnedělání"]},
    {"id": "p15", "t": "p", "c": "cesty", "q": "Čím bys nejradši cestoval{|a}?", "g": "Čím by {N} nejradši cestoval{|a}?", "o": ["Autem", "Vlakem", "Letadlem", "Lodí"]},
    {"id": "p16", "t": "p", "c": "cesty", "q": "Co zabalíš do kufru jako první?", "g": "Co {N} zabalí do kufru jako první?", "o": ["Oblečení", "Nabíječku", "Kosmetiku", "Svačinu"]},
    {"id": "p17", "t": "p", "c": "cesty", "q": "Kde bys chtěl{|a} jednou vidět západ slunce?", "g": "Kde by {N} chtěl{|a} jednou vidět západ slunce?", "o": ["Na poušti", "Na ostrově", "Na vrcholu hory", "Nad střechami velkoměsta"]},
    {"id": "p18", "t": "p", "c": "cesty", "q": "Kdybychom zítra odjeli, jaké ubytování bys vybral{|a}?", "g": "Kdybychom zítra odjeli, jaké ubytování by vybral{|a} {N}?", "o": ["Hotel se snídaní", "Chatu v lese", "Stan", "Apartmán s kuchyní"]},
    {"id": "p19", "t": "p", "c": "cesty", "q": "Co máš na výletě nejradši na starosti?", "g": "Co má {N} na výletě nejradši na starosti?", "o": ["Navigaci", "Focení", "Svačiny", "Dobrou náladu"]},
    {"id": "p20", "t": "p", "c": "cesty", "q": "Který světadíl tě láká nejvíc?", "g": "Který světadíl {G} láká nejvíc?", "o": ["Asie", "Afrika", "Amerika", "Austrálie"]},
    {"id": "p21", "t": "p", "c": "cesty", "q": "Co tě na hotelu zajímá jako první?", "g": "Co {G} na hotelu zajímá jako první?", "o": ["Postel", "Výhled z okna", "Koupelna", "Snídaně"]},
    {"id": "p22", "t": "p", "c": "doma", "q": "Které místo doma je nejvíc tvoje?", "g": "Které místo doma patří nejvíc {D}?", "o": ["Gauč", "Postel", "Kuchyň", "Pracovní stůl"]},
    {"id": "p23", "t": "p", "c": "doma", "q": "Která domácí práce ti vadí nejmíň?", "g": "Která domácí práce {D} vadí nejmíň?", "o": ["Vaření", "Vysávání", "Věšení prádla", "Mytí nádobí"]},
    {"id": "p24", "t": "p", "c": "doma", "q": "Co by sis pořídil{|a} do vysněného domu?", "g": "Co by si {N} pořídil{|a} do vysněného domu?", "o": ["Krb", "Velkou vanu", "Domácí kino", "Knihovnu až ke stropu"]},
    {"id": "p25", "t": "p", "c": "doma", "q": "Jak nejradši trávíš deštivou neděli?", "g": "Jak {N} nejradši tráví deštivou neděli?", "o": ["Filmem pod dekou", "Pečením nebo vařením", "Hraním her", "Spánkem"]},
    {"id": "p26", "t": "p", "c": "doma", "q": "Jakou barvu by měl tvůj vysněný pokoj?", "g": "Jakou barvu by měl pokoj, který si vysní {N}?", "o": ["Bílou", "Zelenou", "Modrou", "Teplou béžovou"]},
    {"id": "p27", "t": "p", "c": "doma", "q": "Která kytka by u tebe přežila nejdéle?", "g": "Která kytka by u {G} přežila nejdéle?", "o": ["Kaktus", "Monstera", "Bylinky na okně", "Jedině umělá"]},
    {"id": "p28", "t": "p", "c": "doma", "q": "Co tě doma nejrychleji uklidní?", "g": "Co {G} doma nejrychleji uklidní?", "o": ["Sprcha nebo vana", "Hudba", "Ticho", "Objetí"]},
    {"id": "p29", "t": "p", "c": "doma", "q": "Co ti nesmí chybět u večera na gauči?", "g": "Co {D} nesmí chybět u večera na gauči?", "o": ["Deka", "Něco k zakousnutí", "Dobrý seriál", "Missi"]},
    {"id": "p30", "t": "p", "c": "doma", "q": "Na co bys využil{|a} osmý den v týdnu?", "g": "Na co by {N} využil{|a} osmý den v týdnu?", "o": ["Na spánek", "Na výlet", "Na koníčky", "Na dodělání restů"]},
    {"id": "p31", "t": "p", "c": "zvyky", "q": "Po čem ráno sáhneš jako první?", "g": "Po čem {N} ráno sáhne jako první?", "o": ["Po telefonu", "Po sklenici vody", "Po peřině, ještě chvilku", "Po budíku, aby mlčel"]},
    {"id": "p32", "t": "p", "c": "zvyky", "q": "Kdy se ti vstává nejlíp?", "g": "Kdy se {D} vstává nejlíp?", "o": ["Před sedmou", "Mezi sedmou a devátou", "Mezi devátou a jedenáctou", "Až k obědu"]},
    {"id": "p33", "t": "p", "c": "zvyky", "q": "Kam si píšeš důležité věci?", "g": "Kam si {N} píše důležité věci?", "o": ["Do telefonu", "Do diáře", "Na papírky", "Nikam, stačí hlava"]},
    {"id": "p34", "t": "p", "c": "zvyky", "q": "Čím si krátíš čekání ve frontě?", "g": "Čím si {N} krátí čekání ve frontě?", "o": ["Mobilem", "Povídáním", "Pozorováním lidí", "Sněním"]},
    {"id": "p35", "t": "p", "c": "zvyky", "q": "Čím nejčastěji končí tvoje telefonáty?", "g": "Čím {N} nejčastěji končí telefonáty?", "o": ["„Tak ahoj“", "„Pa pa“", "„Měj se“", "„Tak jo, tak jo“"]},
    {"id": "p36", "t": "p", "c": "zvyky", "q": "Čeho máš v telefonu nejvíc?", "g": "Čeho má {N} v telefonu nejvíc?", "o": ["Fotek", "Nepřečtených zpráv", "Aplikací", "Otevřených záložek"]},
    {"id": "p37", "t": "p", "c": "zvyky", "q": "Jak nejradši nakupuješ?", "g": "Jak {N} nejradši nakupuje?", "o": ["Podle seznamu", "Podle chuti", "Rychle a pryč", "Přes internet"]},
    {"id": "p38", "t": "p", "c": "zvyky", "q": "Co tě ráno nejspíš vytáhne z postele?", "g": "Co {G} ráno nejspíš vytáhne z postele?", "o": ["Vůně snídaně", "Hudba", "Missi", "Jedině budík"]},
    {"id": "p39", "t": "p", "c": "zvyky", "q": "Jaké počasí ti nejvíc sedí?", "g": "Jaké počasí {D} nejvíc sedí?", "o": ["Slunce a horko", "Jarní vánek", "Podzimní mlha", "Sníh a mráz"]},
    {"id": "p40", "t": "p", "c": "zvyky", "q": "Které roční období máš nejradši?", "g": "Které roční období má {N} nejradši?", "o": ["Jaro", "Léto", "Podzim", "Zimu"]},
    {"id": "p41", "t": "p", "c": "sny", "q": "Co by ses chtěl{|a} naučit přes noc?", "g": "Co by se {N} chtěl{|a} naučit přes noc?", "o": ["Nový jazyk", "Hrát na nástroj", "Skvěle vařit", "Tančit"]},
    {"id": "p42", "t": "p", "c": "sny", "q": "Kterou superschopnost bys bral{|a}?", "g": "Kterou superschopnost by bral{|a} {N}?", "o": ["Létání", "Neviditelnost", "Čtení myšlenek", "Cestování v čase"]},
    {"id": "p43", "t": "p", "c": "sny", "q": "Kde bys chtěl{|a} jednou bydlet?", "g": "Kde by {N} chtěl{|a} jednou bydlet?", "o": ["Ve městě", "Na vesnici", "U lesa", "U vody"]},
    {"id": "p44", "t": "p", "c": "sny", "q": "Do které doby by ses na den podíval{|a}?", "g": "Do které doby by se {N} na den podíval{|a}?", "o": ["Do pravěku", "Do středověku", "Do první republiky", "Do budoucnosti"]},
    {"id": "p45", "t": "p", "c": "sny", "q": "Jaký podnik by sis otevřel{|a}?", "g": "Jaký podnik by si otevřel{|a} {N}?", "o": ["Kavárnu", "Knihkupectví", "Penzion", "Sportovní klub"]},
    {"id": "p46", "t": "p", "c": "sny", "q": "Co bys podnikl{|a} s celým měsícem volna?", "g": "Co by {N} podnikl{|a} s celým měsícem volna?", "o": ["Velkou cestu", "Nový koníček", "Přestavbu doma", "Vůbec nic"]},
    {"id": "p47", "t": "p", "c": "sny", "q": "Co z pohádky bys chtěl{|a} mít doma?", "g": "Co z pohádky by {N} chtěl{|a} mít doma?", "o": ["Létající koberec", "Kouzelnou hůlku", "Stolečku, prostři se", "Mluvící zvíře"]},
    {"id": "p48", "t": "p", "c": "sny", "q": "Co bys chtěl{|a} jednou zažít?", "g": "Co by {N} chtěl{|a} jednou zažít?", "o": ["Polární záři", "Safari", "Let balonem", "Potápění u útesu"]},
    {"id": "p49", "t": "p", "c": "sny", "q": "Jaký žánr by měl film o tvém životě?", "g": "Jaký žánr by měl film, ve kterém hraje hlavní roli {N}?", "o": ["Komedie", "Romantika", "Dobrodružství", "Rodinný film"]},
    {"id": "p50", "t": "p", "c": "missi", "q": "Co máš na Missi nejradši?", "g": "Co má {N} na Missi nejradši?", "o": ["Její uši", "Její pohled", "Její radost u dveří", "Její společnost na gauči"]},
    {"id": "p51", "t": "p", "c": "missi", "q": "Kdyby Missi uměla mluvit, na co by ses zeptal{|a} první?", "g": "Kdyby Missi uměla mluvit, na co by se první zeptal{|a} {N}?", "o": ["Co by chtěla k večeři", "Co se jí zdá", "Co si myslí o jiných psech", "Co říká na nás dva"]},
    {"id": "p52", "t": "p", "c": "missi", "q": "Co s Missi děláš nejradši?", "g": "Co {N} s Missi dělá nejradši?", "o": ["Chodit ven", "Hrát si", "Mazlit se", "Učit ji nové věci"]},
    {"id": "p53", "t": "p", "c": "missi", "q": "Čím by podle tebe byla Missi, kdyby chodila do práce?", "g": "Čím by podle {G} byla Missi, kdyby chodila do práce?", "o": ["Ředitelkou", "Detektivkou", "Učitelkou", "Ochutnávačkou"]},
    {"id": "p54", "t": "p", "c": "missi", "q": "Co podle tebe dělá Missi, když je sama doma?", "g": "Co podle {G} dělá Missi, když je sama doma?", "o": ["Spí", "Hlídá", "Čeká u dveří", "Plánuje, že to tu převezme"]},
    {"id": "p55", "t": "p", "c": "my", "q": "Které společné vzpomínky máš nejradši?", "g": "Které společné vzpomínky má {N} nejradši?", "o": ["Z cest", "Z obyčejných večerů doma", "Z oslav", "Z trapasů, kterým se dnes smějeme"]},
    {"id": "p56", "t": "p", "c": "my", "q": "Čím ti {oN} udělá největší radost?", "g": "Čím {D} uděláš největší radost?", "o": ["Dobrým jídlem", "Milou zprávou", "Společným časem", "Malým překvapením"]},
    {"id": "p57", "t": "p", "c": "my", "q": "Jaké rande by sis vybral{|a}?", "g": "Jaké rande by si vybral{|a} {N}?", "o": ["Večeři ve městě", "Dlouhou procházku", "Kino", "Vaření doma"]},
    {"id": "p58", "t": "p", "c": "my", "q": "Co je podle tebe naše nejlepší společná disciplína?", "g": "Co je podle {G} naše nejlepší společná disciplína?", "o": ["Válení na gauči", "Procházky", "Dobré jídlo", "Smích"]},
    {"id": "p59", "t": "p", "c": "my", "q": "Jaký dárek tě potěší nejvíc?", "g": "Jaký dárek {G} potěší nejvíc?", "o": ["Zážitek", "Něco vlastnoručního", "Praktická věc", "Něco k jídlu"]},
    {"id": "p60", "t": "p", "c": "my", "q": "Na co budeš za třicet let vzpomínat nejradši?", "g": "Na co bude {N} za třicet let vzpomínat nejradši?", "o": ["Na náš smích", "Na naše cesty", "Na obyčejné dny", "Na úplné začátky"]},
    {"id": "p61", "t": "p", "c": "my", "q": "Kdy se s {oI} nejvíc nasměješ?", "g": "Kdy se s tebou {N} nejvíc nasměje?", "o": ["U jídla", "V autě", "Před spaním", "U filmu"]},
    {"id": "p62", "t": "p", "c": "my", "q": "Co bys chtěl{|a} s {oI} vyzkoušet?", "g": "Co by s tebou {N} chtěl{|a} vyzkoušet?", "o": ["Taneční", "Kurz vaření", "Keramiku", "Únikovku"]},
    {"id": "p63", "t": "p", "c": "zabava", "q": "Na jaký film máš večer nejčastěji chuť?", "g": "Na jaký film má {N} večer nejčastěji chuť?", "o": ["Na komedii", "Na romantiku", "Na napínavý", "Na animovaný"]},
    {"id": "p64", "t": "p", "c": "zabava", "q": "Co si nejradši pouštíš v autě?", "g": "Co si {N} nejradši pouští v autě?", "o": ["Rádio", "Vlastní playlist", "Podcast", "Nic, radši povídání"]},
    {"id": "p65", "t": "p", "c": "zabava", "q": "Jaké hry tě baví nejvíc?", "g": "Jaké hry {G} baví nejvíc?", "o": ["Kvízy", "Karetní", "Strategické", "Pohybové"]},
    {"id": "p66", "t": "p", "c": "zabava", "q": "Kde je ti na koncertě nejlíp?", "g": "Kde je {D} na koncertě nejlíp?", "o": ["V první řadě", "Uprostřed davu", "Někde vzadu", "U stánku s jídlem"]},
    {"id": "p67", "t": "p", "c": "zabava", "q": "Jak slavíš výhru ve hře?", "g": "Jak {N} slaví výhru ve hře?", "o": ["Tanečkem", "Skromným úsměvem", "Škádlením soupeře", "Návrhem na odvetu"]},
    {"id": "p68", "t": "p", "c": "zabava", "q": "S kým bys {šel|šla} na kafe?", "g": "S kým by {N} {šel|šla} na kafe?", "o": ["S filmovým hrdinou", "Se slavným sportovcem", "S někým z historie", "Se svým mladším já"]},
    {"id": "p69", "t": "p", "c": "zabava", "q": "Jak se nejradši díváš na seriál?", "g": "Jak se {N} nejradši dívá na seriál?", "o": ["Po jednom dílu", "Celou sérii naráz", "Jen tak k jídlu", "Popáté na ten oblíbený"]},
    {"id": "p70", "t": "p", "c": "zabava", "q": "Co tě ve škole bavilo nejvíc?", "g": "Co {G} ve škole bavilo nejvíc?", "o": ["Tělocvik", "Výtvarka nebo hudebka", "Jazyky", "Počty a přírodní vědy"]},
    {"id": "p71", "t": "p", "c": "nalada", "q": "Co ti nejrychleji zvedne náladu?", "g": "Co {D} nejrychleji zvedne náladu?", "o": ["Dobré jídlo", "Hudba", "Pohyb", "Pořádný smích"]},
    {"id": "p72", "t": "p", "c": "nalada", "q": "Podle čeho se pozná, že máš skvělou náladu?", "g": "Podle čeho se pozná, že má {N} skvělou náladu?", "o": ["Podle zpěvu", "Podle vtípků", "Podle úsměvu", "Podle energie"]},
    {"id": "p73", "t": "p", "c": "nalada", "q": "Co tě v dětství bavilo nejvíc?", "g": "Co {G} v dětství bavilo nejvíc?", "o": ["Lítání venku", "Stavění a tvoření", "Knížky a pohádky", "Hry s kamarády"]},
    {"id": "p74", "t": "p", "c": "nalada", "q": "Kdy máš nejvíc energie?", "g": "Kdy má {N} nejvíc energie?", "o": ["Ráno", "Po obědě", "Večer", "V noci"]},
    {"id": "p75", "t": "p", "c": "nalada", "q": "Která vůně je ti nejmilejší?", "g": "Která vůně je {D} nejmilejší?", "o": ["Čerstvé pečivo", "Káva", "Posekaná tráva", "Les po dešti"]},
    {"id": "t01", "t": "t", "c": "jidlo", "q": "Když přijde chuť", "o": ["Sladké", "Slané"]},
    {"id": "t02", "t": "t", "c": "jidlo", "q": "K pití", "o": ["Káva", "Čaj"]},
    {"id": "t03", "t": "t", "c": "jidlo", "q": "K večeři", "o": ["Uvařit doma", "Jít do restaurace"]},
    {"id": "t04", "t": "t", "c": "jidlo", "q": "Jídelní lístek", "o": ["Osvědčená klasika", "Něco úplně nového"]},
    {"id": "t05", "t": "t", "c": "jidlo", "q": "K filmu", "o": ["Popcorn", "Brambůrky"]},
    {"id": "t06", "t": "t", "c": "jidlo", "q": "Na čerstvý chleba", "o": ["Máslo a sůl", "Máslo a med"]},
    {"id": "t07", "t": "t", "c": "jidlo", "q": "Na grilu", "o": ["Maso", "Sýr a zelenina"]},
    {"id": "t08", "t": "t", "c": "jidlo", "q": "Čokoláda", "o": ["Hořká", "Mléčná"]},
    {"id": "t09", "t": "t", "c": "jidlo", "q": "Palačinky", "o": ["S marmeládou", "S čokoládou"]},
    {"id": "t10", "t": "t", "c": "jidlo", "q": "Z cukrárny", "o": ["Větrník", "Věneček"]},
    {"id": "t11", "t": "t", "c": "cesty", "q": "Dovolená", "o": ["Moře", "Hory"]},
    {"id": "t12", "t": "t", "c": "cesty", "q": "Na cestách", "o": ["Přesný plán", "Kam nás vítr zavane"]},
    {"id": "t13", "t": "t", "c": "cesty", "q": "V novém městě", "o": ["Muzeum", "Bloudění uličkami"]},
    {"id": "t14", "t": "t", "c": "cesty", "q": "Výlet po Česku", "o": ["Hrad", "Rozhledna"]},
    {"id": "t15", "t": "t", "c": "cesty", "q": "Letní koupání", "o": ["Koupaliště", "Rybník"]},
    {"id": "t16", "t": "t", "c": "cesty", "q": "Nocleh na cestě", "o": ["Stan", "Hotel"]},
    {"id": "t17", "t": "t", "c": "cesty", "q": "V autě", "o": ["Řídit", "Vybírat hudbu"]},
    {"id": "t18", "t": "t", "c": "cesty", "q": "Volné odpoledne", "o": ["Na kole", "Pěšky"]},
    {"id": "t19", "t": "t", "c": "cesty", "q": "Když plánujeme dovolenou", "o": ["Jedna dlouhá", "Víc krátkých"]},
    {"id": "t20", "t": "t", "c": "doma", "q": "Na spaní", "o": ["Otevřené okno", "Zavřené okno"]},
    {"id": "t21", "t": "t", "c": "doma", "q": "Ve dvou na gauči", "o": ["Jedna velká deka", "Každý svoji"]},
    {"id": "t22", "t": "t", "c": "doma", "q": "Po dlouhém dni", "o": ["Vana", "Sprcha"]},
    {"id": "t23", "t": "t", "c": "doma", "q": "Večerní světlo", "o": ["Svíčky", "Lampička"]},
    {"id": "t24", "t": "t", "c": "doma", "q": "Místo v posteli", "o": ["U zdi", "Na kraji"]},
    {"id": "t25", "t": "t", "c": "doma", "q": "Polštář", "o": ["Měkký", "Pevný"]},
    {"id": "t26", "t": "t", "c": "zvyky", "q": "Když zazvoní budík", "o": ["Vstát hned", "Ještě pět minut"]},
    {"id": "t27", "t": "t", "c": "zvyky", "q": "Denní režim", "o": ["Ranní ptáče", "Noční sova"]},
    {"id": "t28", "t": "t", "c": "zvyky", "q": "Když je co říct", "o": ["Napsat zprávu", "Zavolat"]},
    {"id": "t29", "t": "t", "c": "zvyky", "q": "Na nohy", "o": ["Tenisky", "Pantofle"]},
    {"id": "t30", "t": "t", "c": "zvyky", "q": "Do třetího patra", "o": ["Výtah", "Schody"]},
    {"id": "t31", "t": "t", "c": "zvyky", "q": "S foťákem", "o": ["Fotit", "Být na fotce"]},
    {"id": "t32", "t": "t", "c": "zvyky", "q": "Na poznámky", "o": ["Papír", "Telefon"]},
    {"id": "t33", "t": "t", "c": "zvyky", "q": "Na schůzku", "o": ["Dorazit dřív", "Dorazit přesně"]},
    {"id": "t34", "t": "t", "c": "zabava", "q": "Večer u obrazovky", "o": ["Film", "Seriál"]},
    {"id": "t35", "t": "t", "c": "zabava", "q": "Volná chvilka", "o": ["Kniha", "Hra"]},
    {"id": "t36", "t": "t", "c": "zabava", "q": "Oslava", "o": ["Velká a hlučná", "Pár blízkých lidí"]},
    {"id": "t37", "t": "t", "c": "zabava", "q": "Do sluchátek", "o": ["Hudba", "Podcast"]},
    {"id": "t38", "t": "t", "c": "zabava", "q": "U filmu", "o": ["Smát se", "Napínat se"]},
    {"id": "t39", "t": "t", "c": "zabava", "q": "Na nový film", "o": ["Do kina", "Počkat na gauč"]},
    {"id": "t40", "t": "t", "c": "zabava", "q": "Při hře", "o": ["Hrát na výhru", "Hrát pro zábavu"]},
    {"id": "t41", "t": "t", "c": "zabava", "q": "Zasněžený den", "o": ["Sáňky", "Čaj u okna"]},
    {"id": "t42", "t": "t", "c": "sny", "q": "Proměnit se na jeden den", "o": ["V kočku", "V ptáka"]},
    {"id": "t43", "t": "t", "c": "sny", "q": "Stroj času", "o": ["Do minulosti", "Do budoucnosti"]},
    {"id": "t44", "t": "t", "c": "sny", "q": "Vysněný výhled", "o": ["Na les", "Na moře"]},
    {"id": "t45", "t": "t", "c": "sny", "q": "K domu snů", "o": ["Velká zahrada", "Velká terasa"]},
    {"id": "t46", "t": "t", "c": "missi", "q": "Procházka s Missi", "o": ["Známá trasa", "Neprozkoumaná cesta"]},
    {"id": "t47", "t": "t", "c": "missi", "q": "Missi na gauči", "o": ["Vždycky vítaná", "Jen na pozvání"]},
    {"id": "t48", "t": "t", "c": "missi", "q": "Parťák pro Missi", "o": ["Druhý pes", "Kočka"]},
    {"id": "t49", "t": "t", "c": "my", "q": "Společný večer", "o": ["Vyrazit ven", "Zůstat doma"]},
    {"id": "t50", "t": "t", "c": "my", "q": "Překvapení", "o": ["Připravit ho", "Dostat ho"]},
    {"id": "t51", "t": "t", "c": "my", "q": "Výročí", "o": ["Oslavit ve velkém", "Klid jen ve dvou"]},
    {"id": "t52", "t": "t", "c": "my", "q": "Milý vzkaz", "o": ["Lísteček na lednici", "Zpráva do telefonu"]},
    {"id": "t53", "t": "t", "c": "nalada", "q": "Po náročném dni", "o": ["Vypovídat se", "Chvíli mlčet"]},
    {"id": "t54", "t": "t", "c": "nalada", "q": "Když svítí slunce", "o": ["Hned ven", "Číst si ve stínu"]},
    {"id": "s01", "t": "s", "c": "jidlo", "q": "Jak zvládáš pálivé jídlo?", "g": "Jak {N} zvládá pálivé jídlo?", "o": ["vůbec", "čím ostřejší, tím lepší"]},
    {"id": "s02", "t": "s", "c": "jidlo", "q": "Jak rád{|a} ochutnáváš neznámá jídla?", "g": "Jak rád{|a} {N} ochutnává neznámá jídla?", "o": ["radši jistotu", "hned a všechno"]},
    {"id": "s03", "t": "s", "c": "jidlo", "q": "Jak moc tě baví vaření?", "g": "Jak moc {G} baví vaření?", "o": ["radši jen jíst", "hodiny u plotny"]},
    {"id": "s04", "t": "s", "c": "jidlo", "q": "Jak těžko se dělíš o poslední kousek dortu?", "g": "Jak těžko se {N} dělí o poslední kousek dortu?", "o": ["úplně lehce", "je to drama"]},
    {"id": "s05", "t": "s", "c": "jidlo", "q": "Jak důležitá je pro tebe snídaně?", "g": "Jak důležitá je pro {G} snídaně?", "o": ["klidně bez ní", "bez ní ani krok"]},
    {"id": "s06", "t": "s", "c": "cesty", "q": "S jakým předstihem balíš na dovolenou?", "g": "S jakým předstihem balí {N} na dovolenou?", "o": ["pět minut předem", "týden předem"]},
    {"id": "s07", "t": "s", "c": "cesty", "q": "Jak se ti líbí spaní pod stanem?", "g": "Jak se {D} líbí spaní pod stanem?", "o": ["radši postel", "klidně celé léto"]},
    {"id": "s08", "t": "s", "c": "cesty", "q": "Jak dobře se vyznáš v mapě?", "g": "Jak dobře se {N} vyzná v mapě?", "o": ["kde to jsme", "živá navigace"]},
    {"id": "s09", "t": "s", "c": "cesty", "q": "Jak moc tě láká skok padákem?", "g": "Jak moc {G} láká skok padákem?", "o": ["ani náhodou", "klidně zítra"]},
    {"id": "s10", "t": "s", "c": "cesty", "q": "Jak rád{|a} létáš letadlem?", "g": "Jak rád{|a} {N} létá letadlem?", "o": ["radši po zemi", "nejradši u okýnka"]},
    {"id": "s11", "t": "s", "c": "cesty", "q": "Jak podrobný plán potřebuješ na dovolenou?", "g": "Jak podrobný plán potřebuje {N} na dovolenou?", "o": ["žádný", "po hodinách"]},
    {"id": "s12", "t": "s", "c": "doma", "q": "Jak moc ti záleží na ustlané posteli?", "g": "Jak moc {D} záleží na ustlané posteli?", "o": ["vůbec", "každé ráno"]},
    {"id": "s13", "t": "s", "c": "doma", "q": "Jak si věříš s vrtačkou v ruce?", "g": "Jak si {N} věří s vrtačkou v ruce?", "o": ["radši ne", "mistrovská třída"]},
    {"id": "s14", "t": "s", "c": "doma", "q": "Jak se u tebe daří kytkám?", "g": "Jak se u {G} daří kytkám?", "o": ["prosí o pomoc", "jako v džungli"]},
    {"id": "s15", "t": "s", "c": "doma", "q": "Jak moc potřebuješ ke spaní tmu?", "g": "Jak moc {N} potřebuje ke spaní tmu?", "o": ["vůbec", "ani škvírka světla"]},
    {"id": "s16", "t": "s", "c": "doma", "q": "Kolik polštářů je podle tebe akorát?", "g": "Kolik polštářů je podle {G} akorát?", "o": ["jeden stačí", "celé hnízdo"]},
    {"id": "s17", "t": "s", "c": "doma", "q": "Jak rychle se ráno probereš?", "g": "Jak rychle se {N} ráno probere?", "o": ["až po obědě", "okamžitě"]},
    {"id": "s18", "t": "s", "c": "zvyky", "q": "Jak to máš s dochvilností?", "g": "Jak to má {N} s dochvilností?", "o": ["volnější pojetí", "na vteřinu přesně"]},
    {"id": "s19", "t": "s", "c": "zvyky", "q": "Jak často si zpíváš ve sprše?", "g": "Jak často si {N} zpívá ve sprše?", "o": ["nikdy", "pokaždé"]},
    {"id": "s20", "t": "s", "c": "zvyky", "q": "Jak dlouho vydržíš bez telefonu?", "g": "Jak dlouho {N} vydrží bez telefonu?", "o": ["ani chvilku", "klidně týden"]},
    {"id": "s21", "t": "s", "c": "zvyky", "q": "Jak rychle si vybereš v restauraci?", "g": "Jak rychle si {N} vybere v restauraci?", "o": ["věčnost", "na první pohled"]},
    {"id": "s22", "t": "s", "c": "zvyky", "q": "Jak často si povídáš pro sebe?", "g": "Jak často si {N} povídá pro sebe?", "o": ["nikdy", "v jednom kuse"]},
    {"id": "s23", "t": "s", "c": "zvyky", "q": "Jak moc věříš na znamení?", "g": "Jak moc {N} věří na znamení?", "o": ["vůbec", "úplně"]},
    {"id": "s24", "t": "s", "c": "zvyky", "q": "Jak dobře si pamatuješ jména?", "g": "Jak dobře si {N} pamatuje jména?", "o": ["hned jsou pryč", "na věky"]},
    {"id": "s25", "t": "s", "c": "zvyky", "q": "Jaký pořádek máš v telefonu?", "g": "Jaký pořádek má {N} v telefonu?", "o": ["divočina", "jako v muzeu"]},
    {"id": "s26", "t": "s", "c": "zabava", "q": "Jak ti jde tanec?", "g": "Jak {D} jde tanec?", "o": ["dvě levé nohy", "hvězda parketu"]},
    {"id": "s27", "t": "s", "c": "zabava", "q": "Jak ti jde zpěv?", "g": "Jak {D} jde zpěv?", "o": ["radši potichu", "rovnou na pódium"]},
    {"id": "s28", "t": "s", "c": "zabava", "q": "Jak moc prožíváš filmy?", "g": "Jak moc {N} prožívá filmy?", "o": ["v klidu", "slzy i potlesk"]},
    {"id": "s29", "t": "s", "c": "zabava", "q": "Jak neseš prohru ve hře?", "g": "Jak {N} nese prohru ve hře?", "o": ["úplně v pohodě", "chce to odvetu"]},
    {"id": "s30", "t": "s", "c": "zabava", "q": "Jak moc tě baví hádanky a kvízy?", "g": "Jak moc {G} baví hádanky a kvízy?", "o": ["vůbec", "pořád další"]},
    {"id": "s31", "t": "s", "c": "zabava", "q": "Jak ti jde vyprávění vtipů?", "g": "Jak {D} jde vyprávění vtipů?", "o": ["pointa uteče", "všichni se smějí"]},
    {"id": "s32", "t": "s", "c": "zabava", "q": "Jak dobře udržíš překvapení v tajnosti?", "g": "Jak dobře {N} udrží překvapení v tajnosti?", "o": ["hned je venku", "jako hrob"]},
    {"id": "s33", "t": "s", "c": "zabava", "q": "Jak moc tě láká karaoke?", "g": "Jak moc {G} láká karaoke?", "o": ["ani omylem", "mikrofon sem"]},
    {"id": "s34", "t": "s", "c": "zabava", "q": "Jak moc prožíváš sport v televizi?", "g": "Jak moc {N} prožívá sport v televizi?", "o": ["vůbec", "fandění na celý dům"]},
    {"id": "s35", "t": "s", "c": "zabava", "q": "Jak moc tě i dnes baví pohádky?", "g": "Jak moc {G} i dnes baví pohádky?", "o": ["už vůbec", "pořád stejně"]},
    {"id": "s36", "t": "s", "c": "sny", "q": "Jak moc tě láká život u moře?", "g": "Jak moc {G} láká život u moře?", "o": ["stačí dovolená", "stěhování hned"]},
    {"id": "s37", "t": "s", "c": "sny", "q": "Jak moc tě láká vlastní zahrada?", "g": "Jak moc {G} láká vlastní zahrada?", "o": ["stačí truhlík", "samý záhon"]},
    {"id": "s38", "t": "s", "c": "sny", "q": "Jak často sníš s otevřenýma očima?", "g": "Jak často {N} sní s otevřenýma očima?", "o": ["málokdy", "skoro pořád"]},
    {"id": "s39", "t": "s", "c": "sny", "q": "Jak moc by ses chtěl{|a} podívat do vesmíru?", "g": "Jak moc by se {N} chtěl{|a} podívat do vesmíru?", "o": ["radši na zemi", "první raketou"]},
    {"id": "s40", "t": "s", "c": "missi", "q": "Jak dobře ti Missi rozumí?", "g": "Jak dobře {D} Missi rozumí?", "o": ["dělá, že neslyší", "každé slovo"]},
    {"id": "s41", "t": "s", "c": "missi", "q": "Jak těžko odoláváš psím očím u stolu?", "g": "Jak těžko {N} odolává psím očím u stolu?", "o": ["úplně lehce", "marný boj"]},
    {"id": "s42", "t": "s", "c": "missi", "q": "Jak se ti chce s Missi ven, když prší?", "g": "Jak se {D} chce s Missi ven, když prší?", "o": ["ani trochu", "déšť je jen voda"]},
    {"id": "s43", "t": "s", "c": "my", "q": "Jak romantick{ý|á} jsi?", "g": "Jak romantick{ý|á} je {N}?", "o": ["spíš prakticky", "jako z filmu"]},
    {"id": "s44", "t": "s", "c": "my", "q": "Jak rád{|a} máš překvapení?", "g": "Jak rád{|a} má {N} překvapení?", "o": ["radši vědět předem", "čím větší, tím lepší"]},
    {"id": "s45", "t": "s", "c": "my", "q": "Jak důležité je pro tebe objetí na dobrou noc?", "g": "Jak důležité je pro {G} objetí na dobrou noc?", "o": ["milý bonus", "povinná výbava"]},
    {"id": "s46", "t": "s", "c": "my", "q": "Jak snadno poznáš, na co {oN} myslí?", "g": "Jak snadno {N} pozná, na co myslíš?", "o": ["úplná záhada", "čtení myšlenek"]},
    {"id": "s47", "t": "s", "c": "nalada", "q": "Kolik je v tobě optimismu?", "g": "Kolik je v {I} optimismu?", "o": ["deštník pro jistotu", "slunce i v noci"]},
    {"id": "s48", "t": "s", "c": "nalada", "q": "Jak snadno tě něco dojme?", "g": "Jak snadno {G} něco dojme?", "o": ["málokdy", "stačí reklama"]},
    {"id": "s49", "t": "s", "c": "nalada", "q": "Kolik v tobě zůstalo dítěte?", "g": "Kolik v {I} zůstalo dítěte?", "o": ["trošku", "skoro všechno"]},
    {"id": "s50", "t": "s", "c": "nalada", "q": "Jak moc máš rád{|a} velkou společnost?", "g": "Jak moc má {N} rád{|a} velkou společnost?", "o": ["radši klid", "čím víc lidí, tím líp"]},
    {"id": "o01", "t": "o", "c": "jidlo", "q": "Nedělní oběd", "o": ["Svíčková", "Řízek", "Pečené kuře"]},
    {"id": "o02", "t": "o", "c": "jidlo", "q": "Něco sladkého", "o": ["Dort", "Zmrzlina", "Čokoláda"]},
    {"id": "o03", "t": "o", "c": "jidlo", "q": "Letní ovoce", "o": ["Jahody", "Meloun", "Třešně"]},
    {"id": "o04", "t": "o", "c": "jidlo", "q": "Rychlá večeře", "o": ["Těstoviny", "Pizza", "Obložený chleba"]},
    {"id": "o05", "t": "o", "c": "jidlo", "q": "Ze stánku", "o": ["Párek v rohlíku", "Langoš", "Hranolky"]},
    {"id": "o06", "t": "o", "c": "jidlo", "q": "Ke kávě", "o": ["Koláč", "Croissant", "Sušenka"]},
    {"id": "o07", "t": "o", "c": "jidlo", "q": "Sladký oběd", "o": ["Palačinky", "Lívance", "Ovocné knedlíky"]},
    {"id": "o08", "t": "o", "c": "jidlo", "q": "Sýry", "o": ["Eidam", "Hermelín", "Parmazán"]},
    {"id": "o09", "t": "o", "c": "cesty", "q": "Na jih", "o": ["Itálie", "Řecko", "Španělsko"]},
    {"id": "o10", "t": "o", "c": "cesty", "q": "Na sever", "o": ["Norsko", "Island", "Skotsko"]},
    {"id": "o11", "t": "o", "c": "cesty", "q": "Velkoměsta", "o": ["Paříž", "Londýn", "New York"]},
    {"id": "o12", "t": "o", "c": "cesty", "q": "České hory", "o": ["Krkonoše", "Šumava", "Jeseníky"]},
    {"id": "o13", "t": "o", "c": "cesty", "q": "Prodloužený víkend", "o": ["Wellness", "Turistika", "Památky"]},
    {"id": "o14", "t": "o", "c": "cesty", "q": "Co fotit na cestách", "o": ["Krajinu", "Jídlo", "Nás dva"]},
    {"id": "o15", "t": "o", "c": "cesty", "q": "Po městě", "o": ["Pěšky", "Tramvají", "Na kole"]},
    {"id": "o16", "t": "o", "c": "cesty", "q": "Zastávka na výletě", "o": ["Zřícenina", "Cukrárna", "Vyhlídka"]},
    {"id": "o17", "t": "o", "c": "doma", "q": "Večer doma", "o": ["Film", "Hra", "Povídání"]},
    {"id": "o18", "t": "o", "c": "doma", "q": "Která práce vadí nejmíň", "o": ["Vysávání", "Nádobí", "Skládání prádla"]},
    {"id": "o19", "t": "o", "c": "doma", "q": "Do obýváku", "o": ["Velký gauč", "Velká televize", "Velká knihovna"]},
    {"id": "o20", "t": "o", "c": "doma", "q": "Vánoční přípravy", "o": ["Pečení", "Zdobení", "Balení dárků"]},
    {"id": "o21", "t": "o", "c": "doma", "q": "Nedělní ráno", "o": ["Dlouhé spaní", "Velká snídaně", "Procházka"]},
    {"id": "o22", "t": "o", "c": "zvyky", "q": "Období bez sněhu", "o": ["Jaro", "Léto", "Podzim"]},
    {"id": "o23", "t": "o", "c": "zvyky", "q": "Části dne", "o": ["Ráno", "Odpoledne", "Večer"]},
    {"id": "o24", "t": "o", "c": "zvyky", "q": "Dny v týdnu", "o": ["Pátek", "Sobota", "Neděle"]},
    {"id": "o25", "t": "o", "c": "zvyky", "q": "Nejlepší dobíjení baterek", "o": ["Spánek", "Pohyb", "Čas s lidmi"]},
    {"id": "o26", "t": "o", "c": "zvyky", "q": "Bez čeho se den neobejde", "o": ["Káva nebo čaj", "Hudba", "Telefon"]},
    {"id": "o27", "t": "o", "c": "zabava", "q": "Filmový večer", "o": ["Komedie", "Fantasy", "Detektivka"]},
    {"id": "o28", "t": "o", "c": "zabava", "q": "Sportovní den", "o": ["Plavání", "Kolo", "Míčové hry"]},
    {"id": "o29", "t": "o", "c": "zabava", "q": "Zimní radovánky", "o": ["Brusle", "Lyže", "Sáňky"]},
    {"id": "o30", "t": "o", "c": "zabava", "q": "Večer ve městě", "o": ["Kino", "Divadlo", "Koncert"]},
    {"id": "o31", "t": "o", "c": "zabava", "q": "Na pouti", "o": ["Horská dráha", "Ruské kolo", "Střelnice"]},
    {"id": "o32", "t": "o", "c": "zabava", "q": "Hry u stolu", "o": ["Karty", "Kostky", "Kvíz"]},
    {"id": "o33", "t": "o", "c": "zabava", "q": "Tvoření", "o": ["Malování", "Focení", "Vyrábění rukama"]},
    {"id": "o34", "t": "o", "c": "sny", "q": "Superschopnosti", "o": ["Létat", "Zastavit čas", "Rozumět zvířatům"]},
    {"id": "o35", "t": "o", "c": "sny", "q": "Do domu snů", "o": ["Bazén", "Krb", "Zimní zahrada"]},
    {"id": "o36", "t": "o", "c": "sny", "q": "Velké dobrodružství", "o": ["Cesta kolem světa", "Rok u moře", "Vlastní podnik"]},
    {"id": "o37", "t": "o", "c": "missi", "q": "Nejlepší chvíle s Missi", "o": ["Procházka", "Mazlení", "Hra s míčkem"]},
    {"id": "o38", "t": "o", "c": "missi", "q": "Kam vzít Missi", "o": ["Do lesa", "K vodě", "Na louku"]},
    {"id": "o39", "t": "o", "c": "my", "q": "Co dělá rande randem", "o": ["Dobré jídlo", "Smích", "Čas jen pro nás"]},
    {"id": "o40", "t": "o", "c": "my", "q": "Drobnosti, které potěší", "o": ["Objetí", "Pochvala", "Uvařený čaj"]},
    {"id": "o41", "t": "o", "c": "my", "q": "Dárky", "o": ["Zážitek", "Překvapení", "Něco vlastnoručního"]},
    {"id": "o42", "t": "o", "c": "nalada", "q": "Co zvedne náladu", "o": ["Slunce", "Písnička", "Dobré jídlo"]},
    {"id": "o43", "t": "o", "c": "nalada", "q": "Dětské radosti", "o": ["Skákání do louží", "Pouštění draka", "Stavění bunkru"]},
    {"id": "k01", "t": "k", "c": "cesty", "q": "zabloudí i s navigací"},
    {"id": "k02", "t": "k", "c": "cesty", "q": "zapomene doma něco důležitého"},
    {"id": "k03", "t": "k", "c": "cesty", "q": "prospí celou cestu autem"},
    {"id": "k04", "t": "k", "c": "cesty", "q": "se zeptá cizího člověka na cestu"},
    {"id": "k05", "t": "k", "c": "cesty", "q": "naplánuje výlet do posledního detailu"},
    {"id": "k06", "t": "k", "c": "cesty", "q": "skočí první do studené vody"},
    {"id": "k07", "t": "k", "c": "cesty", "q": "vydrží týden na pustém ostrově"},
    {"id": "k08", "t": "k", "c": "cesty", "q": "přiveze z výletu nejvíc fotek"},
    {"id": "k09", "t": "k", "c": "jidlo", "q": "sní poslední kousek čokolády"},
    {"id": "k10", "t": "k", "c": "jidlo", "q": "vymyslí večeři z prázdné lednice"},
    {"id": "k11", "t": "k", "c": "jidlo", "q": "ochutná v cizině něco hodně divného"},
    {"id": "k12", "t": "k", "c": "jidlo", "q": "si dá dezert, i když už nemůže"},
    {"id": "k13", "t": "k", "c": "jidlo", "q": "spálí topinky"},
    {"id": "k14", "t": "k", "c": "jidlo", "q": "ujídá druhému z talíře"},
    {"id": "k15", "t": "k", "c": "jidlo", "q": "vyhraje soutěž ve vaření"},
    {"id": "k16", "t": "k", "c": "doma", "q": "usne u filmu"},
    {"id": "k17", "t": "k", "c": "doma", "q": "si v noci přivlastní celou deku"},
    {"id": "k18", "t": "k", "c": "doma", "q": "opraví, co se doma rozbije"},
    {"id": "k19", "t": "k", "c": "doma", "q": "vynese pavouka ven ve skleničce"},
    {"id": "k20", "t": "k", "c": "doma", "q": "najde věc, kterou ten druhý hledá"},
    {"id": "k21", "t": "k", "c": "doma", "q": "začne o půlnoci přerovnávat skříň"},
    {"id": "k22", "t": "k", "c": "doma", "q": "přinese domů další hrníček"},
    {"id": "k23", "t": "k", "c": "doma", "q": "nezapomene zalít kytky"},
    {"id": "k24", "t": "k", "c": "zvyky", "q": "nechá budík zvonit pětkrát za sebou"},
    {"id": "k25", "t": "k", "c": "zvyky", "q": "si zpívá v autě nahlas"},
    {"id": "k26", "t": "k", "c": "zvyky", "q": "stíhá všechno na poslední chvíli"},
    {"id": "k27", "t": "k", "c": "zvyky", "q": "se dá do řeči s cizím psem"},
    {"id": "k28", "t": "k", "c": "zvyky", "q": "odpoví na zprávu jen v duchu"},
    {"id": "k29", "t": "k", "c": "zvyky", "q": "vstane v neděli první"},
    {"id": "k30", "t": "k", "c": "zvyky", "q": "se rozesměje, když se to vůbec nehodí"},
    {"id": "k31", "t": "k", "c": "zvyky", "q": "si pamatuje, kde parkujeme"},
    {"id": "k32", "t": "k", "c": "zvyky", "q": "přečte návod až do konce"},
    {"id": "k33", "t": "k", "c": "zvyky", "q": "najde v kapse něco dávno ztraceného"},
    {"id": "k34", "t": "k", "c": "zabava", "q": "vyhraje, když jde do tuhého"},
    {"id": "k35", "t": "k", "c": "zabava", "q": "omylem prozradí konec filmu"},
    {"id": "k36", "t": "k", "c": "zabava", "q": "si popláče u pohádky"},
    {"id": "k37", "t": "k", "c": "zabava", "q": "roztančí oslavu"},
    {"id": "k38", "t": "k", "c": "zabava", "q": "přemluví toho druhého na ještě jeden díl"},
    {"id": "k39", "t": "k", "c": "zabava", "q": "vymyslí vlastní pravidla hry"},
    {"id": "k40", "t": "k", "c": "zabava", "q": "vyhraje vědomostní kvíz"},
    {"id": "k41", "t": "k", "c": "zabava", "q": "pozná písničku po dvou tónech"},
    {"id": "k42", "t": "k", "c": "zabava", "q": "skončí s mikrofonem v ruce"},
    {"id": "k43", "t": "k", "c": "sny", "q": "se odstěhuje na rok k moři"},
    {"id": "k44", "t": "k", "c": "sny", "q": "jednou napíše knihu"},
    {"id": "k45", "t": "k", "c": "sny", "q": "vynalezne něco užitečného"},
    {"id": "k46", "t": "k", "c": "sny", "q": "nasedne bez váhání do rakety"},
    {"id": "k47", "t": "k", "c": "sny", "q": "přivede domů další zvíře"},
    {"id": "k48", "t": "k", "c": "missi", "q": "podstrčí Missi něco dobrého pod stolem"},
    {"id": "k49", "t": "k", "c": "missi", "q": "mluví na Missi jako na člověka"},
    {"id": "k50", "t": "k", "c": "missi", "q": "přenechá Missi svoje místo na gauči"},
    {"id": "k51", "t": "k", "c": "missi", "q": "vyběhne s Missi i do deště"},
    {"id": "k52", "t": "k", "c": "my", "q": "přichystá tomu druhému překvapení"},
    {"id": "k53", "t": "k", "c": "my", "q": "si pamatuje drobnosti z prvního rande"},
    {"id": "k54", "t": "k", "c": "my", "q": "pošle přes den první zprávu"},
    {"id": "k55", "t": "k", "c": "my", "q": "navrhne společný výlet"},
    {"id": "k56", "t": "k", "c": "my", "q": "se nechá rozmazlovat"},
    {"id": "k57", "t": "k", "c": "my", "q": "rozesměje toho druhého, když nemá svůj den"},
    {"id": "k58", "t": "k", "c": "my", "q": "řekne „mám nápad“ a bude to velké"},
    {"id": "k59", "t": "k", "c": "nalada", "q": "zachová klid, když se něco nepovede"},
    {"id": "k60", "t": "k", "c": "nalada", "q": "se rozplyne nad štěnětem na ulici"},
    {"id": "k61", "t": "k", "c": "nalada", "q": "najde důvod k oslavě v obyčejné úterý"}
  ];
})(typeof window !== 'undefined' ? window : globalThis);

/* My dva — vzhled. Nahoře skóre na světlém, pod ním jeden tmavý švestkový stůl, na kterém leží opravdové karty. Pohyb jen přes transform/opacity. */
(function (G) {
  'use strict';
  var Z = G.TukMYDVA = G.TukMYDVA || {};
  /* vlastní znak hry: dva kruhy, které se překrývají (na rubu karet v krémové) */
  Z.mark = '<svg viewBox="0 0 64 44" aria-hidden="true"><circle cx="23" cy="22" r="17" fill="#FBF5F0" fill-opacity=".34"/><circle cx="41" cy="22" r="17" fill="#FBF5F0" fill-opacity=".34"/><path d="M32 7.6a17 17 0 0 1 0 28.8 17 17 0 0 1 0-28.8z" fill="#E8B23A"/></svg>';
  var CSS = [
    '.md{position:absolute;inset:0;display:flex;flex-direction:column;width:100%;max-width:840px;margin:0 auto;padding:0 10px 9px;font-size:15px;line-height:1.35;box-sizing:border-box;--me:#BE4668;--med:#7E2942;--ac:#2B1E22;--cream:#FBF5F0;--dim:#D3C1C6;--ar:#33242A;--ar2:#412F36;--deep:#1F1519}',
    '.md[data-me="miki"]{--me:#3F6C8F;--med:#274661}.md *{box-sizing:border-box}.md svg{display:block}.md button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}',
    '.md button:focus-visible{outline:3px solid #E8B23A;outline-offset:2px}',
    '.md .teri{--ac:#BE4668;--ad:#8F2F4C;--ae:#7E2942;--al:#F7E4E9}.md .miki{--ac:#3F6C8F;--ad:#2D506C;--ae:#274661;--al:#E3ECF3}.md .oba{--ac:#7A5A12;--ad:#6E4F0A;--ae:#5A410A;--al:#FBF0D6}',
    /* skóre */
    '.md-sb{flex:none;width:100%;max-width:600px;margin:0 auto;display:flex;align-items:center;gap:8px;height:52px}',
    '.md-pl{flex:none;display:flex;align-items:center;gap:8px;height:42px;padding:0 5px 0 13px;border-radius:21px;background:var(--ac);box-shadow:0 3px 0 var(--ad);color:#fff;font-size:14px;font-weight:600}.md-pl.miki{padding:0 13px 0 5px}',
    '.md-pl b{display:flex;align-items:center;justify-content:center;min-width:34px;height:34px;padding:0 6px;border-radius:17px;background:var(--cream);color:var(--ad);font:600 20px/1 Fraunces,Georgia,serif;font-variant-numeric:lining-nums}',
    '.md-mid{flex:1 1 0;min-width:0;text-align:center}.md-pips{display:flex;gap:4px}.md-pips i{flex:1 1 0;height:9px;border-radius:3px;background:#E6D8D2;box-shadow:inset 0 2px 0 #D6C4BD}.md-pips i.me{background:#B9A2A7;box-shadow:none}.md-pips i.h2{background:#3F8560;box-shadow:inset 0 -2px 0 #2C6345}.md-pips i.h1{background:#E8B23A;box-shadow:inset 0 -2px 0 #B98718}.md-pips i.h0{background:#5A444C;box-shadow:none}.md-pips i.now{box-shadow:0 0 0 1.5px var(--cream),0 0 0 3px #2B1E22}',
    '.md-pct{font-size:12px;color:#6E595F;margin-top:6px;white-space:nowrap;font-variant-numeric:lining-nums}',
    /* stůl */
    '.md-ar{flex:1 1 0;min-height:0;position:relative;display:flex;flex-direction:column;margin-top:3px;border-radius:24px;background:var(--ar);box-shadow:0 6px 0 var(--deep),inset 0 1px 0 #5A444C;color:var(--cream);container-type:size;overflow:hidden}',
    '.md-sc{flex:1 1 0;min-height:0;width:100%;overflow-y:auto;overflow-x:hidden;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;padding:12px 12px 10px;display:flex;flex-direction:column}',
    '.md-in{width:100%;max-width:528px;margin:auto;display:flex;flex-direction:column;gap:14px}',
    /* balíček */
    '.md-deck{display:none;position:relative;align-self:center;width:72px;height:96px;margin:0 0 12px 8px}.md-deck i{position:absolute;left:0;top:0;width:100%;height:100%;border-radius:11px;background:#E9DAD3;box-shadow:0 2px 0 #9A7F85,0 3px 0 var(--deep)}.md-deck i:last-of-type{background:#6A4B56;box-shadow:inset 0 0 0 4px var(--cream),0 2px 0 #9A7F85,0 3px 0 var(--deep)}.md-deck svg{position:absolute;left:14px;top:33px;width:44px}',
    /* karta */
    '.md-card{position:relative;background:#FFFCF9;color:#2B1E22;border-radius:20px;padding:0 14px 15px;transform-origin:50% 50%}',
    '.md-cover{position:absolute;inset:0;z-index:2;border-radius:20px;background:#5E424C;box-shadow:inset 0 0 0 7px var(--cream);display:flex;align-items:center;justify-content:center;pointer-events:none;opacity:0}.md-cover svg{width:96px}',
    '.md-hd{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px}.md-who{font-weight:600}',
    '.md-card .md-hd{margin:0 -14px;padding:9px 16px;border-radius:20px 20px 0 0;background:var(--ac);color:#fff}.oba .md-card .md-hd{background:linear-gradient(90deg,#BE4668 50%,#3F6C8F 50%)}',
    '.md-q{font:600 23px/1.2 Fraunces,Georgia,serif;margin:14px 0 4px;text-wrap:balance;overflow-wrap:break-word}.md-sub{color:#6E595F;font-size:14px}',
    '.md-op{display:grid;gap:10px;margin-top:14px}.md-op.two{grid-template-columns:1fr 1fr}',
    '.md .md-o{display:flex;align-items:center;gap:12px;min-width:0;min-height:50px;padding:8px 14px;border-radius:14px;background:#F4EAE4;box-shadow:0 3px 0 #D2BDB6;font-size:16px;font-weight:500;overflow-wrap:break-word;transition:transform .09s}',
    '.md .md-o:active{transform:translateY(3px)}.md .md-o.on{background:var(--ac);color:#fff;box-shadow:0 1px 0 var(--ae);transform:translateY(2px)}.md-op.two .md-o{min-height:96px;justify-content:center;text-align:center;padding:10px;font:600 18px/1.25 Fraunces,Georgia,serif}',
    '.md .md-op.two .md-o.teri,.md .md-op.two .md-o.miki{box-shadow:inset 0 6px 0 var(--ac),0 3px 0 #D2BDB6}.md .md-op.two .md-o.teri.on,.md .md-op.two .md-o.miki.on{box-shadow:0 1px 0 var(--ae)}',
    '.md-n{width:28px;height:28px;border-radius:9px;background:#FFFCF9;box-shadow:inset 0 2px 0 #D2BDB6;display:flex;align-items:center;justify-content:center;font-weight:600;font-size:15px;flex-shrink:0}.on>.md-n{background:#fff;box-shadow:none;color:var(--ad)}',
    '.md-sl{display:grid;grid-template-columns:repeat(5,1fr);gap:9px;margin-top:14px}.md .md-sl .md-o{justify-content:center;padding:0;min-height:50px;font:600 20px/1 Fraunces,Georgia,serif;font-variant-numeric:lining-nums}',
    '.md-ends{display:flex;justify-content:space-between;gap:16px;font-size:13px;color:#6E595F;margin-top:11px}.md-ends span:last-child{text-align:right}',
    /* spodní tlačítka */
    '.md .md-go{display:flex;align-items:center;justify-content:center;width:100%;min-height:52px;flex-shrink:0;border-radius:16px;background:var(--me);box-shadow:0 4px 0 var(--med);color:#fff;font-weight:600;font-size:16px;text-align:center;padding:6px 16px;transition:transform .09s}.md .md-go:active{transform:translateY(3px)}',
    '.md .md-go.gh{background:var(--cream);color:#2B1E22;box-shadow:0 4px 0 #B59C98}.md .md-go[disabled]{background:#4A373F;color:#C3AEB4;box-shadow:0 4px 0 #271A1F;pointer-events:none}',
    '.md-ft{position:sticky;bottom:-10px;z-index:3;padding:8px 0 10px;margin:-6px 0 -10px;background:linear-gradient(rgba(51,36,42,0),var(--ar) 12px);display:flex;flex-direction:column;gap:9px}',
    '.md-pr{display:flex;align-items:center;justify-content:center;gap:7px;font-size:13px;color:var(--dim);min-height:18px;text-align:center}.md-pr i{width:9px;height:9px;border-radius:5px;background:#7C666D;flex-shrink:0}.md-pr i.on{background:#7FD3A2}',
    '.md .md-peek{align-self:center;min-height:44px;padding:0 18px;border-radius:22px;background:#E8B23A;color:#2B1E22;font-weight:600;font-size:14px;display:flex;align-items:center;text-align:center}',
    /* odhalení: dvě karty se otočí, pak se k sobě srazí nebo rozejdou */
    '.md-rv .md-hd{color:var(--dim)}.md-rv .md-who{color:var(--cream);background:var(--ar2);padding:5px 12px;border-radius:14px}.md-rv .md-q{text-align:center;margin-top:12px}.md-rv .md-ends{color:var(--dim)}',
    '.md-fl{display:grid;grid-template-columns:1fr 1fr;gap:12px;padding:0 8px;perspective:1100px}.md-w{min-width:0;display:flex;transform-style:preserve-3d;transition:transform .24s cubic-bezier(.3,1.5,.5,1) .58s}',
    '.md-f{position:relative;flex:1 1 0;min-width:0;transform-style:preserve-3d;transition:transform .62s cubic-bezier(.3,.7,.25,1);transform:rotateY(180deg)}.md-w+.md-w .md-f{transition-delay:.12s}.md-fl.op .md-f{transform:none}',
    '.md-s{border-radius:16px;backface-visibility:hidden;-webkit-backface-visibility:hidden}.md-s.fr{min-height:148px;height:100%;background:#FFFCF9;color:#2B1E22;box-shadow:0 5px 0 var(--deep);padding:0 9px 12px;display:flex;flex-direction:column;align-items:center;text-align:center;gap:9px}',
    '.md-lb{align-self:stretch;margin:0 -9px;padding:7px 6px;border-radius:16px 16px 0 0;background:var(--ac);color:#fff;font-size:13px;font-weight:600}',
    '.md-an{margin:auto 0;font:600 20px/1.22 Fraunces,Georgia,serif;overflow-wrap:anywhere;hyphens:auto;max-width:100%}.md-an.big{font-size:60px;line-height:1;font-variant-numeric:lining-nums}.md-an ol{list-style:none;margin:0;padding:0;font:500 14px/1.3 Inter,system-ui,sans-serif;text-align:left;display:grid;gap:6px}.md-an li{display:flex;gap:6px}.md-an li b{color:var(--ad)}',
    '.md-s.bk{position:absolute;inset:0;transform:rotateY(180deg);background:var(--ac);box-shadow:inset 0 0 0 5px var(--cream),0 5px 0 var(--deep);display:flex;align-items:center;justify-content:center}.md-s.bk svg{width:62%;max-width:96px}',
    '.h2 .md-fl.op .md-w:first-child{transform:translateX(5px) rotate(1.6deg)}.h2 .md-fl.op .md-w:last-child{transform:translateX(-5px) rotate(-1.6deg)}.h2 .md-fl.op .md-s.fr{box-shadow:0 0 0 3px #E8B23A,0 7px 0 3px var(--deep)}',
    '.h0 .md-fl.op .md-w:first-child{transform:translate(-3px,3px) rotate(-3.5deg)}.h0 .md-fl.op .md-w:last-child{transform:translate(3px,3px) rotate(3.5deg)}',
    '.md-vd{align-self:center;min-width:min(250px,100%);max-width:100%;text-align:center;padding:9px 20px 11px;border-radius:16px;background:var(--ar2);box-shadow:0 5px 0 var(--deep);opacity:0;transform:scale(1.18);transition:opacity .2s .58s,transform .26s cubic-bezier(.2,1.4,.4,1) .58s}.op~.md-vd{opacity:1;transform:none}',
    '.md-vd h3{font:600 24px/1.2 Fraunces,Georgia,serif;margin:0 0 2px;text-wrap:balance}.md-vd p{margin:0;font-size:14px;font-weight:500;color:var(--dim);font-variant-numeric:lining-nums}.h2>.md-vd{background:#2F7350}.h2>.md-vd p{color:#fff}.h1>.md-vd{background:#E8B23A;color:#2B1E22}.h1>.md-vd p{color:#2B1E22}',
    '.md-fly{position:absolute;z-index:8;left:0;top:0;min-width:40px;height:40px;padding:0 8px;border-radius:20px;background:var(--ac);box-shadow:0 0 0 3px var(--cream),0 6px 0 3px rgba(31,21,25,.35);color:#fff;font:600 18px/40px Fraunces,Georgia,serif;text-align:center;font-variant-numeric:lining-nums;pointer-events:none}',
    '.md-re{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;flex-shrink:0}.md .md-re button{min-height:44px;padding:0 14px;border-radius:22px;background:var(--ar2);color:var(--cream);font-size:14px;display:flex;align-items:center}.md .md-re button.on{background:var(--cream);color:#2B1E22;font-weight:600}',
    '.md-bub{align-self:center;max-width:94%;padding:9px 14px;border-radius:16px;background:var(--ac);color:#fff;font-size:14px;font-weight:500;animation:mdPop .25s cubic-bezier(.2,1.4,.4,1)}.md-bub:empty{display:none}@keyframes mdPop{from{opacity:0;transform:scale(.8)}}',
    /* čekání: moje karta leží rubem nahoru, druhé místo je zatím prázdné */
    '.md-tbl{display:flex;justify-content:center;gap:16px;perspective:900px}.md-slot{position:relative;width:min(38%,150px);aspect-ratio:5/7;max-height:46cqh;border-radius:16px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;font-size:13px;font-weight:600}',
    '.md-slot svg{width:64%;max-width:90px}.md-slot.mine{background:var(--ac);color:#fff;box-shadow:inset 0 0 0 5px var(--cream),0 6px 0 var(--deep);animation:mdPut .34s cubic-bezier(.2,.9,.3,1)}@keyframes mdPut{from{opacity:0;transform:translateY(-30px) rotateY(90deg) scale(1.1)}}',
    '.md-slot.open{background:#2A1D22;box-shadow:inset 0 4px 8px var(--deep),0 1px 0 #5A444C;color:var(--dim)}.md-slot.open b{width:44px;height:44px;border-radius:22px;background:var(--ac);color:#fff;display:flex;align-items:center;justify-content:center;font:600 20px/1 Fraunces,Georgia,serif}.md-slot.open.on b{animation:mdB 1.6s ease-in-out infinite}@keyframes mdB{50%{transform:scale(1.14)}}',
    '.md-wt{text-align:center}.md-sum .md-wt h3{font-size:27px}.md-wt h3{font:600 23px/1.22 Fraunces,Georgia,serif;margin:0 0 5px;text-wrap:balance}.md-wt p{margin:0;color:var(--dim);font-size:14px;overflow-wrap:break-word}',
    '.md-new{animation:mdIn .26s cubic-bezier(.2,.8,.2,1)}@keyframes mdIn{from{opacity:0;transform:translateY(14px)}}',
    /* výsledek: velké číslo a dvě poloviny, které se k sobě přisouvají */
    '.md-sum{align-items:stretch;margin-top:0}.md-big{text-align:center}.md-big b{display:block;font:600 clamp(72px,27cqw,132px)/1 Fraunces,Georgia,serif;letter-spacing:-.02em;font-variant-numeric:lining-nums tabular-nums;white-space:nowrap}.md-big span{display:block;font-size:15px;font-weight:600;color:var(--dim)}',
    '.md-meter{position:relative;height:30px;margin:12px 4px 2px;border-radius:10px;background:#21161B;box-shadow:inset 0 3px 0 var(--deep),0 1px 0 #5A444C;overflow:hidden}.md-meter i{position:absolute;top:0;bottom:0;width:50%;transition:transform 1s cubic-bezier(.3,.7,.25,1)}',
    '.md-meter i.teri{left:0;background:#C9567A;box-shadow:inset 0 -4px 0 #8F2F4C;transform-origin:0 50%}.md-meter i.miki{right:0;background:#4F80A6;box-shadow:inset 0 -4px 0 #2D506C;transform-origin:100% 50%}',
    '.md-duo{display:flex;justify-content:center;align-items:flex-end;gap:12px;margin-bottom:5px}.md-duo div{flex:1 1 0;max-width:180px;text-align:center;background:var(--ac);box-shadow:0 5px 0 var(--ae);border-radius:16px;padding:9px;color:#fff;font-size:13px;font-weight:600;transition:transform .5s cubic-bezier(.3,1.6,.5,1)}.md-duo div.won{transform:translateY(-4px) scale(1.06)}.md-duo b{display:block;font:600 34px/1.1 Fraunces,Georgia,serif;font-variant-numeric:lining-nums}',
    '.md-h{font-weight:600;font-size:15px;margin:10px 2px -4px}.md-rows{display:grid;gap:9px}.md-row{background:#FFFCF9;color:#2B1E22;border-radius:14px;padding:11px 14px;font-size:14px;overflow-wrap:break-word}.md-row .t{display:flex;gap:10px;font-weight:600}.md-row .t span:first-child{flex:1 1 0;min-width:0}.md-row .p{white-space:nowrap;align-self:flex-start;font-size:13px;padding:2px 8px;border-radius:9px;background:#EFE2DC;color:#5C474D}.md-row.h2 .p{background:#2F7350;color:#fff}.md-row.h1 .p{background:#E8B23A;color:#2B1E22}.md-row .d{margin-top:5px;color:#6E595F}.md-row .d b{color:var(--ad);font-weight:600}',
    '.md-hist{gap:4px;background:var(--ar2);border-radius:14px;padding:10px 12px}.md-hist .md-sub{color:var(--dim)}.md-hr{display:grid;grid-template-columns:52px 1fr 46px;gap:10px;align-items:center;font-size:13px;color:var(--dim);min-height:24px;font-variant-numeric:lining-nums}.md-hr .b{height:10px;border-radius:5px;background:#21161B;overflow:hidden}.md-hr .b i{display:block;height:100%;border-radius:5px;background:#A88B93}.md-hr b{color:var(--cream);text-align:right}.md-hr.cur{color:var(--cream);font-weight:600}.md-hr.cur .b i{background:#E8B23A}',
    /* nízký stůl */
    '@container (max-height:480px){.md-sc{padding:9px 10px 10px}.md-q{font-size:19px;margin:9px 0 2px}.md-card{padding:0 11px 11px;border-radius:17px}.md-card .md-hd{margin:0 -11px;padding:5px 13px;border-radius:17px 17px 0 0}.md .md-o{min-height:44px;padding:5px 11px;font-size:15px}.md-op{margin-top:9px;gap:8px}.md-op.two .md-o{min-height:68px;font-size:16px}.md-sl{margin-top:9px;gap:7px}.md .md-sl .md-o{min-height:44px;padding:0}.md-ends{margin-top:8px}.md-in{gap:11px}.md-s.fr{min-height:112px;padding:0 7px 9px;gap:6px}.md-lb{margin:0 -7px;padding:5px 4px}.md-an{font-size:17px}.md-an.big{font-size:44px}.md-an ol{font-size:13px;gap:3px}.md-op.p{grid-template-columns:1fr 1fr}.md .md-op.p .md-o{min-height:52px;line-height:1.22;font-size:14px}.md-rv .md-hd{display:none}.md-rv .md-q{margin-top:0}.md-vd{padding:6px 14px 8px}.md-vd h3{font-size:20px}.md-re{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;margin:0 -10px;padding:0 10px;scrollbar-width:none}.md .md-re button{flex-shrink:0}.md .md-go{min-height:46px}.md-wt h3{font-size:20px}.md-sum .md-wt h3{font-size:22px}.md-big b{font-size:clamp(64px,21cqw,88px)}.md-meter{height:22px;margin-top:8px}}',
    '@container (max-height:350px){.md-rv{gap:11px}.md-rv .md-q{margin-top:0}.md-rv .md-ends{display:flex}.md-rv .md-q{font-size:17px}.md-rv .md-ends{margin-top:2px;font-size:12px}.md-rv .md-s.fr{min-height:88px;padding-bottom:6px}.md-rv .md-an.big{font-size:36px}.md-rv .md-vd{padding:3px 14px 5px}.md-rv .md-vd h3{font-size:18px;margin:0}.md-rv .md-vd p{font-size:13px}.md-rv .md-ft{gap:0;padding-top:4px}.md-bub{padding:5px 12px}}',
    '@container (max-height:350px){.md-in>.md-card .md-q{font-size:17px;margin-top:6px}.md-card .md-hd{padding-top:3px;padding-bottom:3px}.md-card .md-sub{font-size:12.5px}.md-card .md-op{gap:7px;margin-top:7px}.md-card{padding-bottom:9px}.md-ft{gap:5px;padding-top:5px}.md-pr{min-height:0}.md-sc{padding-top:7px}}',
    '@container (max-height:300px){.md-slot{max-height:42cqh;gap:5px}.md-slot svg{width:46%}.md-big b{font-size:52px}}',
    '@container (min-height:540px){.md-deck{display:block}}',
    /* na šířku je vedle karty místo: balíček leží po straně */
    '@container (min-width:760px) and (min-height:381px) and (max-height:539px){.md-deck{display:block;position:absolute;left:44px;top:50%;margin:-52px 0 0}}',
    '@container (min-height:481px) and (max-height:560px){.md-rv{gap:10px}.md-rv .md-q{margin-top:4px}.md-s.fr{min-height:118px}.md-an.big{font-size:48px}}',
    '@container (min-width:600px) and (min-height:640px){.md-in{max-width:600px}.md-deck{width:104px;height:140px;margin-bottom:22px}.md-deck svg{left:20px;top:48px;width:64px}.md-q{font-size:30px}.md-card{padding:0 26px 28px}.md-card .md-hd{margin:0 -26px;padding:13px 26px;font-size:15px}.md .md-o{min-height:62px;font-size:18px}.md-op.two .md-o{min-height:140px;font-size:22px}.md .md-sl .md-o{min-height:66px;font-size:26px}.md-s.fr{min-height:230px;padding:0 18px 20px}.md-lb{margin:0 -18px;font-size:15px;padding:10px}.md-an{font-size:27px}.md-an.big{font-size:96px}.md-an ol{font-size:18px}.md-in{gap:22px}.md-slot{width:190px}.md-vd h3{font-size:30px}}',
    /* při konci hry ubírá místo karta s odvetou: na malém telefonu ustoupí horní skóre (body jsou i ve výsledku) */
    '@container (max-height:330px){.md[data-ph="sum"] .md-sb{display:none}}',
    '@media (prefers-reduced-motion:reduce){.md *{transition:none!important;animation:none!important}}'
  ].join('');
  Z.addCss = function () { if (document.getElementById('md-css')) return; var s = document.createElement('style'); s.id = 'md-css'; s.textContent = CSS; document.head.appendChild(s); };
})(typeof window !== 'undefined' ? window : globalThis);

/* My dva — obrazovka. Každý jde svým tempem: odpověď → (čekání / další karta napřed) → odhalení → další. Pravda je view.state; v telefonu je jen to, co už jsem viděl/a. */
(function (G) {
  'use strict';
  var Z = G.TukMYDVA = G.TukMYDVA || {};
  var C = Z.core, N = C.N;
  var CAT = { jidlo: 'Jídlo', cesty: 'Cesty', doma: 'Doma', zvyky: 'Zvyky', sny: 'Sny', missi: 'Missi', my: 'My dva', zabava: 'Zábava', nalada: 'Nálada' };
  function get(k, d) { try { var x = JSON.parse(localStorage.getItem('tuk:mydva:' + k) || 'null'); return x === null ? d : x; } catch (e) { return d; } }
  function set(k, v) { try { localStorage.setItem('tuk:mydva:' + k, JSON.stringify(v)); } catch (e) {} }
  function body(n) { return n === 1 ? 'bod' : (n >= 2 && n <= 4 ? 'body' : 'bodů'); }
  function reduced() { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; } }

  /* ---------- co si telefon pamatuje mezi zápasy: použité karty a historie (nese je i stav každé hry, takže se telefony doplňují) ---------- */
  Z.mem = {
    games: function () { try { var A = G.TukGames._debug().A; return A.data.live.concat(A.data.done).filter(function (g) { return g.kind === 'mydva' && g.state && Array.isArray(g.state.c); }).sort(function (x, y) { return x.state.at - y.state.at; }); } catch (e) { return []; } },
    learn: function (g) { var s = g.state; if (!(s.at > get('uat', 0))) { set('used', C.mergeUsed(s.u, get('used', []))); } else { set('used', C.mergeUsed(get('used', []), s.u)); set('uat', s.at); }
      set('hist', C.mergeHist(get('hist', []), s.h, g.status === 'done' && C.allOpen(s) ? [C.histRow(g.id, s)] : [])); },
    used: function () { Z.mem.games().forEach(Z.mem.learn); return get('used', []); },
    hist: function () { Z.mem.games().forEach(Z.mem.learn); return get('hist', []); }
  };
  function loadL(k) { var all = get('g', {}); return all[k] || { sn: 0, end: 0, re: {}, dr: {}, t: 0 }; }
  function saveL(k, L) { var all = get('g', {}); L.t = Date.now(); all[k] = L; var ks = Object.keys(all).sort(function (x, y) { return all[y].t - all[x].t; }); ks.slice(16).forEach(function (x) { delete all[x]; }); set('g', all); }

  Z.mount = function (stage, api, view) {
    var ui = api.ui, el = ui.el, v = view, me = view.me, ot = view.other, F = C.FORM, dead = false, KEY = view.id + ':' + me, L = loadL(KEY), form = null, ahead = false, sKey = '', live = {}, sent = 0, dyn = null, revT = 0, flew = '';
    Z.addCss(); L.sn = Math.max(L.sn, view.state.sn[me] || 0); Z.mem.learn({ id: view.id, state: view.state, status: view.done ? 'done' : 'live' });
    function keep() { saveL(KEY, L); }
    function here() { return !!(api.link && api.link.peer()); }

    /* ---------- kostra ---------- */
    var sc = { teri: el('b', null, '0'), miki: el('b', null, '0') }, pips = el('div', { class: 'md-pips', role: 'img' }), pct = el('div', 'md-pct'), area = el('div', 'md-sc');
    for (var i = 0; i < N; i++) pips.appendChild(el('i'));
    var sb = el('div', 'md-sb', [el('div', { class: 'md-pl teri', 'data-score': 'teri' }, ['Teri', sc.teri]), el('div', 'md-mid', [pips, pct]), el('div', { class: 'md-pl miki', 'data-score': 'miki' }, [sc.miki, 'Miki'])]);
    var root = el('div', { class: 'md', 'data-me': me }, [sb, el('div', 'md-ar', [area])]); stage.appendChild(root);

    /* ---------- odesílání: po jednom, vždy se sveze i to, co ještě neodešlo ---------- */
    var chain = Promise.resolve();
    function send(p, quiet) {
      sent = Date.now();
      chain = chain.then(function () { return api.commit(function (d, vw) { return C.act(d, me, { i: p.i, val: p.val, re: L.re, sn: L.sn, end: L.end }, here()); }, { quiet: quiet }); }).catch(function () { return null; });
      return chain;
    }
    function unsent() { var s = v.state; return (L.end && !s.end[me]) || Object.keys(L.re).some(function (i) { return s.re[i][me] !== L.re[i]; }); }
    function flush() { if (!dead && !v.done && v.myTurn && unsent() && Date.now() - sent > 2500) send({}, true); }
    if (api.link) api.link.on = function (m) { if (m.e === 'md' && C.RE[m.k] && m.i >= 0 && m.i < N) { live[m.i] = m.k; if (dyn) dyn(); } };

    /* ---------- pohyb: karta se rozdá z balíčku, body odletí do skóre ---------- */
    function anim(n, frames, o, after) { var done = false, end = function () { if (done) return; done = true; if (after) after(); }; try { var a = n.animate(frames, o); a.onfinish = end; a.oncancel = end; setTimeout(end, o.duration + (o.delay || 0) + 250); } catch (e) { end(); } }
    function deal(box) {
      var card = box.querySelector('.md-card'); if (!card || reduced() || !card.animate) return;
      var r = card.getBoundingClientRect(), d = box.querySelector('.md-deck').getBoundingClientRect(), from = 'translateY(26px) scale(.94) rotate(-4deg)';
      if (d.width && r.width) from = 'translate(' + (d.left + d.width / 2 - r.left - r.width / 2) + 'px,' + (d.top + d.height / 2 - r.top - r.height / 2) + 'px) scale(' + (d.width / r.width) + ') rotate(-9deg)';
      var cover = el('div', { class: 'md-cover', 'aria-hidden': 'true' }); cover.innerHTML = Z.mark; card.appendChild(cover);
      anim(card, [{ transform: from }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)' });
      anim(cover, [{ opacity: 1 }, { opacity: 1, offset: .4 }, { opacity: 0, offset: .75 }, { opacity: 0 }], { duration: 380 }, function () { cover.remove(); });
    }
    /* po otočení karet: nejdřív body doletí, pak se přepíše skóre */
    function settle(i, top) {
      var s = v.state, p = C.points(s.c[i], s.a[i]), from = area.querySelector('.md-vd'), tag = v.id + ':' + i;
      if (reduced() || !from || flew === tag || !(p.teri || p.miki) || !root.animate) return top();
      flew = tag; var R = root.getBoundingClientRect(), f = from.getBoundingClientRect(), left = 0;
      C.R.forEach(function (r) {
        if (!p[r]) return; var to = sc[r].getBoundingClientRect(); if (!to.width) return; left++;
        var n = el('div', { class: 'md-fly ' + r, 'aria-hidden': 'true' }, '+' + p[r]); root.appendChild(n);
        var w = n.offsetWidth, h = n.offsetHeight, x0 = f.left + f.width / 2 - R.left - w / 2 + (p.teri && p.miki ? (r === 'teri' ? -28 : 28) : 0), y0 = f.top - R.top - h / 2, x1 = to.left + to.width / 2 - R.left - w / 2, y1 = to.top + to.height / 2 - R.top - h / 2;
        anim(n, [{ transform: 'translate(' + x0 + 'px,' + y0 + 'px) scale(.6)', opacity: 0 }, { transform: 'translate(' + x0 + 'px,' + (y0 - 12) + 'px) scale(1.15)', opacity: 1, offset: .25 }, { transform: 'translate(' + x1 + 'px,' + y1 + 'px) scale(.8)', opacity: 1 }], { duration: 330, easing: 'cubic-bezier(.45,.05,.35,1)', fill: 'forwards' }, function () { n.remove(); if (--left === 0 && !dead) top(); });
      });
      if (!left) top();
    }

    /* ---------- co teď ukázat ---------- */
    function where() {
      var s = v.state, nx = C.nextFor(s, me);
      if (v.done || L.end || s.end[me]) return ['sum', 0];
      if (form !== null && s.a[form][me] === undefined) return ['form', form];
      form = null;
      if (nx >= 0 && nx < L.sn) return ['form', nx];
      if (L.sn < N && C.both(s, L.sn)) { ahead = false; return ['rev', L.sn]; }
      if (nx === L.sn || (ahead && nx >= 0)) return ['form', form = nx];
      return ['wait', Math.min(L.sn, N - 1)];
    }
    function paint() {
      if (dead) return; var w = where(), s = v.state, k = w[0] + w[1], seen = w[0] === 'sum' ? N : (w[0] === 'rev' ? w[1] + 1 : L.sn), t = C.score(s, seen);
      function top() {
        C.R.forEach(function (r) { var x = String(t[r]); if (sc[r].textContent !== x) { sc[r].textContent = x; if (sKey && !reduced()) try { sc[r].animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 160); } catch (e) {} } });
        for (var i = 0; i < N; i++) pips.children[i].className = (i < seen && C.both(s, i) ? 'h' + C.points(s.c[i], s.a[i]).hit : (s.a[i][me] !== undefined ? 'me' : '')) + (w[0] !== 'sum' && i === w[1] ? ' now' : '');
        pips.setAttribute('aria-label', 'Karta ' + (w[1] + 1) + ' z ' + N); pct.textContent = t.pct === null ? 'Karta ' + (w[1] + 1) + ' z ' + N : 'Sladěnost ' + t.pct + ' %';
      }
      var later = function () { revT = setTimeout(function () { revT = 0; settle(w[1], top); }, 520); };
      if (k !== sKey) {
        clearTimeout(revT); revT = 0;
        dyn = null; area.textContent = ''; area.scrollTop = 0; [].forEach.call(root.querySelectorAll('.md-fly'), function (n) { n.remove(); }); flew = ''; root.setAttribute('data-ph', w[0]); root.setAttribute('data-i', w[1]);
        var box = el('div', 'md-in' + (sKey && w[0] !== 'form' ? ' md-new' : '')); ({ form: drawForm, rev: drawRev, wait: drawWait, sum: drawSum })[w[0]](box, w[1]); area.appendChild(box); if (w[0] === 'form') deal(box);
        /* skóre naskočí až s otočením karet */
        if (w[0] === 'rev' && !reduced()) later(); else top();
        sKey = k;
      } else if (!revT && !root.querySelector('.md-fly')) top();   /* čekající otočení a letící body si skóre přepíšou samy */
      if (dyn) dyn(); flush();
    }

    function cls(c) { return c.s || 'oba'; }
    function head(c, i, who) { return el('div', 'md-hd', [el('span', 'md-who', who), el('span', null, CAT[c.c] + ' · ' + (i + 1) + '/' + N)]); }
    function pres() { var n = el('div', { class: 'md-pr', role: 'status' }), d = el('i'), t = el('span'); n.appendChild(d); n.appendChild(t); n._set = function (on, x) { d.className = on ? 'on' : ''; if (t.textContent !== x) t.textContent = x; }; return n; }
    function go(t, fn, gh, at) { var o = { class: 'md-go' + (gh ? ' gh' : ''), onclick: fn }; Object.keys(at || {}).forEach(function (k) { o[k] = at[k]; }); return el('button', o, t); }

    /* ---------- otázka ---------- */
    function drawForm(box, i) {
      var c = v.state.c[i], tx = C.text(c, me), val = L.dr[i] !== undefined ? L.dr[i] : (c.t === 'o' ? [] : null), btns = [];
      var who = c.t === 'k' ? 'Oba dva' : (c.s === me ? 'O tobě' : 'Tipuješ ' + F[ot].G);
      var ok = go('Potvrdit', function () { if (!C.valid(c, val) || ok.disabled) return; ok.setAttribute('disabled', ''); api.haptic(12); form = null; send({ i: i, val: val }).then(function () { if (dead) return; if (v.state.a[i][me] === undefined && !v.done) { form = i; sKey = ''; } paint();   /* neodeslalo se: zpátky na tu samou kartu, volba zůstává */  }); }, false, { 'data-act': 'ok' });
      function sync() {
        btns.forEach(function (b) {
          var on = c.t === 'o' ? val.indexOf(b.v) >= 0 : val === b.v; b.e.classList.toggle('on', on); b.e.setAttribute('aria-pressed', on ? 'true' : 'false');
          if (c.t === 'o') { b.e.firstChild.textContent = on ? String(val.indexOf(b.v) + 1) : ''; }
        });
        if (C.valid(c, val)) ok.removeAttribute('disabled'); else ok.setAttribute('disabled', '');
      }
      function tap(x) {
        api.haptic(6); if (c.t === 'o') { var j = val.indexOf(x); if (j >= 0) val = val.slice(0, j); else { val.push(x); if (val.length === 2) val.push([0, 1, 2].filter(function (y) { return val.indexOf(y) < 0; })[0]); } } else val = x;
        L.dr[i] = val; keep(); sync();
      }
      function opt(x, kids) { var b = el('button', { class: 'md-o', 'data-v': x, onclick: function () { tap(x); } }, kids); btns.push({ v: x, e: b }); return b; }
      var ctl;
      if (c.t === 's') { var g = el('div', 'md-sl'); for (var n = 1; n <= 10; n++) g.appendChild(opt(n, String(n))); ctl = [g, el('div', 'md-ends', [el('span', null, '1 = ' + c.o[0]), el('span', null, '10 = ' + c.o[1])])]; }
      else if (c.t === 'k') ctl = [el('div', 'md-op two', C.R.map(function (r) { var b = opt(r, F[r].N); b.classList.add(r); return b; }))];
      else if (c.t === 't') ctl = [el('div', 'md-op two', c.o.map(function (x, j) { return opt(j, x); }))];
      else if (c.t === 'o') ctl = [el('div', 'md-op', c.o.map(function (x, j) { return opt(j, [el('span', 'md-n'), x]); }))];
      else ctl = [el('div', 'md-op p', c.o.map(function (x, j) { return opt(j, x); }))];
      box.classList.add(cls(c));
      var left = N - 1 - i, edge = [];
      for (var k = 1, m = Math.ceil(left / 2); k <= m; k++) edge.push('0 ' + (k * 4 - 2) + 'px 0 -' + (k - 1) + 'px #D9C6BF', '0 ' + (k * 4) + 'px 0 -' + (k - 1) + 'px #6E545C');
      edge.push('0 ' + (Math.ceil(left / 2) * 4 + 6) + 'px 0 -' + Math.ceil(left / 2) + 'px #1F1519');
      var deck = el('div', { class: 'md-deck', 'aria-hidden': 'true' }); for (var j = Math.max(1, left); j > 0; j--) { var lay = el('i'); lay.style.transform = 'translate(' + (-(j - 1)) + 'px,' + ((j - 1) * 2) + 'px)'; if (!left) lay.style.opacity = '.28'; deck.appendChild(lay); }
      deck.insertAdjacentHTML('beforeend', Z.mark); if (!left) deck.lastChild.style.opacity = '.4';
      box.appendChild(deck);
      box.appendChild(el('div', { class: 'md-card', style: 'box-shadow:' + edge.join(',') + ';margin-bottom:' + (Math.ceil(left / 2) * 4) + 'px' }, [head(c, i, who), el('div', 'md-q', tx.q), tx.sub ? el('div', 'md-sub', tx.sub) : null].concat(ctl)));
      var pr = pres(), peek = el('button', { class: 'md-peek', 'data-act': 'peek', onclick: function () { form = null; ahead = false; paint(); } });
      box.appendChild(el('div', 'md-ft', [peek, ok, pr])); sync();
      dyn = function () {
        var s = v.state, done = s.a[i][ot] !== undefined, r = L.sn < i && C.both(s, L.sn); peek.style.display = r ? '' : 'none'; if (r) peek.textContent = 'Karta ' + (L.sn + 1) + ' je odhalená. Ukázat';
        pr._set(here(), done ? F[ot].N + ' už tuhle kartu má' : (here() ? F[ot].N + ' právě odpovídá' : F[ot].N + ' tu teď není, nevadí'));
      };
    }

    /* ---------- odpověď v podobě pro odhalení ---------- */
    function ansNode(c, x) {
      if (c.t === 's') return el('div', 'md-an big', String(x));
      if (c.t === 'o') return el('div', 'md-an', el('ol', null, x.map(function (j, n) { return el('li', null, [el('b', null, (n + 1) + '.'), el('span', null, c.o[j])]); })));
      return el('div', 'md-an', c.t === 'k' ? F[x].N : c.o[x]);
    }
    function ansText(c, x) { return c.t === 's' ? String(x) : (c.t === 'o' ? x.map(function (j) { return c.o[j]; }).join(', ') : (c.t === 'k' ? F[x].N : c.o[x])); }
    function label(c, r) { return c.t === 'k' ? (r === me ? 'Ty říkáš' : F[r].N + ' říká') : (c.s === r ? (r === me ? 'Tvoje odpověď' : F[r].N + ' o sobě') : (r === me ? 'Tvůj tip' : (r === 'teri' ? 'Tip od Teri' : 'Tip od Mikiho'))); }
    function verdict(c, p) {
      var g = c.s ? C.other(c.s) : null, on = F[ot].N, oa = C.a(ot);
      if (c.t === 'k') return p.hit ? ['Shoda!', 'Bod pro oba'] : ['Každý to vidí jinak', 'Tentokrát bez bodu'];
      var pt = '+' + p[g] + ' ' + body(p[g]) + ' pro ' + (g === me ? 'tebe' : F[g].G);
      if (p.hit === 2) return [g === me ? 'Trefa!' : on + ' tě má přečten' + (me === 'teri' ? 'ou' : 'ého'), pt];
      if (p.hit === 1) return ['Skoro!', pt];
      return [g === me ? 'Tentokrát vedle' : 'Tohle ' + on + ' neuhodl' + oa, 'Bez bodu'];
    }

    /* ---------- odhalení ---------- */
    function drawRev(box, i) {
      var s = v.state, c = s.c[i], x = s.a[i], p = C.points(c, x), tx = C.text(c, me), vd = verdict(c, p), l = c.s ? [c.s, C.other(c.s)] : [me, ot];
      box.classList.add('md-rv'); box.classList.add(cls(c)); box.classList.add('h' + p.hit);
      box.appendChild(el('div', null, [head(c, i, c.t === 'k' ? 'Oba dva' : (c.s === me ? 'O tobě' : (c.s === 'teri' ? 'O Teri' : 'O Mikim'))), el('div', 'md-q', tx.q), c.t === 's' ? el('div', 'md-ends', [el('span', null, '1 = ' + c.o[0]), el('span', null, '10 = ' + c.o[1])]) : null]));
      var fl = el('div', 'md-fl', l.map(function (r) { var bk = el('div', 'md-s bk'); bk.innerHTML = Z.mark; return el('div', 'md-w', [el('div', { class: 'md-f ' + r, 'data-ans': r }, [el('div', 'md-s fr', [el('div', 'md-lb', label(c, r)), ansNode(c, x[r])]), bk])]); }));
      box.appendChild(fl); box.appendChild(el('div', { class: 'md-vd', role: 'status' }, [el('h3', { text: vd[0] }), el('p', null, vd[1])]));
      var bub = el('div', { class: 'md-bub ' + ot, 'data-bub': '' }), re = el('div', 'md-re', Object.keys(C.RE).map(function (k) { return el('button', { 'data-re': k, onclick: function () { L.re[i] = k; keep(); api.haptic(8); if (api.link) api.link.send('md', { i: i, k: k }); if (v.myTurn && !v.done) send({}, true); dyn(); } }, C.fill(C.RE[k], me)); }));
      var last = i === N - 1;
      box.appendChild(bub); box.appendChild(re);
      box.appendChild(el('div', 'md-ft', [go(last ? 'Ukázat výsledek' : 'Další karta', function () { L.sn = i + 1; if (last) L.end = 1; keep(); if (last) send({}, true); paint(); }, false, { 'data-act': 'next' })]));
      if (reduced()) fl.classList.add('op'); else { fl.getBoundingClientRect(); setTimeout(function () { fl.classList.add('op'); if (!dead) api.haptic(p.hit ? 18 : 8); }, 160); }
      dyn = function () {
        var k = v.state.re[i][ot] || live[i], t = k ? F[ot].N + ': ' + C.fill(C.RE[k], ot) : ''; if (bub.textContent !== t) bub.textContent = t;
        var m = L.re[i] || v.state.re[i][me]; [].forEach.call(re.children, function (b) { var on = b.getAttribute('data-re') === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
      };
    }

    /* ---------- čekání ---------- */
    function drawWait(box, i) {
      var mine, s = v.state, c = s.c[i], h = el('h3'), p = el('p'), pr = pres(), b = go('Odpovědět na další kartu', function () { ahead = true; paint(); }, false, { 'data-act': 'ahead' });
      var my = el('div', 'md-slot mine ' + me), his = el('div', 'md-slot open ' + ot, [el('b', null, F[ot].N.charAt(0)), el('span', null, F[ot].N)]); my.innerHTML = Z.mark; my.appendChild(el('span', null, 'Ty'));
      box.appendChild(el('div', 'md-tbl', c.s === ot ? [his, my] : [my, his]));
      box.appendChild(el('div', 'md-wt', [h, mine = el('p', { style: 'margin-bottom:6px' }, (c.s === me || c.t === 'k' ? 'Tvoje odpověď: ' : 'Tvůj tip: ') + ansText(c, s.a[i][me])), p])); box.appendChild(el('div', 'md-ft', [b, pr]));
      dyn = function () {
        var on = here(), more = C.nextFor(v.state, me) >= 0; h.textContent = more || on ? 'Čeká se na ' + F[ot].G : 'Máš hotovo'; mine.style.display = more || on ? '' : 'none'; b.style.display = more ? '' : 'none'; b.classList.toggle('gh', on); his.classList.toggle('on', on);
        p.textContent = on ? 'Jakmile ' + F[ot].N + ' odpoví, karty se otočí.' : (more ? 'Nemusíš čekat. Odpověz napřed a karty si odhalíš později.' : 'Až ' + F[ot].N + ' odpoví na zbytek, karty si tu odhalíš.');
        pr._set(on, F[ot].N + (on ? ' je tady' : ' tu teď není'));
      };
    }

    /* ---------- výsledek ---------- */
    function day(t) { var d = new Date(t); return d.getDate() + '. ' + (d.getMonth() + 1) + '.'; }
    function drawSum(box) {
      var s = v.state, t = C.score(s), P = t.pct, still = reduced(); box.classList.add('md-sum');
      var num = el('b', { 'data-pct': P }, (still ? P : 0) + ' %'), meter = el('div', { class: 'md-meter', 'aria-hidden': 'true' }, C.R.map(function (r) { return el('i', { class: r, style: 'transform:scaleX(' + (still ? P / 100 : 0) + ')' }); }));
      setTimeout(function () { [].forEach.call(meter.children, function (n) { n.style.transform = 'scaleX(' + P / 100 + ')'; }); }, 60);
      if (!still) { var t0 = 0, step = function (now) { if (dead || !num.isConnected) return; t0 = t0 || now; var q = Math.min(1, (now - t0) / 900); num.textContent = Math.round(P * (1 - Math.pow(1 - q, 3))) + ' %'; if (q < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); setTimeout(function () { num.textContent = P + ' %'; }, 1200); }
      var st = el('p'), nxt = el('button', { class: 'md-go', 'data-act': 'join', style: 'display:none' });
      box.appendChild(nxt); box.appendChild(el('div', null, [el('div', 'md-big', [num, el('span', null, 'sladěnost')]), meter])); box.appendChild(el('div', 'md-wt', [el('h3', null, P >= 85 ? 'Jako jedna hlava' : (P >= 65 ? 'Znáte se skvěle' : (P >= 45 ? 'Dobře se znáte a je co objevovat' : 'Máte se čím překvapovat'))), st]));
      var duo = el('div', 'md-duo', C.R.map(function (r) { return el('div', { class: r }, [F[r].N, el('b', null, String(t[r])), body(t[r])]); })); box.appendChild(duo);
      box.appendChild(el('div', 'md-h', 'Vaše karty'));
      var res = s.c.map(function (c, i) { return el('div', 'md-d'); });
      box.appendChild(el('div', 'md-rows', s.c.map(function (c, i) {
        var p = C.points(c, s.a[i]), l = c.s ? [c.s, C.other(c.s)] : C.R;
        return el('div', { class: 'md-row h' + p.hit, 'data-row': i }, [el('div', 't', [el('span', null, C.text(c, me).q), el('span', 'p', p.got ? '+' + p.got : '0')])].concat(l.map(function (r) { return el('div', 'd ' + r, [el('b', null, label(c, r) + ': '), ansText(c, s.a[i][r])]); }), [res[i]]));
      })));
      var hb = el('div', 'md-rows md-hist'), hh = el('div', 'md-h'); box.appendChild(hh); box.appendChild(hb);
      function hist() {
        var id = String(v.id).slice(0, 8), h = C.mergeHist(get('hist', []), s.h, [C.histRow(v.id, s)]), avg = Math.round(h.reduce(function (n, x) { return n + x[2]; }, 0) / h.length), best = h.reduce(function (n, x) { return Math.max(n, x[2]); }, 0);
        hh.textContent = h.length > 1 ? 'Sladěnost v čase · průměr ' + avg + ' %, nejlepší ' + best + ' %' : 'Sladěnost v čase'; hb.textContent = '';
        h.slice(-12).reverse().forEach(function (x) { var bar = el('i'); bar.style.width = x[2] + '%'; hb.appendChild(el('div', { class: 'md-hr' + (x[0] === id ? ' cur' : ''), 'data-hist': x[2] }, [el('span', null, day(x[1])), el('div', 'b', bar), el('b', null, x[2] + ' %')])); });
        if (h.length === 1) hb.appendChild(el('div', 'md-sub', 'Tohle je první zápas. Další se přidají sem.'));
      }
      hist(); var wasDone = null;
      dyn = function () {
        var z = v.state; [].forEach.call(duo.children, function (n, j) { n.classList.toggle('won', !!v.done && t[C.R[j]] > t[C.R[1 - j]]); }); s.c.forEach(function (c, i) { var t = C.R.filter(function (r) { return z.re[i][r] || (r === me && L.re[i]); }).map(function (r) { return F[r].N + ': ' + C.fill(C.RE[z.re[i][r] || L.re[i]], r); }).join(' · '); if (res[i].textContent !== t) { res[i].textContent = t; res[i].className = 'd'; } });
        st.textContent = v.done ? 'Společně máte ' + t.got + ' z ' + t.max + ' možných bodů.' : 'Zápas se uzavře, až si karty projde i ' + F[ot].N + '.';
        if (v.done !== wasDone) { wasDone = v.done; if (v.done) { Z.mem.learn({ id: v.id, state: z, status: 'done' }); hist(); } }
        /* druhý už založil další zápas: přejít rovnou do něj */
        var nw = v.done ? Z.mem.games().filter(function (g) { return g.status === 'live' && g.id !== v.id && g.state.at > z.at; }).pop() : null;
        nxt.style.display = nw ? '' : 'none'; if (nw) { nxt.textContent = nw.by === me ? 'Pokračovat v dalším zápase' : F[ot].N + ' chce hrát znovu. Přidat se'; nxt.onclick = function () { var D = G.TukGames._debug(); D.A.view = 'lobby'; D.openGame(nw.id); }; }
      };
    }

    paint(); var tick = setInterval(function () { if (!dead) { if (dyn) dyn(); flush(); } }, 1000);
    return { update: function (nv) { v = nv; paint(); }, destroy: function () { dead = true; clearInterval(tick); clearTimeout(revT); keep(); if (api.link) api.link.on = null; }, _where: where, _L: L };
  };
})(typeof window !== 'undefined' ? window : globalThis);

/* My dva — registrace do her: dlaždice v lobby, pravidla, výzva. */
(function (G) {
  'use strict';
  var Z = G.TukMYDVA = G.TukMYDVA || {};
  if (typeof document === 'undefined' || !G.TukGames) return;
  var C = Z.core;
  G.TukGames.register({
    id: 'mydva', name: 'My dva', icon: '\uD83D\uDC9E',
    blurb: 'Jak dobře se znáte? Osm karet, jedna sladěnost.',
    rules: 'Zápas má osm karet. Na šesti z nich jeden odpovídá o sobě a druhý hádá, co odpoví. Střídáte se.\nNa dvou kartách „Kdo z nás spíš“ odpovídáte oba.\n\n' +
      'Body: trefa ze čtyř možností 3, to nebo ono 2. Na stupnici přesně 3, o jedna vedle 2, o dvě vedle 1. Správné pořadí 3, jedna věc na svém místě 1. Shoda na „Kdo z nás spíš“ 1 pro každého.\n\n' +
      'Sladěnost ukazuje, kolik procent ze všech možných bodů jste získali dohromady.\n\nHrát můžete naráz, nebo každý, když má chvilku. Karta se otočí, až na ni odpovíte oba.',
    options: function (x) {
      var h = Z.mem.hist(); if (!h.length) return null;
      var avg = Math.round(h.reduce(function (n, y) { return n + y[2]; }, 0) / h.length);
      x.sheet.appendChild(x.el('div', { style: 'margin:18px 4px 0;font-size:14px;color:var(--muted)', 'data-md-last': '1', text: 'Minulá sladěnost ' + h[h.length - 1][2] + ' %' + (h.length > 1 ? ', průměr ' + avg + ' %' : '') + '.' }));
      return null;
    },
    create: function (c) { var u = Z.mem.used(), s = C.create(Z.karty, c.first, u, Z.mem.hist(), Date.now()); return s; },
    firstTurn: function () { return 'both'; },
    mount: function (stage, api, view) { var o = Z.mount(stage, api, view); Z._view = o; return o; }
  });
})(typeof window !== 'undefined' ? window : globalThis);
