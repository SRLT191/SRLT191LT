// Zustand: Hörtrainer
const htState = {
  selectedCats: new Set(),
  queue: [],
  index: 0,
  phase: 'word',
  playing: false,
  timer: null,
  order: 'seq',        // seq | shuffle
  step: 0,             // Schritt innerhalb des Worts (htSchritte)
  catOf: new Map(),    // Wort → Kategorie (Anzeige)
};
// Optionen (15.11.): Richtung, Stufe, Beispielsatz – eigener Schlüssel
const HOERTRAINER_OPTS_KEY = 'vokabeltrainer-hoertrainer-opts';
const htOpts = { dir: 'ru-de', level: '', satz: false };
function loadHoertrainerOpts() {
  try {
    const d = JSON.parse(localStorage.getItem(HOERTRAINER_OPTS_KEY) || 'null') || {};
    if (d.dir === 'de-ru' || d.dir === 'ru-de') htOpts.dir = d.dir;
    if (d.level === '' || LEVELS.includes(d.level)) htOpts.level = d.level;
    htOpts.satz = d.satz === true;
  } catch (e) {}
}
function markHoertrainerOpts() {
  ['ru-de', 'de-ru'].forEach(d => { const b = document.getElementById('ht-dir-' + d); if (b) b.classList.toggle('active', htOpts.dir === d); });
  document.querySelectorAll('#ht-level-switch .mode-btn').forEach(b => b.classList.toggle('active', b.dataset.l === htOpts.level));
  const sz = document.getElementById('hoertrainer-satz-toggle'); if (sz) sz.checked = htOpts.satz;
}
function setHoertrainerOpt(k, v) {
  htOpts[k] = v;
  try { localStorage.setItem(HOERTRAINER_OPTS_KEY, JSON.stringify(htOpts)); } catch (e) {}
  markHoertrainerOpts();
  updateHoertrainerCatCount();
}
// Wörter der Auswahl nach Stufe: eigene Stufe des Hörtrainers, sonst die allgemeine Einstellung
function htFilterLevel(words) {
  if (!htOpts.level) return filterLevelOrAll(words, wordLevel);
  const max = levelIdx(htOpts.level);
  return words.filter(w => levelIdx(wordLevel(w)) <= max);
}
function htAuswahlWoerter() {
  const out = [], seen = new Set();
  htState.catOf = new Map();
  htState.selectedCats.forEach(cat => getAllWordsOfCat(cat).forEach(w => {
    if (seen.has(w.ru)) return;
    seen.add(w.ru); out.push(w); htState.catOf.set(w.ru, cat);
  }));
  return htFilterLevel(out);
}
// Schritte je Wort: Richtung, „Nur Russisch“, Beispielsatz
function htSchritte(w) {
  const ruOnly = document.getElementById('hoertrainer-ruonly-toggle').checked;
  const st = ruOnly ? ['ru'] : (htOpts.dir === 'de-ru' ? ['de', 'ru'] : ['ru', 'de']);
  if (htOpts.satz && w && getWordSentence(w)) { st.push('satz-ru'); if (!ruOnly) st.push('satz-de'); }
  return st;
}
// grobe Dauer eines Durchgangs in Minuten
function htDauerMin(n) {
  const rate = hoertrainerRate(), pause = parseInt(document.getElementById('hoertrainer-pause-range').value, 10) || 3;
  const ruOnly = document.getElementById('hoertrainer-ruonly-toggle').checked;
  let sek = (1.1 / rate + pause) + (ruOnly ? 0 : 1.4 / rate + pause);
  if (htOpts.satz) sek += (2.8 / rate + pause) * (ruOnly ? 1 : 2);
  return Math.max(1, Math.round(n * sek / 60));
}
function shuffleHoertrainerQueue() {
  const q = htState.queue;
  for (let i = q.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [q[i], q[j]] = [q[j], q[i]];
  }
}
let germanVoice = null;

function pickGermanVoice() {
  if (!AUDIO_SUPPORTED) return;
  germanVoice = chooseVoice('de');
}

// Spricht Text in gegebener Sprache und ruft onEnd auf, sobald fertig
// (auch bei Fehlern/fehlender Stimme, damit der Player nie hängen bleibt).
function speakHoertrainer(text, lang, voice, onEnd, rate) {
  if (!AUDIO_SUPPORTED || !text) { onEnd(); return; }
  try {
    // Stimme frisch bestimmen, falls beim Start noch nicht geladen (häufig unter
    // Windows: getVoices ist beim Öffnen leer, füllt sich erst kurz danach).
    if (!voice) voice = chooseVoice(lang.toLowerCase().slice(0, 2));
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang;
    if (voice) utter.voice = voice;
    utter.rate = rate || 0.9;
    let done = false;
    const finish = () => { if (!done) { done = true; onEnd(); } };
    utter.onend = finish;
    utter.onerror = finish;
    speechSynthesis.speak(utter);
    if (speechSynthesis.paused) { try { speechSynthesis.resume(); } catch (e) {} }
  } catch (e) { onEnd(); }
}

function openHoertrainer() {
  if (!AUDIO_SUPPORTED) {
    const res = document.getElementById('hoertrainer-noaudio');
    if (res) res.style.display = '';
  }
  try {
    const savedCats = JSON.parse(localStorage.getItem(HOERTRAINER_CATS_KEY) || 'null');
    if (Array.isArray(savedCats)) htState.selectedCats = new Set(savedCats.flatMap(migrateCatNames).filter(c => vocab[c]));
  } catch (e) {}
  // nichts gespeichert: Kategorien der Vokabelansicht übernehmen, damit „Abspielen“ sofort geht
  if (!htState.selectedCats.size) { try { htState.selectedCats = new Set(vocabSelectionCats()); } catch (e) {} }
  loadHoertrainerOpts();
  markHoertrainerOpts();
  let savedPause = 3;
  try {
    const p = parseInt(localStorage.getItem(HOERTRAINER_PAUSE_KEY), 10);
    if (p >= 1 && p <= 10) savedPause = p;
  } catch (e) {}
  document.getElementById('hoertrainer-pause-range').value = savedPause;
  updateHoertrainerPauseLabel();
  updateHoertrainerSpeedLabel();
  const search = document.getElementById('ht-cat-search');
  if (search) search.value = '';
  const body = document.getElementById('hoertrainer-cat-body');
  if (body) body._query = '';
  renderHoertrainerCatPicker();
  markHoertrainerOrder();
  document.getElementById('hoertrainer-setup').style.display = '';
  document.getElementById('hoertrainer-player').style.display = 'none';
}

function renderCatPicker(bodyId, selectedSet, onChange, opts) {
  const body = document.getElementById(bodyId);
  buildCatPickerBody(body, cat => selectedSet.has(cat), onChange, opts);
}

