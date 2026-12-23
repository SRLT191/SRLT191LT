// Satzbau-Runde 4.12. (bestätigt): 51 neue Sätze – Indirekte Rede +10, Nebensatz +23 (neu потому что, который), Frage +9,
// Dativ-Satz +6 (neu нельзя), Modalsatz уметь +3 – und die Pluralform „в больших городах“. Jeder Satz steht mit Übersetzung,
// Unterart, Hinweis bei Rede/Nebensatz, der Baukasten liefert den Satz als Lösung; Dativ-Sätze haben Vergangenheit und Zukunft.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 800) : '')); } };
const NEU = [
  ['rede', 'chto', 'Она сказала, что не придёт', 'Sie sagte, dass sie nicht kommt.'], ['rede', 'chto', 'Друг написал, что живёт в Москве', 'Der Freund schrieb, dass er in Moskau wohnt.'],
  ['rede', 'frage', 'Я спросил, почему она плачет', 'Ich fragte, warum sie weint.'], ['rede', 'frage', 'Он спросил, сколько стоит билет', 'Er fragte, wie viel die Fahrkarte kostet.'],
  ['rede', 'li', 'Он спросил, знаю ли я его брата', 'Er fragte, ob ich seinen Bruder kenne.'], ['rede', 'li', 'Мама спросила, сделал ли я уроки', 'Mama fragte, ob ich die Hausaufgaben gemacht habe.'],
  ['rede', 'li', 'Она спросила, придём ли мы завтра', 'Sie fragte, ob wir morgen kommen.'], ['rede', 'chtoby', 'Учитель сказал, чтобы мы открыли книги', 'Der Lehrer sagte, wir sollen die Bücher öffnen.'],
  ['rede', 'chtoby', 'Я попросил, чтобы он позвонил мне', 'Ich bat ihn, mich anzurufen.'], ['rede', 'chtoby', 'Она попросила, чтобы я закрыл окно', 'Sie bat mich, das Fenster zu schließen.'],
  ['nebensatz', 'kogda', 'Когда идёт дождь, я сижу дома', 'Wenn es regnet, bleibe ich zu Hause.'], ['nebensatz', 'kogda', 'Когда она пришла, мы обедали', 'Als sie kam, aßen wir zu Mittag.'],
  ['nebensatz', 'kogda', 'Позвони мне, когда будешь дома', 'Ruf mich an, wenn du zu Hause bist.'], ['nebensatz', 'hotya', 'Хотя он молодой, он много знает', 'Obwohl er jung ist, weiß er viel.'],
  ['nebensatz', 'hotya', 'Хотя у меня мало времени, я тебе помогу', 'Obwohl ich wenig Zeit habe, helfe ich dir.'], ['nebensatz', 'hotya', 'Я пошёл на работу, хотя был болен', 'Ich ging zur Arbeit, obwohl ich krank war.'],
  ['nebensatz', 'li', 'Я не помню, закрыл ли я дверь', 'Ich weiß nicht mehr, ob ich die Tür zugemacht habe.'], ['nebensatz', 'li', 'Скажи, нравится ли тебе этот фильм', 'Sag, ob dir dieser Film gefällt.'],
  ['nebensatz', 'li', 'Мы не знаем, будет ли завтра урок', 'Wir wissen nicht, ob morgen Unterricht ist.'], ['nebensatz', 'chtoby', 'Я пришёл, чтобы помочь тебе', 'Ich bin gekommen, um dir zu helfen.'],
  ['nebensatz', 'chtoby', 'Говори громче, чтобы все слышали', 'Sprich lauter, damit alle es hören.'], ['nebensatz', 'esli', 'Если хочешь, приходи к нам', 'Wenn du willst, komm zu uns.'],
  ['nebensatz', 'esli', 'Если бы я знал, я бы сказал тебе', 'Wenn ich es gewusst hätte, hätte ich es dir gesagt.'],
  ['nebensatz', 'potomu', 'Я не пришёл, потому что был болен', 'Ich bin nicht gekommen, weil ich krank war.'], ['nebensatz', 'potomu', 'Она учит русский, потому что хочет жить в Москве', 'Sie lernt Russisch, weil sie in Moskau leben will.'],
  ['nebensatz', 'potomu', 'Мы сидим дома, потому что идёт дождь', 'Wir bleiben zu Hause, weil es regnet.'], ['nebensatz', 'potomu', 'Я рано лёг, потому что устал', 'Ich ging früh ins Bett, weil ich müde war.'],
  ['nebensatz', 'potomu', 'Он опоздал, потому что автобус не пришёл', 'Er kam zu spät, weil der Bus nicht kam.'], ['nebensatz', 'kotory', 'Это мой друг, который живёт в Москве', 'Das ist mein Freund, der in Moskau wohnt.'],
  ['nebensatz', 'kotory', 'Я читаю книгу, которую ты мне дал', 'Ich lese das Buch, das du mir gegeben hast.'], ['nebensatz', 'kotory', 'Я знаю девушку, которая работает здесь', 'Ich kenne die junge Frau, die hier arbeitet.'],
  ['nebensatz', 'kotory', 'Это дом, в котором я жил', 'Das ist das Haus, in dem ich gewohnt habe.'], ['nebensatz', 'kotory', 'Люди, которые живут здесь, очень добрые', 'Die Leute, die hier wohnen, sind sehr nett.'],
  ['question', 'janein', 'Вы говорите по-русски', 'Sprechen Sie Russisch?'], ['question', 'janein', 'У тебя есть время', 'Hast du Zeit?'], ['question', 'janein', 'Ты в Москве', 'Bist du in Moskau?'],
  ['question', 'fall', 'Кого ты ждёшь', 'Auf wen wartest du?'], ['question', 'fall', 'Чем ты занимаешься', 'Was machst du so?'], ['question', 'fest', 'Как дела', 'Wie geht\'s?'],
  ['question', 'fest', 'Что случилось', 'Was ist passiert?'], ['question', 'fest', 'Сколько тебе лет', 'Wie alt bist du?'], ['question', 'fest', 'Как пройти к вокзалу', 'Wie komme ich zum Bahnhof?'],
  ['dative', 'nuzhen', 'Мне нужны деньги', 'Ich brauche Geld.'], ['dative', 'nuzhen', 'Нам нужен билет', 'Wir brauchen eine Fahrkarte.'], ['dative', 'nravitsya', 'Тебе нравится эта песня', 'Dir gefällt dieses Lied.'],
  ['dative', 'nravitsya', 'Детям нравится зима', 'Den Kindern gefällt der Winter.'], ['dative', 'modal', 'Тебе нельзя пить кофе', 'Du darfst keinen Kaffee trinken.'], ['dative', 'modal', 'Нам надо купить продукты', 'Wir müssen Lebensmittel kaufen.'],
  ['modal', 'umet', 'Мои дети умеют читать', 'Meine Kinder können lesen.'], ['modal', 'umet', 'Ты умеешь водить машину', 'Du kannst Auto fahren.'], ['modal', 'umet', 'Я не умею петь', 'Ich kann nicht singen.'],
];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html'));
  await page.waitForTimeout(300);
  const r = await page.evaluate(NEU => {
    setAppView('grammar'); openSentenceBuild(); wgState.sbAuswahl = false; wgState.sbNumber = 'sg';
    const ru = i => typeof i.ru === 'object' ? i.ru.present : i.ru, de = i => typeof i.de === 'object' ? i.de.present : i.de;
    const norm = s => s.toLowerCase().replace(/[.,!?]/g, '').replace(/\s+/g, ' ').trim();
    const out = { fehlt: [], unterart: [], hinweis: [], loesung: [], zeiten: [] };
    for (const [t, u, r1, d1] of NEU) {
      const i = SB_ITEMS.find(x => x.type === t && ru(x) === r1);
      if (!i || de(i) !== d1) { out.fehlt.push(r1); continue; }
      if (sbUnterart(t, i) !== u) out.unterart.push(r1 + ' → ' + sbUnterart(t, i));
      if ((t === 'rede' || t === 'nebensatz') && !(i.fest && i.hint)) out.hinweis.push(r1);
      wgState.type = t; wgState.tense = 'present';
      const B = WG_BUILDERS[t] || WG_BUILDERS.fixed, a = B(i);
      if (norm(a.answer) !== norm(r1)) out.loesung.push(r1 + ' | ' + a.answer);
      if (t === 'dative') ['past', 'future'].forEach(z => { wgState.tense = z; const b = (WG_BUILDERS[t] || WG_BUILDERS.fixed)(i); if (!b || norm(b.answer) === norm(r1)) out.zeiten.push(r1 + ':' + z); });
    }
    const pl = SB_ITEMS.find(x => (typeof x.ruPl === 'object' ? x.ruPl.present : x.ruPl) === 'Они хотят жить в больших городах');   // 23.12.: mit Vergangenheit
    out.plural = !!pl && (pl.dePl.present || pl.dePl) === 'Sie wollen in großen Städten wohnen.';
    out.anzahl = SB_ITEMS.length;
    out.typen = ['rede', 'nebensatz', 'question', 'dative', 'modal'].map(t => SB_ITEMS.filter(x => x.type === t).length).join();
    return out;
  }, NEU);
  ok('alle ' + NEU.length + ' Sätze mit bestätigter Übersetzung', !r.fehlt.length, r.fehlt);
  ok('Unterart stimmt', !r.unterart.length, r.unterart);
  ok('Rede und Nebensatz: feste Wortstellung mit Hinweis', !r.hinweis.length, r.hinweis);
  ok('Baukasten liefert den Satz als Lösung', !r.loesung.length, r.loesung);
  ok('Dativ-Sätze mit Vergangenheit und Zukunft', !r.zeiten.length, r.zeiten);
  ok('Pluralform „в больших городах“', r.plural);
  // 22.12.: „Ты был в Москве“ ist jetzt die Vergangenheit von „Ты в Москве“; Frage +2 Ja/Nein-Sätze
  ok('mindestens 289 Sätze (später kommen weitere dazu); Rede 20, Nebensatz 35, Frage 35, Dativ 27, Modal 24 (23.12.: +12)', r.anzahl >= 289 && r.typen === '20,35,35,27,24', [r.anzahl, r.typen]);
  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
