const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Pronomen · ни-Wörter (29.11.): Verneint antworten (16 bestätigte Sätze), Form bilden (никто/ничто, mit Präposition),
// Liste im ⋯-Menü; weibliche Form und alt-Antworten gelten (3.12.); Tipps (не vergessen, не ohne Verb, Präposition zwischen ни und Pronomen); Satzzeichen zählen nicht
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 1300, height: 900 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  await p.evaluate(() => { setAppView('grammar'); showGrammarCategory('pron'); });
  await p.click('#gchip-ni');
  const r = await p.evaluate(() => {
    const out = {};
    out.offen = document.getElementById('overlay-ni').classList.contains('open');
    out.stufe = GRAMMAR_TOOL_LEVEL.ni; out.kat = GRAMMAR_TOOL_CAT.ni;
    out.total = niTotal(); out.anzahl = [NI_ANTWORTEN.length, NI_FORMEN.length];
    out.kopf = document.getElementById('gtp-ni').textContent;
    out.quelle = grammarToolSources().ni[1];
    const ids = niTasks().map(t => t.id); out.idsEindeutig = new Set(ids).size === ids.length;
    // Karten: jedes geübte ни-Wort und jedes Wort der Liste steht im Wortschatz
    out.ohneKarte = [...new Set([...NI_ANTWORTEN.map(x => x.w), ...NI_LISTE])].filter(w => !findVocabEntry(w));
    // jede Antwort ohne Satzzeichen und klein geschrieben gilt als genau richtig
    out.antworten = niTasks().filter(t => t.typ === 'antwort').map(t => {
      niState.current = t; niState.answered = false; niState.lastInput = '';
      const inp = document.getElementById('ni-input'); inp.value = t.answer.toLowerCase().replace(/[.,]/g, ''); checkNi();
      const res = document.getElementById('ni-result').textContent;
      return /^Richtig/.test(res) && !/Tippfehler/.test(res) ? '' : t.answer + ' → ' + res;
    }).filter(Boolean);
    // weitere richtige Antworten (3.12.): weibliche Vergangenheit bei „Я …“, alt-Feld; jede gilt ohne Tippfehler und bleibt so stehen
    const pruef = (id, val) => { const t = niTasks().find(x => x.id === id); niState.current = t; niState.answered = false; niState.lastInput = '';
      const inp = document.getElementById('ni-input'); inp.value = val; checkNi(); const res = document.getElementById('ni-result').textContent;
      return /^Richtig/.test(res) && !/Tippfehler/.test(res) ? inp.value : 'falsch: ' + res; };
    const idVon = a => 'antwort:' + NI_ANTWORTEN.findIndex(x => x.a === a);
    out.varianten = [pruef(idVon('Я никого не видел.'), 'я никого не видела'), pruef(idVon('Я ничего не купил.'), 'Я ничего не купила.'),
      pruef(idVon('Не пришёл ни брат, ни сестра.'), 'ни брат ни сестра не пришли')];
    out.weiblichZahl = niTasks().filter(t => t.typ === 'antwort' && t.antworten.some(a => / не \S+ла[ .]/.test(a))).length;
    out.formen = niTasks().filter(t => t.typ === 'form').map(t => {
      niState.current = t; niState.answered = false; niState.lastInput = '';
      document.getElementById('ni-input').value = t.answer; checkNi();
      return /^Richtig/.test(document.getElementById('ni-result').textContent) ? '' : t.id;
    }).filter(Boolean);
    const tipp = (id, val) => { const t = niTasks().find(x => x.id === id); niState.current = t; niState.answered = false; niState.lastInput = '';
      document.getElementById('ni-input').value = val; checkNi(); return (document.querySelector('#ni-result .case-tipp') || {}).textContent || ''; };
    out.tipps = [tipp('antwort:1', 'Я никого видел'), tipp('antwort:15', 'Это не ничья сумка'), tipp('antwort:3', 'Я с никем не говорил'),
      tipp('form:о:ничто:Präp.', 'о ничём'), tipp('form:никто:Dat.', 'никого')];
    out.ohneNeHinweis = tipp('antwort:15', 'это ничья сумка');
    // Bereich „Form bilden“ allein, gespeichert
    setNiScope('form'); const typen = new Set(); for (let i = 0; i < 25; i++) { restartNi(); typen.add(niState.current.typ); }
    out.nurForm = [...typen].join(); out.gespeichert = JSON.parse(localStorage.getItem(TOOL_SETTINGS_KEY) || '{}').niScope;
    out.knopf = ['all', 'antwort', 'form'].map(x => document.getElementById('ni-scope-' + x).classList.contains('active')).join();
    setNiScope('all');
    // Hilfe aus → deutsche Entsprechung verborgen
    toggleNiHint(); out.hilfeAus = document.getElementById('ni-de').style.visibility === 'hidden'; toggleNiHint();
    // Aufdecken → Selbstbewertung
    restartNi(); revealNi(); out.aufgedeckt = document.getElementById('ni-input').value === niState.current.answer && !!document.querySelector('#overlay-ni .gt-rate-yes, #ni-result .gt-rate-yes, #overlay-ni [onclick*="gtRate"]');
    // Runde: 15 falsch → Rundenende mit Gruppen
    gtRundeNeu('ni'); for (let i = 0; i < 15; i++) { document.getElementById('ni-input').value = 'xx'; checkNi(); nextNi(); }
    out.ende = (document.querySelector('#ni-q .gt-fehler-gruppen') || {}).textContent || '';
    gtRundeNeu('ni');
    // Liste
    openNiListe();
    const zeilen = [...document.querySelectorAll('#ni-liste-body .ppl-row')];
    out.liste = { offen: document.getElementById('overlay-niliste').classList.contains('open'), n: zeilen.length,
      ohneSatz: zeilen.filter(z => !z.querySelector('.ppl-bsp [lang="ru"]').textContent).map(z => z.querySelector('.ppl-p').textContent),
      laut: zeilen.filter(z => z.querySelector('button')).length,
      ni: (zeilen.find(z => z.querySelector('.ppl-p').textContent === 'ниоткуда') || {}).textContent || '' };
    closeOverlay('overlay-niliste');
    return out;
  });
  ok('Werkzeug öffnet über den Knopf', r.offen); ok('Stufe A2, Oberkategorie Pronomen', r.stufe === 'A2' && r.kat === 'pron', [r.stufe, r.kat]);
  ok('16 Antworten + 15 Formen = 31 Aufgaben, Kopf und Gesamtstand stimmen', r.anzahl.join() === '16,15' && r.total === 31 && /von 31 gelernt/.test(r.kopf) && r.quelle === 31, [r.anzahl, r.total, r.kopf, r.quelle]);
  ok('Aufgaben-IDs eindeutig', r.idsEindeutig); ok('alle ни-Wörter haben eine Karte', !r.ohneKarte.length, r.ohneKarte);
  ok('jede Antwort ohne Satzzeichen/klein = richtig, kein Tippfehler', !r.antworten.length, r.antworten);
  ok('weibliche Form („Я никого не видела.“) und „Ни брат, ни сестра не пришли.“ gelten als richtig', r.varianten.join('|') === 'Я никого не видела.|Я ничего не купила.|Ни брат, ни сестра не пришли.', r.varianten);
  ok('alle Ich-Antworten in der Vergangenheit haben die weibliche Form (7)', r.weiblichZahl === 7, r.weiblichZahl);
  ok('jede Form richtig erkannt', !r.formen.length, r.formen);
  ok('Tipp: не fehlt', /не vor dem Verb/.test(r.tipps[0]), r.tipps[0]);
  ok('Tipp: kein не ohne Verb', /Ohne Verb steht kein не/.test(r.tipps[1]), r.tipps[1]);
  ok('Tipp: Präposition zwischen ни und Pronomen (Satz und Form)', /ни с кем/.test(r.tipps[2]) && /ни о чём/.test(r.tipps[3]), r.tipps.slice(2, 4));
  ok('kein Tipp bei anderem Fehler', r.tipps[4] === '', r.tipps[4]);
  ok('Hinweis „ohne не“ auch bei richtiger Antwort', /kein Verb/.test(r.ohneNeHinweis), r.ohneNeHinweis);
  ok('Bereich „Form bilden“ allein, Knöpfe und Speicher', r.nurForm === 'form' && r.knopf === 'false,false,true' && r.gespeichert === 'form', [r.nurForm, r.knopf, r.gespeichert]);
  ok('Hilfe ausblendbar', r.hilfeAus); ok('Lösung zeigen trägt die Lösung ein', r.aufgedeckt);
  ok('Rundenende mit Fehlergruppen', /Fehler/.test(r.ende), r.ende);
  ok('Liste: 12 Wörter, jedes mit Satz und Lautsprecher', r.liste.offen && r.liste.n === 12 && !r.liste.ohneSatz.length && r.liste.laut === 12, r.liste);
  ok('Liste: ниоткуда mit dem Beispielsatz der Karte', /Он появился ниоткуда/.test(r.liste.ni), r.liste.ni);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
