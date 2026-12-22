const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (22.12.): eingeschaltete Unterarten haben Vorrang vor Zeit und Zahl – passt kein Satz, wird erst die Zahl, dann die Zeit gelockert,
// ausgeschaltete Unterarten kommen nie; Erklärung: Objekt nach Subjekt hinter dem Verb im Akkusativ (Знаешь ли ты ответы)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    const erk = s => String(sbErklaerung(s.split(' '))).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    out.otvety = erk('Знаешь ли ты ответы'); out.kniga = erk('Читаешь ли ты книгу');
    setAppView('grammar'); openSentenceBuild();
    const ziehe = (typ, n) => { const c = {}; for (let k = 0; k < n; k++) { restartWordgroup(); const it = SB_ITEMS.find(i => sbItemId(i) === sbState.currentId); const u = sbUnterart(typ, it) + '/' + wgState.tense; c[u] = (c[u] || 0) + 1; } return c; };
    // Auswahl: Frage in allen Zeiten, nur feste Wendungen (die gibt es nur im Präsens und Singular)
    if (!wgState.sbAuswahl) toggleSbAuswahl(); wgState.sbSel = 'question:present,past,future';
    wgState.sbUnterAus = 'question.w,question.fall,question.janein'; setSbNumber('both'); out.fest = ziehe('question', 60);
    setSbNumber('pl'); out.festPl = ziehe('question', 30);
    // Einzeln: Modalsatz, nur уметь, Plural + Zukunft
    toggleSbAuswahl(); setWgType('modal'); wgState.sbUnterAus = 'modal.hotet,modal.moch,modal.dolzhen'; setSbNumber('pl'); setWgTense('future'); out.umet = ziehe('modal', 30);
    wgState.sbUnterAus = ''; setSbNumber('sg'); setWgTense('present');
    return out;
  });
  ok('Знаешь ли ты ответы: ответы Akkusativ Plural wegen знать', /ответы ← ответ: Akkusativ Plural – знать verlangt den Akkusativ/.test(r.otvety), r.otvety);
  ok('Читаешь ли ты книгу: книгу Akkusativ', /книгу ← книга: Akkusativ – читать/.test(r.kniga), r.kniga);
  ok('nur feste Wendungen, alle Zeiten: nur feste Wendungen im Präsens', Object.keys(r.fest).join() === 'fest/present', r.fest);
  ok('nur feste Wendungen, Plural: trotzdem nur feste Wendungen', Object.keys(r.festPl).join() === 'fest/present', r.festPl);
  ok('Modal nur уметь, Plural + Zukunft: nur уметь', Object.keys(r.umet).every(k => k.startsWith('umet/')), r.umet);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
