const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Pronomen (3.12., bestätigt): чей in der Deklination und im Possessiv; Umformen: Bereich „свой / его“ (15 Sätze),
// его/её/их-Wendungen im Possessiv (8), Bereich „-то / -нибудь“ (12 + 4 aus PF_REL), ни-Sätze aus „который“ gestrichen
// (IDs der übrigen Sätze unverändert); Tipps bei typischen Fehlern
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const out = {};
    // чей
    out.chej = possessiveData['чей'] && ['masc', 'fem', 'neut', 'plural'].map(g => Object.values(possessiveData['чей'][g]).join(',')).join(' | ');
    setAppView('grammar'); openPronoun();
    out.chejOption = [...document.getElementById('pronoun-select').options].some(o => o.value === 'чей');
    document.getElementById('pronoun-select').value = 'чей'; setPronounGender('fem');
    out.chejTabelle = [...document.querySelectorAll('#pronoun-grid .conj-input')].map(i => i.dataset.answer).join(',');
    // Umformen
    openPronForm();
    const tasks = { svoj: pfSvojTasks(), ego: pfEgoTasks(), toni: pfToNibudTasks(), rel: pfRelTasks() };
    out.anzahl = [tasks.svoj.length, tasks.ego.length, tasks.toni.length, tasks.rel.filter(t => t.typ === 'rel').length].join();
    out.relIds = tasks.rel.map(t => t.id + '=' + t.answer).join(' ');
    out.niWeg = tasks.rel.filter(t => /^ни/.test(t.answer)).length;
    out.total = pronFormTotal();
    const pruefe = (t, eingabe) => { pronFormState.current = t; pronFormState.answered = false; pronFormState.lastInput = '';
      document.getElementById('pronform-input').value = eingabe; checkPronForm();
      return { ok: /^Richtig/.test(document.getElementById('pronform-result').textContent), tipp: (document.querySelector('#pronform-result .case-tipp') || {}).textContent || '' }; };
    out.alleRichtig = [...tasks.svoj, ...tasks.ego, ...tasks.toni].filter(t => !pruefe(t, t.answer.toLowerCase()).ok).map(t => t.id);
    const svoj = id => tasks.svoj.find(t => t.id === id);
    out.tipps = [pruefe(svoj('svoj:0'), 'его').tipp, pruefe(svoj('svoj:1'), 'свою').tipp, pruefe(svoj('svoj:3'), 'Своя').tipp,
      pruefe(tasks.ego[0], 'егого брата').tipp, pruefe(tasks.ego[2], 'с ими друзьями').tipp,
      pruefe(tasks.toni[0], 'кто-нибудь').tipp, pruefe(tasks.toni[1], 'кто-то').tipp, pruefe(tasks.ego[0], 'его брат').tipp];
    // Bereiche: Knöpfe, Speicher, Alle ohne B1-Bereiche
    setPronFormScope('svoj'); const typen = new Set(); for (let i = 0; i < 20; i++) { restartPronForm(); typen.add(pronFormState.current.typ); }
    out.nurSvoj = [...typen].join();
    out.gespeichert = (loadState ? null : null, JSON.parse(localStorage.getItem(TOOL_SETTINGS_KEY) || '{}').pfScope);
    setPronFormScope('tonibud'); const tn = new Set(); for (let i = 0; i < 60; i++) tn.add(buildPronFormTask().id); restartPronForm();
    out.toniVielfalt = tn.size; out.toniSatzKlasse = !!document.querySelector('#pronform-q .pf-satz');
    setPronFormScope('all'); const alle = new Set(); for (let i = 0; i < 200; i++) alle.add(buildPronFormTask().typ);
    out.alle = [...alle].sort().join();
    setPronFormScope('poss'); let ego = 0; for (let i = 0; i < 200; i++) if (buildPronFormTask().ego) ego++;
    out.egoAnteil = ego;
    setPronFormScope('all');
    out.knoepfe = ['svoj', 'rel', 'tonibud'].map(x => (document.getElementById('pronform-scope-' + x) || {}).textContent).join(' | ');
    out.stufen = ['svoj', 'tonibud'].map(x => (document.getElementById('pronform-scope-' + x).querySelector('.lvl-tag, .level-tag, small') || {}).textContent || document.getElementById('pronform-scope-' + x).textContent).join(' | ');
    out.info = document.getElementById('pronform-info-panel').textContent;
    return out;
  });
  ok('чей: alle Formen wie bestätigt', r.chej === 'чей,чьего,чьему,чей,чьим,чьём | чья,чьей,чьей,чью,чьей,чьей | чьё,чьего,чьему,чьё,чьим,чьём | чьи,чьих,чьим,чьи,чьими,чьих', r.chej);
  ok('чей in der Deklination wählbar, Tabelle weiblich', r.chejOption && /чья,чьей,чьей,чью/.test(r.chejTabelle), [r.chejOption, r.chejTabelle]);
  ok('Umformen: 15 свой/его, 8 его/её/их, 16 -то/-нибудь, 12 который/некого', r.anzahl === '15,8,16,12', r.anzahl);
  ok('ни-Sätze gestrichen, IDs der übrigen unverändert (некого = rel:14, кто-то = rel:16)', r.niWeg === 0 && /rel:14=некого/.test(r.relIds) && /rel:16=кто-то/.test(r.relIds) && /rel:9=которому/.test(r.relIds), r.relIds);
  ok('alle neuen Aufgaben mit ihrer Lösung richtig (auch klein geschrieben)', !r.alleRichtig.length, r.alleRichtig);
  ok('Tipp свой: gehört dem Subjekt', /dem Subjekt des Satzes → свой/.test(r.tipps[0]), r.tipps[0]);
  ok('Tipp его: gehört einem anderen', /einem anderen → его/.test(r.tipps[1]), r.tipps[1]);
  ok('Tipp Subjekt: nie свой', /Im Subjekt selbst steht nie свой/.test(r.tipps[2]), r.tipps[2]);
  ok('Tipp его/её/их unverändert', /ändern sich nie/.test(r.tipps[3]) && /ändern sich nie/.test(r.tipps[4]), r.tipps.slice(3, 5));
  ok('Tipp -то / -нибудь', /^-то:/.test(r.tipps[5]) && /^-нибудь:/.test(r.tipps[6]), r.tipps.slice(5, 7));
  ok('kein Tipp, wenn его stimmt und nur das Substantiv falsch ist', r.tipps[7] === '', r.tipps[7]);
  ok('Bereich свой / его allein, gespeichert', r.nurSvoj === 'svoj' && r.gespeichert === 'svoj', [r.nurSvoj, r.gespeichert]);
  ok('Bereich -то / -нибудь: Satzaufgaben, mehrere verschiedene', r.toniVielfalt >= 8 && r.toniSatzKlasse, [r.toniVielfalt, r.toniSatzKlasse]);
  ok('„Alle“: свой / его dabei, B1-Bereiche nicht', r.alle === 'case,extra,poss,prep,svoj', r.alle);
  ok('Possessiv: etwa jede vierte Aufgabe его/её/их', r.egoAnteil > 25 && r.egoAnteil < 85, r.egoAnteil);
  ok('Knöpfe benannt', r.knoepfe.includes('свой / его') && r.knoepfe.includes('который · некого') && r.knoepfe.includes('-то / -нибудь'), r.knoepfe);
  ok('Erklärtext: свой / его, -то / -нибудь, чей, kein „который · никто“ mehr', /свой \/ его:/.test(r.info) && /-то \/ -нибудь \(B1\):/.test(r.info) && /чей \(wessen\)/.test(r.info) && !/который · никто/.test(r.info));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
