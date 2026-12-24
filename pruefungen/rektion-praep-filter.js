const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Rektion (28.11.): „mit Präposition“ klappt die einzelnen Präpositionen auf, Doppelklick wählt alle an/ab;
// Filter wirkt auf die Runde (Auswahl = Pool, Runde nur daraus; 14.12. #298), wird gespeichert, altes „praep“ gilt als alle Präpositionen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i || '']);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  await p.waitForTimeout(300); await p.evaluate(() => { rektionState.mitFest = true; });   // 24.12.: Verben mit festem Fall hier mit dabei
  const zustand = () => p.evaluate(() => ({ kasus: rektionState.kasus, offen: !document.getElementById('rektion-praep-feld').hidden,
    // Fälle der Auswahl (Pool), nicht der Runde: eine Runde hat 15 von z. B. 72 Aufgaben, seltene Fälle (kDat: 6) fehlen darin
    // je nach Startwert (Issue #298, Startwert 214952); die Runde muss nur ganz aus der Auswahl stammen
    faelle: [...new Set(rektionPool(rektionState.mode).map(t => t.verb.r))].sort().join(','),
    rundeInAuswahl: rektionState.kasus === 'all' || rektionState.queue.every(t => rektionState.kasus.split(',').includes(t.verb.r)), knopf: document.querySelector('#rektion-kasus-switcher [data-v="praep"]').textContent.trim(),
    aktiv: document.querySelector('#rektion-kasus-switcher [data-v="praep"]').classList.contains('active'), chips: document.querySelectorAll('#rektion-praep-switcher [data-v]').length }));
  await p.evaluate(() => { setAppView('grammar'); openRektion(); setRektionMode('form'); setRektionKasus('all'); });
  const a = await zustand();
  ok('Anfangs zugeklappt, alle Fälle', !a.offen && a.kasus === 'all', JSON.stringify(a));
  await p.click('#rektion-kasus-switcher [data-v="praep"]'); const k1 = await zustand();
  ok('Klick auf „mit Präposition“ klappt alle 14 Präpositionen auf (20.12.: за + Instr.), Filter bleibt', k1.offen && k1.chips === 14 && k1.kasus === 'all', JSON.stringify(k1));
  await p.click('#rektion-praep-switcher [data-v="kDat"]'); await p.click('#rektion-praep-switcher [data-v="naAkk"]'); const k2 = await zustand();
  ok('Einzelne Präpositionen wählen: Runde nur damit, Knopf zeigt 2/14', k2.kasus === 'kDat,naAkk' && k2.faelle === 'kDat,naAkk' && k2.rundeInAuswahl && /2\/14/.test(k2.knopf) && k2.aktiv, JSON.stringify(k2));
  await p.click('#rektion-kasus-switcher [data-v="Dat"]'); const k3 = await zustand();
  ok('Mit reinem Fall kombinierbar', k3.kasus === 'Dat,kDat,naAkk' && k3.faelle === 'Dat,kDat,naAkk' && k3.rundeInAuswahl, JSON.stringify(k3));
  await p.dblclick('#rektion-kasus-switcher [data-v="praep"]'); const k4 = await zustand();
  ok('Doppelklick: alle Präpositionen an (Dativ bleibt), Zeile offen', k4.kasus.split(',').length === 15 && k4.kasus.startsWith('Dat,') && k4.offen && !/\d+\/14/.test(k4.knopf), JSON.stringify(k4));
  await p.dblclick('#rektion-kasus-switcher [data-v="praep"]'); const k5 = await zustand();
  ok('Doppelklick nochmal: alle Präpositionen ab', k5.kasus === 'Dat' && !k5.aktiv, JSON.stringify(k5));
  await p.click('#rektion-praep-switcher .rk-praep-alle'); const k6 = await zustand();
  ok('„alle“ in der Zeile wirkt wie der Doppelklick (fürs Handy)', k6.kasus.split(',').length === 15, k6.kasus);
  await p.evaluate(() => { setRektionKasus('all'); rektionKasusKlick('sInstr'); rektionKasusKlick('poDat'); });
  await p.reload(); await p.waitForTimeout(400);
  await p.evaluate(() => { setAppView('grammar'); openRektion(); }); const k7 = await zustand();
  ok('Nach dem Neuladen: Auswahl bleibt, Teilauswahl aufgeklappt', k7.kasus === 'poDat,sInstr' && k7.offen, JSON.stringify(k7));
  const alt = await p.evaluate(() => { setRektionKasus('praep'); return [rektionState.queue.every(t => rkOpt(t.verb.r).prep), rkKasusListe().length]; });
  ok('Altes „praep“ = alle Präpositionen', alt[0] && alt[1] === 14, JSON.stringify(alt));
  const all = await p.evaluate(() => { rektionKasusKlick('all'); return [rektionState.kasus, document.getElementById('rektion-praep-feld').hidden]; });
  ok('„Alle“ setzt zurück und klappt zu', all[0] === 'all' && all[1], JSON.stringify(all));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
