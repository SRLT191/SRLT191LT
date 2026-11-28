// Gesamtprüfung 27.11.: Infotexte der Hörwerkzeuge nennen den echten Knopf, fünf Beispielsätze verbessert,
// Städtenamen heben keine Satzstufe, Antippen in den A1/A2-Texten findet jede Wortform (Лена ≠ лён),
// „На рынке“ ohne Sie/du-Mischung, Geschlecht von щи, Нидерланды, Беларусь.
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
    const knopf = document.getElementById('hq-hc-btn').textContent.trim();
    const infos = ['hoertrainer', 'hearquiz', 'dictation'].map(t => (document.getElementById(t + '-info-panel') || {}).textContent || '');
    const karte = ru => Object.keys(vocab).flatMap(c => getAllWordsOfCat(c)).find(w => w.ru === ru);
    const satz = ru => { const w = karte(ru); const s = w && getWordSentence(w); return s ? s.ru + ' = ' + s.de : null; };
    const L = ['A1', 'A2', 'B1', 'B2', 'C1'], zuHoch = [];
    TEXTE.filter(t => t.lvl === 'A1' || t.lvl === 'A2').forEach(t => t.saetze.forEach((s, i) => { if (L.indexOf(sentenceLevel(s.ru, [])) > L.indexOf(t.lvl)) zuHoch.push(t.titel + ' ' + (i + 1)); }));
    const ohne = new Set();
    TEXTE.forEach(t => t.saetze.forEach(s => (s.ru.match(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g) || []).forEach(f => { if (/^[а-яё]/.test(f) && !readKarte(f)) ohne.add(f); })));
    const markt = TEXTE.find(t => t.titel === 'На рынке').saetze.find(s => /Как дела/.test(s.ru));
    return { knopf, infos: infos.map(t => [/Ändern/.test(t), t.includes('Kategorien wählen …')]),
      saetze: ['мегаполис', 'хвоя', 'плитка', 'децибел', 'мама', 'приятного аппетита', 'рад познакомиться'].map(satz),
      stufen: ['Я родился в Москве.', 'Теперь он живёт в Москве.', 'Мы хотим ехать в Берлин на поезде.', 'Зима в Москве холодная.', 'Мы недавно были в Москве.'].map(x => sentenceLevel(x, [])),
      zuHoch, ohne: [...ohne], lena: readKarte('Лена'), lene: readKarte('Лене'), len: (readKarte('льна') || {}).ru,
      formen: ['женат', 'принёс', 'гостиницей', 'никого', 'вряд', 'свидания'].map(f => (readKarte(f) || {}).ru),
      markt: markt && markt.ru + ' = ' + markt.de,
      geschlecht: ['щи', 'Нидерланды', 'Беларусь'].map(w => { const g = genderOf(w); return g ? g.g || g.gender : null; }) };
  });
  ok('Infotexte nennen den Knopf „' + r.knopf + '“, nirgends mehr „Ändern“', r.knopf === 'Kategorien wählen …' && r.infos.every(([alt, neu]) => !alt && neu), r.infos);
  ok('Beispielsätze: Großstadt ohne Doppelung, Fichte, Fliesen, ста децибел, deutscher Gedankenstrich', /Москва – мегаполис\. = Moskau ist eine Großstadt\./.test(r.saetze[0])
    && /Fichte/.test(r.saetze[1]) && /neue Fliesen/.test(r.saetze[2]) && /достигал ста децибел/.test(r.saetze[3]) && r.saetze.slice(4).every(s => s && !/=.*—/.test(s)), r.saetze);
  ok('Москва und Берлин heben keine Satzstufe mehr', r.stufen.every(l => l === 'A1' || l === 'A2') && r.stufen.slice(0, 4).every(l => l === 'A1'), r.stufen);
  ok('kein Satz eines A1/A2-Texts über der Stufe des Texts', !r.zuHoch.length, r.zuHoch);
  ok('Antippen: jede kleingeschriebene Wortform aller Texte hat eine Karte', !r.ohne.length, r.ohne);
  ok('Лена/Лене zeigen keine Karte (nicht лён), женат, принёс, гостиницей, никого, вряд, свидания finden ihre Karte', r.lena === null && r.lene === null
    && r.formen.join('|') === 'женатый|приносить / принести|отель / гостиница|никто|вряд ли|до свидания', r);
  ok('„На рынке“: Freundinnen duzen sich', r.markt === 'Мама говорит: «Привет! Как дела?» = Mama sagt: „Hallo! Wie geht’s?“', r.markt);
  ok('Geschlecht: щи und Нидерланды nur Plural, Беларусь weiblich', r.geschlecht.join() === 'pl,pl,f', r.geschlecht);
  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
