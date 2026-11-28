// Prüft werkzeuge/neue-woerter.js in einer Kopie von quelle/ (das Repository bleibt unverändert):
// Probe schreibt nichts, Fehlerzeilen brechen ab, --schreiben trägt Wort, Satz und Stufe ein und die App lädt.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');
const { chromium } = require('playwright');
const W = path.resolve(__dirname, '..');
(async () => {
  const R = []; const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message]); } };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'neue-woerter-'));
  fs.cpSync(path.join(W, 'quelle'), path.join(tmp, 'quelle'), { recursive: true });
  fs.cpSync(path.join(W, 'werkzeuge'), path.join(tmp, 'werkzeuge'), { recursive: true });
  fs.copyFileSync(path.join(W, 'bauen.js'), path.join(tmp, 'bauen.js'));
  const lauf = (inhalt, ...a) => { const f = path.join(tmp, 'e.txt'); fs.writeFileSync(f, inhalt); return spawnSync(process.execPath, [path.join(tmp, 'werkzeuge/neue-woerter.js'), f, ...a], { encoding: 'utf8' }); };
  const stand = () => ['01-daten-wortschatz', '05-daten-beispielsaetze', '07-daten-stufen'].map(n => fs.readFileSync(path.join(tmp, 'quelle/js', n + '.js'), 'utf8')).join('');
  const vorher = stand();
  const GUT = 'Kommunismus | пробаслово | Probewort | B2 | Это ___. | Das ist ein ___.\nAllgemeine Begriffe | второепроба | Zweitprobe; Nachprobe | C1 | Вот ___. | Hier ist eine ___.\n';

  await check('Probe ohne --schreiben ändert nichts', () => { const r = lauf(GUT); return { ok: r.status === 0 && stand() === vorher && /Probe/.test(r.stdout), info: r.stdout.split('\n')[0] }; });
  await check('vorhandenes Wort, unbekannte Kategorie und Satz ohne Lücke brechen ab, nichts geschrieben', () => {
    const r = lauf('Kommunismus | товарищ | Genosse | A1 | Он ___. | Er ist ___.\nQuatsch | ещёпроба | X | A1 | Это ___. | Das ist ___.\nKommunismus | третьепроба | Y | A1 | Это. | Das ist ___.\n' + GUT, '--schreiben');
    const z = r.stdout.split('\n').filter(l => l.startsWith('XX ')).length;
    return { ok: r.status === 1 && z === 3 && stand() === vorher, info: z + ' Fehlerzeilen' };
  });
  await check('--schreiben trägt beide Wörter ein und baut index.html', () => { const r = lauf(GUT, '--schreiben'); return { ok: r.status === 0 && fs.existsSync(path.join(tmp, 'index.html')), info: (r.stdout + r.stderr).trim().split('\n').slice(-3).join(' | ') }; });

  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(tmp, 'index.html')); await p.waitForTimeout(300);
  await check('neue Wörter in der App: Kategorie am Ende, Umschrift, Stufe, Satz', () => p.evaluate(() => {
    const f = [];
    [['пробаслово', 'Kommunismus', 'probaslowo', 'B2', 'Это пробаслово.'], ['второепроба', 'Allgemeine Begriffe', 'wtorojeproba', 'C1', 'Вот второепроба.']].forEach(([ru, kat, tr, st, satz]) => {
      const liste = getAllWordsOfCat(kat); const w = liste.find(x => x.ru === ru);
      if (!w) { f.push(ru + ' fehlt'); return; }
      if (liste[liste.length - 1].ru !== ru) f.push(ru + ' nicht am Ende');
      if (w.tr !== tr) f.push(ru + ' Umschrift ' + w.tr);
      if (wordLevel(w) !== st) f.push(ru + ' Stufe ' + wordLevel(w));
      const s = getWordSentence(w); if (!s || s.ru !== satz) f.push(ru + ' Satz ' + (s && s.ru));
    });
    const w2 = allVocabWords().find(x => x.ru === 'второепроба'); if (w2 && w2.de.join(',') !== 'Zweitprobe,Nachprobe') f.push('Übersetzungen ' + w2.de);
    return { ok: f.length === 0, info: f.join(', ') };
  }));
  await check('keine JS-Fehler', () => ({ ok: errs.length === 0, info: errs.slice(0, 3).join(' | ') }));
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
})();
