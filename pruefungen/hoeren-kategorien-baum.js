// Kategorienfenster der Hörwerkzeuge als Baum (28.11.): aufgeklappte Kategorien stehen eingerückt unter ihrer Gruppe
// (Linie links, bei Auswahl in Akzentfarbe), Wortzahl rechtsbündig, Zeilen nicht höher als nötig – hell, dunkel und schmal.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const fehlerJs = [];
  for (const [theme, breite] of [['dark', 1300], ['light', 1300], ['dark', 380]]) {
    const page = await browser.newPage({ viewport: { width: breite, height: 950 }, colorScheme: theme });
    page.on('pageerror', e => fehlerJs.push(e.message));
    await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
    await page.waitForTimeout(400);
    const r = await page.evaluate(() => {
      setAppView('listening'); showListeningPanel('hearquiz');
      hqState.selectedCats = new Set(['Verkehr', 'Reisen']);
      openHoerCats('hq');
      const body = document.getElementById('hearquiz-cat-body');
      body._collapsed.delete('Reisen & Welt'); applyCatPickerFilter(body, '');
      const titel = [...body.querySelectorAll('.cat-subgroup-title')].find(t => t.dataset.sub === 'Reisen & Welt');
      const zeilen = [...body.querySelectorAll('.cat-check-row')].filter(z => z.style.display !== 'none');
      const box = r => r.getBoundingClientRect();
      const gcb = box(titel.querySelector('.cat-group-check'));
      const z0 = zeilen[0], cb0 = box(z0.querySelector('input')), zahl = box(z0.querySelector('.cat-count')), zr = box(z0);
      const an = zeilen.find(z => z.querySelector('input').checked), aus = zeilen.find(z => !z.querySelector('input').checked);
      return {
        anzahl: zeilen.length,
        eingerueckt: cb0.left > gcb.left + 10,
        zahlRechts: zr.right - zahl.right < 20,
        hoehe: Math.round(zr.height),
        titelHoehe: Math.round(box(titel).height),
        linie: getComputedStyle(z0).borderLeftStyle === 'solid' && parseFloat(getComputedStyle(z0).borderLeftWidth) >= 2,
        akzent: !!an && !!aus && getComputedStyle(an).borderLeftColor !== getComputedStyle(aus).borderLeftColor,
        ueber: document.documentElement.scrollWidth > innerWidth + 1
      };
    });
    const w = theme + ' ' + breite + ' px: ';
    ok(w + 'nur die Kategorien der aufgeklappten Gruppe sichtbar', r.anzahl === 4, r);
    ok(w + 'Kategorien eingerückt unter dem Gruppen-Kästchen', r.eingerueckt, r);
    ok(w + 'Wortzahl rechtsbündig', r.zahlRechts, r);
    ok(w + 'Linie links, gewählte Kategorien in anderer Farbe', r.linie && r.akzent, r);
    ok(w + 'Zeilen kompakt (≤ 44 px)', r.hoehe <= 44 && r.titelHoehe <= 52, r);
    ok(w + 'kein waagerechter Überlauf', !r.ueber, r);
    await page.close();
  }
  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
