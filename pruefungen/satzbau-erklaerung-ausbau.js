const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau-Erklärung (26.12.): Satzmuster, wörtlich, wichtigste Zeile zuerst, Bezug zum eigenen Fehler, Wortstellung, „Zukunft“,
// höchstens 4 Zeilen + „mehr“, Wörter ohne Formentabelle, Links zu den Werkzeugen
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const o = {}; setAppView('grammar'); openSentenceBuild(); if (wgState.sbAuswahl) toggleSbAuswahl();
    const mit = (typ, ru) => { setWgType(typ); const it = SB_ITEMS.find(i => (typeof i.ru === 'object' ? i.ru.present : i.ru) === ru); sbState.currentId = sbItemId(it); const d = document.createElement('div'); d.innerHTML = sbErklaerung(ru.split(' ')); return d; };
    const txt = d => d.textContent.replace(/\s+/g, ' ');
    let d = mit('dative', 'Ему холодно');
    o.muster = txt(d.querySelector('.sb-muster') || d); o.woert = txt(d.querySelector('.sb-woertlich') || d);
    d = mit('negation', 'Здесь нет музея'); o.fokus = txt(d.querySelector('.sb-fokus') || d); o.ersteZeile = d.querySelector('.sb-erkl > span:not(.sb-muster):not(.sb-woertlich)') === d.querySelector('.sb-fokus');
    d = mit('question', 'Знаешь ли ты ответ'); o.li = txt(d);
    d = mit('nebensatz', 'Я не помню, закрыл ли я дверь'); o.komma = txt(d);
    d = mit('rede', 'Друг написал, что живёт в Москве'); o.chto = txt(d);
    d = mit('nebensatz', 'Когда я приду домой, я позвоню тебе'); o.zuk = txt(d); o.links = [...d.querySelectorAll('.sb-link')].map(x => x.textContent);
    o.mehr = !!d.querySelector('details.sb-mehr') === (d.querySelectorAll('.sb-erkl > span:not(.sb-muster):not(.sb-woertlich):not(.sb-stellung):not(.sb-links)').length === 4);
    d = mit('dative', 'Мне нужна помощь'); o.unb = txt(d);
    setWgType('sentence'); o.unb2 = txt((() => { const x = document.createElement('div'); x.innerHTML = sbErklaerung('Я слушаю музыку'.split(' ')); return x; })());
    o.tipp = sbTipps('Я читаю книга', ['Я', 'читаю', 'книгу']).join(' | ');
    return o;
  });
  ok('Muster: Person im Dativ + Zustandswort', /Muster: Person im Dativ \+ Zustandswort auf -о/.test(r.muster), r.muster);
  ok('wörtlich: „mir ist kalt …“', /wörtlich: „mir ist kalt/.test(r.woert), r.woert);
  ok('wichtigste Zeile hervorgehoben und oben (нет → Genitiv)', /музея ← музей: Genitiv – nach нет/.test(r.fokus) && r.ersteZeile, [r.fokus, r.ersteZeile]);
  ok('Wortstellung: ли hinter dem erfragten Wort', /ли steht direkt hinter dem Wort, nach dem gefragt wird \(hier: Знаешь\)/.test(r.li), r.li);
  ok('Wortstellung: Komma vor что', /Vor что steht im Russischen immer ein Komma/.test(r.chto), r.chto);
  ok('Zukunft statt Futur', /Zukunft, ich-Form/.test(r.zuk) && !/Futur/.test(r.zuk), r.zuk);
  ok('Links zu den Werkzeugen (Aspekt)', r.links.includes('Aspekt'), r.links);
  ok('Wort ohne Formentabelle: Fall aus dem Verb (музыку)', /музыку: Akkusativ – слушать verlangt den Akkusativ/.test(r.unb2), r.unb2);
  ok('Fehlerbezug: Du hast … geschrieben – richtig ist …, weil …', /Du hast „книга“ geschrieben \(Nominativ\) – richtig ist „книгу“ \(Akkusativ\), weil читать den Akkusativ verlangt/.test(r.tipp), r.tipp);
  // Link öffnet das Werkzeug
  const offen = await p.evaluate(() => { const btn = [...document.querySelectorAll('.sb-link')][0]; const d = document.createElement('div'); document.body.appendChild(d); d.innerHTML = '<span class="sb-erkl"><span class="sb-links"><button type="button" class="sb-link" onclick="openRektion()">Rektion</button></span></span>'; d.querySelector('button').click(); const el = document.getElementById('overlay-rektion'); return !!el && getComputedStyle(el).display !== 'none'; });
  ok('Link „Rektion“ öffnet das Rektions-Werkzeug', offen, offen);
  ok('keine JS-Fehler', !errs.length, errs);
  R.forEach(x => console.log(x.join(' '))); const f = R.filter(x => x[0] === 'XX ').length;
  console.log(`\n${R.length - f}/${R.length} bestanden`); await b.close(); process.exit(f ? 1 : 0);
})();
