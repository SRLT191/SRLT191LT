// Zustand: Adjektivdeklination
function toggleDeclHint() { declState.hintVisible = !declState.hintVisible; saveToolSettings(); renderDeclensionTable(); updateGtSettingsSummary(); }
const declState = {
  hintVisible: true,   // Adjektivtyp hinter dem Wort (13.11.)
  gender: 'masc',
  sortMode: 'type',
  allCorrect: false,
  done: 0,
  correct: 0,
  attempted: false,
};
// Sortiermodi für die Adjektivliste im Deklinieren-Overlay:
// 'type'   -> hart -> endbetont -> weich -> Spelling-Rule (Grundreihenfolge in declensionData)
// 'recent' -> Adjektive aus dem Neu-Block der Kategorie Adjektive oben
// 'random' -> zufällige Reihenfolge
const DECL_SORT_LABELS = { type: 'Nach Typ', alpha: 'A → Я', random: 'Zufällig', 'random-hard': 'Zufällig (nur harte)' };
const DECL_SORT_ICONS = { type: 'ti-sort-ascending-2', alpha: 'ti-abc', random: 'ti-arrows-shuffle', 'random-hard': 'ti-arrows-shuffle' };

// Ordnet ein Adjektiv einem Deklinationstyp zu (Reihenfolge = Lernreihenfolge):
// 1 hart, 2 endbetont (-ой), 3 Spelling-Regel (г/к/х/Zischlaut), 4 weich (-ний).
function declAdjType(ru) {
  const label = (declensionData[ru] || {}).typeLabel || '';
  if (/weich/.test(label) || /ний$/.test(ru)) return 4;
  if (/Spelling|Zischlaut/.test(label)) return 3;
  if (/endbetont|ой$/.test(label) || /ой$/.test(ru)) return 2;
  return 1; // hart
}
function isHardAdj(ru) { return declAdjType(ru) === 1; }

function getSortedDeclAdjectives() {
  const adjectives = Object.keys(declensionData);
  if (declState.sortMode === 'alpha') return [...adjectives].sort((a, b) => a.localeCompare(b, 'ru'));
  if (declState.sortMode === 'random') return stableShuffle('decl:alle', adjectives);
  // nur harte (regelmäßige) zufällig, die übrigen Typen ans Ende (auch zufällig)
  if (declState.sortMode === 'random-hard') {
    const hard = adjectives.filter(isHardAdj);
    const rest = adjectives.filter(a => !isHardAdj(a));
    return [...stableShuffle('decl:hart', hard), ...stableShuffle('decl:rest', rest)];
  }
  // 'type': nach Deklinationstyp gruppieren, innerhalb alphabetisch
  return [...adjectives].sort((a, b) => {
    const ta = declAdjType(a), tb = declAdjType(b);
    return ta === tb ? a.localeCompare(b, 'ru') : ta - tb;
  });
}

function cycleDeclSortMode() {
  const order = ['type', 'alpha', 'random', 'random-hard'];
  const idx = order.indexOf(declState.sortMode);
  declState.sortMode = order[(idx + 1) % order.length];
  resetStableShuffle('decl:');
  saveToolSettings();
  rebuildDeclAdjSelect();
}

function rebuildDeclAdjSelect() {
  const select = document.getElementById('decl-adj-select');
  const previousValue = select.value;
  const sorted = getSortedDeclAdjectives();
  select.innerHTML = sorted.map(adj => `<option value="${adj}">${adj}</option>`).join('');
  if (sorted.includes(previousValue)) select.value = previousValue;
  const btn = document.getElementById('decl-sort-btn');
  if (btn) {
    btn.querySelector('i').className = 'ti ' + DECL_SORT_ICONS[declState.sortMode];
    btn.querySelector('span').textContent = 'Sortierung: ' + DECL_SORT_LABELS[declState.sortMode];
  }
  applySavedSelect('decl-adj-select');
  renderDeclensionTable();
  refreshFormPicker('decl');
}

