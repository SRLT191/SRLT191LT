#!/usr/bin/env node
// Änderungsprotokoll ohne Zusammenführ-Konflikte: Jeder Zweig legt eine eigene Datei in changelog/ an,
// statt oben in CHANGELOG.md zu schreiben (dort stehen nur noch die Einträge bis 28.11.2026).
//   node werkzeuge/changelog.js                 → ganzes Protokoll, neueste zuerst (changelog/ + CHANGELOG.md)
//   node werkzeuge/changelog.js --neu "Titel"   → legt changelog/JJJJ-MM-TT-<zweig>.md mit Vorlage an
//   node werkzeuge/changelog.js --letzte 5      → nur die letzten fünf Einträge
// Aufbau einer Datei (Prüfung `changelog`):
//   ## TT.MM.JJJJ – Titel
//
//   - was geändert wurde (eine oder mehrere Zeilen)
//   - Prüfung: name (neu) … PR #n
const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const W = path.join(__dirname, '..');
const ORDNER = path.join(W, 'changelog');

function eintraege() {
  const neu = fs.existsSync(ORDNER) ? fs.readdirSync(ORDNER).filter(f => /^\d{4}-\d\d-\d\d-.+\.md$/.test(f)).sort().reverse()
    .map(f => fs.readFileSync(path.join(ORDNER, f), 'utf8').trim()) : [];
  const alt = fs.readFileSync(path.join(W, 'CHANGELOG.md'), 'utf8').split(/\n(?=## )/).slice(1).map(s => s.trim());
  return [...neu, ...alt];
}

if (require.main === module) {
  const a = process.argv.slice(2);
  if (a[0] === '--neu') {
    const titel = a.slice(1).join(' ').trim();
    if (!titel) { console.log('Titel fehlt: node werkzeuge/changelog.js --neu "Was gebaut wurde"'); process.exit(1); }
    const d = new Date(); const iso = d.toISOString().slice(0, 10); const [j, m, t] = iso.split('-');
    let zweig = 'aenderung';
    try { zweig = execSync('git rev-parse --abbrev-ref HEAD', { cwd: W }).toString().trim().replace(/[^a-z0-9-]+/gi, '-').toLowerCase(); } catch (e) {}
    fs.mkdirSync(ORDNER, { recursive: true });
    const datei = path.join(ORDNER, iso + '-' + zweig + '.md');
    if (fs.existsSync(datei)) { console.log('gibt es schon: ' + path.relative(W, datei)); process.exit(1); }
    fs.writeFileSync(datei, `## ${t}.${m}.${j} – ${titel}\n\n- \n- Prüfung: \n`);
    console.log('angelegt: ' + path.relative(W, datei));
  } else {
    const i = a.indexOf('--letzte'); const e = eintraege();
    console.log((i >= 0 ? e.slice(0, +a[i + 1] || 5) : e).join('\n\n'));
  }
}
module.exports = { eintraege };
