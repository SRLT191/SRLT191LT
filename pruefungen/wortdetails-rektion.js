const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Wortdetails (23.12.2026): bei Verben mit Rektionsdaten (RK_VERBS) steht der geforderte Fall – mit Präposition, Fragewort,
// Beispiel und deutscher Entsprechung, ≠ wenn anders als im Deutschen; „Liste“ öffnet die Rektionsliste mit dem Verb
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(300);
  const r = await p.evaluate(() => {
    const zeige = ru => { const w = allVocabWords().find(x => x.ru === ru); if (!w) return null; openWordDetail(w);
      const row = document.getElementById('wd-rektion-row'), t = [...document.querySelectorAll('#wd-rektion .wd-rk')].map(x => x.textContent.trim());
      closeOverlay('overlay-worddetail'); return row.style.display === 'none' ? [] : t; };
    const out = { gov: zeige('говорить / сказать'), igr: zeige('играть / сыграть'), pom: zeige('помогать / помочь') || zeige('помогать'), chit: zeige('читать / прочитать') };
    // jedes Verb mit Rektionsdaten, das im Wortschatz steht, zeigt mindestens eine Zeile, und kein Fehler bricht ab
    const rk = new Set(RK_VERBS.map(x => x.v)); let mit = 0, fehlt = [];
    allVocabWords().forEach(w => { if (!w.ru.split(' / ').some(t => rk.has(t.trim()))) return; mit++; openWordDetail(w);
      if (document.getElementById('wd-rektion-row').style.display === 'none' || !document.querySelector('#wd-rektion .wd-rk')) fehlt.push(w.ru); });
    closeOverlay('overlay-worddetail'); out.mit = mit; out.fehlt = fehlt;
    openWordDetail(allVocabWords().find(x => x.ru === 'говорить / сказать')); wdOpenRektion();
    out.liste = { offen: document.getElementById('overlay-rektionlist').classList.contains('open'), wd: document.getElementById('overlay-worddetail').classList.contains('open'),
      such: document.getElementById('rektion-list-search').value, verben: [...new Set([...document.querySelectorAll('#rektion-list-body .rkl-v')].map(x => x.firstChild.textContent))] };
    out.icon = getComputedStyle(document.querySelector('#wd-rektion-row > i'), '::before').content;
    return out;
  });
  ok('говорить / сказать: о + Präp. mit Fragewort, Beispiel und Hinweis ≠', r.gov.length === 1 && /^о \+ Präp\. о ком\? о чём\? · говорить о \S+ · sprechen über \(über \+ Akk\.\) ≠$/.test(r.gov[0]), r.gov);
  ok('играть / сыграть: zwei Zeilen (в + Akk. Spiel, на + Präp. Instrument)', r.igr.length === 2 && r.igr[0].startsWith('в + Akk.') && r.igr[1].startsWith('на + Präp.'), r.igr);
  ok('помогать: Dat. wie im Deutschen, ohne ≠', r.pom && r.pom.length >= 1 && r.pom[0].startsWith('Dat. кому? чему?') && !r.pom[0].includes('≠'), r.pom);
  ok('Verb ohne Rektionsdaten (читать): Zeile ausgeblendet', Array.isArray(r.chit) && r.chit.length === 0, r.chit);
  ok('alle ' + r.mit + ' Wortschatz-Verben mit Rektionsdaten zeigen die Zeile', r.mit >= 70 && !r.fehlt.length, r.fehlt.slice(0, 5));
  ok('„Liste“ schließt die Wortdetails und zeigt das Verb in der Rektionsliste', r.liste.offen && !r.liste.wd && r.liste.such === 'говорить' && r.liste.verben.length === 1 && r.liste.verben[0] === 'говорить', r.liste);
  ok('Symbol der Zeile ist im Symbolsatz enthalten', /^"[\ue000-\uf8ff]"$/.test(r.icon), escape(r.icon));
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close(); process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
