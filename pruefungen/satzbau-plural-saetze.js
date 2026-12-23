const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (30.11.): „Zahl“ auch bei Ganzer Satz (22 Sätze) und Satz + Präposition (9 Sätze): Objekt im Plural,
// deutscher Satz dePl/dePlPast/dePlFut; bei „Plural“ nur diese Sätze, bei „Singular“ alles wie vorher.
// Fertige Sätze (30.11.): 26 bestätigte Pluralsätze (ruPl/dePl) bei Dativ 5, Frage 6, Modal 4, Aufforderung 10, Rede 1
const { chromium } = require('playwright');
const ERWARTET = [
  'я читаю новые книги', 'он видит большие дома', 'мы любим старые города', 'я звоню хорошим врачам', 'они ждут быстрые поезда',
  'вы знаете правильные ответы', 'он читает длинные письма', 'она ищет маленькие ключи', 'ты видишь высокие мосты', 'они покупают новые квартиры',
  'я знаю умных студентов', 'вы благодарите добрых врачей', 'он боится тёмных ночей', 'я жду быстрые ответы', 'ты ищешь свободные места',
  'они видят глубокие озёра', 'она читает новые словари', 'мы любим весёлые праздники', 'я покупаю дешёвые билеты', 'вы слушаете короткие ответы',
  'они знают короткие дороги', 'мы видим высокие горы',
  'я думаю о важных днях', 'они смотрят на светлые окна', 'ты думаешь о трудных вопросах', 'вы говорите об известных концертах',
  'они говорят о сложных языках', 'я смотрю на пустые площади', 'она смотрит на чистые зеркала', 'он говорит о современных городах', 'вы думаете о больших семьях',
];
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    setAppView('grammar'); openSentenceBuild(); wgState.sbAuswahl = false;
    const out = {};
    const mitPl = SB_ITEMS.filter(i => i.dePl && !i.ru);
    out.anzahl = ['sentence', 'prepsentence'].map(t => mitPl.filter(i => i.type === t).length);
    out.futFehlt = mitPl.filter(i => !!i.deFut !== !!i.dePlFut || !i.dePlPast).map(i => i.dePl);
    const bau = (i, zeit, num) => { wgState.type = i.type; wgState.tense = zeit; wgState.sbNumber = num; return WG_BUILDERS[i.type](i); };
    out.ru = mitPl.map(i => bau(i, 'present', 'pl').answer);
    out.de = mitPl.map(i => [bau(i, 'present', 'pl').promptDe === i.dePl, bau(i, 'past', 'pl').promptDe === i.dePlPast, !i.deFut || bau(i, 'future', 'pl').promptDe === i.dePlFut]).filter(x => !x.every(Boolean)).length;
    out.vergangen = bau(mitPl[0], 'past', 'pl').answer + ' | ' + bau(SB_ITEMS.find(i => i.dePl === 'Ich denke an die wichtigen Tage.'), 'future', 'pl').answer;
    out.sg = SB_ITEMS.filter(i => i.type === 'sentence' || i.type === 'prepsentence').filter(i => { const t = bau(i, 'present', 'sg'); return t.promptDe !== i.de; }).length;
    // Zahl-Schalter sichtbar, Pool bei „Plural“ nur Sätze mit dePl, bei „Beide“ gemischt
    setWgType('sentence'); out.sichtbar = document.getElementById('sb-num-field').style.display !== 'none';
    setWgType('nebensatz'); out.modalVersteckt = document.getElementById('sb-num-field').style.display === 'none';
    setWgType('modal'); out.modalSichtbar = document.getElementById('sb-num-field').style.display !== 'none';
    setWgType('prepsentence'); setSbNumber('pl'); wgState.tense = 'present';
    const gesehen = new Set(), ohne = [];
    for (let i = 0; i < 40; i++) { const sb = sbPick('prepsentence'); gesehen.add(sb.dePl); if (!sb.dePl) ohne.push(sb.de); }
    out.nurPl = ohne; out.plVielfalt = gesehen.size;
    setSbNumber('both'); const zahlen = new Set();
    for (let i = 0; i < 40; i++) { const sb = SB_ITEMS.find(x => x.dePl === 'Ich lese neue Bücher.'); wgState.type = 'sentence'; zahlen.add(WG_BUILDERS.sentence(sb).promptDe); }
    out.beide = zahlen.size;
    // Stoffwort ohne Plural bleibt bei „Beide“ im Singular
    const brot = SB_ITEMS.find(x => x.noun === 'хлеб' && x.type === 'sentence');
    out.brot = [...new Set(Array.from({ length: 20 }, () => WG_BUILDERS.sentence(brot).answer))];
    // Auswahl: Zahl-Zeile erscheint auch mit Ganzer Satz allein
    wgState.sbAuswahl = true; wgState.sbSel = 'sentence:present'; sbAuswahlSync();
    out.auswahlZahl = document.getElementById('sb-num-field').style.display !== 'none';
    wgState.sbAuswahl = false;
    // fertige Sätze mit Pluralsatz
    // Sätze mit Zeiten (30.11.): ru/ruPl als { present, past, future } – hier das Präsens
    const pr = x => (x && typeof x === 'object') ? x.present : x;
    const fest = SB_ITEMS.filter(i => i.ruPl).map(i => Object.assign({}, i, { ruP: pr(i.ru), ruPlP: pr(i.ruPl), dePlP: pr(i.dePl) }));
    out.festAnzahl = ['dative', 'question', 'modal', 'imperative', 'rede'].map(t => fest.filter(i => i.type === t).length).join();
    out.festFalsch = fest.map(i => { wgState.type = i.type; wgState.sbNumber = 'pl'; wgState.tense = 'present'; const t = WG_BUILDERS.fixed(i);
      const okBloecke = i.fest || !sbFixedBlocks(i.parts, i.ruP.replace(/,?\s*пожалуйста,?/i, '').trim()) || !!sbFixedBlocks(i.parts, i.ruPlP.replace(/,?\s*пожалуйста,?/i, '').trim());
      return t.answer === i.ruPlP && t.promptDe === i.dePlP && t.alt.length > 0 && okBloecke ? '' : i.ruPlP + ' → ' + t.answer + ' / ' + t.promptDe + ' / Blöcke ' + okBloecke; }).filter(Boolean);
    out.festSg = fest.filter(i => { wgState.type = i.type; wgState.sbNumber = 'sg'; wgState.tense = 'present'; return WG_BUILDERS.fixed(i).answer !== i.ruP; }).map(i => i.ruP);
    const dai = fest.find(i => i.ruPlP === 'Дай мне книги'); wgState.type = 'imperative'; wgState.sbNumber = 'pl';
    out.daiAlt = WG_BUILDERS.fixed(dai).alt.includes('Дай книги мне');
    out.hintPl = (() => { const x = fest.find(i => i.ruPlP === 'Сколько стоят билеты'); wgState.type = 'question'; return WG_BUILDERS.fixed(x).hint; })();
    // „Plural“ bei Aufforderung: nur Sätze mit ruPl
    setWgType('imperative'); setSbNumber('pl'); const ohneImp = [];
    for (let i = 0; i < 40; i++) { const x = sbPick('imperative'); if (!x.ruPl) ohneImp.push(x.ru); }
    out.impNurPl = ohneImp;
    setSbNumber('sg');
    return out;
  });
  ok('22 + 9 Sätze mit Plural, Zeiten vollständig', r.anzahl.join() === '22,9' && !r.futFehlt.length, [r.anzahl, r.futFehlt]);
  const falsch = r.ru.map((x, i) => x === ERWARTET[i] ? '' : x + ' ≠ ' + ERWARTET[i]).filter(Boolean);
  ok('russische Pluralsätze wie bestätigt', !falsch.length && r.ru.length === 31, falsch);
  ok('deutscher Satz je Zeit aus dePl/dePlPast/dePlFut', r.de === 0, r.de);
  ok('Vergangenheit/Zukunft im Plural gebildet', r.vergangen === 'я читал новые книги | я буду думать о важных днях' || r.vergangen === 'я читала новые книги | я буду думать о важных днях', r.vergangen);
  ok('Singular unverändert', r.sg === 0, r.sg);
  ok('Zahl-Schalter bei Ganzer Satz und Modalsatz sichtbar, bei Nebensatz nicht', r.sichtbar && r.modalSichtbar && r.modalVersteckt);
  ok('fertige Sätze: 8/6/5/10/1 Pluralsätze (4.12.: +2 Dativ, +1 Modal; 23.12.: +1 Dativ)', r.festAnzahl === '8,6,5,10,1', r.festAnzahl);
  ok('fertige Sätze: Plural = bestätigter Satz, deutsch dePl, Satzglieder tauschbar', !r.festFalsch.length, r.festFalsch);
  ok('fertige Sätze: Singular unverändert', !r.festSg.length, r.festSg);
  ok('Дай мне книги: auch „Дай книги мне“', r.daiAlt);
  ok('Pluralhinweis bei Frage (Verb nach der Sache)', /nach der Sache/.test(r.hintPl), r.hintPl);
  ok('„Plural“ bei Aufforderung: nur Sätze mit Pluralsatz', !r.impNurPl.length, r.impNurPl);
  ok('„Plural“: nur Sätze mit Pluralsatz, mehrere verschiedene', !r.nurPl.length && r.plVielfalt >= 5, [r.nurPl, r.plVielfalt]);
  ok('„Beide“: Singular und Plural gemischt', r.beide === 2, r.beide);
  ok('Stoffwort (хлеб) bleibt im Singular', r.brot.length === 1 && /хлеб$/.test(r.brot[0]), r.brot);
  ok('Auswahl: Zahl-Zeile auch mit Ganzer Satz', r.auswahlZahl);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
