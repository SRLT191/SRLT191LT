const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Pronomen-Deklination (29.11.): bei Pronomen mit Geschlecht führen Gewusst/Nicht gewusst und das zweite „Prüfen“
// erst zum nächsten Geschlecht (m → f → n → Pl), nach Pl zum nächsten Pronomen ab m;
// „Nächstes Pronomen“ springt gleich weiter und beginnt bei m; Pronomen ohne Geschlecht gehen direkt weiter
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i || '']);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const stand = () => p.evaluate(() => document.getElementById('pronoun-select').value + ':' + pronounGender
    + (document.getElementById('pronoun-gender-' + pronounGender).classList.contains('active') ? '' : '(Knopf falsch)'));
  const gewusst = async ja => { await p.evaluate(() => revealPronounTable());
    await p.click('#overlay-pronoun .gt-table-rate ' + (ja ? '.gt-rate-yes' : '.gt-rate-no')); };
  await p.evaluate(() => { setAppView('grammar'); openPronoun(); const s = document.getElementById('pronoun-select'); s.value = 'мой'; setPronounGender('masc'); });
  const folge = [await stand()]; let titel = '';
  for (let i = 0; i < 4; i++) { await gewusst(i !== 1); folge.push(await stand()); if (!i) titel = await p.evaluate(() => document.getElementById('pronoun-de-hint').textContent); }
  const nach = await p.evaluate(() => { const o = [...document.getElementById('pronoun-select').options].map(x => x.value); return o[(o.indexOf('мой') + 1) % o.length]; });
  ok('Gewusst/Nicht gewusst: мой m → f → n → Pl, dann nächstes Pronomen ab m',
    folge.join(' ') === ['мой:masc', 'мой:fem', 'мой:neut', 'мой:plural', nach + ':masc'].join(' '), folge.join(' '));
  ok('Tabelle zeigt das neue Geschlecht (мой → weiblich)', /мой.*weiblich/.test(titel), titel);
  // zweites „Prüfen“ nach vollständig richtiger Tabelle
  const pruefen = await p.evaluate(() => {
    const s = document.getElementById('pronoun-select'); s.value = 'этот'; setPronounGender('neut');
    document.querySelectorAll('#pronoun-grid .conj-input').forEach(i => { i.value = i.dataset.answer.replace(/\s*\([^)]*\)/, ''); });
    checkPronounTable(); const hinweis = document.getElementById('pronoun-result').textContent;
    checkPronounTable(); return [hinweis, s.value + ':' + pronounGender];
  });
  ok('Zweites „Prüfen“ (alles richtig): этот n → Pl, Hinweis nennt das Geschlecht', /nächste Geschlecht/.test(pruefen[0]) && pruefen[1] === 'этот:plural', JSON.stringify(pruefen));
  const plHinweis = await p.evaluate(() => {
    document.querySelectorAll('#pronoun-grid .conj-input').forEach(i => { i.value = i.dataset.answer.replace(/\s*\([^)]*\)/, ''); });
    checkPronounTable(); return document.getElementById('pronoun-result').textContent;
  });
  ok('Bei Pl nennt der Hinweis das nächste Pronomen', /nächste Pronomen/.test(plHinweis), plHinweis);
  // Knopf „Nächstes Pronomen“
  await p.evaluate(() => { document.getElementById('pronoun-select').value = 'наш'; setPronounGender('fem'); });
  await p.click('#overlay-pronoun button:has-text("Nächstes Pronomen")');
  const knopf = await stand(), nachNasch = await p.evaluate(() => { const o = [...document.getElementById('pronoun-select').options].map(x => x.value); return o[(o.indexOf('наш') + 1) % o.length]; });
  ok('„Nächstes Pronomen“ springt aus f gleich zum nächsten Pronomen ab m', knopf === nachNasch + ':masc', knopf);
  // Pronomen ohne Geschlecht
  const ohne = await p.evaluate(() => { const s = document.getElementById('pronoun-select'); s.value = 'я'; setPronounGender('masc'); pronounWeiter(); return s.value; });
  ok('Pronomen ohne Geschlecht: weiter = nächstes Pronomen', ohne !== 'я', ohne);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
