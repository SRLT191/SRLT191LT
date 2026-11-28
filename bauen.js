#!/usr/bin/env node
// Baut index.html aus den Teilen in quelle/ – Bearbeitet wird nur quelle/, nie index.html direkt.
//   node bauen.js          → schreibt index.html
//   node bauen.js --pruefen → vergleicht nur; Exit-Code 1, wenn index.html nicht dem Bauergebnis entspricht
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

if (require.main === module) {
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
  fs.writeFileSync(ziel, neu);
  console.log('index.html gebaut (' + Math.round(neu.length / 1024) + ' KB' + (alt === neu ? ', unverändert' : '') + ')');
}
module.exports = { bauen };
