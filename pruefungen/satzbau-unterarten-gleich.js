const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Unterarten gleich oft (21.12.): sind die zählenden Sätze einer Unterart schon gesehen, kommen die anderen
// Unterarten trotzdem dran (vorher bei Verneinung nur noch „у … нет“), in Einzel- und Auswahl-Modus
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    setAppView('grammar'); openSentenceBuild(); setSbNumber('both');
    // Lernstand wie beim Besitzer: alle не-/нет-/ни-Sätze in allen Zeiten gesehen, die Besitz-Sätze neu
    const srs = loadGrammarSrs();
    ['present', 'past', 'future'].forEach(z => { wgState.tense = z; const k = sbSrsKey(); srs[k] = srs[k] || {};
      SB_ITEMS.filter(i => i.type === 'negation' && sbUnterart('negation', i) !== 'besitz').forEach(i => { srs[k][sbItemId(i)] = { correct: 1, wrong: 0, lastSeen: Date.now() }; }); });
    const zaehle = () => { const c = {}; for (let k = 0; k < 120; k++) { restartWordgroup(); const it = SB_ITEMS.find(i => sbItemId(i) === sbState.currentId); const u = sbUnterart('negation', it); c[u] = (c[u] || 0) + 1; } return c; };
    if (wgState.sbAuswahl) toggleSbAuswahl();
    setWgType('negation'); wgState.tense = 'present'; out.einzeln = zaehle();
    toggleSbAuswahl(); wgState.sbSel = 'negation:present,past,future'; out.auswahl = zaehle();
    // ausgeschaltete Unterart bleibt weg
    document.getElementById('sb-unter-negation-besitz').click(); out.ohneBesitz = zaehle();
    return out;
  });
  const alle = c => ['ne', 'net', 'ni', 'besitz'].every(u => (c[u] || 0) >= 18);
  ok('Einzeln: alle vier Unterarten der Verneinung kommen (je ≥ 18 von 120)', alle(r.einzeln), r.einzeln);
  ok('Auswahl: alle vier Unterarten der Verneinung kommen (je ≥ 18 von 120)', alle(r.auswahl), r.auswahl);
  ok('Ausgeschaltete Unterart kommt nicht', !r.ohneBesitz.besitz && Object.keys(r.ohneBesitz).length === 3, r.ohneBesitz);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
