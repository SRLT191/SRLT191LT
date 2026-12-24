// Liefert die Formen für die aktuell gewählte Aspektstufe. Beim vollendeten
// Aspekt tritt das einfache Futur an die Stelle des Präsens, und die
// zusammengesetzte буду-Form entfällt (deshalb future: null).
function getActiveConjData(inf) {
  const base = conjugationData[inf];
  const pf = aspectData[inf];
  if (conjState.aspect === 'pf' && pf) {
    return {
      de: pf.de, displayInf: pf.pf, nonPastLabel: 'Futur',
      nonPast: pf.nonPast, past: pf.past, imperative: pf.imperative, future: null,
      nonPastNote: pf.note, imperativeNote: pf.imperativeNote,
    };
  }
  return base;
}

function setConjAspect(aspect) {
  const inf = document.getElementById('conj-verb-select').value;
  if (aspect === 'pf' && !aspectData[inf]) return;
  conjState.aspect = aspect;
  document.getElementById('conj-aspect-btn-ipf').classList.toggle('active', aspect === 'ipf');
  document.getElementById('conj-aspect-btn-pf').classList.toggle('active', aspect === 'pf');
  // Der vollendete Aspekt kennt kein zusammengesetztes Futur.
  if (aspect === 'pf' && conjState.tense === 'future') conjState.tense = 'nonpast';
  renderConjugationTable();
}

// Der Vollendet-Schalter wird ausgegraut, wenn zum gewählten Verb kein
// Partner hinterlegt ist – und schaltet dann automatisch zurück.
function updateConjAspectButtons(inf) {
  const btn = document.getElementById('conj-aspect-btn-pf');
  const pf = aspectData[inf];
  btn.disabled = !pf;
  btn.style.opacity = pf ? '' : '0.4';
  btn.title = pf ? 'Vollendeter Partner: ' + pf.pf : 'Für dieses Verb ist kein vollendeter Partner hinterlegt';
  if (!pf && conjState.aspect === 'pf') {
    conjState.aspect = 'ipf';
    document.getElementById('conj-aspect-btn-ipf').classList.add('active');
    btn.classList.remove('active');
  }
  const futureBtn = document.getElementById('conj-tense-btn-future');
  const pfActive = conjState.aspect === 'pf' && pf;
  futureBtn.disabled = !!pfActive;
  futureBtn.style.opacity = pfActive ? '0.4' : '';
  futureBtn.title = pfActive ? 'Vollendete Verben bilden das Futur ohne буду – siehe Spalte Futur' : 'буду + Infinitiv – zum Üben, zählt nicht im Lernstand';
  if (pfActive && conjState.tense === 'future') {
    conjState.tense = 'nonpast';
    document.getElementById('conj-tense-btn-future').classList.remove('active');
    document.getElementById('conj-tense-btn-nonpast').classList.add('active');
  }
}

