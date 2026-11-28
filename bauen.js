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
const fs = require('fs');
const path = require('path');
const Q = path.join(__dirname, 'quelle');
const lies = f => fs.readFileSync(path.join(Q, f), 'utf8');

function bauen() {
  const js = fs.readdirSync(path.join(Q, 'js')).filter(f => f.endsWith('.js')).sort();
  for (const f of js) if (!/^\d\d-[a-z0-9-]+\.js$/.test(f)) throw new Error('Dateiname ohne Nummer: quelle/js/' + f);
  const teile = [lies('00-kopf.html'), '<style>\n', lies('01-stil.css'), '</style>\n', lies('02-koerper.html'), '<script>\n',
    ...js.map(f => { const s = lies('js/' + f); if (!s.endsWith('\n')) throw new Error('quelle/js/' + f + ' endet nicht mit Zeilenumbruch'); return s; }),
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
module.exports = { bauen, bauenWennNoetig, seite, SEITE };