function renderHoertrainerCatPicker() {
  renderCatPicker('hoertrainer-cat-body', htState.selectedCats, onHoertrainerCatsChanged, { collapsible: true });
  onHoertrainerCatsChanged();
}
// nach jeder Änderung: Auswahl übernehmen und speichern, Chips und Zähler nachziehen
function onHoertrainerCatsChanged() {
  const checks = [...document.querySelectorAll('#hoertrainer-cat-body input[data-cat]')];
  htState.selectedCats = new Set(checks.filter(cb => cb.checked).map(cb => cb.dataset.cat));
  try { localStorage.setItem(HOERTRAINER_CATS_KEY, JSON.stringify([...htState.selectedCats])); } catch (e) {}
  renderHoertrainerChips();
  updateHoertrainerCatCount();
}
function renderHoertrainerChips() {
  if (typeof hcSumAktualisieren === 'function') hcSumAktualisieren();
  const box = document.getElementById('ht-chips');
  if (!box) return;
  box.innerHTML = '';
  // Reihenfolge wie in der Liste
  [...document.querySelectorAll('#hoertrainer-cat-body input[data-cat]:checked')].forEach(cb => {
    const cat = cb.dataset.cat;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'ht-chip';
    b.title = '„' + cat + '“ herausnehmen';
    b.setAttribute('aria-label', '„' + cat + '“ aus der Auswahl nehmen');
    b.innerHTML = '<i class="ti ' + (CAT_ICONS[cat] || 'ti-book') + '"></i>';
    b.appendChild(document.createTextNode(cat));
    b.insertAdjacentHTML('beforeend', '<i class="ti ti-x"></i>');
    b.onclick = () => {
      cb.checked = false;
      updateCatPickerGroupChecks(document.getElementById('hoertrainer-cat-body'));
      onHoertrainerCatsChanged();
    };
    box.appendChild(b);
  });
}
function filterHoertrainerCats() {
  const q = (document.getElementById('ht-cat-search').value || '').trim().toLowerCase();
  applyCatPickerFilter(document.getElementById('hoertrainer-cat-body'), q);
}
// Kategorien der aktuellen Vokabelauswahl (bei Lesezeichen/Fehlern: wo die Wörter stehen)
function vocabSelectionCats() {
  if (activeMain === 'multi') return [...selectedCats];
  if (activeMain === 'all') return Object.keys(vocab);
  if (isCatGroup(activeMain)) return catGroupCats(activeMain);
  if (vocab[activeMain]) return [activeMain];
  const pool = new Set(getPoolRaw().map(w => w.ru));
  return Object.keys(vocab).filter(c => getAllWordsOfCat(c).some(w => pool.has(w.ru)));
}
function takeHoertrainerCatsFromVocab() {
  const cats = new Set(vocabSelectionCats());
  document.querySelectorAll('#hoertrainer-cat-body input[data-cat]').forEach(cb => { cb.checked = cats.has(cb.dataset.cat); });
  updateCatPickerGroupChecks(document.getElementById('hoertrainer-cat-body'));
  onHoertrainerCatsChanged();
}
function markHoertrainerOrder() {
  ['seq', 'shuffle'].forEach(x => {
    const b = document.getElementById('ht-order-' + x);
    if (b) b.classList.toggle('active', x === htState.order);
  });
}
function setHoertrainerOrder(v) {
  htState.order = v === 'shuffle' ? 'shuffle' : 'seq';
  markHoertrainerOrder();
  saveToolSettings();
}
// „X Kategorien · Y Wörter" über der Hörtrainer-Auswahl
function updateHoertrainerCatCount() {
  const checks = [...document.querySelectorAll('#hoertrainer-cat-body input[data-cat]')];
  const chosen = checks.filter(cb => cb.checked);
  htState.selectedCats = new Set(chosen.map(cb => cb.dataset.cat));
  const words = chosen.length ? htAuswahlWoerter().length : 0;
  const el = document.getElementById('hoertrainer-cat-count');
  if (el) el.textContent = !chosen.length ? 'Noch keine Kategorie gewählt'
    : (chosen.length === 1 ? '1 Kategorie' : chosen.length + ' Kategorien') + ' · ' + fmtN(words) + ' Wörter'
      + (htOpts.level ? ' bis ' + htOpts.level : '') + (words ? ' · ca. ' + htDauerMin(words) + ' Min.' : '');
  const play = document.getElementById('ht-play-btn');
  if (play) play.disabled = !chosen.length || !words;
}

function setAllHoertrainerCatCheckboxes(state) {
  document.querySelectorAll('#hoertrainer-cat-body input[type="checkbox"]').forEach(cb => cb.checked = state);
  updateCatPickerGroupChecks(document.getElementById('hoertrainer-cat-body'));
  onHoertrainerCatsChanged();
}

function updateHoertrainerPauseLabel() {
  const v = document.getElementById('hoertrainer-pause-range').value;
  document.getElementById('hoertrainer-pause-value').textContent = v + ' s';
}
function updateHoertrainerSpeedLabel() {
  saveToolSettings();
  const v = parseInt(document.getElementById('hoertrainer-speed-range').value, 10) / 10;
  document.getElementById('hoertrainer-speed-value').textContent = v.toFixed(1).replace('.', ',') + '×';
}
function hoertrainerRate() {
  const el = document.getElementById('hoertrainer-speed-range');
  return el ? (parseInt(el.value, 10) / 10) : 0.9;
}

function startHoertrainer() {
  if (!AUDIO_SUPPORTED) return;
  const checked = document.querySelectorAll('#hoertrainer-cat-body input[type="checkbox"]:checked');
  htState.selectedCats = new Set([...checked].map(cb => cb.dataset.cat));
  if (htState.selectedCats.size === 0) { alert('Bitte mindestens eine Kategorie auswählen.'); return; }

  try { localStorage.setItem(HOERTRAINER_CATS_KEY, JSON.stringify([...htState.selectedCats])); } catch (e) {}
  const pauseSec = parseInt(document.getElementById('hoertrainer-pause-range').value, 10);
  try { localStorage.setItem(HOERTRAINER_PAUSE_KEY, String(pauseSec)); } catch (e) {}

  htState.queue = htAuswahlWoerter();
  if (htState.queue.length === 0) { alert('Die gewählten Kategorien enthalten keine Wörter dieser Stufe.'); return; }
  if (htState.order === 'shuffle') shuffleHoertrainerQueue();

  htState.index = 0;
  htState.phase = 'word';
  htState.step = 0;
  htState.playing = true;
  // Stimmen frisch bestimmen (unter Windows sind sie beim Öffnen oft noch leer)
  pickRussianVoice();
  pickGermanVoice();
  if (!russianVoice) {
    const all = speechSynthesis.getVoices();
    const hasRu = all.some(v => v.lang && v.lang.toLowerCase().startsWith('ru'));
    if (!hasRu) {
      alert('Es wurde keine russische Sprachstimme im Browser gefunden — die russischen Wörter würden sonst mit einer nicht-russischen Stimme falsch vorgelesen.\n\n' +
        'Unter Windows: Einstellungen → Zeit und Sprache → Sprache & Region → Russisch hinzufügen (inkl. Sprachpaket UND Sprachausgabe), danach den Browser komplett neu starten. ' +
        'In Chrome/Edge erscheinen neu installierte Windows-Stimmen erst nach einem Neustart des Browsers.');
    }
  }

  document.getElementById('hoertrainer-setup').style.display = 'none';
  document.getElementById('hoertrainer-player').style.display = '';
  setHoertrainerPlayButton(true);

  playHoertrainerStep();
}

