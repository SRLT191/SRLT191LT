#!/usr/bin/env node
// Welche Prüfungen gehören zu welchen Teilen in quelle/? Wird von `alle.sh --schnell` benutzt.
//   node zuordnung.js                       → Prüfungen zu den im Zweig geänderten quelle/-Dateien (gegen origin/main)
//   node zuordnung.js quelle/js/15-verben-werkzeuge.js …  → Prüfungen zu diesen Dateien
//   node zuordnung.js --tabelle             → für jede quelle/-Datei die zugeordneten Prüfungen
// Regel: Eine Prüfung gehört zu einer JS-Datei, wenn sie einen Namen benutzt, der dort auf oberster Ebene
// deklariert wird (function/const/let/var/window.x =). Zu 02-koerper.html gehört sie, wenn sie eine id benutzt,
// die in den geänderten Zeilen vorkommt. Dazu feste Sätze für Stile und Daten.
// Wird ständig neu berechnet – es gibt keine Liste, die veralten kann.
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const WURZEL = path.join(__dirname, '..');
const Q = path.join(WURZEL, 'quelle');

// feste Sätze: bei jeder Änderung an Stilen bzw. Daten zusätzlich
const STIL = ['design', 'design-handy', 'pc-design', 'schmalansicht', 'dunkelansicht', 'oberflaeche', 'groesse', 'sidebar-breite', 'vokabelliste-breite'];
const DATEN = ['vollstaendigkeit', 'transliteration', 'sperrliste', 'zahlen', 'vereinheitlichung', 'zusammengelegte-karten', 'richtungen', 'redewendungen', 'runden-wortschatz', 'runden-saetze'];
// Bereiche: Teil von quelle/js (ohne Nummer) → Wortteile im Namen der Prüfungen, die diesen Bereich durchklicken.
// Ergänzt die Namenssuche, weil Klickprüfungen die Funktionen oft gar nicht beim Namen nennen.
// Beim Anlegen eines neuen Teils oder einer neuen Prüfung hier eintragen, wenn der Name nicht schon passt.
const BEREICHE = {
  'lernstand-speichern': ['speicher', 'sicherung', 'zuruecksetzen', 'lernstand', 'lernlogik', 'wiederholung'],
  'startseite': ['startseite', 'wortdetails', 'heute', 'oft-falsch', 'fehlerzaehler', 'zaehlende-aufgaben', 'lernstand-zaehlung'],
  'github-auswahl': ['github', 'mehrfachauswahl'],
  'daten-beispielsaetze': ['saetze', 'redewendungen', 'beispielsatz'],
  'kategorien-bloecke': ['bloecke', 'kategorien', 'karte-seitenleiste', 'zusammengelegte'],
  'daten-stufen': ['stufen'],
  'stufen-oberflaeche': ['stufen', 'einstufungstest', 'liste-stufe'],
  'seitenleiste-kategorien': ['seitenleiste', 'sidebar', 'kategorien'],
  'grammatik-runden': ['grammatik', 'rundengroesse', 'tabelle-selbstbewertung', 'fortschritt-formen', 'aufgabenmotor', 'aufgaben-erzeugt', 'wahlmotor'],
  'dialoge-ansichten': ['einstellungen', 'oberflaeche', 'hilfen', 'aufdecken', 'tasten'],
  'daten-texte': ['texte', 'textverstaendnis'],
  'textverstaendnis-vokabelliste': ['textverstaendnis', 'texte', 'vokabelliste'],
  'daten-konjugation': ['konjug', 'aspekt', 'umformen', 'werkzeuge-wortschatz'],
  'verben-werkzeuge': ['konjug', 'aspekt', 'umformen', 'vollendet'],
  'daten-adjektivdeklination': ['deklination', 'muster'],
  'adjektive-werkzeuge': ['deklination', 'muster', 'adjektive'],
  'daten-substantivdeklination': ['substantive', 'deklination', 'werkzeuge-wortschatz'],
  'substantive-wortgruppen': ['substantive', 'deklination', 'wortgruppen'],
  'daten-satzbau': ['satzbau'],
  'satzbau-kasus-geschlecht': ['satzbau', 'kasus', 'geschlecht'],
  'daten-rektion': ['rektion', 'werkzeuge-wortschatz', 'wortdetails-rektion'],
  'rektion-zahl-substantiv': ['rektion', 'zahl-substantiv', 'datum-uhrzeit'],
  'daten-pronomen': ['pronomen', 'praepositionen', 'ni-woerter', 'werkzeuge-wortschatz'],
  'pronomen-praepositionen': ['pronomen', 'praepositionen', 'ni-woerter'],
  'daten-bewegungsverben': ['bewegungsverben'],
  'bewegungsverben-werkzeug': ['bewegungsverben'],
  'hoeren-start': ['hoer', 'diktat', 'stimmen', 'sprachausgabe', 'vorlesen', 'alphabet', 'zeitumstellung'],
  'daten-lautpaare': ['hoeren-zahlen-laute'],
  'zahlen-laute-dialoge': ['hoeren-zahlen-laute', 'texte-dialoge', 'stimmen', 'vorlesen']
};

