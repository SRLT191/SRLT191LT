const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Rektion (28.11.): Lösung gezeigt oder falsch → gesuchter Fall groß über dem Eingabefeld („gesucht Dativ кому? чему?“)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i || '']);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}, tafel = () => document.getElementById('rektion-kasus-tafel'), sichtbar = () => !tafel().hidden && tafel().getClientRects().length > 0;
    setAppView('grammar'); openRektion(); setRektionMode('form');
    const F = v => rektionItems('form').find(t => rkVerbId(t.verb) === v && !t.pron);
    startRektionRound([F('завидовать'), F('разговаривать'), F('помогать')]);
    out.vorher = sichtbar();
    revealRektion(); out.reveal = [sichtbar(), tafel().textContent];
    const tb = tafel().getBoundingClientRect(), ib = document.getElementById('rektion-input').getBoundingClientRect(); out.ueber = tb.bottom <= ib.top + 1;
    nextRektion(); out.weiter = sichtbar();
    const inp = document.getElementById('rektion-input'); inp.value = 'мамой'; checkRektion(); out.falsch = [sichtbar(), tafel().textContent];
    nextRektion(); inp.value = rektionState.current.obj; checkRektion(); out.richtig = sichtbar();
    setRektionMode('choose'); out.choose = sichtbar();
    setRektionMode('satz'); revealRektion(); out.satz = sichtbar();
    return out;
  });
  ok('Vor der Antwort keine Tafel', !r.vorher);
  ok('Lösung zeigen: Fall mit Fragewörtern groß über dem Eingabefeld', r.reveal[0] && r.reveal[1] === 'gesuchtDativкому? чему?' && r.ueber, JSON.stringify([r.reveal, r.ueber]));
  ok('Nächste Aufgabe: Tafel wieder weg', !r.weiter);
  ok('Falsche Antwort: Tafel mit Präposition + Fall', r.falsch[0] && r.falsch[1] === 'gesuchtс + Instrumentalс кем? с чем?', JSON.stringify(r.falsch));
  ok('Richtige Antwort: keine Tafel', !r.richtig);
  ok('Fall wählen: keine Tafel; Im Satz: Tafel bei Lösung', !r.choose && r.satz, JSON.stringify([r.choose, r.satz]));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