function toggleDeclInfo() {
  const panel = document.getElementById('decl-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function openDecline() {
  rebuildDeclAdjSelect();
  declState.gender = 'masc';
  document.getElementById('decl-gender-btn-masc').classList.add('active');
  document.getElementById('decl-gender-btn-fem').classList.remove('active');
  document.getElementById('decl-gender-btn-neut').classList.remove('active');
  document.getElementById('decl-gender-btn-plural').classList.remove('active');
  renderDeclensionTable();
  showGrammarPanel('decline');
}

function setDeclGender(gender) {
  declState.gender = gender;
  ['masc', 'fem', 'neut', 'plural', 'all'].forEach(g => { const b = document.getElementById('decl-gender-btn-' + g); if (b) b.classList.toggle('active', gender === g); });
  saveToolSettings();
  renderDeclensionTable();
}
// Geschlechter, die gerade abgefragt werden („Alle“: vier Spalten nebeneinander, 13.11.)
const DECL_GENDERS = ['masc', 'fem', 'neut', 'plural'];
const DECL_G_NAME = { masc: 'männlich', fem: 'weiblich', neut: 'sächlich', plural: 'Plural' };
function declGenders() { return declState.gender === 'all' ? DECL_GENDERS : [declState.gender]; }
function declKeys() { return declGenders().map(g => g === 'masc' ? 'decl' : 'decl:' + g); }
// Lernstand je Form (nur für die Punkte): Tabelle („decl:fall“) oder Kasus bilden („caseadj“)
function adjFormFertig(adj, gk, k) {
  const g = loadGrammarSrs();
  return srsDone((g['decl:fall'] || {})[adj + '|' + gk + '|' + k]) || srsDone((g.caseadj || {})['a:' + adj + ':' + gk + ':' + k]);
}
function updateDeclDots() {
  const el = document.getElementById('decl-dots'); if (!el) return;
  const adj = document.getElementById('decl-adj-select').value; if (!declensionData[adj]) return;
  let n = 0, t = 0;
  el.innerHTML = declGenders().map(gk => '<span class="noun-dot-gruppe">' + Object.keys(declensionData[adj][gk]).map(k => {
    const f = adjFormFertig(adj, gk, k); t++; if (f) n++; return '<span class="conj-dot' + (f ? ' fertig' : '') + '"></span>';
  }).join('') + '</span>').join('');
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', n + ' von ' + t + ' Formen sicher'); el.title = n + ' von ' + t + ' Formen sicher';
}

function renderDeclensionTable() {
  gtTableReset('#decl-grid');
  const adj = document.getElementById('decl-adj-select').value || Object.keys(declensionData)[0];
  refreshFormPicker('decl');
  gtZaehltMarke('overlay-decline', declSrsKey(), adj);
  const data = declensionData[adj];
  document.getElementById('decl-de-hint').innerHTML = '<b lang="ru">' + adj + '</b> — ' + data.de + '<span class="conj-dots" id="decl-dots"></span>' + (declState.hintVisible ? ' &nbsp;<span style="opacity:0.7">(' + data.typeLabel + ')</span>' : '');
  setGtToggle(document.getElementById('decl-hint-toggle'), declState.hintVisible);
  const noteEl = document.getElementById('decl-note');
  if (data.note) {
    noteEl.textContent = data.note;
    noteEl.style.display = grammarNotesVisible ? 'block' : 'none';
  } else {
    noteEl.style.display = 'none';
  }
  const grid = document.getElementById('decl-grid'), alle = declState.gender === 'all';
  grid.classList.toggle('decl-vier', alle);
  let i = 0;
  grid.innerHTML = declGenders().map(gk => '<div class="noun-col" data-g="' + gk + '">' + (alle ? '<div class="noun-col-kopf">' + DECL_G_NAME[gk] + '</div>' : '') +
    Object.keys(data[gk]).map(kasus => { const k = i++; return `
    <div class="conj-row">
      <span class="conj-pronoun">${kasus}</span>
      <input type="text" class="conj-input" id="decl-input-${k}" data-answer="${data[gk][kasus]}" data-g="${gk}" data-kasus="${kasus}" aria-label="${(CF_KASUS_NAME[kasus] || kasus) + (alle ? ' ' + DECL_G_NAME[gk] : '')}" autocomplete="off" onkeydown="gtTableEnter(event, checkDeclensionTable)">
      <button class="conj-reveal-one-btn" onclick="revealDeclensionRow(${k})" title="Form zeigen" aria-label="Form zeigen"><i class="ti ti-eye"></i></button>
    </div>`; }).join('') + '</div>').join('');
  document.getElementById('decl-result').textContent = '';
  document.getElementById('decl-after').innerHTML = '';
  declState.allCorrect = false; declState.attempted = false; declState.fallMarked = false;
  if (typeof updateDeclScore === 'function') updateDeclScore();
}

function updateDeclScore() {
  updateDeclDots();
  const el = document.getElementById('decl-score');
  if (el) el.textContent = 'In dieser Sitzung: ' + (declState.done ? declState.correct + ' von ' + declState.done + ' Tabellen richtig' : 'noch keine Tabelle geprüft');
}
// gleiche Formen je Geschlecht, z. B. weiblich: Gen. = Dat. = Instr. = Präp.
function gtGleicheFormen(formen) {
  const ks = Object.keys(formen).filter(k => formen[k] && formen[k] !== '—'), erst = v => String(v).replace(/\s*\([^)]*\)/, '').split(/\s*[\/|]\s*/)[0], gr = [];
  ks.forEach(k => { const g = gr.find(x => erst(formen[x[0]]) === erst(formen[k])); if (g) g.push(k); else gr.push([k]); });
  return gr.filter(g => g.length > 1).map(g => g.join(' = '));
}
// nach dem Prüfen/Aufdecken (13.11.): Tabelle anhören, gleiche Formen, Beispielsatz – wie bei den Substantiven
function showDeclAfter() {
  const adj = document.getElementById('decl-adj-select').value, data = declensionData[adj]; if (!data) return;
  const w = findVocabEntry(adj), satz = w ? getWordSentence(w) : null, alle = declState.gender === 'all';
  const gleich = declGenders().map(gk => { const g = gtGleicheFormen(data[gk]); return g.length ? (alle ? DECL_G_NAME[gk] + ': ' : '') + g.join(' · ') : ''; }).filter(Boolean);
  document.getElementById('decl-after').innerHTML =
    '<button class="tool-btn" type="button" onclick="gtSpeakGrid(\'decl-grid\')"><i class="ti ti-volume"></i> Tabelle anhören</button>' +
    (gleich.length ? '<div class="noun-gleich"><b>Gleiche Formen:</b> ' + gleich.join('; ') + '</div>' : '') +
    (satz ? '<div class="conj-example"><span lang="ru">' + satz.ru + '</span><span class="conj-example-de">' + satz.de + '</span></div>' : '');
}
function gtSpeakGrid(id) {
  const cols = [...document.querySelectorAll('#' + id + ' .noun-col')], zeilen = c => [...c.querySelectorAll('input')].map(i => String(i.dataset.answer).replace(/\s*\([^)]*\)/, '').split(/\s*[\/|]\s*/)[0]).join(', ');
  speak((cols.length ? cols.map(zeilen) : [zeilen(document.getElementById(id))]).join('. ') + '.', Math.min(speakRate, 0.9));
}
function declMarkAll(ok) {
  const adj = document.getElementById('decl-adj-select').value;
  declKeys().forEach(k => ok === null ? progressSeen(k, adj) : progressMark(k, adj, ok));
}
function checkDeclensionTable() {
  if (declState.allCorrect) { nextAdjInList(); return; }
  if (gtTablePre('#decl-grid', nextAdjInList)) return;
  const ins = [...document.querySelectorAll('#decl-grid .conj-input')], vorher = new Set(ins.filter(i => i.classList.contains('revealed')));
  const res = checkGridInputs('#decl-grid', 'decl-result');
  gtTablePost('#decl-grid');
  const filled = ins.filter(i => i.value.trim()).length, adj = document.getElementById('decl-adj-select').value;
  if (!declState.fallMarked && filled === res.total) {
    declState.fallMarked = true;
    const all = loadGrammarSrs(), m = all['decl:fall'] || (all['decl:fall'] = {});
    ins.forEach(i => { const id = adj + '|' + i.dataset.g + '|' + i.dataset.kasus, e = m[id] || (m[id] = { correct: 0, wrong: 0, box: 0 });
      if (i.classList.contains('correct') && !vorher.has(i)) { e.correct++; e.box = Math.min(GRAMMAR_SRS_MAX_BOX, e.box + 1); } else { e.wrong++; e.box = 0; } e.lastSeen = Date.now(); });
    saveGrammarSrs();
  }
  if (res.correct === res.total && filled === res.total) {
    declState.allCorrect = true;
    const hilfe = gtTableHelped('#decl-grid');
    if (!hilfe) { declState.done++; declState.correct++; declMarkAll(true); }
    else { declState.attempted = true; declMarkAll(null); }
    document.getElementById('decl-result').textContent =
      res.correct + ' / ' + res.total + ' richtig' + (hilfe ? GT_HELP_NOTE : '') + ' — nochmal „Prüfen“ für das nächste Wort';
    showDeclAfter();
  } else {
    if (!declState.attempted && filled === res.total) { declState.attempted = true; declState.done++; declMarkAll(false); }
    declState.allCorrect = false;
    if (filled === res.total) showDeclAfter();
  }
  updateDeclScore();
}

