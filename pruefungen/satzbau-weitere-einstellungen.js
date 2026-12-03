const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau und Wortgruppen (3.12.): Antwort, Vorgabe, Hinweis, Vorlesen (Wortgruppen: Hilfe, Antwort, Vorlesen) stehen in
// einem eingeklappten Abschnitt „Weitere Einstellungen“; eingeklappt zeigt die Kopfzeile die aktuellen Werte;
// beim Öffnen des Werkzeugs zu; Satzart, Zahl, Zeit (Wortgruppen: Art, Zahl, Fall, Wörter) bleiben sichtbar
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  for (const breite of [1300, 390]) {
    const p = await b.newPage({ viewport: { width: breite, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
    const tag = breite < 500 ? ' (Handy)' : '';
    await p.evaluate(() => { setAppView('grammar'); openSentenceBuild(); });
    await p.evaluate(() => { const t = document.querySelector('#overlay-sentencebuild .gt-settings-toggle'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
    const sichtbar = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); }, sel);
    const zu = await p.evaluate(() => !document.getElementById('sb-weitere').open);
    ok('Satzbau: Weitere Einstellungen zu' + tag, zu);
    ok('Satzbau: Satzart und Zeit sichtbar, Antwort/Vorgabe/Hinweis/Vorlesen nicht' + tag,
      await sichtbar('#sb-type-sentence') && await sichtbar('#sb-tense-present') && !(await sichtbar('#sb-ansmode-type')) && !(await sichtbar('#sb-help-free')) && !(await sichtbar('#sb-hint-modes')) && !(await sichtbar('#sb-speak-toggle')));
    const kopf = await p.evaluate(() => document.querySelector('#sb-weitere .gt-weitere-sum').textContent);
    ok('Satzbau: Kopfzeile nennt die Werte' + tag, /Tippen/.test(kopf) && /Grundformen|Lücke|Nur Deutsch/.test(kopf) && /Hinweis: /.test(kopf) && /Vorlesen (an|aus)/.test(kopf), kopf);
    await p.evaluate(() => document.querySelector('#sb-weitere > summary').click());
    ok('Satzbau: aufgeklappt sind die Knöpfe bedienbar' + tag, await sichtbar('#sb-ansmode-click') && await sichtbar('#sb-speak-toggle'));
    await p.evaluate(() => document.querySelector('#sb-hint-modes [data-v="nie"]').click());
    await p.evaluate(() => document.querySelector('#sb-weitere > summary').click());
    const kopf2 = await p.evaluate(() => document.querySelector('#sb-weitere .gt-weitere-sum').textContent);
    ok('Satzbau: geänderter Hinweis steht in der Kopfzeile' + tag, /Hinweis: nie/.test(kopf2), kopf2);
    await p.evaluate(() => { document.getElementById('sb-weitere').open = true; openWordgroup(); openSentenceBuild(); });
    ok('Satzbau: beim Öffnen des Werkzeugs wieder zu' + tag, await p.evaluate(() => !document.getElementById('sb-weitere').open));
    // Wortgruppen
    await p.evaluate(() => openWordgroup());
    await p.evaluate(() => { const t = document.querySelector('#overlay-wordgroup .gt-settings-toggle'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); });
    ok('Wortgruppen: Art, Zahl, Fall, Wörter sichtbar; Hilfe, Antwort, Vorlesen eingeklappt' + tag,
      await sichtbar('#wg-type-adjnoun') && await sichtbar('#wg-num-btn-sg') && await sichtbar('#wg-diff-easy') && !(await sichtbar('#wg-hint-toggle')) && !(await sichtbar('#wg-ansmode-type')) && !(await sichtbar('#wg-speak-toggle')));
    const wkopf = await p.evaluate(() => document.querySelector('#wg-weitere .gt-weitere-sum').textContent);
    ok('Wortgruppen: Kopfzeile nennt die Werte' + tag, /Hilfe (an|aus)/.test(wkopf) && /Tippen|Bausteine/.test(wkopf) && /Vorlesen (an|aus)/.test(wkopf), wkopf);
    await p.evaluate(() => document.querySelector('#wg-weitere > summary').click());
    ok('Wortgruppen: aufgeklappt bedienbar' + tag, await sichtbar('#wg-ansmode-click'));
    // Handy: Kopfzeile passt in die Breite
    if (breite < 500) ok('Handy: Kopfzeile ragt nicht über den Rand', await p.evaluate(() => { const k = document.querySelector('#wg-weitere > summary').getBoundingClientRect(); return k.right <= window.innerWidth + 1; }));
    await p.close();
  }
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
