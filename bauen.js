#!/usr/bin/env node
// Baut index.html aus den Teilen in quelle/ – bearbeitet wird nur quelle/. index.html liegt nicht im Repository
// (.gitignore): die Seite baut der Workflow seite.yml, lokal entsteht sie mit diesem Skript (Prüfungen bauen selbst).
//   node bauen.js          → schreibt index.html
//   node bauen.js --pruefen → vergleicht nur; Exit-Code 1, wenn index.html nicht dem Bauergebnis entspricht
//   node bauen.js --seite _site → baut die veröffentlichte Seite in einen Ordner: index.html, manifest.webmanifest,
//                                 sw.js und icons/ (nur diese Dateien gehen online; Workflow seite.yml)
// Reihenfolge: 00-kopf.html, <style> 01-stil.css </style>, 02-koerper.html,
//              <script> quelle/js/*.js nach Dateiname </script>, 99-ende.html.
// Die JS-Teile sind ein einziges Skript (gemeinsamer Gültigkeitsbereich); ihre Reihenfolge ist die des Dateinamens.
// Datenteile (NN-daten-*.js): große, reine Daten-Deklarationen werden beim Bauen als JSON.parse('…') eingebettet –
// der Browser liest JSON 2- bis 3-mal schneller als dieselben Daten als JS-Literal (1.12.2026). quelle/ bleibt unverändert.
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const Q = path.join(__dirname, 'quelle');
const lies = f => fs.readFileSync(path.join(Q, f), 'utf8');

// Nur Werte, die JSON verlustfrei abbildet (keine Funktionen, undefined, NaN/Infinity, -0, Lücken, Set/Map/Date …)
function jsonSicher(v) {
  if (v === null || typeof v === 'string' || typeof v === 'boolean') return true;
  if (typeof v === 'number') return Number.isFinite(v) && !Object.is(v, -0);
  if (Array.isArray(v)) { for (let i = 0; i < v.length; i++) if (!(i in v) || !jsonSicher(v[i])) return false; return true; }
  if (typeof v === 'object' && Object.prototype.toString.call(v) === '[object Object]') {
    const proto = Object.getPrototypeOf(v); if (proto && Object.getPrototypeOf(proto) !== null) return false;   // nur einfache Objekte
    return Object.keys(v).every(k => jsonSicher(v[k])) && Object.getOwnPropertySymbols(v).length === 0;
  }
  return false;
}
const JSON_AB = 20000;   // kleinere Deklarationen bleiben, wie sie sind
function datenAlsJson(src) {
  const z = src.split('\n'), out = [];
  for (let i = 0; i < z.length;) {
    const m = /^(const|let|var) ([A-Za-z_$][\w$]*) = /.exec(z[i]);
    if (!m) { out.push(z[i++]); continue; }
    // Ende der Deklaration: nächste Zeile, die in Spalte 0 mit etwas anderem als ] } ) beginnt
    let j = i + 1;
    while (j < z.length && (z[j] === '' || /^[\s\]\})]/.test(z[j]))) j++;
    let e = j; while (e > i + 1 && z[e - 1].trim() === '') e--;
    const text = z.slice(i, e).join('\n'), ausdruck = text.slice(m[0].length).replace(/;\s*$/, '');
    let neu = null;
    if (text.length >= JSON_AB && !ausdruck.includes('__proto__')) {
      try {
        const wert = vm.runInNewContext('(' + ausdruck + '\n)', Object.create(null), { timeout: 10000 });
        if (typeof wert === 'object' && wert !== null && jsonSicher(wert)) neu = m[1] + ' ' + m[2] + ' = JSON.parse(' + JSON.stringify(JSON.stringify(wert)).replace(/<\//g, '<\\/') + ');';
      } catch (err) { /* kein reines Datenliteral – bleibt */ }
    }
    if (neu) out.push(neu); else out.push(...z.slice(i, e));
    i = e;
  }
  return out.join('\n');
}

