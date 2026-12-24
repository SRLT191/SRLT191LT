let roundSize = GT_RUNDE;
function loadRoundSize() { try { const r = localStorage.getItem(ROUND_SIZE_KEY); if (r !== null && ROUND_SIZES.includes(Number(r))) roundSize = Number(r); } catch (e) {} }
loadRoundSize();
function setRoundSize(v) {
  const n = Number(v); if (!ROUND_SIZES.includes(n)) return;
  roundSize = n; try { localStorage.setItem(ROUND_SIZE_KEY, String(n)); } catch (e) {}
  const sel = document.getElementById('roundsize-select'); if (sel) sel.value = String(n);
  gtRundeAlleKlasse();
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
function gtRundeAlleKlasse() { try { document.documentElement.classList.toggle('runde-alle', roundSize === 0); } catch (e) {} }
gtRundeAlleKlasse();
// feste Liste kürzen (Bewegungsverben, Aspekt im Satz, „üben“ je Gruppe)
function gtRundeSchnitt(arr) { return roundSize ? arr.slice(0, roundSize) : arr; }
// Ziel für Runden über progressNext: Anzahl Aufgaben aus ids; bei „alle“ die offenen (sonst alle)
function gtRundeZiel(ids, key) {
  if (roundSize) return Math.min(roundSize, ids.length);
  const srs = key ? (loadGrammarSrs()[key] || {}) : {};
  return ids.filter(id => !srsDone(srs[id])).length || ids.length;
}
// Gruppen [fällig, falsch, neu, älteste] → [Reihenfolge, Grenze]; bei „alle“ nur die offenen Gruppen (sind keine offen: alle).
// Seit 4.12. auch mit den sieben Klassen aus gtKlasse (zählend offen, Übung offen, gelernt): offen sind alle außer der letzten
function gtRundeQuelle(g) {
  if (roundSize) return [[].concat(...g), roundSize];
  const offen = g.slice(0, -1).reduce((a, x) => a.concat(x), []);
  return [offen.length ? offen : [].concat(...g), Infinity];
}
// ── Runden für Eingabe-Werkzeuge (Gesamtprüfung 10.11.) ──
// Rundengröße Aufgaben, dann Rundenende mit Fehlerliste; „Fehler wiederholen“ spielt genau diese Aufgaben noch einmal
// (die restart-Funktion holt sie über gtRundeZwang). Rundenstand rs getrennt vom Lernstand.
// cfg.anzahl (optional): baut bei „alle“ die Aufgabenliste der Runde und liefert ihre Länge; ohne anzahl läuft „alle“ offen
const GT_RUNDEN = {};      // Kennung → { rs, restart, panel, q, score, zeile, zuletzt, anzahl }
function gtRundeRegistrieren(id, cfg) { GT_RUNDEN[id] = Object.assign(GT_RUNDEN[id] || { rs: { n: 0, richtig: 0, fehler: [], zwang: [], len: GT_RUNDE, ende: true } }, cfg); return GT_RUNDEN[id]; }
// offene Aufgaben einer Id-Liste (für cfg.anzahl bei Rundengröße „alle“, 24.12.); ist alles gelernt: alle
function gtOffenAnzahl(key, ids) { const m = loadGrammarSrs()[key] || {}; return ids.filter(id => !srsDone(m[id])).length || ids.length; }
function gtRundeLaenge(R) { return roundSize || (R.anzahl ? R.anzahl() || Infinity : Infinity); }
// am Anfang jeder restart-Funktion: beendete Runde zurücksetzen, ggf. die nächste Wiederholungsaufgabe liefern
function gtRundeZwang(id) {
  const R = GT_RUNDEN[id]; if (!R) return null;
  const rs = R.rs;
  if (rs.ende) { rs.ende = false; rs.n = 0; rs.richtig = 0; rs.fehler = []; rs.len = gtRundeLaenge(R); gtSetDone(R.panel, false); }
  const z = rs.zwang.length ? rs.zwang.shift() : null;
  rs.gezwungen = !!z;
  return z;
}
// Aufgabe abgeschlossen (beim Weitergehen): zählen; true = Runde fertig, Ende wird gezeigt
function gtRundeWeiter(id, t, ok) {
  const R = GT_RUNDEN[id]; if (!R || !t) return false;
  const rs = R.rs;
  rs.n++; if (ok) rs.richtig++; else rs.fehler.push(t);
  if (rs.n < rs.len) return false;
  gtRundeEnde(id);
  return true;
}
// Runde jetzt beenden (⋯-Menü, nur bei Rundengröße „alle“ sichtbar): Ergebnis der bisherigen Aufgaben
function gtRundeBeenden(id) {
  const R = GT_RUNDEN[id]; if (!R || R.rs.ende || !R.rs.n) return;
  gtRundeEnde(id);
}
function gtRundeEnde(id) {
  const R = GT_RUNDEN[id], rs = R.rs;
  rs.ende = true;
  gtSetDone(R.panel, true);
  document.getElementById(R.q).innerHTML = gtRoundEndHtml(rs.richtig, rs.n, rs.fehler.map(R.zeile), id, "gtRundeWiederholen('" + id + "')", "gtRundeNeu('" + id + "')", R.gruppe ? gtFehlerGruppen(rs.fehler, R.gruppe) : '');
  const sc = document.getElementById(R.score); if (sc) sc.textContent = '';
  const res = document.getElementById(R.score.replace(/-score$/, '-result')); if (res) res.textContent = '';
  const note = document.getElementById(R.score.replace(/-score$/, '-note')); if (note) note.style.display = 'none';
}
function gtRundeNeu(id) { const R = GT_RUNDEN[id]; if (R) { R.rs.zwang = []; R.rs.ende = true; R.restart(); gtRundeAnzeige(id); } }
function gtRundeWiederholen(id) {
  const R = GT_RUNDEN[id]; if (!R || !R.rs.fehler.length) return;
  const rs = R.rs, f = rs.fehler.slice();
  rs.ende = false; rs.n = 0; rs.richtig = 0; rs.fehler = []; rs.len = f.length; rs.zwang = shuffleInPlace(f);
  gtSetDone(R.panel, false);
  R.restart(); gtRundeAnzeige(id);
}
// Zähler „3 / 15 · 2 richtig“
function gtRundeAnzeige(id) {
  const R = GT_RUNDEN[id]; if (!R || R.rs.ende) return;
  const sc = document.getElementById(R.score);
  if (sc) sc.textContent = (R.rs.n + 1) + (isFinite(R.rs.len) ? ' / ' + R.rs.len : '') + ' · ' + R.rs.richtig + ' richtig';
}
// Fehlerzeile: gegeben → Lösung (russisch, damit der Lautsprecher die Lösung liest)
function gtRundeZeile(frage, loesung) { return { frage: '<span>' + frage + '</span>', loesung: '<span lang="ru">' + htmlEsc(loesung) + '</span>' }; }
function gtScore(c) {
  const el = document.getElementById(c.p + '-score');
  if (el) el.textContent = c.score ? c.score(c.st) : c.st.correct + ' von ' + c.st.done + ' richtig';
}
// Grammatik (10.11.): Lösung automatisch vorlesen – liest, was der Lautsprecher der Aufgabe liest
function gramAutoSpeak(panel) {
  if (!wgState.autoSpeak) return;
  if (typeof panel === 'string') panel = document.getElementById(panel);
  // Quelle ist der (evtl. versteckte) Lautsprecher der sichtbaren Aufgabe – sichtbar ist seit 12.11. der Knopf neben dem Wort
  const btn = panel && [...panel.querySelectorAll('.gt-task-tools button[onclick*="speak"]')].find(b => !b.disabled && b.closest('.gt-task').getClientRects().length);
  if (btn) btn.click();
}
function gtCheck(c) {
  const st = c.st, t = c.task();
  if (!t) return;
  const input = document.getElementById(c.p + '-input');
  const val = input.value.trim().replace(/\s+/g, ' ');
  if (st.answered && (st.lastCorrect || val === st.lastInput)) { gtNext(c); return; }
  if (!val) return;
  st.lastInput = val;
  // jede hinterlegte Variante gilt; eine ohne Tippfehler hat Vorrang
  const alle = gtAnswers(c, t);
  let res = { ok: false, typo: false }, treffer = alle[0];
  for (const a of alle) {
    const r = gramMatch(val, a);
    if (r.ok && (!res.ok || (res.typo && !r.typo))) { res = r; treffer = a; }
  }
  const ok = res.ok;
  input.className = 'conj-input ' + (ok ? 'correct' : 'wrong');
  if (!st.answered) {
    st.done = (st.done || 0) + 1;
    if (ok) st.correct = (st.correct || 0) + 1;
    progressMark(c.srs(t), c.id(t), ok);
    st.rOk = ok;
  }
  const erste = !st.answered;
  st.answered = true;
  st.lastCorrect = ok;
  const andere = alle.filter(a => a !== treffer);
  const auch = andere.length && !c.ohneAuch ? ' (auch: ' + andere.join(', ') + ')' : '';
  document.getElementById(c.p + '-result').innerHTML = (ok
    ? 'Richtig' + (res.typo ? gramTypoNote(treffer) : '') + auch + ' — nochmal „Prüfen“ für ' + (c.weiter || 'die nächste Aufgabe')
    : 'Richtig wäre: ' + partialFeedbackHtml(val, alle[0]) + auch) + (c.extra ? c.extra(t, ok) : '');
  gtScore(c);
  if (c.after) c.after(t, ok);
  if (erste) gramAutoSpeak(input.closest('.grammar-panel'));
}
function gtReveal(c) {
  const st = c.st, t = c.task();
  if (!t) return;
  const answer = gtAnswers(c, t)[0];
  const input = document.getElementById(c.p + '-input');
  input.value = answer;
  input.className = 'conj-input revealed';
  const neu = !st.answered;
  if (neu) { progressSeen(c.srs(t), c.id(t)); st.rOk = false; }
  st.answered = true;
  st.lastCorrect = false;
  st.lastInput = answer;               // nächster Druck auf „Prüfen“ führt weiter
  if (c.extra) document.getElementById(c.p + '-result').innerHTML = c.extra(t, null);
  if (c.after) c.after(t, null);
  if (neu) gramAutoSpeak(input.closest('.grammar-panel'));
  if (neu) gtRateOffer(c.p + '-result', ok => {
    st.done = (st.done || 0) + 1;
    if (ok) st.correct = (st.correct || 0) + 1;
    st.lastCorrect = ok; st.rOk = ok;
    progressMark(c.srs(t), c.id(t), ok);
    gtScore(c);
    if (c.rated) c.rated(t, ok);
  }, () => gtNext(c));
}
function gtNext(c) {
  const t = c.task();
  if (t && !c.st.answered) progressSeen(c.srs(t), c.id(t));
  if (c.runde && gtRundeWeiter(c.runde, t, c.st.answered && c.st.rOk)) return;
  // Zufalls-Werkzeuge: nie zweimal hintereinander genau dieselbe Aufgabe
  const vorher = c.zufall && t ? JSON.stringify(t) : null;
  c.restart();
  for (let i = 0; vorher && i < 5 && JSON.stringify(c.task()) === vorher && !(c.runde && GT_RUNDEN[c.runde].rs.gezwungen); i++) c.restart();
  if (c.runde) { gtRundeAnzeige(c.runde); c.st.rOk = undefined; }
}

// Vergleich für die Grammatikwerkzeuge: exakt, ё=е — und dieselbe
// Tippfehler-Toleranz wie bei den Vokabeln (1 Fehler je 12 Zeichen, max. 3).
// Ein Tippfehler zählt in der Grammatik nur, wenn er im Wortstamm liegt – denn
// geübt wird gerade die Endung. Gleiche Wortzahl; Wörter bis 3 Buchstaben (я, он,
// не, к, нам, им …) müssen genau stimmen; bei längeren Wörtern müssen der erste
// Buchstabe (н-Formen: ему/нему) und die Endung stimmen – die letzten 2 Buchstaben
// bei 4–5 Buchstaben, sonst die letzten 3 –, dazwischen darf 1 Zeichen abweichen.
function gramTypoOk(u, a) {
  const uw = u.split(' '), aw = a.split(' ');
  if (uw.length !== aw.length) return false;
  let abw = 0;
  for (let i = 0; i < aw.length; i++) {
    const w = aw[i], x = uw[i];
    if (w === x) continue;
    if (w.length <= 3 || !x || x[0] !== w[0]) return false;
    const n = w.length <= 5 ? 2 : 3;
    if (x.slice(-n) !== w.slice(-n)) return false;
    if (levenshtein(x.slice(0, -n), w.slice(0, -n)) > 1) return false;
    abw++;
  }
  return abw > 0;
}
function gramMatch(user, answer) {
  const norm = t => normalizeYo(String(t || '').toLowerCase()).replace(/\s+/g, ' ').trim();
  const u = norm(user), a = norm(answer);
  if (!u) return { ok: false, typo: false };
  if (u === a) return { ok: true, typo: false };
  const erlaubt = Math.min(3, Math.max(1, Math.floor(a.length / 12)));
  const d = levenshtein(u, a);
  return (d > 0 && d <= erlaubt && gramTypoOk(u, a)) ? { ok: true, typo: true } : { ok: false, typo: false };
}
// Hinweistext für eine als Tippfehler akzeptierte Eingabe
function gramTypoNote(answer) { return ' (Tippfehler – richtig: „' + answer + '“)'; }

function isSentenceMatch(input, target) {
  const a = normalizeSentenceText(input);
  const b = normalizeSentenceText(target);
  if (a === b) return true;
  const maxDist = Math.max(1, Math.round(b.length / 12));
  return levenshtein(a, b) <= maxDist;
}

// ── Formvarianten für Klick-Distraktoren ────────────────────────
// Aus den kuratierten Grammatiktabellen (Konjugation, Aspekt, Bewegungsverben,
// Substantiv- und Adjektivdeklination) wird eine Zuordnung Form → andere Formen
// desselben Wortes aufgebaut. Sie liefert im Klick-Modus Distraktoren, die sich
// nur in der Endung unterscheiden — also echte Grammatikfallen statt fremder
// Vokabeln. Es werden ausschließlich hinterlegte, real existierende Formen
// verwendet; nichts wird algorithmisch erraten.
let formVariantIndex = null;
// Zusätzlich: Form → Werkzeug + vorzuwählender Eintrag, damit der Satzbau-Diff
// bei einem falschen Wort direkt in die passende Tabelle springen kann.
let formToolIndex = null;

function buildFormVariantIndex() {
  const groups = [];
  formToolIndex = new Map();
  const addGroup = (forms, tool, selectValue) => {
    const clean = [...new Set(forms.filter(f => f && !f.includes(' ')))];
    if (clean.length > 1) groups.push(clean);
    if (tool) clean.forEach(f => {
      const key = normalizeToken(f);
      if (!formToolIndex.has(key)) formToolIndex.set(key, { tool, selectValue });
    });
  };
  Object.entries(conjugationData).forEach(([inf, d]) => {
    addGroup([inf, ...Object.values(d.nonPast || {}), ...Object.values(d.past || {}),
      ...Object.values(d.imperative || {})], 'conjugate', inf);
  });
  Object.entries(aspectData).forEach(([inf, d]) => {
    addGroup([d.pf, ...Object.values(d.nonPast || {}), ...Object.values(d.past || {}),
      ...Object.values(d.imperative || {})], 'conjugate', inf);
  });
  Object.entries(motionData).forEach(([pair, d]) => {
    ['det', 'indet'].forEach(kind => {
      const side = d[kind];
      if (side) addGroup([side.inf, ...Object.values(side.present || {}), ...Object.values(side.past || {})], 'conjugate', side.inf);
    });
  });
  Object.entries(nounDeclensionData).forEach(([noun, d]) => {
    addGroup([...Object.values(d.sg || {}), ...Object.values(d.pl || {})], 'noun', noun);
  });
  Object.entries(declensionData).forEach(([adj, d]) => {
    addGroup([...Object.values(d.masc || {}), ...Object.values(d.fem || {}),
      ...Object.values(d.neut || {}), ...Object.values(d.plural || {})], 'decline', adj);
  });
  const index = new Map();
  groups.forEach(forms => {
    forms.forEach(f => {
      const key = normalizeToken(f);
      const others = forms.filter(o => normalizeToken(o) !== key);
      const prev = index.get(key) || [];
      index.set(key, [...new Set([...prev, ...others])]);
    });
  });
  return index;
}

// Öffnet das Grammatik-Panel zu einer Wortform und wählt den Eintrag vor.
function openGrammarFor(token) {
  if (!formVariantIndex) formVariantIndex = buildFormVariantIndex();
  const hit = formToolIndex.get(normalizeToken(token));
  if (!hit) return;
  openGrammarTable(hit);
}

// Öffnet das Panel zu einem Treffer { tool, selectValue } und wählt ihn vor.
function openGrammarTable(hit) {
  if (!hit) return;
  if (hit.tool === 'conjugate') {
    openConjugate();
    const sel = document.getElementById('conj-verb-select');
    if ([...sel.options].some(o => o.value === hit.selectValue)) sel.value = hit.selectValue;
    renderConjugationTable();
  } else if (hit.tool === 'motion') {
    openMotionPairFor(hit.selectValue);
  } else if (hit.tool === 'noun') {
    openNounDecline();
    const sel = document.getElementById('noun-select');
    if ([...sel.options].some(o => o.value === hit.selectValue)) sel.value = hit.selectValue;
    renderNounTable();
  } else if (hit.tool === 'decline') {
    openDecline();
    const sel = document.getElementById('decl-adj-select');
    if ([...sel.options].some(o => o.value === hit.selectValue)) sel.value = hit.selectValue;
    renderDeclensionTable();
  }
}

// Liefert zu einem Token andere Formen desselben Wortes (leer, wenn unbekannt).
function getFormVariants(token) {
  if (!formVariantIndex) formVariantIndex = buildFormVariantIndex();
  return formVariantIndex.get(normalizeToken(token)) || [];
}

function ruMcDisplay(w) {
  // reine Schreibvarianten (идти/ходить ohne Leerzeichen) nicht anzeigen —
  // sie werden nur beim Antwortvergleich akzeptiert
  const teile = w.ru.split(' / ');
  const alt = (w.ruAlt || []).filter(a => a.replace(/\s+/g, '') !== w.ru.replace(/\s+/g, '') && !teile.includes(a));
  return alt.length ? w.ru + ' (' + alt.join(', ') + ')' : w.ru;
}

function renderMC() {
  const allWords = Object.keys(vocab).flatMap(cat => getAllWordsOfCat(cat));
  const useRu = quizDirection === 'de-ru';
  // richtige Antwort: bei RU→DE die erste deutsche Übersetzung, bei DE→RU das russische Wort
  const correctText = useRu ? currentWord.ru : currentWord.de[0];
  const correctDisplay = useRu ? (cardRu(currentWord) !== currentWord.ru ? cardRu(currentWord) : ruMcDisplay(currentWord)) : currentWord.de[0];
  // 3 zufällige, eindeutige Distraktoren (keine Wortdopplungen, kein Treffer mit der richtigen Antwort).
  // Wichtig: kein Distraktor darf eine deutsche Übersetzung mit dem gesuchten Wort
  // teilen — sonst tauchen bei Synonym-Paaren (болельщик/фанат = "Fan",
  // масло = "Butter"/"Öl" vs. andere Öl-Wörter) zwei "richtige" Optionen auf,
  // von denen nur eine akzeptiert würde.
  const currentDeSet = new Set(currentWord.de.map(x => stripClarification(x).toLowerCase()));
  const sharesTranslation = w => w.de.some(dv => currentDeSet.has(stripClarification(dv).toLowerCase()));
  const usedTexts = new Set([correctText.toLowerCase()]);
  const distractors = [];
  // Distraktoren bevorzugt aus derselben Kategorie ziehen — thematisch fremde
  // Optionen ("клубника" neben "Regierung") verraten sonst die Antwort. Erst
  // wenn die eigene Kategorie nicht genug hergibt, wird global aufgefüllt.
  const ownCat = getWordCategory(currentWord);
  const pools = [allWords.filter(w => getWordCategory(w) === ownCat), allWords];
  for (const pool of pools) {
    if (distractors.length === 3) break;
    const shuffled = pool.filter(w => w.ru !== currentWord.ru && !sharesTranslation(w)).sort(() => Math.random() - 0.5);
    for (const w of shuffled) {
      const text = useRu ? w.ru : w.de[0];
      if (usedTexts.has(text.toLowerCase())) continue;
      usedTexts.add(text.toLowerCase());
      distractors.push({ match: text, display: useRu ? (cardRu(w) !== w.ru ? cardRu(w) : ruMcDisplay(w)) : text });
      if (distractors.length === 3) break;
    }
  }
  // 4 Optionen mischen (match = Vergleichstext, display = Anzeigetext mit evtl. ruAlt in Klammern)
  const optionPairs = [{ match: correctText, display: correctDisplay }, ...distractors].sort(() => Math.random() - 0.5);
  mcOptions = optionPairs.map(o => o.match);
  const grid = document.getElementById('mc-grid');
  grid.classList.add('visible');
  optionPairs.forEach((opt, i) => {
    const btn = document.getElementById('mc-' + i);
    btn.textContent = opt.display;
    btn.lang = useRu ? 'ru' : 'de';
    btn.className = 'mc-btn';
    btn.disabled = false;
  });
}

function checkMC(idx) {
  if (answered) return;
  answered = true;
  const useRu = quizDirection === 'de-ru';
  const chosen = mcOptions[idx];
  const isCorrect = useRu ? chosen.toLowerCase() === currentWord.ru.toLowerCase() : currentWord.de.some(d => d.toLowerCase() === chosen.toLowerCase());
  if (!isCorrect) noteFehlantwort(currentWord, chosen);
  updateScore(currentWord, isCorrect);
  const card = document.getElementById('word-card');
  const banner = document.getElementById('result-banner');
  const icon = document.getElementById('banner-icon');
  const bannerText = document.getElementById('banner-text');
  // Alle Buttons sperren, richtige hervorheben
  mcOptions.forEach((opt, i) => {
    const btn = document.getElementById('mc-' + i);
    btn.disabled = true;
    const isRight = useRu ? opt.toLowerCase() === currentWord.ru.toLowerCase() : currentWord.de.some(d => d.toLowerCase() === opt.toLowerCase());
    if (isRight) btn.className = 'mc-btn reveal';
    else if (i === idx) btn.className = 'mc-btn wrong';
  });
  renderTranscription(true);
  document.getElementById('speak-btn').style.display = '';
  speakAnswerAuto();
  const summaryText = useRu ? getDeDisplay(currentWord) + ' = ' + cardRu(currentWord) : cardRu(currentWord) + ' = ' + getDeDisplay(currentWord);
  if (isCorrect) {
    correct++; streak++;
    card.className = 'correct';
    icon.className = 'ti ti-circle-check';
    bannerText.textContent = 'Richtig! ' + summaryText;
    banner.className = 'correct';
  } else {
    wrong++; streak = 0; noteSessionWrong(currentWord);
    card.className = 'wrong';
    icon.className = 'ti ti-circle-x';
    bannerText.textContent = 'Nicht ganz! ' + summaryText;
    banner.className = 'wrong';
  }
  updateProgress();
  document.getElementById('next-btn').style.display = 'block';
}

// Zeigt die Lösung, ohne dass geantwortet wurde. Zählt als Fehler, weil das
// Wort nicht gewusst wurde.
function revealCurrentWord() {
  if (answered || !currentWord) return;
  answered = true;
  const useRu = quizDirection === 'de-ru';
  const correctDisplay = useRu ? cardRu(currentWord) : getDeDisplay(currentWord);
  updateScore(currentWord, false);
  wrong++; streak = 0; noteSessionWrong(currentWord);
  renderTranscription(true);
  document.getElementById('speak-btn').style.display = '';
  speakAnswerAuto();
  document.getElementById('word-card').className = 'wrong';
  document.getElementById('banner-icon').className = 'ti ti-eye';
  document.getElementById('banner-text').textContent = 'Aufgelöst — zählt als nicht gewusst';
  document.getElementById('result-banner').className = 'wrong';
  document.getElementById('correct-reveal-text').textContent = correctDisplay;
  document.getElementById('correct-reveal').className = 'wrong';
  document.getElementById('correct-reveal').style.display = 'block';
  document.querySelectorAll('#mc-grid .mc-btn').forEach(b => b.disabled = true);
  document.getElementById('next-btn').style.display = 'block';
  updateProgress();
}
// Wischgesten auf dem Handy: nach links = nächstes Wort, nach rechts = auflösen
(function setupCardSwipe() {
  const wrap = document.getElementById('card-wrap');
  if (!wrap) return;
  let x0 = null, y0 = null;
  wrap.addEventListener('touchstart', e => {
    if (e.touches.length !== 1) { x0 = null; return; }
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
  }, { passive: true });
  wrap.addEventListener('touchend', e => {
    if (x0 === null) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - x0, dy = t.clientY - y0;
    x0 = null;
    if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    if (dx < 0) { nextWord(); return; }
    // Im Aufdecken-Modus dreht Wischen nach rechts die Karte um, statt die
    // Lösung als Fehler zu werten
    if (quizMode === 'flip') flipReveal(); else revealCurrentWord();
  }, { passive: true });
})();

function levenshtein(a, b) {
  const m = a.length, n = b.length;
  const dp = Array.from({length: m+1}, (_, i) => Array.from({length: n+1}, (_, j) => i === 0 ? j : j === 0 ? i : 0));
  for (let i = 1; i <= m; i++)
    for (let j = 1; j <= n; j++)
      dp[i][j] = a[i-1] === b[j-1] ? dp[i-1][j-1] : 1 + Math.min(dp[i-1][j], dp[i][j-1], dp[i-1][j-1]);
  return dp[m][n];
}

function isNumeric(s) {
  return /^\d+$/.test(s.trim());
}
// Liefert die anzuzeigende deutsche Form eines Worts: bei Zahlen nur die
// Ziffernschreibweise (z.B. "837"), sonst alle Bedeutungen mit " / " verbunden
// (z.B. "lieben / mögen"). Verhindert, dass bei Zahlen zusätzlich die
// ausgeschriebene Form (z.B. "achthundertsiebenunddreißig") angezeigt wird.
function getDeDisplay(word) {
  if (word.de.length > 1 && isNumeric(word.de[0])) return word.de[0];
  return word.de.join(' / ');
}
// Entfernt Klammer-Zusätze wie "(Fragepartikel)" oder "(Plural)" nur für den Abgleich der Eingabe,
// damit z. B. bei "ob (Fragepartikel)" die reine Eingabe "ob" als richtig gilt.
function stripClarification(s) {
  return s.replace(/\s*\([^)]*\)\s*/g, ' ').replace(/\s+/g, ' ').trim();
}
// ё und е werden beim Antwort-Vergleich gleichgesetzt: im Russischen ist es
// gängige Praxis, е statt ё zu tippen (лед für лёд, желтый für жёлтый) —
// das soll weder als Fehler noch als Tippfehler gewertet werden.
function normalizeYo(s) {
  return s.trim().toLowerCase().replace(/ё/g, 'е');
}
// Lookup-Sets aller im Trainer bekannten Wörter, getrennt nach Sprache
// (russisch = kyrillisch, deutsch = lateinisch). Einmalig aufgebaut. Damit
// erkennt isFuzzyMatch, ob eine Fast-Tippfehler-Eingabe in Wahrheit ein
// ANDERES echtes Wort ist — solche Eingaben gelten dann als falsch.
let _knownRu = null, _knownDe = null;
function buildKnownWordSets() {
  _knownRu = new Set(); _knownDe = new Set();
  Object.keys(vocab).forEach(cat => getAllWordsOfCat(cat).forEach(w => {
    [w.ru, ...(w.ruAlt || [])].forEach(r => _knownRu.add(normalizeYo(stripClarification(r).toLowerCase())));
    (w.de || []).forEach(d => _knownDe.add(normalizeYo(stripClarification(d).toLowerCase())));
  }));
}
function isKnownOtherWord(input, answer) {
  if (!_knownRu) buildKnownWordSets();
  const a = normalizeYo(input.toLowerCase());
  const isCyr = /[а-яё]/i.test(answer);
  const set = isCyr ? _knownRu : _knownDe;
  return set.has(a);   // Eingabe ist exakt ein bekanntes Wort
}

