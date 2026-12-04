const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Substantive · Datum und Uhrzeit (3.12., A2): Datum (пятое мая / пятого мая, Tage 1–31, Monate reihum),
// Uhrzeit (час/часа/часов, в …, Minuten, половина/четверть + Ordnungszahl im Genitiv, без четверти + Grundzahl);
// Stichproben der Formen, „Сейчас …“ und Satzzeichen gelten, Tipps, Bereiche, Hilfe, Runde
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  await p.evaluate(() => { setAppView('grammar'); showGrammarCategory('noun'); });
  await p.click('#gchip-datum');
  const r = await p.evaluate(() => {
    const out = {};
    out.offen = document.getElementById('overlay-datum').classList.contains('open');
    out.stufe = GRAMMAR_TOOL_LEVEL.datum; out.kat = GRAMMAR_TOOL_CAT.datum;
    const T = duTasks(); out.total = duTotal();
    out.anzahl = ['datum', 'uhrzeit'].map(x => T.filter(t => t.typ === x).length);
    out.idsEindeutig = new Set(T.map(t => t.id)).size === T.length;
    out.kopf = document.getElementById('gtp-datum').textContent;
    out.quelle = grammarToolSources().datum[1];
    const a = id => (T.find(t => t.id === id) || {}).answer;
    out.formen = {
      'datum:nom:5': [a('datum:nom:5'), 'пятое мая'], 'datum:gen:5': [a('datum:gen:5'), 'пятого мая'],
      'datum:nom:3': [a('datum:nom:3'), 'третье марта'], 'datum:gen:3': [a('datum:gen:3'), 'третьего марта'],
      'datum:nom:23': [a('datum:nom:23'), 'двадцать третье ноября'], 'datum:gen:31': [a('datum:gen:31'), 'тридцать первого июля'],
      'datum:nom:30': [a('datum:nom:30'), 'тридцатое июня'],
      'zeit:voll:1': [a('zeit:voll:1'), 'час'], 'zeit:voll-wann:1': [a('zeit:voll-wann:1'), 'в час'],
      'zeit:voll:3': [a('zeit:voll:3'), 'три часа'], 'zeit:voll-wann:5': [a('zeit:voll-wann:5'), 'в пять часов'],
      'zeit:min:2': [a('zeit:min:2'), 'два часа десять минут'], 'zeit:min:5': [a('zeit:min:5'), 'пять часов одна минута'],
      'zeit:min:6': [a('zeit:min:6'), 'шесть часов две минуты'], 'zeit:min:10': [a('zeit:min:10'), 'десять часов двадцать одна минута'],
      'zeit:halb:5': [a('zeit:halb:5'), 'половина шестого'], 'zeit:halb-wann:5': [a('zeit:halb-wann:5'), 'в половине шестого'],
      'zeit:halb:12': [a('zeit:halb:12'), 'половина первого'], 'zeit:nach-wann:5': [a('zeit:nach-wann:5'), 'в четверть шестого'],
      'zeit:vor:5': [a('zeit:vor:5'), 'без четверти шесть'], 'zeit:vor:12': [a('zeit:vor:12'), 'без четверти час'],
    };
    out.falsch = Object.entries(out.formen).filter(([, [x, y]]) => x !== y).map(([k, [x, y]]) => k + ': ' + x + ' ≠ ' + y);
    // jede Musterantwort gilt; bei „Сколько …?“ auch mit „Сейчас“, Großschreibung und Satzzeichen zählen nicht
    const pruef = (id, val) => { duState.current = T.find(t => t.id === id); duState.answered = false; duState.lastInput = '';
      document.getElementById('datum-input').value = val; checkDu(); return document.getElementById('datum-result').textContent; };
    out.alleRichtig = T.filter(t => !/^Richtig/.test(pruef(t.id, t.answer))).map(t => t.id);
    out.sejchas = pruef('zeit:voll:3', 'Сейчас три часа.');
    out.pol = pruef('zeit:halb:5', 'полшестого');
    // Tipps
    const tipp = (id, val) => { pruef(id, val); const e = document.querySelector('#datum-result .case-tipp'); return e ? e.textContent : ''; };
    out.tipps = [tipp('datum:gen:5', 'пятое мая'), tipp('datum:nom:5', 'пятого мая'), tipp('datum:nom:5', 'пятое май'),
      tipp('zeit:voll-wann:3', 'три часа'), tipp('zeit:voll:5', 'пять часа'), tipp('zeit:halb:5', 'половина пятого'), tipp('zeit:vor:5', 'в без четверти шесть'), tipp('zeit:voll:3', 'xyz')];
    // Bereiche
    setDuScope('datum'); out.nurDatum = duPool().every(t => t.typ === 'datum') && duState.current.typ === 'datum';
    out.knopf = ['all', 'datum', 'uhrzeit'].map(x => document.getElementById('datum-scope-' + x).classList.contains('active')).join();
    saveToolSettings(); out.gespeichert = JSON.parse(localStorage.getItem('vokabeltrainer-tool-settings') || '{}').duScope;
    setDuScope('all');
    // Hilfe aus: Regel unsichtbar
    toggleDuHint(); out.hilfeAus = document.getElementById('datum-hint').style.visibility === 'hidden'; toggleDuHint();
    // Lösung zeigen trägt die Lösung ein
    restartDu(); revealDu(); out.aufgedeckt = document.getElementById('datum-input').value === duState.current.answer;
    return out;
  });
  ok('Werkzeug öffnet über den Chip unter Substantive', r.offen && r.kat === 'noun', [r.offen, r.kat]);
  ok('Stufe A2', r.stufe === 'A2', r.stufe);
  ok('62 Datums- und 96 Uhrzeitaufgaben, Kennungen eindeutig', r.total === 158 && r.anzahl.join() === '62,96' && r.idsEindeutig && r.quelle === 158, [r.total, r.anzahl, r.quelle]);
  ok('Kopfzeile zeigt den Fortschritt', /von 158/.test(r.kopf), r.kopf);
  ok('Stichproben der Formen', !r.falsch.length, r.falsch);
  ok('jede Musterantwort gilt', !r.alleRichtig.length, r.alleRichtig.slice(0, 5));
  ok('„Сейчас …“ und Satzzeichen gelten', /^Richtig/.test(r.sejchas), r.sejchas);
  ok('полшестого gilt', /^Richtig/.test(r.pol), r.pol);
  ok('Tipp: Когда? → Genitiv', /Genitiv: пятого мая/.test(r.tipps[0]), r.tipps[0]);
  ok('Tipp: Какое число? → Nominativ', /Nominativ/.test(r.tipps[1]), r.tipps[1]);
  ok('Tipp: Monat im Genitiv', /Monat steht im Genitiv: мая/.test(r.tipps[2]), r.tipps[2]);
  ok('Tipp: в vergessen', /steht в/.test(r.tipps[3]), r.tipps[3]);
  ok('Tipp: часа/часов', /Ab 5 steht часов/.test(r.tipps[4]), r.tipps[4]);
  ok('Tipp: angefangene Stunde', /angefangene Stunde/.test(r.tipps[5]), r.tipps[5]);
  ok('Tipp: без четверти ohne в', /kein в/.test(r.tipps[6]), r.tipps[6]);
  ok('kein Tipp bei anderem Fehler', r.tipps[7] === '', r.tipps[7]);
  ok('Bereich „Datum“ allein, Knöpfe und Speicher', r.nurDatum && r.knopf === 'false,true,false' && r.gespeichert === 'datum', [r.nurDatum, r.knopf, r.gespeichert]);
  ok('Hilfe ausblendbar', r.hilfeAus); ok('Lösung zeigen trägt die Lösung ein', r.aufgedeckt);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