function updateConjInfoSections() {
  document.getElementById('conj-info-nonpast').style.display = conjState.tense === 'nonpast' ? 'block' : 'none';
  document.getElementById('conj-info-past').style.display = conjState.tense === 'past' ? 'block' : 'none';
  document.getElementById('conj-info-future').style.display = conjState.tense === 'future' ? 'block' : 'none';
  document.getElementById('conj-info-imperative').style.display = conjState.tense === 'imperative' ? 'block' : 'none';
}
function toggleConjInfo() {
  const panel = document.getElementById('conj-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
  updateConjInfoSections();
}
// Sortiermodi für die Verbliste im Konjugieren-Overlay:
// 'rules'  -> Regelfälle oben, Sonderfälle (mit nonPastNote) unten (Grundreihenfolge in conjugationData)
// 'recent' -> Verben aus dem Neu-Block der Kategorie Verben oben, alte Verben unten
// 'random' -> zufällige Reihenfolge
// 'table' -> nur Verben mit hinterlegter Tabelle
// 'all'   -> alle Verben des Wortschatzes; noch nicht erfasste werden markiert
const CONJ_SORT_LABELS = { rules: 'Regel → Sonderfall', recent: 'Neu → Alt', random: 'Zufällig' };
const CONJ_SORT_ICONS = { rules: 'ti-sort-ascending-2', recent: 'ti-sparkles', random: 'ti-arrows-shuffle' };

// Alle Verbkategorien des Wortschatzes – Grundlage für die Abdeckungsanzeige.
const VERB_CATEGORIES = ['Grundverben', 'Bewegungsverben', 'Tagesablauf-Verben', 'Kommunikationsverben',
  'Wahrnehmung & Gefühle', 'Sozialverben', 'Handlungsverben', 'Handelsverben', 'Alltagsverben', 'Denkverben', 'Zustand & Leben',
  'Schule & Arbeit', 'Küche & Essen', 'Natur & Wetter', 'Technik & Medien', 'Sport & Freizeit', 'Lagerverben'];

// Liefert erst die Verben mit Tabelle (in gepflegter Reihenfolge), dann die
// noch nicht erfassten – so bleibt sichtbar, was inhaltlich noch fehlt.
function getAllVocabVerbs() {
  const withTable = Object.keys(conjugationData);
  const known = new Set(withTable);
  const missing = [];
  VERB_CATEGORIES.forEach(cat => {
    const c = vocab[cat];
    if (!c) return;
    const words = [...(c.blocks || []).flat(), ...(c.newBlock || [])];
    words.forEach(w => {
      // Karten mit Partnerverben (идти / ходить) zählen als zwei Verben
      w.ru.split(' / ').forEach(teil => {
        const inf = teil.trim();
        if (inf && !known.has(inf) && !missing.includes(inf)) missing.push(inf);
      });
    });
  });
  return [...withTable, ...missing];
}

// ── Einstellungen der Grammatik-Werkzeuge und Tempo-Regler merken ──
const TOOL_SETTINGS_KEY = 'vokabeltrainer-tool-settings';
let toolSettingsReady = false;
// Beim Start gespeicherte Dropdown-Auswahl; die Listen werden erst beim
// Öffnen des jeweiligen Werkzeugs gefüllt, deshalb dort nachziehen.
let savedToolSelects = {};
function applySavedSelect(id) {
  const want = savedToolSelects[id];
  if (!want) return false;
  const el = document.getElementById(id);
  if (!el || ![...el.options].some(o => o.value === want)) return false;
  el.value = want;
  delete savedToolSelects[id];
  return true;
}
function rangeVal(id) { const el = document.getElementById(id); return el ? el.value : null; }
// ── Einstellungen der Grammatik- und Hörwerkzeuge ─────────────────
// Eine Zeile je Einstellung: Speicher-Schlüssel, lesen, schreiben, gültige Werte.
// Speichern und Laden laufen beide über diese Liste – eine neue Einstellung
// wird nur hier eingetragen. (Getter statt Objekte, weil die Zustände erst
// weiter unten im Skript entstehen.)
const tsProp = (obj, f) => [() => obj()[f], v => { obj()[f] = v; }];
const TS_BOOL = v => typeof v === 'boolean';
const TS_STR = v => typeof v === 'string';
const tsOneOf = (...w) => v => w.includes(v);
// Mehrfachauswahl (19.11.): 'all' oder eine Liste „a,b“ aus erlaubten Werten
const tsMulti = (...w) => v => typeof v === 'string' && (v === 'all' || (v.length > 0 && v.split(',').every(x => w.includes(x))));
const TOOL_SETTINGS = [
  ['conjScope', ...tsProp(() => conjState, 'scope'), tsOneOf('table', 'all')],
  ['conjSortMode', ...tsProp(() => conjState, 'sortMode'), tsOneOf('rules', 'recent', 'random')],
  ['conjClassHint', ...tsProp(() => conjState, 'classHint'), TS_BOOL],
  ['conjEndings', ...tsProp(() => conjState, 'endings'), TS_BOOL],
  ['conjMixed', ...tsProp(() => conjState, 'mixed'), TS_BOOL],
  ['conjZeiten', ...tsProp(() => conjState, 'zeiten'), v => v === '' || tsMulti('nonpast', 'past', 'future', 'imperative')(v)],
  ['declSortMode', ...tsProp(() => declState, 'sortMode'), tsOneOf('type', 'alpha', 'random', 'random-hard')],
  ['aspectHintVisible', ...tsProp(() => aspectState, 'hintVisible'), TS_BOOL],
  ['declHintVisible', ...tsProp(() => declState, 'hintVisible'), TS_BOOL],
  ['caRegOnly', ...tsProp(() => caseAdjState, 'regOnly'), TS_BOOL],
  ['adjformRegOnly', ...tsProp(() => adjFormState, 'regOnly'), TS_BOOL],
  ['transformRegOnly', ...tsProp(() => transformState, 'regOnly'), TS_BOOL],
  ['musterAlle', ...tsProp(() => musterState, 'alle'), TS_BOOL],
  ['nounSortMode', ...tsProp(() => nounState, 'sortMode'), tsOneOf('class', 'alpha', 'random', 'random-reg')],
  ['nounHintVisible', ...tsProp(() => nounState, 'hintVisible'), TS_BOOL],
  ['nounNumber', ...tsProp(() => nounState, 'number'), tsOneOf('sg', 'pl', 'both')],
  ['nounEndings', ...tsProp(() => nounState, 'endings'), TS_BOOL],
  ['nounMuster', ...tsProp(() => nounState, 'muster'), TS_BOOL],
  ['aspectDir', ...tsProp(() => aspectState, 'dir'), tsOneOf('fwd', 'back')],
  ['motionDir', ...tsProp(() => motionState, 'dir'), tsOneOf('fwd', 'back')],
  ['motionHintVisible', ...tsProp(() => motionState, 'hintVisible'), TS_BOOL],
  ['caseScope', ...tsProp(() => caseState, 'scope'), tsOneOf('all', 'single', 'dual')],
  ['caseMode', ...tsProp(() => caseState, 'mode'), tsOneOf('abstract', 'word')],
  ['caseHintVisible', ...tsProp(() => caseState, 'hintVisible'), TS_BOOL],
  ['caseKasus', ...tsProp(() => caseState, 'kasus'), tsOneOf('all', 'Gen.', 'Dat.', 'Akk.', 'Instr.', 'Präp.')],
  ['casePlural', ...tsProp(() => caseState, 'plural'), TS_BOOL],
  ['wgDifficulty', ...tsProp(() => wgState, 'difficulty'), tsOneOf('all', 'easy')],
  ['wgAnswerMode', ...tsProp(() => wgState, 'answerMode'), tsOneOf('type', 'click')],
  ['wgType', ...tsProp(() => wgState, 'type'), TS_STR],
  ['wgTool', ...tsProp(() => wgState, 'tool'), tsOneOf('sentence', 'wordgroup')],
  ['wgNumber', ...tsProp(() => wgState, 'number'), tsOneOf('sg', 'pl')],
  ['sbNumber', ...tsProp(() => wgState, 'sbNumber'), tsOneOf('sg', 'pl', 'both')],
  ['sbAuswahl', ...tsProp(() => wgState, 'sbAuswahl'), TS_BOOL],
  ['sbArtZeigen', ...tsProp(() => wgState, 'sbArtZeigen'), TS_BOOL],
  ['sbSel', ...tsProp(() => wgState, 'sbSel'), TS_STR],
  ['sbUnterAus', ...tsProp(() => wgState, 'sbUnterAus'), TS_STR],
  ['sbFocus', ...tsProp(() => wgState, 'sbFocus'), TS_STR],
  ['wgAuswahl', ...tsProp(() => wgState, 'wgAuswahl'), TS_BOOL],
  ['wgSel', ...tsProp(() => wgState, 'wgSel'), TS_STR],
  ['wgFocus', ...tsProp(() => wgState, 'wgFocus'), TS_STR],
  ['wgTense', ...tsProp(() => wgState, 'tense'), tsOneOf('present', 'past', 'future')],
  ['wgCaseScope', ...tsProp(() => wgState, 'caseScope'), TS_STR],
  ['wgHintVisible', ...tsProp(() => wgState, 'hintVisible'), TS_BOOL],
  ['sbHintVisible', ...tsProp(() => wgState, 'sbHintVisible'), TS_BOOL],
  ['sbHintMode', ...tsProp(() => wgState, 'sbHintMode'), tsOneOf('immer', 'fehler', 'nie')],
  ['wgAutoSpeak', ...tsProp(() => wgState, 'autoSpeak'), TS_BOOL],
  ['sbHelp', ...tsProp(() => sbState, 'help'), tsOneOf('blocks', 'gap', 'free')],
  ['pronounGender', () => pronounGender, v => { pronounGender = v; }, v => PRONOUN_GENDERS.includes(v)],
  ['nnHintVisible', ...tsProp(() => numNounState, 'hintVisible'), TS_BOOL],
  ['nnRange', ...tsProp(() => numNounState, 'range'), tsOneOf('20', '100', 'gross')],
  ['nnFaelle', ...tsProp(() => numNounState, 'faelle'), v => nnFaelleOk(v)],
  ['nnSchreiben', ...tsProp(() => numNounState, 'schreiben'), TS_BOOL],
  ['nnFall', ...tsProp(() => numNounState, 'fall'), TS_BOOL],
  ['nnRegOnly', ...tsProp(() => numNounState, 'regOnly'), TS_BOOL],
  ['cfNumber', ...tsProp(() => caseFormState, 'number'), tsOneOf('mixed', 'sg', 'pl')],
  ['cfKasus', ...tsProp(() => caseFormState, 'kasus'), v => cfKasusOk(v)],
  ['cfRegOnly', ...tsProp(() => caseFormState, 'regOnly'), TS_BOOL],
  ['cfHintVisible', ...tsProp(() => caseFormState, 'hintVisible'), TS_BOOL],
  ['caNumber', ...tsProp(() => caseAdjState, 'number'), tsOneOf('mixed', 'sg', 'pl')],
  ['caKasus', ...tsProp(() => caseAdjState, 'kasus'), v => cfKasusOk(v)],
  ['caGenus', ...tsProp(() => caseAdjState, 'genus'), tsOneOf('all', 'masc', 'fem', 'neut')],
  ['caHintVisible', ...tsProp(() => caseAdjState, 'hintVisible'), TS_BOOL],
  ['pfScope', ...tsProp(() => pronFormState, 'scope'), tsMulti('case', 'prep', 'poss', 'extra', 'svoj', 'rel', 'tonibud')],
  ['pfHintVisible', ...tsProp(() => pronFormState, 'hintVisible'), TS_BOOL],
  ['niScope', ...tsProp(() => niState, 'scope'), tsMulti('antwort', 'form')],
  ['niHintVisible', ...tsProp(() => niState, 'hintVisible'), TS_BOOL],
  ['duScope', ...tsProp(() => duState, 'scope'), tsMulti('datum', 'uhrzeit')],
  ['duHintVisible', ...tsProp(() => duState, 'hintVisible'), TS_BOOL],
  ['afScope', ...tsProp(() => adjFormState, 'scope'), tsMulti('short', 'comp', 'sup', 'ppp')],
  ['afHintVisible', ...tsProp(() => adjFormState, 'hintVisible'), TS_BOOL],
  ['rkMode', ...tsProp(() => rektionState, 'mode'), tsOneOf('choose', 'form', 'satz', 'list')],
  ['rkHintVisible', ...tsProp(() => rektionState, 'hintVisible'), TS_BOOL],
  ['rkNurAnders', ...tsProp(() => rektionState, 'nurAnders'), TS_BOOL],
  ['rkMitFest', ...tsProp(() => rektionState, 'mitFest'), TS_BOOL],
  ['rkKasus', ...tsProp(() => rektionState, 'kasus'), tsMulti('Dat', 'Gen', 'Instr', 'Akk', 'praep', 'oPraep', 'naAkk', 'naPraep', 'vAkk', 'nadInstr', 'otGen', 'kDat', 'vPraep', 'zaAkk', 'izGen', 'sInstr', 'poDat', 'peredInstr', 'zaInstr')],
  ['rkPron', ...tsProp(() => rektionState, 'pron'), TS_BOOL],
  ['gdScope', ...tsProp(() => genderState, 'scope'), tsMulti('easy', 'soft', 'exc', 'pl')],
  ['transformHintVisible', ...tsProp(() => transformState, 'hintVisible'), TS_BOOL],
  ['transformScope', ...tsProp(() => transformState, 'scope'), tsMulti('past', 'future', 'imperative', 'aspect', 'konj', 'gerund', 'part', 'passiv')],
  ['grammarNotesVisible', () => grammarNotesVisible, v => { grammarNotesVisible = v; }, TS_BOOL],
  ['hoertrainerOrder', ...tsProp(() => htState, 'order'), tsOneOf('shuffle', 'seq')],
];
function saveToolSettings() {
  if (!toolSettingsReady) return;
  try {
    const d = {};
    TOOL_SETTINGS.forEach(([k, get]) => { d[k] = get(); });
    localStorage.setItem(TOOL_SETTINGS_KEY, JSON.stringify(Object.assign(d, {
      pronounSel: rangeVal('pronoun-select'),
      // Tempus/Genus/Numerus im Konjugieren, Deklinieren und bei den
      // Bewegungsverben werden beim Öffnen bewusst auf Standard gesetzt
      // und deshalb nicht gespeichert.
      conjVerb: rangeVal('conj-verb-select'),
      declAdj: rangeVal('decl-adj-select'),
      noun: rangeVal('noun-select'),
      hoertrainerSpeed: rangeVal('hoertrainer-speed-range'),
      dictationSpeed: rangeVal('dictation-speed-range'),
      hoertrainerLoop: !!(document.getElementById('hoertrainer-loop-toggle') || {}).checked,
      hoertrainerRuOnly: !!(document.getElementById('hoertrainer-ruonly-toggle') || {}).checked,
    })));
  } catch (e) {}
}
function loadToolSettings() {
  try {
    const d = JSON.parse(localStorage.getItem(TOOL_SETTINGS_KEY) || 'null');
    if (d) {
      TOOL_SETTINGS.forEach(([k, , set, ok]) => { if (k in d && ok(d[k])) set(d[k]); });
      ['conj-verb-select:conjVerb','decl-adj-select:declAdj','noun-select:noun'].forEach(pair => {
        const [id, key] = pair.split(':');
        const el = document.getElementById(id);
        if (el && d[key] && [...el.options].some(o => o.value === d[key])) el.value = d[key];
      });
      savedToolSelects = { 'conj-verb-select': d.conjVerb, 'decl-adj-select': d.declAdj, 'noun-select': d.noun, 'pronoun-select': d.pronounSel };
      const lp = document.getElementById('hoertrainer-loop-toggle');
      if (lp && typeof d.hoertrainerLoop === 'boolean') lp.checked = d.hoertrainerLoop;
      const ro = document.getElementById('hoertrainer-ruonly-toggle');
      if (ro && typeof d.hoertrainerRuOnly === 'boolean') ro.checked = d.hoertrainerRuOnly;
      const hs = document.getElementById('hoertrainer-speed-range');
      if (hs && d.hoertrainerSpeed) { hs.value = d.hoertrainerSpeed; updateHoertrainerSpeedLabel(); }
      const ds = document.getElementById('dictation-speed-range');
      if (ds && d.dictationSpeed) { ds.value = d.dictationSpeed; updateDictationSpeedLabel(); }
    }
  } catch (e) { console.warn('Sprachtool: Werkzeug-Einstellungen konnten nicht gelesen werden.', e); }
  // Knopf-Markierungen nachziehen; die Drills selbst bauen sich beim Öffnen
  const mark = (id, on) => { const el = document.getElementById(id); if (el) el.classList.toggle('active', on); };
  mark('aspect-dir-btn-fwd', aspectState.dir === 'fwd');
  mark('aspect-dir-btn-back', aspectState.dir === 'back');
  mark('motion-dir-btn-fwd', motionState.dir === 'fwd');
  mark('motion-dir-btn-back', motionState.dir === 'back');
  mark('case-scope-btn-all', caseState.scope === 'all');
  mark('case-scope-btn-single', caseState.scope === 'single');
  mark('case-scope-btn-dual', caseState.scope === 'dual');
  applyCaseMenu();
  ['blocks','gap','free'].forEach(x => mark('sb-help-' + x, sbState.help === x));
  ['noun', 'adj'].forEach(t => { markCaseFormButtons(t); applyCaseFormHint(t); });
  applyPronFormHint();
  applyGrammarNotes();
  const trBtn = document.getElementById('transform-hint-toggle');
  if (trBtn) {
    setGtToggle(trBtn, transformState.hintVisible);
  }
  markCaseSwitcher(document.getElementById('sb-hint-modes'), sbHintModus());
  applyWgAutoSpeak();
  const wgBtn = document.getElementById('wg-hint-toggle');
  if (wgBtn) {
    setGtToggle(wgBtn, wgState.hintVisible);
  }
  ['wg','sb'].forEach(p => {
    mark(p + '-diff-all', wgState.difficulty === 'all');
    mark(p + '-diff-easy', wgState.difficulty === 'easy');
    mark(p + '-ansmode-type', wgState.answerMode === 'type');
    mark(p + '-ansmode-click', wgState.answerMode === 'click');
  });
  toolSettingsReady = true;
  if (caseState.mode === 'word') setCaseMode('word');
}

function toggleConjScope() {
  conjState.scope = conjState.scope === 'table' ? 'all' : 'table';
  saveToolSettings();
  rebuildConjVerbSelect();
}

// Sucht einen Wörterbucheintrag anhand der russischen Grundform.
function findVocabEntry(ru) {
  // Zusammengefasste Karten (идти / ходить) werden auch über eine ihrer
  // Hälften gefunden — davon leben die Beispielsätze der Einzelverben.
  const matches = w => w.ru === ru
    || (w.ru.includes(' / ') && w.ru.split(' / ').includes(ru));
  for (const cat of Object.keys(vocab)) {
    const c = vocab[cat];
    const words = [...(c.blocks || []).flat(), ...(c.newBlock || [])];
    const hit = words.find(matches);
    if (hit) return hit;
  }
  return null;
}

// ── Konjugationsklasse ──────────────────────────────────────────
// Die Klasse wird aus den hinterlegten Formen abgeleitet, nicht von Hand
// gepflegt: geprüft wird, ob sich Präsensstamm und Endungen regelgerecht aus
// dem Infinitiv ergeben. Davon leben die Sortierung „Regel → Sonderfall" und
// die Spalte „Klasse" in der Verbliste.
// Zufallsreihenfolge der Auswahllisten: einmal mischen und behalten, bis neu
// sortiert wird — so folgt „Nächstes" der Reihenfolge, die die Liste zeigt.
const STABLE_SHUFFLE = {};
function stableShuffle(key, arr) {
  const c = STABLE_SHUFFLE[key];
  if (c && c.length === arr.length && arr.every(x => c.includes(x))) return [...c];
  const neu = [...arr];
  for (let i = neu.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [neu[i], neu[j]] = [neu[j], neu[i]];
  }
  STABLE_SHUFFLE[key] = neu;
  return [...neu];
}
function resetStableShuffle(prefix) {
  Object.keys(STABLE_SHUFFLE).forEach(k => { if (k.startsWith(prefix)) delete STABLE_SHUFFLE[k]; });
}
const CONJ_MUTATION = { 'ст':'щ', 'д':'ж', 'т':'ч', 'с':'ш', 'з':'ж', 'б':'бл', 'п':'пл', 'в':'вл', 'ф':'фл', 'м':'мл', 'к':'ч', 'г':'ж', 'х':'ш' };
const CONJ_PERSONS_6 = ['я', 'ты', 'он / она / оно', 'мы', 'вы', 'они'];
const CONJ_ENDING_SETS = [
  { kl: 1, e: ['ю', 'ешь', 'ет', 'ем', 'ете', 'ют'] },
  { kl: 1, e: ['у', 'ешь', 'ет', 'ем', 'ете', 'ут'] },
  { kl: 1, e: ['у', 'ёшь', 'ёт', 'ём', 'ёте', 'ут'] },
  { kl: 1, e: ['ю', 'ёшь', 'ёт', 'ём', 'ёте', 'ют'] },
  { kl: 2, e: ['ю', 'ишь', 'ит', 'им', 'ите', 'ят'] },
  { kl: 2, e: ['у', 'ишь', 'ит', 'им', 'ите', 'ат'] },
  { kl: 2, e: ['у', 'ишь', 'ит', 'им', 'ите', 'ят'] },
];
// Verben, die man als Ganzes lernt – sie folgen keiner der beiden Klassen.
const CONJ_IRREGULAR = ['быть', 'есть', 'хотеть', 'мочь', 'идти', 'пойти', 'ехать', 'бежать', 'стать'];
const VERB_CLASS_INFO = {
  k1:     { rank: 1, label: '1. Konjugation', kurz: '1. Konj.' },
  k2:     { rank: 2, label: '2. Konjugation', kurz: '2. Konj.' },
  k2m:    { rank: 3, label: '2. Konjugation · Wechsel in der 1. Person', kurz: '2. Konj. · 1. Person' },
  k2a:    { rank: 4, label: '2. Konjugation · Infinitiv auf -еть/-ать', kurz: '2. Konj. · -еть/-ать' },
  k1s:    { rank: 5, label: '1. Konjugation · Stammwechsel', kurz: '1. Konj. · Stammwechsel' },
  k1t:    { rank: 6, label: '1. Konjugation · Infinitiv auf -ти', kurz: '1. Konj. · -ти' },
  sonder: { rank: 7, label: 'Sonderfall', kurz: 'Sonderfall' },
  none:   { rank: 8, label: 'ohne Tabelle', kurz: 'ohne Tabelle' },
};

// Sucht das Endungsmuster, das zu den gespeicherten Formen passt.
// weichNachKonsonant: -ю/-ют der 1. Konjugation auch nach Konsonant (бороться → борюсь, колоть → колю)
function conjEndingPattern(forms, weichNachKonsonant) {
  const v = CONJ_PERSONS_6.map(k => forms[k]);
  if (v.some(x => !x || x.includes(' '))) return null;
  for (const set of CONJ_ENDING_SETS) {
    const stem = v[1].slice(0, v[1].length - set.e[1].length);
    if (!stem || v[1] !== stem + set.e[1]) continue;
    if (![2, 3, 4, 5].every(i => v[i] === stem + set.e[i])) continue;
    // Schreibregel: -у/-ат nur nach ж, ш, щ, ч (держат, слышат) …
    if (set.e[5] === 'ат' && !/[жшщч]$/.test(stem)) continue;
    // … und -ю/-ют in der 1. Konjugation nur nach Vokal oder weichem Zeichen (знают, пьют)
    if (set.kl === 1 && set.e[5] === 'ют' && !weichNachKonsonant && !/[аеёиоуыэюяьй]$/.test(stem)) continue;
    return { kl: set.kl, stem, ich: v[0], ichRegular: v[0] === stem + set.e[0] };
  }
  return null;
}

// Ist die 1. Person nur der regelmäßige Konsonantenwechsel (ходить → хожу)?
function conjMutationOk(stem, ich) {
  return Object.keys(CONJ_MUTATION).some(alt => {
    if (!stem.endsWith(alt)) return false;
    const m = stem.slice(0, -alt.length) + CONJ_MUTATION[alt];
    return ich === m + 'у' || ich === m + 'ю';
  });
}

const verbClassCache = {};
function verbClassKey(inf) {
  if (verbClassCache[inf]) return verbClassCache[inf];
  verbClassCache[inf] = computeVerbClass(inf);
  return verbClassCache[inf];
}
function computeVerbClass(inf) {
  const d = conjugationData[inf];
  if (!d || !d.nonPast) return 'none';
  if (CONJ_IRREGULAR.includes(inf)) return 'sonder';
  // Tabellen mit Futur statt Präsens (bisher nur быть) zählen als Sonderfall
  if (d.nonPastLabel === 'Futur') return 'sonder';
  // Reflexive Verben: -ся abtrennen und den Grundstamm prüfen
  const refl = /ся$/.test(inf);
  const basis = refl ? inf.replace(/ся$/, '') : inf;
  const forms = {};
  let reflOk = true;
  CONJ_PERSONS_6.forEach(k => {
    const f = d.nonPast[k];
    // -сь nach Vokal, -ся nach Konsonant – sonst ist die Form falsch eingetragen
    if (refl && f && !/(?:[аеёиоуыэюя]сь|[^аеёиоуыэюя]ся)$/.test(f)) reflOk = false;
    forms[k] = (refl && f) ? f.replace(/с[яь]$/, '') : f;
  });
  if (!reflOk) return 'sonder';
  // Verben auf -оть(ся) haben nach Konsonant weiche Endungen (Gesamtprüfung 17: бороться ist Stammwechsel, kein Sonderfall)
  const pat = conjEndingPattern(forms, /оть$/.test(basis));
  if (!pat) return 'sonder';
  if (pat.kl === 2) {
    if (pat.stem !== basis.slice(0, -3)) return 'sonder';
    if (!pat.ichRegular && !conjMutationOk(pat.stem, pat.ich)) return 'sonder';
    if (/ить$/.test(basis)) return pat.ichRegular ? 'k2' : 'k2m';
    if (/[аея]ть$/.test(basis)) return 'k2a';
    return 'sonder';
  }
  if (/ти$/.test(basis)) return pat.ichRegular ? 'k1t' : 'sonder';
  if (!/ть$/.test(basis)) return 'sonder';
  if (!pat.ichRegular) return 'sonder';
  return pat.stem === basis.slice(0, -2) ? 'k1' : 'k1s';
}

function getSortedConjVerbs() {
  const infinitives = conjState.scope === 'all' ? getAllVocabVerbs() : Object.keys(conjugationData);
  if (conjState.sortMode === 'rules') {
    const pos = new Map(infinitives.map((inf, i) => [inf, i]));
    return [...infinitives].sort((a, b) => {
      const ra = VERB_CLASS_INFO[verbClassKey(a)].rank, rb = VERB_CLASS_INFO[verbClassKey(b)].rank;
      return ra !== rb ? ra - rb : pos.get(a) - pos.get(b);
    });
  }
  if (conjState.sortMode === 'recent') {
    const verbCat = vocab['Grundverben'];
    const newWords = new Set((verbCat && verbCat.newBlock || []).map(w => w.ru));
    const recent = infinitives.filter(inf => newWords.has(inf));
    const old = infinitives.filter(inf => !newWords.has(inf));
    return [...recent, ...old];
  }
  if (conjState.sortMode === 'random') return stableShuffle('conj:' + conjState.scope, infinitives);
  return infinitives;
}

function cycleConjSortMode() {
  const order = ['rules', 'recent', 'random'];
  const idx = order.indexOf(conjState.sortMode);
  conjState.sortMode = order[(idx + 1) % order.length];
  resetStableShuffle('conj:');
  saveToolSettings();
  rebuildConjVerbSelect();
}

function rebuildConjVerbSelect() {
  const select = document.getElementById('conj-verb-select');
  const previousValue = select.value;
  const sorted = getSortedConjVerbs();
  select.innerHTML = sorted.map(inf =>
    `<option value="${inf}">${inf}${conjugationData[inf] ? '' : ' · ohne Tabelle'}</option>`).join('');
  // Vorherige Auswahl beibehalten, falls noch in der Liste vorhanden
  if (sorted.includes(previousValue)) select.value = previousValue;
  const scopeBtn = document.getElementById('conj-scope-btn');
  if (scopeBtn) {
    const total = getAllVocabVerbs().length;
    const covered = Object.keys(conjugationData).length;
    const an = conjState.scope === 'all';
    scopeBtn.setAttribute('aria-pressed', an ? 'true' : 'false');
    scopeBtn.classList.toggle('gt-on', an);
    scopeBtn.querySelector('span').textContent = 'Ohne Tabelle' + (an ? ' (' + covered + ' von ' + total + ' mit Tabelle)' : '');
  }
  ['conj-sort-btn', 'verbpicker-sort-btn'].forEach(id => {
    const btn = document.getElementById(id);
    if (!btn) return;
    btn.querySelector('i').className = 'ti ' + CONJ_SORT_ICONS[conjState.sortMode];
    btn.querySelector('span').textContent = (id === 'conj-sort-btn' ? 'Sortierung: ' : '') + CONJ_SORT_LABELS[conjState.sortMode];
  });
  applySavedSelect('conj-verb-select');
  renderConjugationTable();
}

// ── Fortschritts-SRS für die Grammatik-Werkzeuge ────────────────
// Wie das Vokabel-SRS: Leitner-Boxen mit Minuten-Intervallen, dauerhaft in
// localStorage. Eigener Speicher pro Werkzeug (toolKey). Auswahl bevorzugt
// ungesehene, dann fällige (zuletzt-falsche zuerst), sonst die am längsten
// nicht geübten.
// GRAMMAR_SRS_KEY steht in 02-lernstand-speichern.js (Speicherformat 2)
const GRAMMAR_SRS_MAX_BOX = 8;
let grammarSrs = null;
function loadGrammarSrs() {
  if (grammarSrs) return grammarSrs;
  try {
    const raw = localStorage.getItem(GRAMMAR_SRS_KEY);
    grammarSrs = raw ? (unpackState('grammar', raw) || {}) : {};
    if (typeof grammarSrs !== 'object' || Array.isArray(grammarSrs)) grammarSrs = {};
    // Kasus bilden wurde in Substantive/Adjektive geteilt: alte Adjektiv-Einträge umziehen
    const cf = grammarSrs.caseform;
    if (cf && Object.keys(cf).some(k => k.startsWith('a:'))) {
      grammarSrs.caseadj = grammarSrs.caseadj || {};
      Object.keys(cf).forEach(k => { if (k.startsWith('a:')) { grammarSrs.caseadj[k] = cf[k]; delete cf[k]; } });
      try { storeState(GRAMMAR_SRS_KEY, grammarSrs); } catch (e) {}
    }
  } catch (e) { grammarSrs = {}; }
  return grammarSrs;
}
function saveGrammarSrs() {
  deferSave(GRAMMAR_SRS_KEY, () => { if (grammarSrs) storeState(GRAMMAR_SRS_KEY, grammarSrs); });
  if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress();
}
// markiert ein Item nach dem Prüfen (correct true/false) und plant es neu ein
function progressMark(toolKey, id, correct) {
  if (!id) return;
  const all = loadGrammarSrs();
  if (!all[toolKey]) all[toolKey] = {};
  const now = Date.now();
  let s = all[toolKey][id] || { correct: 0, wrong: 0, box: 0, lastSeen: now };
  if (correct) { s.correct++; s.box = Math.min(GRAMMAR_SRS_MAX_BOX, s.box + 1); }
  else { s.wrong++; s.box = 0; }
  s.lastSeen = now;
  delete s.seenOnly;
  all[toolKey][id] = s;
  saveGrammarSrs();
  lifeGrammar(toolKey, id, correct, s.box);
  if (toolKey !== MUSTER_KEY) musterNote(toolKey, id, correct);
}
// markiert ein nur „gesehenes" Item (Weiter ohne Prüfen): bleibt offen,
// kommt aber erst nach den noch nie gesehenen wieder.
function progressSeen(toolKey, id) {
  if (!id) return;
  const all = loadGrammarSrs();
  if (!all[toolKey]) all[toolKey] = {};
  if (all[toolKey][id]) { all[toolKey][id].lastSeen = Date.now(); saveGrammarSrs(); return; }
  const now = Date.now();
  all[toolKey][id] = { correct: 0, wrong: 0, box: 0, lastSeen: now, seenOnly: true };
  saveGrammarSrs();
}
// wählt das nächste Item ohne Zeitabstände:
//   1. nie gesehene  2. offene (gesehen, aber noch nie richtig; am längsten nicht geübte zuerst)
//   3. sind alle erledigt, die am längsten nicht geübten, damit das Werkzeug weiter Aufgaben hat
// Zählende Aufgaben zuerst (4.12.): nie gesehene, dann offene zählende vor jeder Übung (gtZaehlt)
function progressNext(toolKey, allItems, currentId) {
  const all = loadGrammarSrs();
  const map = all[toolKey] || {};
  const unseen = allItems.filter(x => !map[x]);
  const byAge = list => list.slice().sort((a, b) => (map[a].lastSeen || 0) - (map[b].lastSeen || 0));
  const zaehl = allItems.filter(x => gtZaehlt(toolKey, x));
  const zNeu = zaehl.filter(x => !map[x]), zOffen = zaehl.filter(x => map[x] && !srsDone(map[x]));
  let pool;
  if (zNeu.length) pool = zNeu;
  else if (zOffen.length) { const src = byAge(zOffen); pool = src.slice(0, Math.max(1, Math.ceil(src.length * 0.2))); }
  else if (unseen.length) pool = unseen;
  else {
    const open = allItems.filter(x => !srsDone(map[x]));
    const src = byAge(open.length ? open : allItems);
    pool = src.slice(0, Math.max(1, Math.ceil(src.length * 0.2)));
  }
  if (pool.length > 1 && currentId) { const p2 = pool.filter(x => x !== currentId); if (p2.length) pool = p2; }
  return pool[Math.floor(Math.random() * pool.length)];
}

// ── Aspektpaare ─────────────────────────────────────────────────
// Zeigt ein Verb und fragt nach dem Aspektpartner. Datenbasis (7.11.): aspectData
// (unvollendetes Verb → vollendeter Partner "pf", plus optionale Notiz) und alle
// Verbkarten der Vokabeln mit beiden Aspekten („просить / попросить“, MERGED_CARDS);
// die deutsche Bedeutung kommt dann von der Karte. Neue Paarkarten landen so von selbst hier.
// Ausgenommen: Bewegungsverb-Paare (идти / ходить …), beide Teile unvollendet – die übt das Werkzeug Bewegungsverben.
const MOTION_INDET = ['ходить', 'ездить', 'бегать', 'летать', 'плавать', 'носить', 'водить', 'возить', 'лазить', 'таскать', 'ползать', 'катать', 'гонять', 'бродить'];
let aspectPairsCache = null;
// Bildungsart des Paares (8.11.), wird nach der Antwort gezeigt. Regeln erkennen Vorsilben, Suffixe
// und den Wechsel -ать/-ять → -ить; was davon abweicht, steht hier von Hand.
const ASPECT_FORMATION_MANUELL = {
  'брать': 'anderer Stamm', 'говорить': 'anderer Stamm', 'класть': 'anderer Stamm', 'садиться': 'anderer Stamm',
  'становиться': 'anderer Stamm', 'возвращаться': 'anderer Stamm',
  'покупать': 'Sonderfall: das unvollendete Verb hat die Vorsilbe по- und -а- (по-куп-а-ть)',
  'входить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти', 'выходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти',
  'переходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти', 'приходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти',
  'проходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти', 'уходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти',
  'находить': 'Vorsilbe на- mit -ходить / -йти (wie die Bewegungsverben)',
  'приезжать': 'Bewegungsverb mit Vorsilbe: -езжать / -ехать', 'уезжать': 'Bewegungsverb mit Vorsilbe: -езжать / -ехать',
  'переезжать': 'Bewegungsverb mit Vorsilbe: -езжать / -ехать', 'переводить': 'Vorsilbe пере- mit -водить / -вести',
  'взвешивать': 'Suffix -ива- beim unvollendeten Verb (ш → с)',
  'принимать': 'Stammwechsel: принима- → приня-',
  'отслеживать': 'Suffix -ива- beim unvollendeten Verb (ж → д)',
  'подвозить': 'Bewegungsverb mit Vorsilbe: -возить / -везти',
  'перевозить': 'Bewegungsverb mit Vorsilbe: -возить / -везти',
  'вывозить': 'Bewegungsverb mit Vorsilbe: -возить / -везти',
  'размещать': 'Endung -ать → -ить (щ → ст)',
  'перемещать': 'Endung -ать → -ить (щ → ст)',
  'оформлять': 'Endung -ять → -ить (вл → в)',
  'обрабатывать': 'Suffix -ыва- beim unvollendeten Verb (а → о)',
  'обматывать': 'Suffix -ыва- beim unvollendeten Verb (а → о)',
  'закреплять': 'Endung -ять → -ить (пл → п)',
  'доезжать': 'Bewegungsverb mit Vorsilbe: -езжать / -ехать', 'приносить': 'Bewegungsverb mit Vorsilbe: -носить / -нести',
  'подходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти', 'заходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти',
  'выбирать': 'Stammwechsel: -бира- → -бра-', 'собирать': 'Stammwechsel: -бира- → -бра-', 'убирать': 'Stammwechsel: -бира- → -бра-',
  'посылать': 'Stammwechsel: -сыла- → -сла-', 'начинать': 'Stammwechsel: начина- → нача-', 'понимать': 'Stammwechsel: понима- → поня-',
  'умирать': 'Stammwechsel: -мира- → -мере-', 'помогать': 'Stammwechsel: помога- → помочь (г → ч)',
  'падать': 'Vorsilbe у- mit Stammwechsel (пад- → пас-)', 'играть': 'Vorsilbe с- (и wird nach с zu ы: сыграть)',
  'вспоминать': 'Endung -ать → -ить (вспомина- → вспомни-)', 'запоминать': 'Endung -ать → -ить (запомина- → запомни-)',
  'побеждать': 'Endung -ать → -ить (жд → д)', 'рождаться': 'Endung -ать → -ить (жд → д)',
  'поздравлять': 'Endung -ять → -ить (вл → в)', 'появляться': 'Endung -ять → -ить (вл → в)',
  'предлагать': 'Endung -ать → -ить (г → ж, а → о)', 'спрашивать': 'Suffix -ива- beim unvollendeten Verb (ш → с)',
  'заканчивать': 'Suffix -ива- beim unvollendeten Verb (а → о)', 'отдыхать': 'Suffix -ну- beim vollendeten Verb (ы → о)', 'опаздывать': 'Suffix -ыва- beim unvollendeten Verb',
  // 16.11.: Bildungsart der ergänzten Paare (ASPECT_PARTNER_ERGAENZT), soweit die Regeln sie nicht erkennen
  'обнаруживать': 'Suffix -ива- beim unvollendeten Verb',
  'сравнивать': 'Suffix -ива- beim unvollendeten Verb',
  'проветривать': 'Suffix -ива- beim unvollendeten Verb',
  'оценивать': 'Suffix -ива- beim unvollendeten Verb',
  'заваривать': 'Suffix -ива- beim unvollendeten Verb',
  'проводить': 'Stammwechsel: -водить → -вести',
  'оставлять': 'Endung -ять → -ить (вл → в)',
  'двигаться': 'Suffix -ну- beim vollendeten Verb (г fällt weg)',
  'останавливаться': 'Suffix -ива- beim unvollendeten Verb (а → о, вл → в)',
  'касаться': 'Suffix -ну- beim vollendeten Verb (а → о)',
  'дожидаться': 'Stammwechsel: -жида- → -жда-',
  'пригождаться': 'Endung -ать → -ить (жд → д)',
  'подниматься': 'Stammwechsel: -нима- → -ня-',
  'представлять': 'Endung -ять → -ить (вл → в)',
  'предполагать': 'Endung -ать → -ить (г → ж, а → о)',
  'учитывать': 'Sonderfall: учитыва- → учес- (учту, учёл)',
  'предупреждать': 'Endung -ать → -ить (жд → д)',
  'обсуждать': 'Endung -ать → -ить (жд → д)',
  'упоминать': 'Stammwechsel: упомина- → упомяну-',
  'шептать': 'Suffix -ну- beim vollendeten Verb (т fällt weg)',
  'убеждать': 'Endung -ать → -ить (жд → д)',
  'трогать': 'Suffix -ну- beim vollendeten Verb (г fällt weg)',
  'наслаждаться': 'Endung -ать → -ить (жд → д)',
  'удивляться': 'Endung -ять → -ить (вл → в)',
  'влюбляться': 'Endung -ять → -ить (бл → б)',
  'выносить мусор': 'Bewegungsverb mit Vorsilbe: -носить / -нести',
  'запирать': 'Stammwechsel: -пира- → -пере-',
  'подметать': 'Stammwechsel: -мета- → -мес-',
  'прощать': 'Endung -ать → -ить (щ → ст)',
  'обманывать': 'Suffix -ыва- beim unvollendeten Verb, -ну- beim vollendeten',
  'навещать': 'Endung -ать → -ить (щ → ст)',
  'обижаться': 'Endung -ать → -еть (ж → д)',
  'обижать': 'Endung -ать → -еть (ж → д)',
  'обнимать': 'Stammwechsel: обнима- → обня-',
  'собираться': 'Stammwechsel: -бира- → -бра-',
  'ложиться': 'anderer Stamm',
  'просыпаться': 'Stammwechsel: -сыпа- → -сну-',
  'принимать душ': 'Stammwechsel: -нима- → -ня-',
  'засыпать': 'Stammwechsel: -сыпа- → -сну-',
  'причёсываться': 'Suffix -ыва- beim unvollendeten Verb (ё → е)',
  'высыпаться': 'Stammwechsel: -сыпа- → -спа-',
  'перекусывать': 'Suffix -ыва- beim unvollendeten Verb, -ить beim vollendeten',
  'снимать': 'Stammwechsel: снима- → сня-',
  'поднимать': 'Stammwechsel: -нима- → -ня-',
  'вешать': 'Vorsilbe по- und Endung -ать → -ить (ш → с)',
  'вытирать': 'Stammwechsel: -тира- → -тере-',
  'останавливать': 'Suffix -ива- beim unvollendeten Verb (а → о, вл → в)',
  'сжимать': 'Stammwechsel: сжима- → сжа-',
  'ронять': 'Vorsilbe у- und Endung -ять → -ить',
  'спасать': 'Endung -ать → -ти',
  'поправляться': 'Endung -ять → -ить (вл → в)',
  'выздоравливать': 'Suffix -ива- beim unvollendeten Verb (а → о), -еть beim vollendeten',
  'стрелять': 'Vorsilbe вы- und Endung -ять → -ить',
  'ловить': 'anderer Stamm',
  'загорать': 'Endung -ать → -еть',
  'разминаться': 'Stammwechsel: -мина- → -мя-',
  'отжиматься': 'Stammwechsel: -жима- → -жа-',
  'зарабатывать': 'Suffix -ыва- beim unvollendeten Verb (а → о)',
  'нанимать': 'Stammwechsel: -нима- → -ня-',
  'занимать': 'Stammwechsel: -нима- → -ня-',
  'возвращать': 'anderer Stamm',
  'доставлять': 'Endung -ять → -ить (вл → в)',
  'производить': 'Stammwechsel: -водить → -вести',
  'оплачивать': 'Suffix -ива- beim unvollendeten Verb (ч → т)',
  'увольнять': 'Endung -ять → -ить (ль → л)',
  'вкладывать': 'Stammwechsel: -клады- → -лож-',
  'одалживать': 'Suffix -ива- beim unvollendeten Verb (а → о)',
  'обменивать': 'Suffix -ива- beim unvollendeten Verb (vollendet -ять)',
  'заниматься': 'Stammwechsel: -нима- → -ня-',
  'отправлять': 'Endung -ять → -ить (вл → в)',
  'докладывать': 'Stammwechsel: -клады- → -лож-',
  'исправлять': 'Endung -ять → -ить (вл → в)',
  'подчёркивать': 'Suffix -ива- beim unvollendeten Verb, -ну- beim vollendeten (ё → е)',
  'вычитать': 'Sonderfall: вычита- → вычес- (вычту, вычел)',
  'глотать': 'Vorsilbe про- und Endung -ать → -ить',
  'угощать': 'Endung -ать → -ить (щ → ст)',
  'накрывать на стол': 'Suffix -ва- beim unvollendeten Verb',
  'замораживать': 'Suffix -ива- beim unvollendeten Verb (а → о, ж → з)',
  'охлаждать': 'Endung -ать → -ить (жд → д)',
  'процеживать': 'Suffix -ива- beim unvollendeten Verb (ж → д)',
  'выкладывать': 'Stammwechsel: -клады- → -лож-',
  'нажимать': 'Stammwechsel: -жима- → -жа-',
  'вводить': 'Stammwechsel: -водить → -вести',
  'набирать': 'Stammwechsel: -бира- → -бра-',
  'устанавливать': 'Suffix -ива- beim unvollendeten Verb (а → о, вл → в)',
  'заводиться': 'Stammwechsel: -водить → -вести',
  'обновлять': 'Endung -ять → -ить (вл → в)',
  'восходить': 'Bewegungsverb mit Vorsilbe: -ходить / -йти',
  'замерзать': 'Suffix -ну- beim vollendeten Verb (е → ё)',
  'светать': 'Vorsilbe рас- mit Stammwechsel (свет- → свес-)',
  'оттаивать': 'Suffix -ива- beim unvollendeten Verb (vollendet -ять)',
};
// 16.11.: eindeutige Aspektpartner für Verbkarten, die nur einen Aspekt zeigen (unvollendet → vollendet).
// Bedeutung kommt von der Verbkarte, bei Verben nur aus der Rektionsliste von RK_VERBS.
// Bewusst nicht hier (Partner nicht eindeutig): стирать, искать, вязать, мёрзнуть, бить, болеть, учить, резать, делить, считать, ругать.
const ASPECT_PARTNER_ERGAENZT = {
  'пытаться': 'попытаться', 'хотеть': 'захотеть', 'хватать': 'хватить', 'хотеться': 'захотеться', 'желать': 'пожелать', 'проводить': 'провести',
  'оставаться': 'остаться', 'случаться': 'случиться', 'оставлять': 'оставить', 'кончаться': 'кончиться', 'двигаться': 'двинуться', 'останавливаться': 'остановиться',
  'касаться': 'коснуться', 'удаваться': 'удаться', 'доставать': 'достать', 'дожидаться': 'дождаться', 'обнаруживать': 'обнаружить', 'пригождаться': 'пригодиться',
  'прыгать': 'прыгнуть', 'подниматься': 'подняться', 'спускаться': 'спуститься', 'шагать': 'шагнуть', 'казаться': 'показаться', 'представлять': 'представить',
  'предполагать': 'предположить', 'ошибаться': 'ошибиться', 'планировать': 'запланировать', 'интересоваться': 'заинтересоваться', 'проверять': 'проверить', 'догадываться': 'догадаться',
  'осознавать': 'осознать', 'сравнивать': 'сравнить', 'учитывать': 'учесть', 'придумывать': 'придумать', 'кричать': 'крикнуть', 'требовать': 'потребовать',
  'спорить': 'поспорить', 'предупреждать': 'предупредить', 'обсуждать': 'обсудить', 'упоминать': 'упомянуть', 'разрешать': 'разрешить', 'запрещать': 'запретить',
  'шептать': 'шепнуть', 'перебивать': 'перебить', 'описывать': 'описать', 'убеждать': 'убедить', 'замолкать': 'замолкнуть', 'слышать': 'услышать',
  'чувствовать': 'почувствовать', 'трогать': 'тронуть', 'злиться': 'разозлиться', 'наслаждаться': 'насладиться', 'удивляться': 'удивиться', 'радоваться': 'обрадоваться',
  'ощущать': 'ощутить', 'завидовать': 'позавидовать', 'восхищаться': 'восхититься', 'нюхать': 'понюхать', 'влюбляться': 'влюбиться', 'уметь': 'суметь',
  'менять': 'поменять', 'мешать': 'помешать', 'пользоваться': 'воспользоваться', 'прятаться': 'спрятаться', 'привыкать': 'привыкнуть', 'выносить мусор': 'вынести мусор',
  'успевать': 'успеть', 'шить': 'сшить', 'поливать': 'полить', 'запирать': 'запереть', 'сушить': 'высушить', 'проветривать': 'проветрить',
  'подметать': 'подмести', 'шутить': 'пошутить', 'врать': 'соврать', 'защищать': 'защитить', 'доверять': 'доверить', 'извиняться': 'извиниться',
  'жаловаться': 'пожаловаться', 'прощать': 'простить', 'целовать': 'поцеловать', 'поддерживать': 'поддержать', 'обманывать': 'обмануть', 'ссориться': 'поссориться',
  'соглашаться': 'согласиться', 'навещать': 'навестить', 'делиться': 'поделиться', 'обижаться': 'обидеться', 'прощаться': 'попрощаться', 'мириться': 'помириться',
  'обижать': 'обидеть', 'обнимать': 'обнять', 'хвалить': 'похвалить', 'пить': 'выпить', 'собираться': 'собраться', 'ложиться': 'лечь',
  'просыпаться': 'проснуться', 'одеваться': 'одеться', 'торопиться': 'поторопиться', 'принимать душ': 'принять душ', 'засыпать': 'заснуть', 'чистить зубы': 'почистить зубы',
  'будить': 'разбудить', 'бриться': 'побриться', 'переодеваться': 'переодеться', 'раздеваться': 'раздеться', 'умываться': 'умыться', 'причёсываться': 'причесаться',
  'высыпаться': 'выспаться', 'обуваться': 'обуться', 'перекусывать': 'перекусить', 'зевать': 'зевнуть', 'снимать': 'снять', 'тянуть': 'потянуть',
  'поднимать': 'поднять', 'прятать': 'спрятать', 'толкать': 'толкнуть', 'ломать': 'сломать', 'копать': 'выкопать', 'вешать': 'повесить',
  'связывать': 'связать', 'стучать': 'постучать', 'чинить': 'починить', 'клеить': 'склеить', 'опускать': 'опустить', 'рвать': 'порвать',
  'завязывать': 'завязать', 'вытирать': 'вытереть', 'махать': 'махнуть', 'останавливать': 'остановить', 'сжимать': 'сжать', 'привязывать': 'привязать',
  'ронять': 'уронить', 'спасать': 'спасти', 'тонуть': 'утонуть', 'лечить': 'вылечить', 'стареть': 'постареть', 'выживать': 'выжить',
  'взрослеть': 'повзрослеть', 'потеть': 'вспотеть', 'погибать': 'погибнуть', 'поправляться': 'поправиться', 'слабеть': 'ослабеть', 'выздоравливать': 'выздороветь',
  'худеть': 'похудеть', 'толстеть': 'потолстеть', 'чихать': 'чихнуть', 'краснеть': 'покраснеть', 'стрелять': 'выстрелить', 'бросать': 'бросить',
  'ловить': 'поймать', 'танцевать': 'станцевать', 'выигрывать': 'выиграть', 'проигрывать': 'проиграть', 'забивать': 'забить', 'нырять': 'нырнуть',
  'свистеть': 'свистнуть', 'пасовать': 'отпасовать', 'загорать': 'загореть', 'разминаться': 'размяться', 'отжиматься': 'отжаться', 'тратить': 'потратить',
  'зарабатывать': 'заработать', 'нанимать': 'нанять', 'занимать': 'занять', 'возвращать': 'вернуть', 'доставлять': 'доставить', 'производить': 'произвести',
  'оплачивать': 'оплатить', 'увольнять': 'уволить', 'вкладывать': 'вложить', 'торговаться': 'сторговаться', 'экономить': 'сэкономить', 'одалживать': 'одолжить',
  'копить': 'накопить', 'обменивать': 'обменять', 'страховать': 'застраховать', 'дорожать': 'подорожать', 'дешеветь': 'подешеветь', 'заниматься': 'заняться',
  'сдавать': 'сдать', 'отправлять': 'отправить', 'выполнять': 'выполнить', 'записывать': 'записать', 'выдавать': 'выдать', 'докладывать': 'доложить',
  'подписывать': 'подписать', 'заполнять': 'заполнить', 'исправлять': 'исправить', 'отмечать': 'отметить', 'обучать': 'обучить', 'оценивать': 'оценить',
  'списывать': 'списать', 'подчёркивать': 'подчеркнуть', 'умножать': 'умножить', 'вычитать': 'вычесть', 'регистрироваться': 'зарегистрироваться', 'поручать': 'поручить',
  'конспектировать': 'законспектировать', 'варить': 'сварить', 'кормить': 'накормить', 'подавать': 'подать', 'печь': 'испечь', 'солить': 'посолить',
  'глотать': 'проглотить', 'жарить': 'пожарить', 'наливать': 'налить', 'угощать': 'угостить', 'смешивать': 'смешать', 'размешивать': 'размешать',
  'тушить': 'потушить', 'накрывать на стол': 'накрыть на стол', 'разогревать': 'разогреть', 'заваривать': 'заварить', 'кипятить': 'вскипятить', 'перчить': 'поперчить',
  'месить': 'замесить', 'замораживать': 'заморозить', 'охлаждать': 'охладить', 'намазывать': 'намазать', 'мариновать': 'замариновать', 'взбивать': 'взбить',
  'фаршировать': 'нафаршировать', 'процеживать': 'процедить', 'фотографировать': 'сфотографировать', 'сохранять': 'сохранить', 'выкладывать': 'выложить', 'удалять': 'удалить',
  'копировать': 'скопировать', 'заряжать': 'зарядить', 'нажимать': 'нажать', 'печатать': 'напечатать', 'вводить': 'ввести', 'набирать': 'набрать',
  'устанавливать': 'установить', 'подписываться': 'подписаться', 'заводиться': 'завестись', 'глушить': 'заглушить', 'включаться': 'включиться', 'скачивать': 'скачать',
  'загружать': 'загрузить', 'подключать': 'подключить', 'обновлять': 'обновить', 'перезагружать': 'перезагрузить', 'мигать': 'мигнуть', 'гасить': 'погасить',
  'отключать': 'отключить', 'сканировать': 'отсканировать', 'программировать': 'запрограммировать', 'гореть': 'сгореть', 'таять': 'растаять', 'гнить': 'сгнить',
  'капать': 'капнуть', 'восходить': 'взойти', 'замерзать': 'замёрзнуть', 'вянуть': 'завянуть', 'темнеть': 'стемнеть', 'светать': 'рассвести',
  'теплеть': 'потеплеть', 'холодать': 'похолодать', 'сверкать': 'сверкнуть', 'созревать': 'созреть', 'мокнуть': 'промокнуть', 'зеленеть': 'позеленеть',
  'желтеть': 'пожелтеть', 'сохнуть': 'высохнуть', 'смеркаться': 'смеркнуться', 'оттаивать': 'оттаять', 'отказываться': 'отказаться', 'готовиться': 'подготовиться',
  'голосовать': 'проголосовать', 'сердиться': 'рассердиться',
  // Abgleich mit dem Wortschatz (20.12.): Verben ohne Partner im Werkzeug
  'учить': 'выучить', 'считать': 'посчитать', 'хранить': 'сохранить', 'делить': 'разделить', 'резать': 'разрезать', 'стирать': 'постирать', 'ругать': 'отругать', 'кипеть': 'вскипеть', 'цвести': 'расцвести', 'мёрзнуть': 'замёрзнуть', 'вязать': 'связать', 'тренировать': 'натренировать', 'дуть': 'подуть',
};
function aspectFormation(i, pf) {
  if (ASPECT_FORMATION_MANUELL[i]) return ASPECT_FORMATION_MANUELL[i];
  const ohne = x => x.replace(/(ся|сь)$/, ''), a = ohne(i), q = ohne(pf);
  if (q.endsWith(a) && q.length > a.length) return 'Vorsilbe ' + q.slice(0, q.length - a.length) + '-';
  if (a.replace(/вать$/, 'ть') === q) return 'Suffix -ва- beim unvollendeten Verb';
  if (/ывать$/.test(a) && a.replace(/ывать$/, 'ать') === q) return 'Suffix -ыва- beim unvollendeten Verb';
  if (/ивать$/.test(a) && a.replace(/ивать$/, 'ать') === q) return 'Suffix -ива- beim unvollendeten Verb';
  if (/овывать$/.test(a) && a.replace(/овывать$/, 'овать') === q) return 'Suffix -ыва- beim unvollendeten Verb';
  if (/нуть$/.test(q) && a.slice(0, -3) === q.slice(0, -4)) return 'Suffix -ну- beim vollendeten Verb';
  if (/нуть$/.test(q) && a.slice(0, -4) === q.slice(0, -5)) return 'Suffix -ну- beim vollendeten Verb';
  if (/[ая]ть$/.test(a) && /ить$/.test(q)) {
    const sa = a.slice(0, -3), sq = q.slice(0, -3);
    if (sa === sq) return 'Endung -' + a.slice(-3) + ' → -ить';
    if (sa.slice(0, -1) === sq.slice(0, -1)) return 'Endung -' + a.slice(-3) + ' → -ить (' + sa.slice(-1) + ' → ' + sq.slice(-1) + ')';
  }
  return '';
}
function aspectPairs() {
  if (aspectPairsCache) return aspectPairsCache;
  const out = {};
  Object.keys(aspectData).forEach(k => { const d = aspectData[k]; if (d.pf) out[k] = { pf: d.pf, de: d.de, note: d.note || '', bildung: aspectFormation(k, d.pf) }; });
  WORTART_GROUPS['Verben'].forEach(cat => getAllWordsOfCat(cat).forEach(w => {
    const teile = MERGED_CARDS[w.ru];
    if (!teile || teile.length !== 2 || out[teile[0]] || MOTION_INDET.includes(teile[1])) return;
    out[teile[0]] = { pf: teile[1], de: [].concat(w.de).join(', '), note: '', bildung: aspectFormation(teile[0], teile[1]) };
  }));
  const karte = {}; WORTART_GROUPS['Verben'].forEach(cat => getAllWordsOfCat(cat).forEach(w => { if (!karte[w.ru]) karte[w.ru] = w; }));
  Object.entries(ASPECT_PARTNER_ERGAENZT).forEach(([i, pf]) => {
    if (out[i]) return;
    const w = karte[i], rk = RK_VERBS.find(x => x.v === i);
    const de = w ? [].concat(w.de).join(', ') : rk ? rk.de : '';
    if (de) out[i] = { pf, de, note: '', bildung: aspectFormation(i, pf) };
  });
  return (aspectPairsCache = out);
}
// Zustand: Aspektpaare
const aspectState = {
  hintVisible: false,   // Bildungsweise vor dem Antworten
  dir: 'fwd',
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
};

function toggleAspectHint() { aspectState.hintVisible = !aspectState.hintVisible; saveToolSettings(); restartAspect(); updateGtSettingsSummary(); }
function setAspectMode(mode) {
  aspectState.mode = mode;
  ['practice', 'satz', 'list'].forEach(m => {
    const btn = document.getElementById('aspect-mode-' + m);   // Liste steht seit 3.12. im ⋯-Menü
    if (btn) btn.classList.toggle('active', mode === m);
    document.getElementById('aspect-' + m).style.display = mode === m ? '' : 'none';
  });
  if (mode === 'list') renderAspectList();
  if (mode === 'satz' && !aspectState.sQueue) restartAspectSatz();
}
// Aspekt im Satz (B1, bestätigt 15.11.; zwei Sätze C1): richtigen Aspekt wählen
const ASPECT_SATZ = [
  { ru: 'Не надо ___ ему, я уже позвонил.', de: 'Du musst ihn nicht anrufen, ich habe schon angerufen.', a: 'звонить', b: 'позвонить', correct: 'звонить', why: 'не надо + unvollendet: etwas ist unnötig.' },
  { ru: 'Не забудь ___ маме!', de: 'Vergiss nicht, Mama anzurufen!', a: 'звонить', b: 'позвонить', correct: 'позвонить', why: 'не забудь + vollendet: eine einmalige Handlung soll geschehen.' },
  { ru: 'В библиотеке нельзя громко ___.', de: 'In der Bibliothek darf man nicht laut sprechen.', a: 'говорить', b: 'сказать', correct: 'говорить', why: 'нельзя + unvollendet = verboten.' },
  { ru: '___, пожалуйста, это письмо.', de: 'Lies bitte diesen Brief.', a: 'Читай', b: 'Прочитай', correct: 'Прочитай', why: 'Bitte um eine einmalige Handlung mit Ergebnis: vollendeter Imperativ.' },
  { ru: 'Не ___ дверь, здесь холодно.', de: 'Mach die Tür nicht auf, hier ist es kalt.', a: 'открывай', b: 'открой', correct: 'открывай', why: 'verneinter Imperativ: meist unvollendet.' },
  { ru: 'Я каждый день ___ газету.', de: 'Ich lese jeden Tag die Zeitung.', a: 'читаю', b: 'прочитаю', correct: 'читаю', why: 'каждый день: Wiederholung → unvollendet.' },
  { ru: 'Вчера я ___ всю книгу.', de: 'Gestern habe ich das ganze Buch gelesen.', a: 'читал', b: 'прочитал', correct: 'прочитал', why: 'всю книгу: abgeschlossen mit Ergebnis → vollendet.' },
  { ru: 'Мне нужно ___ ужин до семи.', de: 'Ich muss das Abendessen bis sieben fertig kochen.', a: 'готовить', b: 'приготовить', correct: 'приготовить', why: 'до семи: Ergebnis bis zu einem Zeitpunkt → vollendet.' },
  { ru: 'Он долго ___ письмо.', de: 'Er schrieb lange an dem Brief.', a: 'писал', b: 'написал', correct: 'писал', why: 'долго: Dauer, Verlauf → unvollendet.' },
  { ru: 'Не ___ эту книгу, она скучная.', de: 'Kauf dieses Buch nicht, es ist langweilig.', a: 'покупай', b: 'купи', correct: 'покупай', why: 'Abraten (не + Imperativ): unvollendet.' },
  { ru: 'Обязательно ___ этот фильм!', de: 'Sieh dir diesen Film unbedingt an!', a: 'смотри', b: 'посмотри', correct: 'посмотри', why: 'Empfehlung einer einmaligen Handlung: vollendeter Imperativ.' },
  { ru: 'Каждое утро я ___ в семь часов.', de: 'Jeden Morgen stehe ich um sieben auf.', a: 'встаю', b: 'встану', correct: 'встаю', why: 'каждое утро: Gewohnheit → unvollendet.' },
  { ru: 'Ты ___ «Войну и мир»?', de: 'Hast du „Krieg und Frieden“ gelesen?', a: 'читал', b: 'прочитал', correct: 'читал', lvl: 'C1', why: 'Frage nach der Erfahrung (überhaupt einmal?) → unvollendet.' },
  { ru: 'Вчера ко мне ___ брат, но уже уехал.', de: 'Gestern war mein Bruder da, ist aber schon wieder weg.', a: 'приезжал', b: 'приехал', correct: 'приезжал', lvl: 'C1', why: 'Hin und zurück, das Ergebnis besteht nicht mehr → unvollendet.' },
];
function restartAspectSatz() { startAspectSatzRound(gtRundeSchnitt(shuffleInPlace(ASPECT_SATZ.slice()))); }
function startAspectSatzRound(queue) { aspectState.sQueue = queue; aspectState.sIndex = 0; aspectState.sCorrect = 0; aspectState.sFehler = []; renderAspectSatz(); }
function repeatAspectSatzErrors() { if (aspectState.sFehler.length) startAspectSatzRound(shuffleInPlace(aspectState.sFehler.slice())); }
function renderAspectSatz() {
  gtChoiceReset(ASPECT_SATZ_CHOICE);
  const st = aspectState, qEl = document.getElementById('aspect-s-q'), optEl = document.getElementById('aspect-s-opts');
  document.getElementById('aspect-s-result').textContent = '';
  const fertig = st.sIndex >= st.sQueue.length;
  gtSetDone('aspect-satz', fertig);
  if (fertig) {
    qEl.innerHTML = gtRoundEndHtml(st.sCorrect, st.sQueue.length, st.sFehler.map(x => ({ satz: '<span lang="ru">' + htmlEsc(x.ru).replace('___', '<b>' + htmlEsc(x.correct) + '</b>') + '</span>' })), 'aspect-s', 'repeatAspectSatzErrors()', 'restartAspectSatz()');
    optEl.innerHTML = ''; document.getElementById('aspect-s-score').textContent = '';
    return;
  }
  const it = st.sQueue[st.sIndex];
  qEl.innerHTML = '<span class="case-sentence" lang="ru">' + htmlEsc(it.ru) + '</span>' + htmlEsc(it.de) + (it.lvl ? ' ' + lvlBadge(it.lvl) : '');
  optEl.innerHTML = [it.a, it.b].map((f, i) => `<button class="case-opt" type="button" data-k="${f}" lang="ru" aria-keyshortcuts="${i + 1}" onclick="gtChoose(ASPECT_SATZ_CHOICE, '${f}')">${f}<span class="aspect-s-art">${i ? 'vollendet' : 'unvollendet'}</span><kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">${i + 1}</kbd></button>`).join('');
  document.getElementById('aspect-s-score').textContent = (st.sIndex + 1) + ' / ' + st.sQueue.length + ' · ' + st.sCorrect + ' richtig';
}
function speakAspectSatz() {
  const it = aspectState.sQueue && aspectState.sQueue[aspectState.sIndex]; if (!it) return;
  speak(it.ru.replace('___', ASPECT_SATZ_CHOICE.answered ? it.correct : '…'));
}
const ASPECT_SATZ_CHOICE = {
  panel: 'overlay-aspect', opts: 'aspect-s-opts', result: 'aspect-s-result',
  active: () => aspectState.mode === 'satz',
  item: () => aspectState.sQueue[aspectState.sIndex], right: it => it.correct,
  srs: it => ['aspect:satz', it.ru],
  text: (it, ok) => (ok ? 'Richtig — ' : ok === false ? 'Falsch — ' : '') + it.correct + ': ' + it.why,
  onAnswer: (it, ok) => { if (ok) aspectState.sCorrect++; document.getElementById('aspect-s-score').textContent = (aspectState.sIndex + 1) + ' / ' + aspectState.sQueue.length + ' · ' + aspectState.sCorrect + ' richtig'; },
  advance: () => { aspectState.sIndex++; renderAspectSatz(); },
  fehler: it => aspectState.sFehler.push(it),
  unfehler: it => gtDropFehler(aspectState.sFehler, it),
};
GT_CHOICES.push(ASPECT_SATZ_CHOICE);
// Tasten 1/2 im Modus „Im Satz“
function keyAspectChoice(e) {
  if ((e.key !== '1' && e.key !== '2') || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open') || aspectState.mode !== 'satz' || ASPECT_SATZ_CHOICE.answered) return false;
  const view = document.getElementById('aspect-satz');
  if (!view || !view.getClientRects().length || view.classList.contains('gt-done')) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  const it = ASPECT_SATZ_CHOICE.item(); if (!it) return false;
  e.preventDefault(); gtChoose(ASPECT_SATZ_CHOICE, e.key === '1' ? it.a : it.b);
  return true;
}
function renderAspectList() {
  const tbody = document.getElementById('aspect-list-body');
  tbody.innerHTML = '';
  const P = aspectPairs();
  Object.keys(P)
    .sort((a, b) => a.localeCompare(b, 'ru'))
    .forEach(ipf => {
      const d = P[ipf];
      const tr = document.createElement('tr');
      tr.innerHTML = '<td class="td-ru" lang="ru">' + ipf + '</td><td class="td-ru" lang="ru">' + d.pf + '</td><td class="td-de">' + d.de + '</td><td class="td-de aspect-bildung">' + (d.bildung || '') + '</td>';
      tbody.appendChild(tr);
    });
}
function toggleAspectInfo() {
  const p = document.getElementById('aspect-info-panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
}
function setAspectDir(dir) {
  aspectState.dir = dir;
  saveToolSettings();
  document.getElementById('aspect-dir-btn-fwd').classList.toggle('active', dir === 'fwd');
  document.getElementById('aspect-dir-btn-back').classList.toggle('active', dir === 'back');
  restartAspect();
}
function openAspect() {
  aspectState.done = 0; aspectState.correct = 0;
  restartAspect();
  showGrammarPanel('aspect');
}
function restartAspect() {
  const P = aspectPairs();
  const z = gtRundeZwang('aspect');
  const ipf = z && P[z.ipf] ? z.ipf : progressNext('aspect:' + aspectState.dir, Object.keys(P), aspectState.current ? aspectState.current.ipf : null);
  const d = P[ipf];
  // fwd: gegeben ipf, gesucht pf. back: gegeben pf, gesucht ipf.
  const given = aspectState.dir === 'fwd' ? ipf : d.pf;
  const answer = aspectState.dir === 'fwd' ? d.pf : ipf;
  const givenLabel = aspectState.dir === 'fwd' ? 'unvollendet' : 'vollendet';
  const wantLabel = aspectState.dir === 'fwd' ? 'vollendet' : 'unvollendet';
  aspectState.current = { ipf, given, answer, de: d.de, note: d.note || '', bildung: d.bildung || '' };
  aspectState.answered = false; aspectState.lastCorrect = false; aspectState.lastInput = '';
  const input = document.getElementById('aspect-input');
  input.value = ''; input.className = 'conj-input'; input.disabled = false;
  clearPartialFeedback(input);
  document.getElementById('aspect-q').innerHTML =
    '<span class="case-prep" lang="ru">' + given + '</span>' + d.de +
    '<span class="cf-form-chip">' + givenLabel + ' → ' + wantLabel + '</span>' +
    (aspectState.hintVisible && d.bildung ? '<span class="case-hint" id="aspect-hint">Bildung: ' + d.bildung + '</span>' : '');
  input.placeholder = wantLabel + 'er Partner (Infinitiv)…';
  setGtToggle(document.getElementById('aspect-hint-toggle'), !!aspectState.hintVisible);
  document.getElementById('aspect-result').textContent = '';
  document.getElementById('aspect-note').style.display = 'none';
  document.getElementById('aspect-score').textContent =
    aspectState.done ? aspectState.correct + ' von ' + aspectState.done + ' richtig' : '';
  gtRundeAnzeige('aspect');
}
// Tipp bei falscher Antwort (3.12.): vorgegebenes Verb abgeschrieben oder ein Verb des anderen Aspekts eingegeben
function aspectTipp(val, t) {
  const v = normalizeYo(String(val || '').trim().toLowerCase()); if (!v) return '';
  const willPf = aspectState.dir === 'fwd', gesucht = willPf ? 'vollendete' : 'unvollendete';
  if (v === normalizeYo(t.given.toLowerCase())) return 'Das ist das vorgegebene Verb – gesucht ist sein ' + gesucht + 'r Partner.';
  const P = aspectPairs(), ipf = new Set(Object.keys(P).map(normalizeYo)), pf = new Set(Object.values(P).map(d => normalizeYo(d.pf)));
  if (willPf && ipf.has(v) && !pf.has(v)) return v + ' ist unvollendet – gesucht ist ein vollendetes Verb (meist mit Vorsilbe oder anderem Suffix).';
  if (!willPf && pf.has(v) && !ipf.has(v)) return v + ' ist vollendet – gesucht ist ein unvollendetes Verb (oft -ыва-/-ива- oder ohne Vorsilbe).';
  return '';
}
const ASPECT_DRILL = {
  p: 'aspect', st: aspectState, task: () => aspectState.current,
  srs: () => 'aspect:' + aspectState.dir, id: t => t.ipf,
  restart: () => restartAspect(), weiter: 'das nächste Paar',
  extra: (t, ok) => { const x = ok === false ? aspectTipp(document.getElementById('aspect-input').value, t) : ''; return x ? '<span class="case-tipp">' + htmlEsc(x) + '</span>' : ''; },
  runde: gtRundeRegistrieren('aspect', { anzahl: () => gtOffenAnzahl('aspect:' + aspectState.dir, Object.keys(aspectPairs())), restart: () => restartAspect(), panel: 'aspect-practice', q: 'aspect-q', score: 'aspect-score',
    zeile: t => gtRundeZeile('<span lang="ru">' + htmlEsc(t.given) + '</span>', t.answer) }) && 'aspect',
  after: t => {
    // Bildungsart (8.11.) und erläuternde Notiz – erst nach der Antwort
    const noteEl = document.getElementById('aspect-note');
    const text = [t.bildung ? 'Bildung: ' + t.bildung + '.' : '', t.note].filter(Boolean).join(' ');
    if (text) { noteEl.textContent = text; noteEl.style.display = 'block'; }
    else noteEl.style.display = 'none';
  },
};
function checkAspect() { gtCheck(ASPECT_DRILL); }
function revealAspect() { gtReveal(ASPECT_DRILL); }
function nextAspect() { gtNext(ASPECT_DRILL); }

function openConjugate() {
  // Weitere Einstellungen beim Öffnen zugeklappt (3.12.)
  const weitere = document.getElementById('conj-weitere'); if (weitere) weitere.open = false;
  rebuildConjVerbSelect();
  conjState.tense = conjState.mixed ? conjMixedTense(document.getElementById('conj-verb-select').value) : 'nonpast';
  conjState.aspect = 'ipf';
  document.getElementById('conj-aspect-btn-ipf').classList.add('active');
  document.getElementById('conj-aspect-btn-pf').classList.remove('active');
  updateConjTenseButtons();
  updateConjInfoSections();
  renderConjugationTable();
  showGrammarPanel('conjugate');
}

function setConjTense(tense, gemischt) {
  conjState.tense = tense;
  if (!gemischt && conjState.mixed) { conjState.mixed = false; conjState.zeiten = ''; saveToolSettings(); }
  updateConjTenseButtons();
  updateConjInfoSections();
  renderConjugationTable();
}
function updateConjTenseButtons() {
  const liste = conjState.mixed ? conjZeitenListe() : [conjState.tense];
  ['nonpast', 'past', 'future', 'imperative'].forEach(t =>
    document.getElementById('conj-tense-btn-' + t).classList.toggle('active', liste.includes(t)));
  document.getElementById('conj-tense-btn-mixed').classList.toggle('active', !!conjState.mixed && !conjState.zeiten);
}
// Mehrfachauswahl (19.11.): Klick auf eine Zeit wählt sie dazu oder ab; ab zwei Zeiten wird gemischt,
// mit einer Zeit steht wieder die feste Tabelle. „Gemischt“ = Präsens, Vergangenheit, Imperativ.
const CONJ_ZEITEN = ['nonpast', 'past', 'future', 'imperative'];
const CONJ_ZEIT_KEY = { nonpast: 'conj', past: 'conj:past', future: 'conj:future', imperative: 'conj:imperative' };
function conjZeitenListe() { return conjState.zeiten ? conjState.zeiten.split(',') : CONJ_MIX_TENSES.map(x => x[0]); }
function conjZeitKlick(t) {
  const alt = conjState.mixed ? conjZeitenListe() : [conjState.tense];
  let neu = alt.includes(t) ? alt.filter(x => x !== t) : alt.concat(t);
  if (!neu.length) neu = [t];
  neu = CONJ_ZEITEN.filter(x => neu.includes(x));
  if (neu.length === 1) { setConjTense(neu[0]); return; }
  const standard = CONJ_MIX_TENSES.map(x => x[0]).join(',');
  conjState.zeiten = neu.join(',') === standard ? '' : neu.join(',');
  conjState.mixed = true; saveToolSettings();
  setConjTense(conjMixedTense(document.getElementById('conj-verb-select').value), true);
}
// Gemischt (7.11.): jedes Verb in einer zufälligen Zeit, bevorzugt einer, die bei diesem Verb noch offen ist
function conjMixedTense(inf) {
  const all = loadGrammarSrs();
  let liste = conjZeitenListe();
  if (conjState.aspect === 'pf' && liste.length > 1) liste = liste.filter(t => t !== 'future');   // vollendete Verben haben kein буду-Futur
  if (liste.some(t => !conjZeitDa(inf, t)) && liste.filter(t => conjZeitDa(inf, t)).length) liste = liste.filter(t => conjZeitDa(inf, t));   // мочь: kein Imperativ
  const offen = liste.filter(t => !srsDone((all[CONJ_ZEIT_KEY[t]] || {})[inf]));
  const wahl = offen.length ? offen : liste;
  return wahl[Math.floor(Math.random() * wahl.length)];
}
function setConjMixed() {
  conjState.mixed = true; conjState.zeiten = ''; saveToolSettings();
  setConjTense(conjMixedTense(document.getElementById('conj-verb-select').value), true);
}

function renderConjugationTable() {
  gtTableReset('#conj-grid');
  const inf = document.getElementById('conj-verb-select').value || Object.keys(conjugationData)[0];
  refreshFormPicker('conj');
  gtZaehltMarke('overlay-conjugate', conjSrsKey(), conjId(inf));
  const grid = document.getElementById('conj-grid');
  const noteEl = document.getElementById('conj-note');
  // Verb ohne hinterlegte Tabelle: lieber ehrlich leer lassen als Formen raten.
  if (!conjugationData[inf]) {
    const entry = findVocabEntry(inf);
    document.getElementById('conj-de-hint').innerHTML = '<b lang="ru">' + inf + '</b>' + (entry ? ' — ' + entry.de[0] : '');
    noteEl.textContent = 'Für dieses Verb ist noch keine Konjugationstabelle hinterlegt.';
    noteEl.style.display = grammarNotesVisible ? 'block' : 'none';
    grid.innerHTML = '';
    document.getElementById('conj-result').textContent = '';
    return;
  }
  updateConjAspectButtons(inf);
  if (conjState.aspect !== 'pf' && !conjZeitDa(inf, conjState.tense)) {
    document.getElementById('conj-de-hint').innerHTML = '<b lang="ru">' + inf + '</b> — ' + conjugationData[inf].de;
    noteEl.textContent = inf + ' hat keinen gebräuchlichen Imperativ (моги/могите sind veraltet).';
    noteEl.style.display = 'block';
    grid.innerHTML = '';
    document.getElementById('conj-result').textContent = '';
    return;
  }
  const data = getActiveConjData(inf);
  const pf = aspectData[inf];
  const shownInf = data.displayInf || inf;
  // Muster (7.11.): Konjugationsklasse als kleines Abzeichen, nur fürs unvollendete Präsens/Imperativ
  const klasse = conjState.classHint && conjState.aspect !== 'pf' && conjState.tense !== 'past' && conjState.tense !== 'future'
    ? VERB_CLASS_INFO[verbClassKey(inf)] : null;
  const zeitName = { nonpast: data.nonPastLabel, past: 'Vergangenheit', future: 'Futur', imperative: 'Imperativ' }[conjState.tense];
  document.getElementById('conj-de-hint').innerHTML = '<b lang="ru">' + shownInf + '</b> — ' + data.de +
    (conjState.mixed ? ' <span class="conj-class-chip conj-mixed-chip">→ ' + zeitName + '</span>' : '') +
    (klasse ? ' <span class="conj-class-chip" title="' + klasse.label + '">' + klasse.kurz + '</span>' : '') +
    '<span class="conj-dots" id="conj-dots"></span>' +
    (pf ? ' &nbsp;<span style="opacity:0.7">(Aspektpaar ' + inf + ' / ' + pf.pf + ')</span>' : '');
  setGtToggle(document.getElementById('conj-class-toggle'), conjState.classHint);
  setGtToggle(document.getElementById('conj-endings-toggle'), conjState.endings);
  document.getElementById('conj-tense-btn-nonpast').textContent = data.nonPastLabel;
  const note = conjState.tense === 'nonpast' ? data.nonPastNote
    : conjState.tense === 'imperative' ? data.imperativeNote
    : conjState.tense === 'future' ? data.futureNote   // мочь: Zukunft nur vollendet (22.12.)
    : null;
  if (note) {
    noteEl.textContent = note;
    noteEl.style.display = grammarNotesVisible ? 'block' : 'none';
  } else {
    noteEl.style.display = 'none';
  }
  const forms = (conjState.tense === 'nonpast' ? data.nonPast
    : conjState.tense === 'past' ? data.past
    : conjState.tense === 'imperative' ? data.imperative
    : data.future) || data.nonPast;
  // Nur Endungen (7.11.): gemeinsamer Anfang aller Formen ist vorgegeben (стро|ю, стро|ишь …);
  // jede Zeile behält mindestens einen Buchstaben zum Eintippen. Nicht beim буду-Futur.
  const stamm = conjState.endings && conjState.tense !== 'future' ? conjStem(Object.values(forms)) : '';
  grid.innerHTML = Object.keys(forms).map((pronoun, i) => `
    <div class="conj-row">
      <span class="conj-pronoun">${pronoun}</span>
      ${stamm ? `<span class="conj-stem-wrap"><span class="conj-stem" lang="ru" aria-hidden="true">${stamm}</span>` : ''}<input type="text" class="conj-input" id="conj-input-${i}" data-answer="${forms[pronoun]}"${stamm ? ` data-stem="${stamm}"` : ''} aria-label="${pronoun}${stamm ? ', Endung nach ' + stamm : ''}" autocomplete="off" onkeydown="gtTableEnter(event, checkConjugationTable)">${stamm ? '</span>' : ''}
      <button class="conj-reveal-one-btn" onclick="revealConjugationRow(${i})" title="Nur diese Form anzeigen" aria-label="Nur diese Form anzeigen"><i class="ti ti-eye"></i></button>
    </div>`).join('');
  document.getElementById('conj-result').textContent = '';
  document.getElementById('conj-after').innerHTML = '';
  conjState.allCorrect = false; conjState.attempted = false;
  updateConjScore();
}
// Nach dem Lösen (7.11.): Beispielsatz aus den Vokabeln und „Tabelle anhören“
function showConjAfter() {
  const inf = document.getElementById('conj-verb-select').value, w = findVocabEntry(inf);
  const satz = w ? getWordSentence(w) : null;
  document.getElementById('conj-after').innerHTML =
    '<button class="tool-btn" type="button" onclick="speakConjTable()"><i class="ti ti-volume"></i> Tabelle anhören</button>' +
    (satz ? '<div class="conj-example"><span lang="ru">' + satz.ru + '</span><span class="conj-example-de">' + satz.de + '</span></div>' : '');
}
function speakConjTable() {
  const rows = [...document.querySelectorAll('#conj-grid .conj-row')].map(r => {
    const i = r.querySelector('input'); return r.querySelector('.conj-pronoun').textContent.replace(/ \/ .*/, '') + ' ' + i.dataset.answer.split(/\s*[\/|]\s*/)[0];
  });
  speak(rows.join('. ') + '.', Math.min(speakRate, 0.9));
}

// gemeinsamer Anfang der Formen (erste Variante), höchstens bis einen Buchstaben vor der kürzesten Form
function conjStem(forms) {
  const fs = forms.map(f => String(f).split(/\s*[\/|]\s*/)[0].trim()).filter(Boolean);
  if (!fs.length || fs.some(f => /\s/.test(f))) return '';
  let p = fs[0];
  fs.forEach(f => { while (p && !f.startsWith(p)) p = p.slice(0, -1); });
  const max = Math.min(...fs.map(f => f.length)) - 1;
  return p.slice(0, Math.max(0, max));
}
function toggleConjClassHint() { conjState.classHint = !conjState.classHint; saveToolSettings(); renderConjugationTable(); updateGtSettingsSummary(); }
function toggleConjEndings() { conjState.endings = !conjState.endings; saveToolSettings(); renderConjugationTable(); updateGtSettingsSummary(); }
function checkConjugationTable() {
  if (conjState.allCorrect) { nextConjugationVerb(); return; }
  if (gtTablePre('#conj-grid', nextConjugationVerb)) return;
  const res = checkGridInputs('#conj-grid', 'conj-result', false);
  if (!res) return;
  gtTablePost('#conj-grid');
  const filled = [...document.querySelectorAll('#conj-grid .conj-input')].filter(i => i.value.trim()).length;
  if (res.correct === res.total && filled === res.total) {
    conjState.allCorrect = true;
    const hilfe = gtTableHelped('#conj-grid');
    if (!hilfe) {
      conjState.done++; conjState.correct++;
      progressMark(conjSrsKey(), conjId(), true);
    } else { conjState.attempted = true; progressSeen(conjSrsKey(), conjId()); }
    document.getElementById('conj-result').textContent =
      res.correct + ' / ' + res.total + ' richtig' + (hilfe ? GT_HELP_NOTE : '') + ' — nochmal „Prüfen“ für das nächste Verb';
    showConjAfter();
  } else {
    // erste vollständige, aber fehlerhafte Prüfung als Versuch zählen
    if (!conjState.attempted && filled === res.total) { conjState.attempted = true; conjState.done++; progressMark(conjSrsKey(), conjId(), false); }
    conjState.allCorrect = false;
  }
  updateConjScore();
}
// Stand je Zeit beim Verb (7.11.): Präsens, Vergangenheit, Imperativ – gefüllt = erledigt
function updateConjDots() {
  const el = document.getElementById('conj-dots'); if (!el) return;
  const inf = conjId(), all = loadGrammarSrs(), zeiten = CONJ_MIX_TENSES.filter(([t]) => conjZeitDa(inf, t));
  el.innerHTML = zeiten.map(([t, key, name]) => {
    const fertig = srsDone((all[key] || {})[inf]);
    return '<span class="conj-dot' + (fertig ? ' fertig' : '') + (!conjState.mixed && conjState.tense === t || conjState.mixed && conjState.tense === t ? ' jetzt' : '') + '" title="' + name + ': ' + (fertig ? 'erledigt' : 'offen') + '"></span>';
  }).join('');
  const n = zeiten.filter(([, key]) => srsDone((all[key] || {})[inf])).length;
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', n + ' von ' + zeiten.length + ' Zeiten erledigt');
  el.title = zeiten.map(([, key, name]) => name + (srsDone((all[key] || {})[inf]) ? ' ✓' : ' –')).join(' · ');
}
function updateConjScore() {
  updateConjDots();
  const el = document.getElementById('conj-score');
  if (el) el.textContent = 'In dieser Sitzung: ' + (conjState.done ? conjState.correct + ' von ' + conjState.done + ' Tabellen richtig' : 'noch keine Tabelle geprüft');
}
// Nächsten Tabelleneintrag wählen: bevorzugt ungesehene bzw. fällige (SRS),
// sonst der Reihe nach. Gleiche Logik für Adjektive, Substantive, Pronomen.
// Das nächste Wort folgt der Reihenfolge der Liste — also dem Sortierschalter
// des jeweiligen Werkzeugs — und nicht mehr einer Zufallswahl aus dem Lernstand.
// Lernstand je Form (5.11.): jede Zeit, Singular/Plural und jedes Geschlecht eines Pronomens zählt
// eigens. Die Grundform behält den alten Schlüssel (bisheriger Lernstand gilt für Präsens, Singular, m).
function conjSrsKey() { return conjState.tense === 'nonpast' ? 'conj' : 'conj:' + conjState.tense; }
// vollendete Tabelle (прочитать): eigener Eintrag unter dem vollendeten Infinitiv (12.11.), nicht mehr der des unvollendeten Verbs
function conjPfVerben() { return Object.keys(conjugationData).filter(v => aspectData[v] && aspectData[v].pf && aspectData[v].nonPast && !conjugationData[aspectData[v].pf]); }
function conjId(inf) { const v = inf || document.getElementById('conj-verb-select').value, pf = aspectData[v]; return conjState.aspect === 'pf' && pf && pf.pf && pf.nonPast && !conjugationData[pf.pf] ? pf.pf : v; }
const DECL_SRS_KEYS = ['decl', 'decl:fem', 'decl:neut', 'decl:plural'];   // je Geschlecht (12.11.); m behält den alten Schlüssel
function declSrsKey() { return declState.gender === 'masc' || declState.gender === 'all' ? 'decl' : 'decl:' + declState.gender; }
function nounSrsKey() { return nounState.number === 'pl' ? 'noun:pl' : 'noun'; }   // bei „Beide“ nach dem Singular sortieren
function pronounSrsKey(p) { const e = pronounEntry(p); return !e || e.kind !== 'gender' || pronounGender === 'masc' ? 'pronoun' : 'pronoun:' + pronounGender; }
// Futur (буду + Infinitiv) ist bei allen Verben gleich gebaut: übbar, zählt aber nicht im Lernstand (7.11.)
const CONJ_SRS_KEYS = ['conj', 'conj:past', 'conj:imperative'];
const CONJ_MIX_TENSES = [['nonpast', 'conj', 'Präsens'], ['past', 'conj:past', 'Vergangenheit'], ['imperative', 'conj:imperative', 'Imperativ']];
const PRONOUN_SRS_KEYS = ['pronoun', 'pronoun:fem', 'pronoun:neut', 'pronoun:plural'];
// мочь hat keinen gebräuchlichen Imperativ (22.12.): diese Zeit fehlt bei Verben ohne imperative
function conjZeitDa(inf, t) { return t !== 'imperative' || !conjugationData[inf] || !!conjugationData[inf].imperative; }
function conjTotal() {
  return Object.keys(conjugationData).reduce((n, v) => n + CONJ_MIX_TENSES.filter(([t]) => conjZeitDa(v, t)).length, 0) + conjPfVerben().length * CONJ_SRS_KEYS.length;
}
function nounTotal() { return Object.keys(nounDeclensionData).reduce((n, k) => n + nounHas(k, 'sg') + nounHas(k, 'pl'), 0); }
function pronounTotal() { return PRONOUN_GROUPS.reduce((n, g) => n + g[1]().reduce((m, p) => m + ((pronounEntry(p) || {}).kind === 'gender' ? 4 : 1), 0), 0); }
function nextGrammarTableItem(selectId, render, toolKey) {
  const sel = document.getElementById(selectId);
  if (!sel) return;
  const opts = [...sel.options].map(o => o.value).filter(Boolean);
  if (!opts.length) return;
  const i = opts.indexOf(sel.value);
  sel.value = opts[(i + 1) % opts.length];
  saveToolSettings();
  render();
}
function nextDeclensionAdj() { nextGrammarTableItem('decl-adj-select', renderDeclensionTable, 'decl'); }
function nextNounItem() { nextGrammarTableItem('noun-select', renderNounTable, 'noun'); }
function nextPronounItem() { nextGrammarTableItem('pronoun-select', renderPronounTable, 'pronoun'); }

// Das nächste Verb folgt der Reihenfolge des Sortierschalters: so steht nach
// dem Prüfen wirklich das nächste Verb derselben Klasse an und nicht ein
// zufälliges aus dem Lernstand.
function nextConjugationVerb() {
  const sel = document.getElementById('conj-verb-select');
  if (!conjState.allCorrect && !conjState.attempted) progressSeen(conjSrsKey(), conjId(sel.value));
  const opts = [...sel.options].map(o => o.value);
  if (!opts.length) return;
  const i = opts.indexOf(sel.value);
  // Übung überspringen (von Hand bleibt jedes Verb wählbar): solange zählende Verben dieser Zeit offen sind, alle Übungsverben (4.12.),
  // sonst die Übung sicherer Muster
  let j = 1;
  if (!conjState.mixed && conjState.aspect !== 'pf') {
    const k = conjSrsKey(), map = loadGrammarSrs()[k] || {}, id = v => conjId(v);
    const offen = opts.some(v => conjZeitDa(v, conjState.tense) && gtZaehlt(k, id(v)) && !srsDone(map[id(v)]));
    const weg = v => !conjZeitDa(v, conjState.tense) || (offen ? !gtZaehlt(k, id(v)) : musterGesperrt(k, id(v)));
    while (j < opts.length && weg(opts[(i + j) % opts.length])) j++;
  }
  sel.value = opts[(i + j) % opts.length];
  saveToolSettings();
  if (conjState.mixed) { setConjTense(conjMixedTense(sel.value), true); return; }
  renderConjugationTable();
}

// ── Auswahlliste der Formtabellen ───────────────────────────────
// Verben, Adjektive, Substantive und Pronomen teilen sich ein Fenster: eine
// Tabelle mit Suche, Sortierung, Klasse und Lernstand. Das alte Auswahlfeld
// bleibt unsichtbar bestehen und hält weiterhin die aktuelle Auswahl.
const FORM_PICKERS = {
  conj: {
    titel: 'Verb wählen', kurz: 'Verb', icon: 'ti-table', selectId: 'conj-verb-select', btnId: 'conj-verb-btn',
    get srsKey() { return conjSrsKey(); }, suchtext: 'Verb oder Übersetzung suchen…',
    spalten: ['Verb', 'Deutsch', 'Klasse', 'Vollendet'],
    liste: () => getSortedConjVerbs(),
    de: inf => (conjugationData[inf] || {}).de || '',
    zellen: inf => [VERB_CLASS_INFO[verbClassKey(inf)].kurz, (aspectData[inf] || {}).pf || '–'],
    gruppiert: () => conjState.sortMode === 'rules',
    gruppe: inf => VERB_CLASS_INFO[verbClassKey(inf)].label,
    sortLabel: () => CONJ_SORT_LABELS[conjState.sortMode],
    sortIcon: () => CONJ_SORT_ICONS[conjState.sortMode],
    sort: () => cycleConjSortMode(),
    umfangLabel: () => conjState.scope === 'all'
      ? Object.keys(conjugationData).length + ' / ' + getAllVocabVerbs().length + ' erfasst' : 'Mit Tabelle',
    umfang: () => toggleConjScope(),
    render: () => renderConjugationTable(),
  },
  decl: {
    titel: 'Adjektiv wählen', kurz: 'Adjektiv', icon: 'ti-abc', selectId: 'decl-adj-select', btnId: 'decl-adj-btn',
    get srsKey() { return declSrsKey(); }, suchtext: 'Adjektiv oder Übersetzung suchen…',
    spalten: ['Adjektiv', 'Deutsch', 'Typ'],
    liste: () => getSortedDeclAdjectives(),
    de: adj => (declensionData[adj] || {}).de || '',
    zellen: adj => [(declensionData[adj] || {}).typeLabel || ''],
    gruppiert: () => declState.sortMode === 'type',
    gruppe: adj => DECL_TYPE_LABELS[declAdjType(adj)],
    sortLabel: () => DECL_SORT_LABELS[declState.sortMode],
    sortIcon: () => DECL_SORT_ICONS[declState.sortMode],
    sort: () => cycleDeclSortMode(),
    render: () => renderDeclensionTable(),
  },
  noun: {
    titel: 'Substantiv wählen', kurz: 'Substantiv', icon: 'ti-box', selectId: 'noun-select', btnId: 'noun-pick-btn',
    get srsKey() { return nounSrsKey(); }, suchtext: 'Substantiv oder Übersetzung suchen…',
    spalten: ['Substantiv', 'Deutsch', 'Klasse'],
    liste: () => getSortedNouns(),
    de: n => (nounDeclensionData[n] || {}).de || '',
    zellen: n => [(nounDeclensionData[n] || {}).typeLabel || ''],
    gruppiert: () => nounState.sortMode === 'class',
    gruppe: n => nounGroupLabel(n),
    sortLabel: () => NOUN_SORT_LABELS[nounState.sortMode],
    sortIcon: () => NOUN_SORT_ICONS[nounState.sortMode],
    sort: () => cycleNounSortMode(),
    render: () => renderNounTable(),
  },
  pronoun: {
    titel: 'Pronomen wählen', kurz: 'Pronomen', icon: 'ti-user', selectId: 'pronoun-select', btnId: 'pronoun-pick-btn',
    srsKey: 'pronoun', srsKeyFor: p => pronounSrsKey(p), suchtext: 'Pronomen oder Übersetzung suchen…',
    spalten: ['Pronomen', 'Deutsch'],
    liste: () => PRONOUN_GROUPS.flatMap(g => g[1]()),
    de: p => ((pronounEntry(p) || {}).d || {}).de || '',
    zellen: () => [],
    gruppiert: () => true,
    gruppe: p => (PRONOUN_GROUPS.find(g => g[1]().includes(p)) || ['Pronomen'])[0],
    render: () => renderPronounTable(),
  },
};
const DECL_TYPE_LABELS = { 1: 'Hart', 2: 'Endbetont (-ой)', 3: 'Spelling-Regel (ж/ш/щ/ч/г/к/х)', 4: 'Weich (-ний)' };
// Zwischenüberschrift der Substantivliste: Klasse oder Sonderfall
function nounGroupLabel(ru) {
  if (isIrregularNoun(ru)) return 'Sonderfälle';
  const label = (nounDeclensionData[ru] || {}).typeLabel || '';
  const m = label.match(/([123])\. Klasse/);
  return m ? m[1] + '. Klasse' : 'Weitere';
}

let formPickerTool = 'conj';

// Beschriftung des Auswahlknopfs eines Werkzeugs nachziehen
function updatePickerButton(tool) {
  const cfg = FORM_PICKERS[tool];
  if (!cfg || !cfg.btnId) return;
  const btn = document.getElementById(cfg.btnId);
  const sel = document.getElementById(cfg.selectId);
  if (!btn || !sel) return;
  const wert = sel.value;
  const label = btn.querySelector('span');
  if (label) {
    label.textContent = wert ? cfg.kurz + ': ' : cfg.titel;
    if (wert) { const ru = document.createElement('span'); ru.lang = 'ru'; ru.textContent = wert; label.appendChild(ru); }
  }
  btn.title = wert ? wert + ' — Liste öffnen' : cfg.titel;
}

function openFormPicker(tool) {
  formPickerTool = tool;
  const cfg = FORM_PICKERS[tool];
  const such = document.getElementById('formpicker-search');
  if (such) { such.value = ''; such.placeholder = cfg.suchtext; }
  document.getElementById('formpicker-title').textContent = cfg.titel;
  document.getElementById('formpicker-icon').className = 'ti ' + cfg.icon;
  renderFormPicker();
  document.getElementById('overlay-formpicker').classList.add('open');
}

function renderFormPicker() {
  const cfg = FORM_PICKERS[formPickerTool];
  if (!cfg) return;
  const kopf = document.getElementById('formpicker-head');
  const tbody = document.getElementById('formpicker-body');
  if (!kopf || !tbody) return;
  kopf.innerHTML = [...cfg.spalten, 'Stand'].map(t => '<th>' + t + '</th>').join('');
  const spaltenZahl = cfg.spalten.length + 1;
  const sortBtn = document.getElementById('formpicker-sort-btn');
  if (sortBtn) {
    sortBtn.style.display = cfg.sort ? '' : 'none';
    if (cfg.sort) {
      sortBtn.querySelector('i').className = 'ti ' + cfg.sortIcon();
      sortBtn.querySelector('span').textContent = cfg.sortLabel();
    }
  }
  const scopeBtn = document.getElementById('formpicker-scope-btn');
  if (scopeBtn) {
    scopeBtn.style.display = cfg.umfang ? '' : 'none';
    if (cfg.umfang) scopeBtn.querySelector('span').textContent = cfg.umfangLabel();
  }
  const such = document.getElementById('formpicker-search');
  const frage = such ? such.value.trim().toLowerCase() : '';
  const aktuell = document.getElementById(cfg.selectId).value;
  const srsAlle = loadGrammarSrs() || {}, srs = srsAlle[cfg.srsKey] || {};
  let liste = cfg.liste();
  if (frage) {
    liste = liste.filter(id => id.toLowerCase().includes(frage)
      || String(cfg.de(id)).toLowerCase().includes(frage));
  }
  tbody.innerHTML = '';
  const leer = document.getElementById('formpicker-empty');
  if (leer) leer.style.display = liste.length ? 'none' : 'block';
  const mitUeberschrift = cfg.gruppiert() && !frage;
  let letzte = null;
  liste.forEach(id => {
    if (mitUeberschrift) {
      const g = cfg.gruppe(id);
      if (g !== letzte) {
        letzte = g;
        const tr = document.createElement('tr');
        tr.className = 'verb-class-row';
        tr.innerHTML = '<td colspan="' + spaltenZahl + '">' + g + '</td>';
        tbody.appendChild(tr);
      }
    }
    const st = cfg.srsKeyFor ? (srsAlle[cfg.srsKeyFor(id)] || {})[id] : srs[id];
    let pill;
    if (!st) pill = '<span class="score-pill unseen">–</span>';
    else if (srsDone(st)) pill = '<span class="score-pill good"><i class="ti ti-check" style="font-size:10px"></i>erledigt</span>';
    else pill = '<span class="score-pill bad">offen</span>';
    const tr = document.createElement('tr');
    if (id === aktuell) tr.className = 'verb-row-active';
    tr.title = 'Dieses Wort üben';
    tr.tabIndex = 0;
    tr.onclick = () => chooseFormPickerItem(id);
    tr.innerHTML =
      '<td><div class="td-ru" lang="ru">' + id + '</div></td>' +
      '<td class="td-de">' + cfg.de(id) + '</td>' +
      cfg.zellen(id).map(z => '<td class="td-cat">' + z + '</td>').join('') +
      '<td class="td-score">' + pill + '</td>';
    tbody.appendChild(tr);
  });
}

function chooseFormPickerItem(id) {
  const cfg = FORM_PICKERS[formPickerTool];
  const sel = document.getElementById(cfg.selectId);
  if (![...sel.options].some(o => o.value === id)) return;
  sel.value = id;
  saveToolSettings();
  cfg.render();
  closeOverlay('overlay-formpicker');
}

function cycleFormPickerSort() {
  const cfg = FORM_PICKERS[formPickerTool];
  if (cfg && cfg.sort) { cfg.sort(); renderFormPicker(); }
}
function toggleFormPickerScope() {
  const cfg = FORM_PICKERS[formPickerTool];
  if (cfg && cfg.umfang) { cfg.umfang(); renderFormPicker(); }
}
// Offene Liste nach einem Wechsel von außen auffrischen
function refreshFormPicker(tool) {
  updatePickerButton(tool);
  const offen = document.getElementById('overlay-formpicker');
  if (offen && offen.classList.contains('open') && formPickerTool === tool) renderFormPicker();
}

// Namen aus der Zeit, als nur die Verbliste existierte
function openVerbPicker() { openFormPicker('conj'); }

// ── Teilrückmeldung für alle Formtabellen ───────────────────────
// Bei falscher Eingabe wird unter dem Feld die Lösung angezeigt, zerlegt in
// den Teil, der mit der Eingabe übereinstimmt (grün), und den abweichenden
// Rest (rot). So ist sofort sichtbar, ob nur die Endung falsch war.
function partialFeedbackHtml(userVal, answer) {
  const u = normalizeYo(userVal.toLowerCase());
  const a = normalizeYo(answer.toLowerCase());
  let common = 0;
  while (common < u.length && common < a.length && u[common] === a[common]) common++;
  const esc = t => t.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
  return '<span class="stem-ok">' + esc(answer.slice(0, common)) + '</span>' +
         '<span class="stem-rest">' + esc(answer.slice(common)) + '</span>';
}

function clearPartialFeedback(input) {
  const next = input.parentElement.querySelector('.conj-partial');
  if (next) next.remove();
}

function setPartialFeedback(input, answer) {
  clearPartialFeedback(input);
  const div = document.createElement('div');
  div.className = 'conj-partial';
  div.innerHTML = partialFeedbackHtml(input.value.trim(), answer);
  input.parentElement.appendChild(div);
}

// Gemeinsame Prüf-Logik aller Formtabellen: exakter Vergleich (bis auf ё/е),
// falsche Felder bekommen die Teilrückmeldung. fuzzyYo=false verlangt auch
// exakte Groß-/Kleinschreibung nicht, nur exakte Buchstabenfolge.
// Tabellen verhalten sich beim Prüfen wie die Einzelfeld-Werkzeuge:
// unveränderte Eingaben + nochmal „Prüfen“ = weiter; ganz aufgedeckt + „Prüfen“ = weiter;
// eine Tabelle mit aufgedeckten Feldern zählt nicht als gewusst.
function gtTableSnap(gridSel) {
  return [...document.querySelectorAll(gridSel + ' .conj-input')].map(i => i.dataset.answer + '=' + i.value.trim()).join('\u0001');
}
function gtTableReset(gridSel) {
  const g = document.querySelector(gridSel);
  if (g) { delete g.dataset.lastCheck; delete g.dataset.helped; }
  // Selbstbewertung der vorigen Tabelle weg, „Prüfen“ wieder da
  const panel = g && g.closest('.grammar-panel');
  if (panel) { panel.querySelectorAll('.gt-table-rate').forEach(x => x.remove()); panel.querySelectorAll('.gt-primary').forEach(b => { if (b.dataset.rateHidden) { b.style.display = ''; delete b.dataset.rateHidden; } }); }
}
// Ganz aufgedeckte Tabelle (20.11.): „Gewusst“ (1) / „Nicht gewusst“ (2) stehen an der Stelle von „Prüfen“ –
// nach „Lösung zeigen“ ebenso wie nach dem Aufdecken des letzten Felds mit dem Auge.
function gtTableRateOffer(gridId, mark, next) {
  const grid = document.getElementById(gridId), panel = grid && grid.closest('.grammar-panel');
  if (!panel || panel.querySelector('.gt-table-rate')) return;
  const pruefen = panel.querySelector('.gt-primary');
  const halter = document.createElement('span'); halter.className = 'gt-table-rate';
  if (pruefen) { pruefen.insertAdjacentElement('beforebegin', halter); pruefen.style.display = 'none'; pruefen.dataset.rateHidden = '1'; }
  else grid.insertAdjacentElement('afterend', halter);
  gtRateOffer(halter, mark, next);
}
// Auge auf dem letzten verdeckten Feld = ganze Tabelle aufgedeckt → wie „Lösung zeigen“
const GT_TABLE_REVEAL = { 'conj-grid': () => revealConjugationTable(), 'decl-grid': () => revealDeclensionTable(), 'noun-grid': () => revealNounTable(), 'pronoun-grid': () => revealPronounTable() };
function gtTableAllRevealed(input) {
  const grid = input && input.closest('[id$="-grid"]'); if (!grid || !GT_TABLE_REVEAL[grid.id]) return;
  const ins = [...grid.querySelectorAll('.conj-input')].filter(i => !i.disabled);
  if (ins.length && ins.every(i => i.classList.contains('revealed'))) GT_TABLE_REVEAL[grid.id]();
}
function gtTablePre(gridSel, next) {
  const g = document.querySelector(gridSel);
  if (!g) return false;
  const ins = [...g.querySelectorAll('.conj-input')].filter(i => !i.disabled);
  if (ins.some(i => i.classList.contains('revealed'))) g.dataset.helped = '1';
  if (ins.length && ins.every(i => i.classList.contains('revealed'))) { if (!g.closest('.grammar-panel').querySelector('.gt-table-rate .gt-rate')) next(); return true; }
  if (g.dataset.lastCheck && g.dataset.lastCheck === gtTableSnap(gridSel) && ins.some(i => i.value.trim())) { next(); return true; }
  return false;
}
function gtTablePost(gridSel) {
  const g = document.querySelector(gridSel);
  if (g) g.dataset.lastCheck = gtTableSnap(gridSel);
}
function gtTableHelped(gridSel) {
  const g = document.querySelector(gridSel);
  return !!(g && g.dataset.helped === '1');
}
const GT_HELP_NOTE = ' (mit Lösungshilfe – zählt nicht als gewusst)';
function checkGridInputs(gridSelector, resultId, unused) {
  const inputs = [...document.querySelectorAll(gridSelector + ' .conj-input')].filter(i => !i.disabled);   // vorgegebene Felder zählen nicht
  let correctCount = 0, typoCount = 0;
  inputs.forEach(input => {
    input.classList.remove('revealed');
    clearPartialFeedback(input);
    const answer = input.dataset.answer;
    const eingabe = input.value.trim();
    if (!eingabe) { input.classList.remove('correct', 'wrong'); return; }
    const val = (input.dataset.stem || '') + eingabe;   // Nur Endungen: Stamm steht davor
    const res = gramMatch(val, answer);
    const ok = res.ok;
    input.classList.toggle('correct', ok);
    input.classList.toggle('wrong', !ok);
    if (ok) correctCount++;
    // bei Tippfehler die richtige Form trotzdem zeigen
    if (!ok || res.typo) setPartialFeedback(input, answer);
    if (res.typo) typoCount++;
  });
  document.getElementById(resultId).textContent = correctCount + ' / ' + inputs.length + ' richtig'
    + (typoCount ? ' (' + typoCount + ' mit Tippfehler)' : '');
  return { correct: correctCount, total: inputs.length };
}

// ── Gemeinsame Helfer der Formtabellen ───────────────────────
// Alle Tabellen (Konjugation, Adjektive, Substantive, Pronomen, Bewegung)
// zeigen ihre Lösung gleich an: Felder füllen, Markierung auf "aufgedeckt".
function revealFormTable(gridId, resultId) {
  document.querySelectorAll('#' + gridId + ' .conj-input:not(:disabled)').forEach(input => {
    clearPartialFeedback(input);
    revealFormInput(input);
  });
  const res = document.getElementById(resultId);
  if (res) res.textContent = 'Lösung eingeblendet';
}
function revealFormRow(idPrefix, i) {
  const input = document.getElementById(idPrefix + i);
  revealFormInput(input);
  gtTableAllRevealed(input);
}
function revealFormInput(input) {
  if (!input) return;
  const st = input.dataset.stem || '', ans = input.dataset.answer.split(/\s*[\/|]\s*/)[0];
  input.value = st && ans.startsWith(st) ? ans.slice(st.length) : input.dataset.answer;
  input.classList.remove('correct', 'wrong');
  input.classList.add('revealed');
}

function revealConjugationTable() {
  const neu = !conjState.attempted && !conjState.allCorrect, verb = conjId(), key = conjSrsKey();
  revealFormTable('conj-grid', 'conj-result');
  showConjAfter();
  if (neu) gtTableRateOffer('conj-grid', ok => { conjState.attempted = true; conjState.done++; if (ok) conjState.correct++; progressMark(key, verb, ok); updateConjScore(); }, nextConjugationVerb);
}
function revealConjugationRow(i) { revealFormRow('conj-input-', i); }

