const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Tipps bei Fehlern (3.12.): Aspektpaare (vorgegebenes Verb, anderer Aspekt), Kurzform & Steigerung (unregelmäßiger
// Komparativ, Superlativ mit самый, Kurzform mit Langendung, Sonderform), Bewegungsverben/Partner (vorgegebenes Verb,
// Verb eines anderen Paars); kein Tipp bei richtigen oder beliebigen falschen Antworten
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}; setAppView('grammar');
    const tipp = id => (document.querySelector('#' + id + ' .case-tipp') || {}).textContent || '';
    // Aspektpaare
    openAspect(); aspectState.dir = 'fwd';
    const asp = (given, answer, eingabe) => { aspectState.current = { ipf: given, given, answer, de: '', note: '', bildung: '' }; aspectState.answered = false; aspectState.lastInput = '';
      document.getElementById('aspect-input').value = eingabe; checkAspect(); return tipp('aspect-result'); };
    out.a = [asp('делать', 'сделать', 'делать'), asp('делать', 'сделать', 'писать'), asp('делать', 'сделать', 'хххх'), asp('делать', 'сделать', 'сделать')];
    aspectState.dir = 'back';
    out.aBack = asp('сделать', 'делать', 'написать');
    aspectState.dir = 'fwd';
    // Kurzform & Steigerung
    openAdjForm();
    const adj = (typ, a, alts, eingabe) => { adjFormState.current = { typ, adj: a, answer: alts[0], alts, id: typ + ':' + a, from: a, de: '', task: '', rule: '' }; adjFormState.answered = false; adjFormState.lastInput = '';
      document.getElementById('adjform-input').value = eingabe; checkAdjForm(); return tipp('adjform-result'); };
    out.f = [adj('comp', 'хороший', ['лучше'], 'хорошее'), adj('sup', 'новый', ['самый новый'], 'новейший'), adj('short', 'новый', ['нова'], 'новая'),
      adj('short', 'большой', ['велика'], 'большая'), adj('comp', 'новый', ['новее'], 'новейе'), adj('comp', 'хороший', ['лучше'], 'лучше')];
    // Bewegungsverben Partner
    openMotion && openMotion(); setMotionMode('pair'); motionState.dir = 'fwd';
    const mot = (pair, eingabe) => { const d = motionData[pair]; motionState.current = { pair, given: d.det.inf, answer: d.indet.inf, de: d.de, note: '' }; motionState.answered = false; motionState.lastInput = '';
      document.getElementById('motion-pair-input').value = eingabe; checkMotionPair(); return tipp('motion-pair-result'); };
    out.m = [mot('идти / ходить', 'идти'), mot('идти / ходить', 'ездить'), mot('идти / ходить', 'ходит'), mot('идти / ходить', 'ходить')];
    return out;
  });
  ok('Aspekt: vorgegebenes Verb abgeschrieben', /vorgegebene Verb.*vollendete/.test(r.a[0]), r.a[0]);
  ok('Aspekt: anderes unvollendetes Verb statt vollendet', /ist unvollendet – gesucht ist ein vollendetes/.test(r.a[1]), r.a[1]);
  ok('Aspekt: vollendet statt unvollendet (Richtung zurück)', /ist vollendet – gesucht ist ein unvollendetes/.test(r.aBack), r.aBack);
  ok('Aspekt: kein Tipp bei beliebigem Fehler und bei richtiger Antwort', r.a[2] === '' && r.a[3] === '', r.a.slice(2));
  ok('Steigerung: unregelmäßiger Komparativ', /Unregelmäßiger Komparativ.*хороший → лучше/.test(r.f[0]), r.f[0]);
  ok('Steigerung: Superlativ mit самый', /самый \+ Grundform \(самый новый\)/.test(r.f[1]), r.f[1]);
  ok('Kurzform: Langendung', /ohne Langendung/.test(r.f[2]), r.f[2]);
  ok('Kurzform: Sonderform велик', /велик/.test(r.f[3]), r.f[3]);
  ok('Steigerung: kein Tipp bei regelmäßigem Fehler und richtiger Antwort', r.f[4] === '' && r.f[5] === '', r.f.slice(4));
  ok('Bewegung: vorgegebenes Verb abgeschrieben', /vorgegebene Verb.*wiederholte/.test(r.m[0]), r.m[0]);
  ok('Bewegung: Verb eines anderen Paars', /ездить gehört zu ехать \/ ездить.*Partner von идти/.test(r.m[1]), r.m[1]);
  ok('Bewegung: kein Tipp bei Tippfehler und richtiger Antwort', r.m[2] === '' && r.m[3] === '', r.m.slice(2));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
