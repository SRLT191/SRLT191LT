// Zahlen in README.md, WARTUNGSPLAN.md und wartung/*.md gegen die App und den Plan selbst.
// node zahlen.js              → prüft; veraltete Zahl = Zeile „XX …“ und Exit-Code 1 (läuft so in alle.sh)
// node zahlen.js --schreiben  → trägt die aktuellen Zahlen ein
// Gezählt aus der App: Karten, Wörter, Karten mit zwei Wörtern, Kategorien, Karten je Stufe, Texte, Grammatikwerkzeuge je Oberkategorie.
// Gezählt aus dem Plan: Befehle je Tabelle (Bereichsdateien wartung/*.md) und insgesamt.
// „PLAN“ als Datei heißt: die Stelle steht in WARTUNGSPLAN.md oder einer der Bereichsdateien.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const WURZEL = path.resolve(__dirname, '..');
const SCHREIBEN = process.argv.includes('--schreiben');
const ZAHLWORT = ['null', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun', 'zehn', 'elf', 'zwölf', 'dreizehn', 'vierzehn',
  'fünfzehn', 'sechzehn', 'siebzehn', 'achtzehn', 'neunzehn', 'zwanzig', 'einundzwanzig', 'zweiundzwanzig', 'dreiundzwanzig', 'vierundzwanzig', 'fünfundzwanzig'];
const OBER = { verb: 'Verben', noun: 'Substantive', adj: 'Adjektive', pron: 'Pronomen', prep: 'Präpositionen', syntax: 'Sätze' };

