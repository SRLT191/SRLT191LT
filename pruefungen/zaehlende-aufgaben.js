const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Zählende Aufgaben und Übung (4.12., ersetzt „Muster sitzt“ vom 12.11.): je Muster zählen 5 Wörter (niedrigste Stufe zuerst),
// der Rest ist Übung (zählt nicht, nicht im „von Y“); Zahl + Substantiv 11–14 nur bei 5 Wörtern; zählende Aufgaben werden in
// jeder Auswahl vorgezogen; Muster sicher = zählende gelernt, dann bleibt seine Übung aus (Schalter „auch sichere Muster“);
// Kennzeichen „zählt“/„Übung“ unter der Aufgabe, Kopfzeile „+Z Übung“ mit Erklärung
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}, D = musterBauen(), S = grammarToolSources();
    // je Muster höchstens 5 zählende Wörter, kleinere Muster ganz
    out.need = Object.keys(D.zaehlt).filter(m => D.zaehlt[m].size !== Math.min(5, D.anzahl[m]));
    // Stufe: kein zählendes Wort einer höheren Stufe, solange im Muster ein Wort niedrigerer Stufe Übung ist
    const lv = w => { const r = musterRang().get(w); return r == null ? 9 : Math.floor(r / 100000); };
    out.stufe = Object.keys(D.zaehlt).filter(m => { const z = [...D.zaehlt[m]]; const rest = [...new Set([...D.wort.entries()].filter(([k]) => D.von.get(k) === m).map(([, w]) => w))].filter(w => !D.zaehlt[m].has(w));
      return rest.length && Math.max(...z.map(lv)) > Math.min(...rest.map(lv)); }).slice(0, 3);
    // Quellen: zählende + Übung = alle Aufgaben
    out.summen = ['conjugate', 'transform', 'caseform', 'decline', 'caseadj', 'adjform'].filter(t => S[t][1] + S[t][5] !== D.items[t].length || S[t][4]().some(([k, id]) => !gtZaehlt(k, id)));
    out.caseadj = [S.caseadj[1], S.caseadj[5]];
    // Sonderfälle zählen einzeln
    const einzeln = D.items.conjugate.find(([k, id]) => !musterOf(k, id)); out.einzeln = gtZaehlt(einzeln[0], einzeln[1]);
    // Zahl + Substantiv: 11–14 nur bei 5 Wörtern
    const nn = numNounNouns(), elf = nnElfZaehlend();
    out.nn = [elf.size, nn.filter(n => nnZaehlt(n + ':' + NN_WHY.r11)).length, nn.every(n => nnZaehlt(n + ':' + NN_WHY.r24) && nnZaehlt(n + ':' + NN_WHY.r5)), S.numnoun[1], nn.length * 2 + 5, S.numnoun[5]];
    // Vorrang in progressNext: zählende vor Übung, auch wenn die Übung neu ist
    const mid = 'ca|hart|fem|Gen.', alle = D.items.caseadj.filter(([k, id]) => musterOf(k, id) === mid).map(([, id]) => id);
    const zIds = alle.filter(id => gtZaehlt('caseadj', id)), uIds = alle.filter(id => !gtZaehlt('caseadj', id));
    const srs = loadGrammarSrs(); srs.caseadj = srs.caseadj || {};
    const gezogen = new Set(); for (let i = 0; i < 40; i++) gezogen.add(progressNext('caseadj', alle, null));
    out.vorrang1 = [...gezogen].every(id => zIds.includes(id));
    // gtBesteAufgabe: unter Kandidaten wird die zählende genommen
    let n = 0; const kand = [uIds[0], uIds[1], zIds[0], uIds[2]];
    out.beste = gtBesteAufgabe(() => ({ id: kand[n++ % kand.length] }), 'caseadj', x => x.id, 4).id === zIds[0];
    // Runde nach Lernstand: zählende neue vor Übung (auch vor fälliger Übung)
    const now = Date.now(), L = loadLifetime(); L.g.caseadj = L.g.caseadj || {};
    srs.caseadj[uIds[3]] = { correct: 1, wrong: 0, box: 1, lastSeen: now - 5 * 864e5 }; L.g.caseadj[uIds[3]] = { c: 1, w: 0, l: now, z: now, d: 1, dd: now - 5 * 864e5 };
    const runde = gtLernstandRunde(alle.map(id => ({ id })), 'caseadj', x => x.id, x => x.id).map(x => x.id);
    // die Runde wird am Ende gemischt: bei kleiner Rundengröße (3) nur zählende, sonst alle zählenden enthalten
    const alt = roundSize; roundSize = 3;
    const klein = gtLernstandRunde(alle.map(id => ({ id })), 'caseadj', x => x.id, x => x.id).map(x => x.id); roundSize = alt;
    out.runde = zIds.every(id => runde.includes(id)) && klein.length === 3 && klein.every(id => zIds.includes(id));
    // Muster sicher: alle zählenden gelernt → Übung gesperrt (Schalter: frei); vorher nicht
    out.vorher = [musterSicher(mid), musterGesperrt('caseadj', uIds[0])];
    zIds.forEach(id => progressMark('caseadj', id, true));
    out.nachher = [musterSicher(mid), musterGesperrt('caseadj', uIds[0]), musterGesperrt('caseadj', zIds[0])];
    toggleMusterAlle(); out.schalter = !musterGesperrt('caseadj', uIds[0]); toggleMusterAlle();
    // nach dem Lernen der zählenden kommt Übung dran
    const g2 = new Set(); for (let i = 0; i < 30; i++) g2.add(progressNext('caseadj', alle, null));
    out.danach = [...g2].some(id => uIds.includes(id));
    // Kopfzeile
    updateGrammarTileProgress();
    out.kopf = document.getElementById('gtp-caseadj').textContent; out.titel = document.getElementById('gtp-caseadj').title;
    // Kennzeichen im Werkzeug
    setAppView('grammar'); showGrammarCategory('adj'); openCaseAdj();
    const m = () => document.querySelector('#overlay-caseadj .gt-zaehlt-marke');
    gtZaehltMarke('overlay-caseadj', 'caseadj', zIds[0]); out.markeZ = [m().textContent, m().title];
    gtZaehltMarke('overlay-caseadj', 'caseadj', uIds[0]); out.markeU = [m().textContent, m().classList.contains('uebung'), m().title];
    out.eine = document.querySelectorAll('#overlay-caseadj .gt-zaehlt-marke').length;
    // Konjugieren: „Nächstes Verb“ überspringt Übungsverben, solange zählende offen sind
    openConjugate(); setConjTense('nonpast');
    const sel = document.getElementById('conj-verb-select'), k = conjSrsKey(), seen = [];
    for (let i = 0; i < 6; i++) { nextConjugationVerb(); seen.push(sel.value); }
    out.conj = seen.filter(v => !gtZaehlt(k, conjId(v)));
    out.conjMarke = document.querySelector('#overlay-conjugate .gt-zaehlt-marke').textContent;
    return out;
  });
  ok('je Muster 5 zählende Wörter (kleinere Muster: alle)', !r.need.length, r.need.slice(0, 3));
  ok('zählende Wörter: niedrigste Stufe zuerst', !r.stufe.length, r.stufe);
  ok('Quellen: nur zählende Aufgaben, zählende + Übung = alle', !r.summen.length, r.summen);
  ok('Kasus bilden Adjektive: 648 zählende, 2040 Übung', r.caseadj.join() === '648,2040', r.caseadj);
  ok('Sonderfall zählt einzeln', r.einzeln);
  ok('Zahl + Substantiv: 11–14 nur bei 5 Wörtern, 2–4 und 5–0 immer', r.nn[0] === 5 && r.nn[1] === 5 && r.nn[2] && r.nn[3] === r.nn[4] && r.nn[5] === (r.nn[4] - 5) / 2 - 5, r.nn);
  ok('Auswahl: zählende vor Übung (progressNext)', r.vorrang1);
  ok('Auswahl: zählende vor Übung (Kandidaten)', r.beste);
  ok('Runde: zählende vor Übung, auch vor fälliger Übung', r.runde);
  ok('Muster vorher nicht sicher, Übung frei', r.vorher.join() === 'false,false', r.vorher);
  ok('Muster sicher nach den zählenden: Übung aus, zählende nie gesperrt', r.nachher.join() === 'true,true,false', r.nachher);
  ok('Schalter „auch sichere Muster“ gibt Übung frei', r.schalter);
  ok('sind die zählenden gelernt, kommt Übung dran', r.danach);
  ok('Kopfzeile „X von 648 gelernt · +2040 Übung“ mit Erklärung', /^\d+ von 648 gelernt · \+2040 Übung$/.test(r.kopf) && /Gezählt werden 648 Aufgaben/.test(r.titel) && /2040 Übungsaufgaben/.test(r.titel), [r.kopf, r.titel]);
  ok('Kennzeichen „zählt“ mit Grund', r.markeZ[0] === 'zählt' && /Zählt für den Fortschritt/.test(r.markeZ[1]) && /hart · weiblich · Gen\./.test(r.markeZ[1]), r.markeZ);
  ok('Kennzeichen „Übung“ mit Grund', r.markeU[0] === 'Übung' && r.markeU[1] && /zählt nicht/.test(r.markeU[2]), r.markeU);
  ok('nur ein Kennzeichen je Werkzeug', r.eine === 1, r.eine);
  ok('Konjugieren: „Nächstes Verb“ überspringt Übung', !r.conj.length && r.conjMarke === 'zählt', [r.conj, r.conjMarke]);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
