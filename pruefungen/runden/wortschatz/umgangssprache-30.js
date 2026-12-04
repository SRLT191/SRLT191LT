// Runde 4.12.2026: Umgangssprache +10 vulgäre Beleidigungen – hinten angehängt (in bestätigter Reihenfolge), mit Übersetzung, Stufe und Satz
const { chromium } = require('playwright');
const path = require('path');
const NEU = [
  ['козёл', 'Arsch (vulgär)', 'B1'], ['сволочь', 'Dreckskerl (vulgär)', 'B1'], ['урод', 'Missgeburt (vulgär)', 'B1'],
  ['тварь', 'Drecksau (vulgär)', 'B1'], ['дебил', 'Vollidiot (vulgär)', 'B1'], ['ублюдок', 'Bastard (vulgär)', 'B2'],
  ['мразь', 'Abschaum (vulgär)', 'B2'], ['говнюк', 'Scheißkerl (vulgär)', 'B2'], ['засранец', 'Scheißer (vulgär)', 'B2'],
  ['долбоёб', 'Volltrottel (sehr vulgär)', 'B2'],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html')); await p.waitForTimeout(300);
  const r = await p.evaluate(NEU => {
    const ws = getAllWordsOfCat('Umgangssprache');
    return { anzahl: ws.length, hinten: ws.slice(-NEU.length).map(w => w.ru),
      einzeln: NEU.map(([ru]) => { const w = ws.find(x => x.ru === ru); const s = w && getWordSentence(w);
        const L = ['A1', 'A2', 'B1', 'B2', 'C1'], e = x => x.toLowerCase().replace(/ё/g, 'е');
        return { ru, de: w && w.de, stufe: w && wordLevel(w), satzText: s && s.ru + ' / ' + s.de,
          // Lücke wird ohne Klammerzusatz gefüllt („Dreckskerl“ statt „Dreckskerl (vulgär)“); Satz nicht schwerer als das Wort
          satz: !!(s && e(s.ru).includes(e(ru)) && e(s.de).includes(e(w.de[0].replace(/ \(.*\)/, ''))) && L.indexOf(sentenceLevel(s.ru, [ru])) <= L.indexOf(wordLevel(w))) }; }) };
  }, NEU);
  const R = []; const ok = (n, c, d) => R.push([c ? 'OK ' : 'XX ', n, c ? '' : String(d)]);
  ok('Umgangssprache hat 30 Wörter', r.anzahl === 30, r.anzahl);
  ok('die 10 neuen stehen hinten in bestätigter Reihenfolge', JSON.stringify(r.hinten) === JSON.stringify(NEU.map(x => x[0])), r.hinten.join(', '));
  r.einzeln.forEach((e, i) => ok(e.ru + ': ' + NEU[i][1] + ' · ' + NEU[i][2] + ' · Satz mit Wort und Übersetzung, nicht schwerer',
    e.de && e.de.length === 1 && e.de[0] === NEU[i][1] && e.stufe === NEU[i][2] && e.satz, JSON.stringify(e)));
  ok('keine Seitenfehler', errs.length === 0, errs.join(' | '));
  await b.close();
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
