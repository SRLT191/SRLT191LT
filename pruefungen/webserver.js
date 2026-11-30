const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Lokaler Webserver der Prüfungen (zufall.js, PR #269): page.goto('file://…/index.html') lädt die App über http://127.0.0.1,
// Netzsperren lassen den eigenen Server durch, der Service Worker ist gesperrt, außer eine Prüfung erlaubt ihn.
const { chromium } = require('playwright');
const http = require('http');
(async () => {
  const b = await chromium.launch(); const R = []; const errs = [];
  const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message.slice(0, 200)]); } };
  const ctx = await b.newContext(); await ctx.route(/^https?:/, r => r.abort());   // wie fehlerzaehler und heute-seite
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH + '?probe=1'); await p.waitForTimeout(300);
  const basis = new URL(p.url()).origin;
  await check('file://-Adresse wird über den lokalen Server geladen (samt Suchteil)', () => ({ ok: /^http:\/\/127\.0\.0\.1:\d+\/index\.html\?probe=1$/.test(p.url()), info: p.url() }));
  await check('App läuft trotz Netzsperre der Prüfung', () => p.evaluate(() => typeof loadState === 'function' && typeof setAppView === 'function' && !!document.getElementById('overlay-settings')));
  await check('Neuladen bleibt auf dem Server', async () => { await p.reload(); await p.waitForTimeout(200); return { ok: p.url().startsWith(basis), info: p.url() }; });
  // gesperrt heißt: er übernimmt die Seite nie (Anmelden wird je nach Chromium trotzdem angenommen)
  const steuert = async q => { await q.evaluate(() => navigator.serviceWorker.register('sw.js').catch(() => {})); await q.waitForTimeout(800); await q.reload(); await q.waitForTimeout(500); return q.evaluate(() => !!navigator.serviceWorker.controller); };
  await check('Service Worker standardmäßig gesperrt (übernimmt die Seite nicht)', async () => !(await steuert(p)));
  await check('Speicher bleibt über das Neuladen erhalten', async () => {
    await p.evaluate(() => localStorage.setItem('__probe', 'x')); await p.reload(); await p.waitForTimeout(200);
    return p.evaluate(() => localStorage.getItem('__probe') === 'x');
  });
  const holen = pfad => new Promise(res => http.get(basis + pfad, r => { r.resume(); res(r.statusCode); }).on('error', () => res(0)));
  await check('Server liefert nur den Repo-Ordner (kein ../)', async () => { const a = await holen('/%2e%2e/%2e%2e/etc/passwd'), c = await holen('/index.html'); return { ok: a !== 200 && c === 200, info: a + ' / ' + c }; });
  await check('fehlende Datei → 404', async () => ({ ok: (await holen('/gibt-es-nicht.js')) === 404 }));
  const ctx2 = await b.newContext({ serviceWorkers: 'allow' }); const p2 = await ctx2.newPage();
  await p2.goto('file://' + APP_PATH); await p2.waitForTimeout(300);
  await check('serviceWorkers: allow wird beachtet (übernimmt die Seite)', () => steuert(p2));
  await check('keine JS-Fehler', () => ({ ok: errs.length === 0, info: errs.slice(0, 3).join(' | ') }));
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
  await b.close();
})();
