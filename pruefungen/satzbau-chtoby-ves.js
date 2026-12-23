const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Erklärung (23.12.): все = „alle“ (весь, Nominativ Plural), чтобы + Vergangenheitsform mit eigenem Subjekt (auch unvollendet)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const e = await p.evaluate(() => {
    wgState.tool = 'sentence'; wgState.type = 'nebensatz';
    const erk = s => String(sbErklaerung(s.split(' '))).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
    return { a: erk('Говори громче, чтобы все слышали'), b: erk('Все дети любят мороженое'), c: erk('Я всё знаю'), d: erk('Я хочу, чтобы ты пришёл') };
  });
  ok('все: весь, Nominativ Plural, „alle“ als Subjekt', /все ← весь: Nominativ Plural – „alle“, allein stehend als Subjekt/.test(e.a), e.a);
  ok('слышали: чтобы + Vergangenheitsform, eigenes Subjekt все', /слышали ← слышать: Vergangenheit, Plural – чтобы \+ Vergangenheitsform, weil der Nebensatz ein eigenes Subjekt hat \(все\) – gemeint ist keine Vergangenheit/.test(e.a), e.a);
  ok('Все дети: „alle“ wie дети', /Все ← весь: Nominativ Plural – „alle“ \(wie дети\)/.test(e.b), e.b);
  ok('всё (alles): keine все-Zeile', !/весь/.test(e.c), e.c);
  ok('чтобы ты пришёл: Subjekt ты, vollendet', /пришёл ← прийти: vollendet .*eigenes Subjekt hat \(ты\).*einmaliges Ergebnis/.test(e.d), e.d);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
