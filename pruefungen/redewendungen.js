const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Begrüßungen & Redewendungen (22.11.): Kategorie umbenannt (alter Name wird übernommen), 3 × 10 Redewendungen
// hinten angehängt, всего доброго nach dem Lexikalischen Minimum auf A2;
// 30.11.: простите und всего хорошего stehen auf zusammengelegten Karten (gefunden über ihre Hälften)
const { chromium } = require('playwright');
const NEU = [
  ['не за что', 'A1'], ['без проблем', 'A1'], ['всё в порядке', 'A2'], ['ничего страшного', 'A2'],
  ['с удовольствием', 'A2'], ['удачи', 'A2'], ['будьте здоровы', 'A2'], ['счастливого пути', 'A2'],
  ['так себе', 'A2'], ['с Новым годом', 'A2'],
  // zweite Runde (22.11. mittags): FIPI A1, dann Lexikalisches Minimum A2 (Этикет)
  ['алло', 'A1'], ['меня зовут', 'A1'], ['давайте познакомимся', 'A1'], ['очень приятно', 'A2'],
  ['простите', 'A2'], ['к сожалению', 'A2'], ['очень жаль', 'A2'], ['всего хорошего', 'A2'],
  ['с праздником', 'A2'], ['будьте добры', 'A2'],
  // dritte Runde (22.11. nachmittags): FIPI A1, dann Lexikalisches Minimum A2 (Этикет)
  ['уважаемые пассажиры', 'A1'], ['я говорю по-русски', 'A1'], ['моя фамилия', 'A1'], ['рад вас видеть', 'A2'],
  ['как вы себя чувствуете', 'A2'], ['минуточку', 'A2'], ['познакомьтесь', 'A2'], ['приходите в гости', 'A2'],
  ['дорогие друзья', 'A2'], ['как здоровье', 'A2'],
];
const CAT = 'Begrüßungen & Redewendungen';
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i || '']);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(([CAT, NEU]) => {
    const ws = getAllWordsOfCat(CAT);
    // seit 29.11.2026 (#234) nach Stufe sortiert: die neuen Wörter stehen in der Kategorie, nicht mehr zwingend hinten
    const hinten = NEU.map(x => x[0]).filter(ru => ws.some(w => w.ru.split(' / ').includes(ru)));
    const stufen = NEU.map(([ru]) => WORD_LEVEL.get(ru)); // Stufe des Einzelworts (Karte mit zwei Wörtern nimmt das leichtere)
    const doppelt = NEU.filter(([ru]) => allVocabWords().filter(w => w.ru.split(' / ').includes(ru)).length !== 1).map(x => x[0]);
    return { gibt: !!vocab[CAT], alt: !!vocab['Begrüßungen'], n: ws.length, hinten, stufen,
      vd: wordLevel(ws.find(w => w.ru.split(' / ').includes('всего доброго'))), gb: wordLevel(ws.find(w => w.ru === 'с днём рождения')), mig: migrateCatName('Begrüßungen'), doppelt,
      gender: GENDER_SKIP_CATS.has(CAT) };
  }, [CAT, NEU]).catch(e => ({ fehler: e.message }));
  ok('Kategorie heißt „' + CAT + '“, alter Name weg', r.gibt && !r.alt, JSON.stringify(r).slice(0, 200));
  ok('50 Karten (30.11.: всего доброго / всего хорошего und извините / простите zusammengelegt; +сколько стоит, +который час / сколько времени)', r.n === 50, r.n);
  ok('30 Redewendungen in der Kategorie', JSON.stringify(r.hinten) === JSON.stringify(NEU.map(x => x[0])), (r.hinten || []).join(', '));
  ok('Stufen wie bestätigt', JSON.stringify(r.stufen) === JSON.stringify(NEU.map(x => x[1])), (r.stufen || []).join(' '));
  ok('всего доброго auf A2 (Lexikalisches Minimum)', r.vd === 'A2', r.vd);
  ok('с днём рождения auf A2 (Lexikalisches Minimum)', r.gb === 'A2', r.gb);
  ok('Jede Redewendung genau einmal im Wortschatz', r.doppelt && r.doppelt.length === 0, (r.doppelt || []).join(', '));
  ok('Alter Name wird übernommen', r.mig === CAT, r.mig);
  ok('Nicht im Werkzeug Geschlecht', r.gender);

  // gespeicherte Auswahl und Favoriten mit altem Namen
  const p2 = await b.newPage(); p2.on('pageerror', e => errs.push(e.message));
  await p2.goto('file://' + APP_PATH); await p2.waitForTimeout(300);
  await p2.evaluate(() => {
    localStorage.setItem(SELECTION_KEY, JSON.stringify({ activeMain: 'Begrüßungen', selectedCats: ['Begrüßungen'], blocks: {} }));
    localStorage.setItem('vokabeltrainer-favorite-cats', JSON.stringify(['Begrüßungen']));
  });
  await p2.reload(); await p2.waitForTimeout(500);
  const m = await p2.evaluate(CAT => ({ sel: selectedCats.has(CAT), fav: favoriteCats.has(CAT), main: activeMain }), CAT);
  ok('Auswahl und Favorit mit altem Namen kommen an', m.sel && m.fav && m.main === CAT, JSON.stringify(m));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
