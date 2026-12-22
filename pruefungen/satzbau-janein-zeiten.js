const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Frage (22.12.): Ja/Nein-Fragen mit Vergangenheit/Zukunft, zwei neue Sätze; sind nur Unterarten ohne Satz in der Zeit an,
// kommt Präsens statt ausgeschalteter Unterarten, und die Schalter zeigen „nur Präsens“
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    const jn = SB_ITEMS.filter(i => i.type === 'question' && sbUnterart('question', i) === 'janein');
    out.anzahl = jn.length;
    out.past = jn.filter(i => sbZeitOk(i, 'past')).length; out.future = jn.filter(i => sbZeitOk(i, 'future')).length;
    setAppView('grammar'); openSentenceBuild(); if (wgState.sbAuswahl) toggleSbAuswahl(); setWgType('question'); setSbNumber('sg');
    const kn = () => [...document.querySelectorAll('#sb-unter-switcher .mode-btn')].map(x => x.textContent);
    wgState.sbUnterAus = 'question.w,question.fall,question.fest'; sbUnterSync();
    const ziehe = z => { const s = new Set(), u = new Set(); for (let k = 0; k < 60; k++) { wgState.tense = z; restartWordgroup(); s.add(wgState.current.answer); u.add(sbUnterart('question', SB_ITEMS.find(i => sbItemId(i) === sbState.currentId))); } return { s: [...s], u: [...u] }; };
    setWgTense('future'); out.fut = ziehe('future'); out.knFut = kn();
    setWgTense('past'); out.pastZ = ziehe('past');
    // Plural + Zukunft: Ja/Nein hat dort keinen Satz → Präsens, Hinweis „nur Präsens“
    setSbNumber('pl'); setWgTense('future'); out.plFut = ziehe('future'); out.tensePlFut = wgState.tense; out.knPlFut = kn();
    wgState.sbUnterAus = ''; setSbNumber('sg'); setWgTense('present'); out.knPraes = kn();
    // Auswahl: Frage nur mit Zukunft
    toggleSbAuswahl(); wgState.sbSel = 'question:future'; sbUnterSync(); out.knAuswahl = kn();
    return out;
  });
  ok('7 Ja/Nein-Fragen, 7 mit Vergangenheit, 5 mit Zukunft', r.anzahl === 7 && r.past === 7 && r.future === 5, [r.anzahl, r.past, r.future]);
  ok('nur Ja/Nein an, Zukunft: nur Ja/Nein-Sätze in der Zukunft', r.fut.u.length === 1 && r.fut.u[0] === 'janein' && r.fut.s.includes('Вы будете говорить по-русски') && r.fut.s.includes('Ты будешь в Москве'), r.fut);
  ok('nur Ja/Nein an, Vergangenheit: alle 7 kommen', r.pastZ.u.join() === 'janein' && r.pastZ.s.length === 7 && r.pastZ.s.includes('Знал ли ты ответ'), r.pastZ);
  ok('Zukunft: „Feste Wendungen · nur Präsens“, Ja/Nein ohne Hinweis', /Feste Wendungen · nur Präsens/.test(r.knFut.join('|')) && r.knFut.includes('Ja/Nein'), r.knFut);
  // 22.12. (Vorrang der Unterarten): erst wird die Zahl gelockert – Zukunft im Singular statt Präsens im Plural
  ok('Plural + Zukunft: Ja/Nein-Sätze der Zukunft im Singular, Hinweis „kein Plural“', r.plFut.u.join() === 'janein' && r.plFut.s.includes('Ты будешь в Москве') && r.tensePlFut === 'future' && r.knPlFut.includes('Ja/Nein · kein Plural'), r);
  ok('Präsens: kein Hinweis', r.knPraes.every(x => !/·/.test(x)), r.knPraes);
  ok('Auswahl Frage:Zukunft: Feste Wendungen „nur Präsens“', r.knAuswahl.some(x => /Feste Wendungen · nur Präsens/.test(x)), r.knAuswahl);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