function bauen() {
  const js = fs.readdirSync(path.join(Q, 'js')).filter(f => f.endsWith('.js')).sort();
  for (const f of js) if (!/^\d\d-[a-z0-9-]+\.js$/.test(f)) throw new Error('Dateiname ohne Nummer: quelle/js/' + f);
  const teile = [lies('00-kopf.html'), '<style>\n', lies('01-stil.css'), '</style>\n', lies('02-koerper.html'), '<script>\n',
    ...js.map(f => { const s = lies('js/' + f); if (!s.endsWith('\n')) throw new Error('quelle/js/' + f + ' endet nicht mit Zeilenumbruch'); return /^\d\d-daten-/.test(f) ? datenAlsJson(s) : s; }),
    '</script>\n', lies('99-ende.html')];
  return teile.join('');
}

// Schreibt erst in eine Hilfsdatei und benennt sie dann um – gleichzeitig laufende Prüfungen lesen nie eine halbe Datei
function schreibe(ziel, inhalt) {
  const tmp = ziel + '.' + process.pid + '.tmp';
  fs.writeFileSync(tmp, inhalt); fs.renameSync(tmp, ziel);
}

// index.html bauen, wenn sie fehlt oder ein Teil in quelle/ (bzw. bauen.js) neuer ist
function bauenWennNoetig() {
  const ziel = path.join(__dirname, 'index.html');
  const zeit = f => fs.statSync(f).mtimeMs;
  const teile = [__filename, ...['00-kopf.html', '01-stil.css', '02-koerper.html', '99-ende.html'].map(f => path.join(Q, f)),
    ...fs.readdirSync(path.join(Q, 'js')).map(f => path.join(Q, 'js', f)), path.join(Q, 'js')];
  if (fs.existsSync(ziel) && teile.every(f => zeit(f) <= zeit(ziel))) return false;
  schreibe(ziel, bauen());
  return true;
}

// Dateien der Seite außer index.html
const SEITE = ['manifest.webmanifest', 'sw.js', 'icons'];

function seite(ordner) {
  const ziel = path.resolve(__dirname, ordner);
  fs.rmSync(ziel, { recursive: true, force: true });
  fs.mkdirSync(ziel, { recursive: true });
  schreibe(path.join(ziel, 'index.html'), bauen());
  for (const f of SEITE) fs.cpSync(path.join(__dirname, f), path.join(ziel, f), { recursive: true });
  return ziel;
}

if (require.main === module) {
  const i = process.argv.indexOf('--seite');
  if (i >= 0) {
    const ordner = process.argv[i + 1];
    if (!ordner) { console.log('Ordner fehlt: node bauen.js --seite _site'); process.exit(1); }
    const ziel = seite(ordner);
    console.log('Seite gebaut in ' + path.relative(__dirname, ziel) + ': ' + fs.readdirSync(ziel).join(', '));
    process.exit(0);
  }
  const neu = bauen();
  const ziel = path.join(__dirname, 'index.html');
  const alt = fs.existsSync(ziel) ? fs.readFileSync(ziel, 'utf8') : '';
  if (process.argv.includes('--pruefen')) {
    if (alt === neu) { console.log('OK  index.html entspricht quelle/'); process.exit(0); }
    // erste abweichende Zeile nennen
    const a = alt.split('\n'), b = neu.split('\n'); let i = 0; while (i < a.length && a[i] === b[i]) i++;
    console.log('XX index.html weicht ab Zeile ' + (i + 1) + ' von quelle/ ab – in quelle/ ändern und `node bauen.js` ausführen');
    process.exit(1);
  }
  schreibe(ziel, neu);
  console.log('index.html gebaut (' + Math.round(neu.length / 1024) + ' KB' + (alt === neu ? ', unverändert' : '') + ')');
}
module.exports = { bauen, bauenWennNoetig, seite, SEITE, datenAlsJson };
