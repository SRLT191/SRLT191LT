// „Wörter bis Stufe“ auch fürs Hörverstehen; ist danach nichts übrig, bleibt alles
function filterLevelOrAll(list, levelOf) {
  if (!maxLevel) return list;
  const max = levelIdx(maxLevel);
  const f = list.filter(x => levelIdx(levelOf(x)) <= max);
  return f.length ? f : list;
}
const levelIdx = l => (l ? LEVELS.indexOf(l) : -1);
const lvlBadge = (l, extra) => l ? '<span class="lvl-badge" title="Sprachniveau ' + l + ' (Richtwert)"' + (extra || '') + '>' + l + '</span>' : '';
// Einstellungen: Wörter bis Stufe, neue Wörter nach Stufe, mein Niveau
const MAX_LEVEL_KEY = 'vokabeltrainer-max-level';
const LEVEL_ORDER_KEY = 'vokabeltrainer-level-order';
const MY_LEVEL_KEY = 'vokabeltrainer-my-level';
let maxLevel = '', levelOrder = false, myLevel = '';
function loadLevelSettings() {
  try {
    const m = localStorage.getItem(MAX_LEVEL_KEY); if (LEVELS.includes(m)) maxLevel = m;
    levelOrder = localStorage.getItem(LEVEL_ORDER_KEY) === '1';
    const y = localStorage.getItem(MY_LEVEL_KEY); if (LEVELS.includes(y)) myLevel = y;
  } catch (e) {}
  const a = document.getElementById('maxlevel-select'); if (a) a.value = maxLevel;
  const b = document.getElementById('levelorder-toggle'); if (b) b.checked = levelOrder;
  const c = document.getElementById('mylevel-select'); if (c) c.value = myLevel;
  applyLevelMarks();
}
function setMaxLevel(v) {
  maxLevel = LEVELS.includes(v) ? v : '';
  try { localStorage.setItem(MAX_LEVEL_KEY, maxLevel); } catch (e) {}
  updateProgress(); updateInfoPanel(); nextWord();
  if (typeof hqState !== 'undefined' && hqState.pool) { hqState.pool = buildHearquizPool(); if (typeof updateHearquizInfo === 'function') updateHearquizInfo(); }
}
function toggleLevelOrder() {
  levelOrder = document.getElementById('levelorder-toggle').checked;
  try { localStorage.setItem(LEVEL_ORDER_KEY, levelOrder ? '1' : '0'); } catch (e) {}
}
function setMyLevel(v) {
  myLevel = LEVELS.includes(v) ? v : '';
  try { localStorage.setItem(MY_LEVEL_KEY, myLevel); } catch (e) {}
  applyLevelMarks();
}
// Stufenfilter: nur Wörter bis zur gewählten Stufe (Wörter ohne Stufe bleiben drin)
function filterLevel(words) {
  if (!maxLevel) return words;
  const max = levelIdx(maxLevel);
  return words.filter(w => levelIdx(wordLevel(w)) <= max);
}
// Neue Wörter nach Stufe: von den noch nie richtig beantworteten nur die der niedrigsten Stufe
function applyLevelOrder(pool) {
  if (!levelOrder) return pool;
  const neu = pool.filter(w => !hasCorrectAnswer(w));
  if (!neu.length) return pool;
  const min = Math.min(...neu.map(w => { const i = levelIdx(wordLevel(w)); return i < 0 ? LEVELS.length : i; }));
  return pool.filter(w => hasCorrectAnswer(w) || (levelIdx(wordLevel(w)) < 0 ? LEVELS.length : levelIdx(wordLevel(w))) === min);
}

// Stufen der Grammatik (15.11. vereinheitlicht): jedes Thema hat genau eine Stufe, und die gilt in jedem Werkzeug,
// in dem es vorkommt – auch für die Texte im Textverständnis.
//   A1: Präsens, Vergangenheit (unvollendet), Futur mit буду; alle sechs Fälle im Singular (Substantive, Adjektive,
//       Pronomen, auch nach Präposition: у него, со мной); Plural nur im Nominativ und nach Zahlen (пять часов);
//       Zahl + Substantiv; Geschlecht; Satzarten außer Aufforderung und Ort/Richtung (Dativ-Sätze: мне нравится).
//   A2: Plural in allen Fällen; Aspekt (vollendete Formen, Aspektpaare); Bewegungsverben (auch Ort/Richtung
//       und der Wechsel в/на + Akk./Präp.); Imperativ; Rektion; Kurzform und Steigerung; кто/весь-Formen.
// Werkzeuge, die ganz zu einer Stufe gehören, stehen in GRAMMAR_TOOL_LEVEL; Modi und Schalter, die höher liegen als
// ihr Werkzeug, in GRAMMAR_PART_LEVEL (mit Punkt im Stufenplan) bzw. GRAMMAR_BADGE_LEVEL (nur Abzeichen).
const GRAMMAR_TOOL_LEVEL = {
  conjugate: 'A1', transform: 'A1', aspect: 'A2', motion: 'A2', rektion: 'A2',
  noun: 'A1', caseform: 'A1', numnoun: 'A1', gender: 'A1',
  decline: 'A1', caseadj: 'A1', adjform: 'A2',
  pronoun: 'A1', pronform: 'A1', ni: 'A2', datum: 'A2', casedrill: 'A1', wordgroup: 'A1', sentencebuild: 'A1',
};
// nur Abzeichen, kein eigener Punkt im Stufenplan (Imperativ zählt dort schon über Konjugieren; „Beide“/„Alle“ enthalten den Plural)
const GRAMMAR_BADGE_LEVEL = [['#transform-scope-btn-imperative', 'A2'], ['#sb-num-both', 'A2'], ['#nn-write-toggle', 'A2'],
  ['#noun-num-btn-both', 'A2'], ['#cf-num-mixed', 'A2'], ['#ca-num-mixed', 'A2'], ['#decl-gender-btn-all', 'A2']];
