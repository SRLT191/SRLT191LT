#!/usr/bin/env node
// Trägt bestätigte neue Wörter in einem Schritt an allen nötigen Stellen in quelle/ ein:
//   1. Wortschatz   quelle/js/01-daten-wortschatz.js   – ans Ende der Hauptliste der Kategorie
//   2. Beispielsatz quelle/js/05-daten-beispielsaetze.js – SENTENCE_OVERRIDES
//   3. Stufe        quelle/js/07-daten-stufen.js        – WORD_LEVEL_LISTS
// danach `node bauen.js`. Die Umschrift entsteht automatisch nach dem Schema der App (trLetters),
// wenn das Feld leer ist.
//
// Aufruf (aus dem Repository-Ordner):
//   node werkzeuge/neue-woerter.js eintrag.txt          → nur anzeigen, was eingetragen würde (Probe)
//   node werkzeuge/neue-woerter.js eintrag.txt --schreiben
//
// eintrag.txt: eine Zeile je Wort, Felder mit „|“ getrennt, Leerzeilen und #-Zeilen werden übersprungen:
//   Kategorie | russisch | Übersetzung1; Übersetzung2 | Stufe | Satz RU mit ___ | Satz DE mit ___ | Umschrift (optional)
// Beispiel:
//   Kommunismus | революция | Revolution | A2 | Это была ___. | Das war eine ___.
//
// Nur bestätigte Wörter, Übersetzungen und Sätze eintragen (CLAUDE.md, Ablauf Schritt 3).
// Das Skript bricht ab, ohne etwas zu schreiben, wenn eine Zeile nicht passt
// (unbekannte Kategorie, Wort schon vorhanden, Satz ohne genau eine Lücke, unbekannte Stufe …).
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const W = path.join(__dirname, '..');
const DATEI = {
  wort: path.join(W, 'quelle/js/01-daten-wortschatz.js'),
  satz: path.join(W, 'quelle/js/05-daten-beispielsaetze.js'),
  stufe: path.join(W, 'quelle/js/07-daten-stufen.js'),
  tr: path.join(W, 'quelle/js/09-seitenleiste-kategorien.js')
};
const STUFEN = ['A1', 'A2', 'B1', 'B2', 'C1'];

// trLetters aus der App holen, damit die Umschrift genau dem Schema der Daten folgt
function holeUmschrift() {
  const s = fs.readFileSync(DATEI.tr, 'utf8');
  const von = s.indexOf('const TR_MAP'), bis = s.indexOf('\n', s.indexOf('function trLetters('));
  if (von < 0 || bis < 0) throw new Error('trLetters nicht gefunden in ' + DATEI.tr);
  const ctx = {}; vm.createContext(ctx); vm.runInContext(s.slice(von, bis) + '\nthis.trLetters = trLetters;', ctx);
  return ctx.trLetters;
}

const js = s => JSON.stringify(s);                  // "…" mit Escapes
const einfach = s => "'" + s.replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";

function lies(datei) {
  const zeilen = fs.readFileSync(datei, 'utf8').split('\n');
  const eintraege = [];
  zeilen.forEach((z, i) => {
    if (!z.trim() || z.trim().startsWith('#')) return;
    const f = z.split('|').map(x => x.trim());
    if (f.length < 6) throw new Error('Zeile ' + (i + 1) + ': 6 Felder nötig (Kategorie | ru | de | Stufe | Satz RU | Satz DE), gefunden ' + f.length);
    const [kat, ru, de, stufe, satzRu, satzDe, tr] = f;
    eintraege.push({ zeile: i + 1, kat, ru, de: de.split(';').map(x => x.trim()).filter(Boolean), stufe: stufe.toUpperCase(), satzRu, satzDe, tr: tr || '' });
  });
  return eintraege;
}

function pruefe(e, wortText, satzText, stufenText, schonNeu) {
  const f = [];
  const kopf = new RegExp('^  (?:' + e.kat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '|"' + e.kat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '"|\'' + e.kat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\'): \\{$', 'm');
  if (!kopf.test(wortText)) f.push('Kategorie „' + e.kat + '“ gibt es nicht');
  if (!/[а-яё]/i.test(e.ru)) f.push('russisches Wort fehlt');
  if (/[a-z]/i.test(e.ru)) f.push('lateinische Buchstaben im russischen Wort');
  if (wortText.includes('{ru:' + js(e.ru) + ',') || schonNeu.has(e.ru)) f.push('„' + e.ru + '“ steht schon im Wortschatz');
  if (!e.de.length) f.push('keine Übersetzung');
  if (!STUFEN.includes(e.stufe)) f.push('Stufe „' + e.stufe + '“ unbekannt (A1–C1)');
  if ((e.satzRu.match(/___/g) || []).length !== 1) f.push('russischer Satz braucht genau eine Lücke ___');
  if ((e.satzDe.match(/___/g) || []).length !== 1) f.push('deutscher Satz braucht genau eine Lücke ___');
  if (satzText.includes('\n  ' + js(e.ru) + ':')) f.push('Satz für „' + e.ru + '“ gibt es schon');
  if (new RegExp("[|']" + e.ru.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "[|']").test(stufenText.slice(0, stufenText.indexOf('const LEVELS')))) f.push('„' + e.ru + '“ hat schon eine Stufe');
  if (/[㐀-鿿]/.test(e.ru + e.satzRu + e.satzDe + e.de.join(''))) f.push('Fremdzeichen (CJK)');
  if (/израил/i.test(e.ru + e.satzRu) || /israel/i.test(e.de.join(' ') + e.satzDe)) f.push('Sperrliste');
  if (e.ru.includes(' / ')) f.push('Aspektpaar-Karten „A / B“ bitte von Hand anlegen (MERGED_CARDS)');
  return f;
}

