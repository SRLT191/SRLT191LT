const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau/Wortgruppen „Auswahl“ (29.11.): bei mehreren gewählten Arten kommt in einer Runde jede ungefähr gleich oft dran,
// je Art auch jede gewählte Zeit (Satzbau) bzw. Zahl (Wortgruppen); Abstand höchstens 1, Zähler neu je Runde
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const spread = o => { const v = Object.values(o); return Math.max(...v) - Math.min(...v); };
    const zaehle = (keyFn, n) => { const typ = {}, sub = {}; for (let i = 0; i < n; i++) { const c = wgState.current; const [a, z] = keyFn(c);
      typ[a] = (typ[a] || 0) + 1; if (z) { sub[a] = sub[a] || {}; sub[a][z] = (sub[a][z] || 0) + 1; } nextWordgroup(); } return { typ, sub }; };
    setAppView('grammar'); openSentenceBuild();
    wgState.sbAuswahl = true; wgState.sbSel = 'sentence:present,past,future;prepsentence:present;possession:present,past,future;question:present';
    roundSize = 15; gtRundeNeu('sb');
    const runden = [];
    for (let k = 0; k < 3; k++) { runden.push(zaehle(c => [c.sbType, c.sbTense], 15)); gtRundeNeu('sb'); }
    // ungerade Rundengröße mit zwei Arten: 7 → 4/3
    wgState.sbSel = 'sentence:present;negation:present'; roundSize = 7; gtRundeNeu('sb');
    const sieben = zaehle(c => [c.sbType], 7);
    // Wortgruppen
    openWordgroup(); wgState.wgAuswahl = true; wgState.wgSel = 'adjnoun:sg,pl;detnoun:sg;prepphrase:sg,pl'; roundSize = 12; gtRundeNeu('wg');
    const wg = zaehle(c => [c.wgType, WG_ZAHL_TYPEN.includes(c.wgType) ? c.wgNumber : ''], 12);
    roundSize = 15;
    return { runden, sieben, wg,
      sbSpread: runden.map(x => spread(x.typ)), zeitSpread: runden.flatMap(x => Object.values(x.sub).map(spread)),
      siebenSpread: spread(sieben.typ), wgSpread: [spread(wg.typ), ...Object.values(wg.sub).map(spread)] };
  });
  ok('Satzbau: 4 Arten in 15er-Runden je 3–4 Mal (3 Runden)', r.sbSpread.every(x => x <= 1) && r.runden.every(x => Object.keys(x.typ).length === 4), r.runden.map(x => x.typ));
  ok('Satzbau: je Art die gewählten Zeiten gleich oft (Abstand ≤ 1)', r.zeitSpread.every(x => x <= 1), r.runden.map(x => x.sub));
  ok('Satzbau: 7er-Runde mit 2 Arten = 4/3', r.siebenSpread <= 1 && Object.keys(r.sieben.typ).length === 2, r.sieben.typ);
  ok('Wortgruppen: Arten und Zahlen gleich oft', r.wgSpread.every(x => x <= 1) && Object.keys(r.wg.typ).length === 3, r.wg);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