const GRAMMAR_PART_LEVEL = [
  // Verben: Imperativ, vollendete Formen (Aspekt)
  ['#conj-tense-btn-imperative', 'A2'], ['#conj-aspect-btn-pf', 'A2'], ['#transform-scope-btn-aspect', 'A2'],
  // Plural in allen Fällen
  ['#noun-num-btn-pl', 'A2'], ['#cf-num-pl', 'A2'], ['#ca-num-pl', 'A2'], ['#decl-gender-btn-plural', 'A2'], ['#pronoun-gender-plural', 'A2'],
  ['#case-plural-toggle', 'A2'], ['#wg-num-btn-pl', 'A2'], ['#wg-type-numadjnoun', 'A2'],
  // кто/весь-Formen; Wechsel в/на (Ort/Richtung); Aufforderung
  ['#pronform-scope-extra', 'A2'], ['#case-scope-btn-dual', 'A2'], ['#sb-type-place', 'A2'], ['#sb-num-pl', 'A2'], ['#sb-type-imperative', 'A2'],
  // B1 (15.11.): Konjunktiv mit бы, Adverbialpartizip, Partizip, Passiv mit -ся
  ['#transform-scope-btn-konj', 'B1'], ['#sb-type-nebensatz', 'B1'], ['#sb-type-rede', 'B2'], ['#adjform-scope-ppp', 'B2'], ['#aspect-mode-satz', 'B1'], ['#pronform-scope-rel', 'B1'], ['#pronform-scope-tonibud', 'B1'], ['#pronform-scope-svoj', 'A2'], ['#nn-fall-toggle', 'B1'], ['#transform-scope-btn-gerund', 'B1'], ['#transform-scope-btn-part', 'B1'], ['#transform-scope-btn-passiv', 'B1'],
];
// Abzeichen an Chips, Titeln und höher liegenden Modi; über „Mein Niveau“ gedimmt
function applyLevelMarks() {
  const mine = levelIdx(myLevel);
  const ueber = l => mine >= 0 && levelIdx(l) > mine;
  Object.entries(GRAMMAR_TOOL_LEVEL).forEach(([tool, l]) => {
    const chip = document.getElementById('gchip-' + tool);
    if (chip) {
      if (!chip.querySelector('.lvl-badge')) chip.insertAdjacentHTML('beforeend', ' ' + lvlBadge(l));
      chip.classList.toggle('lvl-above', ueber(l));
      chip.title = (ueber(l) ? 'Stufe ' + l + ' – über deinem Niveau (Ausblick)' : 'Stufe ' + l) + (chip.dataset.stand ? ' · ' + chip.dataset.stand : '');
    }
    const title = document.querySelector('#overlay-' + tool + ' .overlay-title');
    if (title && !title.querySelector('.lvl-badge')) title.insertAdjacentHTML('beforeend', ' ' + lvlBadge(l));
  });
  GRAMMAR_PART_LEVEL.concat(GRAMMAR_BADGE_LEVEL).forEach(([sel, l]) => document.querySelectorAll(sel).forEach(b => {
    b.dataset.lvl = l;
    b.classList.toggle('lvl-above', ueber(l));
    b.title = (b.title && !/^Stufe /.test(b.title) ? b.title + ' · ' : '') + 'Stufe ' + l + (ueber(l) ? ' – über deinem Niveau' : '');
  }));
}

