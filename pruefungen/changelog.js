// Prüft die Einträge in changelog/ (siehe werkzeuge/changelog.js): Dateiname JJJJ-MM-TT-name.md,
// erste Zeile „## TT.MM.JJJJ – Titel“ mit demselben Datum, mindestens ein Punkt, keine leere Vorlage.
const fs = require('fs');
const path = require('path');
const W = path.resolve(__dirname, '..');
const O = path.join(W, 'changelog');
const R = [];
const dateien = fs.existsSync(O) ? fs.readdirSync(O).filter(f => f !== 'README.md') : [];
for (const f of dateien) {
  const s = fs.readFileSync(path.join(O, f), 'utf8');
  const m = f.match(/^(\d{4})-(\d\d)-(\d\d)-[a-z0-9-]+\.md$/);
  const k = s.split('\n')[0].match(/^## (\d\d)\.(\d\d)\.(\d{4}) – \S/);
  const f2 = [];
  if (!m) f2.push('Dateiname nicht JJJJ-MM-TT-name.md');
  if (!k) f2.push('erste Zeile nicht „## TT.MM.JJJJ – Titel“');
  if (m && k && (m[1] !== k[3] || m[2] !== k[2] || m[3] !== k[1])) f2.push('Datum im Namen ≠ Datum im Titel');
  const punkte = s.split('\n').filter(z => /^- \S/.test(z));
  if (!punkte.length) f2.push('kein Punkt');
  if (/^- *$/m.test(s) || /^- Prüfung: *$/m.test(s)) f2.push('leere Vorlagenzeile');
  R.push([f2.length ? 'XX ' : 'OK ', f, f2.join('; ')]);
}
const alt = fs.readFileSync(path.join(W, 'CHANGELOG.md'), 'utf8');
R.push([/changelog\//.test(alt.split('\n## ')[0]) ? 'OK ' : 'XX ', 'CHANGELOG.md verweist auf changelog/', '']);
R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
