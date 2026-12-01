const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Zusammengelegte Karten (MERGED_CARDS) beim Abgleich (1.12.2026): Einzelkarten-Schlüssel („объяснить“), die über eine
// Sicherung oder lernstand.json zurückkommen, dürfen den Lernstand der Karte nicht bei jedem Öffnen erhöhen und müssen
// den Fehlerzähler („Oft falsch“) behalten. Anlass: „объяснять / объяснить“ stieg bei jedem Öffnen am Handy um 1.
const { chromium } = require('playwright');
const TOKEN = 'github_pat_' + 'A'.repeat(40);
const KARTE = 'объяснять / объяснить', TEIL = 'объяснить';
(async () => {
  const b = await chromium.launch(); const errs = []; const R = [];
  const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message.slice(0, 200)]); } };
  const T = Date.UTC(2026, 10, 25, 10, 0, 0);
  // GitHub-Speicher nachgebildet
  const gh = { file: null, sha: 0, puts: 0 };
  const enc = s => Buffer.from(s, 'utf8').toString('base64'), dec = s => Buffer.from(s, 'base64').toString('utf8');
  const ctx = await b.newContext();
  await ctx.route('https://api.github.com/**', async route => {
    const req = route.request(); const url = new URL(req.url());
    const json = (status, body) => route.fulfill({ status, contentType: 'application/json', headers: { 'access-control-allow-origin': '*' }, body: JSON.stringify(body) });
    if (req.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'Authorization, Content-Type', 'access-control-allow-methods': 'GET, PUT' } });
    if (url.pathname === '/repos/ich/lernstand') return json(200, { private: true });
    if (req.method() === 'GET') return gh.file === null ? json(404, {}) : json(200, { sha: 's' + gh.sha, encoding: 'base64', content: enc(gh.file) });
    const body = JSON.parse(req.postData()); gh.puts++;
    if (gh.file !== null && body.sha !== 's' + gh.sha) return json(409, {});
    gh.file = dec(body.content); gh.sha++; return json(200, {});
  });
  // Ausgangsstand: Gerät kennt nur die Karte (Fehlerzähler 3), lernstand.json enthält zusätzlich einen alten Einzelkarten-Eintrag
  await ctx.addInitScript(([T, TOKEN, KARTE, TEIL]) => {
    if (!/\/index\.html$/.test(location.pathname) || localStorage.getItem('__pruefung-start')) return;
    localStorage.setItem('__pruefung-start', '1');
    localStorage.setItem('vokabeltrainer-scores-split', '1');
    localStorage.setItem('vokabeltrainer-scores', JSON.stringify({ [KARTE]: { correct: 5, wrong: 8, box: 1, lastSeen: T } }));
    localStorage.setItem('vokabeltrainer-lifetime', JSON.stringify({ ver: 3, run: 1, v: { [KARTE]: { c: 5, w: 8, mb: 1, l: T - 864e6, d: 1, dd: T, z: T, dw: 0, f: 3 } }, g: {} }));
    localStorage.setItem('vokabeltrainer-gh-settings', JSON.stringify({ repo: 'ich/lernstand', device: 'Handy', loadOnOpen: true }));
    localStorage.setItem('vokabeltrainer-gh-token', TOKEN);
  }, [T, TOKEN, KARTE, TEIL]);
  gh.file = JSON.stringify({ app: 'russisch-sprachtool-v2', version: 2, saved: new Date(T).toISOString(), device: 'PC', data: {
    'vokabeltrainer-scores-v2': JSON.stringify({ f: 2, e: { [KARTE]: [5, 8, 1, 1], [TEIL]: [0, 1, 0, 1] } }),
    'vokabeltrainer-lifetime-v2': JSON.stringify({ f: 2, ver: 3, run: 1, v: { [KARTE]: { c: 5, w: 8, mb: 1, l: T - 864e6, d: 1, dd: T, z: T, dw: 0, f: 3 }, [TEIL]: { c: 0, w: 1, mb: 0, l: T - 864e6, d: 0, dd: T - 864e6, z: T - 864e6, dw: 0 } }, g: {} }),
    'vokabeltrainer-bookmarks': JSON.stringify([TEIL]) } });
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  const stand = () => p.evaluate(([KARTE, TEIL]) => { const l = loadLifetime().v, s = loadState(SCORES_STORAGE_KEY) || {};
    return { f: lifeFehler(l[KARTE]), c: l[KARTE] && l[KARTE].c, w: l[KARTE] && l[KARTE].w, teilLife: !!l[TEIL], teilScores: !!s[TEIL], sw: s[KARTE] && s[KARTE].wrong, bm: JSON.parse(localStorage.getItem('vokabeltrainer-bookmarks') || '[]') }; }, [KARTE, TEIL]);
  const verlauf = [];
  for (let i = 0; i < 4; i++) {
    if (i === 0) await p.goto('file://' + APP_PATH); else await p.reload();
    await p.waitForTimeout(700);   // Laden beim Öffnen
    await p.evaluate(() => ghSync()); await p.waitForTimeout(300);
    gh.status = await p.evaluate(() => document.getElementById('gh-status').textContent);
    verlauf.push(await stand());
  }
  await check('Fehlerzähler bleibt beim wiederholten Öffnen und Abgleichen gleich (3)', () => ({ ok: verlauf.every(v => v.f === 3), info: verlauf.map(v => v.f).join(' → ') }));
  await check('Richtig/falsch der Karte wachsen nicht von selbst', () => ({ ok: verlauf.every(v => v.c === 5 && v.w === 8 && v.sw === 8), info: verlauf.map(v => v.c + '/' + v.w + ' · ' + v.sw).join(' → ') }));
  await check('Einzelkarten-Schlüssel bleiben nicht im Speicher des Geräts', () => ({ ok: verlauf.every(v => !v.teilLife && !v.teilScores), info: JSON.stringify(verlauf[verlauf.length - 1]) }));
  await check('Merkliste: Einzelkarte wird zur Karte', () => ({ ok: verlauf.every(v => v.bm.length === 1 && v.bm[0] === KARTE), info: JSON.stringify(verlauf[0].bm) }));
  await check('lernstand.json enthält danach keine Einzelkarten-Schlüssel mehr', () => {
    const d = JSON.parse(gh.file).data; const l = JSON.parse(d['vokabeltrainer-lifetime-v2']), s = JSON.parse(d['vokabeltrainer-scores-v2']);
    return { ok: !(TEIL in l.v) && !(TEIL in (s.e || s)), info: gh.puts + ' Uploads · ' + gh.status };
  });
  await check('Sicherung nur mit Einzelkarten (alter Stand): Zählungen werden zusammengezählt', () => p.evaluate(() => {
    const T = Date.now(), K = 'просить / попросить';
    const ch = mergeAllFromBackup({ 'vokabeltrainer-lifetime': JSON.stringify({ v: { 'просить': { c: 2, w: 3, mb: 1, l: T, d: 1, dd: T, z: T, f: 2 }, 'попросить': { c: 1, w: 2, mb: 1, l: T, d: 1, dd: T, z: T, f: 1 } }, g: {} }) });
    const e = loadLifetime().v[K]; const l = loadState(LIFETIME_KEY).v;
    return { ok: ch && e && e.c === 3 && e.w === 5 && lifeFehler(e) === 3 && !l['просить'] && !l['попросить'], info: JSON.stringify(e) };
  }));
  await check('keine JS-Fehler', () => ({ ok: errs.length === 0, info: errs.slice(0, 3).join(' | ') }));
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
  await b.close();
})();