function isFuzzyMatch(input, answer) {
  const a = normalizeYo(input);
  const b = normalizeYo(answer);
  if (a === b) return true;
  // Keine Fuzzy-Toleranz wenn Eingabe oder Antwort eine reine Zahl ist
  if (isNumeric(a) || isNumeric(b)) return false;
  // Keine Fuzzy-Toleranz bei sehr kurzen Woertern (<=3 Zeichen) – zu viele Verwechslungen
  // z.B. da/dva, on/ona, ty/my/vy waeren sonst faelschlicherweise korrekt
  if (b.length <= 3) return false;
  // Ist die Eingabe exakt ein ANDERES bekanntes Wort des Trainers, gilt sie als
  // falsch — auch wenn sie nur wenige Buchstaben abweicht (z.B. „wegen" statt
  // gesuchtem „wessen"). Sonst würde die Tippfehler-Toleranz eine echte
  // Verwechslung durchgehen lassen.
  if (isKnownOtherWord(input, answer)) return false;
  // Toleranz: 1 Tippfehler bei 4 Zeichen, 2 Tippfehler bei 5-7 Zeichen,
  // 3 Tippfehler ab 8 Zeichen
  const maxDist = b.length === 4 ? 1 : (b.length <= 7 ? 2 : 3);
  return levenshtein(a, b) <= maxDist;
}

