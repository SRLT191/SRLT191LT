const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Unterarten (4.12.): Satzarten mit mehreren Mustern haben in den Einstellungen die Zeile „Unterarten“;
// ausgeschaltete Unterarten kommen nicht mehr dran, die letzte bleibt an, Speicher, Auswahl mit mehreren Satzarten, Kurzfassung
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    // Zuordnung: jeder Satz einer Satzart mit Unterarten hat eine Unterart, Anzahlen wie bestätigt
    const c = {}, ohne = [];
    SB_ITEMS.forEach(i => { if (!SB_UNTERARTEN[i.type]) return; const u = sbUnterart(i.type, i); if (!u) ohne.push(sbItemId(i)); c[i.type + '.' + u] = (c[i.type + '.' + u] || 0) + 1; });
    out.ohne = ohne; out.c = c;
    setAppView('grammar'); openSentenceBuild();
    if (wgState.sbAuswahl) toggleSbAuswahl();
    setWgType('sentence'); out.zeileOhne = document.getElementById('sb-unter-row').style.display === 'none';
    setWgType('dative');
    out.zeile = document.getElementById('sb-unter-row').style.display !== 'none';
    out.knoepfe = [...document.querySelectorAll('#sb-unter-switcher .mode-btn')].map(x => x.textContent);
    out.alleAn = [...document.querySelectorAll('#sb-unter-switcher .mode-btn')].every(x => x.classList.contains('active'));
    document.getElementById('sb-unter-dative-zustand').click();
    out.aus = !document.getElementById('sb-unter-dative-zustand').classList.contains('active') && wgState.sbUnterAus === 'dative.zustand';
    out.sum = document.querySelector('#overlay-sentencebuild .gt-settings-sum').textContent;
    const arten = new Set();
    for (let k = 0; k < 40; k++) { restartWordgroup(); const it = SB_ITEMS.find(i => sbItemId(i) === sbState.currentId); arten.add(sbUnterart('dative', it)); }
    out.gezogen = [...arten];
    // die letzte bleibt an
    ['nravitsya', 'modal', 'nuzhen'].forEach(u => document.getElementById('sb-unter-dative-' + u).click());
    out.letzte = document.getElementById('sb-unter-dative-nuzhen').classList.contains('active') && sbUnterAusListe().length === 3;
    saveToolSettings(); out.gespeichert = JSON.parse(localStorage.getItem('vokabeltrainer-tool-settings') || '{}').sbUnterAus;
    // wieder an
    ['zustand', 'nravitsya', 'modal'].forEach(u => document.getElementById('sb-unter-dative-' + u).click());
    out.wiederAn = wgState.sbUnterAus === '';
    // Auswahl mit zwei Satzarten: beide Gruppen mit Kennzeichen
    toggleSbAuswahl(); sbTypeClick('imperative');
    out.gruppen = [...document.querySelectorAll('#sb-unter-switcher .sb-unter-typ')].map(x => x.textContent);
    document.getElementById('sb-unter-imperative-verbot').click();
    const imp = new Set();
    for (let k = 0; k < 40; k++) { restartWordgroup(); const it = SB_ITEMS.find(i => sbItemId(i) === sbState.currentId); if (it.type === 'imperative') imp.add(sbUnterart('imperative', it)); }
    out.imp = [...imp];
    document.getElementById('sb-unter-imperative-verbot').click();
    toggleSbAuswahl();
    return out;
  });
  // Stand 4.12. (zweite Runde: mehr Sätze, neue Unterarten потому что, который, Indirekte Rede)
  const soll = { 'negation.besitz': 24, 'negation.ne': 8, 'negation.net': 8, 'negation.ni': 8, 'dative.nravitsya': 6, 'dative.zustand': 9, 'dative.modal': 6, 'dative.nuzhen': 6,
    'question.w': 13, 'question.fall': 9, 'question.janein': 7, 'question.fest': 6, 'modal.hotet': 6, 'modal.moch': 6, 'modal.umet': 6, 'modal.dolzhen': 6,
    'imperative.bitte': 8, 'imperative.verbot': 8, 'imperative.davaj': 8, 'nebensatz.chtoby': 5, 'nebensatz.esli': 5, 'nebensatz.kogda': 5, 'nebensatz.hotya': 5, 'nebensatz.li': 5,
    'nebensatz.potomu': 5, 'nebensatz.kotory': 5, 'rede.chto': 5, 'rede.frage': 5, 'rede.li': 5, 'rede.chtoby': 5,
    'gespraech.verst': 5, 'gespraech.bitte': 5, 'gespraech.meinung': 5, 'gespraech.gespraech': 5, 'gespraech.unterwegs': 5 };   // 20.12.
  const abw = Object.entries(soll).filter(([k, n]) => r.c[k] !== n).map(([k, n]) => k + ': ' + r.c[k] + '≠' + n);
  ok('jeder Satz hat eine Unterart', !r.ohne.length, r.ohne);
  ok('Anzahlen je Unterart wie bestätigt', !abw.length && r.c['place.wo'] > 0 && r.c['place.wo'] === r.c['place.wohin'], abw);
  ok('Zeile fehlt bei Satzart ohne Unterarten', r.zeileOhne);
  ok('Dativ-Satz: vier Schalter, alle an', r.zeile && r.knoepfe.length === 4 && r.alleAn, r.knoepfe);
  ok('Ausschalten wird gemerkt', r.aus);
  ok('Kurzfassung nennt „ohne …“', /ohne Zustandswort auf -о/.test(r.sum), r.sum);
  ok('ausgeschaltete Unterart kommt nicht dran', !r.gezogen.includes('zustand') && r.gezogen.length >= 2, r.gezogen);
  ok('letzte Unterart bleibt an', r.letzte);
  ok('gespeichert', r.gespeichert === 'dative.zustand,dative.nravitsya,dative.modal', r.gespeichert);
  ok('wieder einschaltbar', r.wiederAn);
  ok('Auswahl: Gruppen mit Satzart', r.gruppen.join() === 'Dativ-Satz,Aufforderung', r.gruppen);
  ok('Auswahl: Verbot ausgeschaltet', r.imp.length && !r.imp.includes('verbot'), r.imp);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