function htZeigeWort(word, bisSchritt) {
  const st = htSchritte(word);
  const zeigt = st.slice(0, bisSchritt + 1);
  const de = (word.de || []).join(', ');
  const deZuerst = st[0] === 'de';
  const ruSichtbar = zeigt.includes('ru'), deSichtbar = zeigt.includes('de');
  document.getElementById('hoertrainer-word').textContent = deZuerst ? (deSichtbar ? de : '') : (ruSichtbar ? word.ru : '');
  document.getElementById('hoertrainer-translation').textContent = deZuerst ? (ruSichtbar ? word.ru : '') : (deSichtbar ? de : '');
  const satzEl = document.getElementById('hoertrainer-sentence');
  const satz = zeigt.includes('satz-ru') ? getWordSentence(word) : null;
  satzEl.innerHTML = '';
  if (satz) {
    satzEl.appendChild(document.createTextNode(satz.ru));
    if (zeigt.includes('satz-de')) { const d = document.createElement('div'); d.className = 'ht-satz-de'; d.textContent = satz.de; satzEl.appendChild(d); }
  }
  const cat = htState.catOf.get(word.ru);
  document.getElementById('hoertrainer-meta').innerHTML = (cat ? '<span>' + escapeHtmlText(cat) + '</span>' : '') + lvlBadge(wordLevel(word));
  document.getElementById('hoertrainer-progress').textContent = 'Wort ' + (htState.index + 1) + ' von ' + htState.queue.length;
  hoerFortschritt('hoertrainer-fort', htState.queue.length, htState.index + 1, 0);
}
function escapeHtmlText(t) { const d = document.createElement('div'); d.textContent = t; return d.innerHTML; }

function playHoertrainerStep() {
  if (!htState.playing) return;
  if (!htState.queue.length) { stopHoertrainer(); return; }
  if (htState.index >= htState.queue.length) {
    const loop = document.getElementById('hoertrainer-loop-toggle').checked;
    if (loop) { htState.index = 0; htState.step = 0; if (htState.order === 'shuffle') shuffleHoertrainerQueue(); }
    else { stopHoertrainer(); return; }
  }
  if (htState.index < 0) htState.index = 0;
  const pauseSec = parseInt(document.getElementById('hoertrainer-pause-range').value, 10) || 3;
  const rate = hoertrainerRate();
  const word = htState.queue[htState.index];
  const st = htSchritte(word);
  if (htState.step >= st.length) htState.step = 0;
  const art = st[htState.step];
  htState.phase = art === 'ru' && htState.step === 0 ? 'word' : 'translation';
  htZeigeWort(word, htState.step);
  const satz = art.startsWith('satz') ? getWordSentence(word) : null;
  const text = art === 'ru' ? word.ru : art === 'de' ? (word.de || []).join(', ') : art === 'satz-ru' ? (satz && satz.ru) : (satz && satz.de);
  const ru = art === 'ru' || art === 'satz-ru';
  speakHoertrainer(text, ru ? 'ru-RU' : 'de-DE', ru ? russianVoice : germanVoice, () => {
    if (!htState.playing) return;
    htState.timer = setTimeout(() => {
      if (!htState.playing) return;
      htState.step++;
      if (htState.step >= st.length) { htState.index++; htState.step = 0; }
      playHoertrainerStep();
    }, pauseSec * 1000);
  }, rate);
}

// ein Wort vor oder zurück (Knöpfe, Pfeiltasten); läuft weiter, wenn gerade abgespielt wird
function stepHoertrainer(delta) {
  if (!htState.queue.length) return;
  clearTimeout(htState.timer);
  try { speechSynthesis.cancel(); } catch (e) {}
  htState.index = Math.max(0, Math.min(htState.queue.length - 1, htState.index + delta));
  htState.step = 0;
  if (htState.playing) playHoertrainerStep();
  else { const w = htState.queue[htState.index]; htZeigeWort(w, htSchritte(w).length - 1); }
}

// spielt das aktuelle Wort erneut ab, ohne die Sequenz zu verschieben
function repeatHoertrainerWord() {
  if (!htState.queue.length) return;
  clearTimeout(htState.timer);
  try { speechSynthesis.cancel(); } catch (e) {}
  htState.index = Math.min(htState.index, htState.queue.length - 1);
  const word = htState.queue[htState.index];
  const wasPlaying = htState.playing;
  htState.playing = true;
  htState.step = 0;
  speakHoertrainer(word.ru, 'ru-RU', russianVoice, () => {
    if (wasPlaying && htState.playing) { htState.phase = 'word'; playHoertrainerStep(); }
    else htState.playing = false;
  }, hoertrainerRate());
}

function setHoertrainerPlayButton(isPlaying) {
  const btn = document.getElementById('hoertrainer-play-btn');
  if (isPlaying) {
    btn.innerHTML = '<i class="ti ti-player-pause"></i> Pause';
  } else {
    btn.innerHTML = '<i class="ti ti-player-play"></i> Weiter';
  }
}

function toggleHoertrainerPlay() {
  if (htState.playing) {
    htState.playing = false;
    clearTimeout(htState.timer);
    try { speechSynthesis.cancel(); } catch (e) {}
    setHoertrainerPlayButton(false);
  } else {
    htState.playing = true;
    setHoertrainerPlayButton(true);
    playHoertrainerStep(); // beginnt die aktuelle Phase (Wort/Übersetzung) neu
  }
}

function stopHoertrainer() {
  htState.playing = false;
  clearTimeout(htState.timer);
  try { speechSynthesis.cancel(); } catch (e) {}
  htState.index = 0;
  htState.phase = 'word';
  htState.step = 0;
  document.getElementById('hoertrainer-word').textContent = '–';
  document.getElementById('hoertrainer-translation').textContent = '';
  document.getElementById('hoertrainer-sentence').innerHTML = '';
  document.getElementById('hoertrainer-meta').innerHTML = '';
  document.getElementById('hoertrainer-progress').textContent = '';
  document.getElementById('hoertrainer-setup').style.display = '';
  document.getElementById('hoertrainer-player').style.display = 'none';
}