function befehleJeTabelle(plan) {
  // Abschnitt „## X“ → Zahl der Tabellenzeilen, die mit „| Überprüfe/Prüfe/… |“ beginnen (Kopf und Trenner zählen nicht)
  const out = {}; let ab = null;
  for (const z of plan.split('\n')) {
    const m = z.match(/^## (.+)$/); if (m) { ab = m[1].trim(); continue; }
    if (!ab || ab === 'Sammelbefehle' || !z.startsWith('| ') || z.startsWith('| Befehl |') || z.startsWith('| ---')) continue;
    out[ab] = (out[ab] || 0) + 1;
  }
  return out;
}

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.join(WURZEL, 'index.html'));
  await page.waitForTimeout(300);
  const app = await page.evaluate(() => {
    const cats = Object.keys(vocab);
    const ws = cats.flatMap(c => getAllWordsOfCat(c));
    const zwei = ws.filter(w => / \/ /.test(w.ru)).length;
    const lv = {}; ws.forEach(w => { const l = wordLevel(w); lv[l] = (lv[l] || 0) + 1; });
    return { kategorien: cats.length, karten: ws.length, zwei, woerter: ws.length + zwei, lv, texte: TEXTE.length, hoeren: document.querySelectorAll('[id^="lchip-"]').length,
      gramm: Object.fromEntries(Object.entries(GRAMMAR_CATS).map(([k, v]) => [k, v.length])) };
  });
  await browser.close();

  const fmt = n => String(n);
  const werkzeuge = Object.values(app.gramm).reduce((a, b) => a + b, 0);
  const oberText = Object.entries(app.gramm).map(([k, n]) => (OBER[k] || k) + ' ' + n).join(', ');
  const lvText = ['A1', 'A2', 'B1', 'B2', 'C1'].map(l => l + ' ' + (app.lv[l] || 0)).join(' · ');

  const PLAN = ['WARTUNGSPLAN.md', ...fs.readdirSync(path.join(WURZEL, 'wartung')).filter(f => f.endsWith('.md')).sort().map(f => 'wartung/' + f)];
  const tab = befehleJeTabelle(PLAN.slice(1).map(f => fs.readFileSync(path.join(WURZEL, f), 'utf8')).join('\n'));
  const gesamt = Object.values(tab).reduce((a, b) => a + b, 0);

  // [Datei, Muster, Ersatz] – das Muster findet die Stelle unabhängig von der alten Zahl
  const regeln = [
    ['README.md', /\*\*Vokabeln:\*\* \d+ Karten \(\d+ Wörter\) in \d+ Kategorien/, `**Vokabeln:** ${app.karten} Karten (${app.woerter} Wörter) in ${app.kategorien} Kategorien`],
    ['README.md', /\*\*Grammatik:\*\* \d+ Werkzeuge/, `**Grammatik:** ${werkzeuge} Werkzeuge`],
    ['README.md', /\*\*Textverständnis:\*\* \d+ Texte/, `**Textverständnis:** ${app.texte} Texte`],
    ['PLAN', /\*\*Umfang heute:\*\* \d+ Karten mit \d+ russischen Wörtern in \d+ Kategorien \(\d+ Karten mit zwei Wörtern/,
      `**Umfang heute:** ${fmt(app.karten)} Karten mit ${app.woerter} russischen Wörtern in ${app.kategorien} Kategorien (${app.zwei} Karten mit zwei Wörtern`],
    ['PLAN', /\d+ Grammatikwerkzeuge in \d+ Oberkategorien \([^)]*\)/, `${werkzeuge} Grammatikwerkzeuge in ${Object.keys(app.gramm).length} Oberkategorien (${oberText})`],
    ['PLAN', /\d+ Grammatik- und \d+ Hörwerkzeuge/, `${werkzeuge} Grammatik- und ${app.hoeren} Hörwerkzeuge`],
    ['PLAN', /Oberkategorien \([^)]*\) und \d+ Hörwerkzeuge/, `Oberkategorien (${oberText}) und ${app.hoeren} Hörwerkzeuge`],
    ['PLAN', /Ansicht Textverständnis \(Texte nach Stufe zum Übersetzen; \d+ Texte/, `Ansicht Textverständnis (Texte nach Stufe zum Übersetzen; ${app.texte} Texte`],
    ['PLAN', /\(Karten: A1 \d+ · A2 \d+ · B1 \d+ · B2 \d+ · C1 \d+;/, `(Karten: ${lvText};`],
    ['PLAN', /Alle neun Tabellen, also jeden Befehl dieses Plans \(\d+ Befehle\)/, `Alle neun Tabellen, also jeden Befehl dieses Plans (${gesamt} Befehle)`],
  ];
  for (const [ab, n] of Object.entries(tab)) {
    if (n < 2) continue; // „Der Befehl der Tabelle …“
    const esc = ab.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    regeln.push(['PLAN', new RegExp('Alle \\S+ Befehle der Tabelle \\*' + esc + '\\*'), `Alle ${ZAHLWORT[n] || n} Befehle der Tabelle *${ab}*`]);
  }

  const inhalt = {}; let fehler = 0, geaendert = 0;
  const lade = d => (inhalt[d] = inhalt[d] || fs.readFileSync(path.join(WURZEL, d), 'utf8'));
  for (let [datei, muster, ersatz] of regeln) {
    if (datei === 'PLAN') datei = PLAN.find(d => muster.test(lade(d))) || 'WARTUNGSPLAN.md';
    lade(datei);
    const m = inhalt[datei].match(muster);
    if (!m) { fehler++; console.log(`XX ${datei}: Stelle nicht gefunden (${muster})`); continue; }
    if (m[0] === ersatz) { console.log(`OK  ${datei}: ${ersatz.slice(0, 90)}`); continue; }
    if (SCHREIBEN) { inhalt[datei] = inhalt[datei].replace(muster, ersatz); geaendert++; console.log(`--  ${datei}: ${m[0]} → ${ersatz}`); }
    else { fehler++; console.log(`XX ${datei}: veraltet „${m[0].slice(0, 120)}“ – richtig „${ersatz.slice(0, 120)}“ (node pruefungen/zahlen.js --schreiben)`); }
  }
  if (SCHREIBEN) for (const [datei, s] of Object.entries(inhalt)) fs.writeFileSync(path.join(WURZEL, datei), s);
  console.log(`${regeln.length - fehler} von ${regeln.length} bestanden` + (SCHREIBEN ? ` · ${geaendert} Zahlen eingetragen` : ''));
  process.exit(fehler ? 1 : 0);
})();
