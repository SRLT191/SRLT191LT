const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Konjugieren (22.12.): Hinweise berichtigt (сказать, искать, быть, давать) und ergänzt (Präsens, Imperativ, neu Vergangenheit mit pastNote)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const d = conjugationData, o = {};
    o.sk = d['сказать'].nonPastNote; o.is = d['искать'].nonPastNote; o.byt = d['быть'].nonPastNote; o.dav = d['давать'].nonPastNote;
    o.neuPraes = ['любить', 'спать', 'пить', 'стоять', 'бежать', 'плакать', 'резать', 'казаться', 'ходить', 'находить', 'водить', 'возить', 'носить', 'ездить', 'тратить', 'ловить', 'копить', 'знакомиться', 'пробовать', 'арендовать', 'радоваться', 'оставаться', 'плыть', 'вести', 'уметь'].filter(v => !d[v].nonPastNote);
    o.neuImp = ['есть', 'петь', 'ехать'].filter(v => !d[v].imperativeNote);
    o.neuVg = ['идти', 'мочь', 'нести', 'везти', 'ползти', 'лезть', 'вести'].filter(v => !d[v].pastNote);
    // Beispiele in den Hinweisen stimmen mit den Formen der Tabelle überein
    const pruef = { 'любить': 'люблю', 'спать': 'сплю', 'бежать': 'бегу', 'плакать': 'плачу', 'резать': 'режу', 'ездить': 'езжу', 'тратить': 'трачу', 'ловить': 'ловлю', 'пробовать': 'пробую', 'плыть': 'плыву', 'вести': 'веду', 'уметь': 'умею', 'казаться': 'кажусь' };
    o.beispiel = Object.entries(pruef).filter(([v, f]) => d[v].nonPast['я'] !== f).map(([v]) => v);
    o.vg = [['идти', 'шёл'], ['нести', 'нёс'], ['вести', 'вёл'], ['мочь', 'мог']].filter(([v, f]) => d[v].past['он'] !== f).map(([v]) => v);
    // Anzeige: Vergangenheit von идти zeigt den Hinweis
    setAppView('grammar'); grammarNotesVisible = true;
    const sel = document.getElementById('conj-verb-select');
    if (![...sel.options].some(x => x.value === 'идти')) { const x = document.createElement('option'); x.value = 'идти'; sel.appendChild(x); }
    sel.value = 'идти'; setConjTense('past'); o.anzeige = document.getElementById('conj-note').textContent; setConjTense('nonpast');
    return o;
  });
  ok('сказать: з→ж in allen Formen', /з→ж in allen Formen/.test(r.sk), r.sk);
  ok('искать: ск→щ', /ск→щ/.test(r.is), r.is);
  ok('быть: keine Präsensformen, kein „буду быть“', /keine Formen/.test(r.byt) && /буду быть/.test(r.byt), r.byt);
  ok('давать: -ва- fällt weg, bleibt im Imperativ', /-ва- fällt im Präsens weg/.test(r.dav) && /давай/.test(r.dav), r.dav);
  ok('25 neue Präsens-Hinweise', !r.neuPraes.length, r.neuPraes);
  ok('3 neue Imperativ-Hinweise', !r.neuImp.length, r.neuImp);
  ok('7 Vergangenheits-Hinweise', !r.neuVg.length, r.neuVg);
  ok('Beispiele passen zu den Tabellen', !r.beispiel.length && !r.vg.length, [r.beispiel, r.vg]);
  ok('Vergangenheit von идти zeigt den Hinweis', /шёл, шла/.test(r.anzeige), r.anzeige);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
