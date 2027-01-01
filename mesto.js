/* 10_data.js */
/* Městečko – katalog a konstanty. Čistá data, žádný DOM. */
(function (G) {
  'use strict';
  var M = G.Mesto = G.Mesto || {};
  var MIN = 60, H = 3600;
  var T = Object.create(null), ORDER = []; // bez předka: T['constructor'] nic není
  // id, název, 4. pád, druh, w, h, cena, čas (s), úroveň, popis, další vlastnosti
  function t(id, nazev, ctvrty, druh, w, h, cena, cas, uroven, popis, d) {
    var o = { id: id, nazev: nazev, ctvrty: ctvrty, druh: druh, w: w, h: h, cena: cena, cas: cas, uroven: uroven, popis: popis };
    for (var k in d || {}) o[k] = d[k];
    o.pusob = o.pusob || {};
    T[id] = o; ORDER.push(id);
  }
  /* obyv = počet lidí, komfort = spokojenost s bydlením, mist = pracovní místa, prijem = Kč/h při plném provozu,
     strop = za kolik hodin se kasa naplní, lidi = kolik zákazníků v okolí potřebuje (chybí = nepotřebuje),
     pusob: zelen (body v okruhu 5), zabava / sluzby (pro kolik lidí stačí) */
  // DOMY
  t('vuz', 'Krytý vůz', 'krytý vůz', 'domy', 2, 2, 0, 1, 1, 'Tím to začalo. Drncalo to celou cestu.', { obyv: 2, komfort: 45, bezVyl: true, vychozi: true });
  t('stan', 'Stan', 'stan', 'domy', 1, 1, 40, 8, 1, 'Plátno, kolíky a dobrá nálada. Pro dva.', { obyv: 2, komfort: 45, bezVyl: true });
  t('srub', 'Srub', 'srub', 'domy', 2, 2, 130, 25, 1, 'Klády voní a v kamnech praská. Pro tři.', { obyv: 3, komfort: 54 });
  t('chalupa', 'Chalupa', 'chalupu', 'domy', 2, 2, 240, 40, 3, 'Malá, křivá a útulná. Vejdou se tři.', { obyv: 3, komfort: 62});
  t('domek', 'Domek', 'domek', 'domy', 2, 2, 420, 75, 3, 'Domek se zahrádkou pro čtyři.', { obyv: 4, komfort: 66});
  t('rodinny_dum', 'Rodinný dům', 'rodinný dům', 'domy', 2, 2, 1900, 8 * MIN, 6, 'Místo pro rodinu a hromadu bot v předsíni.', { obyv: 5, komfort: 78});
  t('radovka', 'Řadovka', 'řadovku', 'domy', 3, 2, 5600, 40 * MIN, 7, 'Tři vchody, jeden společný plot a věčné zdravení.', { obyv: 8, komfort: 72});
  t('statek', 'Statek', 'statek', 'domy', 4, 3, 11000, 90 * MIN, 7, 'Bydlení i práce pod jednou střechou. Slepice v ceně.', { obyv: 5, komfort: 80, mist: 3, prijem: 77, strop: 10, pusob: { zelen: 3 } });
  t('vila', 'Vila', 'vilu', 'domy', 3, 3, 30000, 3 * H, 9, 'Velká okna, velká zahrada, velké starosti se sekáním.', { obyv: 5, komfort: 98, pusob: { zelen: 3 } });
  t('bytovka', 'Bytovka', 'bytovku', 'domy', 3, 3, 42000, 4 * H, 10, 'Čtrnáct lidí a jeden výtah.', { obyv: 14, komfort: 66 });
  // OBCHODY A PRÁCE
  t('policko', 'Políčko', 'políčko', 'obchody', 2, 2, 70, 12, 1, 'Pár řádků zelí a jeden velký plán.', { mist: 1, prijem: 20, strop: 5, pusob: { zelen: 1 } });
  t('drevorubec', 'Dřevorubec', 'dřevorubce', 'obchody', 2, 2, 120, 20, 1, 'Pila zpívá, třísky lítají.', { mist: 2, prijem: 38, strop: 4 });
  t('vcelin', 'Včelín', 'včelín', 'obchody', 1, 1, 90, 15, 2, 'Bzučí to a teče z toho med.', { mist: 1, prijem: 22, strop: 8, pusob: { zelen: 2 } });
  t('tesarna', 'Tesárna', 'tesárnu', 'obchody', 2, 2, 190, 40, 2, 'Dvakrát měř, jednou řež. S ní rostou sruby za polovinu času.', { mist: 2, prijem: 50, strop: 5, lidi: 6 });
  t('kolonial', 'Koloniál', 'koloniál', 'obchody', 2, 2, 260, 45, 3, 'Mají všechno. A co nemají, to nepotřebuješ.', { mist: 2, prijem: 48, strop: 4, lidi: 8, pusob: { sluzby: 8 } });
  t('pole', 'Pole', 'pole', 'obchody', 3, 3, 220, 40, 3, 'Zlaté klasy a jeden naštvaný strašák.', { mist: 2, prijem: 30, strop: 8, pusob: { zelen: 1 } });
  t('pekarna', 'Pekárna', 'pekárnu', 'obchody', 2, 2, 620, 2 * MIN, 4, 'Rohlíky voní až na náves.', { mist: 2, prijem: 65, strop: 5, lidi: 10 });
  t('kovarna', 'Kovárna', 'kovárnu', 'obchody', 2, 2, 700, 3 * MIN, 4, 'Kladivo zvoní od rána. Kočky si zvykly.', { mist: 2, prijem: 78, strop: 5, lidi: 10 });
  t('hospoda', 'Hospoda', 'hospodu', 'obchody', 3, 2, 1300, 8 * MIN, 5, 'Řeší se tu všechno a nevyřeší nic.', { mist: 3, prijem: 89, strop: 6, lidi: 16, pusob: { zabava: 14 } });
  t('sad', 'Sad', 'sad', 'obchody', 3, 3, 2000, 12 * MIN, 5, 'Jablka, hrušky a kluci v korunách.', { mist: 3, prijem: 68, strop: 12, pusob: { zelen: 4 } });
  t('kavarna', 'Kavárna', 'kavárnu', 'obchody', 2, 2, 3400, 20 * MIN, 6, 'Káva, koláč a klid. Aspoň na chvíli.', { mist: 2, prijem: 90, strop: 5, lidi: 18, pusob: { zabava: 8 } });
  t('kvetinarstvi', 'Květinářství', 'květinářství', 'obchody', 2, 2, 6000, 30 * MIN, 7, 'Zachraňuje výročí na poslední chvíli.', { mist: 2, prijem: 97, strop: 6, lidi: 22, pusob: { zelen: 3 } });
  t('cukrarna', 'Cukrárna', 'cukrárnu', 'obchody', 2, 2, 8600, 50 * MIN, 7, 'Věnečky a větrníky. Dieta začíná zítra.', { mist: 3, prijem: 122, strop: 6, lidi: 28, pusob: { zabava: 8 } });
  t('latky', 'Obchod s látkami', 'obchod s látkami', 'obchody', 3, 2, 14000, 80 * MIN, 8, 'Štůsky až ke stropu. Sáhni si, je to dovoleno.', { mist: 3, prijem: 164, strop: 8, lidi: 34 });
  t('knihkupectvi', 'Knihkupectví', 'knihkupectví', 'obchody', 2, 2, 12500, 70 * MIN, 8, 'Jen se podívám, řekl každý. A odešel s taškou.', { mist: 2, prijem: 144, strop: 8, lidi: 32, pusob: { zabava: 8 } });
  t('mlyn', 'Mlýn', 'mlýn', 'obchody', 3, 3, 15500, 90 * MIN, 8, 'Mele pomalu, ale jistě. Vodník neoficiálně.', { mist: 4, prijem: 147, strop: 12 });
  t('trziste', 'Tržiště', 'tržiště', 'obchody', 3, 3, 30000, 2.5 * H, 9, 'Okurky, vajíčka, drby. Vše čerstvé.', { mist: 5, prijem: 420, strop: 6, lidi: 50, pusob: { zabava: 14 } });
  t('kino', 'Kino', 'kino', 'obchody', 3, 3, 60000, 5 * H, 10, 'Zadní řada bývá vyprodaná.', { mist: 5, prijem: 640, strop: 8, lidi: 75, pusob: { zabava: 45 } });
  // SLUŽBY
  t('studna', 'Studna', 'studnu', 'sluzby', 1, 1, 80, 15, 2, 'Studená voda a horké novinky.', { bezVyl: true, nejvic: 3, pusob: { sluzby: 10 } });
  t('posta', 'Pošta', 'poštu', 'sluzby', 2, 2, 1200, 8 * MIN, 5, 'Pohledy, balíky a jedna přísná paní.', { mist: 2, pusob: { sluzby: 18 } });
  t('skolka', 'Školka', 'školku', 'sluzby', 3, 2, 1800, 12 * MIN, 5, 'Bačkůrky, svačinky a velké hádky o bagr.', { mist: 3, deti: 'skolka', pusob: { sluzby: 18 } });
  t('ordinace', 'Ordinace', 'ordinaci', 'sluzby', 2, 2, 4600, 25 * MIN, 6, 'Pan doktor má na všechno čaj.', { mist: 2, pusob: { sluzby: 28 } });
  t('skola', 'Škola', 'školu', 'sluzby', 4, 3, 12000, 90 * MIN, 7, 'Zvoní! A zase zvoní.', { mist: 5, deti: 'skola', pusob: { sluzby: 40 } });
  t('knihovna', 'Knihovna', 'knihovnu', 'sluzby', 3, 2, 13500, 75 * MIN, 8, 'Pšššt. Tady se čte.', { mist: 3, pusob: { sluzby: 25, zabava: 18 } });
  t('hasici', 'Hasiči', 'hasičskou zbrojnici', 'sluzby', 3, 2, 22000, 2 * H, 9, 'Stříkačka se leskne, soutěže se vyhrávají.', { mist: 4, pusob: { sluzby: 45 } });
  t('nadrazi', 'Nádraží', 'nádraží', 'sluzby', 5, 3, 52000, 5 * H, 9, 'Vlak má zpoždění už od rána. Tradice.', { mist: 6, prijem: 420, strop: 10, max: 1, pusob: { sluzby: 60 } });
  t('vodojem', 'Vodojem', 'vodojem', 'sluzby', 2, 2, 36000, 3 * H, 10, 'Vypadá jako hřib a stejně se tak jmenuje.', { mist: 2, pusob: { sluzby: 70 } });
  // ZÁBAVA
  t('detske_hriste', 'Dětské hřiště', 'dětské hřiště', 'zabava', 2, 2, 380, 60, 4, 'Skluzavka, houpačka a písek v botách.', { pusob: { zabava: 16 } });
  t('psi_louka', 'Psí louka', 'psí louku', 'zabava', 3, 3, 2200, 12 * MIN, 6, 'Všichni se tu znají jmény svých psů.', { pusob: { zabava: 18, zelen: 4 } });
  t('hriste_basket', 'Basketbalové hřiště', 'basketbalové hřiště', 'zabava', 3, 2, 9000, 40 * MIN, 8, 'Poslední koš rozhoduje. Vždycky.', { pusob: { zabava: 34 } });
  t('hala', 'Basketbalová hala', 'basketbalovou halu', 'zabava', 4, 4, 85000, 6 * H, 10, 'Palubovka vrže, tribuna duní.', { mist: 4, prijem: 480, strop: 8, max: 1, pusob: { zabava: 110 } });
  // SPOLEČNÉ STAVBY – platí se společně, každý aspoň desetinu
  t('kostel', 'Kostel', 'kostel', 'spolecne', 3, 4, 45000, 3 * H, 6, 'Věž bude vidět z každého okna. Postavíte ho jen spolu.', { spol: true, max: 1, mist: 1, pusob: { zabava: 25, sluzby: 40 }, nalada: 3 });
  t('radnice', 'Radnice', 'radnici', 'spolecne', 4, 3, 120000, 5 * H, 9, 'Dva starostové, jedna židle. Postavíte ji jen spolu.', { spol: true, max: 1, vylep: true, mist: 6, prijem: 224, strop: 12, pusob: { sluzby: 80 }, nalada: 3 });
  t('zamek', 'Zámek', 'zámek', 'spolecne', 5, 5, 850000, 8 * H, 10, 'Váš společný sen na kopci. Postavíte ho jen spolu.', { spol: true, max: 1, mist: 8, prijem: 630, strop: 12, pusob: { zabava: 120, zelen: 8 }, nalada: 6 });
  // OZDOBY
  t('ohniste', 'Ohniště', 'ohniště', 'ozdoby', 1, 1, 20, 8, 1, 'Buřty, kytara a kouř pokaždé do očí.', { svetlo: true, pusob: { zabava: 5 } });
  t('lavicka', 'Lavička', 'lavičku', 'ozdoby', 1, 1, 30, 10, 1, 'Pro dva. Nebo pro jednoho a tašku.', { pusob: { zelen: 1, zabava: 1 } });
  t('ker', 'Keř', 'keř', 'ozdoby', 1, 1, 20, 10, 1, 'Bydlí v něm vrabci.', { pusob: { zelen: 2 } });
  t('lipa', 'Lípa', 'lípu', 'ozdoby', 1, 1, 45, 10, 1, 'Voní, šumí a pamatuje.', { pusob: { zelen: 3 } });
  t('briza', 'Bříza', 'břízu', 'ozdoby', 1, 1, 50, 10, 2, 'Bílá, tenká a trochu parádnice.', { pusob: { zelen: 3 } });
  t('smrk', 'Smrk', 'smrk', 'ozdoby', 1, 1, 60, 12, 2, 'Stojí rovně a píchá.', { pusob: { zelen: 3 } });
  t('zahon', 'Záhon', 'záhon', 'ozdoby', 1, 1, 25, 10, 3, 'Kytky, co nikdo neutrhne. Snad.', { pusob: { zelen: 2 } });
  t('jablon', 'Jabloň', 'jabloň', 'ozdoby', 1, 1, 110, 15, 4, 'Na štrúdl i na lezení.', { pusob: { zelen: 4 } });
  t('kaplicka', 'Kaplička', 'kapličku', 'ozdoby', 1, 1, 700, 6 * MIN, 4, 'Maličká zastávka u cesty.', { pusob: { zelen: 5, zabava: 5 } });
  t('lampa', 'Lampa', 'lampu', 'ozdoby', 1, 1, 60, 12, 5, 'Aby se večer trefil každý domů.', { pusob: { zelen: 1 }, svetlo: true });
  t('altan', 'Altán', 'altán', 'ozdoby', 2, 2, 2600, 10 * MIN, 7, 'Na svatby, hudbu a schovávání před deštěm.', { pusob: { zelen: 5, zabava: 10 } });
  t('kasna', 'Kašna', 'kašnu', 'ozdoby', 2, 2, 7000, 30 * MIN, 8, 'Šplouchá a nosí štěstí za korunu.', { pusob: { zelen: 7, zabava: 10 } });
  t('molo', 'Molo', 'molo', 'ozdoby', 1, 2, 5000, 15 * MIN, 9, 'Nohy ve vodě, hlava v oblacích. Patří na břeh.', { voda: true, pusob: { zelen: 4, zabava: 12 } });
  // množná čísla (vylepšit všechny, „tři stačí“)
  var MN = {'studna': 'studny', 'stan': 'stany', 'srub': 'sruby', 'chalupa': 'chalupy', 'domek': 'domky', 'rodinny_dum': 'rodinné domy', 'radovka': 'řadovky', 'statek': 'statky', 'vila': 'vily', 'bytovka': 'bytovky', 'policko': 'políčka', 'drevorubec': 'dřevorubci', 'tesarna': 'tesárny', 'vcelin': 'včelíny', 'kovarna': 'kovárny', 'kolonial': 'koloniály', 'pole': 'pole', 'pekarna': 'pekárny', 'hospoda': 'hospody', 'kavarna': 'kavárny', 'kvetinarstvi': 'květinářství', 'sad': 'sady', 'cukrarna': 'cukrárny', 'latky': 'obchody s látkami', 'knihkupectvi': 'knihkupectví', 'mlyn': 'mlýny', 'trziste': 'tržiště', 'kino': 'kina', 'posta': 'pošty', 'skolka': 'školky', 'ordinace': 'ordinace', 'skola': 'školy', 'knihovna': 'knihovny', 'hasici': 'hasičské zbrojnice', 'vodojem': 'vodojemy', 'nadrazi': 'nádraží', 'detske_hriste': 'dětská hřiště', 'psi_louka': 'psí louky', 'hriste_basket': 'basketbalová hřiště', 'hala': 'haly', 'radnice': 'radnice'};
  Object.keys(T).forEach(function (id) { T[id].doba = T[id].uroven < 3 ? 1 : T[id].uroven < 6 ? 2 : T[id].uroven < 9 ? 3 : 4; T[id].mnoz = MN[id] || T[id].nazev.toLowerCase(); if (T[id].druh === 'obchody') T[id].nejvic = 3; if ((T[id].druh === 'sluzby' || T[id].druh === 'zabava') && !T[id].max && !T[id].nejvic) T[id].nejvic = 4; });
  ORDER.splice(ORDER.indexOf('vuz'), 1); // vůz se nekupuje

  M.data = {
    T: T, ORDER: ORDER, N: 48,
    VD: 1, // verze dat: zvýšit, když se změní tvar řádků nebo přibude typ stavby
    HRACI: ['teri', 'miki'], JMENA: { teri: 'Teri', miki: 'Miki', obec: 'Obec' },
    START: 440, TRUHLA: 600, // truhla ve voze: první vybírání (viz 20_sim)
    DRUHY: [['domy', 'Domy'], ['obchody', 'Obchody a práce'], ['sluzby', 'Služby'], ['zabava', 'Zábava'], ['ozdoby', 'Ozdoby'], ['spolecne', 'Společné']],
    POVRCHY: {
      cesta: { id: 'cesta', nazev: 'Silnice', cena: 8, uroven: 3, popis: 'Pro auta i pro pomalé strejdy na kole.' },
      pesina: { id: 'pesina', nazev: 'Pěšina', cena: 4, uroven: 1, popis: 'Vyšlapaná zkratka.' },
      dlazba: { id: 'dlazba', nazev: 'Dlažba', cena: 12, uroven: 6, popis: 'Kočičí hlavy. Kolečkové kufry pláčou.' }
    },
    // xp = kolik je celkem potřeba na tuto úroveň; oblast = strana čtverce, kde se dá stavět
    UROVNE: [null,
      { u: 1, xp: 0, nazev: 'Tábor', oblast: 18 },
      { u: 2, xp: 170, nazev: 'Osada', oblast: 21 },
      { u: 3, xp: 950, nazev: 'Velká osada', oblast: 25 },
      { u: 4, xp: 1900, nazev: 'Malá víska', oblast: 29 },
      { u: 5, xp: 3200, nazev: 'Živá víska', oblast: 32 },
      { u: 6, xp: 5300, nazev: 'Velká víska', oblast: 35 },
      { u: 7, xp: 8500, nazev: 'Pěkná ves', oblast: 38 },
      { u: 8, xp: 13000, nazev: 'Velká ves', oblast: 40 },
      { u: 9, xp: 18800, nazev: 'Městys', oblast: 42 },
      { u: 10, xp: 27500, nazev: 'Městečko snů', oblast: 44 }],
    // doby: přechod = úroveň „od“ + společný příspěvek (cil), každý aspoň desetinu
    DOBY: [null, { d: 1, nazev: 'Osadníci', od: 1, do: 2, cil: 0 }, { d: 2, nazev: 'Víska', od: 3, do: 5, staveb: 14, pribehu: 1, noc: true, cil: 600 }, { d: 3, nazev: 'Ves', od: 6, do: 8, cil: 5000 }, { d: 4, nazev: 'Městečko', od: 9, do: 10, cil: 60000 }],
    BARVY: { chalupa: 3, domek: 3, rodinny_dum: 3 }, // kolik barev střechy a fasády
    // na co se dá dům přestavět (popořadě)
    PRESTAV: { stan: ['srub', 'chalupa', 'domek', 'rodinny_dum'], vuz: ['srub', 'chalupa', 'domek', 'rodinny_dum'], srub: ['chalupa', 'domek', 'rodinny_dum'], chalupa: ['domek', 'rodinny_dum'], domek: ['rodinny_dum'] },
    // vylepšení budovy na úroveň 2 a 3
    VYLEP: { 2: { cena: 1.6, cas: 1, uroven: 2, prijem: 1.5, kapacita: 1.34 }, 3: { cena: 3.2, cas: 1.6, uroven: 7, prijem: 2.1, kapacita: 1.67 } },
    NAJEM: 2, NAJEM_STROP: 12, DOSAH: 11, DOSAH_ZELEN: 5,
    VRATKA: 1,
    PRAH: 70 // při jaké náladě se ještě stěhují noví lidé
  };
})(typeof globalThis !== 'undefined' ? globalThis : window);
;
/* 12_texty.js */
/* Městečko – všechny texty hry. IIFE, běží v node i v prohlížeči.
 *
 * Zápis rodu ve zdroji: 'r[ád|áda]' → {m:'rád', z:'ráda'}; věta bez závorek zůstane obyčejný řetězec.
 * V hotových datech je tedy text buď string, nebo {m,z}; vybírá ho Mesto.texty.rod(text, zena).
 *
 * Přání, cil (vše se počítá z hotových staveb):
 *   {druh:'postav', t, u?}        stojí aspoň jedno t (když je u, tak blízko nějakého u)
 *   {druh:'pocet', t, n}          ve městečku je celkem aspoň n kusů t
 *   {druh:'blizko', t, okoli}     t je v okolí domu / práce toho, kdo si přeje
 *   {druh:'vylepsi', t}           aspoň jedno t má úroveň 2 a víc
 * Příběhy: navaz = id pokračování, pokračování má po = id předchozího a samo od sebe nezačíná.
 *   ucinek: penize v Kč (i záporné, nikdy pod nulu), nalada v bodech na dny dní, xp.
 * Doby 1–4 (osadníci, víska, ves, městečko): '@2 věta' = od 2. doby, '@1-1 věta' = jen v 1. době.
 *   V hotových datech má text, přání, příběh i host pole doba:[od,do]; bez něj platí vždy.
 *   Vybírá Mesto.texty.vDobe(pole, doba) – vrací stejné pole pro stejný dotaz, dá se volat často.
 * Šablony kroniky: {jmeno} i {co} se vkládají v 1. pádě, žádné skloňování není potřeba.
 */
(function (G) {
  'use strict';
  var Mesto = G.Mesto = G.Mesto || {};

  /* ---------- pomůcky ---------- */
  function R(s) {
    var d = /^@(\d)(?:-(\d))? /.exec(s);
    if (d) { // věta jen pro některé doby: vždy objekt {m, z, doba:[od,do]}
      var t = R(s.slice(d[0].length));
      return { m: t.m || t, z: t.z || t, doba: [+d[1], +(d[2] || 4)] };
    }
    if (s.indexOf('[') < 0) return s;
    var re = /\[([^\]|]*)\|([^\]]*)\]/g;
    return { m: s.replace(re, '$1'), z: s.replace(re, '$2') };
  }
  function radky(s) {
    return s.split('\n').map(function (r) { return r.trim(); }).filter(Boolean).map(R);
  }
  function slova(s) { return s.trim().split(/\s+/); }
  function dvojice(s) {
    return s.split(/[,\n]/).map(function (r) { return r.trim(); }).filter(Boolean)
      .map(function (r) { return r.split('/').map(function (x) { return x.trim(); }); });
  }
  // Odemykání bere z 10_data.js; než je načtené, platí tenhle odhad.
  var ODHAD = {
    vuz: 1, stan: 1, ohniste: 1, studna: 1, srub: 1, drevorubec: 1, lavicka: 1, ker: 1, briza: 1, lipa: 1,
    tesarna: 2, vcelin: 2, policko: 2, smrk: 2,
    chalupa: 3, domek: 3, kolonial: 3, pekarna: 3, pole: 3, zahon: 3, kovarna: 3, detske_hriste: 3, hospoda: 3, lampa: 3,
    jablon: 4, posta: 4, kaplicka: 4, sad: 4, skolka: 4, kvetinarstvi: 5, kavarna: 5, psi_louka: 5, altan: 5, molo: 5,
    radovka: 6, rodinny_dum: 6, cukrarna: 6, ordinace: 6, skola: 6, statek: 6, mlyn: 6, kasna: 6, kostel: 6,
    hriste_basket: 7, latky: 7, trziste: 7, knihkupectvi: 7, knihovna: 7, hasici: 8, vodojem: 8, radnice: 8,
    vila: 9, bytovka: 9, kino: 9, nadrazi: 9, hala: 10, zamek: 10
  };
  function odemceni(t) {
    var T = Mesto.data && Mesto.data.T;
    if (T && T[t] && T[t].uroven) return T[t].uroven;
    return ODHAD[t] || 1;
  }
  // Doba, do které stavba patří: z dat (T[t].doba), jinak podle úrovně; osadnické typy jsou dané plánem.
  var DOBA1 = /^(vuz|stan|srub|ohniste|studna|drevorubec|tesarna|vcelin|policko|ker|lipa|briza|smrk|lavicka)$/;
  function dobaUrovne(u) { return u <= 2 ? 1 : u <= 5 ? 2 : u <= 8 ? 3 : 4; }
  function dobaTypu(t) {
    var T = Mesto.data && Mesto.data.T, d = T && T[t] && T[t].doba;
    if (d) return Array.isArray(d) ? d[0] : +d;
    return DOBA1.test(t) ? 1 : Math.max(2, dobaUrovne(odemceni(t)));
  }
  function rozsah(s) { var m = /^d:(\d)-(\d)$/.exec(s); return m && [+m[1], +m[2]]; }

  /* ---------- jména ---------- */
  var jmena = {
    zeny: slova('Anežka Alena Alžběta Andrea Aneta Barbora Blanka Bohumila Božena Dagmar Dana Daniela Denisa ' +
      'Dorota Drahomíra Ema Eliška Emilie Eva Františka Gabriela Hana Helena Ilona Irena Iveta Ivana Jana Jarmila ' +
      'Jaroslava Jindřiška Jiřina Jitka Johana Julie Kamila Karolína Kateřina Klára Kristýna Květa Lenka Libuše ' +
      'Lucie Ludmila Magdaléna Marie Markéta Marta Martina Milada Milena Miluše Miroslava Monika Naděžda Natálie ' +
      'Nela Olga Pavla Petra Radka Renata Růžena Sára Simona Soňa Stanislava Světlana Šárka Štěpánka Vendula ' +
      'Věra Viktorie Vlasta Zdeňka Zuzana Žaneta Žofie'),
    muzi: slova('Adam Alois Antonín Arnošt Bedřich Bohumil Bohuslav Břetislav Ctibor Čeněk Dalibor Daniel David ' +
      'Dominik Eduard Emil Filip František Hynek Ivan Jakub Jan Jaromír Jaroslav Jindřich Jiří Josef Kamil Karel ' +
      'Kryštof Kvido Ladislav Leoš Libor Lubomír Luboš Ludvík Lukáš Marek Martin Matěj Matyáš Michal Milan Miloš ' +
      'Miroslav Oldřich Ondřej Oskar Otakar Patrik Pavel Petr Přemysl Radek Radim Radovan René Robert Rostislav ' +
      'Rudolf Řehoř Slavomír Stanislav Svatopluk Šimon Štěpán Tadeáš Václav Vavřinec Viktor Vilém Vít Vlastimil ' +
      'Vojtěch Zbyněk Zdeněk'),
    prijmeni: dvojice(
      'Novák/Nováková, Svoboda/Svobodová, Dvořák/Dvořáková, Černý/Černá, Procházka/Procházková, Kučera/Kučerová, ' +
      'Veselý/Veselá, Horák/Horáková, Němec/Němcová, Pokorný/Pokorná, Marek/Marková, Pospíšil/Pospíšilová, ' +
      'Hájek/Hájková, Jelínek/Jelínková, Král/Králová, Růžička/Růžičková, Beneš/Benešová, Fiala/Fialová, ' +
      'Sedláček/Sedláčková, Doležal/Doležalová, Zeman/Zemanová, Kolář/Kolářová, Krejčí/Krejčí, Navrátil/Navrátilová, ' +
      'Čermák/Čermáková, Urban/Urbanová, Vaněk/Vaňková, Blažek/Blažková, Kříž/Křížová, Kratochvíl/Kratochvílová, ' +
      'Kopecký/Kopecká, Bartoš/Bartošová, Vlček/Vlčková, Musil/Musilová, Šimek/Šimková, Konečný/Konečná, ' +
      'Malý/Malá, Holub/Holubová, Čech/Čechová, Štěpánek/Štěpánková, Staněk/Staňková, Kadlec/Kadlecová, ' +
      'Dostál/Dostálová, Soukup/Soukupová, Šťastný/Šťastná, Mareš/Marešová, Moravec/Moravcová, Sýkora/Sýkorová, ' +
      'Tichý/Tichá, Valenta/Valentová, Vávra/Vávrová, Matoušek/Matoušková, Bláha/Bláhová, Ševčík/Ševčíková, ' +
      'Bureš/Burešová, Hruška/Hrušková, Mašek/Mašková, Pavlík/Pavlíková, Dušek/Dušková, Hrubý/Hrubá, ' +
      'Janda/Jandová, Mach/Machová, Müller/Müllerová, Liška/Lišková, Vojtíšek/Vojtíšková, Slabý/Slabá, ' +
      'Bednář/Bednářová, Kovář/Kovářová, Tesař/Tesařová, Mlynář/Mlynářová, Sládek/Sládková, Švec/Ševcová, ' +
      'Hrnčíř/Hrnčířová, Zahradník/Zahradníková, Rybář/Rybářová, Vrba/Vrbová, Habr/Habrová, Jasan/Jasanová, ' +
      'Smrček/Smrčková, Javůrek/Javůrková, Skřivánek/Skřivánková, Vrabec/Vrabcová, Slavík/Slavíková, Špaček/Špačková, ' +
      'Kohout/Kohoutová, Strnad/Strnadová, Čáp/Čápová, Kos/Kosová, Ježek/Ježková, Zajíc/Zajícová, ' +
      'Medvěd/Medvědová, Beránek/Beránková, Kozel/Kozlová, Brouček/Broučková, Chroust/Chroustová, Motyčka/Motyčková, ' +
      'Kopřiva/Kopřivová, Pampeliška/Pampelišková, Petržílek/Petržílková, Cibulka/Cibulková, Okurka/Okurková, ' +
      'Brambora/Bramborová, Mrkvička/Mrkvičková, Kapusta/Kapustová, Hrášek/Hrášková, Řepka/Řepková, ' +
      'Koláček/Koláčková, Buchta/Buchtová, Knedlík/Knedlíková, Vomáčka/Vomáčková, Smetana/Smetanová, ' +
      'Tvaroh/Tvarohová, Rohlíček/Rohlíčková, Houska/Housková, Povidlo/Povidlová, Koblížek/Koblížková, ' +
      'Nedbal/Nedbalová, Nejedlý/Nejedlá, Skočdopole/Skočdopolová, Nezval/Nezvalová, Vyskočil/Vyskočilová, ' +
      'Přibyl/Přibylová, Zdráhal/Zdráhalová, Odstrčil/Odstrčilová, Nedopil/Nedopilová, Rychlý/Rychlá, ' +
      'Loudal/Loudalová, Drápal/Drápalová, Poledne/Polednová, Neděla/Nedělová, Pátek/Pátková, ' +
      'Drnec/Drncová, Podlaha/Podlahová, Stodola/Stodolová, Komínek/Komínková, Plůtek/Plůtková, ' +
      'Trakař/Trakařová, Hrábek/Hrábková, Bačkora/Bačkorová, Čepička/Čepičková, Punčochář/Punčochářová, ' +
      'Peřina/Peřinová, Šídlo/Šídlová, Hvízdal/Hvízdalová, Broukal/Broukalová, Tichánek/Tichánková')
  };

  /* ---------- povolání podle místa práce ---------- */
  var povolani = {
    drevorubec: dvojice('dřevorubec/dřevorubkyně, nosič klád/nosička klád'),
    tesarna: dvojice('tesař/tesařka, řezbář lžic/řezbářka lžic, hledač tužky/hledačka tužky'),
    vcelin: dvojice('včelař/včelařka, vyjednavač s medvědem/vyjednavačka s medvědem'),
    policko: dvojice('pěstitel brambor/pěstitelka brambor, hlídač hrášku/hlídačka hrášku'),
    kovarna: dvojice('kovář/kovářka, dmychač měchů/dmychačka měchů'),
    studna: dvojice('studnař/studnařka'),
    pekarna: dvojice('pekař/pekařka, cukrář na buchty/cukrářka na buchty, prodavač pečiva/prodavačka pečiva'),
    kavarna: dvojice('kavárník/kavárnice, číšník/číšnice, pražič kávy/pražička kávy'),
    kolonial: dvojice('hokynář/hokynářka, prodavač/prodavačka, skladník/skladnice'),
    cukrarna: dvojice('cukrář/cukrářka, zmrzlinář/zmrzlinářka, zdobič dortů/zdobička dortů'),
    kvetinarstvi: dvojice('květinář/květinářka, vazač kytic/vazačka kytic'),
    knihkupectvi: dvojice('knihkupec/knihkupkyně, rádce přes detektivky/rádkyně přes detektivky'),
    latky: dvojice('obchodník s látkami/obchodnice s látkami, krejčí/švadlena, střihač/střihačka'),
    hospoda: dvojice('hostinský/hostinská, kuchař/kuchařka, výčepní/výčepní'),
    kino: dvojice('promítač/promítačka, uvaděč/uvaděčka, pokladní/pokladní'),
    trziste: dvojice('trhovec/trhovkyně, prodavač zeleniny/prodavačka zeleniny, sýrař/sýrařka, medař/medařka'),
    pole: dvojice('rolník/rolnice, traktorista/traktoristka, hlídač strašáka/hlídačka strašáka'),
    sad: dvojice('sadař/sadařka, česáč jablek/česáčka jablek, moštař/moštařka'),
    mlyn: dvojice('mlynář/mlynářka, mlynářský pomocník/mlynářská pomocnice'),
    statek: dvojice('hospodář/hospodyně, chovatel slepic/chovatelka slepic, pasák koz/pasačka koz'),
    skolka: dvojice('učitel ve školce/učitelka ve školce, školkový kuchař/školková kuchařka'),
    skola: dvojice('učitel/učitelka, ředitel školy/ředitelka školy, školník/školnice, tělocvikář/tělocvikářka'),
    ordinace: dvojice('lékař/lékařka, zdravotní bratr/zdravotní sestra'),
    posta: dvojice('pošťák/pošťačka, úředník u přepážky/úřednice u přepážky'),
    hasici: dvojice('hasič/hasička, řidič cisterny/řidička cisterny, velitel hasičů/velitelka hasičů'),
    knihovna: dvojice('knihovník/knihovnice, předčítač pohádek/předčítačka pohádek'),
    vodojem: dvojice('vodohospodář/vodohospodářka, opravář trubek/opravářka trubek'),
    nadrazi: dvojice('výpravčí/výpravčí, průvodčí/průvodčí, strojvedoucí/strojvedoucí'),
    hala: dvojice('trenér/trenérka, správce haly/správkyně haly, rozhodčí/rozhodčí'),
    kostel: dvojice('varhaník/varhanice, zvoník/zvonička, kostelník/kostelnice'),
    radnice: dvojice('tajemník/tajemnice, matrikář/matrikářka, hlasatel obecního rozhlasu/hlasatelka obecního rozhlasu'),
    zamek: dvojice('kastelán/kastelánka, zámecký průvodce/zámecká průvodkyně, zámecký zahradník/zámecká zahradnice')
  };
  var stavy = {
    predskolak: ['předškolák', 'předškolačka'], dite: ['školák', 'školačka'],
    duchodce: ['důchodce', 'důchodkyně'], bez_prace: ['hledá práci', 'hledá práci']
  };

  /* ---------- povahy ---------- */
  function povaha(id, m, z, vety) { return { id: id, nazev: { m: m, z: z }, vety: radky(vety) }; }
  var povahy = [
    povaha('brucoun', 'bručoun', 'bručounka', `
      Dneska je hezky. Podezřele.
      Nestěžuju si. Jenom nahlas vyjmenovávám.
      Já bych tu lípu dal[|a] o metr vedle. Ale mě se nikdo neptá.
      Usmál[|a] jsem se v úterý. To musí stačit.
      Ta tráva roste moc nahlas.
      Kdybych neměl[|a] co vytknout, nevím, o čem bych mluvil[|a].`),
    povaha('optimista', 'optimista', 'optimistka', `
      @1-1 V noci nám napršelo do hrnku. Aspoň byl ráno plný!
      @3 Ujel mi autobus. Aspoň mám čas na koláč!
      @2 Půlka zahrádky vzešla. A ta druhá se určitě chystá.
      Zase jsem zabloudil[|a] a zase jsem objevil[|a] něco hezkého.
      @2 Ta skvrna na stropě vypadá jako srdíčko. Nechám ji tam.
      Spadl[|a] jsem do kopřiv. Aspoň mi není zima.
      Dneska se něco povede. Jenom ještě nevím co.`),
    povaha('zvedavec', 'zvědavec', 'zvědavka', `
      @1-1 Stany mají tenké stěny. Já za to nemůžu, já jenom nespím.
      Já neposlouchám. Já mám jenom tiché boty.
      @2 Záclona se mi hýbe sama. To dělá průvan.
      @2 U Koláčků se svítilo do jedenácti. Jenom tak říkám.
      Tohle nesmíš nikomu říct. Já už to řekl[|a] všem.
      Kam jdeš? S kým? A co máš v té tašce?
      @2 Nejvíc novin se dozvím ve frontě na rohlíky.`),
    povaha('kutil', 'kutil', 'kutilka', `
      @1-1 Zlomila se vařečka. Teď máme dvě krátké a obě míchají.
      @1-1 Z odřezků jsem udělal[|a] stoličku. Zatím pro nohu, a to jednu.
      To nevyhazuj! Z toho bude držák na držák.
      @2 Zbyly mi tři šroubky. Skříň stojí, takže byly navíc.
      Na tohle nepotřebuju návod. Na opravu potom možná jo.
      @2 Tu poličku jsem měřil[|a] dvakrát. Pokaždé jinak.
      @2 Provázek, drát a trpělivost. Na tom stojí celý náš dům.
      @2 Sousedovi vrže branka v C dur. Chystám se ji přeladit.`),
    povaha('zahradkar', 'zahrádkář', 'zahrádkářka', `
      @1-1 Zasadil[|a] jsem první řádek. Zajíc přišel na kolaudaci.
      @1-1 Tahle hlína je tak dobrá, že bych ji nejradši osolil[|a].
      @2 Rajčatům povídám, co je nového. Okurky to nezajímá.
      Slimáci mají u mě rezervaci na osmou večer.
      @2 Letos nesázím cukety. Tak jenom čtyři.
      Kdo ti řekne, že kompost nevoní, ten ho nepochopil.
      @2 Sousedova mrkev je delší. Ale moje má lepší povahu.
      @2 Za nehty mám půl záhonu a jsem na to hrd[ý|á].`),
    povaha('labuznik', 'labužník', 'labužnice', `
      @1-1 K čaji patří něco sladkého. Zatím to bývá druhý čaj.
      @1-1 Kotlík má duši. Já mám lžíci. Rozumíme si.
      @1-1 Mám hlad i po obědě. Říkám tomu výhled do budoucna.
      @2 Svíčková se nejí. Se svíčkovou se rozmlouvá.
      @2 Držím dietu. V levé ruce. V pravé mám koláč.
      @2 Knedlík se krájí nití. O tom nehodlám diskutovat.
      @2 Po obědě je nejlepší chvíle probrat večeři.
      Tu omáčku bych poznal[|a] i poslepu a s rýmou.
      @2 Dort se má jíst, dokud se na tebe dívá.`),
    povaha('sportovec', 'sportovec', 'sportovkyně', `
      @1-1 Nosím klády na čas. Ty těžší měřím kalendářem.
      @1-1 Rozcvička u ohně! Dřepy se dělají samy, kvůli kouři.
      Dneska už třetí kolečko kolem rybníka. Kachny mi fandí.
      @2 Schody beru po dvou. Dolů radši po jednom.
      @2 Kdo je u kapličky poslední, nese nákup!
      @2 Protahuju se i ve frontě. Lidi mi uhýbají.
      @3 Trefil[|a] jsem koš od poloviny hřiště. Viděl to jenom kos.
      Bolí mě svaly, o kterých jsem ani nevěděl[|a].`),
    povaha('ospalec', 'ospalec', 'ospalka', `
      Já nespím. Kontroluju víčka zevnitř.
      @2 Budík zvonil. Vyslechl[|a] jsem ho a neuznal[|a].
      Ráno je krásné. Slyšel[|a] jsem o něm.
      Lehl[|a] jsem si na chvilku a ona byla středa.
      @2 Ta lavička je tvrdá akorát na dvacet minut.
      @2 Kdo vymyslel kohouty, ten asi neměl polštář.`),
    povaha('punctickar', 'puntičkář', 'puntičkářka', `
      @1-1 Kolíky mám zaražené v pravém úhlu. Tráva už ne, na té pracuju.
      @2 Ten patník je o dva centimetry šikmo. Špatně se mi kolem něj chodí.
      Ponožky mám srovnané podle barvy a zásluh.
      @2 V 7.42 vyrážím. V 7.43 už bych běžel[|a].
      @2 Trávník jsem dostříhal[|a] nůžkami. Teď je to ono.
      Mám seznam seznamů. Je na něm i on sám.
      Kdo vrátil hrábě zuby nahoru, ať se přihlásí.`),
    povaha('romantik', 'romantik', 'romantička', `
      @1-1 Počítáme hvězdy. Zůstaneme tu, dokud nevyjde celé číslo.
      @2 Sbírám západy slunce. Nezaberou v bytě žádné místo.
      @2 Vylisoval[|a] jsem si kopretinu do jízdního řádu.
      @2 Světlo v cizích oknech mám r[ád|áda]. Vypadá jako přání dobré noci.
      Napsal[|a] jsem básničku o rybníku. Rybník mlčel. Dojetím.
      @2 Dva hrnky na jednom stole. Víc zařízení dům nepotřebuje.
      Dopisy píšu rukou. Do každého zabalím kousek dnešního světla.`),
    povaha('sprymar', 'šprýmař', 'šprýmařka', `
      @1-1 Schoval[|a] jsem dědovi kolík. Teď bydlí v dece.
      @1-1 Naučil[|a] jsem ozvěnu se smát. Teď nevím, kdo začal.
      @2 Prohodil[|a] jsem sousedům rohožky. Čekám, kdy si všimnou.
      @2 Víš, proč slepice přešla náves? Protože má u kapličky známou.
      @2 Na dveře jsem dal[|a] ceduli „K sobě“. Otevírají se od sebe.
      @3 Trpaslíkovi jsem dal[|a] brýle. Prý teď vypadá jako účetní.
      Vážně umím být taky. Ale chytají mě z toho křeče.
      @2 Nejlepší vtip je ten, co ti dojde až doma u polívky.`),
    povaha('setrilek', 'šetřílek', 'šetřilka', `
      @1-1 Jedna sirka, tři ohně. Kdo umí víc?
      Provázek se nevyhazuje. Provázek čeká.
      @3 Koupil[|a] jsem to ve slevě. Teď zjišťuju, co to je.
      @2 Sáček od rohlíků má u mě sedm životů.
      Peníze nejsou všechno. Proto si je pečlivě hlídám.
      @2 Na výlet si nosím vlastní vodu, vlastní řízek i vlastní stín.
      @3 Dvě koruny na chodníku! Dnešek končí v zisku.`),
    povaha('knihomol', 'knihomol', 'knihomolka', `
      @1-1 Čtu u ohně. Každá stránka voní jinak uzeně.
      Ještě kapitolu a jdu spát. Tohle říkám od večeře.
      Polívka vystydla na straně sto dvanáct.
      @3 Na dovolenou beru tři knížky a pro jistotu ještě kufr knížek.
      @2 Vím, kdo je pachatel. Ale zahradníkovi to neříkej.
      @2 Záložku mám z účtenky. Účtenku mám za knížku.
      @2 Čtu i za chůze. Obecní lampy už znám jménem.`),
    povaha('houbar', 'houbař', 'houbařka', `
      Kde rostou? V lese. Přesněji to ode mě neuslyšíš.
      V košíku mám hřib, dva klouzky a cizí rukavici.
      Kdo vstává po páté, ten sbírá jenom stopky.
      Voní to mechem. Zítra jdu. Nikomu ani slovo.
      Moje tajné místo zná už celá rodina, ale tváří se, že ne.
      Bedla v trojobalu. To je řízek, co sám vyrostl.`),
    povaha('vedator', 'vědátor', 'vědátorka', `
      Zkoumám, proč chleba padá namazanou stranou dolů. Už mám čtrnáct vzorků.
      Spočítal[|a] jsem, že rybník měří 412 kachen. Kachny to chtějí přeměřit.
      Žížala nemá uši. A přesto se mnou má trpělivost.
      Změřil[|a] jsem stín lípy. V poledne se krčí.
      Můj pokus se povedl! Teď ještě zjistit, co to bylo za pokus.
      Hvězdy jsou obrovské. Jen se drží skromně zpátky.`),
    povaha('muzikant', 'muzikant', 'muzikantka', `
      @1-1 Bubnuju na kotlík. Večeře tím chytá rytmus.
      @2 Hraju na harmoniku. Sousedi hrají, že nejsou doma.
      @2 Vrata od stodoly vržou čisté béčko. Škoda jich na zavírání.
      @3 Nejvěrnější publikum mám v koupelně. Je to mýdlo.
      Žáby u rybníka dneska zase táhly druhý hlas.
      @2 Buben jsem dostal[|a] k narozeninám. Děda se kvůli tomu odstěhoval na zahradu.
      Kdo neumí tleskat do rytmu, může u nás držet noty.`),
    povaha('stydlin', 'stydlín', 'stydlínka', `
      @1-1 Postavil[|a] jsem si stan kousek stranou. Ale vchodem k vám.
      Já jenom… to je jedno. Hezký den.
      @2 Pozdravil[|a] jsem první. Srdce mi bušilo až ke kapličce.
      Radši přijdu dřív, než přijdou všichni. A pak zase půjdu.
      @2 Napekl[|a] jsem pro sousedy. Leží to za dveřmi. Zazvoníš ty?
      @2 S kočkou se mi mluví dobře. Neskáče mi do řeči.
      Kdyby se někdo ptal, mám se tu moc hezky. Potichu.`),
    povaha('vypravec', 'vypravěč', 'vypravěčka', `
      To bylo tenkrát v létě. No, ono je tu pořád léto.
      Zkrátím to. Začnu pradědečkem.
      Ta štika byla takhle velká! Počkej, musím odložit tašku.
      Každá historka se dá vyprávět dvakrát. Podruhé je delší.
      Kde jsem to skončil[|a]? U toho trakaře. Nebo u té husy?
      Pravda je to skoro celá. Zbytek je taky pěkný.`)
  ];

  /* ---------- běžné věty ---------- */
  var vety = {
    dopoledne: radky(`
      @1-1 Vařím čaj z toho, co rostlo u stanu. Zatím chutná odvážně.
      @1-1 Nosíme klády. Já nosím hlavně ten povzbudivý konec.
      @1-1 Mapa říká, že tu nic není. Mapa nás ještě nezná.
      @1-1 Natahujeme provázky. Zakopává se o ně už docela plynule.
      @2 Nakoupeno, zameteno, drby probrány. A není ani deset.
      @2 Na návsi je fronta. Nikdo neví na co, ale stojíme.
      @3 Prádlo vlaje, brambory se loupou a rádio jim zpívá.
      Druhá snídaně je základ slušného dopoledne.
      @2 Listonoš nese dneska samé dobré zprávy. Jde se mu nalehko.
      @2 Slunce už se opřelo o plot. Plot drží.
      Měl[|a] jsem plán na celý den. Rozlil[|a] jsem na něj čaj.
      Ranní drb už povyrostl o jednu postavu a psa.
      @2 Než se uvaří polívka, oběhnu záhony.
      @2 Slepice snesly tři vejce. Jedna z nich to pořád vypráví.
      Dopoledne je na práci. Radši mu nestojím v cestě.
      @2 Od kapličky ke krámu jsem potkal[|a] sedm známých. A byl oběd.`),
    odpoledne: radky(`
      @1-1 Po obědě se lehá do trávy. Tráva s tím nemá problém.
      @1-1 Borůvky se sbírají do hrnku. Tenhle hrnek je pořád prázdný.
      @1-1 Hledáme, kdo má kladivo. Má ho ten, kdo hledá nejhlasitěji.
      @2 Po obědě ztěžkla víčka i židle.
      Stín pod lípou se dneska pronajímá po čtvrthodinách.
      Kdo mi řekne, kam mizí hodina mezi druhou a třetí?
      @2 Káva, bábovka a výhled na cizí práci.
      Děti stavějí hráz. Potok s nimi vyjednává.
      @2 Mouchy mají sraz u nás v kuchyni.
      @2 Zavařuju rybíz. Mám ho i na loktech.
      Šlofík se protáhl. Je ještě pořád dneska?
      @2 Soused seká trávu a já na to dohlížím. Ze stínu.
      @2 Vyndal[|a] jsem si židli před dům. Tím můj program končí.
      Meloun jsme chladili v rybníku. Odplaval, ale vrátil se.
      @2 Vzduch se tetelí a kočka teče z parapetu.`),
    novy: radky(`
      @1-1 Přijel[|a] jsem s jedním uzlem. Druhý mám na provázku.
      @1-1 Hned mi dali do ruky lopatu. Beru to jako přivítání.
      @1-1 Prý postavte si stan, kde chcete. Kde je začátek?
      @2 Ještě mám hrnce v krabici, ale už znám tři recepty na bábovku.
      @2 Vybaluju. Zatím jsem [našel|našla] budík, sítko a jednu botu.
      Tady lidi zdraví! Nejdřív jsem se ohlížel[|a], koho myslí.
      @2 První noc v novém. Strop vrže přátelsky.
      @2 Kam se tu chodí pro rohlíky? A kam pro novinky?
      @2 Ztratil[|a] jsem se cestou domů. Bydlím za rohem.
      @2 Sousedi přinesli chleba, sůl a koláč. A zůstali do desíti.
      @2 Klíč mám teprve chvíli a už vím, kdo u nás dřív bydlel. Pavouk.
      Stěhovat se bylo hrozné. Bydlet je krásné.
      @2 Okno do návsi! Dřív jsem míval[|a] výhled na zeď.
      @2 Kytku jsem vezl[|a] na klíně celou cestu. Už se rozkoukává.
      Zatím si pletu jména, ale psy už umím všechny.`),
    rano: radky(`
      @1-1 Vylezl[|a] jsem ze stanu pozpátku. Den začal zády ke mně.
      @1-1 Kdo rozdělá oheň, ten má čaj první. Dneska jsme čekali všichni.
      @1-1 Ráno je v lese ticho. Tedy až na datla, sojku a dědu.
      @1-1 Do bot se mi nastěhovala žába. Snídaně se posouvá.
      @2 Dobré ráno! Rohlíky ještě pálí do prstů.
      @2 Kohout začal o čtvrt hodiny dřív. Asi má novou směnu.
      Rosa mi vlezla do bot. Zase.
      @2 První káva je pro mě, druhá pro lidstvo.
      @2 [Šel|Šla] jsem pro noviny v pantoflích a potkal[|a] celou ves.
      @2 Slunce už šťouchá do okna. Tak jo, vstávám.
      Mám každou ponožku jinou, ale náladu dobrou.
      @3 Vlaštovky měly poradu na drátě. Usnesení neznám.
      @2 Vstal[|a] jsem tak brzo, že čekám, až otevřou pekárnu.
      Nad rybníkem se válí mlha. Závidím jí to.
      @2 Zalil[|a] jsem kytky i pravou nohu.
      @2 Konvice píská, kočka zpívá, já hledám brýle.
      Ráno je pěkná věc. Jenom by mohlo začínat po obědě.`),
    vecer: radky(`
      @1-1 U ohně se zpívá. Slova neznáme, zato je umíme nahlas.
      @1-1 Kouř šel celý večer za mnou. Asi se mu líbím.
      @1-1 Placka upadla do popela. Říkáme tomu koření.
      Cvrčci už zkoušejí. První housle trochu spěchají.
      @2 Zlaté světlo na omítce. Na tohle si vždycky počkám.
      @2 Sedím na schodech a nic. Je to výborný program.
      @2 Od sousedů voní bramboráky. Zvažuju návštěvu.
      Stíny jsou delší než moje seznamy úkolů.
      @2 Děti se svolávají domů. Už potřetí.
      @2 Zavřel[|a] jsem slepice. Jedna mi popřála dobrou noc.
      Večer se nemá spěchat. Ani s umýváním nádobí.
      Netopýři nastoupili do služby. Přesně na čas, jako obvykle.
      @2 Lavička ještě hřeje po celém dni.
      Obloha má barvu meruňkové marmelády.
      @2 Ještě jednou obejdu náves a jdu si lehnout.`),
    noc: radky(`
      @1-1 Něco šustí u stanu. Doufám, že je to jenom ten medvěd od včerejška.
      @1-1 V táboře chrápe pět lidí a každý v jiném jazyce.
      @1-1 Oheň dohořívá a hvězdy přebírají službu.
      Pššt. I rybník už spí.
      Nemůžu usnout. Počítám ovce a pořád mi jedna chybí.
      @3 Hvězd je tolik, že by na ně nestačila ani naše účetní.
      @3 Lednička si brouká. [Šel|Šla] jsem jí dělat společnost.
      @2 Kdo to svítí na půdě? Aha, měsíc.
      Žáby mají noční koncert. Vstup volný, odchod nemožný.
      @2 V noci je slyšet, jak ves oddychuje.
      Sova houkla dvakrát. Beru to jako dobrou noc.
      @2 Jdu se jen napít. Ten koláč mi vlezl do cesty.
      @2 Peřina je na léto teplá, ale bez ní se bojím komárů.
      Zítra vstanu brzo. Tohle říkám každou noc.
      @2 Pod lampou tančí můry. Mají to nacvičené.`),
    bez_prace: radky(`
      @1-1 Práce tu bude, jen co ji postavíme.
      @1-1 Umím pískat na prsty a vázat uzly. Jeden z nich i rozvázat.
      Hledám práci. Ona mě zatím ne.
      Umím vařit, počítat i mlčet. Hodí se to někam?
      Zatím pracuju jako poradce holubů. Bez nároku na mzdu.
      @2 Životopis mám hotový. Je v něm i soutěž v jedení knedlíků.
      @2 Kdyby tu otevřeli nějaký krám, hned se hlásím.
      @2 Doma už je uklizeno tak, že se bojím sednout.
      Mám dvě ruce a obě se nudí.
      Volno je fajn. První týden.
      @2 Přeskládal[|a] jsem kůlnu podle abecedy. Potřebuju zaměstnání.
      Klidně budu i zametat. Koště mám svoje a zkušené.
      Nabídku beru od úterka. V pondělí mi to nesluší.
      Ruce v kapsách mě už přestaly bavit.`),
    prace: radky(`
      @1-1 Dneska jsme postavili půlku stěny. Zítra ji postavíme správně.
      @1-1 Přestávka! Kdo poslední upustí kládu, vaří čaj.
      @2 V práci dobře. Šéf dneska dvakrát kývl.
      Svačinu jsem snědl[|a] v devět. Do oběda daleko.
      Práce mi šla od ruky. Ta druhá zatím držela svačinu.
      @2 Zákazník má vždycky pravdu. Jenom ji někdy dlouho hledá.
      Pracovní zástěru mám starší než některé kolegy.
      Padla! Mizím dřív, než si to někdo rozmyslí.
      Kdo chválí mou práci, dostane ode mě sušenku.
      Práce neuteče. Už jsem ji zkoušel[|a] zahnat.
      Celý den na nohou. Večer patří lavoru.
      @2 Porada trvala hodinu. Usnesli jsme se na koláčích.
      @2 Dneska jsem povýšil[|a] na hlavního hledače tužky.
      @2 Mám svou práci r[ád|áda]. Hlavně kolem výplaty.
      Dělám pomalu, ale zato to dělám jenom jednou.`),
    skola: radky(`
      @3 Dneska jsme měřili tělocvičnu lipovými listy.
      @3 Kružnice mi vyšla hranatá. Prý je to výjimečné.
      @3 Ve sborovně mizí křída. Podezírají zeměpisáře.
      @3 O přestávce se u nás obchoduje s jablky a tajemstvím.
      @3 Zvonek zazvonil o minutu dřív. Hrdina!
      @3 K obědu je koprovka. Fronta je podezřele krátká.
      @3 Na výletě jsme se neztratili. Jenom trochu prodloužili trasu.
      @3 V přírodopisu přišel na návštěvu opravdový ježek.
      @3 Vysvědčení mám na lednici. Vzadu, ale na lednici.
      @3 Slohová práce na téma „Můj strom“. Napsal[|a] jsem ji ve větvích.
      @3 Násobilka sedmi vede do kopce. U sedm krát osm odpočívám.
      @3 Školní zahrada má tři ředkvičky a dvacet hlídačů.`),
    dite: radky(`
      @1-1 Mám klacek. Je to meč, vařečka i kůň. Podle potřeby.
      @1-1 Tady se nemusí uklízet pokojíček! Žádný tu totiž není.
      @1-1 Medvědi se bojí dětí. Říkal[|a] jsem jim to osobně.
      Já nejsem mal[ý|á]. Já jsem jenom daleko.
      Mám v kapse šneka. Jmenuje se Závodník.
      @2 Večeři nechci. A co je?
      @2 Pod postelí nikdo není. Ptal[|a] jsem se ho.
      @3 Až vyrostu, budu bagr.
      Babička říkala, že můžu. Která, to neřeknu.
      Postavil[|a] jsem skrýš. Vchod je tajný, i přede mnou.
      Vypadl mi zub! Teď umím pískat i do polívky.
      Ta kaluž vypadala mělčí. Boty už vědí, jak to bylo.
      @3 Umím počítat do sta. Trvá to přesně jednu cestu ke školce.
      @2 Mravenci mají taky náves. Hodil[|a] jsem jim drobek.
      Nejsem špinav[ý|á]. To je opálení.
      Proč je rybník mokrý?`),
    duchodce: radky(`
      @1-1 Spím na zemi jako za mlada. Vstávám jako za stara.
      @1-1 Poradím každému, jak se rozdělává oheň. Zápalky má vnuk.
      @2 Nemám čas. Jsem přece v důchodu.
      Brýle mám na čele. Vím o tom. Teď už ano.
      Za nás byla lípa taková malá. Já taky.
      @2 Na lavičce mám svoje místo. Je tam důlek.
      @2 Křížovku mám celou, jenom řeka na pět mi teče jinam.
      @3 Vnoučata mi nastavila telefon. Od té doby štěká.
      @2 Do obchodu jdu deset minut. Zpátky dvě hodiny, kvůli známým.
      Recept ti řeknu, ale množství si musíš domyslet.
      @2 Zahradu si už jenom řídím. Z křesla.
      Bonbony v kapse mám pro děti. A pro sebe.
      Ráno cvičím. Zvednu hrnek a zase ho položím.
      Pamatuju si všechno. Jenom ne to, kam jsem to dal[|a].`),
    nalada_dobra: radky(`
      @1-1 Louka, rybník, polívka z kotlíku. Kdo má víc?
      @1-1 Nemáme skoro nic a mně to vůbec nechybí.
      @1-1 Poprvé mi došlo, že už neříkám „tábor“, ale „doma“.
      Mně se tady líbí čím dál víc. Nikam nejdu.
      @2 Dneska jsem si pískal[|a] i do schodů.
      @2 Všechno, co potřebuju, mám kousek od domu.
      @2 Sousedi zdraví, jablka zrají. Co víc si přát?
      @2 Kdyby byla nálada koláč, měla by dneska i drobenku.
      Napsal[|a] jsem bratranci, ať se přistěhuje. A ať přiveze stůl.
      @2 Starostové to tu vedou pěkně. Ale neříkej jim to, zpychnou.
      @2 Takhle nějak jsem si to maloval[|a]. Jenom s menší kočkou.
      Mám chuť obejmout lípu. Už jsem to vlastně udělal[|a].
      I pondělí tu chutná jako sobota.
      Tady bych klidně i zestárl[|a]. Ale nespěchám.
      @2 Otevřu okno a hned mě někdo zve na kafe. Zavřít ho nestíhám.`),
    nalada_spatna: radky(`
      @1-1 Spím na kořeni. Podle toho taky vypadá moje nálada.
      @1-1 Kdo snědl moje borůvky? Já to zjistím. Podle zubů.
      Dneska bych radši byl[|a] kámen.
      @2 Něco tu chybí. A tentokrát to nejsou klíče.
      Nemám svůj den. Kdo ho našel, ať ho vrátí.
      @2 Koláč pomohl jen napůl. Zkusím druhou půlku.
      Kufr jsem nesbalil[|a]. Ale podíval[|a] jsem se na něj.
      Je mi nějak šedivo, i když svítí sluníčko.
      Trucuju. Prosím nerušit, nebo jenom trochu.
      Nic se neděje. A to je právě ono.
      Usměju se, až bude na co. Dejte mi vědět.
      @2 Ves je hezká, ale chtělo by to do ní šťouchnout.
      @2 I kohout zněl dneska otráveně.
      Dneska mluvím jenom s kompostem.`),
    chybi_zelen: radky(`
      @1-1 Kolem je les, ale u nás doma jenom kolíky.
      @1-1 Ani kousek stínu na šlofík. Schovávám se za kládu.
      @2 Jediný strom, co z okna vidím, je na kalendáři.
      @2 Ptáci sedí na okapu. Větev nikde.
      Stín tu mám jenom vlastní.
      @2 Potřeboval[|a] bych něco zeleného. A nemyslím plot.
      Včela ke mně zabloudila a zase s omluvou odletěla.
      @3 Kam si mám lehnout s knížkou? Na obrubník?
      Kousek trávy by neuškodil. Mně ani housenkám.
      @3 Kytku mám jenom na tapetě a ta nevoní.
      Lípa by tu slušela. Klidně i mladá, já počkám.
      @2 V poledne to tu praží jako na plechu s buchtami.
      @2 Můj kaktus se cítí osaměle.
      Chybí mi šumění. Dělám si ho pusou.`),
    chybi_obchod: radky(`
      @1-1 Vyměnil[|a] jsem knoflík za hrst hrášku. Teď mi padají kalhoty.
      @1-1 Došla nám sůl. Polívka se snaží, ale je na to sama.
      @1-1 Nejbližší krám je tři dny cesty zpátky. Tak nic.
      Pro sůl chodím tak daleko, že se cestou zapotím do slana.
      @2 Ve spíži mám dvě okurky a ozvěnu.
      @2 Kdyby tu byl krám, nemusel[|a] bych tolik kamarádit s ředkvičkou.
      @2 Půjčuju si vajíčka u sousedů. Už mi vedou sešit.
      @2 Došlo máslo. Doma vládne napětí.
      Utratil[|a] bych pár korun, ale není kde.
      @2 Nákupní taška se mi doma nudí na věšáku.
      @2 Chleba si peču [sám|sama]. Zuby to nechválí.
      @2 Kousek od domu nějaký krámek a budu jako vyměněn[ý|á].
      @2 Dneska byla k obědu rýže. A k ní rýže.
      @2 Na nákup vyrážím s batohem a zásobou na cestu.
      @2 Seznam na nákup mám. Teď ještě ten obchod.`),
    chybi_zabava: radky(`
      @1-1 Hrajeme kuželky. Kuželky jsou šišky a koule je taky šiška.
      @1-1 Večer se vyprávějí příběhy. Ten o vařečce už znám nazpaměť.
      @2 Včera jsem se díval[|a], jak schne plot. Napínavé.
      @3 Přečetl[|a] jsem i návod k pračce. Konec mě zklamal.
      Kam se tu chodí za zábavou? Aha. Tak já půjdu spát.
      Neděle je tu dlouhá jako tři pondělky.
      Míč mám. Kamarády mám. Kam s nimi?
      Už znám všechny mraky osobně.
      @2 Hraju pexeso [sám|sama] se sebou a pořád prohrávám.
      Chtělo by to něco, kde se dá pořádně zatleskat.
      @2 Největší událost týdne? Spadla hruška.
      Tancoval[|a] bych, ale chybí parket, muzika a lidi.
      @2 Nudou jsem srovnal[|a] příbory podle velikosti.
      Děti házejí šišky do kýble. Zatím vede kýbl.`),
    chybi_sluzby: radky(`
      @1-1 Myjeme se v potoce. Potok se tomu směje, je studený.
      @1-1 Pro vodu se chodí daleko a s vodou ještě dál.
      Dopis dědovi musím donést osobně. Rovnou mu ho i přečtu.
      @2 Třísku mi vyndal soused. Kleštěmi na hřebíky.
      @2 Balík na mě čeká tři vesnice daleko. Snad mu není smutno.
      @2 Voda teče, když se jí chce. Dneska neměla náladu.
      Kdo se tu má starat o děti, když jsou všichni v práci?
      @2 Knížku si tu nemám kde půjčit. Čtu etikety.
      Kdyby hořelo, máme dva kýble. Jeden je děravý.
      @3 Na razítko jedu půl dne. Je to pak hodně vzácné razítko.
      @2 Ve vsi nás přibývá. Úřední hodiny má zatím jenom kočka.
      @3 Školní cesta je delší než vyučování.
      @2 Rada od sousedky je dobrá. Rada od odborníka by byla lepší.
      @2 Něco užitečného by to tu chtělo. Třeba s okýnkem.`),
    chybi_cesta: radky(`
      @1-1 Kudy domů? Druhým blátem doleva.
      @1-1 Tudy vede cesta. Zatím to ví jenom liška a já.
      @1-1 Šli jsme zkratkou. Pozdravujeme z lesa.
      @2 K domu se chodí přes kopřivy. Trénuju skok daleký.
      @2 Listonoš mě hledal dvakrát. Podruhé s kompasem.
      Kousek cesty by to chtěl. Moje boty by hlasovaly pro.
      Trakař se mi zapíchl v trávě a už tam bydlí.
      @2 Návštěvy mi volají ze zatáčky, že dál to nejde.
      @2 Mám dům, mám vrata. Jenom k nim nic nevede.
      @2 Kolo si domů nosím na zádech.
      @2 Slepice tu vyšlapaly pěšinu. Zatím vede ke zrní.
      @2 Každý nákup je u nás malá výprava.
      @2 Kudy ke mně? Za hruškou doleva a pak věřit.
      @3 Autem ne, na kole ne, na oslu snad.
      @2 Mít tak pod nohama kousek dlažby!`),
    chybi_bydleni: radky(`
      @1-1 Spíme na střídačku. Já mám směnu od dvou.
      @1-1 Další vůz už stojí za lesem a ptá se, jestli máme místo.
      Sestřenice by se přistěhovala hned. Ale kam?
      @2 Všechny domy jsou plné. I ta bouda u jabloně má nájemníka.
      @2 Na jedno prázdné okno je u nás pět zájemců a kočka.
      Ptali se tu mladí po bydlení. Nabídl[|a] jsem jim limonádu.
      @2 Kdyby se přistavěl dům, hned by bylo koho zdravit.
      Práce by byla, jen ji nemá kdo dělat.
      @2 Bratranec spí na gauči. Už třetí měsíc na návštěvě.
      @2 Jedna nová střecha by se tu uživila.
      @3 Stěhovák projel vsí a zase odjel. Neměl kde zastavit.
      @2 Dům by to chtělo. Klidně malý, hlavně s kamny a sousedy.
      @2 Naše ves je oblíbená. Praská ve švech.
      @2 Kdo přijede pozdě, toho uložíme leda do sena.`),
    daleko_prace: radky(`
      @1-1 Do práce chodím přes les. Dneska mě vedla liška.
      @1-1 Práci mám za lesem a les mám proti sobě.
      Do práce chodím tak dlouho, že se cestou stihnu vyspat.
      @2 Ráno vycházím, v poledne přicházím. Skoro.
      Boty mi vydrží měsíc. Pak už znají cestu samy.
      @2 Než dojdu domů, zapomenu, co mě v práci rozčílilo.
      @2 Kdybych bydlel[|a] blíž, snídal[|a] bych doma a vsedě.
      Cestou do práce jsem poznal[|a] každý kámen. Dva mají jména.
      Svačinu jím ve třetině cesty. Oběd ve dvou třetinách.
      Práce mě baví. To chození k ní už míň.
      @2 Kolega to má za rohem. Nemluvím o tom. Jenom pořád.
      Nachodil[|a] jsem toho tolik, že už bych byl[|a] u moře.
      @2 Nějaká práce blíž k domu by se nenašla?
      Než dorazím, mám po směně i po náladě.`),
    nova_stavba: radky(`
      @1-1 Stojí to! A nikdo to nemusí držet!
      @1-1 Voní to dřevem. [Obešel|Obešla] jsem to třikrát a pořád se mi to líbí.
      @1-1 Včera kláda, dneska roh. Zítra tam bude někdo klepat.
      @2 To je ale novinka! Voní to maltou a prkny.
      Už jsem se byl[|a] podívat. Dvakrát. Dneska.
      Stálo to tu včera? Nestálo! Nebo jo?
      @2 Pěkná práce. Já bych jenom posunul[|a] okno. A komín.
      @2 Dědové u plotu tu stavbu schválili. Víc razítek netřeba.
      @2 Konečně se je zas na co dívat cestou na nákup.
      @2 Lešení už je pryč. Škoda, zvykl[|a] jsem si.
      Hned jsem poznal[|a], že z té jámy něco bude.
      @2 Zedníci si pískali falešně, ale zdi mají rovné.
      @2 Sahal[|a] jsem na omítku. Ještě schne. Promiňte.
      @2 Naše ves roste jako kynuté těsto.
      @2 Ještě kytku do okna a bude to jako odjakživa.`),
    u_rybnika: radky(`
      @1-1 Myju v rybníku hrnec. Ryby dostávají polívku.
      @1-1 Kachny nás přijaly. Od včerejška chodí na snídani.
      Rybník je dneska hladký jako čerstvě vyžehlený.
      @2 Kachny dělají, že mě neznají. Dokud nevytáhnu rohlík.
      Hodil[|a] jsem žabku. Jenom jednu, ale s citem.
      Kapr vyskočil, koukl a zase si to rozmyslel.
      Voda studí jen do kolen. Dál už studí všude.
      @2 Vodníka jsem neviděl[|a]. Ale hrníčky tu zvoní.
      @2 Mám nohy ve vodě a starosti na břehu.
      @2 Žába sedí na leknínu a tváří se jako starosta.
      @2 Kdo chytá ryby, ten nemluví. Kdo mluví, ten kupuje filé.
      Rákosí šustí. Buď vítr, nebo tajná schůze.
      Tady se dobře přemýšlí. A ještě líp nepřemýšlí.
      Vážka mi přistála na nose. Skoro jsem nedýchal[|a].`),
    pes: radky(`
      @1-1 Pes hlídá tábor. Zatím hlavně to místo u kotlíku.
      Pes odnesl bačkoru. Vyjednáváme o výměně za piškot.
      Šli jsme na krátkou procházku. Pes hlasoval pro dlouhou.
      Kdo tu štěká na vlastní stín? No jo, náš.
      Hodil[|a] jsem klacek. Přinesl mi větší.
      @2 Pes ví, že má jít na místo. Místem myslí moji postel.
      @2 Celou ves zná podle čichu. Já jenom podle zvonků.
      Na povel „sedni“ si sedám já.
      @2 Vykopal díru až ke kořenům lípy. Prý hledal kost z loňska.
      @3 Pes je umytý. Koupelna, chodba a strop taky.
      @2 Kočka na zdi, pes pod zdí. Denně od tří do čtyř.
      @2 Vrtí ocasem tak, že shodil květináč. A pak druhý, z radosti.
      Psí oči jsem vydržel[|a] skoro minutu. Pak dostal šunku.`),
    jidlo: radky(`
      @1-1 Houby, voda, sůl a hodina trpělivosti. Večeře bude.
      @1-1 K obědu borůvky, k večeři borůvky. Zítra něco jiného: ostružiny.
      @1-1 Vejce jsme našli dvě. Teď ještě přesvědčit kachnu.
      @2 Dneska jsou švestkové knedlíky. Prosím nerušit do pěti.
      @2 Kynuté těsto uteklo z mísy. Chytili jsme ho u dveří.
      Do bramboračky patří houby, majoránka a trpělivost.
      @2 Kdo snědl poslední buchtu, ať vystoupí z davu.
      Okurkový salát vyřeší víc než porada.
      @2 V troubě voní bublanina. V domě se nedá soustředit.
      @2 Řízek je nejlepší studený, z papíru a na mezi.
      Přidal[|a] jsem kmín. Rodina se rozdělila na dva tábory.
      Babička říká „jenom ochutnej“ a nandá čtyři.
      @2 Rybízová šťáva: půlka v lahvích, půlka na stropě.
      Chleba s máslem a pažitkou. Hostina, co se vejde do dlaně.
      @2 Lívance se počítají na komíny, ne na kusy.`),
    sousede: radky(`
      @1-1 Sousedi jsou od nás na tři provázky. Slyšíme si i myšlenky.
      @1-1 Půjčil[|a] jsem sousedům sekeru a vrátilo se mi polínko. Pěkné.
      @1-1 Vedle ve stanu zpívají. Přidal[|a] jsem se přes plachtu.
      @1-1 Soused přišel na čaj. Já nemám čaj, on nemá hrnek. Sedíme.
      @1-1 Kdo tu nemá co dělat, ten drží druhému kládu.
      @2 Soused mi vrátil žebřík. O dvě příčky kratší.
      @2 Přes plot jsme probrali počasí, cukety i smysl života.
      @2 Od vedle zase zní trubka. Už skoro poznám, co hraje.
      @2 Půjčil[|a] jsem vejce a vrátila se mi bábovka. Půjčuju dál.
      @2 Sousedka ví o mém dni víc než já.
      @2 Máme společný plot a dvě různé verze, čí je.
      @2 Pozdravil[|a] jsem přes ulici a bylo z toho odpoledne.
      @2 Vedle sekají trávu. V neděli. Šeptem.
      @2 Nejlepší soused je ten, komu dozrávají třešně k nám.
      @2 Klíče mám pod rohožkou. Ví to jenom celá ulice.
      @2 Sousedovic kočka má u nás snídani, u nich večeři.
      @2 Zvoní soused. Buď vrací pilu, nebo si jde pro druhou.`),
    pocasi: radky(`
      @2 Teplo jako v peřině. Komu by se chtělo do práce?
      @2 Slepice jsou ve stínu. A ty se v počasí vyznají.
      Hřmělo jenom na zkoušku, pak si to nebe rozmyslelo.
      @2 Letní déšť trval tak akorát, než jsem sundal[|a] prádlo.
      Koleno mi hlásí slunečno. Druhé si není jisté.
      @3 Asfalt pálí, tráva chladí. Trasa je jasná.
      Obláček ve tvaru vařečky! Bude dobrý oběd.
      Vítr mi odnesl klobouk až k rybníku. Slušel kachně.
      V tomhle vedru taje i slušné vychování.
      @2 Dneska je dvacet pět ve stínu a stín je obsazený.
      Po dešti voní prach. Kdo to umí dát do lahvičky?
      @2 Modro od střechy ke střeše. Hlásím, že je hezky.`),
    hospoda: radky(`
      @2 Dneska má hospoda guláš. Potkám tam celou ves.
      @3 U stolu vzadu se řeší fotbal. Nikdo z nich neběžel od školy.
      @2 Jedna malinovka a jdu. Říkám to už od šesti.
      @2 Kdo prohraje v kartách, ten vypráví o štice.
      @2 Utopenci zrají, štamgasti taky.
      @2 Šipka zmizela v lustru. Hrajeme dál se dvěma.
      @2 Hostinský pozná, co si dám, podle toho, jak otevřu dveře.
      @2 Do hospody je to kousek. Domů taky, když je s kým jít.
      @2 U kulatého stolu mají na všechno řešení. Do desíti.
      @2 Kuchař si dneska zpívá. To bývá knedlík navíc.
      @2 Polívka je grunt a tady je ten grunt hluboký.
      @2 Psi pod stolem se znají líp než jejich páni.`)
  };
  // tatáž pole pod klíči, na které se ptá 20_sim.js
  vety.stastny = vety.nalada_dobra; vety.smutny = vety.nalada_spatna;
  vety.malo_zelene = vety.chybi_zelen; vety.bez_cesty = vety.chybi_cesta;

  /* ---------- přání: id | text | cíl | poděkování ---------- */
  function prani_(s) {
    return s.split('\n').map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) {
      var d = r.split('|||').map(function (x) { return x.trim(); });
      var c = d[2].split(' '), cil, u;
      if (c[0] === 'postav') { cil = { druh: 'postav', t: c[1] }; if (c[2]) cil.u = c[2]; }
      else if (c[0] === 'pocet') cil = { druh: 'pocet', t: c[1], n: +c[2] };
      else if (c[0] === 'cesta') { cil = { druh: 'cesta', t: c[1], n: +c[c.length - 1] }; if (c[3]) cil.okoli = c[2]; }
      else if (c[0] === 'blizko') cil = { druh: 'blizko', t: c[1], okoli: c[2] };
      else cil = { druh: 'vylepsi', t: c[1] };
      u = cil.druh === 'cesta' ? 1 : Math.max(odemceni(cil.t), cil.u ? odemceni(cil.u) : 1);
      if (cil.druh === 'vylepsi') u = Math.max(3, u + 1);
      if (cil.druh === 'pocet') u += cil.n >= 8 ? 2 : cil.n >= 5 ? 1 : 0;
      var p = { id: d[0], text: R(d[1]), cil: cil, diky: R(d[3]), min_uroven: Math.min(10, u) };
      var od = cil.druh === 'cesta' ? 1 : Math.max(dobaTypu(cil.t), cil.u ? dobaTypu(cil.u) : 1);
      p.doba = [od, 4];
      d.slice(4).forEach(function (x) { var z = rozsah(x); if (x === 'deti') p.deti = true; else if (z) p.doba = [Math.max(od, z[0]), Math.max(od, z[1])]; });
      return p;
    });
  }
  var prani = prani_(`
    lavicka_kolonial ||| Fronta v koloniálu je dlouhá. Lavička opodál by jí ubrala na délce. ||| postav lavicka kolonial ||| Teď se tu sedí tak hezky, že zapomínám nakoupit.
    lavicka_pekarna ||| Než se dopeče druhá várka, sedl[|a] bych si. Lavička u pekárny by stačila. ||| postav lavicka pekarna ||| Sedím, voní to a už jsem snědl[|a] i tu housku pro sousedku.
    lavicka_lipa ||| Lípa stín má, ale sednout si pod ni není na co. Co takhle lavička? ||| postav lavicka lipa ||| Spadl mi lístek do čaje. Přesně takhle jsem si to představoval[|a].
    lavicka_dum ||| Chtěl[|a] bych lavičku kousek od domu. Odtamtud je nejlíp vidět, kdo kam jde. ||| blizko lavicka dum ||| Už znám denní rozvrh všech, i veverky. Děkuju! ||| d:2-4
    lavicka_prace ||| Svačím ve stoje jako kůň. Nenašla by se u práce lavička? ||| blizko lavicka prace ||| Svačina vsedě chutná úplně jinak. Děkuju!
    lavicka_posta ||| Dopisy si chci číst hned, ne až doma. Chtělo by to lavičku u pošty. ||| postav lavicka posta ||| První dopis přečtený vsedě! Byla to složenka, ale stejně.
    lavicka_kaplicka ||| U kapličky je takový klid, že by se tam mělo dát sedět. ||| postav lavicka kaplicka ||| Seděl[|a] jsem tam hodinu a nic jsem nevymyslel[|a]. Nádhera.
    lavicka_hriste ||| Hlídat děti vestoje je sport. Prosím lavičku k dětskému hřišti. ||| postav lavicka detske_hriste ||| Děti lezou, já sedím. Konečně spravedlivé rozdělení.
    lavicka_kavarna ||| V kavárně bývá plno. Lavička poblízku by zachránila spoustu hrnků. ||| postav lavicka kavarna ||| Káva na lavičce! Holub se tváří, že jsme se domluvili.
    lavicka_nadrazi ||| Vlaky mají na čas vlastní názor. Na lavičce u nádraží by se s nimi líp nesouhlasilo. ||| postav lavicka nadrazi ||| Vlak měl dvacet minut zpoždění a mně to skoro přišlo málo.
    lavicka_psi_louka ||| Pes má na louce program na hodinu. Já bych si zatím sedl[|a]. ||| postav lavicka psi_louka ||| Pes běhá za mě, já sedím za něj. Funguje to výborně.
    lavicka_kostel ||| Před kostelem je slyšet každý tón varhan. Kdyby tam ještě byla lavička! ||| postav lavicka kostel ||| Koncert zdarma a z první řady. Děkuju!
    lavicky_4 ||| Důchodci mají pořadník na lavičku. Kdyby byly ve vsi čtyři, můžeme ho zrušit. ||| pocet lavicka 4 ||| Pořadník jsme slavnostně roztrhali. Vestoje. A pak jsme si sedli. ||| d:2-4
    lavicky_8 ||| Osm laviček a obejdu celou ves bez jediného funění. ||| pocet lavicka 8 ||| [Obešel|Obešla] jsem to. Trvalo to tři hodiny, ale nefuněl[|a] jsem. ||| d:2-4
    lampa_dum ||| Večer trefuju domů po hmatu. Lampa kousek od domu by mi pomohla. ||| blizko lampa dum ||| Dneska jsem poprvé odemkl[|a] svoje dveře, a ne sousedovy.
    lampa_hospoda ||| Od hospody se vracím přes záhon. Lampa by ten záhon zachránila. ||| postav lampa hospoda ||| Záhon děkuje, moje boty taky.
    lampa_posta ||| Večer házím dopisy do schránky naslepo. Jeden skončil v kopřivách. Lampu k poště? ||| postav lampa posta ||| Teď už vidím, kam píšu, i kam to házím.
    lampa_kaplicka ||| Kaplička je po setmění smutně neviditelná. Slušela by jí lampa. ||| postav lampa kaplicka ||| Svítí jako perníková. Večer tam chodím schválně oklikou.
    lampa_hriste_basket ||| Po západu slunce míříme na koš podle sluchu. Chtělo by to lampu! ||| postav lampa hriste_basket ||| Koš je zase vidět. Teď už není na co se vymlouvat.
    lampa_nadrazi ||| Poslední vlak a tma jako v botě. Pomohla by lampa u nádraží. ||| postav lampa nadrazi ||| Včera jsem vystoupil[|a] a hned poznal[|a], že jsem doma.
    lampa_knihovna ||| Čtu cestou z knihovny a za rohem mi dojde světlo. Lampa by zachránila děj. ||| postav lampa knihovna ||| Pod lampou jsem dočetl[|a] kapitolu. Přidali se dva kluci a můra.
    lampy_3 ||| Tři lampy a můžeme zrušit chození s baterkou v zubech. ||| pocet lampa 3 ||| Baterku jsem dal[|a] do šuplíku. Zuby si oddechly.
    lampy_6 ||| Šest lamp a z ptačí perspektivy budeme vypadat jako město. ||| pocet lampa 6 ||| Sovy si stěžují, ale jinak jsme všichni nadšení.
    lampy_10 ||| Mám sen: deset lamp a večerní korzo jako na promenádě. ||| pocet lampa 10 ||| Korzoval[|a] jsem v nejlepších botách. Zdravil[|a] jsem i lampy.
    zahon_dum ||| Z okna bych chtěl[|a] vidět něco barevného. Stačí záhon opodál. ||| blizko zahon dum ||| Pokaždé, když jdu kolem okna, musím se zastavit. Nic nestíhám.
    zahon_prace ||| U nás v práci kvete jenom účetnictví. Vešel by se někam blízko záhon? ||| blizko zahon prace ||| Celá směna chodí k záhonu na poradu. Výsledky jsou lepší.
    zahon_kaplicka ||| Ke kapličce patří kytky. Nejlíp rovnou celý záhon. ||| postav zahon kaplicka ||| Kopretiny drží stráž a dělají to svědomitě.
    zahon_posta ||| Pošta je samá razítka. Barevný záhon vedle by ji rozveselil. ||| postav zahon posta ||| Paní u přepážky se usmála. Máme to orazítkované.
    zahon_kolonial ||| Kolem koloniálu je šedivo. Záhon by potěšil i ty, co jdou jen pro sůl. ||| postav zahon kolonial ||| [Šel|Šla] jsem pro sůl a přinesl[|a] si dobrou náladu. Sůl tam leží dál.
    zahon_lavicka ||| K lavičce by to chtělo záhon. Aby se bylo na co dívat, když nikdo nejde. ||| postav zahon lavicka ||| Teď sedím a kochám se. Drby počkají.
    zahony_5 ||| Včely si u mě stěžovaly. Kdyby mělo městečko pět záhonů, uklidnily by se. ||| pocet zahon 5 ||| Včely vzkazují: bzz. To je u nich vrchol vděčnosti.
    zahony_10 ||| Deset záhonů a jsme nejrozkvetlejší ves široko daleko! ||| pocet zahon 10 ||| Sousední vesnice k nám chodí na exkurze a tváří se, že jdou náhodou.
    ker_dum ||| Sousedům vidím až do polívky. Keř kousek od domu by pomohl oběma stranám. ||| blizko ker dum ||| Soukromí je krásná věc. Zvlášť když má listy. ||| d:2-4
    ker_hriste ||| Kam se schovat na schovávanou? Všichni už znají popelnici. Keř k hřišti, prosím! ||| postav ker detske_hriste ||| Za keřem se dneska schovalo devět dětí a jeden dědeček.
    kere_6 ||| Vrabci nemají kde pořádat schůze. Šest keřů by jim stačilo. ||| pocet ker 6 ||| Vrabčí sněm je v plném proudu. Křičí všichni naráz.
    lipa_dum ||| Vždycky jsem si přál[|a] bydlet kousek od lípy. ||| blizko lipa dum ||| Otevřu okno a voní mi celý pokoj. Děkuju moc. ||| d:2-4
    lipa_hospoda ||| Pod lípou u hospody by se to sedělo! Jenom tam ta lípa není. ||| postav lipa hospoda ||| Do talíře mi padají květy. Guláš tím jenom získal.
    lipa_kaplicka ||| Kaplička bez lípy je jako knedlík bez omáčky. ||| postav lipa kaplicka ||| Teď je to teprve obrázek. Omáčka nakonec dorazila.
    lipa_skola ||| Škola potřebuje lípu. Kam jinam mají děti koukat z okna? ||| postav lipa skola ||| Prvňáci jí dali jméno. Jmenuje se Lípa. Odhlasovali to.
    lipy_3 ||| Tři lípy a budeme mít čaj na celý rok. ||| pocet lipa 3 ||| Sušíme květ na každém okně. Voníme až k sousední vsi. ||| d:2-4
    lipy_7 ||| Sedm lip, to už je skoro alej. A alej, to je skoro promenáda. ||| pocet lipa 7 ||| [Šel|Šla] jsem alejí a měl[|a] pocit, že mám slunečník a kočár. ||| d:2-4
    briza_dum ||| Bříza je strom, co vypadá jako popsaný dopis. R[ád|áda] bych ji měl[|a] poblízku. ||| blizko briza dum ||| Večer se leskne a šustí. Myslím, že mi odepisuje.
    briza_lavicka ||| Mám r[ád|áda] poloviční stín. Bříza k lavičce by to vyřešila. ||| postav briza lavicka ||| Půl obličeje opálené, půl ne. Přesně jak jsem chtěl[|a].
    brizy_4 ||| Čtyři břízy pohromadě vypadají, jako by si něco šeptaly. Chtěl[|a] bych to slyšet. ||| pocet briza 4 ||| Šeptají! Asi o nás, ale hezky.
    smrk_dum ||| Chybí mi vůně jehličí. Smrk u domu by to spravil. ||| blizko smrk dum ||| Větrám dvakrát denně a připadám si jako na horách. ||| d:2-4
    smrky_5 ||| Pět smrků a datel se nám vrátí. Mám to od něj osobně. ||| pocet smrk 5 ||| Datel je zpátky. Klepe od pěti ráno. Trochu toho lituju.
    jablon_dum ||| Jabloň kousek od domu a mám zákusek na dosah ruky. ||| blizko jablon dum ||| První jablko kyselé, druhé taky, ale jsou naše!
    jablon_skola ||| Děti svačí sušenky. Jabloň u školy by jim nabídla něco lepšího. ||| postav jablon skola ||| Jablka mizí i s jádřincem. Sušenky se urazily.
    jablon_skolka ||| Ve školce malují jablka podle obrázku. Co takhle jim zasadit opravdové? ||| postav jablon skolka ||| Teď malují jablka i s červíkem. Realisté!
    jablone_4 ||| Na pořádný štrúdl potřebuju čtyři jabloně. Mám velký plech. ||| pocet jablon 4 ||| Štrúdl se povedl. Měl metr dvacet a vydržel čtvrt hodiny.
    jablone_8 ||| Osm jabloní a máme vlastní mošt. Lahve už umývám. ||| pocet jablon 8 ||| Mošt teče! Něco i do lahví.
    kaplicka_lipa ||| Lípa stojí a čeká. Slušela by jí pod větvemi kaplička. ||| postav kaplicka lipa ||| Jako z pohlednice. Hned jsem jich pár rozeslal[|a].
    kaplicka_ves ||| Naše ves nemá ani kapličku. Kde si mám zpomalit krok? ||| pocet kaplicka 1 ||| Zpomaluju tam každý den. V práci už si zvykli.
    kaplicka_dum ||| Z okna bych r[ád|áda] viděl[|a] kapličku. Uklidňuje mě, když je něco malé a pevné. ||| blizko kaplicka dum ||| Kouknu z okna, vydechnu a čaj mi mezitím vystydne. Děkuju!
    kasna_ves ||| Holubi se koupou v kýblu. Kašna by zvedla úroveň jim i nám. ||| pocet kasna 1 ||| Holubi mají lázně a já kam házet drobné.
    kasna_dum ||| Usínal[|a] bych při šumění vody. Kašna někde blízko, to by bylo. ||| blizko kasna dum ||| Usínám za dvě minuty. Jen se mi zdá o konvi.
    kasna_kavarna ||| Kavárna, stoleček a zurčení kašny. Vidíš to taky? ||| postav kasna kavarna ||| Sedím, piju, šumí to. Dovolená tři minuty od domu!
    kasna_radnice ||| K radnici patří kašna. Kde by se jinak starostové opláchli po poradě? ||| postav kasna radnice ||| Důstojné! Až na ty dvě kachny, co v ní úřadují.
    altan_ves ||| Kde se má tancovat, když začne krápat? Chce to altán! ||| pocet altan 1 ||| Včera jsme tancovali. Nekrápalo, ale byli jsme připravení.
    altan_kasna ||| Altán kousek od kašny, to by bylo místo na rande. ||| postav altan kasna ||| Mám tam schůzku v sedm. Držte mi palce!
    altan_dum ||| Hraju na kytaru a doma mě vyhánějí na dvorek. Altán blízko by pomohl. ||| blizko altan dum ||| První koncert za mnou. Přišli čtyři lidé a zůstali tři!
    altan_kvetiny ||| Altán vedle květinářství by voněl, i kdyby v něm nikdo nebyl. ||| postav altan kvetinarstvi ||| Voní to tam tak, že i soused přestal bručet. Na hodinu.
    molo_ves ||| Namáčím si nohy z kamene a pokaždé tam spadnu cel[ý|á]. Molo by mě udrželo v suchu. ||| pocet molo 1 ||| Nohy mokré, zbytek suchý. Obrovský pokrok!
    molo_lavicka ||| Rybařím vsedě a kýbl už to nevydrží. Pomohla by lavička u mola. ||| postav lavicka molo ||| Ryba žádná, ale sedělo se výborně.
    molo_lampa ||| Večer na molu nevidím, kde končí prkna. Lampa by mi ušetřila koupání. ||| postav lampa molo ||| Prkna vidím, vodu vidím, ručník můžu nechat doma.
    pekarna_dum ||| Přál[|a] bych si budit se vůní chleba, ne budíkem. Pekárna někde blízko? ||| blizko pekarna dum ||| Ráno mě vytáhl z postele nos. Budík jsem daroval[|a].
    pekarna_vylepsi ||| Naše pekárna je šikovná, ale pec má malou. Vylepšit by to chtělo! ||| vylepsi pekarna ||| Věnečky! Oni teď pečou i věnečky! Omlouvám se, mám plnou pusu.
    pekarny_2 ||| Na jedny rohlíky je nás moc. Druhá pekárna by zrušila ranní závody. ||| pocet pekarna 2 ||| Teď mám dilema, do které jít. Tak chodím do obou.
    kolonial_dum ||| Pro mouku chodím s batohem a mapou. Koloniál blíž k domu, to by byla výhra. ||| blizko kolonial dum ||| Došla sůl a za tři minuty byla. Polívka si ničeho nevšimla.
    kolonial_vylepsi ||| V koloniálu se s taškou neotočím. Trochu ho zvelebit by neškodilo. ||| vylepsi kolonial ||| Mají regál jenom na koření! Skořici jsem si [šel|šla] prohlédnout dvakrát.
    kolonial_statek ||| Vajíčka ze statku by to do krámu neměla mít daleko. Křehké zboží! ||| postav kolonial statek ||| Dneska dorazila celá. Včera to ještě byla míchaná.
    kavarna_ves ||| Dal[|a] bych si dortík a kafe a dělal[|a], že jsem v lázních. Chybí nám kavárna. ||| pocet kavarna 1 ||| Malíček jsem měl[|a] nahoře celou dobu. Děkuju!
    kavarna_dum ||| Doma si kávu vždycky rozleju. Kavárna v sousedství by zachránila ubrus. ||| blizko kavarna dum ||| Ubrus je čistý. Zato mám kávu na košili.
    kavarna_knihy ||| Knížka bez kávy je napůl zavřená. Co kavárna hned u knihkupectví? ||| postav kavarna knihkupectvi ||| Přečetl[|a] jsem tři kapitoly a dva větrníky.
    kavarna_vylepsi ||| Kavárna by si zasloužila povýšit. Třeba na větší hrnky. ||| vylepsi kavarna ||| Hrnek jako květináč! Dneska asi neusnu, ale stojí to za to.
    cukrarna_ves ||| Zítra má neteř svátek a my tu nemáme ani cukrárnu! ||| pocet cukrarna 1 ||| Dort měl tři patra. Neteř ochutnala, zbytek jsem zachránil[|a].
    cukrarna_dum ||| Tajný sen: cukrárna co by kamenem dohodil. Nikomu to neříkej. ||| blizko cukrarna dum ||| Chodím tam jenom dýchat. A na větrník.
    cukrarna_hriste ||| Děti na hřišti dojdou síly přesně ve tři. Zmrzlina by byla řešením. ||| postav cukrarna detske_hriste ||| Zmrzlina zabrala. Děti lezou až na vršek a lepí.
    cukrarna_vylepsi ||| V cukrárně mají dvě příchutě: bílou a tu druhou. Zvelebíme ji? ||| vylepsi cukrarna ||| Meruňka, mák, rybíz! Stojím u vitríny jako u obrazu.
    kvetinarstvi_ves ||| Kytku na omluvu trhám po mezích. Květinářství by ušetřilo čas. Omlouvám se často. ||| pocet kvetinarstvi 1 ||| Odpuštěno za deset vteřin. Tulipány fungují.
    kvetinarstvi_dum ||| Vázu mám, stůl mám. Ještě květinářství někde poblízku. ||| blizko kvetinarstvi dum ||| Pivoňky jsou větší než váza. A skoro než stůl.
    kvetinarstvi_vylepsi ||| Květinářství je útulné, ale slunečnice si tam musí sednout. Pomůžete mu vyrůst? ||| vylepsi kvetinarstvi ||| Slunečnice stojí rovně a dívají se na všechny svrchu.
    kvetinarstvi_kaplicka ||| Kdo jde ke kapličce, chtěl by přinést kytku. Květinářství by mělo být u ní. ||| postav kvetinarstvi kaplicka ||| Dneska tam bylo sedm kytic a jedna mrkev. Od králíka.
    knihkupectvi_ves ||| Vlastní knížky už umím nazpaměť. Knihkupectví, prosím, prosím! ||| pocet knihkupectvi 1 ||| Jenom jsem se podíval[|a]. Nesu jich šest.
    knihkupectvi_dum ||| Kdybych měl[|a] knihkupectví za rohem, nudil[|a] bych se už jen schválně. ||| blizko knihkupectvi dum ||| Police doma praskla. Radostí, řekl[|a] bych.
    knihkupectvi_vylepsi ||| Detektivky mají v knihkupectví na jedné polici s kuchařkami. Chce to víc místa. ||| vylepsi knihkupectvi ||| Zločiny a vařečky mají každá svůj regál. Oddechl[|a] jsem si.
    latky_ves ||| Šiju z ubrusů a hosti to poznali. Potřebujeme obchod s látkami! ||| pocet latky 1 ||| Mám pět metrů puntíků. Zatím nevím na co, ale mám.
    latky_dum ||| Záclony mám z doby, kdy byly bílé. Obchod s látkami blízko by to vyřešil. ||| blizko latky dum ||| Nové záclony! Teď se za nimi dá i pořádně nenápadně stát.
    latky_vylepsi ||| V obchodě s látkami mají jen proužek a kostičku. Já toužím po kytičkách! ||| vylepsi latky ||| Kytičky, puntíky i ptáčci. Ušiju si povlečení a už nevstanu.
    latky_trziste ||| Látky by se vyjímaly vedle tržiště. Tam lidi rádi na všechno sahají. ||| postav latky trziste ||| Osahal[|a] jsem všechny štůčky. Nejlepší je len. Prodavačka už mě zdraví jménem.
    hospoda_ves ||| Kde se má řešit budoucnost obce, když tu není hospoda? ||| pocet hospoda 1 ||| Budoucnost vyřešena. Byla k ní svíčková.
    hospoda_dum ||| Svíčková ve vedlejší vsi je dobrá, ale daleko. Hospodu blíž, prosím. ||| blizko hospoda dum ||| Domů dojdu, ještě než mi slehne. Děkuju!
    hospoda_vylepsi ||| Hospoda praská ve švech a kulečník má tři nohy. Co ji trochu zvelebit? ||| vylepsi hospoda ||| Kulečník má čtyři nohy. Najednou neumím hrát.
    hospoda_basket ||| Po zápase máme žízeň jako trám. Hospoda u hřiště by mohla mít malinovku! ||| postav hospoda hriste_basket ||| Malinovku točí do půllitrů. Prohra tak skoro nebolí.
    kino_ves ||| Promítáme na prostěradlo. Pořád je tam knoflík uprostřed hrdiny. Chtělo by to kino. ||| pocet kino 1 ||| Hrdina bez knoflíku! Plakal[|a] jsem dojetím i kukuřicí.
    kino_dum ||| Jednou bych chtěl[|a] dojít z kina domů, ještě než zapomenu děj. ||| blizko kino dum ||| [Došel|Došla] jsem domů a ještě jsem věděl[|a], kdo koho zachránil.
    kino_vylepsi ||| Sedadla v kině vržou i při tichých scénách. Hlavně při nich. ||| vylepsi kino ||| Ticho jako v lese. Teď je slyšet, jak soused chroupe.
    kino_kavarna ||| Po filmu se musí probrat, kdo to celé zavinil. Kavárna u kina by se hodila. ||| postav kavarna kino ||| Zavinil to ten s knírkem. Nebo ten druhý. Musíme na to jít ještě jednou.
    trziste_ves ||| Ráno bych r[ád|áda] smlouval[|a] o ředkvičky. Potřebujeme tržiště. ||| pocet trziste 1 ||| Usmlouval[|a] jsem korunu a dostal[|a] kopr navrch. Vítězství!
    trziste_dum ||| Než donesu rajčata přes půl vsi, je z nich omáčka. Šlo by tržiště blíž? ||| blizko trziste dum ||| Rajče došlo domů celé. Tedy skoro, mělo to cestou čtyři kousnutí.
    trziste_vylepsi ||| Na tržišti se hádají o místo okurky s medem. Rozšíříme ho? ||| vylepsi trziste ||| Okurky mají svůj stůl, med taky. Zavládl mír.
    pole_ves ||| Bez pole není mouka a bez mouky nejsou buchty. Víc snad říkat nemusím. ||| pocet pole 1 ||| Obilí se vlní. V duchu už vidím drobenku.
    pole_statek ||| Traktor to má na pole daleko a cestou se courá. Pole ke statku, prosím. ||| postav pole statek ||| Traktor je doma na oběd. Hospodyně neví, jestli je ráda.
    pole_vylepsi ||| Vrány si ze strašáka udělaly věšák. Pole by chtělo zvelebit. ||| vylepsi pole ||| Strašák dostal hrábě a vážný výraz. Vrány mu teď vykají.
    pole_2 ||| Jedno pole je málo. Na druhém by mohl být mák. Mákovec, chápeš. ||| pocet pole 2 ||| Mák kvete. Mákovec je naplánovaný do detailu.
    sad_ves ||| Štrúdl z kupovaných jablek je smutný štrúdl. Založíme sad? ||| pocet sad 1 ||| Jablka, kam se podíváš. Štrúdl se už usmívá.
    sad_dum ||| Z okna bych chtěl[|a] koukat na jablka, ne na sousedovy trenky. Sad nedaleko by pomohl. ||| blizko sad dum ||| Jablka jsou krásná. Trenky vlají dál, ale už nevedou.
    sad_vylepsi ||| V sadu máme jediný žebřík a tři zájemce. Zvelebíme to? ||| vylepsi sad ||| Každý má svůj žebřík. Teď se hádáme o košík.
    mlyn_ves ||| Mouku vozíme přes tři kopce a půlku rozprášíme. Vlastní mlýn, to by bylo! ||| pocet mlyn 1 ||| Klape a mele! Bíl[ý|á] jsem radostí. A od mouky.
    mlyn_pole ||| Mlýn by měl stát u pole. Zrno nerado cestuje. ||| postav mlyn pole ||| Zrno to má pár kroků. Vypadá spokojeně, pokud to jde poznat.
    mlyn_vylepsi ||| Mlýnské kolo dře a mlynář taky. Kolu by prospěl olej a mlynáři lepší mlýn. ||| vylepsi mlyn ||| Kolo se točí a mlynář si píská. Mouka je jako obláček.
    statek_ves ||| Mléko z krabice nebučí. Chtělo by to opravdový statek. ||| pocet statek 1 ||| Hospodář mi představil krávu jménem. Pozdravila první.
    statek_vylepsi ||| Slepice na statku spí v patrech nad sebou. Zvelebení by ocenily hlavně ty dole. ||| vylepsi statek ||| Slepice snášejí ostošest. Jedna snesla dvě vejce naráz a od té doby nezdraví.
    skolka_ves ||| Děti ze vsi zatím hlídá kocour a už je z nich nervózní. Postavíme školku? ||| pocet skolka 1 ||| Kocour prospal celý den. Vzkazuje vám hluboké zapředení.
    skolka_dum ||| Školka nedaleko a ranní zavazování bot by přestalo být závod. ||| blizko skolka dum ||| Tkaničky zavázané, čas v zásobě. Jenom boty byly každá jiná.
    skolka_vylepsi ||| Ve školce mají na dvacet dětí jednu tříkolku. To je diplomatický problém. ||| vylepsi skolka ||| Tříkolek je dost! Teď řeší dopravní zácpu u pískoviště.
    skola_ves ||| Násobilku učíme v kuchyni a vychází nám z toho bábovka. Chce to školu. ||| pocet skola 1 ||| Sedm krát osm je padesát šest. A bez rozinek!
    skola_dum ||| Aktovka je těžší než školák. Škola by měla být blíž. ||| blizko skola dum ||| Aktovka došla do školy vesele. Školák ji skoro dohnal.
    skola_vylepsi ||| Školní zvonek zní jako rozbitý budík. Škola by si zasloužila vylepšit. ||| vylepsi skola ||| Zvonek cinká tak pěkně, že se na něj děti těší. Hlavně na ten poslední.
    ordinace_ves ||| Sousedka léčí všechno heřmánkem. I vyvrtnutý kotník. Chtělo by to ordinaci. ||| pocet ordinace 1 ||| Kotník dostal obvaz a sousedka volno. Heřmánek pijeme dál.
    ordinace_dum ||| S třískou v palci se daleko nejde. Ordinace blíž k domu by bodla. ||| blizko ordinace dum ||| Tříska venku! Mám ji ve skleničce a ukazuju ji návštěvám.
    ordinace_vylepsi ||| V ordinaci mají dvě židle a časopis o včelách bez obálky. Zvelebíme ji? ||| vylepsi ordinace ||| [Přišel|Přišla] jsem tam úplně zdrav[ý|á], jenom si posedět. Ty nové židle!
    posta_ves ||| Pohled tetě mi nosí pošťák přes tři vsi. Chceme vlastní poštu! ||| pocet posta 1 ||| Teta odepsala! Prý kde jsem byl[|a] celou tu dobu.
    posta_dum ||| Čekám na balík. Pošta kousek od domu a stihl[|a] bych ho i v bačkorách. ||| blizko posta dum ||| V bačkorách tam, s balíkem zpátky. Byly v něm bačkory.
    posta_vylepsi ||| Pošta má jedno okénko a pět front. Matematicky to nevychází. ||| vylepsi posta ||| Dvě okénka! Nevěděl[|a] jsem, kam si stoupnout, a užil[|a] jsem si to.
    hasici_ves ||| Kbelíky máme tři a na jednom chybí ucho. Potřebujeme hasiče. ||| pocet hasici 1 ||| Hasiči už mají auto, helmy i první guláš.
    hasici_vylepsi ||| Hasičům se hadice nevejde do stavení. Čouhá přes cestu a psi ji hlídají. ||| vylepsi hasici ||| Hadice je pod střechou. Psi si hledají novou práci.
    hasici_dum ||| Spal[|a] bych klidněji, kdyby byli hasiči blíž. Nechávám přismahnout topinky. ||| blizko hasici dum ||| Topinky už hlídáme společně. Hasiči je mají rádi s česnekem.
    knihovna_ves ||| Půjčujeme si knížky přes plot a pes je pak překládá. Založíme knihovnu? ||| pocet knihovna 1 ||| Mám průkazku číslo tři! Pes dostal zákaz vstupu.
    knihovna_skola ||| Děti by po škole četly. Fakt. Jen kdyby byla knihovna poblízku. ||| postav knihovna skola ||| Čtou! Jeden vzhůru nohama, ale čte.
    knihovna_vylepsi ||| V knihovně mám přečteno všechno, i návod na hasicím přístroji. Rozšíříme ji? ||| vylepsi knihovna ||| Nové police až ke stropu! Beru si žebřík a svačinu.
    vodojem_ves ||| Ve sprše teče po kapkách. S každou už se znám osobně. Postavíme vodojem? ||| pocet vodojem 1 ||| Voda teče proudem. Kapkám jsem napsal[|a] na rozloučenou.
    vodojem_vylepsi ||| Když celá ves zalévá, mně dojde voda na šampon. Pomohl by lepší vodojem. ||| vylepsi vodojem ||| Šampon spláchnutý na první pokus. Účes jako z plakátu.
    nadrazi_ves ||| Vlaky nám jenom mávají. Kdyby tu bylo nádraží, zastavily by. ||| pocet nadrazi 1 ||| První vlak zastavil! Zamával[|a] jsem mu ze zvyku.
    nadrazi_vylepsi ||| Hlášení na nádraží zní, jako by mluvil hrnec. Chtělo by to vylepšit. ||| vylepsi nadrazi ||| Rozuměl[|a] jsem každému slovu! Škoda, že to bylo o zpoždění.
    nadrazi_hospoda ||| Kam s hladem, když vlak nejede? Hospoda u nádraží, to je klasika. ||| postav hospoda nadrazi ||| Vlak ujel, ale knedlíky ne. Dobrý obchod.
    detske_hriste_ves ||| Děti lezou po mé kůlně. Hřiště by ocenily ony, já i ta kůlna. ||| pocet detske_hriste 1 ||| Kůlna stojí rovně. Skoro mi tam chybí ten dupot.
    detske_hriste_dum ||| Dětské hřiště nedaleko, prosím. Moje postel už další skákání nevydrží. ||| blizko detske_hriste dum ||| Postel odpočívá, skluzavka jede na dvě směny. Děkují obě.
    detske_hriste_skolka ||| Školka má pískoviště velké jako talíř. Hřiště vedle by dětem svědčilo. ||| postav detske_hriste skolka ||| Hrad z písku má už tři věže a celnici.
    hriste_basket_ves ||| Střílíme na kýbl přibitý ke stodole. Hospodář pláče. Postavíme hřiště s košem? ||| pocet hriste_basket 1 ||| První koš! Druhý už tak slavný nebyl, ale taky platí.
    hriste_basket_skola ||| Školáci driblují po chodbě. Hřiště s košem u školy by zachránilo skleník. ||| postav hriste_basket skola ||| Skleník je celý, ruce jsou špinavé, všichni zdraví.
    hriste_basket_vylepsi ||| Síťka na koši má tři oka. Naše hřiště by chtělo zvelebit. ||| vylepsi hriste_basket ||| Slyšíš to šustnutí? To je nová síťka. Můžu ještě jednou?
    hala_ves ||| Když prší, hrajeme basket v kuchyni. Lustr by hlasoval pro halu. ||| pocet hala 1 ||| Palubovka vrže, tribuna křičí a lustr je v bezpečí!
    hala_vylepsi ||| V hale máme ukazatel na kolíčky. Při stovce nám dojdou. Zvelebíme ji? ||| vylepsi hala ||| Ukazatel svítí. Kolíčky se vrátily k prádlu jako hrdinové.
    psi_louka_ves ||| Psi z celé vsi nemají kde běhat, a tak běhají po mém salátu. Co takhle psí louka? ||| pocet psi_louka 1 ||| Salát se narovnal a psi zhubli o tři kila. Všem to sluší.
    psi_louka_dum ||| Psí louka co nejblíž, prosím. Sousedův pes mě venčí přes půl vsi. ||| blizko psi_louka dum ||| Dvě minuty a jsme tam. Pes to teď chce šestkrát denně.
    psi_louka_strom ||| Na psí louce není strom. Víš, jak je to pro psa trapné? Zkusme lípu. ||| postav lipa psi_louka ||| Fronta u lípy byla delší než v koloniálu.
    kostel_ves ||| Hodinky mám rozbité a zvon tu není. Žiju od oka. Postavíme kostel? ||| pocet kostel 1 ||| Bim, bam a vím, že je poledne. Knedlíky taky.
    kostel_zahon ||| Kolem kostela by to chtělo záhon. Pro svatby, focení i čmeláky. ||| postav zahon kostel ||| Včera se tam fotila svatba. Čmelák je na všech snímcích.
    radnice_ves ||| Starostové úřadují na pařezu. Je to milé, ale razítko nedrží. Chce to radnici! ||| pocet radnice 1 ||| Na radnici mají zábradlí! Sjel[|a] jsem ho. Úředně.
    radnice_vylepsi ||| Hodiny na radnici ukazují pořád půl třetí. Dvakrát denně to sedí. Zvelebíme ji? ||| vylepsi radnice ||| Hodiny jdou! [Přišel|Přišla] jsem kvůli nim poprvé pozdě.
    zamek_ves ||| Vždycky jsem chtěl[|a] mít výhled na zámek. Nemusí být můj. Ale může. ||| pocet zamek 1 ||| Zámek stojí! Koupil[|a] jsem si kvůli němu lepší bačkory.
    zamek_kasna ||| Zámek bez kašny je jako kníže bez kníru. Něco zurčivého by mu slušelo. ||| postav kasna zamek ||| Teď je to teprve sídlo. I kachna nese hlavu výš.
    zamek_lipy ||| K zámku by se šlo líp ve stínu. Aspoň jedna lípa? ||| postav lipa zamek ||| Kráčel[|a] jsem stínem jako [rytíř Bodlák|princezna Pampeliška]. S nákupem.
    chalupy_3 ||| Tři chalupy a už se dá mluvit o ulici. Zatím je to spíš řada. ||| pocet chalupa 3 ||| Máme ulici! Hned jsem po ní [prošel|prošla] sem a tam.
    domky_3 ||| Kamarádi by se stěhovali hned. Kdyby stály ve vsi aspoň tři domky! ||| pocet domek 3 ||| Kamarádi vybalují. Už si půjčili kladivo, pumpičku a mě.
    radovka_ves ||| Mít sousedy z obou stran, to je teprve život! Postavíme řadovku? ||| pocet radovka 1 ||| Zleva housle, zprava vrtačka. Jsem doma.
    rodinny_dum_ves ||| Velká rodina se do chalupy vejde, jen když vydechne. Chce to rodinný dům. ||| pocet rodinny_dum 1 ||| Vešli se všichni, i strejda s harmonikou. Bohužel.
    vila_ves ||| Aspoň jednu vilu, ať je kam nakukovat přes plot! ||| pocet vila 1 ||| Nakoukl[|a] jsem. Mají věšák na klobouky. Jenom na klobouky!
    bytovka_ves ||| Z ciziny píše půlka rodiny, že chce k nám. Bytovka by je pobrala. ||| pocet bytovka 1 ||| Rodina se vešla. Na chodbě stojí třicet párů bot a moje mezi nimi nejsou.
    chalupa_vylepsi ||| Chalupám na návsi by slušel nový kabátek. Zvelebte aspoň jednu. ||| vylepsi chalupa ||| Chalupa se nese jako nevěsta. Komín má nakřivo, ale schválně.
    domek_vylepsi ||| Některý z domků by si zasloužil parádu. Klidně začněte u sousedů, já počkám. ||| vylepsi domek ||| Krása! Soused už si potají přeměřuje okapy, aby taky mohl.
    deti_hriste ||| Prosím skluzavku! Po zábradlí mi to máma zakázala. ||| blizko detske_hriste dum ||| Jel[|a] jsem stokrát! Dvakrát hlavou napřed, ale neříkej to mámě. ||| deti
    deti_cukrarna ||| Snědl[|a] jsem všechen hrášek. Teď by měla vyrůst cukrárna. Tak to bylo domluvené. ||| blizko cukrarna dum ||| Zmrzlina! Hrášek se vyplatil. ||| deti
    deti_strom ||| Potřebuju lípu na tajnou skrýš. Hlavně silnou, budeme tam mít poradu. ||| blizko lipa dum ||| Porada proběhla. Je to tajné. Můžeš přijít taky, heslo je „lípa“. ||| deti
    deti_ker ||| Šnek Závodník nemá kde bydlet. Keř kousek od nás by mu udělal radost. ||| blizko ker dum ||| Už se stěhuje. Do večera by tam mohl být. ||| deti
    deti_kos ||| Budu hrát basket. Zatím trefuju koš na prádlo. Chtělo by to opravdové hřiště! ||| blizko hriste_basket dum ||| Trefil[|a] jsem! Prádlo si taky oddechlo. ||| deti
    deti_jablka ||| Děda říká, že nejlepší jablko je to utržené. Můžeme mít dvě jabloně? ||| pocet jablon 2 ||| Děda měl pravdu. A mám fleky od trávy až na zádech. ||| deti
    deti_molo ||| Chci skočit do rybníka jako žába! Potřebuju k tomu molo. ||| pocet molo 1 ||| Kvák! Tatínek byl na břehu a je mokrý víc než já. ||| deti
    deti_psi ||| Pejsci by chtěli louku. Ptal[|a] jsem se jich, všichni vrtěli, že ano. ||| pocet psi_louka 1 ||| Poznal[|a] jsem šest pejsků a jednu velkou louži! ||| deti
    deti_kino ||| V pohádce doma mi pořád někdo chodí před obrázkem. Šlo by kino? ||| pocet kino 1 ||| Celou pohádku nikdo nechodil. Jen já, třikrát, na záchod. ||| deti
    deti_lampa ||| Pod oknem mám tmu a v té tmě něco šustí. Dáte mi tam lampu? ||| blizko lampa dum ||| Byl to ježek! Mává. Tedy asi, má krátké ruce. ||| deti
    deti_zahon ||| Maluju maminku a došly mi kytky na obkreslení. Prosím, udělejte dva záhony. ||| pocet zahon 2 ||| Maminka má na obrázku větší kytky než hlavu. Líbí se jí to. ||| deti
    deti_vlak ||| Budu strojvedoucí! Jenže vlak k nám nejezdí, tak zatím houkám [sám|sama]. ||| pocet nadrazi 1 ||| Pan strojvedoucí zahoukal na mě a já na něj. Jsme kolegové! ||| deti
    ohniste_lavicka ||| U ohně se sedí na bobku a kolena mi o tom vyprávějí. Lavičku k ohništi, prosím! ||| postav lavicka ohniste ||| Kolena mlčí, zadek chválí. Oheň hřeje oboje. ||| d:1-2
    ohniste_dum ||| Večer mi zebou nohy a k ohni to mám daleko. Nešlo by nějaké blíž? ||| blizko ohniste dum ||| Nohy mám teplé. Jedna ponožka je i trochu uzená. ||| d:1-2
    ohniste_2 ||| U jednoho ohně se hádají zpěváci se spáči. Druhé ohniště by nás usmířilo. ||| pocet ohniste 2 ||| U jednoho se zpívá, u druhého spí. Bohužel stojí vedle sebe. ||| d:1-2
    stany_2 ||| Spíme čtyři ve stanu pro dva. Otáčíme se na povel. Přidáme stany? ||| pocet stan 2 ||| Otočil[|a] jsem se, kdy se mi chtělo! Dvakrát, jenom proto, že můžu. ||| d:1-1
    stany_4 ||| Přijeli by další, ale není kam natáhnout provázky. Čtyři stany by stačily. ||| pocet stan 4 ||| Už vypadáme jako pořádný tábor. Chybí jenom nástup v sedm a nikdo ho nehledá. ||| d:1-1
    srub_1 ||| Stan je fajn, dokud neprší. Postavíme první srub? Dveře si klidně podržím. ||| pocet srub 1 ||| Má stěny, střechu i dveře! Už třikrát jsme si navzájem zaklepali. ||| d:1-2
    sruby_3 ||| Jeden srub je samota, dva jsou sousedi a tři už osada. Tak ještě pár klád! ||| pocet srub 3 ||| Tři komíny kouří naráz. Zdálky to vypadá, že víme, co děláme. ||| d:1-2
    srub_studna ||| Nosit vodu přes celou louku je dřina. Šlo by postavit srub hned u studny? ||| postav srub studna ||| Pro vodu dojdu v ponožkách. A občas v nich i skončí. ||| d:1-2
    srub_drevorubec ||| Klády se nerady nosí daleko. Postavme srub kousek od dřevorubce. ||| postav srub drevorubec ||| Stál raz dva. Dřevorubec tvrdí, že kládám dal jenom adresu. ||| d:1-2
    studna_1 ||| Vodu z rybníka si vždycky musím vyprosit od žab. Vykopeme studnu? ||| pocet studna 1 ||| Čistá, studená a bez pulců. Žáby nám odpustily. ||| d:1-2
    studna_dum ||| Než donesu vodu domů, je z kbelíku půlka a mám ji v botách. Studnu blíž! ||| blizko studna dum ||| Kbelík dorazil plný! Nevěděl[|a] jsem, co s tolika vodou. ||| d:1-2
    studna_policko ||| Políčko má žízeň a já dvě ruce. Studna poblízku by zachránila mrkev i mě. ||| postav studna policko ||| Mrkev pije, já odpočívám. Takhle si zemědělství představuju. ||| d:1-2
    studna_ohniste ||| Kotlík, oheň, polívka. A voda až na druhém konci. Studnu k ohništi, prosím! ||| postav studna ohniste ||| Polívka je hotová za chvilku. A kdyby jiskra zlobila, máme čím odpovědět. ||| d:1-2
    drevorubec_1 ||| Klacky na oheň jsme posbírali všechny, i ty psovi. Chce to dřevorubce! ||| pocet drevorubec 1 ||| Dřeva je hora a pes má zase svoje klacky. Všichni jsou spokojení. ||| d:1-2
    drevorubec_smrk ||| Kde se kácí, tam se má i sázet. Zasadíme u dřevorubce smrk? ||| postav smrk drevorubec ||| Je mi po kolena a už se tváří jako les. ||| d:1-2
    tesarna_1 ||| Náš stůl je pařez a židle taky pařez. S tesárnou by měl každý jiný tvar. ||| pocet tesarna 1 ||| Máme stůl a čtyři židle! Skoro stejně vysoké. ||| d:1-2
    tesarna_drevorubec ||| Prkna by mohla mít kratší cestu na svět. Tesárna patří k dřevorubci. ||| postav tesarna drevorubec ||| Ráno strom, večer lžíce. Tomu říkám rychlost. ||| d:1-2
    vcelin_1 ||| Sladíme jenom řečmi. Kdybychom měli včelín, sladili bychom medem! ||| pocet vcelin 1 ||| Mám med na chlebu, na prstech i na vousech. Na cizích. ||| d:1-2
    vcelin_lipa ||| Včely se mě ptaly na lípu. Tedy bzučely, ale bylo to jasné. K včelínu, prosím! ||| postav lipa vcelin ||| Včely to mají dva metry a stejně chodí pozdě. Med voní po lípě. ||| d:1-2
    vceliny_3 ||| Jeden včelín stačí na čaj. Tři stačí i na perník a na medvěda. ||| pocet vcelin 3 ||| Medu je dost. Medvěd zdvořile čeká, až dojíme. ||| d:1-2
    vcelin_policko ||| Hrách kvete a nikdo si toho nevšímá. Včelín u políčka by to napravil. ||| postav vcelin policko ||| Každý kvítek dostal návštěvu. Některé i dvě. ||| d:1-2
    policko_1 ||| Třetí den borůvky. Mám modré zuby i myšlenky. Chce to políčko! ||| pocet policko 1 ||| Brambora! Neviděl[|a] jsem nic krásnějšího od chvíle, co jsme vyjeli. ||| d:1-2
    policka_2 ||| Na jednom políčku se hádá řepa s hráchem. Založíme druhé? ||| pocet policko 2 ||| Řepa vlevo, hrách vpravo. Zdraví se přes mez. ||| d:1-2
    policko_dum ||| Chtěl[|a] bych mít políčko na dohled. Zajíc by se pak možná styděl. ||| blizko policko dum ||| Koukám na zajíce, zajíc na mě. Nestydí se ani jeden. ||| d:1-2
    kovarna_1 ||| Lopata je ohnutá, motyka taky a hřebíky došly. Potřebujeme kovárnu! ||| pocet kovarna 1 ||| Lopata se narovnala. Já ještě ne, kopal[|a] jsem celý den. ||| d:2-3
    kovarna_studna ||| Kovář syčí železem i na lidi, když nemá vodu. Studna u kovárny by pomohla. ||| postav studna kovarna ||| Syčí už jenom železo. Kovář si dokonce píská. ||| d:2-3
    kovarna_lavicka ||| Na podkovu se čeká dlouho a kůň mi stojí na noze. Co lavička u kovárny? ||| postav lavicka kovarna ||| Já sedím, kůň stojí a kovář buší. Každý dělá, co umí. ||| d:2-3
    lipa_ohniste ||| U ohně chybí strom, o který by se dalo opřít. Navrhuju lípu. Ne moc blízko! ||| postav lipa ohniste ||| Opírám se. Zatím spíš ona o mě, ale roste. ||| d:1-2
    brizy_2 ||| Na šňůru na prádlo jsou potřeba dva stromy. Dvě břízy by mým fuseklím slušely. ||| pocet briza 2 ||| Fusekle vlajou jako prapory. Hned je jasné, že je tu osada. ||| d:1-2
    ker_stan ||| Ranní protahování před stanem má moc diváků. Keř by ho uklidnil. ||| postav ker stan ||| Už se dívá jenom vrabec. A ten cvičí se mnou. ||| d:1-1
    ker_studna ||| U studny mi vítr bere klobouk. Keř by ho mohl chytat. ||| postav ker studna ||| Keř už chytil dva klobouky a jeden šátek. Klobouk mu sluší. ||| d:1-2
    lavicka_studna ||| U studny se probere všechno, jenom vestoje. Zasloužila by si lavičku. ||| postav lavicka studna ||| [Šel|Šla] jsem jen pro vodu. To bylo ráno. Děkuju! ||| d:1-2
    lavicka_vcelin ||| R[ád|áda] se dívám, jak jiní pracují. Lavička u včelína by byla ideální. ||| postav lavicka vcelin ||| Ony lítají, já sedím. Med si pak dělíme skoro spravedlivě. ||| d:1-2
    lavicka_drevorubec ||| Dřevorubci svačí na pařezu a pak hledají, kam zmizel. Dáme jim lavičku? ||| postav lavicka drevorubec ||| Lavička je pořád tam, kde byla. Pro dřevorubce úplná novinka. ||| d:1-2
    lavicka_policko ||| Mrkev roste rychleji, když se na ni někdo dívá. Potřebuju k tomu lavičku. ||| postav lavicka policko ||| Dívám se. Zatím nerostla ani o kousek, ale je nesvá. ||| d:1-2
    smrky_3 ||| Tři smrky a máme zástěnu proti větru. Kotlík už mi dvakrát odletěl. ||| pocet smrk 3 ||| Vítr obchází smrky a kotlík zůstal doma. ||| d:1-2
    taborak_lavicky ||| Na velký táborák přijde celá osada a sedět může jenom Pepa. Chce to tři lavičky! ||| pocet lavicka 3 ||| Sedíme všichni. Pepa tvrdí, že na zemi to mělo atmosféru. ||| d:1-1
    taborak_drevo ||| Na velký táborák je potřeba hora dřeva. Jeden dřevorubec už jenom funí. ||| pocet drevorubec 2 ||| Dřeva je jako na tři večery. Zpěváci už rozmlouvají hlas. ||| d:1-1
    taborak_briza ||| Na táborák máme lampiony, jenom je není kam pověsit. Co bříza kousek od ohniště? ||| postav briza ohniste ||| Lampiony visí a bříza vypadá, že jde na ples. ||| d:1-2
    pesina_dum ||| K nám se chodí po čichu. Kousek pěšiny by návštěvám ulevil. ||| cesta pesina dum 1 ||| Přišla první návštěva a vůbec nebyla mokrá! ||| d:1-2
    pesina_8 ||| Trávu máme vyšlapanou do kolečka. Osm kusů pořádné pěšiny by nás navedlo. ||| cesta pesina 8 ||| Jdu rovně! Pes se po mně ohlíží, jestli mi nic není. ||| d:1-2
    deti_ohniste ||| Já umím opékat i dva klacky naráz! Jenom potřebuju ohniště blíž ke spaní. ||| blizko ohniste dum ||| Opekl[|a] jsem jablko, chleba a omylem čepici. ||| deti ||| d:1-2
    deti_stan ||| Děda chrápe tak, že se stan nafukuje. Můžeme mít ještě jeden? Prosím! ||| pocet stan 3 ||| Děda má svůj stan. Stejně ho slyším, ale už jenom jako medvěda. ||| deti ||| d:1-1
    deti_srub ||| Máma říká, že po stěnách se nekreslí. Ale stan žádné nemá! Chci srub. ||| pocet srub 2 ||| Nakreslil[|a] jsem koně. Z druhé strany je teď taky kůň, prosakuje to. ||| deti ||| d:1-2
    deti_studna ||| Chci zavolat do studny svoje jméno a počkat, co řekne. Uděláme ji? ||| blizko studna dum ||| Ví, jak se jmenuju! Já nevím, jak se jmenuje ona. Ptám se každý den. ||| deti ||| d:1-2
    `);

  /* ---------- příběhy ----------
   * ## id | název | úroveň | budova nebo - | navaz:id nebo po:id | d:od-do (bez d platí od 2. doby)
   * úvod
   * > id | text volby | výsledek | k:koruny n:nálada d:dny x:xp */
  function pribehy_(s) {
    var out = [], p = null;
    s.split('\n').map(function (r) { return r.trim(); }).filter(Boolean).forEach(function (r) {
      var d = r.replace(/^(##|>)\s*/, '').split('|').map(function (x) { return x.trim(); });
      if (r.indexOf('##') === 0) {
        p = { id: d[0], nazev: d[1], uvod: '', min_uroven: +d[2], volby: [] };
        if (d[3] !== '-') { p.podminka = { budova: d[3] }; p.min_uroven = Math.max(p.min_uroven, odemceni(d[3])); }
        var od = d[3] === '-' ? 1 : dobaTypu(d[3]), ma = null;
        d.slice(4).forEach(function (x) { var n = x.split(':'); if (n[0] === 'd') ma = rozsah(x); else p[n[0]] = n[1]; });
        p.doba = ma ? [Math.max(od, ma[0]), Math.max(od, ma[1])] : [Math.max(2, od), 4];
        out.push(p);
      } else if (r[0] === '>') {
        var jm = { k: 'penize', n: 'nalada', d: 'dny', x: 'xp' }, u = {};
        d[3].split(/\s+/).forEach(function (c) { var a = c.split(':'); u[jm[a[0]]] = +a[1]; });
        p.volby.push({ id: d[0], text: d[1], vysledek: d[2], ucinek: u });
      } else p.uvod += (p.uvod ? ' ' : '') + r;
    });
    // pokračování nesmí přijít na nižší úrovni než první díl
    out.forEach(function (a) {
      if (a.navaz) out.forEach(function (b) { if (b.id === a.navaz) { b.min_uroven = Math.max(b.min_uroven, a.min_uroven); b.doba[0] = Math.max(b.doba[0], a.doba[0]); } });
    });
    return out;
  }
  var pribehy = pribehy_(`
    ## buchty_z_okna | Kdo krade buchty z okna | 1 | pekarna | navaz:buchty_stopa
    Pekařka dává buchty chladnout na okno a každé ráno jich pár chybí. Vždycky jen makové. Na parapetu zůstávají drobky a jedno velmi spokojené ticho.
    > mouka | Posypat parapet moukou | Ráno vedly od okna stopy. Čtyři malé, dvě velké. Zloději jsou tedy nejméně dva a jeden z nich nosí bačkory. | n:2 d:1 x:20
    > dvakrat | Péct dvakrát tolik | Zmizelo dvakrát tolik. Zato zbytek se prodal do sedmi hodin, protože o buchtách teď mluví celá ves. | k:180 n:1 d:1 x:8
    > cedule | Dát na okno ceduli „Vezmi si jednu“ | Zloděj si vzal jednu. A na ceduli připsal tužkou: „Děkuji, jsou výborné. Zítra prosím tvarohové.“ | n:4 d:2 x:6

    ## buchty_stopa | Stopa vede ke kůlně | 2 | pekarna | po:buchty_z_okna
    Buchtová záhada se rozuzlila! Za kůlnou seděl dědeček v bačkorách a s ním cizí pes. Děda prý jen ochutnával, pes se k ničemu nevyjádřil.
    > ochutnavac | Jmenovat dědu úředním ochutnavačem | Děda nosí odznak z víčka a každé ráno vynáší rozsudek. Zatím vždycky stejný: „Ještě jednu, ať mám jistotu.“ | n:4 d:2 x:10
    > pomoc | Ať to odpracuje u pece | Děda zadělával těsto se zápalem mladíka. Jeho mákovky se vyprodaly dřív než rohlíky. | k:260 n:1 d:1 x:10
    > pes | Vyslechnout psa | Pes se přiznal ke všemu, i k věcem, na které se nikdo neptal. Výslech stál talíř škvarků a pobavil celou náves. | k:-40 n:3 d:1 x:30

    ## kapela_bez_basaka | Kapela bez basáka | 2 | - | navaz:kapela_koncert
    Místní kapela má trubku, harmoniku a buben. Basa stojí v koutě a basák odjel k moři. Zkouška je zítra a bez basy to zní jako hádka v kuchyni.
    > konkurz | Vyhlásit konkurz | Přihlásilo se jedenáct lidí a jedno koště. Vyhrála švadlena, protože jediná věděla, kde má basa vršek. | n:3 d:2 x:12
    > hrnce | Nahradit basu hrncem | Hrnec na knedlíky duní nádherně. Kuchařka ho chce zpátky, ale zatím aspoň podupává do rytmu. | n:2 d:1 x:22
    > trubka | Ať troubí trubka za dva | Trubač hrál tak, že mu zčervenaly i uši. Lidé mu házeli do klobouku drobné a jednu okurku. | k:150 n:1 d:1 x:8

    ## kapela_koncert | Basák je zpátky | 3 | - | po:kapela_bez_basaka
    Basák se vrátil od moře opálený a s novou písničkou o krabovi. Kapela se za tu dobu naučila hrát bez něj. Teď stojí na návsi a všichni se dívají do země.
    > dve | Založit druhou kapelu | Máme dvě kapely. Hrají proti sobě ze dvou konců návsi a uprostřed se tančí dvojím krokem. | n:4 d:2 x:10
    > krab | Dát šanci krabovi | Písnička o krabovi se chytila tak, že ji pískají i pokrývači. Přijeli ji poslouchat i odjinud. | k:240 n:2 d:1 x:10
    > ukulele | Ať se basák naučí něco menšího | Dostal triangl. Cinkl si za večer třikrát, vždycky přesně, a sklidil největší potlesk. | n:2 d:1 x:25

    ## koza_na_strese | Koza na střeše školky | 3 | skolka | navaz:koza_slavna
    Na střeše školky stojí koza. Nikdo neví, jak se tam dostala, a koza to odmítá prozradit. Děti jí mávají a paní učitelka nese žebřík.
    > zeli | Nalákat ji na zelí | Koza sešla po vlastních, snědla zelí, květináč a jídelní lístek. Kuchařka tedy místo kapusty usmažila palačinky. | n:3 d:2 x:8
    > hodina | Udělat z toho kreslení venku | Děti kozu namalovaly dvaadvacetkrát. Na každém obrázku má jiný počet nohou, ale vždycky stejně hrdý výraz. | n:2 d:1 x:26
    > vstupne | Vybírat drobné na opravu střechy | Podívat se přišla půlka kraje. Střecha je spravená a zbylo i na zelí. | k:220 n:1 d:1 x:8

    ## koza_slavna | Koza se vrátila | 4 | skolka | po:koza_na_strese
    Koza je zase nahoře. Tentokrát si přivedla kamarádku a obě vypadají, že se zabydlely. Pošťák už tam nese první dopis: „Koza, Školka, Střecha“.
    > lavka | Postavit kozám pořádnou lávku | Lávka má zábradlí a odpočívadlo. Kozy po ní chodí s takovou důstojností, že jim lidé uhýbají. | k:-120 n:6 d:3 x:15
    > ohrada | Nabídnout jim ohradu s výhledem | Kozy si ohradu prohlédly, zamečely na sebe a přijaly. Podmínkou byl zřejmě ten výhled. | n:3 d:2 x:14
    > mleko | Prodávat „mléko z výšin“ | Na lahve namalovaly děti střechu. Prodává se to výborně, i když se koza nechá podojit jedině nahoře. | k:300 n:1 d:1 x:8

    ## jmeno_rybnika | Spor o jméno rybníka | 1 | - | navaz:cedule_u_rybnika
    Rybník na návsi nemá jméno. Jedni říkají Velký, druzí namítají, že ho přeplave i slepice. Hádka trvá od oběda a kachny začínají být nervózní.
    > velky | Bude to Velký rybník | Velikost je v srdci, zaznělo z davu. Kachny od té doby plavou s větším rozmachem. | n:3 d:2 x:8
    > velicenstvo | Bude to Louže Jeho Veličenstva | Název vyhrál o tři hlasy. Přespolní chtějí veličenstvo vidět, a tak se jim za drobné ukazuje největší kapr. | k:90 n:2 d:1 x:10
    > deti | Ať rozhodnou děti | Rybník se jmenuje Franta. Nikdo to nezpochybnil, protože na Frantu opravdu vypadá. | n:2 d:1 x:22

    ## cedule_u_rybnika | Záhadná cedule | 2 | - | po:jmeno_rybnika
    U rybníka přibyla přes noc cedule: „Koupání jen v klobouku“. Vypadá úředně a má i razítko. Bližší zkoumání ukázalo, že je vyřezané z brambory.
    > dodrzet | Pravidlo prostě zavést | Plave se v klobouku. Z břehu to vypadá jako stěhování hřibů a všem je u toho náramně. | n:5 d:2 x:8
    > vystava | Vystavit bramborové razítko | Razítko leží na polštářku. Kdo chce, otiskne si ho na ruku a hodí korunu do hrnku. | k:160 n:1 d:1 x:10
    > odpoved | Pověsit pod ni druhou ceduli | „Klobouky půjčuje kapr.“ Ráno visela třetí cedule a teď si ves dopisuje sama se sebou. | n:2 d:1 x:26

    ## pout | Pouť přijela | 3 | -
    Na louku za vsí dorazil kolotoč, houpačky a stánek s perníkem. Kolotočář se ptá, kam to má postavit. A jestli jsme prý neviděli sedmou labuť. Na kolotoči chybí.
    > naves | Rovnou doprostřed návsi | Kolotoč se točil do večera. Pošťákovi, pekařce a třem slepicím se točí hlava ještě teď. | n:5 d:2 x:8
    > louka | Na louku, ale s poplatkem | Kasa zacinkala. Sedmá labuť se našla v rybníku, kde se vydávala za skutečnou. | k:320 n:1 d:1 x:10
    > svepomoc | Přidat vlastní atrakci | Jízda na trakaři slavila úspěch. Fronta byla delší než na houpačky a trakař přišel o kolo jenom jednou. | n:3 d:1 x:30

    ## zatoulany_pes | Zatoulaný pes | 1 | - | navaz:pes_dopis
    Na návsi sedí strakatý pes bez obojku. Obešel všechny domy, u každého dostal svačinu a teď zřejmě přemýšlí, kde budou mít večeři.
    > hledat | Vyvěsit plakáty | Na plakátech mu to tak sluší, že si je lidé berou domů. Zatím se nikdo nehlásí, ale pes už se před plakátem učí tvářit stejně. | n:2 d:1 x:22
    > spolecny | Ať bydlí každý den jinde | Pes má rozpis na celý týden a ctí ho líp než pošťák. Ve středu se stojí fronta, kdo si ho vezme. | n:5 d:3 x:6
    > hlidac | Zaměstnat ho jako hlídače krámu | Zákazníci chodí kvůli psovi a odcházejí s nákupem. Jeho mzdou je párek a drbání za levým uchem. | k:140 n:2 d:1 x:8

    ## pes_dopis | Dopis pro psa | 2 | - | po:zatoulany_pes
    Přišel dopis pro strakatého psa. Píše ovčák z hor: jmenuje se prý Alfons, má rád tvarůžky a občas si udělá výlet. Ptá se, jestli se mu u nás líbí.
    > pozvat | Pozvat ovčáka na návštěvu | Ovčák přijel, objal psa, snědl oběd a nabídl, že Alfons může jezdit na léto. Léto je tu pořád, takže zůstal. | n:6 d:3 x:10
    > odpis | Ať odpoví sám Alfons | Otisk tlapky, dva chlupy a kousek rohlíku. Ovčák odepsal, že rozuměl každému slovu. | n:3 d:1 x:28
    > vymena | Vyměnit pobyt za tvarůžky | Dorazila celá bedna. Voněla tak výrazně, že se vyprodala, jen aby už byla pryč. | k:280 n:1 d:1 x:8

    ## svatba_altan | Svatba u altánu | 4 | altan
    U altánu bude svatba! Nevěsta má šaty, ženich prstýnky a svědek proslov, který nechal doma. Hodinu před obřadem si navíc dort vyhlédl houf vos.
    > marmelada | Odlákat vosy marmeládou | Vosy dostaly vlastní stůl s ubrusem a chovaly se vzorně. Lépe než strýc z druhé strany. | n:5 d:2 x:8
    > proslov | Ať má proslov celá ves | Každý řekl jednu větu. Vznikl z toho projev o lásce, bramborách a správném skládání dřeva. Plakali všichni. | n:3 d:2 x:26
    > hostina | Prodávat koláčky i přespolním | Svatební koláčky šly na dračku. Novomanželé z toho mají na záclony a obec na lavičky. | k:380 n:2 d:1 x:8

    ## tajemny_darce | Tajemný dárce lavičky | 2 | - | navaz:darce_odhalen
    Na návsi stojí ráno nová lavička. Nikdo ji neobjednal ani nestavěl. Na opěradle je mosazný štítek: „Pro toho, kdo si potřebuje sednout.“
    > hlidka | Zjistit, kdo to byl | Noční hlídka vydržela do jedenácti. Pak usnula. Kde jinde než na té lavičce. | n:2 d:1 x:22
    > podekovat | Nechat na lavičce koláč | Koláč ráno zmizel, talíř byl umytý a na něm ležela kopretina. Tajemství pokračuje a chutná mu. | n:5 d:2 x:6
    > slavnost | Uspořádat slavnostní první sezení | Sedělo se po deseti minutách a s lístkem. Vybralo se dost na nátěr všech ostatních laviček. | k:170 n:2 d:1 x:8

    ## darce_odhalen | Piliny na rukávu | 3 | - | po:tajemny_darce
    Dárce lavičky je skoro odhalen. Tichý pán od potoka má na rukávu piliny, v kapse mosazný šroubek a tvrdí, že sbírá brouky.
    > mlcet | Nechat si to pro sebe | Celá ves ví a celá ves mlčí. Pán od potoka mezitím zkoumá brouky a potichu hobluje druhou. | n:5 d:3 x:8
    > dilna | Darovat mu lepší hoblík | Hoblík ležel ráno na jeho prahu bez podpisu. Teď má svého tajemného dárce i on. | k:-110 n:5 d:3 x:30
    > zakazka | Objednat u něj lavičky na prodej | Mluví málo, ale jeho lavičky mluví za něj. Sousední vesnice si jich vzala šest. | k:340 n:1 d:1 x:12

    ## cuketova_zaplava | Cuketová záplava | 1 | -
    Letos se urodily cukety. Všem. Lidé je nechávají sousedům za dveřmi, zazvoní a utíkají. Jedna už spí v cizím kočárku.
    > slavnosti | Vyhlásit cuketové slavnosti | Podával se cuketový guláš, cuketový koláč a cuketová limonáda. Limonádu si nikdo nepřidal, všechno ostatní zmizelo. | n:4 d:2 x:8
    > lode | Závody cuketových lodiček | Závod vyhrála loď Zelený blesk. Druhá v pořadí byla cestou snědena kachnou. | n:2 d:1 x:24
    > vyvoz | Poslat dvě fůry do města | Ve městě se jim říká „venkovská delikatesa“ a stojí trojnásob. Pšt, ať na to nepřijdou. | k:210 n:1 d:1 x:6

    ## kohout | Kohout, který spěchá | 1 | -
    Kohout začal kokrhat v půl čtvrté ráno. Povídá se, že cvičí na soutěž. Půlka vsi chodí s kruhy pod očima, druhá půlka má konečně hotové prádlo.
    > zaves | Ušít mu do kurníku závěs | Kohout teď vstává v sedm a protahuje se. Slepice si závěs pochvalují kvůli soukromí. | k:-50 n:5 d:2 x:14
    > trh | Zavést úsvitový trh | Když už jsou všichni vzhůru, nakupuje se. V pět ráno prý mrkev chutná nejupřímněji. | k:190 n:1 d:1 x:8
    > zpev | Přihlásit ho na hodiny zpěvu | Pracuje na nástupech. Pořád začíná brzo, ale už to má melodii a krásný závěr. | n:2 d:1 x:24

    ## slepice_na_poste | Slepice na poště | 2 | posta
    Do pošty vešla slepice, vystála si frontu a u okénka snesla vejce. Úřednice neví, jestli je to dopis, nebo balík.
    > znamka | Nalepit známku a odeslat | Vejce došlo celé! Adresát poslal děkovný lístek a dotaz, zda by příště šlo tucet. | n:3 d:1 x:24
    > prepazka | Zřídit slepičí okénko | Okénko má provozní dobu od svítání. Čerstvá vajíčka se prodávají rovnou s pohlednicemi. | k:170 n:1 d:1 x:8
    > uzavreni | Vyhlásit den slepic | Všichni přišli s peřím za uchem. Slepice zůstala v klidu, jen si zapsala jména. | n:5 d:2 x:6

    ## zvon_trinact | Zvon bije třináctou | 5 | kostel
    Zvon odbil v poledne třináct. Kostelník přísahá, že tahal jen dvanáctkrát. Ves stojí na návsi s lžícemi v ruce a neví, jestli jíst.
    > trinacta | Uznat třináctou hodinu | Hodina, která přebývá, patří odteď šlofíku. Nikdo nic nestihl a nikomu to nevadilo. | n:6 d:2 x:8
    > oprava | Vylézt nahoru a podívat se | Na srdci zvonu seděla kavka a přidala si jednu za sebe. Dostala vlastní zvoneček. | k:-60 n:4 d:2 x:32
    > turiste | Pozvat zvědavce na poslech | Přijeli tři autobusy lidí a jeden pán s ladičkou. Koláče se vyprodaly dřív, než zvon stačil dobít. | k:360 n:1 d:1 x:12

    ## trpaslik | Trpaslík na cestách | 1 | - | navaz:trpaslik_pohled
    Zahradní trpaslík od plotu zmizel. Na jeho místě zůstal kroužek vybledlé trávy a malý lístek: „Jdu se projít. Zalijte za mě petúnie.“
    > zalit | Zalít petúnie a čekat | Petúnie vykvetly jako nikdy. Majitelka uvažuje, že na procházku pošle i druhého trpaslíka. | n:4 d:2 x:8
    > patrat | Vypravit pátrací četu | Četa našla dva míče, konev a ztracenou vařečku. Trpaslíka ne, ale prý byl nedávno viděn u kompostu. | n:2 d:1 x:24
    > nahradnik | Najít za něj záskok | Na trávě teď po hodinách stojí dobrovolníci s čepicí. Kolemjdoucí jim dávají drobné, aby se nehýbali. | k:130 n:2 d:1 x:8

    ## trpaslik_pohled | Pohlednice od trpaslíka | 2 | - | po:trpaslik
    Pošťák nese pohlednici. Trpaslík na ní stojí před majákem a píše: „Moře je velké, konev by nestačila. Vracím se ve čtvrtek a nejsem sám.“
    > uvitani | Připravit uvítání s kapelou | Ve čtvrtek stál zpátky u petúnií. Vedle něj trpaslice s lucernou. Kapela hrála a nikdo nic neviděl. | n:6 d:3 x:8
    > domek | Postavit jim domek | Domeček má dveře, okno a ceduli „Nerušit do osmi“. Zvenku jsou slyšet drobné kroky. Asi ježek. | k:-90 n:5 d:3 x:28
    > pohledy | Tisknout další pohlednice | Trpaslík u rybníka, trpaslík na žebříku, trpaslík a cuketa. Prodává se všechno, i ta cuketa. | k:270 n:1 d:1 x:10

    ## strudl | Souboj štrúdlů | 3 | sad
    Dvě sestry pečou štrúdl podle babičky. Každá podle jiné vzpomínky. Jedna dává rozinky, druhá při tom slově odchází z místnosti. Rozhodčím má být obec.
    > remiza | Vyhlásit remízu | Porota jedla dvě hodiny, aby měla jistotu. Obě sestry uznaly, že druhý štrúdl je skoro jedlý. | n:4 d:2 x:10
    > ctvrt | Spojit oba recepty | Vznikl štrúdl napůl s rozinkami a uprostřed s hranicí z ořechů. Hranice se dodržuje. | n:2 d:1 x:28
    > prodej | Prodávat oba a počítat | Prodalo se přesně po padesáti kusech. Sto první kus zmizel a obě se tváří nevinně. | k:290 n:1 d:1 x:10

    ## film_se_zasekl | Film se zasekl | 7 | kino
    V kině se zasekl film zrovna ve chvíli, kdy hrdina otevírá dveře. Stojí tam už čtvrt hodiny. V sále je ticho a někdo šeptá, že on by tam teda nelezl.
    > dohrat | Dohrát to naživo | Hrdinu hrál pan promítač, dveře prkno a bouřku celá čtvrtá řada. Konec byl lepší než v originále. | n:6 d:2 x:10
    > hadat | Vsadit se, co je za dveřmi | Hádalo se o koláče i o drobné. Za dveřmi byla skříň. Neuhodl to nikdo a kasa je plná. | k:420 n:2 d:1 x:10
    > opravit | Ukázat dětem, jak se film lepí | Děti slepily film i sebe navzájem. Teď je v ději o jednoho psa víc a každý ví, jak se tam dostal. | n:2 d:1 x:38

    ## ctyri_sta_rohliku | Čtyři sta rohlíků | 2 | pekarna
    Někdo místo čtyřiceti rohlíků objednal čtyři sta. Rohlíky leží na pultě, pod pultem, na váze i na pekařovi. A ještě jsou teplé.
    > stavba | Postavit z nich rohlíkovou věž | Věž měřila tři metry a stála osm minut. Pak přišly děti a šunka. | n:4 d:2 x:10
    > strouhanka | Usušit a prodat jako strouhanku | Ve vsi se tři dny smažilo. Strouhanky je tolik, že ji sousedé půjčují na kýble. | k:230 n:1 d:1 x:8
    > roznest | Roznést je po celé vsi | Každý dostal pytlík a malou historku k tomu. Dva sousedé se u dveří po deseti letech konečně seznámili. | n:2 d:2 x:22

    ## mic_v_hnizde | Míč v čapím hnízdě | 4 | hriste_basket
    Trojka od poloviny hřiště letěla krásně, jen moc daleko. Míč přistál v čapím hnízdě. Čáp na něm sedí a tváří se jako budoucí tatínek.
    > nechat | Nechat mu ho a koupit nový | Čáp hlídá míč s takovou péčí, že ho chodí obdivovat celá ves. Prý už se to uvnitř hnulo. | k:-80 n:6 d:3 x:14
    > vymena | Nabídnout mu výměnou dýni | Čáp dýni prohlédl, otočil a schválil. Míč je zpátky a voní po žábách. | n:3 d:1 x:28
    > zapas | Uspořádat Čapí pohár | Hrálo se pod hnízdem o zlatou žábu z papíru. Za hosty naskočil i pošťák, rovnou s brašnou. | k:260 n:2 d:1 x:10

    ## padajici_hvezdy | Noc padajících hvězd | 2 | lampa
    Dnes v noci mají padat hvězdy. Děti mají deky, vědátor dalekohled a babičky termosku. Jediné, co ruší, jsou lampy.
    > zhasnout | Zhasnout celou náves | Bylo vidět všechno. Napočítalo se šestačtyřicet hvězd, jeden netopýr a dvě první pusy. | n:6 d:2 x:8
    > prednaska | Ať vědátor vysvětluje | Mluvil hodinu a na nebe se nepodíval ani jednou. Děti teď vědí, co je meteor. Babičky vědí, kdy přikývnout. | n:2 d:1 x:28
    > obcerstveni | Otevřít noční stánek | Kakao, koláče a hvězdy zadarmo. Koláčů padlo víc než hvězd. | k:180 n:2 d:1 x:6

    ## dopis_po_letech | Dopis za skříní | 3 | posta
    Za skříní na poště se našel zapadlý dopis. Je třicet let starý, voní levandulí a začíná slovy: „Milá Boženo, v sobotu u lípy. Vezmu si zelený klobouk.“
    > dorucit | Doručit ho Boženě | Božena si ho přečetla dvakrát a šla do skříně pro sváteční šaty. V sobotu stál u lípy pán v zeleném klobouku. | n:7 d:3 x:8
    > nahlas | Najít pisatele podle písma | Porovnávaly se nákupní lístky z celé vsi. Pisatelem je včelař, který ten klobouk nosí dodnes. | n:3 d:2 x:30
    > uklid | Prohledat i ostatní skříně | Našlo se dvanáct dopisů, deštník a slušná hromádka drobných z doby, kdy byly drobné velké. | k:210 n:2 d:1 x:12

    ## strasak_elegan | Strašák elegán | 3 | pole
    Strašák na poli dostal nové sako a sluší mu víc než půlce vsi. Vrány k němu sedají a obdivují knoflíky. Jako strašák selhal, jako elegán vede.
    > prehlidka | Uspořádat módní přehlídku | Po mezi se prošlo čtrnáct lidí, dva psi a strašák na trakaři. Strašák vyhrál a neřekl k tomu ani slovo. | n:5 d:2 x:10
    > vrany | Zaměstnat vrány jako hlídače | Vrány dostaly zrní a zodpovědnost. Hlídají tak přísně, že si hospodář musí říkat o povolení. | n:2 d:1 x:28
    > sako | Půjčovat jeho sako na svatby | Sako bylo za týden na třech svatbách. Pokaždé v něm zůstal klas pro štěstí. | k:240 n:2 d:1 x:8

    ## kniha_po_letech | Kniha vrácená po letech | 6 | knihovna
    Stařenka přinesla do knihovny knížku půjčenou před jednačtyřiceti lety. Pokuta by podle ceníku vyšla na malý domek. Knihovnice hledá brýle i správná slova.
    > odpustit | Odpustit a přidat průkazku | Stařenka si hned půjčila druhý díl. Vrátit ho slíbila do středy, neřekla do které. | n:7 d:3 x:8
    > cteni | Ať ji za pokutu předčítá dětem | Čte ve středu, děti sedí na koberci a knihovnice taky. Draky umí zahrát nejlíp z celého kraje. | n:4 d:3 x:30
    > amnestie | Vyhlásit den odpuštěných pokut | Vrátilo se tři sta knih, dva kastroly a harmonika. Dary do pokladničky předčily každou pokutu. | k:380 n:2 d:1 x:10

    ## kocka_na_lipe | Kočka na lípě | 6 | hasici
    Kočka vylezla na lípu a mňouká. Hasiči vysunuli žebřík, kočka popolezla výš. Hasiči vytáhli delší žebřík. Kočka se zjevně baví.
    > pockat | Sednout si pod strom a čekat | Kočka slezla ve chvíli, kdy si jí přestali všímat. Hasiči mezitím dohráli tři partie dámy. | n:4 d:2 x:10
    > cviceni | Udělat z toho cvičení | Nacvičilo se všechno: žebřík, plachta i rozvíjení hadice. Kočka známkovala shora ocasem. | n:2 d:1 x:36
    > sardinka | Otevřít pod lípou sardinky | Kočka byla dole za dvě vteřiny. A s ní dalších sedmnáct, o kterých nikdo nevěděl. | k:-40 n:6 d:2 x:16

    ## hasicska_soutez | Hasičská soutěž | 6 | hasici
    Sousední ves vyzvala naše hasiče na souboj ve stříkání na terč. Mají nové přilby a dost sebevědomí. My máme starou stříkačku jménem Boženka.
    > bozenka | Vsadit na Boženku | Boženka zakašlala, zafuněla a sestřelila terč i s praporkem. Naši ji pak nesli kolem návsi na ramenou. | n:6 d:2 x:14
    > vstupne | Pozvat diváky a prodat klobásy | Vyhráli oni, ale klobásy byly naše. Všichni odjeli mokří, sytí a chválili to. | k:430 n:2 d:1 x:10
    > smisene | Zamíchat družstva | Po půl hodině nikdo nevěděl, kdo ke komu patří. Skončilo to vodní bitvou a společným gulášem. | n:4 d:2 x:36

    ## vlak_navic | Vlak zastavil omylem | 7 | nadrazi
    Na nádraží zastavil rychlík, který tu stavět neměl. Vystoupilo čtyřicet lidí s kufry a ptají se na hrad, moře a oběd. Další vlak jede až večer.
    > obed | Nabídnout jim aspoň ten oběd | Moře nemáme, zato knedlíky ano. Polovina cestujících zapomněla, kam původně jela. | k:460 n:2 d:1 x:10
    > prohlidka | Provést je po vsi | Viděli lípu, kachny a sousedovu garáž zevnitř. Prý je to nejupřímnější výlet, jaký kdy zažili. | n:3 d:1 x:36
    > hry | Uspořádat zápas domácí proti kufrům | Kufry vyhrály v přetahované o jedno držadlo. Večer se na peróně mávalo a vyměňovaly se adresy. | n:6 d:2 x:12

    ## mapa_pokladu | Mapa na půdě školy | 5 | skola | navaz:poklad_truhla
    Školník našel na půdě mapu s křížkem a poznámkou „tři kroky od hrušky“. Hruška tu nikdy nestála. Nebo stála a nikdo o ní nemluví.
    > kopat | Kopat všude, kde to vypadá nadějně | Poklad zatím nikde, ale máme čtrnáct výborných děr. Do každé se hned něco zasadilo. | n:3 d:2 x:24
    > pametnici | Zeptat se pamětníků na hrušku | Každý ukázal jinam a všichni přísahali. Pro jistotu se zasadilo pět nových hrušek, ať je to příště jasné. | n:5 d:2 x:12
    > kopie | Prodávat kopie mapy | S mapou teď chodí celé rodiny. Půl vsi je prokypřené a kasa příjemně těžká. | k:340 n:1 d:1 x:10

    ## poklad_truhla | Truhla pod hruškou | 6 | - | po:mapa_pokladu
    Truhla je venku! Ležela tři kroky od pařezu, který všichni znali jako jabloň. Uvnitř není zlato, ale sto let stará kuchařka, pytlík knoflíků a vzkaz: „Kdo to našel, ať napeče a pozve sousedy.“
    > napect | Udělat přesně to | Peklo se ve dvanácti troubách naráz. Seděla celá ves u jednoho stolu, který končil až u rybníka. | n:8 d:3 x:12
    > kucharka | Vydat kuchařku znovu | Recept na buchty končí slovy „a pak už to poznáš“. Čtenáři jsou nadšení a zoufalí zároveň. | k:480 n:2 d:1 x:12
    > nova | Zakopat truhlu pro příští století | Vložili jsme vařečku, dětské kresby a recept na cukety. Snad nám to jednou odpustí. | n:4 d:2 x:42

    ## zamecke_strasidlo | Zámecké strašidlo | 9 | zamek
    Na zámku straší. O půlnoci tam něco bílého pluje po chodbě a tiše si brouká. Kastelán bydlí dočasně v hospodě a tvrdí, že kvůli kuchyni.
    > nocleh | Přespat tam celá parta | Strašidlo bylo prostěradlo na šňůře a průvan. Brouká si kastelánka, když žehlí. Snídalo se pospolu. | n:6 d:2 x:26
    > prohlidky | Zavést noční prohlídky | Návštěvníci se bojí s chutí a platí předem. Prostěradlo dostalo přidáno. | k:620 n:2 d:1 x:12
    > pohostit | Nechat mu na chodbě koláče | Ráno zbyl jen ubrousek, vzorně složený. Teď si nikdo není jistý ničím a všem se to líbí. | n:8 d:3 x:14

    ## nova_prichut | Nová příchuť | 4 | cukrarna
    Cukrářka vymýšlí letní zmrzlinu a chce radu. V užším výběru je kopr, seno a „něco růžového“. Ochutnávači už hodinu mlčí.
    > kopr | Kopr! | První lžička překvapí, druhá zmate a třetí si říká o knedlík. Má věrné příznivce. Jsou čtyři. | n:2 d:1 x:28
    > seno | Seno! | Chutná jako prázdniny u babičky. Hospodář si koupil dvě a jednu donesl krávě. | n:5 d:2 x:10
    > ruzova | Něco růžového! | Nikdo neví, co v tom je, a cukrářka se jen usmívá. Prodává se to po kbelíčcích. | k:280 n:2 d:1 x:6

    ## peniva_kasna | Kašna plná pěny | 3 | kasna
    Někdo nalil do kašny mýdlo. Pěna sahá po kolena, holubi vypadají jako beránci a tři děti se tváří neobyčejně čistě.
    > pena | Vyhlásit den pěny | Do kašny se postupně sesedala půlka vsi. Konečně taky víme, jakou barvu má sousedův pes. | n:6 d:2 x:8
    > koberce | Vyprat koberce, když už to pění | Nosily se i z vedlejší ulice. Za každý byla dvacka a rozhovor zdarma. | k:200 n:2 d:1 x:8
    > spachatel | Najít pachatele podle vůně | Vůně fialek dovedla vyšetřování k babičce. Prý to holubi už potřebovali. | n:3 d:1 x:26

    ## barva_plotu | Válka o barvu plotu | 1 | -
    Dva sousedé mají společný plot. Jeden ho chce zelený, druhý modrý. Každou noc ho někdo přetře a plot už je o prst tlustší.
    > napul | Každá strana svou barvu | Každý kouká na tu svou a je klid. Jen k sobě teď chodí nějak často na kávu, prý kvůli výhledu. | n:4 d:2 x:8
    > pruhy | Pruhy! | Plot vypadá jako obří lízátko. Sousedé se poprvé shodli: je to hrozné a už to tak nechají. | n:3 d:1 x:22
    > barvy | Pozvat celou ves, ať ho pomaluje | Každé prkno je jiné. Na jednom je kráva, na druhém slunce a na třetím taky kráva. Přespolní se na něj jezdí dívat. | k:120 n:2 d:2 x:10

    ## rybarske_zavody | Rybářské závody | 4 | molo
    Na molu se loví o pohár. Zatím vede pan učitel s botou velikosti čtyřicet čtyři. Kapr Oldřich mezitím plave mezi splávky a zdraví známé.
    > bota | Uznat botu jako úlovek | Zavedla se kategorie obuv. Do večera se ulovily tři páry a jeden dokonce pasoval. | n:5 d:2 x:10
    > ticho | Vyhlásit soutěž v tichu | Vyhrál Oldřich, nepromluvil ani slovo. Druhá skončila paní, která usnula. Body ztratila za chrápání. | n:3 d:1 x:28
    > smazene | Otevřít stánek s bramboráky | Ryba žádná, bramboráků sto osmdesát. Rybáři to označili za nejlepší sezonu vůbec. | k:290 n:2 d:1 x:8

    ## regata_valchy | Regata v neckách | 2 | -
    Na rybníku se chystá závod v čemkoli, co plave. Přihlásily se necky, vana, dveře od chlíva a jeden velmi sebevědomý sud.
    > start | Odstartovat podle pravidel | Pravidla vydržela tři metry. Vyhrály dveře od chlíva, protože jediné nezatáčely. | n:5 d:2 x:8
    > stavba | Dát den navíc na vylepšení | Vana dostala plachtu z ubrusu a kormidlo z vařečky. Potopila se s nesmírnou elegancí. | n:3 d:1 x:26
    > sazky | Prodávat místa na břehu | V první řadě bylo nejlíp vidět a nejvíc mokro. Ručníky se půjčovaly za zvláštní příplatek. | k:200 n:2 d:1 x:6

    ## malir | Malíř na návsi | 2 | -
    Přijel malíř se stojanem a chce namalovat náves. Potřebuje, aby se tři hodiny nikdo nehýbal. Slepice to odmítly rovnou.
    > stat | Zkusit to! | Ves vydržela stát sedmnáct minut. Na obraze mají všichni zadržené kýchnutí a krásné barvy. | n:4 d:2 x:14
    > hybat | Ať maluje pohyb | Obraz je jedna velká šmouha s kloboukem. Každý se v ní poznal a každý na jiném místě. | n:2 d:1 x:28
    > prodat | Ať maluje portréty na objednávku | Portrét stál stovku, s kočkou sto dvacet. Obec dostala podíl a jeden velmi přísný obraz husy. | k:260 n:1 d:1 x:8

    ## roj_na_kaplicce | Včely na kapličce | 2 | kaplicka
    Na kapličku se nastěhoval roj včel. Bzučí to celkem zbožně, ale kolemjdoucí chodí po špičkách a zdraví šeptem.
    > vcelar | Zavolat včelaře s košem | Včelař přišel, zamumlal, odnesl. Druhý den nechal na schodku sklenici medu velkou jako kýbl. | n:4 d:2 x:10
    > ul | Postavit jim vedle úl | Včely pochopily narážku a přestěhovaly se o dva metry. Záhony v okolí od té doby úplně šílí. | k:-70 n:5 d:3 x:26
    > svicky | Vyrábět z vosku svíčky | Vzniklo čtyřicet svíček a každá je trochu křivá. Prodávají se jako ruční práce, což jsou. | k:220 n:1 d:1 x:12

    ## mlyn_vodnik | Kdo mele v noci | 6 | mlyn
    Mlýn mele i v noci, ačkoli mlynář spí. Ráno je mouka v pytlích, pytle jsou zavázané na mašličku a podlaha je trochu mokrá.
    > nechat | Nechat to být a poděkovat | Mlynář nechává na schodech hrnek kakaa. Ráno je prázdný a obrácený dnem vzhůru. | n:6 d:3 x:10
    > prodej | Prodávat mouku „ze dvou směn“ | Buchty z ní prý vyskakují z plechu samy. Pekaři si ji rezervují na týden dopředu. | k:420 n:1 d:1 x:10
    > cihat | Schovat se za pytle a číhat | Vědátorka vydržela do dvou. Zapsala si „šplouch“, „pardon“ a nakreslila zelený klobouk. | n:3 d:1 x:38

    ## nejvetsi_okurka | Největší okurka | 5 | trziste
    Na tržišti se vybírá největší okurka. Favorit měří osmdesát centimetrů, jenže rozhodčí si všiml, že je to natřená cuketa.
    > cuketa | Diskvalifikovat ji, ale s poctami | Cuketa odešla jako morální vítěz. Vyhrála okurka, která vypadala trochu jako pan rozhodčí. | n:4 d:2 x:10
    > umeni | Zavést kategorii převleků | Mrkev přišla za rajče, ředkvička za třešeň a květák rovnou za oblak. Smíchem spadl jeden stánek. | n:3 d:1 x:32
    > salat | Všechno nakrájet na salát | Salát měl čtyřicet kilo a mísu ze sudu. Porce šly na odbyt i s receptem. | k:330 n:2 d:1 x:8

    ## starosta_na_den | Dětský den na radnici | 7 | radnice
    Děti dnes vedou radnici. První vyhláška: oběd začíná zákuskem. Druhá: na schodech se skáče. Třetí se zrovna obkresluje pastelkou.
    > dodrzet | Dodržet všechny vyhlášky | Dospělí měli v poledne dort a odpoledne odřená kolena. Někteří tvrdí, že konečně pochopili správu obce. | n:7 d:2 x:10
    > zapis | Jednu vyhlášku nechat napořád | Vyhrálo skákání na schodech. Na radnici teď od rána duní, zato všichni přicházejí včas. | n:4 d:3 x:36
    > dan | Schválit limonádový stánek | Výtěžek šel do obecní kasy i s účetnictvím. Příjmy: hodně. Výdaje: tři kelímky vypil starosta Pepík. | k:410 n:2 d:1 x:10

    ## husa_na_pochuzce | Husa proti pošťákovi | 2 | posta
    Husa od potoka si oblíbila pošťáka. Bohužel tak, že ho honí přes půl vsi. Dopisy chodí rychle, ale pomačkané.
    > zradlo | Ať jí pošťák nosí vlastní poštu | Husa dostává denně obálku s kukuřicí. Teď ho vyhlíží u vrat a syčí jenom na složenky. | n:5 d:2 x:8
    > doprovod | Přidělit huse služební čepici | Chodí pochůzku spolu. Husa hlídá brašnu a psi na trase přešli na zdvořilé štěkání. | n:3 d:2 x:24
    > expres | Zavést husí expres | Příplatek za rychlost se vyplácí. Doručení trvá čtyři minuty, i když si to pošťák nepřál. | k:190 n:1 d:1 x:10

    ## nocni_zahradnik | Noční zahradník | 1 | zahon
    Někdo po nocích přesazuje kytky. Záhon, který byl včera žlutý, je dnes ve tvaru ryby. Macešky si mezitím šeptají, že zítra přijde něco s fousy.
    > nechat | Nechat ho tvořit | Přibyl kocour z macešek a dokonalý čajník. Ráno se ves schází a hádá, co to bude příště. | n:5 d:2 x:8
    > sazenice | Nechat u záhonu bednu sazenic | Druhý den byla bedna prázdná a na záhoně stálo z květů „DÍKI“. S chybou, ale s citem. | k:-40 n:6 d:3 x:22
    > pruvodce | Pořádat ranní prohlídky | Průvodkyně každý obrazec vykládá jinak. U kocoura se dokonce zatleskalo. | k:150 n:1 d:1 x:10

    ## obecni_rozhlas | Rozhlas zůstal zapnutý | 6 | - | d:3-4
    Po hlášení o rajčatech zapomněl někdo vypnout obecní rozhlas. Celá ves teď poslouchá, jak hlasatel svačí a zpívá si o kedlubně.
    > poslouchat | Nic mu neříkat | Zpíval až do večera a měl úspěch. Když se to dozvěděl, zčervenal a přidal druhou sloku. | n:6 d:2 x:8
    > porad | Dát mu vlastní pořad | Jmenuje se Svačina s hlasatelem. Mluví se o počasí, okurkách a o tom, kdo zase nezavřel branku. | n:3 d:2 x:24
    > reklama | Nabídnout hlášení na objednávku | „Paní od lípy vzkazuje, že má bábovku.“ Za pět korun. Bábovka zmizela během znělky. | k:200 n:1 d:1 x:8

    ## kalendar | Obecní kalendář | 6 | - | d:3-4
    Obec chce vydat kalendář a hledá dvanáct fotek. Přihlásilo se dvacet osm zahrádek, devět koček a pán, který umí stát na hlavě.
    > kocky | Dát hlas kočkám | Dvanáct měsíců, devět koček, tři z nich dvakrát. Srpnová spí a je na ní vidět, že to myslí vážně. | n:5 d:2 x:8
    > hlava | Pán na hlavě, všech dvanáct | Stojí na hlavě u rybníka, v sadu i ve frontě. Je to nejdivnější kalendář v kraji a nejprodávanější. | k:300 n:1 d:1 x:10
    > vsichni | Udělat jednu fotku celé vsi | Nafotili jsme ji napočtvrté. Pokaždé někdo mrkl, ale na téhle mrkají všichni, takže je to v pořádku. | n:3 d:2 x:26

    ## sach_v_kavarne | Šachová bitva | 3 | kavarna
    V kavárně se třetí den hraje jedna šachová partie. Oba hráči mlčí, mhouří oči a pijí čaj. Dnes se ukázalo, že jeden z nich hraje dámu.
    > nerusit | Neříkat jim to | Partie skončila smírem a dojetím. Oba tvrdí, že tak silného soupeře ještě neměli. | n:4 d:2 x:12
    > pravidla | Sepsat nová pravidla | Vznikla Vesnická hra: kůň skáče přes cukřenku a král smí na záchod. Učí se ji celá kavárna. | n:2 d:1 x:28
    > divaci | Přidat židle pro diváky | Napětí by se dalo krájet. Krájely se ale větrníky a hodně jich bylo. | k:250 n:2 d:1 x:6

    ## dlouhy_ubrus | Nejdelší ubrus | 5 | latky
    V obchodě s látkami spletli objednávku a dorazila role dlouhá jako celá náves. Kostkovaná. Prodavačka stojí uprostřed a hledá konec.
    > stul | Prostřít jeden stůl pro celou ves | Každý přinesl židli a hrnec. Na ubrusu zůstala mapa všech omáček a nikdo ji nechce vyprat. | n:7 d:3 x:10
    > zastery | Ušít všem zástěry | Ves je teď celá kostkovaná. Zdálky vypadáme jako piknik, který jde do práce. | n:3 d:2 x:32
    > metraz | Prodat to na metry | Kostky se rozletěly po celém kraji. V sousední vsi z nich mají záclony a tvrdí, že to byl jejich nápad. | k:370 n:1 d:1 x:10

    ## jezek_v_kolonialu | Ježek v koloniálu | 1 | kolonial
    V koloniálu se mezi kartáče zabydlel ježek. Prodavačka na to přišla, když se jeden kartáč na pultě urazil a odešel.
    > cenovka | Dát mu jmenovku a místo v regálu | Jmenovka hlásí „Neprodejné, ale milé“. Lidé si chodí pro kartáč a odcházejí s úsměvem. | n:5 d:2 x:8
    > zahrada | Přestěhovat ho na zahradu | Má domek z bedýnky a večerní obchůzku. Slimáci si podali hromadnou stížnost. | n:3 d:2 x:22
    > maskot | Udělat z něj znak obchodu | Ježek je na taškách, na výloze i na mýdle. Tržba narostla a on dostává podíl v jablkách. | k:160 n:1 d:1 x:8

    ## krava_na_hristi | Kráva v bráně | 5 | statek
    Kráva ze statku si lehla přímo do branky a přežvykuje. Zápas s vedlejší vsí začíná za deset minut a oni už se smějí.
    > brankarka | Nechat ji chytat | Nedostala jediný gól. Ne že by chytala, ale nikdo neměl odvahu vystřelit. | n:6 d:2 x:12
    > presun | Přesunout zápas o kus vedle | Hrálo se mezi dvěma kabáty jako za mlada. Skončilo to jedenáct jedenáct a všichni si pamatují každý gól. | n:4 d:1 x:34
    > mleko | Prodávat o přestávce čerstvé mléko | Hosté si koupili mléko, tvaroh i zvonec. Kráva mezitím snědla rozhodčímu žlutou kartu. | k:320 n:2 d:1 x:10

    ## zkouska_varhan | Varhany kýchají | 5 | kostel
    Varhany při hlubokém tónu kýchnou. Varhaník tvrdí, že je to vítr. Děti tvrdí, že je to skřítek. Zkouška sboru se nedá dokončit pro smích.
    > cistit | Vyčistit píšťaly | Vyletěl prach, dva míčky a ptačí pírko. Varhany teď hrají tak čistě, že sbor musí zpívat líp. | k:-90 n:6 d:3 x:30
    > skladba | Napsat skladbu s kýchnutím | Premiéra měla název Pozdrav pánbůh. Celá ves kýchla v taktu a varhaník se klaněl třikrát. | n:4 d:1 x:36
    > koncert | Uspořádat koncert na opravu | Vybralo se do klobouku, do druhého klobouku a do futrálu od basy. Na závěr si varhany kýchly samy. | k:350 n:2 d:1 x:10

    ## prazdninova_posta | Papírová vlaštovka | 5 | skola
    Ze školního okna vyletěla papírová vlaštovka a přistála na návsi. Je na ní napsáno: „Kdo to čte, má u nás v půl čtvrté limonádu.“
    > prijit | Přijít v půl čtvrté | Přišlo jedenáct dospělých a každý přinesl svou vlaštovku. Limonáda došla, létalo se do večera. | n:6 d:2 x:14
    > soutez | Vyhlásit soutěž v létání | Nejdál doletěla vlaštovka z vysvědčení. Její majitel by radši, kdyby doletěla ještě dál. | n:3 d:1 x:36
    > odpoved | Poslat jim zpátky objednávku | Děti otevřely limonádovou poštu. Objednávky létají dovnitř, mince přicházejí po schodech. | k:290 n:2 d:1 x:10

    ## zamecky_ples | Zahradní slavnost | 9 | zamek
    Na zámku má být zahradní slavnost. Pozvánky jsou rozeslané, jen se na ně vloudila chyba: místo „ve slavnostním“ tam stojí „ve slaměném“.
    > slama | Přijít ve slaměném | Klobouky, sukně i kravaty ze slámy. Zámek takhle elegantní stodolu ještě nezažil. | n:8 d:3 x:14
    > dilna | Otevřít předem slaměnou dílnu | Babičky učily plést celý kraj. Kastelán si upletl límec a odmítá ho sundat. | n:4 d:2 x:48
    > hoste | Prodat vstupenky i přespolním | Přijelo dvě stě hostů a tři hladové kozy. Z klobouků zbyly do večera jenom stuhy. | k:680 n:2 d:1 x:14

    ## bytovka_vune | Pět obědů v jednom domě | 8 | bytovka
    V bytovce vaří každé patro něco jiného a na schodech se to potkává. Svíčková, rybí polévka, palačinky. Domovnice navrhuje jednat.
    > menu | Vyvěsit společný jídelníček | Chodí se po patrech od polévky k palačinkám. Schodiště je nejlepší restaurace ve vsi. | n:7 d:3 x:12
    > hrnec | Uvařit všechno v jednom hrnci | Nikdo neumí říct, co to bylo. Všichni si přidali a kocour ze sklepa taky. | n:4 d:1 x:42
    > jidelna | Otevřít dům veřejnosti v neděli | Hosté platí v přízemí, nahoru jdou hladoví a dolů se skoro kutálejí. Příští neděle už je vyprodaná. | k:520 n:2 d:1 x:12

    ## medved_od_medu | Medvěd od medu | 1 | vcelin | navaz:medved_podruhe | d:1-2
    U včelína sedí medvěd. Nic nerozbil, na nikoho nezavrčel, jenom kouká na úl a vzdychá. Včely se tváří, že nejsou doma.
    > lzicka | Dát mu lžičku medu | Medvěd si ji vzal mezi dva prsty a olizoval ji do západu slunce. Lžičku vrátil. Umytou. | n:5 d:2 x:8
    > hlidac | Nabídnout mu místo hlídače | Smlouva zněla: jedna sklenice týdně a volné neděle. Od té doby se do včelína neodvážila ani vosa. | k:90 n:2 d:1 x:10
    > zpev | Zkusit ho uspat zpěvem | Usnula půlka osady a včely. Medvěd si poslechl všechny sloky a zatleskal. | n:3 d:1 x:22

    ## medved_podruhe | Medvěd přišel zas | 2 | vcelin | po:medved_od_medu | d:1-2
    Medvěd je zpátky a nepřišel s prázdnou. Před včelín položil hromadu borůvek, tři hřiby a něčí dávno ztracenou botu. Teď čeká.
    > hostina | Pozvat ho k ohni na večeři | Seděl hezky, nemlaskal a dolil všem čaj. Jen na písničku si vzal špalek přímo doprostřed. | n:6 d:3 x:8
    > vymena | Zavést pravidelnou výměnu | Borůvky za med, hřiby za placky. Účty vede medvěd, protože má nejčitelnější otisk palce. | k:140 n:2 d:1 x:10
    > bota | Najít majitele boty | Botu si zkusili všichni a nepadla nikomu. Medvěd se na chvíli zarazil a potichu si ji obul. | n:3 d:1 x:28

    ## kdo_hlida_ohen | Kdo hlídá oheň | 1 | ohniste | d:1-1
    Oheň přes noc skoro vyhasl. Hlídat měl Pepa, který tvrdí, že hlídal Franta. Franta tvrdí, že hlídal oheň sám sebe.
    > rozpis | Udělat rozpis hlídek | Každý hlídá hodinu a předává klacek. K ránu měl hlídku pes a jako jediný opravdu neusnul. | n:2 d:2 x:22
    > spolu | Hlídat všichni společně | Všichni hlídali tak poctivě, že vznikly tři písničky a jeden strašidelný příběh o vařečce. | n:5 d:2 x:6
    > zavod | Vyhlásit závod v rozdělávání | Vyhrála babička jednou sirkou. Mladí si od ní teď kupují lekce a platí borůvkami i korunami. | k:80 n:2 d:1 x:10

    ## komu_tece | Komu teče do stanu | 1 | stan | d:1-1
    V noci sprchlo a do jednoho stanu teče. Jeho obyvatelé leží v louži, drží nad sebou hrnec a hádají se, čí to byl nápad stavět v důlku.
    > presun | Přestěhovat stan i s nimi uvnitř | Šest lidí, čtyři kolíky a jeden povel. Obyvatelé mávali ven jako z kočáru a hrnec drželi až do cíle. | n:3 d:1 x:24
    > strouha | Vykopat kolem stanu strouhu | Vzniklo první koryto v osadě. Do rána na něm měly děti mlýnek z kůry a loď ze skořápky. | n:3 d:2 x:16
    > azyl | Vzít je na noc k sobě | V sousedním stanu jich spalo sedm. Prý nikdy nespali hůř a nikdy se tolik nenasmáli. | n:6 d:2 x:6

    ## prvni_kolo_syra | První kolo sýra | 1 | - | d:1-2
    Koza dala mléko, mléko dalo sýr a osada má první vlastní kolo. Je trochu hranaté a zatím ho všichni jen obcházejí. Kdo do něj řízne?
    > krajet | Rozdělit ho hned všem | Každý dostal kousek velký jako palec. Jedlo se potichu, s očima zavřenýma a s velkou úctou ke koze. | n:5 d:2 x:8
    > zrat | Nechat ho zrát | Zraje ve voze a voní tak, že vůz stojí o kus dál, než stál včera. Prý to bude stát za to. | n:2 d:1 x:26
    > trh | Prodat ho kolemjdoucím | Pocestný zaplatil a zeptal se, jak se takový tvar dělá. Tajemství zní: spadlo to ze stolu. | k:110 n:2 d:1 x:8

    ## boudicka | Boudička se srdíčkem | 1 | - | d:1-1
    Osada potřebuje boudičku. Tu se srdíčkem ve dveřích. Všichni se shodli, že je nutná, a nikdo ji nechce mít za zády.
    > vyhled | Postavit ji s výhledem na les | Je to nejklidnější místo široko daleko. Fronta se tvoří i z lidí, kteří si chtějí jenom přemýšlet. | n:5 d:2 x:8
    > srdicko | Nechat děti vyřezat dveře | Místo srdíčka je tam ježek. Podívat se z něj ven dá trochu práce, ale každý to musí zkusit. | n:3 d:1 x:22
    > mince | Dát ke dveřím kasičku na údržbu | Koruna za vstup, dvě za klid. Nejvíc vydělává v době, kdy se myje nádobí. | k:80 n:2 d:1 x:8

    ## kolo_od_vozu | Páté kolo u vozu | 1 | vuz | d:1-2
    Když se vybalovalo, našlo se pod plachtou kolo navíc. Vůz má čtyři, stojí a nic nepotřebuje. Kolo se tváří dotčeně.
    > stul | Udělat z něj stůl | Sedí se kolem dokola a nikdo není v čele. Jen hrnky je třeba stavět mimo díry. | n:5 d:2 x:8
    > kutalet | Zkusit, kam se dokutálí | Kolo přeskočilo potok, objelo rybník a zastavilo se u ohně. Přesně v místě, kde chyběla židle. | n:3 d:1 x:24
    > kovar | Prodat ho pocestnému s vozíkem | Pocestný měl tři kola a hodně trpělivosti. Odjel rovně a zpíval si. | k:100 n:2 d:1 x:6

    ## veverka_lzice | Veverka a lžíce | 1 | - | d:1-2
    Mizí lžíce. Každé ráno jedna. Stopa z drobků vede k velké bříze na kraji lesa, kde někdo nahoře velmi spokojeně cinká.
    > orisky | Nabídnout veverce oříšky | Výměna proběhla na pařezu, kus za kus. Jednu lžíci si nechala. Asi na polívku. | n:4 d:2 x:12
    > vylez | Vylézt se podívat | V dutině byl uklizený příborník: lžíce vlevo, šišky vpravo. Zeptali jsme se jí, jestli nechce poradit i nám. | n:3 d:1 x:24
    > vyrezat | Vyřezat nové a pár jich prodat | Řezbáři se rozjeli a nadělali jich čtyřicet. Veverka se dívala z větve a zjevně vybírala. | k:100 n:2 d:1 x:8

    ## srub_bez_dveri | Srub bez dveří | 1 | srub | d:1-2
    Srub je hotový, rovný a krásný. Jen v něm nikdo neudělal dveře. Tesař stojí uvnitř a dělá, že si prohlíží strop.
    > okno | Prosekat nejdřív okénko na svačinu | Tesař dostal chleba, čaj a spoustu rad. Dveře si vyřízl k večeru sám a přesně na míru. | n:3 d:1 x:24
    > strecha | Vylézt střechou a nechat to tak | Chodí se tam po žebříku a návštěvy padají shora rovnou ke stolu. Zatím si nikdo nestěžoval. | n:5 d:2 x:8
    > ukazka | Ukazovat ho jako hlavolam | „Jak se dostal dovnitř?“ Pocestní platí za každý pokus a tesař jim zevnitř fandí. | k:110 n:2 d:1 x:8

    ## studna_odmlouva | Studna odmlouvá | 1 | studna | d:1-2
    Kdo zavolá do studny „haló“, tomu se vrátí „no jo“. Dvakrát to ověřil dřevorubec a jednou i jeho teta, která si nevymýšlí.
    > povidat | Povídat si s ní | Na „dobrou noc“ odpovídá „tobě taky“ a na otázky o počasí mlčí. Osada má novou kamarádku. | n:5 d:2 x:8
    > zkoumat | Spustit dolů zvědavce na laně | Dole byla police, svíčka a kluk Vojta, který se tam schoval před mytím nádobí. Volá prý rád. | n:3 d:1 x:26
    > vestba | Nechat si od ní radit za korunu | Odpovídá všem stejně a každý odchází spokojený. „No jo“ se zkrátka hodí skoro na všechno. | k:120 n:2 d:1 x:6

    ## svetylko_na_zricenine | Světýlko na zřícenině | 1 | - | d:1-2
    Nahoře na zřícenině v noci svítí světýlko. Bliká a hýbe se. U ohně padlo jedenáct teorií a jedna z nich počítá s drakem.
    > vyprava | Vypravit se tam potmě | Světlušky! Stovky, přímo v rytířském sále. Zpátky se šlo šeptem a nikdo nemusel svítit. | n:6 d:2 x:14
    > odpovedet | Zablikat zpátky lucernou | Tři bliknutí tam, tři zpátky. Nikdo neví, kdo si s námi psal, ale rozloučil se slušně. | n:3 d:1 x:26
    > drak | Držet se teorie o drakovi | Děti kreslí draky, dospělí vyprávějí a pocestní si kupují obrázky. Drak je zatím moc spokojený. | k:110 n:3 d:1 x:8

    ## co_do_kotliku | Co přijde do kotlíku | 1 | ohniste | d:1-2
    Kotlík je jeden a názory jsou tři. Houbovou, rybí, nebo borůvkovou? Kuchař stojí nad vodou s vařečkou a počítá do sta.
    > vsechno | Všechno dohromady | Barvu té polívky ještě nikdo nepojmenoval, ale chuť překvapila. Kuchař dodnes neví čím. | n:2 d:1 x:26
    > poradnik | Každý den jinou, podle pořadníku | Zavládl mír. Jen ve čtvrtek se tajně chodí jíst k sousednímu ohni, kde mají placky. | n:4 d:2 x:14
    > soutez | Uspořádat ochutnávku pro pocestné | Vyhrála borůvková, která měla být původně k placce. Kuchař se klaněl a vybíral do klobouku. | k:90 n:3 d:1 x:8

    ## hnizdo_na_strome | Strom, který nejde pokácet | 1 | drevorubec | d:1-2
    Dřevorubec stojí se sekerou u nejrovnějšího stromu v lese. Nahoře je hnízdo a v něm pět otevřených zobáků, které se hádají o housenku.
    > nechat | Nechat strom stát | Dostal cedulku „Obsazeno“. Sýkory zpívají dřevorubci od rána a on si tvrdí, že mu to nevadí. | n:6 d:2 x:8
    > pozorovat | Postavit vedle posed na koukání | Zapisuje se každý krok i každá housenka. Dřevorubec už pozná Pípu od Pípy a hájí je před kunou. | k:-40 n:5 d:3 x:26
    > jiny | Najít jiný a ten prodat v prknech | Druhý strom byl skoro stejně rovný. Prkna z něj jsou jen trošku zvlněná. Prý leknutím. | k:120 n:2 d:1 x:10

    ## podkova_pro_stesti | Podkova pro štěstí | 3 | kovarna | d:2-3
    Kovář ukoval podkovu tak povedenou, že se na ni chodí dívat i koně odvedle. Celá víska chce vědět, komu přinese štěstí.
    > kun | Nechat ji koni | Kůň si vykračuje jako na přehlídce a ostatní tři nohy se snaží stačit. Štěstí má na každém čtvrtém kroku. | n:7 d:2 x:8
    > strom | Pověsit ji na strom pro všechny | Kdo jde kolem, sáhne si. Podkova se leskne a větev je o kus níž než ostatní. | n:4 d:3 x:18
    > dalsi | Ukovat jich padesát na prodej | Štěstí jde na odbyt. Jen kovář z té dřiny usnul vestoje a prý měl šťastné sny. | k:200 n:1 d:1 x:10

    ## kam_s_peci | Kam s pecí | 3 | - | d:2-3
    Víska dostala darem kachlovou pec. Je krásná, zelená a váží jako dva koně. Stojí uprostřed cesty a už se v ní zabydlela kočka.
    > cesta | Zatopit rovnou na cestě | Peklo se venku, jedlo se venku a cesta se obcházela loukou. Kočka vedla výdej buchet. | n:6 d:2 x:8
    > valeni | Přesunout ji na kládách | Čtyřicet lidí, osm klád a jeden povel, kterému nikdo nerozuměl. Dojela a kočka ani nevstala. | n:3 d:2 x:26
    > pujcovna | Půjčovat ji po domech na den | Pec jezdí na voze a má objednávky na měsíc dopředu. Kočka taky. | k:190 n:2 d:1 x:10
    `);

  /* ---------- pojmenování města ---------- */
  var pojmenovani = [
    'Terimikov', 'Mikoterice', 'Dolní Tykání', 'Horní Ťukání', 'Terimiky nad Rybníkem', 'Mikulerov', 'Teriny Mikiny',
    'Tykadlov', 'Bublaninov', 'Šlofíkov', 'Hrníčkovice', 'Velké Nicnedělání', 'Malé Všechnostihání',
    'Kachní Zátiší', 'Pantofle nad Potokem', 'Povidlany', 'Vrzalov u Mlýna', 'Zapomenutá Houska', 'Drobenkov',
    'Kdesi u Lípy', 'Třešňová Pecka', 'Ospalá Hůrka', 'Cvrčkovy Schody', 'Dolní Peřina', 'Horní Peřina',
    'Kopretinov', 'Štrúdlovice', 'Slunečná Mez', 'Bačkorov', 'Žabí Kvákání', 'Medová Zatáčka', 'Lipohrádek',
    'Kozí Odpočinek', 'Mokrá Ponožka', 'Smíškov u Kaluže', 'Půldruhé Chalupy', 'Vařečkov', 'Zelené Zábradlí',
    'Hezkov', 'Dvoubuchtí', 'Za Vraty', 'Pohodlná Lhůtka', 'Čmelákovice', 'Pekáčov pod Dekou', 'Trakařiště',
    'Ještěchvilkov', 'Dvojhrnečkov', 'Modrá Konvička'
  ];

  /* ---------- neshoda v hlasování: hází se mincí ---------- */
  var mince = radky(`
    Každý chce něco jiného. Mince už si leští kabát.
    Jedna ku jedné. Rozhodne ten, kdo má dvě strany a žádný názor.
    Neshoda! Obecní mince byla vytažena z ponožky.
    Letí, letí… a zakutálela se pod lavičku. Platí to!
    Mince dopadla na hranu. Kachna do ní strčila. Rozhodnuto.
    Dvě hlavy, dva nápady. Mince má hlavu jenom jednu, tak to půjde rychle.
    Hodil ji strejda, chytil ji pes. Výsledek je trochu oslintaný, ale platný.
    Diskuse byla krásná. Teď ji ukončí dvacetník s čistým svědomím.
    Mince se točí. Všichni dělají, že je to nezajímá.
    Nerozhodně. Slovo dostává kov.
    Mince promluvila. Řekla „cink“ a my jsme to pochopili.
    Protože máte oba pravdu, musel rozhodnout někdo, kdo neví nic.
    Hlasy jsou vyrovnané a oběd stydne. Házíme!
    Mince spadla do guláše. Kuchař ji vylovil a výsledek potvrdil.
    Los padl. Kdo nevyhrál, vybírá příště zákusek.
    Komise ve složení mince, kuchař a holub se usnesla.
    Orel, nebo panna? Kachna hlasovala pro orla.`);

  /* ---------- návrat do hry ---------- */
  var navrat = radky(`
    @1-1 Vítej u ohně! Čaj je teplý a tvoje místo na kládě taky.
    @1-1 Tábor hlásí: stany stojí, kotlík bublá, medvěd se jen ptal na cestu.
    @1-1 Jsi zpátky! Nikdo nic nepodpálil. Tedy kromě ohniště.
    Vítej zpátky! Lípa o kousek povyrostla, jinak jsme na nic nesahali.
    @2 Ahoj! Kasy cinkají a kohout se po tobě ptal.
    @2 Jsi tu! Pekařka hned utíká pro teplou buchtu.
    @2 Náves hlásí: všechno stojí, nikdo se neurazil.
    @2 Zatímco jsi byl[|a] pryč, slepice měla důležitou schůzi. Bez závěru.
    @2 Dobře, že jdeš. Někdo musí pochválit ty záhony.
    @3 Městečko se protáhlo, zívlo a zamávalo ti.
    @2 Obchody mezitím pilně prodávaly. Mrkni do kasiček.
    @2 Na lavičce ti drží místo. Trochu na něm spí kočka.
    Nic ti neuteklo. Jenom jedna husa, a ta se vrátila.
    Lidé si na tebe schovali pár přání a jeden drb.
    @3 Zpátky v úřadě! Klobouk visí tam, kde jsi ho nechal[|a].
    @2 Už jsi doma. Boty si klidně nech, náves je zametená.
    Přesně včas! Zrovna se tu nic neděje a je to krásné.`);

  /* ---------- povýšení ---------- */
  var poradi = {
    2: { titul: 'Osada', text: 'Stany mají sousedy a sruby voní pryskyřicí. Už nejsme výlet, jsme osada!' },
    3: { titul: 'Velká osada', text: 'Máme vlastní drby a dva názory na každou věc. K jednomu ohni už se nevejdeme!' },
    4: { titul: 'Malá víska', text: 'V okolí se o nás mluví. Prý tu dobře pečou a málo spěchají.' },
    5: { titul: 'Živá víska', text: 'Kdo jede kolem na kole, zpomalí a ukazuje prstem. Slepice si na slávu zvykají rychle.' },
    6: { titul: 'Velká víska', text: 'Na pozdravení celé návsi už nestačí jedno mávnutí. Trénujeme obě ruce.' },
    7: { titul: 'Pěkná ves', text: 'Dopisy k nám trefí i bez nakreslené mapky. Pošťákovi se po těch obrázcích trochu stýská.' },
    8: { titul: 'Velká ves', text: 'Přijel autobus výletníků a ptal se na památky. Ukázali jsme jim nás.' },
    9: { titul: 'Městys', text: 'Smíme pořádat trhy a tvářit se důležitě. To druhé už umíme dávno.' },
    10: { titul: 'Městečko snů', text: 'Výš už to nejde, tam bydlí jenom čápi. Kapela hraje, buchty voní a celé městečko vám dvěma mává.' }
  };

  /* ---------- kronika: {jmeno} i {co} vždy v 1. pádě ---------- */
  var kronika = {
    postaveno: radky(`
      Hotovo! {co}. Stavitelé sbalili kladiva a snědli poslední řízek.
      Do obecní mapy přibylo políčko: {co}.
      Páska je přestřižená. Nově tu máme: {co}. Nůžky půjčila sousedka.
      {co}: stavitelé už odešli, zvědavci přišli.
      Od dneška to tu stojí: {co}. Kdo nešel okolo schválně, šel okolo omylem.
      Kolaudace proběhla bez závad a s koláči. Předmět: {co}.
      Děda, který dohlíží na všechno, uznale pokýval. Důvod: {co}.`),
    pristehovani: radky(`
      Nová tvář mezi námi: {jmeno}. Dvě bedny, jedna lampa a spousta otázek.
      Dneska se stěhuje {jmeno}. Sousedé pomáhají hlavně radami.
      {jmeno} vybaluje hrnce. První návštěva dorazila za čtyři minuty.
      Vítej u nás! V sešitě obyvatel je nový řádek: {jmeno}.
      Kde včera bylo ticho, dneska někdo píská. Bydlí tu {jmeno}.
      Do kroniky přibylo nové jméno: {jmeno}. Napoprvé správně!
      Na uvítanou je něco dobrého. Dostává to {jmeno} a kousek každý, kdo šel kolem.`),
    pribeh: radky(`
      Zapsáno do kroniky, kapitola „{co}“. Písař se u toho smál.
      „{co}“: tak se bude jmenovat historka, kterou tu uslyší i vnoučata.
      Dneska se tu mluví jenom o jednom: „{co}“.
      Případ „{co}“ je uzavřen. Spis leží pod koláčem.
      Přibyla další stránka: „{co}“. Trochu pokapaná od polívky.
      „{co}“ je za námi a všichni už to vyprávějí jinak.`),
    prani: radky(`
      {jmeno} se dnes usmívá od ucha k uchu. Splněné přání: {co}.
      Odškrtnuto v obecním sešitě: {co}. Nejhlasitěji to oslavuje {jmeno}.
      Přání splněno: {co}. Kdo si to přál? {jmeno}!
      Starostové zase nezklamali. {jmeno} děkuje, předmět díků: {co}.
      {jmeno} to vypráví na potkání: {co}, a přesně podle přání!
      {co}. Bylo to jenom přání a teď je to pravda. Raduje se {jmeno}.`)
  };

  /* ---------- tipy ---------- */
  var tipy = radky(`
    @1-1 Začni ohněm, stanem a studnou. Zbytek osady se k nim přidá sám.
    @1-1 Do nové doby se jde společně: stačí dost zkušeností a jeden krátký úkol pro oba.
    @1-2 Stan jde přestavět na srub a srub na chalupu. Obyvatelé zůstanou, jen budou mít víc místa.
    Stará osada může zůstat stát. Nic se nepřestaví, dokud neřekneš.
    @1-2 Včelín, políčko i dřevorubec dají lidem práci. A tobě vždycky pár mincí.
    @2 Klepni na dům a uvidíš, kdo v něm bydlí a co ho trápí.
    @2 Obchody vydělávají, i když máš hru zavřenou. Stačí občas vybrat.
    Plná kasa už nic nepřidá. Vyber ji a zase se rozběhne.
    Přání obyvatel jsou nejrychlejší cesta ke zkušenostem.
    Když se nikdo nestěhuje, podívej se, co lidem chybí. Oni ti to řeknou.
    @2 Dům potřebuje cestu. Přes kopřivy se nikdo stěhovat nechce.
    @2 Lavička, lípa a záhon stojí málo a náladu zvednou hodně.
    @3 Společné stavby dokončíte jen spolu. Každý přidá aspoň desetinu a větu do kamene.
    Příběh má víc konců a žádný není špatný. Vyber ten, co tě rozesměje.
    Když se v hlasování neshodnete, rozhodne mince. Na ni se nezlobte.
    Práce blízko domova dělá lidem radost. Hlavně jejich botám.
    Budovu můžeš přesunout jinam. Obyvatelé si toho skoro nevšimnou.
    @2 Před stavbou zkus dům otočit. Vchod k cestě vypadá mnohem líp.
    @2 Vylepšený obchod víc vydělá a lidem se v něm víc líbí.
    @2 Obchod má rád zákazníky v dosahu. Postav ho mezi domy, ne na samotě.
    @2 Příjezdová silnice je dobrý začátek. Veď od ní cestu na náves.
    Velké stavby trvají déle. Spusť je večer a ráno bude hotovo.
    Peníze jsou společné. Před velkým nákupem se domluvte, co má přednost.
    Každý obyvatel má svou povahu. Bručouna potěšíš taky, jen to nepřizná.
    @2 Komu se nelíbí jméno souseda, může ho přejmenovat. Soused se nezlobí.
    @3 Děti potřebují školku, školu a místo, kde se smějí umazat.
    @2 Večer se rozsvítí okna i lampy. Stojí za to se jen dívat.
    @2 Pěšina, dlažba, nebo silnice? Lidé dojdou po všem. Vyber, co ti ladí.
    @3 Molo patří na kraj vody. Na louce by bylo smutné.
    @2 Park vznikne snadno: pár stromů, lavička a kus pěšiny.
    Nic tu nechátrá a nikdo tě nehoní. Městečko počká.
    Nálada má víc složek. Zvedni tu nejnižší, je to nejvíc znát.
    Nejde ti nová stavba? Možná čeká na vyšší úroveň městečka.
    @2 Rodinný dům pojme víc lidí než chalupa. Chalupa má zase hezčí komín.
    Kronika si pamatuje všechno. I tu věc s kozou.
    @2 Psí louka potěší psy, jejich lidi i okolní záhony.
    Dochází koruny? Vyber kasy, splň nějaké přání a za chvíli bude zase z čeho stavět.
    Rozestavěná společná stavba čeká na vás oba. I malý příspěvek ji posune.`);

  /* ---------- slavnosti: jedna týdně od 5. úrovně, pořadí t % 12 ---------- */
  function polozky(s, klice) {
    return s.split('\n').map(function (r) { return r.trim(); }).filter(Boolean).map(function (r) {
      var o = {}; r.split('|||').forEach(function (x, i) { o[klice[i]] = R(x.trim()); }); return o;
    });
  }
  var slavnosti = polozky(`
    pout ||| Velká pouť ||| Kolotočáři čekají za humny a perníkář už zdobí srdce. Stačí se složit a náves se roztočí. ||| Kolotoč zpíval do tmy. Na lípě visí perníkové srdce s nápisem „Naší vsi“ a nikdo se nehlásí, že ho nakousl.
    posviceni ||| Posvícení ||| Hospodyně by napekly koláče pro celý kraj, jen potřebují víc mouky, máku a jeden opravdu velký stůl. ||| Napeklo se osm set koláčů a zbyl jeden. Leží pod sklem, protože nikdo nechtěl být ten poslední.
    harmonikari ||| Sraz harmonikářů ||| Ohlásilo se čtyřicet harmonikářů. Potřebují pódium, polívku a sousedy s pevnými nervy. ||| Všichni hráli totéž, jen každý odjinud. Kousek po deváté se náhodou potkali a bylo to krásné.
    cukety ||| Cuketové hody ||| Cuket je zase víc než obyvatel. Uspořádáme hody, než nám začnou platit nájem? ||| Podávalo se jedenáct chodů a poznaly se jen tři. Vítězná cuketa vedla průvod na vlastním trakaři.
    lampiony ||| Lampionový průvod ||| Děti lepí lampiony už od pondělí. Chybí papír, svíčky a někdo, kdo jim řekne, kudy se jde. ||| Průvod obešel náves pětkrát, protože nikdo nechtěl být první doma. Rybník měl nebe nahoře i dole.
    bosky ||| Bosý den ||| Jeden den bez bot! Stačí zamést náves, vyčistit potok a přesvědčit bručouny. ||| Boty stály v řadě pod lípou a odpočívaly. Největší bručoun má na patě smajlíka a tvrdí, že o něm neví.
    senosec ||| Slavnost sena ||| Louka voní a kosy jsou nabroušené. Ještě sehnat hrábě, limonádu a kapelu, co nemá sennou rýmu. ||| Kupka byla vyšší než kovář. Slezl z ní až k večeru a prý odtamtud viděl příští týden.
    boruvky ||| Borůvkový bál ||| Lesy jsou modré a kbelíky plné. Na bálu se smí tančit jen s modrým jazykem. ||| Tančilo se do půlnoci. Modré jsou ubrusy, housle i pan hostinský a ani jedno nejde vyprat.
    knedliky ||| Knedlíkový turnaj ||| Švestkové proti meruňkovým, souboj století. Je potřeba tvaroh, kotel a rozhodčí s prostorným svetrem. ||| Skončilo to nerozhodně, tak se hned jela odveta. Rozhodčí ji prospal pod stolem s máslem na bradě.
    trakare ||| Trakařové derby ||| Trať vede kolem rybníka a každá posádka veze jednu babičku. Chybí praporky a odvážné babičky. ||| Vyhrála paní, která cestou předjela vlastní trakař. Babičky chtějí příště řídit.
    strasaci ||| Bál strašáků ||| Každý dům postaví strašáka a večer se s ním půjde tancovat. Sháníme slámu, klobouky a staré kabáty. ||| Do průvodu se přidal jeden, kterého nikdo nestavěl. Tančil nejlíp ze všech a ráno byl zase na poli.
    pohadky ||| Noc pohádek ||| Pod lípu patří deky, na deky děti a k nim někdo, kdo umí hlas draka. Přidáte se? ||| Drak byl tak hodný, že ho děti nechtěly pustit domů. Poslední pohádku dospávala celá náves.
  `, ['id', 'nazev', 'uvod', 'splneno']);

  // Velký táborák: slavnost 1. doby (koná se místo týdenní slavnosti)
  var taborak = {
    id: 'taborak', nazev: 'Velký táborák',
    uvod: 'Kytara je naladěná skoro celá a buřty čekají na klacky. Ještě hora dřeva, lampiony a může se začít.',
    splneno: 'Zpívalo se, dokud oheň neusnul. Ráno chyběly tři hlasy, jedna struna a všechny buřty.',
    vety: radky(`
      Přišli všichni. I ten, co tvrdil, že nepřijde.
      Znám jenom refrén. Zpívám ho za celou písničku.
      Buřt mi upadl do ohně. Vzpomínáme na něj hezky.
      Tancoval[|a] jsem kolem ohně. Oheň uhýbal líp než já.
      Lampiony svítí i do rybníka. Žáby mají taky slavnost.
      Kytara má pět strun. Šestou zpívá děda.
      Ještě zítra ze mě bude cítit kouř. Těším se na to.
      Takový večer by se měl umět složit do kapsy.`)
  };

  /* ---------- vzácní návštěvníci: id | jméno | co řekne | kde | úroveň | rekvizita ---------- */
  var hoste = polozky(`
    flasinetar ||| Flašinetář ||| Umím čtyři písničky. Jestli se chceš zbavit té třetí, stačí koruna. ||| naves ||| 1 ||| flasinet
    ztraceny_turista ||| Ztracený pocestný ||| Podle mapy stojím v moři. Musím říct, že je tu nečekaně sucho. ||| silnice ||| 1 ||| mapa
    balonkar ||| Pán s balonky ||| Držím je pevně. Nebo ony mě. To se pozná, až zafouká. ||| naves ||| 3 ||| balonky
    malirka_mlhy ||| Malířka mlhy ||| Maluju mlhu nad rybníkem. Tenhle bílý papír je už skoro hotový. ||| rybnik ||| 1 ||| stojan
    dratenice ||| Drátenice ||| Spravím hrnec, konev i špatnou náladu. U hrnce ručím za výsledek. ||| naves ||| 1 ||| vozik
    motylar ||| Pan motýlář ||| Chytím motýla, pochválím ho a pustím. Někteří se vracejí pro další chválu. ||| naves ||| 2 ||| sit
    capi_pozorovatelka ||| Paní, co hlídá čápy ||| Pšt! Támhleten čáp stojí na jedné noze a myslí si, že o tom nevím. ||| rybnik ||| 2 ||| dalekohled
    knoflikar ||| Knoflíkář ||| Mám knoflíky na všechno. I na věci, které se nezapínají. ||| silnice ||| 2 ||| vozik
    svetobeznik ||| Světoběžník na kole ||| Jedu kolem světa. Vyrazil jsem v úterý a už mám za sebou dva kopce. ||| silnice ||| 3 ||| kolo
    postacka_odvedle ||| Pošťačka odvedle ||| Nesu zatoulaný dopis. Tak dlouho jsem hledala adresu, až jsme zabloudili oba. ||| silnice ||| 3 ||| kolo
    knihovna_na_kole ||| Putovní knihovnice ||| Půjčuju pohádky z nosiče. Z kopce se čtou rychleji. ||| silnice ||| 3 ||| kolo
    zabi_dirigent ||| Dirigent žab ||| Druhé hlasy se opozdily o celé léto. Tak ještě jednou, od „kvák“! ||| rybnik ||| 3 ||| stojan
    lampar ||| Lampář ve výslužbě ||| Chodím se dívat, jestli tma dělá svou práci pořádně. Zatím spokojenost. ||| naves ||| 3 ||| lucerna
    bylinkarka ||| Bylinkářka ||| Tohle je na spaní, tohle na zuby a tohle je pampeliška, ta je na radost. ||| naves ||| 1 ||| kos
    morsky_rybar ||| Rybář od moře ||| Pěkný rybník. Ale kde máte příliv? Počkám tu na něj, mám čas. ||| rybnik ||| 3 ||| sit
    sberatel_ozven ||| Sběratel ozvěn ||| Zavolej něco pěkného! Tvou ozvěnu si pak odnesu domů v kufru. ||| naves ||| 4 ||| kufr
    potulny_krejci ||| Potulný krejčí ||| Zkrátím kalhoty i dlouhou chvíli. Kalhoty radši měřím dvakrát. ||| naves ||| 4 ||| kufr
    vzduchoplavec ||| Vzduchoplavec ||| Balon mi uletěl, koš mi zůstal. Sedím v něm a dělám, že letím. ||| silnice ||| 4 ||| kos
    hvezdar ||| Hvězdář na cestách ||| V poledne hvězdy vidět nejsou, ale já je zdravím i tak. Ze slušnosti. ||| naves ||| 4 ||| dalekohled
    hledacka_studanek ||| Hledačka studánek ||| Našla jsem jich devadesát devět. Na stovku si schovávám žízeň. ||| silnice ||| 4 ||| konev
    ochutnavac_buchet ||| Inspektor buchet ||| Kontrola! Ukažte mi všechny makové. Žádný strach, stopy nezůstanou. ||| naves ||| 5 ||| kufr
    harmonikar_bez_kapely ||| Harmonikář bez kapely ||| Kapela mi šla napřed. To bylo loni. Určitě na mě někde čekají. ||| silnice ||| 5 ||| harmonika
    kouzelnik ||| Kouzelník na dovolené ||| Králík si vzal volno taky. V klobouku teď nosím svačinu. ||| naves ||| 5 ||| klobouk
    sberatelka_pohledu ||| Sběratelka pohlednic ||| Posílám si je sama sobě. Mám pak doma radost, že jsem se ozvala. ||| silnice ||| 5 ||| kufr
    houbarska_kralovna ||| Houbařská královna ||| Kde rostou, to ti neřeknu. Ale tímhle směrem se nedívám schválně. ||| silnice ||| 6 ||| kos
    posel_s_kytici ||| Posel s kyticí ||| Nesu kytici na adresu „Té nejhodnější“. Zvoním už u čtrnáctého domu. ||| naves ||| 6 ||| kytice
    bublinarka ||| Bublinářka ||| Tahle bublina vydrží tři vteřiny. Zato celé tři stojí za to. ||| kasna ||| 6 ||| bubliny
    kloboucnice ||| Kloboučnice ||| Hlava se dá vybrat ke každému klobouku. Ta tvoje by unesla i pero. ||| kasna ||| 6 ||| klobouk
    ochutnavac_vody ||| Znalec vody ||| Kulatá chuť, dlouhý závěr a v pozadí tóny holuba. Výborná kašna! ||| kasna ||| 7 ||| konev
    vynalezkyne ||| Vynálezkyně ||| Sestrojila jsem stroj, který nic nedělá. Je na to potřeba šest ozubených kol. ||| kasna ||| 7 ||| vozik
    pani_s_lucernou ||| Paní s lucernou ||| Svítím si i ve dne. Některé dobré nápady jsou totiž moc malé. ||| rybnik ||| 8 ||| lucerna
    basnik ||| Básník bez rýmu ||| Na „rybník“ mám jenom „trpaslík“. Zůstanu tu, dokud nepřijde něco lepšího. ||| rybnik ||| 8 ||| kytice
  `, ['id', 'nazev', 'veta', 'kde', 'min_uroven', 'rekvizita']);
  hoste.forEach(function (h) {
    h.min_uroven = +h.min_uroven;
    if (h.kde === 'kasna') h.min_uroven = Math.max(h.min_uroven, odemceni('kasna'));
    h.doba = [dobaUrovne(h.min_uroven), 4];
  });

  /* ---------- tajemství: podminka je jen pro výpočty a testy, hráči se NIKDY neukazuje ---------- */
  var tajemstvi = polozky(`
    kruh_lip ||| Lipový kruh ||| Osm lip a uprostřed nic. Kdo si tam stoupne, slyší prý včely i zítřejší počasí. Teď je to jenom vaše místo. ||| 8 lip na všech osmi polích kolem jednoho pole (na prostředním nestojí budova)
    ctyri_rohy ||| Čtyři světla ||| Na každém rohu návsi svítí lampa. Kdo jde v noci domů, má čtyři stíny a s žádným se nenudí. ||| lampa na všech 4 rozích návsi
    u_vody ||| Tři místa u vody ||| Na první lavičku se sedá před večeří, na druhou po ní a na třetí, když se nechce domů. Rybník zná všechny důvody. ||| 3 lavičky do 2 polí od rybníka
    buchtova_ulice ||| Buchtová ulice ||| Pekárna, cukrárna a kavárna tak blízko sebe, že se vůně popletly. Kdo tudy projde hladový, dojde domů sytý jenom z čichání. ||| pekarna, cukrarna a kavarna navzájem do 3 polí
    ticho ||| Nejtišší kout ||| Knihovna, knihkupectví a lavička. Je tu takové ticho, že je slyšet, jak někdo na druhé straně obrací stránku. ||| knihovna, knihkupectvi a lavicka navzájem do 3 polí
    pulnoc ||| Dvě okna o půlnoci ||| Celá ves spala a vy dva jste tu byli ve stejnou chvíli. Sova to viděla, ale slíbila, že to nikomu nepoví. ||| pole videl obou hráčů do 10 minut od sebe, mezi 23. a 1. hodinou
    kvetouci_kasna ||| Kvetoucí kašna ||| Tolik záhonů kolem jedné vody! Ráno v ní plavou okvětní lístky a holubi kolem chodí po špičkách. ||| kasna, kolem které je do 1 pole aspoň 6 záhonů
    brizova_alej ||| Bílá alej ||| Šest bříz v jedné řadě. Když kolem nich projdeš pomalu, světlo ti celou cestu mrká do očí. ||| 6 bříz těsně za sebou v jedné řadě (stejné x, nebo stejné y)
    lavicka_na_samote ||| Lavička pro nikoho ||| Široko daleko nic, jen tahle lavička. Kdo ji našel, ten zrovna nikoho nehledal. A přesto se sem vejdou dva. ||| hotová lavicka, kolem které do 6 polí nestojí žádná jiná budova ani ozdoba (cesty nevadí)
    jmenovci ||| Dva jednoho jména ||| V jednom domě slyší na totéž jméno dva lidé. K obědu se volá jednou a přiběhnou oba. ||| dva obyvatelé jednoho domu mají stejné křestní jméno a aspoň jeden ho má od hráče (řádek n/<id>)
  `, ['id', 'nazev', 'veta', 'podminka']);

  /* ---------- základní kámen: návrhy vět do 60 znaků, píše je hráč za sebe ---------- */
  var kamen = radky(`
    Tady jsme to spolu začali.
    Pro nás dva a pro všechny, co přijdou.
    Postaveno z trpělivosti a buchet.
    Kdo tohle čte, dluží pusu tomu, kdo to psal.
    Ať je tu vždycky někdo doma.
    První kámen. Ten druhý nesl někdo hezčí.
    Drží to pohromadě. My taky.
    Měřil[|a] jsem to od oka a od srdce.
    Ať se tu nikdy nespěchá.
    Jeden kámen ode mě, druhý od tebe.
    Za sto let tu budeme sedět zas. Na polštářku.
    Kdyby to spadlo, já to nestavěl[|a].
    Pod tímhle kamenem spí jeden tajný plán.
    S tebou bych stavěl[|a] i z písku.
    Tady bude hezky i v pondělí.
    Nejdřív jsme měli sen, potom lopatu.
    Vydrží to déle než nedělní bábovka.
    Pro ty dva, co se nemohli dohodnout na barvě.`);

  /* ---------- cedulka se vzkazem: rychlé návrhy do 80 znaků ---------- */
  var vzkazy = radky(`
    Byl[|a] jsem tu a myslel[|a] na tebe. Teď je řada na tobě.
    Tady by to chtělo lavičku. A na ní nás dva.
    Tohle místo je zabrané pro naše příští rande.
    Neříkám, že jsem utratil[|a] všechno. Ale nedívej se do kasy.
    Kdo tohle najde první, vybírá dnes film.
    Křivě je to tu schválně. Miluju tě.
    Dlužíš mi buchtu. Víš moc dobře za co.
    Pusa od rybníka. Trochu mokrá.
    Máš to tu hezké. Podruhé už to neřeknu. Moc hezké!
    Sem nic nestav, prosím! Mám plán. Zatím nevím jaký.
    Kdo je tu starosta? Já. A kdo má poslední slovo? Ty.
    Až budeš mít těžký den, přijď sem. Kachny poslouchají.
    Zítra vařím já. Tahle cedule platí jako smlouva.
    Ta koza není moje práce. Asi.
    Stýská se mi. A to jsi jenom ve vedlejším pokoji.
    Nádobí na tebe čeká. Já taky, ale s větší radostí.
    Takové místo někde doopravdy je. Vyrazíme ho hledat?
    Jdu spát. Zhasni a přijď taky.
    Za masáž zad prozradím, co stavím příště.
    Za tímhle stromem jsem ti právě poslal[|a] pusu.`);

  /* ---------- zřícenina, spoření, dárky ---------- */
  var zricenina = {
    nazev: 'Zřícenina',
    popis: 'Kdysi zámek. Jednou zase bude. Úroveň {uroven}.',
    vety: radky(`
      Zdi tu stojí po pás a kopřivy po bradu. Výhled je ale královský.
      Zbylo jedno okno. Zato je z něj vidět až na rybník.
      Kos tu bydlí v rytířském sále a nájem platí písničkou.
      Prý tu straší. Zatím se ale našla jen ztracená rukavice.
      Kdo si tu potichu sedne, ten uslyší, jak se kameny těší.
      Schody vedou nahoru a končí v nebi. Zatím.`),
    nelze: 'Tady jednou bude stát zámek.',
    jinde: 'Zámek patří na zříceninu, nikam jinam.',
    lze: 'Je čas! Ze zříceniny může být zase zámek. Založte ho spolu.',
    zalozeno: 'Kos dostal náhradní byt ve věži. Zámek se staví!'
  };
  // {co} = Mesto.data.T[typ].ctvrty (4. pád), {jmeno} = JMENA v 1. pádě, {mame} a {cena} = penizeText
  var setrime = {
    tlacitko: 'Šetříme na tohle',
    zrusit: 'Už nešetříme',
    prouzek: 'Šetříme na {co}: {mame} z {cena}',
    nastaveno: 'Prasátko stojí na stole. Šetří se na {co}.',
    zruseno: 'Prasátko má volno. Zase se utrácí.',
    otazka: '{jmeno} šetří na {co}. Koupit přesto?',
    ano: 'Koupit',
    ne: 'Počkám',
    dost: radky(`
      Prasátko cinká až po uši! Na {co} máme dost.
      Naspořeno na {co}. Teď už jen najít to správné místo.
      Máme to! Na {co} stačíme i s rezervou na koláč.`)
  };
  // teri/miki: prepinac, stavi_se, ceka = komu dárek patří; prislo, od = kdo ho dal
  var darek = {
    prepinac: { teri: 'Pro Teri', miki: 'Pro Mikiho' },
    stavi_se: { teri: 'Staví se dárek pro Teri. Pšt!', miki: 'Staví se dárek pro Mikiho. Pšt!' },
    ceka: { teri: 'Stuhu smí rozvázat jen Teri.', miki: 'Stuhu smí rozvázat jen Miki.' },
    prislo: { teri: 'Teri pro tebe něco postavila. Má to na střeše mašli!', miki: 'Miki pro tebe něco postavil. Má to na střeše mašli!' },
    tlacitko: 'Rozbalit',
    od: { teri: 'Dárek od Teri', miki: 'Dárek od Mikiho' },
    rozbaleno: radky(`
      Stuha je dole a všichni tleskají. Je to tvoje!
      Papír létá na všechny strany. Kočka si už jeden kus zabrala.
      Překvapení! Všichni to věděli a nikdo nic neřekl.
      Takový dárek by se za zády neschoval.
      Mašli si vzala koza. Prý jí jde k očím.
      Rozbaleno! Vrátit se to nedá, líbit se to musí.
      Pod stuhou stavba a v ní kus něčí radosti.
      Tolik papíru! Děti z něj už staví vlastní vesnici.`)
  };

  /* ---------- čtyři doby ----------
   * uvod = jedna věta pod název doby, oslava = celá obrazovka při vstupu do doby,
   * ukol_* = společný úkol, kterým se z TÉTO doby jde dál (u 4. doby je to zámek) */
  var doby = [
    { nazev: 'Osadníci', uvod: 'Louka, vůz, oheň a spousta plánů.',
      oslava: 'Kola vozu se zastavila a už se jim dál nechce. Kouř stoupá, kotlík bublá a louka má první obyvatele. Tady to začíná.',
      ukol_nazev: 'Vyměřit náves', ukol_text: 'Kdo chce vesnici, musí mít kde se potkávat. Složte se na kolíky a provázek a najděte jí spolu střed.' },
    { nazev: 'Víska', uvod: 'První opravdové střechy a první opravdové drby.',
      oslava: 'Provázek je natažený, náves má střed a kolem něj porostou chalupy. Stan ještě schováme. Co kdyby přijela návštěva!',
      ukol_nazev: 'Vydláždit náves', ukol_text: 'Boty zůstávají v blátě a jejich majitelé taky. Složte se na dláždění, ať se dá na náves i v nedělním.' },
    { nazev: 'Ves', uvod: 'Kdo tu jen projížděl, začíná zpomalovat.',
      oslava: 'Dlažba klape pod podpatky a u cesty zastavilo první auto. Řidič se chtěl jenom zeptat na cestu. Už tu má chalupu.',
      ukol_nazev: 'Dostat se na mapu', ukol_text: 'Na mapě jsme zatím jen skvrna od kávy. Složte se na měřiče a pozvěte je na oběd, ať nakreslí pořádnou tečku.' },
    { nazev: 'Městečko', uvod: 'Tečka na mapě a zámek na obzoru.',
      oslava: 'Máme tečku na mapě! A kde stál jeden vůz, tam se teď hledá místo na zaparkování. Kdo by to byl řekl? Vy dva.',
      ukol_nazev: 'Vrátit zámku střechu', ukol_text: 'Zřícenina na vás čeká od prvního večera u ohně. Teď už ji spolu dokážete postavit celou.' }
  ];

  /* ---------- úvod hry: tři krátké obrazovky ---------- */
  var uvod_hry = [
    { nadpis: 'Třetí den na cestě', text: 'Teri a Miki vezou krytý vůz, první osadníky a truhlu s pár mincemi. Mapu mají taky. Vzhůru nohama.', tlacitko: 'A dál?' },
    { nadpis: 'Louka u rybníka', text: 'Les voní, rybník se leskne a nahoře spí zřícenina zámku. Vůz se tu zastavil sám. To se bere jako znamení.', tlacitko: 'Zůstaneme' },
    { nadpis: 'Tak vybalovat!', text: 'Oheň už hoří a kotlík bublá. Zbývá postavit stan, srub a pak postupně všechno ostatní. Spolu to zvládnete.', tlacitko: 'Začít' }
  ];

  /* ---------- věty lidí podle toho, kde bydlí nebo pracují ---------- */
  var vety_typu = {
    vuz: radky(`
      Bydlíme na kolech. Kdyby nás to tu omrzelo, stačí zapřáhnout.
      Ve voze máme ložnici, kuchyň a spíž. Je to jedna bedna.
      Plachta šustí jako kniha. Usínám vždycky na druhé stránce.
      V noci zafoukalo a já si myslel[|a], že zase jedeme.
      Kolo skřípe, i když stojíme. Asi ze zvyku.
      Vůz si nechám navždycky. Aspoň na kytky.`),
    stan: radky(`
      Ve stanu je místo pro dva. Nebo pro mě a moje boty.
      Kolíků mělo být osm. Máme sedm a jednu vidličku.
      Vchod tu někde je. Zevnitř ho hledám každé ráno znovu.
      Spím na šišce. Každou noc na jiné, a pořád je to ta samá.
      Kdo šel v noci kolem, zakopl o provázek. Známe se už všichni.
      Stan se staví pět minut. Jenom první hodina je horší.`),
    srub: radky(`
      Mám dveře! Pět minut jsem je jenom otvíral[|a] a zavíral[|a].
      Stěny voní pryskyřicí a rukáv se od nich nechce pustit.
      Srub je rovný. To jenom louka je nakřivo.
      Každé kládě říkám jménem. Ta nad postelí je Ludvík.
      Konečně střecha, do které nemusím šťouchat koštětem.
      Mezi kládami je mech a v mechu brouk. Nájem neplatí.`),
    drevorubec: radky(`
      Zavolal[|a] jsem „padá!“ a veverka pro jistotu uhnula.
      Za každý poražený strom sázím dva. Les si to počítá.
      Piliny mám v botách, ve vlasech i ve svačině.
      Sekera je ostrá, ráno míň. To platí i o mně.
      Kdo štípá dřevo, ten se zahřeje dvakrát. A pak třetí den leží.
      Datel mi radí. Bohužel bez přestávky.`),
    tesarna: radky(`
      Dvakrát měř, jednou řež a potřetí hledej tužku za uchem.
      Vyrobil[|a] jsem stůl. Kýve se jenom na jednu stranu.
      Hoblinky si berou děti. Mají z nich paruky.
      Trám je rovný jako svíčka. Trochu ohnutá svíčka.
      Hřebík jsem trefil[|a] napoprvé. Škoda, že ne ten správný.
      Z odřezků budou lžíce. Z odřezků lžic budou párátka.`),
    vcelin: radky(`
      Včely znám všechny. Tahle je Maruška. A tahle taky.
      Se včelami se mluví potichu. Ony pak bodají taky potichu.
      Med mám i na klice. Návštěvy se u nás zdrží.
      Mezi námi, dělají to ony. Já jenom držím klobouk.
      Dneska přinesly lipový. Mám z toho sladkou bradu.
      Medvěd se ptal na cenu. Aspoň si to myslím, utíkal[|a] jsem.`),
    policko: radky(`
      Zasel[|a] jsem řepu. Vzešlo něco, co tvrdí, že je mrkev.
      Políčko je malé, ale záda bolí jako od velkého.
      Hlídám hrášek. Zatím přede mnou neutekl.
      Zajíc chodí na kontrolu každé ráno. Úrodu schvaluje průběžně.
      První brambora! Chodí se na ni dívat celá osada.
      Kámen, kámen, brambora, kámen. Tak nějak vypadá můj den.`),
    kovarna: radky(`
      U výhně je teplo i v noci. Chodí se sem hlavně povídat.
      Bouchám celý den a domů chodím potichu, abych si odpočinul[|a].
      Kladivo má jméno. Říkám mu Tichošlápek.
      Podkovy nesou štěstí. Hlavně tomu, kdo je prodává.
      Hřebíky dělám na kusy, zato každý má svou povahu.
      Kůň stál jako socha. To já jsem poskakoval[|a].`),
    studna: radky(`
      Zavolal[|a] jsem do studny „haló“ a ona mě opravila.
      Voda je tak studená, že zuby cinkají o hrnek.
      Do studny mi spadl klobouk. Žáby v něm prý pořádají schůze.
      Kdo jde pro vodu, vrací se s novinkami. Voda se rozlije cestou.
      Rumpál vrže. Aspoň každý ví, kdo má žízeň.
      Kbelík se vytahuje snadno. Teda ten prázdný.`),
    ohniste: radky(`
      Nejdřív se zpívá, pak se mlčí. To druhé nám jde líp.
      U ohně se neříkají lži. Jenom hodně dlouhé pravdy.
      Placka je zvenku černá a zevnitř syrová. Přesně podle receptu.
      Oheň praská a nikdo nemusí nic říkat.
      Svetr mi voní kouřem. Už ho nikdy nevyperu.
      Upekl[|a] jsem bramboru v popelu. Teď ji ještě najít.`)
  };

  /* ---------- drobné funkce ---------- */
  // správný rod textu: string vrátí beze změny, z {m,z} vybere
  function rod(text, zena) { return typeof text === 'string' ? text : zena ? text.z : text.m; }
  // texty, přání, příběhy nebo hosté, kteří patří do doby 1–4 (výsledek se pamatuje)
  var pamDoby = typeof WeakMap === 'function' ? new WeakMap() : null;
  function vDobe(pole, doba) {
    if (!pole || !doba) return pole || [];
    var p = pamDoby && pamDoby.get(pole);
    if (!p) { p = {}; if (pamDoby) pamDoby.set(pole, p); }
    return p[doba] || (p[doba] = pole.filter(function (x) { return !x.doba || (x.doba[0] <= doba && doba <= x.doba[1]); }));
  }
  // tituly povýšení drží krok s názvy úrovní v datech
  Object.keys(poradi).forEach(function (u) {
    var U = Mesto.data && Mesto.data.UROVNE && Mesto.data.UROVNE[u];
    if (U && U.nazev) poradi[u].titul = U.nazev;
  });
  // doplní {jmeno}, {co}… do šablony
  function dopln(sablona, co) {
    return rod(sablona).replace(/\{(\w+)\}/g, function (c, k) { return co[k] == null ? c : co[k]; });
  }

  vety.mince = mince; // stejné věty, simulace je hledá tady

  Mesto.texty = {
    jmena: jmena, povolani: povolani, stavy: stavy, povahy: povahy, vety: vety, prani: prani, pribehy: pribehy,
    pojmenovani: pojmenovani, mince: mince, navrat: navrat, poradi: poradi, kronika: kronika, tipy: tipy,
    slavnosti: slavnosti, taborak: taborak, hoste: hoste, tajemstvi: tajemstvi, kamen: kamen, vzkazy: vzkazy,
    zricenina: zricenina, setrime: setrime, darek: darek, doby: doby, uvod_hry: uvod_hry, vety_typu: vety_typu,
    rod: rod, dopln: dopln, vDobe: vDobe
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = Mesto.texty;
})(typeof globalThis !== 'undefined' ? globalThis : window);
;
/* 15_teren.js */
/* Městečko – terén ze semínka. Čistá funkce (stejné semínko = stejná krajina). */
(function (G) {
  'use strict';
  var M = G.Mesto = G.Mesto || {};
  var N = 48, KOD = ['trava', 'louka', 'voda', 'potok', 'les', 'pole'];
  function mix(a) { a = Math.imul(a ^ (a >>> 16), 0x85ebca6b); a = Math.imul(a ^ (a >>> 13), 0xc2b2ae35); return (a ^ (a >>> 16)) >>> 0; }
  function sum(seme, x, y) { return mix(Math.imul(x + 101, 374761393) ^ Math.imul(y + 57, 668265263) ^ Math.imul((seme | 0) + 1, 1274126177)) / 4294967296; }
  function hladky(seme, x, y, m) { // plynulý šum
    x /= m; y /= m; var i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j;
    f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    var a = sum(seme, i, j), b = sum(seme, i + 1, j), c = sum(seme, i, j + 1), d = sum(seme, i + 1, j + 1);
    return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
  }
  var pamet = new Map();
  function gen(seme) {
    seme = (Number(seme) || 0) | 0;
    if (pamet.has(seme)) return pamet.get(seme);
    var P = new Uint8Array(N * N), x, y, i;
    var cx = 24, cy = 24;
    function uv(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
    var zam = { x: 20, y: 11, w: 5, h: 5 }; // zřícenina: hned za osadou, z prvního pohledu nahoře nad vozem
    // les obklopuje osadu zblízka, výběžky sahají až k prvním pozemkům; dál louky
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var d = Math.hypot((x - cx + 0.5) / 24, (y - cy + 0.5) / 24);
      var s = hladky(seme, x, y, 6) * 0.65 + hladky(seme + 9, x, y, 3) * 0.35, k = 0, zad = y < zam.y + 1 && x > 10 && x < 34 ? 0.24 : 0; // za zříceninou hustěji
      if (d + (s - 0.5) * 0.62 + zad > 0.7) k = 4;
      else if (d > 0.27 && hladky(seme + 3, x, y, 5) > 0.58) k = 1;
      P[y * N + x] = k;
    }
    // rybník na návsi (uvnitř okruhu cest 20..27 × 20..27 je 6×6 návsi)
    var rx = 2.0 + sum(seme, 1, 1) * 0.5, ry = 1.7 + sum(seme, 2, 1) * 0.4, px = 24, py = 23.6;
    for (y = 21; y < 27; y++) for (x = 21; x < 27; x++)
      if (Math.pow((x + 0.5 - px) / rx, 2) + Math.pow((y + 0.5 - py) / ry, 2) <= 1.12) P[y * N + x] = 2;
    // potok: z rybníka k levému okraji (−x), mírně se vlní; vodu má osada po levé ruce, výhled na zříceninu zůstává volný
    var sy = 23 + (sum(seme, 3, 1) > 0.5 ? 1 : 0), potok = [];
    function voda(a, b) { if (uv(a, b) && P[b * N + a] !== 2) { P[b * N + a] = 3; potok.push([a, b]); } }
    y = sy; var klid = 0;
    for (x = 23; x >= 0; x--) {
      voda(x, y); if (P[y * N + x] === 2) continue;
      var cil = sy + Math.round((hladky(seme + 21, x, 3, 9) - 0.5) * 12), kr = ++klid < 4 ? 0 : cil > y ? 1 : cil < y ? -1 : 0;
      if (kr) { y += kr; voda(x, y); klid = 0; }
    }
    // vyšlapaná pěšina: od kraje +x k návsi (víc na začátku není, zbytek si osadníci vyšlapou sami)
    var cesty = [], je = {};
    function cesta(a, b) { var q = a + '.' + b; if (uv(a, b) && !je[q]) { je[q] = 1; cesty.push([a, b]); if (P[b * N + a] > 3) P[b * N + a] = 0; } }
    // rovně podél vozu, dál nejvýš tři mírné ohyby o jedno pole, vždy na stejnou stranu a daleko od sebe
    var ry2 = 23 + Math.floor(sum(seme, 4, 1) * 3), hy = ry2, smer = sum(seme, 6, 1) < 0.5 ? -1 : 1, ohybu = 1 + Math.floor(sum(seme, 5, 1) * 3), dalsi = 35 + Math.floor(sum(seme, 7, 1) * 2);
    for (x = 27; x < N; x++) {
      cesta(x, hy);
      if (ohybu && x === dalsi) { hy += smer; cesta(x, hy); ohybu--; dalsi += 4 + Math.floor(sum(seme, 8, ohybu) * 2); }
    }
    // podél silnice trochu volněji
    cesty.forEach(function (c) { for (var a = -1; a <= 3; a++) for (var b = -1; b <= 3; b++) { // před pěšinou dál, ať ji koruny nezakryjí
      var X = c[0] + a, Y = c[1] + b; if (uv(X, Y) && P[Y * N + X] === 4 && sum(seme, X, Y) > 0.4) P[Y * N + X] = 0; } });
    // kolem zříceniny kousek louky, před ní volný výhled
    for (y = zam.y - 1; y < zam.y + zam.h + 3; y++) for (x = zam.x - 1; x < zam.x + zam.w + 3; x++) if (P[y * N + x] === 4) P[y * N + x] = 0;
    // osada sama stojí na louce, les smí jen do krajů prvních pozemků
    for (y = 17; y < 31; y++) for (x = 17; x < 33; x++) if (P[y * N + x] === 4) P[y * N + x] = 0;

    // stromy a keře v otevřené krajině: jen na pohled, stavba i cesta je odstraní
    var vuz = { x: 28, y: ry2 - 2, o: 0 }, ohn = { x: 28, y: ry2 + 1, o: 0 }, stromy = [], STR = new Uint8Array(N * N);
    function volnoS(x, y) {
      var i = y * N + x; if (P[i] > 1) return 0; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { if (je[(x + a) + '.' + (y + b)]) return 0; if (uv(x + a, y + b) && P[(y + b) * N + x + a] === 2) return 0; }
      if (x >= vuz.x - 2 && x <= vuz.x + 3 && y >= vuz.y - 1 && y <= ohn.y + 2 || x >= zam.x - 1 && x <= zam.x + zam.w && y >= zam.y - 1 && y <= zam.y + zam.h) return 0;
      var sl = x - y, ra = x + y, vs = vuz.x - vuz.y, vr = vuz.x + vuz.y; if (Math.abs(sl - vs) <= 2 && ra > vr && ra < vr + 9) return 0;                 // nezakrýt vůz
      if (Math.abs(sl - zam.x + zam.y) <= 4 && ra > zam.x + zam.y + 8 && ra < zam.x + zam.y + 16) return 2;                                            // před zříceninou jen keře
      return 1;
    }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      var v = volnoS(x, y); if (!v) continue;
      var sl = x - y - vuz.x + vuz.y, ra = x + y - vuz.x - vuz.y, haj = hladky(seme + 31, x, y, 4), kul = ra < -3 && ra > -15 && sl > -8 && sl < 13, h = sum(seme + 41, x, y), uLesa = 0;
      for (i = 0; i < 4; i++) { var ax = x + [1, -1, 0, 0][i], ay = y + [0, 0, 1, -1][i]; if (!uv(ax, ay) || P[ay * N + ax] === 4) uLesa++; }
      var p = (haj > 0.7 ? 0.42 : haj > 0.58 ? 0.16 : 0.035) + (kul ? 0.1 : 0) + (uLesa ? 0.18 : 0), hd = sum(seme + 43, x, y), druh;
      if (h < p && v === 1) druh = haj > 0.58 || uLesa ? (hd < 0.62 ? 'smrk' : hd < 0.85 ? 'briza' : 'lipa') : hd < 0.3 ? 'smrk' : hd < 0.62 ? 'briza' : hd < 0.95 ? 'lipa' : 'jablon';
      else if (h > (v === 2 ? 0.86 : 0.965)) druh = 'ker'; else continue;
      STR[y * N + x] = druh === 'ker' ? 2 : 1;
      stromy.push({ x: x, y: y, druh: druh, px: x + 0.3 + sum(seme + 45, x, y) * 0.4, py: y + 0.3 + sum(seme + 46, x, y) * 0.4, k: 0.82 + sum(seme + 47, x, y) * 0.34 });
    }
    var V = {
      seme: seme, N: N, pole: P, KOD: KOD,
      typ: function (x, y) { return uv(x, y) ? KOD[P[y * N + x]] : 'les'; },
      nahoda: function (x, y, k) { return sum(seme + 77 + (k || 0) * 13, x, y); }, // 0–1, stálé pro dlaždici (výběr podoby stromu, kytky…)
      cesty: cesty, vjezd: { x: N - 1, y: hy }, naves: { x0: 21, y0: 21, x1: 26, y1: 26 }, rybnik: { x: px, y: py, rx: rx, ry: ry }, potok: potok,
      start: { vuz: vuz, ohniste: ohn }, zamek: zam,
      stromy: stromy, strom: function (x, y) { return uv(x, y) ? STR[y * N + x] : 0; }, // 0 nic, 1 strom, 2 keř
      obdelnik: function (u) { var a = M.data.UROVNE[Math.max(1, Math.min(10, u | 0))].oblast, x0 = 24 - (a >> 1); return { x0: x0, y0: x0, x1: x0 + a - 1, y1: x0 + a - 1 }; },
      oblast: function (u) { var r = V.obdelnik(u); return function (x, y) { return x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1; }; }
    };
    if (pamet.size > 20) pamet.clear();
    pamet.set(seme, V);
    return V;
  }
  M.teren = { gen: gen };
})(typeof globalThis !== 'undefined' ? globalThis : window);
;
/* 20_sim.js */
/* Městečko – výpočty. Čisté funkce bez DOM: stav(radky, now), akce(radky, now, kdo, a), lze(…), slouc(…).
   Peníze se nikam neukládají jako jedno číslo. Vždy = START + výběry + odměny + příběhy − co stojí věci, které opravdu platí.
   Prohraná stavba (střet) se nepočítá, takže se peníze vrátí samy. Podrobnosti v SIM.md. */
(function (G) {
  'use strict';
  var M = G.Mesto = G.Mesto || {};
  var D = M.data, T = D.T, N = D.N, MIN = 60e3, HOD = 3600e3, DEN = 24 * HOD;
  var HR = D.HRACI, PRVNI = 12 * MIN, OKNO = 36 * HOD, PLATNOST = 3 * DEN, TYDEN = 7 * DEN, NASTENKA = [40e3, 60e3, 100e3];

  // ——— drobné pomůcky ———
  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); return (h ^ (h >>> 15)) >>> 0; }
  function nah(s) { return hash(s) / 4294967296; }
  function z5(n) { return Math.round(n / 5) * 5; }
  function mezi(a, b, c) { return a < b ? b : a > c ? c : a; }
  function cislo(n) { return typeof n === 'number' && isFinite(n); }
  function porId(a, b) { return a < b ? -1 : a > b ? 1 : 0; }
  function druhy(kdo) { return kdo === 'teri' ? 'miki' : 'teri'; }
  function kopie(o) { var r = {}, k; for (k in o || {}) r[k] = o[k]; return r; }
  function penizeText(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + ' Kč'; }
  function sklon(n, a, b, c) { return n === 1 ? a : n > 1 && n < 5 ? b : c; }
  function kazdy(radky, fn) { if (radky && typeof radky.forEach === 'function' && !Array.isArray(radky)) radky.forEach(function (d, k) { if (d) fn(k, d); }); else for (var k in radky || {}) if (radky[k]) fn(k, radky[k]); }
  function rada(o) { return o == null ? null : (o.d !== undefined && o.v !== undefined && typeof o.d === 'object' ? o.d : o); } // snese i {v,d}
  function strana(t, o) { var a = T[t]; return o ? [a.h, a.w] : [a.w, a.h]; }
  function mezera(a, b) { return Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h)); }
  function vzdal(a, b) { var x = a.cx - b.cx, y = a.cy - b.cy; return Math.sqrt(x * x + y * y); }
  function cenaVylep(t, u) { return z5(T[t].cena * D.VYLEP[u].cena * (T[t].spol ? 0.3 : 1)); }
  function casVylep(t, u) { return Math.max(30, T[t].cas * D.VYLEP[u].cas) * 1000; }
  function lzeVylepsit(t) { var d = T[t].druh; return T[t].vylep || !T[t].bezVyl && (d === 'domy' || d === 'obchody' || d === 'sluzby' || d === 'zabava'); }
  function odVylep(t, nu) { if (T[t].uroven <= 2) return 2; return Math.max(D.VYLEP[nu].uroven, Math.min(10, T[t].uroven + nu - 1)); }
  function kapacita(z, u) { return u > 1 ? Math.round(z * D.VYLEP[u].kapacita) : z; }
  function urovenZ(xp) { var u = 1; while (u < 10 && xp >= D.UROVNE[u + 1].xp) u++; return u; }
  function vD(pole, doba) { return M.texty && M.texty.vDobe ? M.texty.vDobe(pole, doba) : pole || []; } // jen texty pro tuhle dobu
  function xpTyp(t) { return Math.max(3, Math.round(3 * Math.pow(T[t].cena, 0.48))); }
  var XPSUMA = {};
  function xpPocet(t, n) { // každý další stejný kus dá méně (proti klikání laviček dokola), po desáté ozdobě a čtrnácté budově stejného druhu už nic
    var c = XPSUMA[t] || (XPSUMA[t] = [0]), oz = T[t].druh === 'ozdoby';
    n = Math.min(n, oz ? 10 : 14);
    while (c.length <= n) { var i = c.length - 1; c.push(c[i] + xpTyp(t) * Math.max(oz ? 0 : 0.12, 1 / (1 + (oz ? 0.5 : 0.22) * i))); }
    return c[n];
  }

  // ——— 1. rozbor řádků ———
  // Poškozené pole nesmí shodit hru oběma: vynechá se jen ono, jako by v řádku nebylo (nejbližší zápis ho tím i opraví). Zdravý řádek projde beze změny.
  function objekt(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function ma(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var CAS_MAX = 9e15, POLE = { // [od, do, celé číslo?]
    b: { at: [0, CAS_MAX], c: [0, 1e9], u: [1, 3, 1], uat: [0, CAS_MAX], pat: [0, CAS_MAX], pkdy: [0, CAS_MAX], zm: [0, CAS_MAX], zat: [0, CAS_MAX], zk: [0, 60, 1], cas: [0, 1e6], v: [0, 1e12], px: [0, N, 1], py: [0, N, 1], b: [0, 2, 1], rozb: [0, CAS_MAX] },
    c: { c: [0, 1e6] }, k: { v: [0, 1e13], u: [0, 1e13], um: [1, 10, 1] }, z: { n: [0, 1e9], at: [0, CAS_MAX], od: [0, CAS_MAX], cil: [1, 1e12] }, p: { kc: [0, 1e9], xp: [0, 1e6], at: [0, CAS_MAX], d: [0, CAS_MAX] },
    s: { p: [-1e9, 1e9], xp: [0, 1e6], n: [-100, 100], d: [0, 30], at: [0, CAS_MAX] }, n: { at: [0, CAS_MAX], x: [0, N - 1, 1], y: [0, N - 1, 1] }, u: { videl: [0, CAS_MAX], cetl: [0, CAS_MAX] }, m: { zal: [0, CAS_MAX], seme: [-1e15, 1e15], vd: [1, 1e6, 1] } },
    TEXTY = { b: ['ph', 'pt', 'j', 'kdo'], z: ['veta'], n: ['j', 'kdo', 'typ'], m: ['jmeno'], p: ['co', 'ob', 'ct', 'pr', 'j', 'kdo'], c: ['t'] };
  function vMezi(v, m) { return cislo(v) && v >= m[0] && v <= m[1] && !(m[2] && v % 1); }
  function zdravy(druh, o) {
    var P = POLE[druh], r = o, k; function pryc(q) { if (r === o) r = kopie(o); delete r[q]; }
    function profiltruj(q, ok) { var v = o[q], n = null, i; if (v === undefined) return; if (!objekt(v)) { pryc(q); return; } for (i in v) if (!ok(v[i])) { n = n || kopie(v); delete n[i]; } if (n) { if (r === o) r = kopie(o); r[q] = n; } } // jen vadnou položku, ostatní kasy zůstanou
    for (k in P) if (o[k] !== undefined && !vMezi(o[k], P[k])) pryc(k);
    (TEXTY[druh] || []).forEach(function (q) { if (o[q] !== undefined && typeof o[q] !== 'string') pryc(q); });
    if (druh === 'k') {
      profiltruj('vb', function (a) { return Array.isArray(a) && vMezi(a[0], [0, 1e12]) && vMezi(a[1], [0, 1e12]); });
      profiltruj('ob', function (a) { return vMezi(a, [0, 60, 1]); }); profiltruj('st', cislo);
      profiltruj('pp', function (a) { return objekt(a) && objekt(a.c) && vMezi(a.n, [0, 1e7, 1]) && vMezi(a.od, [0, CAS_MAX]) && vMezi(a.kc, [0, 1e9]) && vMezi(a.xp, [0, 1e6]) && typeof a.x === 'string' && (a.c.t === undefined || ma(T, a.c.t) || a.c.druh === 'cesta') && (a.c.u === undefined || ma(T, a.c.u)); });
    }
    if (druh === 'b' && r.at === undefined) { if (r === o) r = kopie(o); r.at = 0; } // bez času stavby = stojí odjakživa
    return r;
  }
  function rozbor(radky) {
    var R = { m: null, b: [], mrtve: [], c: [], k: { teri: {}, miki: {} }, z: {}, p: {}, s: {}, n: {}, u: {}, cil: null, vz: [] };
    kazdy(radky, function (k, o) {
      o = rada(o); if (!objekt(o)) return;
      var c = k.split('/'); o = zdravy(c[0], o);
      switch (c[0]) {
        case 'm': R.m = o; break;
        case 'b': if (o.x === 1 && o.y === undefined) R.mrtve.push([c[1], o]); else if (ma(T, o.t) && cislo(o.x) && cislo(o.y)) R.b.push([c[1], o]); break;
        case 'c': R.c.push([c[1], o]); break;
        case 'k': if (R.k[c[1]]) R.k[c[1]] = o; break;
        case 'z': if (HR.indexOf(c[2]) < 0) break; (R.z[c[1]] = R.z[c[1]] || {})[c[2]] = o; break;
        case 'p': R.p[c[1]] = o; break;
        case 's': if (o.at === undefined || o.c === undefined || o.c === null || HR.indexOf(c[2]) < 0) break; (R.s[c[1]] = R.s[c[1]] || {})[c[2]] = o; break;
        case 'n': if (c[1] === 'cil') R.cil = o; else if (c[1].slice(0, 2) === 'v.') { if (!o.pryc && cislo(o.x) && cislo(o.y) && cislo(o.at) && HR.indexOf(o.kdo) >= 0) R.vz.push([c[1], o]); } else R.n[c[1]] = o; break;
        case 'u': R.u[c[1]] = o; break;
      }
    });
    return R;
  }

  // ——— 2. co kde stojí (řeší střety: dřívější čas umístění, pak menší id) ———
  function rozlozeni(R) {
    var m = R.m || {}, seme = m.seme || 0, zal = m.zal || 0, ter = M.teren.gen(seme);
    var Z = { ter: ter, zal: zal, seme: seme, occ: new Int16Array(N * N).fill(-1), B: [], prohrane: [], skryte: [], cesty: new Map(), cenaCest: 0, zakl: {}, uS: 10, pocty: {}, id: new Map() };
    var maB = {}, seznam = [];
    R.b.forEach(function (e) { maB[e[0]] = 1; seznam.push(e); }); R.mrtve.forEach(function (e) { maB[e[0]] = 1; });
    if (R.m) ['vuz', 'ohniste'].forEach(function (t) { var q = ter.start[t]; if (!maB[t + '0']) seznam.push([t + '0', { t: t, x: q.x, y: q.y, o: q.o, kdo: 'obec', at: zal - 12 * HOD, c: 0, u: 1 }]); });
    seznam.sort(function (a, b) { var p = (a[1].pat || a[1].at || 0) - (b[1].pat || b[1].at || 0); return p || porId(a[0], b[0]); });
    function volno(x, y, w, h) { if (x < 0 || y < 0 || x + w > N || y + h > N) return false; for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) if (Z.occ[j * N + i] >= 0) return false; return true; }
    function sucho(x, y, w, h) { for (var j = y; j < y + h; j++) for (var i = x; i < x + w; i++) { var k = ter.pole[j * N + i]; if (k === 2 || k === 3) return false; } return true; }
    seznam.forEach(function (e) {
      var id = e[0], r = e[1], t = T[r.t], o = r.o ? 1 : 0, s = strana(r.t, o), x = r.x | 0, y = r.y | 0, stoji = false;
      if (!(t.max && (Z.pocty[r.t] || 0) >= t.max) || r.pat || r.pkdy) {
        stoji = volno(x, y, s[0], s[1]);
        if (!stoji && (r.pat || r.pkdy)) { // přesun prohrál → zpět na staré místo, jinak nejbližší volné; hotový dům se nikdy neztratí
          if (r.px !== undefined) { o = r.po ? 1 : 0; s = strana(r.t, o); x = r.px | 0; y = r.py | 0; stoji = volno(x, y, s[0], s[1]); }
          for (var d = 1; !stoji && d < N; d++) for (var j = -d; !stoji && j <= d; j++) for (var i = -d; !stoji && i <= d; i++)
            if (Math.max(Math.abs(i), Math.abs(j)) === d && volno(x + i, y + j, s[0], s[1]) && sucho(x + i, y + j, s[0], s[1])) { x += i; y += j; stoji = true; }
        }
      }
      if (!stoji) { Z.prohrane.push({ id: id, r: r }); return; }
      var b = { id: id, t: r.t, T: t, x: x, y: y, w: s[0], h: s[1], o: o, kdo: r.kdo || 'obec', r: r, i: Z.B.length, cx: x + s[0] / 2, cy: y + s[1] / 2, sb: undefined, zacV: 0, hotovoV: 0, vznikV: 0, cas: 0, T0: t, hotovo: false, prest: false, uk: 1, uV: 0, u: 1, vylepsuje: false, silnice: true, kap: 0, cap1: 0, lidi: 0, zap: 0, L: undefined, zelen: 0, mist: 0, dosah: 1, prace: undefined, deti: undefined, sazba: 0, kasa: 0, o_: undefined };
      for (var q = y; q < y + s[1]; q++) for (var p = x; p < x + s[0]; p++) Z.occ[q * N + p] = b.i;
      Z.pocty[r.t] = (Z.pocty[r.t] || 0) + 1; Z.B.push(b); Z.id.set(id, b);
    });
    // cesty: základ z terénu + řádky; pod budovou se cesta nepočítá ani neplatí
    ter.cesty.forEach(function (c) { if (Z.occ[c[1] * N + c[0]] < 0) { Z.cesty.set(c[0] + '.' + c[1], 'pesina'); Z.zakl[c[0] + '.' + c[1]] = 1; } });
    R.c.sort(function (a, b) { return porId(a[0], b[0]); }).forEach(function (e) {
      var o = e[1]; if (o.x === 1) { Z.cesty.delete(e[0]); return; }
      if (!o.t || !ma(D.POVRCHY, o.t)) return;
      var q = e[0].split('.'), x = +q[0], y = +q[1]; if (!(x >= 0 && y >= 0 && x < N && y < N)) return;
      if (Z.occ[y * N + x] >= 0) { Z.skryte.push(e[0]); return; }
      Z.cesty.set(e[0], o.t); Z.cenaCest += o.c || 0;
    });
    return Z;
  }

  // společná sbírka: každý nejvýš devět desetin → oba aspoň desetinu. od24 = po dni od prvního příspěvku stačí jeden (doby)
  function sbirka(cil, z, od24) {
    z = z || {}; var min = Math.ceil(cil / 10), max = cil - min, a = z.teri || {}, c = z.miki || {}, te = Math.min(a.n || 0, a.sam ? cil : max), mi = Math.min(c.n || 0, c.sam ? cil : max), kdy = te + mi >= cil ? Math.max(te ? a.at || 0 : 0, mi ? c.at || 0 : 0) : null, sam = null;
    if (od24 && (te || mi)) { sam = Math.min(te ? a.od || a.at : Infinity, mi ? c.od || c.at : Infinity) + DEN; if (te >= max || mi >= max) { var k2 = Math.max(sam, te >= max ? a.at : 0, mi >= max ? c.at : 0); if (kdy === null || k2 < kdy) kdy = k2; } }
    return { cil: cil, teri: te, miki: mi, dano: Math.min(cil, te + mi), max: max, min: min, zbyva: { teri: Math.max(0, Math.min(max - te, cil - te - mi)), miki: Math.max(0, Math.min(max - mi, cil - te - mi)) }, plno: te + mi >= cil, kdy: kdy, samOd: sam, vety: { teri: a.veta || null, miki: c.veta || null } };
  }

  // ——— 3. příběhy (hlasy → výsledek) ———
  function vyhodnotHlasy(k, hl, seme) {
    var a = hl.teri, b = hl.miki, prv = a && b ? (a.at < b.at || (a.at === b.at) ? 'teri' : 'miki') : a ? 'teri' : 'miki', p = hl[prv], d = hl[druhy(prv)];
    if (d && d.at > p.at + DEN) d = null; // pozdní hlas už nic nemění
    var o = { prvni: p.at, kdy: d ? Math.max(p.at, d.at) : p.at + DEN, sam: !d, shoda: !!d && d.c === p.c, vitez: prv };
    if (d && !o.shoda) o.vitez = nah(seme + ':mince:' + k) < 0.5 ? 'teri' : 'miki';
    o.hlas = hl[o.vitez]; o.mira = d && !o.shoda ? 0.6 : 1;
    return o;
  }
  function pribehy(R, seme) { // okno k → {id, hlasy, v}
    var ok = {};
    Object.keys(R.s).sort().forEach(function (id) {
      var hl = R.s[id], k = parseInt(id, 10); if (isNaN(k) || !(hl.teri || hl.miki)) return;
      var v = vyhodnotHlasy(id, hl, seme);
      if (!ok[k] || v.prvni < ok[k].v.prvni) ok[k] = { id: id, text: id.slice(id.indexOf('-') + 1), hlasy: hl, v: v };
    });
    return ok;
  }

  // ——— 4. lidé ———
  var pamLidi = new Map(), pamTexty = null;
  function jmena() {
    var x = M.texty && M.texty.jmena || {};
    return { z: x.zeny && x.zeny.length ? x.zeny : ['Sousedka'], m: x.muzi && x.muzi.length ? x.muzi : ['Soused'], p: x.prijmeni && x.prijmeni.length ? x.prijmeni : [['od Rybníka', 'od Rybníka']] };
  }
  function lideDomu(id, cap) { // stálý seznam: závisí jen na id domu, větší dům jen přidá další na konec
    if (pamTexty !== M.texty) { pamLidi.clear(); pamTexty = M.texty; }
    var k = id, L = pamLidi.get(k);
    if (!L) { if (pamLidi.size > 3000) pamLidi.clear(); L = { lidi: [], dom: 0 }; pamLidi.set(k, L); }
    var J = jmena(), pov = M.texty && M.texty.povahy && M.texty.povahy.length ? M.texty.povahy.length : 1;
    while (L.lidi.length < cap) {
      var dm = L.dom++, s = id + ':' + dm, r = nah(s), pr = J.p[hash(s + 'p') % J.p.length], za = nah(s + 'z') < 0.5, kolik, vek, stari = false;
      if (id === 'vuz0') r = 0.4;
      if (r < 0.1) { kolik = 1; stari = true; } else if (r < 0.2) { kolik = 2; stari = true; } else if (r < 0.32) kolik = 1; else if (r < 0.5) kolik = 2; else kolik = 3 + hash(s + 'k') % 3;
      if (!dm && kolik < 2) kolik = 2;
      vek = stari ? 65 + hash(s + 'v') % 18 : kolik > 2 ? 27 + hash(s + 'v') % 18 : 21 + hash(s + 'v') % 39;
      for (var i = 0; i < kolik; i++) {
        var n = L.lidi.length, q = id + '.' + n, zena = i === 0 ? za : i === 1 ? !za : nah(q + 'z') < 0.5;
        var v = i < 2 ? mezi(vek + (i ? hash(q) % 7 - 3 : 0), 20, 90) : 3 + hash(q + 'v') % Math.max(1, Math.min(15, vek - 22));
        if (stari && v < 65) v = 65;
        var jm = zena ? J.z : J.m;
        L.lidi.push({ id: q, zena: zena, vek: v, jmeno: jm[hash(q + 'j') % jm.length], prijmeni: pr[zena ? 1 : 0], podoba: hash(q + 'o') % 8, povaha: hash(q + 'c') % pov, pes: i === 0 && nah(q + 'pes') < 0.16 ? 1 + hash(q) % 3 : 0, vztek: hash(q + 'n') % 13 - 6 });
      }
    }
    return L.lidi;
  }
  function krok(t) { return Math.min(20 * MIN, 12e3 + t.cas * 1000 * 0.35); }
  function nastup(b, i) { var k = b.r.zk || 0; if (b.r.ph && i < k) return b.vznikV + (i + 1) * krok(b.T0); return b.hotovoV + (i - (b.r.ph ? k : 0) + 1) * krok(b.T); } // lidé přicházejí po jednom

  var pamLes = new Map();
  function lesik(ter) { // kolik zeleně dá samotná krajina
    var g = pamLes.get(ter.seme); if (g) return g;
    g = new Float32Array(N * N);
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var s = 0; for (var j = -3; j <= 3; j++) for (var i = -3; i <= 3; i++) { var a = x + i, b = y + j; if (a >= 0 && b >= 0 && a < N && b < N) { var k = ter.pole[b * N + a]; s += k === 4 ? 0.22 : k === 2 ? 0.25 : k === 1 ? 0.08 : 0; } } g[y * N + x] = Math.min(6, s); }
    if (pamLes.size > 20) pamLes.clear(); pamLes.set(ter.seme, g); return g;
  }

  var VAHY = { prace: 0.21, bydleni: 0.16, zelen: 0.17, zabava: 0.16, sluzby: 0.18, cesty: 0.12 };

  // ——— STAV ———
  function stav(radky, now) {
    var R = rozbor(radky), Z = rozlozeni(R), B = Z.B, seme = Z.seme, zal = Z.zal, i, j, b, vsechny = [];
    var PR = pribehy(R, seme);

    // hotovo / úroveň budovy
    B.forEach(function (b) {
      var r = b.r, cas = b.T.cas * 1000;
      if (r.cas) cas = r.cas * 1000;
      if (b.T.spol) { b.sb = sbirka(b.T.cena, R.z[b.id]); b.zacV = b.sb.kdy; } else b.zacV = r.pkdy || r.at;
      if (r.at < zal && !r.pkdy) cas = 0;
      b.cas = cas; b.T0 = b.T; if (r.ph) { b.T0 = T[r.ph.split(',')[0].slice(0, -1)] || b.T; b.vznikV = r.at < zal ? r.at : r.at + b.T0.cas * 1000; }
      b.hotovoV = b.zacV == null ? Infinity : b.zacV + cas; b.hotovo = now >= b.hotovoV; b.prest = !!r.pkdy && !b.hotovo; if (!r.ph) b.vznikV = b.hotovoV;
      b.uk = mezi(r.u | 0, 1, 3); b.uV = b.uk > 1 ? (r.uat || 0) + casVylep(b.t, b.uk) : 0;
      b.u = b.uk > 1 && now < b.uV ? b.uk - 1 : b.uk;
      b.vylepsuje = b.uk > 1 && now < b.uV;
      b.cx = b.x + b.w / 2; b.cy = b.y + b.h / 2;
    });

    // kdo tu týden nebyl, toho kámen počká, ale stavba ne
    function pryc(h) { var u = R.u[h]; return now - Math.max(u && u.videl || 0, zal) >= TYDEN; }
    B.forEach(function (b) { if (!b.sb) return; b.sb.sam = null; if (!b.sb.plno) HR.forEach(function (h) { if (pryc(druhy(h)) && !pryc(h)) { b.sb.sam = h; b.sb.zbyva[h] = b.sb.cil - b.sb.dano; } });
      var chy = !b.sb.teri && !b.sb.vety.teri ? 'teri' : !b.sb.miki && !b.sb.vety.miki ? 'miki' : null; b.sb.ceka = chy && (b.sb.plno || b.sb.sam) ? D.JMENA[chy] + ' tu má pořád schovaný kámen.' : null; });

    // výběry: na budovu platí jen vyšší počítadlo z obou účtů → dvojí výběr se nemůže sečíst
    var kasy = new Map(), vybrano = 0;
    HR.forEach(function (h) { var vb = R.k[h].vb || {}; for (var id in vb) { var a = vb[id], c = kasy.get(id); if (!c || a[0] > c[0] || (a[0] === c[0] && a[1] > c[1])) kasy.set(id, a); } });
    R.mrtve.forEach(function (e) { var c = kasy.get(e[0]); if (e[1].v && (!c || c[0] < e[1].v)) kasy.set(e[0], [e[1].v, 0]); });
    kasy.forEach(function (a) { vybrano += a[0]; });

    // peníze
    var utraceno = Z.cenaCest, odmeny = 0, xpPrani = 0, xpPrib = 0, prib = 0;
    B.forEach(function (b) { utraceno += (b.r.c || 0) + (b.sb ? b.sb.dano : 0); });
    R.mrtve.forEach(function (e) { utraceno += e[1].c || 0; });
    for (i in R.p) { odmeny += R.p[i].kc || 0; }
    var prCas = []; // [čas, xp]
    for (i in PR) { var v = PR[i].v; if (now >= v.kdy) { prib += Math.round((v.hlas.p || 0) * v.mira); prCas.push([v.kdy, Math.round((v.hlas.xp || 0) * v.mira)]); } }
    // doby a slavnosti
    var doba = 1, dobaOd = zal, dobyK = [0, zal], prechody = [];
    for (i = 2; i <= 4; i++) { var ds = sbirka(D.DOBY[i].cil, R.z['doba.' + i], true); prechody[i] = ds; utraceno += ds.dano; if (doba === i - 1 && ds.kdy !== null) { var dk = Math.max(ds.kdy, dobaOd); if (now >= dk) { doba = i; dobaOd = dobyK[i] = dk; } } }
    var tyden = Math.floor((now - zal) / TYDEN), slav = [];
    Object.keys(R.z).sort().forEach(function (k) { if (k.slice(0, 3) !== 'sl.') return; var z = R.z[k], ci = Math.min(z.teri && z.teri.cil || Infinity, z.miki && z.miki.cil || Infinity); if (!isFinite(ci)) return; var x = sbirka(ci, z); x.t = +k.slice(3); if (x.plno) slav.push(x); if (x.plno || x.t === tyden) utraceno += x.dano; });
    slav.sort(function (a, b) { return a.kdy - b.kdy; });
    function dobaK(kdy) { var d = 1; for (var i = 2; i <= 4; i++) if (dobyK[i] && dobyK[i] <= kdy) d = i; return d; }

    var hruba = D.START + vybrano + odmeny + prib - utraceno;

    // zkušenosti: jen rostou (zboření nic nebere)
    function minulost(ph, poc) { var x = 0; if (ph) ph.split(',').forEach(function (q) { var t = q.slice(0, -1), u = +q.slice(-1); if (!T[t] || T[t].vychozi) return; poc[t] = (poc[t] || 0) + 1; if (u > 1) x += xpTyp(t) * (u > 2 ? 1.3 : 0.55); }); return x; }
    function xpK(kdy) {
      var poc = {}, x = 0, k;
      B.forEach(function (b) { if (b.r.ph) x += minulost(b.r.ph, poc); if (b.kdo === 'obec' || b.hotovoV > kdy) return; poc[b.t] = (poc[b.t] || 0) + 1; if (b.uk > 1 && (b.uV <= kdy || b.uk > 2)) x += xpTyp(b.t) * (b.uk > 2 && b.uV <= kdy ? 1.3 : 0.55); });
      R.mrtve.forEach(function (e) { var r = e[1]; x += r.h ? minulost(r.ph, poc) : 0; if (r.h && T[r.t]) { poc[r.t] = (poc[r.t] || 0) + 1; if (r.u > 1) x += xpTyp(r.t) * (r.u > 2 ? 1.3 : 0.55); } });
      for (k in poc) x += xpPocet(k, poc[k]);
      for (k in R.p) if ((R.p[k].at || 0) <= kdy) x += R.p[k].xp || 0;
      prCas.forEach(function (a) { if (a[0] <= kdy) x += a[1]; });
      for (k = 2; k <= doba; k++) if (dobyK[k] <= kdy) x += 40 * k * k;
      return Math.floor(x + vybrano / 60);
    }
    // úroveň nikdy neklesne (um = nejvyšší zapsaná), i kdyby se zbouralo něco čerstvého
    var um = Math.max(R.k.teri.um || 1, R.k.miki.um || 1), xp = Math.max(xpK(now), D.UROVNE[um].xp), uroven = urovenZ(xp), uS = Math.min(uroven, D.DOBY[doba].do); Z.uS = uS; Z.doba = doba;
    function urK(kdy) { return Math.min(urovenZ(xpK(kdy)), D.DOBY[dobaK(kdy)].do); }

    // napojení na silnici
    var sit = new Uint8Array(N * N), fr = [], vj = Z.ter.vjezd;
    if (Z.cesty.has(vj.x + '.' + vj.y)) { fr.push(vj.y * N + vj.x); sit[fr[0]] = 1; }
    var jeC = new Uint8Array(N * N); Z.cesty.forEach(function (t, k) { var q = k.indexOf('.'); jeC[+k.slice(q + 1) * N + +k.slice(0, q)] = 1; });
    while (fr.length) { var q = fr.pop(), qx = q % N, qy = (q / N) | 0; if (qx + 1 < N && jeC[q + 1] && !sit[q + 1]) { sit[q + 1] = 1; fr.push(q + 1); } if (qx && jeC[q - 1] && !sit[q - 1]) { sit[q - 1] = 1; fr.push(q - 1); } if (qy + 1 < N && jeC[q + N] && !sit[q + N]) { sit[q + N] = 1; fr.push(q + N); } if (qy && jeC[q - N] && !sit[q - N]) { sit[q - N] = 1; fr.push(q - N); } }
    function uCesty(b) { var x, y; for (x = b.x; x < b.x + b.w; x++) { if (b.y > 0 && sit[(b.y - 1) * N + x]) return true; if (b.y + b.h < N && sit[(b.y + b.h) * N + x]) return true; } for (y = b.y; y < b.y + b.h; y++) { if (b.x > 0 && sit[y * N + b.x - 1]) return true; if (b.x + b.w < N && sit[y * N + b.x + b.w]) return true; } return false; }

    // zeleň
    var zel = lesik(Z.ter).slice(), RZ = D.DOSAH_ZELEN;
    B.forEach(function (b) {
      b.silnice = b.T.druh === 'ozdoby' ? true : uCesty(b);
      var g = b.hotovo && b.T.pusob.zelen; if (!g) return;
      var ax = Math.floor(b.cx), ay = Math.floor(b.cy);
      for (var y = Math.max(0, ay - RZ); y <= Math.min(N - 1, ay + RZ); y++) for (var x = Math.max(0, ax - RZ); x <= Math.min(N - 1, ax + RZ); x++) zel[y * N + x] += g;
    });

    // nabídka města. Domy se počítají už od zahájení stavby, ostatní až hotové → s časem se nálada nikdy nezhorší sama od sebe.
    var domy = B.filter(function (b) { return b.T.obyv; }), kapSum = 0, komf = 0, zelS = 0, cesS = 0, cesN = 0;
    domy.forEach(function (b) { var zk = b.r.zk || 0, w = Math.max(kapacita(b.T.obyv, b.uk), zk); b.kap = b.prest ? zk : Math.max(kapacita(b.T.obyv, b.u), zk); b.cap1 = Math.max(b.T.obyv, zk); b.vaha = w; kapSum += w; komf += w * (b.prest ? (T[b.r.pt] || b.T).komfort : Math.min(100, b.T.komfort + 12 * (b.u - 1))); b.zelen = Math.min(100, Math.round(28 + 3.6 * zel[Math.floor(b.cy) * N + Math.floor(b.cx)])); zelS += w * b.zelen; });
    B.forEach(function (b) { if (b.T.druh === 'ozdoby') return; var w = b.vaha || 4; /* i rozestavěné: dostavění samo nesmí nic zhoršit */ cesN += w; if (b.silnice) cesS += w; });
    var mistCelkem = 0, zab = 0, slu = 0, spolB = 0, poradi = {}, KU = [0, 1, 1.5, 2];
    B.forEach(function (b) {
      if (!b.hotovo) return;
      if (b.T.mist) { b.mist = kapacita(b.T.mist, b.u); mistCelkem += b.mist; }
      if (b.T.nalada) spolB += b.T.nalada;
      var p = b.T.pusob; if (!p.zabava && !p.sluzby) return;
      var dos = 0; domy.forEach(function (d) { if (vzdal(d, b) <= D.DOSAH + 4) dos += d.vaha; });
      b.dosah = kapSum ? dos / kapSum : 1;
      var n = poradi[b.t] = (poradi[b.t] || 0) + 1, m = KU[b.u] * (b.T.spol || b.T.max ? 1 : 0.5 + 0.5 * b.dosah) * (n === 1 ? 1 : n === 2 ? 0.8 : 0.6);
      zab += (p.zabava || 0) * m; slu += (p.sluzby || 0) * m;
    });
    function slozky(n) {
      return {
        bydleni: kapSum ? komf / kapSum : 50, zelen: kapSum ? zelS / kapSum : 60, cesty: cesN ? 100 * cesS / cesN : 100,
        prace: n ? Math.min(100, 100 * (1.5 + mistCelkem) / (0.62 * n)) : 100, zabava: n ? Math.min(100, 100 * (9 + 0.62 * zab) / n) : 100, sluzby: n ? Math.min(100, 100 * (11 + 0.75 * slu) / n) : 100
      };
    }
    function zNalada(n) { var s = slozky(n), x = spolB; for (var k in VAHY) x += VAHY[k] * s[k]; return Math.min(100, x); }
    var lo = 0, hi = 2000; if (zNalada(hi) >= D.PRAH) lo = hi; while (hi - lo > 1) { var md = (lo + hi) >> 1; if (zNalada(md) >= D.PRAH) lo = md; else hi = md; }
    var pojme = Math.max(2, lo); // kolik lidí se tu ještě bude cítit dobře

    // stěhování: kdo už jednou bydlel (zápis ob v účtech), zůstává; další přicházejí podle pořadí, dokud město pojme
    var bydli = [], fronta = [], ob = {};
    domy.forEach(function (b) {
      b.lidi = 0; if (!b.hotovo && !b.prest) return;
      var zap = Math.min(b.kap, Math.max((R.k.teri.ob || {})[b.id] || 0, (R.k.miki.ob || {})[b.id] || 0)), L = lideDomu(b.id, b.kap); b.L = L;
      for (var i = 0; i < b.kap; i++) { var kdy = nastup(b, i); if (i >= b.cap1) kdy = Math.max(kdy, b.uV + (i % 5 + 1) * 30e3); if (i < zap) bydli.push([kdy, b, i]); else if (kdy <= now) fronta.push([kdy, b, i]); }
      b.zap = zap;
    });
    function dleCasu(a, b) { return a[0] - b[0] || porId(a[1].id, b[1].id) || a[2] - b[2]; }
    fronta.sort(dleCasu);
    var plnych = Math.max(0, pojme - bydli.length); var cekaji = Math.max(0, fronta.length - plnych);
    bydli = bydli.concat(fronta.slice(0, plnych)); bydli.sort(dleCasu);
    bydli.forEach(function (e) { e[1].lidi++; });
    domy.forEach(function (b) { if (b.lidi) ob[b.id] = b.lidi; });

    // lidé + práce (nová firma bere jen nezaměstnané, nikdo o místo nepřijde)
    var tx = M.texty || {}, lide = [], mapaL = new Map(), poradiD = new Map();
    bydli.forEach(function (e) {
      var b = e[1], n = poradiD.get(b) || 0; poradiD.set(b, n + 1);
      var L = b.L[n], rn = R.n[L.id], o = { id: L.id, jmeno: rn && rn.j || L.jmeno, prijmeni: L.prijmeni, zena: L.zena, vek: L.vek, povolani: '', dum: b.id, prace: null, nalada: 0, veta: '', podoba: L.podoba, pes: L.pes, povaha: L.povaha, od: e[0], kde: 'doma', povahaNazev: undefined, skola: undefined, prani: undefined, _b: b, _p: undefined, _v: 0, _z: false };
      o._b = b; o._v = L.vztek; o._z = n < b.zap; lide.push(o); mapaL.set(o.id, o);
    });
    var ud = [], volna = [], bezP = [];
    lide.forEach(function (o) { if (o.vek >= 18 && o.vek < 65) ud.push([o.od, 1, o.id, o]); });
    B.forEach(function (b) { b.prace = []; if (!b.hotovo || !b.T.mist) return; var z = kapacita(b.T.mist, Math.max(1, b.u - 1)); if (b.u < 2) z = b.T.mist; ud.push([b.hotovoV, 0, b.id, b, z]); if (b.mist > z) ud.push([Math.max(b.hotovoV, b.uk > b.u ? b.hotovoV : b.uV), 0, b.id, b, b.mist - z]); });
    ud.sort(function (a, b) { return a[0] - b[0] || a[1] - b[1] || porId(a[2], b[2]); });
    function zamestnej(o, b) { o.prace = b.id; o._p = b; b.prace.push(o.id); }
    ud.forEach(function (e) {
      if (e[1]) { var nej = null, nd = 1e9; volna.forEach(function (f) { if (f.n > 0) { var d = vzdal(f.b, e[3]._b); if (d < nd) { nd = d; nej = f; } } }); if (nej) { nej.n--; zamestnej(e[3], nej.b); } else bezP.push(e[3]); } else {
        var f = { b: e[3], n: e[4] };
        while (f.n > 0 && bezP.length) { var ni = 0, dd = 1e9; for (var a = 0; a < bezP.length; a++) { var d2 = vzdal(f.b, bezP[a]._b); if (d2 < dd) { dd = d2; ni = a; } } zamestnej(bezP[ni], f.b); bezP.splice(ni, 1); f.n--; }
        volna.push(f);
      }
    });
    // děti do školky a školy
    var sk = { skolka: [], skola: [] }; B.forEach(function (b) { if (b.hotovo && b.T.deti) { b.deti = []; sk[b.T.deti].push(b); } });
    lide.forEach(function (o) { if (o.vek > 17) return; var kam = sk[o.vek < 6 ? 'skolka' : 'skola'], nj = null, nd = 1e9; kam.forEach(function (b) { var d = vzdal(b, o._b); if (d < nd) { nd = d; nj = b; } }); if (nj) { nj.deti.push(o.id); o.skola = nj.id; o._p = nj; } });

    // nálada
    var P = lide.length, sl = slozky(P), dospeli = 0, vPraci = 0; lide.forEach(function (o) { if (o.vek >= 18 && o.vek < 65) { dospeli++; if (o.prace) vPraci++; } });
    var pribN = 0; for (i in PR) { var vv = PR[i].v; if (now >= vv.kdy && now < vv.kdy + (vv.hlas.d || 1) * DEN) pribN += (vv.hlas.n || 0) * vv.mira; }
    var nalada = Math.round(mezi(zNalada(P) + pribN, 5, 100)), nasob = 0.7 + 0.6 * nalada / 100;

    // příjmy
    var hasPocet = {}, shopy = B.filter(function (b) { return b.hotovo && b.T.prijem && b.T.lidi; });
    shopy.forEach(function (b) { domy.forEach(function (d) { if (d.lidi && vzdal(d, b) <= D.DOSAH) (hasPocet[b.t] || (hasPocet[b.t] = new Uint8Array(B.length)))[d.i]++; }); });
    var prijemH = 0, vse = {}, budovy = [];
    B.forEach(function (b) {
      var sazba = 0, strop = 0, chod = null;
      if (b.hotovo && b.T.prijem) {
        var obs = b.mist ? b.prace.length / b.mist : 1, zak = 1;
        if (b.T.lidi) { var s = 0; domy.forEach(function (d) { if (d.lidi && vzdal(d, b) <= D.DOSAH) s += d.lidi / hasPocet[b.t][d.i]; }); zak = Math.min(1, s / b.T.lidi); }
        var vyk = b.T.lidi ? 0.25 + 0.3 * obs + 0.45 * zak : 0.35 + 0.65 * obs;
        sazba += b.T.prijem * (b.u > 1 ? D.VYLEP[b.u].prijem : 1) * vyk * nasob * (b.silnice ? 1 : 0.75); strop = b.T.strop;
        chod = { vykon: vyk, obsluha: obs, zakaznici: b.T.lidi ? zak : null, rada: !b.silnice ? 'Nevede sem silnice. Napoj ji a vydělá víc.' : b.T.lidi && zak < 0.6 && zak <= obs ? 'Chodí sem málo lidí. Postav domy blíž.' : obs < 1 ? 'Chybí tu ' + (b.mist - b.prace.length) + ' ' + sklon(b.mist - b.prace.length, 'pracovník', 'pracovníci', 'pracovníků') + '.' : b.T.lidi && zak < 1 ? 'S více sousedy by to tu žilo víc.' : 'Jede to na plný plyn.' };
      }
      if (b.lidi) { sazba += b.lidi * D.NAJEM * (1 + 0.25 * (b.u - 1)) * nasob; strop = strop || D.NAJEM_STROP; }
      var kasa = kasy.get(b.id), kasV = kasa ? zal + kasa[1] * 1000 : 0, od = Math.max(b.hotovo || b.prest ? b.vznikV : now, kasV > now + 5 * MIN ? 0 : kasV) /* výběr „z budoucnosti“ (špatné hodiny) se nepočítá; příští výběr ho opraví */, hodin = Math.max(0, now - od) / HOD, vyb = Math.floor(sazba * Math.min(strop, hodin));
      if (vyb < Math.min(5, Math.floor(sazba * strop))) vyb = 0;
      // truhla ve voze: na rozjezd celkem 600 Kč, po 60 Kč každé 2,5 minuty → na začátku nikdy nezůstane prázdná kasa
      var truhla = b.T0.vychozi && (kasa ? kasa[0] : 0) < D.TRUHLA ? Math.min(D.TRUHLA - (kasa ? kasa[0] : 0), 60, Math.floor(hodin * 1440)) : 0; if (truhla > vyb) vyb = truhla >= 20 ? truhla : 0; else truhla = 0;
      prijemH += sazba; b.sazba = sazba; b.kasa = kasa ? kasa[0] : 0;
      var o = { id: b.id, t: b.t, x: b.x, y: b.y, w: b.w, h: b.h, o: b.o, u: b.u, kdo: b.kdo, at: b.r.at, hotovo: b.hotovo,
        postup: b.hotovo ? (b.vylepsuje ? mezi(1 - (b.uV - now) / casVylep(b.t, b.uk), 0, 1) : 1) : b.zacV == null ? 0 : mezi((now - b.zacV) / Math.max(1, b.cas), 0, 1),
        konec: b.hotovo ? (b.vylepsuje ? b.uV : b.hotovoV) : b.zacV == null ? null : b.hotovoV,
        vylepsuje: b.vylepsuje, vybrat: vyb, plno: vyb > 0 && (truhla >= 60 || sazba > 0 && hodin >= strop), sazba: Math.round(sazba * 10) / 10, strop: strop, plnoV: sazba > 0 ? od + strop * HOD : null,
        obyv: [], kapacita: b.kap || 0, prace: b.prace, mist: b.mist || b.T.mist || 0, silnice: b.silnice, stav: b.sb && !b.sb.plno ? 'sbirka' : b.prest ? 'prestavuje' : b.hotovo ? (b.vylepsuje ? 'vylepsuje' : 'hotovo') : 'stavi',
        truhla: b.T0.vychozi ? Math.max(0, D.TRUHLA - (kasa ? kasa[0] : 0)) : undefined, dar: b.r.dar || null, rozb: b.r.rozb || null, darOd: b.r.dar || b.r.rozb ? b.r.kdo : null, jmeno: b.r.j || null };
      o.smiZbourat = !(b.sb && b.sb.plno) && !b.T.vychozi ;
      if (b.prest) o.tStary = b.r.pt; if (D.BARVY[b.t]) o.barva = b.r.b === undefined ? hash(b.id) % 3 : b.r.b;
      if (b.hotovo && !b.vylepsuje && D.PRESTAV[b.t]) o.prestav = nabidkaPrestav(Z, b, uroven, uS);
      o.vratka = b.sb ? (b.sb.plno ? null : b.sb.dano) : vratka(b, now);
      if (b.deti) o.deti = b.deti; if (chod) o.chod = chod; if (b.sb) o.sbirka = b.sb; if (b.kap) o.zelen = b.zelen;
      if (b.hotovo && lzeVylepsit(b.t) && b.uk < 3) { var nu = b.uk + 1, potr = odVylep(b.t, nu), vv0; o.vylepsi = { uroven: nu, cena: cenaVylep(b.t, nu), cas: casVylep(b.t, nu) / 1000, od: potr, lze: !b.vylepsuje && uroven >= potr, duvod: b.vylepsuje ? 'Tady se zrovna pracuje.' : uroven < potr ? 'Vylepšit to půjde od úrovně ' + potr + '.' : null }; if (o.vylepsi.lze) { vv0 = vse[b.t] || (vse[b.t] = { kusu: 0, cena: 0, naKolik: 0 }); vv0.kusu++; vv0.cena += o.vylepsi.cena; vse[b.t].ceny = (vse[b.t].ceny || []).concat([[b.r.at, b.id, o.vylepsi.cena]]); } }
      b.o_ = o; budovy.push(o);
    });
    lide.forEach(function (o) { o._b.o_.obyv.push(o.id); });

    var S = { now: now, zalozeno: !!R.m, zal: zal, seme: seme, jmeno: R.m ? R.m.jmeno : null, penize: Math.max(0, hruba), hruba: hruba, dorovnat: Math.max(0, -hruba), prijemH: Math.round(prijemH), uroven: uroven, urovenNazev: D.UROVNE[uroven].nazev, xp: xp,
      xpDalsi: uroven < 10 ? D.UROVNE[uroven + 1].xp : null, xpOd: D.UROVNE[uroven].xp, obyvatel: P, kapacita: 0, urovenStaveb: uS, doba: doba, dobaNazev: D.DOBY[doba].nazev, dobaOd: dobaOd, pocty: Z.pocty, mist: mistCelkem, volnychMist: Math.max(0, mistCelkem - vPraci), bezPrace: dospeli - vPraci, cekaji: cekaji, nalada: nalada, slozky: [], budovy: budovy, cesty: Z.cesty, obyvatele: lide, prani: [], pribeh: null,
      zamek: { oblast: Z.ter.obdelnik(uroven), dalsi: uroven < 10 ? Z.ter.obdelnik(uroven + 1) : null }, odemceno: D.ORDER.filter(function (t) { return T[t].uroven <= uS; }),
      dalsi: uroven < 10 ? { uroven: uroven + 1, nazev: D.UROVNE[uroven + 1].nazev, nove: D.ORDER.filter(function (t) { return T[t].uroven === uroven + 1; }), ceka: uroven + 1 > D.DOBY[doba].do ? 'doba' : null } : null, zpravy: [], cas: denniDoba(now), hraci: {} };
    domy.forEach(function (b) { if (b.hotovo || b.prest) S.kapacita += b.kap; });
    HR.forEach(function (h) { var k = R.k[h]; S.hraci[h] = { vydelano: k.v || 0, utraceno: k.u || 0, st: k.st || {}, u: R.u[h] || {} }; });

    // vylepšit všechny: od nejstarší, na kolik je
    for (i in vse) { var zb = S.penize; vse[i].ceny.sort(function (a, b) { return a[0] - b[0] || porId(a[1], b[1]); }).forEach(function (c) { if (c[2] <= zb) { zb -= c[2]; vse[i].naKolik++; } else zb = -1; }); delete vse[i].ceny; }
    S.vylepsiVse = vse;
    var DD = D.DOBY[doba + 1], dalD = null; S.cesta_doby = null;
    if (doba < 4) {
      var post = 0, prb = 0; B.forEach(function (b) { if (b.hotovo && b.kdo !== 'obec' && b.T.druh !== 'ozdoby') post++; }); for (i in PR) if (now >= PR[i].v.kdy) prb++;
      var pod = [{ id: 'uroven', text: 'Dorůst na úroveň ' + DD.od, ma: Math.min(uroven, DD.od), chce: DD.od }]; if (DD.staveb) pod.push({ id: 'stavby', text: 'Mít ' + DD.staveb + ' staveb (bez ozdob)', ma: Math.min(post, DD.staveb), chce: DD.staveb }); if (DD.pribehu) pod.push({ id: 'pribeh', text: 'Rozhodnout první příběh', ma: Math.min(prb, DD.pribehu), chce: DD.pribehu });
      if (DD.noc) { var dz = denniDoba(zal).h, kon = zal + Math.max((29 - dz) % 24, 3) * HOD, kd = denniDoba(kon + 1000), hm = kd.h | 0, mm = Math.floor((kd.h - hm) * 60), dn = kd.den - denniDoba(now).den;
        pod.push({ id: 'noc', text: now >= kon ? 'První noc u ohně je za vámi' : 'První noc u ohně: hotovo ' + (dn > 0 ? 'zítra' : 'dnes') + ' v ' + hm + ':' + (mm < 10 ? '0' : '') + mm, ma: now >= kon ? 1 : 0, chce: 1, kdy: kon }); }
      pod.forEach(function (x) { x.hotovo = x.ma >= x.chce; }); S.cesta_doby = { doba: DD.d, nazev: DD.nazev, podminky: pod };
      if (prechody[doba + 1].dano || pod.every(function (x) { return x.hotovo; })) dalD = prechody[doba + 1]; // kdo už začal skládat, dokončí
    }
    S.prechod = dalD ? { id: 'doba.' + (doba + 1), doba: doba + 1, nazev: D.DOBY[doba + 1].nazev, ukol: tx.doby && tx.doby[doba - 1] ? tx.doby[doba - 1].ukol_nazev : 'Společný úkol', text: tx.doby && tx.doby[doba - 1] ? tx.doby[doba - 1].ukol_text : '', cil: dalD.cil, teri: dalD.teri, miki: dalD.miki, dano: dalD.dano, min: dalD.min, max: dalD.max, zbyva: dalD.zbyva, plno: dalD.plno, samOd: dalD.samOd, vety: dalD.vety } : null;
    if (S.prechod) { var pz = S.prechod, chT = pz.zbyva.teri > 0, chM = pz.zbyva.miki > 0; pz.naRade = pz.plno ? null : chT && chM ? 'oba' : chT ? 'teri' : chM ? 'miki' : null; pz.chybi = pz.cil - pz.dano;
      pz.vyzva = pz.naRade === 'oba' ? 'Doba ' + pz.nazev + ' čeká na vás oba. Chybí ' + penizeText(pz.chybi) + '.' : pz.naRade ? 'Doba ' + pz.nazev + ' čeká už jen na jednoho: ' + D.JMENA[pz.naRade] + '. Chybí ' + penizeText(pz.chybi) + '.' : ''; }
    S.slozky = popisSlozek(S, sl, { poradi: poradi, dospeli: dospeli, vPraci: vPraci, sk: sk, B: B, domy: domy });
    var slavi = null; slav.forEach(function (x) { if (now >= x.kdy && now < x.kdy + DEN) slavi = x; });
    if (slavi) S.nalada = nalada = Math.min(100, nalada + 5);
    if (pribN) S.slozky.push({ id: 'pribeh', nazev: 'Co se stalo', hodnota: mezi(Math.round(50 + pribN * 4), 0, 100), vliv: Math.round(pribN), rada: pribN > 0 ? 'Lidé mají dobrou náladu z toho, co se stalo.' : 'Lidé jsou trochu rozladění. Brzy je to přejde.' });
    var hodne = S.slozky.filter(function (s) { return s.id !== 'pribeh'; }).slice().sort(function (a, b) { return a.hodnota - b.hodnota || porId(a.id, b.id); })[0];
    S.rada = S.prechod && S.prechod.vyzva ? S.prechod.vyzva : hodne && hodne.hodnota < 75 ? hodne.rada : null; S.stehovani = cekaji ? cekaji + ' ' + sklon(cekaji, 'člověk čeká', 'lidé čekají', 'lidí čeká') + ' se stěhováním. ' + hodne.rada : null;

    var C = { R: R, Z: Z, S: S, PR: PR, xpK: xpK, ob: ob, mapaL: mapaL, piny: {}, tx: tx, bydli: bydli, kasy: kasy, urK: urK, dobaK: dobaK, dobyK: dobyK, slav: slav, sit: sit, slavi: slavi, tyden: tyden, um: um };
    doplnky(C, now);
    prani(C, now); pribeh(C, now);
    lide.forEach(function (o) { dopln(o, C, nalada, now); });
    zpravy(C, now);
    lide.forEach(function (o) { o._b = o._p = o._v = o._z = undefined; }); // ne delete: to objekty zpomalí
    Object.defineProperty(S, '_', { value: C, enumerable: false });
    var kron = null; Object.defineProperty(S, 'kronika', { enumerable: false, get: function () { return kron || (kron = kronika(C, now)); } });
    return S;
  }

  // ——— denní doba: skutečné hodiny v Česku, ale vždy letní den ———
  function denniDoba(now) {
    var d = new Date(now), r = d.getUTCFullYear();
    function posl(mes) { var x = new Date(Date.UTC(r, mes + 1, 0, 1)); return x.getTime() - x.getUTCDay() * DEN; }
    var pos = now >= posl(2) && now < posl(9) ? 2 : 1, h = ((now / HOD + pos) % 24 + 24) % 24;
    var noc = h < 4.5 || h >= 21.75 ? 1 : h < 6 ? (6 - h) / 1.5 : h >= 20 ? (h - 20) / 1.75 : 0;
    return { h: h, noc: noc, den: Math.floor((now + pos * HOD) / DEN), cast: h < 4.5 ? 'noc' : h < 9 ? 'rano' : h < 12 ? 'dopoledne' : h < 17.5 ? 'odpoledne' : h < 21.75 ? 'vecer' : 'noc' };
  }

  function popisSlozek(S, sl, X) {
    var PR_ = ['policko', 'drevorubec', 'vcelin', 'tesarna', 'pole', 'kolonial', 'pekarna', 'kovarna', 'hospoda', 'sad', 'kavarna', 'cukrarna', 'latky', 'mlyn', 'trziste'], u = S.urovenStaveb, P = S.obyvatel, r = {}; function mozno(t) { return T[t].uroven <= u && !(T[t].nejvic && (S.pocty[t] || 0) >= T[t].nejvic); }
    function prvni(ids) { for (var i = 0; i < ids.length; i++) if (mozno(ids[i]) && !S.pocty[ids[i]]) return T[ids[i]].ctvrty; return null; }
    function dalsi(ids) { for (var i = ids.length - 1; i >= 0; i--) if (mozno(ids[i]) && !T[ids[i]].max) return T[ids[i]].ctvrty; return T[ids[0]].ctvrty; }
    var bezCesty = X.B.filter(function (b) { return !b.silnice && (b.hotovo || b.T.obyv); })[0];
    r.prace = sl.prace > 95 ? (S.volnychMist > 4 + P / 6 ? 'Práce je dost, spíš chybí lidé. Postav dům.' : 'Kdo chce pracovat, má kde.') : (S.bezPrace > 1 && S.bezPrace < 5 ? 'Práci hledají ' : 'Práci hledá ') + S.bezPrace + ' ' + sklon(S.bezPrace, 'člověk', 'lidé', 'lidí') + '. Postav třeba ' + (prvni(PR_) || dalsi(PR_)) + '.';
    r.bydleni = sl.bydleni > 82 ? 'Bydlí se tu krásně.' : u >= 9 ? 'Vylepši domy nebo postav vilu.' : u >= 6 ? 'Přestav staré domky na rodinné domy.' : u >= 3 ? 'Přestav stany a sruby na chalupy a domky.' : 'Přestav stany na sruby. Spí se v nich líp.';
    var nejm = null; X.domy.forEach(function (b) { if (!nejm || b.zelen < nejm.zelen) nejm = b; });
    r.zelen = sl.zelen > 82 ? 'Všude něco kvete.' : 'Vysaď stromy a záhony blízko domů' + (nejm && nejm.o_ && nejm.o_.obyv.length && X.domy.length > 1 ? '. Nejhůř je na tom dům, kde bydlí ' + (function (o) { return o.jmeno + ' ' + o.prijmeni; })(S.obyvatele.filter(function (o) { return o.dum === nejm.id; })[0]) : '') + '.';
    var fz = ['ohniste', 'detske_hriste', 'hospoda', 'psi_louka', 'kavarna', 'altan', 'hriste_basket', 'cukrarna', 'knihovna', 'trziste', 'kino', 'hala'], fs = ['studna', 'kolonial', 'posta', 'skolka', 'ordinace', 'skola', 'knihovna', 'hasici', 'vodojem', 'nadrazi'];
    r.zabava = sl.zabava > 82 ? 'Nudit se tu nedá.' : 'Lidé se trochu nudí. Postav ' + (prvni(fz) || dalsi(['ohniste', 'lavicka', 'detske_hriste', 'psi_louka', 'altan', 'hriste_basket'])) + '.';
    var ns = prvni(fs), ds = fs.filter(function (t) { return T[t].uroven > u; })[0];
    r.sluzby = sl.sluzby > 82 ? 'Všechno potřebné je po ruce.' : ns ? 'Lidem chybí služby. Postav ' + ns + '.' : 'Lidem chybí služby. Postav další ' + dalsi(fs) + (ds ? ', nebo počkej na ' + T[ds].ctvrty + ' (úroveň ' + T[ds].uroven + ')' : '') + '.';
    r.cesty = sl.cesty > 95 ? 'Všude se dojde suchou nohou.' : bezCesty ? bezCesty.T.nazev + ' nemá cestu, která vede až na silnici. Napoj ji.' : 'Napoj domy na silnici.';
    var naz = { prace: 'Práce', bydleni: 'Bydlení', zelen: 'Zeleň', zabava: 'Zábava', sluzby: 'Služby', cesty: 'Cesty' };
    return Object.keys(naz).map(function (k) { return { id: k, nazev: naz[k], hodnota: Math.round(sl[k]), rada: r[k], kde: k === 'cesty' && bezCesty ? bezCesty.id : k === 'zelen' && nejm && sl.zelen <= 82 ? nejm.id : null }; });
  }

  // ——— přání: tři lístky na nástěnce, každý má vlastní řadu j.n ———
  function textZ(x, zena) { return x && typeof x === 'object' && !Array.isArray(x) ? (zena ? x.z || x.m : x.m || x.z) || '' : Array.isArray(x) ? x[0] || '' : x || ''; }
  function splneno(C, c, o, kdy) { // → {ma, chce} v čase kdy
    function H(b) { return b.hotovoV <= kdy; }
    var B = C.Z.B, ma = 0, i, b, chce = 1, dum = o && C.Z.id.get(o.dum), pr = o && (o.prace || o.skola) && C.Z.id.get(o.prace || o.skola);
    var cilB = c.okoli === 'prace' ? pr : dum;
    if (c.druh === 'postav') { for (i = 0; i < B.length; i++) { b = B[i]; if (b.t === c.t && H(b) && (!c.u || B.some(function (q) { return q.t === c.u && q !== b && H(q) && mezera(q, b) <= 3; }))) ma = 1; } }
    else if (c.druh === 'pocet') { chce = c.n || 1; for (i = 0; i < B.length; i++) if (B[i].t === c.t && H(B[i])) ma++; }
    else if (c.druh === 'blizko') { if (cilB) for (i = 0; i < B.length; i++) if (B[i].t === c.t && H(B[i]) && mezera(B[i], cilB) <= 5) ma = 1; }
    else if (c.druh === 'vylepsi') { for (i = 0; i < B.length; i++) if (B[i].t === c.t && (B[i].uk > 2 || B[i].uk > 1 && B[i].uV <= kdy)) ma = 1; }
    else if (c.druh === 'cesta') { var dr = c.t || c.typ || c.povrch; if (c.okoli || c.k) { if (cilB) { chce = c.n || 1; C.Z.cesty.forEach(function (t, k) { var q = k.split('.'); if ((!dr || t === dr) && mezera({ x: +q[0], y: +q[1], w: 1, h: 1 }, cilB) <= 1) ma++; }); } } else { chce = c.n || 5; var ze = 0; C.R.c.forEach(function (e) { if (!e[1].x && (!dr || e[1].t === dr)) ze++; }); ma = ze; } }
    return { ma: Math.min(ma, chce), chce: chce };
  }
  function vyberPrani(C, j, n, od, zakaz, now) {
    var vs = C.tx.prani; if (!vs || !vs.length) return null;
    var S = C.S, s = C.Z.seme + ':prani:' + j + '.' + n, u = C.urK(od), lid = C.bydliL || (C.bydliL = S.obyvatele.filter(function (o) { return o.vek >= 5; }));
    if (!lid.length) return null;
    var hot = {}; C.Z.B.forEach(function (b) { if (b.hotovoV <= od) (hot[b.t] = hot[b.t] || []).push(b); });
    var pouzite = {}; for (var k in C.R.p) { var pr = C.R.p[k].pr; if (pr) pouzite[pr] = (pouzite[pr] || 0) + 1; }
    var kand = vD(vs, C.dobaK(od)).map(function (v, i) { return [(pouzite[v.id] || 0) + (zakaz.p[v.id] ? 50 : 0), hash(s + v.id), v]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
    // vybírá jen z lidí už zapsaných v účtech, aby se lístek neměnil, když se někdo přistěhuje
    var stari = lid.filter(function (o) { return o._z && o.od <= od; }); if (!stari.length) stari = lid.filter(function (o) { return o.od <= od; }); if (!stari.length) stari = lid;
    // první lístky jsou vždy levné, ať je z čeho začít (kolo 0); když žádný takový není, bere se cokoli
    for (var kolo = n < 4 ? 0 : 1; kolo < 2; kolo++) for (var i = 0; i < kand.length; i++) {
      var v = kand[i][2], c = v.cil || {}, t = T[c.t]; if (!kolo && (!t || t.cena > 50)) continue;
      if (zakaz.p[v.id] || (c.t && zakaz.t[c.t]) || (v.min_uroven || 1) > u) continue;
      if (c.druh !== 'cesta' && (!t || t.uroven > u)) continue;
      if (c.druh === 'cesta' && D.POVRCHY[c.t] && D.POVRCHY[c.t].uroven > u) continue;
      if (c.u && !hot[c.u]) continue;
      if (t && t.max && c.druh !== 'vylepsi' && hot[c.t]) continue;
      if (c.druh === 'vylepsi' && (!lzeVylepsit(c.t) || !hot[c.t] || u < odVylep(c.t, 2))) continue;
      var lidi = stari.filter(function (o) { return (!zakaz.o[o.id] || lid.length < 6) && (c.okoli !== 'prace' || (o._p && o._p.hotovoV <= od && o.prace)) && (!(v.deti === true) || o.vek < 16) && (v.deti === true || o.vek >= 16); });
      for (var q = 0; q < Math.min(6, lidi.length); q++) {
        var o = lidi[hash(s + v.id + q) % lidi.length], f = splneno(C, c, o, od);
        if (f.ma >= f.chce || (c.druh === 'pocet' && f.chce - f.ma > (t.druh === 'ozdoby' ? 6 : 2))) continue;
        var cen = t ? (c.druh === 'vylepsi' ? cenaVylep(c.t, 2) : t.cena * (c.druh === 'pocet' ? f.chce - f.ma : 1)) : 60; if (t && t.spol) cen = Math.min(cen, 12000);
        var mira = cislo(v.odmena) ? (v.odmena <= 5 ? v.odmena : 1) : 1, kc = Math.max(20, z5((25 * Math.pow(u, 1.45) + (n < 6 ? cen * 1.2 + 60 : cen * 0.45)) * mira));
        return { n: n, o: o.id, p: v.id, od: od, kc: kc, xp: Math.round(8 + 7 * u), c: c, x: textZ(v.text, o.zena), d: textZ(v.diky, o.zena), pt: now };
      }
    }
    return null;
  }
  function kdeCil(C, c, o) { // u které budovy to má stát
    if (c.druh === 'blizko' && o) { var d = c.okoli === 'prace' ? o.prace || o.skola : o.dum; return d ? { id: d, okruh: 5 } : null; }
    if (c.druh !== 'postav' || !c.u) return null;
    var dm = o && C.Z.id.get(o.dum), n = null, nd = 1e9; C.Z.B.forEach(function (b) { if (b.t !== c.u) return; var v = (dm ? vzdal(b, dm) : 0) + (b.hotovo ? 0 : 500); if (v < nd) { nd = v; n = b; } });
    return n ? { id: n.id, okruh: 3 } : null;
  }
  function prani(C, now) {
    if (!C.R.m) return;
    var R = C.R, zakaz = { p: {}, t: {}, o: {} }, L = [], j;
    function lepsi(a, b) { return !a ? b : !b ? a : a.n !== b.n ? (a.n > b.n ? a : b) : (a.pt - b.pt || porId(a.p, b.p) || porId(a.o, b.o)) <= 0 ? a : b; }
    for (j = 0; j < 3; j++) {
      var pin = lepsi((R.k.teri.pp || {})[j], (R.k.miki.pp || {})[j]); if (pin) { zakaz.p[pin.p] = 1; zakaz.o[pin.o] = 1; if (pin.c.t) zakaz.t[pin.c.t] = 1; }
      var n = 0, od = C.Z.zal + NASTENKA[j], posl = null, k;
      for (k in R.p) { var q = k.split('.'); if (+q[0] === j && (!posl || +q[1] > posl.n)) posl = { n: +q[1], r: R.p[k] }; }
      if (posl) { n = posl.n + 1; od = posl.r.d || posl.r.at || 0; if (od > now + 7 * HOD) od = C.Z.zal; }
      if (pin && pin.n >= n) {
        var o = C.mapaL.get(pin.o), f = splneno(C, pin.c, o, Math.min(now, pin.od + PLATNOST)), hot = f.ma >= f.chce;
        if (hot || (o && now < pin.od + PLATNOST)) { L[j] = { w: pin, o: o, f: f, hot: hot }; }
        else { n = pin.n + 1; od = o ? pin.od + PLATNOST : Math.min(now, pin.od + 1); }
      }
      if (L[j]) { var w = L[j].w; zakaz.p[w.p] = 1; if (w.c.t) zakaz.t[w.c.t] = 1; zakaz.o[w.o] = 1; }
      else { if (now - od > PLATNOST) { var kr = Math.floor((now - od) / PLATNOST); n += kr; od += kr * PLATNOST; } L[j] = { cekaN: n, od: od }; }
    }
    [0, 1, 2].filter(function (j) { return L[j].cekaN !== undefined; }).sort(function (a, b) { return L[a].od - L[b].od || a - b; }).forEach(function (j) {
      if (L[j].od > now) { L[j] = null; return; }
      var w2 = vyberPrani(C, j, L[j].cekaN, L[j].od, zakaz, now); if (!w2) { L[j] = null; return; }
      var o2 = C.mapaL.get(w2.o); L[j] = { w: w2, o: o2, f: splneno(C, w2.c, o2, now), hot: false, nove: true };
      C.piny[j] = w2; zakaz.p[w2.p] = 1; if (w2.c.t) zakaz.t[w2.c.t] = 1; zakaz.o[w2.o] = 1;
    });
    L.forEach(function (e, j) {
      if (!e) return; var w = e.w;
      e.hot = e.f.ma >= e.f.chce; C.S.prani.push({ id: j + '.' + w.n, kdo: w.o, text: w.x, cil: w.c, hotovo: e.hot, ma: e.f.ma, chce: e.f.chce, stavi: Math.max(0, splneno(C, w.c, e.o, 8e15).ma - e.f.ma), kde: kdeCil(C, w.c, e.o), odmena: w.kc, xp: w.xp, diky: w.d, od: w.od, konec: e.hot ? null : w.od + PLATNOST, _w: w });
      if (e.o) e.o.prani = j + '.' + w.n;
    });
    C.S.prani.forEach(function (p) { Object.defineProperty(p, '_w', { value: p._w, enumerable: false }); });
  }

  // ——— příběh ———
  function zacatek(C, k) { return C.Z.zal + PRVNI + k * OKNO + Math.floor((k ? nah(C.Z.seme + ':okno:' + k) : 0) * 8 * HOD); }
  function meritko(u) { return 1 + 0.35 * Math.pow(u - 1, 1.6); }
  function pribeh(C, now) {
    var vs = C.tx.pribehy; if (!C.R.m) return;
    var k = Math.floor((now - C.Z.zal - PRVNI) / OKNO); while (k >= 0 && zacatek(C, k) > now) k--;
    if (k < 0) return;
    var pred = C.PR[k - 1], akt = C.PR[k], od = zacatek(C, k), S = C.S;
    if (pred && !akt && now < pred.v.kdy) { akt = pred; k--; od = zacatek(C, k); }
    else if (pred) od = Math.max(od, pred.v.kdy);
    var id, def, txId;
    if (akt) { txId = akt.text; id = akt.id; } else {
      if (!vs || !vs.length) return;
      var u = C.urK(od), pouz = {}; for (var q in C.PR) if (+q < k) pouz[C.PR[q].text] = (pouz[C.PR[q].text] || 0) + 1;
      var nav = pred && vs.filter(function (v) { return v.id === pred.text; })[0]; nav = nav && nav.navaz;
      var kand = vD(vs, C.dobaK(od)).filter(function (v) { return (!v.po || v.id === nav) && (v.min_uroven || 1) <= u && (!v.podminka || !v.podminka.budova || C.Z.B.some(function (b) { return b.t === v.podminka.budova && b.hotovoV <= od; })); })
        .map(function (v) { return [v.id === nav ? -1 : pouz[v.id] || 0, hash(C.Z.seme + ':pribeh:' + k + v.id), v]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; });
      if (!kand.length) return; txId = kand[0][2].id; id = k + '-' + txId;
    }
    def = (vs || []).filter(function (v) { return v.id === txId; })[0]; if (!def) return;
    var mer = meritko(S.uroven), pr = { id: id, text: txId, nazev: def.nazev, uvod: def.uvod, od: od, konec: akt ? akt.v.prvni + DEN : zacatek(C, k + 1), stav: 'hlasuje', hlasy: { teri: null, miki: null },
      volby: (def.volby || []).map(function (v, i) { var e = v.ucinek || {}; return { id: v.id === undefined ? i : v.id, text: v.text, cena: e.penize < 0 ? z5(-e.penize * mer) : 0 }; }) };
    if (akt) {
      HR.forEach(function (h) { if (akt.hlasy[h]) pr.hlasy[h] = akt.hlasy[h].c; });
      if (now >= akt.v.kdy) {
        if (now > akt.v.kdy + 14 * HOD) return; // výsledek visí půl dne
        var v = akt.v, vo = (def.volby || []).filter(function (x, i) { return (x.id === undefined ? i : x.id) === v.hlas.c; })[0] || {};
        pr.stav = 'hotovo'; pr.shoda = v.shoda; pr.sam = v.sam; pr.mince = !v.sam && !v.shoda; pr.vitez = v.vitez; pr.vyhra = v.hlas.c; pr.kdy = v.kdy; pr.konec = v.kdy + 14 * HOD; pr.vysledek = vo.vysledek || '';
        pr.ucinek = { penize: Math.round((v.hlas.p || 0) * v.mira), xp: Math.round((v.hlas.xp || 0) * v.mira), nalada: Math.round((v.hlas.n || 0) * v.mira), dny: v.hlas.d || 1 };
        var J = D.JMENA, vit = J[v.vitez], mv = C.tx.mince;
        pr.veta = pr.shoda ? 'Shodli jste se. Zapište to do kroniky!' : pr.sam ? 'Rozhodl jeden hlas: ' + vit + '.' : (mv && mv.length ? textZ(mv[hash(id) % mv.length]) : 'Rozhodla mince.') + ' Vyhrává ' + vit + '.';
      }
    }
    S.pribeh = pr;
  }

  // ——— věta, povolání, nálada a místo člověka ———
  var pamV = { sg: null, tx: null, m: new Map() };
  function dopln(o, C, mesto, now) {
    var tx = C.tx, V = tx.vety || {}, h = C.S.cas.h, vik = (C.S.cas.den + 3) % 7 >= 5, b = o._p, dite = o.vek < 18, stary = o.vek >= 65;
    if (o.prace) { var pv = tx.povolani && tx.povolani[b.t]; pv = pv && pv.length ? pv[Math.max(0, b.prace.indexOf(o.id)) % pv.length] : null; o.povolani = pv ? pv[o.zena ? 1 : 0] : 'pracuje: ' + b.T.nazev.toLowerCase(); }
    else { var sv = tx.stavy && tx.stavy[stary ? 'duchodce' : o.vek < 6 ? 'predskolak' : o.vek < 16 ? 'dite' : dite ? 'student' : 'bez_prace']; o.povolani = sv ? sv[o.zena ? 1 : 0] : stary ? (o.zena ? 'důchodkyně' : 'důchodce') : o.vek < 6 ? (o.zena ? 'předškolačka' : 'předškolák') : o.vek < 16 ? (o.zena ? 'školačka' : 'školák') : dite ? (o.zena ? 'studentka' : 'student') : 'hledá práci'; }
    var n = mesto + o._v + (o.prace ? 5 : dite || stary ? 3 : -14) + (o._b.silnice ? 2 : -6) + (o._b.zelen - 60) * 0.12 + (C.S.prani.some(function (p) { return p.kdo === o.id && p.hotovo; }) ? 6 : 0);
    o.nalada = Math.round(mezi(n, 5, 100));
    var os = hash(o.id) % 100 / 50 - 1; // každý vstává jindy (±1 h)
    if (h < 6.5 + os * 0.7 || h >= 21.5 + os) o.kde = 'doma';
    else if (o.prace && !vik && h >= 7.7 + os * 0.6 && h < 16 + os) o.kde = 'prace';
    else if (o.skola && !vik && h >= 7.7 && h < 13.5 + os) o.kde = 'skola';
    else o.kde = hash(o.id + Math.floor(now / (40 * MIN))) % 100 < 45 ? 'venku' : 'doma';
    if (C.slavi && h >= 8 && h < 21.5) o.kde = 'venku';
    // věta se skládá jen když se změní něco, na čem závisí (jinak by se pro stovky lidí pořád stavěla pole)
    var slot = Math.floor(now / (3 * HOD)), sg = (C.sg || (C.sg = (function () { var q = {}; C.S.slozky.forEach(function (x) { q[x.id] = x.hodnota; }); C.sl = q; C.hosp = C.Z.B.some(function (b) { return b.t === 'hospoda' && b.hotovo; }); C.novinka = C.Z.B.some(function (q) { return q.hotovo && q.T.druh !== 'ozdoby' && q.kdo !== 'obec' && now - q.hotovoV < 12 * HOD; });
      return slot + '|' + C.S.cas.cast + C.S.doba + (q.zabava < 60 ? 'z' : '') + (q.sluzby < 60 ? 's' : '') + (q.bydleni < 55 ? 'b' : '') + (C.hosp ? 'h' : '') + (C.novinka ? 'n' : '') + (C.Z.pocty.kolonial ? 'k' : ''); })()));
    if (pamV.sg !== sg || pamV.tx !== tx) { pamV.sg = sg; pamV.tx = tx; pamV.m.clear(); }
    var kl0 = (o.prace ? 1 : 0) | (o.skola ? 2 : 0) | (o._b.silnice ? 4 : 0) | (o._b.zelen < 50 ? 8 : 0) | (o.nalada < 45 ? 16 : o.nalada >= 80 ? 32 : 0) | (now - o.od < 12 * HOD && o.od > C.Z.zal ? 64 : 0) | (o.prace && vzdal(b, o._b) > 16 ? 128 : 0), pv0 = pamV.m.get(o.id), pvh0 = tx.povahy && tx.povahy[o.povaha];
    if (pvh0) o.povahaNazev = textZ(pvh0.nazev, o.zena);
    if (pv0 && pv0.k === kl0 && pv0.t === (b ? b.t : '') && pv0.d === o._b.t) { o.veta = pv0.v; return; }
    pamV.m.set(o.id, pv0 = { k: kl0, t: b ? b.t : '', d: o._b.t, v: '' });
    // napřed co ho trápí, pak co zrovna dělá, jinak podle povahy; věta vydrží 3 hodiny. Děti do 15 let mluví jen dětsky.
    var tr = [], kl = [], cast = C.S.cas.cast, sl = C.sl || (C.sl = C.S.slozky.reduce(function (a, s) { a[s.id] = s.hodnota; return a; }, {}));
    if (o.vek <= 15) { kl.push('dite', 'dite'); if (o.skola && o.vek > 5) kl.push('skola'); if (o.pes) kl.push('pes'); } else {
      if (!o.prace && !dite && !stary) tr.push('bez_prace'); if (!o._b.silnice) tr.push('chybi_cesta', 'bez_cesty'); if (o._b.zelen < 50) tr.push('chybi_zelen', 'malo_zelene');
      if (sl.zabava < 60) tr.push('chybi_zabava'); if (sl.sluzby < 60) tr.push('chybi_sluzby'); if (sl.bydleni < 55 && (o._b.t === 'stan' || o._b.t === 'srub') && C.S.doba > 1) tr.push('chybi_bydleni'); if (C.S.doba > 1 && !C.Z.pocty.kolonial) tr.push('chybi_obchod');
      if (o.prace && vzdal(b, o._b) > 16) tr.push('daleko_prace'); if (o.nalada < 45) tr.push('nalada_spatna', 'smutny');
      kl.push(cast, cast); if (now - o.od < 12 * HOD && o.od > C.Z.zal) kl.push('novy', 'novy', 'novy', 'novy');
      if (o.nalada >= 80) kl.push('nalada_dobra', 'stastny'); if (o.skola) kl.push('skola'); if (stary) kl.push('duchodce', 'duchodce'); if (o.pes) kl.push('pes', 'pes'); if (o.prace) kl.push('prace', 'prace');
      if (C.hosp === undefined) C.hosp = C.Z.B.some(function (q) { return q.t === 'hospoda' && q.hotovo; }); if (C.hosp && !dite) kl.push('hospoda');
      if (C.novinka === undefined) C.novinka = C.Z.B.some(function (q) { return q.hotovo && q.T.druh !== 'ozdoby' && q.kdo !== 'obec' && now - q.hotovoV < 12 * HOD; }); if (C.novinka) kl.push('nova_stavba');
      if (cast !== 'noc') kl.push('u_rybnika', 'pocasi'); kl.push('jidlo', 'sousede');
    }
    var VT = tx.vety_typu || {}, dob = C.S.doba; function jeV(k) { return vD(V[k], dob).length; } tr = tr.filter(jeV); kl = kl.filter(jeV);
    var ok = Math.floor(now / (3 * HOD)), hv = hash(o.id + ':' + ok), pvh = tx.povahy && tx.povahy[o.povaha], L = o.vek > 15 && pvh ? vD(pvh.vety, dob) : null, co = hv % 10;
    var kde = tr.length && co < 5 ? vD(V[tr[(hv >>> 4) % tr.length]], dob) : kl.length && (co < 8 || !L || !L.length) ? vD(V[kl[(hv >>> 4) % kl.length]], dob) : L;
    if (o.vek > 15 && co === 9) { var vt = vD(VT[(hv & 64) && b ? b.t : o._b.t], dob); if (vt.length) kde = vt; }
    o.veta = kde && kde.length ? textZ(kde[(hv >>> 9) % kde.length], o.zena) : '';
    pv0.v = o.veta;
  }

  function zpravy(C, now) {
    var S = C.S, Q = [], od = now - 48 * HOD; if (!C.R.m) return;
    function jm(k) { return D.JMENA[k] || 'Obec'; }
    C.Z.B.forEach(function (b) { if (b.hotovo && b.hotovoV > od && b.kdo !== 'obec' && (b.T.druh !== 'ozdoby' || b.T.cena > 900)) Q.push({ id: 'h' + b.id, druh: 'stavba', at: b.hotovoV, b: b.id, kdo: b.kdo, text: 'Hotovo: ' + b.T.nazev.toLowerCase() + '.' + (b.T.spol ? ' Dokázali jste to spolu!' : ' Postavil' + (b.kdo === 'teri' ? 'a ' : ' ') + jm(b.kdo) + '.') });
      if (!b.vylepsuje && b.uk > 1 && b.uV > od) Q.push({ id: 'u' + b.id + b.uk, druh: 'vylepseni', at: b.uV, b: b.id, text: b.T.nazev + ' má úroveň ' + b.uk + '.' }); });
    var dom = {}; S.obyvatele.forEach(function (o) { if (o.od > od && o.od > C.Z.zal) (dom[o.dum] = dom[o.dum] || []).push(o); });
    for (var d in dom) { var a = dom[d], p = a[0]; Q.push({ id: 'n' + d + a.length, druh: 'stehovani', at: a[a.length - 1].od, b: d, obyv: p.id, text: a.length === 1 ? 'Přistěhoval' + (p.zena ? 'a' : '') + ' se ' + p.jmeno + ' ' + p.prijmeni + '.' : p.jmeno + ' ' + p.prijmeni + ' a ' + (a.length === 2 ? 'ještě jeden člověk' : a.length < 6 ? 'další ' + (a.length - 1) : 'dalších ' + (a.length - 1)) + ' tu mají nový domov.' }); }
    for (var k in C.R.p) { var r = C.R.p[k]; if (r.at > od && r.co) { var hv = k[0] === 'h' ? najdiT(C.tx.hoste, r.co) : najdiT(C.tx.tajemstvi, r.co); Q.push({ id: 'p' + k, druh: k[0] === 'h' ? 'host' : 'tajemstvi', at: r.at, kdo: r.kdo, text: k[0] === 'h' ? 'Na návštěvě: ' + (hv ? hv.nazev : 'vzácný host') + '.' : 'Tajemství odhaleno' + (hv ? ': ' + hv.nazev : '') + '.' }); } else if (r.at > od && !r.od) Q.push({ id: 'p' + k, druh: 'prani', at: r.at, kdo: r.kdo, text: jm(r.kdo) + (r.kdo === 'teri' ? ' splnila' : ' splnil') + ' přání' + (r.j ? ' (' + r.j + ')' : '') + '.' }); }
    C.Z.prohrane.forEach(function (e) { Q.push({ id: 'x' + e.id, druh: 'stret', at: e.r.at, kdo: e.r.kdo, text: T[e.r.t].nazev + ' už tu nemá místo: ve stejnou chvíli tu stavěl i ten druhý. Peníze jsou zpátky.' }); });
    C.R.mrtve.forEach(function (e) { var r = e[1]; if (r.pr && r.at > od) Q.push({ id: 'x' + e[0], druh: 'stret', at: r.at, kdo: r.kdo, text: (T[r.t] ? T[r.t].nazev : 'Stavba') + ' už tu nemá místo: ve stejnou chvíli tu stavěl i ten druhý. Peníze jsou zpátky.' }); });
    for (var s in C.PR) { var v = C.PR[s].v; if (now >= v.kdy && v.kdy > od) { var df = (C.tx.pribehy || []).filter(function (x) { return x.id === C.PR[s].text; })[0]; Q.push({ id: 's' + s, druh: 'pribeh', at: v.kdy, text: 'Rozhodnuto' + (df ? ': ' + df.nazev : '') + '.' }); } }
    for (var dd = 2; dd <= S.doba; dd++) if (C.dobyK[dd] > od) Q.push({ id: 'd' + dd, druh: 'doba', at: C.dobyK[dd], text: 'Začala nová doba: ' + D.DOBY[dd].nazev + '!' });
    C.slav.forEach(function (x) { if (x.kdy > od) Q.push({ id: 'sl' + x.t, druh: 'slavnost', at: x.kdy, text: nazevSl(C, x.t).nazev + ' začíná! Náves svítí lampiony.' }); });
    Q.sort(function (a, b) { return b.at - a.at || porId(a.id, b.id); }); S.zpravy = Q.slice(0, 20);
    if (S.dorovnat) S.zpravy.unshift({ id: 'dorovnat', druh: 'penize', at: now, text: 'Utráceli jste oba naráz a kasa to nestihla. Z dalších výběrů se dorovná ' + penizeText(S.dorovnat) + '.' });
    if (S.prechod && S.prechod.vyzva) S.zpravy.unshift({ id: 'prechod', druh: 'doba', at: now, text: S.prechod.vyzva });
    if (S.cekaji) S.zpravy.push({ id: 'cekaji', druh: 'rada', at: now, text: S.stehovani });
  }

  // ——— doplňky: slavnost, host, vzkazy, tajemství, šetříme na ———
  function najdiT(L, id) { return (L || []).filter(function (x) { return x.id === id; })[0] || null; }
  function nazevSl(C, t) { var z = C.R.z['sl.' + t] || {}, od = Math.min(z.teri && z.teri.od || Infinity, z.miki && z.miki.od || Infinity); if (od === Infinity ? C.S.doba === 1 : od < (C.dobyK[2] || Infinity)) return { nazev: 'Velký táborák', uvod: 'Buřty, kytara a lampiony na větvích. Složte se a celá osada bude vzhůru do noci.', splneno: 'Oheň praskal, zpívalo se a nikdo si nepamatoval druhou sloku.' }; var L = C.tx.slavnosti; return L && L.length ? L[(t + hash(C.Z.seme + 'sl')) % L.length] : { nazev: 'Slavnost na návsi', veta: 'Všichni jsou venku a něco se peče.' }; }
  var TAJ = {
    kruh_lip: function (P) { var L = {}, ok = false; P('lipa').forEach(function (b) { L[b.x + '.' + b.y] = 1; }); if (P('lipa').length < 8) return false; P('lipa').forEach(function (b) { var n = 0; for (var j = 0; j < 3; j++) for (var i = 0; i < 3; i++) if ((i !== 1 || j !== 1) && L[(b.x + i) + '.' + (b.y + j)]) n++; if (n === 8) ok = true; }); return ok; },
    ctyri_rohy: function (P, Z) { var v = Z.ter.naves, L = {}; P('lampa').forEach(function (b) { L[b.x + '.' + b.y] = 1; }); return [0, 1].some(function (e) { return L[(v.x0 - e) + '.' + (v.y0 - e)] && L[(v.x1 + e) + '.' + (v.y0 - e)] && L[(v.x0 - e) + '.' + (v.y1 + e)] && L[(v.x1 + e) + '.' + (v.y1 + e)]; }); },
    u_vody: function (P, Z) { return P('lavicka').filter(function (b) { for (var j = -2; j <= 2; j++) for (var i = -2; i <= 2; i++) if (Z.ter.typ(b.x + i, b.y + j) === 'voda') return true; return false; }).length >= 3; },
    buchtova_ulice: function (P) { return trojice(P('pekarna'), P('cukrarna'), P('kavarna')); },
    ticho: function (P) { return trojice(P('knihovna'), P('knihkupectvi'), P('lavicka')); },
    pulnoc: null,
    kvetouci_kasna: function (P) { var z = P('zahon'); return z.length > 5 && P('kasna').some(function (k) { return z.filter(function (q) { return mezera(q, k) < 1; }).length >= 6; }); },
    brizova_alej: function (P) { var L = {}, B = P('briza'); if (B.length < 6) return false; B.forEach(function (b) { L[b.x + '.' + b.y] = 1; }); return B.some(function (b) { for (var a = 1, c = 1, i = 1; i < 6; i++) { if (!L[(b.x + i) + '.' + b.y]) a = 0; if (!L[b.x + '.' + (b.y + i)]) c = 0; } return a || c; }); },
    lavicka_na_samote: function (P, Z) { return P('lavicka').some(function (l) { return !Z.B.some(function (b) { return b !== l && mezera(b, l) < 6; }); }); },
    jmenovci: function (P, Z, C) { var d = {}, k; for (k in C.R.n) { var o = C.mapaL.get(k); if (o) d[o.dum] = 1; } return C.S.obyvatele.some(function (o) { return d[o.dum] && C.R.n[o.id] && C.S.obyvatele.some(function (q) { return q !== o && q.dum === o.dum && q.jmeno === o.jmeno; }); }); }
  };
  function trojice(A, B, C) { return A.some(function (a) { return B.some(function (b) { return mezera(a, b) <= 3 && C.some(function (c) { return mezera(a, c) <= 3 && mezera(b, c) <= 3; }); }); }); }
  function noveTajemstvi(C, now, kdo, a) {
    var h = C.S.cas.h, R = C.R, id, jine = R.u[druhy(kdo)];
    function P(t) { return C.Z.pocty[t] ? C.Z.B.filter(function (b) { return b.t === t && b.hotovo; }) : []; }
    for (id in TAJ) if (!R.p['t.' + id]) { if (TAJ[id] ? TAJ[id](P, C.Z, C) : a.t === 'videl' && (h >= 23 || h < 1) && jine && jine.videl && Math.abs(now - jine.videl) <= 10 * MIN) return id; }
    return null;
  }
  function doplnky(C, now) {
    var S = C.S, R = C.R, Z = C.Z, tx = C.tx, z = Z.ter.zamek, i;
    S.zricenina = Z.pocty.zamek ? null : { x: z.x, y: z.y, w: z.w, h: z.h };
    // šetříme na
    S.cil = null; if (R.cil && R.cil.typ && ma(T, R.cil.typ) && cislo(R.cil.at) && !Z.B.some(function (b) { return b.t === R.cil.typ && (T[b.t].spol ? b.sb.plno : (b.r.pkdy || b.r.at) > R.cil.at); })) {
      var ct = T[R.cil.typ], cb = ct.spol && Z.B.filter(function (b) { return b.t === ct.id; })[0], cc = cb ? cb.sb.cil - cb.sb.dano : ct.cena; S.cil = { typ: ct.id, nazev: ct.nazev, cena: cc, kdo: R.cil.kdo, at: R.cil.at, podil: Math.min(1, S.penize / Math.max(1, cc)), chybi: Math.max(0, cc - S.penize) }; }
    // slavnost
    S.slavnosti = C.slav.length; S.slavnost = S.slavi = null;
    var ra = R.z['sl.' + C.tyden] || {}, zacalo = ra.teri && ra.teri.n || ra.miki && ra.miki.n, tab = S.doba === 1 && S.uroven >= 2 && S.budovy.filter(function (b) { return b.hotovo && b.kdo !== 'obec' && T[b.t].druh !== 'ozdoby'; }).length >= 8;
    if (R.m && (S.uroven >= 5 || tab || zacalo)) { var cil = Math.min(ra.teri && ra.teri.cil || Infinity, ra.miki && ra.miki.cil || Infinity); if (!isFinite(cil)) cil = S.uroven < 5 ? mezi(z5(8 * S.prijemH), 800, 2500) : Math.max(2000, z5(8 * S.prijemH)); var q = sbirka(cil, ra), n = nazevSl(C, C.tyden);
      S.slavnost = { id: 'sl.' + C.tyden, t: C.tyden, nazev: n.nazev, veta: textZ(n.uvod || n.veta), cil: cil, teri: q.teri, miki: q.miki, dano: q.dano, min: q.min, max: q.max, zbyva: q.zbyva, plno: q.plno, od: Z.zal + C.tyden * TYDEN, konec: Z.zal + (C.tyden + 1) * TYDEN }; }
    if (C.slavi) { var ns = nazevSl(C, C.slavi.t); S.slavi = { t: C.slavi.t, nazev: ns.nazev, veta: textZ(ns.splneno || ns.veta), od: C.slavi.kdy, do: C.slavi.kdy + DEN }; }
    // vzkazy
    S.vzkazy = R.vz.sort(function (a, b) { return b[1].at - a[1].at || porId(a[0], b[0]); }).slice(0, 6).map(function (e) { var o = e[1], u = R.u[druhy(o.kdo)]; return { id: e[0], x: o.x, y: o.y, text: String(o.z), kdo: o.kdo, at: o.at, precteno: !!(u && u.cetl >= o.at) }; });
    // vzácný host: každý druhý den 8–21 h
    var H = tx.hoste || [], den = S.cas.den, zac = now - (S.cas.h - 8) * HOD, vid = {}; S.host = null;
    for (i in R.p) if (i.slice(0, 2) === 'h.') { var p = R.p[i]; if (!vid[p.co] || vid[p.co].at > p.at) vid[p.co] = p; }
    S.album = H.map(function (h) { var v = vid[h.id]; return v ? { id: h.id, nazev: h.nazev, veta: textZ(h.veta), videno: true, at: v.at, kdo: v.kdo } : { id: h.id, nazev: h.nazev, veta: textZ(h.veta), videno: false }; });
    if (R.m && H.length && S.cas.h >= 8 && S.cas.h < 21 && (den + hash(Z.seme)) % 2 === 0 && zac > Z.zal - 6 * HOD) {
      var dnes = R.p['h.' + den], uh = dnes ? 0 : C.urK(zac), hh = dnes ? najdiT(H, dnes.co) : vD(H, C.dobaK(zac)).filter(function (h) { return (h.min_uroven || 1) <= uh && (h.kde !== 'kasna' || Z.B.some(function (b) { return b.t === 'kasna' && b.hotovoV <= zac; })); })
        .map(function (h) { return [vid[h.id] ? 1 : 0, hash(Z.seme + ':host:' + den + h.id), h]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).map(function (e) { return e[2]; })[0];
      if (hh) { S.host = { id: 'h.' + den, co: hh.id, nazev: hh.nazev, veta: textZ(hh.veta), kde: hh.kde, pozdraven: !!dnes, do: zac + 13 * HOD }; if (dnes) S.host.kdo = dnes.kdo; } }
    // tajemství
    S.tajemstvi = Object.keys(TAJ).map(function (id) { var r = R.p['t.' + id], v = najdiT(tx.tajemstvi, id); return r ? { id: id, odhaleno: true, nazev: v ? v.nazev : 'Tajemství', veta: v ? textZ(v.veta) : '', at: r.at, kdo: r.kdo } : { id: id, odhaleno: false }; });
    // přání splněná za posledních 20 h: člověk jde na vysněné místo
    S.splnena = []; for (i in R.p) { var rp = R.p[i]; if (rp.ob && rp.ct && now - rp.at < 20 * HOD && now >= rp.at) S.splnena.push({ kdo: rp.ob, t: rp.ct, at: rp.at }); } S.splnena.sort(function (a, b) { return a.at - b.at || porId(a.kdo, b.kdo); });
    // součty
    var sp = S.spolu = { postaveno: 0, prani: 0, pribehu: 0, shod: 0, slavnosti: C.slav.length, hostu: Object.keys(vid).length, tajemstvi: S.tajemstvi.filter(function (t) { return t.odhaleno; }).length };
    Z.B.forEach(function (b) { if (b.hotovo && b.kdo !== 'obec' && b.T.druh !== 'ozdoby') sp.postaveno++; }); R.mrtve.forEach(function (e) { if (e[1].h && T[e[1].t] && T[e[1].t].druh !== 'ozdoby') sp.postaveno++; });
    for (i in R.p) if (!R.p[i].co && !R.p[i].od) sp.prani++;
    for (i in C.PR) if (now >= C.PR[i].v.kdy) { sp.pribehu++; if (C.PR[i].v.shoda) sp.shod++; }
  }
  function kronika(C, now) {
    var Q = [], Z = C.Z, R = C.R, prvni = {}, i; if (!R.m) return Q;
    function j(k) { return D.JMENA[k] || 'Obec'; } function sl(k, m) { return k === 'teri' ? m + 'a' : m; }
    function kus(t, at, kdo, b) { if (!T[t] || T[t].vychozi || kdo === 'obec' || at > now) return; if (!prvni[t] || at < prvni[t].at) prvni[t] = { at: at, kdo: kdo, b: b }; }
    Q.push({ id: 'zal', at: Z.zal, druh: 'zalozeni', kdo: R.m.kdo, text: 'Teri a Miki zastavili vůz u rybníka. Založeno: ' + R.m.jmeno + '.' });
    Z.B.forEach(function (b) { if (b.T.spol) { if (b.hotovo) Q.push({ id: 's' + b.id, at: b.hotovoV, druh: 'spolecna', t: b.t, b: b.id, vety: b.sb.vety, text: 'Společně postaveno: ' + b.T.nazev.toLowerCase() + '.' }); return; }
      if (b.r.ph) kus(b.r.ph.split(',')[0].slice(0, -1), b.vznikV, b.kdo, b.id); if (b.hotovo) kus(b.t, b.hotovoV, b.kdo, b.id); });
    R.mrtve.forEach(function (e) { var r = e[1]; if (r.zat && !r.pr && (T[r.t] || {}).cas) kus(r.ph ? r.ph.split(',')[0].slice(0, -1) : r.t, r.zat, r.aut || r.kdo, null); });
    for (i in prvni) Q.push({ id: '1' + i, at: prvni[i].at, druh: 'prvni', t: i, b: prvni[i].b, kdo: prvni[i].kdo, text: 'Poprvé u nás: ' + T[i].nazev.toLowerCase() + '. ' + sl(prvni[i].kdo, 'Postavil') + ' ' + j(prvni[i].kdo) + '.' });
    for (i in C.PR) { var p = C.PR[i], v = p.v; if (now < v.kdy) continue; var df = najdiT(C.tx.pribehy, p.text), vo = df && (df.volby || []).filter(function (x, n) { return (x.id === undefined ? n : x.id) === v.hlas.c; })[0]; if (df) Q.push({ id: 'p' + p.id, at: v.kdy, druh: 'pribeh', volba: vo ? vo.text : '', shoda: v.shoda, text: df.nazev + ': ' + (vo ? vo.text : '') + '.' }); }
    C.slav.forEach(function (x) { if (x.kdy <= now) Q.push({ id: 'l' + x.t, at: x.kdy, druh: 'slavnost', vety: x.vety, text: nazevSl(C, x.t).nazev + '. Svítilo se do rána.' }); });
    for (i = 2; i <= C.S.doba; i++) Q.push({ id: 'd' + i, at: C.dobyK[i], druh: 'doba', text: 'Nová doba: ' + D.DOBY[i].nazev + '.' });
    for (i in R.p) { var r = R.p[i]; if (!r.co) continue; var x = najdiT(i[0] === 'h' ? C.tx.hoste : C.tx.tajemstvi, r.co); Q.push({ id: 'x' + i, at: r.at, druh: i[0] === 'h' ? 'host' : 'tajemstvi', kdo: r.kdo, text: (i[0] === 'h' ? 'Vzácná návštěva: ' : 'Odhalené tajemství: ') + (x ? x.nazev : '?') + '.' }); }
    return Q.sort(function (a, b) { return b.at - a.at || porId(a.id, b.id); });
  }

  // ——— kde se smí stavět ———
  function naZamku(Z, x, y, w, h) { var z = Z.ter.zamek; return !(x >= z.x + z.w || y >= z.y + z.h || x + w <= z.x || y + h <= z.y); }
  function nabidkaPrestav(Z, b, u, uS) {
    return D.PRESTAV[b.t].filter(function (t, i) { return T[t].uroven <= uS || !i; }).map(function (t) {
      var d = T[t].uroven > u ? 'Odemkne se na úrovni ' + T[t].uroven + '.' : T[t].uroven > uS ? 'Nejdřív spolu otevřete další dobu.' : null;
      if (!d && !mistoPrestav(Z, b, t, u)) d = 'Potřebuje místo 2×2. Nejdřív to přesuň kousek vedle.';
      return { typ: t, cena: Math.max(0, T[t].cena - b.T.cena), cas: casStavby(Z, t), lze: !d, duvod: d };
    });
  }
  function mistoPrestav(Z, b, t, u) { // stejné místo, u stanu čtverec 2×2 kolem něj
    var s = strana(t, b.o); if (s[0] === b.w && s[1] === b.h) return [b.x, b.y];
    for (var k = 0; k < 4; k++) { var x = b.x - (k & 1), y = b.y - (k >> 1); if (!lzeZ(Z, 10, t, x, y, b.o, b.id) && !lzeObl(Z, u, t, x, y, b.o)) return [x, y]; }
    return null;
  }
  function casStavby(Z, t) { return t === 'srub' && Z.B.some(function (b) { return b.t === 'tesarna' && b.hotovo; }) ? Math.ceil(T[t].cas / 2) : T[t].cas; }
  function lzeZ(Z, u, typ, x, y, o, krome) {
    var t = T[typ]; if (!t) return 'Tohle neznám.';
    if (t.vychozi && !krome) return 'Vůz máme jen jeden.';
    if (t.uroven > u) return 'Odemkne se na úrovni ' + t.uroven + '.'; if (!krome && t.uroven > Z.uS) return 'Nejdřív spolu otevřete dobu ' + D.DOBY[Z.doba + 1].nazev + '.';
    if (!Number.isInteger(x) || !Number.isInteger(y)) return 'Sem to nejde.';
    if (t.max && !krome && (Z.pocty[typ] || 0) >= t.max) return t.nazev + ' tu může být jen jednou.'; if (t.nejvic && !krome && (Z.pocty[typ] || 0) >= t.nejvic) return (t.nejvic === 4 ? 'Čtyři ' : 'Tři ') + t.mnoz + ' stačí. ' + (lzeVylepsit(typ) ? 'Vylepši radši ty, co stojí.' : 'Zkus něco jiného.');
    var s = strana(typ, o), ob = Z.ter.obdelnik(u), i, j, k, zm = Z.ter.zamek;
    if (typ === 'zamek') { if (x !== zm.x || y !== zm.y) return 'Zámek patří na místo staré zříceniny.'; } else if (naZamku(Z, x, y, s[0], s[1])) return 'Tady jednou bude stát zámek.';
    if (x < ob.x0 || y < ob.y0 || x + s[0] - 1 > ob.x1 || y + s[1] - 1 > ob.y1) return 'Tady ještě není vaše země. Roste s úrovní.';
    for (j = y; j < y + s[1]; j++) for (i = x; i < x + s[0]; i++) {
      k = Z.occ[j * N + i]; if (k >= 0 && Z.B[k].id !== krome) return 'Tady už něco stojí.';
      if (Z.cesty.has(i + '.' + j)) return 'Tudy vede cesta.';
      if (!t.voda && (Z.ter.pole[j * N + i] === 2 || Z.ter.pole[j * N + i] === 3)) return 'Ve vodě to nepostavíš.';
    }
    if (t.voda) { // molo: zadní konec ve vodě, vchod (vpředu) na břehu
      var vo = function (a, b) { return a >= 0 && b >= 0 && a < N && b < N && Z.ter.pole[b * N + a] === 2; }, p = o ? [x + 1, y] : [x, y + 1], z = o ? [x + 2, y] : [x, y + 2];
      if (!vo(x, y) || (vo(p[0], p[1]) && vo(z[0], z[1]))) return 'Molo patří na břeh: jedním koncem do vody.';
    }
    return null;
  }
  function lze(radky, now, typ, x, y, o, krome) {
    var S = radky && radky.budovy && radky._ ? radky : stav(radky, now);
    return lzeZ(S._.Z, S.uroven, typ, x, y, o ? 1 : 0, krome);
  }
  function lzeCestu(S, druh, x, y) {
    var Z = S._.Z, ob = Z.ter.obdelnik(S.uroven); if (druh && Z.zakl[x + '.' + y] && Z.cesty.has(x + '.' + y)) return null; // příjezd jde předláždit i za hranicí
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < ob.x0 || y < ob.y0 || x > ob.x1 || y > ob.y1) return 'Tady ještě není vaše země.';
    if (Z.occ[y * N + x] >= 0) return 'Tady už něco stojí.'; if (Z.ter.pole[y * N + x] === 2) return 'Přes rybník cesta nevede.'; if (naZamku(Z, x, y, 1, 1)) return 'Tady jednou bude stát zámek.';
    return null;
  }

  function vratka(b) { return Math.floor((b.r.c || 0) * D.VRATKA); }

  // ——— návrh místa: vždy vrátí pole, kde stavět jde, nebo null, když ve vsi opravdu žádné není ———
  // v = {prani: id přání} | {stred: {x,y}} | {}; → {x, y, o, splni: true|false|null (přání)}
  function navrhMista(S, typ, v) {
    v = v || {}; var Z = S._.Z, t = T[typ], ob = Z.ter.obdelnik(S.uroven), sit = S._.sit, oz = t && t.druh === 'ozdoby', nej = null, ns = 1e9, o, x, y; if (!t) return null;
    if (typ === 'zamek') { var zm = Z.ter.zamek; return lzeZ(Z, S.uroven, typ, zm.x, zm.y, 0) ? null : { x: zm.x, y: zm.y, o: 0, splni: null }; }
    var p = v.prani && S.prani.filter(function (q) { return q.id === v.prani; })[0], cil = p && p.kde && Z.id.get(p.kde.id), okr = cil ? p.kde.okruh : 0, domy = Z.B.filter(function (b) { return b.lidi; }), stred = v.stred, kotva = null, kus = null;
    if (!cil && oz) { // ozdoby: k domu s nejhorší zelení, další kus vedle předchozího
      domy.forEach(function (b) { if (!kotva || b.zelen < kotva.zelen || b.zelen === kotva.zelen && b.id < kotva.id) kotva = b; });
      if (p && p.cil.druh === 'pocet') Z.B.forEach(function (b) { if (b.t === typ && domy.some(function (d) { return mezera(b, d) <= 3; }) && (!kus || (b.r.at || 0) > (kus.r.at || 0))) kus = b; });
      if (stred && !p) kotva = null; }
    if (!stred && !cil && !kotva) { stred = { x: 0, y: 0 }; if (domy.length) { domy.forEach(function (b) { stred.x += b.cx / domy.length; stred.y += b.cy / domy.length; }); } else stred = { x: 24, y: 24 }; }
    if (stred) stred = { x: mezi(stred.x, ob.x0 + 1, ob.x1 - 1), y: mezi(stred.y, ob.y0 + 1, ob.y1 - 1) };
    for (o = 0; o < (t.w === t.h && oz ? 1 : 2); o++) { var s = strana(typ, o); for (y = ob.y0; y <= ob.y1 - s[1] + 1; y++) for (x = ob.x0; x <= ob.x1 - s[0] + 1; x++) {
      var q = { x: x, y: y, w: s[0], h: s[1], cx: x + s[0] / 2, cy: y + s[1] / 2 }, sk = 0, m;
      if (cil) { m = mezera(q, cil); if (!m && x < cil.x + cil.w && x + s[0] > cil.x && y < cil.y + cil.h && y + s[1] > cil.y) continue; sk += m <= okr ? m : 200 + m * 5; }
      else if (kotva) { m = mezera(q, kotva); sk += m <= 3 ? m * 0.5 : 100 + m * 5; if (kus) sk += Math.min(60, vzdal(q, kus) * 2) - (m > 3 ? 60 : 0); }
      else sk += Math.sqrt((q.cx - stred.x - 0.5) * (q.cx - stred.x - 0.5) + (q.cy - stred.y - 0.5) * (q.cy - stred.y - 0.5));
      if (sk >= ns) continue;
      if (!oz) { var vch = 0, bok = 0, k; for (k = 0; k < s[0]; k++) { if (y + s[1] < N && sit[(y + s[1]) * N + x + k]) o ? bok++ : vch++; if (y && sit[(y - 1) * N + x + k]) bok++; } for (k = 0; k < s[1]; k++) { if (x + s[0] < N && sit[(y + k) * N + x + s[0]]) o ? vch++ : bok++; if (x && sit[(y + k) * N + x - 1]) bok++; } sk += vch ? 0 : bok ? 3 : cil ? 12 : 9; if (sk >= ns) continue; } // dveře k cestě
      if (Z.ter.strom) { var kc = 0; for (var sy = y; sy < y + s[1]; sy++) for (var sx = x; sx < x + s[0]; sx++) if (Z.ter.strom(sx, sy) === 1) kc += oz ? 0.4 : 0.25; sk += kc; if (sk >= ns) continue; } // stromy radši nechat stát, ale nebrání
      if (lzeZ(Z, S.uroven, typ, x, y, o)) continue; ns = sk; nej = { x: x, y: y, o: o, splni: p ? (cil ? mezera(q, cil) <= okr : true) : null };
    } }
    return nej;
  }

  // ——— AKCE ———
  function akce(radky, now, kdo, a) {
    if (HR.indexOf(kdo) < 0) return { chyba: 'Nevím, kdo hraje.' };
    if (!a || !a.t) return { chyba: 'Tohle neumím.' };
    var zm = new Map(), info = {};
    function pis(k, d) { zm.set(k, d); }
    function konec() { var v = []; zm.forEach(function (d, k) { v.push({ k: k, d: d }); }); return { zmeny: v, info: info }; }
    function jmenoOk(j, max) { j = String(j == null ? '' : j).replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]/g, function (z) { return z.length === 2 ? z : ''; }).replace(/[<>\u0000-\u001f\u007f-\u009f\u00ad\u200b\u200e\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\s+/g, ' ').trim(); return j.length >= 1 && j.length <= max ? j : null; }
    var S = stav(radky, now), C = S._, R = C.R, Z = C.Z;
    if (a.t === 'zaloz') {
      if (R.m) return { chyba: 'Městečko už stojí.' };
      var jn = jmenoOk(a.jmeno, 24); if (!jn) return { chyba: 'Napiš jméno, nejvýš 24 písmen.' };
      pis('m', { jmeno: jn, zal: now, seme: cislo(a.seme) ? a.seme : hash(jn + now) % 1e6, kdo: kdo, vd: D.VD }); return konec();
    }
    if (!R.m) return { chyba: 'Nejdřív městečko založte.' };
    var acc = kopie(R.k[kdo]); acc.v = acc.v || 0; acc.u = acc.u || 0; acc.st = kopie(acc.st);
    function pocitej(k, n) { acc.st[k] = (acc.st[k] || 0) + (n == null ? 1 : n); }
    var maNa = function (c) { return S.hruba >= c ? null : 'Chybí ' + penizeText(c - S.penize) + '. ' + (S.budovy.some(function (b) { return b.vybrat; }) ? 'Vyber kasy, něco tam čeká.' : 'Kasy se brzy naplní.'); };
    var b, r, e, ch, cena, i;
    function najdi() { b = Z.id.get(a.id); if (!b) return 'Tahle budova už tu není.'; r = b.r; return null; }
    function radekB(zmena) { var o = kopie(r), k; o.x = b.x; o.y = b.y; o.o = b.o; o.c = r.c || 0; o.u = r.u || 1; for (k in zmena) o[k] = zmena[k]; return o; } // celý řádek, i pole, která zná až novější verze hry
    function vyber(seznam) { var s = 0, n = 0; if (!acc._vb) { acc.vb = kopie(acc.vb); acc._vb = 1; } seznam.forEach(function (o) { if (!o.vybrat) return; acc.vb[o.id] = [(Z.id.get(o.id).kasa || 0) + o.vybrat, Math.ceil((now - Z.zal) / 1000)]; s += o.vybrat; n++; }); acc.v += s; pocitej('vyberu', n); info.penize = (info.penize || 0) + s; info.kas = n; return s; }

    switch (a.t) {
      case 'postav':
        if (a.typ === 'zamek') a = { t: 'postav', typ: 'zamek', x: a.x === undefined ? Z.ter.zamek.x : a.x, y: a.y === undefined ? Z.ter.zamek.y : a.y, o: 0, dar: a.dar };
        if (a.dar && (a.dar !== druhy(kdo) || T[a.typ] && T[a.typ].spol)) return { chyba: 'Dárek se dává tomu druhému.' };
        if ((ch = lzeZ(Z, S.uroven, a.typ, a.x, a.y, a.o ? 1 : 0))) return { chyba: ch };
        cena = T[a.typ].spol ? 0 : T[a.typ].cena; if ((ch = maNa(cena))) return { chyba: ch };
        for (i = 0; ; i++) { var h1 = hash([kdo, now, a.typ, a.x, a.y, i, C.S.seme].join(':')), h2 = hash(h1 + 'b' + kdo); e = (kdo[0] + ('000000' + h1.toString(36)).slice(-4) + ('000000' + h2.toString(36)).slice(-3)).slice(0, 8); if (!Z.id.has(e) && !R.mrtve.some(function (q) { return q[0] === e; }) && !Z.prohrane.some(function (q) { return q.id === e; })) break; }
        var nb = { t: a.typ, x: a.x, y: a.y, o: a.o ? 1 : 0, kdo: kdo, at: now, c: cena, u: 1 }, cs = casStavby(Z, a.typ); if (cs !== T[a.typ].cas) nb.cas = cs; if (a.dar) nb.dar = a.dar; pis('b/' + e, nb); acc.u += cena; pocitej('postaveno'); info.id = e; info.penize = -cena; break;
      case 'cesta':
        var P = D.POVRCHY[a.druh]; if (!P) return { chyba: 'Takovou cestu neznám.' }; if (P.uroven > S.urovenStaveb) return { chyba: P.uroven > S.uroven ? 'Odemkne se na úrovni ' + P.uroven + '.' : 'Nejdřív spolu otevřete další dobu.' };
        var pol = [], suma = 0, duv = null, vid = {};
        (a.pole || []).slice(0, 200).forEach(function (q) { var k = q[0] + '.' + q[1]; if (vid[k]) return; vid[k] = 1; if (Z.cesty.get(k) === a.druh) return; var d = lzeCestu(S, a.druh, q[0], q[1]); if (d) { duv = duv || d; return; } var st = Z.cesty.has(k) && (radekC(R, k) || {}).c || 0; pol.push([k, st]); suma += P.cena - st; });
        if (!pol.length) return { chyba: duv || 'Tady už cesta je.' }; if (suma > 0 && (ch = maNa(suma))) return { chyba: ch };
        pol.forEach(function (q) { pis('c/' + q[0], { t: a.druh, c: P.cena, kdo: kdo, at: now }); }); acc.u += Math.max(0, suma); pocitej('cest', pol.length); info.penize = -suma; info.poli = pol.length; break;
      case 'zborcestu':
        var zb = 0; suma = 0; (a.pole || []).slice(0, 400).forEach(function (q) { var k = q[0] + '.' + q[1]; if (!Z.cesty.has(k) || lzeCestu(S, null, q[0], q[1]) || zm.has('c/' + k)) return; suma += (radekC(R, k) || {}).c || 0; pis('c/' + k, { x: 1, at: now }); zb++; });
        if (!zb) return { chyba: 'Tady žádná cesta k odstranění není.' }; info.penize = suma; info.poli = zb; break;
      case 'zbor':
        if ((ch = najdi())) return { chyba: ch };
        if (b.T.spol && b.sb.plno) return { chyba: 'Tohle jste stavěli spolu. Dá se přesunout, ale ne zbourat.' };
        if (b.T.vychozi) return { chyba: 'Vůz si nechte na památku. Můžeš ho přesunout nebo přestavět na srub.' };
        if (r.kdo === druhy(kdo) && b.T.druh !== 'ozdoby') return { chyba: r.kdo === 'teri' ? 'Tohle stavěla Teri. Přesunout to můžeš, zbourat jen ona.' : 'Tohle stavěl Miki. Přesunout to můžeš, zbourat jen on.' };
        var dal = r.c || 0, vrat = vratka(b), ko = b.o_, mrt; if (ko.vybrat) vyber([ko]);
        mrt = { x: 1, t: r.t, c: dal - vrat, h: b.hotovo && r.kdo !== 'obec' && now - b.hotovoV >= DEN ? 1 : 0, u: b.u, at: now, kdo: kdo, aut: r.kdo, zat: r.at }; if (b.kasa + ko.vybrat) mrt.v = b.kasa + ko.vybrat; if (r.ph) mrt.ph = r.ph;
        pis('b/' + a.id, mrt); pocitej('zboreno'); info.vraceno = vrat + (b.sb ? b.sb.dano : 0); info.penize = (info.penize || 0) + info.vraceno; break;
      case 'presun':
        if ((ch = najdi())) return { chyba: ch }; if (b.t === 'zamek') return { chyba: 'Zámek patří na svoje místo.' }; var no = a.o === undefined ? b.o : a.o ? 1 : 0;
        if (a.x === b.x && a.y === b.y && no === b.o) return { chyba: 'Už tu stojí.' };
        if ((ch = lzeZ(Z, 10, b.t, a.x, a.y, no, b.id)) || (ch = lzeObl(Z, S.uroven, b.t, a.x, a.y, no))) return { chyba: ch };
        pis('b/' + a.id, radekB({ x: a.x, y: a.y, o: no, pat: now, px: b.x, py: b.y, po: b.o })); pocitej('presunuto'); break;
      case 'vyber':
        if ((ch = najdi())) return { chyba: ch }; if (!b.o_.vybrat) return { chyba: b.o_.sazba ? 'Kasa je zatím skoro prázdná.' : 'Tady se nic nevybírá.' }; vyber([b.o_]); break;
      case 'vybervse':
        var vs = S.budovy.filter(function (o) { return o.vybrat; }); if (!vs.length) return { chyba: 'Všechny kasy jsou zatím prázdné.' }; vyber(vs); break;
      case 'vylepsi':
        if ((ch = najdi())) return { chyba: ch }; var vy = b.o_.vylepsi; if (!vy) return { chyba: b.hotovo ? 'Lepší už to být nemůže.' : 'Nejdřív se to musí dostavět.' }; if (!vy.lze) return { chyba: vy.duvod }; if ((ch = maNa(vy.cena))) return { chyba: ch };
        pis('b/' + a.id, radekB({ u: vy.uroven, uat: now, zm: now, c: (r.c || 0) + vy.cena })); acc.u += vy.cena; pocitej('vylepseno'); info.penize = -vy.cena; break;
      case 'splnprani':
        if (R.p[a.id]) return { chyba: 'Tohle přání už je splněné.' };
        var w = S.prani.filter(function (p) { return p.id === a.id; })[0]; if (!w) return { chyba: 'Tohle přání už neplatí.' }; if (!w.hotovo) return { chyba: 'Ještě to není hotové.' };
        var os = C.mapaL.get(w.kdo), jj = +a.id.split('.')[0], pau = [[2, 8, 15], [30, 90, 150], [90, 240, 360]][jj][S.uroven < 3 ? 0 : S.uroven < 6 ? 1 : 2] * MIN; if (+a.id.split('.')[1] < 6) pau = 30e3; // na začátku jde jedno za druhým
        pis('p/' + a.id, { at: now, kdo: kdo, kc: w.odmena, xp: w.xp, d: now + pau, pr: w._w.p, j: os ? os.jmeno : '', ob: w.kdo, ct: w.cil.t }); acc.v += w.odmena; pocitej('prani'); info.penize = w.odmena; info.xp = w.xp; info.diky = w.diky; info.obyv = w.kdo; break;
      case 'odlozprani': // nehodí se → lístek zmizí a za hodinu přijde jiný
        if (R.p[a.id]) return { chyba: 'Tohle přání už tu není.' }; var wo = S.prani.filter(function (p) { return p.id === a.id; })[0]; if (!wo) return { chyba: 'Tohle přání už neplatí.' }; if (wo.hotovo) return { chyba: 'Vždyť je hotové! Vyber si odměnu.' };
        pis('p/' + a.id, { at: now, kdo: kdo, kc: 0, xp: 0, d: now + HOD, pr: wo._w.p, od: 1 }); break;
      case 'vylepsivse':
        var vz = S.vylepsiVse[a.typ], kusu = 0, cel = 0; if (!vz) return { chyba: 'Tady teď není co vylepšit.' }; if (!vz.naKolik) return { chyba: maNa(Math.min.apply(null, S.budovy.filter(function (o) { return o.t === a.typ && o.vylepsi && o.vylepsi.lze; }).map(function (o) { return o.vylepsi.cena; }))) || 'Na to teď není.' };
        Z.B.filter(function (q) { return q.t === a.typ && q.o_.vylepsi && q.o_.vylepsi.lze; }).sort(function (p, q) { return p.r.at - q.r.at || porId(p.id, q.id); }).slice(0, Math.min(60, vz.naKolik)).forEach(function (q) { b = q; r = q.r; var v = q.o_.vylepsi; pis('b/' + q.id, radekB({ u: v.uroven, uat: now, zm: now, c: (r.c || 0) + v.cena })); cel += v.cena; kusu++; });
        acc.u += cel; pocitej('vylepseno', kusu); info.penize = -cel; info.kusu = kusu; break;
      case 'prestav':
        if ((ch = najdi())) return { chyba: ch }; if (!b.hotovo || b.vylepsuje) return { chyba: 'Nejdřív se to musí dostavět.' };
        var np = (b.o_.prestav || []).filter(function (q) { return q.typ === a.typ; })[0]; if (!np) return { chyba: 'Na tohle se to přestavět nedá.' }; if (!np.lze) return { chyba: np.duvod }; if ((ch = maNa(np.cena))) return { chyba: ch };
        var mp = mistoPrestav(Z, b, a.typ, S.uroven), rp = radekB({ t: a.typ, u: 1, pt: b.t, pkdy: now, zm: now, zk: b.kap, ph: (r.ph ? r.ph + ',' : '') + b.t + b.u, c: (r.c || 0) + np.cena, kdo: r.kdo === 'obec' ? kdo : r.kdo }); delete rp.uat; delete rp.cas; if (np.cas !== T[a.typ].cas) rp.cas = np.cas;
        if (mp[0] !== b.x || mp[1] !== b.y || T[a.typ].w !== b.T.w) { rp.x = mp[0]; rp.y = mp[1]; rp.pat = now; rp.px = mp[0]; rp.py = mp[1]; rp.po = b.o; }
        pis('b/' + a.id, rp); acc.u += np.cena; pocitej('prestaveno'); info.penize = -np.cena; break;
      case 'prispej':
        var vt = null, cl, zr, klz; if (a.veta !== undefined && a.veta !== null && a.veta !== '') { vt = jmenoOk(a.veta, 60); if (!vt) return { chyba: 'Věta může mít nejvýš 60 písmen.' }; }
        if (S.prechod && S.prechod.id === a.id) cl = S.prechod; else if (S.slavnost && S.slavnost.id === a.id) cl = S.slavnost;
        else if (/^(doba|sl)\./.test(String(a.id))) return { chyba: 'Tahle sbírka už skončila.' };
        else { if ((ch = najdi())) return { chyba: ch }; if (!b.sb) return { chyba: 'Na tohle se nevybírá.' }; cl = b.sb; }
        klz = 'z/' + a.id + '/' + kdo; zr = kopie((R.z[a.id] || {})[kdo]);
        var chce = Math.floor(+a.castka || 0);
        if (chce < 1 && vt && (zr.n || cl.plno && b)) { zr.veta = vt; zr.vat = now; pis(klz, zr); break; }
        if (cl.plno) return { chyba: 'Už je vybráno. Děkujeme!' };
        var ca = Math.min(chce, cl.zbyva[kdo]);
        if (cl.zbyva[kdo] <= 0) return { chyba: 'Ty už máš svůj díl. Teď je na řadě ' + D.JMENA[druhy(kdo)] + '.' }; if (ca < 1) return { chyba: 'Kolik chceš přidat?' }; if ((ch = maNa(ca))) return { chyba: ch };
        zr.n = cl[kdo] + ca; zr.at = now; if (cl.sam === kdo) zr.sam = 1; if (!zr.od) zr.od = now; if (cl === S.slavnost) zr.cil = cl.cil; if (vt) { zr.veta = vt; zr.vat = now; }
        pis(klz, zr); acc.u += ca; pocitej('prispevku'); info.penize = -ca; info.plno = cl.dano + ca >= cl.cil; break;
      case 'setrime':
        if (a.typ && (!T[a.typ] || T[a.typ].vychozi)) return { chyba: 'Tohle neznám.' }; if (!a.typ && !S.cil) return { chyba: 'Teď se na nic nešetří.' }; pis('n/cil', { typ: a.typ || null, kdo: kdo, at: now }); break;
      case 'vzkaz':
        var vx = jmenoOk(a.text, 80); if (!vx) return { chyba: 'Napiš vzkaz, nejvýš 80 písmen.' }; if (!Number.isInteger(a.x) || !Number.isInteger(a.y) || a.x < 0 || a.y < 0 || a.x >= N || a.y >= N) return { chyba: 'Sem to nejde.' };
        if (Z.occ[a.y * N + a.x] >= 0) return { chyba: 'Tady už něco stojí.' }; if (Z.ter.pole[a.y * N + a.x] === 2) return { chyba: 'Vzkaz by se ve vodě rozmočil.' }; if (S.vzkazy.some(function (v) { return v.x === a.x && v.y === a.y; })) return { chyba: 'Tady už jedna cedulka je.' };
        var vi = 'v.' + kdo[0] + ('00000' + hash([now, a.x, a.y, kdo].join(':')).toString(36)).slice(-5); R.vz.slice().sort(function (p, q) { return q[1].at - p[1].at || porId(p[0], q[0]); }).slice(5).forEach(function (q) { pis('n/' + q[0], { pryc: 1, at: now }); });
        pis('n/' + vi, { x: a.x, y: a.y, z: vx, kdo: kdo, at: now }); info.id = vi; break;
      case 'sundej':
        if (!R.vz.some(function (q) { return q[0] === a.id; })) return { chyba: 'Tahle cedulka už tu není.' }; pis('n/' + a.id, { pryc: 1, at: now }); break;
      case 'cetl': var uc0 = kopie(R.u[kdo]); uc0.cetl = now; pis('u/' + kdo, uc0); break;
      case 'rozbal':
        if ((ch = najdi())) return { chyba: ch }; if (!r.dar) return { chyba: 'Tady žádný dárek není.' }; if (r.dar !== kdo) return { chyba: 'Tenhle dárek není pro tebe. Rozbalí ho ' + D.JMENA[r.dar] + '.' }; if (!b.hotovo) return { chyba: 'Ještě se to balí. Počkej, až bude hotovo.' };
        pis('b/' + a.id, radekB({ dar: 0, rozb: now })); info.od = r.kdo; break;
      case 'pozdrav':
        if (!S.host) return { chyba: 'Dnes tu nikdo vzácný není.' }; if (S.host.pozdraven) return { chyba: 'S tím už jste se dnes pozdravili.' };
        info.penize = 40 * S.uroven; info.xp = 10; info.co = S.host.co; pis('p/' + S.host.id, { at: now, kdo: kdo, co: S.host.co, kc: info.penize, xp: 10 }); acc.v += info.penize; pocitej('hostu'); break;
      case 'pojmenuj':
        if ((ch = najdi())) return { chyba: ch }; if (b.T.druh !== 'obchody' && !b.T.spol) return { chyba: 'Štít mají jen obchody a společné stavby.' }; var js = a.jmeno === '' || a.jmeno == null ? '' : jmenoOk(a.jmeno, 18); if (js === null) return { chyba: 'Na štít se vejde nejvýš 18 písmen.' };
        pis('b/' + a.id, radekB({ j: js, jt: now })); break;
      case 'barva':
        if ((ch = najdi())) return { chyba: ch }; if (!D.BARVY[b.t]) return { chyba: 'Tohle přebarvit nejde.' }; if ([0, 1, 2].indexOf(a.b) < 0) return { chyba: 'Takovou barvu nemáme.' }; pis('b/' + a.id, radekB({ b: a.b, bt: now })); break;
      case 'hlas':
        var p = S.pribeh; if (!p || p.id !== a.pribeh) return { chyba: 'Tenhle příběh už skončil.' }; if (p.stav === 'hotovo') return { chyba: 'Už je rozhodnuto.' }; if (p.hlasy[kdo] !== null) return { chyba: 'Už máš odhlasováno.' };
        var def = C.tx.pribehy.filter(function (x) { return x.id === p.text; })[0], vo = null; def.volby.forEach(function (x, i) { if ((x.id === undefined ? i : x.id) === a.volba) vo = x; }); if (!vo) return { chyba: 'Takovou volbu neznám.' };
        var uc = vo.ucinek || {}, pe = z5((uc.penize || 0) * meritko(S.uroven)); if (pe < 0) pe = -Math.min(-pe, S.penize);
        pis('s/' + p.id + '/' + kdo, { c: a.volba, at: now, p: pe, xp: Math.round((uc.xp || 0) * (1 + 0.5 * (S.uroven - 1))), n: mezi(uc.nalada || 0, -12, 15), d: mezi(uc.dny || 1, 1, 7) }); pocitej('hlasu'); break;
      case 'prejmenuj':
        if (!C.mapaL.has(a.obyv)) return { chyba: 'Tady nikdo takový nebydlí.' }; var j2 = jmenoOk(a.jmeno, 16); if (!j2) return { chyba: 'Jméno může mít nejvýš 16 písmen.' }; pis('n/' + a.obyv, { j: j2, at: now }); break;
      case 'jmenomesta':
        var j3 = jmenoOk(a.jmeno, 24); if (!j3) return { chyba: 'Napiš jméno, nejvýš 24 písmen.' }; var mm = kopie(R.m); mm.jmeno = j3; pis('m', mm); break;
      case 'videl': // při otevření hry: zapíše „naposledy tady“ a připne přání i lidi
        var uu = kopie(R.u[kdo]); if (a.d) for (var q in a.d) uu[q] = a.d[q]; uu.videl = now; pis('u/' + kdo, uu); if ((R.m.vd || 1) < D.VD) { var mv = kopie(R.m); mv.vd = D.VD; pis('m', mv); } break; // vd = verze dat; starší otevřená hra podle ní pozná, že se má načíst znovu
      default: return { chyba: 'Tohle neumím.' };
    }
    // údržba: připnout přání, zapsat bydlící, uklidit prohrané stavby a cesty schované pod domem
    var zmA = a.t !== 'prejmenuj' && a.t !== 'jmenomesta' && a.t !== 'videl' && a.t !== 'zborcestu', ob = null;
    var taj = noveTajemstvi(C, now, kdo, a); if (taj) { var tt = najdiT(C.tx.tajemstvi, taj), tk = 100 * S.uroven; pis('p/t.' + taj, { at: now, kdo: kdo, co: taj, kc: tk, xp: 25 }); info.tajemstvi = { id: taj, nazev: tt ? tt.nazev : 'Tajemství', veta: tt ? textZ(tt.veta) : '', kc: tk, xp: 25 }; }
    if (S.uroven > C.um) { acc.um = S.uroven; zmA = true; }
    for (i in C.ob) if (C.ob[i] > Math.max((R.k.teri.ob || {})[i] || 0, (R.k.miki.ob || {})[i] || 0)) { ob = ob || kopie(acc.ob); ob[i] = C.ob[i]; }
    if (ob) { acc.ob = ob; zmA = true; }
    for (i in C.piny) { if (!zmA || !acc._pp) { acc.pp = kopie(acc.pp); acc._pp = 1; } acc.pp[i] = C.piny[i]; zmA = true; }
    // přesun, který narazil, se usadí tam, kde budova opravdu stojí (jinak by po uvolnění místa sama přeskočila)
    Z.B.forEach(function (q) { var k = 'b/' + q.id; if (!q.r.pat || zm.has(k) || (q.x === q.r.x && q.y === q.r.y && q.o === (q.r.o ? 1 : 0))) return; var d = kopie(q.r); d.x = q.x; d.y = q.y; d.o = q.o; d.pat = q.r.pat + 1; d.px = q.x; d.py = q.y; d.po = q.o; pis(k, d); });
    Z.prohrane.forEach(function (q) { pis('b/' + q.id, { x: 1, t: q.r.t, c: 0, h: 0, pr: 1, at: q.r.at, kdo: q.r.kdo }); });
    Z.skryte.forEach(function (k) { if (!zm.has('c/' + k)) pis('c/' + k, { x: 1, at: now }); });
    // úklid účtu: zbořené domy už v něm nemusí být (jejich výdělek nese zbořený řádek)
    if (zmA) { var ruz = R.mrtve.filter(function (q) { return acc.vb && acc.vb[q[0]] && (q[1].v || 0) >= acc.vb[q[0]][0] || acc.ob && acc.ob[q[0]]; }); if (ruz.length) { acc.vb = kopie(acc.vb); acc.ob = kopie(acc.ob); ruz.forEach(function (q) { if (acc.vb[q[0]] && (q[1].v || 0) >= acc.vb[q[0]][0]) delete acc.vb[q[0]]; delete acc.ob[q[0]]; }); } }
    delete acc._pp; delete acc._vb;
    if (zmA) pis('k/' + kdo, acc);
    return konec();
  }
  function radekC(R, k) { for (var i = 0; i < R.c.length; i++) if (R.c[i][0] === k) return R.c[i][1]; return null; }
  function lzeObl(Z, u, typ, x, y, o) { var s = strana(typ, o), ob = Z.ter.obdelnik(u); return x < ob.x0 || y < ob.y0 || x + s[0] - 1 > ob.x1 || y + s[1] - 1 > ob.y1 ? 'Tady ještě není vaše země. Roste s úrovní.' : null; }

  // ——— slučování dvou podob téhož řádku (když se zápisy potkají). Nezáleží na pořadí. ———
  function vetsi(a, b) { return JSON.stringify(a) >= JSON.stringify(b) ? a : b; }
  function maxi(a, b) { var o = kopie(a); for (var k in b || {}) if (!(o[k] >= b[k])) o[k] = b[k]; return o; }
  function nejv(a, b, f) { for (var i = 0; i < f.length; i++) { var p = a[f[i]], q = b[f[i]]; if (p === q) continue; if (p === undefined) return b; if (q === undefined) return a; return p > q ? a : b; } return a; }
  function pozdeji(a, b, k) { return (a[k] || 0) !== (b[k] || 0) ? ((a[k] || 0) > (b[k] || 0) ? a : b) : vetsi(a, b); }
  function slouc(klic, a, b) {
    if (!a) return b; if (!b) return a;
    switch (klic[0]) {
      case 'm': return (a.zal || 0) !== (b.zal || 0) ? (a.zal < b.zal ? a : b) : vetsi(a, b);
      case 'b':
        var ma = a.x === 1 && a.y === undefined, mb = b.x === 1 && b.y === undefined; if (ma || mb) return ma && mb ? pozdeji(a, b, 'c') : ma ? a : b;
        // nezávislé části: stavba (kdo zaplatil víc, pak novější), místo, dárek, štít, barva. V každé vyhrává jedna podoba celá.
        var o = kopie(a), kk; for (kk in b) if (o[kk] === undefined) o[kk] = b[kk];
        [['c', 'zm', 'u', 'uat', 't', 'pt', 'pkdy', 'ph', 'zk', 'cas', 'kdo'], ['pat', 'x', 'y', 'o', 'px', 'py', 'po'], ['rozb', 'dar'], ['jt', 'j'], ['bt', 'b']].forEach(function (f) { var w = nejv(a, b, f); f.forEach(function (q) { if (w[q] === undefined) delete o[q]; else o[q] = w[q]; }); });
        return o;
      case 'k':
        var r = { v: Math.max(a.v || 0, b.v || 0), u: Math.max(a.u || 0, b.u || 0), st: maxi(a.st, b.st), vb: kopie(a.vb), ob: maxi(a.ob, b.ob), pp: kopie(a.pp) }, k; if (a.um || b.um) r.um = Math.max(a.um || 1, b.um || 1);
        for (k in b.vb || {}) { var x = r.vb[k], y = b.vb[k]; if (!x || y[0] > x[0] || (y[0] === x[0] && y[1] > x[1])) r.vb[k] = y; }
        for (k in b.pp || {}) { var c = r.pp[k], d = b.pp[k]; if (!c || d.n > c.n || (d.n === c.n && (d.pt < c.pt || (d.pt === c.pt && vetsi(c, d) === d)))) r.pp[k] = d; }
        return r;
      case 'z': var zo = {}; [['n', 'at', 'od', 'cil', 'sam'], ['vat', 'veta']].forEach(function (f) { var w = nejv(a, b, f); f.forEach(function (q) { if (w[q] !== undefined) zo[q] = w[q]; }); }); return zo;
      case 'n': if (!a.pryc !== !b.pryc) return a.pryc ? a : b; return pozdeji(a, b, 'at');
      case 'u': var uo = kopie(pozdeji(a, b, 'videl')), uk; [a, b].forEach(function (q) { for (uk in q) if (uo[uk] === undefined) uo[uk] = q[uk]; }); if (a.cetl || b.cetl) uo.cetl = Math.max(a.cetl || 0, b.cetl || 0); return uo;
      case 'p': if (!a.od !== !b.od) return a.od ? b : a; // splnění má přednost před odložením
      // falls through
      case 's': return (a.at || 0) !== (b.at || 0) ? (a.at < b.at ? a : b) : vetsi(a, b);
      default: return pozdeji(a, b, 'at');
    }
  }

  M.sim = { stav: stav, akce: akce, lze: lze, navrhMista: navrhMista, lzeCestu: function (S, druh, x, y) { return lzeCestu(S, druh, x, y); }, slouc: slouc, cenaVylepseni: cenaVylep, hash: hash, denniDoba: denniDoba, casStavby: function (S, t) { return casStavby(S._.Z, t); }, penizeText: penizeText };
})(typeof globalThis !== 'undefined' ? globalThis : window);
;
/* 30_den.js */
/* Městečko – den obyvatel. Čistá funkce: kdo je kde, co dělá a proč (semínko obyvatele + den + čas + S).
 * Nic se neukládá, nic není náhodné: dva telefony vidí totéž. Popis rozhraní v ZIVOT.md. */
(function (G) {
  'use strict';
  var M = G.Mesto = G.Mesto || {};
  var N = 48, SLOT = 300, DEN = 86400, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];

  /* ================= texty =================
   * [m|z] = rod toho, o kom se mluví. {v} {do} {pred} {u} = místo v příslušném pádu, {jm} = jméno toho druhého v 1. pádě,
   * {kazdy} = „každé pondělí“, {Kazdy} totéž na začátku věty. Řádky: kod, = co dělá, > co dělá cestou, ? proč. Oddělovač vět „ / “.
   * Na začátku věty: @r jen ráno, @p jen po obědě, @v až k večeru. */
  function R(s) { if (s.indexOf('[') < 0) return [s, s]; var re = /\[([^\]|]*)\|([^\]]*)\]/g; return [s.replace(re, '$1'), s.replace(re, '$2')]; }
  var PADY = {};
  ('vuz:ve voze:k vozu:před vozem:u vozu|stan:ve stanu:ke stanu:před stanem:u stanu|srub:ve srubu:do srubu:před srubem:u srubu|chalupa:v chalupě:do chalupy:před chalupou:u chalupy|domek:v domku:do domku:před domkem:u domku|' +
   'rodinny_dum:v domě:do domu:před domem:u domu|radovka:v řadovce:do řadovky:před řadovkou:u řadovky|statek:na statku:na statek:před statkem:u statku|vila:ve vile:do vily:před vilou:u vily|bytovka:v bytovce:do bytovky:před bytovkou:u bytovky|' +
   'kolonial:v koloniálu:do koloniálu:před koloniálem:u koloniálu|policko:na políčku:na políčko:před políčkem:u políčka|pole:na poli:na pole:před polem:u pole|drevorubec:u dřevorubce:k dřevorubci:před dřevorubcem:u dřevorubce|vcelin:u včelína:ke včelínu:před včelínem:u včelína|' +
   'tesarna:v tesárně:do tesárny:před tesárnou:u tesárny|kovarna:v kovárně:do kovárny:před kovárnou:u kovárny|pekarna:v pekárně:do pekárny:před pekárnou:u pekárny|hospoda:v hospodě:do hospody:před hospodou:u hospody|kavarna:v kavárně:do kavárny:před kavárnou:u kavárny|' +
   'kvetinarstvi:v květinářství:do květinářství:před květinářstvím:u květinářství|sad:v sadu:do sadu:před sadem:u sadu|cukrarna:v cukrárně:do cukrárny:před cukrárnou:u cukrárny|latky:v látkách:do látek:před obchodem s látkami:u obchodu s látkami|' +
   'knihkupectvi:v knihkupectví:do knihkupectví:před knihkupectvím:u knihkupectví|mlyn:ve mlýně:do mlýna:před mlýnem:u mlýna|trziste:na tržišti:na tržiště:na tržišti:u tržiště|kino:v kině:do kina:před kinem:u kina|posta:na poště:na poštu:před poštou:u pošty|' +
   'skolka:ve školce:do školky:před školkou:u školky|ordinace:v ordinaci:do ordinace:před ordinací:u ordinace|skola:ve škole:do školy:před školou:u školy|knihovna:v knihovně:do knihovny:před knihovnou:u knihovny|hasici:ve zbrojnici:do zbrojnice:před zbrojnicí:u zbrojnice|' +
   'vodojem:ve vodojemu:k vodojemu:před vodojemem:u vodojemu|studna:u studny:ke studni:před studnou:u studny|nadrazi:na nádraží:na nádraží:před nádražím:u nádraží|detske_hriste:na hřišti:na hřiště:před hřištěm:u hřiště|psi_louka:na psí louce:na psí louku:před psí loukou:u psí louky|' +
   'hriste_basket:na basketu:na basket:před hřištěm:u basketbalového hřiště|hala:v hale:do haly:před halou:u haly|kostel:v kostele:do kostela:před kostelem:u kostela|radnice:na radnici:na radnici:před radnicí:u radnice|zamek:na zámku:na zámek:před zámkem:u zámku|' +
   'ohniste:u ohniště:k ohništi:před ohništěm:u ohniště|lavicka:na lavičce:na lavičku:před lavičkou:u lavičky|zahon:u záhonu:k záhonu:před záhonem:u záhonu|ker:u keře:ke keři:před keřem:u keře|lipa:pod lípou:pod lípu:před lípou:u lípy|lampa:pod lampou:k lampě:před lampou:u lampy|' +
   'briza:pod břízou:k bříze:před břízou:u břízy|smrk:pod smrkem:ke smrku:před smrkem:u smrku|jablon:pod jabloní:k jabloni:před jabloní:u jabloně|altan:v altánu:do altánu:před altánem:u altánu|kasna:u kašny:ke kašně:před kašnou:u kašny|molo:na molu:na molo:před molem:u mola|' +
   'kaplicka:u kapličky:ke kapličce:před kapličkou:u kapličky|@rybnik:u rybníka:k rybníku:před rybníkem:u rybníka|@louka:na louce:na louku:před loukou:u louky|@les:v lese:do lesa:před lesem:u lesa|@naves:na návsi:na náves:na návsi:u návsi|@zricenina:u zříceniny:ke zřícenině:před zříceninou:u zříceniny|@cesta:na cestě:na cestu:u cesty:u cesty|@stavba:na stavbě:na stavbu:před stavbou:u stavby')
    .split('|').forEach(function (r) { var a = r.split(':'); PADY[a[0]] = { v: a[1], do: a[2], pred: a[3], u: a[4] }; });
  var KAZDY = ['každou neděli', 'každé pondělí', 'každé úterý', 'každou středu', 'každý čtvrtek', 'každý pátek', 'každou sobotu'];

  var ZDROJ = `
spi
= Spí. / Spí a funí do polštáře. / Spí jako dudek. / Spí na levém boku. Pravý má volno. / Spí a zdá se [mu|jí] něco o koláčích.
? Je noc. I rohlíky musí nejdřív někdo vyspat. / Zítra je taky den. / Peřina vyhrála na body. / Noc je na spaní, říká celá ves a chrápe u toho.
spi_dyl
= Pořád spí. / Budík zvonil. Marně. / Spí dál a dělá, že není doma.
? Je volno. A postel to ví. / Večer se to protáhlo. / Snídaně počká, polštář ne.
vstava
= Vstává. Zatím jen levou nohou. / Hledá druhou ponožku. / Mžourá do zrcadla. / Vaří čaj a mlčí. / Snídá chleba s máslem.
? Ráno se nedá obejít. Zkoušelo to víc lidí. / Bez čaje se nemluví. / Den začal a nikoho se neptal.
doma
= Je doma. Něco tam šramotí. / Je doma a má otevřené okno. / Uklízí kuchyň. Kuchyň se brání. / Pere a zpívá si u toho. / Pije čaj u stolu. / Hledá brýle. Má je na čele. / Skládá prádlo na komínky.
> Jde domů. / Vrací se domů. / Míří domů, nejkratší cestou.
? Doma je doma. / Taky je potřeba si občas sednout. / @v Venku toho na dnešek bylo dost. / Něco se vaří a nesmí se to připálit.
obed_doma
= Obědvá doma. / Jí polívku a fouká do ní. / Dojídá včerejší guláš. / Loupe brambory. Oběd bude, až bude.
> Jde domů na oběd.
? Voní to až na ulici. / Kdo nejí, ten zlobí. / Polívka je základ. / Guláš je druhý den lepší. To ví každý.
vecere
= Večeří. / Večeří u okna a kouká ven. / Maže chleba k večeři. / Večeří a vypráví, co bylo.
> Jde domů na večeři.
? Večeře je v půl sedmé. Tedy skoro. / Kdo přijde pozdě, dostane jen řízek. Studený. / Den se má zakončit něčím teplým.
doma_vecer
= Čte si v posteli. / Hraje doma karty. / Poslouchá rádio. / Zašívá ponožku. / Luští křížovku. Tužkou, pro jistotu. / Počítá drobné ve sklenici.
> Jde domů.
? Venku už je šero a doma lampa. / Zítra se vstává. / Křížovka se sama nevyluští.
prace_uvnitr
= Pracuje {v}. / Je {v} a má plné ruce práce. / Pilně pracuje {v}. Aspoň to tak zvenku vypadá.
> Jde do práce {do}. / Spěchá {do}. / Míří {do}, svačinu má v ruce.
? Je pracovní den. / Práce se sama neudělá. Čeká se na to už dlouho. / {Kazdy} je tam nejvíc práce. / Kdo dělá, ten má odpoledne klid.
pe_vynasi
= Vynáší {pred} čerstvé pečivo. / Rovná rohlíky na pult. / Vyrovnává housky podle velikosti.
? Teplé se prodá samo. / Kdo přijde po deváté, na toho zbyde veka. / Voní to a to je nejlepší reklama.
rozvoz_pecivo
= Nese rohlíky {do}. / Nese tác s pečivem {do}. / Nese koláče {do} a ani jeden cestou nezmizel. Zatím.
? {Kazdy} je tam hlad. / Objednali tam dva tácy. Jeden snědli už minule. / Dokud jsou teplé. / Bez rohlíků by tam byla vzpoura.
rozvoz_bedna
= Nese bednu {do}. / Nese {do} čerstvou úrodu. / Táhne bednu {do}. Bedna je těžší než včera.
? Slíbil[|a] to na dnešek. / Mrkve letos dorostly do krásy. / {Kazdy} tam čekají na zeleninu. / Čerstvé je čerstvé.
rozvoz_drevo
= Nese polena {do}. / Nese dříví {do}. / Vleče klády {do} a hvízdá si.
? V kamnech už dohořívá. / Suché dřevo je poklad. / Bez dřeva nebude teplo ani střecha.
rozvoz_balik
= Nese balík {do}. / Nese {do} balík s mašlí. / Nese {do} něco křehkého. Nebo těžkého. Podle výrazu obojí.
? Přišlo to ranní poštou. / Je na tom napsáno „spěchá“. / Balík čekal už od včerejška.
rozvoz_dopisy
= Roznáší poštu {do}. / Nese dopis {do}. / Nese pohled {do}. Celý ho cestou nečte.
? Dopisy mají radši lidi než schránku. / Pohled od moře se musí doručit dřív, než vybledne. / {Kazdy} chodí nejvíc pohledů.
rozvoz_kvetiny
= Nese kytku {do}. / Nese květináč {do}. / Opatrně nese kytku {do}. Kytka nese statečně.
? Někdo tam má narozeniny. / Je potřeba to tam trochu rozkvést. / Kytka je lepší omluva než slova.
rozvoz_knihy
= Nese knížky {do}. / Nese {do} tři knížky a jednu si cestou čte.
? Detektivka se nesmí zdržet. Čeká se na vraha. / Půjčit, přečíst, vrátit. Teď je na řadě vrátit.
rozvoz_latka
= Nese látku {do}. / Nese {do} štůček látky.
? Budou z toho závěsy. Nebo sukně. Uvidí se. / Někomu se tam roztrhly záclony. Prý kočka.
zameta
= Zametá {pred}. / Zametá a prach mu nestačí uhýbat. / Zametá {pred} a pozoruje, kdo jde kolem.
? Čisto má být i tam, kam se nikdo nekouká. / Včera foukalo. / Koště nejlíp pracuje, když je co vidět. / Zametá se od dveří. Ke dveřím je to smůla.
vyloha
= Leští výlohu {u}. / Myje okno {u}. / Natírá rám výlohy.
? Přes špinavé sklo se špatně kupuje. / Někdo tam nechal otisk nosu. Ve výšce dítěte. / Aby bylo vidět dovnitř i ven.
truhlik
= Zalévá kytky {pred}. / Zalévá truhlíky {u}.
? Muškáty žízní dřív než lidi. / Dneska to pálí. / Kytka neřekne. Kytka zvadne.
vyklada
= Vykládá zboží {pred}. / Rovná bedýnky {pred}. / Skládá bedýnky do pyramidy. Druhý pokus.
? Přišla nová zásilka. / Co je venku, to se prodá dřív. / Pyramida je umění. Z jablek dvojnásob.
prestavka
= Má pauzu {pred}. / Pije kafe {pred}. / Chytá sluníčko {pred}.
? Pět minut pauzy je v pracovním řádu. Těch druhých pět ne. / I pec musí občas vychladnout. / Kafe se nesmí hnát.
seka
= Štípe dříví {u}. / Seká polena. Třísky lítají. / Rovná špalek a bere rozmach.
> Jde štípat dříví.
? Zima tu sice nikdy není, ale buřty se samy neopečou. / Hranice dříví je pýcha domu. / Kdo štípe, ten se zahřeje dvakrát.
rovna_drevo
= Rovná dříví do hranice. / Nosí polena pod střechu. / Skládá hranici. Rovně jako podle pravítka.
? Rozházené dříví je ostuda. / Pod střechou neprší. / Hranice má být hezká i zezadu.
kope
= Okopává {v}. / Okopává záhony. / Kope a narovnává si záda. / Kypří zem a mluví na žížaly.
> Jde s motykou {do}.
? Plevel nikdy nemá volno. / Zem má být nakypřená jako bábovka. / Kdo okopává, nemusí tolik zalévat.
pleje
= Pleje {v}. / Trhá plevel a přitom nadává jenom v duchu. / Sází sazenice. Jednu vedle druhé. / Hledá slimáky.
? Slimáci už zase něco chystají. / Sazenice potřebují pevnou ruku. / Mrkev nemá ráda sousedy.
zaleva_pole
= Zalévá {v}. / Nosí vodu na záhony.
? Bez vody z toho bude seno. / Ráno a večer, jinak se to spálí. / Zelí pije jako dub.
cesa
= Češe jablka {v}. / Natahuje se pro nejvyšší jablko. / Trhá hrušky. Každou druhou ochutná.
? Zralo to. Tak to zraje. / To nejlepší jablko visí vždycky nejvýš. / Dneska se sklízí.
stavi
= Pomáhá {v}. / Zatlouká hřebíky {v}. / Buší kladivem {v} a palec má zatím celý.
> Jde pomáhat {do}.
? Čím víc rukou, tím dřív střecha. / Slíbil[|a], že přidá ruku k dílu. / U stavby se vždycky dá přitlouct aspoň něco.
stavi_strecha
= Opravuje střechu {v}. / Přibíjí latě {v}. Zvysoka je lepší výhled.
? Střecha má být dřív než mraky. / Někdo na to lešení musel. A nebojí se výšek. Moc.
stavi_nosi
= Nosí prkna {do}. / Nosí trámky. Pokaždé jeden, zato s rozmyslem.
? Bez prken by tam stavěli jenom vzduch. / Mistr řekl „ještě dvě“. Před hodinou.
buli_dilna
= Buší kladivem {pred}. / Něco přibíjí. / Spravuje židli {pred}. / Zatlouká hřebík. Třetí. Ty dva se ohnuly.
? Co se dá spravit, to se nevyhazuje. / Je to skoro hotové. Už od pátku. / Zakázka spěchá a kladivo taky.
skola_uvnitr
= Sedí {v} a počítá, za jak dlouho zazvoní. / Čte nahlas a ukazuje si prstem. / Sedí {v} v lavici a kreslí si na okraj sešitu. / Hlásí se. Ví to! Asi. / Píše diktát. / Počítá příklady. Třetí vyšel dvakrát jinak. / Hledá na mapě potok za vsí. / Zpívá ve sboru. / Stojí u tabule a tabule mlčí. / Půjčuje gumu přes uličku.
> Jde {do}. / Šourá se {do}. / Běží {do}. Zvoní!
? Je školní den. / {Kazdy} jsou počty. / Zvoní až za chvíli. / Paní učitelka se dívá. / Kdo to umí, ten může jít na hřiště dřív. Prý.
skolka_uvnitr
= Hraje si {v}. / Staví {v} věž z kostek. Teď spadla. / Maluje {v} sluníčko. Zelené. / Hádá se {v} o bagr.
> Jde {do}. / Cupitá {do} za ruku. / Nese si {do} bačkůrky.
? Ve školce jsou kamarádi a bagr. / Dneska se maluje prstama. / Po obědě se spí. Prý.
uci
= Učí {v}. / Píše na tabuli {v}. / Zkouší {v} násobilku.
> Jde učit {do}.
? Děti se samy nenaučí. Dvojky taky ne. / Zvoní za chvíli. / Dneska je na řadě velká násobilka.
uci_skolka
= Čte dětem pohádku. / Zavazuje tkaničky. Třicáté. / Vyjednává mír o bagr. / Zpívá s dětmi a hraje na bubínek. / Hledá majitele jedné bačkůrky.
> Jde učit {do}.
? Děti už čekají u vrátek. / Bagr je jeden, dětí je víc. / Pohádka se musí dočíst. Princezna čeká.
zastup
= Jde v zástupu za učitelkou. / Jde ve dvojicích na procházku. / Jde v řadě a šlape kamarádovi na paty.
? {Kazdy} se chodí ven. / Na louce je lepší prvouka než v lavici. / Kdo jde poslední, ten zavírá svět.
vede_zastup
= Vede děti na procházku. / Jde v čele zástupu a počítá hlavy. / Vede děti ven. Sedm jich vyšlo, sedm se jich vrátí.
? Venku se učí nejlíp. / Děti potřebovaly vyvětrat. / Dneska se poznávají brouci.
zastup_pauza
= Zkoumá brouka. / Honí se s ostatními. / Sbírá kamínky do kapsy. / Ukazuje kamarádům žížalu.
? Paní učitelka řekla „chvilka volna“. / Brouk má šest nohou. Ověřuje se to. / Kapsy jsou od toho, aby byly plné.
hlida_deti
= Hlídá děti. / Počítá děti. Podruhé. / Odpovídá na otázku, proč je tráva zelená.
? Děti jsou rychlejší, než vypadají. / Bez dozoru by šly až k moři.
prestavka_skola
= Má velkou přestávku. / Skáče panáka před školou. / Vyměňuje svačinu. Salám za sýr.
? Zvonilo! / Deset minut slávy mezi dvěma hodinami.
honi
= Honí se {v}. / Běhá {v} dokolečka. / Hraje na babu. Má babu.
> Běží {do}. / Pádí {do}.
? Kdo stojí, má babu. / Nohy samy běžely. / Po škole se musí vyběhat všechno, co se sedělo.
pisek
= Staví hrad z písku. / Peče bábovky z písku. / Kope tunel na druhou stranu světa.
> Jde si hrát {do}.
? Bábovka drží jen z mokrého písku. / Hrad potřebuje příkop. / Bagr má dneska volno, tak rukama.
krida
= Kreslí křídou na zem. / Maluje křídou slunce. / Kreslí na zem draka. Má pět nohou.
? Náves je největší papír na světě. / Do deště to vydrží. / Drak hlídá, aby nikdo nešlápl vedle.
micek
= Hraje si s míčem. / Kope si do míče. / Hází míč na zeď a zeď ho vrací.
? Míč nerad leží. / Do oken se netrefuje. Snad. / Zeď je spolehlivý spoluhráč.
brouci
= Pozoruje brouky. / Počítá mravence. Zatím dvě stě. / Čeká, co udělá šnek.
? Šnek má prý dneska závod. / Mravenci staví větší město než my. / Takhle zblízka to nikdo nezná.
basket
= Hraje basket. / Střílí na koš. / Trénuje dvojtakt {v}. / Bere si trestný hod.
> Jde si zaházet na koš.
? Poslední koš rozhoduje. Vždycky. / Ruka se musí udržovat. / Včera to o fous nespadlo.
vyzvedava
= Vyzvedává dítě {v}. / Hledá {v} druhou bačkůrku.
> Jde pro dítě {do}.
? Ve školce už je po svačině. / Bačkůrka se našla v pytli s kostkami. Loni taky.
ukoly
= Dělá úkoly. / Píše úkol a okusuje tužku. / Počítá příklady na prstech. Prsty dochází.
> Jde domů psát úkoly.
? Zítra se vybírají sešity. / Čím dřív začne, tím dřív půjde ven.
odpocinek
= Spí po obědě. / Odpočívá doma. / Má šlofíka. Oficiálně jen zavřené oči.
> Jde si domů po obědě lehnout.
? Oběd se musí uležet. / Dvacet minut. Nebo do čtyř.
kafe_doma
= Pije kafe {pred}. / Stojí {pred} s hrnkem a kouká, co je nového. / Dopíjí čaj {pred}.
? @r Ráno se má pít venku. / Odsud je vidět až na náves. / Hrnek hřeje a sousedi zdraví.
nakup
= Nakupuje {v}. / Vybírá {v}. Už pěkně dlouho. / Platí {v} drobnými.
> Jde nakoupit {do}. / Jde {do} s taškou. / Má seznam a míří {do}.
? Došlo mléko. / Doma zbyla půlka cibule. / Seznam má tři položky. Koupí jich sedm. / {Kazdy} bývá čerstvé zboží.
nakup_pecivo
= Kupuje rohlíky. / Vybírá si koláč. Těžká volba. / Stojí ve frontě na rohlíky.
> Jde pro rohlíky.
? Bez rohlíků není snídaně. / Kdo přijde dřív, ten křupe. / Koláč je taky pečivo.
domu_s_nakupem
= Nese nákup domů. / Jde domů s plnou taškou. / Nese domů rohlíky. O jeden míň, než koupil[|a].
? Taška je těžká, ale voní. / Zmrzlina nepočká.
vyklad
= Kouká do výkladu {u}. / Prohlíží si výlohu {u}. / Čte cedulku na dveřích {u}.
> Jde se podívat {do}.
? Koukat se smí zadarmo. / Třeba tam někoho shánějí. / Ve výloze je dneska něco nového. / Vybírá si. Zatím očima.
hleda_praci
= Sedí na lavičce s kufříkem. / Čte si inzeráty. / Sedí a promýšlí velkou budoucnost.
> Jde se poohlédnout po práci.
? Práce se najde. Jen se ještě nepředstavila. / Dneska to vypadá nadějně. / V kufříku je svačina a velký plán.
pta_se
= Ptá se {v} na práci. / Zkouší štěstí {v}.
> Jde se zeptat na práci {do}.
? Za zeptání nic nedá. / Slyšel[|a], že se tam bude nabírat. / Má šikovné ruce a dobrou náladu.
pomaha_sousedum
= Pomáhá sousedům {u}. / Přiložil[|a] ruku k dílu {u}.
? Kdo má čas, ten má i kamarády. / Dostane za to buchtu. Možná dvě.
sedi
= Sedí {v}. / Sedí {v} a nikam nespěchá. / Sedí {v} a kouká po lidech. / Odpočívá {v}.
> Jde si sednout {do}.
? Nohy si to zasloužily. / Lavička drží záda i náladu. / Odsud je vidět všechno důležité. / Slunce svítí přesně sem.
komentuje
= Sedí {v} a komentuje dění. / Sedí {v} a vrtí hlavou.
> Jde na své místo {do}.
? Někdo na to dohlédnout musí. / Všechno je tu dobře. Skoro. A o tom skoro je potřeba mluvit.
dremota
= Podřimuje {v}. / Klimbá {v}. Oficiálně přemýšlí.
> Jde si odpočinout {do}.
? @p Po obědě ztěžkla víčka. / Jen na chvilku. Na dlouhou chvilku.
cte
= Čte si {v}. / Čte si {v} a neví o světě. / Čte detektivku. Podezírá zahradníka. / Čte básničky a pohybuje rty. / Čte a otáčí stránky nosem. Ruce drží koláč.
> Jde si číst {do}.
? Zbývá posledních sto stran. / Ještě kapitolu. / Venku je lepší světlo než doma. / Teď nejde přestat. Našli rukavici. / Knížka se musí v pátek vrátit.
u_vody
= Sedí {u} a kouká na vodu. / Pozoruje hladinu. Hladina pozoruje zpátky. / Poslouchá žáby.
> Jde se projít {do}.
? U vody se dobře mlčí. / Je tu klid. A ten se nikde nekupuje. / Voda všechno srovná.
kachny
= Krmí kachny. / Hází kachnám zrní. / Domlouvá kačerovi, ať se nestrká.
> Jde nakrmit kachny.
? Kachny už čekají. A kývou se nedočkavostí. / Ta malá vzadu se k ničemu nedostane. / Zrní, ne rohlíky. Kachna není popelnice.
ryby
= Chytá ryby. / Rybaří a mlčí. / Hlídá splávek. / Rybaří. Bota už se chytla, ryba zatím ne.
> Jde na ryby.
? Ta velká tam pořád je. / Ticho je půlka úlovku. / {Kazdy} prý berou. Říkala to ryba.
zapad
= Kouká na západ slunce. / Čeká na první hvězdu.
> Jde na západ slunce {do}.
? Dneska bude oranžový. / Zadarmo a každý den jiný. / Takové nebe se nesmí nechat bez dozoru.
piknik
= Má piknik {v}. / Sedí na dece a krájí koláč. / Leží na dece a hádá mraky.
> Jde na piknik.
? Venku chutná i suchý rohlík. / Deka, koláč, mravenci. Všechno, co má být. / Ten mrak vypadá jako husa.
houby
= Hledá houby. / Prohrabuje mech. / Kouká pod smrčky.
> Jde na houby. Košík schovává za záda.
? Kde rostou, neřekne. / Po ránu jsou nejkrásnější. / Voní to tu mechem a tajemstvím.
prochazka
= Prochází se {u}. / Je na procházce. / Prohlíží si, co je nového.
> Jde se projít {do}. / Courá se {do}.
? Doktor říkal pohyb. Neříkal kam. / @p Oběd se musí rozchodit. / Ves se musí občas obejít, jestli tu ještě je.
beh
= Protahuje se {u}. / Cvičí {u}. / Vydýchává se {u}.
> Běhá. Tohle je třetí kolečko. / Běží {do} a zdraví za běhu.
? Kdo nemá v nohách, má v koláčích. / Včera to bylo o půl minuty horší. / Tělo si nestěžuje. Jen píchá v boku.
venci
= Venčí psa {u}. / Čeká, až pes dočte noviny na patníku. / Hází psovi klacek.
> Venčí psa. / Jde se psem. Vlastně pes jde s [ním|ní].
? Pes to říkal už dvakrát. / Bez procházky by okousal botu. / Pes má schůzky, které se nedají odložit.
psi_louka
= Nechává psa vyběhat {v}. / Hází míček {v}. Pes ho nosí. Někdy.
> Jde se psem {do}.
? Má tu kamarády. Tedy pes. / Kdo se vyběhá, ten v noci neštěká.
zahrada
= Zalévá zahrádku. / Zalévá rajčata a povídá jim novinky. / Zalévá záhonek {pred}.
? Rajčata mají ráda společnost. / Včera nepršelo a dneska taky ne. / Zelená je lepší než žlutá.
zahrada_pleje
= Pleje záhonek {pred}. / Sází kytky {pred}. / Trhá pampelišky. Pampelišky vyhrávají.
? Mezi mrkví nemá co dělat nic, co není mrkev. / Sousedům to kvete víc. To se musí napravit.
plot
= Natírá plot. / Natírá plot nabílo. / Maluje plot a trochu i trávu.
? Plot je vizitka. / Barva zbyla ještě od okenic. / Starý nátěr se loupal na všechny strany.
kutilstvi
= Opravuje dvířka {u}. / Něco spravuje {pred}. / Přibíjí poličku. Drží. Zatím.
? Vrzalo to. Teď to vrzá jinak. / Z toho bude držák na držák. / Návod se našel až potom.
pradlo
= Věší prádlo. / Nosí prádlo na slunce. / Sklízí prádlo. Dvě ponožky chybí.
? Fouká akorát. / Prádlo voní sluncem jenom dnes.
maluje_obraz
= Maluje obraz {u}. / Maluje {u} krajinu. Kachna nechce držet.
> Jde malovat {do}.
? Je tu krásné světlo. / Rybník sedí modelem zadarmo. / Obraz bude do kuchyně. Nebo na půdu.
harmonika
= Hraje na harmoniku {v}. / Hraje {v} písničku o rybníku. / Hraje a noha si podupává sama.
> Jde hrát {do}.
? Bez muziky je ticho moc slyšet. / Dneska se bude zpívat. / Umí sedm písniček. Tu osmou skládá.
posloucha
= Poslouchá harmoniku. / Zpívá se do harmoniky. Falešně, zato nahlas.
? Kdo zpívá, nezlobí. / Tuhle znají všichni. Aspoň refrén.
hospoda
= Sedí {v}. / Dal[|a] si {v} limonádu. / Řeší {v} světové dění. / Hraje {v} karty.
> Jde {do}. / Jde na jedno {do}. Možná na dvě.
? Dneska mají svíčkovou. / {Kazdy} se tam hrají karty. / Kdo nepřijde, o tom se mluví. / Chtěl[|a] jen na chvilku.
hospoda_venku
= Sedí {pred} na čerstvém vzduchu. / Pije limonádu {pred}.
> Jde {do}.
? Venku chutná líp. / Uvnitř už není místo a tady je výhled.
kafe
= Pije kafe {v}. / Dal[|a] si {v} věneček. / Sedí {v} u okna.
> Jde na kafe {do}.
? Kafe je důvod sám o sobě. / Věneček byl poslední. Byl. / Sousedka tam prý viděla nový dort.
knihovna
= Vybírá si knížky {v}. / Šeptá {v}.
> Jde {do} vrátit knížky. Včas!
? Vyšel další díl. / Doma už je přečteno všechno, i návod k troubě.
kino
= Sedí {v}. / Kouká {v} na film a chroupe.
> Jde {do}.
? Dávají veselohru. / Zadní řada byla ještě volná.
kostel
= Je {v}. / Poslouchá varhany {v}.
> Jde {do}.
? Je neděle. / Varhany hrají do kroku celé vsi.
obed_hospoda
= Obědvá {v}. / Dává si {v} polední menu.
> Jde na oběd {do}.
? Mají knedlíky. Víc není co řešit. / V poledne se jí. Na tom stojí svět.
obed_venku
= Svačí {v}. / Jí chleba s vajíčkem {v}. / Rozbaluje svačinu {v}. Sýrová.
> Jde si sníst svačinu {do}.
? Na sluníčku chutná líp. / Svačina z domova je nejlepší. / Pod stromem je jídelna s výhledem.
navsteva
= Je na návštěvě {v}. / Sedí {v} na návštěvě a chválí bábovku.
> Jde na návštěvu. Koho najde: {jm}. / Nese buchtu. Dostane ji {jm}.
? Slíbená návštěva se neodkládá. / Mají se co ptát. A co odpovídat. / Buchta je na jednoho moc.
navsteva_nikdo
= Klepe a nikdo neotvírá. / Nechává buchtu na prahu a píše lístek.
> Jde na návštěvu. Snad bude doma {jm}.
? Nikdo není doma. Buchta počká, kočka snad taky. / Minuli se. To se na vsi stává dvakrát denně.
okukuje
= Okukuje novou stavbu. / Prohlíží si, co tu přibylo. / Obchází to kolem dokola a pokyvuje.
> Jde se podívat, co je nového.
? Včera tu ještě nic nebylo. / Celá ves o tom mluví. / Musí to vidět na vlastní oči.
okukuje_stavbu
= Dohlíží na stavbu. / Kouká, jak se staví. / Radí stavbařům. Neptali se.
> Jde se podívat {do}.
? Cizí práce je krásná podívaná. / Jestli to bude rovné, to se musí hlídat od začátku.
sen
= Raduje se {u}. / Prohlíží si to a usmívá se od ucha k uchu. / Zkouší, jestli je to opravdové.
> Jde {do}. Skoro běží!
? Tohle si přál[|a] a teď to tu stojí! / Sny se tu plní. A dá se na ně sáhnout. / Celou noc se na to těšil[|a].
slavnost
= Slaví {v}. / Tancuje {v}. / Tleská muzice {v}. / Dojídá třetí koláč. Je přece slavnost.
> Jde na slavnost. / Spěchá na slavnost. Koláče dojdou první.
? Dneska se slaví! / Lampiony svítí a nohy samy tancují. / Slavnost je jednou za čas. Koláč kdykoli.
ohen
= Sedí u ohně. / Opéká buřt. / Sedí u ohně a hřeje si ruce. / Vypráví u ohně, jak to bylo.
> Jde k ohni.
? U ohně jsou všichni sousedi. / Buřt se opéká pomalu. Kdo spěchá, jí uhlí. / Oheň umí poslouchat.
snidane_ohen
= Snídá u ohně. / Vaří čaj v kotlíku. / Míchá kaši v kotlíku.
> Jde k ohni na snídani.
? Kotlík je zatím jediná kuchyň. / Kaše pro všechny. Kdo míchá, ochutnává.
obed_ohen
= Obědvá s ostatními u ohně. / Jí z kotlíku. Fazole. Zase.
> Jde k ohni na oběd.
? Fazole jsou k obědu, k večeři i k smíchu. / Jeden kotlík, spousta lžic.
voda
= Nabírá vodu {u}. / Nosí vodu {u}.
> Jde pro vodu {do}.
? Bez vody nebude čaj. / Kbelík je poloprázdný. Tedy byl plný, než se šlo. / Voda se sama nepřinese.
tabor
= Napíná stan. / Rovná kolíky u stanu. / Vybaluje truhlu. / Spravuje kolo u vozu.
? Po cestě se povolilo úplně všechno. / Truhla má dno. Kdesi. / Kdo má pořádek v táboře, najde i lžíci.
vyhlizi
= Vyhlíží, kudy povede cesta. / Krokuje louku a počítá nahlas. / Kouká na zříceninu a přemýšlí.
> Jde se rozhlédnout {do}.
? Jednou tu bude náves. Zatím je tu krtek. / Tady by stála pekárna. Aspoň podle vůně v hlavě. / Dobrá ves se nejdřív vychodí nohama.
nalozi
= Nakládá {u}. / Přerovnává bedny {u}.
? Vozem se to odveze za chvíli. Naložit trvá hodinu. / Těžké dolů, vajíčka nahoru.
ponocny
= Obchází ves s lucernou. / Kontroluje, jestli všichni spí. Spí. / Volá, že odbila další hodina. Potichu, ať nikoho nevzbudí. / Zdraví ježka.
> Obchází ves s lucernou.
? Někdo na tu tmu dohlédnout musí. / Dneska má službu a termosku. / V noci je ves větší. Aspoň podle nohou.
prvni_noc
= Sedí u ohně a nemůže tomu uvěřit. / Přikládá na oheň a kouká kolem. / Poslouchá sovu a počítá hvězdy. / Plánuje, kde bude stát první dům.
> Jde k ohni.
? První noc na novém místě. Kdo by spal! / Vůz dojel, spát se bude potom. / Tolik hvězd na jedné hromadě ještě nikdo neviděl.
dlouho_vzhuru
= Sedí u ohně a dolévá čaj. / Ještě nespí. Prý jen chvilku. / Povídá o tom, jak to bylo tenkrát.
> Jde ještě na chvilku k ohni.
? V noci se povídá nejlíp. / Zítra to bude bolet. Dneska ne. / Oheň ještě nechce spát.
vlak
= Vyhlíží vlak. / Mává na vlak. Vlak zatím nejede.
> Jde {do}.
? Vlak má zpoždění už od rána. Tradice. / Někdo má přijet. Prý v klobouku.
hadice
= Zkouší hadici {pred}. / Leští stříkačku {pred}.
? Připravenost je polovina hašení. / Voda teče. Zkouška se povedla, kalhoty ne.
vyhlaska
= Přibíjí vyhlášku {pred}. / Vyvěšuje oznámení {pred}.
? Aby všichni věděli. A kdo ne, tomu to řeknou v hospodě. / Vyhláška číslo tři: zdravit se.
pacient
= Jde s kufříkem za pacientem. / Je na návštěvě u pacienta.
? Někdo kýchl třikrát za sebou. / Čaj, postel, vtip. Osvědčená léčba.
mouka
= Nese pytel mouky {do}. / Vleče mouku {do}. Mouku má až za ušima.
? Bez mouky nebudou rohlíky. / Mlelo se od rána.
vcely
= Stará se o včely. / Povídá si se včelami. / Okuřuje úl.
? Včely mají dneska dobrou náladu. / Med nespěchá. Spěchá jenom ten, koho honí.
kocka
= Drbe kočku. / Domlouvá kočce. Kočka to zvažuje.
? Kočka si [ho|ji] vybrala. / Kočka přede a svět může počkat.
hvezdy
= Kouká na hvězdy. / Počítá hvězdy. Zase od začátku.
> Jde se podívat na hvězdy.
? Dneska je jasno. / Velký vůz svítí. Drncat nemusí.
ceka
= Čeká. {jm} má asi zpoždění. / Rozhlíží se.
? Domluva byla jasná. Skoro.
hovor
= Povídá si. Naslouchá {jm}. / Drbe a {jm} přikyvuje. / Směje se. {jm} to prý umí podat. / Probírá novinky. Druhý hlas: {jm}.
> Má domluvený sraz. Čeká {jm}. / Jde si popovídat. Bude tam {jm}.
? Domluvili se už ráno přes plot. / Novinky se nesmí nechat vychladnout. / Znají se a pořád je o čem mluvit. / Měli se jen pozdravit. To bylo před chvílí.
s_rodinou
= Je venku s rodinou. / Drží se rodiny. / Je s rodinou a chce zmrzlinu.
> Jde s rodinou ven. / Jde ven. Rodina udává tempo.
? Dneska jsou všichni spolu. / Rodinný výlet. Nikdo neutekl. / Společně se jde dýl, ale veseleji.
ve_dvou
= Je venku ve dvou. / Drží se za ruce. / Mlčí ve dvou. To umí jen někdo.
> Jde na procházku ve dvou.
? Nádobí počká. / Večer je hezčí, když je na něj víc očí. / Chodí spolu tudy pořád. Pořád je to hezké.
hlida_vnouce
= Hlídá drobotinu. / Je ven s drobotinou.
? Rodiče jsou v práci a písek volá.
`;
  var TX = {};
  (function () {
    var k = null; ZDROJ.split('\n').forEach(function (r) {
      if (!(r = r.trim())) return; var z = r[0];
      if (z === '=' || z === '>' || z === '?') TX[k][z] = r.slice(1).split(' / ').map(function (q) { return R(q.trim()); }); else TX[k = r] = { '=': [] };
    });
  })();
  var VHOD = { r: [240, 630], p: [735, 960], v: [900, 1440] };
  function vyberVetu(L, h, z, m) { var i, k, n = 0, t; for (i = 0; i < L.length; i++) { t = L[(h + i) % L.length][z]; if (t.charAt(0) !== '@') return t; k = VHOD[t.charAt(1)]; if (m >= k[0] && m < k[1]) return t.slice(3); } return L[0][z].replace(/^@. /, ''); }
  var JDE = 'Jde {do}. / Míří {do}. / Vydal[|a] se {do}.'.split(' / ').map(R);

  // co se dělá uvnitř, podle budovy: věty | důvody
  var UVNITR = {}; `
pekarna = Hněte těsto. / Plete vánočku ze šesti pramenů. / Hlídá pec. / Sype mák, většinou na rohlíky. / Tvaruje housky, jednu jako druhou. ? Těsto nečeká. / Pec je rozpálená a fronta za dveřmi taky. / Kdo peče, ten nesmí nakukovat. Splaskne to.
cukrarna = Zdobí dort. / Plní větrníky. / Šlehá smetanu. / Maluje na dort růžičku. Třetí je nejhezčí. ? Někdo zítra slaví. / Větrník bez krému je jenom vítr. / Ochutnávat se musí. Kvůli kvalitě.
kavarna = Vaří kafe. / Krájí bábovku na stejné díly. / Leští hrníčky. / Kreslí do pěny srdíčko. Vyšla brambora. ? Dvě kafe a jeden zákusek ke stolu u okna. / Pěna drží jen chvilku. / Bez kafe by se tu neprobudil nikdo.
kolonial = Váží mouku. / Rovná plechovky podle abecedy. / Počítá drobné. / Hledá pod pultem tu poslední cibuli. ? Je tu fronta až ke dveřím. / Zákazník chce to, co je úplně nahoře. / Inventura. Slovo, u kterého i myši ztichnou.
kvetinarstvi = Váže kytici. / Odstřihává stonky. / Povídá si s fikusem. / Aranžuje karafiáty. ? Někdo zapomněl na výročí. / Růže spěchají, kaktus ne. / Mašle drží až na třetí pokus.
knihkupectvi = Rovná knížky do polic. / Balí knížku do papíru. / Radí s výběrem. / Čte si za pultem a tváří se, že počítá. ? Přišly novinky. / Detektivky se srovnávají podle počtu mrtvol. / Dobrá knížka se nesmí nechat bez dozoru.
latky = Stříhá látku. / Měří metr po metru. / Rovná štůsky podle barev. / Hledá knoflík, který se zakutálel. ? Dvakrát měř, jednou stříhej. / Zákaznice chce modrou. Ale jinou modrou. / Hedvábí utíká, len drží.
hospoda = Točí limonádu. / Krájí knedlíky nití. / Nosí talíře. / Míchá svíčkovou omáčku. / Leští sklenice a poslouchá. ? Dva guláše ke stolu číslo tři. / Omáčka se nesmí opustit ani na minutu. / Kdo stojí za pultem, ví všechno první.
kino = Prodává lístky. / Převíjí film. / Hledá v sále ztracenou rukavici. / Praží kukuřici. ? Večer je vyprodáno. / Hlavní hrdina je zatím pozpátku. / Ve čtvrté řadě vrže sedačka.
mlyn = Sype zrno. / Plní pytle moukou. / Poslouchá, jak kolo klape. ? Mlýn mele pomalu a rád. / Pekárna čeká na mouku. / Když to klape, je to dobře. Když ne, je ticho.
statek = Dojí krávu. / Sbírá vajíčka. / Přehazuje seno. / Domlouvá koze. ? Kráva má svůj jízdní řád. / Koza tvrdí, že to nebyla ona. / Vajíčka se schovala. Slepice taky.
ordinace = Poslouchá srdce. Bije. / Předepisuje čaj. / Lepí náplast s medvídkem. / Luští vlastní písmo. ? Čekárna je plná historek. / Někdo si zvrtl kotník o houbu. / Náplast s medvídkem pomáhá i dospělým.
posta = Razítkuje. / Třídí dopisy. / Olizuje známky. / Váží balík, který chrastí. ? Přišla ranní várka. / Pohled od moře musel počkat, až uschne. / Kulaté razítko je základ pořádku.
knihovna = Razítkuje výpůjčky. / Šeptá „pšššt“. / Hledá knížku, která tu určitě byla. / Lepí hřbet pohádkám. ? Někdo založil stránku rohlíkem. / Ticho se samo neudělá. / Pohádky se ohmatají nejrychleji.
hasici = Leští přilbu. / Motá hadici do ruličky. / Kontroluje žebřík. Vrže předpisově. ? Připravenost je polovina hašení. / V sobotu je soutěž. / Kočka na stromě může zavolat kdykoli.
vodojem = Hlídá tlak. / Kontroluje ventily. / Zapisuje, kolik je vody. Hodně. ? Bez vody by nebyl čaj ani sprcha. / Ručička nesmí do červeného. Ani do modrého. Tam je hezky.
nadrazi = Prodává jízdenky. / Hlásí zpoždění. / Hledá v jízdním řádu. / Natahuje nádražní hodiny. ? Vlak přijede. Otázka je kam. / Zpoždění se musí hlásit včas. / Někdo si zapomněl deštník. Už sedmý.
kostel = Ladí varhany. / Rovná lavice. / Natahuje věžní hodiny. ? Čtvrtá píšťala shora chraptí. / Zvon si bez hodin neporadí. / V neděli má být plno.
radnice = Razítkuje. / Hledá správné razítko. / Zapisuje do kroniky. / Vyřizuje stížnost na kohouta. ? Bez razítka to neplatí. / Kronika nepočká, sousedi si pamatují každý něco jiného. / Kohout se k věci odmítl vyjádřit.
zamek = Provází po zámku. / Oprašuje brnění. / Hledá klíč od třinácté komnaty. / Leští kliky. ? Skupina čeká u brány. / Brnění rezaví smutkem, když se s ním nemluví. / Komnat je dvanáct. Zatím.
hala = Pumpuje míče. / Leští palubovku. / Zkouší časomíru. ? Večer se hraje. / Palubovka musí vrzat správně. / Koš je tři pět. Ověřuje se to pokaždé.
tesarna = Hobluje prkno. / Řeže trám. / Měří. A pak ještě jednou. ? Dvakrát měř, jednou řež. / Voní to tu pilinami. / Srub na druhém konci louky čeká na trám.
kovarna = Buší do rozžhavené podkovy. / Rozdmýchává výheň. / Kove pant. ? Železo se musí kout, dokud je žhavé. / Kůň si objednal nové boty. / Vrátka bez pantu jsou jenom prkno.`.trim().split('\n').forEach(function (r) { var a = r.split(' = '), b = a[1].split(' ? '); UVNITR[a[0]] = { '=': b[0].split(' / ').map(R), '?': b[1].split(' / ').map(R) }; });
  var NAKUP = {}; `
kvetinarstvi = Vybírá kytku. / Čichá ke všem růžím po řadě. / Kupuje sazenice. ? Někdo má dneska svátek. Určitě. / Kytka na stole je půl uklizeného pokoje. / Muškát z okna zmizel. Podezřelá je koza.
cukrarna = Vybírá dort. / Kouká na větrníky a větrníky koukají zpátky. / Kupuje věneček. A ještě jeden. ? Dieta začíná zítra. / Odpoledne přijde návštěva. / Věneček není hřích. Dva taky ne.
knihkupectvi = Listuje knížkou. / Čte poslední stránku. To se nemá! / Kupuje detektivku. ? Jenom se podívá. Říká to pokaždé. / Je potřeba dárek. A taky něco pro sebe.
latky = Hladí samet. / Vybírá látku na závěsy. / Kupuje knoflíky. ? Závěsy sežrala móda. Nebo kočka. / Na záplatu stačí kousek. Odnese metr.
posta = Posílá balík. / Lepí známku. / Ptá se, jestli něco nepřišlo. ? Teta slaví sedmdesát. / Pohled musí odejít dneska. / Čeká na dopis. Tváří se, že ne.`.trim().split('\n').forEach(function (r) { var a = r.split(' = '), b = a[1].split(' ? '); NAKUP[a[0]] = { '=': b[0].split(' / ').map(R), '?': b[1].split(' / ').map(R) }; });
  var DOMA_TABOR = { '=': 'Vyklepává deku. / Rovná věci v truhle. / Zašívá díru v plátně. / Hledá lžíci. Má ji v kapse. / Píše dopis domů: „Je tu hezky.“ / Suší ponožky na provázku.'.split(' / ').map(R), '?': 'I tábor potřebuje uklidit. / Domov je tam, kde máš hrnek. / Až tu bude dům, bude to jednou historka.'.split(' / ').map(R) };
  // krátké rozhovory do bublin: první mluví A, pak se střídají. Štítek: o = kdokoli, d = děti, s = aspoň jeden starší, 1 = první doba, v = večer, p = jeden má psa, r = práce
  var ROZHOVORY = `
o Už jsi to slyšel<|a>? ~ Ne. Povídej! ~ Já taky ne. Proto se ptám.
o Dneska je krásně. ~ Podezřele krásně. ~ Tak budu nervózní za tebe.
o Jak se vede? ~ Dobře. A ty? ~ Taky. Hotovo, jsme probraní.
o Ty jsi pekl<|a> bábovku! ~ Jak to víš? ~ Máš mouku až za uchem.
o Půjčíš mi žebřík? ~ Ještě mi nevrátili ten minulý. ~ To jsem byl[|a] já.
o Slyším, že chrápeš. ~ Kdo to říkal? ~ Celá ulice. Chrápeš sborově.
o Kam jdeš? ~ Nikam. ~ Tak to mám stejnou cestu.
o Viděl<|a> jsi tu štiku? ~ Takhle velkou? ~ Větší! ~ Včera byla menší.
o Kočka mi snědla řízek. ~ A co ty? ~ Já to, co zbylo. Petrželku.
o Mám nové boty. ~ Vržou. ~ To je radost. Ty jsou ze zdejší radosti.
o Pamatuješ na loňské léto? ~ To bylo taky takhle. ~ No jo. Pořád léto.
o Co bude k obědu? ~ Polívka. ~ A potom? ~ Druhý talíř.
o Rajčata mi zčervenala! ~ Cos jim řekl<|a>? ~ Pravdu.
o Neviděl<|a> jsi moje brýle? ~ Máš je na nose. ~ Tak proto tak dobře vidím!
o Prý se bude stavět. ~ A co? ~ To se právě neví. Proto je to zajímavé.
o Dal[|a] bych si koláč. ~ Já taky. ~ Tak jdeme na dva. ~ Na čtyři.
o Spal<|a> jsi dobře? ~ Moc. Ale krátce. ~ Já dlouze, ale špatně. Vyměníme?
o Sluší ti to! ~ To dělá klobouk. ~ Žádný nemáš. ~ Tak to jsem já.
o Nerad[|a] drbu, ale… ~ Ale? ~ Ale poslouchej!
o Tu lípu bych objal[|a]. ~ Tak do toho. ~ Až se nebude nikdo dívat.
o Kolik je hodin? ~ Akorát. ~ To je dost. Musím letět.
o Zase nám rostou cukety. ~ Já žádnou nechci! ~ Už ti leží za dveřmi.
o Slepice neposlouchají. ~ A co jim říkáš? ~ Prosím.
o Musíme někdy zajít na kafe. ~ To říkáme tři roky. ~ Vidíš, jak to letí.
o Koupil[|a] jsem si budík. ~ A budí tě? ~ Sousedy.
o Voní to tu. ~ To jsem já. Od koláčů. ~ Tak ještě chvíli stůj.
o Ty máš ale zahrádku! ~ To je plevel. ~ Ale jak pěkný!
o Učím se hvízdat. ~ A jde to? ~ Pes odešel. Asi jo.
o Zapomněl[|a] jsem, co jsem chtěl[|a]. ~ Tak to nebylo důležité. ~ Bylo to pro tebe. ~ Vzpomínej!
o Kdo to tu tak hezky zametl? ~ Vítr. ~ A na tu druhou stranu? ~ Taky vítr. Líný.
o Prý bude zase hezky. ~ A co s tím uděláme? ~ Nic. To je na tom to hezké.
o Mám pro tebe radu. ~ Dobrou? ~ Zadarmo. ~ Tak to spíš ne.
o Řekni něco hezkého. ~ Oběd. ~ To bylo krásné.
s Bolí mě koleno. ~ Bude pršet? ~ Ne. Bude bolet.
s Za nás tu byla jen louka. ~ A krtek. ~ Toho krtka jsem znal[|a].
s Dřív byly rohlíky větší. ~ Ty jsi byl<|a> menší. ~ Hm. Na tom něco je.
s Kolik ti vlastně je? ~ Osmnáct. A nějaké drobné. ~ Drobných máš na tašku.
s Ještě pořád spolu mlčíme rádi. ~ Hm. ~ Přesně.
s Vnuk mi ukázal, jak se to dělá. ~ A už to umíš? ~ Vnuk ano.
v Už se šeří. ~ To dělá večer. ~ Ten to dělá každý den.
v Slyšíš ty žáby? ~ To je kamarád od vedle. ~ Zpívá čím dál líp.
v Nebe je dneska nízko. ~ Skoro na dosah. ~ Tak se nedotýkej. Je čerstvě natřené.
v Půjdeš už domů? ~ Za chvilku. ~ To jsi říkal<|a> v osm.
v Svítí ti doma světlo. ~ To svítí kočka. ~ Kočka? ~ Umí vypínač.
d Hraješ na babu? ~ Jo! ~ Tak máš babu! ~ To neplatí!
d Můj táta je nejsilnější. ~ Můj má žebřík. ~ Tak jo. Plichta.
d [Našel|Našla] jsem žížalu. ~ Ukaž! ~ Teď mám dvě. ~ Fuj! Půjč mi jednu.
d Co je za rybníkem? ~ Moře. ~ A za ním? ~ Babička.
d Až budu velk[ý|á], budu drak. ~ A já hasič. ~ Tak to budeme mít práci.
d Umíš počítat do sta? ~ Umím. Začni ty. ~ Jedna… sto!
d Pes mi snědl úkol. ~ Nemáš psa. ~ Právě. Už utekl.
d Vyměníš svačinu? ~ Co máš? ~ Salám. ~ Já kapustu. ~ Tak ne.
d Vsadím se, že doběhnu k lípě. ~ A zpátky? ~ To už je jiná sázka.
d Tahle louže je moje. ~ A tahle? ~ Taky. Jsem bohat[ý|á].
p Kouše? ~ Jenom řízky. ~ Tak to máme společné.
p Jak se jmenuje? ~ Kdy? Když poslouchá, nebo když ne?
p To je ale krásný pes! ~ Slyšel jsi, Alíku? ~ On rozumí? ~ Pochvale ano.
r Jak v práci? ~ Kulaté. ~ To jsi v pekárně? ~ Ne. Od rána se točím dokola.
r Dneska mi to nejde od ruky. ~ A od nohy? ~ Ta šla na oběd.
r Už mám hotovo! ~ Všechno? ~ Pauzu.
r Šéf říkal, ať přidáme. ~ Do kafe? ~ Taky.
1 Kde bude stát tvůj dům? ~ Tady. ~ Tady je mraveniště. ~ Tak o kousek vedle.
1 Včera jsem slyšel[|a] vlka! ~ To kručelo mně. ~ Tak ti přidám kaši.
1 Už mám postavenou zeď. ~ A ty ostatní tři? ~ Ty mám v hlavě.
1 Chybí mi postel. ~ A co ti nechybí? ~ Výhled. Ten je ohromný.
1 Kolik jsme ujeli? ~ Hodně. ~ A kolik zbývá? ~ Nic. Jsme doma.
1 Fazole? ~ Fazole. ~ A zítra? ~ Překvapení. S fazolemi.
1 [Našel|Našla] jsem dobrou studánku. ~ Kde? ~ [Šel|Šla] jsem za žábou.
1 Jednou tu bude kavárna. ~ A co do té doby? ~ Kotlík a představivost.
1 Bojíš se tu v noci? ~ Trochu. Sova má přísný hlas. ~ Pozdravím ji od tebe.
1 Vůz vrže. ~ Vzpomíná na cestu. ~ Já taky. Hlavně vzadu.
`;
  var ROZ = {}; ZDROJ = null;
  ROZHOVORY.split('\n').forEach(function (r) { r = r.trim(); if (r) (ROZ[r[0]] = ROZ[r[0]] || []).push(r.slice(2).split(' ~ ').map(function (t) { var a = R(t), k = /<([^>|]*)\|([^>]*)>/g; return a.map(function (q) { return [q.replace(k, '$1'), q.replace(k, '$2')]; }); })); }); ROZHOVORY = null; // [rod mluvčího][rod osloveného]

  /* ================= náhoda a čas ================= */
  function hash(s) { var h = 2166136261, i; for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return mix(h); }
  function mix(h) { h = Math.imul(h ^ (h >>> 16), 0x85ebca6b); h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35); return (h ^ (h >>> 16)) >>> 0; }
  function hh(a, b, c) { return mix(Math.imul(a, 0x9e3779b1) ^ Math.imul((b | 0) + 0x5bd1, 0x27d4eb2f) ^ Math.imul((c | 0) + 0x1b87, 0x165667b1)); }
  function r1(a, b, c) { return hh(a, b, c) / 4294967296; }
  function mez(a, b, c) { return a < b ? b : a > c ? c : a; }
  function porId(a, b) { return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }
  // český čas → {den, s (sekunda dne), t0 (ms začátku dne), tyd (0 = neděle)}
  var casPam = { od: 1, do: 0, posun: 0 };
  function cas(now) {
    if (!(now >= casPam.od && now < casPam.do)) { // letní čas se mění nejvýš jednou za hodinu
      var o = Math.floor(now / 36e5) * 36e5, r = new Date(now).getUTCFullYear(), posl = function (m) { var x = new Date(Date.UTC(r, m + 1, 0, 1)); return x.getTime() - x.getUTCDay() * 864e5; };
      casPam = { od: o, do: o + 36e5, posun: now >= posl(2) && now < posl(9) ? 2 : 1 };
    }
    var l = now / 1000 + casPam.posun * 3600, D = Math.floor(l / DEN); return { den: D, s: l - D * DEN, t0: (D * DEN - casPam.posun * 3600) * 1000, tyd: tyden(D) };
  }
  function tyden(D) { return ((D + 4) % 7 + 7) % 7; }

  /* ================= město jako mapa ================= */
  var VENKU = { lavicka: 1, altan: 1, kasna: 1, lipa: 1, jablon: 1, briza: 1, smrk: 1, zahon: 1, ker: 1, lampa: 1, kaplicka: 1, molo: 1, ohniste: 1, detske_hriste: 1, hriste_basket: 1, psi_louka: 1, pole: 1, policko: 1, sad: 1, trziste: 1, studna: 1, vcelin: 1 };
  // sem se dá vejít i venku (hřiště, pole, tržiště…)
  var OTV = { trziste: 1, sad: 1, pole: 1, policko: 1, hriste_basket: 1, detske_hriste: 1, psi_louka: 1, altan: 1, molo: 1, lavicka: 1, ohniste: 1, kasna: 1, zahon: 1 };
  var terVnuceny = null;
  function Svet(S, sig) {
    var W = this, i, x, y; W.sig = sig; W.ter = M.teren && S.seme != null ? M.teren.gen(S.seme) : terVnuceny || (M.teren ? M.teren.gen(7) : null);
    W.doba = S.doba || 4; W.kryt = new Int16Array(N * N); W.cesta = new Uint8Array(N * N); W.cena = new Uint8Array(N * N); W.dist = new Map(); W.trasy = new Map(); W.mista = {}; W.b = new Map();
    W.budovy = S.budovy.slice().sort(porId).map(function (b) { return { id: b.id, t: b.t, x: b.x, y: b.y, w: b.w, h: b.h, o: b.o ? 1 : 0, hotovo: !!b.hotovo, stav: b.stav, konec: b.konec || 0, kdo: b.kdo, H: hash(b.id), prace: (b.prace || []).slice().sort(), prest: b.stav === 'prestavuje' }; });
    S.cesty.forEach(function (t, k) { var q = k.indexOf('.'), a = +k.slice(0, q), b = +k.slice(q + 1); if (a >= 0 && b >= 0 && a < N && b < N) W.cesta[b * N + a] = t === 'pesina' ? 3 : t === 'dlazba' ? 2 : 1; });
    W.budovy.forEach(function (b, n) { W.b.set(b.id, b); for (var j = b.y; j < b.y + b.h; j++) for (var i = b.x; i < b.x + b.w; i++) if (i >= 0 && j >= 0 && i < N && j < N) W.kryt[j * N + i] = n + 1; });
    if (S.zricenina) { var z = S.zricenina; for (y = z.y; y < z.y + z.h; y++) for (x = z.x; x < z.x + z.w; x++) if (!W.kryt[y * N + x]) W.kryt[y * N + x] = -1; W.zric = { id: '@zricenina', t: '@zricenina', x: z.x, y: z.y, w: z.w, h: z.h, o: 0, hotovo: true, H: 77, prace: [] }; }
    for (y = 0; y < N; y++) for (x = 0; x < N; x++) {
      i = y * N + x; var t = W.ter ? W.ter.typ(x, y) : 'trava', c = W.cesta[i] ? 2 : t === 'les' ? 9 : t === 'pole' ? 8 : 5;
      if (!W.cesta[i] && (t === 'voda' || t === 'potok')) c = 0; if (W.kryt[i]) { c = 0; var kb = W.kryt[i] > 0 && W.budovy[W.kryt[i] - 1]; if (kb && kb.t === 'molo' && kb.hotovo) c = 3; }
      W.cena[i] = c;
    }
    W.plochy(); if (W.zric) W.dvere(W.zric);
    W.budovy.forEach(function (b) { W.dvere(b); if (!b.vch) return; if (b.hotovo) (W.mista[b.t] = W.mista[b.t] || []).push(b); else if (b.stav !== 'sbirka') (W.mista['@stavba'] = W.mista['@stavba'] || []).push(b); });
    W.priroda(); W.lide(S); W.dny = {}; W.srazy = new Map();
    W.nove = W.budovy.filter(function (b) { return b.hotovo && b.vch && b.konec && b.kdo !== 'obec' && T_(b.t).druh !== 'ozdoby'; });
    W.zal = S.zal || 0; W.slavi = S.slavi && S.slavi.do ? { od: S.slavi.od, do: S.slavi.do } : null;
  }
  function T_(t) { return M.data && M.data.T && M.data.T[t] || {}; }
  var Wp = Svet.prototype;
  // souvislá plocha, po které se dá dojít (ostrůvky za vodou nebo v obklíčení nejsou cíl)
  Wp.plochy = function () {
    var W = this, k = W.komp = new Uint16Array(N * N), n = 0, nej = 0, nv = 0, i;
    for (i = 0; i < N * N; i++) if (W.cena[i] && !k[i]) { n++; var f = [i], c = 0; k[i] = n; while (f.length) { var p = f.pop(), x = p % N, y = (p / N) | 0; c += W.cesta[p] ? 4 : 1; for (var s = 0; s < 4; s++) { var a = x + DX[s], b = y + DY[s]; if (a >= 0 && b >= 0 && a < N && b < N && W.cena[b * N + a] && !k[b * N + a]) { k[b * N + a] = n; f.push(b * N + a); } } } if (c > nv) { nv = c; nej = n; } }
    W.hlavni = nej;
  };
  Wp.jde = function (x, y) { return x >= 0 && y >= 0 && x < N && y < N && this.cena[y * N + x] > 0 && this.komp[y * N + x] === this.hlavni; };
  // bod v půdorysu: u podél průčelí, v do hloubky (záporné = venku před průčelím)
  function bod(b, u, v) { return b.o ? { x: b.x + b.w - v, y: b.y + u } : { x: b.x + u, y: b.y + b.h - v }; }
  function celem(b) { return b.o ? 0 : 1; }
  Wp.dvere = function (b) {
    var W = this, f = b.f = b.o ? b.h : b.w, k = [], i, m = (f - 1) / 2, L = [], q; b.hl = b.o ? b.w : b.h;
    for (i = 0; i < f; i++) L.push(i); L.sort(function (p, q) { return Math.abs(p - m) - Math.abs(q - m) || p - q; });
    L.forEach(function (u) { q = bod(b, u + 0.5, -0.5); k.push([Math.floor(q.x), Math.floor(q.y), bod(b, mez(f / 2, u + 0.2, u + 0.8), 0.04), 0]); });
    // náhradní východ bokem nebo dozadu
    for (i = 0; i < b.h; i++) k.push([b.x + b.w, b.y + i, { x: b.x + b.w - 0.04, y: b.y + i + 0.5 }, 1]); for (i = 0; i < b.w; i++) k.push([b.x + i, b.y + b.h, { x: b.x + i + 0.5, y: b.y + b.h - 0.04 }, 1]);
    for (i = 0; i < b.w; i++) k.push([b.x + i, b.y - 1, { x: b.x + i + 0.5, y: b.y + 0.04 }, 2]); for (i = 0; i < b.h; i++) k.push([b.x - 1, b.y + i, { x: b.x + 0.04, y: b.y + i + 0.5 }, 2]);
    b.vch = null; for (i = 0; i < k.length; i++) if (W.jde(k[i][0], k[i][1])) { b.vch = { x: k[i][2].x, y: k[i][2].y, p: k[i][1] * N + k[i][0], bok: k[i][3], s: celem(b), dv: 1 }; break; }
  };
  Wp.priroda = function () {
    var W = this, x, y, s, g = W.ter; W.breh = []; W.louky = []; W.lesy = []; W.nav = []; W.krize = [];
    for (y = 1; y < N - 1; y++) for (x = 1; x < N - 1; x++) {
      if (!W.jde(x, y)) continue; var i = y * N + x, ces = W.cesta[i], t = g ? g.typ(x, y) : 'trava', q = { x: x, y: y, p: i, id: 'p' + i, H: hh(i, 5) };
      if (g) for (s = 0; s < 2; s++) if (g.typ(x + DX[s], y + DY[s]) === 'voda' && !W.kryt[(y + DY[s]) * N + x + DX[s]]) { q.s = s; W.breh.push(q); break; }
      if (ces) { if (x >= 17 && x <= 30 && y >= 17 && y <= 30) W.krize.push(q); continue; }
      var volno = 0; for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) if (W.cena[(y + b) * N + x + a] && !W.cesta[(y + b) * N + x + a]) volno++;
      if (t === 'les') { if (volno > 5) W.lesy.push(q); } else if (t !== 'pole') { if (volno >= 6) W.louky.push(q); if (x >= 21 && x <= 26 && y >= 21 && y <= 26 && q.s === undefined) W.nav.push(q); }
    }
  };

  /* ---------- hledání cesty: mapa vzdáleností k cíli, 8 směrů po trávě, 4 po cestě ---------- */
  var fronta = []; for (var fi = 0; fi < 64; fi++) fronta.push([]);
  Wp.mapa = function (cil) {
    var W = this, d = W.dist.get(cil); if (d) { W.dist.delete(cil); W.dist.set(cil, d); return d; }
    if (W.dist.size > 160) { var k0 = W.dist.keys().next().value; d = W.dist.get(k0); W.dist.delete(k0); } else d = new Uint16Array(N * N);
    d.fill(65535); d[cil] = 0; var c = W.cena, z = W.cesta, zb = 1, v = 0, i; for (i = 0; i < 64; i++) fronta[i].length = 0; fronta[0].push(cil);
    while (zb > 0 && v < 60000) {
      var F = fronta[v & 63]; for (i = 0; i < F.length; i++) {
        var p = F[i]; zb--; if (d[p] !== v) continue; var x = p % N, y = (p / N) | 0;
        for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
          if (!a && !b) continue; var nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; var q = ny * N + nx, cq = c[q]; if (!cq) continue; var cn;
          if (a && b) { if (z[p] || z[q] || !c[y * N + nx] || !c[ny * N + x]) continue; cn = krok(cq + c[p], 1); } else cn = krok(cq + c[p], 0);
          var nd = v + cn; if (nd < d[q]) { d[q] = nd; fronta[nd & 63].push(q); zb++; }
        }
      }
      F.length = 0; v++;
    }
    W.dist.set(cil, d); return d;
  };
  function krok(c, uhlopr) { return (c * (uhlopr ? 7 : 5) / 6 + 0.5) | 0; }
  Wp.dlazdice = function (z, cil) { // seznam dlaždic z → cil
    var W = this, d = W.mapa(cil), r = [z], p = z, ms = -1, kr = 0; if (d[z] === 65535) return null;
    while (p !== cil && kr++ < 400) {
      var x = p % N, y = (p / N) | 0, nej = -1, nd = 1e9, na = 0;
      for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) {
        if (!a && !b) continue; var nx = x + a, ny = y + b; if (nx < 0 || ny < 0 || nx >= N || ny >= N) continue; var q = ny * N + nx; if (d[q] >= d[p]) continue;
        if (a && b && (W.cesta[p] || W.cesta[q] || !W.cena[y * N + nx] || !W.cena[ny * N + x])) continue;
        var u = (a + 1) * 3 + b + 1, h = d[q] + krok(W.cena[q] + W.cena[p], a && b) + (u === ms ? -0.7 : 0); if (h < nd) { nd = h; nej = q; na = u; }
      }
      if (nej < 0) return null; ms = na; p = nej; r.push(p);
    }
    return p === cil ? r : null;
  };
  // hladká trasa z místa na místo, po pravé krajnici, v zatáčkách oblouk → {b:[x,y…], d:[ujeto…], len}
  Wp.trasa = function (od, kam, bok) {
    if (od.p < 0 || kam.p < 0) return null; var W = this, bk = Math.round(bok * 40), klic = (od.p * 2304 + kam.p) * 32 + bk, T = W.trasy.get(klic), i; bok = bk / 40;
    if (T === undefined) {
      var q = od.p === kam.p ? [od.p] : W.dlazdice(od.p, kam.p); T = null;
      if (q) {
        T = []; var n = q.length; for (i = 0; i < n; i++) {
          var x = q[i] % N + 0.5, y = ((q[i] / N) | 0) + 0.5, ax = 0, ay = 0, bx = 0, by = 0; if (i) { ax = x - q[i - 1] % N - 0.5; ay = y - ((q[i - 1] / N) | 0) - 0.5; } if (i < n - 1) { bx = q[i + 1] % N + 0.5 - x; by = ((q[i + 1] / N) | 0) + 0.5 - y; }
          if (!i) { ax = bx; ay = by; } if (i === n - 1) { bx = ax; by = ay; }
          var c = W.cesta[q[i]], u = c === 1 || c === 2 ? bok : c === 3 ? bok * 0.35 : (bok - 0.34) * 1.6, px = -ay - by, py = ax + bx, pl = Math.sqrt(px * px + py * py) || 1, roh = (ax !== bx || ay !== by) && !(ax && ay) && !(bx && by);
          var kk = roh ? 1 : 1 / pl; T.push([mez(x + px * u * kk, x - 0.42, x + 0.42), mez(y + py * u * kk, y - 0.42, y + 0.42)]);
        }
      }
      if (W.trasy.size > 900) { var it = W.trasy.keys(); for (i = 0; i < 200; i++) W.trasy.delete(it.next().value); }
      W.trasy.set(klic, T);
    }
    if (!T) return null; var B = [[od.x, od.y]], pv = od.pres || [], kv = kam.pres || [], z = 0, k = T.length; for (i = pv.length - 1; i >= 0; i--) B.push(pv[i]);
    if (od.p === kam.p) { if (!(od.dv && kam.dv && (od.x !== kam.x || od.y !== kam.y))) z = k; } else { if (!od.dv && k > 1) z = 1; if (!kam.dv && k - z > 1) k--; }
    for (i = z; i < k; i++) B.push(T[i]); for (i = 0; i < kv.length; i++) B.push(kv[i]); B.push([kam.x, kam.y]); return hladka(B);
  };
  function hladka(B) {
    var o = [B[0][0], B[0][1]], i, n = B.length;
    for (i = 1; i < n - 1; i++) {
      var a = B[i - 1], b = B[i], c = B[i + 1], ux = a[0] - b[0], uy = a[1] - b[1], vx = c[0] - b[0], vy = c[1] - b[1], ul = Math.sqrt(ux * ux + uy * uy), vl = Math.sqrt(vx * vx + vy * vy); if (ul < 0.01 || vl < 0.01) continue;
      if ((ux * vx + uy * vy) / ul / vl < -0.995) continue; var r = Math.min(0.24, ul * 0.45, vl * 0.45), x0 = b[0] + ux / ul * r, y0 = b[1] + uy / ul * r, x2 = b[0] + vx / vl * r, y2 = b[1] + vy / vl * r;
      o.push(x0, y0, (x0 + x2) / 4 + b[0] / 2, (y0 + y2) / 4 + b[1] / 2, x2, y2);
    }
    o.push(B[n - 1][0], B[n - 1][1]); return drah(o);
  }
  function drah(o) { var n = o.length / 2, b = new Float32Array(o), d = new Float32Array(n), i; for (i = 1; i < n; i++) { var x = b[i * 2] - b[i * 2 - 2], y = b[i * 2 + 1] - b[i * 2 - 1]; d[i] = d[i - 1] + Math.sqrt(x * x + y * y); } return { b: b, d: d, len: d[n - 1] }; }
  function naTrase(t, u, ven) { // poloha po ujetí u; směr obrázku podle převažující osy
    var d = t.d, n = d.length, i = ven.i | 0; if (i >= n - 1 || d[i] > u) i = 0; while (i < n - 2 && d[i + 1] <= u) i++; ven.i = i; var l = d[i + 1] - d[i], k = l > 0 ? mez((u - d[i]) / l, 0, 1) : 1, b = t.b, x0 = b[i * 2], y0 = b[i * 2 + 1], dx = b[i * 2 + 2] - x0, dy = b[i * 2 + 3] - y0;
    ven.x = x0 + dx * k; ven.y = y0 + dy * k; if (l > 0.001) { var ax = Math.abs(dx), ay = Math.abs(dy); ven.s = ax >= ay * 0.98 ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); } return ven;
  }

  /* ================= lidé ================= */
  var SPOLECNOST = { brucoun: 0.35, optimista: 0.8, zvedavec: 0.95, kutil: 0.45, zahradkar: 0.45, labuznik: 0.7, sportovec: 0.6, ospalec: 0.35, punctickar: 0.4, romantik: 0.35, sprymar: 0.9, setrilek: 0.5, knihomol: 0.25, houbar: 0.35, vedator: 0.4, muzikant: 0.75, stydlin: 0.12, vypravec: 0.95 }, POVAHY = Object.keys(SPOLECNOST);
  var VSTAVA = { houbar: -55, sportovec: -45, zahradkar: -30, punctickar: -20, ospalec: 75, knihomol: 25, muzikant: 40, romantik: 20 }, CHODI = { ospalec: -20, sportovec: -35, romantik: 35, muzikant: 45, sprymar: 30, vypravec: 40, labuznik: 20, knihomol: 30, houbar: -40 };
  var kmeny = null, kmenyT = null;
  function kmen(p) { if (!kmeny || kmenyT !== M.texty) { kmenyT = M.texty; kmeny = {}; ((M.texty && M.texty.jmena || {}).prijmeni || []).forEach(function (a, i) { kmeny[a[0]] = kmeny[a[0]] || 'p' + i; kmeny[a[1]] = kmeny[a[1]] || 'p' + i; }); } return kmeny[p] || p || ''; }
  Wp.lide = function (S) {
    var W = this, pv = M.texty && M.texty.povahy || [], sny = {}; (S.splnena || []).forEach(function (p) { if (S.now - p.at < 20 * 36e5) sny[p.kdo] = p.t; }); (S.prani || []).forEach(function (p) { if (p.hotovo) sny[p.kdo] = p.cil && p.cil.t; });
    W.L = new Map(); W.rodiny = {}; W.seznam = S.obyvatele.slice().sort(porId).map(function (o, n) {
      var h = hash(o.id), pov = pv[o.povaha] ? pv[o.povaha].id : POVAHY[(o.povaha == null ? h : o.povaha) % 18], vek = o.vek == null ? 30 : o.vek;
      var P = { n: n, id: o.id, h: h, o: o, dum: W.b.get(o.dum) || null, prace: o.prace ? W.b.get(o.prace) || null : null, skola: o.skola ? W.b.get(o.skola) || null : null, vek: vek, sk: vek < 6 ? 'predskolak' : vek < 16 ? 'dite' : vek < 65 ? 'dospely' : 'senior', pov: pov, spol: SPOLECNOST[pov] == null ? 0.5 : SPOLECNOST[pov], zena: o.zena ? 1 : 0, pes: o.pes | 0, smutny: (o.nalada == null ? 70 : o.nalada) < 45, jmeno: o.jmeno, sen: sny[o.id] || null, bok: 0.29 + r1(h, 3) * 0.11, prog: {}, vol: new Map(), sc: null };
      P.dite = vek < 16; if (!P.dum || !P.dum.vch) P.zavren = 1; if (P.prace && (!P.prace.vch || !P.prace.hotovo)) P.prace = null; if (P.skola && (!P.skola.vch || !P.skola.hotovo)) P.skola = null;
      P.v = (P.sk === 'senior' ? 0.31 : vek < 6 ? 0.40 : P.dite ? 0.56 : 0.48) * (pov === 'sportovec' ? 1.16 : pov === 'ospalec' ? 0.86 : pov === 'romantik' ? 0.92 : 1) * (0.93 + r1(h, 4) * 0.16);
      W.L.set(o.id, P); P.rod = (o.dum || '-') + '|' + kmen(o.prijmeni); (W.rodiny[P.rod] = W.rodiny[P.rod] || []).push(P); return P;
    });
    Object.keys(W.rodiny).forEach(function (k) {
      var F = W.rodiny[k], H = hash(k), dosp = F.filter(function (p) { return !p.dite; }), deti = F.filter(function (p) { return p.dite; });
      F.forEach(function (p) { p.rodina = F; p.rh = H; p.deti = deti; p.dosp = dosp; p.par = null; }); var a = dosp[0], b = dosp[1]; if (a && b && a.zena !== b.zena && Math.abs(a.vek - b.vek) < 18) { a.par = b; b.par = a; }
    });
    W.seznam.forEach(function (p) { if (p.dum) (p.dum.lidi = p.dum.lidi || []).push(p); if (p.prace) p.pi = Math.max(0, p.prace.prace.length ? p.prace.prace.indexOf(p.id) : p.h % 4); if (p.skola) { (p.skola.zaci = p.skola.zaci || []).push(p); p.zi = p.skola.zaci.length; } });
  };
  // přátelství: souměrné, ze semínek obou a z toho, jak blízko k sobě mají
  Wp.pratele = function (P) {
    if (P.prat) return P.prat; var W = this, r = [], L = W.seznam, i, a = P.dum;
    for (i = 0; i < L.length; i++) {
      var Q = L[i]; if (Q === P || Q.rod === P.rod || Q.dite !== P.dite || (P.dite && Math.abs(Q.vek - P.vek) > 5)) continue;
      var s = r1(Math.min(P.h, Q.h) ^ Math.imul(Math.max(P.h, Q.h), 31), 9), b = Q.dum; if (a && b) { var d = Math.abs(a.x - b.x) + Math.abs(a.y - b.y); s += d < 5 ? 0.42 : d < 10 ? 0.2 : 0; } if (P.prace && P.prace === Q.prace) s += 0.35; if (P.skola && P.skola === Q.skola) s += 0.3; if (P.sk === Q.sk) s += 0.05; if (L.length < 12) s += 0.5;
      if (s > 0.98) r.push([s, Q]);
    }
    r.sort(function (x, y) { return y[0] - x[0] || x[1].n - y[1].n; }); return P.prat = r.slice(0, 7).map(function (e) { return e[1]; });
  };

  /* ---------- kdo co umí nakreslit (činnosti podle těla ze 46_postavy.js) ---------- */
  function mn(s) { var o = {}; s.split(' ').forEach(function (k) { o[k] = 1; }); return o; }
  var UMI = { stipe: mn('muz statny zena_k'), kope: mn('muz statny zena zena_k vysoka dedecek'), dribluje: mn('muz statny zena_k kluk holka'), rybari: mn('muz statny zena_k kluk dedecek'), busi: mn('muz statny zena_k dedecek'), maluje: mn('muz statny zena zena_k vysoka'), harm: mn('muz statny zena zena_k dedecek'), drep: mn('muz statny zena zena_k vysoka kluk holka batole'), nese: mn('muz statny zena zena_k vysoka'), tac: mn('muz statny zena vysoka'), mic: mn('kluk holka batole') };
  function vzhledO(W, P) {
    if (P.vz && P.vzM === M.postavy) return P.vz; P.vzM = M.postavy;
    if (M.postavy && M.postavy.vzhled) return P.vz = M.postavy.vzhled({ id: P.id, zena: P.zena, vek: P.vek, povolani: P.o.povolani, prijmeni: P.o.prijmeni, doba: W.doba });
    return P.vz = { telo: P.vek < 4 ? 'batole' : P.dite ? (P.zena ? 'holka' : 'kluk') : P.vek >= 65 ? (P.zena ? 'babicka' : 'dedecek') : P.zena ? ['zena', 'zena_k', 'vysoka'][P.h % 3] : ['muz', 'statny'][P.h % 2] };
  }
  function umi(W, P, a) { return !UMI[a] || !!UMI[a][vzhledO(W, P).telo]; }

  /* ================= denní program: bloky po pěti minutách ================= */
  var OTEVR = { pekarna: [5.5, 13], cukrarna: [8, 16.5], kavarna: [8, 17], hospoda: [10.5, 20], kino: [14, 21], trziste: [6, 14], posta: [7.5, 15.5], statek: [6, 15], pole: [6.5, 14.5], sad: [7, 15], policko: [6.5, 14.5], skola: [7.25, 14.5], skolka: [6.75, 16.25], kostel: [8, 15], nadrazi: [6, 16], mlyn: [6.5, 15], drevorubec: [7, 15], vcelin: [8, 14.5] }, OVIKENDU = mn('hospoda kavarna cukrarna kino statek hala zamek nadrazi kostel pekarna');
  function q5(m) { return Math.round(m / 5) * 5; }
  function kratsi(q) { return !q.prace || (OTEVR[q.prace.t] || [0, 16])[1] <= 17; } // stihne děti ze školky
  // blok: a, b (minuty dne), d (druh), c = jedna věc na celý blok, v = má čas na kamarády
  // noční sovy: kdo večer vydrží přes půlnoc (v osadě častěji, u ohně se povídá dlouho)
  Wp.sova = function (P, D) { if (P.dite || P.zavren || P.sk === 'senior') return 0; var z = OTEVR[P.prace && P.prace.t]; if (z && z[0] < 7) return 0; return r1(P.h, D, 90) < (this.doba === 1 ? 0.45 : /muzikant|romantik|vypravec|sprymar|knihomol/.test(P.pov) ? 0.3 : 0.06) ? q5(25 + r1(P.h, D, 91) * (this.doba === 1 ? 110 : 60)) : 0; };
  // ponocný: každou noc jiný dospělý
  Wp.ponocny = function (D) { var W = this, k = 'pn' + D, nej = null, ns = -1; if (W.dny[k] !== undefined) return W.dny[k]; if (W.seznam.length >= 4) W.seznam.forEach(function (p) { if (p.sk !== 'dospely' || p.zavren || (p.prace && (OTEVR[p.prace.t] || [9])[0] < 7)) return; var s = r1(p.h, D, 92); if (s > ns) { ns = s; nej = p; } }); return W.dny[k] = nej; };
  Wp.program = function (P, D) {
    var pr = P.prog[D]; if (pr) return pr; for (var k in P.prog) if (Math.abs(k - D) > 1) delete P.prog[k];
    pr = []; P.prog[D] = pr; var W = this, H = hh(P.h, D), r = function (k) { return r1(H, k); }, tyd = tyden(D), vik = tyd === 0 || tyd === 6, os = r1(P.h, 11) * 2 - 1, i;
    var vst = q5(mez(390 + (VSTAVA[P.pov] || 0) + os * 25 + (r(1) - 0.5) * 20 + (vik ? 60 : 0) + (P.dite ? 25 : 0), 285, 560)), spa = q5(mez((P.vek < 6 ? 1185 : P.dite ? 1250 : P.sk === 'senior' ? 1285 : 1335) + (P.dite ? 0 : (CHODI[P.pov] || 0)) + os * 20 + (r(2) - 0.5) * 25 + (vik && !P.dite ? 30 : 0), 1170, 1430));
    var t = 0; function az(b, d, x) { b = q5(b); if (!(b > t)) return; var o = { a: t, b: b, d: d }; for (var k in x || {}) o[k] = x[k]; pr.push(o); t = b; }
    function volno(b, d, x) { x = x || {}; x.v = 1; az(b, d || 'volno', x); }
    if (P.zavren) { az(vst, 'spi', { c: 1 }); az(t + 25, 'vstava', { c: 1 }); az(720, 'ranodoma'); az(760, 'obed_doma', { c: 1 }); az(1110, 'ranodoma'); az(1140, 'vecere', { c: 1 }); az(spa, 'doma_vecer', { c: 1 }); az(1440, 'spi', { c: 1 }); return pr; }
    var osada = W.doba === 1 && !!W.mista.ohniste, rodic = P.dosp[0], prac = P.prace, smena = prac && (OTEVR[prac.t] || [7.5 + (prac.H % 3) * 0.5, 15.5 + (prac.H % 4) * 0.25]), volnoDnes = vik && (!prac || !OVIKENDU[prac.t] || (P.pi + D) % 2);
    if (prac && volnoDnes) prac = null; if (prac && smena[0] * 60 < vst + 25) vst = q5(smena[0] * 60 - 35);
    // vycházka třídy: učitel a všechny děti ve stejnou dobu
    var sk = P.skola || (P.prace && P.pi === 0 && T_(P.prace.t).deti ? P.prace : null), vych = null; if (sk && !vik && sk.zaci && sk.zaci.length > 1) { if (sk.uci === undefined) { sk.uci = null; for (i = 0; i < W.seznam.length; i++) if (W.seznam[i].prace === sk && W.seznam[i].pi === 0) sk.uci = W.seznam[i]; } if (sk.uci) { var za = q5(565 + (hh(sk.H, D) % 16) * 5); vych = { a: za, b: za + 30, ved: sk.uci }; } }
    var vyzv = P.dosp.filter(kratsi)[0] || null, skolkac = P.deti.filter(function (d) { return d.vek < 6 && d.skola && d.skola.t === 'skolka'; })[0], hlidac = P.dosp.filter(function (q) { return !q.prace; })[0] || null;
    // rodinný výlet o víkendu: jde celá domácnost za prvním dospělým
    var jdou = vik && P.rodina.length > 1 && rodic && r1(P.rh, D, 5) < 0.75 && !(rodic.prace && OVIKENDU[rodic.prace.t]), v1 = jdou ? [q5(600 + r1(P.rh, D, 6) * 40), q5(700 + r1(P.rh, D, 7) * 30)] : null, v2 = jdou && r1(P.rh, D, 8) < 0.6 ? [890, q5(985 + r1(P.rh, D, 9) * 40)] : null;
    function rodinne(x) { if (!x || t > x[0]) return; volno(x[0], P.dite ? 'deti' : 'doma_prace'); if (P === rodic) az(x[1], 'rodinne'); else if (P.dite || P.par === rodic || r(12) < 0.6) az(x[1], 'stin', { za: rodic, i: P.rodina.indexOf(P) - 1, ker: 's_rodinou' }); }

    var vcera = W.sova(P, D - 1), pn = W.ponocny(D - 1) === P; if (pn) az(240, 'ponocny'); else if (vcera) { az(vcera, 'sova', { c: 1 }); vst = Math.max(vst, q5(vcera + 340)); } if (pn) vst = Math.max(vst, 480); if (W.sova(P, D) || W.ponocny(D) === P) spa = 1435;
    az(vst, 'spi', { c: 1 }); if (vik && P.pov === 'ospalec') az(vst + 40, 'spi_dyl', { c: 1 });
    var odchod = prac ? smena[0] * 60 + Math.round(os * 8) : P.skola && !vik ? (P.skola.t === 'skolka' ? 465 : 470) + Math.round(os * 8) : 540 + Math.round(os * 15);
    az(Math.min(t + 25, Math.max(odchod - 5, t + 5)), 'vstava', { c: 1 }); if (P.pes && t + 25 <= odchod) az(t + 20, 'venceni', { c: 1 }); if (osada && t + 20 <= odchod) az(Math.min(odchod, t + 30), 'snidane', { c: 1 });
    if (P.dite) {
      if (P.skola && !vik) {
        az(odchod, 'ranodoma'); var konec = P.skola.t === 'skolka' ? 960 : 770 + (P.vek > 10 ? 50 : 0);
        if (vych && vych.a > t) { az(vych.a, 'skola'); az(vych.b, 'stin', { za: vych.ved, i: P.zi - 1, ker: 'zastup' }); } else if (P.skola.t === 'skola') { az(590, 'skola'); az(605, 'prestavka', { c: 1 }); }
        if (P.skola.t === 'skolka') { az(konec, 'skola'); if (vyzv) az(1100, 'stin', { za: vyzv, i: P.deti.indexOf(P), ker: 's_rodinou' }); } else { az(konec, 'skola'); az(konec + 45, 'obed_doma', { c: 1 }); if (P.pov === 'knihomol' || r(3) < 0.4) az(t + 40, 'ukoly', { c: 1 }); }
      } else if (P.vek < 6 && hlidac && !vik) { az(540, 'ranodoma'); az(700, 'stin', { za: hlidac, i: P.deti.indexOf(P), ker: 's_rodinou' }); az(755, 'obed_doma', { c: 1 }); az(850, 'spi_po', { c: 1 }); } else {
        az(Math.max(t + 5, 550), 'ranodoma'); rodinne(v1); volno(720, 'deti'); az(770, osada ? 'obed_ohen' : 'obed_doma', { c: 1 }); rodinne(v2);
      }
      volno(1095, 'deti');
    } else if (prac) {
      var kon = smena[1] * 60 + Math.round(os * 12), ob = q5(700 + r1(P.h, 13) * 50), jdeProDite = skolkac && !vik && vyzv === P;
      if (t + 15 < odchod && P.pov !== 'ospalec' && prac.t !== 'pekarna' && W.mista.pekarna && r(4) < 0.35) az(t + 15, 'rohliky', { c: 1 }); az(odchod, 'ranodoma'); if (jdeProDite) kon = Math.min(kon, 930);
      if (vych && P === vych.ved && vych.a > t) { az(vych.a, 'prace'); az(vych.b, 'vede', { c: 1 }); }
      if (t < ob - 60 && kon > ob + 60) { az(ob, 'prace'); az(ob + 40, osada ? 'obed_ohen' : 'obed', { c: 1 }); } az(kon, 'prace');
      if (jdeProDite) { az(960, 'vyzvedni', { c: 1, b2: skolkac.skola }); az(1005, 'nakup'); az(1100, 'rodinne'); } else if (kon < 1050) { if (r(5) < 0.6) volno(kon + 35, 'nakup'); if (P.pes && t < 1050) az(t + 25, 'venceni', { c: 1 }); }
      volno(1095);
    } else if (P.sk === 'senior') {
      az(Math.max(t + 5, 480 + Math.round(os * 15)), 'ranodoma'); if (tyd === 0 && W.mista.kostel) { volno(570, 'duchodce'); az(640, 'kostel', { c: 1 }); } if (r(6) < 0.7) volno(t + 45, 'nakup'); volno(705, 'duchodce');
      az(760, osada ? 'obed_ohen' : r(7) < 0.25 && W.mista.hospoda ? 'obed' : 'obed_doma', { c: 1 }); az(800 + r(8) * 30, 'spi_po', { c: 1 }); if (P !== rodic) rodinne(v2); volno(1095, 'duchodce');
    } else if (vik && !(osada && !P.prace)) {
      az(Math.max(t + 10, 555 + Math.round(os * 20)), 'ranodoma'); if (tyd === 0 && W.mista.kostel && r1(P.rh, D, 13) < 0.4) az(640, 'kostel', { c: 1 }); rodinne(v1);
      volno(735, r(9) < 0.5 ? 'doma_prace' : 'volno'); az(780, r(7) < 0.3 ? 'obed' : 'obed_doma', { c: 1 }); rodinne(v2); volno(1095);
    } else if (P.vek < 18) { az(510, 'ranodoma'); volno(720); az(765, osada ? 'obed_ohen' : 'obed_doma', { c: 1 }); volno(1095); } else { // bez práce: v první době osadník, jinak hledá místo a pomáhá
      az(Math.max(t + 5, 495 + Math.round(os * 20)), 'ranodoma'); var hl = P === hlidac && P.deti.some(function (d) { return d.vek < 6 && !d.skola; });
      if (osada) { volno(730, 'osadnik'); az(775, 'obed_ohen', { c: 1 }); volno(1000, 'osadnik'); } else { if (hl) { az(540, 'ranodoma'); az(700, 'rodinne'); } volno(715, 'hledani'); az(765, 'obed_doma', { c: 1 }); if (P === vyzv && skolkac) { volno(940, 'doma_prace'); az(960, 'vyzvedni', { c: 1, b2: skolkac.skola }); az(1100, 'rodinne'); } else volno(1000, r(3) < 0.5 ? 'hledani' : 'doma_prace'); }
      volno(1095);
    }
    // večer
    var dva = P.par && !osada && !skolkac && r1(P.rh, D, 10) < (P.pov === 'romantik' || P.par.pov === 'romantik' ? 0.6 : 0.3) && kratsi(P) && kratsi(P.par);
    if (t < 1140) az(1140, osada ? 'vecere_ohen' : 'vecere', { c: 1 }); if (dva && t <= 1140) { az(1180, 'ranodoma'); if (P.n < P.par.n) az(1240, 'dvojice'); else az(1240, 'stin', { za: P.par, i: 0, ker: 've_dvou' }); }
    if (P.pes && spa - t > 45) az(t + 20, 'venceni', { c: 1 });
    if (osada) volno(spa - 15, 'ohen_vecer'); else if (P.dite) volno(Math.min(spa - 30, 1210), 'deti'); else if (t < spa - 20) volno(spa - 20 - Math.round(r(15) * 25), 'vecer');
    if (spa === 1435) { if (W.ponocny(D) === P) { az(1375, 'doma_vecer', { c: 1 }); az(1440, 'ponocny'); } else { az(1380, 'vecer'); az(1440, 'sova', { c: 1 }); } } else { az(spa, 'doma_vecer', { c: 1 }); az(1440, 'spi', { c: 1 }); } return pr;
  };
  Wp.blok = function (P, D, q) { var pr = this.program(P, D), m = q * 5, i; for (i = 0; i < pr.length; i++) if (m < pr[i].b) return pr[i]; return pr[pr.length - 1]; };

  /* ================= místa ================= */
  function vzd(a, x, y) { var dx = a.x - x, dy = a.y - y; return Math.sqrt(dx * dx + dy * dy); }
  // výběr, který přidání dalšího místa změní jen tomu, koho to nové místo zlákalo
  function vyber(L, h, st, dosah, krome) { if (!L) return null; var nej = null, ns = -1, i; st = st || { x: 24, y: 24 }; for (i = 0; i < L.length; i++) { var b = L[i]; if (b === krome) continue; var w = 1 / (1 + vzd(b, st.x, st.y) / (dosah || 7)), s = Math.log(r1(b.H, h) + 1e-9) / (w * w); if (nej === null || s > ns) { ns = s; nej = b; } } return nej; }
  function dvur(b, u, v, s) { // místo před domem uvnitř plotu; dům otevřený jen bokem = dlaždice u vchodu
    var c = b.vch; if (c.bok) { var x = c.p % N, y = (c.p / N) | 0; return { b: b, x: x + 0.3 + (u * 7 % 1) * 0.4, y: y + 0.3 + (v * 9 % 1) * 0.4, s: s == null ? c.s : s, p: c.p }; }
    var q = bod(b, mez(u, 0.14, b.f - 0.14), v); return { b: b, x: q.x, y: q.y, s: s == null ? celem(b) : s, p: c.p, pres: [[c.x, c.y]] };
  }
  function dvere(b) { var c = b.vch; return { b: b, x: c.x, y: c.y, s: c.s, p: c.p, dv: 1 }; }
  function podel(b) { return b.o ? 1 : 0; }
  function dlazdeno(W, p) { return !!W.cesta[p] && W.cesta[p] !== 3; } // vyšlapaná pěšina nevadí
  Wp.uOhne = function (b, h) { // sedí se na dvou zadních stranách, čelem k ohni i k divákovi
    var W = this, i, k = h % 14, z; for (z = 0; z < 3; z++) for (i = 0; i < 14; i++) { var n = (k + i) % 14, r = n % 7, a = n >= 7 !== (z === 1), d = 0.16 + r % 4 * 0.24 + (r > 3 ? 0.12 : 0), v = (r > 3 ? 0.52 : 0.18) + (z === 1 ? 0.68 : 0), x = a ? b.x + d : b.x - v, y = a ? b.y - v : b.y + d, p = Math.floor(y) * N + Math.floor(x); if (W.jde(Math.floor(x), Math.floor(y)) && (z > 1 || !dlazdeno(W, p))) return { b: b, x: x, y: y, s: a ? 1 : 0, p: p, misto: z > 1 ? undefined : n }; } // na dlažbě se nesedí: druhá řada na opačné straně, jinak se tam stojí
    return dvur(b, 0.5, -0.2, 2 + celem(b));
  };
  function naBrehu(q, h) { var o = ((h >>> 3) % 100 / 100 - 0.5) * 0.56; return { b: null, t: '@rybnik', x: q.x + 0.5 + (q.s === 0 ? 0.3 : o), y: q.y + 0.5 + (q.s === 1 ? 0.3 : o), s: q.s, p: q.p }; }
  function naPoli(q, h, t) { return { b: null, t: t, x: q.x + 0.28 + (h % 97) / 97 * 0.44, y: q.y + 0.28 + (h % 89) / 89 * 0.44, s: h & 1, p: q.p }; }
  function sedak(b, i) { var u, v, m; if (b.t === 'altan') { u = 0.6 + (i % 3) * 0.4; v = 0.75; } else if (b.t === 'kasna') { u = 0.35 + (i % 4) * 0.43; v = 0.1; } else if (b.t === 'molo') { u = 0.5; v = 0.4 + (i % 3) * 0.5; } else { u = i % 2 ? 0.71 : 0.31; v = 0.47; } var c = b.vch, q = bod(b, u, v); m = { b: b, x: q.x, y: q.y, s: celem(b), p: c.p, pres: [[c.x, c.y]] }; /* i u lavičky s přístupem jen zboku se sedí na ní, ne vedle na cestě */ m.sed = 1; m.misto = i; if (b.t === 'molo') { m.p = Math.floor(m.y) * N + Math.floor(m.x); m.pres = null; } return m; }

  /* ================= výjevy =================
   * k (kód textu), m (místo), f = kolečko [[činnost, sekundy, posun, směr]…], nes = co nese cestou, uv = uvnitř, jm = druhý */
  function V_(k, m, f, x) { var o = { k: k, m: m, f: f || null, kon: m }; for (var q in x || {}) o[q] = x[q]; return o; }
  function uvnitr(k, b, x) { var o = V_(k, dvere(b), null, x); o.uv = 1; return o; }
  Wp.doma = function (P, k) { return P.dum && P.dum.vch ? uvnitr(k, P.dum) : V_(k, naPoli(this.nav[0] || this.louky[0] || { x: 24, y: 20, p: 20 * N + 24 }, P.h, '@naves')); };
  function posun(b, u, v) { return b.o ? [-v, u] : [u, -v]; } // podél průčelí, do hloubky
  Wp.domy = function () { return this._domy || (this._domy = this.budovy.filter(function (b) { return b.hotovo && b.vch && b.lidi; })); };
  Wp.predMistem = function (b, h) { return b.t === 'ohniste' ? this.uOhne(b, h) : dvur(b, 0.2 + (h % 71) / 71 * (b.f - 0.4), 0.1 + (b.f > 1 ? (h % 53) / 53 * 0.15 : 0)); };
  Wp.nejake = function (typy) { var L = [], W = this; typy.forEach(function (t) { if (W.mista[t]) L = L.concat(W.mista[t]); }); return L; };
  var ROZVOZ = { pekarna: ['rozvoz_pecivo', 'tac', 'hospoda kavarna skolka skola kolonial ordinace radnice nadrazi posta zamek'], cukrarna: ['rozvoz_pecivo', 'tac', 'kavarna hospoda kino radnice'], pole: ['rozvoz_bedna', 'nese', 'kolonial trziste hospoda skolka mlyn'], policko: ['rozvoz_bedna', 'nese', 'kolonial hospoda trziste ohniste'], sad: ['rozvoz_bedna', 'nese', 'trziste kolonial cukrarna skola'], statek: ['rozvoz_bedna', 'nese', 'kolonial trziste pekarna hospoda'],
    drevorubec: ['rozvoz_drevo', 'nese', 'tesarna pekarna kovarna hospoda ohniste srub chalupa'], tesarna: ['rozvoz_drevo', 'nese', '@stavba srub chalupa domek'], posta: ['rozvoz_dopisy', '', ''], kvetinarstvi: ['rozvoz_kvetiny', 'nese', 'radnice kostel kavarna hospoda ordinace skola'], knihkupectvi: ['rozvoz_knihy', 'nese', 'knihovna skola kavarna'], latky: ['rozvoz_latka', 'nese', 'hala radnice domek vila rodinny_dum'], mlyn: ['mouka', 'nese', 'pekarna cukrarna kolonial'],
    kolonial: ['rozvoz_balik', 'nese', 'hospoda kavarna skolka domek chalupa'], trziste: ['rozvoz_bedna', 'nese', 'hospoda kavarna skola'], kovarna: ['rozvoz_balik', 'nese', 'statek hasici mlyn @stavba'], vcelin: ['rozvoz_balik', 'nese', 'kolonial cukrarna pekarna ohniste'], nadrazi: ['rozvoz_balik', 'nese', 'posta kolonial'], ordinace: ['pacient', '', ''] };
  var CIN = {
    zameta: function (W, P, R, b) { var s = podel(b), u = 0.25 + R(20) * (b.f - 0.9), i, f = []; for (i = 0; i < 4; i++) f.push(['zameta', 9 + R(21 + i) * 8, posun(b, i % 2 ? 0.45 : 0, 0), s], ['', 2 + R(25) * 3, null, celem(b)]); return V_('zameta', dvur(b, u, 0.13, s), f); },
    vyloha: function (W, P, R, b) { return umi(W, P, 'maluje') ? V_('vyloha', dvur(b, 0.3 + R(20) * (b.f - 0.8), 0.3, podel(b)), [['maluje', 14], ['', 3], ['maluje', 12, posun(b, 0.28, 0)], ['', 4]]) : CIN.zameta(W, P, R, b); },
    truhlik: function (W, P, R, b) { return V_('truhlik', dvur(b, 0.3 + R(20) * (b.f - 0.8), 0.22, podel(b)), [['zaleva', 10], ['', 2], ['zaleva', 9, posun(b, 0.4, 0)], ['', 5, null, celem(b)]]); },
    vyklada: function (W, P, R, b) { var pe = b.t === 'pekarna' || b.t === 'cukrarna', c = pe ? 'tac' : 'nese'; if (!umi(W, P, c)) c = 'nese'; if (!umi(W, P, c)) return CIN.zameta(W, P, R, b); return V_(pe ? 'pe_vynasi' : 'vyklada', dvur(b, b.f / 2 + (R(20) < 0.5 ? -1 : 1) * (0.42 + R(26) * 0.2), 0.12), [['', 4], ['drep', 6], ['kouka', 2], ['@dovnitr', 14 + R(22) * 25], ['@s', 1]], { nes: c }); },
    prestavka: function (W, P, R, b) { return V_('prestavka', dvur(b, R(20) < 0.5 ? 0.3 : b.f - 0.35, 0.12), [['pije', 25], ['', 6], ['mava', 2], ['', 8]]); },
    rozvoz: function (W, P, R, b, h) {
      var C = ROZVOZ[b.t], co; if (!C) return null; co = C[1]; if (co && !umi(W, P, co)) co = 'nese'; if (co && !umi(W, P, co)) return null; var cil = vyber(C[2] ? W.nejake(C[2].split(' ')) : W.domy(), h, b, 9, b); if (!cil || !cil.vch) return null;
      return V_(C[0], VENKU[cil.t] || !cil.hotovo ? W.predMistem(cil, h) : dvere(cil), [['', 1.5], ['mava', 2], ['mluvi', 6], ['@dovnitr', 90]], { nes: co, cil: cil });
    },
    seka: function (W, P, R, b) { if (!umi(W, P, 'stipe')) return CIN.nalozi(W, P, R, b, 'rovna_drevo'); return V_('seka', dvur(b, 0.3 + R(20) * Math.max(0, b.f - 1.3), 0.24, podel(b)), [['stipe', 24], ['', 5, null, celem(b)], ['kouka', 2], ['stipe', 30], ['drep', 6]]); },
    pole: function (W, P, R, b, h, ko) { var a = ko === 'pleje' ? 'drep' : ko === 'zaleva_pole' ? 'zaleva' : ko === 'cesa' ? 'jasa' : 'kope', f = [], i; if (!umi(W, P, a)) { a = 'zaleva'; ko = 'zaleva_pole'; } for (i = 0; i < 4; i++) f.push([a, 12 + R(30 + i) * 12, posun(b, (i % 2) * 0.35, i > 1 ? 0.25 : 0), i & 1], ['', 2 + R(35 + i) * 3]); return V_(ko, dvur(b, 0.5 + R(20) * (b.f - 1.1), 0.45 + R(21) * Math.max(0.1, b.hl - 1.3)), f); },
    busi: function (W, P, R, b, h, ko) { return V_(ko || 'buli_dilna', dvur(b, 0.3 + R(20) * (b.f - 0.7), 0.2, R(28) < 0.5 ? celem(b) : podel(b)), umi(W, P, 'busi') ? [['busi', 11], ['drep', 5], ['', 3], ['busi', 14], ['kouka', 2]] : [['drep', 12], ['', 4]]); },
    plot: function (W, P, R, b) { return umi(W, P, 'maluje') ? V_('plot', dvur(b, 0.25, 0.26), [['maluje', 20], ['', 3], ['maluje', 18, posun(b, 0.35, 0)], ['kouka', 3], ['maluje', 16, posun(b, 0.7, 0)], ['', 5]]) : null; },
    zahrada: function (W, P, R, b) { return V_('zahrada', dvur(b, 0.3 + R(20) * (b.f - 0.9), 0.25, podel(b)), [['zaleva', 12], ['', 3, null, celem(b)], ['zaleva', 10, posun(b, 0.35, 0)], ['mluvi', 4], ['', 3]]); },
    zpleje: function (W, P, R, b) { return umi(W, P, 'drep') ? V_('zahrada_pleje', dvur(b, 0.3 + R(20) * (b.f - 0.9), 0.22, R(29) < 0.5 ? 0 : 1), [['drep', 14], ['', 3], ['drep', 12, posun(b, 0.3, 0)], ['kouka', 2]]) : CIN.zahrada(W, P, R, b); },
    pradlo: function (W, P, R, b) { return V_('pradlo', dvur(b, 0.3, 0.3, podel(b)), [['jasa', 4], ['drep', 3], ['jasa', 4, posun(b, 0.25, 0)], ['', 3], ['jasa', 4, posun(b, 0.5, 0)], ['@dovnitr', 25]]); },
    nalozi: function (W, P, R, b, ko) { return umi(W, P, 'nese') ? V_(typeof ko === 'string' ? ko : 'nalozi', dvur(b, 0.35, 0.08), [['drep', 5], ['', 3], ['@dovnitr', 12], ['@s', 1]], { nes: 'nese' }) : null; }
  };
  // co se dělá v práci: název a váha
  var PRACE = { pekarna: 'rozvoz4 vyklada3 zameta1 prestavka1 uvnitr3', cukrarna: 'rozvoz3 vyklada2 zameta1 truhlik1 uvnitr4', kavarna: 'zameta2 truhlik2 vyloha1 vyklada2 prestavka1 uvnitr4', kolonial: 'vyklada3 zameta2 rozvoz2 vyloha1 uvnitr4', kvetinarstvi: 'truhlik4 rozvoz3 vyklada2 uvnitr3', knihkupectvi: 'vyloha2 rozvoz2 zameta1 prestavka1 uvnitr5', latky: 'vyloha2 rozvoz2 vyklada2 uvnitr5',
    hospoda: 'zameta2 vyklada2 prestavka1 truhlik1 uvnitr5', kino: 'zameta2 vyloha2 uvnitr6', trziste: 'vyklada4 rozvoz2 zameta1 hovori3 prestavka1', pole: 'kope4 pleje2 zaleva_pole2 rozvoz2', policko: 'kope4 pleje3 zaleva_pole3 rozvoz1', sad: 'cesa4 pleje2 zaleva_pole1 rozvoz2', mlyn: 'rozvoz3 nalozi3 zameta1 prestavka1 uvnitr3', statek: 'nalozi2 rozvoz2 zahrada2 seka2 zameta2 uvnitr2',
    skolka: 'hlida3 truhlik1 uvnitr6', skola: 'zameta1 hlida1 uvnitr8', ordinace: 'rozvoz3 truhlik1 prestavka1 uvnitr6', posta: 'rozvoz6 zameta1 uvnitr3', knihovna: 'zameta1 truhlik1 uvnitr6', hasici: 'hadice4 zameta2 prestavka1 uvnitr3', vodojem: 'zameta2 busi2 uvnitr4', nadrazi: 'vlak3 rozvoz2 zameta2 truhlik1 uvnitr4', kostel: 'zameta3 truhlik2 uvnitr4', radnice: 'vyhlaska2 truhlik1 zameta1 prestavka1 uvnitr6', zamek: 'zahrada3 zameta3 truhlik2 prestavka1 uvnitr4', hala: 'zameta2 uvnitr6',
    drevorubec: 'seka6 rozvoz2 nalozi1 prestavka1', tesarna: 'busi4 rozvoz2 nalozi1 seka1 uvnitr2', kovarna: 'busi4 rozvoz1 prestavka1 uvnitr3', vcelin: 'vcely6 rozvoz1' };
  function rozeber(s) { return s.split(' ').map(function (a) { var m = /^(.*?)([\d.]+)$/.exec(a); return [+m[2], m[1]]; }); }
  for (var pk in PRACE) PRACE[pk] = rozeber(PRACE[pk]);
  function los(L, u) { var s = 0, i; for (i = 0; i < L.length; i++) s += L[i][0]; u *= s; for (i = 0; i < L.length; i++) if ((u -= L[i][0]) < 0) return L[i][1]; return L.length ? L[L.length - 1][1] : null; }
  Wp.vPraci = function (P, R, h) {
    var W = this, b = P.prace, co = los(PRACE[b.t] || [[1, 'zameta'], [4, 'uvnitr']], R(1)), v = null;
    if (co === 'kope' || co === 'pleje' || co === 'zaleva_pole' || co === 'cesa') v = CIN.pole(W, P, R, b, h, co);
    else if (co === 'hovori') v = V_('vyklada', dvur(b, 0.4 + R(2) * (b.f - 0.8), 0.5 + R(3)), [['mluvi', 9], ['', 5], ['mava', 2], ['drep', 6]]);
    else if (co === 'hadice') v = V_('hadice', dvur(b, 0.4 + R(2) * (b.f - 1), 0.12, podel(b)), [['zaleva', 14], ['', 3], ['kouka', 2], [umi(W, P, 'maluje') ? 'maluje' : 'zameta', 12]]);
    else if (co === 'vlak') v = V_('vlak', dvur(b, 0.5 + R(2) * (b.f - 1), 0.1), [['kouka', 8], ['', 6], ['mava', 3]]);
    else if (co === 'vyhlaska') v = CIN.busi(W, P, R, b, h, 'vyhlaska');
    else if (co === 'hlida') v = V_('hlida_deti', dvur(b, 0.4 + R(2) * (b.f - 0.8), 0.14), [['', 7], ['mluvi', 6], ['kouka', 3], ['mava', 2]]);
    else if (co === 'vcely') v = V_('vcely', dvur(b, 0.2 + R(2) * 0.6, 0.1, podel(b)), [['drep', 8], ['', 6], ['mluvi', 5]]);
    else if (CIN[co]) v = CIN[co](W, P, R, b, h);
    return v || (VENKU[b.t] ? V_('vyklada', W.predMistem(b, h), [['', 6], ['drep', 6], ['kouka', 3]]) : uvnitr(b.t === 'skola' ? 'uci' : b.t === 'skolka' ? 'uci_skolka' : 'prace_uvnitr', b));
  };

  /* ================= volný čas: co kdo dělá, podle povahy a toho, co ve městě je ================= */
  var OBLIBA = { brucoun: 'komentuje8 dremota2', optimista: 'piknik3 prochazka3 kachny2', zvedavec: 'vyklad5 dohlizi6 prochazka3', kutil: 'kutilstvi8 plot4 stavi6 seka3', zahradkar: 'zahrada8 zpleje8', labuznik: 'hospoda5 kafe6 pecivo3 piknik3', sportovec: 'beh8 basket8', ospalec: 'dremota9 sedi3', punctickar: 'zameta8 plot3', romantik: 'u_vody6 zapad8 dvur2', sprymar: 'hospoda5 navsteva3', setrilek: 'vyklad6 sedi3 kutilstvi2', knihomol: 'cte12 knihovna5', houbar: 'houby12 ryby3', vedator: 'brouci6 hvezdy8 maluje_obraz2', muzikant: 'harmonika12 hospoda3', stydlin: 'u_vody6 kachny6 kocka6 cte3', vypravec: 'hospoda5 sedi4 navsteva3' };
  var ZAKLAD = {
    volno: 'sedi3 prochazka3 zahrada2 dvur2 hospoda2 kafe2 navsteva2 kachny1 u_vody1 ryby1 vyklad1 plot1 kutilstvi1 zpleje1 basket1 doma7 cte1 piknik1 knihovna1 dohlizi1 kocka0.4 kino1',
    vecer: 'hospoda4 ohen4 sedi2 zapad3 prochazka2 harmonika0.5 dvur2 doma8 navsteva2 u_vody1 kino2 hvezdy2', duchodce: 'sedi5 komentuje2 kachny3 prochazka2 zahrada2 dremota2 cte1 dvur2 doma6 navsteva2 ryby1 dohlizi2 kafe1 hospoda1 zameta1',
    hledani: 'hleda_praci4 vyklad4 pta_se3 pomaha3 stavi4 sedi1 prochazka1 dvur1 kutilstvi1 seka1', doma_prace: 'zahrada3 zpleje3 kutilstvi2 plot2 pradlo2 zameta2 seka1 dvur2 doma5', deti: 'honi6 pisek5 micek5 brouci3 basket2 krida3 kachny1 dvur0.5 doma3 dohlizi1 piknik0.5 kocka1',
    osadnik: 'seka5 voda4 tabor4 vyhlizi3 stavi6 zahrada1 kope_osada3 ryby2 houby1 nosi_drevo3 doma0.5', ohen_vecer: 'ohen14 hvezdy1 u_vody1 zapad1 doma0.4', rodinne: 'hriste6 piknik3 kachny4 zmrzlina3 prochazka2 u_vody1 psi2 honi1', dvojice: 'zapad5 u_vody4 sedi4 prochazka3 kafe1', ranodoma: 'doma5 dvur2 zahrada1.5 zpleje1 zameta0.7 seka0.5 pradlo0.7 kutilstvi0.4', nakup: 'obchod8 pecivo2 vyklad1'
  };
  (function () { var k; for (k in OBLIBA) OBLIBA[k] = rozeber(OBLIBA[k]); for (k in ZAKLAD) ZAKLAD[k] = rozeber(ZAKLAD[k]); })();
  var OBCHODY = ['kolonial', 'pekarna', 'trziste', 'kvetinarstvi', 'cukrarna', 'knihkupectvi', 'latky', 'posta'], KLID = { dremota: 1, cte: 1, u_vody: 1, ryby: 1, hvezdy: 1, zapad: 1 };
  function otevreno(b, m) { var o = OTEVR[b.t] || [7, 18]; return m >= o[0] * 60 - 30 && m <= Math.max(o[1] * 60 + 45, 1080); }
  // kolik se kam vejde: u malého břehu nestojí půl vsi (kdo se nevejde, vybere si něco jiného)
  function vejdeSe(W, R, k, mist, podil) { return R(k) < mist / Math.max(1, W.seznam.length * podil); }
  function uVody(W, R, h) { return vejdeSe(W, R, 70, W.breh.length * 1.1, 0.09) ? vyber(W.breh, h, null, 30) : null; }
  function pocet(W, t) { return W.mista[t] ? W.mista[t].length : 0; }
  function sedi_(k, m, a) { return V_(k, m, [[a || 'sedi', 30], ['sedi', 14], ['mluvi_s', 1], [a || 'sedi', 40]]); }
  var VOL = {
    doma: function (W, P) { return W.doma(P, 'doma'); }, dvur: function (W, P, R) { var b = P.dum; return V_('kafe_doma', dvur(b, 0.25 + R(20) * (b.f - 0.5), 0.14), [['pije', 26], ['', 8], ['mava', 2], ['', 5], ['kouka', 2]]); },
    zahrada: function (W, P, R) { return CIN.zahrada(W, P, R, P.dum); }, zpleje: function (W, P, R) { return CIN.zpleje(W, P, R, P.dum); }, pradlo: function (W, P, R) { return CIN.pradlo(W, P, R, P.dum); }, plot: function (W, P, R) { return P.dum.t === 'stan' || P.dum.t === 'vuz' ? null : CIN.plot(W, P, R, P.dum); }, zameta: function (W, P, R) { return P.dum.t === 'stan' ? null : CIN.zameta(W, P, R, P.dum); }, seka: function (W, P, R) { return P.vek < 15 || P.dum.t === 'bytovka' ? null : CIN.seka(W, P, R, P.dum); },
    kutilstvi: function (W, P, R, h) { return CIN.busi(W, P, R, P.dum, h, 'kutilstvi'); },
    sedi: function (W, P, R, h, m) { if (!vejdeSe(W, R, 71, pocet(W, 'lavicka') * 1.6 + pocet(W, 'kasna') * 3 + pocet(W, 'altan') * 2.5 + pocet(W, 'molo') * 2.5 + (W.nav.length ? 3 : 0), 0.13)) return null; var b = vyber(W.nejake(['lavicka', 'kasna', 'altan', 'molo']), h, P.dum, 9); if (!b) { var q = vyber(W.nav, h, P.dum, 12); return q ? sedi_('sedi', naPoli(q, h, '@naves'), 'sedizem') : null; } return sedi_('sedi', sedak(b, h >>> 7), R(41) < 0.3 ? 'pije' : 'sedi'); },
    komentuje: function (W, P, R, h) { var v = VOL.sedi(W, P, R, hh(P.h, 5)); if (v) { v.k = 'komentuje'; v.f = [['sedi', 14], ['mluvi_s', 5], ['sedi', 9], ['mluvi_s', 4]]; if (v.m.t === '@naves') v.f = [['sedizem', 40]]; } return v; },
    dremota: function (W, P, R, h) { var v = VOL.sedi(W, P, R, h); if (v) { v.k = 'dremota'; v.f = [[v.m.sed ? 'sedi' : 'spi', 300]]; v.zzz = 1; } return v; },
    cte: function (W, P, R, h) { var b = vyber(W.nejake(['lavicka', 'altan', 'molo', 'kasna']), h, P.dum, 9), q; if (b) return V_('cte', sedak(b, h >>> 7), [['cte', 70], ['sedi', 6]]); q = vyber(W.nejake(['lipa', 'jablon', 'briza']), h, P.dum, 9); if (q && q.vch) return V_('cte', dvur(q, 0.3, -0.12), [['sedizem', 60]]); return null; },
    u_vody: function (W, P, R, h) { var q = uVody(W, R, h); return q ? V_('u_vody', naBrehu(q, h), [['sedizem', 70], ['', 6], ['kouka', 3]]) : null; },
    kachny: function (W, P, R, h) { var q = uVody(W, R, h); return q ? V_('kachny', naBrehu(q, h), [['mluvi', 5], ['mava', 1.6], ['', 4], ['mava', 1.6], [umi(W, P, 'drep') ? 'drep' : '', 6]]) : null; },
    ryby: function (W, P, R, h) { if (!umi(W, P, 'rybari')) return null; var q = uVody(W, R, h); return q ? V_('ryby', naBrehu(q, h), [['rybari', 90], ['kouka', 2], ['rybari', 60]]) : null; },
    zapad: function (W, P, R, h, m) { if (m < 1140 || m > 1310) return null; var q = R(42) < 0.5 && W.zric && W.zric.vch ? null : uVody(W, R, h); return q ? V_('zapad', naBrehu(q, h), [['sedizem', 60], ['kouka', 4], ['', 6]]) : W.zric && W.zric.vch ? V_('zapad', dvur(W.zric, 0.4 + R(43) * (W.zric.f - 0.8), -0.25), [['', 12], ['kouka', 5], ['', 9]]) : null; },
    hvezdy: function (W, P, R, h, m) { if (m < 1290) return null; var q = vyber(W.louky, h, P.dum, 5); return q ? V_('hvezdy', naPoli(q, h, '@louka'), [['sedizem', 40], ['kouka', 6], ['', 5]]) : null; },
    maluje_obraz: function (W, P, R, h) { if (!umi(W, P, 'maluje')) return null; var q = uVody(W, R, h); if (!q) return null; var m = naBrehu(q, h); m.s = 1 - q.s; return V_('maluje_obraz', m, [['maluje', 20], ['kouka', 3], ['maluje', 14], ['', 5]]); },
    houby: function (W, P, R, h, m) { if (m > 1080) return null; var q = vyber(W.lesy, h, P.dum, 12); if (!q) return null; var q2 = vyber(W.lesy, h + 7, { x: q.x, y: q.y }, 1.5, q) || q; return V_('houby', naPoli(q, h, '@les'), [[umi(W, P, 'drep') ? 'drep' : 'kouka', 8], ['', 4], ['@k', 9, naPoli(q2, h, '@les'), umi(W, P, 'drep') ? 'drep' : ''], ['@k', 5, naPoli(q, h, '@les'), 'kouka']]); },
    prochazka: function (W, P, R, h, m) { var t = W.nejake(['kaplicka', 'kasna', 'lipa', 'molo', 'studna', 'altan', 'briza', 'kostel', 'sad']), a = t.length && R(44) < 0.65 ? vyber(t, h, P.dum, 14) : null, q = uVody(W, R, h), q2 = vyber(W.louky, h, P.dum, 9), A = a ? W.predMistem(a, h) : q ? naBrehu(q, h) : q2 ? naPoli(q2, h, '@louka') : null; if (!A) return null; var B = q2 && naPoli(q2, h, '@louka'); return V_('prochazka', A, B && a ? [['', 7], ['kouka', 2], ['@k', 6, B, 'kouka'], ['@k', 5, A, '']] : [['', 14], ['kouka', 3], ['mluvi', 3], ['', 9]]); },
    venci: function (W, P, R, h) { var a = vyber(W.nejake(['lampa', 'lipa', 'smrk', 'briza', 'ker', 'studna', 'jablon']), h, P.dum, 5), l = vyber(W.louky, h, P.dum, 4), l2 = vyber(W.louky, h + 3, P.dum, 6); if (!l) return null; var A = a && a.vch ? W.predMistem(a, h) : naPoli(l2 || l, h, '@louka'), B = naPoli(l, h, '@louka'); return V_('venci', A, [['', 7], ['@k', 5, B, 'mava'], ['', 6], ['@k', 8, A, ''], ['kouka', 2]]); },
    psi: function (W, P, R, h) { var b = vyber(W.mista.psi_louka, h, P.dum, 12); return b && P.pes ? V_('psi_louka', dvur(b, 0.5 + R(20) * (b.f - 1), 0.4 + R(21) * 0.8), [['mava', 1.5], ['', 6], ['mluvi', 4], ['', 5]]) : null; },
    beh: function (W, P, R, h, m) { var a = uVody(W, R, h), l = vyber(W.louky, h, P.dum, 14); if (!a || !l) return null; var A = naBrehu(a, h), B = naPoli(l, h, '@louka'); return V_('beh', A, [['jasa', 3], ['', 3], ['@k', 2, B, 'jasa'], ['', 2], ['@k', 4, A, 'jasa']], { beh: 1.65 }); },
    basket: function (W, P, R, h) { if (!umi(W, P, 'dribluje')) return null; var b = vyber(W.mista.hriste_basket, h, P.dum, 14); return b ? V_('basket', dvur(b, 0.4 + R(20) * (b.f - 0.8), 0.35 + R(21) * (b.hl - 0.8)), [['dribluje', 7], ['jasa', 1.2], ['', 2], ['dribluje', 5, posun(b, 0.35, 0.2)], ['jasa', 1.2, posun(b, 0.35, 0.2)], ['', 3, posun(b, -0.2, 0.3)]]) : null; },
    hriste: function (W, P, R, h) { var b = vyber(W.nejake(['detske_hriste', 'hriste_basket']), h, P.dum, 12); return b ? V_('hlida_deti', dvur(b, 0.3 + R(20) * (b.f - 0.6), 0.14), [['', 8], ['mava', 1.6], ['mluvi', 4], ['kouka', 2], ['', 6]]) : null; },
    honi: function (W, P, R, h) { var b = vejdeSe(W, R, 72, pocet(W, 'detske_hriste') * 6 + pocet(W, 'psi_louka') * 5, 0.09) ? vyber(W.nejake(['detske_hriste', 'psi_louka']), h, P.dum, 12) : null, f = [], i, m; if (b) { m = dvur(b, b.f / 2, 0.5); for (i = 0; i < 6; i++) f.push([['', 'jasa', '', 'drep', 'mava', 'jasa'][(h + i) % 6], 1 + R(30 + i) * 5, posun(b, (R(40 + i) - 0.5) * (b.f - 0.5), R(50 + i) * (b.hl - 1) - 0.3)]); } else { var q = vyber(W.louky, h, P.dum, 5); if (!q) return null; m = naPoli(q, h, '@louka'); for (i = 0; i < 6; i++) f.push([['', 'jasa', '', 'mava'][(h + i) % 4], 0.6 + R(30 + i) * 4, [(R(40 + i) - 0.5) * 1.5, (R(50 + i) - 0.5) * 1.5]]); } return V_('honi', m, f, { beh: 1.6 }); },
    pisek: function (W, P, R, h) { var b = vejdeSe(W, R, 73, pocet(W, 'detske_hriste') * 4, 0.05) ? vyber(W.mista.detske_hriste, h, P.dum, 12) : null; return b ? V_('pisek', dvur(b, 0.4 + R(20) * (b.f - 0.8), 0.3 + R(21) * 0.4), [['drep', 16], ['', 2], ['jasa', 1.5], ['drep', 12, posun(b, 0.2, 0)]]) : null; },
    micek: function (W, P, R, h) { if (!umi(W, P, 'mic')) return null; var q = R(45) < 0.6 ? null : vyber(W.louky, h, P.dum, 4); return V_('micek', q ? naPoli(q, h, '@louka') : dvur(P.dum, 0.3 + R(20) * (P.dum.f - 0.6), 0.12), [['mic', 14], ['', 2], ['jasa', 1.5], ['mic', 10]]); },
    krida: function (W, P, R, h) { var q = vyber(W.krize.length ? W.krize : W.nav, h, P.dum, 8); return q ? V_('krida', { b: null, t: '@naves', x: q.x + 0.5 + ((h & 1) ? 0.38 : -0.38), y: q.y + 0.5 + ((h & 2) ? 0.38 : -0.38), s: h >>> 3 & 1, p: q.p }, [['drep', 25], ['', 3], ['jasa', 1.5]], { krida: 1 }) : null; },
    brouci: function (W, P, R, h) { var q = vyber(W.louky, h, P.dum, 4); return q ? V_('brouci', naPoli(q, h, '@louka'), [[umi(W, P, 'drep') ? 'drep' : '', 18], ['', 3], ['kouka', 2]]) : null; },
    kocka: function (W, P, R, h) { var b = vyber(W.domy(), h, P.dum, 4, P.dum) || P.dum; return V_('kocka', dvur(b, b.f - 0.4, -0.18), [[umi(W, P, 'drep') ? 'drep' : 'mluvi', 15], ['', 4], ['mluvi', 4]], { kocka: 1 }); },
    piknik: function (W, P, R, h, m) { if (m > 1170) return null; var q = vyber(W.louky, h, null, 14); return q ? V_('piknik', Object.assign(naPoli(q, h, '@louka'), { x: q.x + 0.5, y: q.y + 0.5 }), [['sedizem', 30], ['pije', 6], ['sedizem', 40]], { deka: 1 }) : null; },
    hospoda: function (W, P, R, h, m) { var b = vyber(W.mista.hospoda, h, P.dum, 14); if (!b || !otevreno(b, m) && m < 1080 || m < 620) return null; return R(46) < 0.4 ? V_('hospoda_venku', dvur(b, 0.3 + R(20) * (b.f - 0.6), 0.12), [['pije', 22], ['mluvi', 5], ['pije', 16], ['', 5]]) : uvnitr('hospoda', b); },
    kafe: function (W, P, R, h, m) { var b = vyber(W.nejake(['kavarna', 'cukrarna']), h, P.dum, 12); if (!b || !otevreno(b, m)) return null; return R(46) < 0.35 ? V_('kafe', dvur(b, 0.3 + R(20) * (b.f - 0.6), 0.12), [['pije', 24], ['mluvi', 4], ['', 5]]) : uvnitr('kafe', b); },
    zmrzlina: function (W, P, R, h, m) { return VOL.kafe(W, P, R, h, m); }, knihovna: function (W, P, R, h, m) { var b = vyber(W.nejake(['knihovna', 'knihkupectvi']), h, P.dum, 14); return b && otevreno(b, m) ? uvnitr('knihovna', b) : null; }, kino: function (W, P, R, h, m) { var b = vyber(W.mista.kino, h, P.dum, 20); return b && m > 900 ? uvnitr('kino', b) : null; },
    vyklad: function (W, P, R, h, m) { var b = vyber(W.nejake(OBCHODY.concat('kavarna')), h, P.dum, 12); return b ? V_('vyklad', dvur(b, 0.3 + R(20) * (b.f - 0.6), 0.1, 2 + celem(b)), [['', 9], ['kouka', 3, null, podel(b)], ['', 8], ['mluvi', 3, posun(b, 0.25, 0), celem(b)]]) : null; },
    obchod: function (W, P, R, h, m) { var b = vyber(W.nejake(OBCHODY), h, P.dum, 10); return b && otevreno(b, m) ? b.t === 'trziste' ? V_('nakup', dvur(b, 0.5 + R(47) * (b.f - 1), 0.4 + R(48) * (b.hl - 1)), [['', 9], ['mluvi', 4], ['kouka', 2], ['', 8, posun(b, 0.3, 0)], ['drep', 3, posun(b, 0.3, 0)]], { nak: 1 }) : uvnitr('nakup', b, { nak: 1 }) : null; },
    pecivo: function (W, P, R, h, m) { var b = vyber(W.nejake(['pekarna', 'cukrarna']), h, P.dum, 12); return b && otevreno(b, m) ? uvnitr('nakup_pecivo', b, { nak: 1 }) : null; },
    ohen: function (W, P, R, h, m) { var b = vyber(W.mista.ohniste, h, P.dum, 14); if (!b || (m < 1080 && W.doba > 1)) return null; var o = W.uOhne(b, h); return V_('ohen', o, o.misto == null ? [['', 20], ['kouka', 3]] : [['sedizem', 45], ['pije', 8], ['sedizem', 30], ['mluvi_z', 3]]); },
    harmonika: function (W, P, R, h, m) { if (!umi(W, P, 'harm') || (m < 840 && R(48) < 0.7)) return null; var b = vyber(W.nejake(m > 1080 ? ['ohniste', 'hospoda'] : ['lipa', 'kasna', 'altan', 'lavicka', 'hospoda']), h, P.dum, 14), o; if (b) { o = b.t === 'ohniste' ? W.uOhne(b, h) : W.predMistem(b, h); if (o.s > 1) o.s = celem(b); return V_('harmonika', o, [['harm', 40], ['', 3], ['harm', 35], ['mava', 1.5]], { hudba: 1 }); } var q = vyber(W.nav, h, P.dum, 14); return q ? V_('harmonika', naPoli(q, h, '@naves'), [['harm', 40], ['', 4]], { hudba: 1 }) : null; },
    dohlizi: function (W, P, R, h) { var b = vyber(W.mista['@stavba'], h, P.dum, 12); return b ? V_('okukuje_stavbu', dvur(b, 0.2 + R(20) * (b.f - 0.4), -0.12 - R(21) * 0.14, 2 + celem(b)), [['', 8], ['kouka', 3, null, podel(b)], ['mluvi', 4, null, celem(b)], ['', 7]], { cil: b }) : null; },
    stavi: function (W, P, R, h) { var b = vyber(W.mista['@stavba'], h, P.dum, 14); if (!b || P.vek > 70) return null; var v = R(50) < 0.35 && umi(W, P, 'nese') ? V_('stavi_nosi', dvur(b, 0.3, 0.05), [['drep', 4], ['@k', 3, W.predMistem(vyber(W.nejake(['tesarna', 'drevorubec', 'vuz', 'srub']), h, b, 9, b) || b, h), 'drep'], ['@kn', 2, dvur(b, 0.3, 0.05), '']]) : CIN.busi(W, P, R, b, h, R(51) < 0.5 && b.f > 1 ? 'stavi_strecha' : 'stavi'); v.cil = b; return v; },
    hleda_praci: function (W, P, R, h, m) { var v = VOL.sedi(W, P, R, h, m); if (v) { v.k = 'hleda_praci'; v.kufrik = 1; if (v.m.sed) v.f = [['cte', 30], ['sedi', 12], ['mluvi_s', 2]]; } return v; },
    pta_se: function (W, P, R, h, m) { var b = vyber(W.budovy.filter(function (b) { return b.hotovo && b.vch && T_(b.t).mist && !VENKU[b.t]; }), h, P.dum, 14); return b ? V_('pta_se', dvere(b), [['', 2], ['@dovnitr', 60], ['mluvi', 5], ['', 4]]) : null; },
    pomaha: function (W, P, R, h) { var b = vyber(W.domy(), h, P.dum, 7, P.dum); if (!b) return null; var c = los([[3, 'zpleje'], [2, 'zahrada'], [2, 'plot'], [2, 'seka'], [1, 'zameta']], R(52)), v = CIN[c](W, P, R, b, h) || CIN.zahrada(W, P, R, b); v.k = 'pomaha_sousedum'; return v; },
    navsteva: function (W, P, R, h, m, D, q) { var L = W.pratele(P), i, F = null, n = 0; for (i = 0; i < L.length; i++) if (L[i].dum && L[i].dum.vch && L[i].dum !== P.dum) { var d = W.blok(L[i], D, q).d; if (DOMA[d]) { F = L[i]; break; } n = n || L[i]; } if (F) return uvnitr('navsteva', F.dum, { jm: F }); return n && R(53) < 0.35 ? V_('navsteva_nikdo', dvere(n.dum), [['mava', 2], ['', 8], ['kouka', 3], ['', 6], ['drep', 4]], { jm: n }) : null; },
    voda: function (W, P, R, h) { var b = vyber(W.mista.studna, h, P.dum, 14), q = !b && vyber(W.breh, h, null, 30); return b ? V_('voda', W.predMistem(b, h), [['drep', 8], ['', 3], ['zaleva', 2]]) : q ? V_('voda', naBrehu(q, h), [['drep', 9], ['', 4], ['kouka', 2]]) : null; },
    tabor: function (W, P, R, h) { return V_('tabor', dvur(P.dum, 0.2 + R(20) * (P.dum.f - 0.4), 0.06, R(29) < 0.5 ? 0 : 1), [['drep', 12], ['', 3], [umi(W, P, 'busi') ? 'busi' : 'drep', 10], ['', 4], ['kouka', 2]]); },
    vyhlizi: function (W, P, R, h) { var q = vyber(W.louky, h, null, 12), q2 = vyber(W.louky, h + 5, q, 2, q); return q ? V_('vyhlizi', naPoli(q, h, '@louka'), [['kouka', 6], ['', 4], ['@k', 4, naPoli(q2 || q, h, '@louka'), 'mluvi'], ['kouka', 3], ['@k', 3, naPoli(q, h, '@louka'), '']]) : null; },
    kope_osada: function (W, P, R, h) { return umi(W, P, 'kope') ? V_('kope', dvur(P.dum, 0.3, -0.25, R(29) < 0.5 ? 0 : 1), [['kope', 18], ['', 4], ['kope', 16, posun(P.dum, 0.25, 0)], ['kouka', 2]]) : null; },
    nosi_drevo: function (W, P, R, h) { if (!umi(W, P, 'nese')) return null; var b = vyber(W.mista.ohniste, h, P.dum, 14), l = vyber(W.lesy, h, P.dum, 5); return b && l ? V_('rozvoz_drevo', W.predMistem(b, h), [['drep', 4], ['', 3], ['@k', 7, naPoli(l, h, '@les'), 'drep'], ['@kn', 2, W.predMistem(b, h), '']], { nes: 'nese' }) : null; }
  };
  var DOMA = mn('ranodoma vstava obed_doma vecere doma_vecer spi_po ukoly');

  /* ================= domluvené rozhovory =================
   * Okno = 10 minut. Pro každé okno se jednou spočítá, kdo s kým mluví; oba to mají z téhož výpočtu. */
  Wp.srazyOkna = function (D, w) {
    var W = this, kl = D * 144 + w, m = W.srazy.get(kl); if (m) return m; m = new Map(); W.srazy.set(kl, m); if (W.srazy.size > 14) W.srazy.delete(W.srazy.keys().next().value);
    if (w < 0 || w > 143) return m; var q = w * 2, L = W.seznam, i, j, zab = {}, chce = new Uint8Array(L.length);
    for (i = 0; i < L.length; i++) { var P = L[i]; if (P.zavren) continue; var b = W.blok(P, D, q); if (!b.v || b.b < q * 5 + 10 || W.blok(P, D, q + 1) !== b) continue; if (r1(P.h, D, 1000 + w) < 0.16 + P.spol * 0.5) chce[i] = 1; }
    for (i = 0; i < L.length; i++) if (chce[i] === 1) {
      var A = L[i], F = W.pratele(A), nej = null, ns = 0; for (j = 0; j < F.length; j++) { var Q = F[j]; if (chce[Q.n] !== 1 || (((A.h ^ Q.h) >>> 0) % 5 + w) % 5) continue; var s = r1(Math.min(A.h, Q.h) ^ Math.imul(Math.max(A.h, Q.h), 31), D * 144 + w); if (s > ns) { ns = s; nej = Q; } }
      if (!nej) continue; var mi = W.mistoSrazu(A, nej, hh(A.h ^ nej.h, D * 144 + w), zab); if (!mi) continue; chce[i] = chce[nej.n] = 2; var S = { a: A, b: nej, D: D, w: w, t1: (q + 2) * SLOT, h: hh(A.h ^ nej.h, w, D) };
      var va = { k: 'hovor', m: mi[0], kon: mi[0], sraz: S, jm: nej }, vb = { k: 'hovor', m: mi[1], kon: mi[1], sraz: S, jm: A }; m.set(A.id, va); m.set(nej.id, vb);
    }
    return m;
  };
  Wp.mistoSrazu = function (A, B, h, zab) {
    var W = this, a = A.dum || { x: 24, y: 24 }, b = B.dum || a, st = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, L = [], i, r = r1(h, 1);
    if (r < 0.34) L = W.nejake(['lavicka', 'molo']); else if (r < 0.5) L = W.nejake(['studna', 'kasna', 'lipa', 'kaplicka', 'ohniste']); else if (r < 0.66) L = W.nejake(['hospoda', 'kavarna', 'kolonial', 'pekarna', 'trziste']); else if (r < 0.84) L = [A.dum, B.dum].filter(function (d) { return d && d.vch && !d.vch.bok; });
    for (i = 0; i < 3; i++) {
      var c = vyber(L.length ? L : W.krize.length ? W.krize : W.nav.length ? W.nav : W.louky, h + i, st, 7); if (!c) { L = []; continue; } if (zab[c.id]) continue; zab[c.id] = 1;
      if (c.t === 'lavicka') return [sedak(c, 0), sedak(c, 1)];
      if (c.vch && c.vch.bok) continue; if (c.vch) { if (c.t === 'ohniste' || c.t === 'molo') { var o1 = W.uOhne(c, 1), o2 = W.uOhne(c, 8); if (c.t === 'molo') return [sedak(c, 0), sedak(c, 1)]; if (o1.misto == null || o2.misto == null) continue; return [o1, o2]; } var u = c.f > 1 ? 0.28 + r1(h, 2) * Math.max(0, c.f - 1.3) : 0.3, v = c.f > 1 ? 0.12 : -0.1, l = dvur(c, u, v, c.o ? 1 : 0), p = dvur(c, u + 0.36, v, c.o ? 0 : 1); return c.o ? [p, l] : [l, p]; }
      var kx = c.x + 0.5, ky = c.y + 0.5; if (W.cesta[c.p]) { kx += (h & 1) ? 0.27 : -0.27; ky += (h & 2) ? 0.27 : -0.27; } return [{ b: null, t: W.cesta[c.p] ? '@cesta' : '@naves', x: kx - 0.02, y: ky + 0.18, s: 0, p: c.p }, { b: null, t: W.cesta[c.p] ? '@cesta' : '@naves', x: kx + 0.18, y: ky - 0.02, s: 1, p: c.p }];
    }
    return null;
  };
  Wp.sraz = function (P, D, q) { return q < 0 || q > 287 ? null : this.srazyOkna(D, q >> 1).get(P.id) || null; };
  // kdy se sejdou a co si řeknou: [{t, d, kdo 0|1, text}]
  Wp.rec = function (S) {
    if (S.rec) return S.rec; var W = this, t = S.zac, o = [], n = 0, A = S.a, B = S.b, m = S.w * 10, z = [];
    if (A.dite) z.push('d'); else { z.push('o', 'o', 'o'); if (W.doba === 1) z.push('1', '1', '1'); if (A.sk === 'senior' || B.sk === 'senior') z.push('s', 's'); if (m > 1170) z.push('v', 'v'); if (A.pes || B.pes) z.push('p'); if (A.prace && B.prace) z.push('r'); }
    var pouz = {}; while (t < S.t1 - 14 && n < 12) { var h = hh(S.h, n), L = ROZ[z[h % z.length]], i = (h >>> 5) % L.length, k = 0; while (pouz[L[i][0][0][0]] && k++ < L.length) i = (i + 1) % L.length; var R_ = L[i], kdo = z[h % z.length] === 'p' ? (A.pes ? 1 : 0) : h >>> 4 & 1, j; pouz[R_[0][0][0]] = 1; for (j = 0; j < R_.length; j++) { var P = (kdo + j) % 2 ? B : A, x = R_[j][P.zena][((kdo + j) % 2 ? A : B).zena], d = 1.9 + x.length * 0.055; o.push({ t: t, d: d, kdo: (kdo + j) % 2, text: x }); t += d + 0.35; } t += 9 + r1(S.h, 50 + n) * 16; n++; }
    return S.rec = o;
  };

  /* ================= volba výjevu ================= */
  Wp.blokS = function (P, D, q) { // slavnost má přednost před vším kromě spánku a společných cest
    var W = this, b = W.blok(P, D, q); if (W.zal && b.d === 'spi' && !P.dite && W.mista.ohniste) { var tz = (D * DEN - casPam.posun * 3600 + q * 300) * 1000; if (tz >= W.zal - 3e5 && tz < W.zal + 144e5) { var n = P.pnB; if (!n || n.D !== D) n = P.pnB = { a: 0, b: 1440, d: 'prvni_noc', v: 1, D: D }; return n; } } if (W.slavi && !P.zavren && q >= 186 && q < 258 && b.d !== 'spi' && r1(P.h, D, 40) < 0.88 && b.d !== 'doma_vecer') { var t = (D * DEN - casPam.posun * 3600 + q * 300) * 1000; if (t >= W.slavi.od && t < W.slavi.do) { var s = P.slB; if (!s || s.D !== D) s = P.slB = { a: 930, b: 1290, d: 'slavnost', v: 1, D: D }; return s; } } return b;
  };
  function pokr(P, D, q, b) { return (b.d === 'skola' || (q + P.h % 6) % 6 !== 0) && r1(P.h, D * 288 + q, 77) < (b.d === 'skola' ? (q % 9 ? 1 : 0) : b.d === 'deti' ? 0.45 : b.d === 'rodinne' ? 0.85 : b.d === 'ranodoma' || b.d === 'nakup' ? 0.45 : 0.62); }
  Wp.zacatek = function (P, D, q) { var W = this, b, z = q; if (W.sraz(P, D, q)) return q & ~1; b = W.blokS(P, D, q); if (b.c || b.d === 'stin') { while (z > 0 && z * 5 > b.a && W.blokS(P, D, z - 1) === b) z--; return z; } while (z > 0 && z * 5 > b.a && pokr(P, D, z, b) && W.blokS(P, D, z - 1) === b && !W.sraz(P, D, z - 1)) z--; return z; };
  Wp.konecQ = function (P, D, q) { var W = this, b, z = q + 1; if (W.sraz(P, D, q)) return (q & ~1) + 2; b = W.blokS(P, D, q); if (b.c || b.d === 'stin') { while (z < 288 && W.blokS(P, D, z) === b) z++; return z; } var k = W.zacatek(P, D, q); while (z < 288 &&  W.blokS(P, D, z) === b && !W.sraz(P, D, z) && W.zacatek(P, D, z) === k) z++; return z; };
  function los2(W, P, R, h, m, D, q, ks, byl) { // losuje, dokud něco nevyjde; oblíbené věci povahy mají větší váhu
    var L = ZAKLAD[ks].slice(), ob = ks === 'nakup' || ks === 'rodinne' || ks === 'dvojice' || P.dite ? null : OBLIBA[P.pov], i, v, k; if (ob) ob.forEach(function (a) { L.push([a[0] * (ks === 'volno' ? 1.4 : ks === 'duchodce' ? 1 : 0.5), a[1]]); }); if (P.smutny && ks !== 'nakup') L.push([4, 'u_vody'], [4, 'vyklad'], [3, 'kocka']);
    if (byl) L = L.map(function (a) { var j = byl.indexOf(a[1]); return a[1] === 'doma' || a[1] === 'obchod' || a[1] === 'ohen' ? a : j < 0 ? a : [a[0] * (j === byl.length - 1 ? 0.02 : 0.15), a[1]]; });
    for (i = 0; i < 6; i++) { k = los(L, R(i)); if (P.vek < 6 && (k === 'basket' || k === 'ryby') || P.dum && (P.dum.t === 'bytovka' && (k === 'zahrada' || k === 'zpleje') && R(9) < 0.6)) continue; v = VOL[k] && VOL[k](W, P, R, h + i, m, D, q); if (v && v.m) { v.kod = k; return v; } L = L.filter(function (a) { return a[1] !== k; }); if (!L.length) break; }
    return VOL.prochazka(W, P, R, h, m) || W.doma(P, 'doma');
  }
  // čím se v tomhle bloku už bavil (poslední tři věci), ať se to hned neopakuje
  Wp.byly = function (P, D, z, b) { var W = this, r = [], n = 0, q = z; if (b.c || z * 5 <= b.a) return r; while (n < 3 && q * 5 > b.a) { q = W.zacatek(P, D, q - 1); if (W.blokS(P, D, q) !== b) break; if (!W.sraz(P, D, q)) { var k = W.volba(P, D, q).kod; if (k) r.unshift(k); n++; } } return r; };
  Wp.volba = function (P, D, z) {
    var kl = D * 300 + z, v = P.vol.get(kl); if (v) return v; v = this.volba_(P, D, z); v.h = hh(P.h, D * 288 + z); P.vol.set(kl, v); if (P.vol.size > 40) P.vol.delete(P.vol.keys().next().value); return v;
  };
  Wp.volba_ = function (P, D, z) {
    var W = this, s = W.sraz(P, D, z); if (s) return s; var b = W.blokS(P, D, z), H = hh(P.h, D * 288 + z), R = function (k) { return r1(H, k); }, h = hh(H, 99), m = z * 5, d = b.d, c, v;
    if (d === 'stin') { v = { k: b.ker, stin: b.za, i: b.i, za: b }; return v; }
    if (d === 'spi' || d === 'spi_dyl' || d === 'vstava' || d === 'obed_doma' || d === 'vecere' || d === 'doma_vecer' || d === 'ukoly') return W.doma(P, d); if (d === 'spi_po') return W.doma(P, 'odpocinek');
    if (P.zavren) return W.doma(P, 'doma'); if (d === 'prace') return W.vPraci(P, R, h); if (d === 'slavnost') return W.naSlavnosti(P, R, h);
    if (d === 'skola') { b = P.skola; if (b.t === 'skolka' && R(1) < 0.4 && m > 540) { v = VOL.pisek; return V_('honi', dvur(b, 0.3 + R(2) * (b.f - 0.6), 0.14), [['jasa', 2], ['', 2, posun(b, 0.3, 0)], ['drep', 8, posun(b, -0.2, 0.05)], ['mic', 5]], { beh: 1.4 }); } return uvnitr(b.t === 'skola' ? 'skola_uvnitr' : 'skolka_uvnitr', b); }
    if (d === 'prestavka') { b = P.skola; return V_('prestavka_skola', dvur(b, 0.3 + R(2) * (b.f - 0.6), 0.05 + R(3) * 0.2), [['jasa', 2], ['', 3], ['mluvi', 4], ['jasa', 3, posun(b, 0.4, 0)], ['mic', 6]], { beh: 1.5 }); }
    if (d === 'vede') { c = W.nejake(['detske_hriste', 'sad', 'kaplicka', 'psi_louka', 'studna']); b = P.prace; v = vyber(c, h, b, 8); c = v && v.vch ? W.predMistem(v, h) : null; if (!c) { v = vyber(W.louky, h, b, 6); c = v ? naPoli(v, h, '@louka') : dvur(b, 0.5, 0.1); } return V_('vede_zastup', c, [['', 8], ['mluvi', 6], ['kouka', 3], ['mava', 1.6], ['', 6]], { pomalu: 0.8 }); }
    if (d === 'vyzvedni') return V_('vyzvedava', dvere(b.b2), [['mava', 1.6], ['@dovnitr', 500]]); if (d === 'rohliky') return VOL.pecivo(W, P, R, h, m) || W.doma(P, 'doma'); if (d === 'kostel') return uvnitr('kostel', W.mista.kostel[0]); if (d === 'venceni') return VOL.venci(W, P, R, h) || W.doma(P, 'doma');
    if (d === 'snidane' || d === 'obed_ohen' || d === 'vecere_ohen') { c = W.uOhne(W.mista.ohniste[0], hh(P.h, 6)); return V_(d === 'snidane' ? 'snidane_ohen' : d === 'obed_ohen' ? 'obed_ohen' : 'ohen', c, c.misto == null ? [['', 20], ['pije', 6]] : [['sedizem', 25], ['pije', 7], ['sedizem', 20], ['mluvi_z', 4]]); }
    if (d === 'obed') { c = R(1); b = W.mista.hospoda && vyber(W.mista.hospoda, h, P.prace || P.dum, 9); if (b && c < 0.45) return uvnitr('obed_hospoda', b); if (c < 0.8) { b = vyber(W.nejake(['lavicka', 'altan', 'molo', 'kasna']), h, P.prace || P.dum, 6); if (b) return V_('obed_venku', sedak(b, h >>> 7), [['pije', 10], ['sedi', 30], ['mluvi_s', 3]]); v = vyber(W.nejake(['lipa', 'jablon']), h, P.prace || P.dum, 6); if (v) return V_('obed_venku', dvur(v, 0.3, -0.12), [['sedizem', 60]]); } return W.doma(P, 'obed_doma'); }
    if (P.sen && W.mista[P.sen] && R(60) < 0.55 && (d === 'volno' || d === 'duchodce' || d === 'deti' || d === 'doma_prace' || d === 'hledani' || d === 'osadnik' || d === 'vecer')) { b = vyber(W.mista[P.sen], 1, P.dum, 5); return b.t === 'lavicka' ? V_('sen', sedak(b, 0), [['sedi', 25], ['mluvi_s', 2]]) : V_('sen', W.predMistem(b, h), [['jasa', 2], ['', 6], ['kouka', 2], ['jasa', 1.5], ['', 8], ['mluvi', 4]]); }
    if (W.nove.length && R(61) < 0.12 + P.spol * 0.22 && m > 480 && m < 1200 && b.v) { var tz = (D * DEN - casPam.posun * 3600 + z * 300) * 1000; c = W.nove.filter(function (n) { return n.konec <= tz && tz - n.konec < 6 * 36e5; }); b = vyber(c, h, P.dum, 10); if (b) return V_('okukuje', dvur(b, 0.2 + R(20) * (b.f - 0.4), -0.1 - R(21) * 0.16, 2 + celem(b)), [['', 7], ['kouka', 3, null, podel(b)], ['mluvi', 4, null, celem(b)], ['jasa', 1.5, null, podel(b)], ['', 8]], { cil: b }); b = W.blokS(P, D, z); }
    if (d === 'prvni_noc' || d === 'sova') { b = W.mista.ohniste && vyber(W.mista.ohniste, 3, P.dum, 9); if (d === 'prvni_noc' && R(1) < 0.45) { v = VOL[los([[3, 'hvezdy'], [3, 'tabor'], [2, 'harmonika'], [2, 'seka'], [2, 'u_vody']], R(2))](W, P, R, h, 1380, D, z); if (v && v.m) return v; } if (!b) return W.doma(P, 'doma_vecer'); c = W.uOhne(b, h); return V_(d === 'sova' ? 'dlouho_vzhuru' : 'prvni_noc', c, [['sedizem', 35], ['pije', 8], ['sedizem', 25], ['mluvi_z', 4], ['kouka', 4]]); }
    if (d === 'ponocny') { c = W.nejake(['lampa', 'studna', 'kostel', 'radnice', 'hospoda', 'lipa', 'ohniste', 'kolonial', 'pekarna']); if (!c.length) c = W.domy(); b = vyber(c, h, null, 30); var b2_ = vyber(c, h + 1, b, 12, b) || b; if (!b) return W.doma(P, 'doma_vecer'); return V_('ponocny', W.predMistem(b, h), [['', 9], ['kouka', 3], ['@k', 12, W.predMistem(b2_, h), 'kouka'], ['', 5], ['@k', 8, W.predMistem(b, h), '']], { lucerna: 1, pomalu: 0.8 }); }
    if (d === 'vecer' && P.vek < 18) d = 'deti'; return los2(W, P, R, h, m, D, z, ZAKLAD[d] ? d : 'volno', W.byly(P, D, z, b));
  };
  Wp.naSlavnosti = function (P, R, h) { var W = this, q = vyber(W.nav.length ? W.nav : W.louky, h, null, 30); if (!q) return W.doma(P, 'doma'); var hr = P.pov === 'muzikant' && umi(W, P, 'harm'); return V_('slavnost', naPoli(q, h, '@naves'), hr ? [['harm', 50], ['mava', 1.5]] : R(1) < 0.5 ? [['jasa', 4], ['', 2], ['mluvi', 4], ['jasa', 6], ['pije', 6]] : [['mluvi', 6], ['pije', 7], ['jasa', 3], ['', 4]], { hudba: hr ? 1 : 0 }); };
  // kde člověk v daném okamžiku rozvrhu skončí (odtud vychází další výjev)
  Wp.kon = function (P, D, q) {
    var W = this; if (q < 0) { D--; q += 288; } var v = W.volba(P, D, W.zacatek(P, D, q)); if (!v.stin) return v; var L = W.kon(v.stin, D, q), m = L.m; if (L.uv || m.dv) return { m: m, uv: L.uv, k: L.k };
    var o = okolo(W, m, P, v.i, v.k, L); return { m: { b: m.b, t: m.t, x: m.x + o[0], y: m.y + o[1], s: m.s, p: m.p, pres: m.pres }, k: v.k === 'zastup' ? 'zastup_pauza' : v.k };
  };
  // rozestavení doprovodu kolem vedoucího
  function okolo(W, m, P, i, ker, v) {
    if (m.sed && i === 0 && m.b) return posun(m.b, m.misto % 2 ? -0.4 : 0.4, 0); var a, r, x, y, k; if (ker === 've_dvou' || m.misto != null) { for (k = 0; k < 4; k++) { r = [0.32, -0.32, 0.16, -0.16][k]; if (W.volnoU(m.x + (m.s === 0 ? 0 : r), m.y + (m.s === 0 ? r : 0), m.b)) return m.s === 0 ? [0, r] : [r, 0]; } return [0, 0]; } if (v && v.deka) return i % 2 ? [-0.06, -0.3 - i * 0.05] : [-0.3 - i * 0.04, 0.05];
    for (k = 0; k < 6; k++) { a = (i + k * 3) * 2.4 + 0.7; r = (ker === 'zastup' ? 0.32 + (i % 5) * 0.2 : 0.36 + (i % 2) * 0.12); x = m.x + Math.cos(a) * r; y = m.y + Math.sin(a) * r; if (W.volnoU(x, y, m.b)) return [Math.cos(a) * r, Math.sin(a) * r]; } return [0, 0];
  }

  /* ================= z výjevu časová osa =================
   * úsek: t0,t1 (s dne), tr (trasa) | x,y,s; a činnost, n co nese, u uvnitř, p mluví */
  Wp.sestav = function (P, D, z) {
    var W = this, e = W.konecQ(P, D, z), v = W.volba(P, D, z), t0 = z * SLOT, t1 = e * SLOT, sc = { P: P, D: D, z: z, t0: t0, t1: t1, v: v, L: [], arr: t1 }, L = sc.L; if (v.stin) return sc;
    var od = W.kon(P, D, z - 1), A = od.m, b = v.m, t = t0, stejne = A.x === b.x && A.y === b.y, h = v.h || hh(P.h, D * 288 + z), blk = W.blokS(P, D, z), vs = P.v * (v.pomalu || 1);
    if (!stejne || (od.uv && !v.uv)) { var zd = blk.d === 'prvni_noc' ? r1(h, 60) * 12 : v.sraz ? r1(h, 60) * 20 : v.k === 'vede_zastup' ? 5 : W.doba === 1 && z * 5 > 420 && z * 5 < 480 ? r1(h, 60) * 60 : r1(h, 60) * (blk.a === z * 5 ? 200 : 140); if (z === 0) zd = 0; if (zd > 1) { L.push({ t0: t, t1: t + zd, x: A.x, y: A.y, s: A.s, a: usedni(W, dal(W, P, od, A), A.x, A.y, A.sed), u: od.uv ? 1 : 0 }); sc.cekal = t + zd; t += zd; } }
    var nes = v.nes || (od.nak && v.uv && v.m.b === P.dum && umi(W, P, 'nese') ? 'nese' : ''); if (nes && !v.nes) sc.nakup = 1;
    if (!stejne) { var tr = W.trasa(A, b, P.bok); if (tr) { var vv = vs * (nes ? 0.9 : 1) * (v.k === 'beh' ? 1.5 : v.beh && P.dite ? 1.25 : 1) * (P.pov === 'ospalec' && blk.d === 'prace' && blk.a === z * 5 && blk.a < 600 ? 1.5 : 1), zb = (t1 - t) * 0.85; if (tr.len / vv > zb) vv = tr.len / zb; L.push({ t0: t, t1: t + tr.len / vv, tr: tr, v: vv, a: '', n: nes, u: 0, beh: vv > 0.7 }); t += tr.len / vv; } else if (z > 0) { L.push({ t0: t, t1: t1, x: A.x, y: A.y, s: A.s, a: '', u: od.uv ? 1 : 0 }); sc.sirotek = 1; return sc; } }
    sc.od = od; sc.arr = t; var S = v.sraz;
    if (S) { if (v.m === S.mA || S.a === P) S.pa = t; else S.pb = t; if (S.zac == null) { var X = S.a === P ? S.b : S.a; S.zac = 1e9; var o = W.sestav(X, D, z).arr; S.zac = Math.max(t, o) + 1.2; } else if (S.zac === 1e9) return sc; var zc = Math.min(S.zac, t1 - 5), po = usedni(W, b.sed ? 'sedi' : b.misto != null ? 'sedizem' : '', b.x, b.y, b.sed); if (zc > t) L.push({ t0: t, t1: zc, x: b.x, y: b.y, s: b.s, a: po, u: 0 }); L.push({ t0: zc, t1: t1, x: b.x, y: b.y, s: b.s, a: po || 'mluvi', ho: 1, u: 0 }); return sc; }
    if (v.uv) { L.push({ t0: t, t1: t1, x: b.x, y: b.y, s: b.s, a: '', u: 1 }); return sc; }
    var F = v.f || [['', 30]], x = b.x, y = b.y, i = 0, kde = b, kr = 0, s = b.s, dv = b.b && b.b.vch, daleko = 0;
    function stuj(d, a, u, n) { if (t >= t1) return; var p = 0; if (a === 'mluvi_s') { a = b.sed ? 'sedi' : 'mluvi'; p = 1; } else if (a === 'mluvi_z') { a = 'sedizem'; p = 1; } if (b.sed && kde === b && (a === 'pije' || a === 'kouka' || a === '')) a = 'sedi'; a = usedni(W, a, x, y, b.sed && kde === b); if (!UMIA(W, P, a)) a = ''; L.push({ t0: t, t1: Math.min(t1, t + d), x: x, y: y, s: s, a: a, u: u ? 1 : 0, p: p, n: n || '' }); t += d; }
    function dojdi(X, Y, n, V, pres) { var dx = X - x, dy = Y - y; if (Math.abs(dx) + Math.abs(dy) < 0.03 || t >= t1) return; var B = [x, y]; if (pres) B.push(pres.x, pres.y); B.push(X, Y); var tr = drah(B), vv = (V || vs) * (n ? 0.9 : 1); L.push({ t0: t, t1: Math.min(t1, t + tr.len / vv), tr: tr, v: vv, a: '', n: n || '', u: 0, beh: vv > 0.7 }); t += tr.len / vv; x = X; y = Y; }
    function daleka(c, n) { var tr = W.trasa(kde, c, P.bok); if (!tr) return; var vv = vs * (v.beh || 1) * (n ? 0.9 : 1); L.push({ t0: t, t1: Math.min(t1, t + tr.len / vv), tr: tr, v: vv, a: '', n: n || '', u: 0, beh: vv > 0.7 }); t += tr.len / vv; x = c.x; y = c.y; s = c.s; kde = c; }
    while (t < t1 && kr++ < 160) {
      var f = F[i % F.length], a = f[0], zb2 = t1 - t; i++;
      if (Math.abs(kde.x - b.x) + Math.abs(kde.y - b.y) > 0.02 && a.charAt(0) !== '@') { var tb = W.trasa(kde, b, P.bok); if (tb && tb.len / (vs * (v.beh || 1)) + f[1] + 5 > zb2) { daleka(b); stuj(1e9, ''); break; } }
      if (a === '@k' || a === '@kn') { sc.toula = 1; var tz = W.trasa(kde, b, P.bok), od1 = W.trasa(kde, f[2], P.bok), zp = W.trasa(f[2], b, P.bok), jak = vs * (v.beh || 1); if (!od1 || !zp || (od1.len + zp.len) / jak + f[1] + 4 > zb2) { if (kde !== b && tz) daleka(b); stuj(1e9, ''); break; } daleka(f[2], a === '@kn' ? 'nese' : ''); stuj(f[1], f[3] || ''); continue; }
      if (a === '@dovnitr') { if (!dv || !b.b) { continue; } if (zb2 < 26) { stuj(1e9, ''); break; } var d = Math.min(f[1], zb2 - 14); dojdi(dv.x, dv.y, v.nes && F[i % F.length][0] !== '@s' ? v.nes : ''); stuj(d, '', 1); if (F[i % F.length][0] === '@s') { i++; dojdi(b.x, b.y, v.nes); } else if (b.dv) { s = b.s; } else dojdi(b.x, b.y); s = b.s; continue; }
      if (f[1] + 3 > zb2) { if (kde === b) dojdi(b.x, b.y); s = f[3] == null ? s : f[3]; stuj(1e9, a.charAt(0) === '@' ? '' : a); break; }
      var tx = kde.x + (f[2] ? f[2][0] : 0), ty = kde.y + (f[2] ? f[2][1] : 0); if (f[2] && !W.volnoU(tx, ty, b.b)) { tx = kde.x; ty = kde.y; } dojdi(tx, ty, '', v.beh ? vs * v.beh : 0); s = f[3] == null ? kde.s : f[3]; stuj(f[1] * (0.8 + r1(h, 200 + kr) * 0.4), a);
    }
    if (kde !== b) sc.jinde = kde; return sc;
  };
  // než vyrazí dál, pokračuje v tom, co dělal
  function dal(W, P, od, A) { if (od.uv) return ''; if (A.sed) return 'sedi'; if (od.sraz) return A.misto != null ? 'sedizem' : ''; var f = od.f, i; if (f) for (i = 0; i < f.length; i++) if (f[i][0] && f[i][0].charAt(0) !== '@' && f[i][0].indexOf('_') < 0 && f[i][0] !== 'mava' && f[i][0] !== 'jasa' && !f[i][2]) return umi(W, P, f[i][0]) ? f[i][0] : ''; return ''; }
  // sedí se jen na sedáku (lavička, kašna, altán, molo); jinde na trávě na zemi a na dlažbě či cestě se stojí
  function usedni(W, a, x, y, sed) { if (sed || a !== 'sedi' && a !== 'cte' && a !== 'sedizem' && a !== 'spi') return a; if (dlazdeno(W, Math.floor(y) * N + Math.floor(x))) return ''; return a === 'spi' ? a : 'sedizem'; }
  function UMIA(W, P, a) { return !a || umi(W, P, a); }
  Wp.volnoU = function (x, y, b) { var X = Math.floor(x), Y = Math.floor(y); return this.jde(X, Y) || !!(b && b.vch && (!b.vch.bok || b.t === 'lavicka' || b.t === 'kasna' || b.t === 'altan') && x > b.x + 0.05 && y > b.y + 0.05 && x < b.x + b.w - 0.02 && y < b.y + b.h - 0.02 && (OTV[b.t] || (b.o ? b.x + b.w - x : b.y + b.h - y) < 0.55)); };
  Wp.vyjev = function (P, D, s) { // výjev platný v sekundě s; dva poslední se pamatují
    var a = P.sc; if (a && a.D === D && s >= a.t0 && s < a.t1) return a; a = P.sc2; if (a && a.D === D && s >= a.t0 && s < a.t1) return a; var W = this; a = W.sestav(P, D, W.zacatek(P, D, Math.floor(s / SLOT))); P.sc2 = P.sc; P.sc = a; return a;
  };
  function usek(sc, s) { var L = sc.L, i = sc.li | 0; if (i >= L.length || L[i].t0 > s) i = 0; while (i < L.length - 1 && L[i].t1 <= s) i++; sc.li = i; return L[i]; }

  var pom = { i: 0, s: 0 };
  // → out {x,y,s,a (činnost),u (uvnitř),jde,dr (ujeto),n (co nese),p (mluví),sc,ho}
  Wp.stav = function (P, D, s, out) {
    if (s < 0) { D--; s += DEN; } var W = this, sc = W.vyjev(P, D, s), v = sc.v; out.sc = sc; if (v.stin) return W.doprovod(P, D, s, v, out);
    var l = usek(sc, s); out.l = l; out.a = l.a; out.u = l.u; out.n = l.n || ''; out.p = l.p || 0; out.ho = l.ho || 0; out.beh = l.beh ? 1 : 0;
    if (l.tr) { pom.i = l.hi | 0; pom.s = out.s | 0; naTrase(l.tr, (s - l.t0) * l.v, pom); l.hi = pom.i; out.x = pom.x; out.y = pom.y; out.s = pom.s; out.jde = 1; out.dr = (s - l.t0) * l.v; out.v = l.v; } else { out.x = l.x; out.y = l.y; out.s = l.s; out.jde = 0; out.v = 0; } return out;
  };
  Wp.doprovod = function (P, D, s, v, out) {
    var W = this, V = v.stin, i = v.i, me = out.sc, r = v.k === 'zastup' ? 0.5 + (i >> 1) * 0.36 : v.k === 've_dvou' ? 0.04 : 0.34 * (i + 1), vv = V.v * (v.k === 'zastup' ? 0.8 : 1), zp = r / vv, st = W.stav(V, D, s - zp, out), L = out.sc, m = L.v.m; out.vsc = L; out.sc = me; if (L.v.stin) return out; if (v.k === 'zastup' && L.v.k !== 'vede_zastup') { out.u = 1; out.jde = 0; out.x = P.skola.vch.x; out.y = P.skola.vch.y; out.a = out.n = ''; return out; }
    out.ho = 0; out.n = ''; out.p = 0; if (st.u) return out;
    if (out.jde) { var bo = v.k === 've_dvou' ? 0.2 : v.k === 'zastup' && i & 1 ? 0.17 : 0; if (bo) { var X = out.x + DY[out.s] * bo, Y = out.y - DX[out.s] * bo; if (W.volnoU(X, Y, null)) { out.x = X; out.y = Y; } } return out; }
    if (out.l.t0 < L.arr || L.toula) { return out; }
    // rozejdou se kolem a před odchodem se zase seběhnou
    var o = okolo(W, m, P, i, v.k, L.v), d = Math.sqrt(o[0] * o[0] + o[1] * o[1]), ss = s - zp, ta = ss - L.arr, tk = L.t1 - ss, T = d / P.v, k = mez(Math.min(ta, tk) / T, 0, 1); out.x = m.x + o[0] * k; out.y = m.y + o[1] * k; if (L.v.f && L.v.f.length && out.l.a === 'sedi' && !(m.sed && i === 0)) out.a = 'sedizem';
    if (k < 1) { out.jde = 1; out.dr = d * k; out.v = P.v; out.a = ''; var zn = ta < tk ? 1 : -1, dx = o[0] * zn, dy = o[1] * zn; out.s = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); return out; }
    out.s = m.sed || v.k === 've_dvou' ? m.s : hh(P.h, Math.floor(ss / 23)) & 1; if (m.sed && i === 0) { out.a = 'sedi'; return out; } if (L.v.deka) { out.a = usedni(W, 'sedizem', out.x, out.y); return out; }
    var n = hh(P.h, Math.floor(ss / 9)); out.a = v.k === 've_dvou' ? (out.a === 'sedizem' && usedni(W, 'sedizem', out.x, out.y) ? 'sedizem' : n % 5 ? '' : 'mluvi') : P.dite ? ['drep', 'jasa', '', 'drep', 'mluvi', 'mic', 'jasa', ''][n % 8] : ['', 'mluvi', '', 'kouka'][n % 4]; if (!umi(W, P, out.a)) out.a = ''; return out;
  };

  /* ================= veřejné ================= */
  var svety = [], poslS = null, poslW = null;
  function podpis(S) { // nezáleží na pořadí řádků
    var a = 0, b = 0, n = 0; function p(s) { var h = hash(s); a = (a + h) | 0; b = (b + Math.imul(h ^ 0x5bd1e995, 0x9e3779b1)) | 0; n++; }
    S.budovy.forEach(function (o) { p(o.id + o.t + o.x + '.' + o.y + (o.o ? 'o' : '') + (o.hotovo ? 'h' + (o.konec || '') : o.stav === 'sbirka' ? 's' : o.stav === 'prestavuje' ? 'r' : '')); }); S.cesty.forEach(function (t, k) { p(k + t); }); S.obyvatele.forEach(function (o) { p(o.id + '|' + o.prace + '|' + (o.skola || '') + '|' + o.dum + '|' + (o.nalada < 45 ? 1 : 0) + o.jmeno); });
    (S.prani || []).forEach(function (q) { if (q.hotovo) p('p' + q.id); }); (S.splnena || []).forEach(function (q) { p('s' + q.kdo + q.t); }); p('d' + (S.doba || 4) + '|' + (S.seme == null ? '' : S.seme) + (S.slavi ? '|' + S.slavi.od : '') + (S.zricenina ? 'z' : '') + (M.texty ? 't' : '')); return a + ':' + b + ':' + n;
  }
  function svet(S) {
    if (S === poslS && poslW && poslW.T === terVnuceny) return poslW; var sig = podpis(S), i, W = null; for (i = 0; i < svety.length; i++) if (svety[i].sig === sig && svety[i].T === terVnuceny) { W = svety[i]; svety.splice(i, 1); break; }
    if (!W) { W = new Svet(S, sig); W.T = terVnuceny; } svety.unshift(W); if (svety.length > 2) svety.length = 2; W.seznam.forEach(function (P) { P.zive = 0; }); poslS = S; poslW = W; return W;
  }
  function slova(b, t) { if (b && b.hotovo === false) return PADY['@stavba']; return PADY[b ? b.t : t] || PADY[t] || PADY['@cesta']; }
  function velke(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function dopln(s, m, jm, D) { var p = m ? slova(m.b || null, m.t) : PADY['@naves'], kz = KAZDY[tyden(D)]; return s.replace(/\{(\w+)\}/g, function (c, k) { return k === 'jm' ? jm || 'někdo' : k === 'kazdy' ? kz : k === 'Kazdy' ? velke(kz) : p[k] || c; }); }
  function popisStavu(W, P, o) {
    var sc = o.sc, v = sc.v, D = sc.D, z = P.zena, jde = o.jde && !v.stin && o.l && o.l.t0 < sc.arr, L, t, m, k, h, jm, od = 0, blk;
    if (!v.stin && sc.od && !jde && o.l && o.l.t1 <= sc.arr && sc.cekal >= o.l.t1) { v = sc.od; od = 1; } // ještě dodělává to předchozí
    k = v.k; h = v.h || hh(P.h, sc.z); t = TX[k] || TX.prochazka; m = v.cil ? { b: v.cil } : v.m || (o.vsc && o.vsc.v.m); jm = v.jm ? v.jm.jmeno : ''; blk = W.blokS(P, D, sc.z);
    if (v.stin && o.vsc && o.u) { var vk = o.vsc.v.k; if (k === 's_rodinou' && TX[vk]) t = { '=': TX[vk === 'vyzvedava' ? 'skolka_uvnitr' : vk]['='], '?': TX[k]['?'] }; } if (k === 'zastup' && !o.jde && !o.u) t = TX.zastup_pauza;
    var dl = o.l ? o.l.t1 - o.l.t0 : 0; if (k === 'prace_uvnitr' && m && m.b && UVNITR[m.b.t]) t = { '=': UVNITR[m.b.t]['='], '>': t['>'], '?': UVNITR[m.b.t]['?'].concat(t['?']) }; if (k === 'nakup' && m && m.b && NAKUP[m.b.t]) t = { '=': NAKUP[m.b.t]['='], '>': t['>'], '?': NAKUP[m.b.t]['?'] }; if (k === 'doma' && P.dum && (P.dum.t === 'stan' || P.dum.t === 'vuz')) t = { '=': DOMA_TABOR['='], '>': t['>'], '?': DOMA_TABOR['?'] };
    if (jde && dl < 5) jde = false; if (jde && sc.nakup) { t = TX.domu_s_nakupem; L = t['=']; } else if (jde && v.nes && /^(rozvoz|mouka)/.test(k)) L = t['=']; else if (jde && blk.d === 'prace' && blk.a !== sc.z * 5 && !v.nes) L = JDE_ZPET; else if (jde) L = t['>'] || (m && m.b && m.b === P.dum ? TX.doma['>'] : JDE); else if (!od && v.sraz && !o.ho) L = TX.ceka['='].slice(0, 1); else L = t['='];
    var Q = t['?'] || JDE_PROC; return { cinnost: k, veta: dopln(vyberVetu(L, h % L.length, z, sc.z * 5), m, jm, D), duvod: dopln(vyberVetu(Q, (h >>> 7) % Q.length, z, sc.z * 5), m, jm, D) };
  }
  var JDE_ZPET = [['Vrací se {do}.', 'Vrací se {do}.'], ['Jde zpátky {do}.', 'Jde zpátky {do}.']], JDE_PROC = [['Má to tak v plánu.', 'Má to tak v plánu.']], OUT = {};
  function clovek(S, id, now) { var W = svet(S), P = W.L.get(id); if (!P) return null; var c = cas(now); W.stav(P, c.den, c.s, OUT); return { W: W, P: P, c: c, o: OUT }; }
  function bublina(W, sc, s, P) { var S = sc.v.sraz; if (!S || S.zac == null || s < S.zac) return null; var R_ = W.rec(S), i; for (i = 0; i < R_.length; i++) if (s >= R_[i].t && s < R_[i].t + R_[i].d) return (R_[i].kdo ? S.b : S.a) === P ? R_[i] : { druhy: 1 }; return null; }
  function kde(S, id, now) {
    var q = clovek(S, id, now); if (!q) return null; var o = q.o, v = o.sc.v, d = popisStavu(q.W, q.P, o), m = v.cil ? { b: v.cil } : v.m || o.vsc && o.vsc.v.m, b = m && m.b, s = [], bu = bublina(q.W, o.sc, q.c.s, q.P); if (v.jm) s.push(v.jm.id); if (v.stin) s.push(v.stin.id);
    return { x: o.x, y: o.y, smer: o.s, cinnost: v.k, poza: o.a, nese: o.n, uvnitr: !!o.u, cil: b ? { id: b.id, typ: b.t } : m && m.t ? { id: null, typ: m.t } : null, s: s, text: bu && bu.text || '', veta: d.veta, duvod: d.duvod, faze: o.u ? 'uvnitr' : o.jde ? 'jde' : 'dela' };
  }
  function popis(S, id, now) { var k = kde(S, id, now); return k && { cinnost: k.cinnost, veta: k.veta, duvod: k.duvod, s: k.s, cil: k.cil, uvnitr: k.uvnitr }; }
  function vzhled(S, id) { if (typeof S === 'string') { id = S; S = poslS; } if (!S) return null; var W = svet(S), P = W.L.get(id); return P ? vzhledO(W, P) : null; }
  // svítí se v domě? (někdo je doma a nespí) Obchody a služby: je tam někdo v práci.
  function sviti(S, dum, now) {
    var W = svet(S), b = W.b.get(typeof dum === 'string' ? dum : dum.id); if (!b || !b.hotovo) return false; var u = Math.floor(now / 15000); if (b.svT === u) return b.sv; b.svT = u; var c = cas(now), q = Math.floor(c.s / SLOT), i, P, r = false, L = b.lidi || [];
    for (i = 0; i < L.length && !r; i++) { P = L[i]; var d = W.blokS(P, c.den, q).d; if (/^spi|ponocny|sova|prvni/.test(d)) continue; var o = W.stav(P, c.den, c.s, OUT); r = !!o.u && Math.abs(o.x - b.vch.x) + Math.abs(o.y - b.vch.y) < 0.1; }
    if (!r && T_(b.t).mist) for (i = 0; i < b.prace.length && !r; i++) { P = W.L.get(b.prace[i]); if (P && W.blokS(P, c.den, q).d === 'prace') r = true; } return b.sv = r;
  }
  // předpočítá výjevy po dávkách; vrátí, kolik jich ještě chybí
  function davka(S, now, ms) {
    var W = svet(S), c = cas(now), L = W.seznam, t = performance.now(), i, P, a, zb = 0, hot = 0, lim = ms || 2;
    for (i = 0; i < L.length; i++) { P = L[i]; a = P.sc; if (a && a.D === c.den && c.s >= a.t0 && c.s < a.t1) continue; a = P.sc2; if (a && a.D === c.den && c.s >= a.t0 && c.s < a.t1) continue; if (hot && performance.now() - t >= lim) { zb++; continue; } W.vyjev(P, c.den, c.s); hot++; }
    if (zb || c.s > DEN - 400) return zb; var z = (Math.floor(c.s / SLOT) + 1) * SLOT + 1, kl = c.den * 1000 + Math.floor(z / SLOT), k = W.pripr === kl ? W.priI : 0; W.pripr = kl; // zbylý čas: připravit příštích pět minut
    for (; k < L.length && performance.now() - t < lim * 0.6; k++) { P = L[k]; W.pratele(P); W.program(P, c.den); if (z > DEN - 2) continue; a = P.sc; if (!(a && a.D === c.den && z >= a.t0 && z < a.t1)) { W.vyjev(P, c.den, z); } } W.priI = k; return 0;
  }
  function program(S, id, now) { var q = clovek(S, id, now); if (!q) return null; return q.W.program(q.P, q.c.den).map(function (b) { return { od: b.a, do: b.b, druh: b.d, nazev: NAZVY[b.d] || (b.ker === 've_dvou' ? 'Večer ve dvou' : b.ker === 'zastup' ? 'Vycházka' : 'S rodinou') }; }); }
  var NAZVY = { spi: 'Spánek', spi_dyl: 'Vyspává', spi_po: 'Odpolední šlofík', vstava: 'Vstávání', ranodoma: 'Doma', prace: 'Práce', doma_prace: 'Práce kolem domu', skola: 'Škola', prestavka: 'Velká přestávka', ukoly: 'Úkoly', obed: 'Oběd venku', obed_doma: 'Oběd doma', obed_ohen: 'Oběd u ohně', nakup: 'Nákup', rohliky: 'Pro rohlíky', volno: 'Volno', vecere: 'Večeře', vecere_ohen: 'Večeře u ohně', vecer: 'Večer mezi lidmi', ohen_vecer: 'Večer u ohně', doma_vecer: 'Večer doma', dvojice: 'Procházka ve dvou', deti: 'Hraní venku', vyzvedni: 'Cesta pro děti', rodinne: 'S rodinou', venceni: 'Venčení', duchodce: 'Obchůzka po vsi', snidane: 'Snídaně u ohně', osadnik: 'Práce v táboře', hledani: 'Hledání práce', vede: 'Vycházka s dětmi', kostel: 'Kostel', slavnost: 'Slavnost', sova: 'Dlouho vzhůru', prvni_noc: 'První noc', ponocny: 'Ponocný' };
  M.den = {
    kde: kde, popis: popis, vzhled: vzhled, sviti: sviti, davka: davka, program: program, cas: cas,
    pratele: function (S, id) { var W = svet(S), P = W.L.get(id); return P ? W.pratele(P).map(function (q) { return q.id; }) : []; }, rodina: function (S, id) { var W = svet(S), P = W.L.get(id); return P ? P.rodina.filter(function (q) { return q !== P; }).map(function (q) { return q.id; }) : []; },
    teren: function (t) { terVnuceny = t; }, _: { svet: svet, bublina: bublina, popisStavu: popisStavu, naTrase: naTrase, umi: umi, TX: TX, ROZ: ROZ, PADY: PADY, r1: r1, hh: hh, hash: hash, VOL: VOL, OTEVR: OTEVR, T_: T_, vzhledO: vzhledO }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M.den;
})(typeof globalThis !== 'undefined' ? globalThis : window);
;
/* 40_obrazy.js */
/* Městečko – obrázky: atlasy, náhrady za chybějící, stromy, drobné ikony */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  var R = 2;                       // pixelů obrázku na 1 px světa
  var K = 48, L = 24;              // půl šířky a půl výšky dlaždice
  var posluchaci = [], cesta = '', kat = null, denni = [], nocni = [], zaloha = {}, bezi = null, ikonyImg = [];

  function platno(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
  function hash(x, y, s) { var n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul((s | 0) + 17, 2147483629); n = Math.imul(n ^ (n >>> 13), 1274126177); n ^= n >>> 16; return (n >>> 0) / 4294967296; }
  function zmena(co) { posluchaci.slice().forEach(function (f) { try { f(co); } catch (e) { setTimeout(function () { throw e; }); } }); }

  /* ---------- kolik paměti smíme ----------
     celkem = obrázky + plátna + postavy (MB), obr = nejvíc obrázků, dily = díly krajiny. Safari stránku nad svým stropem bez varování zavře. */
  var TRIDA = (function () { var n = navigator, s = window.screen || {}, m = Math.min(s.width || 9999, s.height || 9999), d = n.maxTouchPoints > 0; return m < 600 ? 'telefon' : d ? 'ipad' : 'pocitac'; })();
  var MEZE = { telefon: { celkem: 270, obr: 135, dily: 34, prehled: 0.18 }, ipad: { celkem: 345, obr: 165, dily: 54, prehled: 0.2 }, pocitac: { celkem: 560, obr: 230, dily: 90, prehled: 0.25 } }[TRIDA], UBER = [1, 0.8, 0.65, 0.5];
  /* Šetření 0–3 si pamatuje tohle zařízení: přidá se, když systém paměť vzal (prázdné plátno, ztracený obrázek, zabitá stránka), po třech dnech klidu o stupeň ubude. */
  var KLIC = 'tuk:mesto:pamet', us = { u: 0, t: 0, zije: 0, proc: '' }, usT = -1e9, tep = 0;
  function usCti() { try { var j = JSON.parse(localStorage.getItem(KLIC) || 'null'); if (j && j.u >= 0 && j.u <= 3) us = { u: j.u | 0, t: +j.t || 0, zije: +j.zije || 0, proc: String(j.proc || '') }; } catch (e) {} }
  function usPis() { try { localStorage.setItem(KLIC, JSON.stringify(us)); } catch (e) {} }
  function setri(proc) { var t = performance.now(); if (t - usT < 20000) return false; usT = t; us.proc = proc; us.t = Date.now(); if (us.u < 3) us.u++; usPis(); if (window.console) console.warn('Městečko šetří paměť, stupeň ' + us.u + ': ' + proc); zmena('uspora'); return true; }
  function tepej() { us.zije = document.hidden ? 0 : Date.now(); usPis(); }
  // stránka se hlásí, dokud je vidět; zůstane-li po ní čerstvé hlášení, nezavřel ji hráč, ale systém
  function hlidej(jede) {
    clearInterval(tep); tep = 0; ['pagehide', 'pageshow', 'visibilitychange'].forEach(function (j) { (j === 'visibilitychange' ? document : window).removeEventListener(j, naTep); });
    if (!jede) { us.zije = 0; usPis(); return; }
    usCti(); if (us.zije && Date.now() - us.zije < 6e5 && Date.now() >= us.zije) setri('systém stránku zavřel'); else if (us.u && Date.now() - us.t > 2592e5) { us.u--; us.t = Date.now(); }
    tepej(); tep = setInterval(tepej, 10000); ['pagehide', 'pageshow', 'visibilitychange'].forEach(function (j) { (j === 'visibilitychange' ? document : window).addEventListener(j, naTep); });
  }
  function naTep(e) { if (e.type === 'pagehide') { us.zije = 0; usPis(); } else tepej(); }
  function meze() { var k = UBER[us.u]; return { trida: TRIDA, uspora: us.u, proc: us.proc, celkem: MEZE.celkem * k, obr: MEZE.obr * k, dily: MEZE.dily * k, prehled: MEZE.prehled }; }
  var ostatni = 0;         // plátna, díly a postavy (hlásí 45_kresli.js); obrázky smějí jen zbytek
  function maxObr() { var m = meze(); return Math.max(60 * UBER[us.u], Math.min(m.obr, m.celkem - ostatni)); }

  /* ---------- atlasy ---------- */
  var zmHlas = 0;
  function zahod(i) { if (!i) return; i.onload = i.onerror = null; try { i.src = ''; i.removeAttribute('src'); } catch (e) {} }      // rozbalený obrázek uvolnit hned, nečekat na úklid prohlížeče
  // rozbalit; když to systém odmítne (málo paměti), zkusit znovu a začít šetřit
  function rozbal(i, dal, znovu) { if (!i.decode) { dal(); return; } i.decode().then(dal, function () { if (document.hidden) { dal(); return; } if (znovu > 0) { setTimeout(function () { rozbal(i, dal, znovu - 1); }, 500); return; } if (i.naturalWidth) setri('obrázek nešel rozbalit'); dal(); }); }
  function Obr(url) { this.url = url; this.img = null; this.ok = false; this.pokus = 0; this.slib = null; }
  Obr.prototype.nacti = function () {
    var o = this;
    if (o.slib) return o.slib;
    o.slib = new Promise(function (hotovo) {
      var i = new Image();
      i.decoding = 'async';
      i.onload = function () {
        rozbal(i, function () { if (o.ceka !== i) return; o.ceka = null; o.img = i; o.ok = true; o.pokus = 0; o.t = cas; hotovo(true); clearTimeout(zmHlas); zmHlas = setTimeout(zmena, 30); }, 2);   // víc listů naráz = jedno překreslení
      };
      i.onerror = function () {
        o.slib = null;
        if (++o.pokus < 5) setTimeout(function () { o.nacti().then(hotovo); }, 800 * o.pokus * o.pokus); else hotovo(false);
      };
      o.ceka = i; i.src = o.url;
    });
    return o.slib;
  };
  Obr.prototype.znovu = function () { this.pust(); return this.nacti(); };
  Obr.prototype.pust = function () { zahod(this.img); zahod(this.ceka); this.img = this.ceka = null; this.ok = false; this.slib = null; };
  Obr.prototype.mb = function () { return this.ok && this.img ? this.img.naturalWidth * this.img.naturalHeight / 262144 : 0; };

  function nacti(c) {
    if (c != null) cesta = c;
    if (bezi) return bezi;
    bezi = fetch(cesta + 'mesto-atlas.json?v=66c76a1343').then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (j) {
      kat = j;
      var q = j.v ? '?v=' + j.v : '';
      denni = j.a.map(function (u) { return new Obr(cesta + u + q); });
      nocni = (j.n || []).map(function (u) { return new Obr(cesta + u + q); });
      if (j.ikony) ikonyImg = (j.ikony.l || [j.ikony.u]).map(function (u) { return new Obr(cesta + u + q); });   // stáhnou se, až je nabídka potřebuje
      zmena('katalog');
      // první atlas = běžné věci, ostatní až když je někdo potřebuje
      return Promise.all([0, j.trava, j.voda, j.povrch && j.povrch.a, j.zivi && j.zivi.a].filter(function (i) { return i != null && denni[i]; }).map(function (i) { return denni[i].nacti(); })).then(function () { return true; });
    }).catch(function () { bezi = null; zmena('katalog'); return false; });
    return bezi;
  }
  // → {img,x,y,w,h,kx,ky,m} | null (neexistuje) | false (ještě se načítá)
  function dej(id, jenHotove) {
    if (!kat) return bezi ? false : null;      // katalog je na cestě: počkat, jinak by se pro celé město zbytečně malovaly náhradní domky (60 MB)
    var z = kat.s[id];
    if (!z) return null;
    var o = denni[z.a];
    if (o.ok) o.t = cas; else if (jenHotove) return o.pokus >= 5 ? null : o.slib ? false : undefined;
    if (!o.ok) { if (o.pokus >= 5) return null; o.nacti(); return false; }
    if (z.img !== o.img) { z.img = o.img; z.m = R * (z.z || 1); }
    return z;
  }
  function noc(id) {
    var a = kat && kat.s[id] && kat.s[id].noc, z = kat && kat.ns && (kat.ns[id] || (a && kat.ns[a]));
    if (!z) return null;
    var o = nocni[z.a]; o.t = cas;
    if (!o.ok) { if (o.pokus < 5) o.nacti(); return null; }
    if (z.img !== o.img) { z.img = o.img; z.m = R * (z.z || 1); }
    return z;
  }
  // hotové textury krajiny a list živých; null = kresli náhradu
  function list(jm) { var i = kat && kat[jm]; if (i == null) return null; var o = denni[i.a == null ? i : i.a]; if (!o) return null; if (jm === 'zivi_hd' && !o.ok && !o.slib && (us.u > 1 || atlasyMB() + Math.max(hdMB, 30) + 27 > maxObr())) return null;   // ostrá zvířata a vozy jen když se vejdou, jinak stačí běžná
    o.t = cas; if (!o.ok) { if (o.pokus < 5) o.nacti(); return null; } return { img: o.img, s: i.s, d: i.d }; }
  // ostré obrázky pro přiblížení (domy, stromy, kvítí; '#trava', '#cesta'… = podklady země, '#…'.s = místa v listu).
  // Vejdou se vždy pod společný strop paměti; co se nevejde ani po úklidu nepoužitých, kreslí se v běžném rozlišení.
  var hdMam = new Map(), hdMB = 0, hdNac = 0, hdHlas = 0, hdNe = null;   // hdNe = stavby daleko od středu, na které už místo nezbylo (určuje 45)
  function hdPryc(id, e) { hdMam.delete(id); hdMB -= e.mb; if (!e.ok && !e.zle) hdNac--; zahod(e.img); e.z = null; }
  function hdMax() { return Math.max(us.u > 2 ? 12 : 22, maxObr() - atlasyMB()); }
  function hdVel(id) { var k = kat && kat.hd && kat.hd[id]; return k ? k.w * k.h / 262144 : 0; }
  function hdHotovo() { if (!hdHlas) hdHlas = setTimeout(function () { hdHlas = 0; zmena('hd'); }, 40); }   // víc obrázků naráz = jedno překreslení
  // ostré obrázky předáváme grafice po jednom; všechny naráz by při přiblížení na chvilku zastavily obraz
  var dotek = [], dotP = null;
  function dotkni() { var d = dotek[0]; if (!d) return; if (!dotP) dotP = platno(4, 4).getContext('2d'); try { if (d[0].naturalWidth) dotP.drawImage(d[0], 0, 0, 4, 4); } catch (e) {} dotek.shift(); d[1](); if (dotek.length) setTimeout(dotkni, 10); }
  function hd(id) {
    var k = kat && kat.hd && kat.hd[id], h = hdMam.get(id), t = performance.now(), ne = hdNe && hdNe.has(id); if (!k || us.u > 2) return null;
    if (!h) {
      if (ne) return null; var mb = hdVel(id), max = hdMax();
      if (hdMB + mb > max) { Array.from(hdMam.entries()).sort(function (a, b) { return a[1].t - b[1].t; }).forEach(function (e) { if (hdMB + mb > max * 0.9 && t - e[1].t > 1800) hdPryc(e[0], e[1]); }); if (hdMB + mb > max) return null; }
      h = { img: null, ok: false, zle: false, t: t, z: null, mb: mb }; hdMam.set(id, h); hdMB += mb; hdNac++; var i = new Image(); i.decoding = 'async';
      i.onload = function () { var f = function () { if (hdMam.get(id) !== h) return; h.z = { img: i, x: 0, y: 0, w: k.w, h: k.h, kx: k.kx, ky: k.ky, m: k.m || 4, s: k.s, o: /@o$/.test(id) ? 1 : 0 }; h.ok = true; hdNac--; hdHotovo(); }; rozbal(i, function () { dotek.push([i, f]); if (dotek.length === 1) setTimeout(dotkni, 0); }, 1); };
      i.onerror = function () { h.zle = true; hdNac--; hdHotovo(); setTimeout(function () { if (hdMam.get(id) === h) hdPryc(id, h); }, 15000); };
      i.src = cesta + k.u + (kat.v ? '?v=' + kat.v : ''); h.img = i;
    }
    if (!ne) h.t = t; return h.ok ? h.z : null;
  }
  function hdCeka(id) { if (id == null) return hdNac; var h = hdMam.get(id); return !!h && !h.ok && !h.zle; }
  /* Paměť: v ní zůstává, co stojí ve městě; ostatní atlasy (nabídka stavění, jiné doby) po chvíli pryč. */
  var cas = 0, drzi = new Map(), uklizec = 0;
  var atMB = 0, atT = -1; function atlasyMB() { var t = performance.now(); if (t - atT < 200) return atMB; atT = t; atMB = 0; denni.forEach(function (o) { atMB += o.mb(); }); nocni.forEach(function (o) { atMB += o.mb(); }); return atMB; }
  function pamet() { return Math.round((atlasyMB() + hdMB) * 10) / 10; }
  function drz(kdo, ids) { if (ids) drzi.set(kdo, ids); else drzi.delete(kdo); if (ids && kat) for (var i in ids) if (ids[i]) dej(i); if (!uklizec) uklizec = setInterval(uklid, 5000); if (!drzi.size) { clearInterval(uklizec); uklizec = 0; } }
  function uklid() {
    for (var zk in zaloha) if (performance.now() - zaloha[zk].t > 30000) { zaloha[zk].img.width = 1; if (zaloha[zk].n) zaloha[zk].n.img.width = 1; delete zaloha[zk]; }
    atT = -1; if (kat && kat.zivi_hd) { var zh = denni[kat.zivi_hd.a]; if (zh && zh.ok && (atlasyMB() + hdMB > maxObr() + 2 || us.u > 1)) pust(zh, kat.s); }
    cas += 5; if (!kat) return; var nech = new Set(), i; ['voda'].forEach(function (k) { if (kat[k] != null) nech.add(kat[k]); }); for (i in kat) if (i !== 'zivi_hd' && i !== 'lopaty' && kat[i] && kat[i].a != null && typeof kat[i].a === 'number') nech.add(kat[i].a);
    drzi.forEach(function (d) { for (var k in d) if (d[k] && kat.s[k]) nech.add(kat.s[k].a); });
    var MB = pamet(), mx = maxObr(); denni.forEach(function (o, k) { if (o.ok && !nech.has(k) && cas - (o.t || 0) > (MB > mx * 0.7 ? 10 : 45)) pust(o, kat.s); });
    nocni.forEach(function (o) { if (o.ok && cas - (o.t || 0) > 25) pust(o, kat.ns); });
    // pořád moc: pryč i s tím, co ve městě stojí, ale na obrazovce už chvíli není (vrátí se samo, až bude vidět)
    if (pamet() > mx) { var st = []; ['povrch', 'voda', 'zivi'].forEach(function (k) { var i = kat[k]; if (i != null) st.push(i.a == null ? i : i.a); }); hdUklid(3000); denni.concat(nocni).filter(function (o, k) { return o.ok && st.indexOf(k) < 0 && cas - (o.t || 0) >= 15; }).sort(function (a, b) { return a.t - b.t; }).forEach(function (o) { atT = -1; if (pamet() > mx * 0.95) pust(o, nocni.indexOf(o) < 0 ? kat.s : kat.ns); }); }
  }
  function hdUklid(ms) { var t = performance.now(); hdMam.forEach(function (e, id) { if (t - e.t > ms) hdPryc(id, e); }); }
  function pust(o, s) { for (var k in s) if (s[k].img === o.img) s[k].img = null; o.pust(); atT = -1; }
  function pustList(jm) { var i = kat && kat[jm], o = i != null && denni[i.a == null ? i : i.a]; if (o && o.ok) pust(o, kat.s); }
  // jen stáhnout do mezipaměti prohlížeče, nerozbalovat → true, když se opravdu stahuje
  function predem(id) { var z = kat && kat.s[id], o = z && denni[z.a]; if (!o || o.ok || o.slib || o.pred) return false; o.pred = 1; fetch(o.url).then(function (r) { return r.blob(); }).catch(function () { o.pred = 0; }); return true; }
  // účet: každý rozbalený obrázek a plátno tohoto modulu [skupina, jméno, šířka, výška]
  function ucet() {
    var v = []; function ob(sk) { return function (o) { if (o.ok && o.img) v.push([sk, o.url.split('/').pop().split('?')[0], o.img.naturalWidth, o.img.naturalHeight]); else if (o.ceka && o.ceka.naturalWidth) v.push([sk, 'čeká', o.ceka.naturalWidth, o.ceka.naturalHeight]); }; } function pl(j, c) { if (c && c.width > 1) v.push(['plátna', j, c.width, c.height]); }
    denni.forEach(ob('atlasy')); nocni.forEach(ob('noční')); ikonyImg.forEach(ob('ikony')); hdMam.forEach(function (e, id) { if (e.img && e.img.naturalWidth) v.push(['ostré', id, e.img.naturalWidth, e.img.naturalHeight]); });
    for (var k in zaloha) { pl('náhrada ' + k, zaloha[k].img); if (zaloha[k].n) pl('náhrada ' + k, zaloha[k].n.img); } if (les) pl('les', les.img); if (drob) pl('drobné', drob.img); return v;
  }
  function ma(id) { return !!(kat && kat.s[id]); }
  // iOS umí obrázky v paměti zahodit – po návratu ověříme a případně načteme znovu
  function over() {
    denni.concat(nocni).forEach(function (o) { if (o.ok && !(o.img && o.img.complete && o.img.naturalWidth)) o.znovu(); });
  }

  /* ---------- kreslení v dlaždicích ---------- */
  function P(x, y, v) { return [(x - y) * K, (x + y) * L - (v || 0)]; }
  function mnoho(c, body, barva, obrys) {
    c.beginPath();
    for (var i = 0; i < body.length; i++) c[i ? 'lineTo' : 'moveTo'](body[i][0], body[i][1]);
    c.closePath();
    if (barva) { c.fillStyle = barva; c.fill(); }
    if (obrys) { c.strokeStyle = obrys; c.stroke(); }
  }
  function kruh(c, x, y, r, b, ry) { c.beginPath(); c.ellipse(x, y, r, ry || r, 0, 0, 6.2832); c.fillStyle = b; c.fill(); }

  /* ---------- náhradní stromy a ozdoby ---------- */
  var STROMY = { smrk: 1, lipa: 1, briza: 1, jablon: 1, ker: 1 };
  function koruna(c, cx, cy, r, ry, tm, st, sv, s, n) {
    var i, a, q;
    for (i = 0; i < n; i++) { a = hash(i, s, 1) * 6.283; q = Math.sqrt(hash(i, s, 2)); kruh(c, cx + Math.cos(a) * r * q * 0.72 + 1.5, cy + Math.sin(a) * ry * q * 0.72 + 2.5, r * 0.42, tm); }
    for (i = 0; i < n; i++) { a = hash(i, s, 3) * 6.283; q = Math.sqrt(hash(i, s, 4)); kruh(c, cx + Math.cos(a) * r * q * 0.66 - 1, cy + Math.sin(a) * ry * q * 0.66 - 1, r * 0.34, st); }
    for (i = 0; i < n * 2; i++) { a = hash(i, s, 5) * 6.283; q = Math.sqrt(hash(i, s, 6)); kruh(c, cx - r * 0.2 + Math.cos(a) * r * q * 0.55, cy - ry * 0.26 + Math.sin(a) * ry * q * 0.5, r * (0.1 + 0.1 * hash(i, s, 7)), sv); }
  }
  function strom(c, id, s) {               // počátek = zadní roh dlaždice 1×1, pata uprostřed (0,24)
    var x = 0, y = 25, i;
    c.save();
    c.translate(x + 11, y - 5); c.scale(1, 0.42); c.rotate(-0.12);
    var g = c.createRadialGradient(0, 0, 2, 0, 0, id === 'ker' ? 19 : 32); g.addColorStop(0, 'rgba(28,46,30,.42)'); g.addColorStop(0.6, 'rgba(28,46,30,.26)'); g.addColorStop(1, 'rgba(28,46,30,0)');
    c.fillStyle = g; c.fillRect(-34, -34, 68, 68); c.restore();
    if (id === 'smrk') {
      c.fillStyle = '#6d4c35'; c.fillRect(x - 3, y - 11, 6, 12);
      for (i = 0; i < 5; i++) {
        var w = 24 - i * 4.4, yy = y - 9 - i * 15, h = 25;
        var gr = c.createLinearGradient(x - w, 0, x + w, 0); gr.addColorStop(0, '#5f9a5a'); gr.addColorStop(0.45, '#437f4c'); gr.addColorStop(1, '#2c5f42');
        c.beginPath(); c.moveTo(x, yy - h);
        c.quadraticCurveTo(x + w * 0.35, yy - h * 0.35, x + w, yy);
        for (var k = 0; k < 6; k++) { var xa = x + w - (k + 0.5) * w / 3, xb = x + w - (k + 1) * w / 3; c.quadraticCurveTo(xa, yy + 6 - Math.abs(xb - x) * 0.05, xb, yy + (k < 5 ? 1.5 : 0)); }
        c.quadraticCurveTo(x - w * 0.35, yy - h * 0.35, x, yy - h);
        c.fillStyle = gr; c.fill();
        c.strokeStyle = 'rgba(214,236,160,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(x - 1, yy - h + 3); c.quadraticCurveTo(x - w * 0.36, yy - h * 0.32, x - w * 0.86, yy - 1); c.stroke();
      }
    } else if (id === 'ker') {
      koruna(c, x, y - 11, 17, 12, '#3f7440', '#5b9650', '#86bb62', s + 9, 14);
    } else if (id === 'briza') {
      c.strokeStyle = '#e9e6dc'; c.lineWidth = 4.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x - 2, y - 25, x + 1, y - 52); c.stroke();
      c.strokeStyle = '#5a544c'; c.lineWidth = 1; for (i = 0; i < 6; i++) { c.beginPath(); c.moveTo(x - 2, y - 5 - i * 6); c.lineTo(x + (i % 2 ? 0 : 1.5), y - 5.5 - i * 6); c.stroke(); }
      koruna(c, x + 1, y - 52, 18, 28, '#5f9147', '#83b257', '#b1d273', s + 4, 24);
    } else {
      var ja = id === 'jablon', r = ja ? 21 : 27, v = ja ? 35 : 48;
      c.strokeStyle = '#765439'; c.lineCap = 'round'; c.lineWidth = ja ? 5 : 6.5; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - v * 0.6); c.stroke();
      c.lineWidth = 3; c.beginPath(); c.moveTo(x, y - v * 0.4); c.lineTo(x - 9, y - v * 0.75); c.moveTo(x, y - v * 0.45); c.lineTo(x + 9, y - v * 0.8); c.stroke();
      koruna(c, x, y - v - 2, r, r * 0.9, ja ? '#48803f' : '#447a3f', ja ? '#69a24d' : '#5f9a4c', ja ? '#94c566' : '#93c264', s, ja ? 22 : 30);
      if (ja) for (i = 0; i < 9; i++) { var a = hash(i, 5, 8) * 6.283, q = Math.sqrt(hash(i, 6, 8)) * r * 0.85; kruh(c, x + Math.cos(a) * q, y - v + Math.sin(a) * q * 0.85, 2.5, '#d5493c'); kruh(c, x + Math.cos(a) * q - 0.8, y - v + Math.sin(a) * q * 0.85 - 0.8, 0.8, '#f6a58d'); }
    }
  }

  /* ---------- náhradní budova ---------- */
  var ROVNE = { trziste: '#d9c8a4', pole: '#dcb65c', sad: '#8dbb5e', detske_hriste: '#e3cf9d', hriste_basket: '#c9764d', psi_louka: '#8fc266', kasna: '#d2cbbb', zahon: '#7d5b40', lavicka: 0, lampa: 0, ohniste: 0, policko: '#8a6644', molo: '#a37a52' };
  var VYSKA = { domek: 38, chalupa: 28, rodinny_dum: 46, radovka: 46, vila: 52, bytovka: 88, statek: 38, kostel: 78, radnice: 72, zamek: 84, vodojem: 95, mlyn: 72, hala: 58, nadrazi: 46, altan: 26, kaplicka: 26, kino: 56, skola: 58 };
  var STRECHY = ['#c4573f', '#b84d3c', '#a8583f', '#cb6d48', '#8d5646', '#6d7a86'], ZDI = ['#f7ead0', '#f3d9ab', '#f1c6a5', '#dbe4cd', '#cfdee4', '#f4e2e0'];
  var PISMO = 'px -apple-system,system-ui,sans-serif';
  function cislo(id) { var n = 0; for (var i = 0; i < id.length; i++) n = (n * 31 + id.charCodeAt(i)) | 0; return Math.abs(n); }
  function nazev(id) { var t = M.data && M.data.T && M.data.T[id]; return (t && t.nazev) || id.replace(/_/g, ' '); }
  function cedule(c, id, x, y, max) {
    var t = nazev(id), f = 10.5; c.font = '600 ' + f + PISMO;
    var s = c.measureText(t).width; if (s > max) { f = Math.max(6.5, f * max / s); c.font = '600 ' + f + PISMO; s = c.measureText(t).width; }
    c.fillStyle = '#fffaf0'; c.strokeStyle = 'rgba(90,64,44,.55)'; c.lineWidth = 0.8;
    c.beginPath(); if (c.roundRect) c.roundRect(x - s / 2 - 5, y - f * 0.8, s + 10, f * 1.6, 4); else c.rect(x - s / 2 - 5, y - f * 0.8, s + 10, f * 1.6); c.fill(); c.stroke();
    c.fillStyle = '#5a402c'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y + 0.5);
  }
  function kresliDum(c, id, w, h, sv) {    // sv = noční vrstva
    var n = cislo(id), o = w > 1 || h > 1 ? 0.2 : 0.14, v = VYSKA[id] || 42, st = STRECHY[n % STRECHY.length], zd = ZDI[(n >> 3) % ZDI.length], stin = 'rgba(88,72,110,.24)', i, a, b, d;
    var x0 = o, y0 = o, x1 = w - o, y1 = h - o * 1.6;
    if (!sv) {
      mnoho(c, [P(0.05, 0.05), P(w - 0.05, 0.05), P(w - 0.05, h - 0.05), P(0.05, h - 0.05)], 'rgba(151,190,104,.75)');
      mnoho(c, [P(x0, y0), P(x1 + 0.1, y0 - 0.45), P(x1 + 0.35, y0 - 0.25), P(x1 + 0.35, y1 - 0.5), P(x1, y1)], 'rgba(30,40,40,.24)');
      mnoho(c, [P(x0, y1), P(x1, y1), P(x1, y1, v), P(x0, y1, v)], zd);
      b = [P(x1, y1), P(x1, y0), P(x1, y0, v), P(x1, y1, v)]; mnoho(c, b, zd); mnoho(c, b, stin);
    }
    var pat = Math.max(1, Math.round(v / 40)), vp = v / pat;
    for (var p = 0; p < pat; p++) {
      for (i = 0, a = Math.max(1, Math.round((x1 - x0) * 1.5)); i < a; i++) {
        var u = x0 + (x1 - x0) * (i + 0.5) / a, dv = !p && i === (a >> 1), dn = p * vp + (dv ? 0 : vp * 0.3), hn = p * vp + vp * 0.76;
        b = [P(u - 0.13, y1, dn), P(u + 0.13, y1, dn), P(u + 0.13, y1, hn), P(u - 0.13, y1, hn)];
        if (sv) { if (!dv && hash(i, p, n) > 0.25) mnoho(c, b, 'rgba(255,196,96,.95)'); } else { c.lineWidth = 1.6; mnoho(c, b, dv ? '#8a5a3a' : '#7c9db0', '#fffdf6'); }
      }
      for (i = 0, a = Math.max(1, Math.round((y1 - y0) * 1.5)); i < a; i++) {
        var q = y0 + (y1 - y0) * (i + 0.5) / a;
        b = [P(x1, q + 0.13, p * vp + vp * 0.3), P(x1, q - 0.13, p * vp + vp * 0.3), P(x1, q - 0.13, p * vp + vp * 0.76), P(x1, q + 0.13, p * vp + vp * 0.76)];
        if (sv) { if (hash(i, p, n + 5) > 0.25) mnoho(c, b, 'rgba(255,186,86,.8)'); } else { c.lineWidth = 1.4; mnoho(c, b, '#64808f', '#e8e2e0'); }
      }
    }
    if (sv) return;
    var e = 0.12, rv = Math.min(46, 15 * Math.min(w, h) + 10);
    if (w >= h) {
      var ym = (y0 + y1) / 2;
      b = [P(x1, y1, v), P(x1, y0, v), P(x1, ym, v + rv)]; mnoho(c, b, zd); mnoho(c, b, stin);
      mnoho(c, [P(x0 - e, y0 - e, v - 4), P(x1 + e, y0 - e, v - 4), P(x1 + e, ym, v + rv), P(x0 - e, ym, v + rv)], '#7d4a40');
      mnoho(c, [P(x0 - e, y1 + e, v - 4), P(x1 + e, y1 + e, v - 4), P(x1 + e, ym, v + rv), P(x0 - e, ym, v + rv)], st);
      c.strokeStyle = 'rgba(80,30,20,.16)'; c.lineWidth = 1;
      for (i = 1; i < 6; i++) { a = i / 6; b = P(x0 - e, y1 + e + (ym - y1 - e) * a, v - 4 + (rv + 4) * a); d = P(x1 + e, y1 + e + (ym - y1 - e) * a, v - 4 + (rv + 4) * a); c.beginPath(); c.moveTo(b[0], b[1]); c.lineTo(d[0], d[1]); c.stroke(); }
    } else {
      var xm = (x0 + x1) / 2;
      mnoho(c, [P(x0, y1, v), P(x1, y1, v), P(xm, y1, v + rv)], zd);
      mnoho(c, [P(x0 - e, y0 - e, v - 4), P(x0 - e, y1 + e, v - 4), P(xm, y1 + e, v + rv), P(xm, y0 - e, v + rv)], st);
      b = [P(x1 + e, y0 - e, v - 4), P(x1 + e, y1 + e, v - 4), P(xm, y1 + e, v + rv), P(xm, y0 - e, v + rv)]; mnoho(c, b, st); mnoho(c, b, 'rgba(70,40,70,.2)');
    }
  }
  function kresliRovne(c, id, w, h, sv) {
    var i, a, b;
    if (id === 'lampa') {
      if (sv) { kruh(c, 0, -30, 5, 'rgba(255,214,130,1)'); return; }
      c.strokeStyle = '#3d4a4c'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 25); c.lineTo(0, -24); c.stroke(); kruh(c, 0, 25, 4, '#3d4a4c', 2); kruh(c, 0, -30, 5, '#ffeebb'); c.fillStyle = '#3d4a4c'; c.beginPath(); c.moveTo(-7, -33); c.lineTo(0, -40); c.lineTo(7, -33); c.fill(); return;
    }
    if (sv) return;
    if (id === 'ohniste') { kruh(c, 0, 26, 17, 'rgba(60,48,36,.55)', 8); for (i = 0; i < 9; i++) { a = i / 9 * 6.283; kruh(c, Math.cos(a) * 14, 25 + Math.sin(a) * 6.6, 3.6, i & 1 ? '#a39b8d' : '#8b8478', 2.8); } c.strokeStyle = '#6d4a30'; c.lineWidth = 3.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-8, 27); c.lineTo(7, 20); c.moveTo(8, 27); c.lineTo(-6, 20); c.stroke(); return; }
    if (id === 'lavicka') {
      mnoho(c, [P(0.25, 0.62), P(0.85, 0.3), P(0.95, 0.5), P(0.8, 0.7)], 'rgba(30,40,40,.2)');
      mnoho(c, [P(0.2, 0.4, 20), P(0.8, 0.4, 20), P(0.8, 0.4, 10), P(0.2, 0.4, 10)], '#a56b3f'); mnoho(c, [P(0.2, 0.42, 9), P(0.8, 0.42, 9), P(0.8, 0.62, 8), P(0.2, 0.62, 8)], '#c98a52'); mnoho(c, [P(0.2, 0.62, 8), P(0.8, 0.62, 8), P(0.8, 0.62, 5.5), P(0.2, 0.62, 5.5)], '#8a5732');
      c.strokeStyle = '#4c5355'; c.lineWidth = 2; [0.26, 0.74].forEach(function (u) { a = P(u, 0.6, 6); b = P(u, 0.6, 0); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }); return;
    }
    mnoho(c, [P(0.06, 0.06), P(w - 0.06, 0.06), P(w - 0.06, h - 0.06), P(0.06, h - 0.06)], ROVNE[id]);
    if (id === 'pole' || id === 'policko' || id === 'sad' || id === 'zahon' || id === 'molo') for (i = 1; i < h * 5; i++) {
      var zh = id === 'zahon'; c.strokeStyle = zh ? ['#e86f8b', '#f3c13f', '#ffffff', '#b98be0'][i % 4] : 'rgba(110,74,30,.28)'; c.lineWidth = zh ? 4 : 2; if (zh) c.setLineDash([3, 4]);
      a = P(0.12, i / 5); b = P(w - 0.12, i / 5); c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.setLineDash([]);
    }
    if (id === 'hriste_basket') { c.lineWidth = 2; mnoho(c, [P(0.25, 0.25), P(w - 0.25, 0.25), P(w - 0.25, h - 0.25), P(0.25, h - 0.25)], null, '#fff'); a = P(w / 2, h / 2); c.beginPath(); c.ellipse(a[0], a[1], 25, 12.5, 0, 0, 7); c.stroke(); }
    if (id === 'kasna') { a = P(1, 1); kruh(c, a[0], a[1] + 4, 52, '#a79f90', 27); kruh(c, a[0], a[1] - 2, 50, '#cfc7b7', 25); kruh(c, a[0], a[1] - 1, 42, '#74b8cb', 20); kruh(c, a[0], a[1] - 10, 9, '#cfc7b7', 14); kruh(c, a[0], a[1] - 24, 16, '#ddd6c8', 7); }
  }
  function nahrada(id, w, h) {              // vždy pro o:0 (nezrcadlené rozměry)
    var klic = id + ':' + w + ':' + h, z = zaloha[klic];
    if (z) { z.t = performance.now(); return z; }
    var nahoru = STROMY[id] || id === 'lampa' ? 100 : (VYSKA[id] || 42) + 60, lev = h * K + 14, sir = lev + w * K + 40, vys = nahoru + (w + h) * L + 14;
    var den = platno(sir * R, vys * R), nc, c = den.getContext('2d');
    c.setTransform(R, 0, 0, R, lev * R, nahoru * R); c.lineJoin = 'round';
    if (STROMY[id]) strom(c, id, 3); else if (id in ROVNE) kresliRovne(c, id, w, h); else kresliDum(c, id, w, h);
    z = zaloha[klic] = { img: den, x: 0, y: 0, w: den.width, h: den.height, kx: lev * R, ky: nahoru * R, m: R, nahr: 1, t: performance.now(), vy: STROMY[id] || id === 'lampa' ? 40 : id in ROVNE ? (nahoru - 14) * R : (nahoru - (VYSKA[id] || 42) - Math.min(46, 15 * Math.min(w, h) + 10)) * R };
    if (!STROMY[id] && (!(id in ROVNE) || id === 'lampa')) {
      nc = platno(sir, vys); c = nc.getContext('2d'); c.setTransform(1, 0, 0, 1, lev, nahoru);
      if (id in ROVNE) kresliRovne(c, id, w, h, 1); else kresliDum(c, id, w, h, 1);
      z.n = { img: nc, x: 0, y: 0, w: nc.width, h: nc.height, kx: lev, ky: nahoru, m: 1 };
    }
    return z;
  }

  /* ---------- lesní stromy: několik podob, i v zamlžené verzi ---------- */
  var les = null;
  function lesni() {
    var DR = ['smrk', 'smrk_b1', 'smrk_b2', 'lipa', 'lipa_b1', 'briza'], ZAK = ['smrk', 'smrk', 'smrk', 'lipa', 'lipa', 'briza'], pravy = DR.map(function (id, i) { return dej(id) || dej(ZAK[i]); }), klic = pravy.map(function (p) { return p ? p.a + '.' + p.x + '.' + p.y : 0; }).join();
    if (les && les.klic === klic) return les;
    var W = 200, H = 250, c = platno(W * 6, H * 2), g = c.getContext('2d'), vse = [];
    // 6 podob: 3 smrky, 2 listnaté, 1 bříza; dva řádky = jasné a zamlžené
    ZAK.forEach(function (id, i) {
      var u = 0, p = pravy[i], k = [1, 0.9, 1.08, 1, 0.88, 1][i], zr = (i === 1 || i === 4) && !ma(DR[i]);
      for (var r = 0; r < 2; r++) {
        g.save(); g.beginPath(); g.rect(i * W, r * H, W, H); g.clip();
        g.translate(i * W + W / 2, r * H + H - 34); g.scale(zr ? -1 : 1, 1);
        if (p) { var s = Math.min(1.5 / p.m * k, (H - 38) / (p.ky + 24 * p.m), (W / 2 - 1) / Math.max(p.kx, p.w - p.kx)); u = s * p.m / 1.5; g.drawImage(p.img, p.x, p.y, p.w, p.h, -p.kx * s, -(p.ky + 24 * p.m) * s, p.w * s, p.h * s); }
        else { g.scale(1.42 * k, 1.42 * k); g.translate(0, -25); strom(g, id, i * 7 + 1); }
        g.restore();
        if (r) { g.save(); g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(222,226,170,.17)'; g.fillRect(i * W, H, W, H); g.restore(); }
      }
      vse.push({ x: i * W, w: W, h: H, kx: W / 2, ky: H - 34, hd: u ? (ma(DR[i]) ? DR[i] : id) : '', u: u, zr: zr });
    });
    les = { klic: klic, img: c, H: H, m: 1.5, t: vse, vyska: (H - 34) / 1.5 };
    return les;
  }

  /* ---------- měkké skvrny, bubliny, mince ---------- */
  var drob = null;
  function drobne() {
    if (drob) return drob;
    var S = 3, c = platno(560, 390), g = c.getContext('2d'), d = { img: c };
    function misto(x, y, w, h, f) { g.save(); g.translate(x, y); f(g); g.restore(); return { x: x, y: y, w: w, h: h }; }
    function skvrna(b, st) { return function (q) { var r = q.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(' + b + ',' + st + ')'); r.addColorStop(0.5, 'rgba(' + b + ',' + st * 0.42 + ')'); r.addColorStop(1, 'rgba(' + b + ',0)'); q.fillStyle = r; q.fillRect(0, 0, 128, 128); }; }
    d.zare = misto(0, 0, 128, 128, skvrna('255,190,96', 0.85));
    d.mlha = misto(128, 0, 128, 128, skvrna('236,242,240', 0.8));
    d.kour = misto(256, 0, 128, 128, skvrna('246,244,240', 0.75));
    function bublina(q, b) {
      q.scale(S, S); q.shadowColor = 'rgba(60,44,30,.35)'; q.shadowBlur = 6; q.shadowOffsetY = 3;
      q.beginPath(); q.arc(19, 17, 14.5, Math.PI * 0.62, Math.PI * 2.38); q.lineTo(19, 38); q.closePath(); q.fillStyle = b; q.fill(); q.shadowColor = 'transparent'; q.strokeStyle = 'rgba(120,86,54,.45)'; q.lineWidth = 0.9; q.stroke();
    }
    function mince(q, x, y, r) { kruh(q, x, y + r * 0.1, r, '#c98a1e'); kruh(q, x, y - r * 0.04, r * 0.94, '#f7c945'); q.strokeStyle = '#dc9f2a'; q.lineWidth = r * 0.12; q.beginPath(); q.arc(x, y - r * 0.04, r * 0.7, 0, 7); q.stroke(); q.fillStyle = '#a56d12'; q.font = '800 ' + r * 0.85 + PISMO; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText('Kč', x, y + r * 0.03); q.strokeStyle = 'rgba(255,255,255,.75)'; q.lineWidth = r * 0.13; q.lineCap = 'round'; q.beginPath(); q.arc(x, y, r * 0.8, 3.6, 4.5); q.stroke(); }
    function srdce(q, x, y, r, b) { q.beginPath(); q.moveTo(x, y + r); q.bezierCurveTo(x - r * 1.7, y - r * 0.1, x - r * 0.8, y - r * 1.25, x, y - r * 0.38); q.bezierCurveTo(x + r * 0.8, y - r * 1.25, x + r * 1.7, y - r * 0.1, x, y + r); q.fillStyle = b; q.fill(); }
    function hvezda(q, x, y, r, b) { q.beginPath(); for (var i = 0; i < 10; i++) { var a = -1.5708 + i * 0.62832, u = i % 2 ? r * 0.48 : r; q[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * u, y + Math.sin(a) * u); } q.closePath(); q.lineJoin = 'round'; q.fillStyle = b; q.strokeStyle = b; q.lineWidth = r * 0.25; q.stroke(); q.fill(); }
    d.bMince = misto(0, 130, 114, 126, function (q) { bublina(q, '#fffaf0'); mince(q, 19, 17, 10); });
    d.bPlno = misto(116, 130, 114, 126, function (q) { bublina(q, '#ffe29a'); mince(q, 19, 17, 11.5); });
    d.bPrani = misto(232, 130, 114, 126, function (q) { bublina(q, '#fffaf0'); hvezda(q, 19, 17, 8.5, '#ee7f8d'); });
    d.bCesta = misto(0, 258, 114, 126, function (q) { bublina(q, '#fffaf0'); q.save(); q.beginPath(); q.arc(19, 17, 11.5, 0, 7); q.clip(); q.fillStyle = '#9cbb62'; q.fillRect(4, 2, 30, 30); q.fillStyle = '#d8c296'; q.beginPath(); q.moveTo(8, 30); q.lineTo(30, 30); q.lineTo(22, 5); q.lineTo(17, 5); q.fill(); q.strokeStyle = '#fffaf0'; q.lineWidth = 2; q.setLineDash([4, 3.4]); q.beginPath(); q.moveTo(19, 30); q.lineTo(19.4, 6); q.stroke(); q.restore(); q.fillStyle = '#e0584a'; q.beginPath(); q.arc(28.5, 8, 5.6, 0, 7); q.fill(); q.strokeStyle = '#fff'; q.lineWidth = 1.7; q.lineCap = 'round'; q.beginPath(); q.moveTo(26.5, 6); q.lineTo(30.5, 10); q.moveTo(30.5, 6); q.lineTo(26.5, 10); q.stroke(); });
    d.mince = misto(350, 130, 66, 66, function (q) { q.scale(S, S); mince(q, 11, 11, 10); });
    d.srdce = misto(418, 130, 66, 66, function (q) { q.scale(S, S); srdce(q, 11, 11, 8, '#e8677a'); });
    d.hvezda = misto(486, 130, 66, 66, function (q) { q.scale(S, S); hvezda(q, 11, 12, 8.6, '#f7c945'); });
    drob = d; return d;
  }

  /* ---------- ikona do nabídky ---------- */
  function nahled(id, c) {                 // → true hotovo, false zkus později
      var px = Math.min(c.width, c.height), g = c.getContext('2d'), i = kat && kat.ikony && kat.ikony.s[id], z;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.translate((c.width - px) / 2, (c.height - px) / 2); g.imageSmoothingQuality = 'high';
      if (i) { var o = ikonyImg[i[2] || 0]; if (!o.ok) { if (o.pokus < 5) o.nacti(); return false; } var V = kat.ikony.v; g.drawImage(o.img, i[0], i[1], V, V, 0, 0, px, px); clearTimeout(o.cas); o.cas = setTimeout(function () { o.pust(); }, 8000); return true; }
      var t = M.data && M.data.T && M.data.T[id];
      z = nahrada(id, t ? t.w : 2, t ? t.h : 2);
      var s = Math.min(px / z.w, px / z.h); g.drawImage(z.img, (px - z.w * s) / 2, px - z.h * s, z.w * s, z.h * s);
      return !!kat;
  }
  function ikona(id, px) {
    px = px || 96;
    var c = platno(px, px);
    function kresli() { return nahled(id, c); }
    // čekáme jen do načtení, pak se posluchač odhlásí (jinak by nabídky hromadily paměť)
    if (!kresli()) { var f = function () { if (kresli()) zrus(f); }; posluchaci.push(f); setTimeout(function () { zrus(f); }, 60000); }
    return c;
  }
  function zrus(f) { var i = posluchaci.indexOf(f); if (i >= 0) posluchaci.splice(i, 1); }

  M.obrazy = {
    nacti: nacti, dej: dej, noc: noc, hd: hd, hdCeka: hdCeka, ma: ma, list: list, drz: drz, pamet: pamet, over: over, meze: meze, setri: setri, hlidej: hlidej, ucet: ucet, predem: predem, pustList: pustList, uklid: uklid, hdVel: hdVel, hdMax: hdMax, hdJe: function (id) { return hdMam.has(id); }, hdNe: function (s) { hdNe = s; }, ostatni: function (mb) { ostatni = mb; }, lidePx: function () { return kat && kat.lide_px; }, nahrada: nahrada, lesni: lesni, drobne: drobne, cedule: cedule, ikona: ikona, nahled: nahled,
    zapomen: function () { les = null; drob = null; for (var k in zaloha) delete zaloha[k]; },
    on: function (j, f) { posluchaci.push(f); return function () { zrus(f); }; },
    _: { platno: platno, hash: hash, P: P, mnoho: mnoho, kruh: kruh, strom: strom, R: R, PISMO: PISMO }
  };
})();
;
/* 45_kresli.js */
/* Městečko – plátno: krajina po dílech, budovy v hloubce, kamera, prsty i tužka, den a noc */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  var O = M.obrazy, U = O._, platno = U.platno, hash = U.hash, kruh = U.kruh, mnoho = U.mnoho, P = U.P;
  var K = 48, L = 24, N = 48, E = 10;               // E = o kolik dlaždic les pokračuje za mapou
  var ZMIN = 0.45, ZMAX = 2.6, DIL = 512;
  var MLHA = '#d8e0bd', TAU = Math.PI * 2;
  var SM = [[1, 0], [0, 1], [-1, 0], [0, -1]];      // bity napojení: +x, +y, −x, −y
  function mez(v, a, b) { return v < a ? a : v > b ? b : v; }
  function nyni() { return performance.now(); }

  /* ================= obrysy oblastí (voda, les, pole…) ================= */
  function obrys(je, x0, y0, x1, y1, vlneni, zuzit, hladit) {
    var hr = new Map(), vysl = [], x, y, ptej = je; je = function (a, b) { return a >= x0 && b >= y0 && a < x1 && b < y1 && ptej(a, b); };
    function hrana(ax, ay, bx, by) { var q = ax + '|' + ay, s = hr.get(q); if (s) s.push([bx, by]); else hr.set(q, [[bx, by]]); }
    for (y = y0; y < y1; y++) for (x = x0; x < x1; x++) if (je(x, y)) {
      if (!je(x, y - 1)) hrana(x, y, x + 1, y);
      if (!je(x + 1, y)) hrana(x + 1, y, x + 1, y + 1);
      if (!je(x, y + 1)) hrana(x + 1, y + 1, x, y + 1);
      if (!je(x - 1, y)) hrana(x, y + 1, x, y);
    }
    while (hr.size) {
      var kl = hr.keys().next().value, p = kl.split('|').map(Number), b = [];
      while (hr.has(kl)) { b.push(p); var s = hr.get(kl), n = s.pop(); if (!s.length) hr.delete(kl); p = n; kl = n[0] + '|' + n[1]; }
      // středy hran + jemné rozvlnění → měkká křivka
      var q = b.map(function (a, i) {
        var c = b[(i + 1) % b.length], mx = (a[0] + c[0]) / 2, my = (a[1] + c[1]) / 2, dx = c[0] - a[0], dy = c[1] - a[1], v = (hash(mx * 2, my * 2, 5) - 0.5) * vlneni - (zuzit || 0);
        return [mx + dy * v, my - dx * v];
      }), r = [];
      for (var o = 0; o < (hladit || 0); o++) q = q.map(function (a, i) { var u = q[(i + q.length - 1) % q.length], w = q[(i + 1) % q.length]; return [a[0] * 0.5 + (u[0] + w[0]) * 0.25, a[1] * 0.5 + (u[1] + w[1]) * 0.25]; });
      for (var i = 0; i < q.length; i++) { var a = q[i], c = q[(i + 1) % q.length]; r.push([a[0] * 0.75 + c[0] * 0.25, a[1] * 0.75 + c[1] * 0.25], [a[0] * 0.25 + c[0] * 0.75, a[1] * 0.25 + c[1] * 0.75]); }
      vysl.push(r);
    }
    var cesta = new Path2D();
    vysl.forEach(function (q) {
      var n = q.length; cesta.moveTo((q[n - 1][0] + q[0][0]) / 2, (q[n - 1][1] + q[0][1]) / 2);
      for (var i = 0; i < n; i++) { var c = q[(i + 1) % n]; cesta.quadraticCurveTo(q[i][0], q[i][1], (q[i][0] + c[0]) / 2, (q[i][1] + c[1]) / 2); }
      cesta.closePath();
    });
    cesta.body = [].concat.apply([], vysl); cesta.smycky = vysl; return cesta;
  }

  /* ================= tráva a skvrny ================= */
  var trava = null, travaPrava = false;
  var stebla = null, STEBLA = ['rgba(98,130,54,.30)', 'rgba(178,196,104,.32)', 'rgba(206,214,132,.34)'];
  function kresliStebla(c, dx, dy, x0, y0, x1, y1) { // jen výřez x0…y1 v souřadnicích vzoru
    c.lineCap = 'round'; c.lineWidth = 0.9;
    for (var k = 0; k < 3; k++) { var q = stebla[k]; c.strokeStyle = STEBLA[k]; c.beginPath(); for (var i = 0; i < q.length; i += 4) if (q[i] > x0 - 6 && q[i] < x1 + 6 && q[i + 1] > y0 - 6 && q[i + 1] < y1 + 6) { c.moveTo(q[i] + dx, q[i + 1] + dy); c.lineTo(q[i + 2] + dx, q[i + 3] + dy); } c.stroke(); }
  }
  function pripravTravu() {
    if (trava && travaPrava) return false; var tex = O.list('trava');
    if (trava && !tex) return false;
    trava = trava || platno(1024, 1024); travaPrava = !!tex;
    var c = trava.getContext('2d'), i, k;
    c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = '#8ba550'; c.fillRect(0, 0, DIL, DIL); if (tex) c.drawImage(tex.img, 0, 0, DIL, DIL);
    function vsude(x, y, r, f) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var X = x + a * DIL, Y = y + b * DIL; if (X > -r && X < DIL + r && Y > -r && Y < DIL + r) f(X, Y); } }
    for (i = 0; !tex && i < 520; i++) {
      k = hash(i, 1, 40); c.fillStyle = k < 0.5 ? 'rgba(112,142,62,.10)' : 'rgba(170,188,98,.10)';
      vsude(hash(i, 2, 40) * DIL, hash(i, 3, 40) * DIL, 34, function (X, Y) { c.beginPath(); c.ellipse(X, Y, 10 + k * 22, 5 + k * 10, 0, 0, TAU); c.fill(); });
    }
    c.lineCap = 'round';
    stebla = [[], [], []];
    for (i = 0; i < (tex ? 1100 : 3600); i++) {
      k = hash(i, 4, 40); var v = 2 + hash(i, 5, 40) * 2.6, d = (hash(i, 6, 40) - 0.5) * 2;
      vsude(hash(i, 7, 40) * DIL, hash(i, 8, 40) * DIL, 6, function (X, Y) { stebla[k < 0.45 ? 0 : k < 0.85 ? 1 : 2].push(X, Y, X + d, Y - v); });
    }
    kresliStebla(c, 0, 0, 0, 0, DIL, DIL); if (tex) O.pustList('trava');   // dál stačí plátno, dvojí kopie jen zabírá paměť
    return true;
  }

  /* ================= denní doba ================= */
  // hodina → násobící barva; 255 = beze změny
  var NOC = [117, 133, 194], DOBY = [[0].concat(NOC), [4.2].concat(NOC), [5.4, 186, 166, 182], [6.2, 250, 214, 188], [8, 255, 246, 230], [9.5, 255, 255, 255], [16.5, 255, 255, 252], [18.6, 255, 238, 206], [20, 255, 212, 160], [20.9, 226, 176, 164], [21.8, 134, 138, 190], [23].concat(NOC), [24].concat(NOC)];
  function barvaDne(h) {
    for (var i = 1; i < DOBY.length; i++) if (h <= DOBY[i][0]) {
      var a = DOBY[i - 1], b = DOBY[i], k = (h - a[0]) / (b[0] - a[0]); k = k * k * (3 - 2 * k);
      return [a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, a[3] + (b[3] - a[3]) * k];
    }
    return [255, 255, 255];
  }
  function svetla(h) { return h > 12 ? mez((h - 19.7) / 1.5, 0, 1) : mez((6.3 - h) / 1.1, 0, 1); }
  // 1 = pár puťek i přes den, 2 = kouří pořád
  var KOURI = { chalupa: 1, domek: 1, rodinny_dum: 1, radovka: 1, vila: 1, statek: 1, srub: 1, vuz: 1, pekarna: 2, hospoda: 2, kovarna: 2, ohniste: 2 };

  // chyba v ozdobném životě nesmí nikdy zastavit mapu
  function bezpecne(z) {
    var o = {}, hlasil = 0;
    Object.keys(z).forEach(function (k) { if (typeof z[k] !== 'function') return; o[k] = function (a, b, c) { try { return z[k](a, b, c); } catch (e) { if (!hlasil++) console.error('život:', k, e); return k === 'zive' || k === 'auta' ? [] : null; } }; });
    return o;
  }

  function kresli(cv, volby) {
    volby = volby || {};
    var c = cv.getContext('2d', { alpha: false }), sirka = 0, vyska = 0, dpr = 1, vykon = 0, stop = false;
    var mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null, klid = volby.klid != null ? volby.klid : !!(mq && mq.matches);
    var S = null, T = null, tS = 0, Z = M.zivot ? bezpecne(M.zivot({ klid: klid })) : null;
    /* stavba před očima (48_stavba.js) */
    var domy = new Uint8Array(N * N), St = M.stavba ? M.stavba({ hash: hash, platno: platno, sprite: sprite, klid: klid, doba: function () { return S && S.doba || 4; },
      obrazek: function (b, ostre) { var q = obrazek(b), z = q && ostre && !q.z.nahr && O.hd(q.id); return z ? { z: z, zr: z.o ? 0 : q.zr, id: q.id + '#' } : q && { z: q.z, zr: q.zr, id: q.id }; },
      sit: function (b) { var n = Math.min(b.w, b.h, 5), q; if (!O.ma('staveniste_' + n)) return undefined; q = obrazekT('staveniste_' + n, b.o, n, n); return q && { z: q.z, zr: q.zr, px: (b.w - n) / 2, py: (b.h - n) / 2 }; },
      dil: function (id, o) { var q = O.ma(id) ? obrazekT(id, o, 1, 1) : null; return q && !q.z.nahr ? { z: q.z, zr: q.zr } : null; },
      volno: function (x, y) { x = Math.floor(x); y = Math.floor(y); if (!na(x, y) || domy[y * N + x]) return false; var t = T.typ(x, y); return t !== 'voda' && t !== 'potok'; } }) : null;
    function stav_() { return { hd: s0 > 2.6, m: s0, r: ostr && dpr > 1 && O.meze().trida !== 'telefon' ? 3 : 2, zive: !stale }; }
    var kam = { x: 0, y: 48 * L, z: 1 }, kamRuc = false, stredX = 0, stredY = 0;
    var posl = {}, V = {}, lesKlic = null;
    pripravTravu();

    function vysli(j, e) { var a = posl[j]; if (a) a.slice().forEach(function (f) { f(e); }); }

    /* ---------- krajina: příprava ---------- */
    var plan = null, obsaz = new Uint8Array(N * N), cestaTyp = new Map(), uvnitr = null, sigOblast = '', stromy = null, statika = [], poradi = [], verze = 1, bsig = '', bud = new Map(), prani = new Map();
    function na(x, y) { return x >= 0 && y >= 0 && x < N && y < N; }
    function zamceno(x, y) { return uvnitr ? !uvnitr(x, y) : false; }
    function vseZnovu() { dily.forEach(function (d) { ukazSpinu(d); }); prehledHotov = false; prehledFronta = null; }
    function pripravTeren() {
      var t = T, vj = t.vjezd, i, x, y;
      function typ(x, y) {                     // i za okrajem mapy; „pole“ z terénu je posečená louka s kupkami sena
        if (na(x, y)) { var d = t.typ(x, y); return d === 'pole' ? 'louka' : d; }
        if (x < 0 && y >= 0 && y < N && t.typ(0, y) === 'potok') return 'potok';
        return 'les';
      }
      function silnice(x, y) { return !!vj && x >= N && y === vj.y; }
      plan = {
        typ: typ, silnice: silnice, lesky: [], odlesky: [], zamek: null,
        voda: obrys(function (x, y) { var q = typ(x, y); return q === 'voda' || q === 'potok'; }, -E, -E, N + E, N + E, 0.34, -0.02, 2)
      };
      plan.barvy = mapaBarev(typ, silnice, function (x, y) { return na(x, y) && t.typ(x, y) === 'pole'; });
      for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (typ(x, y) === 'voda') {
        for (i = 0; i < 2; i++) if (hash(x, y, 60 + i) < 0.6) plan.odlesky.push([x + 0.15 + hash(x, y, 62 + i) * 0.7, y + 0.15 + hash(x, y, 64 + i) * 0.7, hash(x, y, 66 + i)]);
      }
      pripravVodu();
      // kde je za stromem / před stromem něco jiného než les → strom se musí řadit do hloubky
      var R0 = -E, Q = N + 2 * E, vz = new Uint8Array(Q * Q), pr = new Uint8Array(Q * Q);
      function otv(x, y) { return typ(x, y) !== 'les' || silnice(x, y) ? 1 : 0; }
      for (y = 0; y < Q; y++) for (x = 0; x < Q; x++) vz[y * Q + x] = otv(x + R0, y + R0) | (x ? vz[y * Q + x - 1] : 0) | (y ? vz[(y - 1) * Q + x] : 0);
      for (y = Q - 1; y >= 0; y--) for (x = Q - 1; x >= 0; x--) pr[y * Q + x] = otv(x + R0, y + R0) | (x < Q - 1 ? pr[y * Q + x + 1] : 0) | (y < Q - 1 ? pr[(y + 1) * Q + x] : 0);
      stromy = [];
      for (y = R0; y < N + E; y++) for (x = R0; x < N + E; x++) {
        if (typ(x, y) !== 'les' || silnice(x, y)) continue;
        if (Math.max(-x, -y, x - N + 1, y - N + 1, 0) > 8) continue;
        var j = (y - R0) * Q + x - R0, tr = pr[j] ? (vz[j] ? 1 : 0) : 2;   // 0 v podkladu, 1 do hloubky, 2 v popředí
        var h1 = hash(x, y, 1), n = h1 < (na(x, y) ? 0.16 : 0.35) ? 2 : h1 > 0.94 ? 0 : 1, sm = hash(x >> 2, y >> 2, 9) * 0.5 + hash(x, y, 3) * 0.5;
        for (i = 0; i < n; i++) {
          var po2 = n === 2 ? (i ? 0.2 : -0.2) : 0, jx = 0.5 + (hash(x, y, 10 + i) - 0.5) * 0.5 + po2, jy = 0.5 + (hash(x, y, 20 + i) - 0.5) * 0.5 - po2, hp = hash(x, y, 30 + i);
          stromy.push({ x: x, y: y, px: x + jx, py: y + jy, X: (x + jx - y - jy) * K, Y: (x + jx + y + jy) * L, p: sm < 0.56 ? (hp * 3) | 0 : sm < 0.8 ? 3 + ((hp * 2) | 0) : 5, k: 0.86 + hash(x, y, 40 + i) * 0.34, tr: tr, z: false });
        }
      }
      // stromy a keře v otevřené krajině dává terén; kde se staví, zmizí
      var dek = plan.dek = {};
      (t.stromy || []).forEach(function (q) {
        var h = hash(q.x, q.y, 526), v = { x: q.x, y: q.y, px: q.px, py: q.py, X: (q.px - q.py) * K, Y: (q.px + q.py) * L, k: q.k, tr: 1, z: false, dek: 1 };
        if (q.druh === 'smrk') v.p = (h * 3) | 0; else if (q.druh === 'lipa') v.p = 3 + ((h * 2) | 0); else if (q.druh === 'briza') v.p = 5; else v.spr = q.druh;
        if (q.druh !== 'ker') dek[q.x + '.' + q.y] = 1; stromy.push(v);
      });
      stromy.sort(function (a, b) { return a.Y - b.Y; });
      dily.forEach(uvolni); dily.clear(); prehledHotov = false; prehledFronta = null;
    }

    /* voda: vzdálenost od břehu v dlaždicích (uvnitř +, venku −) → plynulá mělčina, hloubka, stín břehu a písek bez pruhů */
    var MELC = [[0, 169, 207, 184, 0.9], [0.08, 152, 198, 180, 0.74], [0.18, 134, 188, 176, 0.53], [0.32, 116, 176, 171, 0.32], [0.5, 103, 167, 166, 0.14], [0.8, 80, 150, 160, 0.03], [1.3, 40, 108, 136, 0.13], [2.2, 28, 90, 124, 0.3], [3.4, 22, 78, 114, 0.42]];
    function hladce(a, b, v) { v = mez((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
    function pripravVodu() {
      var b = plan.voda.body, q = 8, RM = 3.4, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, x, y; plan.pv = null; if (!b.length) return;
      b.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
      x0 = Math.floor(Math.max(x0, -10)) - 1; y0 = Math.floor(Math.max(y0, -10)) - 1; x1 = Math.ceil(Math.min(x1, N + 10)) + 1; y1 = Math.ceil(Math.min(y1, N + 10)) + 1;
      var w = (x1 - x0) * q, h = (y1 - y0) * q, D = new Float32Array(w * h).fill(RM), m = platno(w, h), g = m.getContext('2d', { willReadFrequently: true });
      plan.voda.smycky.forEach(function (s) { for (var i = 0; i < s.length; i++) { // každá úsečka zapíše vzdálenost jen do svého okolí
        var A = s[i], B = s[(i + 1) % s.length], ax = (A[0] - x0) * q - 0.5, ay = (A[1] - y0) * q - 0.5, dx = (B[0] - A[0]) * q, dy = (B[1] - A[1]) * q, dd = dx * dx + dy * dy || 1, R = RM * q;
        for (var y = Math.max(0, Math.ceil(Math.min(ay, ay + dy) - R)), Y1 = Math.min(h - 1, Math.max(ay, ay + dy) + R); y <= Y1; y++) for (var x = Math.max(0, Math.ceil(Math.min(ax, ax + dx) - R)), X1 = Math.min(w - 1, Math.max(ax, ax + dx) + R); x <= X1; x++) {
          var u = mez(((x - ax) * dx + (y - ay) * dy) / dd, 0, 1), ex = x - ax - u * dx, ey = y - ay - u * dy, v = Math.sqrt(ex * ex + ey * ey) / q; if (v < D[y * w + x]) D[y * w + x] = v;
        }
      } });
      g.setTransform(q, 0, 0, q, -x0 * q, -y0 * q); g.fill(plan.voda); var a = g.getImageData(0, 0, w, h).data; for (i = 0; i < w * h; i++) if (a[i * 4 + 3] < 128) D[i] = -D[i]; m.width = m.height = 1;
      function kde(x, y) { x = mez((x - x0) * q - 0.5, 0, w - 1.001); y = mez((y - y0) * q - 0.5, 0, h - 1.001); var X = x | 0, Y = y | 0, u = x - X, v = y - Y, k = Y * w + X; return (D[k] * (1 - u) + D[k + 1] * u) * (1 - v) + (D[k + w] * (1 - u) + D[k + w + 1] * u) * v; }
      var Q = 12, W = (x1 - x0) * Q, H = (y1 - y0) * Q, vo = platno(W, H), be = platno(W, H), kb = platno(W, H), gv = vo.getContext('2d'), gb = be.getContext('2d'), gk = kb.getContext('2d'), iv = gv.createImageData(W, H), ib = gb.createImageData(W, H), ik = gk.createImageData(W, H);
      for (y = 0, i = 0; y < H; y++) for (x = 0; x < W; x++, i += 4) {
        var tx = x0 + (x + 0.5) / Q, ty = y0 + (y + 0.5) / Q, d = kde(tx, ty), k, z, n;
        if (d > -0.35) {
          var e = Math.max(d, 0); for (k = 0; k < MELC.length - 2 && e > MELC[k + 1][0]; k++); var A = MELC[k], B = MELC[k + 1]; z = mez((e - A[0]) / (B[0] - A[0]), 0, 1); var al = A[4] + (B[4] - A[4]) * z, R = A[1] + (B[1] - A[1]) * z, G = A[2] + (B[2] - A[2]) * z, Bl = A[3] + (B[3] - A[3]) * z;
          n = 0.3 * (1 - hladce(-0.12, 0.3, kde(tx - 0.2, ty - 0.2))); z = al * (1 - n); al = n + z; if (al > 0) { R = (26 * n + R * z) / al; G = (62 * n + G * z) / al; Bl = (66 * n + Bl * z) / al; }   // měkký stín zadního břehu
          iv.data[i] = R; iv.data[i + 1] = G; iv.data[i + 2] = Bl; iv.data[i + 3] = al * 255;
        }
        if (d < 0.2 && d > -1) {
          e = Math.max(-d, 0); n = sum(tx * 1.7, ty * 1.7, 97) * 0.22 + sum(tx * 5, ty * 5, 98) * 0.1; z = 1 - hladce(0.06, 0.34 + n, e); k = hladce(0, 0.14, e);   // osadníci: mokrý písek → suchý → tráva
          ib.data[i] = 142 + 48 * k; ib.data[i + 1] = 122 + 45 * k; ib.data[i + 2] = 82 + 32 * k; ib.data[i + 3] = z * 242;
          ik.data[i] = 52; ik.data[i + 1] = 72; ik.data[i + 2] = 32; ik.data[i + 3] = 92 * (1 - hladce(0.1, 0.42 + n * 0.6, e));     // kamenný břeh: přítmí v trávě u zdi
        }
      }
      gv.putImageData(iv, 0, 0); gb.putImageData(ib, 0, 0); gk.putImageData(ik, 0, 0); plan.pv = { v: vo, b: be, k: kb, x: x0, y: y0, w: x1 - x0, h: y1 - y0, kde: kde };
      plan.odlesky = plan.odlesky.filter(function (o) { return kde(o[0], o[1]) > 0.45; });
      // místa odlesků: jen volná hladina dál od břehu, mimo lekníny
      for (var po = 0; po < 8; po++) for (y = 0; y < N; y++) for (x = 0; x < N; x++) if (plan.typ(x, y) === 'voda') {
        var px = x + hash(x, y, 711 + po * 5), py = y + hash(x, y, 712 + po * 5), X = (px - py) * K, Y = (px + py) * L, ok = kde(px, py) > 0.42 && kde(px + 0.25, py - 0.25) > 0.2 && kde(px - 0.25, py + 0.25) > 0.2;
        for (i = -2; ok && i <= 2; i++) for (k = -2; ok && k <= 2; k++) if (leknin(x + i, y + k)) { var l = mistoLeknin(x + i, y + k); if (Math.abs(l[0] - X) < 41 && Math.abs(l[1] + L - Y) < 14) ok = false; }
        if (ok && !plan.lesky.some(function (q) { return Math.abs((q[0] - q[1]) * K - X) < 52 && Math.abs((q[0] + q[1]) * L - Y) < 15; })) plan.lesky.push([px, py, hash(x, y, 713 + po), (hash(x, y, 714 + po) * 8) | 0]);
      }
    }
    function leknin(x, y) { return plan.typ(x, y) === 'voda' && hash(x, y, 350) < 0.34; }
    function mistoLeknin(x, y) { return [(x - y + (hash(x, y, 352) - hash(x, y, 356)) * 0.5) * K, (x + y + (hash(x, y, 352) + hash(x, y, 356) - 1) * 0.5) * L]; }

    /* hrubé obrázky celé krajiny, 4 body na dlaždici (−16…64): plynulé přechody skoro zadarmo */
    var HQ = 320;
    function sum(x, y, s) { var X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return (hash(X, Y, s) * (1 - u) + hash(X + 1, Y, s) * u) * (1 - v) + (hash(X, Y + 1, s) * (1 - u) + hash(X + 1, Y + 1, s) * u) * v - 0.5; }
    function pole01(f, vln, R) { // 0/1 podle f, zvlněný okraj, rozmazaný
      var q = HQ, a = new Float32Array(q * q), b = new Float32Array(q * q), x, y;
      for (y = 0; y < q; y++) for (x = 0; x < q; x++) { var tx = x / 4 - 16, ty = y / 4 - 16; a[y * q + x] = f(Math.floor(tx + sum(tx * 0.6, ty * 0.6, 95) * vln), Math.floor(ty + sum(ty * 0.6 + 40, tx * 0.6, 95) * vln)) ? 1 : 0; }
      function rozmaz(z, d, kx) { for (var i = 0; i < q; i++) { var c = 0, j, k = function (j) { j = mez(j, 0, q - 1); return kx ? i * q + j : j * q + i; }; for (j = -R; j <= R; j++) c += z[k(j)]; for (j = 0; j < q; j++) { d[k(j)] = c / (2 * R + 1); c += z[k(j + R + 1)] - z[k(j - R)]; } } }
      rozmaz(a, b, 1); rozmaz(b, a, 0); rozmaz(a, b, 1); rozmaz(b, a, 0); return a;
    }
    function maskaMlhy(f) {
      var m = platno(HQ, HQ), g = m.getContext('2d'), d = g.createImageData(HQ, HQ), a = pole01(function (x, y) { return !f(x, y); }, 1.3, 5), i;
      for (i = 0; i < HQ * HQ; i++) { d.data[i * 4] = 232; d.data[i * 4 + 1] = 232; d.data[i * 4 + 2] = 186; d.data[i * 4 + 3] = a[i] * 92; }
      g.putImageData(d, 0, 0); return m;
    }
    function mapaBarev(typ, silnice, posec) { // světlejší a tmavší tráva, louky, lesní půda
      var m = platno(HQ, HQ), g = m.getContext('2d'), d = g.createImageData(HQ, HQ), les = pole01(function (x, y) { return typ(x, y) === 'les' && !silnice(x, y); }, 1, 2), lou = pole01(function (x, y) { return typ(x, y) === 'louka'; }, 1, 3), sen = pole01(posec, 1.6, 3), x, y, i = 0;
      for (y = 0; y < HQ; y++) for (x = 0; x < HQ; x++, i++) {
        var tx = x / 4, ty = y / 4, n = sum(tx / 5.3, ty / 5.3, 71) * 1.3 + sum(tx / 2.1, ty / 2.1, 72) * 0.6, a = 0, R = 0, G = 0, B = 0, v = [[n > 0 ? 200 : 86, n > 0 ? 208 : 122, n > 0 ? 108 : 54, Math.min(0.2, Math.abs(n) * 0.26)], [206, 206, 98, lou[i] * 0.1], [226, 198, 96, sen[i] * 0.3], [62, 88, 42, les[i] * 0.24]];
        for (var k = 0; k < 4; k++) { var q = v[k][3], z = a * (1 - q), t = q + z; if (t > 0) { R = (v[k][0] * q + R * z) / t; G = (v[k][1] * q + G * z) / t; B = (v[k][2] * q + B * z) / t; } a = t; }
        d.data[i * 4] = R; d.data[i * 4 + 1] = G; d.data[i * 4 + 2] = B; d.data[i * 4 + 3] = a * 255;
      }
      g.putImageData(d, 0, 0); return m;
    }

    /* ---------- díly krajiny ---------- */
    var dily = new Map(), bazen = [], pameti = 0, tik = 0, prehled = null, prehledHotov = false, prehledFronta = null, PS = O.meze().prehled;
    var SX0 = -(N + 2 * E) * K, SY0 = -2 * E * L - 60, SX1 = -SX0, SY1 = (N + E) * 2 * L;
    function vratPlatno(q) { pameti -= q.width * q.height * 4; if (vBazenu() + q.width * q.height <= 1572864) bazen.push(q); else q.width = q.height = 1; }   // zásoba pláten nejvýš 6 MB
    function vBazenu() { return bazen.reduce(function (n, q) { return n + q.width * q.height; }, 0); }
    function uvolni(d) { if (d.a) vratPlatno(d.a); if (d.b) vratPlatno(d.b); d.a = d.b = null; uvolniStav(d); }
    function novePlatno(n, m) {
      m = m || n;
      var q = null, i;
      for (i = 0; i < bazen.length; i++) if (bazen[i].width === n && bazen[i].height === m) { q = bazen.splice(i, 1)[0]; break; }
      if (q) { var g = q.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, n, m); }
      else if (bazen.length) { q = bazen.pop(); q.width = n; q.height = m; } else q = platno(n, m);
      if (!q.getContext('2d')) { bazen.forEach(function (b) { b.width = b.height = 1; }); bazen.length = 0; ztrata('systém nedal plátno'); throw new Error('málo paměti na plátno'); }
      pameti += n * m * 4; return q;
    }
    function rozliseni() { var v = kam.z * dpr; return v <= 1.1 ? 1 : v <= 1.65 ? 1.5 : v <= 2.25 ? 2 : v <= 3.15 ? 3 : 4; }
    function strana(r) { return r >= 2 ? 256 : DIL; }   // ostré díly jsou menší: v paměti je jen o málo víc, než je vidět
    var ostr = false, ostrCh = false, zoomT = 0, hdOd = 0, lidiOd = 0;
    // ostrý obrázek, je-li díl/snímek zblízka a už se stáhl; jinak běžný
    function ostry(id, z) { if (!ostr) return z; var h = O.hd(id); if (h) return h; if (O.hdCeka(id)) ostrCh = true; return z; }
    function zem(id) { return ostr ? ostry(id, null) : null; }
    function klicDilu(i, j, r) { return i + ',' + j + ',' + r; }
    function vMape(i, j, D) { // zasahuje díl do kosočtverce krajiny?
      var X = i * D, Y = j * D, m = E + 1, a = Math.max(-X - D, X, 0) / K, y0 = Y / L, y1 = (Y + D + 90) / L;
      return a <= N + 2 * m && y1 >= a - 2 * m && y0 <= 2 * (N + m) - a;
    }
    // díl se maluje po krocích do vlastního plátna a vymění se až hotový → při posunu se nic nezasekne ani neblikne
    function vyrobDil(d, r, lhuta) {
      var D = strana(r), n = D * r, X = d.i * D, Y = d.j * D, st = d.st, g, ob, po = ostr, pc = ostrCh;
      if (!st || st.v !== d.zm) { if (st) uvolniStav(d); st = d.st = { k: 0, a: novePlatno(n), b: null, v: d.zm, ch: false }; }
      ostr = r > 2; ostrCh = false;
      try {
        do {
          if (st.k < 3) { g = st.a.getContext('2d'); g.setTransform(r, 0, 0, r, -X * r, -Y * r); podklad(g, X, Y, D, D, r, st.k); }
          else if ((ob = obrysPopredi(X, Y, D, r))) { st.b = novePlatno(ob[2], ob[3]); st.bx = ob[0]; st.by = ob[1]; g = st.b.getContext('2d'); g.setTransform(r, 0, 0, r, -X * r - ob[0], -Y * r - ob[1]); popredi(g, X, Y, D, D); }
        } while (++st.k < 4 && nyni() < lhuta);
      } finally { st.ch = st.ch || ostrCh; ostr = po; ostrCh = pc; }
      if (st.k < 4) return false;
      if (d.a) vratPlatno(d.a); if (d.b) vratPlatno(d.b); d.a = st.a; d.b = st.b; d.bx = st.bx; d.by = st.by; d.chybi = st.ch; d.st = null; d.spina = false; dilV++; return true;
    }
    // popředí (stromy, které stojí před stavbami) má plátno jen tam, kde něco je: [x, y, šířka, výška] v pixelech dílu, null = nic
    function obrysPopredi(X, Y, D, r) {
      var n = D * r; if (mlhaOkraje(null, 1, X, Y, D, D)) return [0, 0, n, n]; var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, i, s;
      for (i = 0; i < stromy.length; i++) { s = stromy[i]; if (s.tr !== 2) continue; if (s.Y - 175 > Y + D) break; if (s.Y + 30 < Y || s.X + 58 < X || s.X - 58 > X + D || pryc1(s)) continue; x0 = Math.min(x0, s.X - 62); x1 = Math.max(x1, s.X + 62); y0 = Math.min(y0, s.Y - 178); y1 = Math.max(y1, s.Y + 34); }
      if (x0 > x1) return null; x0 = Math.max(0, Math.floor((x0 - X) * r)); y0 = Math.max(0, Math.floor((y0 - Y) * r)); x1 = Math.min(n, Math.ceil((x1 - X) * r)); y1 = Math.min(n, Math.ceil((y1 - Y) * r)); return x1 > x0 && y1 > y0 ? [x0, y0, x1 - x0, y1 - y0] : null;
    }
    function dejPopredi(g, d, x0, y0, w, h) { var n = strana(d.r) * d.r, p = w / n, q = h / n; g.drawImage(d.b, x0 + d.bx * p, y0 + d.by * q, d.b.width * p, d.b.height * q); }
    // ostré obrázky země předem (jen zblízka); → true, dokud se na ně vyplatí počkat
    var HDZEM = ['#trava', '#cesta', '#dlazba', '#pesina', '#voda', '#lesk1', 'trava_1', 'trava_2', 'trava_3', 'trava_4', 'trava_5', 'trava_6', 'd_kopretiny', 'd_maky', 'd_kamen', 'd_houby', 'd_parez', 'leknin', 'rakos', 'ker'];
    function hdZem(t) {
      if (t - hdOd > 700) { hdOd = t; var vo = vidimVodu(), vp = {}; rozsah(vidX0 - 110, vidY0 - 110, vidX1 - vidX0 + 220, vidY1 - vidY0 + 220, 0).forEach(function (q) { var d = druhCesty(q[0], q[1]); if (d) vp[d] = 1; }); HDZEM.forEach(function (id) { if (id === '#cesta' || id === '#dlazba' || id === '#pesina' ? !vp[id.slice(1)] : (!vo && /^(#voda|#lesk1|leknin|rakos)$/.test(id)) || (id === '#lesk1' && trpyt && trpyt.hd)) return; O.hd(id); });
        for (var i = 0; i < viditelne.length; i++) { var a = viditelne[i], q = a.b ? a.b.hotovo && obrazek(a.b) : null; if (a.s) { var h = a.s.spr || (L3s && L3s.t[a.s.p].hd); if (h) O.hd(h); } } ostreOdStredu(); }   // co je vidět, z paměti nezmizí
      if (!hdCekaOd) hdCekaOd = t; if (!O.hdCeka()) return false; return t - hdCekaOd < 450;
    }
    var hdCekaOd = 0;
    // ostré obrázky staveb od středu obrazovky, dokud je na ně místo; na krajích zůstane běžná podoba
    function ostreOdStredu() {
      var sx = (vidX0 + vidX1) / 2, sy = (vidY0 + vidY1) / 2, v = [], je = new Set(), ne = new Set(), mb = 0, mx = O.hdMax(), i, a, q;
      HDZEM.forEach(function (id) { if (O.hdJe(id)) mb += O.hdVel(id); });
      for (i = 0; i < viditelne.length; i++) { a = viditelne[i]; q = a.b && a.b.hotovo ? obrazek(a.b) : null; if (q && !q.z.nahr) v.push([Math.hypot((a.x0 + a.x1) / 2 - sx, (a.y0 + a.y1) / 2 - sy), q.id]); }
      v.sort(function (p, r) { return p[0] - r[0]; }).forEach(function (p) { var id = p[1]; if (je.has(id) || ne.has(id)) return; mb += O.hdVel(id); if (mb <= (O.hdJe(id) ? mx : mx * 0.82)) je.add(id); else { ne.add(id); mb -= O.hdVel(id); } });
      O.hdNe(ne.size ? ne : null); je.forEach(function (id) { O.hd(id); });
    }
    function vidimVodu() { var p = plan.pv; if (!p) return false; for (var i = 0, b = plan.voda.body; i < b.length; i++) { var X = (b[i][0] - b[i][1]) * K, Y = (b[i][0] + b[i][1]) * L; if (X > vidX0 - 90 && X < vidX1 + 90 && Y > vidY0 - 60 && Y < vidY1 + 60) return true; } var a = naDlazdici((vidX0 + vidX1) / 2, (vidY0 + vidY1) / 2); return p.kde(a[0], a[1]) > 0 && a[0] > p.x && a[1] > p.y && a[0] < p.x + p.w && a[1] < p.y + p.h; }
    function naDlazdici(X, Y) { return [(X / K + Y / L) / 2, (Y / L - X / K) / 2]; }
    function uvolniStav(d) { if (d.st) { vratPlatno(d.st.a); if (d.st.b) vratPlatno(d.st.b); d.st = null; } }
    function ukazSpinu(d) { d.spina = true; d.zm = (d.zm || 0) + 1; }
    function rozsah(X, Y, W, H, o) { // dlaždice zasahující do obdélníku světa
      var v = [], s0 = Math.floor(Y / L) - 2 - o, s1 = Math.ceil((Y + H) / L) + 1 + o, d0 = Math.floor(X / K) - 1 - o, d1 = Math.ceil((X + W) / K) + 1 + o;
      for (var s = s0; s <= s1; s++) for (var d = d0; d <= d1; d++) if (!((s + d) & 1)) v.push([(s + d) / 2, (s - d) / 2]);
      return v;
    }
    function druhCesty(x, y) { return cestaTyp.get(x + '.' + y) || (plan.silnice(x, y) && x < N + E + 2 ? cestaTyp.get((N - 1) + '.' + y) || 'pesina' : null); }
    function iso(g) { g.transform(K, L, -K, L, 0, 0); }

    function podklad(g, X, Y, W, H, r, cast) {
      var i, j, x, y, pol = cast < 2 ? rozsah(X, Y, W, H, 1) : null;
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      if (cast === 1) { var pt = O.list('povrch'); if (pt) cestyObr(g, pol, pt); else { g.save(); iso(g); cesty(g, pol); g.restore(); } drobnosti(g, pol); return; }
      if (cast === 2) { if (plan.zamek) { g.save(); iso(g); g.globalAlpha = 0.36; g.imageSmoothingQuality = 'high'; g.drawImage(plan.zamek, -16, -16, 80, 80); g.restore(); } vrstvaStromu(g, 0, X, Y, W, H); mlhaOkraje(g, 0, X, Y, W, H); return; }
      var tz = zem('#trava'), ti = tz ? tz.img : trava, tk;
      for (i = Math.floor(X / DIL); i * DIL < X + W; i++) for (j = Math.floor(Y / DIL); j * DIL < Y + H; j++) {
        if (ti === trava) { g.drawImage(trava, i * DIL, j * DIL, DIL, DIL); continue; }
        tk = ti.naturalWidth / DIL; x = X - i * DIL; y = Y - j * DIL; var tw = Math.min(W, DIL - x), th = Math.min(H, DIL - y); g.drawImage(ti, x * tk, y * tk, tw * tk, th * tk, X, Y, tw, th); kresliStebla(g, i * DIL, j * DIL, x, y, x + tw, y + th);
      }
      var maVodu = false;
      pol.forEach(function (q) { var d = plan.typ(q[0], q[1]); if (d === 'voda' || d === 'potok') maVodu = true; });
      g.save(); iso(g); g.lineJoin = 'round'; g.imageSmoothingQuality = 'high'; g.drawImage(plan.barvy, -16, -16, 80, 80);
      if (maVodu) {   // voda
      var pv = plan.pv;
      if (plan.kamen) {
        g.lineCap = 'butt'; if (pv) g.drawImage(pv.k, pv.x, pv.y, pv.w, pv.h); [['#6b5c40', 0.31], ['#8f8468', 0.27]].forEach(function (b) { g.strokeStyle = b[0]; g.lineWidth = b[1]; g.stroke(plan.voda); });
        // kamenný břeh: tři přes sebe posunuté přerušované čáry = nestejně velké kameny
        [['#b9ad92', [0.13, 0.21], 0], ['#a29678', [0.1, 0.24], 0.17], ['#cabfa6', [0.07, 0.61], 0.05]].forEach(function (b) { g.setLineDash(b[1]); g.lineDashOffset = b[2]; g.strokeStyle = b[0]; g.lineWidth = 0.21; g.stroke(plan.voda); });
        g.setLineDash([]); g.lineCap = 'round';
      } else {          // osadníci: tráva přechází do písku a bahna, šířka se mění
        g.lineCap = 'round'; if (pv) g.drawImage(pv.b, pv.x, pv.y, pv.w, pv.h);
      }
      g.fillStyle = '#68aebb'; g.fill(plan.voda);
      g.save(); g.clip(plan.voda); var vz = zem('#voda'), vt = vz || O.list('voda');
      if (vt) { g.save(); g.setTransform(r, 0, 0, r, -X * r, -Y * r); for (i = Math.floor(X / 384); i * 384 < X + W; i++) for (j = Math.floor(Y / 384); j * 384 < Y + H; j++) g.drawImage(vt.img, i * 384, j * 384, 384, 384); g.restore(); }
      if (pv) g.drawImage(pv.v, pv.x, pv.y, pv.w, pv.h);
      g.strokeStyle = 'rgba(236,250,240,.2)'; g.lineWidth = 0.045; g.stroke(plan.voda); g.restore();
      }
      g.restore();
    }
    // 0 = zadní okraje, 1 = přední; bez g jen odpoví, jestli se díl mlhy týká
    function mlhaOkraje(g, pred, X, Y, W, H) {
      var xs = [], ys = [];
      [[X, Y], [X + W, Y], [X, Y + H], [X + W, Y + H]].forEach(function (p) { xs.push((p[0] / K + p[1] / L) / 2); ys.push((p[1] / L - p[0] / K) / 2); });
      var f = pred ? Math.max : Math.min, mx = f.apply(0, xs), my = f.apply(0, ys), a = pred ? N + 0.5 : -0.5, b = pred ? N + 8 : -8, dx = pred ? mx > a : mx < a, dy = pred ? my > a : my < a;
      if (!g || (!dx && !dy)) return dx || dy;
      function pruh(jx) {
        var q = jx ? g.createLinearGradient(a, 0, b, 0) : g.createLinearGradient(0, a, 0, b), od = pred ? a : b - 60, d = 60 + Math.abs(b - a);
        [[0, 0], [0.3, 0.22], [0.65, 0.72], [1, 1]].forEach(function (z) { q.addColorStop(z[0], 'rgba(216,224,189,' + z[1] + ')'); });
        g.fillStyle = q; if (jx) g.fillRect(od, -80, d, 240); else g.fillRect(-80, od, 240, d);
      }
      g.save(); iso(g); if (dx) pruh(true); if (dy) pruh(false); g.restore(); return true;
    }
    function vrstvaStromu(g, tr, X, Y, W, H) {
      var L3 = O.lesni(); if (g) g.imageSmoothingQuality = 'medium';
      for (var i = 0; i < stromy.length; i++) {
        var s = stromy[i]; if (s.tr !== tr) continue; if (s.Y - 175 > Y + H) break;
        if (s.Y + 30 < Y || s.X + 58 < X || s.X - 58 > X + W) continue;
        if (pryc1(s)) continue;
        if (!g) return true; strom1(g, s, L3);
      }
      return false;
    }
    // strom ustoupí stavbě a cestě; okrasný i tehdy, když by zakrýval to, co stojí hned za ním
    function pryc1(s) { if (!na(s.x, s.y)) return false; if (obsaz[s.y * N + s.x]) return true; return !!s.dek && ((s.y > 0 && obsaz[(s.y - 1) * N + s.x]) || (s.x > 0 && obsaz[s.y * N + s.x - 1]) || (s.x > 0 && s.y > 0 && obsaz[(s.y - 1) * N + s.x - 1])) ? true : false; }
    function strom1(g, s, L3) {
      if (s.spr) { var d = O.dej(s.spr); if (d) sprite(g, ostry(s.spr, d), s.X, s.Y - L, 0); return; }
      var t = L3.t[s.p], k = s.k / L3.m, h = ostr && t.hd ? ostry(t.hd, null) : null;
      if (h) { var u = t.u * s.k / h.m, x = s.X - (t.zr ? h.w - h.kx : h.kx) * u, y = s.Y - (h.ky + L * h.m) * u; if (!t.zr) { g.drawImage(h.img, x, y, h.w * u, h.h * u); return; } g.save(); g.translate(x + h.w * u, y); g.scale(-1, 1); g.drawImage(h.img, 0, 0, h.w * u, h.h * u); g.restore(); return; }
      g.drawImage(L3.img, t.x, s.z ? L3.H : 0, t.w, t.h, s.X - t.kx * k, s.Y - t.ky * k, t.w * k, t.h * k);
    }
    function popredi(g, X, Y, W, H) { if (!g) return vrstvaStromu(null, 2, X, Y, W, H) || mlhaOkraje(null, 1, X, Y, W, H); vrstvaStromu(g, 2, X, Y, W, H); mlhaOkraje(g, 1, X, Y, W, H); return true; }

    /* cesty se kreslí v souřadnicích dlaždic (kontext je už zkosený) */
    function cesty(g, pol) {
      var dr = { pesina: [], dlazba: [], cesta: [] }, i;
      pol.forEach(function (q) {
        var x = q[0], y = q[1], d = druhCesty(x, y); if (!d) return;
        var n = SM.map(function (s) { return druhCesty(x + s[0], y + s[1]); });
        (dr[d] || dr.cesta).push({ x: x, y: y, n: n, r: [0, 1, 2, 3].map(function (k) { var a = SM[k], b = SM[(k + 1) % 4]; return n[k] === d && n[(k + 1) % 4] === d && druhCesty(x + a[0] + b[0], y + a[1] + b[1]) === d; }) });
      });
      function draha(pole) {
        g.beginPath();
        pole.forEach(function (p) {
          var x = p.x + 0.5, y = p.y + 0.5, a = [], A, B; for (i = 0; i < 4; i++) if (p.n[i]) a.push(i);
          if (!a.length) { g.moveTo(x - 0.02, y); g.lineTo(x + 0.02, y); return; }
          if (a.length === 2 && (a[1] - a[0]) % 2) {      // zaoblená zatáčka
            A = SM[a[0]]; B = SM[a[1]];
            g.moveTo(x + A[0] * 0.5, y + A[1] * 0.5); g.lineTo(x + A[0] * 0.3, y + A[1] * 0.3); g.quadraticCurveTo(x, y, x + B[0] * 0.3, y + B[1] * 0.3); g.lineTo(x + B[0] * 0.5, y + B[1] * 0.5); return;
          }
          a.forEach(function (k) { g.moveTo(x, y); g.lineTo(x + SM[k][0] * 0.5, y + SM[k][1] * 0.5); });
        });
      }
      function vypln(pole, b) { g.fillStyle = b; pole.forEach(function (p) { for (i = 0; i < 4; i++) if (p.r[i]) { var a = SM[i], q = SM[(i + 1) % 4]; g.fillRect(p.x + 0.5 + (a[0] + q[0] < 0 ? -0.52 : -0.02), p.y + 0.5 + (a[1] + q[1] < 0 ? -0.52 : -0.02), 0.54, 0.54); } }); }
      function tah(w, b) { g.lineWidth = w; g.strokeStyle = b; g.stroke(); }
      function kaminky(p, n, s, uz, b1, b2, r) {
        for (i = 0; i < n; i++) {
          var a = hash(p.x, p.y, s + i) - 0.5, b = hash(p.x, p.y, s + 20 + i) - 0.5, vx = (a > 0 ? p.n[0] : p.n[2]) ? 1 : uz, vy = (b > 0 ? p.n[1] : p.n[3]) ? 1 : uz; if (vx === 1 && vy === 1) vy = uz;
          g.fillStyle = i & 1 ? b1 : b2; g.beginPath(); g.arc(p.x + 0.5 + a * vx, p.y + 0.5 + b * vy, r + 0.02 * hash(p.x, p.y, s + 40 + i), 0, TAU); g.fill();
        }
      }
      g.lineCap = 'round'; g.lineJoin = 'round';
      if (dr.pesina.length) {
        draha(dr.pesina); tah(0.7, 'rgba(112,122,58,.30)'); tah(0.56, 'rgba(158,132,82,.75)'); tah(0.47, '#c9aa76'); vypln(dr.pesina, '#c9aa76'); draha(dr.pesina); tah(0.24, 'rgba(226,204,156,.5)');
        dr.pesina.forEach(function (p) { kaminky(p, 9, 200, 0.4, 'rgba(148,116,70,.4)', 'rgba(240,226,190,.75)', 0.014); });
      }
      if (dr.dlazba.length) {
        draha(dr.dlazba); tah(1.0, 'rgba(98,110,56,.32)'); tah(0.92, '#a8977a'); vypln(dr.dlazba, '#a8977a');
        dr.dlazba.forEach(function (p) {
          var n = 5;
          for (var a = 0; a < n; a++) for (var b = 0; b < n; b++) {
            var u = (a + 0.5) / n - 0.5, v = (b + 0.5) / n - 0.5, ku = Math.abs(u) > 0.35, kv = Math.abs(v) > 0.35, sx = u > 0 ? 0 : 2, sy = v > 0 ? 1 : 3;
            if (ku && kv) { if (!p.r[sx === 0 ? (sy === 1 ? 0 : 3) : (sy === 1 ? 1 : 2)]) continue; } else if (ku && !p.n[sx]) { if (Math.abs(v) > 0.3) continue; } else if (kv && !p.n[sy]) { if (Math.abs(u) > 0.3) continue; }
            var h = hash(p.x * n + a, p.y * n + b, 90), ox = p.x + a / n + 0.014, oy = p.y + b / n + 0.014, w = 1 / n - 0.028;
            g.fillStyle = h < 0.3 ? '#d8c8a6' : h < 0.6 ? '#cdbb98' : h < 0.85 ? '#e2d4b6' : '#c3ae8d';
            g.beginPath(); if (g.roundRect) g.roundRect(ox, oy, w, w, 0.045); else g.rect(ox, oy, w, w); g.fill();
          }
        });
      }
      if (dr.cesta.length) {
        draha(dr.cesta); tah(1.0, 'rgba(98,110,56,.32)'); tah(0.9, '#b3a78e'); tah(0.86, '#d5c9b0');
        g.lineCap = 'butt'; g.setLineDash([0.018, 0.182]); tah(0.86, 'rgba(138,122,96,.55)'); g.setLineDash([]); g.lineCap = 'round';
        tah(0.62, '#a89d88'); tah(0.57, '#8f8b86'); vypln(dr.cesta, '#8f8b86'); draha(dr.cesta); tah(0.34, 'rgba(255,248,232,.055)'); tah(0.16, 'rgba(255,248,232,.05)');
        dr.cesta.forEach(function (p) { kaminky(p, 7, 100, 0.5, 'rgba(60,56,54,.16)', 'rgba(255,250,236,.17)', 0.012); });
      }
    }
    /* Pěšina se netočí v pravém úhlu: středy dlaždic se vyhladí a po křivce se skládají tenké plátky rovného kusu. */
    var uzly = new Map(), pasy = [];
    function sousedi(x, y) { var v = []; for (var i = 0; i < 4; i++) if (druhCesty(x + SM[i][0], y + SM[i][1])) v.push([x + SM[i][0], y + SM[i][1]]); return v; }
    function prepoctiUzly() { // → dlaždice, kde se průběh změnil
      var nove = new Map(), zm = [], k; cestaTyp.forEach(function (t, q) { if (t === 'pesina') { var a = q.split('.'); pridej(+a[0], +a[1]); } });
      if (T.vjezd) for (k = N; k < N + E + 2; k++) if (druhCesty(k, T.vjezd.y) === 'pesina') pridej(k, T.vjezd.y);
      function pridej(x, y) { var s = sousedi(x, y); if (s.length !== 2) return; nove.set(x + '.' + y, { x: x, y: y, s: s, p: [x + 0.5, y + 0.5] }); }
      for (k = 0; k < 6; k++) { var dal = []; nove.forEach(function (u) { var a = bod(u.s[0]), b = bod(u.s[1]); dal.push([u.p[0] * 0.36 + (a[0] + b[0]) * 0.32, u.p[1] * 0.36 + (a[1] + b[1]) * 0.32]); }); var i = 0; nove.forEach(function (u) { var q = dal[i++]; u.p = [mez(q[0], u.x + 0.12, u.x + 0.88), mez(q[1], u.y + 0.12, u.y + 0.88)]; }); }
      nove.forEach(function (u) { u.p = [u.p[0] + (hash(u.x, u.y, 511) - 0.5) * 0.15, u.p[1] + (hash(u.x, u.y, 512) - 0.5) * 0.15]; });
      function bod(q) { var u = nove.get(q[0] + '.' + q[1]); return u ? u.p : [q[0] + 0.5, q[1] + 0.5]; }
      nove.forEach(function (u, q) { var o = uzly.get(q); if (!o || Math.abs(o.p[0] - u.p[0]) + Math.abs(o.p[1] - u.p[1]) > 0.01) zm.push([u.x, u.y]); }); uzly.forEach(function (u, q) { if (!nove.has(q)) zm.push([u.x, u.y]); });
      uzly = nove; return zm;
    }
    function pesinaKrivka(g, u, pt) {
      var F = 128, z = pt.s.pesina_5, i, n = 14; if (!z) return false;
      var hz = zem('#pesina'), pas; if (hz) { z = hz.s.pesina_5; F = 256; } var zi = hz ? hz.img : pt.img, kp = hz ? 1 : 0; pas = pasy[kp];
      if (!pas || pas.zdroj !== zi) { pas = pasy[kp] = platno(F, F); pas.zdroj = zi; var q = pas.getContext('2d'); q.setTransform(F / 96, -F / 96, F / 48, F / 48, -F / 2, F / 2); q.drawImage(zi, z[0], z[1], hz ? 384 : 192, hz ? 192 : 96, 0, 0, 96, 48); }
      var s = u.s.slice().sort(function (a, b) { return (a[0] - a[1]) - (b[0] - b[1]) || a[0] - b[0]; }), k = s.map(function (q) { var w = uzly.get(q[0] + '.' + q[1]); return w ? [(w.p[0] + u.p[0]) / 2, (w.p[1] + u.p[1]) / 2] : [(q[0] + u.x + 1) / 2, (q[1] + u.y + 1) / 2]; }), A = k[0], B = k[1], P0 = u.p;
      g.save(); iso(g);
      for (i = 0; i < n; i++) {
        var t0 = i / n, t1 = (i + 1) / n, a = kr(t0), b = kr(t1), d = Math.hypot(b[0] - a[0], b[1] - a[1]); g.save(); g.translate(a[0], a[1]); g.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); g.drawImage(pas, t0 * F, 0, F / n, F, -0.006, -0.5, d + 0.012, 1); g.restore();
      }
      g.restore(); return true;
      function kr(t) { var o = 1 - t; return [o * o * A[0] + 2 * o * t * P0[0] + t * t * B[0], o * o * A[1] + 2 * o * t * P0[1] + t * t * B[1]]; }
    }
    function cestyObr(g, pol, pt) {   // hotové dlaždice povrchů + záplaty do rohů
      var zp = function (x, y) { var d = druhCesty(x, y); return d === 'cesta' || d === 'dlazba'; };
      pol.forEach(function (q) {
        var x = q[0], y = q[1], d = druhCesty(x, y), b = 0, i, z, X = (x - y) * K, Y = (x + y) * L; if (!d) return;
        if (d === 'pesina' && (z = uzly.get(x + '.' + y)) && pesinaKrivka(g, z, pt)) return;
        for (i = 0; i < 4; i++) if (druhCesty(x + SM[i][0], y + SM[i][1])) b |= 1 << i;
        var hz = zem('#' + d), li = hz || pt, w = hz ? 384 : 192;
        z = li.s[d + '_' + b]; if (z) g.drawImage(li.img, z[0], z[1], w, w / 2, X - K, Y, 96, 48);
        if (d === 'pesina') { if ((i = hash(x, y, 740)) < 0.6 && (z = li.s['pesina_kamen_' + (1 + (i * 6.66 | 0))])) g.drawImage(li.img, z[0], z[1], w, w / 2, X - K, Y, 96, 48); return; }
        for (i = 0; i < 4; i++) { var A = SM[i], B = SM[(i + 1) % 4]; z = li.s[d + '_r' + (i + 1)]; if (z && zp(x + A[0], y + A[1]) && zp(x + B[0], y + B[1]) && zp(x + A[0] + B[0], y + A[1] + B[1])) g.drawImage(li.img, z[0], z[1], w, w / 2, X - K, Y, 96, 48); }
      });
    }
    function drobnosti(g, pol) {
      var trsy = []; for (var ti = 1; ti < 7; ti++) { var tz = O.dej('trava_' + ti); if (tz) trsy.push(ostry('trava_' + ti, tz)); }
      var kam_ = []; if (!plan.kamen) for (ti = 1; ti < 13; ti++) { var kid = ti < 9 ? 'breh_kamen_' + ti : 'breh_pisek_' + (ti - 8), kz = O.dej(kid); if (kz) kam_.push(ostry(kid, kz)); }
      g.lineCap = 'round';
      function cara(b, w, pts) { g.strokeStyle = b; g.lineWidth = w; g.beginPath(); for (var k = 0; k < pts.length; k += 4) { g.moveTo(pts[k], pts[k + 1]); g.lineTo(pts[k + 2], pts[k + 3]); } g.stroke(); }
      if (!plan.kamen) plan.voda.body.forEach(function (p, i) {
        var h = hash(i, 5, 541), X = (p[0] - p[1]) * K, Y = (p[0] + p[1]) * L, j; if (h > 0.5 || !pol.some(function (q) { return q[0] === Math.floor(p[0]) && q[1] === Math.floor(p[1]); }) || druhCesty(Math.floor(p[0]), Math.floor(p[1]))) return;
        if (h < 0.2 && trsy.length) { var kd = plan.pv.kde, gx = kd(p[0] + 0.15, p[1]) - kd(p[0] - 0.15, p[1]), gy = kd(p[0], p[1] + 0.15) - kd(p[0], p[1] - 0.15); X -= (gx - gy) * K * 0.9; Y -= (gx + gy) * L * 0.9; sprite(g, trsy[(h * 977 | 0) % trsy.length], X, Y - L); return; }   // drny na souš, ne do vody
        if (kam_.length) { sprite(g, kam_[(h * 1931 | 0) % kam_.length], X, Y - L); return; }
        for (j = 0; j < 1 + (h * 40 | 0) % 3; j++) { var rx = 2.2 + hash(i, j, 542) * 3.6, ox = X + (hash(i, j, 543) - 0.5) * 15, oy = Y + (hash(i, j, 544) - 0.5) * 7, sv = hash(i, j, 545); kruh(g, ox + 1.6, oy + 0.9, rx * 1.05, 'rgba(44,56,34,.3)', rx * 0.5); kruh(g, ox, oy - rx * 0.24, rx, sv < 0.5 ? '#988f7d' : '#a79d88', rx * 0.66); kruh(g, ox - rx * 0.18, oy - rx * 0.46, rx * 0.66, sv < 0.5 ? '#b9b09c' : '#cbc2ac', rx * 0.34); }
      });
      pol.forEach(function (q) {
        var x = q[0], y = q[1], t = plan.typ(x, y), i, h, a, b, X, Y;
        if (druhCesty(x, y)) { if (t === 'potok') { var lx = !!(druhCesty(x + 1, y) || druhCesty(x - 1, y)), lz = druhCesty(x, y) === 'pesina' && (O.dej(lx ? 'lavka@o' : 'lavka')), mo = lz ? 0 : O.dej(lx ? 'zidka@o' : 'zidka'); if (mo) sprite(g, ostry(lx ? 'zidka@o' : 'zidka', mo), (x - y) * K, (x + y) * L); else if (lz) sprite(g, ostry(lx ? 'lavka@o' : 'lavka', lz), (x - y) * K, (x + y) * L); else mostek(g, x, y); } return; }
        if (na(x, y) && obsaz[y * N + x]) return;
        if (t === 'trava' || t === 'louka') {
          var lo = t === 'louka', n = lo ? 7 : 3;
          if (trsy.length) for (i = 0, n = lo ? 3 : 0; i < (lo ? 4 : 2); i++) { h = hash(x, y, 330 + i); if (h < (lo ? 0.72 : 0.4)) sprite(g, trsy[(h * 577 | 0) % trsy.length], (x + hash(x, y, 333 + i) * 0.8 - y - hash(x, y, 336 + i) * 0.8) * K, (x + y + (hash(x, y, 333 + i) + hash(x, y, 336 + i)) * 0.8 - 0.8) * L); }
          for (i = 0; !trsy.length && i < n; i++) {   // malované trsy jen bez obrázků
            h = hash(x, y, 300 + i); if (h > (lo ? 0.9 : 0.5)) continue;
            a = x + 0.08 + hash(x, y, 310 + i) * 0.84; b = y + 0.08 + hash(x, y, 320 + i) * 0.84; X = (a - b) * K; Y = (a + b) * L;
            cara(h < 0.2 ? 'rgba(84,116,46,.75)' : 'rgba(176,192,96,.8)', 0.9, [X - 2, Y, X - 3.4, Y - 4, X, Y, X + 0.2, Y - 5.6, X + 2, Y, X + 3.6, Y - 3.8]);
            if (h < (lo ? 0.62 : 0.085)) { var bv = ['#fffdf5', '#f6cf4b', '#ee8f9d', '#fffdf5', '#b79be0', '#e9604f'][(h * 97 | 0) % 6]; kruh(g, X + 0.2, Y - 6, 1.7, bv); if (bv === '#fffdf5') kruh(g, X + 0.2, Y - 6, 0.7, '#f0b93a'); }
          }
          h = hash(x, y, 341); var kv = sum(x / 2.9, y / 2.9, 531) + 0.5, md = (lo ? 0.16 : 0.07) + (kv > 0.62 ? 0.16 : 0), hd2 = h / md;   // kvítí roste v ostrůvcích
          var did, dz = h < md && !plan.dek[(x + 1) + '.' + (y + 1)] && !plan.dek[(x + 2) + '.' + (y + 2)] ? O.dej(did = kv > 0.62 ? (hd2 < 0.62 ? 'd_kopretiny' : hd2 < 0.94 ? 'd_maky' : 'd_kamen') : hd2 < 0.36 ? 'd_kopretiny' : hd2 < 0.58 ? 'd_maky' : hd2 < 0.76 ? 'd_kamen' : hd2 < 0.88 ? 'd_houby' : 'd_parez') : 0;
          if (dz) sprite(g, ostry(did, dz), (x - y + (hash(x, y, 342) - 0.5) * 0.4) * K, (x + y + (hash(x, y, 343) - 0.5) * 0.4) * L);
          if (dz !== 0 && !dz && h < 0.02) { X = (x - y) * K; Y = (x + y + 1) * L; kruh(g, X + 1.5, Y + 0.8, 5.4, 'rgba(50,62,34,.28)', 2.6); kruh(g, X, Y - 1.4, 4.8, '#a7a296', 3.2); kruh(g, X - 1, Y - 2.4, 3, '#c4bfb2', 1.6); }
        } else if (t === 'voda' || t === 'potok') {
          var lk = O.dej('leknin'), rk = O.dej('rakos');
          if (lk && leknin(x, y)) { a = mistoLeknin(x, y); sprite(g, ostry('leknin', lk), a[0], a[1]); }
          if (t === 'voda' && !lk && hash(x, y, 350) < 0.42) for (i = 0; i < 2; i++) {      // lekníny
            a = x + 0.2 + hash(x, y, 352 + i) * 0.6; b = y + 0.2 + hash(x, y, 356 + i) * 0.6; X = (a - b) * K; Y = (a + b) * L;
            kruh(g, X + 1, Y + 1.2, 5.4, 'rgba(30,70,80,.25)', 2.7); g.fillStyle = i ? '#7fae5c' : '#6d9f55'; g.beginPath(); g.moveTo(X, Y); g.ellipse(X, Y, 5.2, 2.6, 0, 0.5, 5.9); g.fill();
            if (i && hash(x, y, 360) < 0.6) { kruh(g, X, Y - 1.6, 2, '#fbe9ee', 1.6); kruh(g, X, Y - 1.8, 0.8, '#f2c14e'); }
          }
          SM.forEach(function (s, k) {                 // rákosí
            var o = plan.typ(x + s[0], y + s[1]); if (o === 'voda' || o === 'potok' || druhCesty(x + s[0], y + s[1]) || (na(x + s[0], y + s[1]) && obsaz[(y + s[1]) * N + x + s[0]])) return;
            if (hash(x, y, 370 + k) > (t === 'voda' ? 0.5 : plan.kamen ? 0.2 : 0.3)) return;
            X = (x + s[0] * 0.42 - y - s[1] * 0.42) * K; Y = (x + y + 1 + (s[0] + s[1]) * 0.42) * L;
            if (rk) { sprite(g, ostry('rakos', rk), X, Y - L); return; }
            for (i = -2; i <= 2; i++) { var v = 13 + hash(x + i, y, 380 + k) * 8; g.strokeStyle = i & 1 ? '#6f9147' : '#587a3c'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(X + i * 2.2, Y + 1); g.quadraticCurveTo(X + i * 2.3, Y - v * 0.6, X + i * 3, Y - v); g.stroke(); if (!(i & 1)) cara('#7c5230', 2.1, [X + i * 2.8, Y - v + 1, X + i * 2.95, Y - v + 5]); }
          });
        } else if (t === 'les') {
          h = hash(x, y, 390); if (h > 0.3) return; a = x + hash(x, y, 391); b = y + hash(x, y, 392); X = (a - b) * K; Y = (a + b) * L;
          g.strokeStyle = 'rgba(126,152,72,.8)'; g.lineWidth = 1.1; for (i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(X, Y); g.quadraticCurveTo(X + i * 2, Y - 6, X + i * 4, Y - 4 + Math.abs(i) * 1.4); g.stroke(); }
          var hz = h < 0.07 && O.dej('d_houby'); if (hz) sprite(g, ostry('d_houby', hz), (x - y) * K, (x + y) * L); else if (h < 0.07) { g.fillStyle = '#f1e7d3'; g.fillRect(X + 5, Y - 3, 1.8, 3.4); g.fillStyle = '#c84a3a'; g.beginPath(); g.ellipse(X + 5.9, Y - 3, 3, 2.2, 0, Math.PI, 0); g.fill(); }
        }
      });
    }
    function mostek(g, x, y) {
      var podX = !!(druhCesty(x + 1, y) || druhCesty(x - 1, y)), v = 8;
      [0.03, 0.97].forEach(function (o) {
        var a = podX ? P(x - 0.1, y + o) : P(x + o, y - 0.1), b = podX ? P(x + 1.1, y + o) : P(x + o, y + 1.1);
        mnoho(g, [a, b, [b[0], b[1] - v], [a[0], a[1] - v]], podX ? '#b5aa95' : '#978d7d');
        g.strokeStyle = 'rgba(90,80,64,.4)'; g.lineWidth = 0.8;
        for (var i = 1; i < 5; i++) { var X = a[0] + (b[0] - a[0]) * i / 5, Y = a[1] + (b[1] - a[1]) * i / 5; g.beginPath(); g.moveTo(X, Y); g.lineTo(X, Y - v + 1); g.stroke(); }
        g.strokeStyle = '#d6ccb8'; g.lineWidth = 3.4; g.lineCap = 'round'; g.beginPath(); g.moveTo(a[0], a[1] - v); g.lineTo(b[0], b[1] - v); g.stroke();
      });
    }

    /* malý přehled celé krajiny = nouzový podklad, než se díl domaluje */
    // než se přehled domaluje, je v něm aspoň zelená louka; jinak by při rychlém oddálení prosvítala holá béžová mlha
    function zalozPrehled() {
      if (prehled) return; prehled = platno((SX1 - SX0) * PS, (SY1 - SY0) * PS); var g = prehled.getContext('2d'), i, j; g.fillStyle = MLHA; g.fillRect(0, 0, prehled.width, prehled.height); g.fillStyle = '#90a75a';
      for (j = Math.floor(SY0 / DIL); j * DIL < SY1; j++) for (i = Math.floor(SX0 / DIL); i * DIL < SX1; i++) if (vMape(i, j, DIL)) g.fillRect((i * DIL - SX0) * PS, (j * DIL - SY0) * PS, DIL * PS, DIL * PS);
    }
    function prehledKrok(ms) {
      var i, j;
      if (prehledHotov) return false;
      zalozPrehled();
      if (!prehledFronta) { prehledFronta = []; for (j = Math.floor(SY0 / DIL); j * DIL < SY1; j++) for (i = Math.floor(SX0 / DIL); i * DIL < SX1; i++) if (vMape(i, j, DIL)) prehledFronta.push([i, j]); }
      var t = nyni(), g = prehled.getContext('2d');
      while (prehledFronta.length) {
        var q = prehledFronta.pop(), X = q[0] * DIL, Y = q[1] * DIL;
        g.setTransform(PS, 0, 0, PS, -SX0 * PS, -SY0 * PS); g.save(); g.beginPath(); g.rect(X, Y, DIL, DIL); g.clip(); hruby(g, X, Y); g.restore();
        if (nyni() - t > ms) break;
      }
      if (!prehledFronta.length) { prehledHotov = true; prehledFronta = null; }
      return true;
    }
    function hruby(g, X, Y) { // zjednodušeně: barvy ploch, cesty a stromy
      g.fillStyle = O.ma('trava_1') ? '#859b46' : '#8ba550'; g.fillRect(X, Y, DIL, DIL); g.save(); iso(g);
      g.drawImage(plan.barvy, -16, -16, 80, 80); g.fillStyle = '#68aebb'; g.fill(plan.voda);
      rozsah(X, Y, DIL, DIL, 1).forEach(function (q) {
        var d = druhCesty(q[0], q[1]); if (!d) return; g.fillStyle = d === 'cesta' ? '#a59f94' : d === 'dlazba' ? '#cfbf9d' : '#c9aa76'; g.fillRect(q[0] + 0.12, q[1] + 0.12, 0.8, 0.8);
        SM.forEach(function (s) { if (druhCesty(q[0] + s[0], q[1] + s[1])) g.fillRect(q[0] + 0.12 + s[0] * 0.2, q[1] + 0.12 + s[1] * 0.2, 0.8, 0.8); });
      });
      if (plan.zamek) { g.globalAlpha = 0.36; g.drawImage(plan.zamek, -16, -16, 80, 80); } g.restore();
      vrstvaStromu(g, 0, X, Y, DIL, DIL); mlhaOkraje(g, 0, X, Y, DIL, DIL); popredi(g, X, Y, DIL, DIL);
    }
    function zaspinit(x, y) { // změna na dlaždici → díly kolem
      var X = (x - y) * K, Y = (x + y + 1) * L, i, j;
      dily.forEach(function (d) { var D = strana(d.r), a = d.i * D, b = d.j * D; if (X + 110 > a && X - 110 < a + D && Y + 60 > b && Y - 200 < b + D) ukazSpinu(d); });
      if (!prehledHotov && !prehledFronta) return;
      prehledFronta = prehledFronta || []; prehledHotov = false;
      for (i = Math.floor((X - 60) / DIL); i <= Math.floor((X + 60) / DIL); i++) for (j = Math.floor((Y - 170) / DIL); j <= Math.floor((Y + 40) / DIL); j++) if (!prehledFronta.some(function (q) { return q[0] === i && q[1] === j; })) prehledFronta.push([i, j]);
    }

    /* ---------- nový stav ---------- */
    function nastav(s, teren) {
      var prvni = !S, i, x, y; S = s; tS = nyni();
      if (teren && teren !== T) { lidiOd = nyni(); T = teren; pripravTeren(); cestaTyp = new Map(); obsaz.fill(0); sigOblast = ''; bsig = ''; }
      if (!T) return;
      // oblast, kde se smí stavět
      var ob = s.zamek && s.zamek.oblast, f = typeof ob === 'function' ? ob : ob && ob.x1 != null ? function (x, y) { return x >= ob.x0 && x <= ob.x1 && y >= ob.y0 && y <= ob.y1; } : T.oblast ? T.oblast(s.uroven) : null, so = 'x';
      if (f) for (i = -1; i <= N; i++) so += (f(i, 24) ? 1 : 0) + '' + (f(24, i) ? 1 : 0);
      if (so !== sigOblast) {
        sigOblast = so; uvnitr = f;
        plan.zamek = f ? maskaMlhy(f) : null;
        stromy.forEach(function (q) { q.z = zamceno(q.x, q.y); }); vseZnovu(); verze++;
      }
      var kam3 = s.doba == null || s.doba >= 3; if (plan.kamen !== kam3) { plan.kamen = kam3; vseZnovu(); verze++; }
      // cesty
      var nove = new Map(), zm = [];
      s.cesty.forEach(function (t, q) { q = String(q).replace('c/', '').replace(',', '.'); nove.set(q, t); if (cestaTyp.get(q) !== t) zm.push(q); });
      cestaTyp.forEach(function (t, q) { if (!nove.has(q)) zm.push(q); }); cestaTyp = nove;
      // budovy
      var sig = '', nb = new Map(), ob2 = new Uint8Array(N * N);
      for (i = 0; i < s.budovy.length; i++) {
        var b = s.budovy[i]; sig += b.id + b.t + (b.barva || 0) + b.x + ',' + b.y + (b.o ? 'o' : '') + (b.hotovo ? 1 : 0) + ';'; nb.set(b.id, b);
        for (y = b.y; y < b.y + b.h; y++) for (x = b.x; x < b.x + b.w; x++) if (na(x, y)) ob2[y * N + x] = 1;
        if (!prvni && !klid) { var st = bud.get(b.id); if (!st) poskoky.set(b.id, nyni()); else if (!st.hotovo && b.hotovo) hotova.push(b.id); }
      }
      if (velkyOhen()) sig += 'taborak;';
      bud = nb; doplnky = pripravDoplnky(s, nove); doplnky.forEach(function (e) { sig += e.d + e.id + e.x + ',' + e.y + ';'; for (y = Math.floor(e.y); y < e.y + e.h; y++) for (x = Math.floor(e.x); x < e.x + e.w; x++) if (na(x, y) && !e.volne) ob2[y * N + x] = 1; });
      cestaTyp.forEach(function (t, q) { var a = q.split('.'); if (na(+a[0], +a[1])) ob2[a[1] * N + +a[0]] = 1; });
      if (zm.length || prvni) prepoctiUzly().forEach(function (q) { zm.push(q[0] + '.' + q[1]); });
      var zmTer = []; for (i = 0; i < N * N; i++) if (ob2[i] !== obsaz[i]) zmTer.push(i); obsaz = ob2;
      if (zm.length + zmTer.length > 200) vseZnovu();
      else { zmTer.forEach(function (k) { zaspinit(k % N, (k / N) | 0); }); zm.forEach(function (q) { var a = q.split('.'); zaspinit(+a[0], +a[1]); }); }
      if (sig !== bsig || zmTer.length || prvni) { bsig = sig; seradit(); verze++; }
      else { var dn = new Map(); doplnky.forEach(function (e) { dn.set(e.d + e.id, e); }); for (i = 0; i < statika.length; i++) { if (statika[i].b) statika[i].b = bud.get(statika[i].b.id); else if (statika[i].e) statika[i].e = dn.get(statika[i].e.d + statika[i].e.id); } }
      var dum = new Map(); prani = new Map(); s.obyvatele.forEach(function (o) { dum.set(o.id, o.dum); });
      (s.prani || []).forEach(function (p) { if (!p.hotovo) { var d = dum.get(p.kdo); if (d && !prani.has(d)) prani.set(d, p.id); } });
      if (St) { domy.fill(0); s.budovy.forEach(function (b) { for (var y = b.y; y < b.y + b.h; y++) for (var x = b.x; x < b.x + b.w; x++) if (na(x, y)) domy[y * N + x] = 1; }); St.nastav(s.budovy, nyni()); }
      if (Z) Z.nastav(s, T);
      if (sig !== obrSig) { obrSig = sig; var pot = { taborak: velkyOhen() ? 1 : 0, ker: 1, jablon: 1, smrk: 1, smrk_b1: 1, smrk_b2: 1, lipa: 1, lipa_b1: 1, briza: 1 }; s.budovy.forEach(function (b) { var t = b.barva && O.ma(b.t + '_b' + b.barva) ? b.t + '_b' + b.barva : b.t; pot[t + (b.o && O.ma(t + '@o') ? '@o' : '')] = 1; if (!b.hotovo) { pot['staveniste_' + Math.min(b.w, b.h, 5) + (b.o ? '@o' : '')] = 1; ['leseni_pole', 'leseni_zebrik'].forEach(function (l) { pot[l] = pot[l + '@o'] = 1; }); } }); doplnky.forEach(function (e) { if (e.spr) pot[e.spr] = 1; }); O.drz(cv, pot); }
      if (oznacena && !bud.has(oznacena)) oznacena = null;
      if (prvni && !kamRuc) { var nv = T.naves || { x0: 21, x1: 26, y0: 21, y1: 26 }; kam.x = (nv.x0 + nv.x1 - nv.y0 - nv.y1) / 2 * K; kam.y = (nv.x0 + nv.x1 + nv.y0 + nv.y1 + 2) / 2 * L; if (s.budovy.length < 7) { var ko = kompozice(); kam.x = ko.x; kam.y = ko.y; if (sirka) kam.z = ko.z; } }
      hotova.splice(0).forEach(function (id) { poskoky.set(id, nyni()); leti('hvezda', id, { pocet: 7, rozprsk: true }); });
      chci();
    }
    var hotova = [], doplnky = [], obrSig = '';
    /* věci, které nejsou stavby: zřícenina, cedule u vjezdu, vzkazy, vzácný host, sloupky s lampiony */
    function pripravDoplnky(s, ces) {
      var v = [], z = s.zricenina, vj = T.vjezd, i, nv = T.naves;
      function volno(x, y) { if (!na(x, y) || ces.has(x + '.' + y)) return false; var t = T.typ(x, y); if (t === 'voda' || t === 'potok') return false; return !s.budovy.some(function (b) { return x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h; }); }
      function blizko(x, y) { for (var r = 0; r < 9; r++) for (var a = -r; a <= r; a++) for (var b = -r; b <= r; b++) if (Math.max(Math.abs(a), Math.abs(b)) === r && volno(x + a, y + b)) return [x + a, y + b]; return [x, y]; }
      if (z) v.push({ d: 'zric', id: '', x: z.x, y: z.y, w: z.w, h: z.h, spr: 'zricenina' });
      if (vj) for (i = 0; i < 4; i++) { var cy = vj.y + (i & 1 ? -1 : 1), cx = vj.x - 1 - (i >> 1) * 2; if (volno(cx, cy)) { v.push({ d: 'obec', id: '', x: cx, y: cy, w: 1, h: 1, spr: 'cedule_obec', text: s.jmeno || '' }); for (var ax = 0; ax < 3; ax++) for (var ay = 0; ay < 3; ay++) if (ax + ay && volno(cx + ax, cy + ay)) v.push({ d: 'mytina', id: ax * 3 + ay, x: cx + ax, y: cy + ay, w: 1, h: 1 }); break; } }
      (s.vzkazy || []).forEach(function (q) { v.push({ d: 'vzkaz', id: q.id, x: q.x, y: q.y, w: 1, h: 1, spr: 'cedulka_' + (q.kdo === 'teri' ? 'teri' : 'miki'), kdo: q.kdo, kyve: !q.precteno }); });
      if (s.host && !s.host.pozdraven) {
        var h = s.host, k = h.kde === 'kasna' && s.budovy.filter(function (b) { return b.t === 'kasna' && b.hotovo; })[0], m = k ? [k.x + k.w, k.y + k.h] : h.kde === 'rybnik' && T.rybnik ? [Math.round(T.rybnik.x + T.rybnik.rx + 0.5), Math.round(T.rybnik.y + 1)] : h.kde === 'silnice' && vj ? [Math.max(uvnitrKraj(s) - 1, 30), vj.y + 1] : [nv ? nv.x0 : 21, nv ? nv.y1 : 26];
        m = blizko(m[0], m[1]); v.push({ d: 'host', id: h.id, x: m[0], y: m[1], w: 1, h: 1, co: h.co, volne: 1 });
      }
      if (s.slavi && nv) { var a = nv.x0, b = nv.x1 + 1, c0 = nv.y0, d0 = nv.y1 + 1, x2 = (a + b) / 2, y2 = (c0 + d0) / 2; [[a, c0], [x2, c0], [b, c0], [b, y2], [b, d0], [x2, d0], [a, d0], [a, y2]].forEach(function (q, i) { v.push({ d: 'sloup', id: i, x: q[0] - 0.05, y: q[1] - 0.05, w: 0.1, h: 0.1, volne: 1 }); }); }
      return v;
    }
    function uvnitrKraj(s) { var o = s.zamek && s.zamek.oblast; return o && o.x1 != null ? o.x1 : 36; }
    // topologické řazení: A je za B, když leží celé před jeho zadní hranou v x nebo v y
    function za(a, b) { return a.x2 <= b.x + 0.001 || a.y2 <= b.y + 0.001; }
    function seradit() {
      statika = []; bud.forEach(function (b) { statika.push({ x: b.x, y: b.y, x2: b.x + b.w, y2: b.y + b.h, b: b, u: 0 }); });
      doplnky.forEach(function (e) { if (e.d === 'mytina') return; var o = e.w === 1 ? 0.35 : 0; statika.push({ x: e.x + o, y: e.y + o, x2: e.x + e.w - o, y2: e.y + e.h - o, e: e, u: 0 }); });
      stromy.forEach(function (s) { if (s.tr === 1 && !pryc1(s)) statika.push({ x: s.px - 0.1, y: s.py - 0.1, x2: s.px + 0.1, y2: s.py + 0.1, s: s, u: 0 }); });
      var sir = 0;
      statika.forEach(function (a) { if (a.b || a.e) { a.l = (a.x - a.y2) * K - 14; a.p = (a.x2 - a.y) * K + 14; } else { a.l = a.s.X - 34; a.p = a.s.X + 34; } a.c = a.x2 + a.y2; sir = Math.max(sir, a.p - a.l); });
      var pl = statika.slice().sort(function (a, b) { return a.l - b.l; });
      statika.sort(function (a, b) { return a.c - b.c; }); poradi = [];
      function projdi(a) {
        if (a.u) return; a.u = 1;
        var lo = 0, hi = pl.length, m; while (lo < hi) { m = (lo + hi) >> 1; if (pl[m].l < a.l - sir) lo = m + 1; else hi = m; }
        for (; lo < pl.length && pl[lo].l < a.p; lo++) { var b = pl[lo]; if (!b.u && b.p > a.l && za(b, a) && !za(a, b)) projdi(b); }
        a.n = poradi.length; poradi.push(a);
      }
      statika.forEach(projdi); statika = poradi; statika.forEach(hranice);
    }
    function hranice(a) { // obdélník ve světě
      if (a.s) { a.x0 = a.s.X - 56; a.x1 = a.s.X + 56; a.y0 = a.s.Y - 165; a.y1 = a.s.Y + 30; return; }
      var b = a.b || a.e, X = (b.x - b.y) * K, Y = (b.x + b.y) * L, q = a.b && obrazek(b), z = a.b ? q && q.z : a.e.spr && O.dej(a.e.spr); q = q || vr0;
      if (z) { var l = z.kx / z.m, p = (z.w - z.kx) / z.m; a.x0 = X - (q.zr ? p : l); a.x1 = X + (q.zr ? l : p); a.y0 = Y - z.ky / z.m - 40; a.y1 = Y + (z.h - z.ky) / z.m; }
      else { a.x0 = X - b.h * K; a.x1 = X + b.w * K; a.y0 = Y - 200; a.y1 = Y + (b.w + b.h) * L; }
    }
    // správně nasvícená otočená podoba, jinak zrcadlo, jinak náhrada; null = ještě se stahuje
    var vr = { z: null, zr: 0, id: '' }, vr0 = { zr: 0 };
    function obrazekT(t, o, w, h) {
      var z; vr.zr = 0; vr.id = t;
      if (o && O.ma(t + '@o')) { z = O.dej(t + '@o'); if (z) { vr.z = z; vr.id = t + '@o'; return vr; } z = O.dej(t, true); if (z) { vr.zr = 1; vr.z = z; return vr; } if (z === false) return null; }
      z = O.dej(t); if (z === false) return null;
      vr.zr = o ? 1 : 0; vr.z = z || O.nahrada(t, o ? h : w, o ? w : h); return vr;
    }
    function velkyOhen() { return !!(S && S.slavi && /táborák/i.test(S.slavi.nazev || '')); }   // slavnost 1. doby: místo ohniště hoří velký táborák
    function obrazek(b) { var t = b.barva ? b.t + '_b' + b.barva : b.t === 'ohniste' && velkyOhen() ? 'taborak' : b.t; return obrazekT(t !== b.t && O.ma(t) ? t : b.t, b.o, b.w, b.h); }
    var odhlas = O.on('zmena', function (co) {
      if (co === 'hd') { if (!O.hdCeka()) dily.forEach(function (d) { if (d.chybi) { d.chybi = false; ukazSpinu(d); } }); pevKlic = ''; chci(); return; }
      statika.forEach(hranice); verze++; var l = O.lesni().klic + !!O.list('povrch') + !!O.list('voda'); if (pripravTravu() || lesKlic !== l) { vseZnovu(); lesKlic = l; } chci(); });

    /* ---------- snímek ---------- */
    var s0 = 1, tx = 0, ty = 0;           // svět → pixely plátna
    function proj() { s0 = kam.z * dpr; tx = (sirka / 2 + stredX) * dpr - kam.x * s0; ty = (vyska / 2 + stredY) * dpr - kam.y * s0; }
    function svet(g) { g.setTransform(s0, 0, 0, s0, tx, ty); }
    function sprite(g, z, X, Y, zr) {
      var k = 1 / z.m; if (!zr) { g.drawImage(z.img, z.x, z.y, z.w, z.h, X - z.kx * k, Y - z.ky * k, z.w * k, z.h * k); return; }
      g.save(); g.translate(X, Y); g.scale(-1, 1); g.drawImage(z.img, z.x, z.y, z.w, z.h, -z.kx * k, -z.ky * k, z.w * k, z.h * k); g.restore();
    }
    var efekty = [], poskoky = new Map(), oznacena = null, nahl = null, najeti = null, dilStaven = 0, vidX0, vidX1, vidY0, vidY1;
    function hodina() { if (V.hodina != null) return V.hodina; if (!S) return 12; if (S.cas && S.cas.h != null) return (S.cas.h + (nyni() - tS) / 3600000) % 24; var d = new Date(S.now + nyni() - tS); return d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; }

    function krajina(vrstva, lhuta) {
      var r = rozliseni(), D = strana(r), i0 = Math.floor(vidX0 / D), i1 = Math.floor(vidX1 / D), j0 = Math.floor(vidY0 / D), j1 = Math.floor(vidY1 / D), i, j, d, ch = 0;
      // během svírání prstů se ostré díly nemalují, dokud má co zastoupit; hned po zastavení naráz (a až jsou stažené podklady)
      var t = nyni(), zoomuje = !foto && t - zoomT < 90, pockej = !vrstva && !foto && ((r > 2 && hdZem(t)) || zoomuje); if (r <= 2) hdCekaOd = 0;
      c.setTransform(1, 0, 0, 1, 0, 0);
      for (j = j0; j <= j1; j++) for (i = i0; i <= i1; i++) {
        if (!vMape(i, j, D)) continue;
        var k = klicDilu(i, j, r); d = dily.get(k);
        if (!vrstva && (!d || d.spina || !d.a)) {
          if (pockej && (d && d.a || nahradni(i, j, r, null))) ch++;
          else if (!dilStaven || nyni() < lhuta) { if (!d) { d = { i: i, j: j, r: r, a: null, b: null, t: 0, spina: true, zm: 0 }; dily.set(k, d); } dilStaven++; if (!vyrobDil(d, r, lhuta)) ch++; } else ch++;
          if (d) d.t = tik;
        }
        if (!d || !d.a) {        // nouzový přehled jen pod dílem, který ještě chybí
          if (!nahradni(i, j, r, vrstva ? 'b' : 'a') && !vrstva) { zalozPrehled(); var px = Math.round(tx + i * D * s0), py = Math.round(ty + j * D * s0); c.drawImage(prehled, (i * D - SX0) * PS, (j * D - SY0) * PS, D * PS, D * PS, px, py, Math.round(tx + (i + 1) * D * s0) - px, Math.round(ty + (j + 1) * D * s0) - py); }
          continue;
        }
        d.t = tik; var q = vrstva ? d.b : d.a; if (!q) continue;
        var x0 = Math.round(tx + i * D * s0), y0 = Math.round(ty + j * D * s0);
        var dw = Math.round(tx + (i + 1) * D * s0) - x0, dh = Math.round(ty + (j + 1) * D * s0) - y0; if (vrstva) dejPopredi(c, d, x0, y0, dw, dh); else c.drawImage(q, x0, y0, dw, dh);
      }
      return ch;
    }
    // místo dílu i,j,r ukáže díly v jiném rozlišení (větší výřezem, menší poskládané); co = 'a'|'b', bez něj jen odpoví
    function nahradni(i, j, r, co) {
      var D = strana(r), X = i * D, Y = j * D, PR = r > 2 ? [4, 3, 2, 1.5, 1] : [2, 1.5, 3, 4, 1];
      for (var k = 0; k < 5; k++) {
        var R = PR[k], E1 = strana(R), casti = [], a, b, x, y, ok = true; if (R === r) continue;
        for (y = Math.floor(Y / E1); ok && y * E1 < Y + D; y++) for (x = Math.floor(X / E1); ok && x * E1 < X + D; x++) { if (!vMape(x, y, E1)) continue; a = dily.get(klicDilu(x, y, R)); if (a && a.a) casti.push(a); else ok = false; }
        if (!ok || !casti.length) continue; if (!co) return true;
        for (b = 0; b < casti.length; b++) {
          a = casti[b]; a.t = tik; var q = a[co]; if (!q) continue; var ax = Math.max(X, a.i * E1), ay = Math.max(Y, a.j * E1), w = Math.min(D, E1), x0 = Math.round(tx + ax * s0), y0 = Math.round(ty + ay * s0);
          var sx = (ax - a.i * E1) * R, sy = (ay - a.j * E1) * R, dw = Math.round(tx + (ax + w) * s0) - x0, dh = Math.round(ty + (ay + w) * s0) - y0;
          if (co === 'a') { c.drawImage(q, sx, sy, w * R, w * R, x0, y0, dw, dh); continue; }
          var u0 = Math.max(sx, a.bx), v0 = Math.max(sy, a.by), u1 = Math.min(sx + w * R, a.bx + q.width), v1 = Math.min(sy + w * R, a.by + q.height), px = dw / (w * R), py = dh / (w * R);
          if (u1 > u0 && v1 > v0) c.drawImage(q, u0 - a.bx, v0 - a.by, u1 - u0, v1 - v0, x0 + (u0 - sx) * px, y0 + (v0 - sy) * py, (u1 - u0) * px, (v1 - v0) * py);
        }
        return true;
      }
      return false;
    }
    function stropDilu() { return O.meze().dily * tesno * (vykon ? 0.8 : 1) * 1048576; }
    function uklidDilu() {
      var mx = stropDilu(); if (pameti < mx) return; var a = [];
      dily.forEach(function (d, k) { if (d.t !== tik) a.push([d.t, k, d]); }); a.sort(function (p, q) { return p[0] - q[0]; });
      while (pameti > mx * 0.8 && a.length) { var q = a.shift(); uvolni(q[2]); dily.delete(q[1]); }
    }
    // díly těsně za okrajem obrazovky dopředu, když je klid
    function predem() {
      var r = rozliseni(), D = strana(r), m = r > 2 ? 110 : 240, i, j;
      for (j = Math.floor((vidY0 - m) / D); j <= Math.floor((vidY1 + m) / D); j++) for (i = Math.floor((vidX0 - m) / D); i <= Math.floor((vidX1 + m) / D); i++) {
        if (!vMape(i, j, D)) continue; var k = klicDilu(i, j, r), d = dily.get(k); if (d && d.a && !d.spina) { d.t = tik; continue; }
        if (pameti > stropDilu() * 0.78 - 4194304) return false;   // vždy pod hranicí úklidu, jinak by se díly dokola zahazovaly a malovaly
         if (!d) { d = { i: i, j: j, r: r, a: null, b: null, t: tik, spina: true, zm: 0 }; dily.set(k, d); } d.t = tik; vyrobDil(d, r, nyni() + 3); return true;
      }
      return false;
    }

    function kosoctverec(g, x, y, w, h, o) { g.moveTo((x - y) * K, (x + y + 2 * o) * L); g.lineTo((x + w - o - y - o) * K, (x + w + y) * L); g.lineTo((x + w - y - h) * K, (x + w + y + h - 2 * o) * L); g.lineTo((x + o - y - h + o) * K, (x + y + h) * L); g.closePath(); }
    function mrizka(cx, cy, w, h) {
      var r = 5; for (var y = cy - r; y < cy + h + r; y++) for (var x = cx - r; x < cx + w + r; x++) {
        if (!na(x, y)) continue; var dx = Math.max(cx - x, x - cx - w + 1, 0), dy = Math.max(cy - y, y - cy - h + 1, 0), d = Math.sqrt(dx * dx + dy * dy); if (d > r) continue;
        c.strokeStyle = zamceno(x, y) ? 'rgba(120,60,50,' + 0.3 * (1 - d / r) + ')' : 'rgba(255,255,240,' + 0.62 * (1 - d / (r + 0.4)) + ')'; c.lineWidth = 1; c.beginPath(); kosoctverec(c, x, y, 1, 1, 0.03); c.stroke();
      }
    }
    function pole1(x, y, fill, str, lw) { c.beginPath(); kosoctverec(c, x, y, 1, 1, 0.05); c.fillStyle = fill; c.fill(); if (str) { c.strokeStyle = str; c.lineWidth = lw || 1.3; c.stroke(); } }
    function kresliNahled() {
      var n = nahl, i;
      if (najeti && (!n || n.pole)) pole1(najeti.x, najeti.y, 'rgba(255,253,240,.28)', 'rgba(255,253,240,.85)', 1.4);
      if (!n) return;
      if (plan.zamek) { c.save(); iso(c); c.globalAlpha = 0.9; c.drawImage(plan.zamek, -16, -16, 80, 80); c.restore(); }
      if (n.pole) {
        if (n.pole.length) { var p = n.pole[n.pole.length - 1]; mrizka(p[0], p[1], 1, 1); }
        for (i = 0; i < n.pole.length; i++) { var q = n.pole[i], ok = q.length > 2 ? q[2] : n.ok !== false; pole1(q[0], q[1], ok ? 'rgba(126,200,96,.62)' : 'rgba(224,84,70,.62)', ok ? 'rgba(236,255,214,.9)' : 'rgba(255,214,206,.9)'); }
        return;
      }
      var w = n.w, h = n.h, dob = n.ok !== false; mrizka(n.x, n.y, w, h); c.beginPath(); for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) kosoctverec(c, n.x + x, n.y + y, 1, 1, 0.04);
      c.fillStyle = dob ? 'rgba(120,202,92,.6)' : 'rgba(226,80,66,.6)'; c.fill(); c.strokeStyle = dob ? '#efffd8' : '#ffd9d2'; c.lineWidth = 2.2; c.beginPath(); kosoctverec(c, n.x, n.y, w, h, 0); c.stroke();
      if (w > 1 || h > 1) { // šipka ke vchodu
        var a = n.o ? P(n.x + w + 0.45, n.y + h / 2) : P(n.x + w / 2, n.y + h + 0.45), sm = n.o ? -1 : 1;
        c.fillStyle = 'rgba(255,253,240,.94)'; c.strokeStyle = 'rgba(90,70,40,.35)'; c.lineWidth = 1; c.beginPath(); c.moveTo(a[0] - 9 * sm, a[1] + 4.5); c.lineTo(a[0] + 12 * sm, a[1] + 1); c.lineTo(a[0] - 2 * sm, a[1] - 7.5); c.closePath(); c.fill(); c.stroke();
      }
    }
    function nahledStavba() { var n = nahl; if (!n || n.pole) return; var q = obrazekT(n.typ, n.o, n.w, n.h); if (!q) return; c.globalAlpha = n.ok !== false ? 0.82 : 0.55; sprite(c, q.z, (n.x - n.y) * K, (n.x + n.y) * L, q.zr); c.globalAlpha = 1; }

    /* staveniště: dům roste zdola, kolem lešení */
    function vrchZ(z) { return z.vy != null ? z.vy : z.nahr ? 34 * z.m : 0; }
    function lesen(b, po, jenKolem) {
      var q = obrazek(b), X = (b.x - b.y) * K, Y = (b.x + b.y) * L, dole = Y + (b.w + b.h) * L, z = q && q.z, vy = z ? Math.max(26, (z.ky - vrchZ(z)) / z.m + (b.w + b.h) * L * 0.5) : 60, i, a, d, e;
      var ns = Math.min(b.w, b.h, 5);          // hotový obrázek staveniště; u obdélníku menší čtverec doprostřed
      if (!jenKolem && po < 0.62 && O.ma('staveniste_' + ns)) {
        var sq = obrazekT('staveniste_' + ns, b.o, ns, ns), px = (b.w - ns) / 2, py = (b.h - ns) / 2;
        if (sq) { if (b.w !== b.h) { c.beginPath(); kosoctverec(c, b.x, b.y, b.w, b.h, 0.08); c.fillStyle = 'rgba(176,148,100,.8)'; c.fill(); } sprite(c, sq.z, X + (px - py) * K, Y + (px + py) * L, sq.zr); return; }
        q = obrazek(b); z = q && q.z;
      }
      if (b.w < 2 && b.h < 2) { if (z) { c.globalAlpha = 0.35 + 0.65 * po; sprite(c, z, X, Y, q.zr); c.globalAlpha = 1; } return; }
      if (jenKolem && b.w * b.h < 3) return;
      if (!jenKolem) { c.beginPath(); kosoctverec(c, b.x, b.y, b.w, b.h, 0.05); c.fillStyle = '#b79a68'; c.fill(); c.strokeStyle = 'rgba(120,96,56,.6)'; c.lineWidth = 2; c.stroke(); }
      var roste = mez((po - 0.12) / 0.8, 0, 1), o = 0.14, x0 = b.x + o, x1 = b.x + b.w - o, y0 = b.y + o, y1 = b.y + b.h - o, vl = vy * (jenKolem ? 0.45 : 0.72), pat = Math.max(1, Math.round(vl / 26)), hot = Math.max(1, Math.ceil(pat * mez(po * 1.6, 0.15, 1))), vh = vl * hot / pat;
      function tyc(p, r, s, w) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(r[0], r[1]); c.stroke(); }
      c.lineCap = 'round';
      for (i = 0; !jenKolem && i <= b.w; i++) { a = x0 + (x1 - x0) * i / b.w; tyc(P(a, y0), P(a, y0, vh), '#a5804e', 2); }
      for (i = 0; !jenKolem && i <= b.h; i++) { a = y0 + (y1 - y0) * i / b.h; tyc(P(x0, a), P(x0, a, vh), '#a5804e', 2); }
      if (jenKolem) { /* dům už stojí */ } else if (z && roste > 0) {
        var rez = dole - (dole - (Y - (z.ky - vrchZ(z)) / z.m)) * (0.22 + 0.78 * roste); c.save(); c.beginPath(); c.moveTo(X - 500, rez); for (i = -10; i <= 10; i++) c.lineTo(X + i * 50, rez + (i & 1 ? 5 : -3)); c.lineTo(X + 500, dole + 60); c.lineTo(X - 500, dole + 60); c.clip(); sprite(c, z, X, Y, q.zr); c.restore();
      } else {
        a = P(b.x + b.w * 0.35, b.y + b.h * 0.6);
        for (i = 0; i < 3; i++) { var u = a[1] - i * 5; mnoho(c, [[a[0] - 14, u], [a[0] + 8, u + 11], [a[0] + 8, u + 6], [a[0] - 14, u - 5]], i & 1 ? '#c98a5b' : '#b8744a'); mnoho(c, [[a[0] + 8, u + 11], [a[0] + 18, u + 6], [a[0] + 18, u + 1], [a[0] + 8, u + 6]], '#96583a'); mnoho(c, [[a[0] - 14, u - 5], [a[0] + 8, u + 6], [a[0] + 18, u + 1], [a[0] - 4, u - 10]], '#dba878'); }
        a = P(b.x + b.w * 0.72, b.y + b.h * 0.42); c.fillStyle = '#d9c08c'; c.beginPath(); c.moveTo(a[0] - 20, a[1] + 5); c.quadraticCurveTo(a[0], a[1] - 24, a[0] + 20, a[1] + 5); c.quadraticCurveTo(a[0], a[1] + 13, a[0] - 20, a[1] + 5); c.fill();
      }
      for (i = jenKolem ? b.w : 0; i <= b.w; i++) { a = x0 + (x1 - x0) * i / b.w; tyc(P(a, y1), P(a, y1, vh + 5), '#c79a5f', 2.6); }
      for (i = 0; i < b.h; i++) { a = y0 + (y1 - y0) * i / b.h; tyc(P(x1, a), P(x1, a, vh + 5), '#a9824f', 2.6); }
      for (i = 1; i <= hot; i++) {
        var v = vl * i / pat; d = P(x0, y1, v); e = P(x1, y1, v); a = P(x1, y0, v); if (!jenKolem) mnoho(c, [d, e, [e[0], e[1] + 3.6], [d[0], d[1] + 3.6]], '#d9b47c'); mnoho(c, [e, a, [a[0], a[1] + 3.6], [e[0], e[1] + 3.6]], '#b98f58');
        if (i === 1 && !jenKolem) { tyc(P(x0, y1), P(x0 + (x1 - x0) / b.w, y1, v), 'rgba(190,150,96,.9)', 1.6); tyc(P(x1, y0), P(x1, y0 + (y1 - y0) / b.h, v), 'rgba(160,122,74,.9)', 1.6); }
      }
    }
    function postup(b) { if (b.hotovo && !b.vylepsuje) return 1; if (b.konec && b.at) return mez((S.now + nyni() - tS - b.at) / (b.konec - b.at), 0, 1); return b.postup || 0; }
    // kam patří bublina: nad střechu, u plochých věcí (pole, hřiště) nad střed
    function vrchB(b) { if (planek) return (b.x + b.y) * L + (b.w + b.h) * L * 0.5 - 24 - 8 * b.w; var q = obrazek(b), Y = (b.x + b.y) * L, v = q ? Y - (q.z.ky - vrchZ(q.z)) / q.z.m : Y - 60; return v > Y - 13 && b.w > 1 ? Y + (b.w + b.h) * L / 2 - 16 : v; }

    var viditelne = [], zive = [];
    var stale = false, pev = null, pevKlic = '', pevT = 0, posledniKlic = '', klicN = 0, minule = [], oznT = 0, nverze = 0, dilV = 0, L3s = null;
    function barvaTonu(bv) { return bv[0] + bv[1] + bv[2] < 760 ? 'rgb(' + (bv[0] | 0) + ',' + (bv[1] | 0) + ',' + (bv[2] | 0) + ')' : ''; }
    function snimek(t, hybe) {
      tik++; dilStaven = 0; proj(); ostr = s0 > 2.35; var h = hodina(), sv = planek ? 0 : svetla(h), W = cv.width, H = cv.height, ton = planek ? '' : barvaTonu(barvaDne(h));
      vidX0 = -tx / s0; vidY0 = -ty / s0; vidX1 = (W - tx) / s0; vidY1 = (H - ty) / s0;
      if (!S || !T) { pozadi(W, H); return 0; }
      if (sv > 0.01) overOkna(t);
      // když se kamera nehýbe, stojí v paměti hotový obraz všeho stálého a překresluje se jen okolí toho, co se hýbe
      var klic = [kam.x, kam.y, kam.z, stredX, stredY, dpr, W, H, verze, nverze, dilV, vykon].join();
      klicN = klic === posledniKlic ? klicN + 1 : 0; posledniKlic = klic;
      var smi = !hybe && !foto && !V.bezMezi && klicN > 0 && !poskoky.size && !(St && !planek && St.deje()) && !(oznacena && !klid && t - oznT < 1750), jeTon = ton + '|' + (sv * 60 | 0);
      if (smi && pevKlic === klic && (t - pevT < 3000 || St || !stavise())) { castecny(t, h, sv, ton, minule.ton !== jeTon); minule.ton = jeTon; return minule.ceka; }
      var ceka;
      if (smi) {
        if (!pev) pev = platno(W, H); if (pev.width !== W || pev.height !== H) { pev.width = W; pev.height = H; }
        var hl = c; c = pev.getContext('2d', { alpha: false }); stale = true; doPameti = true;
        try { ceka = scena(t, hybe, W, H, sv); } finally { c = hl; stale = doPameti = false; }
        if (dilStaven) klic = ''; pevKlic = ceka ? '' : klic; pevT = t; castecny(t, h, sv, ton, true); minule.ton = jeTon; minule.ceka = 0; return ceka;
      }
      ceka = scena(t, hybe, W, H, sv); nadScenou(t, h, sv, ton, hybe); minule.length = 0; minule.ton = ''; return ceka;
    }
    function stavise() { for (var i = 0; i < viditelne.length; i++) { var b = viditelne[i].b; if (b && (!b.hotovo || b.vylepsuje)) return true; } return false; }
    function cele() { var r = rozliseni(), D = strana(r); for (var j = Math.floor(vidY0 / D); j <= Math.floor(vidY1 / D); j++) for (var i = Math.floor(vidX0 / D); i <= Math.floor(vidX1 / D); i++) { var d = vMape(i, j, D) && dily.get(klicDilu(i, j, r)); if (!d || !d.a) return false; } return true; }
    function pozadi(W, H, bez) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; if (!bez) { c.fillStyle = MLHA; c.fillRect(0, 0, W, H); } c.imageSmoothingEnabled = true; c.imageSmoothingQuality = vykon > 1 ? 'low' : 'medium'; }
    // odlesk oblohy: měkký výřez z obrázku třpytu, pomalu se rozsvítí, popluje a zhasne
    var LW = 60, LH = 22, trpyt = null;
    function pripravTrpyt() {
      var z = O.hd('#lesk1'); if (trpyt && (trpyt.hd || !z)) return trpyt; var q = platno(LW * 4, LH * 4 * 8), g = q.getContext('2d'), m = platno(LW * 4, LH * 4), n = m.getContext('2d'), i, k, MI = [[230, 300], [150, 560], [400, 540], [820, 130], [140, 30], [640, 310], [380, 800], [760, 790]];
      var r = n.createRadialGradient(0, 0, 0, 0, 0, LW * 2); r.addColorStop(0, '#000'); r.addColorStop(0.5, 'rgba(0,0,0,.85)'); r.addColorStop(1, 'rgba(0,0,0,0)');
      for (i = 0; i < 8; i++) {
        n.setTransform(1, 0, 0, 1, 0, 0); n.globalCompositeOperation = 'source-over'; n.clearRect(0, 0, LW * 4, LH * 4);
        if (z) { for (k = 0; k < 2; k++) n.drawImage(z.img, MI[i][0], MI[i][1], LW * 4, LH * 4, 0, 0, LW * 4, LH * 4); n.globalAlpha = 0.6; n.drawImage(m, 0, 0); n.globalAlpha = 1; }
        else for (k = 0; k < 6; k++) { n.fillStyle = 'rgba(227,246,251,' + (0.2 + hash(i, k, 721) * 0.3) + ')'; n.beginPath(); n.ellipse(LW * (1 + hash(i, k, 722) * 2), LH * (1 + hash(i, k, 723) * 2), 12 + hash(i, k, 724) * 26, 1.6 + hash(i, k, 725) * 2.2, -0.05, 0, TAU); n.fill(); }
        n.globalCompositeOperation = 'destination-in'; n.setTransform(1, 0, 0, LH / LW, LW * 2, LH * 2); n.fillStyle = r; n.fillRect(-LW * 2, -LW * 2, LW * 4, LW * 4); g.drawImage(m, 0, i * LH * 4);
      }
      return trpyt = { img: q, hd: !!z };
    }
    function vidimLesk(q) { var X = (q[0] - q[1]) * K, Y = (q[0] + q[1]) * L; return X > vidX0 - 40 && X < vidX1 + 40 && Y > vidY0 - 14 && Y < vidY1 + 14 && volnyLesk(q); }
    function lesky(t) { if (!plan.lesky.length) return; pripravTrpyt(); for (var i = 0; i < plan.lesky.length; i++) if (vidimLesk(plan.lesky[i])) odlesek(plan.lesky[i], t); }
    function silaLesku(q, t) { return klid ? 0.55 : mez((Math.sin(t * 0.00052 * (0.7 + q[2] * 0.6) + q[2] * 40) + 0.25) / 1.25, 0, 1); }
    function plujeLesk(q, t) { return klid ? 0 : Math.sin(t * 0.00023 + q[2] * 30) * 7; }
    function odlesek(q, t) { var a = silaLesku(q, t); if (a < 0.03) return; c.globalAlpha = a; c.drawImage(trpyt.img, 0, q[3] * LH * 4, LW * 4, LH * 4, (q[0] - q[1]) * K - LW / 2 + plujeLesk(q, t), (q[0] + q[1]) * L - LH / 2, LW, LH); c.globalAlpha = 1; }
    // lesk se kreslí jen tam, kde přes něj nic nestojí (zjistí se jednou pro každé uspořádání)
    function volnyLesk(q) { if (q.w === verze) return q.o; q.w = verze; q.o = false; var X = (q[0] - q[1]) * K, Y = (q[0] + q[1]) * L, i, k; if (obsaz[Math.floor(q[1]) * N + Math.floor(q[0])]) return false;
      for (i = 0; i < statika.length; i++) { var a = statika[i], b = a.b; if (a.x1 < X - 36 || a.x0 > X + 36 || a.y1 < Y - 9 || a.y0 > Y + 9) continue; if (a.s) { if (Math.abs(a.s.X - X) < 58 && Y < a.s.Y + 8 && Y > a.s.Y - (a.s.spr ? 40 : 135)) return false; continue; } if (!b) continue; if (!b.hotovo) return false; var o = obrazek(b); for (k = 0; o && k < 9; k++) if (nepruhledny(o.z, o.zr, b.x, b.y, X + (k % 3 - 1) * 28, Y + ((k / 3 | 0) - 1) * 7)) return false; }
      return q.o = true; }
    // vše až po večerní přítmí; při stale=true bez lidí, zvířat, ohně a dalších pohyblivých věcí
    function scena(t, hybe, W, H, sv) {
      var i, a, b, X, Y, q, ceka; pozadi(W, H, cele());
      ceka = krajina(0, foto ? Infinity : nyni() + (t - zoomT < 700 && t - zoomT >= 90 && prsty.size < 2 ? 34 : hybe ? 3 : casy.n < 90 && t - start < 4000 ? 45 : 12)); svet(c);
      if (!stale && vykon < 2 && sv < 0.5) lesky(t);
      if (!foto && oznacena && (b = bud.get(oznacena))) {
        a = klid || t - oznT > 1700 ? 0.5 : 0.5 + 0.5 * Math.sin((t - oznT) / 260); c.lineJoin = 'round'; c.beginPath(); kosoctverec(c, b.x, b.y, b.w, b.h, -0.1 - a * 0.05);
        c.fillStyle = 'rgba(255,246,206,.45)'; c.fill(); c.strokeStyle = '#fffaf0'; c.lineWidth = 4.5; c.stroke(); c.strokeStyle = '#ef8f56'; c.lineWidth = 2; c.stroke();
      }
      if (!foto) { if (okr) kresliOkruh(t); kresliNahled(); }
      viditelne.length = 0; for (i = 0; i < statika.length; i++) { a = statika[i]; if (a.x1 > vidX0 && a.x0 < vidX1 && a.y1 > vidY0 && a.y0 < vidY1) viditelne.push(a); }
      predLes.length = 0; if (stale) zive.length = 0; else ziveVeVyrezu();
      var L3 = O.lesni(), zi = 0, zn = zive.length; L3s = L3;
      for (i = 0; i < viditelne.length; i++) { a = viditelne[i]; while (zi < zn && zive[zi].n < a.n) zivy(zive[zi++], L3); if (predLes.length) predStalou(a, L3); staly(a, t, L3); }
      while (zi < zn) zivy(zive[zi++], L3); if (predLes.length) dokresliLes(L3, function () { return true; }); girlandy(t, O.drobne(), 0); krajina(1); svet(c); return ceka;
    }
    /* co stojí před vybraným domem, je průsvitné; v plánu jsou domy malé a každý na svém pozemku */
    var planek = false, pruhl = null, pruhlK = '', BARVA_P = { domy: '#f3b562', obchody: '#ef8f6a', sluzby: '#6fa9cf', zabava: '#b58bd0', spolecne: '#e3c04f', ozdoby: '#9cc36b' };
    function pruhledne(a) {
      if (!oznacena || foto || planek) return false; var kl = oznacena + '|' + verze; if (kl !== pruhlK) { pruhlK = kl; pruhl = null; var v = null, i, j, k, o; for (i = 0; i < statika.length; i++) if (statika[i].b && statika[i].b.id === oznacena) { v = statika[i]; break; }
        if (v) { var bo = [], q = v.b.hotovo && obrazek(v.b); if (q) q = { z: q.z, zr: q.zr }; for (j = 1; j < 12; j++) for (k = 1; k < 12; k++) { var X = v.x0 + (v.x1 - v.x0) * j / 12, Y = v.y0 + (v.y1 - v.y0) * k / 12, f = dlazZ(X, Y); if (q ? nepruhledny(q.z, q.zr, v.b.x, v.b.y, X, Y) : f[0] >= v.b.x && f[0] < v.b.x + v.b.w && f[1] >= v.b.y && f[1] < v.b.y + v.b.h) bo.push([X, Y]); }
          for (i = v.n + 1; i < statika.length; i++) { o = statika[i]; if (o.x1 < v.x0 || o.x0 > v.x1 || o.y1 < v.y0 || o.y0 > v.y1) continue; var h = 0, oq = o.b && obrazek(o.b); if (oq) oq = { z: oq.z, zr: oq.zr }; for (j = 0; j < bo.length; j++) { X = bo[j][0]; Y = bo[j][1]; if (X < o.x0 || X > o.x1 || Y < o.y0 || Y > o.y1) continue; if (o.b ? oq && nepruhledny(oq.z, oq.zr, o.b.x, o.b.y, X, Y) : o.s ? Math.abs(X - o.s.X) < 26 && Y < o.s.Y : false) h++; } if (h > bo.length * 0.07) (pruhl = pruhl || new Set()).add(o.b ? o.b.id : o.s); } } }
      return !!(pruhl && pruhl.has(a.b ? a.b.id : a.s));
    }
    function dlazZ(X, Y) { return [(X / K + Y / L) / 2, (Y / L - X / K) / 2]; }
    function maly(a, t) { var b = a.b, q = obrazek(b), X = (b.x - b.y) * K, Y = (b.x + b.y) * L, sx = X + (b.w - b.h) * K / 2, sy = Y + (b.w + b.h) * L / 2, T0 = M.data && M.data.T[b.t], m = b.w * b.h < 2 ? 0.6 : 0.52, vyb = b.id === oznacena;
      c.beginPath(); kosoctverec(c, b.x, b.y, b.w, b.h, 0.07); c.lineJoin = 'round'; c.fillStyle = BARVA_P[T0 && T0.druh] || '#d9c79a'; c.globalAlpha = 0.62; c.fill(); c.globalAlpha = 1; c.strokeStyle = vyb ? '#ef6f3f' : '#fffaf0'; c.lineWidth = vyb ? 4 : 2.2; c.stroke(); if (!q) return;
      c.save(); c.translate(sx, sy); c.scale(m, m); c.translate(-sx, -sy); if (!b.hotovo) c.globalAlpha = 0.5; var hd = ostr && !q.z.nahr && O.hd(q.id); sprite(c, hd || q.z, X, Y, hd && hd.o ? 0 : q.zr); c.restore(); }
    var doPameti = false; function stavi_(a) { return !!(St && !klid && a.b && (!a.b.hotovo || a.b.vylepsuje)); }
    function staly(a, t, L3) {
      if (planek) { if (a.b) return maly(a, t); if (a.s) { c.globalAlpha = 0.28; strom1(c, a.s, L3); c.globalAlpha = 1; return; } }
      if (doPameti && stavi_(a)) return; if ((a.b || a.s) && pruhledne(a)) { vrstvou(a, function () { staly1(a, t, L3); }, 0.3); return; } staly1(a, t, L3); }
    // celý dům najednou zprůhlední přes pomocné plátno (kusy by se jinak sčítaly)
    var vrs = null; function vrstvou(a, fn, al) {
      var x0 = Math.max(0, Math.floor(tx + a.x0 * s0) - 4), y0 = Math.max(0, Math.floor(ty + a.y0 * s0) - 4), x1 = Math.min(cv.width, Math.ceil(tx + a.x1 * s0) + 4), y1 = Math.min(cv.height, Math.ceil(ty + a.y1 * s0) + 4), w = x1 - x0, v = y1 - y0; if (w < 1 || v < 1) return; if (!vrs) vrs = platno(256, 256); if (vrs.width < w || vrs.height < v) { vrs.width = Math.max(vrs.width, w); vrs.height = Math.max(vrs.height, v); }
      var hl = c, T_ = hl.getTransform(), dx = T_.e - tx, dy = T_.f - ty; c = vrs.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, w, v); c.setTransform(s0, 0, 0, s0, tx - x0, ty - y0); try { fn(); } finally { c = hl; }
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = al; c.drawImage(vrs, 0, 0, w, v, x0 + dx, y0 + dy, w, v); c.restore();
    }
    function staly1(a, t, L3) { if (a.s) strom1(c, a.s, L3); else if (a.e) { if (!(stale && hybeSe(a.e))) doplnek(a.e, t); } else budovaKresli(a.b, t); }
    function hybeSe(e) { return e.d === 'host' || (e.kyve && !klid); }
    var nanec = null;
    function ziveVeVyrezu() {
      zive.length = 0; if (!Z || planek) return; if (Z.vyrez) Z.vyrez([vidX0, vidY0, vidX1, vidY1], s0, kam.z); var q = Z.zive() || [], i, a, X, Y; if (St) q = q.concat(St.zive());
      for (i = 0; i < q.length; i++) { a = q[i]; X = (a.x - a.y) * K; Y = (a.x + a.y) * L; if (X > vidX0 - 40 && X < vidX1 + 40 && Y > vidY0 - 10 && Y < vidY1 + 46) { a.Y = Y; a.X = X; a.n = misto(a); zive.push(a); } }
      zive.sort(function (p, r) { return p.n - r.n || p.Y - r.Y; });
      // kdo ještě nemá složenou podobu, jde na řadu dřív než další kroky těch hotových, od středu obrazovky
      var nov = null, sx = (vidX0 + vidX1) / 2, sy = (vidY0 + vidY1) / 2; for (i = 0; i < zive.length; i++) { a = zive[i]; if (a.druh === 'clovek' && a.cekaObr !== 0 && a.a > 0.02) (nov = nov || []).push(a); }
      if (!nov) return; nov.sort(function (p, r) { return Math.abs(p.X - sx) + Math.abs(p.Y - sy) - Math.abs(r.X - sx) - Math.abs(r.Y - sy); });
      if (!nanec) nanec = platno(1, 1).getContext('2d'); var od = nyni(); for (i = 0; i < nov.length && nyni() - od < 6; i++) { a = nov[i]; q = a.cekaObr; Z.kresli(nanec, a, 1); if (a.cekaObr) { a.cekaObr = q || 0.5; break; } }
    }
    function nadScenou(t, h, sv, ton, hybe) {
      var D = O.drobne();
      if (Z && Z.kresliMotyly && !planek) Z.kresliMotyly(c, t / 1000);
      if (!klid && !planek) kour(t, h, D);
      if (ton) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'multiply'; c.fillStyle = ton; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }
      if (sv > 0.01) { nocT = t; noc(t, sv, h, D, hybe); } else if (sp && sp.width > 1 && t - nocT > 15000) { sp.width = sp.height = 1; if (spm) spm.width = spm.height = 1; spk.v = 0; spk.ohne = null; zare_.clear(); }
      svet(c); if (Z && Z.nad && !planek) { Z.nad(c, s0); svet(c); } if (!planek) stity(); if (!foto) { nahledStavba(); bubliny(t, D); letici(t, D); } uklidDilu();
    }

    /* ---------- jen změněná místa ---------- */
    var BU = 32, mriz = null, mrS = 0, mrV = 0;
    function castecny(t, h, sv, ton, vse) {
      var W = cv.width, H = cv.height, nove = [], i, j, a, b, o, X, Y, q, D = O.drobne(), po = [];
      function R(x0, y0, x1, y1) { var r = [Math.floor(tx + x0 * s0) - 2, Math.floor(ty + y0 * s0) - 2, Math.ceil(tx + x1 * s0) + 2, Math.ceil(ty + y1 * s0) + 2]; if (r[2] > 0 && r[3] > 0 && r[0] < W && r[1] < H) nove.push(r); return r; }
      ziveVeVyrezu(); if (ostr) hdZem(t);
      for (i = 0; i < zive.length; i++) { a = zive[i]; X = a.X; Y = a.Y; a.r = a.druh === 'stavar' ? R(X - 40, Y - 66, X + 44, Y + 22) : a.druh === 'clovek' ? (a.o && a.o.jde ? R(X - 24, Y - 46, X + 28, Y + 12) : R(X - 34, Y - 58, X + 36, Y + 18)) : a.druh === 'kachna' || a.druh === 'slepice' || a.druh === 'kocka' ? R(X - 18, Y - 26, X + 22, Y + 10) : a.druh === 'pes' ? R(X - 26, Y - 32, X + 32, Y + 14) : R(X - 84, Y - 74, X + 88, Y + 46); if (a.druh === 'clovek' && Z.nad && (h > 20.9 || h < 5.1) && a.o && a.o.sc && a.o.sc.v && a.o.sc.v.lucerna) R(X - 42, Y - 58, X + 56, Y + 40); if (a.druh === 'clovek' && kam.z >= 0.95 && a.o && a.o.ho) { var m = 1 / kam.z, kr = X - vidX0 < 100 * m || vidX1 - X < 100 * m ? 185 : 98; R(X - kr * m, Y - 27 - 122 * m, X + kr * m, Y - 14); } po.push(a); }
      for (i = 0; i < viditelne.length; i++) {
        a = viditelne[i]; b = a.b; if (a.e && hybeSe(a.e)) { X = (a.e.x - a.e.y) * K; Y = (a.e.x + a.e.y) * L; po.push({ n: a.n, _s: a, r: R(X - 40, Y - 62, X + 44, Y + 44) }); }
        if (planek) continue;
        if (stavi_(a)) { var vs = St.vrch(b), po_ = { n: a.n, _s: a }; X = (b.x - b.y) * K; Y = (b.x + b.y) * L; po_.r = R(X - b.h * K - 52, Y + Math.min(vs == null ? -90 : vs, -60) - 56, X + b.w * K + 96, Y + (b.w + b.h) * L + 44); po.push(po_); if (!b.hotovo) continue; }
        if (!b || !b.hotovo || klid) continue; X = (b.x - b.y) * K; Y = (b.x + b.y) * L;
        if (b.t === 'mlyn' && O.list('lopaty')) { q = O.list('lopaty').d; o = b.o ? q.o.pata : q.pata; po.push({ n: a.n + 0.2, _m: b, X: X, Y: Y, r: R(X - o[0] / 2, Y - o[1] / 2, X - o[0] / 2 + q.sirka / 2, Y - o[1] / 2 + q.vyska / 2) }); }
        if (b.t === 'ohniste') { po.push({ n: a.n + 0.2, _o: 1, obr: !!O.dej(velkyOhen() ? 'taborak' : 'ohniste', true), X: X, Y: Y + 25, r: R(X - 15, Y - 14, X + 15, Y + 34) }); if (sv > 0.01) R(X - 112, Y - 38, X + 112, Y + 86); }
      }
      if (!klid) kourMista(h).forEach(function (k) { R(k[0] - 8, k[1] - 62, k[0] + 32, k[1] + 6); });
      if (sv < 0.5 && vykon < 2 && !klid) plan.lesky.forEach(function (q) { if (!vidimLesk(q) || silaLesku(q, t) < 0.03) return; X = (q[0] - q[1]) * K + plujeLesk(q, t); Y = (q[0] + q[1]) * L; R(X - LW / 2, Y - LH / 2, X + LW / 2, Y + LH / 2); });
      if (sv > 0.01) plan.odlesky.forEach(function (q) { if (zakryto(q)) return; X = (q[0] - q[1]) * K; Y = (q[0] + q[1]) * L; R(X - 6, Y - 3, X + 6, Y + 4); });
      if (Z && Z.kresliMotyly && h > 7.9 && h < 19.6) R0motyli(R);
      if (sv > 0.01 && Z && Z.auta) (Z.auta() || []).forEach(function (a) { if (a.a > 0.1) { X = (a.x - a.y) * K; Y = (a.x + a.y) * L; R(X - 66, Y - 34, X + 66, Y + 34); } });
      for (i = 0; i < bubl.length; i++) if (bubl[i].sk) { a = bubl[i]; nove.push([(a.x - 26) * dpr | 0, (a.y - 34) * dpr | 0, (a.x + 26) * dpr | 0, (a.y + 34) * dpr | 0]); }
      if (efekty.length || minule.ef) vse = true;      // letící mince jdou přes celou obrazovku
      if (!minule.length) vse = true;
      var ob = vse ? null : oblast(nove, minule, W, H); if (ob && ob.plocha > W * H * 0.62) ob = null;
      minule.length = 0; for (i = 0; i < nove.length; i++) minule.push(nove[i]); if (!minule.length) minule.push([0, 0, 1, 1]); minule.ef = efekty.length > 0; minule.ceka = 0;
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.imageSmoothingQuality = vykon > 1 ? 'low' : 'medium';
      if (ob) { c.beginPath(); for (i = 0; i < ob.length; i++) c.rect(ob[i][0], ob[i][1], ob[i][2], ob[i][3]); c.clip(); for (i = 0; i < ob.length; i++) { q = ob[i]; c.drawImage(pev, q[0], q[1], q[2], q[3], q[0], q[1], q[2], q[3]); } } else c.drawImage(pev, 0, 0);
      svet(c); if (vykon < 2 && sv < 0.5) lesky(t);
      po.sort(function (p, r) { return p.n - r.n || (p.Y || 0) - (r.Y || 0); });
      var L3 = O.lesni();
      for (i = 0; i < po.length; i++) {
        a = po[i]; if (a.r[2] <= 0 || a.r[3] <= 0 || a.r[0] >= W || a.r[1] >= H) continue;
        // co stojí před ním, z něj ukrojí svůj obrys; samo se nepřekresluje, aby se průsvitné stíny nesčítaly
        var wx0 = (a.r[0] - tx) / s0, wx1 = (a.r[2] - tx) / s0, wy0 = (a.r[1] - ty) / s0, wy1 = (a.r[3] - ty) / s0, pred = null;
        for (j = prvniZa(a.n); j < viditelne.length; j++) { b = viditelne[j]; if (b.x1 > wx0 && b.x0 < wx1 && b.y1 > wy0 && b.y0 < wy1) { if (b.b && b.b.hotovo) { q = obrazek(b.b); if (!q || !zasahuje(q, b.b, wx0, wy0, wx1, wy1)) continue; } (pred = pred || []).push(b); } }
        var pop = poprediTu(wx0, wy0, wx1, wy1); if (!pred && !pop && !a.les) { hybne(a, t, L3); continue; }
        var rw = a.r[2] - a.r[0], rh = a.r[3] - a.r[1], hl = c; if (!vyk) vyk = platno(256, 256); if (vyk.width < rw || vyk.height < rh) { vyk.width = Math.max(vyk.width, rw + 32); vyk.height = Math.max(vyk.height, rh + 32); }
        c = vyk.getContext('2d'); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.beginPath(); c.rect(0, 0, rw, rh); c.clip(); c.clearRect(0, 0, rw, rh); c.setTransform(s0, 0, 0, s0, tx - a.r[0], ty - a.r[1]); stale = false;
        try {
          hybne(a, t, L3); c.globalAlpha = 1; c.globalCompositeOperation = 'destination-out'; stale = true;
          if (a.les) for (j = 0; j < a.les.length; j++) strom1(c, a.les[j], L3); if (pred) for (j = 0; j < pred.length; j++) staly(pred[j], t, L3);
          if (pop) { c.setTransform(1, 0, 0, 1, -a.r[0], -a.r[1]); pop.forEach(poprediDil); }
        } finally { stale = false; c.restore(); c = hl; }
        hl.setTransform(1, 0, 0, 1, 0, 0); hl.drawImage(vyk, 0, 0, rw, rh, a.r[0], a.r[1], rw, rh); svet(hl);
      }
      nadScenou(t, h, sv, ton, false); c.restore();
    }
    var vyk = null;
    function hybne(a, t, L3) { if (a._s) staly(a._s, t, L3); else if (a._m) lopaty(c, a._m, a.X, a.Y, t); else if (a._o) plamen(a.X, a.Y, t, a.obr); else if (a.druh === 'stavar') St.clovek(c, a, t, stav_()); else Z.kresli(c, a, s0); }
    function prvniZa(n) { var lo = 0, hi = viditelne.length, m; while (lo < hi) { m = (lo + hi) >> 1; if (viditelne[m].n <= n) lo = m + 1; else hi = m; } return lo; }
    function zasahuje(q, b, x0, y0, x1, y1) { var z = q.z, k = 1 / z.m, X = (b.x - b.y) * K, Y = (b.x + b.y) * L, a = q.zr ? X - (z.w - z.kx) * k : X - z.kx * k; return a < x1 && a + z.w * k > x0 && Y - z.ky * k < y1 && Y + (z.h - z.ky) * k > y0; }
    function poprediTu(x0, y0, x1, y1) { var v = null, r = rozliseni(), D = strana(r); for (var j = Math.floor(y0 / D); j <= Math.floor(y1 / D); j++) for (var i = Math.floor(x0 / D); i <= Math.floor(x1 / D); i++) { var d = dily.get(klicDilu(i, j, r)); if (d && d.b && i * D + d.bx / r < x1 && i * D + (d.bx + d.b.width) / r > x0 && j * D + d.by / r < y1 && j * D + (d.by + d.b.height) / r > y0) (v = v || []).push(d); } return v; }
    function poprediDil(d) { var D = strana(d.r), x0 = Math.round(tx + d.i * D * s0), y0 = Math.round(ty + d.j * D * s0), w = Math.round(tx + (d.i + 1) * D * s0) - x0, v = Math.round(ty + (d.j + 1) * D * s0) - y0; dejPopredi(c, d, x0, y0, w, v); }
    // odlesky pod domy se nekreslí (zjistí se jednou pro každé uspořádání)
    function zakryto(q) { if (q.v === verze) return q.z; q.v = verze; q.z = false; var X = (q[0] - q[1]) * K, Y = (q[0] + q[1]) * L; for (var i = 0; i < statika.length; i++) { var a = statika[i], b = a.b; if (!b || !b.hotovo || X < a.x0 || X > a.x1 || Y < a.y0 || Y > a.y1) continue; var o = obrazek(b); if (o && nepruhledny(o.z, o.zr, b.x, b.y, X, Y)) { q.z = true; break; } } return q.z; }
    function R0motyli(R) { var m = Z.motyli ? Z.motyli() : null; if (m) m.forEach(function (o) { R((o.x - o.y) * K - 10, (o.x + o.y) * L - o.v - 12, (o.x - o.y) * K + 10, (o.x + o.y) * L - o.v + 10); }); else viditelne.forEach(function (a) { var b = a.b; if (b && /^(zahon|kvetinarstvi|sad|jablon|ker|vcelin)$/.test(b.t)) R(a.x0 - 10, (b.x + b.y) * L - 50, a.x1 + 10, a.y1 + 6); }); }
    // sloučí obdélníky do buněk 32 px a z nich udělá co nejméně nepřekrývajících se kusů
    function oblast(A, B, W, H) {
      var sl = Math.ceil(W / BU), ra = Math.ceil(H / BU), v = [], x, y, i, k; if (mrS !== sl || mrV !== ra) { mriz = new Uint8Array(sl * ra); mrS = sl; mrV = ra; } else mriz.fill(0);
      for (k = 0; k < 2; k++) { var P1 = k ? B : A; for (i = 0; i < P1.length; i++) { var q = P1[i], x0 = Math.max(0, q[0] / BU | 0), x1 = Math.min(sl - 1, (q[2] - 1) / BU | 0), y1 = Math.min(ra - 1, (q[3] - 1) / BU | 0); for (y = Math.max(0, q[1] / BU | 0); y <= y1; y++) for (x = x0; x <= x1; x++) mriz[y * sl + x] = 1; } }
      var otev = new Map(), pl = 0;
      for (y = 0; y < ra; y++) { var dal = new Map(); for (x = 0; x < sl; x++) if (mriz[y * sl + x]) { var z = x; while (x < sl && mriz[y * sl + x]) x++; var kl = z * 1000 + x, o = otev.get(kl); if (o) o[3] += BU; else { o = [z * BU, y * BU, (x - z) * BU, BU]; v.push(o); } dal.set(kl, o); pl += (x - z) * BU * BU; } otev = dal; }
      v.plocha = pl; return v;
    }
    // stromy z podkladu, které stojí před lidmi, se domalují jednou za celý hlouček; dřív je maloval každý člověk zvlášť a stín se u davu nasčítal do černa
    var predLes = [];
    function zivy(o, L3) { if (predLes.length) dokresliLes(L3, function (s) { return s.Y <= o.Y; }); if (o.druh === 'stavar') St.clovek(c, o, nyni(), stav_()); else Z.kresli(c, o, s0); if (o.les) for (var i = 0; i < o.les.length; i++) if (predLes.indexOf(o.les[i]) < 0) predLes.push(o.les[i]); }
    function dokresliLes(L3, kdy) { var z = [], i, v = predLes.slice().sort(function (p, q) { return p.Y - q.Y; }); for (i = 0; i < v.length; i++) if (kdy(v[i])) strom1(c, v[i], L3); else z.push(v[i]); predLes = z; }
    function predStalou(a, L3) { dokresliLes(L3, function (s) { return a.x1 > s.X - 60 && a.x0 < s.X + 60 && a.y1 > s.Y - 130 && a.y0 < s.Y + 20; }); }
    function misto(o) { // pořadí mezi stálými objekty; přepočet jen po kousku cesty
      var kx = Math.round(o.x * 6), ky = Math.round(o.y * 6); if (o.kv === verze && o.kx === kx && o.ky === ky) return o.n;
      o.kv = verze; o.kx = kx; o.ky = ky; var n = -1, X = (o.x - o.y) * K, e = 0.02;
      for (var i = statika.length - 1; i >= 0; i--) { var a = statika[i]; if (a.p > X - 9 && a.l < X + 9 && (a.x2 <= o.x + e || a.y2 <= o.y + e || (a.b && a.x < o.x && a.y < o.y && a.x2 > o.x && a.y2 > o.y))) { n = i; break; } }
      n += 0.5; o.les = null;   // na kraji lesa: stromy z podkladu, které stojí před ním, se přes něj domalují
      if (plan.typ(Math.floor(o.x), Math.floor(o.y)) === 'les') { var Y = (o.x + o.y) * L, l = []; for (i = 0; i < stromy.length; i++) { var s = stromy[i]; if (s.Y <= Y + 1) continue; if (s.Y > Y + 170) break; if (s.tr === 0 && Math.abs(s.X - X) < 48 && !(na(s.x, s.y) && obsaz[s.y * N + s.x])) l.push(s); } if (l.length) o.les = l; }
      return n;
    }
    function budovaKresli(b, t) {
      if (!b.hotovo) { if (St) St.kresli(c, b, postup(b), t, stav_()); else lesen(b, postup(b)); return; }
      var q = obrazek(b), hd = q && ostr && !q.z.nahr && O.hd(q.id), X = (b.x - b.y) * K, Y = (b.x + b.y) * L, p; if (!q) return; var z = hd || q.z, zr = hd && hd.o ? 0 : q.zr; p = poskoky.get(b.id);
      if (p) {
        var k = (t - p) / 520; if (k >= 1) poskoky.delete(b.id);
        else if (k > 0) { var s = 1 + Math.sin(k * 9.4) * 0.09 * (1 - k), dy = Y + (b.w + b.h) * L * 0.75; c.save(); c.translate(X, dy); c.scale(2 - s, s); c.translate(-X, -dy); sprite(c, z, X, Y, zr); c.restore(); if (St && !stale) St.dohra(c, b, t); return; }
      }
      sprite(c, z, X, Y, zr); if (b.t === 'mlyn' && !q.z.nahr && !stale) lopaty(c, b, X, Y, t); if (b.vylepsuje) { if (St) St.vylepsuje(c, b, t, stav_()); else lesen(b, 1, true); } if (St && !stale) St.dohra(c, b, t); if (V.ladeni && z.nahr && b.w > 1) O.cedule(c, b.t, (b.x + b.w / 2 - b.y - b.h) * K - (b.o ? -1 : 1) * b.w * 6 + (b.o ? b.h * K / 2 + b.w * K / 2 : 0), (b.x + b.y + (b.o ? b.w + b.h / 2 : b.w / 2 + b.h)) * L - 7, (b.w + b.h) * 40); if (b.dar) masle(b, q); if (b.t === 'ohniste' && !stale) plamen(X, Y + 25, t, !q.z.nahr);
    }
    // točící se lopaty mlýna: list 2×12 políček
    function lopaty(g, b, X, Y, t) {
      var l = O.list('lopaty'), d = l && l.d; if (!d) return; var n = (klid || !t ? 0 : Math.floor(t / 140)) % d.snimku + (b.o ? d.o.prvni : 0), p = b.o ? d.o.pata : d.pata;
      g.drawImage(l.img, (n % d.sloupcu) * d.sirka, Math.floor(n / d.sloupcu) * d.vyska, d.sirka, d.vyska, X - p[0] / 2, Y - p[1] / 2, d.sirka / 2, d.vyska / 2);
    }
    /* mašle na dárku, plamen, doplňky, girlandy, štíty */
    function smycky(b1, b2, X, Y, s) {
      c.save(); c.translate(X, Y); c.scale(s, s); c.lineJoin = 'round'; c.strokeStyle = 'rgba(70,24,34,.35)'; c.lineWidth = 1;
      [-1, 1].forEach(function (z) { c.beginPath(); c.moveTo(0, 0); c.quadraticCurveTo(5 * z, 9, 9 * z, 17); c.lineTo(5 * z, 15.5); c.lineTo(2.6 * z, 18.5); c.quadraticCurveTo(1.4 * z, 9, 0, 0); c.fillStyle = b2; c.fill(); c.stroke(); });
      [-1, 1].forEach(function (z) { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(5 * z, -13, 18 * z, -13, 17 * z, -2); c.bezierCurveTo(17 * z, 8, 6 * z, 6, 0, 0); c.fillStyle = b1; c.fill(); c.stroke(); c.beginPath(); c.ellipse(10.5 * z, -2.6, 3.6, 2.6, 0.35 * z, 0, TAU); c.fillStyle = b2; c.fill(); });
      c.beginPath(); c.ellipse(0, -0.4, 3.6, 4.2, 0, 0, TAU); c.fillStyle = b1; c.fill(); c.stroke(); c.restore();
    }
    function masle(b, q) { var t = b.dar === 'teri'; smycky(t ? '#e2607b' : '#4f8fc2', t ? '#b93f5c' : '#35699a', (b.x + b.w / 2 - b.y - b.h / 2) * K, Math.min(vrchB(b) + 24, (b.x + b.y + b.w / 2 + b.h / 2) * L - 20), 1.15 + 0.2 * Math.min(b.w, b.h)); }
    function plamen(X, Y, t, jiskry) {
      if (jiskry) { if (klid) return; var D = O.drobne(), z = D.zare, ch = 0.5 + 0.3 * Math.sin(t * 0.013) + 0.2 * Math.sin(t * 0.029); c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.2 + 0.25 * ch; c.drawImage(D.img, z.x, z.y, z.w, z.h, X - 13, Y - 19, 26, 26); for (var k = 0; k < 5; k++) { var u = (t * 0.00055 + k * 0.21) % 1; c.globalAlpha = (1 - u) * 0.9; c.fillStyle = k & 1 ? '#ffd27a' : '#ff9a3c'; c.fillRect(X + Math.sin(u * 5 + k * 2.1) * 5 - 0.5, Y - 9 - u * 25, 1.1, 1.1); } c.restore(); return; }
      for (var i = 0; i < 3; i++) { var f = klid ? 0.5 : 0.5 + 0.5 * Math.sin(t * 0.011 * (1 + i * 0.23) + i * 2), v = [15, 11, 7][i] * (0.82 + 0.3 * f), s = [5, 3.7, 2.2][i], dx = klid ? 0 : Math.sin(t * 0.006 + i) * 1.4; c.fillStyle = ['rgba(240,122,40,.92)', 'rgba(252,186,62,.95)', 'rgba(255,240,178,.95)'][i]; c.beginPath(); c.moveTo(X - s, Y - 3); c.quadraticCurveTo(X - s * 1.1, Y - v * 0.5, X + dx, Y - 3 - v); c.quadraticCurveTo(X + s * 1.1, Y - v * 0.5, X + s, Y - 3); c.quadraticCurveTo(X, Y + 1, X - s, Y - 3); c.fill(); } }
    function napis(g, txt, x, y, w, h, b, font) { if (!txt) return; var f = h; g.font = '700 ' + f + (font || U.PISMO); var s = g.measureText(txt).width; if (s > w) { f *= w / s; g.font = '700 ' + f + (font || U.PISMO); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = b; g.fillText(txt, x, y); }
    function doplnek(e, t) {
      var X = (e.x - e.y) * K, Y = (e.x + e.y) * L, z = e.spr && O.dej(e.spr), i;
      if (z) { var zs = z; z = ostry(e.spr, z); if (z !== zs && zs.text && !z.text) { var tm = z.m / zs.m; z.text = [(zs.text[0] - zs.kx) * tm + z.kx, (zs.text[1] - zs.ky) * tm + z.ky, zs.text[2] * tm, zs.text[3] * tm]; } }
      if (e.d === 'zric') { if (z) sprite(c, z, X, Y, 0); return; }
      if (e.d === 'sloup') { c.strokeStyle = '#7a5a3c'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(X, Y + 2); c.lineTo(X, Y - 50); c.stroke(); kruh(c, X, Y - 51, 2.4, '#d9a441'); return; }
      if (e.d === 'host') { host(e, X, Y + L, t); return; }
      if (z === false) return;
      c.save(); if (e.kyve && !klid) { c.translate(X, Y + L); c.rotate(Math.sin(t / 300) * 0.07 * (0.5 + 0.5 * Math.sin(t / 1700))); c.translate(-X, -Y - L); }
      if (e.d === 'obec') {
        if (z) { sprite(c, z, X, Y, 0); if (z.text) napis(c, e.text, X + (z.text[0] + z.text[2] / 2 - z.kx) / z.m, Y + (z.text[1] + z.text[3] / 2 - z.ky) / z.m, z.text[2] / z.m * 0.92, z.text[3] / z.m * 0.72, '#2c2925'); }
        else { c.fillStyle = '#8b8f90'; c.fillRect(X - 25, Y - 14, 2.4, 40); c.fillRect(X + 23, Y - 14, 2.4, 40); c.fillStyle = '#3b3a36'; c.fillRect(X - 34, Y - 24, 68, 24); c.fillStyle = '#f2c53d'; c.fillRect(X - 33, Y - 23, 66, 22); c.fillStyle = '#fbf8ee'; c.fillRect(X - 31, Y - 21, 62, 18); napis(c, e.text, X, Y - 11.6, 57, 12, '#2c2925'); }
      } else if (z) sprite(c, z, X, Y, 0);
      else { c.fillStyle = 'rgba(28,40,34,.25)'; c.beginPath(); c.ellipse(X + 5, Y + 22, 13, 4, -0.2, 0, TAU); c.fill(); c.fillStyle = '#7a5637'; c.fillRect(X - 1.6, Y + 2, 3.2, 23); c.fillStyle = '#c99b62'; c.fillRect(X - 14, Y - 8, 28, 16); c.fillStyle = e.kdo === 'teri' ? '#c4566a' : '#4f7d9a'; c.fillRect(X - 14, Y - 8, 28, 3.4); c.fillStyle = 'rgba(80,52,30,.7)'; for (i = 0; i < 2; i++) c.fillRect(X - 10, Y - 1.5 + i * 4, i ? 13 : 20, 1.4); }
      c.restore();
    }
    // vzácný host: [žena, věk, rekvizita]; podobu skládá 46_postavy
    var HOSTE = { flasinetar: [0, 66, 'flasinet'], ztraceny_turista: [0, 34, 'mapa'], balonkar: [0, 52, 'balonky'], malirka_mlhy: [1, 41, 'stojan'], dratenice: [1, 58, 'hrnce'], motylar: [0, 45, 'sitka'], capi_pozorovatelka: [1, 39, 'dalekohled'], knoflikar: [0, 63, 'kufr'], svetobeznik: [0, 29, 'mapa'], postacka_odvedle: [1, 33, 'kolo'], knihovna_na_kole: [1, 47, 'kolo'], zabi_dirigent: [0, 55, 'zaby'], lampar: [0, 60, 'tyc'], bylinkarka: [1, 67, 'kosik'], morsky_rybar: [0, 64, 'sitka'], sberatel_ozven: [0, 50, 'trouba'], potulny_krejci: [0, 57, 'latky'], vzduchoplavec: [0, 38, 'balon'], hvezdar: [0, 61, 'dalekohled'], hledacka_studanek: [1, 36, 'mapa'], ochutnavac_buchet: [0, 54, 'buchty'], harmonikar_bez_kapely: [0, 48, 'trouba'], kouzelnik: [0, 44, 'klobouk'], sberatelka_pohledu: [1, 31, 'dalekohled'], houbarska_kralovna: [1, 59, 'kosik'], posel_s_kytici: [0, 23, 'kytice'], bublinarka: [1, 27, 'bubliny'], kloboucnice: [1, 53, 'klobouky'], ochutnavac_vody: [0, 49, 'sklenice'], vynalezkyne: [1, 42, 'stroj'], pani_s_lucernou: [1, 65, 'lucerna'], basnik: [0, 30, 'mapa'] };
    var VRUCE = { mapa: [-3.4, -1.6], balonky: [3.6, 1], kytice: [0.8, -6.5], bubliny: [4.8, 1.5], tyc: [3.4, 1.5], sitka: [0.8, 1] };   // posun od nohou hosta tak, aby úchop vyšel do ruky
    function host(e, X, Y, t) {
      var D = O.drobne(), f = klid ? 0 : Math.sin(t / 380) * 2, j = String(e.co || ''), p = HOSTE[j] || [0, 50, 'kufr'], PO = M.postavy, ok = false;
      c.save(); c.globalAlpha = 0.5; c.drawImage(D.img, D.zare.x, D.zare.y, 128, 128, X - 40, Y - 20, 80, 40); c.restore();
      var DR = VRUCE[p[2]]; if (p[2] !== 'kolo' && !DR) rekvizita(p[2], X + 17, Y + 3, t);
      if (PO && PO.pripraveno && PO.pripraveno()) { try { var q = (t % 7000) / 7000, vz = PO.vzhled({ id: 'host' + j, zena: p[0], vek: p[1], povolani: '', prijmeni: j, doba: 4 }); ok = PO.kresli(c, vz, 1, !klid && !DR && q > 0.8 && PO.pocet(vz, 'mava') ? 'mava' + ((t / 170 | 0) & 1) : 0, X - 4, Y, { hd: s0 > 2.6, mrk: t % 4300 < 130 }); } catch (_) { ok = false; } }
      if (!ok) { c.fillStyle = 'rgba(28,40,34,.26)'; c.beginPath(); c.ellipse(X - 1, Y - 1, 8, 3, -0.2, 0, TAU); c.fill(); c.fillStyle = '#7b4f8a'; c.beginPath(); c.moveTo(X - 10, Y); c.quadraticCurveTo(X - 9, Y - 17, X - 4, Y - 18); c.quadraticCurveTo(X + 1, Y - 17, X + 2, Y); c.fill(); kruh(c, X - 4, Y - 21, 5, '#f3c9a6'); c.fillStyle = '#3f3245'; c.fillRect(X - 11, Y - 25.5, 14, 1.8); c.fillRect(X - 8.2, Y - 32, 8.4, 7); }
      if (DR) rekvizita(p[2], X + DR[0], Y + DR[1], t);
      if (p[2] === 'kolo') rekvizita('kolo', X + 16, Y + 5, t);
      c.drawImage(D.img, D.hvezda.x, D.hvezda.y, 66, 66, X - 11, Y - 54 + f, 14, 14);
    }
    function rekvizita(r, x, y, t) {
      var i, a, d = '#7a5334'; c.save(); c.translate(x, y); c.lineCap = c.lineJoin = 'round';
      function car(b, w, q) { c.strokeStyle = b; c.lineWidth = w; c.beginPath(); c.moveTo(q[0], q[1]); for (var k = 2; k < q.length; k += 2) c.lineTo(q[k], q[k + 1]); c.stroke(); }
      function box(X, Y, w, h, b) { c.fillStyle = b; oblouk(X, Y, w, h, Math.min(1.6, h / 3)); c.fill(); }
      if (!VRUCE[r]) { c.fillStyle = 'rgba(28,40,34,.24)'; c.beginPath(); c.ellipse(2, 0, 10, 3, -0.15, 0, TAU); c.fill(); }
      if (r === 'flasinet') { kruh(c, -5, -2.4, 3, '#3a332e'); kruh(c, 6, -2.4, 3, '#3a332e'); kruh(c, -5, -2.4, 1.2, '#c9b48c'); kruh(c, 6, -2.4, 1.2, '#c9b48c'); box(-8, -17, 17, 13, '#a8493c'); box(-8, -19, 17, 3, '#e0b04a'); for (i = 0; i < 4; i++) box(-6 + i * 3.7, -14.6 + Math.abs(i - 1.5), 2.3, 7, '#f3e3b8'); a = klid ? 0 : t / 260; car('#4a3c30', 1.3, [9, -11, 9 + Math.cos(a) * 3.4, -11 + Math.sin(a) * 3.4]); kruh(c, 9 + Math.cos(a) * 3.4, -11 + Math.sin(a) * 3.4, 1.3, '#e0b04a'); }
      else if (r === 'mapa') { c.rotate(-0.06); c.fillStyle = '#e4d5ae'; c.beginPath(); c.moveTo(-5.4, -13.4); c.lineTo(-2, -12.4); c.lineTo(1.6, -13.4); c.lineTo(5.4, -12.4); c.lineTo(5.4, -6); c.lineTo(1.6, -7); c.lineTo(-2, -6); c.lineTo(-5.4, -7); c.closePath(); c.fill(); c.fillStyle = '#f8efd6'; c.beginPath(); c.moveTo(-5.4, -13.4); c.lineTo(-2, -12.4); c.lineTo(-2, -6); c.lineTo(-5.4, -7); c.closePath(); c.moveTo(1.6, -13.4); c.lineTo(5.4, -12.4); c.lineTo(5.4, -6); c.lineTo(1.6, -7); c.closePath(); c.fill(); car('#86a85e', 0.7, [-4.4, -8.6, -2.6, -10.4, -0.4, -9.6]); car('#c8573a', 0.7, [-0.4, -9.6, 1.8, -11, 4.2, -9.4]); kruh(c, -5.3, -8.6, 1.15, '#f0c3a0'); kruh(c, 5.3, -8, 1.15, '#f0c3a0'); }
      else if (r === 'balonky') { var B = ['#e2574c', '#f0bb35', '#5d93b5', '#7fa66a', '#d9899b']; for (i = 0; i < 5; i++) { var bx = -9 + i * 4.6 + (klid ? 0 : Math.sin(t / 700 + i) * 1.3), by = -34 - (i % 2) * 7; car('rgba(90,70,60,.6)', 0.5, [-3, -9, bx, by + 5]); c.fillStyle = B[i]; c.beginPath(); c.ellipse(bx, by, 4.2, 5.2, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(bx - 1.4, by - 1.8, 1.1, 1.7, 0.4, 0, TAU); c.fill(); } }
      else if (r === 'stojan') { car(d, 1.4, [-6, 0, 0, -24, 7, 0]); car(d, 1.2, [0, -20, 3, -2]); box(-8, -21, 17, 12, '#fbf6e8'); c.fillStyle = '#a9c4cc'; c.fillRect(-6.6, -19.6, 14.2, 5); c.fillStyle = '#93ad6a'; c.fillRect(-6.6, -14.6, 14.2, 4); }
      else if (r === 'hrnce') { [[-4, -4, 5, '#9aa3a8'], [5, -3.4, 4, '#c98a4a'], [0, -9.6, 3.6, '#b3bbbf']].forEach(function (q) { kruh(c, q[0], q[1], q[2], q[3], q[2] * 0.86); kruh(c, q[0], q[1] - q[2] * 0.6, q[2] * 0.86, '#5b5f63', q[2] * 0.3); }); }
      else if (r === 'sitka') { car(d, 1.4, [0, 0, 5, -25]); c.strokeStyle = '#e9e2d0'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(7, -30, 5, 6, 0.3, 0, TAU); c.stroke(); c.fillStyle = 'rgba(250,246,232,.55)'; c.fill(); }
      else if (r === 'dalekohled') { car(d, 1.4, [-5, 0, 0, -13, 5, 0]); car(d, 1.2, [0, -13, 0, -1]); c.save(); c.translate(0, -15); c.rotate(-0.5); box(-8, -2.4, 12, 4.8, '#b98a3e'); box(4, -3, 6, 6, '#8f6a2e'); c.restore(); }
      else if (r === 'kolo') { [-8, 8].forEach(function (q) { c.strokeStyle = '#37383d'; c.lineWidth = 1.4; c.beginPath(); c.arc(q, -5.4 + q * 0.3, 5, 0, TAU); c.stroke(); }); car('#4f8c88', 1.6, [-8, -7.8, -2, -14, 6, -11, 0, -5.6, -8, -7.8]); car('#4f8c88', 1.6, [8, -3, 5, -15, 8, -16]); box(-13, -16, 9, 6, '#a8703f'); ['#c4574a', '#5484b0', '#e0aa48'].forEach(function (q, k) { box(-12 + k * 2.6, -19.4, 2.2, 4.4, q); }); }
      else if (r === 'zaby') { [[-5, 0], [3, 1.6], [9, -1.4]].forEach(function (q, k) { var v = klid ? 0 : Math.max(0, Math.sin(t / 240 + k * 2)) * 3; kruh(c, q[0], q[1] - 2.6 - v, 3.2, '#6fa04c', 2.4); kruh(c, q[0] - 1.4, q[1] - 5 - v, 1, '#6fa04c'); kruh(c, q[0] + 1.4, q[1] - 5 - v, 1, '#6fa04c'); kruh(c, q[0] - 1.4, q[1] - 5.1 - v, 0.45, '#20261a'); kruh(c, q[0] + 1.4, q[1] - 5.1 - v, 0.45, '#20261a'); }); }
      else if (r === 'tyc') { car(d, 1.5, [-3, 0, 1, -36]); kruh(c, 1.2, -38, 2.4, '#ffd77a'); kruh(c, 1.2, -38, 1.2, '#fff6d8'); }
      else if (r === 'kosik') { c.strokeStyle = '#8a6238'; c.lineWidth = 1.3; c.beginPath(); c.arc(0, -6, 5.6, Math.PI, 0); c.stroke(); [['#8d5b31', -3], ['#6f9a4a', 0], ['#c4574a', 3]].forEach(function (q) { kruh(c, q[1], -7, 2.4, q[0], 1.8); }); c.fillStyle = '#b98a50'; c.beginPath(); c.moveTo(-7, -6.4); c.lineTo(7, -6.4); c.lineTo(5, 0.4); c.lineTo(-5, 0.4); c.closePath(); c.fill(); car('#96683a', 0.7, [-6, -3.4, 6, -3.4]); }
      else if (r === 'trouba') { box(-6, -7, 12, 7, '#8a5a36'); car('#c99a3c', 1.6, [0, -7, 1, -12, 4, -14]); c.fillStyle = '#e0b04a'; c.beginPath(); c.moveTo(3, -13); c.lineTo(8, -24); c.lineTo(14, -15); c.closePath(); c.fill(); c.fillStyle = '#b98328'; c.beginPath(); c.ellipse(11, -19.5, 5.2, 2.8, 0.98, 0, TAU); c.fill(); }
      else if (r === 'latky') { ['#c4574a', '#e0aa48', '#5484b0', '#7f9f6b'].forEach(function (q, k) { box(-9 + (k % 2) * 1.4, -4 - k * 3.6, 17, 3.8, q); kruh(c, 8 + (k % 2) * 1.4, -2.1 - k * 3.6, 1.7, '#fbf3df'); }); }
      else if (r === 'balon') { car('rgba(90,70,60,.7)', 0.6, [-3, -7, -7, -19]); car('rgba(90,70,60,.7)', 0.6, [5, -7, 9, -19]); box(-4, -8, 10, 8, '#a8703f'); ['#e2574c', '#fbf3df', '#e2574c', '#fbf3df', '#e2574c'].forEach(function (q, k) { c.fillStyle = q; c.beginPath(); c.ellipse(1, -32, 14 - k * 3, 15, 0, 0, TAU); c.fill(); }); }
      else if (r === 'buchty') { car(d, 1.3, [-5, 0, -5, -8]); car(d, 1.3, [6, 0, 6, -8]); box(-9, -10, 19, 2.6, '#f3ead6'); for (i = 0; i < 6; i++) kruh(c, -6 + (i % 4) * 4.3 + (i > 3 ? 2 : 0), -11.6 - (i > 3 ? 2.6 : 0), 2.3, i & 1 ? '#d99a4a' : '#e6b25e', 1.8); }
      else if (r === 'klobouky') { car(d, 1.4, [0, 0, 0, -22]); [['#c4574a', -5, -7], ['#5484b0', 5, -11], ['#e0aa48', -4, -17], ['#7f9f6b', 4, -22]].forEach(function (q) { kruh(c, q[1], q[2], 5, q[0], 1.7); kruh(c, q[1], q[2] - 1.6, 2.8, q[0], 2.6); }); }
      else if (r === 'klobouk') { kruh(c, 0, -2, 8, '#2f2b33', 2.6); box(-5, -13, 10, 11, '#3a3540'); c.fillStyle = '#a8493c'; c.fillRect(-5, -5.4, 10, 2); kruh(c, -1.6, -17, 1, '#fff', 4); kruh(c, 1.8, -17.4, 1, '#fff', 4); kruh(c, 0, -13.6, 3, '#fff', 2.6); }
      else if (r === 'kytice') { for (i = 0; i < 7; i++) { a = i / 7 * TAU; car('#6f9147', 0.8, [0, -6, Math.cos(a) * 4, -14 + Math.sin(a) * 3]); kruh(c, Math.cos(a) * 4.4, -15 + Math.sin(a) * 3.4, 2.3, ['#e2607b', '#f0bb35', '#fbf3df', '#b98be0'][i % 4]); } c.fillStyle = '#fbf3df'; c.beginPath(); c.moveTo(-5, -11); c.lineTo(5, -11); c.lineTo(0, 0); c.closePath(); c.fill(); }
      else if (r === 'bubliny') { for (i = 0; i < 7; i++) { a = klid ? i / 7 : (t * 0.00016 + i / 7) % 1; c.globalAlpha = Math.sin(a * 3.14); c.strokeStyle = ['#8fb7e8', '#d9899b', '#9ccfb4'][i % 3]; c.lineWidth = 0.9; c.fillStyle = 'rgba(255,255,255,.28)'; c.beginPath(); c.arc(-4 + Math.sin(a * 6 + i) * 6 + a * 8, -10 - a * 34, 1.6 + (i % 3) * 1.1, 0, TAU); c.fill(); c.stroke(); } }
      else if (r === 'sklenice') { car(d, 1.3, [0, 0, 0, -9]); box(-7, -11, 14, 2.4, '#c99b62'); [-4.4, 0, 4.4].forEach(function (q, k) { c.fillStyle = 'rgba(150,205,220,.9)'; c.fillRect(q - 1.4, -15.6 + k * 0.8, 2.8, 4.4 - k * 0.8); c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 0.6; c.strokeRect(q - 1.5, -16.6, 3, 5.4); }); }
      else if (r === 'stroj') { box(-8, -11, 16, 11, '#7d8f94'); box(-6, -9, 6, 4, '#f0cd72'); a = klid ? 0 : t / 400; [[4, -5, 3.4], [6.6, -13, 2.6]].forEach(function (q, k) { c.save(); c.translate(q[0], q[1]); c.rotate(k ? -a * 1.3 : a); c.fillStyle = k ? '#b98328' : '#c98a4a'; for (var z = 0; z < 6; z++) { c.rotate(TAU / 6); c.fillRect(-0.8, -q[2] - 1, 1.6, 2); } c.restore(); kruh(c, q[0], q[1], q[2], k ? '#b98328' : '#c98a4a'); kruh(c, q[0], q[1], 1, '#4a3c30'); }); car('#5b5f63', 1.6, [-4, -11, -4, -18]); }
      else if (r === 'lucerna') { box(-3, -8, 6, 7, '#ffdf8e'); box(-4, -10, 8, 2, '#3d4a4c'); box(-4, -1.6, 8, 1.8, '#3d4a4c'); c.strokeStyle = '#3d4a4c'; c.lineWidth = 0.9; c.beginPath(); c.arc(0, -10, 3, Math.PI, 0); c.stroke(); }
      else { box(-8, -10, 16, 10, '#8a5a36'); box(-8, -6, 16, 1.4, '#6d4527'); kruh(c, 0, -5.4, 1.2, '#e0b04a'); c.strokeStyle = '#5a3a24'; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -10, 3, Math.PI, 0); c.stroke(); }
      c.restore();
    }
    var LAMPY = ['#f6b73c', '#e8677a', '#7fc4a8', '#f28a4b', '#8fb7e8'];
    function girlandy(t, D, sv) { // provázky mezi sloupky; sv > 0 = jen záře
      var s = doplnky.filter(function (e) { return e.d === 'sloup'; }), i, k; if (s.length < 2) return;
      for (i = 0; i < s.length; i++) {
        var a = s[i], b = s[(i + 1) % s.length], ax = (a.x - a.y) * K, ay = (a.x + a.y) * L - 48, bx = (b.x - b.y) * K, by = (b.x + b.y) * L - 48; if (Math.max(ax, bx) < vidX0 || Math.min(ax, bx) > vidX1) continue;
        if (!sv) { c.strokeStyle = 'rgba(80,60,44,.8)'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(ax, ay); c.quadraticCurveTo((ax + bx) / 2, (ay + by) / 2 + 26, bx, by); c.stroke(); }
        for (k = 1; k < 6; k++) { var f = k / 6, g = 1 - f, x = g * g * ax + 2 * g * f * (ax + bx) / 2 + f * f * bx , y = g * g * ay + 2 * g * f * ((ay + by) / 2 + 26) + f * f * by; if (sv) { c.globalAlpha = 0.5 * sv; c.drawImage(D.img, D.zare.x, D.zare.y, 128, 128, x - 22, y - 16, 44, 44); } else { c.fillStyle = LAMPY[(k + i) % 5]; c.beginPath(); c.ellipse(x, y + 5, 3.8, 4.6, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,250,220,.55)'; c.beginPath(); c.ellipse(x - 1, y + 4, 1.4, 2.4, 0, 0, TAU); c.fill(); c.fillStyle = '#5b4636'; c.fillRect(x - 1.6, y - 0.4, 3.2, 1.3); } }
      }
      c.globalAlpha = 1;
    }
    function stity() { // jména obchodů a společných staveb
      if (kam.z < 0.9 || (nahl && !nahl.pole)) return; for (var i = 0; i < viditelne.length; i++) { var b = viditelne[i].b; if (!b || !b.jmeno || !b.hotovo) continue; var X = (b.x + b.w / 2 - b.y - b.h / 2) * K, Y = (b.x + b.y + b.w + b.h) * L + 3, m = 1 / Math.max(1, kam.z * 0.8); c.font = '700 ' + 11 * m + U.PISMO; var w = c.measureText(b.jmeno).width + 14 * m, h = 17 * m; c.fillStyle = 'rgba(60,40,24,.25)'; oblouk(X - w / 2 + m, Y - h / 2 + 1.6 * m, w, h, 5 * m); c.fill(); c.fillStyle = '#8a5f3b'; oblouk(X - w / 2, Y - h / 2, w, h, 5 * m); c.fill(); c.strokeStyle = '#d9b07a'; c.lineWidth = 1.2 * m; c.stroke(); c.fillStyle = '#fff6e2'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(b.jmeno, X, Y + 0.5 * m); }
    }
    // kde se splní přání: vše do vzdálenosti r od budovy
    var okr = null, foto = false;
    function kresliOkruh(t) { var o = okr; c.beginPath(); kosoctverec(c, o.x - o.r, o.y - o.r, o.w + 2 * o.r, o.h + 2 * o.r, 0); c.fillStyle = 'rgba(255,226,120,.2)'; c.fill(); c.strokeStyle = 'rgba(255,248,214,.95)'; c.lineWidth = 2.4; c.setLineDash([10, 7]); c.stroke(); c.setLineDash([]); }

    var kmKl = '', km = [];
    function kourMista(h) { // [X, Y, náhoda] komínů, ze kterých se kouří
      var kl = tx + ',' + ty + ',' + s0 + ',' + verze + ',' + (h * 4 | 0) + ',' + vykon; if (kl === kmKl) return km; kmKl = kl; km = [];
      var mx = vykon ? 8 : 18, den = h > 8.5 && h < 17;
      for (var i = 0; i < viditelne.length && km.length < mx; i++) {
        var b = viditelne[i].b; if (!b || !b.hotovo || !KOURI[b.t]) continue; var hs = hash(b.x, b.y, 77); if (KOURI[b.t] < 2 && hs > (den ? 0.22 : 0.6)) continue;
        if (b.t === 'ohniste') { km.push([(b.x - b.y) * K, (b.x + b.y) * L + 12, hs]); continue; }
        var q = obrazek(b); if (!q || q.z.vx == null) continue; var z = q.z; km.push([(b.x - b.y) * K + (z.vx - z.kx) / z.m * (q.zr ? -1 : 1), (b.x + b.y) * L - (z.ky - z.vy) / z.m, hs]);
      }
      return km;
    }
    function kour(t, h, D) {
      var o = D.kour; kourMista(h).forEach(function (m) { for (var k = 0; k < 4; k++) { var f = (t * 0.00016 + k / 4 + m[2]) % 1, r = 4 + f * 13; c.globalAlpha = Math.min(1, f * 6) * (1 - f) * 0.62; c.drawImage(D.img, o.x, o.y, o.w, o.h, m[0] + f * 12 + Math.sin(f * 7 + m[2] * 9) * 2.4 - r, m[1] - 2 - f * 40 - r, r * 2, r * 2); } });
      c.globalAlpha = 1;
    }
    // ve kterých domech se svítí; ověřuje se jednou za 4 s
    var okna = new Map(), oknaT = -9999, oknaV = 0;
    function overOkna(t) {
      if (t - oknaT < 4000 || !M.den || !M.den.sviti) return; oknaT = t; var ted = S.now + nyni() - tS, zm = false; if (V.hodina != null) return void okna.clear();
      for (var i = 0; i < viditelne.length; i++) { var b = viditelne[i].b; if (!b || !b.hotovo) continue; var tt = M.data.T[b.t]; if (!tt || !(tt.obyv || tt.mist)) continue; var n = true; try { n = !!M.den.sviti(S, b, ted); } catch (_) { return; } if (okna.get(b.id) !== n) { okna.set(b.id, n); zm = true; } } if (zm) { oknaV++; nverze++; }
    }

    /* ---------- světla v noci: vlastní plátno s rezervou kolem obrazovky, přepočet jen při větším posunu ---------- */
    var sp = null, spm = null, spk = { x: 0, y: 0, z: 1, v: 0, h: 0, sx: 0, sy: 0, t: 0 };
    // rozmazaná podoba nočních světel jedné stavby (desetina velikosti, jednou provždy)
    var zare_ = new Map(), nocT = 0;
    function rozzar(n) {
      var q = zare_.get(n); if (q && q.zdroj === n.img) return q; if (zare_.size > 260) zare_.clear();
      var O1 = 26, k = 1 / n.m, w = n.w * k + 2 * O1, h = n.h * k + 2 * O1, a = platno(w / 3, h / 3), b = platno(w / 11, h / 11), g = a.getContext('2d'), i;
      g.imageSmoothingQuality = 'high'; g.drawImage(n.img, n.x, n.y, n.w, n.h, O1 / 3, O1 / 3, n.w * k / 3, n.h * k / 3); g = b.getContext('2d'); g.imageSmoothingQuality = 'high'; g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.2;
      for (i = 0; i < 5; i++) g.drawImage(a, 0, 0, a.width, a.height, [0, 1, -1, 0, 0][i], [0, 0, 0, 1, -1][i], b.width, b.height);
      a.width = a.height = 1; q = { img: b, zdroj: n.img, x: 0, y: 0, w: b.width, h: b.height, m: b.width / w, kx: (n.kx * k + O1) * b.width / w, ky: (n.ky * k + O1) * b.width / w }; zare_.set(n, q); return q;
    }
    // záře ohně, ze které domy a stromy před ním ukrojily svůj obrys
    function zareOhne(a, D) {
      var m = spk.ohne || (spk.ohne = new Map()), q = m.get(a.b.id), z = D.zare, i, X, Y, po = ostr; if (q) return q;
      q = platno(220, 116); m.set(a.b.id, q); var g = q.getContext('2d'); X = (a.b.x - a.b.y) * K - 110; Y = (a.b.x + a.b.y + 1) * L - 58; g.drawImage(D.img, z.x, z.y, z.w, z.h, 0, 0, 220, 116); g.setTransform(1, 0, 0, 1, -X, -Y); g.globalCompositeOperation = 'destination-out'; ostr = false;
      for (i = a.n + 1; i < statika.length; i++) { var e = statika[i], o; if (e.x1 < X || e.x0 > X + 220 || e.y1 < Y || e.y0 > Y + 116) continue; if (e.s) strom1(g, e.s, L3s || O.lesni()); else if (e.b && e.b.hotovo && (o = obrazek(e.b))) sprite(g, o.z, (e.b.x - e.b.y) * K, (e.b.x + e.b.y) * L, o.zr); }
      if (plan.pv) { g.save(); iso(g); g.globalAlpha = 0.8; g.fill(plan.voda); g.restore(); } ostr = po; return q;
    }
    function noc(t, sv, h, D, hybe) {
      var b, RZ = 0.16, w = Math.ceil(sirka * (1 + 2 * RZ)), v = Math.ceil(vyska * (1 + 2 * RZ)), pozde = h > 23 || h < 5.2 ? 1 : 0, i, a, o, X, Y;
      if (!sp) sp = platno(w, v); if (sp.width !== w || sp.height !== v) { sp.width = w; sp.height = v; spk.v = 0; }
      var dx = Math.abs(kam.x - spk.x) * kam.z, dy = Math.abs(kam.y - spk.y) * kam.z, pz = kam.z / spk.z;
      if (spk.v !== verze || spk.h !== pozde || spk.o !== oknaV || pz < 0.8 || pz > 1.35 || dx + sirka / 2 > sirka * (0.5 + RZ) * pz || dy + vyska / 2 > vyska * (0.5 + RZ) * pz || (!hybe && Math.abs(pz - 1) > 0.02)) {
        spk = { x: kam.x, y: kam.y, z: kam.z, v: verze, h: pozde, o: oknaV, sx: stredX, sy: stredY };
        var g = sp.getContext('2d'), s = kam.z, ox = w / 2 + stredX - kam.x * s, oy = v / 2 + stredY - kam.y * s, X0 = -ox / s, Y0 = -oy / s, X1 = (w - ox) / s, Y1 = (v - oy) / s, L3 = O.lesni();
        g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, w, v); g.setTransform(s, 0, 0, s, ox, oy); g.imageSmoothingQuality = 'medium';
        // měkká záře ve čtvrtinovém rozlišení, skládaná stejným pořadím jako domy: co stojí vpředu, ji zakryje
        var puvO = ostr; ostr = false; spk.ohne = null; if (!spm) spm = platno(1, 1); var mw = Math.ceil(w / 4), mh = Math.ceil(v / 4); if (spm.width !== mw || spm.height !== mh) { spm.width = mw; spm.height = mh; }
        var gm = spm.getContext('2d'); gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalAlpha = 1; gm.globalCompositeOperation = 'source-over'; gm.clearRect(0, 0, mw, mh); gm.setTransform(s / 4, 0, 0, s / 4, ox / 4, oy / 4);
        var zakryj = function (f) { gm.globalAlpha = 1; gm.globalCompositeOperation = 'destination-out'; f(gm); }, zar = function (n, X, Y, zr, sila, f) { var q = rozzar(n); gm.globalCompositeOperation = 'lighter'; gm.globalAlpha = sila * 0.6; sprite(gm, q, X, Y, zr); gm.globalCompositeOperation = 'destination-out'; gm.globalAlpha = 0.7; f(gm); gm.globalAlpha = 1; };
        for (i = 0; i < statika.length; i++) {
          a = statika[i]; if (a.x1 < X0 || a.x0 > X1 || a.y1 < Y0 || a.y0 > Y1) continue; g.globalCompositeOperation = 'destination-out'; if (a.s) { strom1(g, a.s, L3); zakryj(function (g) { strom1(g, a.s, L3); }); continue; }
          if (a.e) { var ez = a.e.spr && O.dej(a.e.spr); if (!ez) continue; X = (a.e.x - a.e.y) * K; Y = (a.e.x + a.e.y) * L; var fe = function (g) { sprite(g, ez, X, Y, 0); }; fe(g); zakryj(fe); var en = O.noc(a.e.spr); if (en) { g.globalCompositeOperation = 'lighter'; sprite(g, en, X, Y, 0); zar(en, X, Y, 0, 1, fe); } continue; }
          b = a.b; var ob = b.hotovo && obrazek(b); if (!ob) continue; var oz = ob.z, or = ob.zr, oi = ob.id, fb = function (g) { sprite(g, oz, X, Y, or); }; X = (b.x - b.y) * K; Y = (b.x + b.y) * L; fb(g); zakryj(fb);
          var n = oz.nahr ? oz.n : O.noc(oi); if (!n) continue;
          var sila = okna.has(b.id) ? (okna.get(b.id) ? 1 : 0.12) : pozde && b.obyv && b.obyv.length && hash(b.x, b.y, 88) < 0.62 ? 0.13 : 1;
          g.globalCompositeOperation = 'lighter'; g.globalAlpha = sila; sprite(g, n, X, Y, or); g.globalAlpha = 1; if (!oz.nahr) zar(n, X, Y, or, sila, fb); if (b.t === 'mlyn' && !oz.nahr) { g.globalCompositeOperation = 'destination-out'; lopaty(g, b, X, Y, 0); }
        }
        g.globalCompositeOperation = 'lighter'; o = D.zare; // měkké kaluže světla od lamp
        for (i = 0; i < statika.length; i++) { b = statika[i].b; if (!b || !b.hotovo || b.t !== 'lampa' || O.noc('lampa')) continue; X = (b.x - b.y) * K; Y = (b.x + b.y + 1) * L; g.globalAlpha = 0.5; g.drawImage(D.img, o.x, o.y, o.w, o.h, X - 78, Y - 42, 156, 84); g.globalAlpha = 0.4; g.drawImage(D.img, o.x, o.y, o.w, o.h, X - 26, Y - 78, 52, 52); }
        g.globalAlpha = 1;
        g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(spm, 0, 0, mw * 4, mh * 4);
        g.setTransform(s, 0, 0, s, ox, oy); g.globalCompositeOperation = 'destination-out'; dily.forEach(function (d) { if (d.b && d.t === tik) { var D = strana(d.r); dejPopredi(g, d, d.i * D, d.j * D, D, D); } });
        // na hladině by rozlité světlo dělalo šedou mlhu: volná voda (bez toho, co stojí před ní) ho skoro nedostane
        var pv = plan.pv; if (pv) {
          var vx0 = (pv.x - pv.y - pv.h) * K, vx1 = (pv.x + pv.w - pv.y) * K, vy0 = (pv.x + pv.y) * L, vy1 = (pv.x + pv.w + pv.y + pv.h) * L;
          if (vx0 < X1 && vx1 > X0 && vy0 < Y1 && vy1 > Y0) {
            gm.setTransform(1, 0, 0, 1, 0, 0); gm.globalAlpha = 1; gm.globalCompositeOperation = 'source-over'; gm.clearRect(0, 0, mw, mh); gm.setTransform(s / 4, 0, 0, s / 4, ox / 4, oy / 4);
            gm.save(); iso(gm); gm.fillStyle = '#000'; gm.fill(plan.voda); gm.globalCompositeOperation = 'destination-out'; cestaTyp.forEach(function (t, q) { q = q.split('.'); if (plan.typ(+q[0], +q[1]) === 'potok') gm.fillRect(+q[0], +q[1], 1, 1); }); gm.restore(); gm.globalCompositeOperation = 'destination-out';
            for (i = 0; i < statika.length; i++) { a = statika[i]; if (a.x1 < Math.max(X0, vx0) || a.x0 > Math.min(X1, vx1) || a.y1 < Math.max(Y0, vy0) || a.y0 > Math.min(Y1, vy1)) continue; if (a.s) strom1(gm, a.s, L3); else if (a.b && a.b.hotovo) { o = obrazek(a.b); if (o) sprite(gm, o.z, (a.b.x - a.b.y) * K, (a.b.x + a.b.y) * L, o.zr); } }
            g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'destination-out'; g.globalAlpha = 0.86; g.drawImage(spm, 0, 0, mw * 4, mh * 4); g.globalAlpha = 1;
          }
        }
        ostr = puvO; g.setTransform(1, 0, 0, 1, 0, 0);
        g.globalCompositeOperation = 'destination-over'; g.fillStyle = '#000'; g.fillRect(0, 0, w, v); g.globalCompositeOperation = 'multiply'; g.fillStyle = 'rgb(255,205,126)'; g.fillRect(0, 0, w, v); g.globalCompositeOperation = 'source-over';
      }
      var ks = kam.z / spk.z, cx = sirka / 2 + stredX + (spk.x - kam.x) * kam.z, cy = vyska / 2 + stredY + (spk.y - kam.y) * kam.z;
      c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = sv; c.drawImage(sp, (cx - (w / 2 + spk.sx) * ks) * dpr, (cy - (v / 2 + spk.sy) * ks) * dpr, w * ks * dpr, v * ks * dpr);
      svet(c); c.globalCompositeOperation = 'lighter'; o = D.zare;
      girlandy(t, D, sv);
      for (i = 0; i < viditelne.length; i++) { b = viditelne[i].b; if (!b || b.t !== 'ohniste' || !b.hotovo) continue; a = klid ? 1 : 0.8 + 0.13 * Math.sin(t * 0.013 + b.x) + 0.09 * Math.sin(t * 0.031 + b.y); X = (b.x - b.y) * K; Y = (b.x + b.y + 1) * L; c.globalAlpha = 0.6 * sv * a; c.drawImage(zareOhne(viditelne[i], D), X - 110, Y - 58, 220, 116); }
      if (Z && Z.auta) Z.auta().forEach(function (a) { if (a.a < 0.1 || a.druh !== 'auto') return; var x = a.x + [0.62, 0, -0.62, 0][a.s], y = a.y + [0, 0.62, 0, -0.62][a.s]; c.globalAlpha = 0.55 * sv * a.a; c.drawImage(D.img, o.x, o.y, o.w, o.h, (x - y) * K - 34, (x + y) * L - 18, 68, 34); });
      for (i = 0; i < plan.odlesky.length; i++) { // hvězdy v rybníku
        o = plan.odlesky[i]; if (zakryto(o)) continue; a = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.0009 * (0.5 + o[2]) + o[2] * 50)); c.globalAlpha = a * sv * 0.85; c.fillStyle = o[2] > 0.5 ? '#dfe9ff' : '#fff3d2'; X = (o[0] - o[1]) * K; Y = (o[0] + o[1]) * L;
        c.beginPath(); c.ellipse(X, Y, 0.45 + o[2] * 0.4, 0.3 + o[2] * 0.28, 0, 0, TAU); c.fill(); c.globalAlpha *= 0.22; c.beginPath(); c.ellipse(X, Y, 1.7 + o[2], 0.9 + o[2] * 0.5, 0, 0, TAU); c.fill(); c.globalAlpha = a * sv * 0.6; if (o[2] > 0.8) { c.fillRect(X - 3.4, Y - 0.25, 6.8, 0.5); c.fillRect(X - 0.25, Y - 2.6, 0.5, 5.2); }
      }
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
    }

    /* ---------- bubliny ---------- */
    var bubl = [];
    function chceVyber(b) { if (!(b.vybrat > 0)) return false; if (b.plno) return true; var t = M.data && M.data.T && M.data.T[b.t], mx = t && t.prijem && t.strop ? t.prijem * t.strop : 0; return b.vybrat >= Math.max(5, mx * 0.12); }
    function oblouk(x, y, w, h, r) { r = Math.min(r, h / 2, w / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function pruhPostupu(X, Y, k, po) {
      var w = 46 * k, h = 8 * k, o = 2 * k; c.fillStyle = 'rgba(255,250,238,.96)'; oblouk(X - w / 2 - o, Y - h / 2 - o, w + 2 * o, h + 2 * o, h); c.fill();
      c.fillStyle = '#e3d5bd'; oblouk(X - w / 2, Y - h / 2, w, h, h); c.fill(); c.fillStyle = '#e58a4a'; oblouk(X - w / 2, Y - h / 2, Math.max(h, w * po), h, h); c.fill();
    }
    function minceVedle(X, Y) { for (var i = 0; i < bubl.length; i++) { var q = bubl[i]; if (q.co === 'mince' && Math.abs(q.x - X) < 84 && Math.abs(q.y - Y) < 62) return true; } return false; }
    function bubliny(t, D) {
      bubl.length = 0; if (nahl && !nahl.pole) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); var k = mez(0.72 + (kam.z - 0.45) * 0.42, 0.72, 1.08);
      for (var i = 0; i < viditelne.length; i++) {
        var b = viditelne[i].b; if (!b) continue; var m = b.hotovo && chceVyber(b), w = b.hotovo && prani.get(b.id), bc = b.hotovo && b.silnice === false && !m && !w; if (b.hotovo && !m && !w && !bc && !b.vylepsuje) continue;
        var X = (tx + (b.x + b.w / 2 - b.y - b.h / 2) * K * s0) / dpr, Y = (ty + vrchB(b) * s0) / dpr, o = m && w ? 20 * k : 0;
        if (!b.hotovo || b.vylepsuje) { pruhPostupu(X, Y + (m || w || bc ? 14 * k : 0), k, postup(b)); if (!b.hotovo) continue; }
        if (m && !w && kam.z < 1 && minceVedle(X, Y + 6 - 25 * k)) continue;   // při oddálení nezakrýt město mincemi, zbytek vybere tlačítko
        if (bc) bublina(D, 'bCesta', X, Y + 6, k * 0.88, t, b, 'cesta', false);
        if (m) bublina(D, b.plno ? 'bPlno' : 'bMince', X - o, Y + 6, k * (b.plno ? 1.1 : 1), t, b, 'mince', b.plno); if (w) bublina(D, 'bPrani', X + o, Y + 6, k, t, b, 'prani', false, w);
      }
    }
    function bublina(D, jm, X, Y, k, t, b, co, skace, id) {
      var o = D[jm], f = klid ? 0 : t / 420 + hash(b.x, b.y, 3) * 6, dy = skace ? -Math.abs(Math.sin(f)) * 6 : 0, w = 38 * k, h = 42 * k;
      c.drawImage(D.img, o.x, o.y, o.w, o.h, X - w / 2, Y - h + dy, w, h); bubl.push({ sk: skace && !klid, x: X, y: Y - h * 0.6, r: Math.max(22, 17 * k), b: b.id, co: co, id: id });
    }

    /* ---------- létající mince a hvězdičky ---------- */
    function leti(co, odkud, v) {
      v = v || {}; proj(); var r = cv.getBoundingClientRect(), x, y, X, Y;
      if (odkud && odkud.cx != null) { x = odkud.cx - r.left; y = odkud.cy - r.top; }
      else {
        if (typeof odkud === 'string') { var b = bud.get(odkud); if (!b) return; X = (b.x + b.w / 2 - b.y - b.h / 2) * K; Y = vrchB(b) + 10; } else { X = (odkud.x - odkud.y) * K; Y = (odkud.x + odkud.y + 1) * L; }
        x = (tx + X * s0) / dpr; y = (ty + Y * s0) / dpr;
      }
      var cil = v.kam || V.cil, kx = cil ? cil.cx - r.left : sirka / 2, ky = cil ? cil.cy - r.top : -20, n = klid ? 1 : v.pocet || 6, t = nyni(), z = v.rozprsk ? 1 : 0;
      if (efekty.length > 160) efekty.splice(0, 60);
      for (var i = 0; i < n; i++) { var a = Math.random() * TAU; efekty.push({ co: co, t: t + (z ? 0 : i * 55), d: z ? 900 : 780 + Math.random() * 160, x: x, y: y, mx: x + Math.cos(a) * (z ? 62 : 46), my: y - 34 + Math.sin(a) * (z ? 44 : 26), kx: kx, ky: ky, r: z }); }
      if (v.text) efekty.push({ text: v.text, t: t, d: 1250, x: x, y: y - 14 }); chci();
    }
    function letici(t, D) {
      if (!efekty.length) return; c.setTransform(dpr, 0, 0, dpr, 0, 0); var zb = [];
      for (var i = 0; i < efekty.length; i++) {
        var e = efekty[i], f = (t - e.t) / e.d, X, Y, s, o; if (f >= 1) continue; zb.push(e); if (f < 0) continue;
        if (e.text) { c.globalAlpha = f < 0.75 ? 1 : (1 - f) * 4; c.font = '800 19' + U.PISMO; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 5; c.strokeStyle = '#fffaf0'; Y = e.y - 34 * (1 - Math.pow(1 - f, 3)); c.strokeText(e.text, e.x, Y); c.fillStyle = '#b06a12'; c.fillText(e.text, e.x, Y); c.globalAlpha = 1; continue; }
        o = D[e.co] || D.mince;
        if (e.r) { var u = 1 - Math.pow(1 - f, 2.2); X = e.x + (e.mx - e.x) * u; Y = e.y + (e.my - e.y) * u + f * f * 34; s = 9 * (1 - f * 0.6); c.globalAlpha = f > 0.6 ? (1 - f) * 2.5 : 1; }
        else { var g = f * f * (3 - 2 * f), i1 = 1 - g; X = i1 * i1 * e.x + 2 * i1 * g * (e.mx * 1.6 - e.x * 0.6) + g * g * e.kx; Y = i1 * i1 * e.y + 2 * i1 * g * (e.my - 30) + g * g * e.ky; s = 12 - g * 3; }
        c.drawImage(D.img, o.x, o.y, o.w, o.h, X - s, Y - s, s * 2, s * 2); c.globalAlpha = 1;
      }
      efekty = zb;
    }

    /* ================= smyčka ================= */
    var chybSn = 0, kk = [0, 0, 0], raf = 0, minuly = nyni(), potreba = true, kresleno = 0, pohybT = 0, casy = { js: 0, max: 0, n: 0 }, mer = [], start = nyni(), skryto = document.hidden, zivotT = nyni(), skrytoOd = 0;
    function chci() { potreba = true; if (!raf && !skryto && !stop) raf = requestAnimationFrame(smycka); }
    function smycka() {
      raf = 0; if (stop || skryto) return;
      var t = nyni(), dt = Math.min(100, t - minuly); minuly = t;
      // zkouška tempa: pár prázdných snímků ukáže, jestli nestíháme my, nebo brzdí zařízení (úsporný režim iPhonu dává jen 30/s)
      if (sonda) { sonda.push(t); if (sonda.length < 8) { raf = requestAnimationFrame(smycka); return; } var sd = [], si; for (si = 3; si < 8; si++) sd.push(sonda[si] - sonda[si - 1]); sd.sort(function (a, b) { return a - b; }); sonda = null; var bylo = takt > 28; takt = sd[2] > 28 ? sd[2] : 17; taktT = t; kresleno = 0; mer.length = 0; if (takt <= 28 || bylo) uber(1); else while (vykon > 0 && brzda++ < 3) uber(-1); }
      if (kam.x !== kk[0] || kam.y !== kk[1] || kam.z !== kk[2]) { if (kk[2]) { pohybT = t; if (kam.z !== kk[2]) zoomT = t; } kk[0] = kam.x; kk[1] = kam.y; kk[2] = kam.z; }
      var hyb = kameraKrok(dt) || prsty.size > 0 || t - pohybT < 160, ef = efekty.length || poskoky.size, zije = Z && S && !klid;
      // sám život stačí 30× za vteřinu, dlouho bez dotyku 20×; prst a kamera vždy naplno
      if (!hyb && !ef && !potreba && zije && t - kresleno < (t - pohybT > 60000 ? 46 : 30)) { raf = requestAnimationFrame(smycka); return; }
      var dz = Math.min(0.12, (t - zivotT) / 1000); zivotT = t; if (zije) Z.krok(dz, hodina()); if (St && S && !klid) St.krok(dz, t);
      if (zije && lidiOd && t - lidiOd < 4500) for (var kz = 0; kz < 5 && nyni() - t < 14; kz++) Z.krok(0, hodina());   // po otevření města: plány dne rychleji, ať ulice nejsou prázdné
      if (M.postavy && M.postavy.tempo) M.postavy.tempo(hyb ? 1.2 : 3); potreba = false; autoPosun(dt);
      var ceka = 0; try { ceka = snimek(t, hyb); } catch (e) { stale = false; pevKlic = ''; if (chybSn++ < 3) console.error('snímek:', e); if (chybSn > 2) V.bezMezi = true; ceka = 1; }   // jedna chyba nesmí zastavit celou hru
      var js = nyni() - t; if (kresleno && hyb && t - kresleno < 200) hlidej(t - kresleno);
      kresleno = t; casy.n++; casy.js = casy.js * 0.95 + js * 0.05; casy.max = Math.max(casy.max * 0.995, js); if (V.mereni) V.mereni.push([js, dilStaven, hyb ? 1 : 0]);
      if (!hyb && S && T && !ceka) ceka = prehledKrok(4) || predem(); if (ceka) potreba = true; hlidejPamet(t, hyb);
      if (hyb || ef || potreba || zije || (oznacena && !klid && t - oznT < 1800)) raf = raf || requestAnimationFrame(smycka);
    }
    // když se dlouhodobě nestíhá, ubereme rozlišení a ozdoby
    var dobre = 0, navraty = 0, sonda = null, takt = 17, taktT = -1e9, brzda = 0;
    function hlidej(d) {
      if (nyni() - start < 4000 || dilStaven) return; mer.push(d); if (mer.length < 90) return;
      if (takt > 28 && mer.filter(function (x) { return x < 24; }).length > 30) takt = 17;      // úsporný režim skončil
      var p = mer.filter(function (x) { return x > (takt > 28 ? takt * 1.45 : 24); }).length / mer.length; mer.length = 0; dobre = p < 0.06 ? dobre + 1 : 0;
      var zm = p > 0.45 && vykon < 3 ? 1 : dobre > 5 && vykon > 0 && navraty < 2 ? -1 : 0; if (zm < 0) { navraty++; dobre = 0; }   // po přechodném zádrhelu se ostrost zase vrátí
      if (zm > 0 && nyni() - taktT > 6000) { sonda = []; raf = raf || requestAnimationFrame(smycka); } else if (zm) uber(zm);
    }
    function uber(zm) {
      if (vykon + zm < 0 || vykon + zm > 3) return; { vykon += zm; if (Z) Z.vykon([60, 40, 24, 14][vykon]); setTimeout(function () { rozmery(true); }); }
    }
    function rozmery(nutne) {
      if (stop) return; var w = cv.clientWidth, h = cv.clientHeight, d = Math.min(window.devicePixelRatio || 1, [2, 1.5, 1.5, 1.25][vykon], [2, 2, 1.5, 1.25][O.meze().uspora]); if (!w || !h) return; if (nutne !== true && w === sirka && h === vyska && d === dpr) return;
      var ponejprv = !sirka && !kamRuc;
      sirka = w; vyska = h; dpr = d; if (ponejprv) { kam.z = mez(Math.min(w, h) / 560, 0.68, 1.05); if (S && T && S.budovy.length < 7) { var ko = kompozice(); kam.x = ko.x; kam.y = ko.y; kam.z = ko.z; } } var W = Math.round(w * d), H = Math.round(h * d); if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; minule.length = 0; }
      if (raf) { cancelAnimationFrame(raf); raf = 0; } potreba = true; smycka();   // hned, ať plátno neblikne
    }
    var ro = window.ResizeObserver ? new ResizeObserver(function () { rozmery(); }) : null; if (ro) ro.observe(cv);
    function naOkno() { rozmery(); setTimeout(rozmery, 350); }
    function naViditelnost() {
      skryto = document.hidden;
      if (skryto) { skrytoOd = nyni(); if (raf) cancelAnimationFrame(raf); raf = 0; Array.from(prsty.keys()).forEach(function (id) { konecPrstu(id, true); }); rych = null; if (sp) { sp.width = sp.height = 1; spk.v = 0; } if (pev) { pev.width = pev.height = 1; pevKlic = ''; } }
      else { if (nyni() - skrytoOd > 20000) obnovPamet(); minuly = zivotT = nyni(); kresleno = 0; rozmery(); chci(); setTimeout(function () { if (!skryto && !stop) overPlatna(); }, 900); }
    }
    // iOS může plátnům v paměti zahodit obsah → překreslit vše odvozené
    function obnovPamet() { O.over(); O.zapomen(); if (trava) trava.width = 1; trava = null; travaPrava = false; trpyt = null; zare_.clear(); spk.v = 0; spk.ohne = null; if (T) { pripravTeren(); plan.zamek = uvnitr ? maskaMlhy(uvnitr) : null; plan.kamen = !S || S.doba == null || S.doba >= 3; seradit(); } pripravTravu(); if (M.zivot && M.zivot.obnovAtlas) M.zivot.obnovAtlas(); vseZnovu(); verze++; pevKlic = ''; minule.length = 0; chci(); }
    /* ---------- hlídání paměti ----------
       Účet všeho, co drží obrazová data, jednou za vteřinu; když se blíží strop, jde pryč nejdřív to, co není vidět. */
    var tesno = 1, pamT = 0, zkT = 0, blizkoT = nyni(), ztratT = -1e9, ztrat = 0, zk = null, celkemMB = 0, nahrT = 0;
    function pamet() {
      var v = O.ucet(), i, P0 = M.postavy && M.postavy._stav ? M.postavy._stav() : null, px = O.lidePx() || {}, sk = {}, sum = 0;
      function pl(s, j, q) { if (q && q.width > 1) v.push([s, j, q.width, q.height]); }
      pl('plátna', 'obrazovka', cv); pl('plátna', 'stálý obraz', pev); pl('plátna', 'noc', sp); pl('plátna', 'noční záře', spm); pl('plátna', 'výkrojka', vyk); pl('plátna', 'přehled krajiny', prehled); pl('plátna', 'tráva', trava); pl('plátna', 'lesky', trpyt && trpyt.img);
      if (plan) { pl('plátna', 'barvy krajiny', plan.barvy); pl('plátna', 'zámek země', plan.zamek); if (plan.pv) ['v', 'b', 'k'].forEach(function (k) { pl('plátna', 'voda ' + k, plan.pv[k]); }); }
      for (i in pasy) pl('plátna', 'pás cesty', pasy[i]); zare_.forEach(function (q) { pl('plátna', 'záře', q.img); }); if (spk.ohne) spk.ohne.forEach(function (q) { pl('plátna', 'oheň', q); });
      dily.forEach(function (d) { pl('díly', 'země', d.a); pl('díly', 'popředí', d.b); if (d.st) { pl('díly', 'rozdělaný', d.st.a); pl('díly', 'rozdělaný', d.st.b); } }); bazen.forEach(function (q) { pl('díly', 'zásoba', q); });
      if (P0) { P0.listy.forEach(function (l) { var q = px[l]; if (q) v.push(['postavy', l, q[0], q[1] * 1.5]); }); P0.stranky.forEach(function (q, k) { for (i = 0; i < q[0]; i++) v.push(['postavy', k ? 'ostrá stránka' : 'stránka', q[1], q[1]]); }); for (i = 0; i < 3; i++) v.push(['postavy', 'pomocné', 480, 480]); }   // barvy 4 B + mapa 2 B na pixel
      if (Z && Z.pamet) (Z.pamet() || []).forEach(function (q) { v.push(['postavy', q[0], q[1], q[2]]); }); else if (Z && !nahrT) v.push(['postavy', 'náhradní list života', 2000, 1780]);   // 47 ho sám nepouští
      Array.prototype.forEach.call(document.querySelectorAll('canvas,img'), function (e) { if (e === cv) return; if (e.tagName === 'CANVAS') pl('stránka', 'plátno', e); else if (e.complete && e.naturalWidth) v.push(['stránka', (e.currentSrc || '').split('/').pop().split('?')[0].slice(0, 40), e.naturalWidth, e.naturalHeight]); });
      v = v.map(function (q) { var mb = q[2] * q[3] / 262144; sk[q[0]] = (sk[q[0]] || 0) + mb; sum += mb; return { druh: q[0], co: q[1], w: q[2], h: Math.round(q[3]), MB: +mb.toFixed(2) }; }).sort(function (a, b) { return b.MB - a.MB; });
      for (i in sk) sk[i] = +sk[i].toFixed(1); return { celkem: +sum.toFixed(1), druhy: sk, meze: O.meze(), polozky: v };
    }
    function hlidejPamet(t, hyb) {
      if (t - pamT < 1000) return; pamT = t; var p = pamet(), d = p.druhy, m = p.meze, obr = (d.atlasy || 0) + (d['noční'] || 0) + (d['ostré'] || 0); celkemMB = p.celkem; O.ostatni(p.celkem - obr);
      if (s0 > 2.5) blizkoT = t; var lide = M.postavy && M.postavy._stav && M.postavy.uklid ? M.postavy._stav().hd : 0;
      if (lide && t - blizkoT > (celkemMB > m.celkem * 0.85 ? 4000 : 20000)) M.postavy.uklid();      // ostré postavy jen zblízka
      tesno = celkemMB > m.celkem ? Math.max(0.55, tesno - 0.1) : celkemMB < m.celkem * 0.85 ? Math.min(1, tesno + 0.05) : tesno;
      var ox = (vidX1 - vidX0) * 0.2, oy = (vidY1 - vidY0) * 0.2; if (celkemMB > m.celkem * 0.7) statika.forEach(function (a) { if (a.x1 < vidX0 - ox || a.x0 > vidX1 + ox || a.y1 < vidY0 - oy || a.y0 > vidY1 + oy) return; var q = a.b ? obrazek(a.b) : null; if (q && nocT && t - nocT < 5000) O.noc(q.id); if (a.e && a.e.spr) O.dej(a.e.spr); else if (a.s && a.s.spr) O.dej(a.s.spr); });      // při stojící mapě se domy nekreslí, ale z paměti nesmějí
      if (celkemMB > m.celkem) { bazen.forEach(function (q) { q.width = q.height = 1; }); bazen.length = 0; O.uklid(); uklidDilu(); }
      // náhradní malované postavičky (13,6 MB) stačí na první vteřiny, než se stáhnou listy
      if (Z && M.zivot.obnovAtlas && M.postavy && M.postavy.pripraveno() && O.list('zivi') && t - start > 9000 && (!nahrT || (celkemMB > m.celkem && t - nahrT > 60000))) { nahrT = t; M.zivot.obnovAtlas(); }
      if (!hyb && t - zkT > 12000) { zkT = t; overPlatna(); }
    }
    // systém umí plátno potichu vyprázdnit: hlavní obraz je pak celý černý, díl země průhledný
    function vzorek(q, w) { if (!zk) zk = platno(4, 4).getContext('2d', { willReadFrequently: true }); zk.clearRect(0, 0, 4, 4); if (w) for (var i = 0; i < 16; i++) zk.drawImage(q, q.width * (0.1 + 0.26 * (i % 4)) | 0, q.height * (0.1 + 0.26 * (i >> 2)) | 0, 1, 1, i % 4, i >> 2, 1, 1); else zk.drawImage(q, q.width >> 1, q.height >> 1, 1, 1, 0, 0, 1, 1); return zk.getImageData(0, 0, 4, 4).data; }
    function overPlatna() {
      if (!S || !T || !kresleno || !cv.width) return false; var a, i, cerna = true, spatny = false;
      try { a = vzorek(cv, true); for (i = 0; i < 64 && cerna; i += 4) if (a[i] + a[i + 1] + a[i + 2] > 6) cerna = false; dily.forEach(function (d) { if (!spatny && d.a && !d.spina && d.t === tik && vzorek(d.a)[3] < 200) spatny = true; }); if (!spatny && trava && vzorek(trava)[3] < 200) spatny = true; } catch (e) { return false; }
      if (cerna || spatny) { ztrata(cerna ? 'prázdná obrazovka' : 'prázdný díl krajiny'); return true; } ztrat = 0; return false;
    }
    // ubrat nároky a všechno nakreslit znovu; opakovaně nejvýš po chvíli, ať se hra nezacyklí
    function ztrata(proc) {
      if (stop) return; var t = nyni(); if (t - ztratT < Math.min(60000, 1500 * Math.pow(2, ztrat))) return; ztratT = t; ztrat++; O.setri(proc);
      setTimeout(function () { if (stop) return; if (M.postavy && M.postavy.uklid) M.postavy.uklid(); O.uklid(); [sp, spm, pev, vyk, prehled].concat(bazen).forEach(function (q) { if (q) q.width = q.height = 1; }); bazen.length = 0; prehled = null; dily.forEach(uvolni); dily.clear(); obnovPamet(); rozmery(true); if (ztrat) setTimeout(function () { if (!skryto && !stop) overPlatna(); }, 2500); });
    }
    function naZtratu() { ztrata('systém vzal plátno'); }
    function naZpet(e) { if (e.persisted) obnovPamet(); }
    function naKlid() { if (volby.klid == null) { klid = mq.matches; chci(); } }

    /* ================= kamera ================= */
    var sled = null, sledZ = 0, let_ = null, rych = null, MZ = [2, N - 2];
    function naStred(sx, sy) { return [sx - sirka / 2 - stredX, sy - vyska / 2 - stredY]; }
    function kameraKrok(dt) {
      if (let_) {
        var l = let_, f = Math.min(1, (nyni() - l.t) / l.d), g = l.mekce ? f * f * (3 - 2 * f) : 1 - Math.pow(1 - f, 3); kam.z = l.z0 * Math.pow(l.z1 / l.z0, g);
        if (l.kotva) { kam.x = l.X - l.sx / kam.z; kam.y = l.Y - l.sy / kam.z; drzMeze(1); } else { kam.x = l.x0 + (l.x1 - l.x0) * g; kam.y = l.y0 + (l.y1 - l.y0) * g; }
        if (f >= 1) let_ = null; vysli('kamera', kam); return true;
      }
      if (sled) { var kde = Z && Z.najdi ? Z.najdi(sled) : null, v1 = 1 - Math.exp(-dt / 240); if (kde && kamery().length < 2) { var qx = (kde.x - kde.y) * K - kam.x, qy = (kde.x + kde.y) * L - 12 - kam.y; kam.x += qx * v1; kam.y += qy * v1; if (sledZ) { kam.z += (sledZ - kam.z) * v1; if (Math.abs(sledZ - kam.z) < 0.01) sledZ = 0; } vysli('kamera', kam); if (Math.abs(qx) + Math.abs(qy) > 0.25 || sledZ) return true; return false; } }
      if (kamery().some(function (p) { return p.hnul; })) return true;
      var hyb = false;
      if (rych) { kam.x -= rych.x * dt / kam.z; kam.y -= rych.y * dt / kam.z; var u = Math.exp(-dt / 320); rych.x *= u; rych.y *= u; if (Math.abs(rych.x) + Math.abs(rych.y) < 0.02) rych = null; hyb = true; }
      if (kam.z < ZMIN || kam.z > ZMAX) { var c1 = mez(kam.z, ZMIN, ZMAX), z = kam.z + (c1 - kam.z) * Math.min(1, dt / 70); if (Math.abs(z - c1) < 0.004) z = c1; zoomK(z, pinch.x, pinch.y); hyb = true; }
      if (drzMeze(Math.min(1, dt / 80))) hyb = true; if (hyb) vysli('kamera', kam); return hyb;
    }
    function dlazKam() { return [(kam.x / K + kam.y / L) / 2, (kam.y / L - kam.x / K) / 2]; }
    function drzMeze(k) { var q = dlazKam(), dx = mez(q[0], MZ[0], MZ[1]) - q[0], dy = mez(q[1], MZ[0], MZ[1]) - q[1]; if (Math.abs(dx) + Math.abs(dy) < 0.004) return false; var x = q[0] + dx * k, y = q[1] + dy * k; kam.x = (x - y) * K; kam.y = (x + y) * L; return true; }
    function odpor() { var q = dlazKam(), d = Math.max(MZ[0] - q[0], q[0] - MZ[1], MZ[0] - q[1], q[1] - MZ[1], 0); return 1 / (1 + d * 0.9); }
    function zoomK(z, sx, sy) { var a = naStred(sx, sy), X = kam.x + a[0] / kam.z, Y = kam.y + a[1] / kam.z; kam.z = z; kam.x = X - a[0] / z; kam.y = Y - a[1] / z; }
    function konecSled() { if (sled) { sled = null; sledZ = 0; if (Z && Z.sleduj) Z.sleduj(null); vysli('sleduj', null); } }
    function letNa(X, Y, z) { if (!isFinite(X + Y)) return;
      konecSled();       kamRuc = true; rych = null; z = mez(z || kam.z, ZMIN, ZMAX); if (klid || !sirka) { kam.x = X; kam.y = Y; kam.z = z; vysli('kamera', kam); chci(); return; }
      var vzd = Math.hypot(X - kam.x, Y - kam.y) * kam.z; let_ = { x0: kam.x, y0: kam.y, z0: kam.z, x1: X, y1: Y, z1: z, t: nyni(), d: mez(260 + vzd * 0.5, 300, 850) }; chci();
    }
    function letZoom(z, sx, sy) { kamRuc = true; rych = null; var a = naStred(sx, sy); let_ = { kotva: true, z0: kam.z, z1: mez(z, ZMIN, ZMAX), t: nyni(), d: klid ? 1 : 260, X: kam.x + a[0] / kam.z, Y: kam.y + a[1] / kam.z, sx: a[0], sy: a[1] }; chci(); }

    /* ================= prsty a tužka ================= */
    var prsty = new Map(), rezimR = null, pinch = { x: 0, y: 0 }, tahC = null, tahU = null, peroVidel = false, peroCesty = false, tuzkaKresli = false, peroT = -9999, posledniTuk = null, casovac = 0;
    function rezim() { if (rezimR) return rezimR; if (!nahl || nahl.linka) return 'pohyb'; return nahl.pole ? 'cesta' : 'umisti'; }
    function mistni(e) { var r = cv.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
    function dlazF(x, y) { var a = naStred(x, y), X = kam.x + a[0] / kam.z, Y = kam.y + a[1] / kam.z; return { X: X, Y: Y, x: (X / K + Y / L) / 2, y: (Y / L - X / K) / 2 }; }
    // dlaň: velká plocha, nebo dotyk hned vedle píšícího hrotu
    function dlan(e) {
      // iPad hlásí i obyčejný prst přes 60 bodů, takže bez tužky na skle se podle velikosti nic nezahazuje
      if (e.pointerType !== 'touch') return false; var v = Math.max(e.width || 0, e.height || 0), pise = false, bl = false;
      prsty.forEach(function (p) { if (p.pero) { pise = true; if (Math.hypot(e.clientX - p.cx, e.clientY - p.cy) < 190) bl = true; } });
      return pise ? bl || v > 90 : nyni() - peroT < 400 && v > 90;
    }
    function kamery() { var a = []; prsty.forEach(function (p) { if (p.role === 'kamera') a.push(p); }); return a; }
    function kreslici() { var k = null; prsty.forEach(function (p) { if (p.role !== 'kamera') k = p; }); return k; }
    function naNahledu(x, y) {
      var n = nahl; if (!n || n.pole) return false; var f = dlazF(x, y), o = 0.45 / kam.z; if (f.x > n.x - o && f.x < n.x + n.w + o && f.y > n.y - o && f.y < n.y + n.h + o) return true;
      var q = obrazekT(n.typ, n.o, n.w, n.h); return !!q && nepruhledny(q.z, q.zr, n.x, n.y, f.X, f.Y);
    }
    /* ztracené zvednutí prstu (gesto systému, dlaň, přepnutí aplikace) by jinak mapu drželo dál: první prst na skle začíná načisto */
    function uklidPrsty(jen) { var a = []; prsty.forEach(function (p, id) { if (!jen || p.typ === jen) a.push([p, id]); }); a.forEach(function (q) { if (q[0].role !== 'kamera') zrusTah(q[0]); q[0].konec = true; prsty.delete(q[1]); }); if (a.length) { clearTimeout(casovac); chci(); } }
    function dolu(e) {
      if (e.pointerType === 'mouse' && e.button > 0) return; e.preventDefault(); if (e.isPrimary || e.pointerType === 'pen') uklidPrsty(e.pointerType); if (dlan(e)) return;
      var pero = e.pointerType === 'pen', m = mistni(e), r = rezim(), p = { cx: e.clientX, cy: e.clientY, x: m.x, y: m.y, x0: m.x, y0: m.y, t: nyni(), pero: pero, typ: e.pointerType, role: 'kamera', hnul: false, hist: [] };
      try { cv.setPointerCapture(e.pointerId); } catch (_) { /* syntetický dotyk */ }
      if (pero) { peroT = nyni(); nastavNajeti(null); if (!peroVidel) { peroVidel = true; vysli('tuzka', {}); } }
      let_ = null; p.zastavil = !!rych; rych = null; pohybT = nyni(); clearTimeout(casovac);
      var jine = kamery().length, kr = kreslici();
      if (r === 'cesta' || r === 'umisti') {
        if (pero) { if (r === 'cesta') peroCesty = true; p.role = r; if (kr) { zrusTah(kr); kr.role = 'kamera'; kr.hnul = true; } }
        else if (kr && !kr.pero) { zrusTah(kr); kr.role = 'kamera'; kr.hnul = p.hnul = true; }          // druhý prst = posun a přiblížení
        else if (!kr && !jine && (r === 'cesta' ? !(peroCesty || peroVidel || tuzkaKresli) : naNahledu(m.x, m.y))) p.role = r;
      } else if (pero && tuzkaKresli) p.role = 'linka';
      prsty.set(e.pointerId, p);
      if (p.role === 'cesta' || p.role === 'linka') tahC = { pole: [], je: {}, posl: null, zacal: false, p: p };
      if (p.role === 'umisti') { var f = dlazF(m.x, m.y), nn = naNahledu(m.x, m.y); tahU = { gx: nn ? f.x - nahl.x : nahl.w / 2, gy: nn ? f.y - nahl.y : nahl.h / 2, x: nahl.x, y: nahl.y, o: nahl.o, p: p, zacal: false }; if (!nn) posunNahled(p); }
      var ks = kamery(); if (ks.length > 1) ks.forEach(function (q) { q.hnul = true; });
      if (p.role === 'kamera' && r === 'pohyb' && ks.length === 1) casovac = setTimeout(function () { if (!p.hnul && !p.konec) { p.drzel = true; vysli('drzeni', popis(p)); } }, 450);
      chci();
    }
    function pohyb(e) {
      var p = prsty.get(e.pointerId), m = mistni(e), px, py;
      if (!p) { if (e.pointerType === 'pen' && !e.buttons) { var f0 = dlazF(m.x, m.y); nastavNajeti({ x: Math.floor(f0.x), y: Math.floor(f0.y) }); } return; }
      if (p.pero) peroT = nyni(); pohybT = nyni(); px = p.x; py = p.y; p.cx = e.clientX; p.cy = e.clientY;
      var ds = Math.abs(m.x - p.x0) + Math.abs(m.y - p.y0);
      if (p.role !== 'kamera') {
        p.x = m.x; p.y = m.y; if (!p.hnul && ds > (p.role === 'linka' ? 9 : 6)) { p.hnul = true; if (p.role !== 'umisti') pridejBod(p.x0, p.y0); }
        if (p.hnul) { if (p.role === 'umisti') posunNahled(p); else { var b = e.getCoalescedEvents ? e.getCoalescedEvents() : [], r = b.length > 1 ? cv.getBoundingClientRect() : null; if (r) b.forEach(function (q) { pridejBod(q.clientX - r.left, q.clientY - r.top); }); pridejBod(m.x, m.y); } }
        chci(); return;
      }
      if (!p.hnul) { if (ds < 6) return; p.hnul = true; clearTimeout(casovac); p.x = m.x; p.y = m.y; p.hist = [[e.timeStamp, m.x, m.y]]; chci(); return; }
      var a = kamery(), t = e.timeStamp; p.x = m.x; p.y = m.y; if (a.indexOf(p) > 1) return;
      if (a.length >= 2) { // sevření: bod světa pod středem prstů tam zůstane
        var q = a[0] === p ? a[1] : a[0], d0 = Math.hypot(px - q.x, py - q.y), d1 = Math.hypot(m.x - q.x, m.y - q.y), sx = (m.x + q.x) / 2, sy = (m.y + q.y) / 2, z = kam.z * (d0 > 4 ? d1 / d0 : 1);
        kam.x -= (m.x - px) / 2 / kam.z; kam.y -= (m.y - py) / 2 / kam.z; if (z > ZMAX || z < ZMIN) z = kam.z + (z - kam.z) * 0.3; zoomK(mez(z, ZMIN * 0.86, ZMAX * 1.16), sx, sy); pinch.x = sx; pinch.y = sy;
      } else { konecSled(); var o = odpor(); kam.x -= (m.x - px) / kam.z * o; kam.y -= (m.y - py) / kam.z * o; p.hist.push([t, m.x, m.y]); while (p.hist.length > 2 && t - p.hist[0][0] > 90) p.hist.shift(); }
      kamRuc = true; vysli('kamera', kam);
      var k = kreslici(); if (k && k.hnul) { if (k.role === 'umisti') posunNahled(k); else pridejBod(k.x, k.y); }   // tužka drží, mapa pod ní jede
      chci();
    }
    function nahoru(e) { konecPrstu(e.pointerId, e.type === 'pointercancel', e.timeStamp); }
    function konecPrstu(id, zrus, cas) {
      var p = prsty.get(id); if (!p) return; prsty.delete(id); p.konec = true; clearTimeout(casovac); pohybT = nyni(); if (p.pero) peroT = nyni();
      if (p.role === 'cesta' || p.role === 'linka') { if (zrus) zrusTah(p); else if (p.role === 'linka' && !p.hnul) { tahC = null; tukni(p); } else { if (!p.hnul) pridejBod(p.x0, p.y0); dokonciCestu(p); } }
      else if (p.role === 'umisti') { if (zrus) zrusTah(p); else if (tahU) { var u = tahU; tahU = null; if (u.zacal) vysli('pusteni', { x: u.x, y: u.y, cx: p.cx, cy: p.cy, pero: p.pero }); else if (!p.hnul) tukni(p); } }
      else if (!zrus) {
        var zb = kamery(); if (!p.hnul && !p.drzel) tukni(p);
        else if (p.hnul && !zb.length && !klid && p.hist.length > 1) { var a = p.hist[0], b = p.hist[p.hist.length - 1], dt = b[0] - a[0]; if (dt > 8 && cas - b[0] < 80) { var vx = mez((b[1] - a[1]) / dt, -3.5, 3.5), vy = mez((b[2] - a[2]) / dt, -3.5, 3.5); if (Math.abs(vx) + Math.abs(vy) > 0.12) rych = { x: vx, y: vy }; } }
        zb.forEach(function (q) { q.hist = []; });
      }
      chci();
    }
    function popis(p) { var v = naPole(p.cx, p.cy); v.cx = p.cx; v.cy = p.cy; v.pero = p.pero; return v; }
    function tukni(p) {
      var t = nyni(), v = popis(p), q = posledniTuk; posledniTuk = null;
      if (q && t - q.t < 320 && Math.abs(q.x - p.x) + Math.abs(q.y - p.y) < 34 && rezim() === 'pohyb' && !p.pero) { letZoom(kam.z < 1 ? 1.5 : kam.z < 1.9 ? 2.4 : 0.75, p.x, p.y); return; }
      if (!v.budova && !v.bublina && !v.obyv && !v.vzkaz && !v.host) posledniTuk = { t: t, x: p.x, y: p.y }; if (!p.zastavil) vysli('tuk', v);
    }
    /* cesta tahem: souvislá po hranách, couvnutí ubírá */
    function pridejBod(x, y) {
      var f = dlazF(x, y), X = Math.floor(f.x), Y = Math.floor(f.y), C = tahC, z = 0, zm = false; if (!C || !na(X, Y)) return;
      function krok(a, b) {
        var n = C.pole.length; C.posl = [a, b];
        for (var i = Math.max(0, n - 5); i < n - 1; i++) if (C.pole[i][0] === a && C.pole[i][1] === b) { C.pole.splice(i + 1).forEach(function (q) { delete C.je[q[0] + '.' + q[1]]; }); zm = true; return; }
        if (!C.je[a + '.' + b]) { C.je[a + '.' + b] = 1; C.pole.push([a, b]); zm = true; }
      }
      if (!C.posl) krok(X, Y); else while ((C.posl[0] !== X || C.posl[1] !== Y) && z++ < 120) { var dx = X - C.posl[0], dy = Y - C.posl[1]; if (Math.abs(dx) >= Math.abs(dy)) krok(C.posl[0] + (dx > 0 ? 1 : -1), C.posl[1]); else krok(C.posl[0], C.posl[1] + (dy > 0 ? 1 : -1)); }
      if (!zm) return; C.zacal = true;
      nverze++; if (C.p.role === 'linka') nahl = { pole: C.pole.map(function (q) { return [q[0], q[1], !zamceno(q[0], q[1])]; }), linka: 1 };
      else vysli('tah', { x: X, y: Y, pole: C.pole.map(function (q) { return q.slice(); }), cx: C.p.cx, cy: C.p.cy, pero: C.p.pero });
    }
    function dokonciCestu(p) { var C = tahC; tahC = null; if (!C || !C.pole.length) return; var e = { x: C.posl[0], y: C.posl[1], pole: C.pole.map(function (a) { return a.slice(); }), cx: p.cx, cy: p.cy, pero: p.pero }; vysli(p.role === 'linka' ? 'linka' : 'pusteni', e); }
    function zrusTah(p) {
      var C = tahC, u = tahU;
      if (p.role === 'linka') { tahC = null; if (nahl && nahl.linka) nahl = null; nverze++; }
      else if (p.role === 'cesta') { tahC = null; if (C && C.zacal) vysli('pusteni', { x: C.posl[0], y: C.posl[1], pole: [], cx: p.cx, cy: p.cy, pero: p.pero, zruseno: true }); }
      else { tahU = null; if (u && u.zacal) vysli('pusteni', { x: u.x, y: u.y, cx: p.cx, cy: p.cy, pero: p.pero, zruseno: true }); }
    }
    function posunNahled(p) {
      if (!tahU || !nahl || nahl.pole) return; if (nahl.o !== tahU.o) { var gx = tahU.gx; tahU.gx = tahU.gy; tahU.gy = gx; tahU.o = nahl.o; }
      var f = dlazF(p.x, p.y), x = mez(Math.round(f.x - tahU.gx), 0, N - nahl.w), y = mez(Math.round(f.y - tahU.gy), 0, N - nahl.h); if (x === tahU.x && y === tahU.y) return;
      tahU.x = x; tahU.y = y; tahU.zacal = true; vysli('tah', { x: x, y: y, cx: p.cx, cy: p.cy, pero: p.pero });
    }
    function autoPosun(dt) { // u kraje obrazovky se mapa sama posouvá
      var p = tahC ? tahC.p : tahU ? tahU.p : null; if (!p || !p.hnul) return;
      // kraj = okraj volné plochy, tedy i hrana karty, kterou UI hlásí přes posunStred
      var o = 42, x0 = o + 2 * Math.max(0, stredX), x1 = sirka - o - 2 * Math.max(0, -stredX), y0 = o + 2 * Math.max(0, stredY), y1 = vyska - o - 2 * Math.max(0, -stredY);
      var vx = p.x < x0 ? p.x - x0 : p.x > x1 ? p.x - x1 : 0, vy = p.y < y0 ? p.y - y0 : p.y > y1 ? p.y - y1 : 0; if (!vx && !vy) return;
      kam.x += mez(vx, -o, o) * dt * 0.012 / kam.z; kam.y += mez(vy, -o, o) * dt * 0.012 / kam.z; drzMeze(1); vysli('kamera', kam); if (tahC) pridejBod(p.x, p.y); else posunNahled(p);
    }
    function nastavNajeti(q) { if (q && !na(q.x, q.y)) q = null; if ((najeti ? najeti.x + '.' + najeti.y : '') === (q ? q.x + '.' + q.y : '')) return; najeti = q; nverze++; vysli('najeti', q); chci(); }
    function pryc(e) { if (e.pointerType === 'pen') nastavNajeti(null); }
    function kolecko(e) {
      e.preventDefault(); var m = mistni(e); let_ = rych = null; pohybT = nyni(); kamRuc = true;
      if (e.ctrlKey || e.deltaMode || (Math.abs(e.deltaY) >= 40 && !e.deltaX)) zoomK(mez(kam.z * Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.0016)), ZMIN, ZMAX), m.x, m.y); else { kam.x += e.deltaX / kam.z; kam.y += e.deltaY / kam.z; }
      drzMeze(1); vysli('kamera', kam); chci();
    }
    function zadne(e) { if (e.cancelable) e.preventDefault(); }
    var st = cv.style; st.touchAction = 'none'; st.webkitUserSelect = st.userSelect = 'none'; st.webkitTouchCallout = 'none';
    var ud = [[cv, 'pointerdown', dolu], [cv, 'pointermove', pohyb], [cv, 'pointerup', nahoru], [cv, 'pointercancel', nahoru], [cv, 'pointerleave', pryc], [cv, 'wheel', kolecko], [cv, 'gesturestart', zadne], [cv, 'touchstart', zadne], [cv, 'touchmove', zadne], [cv, 'contextmenu', zadne], [cv, 'contextlost', naZtratu], [cv, 'contextrestored', obnovPamet], [window, 'resize', naOkno], [window, 'orientationchange', naOkno], [window, 'pageshow', naZpet], [window, 'blur', function () { uklidPrsty(); }], [document, 'visibilitychange', naViditelnost]];
    ud.forEach(function (u) { u[0].addEventListener(u[1], u[2], { passive: false }); }); if (mq && mq.addEventListener) mq.addEventListener('change', naKlid);

    /* ---------- co je pod prstem ---------- */
    var pg = platno(1, 1).getContext('2d', { willReadFrequently: true });
    function nepruhledny(z, zr, x, y, X, Y) {
      var u = (X - (x - y) * K) * z.m * (zr ? -1 : 1) + z.kx, v = (Y - (x + y) * L) * z.m + z.ky; if (u < 0 || v < 0 || u >= z.w || v >= z.h) return false;
      try { pg.clearRect(0, 0, 1, 1); pg.drawImage(z.img, z.x + (u | 0), z.y + (v | 0), 1, 1, 0, 0, 1, 1); return pg.getImageData(0, 0, 1, 1).data[3] > 165; } catch (_) { return false; }
    }
    // staveniště = základna vytažená do výšky lešení
    function veStavenisti(b, f) {
      var q = obrazek(b), vy = q ? Math.max(26, (q.z.ky - vrchZ(q.z)) / q.z.m + (b.w + b.h) * L * 0.5) : 60, vs = b.w < 2 && b.h < 2 ? vy : vy * 0.72 + 5;
      for (var u = 0; u <= vs; u += 6) { var d = u / L / 2, x = f.x + d, y = f.y + d; if (x >= b.x && x < b.x + b.w && y >= b.y && y < b.y + b.h) return true; } return false;
    }
    function naPole(cx, cy) {
      proj(); var m = mistni({ clientX: cx, clientY: cy }), f = dlazF(m.x, m.y), v = { x: Math.floor(f.x), y: Math.floor(f.y) }, i, a, b, nej = null, nd = 1e9, d;
      for (i = 0; i < bubl.length; i++) { a = bubl[i]; d = Math.hypot(a.x - m.x, a.y - m.y); if (d < a.r && d < nd) { nd = d; nej = a; } }
      if (nej) { v.budova = nej.b; v.bublina = nej.co; if (nej.id) v.prani = nej.id; return v; }
      if (planek) { for (i = 0; i < statika.length; i++) { b = statika[i].b; if (b && f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.h) v.budova = b.id; } return v; }
      if (Z && Z.kdo && (a = Z.kdo(f.X, f.Y, mez(13 / kam.z, 9, 18)))) v.obyv = a;
      for (i = statika.length - 1; i >= 0; i--) {
        a = statika[i]; b = a.b;
        if (a.e && f.X > a.x0 && f.X < a.x1 && f.Y > a.y0 && f.Y < a.y1) { var ed = a.e, zz = ed.spr && O.dej(ed.spr), po = 12 / kam.z, uv = ed.d === 'zric' ? (f.x >= ed.x && f.x < ed.x + ed.w && f.y >= ed.y && f.y < ed.y + ed.h) || (zz && nepruhledny(zz, 0, ed.x, ed.y, f.X, f.Y)) : ed.d !== 'sloup' && Math.abs(f.X - (ed.x - ed.y) * K) < 14 + po && f.Y > (ed.x + ed.y) * L - 34 - po && f.Y < (ed.x + ed.y + 1) * L + po; if (uv) { if (ed.d === 'vzkaz') v.vzkaz = ed.id; else if (ed.d === 'host') v.host = ed.id; else if (ed.d === 'zric') v.zricenina = true; else v.obec = true; break; } }
        if (!b || f.X < a.x0 || f.X > a.x1 || f.Y < a.y0 || f.Y > a.y1) continue;
        if (f.x >= b.x && f.x < b.x + b.w && f.y >= b.y && f.y < b.y + b.h) { v.budova = b.id; break; }
        if (!b.hotovo) { if (veStavenisti(b, f)) { v.budova = b.id; break; } continue; }
        var q = obrazek(b); if (q && nepruhledny(q.z, q.zr, b.x, b.y, f.X, f.Y)) { v.budova = b.id; break; }
      }
      if (v.budova) v.vsechny = podPrstem(f, v.budova); return v;
    }

    // všechny stavby, které prst zasáhl nebo skoro zasáhl, i ty schované vzadu (odpředu dozadu)
    function podPrstem(f, prvni) {
      var o = [prvni], i, a, b, q, j, r = 16 / kam.z, KR = [[0, 0], [r, 0], [-r, 0], [0, r * 0.7], [0, -r * 0.7], [r * 0.7, -r * 0.5], [-r * 0.7, -r * 0.5]];
      for (i = statika.length - 1; i >= 0 && o.length < 5; i--) { a = statika[i]; b = a.b; if (!b || b.id === prvni || f.X < a.x0 - r || f.X > a.x1 + r || f.Y < a.y0 - r || f.Y > a.y1 + r) continue; q = b.hotovo && obrazek(b); var z = q && q.z, zr = q && q.zr, je = false;
        for (j = 0; j < KR.length && !je; j++) { var X = f.X + KR[j][0], Y = f.Y + KR[j][1], d = dlazZ(X, Y); je = d[0] >= b.x && d[0] < b.x + b.w && d[1] >= b.y && d[1] < b.y + b.h || !!(z && nepruhledny(z, zr, b.x, b.y, X, Y)) || !b.hotovo && veStavenisti(b, { x: d[0], y: d[1] }); } if (je) o.push(b.id); }
      return o;
    }

    /* příjezd: od zříceniny na kopci dolů k vozu (nebo na náves) */
    // záběr na začátek: vůz a oheň ve středu, kus vody vlevo, háj za vozem; kde se vejde, i zřícenina nahoře
    function kompozice() {
      var b = null, o = null, z = S.zricenina || T.zamek, nv = T.naves; S.budovy.forEach(function (q) { if (q.t === 'vuz') b = q; if (q.t === 'ohniste') o = o || q; });
      if (!b) return { x: (nv.x0 + nv.x1 - nv.y0 - nv.y1) / 2 * K, y: (nv.x0 + nv.x1 + nv.y0 + nv.y1 + 2) / 2 * L, z: mez(Math.min(sirka, vyska) / 430, 0.9, 1.25) };
      var X = (b.x + b.w / 2 - b.y - b.h / 2) * K, Y = (b.x + b.w / 2 + b.y + b.h / 2) * L, ox = o ? (o.x - o.y) * K : X - 90, oy = o ? (o.x + o.y + 1) * L : Y + 60, rx = T.rybnik ? (T.rybnik.x - T.rybnik.y + 2.2) * K : ox, Z1 = z && vyska > sirka && sirka > 600 ? 1 : 1.25;   // iPad na výšku ukáže i zříceninu
      var sir2 = sirka / Z1 / 2, x = (X + ox) / 2; x = Math.max(X + 82 - sir2, Math.min(x, rx - 60 + sir2)); var y = oy + 14 - vyska / Z1 * 0.13;
      if (z) { var dole = (z.x + z.w + z.y + z.h) * L - 130, vys = vyska / Z1, nej = oy + 60 - vys * 0.36; if (dole > nej - vys / 2) y = Math.min(y, Math.max(nej, dole + vys / 2 - 150 / Z1)); }
      return { x: x, y: y, z: Z1 };
    }
    function uvod(pauza) {
      if (!S || !T || !sirka) return Promise.resolve(); var z = S.zricenina || T.zamek, b = null; S.budovy.forEach(function (q) { if (q.t === 'vuz') b = q; });
      var ko = kompozice(), Z1 = ko.z; kamRuc = true; konecSled();
      if (klid || !z) { letNa(ko.x, ko.y, Z1); return Promise.resolve(); }
      var zx = z.x + z.w / 2, zy = z.y + z.h / 2; kam.x = (zx - zy) * K; kam.y = (zx + zy) * L - 40; kam.z = Z1 * 0.9; let_ = rych = null; chci();
      return new Promise(function (ok) { setTimeout(function () { if (stop || prsty.size || let_ || sled) { ok(); return; } letNa(ko.x, ko.y, Z1); let_.d = 4600; let_.mekce = 1; setTimeout(ok, 4700); }, pauza == null ? 1500 : pauza); });
    }
    /* pohlednice: aktuální výřez bez bublin, bílý okraj a popisek */
    function fotka(w, h) {
      w = w || 1600; h = h || 1200; if (!S || !T || !sirka) return Promise.reject(new Error('Město ještě není nakreslené.'));
      var ok = Math.round(Math.min(w, h) * 0.035), pata = Math.round(h * 0.1), iw = w - 2 * ok, ih = h - ok - pata, puv = [c, cv, sirka, vyska, dpr, stredX, stredY, vykon], k = Math.max(iw / sirka, ih / vyska), p = platno(iw, ih), ven = platno(w, h), g = ven.getContext('2d');
      try { cv = p; c = p.getContext('2d', { alpha: false }); sirka = iw / k; vyska = ih / k; dpr = k; stredX = stredY = 0; foto = true; spk.v = 0; snimek(nyni(), false); }
      finally { c = puv[0]; cv = puv[1]; sirka = puv[2]; vyska = puv[3]; dpr = puv[4]; stredX = puv[5]; stredY = puv[6]; foto = false; spk.v = 0; pevKlic = ''; minule.length = 0; }
      g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.drawImage(p, ok, ok); var y = h - pata / 2 + 1, d = new Date(S.now), pocet = S.obyvatel != null ? S.obyvatel : S.obyvatele.length, lidi = pocet + (pocet === 1 ? ' obyvatel' : pocet > 1 && pocet < 5 ? ' obyvatelé' : ' obyvatel');
      g.textBaseline = 'middle'; g.fillStyle = '#5a402c'; g.textAlign = 'left'; var f = pata * 0.46; g.font = '700 ' + f + 'px Georgia,serif'; var s = g.measureText(S.jmeno || 'Městečko').width; if (s > iw * 0.58) { f *= iw * 0.58 / s; g.font = '700 ' + f + 'px Georgia,serif'; } g.fillText(S.jmeno || 'Městečko', ok, y);
      g.textAlign = 'right'; g.fillStyle = '#947a60'; g.font = '500 ' + pata * 0.25 + U.PISMO; g.fillText(d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear() + '  ·  ' + lidi, w - ok, y);
      p.width = p.height = 1; chci(); return new Promise(function (dobre, spatne) { ven.toBlob(function (b) { ven.width = ven.height = 1; if (b) dobre(b); else spatne(new Error('Fotku se nepovedlo uložit.')); }, 'image/jpeg', 0.92); });
    }

    /* ================= veřejné ================= */
    function naKlienta(X, Y) { proj(); var r = cv.getBoundingClientRect(); return { x: r.left + (tx + X * s0) / dpr, y: r.top + (ty + Y * s0) / dpr }; }
    V.nastav = nastav; V.hodina = null; V.kamera = kam; V.cil = null; V.naPole = naPole; V.leti = leti; V.prekresli = chci;
    V.nahled = function (n) {
      nverze++;      if (!n) nahl = null; else if (n.pole) nahl = { pole: n.pole, ok: n.ok, typ: n.typ };
      else { var t = M.data && M.data.T && M.data.T[n.typ], w = n.w || (t ? (n.o ? t.h : t.w) : 1), h = n.h || (t ? (n.o ? t.w : t.h) : 1); nahl = { typ: n.typ, x: n.x, y: n.y, o: n.o ? 1 : 0, ok: n.ok, w: w, h: h }; }
      if (!nahl || !nahl.pole) peroCesty = false; chci();
    };
    V.oznac = function (id) { oznacena = id || null; oznT = nyni(); nverze++; chci(); };
    V.plan = function (z) { if (z !== undefined && planek !== !!z) { planek = !!z; nverze++; pevKlic = ''; chci(); } return planek; };
    V.rezim = function (r) { rezimR = r || null; peroCesty = false; };
    V.okruh = function (o) { nverze++; okr = o && o.w ? { x: o.x, y: o.y, w: o.w, h: o.h, r: o.r == null ? 3 : o.r } : null; chci(); };
    V.sleduj = function (id, z) { if (!id) { konecSled(); return; } let_ = rych = null; if (Z && Z.sleduj) Z.sleduj(id); sled = id; sledZ = mez(z || Math.max(kam.z, 1.8), ZMIN, ZMAX); kamRuc = true; vysli('sleduj', id); chci(); };
    V.uvod = uvod; V.fotka = fotka;
    V.tuzka = function (b) { tuzkaKresli = !!b; };
    V.jdi = V.ukaz = function (x, y, z) { letNa((x - y) * K, (x + y + 1) * L, z || kam.z); };
    V.jdiNa = function (id, z) { var b = bud.get(id); if (b) letNa((b.x + b.w / 2 - b.y - b.h / 2) * K, (b.x + b.w / 2 + b.y + b.h / 2) * L - 24, z || kam.z); };
    V.priblizit = function (k) { letZoom((let_ ? let_.z1 : kam.z) * k, sirka / 2 + stredX, vyska / 2 + stredY); };
    V.posunStred = function (dx, dy) { kam.x += (dx - stredX) / kam.z; kam.y += (dy - stredY) / kam.z; stredX = dx; stredY = dy; chci(); };   // obraz při tom neposkočí
    V.okraje = function (o) { o = o || {}; V.posunStred(((o.vlevo || 0) - (o.vpravo || 0)) / 2, ((o.nahore || 0) - (o.dole || 0)) / 2); };
    V.naObrazovku = function (x, y) { return naKlienta((x - y) * K, (x + y + 1) * L); };
    V.nadBudovou = function (id) { var b = bud.get(id); return b ? naKlienta((b.x + b.w / 2 - b.y - b.h / 2) * K, vrchB(b)) : null; };
    V.on = function (j, f) { (posl[j] = posl[j] || []).push(f); return function () { posl[j] = (posl[j] || []).filter(function (q) { return q !== f; }); }; };
    V.zkus = function (t, bez) { V.bezMezi = !!bez; var q = snimek(t, false); V.bezMezi = false; return q; };   // jen pro zkoušky
    V.pamet = pamet; V._ztrata = function () { [cv, trava, prehled].forEach(function (q) { if (q) q.width = q.width; }); dily.forEach(function (d) { if (d.a) d.a.width = d.a.width; }); pevKlic = ''; return overPlatna(); };   // _ztrata = jen pro zkoušky: jako když iOS plátna vyprázdní
    V.stav = function () { return { ostre: !!(plan && cele() && !O.hdCeka() && !Array.from(dily.values()).some(function (d) { return d.t === tik && d.r === rozliseni() && (d.spina || d.chybi); })), lesku: plan ? plan.lesky.length + '/' + plan.lesky.filter(vidimLesk).length : '', js: +casy.js.toFixed(2), max: +casy.max.toFixed(1), snimku: casy.n, vykon: vykon, takt: takt, dpr: dpr, mezi: pevKlic !== '' && pevKlic === posledniKlic, obrazkyMB: O.pamet(), pametMB: celkemMB, uspora: O.meze().uspora, platnaMB: Math.round([cv, pev, sp, spm, vyk, prehled].reduce(function (n, q) { return n + (q ? q.width * q.height * 4 : 0); }, 0) / 104857.6) / 10, dilu: dily.size, dilyMB: +(pameti / 1048576).toFixed(1), statika: statika.length, videt: viditelne.length, efekty: efekty.length, hotovo: prehledHotov, bezi: !!raf, zivot: Z ? Z.pocty() : null }; };
    V.stop = function () {
      stop = true; if (raf) cancelAnimationFrame(raf); raf = 0; clearTimeout(casovac); if (ro) ro.disconnect(); odhlas(); ud.forEach(function (u) { u[0].removeEventListener(u[1], u[2]); }); if (mq && mq.removeEventListener) mq.removeEventListener('change', naKlid);
      dily.forEach(uvolni); dily.clear(); O.drz(cv, null); O.hlidej(false); O.hdNe(null); bazen.concat([prehled, sp, spm, pev, vyk, cv]).forEach(function (q) { if (q) q.width = q.height = 1; }); bazen.length = 0; posl = {};
    };
    O.hlidej(true); rozmery(); return V;
  }
  M.kresli = kresli;
})();
;
/* 46_postavy.js */
/* Městečko – postavy: každý obyvatel jiný. Skládá obarvené tělo + hlavu + vlasy + pokrývku + drobnosti z listů lide*.webp.
   Obrázky vyrábí grafika/zivi_lide.py, popis v grafika/ZIVI.md. */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  var J = null, JH = null, listy = {}, cesta = '', verze = '', REF = 162, nacitam = null, naZmenu = [];

  /* ================= palety ================= */
  var PLET = ['#f6cfb0', '#f2c19d', '#edb68f', '#f7d6bd', '#e5a981', '#d8986c', '#c07f55', '#9a6240'];
  var PLET_V = [22, 24, 18, 14, 10, 6, 4, 2];
  var VLASY = ['#2b211d', '#46301f', '#6a4426', '#8d5b31', '#b07c42', '#d6a95c', '#ecd08e', '#a2502a', '#c86f35', '#5d3324'];
  var VLASY_V = [12, 20, 20, 14, 9, 9, 5, 4, 3, 6], SEDE = ['#8f8a85', '#b5b0aa', '#d6d2cc', '#f0ede7'];
  // [vršek, spodek, doplněk]: sladěné trojice, tlumené jako domy
  var ODEV = [['#5484b0', '#7a6a57', '#efe3cb'], ['#c4574a', '#50607c', '#f1dcae'], ['#e0aa48', '#4b6a90', '#f4ead6'], ['#7f9f6b', '#6d5b49', '#efe0bd'], ['#efe6d4', '#5a748f', '#c65a4a'],
    ['#9a7bab', '#5b5b73', '#eedfe6'], ['#dc8a63', '#5c6b5a', '#f6e6c9'], ['#4f8c88', '#8a7358', '#f0d79a'], ['#d9899b', '#66708f', '#fbeef0'], ['#6a7f9f', '#c2ab84', '#d9664f'],
    ['#b5533f', '#8b8069', '#f0e6d2'], ['#f0cd72', '#7b5a48', '#5f8f8a'], ['#8fb3c4', '#4f5b72', '#e8b04c'], ['#a8a05a', '#5f5146', '#eadfbe'], ['#c9d3c0', '#7d6a86', '#b85c6e'], ['#7a4a52', '#a99a80', '#ecd9b4']];
  var STARE = [['#e8dcc0', '#75604a', '#b04a38'], ['#a9805a', '#4f463c', '#e6d6b2'], ['#8a9470', '#6b563f', '#c9853f'], ['#b8644a', '#5d5346', '#ecdcb8'], ['#5f86ae', '#6e5a45', '#e2c27a'], ['#cda968', '#5b4b3c', '#8f3f36'], ['#9d6b6b', '#6a6156', '#e8dac0'], ['#d8cbb0', '#7c4f3a', '#5f7a86']];
  var BOTY = ['#5a3d2b', '#3d2f28', '#7a4f33', '#8c6a48', '#efe6d6', '#a8493c', '#46566b'], POKRYVKA = ['#c4483b', '#4f7fae', '#e0aa48', '#6d8f5f', '#7d6a86', '#8a6a4c', '#4f8c88', '#d9899b', '#efe3cb', '#50607c'];

  // na hlavu jen barvy, které si nikdo nesplete s vlasy (žádná zelená, modrá ani fialová)
  var NA_HLAVU = ['#c4483b', '#e0aa48', '#b5533f', '#efe3cb', '#8a4a44', '#d98a5a'], SATEK = [['#c4483b', '#f7ead2'], ['#e0aa48', '#a8433a'], ['#f1e6cf', '#c4574a'], ['#b5533f', '#f2d9a8'], ['#d9899b', '#fbf1e4']];

  function hash(s) { var h = 2166136261, i; s = String(s); for (i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; }
  function kostka(sem) { var a = hash(sem); var f = function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.z = function (p) { return p[(f() * p.length) | 0]; }; f.v = function (p, w) { var s = 0, i, r; for (i = 0; i < w.length; i++) s += w[i]; r = f() * s; for (i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return p[i]; return p[0]; }; return f; }
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  function ton(h, k) { var c = rgb(h); return '#' + c.map(function (v) { v = Math.max(0, Math.min(255, Math.round(v * k))); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function mix(a, b, t) { a = rgb(a); b = rgb(b); return '#' + a.map(function (v, i) { v = Math.round(v + (b[i] - v) * t); return (v < 16 ? '0' : '') + v.toString(16); }).join(''); }
  function rod(p) { return String(p || '').toLowerCase().normalize('NFD').replace(/[^a-z]/g, '').replace(/(ova|a|y|i|e)$/, '').slice(0, 5); }

  /* ================= vzhled ze semínka ================= */
  var pamet = new Map();
  function vzhled(o) {
    var doba = o.doba || 4, kl = o.id + '|' + (o.zena ? 1 : 0) + '|' + (o.vek == null ? 30 : o.vek) + '|' + (o.povolani || '') + '|' + (doba < 2 ? 1 : 2), V = pamet.get(kl); if (V) return V;
    var r = kostka(o.id + 'vzhled'), rr = kostka(rod(o.prijmeni) || o.id), z = !!o.zena, vek = o.vek == null ? 30 : o.vek, dite = vek < 15, stary = vek >= 62, prace = String(o.povolani || '').toLowerCase(), st = doba < 2;
    var pl = rr.v(PLET, PLET_V), vl = rr.v(VLASY, VLASY_V), a = r();
    if (r() < 0.25) pl = mix(pl, r.v(PLET, PLET_V), 0.5);
    if (vek >= 20 && a > 0.35) vl = r.v(VLASY, VLASY_V); else vl = ton(vl, 0.9 + r() * 0.22);
    if (rgb(pl)[0] < 200) vl = r.z(VLASY.slice(0, 3));
    if (vek > 72) vl = r.z(SEDE.slice(1)); else if (vek > 45 && r() < (vek - 45) / 27) vl = mix(vl, r.z(SEDE), 0.55 + r() * 0.4);
    var telo = vek < 4 ? 'batole' : dite ? (z && r() < 0.75 ? 'holka' : 'kluk') : stary && (vek > 72 || r() < 0.7) ? (z ? 'babicka' : 'dedecek') : z ? r.v(['zena', 'zena_k', 'vysoka'], st ? [5, 1, 5] : [4, 4, 3]) : r.v(['muz', 'statny'], [6, 4]);
    var mer = dite ? 0.8 + Math.min(1, Math.max(0, vek < 4 ? vek / 4 : (vek - 4) / 10)) * 0.32 : vek < 18 ? 0.93 : 0.95 + r() * 0.11; if (vek < 4) mer = 0.85 + vek * 0.05;
    var uces = z ? (vek < 4 ? r.z(['kratke', 'kudrny', 'dvaculiky']) : dite ? r.z(['copy', 'dvaculiky', 'culik', 'ofina', 'mikado', 'kudrny', 'dlouhe']) : stary ? r.v(['drdol', 'mikado', 'kudrny', 'kratke'], [5, 2, 3, 1]) : r.v(['dlouhe', 'vlnite', 'ofina', 'mikado', 'culik', 'drdol', 'copy', 'kudrny', 'kratke'], st ? [2, 2, 1, 1, 2, 5, 4, 1, 0] : [4, 4, 3, 3, 4, 3, 1, 3, 1]))
      : dite ? r.z(['kratke', 'rozcuch', 'patka', 'kudrny']) : stary ? r.v(['ples', 'patka', 'kratke'], [6, 2, 2]) : r.v(['kratke', 'patka', 'rozcuch', 'kudrny', 'ples', 'culik'], [5, 5, 4, 3, vek > 38 ? 4 : 0.3, 0.4]);
    var s = r.z(st ? STARE : ODEV), top = s[0], dol = s[1], dop = s[2]; if (r() < 0.35) { var s2 = r.z(st ? STARE : ODEV); dop = s2[2]; if (r() < 0.5) dol = s2[1]; }
    if (r() < 0.5) top = ton(top, 0.92 + r() * 0.16);
    var sukne = J && J.tela[telo] ? J.tela[telo].sukne : /^(zena|holka|vysoka|babicka)$/.test(telo), kratas = !sukne && (dite ? r() < 0.6 : !st && !stary && r() < 0.14), krRuk = dite ? r() < 0.7 : r() < (stary ? 0.15 : 0.45), vzor = r(), druh = '';
    if (sukne && r() < 0.45) dol = r() < 0.6 ? top : ton(top, 0.82);
    var boty = r.z(st ? BOTY.slice(0, 4) : BOTY), cep = '', cb = r.z(NA_HLAVU), cb2 = dop, vous = '', bry = '', bat = '', bb = r.z(POKRYVKA), bb2 = '#8a5f3a', holin = st && !sukne && r() < 0.5;
    if (vzor < 0.22) druh = 'pruhy'; else if (vzor < (st ? 0.5 : 0.34) && !sukne) druh = 'laclac'; else if (vzor < 0.5) druh = 'rozepnuta'; else if (sukne && vzor < (st || stary ? 0.85 : 0.6)) druh = 'zastera';
    if (!z && !dite) vous = r.v(['', 'knir', 'plnovous', 'bradka'], st ? [3, 3, 4, 1] : [6, 2, 2.4, 1.2]);
    if (r() < (stary ? 0.55 : dite ? 0.07 : 0.16)) bry = r.z(['kulate', 'hranate']);
    a = r(); if (st) { if (a < 0.62) cep = z ? (dite ? 'satek' : r.v(['satek', 'slamak'], [4, 1])) : r.z(['klobouk', 'slamak', 'placata', 'kulich']); } else if (dite) { if (a < 0.3) cep = z ? r.z(['celenka', 'slamak', 'venecek', 'ksiltovka']) : r.z(['ksiltovka', 'ksiltovka', 'kulich']); }
    else if (stary) { if (a < 0.5) cep = z ? r.z(['satek', 'slamak']) : r.z(['placata', 'placata', 'klobouk', 'slamak']); } else if (a < 0.24) cep = z ? r.z(['celenka', 'slamak', 'satek', 'venecek']) : r.z(['ksiltovka', 'placata', 'slamak', 'klobouk', 'kulich']);
    a = r(); if (vek > 3) { if (stary && z) { if (a < 0.6) bat = 'pled'; } else if (st) { if (a < 0.16) bat = 'ranec'; else if (a < 0.26) bat = 'sala'; } else if (dite) { if (a < 0.4) bat = 'batoh'; } else if (a < 0.1) bat = 'batoh'; else if (a < 0.2) bat = 'brasna'; else if (a < 0.27) bat = 'sala'; }
    // práce je poznat na dálku
    if (!dite && prace) {
      if (/peka|cukra/.test(prace)) { cep = 'kuchar'; cb = '#f7f2e8'; druh = 'zastera'; dop = '#fbf7ee'; bat = ''; if (/peka/.test(prace)) { top = '#efe6d6'; } }
      else if (/pošť|pošt|doruč|přepáž/.test(prace)) { cep = 'postacka'; cb = cb2 = '#35608f'; top = '#3f6d9c'; dol = '#3a475e'; bat = 'brasna'; bb = '#a8693a'; bb2 = '#7a4a28'; druh = 'rozepnuta'; dop = '#f5ecdc'; }
      else if (/dřev|drev|lesn/.test(prace)) { bat = 'sekera'; if (!z) vous = r() < 0.7 ? 'plnovous' : vous; if (!cep) cep = 'kulich'; holin = !sukne; druh = sukne ? druh : 'laclac'; }
      else if (/zemědě|rolní|traktor|zahrad|sadař|česáč|moštař|pěstitel|strašák|hrášk|chovatel|pasák|pasačk|včela|medař|(^|\s)hospod(ář|yn)/.test(prace)) { cep = 'slamak'; if (!sukne) { druh = 'laclac'; holin = true; } else druh = 'zastera'; }
      else if (/kovář|měch|tesa|řezbář|tužk|mlyn|studn|opravář|školní|skladní/.test(prace)) { if (!sukne) druh = r() < 0.5 ? 'laclac' : 'zastera'; else druh = 'zastera'; dop = '#8a5f3f'; if (!cep && r() < 0.5) cep = 'placata'; }
      else if (/hostinsk|výčep|kucha|číšn|kavár|káv|prodav|hokyn|trhov|sýrař|zmrzl|zdobi|květin|kytic/.test(prace)) { druh = 'zastera'; if (cep === 'kulich') cep = ''; if (/květin|kytic/.test(prace)) dop = '#7f9f6b'; }
      else if (/léka|zdravotn/.test(prace)) { top = '#f4f1ea'; druh = 'rozepnuta'; dop = '#9cc4cf'; krRuk = false; cep = ''; }
      else if (/výprav|průvodč|strojved/.test(prace)) { top = '#3d5170'; dol = '#333f55'; dop = '#f3ead8'; druh = 'rozepnuta'; cep = 'ksiltovka'; cb = '#3d5170'; cb2 = '#2a3548'; krRuk = false; }
      else if (/hasič|cistern/.test(prace)) { top = '#34445c'; dol = '#2f3b4e'; dop = '#d9a23c'; druh = ''; cep = r() < 0.5 ? 'ksiltovka' : ''; cb = cb2 = '#b8402f'; }
      else if (/učitel|ředitel|knih|předčít|matrik|tajemn/.test(prace)) { if (r() < 0.6) bry = bry || 'kulate'; druh = 'rozepnuta'; }
      else if (/trenér|tělocvik|rozhodč|správce haly|správkyně haly/.test(prace)) { druh = ''; krRuk = true; kratas = !sukne; cep = r() < 0.4 ? 'ksiltovka' : ''; boty = '#f2ede4'; }
    }
    if (cep === 'slamak') { cb = r.z(['#e6c67f', '#dcb76a', '#f0d79c']); cb2 = r.z(POKRYVKA); } else if (cep === 'klobouk') { cb = r.z(['#7a5a3c', '#5d4a3a', '#8f7350', '#6b6a5c']); cb2 = ton(cb, 0.6); } else if (cep === 'satek') { var sa = r.z(SATEK); cb = sa[0]; cb2 = sa[1]; } else if (cep === 'kulich') cb2 = rgb(cb)[1] > 150 ? '#a8433a' : '#f4ead6'; else if (cep === 'placata') cb = r.z(['#7d6f5c', '#8a7a62', '#5f574f', '#7a5a4a']); else if (cep === 'venecek') { cb = r.z(['#f5efe0', '#f2c14b', '#e889a0']); cb2 = r.z(['#d9604a', '#8f7bc0', '#f5efe0']); }
    if (bat === 'ranec') { bb = '#9b7a52'; bb2 = r.z(['#a8463b', '#5f7a86', '#b98a4a']); } else if (bat === 'pled' || bat === 'sala') bb2 = mix(bb, '#fff6e6', 0.55); else if (bat === 'batoh') bb2 = ton(bb, 0.72);
    var B = new Array(16), i; for (i = 0; i < 16; i++) B[i] = top; B[0] = '#a2a2a2'; B[1] = pl; B[3] = krRuk ? pl : top; B[4] = B[8] = dol; B[6] = boty; B[10] = sukne ? (r() < 0.5 ? dop : ton(dol, 0.8)) : ton(boty, 0.8);
    var nohy = sukne ? (stary || st && r() < 0.6 ? ton(mix(dol, '#8a7a70', 0.6), 0.9) : r() < 0.3 ? '#efe6da' : pl) : kratas ? pl : dol; B[5] = nohy; B[12] = holin ? boty : kratas || (sukne && dite) ? '#f2ebdf' : nohy; if (r() < 0.5) B[11] = dop;
    if (druh === 'pruhy') B[9] = B[14] = B[15] = dop; else if (druh === 'laclac') { B[7] = B[13] = B[14] = B[15] = dol; B[10] = dol; if (r() < 0.5) B[9] = dop; } else if (druh === 'rozepnuta') { B[13] = B[15] = B[11] = dop; } else if (druh === 'zastera') { B[7] = B[8] = B[13] = B[14] = B[15] = dop; if (!sukne) B[10] = dop; }
    var pod = cep && cep !== 'celenka' && cep !== 'venecek' ? (uces === 'ples' ? 'ples' : /^(dlouhe|vlnite|ofina|culik)$/.test(uces) ? 'pod_dlouhe' : /^(copy|dvaculiky)$/.test(uces) ? 'pod_copy' : 'pod_kratke') : uces;
    function tab(h1, h2, h3) { var t = [rgb('#a2a2a2'), rgb(h1), rgb(h2 || h1), rgb(h3 || h1)]; while (t.length < 16) t.push(t[1]); return t; }
    V = { id: kl, telo: telo, mer: mer, uces: uces, cepice: cep, vousy: vous, bryle: bry, vrstva: bat, plet: pl, vlasy: vl, vrsek: top, spodek: dol, _t: B.map(rgb), _v: [], _s: {}, _h: {}, _hd: {}, _posl: null };
    V._v.push(['h', '', tab(pl, pl, ton(vl, rgb(vl)[0] > 170 ? 0.78 : 0.9))]); if (vous) V._v.push(['w', vous, tab(ton(vl, 0.95))]); if (bry) V._v.push(['b', bry, tab(r.z(['#6d5a3a', '#3a3a40', '#a8493c']))]); var gu = r.z(POKRYVKA); V._v.push(['v', pod, tab(vl, gu)]); if (cep) V._v.push(['c', cep, tab(cb, cb2)]);
    V._vs = V._v.filter(function (q) { return q[0] !== 'c' && q[0] !== 'v' && q[0] !== 'b'; }).concat([['v', uces, tab(vl, gu)]]); V._o = bat ? [bat, tab(bb, bb2)] : null; if (pamet.size > 600) pamet.clear(); pamet.set(kl, V); return V;
  }

  /* ================= listy ================= */
  function platno(w, h, cti) { var c = document.createElement('canvas'); c.width = w; c.height = h; c.c = c.getContext('2d', cti ? { willReadFrequently: true } : undefined); return c; }
  function obr(url) { return new Promise(function (ano, ne) { var i = new Image(); i.decoding = 'async'; i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(function () { ano(i); }); }; i.onerror = ne; i.src = cesta + url + verze; }); }
  function list(jm) {          // → {a: barvy, m: mapa} nebo null (zrovna se stahuje)
    var l = listy[jm]; if (l) { l.t = Date.now(); return l.a ? l : null; }
    l = listy[jm] = { t: Date.now(), a: null };
    l.slib = Promise.all([obr(jm + '.webp'), obr(jm + '_m.webp')]).then(function (o) { return rozbal(l, o[0], o[1]); }).then(function () { if (/_hd/.test(jm)) uvolni(); hlas(); }).catch(function () { l.chyba = 1; hlas(); setTimeout(function () { if (listy[jm] === l) delete listy[jm]; }, 15000); });
    return null;
  }
  // barva v RGBA, mapa v 16 bitech: R (dvě oblasti) << 8 | podíl druhé 0–15 << 4 | 8 = před hlavou, 0–7 krytí
  // po pásech, mezi nimi pustí prohlížeč kreslit: velký list nesmí při přiblížení seknout obrazem
  var rada = Promise.resolve();
  function rozbal(l, ia, im) {
    var w = l.w = ia.naturalWidth, h = l.h = ia.naturalHeight, P = Math.max(32, Math.floor(150000 / w)), a = new Uint8ClampedArray(w * h * 4), m = new Uint16Array(w * h);
    function pas(y) {
      var v = Math.min(P, h - y), c = platno(w, v, true), o = y * w, n = w * v, d, i, b; c.c.globalCompositeOperation = 'copy';
      c.c.drawImage(ia, 0, y, w, v, 0, 0, w, v); a.set(c.c.getImageData(0, 0, w, v).data, o * 4); c.c.drawImage(im, 0, y, w, v, 0, 0, w, v); d = c.c.getImageData(0, 0, w, v).data; c.width = 0;
      for (i = 0; i < n; i++) { b = d[i * 4 + 2]; m[o + i] = d[i * 4] << 8 | Math.round(d[i * 4 + 1] / 16.94) << 4 | (b > 127 ? 8 | Math.round((b - 128) / 18.15) : Math.round(b / 18.15)); }
      if (y + v < h) return new Promise(function (ano) { setTimeout(ano, 6); }).then(function () { return pas(y + v); }); l.a = a; l.m = m;
    }
    return rada = rada.catch(function () {}).then(function () { return pas(0); });
  }
  // paměť na ostré: telefon listy do 20 MB + stránky 20 MB, tablet a počítač listy do 38 MB; po oddálení se uvolní vše
  var MALY = typeof screen !== 'undefined' && Math.min(screen.width, screen.height) < 600, STROP = MALY ? 26e6 : 46e6, STR = MALY ? 1280 : 2048;
  function uvolni() {      // nejdřív to, co se už nekreslí; přes strop se nejde nikdy (kromě hlav a posledního listu)
    var hd = Object.keys(listy).filter(function (k) { return /_hd/.test(k) && listy[k].a; }), s = 0, t = Date.now(); hd.forEach(function (k) { s += listy[k].w * listy[k].h * 6; });
    hd.sort(function (x, y) { return listy[x].t - listy[y].t; }).forEach(function (k, i) { if (k === 'lide_hd_vrstvy' || i === hd.length - 1) return; if (s > STROP || s > STROP * 0.8 && t - listy[k].t > 4000) { s -= listy[k].w * listy[k].h * 6; delete listy[k]; } });
  }
  function hlas() { naZmenu.slice().forEach(function (f) { f(); }); }
  function json(jm) { return fetch(cesta + jm + '.json' + verze).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function pripoj(A, B) { var o = A.listy.length, k; A.listy = A.listy.concat(B.listy); for (k in B.snimky) { A.snimky[k] = B.snimky[k]; var ka = k.split('/'), ks = ka[0] + '/' + String(ka[2]).replace(/\d+$/, ''); A.kde[k] = o + (B.skup && B.skup[ks] != null ? B.skup[ks] : B.stranka ? B.stranka[ka[0]] : 0); } if (A.cinnosti && B.cinnosti) for (k in B.cinnosti) A.cinnosti[k] = B.cinnosti[k]; }
  function nacti(c, v) {
    if (nacitam) return nacitam; cesta = c || ''; verze = v ? '?v=' + v : '';
    nacitam = json('lide').then(function (j) { j.kde = {}; J = j; REF = j.ref; pamet.clear(); json('lide_akce').then(function (a) { return Promise.all(a.listy.map(function (l) { list(l); return listy[l].slib; })).then(function () { if (listy[a.listy[0]].a) { pripoj(J, a); hlas(); } }); }).catch(function () {}); }).then(   // činnosti dojedou po otevření města, do té doby lidé chodí a stojí
      function () { J.listy.forEach(list); return Promise.all(J.listy.map(function (l) { return listy[l].slib; })); }).then(function () { if (!J || !listy.lide.a) throw 0; pripravPlatna(); misto(SK[0], 1, 1); tvareJson(); return true; }).catch(function () { nacitam = null; return false; });
    return nacitam;
  }
  var hdSlib = null;
  function hdJson() { if (!hdSlib) hdSlib = json('lide_hd').then(function (j) { j.kde = {}; for (var k in j.snimky) { var p = k.split('/')[0]; j.kde[k] = j.stranka[p] == null ? j.stranka.vrstvy : j.stranka[p]; } j.mv = j.pxv / j.px; return json('lide_akce_hd').then(function (a) { pripoj(j, a); }).catch(function () {}).then(function () { JH = j; hlas(); }); }).catch(function () { setTimeout(function () { hdSlib = null; }, 15000); }); return JH; }

  /* ================= barvení a skládání ================= */
  var tmp = null, tmp2 = null, tmp3 = null;
  function pripravPlatna() { if (tmp) return; tmp = platno(480, 480, true); tmp2 = platno(480, 480, true); tmp3 = platno(480, 480, true); }
  // → true; do tmp (a pixely před hlavou do tmp2) dá obarvený výřez
  function obarvi(l, q, t, pred, paze) {
    var w = q[2], h = q[3], A = (pripravPlatna(), tmp.c.createImageData(w, h)), a = A.data, S = l.a, M = l.m, W = l.w, r, i, j, x, y, k, v, b, f, p = 0, P = null, d, R = null, e;
    if (pred) { P = tmp2.c.createImageData(w, h); d = P.data; } if (paze) { R = tmp3.c.createImageData(w, h); e = R.data; }
    for (r = 0, i = 0; r < h; r++) for (j = (q[1] + r) * W + q[0], k = j + w; j < k; j++, i += 4) {
      v = S[j * 4 + 3]; if (!v) continue; b = M[j]; x = t[b >> 12]; f = b >> 4 & 15; a[i + 3] = v;
      if (f) { y = t[b >> 8 & 15]; f /= 15; a[i] = S[j * 4] * (x[0] + (y[0] - x[0]) * f) / REF; a[i + 1] = S[j * 4 + 1] * (x[1] + (y[1] - x[1]) * f) / REF; a[i + 2] = S[j * 4 + 2] * (x[2] + (y[2] - x[2]) * f) / REF; }
      else if (b >> 12) { a[i] = S[j * 4] * x[0] / REF; a[i + 1] = S[j * 4 + 1] * x[1] / REF; a[i + 2] = S[j * 4 + 2] * x[2] / REF; }
      else { a[i] = S[j * 4]; a[i + 1] = S[j * 4 + 1]; a[i + 2] = S[j * 4 + 2]; }
      if (!(b & 15)) continue;
      if (pred && b & 8) { d[i] = a[i]; d[i + 1] = a[i + 1]; d[i + 2] = a[i + 2]; d[i + 3] = v * (b & 7) / 7; p = 1; }
      if (paze) { e[i] = a[i]; e[i + 1] = a[i + 1]; e[i + 2] = a[i + 2]; e[i + 3] = b & 8 ? v : v * (b & 7) / 7; }
    }
    function vloz(k, I) { k.c.clearRect(0, 0, w + 4, h + 4); k.c.putImageData(I, 0, 0); } // čistý lem: při zvětšování by jinak prosvítal zbytek minulého obrázku
    vloz(tmp, A); if (p) vloz(tmp2, P); if (R) vloz(tmp3, R); return p;
  }
  // stránky hotových snímků: plní se po řádcích, nejstarší se celá uvolní
  function sklad(strana, kolik) { return { S: strana, n: kolik, st: [], i: -1, gen: 0 }; }
  var SK = [sklad(1024, MALY ? 4 : 6), sklad(STR, 3)];      // plynulé pohyby mají víc snímků
  function misto(s, w, h) {
    var p = s.st[s.i]; if (p && p.x + w > s.S) { p.x = 0; p.y += p.r + 2; p.r = 0; }
    if (!p || p.y + h > s.S) { s.i = (s.i + 1) % s.n; p = s.st[s.i]; if (!p) p = s.st[s.i] = { c: platno(s.S, s.S) }; else p.c.c.clearRect(0, 0, s.S, s.S); p.gen = ++s.gen; p.x = p.y = p.r = 0; }
    var o = { p: p, gen: p.gen, x: p.x, y: p.y, w: w, h: h }; p.x += w + 2; p.r = Math.max(p.r, h); return o;
  }
  function plati(o) { return o && o.gen === o.p.gen; }
  function hlava(V, hd, poza, stav) {      // hotová hlava se vším; střed hlavy = (ax, ay)
    var kl = poza + stav, C = hd ? V._hdh || (V._hdh = {}) : V._h, o = C[kl]; if (plati(o)) return o;
    var D = hd ? JH : J, vr = [], i, q, l, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    var vv = poza.charAt(0) === 's' ? V._vs : V._v;      // v posteli bez čepice a brýlí
    for (i = 0; i < vv.length; i++) { var v = vv[i], k = v[0] + '.' + (v[0] === 'h' ? stav : v[1]) + '.' + poza; q = D.snimky[k] || (v[0] === 'h' ? D.snimky['h..' + poza] || D.snimky['h.m.' + poza] : null); if (!q) continue; l = list(D.listy[D.kde[k] || 0]); if (!l) return null; vr.push([l, q, v[2]]); x0 = Math.min(x0, -q[4]); y0 = Math.min(y0, -q[5]); x1 = Math.max(x1, q[2] - q[4]); y1 = Math.max(y1, q[3] - q[5]); }
    if (!vr.length) return null; o = misto(SK[hd ? 1 : 0], x1 - x0, y1 - y0); o.ax = -x0; o.ay = -y0; var c = o.p.c.c;
    for (i = 0; i < vr.length; i++) { q = vr[i][1]; obarvi(vr[i][0], q, vr[i][2], false); c.drawImage(tmp, 0, 0, q[2], q[3], o.x + o.ax - q[4], o.y + o.ay - q[5], q[2], q[3]); }
    C[kl] = o; return o;
  }
  var ZV = 4 / 3;      // hotový ostrý snímek má 512 px/dlaždici, při menším zvětšení 384
  function slozit(V, hd, kl, stav) {
    var D = hd ? JH : J, q = D.snimky[kl]; if (!q) return null; var l = list(D.listy[D.kde[kl] || 0]); if (!l) return null;
    var te = J.tela[V.telo], H = hlava(V, hd, q[8], q[8].charAt(0) === 's' ? 'm' : stav); if (!H) return null; if (!plati(H)) return null;
    var z = hd ? ZV : 1, zv = z / (hd ? D.mv : 1), m = te.hl * zv, hx = q[6] * z - H.ax * m, hy = q[7] * z - H.ay * m, tx = -q[4] * z, ty = -q[5] * z, x0 = Math.floor(Math.min(tx, hx)), y0 = Math.floor(Math.min(ty, hy)), x1 = Math.ceil(Math.max(tx + q[2] * z, hx + H.w * m)), y1 = Math.ceil(Math.max(ty + q[3] * z, hy + H.h * m)), O = null, oq = null, ol = null, ok = te.k * zv;
    if (V._o && q.length > 9) { var kk = 'o.' + V._o[0] + '.r' + kl.split('/')[1]; oq = D.snimky[kk]; if (oq) { ol = list(D.listy[D.kde[kk] || 0]); if (!ol) return null; O = [q[9] * z - oq[4] * ok, q[10] * z - oq[5] * ok]; x0 = Math.min(x0, Math.floor(O[0])); y0 = Math.min(y0, Math.floor(O[1])); x1 = Math.max(x1, Math.ceil(O[0] + oq[2] * ok)); y1 = Math.max(y1, Math.ceil(O[1] + oq[3] * ok)); } }
    var o = misto(SK[hd ? 1 : 0], x1 - x0, y1 - y0), c = o.p.c.c, X = o.x - x0, Y = o.y - y0; if (!plati(H)) { H = hlava(V, hd, q[8], q[8].charAt(0) === 's' ? 'm' : stav); if (!H || !plati(o)) return null; }
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    if (O) { obarvi(ol, oq, V._o[1], false); var od = platnoO(oq); }
    var sp = kl.split('/'), pz = O && !(V._o[0] === 'brasna' && (sp[1] === '0' || sp[1] === '3') && /^\d$/.test(sp[2])), p = obarvi(l, q, V._t, true, pz); c.drawImage(tmp, 0, 0, q[2], q[3], X + tx, Y + ty, q[2] * z, q[3] * z);
    if (O) c.drawImage(od, 0, 0, oq[2], oq[3], X + O[0], Y + O[1], oq[2] * ok, oq[3] * ok); if (pz) c.drawImage(tmp3, 0, 0, q[2], q[3], X + tx, Y + ty, q[2] * z, q[3] * z);
    c.drawImage(H.p.c, H.x, H.y, H.w, H.h, X + hx, Y + hy, H.w * m, H.h * m);
    if (p) c.drawImage(tmp2, 0, 0, q[2], q[3], X + tx, Y + ty, q[2] * z, q[3] * z);
    o.ax = -x0; o.ay = -y0; o.d = hd ? 4 * z : 2; return o;
  }
  var pO = null; function platnoO(q) { if (!pO) pO = platno(360, 360); pO.c.clearRect(0, 0, 360, 360); pO.c.drawImage(tmp, 0, 0, q[2], q[3], 0, 0, q[2], q[3]); return pO; }

  /* ================= veřejné ================= */
  function kousek(V, smer, sn, hd, stav, hned) {
    var C = hd ? V._hd : V._s, kk = smer + '/' + sn + stav, o = C[kk]; if (plati(o)) return o; if (!hned && rozpocet() <= 0) return null;
    var t = performance.now(); o = slozit(V, hd, V.telo + '/' + smer + '/' + sn, stav); spotreba += performance.now() - t; if (o) C[kk] = o; return o;
  }
  // nejvýš pár ms (strida) skládání na snímek obrazovky, zbytek počká (do té doby se kreslí minulý snímek postavy)
  var okno = 0, spotreba = 0; function rozpocet() { var t = performance.now(); if (t - okno > 14) { okno = t; spotreba = 0; } return strida - spotreba; }
  var strida = 4; function tempo(ms) { strida = ms; }      // kresli.js: při pohybu mapy míň, ať posun neškubne
  function pocet(V, c) { var a = J && J.cinnosti[c]; return a && a.kdo.indexOf(V.telo) >= 0 ? a.n : 0; }
  /* Rytmus plynulých činností: [snímek, ms, …]. Poloha se rozjede, chvíli vydrží a vrátí se. n = kolik snímků list má; starý list s méně snímky vrátí −1. */
  function tamzpet(n, h0, k, h1) { var o = [0, h0], i; for (i = 1; i < n - 1; i++) o.push(i, k); o.push(n - 1, h1); for (i = n - 2; i > 0; i--) o.push(i, k); return o; }
  function dokola(m) { var o = []; m.forEach(function (t, i) { o.push(i, t); }); return o; }
  var RYTMUS = {
    pije: [5, tamzpet(5, 2300, 85, 950)], mava: [5, tamzpet(5, 95, 52, 95)], kouka: [5, tamzpet(5, 1700, 90, 1500)], sedi: [4, tamzpet(4, 2500, 120, 2100)], sedizem: [3, tamzpet(3, 2400, 170, 1700)],
    rybari: [5, tamzpet(5, 2600, 80, 480)], zaleva: [5, [0, 500, 1, 90, 2, 90, 3, 90, 4, 520, 3, 170, 4, 560, 3, 170, 4, 620, 3, 90, 2, 90, 1, 90]], cte: [5, [0, 5200, 1, 105, 2, 95, 3, 95, 4, 120]],
    busi: [5, [0, 130, 1, 60, 2, 40, 3, 36, 4, 120, 3, 60, 2, 75, 1, 80]], maluje: [5, tamzpet(5, 170, 105, 170)], harm: [5, tamzpet(5, 150, 100, 150)], drep: [5, tamzpet(5, 460, 95, 380)], jasa: [5, tamzpet(5, 110, 62, 130)],
    mluvi: [9, [0, 620, 1, 85, 2, 85, 3, 430, 4, 85, 5, 85, 6, 560, 7, 85, 8, 85]], stipe: [8, dokola([430, 60, 45, 40, 230, 190, 420, 260])], kope: [8, dokola([300, 60, 55, 60, 170, 130, 180, 170])], zameta: [8, dokola([120, 95, 95, 110, 130, 95, 95, 110])],
    mic: [8, dokola([120, 80, 90, 70, 110, 80, 100, 90])], dribluje: [8, dokola([70, 55, 50, 55, 70, 55, 50, 60])], tluce: [8, dokola([150, 90, 60, 45, 120, 60, 70, 105])]
  };
  Object.keys(RYTMUS).forEach(function (k) { var a = RYTMUS[k], s = 0; for (var i = 1; i < a[1].length; i += 2) s += a[1][i]; a.push(s); });
  function faze(V, a, t) { var R = RYTMUS[a]; if (!R || pocet(V, a) < R[0]) return -1; var q = R[1], i; t = (t % R[2] + R[2]) % R[2]; for (i = 0; i < q.length; i += 2) if ((t -= q[i + 1]) < 0) return q[i]; return q[0]; }
  function kresli(c, V, smer, sn, X, Y, v) {
    if (!J) return false; if (typeof sn === 'string') { var ci = sn.replace(/\d+$/, ''), a = J.cinnosti[ci]; if (!a || a.kdo.indexOf(V.telo) < 0) sn = 0; else if (a.smery < 4 && smer > 1) smer = smer === 2 ? 1 : 0; }
    if (v && v.hd) ostrost(v.m || 5); var stav = v && v.mrk ? 'm' : v && v.pusa ? 'u' : '', hd = !!(v && v.hd && hdJson()), o = hd ? kousek(V, smer, sn, true, stav) : null, d;
    if (!o) { o = kousek(V, smer, sn, false, stav); if (!o) { o = V._posl; if (!plati(o)) return false; } }
    d = o.d; V._posl = o; var m = V.mer / d, u = v && v.dech;
    if (u) { // kdo stojí nebo sedí, dýchá a přenáší váhu: nohy drží, hlava se o chlup pohne
      c.save(); c.transform(1, 0, Math.sin(u * 0.9) * 0.022, 1 + Math.sin(u * 2.3) * 0.011, 0, 0); var a11 = Math.sin(u * 0.9) * 0.022, d11 = 1 + Math.sin(u * 2.3) * 0.011; Y /= d11; X -= a11 * Y; c.drawImage(o.p.c, o.x, o.y, o.w, o.h, X - o.ax * m, Y - o.ay * m, o.w * m, o.h * m); c.restore(); return true; }
    c.drawImage(o.p.c, o.x, o.y, o.w, o.h, X - o.ax * m, Y - o.ay * m, o.w * m, o.h * m); return true;
  }
  function krok(V) { return J ? J.tela[V.telo].krok * V.mer : 0.05; }
  /* tvář zepředu na kartu (list lide_tvare). Obrázek chybí → null; ještě se stahuje → plátno, které se samo dokreslí. */
  var JT = null, tvSlib = null, tvChyba = 0;
  function tvareJson() { if (!tvSlib) tvSlib = json('lide_tvare').then(function (j) { JT = j; list(j.listy[0]); hlas(); }).catch(function () { tvChyba = 1; hlas(); setTimeout(function () { tvSlib = null; tvChyba = 0; }, 15000); }); return JT; }
  function tvar(V) {          // → hotové plátno | null = ještě se stahuje | false = snímek chybí
    if (V._tv) return V._tv; var T = tvareJson(); if (!T) return tvChyba ? false : null;
    var S = T.snimky, b = S['t.' + V.telo], jm = T.listy[0], l, i, q; if (!b || !S['h.']) return false; l = list(jm); if (!l) return listy[jm] && listy[jm].chyba ? false : null;
    var m = T.px, W = Math.round(m * 0.47), c = platno(W, W), X = W >> 1, Y = Math.round(m * 0.245), c2 = c.c; c2.imageSmoothingQuality = 'high';
    function dej(k, t, x, y, s, pz) { q = S[k]; if (!q) return; pripravPlatna(); tmp.c.clearRect(0, 0, 480, 480); tmp3.c.clearRect(0, 0, 480, 480); obarvi(l, q, t, false, pz); c2.drawImage(tmp, 0, 0, q[2], q[3], x - q[4] * s, y - q[5] * s, q[2] * s, q[3] * s); }
    for (i = 0; i < V._v.length; i++) if (V._v[i][0] === 'v') dej('z.' + V._v[i][1], V._v[i][2], X, Y, 1);
    dej('t.' + V.telo, V._t, X, Y, 1, true);
    if (V._o) { var ru = platno(b[2], b[3]); ru.c.drawImage(tmp3, 0, 0, b[2], b[3], 0, 0, b[2], b[3]); dej('o.' + V._o[0], V._o[1], X + b[6], Y + b[7], b[8]); c2.drawImage(ru, X - b[4], Y - b[5]); }
    for (i = 0; i < V._v.length; i++) dej(V._v[i][0] + '.' + V._v[i][1], V._v[i][2], X, Y, 1);
    return V._tv = c;
  }
  function portret(V, px) {
    var o = tvar(V); if (o === false) return null;
    var r = Math.min(3, window.devicePixelRatio || 1), c = platno(Math.round(px * r), Math.round(px * r)); c.style.width = c.style.height = px + 'px';
    function maluj(z) { c.c.imageSmoothingQuality = 'high'; if (z.width > c.width * 2) { var p = platno(z.width >> 1, z.width >> 1); p.c.imageSmoothingQuality = 'high'; p.c.drawImage(z, 0, 0, p.width, p.height); z = p; } c.c.drawImage(z, 0, 0, c.width, c.height); }
    if (o) maluj(o); else { var f = function () { var z = tvar(V); if (z === null) return; if (z) maluj(z); var i = naZmenu.indexOf(f); if (i >= 0) naZmenu.splice(i, 1); }; naZmenu.push(f); }
    return c;
  }
  function uklid() { Object.keys(listy).forEach(function (k) { if (/_hd/.test(k)) delete listy[k]; }); SK[1].st.forEach(function (p) { p.gen = -1; p.c.width = 0; }); SK[1] = sklad(STR, 3); }
  // jak ostré snímky se skládají (384 stačí do měřítka 4) a úklid 6 s po oddálení
  var hdKdy = 0; function ostrost(m) { var n = ZV > 1 ? m > 3.9 : m > 4.2; if (n !== ZV > 1) { ZV = n ? 4 / 3 : 1; SK[1].st.forEach(function (p) { p.gen = -1; }); SK[1].i = -1; } if (!hdKdy) { var h = setInterval(function () { if (Date.now() - hdKdy > 6000) { clearInterval(h); hdKdy = 0; uklid(); } }, 2000); } hdKdy = Date.now(); }
  M.postavy = { nacti: nacti, tempo: tempo, vzhled: vzhled, kresli: kresli, pocet: pocet, faze: faze, krok: krok, portret: portret, uklid: uklid, on: function (j, f) { naZmenu.push(f); }, pripraveno: function () { return !!(J && listy.lide && listy.lide.a); }, _hd: hdJson, _stav: function () { return { stranky: SK.map(function (s) { return [s.st.length, s.S]; }), sd: SK[0].gen, hd: SK[1].gen, listy: Object.keys(listy), mb: [Object.keys(listy).reduce(function (n, k) { return n + (/_hd/.test(k) && listy[k].a ? listy[k].w * listy[k].h * 6e-6 : 0); }, 0), SK[1].st.reduce(function (n, p) { return n + p.c.width * p.c.height * 4e-6; }, 0)] }; } };
})();
;
/* 47_zivot.js */
/* Městečko – život na ulicích: lidé, zvířata, auta. Jen ozdoba, nic nezapisuje. */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  var U = M.obrazy._, K = 48, L = 24, N = 48;
  var kruh = U.kruh, mnoho = U.mnoho, P = U.P;
  // směry: 0:+x (vpravo dolů) 1:+y (vlevo dolů) 2:-x (vlevo nahoru) 3:-y (vpravo nahoru)
  var DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  function nah(a, b) { return a + Math.random() * (b - a); }

  /* ================= malování postaviček ================= */
  var KUZE = ['#f6cfae', '#eebd98', '#f9d9bd', '#dca57c'];
  // d = dítě, s = sukně/šaty, v = vlasy styl: k krátké, d dlouhé, c culík, u drdol, p pleš
  var PODOBY = [
    { z: 0, v: 'k', vl: '#5b3a24', t: '#4f86b8', n: '#4a4f63' },
    { z: 1, v: 'd', vl: '#8a4f2a', t: '#e0705f', s: '#e0705f' },
    { z: 0, v: 'k', vl: '#2f2a2a', t: '#e2b04a', n: '#5d6b52', cep: '#8a5a3a' },
    { z: 1, v: 'c', vl: '#e2b45f', t: '#6fae8a', n: '#5b6f94' },
    { z: 0, v: 'k', vl: '#b9774a', t: '#7ea35a', n: '#7a5b43', vous: 1 },
    { z: 1, v: 'u', vl: '#3d2b26', t: '#f0c9d2', s: '#a96a93' },
    { z: 0, v: 'p', vl: '#c9c5bf', t: '#a45b52', n: '#6b6f78', vous: 1, st: 1 },
    { z: 1, v: 'u', vl: '#d6d2cc', t: '#8c9ec9', s: '#6d7fb0', st: 1 },
    { z: 0, v: 'k', vl: '#6a4327', t: '#e8764f', n: '#4d7393', d: 1 },
    { z: 1, v: 'c', vl: '#a4602f', t: '#f2c14e', s: '#ef9a4c', d: 1 },
    { z: 0, v: 'k', vl: '#d9b06a', t: '#f4f0e6', n: '#557a5c', bat: '#c4573f' },
    { z: 1, v: 'd', vl: '#2f2626', t: '#f3ead9', n: '#8a5f7b', bat: '#d7a03f' }
  ];
  var CW = 26, CH = 38, S = 2.6, SN = 7;           // 0 = stojí, 1–6 chůze
  function obdelnik(c, x, y, w, h, r, b) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.fillStyle = b; c.fill(); }
  function tmav(b, k) { var n = parseInt(b.slice(1), 16), f = function (v) { return Math.max(0, Math.min(255, Math.round(v * k))); }; return 'rgb(' + f(n >> 16) + ',' + f(n >> 8 & 255) + ',' + f(n & 255) + ')'; }
  // čelem = vpravo dolů, zády = vpravo nahoru; ostatní zrcadlově
  function clovek(c, o, zady, sn, kuze, jede) {
    var f = sn ? (sn - 1) / 6 * 6.2832 : 0, jde = sn ? 1 : 0, k = o.d ? 0.76 : 1, sm = zady ? -0.42 : 0.42;
    c.save(); c.translate(CW / 2, CH - 5); if (!jede) { c.fillStyle = 'rgba(28,40,34,.26)'; c.beginPath(); c.ellipse(2.4 * k, -0.8, 7 * k, 2.9 * k, -0.2, 0, 7); c.fill(); }
    c.scale(k, k);
    var hop = jde * Math.abs(Math.cos(f)) * 0.9, noha = o.n || '#f0c8a8', i;
    for (i = 0; i < 2; i++) {            // nohy
      var ff = f + (i ? Math.PI : 0), dx = jde * Math.sin(ff) * 2.7, zv = jde * Math.max(0, Math.cos(ff)) * 1.6, zx = i ? 1.7 : -1.7;
      if (jede) { dx = Math.sin(ff) * 1.6 + 1; zv = 3 + Math.cos(ff) * 1.6; }
      c.strokeStyle = i ? noha : tmavB(noha); c.lineWidth = 3.1; c.lineCap = 'round';
      c.beginPath(); c.moveTo(zx * 0.8, -8 - hop); c.lineTo(zx + dx, -2 - zv + dx * sm); c.stroke();
      c.fillStyle = '#54392b'; c.beginPath(); c.ellipse(zx + dx + 0.8, -0.9 - zv + dx * sm, 2.2, 1.4, zady ? -0.3 : 0.3, 0, 7); c.fill();
    }
    c.translate(0, -hop);
    var ruka = jde * Math.sin(f) * 2.8, t = o.t, ts = tmav(t, 0.84), hl;
    function rameno(xx, r, b) { c.strokeStyle = b; c.lineWidth = 2.7; c.lineCap = 'round'; c.beginPath(); c.moveTo(xx, -14.4); c.lineTo(xx + (jede ? 4 : r * 0.7), jede ? -10.4 : -9.6 + Math.abs(r) * 0.15); c.stroke(); kruh(c, xx + (jede ? 4.4 : r * 0.8), jede ? -9.8 : -8.7, 1.35, kuze); }
    rameno(zady ? 4.3 : -4.3, zady ? -ruka : ruka, ts);
    if (o.bat && !zady) obdelnik(c, -6.6, -16, 4, 8, 1.8, o.bat);
    if (o.s) { c.fillStyle = o.s; c.beginPath(); c.moveTo(-3.6, -12); c.lineTo(3.6, -12); c.quadraticCurveTo(5.2, -7, 6, -4.6); c.quadraticCurveTo(0, -2.8, -6, -4.6); c.quadraticCurveTo(-5.2, -7, -3.6, -12); c.fill(); }
    obdelnik(c, -4.5, -16.4, 9, o.s ? 7 : 9.4, 3, t);
    c.fillStyle = 'rgba(40,30,60,.13)'; c.beginPath(); c.moveTo(1.6, -16); c.lineTo(4.5, -14); c.lineTo(4.5, -8.5); c.lineTo(1.6, -7.6); c.fill();
    if (o.bat && zady) obdelnik(c, -3.6, -16, 7.2, 8.4, 2, o.bat);
    rameno(zady ? -4.3 : 4.3, zady ? ruka : -ruka, tmav(t, 0.93));
    // hlava
    hl = -21; var vl = o.vl, e;
    if (o.v === 'd') { c.fillStyle = tmav(vl, 0.86); c.beginPath(); c.ellipse(-0.6, hl + 2.6, 5.9, 6.8, 0, 0, 7); c.fill(); }
    if (o.v === 'c') { e = zady ? -1 : -5.6; c.fillStyle = tmav(vl, 0.86); c.beginPath(); c.ellipse(e, hl + 2.4 + jde * Math.sin(f * 2) * 0.5, 2, 4.6, zady ? 0 : 0.35, 0, 7); c.fill(); }
    kruh(c, 0, hl, 5.4, kuze);
    if (zady) {
      if (o.v === 'p') { c.fillStyle = vl; c.beginPath(); c.ellipse(0, hl + 1.8, 5.5, 3.3, 0, 0, 7); c.fill(); kruh(c, 0.4, hl - 1.4, 4.9, kuze); }
      else { kruh(c, 0, hl - 0.4, 5.6, vl); if (o.v === 'd') { c.beginPath(); c.ellipse(-0.2, hl + 3, 5.6, 6, 0, 0, 7); c.fill(); } if (o.v === 'c') { c.fillStyle = tmav(vl, 0.86); c.beginPath(); c.ellipse(-0.8, hl + 4, 2.1, 5, 0, 0, 7); c.fill(); } }
    } else {
      c.fillStyle = vl;
      if (o.v === 'p') { c.beginPath(); c.ellipse(-4.4, hl + 0.6, 1.7, 3, 0, 0, 7); c.fill(); }
      else { c.beginPath(); c.arc(0, hl - 0.3, 5.7, 2.75, 5.95); c.quadraticCurveTo(3, hl - 3.8, 0.4, hl - 3); c.quadraticCurveTo(-3.4, hl - 1.6, -4, hl + 2.2); c.quadraticCurveTo(-5.6, hl + 2.4, -5.4, hl); c.fill(); }
      c.fillStyle = '#35261f'; c.beginPath(); c.ellipse(0.5, hl + 0.7, 0.75, 1.05, 0, 0, 7); c.ellipse(3.8, hl + 0.7, 0.7, 1.05, 0, 0, 7); c.fill();
      c.fillStyle = 'rgba(232,110,100,.42)'; c.beginPath(); c.ellipse(-0.9, hl + 2.5, 1.2, 0.8, 0, 0, 7); c.ellipse(4.3, hl + 2.4, 0.8, 0.8, 0, 0, 7); c.fill();
      if (o.vous) { c.fillStyle = vl; c.beginPath(); c.ellipse(2, hl + 3.7, 3, 1.7, -0.1, 0, 7); c.fill(); }
      else { c.strokeStyle = '#a8543f'; c.lineWidth = 0.7; c.beginPath(); c.arc(2.2, hl + 2.2, 1.3, 0.3, 2.8); c.stroke(); }
    }
    if (o.v === 'u') kruh(c, zady ? 0 : -2, hl - 6, 2.5, tmav(vl, 0.93));
    if (o.cep) { c.fillStyle = o.cep; c.beginPath(); c.ellipse(-0.3, hl - 3.2, 5.7, 3.3, 0, Math.PI, 0); c.fill(); if (!zady) { c.beginPath(); c.ellipse(3.4, hl - 3, 3.6, 1.1, 0.12, 0, 7); c.fill(); } }
    c.restore();
  }
  function tmavB(b) { return tmav(b, 0.82); }

  /* zvířata z boku (vpravo) */
  function pes(c, d, sn) {
    var f = sn / 4 * 6.2832, i; c.save(); c.translate(15, 19);
    c.fillStyle = 'rgba(28,40,34,.24)'; c.beginPath(); c.ellipse(1.5, -0.4, 9, 2.6, -0.1, 0, 7); c.fill();
    c.lineCap = 'round'; c.lineWidth = 1.9;
    for (i = 0; i < 4; i++) { var x = i < 2 ? -4.6 + i * 1.8 : 3.4 + (i - 2) * 1.8, a = Math.sin(f + (i === 0 || i === 3 ? 0 : Math.PI)) * 1.9; c.strokeStyle = i % 2 ? d.n : tmav(d.n, 0.8); c.beginPath(); c.moveTo(x, -5); c.lineTo(x + a, -0.6); c.stroke(); }
    c.strokeStyle = d.oc; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-6, -8); c.quadraticCurveTo(-9.6, -9, -10.4, -12.4 + Math.sin(f * 2) * 0.8); c.stroke();
    if (d.sp) { c.strokeStyle = '#fbf8f0'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(-10.1, -11.4); c.lineTo(-10.4, -12.6 + Math.sin(f * 2) * 0.8); c.stroke(); }
    c.fillStyle = d.t; c.beginPath(); c.ellipse(-0.6, -7.2, 6.9, 3.9, 0, 0, 7); c.fill();
    if (d.fl) { c.fillStyle = d.fl; [[-3.6, -8.8, 1.8], [-0.2, -6.6, 1.5], [1.6, -9.2, 1.2], [-5.2, -6, 1.1]].forEach(function (q) { c.beginPath(); c.ellipse(q[0], q[1], q[2], q[2] * 0.7, 0.4, 0, 7); c.fill(); }); }
    if (d.hr) { c.fillStyle = d.hr; c.beginPath(); c.ellipse(5, -7.6, 2.3, 3.9, -0.25, 0, 7); c.fill(); }
    kruh(c, 7.4, -12, 3.9, d.t); c.fillStyle = d.cu; c.beginPath(); c.ellipse(10.4, -11, 2.7, 1.8, 0.1, 0, 7); c.fill(); if (d.hr) { c.beginPath(); c.moveTo(7.4, -15.8); c.lineTo(9, -15.4); c.lineTo(10, -11.6); c.lineTo(8.6, -11.6); c.fill(); }
    c.fillStyle = tmav(d.oc, 0.92); c.beginPath(); c.ellipse(5.4, -13.2, 1.7, 2.9, 0.5, 0, 7); c.fill();
    kruh(c, 8.3, -12.7, 0.75, '#241b18'); kruh(c, 12.8, -11.4, 0.95, '#241b18'); c.restore();
  }
  var PSI = [
    { t: '#9aa3ad', fl: '#3b3f47', n: '#c58c58', oc: '#4a4f58', hr: '#fbf8f0', cu: '#fbf8f0', sp: 1 },     // melírovaná borderka
    { t: '#c98f4e', n: '#b97f42', oc: '#a56c34', cu: '#e8c38f' }, { t: '#f3ece0', fl: '#8a5b3a', n: '#efe6d8', oc: '#8a5b3a', cu: '#fff' }
  ];
  function kocka(c, sn) {
    c.save(); c.translate(15, 19); var f = sn / 4 * 6.2832, b = '#e39a4d';
    c.fillStyle = 'rgba(28,40,34,.22)'; c.beginPath(); c.ellipse(1, -0.4, 6.6, 2, 0, 0, 7); c.fill();
    c.lineCap = 'round'; c.strokeStyle = b; c.lineWidth = 1.5; [-3.6, -2.2, 2.2, 3.6].forEach(function (x, i) { c.beginPath(); c.moveTo(x, -4); c.lineTo(x + Math.sin(f + (i === 0 || i === 3 ? 0 : 3.14)) * 1.5, -0.6); c.stroke(); });
    c.lineWidth = 1.7; c.beginPath(); c.moveTo(-4.8, -5.6); c.bezierCurveTo(-8, -6, -6.6, -11, -8.6, -12 + Math.sin(f)); c.stroke();
    c.fillStyle = b; c.beginPath(); c.ellipse(-0.4, -5.5, 5.2, 2.6, 0, 0, 7); c.fill(); kruh(c, 5.2, -8.4, 2.9, b);
    c.beginPath(); c.moveTo(3, -10); c.lineTo(3.4, -13); c.lineTo(5.2, -11); c.moveTo(5.4, -11); c.lineTo(7.2, -13); c.lineTo(7.6, -9.6); c.fill();
    c.strokeStyle = '#b86f2c'; c.lineWidth = 0.9; [-2.6, -0.6, 1.4].forEach(function (x) { c.beginPath(); c.moveTo(x, -7.8); c.lineTo(x - 0.4, -5.6); c.stroke(); });
    c.fillStyle = '#fbeedd'; c.beginPath(); c.ellipse(6.6, -7.4, 1.5, 1.1, 0, 0, 7); c.fill(); kruh(c, 5.6, -8.8, 0.55, '#2b211b'); c.restore();
  }
  function slepice(c, sn) {
    c.save(); c.translate(15, 19); var zob = sn >= 2 ? 1 : 0, k = sn % 2;
    c.fillStyle = 'rgba(28,40,34,.22)'; c.beginPath(); c.ellipse(0.8, -0.3, 4.6, 1.6, 0, 0, 7); c.fill();
    c.strokeStyle = '#d98d33'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-0.8, -3); c.lineTo(-0.8 - k, -0.3); c.moveTo(0.8, -3); c.lineTo(0.8 + k, -0.3); c.stroke();
    c.fillStyle = '#f8f2e6'; c.beginPath(); c.moveTo(-5.6, -8.6); c.quadraticCurveTo(-3, -5.6, 0, -6.8); c.lineTo(3.4, -6); c.quadraticCurveTo(3, -2.4, -0.4, -2.3); c.quadraticCurveTo(-4.4, -2.5, -5.6, -8.6); c.fill();
    c.fillStyle = '#e6d8c0'; c.beginPath(); c.ellipse(-1, -4.7, 2.3, 1.5, -0.3, 0, 7); c.fill();
    var hx = zob ? 5 : 3.2, hy = zob ? -2.6 : -8.6; c.strokeStyle = '#f8f2e6'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(2, -5.4); c.lineTo(hx, hy); c.stroke();
    kruh(c, hx, hy, 1.7, '#f8f2e6'); kruh(c, hx - 0.2, hy - 1.8, 0.9, '#d8453b'); kruh(c, hx + 0.9, hy - 1.5, 0.7, '#d8453b');
    c.fillStyle = '#e8a33d'; c.beginPath(); c.moveTo(hx + 1.4, hy - 0.6); c.lineTo(hx + 3, hy + (zob ? 1 : 0.1)); c.lineTo(hx + 1.2, hy + 0.7); c.fill(); kruh(c, hx + 0.5, hy - 0.4, 0.42, '#241b18'); c.restore();
  }
  function kachna(c, sn) {
    c.save(); c.translate(15, 17 + (sn % 2) * 0.5); var g = sn > 1;     // kačer / kachna
    c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(-1, 0.2, 7.6, 2.4, 0, 0.3, 2.9); c.stroke();
    c.fillStyle = g ? '#b9b2a6' : '#a9794f'; c.beginPath(); c.moveTo(-7, -4.6); c.quadraticCurveTo(-3, -3.8, 0, -4.4); c.quadraticCurveTo(5, -4.6, 5, -1.6); c.quadraticCurveTo(3.4, 0.6, -1, 0.6); c.quadraticCurveTo(-5.6, 0.4, -7, -4.6); c.fill();
    c.fillStyle = g ? '#8d8578' : '#7d5636'; c.beginPath(); c.ellipse(-1.4, -2.3, 3.2, 1.4, -0.1, 0, 7); c.fill();
    if (g) { c.fillStyle = '#f5f1e8'; c.fillRect(2.7, -5.2, 2.6, 1); } kruh(c, 4.4, -6.8, 2.2, g ? '#2f7d5b' : '#8c623d');
    c.fillStyle = '#eab23f'; c.beginPath(); c.ellipse(7.2, -6.4, 1.7, 0.8, 0.1, 0, 7); c.fill(); kruh(c, 5, -7.3, 0.45, '#1c1614'); c.restore();
  }
  function motyl(c, b, sn) { c.save(); c.translate(6, 7); var w = [1, 0.62, 0.2, 0.62][sn]; [-1, 1].forEach(function (z) { c.save(); c.scale(z * w, 1); c.fillStyle = b; c.beginPath(); c.ellipse(2.6, -1.7, 2.7, 2.1, -0.5, 0, 7); c.ellipse(2.1, 1.7, 1.9, 1.6, 0.5, 0, 7); c.fill(); kruh(c, 3, -1.8, 0.8, 'rgba(255,255,255,.7)'); c.restore(); }); c.strokeStyle = '#4a3a30'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(0, -2.4); c.lineTo(0, 2.6); c.stroke(); c.restore(); }

  /* auta: hranol v dlaždicích, vlastní natočení, zaoblené hrany přes silné obrysy */
  var AUTA = [{ b: '#d2574a' }, { b: '#5d93b5' }, { b: '#eed79a' }, { b: '#7fa66a' }, { b: '#f1ece0', dod: 1 }];
  function auto(c, a, s) {
    var podelX = s === 0 || s === 2, de = a.dod ? 0.35 : 0.31, si = 0.155, vb = 8.5, vk = a.dod ? 19 : 16.5, b = a.b;
    function q(l, n, v) { var z = s < 2 ? 1 : -1; return podelX ? P(l * z, n, v) : P(n, l * z, v); }   // l vpřed, n napříč (+n = bližší bok)
    function plocha(body, barva) { c.lineJoin = 'round'; c.lineWidth = 1.6; mnoho(c, body, barva, barva); }
    c.fillStyle = 'rgba(28,38,40,.3)'; mnoho(c, [q(-de, -si, 0), q(de, -si, 0), q(de, si, 0), q(-de, si, 0)].map(function (w) { return [w[0] + 5, w[1] - 1.5]; }), 'rgba(28,38,40,.28)');
    var dopredu = s < 2, m = dopredu ? de : -de, bok = tmav(b, podelX ? 0.97 : 0.8), celo = tmav(b, podelX ? 0.8 : 0.97), kabZ = a.dod ? -de : -de * 0.86, kabP = a.dod ? de * 0.55 : de * 0.34;
    plocha([q(-de, si, 2), q(de, si, 2), q(de, si, vb), q(-de, si, vb)], bok);
    plocha([q(m, -si, 2), q(m, si, 2), q(m, si, vb), q(m, -si, vb)], celo);
    [-de * 0.6, de * 0.6].forEach(function (l) { var p = q(l, si, 2.4); c.save(); c.translate(p[0] + 0, p[1]); c.transform(1, (podelX ? 0.5 : -0.5), 0, 1, 0, 0); kruh(c, 0, 0, 3.4, '#33343a'); kruh(c, 0, 0, 1.5, '#c9c9c4'); c.restore(); });
    plocha([q(-de, -si, vb), q(de, -si, vb), q(de, si, vb), q(-de, si, vb)], tmav(b, 1.07));
    var i = 0.022, z0 = kabZ, z1 = kabP, t0 = kabZ + 0.05, t1 = kabP - 0.09;
    plocha([q(z0, si - i, vb), q(z1, si - i, vb), q(t1, si - i * 2, vk), q(t0, si - i * 2, vk)], '#5f7f90');
    var e0 = dopredu ? z1 : z0, e1 = dopredu ? t1 : t0; plocha([q(e0, -si + i, vb), q(e0, si - i, vb), q(e1, si - i * 2, vk), q(e1, -si + i * 2, vk)], podelX ? '#4d6b7c' : '#7597a6');
    c.strokeStyle = b; c.lineWidth = 1.8; var a1 = q((z0 + z1) / 2, si - i, vb), a2 = q((t0 + t1) / 2, si - i * 2, vk); c.beginPath(); c.moveTo(a1[0], a1[1]); c.lineTo(a2[0], a2[1]); c.stroke();
    if (a.dod) plocha([q(z0, si - i, vb), q((z0 + z1) / 2, si - i, vb), q((t0 + t1) / 2, si - i * 2, vk), q(t0, si - i * 2, vk)], bok);
    plocha([q(t0, -si + i * 2, vk), q(t1, -si + i * 2, vk), q(t1, si - i * 2, vk), q(t0, si - i * 2, vk)], tmav(b, 1.12));
    [-si * 0.66, si * 0.66].forEach(function (n) { var p = q(m, n, 6); kruh(c, p[0], p[1], 1.5, dopredu ? '#fff3c4' : '#c63a32'); });
  }
  function kolo(c, o, s, sn, kuze) {
    var zady = s > 1, zr = s === 1 || s === 2; c.save(); c.translate(20, 40); if (zr) c.scale(-1, 1);
    c.fillStyle = 'rgba(28,40,34,.24)'; c.beginPath(); c.ellipse(2, -0.5, 13, 3.4, zady ? -0.35 : 0.35, 0, 7); c.fill();
    var y = zady ? -1 : 1; c.save(); c.transform(1, 0.5 * y, 0, 1, 0, 0); c.strokeStyle = '#3a3b40'; c.lineWidth = 1.5; [-7.4, 7.4].forEach(function (x) { c.beginPath(); c.arc(x, -5.4, 4.8, 0, 7); c.stroke(); });
    c.strokeStyle = '#c4573f'; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-7.4, -5.4); c.lineTo(-2.4, -12); c.lineTo(5, -12); c.lineTo(0, -5); c.closePath(); c.moveTo(7.4, -5.4); c.lineTo(4.6, -15); c.lineTo(7, -16); c.stroke(); c.restore();
    c.translate(-CW / 2 - 2, -CH - 3.5); clovek(c, o, zady, sn % 6 + 1, kuze, 1); c.restore();
  }

  var atlas = null;
  function maluj() {
    if (atlas) return atlas;
    var sl = SN * 4, W = Math.ceil(CW * S) * sl, rh = Math.ceil(CH * S), cw = Math.ceil(CW * S), zw = 30, zh = 22, h1 = PODOBY.length * rh, zS = S, rz = Math.ceil(zh * zS), cz = Math.ceil(zw * zS);
    var aw = 100, ah = 68, aS = 2.2, ra = Math.ceil(ah * aS), ca = Math.ceil(aw * aS), kw = 40, kh = 48, rk = Math.ceil(kh * aS), ck = Math.ceil(kw * aS);
    W = Math.max(W, cz * 24 + 128); var c = U.platno(W, h1 + rz + ra * 2 + rk + 128), g = c.getContext('2d'), i, s, f;
    function bunka(x, y, w, h, m, fn) { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.scale(m, m); fn(); g.restore(); }
    PODOBY.forEach(function (o, r) {
      for (s = 0; s < 4; s++) for (f = 0; f < SN; f++) bunka((s * SN + f) * cw, r * rh, cw, rh, S, function () { if (s === 1 || s === 2) { g.translate(CW, 0); g.scale(-1, 1); } clovek(g, o, s > 1, f, KUZE[r % KUZE.length]); });
    });
    var x = 0, zv = {};
    function pas(jm, n, fn) { zv[jm] = { x: x, y: h1, n: n, z: x + cz * n }; for (var z = 0; z < 2; z++) for (var k = 0; k < n; k++) { bunka(x, h1, cz, rz, zS, function () { if (z) { g.translate(zw, 0); g.scale(-1, 1); } fn(k); }); x += cz; } }
    PSI.forEach(function (d, k) { pas('pes' + k, 4, function (q) { pes(g, d, q); }); });
    var y2 = h1 + rz, x2 = 0;
    AUTA.forEach(function (a, k) { for (s = 0; s < 4; s++) { bunka(x2 % (ca * 10), y2 + Math.floor(x2 / (ca * 10)) * ra, ca, ra, aS, function () { g.translate(aw / 2, 46); auto(g, a, s); }); x2 += ca; } });
    zv.auto = { y: y2, w: ca, h: ra };
    var y3 = y2 + ra * 2; zv.kolo = { y: y3, w: ck, h: rk };
    for (s = 0; s < 4; s++) for (f = 0; f < 4; f++) bunka((s * 4 + f) * ck, y3, ck, rk, aS, function () { kolo(g, PODOBY[s % 2 ? 10 : 10], s, Math.floor(f * 1.5), KUZE[2]); });
    var y4 = y3 + rk; x = 0; h1 = y4;               // zbytek zvířat vedle kola
    pas('kocka', 4, function (q) { kocka(g, q); }); pas('slepice', 4, function (q) { slepice(g, q); }); 
    pas('kachna', 4, function (q) { kachna(g, q); });
    zv.motyl = { x: x, y: y4 }; ['#f6d24e', '#f4f1ea', '#e98a4d', '#8fb7e8'].forEach(function (b, k) { for (f = 0; f < 4; f++) bunka(x + f * 32, y4 + k * 32, 32, 32, 2.6, function () { motyl(g, b, f); }); });
    if (x + 128 > W) throw new Error('atlas života je malý');
    atlas = { img: c, cw: cw, rh: rh, cz: cz, rz: rz, zv: zv }; return atlas;
  }

  /* ================= listy zvířat a vozů (zivi.webp, zblízka zivi_hd.webp) ================= */
  var ZL = [null, null], zlImg = [null, null];
  function listZivych(hd) {
    var l = M.obrazy.list(hd ? 'zivi_hd' : 'zivi'), i = hd ? 1 : 0; if (!l || !l.d) return ZL[i] = null; if (zlImg[i] === l.img) return ZL[i];
    var J = l.d, sn = {}, k; for (k in J.snimky) { var a = k.split('/'), q = sn[a[0]] = sn[a[0]] || [{}, {}, {}, {}]; q[+a[1]][a[2]] = J.snimky[k]; } zlImg[i] = l.img; return ZL[i] = { img: l.img, sn: sn, krok: J.krok || {}, beh: J.krok_beh || {}, sv: J.svetla || {}, m: hd ? 4 : 2 };
  }

  /* ================= silnice pro vozy ================= */
  function Sit() { this.vz = new Map(); this.pole = []; this.je = new Uint8Array(N * N); }
  Sit.prototype.nastav = function (W, vse) { this.je = new Uint8Array(N * N); this.vz.clear(); this.pole = []; for (var i = 0; i < N * N; i++) if (W.cesta[i] && (vse || W.cesta[i] < 3)) { this.je[i] = 1; this.pole.push(i); } };
  Sit.prototype.mapa = function (cil) {
    var d = this.vz.get(cil); if (d) return d; d = new Uint16Array(N * N).fill(65535); var f = [cil], i = 0; d[cil] = 0;
    while (i < f.length) { var p = f[i++], x = p % N, y = (p / N) | 0; for (var s = 0; s < 4; s++) { var a = x + DX[s], b = y + DY[s], q = b * N + a; if (a >= 0 && b >= 0 && a < N && b < N && this.je[q] && d[q] === 65535) { d[q] = d[p] + 1; f.push(q); } } }
    if (this.vz.size > 20) this.vz.delete(this.vz.keys().next().value); this.vz.set(cil, d); return d;
  };
  Sit.prototype.cesta = function (z, c) { var d = this.mapa(c), r = [z], p = z, ms = -1; if (d[z] === 65535) return null; while (p !== c) { var nej = -1, x = p % N, y = (p / N) | 0; for (var i = 0; i < 4; i++) { var s = ms >= 0 ? (ms + i) % 4 : i, a = x + DX[s], b = y + DY[s], q = b * N + a; if (a >= 0 && b >= 0 && a < N && b < N && d[q] === d[p] - 1) { nej = q; ms = s; break; } } if (nej < 0) return null; p = nej; r.push(p); } return r; };

  /* ================= pózy: jak se která činnost hýbe ================= */
  var CAS = { stipe: [500, 70, 180, 600], kope: [350, 120, 200, 150], pije: [2800, 1000], zaleva: [500, 2600], sedi: [2600, 1900], kouka: [900, 1700], busi: [330, 140], maluje: [520, 520], harm: [520, 520], drep: [620, 520], rybari: [2200, 700], cte: [9999], tac: [0], spi: [9999], sedizem: [9999], jasa: [210, 260], mava: [160, 160], dribluje: [90, 90, 90, 90], mic: [150, 150, 150, 150], zameta: [170, 170, 170, 170] };
  var MISTO = { cte: 'sedi', busi: 'mluvi', maluje: 'mava', harm: 'mluvi', jasa: 'mava', drep: 'sedizem', tac: 'nese', stipe: 'kope', kope: 'zameta', dribluje: 'mava', mic: 'mava', rybari: 'kouka' };
  function faze(a, t) { var c = CAS[a], s = 0, i; if (!c || c.length < 2) return 0; for (i = 0; i < c.length; i++) s += c[i]; t = (t * 1000) % s; for (i = 0; i < c.length; i++) if ((t -= c[i]) < 0) return i; return 0; }
  var PSIZ = ['kolie', 'jezevcik', 'retrivr'], SE_PSEM = { venci: 1, psi_louka: 1, prochazka: 1, u_vody: 1, piknik: 1, ryby: 1, houby: 1, sedi: 1, s_rodinou: 1, ve_dvou: 1, hovor: 1, beh: 1, zapad: 1 };

  /* ================= svět ================= */
  var S_MER = S; // měřítko náhradního listu
  function zivot(volby) {
    var klid = volby && volby.klid, S = null, W = null, T = null, tS = 0, sit = new Sit(), lide = [], podle = new Map(), auta = [], zver = [], motyli = [], seznam = [], max = 60, hod = 12, cas = 0, tik = 0, voda = [], kraje = [], den = 0, sek = 0, sled = null, sledT = -1e9;
    var ob = { x0: -1e9, y0: -1e9, x1: 1e9, y1: 1e9, z: 1, t: -1 }, mriz = new Map(), venku = [], krmici = [], bubliny = [], nadVolano = -1e9, PO = null, start = 0;
    function nyni() { return performance.now(); }
    if (typeof window !== 'undefined' && window.setTimeout && M.postavy && M.postavy.nacti) setTimeout(function () { if (!M.postavy.pripraveno()) Promise.resolve(M.postavy.nacti('')).catch(function () {}); }, 1200); // pojistka, kdyby je při startu nikdo nenačetl
    function ted() { // čas hry; zkouška může hodinu vnutit přes V.hodina
      var n = S.now + (nyni() - tS), d = new Date(n), h = d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600; if (Math.abs(h - hod) > 0.03 && Math.abs(h - hod) < 23.9) { n += (hod - h) * 36e5; if (ted.h !== hod) { ted.h = hod; ted.t = nyni(); } n += nyni() - ted.t; } return n;
    }

    function nastav(s, teren) {
      S = s; tS = nyni(); if (!M.den) return; M.den.teren(teren || null); var w = M.den._.svet(s); if (w === W) return; start = nyni(); W = w; PO = M.postavy;
      var jiny = teren !== T; T = teren; podle.clear(); var stare = lide; lide = []; stare.forEach(function (l) { podle.set(l.id, l); });
      W.seznam.forEach(function (P) { var l = podle.get(P.id); if (!l) { l = { druh: 'clovek', id: P.id, x: 0, y: 0, a: 0, s: 0, ox: 0, oy: 0, o: { x: 0, y: 0, s: 0, u: 1, sc: null }, ph: P.h % 997 / 97, nove: 1 }; podle.set(P.id, l); } if (l.P && l.o.sc && stare.length) { l.nP = P; } else { l.P = P; l.W = W; l.nP = null; } if (P.pes) { if (!l.pes) l.pes = { druh: 'pes', kt: (P.pes - 1) % 3, x: 0, y: 0, a: 0, s: 0, dr: 0, st: '', cekej: 0, pan: l }; } else l.pes = null; lide.push(l); });
      stare.forEach(function (l) { if (!W.L.has(l.id)) podle.delete(l.id); });
      sit.nastav(W, W.doba < 3); kraje = sit.pole.filter(function (p) { var x = p % N, y = (p / N) | 0; return x === 0 || y === 0 || x === N - 1 || y === N - 1; }); auta.forEach(function (a) { if (a.tr && a.tr.some(function (q) { return !sit.je[q.p]; })) { a.tr = null; a.a = 0; a.cekej = 2; } });
      if (jiny || !voda.length) { voda = []; if (T) for (var y = 1; y < N - 1; y++) for (var x = 1; x < N - 1; x++) if (T.typ(x, y) === 'voda' && T.typ(x + 1, y) === 'voda' && T.typ(x - 1, y) === 'voda' && T.typ(x, y + 1) === 'voda' && T.typ(x, y - 1) === 'voda' && W.kryt[y * N + x] <= 0) voda.push(y * N + x); }
      rozdej(); if (klid) krok(0, null);
    }
    function nah(a, b) { return a + Math.random() * (b - a); }
    function rozdej() {
      var stary = {}, mensi = max < 40 ? 0.5 : 1, i; zver.forEach(function (z) { stary[z.kl] = z; }); zver = []; motyli = [];
      function dej(z) { zver.push(stary[z.kl] || z); }
      ['statek', 'chalupa', 'srub'].reduce(function (L, t) { return L.concat(W.mista[t] || []); }, []).slice(0, 4).forEach(function (b, j) { var n = Math.round((b.t === 'statek' ? 5 : 3) * mensi); for (i = 0; i < n; i++) dej({ druh: 'slepice', kl: 's' + b.id + i, b: b, kt: (i + j) % 2, x: b.x + b.w * (0.2 + 0.6 * Math.random()), y: b.y + b.h - 0.1, dr: 0, s: 0, cekej: nah(0, 3), a: 0 }); });
      W.domy().filter(function (b, j) { return b.H % 6 === 0 || (j === 0 && W.doba > 1); }).slice(0, 5).forEach(function (b) { dej({ druh: 'kocka', kl: 'k' + b.id, b: b, x: b.x + b.w * 0.7, y: b.y + b.h - 0.1, dr: 0, s: 1, st: 'sedi', cekej: nah(2, 8), a: 0 }); });
      if (voda.length) for (i = 0; i < Math.min(7, 2 + voda.length); i++) { var p = voda[(i * 7) % voda.length]; dej({ druh: 'kachna', kl: 'd' + i, kt: i % 7 === 0 ? 0 : i < 3 ? 1 : i < 6 ? 2 : 0, x: p % N + 0.5, y: ((p / N) | 0) + 0.5, dr: 0, s: i % 2, cekej: nah(0, 5), a: 1, za: i > 2 && i < 6 ? 'd1' : null, i: i }); }
      if (!klid) { var kv = ['zahon', 'kvetinarstvi', 'sad', 'jablon', 'ker', 'vcelin'].reduce(function (L, t) { return L.concat(W.mista[t] || []); }, []); if (!kv.length) kv = W.louky.slice(0, 3).map(function (q) { return { x: q.x, y: q.y, w: 1, h: 1 }; }); for (i = 0; i < Math.min(8 * mensi, kv.length * 2); i++) { var q = kv[i % kv.length]; motyli.push({ druh: 'motyl', b: i % 4, cx: q.x + q.w / 2, cy: q.y + q.h / 2, r: Math.max(q.w, q.h) * 0.6 + 0.3, t: nah(0, 100), x: 0, y: 0, v: 0 }); } }
    }
    function noc() { return hod < 5.3 || hod > 21.6; }

    /* ---------- lidé: kde mají být, ví den.js; tady se to jen vyhladí, aby si uhýbali a neskákali ---------- */
    function krokLidi(dt) {
      var n = ted(), c = M.den.cas(n), i, l, P, o, k = 1 - Math.exp(-dt * 7), t0 = nyni(), nove = t0 - start < 5000; den = c.den; sek = c.s;
      if (nove) for (i = 0; i < venku.length && nyni() - t0 < 2.5; i++) { l = venku[i]; if (l.nP && naOcich(l) && !hotov(l.nP)) W.vyjev(l.nP, den, sek); } // po změně města nejdřív ti, které je vidět
      M.den.davka(S, n, nove ? 2.5 : 0.7); venku.length = 0; krmici.length = 0; tik++;
      for (i = 0; i < lide.length; i++) {
        l = lide[i]; o = l.o; if (l.nP && hotov(l.nP)) { l.P = l.nP; l.W = W; l.nP = null; } P = l.P; if (o.sc && o.u && l.a <= 0 && (tik + i) % 9) continue; if (!hotov(P) && !l.nP) { if (l.a > 0) venku.push(l); continue; }
        l.W.stav(P, den, sek, o); /* dokud není nový výjev, jede podle starého města */ if (l.a <= 0) { l.x = o.x; l.y = o.y; l.ox = l.oy = 0; }
        var dx = o.x + l.ox - l.x, dy = o.y + l.oy - l.y, d = Math.sqrt(dx * dx + dy * dy);
        if (l.db || (d > 1.1 && d < 18 && l.a > 0.5 && !l.nove)) { // plán se změnil (nová stavba, soused): dojde tam po svých, neskáče
          if (!l.db) { var p1 = Math.floor(l.y) * N + Math.floor(l.x), p2 = Math.floor(o.y) * N + Math.floor(o.x), m2 = o.sc.v.m, tr = W.cena[p1] ? W.trasa({ x: l.x, y: l.y, p: p1 }, W.cena[p2] ? { x: o.x, y: o.y, p: p2 } : m2 && !o.jde ? m2 : { x: o.x, y: o.y, p: -1 }, P.bok) : null; if (tr && tr.len < 45) l.db = { tr: tr, u: 0, v: Math.max(0.7, tr.len / 14), q: { i: 0, s: o.s } }; }
          if (l.db) { var g = l.db; g.u += g.v * dt; M.den._.naTrase(g.tr, Math.min(g.u, g.tr.len), g.q); l.x = g.q.x; l.y = g.q.y; l.ox = l.oy = 0; l.a = Math.min(1, l.a + dt * 3); venku.push(l); if (g.u >= g.tr.len || (o.jde && Math.abs(l.x - o.x) + Math.abs(l.y - o.y) < 0.4)) l.db = null; continue; }
        }
        if (o.u) l.a = l.nove ? 0 : Math.max(0, l.a - dt * 4); else if (d > 1.1) { l.a = Math.max(0, l.a - dt * 6); if (l.a > 0) { venku.push(l); continue; } } else l.a = l.nove ? 1 : Math.min(1, l.a + dt * 3.5); l.nove = 0;
        if (d <= 1.1) { var kk = o.jde ? Math.max(k, Math.min(1, dt * o.v * 1.4 / (d + 1e-6))) : k; l.x += dx * kk; l.y += dy * kk; if (!o.jde && d > 0.05) { l.dob = 1; } else l.dob = 0; }
        if (l.a > 0) { venku.push(l); if (o.sc.v.k === 'kachny' && !o.jde) krmici.push(l); }
      }
      if (tik % 3 === 0) vyhybani(dt * 3); for (i = 0; i < lide.length; i++) if (lide[i].pes) krokPsa(lide[i], lide[i].pes, dt);
    }
    function hotov(P) { var a = P.sc, b = P.sc2; return !!(a && a.D === den && sek >= a.t0 && sek < a.t1 || b && b.D === den && sek >= b.t0 && sek < b.t1); }
    function naOcich(l) { var X = (l.x - l.y) * K, Y = (l.x + l.y) * L; return X > ob.x0 - 60 && X < ob.x1 + 60 && Y > ob.y0 - 30 && Y < ob.y1 + 70; }
    function pevny(l) { var a = l.o.a; return !l.o.jde && (a === 'sedi' || a === 'cte' || a === 'rybari' || l.o.ho); }
    var UH = [0, 0.8, -0.8, 1.6, -1.6, 2.4, -2.4, 3.14].map(function (a) { return [Math.cos(a), Math.sin(a)]; });
    function vyhybani(dt) {
      mriz.clear(); var i, j, l, m, u, v, kl, L; for (i = 0; i < venku.length; i++) { l = venku[i]; l.konf = 0; kl = (l.x * 2 | 0) * 128 + (l.y * 2 | 0); L = mriz.get(kl); if (!L) mriz.set(kl, L = []); L.push(l); }
      for (i = 0; i < venku.length; i++) {
        l = venku[i]; var gx = l.x * 2 | 0, gy = l.y * 2 | 0, px = 0, py = 0;
        for (u = -1; u <= 1; u++) for (v = -1; v <= 1; v++) { L = mriz.get((gx + u) * 128 + gy + v); if (!L) continue; for (j = 0; j < L.length; j++) { m = L[j]; if (m === l) continue; var dx = l.x - m.x, dy = l.y - m.y, d2 = dx * dx + dy * dy; if (d2 > 0.075) continue; var d = Math.sqrt(d2); if (d < 0.03) { dx = l.id < m.id ? 0.021 : -0.021; dy = -dx; d = 0.03; } if (pevny(l) && pevny(m)) { if (d2 < 0.02 && l.id > m.id) l.konf = 1; continue; } var f = (0.274 - Math.min(d, 0.27)) / d; px += dx * f; py += dy * f; } }
        if (pevny(l) && !l.konf) { px = py = 0; } if (l.konf) { var bo = ((l.P.h >>> 3) % 5 - 2) * 0.13; px = DX[l.o.s] * 0.36 + (l.o.s & 1 ? bo : 0); py = DY[l.o.s] * 0.36 + (l.o.s & 1 ? 0 : bo); }
        var lim = l.konf ? 0.45 : 0.26, q = Math.sqrt(px * px + py * py); if (q > lim) { px *= lim / q; py *= lim / q; } if (px || py) { var bb = l.o.sc.v.m && l.o.sc.v.m.b, ux = px, uy = py, st = 1; for (u = 0; u < 8; u++) { var cs = UH[u][0], sn = UH[u][1]; px = ux * cs - uy * sn; py = ux * sn + uy * cs; if (W.volnoU(l.o.x + px, l.o.y + py, bb)) { st = 0; break; } } if (st) px = py = 0; } var k = Math.min(1, dt * (q ? 5 : 2)); l.ox += (px - l.ox) * k; l.oy += (py - l.oy) * k;
      }
    }
    function krokPsa(l, p, dt) {
      var o = l.o, P = l.P, b = P.dum, ks = o.sc && o.sc.v.k, x, y; if (!o.sc) return; var suv = o.u && b && b.vch && Math.abs(o.x - b.vch.x) + Math.abs(o.y - b.vch.y) < 0.2;
      if (suv) p.sPanem = 0; else if (!o.u && SE_PSEM[ks] && !p.sPanem && (Math.abs(l.x - p.x) + Math.abs(l.y - p.y) < 2.5 || p.a <= 0)) p.sPanem = 1; if (l.a <= 0 && o.u && !suv && p.sPanem) { p.a = Math.max(0, p.a - dt * 3); return; }
      if (!p.sPanem) { // hlídá doma na dvorku; v noci a za deště doma
        if (noc() || !b || !b.vch || b.vch.bok) { p.a = Math.max(0, p.a - dt); return; } if (p.a <= 0) { p.x = b.vch.x + (b.o ? -0.12 : 0.34); p.y = b.vch.y + (b.o ? 0.34 : -0.12); p.st = 'lezi'; } p.a = Math.min(1, p.a + dt); p.cekej -= dt; if (p.cekej < 0) { p.cekej = nah(6, 25); p.st = Math.random() < 0.6 ? 'lezi' : 'sedi'; p.s = Math.random() * 2 | 0; } p.jde = 0; return; }
      if (p.a <= 0) { p.x = l.x; p.y = l.y; } p.a = l.a;
      if (o.jde) { x = l.x - DX[o.s] * 0.1 + (o.s & 1 ? 0.24 : 0) * (o.s === 1 ? 1 : -1); y = l.y - DY[o.s] * 0.1 + (o.s & 1 ? 0 : 0.24) * (o.s === 0 ? -1 : 1); p.c = null; } else {
        p.cekej -= dt; if (p.cekej < 0 || !p.c) { var r = ks === 'psi_louka' ? 1.3 : ks === 'venci' ? 0.7 : 0.38, X = l.x + nah(-r, r), Y = l.y + nah(-r, r); if (!W.volnoU(X, Y, o.sc.v.m && o.sc.v.m.b) || (ks !== 'psi_louka' && ks !== 'venci' && Math.random() < 0.7)) { X = p.x; Y = p.y; } p.c = [X, Y]; p.cekej = ks === 'psi_louka' ? nah(0.8, 3) : nah(3, 11); p.st = Math.random() < 0.3 && ks !== 'venci' ? 'lezi' : 'sedi'; } x = p.c[0]; y = p.c[1]; }
      var dx = x - p.x, dy = y - p.y, d = Math.sqrt(dx * dx + dy * dy), rych = o.jde ? Math.max(o.v * (d > 0.35 ? 1.6 : 1.02), 0.3) : ks === 'psi_louka' ? 1.5 : 0.6; if (d > 2) { p.x = x; p.y = y; return; } p.beh = rych > 1.1; if (d > 0.03) { var kr = Math.min(d, rych * dt); p.x += dx / d * kr; p.y += dy / d * kr; p.dr += kr; p.jde = 1; if (d > 0.06) p.s = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); } else { p.jde = 0; if (p.s > 1) p.s -= 2; }
    }

    /* ---------- vozy: v první době jen povoz, ve vísce kolo a traktor, ve vsi auta ---------- */
    var VOZY = { 1: ['povoz'], 2: ['kolo_muz', 'povoz', 'traktor', 'kolo_slecna'], 3: ['auto_cervene', 'kolo_slecna', 'dodavka', 'traktor', 'auto_modre'], 4: ['auto_modre', 'kolo_muz', 'auto_zlute', 'dodavka', 'auto_cervene', 'pickup', 'autobus'] }, POMALE = { povoz: 0.42, traktor: 0.85, kolo_muz: 1.05, kolo_slecna: 0.95, autobus: 1.25 };
    function trasaVozu(q) { var t = [], n = q.length, i; for (i = 0; i < n; i++) { var x = q[i] % N + 0.5, y = ((q[i] / N) | 0) + 0.5, ax = 0, ay = 0, bx = 0, by = 0; if (i) { ax = x - q[i - 1] % N - 0.5; ay = y - ((q[i - 1] / N) | 0) - 0.5; } if (i < n - 1) { bx = q[i + 1] % N + 0.5 - x; by = ((q[i + 1] / N) | 0) + 0.5 - y; } if (!i) { ax = bx; ay = by; } if (i === n - 1) { bx = ax; by = ay; } var k = ax === bx && ay === by ? 0.5 : 1; t.push({ x: x + (-ay - by) * 0.155 * k, y: y + (ax + bx) * 0.155 * k, p: q[i] }); } return t; }
    function krokAut(dt) {
      var d = W.doba, chci = klid ? 0 : noc() ? (d > 2 ? 1 : 0) : d === 1 ? 1 : Math.min(max < 40 ? 2 : d === 2 ? 3 : 6, Math.floor(sit.pole.length / 18)), i, a, j; if (sit.pole.length < 8) chci = 0;
      while (auta.length < chci) auta.push({ druh: 'auto', a: 0, cekej: nah(1, 9), x: 0, y: 0, s: 0, v: 0, dr: 0 });
      for (i = 0; i < auta.length; i++) {
        a = auta[i];
        if (!a.tr) { a.a = Math.max(0, a.a - dt * 2.5); a.cekej -= dt; if (a.cekej > 0 || i >= chci) continue; var si = sit.pole, z = kraje.length && Math.random() < 0.6 ? kraje[(Math.random() * kraje.length) | 0] : si[(Math.random() * si.length) | 0], c = kraje.length && Math.random() < 0.5 ? kraje[(Math.random() * kraje.length) | 0] : si[(Math.random() * si.length) | 0]; a.cekej = nah(2, 6); var q = z !== c && sit.cesta(z, c); if (!q || q.length < 6) continue; if (auta.some(function (w) { return w !== a && w.tr && Math.abs(w.x - q[0] % N - 0.5) + Math.abs(w.y - ((q[0] / N) | 0) - 0.5) < 2.2; })) continue; var vz = VOZY[d].filter(function (w) { return !auta.some(function (u) { return u !== a && u.tr && u.id === w; }); }); if (!vz.length) vz = VOZY[d]; a.id = vz[(Math.random() * vz.length) | 0]; a.druh = /^kolo|povoz/.test(a.id) ? a.id : 'auto'; a.tr = trasaVozu(q); a.i = 0; a.x = a.tr[0].x; a.y = a.tr[0].y; a.v = 0; a.stal = 0; continue; }
        var zb = a.tr.length - 1 - a.i, vm = POMALE[a.id] || 1.6, n1 = a.tr[a.i + 1], n2 = a.tr[a.i + 2]; if (n2 && n1 && Math.abs((n1.x - a.x) * (n2.y - n1.y) - (n1.y - a.y) * (n2.x - n1.x)) > 0.02) vm *= 0.6; if (zb < 2) vm *= 0.6;
        for (j = 0; j < auta.length; j++) { var b = auta[j]; if (b !== a && b.tr) { var fx = b.x - a.x, fy = b.y - a.y, vp = fx * DX[a.s] + fy * DY[a.s]; if (vp > 0 && vp < 1.15 && Math.abs(fx * DY[a.s]) + Math.abs(fy * DX[a.s]) < 0.16 && (b.s === a.s || j < i)) vm = b.s === a.s ? Math.min(vm, b.v * (vp < 0.85 ? 0.5 : 0.9)) : 0.02; } }
        // chodec v jízdní stopě před vozem → zastavit (kdo stojí dlouho, toho po chvíli pomalu objede)
        var stoji = 0; for (j = 0; j < venku.length; j++) { var l = venku[j], px = l.x - a.x, py = l.y - a.y, pp = px * DX[a.s] + py * DY[a.s]; if (pp < 0.1 || pp > 1.25) continue; var pn = Math.abs(px * DY[a.s]) + Math.abs(py * DX[a.s]), kriz = l.o.jde && (l.o.s & 1) !== (a.s & 1); if (pn < 0.2 || (kriz && pn < 0.42)) { stoji = 1; vm = Math.min(vm, pp < 0.62 ? 0 : 0.35); } }
        a.stal = stoji && a.v < 0.1 ? a.stal + dt : Math.max(0, a.stal - dt); if (a.stal > 5) vm = Math.max(vm, 0.28);
        a.v += Math.max(-5 * dt, Math.min(1.5 * dt, vm - a.v)); if (a.v < 0) a.v = 0; a.a = zb < 1 ? Math.max(0, a.a - dt * 2.5) : Math.min(1, a.a + dt * 2); if (posun(a, a.v, dt)) { a.tr = null; a.cekej = nah(3, 14); }
      }
    }
    function posun(o, v, dt) { var zb = v * dt; o.dr += zb; while (zb > 0) { var c = o.tr[o.i + 1]; if (!c) return true; var dx = c.x - o.x, dy = c.y - o.y, d = Math.sqrt(dx * dx + dy * dy); if (d > 0.001) o.s = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); if (d <= zb) { o.x = c.x; o.y = c.y; o.i++; zb -= d; } else { o.x += dx / d * zb; o.y += dy / d * zb; zb = 0; } } return false; }
    function krokZvirat(dt) {
      var i, z, nn = noc(), l; for (i = 0; i < zver.length; i++) {
        z = zver[i]; z.cekej -= dt;
        if (z.druh === 'kachna') {
          if (z.za) { var m = zver.filter(function (q) { return q.kl === z.za; })[0]; if (m) { z.c = [m.x - DX[m.s] * 0.16 * (z.i - 2) + (z.i % 2 ? 0.05 : -0.05), m.y - DY[m.s] * 0.16 * (z.i - 2)]; if (vodaVe(z.c[0], z.c[1])) jdi(z, 0.24, dt); } continue; }
          if (!z.c && z.cekej < 0) { var cx, cy, p; if (krmici.length && Math.random() < 0.8) { l = krmici[(Math.random() * krmici.length) | 0]; var mm = l.o.sc.v.m; cx = l.x + DX[mm.s] * nah(0.5, 0.9) + (mm.s ? nah(-0.4, 0.4) : 0); cy = l.y + DY[mm.s] * nah(0.5, 0.9) + (mm.s ? 0 : nah(-0.4, 0.4)); z.cekej = nah(1, 3); } else { p = voda[(Math.random() * voda.length) | 0]; cx = p % N + nah(0.2, 0.8); cy = ((p / N) | 0) + nah(0.2, 0.8); } var ok = 1; for (var k = 1; k <= 8; k++) if (!vodaVe(z.x + (cx - z.x) * k / 8, z.y + (cy - z.y) * k / 8)) ok = 0; if (ok) z.c = [cx, cy]; else z.cekej = 0.3; } if (z.c && jdi(z, krmici.length ? 0.34 : 0.2, dt)) { z.c = null; z.cekej = nah(2, 9); } continue;
        }
        if (nn && z.druh === 'slepice') { z.a = Math.max(0, z.a - dt); continue; } z.a = Math.min(1, z.a + dt); var b = z.b;
        if (z.c) { if (jdi(z, z.druh === 'slepice' ? 0.28 : 0.4, dt)) { z.c = null; z.cekej = z.druh === 'slepice' ? nah(1, 5) : nah(8, 40); z.st = Math.random() < 0.55 ? 'lezi' : 'sedi'; if (z.s > 1) z.s -= 2; } } else if (z.cekej < 0) { var u = nah(0.15, b.f - 0.15), v = nah(-0.35, 0.3), X = b.o ? b.x + b.w - v : b.x + u, Y = b.o ? b.y + u : b.y + b.h - v; if (W.volnoU(X, Y, b) && !(W.cesta[Math.floor(Y) * N + Math.floor(X)] === 1)) z.c = [X, Y]; else z.cekej = 0.5; }
      }
      for (i = 0; i < motyli.length; i++) { z = motyli[i]; z.t += dt; z.x = z.cx + Math.sin(z.t * 0.7) * z.r + Math.sin(z.t * 2.3) * 0.12; z.y = z.cy + Math.cos(z.t * 0.53) * z.r; z.v = 16 + Math.sin(z.t * 3.1) * 5 + Math.sin(z.t * 1.1) * 6; }
    }
    function vodaVe(x, y) { x = Math.floor(x); y = Math.floor(y); return T && T.typ(x, y) === 'voda' && !(W.kryt[y * N + x] > 0); }
    function jdi(z, v, dt) { var dx = z.c[0] - z.x, dy = z.c[1] - z.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 0.03) return true; var k = Math.min(1, v * dt / d); z.dr += d * k; if (d > 0.05) z.s = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); z.x += dx * k; z.y += dy * k; return false; }
    function krok(dt, h) { if (!W) return; if (h != null) hod = h; if (dt > 0.12) dt = 0.12; cas += dt; krokLidi(dt); krokAut(dt); krokZvirat(dt); }

    /* ================= kreslení ================= */
    // co je vidět: při oddálení nejvýš `max` lidí (vždy titíž), zblízka všichni ve výřezu
    function zive() {
      listZivych(0); seznam.length = 0; var i, l, x, y, n = 0, z = ob.z, lim = z >= 1.25 ? 400 : z >= 0.85 ? max * 2.4 : z >= 0.6 ? max * 1.3 : max, vid = []; if (max < 40) lim = Math.min(lim, max * 3);
      function uvnitr(o) { x = (o.x - o.y) * K; y = (o.x + o.y) * L; return x > ob.x0 - 60 && x < ob.x1 + 60 && y > ob.y0 - 30 && y < ob.y1 + 70; }
      for (i = 0; i < venku.length; i++) { l = venku[i]; if (l.a > 0.02 && uvnitr(l)) vid.push(l); }
      if (vid.length > lim) { vid.sort(function (a, b) { return (a.id === sled ? -1 : a.P.h % 9973) - (b.id === sled ? -1 : b.P.h % 9973); }); vid.length = lim | 0; }
      for (i = 0; i < vid.length; i++) seznam.push(vid[i]); if (z > 0.6 || max > 40) for (i = 0; i < lide.length; i++) { l = lide[i].pes; if (l && l.a > 0.02 && uvnitr(l) && (!l.sPanem || vid.indexOf(lide[i]) >= 0)) seznam.push(l); }
      for (i = 0; i < auta.length; i++) if (auta[i].a > 0.02) seznam.push(auta[i]); for (i = 0; i < zver.length; i++) if (zver[i].a > 0.02 && uvnitr(zver[i])) seznam.push(zver[i]); return seznam;
    }
    function vyrez(c, s0) { // odkud víme, co je vidět: z proměny plátna
      if (ob.pevne || ob.t === cas) return; ob.t = cas; var m = c.getTransform ? c.getTransform() : null; if (!m || !m.a) return; ob.x0 = -m.e / m.a; ob.y0 = -m.f / m.d; ob.x1 = (c.canvas.width - m.e) / m.a; ob.y1 = (c.canvas.height - m.f) / m.d; ob.s = s0 || m.a; ob.z = c.canvas.clientWidth ? m.a * c.canvas.clientWidth / c.canvas.width : m.a / (window.devicePixelRatio || 1);
    }
    function nakresli(c, hd, id, s, n, X, Y) { var Z = hd && listZivych(1) || ZL[0], A = Z && Z.sn[id], q = A && (A[s][n] || A[s & 1] && A[s & 1][n] || A[s][0] || A[0][0]); if (!q) return false; var m = Z.m; c.drawImage(Z.img, q.x, q.y, q.s, q.v, X - q.kx / m, Y - q.ky / m, q.s / m, q.v / m); return true; }
    function chuze(id, dr, beh) { var kr = ZL[0] && (beh ? ZL[0].beh[id] : ZL[0].krok[id]) || 0.06; return Math.floor(dr / kr); }
    function kresli(c, o, s0) {
      vyrez(c, s0); var X = (o.x - o.y) * K, Y = (o.x + o.y) * L, hd = ob.s > 2.6; if (o.a < 1) c.globalAlpha = o.a;
      if (o.druh === 'clovek') kresliCloveka(c, o, X, Y, hd);
      else if (o.druh === 'pes') { if (!nakresli(c, hd, PSIZ[o.kt], o.s, o.jde ? (o.beh && ZL[0] && ZL[0].beh[PSIZ[o.kt]] ? 'bezi' + chuze(PSIZ[o.kt], o.dr, 1) % 4 : 1 + chuze(PSIZ[o.kt], o.dr) % 6) : o.st === 'lezi' ? (Math.sin(cas * 0.3 + o.kt) > 0 ? 'lezi1' : 'lezi0') : 7, X, Y)) nahrada(c, 'pes' + o.kt, o, X, Y); }
      else if (o.druh === 'kocka') { if (!nakresli(c, hd, 'kocka', o.s, o.c ? 1 + chuze('kocka', o.dr) % 6 : o.st === 'lezi' ? (Math.sin(cas * 0.4 + o.x) > 0 ? 'lezi1' : 'lezi0') : 7, X, Y)) nahrada(c, 'kocka', o, X, Y); }
      else if (o.druh === 'slepice') { var t = (cas * 7 + o.x * 9) % 10 | 0; if (!nakresli(c, hd, o.kt ? 'slepice_hneda' : 'slepice', o.s, o.c ? 1 + chuze('slepice', o.dr) % 4 : [5, 6, 5, 6, 0, 0, 0, 5, 6, 0][t], X, Y)) nahrada(c, 'slepice', o, X, Y); }
      else if (o.druh === 'kachna') { if (!nakresli(c, hd, ['kachna', 'kachna_hneda', 'kachnatko'][o.kt], o.s, (cas * 2.2 + o.i) & 1, X, Y)) nahrada(c, 'kachna', o, X, Y); }
      else if (o.druh === 'povoz') { if (!nakresli(c, hd, 'povoz', o.s, o.v > 0.05 ? 1 + chuze('povoz', o.dr) % 6 : 0, X, Y)) { /* bez obrázku povoz nejede */ } }
      else if (!nakresli(c, hd, o.id, o.s, /^kolo/.test(o.id) ? Math.floor(o.dr * 6) % 6 : 0, X, Y)) nahradaVozu(c, o, X, Y);
      if (o.a < 1) c.globalAlpha = 1;
    }
    function nahrada(c, jm, o, X, Y) { if (ZL[0]) return; var A = atlas || maluj(), b = A.zv[jm]; if (!b) return; c.drawImage(A.img, b.x + ((o.c || o.jde ? cas * 7 & 3 : 0) + (o.s === 1 || o.s === 2 ? b.n : 0)) * A.cz, b.y, A.cz, A.rz, X - 15, Y - 19, A.cz / S_MER, A.rz / S_MER); }
    function nahradaVozu(c, o, X, Y) { if (ZL[0] || W.doba < 3) return; var A = atlas || maluj(), z = A.zv.auto, n = (o.id.length % 5) * 4 + o.s; c.drawImage(A.img, (n % 10) * z.w, z.y + ((n / 10) | 0) * z.h, z.w, z.h, X - 50, Y - 46, z.w / 2.2, z.h / 2.2); }
    function kresliCloveka(c, l, X, Y, hd) {
      var o = l.db ? { jde: 1, dr: l.db.u, s: l.db.q.s, sc: l.o.sc, n: '', a: '' } : l.o, P = l.P, v = o.sc && o.sc.v, a = o.a, t = cas + l.ph * 7, s = l.konf && a === 'sedi' ? 1 : o.s, sn = 0, dy = 0, pusa = false, mrk = (t % 4.7) < 0.13, V = M.den.vzhled ? M.den._.vzhledO(l.W, P) : null, je = PO && V && PO.pripraveno && PO.pripraveno();
      var mluvi = o.ho ? M.den._.bublina(l.W, o.sc, sek, P) : null; if (l.konf) a = ''; if (o.p) { mluvi = { text: '' }; }
      if (je) {
        if (o.jde || l.dob) { var kr = PO.krok(V) || 0.05, dr = o.jde ? o.dr : cas * 0.4; sn = 1 + Math.floor(dr / kr) % 6; if (!o.n && o.v > 1.05 && PO.pocet(V, 'bezi')) sn = 'bezi' + Math.floor(dr / (kr * 1.75)) % 6; if (o.n) { var nn = o.n; if (!PO.pocet(V, nn)) nn = MISTO[nn] || nn; if (PO.pocet(V, nn)) sn = nn === 'tac' ? 'tac' + (sn - 1) : nn + sn; } } else if (a || !l.konf && (t % 13) > 10.4 && PO.pocet(V, 'kouka') > 2 && !(v && (v.lucerna || v.kufrik))) {
          var i = 0; if (!a) a = 'kouka'; else i = 0; var rt = t * 1000; while (a && !PO.pocet(V, a) && i++ < 4) a = MISTO[a] || ''; var fz = a ? PO.faze(V, a, o.a ? rt : (t % 13 - 10.4) * 1500 + 1500) : -1; if (a === 'mluvi') sn = 'mluvi' + (o.ho && !(mluvi && mluvi.text) ? 0 : fz >= 0 ? fz : [0, 1, 2, 1][(t * 2.6 | 0) % 4]); else if (a) { sn = a + (fz >= 0 ? fz : faze(a, t)); if (a === 'jasa') dy = -Math.abs(Math.sin(t * 6.7)) * 2.4; }
          if (a) s = s > 1 ? s - 2 : s; if ((a === 'sedi' || a === 'cte') && v && v.m && v.m.b && v.m.b.t === 'lavicka') dy -= 2.2;
        }
        pusa = !!(mluvi && mluvi.text != null && (t * 5.5 | 0) % 2);
        if (v && !o.jde && l.a > 0.9) podNohy(c, v, l, X, Y, 0);
        if (PO.kresli(c, V, s, sn, X, Y + dy, { hd: hd, m: ob.s, mrk: mrk && ob.z > 1.15, pusa: pusa && ob.z > 1.15, dech: o.jde || l.dob || ob.z < 0.9 || /^(tluce|busi|stipe|kope|jasa|dribluje|mic|zameta|spi)/.test(sn) ? 0 : t + 0.01 })) { l.cekaObr = 0; if (v && l.a > 0.9) podNohy(c, v, l, X, Y, 1); return; }
      }
      if (je && (l.cekaObr = (l.cekaObr || 0) + 1) < 45 || !je && PO && ZL[0] && nyni() - start < 6000) return; // obrázky se stahují; když nepřijdou, aspoň náhradní postava
      var A = atlas || maluj(), pod = podoba(P.o), f = o.jde ? 1 + (Math.floor(o.dr * 12) % 6) : 0; c.drawImage(A.img, (o.s * SN + f) * A.cw, pod * A.rh, A.cw, A.rh, X - CW / 2, Y - CH + 5, CW, CH);
    }
    function podoba(o) { var vek = o.vek == null ? 30 : o.vek, z = o.zena ? 1 : 0, k = []; PODOBY.forEach(function (p, i) { if (p.z === z && !!p.d === vek < 15 && (vek < 15 || !!p.st === vek >= 62)) k.push(i); }); return k[Math.abs(o.podoba | 0) % k.length]; }
    // drobnosti k výjevu: deka, kufřík, malůvka křídou, noty, „z z z“
    function podNohy(c, v, l, X, Y, nahore) {
      if (ob.z < 0.8) return; var t = cas + l.ph, i, x, y;
      if (!nahore) {
        if (v.deka) { c.save(); c.translate(X + 3, Y - 1); c.transform(1, 0.5, -1, 0.5, 0, 0); c.fillStyle = 'rgba(30,45,25,.16)'; c.fillRect(-12, -9, 27, 21); c.fillStyle = '#f3e8d2'; c.fillRect(-13, -10, 26, 20); c.fillStyle = 'rgba(205,82,68,.72)'; for (i = 0; i < 5; i += 2) { c.fillRect(-13 + i * 5.2, -10, 5.2, 20); c.fillRect(-13, -10 + i * 4, 26, 4); } c.restore(); }
        if (v.krida) { c.save(); c.translate(X + (l.o.s ? -13 : 13), Y + 6); c.scale(1, 0.5); c.lineWidth = 1.5; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,240,150,.9)'; c.beginPath(); c.arc(0, 0, 5, 0, 7); for (i = 0; i < 8; i++) { var u = i * 0.785; c.moveTo(Math.cos(u) * 7, Math.sin(u) * 7); c.lineTo(Math.cos(u) * 10, Math.sin(u) * 10); } c.stroke(); c.strokeStyle = 'rgba(240,160,190,.85)'; c.beginPath(); c.moveTo(-4, 13); c.quadraticCurveTo(4, 8, 12, 13); c.stroke(); c.restore(); }
        return;
      }
      if (v.kufrik && l.o.a) { x = X + (l.o.s ? 9 : -9); y = Y + 1; c.fillStyle = 'rgba(28,40,24,.25)'; c.beginPath(); c.ellipse(x + 3, y, 6, 2, 0, 0, 7); c.fill(); c.fillStyle = '#7d5232'; obdelnik(c, x - 5, y - 7.5, 10, 7.5, 1.6, '#8a5a36'); c.fillStyle = '#6d4527'; c.fillRect(x - 5, y - 4.6, 10, 1); c.strokeStyle = '#5a3a24'; c.lineWidth = 1; c.beginPath(); c.arc(x, y - 7.6, 2, Math.PI, 0); c.stroke(); c.fillStyle = '#dcb75f'; c.fillRect(x - 3, y - 5, 1.2, 1.8); c.fillRect(x + 1.8, y - 5, 1.2, 1.8); }
      if (v.hudba && l.o.a === 'harm') for (i = 0; i < 3; i++) { var q = (t * 0.42 + i / 3) % 1; x = X + (l.o.s ? -6 : 6) + Math.sin(q * 5 + i * 2) * 5 + (i - 1) * 4; y = Y - 34 - q * 20; c.globalAlpha = Math.sin(q * 3.1416) * 0.9; c.fillStyle = c.strokeStyle = ['#8a4a3c', '#3f6f7f', '#b0802f'][i]; c.lineWidth = 0.9; c.beginPath(); c.ellipse(x, y, 1.7, 1.2, -0.4, 0, 7); c.fill(); c.beginPath(); c.moveTo(x + 1.5, y - 0.3); c.lineTo(x + 1.5, y - 6); c.quadraticCurveTo(x + 3.8, y - 5, x + 3.6, y - 2.8); c.stroke(); c.globalAlpha = 1; }
      if (v.zzz && l.o.a) { c.fillStyle = '#5d6b86'; for (i = 0; i < 3; i++) { q = (t * 0.28 + i / 3) % 1; c.globalAlpha = Math.sin(q * 3.1416) * 0.85; c.font = '600 ' + (5 + q * 4) + 'px Fraunces, serif'; c.fillText('z', X + 5 + q * 9, Y - 27 - q * 15); } c.globalAlpha = 1; }
      if (v.k === 'kachny' && l.o.a === 'mava') { c.fillStyle = '#e9cf8a'; for (i = 0; i < 5; i++) { q = (t * 1.6 + i * 0.2) % 1; c.beginPath(); c.arc(X + (l.o.s ? -1 : 1) * (6 + q * (14 + i * 3)), Y - 22 - Math.sin(q * 3.1) * 8 + q * 26, 0.8, 0, 7); c.fill(); } }
    }

    function lucerny(c) { // ponocný: teplé světlo v ruce, kreslí se až po noci
      if (hod > 5 && hod < 21) return; for (var i = 0; i < venku.length; i++) { var l = venku[i], v = l.o.sc && l.o.sc.v; if (!v || !v.lucerna || l.a < 0.3) continue; var X = (l.x - l.y) * K + 7, Y = (l.x + l.y) * L - 9; c.save(); c.globalCompositeOperation = 'lighter'; var g = c.createRadialGradient(X, Y, 1, X, Y, 46); g.addColorStop(0, 'rgba(255,196,96,.55)'); g.addColorStop(0.35, 'rgba(255,170,70,.2)'); g.addColorStop(1, 'rgba(255,150,50,0)'); c.fillStyle = g; c.fillRect(X - 46, Y - 46, 92, 92); c.restore(); c.fillStyle = '#5a4632'; c.fillRect(X - 1.7, Y - 3.4, 3.4, 1); c.fillStyle = '#ffe3a0'; c.fillRect(X - 1.4, Y - 2.4, 2.8, 3.4); }
    }
    /* ---------- bubliny s řečí a vše, co se vznáší ---------- */
    var texty = new Map();
    function zalom(c, t, sir) { var k = t + sir, r = texty.get(k); if (r) return r; var s = t.split(' '), q = [], a = '', m = 0, i; for (i = 0; i < s.length; i++) { var z = a ? a + ' ' + s[i] : s[i]; if (a && c.measureText(z).width > sir) { q.push(a); a = s[i]; } else a = z; } if (a) q.push(a); for (i = 0; i < q.length; i++) m = Math.max(m, c.measureText(q[i]).width); if (texty.size > 120) texty.clear(); r = { r: q, s: m }; texty.set(k, r); return r; }
    function nad(c) { // volá se po noci, ať jsou bubliny vždy čitelné; měřítko drží stejnou velikost písma
      if (!W) return; lucerny(c); if (ob.z < 0.95) return; var i, l, b, m = 1 / ob.z, f = Math.min(13.5, 11 + ob.z * 1.2) * m, vys = [], cx = (ob.x0 + ob.x1) / 2, cy = (ob.y0 + ob.y1) / 2;
      for (i = 0; i < venku.length; i++) { l = venku[i]; if (l.a < 0.9 || !l.o.ho) continue; b = M.den._.bublina(l.W, l.o.sc, sek, l.P); if (!b || !b.text) continue; var X = (l.x - l.y) * K, Y = (l.x + l.y) * L; if (X < ob.x0 || X > ob.x1 || Y < ob.y0 + 20 * m || Y > ob.y1 + 30) continue; vys.push([(l.id === sled ? -1e6 : 0) + Math.abs(X - cx) + Math.abs(Y - cy), X, Y - 27 * (l.P.dite ? 0.8 : 1) - 5 * m - (l.o.a.indexOf('sedi') === 0 ? -5 : 0), b]); }
      vys.sort(function (a, b) { return a[0] - b[0]; }); vys.length = Math.min(vys.length, ob.z > 1.6 ? 6 : 4); c.save(); c.font = '500 ' + f + 'px -apple-system, "SF Pro Rounded", "Segoe UI", Roboto, sans-serif'; c.textBaseline = 'middle'; c.textAlign = 'center'; var obs = [];
      for (i = 0; i < vys.length; i++) {
        var q = vys[i]; b = q[3]; var T_ = zalom(c, b.text, 150 * m), h = T_.r.length * f * 1.22 + 9 * m, w = T_.s + 18 * m, x = Math.max(ob.x0 + w / 2 + 6 * m, Math.min(ob.x1 - w / 2 - 6 * m, q[1])), y = q[2] - 6 * m, st = Math.min(1, (sek - b.t) * 6), kon = Math.min(1, (b.t + b.d - sek) * 5), j; if (obs.some(function (o) { return Math.abs(o[0] - x) < (o[2] + w) / 2 && Math.abs(o[1] - y) < (o[3] + h) / 2 + 4 * m; })) continue; obs.push([x, y, w, h]);
        c.globalAlpha = Math.max(0, Math.min(st, kon)); var r = Math.min(10 * m, h / 2), y0 = y - h + (1 - st) * 4 * m; c.beginPath(); c.moveTo(x - w / 2 + r, y0); c.arcTo(x + w / 2, y0, x + w / 2, y0 + h, r); c.arcTo(x + w / 2, y0 + h, x - w / 2, y0 + h, r); var ox = Math.max(x - w / 2 + r + 5 * m, Math.min(x + w / 2 - r - 5 * m, q[1])); c.lineTo(ox + 5 * m, y0 + h); c.lineTo(ox, y0 + h + 6 * m); c.lineTo(ox - 4 * m, y0 + h); c.arcTo(x - w / 2, y0 + h, x - w / 2, y0, r); c.arcTo(x - w / 2, y0, x + w / 2, y0, r); c.closePath();
        c.fillStyle = 'rgba(60,40,24,.16)'; c.save(); c.translate(0, 1.6 * m); c.fill(); c.restore(); c.fillStyle = '#fffaf0'; c.fill(); c.strokeStyle = 'rgba(120,88,58,.35)'; c.lineWidth = m; c.stroke(); c.fillStyle = '#4a3526'; for (j = 0; j < T_.r.length; j++) c.fillText(T_.r[j], x, y0 + 4.5 * m + f * 1.22 * (j + 0.5));
      } c.restore();
    }
    var MOT = ['motyl_zluty', 'motyl_bily', 'motyl_oranzovy', 'motyl_modry'];
    function kresliMotyly(c, t) {
      vyrez(c, 0); if (hod >= 8 && hod <= 19.5 && ob.z > 0.55) for (var j = 0; j < motyli.length; j++) { var q = motyli[j], X = (q.x - q.y) * K, Y = (q.x + q.y) * L; if (X < ob.x0 || X > ob.x1 || Y < ob.y0 || Y > ob.y1 + 30) continue; nakresli(c, ob.s > 2.6, MOT[q.b], 0, (t * 11 + j * 3) & 1, X, Y - q.v); }
      if (nyni() - nadVolano > 500) nad(c);
    }
    function kdo(X, Y, r) { // prst na člověku; při oddálení mají přednost domy
      if (!W) return null; if (ob.z < 0.9) { var gx = (X / K + Y / L) / 2, gy = (Y / L - X / K) / 2; if (gx >= 0 && gy >= 0 && gx < N && gy < N && W.kryt[Math.floor(gy) * N + Math.floor(gx)] > 0) return null; }
      var nej = null, nd = Math.max(r || 0, 21 / ob.z), i; for (i = 0; i < seznam.length; i++) { var l = seznam[i]; if (l.druh !== 'clovek' || l.a < 0.5) continue; var dx = (l.x - l.y) * K - X, dy = (l.x + l.y) * L - 13 - Y, d = Math.sqrt(dx * dx + dy * dy * 0.55); if (d < nd) { nd = d; nej = l.id; } } return nej;
    }
    function najdi(a, b, r) { if (typeof b === 'number') return kdo(a, b, r); var l = podle.get(a); if (!l || !W) return null; sled = a; if (!l.o.sc) l.W.stav(l.P, M.den.cas(ted()).den, M.den.cas(ted()).s, l.o); return l.a > 0 ? { x: l.x, y: l.y, a: l.a } : { x: l.o.x, y: l.o.y, a: 0 }; }
    return {
      nastav: nastav, krok: krok, zive: zive, vyrez: function (r, s, z) { ob.x0 = r[0]; ob.y0 = r[1]; ob.x1 = r[2]; ob.y1 = r[3]; ob.s = s; ob.z = z; ob.pevne = 1; }, // výřez hlásí kreslení samo; odhad z plátna kazilo skládání postav nanečisto
      kresli: kresli, kresliMotyly: kresliMotyly, nad: function (c) { nadVolano = nyni(); nad(c); }, auta: function () { return auta; }, motyli: function () { return hod >= 8 && hod <= 19.5 ? motyli : []; }, kdo: kdo, najdi: najdi, sleduj: function (id) { sled = id || null; },
      vykon: function (n) { if (n === max) return; max = n; auta.length = Math.min(auta.length, n < 40 ? 2 : 6); if (W) rozdej(); },
      pocty: function () { return { lide: lide.length, venku: venku.length, kresleno: seznam.length, auta: auta.length, zver: zver.length, trasy: W ? W.dist.size : 0, z: +ob.z.toFixed(2) }; }
    };
  }
  zivot.obnovAtlas = function () { atlas = null; zlImg = [null, null]; ZL = [null, null]; };
  zivot.portret = function (id, px) { var V = M.den && M.den.vzhled(id); return V && M.postavy ? M.postavy.portret(V, px) : null; };
  zivot.atlas = maluj;
  M.zivot = zivot;
})();
;
/* 48_stavba.js */
/* Městečko – stavba před očima: parta přiběhne, buší, nosí prkna, dům se skládá po kusech, na konci spadne lešení.
   Používá jen hotové obrázky (dům, staveniště, lidé). Stav jde z postupu stavby, takže sedí i po znovuotevření; pohyb je jen na oko. */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {}, K = 48, L = 24, DX = [1, 0, -1, 0], DY = [0, 1, 0, -1];
  // rostliny a plochy: nestaví se, ale kope se a rostou
  var ROSTE = { ker: 1, lipa: 1, briza: 1, smrk: 1, jablon: 1, zahon: 1, policko: 1, pole: 1, sad: 1, psi_louka: 1 };
  function mez(v, a, b) { return v < a ? a : v > b ? b : v; }
  function hladce(u) { u = mez(u, 0, 1); return u * u * (3 - 2 * u); }

  M.stavba = function (h) {   // h: hash, platno, sprite, obrazek, obrazekHd, sit (obrázek staveniště), vrch, volno, doba, klid
    var mista = new Map(), hash = h.hash, prvni = true, cis = 0;

    /* ---------- parta ---------- */
    var PRACE = ['tesař', 'zedník', '', 'tesařka'], BARVY = ['#e8a33d', '#d9603f', '#5f8fb0', '#c98a3a', '#7f9f5b'];
    function kdo(m, i) {
      var PO = M.postavy, d = h.doba(), z = i % 4 === 3, q = hash(m.b.x, m.b.y, i * 7 + 3); if (!PO || !PO.vzhled) return null;
      return PO.vzhled({ id: 'parta' + ((q * 9) | 0) + i, zena: z, vek: 22 + ((q * 97) | 0) % 30, prijmeni: 'Stavitel' + i, povolani: PRACE[i % 4], doba: d });
    }
    function velka(b) { return b.w * b.h; }
    function kolik(b) { var n = velka(b); return b.vylepsuje ? (n > 2 ? 2 : 1) : n < 2 ? 1 : n < 5 ? 3 : n < 10 ? 4 : 5; }
    // místa kolem stavby, kde se dá pracovat: [x, y, směr, práce]
    function stanoviste(m) {
      var b = m.b, s = [], i, n = Math.max(1, b.w), v = Math.max(1, b.h), r = ROSTE[b.t] ? 'kope' : 'tluce';
      for (i = 0; i < n; i++) s.push([b.x + i + 0.55, b.y + b.h + 0.17, r === 'kope' ? 0 : 3, r]);
      for (i = 0; i < v; i++) s.push([b.x + b.w + 0.17, b.y + i + 0.55, r === 'kope' ? 1 : 2, r]);
      if (velka(b) > 2) { s.push([b.x + 0.18, b.y + b.h + 0.34, 0, 'tluce']); s.push([b.x + b.w + 0.34, b.y + 0.2, 1, 'tluce']); s.push([b.x + b.w * 0.5, b.y + b.h + 0.42, 0, 'drep']); }
      s = s.filter(function (q) { return h.volno(q[0], q[1]); }); return s;
    }
    function hromada(m) { var b = m.b, k = [[b.x + 0.1, b.y + b.h + 0.95], [b.x + b.w + 0.95, b.y + 0.3], [b.x + b.w + 0.8, b.y + b.h + 0.8]]; for (var i = 0; i < 3; i++) if (h.volno(k[i][0], k[i][1])) return k[i]; return null; }
    // odkud přiběhnou: nejdál, kam vede volná cesta bez domů a vody
    function odkud(m, cil, i) {
      var nej = null, nd = 0; for (var u = 0; u < 12; u++) { var a = (u + i * 5) % 12 * Math.PI / 6, d; for (d = 0.5; d < 5.5; d += 0.5) if (!h.volno(cil[0] + Math.cos(a) * d, cil[1] + Math.sin(a) * d)) break; d -= 0.5; if (d > nd + 0.4) { nd = d; nej = [cil[0] + Math.cos(a) * d, cil[1] + Math.sin(a) * d]; } } return nej || [cil[0], cil[1]];
    }
    function lesenaDraha(m) { var b = m.b; return velka(b) >= 4 && !ROSTE[b.t]; }
    function parta(m, prichod, t) {
      m.parta = []; var n = kolik(m.b), s = stanoviste(m), hr = hromada(m), i, p, st;
      for (i = 0; i < n; i++) {
        var naLes = i === 1 && lesenaDraha(m) && !m.b.vylepsuje || !s.length && lesenaDraha(m); if (!naLes && !s.length) continue;
        var nosi = !naLes && i === 2 && hr && !ROSTE[m.b.t]; st = s.length ? s[(i * 3 + ((hash(m.b.x, m.b.y, 9) * 7) | 0)) % s.length] : [m.b.x + m.b.w * 0.5, m.b.y + m.b.h + 0.17, 3, 'tluce'];
        p = { druh: 'stavar', id: '~' + (++cis), V: kdo(m, i), m: m, x: st[0], y: st[1], s: st[2], a: prichod ? 0 : 1, dr: 0, ph: hash(m.b.x, m.b.y, i + 31) * 5000, st: 'prace', role: naLes ? 'leseni' : nosi ? 'nosi' : 'zem', misto: st, hr: hr, do: t + 5000 + i * 2300, patro: 0, u: 0.5, uc: 0.5, poc: 0, ran: 0 };
        if (naLes) { p.y = m.b.y + m.b.h + 0.17; p.x = m.b.x + 0.4; p.s = 3; }
        if (prichod) { var o = odkud(m, [p.x, p.y], i); p.x = o[0]; p.y = o[1]; p.st = 'bezi'; p.cil = naLes ? [m.b.x + 0.4, m.b.y + m.b.h + 0.17] : [st[0], st[1]]; p.od = t + i * 260; } else if (naLes) p.st = 'nahore';
        if (nosi && !prichod) { p.st = 'pro'; p.cil = hr; }
        m.parta.push(p);
      }
    }
    // stavbu obchází přes nároží, nikdy skrz
    function skrz(b, x0, y0, x1, y1) { for (var i = 1; i < 16; i++) { var x = x0 + (x1 - x0) * i / 16, y = y0 + (y1 - y0) * i / 16; if (x > b.x - 0.05 && x < b.x + b.w + 0.05 && y > b.y - 0.05 && y < b.y + b.h + 0.05) return true; } return false; }
    function jdi(p, v, dt) {
      var b = p.m.b, k, i, r; if (p.cilS !== p.cil) { p.cilS = p.cil; p.pres = null; if (skrz(b, p.x, p.y, p.cil[0], p.cil[1])) { var o = 0.24, R = [[b.x + b.w + o, b.y + b.h + o], [b.x - o, b.y + b.h + o], [b.x + b.w + o, b.y - o], [b.x - o, b.y - o]], nej = 1e9; for (i = 0; i < 4; i++) { r = R[i]; k = Math.hypot(r[0] - p.x, r[1] - p.y) + Math.hypot(r[0] - p.cil[0], r[1] - p.cil[1]) + (skrz(b, p.x, p.y, r[0], r[1]) ? 50 : 0) + (skrz(b, r[0], r[1], p.cil[0], p.cil[1]) ? 50 : 0); if (k < nej) { nej = k; p.pres = r; } } } }
      if (p.pres) { if (krokK(p, p.pres, v, dt)) p.pres = null; return false; } return krokK(p, p.cil, v, dt);
    }
    function krokK(p, cil, v, dt) { var dx = cil[0] - p.x, dy = cil[1] - p.y, d = Math.sqrt(dx * dx + dy * dy); if (d < 0.02) return true; var k = Math.min(1, v * dt / d); p.x += dx * k; p.y += dy * k; p.dr += d * k; if (d > 0.04) p.s = Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 0 : 2) : (dy > 0 ? 1 : 3); return d <= v * dt + 0.001; }
    function krokPrace(p, t, dt) {
      var m = p.m, b = m.b;
      if (p.st === 'bezi') { if (t < p.od) return; p.a = Math.min(1, p.a + dt * 5); if (jdi(p, 2.15, dt)) { if (p.role === 'leseni') { p.st = 'nahore'; p.u = p.uc = 0.3; } else if (p.role === 'nosi') { p.st = 'pro'; p.cil = p.hr; } else { p.st = 'prace'; p.s = p.misto[2]; } p.do = t + 5000 + p.ph; } return; }
      if (p.st === 'jasa') { if (t > p.do) { p.st = 'odchod'; p.cil = odkud(m, [p.x, p.y], p.ph | 0); p.patro = 0; if (p.role === 'leseni') { p.x = b.x + p.u; p.y = b.y + b.h + 0.17; p.cil = odkud(m, [p.x, p.y], 1); } } return; }
      if (p.st === 'odchod') { p.a = Math.max(0, p.a - dt * 0.55); if (jdi(p, 1.5, dt)) p.a = Math.max(0, p.a - dt * 4); return; }
      if (p.st === 'pro') { if (jdi(p, 0.95, dt)) { p.st = 'zveda'; p.do = t + 700; } return; }
      if (p.st === 'zveda') { if (t > p.do) { p.st = 'nese'; p.cil = [p.misto[0], p.misto[1]]; } return; }
      if (p.st === 'nese') { if (jdi(p, 0.7, dt)) { p.st = 'sklada'; p.s = p.misto[2]; p.do = t + 2600; prach(m, p.x, p.y, 3, 2, t); } return; }
      if (p.st === 'sklada') { if (t > p.do) { var s0 = stanoviste(m); if (s0.length) p.misto = s0[(++p.poc * 5) % s0.length]; p.st = 'pro'; p.cil = p.hr; } return; }
      if (p.st === 'nahore') { // chodí po prkně a po chvíli buší jinde
        if (Math.abs(p.uc - p.u) > 0.01) { var sr = b.w < 3 ? 1 : 2, kr = 0.45 * dt / sr; p.dr += Math.min(kr, Math.abs(p.uc - p.u)) * sr; p.s = p.uc > p.u ? 0 : 2; p.u += mez(p.uc - p.u, -kr, kr); p.jde = 1; } else { p.jde = 0; p.s = 3; if (t > p.do) { p.uc = 0.16 + 0.68 * hash(++p.poc, b.x, 5); p.do = t + 4200 + 3800 * hash(p.poc, b.y, 6); } } return; }
      if (p.st === 'prace' && t > p.do) { var s1 = stanoviste(m); p.do = t + 6500 + 5000 * hash(++p.poc, b.y, 8); if (s1.length > 1) { var q = s1[(p.poc * 3 + (p.ph | 0)) % s1.length]; if (!m.parta.some(function (r) { return r !== p && r.misto === q || r !== p && Math.abs(r.misto[0] - q[0]) + Math.abs(r.misto[1] - q[1]) < 0.3; })) { p.misto = q; p.cil = [q[0], q[1]]; p.st = 'prechod'; } } }
      if (p.st === 'prechod') { if (jdi(p, 0.7, dt)) { p.st = 'prace'; p.s = p.misto[2]; } }
    }

    /* ---------- prach a třísky ---------- */
    function prach(m, x, y, z, n, t, sila) { var X = (x - y) * K, Y = (x + y) * L - z; for (var i = 0; i < n; i++) { if (m.prach.length > 46) m.prach.shift(); var a = Math.random() * 6.28, v = (6 + Math.random() * 12) * (sila || 1); m.prach.push({ X: X, Y: Y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * 0.5 - 5, t: t, d: 480 + Math.random() * 420, r: (2.2 + Math.random() * 3) * (sila || 1), k: 0 }); } }
    function trisky(m, X, Y, t) { for (var i = 0; i < 3; i++) { if (m.prach.length > 46) m.prach.shift(); m.prach.push({ X: X, Y: Y, vx: (Math.random() - 0.5) * 46, vy: -18 - Math.random() * 22, t: t, d: 340, r: 0.9, k: 1 + (i & 1) }); } }
    var oblak = null;
    function obl() { if (oblak) return oblak; oblak = h.platno(192, 64); var g = oblak.getContext('2d'), j, i; for (j = 0; j < 3; j++) for (i = 0; i < 9; i++) { var a = i * 0.7 + j, d = i ? 11 * hash(i, j, 91) + 5 : 0, X = 32 + j * 64 + Math.cos(a) * d, Y = 32 + Math.sin(a) * d * 0.8, R = 11 + 8 * hash(i, j, 92), q = g.createRadialGradient(X - 2, Y - 4, 1, X, Y, R), s = i & 1 ? '236,224,198' : '214,196,164'; q.addColorStop(0, 'rgba(' + s + ',.55)'); q.addColorStop(0.55, 'rgba(' + s + ',.3)'); q.addColorStop(1, 'rgba(' + s + ',0)'); g.fillStyle = q; g.fillRect(X - R, Y - R, R * 2, R * 2); } return oblak; }
    function listi(m, x, y, z, n, t) { var X = (x - y) * K, Y = (x + y) * L - z; for (var i = 0; i < n; i++) { if (m.prach.length > 46) m.prach.shift(); m.prach.push({ X: X + (Math.random() - 0.5) * 40, Y: Y - Math.random() * 26, vx: (Math.random() - 0.5) * 34, vy: 8 + Math.random() * 14, t: t + Math.random() * 300, d: 1100 + Math.random() * 700, r: 1.5 + Math.random(), k: 3 + (i % 3) }); } }
    function kresliPrach(c, m, t) {
      for (var i = m.prach.length - 1; i >= 0; i--) {
        var q = m.prach[i], u = (t - q.t) / q.d; if (u >= 1) { m.prach.splice(i, 1); continue; } if (u < 0) continue; var s = (t - q.t) / 1000, X = q.X + q.vx * (q.k ? s : 1 - Math.pow(1 - u, 2)), Y = q.Y + (q.k ? q.vy * s + 90 * s * s : q.vy * u * 1.6);
        if (q.k > 2) { c.globalAlpha = Math.min(1, u * 8) * (1 - u * u * u); c.fillStyle = ['#7fa845', '#a9bf52', '#5f8a3c'][q.k - 3]; c.save(); c.translate(q.X + q.vx * u + Math.sin(u * 9 + q.r * 5) * 5, q.Y + q.vy * s); c.rotate(u * 7 + q.r); c.beginPath(); c.ellipse(0, 0, q.r * 1.5, q.r * 0.7, 0, 0, 7); c.fill(); c.restore(); }
        else if (q.k) { c.globalAlpha = 1 - u * u; c.fillStyle = q.k === 1 ? '#e2bd84' : '#fff0b8'; c.fillRect(X - q.r, Y - q.r * 0.6, q.r * 2, q.r * 1.2); }
        else { var R = q.r * (2.2 + u * 3.4), jj = (q.r * 97 | 0) % 3; c.globalAlpha = 0.9 * (1 - u) * Math.min(1, u * 6); c.drawImage(obl(), jj * 64, 0, 64, 64, X - R, Y - R * 0.86, R * 2, R * 1.72); }
      } c.globalAlpha = 1;
    }

    /* ---------- dům po kusech ---------- */
    // obrázek bez stínu do vlastního plátna; stín zvlášť (kusy by ho jinak nesly vzduchem)
    function rozloz(z, zr, r) {
      var w = Math.ceil(z.w / z.m * r), v = Math.ceil(z.h / z.m * r), a = h.platno(w, v), b = h.platno(w / r, v / r), g = a.getContext('2d', { willReadFrequently: true }), I, J, d, e, i;
      if (zr) { g.translate(w, 0); g.scale(-1, 1); } g.imageSmoothingQuality = 'high'; g.drawImage(z.img, z.x, z.y, z.w, z.h, 0, 0, w, v); g.setTransform(1, 0, 0, 1, 0, 0);
      try { I = g.getImageData(0, 0, w, v); } catch (_) { return null; } J = g.createImageData(w, v); d = I.data; e = J.data;
      for (i = 0; i < d.length; i += 4) if (d[i + 3] && d[i + 3] < 205 && d[i] < 70 && d[i + 1] < 70 && d[i + 2] < 70) { e[i] = d[i]; e[i + 1] = d[i + 1]; e[i + 2] = d[i + 2]; e[i + 3] = d[i + 3]; d[i + 3] = 0; }
      g.putImageData(J, 0, 0); b.getContext('2d').drawImage(a, 0, 0, b.width, b.height); g.putImageData(I, 0, 0);   // stín stačí hrubý
      return { a: a, s: b, r: r, dx: zr ? (z.kx - z.w) / z.m : -z.kx / z.m, dy: -z.ky / z.m, w: w / r, v: v / r };
    }
    function priprav(m, r) {
      var b = m.b, q = h.obrazek(b, r > 2); if (!q || q.z.nahr) return null; var kl = q.id + '|' + r + '|' + (q.zr ? 1 : 0); if (m.kl === kl) return m.dum ? m : null;
      m.kl = kl; m.dum = rozloz(q.z, q.zr, r); if (!m.dum) return null; m.hruba = null; m.slozeno = -1;
      if (!ROSTE[b.t] && velka(b) >= 4 && h.doba() > 1) { var sq = h.sit(b); if (sq && !sq.z.nahr) { m.hruba = rozloz(sq.z, sq.zr, r); if (m.hruba) { m.hruba.dx += (sq.px - sq.py) * K; m.hruba.dy += (sq.px + sq.py) * L; } } else if (sq === null) m.kl = ''; }
      m.kusy = kusy(m, m.dum); m.kusyH = m.hruba ? kusy(m, m.hruba) : null; return m;
    }
    // řady cihel skloněné podle stěn, odspodu nahoru, trochu na přeskáčku
    function kusy(m, D) {
      var b = m.b, Fx = (b.w - b.h) * K, Fy = (b.w + b.h) * L, v = Fy - D.dy, n1 = velka(b), H = n1 < 2 ? mez(v / 6, 8, 15) : mez(v / 11, 13, 26), W = n1 < 2 ? 22 : 34, o = [], g = D.a.getContext('2d'), d = null, x0 = Math.floor((D.dx - Fx) / W) - 1, x1 = Math.ceil((D.dx + D.w - Fx) / W) + 1, R, i;
      try { d = g.getImageData(0, 0, D.a.width, D.a.height).data; } catch (_) { return []; }
      function plno(X, Y) { X = Math.round((X - D.dx) * D.r); Y = Math.round((Y - D.dy) * D.r); return X >= 0 && Y >= 0 && X < D.a.width && Y < D.a.height && d[(Y * D.a.width + X) * 4 + 3] > 30; }
      for (R = -3; R < 60; R++) { var je = 0; for (i = x0; i <= x1; i++) {
        var a = Fx + (i + (R & 1 ? 0.5 : 0)) * W, e = a + W, ya = Fy - Math.abs(a - Fx) * 0.5, ye = Fy - Math.abs(e - Fx) * 0.5, y0 = -R * H, k = [a, ya + y0, e, ye + y0, e, ye + y0 - H, a, ya + y0 - H], st = a < Fx && e > Fx, je1 = false, sx, sy;
        for (sx = 0.1; sx < 1 && !je1; sx += 0.2) for (sy = 0.1; sy < 1 && !je1; sy += 0.2) { var Xx = a + W * sx; je1 = plno(Xx, Fy - Math.abs(Xx - Fx) * 0.5 + y0 - H * sy); }
        if (!je1) continue; je = 1; o.push({ k: k, st: st ? Fx : null, F: Fy + y0, H: H, R: R, i: i, X: (a + e) / 2, Y: (ya + ye) / 2 + y0, p: R + hash(b.x * 7 + i, b.y * 5 + R, 71) * 1.9 + Math.abs(a + W / 2 - Fx) / W * 0.12 }); } if (R > 2 && !je) break; }
      o.sort(function (p, q) { return p.p - q.p; }); return o;
    }
    function orez(c, q) { var k = q.k; c.moveTo(k[0] - 0.4, k[1] + 0.4); if (q.st != null) c.lineTo(q.st, q.F + 0.4); c.lineTo(k[2] + 0.4, k[3] + 0.4); c.lineTo(k[4] + 0.4, k[5] - 0.4); if (q.st != null) c.lineTo(q.st, q.F - q.H - 0.4); c.lineTo(k[6] - 0.4, k[7] - 0.4); c.closePath(); }
    function kusDo(c, D, q) { c.save(); c.beginPath(); orez(c, q); c.clip(); c.drawImage(D.a, D.dx, D.dy, D.w, D.v); c.restore(); }
    // co už stojí, je v jednom plátně; přemaluje se, jen když přibude kus
    function slozeno(m, nh, nd) {
      var kl = nh * 1000 + nd, D = m.dum, H = m.hruba; if (m.slozeno === kl && m.pl) return m.pl;
      var x0 = Math.min(D.dx, H ? H.dx : 1e9), y0 = Math.min(D.dy, H ? H.dy : 1e9), x1 = Math.max(D.dx + D.w, H ? H.dx + H.w : -1e9), y1 = Math.max(D.dy + D.v, H ? H.dy + H.v : -1e9), r = D.r; if (!m.pl) m.pl = h.platno(Math.ceil((x1 - x0) * r), Math.ceil((y1 - y0) * r)); else { var w = Math.ceil((x1 - x0) * r), v = Math.ceil((y1 - y0) * r); if (m.pl.width !== w || m.pl.height !== v) { m.pl.width = w; m.pl.height = v; } }
      m.pl.x0 = x0; m.pl.y0 = y0; m.pl.w = (x1 - x0); m.pl.v = (y1 - y0); var g = m.pl.getContext('2d'), i, j; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, m.pl.width, m.pl.height); g.setTransform(r, 0, 0, r, -x0 * r, -y0 * r);
      if (H && nh > 0) { g.save(); g.beginPath(); for (i = 0; i < nh; i++) orez(g, m.kusyH[i]); g.clip(); g.drawImage(H.a, H.dx, H.dy, H.w, H.v); g.restore(); if (nd > 0) { g.globalCompositeOperation = 'destination-out'; g.beginPath(); for (j = 0; j < nd; j++) orez(g, m.kusy[j]); g.fill(); g.globalCompositeOperation = 'source-over'; } }
      if (nd > 0) { g.save(); g.beginPath(); for (i = 0; i < nd; i++) orez(g, m.kusy[i]); g.clip(); g.drawImage(D.a, D.dx, D.dy, D.w, D.v); g.restore(); } m.slozeno = kl; return m.pl;
    }

    /* ---------- lešení, vytyčení, materiál ---------- */
    function Bo(x, y, v) { return [(x - y) * K, (x + y) * L - (v || 0)]; }
    function tyc(c, a, b, s, w) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); }
    function plocha(c, p, s) { c.fillStyle = s; c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]); c.closePath(); c.fill(); }
    var PATRO = 29.4, dily = {};      // hotová pole lešení (1 dlaždice × 1 patro); stín nese jen to spodní
    function dil(id, o) { var kl = id + (o ? 1 : 0), d = dily[kl]; if (d) return d; var q = h.dil(id, o); return q ? dily[kl] = rozloz(q.z, q.zr, 3) : null; }
    function rozmerLes(m) { var b = m.b, D = m.dum, v = D ? Math.max(30, (b.w + b.h) * L - D.dy - (b.w + b.h) * L * 0.55) : 60; return { pat: h.doba() < 2 ? 1 : mez(Math.round(v / 44), 1, 4), k: PATRO }; }
    function radky(n) { return n < 3 ? [0] : n < 4 ? [0, 1] : n < 5 ? [0, 1, 3] : [0, 1, 3, 4]; }
    function leseni(c, m, hot, pad) { // hot = kolik pater stojí (zlomek = právě přibývá), pad = vteřiny od začátku pádu
      if (hot <= 0) return; var b = m.b, r = [], j = 0, i; radky(b.h).forEach(function (q) { r.push([b.x + b.w - 1, b.y + q, 1, 0]); }); radky(b.w).forEach(function (q) { r.push([b.x + q, b.y + b.h - 1, 0, q === 0 ? 1 : 0]); });
      for (var q = 0; q < r.length; q++) { var a = r[q], X = (a[0] - a[1]) * K, Y = (a[0] + a[1]) * L, sl = hot - (r.length > 1 ? q / r.length * 0.5 : 0);
        for (i = 0; i < Math.ceil(sl - 0.001); i++) { var D = dil(a[3] ? 'leseni_zebrik' : 'leseni_pole', !!a[2]); if (!D) continue; var f = mez((sl - i) * 5, 0, 1), dy = -i * PATRO, bx = X + (a[2] ? 30 : -30), by = Y + 40;
          c.save(); if (pad) { var u = Math.max(0, pad - 0.05 - (j++ % 5) * 0.05 - (3 - Math.min(3, i)) * 0.05) / 0.62, g = u * u; if (u >= 1.35) { c.restore(); continue; } c.globalAlpha = u > 1 ? 1 - (u - 1) / 0.35 : 1; c.translate(bx, by); c.rotate((a[2] ? 1 : -1) * Math.min(1.45, g * 1.5)); c.translate(-bx, -by); }
          else if (f < 1) { c.globalAlpha = f; dy -= (1 - f) * (1 - f) * 26; }
          if (!i) c.drawImage(D.s, X + D.dx, Y + D.dy, D.w, D.v); c.drawImage(D.a, X + D.dx, Y + D.dy + dy, D.w, D.v); c.restore(); } }
    }
    function hlina(m) { // jednou se nakreslí a pak už jen přikládá
      if (m.hl) return m.hl; var b = m.b, r = 2, W = (b.w + b.h) * K + 12, V = (b.w + b.h) * L + 12, a = h.platno(W * r, V * r), g = a.getContext('2d'), i, n, X0 = b.h * K + 6, Y0 = 6, bod = [], stran = [[b.x, b.y, 1, 0, b.w], [b.x + b.w, b.y, 0, 1, b.h], [b.x + b.w, b.y + b.h, -1, 0, b.w], [b.x, b.y + b.h, 0, -1, b.h]];
      g.setTransform(r, 0, 0, r, X0 * r, Y0 * r); stran.forEach(function (q, k) { n = q[4] * 7; for (i = 0; i < n; i++) { var u = i / n * q[4], o = 0.03 + 0.09 * hash(i, k, b.x + b.y * 7); bod.push([(q[0] - b.x + q[2] * u - q[3] * o) - (q[1] - b.y + q[3] * u + q[2] * o), (q[0] - b.x + q[2] * u - q[3] * o) + (q[1] - b.y + q[3] * u + q[2] * o)]); } });
      function cesta(k) { g.beginPath(); for (i = 0; i <= bod.length; i++) { var p = bod[i % bod.length], q = bod[(i + 1) % bod.length], X = (p[0] + q[0]) / 2 * K, Y = (p[1] + q[1]) / 2 * L; if (!i) g.moveTo(X, Y + k); else g.quadraticCurveTo(p[0] * K, p[1] * L + k, X, Y + k); } g.closePath(); }
      cesta(0); g.fillStyle = '#8d6d45'; g.fill(); g.save(); cesta(1.6); g.clip(); g.fillStyle = '#a5845a'; g.fillRect(-X0, -Y0, W, V); n = velka(b);
      for (i = 0; i < n * 70; i++) { var x = b.w * hash(i, b.x, 41), y = b.h * hash(i, b.y, 42), X = (x - y) * K, Y = (x + y) * L, v = hash(i, 3, 43), R = 1 + v * v * 7; g.globalAlpha = 0.10 + 0.22 * hash(i, 4, 44); g.fillStyle = ['#7d5e3a', '#c2a06f', '#94734a', '#b8976a'][i & 3]; g.beginPath(); g.ellipse(X, Y, R, R * 0.48, 0, 0, 7); g.fill(); }
      for (i = 0; i < n * 9; i++) { x = b.w * hash(i, b.x, 51); y = b.h * hash(i, b.y, 52); X = (x - y) * K; Y = (x + y) * L; R = 0.8 + 1.3 * hash(i, 5, 53); g.globalAlpha = 0.35; g.fillStyle = '#5c452b'; g.beginPath(); g.ellipse(X + 0.7, Y + 0.6, R, R * 0.6, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.fillStyle = i & 1 ? '#cdb894' : '#b7a180'; g.beginPath(); g.ellipse(X, Y, R, R * 0.62, 0, 0, 7); g.fill(); } g.restore();
      a.X0 = X0; a.Y0 = Y0; a.W = W; a.V = V; return m.hl = a;
    }
    function zaklad(c, m, u, po) { // hlína a provázek na kolících
      var b = m.b, o = 0.02, p = [Bo(b.x + o, b.y + o), Bo(b.x + b.w - o, b.y + o), Bo(b.x + b.w - o, b.y + b.h - o), Bo(b.x + o, b.y + b.h - o)], sx = (p[0][0] + p[2][0]) / 2, sy = (p[0][1] + p[2][1]) / 2, k = hladce(u * 1.6), i, q, H = hlina(m), pr = 1 - hladce((po - 0.42) / 0.1);
      c.save(); c.globalAlpha = k * (1 - hladce((po - 0.72) / 0.25)); c.translate(sx, sy); c.scale(0.4 + 0.6 * k, 0.4 + 0.6 * k); c.translate(-sx, -sy); c.drawImage(H, p[0][0] - H.X0, (b.x + b.y) * L - H.Y0, H.W, H.V); c.restore();
      if (velka(b) < 2 || pr <= 0) return; c.globalAlpha = pr; c.lineCap = 'round'; for (i = 0; i < 4; i++) { var kk = hladce(u * 4 - i * 0.5); if (kk <= 0) continue; q = p[i]; tyc(c, [q[0], q[1] - 12 - 9 * (1 - kk)], [q[0], q[1] - 9 * (1 - kk)], '#c79a5f', 2.4); var n = p[(i + 1) % 4], kn = hladce(u * 4 - 0.8 - i * 0.5); if (kn > 0) tyc(c, [q[0], q[1] - 10], [q[0] + (n[0] - q[0]) * kn, q[1] - 10 + (n[1] - q[1]) * kn], '#d9604a', 0.9); } c.globalAlpha = 1; c.lineCap = 'butt';
    }
    function material(c, m, po) { // prkna a cihly u hromady, ubývají
      if (!m.parta || velka(m.b) < 4 || ROSTE[m.b.t]) return; var q = m.hr === undefined ? m.hr = hromada(m) : m.hr; if (!q) return; var a = Bo(q[0], q[1]), n = Math.max(1, Math.ceil(5 * (1 - po))), i, k = hladce(po * 25 + (m.nova ? 0 : 1)), Y = a[1] - 14 * (1 - k); c.globalAlpha = k; c.fillStyle = 'rgba(28,40,24,.22)'; c.beginPath(); c.ellipse(a[0] + 5, a[1] + 1, 19, 7, 0, 0, 7); c.fill();
      for (i = 0; i < n; i++) { var y = Y - i * 3.4, e = i & 1 ? 2 : -1; plocha(c, [[a[0] - 17 + e, y - 4], [a[0] + 7 + e, y + 8], [a[0] + 7 + e, y + 5], [a[0] - 17 + e, y - 7]], '#c08f52'); plocha(c, [[a[0] + 7 + e, y + 8], [a[0] + 17 + e, y + 3], [a[0] + 17 + e, y], [a[0] + 7 + e, y + 5]], '#9c7340'); plocha(c, [[a[0] - 17 + e, y - 7], [a[0] + 7 + e, y + 5], [a[0] + 17 + e, y], [a[0] - 7 + e, y - 12]], i & 1 ? '#e3c08a' : '#d9b276'); tyc(c, [a[0] - 12 + e, y - 9.5], [a[0] + 12 + e, y + 2.5], 'rgba(120,84,44,.35)', 0.7); } c.globalAlpha = 1;
    }

    /* ---------- člověk z party ---------- */
    function clovek(c, p, X, Y, t, v) {
      var PO = M.postavy; if (!p.V) p.V = kdo(p.m, 0); if (!p.V || !PO.pripraveno()) return; var V = p.V, sn = 0, s = p.s, dy = 0, st = p.st, kr = PO.krok(V) || 0.05, tt = t + p.ph, sm = V.telo;
      function ma(a) { return PO.pocet(V, a); }
      function chuze(a, k) { var n = Math.floor(p.dr / (kr * k)) % 6; return ma(a) ? a + (a === 'nese' ? n + 1 : n) : 1 + n; }
      if (st === 'bezi') { sn = t < p.od ? 0 : chuze('bezi', 1.75); } else if (st === 'odchod') sn = chuze('bezi', 1.7);
      else if (st === 'pro' || st === 'prechod' || p.jde) sn = 1 + Math.floor(p.dr / kr) % 6; else if (st === 'nese') sn = ma('prkno') ? chuze('prkno', 1) : chuze('nese', 1);
      else if (st === 'jasa') { var fj = PO.faze(V, 'jasa', tt); sn = 'jasa' + (fj >= 0 ? fj : (tt / 230 | 0) % 2); dy = -Math.abs(Math.sin(tt * 0.0062)) * 5; s &= 1; }
      else {
        var pr = (st === 'zveda' || st === 'sklada') && ma('drep') ? 'drep' : st === 'nahore' || st === 'sklada' ? 'tluce' : p.misto[3], f; if (pr === 'tluce' && !ma('tluce')) pr = 'busi'; if (pr === 'kope' && !ma('kope')) pr = 'zameta'; f = PO.faze(V, pr, tt); if (f < 0) f = (tt / 230 | 0) % Math.max(1, ma(pr)); sn = ma(pr) ? pr + f : 0;
        if (pr !== 'tluce') s = s > 1 ? s - 2 : s; if (v.zive && f === 4 && p.ran !== 4) { if (pr === 'tluce' || pr === 'busi') udera(p, X, Y, t); else if (pr === 'kope') prach(p.m, p.x + DX[s] * 0.3, p.y + DY[s] * 0.3, 0, 3, t, 0.7); } p.ran = f;
      }
      if (p.a < 1) c.globalAlpha = p.a; PO.kresli(c, V, s, sn, X, Y + dy, { hd: v.hd, m: v.m, mrk: tt % 3900 < 120 }); if (p.a < 1) c.globalAlpha = 1;
    }
    function udera(p, X, Y, t) { var a = DX[p.s] * 0.28, b = DY[p.s] * 0.28, x = X + (a - b) * K, y = Y + (a + b) * L - 25; trisky(p.m, x, y, t); if (Math.random() < 0.5) { p.m.prach.push({ X: x, Y: y + 3, vx: 0, vy: -4, t: t, d: 420, r: 2, k: 0 }); } }

    /* ---------- jedna stavba ---------- */
    function kresli(c, b, po, t, v) { // v: hd, m (měřítko plátna), zive (false = jen do paměti)
      var m = misto(b, t), X = (b.x - b.y) * K, Y = (b.x + b.y) * L, u, i, k; m.b = b; m.vid = t;
      if (po < 0.99) zaklad(c, m, m.nova ? Math.max(mez(po / 0.1, 0, 1), mez((t - m.t0) / 1500, 0, 1)) : 1, po);
      var q0 = h.obrazek(b), r = velka(b) > 6 ? 2 : v.r || 2; if (!priprav(m, r)) { if (q0) { c.globalAlpha = 0.3 + 0.7 * po; h.sprite(c, q0.z, X, Y, q0.zr); c.globalAlpha = 1; } return; }
      var D = m.dum;
      if (ROSTE[b.t]) { // ze země: vyraší, zhoupne se
        u = hladce((po - 0.08) / 0.9); var sc = 0.12 + 0.88 * u, yy = Y + (b.w + b.h) * L * 0.5, ho = h.klid ? 0 : Math.sin(t * 0.004 + b.x) * 0.02 * (1 - u); c.save(); c.translate(X + (b.w - b.h) * K / 2, yy); c.transform(sc, 0, ho, sc, 0, 0); c.translate(-X - (b.w - b.h) * K / 2, -yy); c.globalAlpha = Math.min(1, u * 5); c.translate(X, Y); c.drawImage(D.s, D.dx, D.dy, D.w, D.v); c.drawImage(D.a, D.dx, D.dy, D.w, D.v); c.restore(); kresliPrach(c, m, t); return; }
      var H = m.kusyH, zd = H ? 0.50 : 0.10, Nd = m.kusy.length, Nh = H ? H.length : 0, fh = H ? mez((po - 0.08) / 0.40, 0, 1) * Nh : 0, fd = mez((po - zd) / (0.965 - zd), 0, 1) * Nd, nh = Math.floor(fh), nd = Math.floor(fd);
      if (m.nh === undefined) { m.nh = nh; m.nd = nd; }
      if (v.zive !== false) { // nové kusy se spustí shora
        while (m.nh < nh) { m.leti.push({ q: H[m.nh], D: m.hruba, h: 1, t: t + m.leti.length * 60 }); m.nh++; if (m.leti.length > 9) { m.leti.length = 0; m.nh = nh; } }
        while (m.nd < nd) { m.leti.push({ q: m.kusy[m.nd], D: D, h: 0, t: t + m.leti.length * 60 }); m.nd++; if (m.leti.length > 9) { m.leti.length = 0; m.nd = nd; } }
      }
      var lh = 0, ld = 0; for (i = 0; i < m.leti.length; i++) if (m.leti[i].h) lh++; else ld++; c.save(); c.translate(X, Y);
      if (H && nh) { c.globalAlpha = mez(nh / Nh, 0, 1) * mez(1 - nd / Nd * 1.2, 0, 1); c.drawImage(m.hruba.s, m.hruba.dx, m.hruba.dy, m.hruba.w, m.hruba.v); } if (nd) { c.globalAlpha = nd / Nd; c.drawImage(D.s, D.dx, D.dy, D.w, D.v); } c.globalAlpha = 1;
      var pl = slozeno(m, Math.max(0, m.nh - lh), Math.max(0, m.nd - ld)); c.drawImage(pl, pl.x0, pl.y0, pl.w, pl.v);
      for (i = 0; i < m.leti.length; i++) { var l = m.leti[i]; u = (t - l.t) / 430; if (u < 0) continue; if (u >= 1) { m.leti.splice(i--, 1); continue; }
        k = u < 0.55 ? -30 * (1 - Math.pow(u / 0.55, 2)) : u < 0.8 ? -4 * Math.sin((u - 0.55) / 0.25 * 3.14) : 0; if (u >= 0.55 && !l.d) { l.d = 1; var wx = X + l.q.X, wy = Y + l.q.Y; for (var j = 0; j < 4; j++) { if (m.prach.length > 46) m.prach.shift(); m.prach.push({ X: wx + (Math.random() - 0.5) * 26, Y: wy - 2, vx: (Math.random() - 0.5) * 26, vy: -5 - Math.random() * 6, t: t, d: 420 + Math.random() * 300, r: 2 + Math.random() * 2.4, k: 0 }); } }
        c.save(); c.globalAlpha = Math.min(1, u * 5); c.translate(0, k); kusDo(c, l.D, l.q); c.restore(); }
      c.restore();
      if (lesenaDraha(m)) { var z = rozmerLes(m), hot = h.doba() > 1 && H ? mez((po - 0.40) / 0.2, 0, 1) * z.pat : mez((po - 0.22) / 0.2, 0, 1) * z.pat; m.hot = hot; leseni(c, m, hot, 0); }
      material(c, m, po); naLeseni(c, m, t, v); kresliPrach(c, m, t);
    }
    function naLeseni(c, m, t, v) {
      if (!m.parta || v.zive === false) return; var z = rozmerLes(m), b = m.b; for (var i = 0; i < m.parta.length; i++) { var p = m.parta[i]; if (p.role !== 'leseni' || p.st !== 'nahore' && !(p.st === 'jasa' && m.konec)) continue; var pa = m.konec ? 0 : Math.min(z.pat, Math.floor((m.hot || 0) + 0.02)); p.v = p.v == null ? pa * z.k : Math.abs(pa * z.k - p.v) < 0.6 ? pa * z.k : p.v + (pa * z.k - p.v) * 0.12; var sir = Math.min(b.w, b.w < 3 ? 1 : 2), q = Bo(b.x + 0.14 + (sir - 0.28) * p.u, b.y + b.h + (pa ? -0.19 : 0.17), p.v); clovek(c, p, q[0], q[1], t, v); }
    }
    function misto(b, t) {
      var m = mista.get(b.id); if (m) return m; m = { b: b, t0: t, prach: [], leti: [], slozeno: -1, nova: !prvni }; mista.set(b.id, m); return m;
    }
    // po uložení města: nové stavby, dokončené stavby
    function nastav(budovy, t) {
      var je = new Set(); budovy.forEach(function (b) {
        if (b.hotovo && !b.vylepsuje) { var m = mista.get(b.id); if (m) { je.add(b.id); m.b = b; if (!m.konec && m.bylo && !h.klid) dokonci(m, t); else if (!m.konec) je.delete(b.id); } return; }
        je.add(b.id); var n = misto(b, t); n.b = b; n.bylo = !b.vylepsuje; if (b.stav === 'sbirka') { n.parta = null; return; } if (!n.parta && !h.klid && mista.size < 14) parta(n, !prvni, t);
      });
      mista.forEach(function (m, id) { if (!je.has(id)) { zahod(m); mista.delete(id); } }); prvni = false;
    }
    function zahod(m) { if (m.pl) m.pl.width = 0; if (m.hl) { m.hl.width = 0; m.hl = null; } ['dum', 'hruba'].forEach(function (k) { if (m[k]) { m[k].a.width = m[k].s.width = 0; m[k] = null; } }); m.pl = null; m.kl = ''; }
    function dokonci(m, t) { m.konec = t; m.leti.length = 0; (m.parta || []).forEach(function (p, i) { p.st = 'jasa'; p.do = t + 3000 + i * 260; p.s = i & 1; p.a = 1; if (p.x > m.b.x && p.x < m.b.x + m.b.w && p.y > m.b.y && p.y < m.b.y + m.b.h) p.y = m.b.y + m.b.h + 0.24; if (p.role === 'leseni') { p.role = 'zem'; p.x = m.b.x + p.u; p.y = m.b.y + m.b.h + 0.24; } p.misto = p.misto || [p.x, p.y, 0, 'tluce']; }); var b = m.b, i, mal = velka(b) < 2; if (ROSTE[b.t]) { for (i = 0; i < velka(b) * 2 + 1; i++) listi(m, b.x + b.w * Math.random(), b.y + b.h * Math.random(), /lipa|briza|smrk|jablon/.test(b.t) ? 45 : 8, 4, t); return; } for (i = 0; i < (mal ? 5 : 14); i++) prach(m, b.x + b.w * Math.random(), b.y + b.h + 0.1, 0, 1, t + (mal ? 0 : 330), mal ? 1.2 : 1.9); for (i = 0; i < (mal ? 4 : 12); i++) prach(m, b.x + b.w + 0.1, b.y + b.h * Math.random(), 0, 1, t + (mal ? 0 : 330), mal ? 1.2 : 1.9); }
    // padající lešení přes hotový dům; vrací true, dokud se něco děje
    function dohra(c, b, t) { var m = mista.get(b.id); if (!m || !m.konec) return false; var u = (t - m.konec) / 1000; if (u < 1.1 && lesenaDraha(m)) { if (!m.dum) { var q = h.obrazek(b); if (q) m.dum = { dy: -q.z.ky / q.z.m, pom: 1 }; } leseni(c, m, rozmerLes(m).pat, Math.max(0.0001, u)); if (m.dum && m.dum.pom) m.dum = null; } kresliPrach(c, m, t); return u < 1.6; }
    function vylepsuje(c, b, t, v) { var m = misto(b, t); if (lesenaDraha(m)) { var q = h.obrazek(b), D = m.dum; if (q && !D) m.dum = { dy: -q.z.ky / q.z.m }; leseni(c, m, Math.max(1, rozmerLes(m).pat - 1), 0); m.dum = D; } kresliPrach(c, m, t); }
    function krok(dt, t) { mista.forEach(function (m, id) { if (!m.parta) return; var ziv = 0; for (var i = 0; i < m.parta.length; i++) { krokPrace(m.parta[i], t, dt); if (m.parta[i].a > 0 || m.parta[i].st === 'bezi') ziv = 1; } if (m.konec && !ziv && t - m.konec > 2000) { zahod(m); mista.delete(id); } }); }
    var sez = []; function zive() { sez.length = 0; mista.forEach(function (m) { if (m.parta) m.parta.forEach(function (p) { if (p.a > 0.02 && p.st !== 'nahore') sez.push(p); }); }); return sez; }
    function deje() { var d = false; mista.forEach(function (m) { if (m.konec && performance.now() - m.konec < 1700) d = true; }); return d; }
    function uklid() { mista.forEach(zahod); }
    return { nastav: nastav, krok: krok, zive: zive, kresli: kresli, vylepsuje: vylepsuje, dohra: dohra, deje: deje, uklid: uklid, clovek: function (c, p, t, v) { clovek(c, p, (p.x - p.y) * K, (p.x + p.y) * L, t, v); }, vrch: function (b) { var m = mista.get(b.id); return m && m.dum && m.dum.w ? m.dum.dy : null; }, _mista: mista };
  };
})();
;
/* 50_ui.js */
/* 50_ui.js — ovládání Městečka: lišty, listy, stavění, cesty, karty, radnice, průvodce. Rozhraní popisuje UI.md.
   Mesto.ui(koren, ctx) → {obnov(S), hlaska(text), zavri(), stop()}
   Vše se skládá jako řetězec a do stránky se jen dorovnají rozdíly (morf), takže obnov() 2× za sekundu nic nezavře, neposune ani nesebere psaní. */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  var ik = function (id, v, t) { return M.ikona(id, v, t); };

  /* ───── text ───── */
  var NB = '\u00a0';
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  // jednopísmenné předložky nenechávat na konci řádku
  function tx(s) { return esc(s).replace(/(^|[\s(„])([ksvzouaiKSVZOUAI]) (?=\S)/g, '$1$2' + NB).replace(/(\d) (?=(Kč|min|h|s|lid|míst)\b)/g, '$1' + NB); }
  function cis(n) { n = Math.round(n || 0); var z = n < 0 ? '−' : ''; return z + String(Math.abs(n)).replace(/\B(?=(\d{3})+$)/g, NB); }
  function kc(n) { return cis(n) + NB + 'Kč'; }
  function pl(n, a, b, c) { return n === 1 ? a : n >= 2 && n <= 4 ? b : c; }
  function doba(s) {
    s = Math.max(0, Math.ceil(s));
    if (s < 60) return s + NB + 's';
    var m = Math.floor(s / 60);
    if (s < 600) return m + NB + 'min' + (s % 60 ? ' ' + s % 60 + NB + 's' : '');
    if (s < 3600) return Math.round(s / 60) + NB + 'min';
    if (s >= 172800) { var dn = Math.round(s / 86400); return dn + NB + pl(dn, 'den', 'dny', 'dní'); }
    var h = Math.floor(s / 3600); m = Math.round(s % 3600 / 60); if (m === 60) { h++; m = 0; }
    return h + NB + 'h' + (m ? ' ' + m + NB + 'min' : '');
  }
  // na kartičku: jedno číslo
  function dobaK(s) { return s < 600 ? doba(s) : s < 7200 ? Math.round(s / 60) + NB + 'min' : String(Math.round(s / 1800) / 2).replace('.', ',') + NB + 'h'; }
  function kdy(at, now) {
    var s = (now - at) / 1000;
    if (s < 90) return 'před chvilkou';
    if (s < 3570) return 'před ' + Math.round(s / 60) + NB + 'min';
    var d = new Date(at), n = new Date(now), den = Math.round((new Date(n.getFullYear(), n.getMonth(), n.getDate()) - new Date(d.getFullYear(), d.getMonth(), d.getDate())) / 864e5);
    var c = d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2);
    return den === 0 ? 'dnes v' + NB + c : den === 1 ? 'včera v' + NB + c : d.getDate() + '.' + NB + (d.getMonth() + 1) + '. v' + NB + c;
  }
  var LIDE = {
    teri: { j: 'Teri', c4: 'Teri', c3: 'Teri', c7: 's Teri', b: '#BE4668' },
    miki: { j: 'Miki', c4: 'Mikiho', c3: 'Mikimu', c7: 's Mikim', b: '#3F6C8F' }
  };
  function mk(n) { return '<span class="m-kc">' + ik('koruna', 18) + cis(n) + '</span>'; }
  function oblicej(n) { var i = n >= 80 ? 5 : n >= 60 ? 4 : n >= 42 ? 3 : n >= 25 ? 2 : 1; return i; }
  var NALADA = ['', 'Lidé bručí', 'Něco jim chybí', 'Dá se tu žít', 'Lidem se tu líbí', 'Lidé jsou nadšení'];
  function smajl(n, v) { var i = oblicej(n); return ik('n' + i, v || 20, 'm-n' + i); }
  function hv(u) { var s = ''; for (var i = 1; i <= 3; i++) s += ik('hvezda', 17, i <= u ? '' : 'pr'); return '<span class="m-hv" role="img" aria-label="Úroveň ' + u + ' ze 3">' + s + '</span>'; }

  /* ───── dorovnání DOM ───── */
  function kl(n) { return n.nodeType === 1 ? n.getAttribute('data-k') || '' : ''; }
  function stejne(a, b) { return a.nodeType === b.nodeType && a.nodeName === b.nodeName && kl(a) === kl(b); }
  function uprav(a, b) {
    if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
    if (a.isEqualNode(b)) return;
    var i, at, x = b.attributes, y = a.attributes;
    for (i = 0; i < x.length; i++) { at = x[i]; if (a.nodeName === 'INPUT' && at.name === 'value') continue; if (a.getAttribute(at.name) !== at.value) a.setAttribute(at.name, at.value); }
    for (i = y.length - 1; i >= 0; i--) if (!b.hasAttribute(y[i].name)) a.removeAttribute(y[i].name);
    if (a.hasAttribute('data-obr')) { if (a._obr !== a.getAttribute('data-obr') || a._nal !== a.getAttribute('data-n')) a._obr = null; a._nal = a.getAttribute('data-n'); return; }
    morf(a, b);
  }
  function morf(a, b) {
    var na = a.firstChild, nb = b.firstChild, dal, q, f;
    while (nb) {
      dal = nb.nextSibling; f = null;
      if (na && stejne(na, nb)) { uprav(na, nb); na = na.nextSibling; }
      else {
        if (kl(nb)) for (q = na; q; q = q.nextSibling) if (stejne(q, nb)) { f = q; break; }
        if (f) { a.insertBefore(f, na); uprav(f, nb); } else a.insertBefore(nb, na);
      }
      nb = dal;
    }
    while (na) { dal = na.nextSibling; a.removeChild(na); na = dal; }
  }
  var dilna = document.createElement('template');
  function vloz(el, html, tvar) { if (el._h === html) return; el._h = html; dilna.innerHTML = html; morf(el, dilna.content); obrazky(el, tvar); }
  function obrazky(el, tvar) {
    var l = el.querySelectorAll('[data-obr]'), i, e, id, c;
    for (i = 0; i < l.length; i++) {
      e = l[i]; id = e.getAttribute('data-obr'); if (e._obr === id) continue; e._obr = id; if (id[0] === '#') { ilustrace(e, id.slice(1)); continue; }
      if (id[0] === '@') { tvar(e, id.slice(1)); continue; } e.textContent = '';
      if (/_b\d$|^!/.test(id)) { id = id.replace('!', ''); var zv = null; try { zv = M.obrazy.dej(id); } catch (x) {} if (zv && zv.img) { var pl = document.createElement('canvas'), mr = Math.min(240 / zv.w, 240 / zv.h); pl.width = pl.height = 240; pl.getContext('2d').drawImage(zv.img, zv.x, zv.y, zv.w, zv.h, 120 - zv.w * mr / 2, 236 - zv.h * mr, zv.w * mr, zv.h * mr); e.appendChild(pl); continue; } if (zv === false) (function (e, id) { setTimeout(function () { if (e.isConnected && e._obr && e._obr.replace('!', '') === id) { e._obr = null; obrazky(e.parentNode, tvar); } }, 500); })(e, id); id = id.replace(/_b\d$/, ''); }
      c = null; try { c = M.obrazy && M.obrazy.ikona && M.obrazy.ikona(id, 192); } catch (x) { c = null; }
      if (c) e.appendChild(c); else e.innerHTML = ik((M.data.T[id] || {}).druh || 'domy', 44);
    }
  }
  /* celoobrazovkové ilustrace: vykreslený obrázek, kresba jen jako záloha.
     Jména: mesto-uvod-1..3 a mesto-doba-2..4, vždy -v.webp (na výšku) a -s.webp (na šířku). window.MESTO_ILU = {'uvod-1-v': 'soubor?v=…'} když sestava přidává verze; chybějící klíč = rovnou kresba. */
  function iluUrl(jm) { var s = window.innerWidth > window.innerHeight ? '-s' : '-v', L = window.MESTO_ILU; return L ? L[jm + s] || L[jm] || null : 'mesto-' + jm + s + '.webp'; }
  var iluPred = {};
  function pripravIlu(jm) { var u = iluUrl(jm); if (u && !iluPred[u]) { var i = iluPred[u] = new Image(); i.decoding = 'async'; i.src = u; } }
  function ilustrace(e, id) {
    var a = id.split('|'), u = iluUrl(a[0]), hot = false, zal;
    function kresba() { if (!hot && !e.querySelector('svg') && e._obr === '#' + id) e.insertAdjacentHTML('afterbegin', M.scena(+a[1] || 1, a[2] || '')); }
    e.textContent = ''; if (!u) return kresba();
    var im = new Image(); im.alt = ''; im.decoding = 'async'; im.className = 'm-ken'; zal = setTimeout(kresba, 1500);
    im.onload = function () { hot = true; clearTimeout(zal); if (e._obr !== '#' + id) return; e.appendChild(im); void im.offsetWidth; im.classList.add('je'); setTimeout(function () { var k = e.querySelector('svg'); if (k) k.remove(); }, 700); };
    im.onerror = function () { clearTimeout(zal); kresba(); }; im.src = u;
  }
  function ilu(jm, doba, zaloha) { return '<div class="m-ilu" data-k="' + jm + '" data-obr="#' + jm + '|' + doba + '|' + (zaloha || '') + '" aria-hidden="true"></div>'; }
  function obr(id) { return '<div class="m-obr" data-obr="' + id + '"></div>'; }

  /* ───── */
  M.ui = function (koren, ctx) {
    var D = M.data, T = D.T, V = ctx.V || {}, kdo = ctx.kdo === 'miki' ? 'miki' : 'teri', dru = kdo === 'teri' ? 'miki' : 'teri';
    var ja = LIDE[kdo], on = LIDE[dru];
    function r(z, m) { return kdo === 'teri' ? z : m; }     // tvar pro mě
    function rd(z, m) { return dru === 'teri' ? z : m; }    // tvar pro druhého
    function rk(k, z, m) { return k === 'miki' ? m : z; }
    var X = M.texty || {}, tipOd = Math.floor(Math.random() * 1000);
    function rod(t) { return X.rod ? X.rod(t, kdo === 'teri') : typeof t === 'string' ? t : t[kdo === 'teri' ? 'z' : 'm']; }
    function zr(s) { var a = 7, i; s = String(s); for (i = 0; i < s.length; i++) a = (a * 31 + s.charCodeAt(i)) >>> 0; return a; }
    function tip() { return X.tipy && X.tipy.length ? '<div class="m-tip">' + ik('hvezda', 22) + '<p>' + tx(rod(proDobu(X.tipy)[tipOd % proDobu(X.tipy).length])) + '</p></div>' : ''; }
    // zpráva kroniky slovy z textů; stejná zpráva zní pořád stejně
    function kronTxt(m) {
      var K = X.kronika, o, co, jm, d; if (!K || !X.dopln) return m.text;
      if (m.druh === 'stavba' && m.b) { o = budova(m.b); if (o && !T[o.t].spol) { d = 'postaveno'; co = T[o.t].nazev; } }
      else if (m.druh === 'stehovani' && m.obyv && /^Přistěhoval/.test(m.text)) { o = clovek(m.obyv); if (o) { d = 'pristehovani'; jm = jmenoO(o); } }
      else if (m.druh === 'pribeh') { co = m.text.replace(/^Rozhodnuto:? ?/, '').replace(/\.$/, ''); if (co) d = 'pribeh'; }
      return d && K[d] && K[d].length ? X.dopln(rod(K[d][zr(m.id) % K[d].length]), { co: co, jmeno: jm }) : m.text;
    }
    var S = null, konec = false, odhlas = [], casovace = [];
    var list = null, zasob = [], rezim = null, okno = null, siroky = false, kat = 'domy', zalozka = 'nalada', potvrd = null, psani = null, diky = {}, prekryte = '';
    var klid = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

    // tvář z mapy (46_postavy.js), dokud nejsou obrázky, tak kreslená se stejnými barvami
    function portret(o, v) { return '<span class="m-por" style="width:' + v + 'px;height:' + v + 'px" data-obr="@' + o.id + '" data-v="' + v + '" data-n="' + oblicej(o.nalada) + '"></span>'; }
    function tvar(e, id) {
      var o = clovek(id), v = +e.getAttribute('data-v'), c = null; if (!o) return; if (e.getAttribute('data-n') === '5') o = Object.assign({}, o, { nalada: 95 });
      var q = o.doba ? o : Object.assign({ doba: S.doba || 4 }, o);
      try {
        if (tvareOk) c = M.postavy.portret(M.postavy.vzhled(q), v);
        // postava bez hotového listu vrátí prázdné plátno: radši kreslená tvář a za chvíli znovu
        if (c && !tvarMa[id]) { if (c.getContext('2d').getImageData(c.width >> 1, c.height >> 1, 1, 1).data[3] > 20) tvarMa[id] = 1; else { c = null; if ((e._pokus = (e._pokus || 0) + 1) < 6) za(900, function () { if (e.isConnected && e._obr === '@' + id) tvar(e, id); }); } }
      } catch (x) { c = null; }
      e.textContent = ''; if (c) e.appendChild(c); else e.innerHTML = M.portret(q, v);
    }
    var tvareOk = false, tvarMa = {};
    function obrazkyVse(e) { var ok = !!(M.postavy && M.postavy.pripraveno && M.postavy.pripraveno()); if (ok !== tvareOk) { tvareOk = ok; [].forEach.call(ui.querySelectorAll('.m-por'), function (x) { x._obr = null; }); obrazky(ui, tvar); return; } if (e) obrazky(e, tvar); }

    /* paměť hráče */
    var klic = 'mesto-ui-' + kdo, pam;
    try { pam = JSON.parse(localStorage.getItem(klic)) || {}; } catch (e) { pam = {}; }
    function uloz(z) { for (var k in z) pam[k] = z[k]; try { localStorage.setItem(klic, JSON.stringify(pam)); } catch (e) {} }

    /* kostra */
    var ui = document.createElement('div'); ui.className = 'm-ui';
    ui.innerHTML = '<header class="m-top"></header><div class="m-plovouci"></div><nav class="m-dole" aria-label="Hlavní nabídka"></nav>' +
      '<section class="m-list" role="dialog" aria-label="Karta"><div class="m-hl"></div><div class="m-telo"></div></section>' +
      '<section class="m-rezim" aria-label="Stavění"></section><div class="m-pruvodce" hidden></div><div class="m-kapsle" hidden></div><div class="m-hlasky" role="status" aria-live="polite"></div>';
    koren.appendChild(ui);
    var el = {}; ['top', 'plovouci', 'dole', 'list', 'hl', 'telo', 'rezim', 'pruvodce', 'kapsle', 'hlasky'].forEach(function (n) { el[n] = ui.querySelector('.m-' + n); });
    var elOkno = null;

    function naslouchej(co, jm, fn, o) { co.addEventListener(jm, fn, o); odhlas.push(function () { co.removeEventListener(jm, fn, o); }); }
    function za(ms, fn) { var t = setTimeout(function () { casovace.splice(casovace.indexOf(t), 1); if (!konec) fn(); }, ms); casovace.push(t); return t; }

    /* ───── čtení stavu ───── */
    function budova(id) { return S && S.budovy.find(function (b) { return b.id === id; }); }
    function clovek(id) { return S && S.obyvatele.find(function (o) { return o.id === id; }); }
    function jmenoO(o) { return o.jmeno + (o.prijmeni ? ' ' + o.prijmeni : ''); }
    function jeTu() { return typeof ctx.jinde === 'function' ? !!ctx.jinde() : !!ctx.jinde; }
    function kVyberu() { var s = 0, i; for (i = 0; i < S.budovy.length; i++) s += Math.floor(S.budovy[i].vybrat || 0); return s; }
    function schranka() { return S.zpravy || []; }
    function pribehBezi() { var p = S.pribeh; return p && p.stav !== 'hotovo' && p.hlasy[kdo] == null ? p : null; }
    function pribehNovy() { var p = S.pribeh; return p && p.stav === 'hotovo' && pam.pribeh !== p.id ? p : null; } // výsledek, který jsem ještě neviděl/a
    function lze(t, x, y, o, id) { return ctx.lze ? ctx.lze(t, x, y, o, id) : M.sim && S._ ? M.sim.lze(S, S.now, t, x, y, o, id) : null; }
    function postup() { var a = D.UROVNE[S.uroven], b = D.UROVNE[S.uroven + 1]; if (!b) return 1; return Math.max(0, Math.min(1, (S.xp - a.xp) / (b.xp - a.xp))); }
    function uSt() { return S.urovenStaveb || S.uroven; }
    function lzeStavet(t) { return S.odemceno ? S.odemceno.indexOf(t.id) >= 0 : t.uroven <= S.uroven; }
    function pocet(t) { return S.pocty ? S.pocty[t] || 0 : S.budovy.filter(function (b) { return b.t === t; }).length; }
    // proč se teď nedá postavit: {d: krátce, v: celou větou} | null
    function procNe(t) {
      if (!lzeStavet(t)) {
        if (t.uroven <= S.uroven && S.prechod) return { d: 'V' + NB + 'nové době', v: 'Tohle přijde s novou dobou. Otevřete ji společným úkolem.', prechod: 1 };
        return { d: 'Od úrovně ' + t.uroven, v: 'Odemkne se na úrovni ' + t.uroven + '. Chybí ' + cis(chybiXp(t.uroven)) + ' ' + pl(chybiXp(t.uroven), 'bod', 'body', 'bodů') + '.' };
      }
      if (t.max && pocet(t.id) >= t.max) return { d: 'Už stojí', v: 'Tohle už stojí. Víc než jednou to nepotřebujete.', hotovo: 1 };
      if (t.nejvic && pocet(t.id) >= t.nejvic) return { d: pocet(t.id) + ' z' + NB + t.nejvic, v: ({ 3: 'Tři stačí', 4: 'Čtyři stačí' }[t.nejvic] || 'Víc jich není potřeba') + '. Radši některou z' + NB + 'nich vylepši.', hotovo: 1 };
      return null;
    }
    function chybiXp(u) { var b = D.UROVNE[u]; return b ? Math.max(0, b.xp - S.xp) : 0; }

    /* ───── akce ───── */
    var bezi = {}, cekaTaj = [], cekaVzkaz = 0, sleduji = null, zoomPred = 0;
    function posli(a, klic2) {
      klic2 = klic2 || a.t; if (bezi[klic2]) return Promise.resolve({ ok: false, dvakrat: true });
      bezi[klic2] = 1; var p; try { p = Promise.resolve(ctx.udelej(a)); } catch (e) { p = Promise.resolve({ ok: false, chyba: 'Něco se nepovedlo. Zkus to znovu.' }); }
      return p.catch(function () { return { ok: false, chyba: 'Něco se nepovedlo. Zkus to znovu.' }; }).then(function (v) {
        delete bezi[klic2]; if (konec) return v; v = v || { ok: true }; if (v.ok && v.info && v.info.tajemstvi) cekaTaj.push(v.info.tajemstvi);
        if (!v.ok && v.chyba) hlaska(v.chyba, 'krizek'); else if (v.ok) krok(a.t);
        kresli(); return v;
      });
    }
    function hlaska(t, ikona) {
      var h = document.createElement('div'); h.className = 'm-hlaska'; h.innerHTML = ik(ikona || 'zpravy', 22) + '<span>' + tx(t) + '</span>';
      var st = el.hlasky.children; for (var i = 0; i < st.length; i++) if (st[i].textContent === h.textContent) st[i].remove();
      while (el.hlasky.children.length > 1) el.hlasky.firstChild.remove();
      el.hlasky.appendChild(h);
      za(2600 + t.length * 35, function () { h.classList.add('pryc'); za(220, function () { h.remove(); }); });
    }
    function mince(co, n) { if (V.leti && !klid) try { V.leti('mince', co, { text: '+' + cis(n) }); } catch (e) {} }

    /* ───── horní a dolní lišta ───── */
    function kTop() {
      var p = postup(), o = 2 * Math.PI * 21.5, u = D.UROVNE[S.uroven] || {};
      return '<div class="vlevo"><button class="m-cedule" data-a="radnice" data-z="cisla" aria-label="' + esc(S.jmeno) + ', úroveň ' + S.uroven + ', ' + esc(u.nazev || '') + '. Otevřít radnici.">' +
        '<span class="m-krouzek"><svg viewBox="0 0 48 48"><circle cx="24" cy="24" r="21.5"/><circle cx="24" cy="24" r="21.5" stroke-dasharray="' + o.toFixed(1) + '" stroke-dashoffset="' + (o * (1 - p)).toFixed(1) + '"/></svg><b>' + S.uroven + '</b></span>' +
        '<span class="m-tab' + ((S.jmeno || '').length > 18 ? ' dl2' : (S.jmeno || '').length > 13 ? ' dl1' : '') + '">' + esc(S.jmeno || 'Městečko') + (S.dobaNazev ? '<small>' + esc(S.dobaNazev) + '</small>' : '') + '</span></button>' +
        (jeTu() ? '<span class="m-stitek" data-k="jinde" style="--b:' + on.b + '"><i class="m-tecka zije"></i>' + on.j + ' je tu</span>' : '') + '</div>' +
        '<div class="vpravo"><span class="m-stitek m-penize">' + ik('koruna', 24, 'm-minc') + '<span><b>' + cis(S.penize) + '</b><small>+' + cis(S.prijemH) + NB + 'za' + NB + 'h</small></span></span>' +
        '<div class="m-radek"><button class="m-stitek" data-a="radnice" data-z="cisla" aria-label="Obyvatelé: ' + S.obyvatel + ' z ' + S.kapacita + ' míst">' + ik('lide', 20) + S.obyvatel + '/' + S.kapacita + '</button>' +
        '<button class="m-stitek" data-a="radnice" data-z="nalada" aria-label="Nálada ' + Math.round(S.nalada) + ' ze 100">' + smajl(S.nalada) + Math.round(S.nalada) + '</button></div>' + (S.cil ? '<button class="m-stitek m-cil" data-k="cil" data-a="typ" data-t="' + S.cil.typ + '" style="--h:' + (S.cil.podil || 0).toFixed(2) + '" aria-label="Šetříme na ' + esc(T[S.cil.typ].ctvrty) + ', chybí ' + cis(S.cil.chybi) + ' Kč"><i></i>' + ik('koruna', 18, 'm-minc') + '<span>' + esc(S.cil.nazev) + (S.cil.chybi > 0 ? ', chybí ' + cis(S.cil.chybi) : ', už máte!') + '</span></button>' : '') + '</div>';
    }
    function ukaz(co) { return pruv && KROKY[pruv.i] && KROKY[pruv.i].kam === co ? ' ukaz' : ''; }
    function kDole() {
      var np = S.prani.filter(function (p) { return p.hotovo; }).length;
      function b(id, ikona, t, dal) { return '<button data-a="' + id + '" class="' + (list && list.d === id && !zasob.length ? 'je' : '') + (id === 'hry' ? ' hry' : '') + ukaz(id) + '">' + ik(ikona, 25) + (dal || '') + '<span>' + t + '</span></button>'; }
      return b('hry', 'hry', 'Hry') + b('cesty', 'cesty', 'Cesty') +
        '<button data-a="stavet" class="hlavni' + (list && list.d === 'stavet' ? ' je' : '') + ukaz('stavet') + '"><i>' + ik('stavet', 32) + '</i><span>Stavět</span></button>' +
        b('prani', 'prani', 'Přání', np ? '<em class="m-odznak" style="font-style:normal" aria-label="' + np + ' ke splnění">' + np + '</em>' : '') + b('radnice', 'radnice', 'Radnice');
    }
    function kPlovouci() {
      var v = kVyberu(), p = pribehBezi(), s = '';
      if (v >= 5) s += '<button class="vybrat' + ukaz('vybrat') + '" style="position:relative" data-k="v" data-a="vybervse">' + ik('koruna', 26, 'm-minc') + '<span>Vybrat ' + kc(v) + '</span></button>';
      var u = S.prechod && !S.prechod.plno ? ['prechod', 'hvezda', S.prechod.naRade === dru ? 'Čeká se na ' + on.c4 : 'Nová doba'] : p ? ['pribeh', 'kronika', 'Rozhodni se'] : pribehNovy() ? ['pribeh', 'kronika', 'Jak to dopadlo'] : S.host && !S.host.pozdraven ? ['host', 'lide', 'Vzácná návštěva'] : S.slavnost && !S.slavnost.plno && !S.slavnost[kdo] ? ['slavnost', 'spolecne', S.slavnost.nazev] : null;
      if (V.plan && S.budovy.length > 6) s += '<button class="plan' + (V.plan() ? ' zap' : '') + '" data-k="q" data-a="plan" aria-pressed="' + !!V.plan() + '" aria-label="Plán města">' + ik('oko', 26) + '<span>' + (V.plan() ? 'Zpět' : 'Plán') + '</span></button>';
      if (u) s += '<button class="rozhodnout" data-k="p" data-a="' + u[0] + '">' + ik(u[1], 26) + '<span>' + esc(u[2]) + '</span></button>';
      return s;
    }

    /* ───── listy ───── */
    var KAT_IK = { domy: 'domy', obchody: 'obchody', sluzby: 'sluzby', zabava: 'zabava', ozdoby: 'ozdoby', spolecne: 'spolecne' };
    function prinos(t, kratce) {
      var a = [], p = t.pusob || {};
      if (t.obyv) a.push(['lide', 'pro ' + t.obyv + ' ' + pl(t.obyv, 'člověka', 'lidi', 'lidí')]);
      if (t.prijem) a.push(['koruna', 'až ' + cis(t.prijem) + NB + 'Kč za' + NB + 'h']);
      if (t.mist) a.push(['prace', t.mist + ' ' + pl(t.mist, 'pracovní místo', 'pracovní místa', 'pracovních míst')]);
      if (p.zabava) a.push(['zabava', 'zábava pro ' + p.zabava]);
      if (p.sluzby) a.push(['sluzby', 'služby pro ' + p.sluzby]);
      if (p.zelen) a.push(['zelen', 'zeleň +' + p.zelen]);
      if (kratce) a = a.slice(0, 2);
      return a.map(function (x) { return '<span>' + ik(x[0], 18) + x[1] + '</span>'; }).join('');
    }
    function vec(t) {
      var ne = procNe(t), malo = !t.spol && S.penize < t.cena;
      return '<button class="m-vec' + (ne ? ' zam' : '') + '" data-k="' + t.id + '" data-a="vyberTyp" data-t="' + t.id + '">' + obr(t.id) + '<h3>' + tx(t.nazev) + (t.nejvic && pocet(t.id) && !ne ? ' <small>' + pocet(t.id) + ' z' + NB + t.nejvic + '</small>' : '') + '</h3><div class="m-prinos">' + prinos(t, 1) + '</div>' +
        (ne ? '<div class="zamcik">' + ik(ne.hotovo ? 'fajfka' : 'zamek', 18) + ne.d + '</div>' : '<div class="m-cena' + (malo ? ' malo' : '') + '">' + mk(t.cena) + '<span class="cas">' + ik('hodiny', 15) + dobaK(t.cas) + '</span></div>') + '</button>';
    }
    function videt(t) { return t.spol ? t.uroven <= uSt() + 1 || S.uroven >= 3 : t.uroven <= uSt() + 1 || lzeStavet(t); }
    function lStavet() {
      var dr = D.DRUHY.filter(function (d) { return D.ORDER.some(function (i) { return T[i].druh === d[0] && videt(T[i]); }); });
      if (!dr.some(function (d) { return d[0] === kat; })) kat = dr[0][0];
      var ks = dr.map(function (d) { return '<button data-a="kat" data-t="' + d[0] + '" class="' + (kat === d[0] ? 'je' : '') + '" aria-pressed="' + (kat === d[0]) + '">' + ik(KAT_IK[d[0]], 21) + (d[0] === 'obchody' ? 'Práce' : esc(d[1])) + '</button>'; }).join('');
      var vse = D.ORDER.map(function (i) { return T[i]; }).filter(function (t) { return t.druh === kat; }), v = vse.filter(videt).sort(function (a, b) { return (lzeStavet(b) ? 1 : 0) - (lzeStavet(a) ? 1 : 0) || (procNe(a) ? 1 : 0) - (procNe(b) ? 1 : 0) || (lzeStavet(a) ? b.uroven - a.uroven : a.uroven - b.uroven) || a.cena - b.cena; }), dal = vse.length - v.length;
      return { h: 'Co postavíme?', pas: 1, t: '<div class="m-kat">' + ks + '</div><div class="m-zbozi" data-k="' + kat + '">' + v.map(vec).join('') + (dal > 0 ? '<div class="m-vec dalsi" data-k="dalsi">' + ik('zamek', 30) + '<p>' + (dal === 1 ? 'Ještě jedna věc přijde' : dal < 5 ? 'Další ' + dal + ' věci přijdou' : 'Dalších ' + dal + ' věcí přijde') + ' časem.</p></div>' : '') + '</div>' };
    }
    // podrobnosti typu, když ho teď postavit nejde (zamčené, málo peněz)
    function lTyp(id) {
      var t = T[id], ne = procNe(t), ch = Math.max(0, t.cena - S.penize), se = S.cil && S.cil.typ === id;
      var s = '<div class="m-hrana">' + obr(id) + '<div class="m-fakta">' + prinos(t) + '</div></div><p class="m-popis" style="margin-top:8px">' + tx(t.popis) + '</p><div class="m-cena velka">' + mk(t.cena) + '<span class="cas">' + ik('hodiny', 17) + doba(t.cas) + '</span></div>';
      if (ne) s += '<p class="m-stavhl">' + ik(ne.hotovo ? 'fajfka' : 'zamek', 22) + '<span>' + tx(ne.v) + '</span></p>';
      else if (ch) s += '<div class="m-oddil"><h3>Chybí ' + kc(ch) + '<small>máte ' + kc(S.penize) + '</small></h3><div class="m-pruh" style="--b:var(--zlt);--h:' + Math.min(1, S.penize / t.cena).toFixed(3) + '"><i></i></div></div>';
      s += '<div class="m-rada">';
      if (ne && ne.prechod) s += '<button class="m-tl" data-a="prechod">Otevřít úkol</button>';
      else if (ne && ne.hotovo) { var st0 = S.budovy.find(function (b) { return b.t === id; }); if (st0) s += '<button class="m-tl" data-a="budova" data-id="' + st0.id + '">Podívat se na ' + (t.max ? 'stavbu' : 'jednu z' + NB + 'nich') + '</button>'; }
      else if (!ne || !ne.hotovo) {
        s += '<button class="m-tl sv" data-a="setrime" data-t="' + (se ? '' : id) + '">' + ik(se ? 'krizek' : 'koruna', 20) + (se ? 'Přestat šetřit' : 'Šetřit na to') + '</button>';
        if (!ne) s += '<button class="m-tl' + (ch && !t.spol ? ' ne' : '') + '" data-a="stavTyp" data-t="' + id + '">Postavit</button>';
      }
      if (S.cil && !se && S.cil.kdo === dru && !ne) s += '';
      return { h: esc(t.nazev), t: s + '</div>' };
    }
    function radekO(o, co) {
      return '<button class="m-clovek" data-k="' + o.id + '" data-a="obyvatel" data-id="' + o.id + '">' + portret(o, 44) + '<span><b>' + esc(jmenoO(o)) + '</b><small>' + tx(co || o.povolani || '') + '</small></span>' + smajl(o.nalada, 24) + '</button>';
    }
        function vratka(b) { if (b.sbirka) return b.sbirka.dano; var c = T[b.t].cena, i; if (b.kdo === 'obec') return null; for (i = 2; i <= b.u; i++) c += M.sim && M.sim.cenaVylepseni ? M.sim.cenaVylepseni(b.t, i) : 0; return T[b.t].druh === 'ozdoby' || !b.hotovo || S.now - b.at < D.VRATKA_CELA ? c : Math.floor(c * D.VRATKA); }
    function pole(f, id, h, ex, max, val) { return '<form class="m-oddil" data-f="' + f + '" data-id="' + id + '"><h3>' + h + '</h3><input class="m-pole" name="j" maxlength="' + max + '" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="' + esc(ex) + '" value="' + esc(val || '') + '" aria-label="' + h + '"><div class="m-rada"><button type="button" class="m-tl sv" data-a="nepsat">Zrušit</button><button type="submit" class="m-tl">Uložit</button></div></form>'; }
    function kameny(b) {
      var v = b.sbirka && b.sbirka.vety || {}, k = ['teri', 'miki'].filter(function (x) { return v[x]; });
      var pis = b.sbirka && b.sbirka.plno && !v[kdo] ? '<form data-f="kamen" data-id="' + b.id + '"><label class="m-veta"><span>Tvoje věta do základního kamene' + (X.kamen ? '<button type="button" class="m-odkaz" data-a="napoveda" data-t="kamen">Poraď mi</button>' : '') + '</span><input class="m-pole" name="j" maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Zůstane tu navždy"></label><div class="m-rada"><button type="submit" class="m-tl">Vytesat</button></div></form>' : '';
      if (b.sbirka && b.sbirka.plno && b.sbirka.ceka && v[kdo]) pis += '<p class="m-popis" style="margin-top:10px">' + tx(b.sbirka.ceka) + '</p>';
      return k.length || pis ? '<div class="m-oddil"><h3>Základní kámen</h3>' + k.map(function (x) { return '<div class="m-kamen" data-k="' + x + '"><p>' + tx(v[x]) + '</p><small style="color:' + LIDE[x].b + '">' + LIDE[x].j + '</small></div>'; }).join('') + pis + '</div>' : '';
    }
    function otazka(h, tl, a, id, zle, ne) { return '<div class="m-otazka' + (zle ? '' : ' dobra') + '"><p>' + h + '</p><div class="m-rada"><button class="m-tl sv" data-a="nechat">' + (ne || 'Teď ne') + '</button><button class="m-tl' + (zle ? ' pozor' : '') + '" data-a="' + a + '" data-id="' + id + '">' + tl + '</button></div></div>'; }
    // „Postavíte ho jen spolu.“ patří jen k nabídce a ke sbírce
    function popisB(b, t) { return b.stav === 'sbirka' ? t.popis : (b.hotovo ? t.popis.replace('bude vidět', 'je vidět') : t.popis).replace(/\s*Postavíte \S+ jen spolu\.$/, ''); }
    function lBudova(id) {
      var b = budova(id); if (!b) return null;
      var t = T[b.t], s = '', kd = LIDE[b.kdo], ozd = t.druh === 'ozdoby', d = b.konec ? Math.max(0, (b.konec - S.now) / 1000) : 0, prc = b.stav === 'prestavuje';
      var nad = b.jmeno ? '<small>' + esc(t.nazev) + '</small>' : prc && b.tStary ? '<small>dřív ' + esc(T[b.tStary].nazev.toLowerCase()) + '</small>' : '';
      if (b.stav === 'sbirka') return lSpolecna(b, t);
      if (b.dar && b.hotovo) {
        if (b.dar === kdo) return { h: 'Dárek pro tebe', t: '<div class="m-darek">' + ik('darek', 96) + '<p>' + tx(X.darek && X.darek.prislo ? X.darek.prislo[dru] : on.j + ' ti tu něco postavil' + rd('a', '') + '.') + '</p><button class="m-tl" data-a="rozbal" data-id="' + b.id + '">Rozbalit</button></div>' };
        s += '<p class="m-stavhl" style="margin:0 0 10px">' + ik('darek', 24) + '<span>' + tx(X.darek && X.darek.ceka ? X.darek.ceka[dru] : 'Čeká, až ho ' + on.j + ' rozbalí.') + '</span></p>';
      }
      if (poblizku && poblizku.indexOf(id) >= 0) { var dal = poblizku.filter(function (q) { return q !== id && budova(q); }); if (dal.length) s += '<div class="m-vedle"><span>Pod prstem taky:</span>' + dal.map(function (q) { var o = budova(q); return '<button data-a="vedle" data-id="' + q + '">' + esc(o.jmeno || T[o.t].nazev) + '</button>'; }).join('') + '</div>'; }
      s += '<div class="m-hrana">' + obr(b.barva ? b.t + '_b' + b.barva : b.t) + '<div class="m-fakta">';
      if (b.hotovo) s += (b.vylepsi || b.u > 1 ? '<div>' + hv(b.u || 1) + '</div>' : '') + prinos(t); else s += '<span class="m-popis">' + tx(popisB(b, t)) + '</span>';
      s += '</div></div>';
      if (!b.hotovo || b.vylepsuje) s += '<div class="m-oddil"><h3>' + (b.vylepsuje ? 'Vylepšuje se' : prc ? 'Přestavuje se' : 'Staví se') + '<small>ještě ' + doba(d) + '</small></h3><div class="m-pruh" style="--b:var(--zlt);--h:' + (b.postup || 0).toFixed(3) + '"><i></i></div>' + (prc && b.obyv.length ? '<p class="m-popis" style="margin-top:8px">Lidé zatím spí mezi trámy a prý je to zábava.</p>' : '') + '</div>';
      if (b.hotovo) {
        s += '<p class="m-popis" style="margin-top:8px">' + tx(popisB(b, t)) + '</p>';
        if (b.sazba > 0) {
          var v = Math.floor(b.vybrat || 0), str = b.sazba * b.strop;
          s += '<div class="m-oddil"><h3>V' + NB + 'kase<small>' + (b.plno ? 'je plno, víc se nevejde' : '+' + cis(b.sazba) + NB + 'Kč za' + NB + 'h') + '</small></h3><div class="m-pruh" style="--b:var(--zlt);--h:' + Math.min(1, v / Math.max(1, str)).toFixed(3) + '"><i></i></div>' +
            '<div class="m-rada"><button class="m-tl ' + (v ? 'zl' : 'ne') + '" data-a="vyber" data-id="' + b.id + '">' + (v ? 'Vybrat ' + kc(v) : 'Zatím prázdná') + '</button></div>' + (b.chod && b.chod.rada && b.silnice !== false ? '<p class="m-popis" style="margin-top:10px">' + tx(b.chod.rada) + '</p>' : '') + '</div>';
        }
        if (b.truhla > 0) s += '<p class="m-popis" style="margin-top:10px">' + tx('V truhle na voze ještě zbývá ' + kc(b.truhla) + '.') + '</p>';
        if (b.silnice === false && (t.obyv || t.prijem)) s += '<div class="m-tip">' + ik('cesty', 24) + '<p>' + (uCesty(b.x, b.y, b.w, b.h) ? 'Cesta tu je, ale nenapojuje se na příjezdovou.' : 'Nevede sem cesta.') + '<br><button class="m-odkaz" style="padding-left:0" data-a="naCestu" data-t="">Nakreslit cestu</button></p></div>';
      }
      if (b.hotovo || prc) {
        var byd = (b.obyv || []).map(clovek).filter(Boolean), pra = (b.prace || []).map(clovek).filter(Boolean);
        if (t.obyv) s += '<div class="m-oddil"><h3>Bydlí tu<small>' + byd.length + ' z' + NB + (b.kapacita || t.obyv) + '</small></h3>' + (byd.length ? '<div class="m-lide">' + byd.map(function (o) { return radekO(o); }).join('') + '</div>' : '<p class="m-popis">Zatím nikdo. Noví lidé přijdou, když se jim tu bude líbit.</p>') + '</div>';
        if (t.mist && b.hotovo) s += '<div class="m-oddil"><h3>Pracují tu<small>' + pra.length + ' z' + NB + b.mist + '</small></h3>' + (pra.length ? '<div class="m-lide">' + pra.map(function (o) { return radekO(o); }).join('') + '</div>' : '<p class="m-popis">Nikdo volný není. Postav, kde by lidé bydleli.</p>') + '</div>';
      }
      s += kameny(b);
      if (b.hotovo && b.prestav && b.prestav.length && potvrd !== 'zbor' + b.id) s += '<div class="m-oddil"><h3>Přestavět<small>lidé zůstávají</small></h3>' + b.prestav.map(function (n) {
        if (potvrd === 'pre' + b.id + n.typ) return otazka(tx(t.nazev + ' → ' + T[n.typ].nazev + '. Stojí to ' + kc(n.cena) + ' a potrvá ' + doba(n.cas) + '. ' + (byd.length ? 'Kdo tu bydlí, ten zůstane.' : '')), 'Přestavět', 'prestavAno', b.id + '" data-t="' + n.typ);
        return '<button class="m-prest' + (n.lze ? '' : ' ne') + '" data-k="' + n.typ + '" data-a="prestav" data-id="' + b.id + '" data-t="' + n.typ + '">' + obr(n.typ) + '<span><b>' + esc(T[n.typ].nazev) + '</b><small>' + (n.lze ? prinosKr(T[n.typ]) : tx(n.duvod || '')) + '</small></span><span class="kc">' + kc(n.cena) + '<small>' + doba(n.cas) + '</small></span></button>';
      }).join('') + '</div>';
      if (psani === 'stit' + b.id) s += pole('pojmenuj', b.id, 'Jméno na štít', 'třeba U' + NB + 'Kocoura', 18, b.jmeno);
      if (b.hotovo && BARVY[b.t]) s += '<div class="m-oddil"><h3>Barva</h3><div class="m-barvy">' + BARVY[b.t].map(function (c, i) { var je = (b.barva || 0) === i; return '<button data-a="barva" data-id="' + b.id + '" data-n="' + i + '" class="' + (je ? 'je' : '') + '" aria-pressed="' + je + '" aria-label="' + c[2] + '"><svg width="46" height="40" viewBox="0 0 46 40" aria-hidden="true"><path fill="' + c[1] + '" d="M8 18h30v18H8z"/><path fill="' + c[0] + '" d="M3 20 13 6h20l10 14z"/><path fill="#6B4A38" d="M20 25h7v11h-7z"/></svg></button>'; }).join('') + '</div></div>';
      if (potvrd === 'zbor' + b.id) s += otazka(tx((ozd ? 'Odstranit ' : 'Opravdu zbourat ') + (t.ctvrty || t.nazev) + '?' + (b.vratka ? ' Vrátí se ' + kc(b.vratka) + '.' : '') + ((b.obyv || []).length ? ' Lidé si budou muset najít jiný dům.' : '')), ozd ? 'Odstranit' : 'Zbourat', 'zboritAno', b.id, 1, 'Nechat');
      else if (potvrd === 'vyl' + b.id && b.vylepsi && !b.vylepsuje) {
        var w = b.vylepsi, dv = D.VYLEP[w.uroven] || {}, dp = D.VYLEP[b.u] || {}, z = [], vv = S.vylepsiVse && S.vylepsiVse[b.t];
        if (t.prijem && dv.prijem) z.push('Vydělá asi o ' + Math.round((dv.prijem / (dp.prijem || 1) - 1) * 100) + ' % víc.');
        if (t.obyv && dv.kapacita) z.push('Vejde se sem víc lidí.');
        s += otazka(tx('Vylepšení na úroveň ' + w.uroven + ' stojí ' + kc(w.cena) + ' a potrvá ' + doba(w.cas) + '. ' + z.join(' ')), 'Vylepšit', 'vylepsiAno', b.id);
        if (vv && vv.kusu > 1) s += vv.naKolik >= vv.kusu ? '<div class="m-rada"><button class="m-tl sv" data-a="vylepsivse" data-t="' + b.t + '">Všechny ' + esc(t.mnoz || '') + ' (' + vv.kusu + ') za ' + kc(vv.cena) + '</button></div>' : vv.naKolik > 1 ? '<div class="m-rada"><button class="m-tl sv" data-a="vylepsivse" data-t="' + b.t + '">Rovnou ' + vv.naKolik + ' z' + NB + vv.kusu + ', na víc teď není</button></div>' : '';
      } else {
        s += '<div class="m-akce">';
        var vy = !b.vylepsuje && b.vylepsi;
        if (vy) s += '<button data-k="v" data-a="vylepsi" data-id="' + b.id + '">' + ik(vy.lze ? 'vylepsit' : 'zamek', 24) + 'Vylepšit<small>' + (vy.lze ? kc(vy.cena) : 'od úrovně ' + vy.od) + '</small></button>';
        if (b.hotovo && b.jmeno !== undefined && (t.druh === 'obchody' || t.spol)) s += '<button data-k="j" data-a="stit" data-id="' + b.id + '">' + ik('tuzka', 24) + (b.jmeno ? 'Přejmenovat' : 'Pojmenovat') + '<small>jméno na štít</small></button>';
        if (b.t !== 'zamek') s += '<button data-k="p" data-a="presun" data-id="' + b.id + '">' + ik('presun', 24) + 'Přesunout<small>zdarma</small></button>';
        var cizi = b.kdo === dru && !ozd;
        if (b.smiZbourat !== false && !t.spol && !cizi) s += '<button data-k="z" data-a="zborit" data-id="' + b.id + '">' + ik('bourat', 24) + (ozd ? 'Odstranit' : 'Zbourat') + '<small>' + (b.vratka ? 'vrátí ' + kc(b.vratka) : NB) + '</small></button>';
        s += '</div>';
      }
      var kdoT = t.spol ? (b.hotovo ? 'Postavili jste spolu.' : 'Stavíte spolu.') : b.darOd && !b.dar ? 'Dárek od ' + (b.darOd === 'miki' ? 'Mikiho' : 'Teri') : b.t === 'vuz' ? 'Tímhle jste přijeli.' : kd ? 'Postavil' + rk(b.kdo, 'a ', ' ') + kd.j + (b.at ? ' ' + kdy(b.at, S.now) : '') + (b.kdo === dru && !ozd && !t.spol ? '. Zbourat to může jen ' + rd('ona', 'on') + '.' : '') : '';
      if (kdoT) s += '<p class="m-popis" style="margin-top:14px;font-size:13px">' + tx(kdoT) + '</p>';
      return { h: esc(b.jmeno || t.nazev) + nad, t: s };
    }
    function prinosKr(t) { return t.obyv ? 'pro ' + t.obyv + ' ' + pl(t.obyv, 'člověka', 'lidi', 'lidí') : ''; }
    var BARVY = { chalupa: 1, domek: 1, rodinny_dum: 1 }; for (var bq in BARVY) BARVY[bq] = [['#B9553A', '#F4E6CC', 'Cihlová střecha'], ['#5F6E7A', '#EFC9C4', 'Břidlicová střecha'], ['#6E8B5B', '#D3DEC6', 'Zelená střecha']];
    function dva(b, t) { var z = b.sbirka || b; return { id: b.id, c: z.cil, min: z.min, pr: z, zb: Math.max(0, z.cil - z.dano), muzu: z.zbyva[kdo], vety: z.vety, samOd: z.samOd, ceka: z.ceka, plno: z.plno }; }
    function kDva(x) {
      return '<div class="m-dva">' + [kdo, dru].map(function (k) {
        var n = x.pr[k] || 0, z = x.min - n, L = LIDE[k];
        return '<div data-k="' + k + '"><div class="kdo">' + (k === kdo ? 'Ty' : L.j) + '<span>' + kc(n) + (z > 0 ? ', stačí ještě ' + kc(z) : '') + '</span></div><div class="m-pruh" style="--b:' + L.b + ';--h:' + Math.min(1, n / x.c).toFixed(3) + ';--t:' + (x.min / x.c * 100).toFixed(1) + '%"><i></i><u></u></div></div>';
      }).join('') + '</div>';
    }
    // kolik ještě smím dát, aby na druhého zbyl jeho díl
    function smim(x) { return Math.max(0, Math.min(x.muzu, S.penize)); }
    function kSbirka(x, slovo) {
      var max = smim(x), mu = x.pr[dru] || 0, s = '<div class="m-oddil"><h3>Vybráno ' + kc(x.c - x.zb) + '<small>z' + NB + kc(x.c) + '</small></h3>' + kDva(x) + '</div>';
      if (x.ceka) s += '<p class="m-stavhl">' + ik('spolecne', 24) + '<span>' + tx(x.ceka) + (x.pr.sam === kdo ? ' Můžeš to zatím doplatit za oba.' : '') + '</span></p>';
      if (x.plno || x.zb <= 0) return s + '<p class="m-stavhl">' + ik('fajfka', 22) + 'Je vybráno. Dokázali jste to spolu.</p>';
      if (x.muzu <= 0) s += '<p class="m-stavhl">' + ik('spolecne', 24) + '<span>' + tx('Tvůj díl je hotový. ' + on.j + ' tu má místo: stačí ' + kc(x.zb) + (slovo ? ' a věta' : '') + '.' + (x.samOd ? ' Když nepřijde, za ' + doba(Math.max(60, (x.samOd - S.now) / 1000)) + ' to půjde i bez toho.' : '')) + '</span></p>';
      else {
        if (slovo && !(x.vety && x.vety[kdo])) s += '<label class="m-veta"><span>Tvoje věta do základního kamene' + (X.kamen ? '<button type="button" class="m-odkaz" data-a="napoveda" data-t="kamen">Poraď mi</button>' : '') + '</span><input class="m-pole" data-veta maxlength="60" autocomplete="off" enterkeyhint="done" placeholder="Zůstane tu navždy"></label>';
        var moje = Math.max(0, x.min - (x.pr[kdo] || 0)), c = [moje > 0 ? moje : 0, Math.round(x.c / 4 / 50) * 50].filter(function (n, i, l) { return n > 0 && n < max && l.indexOf(n) === i; }).sort(function (a, b) { return a - b; });
        s += '<div class="m-castky" style="grid-template-columns:repeat(' + (c.length + 1) + ',minmax(0,1fr))">' + c.map(function (k) { return '<button class="m-tl sv" data-a="prispej" data-id="' + x.id + '" data-n="' + k + '">' + kc(k) + '</button>'; }).join('') +
          '<button class="m-tl ' + (max > 0 ? '' : 'ne') + '" data-a="prispej" data-id="' + x.id + '" data-n="' + max + '">' + (max > 0 ? '<span>' + (max >= x.zb ? 'Zbytek' : 'Vše') + '<small>' + kc(max) + '</small></span>' : 'Není z čeho') + '</button></div><p class="m-popis" style="margin-top:10px;font-size:13.5px">' + tx('Peníze jdou ze společné pokladny.' + (mu < x.min ? ' Každý přidá aspoň ' + kc(x.min) + '.' : '')) + '</p>';
      }
      return s;
    }
    function lSpolecna(b, t) {
      var s = '<div class="m-hrana">' + obr(b.t) + '<div class="m-fakta">' + prinos(t) + '</div></div><p class="m-popis" style="margin-top:8px">' + tx(t.popis) + '</p>' + kSbirka(dva(b, t), 1) + kameny(b);
      if (potvrd === 'zbor' + b.id) s += otazka('Zrušit staveniště? Vybrané peníze se vrátí do pokladny.', 'Zrušit stavbu', 'zboritAno', b.id, 1, 'Nechat');
      else if (b.t !== 'zamek') s += '<div class="m-akce"><button data-a="presun" data-id="' + b.id + '">' + ik('presun', 24) + 'Přesunout</button>' + (b.smiZbourat !== false ? '<button data-a="zborit" data-id="' + b.id + '">' + ik('bourat', 24) + 'Zrušit</button>' : '') + '</div>';
      return { h: esc(t.nazev) + '<small>společná stavba</small>', t: s };
    }
    function lPrechod() {
      var p = S.prechod; if (!p) return null; var nv = D.ORDER.map(function (i) { return T[i]; }).filter(function (t) { return !lzeStavet(t) && t.uroven <= S.uroven; }).slice(0, 3);
      return { h: esc(p.ukol || 'Společný úkol') + '<small>a začne nová doba: ' + esc(p.nazev) + '</small>', t: '<div class="m-scena">' + ilu('doba-' + p.doba, p.doba, 'pruh') + '</div><p>' + tx(p.text || 'Stačí málo. Každý něco přidá a ' + S.jmeno + ' vstoupí do nové doby.') + '</p>' + (nv.length ? '<div class="noveveci">' + nv.map(function (t) { return '<div>' + obr(t.id) + esc(t.nazev) + '</div>'; }).join('') + '</div>' : '') + kSbirka(dva(p)) };
    }
    function lSlavnost() {
      var p = S.slavnost; if (!p) return null;
      return { h: esc(p.nazev) + '<small>slavnost tohoto týdne</small>', t: '<p>' + tx(rod(p.veta || '')) + '</p>' + kSbirka(dva(p)) + '<p class="m-popis" style="margin-top:12px">' + tx(p.plno ? 'Lampiony svítí.' : 'Zbývá ' + doba((p.konec - S.now) / 1000) + '. Když se nevybere, peníze se vrátí.') + '</p>' };
    }
    function lHost() {
      var h = S.host; if (!h) return null;
      return { h: esc(h.nazev), t: '<div class="m-bublina" style="margin-top:4px">' + tx(rod(h.veta || '')) + '</div><p class="m-popis" style="margin-top:10px">' + tx({ kasna: 'Stojí na návsi.', rybnik: 'Zdržuje se u rybníka.', silnice: 'Přichází po cestě.', naves: 'Obchází náves.' }[h.kde] || '') + '</p><div class="m-rada">' + (h.pozdraven ? '<p class="m-stavhl" style="margin:0">' + ik('fajfka', 22) + 'Už jste se pozdravili.</p>' : '<button class="m-tl" data-a="pozdrav">Pozdravit</button>') + '</div>' };
    }
    function lZricenina() {
      var Z = X.zricenina || {}, jde = lzeStavet(T.zamek);
      return { h: esc(Z.nazev || 'Zřícenina'), t: '<div class="m-scena louka"><div class="m-obr" data-obr="!zricenina"></div></div><p>' + tx(jde && Z.lze || (X.dopln && Z.popis ? X.dopln(Z.popis, { uroven: T.zamek.uroven }) : 'Kdysi zámek. Jednou zase bude.')) + '</p>' + (jde ? '<div class="m-rada"><button class="m-tl" data-a="zalozZamek">Založit zámek</button></div>' : Z.vety ? '<p class="m-bublina" style="margin-top:14px">' + tx(rod(Z.vety[tipOd % Z.vety.length])) + '</p>' : '') };
    }
    function lVzkaz(id) {
      var v = (S.vzkazy || []).find(function (z) { return z.id === id; }); if (!v) return null; var L = LIDE[v.kdo] || LIDE.teri;
      return { h: v.kdo === kdo ? 'Tvůj vzkaz' : 'Vzkaz od ' + (v.kdo === 'miki' ? 'Mikiho' : 'Teri'), t: '<div class="m-cedulka" style="--b:' + L.b + '"><p>' + tx(v.text) + '</p></div><p class="m-popis" style="margin-top:8px">' + tx(kdy(v.at, S.now) + (v.kdo === kdo ? v.precteno ? ', ' + on.j + ' už četl' + rd('a', '') : ', ' + on.j + ' ještě nečetl' + rd('a', '') : '')) + '</p><div class="m-rada"><button class="m-tl sv" data-a="sundej" data-id="' + v.id + '">' + ik('krizek', 20) + 'Sundat</button>' + (v.kdo === dru ? '<button class="m-tl" data-a="napsat" data-x="' + v.x + '" data-y="' + v.y + '">Odepsat</button>' : '') + '</div>' };
    }
    function lObyvatel(id) {
      var o = clovek(id); if (!o) return null;
      var dum = budova(o.dum), pr = budova(o.prace || o.skola), s, n = ted(o);
      s = '<div class="m-osoba">' + portret(o, 84) + '<div class="m-fakta"><div>' + ik('lide', 20) + '<span>' + o.vek + ' ' + pl(o.vek, 'rok', 'roky', 'let') + (o.povolani ? ', ' + esc(o.povolani) : '') + '</span></div><div>' + smajl(o.nalada, 20) + '<span>' + naladaO(o) + '</span></div>' + (o.pes ? '<div>' + ik('srdce', 20) + '<span>má psa</span></div>' : '') + '</div></div>';
      if (n) s = '<div class="m-ted"><small>Právě teď</small><p>' + tx(n.text) + '</p>' + (n.duvod ? '<small class="proc">' + tx(n.duvod) + '</small>' : '') + '</div>' + s;
      if (o.veta) s += '<div class="m-bublina">' + tx(o.veta) + '</div>';
      var p = S.prani.find(function (z) { return z.kdo === o.id; });
      if (psani === o.id) s += '<form class="m-oddil" data-f="prejmenuj" data-id="' + o.id + '"><h3>Nové jméno</h3><input class="m-pole" name="j" maxlength="24" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" value="' + esc(o.jmeno) + '" aria-label="Nové jméno"><div class="m-rada"><button type="button" class="m-tl sv" data-a="nepsat">Zrušit</button><button type="submit" class="m-tl">Uložit</button></div></form>';
      else {
        s += '<div class="m-lide" style="margin-top:10px">' + (dum ? odkazB(dum, 'bydlí', 'domy') : '') + (pr ? odkazB(pr, o.prace ? 'pracuje' : 'chodí sem', 'prace') : '') + (p ? '<button class="m-clovek" data-a="prani">' + ik('prani', 26) + '<span><b>Má přání</b><small>' + tx(p.text) + '</small></span>' + ik('sipka', 20) + '</button>' : '') + '</div>';
        s += '<div class="m-rada"><button class="m-tl sv" data-a="prejmenovat" data-id="' + o.id + '">' + ik('tuzka', 20) + 'Přejmenovat</button><button class="m-tl" data-a="ukazClov" data-id="' + o.id + '">' + ik('spendlik', 20) + 'Ukaž na mapě</button></div>' + (V.sleduj ? '<div class="m-rada" style="margin-top:8px"><button class="m-tl zl" data-a="sleduj" data-id="' + o.id + '">' + ik('oko', 22) + 'Sledovat</button></div>' : '') + kPlan(o) + kBlizci(o);
      }
      return { h: esc(jmenoO(o)), t: s };
    }
    // co právě dělá (modul 30_den.js); bez něj aspoň podle S
    function ted(o) {
      var k = null, t = null; try { if (M.den) { if (M.den.popis) t = M.den.popis(S, o.id, S.now); else k = M.den.kde(S, o.id, S.now); } } catch (e) { t = k = null; }
      if (t && typeof t === 'object') return { text: t.veta || t.text || k && (k.veta || k.text), duvod: t.duvod || k && k.duvod, k: k };
      if (t || k && k.text) return { text: t || k.text, duvod: k && k.duvod, k: k };
      return null;
    }
    var planMem = {}, PLAN = {}; ('spi:Spánek|spi_dyl:Vyspává|spi_po:Odpolední šlofík|vstava:Vstávání a snídaně|ranodoma:Dopoledne doma|prace:Práce|doma_prace:Práce kolem domu|skola:Škola|obed:Oběd venku|obed_doma:Oběd doma|nakup:Nákup|volno:Volno|' +
      'vecere:Večeře|vecer:Večer mezi lidmi|doma_vecer:Večer doma|dvojice:S někým se sejde|stin:Doprovod|deti:Hraní venku|vyzvedni:Cesta pro děti|rodinne:S rodinou|venceni:Venčení|duchodce:Obchůzka po vsi').split('|').forEach(function (x) { x = x.split(':'); PLAN[x[0]] = [x[1], x[1]]; });
    function plan(o) {
      if (!M.den) return null; var d = new Date(S.now), k = o.id + d.getDate() + '.' + d.getHours(), l = planMem[o.id]; if (l && l.k === k) return l.p;
      var p = null, D0 = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
      try {
        if (M.den.cas) D0 = M.den.cas(S.now).t0;
        p = (M.den.program(S, o.id, S.now) || []).reduce(function (a, x) {
          var t = x.nazev || (PLAN[x.druh] || ['Něco podniká'])[0], z = a[a.length - 1];
          if (z && z.nazev === t) z.do = D0 + x.do * 6e4; else if (x.do - x.od >= 15) a.push({ od: D0 + x.od * 6e4, do: D0 + x.do * 6e4, nazev: t }); return a;
        }, []);
        if (p.length > 1 && /^Sp(ánek|í)/.test(p[0].nazev)) p.shift();
      } catch (e) { p = null; }
      planMem = {}; planMem[o.id] = { k: k, p: p }; return p;
    }
    function hod(ms) { var d = new Date(ms); return d.getHours() + ':' + ('0' + d.getMinutes()).slice(-2); }
    function kPlan(o) {
      var p = plan(o); if (!p || !p.length) return '';
      return '<div class="m-oddil"><h3>Dnešní den</h3><ol class="m-den">' + p.map(function (x) { var je = S.now >= x.od && S.now < x.do; return '<li class="' + (je ? 'je' : S.now >= x.do ? 'pryc' : '') + '"><small>' + hod(x.od) + '</small><span>' + tx(x.nazev) + '</span></li>'; }).join('') + '</ol></div>';
    }
    function kBlizci(o) {
      var rod2 = S.obyvatele.filter(function (z) { return z.id !== o.id && z.dum === o.dum; }), pr = (o.pratele || (M.den && M.den.pratele ? M.den.pratele(S, o.id) : []) || []).map(function (z) { return typeof z === 'string' ? clovek(z) : z && z.id ? clovek(z.id) : null; }).filter(function (z) { return z && rod2.indexOf(z) < 0; });
      return (rod2.length ? '<div class="m-oddil"><h3>Doma s' + NB + (o.zena ? 'ní' : 'ním') + '</h3><div class="m-lide">' + rod2.slice(0, 8).map(function (z) { return radekO(z); }).join('') + '</div></div>' : '') + (pr.length ? '<div class="m-oddil"><h3>Přátelé</h3><div class="m-lide">' + pr.slice(0, 6).map(function (z) { return radekO(z); }).join('') + '</div></div>' : '');
    }
    function naladaO(o) { var i = oblicej(o.nalada), z = o.zena; return ['', 'je ' + (z ? 'otrávená' : 'otrávený'), 'něco ' + (z ? 'jí' : 'mu') + ' chybí', 'ujde to', 'je ' + (z ? 'spokojená' : 'spokojený'), 'září štěstím'][i]; }
    function odkazB(b, co, i) { return '<button class="m-clovek" data-a="budova" data-id="' + b.id + '">' + ik(i, 26) + '<span><b>' + esc(T[b.t].nazev) + '</b><small>' + co + ' tady</small></span>' + ik('sipka', 20) + '</button>'; }
    function odmena(p) { var k = p.odmena, x = p.xp; return '<div class="m-odmena">' + (k ? '<span>' + ik('koruna', 19, 'm-minc') + '+' + cis(k) + '</span>' : '') + (x ? '<span>' + ik('hvezda', 19, 'm-minc') + '+' + x + '</span>' : '') + '</div>'; }
    function lPrani() {
      var s = '', dk = Object.keys(diky), l = S.prani.filter(function (p) { return !diky[p.id]; }).sort(function (a, b) { return (b.hotovo ? 1 : 0) - (a.hotovo ? 1 : 0); });
      dk.forEach(function (i) { var d = diky[i]; s += '<div class="m-prani diky" data-k="d' + esc(i) + '"><button data-a="obyvatel" data-id="' + d.o.id + '" aria-label="' + esc(jmenoO(d.o)) + '">' + portret(Object.assign({}, d.o, { nalada: 95 }), 52) + '</button><div><span class="kdo">' + esc(jmenoO(d.o)) + ' děkuje</span><p>' + tx(d.text) + '</p></div><div class="dal">' + odmena(d.p) + '</div></div>'; });
      l.forEach(function (p) {
        var o = clovek(p.kdo), c = '', t = p.cil && p.cil.druh !== 'vylepsi' && p.cil.druh !== 'prestav' && p.cil.t;
        if (!o) return;
        if (p.hotovo) c = '<button class="m-tl" data-a="splnit" data-id="' + esc(p.id) + '">Splnit přání</button>';
        else if (t && T[t]) c = procNe(T[t]) ? '<span class="m-popis">' + procNe(T[t]).d + '</span>' : '<button class="m-tl sv" data-a="vyberTyp" data-p="' + esc(p.id) + '" data-t="' + t + '">Postavit ' + esc(T[t].ctvrty || T[t].nazev) + '</button>';
        else if (t && D.POVRCHY[t]) c = '<button class="m-tl sv" data-a="naCestu" data-t="' + t + '">Kreslit cestu</button>';
        
        var od = p.hotovo ? '' : potvrd === 'odl' + p.id ? '<div class="m-otazka" style="margin-top:10px"><p>Odložit tohle přání? Za hodinu přijde jiné.</p><div class="m-rada"><button class="m-tl sv" data-a="nechat">Nechat</button><button class="m-tl" data-a="odlozAno" data-id="' + esc(p.id) + '">Odložit</button></div></div>' : '';
        s += '<div class="m-prani" data-k="' + esc(p.id) + '"><button data-a="obyvatel" data-id="' + o.id + '" aria-label="' + esc(jmenoO(o)) + '">' + portret(o, 52) + '</button><div><span class="kdo">' + esc(jmenoO(o)) + '</span><p>' + tx(p.text) + '</p></div><div class="dal">' + odmena(p) + (p.hotovo ? c : p.chce > 1 ? '<span class="m-popis">' + p.ma + ' z' + NB + p.chce + (p.stavi ? ', ' + (p.stavi === 1 ? 'jeden se' : p.stavi + ' se') + ' staví' : ' hotovo') + '</span>' : '') + '</div>' + (p.hotovo || od ? '' : '<div class="dal">' + (c || '<span></span>') + '<button class="m-odkaz tise" data-a="odloz" data-id="' + esc(p.id) + '">Odložit</button></div>') + (od ? '<div style="grid-column:1/3">' + od + '</div>' : '') + '</div>';
      });
      if (!s) s = '<div class="m-prazdno">' + ik('prani', 40) + (S.obyvatel ? 'Teď nikdo nic nechce. Užij si ten klid.' : 'Přání přijdou s prvními obyvateli. Postav jim domek.') + '</div>' + tip();
      return { h: 'Přání obyvatel', t: s };
    }
    function volbyP(p) { return (p.volby || []).map(function (v, i) { return v; }); }
    function lPribeh() {
      var p = S.pribeh; if (!p) return { h: 'Příběh', t: '<div class="m-prazdno">' + ik('kronika', 40) + 'Zrovna se nic neděje. Však ono zase něco přijde.</div>' };
      var muj = p.hlasy[kdo], jeho = p.hlasy[dru] != null, hot = p.stav === 'hotovo', s = '<div class="m-bublina" style="margin-top:4px">' + tx(p.uvod) + '</div>';
      if (hot) {
        var v = volbyP(p).find(function (z) { return z.id === p.vyhra; }), u = p.ucinek || {};
        s += '<div class="m-oddil"><h3>' + tx(v ? v.text : 'Rozhodnuto') + '</h3><p>' + tx(p.vysledek) + '</p><p class="m-popis" style="margin-top:8px">' + tx(p.veta || '') + '</p>' +
          '<div class="m-odmena" style="margin-top:12px;flex-wrap:wrap">' + (u.penize ? '<span>' + ik('koruna', 19, 'm-minc') + (u.penize > 0 ? '+' : '') + kc(u.penize) + '</span>' : '') + (u.xp ? '<span>' + ik('hvezda', 19, 'm-minc') + '+' + u.xp + '</span>' : '') + (u.nalada ? '<span>' + ik(u.nalada > 0 ? 'n4' : 'n2', 19, u.nalada > 0 ? 'm-n4' : 'm-n2') + 'nálada ' + (u.nalada > 0 ? '+' : '') + cis(u.nalada) + '</span>' : '') + '</div></div>';
        if (p.hlasy.teri != null && p.hlasy.miki != null) s += '<div class="m-cisla" style="grid-template-columns:1fr;margin-top:10px">' + ['teri', 'miki'].map(function (k) { var w = volbyP(p).find(function (z) { return z.id === p.hlasy[k]; }); return '<div>' + LIDE[k].j + '<b style="white-space:normal;text-align:right;font-size:14.5px">' + tx(w ? w.text : '') + '</b></div>'; }).join('') + '</div>';
      } else {
        s += volbyP(p).map(function (v) { var je = muj != null ? v.id === muj : v.id === chci; return '<button class="m-karta' + (je ? ' je' : muj != null ? ' mimo' : '') + '" data-a="chci" data-c="' + esc(v.id) + '" aria-pressed="' + je + '"><b>' + tx(v.text) + '</b>' + (v.cena ? '<small>bude stát ' + kc(v.cena) + '</small>' : '') + '</button>'; }).join('');
        if (muj == null) s += '<div class="m-rada"><button class="m-tl' + (chci == null ? ' ne' : '') + '" data-a="hlas">' + (chci == null ? 'Vyber jednu možnost' : 'Odhlasovat') + '</button></div>';
        s += '<p class="m-stavhl" style="--b:' + on.b + '"><i class="m-tecka"></i><span>' + tx(muj != null ? 'Tvůj hlas platí. Čeká se na ' + on.c4 + '.' : jeho ? on.j + ' už hlasoval' + rd('a', '') + '. Jak, to uvidíš, až se rozhodneš i ty.' : on.j + ' ještě nehlasoval' + rd('a', '') + '. Když se neshodnete, rozhodne mince.') + '</span></p>';
      }
      return { h: esc(p.nazev || 'Co s tím?'), t: s };
    }
    function lRadnice() {
      var s = '<div class="m-volba">' + [['nalada', 'Nálada'], ['cisla', 'Čísla'], ['spolu', 'Spolu'], ['kronika', 'Kronika']].concat(S.album && S.album.length || S.tajemstvi ? [['album', 'Album']] : []).map(function (z) { return '<button data-a="zalozka" data-t="' + z[0] + '" class="' + (zalozka === z[0] ? 'je' : '') + '">' + z[1] + '</button>'; }).join('') + '</div>', u = D.UROVNE[S.uroven] || {};
      if (zalozka === 'nalada') {
        s += '<div class="m-celk">' + smajl(S.nalada, 58) + '<div><h3>' + NALADA[oblicej(S.nalada)] + '</h3><p class="m-popis">Nálada ' + Math.round(S.nalada) + ' ze 100. ' + tx(S.nalada >= D.PRAH ? 'Noví lidé se sem stěhují rádi.' : 'Noví lidé zatím váhají.') + '</p></div></div><div class="m-oddil">';
        var nej = S.slozky.slice().sort(function (a, b) { return a.hodnota - b.hodnota; }).slice(0, 3).map(function (x) { return x.id; });
        s += S.slozky.map(function (x) { var h = x.hodnota, b = h >= 60 ? 'var(--zel)' : h >= 38 ? 'var(--zlt)' : '#CF6A4E'; return '<div class="m-slozka" data-k="' + x.id + '"><div>' + esc(x.nazev) + '<span>' + Math.round(h) + '</span></div><div class="m-pruh" style="--b:' + b + ';--h:' + (h / 100).toFixed(2) + '"><i></i></div>' + (x.rada && (h < 60 || nej.indexOf(x.id) >= 0 && h < 85) ? '<p>' + tx(x.rada) + '</p>' : '') + (x.kde && h < 60 && budova(x.kde) ? '<button class="m-odkaz" style="padding-left:0" data-a="ukazBud" data-id="' + esc(x.kde) + '">' + ik('spendlik', 18) + 'Ukaž kde</button>' : '') + '</div>'; }).join('') + '</div>' + tip();
      } else if (zalozka === 'cisla') {
        s += kDoby();
        var p = postup(), dalU = D.UROVNE[S.uroven + 1];
        s += '<div class="m-oddil" style="margin-top:0"><h3>' + esc(u.nazev || '') + ', úroveň ' + S.uroven + '<small>' + (dalU ? 'další je ' + esc(dalU.nazev) : 'nejvyšší') + '</small></h3><div class="m-pruh" style="--b:var(--zlt);--h:' + p.toFixed(3) + '"><i></i></div>' + (dalU ? '<p class="m-popis" style="margin-top:6px">Chybí ' + cis(chybiXp(S.uroven + 1)) + ' bodů. Přibývají za stavby, přání a spokojené lidi.</p>' : '') + '</div>';
        var sil = S.cesty.size;
        s += '<div class="m-cisla">' + [['Obyvatelé', S.obyvatel], ['Volná místa', S.volnychMist != null ? Math.max(0, S.kapacita - S.obyvatel) : 0], ['Bez práce', S.bezPrace], ['Příjem za h', kc(S.prijemH)], ['Budovy', S.budovy.filter(function (b) { return T[b.t].druh !== 'ozdoby'; }).length], ['Dílky cest', sil]].map(function (x) { return '<div>' + x[0] + '<b>' + x[1] + '</b></div>'; }).join('') + '</div>';
        if (S.obyvatele.length) s += '<div class="m-oddil"><h3>Obyvatelé<small>' + S.obyvatele.length + '</small></h3><div class="m-lide">' + S.obyvatele.slice(0, vic ? 999 : 6).map(function (o) { return radekO(o); }).join('') + '</div>' + (S.obyvatele.length > 6 && !vic ? '<button class="m-odkaz" data-a="vsichni">Ukázat všechny</button>' : '') + '</div>';
        s += '<div class="m-oddil"><h3>Nastavení</h3><button class="m-prep" role="switch" aria-checked="' + !!pam.tuzka + '" data-a="tuzka"><span>Tužka kreslí cesty<small>Apple Pencil kreslí, prsty posouvají mapu</small></span><i></i></button>' + (otocka() ? '<button class="m-odkaz" style="padding-left:0;margin-right:22px" data-a="vzhuruNohama">Otočit obraz vzhůru nohama</button>' : '') + '<button class="m-odkaz" style="padding-left:0" data-a="znovuPruvodce">Pustit průvodce znovu</button></div>';
      } else if (zalozka === 'spolu') {
        s += kSpolu();
      } else if (zalozka === 'album') s += kAlbum();
      else {
        var z = S.kronika ? S.kronika.slice(0, vic ? 400 : 40) : schranka().slice(0, 60);
        s += '<div class="m-rada" style="margin:0 0 16px">' + (radky() ? '<button class="m-tl sv" data-a="rust">' + ik('hodiny', 20) + 'Jak to rostlo</button>' : '') + (V.fotka ? '<button class="m-tl sv" data-a="pohlednice">' + ik('foto', 20) + 'Pohlednice</button>' : '') + '</div>';
        s += z.length ? z.map(function (m) { return '<div class="m-kron" data-k="' + esc(m.id || m.at + m.text) + '" style="--b:' + (LIDE[m.kdo] ? LIDE[m.kdo].b : '#C7A987') + '"><small>' + kdy(m.at, S.now) + (LIDE[m.kdo] && !S.kronika ? ', ' + LIDE[m.kdo].j : '') + '</small>' + tx(S.kronika ? m.text : kronTxt(m)) + (m.volba && m.text.indexOf(m.volba) < 0 ? '<small>' + tx('Rozhodli jste: ' + m.volba) + '</small>' : '') + (m.vety ? ['teri', 'miki'].map(function (k) { return m.vety[k] ? '<em>„' + esc(m.vety[k]) + '“ <small style="display:inline">' + LIDE[k].j + '</small></em>' : ''; }).join('') : '') + '</div>'; }).join('') + (S.kronika && S.kronika.length > 40 && !vic ? '<button class="m-odkaz" data-a="vsichni">Celá kronika</button>' : '') : '<div class="m-prazdno">' + ik('kronika', 40) + 'První stránka je ještě prázdná.</div>';
      }
      return { h: 'Radnice', t: s };
    }
    var vic = false, chci = null;
    function radky() { return ctx.radky ? ctx.radky() : window.__mesto && window.__mesto.sklad ? window.__mesto.sklad.radky : null; }
    // cesta čtyř dob a co chybí do další
    function kDoby() {
      if (!S.doba || !D.DOBY) return ''; var dal = D.DOBY[S.doba + 1], p = S.prechod, L = [1, 2, 3, 4];
      return '<ol class="m-doby">' + L.map(function (i) { return '<li class="' + (i < S.doba ? 'byla' : i === S.doba ? 'je' : '') + '"><span>' + M.scena(i, 'mala') + '</span>' + esc(D.DOBY[i].nazev) + '</li>'; }).join('') + '</ol>' +
        (dal ? (S.cesta_doby ? '<p class="m-popis">' + tx(p ? p.vyzva || 'Na dobu ' + dal.nazev + ' chybí už jen společný úkol.' : dal.nazev + ' přijde, až bude hotovo tohle:') + '</p><ul class="m-ukoly">' + S.cesta_doby.podminky.map(function (x) { return '<li class="' + (x.hotovo ? 'je' : '') + '"><i>' + (x.hotovo ? ik('fajfka', 16) : '') + '</i><span>' + tx(x.text) + '</span><small>' + (x.hotovo ? '' : x.chce === 1 ? '' : cis(x.ma) + ' z' + NB + cis(x.chce)) + '</small></li>'; }).join('') + '<li><i></i><span>Společný úkol</span></li></ul>' : '<p class="m-popis" style="margin:2px 0 16px">' + tx(p ? 'Na dobu ' + dal.nazev + ' už stačí společný úkol.' : dal.nazev + ' začne na úrovni ' + dal.od + ' společným úkolem.') + '</p>') + (p ? '<div class="m-rada" style="margin-bottom:14px"><button class="m-tl" data-a="prechod">Otevřít úkol</button></div>' : '') : kPosledni());
    }
    // ve čtvrté době: velký cíl je zámek, potom sbírka toho, co ještě chybí
    function kPosledni() {
      var z = S.budovy.find(function (b) { return b.t === 'zamek'; }), dp = X.doby && X.doby[3] || {};
      if (!z || !z.hotovo) return '<p class="m-popis" style="margin:2px 0 12px">' + tx(z ? z.stav === 'sbirka' ? 'Na zámek je vybráno ' + kc(z.sbirka.dano) + ' z ' + kc(z.sbirka.cil) + '.' : 'Zámek se staví. Lešení je vidět až od rybníka.' : dp.ukol_text || 'Zbývá poslední velký cíl: postavit zámek.') + '</p>' + (z && z.stav !== 'sbirka' ? '' : '<div class="m-rada" style="margin-bottom:14px"><button class="m-tl" ' + (z ? 'data-a="budova" data-id="' + z.id + '"' : 'data-a="vyberTyp" data-t="zamek"') + '>' + (z ? 'Přispět na zámek' : 'Zřícenina na kopci') + '</button></div>');
      var dr = D.ORDER.filter(function (i) { return T[i].druh !== 'ozdoby' && !T[i].voda; }), vy = S.budovy.filter(function (b) { return b.hotovo && (b.u >= 3 || b.vylepsi || b.vylepsuje); }), A = S.album || [], J = S.tajemstvi || [];
      return '<p class="m-popis">' + tx('Zámek stojí. Kdo chce mít všechno, tomu ještě zbývá:') + '</p><ul class="m-ukoly">' + [['Od každé stavby aspoň jedna', dr.filter(function (i) { return pocet(i) > 0; }).length, dr.length], ['Stavby se třemi hvězdami', vy.filter(function (b) { return b.u >= 3; }).length, vy.length], ['Přivítaní vzácní hosté', A.filter(function (x) { return x.videno; }).length, A.length], ['Odhalená tajemství', J.filter(function (x) { return x.odhaleno; }).length, J.length]].filter(function (x) { return x[2]; }).map(function (x) { var h = x[1] >= x[2]; return '<li class="' + (h ? 'je' : '') + '"><i>' + (h ? ik('fajfka', 16) : '') + '</i><span>' + x[0] + '</span><small>' + (h ? '' : cis(x[1]) + ' z' + NB + cis(x[2])) + '</small></li>'; }).join('') + '</ul>';
    }
    function kAlbum() {
      var a = S.album || [], t = S.tajemstvi || [], v = a.filter(function (x) { return x.videno; }).length, o = t.filter(function (x) { return x.odhaleno; }).length, s = '';
      function k(x, je, n, z) { return '<li class="' + (je ? 'je' : '') + '" data-k="' + x.id + '"><b>' + (je ? esc(x.nazev) : n) + '</b>' + (je ? '<p>' + tx(rod(x.veta || '')) + '</p><small>' + (x.at ? kdy(x.at, S.now) : '') + (LIDE[x.kdo] ? ', ' + z + rk(x.kdo, 'a ', ' ') + LIDE[x.kdo].j : '') + '</small>' : '') + '</li>'; }
      if (a.length) s += '<div class="m-oddil" style="margin-top:4px"><h3>Vzácní hosté<small>' + v + ' z' + NB + a.length + '</small></h3><ul class="m-album">' + a.filter(function (x) { return x.videno; }).map(function (x) { return k(x, 1, '', 'přivítal'); }).join('') + '</ul>' + (v < a.length ? '<p class="m-popis">' + (v ? 'Další ještě přijdou.' : 'Občas někdo projde kolem. Stačí ho pozdravit.') + '</p>' : '') + '</div>';
      if (t.length) s += '<div class="m-oddil"><h3>Tajemství<small>' + o + ' z' + NB + t.length + '</small></h3><ul class="m-album">' + t.filter(function (x) { return x.odhaleno; }).map(function (x) { return k(x, 1, '', 'odhalil'); }).join('') + '</ul><p class="m-tajne" aria-label="Neodhalená: ' + (t.length - o) + '">' + new Array(t.length - o + 1).join('<span>?</span>') + '</p><p class="m-popis">' + (o < t.length ? 'Kde hledat, to nikdo neřekne.' : 'Víte všechno.') + '</p></div>';
      return s;
    }
    function kSpolu() {
      var P = S.spolu, st = function (k) { return ((S.hraci.teri.st || {})[k] || 0) + ((S.hraci.miki.st || {})[k] || 0); }, moje = S.budovy.filter(function (b) { return LIDE[b.kdo]; });
      var st1 = moje.filter(function (b) { return T[b.t].druh !== 'ozdoby'; }).sort(function (a, b) { return b.at - a.at; });
      var R = P ? [['Stavby', P.postaveno], ['Splněná přání', P.prani], ['Rozhodnuté příběhy', P.pribehu], ['Z toho shoda', P.shod], ['Slavnosti', P.slavnosti], ['Přivítaní hosté', P.hostu]] : [['Stojí budov', st1.length], ['Splněná přání', st('prani')], ['Dílky cest', st('cest')]];
      var s = '<p class="m-popis" style="margin-bottom:4px">Tohle všechno je společná práce.</p><div class="m-cisla">' + R.map(function (x) { return '<div>' + x[0] + '<b>' + cis(x[1]) + '</b></div>'; }).join('') + '</div>';
      if (S.slavi) s += '<div class="m-tip">' + ik('spolecne', 24) + '<p><b>' + esc(S.slavi.nazev) + '</b><br>' + tx(rod(S.slavi.veta || '')) + '</p></div>';
      if (S.slavnost) s += '<div class="m-oddil"><h3>Slavnost<small>' + (S.slavnost.plno ? 'svítí lampiony' : 'ještě ' + doba((S.slavnost.konec - S.now) / 1000)) + '</small></h3><button class="m-clovek" data-a="slavnost">' + ik('spolecne', 34) + '<span><b>' + esc(S.slavnost.nazev) + '</b><small>Vybráno ' + kc(S.slavnost.dano) + ' z' + NB + kc(S.slavnost.cil) + '</small></span>' + ik('sipka', 20) + '</button></div>';
      if (S.vzkazy) s += '<div class="m-oddil"><h3>Vzkazy na mapě<small>' + S.vzkazy.length + ' z' + NB + '6</small></h3>' + (S.vzkazy.length ? '<div class="m-lide">' + S.vzkazy.map(function (v) { return '<button class="m-clovek" data-k="' + v.id + '" data-a="vzkaz" data-id="' + v.id + '" style="--b:' + LIDE[v.kdo].b + ';min-height:50px"><i class="m-tecka"></i><span>' + tx(v.text) + '</span></button>'; }).join('') + '</div>' : '') + '<div class="m-rada" style="margin-top:10px"><button class="m-tl sv" data-a="chciPsat">' + ik('tuzka', 20) + 'Nechat vzkaz pro ' + on.c4 + '</button></div></div>';
      s += '<div class="m-oddil"><h3>Stavby jen pro dva</h3><div class="m-lide">' + ['kostel', 'radnice', 'zamek'].filter(function (id) { return S.budovy.some(function (z) { return z.t === id; }) || videt(T[id]) || id === 'zamek'; }).map(function (id) {
        var t = T[id], b = S.budovy.find(function (z) { return z.t === id; }), x = b && dva(b, t), c;
        c = !b ? (!lzeStavet(t) ? 'Odemkne se na úrovni ' + t.uroven : 'Můžete začít, stojí ' + kc(t.cena)) : b.hotovo ? 'Stojí!' : x.zb > 0 ? 'Vybráno ' + kc(x.c - x.zb) + ' z ' + kc(x.c) : 'Staví se';
        return '<button class="m-clovek" data-k="' + id + '" data-a="' + (b ? 'budova' : 'vyberTyp') + '" data-id="' + (b ? b.id : '') + '" data-t="' + id + '"><div style="width:64px;flex:none">' + '<div class="m-obr" style="height:54px;margin:0" data-obr="' + id + '"></div></div><span><b>' + t.nazev + '</b><small>' + tx(c) + '</small></span>' + ik(!b && !lzeStavet(t) ? 'zamek' : 'sipka', 20) + '</button>';
      }).join('') + '</div></div>';
      if (st1.length) s += '<div class="m-oddil"><h3>Kdo co postavil</h3><div class="m-lide">' + st1.slice(0, 8).map(function (b) { var L = LIDE[b.kdo], sp = T[b.t].spol; return '<button class="m-clovek" data-k="kp' + b.id + '" data-a="budova" data-id="' + b.id + '" style="--b:' + (sp ? '#8A6A4E' : L.b) + ';min-height:50px"><i class="m-tecka"></i><span><b>' + esc(T[b.t].nazev) + '</b></span><small>' + (sp ? 'spolu' : L.j) + ', ' + kdy(b.at, S.now) + '</small></button>'; }).join('') + '</div></div>';
      return s;
    }

    function otevri(d, o, nech) {
      if (d === 'radnice' || d === 'prani') tipOd++;
      if (rezim) konecRezimu();
      o = o || {}; if (list && nech) zasob.push(list); else if (!nech) zasob = [];
      if (zasob.length > 8) zasob.shift();
      list = { d: d, id: o.id }; potvrd = null; psani = null; if (d !== 'prani') diky = {};
      el.telo.scrollTop = 0; kresliHned();
      var z = ui.querySelector('.m-zbozi'); if (z) z.scrollLeft = 0;
      oznac(); posunStred(); if (d === 'budova') doZaberu(o.id);
    }
    // karta nesmí zakrýt budovu, o které mluví
    function doZaberu(id) {
      if (!V.nadBudovou || !V.jdiNa) return; var p; try { p = V.nadBudovou(id); } catch (e) { return; } if (!p) return;
      var x0 = siroky ? el.list.offsetLeft + el.list.offsetWidth + 60 : 40, y1 = siroky ? window.innerHeight - 80 : window.innerHeight - el.list.offsetHeight - 60; var b = budova(id); if (b && !siroky && V.kamera) y1 -= (b.w + b.h) * 12 * (V.kamera.z || 1);   // velké stavbě ať je vidět i pata, ne jen střecha
      if (p.x < x0 || p.x > window.innerWidth - 40 || p.y < 90 || p.y > y1) V.jdiNa(id);
    }
    function zpetList() { if (zasob.length) { list = zasob.pop(); potvrd = null; psani = null; el.telo.scrollTop = 0; kresliHned(); oznac(); posunStred(); } else zavri(); }
    function zavri() { if (!list) return; list = null; zasob = []; potvrd = null; psani = null; diky = {}; vic = false; if (document.activeElement && ui.contains(document.activeElement)) document.activeElement.blur(); kresliHned(); oznac(); posunStred(); }
    function oznac() { if (V.oznac) V.oznac(list && list.d === 'budova' ? list.id : null); }
    // střed mapy patří do volné plochy; hýbat jen když se plocha opravdu změnila
    function posunStred() {
      if (!V.posunStred) return; var dx = 0, dy = 0;
      if (list && !rezim) { if (siroky) dx = Math.round((el.list.offsetLeft + el.list.offsetWidth) / 2); else dy = -Math.round((el.list.offsetHeight - 84) / 2); }   // nahoře zakrývá mapu lišta
      else if (rezim && !siroky) dy = -Math.round(el.rezim.offsetHeight / 2);
      var k = dx + ',' + dy; if (k === prekryte) return; prekryte = k; V.posunStred(dx, dy);
    }
    function kList() {
      var d = list, x; if (!d) return null;
var F = { stavet: lStavet, prani: lPrani, radnice: lRadnice, pribeh: lPribeh, budova: lBudova, obyvatel: lObyvatel, typ: lTyp, prechod: lPrechod, slavnost: lSlavnost, host: lHost, zricenina: lZricenina, vzkaz: lVzkaz }[d.d];
      return F ? F(d.id) : null;
    }

    /* ───── stavění a cesty ───── */
    function zacniStavbu(t, o) {
      var p = o || {}, cl = p.prani ? mistoPrani(p.prani) : null, pc = p.prani && p.prani.cil && p.prani.cil.druh === 'pocet' ? p.prani : null, st = p.x == null ? volneMisto(t, p.prani) : { x: p.x, y: p.y, o: p.o };
      if (!st) return hlaska(lze(t, 0, 0, 0) && procNe(T[t]) ? procNe(T[t]).v : 'Pro ' + (T[t].ctvrty || T[t].nazev) + ' teď není místo. ' + (D.UROVNE[S.uroven + 1] ? 'Něco přesuň, nebo počkej, až se vaše země zvětší.' : 'Něco přesuň nebo zbourej, případně přestav malý dům na větší.'), 'krizek');
      var zpetK = p.id ? null : { kat: kat };
      list = null; zasob = []; potvrd = null; diky = {};
      rezim = { d: 'umisti', t: t, x: st.x, y: st.y, o: st.o || 0, id: p.id || null, zpetK: zpetK, cil: cl, zPrani: !!p.prani, pocet: pc && pc.id };
      if (V.rezim) V.rezim('umisti'); if (V.oznac) V.oznac(cl ? cl.b.id : null); if (V.okruh) V.okruh(cl ? { x: cl.b.x, y: cl.b.y, w: cl.b.w, h: cl.b.h, r: cl.r } : null);
      over(); kresliHned(); posunStred();
      if (V.jdi) V.jdi(st.x + rozmer(t, rezim.o).w / 2, st.y + rozmer(t, rezim.o).h / 2);
    }
    function rozmer(t, o) { var a = T[t]; return o ? { w: a.h, h: a.w } : { w: a.w, h: a.h }; }
    function stredMapy() {
      var c = { x: 24, y: 24 }; try {
        if (V.naPole) { var r0 = koren.getBoundingClientRect(), sx = siroky && list ? (el.list.offsetLeft + el.list.offsetWidth) / 2 : 0; var p = V.naPole(r0.left + r0.width / 2 + sx, r0.top + r0.height * (list && !siroky ? .3 : .45)); if (p) c = { x: p.x, y: p.y }; }
      } catch (e) {} return c;
    }
    // návrh místa počítá Mesto.sim.navrhMista (vždy projde lze); null = teď se nevejde nikam
    function volneMisto(t, prani, u) { var o = {}; if (prani) o.prani = prani.id; else if (u) o.stred = u; else if (T[t].druh !== 'ozdoby' && !pruv) o.stred = stredMapy(); return M.sim.navrhMista(S, t, o); }
    function over() {
      if (!rezim) return;
      if (rezim.d === 'umisti') {
        rezim.duvod = lze(rezim.t, rezim.x, rezim.y, rezim.o, rezim.id) || null;
        rady();
        if (V.nahled) V.nahled({ typ: rezim.t, x: rezim.x, y: rezim.y, o: rezim.o, ok: !rezim.duvod });
      } else if (V.nahled) V.nahled(rezim.pole.length ? { typ: rezim.druh === 'guma' ? null : rezim.druh, pole: rezim.pole, ok: rezim.druh === 'guma' || cenaCest() <= S.penize } : null);
    }
    function mezera(a, b) { return Math.max(0, a.x - (b.x + b.w), b.x - (a.x + a.w), a.y - (b.y + b.h), b.y - (a.y + a.h)); }
    // kde se přání splní: vedle budovy (3 pole) nebo blízko domu či práce toho, kdo si přeje (5 polí)
    function mistoPrani(p) {
      var c = p && p.cil, b, o; if (!c) return null;
      if (p.kde && (b = budova(p.kde.id))) return { b: b, r: p.kde.okruh };
      if (c.druh === 'postav' && c.u) { b = S.budovy.find(function (z) { return z.t === c.u && z.hotovo; }); return b ? { b: b, r: 3, typ: c.u } : null; }
      if (c.druh === 'blizko' && (o = clovek(p.kdo))) { b = budova(c.okoli === 'prace' ? o.prace || o.skola : o.dum); return b ? { b: b, r: 5 } : null; }
      return null;
    }
    // dílky cest spojené s příjezdovou (stejně jako ve výpočtech); přepočítá se, jen když se cesty změní
    var sitS = null, sitC = null, sitN = -1;
    function sit() {
      if (sitC === S.cesty && sitN === S.cesty.size) return sitS; sitC = S.cesty; sitN = S.cesty.size; sitS = null;
      var Zt = S._ && S._.Z && S._.Z.ter, v = Zt && Zt.vjezd; if (!v || !cestaNa(v.x, v.y)) return null;
      var o = {}, f = [[v.x, v.y]], q, i, k; o[v.x + '.' + v.y] = 1;
      while (f.length) { q = f.pop(); for (i = 0; i < 4; i++) { var a = q[0] + [1, -1, 0, 0][i], b = q[1] + [0, 0, 1, -1][i]; k = a + '.' + b; if (!o[k] && cestaNa(a, b)) { o[k] = 1; f.push([a, b]); } } }
      return sitS = o;
    }
    function uSpojene(x, y, w, h) { var o = sit(), i; if (!o) return uCesty(x, y, w, h); for (i = 0; i < w; i++) if (o[(x + i) + '.' + (y - 1)] || o[(x + i) + '.' + (y + h)]) return true; for (i = 0; i < h; i++) if (o[(x - 1) + '.' + (y + i)] || o[(x + w) + '.' + (y + i)]) return true; return false; }
    function uCesty(x, y, w, h) { for (var i = 0; i < w; i++) if (cestaNa(x + i, y - 1) || cestaNa(x + i, y + h)) return true; for (i = 0; i < h; i++) if (cestaNa(x - 1, y + i) || cestaNa(x + w, y + i)) return true; return false; }
    function zbyvaPrani(p) { return p.chce - p.ma - (p.stavi || 0); }
    function rady() {
      var t = T[rezim.t], z = rozmer(rezim.t, rezim.o), ja2 = { x: rezim.x, y: rezim.y, w: z.w, h: z.h }, c = rezim.cil, m; rezim.mimo = false; rezim.rada = t.spol && !rezim.id ? 'Založení je zdarma, ' + kc(t.cena) + ' se vybere potom.' : 'Tady se to hodí.';
      if (rezim.pocet && !(t.obyv || t.prijem || t.lidi)) { var pr1 = S.prani.find(function (q) { return q.id === rezim.pocet; }); if (pr1) { rezim.rada = 'Tady se přání splní. Chybí ještě ' + Math.max(1, zbyvaPrani(pr1)) + '.'; return; } }
      if (c) {
        m = c.typ ? S.budovy.some(function (b) { return b.t === c.typ && b.hotovo && mezera(b, ja2) <= c.r; }) : mezera(c.b, ja2) <= c.r;
        rezim.mimo = !m; rezim.rada = m ? 'Tady se přání splní.' : 'Na přání je to daleko. Posuň to blíž ke značce.'; return;
      }
      if ((t.obyv || t.prijem) && !uSpojene(ja2.x, ja2.y, z.w, z.h)) { rezim.mimo = true; rezim.rada = uCesty(ja2.x, ja2.y, z.w, z.h) ? 'Tahle cesta není spojená s příjezdovou.' : 'Nevede sem cesta. ' + (t.obyv ? 'Lidé by šli blátem.' : 'Vydělá to míň.'); return; }
      if (t.lidi) { var n = 0, cx = ja2.x + z.w / 2, cy = ja2.y + z.h / 2; S.budovy.forEach(function (b) { if (b.obyv.length && Math.hypot(b.x + b.w / 2 - cx, b.y + b.h / 2 - cy) <= D.DOSAH) n += b.obyv.length; }); rezim.mimo = n < t.lidi * .6; rezim.rada = 'V okolí ' + (n === 1 ? 'bydlí 1 člověk' : n > 1 && n < 5 ? 'bydlí ' + n + ' lidé' : 'bydlí ' + n + ' lidí') + ', ideální je ' + t.lidi + '.'; }
    }
    function cenaCest() { return rezim.druh === 'guma' ? 0 : rezim.pole.length * D.POVRCHY[rezim.druh].cena; }
    function cestaNa(x, y) { var c = S.cesty, k = x + '.' + y; return c.get ? c.get(k) : c[k]; }
    function hodiSe(x, y) {
      if (x < 0 || y < 0 || x >= D.N || y >= D.N) return false;
      if (rezim.druh === 'guma') return !!cestaNa(x, y);
      if (cestaNa(x, y) === rezim.druh) return false;
      if (M.sim && S._) return !M.sim.lzeCestu(S, rezim.druh, x, y);
      return !S.budovy.some(function (b) { return x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h; });
    }
    function zacniCesty(druh) {
      list = null; zasob = []; rezim = { d: 'cesty', druh: druh || pam.druh || 'cesta', pole: [], tahy: [], zivy: 0 };
      if (rezim.druh !== 'guma' && (!D.POVRCHY[rezim.druh] || D.POVRCHY[rezim.druh].uroven > uSt())) rezim.druh = D.POVRCHY.cesta.uroven <= uSt() ? 'cesta' : 'pesina';
      if (V.oznac) V.oznac(null); if (V.rezim) V.rezim('cesta'); over(); kresliHned(); posunStred();
    }
    function tahCest(pole, hotovo) {
      // pole = všechny dlaždice jednoho tahu; předchozí tahy zůstávají
      var z = {}, zaklad = rezim.pole.slice(0, rezim.zivy), p;
      zaklad.forEach(function (a) { z[a[0] + '.' + a[1]] = 1; });
      for (var i = 0; i < pole.length; i++) { p = pole[i]; var k = p[0] + '.' + p[1]; if (!z[k] && hodiSe(p[0], p[1])) { z[k] = 1; zaklad.push([p[0], p[1]]); } }
      if (hotovo && zaklad.length > rezim.zivy) { rezim.tahy.push(rezim.zivy); rezim.zivy = zaklad.length; }
      rezim.pole = zaklad;
    }
    function konecRezimu() { rezim = null; if (V.nahled) V.nahled(null); if (V.okruh) V.okruh(null); if (V.oznac) V.oznac(null); if (V.rezim) V.rezim('pohyb'); }
    function kRezim() {
      if (!rezim) return null; var s;
      if (rezim.d === 'umisti') {
        var t = T[rezim.t], ne = rezim.duvod;
        var muzeDar = !rezim.id && !t.spol && t.druh !== 'ozdoby' && S.vzkazy;
        s = '<div class="nad"><h3>' + (rezim.id ? 'Přesouváš ' + esc(t.ctvrty || t.nazev) : esc(t.nazev)) + '</h3>' + (rezim.id ? '' : mk(t.spol ? t.cena : t.cena)) + '</div>' +
          '<div class="stav ' + (ne ? 'ne' : rezim.mimo ? '' : 'ano') + '">' + ik(ne ? 'krizek' : rezim.mimo ? 'spendlik' : 'fajfka', 18) + '<span>' + tx(ne || rezim.rada) + '</span></div>' + (muzeDar ? '<button class="m-dar' + (rezim.dar ? ' je' : '') + '" data-a="dar" aria-pressed="' + !!rezim.dar + '">' + ik('darek', 20) + '<span>' + (rezim.dar ? 'Bude to dárek pro ' : 'Dát jako dárek pro ') + on.c4 + '</span><i></i>' + '</button>' : '') +
          '<div class="m-tri"><button class="m-tl sv" data-a="zrus" aria-label="Zrušit">' + ik('krizek', 22) + (siroky ? 'Zrušit' : '') + '</button><button class="m-tl sv" data-a="otoc">' + ik('otocit', 22) + 'Otočit</button><button class="m-tl' + (ne ? ' ne' : '') + (bezi.postav || bezi.presun ? ' ceka' : '') + '" data-a="postav">' + ik('fajfka', 22) + (rezim.id ? 'Přesunout' : t.spol ? 'Založit' : 'Postavit') + '</button></div>';
      } else {
        var c = cenaCest(), n = rezim.pole.length, g = rezim.druh === 'guma', malo = c > S.penize;
        s = '<div class="m-druhy">' + ['cesta', 'dlazba', 'pesina'].map(function (d) { var p = D.POVRCHY[d], z = p.uroven > uSt(); return '<button data-a="druh" data-t="' + d + '" class="' + (rezim.druh === d ? 'je' : '') + '" aria-pressed="' + (rezim.druh === d) + '">' + ik(z ? 'zamek' : d, 26) + p.nazev + '<small>' + (z ? 'od úrovně ' + p.uroven : p.cena + NB + 'Kč') + '</small></button>'; }).join('') +
          '<button data-a="druh" data-t="guma" class="' + (g ? 'je' : '') + '" aria-pressed="' + g + '">' + ik('guma', 26) + 'Mazat<small>zdarma</small></button></div>' +
          '<div class="stav' + (malo ? ' ne' : '') + '">' + (malo ? ik('krizek', 18) : '') + '<span>' + tx(malo ? 'Chybí vám ' + kc(c - S.penize) + '.' : n ? n + ' ' + pl(n, 'dílek', 'dílky', 'dílků') + (g ? ' ke smazání' : ' za ' + kc(c)) : pam.tuzka ? 'Kresli tužkou, prstem posouvej mapu.' : g ? 'Přejeď po cestě, kterou chceš smazat.' : 'Kresli prstem po mapě. Dvěma prsty ji posuneš.') + '</span></div>' +
          '<div class="m-tri"><button class="m-tl sv" data-a="zrus" aria-label="' + (n ? 'Zahodit' : 'Zavřít') + '">' + ik('krizek', 22) + (siroky ? n ? 'Zahodit' : 'Zavřít' : '') + '</button><button class="m-tl ' + (n ? 'sv' : 'ne') + '" data-a="zpetTah">' + ik('otocit', 22) + 'O' + NB + 'tah zpět</button><button class="m-tl' + (!n || malo ? ' ne' : g ? ' pozor' : '') + (bezi.cesta ? ' ceka' : '') + '" data-a="polozit">' + ik('fajfka', 22) + (g ? 'Smazat' : 'Položit') + '</button></div>';
      }
      return s;
    }

    /* ───── průvodce ───── */
    var K0 = {
      vyber: { n: 'Vyber první peníze', t: 'Vydělává se tu, i když hru zavřeš. Klepni na minci nebo na tlačítko.', kam: 'vybrat', ceka: 'vyber' },
      postav: { n: 'Postav střechu nad hlavou', t: 'Klepni na Stavět a něco vyber. Dobré místo najdeme.', kam: 'stavet', ceka: 'postav' },
      cesta: { n: 'Vyšlapej pěšinu', t: 'Klepni na Cesty a táhni prstem ke dveřím. Bez cesty se chodí blátem.', kam: 'cesty', ceka: 'cesta' },
      prani: { n: 'Podívej se na přání', t: 'Lidé si občas o něco řeknou. Za splněné přání se odmění.', kam: 'prani', ceka: 'prani' },
      kamera: { n: 'Rozhlédni se', t: 'Posuň mapu prstem a dvěma prsty si ji přibliž.', ceka: 'kamera' }
    }, KROKY = [];
    // kdo přijde do rozběhlého města, dostane jen tři kroky; peníze jen když je co vybrat
    function poradiKroku() { var cizi = S.budovy.filter(function (b) { return b.kdo === dru; }).length > 0 || ((S.hraci[dru].st || {}).vyberu || 0) > 0; KROKY = (cizi ? ['kamera', 'postav', 'prani'] : kVyberu() >= 5 ? ['vyber', 'postav', 'cesta', 'prani', 'kamera'] : ['kamera', 'postav', 'cesta', 'vyber', 'prani']).map(function (k) { return K0[k]; }); }
    var pruv = null;
    function krok(co) { if (!pruv) return; var k = KROKY[pruv.i].ceka; if (co === k || k === 'vyber' && co === 'vybervse') { pruv.i++; if (pruv.i >= KROKY.length) { konecPruvodce(); za(500, function () { hlaska('To je vše. Zbytek už zvládneš ' + r('sama', 'sám') + '.', 'srdce'); }); } else uloz({ krok: pruv.i }); kresli(); } }
    function konecPruvodce() { pruv = null; uloz({ pruvodce: 1, krok: 0 }); doUctu(); kresli(); }
    function naMinci() { // první krok: ať je mince opravdu vidět
      if (!pruv || pruv.ukazal || okno || KROKY[pruv.i].kam !== 'vybrat' || !V.jdiNa) return; pruv.ukazal = 1; za(1400, naMinci2);
    }
    function naMinci2() {
      if (!pruv || okno || rezim || list || KROKY[pruv.i].kam !== 'vybrat') return; if (document.documentElement.classList.contains('prijezd')) return za(1000, naMinci2); var b = S.budovy.slice().sort(function (a, c) { return (c.vybrat || 0) - (a.vybrat || 0); })[0], p = b && b.vybrat && V.nadBudovou ? V.nadBudovou(b.id) : null;
      if (p && (p.x < (siroky ? 130 : 40) || p.x > window.innerWidth - 40 || p.y < 270 || p.y > window.innerHeight - 200)) V.jdiNa(b.id);
    }
    function kPruvodce() {
      if (!pruv || okno || list || film || sleduji) return ''; var k = KROKY[pruv.i]; if (rezim && k.ceka !== 'postav' && k.ceka !== 'cesta') return '';
      var txt = rezim ? (rezim.d === 'umisti' ? 'Prstem to můžeš posunout. Když svítí zeleně, klepni na Postavit.' : 'Táhni prstem, třeba od staré cesty. Pak klepni na Položit.') : k.t;
      return '<b>' + k.n + '</b><p>' + tx(txt) + '</p><div class="pata"><span class="m-kroky" role="img" aria-label="Krok ' + (pruv.i + 1) + ' z ' + KROKY.length + '">' + KROKY.map(function (x, i) { return '<i class="' + (i <= pruv.i ? 'je' : '') + '"></i>'; }).join('') + '</span><span><button class="m-odkaz" data-a="preskocit" style="color:var(--tlum)">Přeskočit</button>' + (k.ceka === 'kamera' || k.ceka === 'vyber' ? '<button class="m-odkaz" data-a="dalKrok">Dál' + ik('sipka', 18) + '</button>' : '') + '</span></div>';
    }

    /* ───── velká okna ───── */
    var NAZVY = (X.pojmenovani && X.pojmenovani.length ? X.pojmenovani.map(rod) : ['Ťukov', 'Dolní Pohoda', 'Lipová Náves', 'Kachní Lhota']), nazvyOd = tipOd % NAZVY.length;
    function kOkno() {
      if (!okno) return ''; var s;
      if (okno.d === 'zalozeni') {
        var naz = []; for (var i = 0; i < 4; i++) naz.push(NAZVY[(nazvyOd + i) % NAZVY.length]);
        return '<div class="m-krajina">' + ilu('uvod-3', 1, 'zalozeni') + '</div><div class="m-zalozeni" style="position:relative"><div class="m-nadpis"><h2>Jak se tu bude říkat?</h2><p>' + tx('Bude to vaše společné místo. ' + on.j + ' tu bude hospodařit s tebou.') + '</p></div><form data-f="zaloz"><div class="m-velka"><div><input name="j" maxlength="22" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" placeholder="Název" aria-label="Název městečka"></div></div>' +
          '<div class="m-kopec"><span class="m-popis">Nebo si vyber nápad</span><div class="m-napady">' + naz.map(function (n) { return '<button type="button" data-a="napad" data-t="' + n + '">' + n + '</button>'; }).join('') + '<button type="button" data-a="dalsiNapady" aria-label="Další nápady">' + ik('otocit', 20) + 'Jiné</button></div><button type="submit" class="m-tl' + (bezi.zaloz ? ' ceka' : '') + '" style="width:100%">Zatlouct ceduli</button></div></form></div>';
      }
      if (okno.d === 'povyseni') {
        var u = D.UROVNE[okno.u] || {}, por = X.poradi && X.poradi[okno.u] || {}, nove = D.ORDER.map(function (i) { return T[i]; }).filter(function (t) { return t.uroven > okno.od && t.uroven <= okno.u && lzeStavet(t); }), ob = u.oblast && D.UROVNE[okno.od] && u.oblast > D.UROVNE[okno.od].oblast;
        var vid = nove.slice().sort(function (a, b) { return (b.spol ? 1e9 : b.cena) - (a.spol ? 1e9 : a.cena); }).slice(0, 3);
        return '<div class="m-papir m-povys"><div class="m-velka"><div><span>' + esc(S.jmeno) + '<small>' + esc(por.titul || u.nazev || '') + '</small></span></div></div><h2 style="margin-top:12px">Úroveň ' + okno.u + '!</h2><p class="m-popis">' + tx((por.text ? rod(por.text) : 'Povedlo se vám to spolu.') + (ob ? ' Stavět můžete i dál od návsi.' : '')) + '</p>' +
          (vid.length ? '<div class="noveveci">' + vid.map(function (t) { return '<div>' + obr(t.id) + esc(t.nazev) + '</div>'; }).join('') + '</div>' + (nove.length > 3 ? '<p class="m-popis" style="margin:-8px 0 16px">a ' + pl(nove.length - 3, 'ještě jedna novinka', 'další ' + (nove.length - 3) + ' novinky', 'dalších ' + (nove.length - 3) + ' novinek') + ' v' + NB + 'nabídce</p>' : '') : '<div style="height:16px"></div>') +
          (S.prechod && okno.u > uSt() ? '<p class="m-popis" style="margin-bottom:14px">' + tx('Nová doba je na dosah. Otevře ji společný úkol.') + '</p><button class="m-tl" style="width:100%" data-a="kDobe">Podívat se</button><button class="m-tl sv" style="width:100%;margin-top:8px" data-a="zavriOkno">Potom</button></div>' : '<button class="m-tl" style="width:100%" data-a="zavriOkno">Stavíme dál</button></div>');
      }
      if (okno.d === 'navrat') return '<div class="m-papir"><h2>' + tx('Když jsi tu ' + r('nebyla', 'nebyl')) + '</h2><p class="m-popis">' + tx(okno.uvod) + '</p><ul class="m-udalosti">' + okno.l.map(function (x) { return '<li><span class="ik">' + (x.o ? portret(x.o, 36) : ik(x.i, 22)) + '</span><span>' + tx(x.t) + '</span></li>'; }).join('') + '</ul>' + (okno.v >= 5 ? '<button class="m-tl zl" style="width:100%" data-a="vybervse">' + ik('koruna', 24) + 'Vybrat ' + kc(okno.v) + '</button><button class="m-tl sv" style="width:100%;margin-top:8px" data-a="zavriOkno">Jen se rozhlédnu</button>' : '<button class="m-tl" style="width:100%" data-a="zavriOkno">Jdu na to</button>') + '</div>';
      if (okno.d === 'uvod') {
        var U = (X.uvod_hry || [])[okno.k] || { nadpis: ['Konec cesty', 'První oheň', 'Tady to bude'][okno.k], text: ['Krytý vůz vrznul a zastavil. Dál už je jen louka, rybník a zřícenina na kopci.', 'Vyložili jste hrnec, dvě deky a pilu. Z rybníka vás pozorovala žába.', 'Nejdřív pár stanů a srub. Pak víska. A jednou možná spravíte i ten zámek.'][okno.k] };
        return '<div class="m-uvod">' + ilu('uvod-' + (okno.k + 1), 1, 'uvod' + okno.k) + '<div class="m-uvodtext"><h2>' + tx(U.nadpis) + '</h2><p>' + tx(rod(U.text)) + '</p><div class="pata"><span class="m-kroky">' + [0, 1, 2].map(function (i) { return '<i class="' + (i <= okno.k ? 'je' : '') + '"></i>'; }).join('') + '</span><span><button class="m-odkaz tise" data-a="preskocUvod">Přeskočit</button></span></div><button class="m-tl" data-a="dalUvod">' + tx(okno.k < 2 ? U.tlacitko || 'Dál' : 'Dát místu jméno') + '</button></div></div>';
      }
      if (okno.d === 'doba') { var DB = D.DOBY[okno.doba]; return '<div class="m-uvod oslava">' + ilu('doba-' + okno.doba, okno.doba, 'oslava') + '<div class="m-uvodtext"><p class="m-popis">Začíná nová doba</p><h2>' + esc(DB.nazev) + '</h2><p>' + tx((X.doby && X.doby[okno.doba - 1] || {}).oslava || { 2: 'Z tábora je víska. Komíny kouří a na návsi se zdraví lidé, kteří se včera neznali.', 3: 'Z vísky je ves. Má vlastní zvon, vlastní drby a po silnici jezdí auta.', 4: 'Ze vsi je městečko. A na kopci čeká zřícenina, až si na ni troufnete.' }[okno.doba] || '') + '</p>' + (okno.nove.length ? '<div class="noveveci">' + okno.nove.map(function (t) { return '<div>' + obr(t.id) + esc(t.nazev) + '</div>'; }).join('') + '</div>' : '') + '<button class="m-tl" data-a="zavriOkno">Jdeme na to</button></div></div>'; }
      if (okno.d === 'spolecna') return kSpolHotova();
      if (okno.d === 'darek') { var td = T[okno.typ]; return '<div class="m-papir m-stred"><p class="m-popis">Dárek od ' + (dru === 'miki' ? 'Mikiho' : 'Teri') + '</p><h2>' + esc(td.nazev) + '</h2>' + obr(td.id) + '<p style="margin:12px 0 16px">' + tx(X.darek && X.darek.rozbaleno ? rod(X.darek.rozbaleno[zr(okno.id) % X.darek.rozbaleno.length]) : td.popis) + '</p><button class="m-tl" style="width:100%" data-a="zavriOkno">To je hezké</button></div>'; }
      if (okno.d === 'tajemstvi') { var tj = okno.x; return '<div class="m-papir m-stred m-stare"><p class="m-popis">Odhalené tajemství</p><h2>' + esc(tj.nazev || '') + '</h2><p style="margin:8px 0 14px;font:400 18px/1.45 var(--serif)">' + tx(rod(tj.veta || '')) + '</p><div class="m-odmena" style="justify-content:center;margin-bottom:16px">' + (tj.kc ? '<span>' + ik('koruna', 19, 'm-minc') + '+' + cis(tj.kc) + '</span>' : '') + (tj.xp ? '<span>' + ik('hvezda', 19, 'm-minc') + '+' + tj.xp + '</span>' : '') + '</div><button class="m-tl" style="width:100%" data-a="zavriOkno">Nechat si to pro sebe</button></div>'; }
      if (okno.d === 'setrime') return '<div class="m-papir"><h2>' + tx(on.j + ' šetří na ' + T[S.cil ? S.cil.typ : 'srub'].ctvrty) + '</h2><p>' + tx('Po tomhle nákupu na to v pokladně nezbyde. Koupit přesto?') + '</p><div class="m-rada"><button class="m-tl sv" data-a="zavriOkno">Počkám</button><button class="m-tl" data-a="prestoAno">Koupit přesto</button></div></div>';
      if (okno.d === 'vzkaz') return '<form class="m-papir" data-f="vzkaz"><h2>Vzkaz pro ' + on.c4 + '</h2><p class="m-popis" style="margin-bottom:12px">' + tx('Zůstane viset na mapě, dokud ho někdo nesundá.') + '</p><input class="m-pole" name="j" maxlength="80" autocomplete="off" enterkeyhint="done" placeholder="Co mu napíšeš?" aria-label="Text vzkazu">' + (X.vzkazy ? '<button type="button" class="m-odkaz" style="padding-left:0" data-a="napoveda" data-t="vzkazy">Poraď mi</button>' : '') + '<div class="m-rada"><button type="button" class="m-tl sv" data-a="zavriOkno">Zrušit</button><button type="submit" class="m-tl">Pověsit</button></div></form>'.replace('Co mu', rd('Co jí', 'Co mu'));
      if (okno.d === 'fotka') return '<div class="m-papir m-stred"><h2>Pohlednice</h2>' + (okno.url ? '<img class="m-fotka" src="' + okno.url + '" alt="Pohlednice z městečka"><p class="m-popis" style="margin:10px 0 14px">Podržením si ji uložíš do fotek.</p>' : '<div class="m-prazdno">' + ik('foto', 40) + 'Chvilku strpení, úsměv.</div>') + '<div class="m-rada"><button class="m-tl sv" data-a="zavriOkno">Zavřít</button>' + (okno.url && okno.soubor ? '<button class="m-tl" data-a="posli">Poslat</button>' : '') + '</div></div>';
      if (okno.d === 'tuzka') return '<div class="m-papir"><h2>Máš v ruce tužku</h2><p>' + tx('Chceš s ní kreslit cesty rovnou po mapě? Prsty budou mapu dál posouvat a přibližovat.') + '</p><p class="m-popis" style="margin-top:8px">Změnit to jde kdykoli v' + NB + 'Radnici pod Čísly.</p><div class="m-rada"><button class="m-tl sv" data-a="tuzkaNe">Teď ne</button><button class="m-tl" data-a="tuzkaAno">Kreslit tužkou</button></div></div>';
      return '';
    }
    function otevriOkno(o) {
      if (o.d === 'uvod') { pripravIlu('uvod-1'); pripravIlu('uvod-2'); pripravIlu('uvod-3'); } iluPred = o.d === 'uvod' ? iluPred : {};
      okno = o; if (list && o.d !== 'zalozeni' && o.d !== 'setrime') zavri();
      if (elOkno) elOkno.remove(); elOkno = document.createElement('div'); elOkno.className = 'm-okno' + (o.d === 'zalozeni' ? ' zal' : o.d === 'uvod' || o.d === 'doba' || o.zamek ? ' cele' : ''); elOkno.setAttribute('role', 'dialog'); elOkno.setAttribute('aria-modal', 'true');
      if ((o.d === 'povyseni' || o.d === 'doba' || o.d === 'darek' || o.d === 'spolecna') && !klid) { var k = document.createElement('div'); k.className = 'm-konf'; var B = ['#BE4668', '#E8B23A', '#3F6C8F', '#4E8F6B', '#FDF8F1'], h = ''; for (var i = 0; i < 34; i++) h += '<i style="--x:' + (i * 2.95).toFixed(1) + '%;--b:' + B[i % 5] + ';--d:' + (2.4 + (i * 7 % 11) / 6).toFixed(2) + 's;--z:' + (i * 5 % 13 / 12).toFixed(2) + 's;--p:' + (i * 13 % 80 - 40) + 'px;--r:' + (i * 97 % 900 - 450) + 'deg"></i>'; k.innerHTML = h; elOkno.appendChild(k); za(6000, function () { k.remove(); }); }
      var o2 = document.createElement('div'); o2.style.cssText = 'display:contents'; elOkno.appendChild(o2); elOkno._v = o2; if (elOkno.firstChild !== o2) elOkno.appendChild(elOkno.firstChild); ui.appendChild(elOkno); kresliHned();
    }
    // dostavěný kostel, radnice a zámek: každý z vás uvidí oslavu jednou
    var SPOL = ['kostel', 'radnice', 'zamek'];
    function spolHotova() { var l = (pam.spol || '').split(','); return S.budovy.find(function (b) { return SPOL.indexOf(b.t) >= 0 && b.hotovo && !b.vylepsuje && l.indexOf(b.t) < 0; }); }
    function spolVidel(t) { var l = (pam.spol || '').split(',').filter(Boolean); if (l.indexOf(t) < 0) l.push(t); uloz({ spol: l.join(',') }); }
    function kSpolHotova() {
      var b = budova(okno.id), t = T[b ? b.t : 'zamek'], v = b && b.sbirka && b.sbirka.vety || {}, k = ['teri', 'miki'].filter(function (x) { return v[x]; });
      var kam = k.map(function (x) { return '<div class="m-kamen"><p>' + tx(v[x]) + '</p><small style="color:' + LIDE[x].b + '">' + LIDE[x].j + '</small></div>'; }).join('');
      if (t.id !== 'zamek') return '<div class="m-papir m-stred"><p class="m-popis">' + (k.length === 2 ? 'Postavili jste spolu' : 'Společná stavba je hotová') + '</p><h2>' + esc(t.nazev) + ' stojí!</h2>' + obr(t.id) + '<p style="margin:12px 0 14px">' + tx(t.id === 'kostel' ? 'Zvon poprvé odbil. O tři minuty dřív, ale s chutí.' : 'Hodiny jdou, dveře nevržou a kancelář s výhledem je ta vaše.') + '</p>' + kam + (b && !v[kdo] ? '<p class="m-popis" style="margin-top:10px">Do základního kamene ještě chybí tvoje věta.</p>' : '') + '<button class="m-tl" style="width:100%;margin-top:14px" data-a="keSpolecne">' + (b && !v[kdo] ? 'Přidat větu' : 'Jít se podívat') + '</button></div>';
      var dni = Math.max(1, Math.round(((b && b.konec || S.now) - S.zal) / 864e5)), P = S.spolu || {};
      return '<div class="m-uvod oslava">' + ilu('doba-4', 4, 'oslava') + '<div class="m-uvodtext"><p class="m-popis">Dokázali jste to spolu</p><h2>Zámek stojí!</h2><p>' + tx('Od krytého vozu k zámku to trvalo ' + dni + ' ' + pl(dni, 'den', 'dny', 'dní') + '. Bydlí tu ' + cis(S.obyvatel) + ' ' + pl(S.obyvatel, 'člověk', 'lidé', 'lidí') + (P.prani ? ' a splnili jste ' + cis(P.prani) + ' přání' : '') + '.') + '</p>' + kam + '<p class="m-popis" style="margin-top:10px">' + tx('Městečko tím nekončí. Přání, slavnosti, vzácní hosté a tajemství chodí dál.') + '</p><button class="m-tl" data-a="kRustu">Pustit si, jak to rostlo</button><button class="m-tl sv" style="margin-top:8px" data-a="keSpolecne">Jít se podívat na zámek</button></div></div>';
    }
    function zavriOkno() { if (okno && okno.url) URL.revokeObjectURL(okno.url); okno = null; if (elOkno) { elOkno.remove(); elOkno = null; } kresliHned(); }

    /* co se stalo, když jsem tu nebyl/a */
    function coBylo() {
      var od = pam.videl; if (!od || S.now - od < 15 * 60e3) return null; var l = [], v = kVyberu();
      var jeho = S.budovy.filter(function (b) { return b.kdo === dru && b.at > od && T[b.t].druh !== 'ozdoby'; });
      if (jeho.length) l.push({ i: 'stavet', t: on.j + ' postavil' + rd('a', '') + ' ' + jeho.slice(0, 2).map(function (b) { return T[b.t].ctvrty || T[b.t].nazev; }).join(' a ') + (jeho.length > 2 ? ' a k tomu ještě ' + (jeho.length - 2) + ' ' + pl(jeho.length - 2, 'věc', 'věci', 'věcí') : '') + '.' });
      var hot = S.budovy.filter(function (b) { return b.kdo === kdo && b.hotovo && !b.vylepsuje && b.konec > od && T[b.t].druh !== 'ozdoby'; });
      if (hot.length) l.push({ i: 'fajfka', t: hot.length === 1 ? 'Je hotovo: ' + T[hot[0].t].nazev + '.' : (hot.length < 5 ? 'Dostavěly' : 'Dostavělo') + ' se ' + hot.length + ' ' + pl(hot.length, 'stavba', 'stavby', 'staveb') + '.' });
      if (pam.lidi != null && S.obyvatel > pam.lidi) { var n = S.obyvatel - pam.lidi; l.push({ i: 'lide', t: n === 1 ? 'Přistěhoval se někdo nový.' : n < 5 ? 'Přistěhovali se ' + n + ' noví lidé.' : 'Přistěhovalo se ' + n + ' nových lidí.' }); }
      schranka().filter(function (m) { return m.at > od && m.kdo !== kdo && (m.druh === 'pribeh' || m.druh === 'prani' || m.druh === 'stret'); }).slice(0, 2).forEach(function (m) { l.push({ i: 'kronika', t: m.text }); });
      var np = S.prani.filter(function (p) { return p.hotovo; }).length; if (np) l.push({ i: 'prani', t: np === 1 ? 'Jedno přání se dá splnit.' : np + ' ' + pl(np, '', 'přání se dají', 'přání se dá') + ' splnit.' });
      var vz = (S.vzkazy || []).filter(function (z) { return z.kdo === dru && !z.precteno; }).length; if (vz) l.unshift({ i: 'tuzka', t: on.j + ' ti nechal' + rd('a', '') + ' vzkaz na mapě.' });
      if (S.budovy.some(function (b) { return b.dar === kdo && b.hotovo; })) l.unshift({ i: 'darek', t: 'Na mapě čeká dárek se stuhou.' });
      if (S.prechod && !S.prechod.plno) l.unshift({ i: 'hvezda', t: S.prechod.vyzva || 'Nová doba je na dosah.' });
      if (S.host && !S.host.pozdraven) l.push({ i: 'lide', t: 'Přišla vzácná návštěva: ' + S.host.nazev + '.' });
      if (pribehBezi()) l.push({ i: 'radnice', t: 'Městečko čeká na vaše rozhodnutí.' });
      if (!l.length && v < 5) return null;
      if (!l.length) l.push({ i: 'koruna', t: 'V kasách se nastřádaly peníze.' });
      return { d: 'navrat', uvod: X.navrat && X.navrat.length ? uvitani() : 'Vítej zpátky, ' + ja.j + '.', l: l.slice(0, 5), v: v };
    }
    function proDobu(p) { var v = X.vDobe ? X.vDobe(p, S.doba || 1) : p; return v && v.length ? v : p; }   // věty jen pro tuhle dobu
    function uvitani() { var l = proDobu(X.navrat).map(rod).filter(function (t) { return !/nic|Vítej zpátky/i.test(t); }); return l.length ? l[tipOd % l.length] : 'Vítej zpátky, ' + ja.j + '.'; }
    function videno() { if (S && S.jmeno) uloz({ videl: S.now, lidi: S.obyvatel }); }
    // co si pamatuje účet (řádek u/<kdo>), aby druhé zařízení téhož hráče neopakovalo průvodce a oslavy
    function zUctu() { var u = S.hraci && S.hraci[kdo] && S.hraci[kdo].u || {}, d = u.d || u; if (d.pruvodce && !pam.pruvodce) pam.pruvodce = 1; if (d.uroven > (pam.uroven || 0)) pam.uroven = d.uroven; if (d.doba > (pam.doba || 0)) pam.doba = d.doba; var nv = ctx.naposled || u.videl; if (nv > (pam.videl || 0) && nv < S.now - 6e4) pam.videl = nv; if (d.lidi != null && pam.lidi == null) pam.lidi = d.lidi; String(d.spol || '').split(',').forEach(function (t) { if (t) spolVidel(t); });
      if (pam.spol == null) { uloz({ spol: '' }); S.budovy.forEach(function (b) { if (SPOL.indexOf(b.t) >= 0 && b.hotovo && b.konec < S.now - 3 * 864e5) spolVidel(b.t); }); } }
    function doUctu() { za(60, uctuj); }
    function uctuj() { if (!S || !S.jmeno) return; try { Promise.resolve(ctx.udelej({ t: 'videl', d: { pruvodce: pam.pruvodce ? 1 : 0, uroven: pam.uroven || S.uroven, doba: pam.doba || 1, lidi: S.obyvatel, spol: pam.spol || '' } })).catch(function () {}); } catch (e) {} }
    var probrano = false;
    function fronta() { // co ukázat hráči, když zrovna nic nedělá
      if (!S) return;
      if (!S.jmeno) { if (!okno) otevriOkno(D.DOBY && !pam.uvod ? { d: 'uvod', k: 0 } : { d: 'zalozeni' }); return; }
      if (okno && okno.d === 'uvod') okno.d = 'zalozeni';
      if (okno && okno.d === 'zalozeni') { if (!bezi.zaloz && !okno.moje) hlaska(on.j + ' právě založil' + rd('a', '') + ' ' + S.jmeno + '.', 'radnice'); okno.moje = 0; zavriOkno(); uloz({ uroven: S.uroven, doba: S.doba || 1 }); }
      if (okno || rezim || psani || list || film || sleduji) return;
      if (!probrano) { probrano = true; zUctu(); var c = coBylo(); videno(); if (pam.uroven == null) uloz({ uroven: S.uroven }); if (pam.doba == null) uloz({ doba: S.doba || 1 }); if (!pam.pruvodce) { poradiKroku(); pruv = { i: Math.min(pam.krok || 0, KROKY.length - 1) }; } if (c) return otevriOkno(c); }
      if (cekaTaj.length) return otevriOkno({ d: 'tajemstvi', x: cekaTaj.shift() });
      if (S.doba > pam.doba) { var stara = pam.doba; uloz({ doba: S.doba, uroven: Math.max(S.uroven, pam.uroven) }); doUctu(); return otevriOkno({ d: 'doba', doba: S.doba, nove: D.ORDER.map(function (i) { return T[i]; }).filter(function (t) { return t.uroven >= D.DOBY[stara + 1].od && t.uroven <= uSt(); }).slice(0, 3) }); }
      var sph = spolHotova(); if (sph) { spolVidel(sph.t); doUctu(); return otevriOkno({ d: 'spolecna', id: sph.id, zamek: sph.t === 'zamek' }); }
      if (S.uroven > pam.uroven) { var od = pam.uroven; uloz({ uroven: S.uroven }); doUctu(); otevriOkno({ d: 'povyseni', u: S.uroven, od: od }); }
    }

    /* ───── vykreslení ───── */
    var naplan = 0;
    function kresli() { if (!naplan && !konec) naplan = requestAnimationFrame(kresliHned); }
    function kresliHned() {
      if (naplan) { cancelAnimationFrame(naplan); naplan = 0; } if (!S || konec) return;
      obrazkyVse(); M.scena.zamek = S.budovy.some(function (b) { return b.t === 'zamek' && b.hotovo; });
      if (S.jmeno) { vloz(el.top, kTop(), tvar); vloz(el.dole, kDole(), tvar); vloz(el.plovouci, kPlovouci(), tvar); }
      var zal = !S.jmeno; skryj(el.top, zal); skryj(el.dole, zal); skryj(el.plovouci, zal);
      if (list) {
        var x = kList();
        if (!x) { if (zasob.length) { list = zasob.pop(); return kresliHned(); } list = null; oznac(); posunStred(); }
        else {
          vloz(el.hl, (zasob.length ? '<button class="m-kul zpet" data-k="z" data-a="zpetList" aria-label="Zpět">' + ik('zpetsipka', 24) + '</button>' : '<i class="m-uzky-jen"></i>') + '<h2>' + x.h + '</h2><button class="m-kul" data-k="x" data-a="zavri" aria-label="Zavřít">' + ik('krizek', 24) + '</button>');
          el.telo.className = 'm-telo' + (x.pas ? ' pas' : ''); vloz(el.telo, x.t, tvar);
        }
      }
      tr(el.list, 'je', !!list);
      if (rezim) vloz(el.rezim, kRezim(), tvar);
      tr(ui, 'rezim', !!rezim); tr(ui, 'list', !!list); tr(ui, 'cil', !!S.cil); tr(ui, 'nalezato', siroky && ui.clientWidth > ui.clientHeight);
      var p = S.jmeno ? kPruvodce() : ''; skryj(el.pruvodce, !p); tr(ui, 'pruv', !!p && !(pruv && KROKY[pruv.i].kam === 'vybrat')); tr(el.pruvodce, 'nahore', !!rezim || !!(pruv && KROKY[pruv.i].kam === 'vybrat')); if (p) vloz(el.pruvodce, p, tvar);
      var kp = kKapsle(); skryj(el.kapsle, !kp); if (kp) vloz(el.kapsle, kp, tvar); tr(ui, 'sleduje', !!kp); tr(ui, 'film', !!film);
      if (p) naMinci();
      if (elOkno && okno) vloz(elOkno._v, kOkno(), tvar);
    }
    function skryj(e, a) { if (e.hidden !== a) e.hidden = a; }
    function tr(e, t, a) { if (e.classList.contains(t) !== a) e.classList.toggle(t, a); }
    function rozmery() { var s = window.innerWidth >= 700; if (elOkno && S) { [].forEach.call(elOkno.querySelectorAll('.m-ilu'), function (x) { x._obr = null; }); obrazky(elOkno, tvar); } siroky = s; tr(ui, 'siroky', s); tr(ui, 'uzky', !s); prekryte = ''; if (S) { kresliHned(); posunStred(); cil(); } }
    function cil() { var e = el.top.querySelector('.m-penize'); if (e && V) { var b = e.getBoundingClientRect(); if (b.width) V.cil = { cx: b.left + 20, cy: b.top + b.height / 2 }; } }

    /* ───── sledování, jak to rostlo, pohlednice ───── */
    var film = null;
    function kKapsle() {
      if (film) return '<div class="text"><b>' + film.den + '</b><small>' + film.lidi + '</small></div><button class="m-kul" data-a="rustKonec" aria-label="Konec">' + ik('krizek', 24) + '</button><i class="prubeh" style="--h:' + film.p.toFixed(2) + '"></i>';
      if (!sleduji) return ''; var o = clovek(sleduji); if (!o) { A.nesleduj(); return ''; } var n = ted(o);
      return '<button class="kdo" data-a="kapsle">' + portret(o, 44) + '<span class="text"><b>' + esc(jmenoO(o)) + '</b><small>' + tx(n ? n.text : o.povolani) + '</small></span></button><button class="m-kul" data-a="nesleduj" aria-label="Přestat sledovat">' + ik('krizek', 24) + '</button>';
    }
    // řádek zná jen poslední podobu domu; v přehrávání ať je napřed stan, pak srub a teprve potom dům
    function drive(d, t) {
      if (!d.pkdy || d.pkdy <= t || !d.pt) return d; var h = String(d.ph || '').split(',').map(function (x) { return x.replace(/\d$/, ''); }).filter(function (x) { return T[x]; }), o = {}, k; if (!h.length) h = [d.pt];
      for (k in d) if (!/^(pkdy|pt|ph|u|uat|cas|zk|b|bt)$/.test(k)) o[k] = d[k];
      o.t = h[Math.max(0, Math.min(h.length - 1, Math.floor((t - d.at) / Math.max(1, d.pkdy - d.at) * h.length)))]; o.u = 1; return o;
    }
    // bez lešení, mincí a bublin: běží dny, ne minuty
    function uhlad(s) {
      s.budovy.forEach(function (b) { b.vybrat = 0; b.plno = false; b.silnice = true; b.vylepsuje = null; b.dar = null; if (!T[b.t].spol && !b.hotovo) { b.hotovo = true; b.stav = 'hotovo'; b.postup = 1; } });
      ['prani', 'vzkazy'].forEach(function (k) { try { Object.defineProperty(s, k, { value: [], configurable: true, writable: true, enumerable: true }); } catch (e) {} });
    }
    function spustRust() {
      var R0 = radky(), m = R0 && R0.get('m'), zal = S.zal, konecT = S.now, n = 44, i = 0; if (!R0 || !m || !V.nastav) return;
      m = m.d || m; var L = []; R0.forEach(function (d, k) { d = d && d.d && d.v !== undefined ? d.d : d; if (!d || k === 'm') return; if (k[0] === 'b' && d.x === 1 && d.y === undefined) return; if (k[0] === 'k') { L.push([zal, k, d]); return; } L.push([d.at || zal, k, d]); });
      // stavby samy udávají tempo: hluché dny přeskočit, ať se pořád něco děje
      var casy = L.filter(function (x) { return x[1][0] === 'b' || x[1][0] === 'c'; }).map(function (x) { return x[0]; }).sort(function (a, b) { return a - b; }); if (casy.length < 3) return hlaska('Ještě není co přehrávat. Něco postavte.', 'hodiny');
      var puv = V.nastav, vlast = Object.prototype.hasOwnProperty.call(V, 'nastav'), ter = S._ && S._.Z && S._.Z.ter; V.nastav = function () {}; film = { den: '', lidi: '', p: 0 };
      // celá ves v záběru a pořád odpoledne, ať to při přehrávání nebliká dnem a nocí
      var kam = V.kamera ? { x: V.kamera.x, y: V.kamera.y, z: V.kamera.z } : null, st = S.budovy.reduce(function (a, b) { return [a[0] + b.x + b.w / 2, a[1] + b.y + b.h / 2]; }, [0, 0]), nb = S.budovy.length || 1;
      if ('hodina' in V) V.hodina = 14; if (V.jdi) V.jdi(st[0] / nb, st[1] / nb, siroky ? .75 : .5);
      film.vrat = function () { if ('hodina' in V) V.hodina = null; if (kam) { V.kamera.x = kam.x; V.kamera.y = kam.y; V.kamera.z = kam.z; } if (vlast) V.nastav = puv; else delete V.nastav; V.nastav(S, ter); };
      (function krokF() {
        if (!film || konec) return; if (i > n) { za(1100, konecRustu); return; }
        var t = i === n ? konecT : i === 0 ? zal + 1000 : casy[Math.min(casy.length - 1, Math.floor(casy.length * i / n))] + 1000, mp = new Map([['m', m]]); L.forEach(function (x) { if (x[0] <= t) mp.set(x[1], x[1][0] === 'b' ? drive(x[2], t) : x[2]); });
        try { var s = M.sim.stav(mp, t); uhlad(s); puv.call(V, s, ter); var d = new Date(t); film.den = d.getDate() + '. ' + (d.getMonth() + 1) + '. ' + d.getFullYear(); film.lidi = s.obyvatel + ' ' + pl(s.obyvatel, 'obyvatel', 'obyvatelé', 'obyvatel') + (s.dobaNazev ? ', ' + s.dobaNazev : ''); } catch (e) { konecRustu(); return; }
        film.p = i / n; i++; kresli(); za(170, krokF);
      })();
    }
    function konecRustu() { if (!film) return; var f = film; film = null; f.vrat(); kresliHned(); }
    function vyfot() {
      otevriOkno({ d: 'fotka' }); var o = okno;
      Promise.resolve().then(function () { return V.fotka(1600, 1200); }).then(function (b) { if (okno !== o || !b) return; o.blob = b; o.url = URL.createObjectURL(b); try { var f = new File([b], 'pohlednice.jpg', { type: b.type || 'image/jpeg' }); if (navigator.canShare && navigator.canShare({ files: [f] })) o.soubor = f; } catch (e) {} kresliHned(); })
        .catch(function () { if (okno === o) { zavriOkno(); hlaska('Fotka se nepovedla. Zkus to znovu.', 'foto'); } });
    }
    function sdilej() { if (okno && okno.soubor) navigator.share({ files: [okno.soubor] }).catch(function () {}); }

    /* ───── ťuknutí ───── */
    var A = {
      hry: function () { videno(); uctuj(); if (ctx.zpet) ctx.zpet(); },
      stavet: function () { if (list && list.d === 'stavet') zavri(); else otevri('stavet'); },
      cesty: function () { zacniCesty(); },
      prani: function (d, e) { if (list && list.d === 'prani') zavri(); else otevri('prani', {}, !!(list && el.list.contains(e))); krok('prani'); },
      radnice: function (d) { if (d.z) { zalozka = d.z; otevri('radnice'); } else if (list && list.d === 'radnice') zavri(); else otevri('radnice'); },
      pribeh: function () { chci = null; if (S.pribeh && S.pribeh.stav === 'hotovo') uloz({ pribeh: S.pribeh.id }); otevri('pribeh'); },
      zavri: zavri, zpetList: zpetList,
      kat: function (d, e) { kat = d.t; kresliHned(); if (e && !siroky && e.scrollIntoView) e.scrollIntoView({ inline: 'center', block: 'nearest', behavior: klid ? 'auto' : 'smooth' }); var z = ui.querySelector('.m-zbozi'); if (z) z.scrollLeft = 0; if (siroky) el.telo.scrollTop = 0; },
      zalozka: function (d) { zalozka = d.t; el.telo.scrollTop = 0; kresliHned(); posunStred(); },
      vsichni: function () { vic = true; kresliHned(); },
      napoveda: function (d, e) { var l = X[d.t], i = e.closest('.m-veta,form').querySelector('input'); if (l && i) i.value = rod(l[tipOd++ % l.length]); },
      typ: function (d, e) { otevri('typ', { id: d.t }, !!(list && el.list.contains(e))); },
      vyberTyp: function (d, e) {
        var t = T[d.t]; if (!t) return;
        if (procNe(t) || !t.spol && S.penize < t.cena) return A.typ(d, e);
        A.stavTyp(d);
      },
      stavTyp: function (d) {
        var t = T[d.t]; if (!t || procNe(t)) return; if (!t.spol && S.penize < t.cena) return hlaska('Na ' + (t.ctvrty || t.nazev) + ' chybí ' + kc(t.cena - S.penize) + '.', 'koruna');
        if (t.id === 'zamek' && S.zricenina) return otevri('zricenina');
        kat = t.druh; zacniStavbu(t.id, d.p ? { prani: S.prani.find(function (p) { return p.id === d.p; }) } : null);
      },
      zalozZamek: function () { posli({ t: 'postav', typ: 'zamek', x: S.zricenina ? S.zricenina.x : 7, y: S.zricenina ? S.zricenina.y : 7, o: 0 }).then(function (v) { if (!v.ok) return; S = ctx.S() || S; var b = S.budovy.find(function (z) { return z.t === 'zamek'; }); if (b) otevri('budova', { id: b.id }); }); },
      setrime: function (d) { posli({ t: 'setrime', typ: d.t || null }).then(function (v) { if (v.ok) { if (d.t) hlaska(X.setrime ? X.dopln(X.setrime.nastaveno, { co: T[d.t].ctvrty }) : 'Šetříte na ' + T[d.t].ctvrty + '.', 'koruna'); else hlaska(X.setrime ? X.setrime.zruseno : 'Už se nešetří.', 'koruna'); kresli(); } }); },
      prestav: function (d) { var b = budova(d.id), n = b && b.prestav.find(function (z) { return z.typ === d.t; }); if (!n) return; if (!n.lze) return hlaska(n.duvod || 'Teď to nejde.', 'zamek'); potvrd = 'pre' + d.id + d.t; kresliHned(); doOtazky(); },
      prestavAno: function (d) { var b = budova(d.id), n = b && b.prestav.find(function (z) { return z.typ === d.t; }); if (!n) return; if (n.cena > S.penize) return hlaska('Na přestavbu chybí ' + kc(n.cena - S.penize) + '.', 'koruna'); pohlidej(n.cena, function () { posli({ t: 'prestav', id: d.id, typ: d.t }).then(function (v) { if (v.ok) { potvrd = null; hlaska('Trámy dolů, trámy nahoru. Lidé zůstávají.', 'stavet'); kresli(); } }); }); },
      vylepsivse: function (d) { var w = S.vylepsiVse && S.vylepsiVse[d.t]; pohlidej(w ? w.cena : 0, function () { posli({ t: 'vylepsivse', typ: d.t }).then(function (v) { if (v.ok) { potvrd = null; hlaska('Vylepšuje se ' + (v.info && v.info.kusu || '') + ' najednou.', 'vylepsit'); kresli(); } }); }); },
      stit: function (d) { psani = 'stit' + d.id; kresliHned(); var i = el.telo.querySelector('input.m-pole'); if (i) { i.focus({ preventScroll: true }); i.scrollIntoView({ block: 'center' }); } },
      barva: function (d) { posli({ t: 'barva', id: d.id, b: +d.n }, 'barva' + d.id); },
      rozbal: function (d) { posli({ t: 'rozbal', id: d.id }).then(function (v) { if (!v.ok) return; S = ctx.S() || S; var b = budova(d.id); otevriOkno({ d: 'darek', typ: b.t, id: b.id }); }); },
      dar: function () { if (rezim) { rezim.dar = !rezim.dar; kresliHned(); } },
      prechod: function (d, e) { otevri('prechod', {}, !!(e && list && el.list.contains(e))); }, slavnost: function (d, e) { otevri('slavnost', {}, !!(e && list && el.list.contains(e))); }, host: function () { otevri('host'); },
      pozdrav: function () { var h = S.host; posli({ t: 'pozdrav' }).then(function (v) { if (v.ok) hlaska(h.nazev + ' je v albu.' + (v.info && v.info.penize ? ' +' + kc(v.info.penize) : ''), 'srdce'); }); },
      vzkaz: function (d, e) { var v = (S.vzkazy || []).find(function (z) { return z.id === d.id; }); if (!v) return; if (v.kdo === dru && !v.precteno) posli({ t: 'cetl' }); otevri('vzkaz', { id: d.id }, !!(e && list && el.list.contains(e))); if (V.jdi) V.jdi(v.x, v.y); },
      chciPsat: function () { zavri(); cekaVzkaz = 1; hlaska('Klepni na mapu, kam má cedulka přijít.', 'tuzka'); },
      napsat: function (d) { zavri(); otevriOkno({ d: 'vzkaz', x: +d.x, y: +d.y }); },
      sundej: function (d) { posli({ t: 'sundej', id: d.id }).then(function (v) { if (v.ok) zavri(); }); },
      sleduj: function (d) { zavri(); zoomPred = V.kamera ? V.kamera.z : 0; sleduji = d.id; V.sleduj(d.id); kresliHned(); },
      vedle: function (d) { otevri('budova', { id: d.id }); },
      plan: function () { V.plan(!V.plan()); kresliHned(); if (V.plan() && !pam.planVi) { pam.planVi = 1; hlaska('Domy jsou malé, ať vidíš i za ně. Klepni na kterýkoli.', 'oko'); } },
      nesleduj: function () { sleduji = null; if (V.sleduj) V.sleduj(null); if (zoomPred && V.kamera && V.kamera.z > zoomPred * 1.15 && V.jdi) { var kx = V.kamera.x / 48, ky = V.kamera.y / 24; V.jdi((kx + ky) / 2, (ky - kx) / 2, zoomPred); } zoomPred = 0; kresliHned(); },
      kapsle: function () { var i = sleduji; A.nesleduj(); otevri('obyvatel', { id: i }); },
      rust: function () { zavri(); spustRust(); }, rustKonec: function () { konecRustu(); },
      pohlednice: function () { zavri(); vyfot(); }, posli: function () { sdilej(); },
      dalUvod: function () { okno.k++; if (okno.k > 2) otevriOkno({ d: 'zalozeni' }); else kresliHned(); }, preskocUvod: function () { uloz({ uvod: 1 }); otevriOkno({ d: 'zalozeni' }); },
      kRustu: function () { zavriOkno(); spustRust(); }, keSpolecne: function () { var i = okno && okno.id; var b = i && budova(i); zavriOkno(); if (!b) return; if (V.jdiNa) V.jdiNa(i); if (b.sbirka && !(b.sbirka.vety || {})[kdo]) otevri('budova', { id: i }); },
      kDobe: function () { zavriOkno(); otevri('prechod'); }, prestoAno: function () { var f = okno.fn; zavriOkno(); f(); },
      zrus: function () { var z = rezim && rezim.zpetK, id = rezim && rezim.id, pp = rezim && rezim.zPrani; konecRezimu(); if (pp) otevri('prani'); else if (z) otevri('stavet'); else if (id) otevri('budova', { id: id }); else { kresliHned(); posunStred(); } },
      otoc: function () { if (!rezim || rezim.d !== 'umisti') return; rezim.o = rezim.o ? 0 : 1; var z = rozmer(rezim.t, rezim.o); rezim.x = Math.min(rezim.x, D.N - z.w); rezim.y = Math.min(rezim.y, D.N - z.h); over(); kresliHned(); },
      postav: function () {
        var R = rezim; if (!R || R.d !== 'umisti') return; over(); if (R.duvod) return hlaska(R.duvod, 'krizek');
        pohlidej(R.id || T[R.t].spol ? 0 : T[R.t].cena, function () { var ak = R.id ? { t: 'presun', id: R.id, x: R.x, y: R.y, o: R.o } : { t: 'postav', typ: R.t, x: R.x, y: R.y, o: R.o }; if (R.dar) ak.dar = dru;
        posli(ak).then(function (v) {
          if (!v.ok || rezim !== R) { if (rezim === R) { over(); kresli(); } return; }
          S = ctx.S() || S; var t = T[R.t];
          // ozdoby se sázejí po více kusech, zůstaň ve stavění
          var pz = R.pocet && S.prani.find(function (q) { return q.id === R.pocet; });
          if (!R.id && (!R.zPrani || pz && zbyvaPrani(pz) > 0) && t.druh === 'ozdoby' && !t.max && S.penize >= t.cena) { var n = pz ? volneMisto(R.t, pz) : vedle(R); if (n) { R.x = n.x; R.y = n.y; if (n.o != null) R.o = n.o; over(); kresli(); return; } }
          konecRezimu(); kresliHned(); posunStred();
          if (t.spol && !R.id) { var b = S.budovy.find(function (z) { return z.t === t.id; }); if (b) otevri('budova', { id: b.id }); }
        }); });
      },
      druh: function (d) { if (d.t !== 'guma' && D.POVRCHY[d.t].uroven > uSt()) return hlaska(D.POVRCHY[d.t].nazev + ' se odemkne na úrovni ' + D.POVRCHY[d.t].uroven + '.', 'zamek'); if (rezim.druh === d.t) return; var st = rezim.pole; rezim.druh = d.t; pam.druh = d.t === 'guma' ? pam.druh : d.t; rezim.pole = []; rezim.tahy = []; rezim.zivy = 0; if (d.t !== 'guma' && st.length) tahCest(st, true); over(); kresliHned(); },
      zpetTah: function () { if (!rezim.tahy.length) return; rezim.zivy = rezim.tahy.pop(); rezim.pole = rezim.pole.slice(0, rezim.zivy); over(); kresliHned(); },
      polozit: function () { var R = rezim, n = R && R.pole.length; if (!n) return hlaska(R.druh === 'guma' ? 'Nejdřív přejeď po cestě, kterou chceš smazat.' : 'Nejdřív nakresli cestu po mapě.', 'cesty'); if (cenaCest() > S.penize) return hlaska('Chybí vám ' + kc(cenaCest() - S.penize) + '.', 'koruna');
        posli(R.druh === 'guma' ? { t: 'zborcestu', pole: R.pole } : { t: 'cesta', druh: R.druh, pole: R.pole }, 'cesta').then(function (v) { if (!v.ok || rezim !== R) return; S = ctx.S() || S; R.pole = []; R.tahy = []; R.zivy = 0; over(); if (!siroky && pruv) { konecRezimu(); posunStred(); } kresli(); }); },
      budova: function (d, e) { otevri('budova', { id: d.id }, !!e); },
      obyvatel: function (d) { otevri('obyvatel', { id: d.id }, true); },
      vyber: function (d) { var b = budova(d.id), n = b && Math.floor(b.vybrat || 0); if (!n) return hlaska('Kasa je zatím prázdná.', 'koruna'); posli({ t: 'vyber', id: d.id }, 'v' + d.id).then(function (v) { if (v.ok) mince(d.id, n); }); },
      vybervse: function () {
        var l = S.budovy.filter(function (b) { return Math.floor(b.vybrat || 0) >= 1; }).sort(function (a, b) { return b.vybrat - a.vybrat; }), n = kVyberu(); if (okno) zavriOkno(); if (!l.length) return;
        posli({ t: 'vybervse' }).then(function (v) { if (!v.ok) return; l.slice(0, 6).forEach(function (b, i) { za(i * 70, function () { mince(b.id, Math.floor(b.vybrat)); }); }); hlaska('Vybráno ' + kc(n) + '.', 'koruna'); });
      },
      vylepsi: function (d) {
        var b = budova(d.id), v = b && b.vylepsi; if (!v) return;
        if (!v.lze) return hlaska(v.duvod, 'zamek'); potvrd = 'vyl' + d.id; kresliHned(); doOtazky();
      },
      vylepsiAno: function (d) {
        var b = budova(d.id), v = b && b.vylepsi; if (!v) return; if (v.cena > S.penize) return hlaska('Na vylepšení chybí ' + kc(v.cena - S.penize) + '.', 'koruna');
        pohlidej(v.cena, function () { posli({ t: 'vylepsi', id: d.id }, 'u' + d.id).then(function (x) { if (x.ok) { potvrd = null; kresli(); hlaska('Řemeslníci se dali do práce.', 'vylepsit'); } }); });
      },
      presun: function (d) { var b = budova(d.id); if (b) zacniStavbu(b.t, { x: b.x, y: b.y, o: b.o, id: b.id }); },
      zborit: function (d) { potvrd = 'zbor' + d.id; kresliHned(); doOtazky(); },
      nechat: function () { potvrd = null; kresliHned(); },
      zboritAno: function (d) { posli({ t: 'zbor', id: d.id }).then(function (v) { if (v.ok) zavri(); }); },
      prejmenovat: function (d) { psani = d.id; kresliHned(); var i = el.telo.querySelector('input'); if (i) { i.focus({ preventScroll: true }); i.select(); } },
      nepsat: function () { psani = null; kresliHned(); },
      ukazBud: function (d) { zavri(); if (V.jdiNa) V.jdiNa(d.id); if (V.oznac) { V.oznac(d.id); za(2500, function () { if (!list) V.oznac(null); }); } },
      ukazClov: function (d) { var o = clovek(d.id), v = o && o.kde, b = o && (budova(v === 'prace' ? o.prace : v === 'skola' ? o.skola : o.dum) || budova(o.dum)); zavri(); if (b && V.jdiNa) { V.jdiNa(b.id); if (V.oznac) { V.oznac(b.id); za(2500, function () { if (!list) V.oznac(null); }); } } if (o) hlaska(o.jmeno + ({ prace: ' je zrovna v práci.', skola: ' je zrovna ve škole.', venku: ' je zrovna venku. Tady bydlí.' }[v] || ' je zrovna doma.'), 'spendlik'); },
      splnit: function (d) {
        var p = S.prani.find(function (z) { return z.id === d.id; }), o = p && clovek(p.kdo); if (!p || !o) return;
        posli({ t: 'splnprani', id: d.id }, 'p' + d.id).then(function (v) { if (!v.ok) return; diky[p.id] = { o: o, p: p, text: v.info && v.info.diky || p.diky || 'Děkuju! Přesně tohle jsem si přál' + (o.zena ? 'a' : '') + '.' }; if (V.leti && !klid && o.dum) try { V.leti('srdce', o.dum, {}); } catch (e) {} kresli(); el.telo.scrollTop = 0; });
      },
      odloz: function (d) { potvrd = 'odl' + d.id; kresliHned(); doOtazky(); },
      odlozAno: function (d) { posli({ t: 'odlozprani', id: d.id }, 'o' + d.id).then(function (v) { if (v.ok) { potvrd = null; kresliHned(); } }); },
      prispej: function (d) { var n = +d.n, b = S.prechod && S.prechod.id === d.id ? S.prechod : S.slavnost && S.slavnost.id === d.id ? S.slavnost : budova(d.id); if (!b) return; if (!n) return hlaska(kVyberu() >= 1 ? 'Pokladna je prázdná. Nejdřív něco vyberte.' : 'Pokladna je prázdná. Kasy se zase naplní, stačí chvíli počkat.', 'koruna'); var x = dva(b), vi = el.telo.querySelector('[data-veta]'), ve = vi && vi.value.trim(); if (n > smim(x)) return hlaska(n > S.penize ? 'Tolik v pokladně není.' : 'Tolik ne, ať zbyde díl i na ' + on.c4 + '.', 'koruna'); var ak = { t: 'prispej', id: d.id, castka: n }; if (ve) ak.veta = ve; if (vi) vi.blur(); posli(ak); },
      chci: function (d) { var p = S.pribeh; if (!p || p.hlasy[kdo] != null) return; var v = volbyP(p).find(function (z) { return String(z.id) === d.c; }); chci = v ? v.id : null; kresliHned(); },
      hlas: function () { var p = S.pribeh; if (!p) return; if (chci == null) return hlaska('Nejdřív vyber, co chceš ty.', 'kronika'); posli({ t: 'hlas', pribeh: p.id, volba: chci }).then(function (v) { if (v.ok) chci = null; }); },
      naCestu: function (d) { zacniCesty(d.t || (D.POVRCHY.cesta.uroven <= uSt() ? 'cesta' : 'pesina')); },
      tuzka: function () { uloz({ tuzka: pam.tuzka ? 0 : 1, tuzkaPtal: 1 }); if (V.tuzka) V.tuzka(!!pam.tuzka); kresliHned(); },
      vzhuruNohama: function () { var o = otocka(); if (o) o(); },
      tuzkaAno: function () { uloz({ tuzka: 1, tuzkaPtal: 1 }); if (V.tuzka) V.tuzka(true); zavriOkno(); hlaska('Táhni tužkou po mapě a cesta je na světě.', 'tuzka'); },
      tuzkaNe: function () { uloz({ tuzka: 0, tuzkaPtal: 1 }); zavriOkno(); },
      zavriOkno: zavriOkno,
      napad: function (d) { var i = elOkno.querySelector('input'); i.value = d.t; var b = elOkno.querySelectorAll('.m-napady button'); for (var j = 0; j < b.length; j++) tr(b[j], 'je', b[j].dataset.t === d.t); },
      dalsiNapady: function () { nazvyOd = (nazvyOd + 4) % NAZVY.length; kresliHned(); },
      preskocit: function () { konecPruvodce(); }, dalKrok: function () { krok(KROKY[pruv.i].ceka); },
      znovuPruvodce: function () { zavri(); poradiKroku(); pruv = { i: 0 }; uloz({ pruvodce: 0, krok: 0 }); kresliHned(); }
    };
    // „Šetříme na": když cíl nastavil druhý a nákup by na něj nenechal, jednou se zeptej
    var ptano = {};
    function pohlidej(cena, fn) {
      var c = S.cil; if (!cena || !c || c.kdo !== dru || ptano[c.typ + c.at] || S.penize - cena >= c.cena) return fn();
      ptano[c.typ + c.at] = 1; otevriOkno({ d: 'setrime', fn: fn });
    }
    function doOtazky() { var q = ui.querySelector('.m-otazka'); if (q) q.scrollIntoView({ block: 'end', behavior: klid ? 'auto' : 'smooth' }); }
    function vedle(R) { var z = rozmer(R.t, R.o), k = [[z.w, 0], [0, z.h], [-z.w, 0], [0, -z.h], [z.w, z.h], [-z.w, z.h], [z.w, -z.h], [-z.w, -z.h]], i; for (var n = 1; n < 4; n++) for (i = 0; i < k.length; i++) { var x = R.x + k[i][0] * n, y = R.y + k[i][1] * n; if (x >= 0 && y >= 0 && x + z.w <= D.N && y + z.h <= D.N && !lze(R.t, x, y, R.o)) return { x: x, y: y }; } return null; }
    naslouchej(ui, 'click', function (e) {
      var b = e.target.closest && e.target.closest('[data-a]'); if (!b || !ui.contains(b)) return;
      var f = A[b.getAttribute('data-a')]; if (f && S) f(b.dataset, b);
    });
    naslouchej(ui, 'submit', function (e) {
      e.preventDefault(); var f = e.target, i = f.querySelector('input'), j = i.value.replace(/\s+/g, ' ').trim();
      if (!j && f.dataset.f !== 'pojmenuj') { hlaska(f.dataset.f === 'zaloz' ? 'Místo potřebuje jméno.' : f.dataset.f === 'vzkaz' ? 'Prázdná cedulka moc neřekne.' : 'Bez jména to nepůjde.', 'tuzka'); i.focus(); return; }
      i.blur();
      if (f.dataset.f === 'vzkaz') { posli({ t: 'vzkaz', x: okno.x, y: okno.y, text: j }).then(function (v) { if (v.ok) { zavriOkno(); hlaska('Vzkaz visí. ' + on.j + ' ho najde.', 'tuzka'); } }); return; }
      if (f.dataset.f === 'kamen') { posli({ t: 'prispej', id: f.dataset.id, castka: 0, veta: j }); return; }
      if (f.dataset.f === 'pojmenuj') { posli({ t: 'pojmenuj', id: f.dataset.id, jmeno: j }).then(function (v) { if (v.ok) { psani = null; S = ctx.S() || S; kresliHned(); } }); return; }
      if (f.dataset.f === 'zaloz') { okno.moje = 1; posli({ t: 'zaloz', jmeno: j }).then(function (v) { if (v.ok) { S = ctx.S() || S; fronta(); fronta(); } else if (okno) okno.moje = 0; }); }
      else posli({ t: 'prejmenuj', obyv: f.dataset.id, jmeno: j }).then(function (v) { if (v.ok) { psani = null; S = ctx.S() || S; kresliHned(); } });
    });
    naslouchej(ui, 'touchstart', function () {}, { passive: true }); // iOS: ať funguje :active

    // stažení listu prstem dolů (za hlavičku)
    var ta = null;
    naslouchej(el.hl, 'pointerdown', function (e) { if (siroky || e.target.closest('button')) return; ta = { y: e.clientY, t: performance.now(), id: e.pointerId, d: 0 }; try { el.hl.setPointerCapture(e.pointerId); } catch (x) {} });
    naslouchej(el.hl, 'pointermove', function (e) { if (!ta || e.pointerId !== ta.id) return; ta.d = Math.max(0, e.clientY - ta.y); el.list.classList.add('tahne'); el.list.style.transform = 'translateY(' + ta.d + 'px)'; });
    function pustList(e) { if (!ta || e.pointerId !== ta.id) return; var d = ta.d, v = d / Math.max(1, performance.now() - ta.t); ta = null; el.list.classList.remove('tahne'); void el.list.offsetWidth; el.list.style.transform = ''; if (e.type === 'pointerup' && (d > 90 || d > 24 && v > .5)) zavri(); }
    naslouchej(el.hl, 'pointerup', pustList); naslouchej(el.hl, 'pointercancel', pustList);

    // klávesnice iOS zmenší viditelnou plochu, ne okno
    var vv = window.visualViewport;
    function otocka() { try { return window.parent !== window && window.parent.mestoOtoceno && window.parent.mestoOtoceno() ? window.parent.mestoOtoc : null; } catch (e) { return null; } }
    function klavesnice() { var h = vv ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0; h = h > 90 && ui.contains(document.activeElement) && document.activeElement.nodeName === 'INPUT' ? Math.round(h) : 0; if (ui._kl !== h) { ui._kl = h; ui.style.setProperty('--kl', h + 'px'); } }
    if (vv) { naslouchej(vv, 'resize', klavesnice); naslouchej(vv, 'scroll', klavesnice); }
    naslouchej(ui, 'focusout', function () { za(60, klavesnice); });
    naslouchej(window, 'resize', rozmery);
    naslouchej(document, 'visibilitychange', function () { if (document.hidden) videno(); else if (S && S.now - (pam.videl || 0) > 15 * 60e3) cekaNavrat = true; });
    var cekaNavrat = false, tik = setInterval(function () { if (!document.hidden && probrano && S && !cekaNavrat) videno(); }, 60000);

    /* ───── události plátna ───── */
    function po(j, f) { if (!V.on) return; var o = V.on(j, function (e) { if (!konec && S) f(e || {}); }); if (typeof o === 'function') odhlas.push(o); }
    po('tuk', naTuk);
    var poblizku = null;      // co všechno bylo pod prstem
    function naTuk(e) {
      if (rezim) { // při stavění ťuk přenese náhled pod prst, kartu domu neotvírá
        if (rezim.d === 'umisti' && e.x != null) { var zr0 = rozmer(rezim.t, rezim.o); rezim.x = Math.max(0, Math.min(D.N - zr0.w, e.x - (zr0.w >> 1))); rezim.y = Math.max(0, Math.min(D.N - zr0.h, e.y - (zr0.h >> 1))); over(); kresli(); } return;
      }
      if (okno) return; if (film) return konecRustu(); if (cekaVzkaz && !e.budova) { cekaVzkaz = 0; return otevriOkno({ d: 'vzkaz', x: e.x, y: e.y }); } cekaVzkaz = 0;
      if (sleduji && !e.obyv) A.nesleduj();
      var vz = e.vzkaz ? { id: e.vzkaz } : !e.budova && (S.vzkazy || []).find(function (z) { return z.x === e.x && z.y === e.y; }); if (vz) return A.vzkaz({ id: vz.id });
      if (e.host && S.host) return otevri('host');
      if (e.bublina === 'mince' && e.budova) return A.vyber({ id: e.budova }); if (e.bublina === 'prani') return otevri('prani');
      if (e.obyv) return otevri('obyvatel', { id: e.obyv }); if (e.bublina === 'cesta') return A.naCestu({}); if (e.obec) { zalozka = 'cisla'; return otevri('radnice'); }
      var zr = S.zricenina; if (e.zricenina || zr && !e.budova && e.x >= zr.x && e.y >= zr.y && e.x < zr.x + zr.w && e.y < zr.y + zr.h) return otevri('zricenina');
      if (e.budova) { var st = list && list.d === 'budova' && list.id === e.budova; if (st) return zavri(); poblizku = e.vsechny && e.vsechny.length > 1 ? e.vsechny : null; return otevri('budova', { id: e.budova }); }
      if (list) zavri();
    }
    po('sleduj', function (id) { if (typeof id !== 'string') id = id && id.id || null; if (!id && sleduji) { sleduji = null; kresli(); } });
    po('drzeni', function (e) { if (okno || rezim || film) return; if (e.budova || e.obyv || e.bublina || e.vzkaz || e.host) return naTuk(e); if (!S.vzkazy) return; var j = S.vzkazy.find(function (z) { return z.x === e.x && z.y === e.y; }); if (j) return A.vzkaz({ id: j.id }); if (list) zavri(); otevriOkno({ d: 'vzkaz', x: e.x, y: e.y }); });
    po('tah', function (e) {
      if (!rezim) return;
      if (rezim.d === 'umisti') { if (e.x === rezim.x && e.y === rezim.y) return; var z = rozmer(rezim.t, rezim.o); rezim.x = Math.max(0, Math.min(D.N - z.w, e.x)); rezim.y = Math.max(0, Math.min(D.N - z.h, e.y)); }
      else tahCest(e.pole || [[e.x, e.y]], false);
      over(); kresli();
    });
    po('pusteni', function (e) { if (!rezim) return; if (rezim.d === 'cesty') tahCest(e.zruseno ? [] : e.pole || [[e.x, e.y]], !e.zruseno); over(); kresli(); });
    po('kamera', function () { if (pruv && KROKY[pruv.i].ceka === 'kamera' && !okno) { if (!pruv.hyb) { pruv.hyb = 1; za(1400, function () { krok('kamera'); }); } } });
    po('tuzka', function () { if (!pam.tuzkaPtal && !okno && S.jmeno) { if (rezim) hlaska('Tužka kreslí, prsty posouvají mapu.', 'tuzka'); else otevriOkno({ d: 'tuzka' }); } });
    po('linka', function (e) { if (rezim || !e.pole) return; zacniCesty(); tahCest(e.pole, true); if (!rezim.pole.length) { konecRezimu(); posunStred(); } else over(); kresliHned(); });
    if (V.tuzka) V.tuzka(!!pam.tuzka);

    /* ───── veřejné ───── */
    function obnov(s) {
      if (konec) return; var prvni = !S; S = s || ctx.S(); if (!S) return;
      if (cekaNavrat && !okno && !rezim && !list) { cekaNavrat = false; var c = coBylo(); videno(); if (c) otevriOkno(c); }
      if (rezim) over(); fronta(); kresli(); if (prvni) { kresliHned(); cil(); }
    }
    rozmery();
    try { S = ctx.S(); } catch (e) { S = null; } if (S) { var s0 = S; S = null; obnov(s0); }
    return {
      obnov: obnov, hlaska: hlaska, zavri: zavri,
      stop: function () { videno(); konec = true; if (naplan) cancelAnimationFrame(naplan); clearInterval(tik); casovace.forEach(clearTimeout); odhlas.forEach(function (f) { f(); }); ui.remove(); },
      _: { stav: function () { return { list: list, rezim: rezim, okno: okno, pruv: pruv, pam: pam }; }, otevri: otevri, okno: otevriOkno }
    };
  };
})();
;
/* 52_ikony.js */
/* 52_ikony.js — vlastní ikony a portréty obyvatel (SVG), kreslené pro Městečko.
   Mesto.ikona(id, velikost?) → řetězec <svg>. Obrys = currentColor, výplň = --i (barva z CSS).
   Mesto.portret(obyvatel, velikost?) → řetězec <svg>. */
(function () {
  'use strict';
  var M = window.Mesto = window.Mesto || {};
  // f = třída výplně, ostatní jsou tahy. Mřížka 24, tah 1.7, kulaté konce, trochu "od ruky".
  var I = {
    stavet: '<path class="f" d="M4.2 12.2 12 5.6l7.8 6.6v7.3H4.2z"/><path d="M2.8 13 12 5.2l9.2 7.8M5 11.6v7.9h14v-7.9"/><path d="M12 11.2v5.6M9.2 14h5.6"/>',
    cesty: '<path class="f" d="M9.7 3.5h4.6l6 17H3.7z"/><path d="M9.8 3.5 3.8 20.5M14.2 3.5l6 17M12 5v2.2M12 10.2v2.9M12 16.2v3.6"/>',
    prani: '<path class="f" d="M4.2 4.6h15.6v11.3h-8.3l-4.3 3.9v-3.9h-3z"/><path d="M4.3 6.2c0-1 .7-1.7 1.7-1.7h12c1 0 1.7.7 1.7 1.7v8.1c0 1-.7 1.7-1.7 1.7h-6.4l-4.2 3.7V16H6c-1 0-1.7-.7-1.7-1.7z"/><path class="p" d="M12 13.5c-2-1.3-3-2.3-3-3.5 0-.9.7-1.6 1.5-1.6.6 0 1.1.3 1.5.9.4-.6.9-.9 1.5-.9.8 0 1.5.7 1.5 1.6 0 1.2-1 2.2-3 3.5z"/>',
    radnice: '<path class="f" d="M3.6 12.5h16.8v7.8H3.6zM9 7.5l3-3.2 3 3.2v5H9z"/><path d="M12 4.2V1.9l2.3.8-2.3.8M9 12.3V7.6l3-3.4 3 3.4v4.7M3.7 20.3v-7.9h16.6v7.9M2.6 20.3h18.8M10.3 20.2v-3.6h3.4v3.6M6.7 15.3v1.9M17.3 15.3v1.9"/><circle cx="12" cy="9.3" r="1"/>',
    hry: '<path class="f" d="M4 4h7v7H4zM13 13h7v7h-7z"/><rect x="4" y="4" width="7" height="7" rx="1.8"/><rect x="13" y="4" width="7" height="7" rx="3.5"/><rect x="4" y="13" width="7" height="7" rx="3.5"/><rect x="13" y="13" width="7" height="7" rx="1.8"/>',
    koruna: '<circle class="f" cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="8.6"/><path d="M8.3 8.6v6.9M12 10.7l-3.5 2.6 3.6 2.2M16.1 11.6c-1.3-1.3-3-.4-3 1.4 0 1.9 1.8 2.9 3.1 1.4M13.6 8.1l1.1.9 1.1-.9" stroke-width="1.4"/>',
    lide: '<path class="f" d="M3.5 19.5c0-3.6 2-5.7 5-5.7s5 2.1 5 5.7z"/><circle cx="8.5" cy="8.7" r="3.2"/><path d="M3.3 19.6c0-3.5 2.1-5.5 5.2-5.5s5.2 2 5.2 5.5zM15 5.9a3 3 0 0 1 .6 5.8M16.6 14.5c2.5.3 4.1 2.1 4.1 5.1h-3.8"/>',
    n5: '<circle class="f" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M7.7 10.3c.5-1 1.9-1 2.4 0M13.9 10.3c.5-1 1.9-1 2.4 0"/><path class="p" d="M7.7 13.4h8.6c-.2 2.5-1.9 4-4.3 4s-4.1-1.5-4.3-4z"/>',
    n4: '<circle class="f" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M9 9.5v.9M15 9.5v.9M8.3 14.2c1.9 2.4 5.5 2.4 7.4 0"/>',
    n3: '<circle class="f" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M9 9.5v.9M15 9.5v.9M8.9 14.9c2 .7 4.2.7 6.2 0"/>',
    n2: '<circle class="f" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M9 9.9v.9M15 9.9v.9M9 15.5h6"/>',
    n1: '<circle class="f" cx="12" cy="12" r="8.8"/><circle cx="12" cy="12" r="8.8"/><path d="M9 10v.9M15 10v.9M8.7 16c1.7-1.9 4.9-1.9 6.6 0M7.8 8.1l2-.7M16.2 8.1l-2-.7"/>',
    hodiny: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="M12 7.3V12l3.2 2.1"/>',
    zamek: '<rect class="f" x="5" y="10.8" width="14" height="9.2" rx="2.2"/><path d="M8 10.7V8a4 4 0 0 1 8 0v2.7"/><rect x="5" y="10.8" width="14" height="9.2" rx="2.2"/><path d="M12 14.4v2.3"/>',
    otocit: '<path d="M5.2 9.3C6.5 6.4 9 4.8 12 4.8c4 0 7.2 3.2 7.2 7.2s-3.2 7.2-7.2 7.2c-3 0-5.5-1.7-6.6-4.3M4.6 4.9l.4 4.7 4.6-.6"/>',
    krizek: '<path d="M6.3 6.5 17.7 17.6M17.6 6.3 6.4 17.7"/>',
    fajfka: '<path d="M5 12.7c1.7 1.3 3 2.8 4.2 4.7C11.7 12.6 14.8 9 19.2 6.3"/>',
    bourat: '<path class="f" d="M3.8 13.5h9.5v6.7H3.8z"/><path d="M3.7 20.3v-5.6l2.3-1.5 2.2 1.7 2-1.7 3.1 1.9v5.2M2.6 20.3h18.8M12.3 10.9l5.2-6.3M14.9 3l5.3 4.5-1.9 2.2L13 5.2zM16.3 15.2l1.7.9M17 18.2h2"/>',
    presun: '<path d="M12 3.3v17.4M3.3 12h17.4M9.5 5.7 12 3.2l2.5 2.5M9.5 18.3l2.5 2.5 2.5-2.5M5.7 9.5 3.2 12l2.5 2.5M18.3 9.5l2.5 2.5-2.5 2.5"/>',
    vylepsit: '<path class="f" d="m12 3.5 7 7h-3.7v5.3H8.7v-5.3H5z"/><path d="m12 3.5 7 7h-3.7v5.3H8.7v-5.3H5zM8.7 19.8h6.6"/>',
    tuzka: '<path class="f" d="m4.5 19.5 1-4.4L16 4.7l3.3 3.3L8.9 18.5z"/><path d="m4.5 19.5 1-4.4L16 4.7l3.3 3.3L8.9 18.5zM13.7 7l3.3 3.3M5.5 15.1l3.4 3.4"/>',
    spendlik: '<path class="f" d="M12 21c-4.2-4.6-6.3-8-6.3-11a6.3 6.3 0 0 1 12.6 0c0 3-2.1 6.4-6.3 11z"/><path d="M12 21c-4.2-4.6-6.3-8-6.3-11a6.3 6.3 0 0 1 12.6 0c0 3-2.1 6.4-6.3 11z"/><circle class="p" cx="12" cy="9.9" r="2.2"/>',
    prace: '<rect class="f" x="3.6" y="8" width="16.8" height="11.3" rx="2"/><rect x="3.6" y="8" width="16.8" height="11.3" rx="2"/><path d="M9 7.8V6.3c0-.8.5-1.3 1.3-1.3h3.4c.8 0 1.3.5 1.3 1.3v1.5M3.7 12.8c5.3 2 11.3 2 16.6 0M12 13v2.4"/>',
    domy: '<path class="f" d="M5 11.3 12 5.5l7 5.8v8.2H5z"/><path d="M3.3 12.3 12 5l8.7 7.3M5.2 11v8.5h13.6V11M10 19.4v-4.9h4v4.9M15.8 8V4.9h1.9v4.6"/>',
    obchody: '<path class="f" d="M4 5h16l1 5H3z"/><path d="M4.3 5h15.4l1.3 4.7c0 1.4-1.1 2.3-2.3 2.3s-2.2-.9-2.2-2.3c0 1.4-1 2.3-2.2 2.3S12 11.1 12 9.7c0 1.4-1.1 2.3-2.3 2.3s-2.2-.9-2.2-2.3c0 1.4-1 2.3-2.2 2.3S3 11.1 3 9.7zM4.8 12.2v7.3h14.4v-7.3M7.5 19.4v-4.3h3.6v4.3M14 15.1h2.8v2H14z"/>',
    sluzby: '<path class="f" d="M12 3.5 19.5 6v5.7c0 4-2.7 7-7.5 8.8-4.8-1.8-7.5-4.8-7.5-8.8V6z"/><path d="M12 3.5 19.5 6v5.7c0 4-2.7 7-7.5 8.8-4.8-1.8-7.5-4.8-7.5-8.8V6zM12 8.3v6.8M8.6 11.7h6.8"/>',
    zabava: '<circle class="f" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17M3.5 12h17M6 6c3.3 3.3 3.3 8.7 0 12M18 6c-3.3 3.3-3.3 8.7 0 12"/>',
    spolecne: '<path class="f" d="M9.3 19.8C5 17 2.8 14.5 2.8 11.5c0-2.1 1.5-3.7 3.4-3.7 1.3 0 2.4.7 3.1 1.9.7-1.2 1.8-1.9 3.1-1.9 1.9 0 3.4 1.6 3.4 3.7 0 3-2.2 5.5-6.5 8.3z"/><path d="M9.3 19.8C5 17 2.8 14.5 2.8 11.5c0-2.1 1.5-3.7 3.4-3.7 1.3 0 2.4.7 3.1 1.9.7-1.2 1.8-1.9 3.1-1.9 1.9 0 3.4 1.6 3.4 3.7 0 3-2.2 5.5-6.5 8.3zM11.6 5.3c.7-.6 1.5-.9 2.4-.9 1.2 0 2.2.6 2.9 1.6.6-.7 1.3-1 2.1-1 1.5 0 2.6 1.2 2.6 2.9 0 2-1.2 3.7-3.5 5.6"/>',
    ozdoby: '<circle class="f" cx="12" cy="8.7" r="5.2"/><circle class="p" cx="12" cy="8.7" r="1.7"/><path d="M12 7c-1.9-4 1.9-4 0 0 2.8-3.3 5 0 1.7 1.2C18 8.2 16.6 12 13.4 9.8c2.1 3.8-1.8 4.6-1.7.9-1.5 3.8-5.2 1.5-1.7-1C5.8 10.6 6 6.5 10.5 8c-2.8-3.1.6-4.8 1.5-1zM12 13v7.7M12 19c-.5-2.6-2.3-3.9-5-3.9.2 2.6 2 4 5 3.9zM12 17.6c.4-2 1.8-3 4.1-3-.1 2.1-1.6 3.2-4.1 3z"/>',
    zelen: '<path class="f" d="M12 3.3c3 0 4.6 1.9 4.6 4.2 1.7.6 2.7 2 2.7 3.7 0 2.4-1.9 4-4.3 4H9c-2.4 0-4.3-1.6-4.3-4 0-1.7 1-3.1 2.7-3.7 0-2.3 1.6-4.2 4.6-4.2z"/><path d="M12 3.3c3 0 4.6 1.9 4.6 4.2 1.7.6 2.7 2 2.7 3.7 0 2.4-1.9 4-4.3 4H9c-2.4 0-4.3-1.6-4.3-4 0-1.7 1-3.1 2.7-3.7 0-2.3 1.6-4.2 4.6-4.2zM12 10v10.7M12 14.5l2.6-2.3M9 20.7h6"/>',
    guma: '<path class="f" d="m9.3 19-4.8-4.8 5.3-5.3 5.7 5.7L11.2 19z"/><path d="M11.2 19H9.3l-4.2-4.2c-.6-.6-.6-1.4 0-2l7.7-7.7c.6-.6 1.4-.6 2 0l4.5 4.5c.6.6.6 1.4 0 2zM9.3 8.7l6 6M7.5 19.3h12"/>',
    hvezda: '<path class="f" d="m12 3.6 2.5 5.3 5.8.7-4.3 4 1.2 5.8-5.2-2.9-5.2 2.9L8 13.6l-4.3-4 5.8-.7z"/><path d="m12 3.6 2.5 5.3 5.8.7-4.3 4 1.2 5.8-5.2-2.9-5.2 2.9L8 13.6l-4.3-4 5.8-.7z"/>',
    kronika: '<path class="f" d="M12 6.5C9.5 5 6.5 4.7 3.7 5.3v13c2.8-.6 5.8-.3 8.3 1.2 2.5-1.5 5.5-1.8 8.3-1.2v-13C17.5 4.7 14.5 5 12 6.5z"/><path d="M12 6.5C9.5 5 6.5 4.7 3.7 5.3v13c2.8-.6 5.8-.3 8.3 1.2 2.5-1.5 5.5-1.8 8.3-1.2v-13C17.5 4.7 14.5 5 12 6.5zM12 6.7v12.5M6.5 9c1 0 2 .1 2.9.4M6.5 12.4c1 0 2 .1 2.9.4M17.5 9c-1 0-2 .1-2.9.4"/>',
    darek: '<path class="f" d="M4.5 11h15v9h-15z"/><path d="M3.7 7.7h16.6V11H3.7zM5 11.2v8.9h14v-8.9M12 7.8v12.2M12 7.5C9.3 7.6 7.3 6.7 7.5 5c.2-1.9 3.4-1.9 4.5 2.5C13.1 3.1 16.3 3.1 16.5 5c.2 1.7-1.8 2.6-4.5 2.5z"/>',
    srdce: '<path class="p" d="M12 20C6.7 16.3 4 13.2 4 9.6 4 7 5.9 5.1 8.2 5.1c1.6 0 3 .9 3.8 2.4.8-1.5 2.2-2.4 3.8-2.4C18.1 5.1 20 7 20 9.6c0 3.6-2.7 6.7-8 10.4z"/>',
    sipka: '<path d="M9 5.5c1.6 2.6 3.6 4.7 6 6.5-2.4 1.8-4.4 3.9-6 6.5"/>',
    zpetsipka: '<path d="M15 5.5c-1.6 2.6-3.6 4.7-6 6.5 2.4 1.8 4.4 3.9 6 6.5"/>',
    zpravy: '<path class="f" d="M5 16.5c1.3-1.2 1.5-2.7 1.5-5.5 0-3.3 2.2-5.7 5.5-5.7s5.5 2.4 5.5 5.7c0 2.8.2 4.3 1.5 5.5z"/><path d="M5 16.5c1.3-1.2 1.5-2.7 1.5-5.5 0-3.3 2.2-5.7 5.5-5.7s5.5 2.4 5.5 5.7c0 2.8.2 4.3 1.5 5.5zM12 5.2V3.5M9.9 19c.7 1.3 3.5 1.3 4.2 0"/>',
    vyber: '<path class="f" d="M4 14.5h16v5.2H4z"/><path d="M12 3.5v8.3M8.7 8.7 12 12l3.3-3.3M4 14.5h4.2c.4 1.5 1.8 2.5 3.8 2.5s3.4-1 3.8-2.5H20v5.2H4z"/>',
    cesta: '<path class="f" d="m12 5.5 9.5 6L12 17.5l-9.5-6z"/><path d="m12 5.5 9.5 6-9.5 6-9.5-6zM7.5 8.6l2.2 1.4M12 11.5l2 1.3M16.2 14l1 .6"/>',
    dlazba: '<path class="f" d="m12 5.5 9.5 6L12 17.5l-9.5-6z"/><path d="m12 5.5 9.5 6-9.5 6-9.5-6zM7.2 8.5l9.6 6M16.8 8.5l-9.6 6"/>',
    pesina: '<path class="f" d="M3 14c3.5-5 8-1.5 11-4.5 1.8-1.8 3.5-3 7-3v5c-4 0-5 1.5-7.5 3.3C9.7 17.5 6 14 3 18z"/><path d="M3 13.5c3.5-4.5 8-1 11-4 1.8-1.8 3.5-3 7-3M3 18c3-4 6.7-.5 10.5-3.2 2.5-1.8 3.5-3.3 7.5-3.3M9 14v.1M15.5 10.7v.1"/>',
    oko: '<path class="f" d="M2.8 12c2.5-4 5.7-6 9.2-6s6.7 2 9.2 6c-2.5 4-5.7 6-9.2 6s-6.7-2-9.2-6z"/><path d="M2.8 12c2.5-4 5.7-6 9.2-6s6.7 2 9.2 6c-2.5 4-5.7 6-9.2 6s-6.7-2-9.2-6z"/><circle cx="12" cy="12" r="2.7"/>',
    foto: '<rect class="f" x="3.5" y="7.5" width="17" height="11.5" rx="2.2"/><path d="M8 7.4 9.3 5h5.4L16 7.4M5.7 7.5h12.6c1.2 0 2.2 1 2.2 2.2v7.1c0 1.2-1 2.2-2.2 2.2H5.7c-1.2 0-2.2-1-2.2-2.2V9.7c0-1.2 1-2.2 2.2-2.2z"/><circle cx="12" cy="13" r="3.2"/>',
    vic: '<path d="M6 12v.1M12 12v.1M18 12v.1" stroke-width="3"/>'
  };
  M.ikona = function (id, v, tr) {
    v = v || 24;
    return '<svg class="mi ' + (tr || '') + '" width="' + v + '" height="' + v + '" viewBox="0 0 24 24" aria-hidden="true">' + (I[id] || I.vic) + '</svg>';
  };
  M.ikona.ma = function (id) { return !!I[id]; };

  /* ── krajina: totéž místo ve čtyřech dobách. scena(doba 1–4, 'uvod0'|'uvod1'|'uvod2'|'zalozeni'|'zricenina'|'mala') ── */
  function dum(x, y, w, h, st, zd, v) { v = v || h * .75; return '<path fill="' + (zd || '#F6E8D0') + '" d="M' + x + ' ' + (y - h) + 'h' + w + 'v' + h + 'h-' + w + 'z"/><path fill="' + st + '" d="M' + (x - w * .1) + ' ' + (y - h + 1) + 'l' + w * .27 + ' -' + v + 'h' + w * .66 + 'l' + w * .27 + ' ' + v + 'z"/><path fill="#6F8D9C" d="M' + (x + w * .16) + ' ' + (y - h * .72) + 'h' + w * .18 + 'v' + h * .32 + 'h-' + w * .18 + 'zM' + (x + w * .66) + ' ' + (y - h * .72) + 'h' + w * .18 + 'v' + h * .32 + 'h-' + w * .18 + 'z"/><path fill="#7A5138" d="M' + (x + w * .42) + ' ' + (y - h * .6) + 'h' + w * .16 + 'v' + h * .6 + 'h-' + w * .16 + 'z"/>'; }
  function srub(x, y, w, h) { var s = '<path fill="#A9764A" d="M' + x + ' ' + (y - h) + 'h' + w + 'v' + h + 'h-' + w + 'z"/>', i; for (i = 1; i < 4; i++) s += '<path stroke="#7F5432" stroke-width="1" d="M' + x + ' ' + (y - h * i / 4) + 'h' + w + '"/>'; return s + '<path fill="#6E4E36" d="M' + (x - 4) + ' ' + (y - h + 1) + 'l' + (w / 2 + 4) + ' -' + h * .8 + 'l' + (w / 2 + 4) + ' ' + h * .8 + 'z"/><path fill="#4E3525" d="M' + (x + w * .4) + ' ' + (y - h * .7) + 'h' + w * .22 + 'v' + h * .7 + 'h-' + w * .22 + 'z"/>'; }
  function stan(x, y, v) { return '<path fill="#F3E3C3" d="M' + x + ' ' + y + 'l' + v * .7 + ' -' + v + 'l' + v * .7 + ' ' + v + 'z"/><path fill="#D8BE93" d="M' + (x + v * .7) + ' ' + (y - v) + 'l' + v * .7 + ' ' + v + 'h-' + v * .5 + 'z"/><path fill="#6E4E36" d="M' + (x + v * .7) + ' ' + (y - v * .62) + 'l' + v * .2 + ' ' + v * .62 + 'h-' + v * .4 + 'z"/>'; }
  function strom(x, y, v, b) { return b ? '<path fill="#7A5A41" d="M' + (x - v * .05) + ' ' + (y - v * .3) + 'h' + v * .1 + 'v' + v * .3 + 'h-' + v * .1 + 'z"/><circle cx="' + x + '" cy="' + (y - v * .6) + '" r="' + v * .34 + '" fill="#7FA65C"/><circle cx="' + (x + v * .16) + '" cy="' + (y - v * .5) + '" r="' + v * .24 + '" fill="#6E9750"/>' : '<path fill="#6C9464" d="M' + x + ' ' + (y - v) + 'l' + v * .27 + ' ' + v * .95 + 'h-' + v * .54 + 'z"/><path fill="#5D8558" d="M' + x + ' ' + (y - v) + 'l' + v * .27 + ' ' + v * .95 + 'h-' + v * .2 + 'z"/>'; }
  function ohen(x, y, v) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + v * 1.6 + '" ry="' + v * .4 + '" fill="#F6C869" opacity=".45"/><path stroke="#6E4E36" stroke-width="' + v * .22 + '" stroke-linecap="round" d="M' + (x - v * .7) + ' ' + y + 'l' + v * 1.4 + ' -' + v * .2 + 'M' + (x - v * .7) + ' ' + (y - v * .2) + 'l' + v * 1.4 + ' ' + v * .2 + '"/><path fill="#E58A3A" d="M' + x + ' ' + (y - v * 1.7) + 'c' + v * .9 + ' ' + v * .8 + ' ' + v * .6 + ' ' + v * 1.6 + ' 0 ' + v * 1.6 + 's-' + v * .9 + ' -' + v * .8 + ' 0 -' + v * 1.6 + 'z"/><path fill="#F9D66B" d="M' + x + ' ' + (y - v) + 'c' + v * .45 + ' ' + v * .4 + ' ' + v * .3 + ' ' + v * .9 + ' 0 ' + v * .9 + 's-' + v * .45 + ' -' + v * .5 + ' 0 -' + v * .9 + 'z"/>'; }
  function vuz(x, y, v) { return '<g transform="translate(' + x + ' ' + y + ') scale(' + v + ')"><path fill="#F8EEDA" d="M-26-14c-5-30 57-30 52 0z"/><path stroke="#DCC7A2" stroke-width="1.5" fill="none" d="M-12-14c-3-20 0-22 2-22M12-14c3-20 0-22-2-22M0-14v-22"/><path fill="#8A5A38" d="M-29-15h58l-4 11h-50z"/><path stroke="#6E4E36" stroke-width="3" stroke-linecap="round" d="M27-9l24 6"/><g fill="none" stroke="#5B3D28" stroke-width="2.6"><circle cx="-16" r="8.5"/><circle cx="15" r="8.5"/><path stroke-width="1.3" d="M-24.5 0h17M-16-8.5v17M6.5 0h17M15-8.5v17"/></g></g>'; }
  var ZRIC = '<g fill="#B3A797"><path d="M286 96V58l5 3 3-5 6 4v36zM300 96V72l12 6 8-9 6 7v20zM326 96V48l6 5 4-6 7 4v45z"/></g><path fill="#8E8374" d="M331 62h6v9h-6zM291 72h4v8h-4zM309 86c0-6 8-6 8 0v10h-8z"/><path fill="#7FA65C" d="M283 97c10-7 20 1 30-3s22-3 34 3z"/>';
  var ZAMEK = '<g fill="#F3E6CF"><path d="M286 96V56h13v40zM299 96V68h28v28zM327 96V44h15v52z"/></g><path fill="#B9553A" d="M283 57l9.5-20 9.5 20zM298 69l5-10h20l5 10zM324 45l10.5-24L345 45z"/><path fill="#6F8D9C" d="M290 66h5v8h-5zM331 56h6v10h-6zM304 76h5v7h-5zM316 76h5v7h-5z"/><path stroke="#6E4E36" stroke-width="1.2" d="M292.5 37v-9M334.5 21V11"/><path fill="#BE4668" d="M292.5 28l9 3-9 3z"/><path fill="#3F6C8F" d="M334.5 11l9 3-9 3z"/>';
  M.scena = function (d, co) {
    co = co || ''; var uv = /^uvod/.test(co), k = +co.slice(4) || 0, s = '', noc = uv && k === 1;
    var nebe = noc ? ['#F2C9A0', '#F7E3BE'] : uv && !k ? ['#C5DCE8', '#F3EAD6'] : ['#C9DFE9', '#F3EFDC'], kl = 'sc' + d + co;
    s += '<defs><linearGradient id="' + kl + '" gradientUnits="userSpaceOnUse" x1="0" y1="-40" x2="0" y2="120"><stop offset="0" stop-color="' + nebe[0] + '"/><stop offset="1" stop-color="' + nebe[1] + '"/></linearGradient></defs><path fill="url(#' + kl + ')" d="M-900-900h2200v1500H-900z"/>';
    if (co !== 'mala') s += '<g fill="#FFFDF6" opacity="' + (noc ? .45 : .8) + '"><path d="M96 40c2-10 18-11 21-2 6-5 15-1 14 6h-46c-3-5 4-9 11-4zM210 22c2-8 14-9 17-2 5-4 12-1 11 5h-37c-2-4 4-7 9-3z"/></g>';
    if (noc) s += '<circle cx="80" cy="84" r="17" fill="#F9E7B0"/>';
    s += '<path fill="#C6D7B2" d="M-900 130C-500 60-180 130 40 104S240 90 330 92s300 30 970-20v700H-900z"/>' + (M.scena.zamek ? ZAMEK : ZRIC);
    s += strom(30, 118, 30) + strom(47, 120, 24) + strom(62, 118, 28) + (co === 'zalozeni' ? '' : strom(238, 104, 20) + strom(252, 104, 26)) + strom(372, 108, 30) + strom(388, 110, 24) + strom(-40, 122, 34) + strom(-62, 126, 28) + strom(440, 112, 30) + strom(462, 112, 36) + strom(-150, 128, 30) + strom(560, 112, 30);
    s += '<path fill="#AECA8C" d="M-900 190C-420 120-120 176 90 150s330-22 520-4 470 20 690 0v700H-900z"/>';
    if (co === 'zricenina') return obal(s, '236 34 156 68');
    if (d === 1 && co !== 'uvod0') s += (uv || co === 'zalozeni' ? '' : srub(262, 164, 34, 17)) + (co === 'zalozeni' ? '' : stan(312, 172, co === 'uvod1' ? 24 : 20));
    if (d === 1 && !uv && co !== 'zalozeni') s += stan(70, 170, 20) + srub(116, 166, 36, 18);
    if (d === 2) s += dum(52, 170, 40, 18, '#8A6A48', '#F0E0C4') + srub(108, 164, 34, 17) + dum(168, 160, 36, 17, '#B9553A') + dum(256, 162, 42, 19, '#C2643F') + srub(318, 168, 34, 17) + strom(228, 168, 32, 1);
    if (d >= 3) s += '<path fill="#F6E8D0" d="M176 116h16v50h-16z"/><path fill="#6B5A4E" d="M173 117l11-34 11 34z"/>' + dum(190, 166, 44, 21, '#B9553A') + dum(36, 174, 44, 21, '#C2643F') + dum(92, 168, 38, 20, '#A9512F', '#EFD3C2') + dum(136, 164, 34, 17, '#B9553A') + dum(250, 164, 42, 21, '#5F6E7A', '#F1D9D3') + dum(306, 168, 44, 21, '#C2643F') + strom(238, 172, 32, 1) + strom(84, 176, 26, 1);
    if (d === 4) s += dum(-24, 176, 48, 34, '#B9553A', '#F3E1C0', 16) + dum(356, 170, 50, 36, '#A9512F', '#E8DDC9', 16) + dum(416, 174, 44, 24, '#5F6E7A') + dum(-86, 178, 46, 24, '#C2643F') + dum(270, 186, 40, 22, '#B9553A', '#D9E2CF');
    s += '<path fill="#9BBD74" d="M-900 246C-380 176-60 226 150 206s330-24 560-4 380 20 590 0v700H-900z"/>';
    if (co !== 'mala') s += '<path fill="#7FB3C4" d="M36 246c-6-16 44-26 82-20s44 22 10 32-86 8-92-12z"/><path fill="none" stroke="#B9D9DF" stroke-width="2" stroke-linecap="round" d="M62 240h22M92 248h26"/><path stroke="#6E8B4E" stroke-width="2" stroke-linecap="round" d="M38 240v-14M43 243v-18M134 250v-15M139 247v-12"/>';
    s += '<path fill="' + (d > 2 ? '#CFC4B2' : '#DCC797') + '" d="M236 640V310c-10-40 12-60 34-78 14-12 10-26-4-34l8-3c22 10 26 28 10 44-18 18-26 38-10 71V640z"/>';
    if (co !== 'mala') { var tr = '', ti; for (ti = 0; ti < 26; ti++) { var tx = (ti * 97) % 460 - 30, ty = 216 + (ti * 53) % 120; if (!(tx > 28 && tx < 154 && ty < 272) && !(tx > 226 && tx < 298)) tr += 'M' + tx + ' ' + ty + 'l-2-5M' + tx + ' ' + ty + 'v-7M' + tx + ' ' + ty + 'l2-5'; } s += '<path stroke="#7FA558" stroke-width="1.2" stroke-linecap="round" d="' + tr + '"/>'; }
    if (co === 'uvod0') s += vuz(222, 232, 1.05); else if (co === 'uvod1') s += vuz(222, 214, .95) + ohen(312, 236, 12); else if (co === 'uvod2') s += vuz(214, 212, .7) + ohen(262, 224, 8); else if (d === 1 && co !== 'zalozeni') s += vuz(196, 206, .7) + ohen(238, 206, 8); else if (co === 'zalozeni') s += vuz(330, 206, .8) + ohen(60, 214, 9);
    return obal(s, (uv || co === 'oslava') && window.innerHeight > window.innerWidth * 1.15 ? '182 -14 174 380' : co === 'pruh' ? '0 34 400 176' : co === 'mala' ? '30 24 330 200' : co === 'zalozeni' ? '-10 0 420 356' : '0 0 400 300');
  };
  function obal(s, vb) { return '<svg class="m-kr" viewBox="' + vb + '" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' + s + '</svg>'; }

  /* ── portréty: poprsí v kolečku, vždy stejné pro stejného člověka ── */
  var PLET = ['#F3CFB3', '#EBC0A0', '#F6D9C2', '#DDAA85', '#F0C8AA'];
  var VLAS = ['#5A3A28', '#2F2320', '#A8683A', '#D9A85C', '#7A4A30', '#B4502E', '#463530', '#C98F4E'];
  var SAT = ['#BE4668', '#3F6C8F', '#4E8F6B', '#D49A3A', '#7B6A9E', '#C46A44', '#5E8C94', '#94534A'];
  var POZ = ['#F3E1D2', '#DFE8DD', '#DDE6EC', '#F4E3C4', '#EBDDE6', '#E6E4D3'];
  function h(s) { var a = 2166136261; s = String(s); for (var i = 0; i < s.length; i++) { a ^= s.charCodeAt(i); a = Math.imul(a, 16777619); } return a >>> 0; }
  M.portret = function (o, v) {
    v = v || 48; o = o || {};
    var n = h(o.id || o.jmeno), pod = o.podoba == null ? n % 8 : o.podoba, vek = o.vek == null ? 35 : o.vek;
    var plet = PLET[(n >>> 3) % 5], vl = vek > 62 ? (n & 1 ? '#D9D4CE' : '#B9B3AD') : VLAS[(pod + (n >>> 6)) % 8], sat = SAT[(pod * 3 + (n >>> 9)) % 8], poz = POZ[(n >>> 12) % 6];
    var dite = vek < 15, z = !!o.zena, st = pod % 4, W = null;
    // stejný člověk jako na mapě: barvy, účes, vousy, brýle i čepice ze vzhledu postavy
    try { W = M.postavy && M.postavy.vzhled ? M.postavy.vzhled(o) : null; } catch (e) { W = null; }
    if (W) { plet = W.plet || plet; vl = W.vlasy || vl; sat = W.vrsek || sat; st = z ? { drdol: 1, copy: 2, dvaculiky: 2, culik: 2, dlouhe: 0, kudrny: 0 }[W.uces] : { ples: 1, rozcuch: 2, kudrny: 2 }[W.uces]; if (st == null) st = z ? 3 : 0; }
    var ob = '#4A322B', s = '';
    var cy = dite ? 27 : 23, r = dite ? 9.6 : 9;
    function top(d) { return '<path fill="' + vl + '" d="' + d + '"/>'; }
    var y = cy - 23; // posun hlavy u dětí
    // vlasy za hlavou
    if (z && st === 0) s += '<path fill="' + vl + '" d="M13 ' + (24 + y) + 'c-1-19 23-19 22 0 .4 5 .8 8 2 12-7 3-19 3-26 0 1.2-4 1.6-7 2-12z"/>';
    if (z && st === 1) s += '<circle cx="24" cy="' + (11 + y) + '" r="5" fill="' + vl + '"/>';
    if (z && st === 2) s += '<path fill="' + vl + '" d="M14 ' + (22 + y) + 'c-5 2-6 8-4 13 4-1 5-5 5-9zM34 ' + (22 + y) + 'c5 2 6 8 4 13-4-1-5-5-5-9z"/>';
    if (z && st === 3) s += '<path fill="' + vl + '" d="M13.5 ' + (22 + y) + 'c0-15 21-15 21 0 .5 4 .3 6-.5 9H14c-.8-3-1-5-.5-9z"/>';
    // tělo
    s += '<path fill="' + sat + '" d="M7 49c0-10 6-15 17-15s17 5 17 15z"/>';
    s += '<path fill="' + plet + '" d="M20.5 30h7v5.5c0 3-7 3-7 0z"/>';
    if ((n >>> 15) % 3 === 0) s += '<path fill="#FFF8EE" d="m18 35 6 5.5 6-5.5-2.3-1.2L24 37l-3.7-3.2z"/>';
    else if ((n >>> 15) % 3 === 1) s += '<path fill="none" stroke="#FFF8EE" stroke-width="1.6" opacity=".7" d="M9 43c9 3 21 3 30 0"/>';
    // hlava
    s += '<ellipse cx="24" cy="' + cy + '" rx="' + r + '" ry="' + (r + 1) + '" fill="' + plet + '"/>';
    s += '<circle cx="' + (24 - r) + '" cy="' + (cy + 1) + '" r="1.9" fill="' + plet + '"/><circle cx="' + (24 + r) + '" cy="' + (cy + 1) + '" r="1.9" fill="' + plet + '"/>';
    // účes
    if (z) s += top(st === 1 ? 'M14.3 ' + (22 + y) + 'c-.8-13 20.2-13 19.4 0-3-5.5-6-6.5-9.7-6.5s-6.7 1-9.7 6.5z' : 'M14.2 ' + (23 + y) + 'c-1.5-14.5 21-14.5 19.6 0-2-1.5-3.3-4-4-6.5-3.6 2.8-9 3.2-12 2.6-1 1.7-2.2 3-3.6 3.9z');
    else if ((W ? W.uces === 'ples' : vek > 55) && st === 1) s += top('M14.5 ' + (24 + y) + 'c-1.5-3-1-6 1-7.5.3 2 .3 4-1 7.5zM33.5 ' + (24 + y) + 'c1.5-3 1-6-1-7.5-.3 2-.3 4 1 7.5z');
    else s += top(st === 2 ? 'M14.2 ' + (21 + y) + 'c-2-6 2-10 6-9.5 3-3 13-1 13.8 4 .4 2 .3 3.5-.2 5.5-1.5-1-2.3-2.5-2.6-4.5-5 1.5-10 .5-13-.5-1.5 1-3 3-4 5z' : 'M14.2 ' + (21.5 + y) + 'c-1.5-13.5 21-13.5 19.6 0-1.3-1-2-2.6-2.3-4.5h-15c-.4 2-1.2 3.5-2.3 4.5z');
    // vousy, brýle, čepice
    if (W ? W.vousy === 'plnovous' || W.vousy === 'bradka' : !z && vek > 24 && (n >>> 18) % 3 === 0) s += '<path fill="' + vl + '" d="M15.8 ' + (25 + y) + 'c1 1.7 2.5 2.3 4 2.3 1.5-1.2 7-1.2 8.4 0 1.5 0 3-.6 4-2.3.3 6-3 9.3-8.2 9.3s-8.5-3.3-8.2-9.3z"/>';
    else if (W ? W.vousy === 'knir' : !z && vek > 45 && (n >>> 18) % 3 === 1) s += '<path fill="' + vl + '" d="M19 ' + (28 + y) + 'c1.5-2 3.5-2 5-1.2 1.5-.8 3.5-.8 5 1.2-1.7.9-3.5.9-5 .2-1.5.7-3.3.7-5-.2z"/>';
    s += '<g fill="' + ob + '"><circle cx="20.3" cy="' + (cy + .8) + '" r="1.150"/><circle cx="27.7" cy="' + (cy + .8) + '" r="1.150"/></g>';
    s += '<g fill="#E0806E" opacity=".38"><circle cx="17.6" cy="' + (cy + 4) + '" r="1.9"/><circle cx="30.4" cy="' + (cy + 4) + '" r="1.9"/></g>';
    var na = o.nalada == null ? 70 : o.nalada;
    s += '<path fill="none" stroke="' + ob + '" stroke-width="1.3" stroke-linecap="round" d="' + (na >= 60 ? 'M21.3 ' + (cy + 5) + 'c1.4 1.8 4 1.8 5.4 0' : na >= 35 ? 'M21.6 ' + (cy + 5.7) + 'c1.5.4 3.3.4 4.8 0' : 'M21.5 ' + (cy + 6.4) + 'c1.4-1.3 3.6-1.3 5 0') + '"/>';
    if (W ? W.bryle : !dite && (n >>> 21) % 4 === 0 || vek > 68) s += '<g fill="none" stroke="' + ob + '" stroke-width="1.1"><circle cx="20.2" cy="' + (cy + .8) + '" r="3"/><circle cx="27.8" cy="' + (cy + .8) + '" r="3"/><path d="M23.2 ' + (cy + .5) + 'h1.6"/></g>';
    if (W && W.cepice) {
      var hy = cy - 7, cz = (W._v || []).filter(function (q) { return q[0] === 'c'; })[0], C = cz && cz[2] && cz[2][1] ? 'rgb(' + cz[2][1].join(',') + ')' : '#B5533F';
      if (/klobouk|slamak/.test(W.cepice)) {  s += '<ellipse cx="24" cy="' + (hy + 1) + '" rx="15.5" ry="3.2" fill="' + C + '"/><path fill="' + C + '" d="M15 ' + (hy + 1) + 'c0-13 18-13 18 0z"/><path stroke="#6B4A38" stroke-width="1.6" opacity=".6" d="M15.3 ' + (hy - 1.5) + 'h17.4"/>'; }
      else if (W.cepice === 'satek') s += '<path fill="' + C + '" d="M12.8 ' + (cy + 5) + 'c-3-22 25.4-22 22.4 0-1.5-6-4-10-11.2-10s-9.7 4-11.2 10z"/>';
      else if (W.cepice === 'kuchar') s += '<path fill="#FBF7EE" d="M15.5 ' + (hy + 2) + 'v-5c-5-1-3-8 2-7 2-4 11-4 13 0 5-1 7 6 2 7v5z"/>';
      else if (/placata|postacka/.test(W.cepice)) s += '<path fill="' + (W.cepice === 'postacka' ? '#35608F' : C) + '" d="M13.5 ' + (hy + 1.5) + 'c-1-10 22-11 21.5 0 3 0 4 1.5 3.5 2.5-8-2.5-17-2-25-2.5z"/>';
      else if (W.cepice === 'celenka') s += '<path fill="none" stroke="' + C + '" stroke-width="2.4" d="M14.5 ' + (hy + 3.5) + 'c4-7 15-7 19 0"/>';
      else if (W.cepice === 'venecek') s += '<g fill="#E8899A">' + [15.5, 19.5, 24, 28.5, 32.5].map(function (x, i) { return '<circle cx="' + x + '" cy="' + (hy + [2, -.6, -1.5, -.6, 2][i]) + '" r="2.1"/>'; }).join('') + '</g>';
      else s += '<path fill="' + C + '" d="M14 ' + (hy + 3) + 'c-1-14 21-14 20 0z"/><path stroke="#FFF8EE" opacity=".55" stroke-width="2" d="M14 ' + (hy + 2) + 'h20"/>';
    }
    return '<svg class="mp" width="' + v + '" height="' + v + '" viewBox="0 0 48 48" aria-hidden="true"><g><path fill="' + poz + '" d="M0 0h48v48H0z"/>' + s + '</g></svg>';
  };
})();
;
/* 60_sklad.js */
/* Městečko — SKLAD: společné řádky klíč → data, zápis bez čekání, fronta bez připojení, čas serveru, přítomnost druhého.
   Mesto.sklad(rezim, o) → { radky: Map(k → d), kdo, now(), zapis(zmeny, akce?), on(jm, fn), start(), stop(), sync(), hlava, jinde, stav, nacteno, ceka }
   rezim 'server': o = {kdo, rpc(jm, args), kanal?(tema) → linka}; rezim 'dev': o = {kdo}, vše v localStorage + BroadcastChannel, bez sítě.
   o.prehraj(radky, now, kdo, akce) → {zmeny}|{chyba}: když druhý mezitím něco změnil, akce se podle něj spočítá znovu (Mesto.sim.akce), nikdy se nepřepisuje naslepo.
   Události: zmena {cizi:[klíče]} · stav (stav | 'jinde') · zruseno {a, chyba, kdo} · chyba (text pro hráče)
   PRAVIDLA, na kterých to stojí:
   1. `zaklad` = přesně to, co je na serveru po pořadí `od`; `fronta` = moje akce, o kterých server ještě neřekl ano. radky = zaklad + fronta.
   2. Každá akce má číslo. Nepřijde-li odpověď, pošle se totéž číslo znovu a server ji podruhé neprovede.
   3. Každá akce si pamatuje `od`, nad kterým byla spočítaná, a s ním se i posílá. Změnilo-li se od té doby cokoli, server ji nevezme a spočítá se znovu.
   4. Dokud nevím, jak dopadlo poslední odeslání, neptám se přes get (viděl bych vlastní zápis a akci bych spočítal podruhé), jen opakuji put. */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis, Mesto = G.Mesto = G.Mesto || {};
  var L = { blizko: 3000, sam: 12000, tep: 5000, druhy: 13000, limit: 15000, sber: 120, uloz: 700, davka: 240, skupin: 40 };
  var perf = function () { return G.performance && performance.now ? performance.now() : Date.now(); };
  function nahodne() { var a = new Uint8Array(10), s = ''; if (G.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else for (var j = 0; j < 10; j++) a[j] = Math.random() * 256; for (var i = 0; i < 10; i++) s += (a[i] & 31).toString(32); return s; }

  /* osamělou půlku emoji a znak nula databáze nevezme a celá fronta by na nich uvázla */
  function cisty(o) { return JSON.parse(JSON.stringify(o), function (k, v) { return typeof v === 'string' ? v.replace(/[\ud800-\udbff][\udc00-\udfff]|[\ud800-\udfff]|\u0000/g, function (z) { return z.length === 2 ? z : ''; }) : v; }); }

  /* stejná data bez ohledu na pořadí položek (databáze si je řadí po svém) */
  function shodne(a, b) { if (a === b) return true; if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false; var k = Object.keys(a); return k.length === Object.keys(b).length && k.every(function (x) { return x in b && shodne(a[x], b[x]); }); }

  /* localStorage, které smí i chybět nebo být plné */
  function Uloziste(ls) {
    var nahr = {};
    return {
      vem: function (k) { try { var t = ls ? ls.getItem(k) : null; return t === null || t === undefined ? (k in nahr ? nahr[k] : null) : t; } catch (e) { return k in nahr ? nahr[k] : null; } },
      dej: function (k, t) { try { ls.setItem(k, t); delete nahr[k]; return true; } catch (e) { nahr[k] = t; return false; } },
      smaz: function (k) { delete nahr[k]; try { ls.removeItem(k); } catch (e) {} },
      klice: function (pred) { var o = []; try { for (var i = 0; i < ls.length; i++) { var k = ls.key(i); if (k && k.indexOf(pred) === 0) o.push(k); } } catch (e) {} Object.keys(nahr).forEach(function (k) { if (k.indexOf(pred) === 0 && o.indexOf(k) < 0) o.push(k); }); return o.sort(); }
    };
  }

  /* ───── zkušební „server" v prohlížeči: totéž co sql/v9_mesto_navrh.sql (shodu hlídá test/sklad_shoda.py) ───── */
  var ID = '[A-Za-z0-9_.:-]{1,48}', C = '([0-9]|[1-3][0-9]|4[0-7])';
  var KLIC = new RegExp('^(m|b/[A-Za-z0-9_-]{1,24}|c/' + C + '[.]' + C + '|[pn]/' + ID + '|[ku]/(teri|miki)|[zs]/' + ID + '/(teri|miki))$');
  function delka(t) { return G.TextEncoder ? new TextEncoder().encode(t).length : unescape(encodeURIComponent(t)).length; }
  function pgText(d) { if (Array.isArray(d)) return '[' + d.map(pgText).join(', ') + ']'; if (d && typeof d === 'object') return '{' + Object.keys(d).map(function (k) { return JSON.stringify(k) + ': ' + pgText(d[k]); }).join(', ') + '}'; return JSON.stringify(d); }
  function MistniServer(U, cas) {
    var K = 'mesto-dev:server', s = this; cas = cas || Date.now;
    function cti() { var o = null; try { o = JSON.parse(U.vem(K)); } catch (e) {} return o && o.r ? o : { r: {}, n: 0, kanal: 'mesto:' + nahodne(), akce: {}, tu: {} }; }
    function zmeny(S, od, kdo) {
      od = Math.max(od || 0, 0); S.tu[kdo] = cas(); var o = [], k;
      for (k in S.r) if (S.r[k].p > od) o.push({ k: k, v: S.r[k].v, d: S.r[k].d, kdo: S.r[k].kdo, p: S.r[k].p });
      o.sort(function (a, b) { return a.p - b.p; }); var dal = o.length > 500; o = o.slice(0, 500); if (o.length) od = o[o.length - 1].p; o.forEach(function (x) { delete x.p; });
      return { role: kdo, cas: cas(), kanal: S.kanal, jinde: (S.tu[kdo === 'miki' ? 'teri' : 'miki'] || 0) > cas() - 30000, od: od, dal: dal, radky: o };
    }
    s.get = function (kdo, od) { var S = cti(), r = zmeny(S, od, kdo); U.dej(K, JSON.stringify(S)); return r; };
    s.put = function (kdo, radky, od) {
      if (!Array.isArray(radky) || radky.length > 300 || delka(JSON.stringify(radky)) > 400000) throw { code: '22023', message: 'bad' };
      var S = cti(), ok = [], stret = [], zle = [], zast = false, ted = cas(), sk = [], podle = {}, k;
      if (od !== null && od !== undefined) for (k in S.r) if (S.r[k].p > od && k.slice(0, 2) !== 'u/') zast = true;
      radky.forEach(function (e, i) { e = e && typeof e === 'object' ? e : {}; var g = e.g === null || e.g === undefined ? '#' + (i + 1) : String(e.g); if (!podle['$' + g]) sk.push(podle['$' + g] = { g: g, r: [] }); podle['$' + g].r.push(e); });
      for (var i = 0; i < sk.length; i++) {
        var g = sk[i].g, r = sk[i].r, proc = null, kk = null, videl = {}, nove = 0, j, x, d, v, c;
        if (g[0] !== '#' && S.akce[kdo + '/' + g]) { ok.push(g); continue; }
        if (zast) continue;
        if (g[0] !== '#' && !/^[a-z0-9]{6,24}$/.test(g)) proc = 'akce';
        for (j = 0; j < r.length && !proc; j++) {
          x = r[j]; kk = x.k === undefined ? null : x.k; d = x.d; v = x.v === null || x.v === undefined ? 0 : x.v; c = S.r[kk];
          if (typeof kk !== 'string' || kk.length > 64 || !KLIC.test(kk)) proc = 'klic';
          else if (/^[kuzs]\//.test(kk) && kk.slice(-5) !== '/' + kdo) proc = 'cizi';
          else if (!d || typeof d !== 'object' || Array.isArray(d)) proc = 'tvar';
          else if (delka(pgText(d)) > (kk.slice(0, 2) === 'k/' ? 49152 : 2048)) proc = 'velky';
          else if (!/^[0-9]{1,15}$/.test(String(v))) proc = 'verze';
          else if (videl[kk]) proc = 'dvakrat';
          else if ([x.t, d.at, d.vyb, d.pat, d.uat, d.pkdy, d.zal].some(function (c) { return typeof c === 'number' && c > ted + 120000; })) proc = 'cas';
          else { videl[kk] = 1; if (!c) nove++; if ((c ? c.v : 0) === +v && 'kdo' in d && d.kdo !== kdo && d.kdo !== 'obec' && !(c && c.d.kdo === d.kdo)) proc = 'cizi'; if ((c ? c.v : 0) !== +v) stret.push({ k: kk, v: c ? c.v : 0, d: c ? c.d : null, kdo: c ? c.kdo : '', g: g }); }
        }
        if (!proc && nove && Object.keys(S.r).length + nove > 20000) proc = 'plno';
        if (proc) { zle.push({ g: g, k: kk, proc: proc }); stret = []; }
        if (proc || stret.length) break;
        r.forEach(function (x) { S.r[x.k] = { v: (S.r[x.k] ? S.r[x.k].v : 0) + 1, d: x.d, kdo: kdo, p: ++S.n }; });
        ok.push(g); if (g[0] !== '#') S.akce[kdo + '/' + g] = 1;
      }
      var zm = od === null || od === undefined ? null : zmeny(S, od, kdo); U.dej(K, JSON.stringify(S));
      return { ok: ok, stret: stret, zle: zle, zastarale: zast, zmeny: zm, cas: cas() };
    };
    s.rpc = function (kdo) { return function (jm, a) {
      var delej = function () { return JSON.parse(JSON.stringify(jm === 'tuk_mesto_get' ? s.get(kdo, a.p_od) : s.put(kdo, a.p_radky, a.p_od))); };
      return G.navigator && navigator.locks ? navigator.locks.request('mesto-dev', delej) : new Promise(function (r) { setTimeout(r, 1); }).then(delej);
    }; };
  }

  /* ───── živý kanál = jen budíček: „něco jsem zapsal", „jsem tady", „odcházím". Smí kdykoli chybět. ───── */
  function linkaTuk(S, tema) {
    var ch = null, nahore = false, konec = false, f = null, od = 0, stary = null;
    function otevri() {
      if (konec || ch) return; od = Date.now();
      try {
        var c = S.channel(tema, { config: { broadcast: { self: false, ack: false } } }); if (!c || c === stary) return; ch = c; stary = null;   /* dokud se starý kanál nezavře, vrací knihovna tentýž */
        c.on('broadcast', { event: 'm' }, function (x) { if (c === ch && f && x && x.payload) f(x.payload); });
        c.subscribe(function (st) { if (c !== ch) return; var n = st === 'SUBSCRIBED'; if (n && !nahore) { nahore = true; if (f) f({ e: 'nahore' }); } if (!n && nahore) { nahore = false; od = Date.now(); } });
      } catch (e) { ch = null; }
    }
    function zavri() { var c = ch; ch = null; nahore = false; if (!c) return Promise.resolve(); stary = c; return Promise.resolve(S.removeChannel(c)).catch(function () {}).then(function () { if (stary === c) stary = null; }); }
    var h = setInterval(function () { if (konec || (G.document && document.visibilityState === 'hidden')) return; if (!ch) otevri(); else if (!nahore && Date.now() - od > 12000) { zavri().then(otevri); } }, 3000);
    otevri();
    return { posli: function (z) { if (ch && nahore) try { ch.send({ type: 'broadcast', event: 'm', payload: z }); return true; } catch (e) {} return false; }, priZprave: function (g) { f = g; if (nahore) g({ e: 'nahore' }); }, zavri: function () { konec = true; clearInterval(h); setTimeout(zavri, 100); } };
  }
  function linkaDev() { if (!G.BroadcastChannel) return null; var b = new BroadcastChannel('mesto-dev'), f = null; b.onmessage = function (e) { if (f) f(e.data); }; if (b.unref) b.unref(); return { posli: function (z) { try { b.postMessage(z); return true; } catch (e) { return false; } }, priZprave: function (g) { f = g; g({ e: 'nahore' }); }, zavri: function () { b.close(); } }; }

  var PROC = { velky: 'Tohle je na uložení moc velké.', plno: 'Městečko už je plné, víc se do něj nevejde.', cas: 'Telefon má špatně nastavené hodiny.' };

  Mesto.sklad = function (rezim, o) {
    o = o || {}; var dev = rezim !== 'server', kdo = o.kdo === 'miki' ? 'miki' : 'teri', druhy = kdo === 'miki' ? 'teri' : 'miki';
    var ls = null; try { ls = o.uloziste || G.localStorage; } catch (e) {} var U = Uloziste(ls), PRED = (dev ? 'mesto-dev:' : 'tuk:mesto:') + kdo + ':';
    var rpc = o.rpc || (dev ? new MistniServer(U, o.casServeru).rpc(kdo) : null);
    var ucho = {}, zaklad = new Map(), fronta = [], od = 0, odRadek = 0, kanal = null, poradi = 0, linka = null, pripojeno = false;
    var bezi = null, casovac = 0, uklid = 0, chyb = 0, nejiste = false, marne = 0, poJedne = false, jede = false, tDruhy = -1e15, tOdesel = -1e15, jindeSrv = false, tepC = 0, ulozitVadi = false, jinySvet = false;
    var posun = 0, rttN = 1e9, tSync = -1e15, posl = 0, lD = Date.now(), lP = perf();
    var s = { radky: new Map(), kdo: kdo, rezim: dev ? 'dev' : 'server', stav: 'nacitam', jinde: false, nacteno: false, zeServeru: false, rev: 0, get ceka() { return fronta.length; }, get od() { return od; }, L: L };
    function emit(j, d) { (ucho[j] || []).slice().forEach(function (f) { try { f(d); } catch (e) { console.error(e); } }); }
    s.on = function (j, f) { (ucho[j] = ucho[j] || []).push(f); return function () { ucho[j] = ucho[j].filter(function (x) { return x !== f; }); }; };
    function stav(n) { if (s.stav !== n) { s.stav = n; emit('stav', n); if (n !== 'ok') spocitejJinde(); } }

    /* ── čas serveru: hodiny telefonu smí jít špatně i být přestavené za běhu ── */
    s.now = function () {
      var d = Date.now(), p = perf(), skok = (d - lD) - (p - lP); lD = d; lP = p;
      if (skok < -1500) posun -= skok;                       /* hodiny vrácené zpátky: o tolik víc přičítat */
      if (Math.abs(skok) > 1500) { rttN = 1e9; tSync = -1e15; if (jede) naplanuj(0); }   /* dopředu = telefon spal, nebo přestavené hodiny; rozhodne server */
      var t = Math.round(d + posun); if (t < posl && posl - t < 5000) return posl; return (posl = t);   /* drobná oprava času nesmí jít pozpátku */
    };
    function srovnejCas(cas, t0, t1) {
      if (!cas) return; var rtt = t1 - t0, novy = cas + rtt / 2 - Date.now(), stary = perf() - tSync > 120000;
      if (rtt <= rttN || stary || Math.abs(novy - posun) > rtt / 2 + 250) { posun = novy; rttN = rtt; tSync = perf(); }
    }

    /* ── místní kopie ── */
    function ulozZaklad() { clearTimeout(uklid); uklid = 0; var r = []; zaklad.forEach(function (x, k) { r.push([k, x.v, x.d, x.kdo]); }); if (!U.dej(PRED + 'zaklad', JSON.stringify({ f: 1, od: od, kanal: kanal, posun: posun, r: r }))) U.smaz(PRED + 'zaklad'); }
    function ulozPozdeji() { if (!uklid) uklid = setTimeout(ulozZaklad, L.uloz); }
    function ulozAkci(g) { if (!U.dej(g.klic, JSON.stringify({ i: g.i, a: g.a, at: g.at, od: g.od, zm: g.zm })) && !ulozitVadi) { ulozitVadi = true; emit('chyba', 'V telefonu došlo místo. Nezavírej hru, dokud se změny neodešlou.'); } }
    function nacti() {
      try { var z = JSON.parse(U.vem(PRED + 'zaklad')); if (z && z.f === 1 && Array.isArray(z.r)) { od = z.od || 0; kanal = z.kanal || null; posun = +z.posun || 0; z.r.forEach(function (x) { if (typeof x[0] !== 'string' || !x[2] || typeof x[2] !== 'object') throw 0; zaklad.set(x[0], { v: +x[1] || 0, d: x[2], kdo: x[3] }); }); if (od && !zaklad.has('m')) throw 0; } } catch (e) { zaklad.clear(); od = 0; }
      U.klice(PRED + 'f:').forEach(function (k) { try { var g = JSON.parse(U.vem(k)); if (g && g.i && Array.isArray(g.zm) && g.zm.every(function (z) { return z && typeof z.k === 'string' && z.d && typeof z.d === 'object'; })) { g.klic = k; g.poslano = true; g.od = +g.od || 0; fronta.push(g); poradi = Math.max(poradi, +k.slice((PRED + 'f:').length).split('-')[0] || 0); } else U.smaz(k); } catch (e) { U.smaz(k); } });
      nejiste = fronta.length > 0; sloz([]); s.nacteno = s.radky.has('m');
    }
    function pryc(g) { U.smaz(g.klic); }

    /* radky = zaklad + fronta; klíče vždy ve stejném pořadí, ať jsou oba telefony stejné */
    function srovnej(m) { var k = Array.from(m.keys()), i = 1; while (i < k.length && k[i - 1] < k[i]) i++; return i >= k.length ? m : new Map(k.sort().map(function (x) { return [x, m.get(x)]; })); }
    function serazeny() { var m = new Map(); Array.from(zaklad.keys()).sort().forEach(function (k) { m.set(k, zaklad.get(k).d); }); return m; }
    function sloz(cizi) { var m = serazeny(); fronta.forEach(function (g) { g.zm.forEach(function (z) { m.set(z.k, z.d); }); }); s.radky = srovnej(m); odRadek = od; s.rev++; emit('zmena', { cizi: cizi }); }

    /* druhý mezitím něco změnil: moje neodeslané akce se spočítají znovu nad jeho stavem, v čase, kdy jsem je udělal */
    function prepocitej(vinik) {
      var m = serazeny(), f = o.prehraj || (Mesto.sim && Mesto.sim.akce), zrus = [], stuj = false;
      fronta = fronta.filter(function (g) {
        if (stuj) return true;
        g.at = Math.min(g.at, s.now()); if (g.a) { var r; try { r = f(m, g.at, kdo, g.a); } catch (e) { console.error(e); if ((g.padu = (g.padu || 0) + 1) < 20) { stuj = true; return true; } r = null; }   /* chyba ve výpočtu není důvod akci zahodit: zůstane ve frontě a zkusí se později */
          if (!r || r.chyba || !r.zmeny) { zrus.push({ a: g.a, chyba: (r && r.chyba) || 'Mezitím se to změnilo.', kdo: vinik || '' }); pryc(g); return false; }
          g.zm = cisty(r.zmeny); if (!g.zm.length) { pryc(g); return false; } } g.od = od; ulozAkci(g);
        g.zm.forEach(function (z) { m.set(z.k, z.d); }); m = srovnej(m); return true;
      });
      return zrus;
    }

    /* ── zápis: hned vidět, hned uložený v telefonu, odeslaný za chvilku ── */
    s.zapis = function (zmeny, akce, kdy) {
      if (!zmeny || !zmeny.length) return Promise.resolve({ ok: true });
      var zm = cisty(zmeny.map(function (z) { return { k: z.k, d: z.d }; })), p = fronta[fronta.length - 1], g;
      if (!akce && p && !p.a && !p.poslano && zm.length === 1 && p.zm.length === 1 && p.zm[0].k === zm[0].k) { g = p; g.zm = zm; g.od = odRadek; }   /* drobnosti hráče: stačí poslední podoba */
      else { g = { i: nahodne(), a: akce ? JSON.parse(JSON.stringify(akce)) : null, at: kdy || s.now(), od: odRadek, zm: zm, klic: PRED + 'f:' + ('00000000' + (++poradi)).slice(-9) }; g.klic += '-' + g.i; fronta.push(g); }
      ulozAkci(g); zm.forEach(function (z) { s.radky.set(z.k, z.d); }); s.radky = srovnej(s.radky); s.rev++; emit('zmena', { cizi: [], moje: true }); naplanuj(L.sber);
      return Promise.resolve({ ok: true });
    };

    /* ── výměna se serverem, vždy nejvýš jedna naráz ── */
    function volej(jm, args) {
      var t0 = perf(), c; return Promise.race([Promise.resolve().then(function () { return rpc(jm, args); }), new Promise(function (_, n) { c = setTimeout(function () { n({ message: 'limit' }); }, L.limit); })])
        .then(function (r) { clearTimeout(c); if (!r || typeof r !== 'object') throw { message: 'prazdno' }; srovnejCas(r.cas, t0, perf()); return r; }, function (e) { clearTimeout(c); throw e; });
    }
    function prijmi(z, cizi) {
      if (z.role && z.role !== kdo) throw { code: '42501', message: 'jiny ucet' };
      if (kanal && z.kanal !== kanal) { zaklad.clear(); od = 0; kanal = z.kanal; jinySvet = true; return 'jiny'; }   /* městečko se na serveru založilo znovu */
      kanal = z.kanal; jindeSrv = !!z.jinde;
      z.radky.forEach(function (x) { var c = zaklad.get(x.k); if (c && c.v >= x.v) return; zaklad.set(x.k, { v: x.v, d: x.d, kdo: x.kdo }); cizi.push(x); });
      od = Math.max(od, z.od); return z.dal ? 'dal' : '';
    }
    function dotahni(jak, cizi) { return jak ? volej('tuk_mesto_get', { p_od: od }).then(function (z) { return dotahni(prijmi(z, cizi), cizi); }) : Promise.resolve(); }
    function davka() {
      var v = new Map(), r = [], sk = [];
      for (var i = 0; i < fronta.length && sk.length < (poJedne ? 1 : L.skupin); i++) { var g = fronta[i]; if (sk.length && r.length + g.zm.length > L.davka) break; sk.push(g);
        g.zm.forEach(function (z) { var x = v.has(z.k) ? v.get(z.k) : (zaklad.get(z.k) || { v: 0 }).v; r.push({ k: z.k, v: x, d: z.d, g: g.i, t: Math.round(g.at) || 0 }); v.set(z.k, x + 1); }); }
      return { r: r, sk: sk };
    }
    /* na serveru už jsou data novější verze hry (m.vd): tahle stará nic nepočítá ani neposílá, frontu nechá na sebe po novém načtení */
    function starsi() { var m = zaklad.get('m'); return !!(o.vd && m && m.d && m.d.vd > o.vd); }
    function vymena() {
      if (starsi()) { stav('stara'); return Promise.resolve(false); }
      var cizi = [], zrus = [], d = fronta.length ? davka() : null, odeslano = false, jinak = false, znovu = false, p;
      if (!d) p = volej('tuk_mesto_get', { p_od: od }).then(function (z) { return dotahni(prijmi(z, cizi), cizi); });
      else {
        d.sk.forEach(function (g) { g.poslano = true; }); nejiste = true;
        p = volej('tuk_mesto_put', { p_radky: d.r, p_od: Math.min.apply(null, [od].concat(d.sk.map(function (g) { return g.od; }))) }).then(function (r) {
          if (r.zmeny && r.zmeny.role && r.zmeny.role !== kdo) throw { code: '42501', message: 'jiny ucet' };
          nejiste = false; var hot = {}; r.ok.forEach(function (i) { hot[i] = 1; });
          var spatne = r.zle[0], vyradit = null, pred = fronta.length;
          /* které řádky jsou jen ozvěna mých zápisů */
          var moje = {}; fronta = fronta.filter(function (g) { if (!hot[g.i]) return true; g.zm.forEach(function (z) { moje[z.k] = z.d; }); pryc(g); odeslano = jinak = true; return false; });
          var jak = prijmi(r.zmeny, cizi); cizi = cizi.filter(function (x) { return !(x.kdo === kdo && moje[x.k] && shodne(x.d, moje[x.k])); });
          if (jak !== 'jiny') r.stret.forEach(function (x) { if (x.v) { var c = zaklad.get(x.k); if (!c || c.v < x.v) { zaklad.set(x.k, { v: x.v, d: x.d, kdo: x.kdo }); cizi.push(x); } } else zaklad.delete(x.k); });
          return dotahni(jak, cizi).then(function () {
            if (spatne) { var g = fronta.filter(function (g) { return g.i === spatne.g; })[0];
              if (g && spatne.proc === 'cas' && !g.znovu) { g.znovu = true; if (!g.a) vyradit = g; }   /* čas už je srovnaný odpovědí, přepočítá se */
              else vyradit = g;
              if (vyradit) { jinak = true; fronta = fronta.filter(function (g) { return g !== vyradit; }); pryc(vyradit); console.warn('Městečko: server odmítl', spatne); if (vyradit.a) zrus.push({ a: vyradit.a, chyba: PROC[spatne.proc] || 'Tohle se nepodařilo uložit.', kdo: '' }); } }
            if (spatne || r.stret.length || r.zastarale) znovu = true;
            marne = fronta.length < pred ? 0 : marne + 1; poJedne = false;
          });
        });
      }
      return p.then(function () {
        /* i při pouhém dotazu: mezitím jsem mohl něco udělat nad starším stavem */
        if (starsi()) { /* akce si nechají staré `od`, takže je nová verze spočítá znovu */ }
        else if (fronta.length && (znovu || cizi.length || jinySvet)) zrus = zrus.concat(prepocitej((cizi.filter(function (x) { return x.kdo === druhy; })[0] || {}).kdo));
        else fronta.forEach(function (g) { g.od = od; });
        odRadek = od;
        chyb = 0; s.zeServeru = true; ulozPozdeji(); if (cizi.length || zrus.length || jinak || jinySvet || !s.nacteno) { jinySvet = false; s.nacteno = true; sloz(cizi.map(function (x) { return x.k; })); }
        zrus.forEach(function (z) { emit('zruseno', z); }); stav(starsi() ? 'stara' : 'ok'); pripojLinku(); spocitejJinde(); if (odeslano && linka) linka.posli({ e: 'z', kdo: kdo });
        return true;
      }, function (e) {
        var kod = (e && e.code) || '', zpr = String((e && e.message) || e); chyb++;
        if (kod === '42501' || /not_member/.test(zpr)) stav('odmitnuto');
        else if (kod === 'PGRST202' || kod === '42883') stav('neni');
        else if (/^(22|23|54)...$/.test(kod) && d) { nejiste = false; if (d.sk.length > 1) poJedne = true; else { fronta = fronta.filter(function (g) { return g !== d.sk[0]; }); pryc(d.sk[0]); sloz([]); emit('zruseno', { a: d.sk[0].a, chyba: 'Tohle se nepodařilo uložit.', kdo: '' }); } }
        else { if (!/limit|fetch|load|network|down|abort/i.test(zpr) && !(e && e.code !== undefined)) console.error(e); stav('bez'); }
        /* část změn už mohla přijít (stránkování): ukázat je a uložit, `od` k nim sedí */
        if (cizi.length) { ulozPozdeji(); if (!nejiste && fronta.length && !starsi()) prepocitej(druhy).forEach(function (z) { emit('zruseno', z); }); sloz(cizi.map(function (x) { return x.k; })); }
        return false;
      });
    }
    s.sync = function () { if (bezi) { return bezi.then(function () { return s.sync(); }); } clearTimeout(casovac); casovac = 0; return (bezi = vymena().then(function (v) { bezi = null; dalsi(); return v; })); };
    function dalsi() {
      if (!jede) return; var skryto = G.document && document.visibilityState === 'hidden';
      if (chyb) return skryto ? null : naplanuj(s.stav === 'bez' ? Math.min(30000, 1500 * Math.pow(2, Math.min(chyb, 5))) : 20000);
      if (s.stav === 'stara') return;
      if (fronta.length) return naplanuj(marne > 5 ? 2000 + Math.random() * 1500 : 0);
      if (!skryto) naplanuj(s.jinde ? L.blizko : L.sam);
    }
    var kdy = 0;
    function naplanuj(za) { if (!jede) return; if (bezi) return; var t = perf() + za; if (casovac && kdy <= t) return; clearTimeout(casovac); kdy = t; casovac = setTimeout(function () { casovac = 0; s.sync(); }, za); }

    /* ── ten druhý ── */
    function spocitejJinde() { var t = perf(), j = s.stav === 'ok' && (t - tDruhy < L.druhy || (jindeSrv && t - tOdesel > 35000)); if (j !== s.jinde) { s.jinde = j; emit('stav', 'jinde'); if (j) naplanuj(L.blizko); } }
    function pripojLinku() {
      if (linka || !jede || !kanal) return; try { linka = dev ? (o.kanal ? o.kanal(kanal) : linkaDev()) : (o.kanal ? o.kanal(kanal) : null); } catch (e) { linka = null; } if (!linka) { linka = { posli: function () {}, priZprave: function () {}, zavri: function () {} }; return; }
      linka.priZprave(function (z) {
        if (z.e === 'nahore') { linka.posli({ e: 'a', kdo: kdo }); return; }
        if (z.kdo === druhy) { if (z.e === 'k') { tDruhy = -1e15; tOdesel = perf(); } else { tDruhy = perf(); if (z.e === 'a') linka.posli({ e: 't', kdo: kdo }); } spocitejJinde(); }
        if (z.e === 'z' || z.e === 'a') { if (bezi) bezi.then(function () { naplanuj(0); }); else naplanuj(z.e === 'a' ? 300 : 0); }
      });
    }
    function tep() { if (G.document && document.visibilityState === 'hidden') return; if (linka) linka.posli({ e: 't', kdo: kdo }); spocitejJinde(); s.now(); }

    function zpatky() { if (!jede) return; if (G.document && document.visibilityState === 'hidden') { odchod(); return; } chyb = 0; rttN = 1e9; if (linka) linka.posli({ e: 'a', kdo: kdo }); if (bezi) bezi.then(function () { naplanuj(0); }); else { clearTimeout(casovac); casovac = 0; naplanuj(0); } }
    function odchod() { if (uklid) ulozZaklad(); if (linka) linka.posli({ e: 'k', kdo: kdo }); if (fronta.length && !bezi) s.sync(); }
    s.stara = starsi;
    s.start = function () {
      if (jede) return s; jede = true; tepC = setInterval(tep, L.tep); if (tepC.unref) tepC.unref();
      if (G.document && !pripojeno) { pripojeno = true; document.addEventListener('visibilitychange', zpatky); ['pageshow', 'online', 'focus'].forEach(function (j) { G.addEventListener(j, zpatky); }); G.addEventListener('pagehide', odchod); G.addEventListener('offline', function () { if (jede) stav('bez'); }); }
      s.sync(); return s;
    };
    s.stop = function () { if (!jede) return; odchod(); jede = false; clearInterval(tepC); clearTimeout(casovac); casovac = 0; if (linka) { linka.zavri(); linka = null; } };
    s.posun = function () { return posun; };
    s.uloz = ulozZaklad;
    nacti(); return s;
  };
  Mesto.sklad.MistniServer = MistniServer; Mesto.sklad.Uloziste = Uloziste; Mesto.sklad.linkaTuk = linkaTuk; Mesto.sklad.L = L;
  /* smaže zkušební městečko v tomhle prohlížeči */
  Mesto.sklad.smazDev = function () { var U = Uloziste(G.localStorage); U.klice('mesto-dev:').forEach(U.smaz); };
})();
;
/* 90_main.js */
/* Městečko — START: sklad → výpočet → kreslení + ovládání. Nic jiného neumí, jen to spojuje a hlídá. */
(function () {
  'use strict';
  if (typeof document === 'undefined') return;
  var Mesto = window.Mesto = window.Mesto || {}, D = document, $ = function (id) { return D.getElementById(id); };
  var KAZDYCH = 1000, DLOUHO = 10000, JM = { teri: 'Teri', miki: 'Miki' };
  var sklad = null, V = null, ui = null, S = null, ter = null, teren = null, sRev = -1, sCas = -1e15, sPristi = 0, zaklad = [], pocet = 0, prstDole = false, tPohyb = 0, naplan = 0, tik = 0, chybV = 0, kdo = null, dev = false, videl = {}, pilulka = 0;
  window.mestoNacteno = true;

  /* ── stránka se nesmí přibližovat, označovat ani ujíždět ── */
  function bezZoomu() {
    var ne = function (e) { if (e.cancelable) e.preventDefault(); }, pis = function (e) { return e.target && e.target.closest && e.target.closest('input,textarea'); }, posl = 0;
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (j) { D.addEventListener(j, ne, { passive: false }); });
    D.addEventListener('touchmove', function (e) { if (e.touches.length > 1) ne(e); }, { passive: false });
    D.addEventListener('touchend', function (e) { var t = Date.now(), b = e.target && e.target.closest && e.target.closest('button,a,input,textarea,select,label,canvas'); if (t - posl < 320 && !b) ne(e); posl = t; }, { passive: false });
    D.addEventListener('dblclick', ne); D.addEventListener('contextmenu', function (e) { if (!pis(e)) ne(e); }); D.addEventListener('selectstart', function (e) { if (!pis(e)) ne(e); }); D.addEventListener('dragstart', ne);
    window.addEventListener('wheel', function (e) { if (e.ctrlKey) ne(e); }, { passive: false });
    /* klávesnice na iPhonu stránku odsune a nevrátí */
    D.addEventListener('focusout', function () { setTimeout(function () { window.scrollTo(0, 0); }, 60); });
  }

  /* ── úvod a chyby ── */
  function uvod(text) { var u = $('uvod'); u.hidden = false; u.className = ''; u.querySelector('p').textContent = text || 'Chviličku…'; }
  function chyba(text) { var u = $('uvod'); u.hidden = false; u.className = 'zle'; u.querySelector('p').textContent = text; $('znovu').disabled = false; $('znovu').textContent = 'Zkusit znovu'; }
  function hotovo() { var u = $('uvod'); if (u.hidden || u.className === 'pryc') return; u.className = 'pryc'; setTimeout(function () { if (u.className === 'pryc') u.hidden = true; }, 400); }
  window.mestoZnovu = function () {
    var b = $('znovu'); b.disabled = true; b.textContent = 'Zkouším…';
    if (!sklad || chybV > 2) { location.reload(); return; }
    sklad.sync().then(function () { if (!V) posud(); });
  };
  function sit(text, trida) { var e = $('sit'); if (!text) { e.className = ''; return; } e.className = 'je' + (trida ? ' ' + trida : ''); e.querySelector('span').textContent = text; }

  /* ── stav ── */
  /* Celé stav() stojí na velkém městě i desítky ms. Počítá se jen: po změně řádků, když něco dostaví nebo se naplní kasa, jinak jednou za DLOUHO. Mezitím se jen posouvají odpočty a kasy. */
  function pristi(S) { var n = sCas + DLOUHO; S.budovy.forEach(function (b) { if (b.konec > sCas && b.konec < n) n = b.konec; if (b.plnoV > sCas && b.plnoV < n) n = b.plnoV; }); if (S.pribeh && S.pribeh.konec > sCas && S.pribeh.konec < n) n = S.pribeh.konec; return n; }
  function tahne() { return prstDole && performance.now() - tPohyb < 1500; }
  function spocitej() {   /* vždy odpovídá řádkům */
    var t = sklad.now(); if (S && sRev === sklad.rev && t < sPristi && t >= sCas) return S;
    S = Mesto.sim.stav(sklad.radky, t); sRev = sklad.rev; sCas = t; sPristi = pristi(S); pocet++;
    zaklad = S.budovy.map(function (b) { return b.konec > t || b.sazba > 0 ? [b, b.konec > t && b.postup < 1 ? (b.konec - t) / (1 - b.postup) : 0, b.vybrat || 0] : null; }).filter(Boolean); return S;
  }
  function dopocitej() {
    var t = Math.min(sklad.now(), sPristi), dt = t - sCas; if (dt <= 0) return; S.now = t;
    zaklad.forEach(function (z) { var b = z[0]; if (z[1]) b.postup = Math.max(0, Math.min(1, 1 - (b.konec - t) / z[1])); if (z[2] > 0 && !b.plno && b.sazba > 0) b.vybrat = Math.max(z[2], Math.min(Math.floor(z[2] + b.sazba * dt / 3600e3), Math.floor(b.sazba * (b.strop || 1e9)))); });
  }
  function pohled() {   /* krajina podle semínka; než se město založí, ukazuje se výchozí */
    var m = sklad.radky.get('m'), s = m && m.seme !== undefined ? m.seme : 0; if (!ter || teren !== s) { ter = Mesto.teren.gen(s); teren = s; } return ter;
  }
  function obnov() {
    naplan = 0; if (!V || !sklad || tahne()) return;   /* během tahu prstem nic nepočítat, dožene se po puštění */
    try { spocitej(); dopocitej(); V.nastav(S, pohled()); ui.obnov(S); chybV = 0; }
    catch (e) { console.error(e); if (++chybV === 5) { window.mestoJede = false; chyba('Něco se pokazilo. Zkus to znovu, nic se neztratilo.'); } }
  }
  function brzy() { if (!naplan && V) naplan = D.visibilityState === 'hidden' ? 0 : requestAnimationFrame(obnov); }

  /* ── akce hráče ── */
  var zamek = {};
  /* druhý už hraje novější verzi: stará by jeho řádkům nerozuměla, takže nic nezapisuje a jednou se sama načte znovu */
  function stara() {
    if (!sklad.stara()) return false; var vd = String(sklad.radky.get('m').vd);
    try { if (sessionStorage.getItem('mesto-vd') !== vd) { sessionStorage.setItem('mesto-vd', vd); sklad.uloz(); setTimeout(function () { location.reload(); }, 600); } } catch (e) {}
    return true;
  }
  function udelej(a) {
    if (stara()) return Promise.resolve({ ok: false, chyba: 'Je tu novější verze Městečka. Zavři ho a otevři znovu.' });
    var k = JSON.stringify(a), t = performance.now(); if (zamek[k] && t - zamek[k] < 450) return Promise.resolve({ ok: false, dvakrat: true });
    if (a.t === 'zaloz' && !sklad.zeServeru) return sklad.sync().then(function () { return sklad.zeServeru ? udelej(a) : { ok: false, chyba: 'Nejdřív se potřebuju připojit. Zkus to za chvilku.' }; });
    zamek[k] = t; for (var i in zamek) if (t - zamek[i] > 2000) delete zamek[i];
    var kdy = sklad.now(), r = Mesto.sim.akce(sklad.radky, kdy, kdo, a);
    if (r.chyba) { delete zamek[k]; return Promise.resolve({ ok: false, chyba: r.chyba }); }
    if (a.t === 'zaloz') setTimeout(prijezd, 0);
    return sklad.zapis(r.zmeny, a, kdy).then(function () { return { ok: true, info: r.info || {} }; });
  }
  /* příjezd osadníků: kamera sjede od zříceniny k vozu; průvodce počká, dotyk ho přivolá hned */
  var prijizdi = false;
  function prijezd() {
    if (!V || !V.uvod || prijizdi) return; prijizdi = true; D.documentElement.classList.add('prijezd'); obnov();
    var hot = function () { if (!prijizdi) return; prijizdi = false; D.documentElement.classList.remove('prijezd'); window.removeEventListener('pointerdown', hot, true); brzy(); };
    window.addEventListener('pointerdown', hot, true); Promise.resolve(V.uvod()).then(hot, hot); setTimeout(hot, 9000);
  }
  function zruseno(z) {   /* druhý byl rychlejší a po přepočítání už moje akce nejde */
    var a = z.a || {}; if (!ui || a.t === 'videl' || a.t === 'zaloz') return;
    var on = z.kdo ? JM[z.kdo] : null, zena = z.kdo === 'teri', byl = on ? on + (zena ? ' byla rychlejší. ' : ' byl rychlejší. ') : '';
    if (a.t === 'vyber' || a.t === 'vybervse') ui.hlaska(on ? (a.t === 'vyber' ? 'Tuhle kasu už ' : 'Kasy už ') + (zena ? 'vybrala ' : 'vybral ') + on + '.' : 'Kasa už je vybraná.');
    else ui.hlaska(byl + z.chyba);
  }

  /* ── spojení ── */
  function hlasStav(co) {
    if (co === 'jinde') { if (ui && ui.zmenJinde) ui.zmenJinde(sklad.jinde); brzy(); return; }
    clearTimeout(pilulka); if (co === 'stara') stara();
    if (!V) { posud(); return; }
    if (co === 'ok') { if ($('sit').className) { sit('Zase připojeno', 'ok'); pilulka = setTimeout(sit, 1600); } }
    else pilulka = setTimeout(function () { sit(co === 'bez' ? 'Bez připojení. Uloží se to potom.' : co === 'stara' ? 'Je tu novější verze. Zavři Městečko a otevři ho znovu.' : co === 'odmitnuto' ? 'Server tě nepoznal. Přihlas se znovu v Ťuku.' : 'Městečko teď na serveru neběží. Hraj dál, uloží se to potom.'); }, co === 'bez' ? 3500 : 0);
  }
  function posud() {   /* je co ukázat? */
    if (V || !sklad) return;
    if (sklad.radky.has('m') || sklad.zeServeru) { postavScenu(); return; }
    if (sklad.stav === 'neni') chyba('Městečko ještě není na serveru připravené. Chybí mu tabulka v databázi.');
    else if (sklad.stav === 'odmitnuto') chyba('Do městečka smí jen Teri a Miki. Přihlas se v Ťuku.');
    else if (sklad.stav === 'bez') chyba('Nejsi na internetu. Napoprvé ho městečko potřebuje.');
  }

  function zpet() {
    try { if (sklad) { sklad.uloz(); proKartu(); } } catch (e) {}   /* nezastavovat: Safari umí stránku při návratu jen rozmrazit; odchod ohlásí pagehide */
    if (window.__tukBack) window.__tukBack('hry.html'); else window.top.location.href = 'hry.html';
  }
  function hrac() { return sklad.radky.get('u/' + kdo) || {}; }

  function postavScenu() {
    try {
      if (Mesto.obrazy && Mesto.obrazy.nacti) Mesto.obrazy.nacti('');
      if (Mesto.postavy && Mesto.postavy.nacti) Promise.resolve(Mesto.postavy.nacti('', window.MESTO_LISTY || '')).catch(function () {});
      try { V = Mesto.kresli($('platno')); } catch (e) { console.error(e); Mesto.zivot = null; V = Mesto.kresli($('platno')); }   /* lidé na ulicích jsou jen ozdoba, kvůli nim hra nespadne */
      spocitej(); V.nastav(S, pohled());
      var on = V.on; V.on = function (j, f) { return on.call(V, j, j === 'kamera' ? function (e) { if (!prijizdi) f(e); } : f); };   /* pohyb při příjezdu není „hráč posunul mapu" */
      ui = Mesto.ui($('koren'), {
        S: function () { return spocitej(); }, udelej: udelej, V: V, kdo: kdo, zpet: zpet, jinde: function () { return sklad.jinde; },
        lze: function (t, x, y, o, id) { var s = S && tahne() ? S : spocitej(); return Mesto.sim.lze(s, s.now, t, x, y, o, id); },
        radky: function () { return sklad.radky; }, naposled: hrac().videl || 0,   /* kdy tu byl naposledy, než si to teď přepíšeme */
        hrac: hrac, zapisHrac: function (d) { return udelej({ t: 'videl', d: d }); }
      });
      ui.obnov(S);
    } catch (e) { console.error(e); V = null; chybV = 9; chyba('Něco se pokazilo. Zkus to znovu, nic se neztratilo.'); return; }
    var c = $('platno'), pust = function (e) { if (e.pointerType === 'mouse' || !e.isPrimary || prstDole) { prstDole = false; brzy(); } };
    c.addEventListener('pointerdown', function () { prstDole = true; tPohyb = 0; }, true); window.addEventListener('pointermove', function () { if (prstDole) tPohyb = performance.now(); }, { capture: true, passive: true }); window.addEventListener('pointerup', pust, true); window.addEventListener('pointercancel', pust, true);
    window.mestoJede = true; hotovo(); tik = setInterval(function () { if (D.visibilityState !== 'hidden') brzy(); }, KAZDYCH);
    if (sklad.stav !== 'ok' && sklad.stav !== 'nacitam') hlasStav(sklad.stav);
    if (dev) devPruh();
    setTimeout(proKartu, 3000); window.addEventListener('pagehide', proKartu); setTimeout(obrazkyNapozadi, 5000);
    setTimeout(bylTu, 1500);   /* až si ovládání přečte, kdy tu hráč byl naposledy */
  }
  /* Obrázky: co stojí ve městě, si řekne kreslení samo. Tady se v klidu dočte, co jde stavět teď; příští doba jen do mezipaměti prohlížeče (stažená, ale nerozbalená, ať nezabírá paměť). */
  function obrazkyNapozadi() {
    var O = Mesto.obrazy, T = Mesto.data && Mesto.data.T, f = [], c = navigator.connection; if (!O || !O.dej || !T || !S || c && c.saveData) return;
    var u = S.urovenStaveb || S.uroven || 1, pr = (window.MESTO_DOBY || [])[S.doba || 1] || []; Object.keys(T).forEach(function (i) { if (T[i].uroven <= u) f.push(i); }); f = f.concat(pr.map(function (x) { return [x]; }));
    (function dal() { if (!f.length) return; if (D.visibilityState === 'hidden' || tahne() || !navigator.onLine) { setTimeout(dal, 2000); return; } var x = f.shift(), z; if (typeof x === 'string') { z = O.predem(x); setTimeout(dal, z ? 500 : 0); } else fetch(x[0]).then(function (r) { return r.blob(); }).catch(function () {}).then(function () { setTimeout(dal, 400); }); })();
  }
  /* pár vět pro kartu Městečka v menu her (hry.js), jen v tomhle telefonu */
  function proKartu() {
    if (dev || !S || !S.jmeno || S.zalozeno === false) return; var v = [], st = null, k = 0;
    S.budovy.forEach(function (b) { k += Math.floor(b.vybrat || 0); if (b.konec > S.now && b.stav !== 'sbirka' && (!st || b.konec < st.konec)) st = b; });
    if (S.pribeh && S.pribeh.stav === 'hlasuje' && S.pribeh.hlasy && S.pribeh.hlasy[kdo] == null) v.push({ t: 'Čeká se na tvoje rozhodnutí', do: S.pribeh.konec });
    if (st) { var n = (Mesto.data.T[st.t] || {}).nazev; if (n) v.push({ t: 'Staví se: ' + n, do: st.konec, po: 'Dostavěno: ' + n }); }
    if (k > 0) v.push({ t: 'V kasách čeká ' + k.toLocaleString('cs-CZ') + ' Kč' });
    try { localStorage.setItem('tuk:mesto:karta', JSON.stringify({ kdo: kdo, jmeno: S.jmeno, doba: S.dobaNazev || '', lidi: S.obyvatel, vety: v })); } catch (e) {}
  }
  var tBylTu = -1e15;
  function bylTu() { if (!V || D.visibilityState === 'hidden' || !sklad.radky.has('m') || !sklad.zeServeru || performance.now() - tBylTu < 600e3) return; tBylTu = performance.now(); udelej({ t: 'videl' }); }
  function devPruh() { var e = D.createElement('div'); e.style.cssText = 'position:fixed;left:4px;bottom:2px;z-index:99;font:10px monospace;color:#000;opacity:.45;pointer-events:none'; e.textContent = 'zkušebně · ' + kdo; D.body.appendChild(e); }

  function spust(rezim, o) {
    kdo = o.kdo; o.vd = (Mesto.data && Mesto.data.VD) || 1; o.prehraj = Mesto.sim.akce; sklad = Mesto.sklad(rezim, o);
    sklad.on('zmena', function () { if (V) { brzy(); if (tBylTu < 0) setTimeout(bylTu, 1500); } else posud(); }); sklad.on('stav', hlasStav); sklad.on('zruseno', zruseno); sklad.on('chyba', function (t) { if (ui) ui.hlaska(t); });
    window.__mesto = { sklad: sklad, get V() { return V; }, get ui() { return ui; }, get S() { return spocitej(); }, get pocet() { return pocet; }, udelej: udelej };
    posud(); sklad.start();
    D.addEventListener('visibilitychange', function () { if (D.visibilityState === 'hidden') proKartu(); else { brzy(); setTimeout(bylTu, 1500); } });
  }

  function start() {
    bezZoomu(); uvod();
    if (/[?&]mereni=/.test(location.search) && Mesto.mereni) { Mesto.mereni.spust(); return; }
    var q = /[?&]dev=(teri|miki)/.exec(location.search), mistni = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname);
    if (q && (mistni || !window.TUK_CFG)) { dev = true; spust('dev', { kdo: q[1] }); return; }
    var T = window.TukSync; if (!T) { chyba('Městečko se nepodařilo načíst. Zkontroluj připojení.'); return; }
    var bezi = false, jdi = function () {
      if (T.mode === 'out') { if (bezi) location.reload(); return; }   /* odhlášení: Ťuk sám ukáže přihlášení */
      if (T.mode !== 'on' || !JM[T.role]) return; if (bezi) { if (T.role !== kdo) location.reload(); return; }
      bezi = true; spust('server', { kdo: T.role, rpc: function (jm, a) { return T.rpc(jm, a); }, kanal: function (tema) { return T.channel ? Mesto.sklad.linkaTuk(T, tema) : null; } });
    };
    T.on(jdi); jdi(); setTimeout(function () { if (!bezi && T.mode === 'on') chyba('Nejsi na internetu. Zkus to za chvilku.'); }, 12000);
  }
  if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
;
/* 95_mereni.js */
/* Městečko — MĚŘENÍ PLYNULOSTI: mesto.html?mereni=1. Město postaví jen v paměti: žádné přihlášení, žádný zápis, žádná data hráčů. Výsledek stačí vyfotit. */
(function () {
  'use strict';
  var G = typeof window !== 'undefined' ? window : globalThis, M = G.Mesto = G.Mesto || {};
  var MESTA = [[50, 60], [150, 200], [300, 400]], DEN = 864e5;
  var LIDE = ['chalupa', 'domek', 'rodinny_dum', 'radovka', 'bytovka'], OSTATNI = ['pekarna', 'kavarna', 'kolonial', 'cukrarna', 'kvetinarstvi', 'knihkupectvi', 'latky', 'hospoda', 'skolka', 'posta', 'ordinace', 'knihovna', 'detske_hriste', 'altan', 'kino', 'skola', 'trziste', 'sad'], DROBNE = ['lavicka', 'lampa', 'zahon', 'ker', 'lipa', 'briza', 'smrk', 'jablon'];

  /* řádky zkušebního města: ulice po šesti polích, domy podle toho, kolik lidí má bydlet, zbytek obchody a zeleň */
  function radky(budov, lidi, now) {
    var T = M.data.T, ter = M.teren.gen(7), zab = {}, r = new Map(), n = 0, x, y, zal = now - 60 * DEN, z = ter.zamek;
    r.set('m', { jmeno: 'Zkušební', zal: zal, seme: 7, kdo: 'teri' }); r.set('p/zk', { at: zal + 1, kdo: 'teri', kc: 9e6, xp: 9e5 });
    for (var d = 2; d < 5; d++) ['teri', 'miki'].forEach(function (k) { r.set('z/doba.' + d + '/' + k, { n: 1e5, at: zal + d * 1000, od: zal + d * 1000 }); });
    for (y = 0; y < 48; y++) for (x = 0; x < 48; x++) if (/voda|potok/.test(ter.typ(x, y)) || z && x >= z.x && y >= z.y && x < z.x + 5 && y < z.y + 5) zab[x + '.' + y] = 1;
    ter.cesty.forEach(function (q) { zab[q[0] + '.' + q[1]] = 1; });
    var pul = budov < 100 ? 8 : budov < 200 ? 13 : 19, o0 = 24 - pul, o1 = 24 + pul;
    for (y = o0; y <= o1; y++) for (x = o0; x <= o1; x++) if (((y - o0) % 5 === 0 || (x - o0) % 13 === 0) && !zab[x + '.' + y]) { zab[x + '.' + y] = 1; r.set('c/' + x + '.' + y, { t: 'cesta', c: 0, kdo: 'miki', at: zal + 9 }); }
    function vejde(t, x, y) { for (var j = 0; j < t.h; j++) for (var i = 0; i < t.w; i++) if (x + i > o1 || y + j > o1 || zab[(x + i) + '.' + (y + j)]) return false; return true; }
    function postav(id) { var t = T[id]; if (!t) return false; for (var y = o0; y <= o1; y++) for (var x = o0; x <= o1; x++) if (vejde(t, x, y)) { for (var j = 0; j < t.h; j++) for (var i = 0; i < t.w; i++) zab[(x + i) + '.' + (y + j)] = 1; r.set('b/zk' + n, { t: id, x: x, y: y, o: 0, kdo: n % 2 ? 'teri' : 'miki', at: zal + n * 60e3, c: 0, u: 1 }); n++; return true; } return false; }
    var mist = 0, i = 0, naDum = lidi * 1.7 / (budov * 0.42);
    while (mist < lidi * 1.7 && n < budov * 0.7) { var c = LIDE.filter(function (q) { return T[q]; }).sort(function (a, b) { return Math.abs(T[a].obyv - naDum) - Math.abs(T[b].obyv - naDum); }), id = c[i++ % 2]; if (!postav(id) && !postav('chalupa')) break; mist += T[id].obyv || 0; if (i % 3 === 0) postav(OSTATNI[(i / 3) % OSTATNI.length]); }
    for (i = 0; n < budov && i < 900; i++) postav(DROBNE[i % DROBNE.length]);
    return r;
  }
  function pul(a, p) { if (!a.length) return 0; var b = a.slice().sort(function (x, y) { return x - y; }); return b[Math.min(b.length - 1, Math.floor(b.length * p))]; }
  function cz(x) { return (x >= 10 ? Math.round(x) : Math.round(x * 10) / 10).toLocaleString('cs-CZ'); }
  function zarizeni() {
    var u = navigator.userAgent, ipad = /iPad/.test(u) || /Macintosh/.test(u) && navigator.maxTouchPoints > 1, v = /OS (\d+[_.]\d+)/.exec(u) || /Version\/(\d+\.\d+)/.exec(u), jm = ipad ? 'iPad' : /iPhone/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : 'Počítač';
    return jm + (v ? ', systém ' + v[1].replace('_', '.') : '') + ' · ' + screen.width + '×' + screen.height + ' ×' + (devicePixelRatio || 1) + ' · ' + (navigator.hardwareConcurrency || '?') + ' jader';
  }

  function spust() {
    var D = document, now = Date.now(), vysl = [], cas = 0, puvZivot = M.zivot, pn = function () { return performance.now(); }, konec = false;
    D.getElementById('uvod').hidden = true;
    var st = D.createElement('style'); st.textContent = '#tuk-login,#tuk-wait{display:none!important}.mr{position:fixed;z-index:80;left:0;right:0;color:#2B1E22;font:500 15px/1.4 Inter,system-ui,sans-serif}.mr.p{top:max(12px,env(safe-area-inset-top));margin:0 14px;padding:12px 16px;border-radius:16px;background:#FDF8F1;box-shadow:0 6px 20px rgba(43,30,34,.25)}.mr.v{inset:0;overflow:auto;touch-action:pan-y;background:#FBF5F0;padding:max(18px,env(safe-area-inset-top)) 16px 30px}.mr h1{font:600 26px/1.15 Fraunces,Georgia,serif;margin:0 0 6px}.mr h2{font-size:15px;margin:9px 0 0}.mr table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums;font-size:15px}.mr td,.mr th{white-space:nowrap;padding:2px 3px;border-bottom:1px solid #E8D9C9;text-align:right;font-weight:500}.mr th{font-size:12px;color:#6E595F}.mr td:first-child,.mr th:first-child{text-align:left}.mr b.d{color:#3F7D5A}.mr b.s{color:#A06A00}.mr b.z{color:#A8402F}.mr small{color:#6E595F;font-size:13px}.mr button{min-height:50px;padding:0 20px;margin:16px 8px 0 0;border:0;border-radius:16px;background:#BE4668;color:#fff;font:600 15px Inter,system-ui,sans-serif}.mr .in{max-width:640px;margin:0 auto}'; D.head.appendChild(st);
    var pr = D.createElement('div'); pr.className = 'mr p'; pr.setAttribute('role', 'status'); D.body.appendChild(pr);
    /* čas života se sčítá zvlášť; vnořená volání se nepočítají dvakrát */
    var hl = 0; if (puvZivot) { M.zivot = function (o) { var z = puvZivot(o); if (!z) return z; Object.keys(z).forEach(function (k) { var f = z[k]; if (typeof f !== 'function') return; z[k] = function () { if (hl) return f.apply(this, arguments); hl = 1; var t = pn(); try { return f.apply(this, arguments); } finally { hl = 0; cas += pn() - t; } }; }); return z; }; Object.keys(puvZivot).forEach(function (k) { M.zivot[k] = puvZivot[k]; }); }
    function mesto(k, hotovo) {
      var c = D.getElementById('platno'), n = c.cloneNode(false); c.parentNode.replaceChild(n, c);
      var r = radky(MESTA[k][0], MESTA[k][1], now), S = M.sim.stav(r, now), ter = M.teren.gen(7), i, t, vyp = [], V, casti = {}, spatne = 0, pam = { celkem: 0 }, pamT = 0;
      for (i = 0; i < 12; i++) { t = pn(); M.sim.stav(r, now + i * 1000); vyp.push(pn() - t); }
      V = M.kresli(n); V.hodina = 14; V.nastav(S, ter); V.jdi(24, 24, .8);
      var KROKY = [['posun', 'Posun mapy', 3200], ['blizko', 'Přiblížení', 2600], ['noc', 'Noc', 2600], ['tah', 'Tažení domu', 2600]], j = -1, od = 0, posl = 0, r0 = 0;
      var vol = null; for (i = 14; i < 34 && !vol; i++) for (t = 14; t < 34; t++) if (!M.sim.lze(S, now, 'chalupa', t, i, 0)) { vol = [t, i]; break; } vol = vol || [24, 24];
      function zacni() { j++; if (j >= KROKY.length) { var q = V.stav ? V.stav() : {}; V.stop(); hotovo({ budov: S.budovy.length, lidi: S.obyvatel, vyp: vyp, casti: casti, vykon: q.vykon || 0, takt: q.takt || 17, dpr: q.dpr, dily: q.dilyMB || 0, pamet: pam }); return; }
        pr.innerHTML = '<b>Měřím plynulost…</b> nesahej na obrazovku, je to za chvilku.<br><small>Město ' + (k + 1) + ' ze 3 · ' + KROKY[j][1] + '</small>';
        casti[KROKY[j][0]] = { sn: [], js: [], ziv: [] }; V.mereni = []; cas = 0; od = posl = pn(); r0 = 0; V.nahled(null); V.hodina = KROKY[j][0] === 'noc' ? 22.5 : 14; if (KROKY[j][0] === 'blizko') V.jdi(24, 24, 1.8); if (KROKY[j][0] === 'noc') V.jdi(24, 24, .8); if (KROKY[j][0] === 'tah') V.jdi(vol[0], vol[1], 1); requestAnimationFrame(snimek); }
      function snimek(raz) {
        if (konec) { V.stop(); return; } if (D.visibilityState === 'hidden') { posl = pn(); od += 100; setTimeout(function () { requestAnimationFrame(snimek); }, 100); return; }
        if (V.pamet && pn() - pamT > 400) { pamT = pn(); var pm = V.pamet(); if (pm.celkem > pam.celkem) { pam = pm; pam.polozky = pm.polozky.slice(0, 12); } }
        var t = pn(), rz = raz > 0 ? raz : t, e = t - od, K = KROKY[j], q = casti[K[0]], m = V.mereni || [], js = 0; if (r0++ > 3) { q.sn.push(rz - posl); m.forEach(function (x) { js += x[0]; }); if (m.length) { q.js.push(js); q.ziv.push(Math.min(cas, js)); } } posl = rz; V.mereni = []; cas = 0;
        if (e > K[2] && (q.sn.length > 11 || e > K[2] * 4)) { zacni(); return; }   /* na pomalém stroji aspoň pár snímků */
        if (K[0] === 'posun' || K[0] === 'noc') { V.kamera.x = Math.sin(e / 900) * 620; V.kamera.y = 24 * 48 + Math.sin(e / 640) * 380; } else if (K[0] === 'blizko' && e > 700) { V.kamera.x = Math.sin((e - 700) / 700) * 160; }
        else if (K[0] === 'tah') { var X = Math.max(0, Math.min(46, vol[0] + Math.round(Math.sin(e / 300) * 5))), Y = Math.max(0, Math.min(46, vol[1] + Math.round(Math.cos(e / 420) * 5))); V.nahled({ typ: 'chalupa', x: X, y: Y, o: 0, ok: !M.sim.lze(S, now, 'chalupa', X, Y, 0) }); }
        requestAnimationFrame(snimek);
      }
      setTimeout(zacni, k ? 1200 : 2500);   /* obrázky a dlaždice mapy se nejdřív připraví */
    }
    var uspor = false;
    function barva(x) { return '<b class="' + (x <= (uspor ? 36 : 20) ? 'd' : x <= (uspor ? 50 : 34) ? 's' : 'z') + '">' + cz(x) + '</b>'; }
    function vysledek() {
      M.zivot = puvZivot; var mb = 0, img = 0; try { performance.getEntriesByType('resource').forEach(function (e) { if (/(mesto-|lide|zivi).*\.webp/.test(e.name)) { mb += e.encodedBodySize || e.transferSize || 0; img++; } }); } catch (e) {}
      var h = 0, vse = []; vysl.forEach(function (v) { for (var k in v.casti) { vse = vse.concat(v.casti[k].sn); h = Math.max(h, pul(v.casti[k].sn, .95)); } }); var med = pul(vse, .5); uspor = vysl.some(function (v) { return v.takt > 28; }); var ver = D.querySelector('script[src^="mesto.js"]'), JM = { posun: 'Posun mapy', blizko: 'Přiblížení', noc: 'Noc', tah: 'Tažení domu' };
      var s = '<div class="in"><h1>' + (h <= (uspor ? 36 : 20) ? 'Jede to hladce' : h <= (uspor ? 50 : 34) ? 'Jede to dobře' : 'Místy to trhá') + '</h1><div>' + zarizeni() + '<br><small>okno ' + innerWidth + '×' + innerHeight + ' · snímek uprostřed ' + cz(med) + ' ms (' + Math.round(1000 / Math.max(1, med)) + ' za sekundu) · verze ' + (ver ? ver.getAttribute('src').split('v=')[1] || '' : '') + '</small>' + (uspor ? '<br><b>Zařízení brzdí na 30 snímků za sekundu</b> (nejspíš režim nízké spotřeby). Pro přesné měření ho vypni.' : '') + '</div>';
      vysl.forEach(function (v) { s += '<h2>' + v.budov + ' budov, ' + v.lidi + ' lidí</h2><table><tr><th>ms: běžně / nejhorší</th><th>snímek</th><th>kreslení</th><th>život</th></tr>'; for (var k in v.casti) { var q = v.casti[k], kr = q.js.map(function (x, i) { return Math.max(0, x - q.ziv[i]); }); s += '<tr><td>' + JM[k] + '</td><td>' + barva(pul(q.sn, .5)) + ' / ' + barva(pul(q.sn, .95)) + '</td><td>' + cz(pul(kr, .5)) + ' / ' + cz(pul(kr, .95)) + '</td><td>' + cz(pul(q.ziv, .5)) + ' / ' + cz(pul(q.ziv, .95)) + '</td></tr>'; } var vs = [], tk = v.takt > 28 ? v.takt : 16.7; for (var k2 in v.casti) vs = vs.concat(v.casti[k2].sn); var vy = vs.reduce(function (n, x) { return n + Math.max(0, Math.round(x / tk) - 1); }, 0); s += '</table><small>Vynechané snímky <b>' + cz(vy * 100 / Math.max(1, vs.length + vy)) + ' %</b><br>Výpočet města ' + cz(pul(v.vyp, .5)) + ' / ' + cz(pul(v.vyp, .95)) + ' ms · ubraná kvalita ' + v.vykon + ' ze 3</small><br><small>Paměť na obrázky nejvýš <b>' + cz(v.pamet.celkem) + ' MB</b> (' + Object.keys(v.pamet.druhy || {}).map(function (k) { return k + ' ' + cz(v.pamet.druhy[k]); }).join(', ') + ')' + (v.pamet.meze ? ' · cíl ' + cz(v.pamet.meze.celkem) + ' MB, šetření ' + v.pamet.meze.uspora + ' ze 3' : '') + '</small>'; });
      s += '<h2>Obrázky</h2><div>staženo ' + img + ' souborů, ' + cz(mb / 1048576) + ' MB</div><div style="margin-top:12px"><small>Zelená = plynulé, žlutá = ještě dobré, červená = trhá. Stačí tuhle stránku vyfotit.</small></div><button type="button" data-z>Změřit znovu</button><button type="button" data-h>Zpátky do her</button></div>';
      pr.className = 'mr v'; pr.innerHTML = s; pr.querySelector('[data-z]').onclick = function () { location.reload(); }; pr.querySelector('[data-h]').onclick = function () { window.top.location.href = 'hry.html'; }; G.__mereni = vysl;
    }
    function chyba(e) { konec = true; console.error(e); pr.className = 'mr p'; pr.textContent = 'Měření se nepovedlo: ' + String(e && e.message || e).slice(0, 160); }
    var k = 0; (function dal() { if (k >= MESTA.length) return vysledek(); setTimeout(function () { try { mesto(k++, function (v) { vysl.push(v); dal(); }); } catch (e) { chyba(e); } }, 60); })();
  }
  M.mereni = { spust: function () { G.mestoJede = true; if (M.postavy && M.postavy.nacti) Promise.resolve(M.postavy.nacti('', G.MESTO_LISTY || '')).catch(function () {}); if (M.obrazy) M.obrazy.nacti('').then(spust, spust); else spust(); }, radky: radky };
})();
;