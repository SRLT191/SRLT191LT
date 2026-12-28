// Runde 7.12.2026: neue Substantivkategorie „Gaming“ (Gruppe Alltag, Symbol ti-player-play) mit 10 Wörtern in bestätigter Reihenfolge,
// je mit Übersetzung, Stufe und eigenem Satz (Wort und Kartenübersetzung, nicht schwerer als das Wort)
const { chromium } = require('playwright');
const path = require('path');
const NEU = [
  ['настройки', 'Einstellungen', 'A2'], ['сохранение', 'Spielstand|Speichern', 'B1'], ['загрузка', 'Laden (Ladevorgang)', 'B1'],
  ['управление', 'Steuerung|Verwaltung', 'B1'], ['сложность', 'Schwierigkeit', 'B1'], ['режим', 'Modus', 'B1'],
  ['подсказка', 'Hinweis|Tipp', 'B1'], ['достижение', 'Errungenschaft|Erfolg', 'B1'], ['персонаж', 'Spielfigur|Figur', 'B1'],
  ['инвентарь', 'Inventar', 'B1'],
];
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html')); await p.waitForTimeout(300);
  const r = await p.evaluate(NEU => {
    const L = ['A1', 'A2', 'B1', 'B2', 'C1'], e = x => x.toLowerCase().replace(/ё/g, 'е');
    const ws = getAllWordsOfCat('Gaming');
    return { anzahl: ws.length, reihe: ws.map(w => w.ru),
      angemeldet: SUBSTANTIVE_THEMEN.includes('Gaming') && SUBSTANTIVE_GROUPS['Alltag'].includes('Gaming') && CAT_ICONS['Gaming'] === 'ti-player-play',
      einzeln: NEU.map(([ru]) => { const w = ws.find(x => x.ru === ru); const s = w && getWordSentence(w);
        return { ru, de: w && w.de.join('|'), stufe: w && wordLevel(w),
          satz: !!(s && e(s.ru).includes(e(ru)) && e(s.de).includes(e(w.de[0].replace(/ \(.*\)/, '')))  /* Lücke ohne Klammerzusatz gefüllt */ && L.indexOf(sentenceLevel(s.ru, [ru])) <= L.indexOf(wordLevel(w))) }; }) };
  }, NEU);
  const R = []; const ok = (n, c, d) => R.push([c ? 'OK ' : 'XX ', n, c ? '' : String(d)]);
  ok('Gaming beginnt mit den 10 Wörtern in bestätigter Reihenfolge (8.12.: auf 20 erweitert)', r.anzahl >= 10 && JSON.stringify(r.reihe.slice(0, 10)) === JSON.stringify(NEU.map(x => x[0])), r.reihe.join(', '));
  ok('Gaming ist Substantivkategorie in der Gruppe Alltag, Symbol ti-player-play', r.angemeldet, '');
  r.einzeln.forEach((x, i) => ok(x.ru + ': ' + NEU[i][1] + ' · ' + NEU[i][2] + ' · Satz mit Wort und Übersetzung, nicht schwerer',
    x.de === NEU[i][1] && x.stufe === NEU[i][2] && x.satz, JSON.stringify(x)));
  ok('keine Seitenfehler', errs.length === 0, errs.join(' | '));
  await b.close();
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