// Tasten im laufenden Hörtrainer: Leertaste Pause/Weiter, Pfeile Wort zurück/vor, N nochmal
document.addEventListener('keydown', e => {
  if (appView !== 'listening' || e.ctrlKey || e.metaKey || e.altKey) return;
  const player = document.getElementById('hoertrainer-player');
  const panel = document.getElementById('listening-hoertrainer');
  if (!player || player.style.display === 'none' || !panel || !panel.classList.contains('open')) return;
  const t = e.target;
  if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
  if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); toggleHoertrainerPlay(); }
  else if (e.key === 'ArrowRight') { e.preventDefault(); stepHoertrainer(1); }
  else if (e.key === 'ArrowLeft') { e.preventDefault(); stepHoertrainer(-1); }
  else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); repeatHoertrainerWord(); }
});

// ── Hörquiz (aktives Hörverstehen: Tippen / Auswahl / Aufdecken) ────
// Runden mit 15 Wörtern (15.11.), Rundenende mit Fehlerliste wie in den Grammatikwerkzeugen.
// Zustand: Hörquiz
const hqState = {
  mode: 'type',
  lang: 'ru',
  level: '',
  current: null,
  done: 0,
  pool: null,
  selectedCats: new Set(),
  settingsReady: false,
  answered: false,
  lastCorrect: false,
  revealed: false,
  lastInput: '',
  correct: 0,
  runde: [], idx: 0, richtig: 0, fehler: [], ende: false,
};
// Modus, Antwortsprache, Stufe, Kategorien und Tempo des Hörquiz merken
const HEARQUIZ_SETTINGS_KEY = 'vokabeltrainer-hearquiz-settings';
function saveHearquizSettings() {
  if (!hqState.settingsReady) return;
  const el = document.getElementById('hearquiz-speed-range');
  try {
    localStorage.setItem(HEARQUIZ_SETTINGS_KEY, JSON.stringify({
      mode: hqState.mode, lang: hqState.lang, level: hqState.level,
      cats: [...hqState.selectedCats],
      speed: el ? el.value : null
    }));
  } catch (e) {}
}
function markHearquizButtons() {
  ['type', 'choice', 'flip'].forEach(x => { const b = document.getElementById('hq-mode-' + x); if (b) b.classList.toggle('active', x === hqState.mode); });
  ['ru', 'de'].forEach(x => { const b = document.getElementById('hq-lang-' + x); if (b) b.classList.toggle('active', x === hqState.lang); });
  document.querySelectorAll('#hq-level-switch .mode-btn').forEach(b => b.classList.toggle('active', b.dataset.l === hqState.level));
}
function loadHearquizSettings() {
  try {
    const d = JSON.parse(localStorage.getItem(HEARQUIZ_SETTINGS_KEY) || 'null');
    if (d) {
      if (['type','choice','flip'].includes(d.mode)) hqState.mode = d.mode;
      if (d.lang === 'ru' || d.lang === 'de') hqState.lang = d.lang;
      if (d.level === '' || LEVELS.includes(d.level)) hqState.level = d.level;
      if (Array.isArray(d.cats)) hqState.selectedCats = new Set(d.cats.filter(c => typeof c === 'string').flatMap(migrateCatNames).filter(c => vocab[c]));
      const el = document.getElementById('hearquiz-speed-range');
      if (el && d.speed && /^\d+$/.test(String(d.speed))) { el.value = d.speed; updateHearquizSpeedLabel(); }
    }
  } catch (e) {}
  markHearquizButtons();
  hqState.settingsReady = true;
}

