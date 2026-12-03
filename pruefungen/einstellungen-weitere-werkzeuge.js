const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Einstellungen (3.12.): Bewegungsverben haben die Leiste „Einstellungen“ (Hilfe, Richtung nur bei „Partner“, Vorlesen);
// Konjugieren (Hilfe, Erklärung, ohne Tabelle, Vorlesen) und Zahl + Substantiv (Hilfe, nur regelmäßige, Vorlesen):
// selten genutzte Schalter unter „Weitere Einstellungen“, beim Öffnen zu, Kopfzeile mit den Werten
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}; setAppView('grammar');
    const sicht = s => { const e = document.querySelector(s); return !!e && e.checkVisibility(); };
    const aufklappen = id => { const t = document.querySelector('#overlay-' + id + ' .gt-settings-toggle'); if (t.getAttribute('aria-expanded') !== 'true') t.click(); };
    // Bewegungsverben
    GRAMMAR_PANEL_OPENERS.motion(); setMotionMode('pair'); aufklappen('motion');
    out.mLeiste = [sicht('#motion-hint-toggle'), sicht('#motion-dir-btn-fwd'), sicht('#overlay-motion .gram-speak-toggle')];
    const de = () => getComputedStyle(document.getElementById('motion-pair-de')).visibility !== 'hidden';
    out.mHilfe = [de()]; toggleMotionHint(); out.mHilfe.push(de()); restartMotionPair(); out.mHilfe.push(de());
    out.mGespeichert = JSON.parse(localStorage.getItem(TOOL_SETTINGS_KEY) || '{}').motionHintVisible; toggleMotionHint();
    setMotionMode('quiz'); out.mRichtungQuiz = sicht('#motion-dir-btn-fwd'); out.mLeisteQuiz = sicht('#overlay-motion .gram-speak-toggle');
    setMotionMode('pair'); out.mRichtungPair = sicht('#motion-dir-btn-fwd');
    // Konjugieren
    GRAMMAR_PANEL_OPENERS.conjugate(); aufklappen('conjugate');
    out.kZu = !document.getElementById('conj-weitere').open;
    out.kSicht = [sicht('#conj-aspect-btn-ipf'), sicht('#conj-tense-btn-past'), sicht('#conj-endings-toggle')];
    out.kVerdeckt = [sicht('#conj-class-toggle'), sicht('#conj-scope-btn'), sicht('#overlay-conjugate .grammar-note-toggle'), sicht('#overlay-conjugate .gram-speak-toggle')];
    out.kKopf = document.querySelector('#conj-weitere .gt-weitere-sum').textContent;
    document.querySelector('#conj-weitere > summary').click(); out.kOffen = [sicht('#conj-class-toggle'), sicht('#overlay-conjugate .gram-speak-toggle')];
    GRAMMAR_PANEL_OPENERS.numnoun(); GRAMMAR_PANEL_OPENERS.conjugate(); out.kWiederZu = !document.getElementById('conj-weitere').open;
    // Zahl + Substantiv
    GRAMMAR_PANEL_OPENERS.numnoun(); aufklappen('numnoun');
    out.nSicht = [sicht('#nn-range-switcher'), sicht('#nn-rule-switcher'), sicht('#nn-write-toggle'), sicht('#nn-fall-toggle')];
    out.nVerdeckt = [sicht('#nn-hint-toggle'), sicht('#nn-reg-toggle'), sicht('#overlay-numnoun .gram-speak-toggle')];
    out.nKopf = document.querySelector('#nn-weitere .gt-weitere-sum').textContent;
    return out;
  });
  ok('Bewegungsverben: Leiste mit Hilfe, Richtung, Vorlesen', r.mLeiste.every(Boolean), r.mLeiste);
  ok('Bewegungsverben: Hilfe blendet die Bedeutung aus, auch bei neuer Aufgabe; gespeichert', r.mHilfe.join() === 'true,false,false' && r.mGespeichert === false, [r.mHilfe, r.mGespeichert]);
  ok('Bewegungsverben: Richtung nur bei „Partner“, Leiste auch bei „Wahl“', !r.mRichtungQuiz && r.mLeisteQuiz && r.mRichtungPair);
  ok('Konjugieren: Weitere Einstellungen zu, Aspekt/Zeit/Nur Endungen sichtbar', r.kZu && r.kSicht.every(Boolean), r.kSicht);
  ok('Konjugieren: Hilfe, ohne Tabelle, Erklärung, Vorlesen eingeklappt', r.kVerdeckt.every(x => !x), r.kVerdeckt);
  ok('Konjugieren: Kopfzeile nennt die Werte', /Hilfe (an|aus)/.test(r.kKopf) && /Erklärung zur Form (an|aus)/.test(r.kKopf) && /Vorlesen (an|aus)/.test(r.kKopf), r.kKopf);
  ok('Konjugieren: aufgeklappt bedienbar, beim Öffnen wieder zu', r.kOffen.every(Boolean) && r.kWiederZu, [r.kOffen, r.kWiederZu]);
  ok('Zahl + Substantiv: Zahlen, Regel, in Worten, mit Fall sichtbar', r.nSicht.every(Boolean), r.nSicht);
  ok('Zahl + Substantiv: Hilfe, nur regelmäßige, Vorlesen eingeklappt', r.nVerdeckt.every(x => !x), r.nVerdeckt);
  ok('Zahl + Substantiv: Kopfzeile nennt die Werte', /Hilfe (an|aus)/.test(r.nKopf) && /Nur regelmäßige (an|aus)/.test(r.nKopf), r.nKopf);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