// ── Fortschritt nach Stufen ───────────────────────────────────────
function allVocabWords() {
  const seen = new Set(), out = [];
  Object.keys(vocab).forEach(c => getAllWordsOfCat(c).forEach(w => { if (!seen.has(w.ru)) { seen.add(w.ru); out.push(w); } }));
  return out;
}
function levelStats() {
  // Übungsstand je Stufe (für den Hinweis „aktuell“ in der Übersicht)
  const st = {}; LEVELS.forEach(l => st[l] = { total: 0, learned: 0 });
  allVocabWords().forEach(w => {
    const l = wordLevel(w); if (!l) return;
    st[l].total++;
    if (srsDone(scores[getKey(w)])) st[l].learned++;
  });
  return st;
}
function grammarToolProgress(tool, texts) {
  const el = document.querySelector('#overlay-' + tool + ' .grammar-panel-progress');
  const txt = el ? (texts ? texts[el.id] || '' : el.textContent) : '';
  const m = txt.match(/(\d+)\s+von\s+(\d+)/);
  return m ? { n: +m[1], total: +m[2] } : { n: 0, total: 0 };
}
function chipName(tool) {
  const c = document.getElementById('gchip-' + tool);
  if (!c) return tool;
  const cl = c.cloneNode(true); cl.querySelectorAll('.lvl-badge').forEach(x => x.remove());
  const cat = Object.keys(GRAMMAR_CATS).find(k => GRAMMAR_CATS[k].includes(tool));
  const catBtn = cat && document.getElementById('gcat-' + cat);
  return (catBtn ? catBtn.textContent.trim() + ' · ' : '') + cl.textContent.trim();
}
// Gesamtstand je Grammatikwerkzeug als Stufenzeile (Wiederholungsstufen 1–5)
function levelToolZeile(t, now) {
  const g = loadLifetime().g || {}, s = grammarToolSources()[t];
  const entries = srcEntries(s, g);
  return homeStufenZeile(chipName(t), s ? s[1] : 0, entries, now);
}
// Zielstufe: „Mein Niveau“ oder die erste Stufe, in der weniger als 80 % der Wörter schon einmal gelernt sind (Gesamtstand)
function levelZiel(rows) {
  if (myLevel) return { l: myLevel, warum: 'dein eingestelltes Niveau' };
  const r = rows.find(x => x.total && (x.sicher + x.arbeit) / x.total < 0.8);
  return r ? { l: r.L, warum: 'erste Stufe mit weniger als 80 % gelernten Wörtern' } : { l: 'C1', warum: 'alle Stufen zu mindestens 80 % gelernt' };
}
// Balkenreihe in den Farben der Wiederholungsstufen (wie „Stand je Sprachstufe“ auf der Startseite)
function levelBalken(l, name, wort) {
  return '<div class="home-t lvl-t">' + l.stufen.map((n, i) => n ? '<span class="s' + (i + 1) + '" data-st="' + (i + 1) + '" style="width:' + (l.total ? n / l.total * 100 : 0) + '%" title="'
    + htmlEsc(name) + ' · Wiederholung ' + (i + 1) + (i + 1 === LIFE_RUNS_MAX ? ' (sicher)' : '') + ': ' + n + ' ' + (n === 1 ? wort[0] : wort[1]) + ' (' + homeProz(n, l.total) + ' von ' + l.total + ')"></span>' : '').reverse().join('') + '</div>';
}
function toggleLevelInfo(force) {
  const p = document.getElementById('lvl-info'), b = document.getElementById('lvl-info-btn'); if (!p) return;
  p.hidden = typeof force === 'boolean' ? !force : !p.hidden;
  if (b) b.setAttribute('aria-expanded', String(!p.hidden));
  const st = gtInfoState(); st['overlay-levels'] = !p.hidden;
  try { localStorage.setItem(GT_INFO_KEY, JSON.stringify(st)); } catch (e) {}
}
// Klick auf eine Stufenzeile: am PC deren Stufenplan zeigen; am Handy (kein Darüberfahren) erst die Zahlen
// darunter auf- und zuklappen, der Link darin öffnet den Stufenplan
function levelRowClick(l, plan) {
  const touch = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  if (touch && !plan) {
    const det = document.getElementById('lvl-det-' + l), row = document.querySelector('#level-overview-body .lvl-row[data-l="' + l + '"]');
    if (det) { det.hidden = !det.hidden; if (row) row.setAttribute('aria-expanded', String(!det.hidden)); return; }
  }
  renderLevelPlan(l);
  const el = document.getElementById('lvl-plan-h');
  if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function openLevelOverview() {
  if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress();
  const now = Date.now(), words = allVocabWords(), st = levelStats();
  const rows = LEVELS.map(l => { const ws = words.filter(w => wordLevel(w) === l); return homeStufenZeile(l, ws.length, ws.map(lifeVocabEntry), now); });
  const Z = levelZiel(rows), ziel = Z.l;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const W = ['Wort', 'Wörter'], A = ['Aufgabe', 'Aufgaben'];
  const infoOffen = !!gtInfoState()['overlay-levels'];
  let html = '<div class="lvl-top"><div class="lvl-ziel-box">Dein Ziel: ' + lvlBadge(ziel) + ' <span>' + Z.warum + '</span></div>'
    + '<button id="lvl-info-btn" class="conj-info-btn" type="button" onclick="toggleLevelInfo()" aria-expanded="' + infoOffen + '" aria-controls="lvl-info" aria-label="Erklärung anzeigen" title="Wie wird gezählt?"><i class="ti ti-info-circle"></i></button></div>'
    + '<div class="conj-info-panel lvl-info" id="lvl-info"' + (infoOffen ? '' : ' hidden') + '><button aria-label="Erklärung schließen" class="gt-info-close" onclick="toggleLevelInfo(false)" title="Erklärung schließen" type="button"><i class="ti ti-x"></i></button>'
    + '<p>Die Stufen sind ein <strong>Richtwert</strong>: A1 nach den offiziellen FIPI-Anforderungen, A2 nach dem Lexikalischen Minimum, die übrigen nach Worthäufigkeit. '
    + 'Die Balken zeigen den <strong>Gesamtstand</strong>, der beim Zurücksetzen erhalten bleibt: Ein Wort zählt als gelernt, sobald es einmal richtig beantwortet wurde, '
    + 'und steigt mit jeder richtigen Antwort nach wachsendem Abstand eine Wiederholungsstufe auf (Wiederholung 5 = sicher). Den aktuellen Übungsstand zeigt der Hinweis beim Darüberfahren. '
    + 'Ein Klick auf eine Stufe öffnet ihren Stufenplan.</p></div>';
  const legende = '<span class="home-legend lvl-legend2">Wiederholung' + [1, 2, 3, 4, 5].map(i => '<span class="home-lgi" tabindex="0" data-st="' + i + '" title="' + homeStufeInfo(i) + '"><span class="home-lg s' + i + '"></span>' + (i === 5 ? '5 sicher' : i) + '</span>').join('') + '</span>';
  // linke Spalte: Wörter und Grammatik
  let links = '<div class="lvl-hrow"><h4 class="lvl-h">Wörter</h4>' + legende + '</div><div class="lvl-rows">' + rows.map(r => {
    const l = r.L, g = r.sicher + r.arbeit, txt = homeZeileText(r, W) + ' · aktuell (Übungsstand): ' + st[l].learned + ' von ' + st[l].total;
    return '<div class="lvl-row' + (l === ziel ? ' lvl-ziel' : '') + '" role="button" tabindex="0" data-stufen="' + r.stufen.join(',') + '" data-total="' + r.total + '" data-l="' + l + '" onclick="levelRowClick(\'' + l + '\')" onkeydown="if(event.key===\'Enter\'||event.key===\' \'){event.preventDefault();levelRowClick(\'' + l + '\')}"'
      + ' title="' + htmlEsc(txt) + '" aria-label="' + l + ': ' + fmtN(g) + ' von ' + fmtN(r.total) + ' Wörtern gelernt · ' + htmlEsc(txt) + ' · Stufenplan öffnen">'
      + lvlBadge(l) + levelBalken(r, l, W) + '<span class="lvl-num">' + g + ' / ' + r.total + '</span><span class="lvl-pct">' + pct(g, r.total) + ' %</span></div>'
      + '<div class="lvl-det" id="lvl-det-' + l + '" hidden>' + htmlEsc(txt) + ' <button type="button" class="home-lv-link" onclick="levelRowClick(\'' + l + '\', true)">Stufenplan ' + l + ' →</button></div>';
  }).join('') + '</div>';
  const toolLv = LEVELS.filter(l => Object.values(GRAMMAR_TOOL_LEVEL).includes(l)), ohne = LEVELS.filter(l => !toolLv.includes(l));
  const toolZeilen = {};
  links += '<h4 class="lvl-h">Grammatik</h4>' + toolLv.map(l => '<div class="lvl-gr"><div class="lvl-gr-head">' + lvlBadge(l) + '</div><div class="lvl-gr-tools">'
    + Object.keys(GRAMMAR_TOOL_LEVEL).filter(t => GRAMMAR_TOOL_LEVEL[t] === l).map(t => {
      const z = toolZeilen[t] = levelToolZeile(t, now), a = grammarToolProgress(t), g = z.sicher + z.arbeit;
      const txt = homeZeileText(z, A) + ' · aktuell (Übungsstand): ' + pct(a.n, a.total) + ' %';
      return '<button class="lvl-tool" type="button" data-stufen="' + z.stufen.join(',') + '" data-total="' + z.total + '" onclick="openToolFromLevels(\'' + t + '\')" title="' + htmlEsc(txt) + '" aria-label="' + htmlEsc(chipName(t)) + ': ' + pct(g, z.total) + ' % gelernt · ' + htmlEsc(txt) + '">'
        + '<span class="lvl-tool-name">' + chipName(t) + '</span>' + levelBalken(z, chipName(t), A) + '<span class="lvl-pct">' + pct(g, z.total) + ' %</span></button>';
    }).join('') + '</div></div>').join('')
    + (ohne.length ? '<p class="lvl-none lvl-gr-none">' + ohne[0] + (ohne.length > 1 ? '–' + ohne[ohne.length - 1] : '') + ': noch keine eigenen Grammatikwerkzeuge – hier zählen die Wörter.</p>' : '');
  // rechte Spalte: was fehlt bis zum Ziel, Stufenplan
  const zr = rows.find(r => r.L === ziel) || { total: 0, sicher: 0, arbeit: 0 };
  const offen = zr.total - zr.sicher - zr.arbeit;
  const schwach = Object.keys(GRAMMAR_TOOL_LEVEL).filter(t => levelIdx(GRAMMAR_TOOL_LEVEL[t]) <= levelIdx(ziel)
    && (z => z.total && (z.sicher + z.arbeit) / z.total < 0.5)(toolZeilen[t] || levelToolZeile(t, now)));
  let rechts = '<h4 class="lvl-h">Bis ' + ziel + ' fehlen noch</h4><p class="lvl-next"><strong>' + offen + '</strong> ' + (offen === 1 ? 'Wort' : 'Wörter') + ' der Stufe ' + ziel + ' noch nie richtig'
    + (schwach.length ? ' · <strong>' + schwach.length + '</strong> ' + (schwach.length === 1 ? 'Werkzeug' : 'Werkzeuge') + ' unter 50 %' : '') + '</p>'
    + (schwach.length ? '<div class="lvl-schwach">' + schwach.slice(0, 6).map(t => '<button class="lvl-chip" type="button" onclick="openToolFromLevels(\'' + t + '\')">' + chipName(t) + '</button>').join('') + (schwach.length > 6 ? '<span class="lvl-more">und ' + (schwach.length - 6) + ' weitere – siehe Stufenplan</span>' : '') + '</div>' : '')
    + '<div class="conj-actions"><button class="tool-btn gt-primary" type="button" onclick="practiceLevel(\'' + ziel + '\')"><i class="ti ti-arrow-right"></i> Wörter bis ' + ziel + ' üben</button>'
    + '<button class="tool-btn" type="button" onclick="closeOverlay(\'overlay-levels\'); openPlacement()"><i class="ti ti-target"></i> Einstufungstest</button></div>';
  const L = loadLifetime();
  rechts += '<h4 class="lvl-h" id="lvl-plan-h">Stufenplan</h4><div class="tense-switcher" id="lvl-plan-tabs">'
    + LEVELS.map(l => '<button class="mode-btn" type="button" data-l="' + l + '" onclick="renderLevelPlan(\'' + l + '\')">' + l
      + (L.lv && L.lv[l] ? ' <i class="ti ti-trophy" aria-label="bestanden"></i>' : '') + '</button>').join('') + '</div><div id="lvl-plan"></div>';
  html += '<div class="lvl-cols"><div class="lvl-col">' + links + '</div><div class="lvl-col">' + rechts + '</div></div>';
  document.getElementById('level-overview-body').innerHTML = html;
  renderLevelPlan(levelExam ? levelExam.level : (LEVELS.includes(levelPlanShown) ? levelPlanShown : ziel));
  document.getElementById('overlay-levels').classList.add('open');
}
// ── Einstufungstest ────────────────────────────────────────────
// Je Stufe 10 Wörter (RU → DE, vier Antworten + „weiß ich nicht“). Ab 7 richtigen
// geht es zur nächsten Stufe; das Ergebnis wird als „Mein Niveau“ vorgeschlagen.
// Der Test ändert weder Übungs- noch Gesamtstand.
const PLACE_N = 10, PLACE_PASS = 7;
let placeState = null;
function openPlacement() {
  placeState = null;
  document.getElementById('placement-body').innerHTML = '<p class="lvl-intro">Kurzer Test: je Stufe ' + PLACE_N + ' Wörter, du wählst die deutsche Bedeutung. '
    + 'Ab ' + PLACE_PASS + ' richtigen geht es eine Stufe höher. Am Ende bekommst du einen Vorschlag für „Mein Niveau“. '
    + 'Dein Lernstand wird dabei nicht verändert. Tasten: 1–4 wählen, 5 = weiß ich nicht.</p>'
    + '<div class="conj-actions"><button class="tool-btn gt-primary" type="button" id="placement-start" onclick="startPlacement()"><i class="ti ti-player-play"></i> Test starten</button></div>';
  document.getElementById('overlay-placement').classList.add('open');
}
function placeShuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
// alle Bedeutungen eines Worts, vereinfacht (ohne Klammern, klein)
function placeMeanings(w) { return new Set(w.de.map(d => stripClarification(d).toLowerCase().trim())); }
function placeLevelItems(l) {
  const words = allVocabWords().filter(w => wordLevel(w) === l && w.de && w.de.length);
  return placeShuffle(words.slice()).slice(0, PLACE_N).map(w => {
    const right = stripClarification(w.de[0]);
    const mine = placeMeanings(w);
    // kein Ablenker, der mit dem Zielwort eine Bedeutung teilt (мама ≠ „Mutter“ als falsch)
    const pool = words.filter(x => x.ru !== w.ru && ![...placeMeanings(x)].some(d => mine.has(d)));
    const others = placeShuffle(pool.map(x => stripClarification(x.de[0]))).filter((d, i, a) => d !== right && a.indexOf(d) === i).slice(0, 3);
    return { w, right, opts: placeShuffle([right, ...others]) };
  });
}
function startPlacement() {
  placeState = { li: 0, items: placeLevelItems(LEVELS[0]), i: 0, ok: 0, results: {}, busy: false };
  renderPlacement();
}
function renderPlacement() {
  const st = placeState, l = LEVELS[st.li], it = st.items[st.i];
  document.getElementById('placement-body').innerHTML =
    '<div class="place-progress">Stufe ' + l + ' · Wort ' + (st.i + 1) + ' von ' + st.items.length + ' · ' + st.ok + ' richtig</div>'
    + '<div class="case-question place-word"><span class="case-prep" lang="ru">' + it.w.ru + '</span></div>'
    + '<div class="case-options place-opts">' + it.opts.map((o, i) => '<button class="case-opt" type="button" data-k="' + i + '" onclick="answerPlacement(' + i + ')">' + (i + 1) + '. ' + o + '</button>').join('')
    + '<button class="case-opt place-skip" type="button" data-k="skip" onclick="answerPlacement(-1)">5. weiß ich nicht</button></div>';
}
function answerPlacement(i) {
  const st = placeState; if (!st || st.busy) return;
  const it = st.items[st.i], ok = i >= 0 && it.opts[i] === it.right;
  st.busy = true;
  document.querySelectorAll('#placement-body .case-opt').forEach(b => {
    b.disabled = true;
    const k = b.dataset.k;
    if (k !== 'skip' && it.opts[+k] === it.right) b.classList.add('correct');
    else if (k === String(i) || (i < 0 && k === 'skip')) b.classList.add('wrong');
  });
  if (ok) st.ok++;
  setTimeout(() => {
    st.busy = false; st.i++;
    if (st.i < st.items.length) return renderPlacement();
    const l = LEVELS[st.li]; st.results[l] = st.ok;
    if (st.ok >= PLACE_PASS && st.li < LEVELS.length - 1) { st.li++; st.items = placeLevelItems(LEVELS[st.li]); st.i = 0; st.ok = 0; return renderPlacement(); }
    finishPlacement();
  }, ok ? 450 : 1100);
}
function finishPlacement() {
  const st = placeState;
  const passed = LEVELS.filter(l => (st.results[l] || 0) >= PLACE_PASS);
  const vorschlag = passed.length ? passed[passed.length - 1] : 'A1';
  st.vorschlag = vorschlag;
  document.getElementById('placement-body').innerHTML =
    '<div class="place-result"><i class="ti ti-target-arrow"></i><div><strong>Vorschlag: ' + vorschlag + '</strong>'
    + (passed.length ? '' : ' (Einstieg – A1 noch nicht sicher)') + '</div></div>'
    + '<ul class="lvl-check">' + Object.entries(st.results).map(([l, n]) => '<li>' + lvlBadge(l) + ' <span>' + n + ' von ' + PLACE_N + ' richtig' + (n >= PLACE_PASS ? ' – geschafft' : '') + '</span></li>').join('') + '</ul>'
    + '<p class="lvl-legend">Ein Richtwert aus wenigen Wörtern – Grammatik wird nicht geprüft.</p>'
    + '<div class="conj-actions"><button class="tool-btn gt-primary" type="button" id="placement-apply" onclick="applyPlacement()"><i class="ti ti-check"></i> Als „Mein Niveau“ übernehmen</button>'
    + '<button class="tool-btn" type="button" onclick="startPlacement()"><i class="ti ti-refresh"></i> Noch einmal</button></div>';
}
function applyPlacement() {
  if (!placeState || !placeState.vorschlag) return;
  setMyLevel(placeState.vorschlag);
  const sel = document.getElementById('mylevel-select'); if (sel) sel.value = placeState.vorschlag;
  closeOverlay('overlay-placement');
}
document.addEventListener('keydown', e => {
  const ov = document.getElementById('overlay-placement');
  if (!ov || !ov.classList.contains('open') || !placeState || placeState.busy || !placeState.items) return;
  if (!document.querySelector('#placement-body .place-opts')) return;
  if (/^[1-4]$/.test(e.key)) { e.preventDefault(); answerPlacement(+e.key - 1); }
  else if (e.key === '5') { e.preventDefault(); answerPlacement(-1); }
});
function startLevelExam(l) {
  if (!levelExam || levelExam.level !== l) { levelExam = { level: l, first: {}, start: Date.now() }; saveLevelExam(); }
  closeOverlay('overlay-levels');
  setAppView('vocab');
  activeMain = 'exam'; activeSub = null;
  closeMobileSidebar();
  updateMobileSidebarLabel('Abschluss ' + l);
  buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}
function cancelLevelExam() {
  levelExam = null; saveLevelExam();
  if (activeMain === 'exam') selectMainCat('all');
  if (document.getElementById('overlay-levels').classList.contains('open')) openLevelOverview();
}
function examStats(x) {
  const vals = Object.values(x.first);
  return { done: vals.length, ok: vals.filter(Boolean).length, total: allVocabWords().filter(w => wordLevel(w) === x.level).length };
}
function showExamResult() {
  hideCardArea();
  const x = levelExam, st = examStats(x), q = st.done ? st.ok / st.done : 0, passed = q >= LEVEL_EXAM_PASS;
  const L = loadLifetime(); L.lv = L.lv || {};
  if (passed && !L.lv[x.level]) { L.lv[x.level] = Date.now(); saveLifetime(); }
  document.getElementById('caught-up-icon').className = 'ti ' + (passed ? 'ti-trophy' : 'ti-target-arrow');
  document.getElementById('caught-up-title').textContent = passed ? x.level + ' bestanden!' : x.level + ' noch nicht bestanden';
  const sub = document.getElementById('caught-up-sub');
  sub.textContent = st.ok + ' von ' + st.done + ' Wörtern im ersten Versuch richtig (' + Math.round(q * 100) + ' %, nötig ' + Math.round(LEVEL_EXAM_PASS * 100) + ' %).';
  sub.style.display = '';
  const btn = document.getElementById('caught-up-btn');
  btn.textContent = 'Zurück zu allen Wörtern'; btn.style.display = 'block';
  btn.onclick = () => { levelExam = null; saveLevelExam(); selectMainCat('all'); };
  document.getElementById('caught-up-reset').style.display = 'none';
  document.getElementById('caught-up-panel').style.display = 'flex';
}
// ── Stufenplan: Checkliste je Stufe ────────────────────────────
const LEVEL_PLAN_KEY = 'vokabeltrainer-level-plan';   // abgehakte Grammatik-Teile (von Hand)
const LEVEL_PLAN_DONE = 0.9;
function loadLevelPlan() { try { return JSON.parse(localStorage.getItem(LEVEL_PLAN_KEY) || '{}') || {}; } catch (e) { return {}; } }
function toggleLevelPlanPart(key, on) {
  const m = loadLevelPlan(); if (on) m[key] = Date.now(); else delete m[key];
  try { localStorage.setItem(LEVEL_PLAN_KEY, JSON.stringify(m)); } catch (e) {}
}
let levelPlanShown = '';
function partLabel(sel) {
  const el = document.querySelector(sel); if (!el) return sel;
  const cl = el.cloneNode(true); cl.querySelectorAll('.lvl-badge').forEach(x => x.remove());
  const ov = el.closest('.overlay'); const tool = ov ? ov.id.replace('overlay-', '') : '';
  return cl.textContent.trim() + (tool && document.getElementById('gchip-' + tool) ? ' (' + chipName(tool) + ')' : '');
}
function renderLevelPlan(l) {
  levelPlanShown = l;
  document.querySelectorAll('#lvl-plan-tabs .mode-btn').forEach(b => b.classList.toggle('active', b.dataset.l === l));
  document.querySelectorAll('#level-overview-body .lvl-row').forEach(r => r.classList.toggle('lvl-plan-on', r.dataset.l === l));
  const words = allVocabWords().filter(w => wordLevel(w) === l);
  const ever = words.filter(everLearned).length, sicher = words.filter(w => ((lifeVocabEntry(w) || {}).d || 0) >= LIFE_RUNS_MAX).length;
  const pct = (a, b) => b ? Math.round(a / b * 100) : 0;
  const hak = ok => ok ? '<i class="ti ti-checkbox lvl-ok" role="img" aria-label="erledigt"></i>' : '<span class="lvl-box" role="img" aria-label="offen"></span>';
  const L = loadLifetime(); const bestanden = L.lv && L.lv[l];
  let h = '<div class="lvl-plan-status">';
  if (bestanden) h += '<i class="ti ti-trophy lvl-ok"></i> <strong>' + l + ' bestanden</strong> am ' + new Date(bestanden).toLocaleDateString('de-DE');
  if (levelExam && levelExam.level === l) {
    const st = examStats(levelExam);
    h += (bestanden ? '<br>' : '') + 'Abschluss läuft: ' + st.done + ' von ' + st.total + ' Wörtern, ' + st.ok + ' richtig '
      + '<button class="tool-btn" type="button" onclick="startLevelExam(\'' + l + '\')"><i class="ti ti-player-play"></i> Fortsetzen</button> '
      + '<button class="tool-btn" type="button" onclick="cancelLevelExam()"><i class="ti ti-x"></i> Abbrechen</button>';
  } else {
    h += (bestanden ? ' · ' : '') + '<button class="tool-btn" type="button" onclick="startLevelExam(\'' + l + '\')" title="Alle ' + words.length + ' Wörter der Stufe einmal; bestanden ab ' + pct(LEVEL_EXAM_PASS, 1) + ' % im ersten Versuch">'
      + '<i class="ti ti-flag"></i> ' + l + ' abschließen</button>';
  }
  h += '</div><ul class="lvl-check">';
  h += '<li>' + hak(ever / (words.length || 1) >= LEVEL_PLAN_DONE) + '<span><strong>Wörter ' + l + '</strong>: ' + fmtN(ever) + ' von ' + fmtN(words.length) + ' schon einmal gelernt (' + pct(ever, words.length) + ' %)'
    + ' · ' + sicher + ' sicher (' + LIFE_RUNS_MAX + '× mit Abstand wiederholt)</span></li>';
  const everTexts = {}; updateGrammarTileProgress(lifetimeAsSrs(), everTexts);
  const tools = Object.keys(GRAMMAR_TOOL_LEVEL).filter(t => GRAMMAR_TOOL_LEVEL[t] === l);
  tools.forEach(t => {
    const e = grammarToolProgress(t, everTexts); const q = e.total ? e.n / e.total : 0;
    h += '<li>' + hak(q >= LEVEL_PLAN_DONE) + '<span><button class="lvl-link" type="button" onclick="openToolFromLevels(\'' + t + '\')">' + chipName(t) + '</button>: ' + pct(e.n, e.total) + ' % schon einmal gelernt</span></li>';
  });
  const plan = loadLevelPlan();
  GRAMMAR_PART_LEVEL.filter(([, pl]) => pl === l).forEach(([sel]) => {
    const key = l + ':' + sel;
    h += '<li><label class="lvl-manual"><input type="checkbox"' + (plan[key] ? ' checked' : '') + ' onchange="toggleLevelPlanPart(' + JSON.stringify(key).replace(/"/g, '&quot;') + ', this.checked)"> '
      + '<span>' + partLabel(sel) + ' <em>(von Hand abhaken)</em></span></label></li>';
  });
  const texte = TEXTE.filter(t => t.lvl === l);
  if (texte.length) { const gl = texte.filter(t => readingGelesen(t)).length;
    h += '<li>' + hak(gl / texte.length >= LEVEL_PLAN_DONE) + '<span><button class="lvl-link" type="button" onclick="openReadingFromLevels()">Texte ' + l + '</button>: ' + gl + ' von ' + texte.length + (texte.length === 1 ? ' Text' : ' Texten') + ' gelesen</span></li>'; }
  if (!tools.length) h += '<li class="lvl-none">Für ' + l + ' gibt es im Trainer noch keine eigenen Grammatikwerkzeuge – hier zählen die Wörter.</li>';
  h += '</ul><p class="lvl-legend">Abgehakt wird automatisch ab ' + pct(LEVEL_PLAN_DONE, 1) + ' % im Gesamtstand; Grammatik-Teile ohne eigene Zählung hakst du selbst ab.</p>';
  document.getElementById('lvl-plan').innerHTML = h;
}
function openReadingFromLevels() { closeOverlay('overlay-levels'); readState.id = null; setAppView('reading'); }
function openToolFromLevels(tool) {
  closeOverlay('overlay-levels');
  setAppView('grammar');
  GRAMMAR_PANEL_OPENERS[tool]();
}
// alle Kategorien, Wörter bis zur Stufe, neue Wörter nach Stufe
function practiceLevel(l) {
  closeOverlay('overlay-levels');
  levelOrder = true; try { localStorage.setItem(LEVEL_ORDER_KEY, '1'); } catch (e) {}
  const t = document.getElementById('levelorder-toggle'); if (t) t.checked = true;
  const sel = document.getElementById('maxlevel-select'); if (sel) sel.value = l;
  maxLevel = l; try { localStorage.setItem(MAX_LEVEL_KEY, l); } catch (e) {}
  setAppView('vocab');
  selectMainCat('all');
}

function getPool() {
  if (activeMain === 'exam' || activeMain === 'due' || activeMain === 'hard' || activeMain === 'textw') return getPoolRaw();
  return filterLevel(filterCognates(getPoolRaw()));
}
function getPoolRaw() {
  if (activeMain === 'bookmarks') return computeBookmarkedWords();
  if (activeMain === 'session') return sessionWrong;
  if (activeMain === 'due' || activeMain === 'hard' || activeMain === 'textw') return homePool;
  if (activeMain === 'exam') return levelExam ? allVocabWords().filter(w => wordLevel(w) === levelExam.level) : [];
  if (activeMain === 'multi') {
    if (selectedCats.size === 0) return [];
    return [...selectedCats].flatMap(cat => getAllWordsOfCat(cat));
  }
  if (activeMain === 'all') return Object.keys(vocab).flatMap(cat => getAllWordsOfCat(cat));
  if (isCatGroup(activeMain)) {
    return catGroupCats(activeMain).flatMap(cat => getAllWordsOfCat(cat));
  }
  const cat = vocab[activeMain];
  if (!cat) return [];
  // Zahlen-Einzelkategorien haben keine Blockauswahl, liefern direkt alle Wörter
  if (cat.words) return cat.words;
  // Alle anderen Kategorien: Pool besteht aus den für diese Kategorie ausgewählten Blöcken
  const selected = selectedBlocksByCat[activeMain];
  if (!selected || selected.size === 0) return [];
  return getWordsOfBlocks(activeMain, [...selected]);
}

