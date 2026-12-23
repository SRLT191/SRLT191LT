const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (22.12.): gebeugte Fragewörter in der Erklärung (о чём ← что: Präpositiv – nach о), чем als „als“ ohne Erklärung;
// bei Zahl „Plural“ sind Unterarten ohne Pluralsätze ausgegraut mit „kein Plural“
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const erk = s => String(sbErklaerung(s.split(' '))).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ');
    const out = { s: {} };
    ['О чём они будут говорить', 'С кем ты живёшь', 'Кому ты звонишь', 'Кого ты ждёшь', 'Чем ты занимаешься', 'Он старше, чем я', 'О ком ты думаешь'].forEach(s => { out.s[s] = erk(s); });
    setAppView('grammar'); openSentenceBuild(); if (wgState.sbAuswahl) toggleSbAuswahl(); setWgType('negation');
    const knoepfe = () => [...document.querySelectorAll('#sb-unter-switcher .mode-btn')].map(x => x.textContent);
    setSbNumber('pl'); out.pl = knoepfe(); setSbNumber('both'); out.beide = knoepfe(); setSbNumber('sg');
    return out;
  });
  const s = r.s;
  ok('о чём: чём ← что, Präpositiv nach о', /чём ← что: Präpositiv – nach о/.test(s['О чём они будут говорить']), s['О чём они будут говорить']);
  ok('с кем: кем ← кто, Instrumental nach с', /кем ← кто: Instrumental – nach с/.test(s['С кем ты живёшь']), s['С кем ты живёшь']);
  ok('кому: Dativ wegen звонить', /Кому ← кто: Dativ – звонить verlangt den Dativ/.test(s['Кому ты звонишь']), s['Кому ты звонишь']);
  ok('кого: Akkusativ belebt wegen ждать', /Кого ← кто: Akkusativ \(belebt: wie der Genitiv\) – ждать/.test(s['Кого ты ждёшь']), s['Кого ты ждёшь']);
  ok('чем am Satzanfang: Instrumental', /Чем ← что: Instrumental/.test(s['Чем ты занимаешься']), s['Чем ты занимаешься']);
  ok('чем als „als“: keine Fragewort-Erklärung', !/чем ←/.test(s['Он старше, чем я']), s['Он старше, чем я']);
  ok('о ком: Präpositiv nach о', /ком ← кто: Präpositiv – nach о/.test(s['О ком ты думаешь']), s['О ком ты думаешь']);
  // 23.12.: нет + Genitiv hat jetzt Pluralsätze
  ok('Plural: не + Verb und ни-Wörter „kein Plural“, нет + Genitiv und у … нет nicht', r.pl.filter(x => /kein Plural/.test(x)).length === 2 && !/kein Plural/.test(r.pl[1]) && !/kein Plural/.test(r.pl[3]), r.pl);
  ok('Beide: kein Hinweis', r.beide.every(x => !/kein Plural/.test(x)), r.beide);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