// springt zum nächsten Adjektiv in der Auswahlliste (Genus bleibt erhalten)
function nextAdjInList() {
  const select = document.getElementById('decl-adj-select');
  if (!declState.allCorrect && !declState.attempted) declMarkAll(null);
  const opts = [...select.options].map(o => o.value);
  select.value = progressNext(declSrsKey(), musterFrei(opts, declSrsKey(), x => x), select.value);
  renderDeclensionTable();
}

function revealDeclensionTable() {
  const neu = !declState.attempted && !declState.allCorrect, adj = document.getElementById('decl-adj-select').value, keys = declKeys();
  revealFormTable('decl-grid', 'decl-result');
  showDeclAfter();
  if (neu) gtTableRateOffer('decl-grid', ok => { declState.attempted = true; declState.done++; if (ok) declState.correct++; keys.forEach(k => progressMark(k, adj, ok)); declFallBewerten(adj, ok); updateDeclScore(); }, nextAdjInList);
}
// Punkte je Form nach der Selbstbewertung (20.11.): alle Felder der Tabelle wie bewertet
function declFallBewerten(adj, ok) {
  if (declState.fallMarked) return;
  declState.fallMarked = true;
  const all = loadGrammarSrs(), m = all['decl:fall'] || (all['decl:fall'] = {});
  document.querySelectorAll('#decl-grid .conj-input').forEach(i => { if (i.disabled) return; const id = adj + '|' + i.dataset.g + '|' + i.dataset.kasus, e = m[id] || (m[id] = { correct: 0, wrong: 0, box: 0 });
    if (ok) { e.correct++; e.box = Math.min(GRAMMAR_SRS_MAX_BOX, e.box + 1); } else { e.wrong++; e.box = 0; } e.lastSeen = Date.now(); });
  saveGrammarSrs();
}
function revealDeclensionRow(i) { revealFormRow('decl-input-', i); }

