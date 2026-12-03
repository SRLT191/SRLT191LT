const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Beispielsätze mit Lücke (SENTENCE_OVERRIDES): steht die Lücke mitten im deutschen Satz, darf das eingesetzte
// Wort kein großgeschriebenes Fragewort, Pronomen oder Verb sein („Entschuldigung, Wie spät ist es?“ – Gesamtprüfung 18, 3.12.2026).
// Solche Sätze bekommen eine feste deutsche Fassung ohne Lücke.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const KLEIN = /^(Wie|Was|Wo|Wohin|Woher|Wann|Warum|Weshalb|Wieso|Wer|Wen|Wem|Wessen|Welche[rsmn]?|Ich|Du|Er|Sie|Es|Wir|Ihr|Ist|Sind|Hat|Haben|Gibt|Kann|Darf|Muss|Soll|Bitte|Danke|Ja|Nein)\b/;
    const fehler = [];
    allVocabWords().forEach(w => {
      const s = getWordSentence(w); if (!s) return;
      const keys = w.ru.includes(' / ') ? w.ru.split(' / ') : [w.ru];
      keys.forEach(k => (SENTENCE_OVERRIDES[k] || []).forEach(v => {
        const i = (v.de || '').indexOf('___'); if (i <= 0) return;
        const ein = stripClarification((findVocabEntry(k) || w).de[0]);
        if (KLEIN.test(ein)) fehler.push(w.ru + ': ' + v.de.replace('___', ein));
      }));
    });
    return { fehler, kh: (getWordSentence(findVocabEntry('который час / сколько времени')) || {}).de };
  });
  ok('kein großgeschriebenes Fragewort/Pronomen mitten im deutschen Beispielsatz', !r.fehler.length, r.fehler.slice(0, 5));
  ok('который час: „Entschuldigung, wie spät ist es?“', r.kh === 'Entschuldigung, wie spät ist es?', r.kh);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close(); process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
