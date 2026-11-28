// Wird von alle.sh mit `node -r ./zufall.js` vor jede Prüfung geladen. Baut index.html, wenn sie fehlt oder veraltet ist.
// Ersetzt Math.random in jeder Browserseite durch einen Zufallsgenerator mit festem Startwert,
// damit jeder Lauf dieselben Wörter und Aufgaben zieht und Fehler nachstellbar sind.
// Startwert aus der Umgebungsvariable SEED (Standard 1). SEED=aus → echter Zufall.
// Passt der vorinstallierte Browser nicht zur Playwright-Version und ist kein Download möglich (Claude-Sitzung),
// legt setup.sh den Pfad eines vorhandenen Chromium in .chromium-pfad ab (oder Umgebungsvariable PW_CHROMIUM).
const fs = require('fs');
// index.html liegt nicht im Repository: fehlt sie oder ist ein Teil in quelle/ neuer, hier bauen,
// damit auch eine einzeln gestartete Prüfung den aktuellen Stand prüft (alle.sh baut vorher ohnehin)
require('../bauen.js').bauenWennNoetig();
const pfadDatei = require('path').join(__dirname, '.chromium-pfad');
const CHROMIUM = process.env.PW_CHROMIUM || (fs.existsSync(pfadDatei) ? fs.readFileSync(pfadDatei, 'utf8').trim() : '');
const mitPfad = args => CHROMIUM && !(args[0] && args[0].executablePath) ? [{ ...(args[0] || {}), executablePath: CHROMIUM }, ...args.slice(1)] : args;
const SEED = process.env.SEED || '1';
if (SEED !== 'aus') {
  const zahl = (parseInt(SEED, 10) >>> 0) || 1;
  // mulberry32: klein, schnell, gleichmäßig genug für Wort- und Aufgabenauswahl
  const skript = `(() => {
    let a = ${zahl} >>> 0;
    Math.random = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  })();`;
  const { chromium } = require('playwright');
  const launch = chromium.launch.bind(chromium);
  chromium.launch = async (...args) => {
    const browser = await launch(...mitPfad(args));
    const newContext = browser.newContext.bind(browser);
    browser.newContext = async (...a) => {
      const ctx = await newContext(...a);
      await ctx.addInitScript(skript);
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
}
if (SEED === 'aus' && CHROMIUM) {
  const { chromium } = require('playwright');
  const launch = chromium.launch.bind(chromium);
  chromium.launch = (...args) => launch(...mitPfad(args));
}
