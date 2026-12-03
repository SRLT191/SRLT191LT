const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Funde der Gesamtprüfung 18 (3.12.2026): Kontrast Akzent (dunkel) und --c-text-dim (hell) ≥ 4,5:1, Schließen-Knopf
// der Fenster auf dem Handy ≥ 44 px, Reiter im Textverständnis ohne Umbruch, Fälle und Plural einheitlich mit Punkt,
// Wortzahlen mit Tausenderpunkt
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const ok = (n, c, i) => R.push([c ? 'OK ' : 'XX ', n, i === undefined ? '' : typeof i === 'string' ? i : JSON.stringify(i)]);
  const KONTRAST = () => {
    const rgb = c => c.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const lum = c => { const f = x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }; const [r, g, b] = rgb(c); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    window.__kontrast = (a, b) => { const x = lum(a), y = lum(b); return Math.round((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05) * 100) / 100; };
  };
  for (const theme of ['light', 'dark']) {
    const p = await b.newPage({ viewport: { width: 1200, height: 900 }, colorScheme: theme }); p.on('pageerror', e => errs.push(e.message));
    await p.goto('file://' + APP_PATH); await p.waitForTimeout(300); await p.evaluate(KONTRAST);
    const r = await p.evaluate(theme => {
      setThemeMode(theme);
      const probe = (cls, farbe, grund) => { const d = document.createElement('span'); d.textContent = 'x'; d.style.color = farbe; d.style.background = grund; document.body.appendChild(d);
        const cs = getComputedStyle(d), v = __kontrast(cs.color, cs.backgroundColor); d.remove(); return v; };
      return { akzent: probe('', 'var(--c-accent)', 'var(--c-accent-soft-bg)'), dim: probe('', 'var(--c-text-dim)', '#F0F0EC') };
    }, theme);
    if (theme === 'dark') ok('dunkel: Akzent auf --c-accent-soft-bg (aktive Chips, Reiter) ≥ 4,5:1', r.akzent >= 4.5, r.akzent);
    else ok('hell: --c-text-dim auf #F0F0EC (Hinweis unter der Konjugationstabelle) ≥ 4,5:1', r.dim >= 4.5, r.dim);
    await p.close();
  }
  const m = await b.newPage({ viewport: { width: 360, height: 740 }, hasTouch: true, isMobile: true }); m.on('pageerror', e => errs.push(e.message));
  await m.goto('file://' + APP_PATH); await m.waitForTimeout(300);
  const mr = await m.evaluate(async () => {
    openSettings(); await new Promise(r => setTimeout(r, 200));
    const c = [...document.querySelectorAll('.overlay-close')].find(x => x.getBoundingClientRect().width), cr = c.getBoundingClientRect();
    closeOverlay(c.closest('.overlay').id);
    setAppView('reading'); await new Promise(r => setTimeout(r, 200));
    const reiter = [...document.querySelectorAll('.rd-modus button')].map(x => ({ t: x.textContent.trim().split(/\s+/)[0], h: Math.round(x.getBoundingClientRect().height), ws: getComputedStyle(x).whiteSpace }));
    return { close: [Math.round(cr.width), Math.round(cr.height)], reiter, sw: document.documentElement.scrollWidth };
  });
  ok('Handy: Schließen-Knopf der Fenster mindestens 44 × 44 px', mr.close[0] >= 44 && mr.close[1] >= 44, mr.close);
  ok('Handy: Reiter Lesen/Übersetzen/Hören einzeilig (nowrap, 44 px hoch), keine Querrolle', mr.reiter.length === 3 && mr.reiter.every(x => x.ws === 'nowrap' && x.h <= 46) && mr.sw <= 360, mr);
  const d = await b.newPage({ viewport: { width: 1300, height: 900 } }); d.on('pageerror', e => errs.push(e.message));
  await d.goto('file://' + APP_PATH); await d.waitForTimeout(300);
  const dr = await d.evaluate(() => {
    const txt = sel => [...document.querySelectorAll(sel)].map(x => x.textContent.trim());
    const pool = allVocabWords().length; setAppView('vocab'); setMode('free');
    const fort = (document.getElementById('progress-text') || {}).textContent || '';
    return { wg: txt('#wg-case-switcher button').slice(1), pl: txt('#decl-gender-btn-plural, #pronoun-gender-plural'), fort, pool, fmt: fmtN(pool) };
  });
  ok('Wortgruppen: Fälle mit Punkt wie überall (Nom. Gen. Dat. Akk. Instr. Präp.)', dr.wg.join(' ') === 'Nom. Gen. Dat. Akk. Instr. Präp.', dr.wg);
  ok('Deklination und Pronomen: „Pl.“ mit Punkt', dr.pl.join() === 'Pl.,Pl.', dr.pl);
  ok('Vokabeln: Zahl mit Tausenderpunkt („von ' + dr.fmt + '“)', dr.pool < 1000 || dr.fort.includes('von ' + dr.fmt), dr.fort);
  ok('Keine JS-Fehler', errs.length === 0, errs.slice(0, 2).join(' | '));
  R.forEach(x => console.log(x[0], x[1], x[2] ? '· ' + x[2] : ''));
  console.log('\n' + R.filter(x => x[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  await b.close(); process.exit(R.some(x => x[0] === 'XX ') ? 1 : 0);
})();
