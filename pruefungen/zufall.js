// Wird von alle.sh mit `node -r ./zufall.js` vor jede Prüfung geladen. Baut index.html, wenn sie fehlt oder veraltet ist.
// Ersetzt Math.random in jeder Browserseite durch einen Zufallsgenerator mit festem Startwert,
// damit jeder Lauf dieselben Wörter und Aufgaben zieht und Fehler nachstellbar sind.
// Startwert aus der Umgebungsvariable SEED (Standard 1). SEED=aus → echter Zufall.
// Passt der vorinstallierte Browser nicht zur Playwright-Version und ist kein Download möglich (Claude-Sitzung),
// legt setup.sh den Pfad eines vorhandenen Chromium in .chromium-pfad ab (oder Umgebungsvariable PW_CHROMIUM).
// Lokaler Webserver (30.11.2026, PR #269): die Prüfungen öffnen die App weiter mit page.goto('file://…/index.html'),
// geladen wird sie aber über http://127.0.0.1:<Port>/ aus dem Repo-Ordner. Bei file:// gab Chromium unter Last
// localStorage-Schreibvorgänge kurz vor einem Neuladen vereinzelt verzögert oder gar nicht weiter (Messung: file:// 95 von
// 104 Läufen grün, http:// 104 von 104). Der Service Worker ist dabei gesperrt (über file:// lief er nie), außer eine
// Prüfung verlangt ihn ausdrücklich (serviceWorkers: 'allow'); Netzsperren der Prüfungen (route) lassen den eigenen Server durch.
// FILE_URL=1 schaltet zurück auf file:// (zum Vergleichen).
const fs = require('fs');
// index.html liegt nicht im Repository: fehlt sie oder ist ein Teil in quelle/ neuer, hier bauen,
// damit auch eine einzeln gestartete Prüfung den aktuellen Stand prüft (alle.sh baut vorher ohnehin)
require('../bauen.js').bauenWennNoetig();
const pfadDatei = require('path').join(__dirname, '.chromium-pfad');
const CHROMIUM = process.env.PW_CHROMIUM || (fs.existsSync(pfadDatei) ? fs.readFileSync(pfadDatei, 'utf8').trim() : '');
const mitPfad = args => CHROMIUM && !(args[0] && args[0].executablePath) ? [{ ...(args[0] || {}), executablePath: CHROMIUM }, ...args.slice(1)] : args;
const path = require('path'), http = require('http');
const ROOT = path.resolve(__dirname, '..');
const MIT_SERVER = process.env.FILE_URL !== '1';
const TYPEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.txt': 'text/plain; charset=utf-8' };
let basis = null;   // 'http://127.0.0.1:<Port>' sobald der Server läuft
const serverBereit = !MIT_SERVER ? Promise.resolve() : new Promise((ok, fehler) => {
  const srv = http.createServer((q, a) => {
    let datei;
    try { datei = path.join(ROOT, decodeURIComponent(new URL(q.url, 'http://x').pathname)); } catch (e) { a.writeHead(400); return a.end(); }
    if (datei !== ROOT && !datei.startsWith(ROOT + path.sep)) { a.writeHead(403); return a.end(); }
    if (datei.endsWith(path.sep)) datei += 'index.html';
    fs.readFile(datei, (e, d) => {
      if (e) { a.writeHead(404); return a.end(); }
      a.writeHead(200, { 'content-type': TYPEN[path.extname(datei)] || 'application/octet-stream', 'cache-control': 'no-store' });
      a.end(d);
    });
  });
  srv.on('error', fehler);
  srv.listen(0, '127.0.0.1', () => { basis = 'http://127.0.0.1:' + srv.address().port; ok(); });
  srv.unref();   // hält die Prüfung nicht am Leben
});
const FILE_BASIS = 'file://' + ROOT + '/';
const umleiten = async url => {
  if (!MIT_SERVER || typeof url !== 'string' || !url.startsWith(FILE_BASIS)) return url;
  await serverBereit; return basis + '/' + url.slice(FILE_BASIS.length);
};
const istEigenerServer = url => !!basis && url.startsWith(basis + '/');
// route(): Netzsperren der Prüfungen (z. B. /^https?:/ → abort) sollen den eigenen Server nicht treffen
const routeMitServer = obj => {
  const route = obj.route.bind(obj);
  obj.route = (muster, handler, ...rest) => route(muster, (r, req) => istEigenerServer(r.request().url()) ? r.continue() : handler(r, req), ...rest);
};
const seiteVorbereiten = page => {
  const goto = page.goto.bind(page);
  page.goto = async (url, ...rest) => goto(await umleiten(url), ...rest);
  routeMitServer(page);
  return page;
};

const SEED = process.env.SEED || '1';
let skript = null;
if (SEED !== 'aus') {
  const zahl = (parseInt(SEED, 10) >>> 0) || 1;
  // mulberry32: klein, schnell, gleichmäßig genug für Wort- und Aufgabenauswahl
  skript = `(() => {
    let a = ${zahl} >>> 0;
    Math.random = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();`;
}
const { chromium } = require('playwright');
const launch = chromium.launch.bind(chromium);
chromium.launch = async (...args) => {
  const browser = await launch(...mitPfad(args));
  const newContext = browser.newContext.bind(browser);
  browser.newContext = async (opt, ...a) => {
    const o = Object.assign({}, opt || {});
    if (MIT_SERVER && o.serviceWorkers === undefined) o.serviceWorkers = 'block';
    const ctx = await newContext(o, ...a);
    if (skript) await ctx.addInitScript(skript);
    if (MIT_SERVER) {
      routeMitServer(ctx);
      const newPage = ctx.newPage.bind(ctx);
      ctx.newPage = async (...p) => seiteVorbereiten(await newPage(...p));
    }
    return ctx;
  };
  browser.newPage = async (...a) => {
    // wie Playwright: eigene Umgebung, die mit der Seite geschlossen wird
    const ctx = await browser.newContext(...a);
    const page = await ctx.newPage();
    const close = page.close.bind(page);
    page.close = async (...c) => { await close(...c); await ctx.close().catch(() => {}); };
    return page;
  };
  return browser;
};
