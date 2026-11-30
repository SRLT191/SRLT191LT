// Hören (30.11.): Wer die Ansicht Hören verlässt (oder den Hör-Reiter wechselt) und zurückkommt, findet seine Runde
// unverändert vor – Hörquiz, Satzdiktat, Zahlen hören, Laute unterscheiden. Hörquiz beginnt neu, wenn sich die
// Wortauswahl inzwischen geändert hat; „Neue Runde“ beginnt weiter neu.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 950 } });
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.addInitScript(() => { try { speechSynthesis.speak = u => setTimeout(() => u.onend && u.onend(), 5); } catch (e) {} });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await page.waitForTimeout(400);
  const weg = 'setAppView("vocab"); setAppView("listening");';

  const hq = await page.evaluate(weg2 => {
    setAppView('listening'); showListeningPanel('hearquiz'); setHearquizMode('type'); setHearquizLang('ru');
    for (let i = 0; i < 3; i++) { document.getElementById('hq-input').value = i === 1 ? 'falsch' : hqState.current.ru; checkHearquiz(); nextHearquiz(); }
    const vor = { idx: hqState.idx, richtig: hqState.richtig, fehler: hqState.fehler.length, runde: hqState.runde.map(w => w.ru).join('|'), text: document.getElementById('hq-runde').textContent };
    eval(weg2);
    const nachAnsicht = { idx: hqState.idx, richtig: hqState.richtig, fehler: hqState.fehler.length, runde: hqState.runde.map(w => w.ru).join('|'), text: document.getElementById('hq-runde').textContent };
    showListeningPanel('zahlen'); showListeningPanel('hearquiz');
    const nachReiter = { idx: hqState.idx, runde: hqState.runde.map(w => w.ru).join('|') };
    restartHearquiz();
    const neu = hqState.idx;
    return { vor, nachAnsicht, nachReiter, neu };
  }, weg);
  ok('Hörquiz: nach Ansichtswechsel gleiche Runde, gleiches Wort, gleicher Stand', JSON.stringify(hq.vor) === JSON.stringify(hq.nachAnsicht) && hq.vor.idx === 3, hq);
  ok('Hörquiz: nach Reiterwechsel gleiche Runde', hq.nachReiter.idx === 3 && hq.nachReiter.runde === hq.vor.runde, hq);
  ok('Hörquiz: „Neue Runde“ beginnt weiter von vorn', hq.neu === 0, hq);
  const hqAuswahl = await page.evaluate(weg2 => {
    nextHearquiz(); nextHearquiz();
    const idx = hqState.idx;
    const cats = [...hqState.selectedCats]; const alle = Object.keys(vocab);
    hqState.selectedCats = new Set([alle.find(c => !cats.includes(c))]); saveHearquizSettings();
    eval(weg2);
    return { vorher: idx, nachher: hqState.idx };
  }, weg);
  ok('Hörquiz: geänderte Wortauswahl → neue Runde', hqAuswahl.nachher === 0, hqAuswahl);

  const di = await page.evaluate(weg2 => {
    showListeningPanel('dictation');
    dictWerte(true); const r1 = dictState.idx;
    const vor = { idx: dictState.idx, richtig: dictState.richtig, runde: dictState.runde.map(x => x.ru).join('|') };
    eval(weg2);
    const nach = { idx: dictState.idx, richtig: dictState.richtig, runde: dictState.runde.map(x => x.ru).join('|') };
    return { vor, nach, r1 };
  }, weg);
  ok('Satzdiktat: nach Ansichtswechsel gleiche Runde und gleicher Stand', JSON.stringify(di.vor) === JSON.stringify(di.nach) && di.vor.richtig >= 1, di);

  const zl = await page.evaluate(weg2 => {
    showListeningPanel('zahlen'); setZahlenArt('z100');
    document.getElementById('zl-input').value = zlState.aktuell.soll; zahlenPruefen(); zahlenPruefen();
    document.getElementById('zl-input').value = '4';            // angefangene Eingabe
    const vor = { n: zlState.n, richtig: zlState.richtig, soll: zlState.aktuell.soll };
    eval(weg2);
    const nach = { n: zlState.n, richtig: zlState.richtig, soll: zlState.aktuell.soll, eingabe: document.getElementById('zl-input').value };
    return { vor, nach };
  }, weg);
  ok('Zahlen: gleiche Zahl, gleicher Stand, angefangene Eingabe bleibt', zl.vor.n === zl.nach.n && zl.vor.richtig === zl.nach.richtig && zl.vor.soll === zl.nach.soll && zl.nach.eingabe === '4' && zl.vor.n === 1, zl);

  const lp = await page.evaluate(weg2 => {
    showListeningPanel('laute');
    const x = lauteAktuell(); lauteWahl(x.b); lauteWeiter();
    const vor = { n: lpState.n, richtig: lpState.richtig, paar: lauteAktuell().p.a };
    showListeningPanel('hearquiz'); eval(weg2); showListeningPanel('laute');
    const nach = { n: lpState.n, richtig: lpState.richtig, paar: lauteAktuell().p.a };
    lauteNeueRunde();
    return { vor, nach, neu: lpState.n };
  }, weg);
  ok('Laute: nach Reiter- und Ansichtswechsel gleiche Runde; „Neue Runde“ von vorn', JSON.stringify(lp.vor) === JSON.stringify(lp.nach) && lp.vor.n === 1 && lp.neu === 0, lp);

  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
