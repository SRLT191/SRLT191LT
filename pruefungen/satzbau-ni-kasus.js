const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Satzbau (21.12.): Die Erklärung Wort für Wort nennt bei ни-Wörtern den Fall und den Grund – Rektion des Verbs (никому – помогать
// verlangt den Dativ), Genitiv im verneinten Satz (ничего statt ничто); никто/ничто als Subjekt ohne Zeile; Tipps bleiben heil
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const r = await p.evaluate(() => {
    const t = s => sbErklaerung(s.split(' ')).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    return { dat: t('Она никому не помогает'), akk: t('Они никого не ждут'), gen: t('Он ничего не делает'), genV: t('Я ничего не боюсь'),
      subj: t('Никто не звонит'), beide: t('Никто ничего не знает'), tipp: sbTipps('Она никто не помогает', 'Она никому не помогает'.split(' ')) };
  });
  ok('никому: Dativ – помогать verlangt den Dativ', /никому ← никто: Dativ – помогать verlangt den Dativ/.test(r.dat), r.dat);
  ok('никого: Akkusativ (wie der Genitiv) – ждать', /никого ← никто: Akkusativ \(belebt: wie der Genitiv\) – ждать verlangt den Akkusativ/.test(r.akk), r.akk);
  ok('ничего: Genitiv im verneinten Satz', /ничего ← ничто: Genitiv – Objekt im verneinten Satz/.test(r.gen), r.gen);
  ok('ничего bei бояться: Rektion des Verbs', /ничего ← ничто: Genitiv – бояться verlangt den Genitiv/.test(r.genV), r.genV);
  ok('никто als Subjekt ohne eigene Zeile', !/никто ←/.test(r.subj) && !/никто ←/.test(r.beide) && /ничего ← ничто/.test(r.beide), [r.subj, r.beide]);
  ok('Tipps laufen weiter', Array.isArray(r.tipp), r.tipp);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close();
})();
