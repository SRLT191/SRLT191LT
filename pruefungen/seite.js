// Prüft die veröffentlichte Seite, wie der Workflow seite.yml sie baut (node bauen.js --seite):
// genau index.html, manifest.webmanifest, sw.js und icons/; index.html gleich dem Bauergebnis;
// jede Datei, die der Service Worker speichert und die Seite verlinkt, ist dabei; nichts anderes geht online;
// die Seite lädt aus dem Ordner ohne Fehler; der Workflow ist auf Prüfsummen gepinnt und läuft nur nach grünen Prüfungen.
const fs = require('fs');
const os = require('os');
const path = require('path');
const { chromium } = require('playwright');
const W = path.resolve(__dirname, '..');
const { bauen, seite } = require(path.join(W, 'bauen.js'));
(async () => {
  const R = []; const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message]); } };
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'seite-'));
  const ziel = seite(path.relative(W, path.join(tmp, '_site')));
  const alle = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? alle(path.join(d, e.name)).map(x => e.name + '/' + x) : [e.name]);
  const dateien = alle(ziel).sort();

  await check('nur Seitendateien, keine Quellen, Prüfungen oder Dokumente', () => {
    const fremd = dateien.filter(f => !/^(index\.html|manifest\.webmanifest|sw\.js|icons\/[a-z0-9-]+\.png)$/.test(f));
    return { ok: fremd.length === 0 && dateien.includes('index.html'), info: dateien.length + ' Dateien' + (fremd.length ? ', fremd: ' + fremd.join(', ') : '') };
  });
  await check('index.html der Seite = Bauergebnis aus quelle/', () => fs.readFileSync(path.join(ziel, 'index.html'), 'utf8') === bauen());
  await check('alle Dateien des Service Workers sind dabei', () => {
    const sw = fs.readFileSync(path.join(ziel, 'sw.js'), 'utf8');
    const liste = [...(sw.match(/const DATEIEN = \[([\s\S]*?)\];/) || [, ''])[1].matchAll(/'\.\/([^']+)'/g)].map(m => m[1]);
    const fehlt = liste.filter(f => !dateien.includes(f));
    return { ok: liste.length > 0 && fehlt.length === 0, info: liste.length + ' Dateien' + (fehlt.length ? ', fehlt: ' + fehlt.join(', ') : '') };
  });
  await check('alle von index.html verlinkten lokalen Dateien sind dabei', () => {
    const h = fs.readFileSync(path.join(ziel, 'index.html'), 'utf8');
    const links = [...h.matchAll(/(?:href|src)="([^"#:?]+)"/g), ...h.matchAll(/register\('([^']+)'/g)].map(m => m[1].replace(/^\.\//, ''));
    const fehlt = [...new Set(links)].filter(f => !dateien.includes(f));
    return { ok: fehlt.length === 0, info: [...new Set(links)].length + ' Verweise' + (fehlt.length ? ', fehlt: ' + fehlt.join(', ') : '') };
  });
  await check('Workflow seite.yml: Actions auf Prüfsummen, läuft nach grünen Prüfungen, Schreibrechte nur im Veröffentlichen-Schritt', () => {
    const y = fs.readFileSync(path.join(W, '.github/workflows/seite.yml'), 'utf8');
    const uses = [...y.matchAll(/uses: (\S+)/g)].map(m => m[1]);
    const ungepinnt = uses.filter(u => !/@[0-9a-f]{40}$/.test(u));
    const nachPruefung = /workflow_run:[\s\S]*workflows: \[Prüfungen\]/.test(y) && /conclusion == 'success'/.test(y);
    const oben = y.split('\njobs:')[0];
    const ok = ungepinnt.length === 0 && nachPruefung && /contents: read/.test(oben) && !/pages: write/.test(oben) && /node bauen\.js --seite _site/.test(y);
    return { ok, info: uses.length + ' Actions' + (ungepinnt.length ? ', ungepinnt: ' + ungepinnt.join(', ') : '') + (nachPruefung ? '' : ', läuft nicht nach den Prüfungen') };
  });

  const b = await chromium.launch(); const p = await b.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(ziel, 'index.html')); await p.waitForTimeout(300);
  await check('Seite aus dem Ordner lädt, Wortschatz da, keine JS-Fehler', async () => {
    const n = await p.evaluate(() => typeof allVocabWords === 'function' ? allVocabWords().length : 0);
    return { ok: n > 1000 && errs.length === 0, info: n + ' Karten' + (errs.length ? ' · ' + errs.slice(0, 2).join(' | ') : '') };
  });
  await b.close(); fs.rmSync(tmp, { recursive: true, force: true });
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
})();
