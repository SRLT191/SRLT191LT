// Satzbau: neue Satzart „Gesprächssätze“ (20.12., bestätigt): 25 Standardsätze in 5 Unterarten, feste Wortstellung,
// Hinweis je Satz, weibliche Form gilt mit; kein Satz wortgleich mit einer Wortschatzkarte; Knopf, Erklärung, Unterarten, Auswahl
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 800) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html'));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const out = {}, G = SB_ITEMS.filter(i => i.type === 'gespraech');
    const norm = s => String(s).toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
    out.n = G.length;
    out.unter = SB_UNTERARTEN.gespraech.map(([u]) => G.filter(i => sbUnterart('gespraech', i) === u).length).join();
    out.ohne = G.filter(i => !i.fest || !i.hint || !i.de || !sbUnterart('gespraech', i)).map(i => i.ru);
    const karten = new Set(Object.keys(vocab).flatMap(c => getAllWordsOfCat(c)).flatMap(k => [k.ru, ...(k.ruAlt || [])]).map(norm));
    out.karte = G.filter(i => karten.has(norm(i.ru))).map(i => i.ru);
    out.loesung = G.filter(i => norm(WG_BUILDERS.fixed(i).answer) !== norm(i.ru)).map(i => i.ru);
    out.weiblich = G.filter(i => i.alt).map(i => i.alt[0]).join(' | ');
    setAppView('grammar'); openSentenceBuild(); if (wgState.sbAuswahl) toggleSbAuswahl();
    sbTypeClick('gespraech');
    out.typ = wgState.type; out.name = SB_TYP_NAME.gespraech;
    out.info = !document.querySelector('#sentencebuild-info-panel .sb-type-info[data-sbtype="gespraech"]').hidden;
    out.zeile = document.getElementById('sb-unter-row').style.display !== 'none' && document.querySelectorAll('#sb-unter-switcher .mode-btn').length === 5;
    const it = SB_ITEMS.find(i => sbItemId(i) === sbState.currentId); out.aufgabe = !!it && it.type === 'gespraech';
    out.liste = WG_SENTENCE_TYPES.includes('gespraech');
    sbTypeClick('sentence');
    return out;
  });
  ok('25 Gesprächssätze, je 5 Unterarten', r.n === 25 && r.unter === '5,5,5,5,5', [r.n, r.unter]);
  ok('feste Wortstellung, Hinweis, Übersetzung, Unterart', !r.ohne.length, r.ohne);
  ok('kein Satz wortgleich mit einer Wortschatzkarte', !r.karte.length, r.karte);
  ok('Baukasten liefert den Satz als Lösung', !r.loesung.length, r.loesung);
  ok('weibliche Form gilt mit (опоздала, согласна, уверена)', r.weiblich === 'Извините, я опоздала | Я согласна | Я не уверена', r.weiblich);
  ok('Knopf, Name, Erklärung, Unterarten, Aufgabe', r.typ === 'gespraech' && r.name === 'Gesprächssätze' && r.info && r.zeile && r.aufgabe && r.liste, r);
  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
