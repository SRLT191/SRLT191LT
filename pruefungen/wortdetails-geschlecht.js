const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Wortdetails (26.12.2026): bei Substantiven steht unter der Übersetzung das Geschlecht (über genderOf(); männlich/weiblich/
// sächlich/nur Plural). Bei Paar-Karten zählt das erste Wort, bei Mehrwort-Ausdrücken das Hauptwort (erstes Wort, das kein
// Adjektiv ist). Andere Wortarten und unsichere Wörter (zwei Geschlechter, Mehrzahlformen) zeigen keine Zeile.
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const zeige = ru => { const w = allVocabWords().find(x => x.ru === ru); if (!w) return '?'; openWordDetail(w);
      const g = document.getElementById('wd-gender'), de = document.getElementById('wd-de');
      const t = g && de.contains(g) ? g.textContent : ''; closeOverlay('overlay-worddetail'); return t; };
    const out = {};
    ['время', 'ночь', 'кофе', 'папа', 'учитель', 'деньги', 'человек / люди', 'время года', 'порыв ветра', 'лунный свет',
     'социализм в одной стране', 'коллега', 'судья', 'быстро', 'красивый', 'читать / прочитать', 'привет'].forEach(ru => out[ru] = zeige(ru));
    // zweimal öffnen: keine doppelte Zeile
    zeige('время'); const w = allVocabWords().find(x => x.ru === 'время'); openWordDetail(w);
    out.doppelt = document.querySelectorAll('#wd-gender').length; closeOverlay('overlay-worddetail');
    // alle Substantive: höchstens wenige ohne Angabe, nie ein Fehler
    let n = 0, leer = 0; for (const c of SUBSTANTIVE_THEMEN) for (const x of getAllWordsOfCat(c)) { n++; if (!wdGender(x)) leer++; }
    out.n = n; out.leer = leer;
    return out;
  });
  const soll = { 'время': 'sächlich', 'ночь': 'weiblich', 'кофе': 'männlich', 'папа': 'männlich', 'учитель': 'männlich', 'деньги': 'nur Plural',
    'человек / люди': 'männlich', 'время года': 'sächlich', 'порыв ветра': 'männlich', 'лунный свет': 'männlich', 'социализм в одной стране': 'männlich' };
  Object.entries(soll).forEach(([ru, g]) => ok(ru + ' → ' + g, r[ru] === g, r[ru]));
  ['коллега', 'судья'].forEach(ru => ok(ru + ': zwei Geschlechter → keine Zeile', r[ru] === '', r[ru]));
  ['быстро', 'красивый', 'читать / прочитать', 'привет'].forEach(ru => ok(ru + ': kein Substantiv → keine Zeile', r[ru] === '', r[ru]));
  ok('mehrmals geöffnet → genau eine Zeile', r.doppelt === 1, r.doppelt);
  ok('Substantive mit Geschlecht: ' + (r.n - r.leer) + ' von ' + r.n + ' (ohne Angabe höchstens 3 %)', r.leer <= r.n * 0.03, r.leer);
  ok('keine Seitenfehler', errs.length === 0, errs.join(' | '));
  await b.close();
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
