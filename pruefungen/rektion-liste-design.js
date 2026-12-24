const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Rektion-Liste übersichtlicher (28.11.): Reihenfolge Gen · Dat · Akk · Instr · Präpositionen (nur in der Liste),
// zwei Spalten, Vergleich nur als deutsche Wendung und nur bei ≠, „≠“ als oranger Rand, Endung im Beispiel hervorgehoben,
// Fragewörter im Abschnittskopf, Sprungleiste bricht um und zählt, Legende für die Punkte; Handy und dunkle Ansicht
const { chromium } = require('playwright');
const RK_N = 127;   // 24.12.: +45 Verben
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i || '']);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  await p.waitForTimeout(300); await p.evaluate(() => { rektionState.mitFest = true; });   // 24.12.: Verben mit festem Fall hier mit dabei
  const r = await p.evaluate(() => {
    const out = {}; setAppView('grammar'); openRektion(); openRektionList();
    const ov = document.getElementById('overlay-rektionlist');
    const zeile = v => [...ov.querySelectorAll('.rkl-row')].find(z => z.querySelector('.rkl-v').firstChild.textContent === v);
    out.reihe = [...ov.querySelectorAll('.rkl-group')].slice(0, 5).map(g => g.id.replace('rkl-g-', '')).join(',');
    out.optionen = RK_OPTIONS.slice(0, 4).map(o => o.k).join(',');   // Antworttasten unverändert
    out.sprung = [...ov.querySelectorAll('#rektion-list-sprung button')].slice(0, 3).map(x => x.textContent).join('|');
    out.sprungN = [...ov.querySelectorAll('#rektion-list-sprung button')].map(x => +x.querySelector('.rkl-sprung-n').textContent).reduce((a, c) => a + c, 0);
    out.sprungStil = getComputedStyle(document.getElementById('rektion-list-sprung')).flexWrap;
    out.frage = ['Dat', 'Instr', 'Akk', 'kDat', 'vAkk'].map(k => document.querySelector('#rkl-g-' + k + ' .rkl-frage').textContent);
    out.titel = document.querySelector('#rkl-g-Dat .rkl-title').textContent;
    const z = zeile('ждать'); out.zwei = z ? [...z.children].map(c => c.className).join(',') : '';
    out.links = z.querySelector('.rkl-links').textContent; out.rechts = z.querySelector('.rkl-rechts .rkl-bsp') && z.querySelector('.rkl-rechts .rkl-vgl') ? 'ja' : 'nein';
    out.vgl = ['ждать', 'благодарить', 'думать'].map(v => zeile(v).querySelector('.rkl-vgl-t').textContent);
    out.gleich = ['просить', 'искать', 'любить', 'помогать'].map(v => !!zeile(v).querySelector('.rkl-vgl'));
    out.hinweis = (zeile('нравиться').querySelector('.rkl-vgl-t') || {}).textContent;
    out.rand = [getComputedStyle(zeile('ждать')).borderLeftColor, getComputedStyle(zeile('помогать')).borderLeftColor, zeile('ждать').querySelector('.rkl-anders').textContent];
    out.andersZahl = [ov.querySelectorAll('.rkl-row.anders').length, RK_VERBS.filter(rkAnders).length];
    out.kurz = [...ov.querySelectorAll('.rkl-vgl-t')].filter(x => / – |Russisch|im Deutschen/.test(x.textContent)).length;
    const bsp = zeile('помогать').querySelector('.rkl-bsp'); out.endung = [bsp.textContent, (bsp.querySelector('.rkl-end') || {}).textContent];
    out.endungen = ov.querySelectorAll('.rkl-end').length;
    out.legende = (ov.querySelector('.rkl-legende') || {}).textContent; out.punkte = ov.querySelectorAll('.rkl-legende .rk-dot').length;
    const R0 = s => z.querySelector(s).getBoundingClientRect();
    out.hoehe = Math.round(z.getBoundingClientRect().height); out.spalten = R0('.rkl-bsp').left > R0('.rkl-v').right && Math.abs(R0('.rkl-bsp').top - R0('.rkl-v').top) < 6;
    // Sprung landet unter der Leiste
    rkListSprung('naAkk'); const sp = document.getElementById('rektion-list-sprung').getBoundingClientRect(), g = document.getElementById('rkl-g-naAkk').getBoundingClientRect();
    out.landung = Math.round(g.top - sp.bottom);
    setRektionListSort('abc'); out.abc = [ov.querySelectorAll('.rkl-fall').length, RK_VERBS.length, ov.querySelectorAll('.rkl-vgl').length]; setRektionListSort('fall');
    return out;
  });
  ok('Liste: Genitiv · Dativ · Akkusativ · Instrumental, dann Präpositionen; Antworttasten unverändert', r.reihe === 'Gen,Dat,Akk,Instr,oPraep' && r.optionen === 'Akk,Gen,Dat,Instr', r.reihe + ' / ' + r.optionen);
  ok('Sprungleiste: gleiche Reihenfolge, mit Anzahl, bricht um', /^Gen\. \d+\|Dat\. \d+\|Akk\. \d+$/.test(r.sprung) && r.sprungN === RK_N && r.sprungStil === 'wrap', r.sprung + ' ' + r.sprungN + ' ' + r.sprungStil);
  ok('Abschnittskopf mit Fragewörtern, Titel unverändert', r.frage.join('|') === 'кому? чему?|кем? чем?|кого? что?|к кому? к чему?|в кого? во что?' && r.titel === 'Dativ', r.frage.join('|') + ' ' + r.titel);
  ok('Zeile: zwei Spalten (links Verb + Übersetzung, rechts Beispiel + Vergleich) und Punkt', /^rkl-links,rkl-rechts,rkl-st/.test(r.zwei) && r.rechts === 'ja' && r.spalten && r.hoehe <= 62, JSON.stringify([r.zwei, r.links, r.hoehe, r.spalten]));
  ok('Vergleich nur als deutsche Wendung', r.vgl.join('|') === 'dt. warten auf + Akk.|dt. jemandem danken (Dat.)|dt. denken an + Akk.' && r.kurz === 0, r.vgl.join('|') + ' ' + r.kurz);
  ok('Gleiche Rektion wie im Deutschen: keine Vergleichszeile; Hinweis bei нравиться bleibt', r.gleich.every(x => !x) && r.hinweis === 'das, was gefällt, ist Subjekt', JSON.stringify([r.gleich, r.hinweis]));
  ok('„≠“ als oranger Rand mit kleinem Zeichen, bei allen abweichenden Verben', r.rand[0] !== r.rand[1] && r.rand[2] === '≠' && r.andersZahl[0] === r.andersZahl[1], JSON.stringify([r.rand, r.andersZahl]));
  ok('Endung im Beispiel hervorgehoben (маме → е)', r.endung[0] === 'помогать маме' && r.endung[1] === 'е' && r.endungen > 50, JSON.stringify([r.endung, r.endungen]));
  ok('Legende für die Punkte', r.punkte === 4 && /neu/.test(r.legende) && /sicher/.test(r.legende) && /anders als im Deutschen/.test(r.legende), r.legende);
  ok('Sprungmarke: Abschnitt beginnt direkt unter der Leiste', r.landung >= 0 && r.landung < 12, r.landung);
  ok('А–Я: Fall-Marke in jeder Zeile', r.abc[0] === r.abc[1] && r.abc[2] === r.abc[1], JSON.stringify(r.abc));
  // Handy und dunkle Ansicht
  for (const dunkel of [false, true]) {
    const ctx = await b.newContext({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true, colorScheme: dunkel ? 'dark' : 'light' }); const m = await ctx.newPage(); m.on('pageerror', e => errs.push(e.message));
    await m.goto('file://' + APP_PATH); await m.waitForTimeout(400);
    await m.waitForTimeout(300); await m.evaluate(() => { rektionState.mitFest = true; });   // 24.12.: Verben mit festem Fall hier mit dabei
    const h = await m.evaluate(d => { if (d) document.documentElement.setAttribute('data-theme', 'dark'); setAppView('grammar'); openRektion(); openRektionList();
      const z = [...document.querySelectorAll('#overlay-rektionlist .rkl-row')].find(x => /^звонить/.test(x.textContent)), R = s => z.querySelector(s).getBoundingClientRect();
      const farbe = s => getComputedStyle(document.querySelector(s)).color, hg = getComputedStyle(document.querySelector('#overlay-rektionlist .overlay-box')).backgroundColor;
      const hell = c => { const [r, g, b] = c.match(/\d+/g).map(Number); return 0.299 * r + 0.587 * g + 0.114 * b; };
      return { spalten: R('.rkl-bsp').left > R('.rkl-v').left + 60, ueber: document.documentElement.scrollWidth - innerWidth, hoehe: Math.round(z.getBoundingClientRect().height),
        sprung: getComputedStyle(document.getElementById('rektion-list-sprung')).position, kontrast: Math.abs(hell(farbe('#overlay-rektionlist .rkl-v')) - hell(hg)) > 100 && Math.abs(hell(farbe('#overlay-rektionlist .rkl-vgl')) - hell(hg)) > 60 };
    }, dunkel);
    ok((dunkel ? 'Dunkel' : 'Handy') + ': zwei Spalten, kein Überlauf, Zeile kompakt, Sprungleiste rollt mit, lesbarer Kontrast', h.spalten && h.ueber <= 0 && h.hoehe <= 80 && h.sprung === 'static' && h.kontrast, JSON.stringify(h));
    await ctx.close();
  }
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
