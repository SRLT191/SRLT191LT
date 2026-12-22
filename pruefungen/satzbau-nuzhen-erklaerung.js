const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Erklärung (22.12.): нужен/нужна/нужно/нужны als Kurzform von нужный mit Bezugswort, был … richtet sich danach;
// мой vor männlichem Substantiv ist „mein“ (nicht мыть), „Мой руки“ bleibt Befehlsform mit Objekt im Akkusativ
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const e = await p.evaluate(() => {
    const o = {};
    ['Нам нужен был новый дом', 'Мне нужна помощь', 'Мне нужно было работать', 'Нам нужны деньги', 'Он мой друг', 'Мой руки']
      .forEach(x => { o[x] = String(sbErklaerung(x.split(' '))).replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); });
    return o;
  });
  const k = 'Нам нужен был новый дом';
  ok('нужен: Kurzform männlich nach дом', /нужен ← нужный: Kurzform männlich – richtet sich nach дом/.test(e[k]), e[k]);
  ok('был richtet sich nach дом', /был ← быть: Vergangenheit, männlich – richtet sich nach дом/.test(e[k]), e[k]);
  ok('нужна … помощь (Wort ohne Formen)', /нужна ← нужный: Kurzform weiblich – richtet sich nach помощь/.test(e['Мне нужна помощь']), e['Мне нужна помощь']);
  ok('нужно было + Infinitiv: unpersönlich', /нужно ← нужный: Kurzform sächlich – unpersönlich, mit Infinitiv/.test(e['Мне нужно было работать']) && /было ← быть: Vergangenheit, sächlich – unpersönlich/.test(e['Мне нужно было работать']), e['Мне нужно было работать']);
  ok('нужны: Plural nach деньги', /нужны ← нужный: Kurzform Plural – richtet sich nach деньги/.test(e['Нам нужны деньги']), e['Нам нужны деньги']);
  ok('Он мой друг: kein мыть', !/мыть/.test(e['Он мой друг']), e['Он мой друг']);
  ok('Мой руки: Befehlsform, руки Akkusativ', /Мой ← мыть: Imperativ/.test(e['Мой руки']) && /руки ← рука: Akkusativ Plural/.test(e['Мой руки']), e['Мой руки']);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