// DE→RU-Freitext: prüft, ob die Eingabe ein ANDERES Vokabel-Wort ist, das
// mindestens eine deutsche Übersetzung mit dem gesuchten Wort teilt (z.B.
// фанат statt болельщик bei "Fan"). Solche Antworten sind inhaltlich richtig
// und werden akzeptiert — mit Hinweis, welches Wort eigentlich gesucht war.
// Exakte Treffer haben Vorrang vor Fuzzy-Treffern.
function findAcceptableSynonym(userInput, word) {
  const deSet = new Set(word.de.map(x => stripClarification(x).toLowerCase()));
  const allWords = Object.keys(vocab).flatMap(cat => getAllWordsOfCat(cat));
  let fuzzyHit = null;
  for (const w of allWords) {
    if (w.ru === word.ru) continue;
    if (!w.de.some(dv => deSet.has(stripClarification(dv).toLowerCase()))) continue;
    const cands = [w.ru, ...(w.ruAlt || [])];
    if (cands.some(c => normalizeYo(userInput) === normalizeYo(stripClarification(c)))) return w;
    if (!fuzzyHit && cands.some(c => isFuzzyMatch(userInput, stripClarification(c)))) fuzzyHit = w;
  }
  return fuzzyHit;
}

// „Deine Antwort: ~~Beispel~~ → Bei[s]piel“ – die nächstliegende richtige Lösung, die
// Buchstaben, die in der Eingabe fehlen oder anders sind, hervorgehoben
function htmlEsc(t) { return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function answerDiffHtml(user, target) {
  const a = [...user.toLowerCase()], b = [...target], bl = b.map(c => c.toLowerCase());
  const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
  for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--)
    L[i][j] = a[i] === bl[j] || (a[i] === 'е' && bl[j] === 'ё') ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, out = '';
  while (j < b.length) {
    if (i < a.length && (a[i] === bl[j] || (a[i] === 'е' && bl[j] === 'ё'))) { out += htmlEsc(b[j]); i++; j++; }
    else if (i < a.length && L[i + 1][j] >= L[i][j + 1]) i++;
    else { out += '<mark>' + htmlEsc(b[j]) + '</mark>'; j++; }
  }
  return out;
}
function showAnswerDiff(user, targets) {
  const sd = document.getElementById('sentence-diff'); if (!sd) return;
  const opts = targets.map(t => stripClarification(t)).filter(Boolean);
  const best = opts.map(t => [t, levenshtein(normalizeYo(user.toLowerCase()), normalizeYo(t.toLowerCase()))]).sort((x, y) => x[1] - y[1])[0];
  if (!best) return;
  document.getElementById('sentence-diff-label').textContent = 'Deine Antwort';
  document.getElementById('sentence-diff-text').innerHTML = '<del>' + htmlEsc(user) + '</del> → <span class="ans-diff">' + answerDiffHtml(user, best[0]) + '</span>';
  sd.classList.add('visible'); sd.style.display = '';
}
async function checkAnswer() {
  if (answered || !currentWord) return;
  const userInput = document.getElementById('answer-input').value.trim();
  if (!userInput) return;
  answered = true;
  // Satzbau-Diff im normalen Vokabelmodus nie anzeigen (könnte sonst nachhängen)
  const _sd = document.getElementById('sentence-diff');
  if (_sd) { _sd.classList.remove('visible'); _sd.style.display = 'none'; }
  const useRu = quizDirection === 'de-ru';
  let isCorrect, isTypo, correctDisplay, summaryText, matchedAnswerForTypo, synonymWord = null;
  if (useRu) {
    const ruCandidates = [currentWord.ru, ...(currentWord.ruAlt || [])];
    isCorrect = ruCandidates.some(c => isFuzzyMatch(userInput, stripClarification(c)));
    isTypo = isCorrect && !ruCandidates.some(c => normalizeYo(userInput) === normalizeYo(stripClarification(c)));
    correctDisplay = cardRu(currentWord);
    summaryText = getDeDisplay(currentWord) + ' = ' + cardRu(currentWord);
    if (!isCorrect) {
      // Eingabe könnte ein anderes Wort mit derselben deutschen Übersetzung sein
      // (Synonym-Paare wie болельщик/фанат) — das zählt als richtig.
      synonymWord = findAcceptableSynonym(userInput, currentWord);
      if (synonymWord) {
        isCorrect = true;
        const synCandidates = [synonymWord.ru, ...(synonymWord.ruAlt || [])];
        isTypo = !synCandidates.some(c => normalizeYo(userInput) === normalizeYo(stripClarification(c)));
        summaryText = getDeDisplay(currentWord) + ' = ' + synonymWord.ru + ' · gesucht war: „' + currentWord.ru + '“';
      }
    }
  } else {
    const matchedAnswer = currentWord.de.find(a => isFuzzyMatch(userInput, stripClarification(a)));
    isCorrect = !!matchedAnswer;
    isTypo = isCorrect && matchedAnswer && normalizeYo(userInput) !== normalizeYo(stripClarification(matchedAnswer));
    correctDisplay = getDeDisplay(currentWord);
    summaryText = cardRu(currentWord) + ' = ' + getDeDisplay(currentWord);
    matchedAnswerForTypo = matchedAnswer ? stripClarification(matchedAnswer) : matchedAnswer;
  }
  if (!isCorrect) noteFehlantwort(currentWord, userInput);
  updateScore(currentWord, isCorrect);
  const card = document.getElementById('word-card');
  const banner = document.getElementById('result-banner');
  const input = document.getElementById('answer-input');
  const icon = document.getElementById('banner-icon');
  const bannerText = document.getElementById('banner-text');
  renderTranscription(true);
  document.getElementById('speak-btn').style.display = '';
  speakAnswerAuto();
  if (isCorrect) {
    correct++; streak++; updateSessionButton();
    card.className = 'correct'; input.className = 'correct';
    icon.className = 'ti ti-circle-check';
    const typoCorrectText = useRu ? (synonymWord ? synonymWord.ru : currentWord.ru) : matchedAnswerForTypo;
    const typoHint = isTypo ? ` (Tippfehler – richtig: „${typoCorrectText}“)` : '';
    bannerText.textContent = 'Richtig! ' + summaryText + typoHint;
    banner.className = 'correct';
    document.getElementById('next-btn').style.display = 'block';
    document.getElementById('correct-reveal-text').textContent = correctDisplay;
    document.getElementById('correct-reveal').className = 'correct';
    document.getElementById('correct-reveal').style.display = 'block';
  } else {
    wrong++; streak = 0; noteSessionWrong(currentWord);
    card.className = 'wrong'; input.className = 'wrong';
    icon.className = 'ti ti-circle-x';
    bannerText.textContent = 'Nicht ganz!';
    banner.className = 'wrong';
    showAnswerDiff(userInput, useRu ? [currentWord.ru, ...(currentWord.ruAlt || [])] : currentWord.de);
    document.getElementById('correct-reveal-text').textContent = correctDisplay;
    document.getElementById('correct-reveal').className = 'wrong';
    document.getElementById('correct-reveal').style.display = 'block';
    document.getElementById('next-btn').style.display = 'block';
  }
}



