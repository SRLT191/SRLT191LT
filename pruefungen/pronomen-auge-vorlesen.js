const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Pronomen · Deklination (28.11.): eine mit dem Auge aufgedeckte Form wird vorgelesen – nur bei eingeschaltetem „Vorlesen“,
// н-Variante in Klammern (его (него)) wird nicht mitgesprochen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.addInitScript(() => { window.__sp = []; const fake = { speaking: false, pending: false, paused: false, getVoices: () => [{ lang: 'ru-RU', name: 'RU' }], cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, onvoiceschanged: null, speak(u) { window.__sp.push(u.text); } }; Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true }); window.SpeechSynthesisUtterance = function (t) { this.text = t; }; });
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}; const sp = () => __sp.splice(0);
    setAppView('grammar'); openPronoun();
    if (!wgState.autoSpeak) toggleWgAutoSpeak();
    const waehle = pr => { document.getElementById('pronoun-select').value = pr; renderPronounTable(); sp(); };
    // мой, Mehrzahl: Auge auf der Dativ-Zeile
    waehle('мой'); setPronounGender('plural'); sp();
    const z = [...document.querySelectorAll('#pronoun-grid .conj-row')].findIndex(x => x.querySelector('.conj-pronoun').textContent.startsWith('Dat'));
    document.querySelector('#pronoun-input-' + z).closest('.conj-row').querySelector('.conj-reveal-one-btn').click();
    out.moi = [sp(), document.getElementById('pronoun-input-' + z).dataset.answer];
    // он: Form mit н-Variante in Klammern
    waehle('он');
    const ins = [...document.querySelectorAll('#pronoun-grid .conj-input')], k = ins.findIndex(i => /\(/.test(i.dataset.answer));
    revealPronounRow(k); out.on = [sp(), ins[k] && ins[k].dataset.answer];
    // Letztes Feld per Auge: Tabelle gilt als aufgedeckt, Form wird genau einmal gelesen
    waehle('я'); const n = document.querySelectorAll('#pronoun-grid .conj-input').length;
    for (let i = 0; i < n - 1; i++) revealPronounRow(i); sp();
    revealPronounRow(n - 1); out.letzte = [sp(), document.getElementById('pronoun-input-' + (n - 1)).dataset.answer];
    // Vorlesen aus: still
    waehle('ты'); toggleWgAutoSpeak(); revealPronounRow(0); out.aus = sp().length; toggleWgAutoSpeak();
    return out;
  });
  ok('Auge liest aufgedeckte Form (мой, Mehrzahl, Dativ)', r.moi[0].length === 1 && r.moi[0][0] === r.moi[1], r.moi);
  ok('н-Variante in Klammern wird nicht mitgesprochen', !!r.on[1] && r.on[0].length === 1 && r.on[0][0] === r.on[1].replace(/\s*\([^)]*\)/, '') && !/\(/.test(r.on[0][0]), r.on);
  ok('letztes Feld: genau einmal gelesen', r.letzte[0].length === 1 && r.letzte[0][0] === r.letzte[1], r.letzte);
  ok('Vorlesen aus: nichts gelesen', r.aus === 0, r.aus);
  ok('keine Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); await b.close();
  if (R.some(x => x[0] === 'XX ')) process.exit(1);
})();