let GEGEN_MAIN = false; // true: nur Deklarationen in geänderten Zeilen zählen
const KOERPER = ['oberflaeche', 'knopf-handler', 'pruefen-knoepfe', 'klickdurchlauf', 'schmalansicht'];

const pruefungen = () => fs.readdirSync(__dirname).filter(f => f.endsWith('.js') && !['zufall.js', 'zuordnung.js'].includes(f)).map(f => f.replace(/\.js$/, ''));
const text = name => {
  const f = path.join(__dirname, name + '.js');
  let t = fs.readFileSync(f, 'utf8');
  // Sammelprüfungen (runden-*) lesen die Dateien ihres Ordners mit
  const ordner = path.join(__dirname, 'runden', name.replace(/^runden-/, ''));
  if (name.startsWith('runden-') && fs.existsSync(ordner)) for (const g of fs.readdirSync(ordner)) t += fs.readFileSync(path.join(ordner, g), 'utf8');
  return t;
};

// Deklarationen mit Zeilennummer; eine Deklaration reicht bis zur nächsten
function deklarationen(datei) {
  const zeilen = fs.readFileSync(datei, 'utf8').split('\n'); const d = [];
  const re = /^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|^(?:const|let|var)\s+([A-Za-z_$][\w$]*)|^\s*window\.([A-Za-z_$][\w$]*)\s*=/;
  zeilen.forEach((z, i) => { const m = re.exec(z); if (m) d.push({ name: m[1] || m[2] || m[3], von: i + 1 }); });
  d.forEach((x, i) => { x.bis = i + 1 < d.length ? d[i + 1].von - 1 : zeilen.length; });
  return d;
}