// ── Dark Mode ──────────────────────────────────────────────
function applyThemeButton() {
  const m = themeMode();
  document.querySelectorAll('#theme-seg button').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
// Russische Schrift: 'serif' (Literata, Standard) | 'sans' (Noto Sans wie die Bedienung)
const RU_FONT_KEY = 'vokabeltrainer-ru-font';
function ruFontMode() { try { return localStorage.getItem(RU_FONT_KEY) === 'sans' ? 'sans' : 'serif'; } catch (e) { return 'serif'; } }
function setRuFont(mode) {
  try { if (mode === 'sans') localStorage.setItem(RU_FONT_KEY, 'sans'); else localStorage.removeItem(RU_FONT_KEY); } catch (e) {}
  applyRuFont();
}
// Größe der Lernkarte: automatisch (wächst mit dem Fenster), groß, sehr groß – nur am PC (ab 701 px)
const CARD_SIZE_KEY = 'vokabeltrainer-card-size';
function cardSizeMode() { try { const v = localStorage.getItem(CARD_SIZE_KEY); return v === 'gross' || v === 'sehrgross' ? v : 'auto'; } catch (e) { return 'auto'; } }
function setCardSize(mode) {
  try { if (mode === 'gross' || mode === 'sehrgross') localStorage.setItem(CARD_SIZE_KEY, mode); else localStorage.removeItem(CARD_SIZE_KEY); } catch (e) {}
  applyCardSize();
}
function applyCardSize() {
  const m = cardSizeMode();
  if (m === 'auto') document.documentElement.removeAttribute('data-cardsize'); else document.documentElement.setAttribute('data-cardsize', m);
  document.querySelectorAll('#cardsize-seg button').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
try { applyCardSize(); } catch (e) {}
function applyRuFont() {
  const m = ruFontMode();
  if (m === 'sans') document.documentElement.setAttribute('data-rufont', 'sans'); else document.documentElement.removeAttribute('data-rufont');
  document.querySelectorAll('#rufont-seg button').forEach(b => { const on = b.dataset.mode === m; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
// Farbschema: 'light' | 'dark' | 'system' (= kein Eintrag, folgt dem Gerät)
function themeMode() {
  let s = null; try { s = localStorage.getItem('vokabeltrainer-theme'); } catch (e) {}
  return s === 'dark' || s === 'light' ? s : 'system';
}
const THEME_MQ = window.matchMedia ? window.matchMedia('(prefers-color-scheme: dark)') : null;
function setThemeMode(mode) {
  try {
    if (mode === 'light' || mode === 'dark') localStorage.setItem('vokabeltrainer-theme', mode);
    else localStorage.removeItem('vokabeltrainer-theme');
  } catch (e) { console.warn('Sprachtool: Theme-Einstellung konnte nicht gespeichert werden.', e); }
  const theme = mode === 'light' || mode === 'dark' ? mode : (THEME_MQ && THEME_MQ.matches ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
  applyThemeButton(theme);
}
if (THEME_MQ && THEME_MQ.addEventListener) THEME_MQ.addEventListener('change', () => { if (themeMode() === 'system') setThemeMode('system'); });
applyThemeButton(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');

// ── Audio / Aussprache ─────────────────────────────────────────
const AUDIO_SUPPORTED = typeof window.speechSynthesis !== 'undefined';
const AUTOPLAY_STORAGE_KEY = 'vokabeltrainer-autoplay';
let autoplayAudio = true;
let russianVoice = null;

// ── Übungsrichtung (RU→DE / DE→RU) ──────────────────────────────
const DIRECTION_STORAGE_KEY = 'vokabeltrainer-direction';
let quizDirection = 'ru-de';
function updateCardModeIndicator() {
  const el = document.getElementById('card-mode-indicator');
  if (!el) return;
  if (quizDirection === 'de-ru') {
    el.textContent = 'DE → RU';
    el.className = 'de-ru';
  } else {
    el.textContent = '';
    el.className = '';
  }
}
function setDirection(dir) {
  setTimeout(updateCyrKeyboard, 0);
  quizDirection = dir;
  switchScoresDir(dir);   // jede Richtung hat ihren eigenen Übungsstand
  updateProgress();
  document.getElementById('dir-btn-ru-de').classList.toggle('active', dir === 'ru-de');
  document.getElementById('dir-btn-de-ru').classList.toggle('active', dir === 'de-ru');
  updateCardModeIndicator();
  try { localStorage.setItem(DIRECTION_STORAGE_KEY, dir); }
  catch (e) { console.warn('Sprachtool: Richtung konnte nicht gespeichert werden.', e); }
  nextWord();
}

// ── Hörmodus ─────────────────────────────────────────────────────
// Stub (Schalter entfernt)

// Stimmenwahl je Gerät (Einstellungen → Aussprache): gespeichert wird die voiceURI der Stimme.
// Fehlt die gewählte Stimme (anderes Gerät, deinstalliert), gilt die erste passende.
const VOICE_KEYS = { ru: 'vokabeltrainer-voice-ru', de: 'vokabeltrainer-voice-de' };
function voicesFor(lang) {
  if (!AUDIO_SUPPORTED) return [];
  try { return speechSynthesis.getVoices().filter(v => v && v.lang && v.lang.toLowerCase().replace('_', '-').startsWith(lang)); } catch (e) { return []; }
}
function savedVoiceUri(lang) { try { return localStorage.getItem(VOICE_KEYS[lang]) || ''; } catch (e) { return ''; } }
function chooseVoice(lang) {
  const list = voicesFor(lang), uri = savedVoiceUri(lang);
  return (uri && list.find(v => v.voiceURI === uri || v.name === uri)) || list[0] || null;
}
function pickRussianVoice() {
  if (!AUDIO_SUPPORTED) return;
  // gewählte oder erste ru-Stimme; sonst bleibt null und wir sprechen mit lang='ru-RU'
  russianVoice = chooseVoice('ru');
  if (typeof fillVoiceSelects === 'function') fillVoiceSelects();
}
const VOICE_SAMPLE = { ru: 'Привет! Как дела?', de: 'Hallo, wie geht es dir?' };
function voiceSample(lang) {
  if (lang === 'ru') { pickRussianVoice(); speak(VOICE_SAMPLE.ru); }
  else { pickGermanVoice(); try { speechSynthesis.cancel(); } catch (e) {} speakHoertrainer(VOICE_SAMPLE.de, 'de-DE', germanVoice, () => {}, speakRate); }
}
function setVoice(lang, uri) {
  try { if (uri) localStorage.setItem(VOICE_KEYS[lang], uri); else localStorage.removeItem(VOICE_KEYS[lang]); } catch (e) {}
  if (lang === 'ru') pickRussianVoice(); else pickGermanVoice();
  voiceSample(lang);
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
// „Microsoft Irina - Russian (Russia)“ → „Microsoft Irina“ (die Sprache steht schon in der Zeile)
function voiceLabel(v) { return String(v.name).replace(/\s+-\s+[^-]*\([^)]*\)\s*$/, '') + (v.localService === false ? ' · online' : ''); }
// Auswahlfelder füllen (beim Öffnen der Einstellungen und wenn der Browser Stimmen nachlädt)
function fillVoiceSelects() {
  let wenige = false;
  ['ru', 'de'].forEach(lang => {
    const sel = document.getElementById('voice-' + lang + '-select'); if (!sel) return;
    const list = voicesFor(lang), cur = chooseVoice(lang), uri = savedVoiceUri(lang);
    sel.innerHTML = '';
    const auto = document.createElement('option'); auto.value = ''; auto.textContent = list.length ? 'Automatisch (' + voiceLabel(list[0]) + ')' : 'keine Stimme gefunden'; sel.appendChild(auto);
    list.forEach(v => { const o = document.createElement('option'); o.value = v.voiceURI || v.name; o.textContent = voiceLabel(v); sel.appendChild(o); });
    sel.value = uri && cur && (cur.voiceURI === uri || cur.name === uri) ? (cur.voiceURI || cur.name) : '';
    sel.disabled = list.length < 2;
    if (list.length < 2) wenige = true;
  });
  if (typeof fillVoice2Select === 'function') fillVoice2Select();   // zweite Stimme für Dialoge (29.11.)
  const hint = document.getElementById('voice-hint');
  if (hint) {
    hint.hidden = !wenige;
    hint.textContent = /Android/i.test(navigator.userAgent)
      ? 'Am Handy zeigt der Browser meist nur eine Stimme je Sprache. Stimme wechseln: Android-Einstellungen → System → Sprachen → Sprachausgabe → Zahnrad bei der Engine → Sprachdaten installieren → Russisch (bei Samsung unter „Allgemeine Verwaltung“).'
      : 'Weitere Stimmen unter Windows: Einstellungen → Zeit und Sprache → Sprache → Russisch bzw. Deutsch → Sprachoptionen → Sprachausgabe. Danach den Browser neu starten.';
  }
}
let ruVoiceWarned = false;
// Vorlese-Tempo für die Vokabelkarte (Menü → Vorlese-Tempo)
const SPEAK_RATE_KEY = 'vokabeltrainer-speak-rate';
let speakRate = 0.9;
try { const v = parseFloat(localStorage.getItem(SPEAK_RATE_KEY)); if (v >= 0.5 && v <= 1.5) speakRate = v; } catch (e) {}
function setSpeakRate(value) {
  const v = parseFloat(value);
  speakRate = (v >= 0.5 && v <= 1.5) ? v : 0.9;
  try { localStorage.setItem(SPEAK_RATE_KEY, String(speakRate)); } catch (e) { console.warn('Sprachtool: Vorlese-Tempo konnte nicht gespeichert werden.', e); }
  if (currentWord && quizDirection === 'ru-de') speak(cardRu(currentWord));
}
function applySpeakRateSelect() {
  const el = document.getElementById('speakrate-select');
  if (el) el.value = String(speakRate);
}
function speak(text, rate) {
  if (!AUDIO_SUPPORTED || !text) return;
  try {
    // Stimmen können beim ersten Aufruf noch nicht geladen sein — dann erneut holen
    if (!russianVoice) pickRussianVoice();
    speechSynthesis.cancel();
    // Zusammengefasste Karten (идти / ходить) als zwei Wörter mit Pause lesen
    const utter = new SpeechSynthesisUtterance(String(text).replace(/ \/ /g, ', '));
    utter.lang = 'ru-RU';
    if (russianVoice) utter.voice = russianVoice;
    utter.rate = rate || speakRate;
    const btn = document.getElementById('speak-btn');
    utter.onstart = () => { if (btn) btn.classList.add('speaking'); };
    utter.onend = () => { if (btn) btn.classList.remove('speaking'); };
    utter.onerror = (e) => {
      if (btn) btn.classList.remove('speaking');
      // Manche Browser lösen 'not-allowed' aus, bis eine Nutzeraktion stattfand — dann still.
      if (e && e.error && e.error !== 'canceled' && e.error !== 'interrupted' && !ruVoiceWarned) {
        ruVoiceWarned = true;
        console.warn('Sprachtool: Sprachausgabe fehlgeschlagen (' + e.error + ').');
      }
    };
    // Hinweis nur einmal, wenn gar keine russische Stimme im System vorhanden ist
    if (!russianVoice && !ruVoiceWarned) {
      const all = speechSynthesis.getVoices();
      if (all.length && !all.some(v => v.lang && v.lang.toLowerCase().startsWith('ru'))) {
        ruVoiceWarned = true;
        console.warn('Sprachtool: Keine russische Sprachstimme im System/Browser gefunden. ' +
          'Die Aussprache wird mit der Standardstimme versucht und klingt evtl. falsch. ' +
          'Für korrekte russische Aussprache eine russische TTS-Stimme im Betriebssystem installieren.');
      }
    }
    speechSynthesis.speak(utter);
    // Chrome pausiert die Warteschlange gelegentlich nach cancel() — anstoßen:
    if (speechSynthesis.paused) { try { speechSynthesis.resume(); } catch (e) {} }
  } catch (e) { console.warn('Sprachtool: Sprachausgabe-Fehler.', e); }
}
function speakCurrentWord() {
  if (currentWord) speak(cardRu(currentWord));
}
function toggleAutoplay() {
  autoplayAudio = document.getElementById('autoplay-toggle').checked;
  try { localStorage.setItem(AUTOPLAY_STORAGE_KEY, autoplayAudio ? '1' : '0'); } catch (e) { console.warn('Sprachtool: Audio-Einstellung konnte nicht gespeichert werden.', e); }
}
(function initDirection() {
  try {
    const saved = localStorage.getItem(DIRECTION_STORAGE_KEY);
    if (saved === 'de-ru' || saved === 'ru-de') quizDirection = saved;
  } catch (e) {}
  document.getElementById('dir-btn-ru-de').classList.toggle('active', quizDirection === 'ru-de');
  document.getElementById('dir-btn-de-ru').classList.toggle('active', quizDirection === 'de-ru');
  updateCardModeIndicator();
})();
// Barrierefreiheit: Dialoge als solche auszeichnen, Felder ohne Beschriftung benennen
// ── Seitenleiste in der Breite verstellbar ──────────────────────
// Am rechten Rand ziehen (Maus, Stift, Finger) oder mit ←/→ auf dem fokussierten Griff;
// Doppelklick oder Pos1 stellt die Standardbreite wieder her. Gespeichert wird die Breite
// in Pixeln, beim Laden auf den erlaubten Bereich begrenzt.
const SIDEBAR_WIDTH_KEY = 'vokabeltrainer-sidebar-width';
const SIDEBAR_W_DEFAULT = 260, SIDEBAR_W_MIN = 160;
function sidebarMaxWidth() { return Math.round(Math.max(SIDEBAR_W_DEFAULT, Math.min(480, window.innerWidth * 0.45))); }
function setSidebarWidth(px, save) {
  const sb = document.getElementById('sidebar');
  const rz = document.getElementById('sidebar-resizer');
  if (!sb) return;
  const w = Math.round(Math.min(sidebarMaxWidth(), Math.max(SIDEBAR_W_MIN, Number(px) || SIDEBAR_W_DEFAULT)));
  sb.style.setProperty('--sidebar-w', w + 'px');
  if (rz) { rz.setAttribute('aria-valuenow', w); rz.setAttribute('aria-valuemin', SIDEBAR_W_MIN); rz.setAttribute('aria-valuemax', sidebarMaxWidth()); }
  if (save) {
    try { if (w === SIDEBAR_W_DEFAULT) localStorage.removeItem(SIDEBAR_WIDTH_KEY); else localStorage.setItem(SIDEBAR_WIDTH_KEY, String(w)); } catch (e) {}
  }
  return w;
}
function savedSidebarWidth() {
  try { const v = parseInt(localStorage.getItem(SIDEBAR_WIDTH_KEY), 10); return Number.isFinite(v) ? v : SIDEBAR_W_DEFAULT; } catch (e) { return SIDEBAR_W_DEFAULT; }
}
(function initSidebarResizer() {
  const sb = document.getElementById('sidebar');
  const rz = document.getElementById('sidebar-resizer');
  if (!sb || !rz) return;
  setSidebarWidth(savedSidebarWidth(), false);
  let start = null;
  rz.addEventListener('pointerdown', e => {
    if (e.button !== 0) return;
    e.preventDefault();
    start = { x: e.clientX, w: sb.getBoundingClientRect().width };
    try { rz.setPointerCapture(e.pointerId); } catch (err) {}
    document.body.classList.add('sidebar-ziehen');
  });
  rz.addEventListener('pointermove', e => { if (start) setSidebarWidth(start.w + e.clientX - start.x, false); });
  const ende = () => {
    if (!start) return;
    start = null;
    document.body.classList.remove('sidebar-ziehen');
    setSidebarWidth(sb.getBoundingClientRect().width, true);
  };
  rz.addEventListener('pointerup', ende);
  rz.addEventListener('pointercancel', ende);
  rz.addEventListener('dblclick', () => setSidebarWidth(SIDEBAR_W_DEFAULT, true));
  rz.addEventListener('keydown', e => {
    const w = sb.getBoundingClientRect().width;
    if (e.key === 'ArrowRight') setSidebarWidth(w + 16, true);
    else if (e.key === 'ArrowLeft') setSidebarWidth(w - 16, true);
    else if (e.key === 'Home') setSidebarWidth(SIDEBAR_W_DEFAULT, true);
    else return;
    e.preventDefault(); e.stopPropagation();
  });
  // kleineres Fenster: gespeicherte Breite wieder in den erlaubten Bereich holen
  window.addEventListener('resize', () => setSidebarWidth(savedSidebarWidth(), false));
})();
// ── Breite der Arbeitsbereiche (PC) ──────────────────────────────
// Griff am rechten Rand von Lernbereich, Grammatik und Hören: Ziehen ändert die Breite (der Bereich
// bleibt mittig, wächst also nach beiden Seiten), Doppelklick oder Pos1 = automatische Breite.
// Gespeichert je Ansicht; am Handy gibt es keinen Griff.
const AREA_WIDTH = { vocab: { id: 'inner', key: 'vokabeltrainer-width-vocab', min: 420 }, grammar: { id: 'grammar-view', key: 'vokabeltrainer-width-grammar', min: 480 }, listening: { id: 'listening-view', key: 'vokabeltrainer-width-listening', min: 420 }, reading: { id: 'reading-view', key: 'vokabeltrainer-width-reading', min: 420 } };
function areaMaxWidth() { const mc = document.getElementById('main-content'); if (!mc) return 1600; const cs = getComputedStyle(mc); return Math.max(420, Math.floor(mc.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight))); }
function areaWideAllowed() { return window.matchMedia('(min-width: 701px) and (hover: hover)').matches; }
function setAreaWidth(view, px, save) {
  const a = AREA_WIDTH[view]; const el = a && document.getElementById(a.id); if (!el) return 0;
  if (px == null || !areaWideAllowed()) {
    el.style.maxWidth = ''; el.classList.remove('area-custom');
    if (save) { try { localStorage.removeItem(a.key); } catch (e) {} }
  } else {
    const w = Math.round(Math.min(areaMaxWidth(), Math.max(a.min, Number(px))));
    el.style.maxWidth = w + 'px'; el.classList.add('area-custom');
    if (save) { try { localStorage.setItem(a.key, String(w)); } catch (e) {} }
  }
  const g = el.querySelector(':scope > .area-grip'); if (g) g.setAttribute('aria-valuenow', Math.round(el.getBoundingClientRect().width));
  return Math.round(el.getBoundingClientRect().width);
}
function savedAreaWidth(view) { try { const v = parseInt(localStorage.getItem(AREA_WIDTH[view].key), 10); return Number.isFinite(v) ? v : null; } catch (e) { return null; } }
(function initAreaGrips() {
  Object.keys(AREA_WIDTH).forEach(view => {
    const el = document.getElementById(AREA_WIDTH[view].id); if (!el) return;
    const g = document.createElement('div');
    g.className = 'area-grip'; g.tabIndex = 0;
    g.setAttribute('role', 'separator'); g.setAttribute('aria-orientation', 'vertical');
    g.setAttribute('aria-label', 'Breite des Bereichs'); g.title = 'Ziehen ändert die Breite · Doppelklick: automatisch';
    el.appendChild(g);
    let start = null;
    g.addEventListener('pointerdown', e => {
      if (e.button !== 0) return; e.preventDefault();
      start = { x: e.clientX, w: el.getBoundingClientRect().width };
      try { g.setPointerCapture(e.pointerId); } catch (err) {}
      document.body.classList.add('area-ziehen');
    });
    // der Bereich steht mittig: der Rand bewegt sich nur halb so weit wie die Breite wächst
    g.addEventListener('pointermove', e => { if (start) setAreaWidth(view, start.w + 2 * (e.clientX - start.x), false); });
    const ende = () => { if (!start) return; start = null; document.body.classList.remove('area-ziehen'); setAreaWidth(view, el.getBoundingClientRect().width, true); };
    g.addEventListener('pointerup', ende); g.addEventListener('pointercancel', ende);
    g.addEventListener('dblclick', () => setAreaWidth(view, null, true));
    g.addEventListener('keydown', e => {
      const w = el.getBoundingClientRect().width;
      if (e.key === 'ArrowRight') setAreaWidth(view, w + 32, true);
      else if (e.key === 'ArrowLeft') setAreaWidth(view, w - 32, true);
      else if (e.key === 'Home') setAreaWidth(view, null, true);
      else return;
      e.preventDefault(); e.stopPropagation();
    });
    const v = savedAreaWidth(view); if (v != null) setAreaWidth(view, v, false);
  });
  window.addEventListener('resize', () => Object.keys(AREA_WIDTH).forEach(view => setAreaWidth(view, savedAreaWidth(view), false)));
})();
// ── Dialoge in der Größe ziehen (PC) ─────────────────────────────
// Ecke unten rechts: Größe ändern, wird je Dialog gemerkt; Doppelklick auf die Ecke = Standardgröße.
const DIALOG_SIZE_KEY = 'vokabeltrainer-dialog-sizes';
function dialogSizes() { try { const o = JSON.parse(localStorage.getItem(DIALOG_SIZE_KEY) || '{}'); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (e) { return {}; } }
function applyDialogSize(box, size) {
  if (size && areaWideAllowed()) {
    const w = Math.round(Math.min(window.innerWidth - 32, Math.max(360, Number(size.w) || 0)));
    const h = Math.round(Math.min(window.innerHeight * 0.92, Math.max(240, Number(size.h) || 0)));
    box.style.width = w + 'px'; box.style.height = h + 'px'; box.style.maxHeight = '92vh'; box.classList.add('dialog-custom');
  } else { box.style.width = ''; box.style.height = ''; box.style.maxHeight = ''; box.classList.remove('dialog-custom'); }
}
function resetDialogSize(id) {
  const o = document.getElementById(id), box = o && o.querySelector('.overlay-box'); if (!box) return;
  const all = dialogSizes(); delete all[id];
  try { if (Object.keys(all).length) localStorage.setItem(DIALOG_SIZE_KEY, JSON.stringify(all)); else localStorage.removeItem(DIALOG_SIZE_KEY); } catch (e) {}
  applyDialogSize(box, null);
}
(function initDialogResize() {
  const all = dialogSizes();
  document.querySelectorAll('.overlay').forEach(o => {
    const box = o.querySelector('.overlay-box'); if (!box || !o.id) return;
    if (all[o.id]) applyDialogSize(box, all[o.id]);
    const inEcke = e => { const r = box.getBoundingClientRect(); return e.clientX > r.right - 22 && e.clientY > r.bottom - 22; };
    let ziehen = false;
    box.addEventListener('pointerdown', e => {
      if (!areaWideAllowed() || !inEcke(e)) return;
      ziehen = true; box.style.maxHeight = '92vh';
    });
    const ende = () => {
      if (!ziehen) return; ziehen = false;
      const r = box.getBoundingClientRect(), s = dialogSizes();
      s[o.id] = { w: Math.round(r.width), h: Math.round(r.height) };
      try { localStorage.setItem(DIALOG_SIZE_KEY, JSON.stringify(s)); } catch (e) {}
      box.classList.add('dialog-custom');
    };
    window.addEventListener('pointerup', ende);
    box.addEventListener('dblclick', e => { if (inEcke(e)) resetDialogSize(o.id); });
  });
  window.addEventListener('resize', () => { const s = dialogSizes(); document.querySelectorAll('.overlay').forEach(o => { const b = o.querySelector('.overlay-box'); if (b && s[o.id]) applyDialogSize(b, s[o.id]); }); });
})();
// Gedrückt gehaltene Taste: Die automatische Tastenwiederholung des Systems darf keine weiteren Antworten auslösen
// (1/2/3/4 bewerten oder wählen, Enter prüft, deckt auf und geht weiter, Leertaste liest vor).
// Ein Druck = ein Schritt. In Eingabefeldern bleiben Ziffern und Leertaste wiederholbar, Enter nie.
window.addEventListener('keydown', e => {
  if (!e.repeat) return;
  const t = e.target, tag = ((t && t.tagName) || '').toLowerCase();
  if (tag === 'textarea') return;
  const imFeld = tag === 'input' || tag === 'select' || (t && t.isContentEditable);
  if (e.key === 'Enter' || (!imFeld && (/^[1-9]$/.test(e.key) || e.key === ' ' || e.code === 'Space'))) {
    e.preventDefault(); e.stopImmediatePropagation();
  }
}, true);
