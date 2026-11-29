// Gesamtprüfung 28.11.: пуля nur „Kugel“, глина „Ton; Lehm“, ссориться „sich streiten“, „vollendet“ statt „perfektiv“,
// бороться ist Stammwechsel statt Sonderfall, время mit einheitlicher Bezeichnung, дети bewusst nicht im Werkzeug Geschlecht,
// fünf Beispielsätze (перец, уровень, хотеть, хочется, ссориться) zeigen die Kartenbedeutung,
// Infotexte nennen die eingestellte Rundengröße statt fest 15, Hörtrainer erklärt Taste N, „Старая крепость“ ohne Widerspruch.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html'));
  await page.waitForTimeout(300);
  const r = await page.evaluate(() => {
    const karte = ru => Object.keys(vocab).flatMap(c => getAllWordsOfCat(c)).find(w => w.ru === ru);
    const de = ru => (karte(ru) || {}).de;
    const alleDe = Object.keys(vocab).flatMap(c => getAllWordsOfCat(c)).flatMap(w => w.de);
    const konj = JSON.stringify(conjugationData);
    const info = id => (document.getElementById(id) || {}).textContent || '';
    const krepost = TEXTE.find(t => t.titel === 'Старая крепость').saetze.map(s => s.ru).join(' ');
    return {
      pulja: de('пуля'), glina: de('глина'), ssora: de('ссориться'), pojti: de('идти / пойти'), pojechat: de('ехать / поехать'),
      perfektiv: alleDe.filter(t => /perfektiv/.test(t)).length + (konj.match(/perfektiv/g) || []).length,
      vollendet: [conjugationData['сказать'].nonPastLabel, conjugationData['стать'].nonPastLabel, conjugationData['пойти'].nonPastLabel],
      borotsja: verbClassKey('бороться'), sonder: Object.keys(conjugationData).filter(k => verbClassKey(k) === 'sonder'),
      vremja: nounDeclensionData['время'].typeLabel, deti: genderOf('дети'),
      runde15: ['gender-info-panel', 'case-info-panel', 'transform-info-panel'].map(id => /Eine Runde hat 15/.test(info(id)) || !/Rundengröße/.test(info(id))),
      tasteN: /N Nochmal/.test(info('hoertrainer-info-panel')),
      saetze: ['перец', 'уровень', 'хотеть', 'хочется', 'ссориться'].map(ru => { const w = karte(ru); const x = w && getWordSentence(w); return x ? [x.ru, x.de, sentenceLevel(x.ru, [ru]), wordLevel(w)] : null; }),
      krepost: [/только камни/.test(krepost), /в старом доме князя/.test(krepost), /в старом доме рядом с собором/.test(krepost)],
    };
  });
  ok('пуля heißt nur „Kugel“', JSON.stringify(r.pulja) === '["Kugel"]', r.pulja);
  ok('глина heißt „Ton; Lehm“ (wie глиняный = Ton-)', JSON.stringify(r.glina) === '["Ton","Lehm"]', r.glina);
  ok('ссориться heißt „sich streiten“ wie in der Konjugationstabelle', r.ssora && r.ssora[0] === 'sich streiten', r.ssora);
  ok('Karten mit vollendetem Partner sagen „(vollendet)“', r.pojti[1] === 'gehen (vollendet)' && r.pojechat[1] === 'fahren (vollendet)', [r.pojti, r.pojechat]);
  ok('kein „perfektiv“ mehr in Karten und Konjugation', r.perfektiv === 0, r.perfektiv);
  ok('Konjugieren: „Futur (vollendet)“ bei сказать, стать, пойти', r.vollendet.every(x => x === 'Futur (vollendet)'), r.vollendet);
  ok('бороться ist Stammwechsel (k1s), kein Sonderfall', r.borotsja === 'k1s', r.borotsja);
  ok('Sonderfälle nur echte Unregelmäßige', !r.sonder.includes('бороться') && r.sonder.length === 10, r.sonder);
  ok('время: „Sonderfall · Neutrum · auf -мя“', r.vremja === 'Sonderfall · Neutrum · auf -мя', r.vremja);
  ok('дети bewusst nicht im Werkzeug Geschlecht', r.deti === null, r.deti);
  ok('Infotexte Geschlecht, Kasus-Drill, Umformen: Rundengröße statt fest 15', r.runde15.every(x => !x), r.runde15);
  ok('Hörtrainer erklärt Taste N', r.tasteN);
  ok('„Старая крепость“: Museum nicht mehr im zerstörten Fürstenhaus', r.krepost[0] && !r.krepost[1] && r.krepost[2], r.krepost);
  const L = x => ['A1', 'A2', 'B1', 'B2', 'C1'].indexOf(x);
  const soll = { 'перец': ['Дай мне, пожалуйста, соль и перец.', 'Gib mir bitte Salz und Pfeffer.'], 'уровень': ['Какой у тебя уровень русского языка?', 'Auf welchem Niveau ist dein Russisch?'],
    'хотеть': ['Он хочет новую машину.', 'Er will ein neues Auto.'], 'хочется': ['Мне хочется спать.', 'Ich möchte gern schlafen.'], 'ссориться': ['Не надо ссориться, лучше мириться.', 'Man soll sich nicht streiten, sondern sich lieber versöhnen.'] };
  Object.keys(soll).forEach((ru, i) => { const x = r.saetze[i];
    ok('Beispielsatz ' + ru + ': bestätigter Wortlaut, nicht schwerer als das Wort', x && x[0] === soll[ru][0] && x[1] === soll[ru][1] && (ru === 'ссориться' || L(x[2]) <= L(x[3])), x); });   // ссориться: nur der deutsche Satz neu
  ok('keine JS-Fehler', fehlerJs.length === 0, fehlerJs);
  await browser.close();
  console.log(`${n - fehler} von ${n} bestanden`);
  process.exit(fehler ? 1 : 0);
})();
