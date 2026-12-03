const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Kurzform & Steigerung (3.12., Issue #236): доволен, занят, знаком, жив – nur Kurzformen, kein Komparativ;
// Bedeutung aus ADJ_FORMS.de (die vier stehen nicht in der Deklinationstabelle), Antwort wird angenommen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    const NEU = { 'довольный': ['доволен', 'довольна', 'довольно', 'довольны', 'zufrieden'], 'занятый': ['занят', 'занята', 'занято', 'заняты', 'beschäftigt'],
      'знакомый': ['знаком', 'знакома', 'знакомо', 'знакомы', 'bekannt'], 'живой': ['жив', 'жива', 'живо', 'живы', 'lebendig'] };
    const items = adjFormItems();
    out.formen = Object.entries(NEU).filter(([a, f]) => ['masc', 'fem', 'neut', 'plural'].some((g, i) => (items.find(x => x.id === 'short:' + a + ':' + g) || {}).answer !== f[i])).map(x => x[0]);
    out.ohneSteigerung = Object.keys(NEU).every(a => !items.some(x => x.adj === a && (x.typ === 'comp' || x.typ === 'sup')));
    out.karten = Object.keys(NEU).filter(a => !findVocabEntry(a));
    out.idsEindeutig = new Set(items.map(x => x.id)).size === items.length;
    // Aufgabe anzeigen: Bedeutung erscheint, Antwort gilt
    setAppView('grammar'); openAdjForm(); setAdjFormScope('short');
    const echt = progressNext;
    out.anzeige = Object.entries(NEU).map(([a, f]) => {
      window.progressNext = () => 'short:' + a + ':fem';
      adjFormState.current = null; restartAdjForm();
      const q = document.getElementById('adjform-q').textContent;
      document.getElementById('adjform-input').value = f[1]; checkAdjForm();
      const res = document.getElementById('adjform-result').textContent;
      return q.includes(a) && q.includes(f[4]) && /^Richtig/.test(res) ? '' : a + ': ' + q + ' | ' + res;
    }).filter(Boolean);
    window.progressNext = echt;
    // Regelzeile: flüchtiges е bei доволен
    out.regel = adjShortRule('довольный', 'доволен');
    return out;
  });
  ok('vier Adjektive mit allen Kurzformen', !r.formen.length, r.formen);
  ok('kein Komparativ/Superlativ', r.ohneSteigerung);
  ok('Langformen haben Karten', !r.karten.length, r.karten);
  ok('Aufgaben-Kennungen eindeutig', r.idsEindeutig);
  ok('Aufgabe zeigt Bedeutung, Antwort gilt', !r.anzeige.length, r.anzeige);
  ok('Regel: flüchtiges е bei доволен', /flüchtiges/.test(r.regel), r.regel);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
