// Sammelprüfung: führt alle Prüfungen eines Ordners in pruefungen/runden/<gruppe>/ nacheinander aus
// und fasst sie zu einer Zeile in alle.sh zusammen. Benutzt von runden-<gruppe>.js.
// Hier landen Prüfungen, die zu einer einzelnen Runde gehören (Wortschatz +5, Satzrunde, Gesamtprüfung n)
// und deren Stand trotzdem dauerhaft gesichert bleiben soll.
// Einzeln laufen lassen: node -r ../zufall.js runden/wortschatz/kommunismus-65.js (aus pruefungen/)
// Nur eine Datei der Gruppe: NUR=kommunismus-65 node -r ./zufall.js runden-wortschatz.js
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

module.exports = function lauf(gruppe) {
  const ordner = path.join(__dirname, gruppe);
  const nur = process.env.NUR ? process.env.NUR.split(',') : null;
  const dateien = fs.readdirSync(ordner).filter(f => f.endsWith('.js')).filter(f => !nur || nur.includes(f.replace(/\.js$/, ''))).sort();
  const zufall = path.join(__dirname, '..', 'zufall.js');
  let ok = 0, gesamt = 0, fehler = [];
  for (const f of dateien) {
    const r = spawnSync(process.execPath, ['-r', zufall, path.join(ordner, f)], { encoding: 'utf8', env: process.env, timeout: 280000 });
    const aus = (r.stdout || '') + (r.stderr || '');
    // ohne Zeile „n von m bestanden“ (ältere Prüfungen) zählen die OK-/XX-Zeilen
    const m = aus.match(/(\d+) von (\d+) bestanden\s*$/m) || [null, (aus.match(/^OK /gm) || []).length, (aus.match(/^(OK|XX) /gm) || []).length];
    ok += +m[1]; gesamt += +m[2];
    const schlecht = r.status !== 0 || /^XX /m.test(aus) || !+m[2];
    if (schlecht) {
      fehler.push(f);
      console.log('== ' + f);
      aus.split('\n').filter(z => z.trim() && !/ bestanden\s*$/.test(z)).forEach(z => console.log(z));
      if (r.status !== 0 && !/^XX /m.test(aus)) console.log('XX ' + f + ': Exit-Code ' + (r.status === null ? 'Zeitüberschreitung' : r.status));
    } else console.log('OK  ' + f.replace(/\.js$/, '') + ' · ' + m[1] + ' von ' + m[2]);
  }
  console.log('\n' + dateien.length + ' Dateien' + (fehler.length ? ', Fehler in ' + fehler.join(', ') : '') + ': ' + ok + ' von ' + gesamt + ' bestanden');
  if (fehler.length) process.exitCode = 1;
};
