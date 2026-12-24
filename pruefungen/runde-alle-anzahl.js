const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Rundengröße „alle“ (24.12.): Satzbau, Aspekt, Adjektivformen und Bewegungsverben-Paare zeigen „1 / x · 0 richtig“
// (x = alle Aufgaben der Auswahl, auch gelernte) und enden nach x Aufgaben
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const o = {}; setRoundSize(0); setAppView('grammar');
    openSentenceBuild(); if (wgState.sbAuswahl) toggleSbAuswahl(); setWgType('question'); gtRundeNeu('sb');
    o.sb = document.getElementById('sb-score').textContent; o.sbSoll = SB_ITEMS.filter(i => i.type === 'question').length;
    // ein Satz als gelernt: eine Aufgabe weniger
    const srs = loadGrammarSrs(); srs['sb:question'] = srs['sb:question'] || {}; srs['sb:question'][sbItemId(SB_ITEMS.find(i => i.type === 'question'))] = { correct: 3, wrong: 0, box: 3, lastSeen: Date.now() };
    if (typeof saveGrammarSrs === 'function') saveGrammarSrs(srs);
    o.sbN = sbRundeAnzahl(); o.sbDone = srsDone(srs['sb:question'][sbItemId(SB_ITEMS.find(i => i.type === 'question'))]);
    o.len = GT_RUNDEN.sb.rs.len;
    o.weitere = ['aspect', 'adjform', 'motion-pair'].map(k => [k, isFinite(gtRundeLaenge(GT_RUNDEN[k]))]);
    setRoundSize(10); gtRundeNeu('sb'); o.zehn = document.getElementById('sb-score').textContent;
    return o;
  });
  ok('Satzbau „alle“: 1 / Anzahl der Fragen · 0 richtig', r.sb === '1 / ' + r.sbSoll + ' · 0 richtig' && r.len === r.sbSoll, [r.sb, r.sbSoll, r.len]);
  ok('gelernte Sätze zählen mit (Wunsch 24.12.)', r.sbDone && r.sbN === r.sbSoll, [r.sbDone, r.sbN]);
  ok('Aspekt, Adjektivformen, Bewegungsverben-Paare: Runde mit fester Länge', r.weitere.every(x => x[1]), r.weitere);
  ok('Rundengröße 10 unverändert', r.zehn === '1 / 10 · 0 richtig', r.zehn);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
