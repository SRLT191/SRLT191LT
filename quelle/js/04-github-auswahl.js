let ghBusy = false, ghSkipWarn = false, ghNote = '', ghEditing = false;
function ghSettings() {
  let s = null; try { s = JSON.parse(localStorage.getItem(GH_SETTINGS_KEY) || 'null'); } catch (e) {}
  s = s && typeof s === 'object' ? s : {};
  return { repo: typeof s.repo === 'string' ? s.repo : '', device: typeof s.device === 'string' ? s.device.slice(0, 30) : '',
    loadOnOpen: s.loadOnOpen !== false, warnClose: s.warnClose !== false,
    lastSync: typeof s.lastSync === 'string' ? s.lastSync : '', hash: typeof s.hash === 'string' ? s.hash : '' };
}
function ghSaveSettings(s) { try { localStorage.setItem(GH_SETTINGS_KEY, JSON.stringify(s)); } catch (e) {} }
function ghToken() { try { return localStorage.getItem(GH_TOKEN_KEY) || ''; } catch (e) { return ''; } }
// „besitzer/repo“ – auch aus einer kopierten GitHub-Adresse; alles andere wird abgewiesen
function ghNormRepo(v) {
  v = String(v || '').trim().replace(/^https?:\/\/(www\.)?github\.com\//i, '').replace(/\.git$/i, '').replace(/\/+$/, '');
  return /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/.test(v) && !v.includes('..') ? v : '';
}
function ghConnected() { return !!(ghNormRepo(ghSettings().repo) && ghToken()); }
// nach Zurücksetzen oder Löschen gleich auf GitHub übertragen, damit der alte Stand dort nicht
// stehen bleibt (ohne Netz reist der Zeitpunkt beim nächsten Abgleich mit)
function ghAfterReset() { if (ghConnected()) setTimeout(() => { ghSync(); }, 0); }
// Lernstand vergleichbar machen: Schlüsselreihenfolge spielt keine Rolle
function ghCanon(v) {
  if (Array.isArray(v)) return '[' + v.map(ghCanon).join(',') + ']';
  if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + ghCanon(v[k])).join(',') + '}';
  return JSON.stringify(v === undefined ? null : v);
}
function ghCanonRaw(raw) { if (raw == null) return 'null'; try { return ghCanon(JSON.parse(raw)); } catch (e) { return JSON.stringify(String(raw)); } }
function ghFnv(parts) {
  let h = 0x811c9dc5;
  parts.forEach(v => { for (let i = 0; i < v.length; i++) { h ^= v.charCodeAt(i); h = Math.imul(h, 16777619); } });
  return (h >>> 0).toString(16);
}
// inhaltlicher Vergleich (Schlüsselreihenfolge egal) – teuer, nur beim Laden von GitHub
// Vergleich für „nichts zu tun“: Lernstand, Tagesprotokoll, Zurücksetz-Zeitpunkte, Stufenplan und
// Abschluss – reine Ansichts-Einstellungen eines Geräts lösen kein Hochladen aus
const GH_SYNC_KEYS = ['vokabeltrainer-texte', SCORES_STORAGE_KEY, SCORES_DE_RU_KEY, GRAMMAR_SRS_KEY, LIFETIME_KEY, 'vokabeltrainer-bookmarks', 'vokabeltrainer-daylog', 'vokabeltrainer-reset-marks', 'vokabeltrainer-level-plan', 'vokabeltrainer-level-exam'];
function ghSyncHash(data) { return ghFnv(GH_SYNC_KEYS.map(k => k + '=' + ghCanonRaw(typeof data[k] === 'string' ? data[k] : null) + ';')); }
// lernstand.json zum Vergleichen: alte Schlüssel übernommen, Lernstand einheitlich im Speicherformat 2
// (ein Eintrag kann dort auch als Objekt stehen – inhaltlich gleich ist dann gleich); Einzelkarten zusammengelegter
// Karten gefaltet wie beim Einlesen (sonst zählte die Wortzahl-Sperre „объяснить“ als eigenes Wort und hielte den Abgleich an)
function ghStateNorm(data, falten = true) {
  let d = normalizeStateData(data);
  Object.keys(STATE_OLD_KEYS).forEach(k => { if (typeof d[k] === 'string') { const r = stateRepack(k, d[k]); if (r != null) d[k] = r; } });
  if (falten) d = foldStateData(d);
  return d;
}
function ghCanonHash(get) { return ghFnv(GH_STATE_KEYS.map(k => k + '=' + ghCanonRaw(get(k)) + ';')); }
// Fingerabdruck des gespeicherten Lernstands für „nicht gespeichert“ – läuft alle paar Sekunden,
// daher über den Rohtext und nur neu gerechnet, wenn sich der Text geändert hat
let ghHashCache = null;
function ghLocalHash() {
  flushSaves();
  const raw = GH_STATE_KEYS.map(k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } });
  if (ghHashCache && raw.every((v, i) => v === ghHashCache.raw[i])) return ghHashCache.h;
  ghHashCache = { raw, h: ghFnv(raw.map((v, i) => GH_STATE_KEYS[i] + '=' + v + ';')) };
  return ghHashCache.h;
}
function ghDirty() { return ghConnected() && ghLocalHash() !== ghSettings().hash; }
function ghB64Encode(str) {
  const bytes = new TextEncoder().encode(str); let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function ghB64Decode(b64) {
  const bin = atob(String(b64).replace(/\s/g, '')); const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}
function ghValidPayload(d) {
  return !!d && typeof d === 'object' && APP_ID_ACCEPTED.includes(d.app) && !!d.data && typeof d.data === 'object' && !Array.isArray(d.data)
    && Object.keys(d.data).every(k => typeof d.data[k] === 'string');
}
function ghBuildPayload() {
  flushSaves();
  const data = { app: APP_ID, version: BACKUP_VERSION, saved: new Date().toISOString(), device: ghSettings().device || '', data: {} };
  BACKUP_KEYS.forEach(k => { try { const v = localStorage.getItem(k); if (v !== null) data.data[k] = v; } catch (e) {} });
  return data;
}
function ghWordCount(data) {
  try { return stateWordCount(data); } catch (e) { return 0; }
}
// GitHub-Stand in den Gerätestand einarbeiten; true = es hat sich etwas geändert
function ghMergeIntoLocal(d) { return mergeAllFromBackup(d.data); }
function ghErrText(status) {
  if (status === 401) return 'Token ungültig oder abgelaufen – neuen Token eintragen';
  if (status === 403) return 'Kein Zugriff – Token braucht „Contents: Read and write“ für dieses Repo (oder GitHub-Limit erreicht)';
  if (status === 404) return 'Repo nicht gefunden – Name prüfen; der Token muss Zugriff auf genau dieses Repo haben';
  return 'GitHub antwortet mit Fehler ' + status;
}
async function ghRequest(method, path, body, accept) {
  const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 20000);
  const headers = { 'Accept': accept || 'application/vnd.github+json', 'Authorization': 'Bearer ' + ghToken() };
  if (body) headers['Content-Type'] = 'application/json';
  try {
    return await fetch(GH_API + path, { method, headers, cache: 'no-store', credentials: 'omit', signal: ctrl.signal, body: body ? JSON.stringify(body) : undefined });
  } catch (e) { throw new Error('Keine Verbindung zu GitHub – ohne Netz wird hier weiter lokal gespeichert'); }
  finally { clearTimeout(t); }
}
const ghFilePath = repo => '/repos/' + repo + '/contents/' + GH_FILE;
async function ghFetchRemote(repo) {
  const r = await ghRequest('GET', ghFilePath(repo));
  if (r.status === 404) {   // Datei gibt es noch nicht – oder das Repo ist nicht erreichbar
    const rr = await ghRequest('GET', '/repos/' + repo);
    if (rr.ok) return { sha: null, data: null };
    throw new Error(ghErrText(rr.status));
  }
  if (!r.ok) throw new Error(ghErrText(r.status));
  const j = await r.json();
  let text;
  if (j && j.encoding === 'base64' && j.content) text = ghB64Decode(j.content);
  else {   // große Datei: Inhalt getrennt holen
    const r2 = await ghRequest('GET', ghFilePath(repo), null, 'application/vnd.github.raw+json');
    if (!r2.ok) throw new Error(ghErrText(r2.status));
    text = await r2.text();
  }
  let d = null; try { d = JSON.parse(text); } catch (e) {}
  if (!ghValidPayload(d)) throw new Error('lernstand.json im Repo ist beschädigt – sie wird nicht überschrieben. Im Verlauf des Repos einen früheren Stand wiederherstellen.');
  return { sha: j.sha, data: d };
}
function ghTime(iso) { const d = new Date(iso); return isNaN(d) ? '' : d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ' ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }); }
function ghStatus(text, kind) {
  const el = document.getElementById('gh-status'); if (!el) return;
  el.textContent = text; el.classList.toggle('gh-err', kind === 'err'); el.classList.toggle('gh-ok', kind === 'ok');
}
function ghIdleStatus() {
  if (!ghConnected()) { ghStatus('Lernstand in einem eigenen privaten Repo speichern'); return; }
  const s = ghSettings();
  if (ghNote && !ghDirty()) { ghStatus(ghNote, 'ok'); return; }
  if (ghDirty()) ghStatus('Nicht gespeicherte Änderungen' + (s.lastSync ? ' · zuletzt abgeglichen ' + ghTime(s.lastSync) : ''));
  else ghStatus('Gespeichert · zuletzt abgeglichen ' + ghTime(s.lastSync), 'ok');
}
// Punkt an „Einstellungen“, solange Änderungen nicht auf GitHub sind
function ghUpdateIndicator() {
  const dirty = ghDirty();
  const tile = document.querySelector('#sidebar-tools .tile-tool[onclick^="openSettings"]');
  [tile, document.getElementById('hdr-settings-btn')].forEach(t => { if (t) { t.classList.toggle('gh-dirty', dirty); t.setAttribute('aria-label', dirty ? 'Einstellungen – Lernstand nicht auf GitHub gespeichert' : 'Einstellungen'); } });
  const btn = document.getElementById('gh-sync-btn'); if (btn) btn.disabled = ghBusy || !ghConnected();
  // Startseite: Hinweis, solange der Lernstand nicht auf GitHub liegt
  const hs = document.getElementById('home-sync');
  if (hs) { hs.hidden = !dirty; const b = hs.querySelector('button'); if (b) { b.disabled = ghBusy; b.textContent = ghBusy ? 'Speichert …' : 'Jetzt speichern'; } }
  if (!ghBusy && document.getElementById('overlay-settings').classList.contains('open')) {
    const el = document.getElementById('gh-status'); if (el && !el.classList.contains('gh-err')) ghIdleStatus();
  }
}
// Nach dem Übernehmen eines GitHub-Stands: Anzeigen auffrischen, ohne neu zu laden – die App
// bleibt in der Ansicht und beim Wort, in der man gerade ist (der Arbeitsspeicher wurde in
// mergeAllFromBackup schon neu geladen).
function ghApplyMerged(note) {
  try { updateProgress(); } catch (e) {}
  try { buildNav(); } catch (e) {}
  try { updateBookmarkBtnIcon(); } catch (e) {}
  try { if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress(); } catch (e) {}
  try { if (appView === 'home') renderHome(); } catch (e) {}
  ghNote = note; ghStatus(note, 'ok');
}
async function ghSync() {
  if (ghBusy) return;
  if (!ghConnected()) { ghStatus('Nicht verbunden – Repo und Token eintragen, dann „Verbinden“', 'err'); return; }
  const s = ghSettings(), repo = ghNormRepo(s.repo);
  ghBusy = true; ghNote = ''; ghUpdateIndicator(); ghStatus('Gleiche ab …');
  try {
    try { saveScores(); } catch (e) {}
    let reload = false;
    for (let versuch = 0; versuch < 3; versuch++) {
      const remote = await ghFetchRemote(repo);
      if (remote.data && ghMergeIntoLocal(remote.data)) reload = true;
      const payload = ghBuildPayload();
      const M = parseResetMarks(payload.data[RESET_MARKS_KEY] || null);
      const remoteDaten = remote.data ? ghStateNorm(remote.data.data) : null;   // auch eine lernstand.json im alten Format
      const remoteGefiltert = {}; if (remoteDaten) [SCORES_STORAGE_KEY, SCORES_DE_RU_KEY].forEach(k => { remoteGefiltert[k] = filterByResetMarks(k, remoteDaten[k] || null, M); });
      const nRemote = remote.data ? ghWordCount(remoteGefiltert) : 0, nHier = ghWordCount(payload.data);
      if (nHier < nRemote) throw new Error('Abgebrochen: Hier wären weniger Wörter mit Lernstand (' + nHier + ') als auf GitHub (' + nRemote + ')');
      // Lernstand auf GitHub schon gleich? Dann nichts hochladen (kein neuer Eintrag im Verlauf)
      // … außer die Datei stammt noch von einer App-Fassung vor Speicherformat 2: dann neu schreiben,
      // damit alte Fassungen sie ab jetzt abweisen
      // … und außer sie enthält noch Einzelkarten zusammengelegter Karten: dann neu schreiben, damit sie verschwinden
      const mitEinzelkarten = remoteDaten && ghSyncHash(ghStateNorm(remote.data.data, false)) !== ghSyncHash(remoteDaten);
      if (remoteDaten && remote.data.app === APP_ID && !mitEinzelkarten && ghSyncHash(payload.data) === ghSyncHash(remoteDaten)) {
        const s2 = ghSettings(); s2.lastSync = new Date().toISOString(); s2.hash = ghLocalHash(); ghSaveSettings(s2);
        ghBusy = false;
        if (reload) ghApplyMerged('Stand von einem anderen Gerät übernommen ' + ghTime(s2.lastSync));
        else ghStatus('Bereits aktuell · zuletzt abgeglichen ' + ghTime(s2.lastSync), 'ok');
        return;
      }
      const body = { message: 'Lernstand ' + (s.device || 'Gerät') + ' ' + new Date().toLocaleString('de-DE'), content: ghB64Encode(JSON.stringify(payload)) };
      if (remote.sha) body.sha = remote.sha;
      const r = await ghRequest('PUT', ghFilePath(repo), body);
      if (r.status === 409 || r.status === 422) continue;   // inzwischen von einem anderen Gerät gespeichert
      if (!r.ok) throw new Error(ghErrText(r.status));
      const s2 = ghSettings(); s2.lastSync = new Date().toISOString(); s2.hash = ghLocalHash(); ghSaveSettings(s2);
      ghBusy = false;
      if (reload) ghApplyMerged('Abgeglichen – Stand von einem anderen Gerät übernommen ' + ghTime(s2.lastSync));
      else ghStatus('Gespeichert · zuletzt abgeglichen ' + ghTime(s2.lastSync), 'ok');
      return;
    }
    throw new Error('GitHub hat das Speichern mehrmals abgelehnt – bitte gleich noch einmal abgleichen');
  } catch (e) {
    ghStatus(e.message, 'err');
  } finally { ghBusy = false; ghUpdateIndicator(); }
}
async function ghConnect() {
  const repo = ghNormRepo(document.getElementById('gh-repo').value);
  const tokIn = document.getElementById('gh-token').value.trim();
  const device = document.getElementById('gh-device').value.trim().slice(0, 30);
  if (!repo) { ghStatus('Repo-Name ungültig – Form: besitzer/repo', 'err'); return; }
  if (tokIn && !/^(github_pat_|ghp_)[A-Za-z0-9_]{20,255}$/.test(tokIn)) { ghStatus('Das sieht nicht wie ein GitHub-Token aus (beginnt mit github_pat_)', 'err'); return; }
  if (!tokIn && !ghToken()) { ghStatus('Bitte den Token eintragen', 'err'); return; }
  const s = ghSettings(); const alterToken = ghToken();
  try { if (tokIn) localStorage.setItem(GH_TOKEN_KEY, tokIn); } catch (e) {}
  ghBusy = true; ghStatus('Prüfe Zugang …');
  try {
    const r = await ghRequest('GET', '/repos/' + repo);
    if (!r.ok) throw new Error(ghErrText(r.status));
    const j = await r.json();
    if (!j || j.private !== true) throw new Error('Das Repo ist öffentlich – der Lernstand wäre für alle sichtbar. Bitte auf GitHub auf „Private“ stellen.');
    if (repo !== s.repo) s.hash = '';   // anderes Repo: noch nichts dort gespeichert
    s.repo = repo; s.device = device; ghSaveSettings(s);
    document.getElementById('gh-token').value = '';
    ghEditing = false;
    ghFillForm();
  } catch (e) {
    try { if (tokIn) { if (alterToken) localStorage.setItem(GH_TOKEN_KEY, alterToken); else localStorage.removeItem(GH_TOKEN_KEY); } } catch (x) {}
    ghBusy = false; ghStatus(e.message, 'err'); ghUpdateIndicator(); return;
  }
  ghBusy = false;
  await ghSync();
}
function ghToggleEdit() { ghEditing = !ghEditing; ghFillForm(); }
function ghDisconnect() {
  try { localStorage.removeItem(GH_TOKEN_KEY); } catch (e) {}
  const s = ghSettings(); s.hash = ''; s.lastSync = ''; ghSaveSettings(s);
  ghFillForm(); ghStatus('Getrennt – der Token ist von diesem Gerät gelöscht');
  ghUpdateIndicator();
}
function ghSetOption(name, value) {
  const s = ghSettings();
  if (name === 'device') s.device = String(value || '').trim().slice(0, 30); else s[name] = !!value;
  ghSaveSettings(s);
}
function ghFillForm() {
  const s = ghSettings();
  const set = (id, f) => { const el = document.getElementById(id); if (el) f(el); };
  set('gh-repo', el => { if (document.activeElement !== el) el.value = s.repo; });
  set('gh-device', el => { if (document.activeElement !== el) el.value = s.device; });
  set('gh-token', el => { el.placeholder = ghToken() ? 'gespeichert – nur zum Ersetzen neu eintragen' : 'github_pat_…'; });
  // verbunden: Felder zugeklappt hinter „Verbindung ändern“
  const verbunden = ghConnected();
  set('gh-fields', el => { el.hidden = verbunden && !ghEditing; });
  set('gh-edit-btn', el => { el.hidden = !verbunden; el.setAttribute('aria-expanded', ghEditing ? 'true' : 'false'); });
  set('gh-load-open', el => { el.checked = s.loadOnOpen; });
  set('gh-warn-close', el => { el.checked = s.warnClose; });
  if (!ghBusy) ghIdleStatus();
  ghUpdateIndicator();
}
// Beim Öffnen: Stand von GitHub holen und einarbeiten (ohne Neuladen, die Ansicht bleibt)
async function ghStartup() {
  ghUpdateIndicator();
  const s = ghSettings();
  if (!s.loadOnOpen || !ghConnected()) return;
  ghBusy = true; ghStatus('Lade Stand von GitHub …');
  try {
    const remote = await ghFetchRemote(ghNormRepo(s.repo));
    if (remote.data) {
      try { saveScores(); } catch (e) {}
      const changed = ghMergeIntoLocal(remote.data);
      // Gerät hat jetzt genau den GitHub-Stand → nichts zu speichern
      const lokal = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
      const rd = ghStateNorm(remote.data.data);
      if (remote.data.app === APP_ID && ghCanonHash(lokal) === ghCanonHash(k => rd[k] === undefined ? null : rd[k])) { const s2 = ghSettings(); s2.hash = ghLocalHash(); ghSaveSettings(s2); }
      if (changed) { ghBusy = false; ghApplyMerged('Stand von GitHub geladen'); return; }
    }
    ghBusy = false; ghIdleStatus();
  } catch (e) { ghStatus(e.message, 'err'); }
  finally { ghBusy = false; ghUpdateIndicator(); }
}
// Kein saveScores() hier: nach dem Zusammenführen würde der alte Stand im Speicher den
// zusammengeführten wieder überschreiben. Der Lernstand wird ohnehin nach jeder Antwort gesichert.
window.addEventListener('beforeunload', e => {
  if (ghSkipWarn) return;
  if (ghSettings().warnClose && ghDirty()) { e.preventDefault(); e.returnValue = ''; }
});
setInterval(() => { if (!ghBusy && !document.hidden) ghUpdateIndicator(); }, 10000);
document.addEventListener('visibilitychange', () => { if (!document.hidden && !ghBusy) ghUpdateIndicator(); });
setTimeout(ghStartup, 0);

// Installierbare App: Der Hintergrund-Helfer holt immer zuerst die neue Seite aus dem Netz
// und nimmt die gespeicherte Kopie nur ohne Internet. Bei file:// gibt es ihn nicht.
if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

// Sitzungsziel: einfacher Fortschrittsbalken für die laufende Runde
// Tagesziel für die Startseite (Antworten pro Tag) – getrennt vom Sitzungsziel einer Runde
const DAY_GOAL_KEY = 'vokabeltrainer-day-goal', DAY_GOALS = [50, 100, 200, 500, 1000, 2000, 5000];
let dayGoal = 0;
try { const v = parseInt(localStorage.getItem(DAY_GOAL_KEY), 10); if (v > 0) dayGoal = v; } catch (e) {}
function setDayGoal(v) {
  dayGoal = parseInt(v, 10) || 0;
  try { if (dayGoal) localStorage.setItem(DAY_GOAL_KEY, String(dayGoal)); else localStorage.removeItem(DAY_GOAL_KEY); } catch (e) {}
  const sel = document.getElementById('daygoal-select'); if (sel) sel.value = String(dayGoal);
  if (appView === 'home') renderHome();
}
const SESSION_GOAL_KEY = 'vokabeltrainer-session-goal';
let sessionGoal = 0;
function loadSessionGoal() {
  try { sessionGoal = parseInt(localStorage.getItem(SESSION_GOAL_KEY), 10) || 0; } catch (e) {}
  const sel = document.getElementById('sessiongoal-select');
  if (sel) sel.value = String(sessionGoal);
  const dg = document.getElementById('daygoal-select'); if (dg) dg.value = String(dayGoal);
  const dp = document.getElementById('dueportion-select'); if (dp) dp.value = String(duePortion);
  const rg = document.getElementById('roundsize-select'); if (rg) rg.value = String(roundSize);
  updateSessionGoal();
}
function setSessionGoal(v) {
  sessionGoal = parseInt(v, 10) || 0;
  try { localStorage.setItem(SESSION_GOAL_KEY, String(sessionGoal)); } catch (e) {}
  updateSessionGoal();
}
function updateSessionGoal() {
  const wrap = document.getElementById('session-goal-wrap');
  if (!wrap) return;
  if (!sessionGoal) { wrap.style.display = 'none'; return; }
  const done = correct + wrong;
  const pct = Math.min(100, Math.round(done / sessionGoal * 100));
  wrap.style.display = '';
  document.getElementById('session-goal-bar').style.width = pct + '%';
  document.getElementById('session-goal-label').textContent = done >= sessionGoal
    ? 'Sitzungsziel geschafft — ' + done + ' Wörter, ' + correct + ' richtig'
    : 'Sitzungsziel: ' + done + ' von ' + sessionGoal + ' Wörtern';
}

function openSessionSummary() {
  const total = correct + wrong;
  document.getElementById('session-stats').innerHTML = `
    <div class="info-item"><div class="info-num">${total}</div><div class="info-label">Wörter</div></div>
    <div class="info-divider"></div>
    <div class="info-item"><div class="info-num">${correct}</div><div class="info-label">Richtig</div></div>
    <div class="info-divider"></div>
    <div class="info-item"><div class="info-num">${sessionWrong.length}</div><div class="info-label">Fehler</div></div>`;
  const list = document.getElementById('session-wrong-list');
  list.innerHTML = sessionWrong.length
    ? sessionWrong.map(w => `<div class="cat-check-row"><i class="ti ti-circle-x"></i><span>${w.ru}</span><span class="cat-count">${getDeDisplay(w)}</span><button class="session-del" data-ru="${w.ru.replace(/"/g, '&quot;')}" onclick="removeSessionWrong(this.dataset.ru)" title="Aus der Fehlerliste entfernen" aria-label="Aus der Fehlerliste entfernen">×</button></div>`).join('')
    : '<p style="text-align:center; color:var(--c-text-tertiary)">Noch keine Fehler in dieser Runde.</p>';
  document.getElementById('session-retry-btn').disabled = sessionWrong.length === 0;
  document.getElementById('overlay-session').classList.add('open');
}
// Einzelnes Wort aus der Fehlerliste werfen (z.B. bloßer Vertipper)
function removeSessionWrong(ru) {
  const i = sessionWrong.findIndex(w => w.ru === ru);
  if (i === -1) return;
  sessionWrong.splice(i, 1);
  updateSessionButton();
  openSessionSummary();
  // Wird gerade die Fehlerrunde geübt, Pool und aktuelles Wort nachziehen
  if (activeMain === 'session') {
    updateProgress();
    updateInfoPanel();
    if (!sessionWrong.length || (currentWord && currentWord.ru === ru)) nextWord();
  }
}
function resetSession() {
  flipUndo = null;
  correct = 0; wrong = 0; streak = 0; sessionWrong = [];
  updateSessionGoal();
  updateSessionButton();
  updateProgress();
  openSessionSummary();
}
// Übt nur die Wörter weiter, die in dieser Runde falsch waren
// Auswahl vor der Fehlerrunde (14.11.): die Leiste über der Karte führt direkt dorthin zurück
let sessionPrev = null;
function auswahlName(main, sub) {
  return main === 'all' ? 'Alle Kategorien' : main === 'multi' ? 'Auswahl (' + selectedCats.size + ')' : main === 'bookmarks' ? 'Merkliste'
    : main === 'exam' && levelExam ? 'Abschluss ' + levelExam.level : main === 'due' ? 'Fällige Wörter' : main === 'hard' ? 'Oft falsch' : main === 'textw' ? 'Wörter aus „' + textPoolTitel + '“' : (sub || main);
}
function updateSessionBar() {
  const bar = document.getElementById('session-bar'); if (!bar) return;
  const on = activeMain === 'session';
  bar.style.display = on ? 'flex' : 'none';
  if (!on) return;
  const p = sessionPrev || { main: 'all', sub: null };
  document.getElementById('session-bar-text').textContent = 'Fehler dieser Runde · ' + sessionWrong.length + (sessionWrong.length === 1 ? ' Wort' : ' Wörter');
  document.querySelector('#session-back-btn span').textContent = '← Zurück zu „' + auswahlName(p.main, p.sub) + '“';
}
function sessionZurueck() {
  if (activeMain !== 'session') return;
  const p = sessionPrev || { main: 'all', sub: null };
  // gibt es die Auswahl noch? sonst „Alle Kategorien“
  const ok = ['all', 'bookmarks'].includes(p.main) || (p.main === 'multi' && selectedCats.size) || (p.main === 'exam' && levelExam)
    || (['due', 'hard', 'textw'].includes(p.main) && typeof homePool !== 'undefined' && homePool && homePool.length) || isCatGroup(p.main) || !!vocab[p.main];
  activeMain = ok ? p.main : 'all'; activeSub = ok ? p.sub : null;
  if (ok) { expandedMain = p.expMain; expandedTheme = p.expTheme; }
  sessionPrev = null;
  closeMobileSidebar();
  updateMobileSidebarLabel(auswahlName(activeMain, activeSub));
  saveSelection(); buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}
function retrySessionWrong() {
  if (!sessionWrong.length) return;
  if (activeMain !== 'session') sessionPrev = { main: activeMain, sub: activeSub, expMain: expandedMain, expTheme: expandedTheme };
  activeMain = 'session'; activeSub = null;
  closeOverlay('overlay-session');
  closeMobileSidebar();
  updateMobileSidebarLabel('Fehler dieser Runde');
  buildNav();
  updateProgress();
  updateInfoPanel();
  nextWord();
}
let quizMode = 'free'; // 'free' | 'mc' | 'sentence'
// ── Auswahl und Modus über Sitzungen hinweg merken ───────────
const SELECTION_KEY = 'vokabeltrainer-selection';
let selectionReady = false;   // erst nach dem Laden speichern
function saveSelection() {
  if (!selectionReady) return;
  const blocks = {};
  Object.keys(selectedBlocksByCat).forEach(c => {
    const set = selectedBlocksByCat[c];
    if (set && set.size) blocks[c] = [...set];
  });
  try {
    localStorage.setItem(SELECTION_KEY, JSON.stringify({
      activeMain, activeSub, selectedCats: [...selectedCats], blocks,
      quizMode, showTranscription, transcriptionMode, hidePf
    }));
  } catch (e) {}
}
function loadSelection() {
  try {
    const raw = localStorage.getItem(SELECTION_KEY);
    if (raw) {
      const d = JSON.parse(raw) || {};
      // 'session', 'due' und 'hard' sind nur für die laufende Runde gedacht und werden nicht wiederhergestellt
      if (d.activeMain && !['session', 'due', 'hard', 'textw'].includes(d.activeMain) && (d.activeMain !== 'exam' || levelExam)) activeMain = d.activeMain;
      if (d.activeSub) activeSub = d.activeSub;
      if (activeMain && !isCatGroup(activeMain) && RENAMED_CATS[activeMain]) activeMain = migrateCatName(activeMain);
      if (Array.isArray(d.selectedCats)) selectedCats = new Set(d.selectedCats.flatMap(migrateCatNames).filter(c => vocab[c]));
      if (d.blocks) Object.keys(d.blocks).forEach(c => {
        const m = migrateCatName(c); if (vocab[m] && Array.isArray(d.blocks[c])) selectedBlocksByCat[m] = new Set(d.blocks[c]);
      });
      if (['mc','free','flip'].includes(d.quizMode)) quizMode = d.quizMode;
      if (typeof d.showTranscription === 'boolean') showTranscription = d.showTranscription;
      hidePf = d.hidePf === true;
      // ältere Stände kennen nur an/aus: an = nach der Aussprache
      transcriptionMode = ['speech', 'letters', 'off'].includes(d.transcriptionMode) ? d.transcriptionMode : (showTranscription ? 'speech' : 'off');
      showTranscription = transcriptionMode !== 'off';
      // Kategorie inzwischen verschwunden oder Auswahl leer → zurück auf alle
      if (activeMain !== 'all' && activeMain !== 'bookmarks' && activeMain !== 'multi' && activeMain !== 'exam'
          && !isCatGroup(activeMain) && !vocab[activeMain]) { activeMain = 'all'; activeSub = null; }
      if (activeMain === 'exam') setTimeout(() => { updateMobileSidebarLabel('Abschluss ' + levelExam.level); updateExamBar(); }, 0);
      if (activeMain === 'multi' && !selectedCats.size) activeMain = 'all';
    }
  } catch (e) { console.warn('Sprachtool: gespeicherte Auswahl konnte nicht gelesen werden.', e); }
  applyTranscriptionButton();
  document.getElementById('mode-btn-free').classList.toggle('active', quizMode === 'free');
  document.getElementById('mode-btn-mc').classList.toggle('active', quizMode === 'mc');
  const fb = document.getElementById('mode-btn-flip');
  if (fb) fb.classList.toggle('active', quizMode === 'flip');
  selectionReady = true;
}
