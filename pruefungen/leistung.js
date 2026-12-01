const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Leistung (1.12.2026, PR #273): Vokabelliste baut sich stückweise auf, Datumsformat einmal angelegt,
// große Datenteile beim Bauen als JSON.parse eingebettet (gleiche Werte wie in quelle/)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), vm = require('vm');
const { datenAlsJson } = require('../bauen.js');
(async () => {
  const R = []; const errs = [];
  const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message.slice(0, 200)]); } };
  // ── Bauen: Datenteile als JSON, Werte unverändert ──
  const Q = path.join(__dirname, '..', 'quelle', 'js');
  await check('Datenteile beim Bauen als JSON: dieselben Werte wie in quelle/', () => {
    const f = [], umgewandelt = [];
    const werte = src => { const ctx = {}; vm.runInNewContext(src.replace(/^(const|let) /gm, 'var '), ctx, { timeout: 20000 }); const o = {}; Object.keys(ctx).forEach(k => { o[k] = JSON.stringify(ctx[k]); }); return o; };
    for (const d of fs.readdirSync(Q).filter(x => /^\d\d-daten-/.test(x)).sort()) {
      const src = fs.readFileSync(path.join(Q, d), 'utf8'), neu = datenAlsJson(src);
      const namen = [...neu.matchAll(/^(?:const|let|var) (\w+) = JSON\.parse\(/gm)].map(m => m[1]);
      if (!namen.length) continue;
      umgewandelt.push(...namen);
      let a, b; try { a = werte(src); b = werte(neu); } catch (e) { f.push(d + ': nicht einzeln ausführbar (' + e.message.slice(0, 40) + ')'); continue; }
      namen.forEach(n => { if (a[n] !== b[n]) f.push(d + ': ' + n + ' anders'); });
    }
    return { ok: !f.filter(x => / anders$/.test(x)).length && umgewandelt.includes('vocab') && umgewandelt.includes('SENTENCE_PAIRS') && umgewandelt.includes('TEXTE'), info: umgewandelt.length + ' Deklarationen' + (f.length ? ' · ' + f.join(' | ') : '') };
  });
  await check('eingebettete JSON-Daten enthalten kein „</“ (würde das Skript beenden)', () => {
    const z = fs.readFileSync(APP_PATH, 'utf8').split('\n').filter(l => /^(const|let|var) \w+ = JSON\.parse\(/.test(l));
    return { ok: z.length >= 8 && !z.some(l => l.includes('</')), info: z.length + ' Zeilen' };
  });
  // ── Vokabelliste ──
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 850 } }); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(300);
  await p.evaluate(() => { const now = Date.now(), sc = {}, lt = { ver: 3, run: 1, v: {}, g: {} };
    allVocabWords().forEach((w, i) => { const k = getKey(w); sc[k] = { correct: 1, wrong: i % 3, box: 1, lastSeen: now - i * 6e4 }; lt.v[k] = { c: 3, w: 1, mb: 2, l: now - 864e5 * 30, d: 1 + i % 5, dd: now - 864e5, z: now, dw: 0, f: i % 4 }; });
    storeState(SCORES_STORAGE_KEY, sc); storeState(SCORES_DE_RU_KEY, sc); storeState(LIFETIME_KEY, lt); flushSaves(); });
  await p.reload(); await p.waitForTimeout(400);
  await check('Datum in der Liste wie bisher (TT.MM.JJJJ, HH:MM)', () => p.evaluate(() => {
    const t = Date.UTC(2026, 11, 1, 10, 5), alt = new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    return { ok: lifeDateTime(t) === alt && /^\d\d\.\d\d\.\d{4}, \d\d:\d\d$/.test(alt), info: lifeDateTime(t) };
  }));
  await check('Vokabelliste mit vollem Lernstand: erste Zeilen sofort, alle kurz danach', () => p.evaluate(async () => {
    setAppView('vocab'); selectMainCat('all');
    const t0 = performance.now(); openVocabList(); const sofort = document.querySelectorAll('#vocab-table-body tr').length;
    await new Promise(r => requestAnimationFrame(() => setTimeout(r, 0))); const t1 = performance.now() - t0;
    const alle = vocabListRows.length; let n = 0; const ende = performance.now() + 10000;
    while ((n = document.querySelectorAll('#vocab-table-body tr').length) < alle && performance.now() < ende) await new Promise(r => setTimeout(r, 50));
    const t2 = performance.now() - t0;
    const nr = [...document.querySelectorAll('#vocab-table-body tr')].map(tr => +tr.dataset.i), reihe = nr.every((x, i) => x === i);
    return { ok: sofort >= 100 && sofort < alle && t1 < 800 && n === alle && reihe, info: 'sofort ' + sofort + ' Zeilen in ' + Math.round(t1) + ' ms · alle ' + n + '/' + alle + ' nach ' + Math.round(t2) + ' ms' };
  }));
  await check('heruntergerollt (z. B. Merkzeichen): alles auf einmal, Rollposition bleibt', () => p.evaluate(() => {
    const vb = document.querySelector('#overlay-vocab .overlay-body'); vb.scrollTop = 3000; const vor = vb.scrollTop;
    renderVocabTable(); const n = document.querySelectorAll('#vocab-table-body tr').length;
    return { ok: n === vocabListRows.length && Math.abs(vb.scrollTop - vor) < 2 && vor > 2000, info: n + ' Zeilen · ' + vor + ' → ' + vb.scrollTop };
  }));
  await check('Suche während des Aufbaus: nur Treffer, kein Rest der alten Liste', () => p.evaluate(async () => {
    const vb = document.querySelector('#overlay-vocab .overlay-body'); vb.scrollTop = 0; renderVocabTable();
    document.getElementById('vocab-search').value = 'дом'; renderVocabTable();
    await new Promise(r => setTimeout(r, 300));
    const n = document.querySelectorAll('#vocab-table-body tr').length;
    document.getElementById('vocab-search').value = ''; renderVocabTable(); vocabListFlush();
    const m = document.querySelectorAll('#vocab-table-body tr').length;
    return { ok: n < 60 && m === vocabListRows.length, info: n + ' Treffer · nach Flush ' + m + '/' + vocabListRows.length };
  }));
  await check('Klick auf eine spät eingefügte Zeile öffnet das richtige Wort', () => p.evaluate(() => {
    const tr = document.querySelector('#vocab-table-body tr[data-i="2500"]'); if (!tr) return { ok: false, info: 'Zeile fehlt' };
    const w = vocabListRows[2500]; tr.querySelector('.td-de').click();
    const t = (document.getElementById('overlay-word') || document.body).textContent;
    return { ok: t.includes(w.ru), info: w.ru };
  }));
  await check('Schließen während des Aufbaus: Liste bleibt leer', () => p.evaluate(async () => {
    document.querySelectorAll('.overlay.open').forEach(o => o.classList.remove('open'));
    openVocabList(); closeOverlay('overlay-vocab'); await new Promise(r => setTimeout(r, 600));
    return { ok: document.getElementById('vocab-table-body').children.length === 0, info: document.getElementById('vocab-table-body').children.length + ' Zeilen' };
  }));
  await check('keine JS-Fehler', () => ({ ok: errs.length === 0, info: errs.slice(0, 3).join(' | ') }));
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
  await b.close();
})();
