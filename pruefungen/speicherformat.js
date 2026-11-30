const APP_PATH = require('path').resolve(__dirname, '..', 'index.html');
// Speicherformat 2 (30.11.2026, #241): Lernstand kompakt in localStorage, Sicherung und lernstand.json;
// altes Format wird gelesen und übernommen, alte App-Fassungen weisen die neue Datei ab.
const { chromium } = require('playwright');
const TOKEN = 'github_pat_' + 'A'.repeat(40);
const ALT = { ru: 'vokabeltrainer-scores', de: 'vokabeltrainer-scores-de-ru', g: 'vokabeltrainer-grammar-srs', life: 'vokabeltrainer-lifetime' };
(async () => {
  const b = await chromium.launch(); const errs = []; const R = [];
  const check = async (n, f) => { try { const r = await f(); const ok = typeof r === 'object' ? r.ok : r; R.push([ok ? 'OK ' : 'XX ', n, r && r.info || '']); } catch (e) { R.push(['XX ', n, e.message.slice(0, 200)]); } };
  const T = Date.UTC(2026, 10, 20, 10, 0, 0, 123);
  // alter Stand (Format 1) wie vor dem Umbau
  const altScores = { 'дом': { correct: 2, wrong: 1, box: 2, lastSeen: T }, 'кот': { correct: 0, wrong: 3, box: 0, lastSeen: T + 5 } };
  const altDe = { 'лес': { correct: 1, wrong: 0, box: 1, lastSeen: T } };
  const altG = { conj: { 'я + делать': { correct: 1, wrong: 0, box: 1, lastSeen: T } }, muster: { 'ca|hart|fem|Gen.': { correct: 3, wrong: 0, box: 3, lastSeen: T, w: ['мама', 'вода'] } }, hearquiz: { x: { correct: 0, wrong: 0, box: 0, lastSeen: T, seenOnly: true } } };
  const altLife = { ver: 3, run: 1, v: { 'дом': { c: 4, w: 1, mb: 2, l: T - 864e5, d: 2, dd: T, lr: 1, z: T, dw: 0, f: 0 }, 'кот': { c: 1, w: 3, mb: 1, l: T, d: 1, dd: T, lr: 0, z: T, dw: 0 } }, g: { conj: { 'я + делать': { c: 1, w: 0, mb: 1, l: T, d: 1, dd: T, z: T, dw: 0, f: 2 } } }, lv: { A1: T } };

  // ── Übernahme aus dem alten Format beim Start ──
  const ctx = await b.newContext();
  await ctx.addInitScript(([A, s, de, g, life]) => {
    if (location.protocol !== 'file:' || window.name.includes('__alt;')) return; window.name += '__alt;';   // Sperre über window.name wie unten (sessionStorage ging unter Last verloren)
    localStorage.setItem(A.ru, JSON.stringify(s)); localStorage.setItem(A.de, JSON.stringify(de));
    localStorage.setItem(A.g, JSON.stringify(g)); localStorage.setItem(A.life, JSON.stringify(life));
  }, [ALT, altScores, altDe, altG, altLife]);
  const p = await ctx.newPage(); p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + APP_PATH); await p.waitForTimeout(400);
  const ev = (f, a) => p.evaluate(f, a);
  await check('Start: alte Schlüssel übernommen und gelöscht, neue im Format 2', () => ev(A => {
    const alt = Object.values(A).filter(k => localStorage.getItem(k) !== null);
    const neu = [SCORES_STORAGE_KEY, SCORES_DE_RU_KEY, GRAMMAR_SRS_KEY, LIFETIME_KEY].map(k => { try { return JSON.parse(localStorage.getItem(k)).f; } catch (e) { return 'fehlt'; } });
    return { ok: !alt.length && neu.every(f => f === 2), info: 'alt übrig: ' + alt.join(',') + ' · Format: ' + neu.join(',') };
  }, ALT));
  await check('Start: Übungsstand, Grammatik und Gesamtstand inhaltlich gleich (Zeit auf die Sekunde)', () => ev(([s, de, g, life, T]) => {
    const sek = t => Math.ceil(t / 1000) * 1000;
    const sc = loadState(SCORES_STORAGE_KEY), sd = loadState(SCORES_DE_RU_KEY), gs = loadGrammarSrs(), lt = loadLifetime();
    const f = [];
    Object.entries(s).forEach(([k, e]) => { const x = sc[k]; if (!x || x.correct !== e.correct || x.wrong !== e.wrong || x.box !== e.box || x.lastSeen !== sek(e.lastSeen)) f.push('scores ' + k); });
    if (!sd['лес'] || sd['лес'].correct !== 1) f.push('de-ru');
    if (!gs.muster || JSON.stringify(gs.muster['ca|hart|fem|Gen.'].w) !== JSON.stringify(['мама', 'вода'])) f.push('Wortliste');
    if (!gs.hearquiz || gs.hearquiz.x.seenOnly !== true) f.push('seenOnly');
    if (gs.conj['я + делать'].correct !== 1) f.push('Grammatik');
    const d = lt.v['дом'], k = lt.v['кот'], c = lt.g.conj['я + делать'];
    if (!d || d.c !== 4 || d.w !== 1 || d.mb !== 2 || d.l !== sek(life.v['дом'].l) || d.d !== 2 || d.dd !== sek(T) || d.z !== sek(T) || d.f !== 0) f.push('Gesamtstand дом ' + JSON.stringify(d));
    if (!k || k.f !== undefined || k.w !== 3) f.push('Gesamtstand кот (ohne Fehlerzähler) ' + JSON.stringify(k));
    if (!c || c.f !== 2) f.push('Gesamtstand Grammatik');
    if (!lt.lv || lt.lv.A1 !== T || lt.ver !== 3) f.push('Stufen/Version');
    if (!scores['дом'] && !scores[getKey(allVocabWords().find(w => w.ru === 'дом'))]) f.push('scores im Arbeitsspeicher');
    return { ok: !f.length, info: f.join(' | ') };
  }, [altScores, altDe, altG, altLife, T]));
  await check('Packen ist verlustfrei und stabil (packen → lesen → packen gleich)', () => ev(() => {
    const f = [];
    [['srs', SCORES_STORAGE_KEY], ['grammar', GRAMMAR_SRS_KEY], ['life', LIFETIME_KEY]].forEach(([k, key]) => {
      const raw = localStorage.getItem(key), x = unpackState(k, raw), raw2 = packState(k, x);
      if (raw !== raw2) f.push(k + ': ' + raw.slice(0, 60) + ' ≠ ' + raw2.slice(0, 60));
    });
    // unbekannte Felder bleiben als Objekt erhalten
    const fremd = { a: { correct: 1, wrong: 0, box: 1, lastSeen: 5e12, neu: 'x' } };
    if (JSON.stringify(unpackState('srs', packState('srs', fremd))) !== JSON.stringify(fremd)) f.push('unbekanntes Feld');
    const lf = { v: { a: { c: 1, w: 0, mb: 0, l: 0, d: 0, dd: 0, z: 0, dw: 0, xy: 3 } }, g: {} };
    if (JSON.stringify(unpackState('life', packState('life', lf)).v.a) !== JSON.stringify(lf.v.a)) f.push('unbekanntes Feld Gesamtstand');
    return { ok: !f.length, info: f.join(' | ') };
  }));
  await check('Zeit wird aufgerundet: nach einem Zurücksetzen Geübtes bleibt nach dem Packen danach', () => ev(() => {
    const mark = Date.now(), e = { correct: 1, wrong: 0, box: 1, lastSeen: mark + 1 };
    return unpackState('srs', packState('srs', { x: e })).x.lastSeen > mark;
  }));
  await check('alter Tab schreibt weiter in den alten Schlüssel → beim nächsten Start zusammengeführt', async () => {
    // Den Schreibvorgang des alten Tabs macht die neu geladene Seite selbst, bevor die App startet: per evaluate geschrieben und
    // sofort neu geladen ging er unter Last manchmal verloren (Chromium gibt localStorage verzögert weiter; 30.11.2026)
    await ctx.addInitScript(A => {
      if (location.protocol !== 'file:' || window.name.includes('__altTab')) return; window.name += '__altTab';   // Sperre über window.name: bleibt beim Neuladen sofort erhalten
      localStorage.setItem(A.ru, JSON.stringify({ 'кот': { correct: 1, wrong: 3, box: 1, lastSeen: Date.now() }, 'рыба': { correct: 1, wrong: 0, box: 1, lastSeen: Date.now() } }));
    }, ALT);
    await p.reload(); await p.waitForTimeout(400);
    return ev(A => { const s = loadState(SCORES_STORAGE_KEY); return { ok: localStorage.getItem(A.ru) === null && s['рыба'] && s['кот'].correct === 1 && s['кот'].wrong === 3 && s['дом'].correct === 2, info: JSON.stringify(s['кот']) }; }, ALT);
  });
  await check('nach einer Antwort: Speicher im Format 2', async () => {
    await ev(() => { setAppView('vocab'); updateScore(allVocabWords().find(x => x.ru === 'вода'), true); flushSaves(); });
    return ev(() => { const x = JSON.parse(localStorage.getItem(SCORES_STORAGE_KEY)); const w = getKey(allVocabWords().find(v => v.ru === 'вода')); return { ok: x.f === 2 && Array.isArray(x.e[w]), info: JSON.stringify(x.e[w]) }; });
  });
  await check('Platzbedarf bei vollem Lernstand höchstens halb so groß wie im alten Format', () => ev(() => {
    const now = Date.now(), sc = {}, lt = { ver: 3, run: 1, v: {}, g: {} };
    allVocabWords().forEach(w => { const k = getKey(w); sc[k] = { correct: 1, wrong: 1, box: 1, lastSeen: now }; lt.v[k] = { c: 3, w: 1, mb: 2, l: now, d: 2, dd: now, lr: 0, z: now, dw: 0, f: 0 }; });
    const alt = JSON.stringify(sc).length + JSON.stringify(lt).length, neu = packState('srs', sc).length + packState('life', lt).length;
    return { ok: neu <= alt / 2, info: Math.round(alt / 1024) + ' K → ' + Math.round(neu / 1024) + ' K Zeichen (' + Math.round(100 * neu / alt) + ' %)' };
  }));
  await check('Sicherung: neue Kennung, Version 2, nur neue Schlüssel', () => ev(A => {
    const d = ghBuildPayload(); const altDa = Object.values(A).filter(k => k in d.data);
    const altApp = ['russisch-sprachtool', 'russisch-vokabeltrainer'];   // was App-Fassungen vor dem Umbau annehmen
    return { ok: d.app === 'russisch-sprachtool-v2' && !altApp.includes(d.app) && d.version === 2 && !altDa.length && JSON.parse(d.data[LIFETIME_KEY]).f === 2, info: d.app + ' v' + d.version + ' ' + altDa.join(',') };
  }, ALT));
  await check('alte Sicherung (Format 1, alte Kennung) wird eingelesen und zusammengeführt', () => ev(A => {
    const w = getKey(allVocabWords().find(x => x.ru === 'море'));
    const ch = mergeAllFromBackup({ [A.ru]: JSON.stringify({ [w]: { correct: 2, wrong: 0, box: 2, lastSeen: Date.now() } }), [A.life]: JSON.stringify({ v: { [w]: { c: 2, w: 0, mb: 2, l: Date.now(), d: 1, dd: Date.now() } }, g: {} }) });
    const s = loadState(SCORES_STORAGE_KEY), l = loadState(LIFETIME_KEY);
    return { ok: ch && s[w] && s[w].correct === 2 && l.v[w] && l.v[w].c >= 2 && localStorage.getItem(A.ru) === null && ghValidPayload({ app: 'russisch-sprachtool', data: {} }), info: '' };
  }, ALT));
  await check('Wortzahl einer Sicherung in beiden Formaten', () => ev(A => {
    const alt = stateWordCount({ [A.ru]: JSON.stringify({ a: {}, b: {} }), [A.de]: JSON.stringify({ c: {} }) });
    const neu = stateWordCount({ [SCORES_STORAGE_KEY]: packState('srs', { a: { correct: 1, wrong: 0, box: 1, lastSeen: 1 } }) });
    return { ok: alt === 3 && neu === 1, info: alt + ' / ' + neu };
  }, ALT));
  // ── GitHub: lernstand.json im alten Format ──
  const gh = { file: null, sha: 0, puts: 0 };
  const enc = s => Buffer.from(s, 'utf8').toString('base64'), dec = s => Buffer.from(s, 'base64').toString('utf8');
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
  const many = {}; for (let i = 0; i < 30; i++) many['слово' + i] = { correct: 1, wrong: 0, box: 1, lastSeen: T };
  gh.file = JSON.stringify({ app: 'russisch-sprachtool', version: 1, saved: new Date(T).toISOString(), data: { [ALT.ru]: JSON.stringify(many), [ALT.life]: JSON.stringify({ ver: 3, run: 1, v: {}, g: {} }) } });
  await ev(T => { localStorage.setItem('vokabeltrainer-gh-settings', JSON.stringify({ repo: 'ich/lernstand', device: 'x' })); localStorage.setItem('vokabeltrainer-gh-token', T); }, TOKEN);
  await check('GitHub: alte lernstand.json wird übernommen und im Format 2 neu geschrieben', async () => {
    await ev(() => ghSync()); await p.waitForTimeout(300);
    const st = await ev(() => document.getElementById('gh-status').textContent);
    const d = JSON.parse(gh.file);
    const n = await ev(() => Object.keys(loadState(SCORES_STORAGE_KEY)).filter(k => k.startsWith('слово')).length);
    return { ok: gh.puts === 1 && d.app === 'russisch-sprachtool-v2' && !(ALT.ru in d.data) && JSON.parse(d.data['vokabeltrainer-scores-v2']).f === 2 && n === 30, info: st + ' · ' + gh.puts + ' Uploads · ' + n + ' Wörter' };
  });
  await check('GitHub: danach ohne Änderung kein Upload', async () => { await ev(() => ghSync()); return { ok: gh.puts === 1, info: gh.puts + ' Uploads' }; });
  await check('GitHub: Datei einer alten App-Fassung mit gleichem Inhalt wird trotzdem neu geschrieben', async () => {
    const d = JSON.parse(gh.file); d.app = 'russisch-sprachtool'; d.version = 1; gh.file = JSON.stringify(d); gh.sha++;
    const n = gh.puts; await ev(() => ghSync());
    return { ok: gh.puts === n + 1 && JSON.parse(gh.file).app === 'russisch-sprachtool-v2', info: (gh.puts - n) + ' Uploads' };
  });
  await check('keine JS-Fehler', () => ({ ok: errs.length === 0, info: errs.slice(0, 3).join(' | ') }));
  R.forEach(r => console.log(r[0], r[1], r[2] ? '· ' + r[2] : ''));
  console.log('\n' + R.filter(r => r[0] === 'OK ').length + ' von ' + R.length + ' bestanden');
  if (R.some(r => r[0] !== 'OK ')) process.exitCode = 1;
  await b.close();
})();
