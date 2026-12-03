const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Listen im ⋯-Menü (3.12.): Rektion, Aspektpaare und Bewegungsverben haben keinen Reiter „Liste“ mehr,
// die Liste öffnet ein Eintrag im ⋯-Menü (wie bei Geschlecht, Kasus-Drill und ни-Wörtern); Rundeneinträge
// der Aspektpaare nur in der Übungsansicht
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  await p.evaluate(() => { setAppView('grammar'); showGrammarCategory('verb'); });
  const reiter = await p.evaluate(() => [...document.querySelectorAll('#overlay-rektion .gt-modes .mode-btn, #overlay-aspect .gt-modes .mode-btn, #overlay-motion .gt-modes .mode-btn')]
    .filter(x => /Liste/.test(x.textContent)).map(x => x.id));
  ok('kein Reiter „Liste“ mehr', reiter.length === 0, reiter);
  const menue = async (panel, text) => {
    await p.click('#' + panel + ' .gt-more-btn');
    const sichtbar = await p.evaluate(pa => [...document.querySelectorAll('#' + pa + ' .gt-more.open .gt-more-item')].filter(x => x.style.display !== 'none').map(x => x.textContent.trim()), panel);
    const it = p.locator('#' + panel + ' .gt-more-item', { hasText: text });
    if (text && await it.count()) await it.first().click(); else await p.keyboard.press('Escape');
    return sichtbar;
  };
  // Rektion: Fenster nach Fall
  await p.click('#gchip-rektion');
  const rk = await menue('overlay-rektion', 'Liste nach Fall');
  const rkOffen = await p.evaluate(() => ({ offen: document.getElementById('overlay-rektionlist').classList.contains('open'), n: document.querySelectorAll('#overlay-rektionlist .rkl-row').length, menue: !!document.querySelector('.gt-more.open') }));
  ok('Rektion: Menüeintrag „Liste nach Fall“', rk.includes('Liste nach Fall'), rk);
  ok('Rektion: öffnet das Listenfenster, Menü zu', rkOffen.offen && rkOffen.n > 20 && !rkOffen.menue, rkOffen);
  await p.evaluate(() => closeOverlay('overlay-rektionlist'));
  await p.evaluate(() => { setAppView('grammar'); showGrammarCategory('verb'); });
  // Aspektpaare: Ansicht Liste im Werkzeug, zurück über „Üben“
  await p.click('#gchip-aspect');
  const as = await menue('overlay-aspect', 'Liste der Aspektpaare');
  const asL = await p.evaluate(() => ({ mode: aspectState.mode, liste: document.getElementById('aspect-list').style.display !== 'none', n: document.getElementById('aspect-list').textContent.length,
    ueben: document.getElementById('aspect-practice').style.display === 'none', aktiv: [...document.querySelectorAll('#overlay-aspect .gt-modes .mode-btn.active')].map(x => x.id) }));
  ok('Aspekt: Menüeintrag in der Übungsansicht mit Runde', as.includes('Liste der Aspektpaare') && as.includes('Neue Runde'), as);
  ok('Aspekt: Liste sichtbar, kein Reiter aktiv', asL.mode === 'list' && asL.liste && asL.n > 200 && asL.ueben && !asL.aktiv.length, asL);
  const asListe = await menue('overlay-aspect', '');
  ok('Aspekt: in der Liste keine Rundeneinträge', !asListe.some(t => /Runde/.test(t)) && asListe.includes('Liste der Aspektpaare'), asListe);
  await p.click('#aspect-mode-practice');
  const zur = await p.evaluate(() => ({ mode: aspectState.mode, ueben: document.getElementById('aspect-practice').style.display !== 'none', liste: document.getElementById('aspect-list').style.display === 'none' }));
  ok('Aspekt: zurück mit „Üben“', zur.mode === 'practice' && zur.ueben && zur.liste, zur);
  const asSatz = await (async () => { await p.click('#aspect-mode-satz'); return menue('overlay-aspect', ''); })();
  ok('Aspekt: in „Im Satz“ kein „Neue Runde“ der Übungsansicht', !asSatz.some(t => /Runde/.test(t)), asSatz);
  // Bewegungsverben
  await p.evaluate(() => { setAppView('grammar'); showGrammarCategory('verb'); });
  await p.click('#gchip-motion');
  const mo = await menue('overlay-motion', 'Liste der Bewegungsverben');
  const moL = await p.evaluate(() => ({ mode: motionState.mode, liste: document.getElementById('motion-list-view').style.display !== 'none', n: document.getElementById('motion-list-view').textContent.length,
    aktiv: [...document.querySelectorAll('#overlay-motion .gt-modes .mode-btn.active')].map(x => x.id) }));
  ok('Bewegung: Menüeintrag', mo.includes('Liste der Bewegungsverben'), mo);
  ok('Bewegung: Liste sichtbar, kein Reiter aktiv', moL.mode === 'list' && moL.liste && moL.n > 200 && !moL.aktiv.length, moL);
  await p.click('#motion-mode-btn-pair');
  const moZ = await p.evaluate(() => ({ mode: motionState.mode, liste: document.getElementById('motion-list-view').style.display === 'none' }));
  ok('Bewegung: zurück mit „Partner“', moZ.mode === 'pair' && moZ.liste, moZ);
  // Hilfetexte nennen das Menü
  const hilfe = await p.evaluate(() => ['aspect-info-panel', 'motion-info-panel', 'rektion-info-panel'].map(id => { const e = document.getElementById(id); return e ? /⋯-Menü[^.]*Liste|Liste[^.]*⋯-Menü/.test(e.textContent) : 'fehlt ' + id; }));
  ok('Hilfetexte nennen die Liste im ⋯-Menü', hilfe.every(x => x === true), hilfe);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