// SRS wie in den Grammatik-Werkzeugen (progressMark), getrennt je Modus
// bisherige Schlüssel bleiben für die ursprünglichen Kombinationen erhalten
// (Tippen = Russisch, Auswahl = Deutsch), die neuen bekommen einen eigenen.
function hearquizSrsKey() {
  const base = 'hearquiz:' + hqState.mode;
  const legacyLang = hqState.mode === 'type' ? 'ru' : 'de';
  return hqState.lang === legacyLang ? base : base + ':' + hqState.lang;
}
// erwartete Antwort(en) des aktuellen Worts in der gewählten Sprache
function hearquizAnswerLabel(w) { return hqState.lang === 'ru' ? w.ru : getDeDisplay(w); }
// Kennzahlen: Auswahl (mit Stufe), offen = noch nie richtig, richtig in dieser Sitzung
function updateHearquizInfo() {
  const pool = hqState.pool || [];
  const map = loadGrammarSrs()[hearquizSrsKey()] || {};
  const open = pool.filter(w => !map[w.ru] || !map[w.ru].correct).length;
  const t = document.getElementById('hq-info-total'), o = document.getElementById('hq-info-open'), r = document.getElementById('hq-info-right');
  if (t) t.textContent = pool.length;
  if (o) o.textContent = open;
  if (r) r.textContent = hqState.done ? hqState.correct + '/' + hqState.done : '0';
  const lvl = hqState.level || maxLevel;
  const lbl = document.getElementById('hq-info-total-lbl'); if (lbl) lbl.textContent = lvl ? 'Wörter bis ' + lvl : 'Wörter';
  const info = document.getElementById('hq-opt-info');
  if (info) {
    const n = hqState.selectedCats.size;
    info.textContent = '· ' + fmtN(pool.length) + ' Wörter' + (hqState.level ? ' · bis ' + hqState.level : '') + ' · ' + (n ? n + (n === 1 ? ' Kategorie' : ' Kategorien') : 'alle Kategorien');
  }
}
function toggleHearquizInfo() {
  const p = document.getElementById('hearquiz-info-panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
}
function buildHearquizPool() {
  // Vokabeln mit ru+de; nur aus gewählten Kategorien (leer = alle), gleiche Karten nur einmal
  const cats = hqState.selectedCats.size ? [...hqState.selectedCats] : Object.keys(vocab);
  const pool = [], seen = new Set();
  cats.forEach(cat => {
    if (!vocab[cat]) return;
    getAllWordsOfCat(cat).forEach(w => { if (w.ru && w.de && w.de.length && !seen.has(w.ru)) { seen.add(w.ru); pool.push(w); } });
  });
  if (hqState.level) { const max = levelIdx(hqState.level); return pool.filter(w => levelIdx(wordLevel(w)) <= max); }
  return filterLevelOrAll(pool, wordLevel);
}
// ── Hörwerkzeuge, Design 26.11. ──
// Kategorien im eigenen Fenster (overlay-hoercats, je Werkzeug ein Block data-hc), in den Einstellungen nur eine Zeile
const HOER_CAT_TOOLS = { ht: 'Hörtrainer', hq: 'Hörquiz', dict: 'Satzdiktat' };
function hcAuswahl(t) {
  const sel = t === 'ht' ? [...htState.selectedCats] : t === 'hq' ? [...hqState.selectedCats] : (dictOpts.cats || []).slice();
  return sel.filter(c => vocab[c]);
}
function hcSumAktualisieren() {
  Object.keys(HOER_CAT_TOOLS).forEach(t => {
    const el = document.getElementById(t + '-hc-sum'); if (!el) return;
    const cats = hcAuswahl(t);
    el.textContent = !cats.length ? (t === 'ht' ? 'keine gewählt' : 'alle')
      : cats.length <= 3 ? cats.join(', ') : cats.slice(0, 3).join(', ') + ' + ' + (cats.length - 3) + ' weitere';
    el.title = cats.join(', ');
  });
}
function openHoerCats(t) {
  if (!HOER_CAT_TOOLS[t]) return;
  if (t === 'hq') renderHearquizCats(); else if (t === 'dict') renderDictCats();
  document.querySelectorAll('#overlay-hoercats [data-hc]').forEach(b => { b.hidden = b.dataset.hc !== t; });
  document.getElementById('hoercats-tool').textContent = HOER_CAT_TOOLS[t];
  document.getElementById('overlay-hoercats').classList.add('open');
  const q = document.querySelector('#overlay-hoercats [data-hc="' + t + '"] .list-search');
  if (q && window.matchMedia('(hover: hover)').matches) setTimeout(() => q.focus(), 0);
}
// Fortschritt einer Runde: Text bleibt im ersten Feld (z. B. „Wort 3 von 15“), dazu Balken und „2 richtig · 1 falsch“
function hoerFortschritt(id, n, ok, falsch) {
  const box = document.getElementById(id); if (!box) return;
  const bar = box.querySelectorAll('.hoer-fort-bar i'), zahl = box.querySelector('.hoer-fort-n');
  const p = x => (n ? Math.min(100, x / n * 100) : 0) + '%';
  if (bar[0]) bar[0].style.width = p(ok || 0);
  if (bar[1]) bar[1].style.width = p(falsch || 0);
  if (zahl) zahl.textContent = (ok == null || !(ok + (falsch || 0))) ? '' : ok + ' richtig' + (falsch ? ' · ' + falsch + ' falsch' : '');
}
// Kategorien: dieselbe Auswahl wie Hörtrainer/Diktat, gilt sofort
function renderHearquizCats() {
  const body = document.getElementById('hearquiz-cat-body'); if (!body) return;
  buildCatPickerBody(body, c => hqState.selectedCats.has(c), () => {
    hqState.selectedCats = new Set([...body.querySelectorAll('input[data-cat]:checked')].map(cb => cb.dataset.cat));
    hqKategorienGeaendert();
  }, { collapsible: true });
  const q = document.getElementById('hq-cat-search'); if (q && q.value) applyCatPickerFilter(body, q.value.trim().toLowerCase());
  renderHearquizChips();
}
function renderHearquizChips() {
  hcSumAktualisieren();
  const box = document.getElementById('hq-chips'); if (!box) return;
  box.innerHTML = '';
  [...document.querySelectorAll('#hearquiz-cat-body input[data-cat]:checked')].forEach(cb => {
    const cat = cb.dataset.cat;
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'ht-chip';
    b.title = '„' + cat + '“ herausnehmen';
    b.setAttribute('aria-label', '„' + cat + '“ aus der Auswahl nehmen');
    b.innerHTML = '<i class="ti ' + (CAT_ICONS[cat] || 'ti-book') + '"></i>';
    b.appendChild(document.createTextNode(cat));
    b.insertAdjacentHTML('beforeend', '<i class="ti ti-x"></i>');
    b.onclick = () => { hqState.selectedCats.delete(cat); renderHearquizCats(); hqKategorienGeaendert(); };
    box.appendChild(b);
  });
}
function hqKategorienGeaendert() {
  saveHearquizSettings(); renderHearquizChips();
  hqState.pool = buildHearquizPool();
  restartHearquiz(true);
}
function setHearquizCats(art) {
  hqState.selectedCats = new Set(art === 'alle' ? Object.keys(vocab) : art === 'vokabeln' ? vocabSelectionCats() : []);
  renderHearquizCats(); hqKategorienGeaendert();
}
function setHearquizLevel(l) {
  hqState.level = l === '' || LEVELS.includes(l) ? l : '';
  saveHearquizSettings(); markHearquizButtons();
  hqState.pool = buildHearquizPool();
  restartHearquiz(true);
}
function openHearquiz() {
  loadHearquizSettings();
  renderHearquizCats();
  const pool = buildHearquizPool();
  // Zurückkommen (Ansicht oder Reiter gewechselt): laufende Runde behalten, solange die Auswahl gleich ist (30.11.)
  const kennung = p => p.length + '|' + p.map(w => w.ru).join('|');
  if (hqState.runde && hqState.runde.length && hqState.pool && kennung(hqState.pool) === kennung(pool)) { updateHearquizInfo(); return; }
  hqState.pool = pool;
  hqState.done = 0; hqState.correct = 0;
  restartHearquiz();
}
function setHearquizMode(m) {
  hqState.mode = m;
  saveHearquizSettings(); markHearquizButtons();
  restartHearquiz();
}
function setHearquizLang(l) {
  hqState.lang = l;
  saveHearquizSettings(); markHearquizButtons();
  restartHearquiz();
}
// neue Runde: 15 Wörter nach Lernstand (fällige, zuletzt falsche, neue, dann die am längsten nicht geübten);
// liste = „Fehler wiederholen“, stumm = ohne automatisches Vorlesen (beim Umstellen der Auswahl)
function restartHearquiz(stumm, liste) {
  if (!hqState.pool) hqState.pool = buildHearquizPool();
  hqUndo = null;
  hqState.runde = liste ? shuffleInPlace(liste.slice()) : gtLernstandRunde(hqState.pool, hearquizSrsKey(), w => w.ru, w => w.ru);
  hqState.idx = 0; hqState.richtig = 0; hqState.fehler = []; hqState.ende = false;
  updateHearquizInfo();
  if (!hqState.runde.length) {
    hqState.current = null;
    document.getElementById('hq-spiel').style.display = 'none';
    document.getElementById('hq-ende').style.display = 'none';
    document.getElementById('hq-runde').textContent = 'Keine Wörter für diese Auswahl – ändere die Einstellungen.';
    return;
  }
  hqZeigeWort(hqState.runde[0], stumm === true);
}
function hqWiederholen() { restartHearquiz(false, hqState.fehler.slice()); }
// zeigt ein Wort der Runde (auch beim Zurücknehmen einer Bewertung)
function hqZeigeWort(w, stumm) {
  hqState.current = w;
  hqState.answered = false; hqState.lastCorrect = false; hqState.revealed = false; hqState.lastInput = '';
  document.getElementById('hq-spiel').style.display = '';
  document.getElementById('hq-ende').style.display = 'none';
  document.getElementById('hq-runde').textContent = 'Wort ' + (hqState.idx + 1) + ' von ' + hqState.runde.length;
  hoerFortschritt('hq-fort', hqState.runde.length, hqState.richtig, hqState.idx - hqState.richtig);
  const typeMode = hqState.mode === 'type', flipMode = hqState.mode === 'flip';
  document.getElementById('hq-type-row').style.display = typeMode ? '' : 'none';
  document.getElementById('hq-choice-row').style.display = hqState.mode === 'choice' ? '' : 'none';
  document.getElementById('hq-flip-row').style.display = flipMode ? '' : 'none';
  document.getElementById('hq-flip-actions').style.display = 'none';
  document.getElementById('hq-selbst').style.display = 'none';
  document.getElementById('hq-loesung').style.display = 'none';
  document.getElementById('hq-actions').style.display = '';
  document.getElementById('hq-reveal-btn').style.display = typeMode ? '' : 'none';
  document.getElementById('hq-check-label').textContent = typeMode ? 'Prüfen' : flipMode ? 'Aufdecken' : 'Weiter';
  document.getElementById('hq-check-icon').className = typeMode ? 'ti ti-check' : flipMode ? 'ti ti-eye' : 'ti ti-arrow-right';
  document.getElementById('hearquiz-result').textContent = '';
  document.getElementById('hearquiz-score').textContent =
    hqState.done ? hqState.correct + ' von ' + hqState.done + ' richtig' : '';
  if (typeMode) {
    const input = document.getElementById('hq-input');
    input.value = ''; input.className = 'conj-input'; input.disabled = false;
    input.placeholder = hqState.lang === 'ru' ? 'Gehörtes Wort auf Russisch…' : 'Bedeutung auf Deutsch…';
    clearPartialFeedback(input);
  } else if (hqState.mode === 'choice') {
    renderHearquizChoices();
  } else {
    document.getElementById('hq-flip-answer').innerHTML = '<span class="hq-flip-hidden">Erst zuhören, dann aufdecken</span>';
  }
  updateHearquizUndoBtn();
  if (!stumm) speakHearquiz();
}
function hqRundenEnde() {
  hqState.ende = true; hqState.current = null;
  try { speechSynthesis.cancel(); } catch (e) {}
  document.getElementById('hq-spiel').style.display = 'none';
  document.getElementById('hq-runde').textContent = '';
  const esc = t => htmlEsc(t);
  const ende = document.getElementById('hq-ende');
  ende.innerHTML = gtRoundEndHtml(hqState.richtig, hqState.runde.length,
    hqState.fehler.map(w => ({ satz: '<span lang="ru">' + esc(w.ru) + '</span> – ' + esc(getDeDisplay(w)), ru: w.ru })),
    'hearquiz', 'hqWiederholen()', 'restartHearquiz()');
  ende.style.display = 'flex';
  updateHearquizUndoBtn();
}
function speakHearquiz(rate) {
  if (hqState.current) speak(hqState.current.ru, typeof rate === 'number' ? rate : hearquizRate());
}
function hearquizRate() {
  const el = document.getElementById('hearquiz-speed-range');
  return el ? parseInt(el.value, 10) / 10 : 0.9;
}
function updateHearquizSpeedLabel() {
  const v = parseInt(document.getElementById('hearquiz-speed-range').value, 10) / 10;
  document.getElementById('hearquiz-speed-value').textContent = v.toFixed(1).replace('.', ',') + '×';
  saveHearquizSettings();
}
// Wertung eines Worts (einmal je Wort): Sitzung, Runde, Lernstand
function hqWerte(ok) {
  const w = hqState.current;
  hqState.done++;
  if (ok) { hqState.correct++; hqState.richtig++; }
  else if (!hqState.fehler.some(x => x.ru === w.ru)) hqState.fehler.push(w);
  progressMark(hearquizSrsKey(), w.ru, ok);
  updateHearquizInfo();
  document.getElementById('hearquiz-score').textContent = hqState.correct + ' von ' + hqState.done + ' richtig';
  hoerFortschritt('hq-fort', hqState.runde.length, hqState.richtig, hqState.idx + 1 - hqState.richtig);
}
// Nach der Antwort: Wort groß mit Umschrift, Übersetzung, Stufe und Beispielsatz
function hqZeigeLoesung(ohneWort) {
  const w = hqState.current; if (!w) return;
  const esc = t => htmlEsc(t);
  const satz = typeof getWordSentence === 'function' ? getWordSentence(w) : null;
  let h = '';
  if (!ohneWort) {
    h += '<div class="dl-ru"><span lang="ru">' + esc(w.ru) + '</span> ' + lvlBadge(wordLevel(w)) + '</div>';
    if (showTranscription && w.tr) h += '<div class="dl-tr">' + esc(trFor(w)) + '</div>';
    h += '<div class="dl-de">' + esc(getDeDisplay(w)) + '</div>';
  }
  if (satz && satz.ru) h += '<div class="dl-satz" lang="ru">' + esc(satz.ru) + '</div><div class="dl-satz-de">' + esc(satz.de || '') + '</div>';
  // ein Knopf für den Satz – das Wort hört man mit dem großen Knopf oben (26.11.)
  if (AUDIO_SUPPORTED && satz && satz.ru) h += '<div class="dl-knoepfe"><button class="tool-btn" type="button" onclick="hqSatzAnhoeren()"><i class="ti ti-volume"></i> Satz anhören</button></div>';
  const el = document.getElementById('hq-loesung');
  el.innerHTML = h; el.style.display = h ? '' : 'none';
}
function hqSatzAnhoeren() {
  const s = hqState.current && getWordSentence(hqState.current);
  if (s && s.ru) speak(s.ru, hearquizRate());
}
function renderHearquizChoices() {
  const box = document.getElementById('hq-choice-row');
  const useRu = hqState.lang === 'ru';
  const val = w => useRu ? w.ru : w.de[0];
  const correct = val(hqState.current);
  // drei Distraktoren aus anderen Vokabeln
  let others = hqState.pool.filter(w => val(w) !== correct);
  if (useRu) {
    // gleich klingende/fast gleiche Wörter (луг/лук, рот/род) wären nicht
    // unterscheidbar → ausschließen; ähnlich beginnende Wörter bevorzugen,
    // damit wirklich genau hingehört werden muss
    const c = normalizeYo(correct);
    others = others.filter(w => levenshtein(normalizeYo(w.ru), c) > 1);
    const similar = others.filter(w => normalizeYo(w.ru)[0] === c[0]);
    if (similar.length >= 3) others = similar;
  }
  const picks = [];
  while (picks.length < 3 && others.length) {
    const w = others.splice(Math.floor(Math.random() * others.length), 1)[0];
    if (!picks.includes(val(w))) picks.push(val(w));
  }
  const opts = [correct, ...picks].sort(() => Math.random() - 0.5);
  box.innerHTML = opts.map((o, i) =>
    `<button class="case-opt" data-v="${htmlEsc(o)}" onclick="answerHearquizChoice(this, this.dataset.v)"><span class="hq-key">${i + 1}</span> ${htmlEsc(o)}</button>`).join('');
  box.className = 'case-options';
}
function answerHearquizChoice(btn, choice) {
  if (hqState.answered || !hqState.current) return;
  hqState.answered = true;
  const correctVal = hqState.lang === 'ru' ? hqState.current.ru : hqState.current.de[0];
  const ok = choice === correctVal;
  hqState.lastCorrect = ok;
  hqWerte(ok);
  document.querySelectorAll('#hq-choice-row .case-opt').forEach(b => {
    b.disabled = true;
    if (b === btn && !ok) b.classList.add('wrong');
    if (b.dataset.v === correctVal) b.classList.add('correct');
  });
  document.getElementById('hearquiz-result').textContent = ok ? 'Richtig' : 'Falsch';
  hqZeigeLoesung();
}
// setzt den Lernstand aller Hörquiz-Kombinationen zurück
function resetHearquizProgress() {
  if (!confirm('Wirklich den Hörquiz-Fortschritt zurücksetzen? Das betrifft alle Modi in beiden Sprachen und kann nicht rückgängig gemacht werden.')) return;
  const all = loadGrammarSrs();
  Object.keys(all).forEach(k => { if (k === 'hearquiz' || k.startsWith('hearquiz:')) delete all[k]; });
  saveGrammarSrs();
  hqState.done = 0; hqState.correct = 0;
  restartHearquiz();
}
// ein Knopf für alle Modi: Tippen „Prüfen“, Auswahl „Weiter“, Aufdecken „Aufdecken“
function hearquizAction() {
  if (hqState.ende) { restartHearquiz(); return; }
  if (hqState.mode === 'choice') nextHearquiz();
  else if (hqState.mode === 'flip') { if (hqState.revealed) nextHearquiz(); else revealHearquizFlip(); }
  else checkHearquiz();
}
// Aufdecken-Modus: Wort anhören, selbst prüfen, dann aufdecken und bewerten
function revealHearquizFlip() {
  const w = hqState.current;
  if (!w || hqState.revealed) return;
  hqState.revealed = true;
  const esc = t => htmlEsc(t);
  const zeilen = [];
  // 26.11.: das gehörte russische Wort groß (russische Schrift) mit Stufe, Umschrift, darunter die Übersetzung –
  // gleich für beide Antwortsprachen
  zeilen.push('<span class="hq-flip-ru"><span lang="ru">' + esc(w.ru) + '</span> ' + lvlBadge(wordLevel(w)) + '</span>');
  if (showTranscription && w.tr) zeilen.push('<span class="hq-flip-tr">' + esc(trFor(w)) + '</span>');
  zeilen.push('<span class="hq-flip-de">' + esc(getDeDisplay(w)) + '</span>');
  document.getElementById('hq-flip-answer').innerHTML = zeilen.join('');
  document.getElementById('hq-actions').style.display = 'none';
  document.getElementById('hq-flip-actions').style.display = '';
  hqZeigeLoesung(true);
}

// Letzte Selbsteinschätzung, um sie zurücknehmen zu können
let hqUndo = null;
// Selbsteinschätzung im Aufdecken-Modus: zählt wie richtig bzw. falsch
function rateHearquiz(known) {
  if (!hqState.current) return;
  if (!hqState.answered) {
    const key = hearquizSrsKey();
    const all = loadGrammarSrs();
    const vorher = (all[key] && all[key][hqState.current.ru])
      ? JSON.parse(JSON.stringify(all[key][hqState.current.ru])) : null;
    const lg = loadLifetime().g;
    hqUndo = { word: hqState.current, key, vorher, prevLife: lifeSnap(lg[key] || {}, hqState.current.ru), done: hqState.done, correct: hqState.correct,
      idx: hqState.idx, richtig: hqState.richtig, fehler: hqState.fehler.slice() };
    hqWerte(known);
  }
  hqState.answered = true;
  nextHearquiz();
}
// Versehentliche Bewertung zurücknehmen: zurück zum vorigen Wort, Lernstand
// und Zähler wie vorher, Lösung gleich wieder aufgedeckt (auch nach dem Rundenende)
function undoHearquizRate() {
  if (!hqUndo) return;
  const all = loadGrammarSrs();
  if (!all[hqUndo.key]) all[hqUndo.key] = {};
  if (hqUndo.vorher) all[hqUndo.key][hqUndo.word.ru] = hqUndo.vorher;
  else delete all[hqUndo.key][hqUndo.word.ru];
  saveGrammarSrs();
  const lg = loadLifetime().g;
  lifeRestore(lg[hqUndo.key] || (lg[hqUndo.key] = {}), hqUndo.word.ru, hqUndo.prevLife);
  hqState.done = hqUndo.done; hqState.correct = hqUndo.correct;
  hqState.idx = hqUndo.idx; hqState.richtig = hqUndo.richtig; hqState.fehler = hqUndo.fehler;
  hqState.ende = false;
  const wort = hqUndo.word;
  hqUndo = null;
  updateHearquizInfo();
  hqZeigeWort(wort, true);
  revealHearquizFlip();
  document.getElementById('hearquiz-result').textContent = 'Bewertung zurückgenommen — jetzt neu einschätzen';
  updateHearquizUndoBtn();
}
// Zeigt den Rücknahme-Knopf nur, wenn es etwas zurückzunehmen gibt
function updateHearquizUndoBtn() {
  const b = document.getElementById('hq-undo-btn');
  if (b) b.style.display = (hqUndo && hqState.mode === 'flip') ? 'inline-flex' : 'none';
  // nach dem Rundenende steht der Knopf unter der Bilanz
  const ende = document.getElementById('hq-ende');
  if (b && hqState.ende && hqUndo && ende && b.parentElement.parentElement !== ende) ende.appendChild(b.parentElement);
  else if (b && !hqState.ende && ende && ende.contains(b)) document.getElementById('hq-actions').before(b.parentElement);
}
function checkHearquiz() {
  if (hqState.ende) { restartHearquiz(); return; }
  if (!hqState.current) return;
  const input = document.getElementById('hq-input');
  // aufgedeckt, aber nicht bewertet: Prüfen/Enter zählt als „nicht gewusst“
  if (hqState.revealed && !hqState.answered) { rateHearquizType(false); return; }
  // nach richtiger Antwort führt Prüfen/Enter direkt weiter
  if (hqState.answered && (hqState.lastCorrect || hqState.revealed)) { nextHearquiz(); return; }
  const val = input.value.trim();
  // nach falscher Antwort führt Prüfen/Enter ebenfalls weiter — es sei denn,
  // die Eingabe wurde inzwischen geändert, dann wird sie noch einmal geprüft
  if (hqState.answered && !hqState.lastCorrect && val === hqState.lastInput) { nextHearquiz(); return; }
  // leeres Feld: überspringen (gewünscht; zählt in der Runde als Fehler, im Lernstand nur als gesehen)
  if (!val) { nextHearquiz(); return; }
  hqState.lastInput = val;
  const w = hqState.current;
  let ok, typoHint = '';
  if (hqState.lang === 'ru') {
    // gleiche Tippfehler-Toleranz wie bei den Vokabeln (z.B. fehlendes ь, -тся/-ться)
    const cands = [w.ru, ...(w.ruAlt || [])].map(stripClarification);
    const exact = cands.find(c => normalizeYo(val) === normalizeYo(c));
    const hit = exact || cands.find(c => isFuzzyMatch(val, c));
    ok = !!hit;
    if (hit && !exact) typoHint = ' (Tippfehler – richtig: „' + hit + '“)';
  } else {
    const hit = w.de.find(a => isFuzzyMatch(val, stripClarification(a)));
    ok = !!hit;
    if (hit && normalizeYo(val) !== normalizeYo(stripClarification(hit)))
      typoHint = ' (Tippfehler – richtig: „' + stripClarification(hit) + '“)';
  }
  input.className = 'conj-input ' + (ok ? 'correct' : 'wrong');
  // Korrektur nach falschem Versuch: Wort bleibt als Fehler (kommt bald wieder)
  const lateNote = (hqState.answered && ok) ? ' — zählt als Fehler (nicht im ersten Versuch), kommt bald wieder' : '';
  hqState.lastCorrect = ok;
  if (!hqState.answered) hqWerte(ok);
  hqState.answered = true;
  document.getElementById('hq-reveal-btn').style.display = 'none';
  const res = document.getElementById('hearquiz-result');
  if (hqState.lang === 'ru') {
    res.innerHTML = ok
      ? 'Richtig' + htmlEsc(typoHint + lateNote)
      : 'Richtig wäre: ' + partialFeedbackHtml(val, w.ru) + ' — Enter fürs nächste Wort';
  } else {
    res.textContent = ok ? 'Richtig' + typoHint + lateNote : 'Falsch — Enter fürs nächste Wort';
  }
  document.getElementById('hq-check-label').textContent = 'Weiter';
  document.getElementById('hq-check-icon').className = 'ti ti-arrow-right';
  hqZeigeLoesung();
}
// Tippen: „Lösung zeigen“ deckt auf, die Wertung kommt aus der Selbstbewertung
function revealHearquiz() {
  if (!hqState.current || hqState.answered || hqState.revealed) return;
  const input = document.getElementById('hq-input');
  input.value = hearquizAnswerLabel(hqState.current);
  input.className = 'conj-input revealed';
  hqState.revealed = true;
  document.getElementById('hq-reveal-btn').style.display = 'none';
  document.getElementById('hq-actions').style.display = 'none';
  document.getElementById('hq-selbst').style.display = '';
  document.getElementById('hearquiz-result').textContent = '';
  hqZeigeLoesung();
}
function rateHearquizType(known) {
  if (!hqState.current || !hqState.revealed || hqState.answered) return;
  hqState.answered = true; hqState.lastCorrect = known;
  hqWerte(known);
  nextHearquiz();
}
function nextHearquiz() {
  if (hqState.ende) { restartHearquiz(); return; }
  // übersprungen ohne Antwort → als gesehen merken, in der Runde ein Fehler
  if (hqState.current && !hqState.answered) {
    progressSeen(hearquizSrsKey(), hqState.current.ru);
    if (!hqState.fehler.some(x => x.ru === hqState.current.ru)) hqState.fehler.push(hqState.current);
  }
  hqState.idx++;
  if (hqState.idx >= hqState.runde.length) { hqRundenEnde(); return; }
  hqZeigeWort(hqState.runde[hqState.idx]);
}
// Tasten (15.11.): Strg+Leertaste anhören (mit Umschalt langsam), 1–4 in der Auswahl,
// Enter in der Auswahl nach der Antwort und am Rundenende: weiter
document.addEventListener('keydown', e => {
  if (appView !== 'listening' || document.querySelector('.overlay.open')) return;
  const p = document.getElementById('listening-hearquiz');
  if (!p || !p.classList.contains('open')) return;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  const imFeld = tag === 'input' || tag === 'textarea' || tag === 'select';
  if ((e.ctrlKey || e.metaKey) && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); speakHearquiz(e.shiftKey ? 0.5 : undefined); return; }
  if (imFeld || e.ctrlKey || e.metaKey || e.altKey) return;
  if (hqState.mode === 'type' && hqState.revealed && !hqState.answered && !e.repeat) {
    if (e.key === '1' || e.key === '2') { e.preventDefault(); rateHearquizType(e.key === '1'); return; }
    if (e.key === 'Enter' && tag !== 'button') { e.preventDefault(); rateHearquizType(false); return; }
  }
  if (e.key === 'Enter' && (hqState.ende || (hqState.mode === 'choice' && hqState.answered))) {
    if (tag === 'button') return;   // Knopf im Fokus löst selbst aus
    e.preventDefault();
    if (hqState.ende) { const b = document.querySelector('#hq-ende .gt-primary'); if (b) b.click(); } else nextHearquiz();
    return;
  }
  if (hqState.mode === 'choice' && !hqState.answered && /^[1-4]$/.test(e.key)) {
    const b = document.querySelectorAll('#hq-choice-row .case-opt')[+e.key - 1];
    if (b) { e.preventDefault(); b.click(); }
  }
});

