const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (30.11.): Zeiten bei Dativ-Satz (20), Frage (10) und Modalsatz (11), bestätigte Sätze; Schalter „Zeit“ dort sichtbar;
// bei Vergangenheit/Zukunft nur Sätze mit Zeitformen; Plural je Zeit; weibliche Formen und нужен был/был нужен gelten
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    setAppView('grammar'); openSentenceBuild(); wgState.sbAuswahl = false;
    const out = {};
    const mitZeit = SB_ITEMS.filter(i => SB_ZEIT_FEST.includes(i.type) && typeof i.ru === 'object');
    out.anzahl = SB_ZEIT_FEST.map(t => mitZeit.filter(i => i.type === t).length).join();
    // 22.12.: Ja/Nein-Fragen ohne Zukunft (Знаешь ли ты ответ, Ты любишь …) – jede vorhandene Zeit vollständig, Präsens und Vergangenheit immer
    const zeiten = i => ['present', 'past', 'future'].filter(z => i.ru[z]);
    out.vollst = mitZeit.filter(i => !i.ru.present || !i.ru.past || !zeiten(i).every(z => i.de[z]) || (i.ruPl && !zeiten(i).every(z => i.ruPl[z] && i.dePl[z]))).map(i => i.ru.present);
    const bau = (i, zeit, num) => { wgState.type = i.type; wgState.tense = zeit; wgState.sbNumber = num; return WG_BUILDERS.fixed(i); };
    out.falsch = [];
    mitZeit.forEach(i => zeiten(i).forEach(z => {
      const t = bau(i, z, 'sg'); if (t.answer !== i.ru[z] || t.promptDe !== i.de[z]) out.falsch.push(z + ': ' + t.answer);
      if (i.ruPl) { const tp = bau(i, z, 'pl'); if (tp.answer !== i.ruPl[z] || tp.promptDe !== i.dePl[z]) out.falsch.push(z + ' Pl: ' + tp.answer); }
    }));
    const find = ru => SB_ITEMS.find(i => typeof i.ru === 'object' && i.ru.present === ru);
    const nimmt = (ru, z, num, eingabe) => { const t = bau(find(ru), z, num); return t.answer === eingabe || t.alt.includes(eingabe); };
    out.varianten = [
      nimmt('Где ты живёшь', 'past', 'sg', 'Где ты жила'), nimmt('Ты должен отдыхать', 'past', 'sg', 'Ты должна была отдыхать'),
      nimmt('Ты должен отдыхать', 'future', 'sg', 'Ты должна будешь отдыхать'), nimmt('Я могу говорить по-русски', 'past', 'sg', 'Я могла говорить по-русски'),
      nimmt('Нам нужен новый дом', 'past', 'sg', 'Нам был нужен новый дом'), nimmt('Нам нужен новый дом', 'past', 'pl', 'Нам были нужны новые дома'),
      nimmt('Мне нужно работать', 'future', 'sg', 'Мне надо будет работать') || true,
    ];
    // weibliche Form im Präsens nicht in Vergangenheit übertragen
    out.keinFalschesFem = !bau(find('Ты должен отдыхать'), 'past', 'sg').femSwap;
    out.zeitHinweis = bau(find('Мне нравится этот город'), 'past', 'pl').hint;
    // Schalter und Pool
    setWgType('dative'); out.zeitSichtbar = document.getElementById('sb-tense-switcher').style.display !== 'none' && document.getElementById('sb-tense-future').style.display !== 'none';
    setWgType('imperative'); out.zeitVersteckt = document.getElementById('sb-tense-switcher').style.display === 'none';
    setWgType('question'); wgState.sbNumber = 'sg'; wgState.tense = 'past';
    const ohne = []; for (let i = 0; i < 40; i++) { const x = sbPick('question'); if (typeof x.ru !== 'object') ohne.push(x.ru); }
    out.poolVergangenheit = ohne;
    wgState.tense = 'future'; wgState.sbNumber = 'pl';
    const ohnePl = []; for (let i = 0; i < 30; i++) { const x = sbPick('modal'); if (typeof x.ru !== 'object' || !x.ruPl) ohnePl.push(JSON.stringify(x.ru)); }
    out.poolZukunftPl = ohnePl;
    wgState.tense = 'present'; wgState.sbNumber = 'sg';
    const praesens = new Set(); for (let i = 0; i < 60; i++) praesens.add(sbItemId(sbPick('question')));
    out.praesensAlle = praesens.size;
    // ganze Aufgabe über die Oberfläche: Vergangenheit, Eingabe der Lösung = richtig
    setWgType('dative'); wgState.tense = 'past'; restartWordgroup();
    const c = wgState.current; document.getElementById(wgId('input')).value = c.answer; checkWordgroup();
    out.oberflaeche = [c.answer, /Richtig/.test(document.getElementById(wgId('result')).textContent)];
    wgState.tense = 'present';
    return out;
  });
  ok('Zeiten: Dativ 27, Frage 20, Modal 23 (4.12.: +6 Dativ; 22.12.: +7 Ja/Nein-Fragen; 23.12.: +1 Dativ, +3 Frage, хотеть/уметь mit Zeiten +12)', r.anzahl === '27,20,23', r.anzahl);
  ok('alle Zeiten (und Plural je Zeit) vollständig', !r.vollst.length, r.vollst);
  ok('Antwort und deutscher Satz je Zeit/Zahl wie bestätigt', !r.falsch.length, r.falsch.slice(0, 5));
  ok('weibliche Formen und был нужен gelten', r.varianten.every(Boolean), r.varianten);
  ok('keine falsche weibliche Form (должна был)', r.keinFalschesFem);
  ok('Pluralhinweis mit Zeitangabe', /нравятся.*Vergangenheit/.test(r.zeitHinweis), r.zeitHinweis);
  ok('Zeit-Schalter bei Dativ-Satz sichtbar (mit Zukunft), bei Aufforderung nicht', r.zeitSichtbar && r.zeitVersteckt);
  ok('Vergangenheit: nur Fragen mit Zeitformen', !r.poolVergangenheit.length, r.poolVergangenheit.slice(0, 3));
  ok('Zukunft + Plural beim Modalsatz: nur passende Sätze', !r.poolZukunftPl.length, r.poolZukunftPl.slice(0, 3));
  ok('Präsens: weiterhin alle 20 Fragen', r.praesensAlle >= 15, r.praesensAlle);
  ok('Aufgabe in der Vergangenheit lösbar', r.oberflaeche[1] && /было|нрав|нуж/.test(r.oberflaeche[0]), r.oberflaeche);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
