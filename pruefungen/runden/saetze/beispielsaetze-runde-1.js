// Beispielsätze Runde 1 (28.11., Gesamtprüfung 27.11. Punkte 2 und 4): 30 Redewendungen haben einen Satz,
// 20 A1-Wörter einen leichteren (vorher B1–C1). Jeder Satz enthält das Wort in der Grundform und die Kartenübersetzung
// und ist höchstens so schwer wie das Wort (моя фамилия: фамилия allein ist A2).
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 800) : '')); } };
const NEU = [["не за что", "«Спасибо!» – «Не за что.»", "„Danke!“ – „Keine Ursache.“"], ["без проблем", "«Ты можешь прийти завтра?» – «Без проблем!»", "„Kannst du morgen kommen?“ – „Kein Problem!“"], ["всё в порядке", "Не волнуйся, всё в порядке.", "Mach dir keine Sorgen, alles in Ordnung."], ["ничего страшного", "«Извините, я опоздал.» – «Ничего страшного.»", "„Entschuldigung, ich bin zu spät.“ – „Nicht schlimm.“"], ["с удовольствием", "«Пойдём в кино?» – «С удовольствием!»", "„Gehen wir ins Kino?“ – „Gern!“"], ["удачи", "«Завтра у меня экзамен.» – «Удачи!»", "„Morgen habe ich eine Prüfung.“ – „Viel Glück!“"], ["будьте здоровы", "«Апчхи!» – «Будьте здоровы!»", "„Hatschi!“ – „Gesundheit!“"], ["счастливого пути", "«Завтра мы едем на море.» – «Счастливого пути!»", "„Morgen fahren wir ans Meer.“ – „Gute Reise!“"], ["так себе", "«Как фильм?» – «Так себе.»", "„Wie war der Film?“ – „So lala.“"], ["с Новым годом", "С Новым годом, мама!", "Frohes neues Jahr, Mama!"], ["алло", "Алло! Кто это?", "Hallo? Wer ist da?"], ["меня зовут", "Меня зовут Иван, а как вас зовут?", "Ich heiße Iwan, und wie heißen Sie?"], ["давайте познакомимся", "Давайте познакомимся! Меня зовут Анна.", "Lassen Sie uns uns kennenlernen! Ich heiße Anna."], ["очень приятно", "«Это моя жена Анна.» – «Очень приятно!»", "„Das ist meine Frau Anna.“ – „Freut mich!“"], ["простите", "Простите, где здесь метро?", "Entschuldigung, wo ist hier die U-Bahn?"], ["к сожалению", "К сожалению, я не могу прийти.", "Leider kann ich nicht kommen."], ["очень жаль", "«Я не могу прийти на день рождения.» – «Очень жаль!»", "„Ich kann nicht zum Geburtstag kommen.“ – „Sehr schade!“"], ["всего хорошего", "До свидания и всего хорошего!", "Auf Wiedersehen und alles Gute!"], ["с праздником", "С праздником, дорогие коллеги!", "Frohes Fest, liebe Kollegen!"], ["будьте добры", "Будьте добры, дайте мне воды.", "Seien Sie so gut, geben Sie mir Wasser."], ["уважаемые пассажиры", "Уважаемые пассажиры, наш поезд стоит здесь десять минут.", "Sehr geehrte Fahrgäste, unser Zug hält hier zehn Minuten."], ["я говорю по-русски", "Я говорю по-русски, но не очень хорошо.", "Ich spreche Russisch, aber nicht sehr gut."], ["моя фамилия", "Моя фамилия – Петров.", "Mein Nachname ist Petrow."], ["рад вас видеть", "Здравствуйте, Ольга! Рад вас видеть.", "Guten Tag, Olga! Schön, Sie zu sehen."], ["как вы себя чувствуете", "Как вы себя чувствуете сегодня?", "Wie fühlen Sie sich heute?"], ["минуточку", "Минуточку, я сейчас посмотрю.", "Einen Moment, ich schaue gleich nach."], ["познакомьтесь", "Познакомьтесь, это мой брат.", "Darf ich vorstellen, das ist mein Bruder."], ["приходите в гости", "Мы живём рядом. Приходите в гости!", "Wir wohnen in der Nähe. Kommen Sie zu Besuch!"], ["дорогие друзья", "Дорогие друзья, спасибо, что вы пришли!", "Liebe Freunde, danke, dass ihr gekommen seid!"], ["как здоровье", "Бабушка, как здоровье?", "Oma, wie geht es gesundheitlich?"], ["доставка", "Доставка сегодня бесплатно.", "Die Lieferung ist heute kostenlos."], ["учёт", "Учёт – это моя работа.", "Die Bestandsführung ist meine Arbeit."], ["сотрудник", "Это наш новый сотрудник.", "Das ist unser neuer Mitarbeiter."], ["договор", "Вот ваш договор.", "Hier ist Ihr Vertrag."], ["бассейн", "В нашем доме есть бассейн.", "In unserem Haus gibt es einen Pool."], ["терапевт", "Терапевт работает до шести часов.", "Der Hausarzt arbeitet bis sechs Uhr."], ["тепло", "Я люблю тепло.", "Ich liebe die Wärme."], ["цель", "Какая у тебя цель?", "Was ist dein Ziel?"], ["язык", "Русский язык очень красивый.", "Die russische Sprache ist sehr schön."], ["часть", "Это часть моей работы.", "Das ist ein Teil meiner Arbeit."], ["правда", "Это правда.", "Das ist die Wahrheit."], ["рис", "На ужин у нас рыба и рис.", "Zum Abendessen gibt es Fisch und Reis."], ["картофель", "Я покупаю картофель.", "Ich kaufe Kartoffeln."], ["макароны", "Дети любят макароны.", "Kinder mögen Nudeln."], ["помидор", "Помидор красный.", "Die Tomate ist rot."], ["соль", "Где соль?", "Wo ist das Salz?"], ["кладовщик", "Мой брат – кладовщик.", "Mein Bruder ist Lagerist."], ["стоматолог", "Мой стоматолог очень хороший.", "Mein Zahnarzt ist sehr gut."], ["масло", "Масло на столе.", "Die Butter ist auf dem Tisch."], ["сахар", "Где сахар?", "Wo ist der Zucker?"]];
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.goto('file://' + path.resolve(__dirname, '..', '..', '..', 'index.html'));
  await page.waitForTimeout(300);
  const r = await page.evaluate(NEU => {
    const L = ['A1', 'A2', 'B1', 'B2', 'C1'], alle = Object.keys(vocab).flatMap(c => getAllWordsOfCat(c));
    const falsch = [], stufe = [], grund = [];
    for (const [w, ru, de] of NEU) {
      // 30.11.: простите und всего хорошего stehen auf Paar-Karten, die den Satz der ersten Hälfte zeigen – ihr bestätigter Satz bleibt in den Daten
      const paar = alle.find(x => x.ru.split(' / ').slice(1).includes(w));
      if (paar) { const o = SENTENCE_PAIRS.find(x => (x.targets || []).includes(w) && x.ru === ru && x.de === de); if (!o) falsch.push([w, 'Satz fehlt']); continue; }
      const k = alle.find(x => x.ru === w) || alle.find(x => x.ru.split(' / ')[0] === w), s = k && getWordSentence(k);
      if (!s || s.ru !== ru || s.de !== de) { falsch.push([w, s]); continue; }
      const erlaubt = w === 'моя фамилия' ? 'A2' : wordLevel(k);
      if (L.indexOf(sentenceLevel(s.ru, [w])) > L.indexOf(erlaubt)) stufe.push(w + ':' + sentenceLevel(s.ru, [w]));
      if (!s.ru.toLowerCase().includes(w.toLowerCase()) || !k.de.some(x => s.de.toLowerCase().includes(stripClarification(x).replace(/\?$/, '').toLowerCase()))) grund.push(w);
    }
    const sammel = ['ложь', 'специя', 'юрист', 'логистика', 'красный', 'президент', 'сметана', 'варенье'].map(w => { const s = getWordSentence(alle.find(x => x.ru === w)); return s && s.ru.toLowerCase().includes(w) ? '' : w; }).filter(Boolean);
    const ohne = alle.filter(k => !getWordSentence(k)).map(k => k.ru);
    const diktat = buildDictationPool().filter(p => NEU.some(([w, ru]) => p.ru === ru)).length;
    return { falsch, stufe, grund, sammel, ohne, diktat };
  }, NEU);
  ok('alle ' + NEU.length + ' Wörter zeigen den bestätigten Satz', !r.falsch.length, r.falsch);
  ok('Satz höchstens so schwer wie das Wort', !r.stufe.length, r.stufe);
  ok('Satz enthält das Wort in der Grundform und die Kartenübersetzung', !r.grund.length, r.grund);
  ok('Wörter aus den alten Sammelsätzen behalten ihren Satz', !r.sammel.length, r.sammel);
  ok('jede Karte hat einen Beispielsatz', !r.ohne.length, r.ohne);
  ok('neue Sätze stehen auch im Satzdiktat', r.diktat === NEU.length, r.diktat);
  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