if (AUDIO_SUPPORTED) {
  pickGermanVoice();
  speechSynthesis.addEventListener('voiceschanged', pickGermanVoice);
}

// Unterbau beider Wortgruppen-Panels aus der Vorlage erzeugen
wgRenderPanelBodies();

// Werkzeug-Einstellungen erst hier laden: setCaseMode & Co. greifen auf
// Variablen zu, die weiter unten im Skript deklariert werden.
loadToolSettings();
applySpeakRateSelect();
// Gesamtstand laden (beim ersten Mal aus dem bisherigen Lernstand aufbauen) –
// erst hier, weil er auch den Grammatik-Lernstand liest, der weiter unten deklariert ist
loadLifetime();

// Zuletzt genutzte Ansicht wiederherstellen (Grammatik merkt sich ihr Panel)
try {
  // Beim Öffnen erscheint die Startseite „Heute“; „Weiterlernen“ führt zur zuletzt benutzten Ansicht.
  // Lädt die App selbst neu (Sicherung eingelesen), geht es in die Ansicht von vorher zurück.
  let zurueck = null; try { zurueck = sessionStorage.getItem('vokabeltrainer-return-view'); sessionStorage.removeItem('vokabeltrainer-return-view'); } catch (e) {}
  setAppView(['vocab', 'grammar', 'listening', 'reading', 'home'].includes(zurueck) ? zurueck : 'home');
} catch (e) {}
// Was beim Start umgestellt wurde (Übernahme alter Stände), gleich schreiben
flushSaves();
