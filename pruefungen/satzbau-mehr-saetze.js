const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (23.12.): +6 Rede, +4 Fragewort mit Fall, хотеть/уметь mit Zeiten, +1 уметь, +1 нужна, Plural bei нет + Genitiv;
// neue Sätze stehen nach den Ort-Sätzen, damit deren IDs (Lernstand) gleich bleiben
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const ru = i => typeof i.ru === 'object' ? i.ru.present : i.ru;
    const find = s => SB_ITEMS.find(i => ru(i) === s);
    const z = (t, u) => SB_ITEMS.filter(i => i.type === t && sbUnterart(t, i) === u).length;
    const o = {};
    o.anz = ['rede.chto', 'rede.frage', 'rede.li', 'rede.chtoby', 'question.fall', 'modal.umet', 'dative.nuzhen'].map(k => z(...k.split('.')));
    o.ersterOrt = SB_ITEMS.findIndex(i => i.type === 'place');
    o.ortIds = SB_ITEMS.filter(i => i.type === 'place').slice(0, 2).map(sbItemId);
    o.neuNachOrt = ['Он спросил, есть ли у меня время', 'О ком ты думаешь', 'Ему нужна новая машина', 'Мы умеем говорить по-русски'].every(s => SB_ITEMS.indexOf(find(s)) > o.ersterOrt);
    o.hotet = SB_ITEMS.filter(i => i.type === 'modal' && sbUnterart('modal', i) === 'hotet' && !sbZeitOk(i, 'past')).map(ru);
    o.umet = SB_ITEMS.filter(i => i.type === 'modal' && sbUnterart('modal', i) === 'umet' && !(sbZeitOk(i, 'past') && sbZeitOk(i, 'future'))).map(ru);
    o.netPl = SB_ITEMS.filter(i => i.type === 'negation' && sbUnterart('negation', i) === 'net' && i.ruPl).map(i => i.ruPl.past);
    o.hochAlt = (find('Я хочу спать').altZeit || {}).past;
    o.fallUnter = ['О ком ты думаешь', 'У кого есть ручка', 'С чем ты пьёшь чай', 'Кому вы помогаете'].map(s => sbUnterart('question', find(s)));
    return o;
  });
  ok('Rede je 5, Fragewort mit Fall 9, уметь 6, нужен + Sache 6', r.anz.join() === '5,5,5,5,9,6,6', r.anz);
  ok('Ort-Sätze behalten ihre IDs (place#282 …)', r.ortIds[0] === 'place#282' && r.neuNachOrt, r);
  ok('хотеть: alle mit Vergangenheit', !r.hotet.length, r.hotet);
  ok('уметь: alle mit Vergangenheit und Zukunft', !r.umet.length, r.umet);
  ok('нет + Genitiv Plural: 6 Sätze, z. B. не было музеев', r.netPl.length === 6 && r.netPl.includes('Здесь не было музеев'), r.netPl);
  ok('Я хотела спать als weibliche Form', (r.hochAlt || []).includes('Я хотела спать'), r.hochAlt);
  ok('neue Fragen mit Präposition: Fragewort mit Fall', r.fallUnter.every(u => u === 'fall'), r.fallUnter);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