function trageWortEin(text, e) {
  const zeilen = text.split('\n');
  const start = zeilen.findIndex(z => z === '  ' + e.kat + ': {' || z === '  ' + js(e.kat) + ': {' || z === "  '" + e.kat + "': {");
  let ende = -1;
  for (let i = start + 1; i < zeilen.length; i++) {
    if (/^  \S.*: \{$/.test(zeilen[i]) || zeilen[i] === '};') break;
    if (zeilen[i] === '      ]') { ende = i; break; }
  }
  if (ende < 0) throw new Error('Ende der Hauptliste von „' + e.kat + '“ nicht gefunden');
  const vor = zeilen[ende - 1];
  if (/\}\s*$/.test(vor)) zeilen[ende - 1] = vor.replace(/\}\s*$/, '},');
  zeilen.splice(ende, 0, '        {ru:' + js(e.ru) + ', tr:' + js(e.tr) + ', de:[' + e.de.map(js).join(',') + ']}');
  return zeilen.join('\n');
}

function trageSatzEin(text, e) {
  const marke = '\n};\n\n// ── Mehrwort-Sätze (SENTENCE_PAIRS)';
  const i = text.indexOf(marke);
  if (i < 0) throw new Error('Ende von SENTENCE_OVERRIDES nicht gefunden');
  let vor = text.slice(0, i);
  if (!/,\s*$/.test(vor)) vor = vor.replace(/\s*$/, ',');
  const z = '\n  ' + js(e.ru) + ': [ { ru: ' + einfach(e.satzRu) + ', de: ' + einfach(e.satzDe) + ' } ],';
  return vor + z + text.slice(i);
}

function trageStufeEin(text, e) {
  const re = new RegExp("(\\n  " + e.stufe + ": '[^']*)'");
  if (!re.test(text)) throw new Error('Liste ' + e.stufe + ' in WORD_LEVEL_LISTS nicht gefunden');
  return text.replace(re, (m, a) => a + '|' + e.ru + "'");
}

function main() {
  const args = process.argv.slice(2);
  const datei = args.find(a => !a.startsWith('--'));
  if (!datei) { console.log(fs.readFileSync(__filename, 'utf8').split('\n').slice(1, 21).map(z => z.replace(/^\/\/ ?/, '')).join('\n')); process.exit(1); }
  const schreiben = args.includes('--schreiben');
  const trLetters = holeUmschrift();
  const eintraege = lies(datei);
  let wort = fs.readFileSync(DATEI.wort, 'utf8'), satz = fs.readFileSync(DATEI.satz, 'utf8'), stufe = fs.readFileSync(DATEI.stufe, 'utf8');

  const schonNeu = new Set(); let fehler = 0;
  for (const e of eintraege) {
    if (!e.tr) e.tr = trLetters(e.ru);
    const f = pruefe(e, wort, satz, stufe, schonNeu);
    schonNeu.add(e.ru);
    if (f.length) { fehler++; console.log('XX Zeile ' + e.zeile + ' (' + e.ru + '): ' + f.join('; ')); }
    else console.log('OK ' + e.kat + ' ← ' + e.ru + ' [' + e.tr + '] = ' + e.de.join(', ') + ' · ' + e.stufe + ' · ' + e.satzRu.replace('___', e.ru) + ' / ' + e.satzDe.replace('___', e.de[0]));
  }
  if (fehler) { console.log('\nNichts geschrieben: ' + fehler + ' Zeile(n) mit Fehlern.'); process.exit(1); }
  if (eintraege.length > 5) console.log('\nHinweis: ' + eintraege.length + ' Wörter – mehr als 5 pro Runde nur auf ausdrücklichen Wunsch.');
  if (!schreiben) { console.log('\nProbe – nichts geschrieben. Mit --schreiben eintragen.'); return; }

  for (const e of eintraege) { wort = trageWortEin(wort, e); satz = trageSatzEin(satz, e); stufe = trageStufeEin(stufe, e); }
  fs.writeFileSync(DATEI.wort, wort); fs.writeFileSync(DATEI.satz, satz); fs.writeFileSync(DATEI.stufe, stufe);
  console.log('\n' + eintraege.length + ' Wörter eingetragen (Wortschatz, Beispielsatz, Stufe).');
  execFileSync(process.execPath, [path.join(W, 'bauen.js')], { stdio: 'inherit' });
  console.log('Weiter: bash pruefungen/alle.sh --schnell, dann node pruefungen/zahlen.js --schreiben');
}

if (require.main === module) {
  try { main(); } catch (e) { console.log('XX ' + e.message); process.exit(1); }
}
