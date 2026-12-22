const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Konjugieren (22.12.): мочь ohne Imperativ (моги/могите veraltet) – Hinweis statt Tabelle, Gemischt und Punkte ohne Imperativ, Gesamtzahl ohne
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const o = { imp: conjugationData['мочь'].imperative, note: conjugationData['мочь'].imperativeNote };
    setAppView('grammar');
    const sel = document.getElementById('conj-verb-select');
    if (![...sel.options].some(x => x.value === 'мочь')) { const x = document.createElement('option'); x.value = 'мочь'; sel.appendChild(x); }
    sel.value = 'мочь'; setConjTense('imperative');
    o.hinweis = document.getElementById('conj-note').textContent; o.felder = document.querySelectorAll('#conj-grid .conj-input').length;
    const z = new Set(); conjState.mixed = true; conjState.zeiten = ''; for (let k = 0; k < 30; k++) z.add(conjMixedTense('мочь')); o.gemischt = [...z];
    o.total = conjTotal(); o.soll = (Object.keys(conjugationData).length + conjPfVerben().length) * 3 - 1;
    conjState.mixed = false; setConjTense('nonpast'); o.punkte = document.querySelectorAll('#conj-dots .conj-dot').length;
    return o;
  });
  ok('мочь: keine Imperativformen, kein Imperativ-Hinweis in den Daten', !r.imp && !r.note, r);
  ok('Imperativ bei мочь: Hinweis, keine Eingabefelder', /keinen gebräuchlichen Imperativ/.test(r.hinweis) && r.felder === 0, [r.hinweis, r.felder]);
  ok('Punkte: 2 Zeiten bei мочь', r.punkte === 2, r.punkte);
  ok('Gemischt: kein Imperativ bei мочь', !r.gemischt.includes('imperative') && r.gemischt.length >= 1, r.gemischt);
  ok('Gesamtzahl ohne Imperativ von мочь', r.total === r.soll, [r.total, r.soll]);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
