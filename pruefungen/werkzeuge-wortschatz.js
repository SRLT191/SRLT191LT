const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Grammatikwerkzeuge gegen den Wortschatz (20.12.): Präpositionen-Drill und Bewegungsverben decken den Wortschatz ab,
// Rektion nur Wörter aus dem Wortschatz (bis auf 6 ältere Verben, Entscheidung offen); dazu die Ergänzungen vom 20.12.:
// Konjugieren (умирать/умереть, садиться/сесть, принимать/принять, звать/позвать, исчезать/исчезнуть, дуть), Aspektpaare (+13),
// Substantiv-Deklination (unveränderlich, небеса, господа, хозяева, колени, плечи, -ий), друг друга, Rektion (+6), Kurzformen (+16)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {}, clean = h => h.replace(/\s*\(.*?\)/g, '').trim();
    const karten = Object.keys(vocab).flatMap(c => getAllWordsOfCat(c)), haelften = new Set(karten.flatMap(k => k.ru.split(' / ').map(clean)));
    // Präpositionen: jede Karte der Kategorie im Drill
    const drill = new Set(PREP_CASES.map(x => x.prep));
    out.prep = getAllWordsOfCat('Präpositionen').filter(k => !k.ru.split(' / ').map(clean).some(h => drill.has(h))).map(k => k.ru);
    out.prepWs = [...drill].filter(x => !haelften.has(x));
    // Bewegungsverben im Wortschatz
    out.motion = Object.keys(motionData).flatMap(k => k.split(' / ')).filter(v => !haelften.has(v));
    // Rektion: nur Wörter aus dem Wortschatz (6 ältere Verben stehen noch aus)
    const ALT = ['зависеть', 'отказываться', 'готовиться', 'голосовать', 'состоять', 'сердиться'];
    out.rk = RK_VERBS.map(x => x.v).filter(v => !haelften.has(v) && !ALT.includes(v));
    const RKN = { 'восхищаться': 'Instr', 'являться': 'Instr', 'наблюдать': 'zaInstr', 'шутить': 'nadInstr', 'соглашаться': 'sInstr', 'учить': 'Dat' };
    out.rkNeu = Object.entries(RKN).filter(([v, r]) => !RK_VERBS.some(x => x.v === v && x.r === r && (x.n || []).every(n => nounHas(n, 'sg')))).map(([v]) => v);
    out.zaInstr = !!rkOpt('zaInstr') && RKL_FRAGE.zaInstr === 'за кем? за чем?' && rkPrep('за', nounDeclensionData['сосед'].sg['Instr.']) + ' ' + nounDeclensionData['сосед'].sg['Instr.'] === 'за соседом';
    // Konjugieren: Tabellen vollständig, vollendete Sonderformen
    const P = ['я', 'ты', 'он / она / оно', 'мы', 'вы', 'они'], V = ['он', 'она', 'оно', 'они'];
    const voll = d => P.every(k => d.nonPast[k]) && V.every(k => d.past[k]) && d.imperative && d.imperative['ты'] && d.imperative['вы'];
    out.konj = ['умирать', 'садиться', 'принимать', 'звать', 'исчезать', 'дуть'].filter(v => !conjugationData[v] || !voll(conjugationData[v]) || !P.every(k => conjugationData[v].future[k]));
    const PF = { 'умирать': ['умереть', 'умру', 'умер'], 'садиться': ['сесть', 'сяду', 'сел'], 'принимать': ['принять', 'приму', 'принял'], 'звать': ['позвать', 'позову', 'позвал'], 'исчезать': ['исчезнуть', 'исчезну', 'исчез'] };
    out.pf = Object.entries(PF).filter(([i, [pf, ya, on]]) => !(aspectData[i] && aspectData[i].pf === pf && voll(aspectData[i]) && aspectData[i].nonPast['я'] === ya && aspectData[i].past['он'] === on && conjPfVerben().includes(i))).map(([i]) => i);
    out.konjInhalt = [conjugationData['звать'].nonPast['я'], conjugationData['садиться'].nonPast['я'], conjugationData['дуть'].nonPast['ты']].join();
    // Aspektpaare
    const AP = aspectPairs(), PAARE = { 'учить': 'выучить', 'считать': 'посчитать', 'хранить': 'сохранить', 'делить': 'разделить', 'резать': 'разрезать', 'стирать': 'постирать',
      'ругать': 'отругать', 'кипеть': 'вскипеть', 'цвести': 'расцвести', 'мёрзнуть': 'замёрзнуть', 'вязать': 'связать', 'тренировать': 'натренировать', 'дуть': 'подуть' };
    out.asp = Object.entries(PAARE).filter(([i, pf]) => !AP[i] || AP[i].pf !== pf || !AP[i].de).map(([i]) => i);
    // Substantive
    const N = { 'кофе': ['кофе', '—'], 'метро': ['метро', '—'], 'небо': ['неба', 'небеса'], 'чудо': ['чуда', 'чудеса'], 'господин': ['господина', 'господа'], 'хозяин': ['хозяина', 'хозяева'],
      'колено': ['колена', 'колени'], 'плечо': ['плеча', 'плечи'], 'пролетарий': ['пролетария', 'пролетарии'] };
    out.nomen = Object.entries(N).filter(([n, [gen, pl]]) => !nounDeclensionData[n] || nounDeclensionData[n].sg['Gen.'] !== gen || nounDeclensionData[n].pl['Nom.'] !== pl || !haelften.has(n)).map(([n]) => n);
    out.praepIi = nounDeclensionData['пролетарий'].sg['Präp.'] === 'пролетарии';
    out.unveraendert = !nounHas('кофе', 'pl') && nounHas('кофе', 'sg') && !numNounNouns().includes('кофе');
    // друг друга: im Werkzeug Pronomen, nicht in „Pronomen umformen“
    const dd = pronounExtraData['друг друга'];
    out.dd = !!dd && dd.forms['Dat.'] === 'друг другу' && dd.forms['Präp.'] === 'друг о друге' && pronounEntry('друг друга').kind === 'simple' && !pfExtraTasks().some(t => t.from.includes('друг'));
    // Kurzformen
    const KF = { 'странный': 'странен', 'известный': 'известен', 'страшный': 'страшен', 'прекрасный': 'прекрасен', 'долгий': 'долог', 'тихий': 'тих', 'огромный': 'огромен', 'прямой': 'прям',
      'равный': 'равен', 'целый': 'цел', 'близкий': 'близок', 'далёкий': 'далёк', 'счастливый': 'счастлив', 'глупый': 'глуп', 'спокойный': 'спокоен', 'добрый': 'добр' };
    const items = adjFormItems();
    out.kurz = Object.entries(KF).filter(([a, m]) => (items.find(x => x.id === 'short:' + a + ':masc') || {}).answer !== m || !haelften.has(a)).map(([a]) => a);
    out.kurzDe = Object.keys(KF).filter(a => !((declensionData[a] || {}).de || (ADJ_FORMS[a] || {}).de));
    out.steig = [(items.find(x => x.id === 'comp:близкий') || {}).answer, (items.find(x => x.id === 'comp:долгий') || {}).answer].join();
    return out;
  });
  ok('Präpositionen: jede Karte im Drill, jede Drill-Präposition im Wortschatz', !r.prep.length && !r.prepWs.length, [r.prep, r.prepWs]);
  ok('Bewegungsverben im Wortschatz', !r.motion.length, r.motion);
  ok('Rektion: nur Wörter aus dem Wortschatz (bis auf 6 ältere)', !r.rk.length, r.rk);
  ok('Rektion: 6 neue Verben mit Rektion und Substantiven', !r.rkNeu.length, r.rkNeu);
  ok('Rektion: neue Auswahl за + Instr.', r.zaInstr);
  ok('Konjugieren: 6 neue Tabellen vollständig', !r.konj.length && r.konjInhalt === 'зову,сажусь,дуешь', [r.konj, r.konjInhalt]);
  ok('Konjugieren: vollendete Sonderformen (умру, сяду, приму, позову, исчез)', !r.pf.length, r.pf);
  ok('Aspektpaare: 13 neue Partner', !r.asp.length, r.asp);
  ok('Substantive: 9 Sonderfälle, alle im Wortschatz', !r.nomen.length, r.nomen);
  ok('Substantive: -ий mit Präp. -ии, unveränderlich ohne Plural (nicht in Zahl + Substantiv)', r.praepIi && r.unveraendert);
  ok('друг друга im Werkzeug Pronomen', r.dd);
  ok('Kurzformen: 16 neue Adjektive mit Bedeutung', !r.kurz.length && !r.kurzDe.length, [r.kurz, r.kurzDe]);
  ok('Steigerung: ближе, дольше', r.steig === 'ближе,дольше', r.steig);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
