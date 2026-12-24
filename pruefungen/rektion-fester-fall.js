const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Rektion (24.12.): Verben mit Präposition, die nur einen Fall hat (к, от, из, над, перед, по, о), kommen erst mit „auch Präp. mit festem Fall“;
// 45 neue Verben aus dem Wortschatz bauen fehlerfreie Aufgaben
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const o = {};
    o.fest = RK_OPTIONS.filter(x => rkPraepFest(x.k)).map(x => x.k).sort().join(',');
    o.std = rektionState.mitFest;
    const pool = () => new Set(rektionPool('choose').map(t => rkVerbId(t.verb)));
    const a = pool(); o.ohne = ['готовиться', 'зависеть', 'смеяться', 'скучать', 'думать', 'ревновать'].filter(v => a.has(v));
    o.mitWahl = ['жаловаться', 'играть:в', 'бороться за', 'соглашаться'].filter(v => !a.has(v));
    rektionState.mitFest = true; const b2 = pool(); o.mit = ['готовиться', 'зависеть', 'смеяться', 'скучать', 'думать', 'ревновать'].filter(v => !b2.has(v)); rektionState.mitFest = false;
    const neu = ['разрешать', 'хотеться', 'наслаждаться', 'ожидать', 'дружить', 'злиться', 'хвалить', 'ошибаться', 'вкладывать', 'кататься', 'обсуждать', 'выступать', 'уставать'];
    o.fehlt = neu.filter(v => !RK_VERBS.some(x => x.v === v));
    const alle = rektionItems('form');
    o.schlecht = alle.filter(t => !t.answer || /undefined|null|—/.test(t.answer)).map(t => t.answer || rkVerbId(t.verb)).slice(0, 5);
    o.bsp = ['наслаждаться', 'дружить', 'злиться', 'уставать', 'ошибаться'].map(v => (alle.find(t => t.verb.v === v) || {}).answer);
    o.wortschatz = RK_VERBS.filter(x => !Object.values(vocab).some(d => (d.blocks || []).flat().some(w => w && w.ru && w.ru.split(/\s*\/\s*/).includes(x.v)))).map(x => x.v);
    return o;
  });
  ok('Präpositionen mit festem Fall: к, от, из, над, перед, по, о', r.fest === 'izGen,kDat,nadInstr,oPraep,otGen,peredInstr,poDat', r.fest);
  ok('Standard: Verben mit festem Fall ausgeblendet', r.std === false && !r.ohne.length, r.ohne);
  ok('Präpositionen mit Fallwahl bleiben', !r.mitWahl.length, r.mitWahl);
  ok('„auch Präp. mit festem Fall“ nimmt sie wieder auf', !r.mit.length, r.mit);
  ok('neue Verben eingetragen', !r.fehlt.length, r.fehlt);
  ok('alle Aufgaben fehlerfrei gebildet', !r.schlecht.length, r.schlecht);
  ok('Beispiele: наслаждаться погодой, дружить с соседом, злиться на брата, уставать от урока, ошибаться в человеке',
    /наслаждаться (погодой|жизнью|вечером)/.test(r.bsp[0]) && /^дружить с /.test(r.bsp[1]) && /^злиться на /.test(r.bsp[2]) && /^уставать от /.test(r.bsp[3]) && /^ошибаться в /.test(r.bsp[4]), r.bsp);
  ok('Wortschatz-Regel: neue Verben stehen im Wortschatz', !r.wortschatz.filter(v => ['разрешать', 'хотеться', 'обсуждать', 'ревновать', 'выступать'].includes(v)).length, r.wortschatz);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
