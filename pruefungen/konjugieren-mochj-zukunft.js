const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Konjugieren (22.12.): мочь hat als Zukunft die vollendeten смочь-Formen (смогу …) mit Hinweis; Umformen fragt dort kein буду-Futur ab
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => ({
    fut: conjugationData['мочь'].future, note: conjugationData['мочь'].futureNote,
    buduSonst: Object.entries(conjugationData).filter(([v, d]) => v !== 'мочь' && d.nonPastLabel === 'Präsens' && d.future && d.future['я'] && !/^буду /.test(d.future['я'])).map(([v]) => v)
  }));
  ok('мочь: Zukunft смогу … смогут', r.fut['я'] === 'смогу' && r.fut['он / она / оно'] === 'сможет' && r.fut['они'] === 'смогут', r.fut);
  ok('Hinweis: Zukunft nur vollendet', /Zukunft nur vollendet: смочь/.test(r.note || ''), r.note);
  ok('andere unvollendete Verben behalten das буду-Futur', !r.buduSonst.length, r.buduSonst);
  // Anzeige im Konjugieren: Hinweis sichtbar bei Zeit Zukunft
  const sicht = await p.evaluate(() => {
    setAppView('grammar');
    const sel = document.getElementById('conj-verb-select');
    if (![...sel.options].some(o => o.value === 'мочь')) { const o = document.createElement('option'); o.value = 'мочь'; sel.appendChild(o); }
    sel.value = 'мочь'; grammarNotesVisible = true; setConjTense('future');
    const n = document.getElementById('conj-note');
    return { text: n ? n.textContent : null, forms: [...document.querySelectorAll('.conj-input')].map(x => x.dataset.answer) };
  }).catch(e => ({ err: e.message }));
  ok('Konjugieren zeigt смогу-Formen und den Hinweis', sicht.forms && sicht.forms.includes('смогу') && /смочь/.test(sicht.text || ''), sicht);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