// geänderte Zeilen (neue Fassung) einer Datei im Zweig; null = ganze Datei nehmen
function geaenderteZeilen(rel) {
  if (!GEGEN_MAIN) return null;
  try {
    const basis = execSync('git merge-base HEAD origin/main', { cwd: WURZEL, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const d = execSync('git diff -U0 ' + basis + ' -- ' + rel, { cwd: WURZEL }).toString();
    if (!d) return null; // neue, noch nicht erfasste Datei
    const z = [];
    for (const m of d.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
      const a = +m[1], n = m[2] === undefined ? 1 : +m[2];
      for (let i = Math.max(1, a - (n ? 0 : 1)); i <= a + Math.max(n, 1) - 1; i++) z.push(i);
    }
    return z;
  } catch (e) { return null; }
}

function namenIn(datei, rel) {
  const d = deklarationen(datei); const z = geaenderteZeilen(rel);
  if (!z) return new Set(d.map(x => x.name));
  return new Set(d.filter(x => z.some(i => i >= x.von && i <= x.bis)).map(x => x.name));
}

function geaenderteIds() {
  try {
    const basis = execSync('git merge-base HEAD origin/main', { cwd: WURZEL, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const d = execSync('git diff ' + basis + ' -- quelle/02-koerper.html', { cwd: WURZEL }).toString();
    return [...d.matchAll(/^[+-].*?\bid="([^"]+)"/gm)].map(m => m[1]);
  } catch (e) { return []; }
}

function zu(dateien) {
  const alle = pruefungen(); const texte = Object.fromEntries(alle.map(p => [p, text(p)]));
  const treffer = new Set();
  const nimm = liste => liste.forEach(p => alle.includes(p) && treffer.add(p));
  for (const d of dateien) {
    const rel = path.relative(WURZEL, path.resolve(WURZEL, d)).replace(/\\/g, '/');
    // Bauen und Veröffentlichen der Seite
    if (/^(bauen\.js|sw\.js|manifest\.webmanifest|icons\/|\.github\/workflows\/seite\.yml)/.test(rel)) { nimm(['seite', 'gebaut', 'pwa']); continue; }
    // Werkzeuge in werkzeuge/ haben eine gleichnamige Prüfung
    if (rel.startsWith('werkzeuge/')) { nimm([path.basename(rel, '.js')]); continue; }
    if (!rel.startsWith('quelle/')) continue;
    if (/\.css$/.test(rel)) { nimm(STIL); continue; }
    if (/02-koerper\.html$/.test(rel)) {
      nimm(KOERPER);
      const ids = geaenderteIds();
      for (const p of alle) if (ids.some(id => texte[p].includes(id))) treffer.add(p);
      continue;
    }
    if (/\/\d\d-daten-/.test(rel)) nimm(DATEN);
    const bereich = (rel.match(/\/\d\d-([a-z0-9-]+)\.js$/) || [])[1];
    for (const w of BEREICHE[bereich] || []) alle.filter(p => p.includes(w)).forEach(p => treffer.add(p));
    if (!/\.js$/.test(rel) || !fs.existsSync(path.join(WURZEL, rel))) continue;
    const namen = [...namenIn(path.join(WURZEL, rel), rel)].filter(n => n.length > 3);
    if (!namen.length) continue;
    for (const p of alle) {
      // Namen, die die Prüfung selbst deklariert (z. B. eine eigene Variable correct), zählen nicht
      const eigene = new Set([...texte[p].matchAll(/\b(?:const|let|var|function)\s+([A-Za-z_$][\w$]*)/g)].map(m => m[1]));
      const rest = namen.filter(n => !eigene.has(n));
      if (rest.length && new RegExp('\\b(?:' + rest.map(n => n.replace(/\$/g, '\\$')).join('|') + ')\\b').test(texte[p])) treffer.add(p);
    }
  }
  return [...treffer].sort();
}

function geaenderteQuelle() {
  try {
    const basis = execSync('git merge-base HEAD origin/main', { cwd: WURZEL, stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    const a = execSync('git diff --name-only ' + basis + ' -- quelle werkzeuge bauen.js sw.js manifest.webmanifest icons .github/workflows/seite.yml', { cwd: WURZEL }).toString();
    const b = execSync('git ls-files --others --exclude-standard -- quelle werkzeuge bauen.js sw.js manifest.webmanifest icons .github/workflows/seite.yml', { cwd: WURZEL }).toString();
    return (a + b).split('\n').filter(Boolean);
  } catch (e) { return []; }
}

if (require.main === module) {
  const args = process.argv.slice(2);
  if (args[0] === '--tabelle') {
    const dateien = ['quelle/01-stil.css', 'quelle/02-koerper.html', ...fs.readdirSync(path.join(Q, 'js')).map(f => 'quelle/js/' + f)];
    for (const d of dateien) { const z = zu([d]); console.log(d.padEnd(44) + z.length + '  ' + z.join(' ')); }
  } else {
    if (!args.length) GEGEN_MAIN = true;
    console.log(zu(args.length ? args : geaenderteQuelle()).join(' '));
  }
}
module.exports = { zu, geaenderteQuelle };
