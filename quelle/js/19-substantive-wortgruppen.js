// Zustand: Substantivdeklination
const nounState = {
  number: 'sg',          // sg | pl | both (Beide, 12.11.)
  sortMode: 'class',
  hintVisible: true,
  endings: false,        // Nur Endungen (12.11.)
  muster: false,         // Musterwort „wie школа“ (12.11.)
  fallMarked: false,
  allCorrect: false,
  done: 0,
  correct: 0,
  attempted: false,
};
// Sortiermodi der Substantivliste:
// 'class'  -> nach Deklinationsklasse (Grundreihenfolge in nounDeclensionData)
// 'alpha'  -> alphabetisch
// 'random' -> zufällige Reihenfolge
// Die Erklärzeilen der Formtabellen (Konjugation, Adjektive, Substantive,
// Pronomen, Bewegungsverben) lassen sich gemeinsam ausblenden — wer die Regel
// selbst herleiten will, schaltet sie weg.
let grammarNotesVisible = true;
const GRAMMAR_NOTE_IDS = ['conj-note', 'decl-note', 'noun-note', 'pronoun-note'];
function toggleGrammarNotes() {
  grammarNotesVisible = !grammarNotesVisible;
  saveToolSettings();
  applyGrammarNotes();
}
// Knöpfe und Sichtbarkeit angleichen; leere Notizen bleiben verborgen
function applyGrammarNotes() {
  GRAMMAR_NOTE_IDS.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    if (!grammarNotesVisible) el.style.display = 'none';
    else if (el.textContent.trim()) el.style.display = 'block';
  });
  document.querySelectorAll('.grammar-note-toggle').forEach(btn => {
    setGtToggle(btn, grammarNotesVisible);
  });
}

function toggleNounHint() {
  nounState.hintVisible = !nounState.hintVisible;
  saveToolSettings();
  const btn = document.getElementById('noun-hint-toggle');
  if (btn) {
    setGtToggle(btn, nounState.hintVisible);
  }
  renderNounTable();
}
const NOUN_SORT_LABELS = { class: 'Nach Klasse', alpha: 'A → Я', random: 'Zufällig', 'random-reg': 'Zufällig (ohne Sonderfälle)' };
const NOUN_SORT_ICONS = { class: 'ti-sort-ascending-2', alpha: 'ti-abc', random: 'ti-arrows-shuffle', 'random-reg': 'ti-arrows-shuffle' };

// Ein Substantiv gilt als Sonderfall, wenn sein typeLabel keine glatte
// „1./2./3. Klasse …"-Beschreibung ist, sondern eine Abweichung nennt
// (flüchtige Vokale, Betonungswechsel, Sonder-Nom./Gen.-Plural, -мя, -ер- usw.).
function isIrregularNoun(ru) {
  const label = (nounDeclensionData[ru] || {}).typeLabel || '';
  const IRREG = /flüchtig|Betonung|Nom\. ?Pl|Präp\.|nach в|Gen\. ?Pl|-ья|-ер-|-мя|Sonderfall|лет|Plural |auf -а|-анин|-овья/;
  return !/^[123]\. Klasse/.test(label) || IRREG.test(label);
}

// Hat das Substantiv Formen in dieser Zahl? (любовь nur Singular, деньги nur Plural: dort steht „—“)
function nounHas(n, num) { const f = (nounDeclensionData[n] || {})[num]; return !!f && !!f['Nom.'] && f['Nom.'] !== '—'; }
function getSortedNouns() {
  const nouns = Object.keys(nounDeclensionData).filter(n => nounNums().some(num => nounHas(n, num)));
  const regular = nouns.filter(n => !isIrregularNoun(n));
  const irregular = nouns.filter(isIrregularNoun);

  if (nounState.sortMode === 'alpha') return [...nouns].sort((a, b) => a.localeCompare(b, 'ru'));

  if (nounState.sortMode === 'random') return stableShuffle('noun:alle', nouns);

  // 'random-reg': regelmäßige zufällig zuerst, Sonderfälle (zufällig) ans Ende
  if (nounState.sortMode === 'random-reg') return [...stableShuffle('noun:reg', regular), ...stableShuffle('noun:sonder', irregular)];

  // 'class': nach Deklinationsklasse gruppieren, Sonderfälle immer ganz zuletzt.
  const classOf = ru => {
    const label = nounDeclensionData[ru].typeLabel || '';
    const m = label.match(/([123])\. Klasse/);
    if (m) return +m[1];
    const n = ru.toLowerCase();
    if (n.endsWith('мя')) return 2;
    if (n.endsWith('ь')) {
      if (/fem|3\. Klasse/.test(label)) return 3;
      if (/mask|2\. Klasse/.test(label)) return 2;
      return 3;
    }
    if (n.endsWith('а') || n.endsWith('я')) return 1;
    return 2;
  };
  const byClass = (a, b) => {
    const ca = classOf(a), cb = classOf(b);
    return ca === cb ? a.localeCompare(b, 'ru') : ca - cb;
  };
  // regelmäßige nach Klasse, dann Sonderfälle nach Klasse
  return [...regular.sort(byClass), ...irregular.sort(byClass)];
}

function cycleNounSortMode() {
  const order = ['class', 'alpha', 'random', 'random-reg'];
  nounState.sortMode = order[(order.indexOf(nounState.sortMode) + 1) % order.length];
  resetStableShuffle('noun:');
  saveToolSettings();
  rebuildNounSelect();
}

function rebuildNounSelect() {
  const select = document.getElementById('noun-select');
  const previousValue = select.value;
  const sorted = getSortedNouns();
  select.innerHTML = sorted.map(n => `<option value="${n}">${n}</option>`).join('');
  if (sorted.includes(previousValue)) select.value = previousValue;
  const btn = document.getElementById('noun-sort-btn');
  if (btn) {
    btn.querySelector('i').className = 'ti ' + NOUN_SORT_ICONS[nounState.sortMode];
    btn.querySelector('span').textContent = 'Sortierung: ' + NOUN_SORT_LABELS[nounState.sortMode];
  }
  applySavedSelect('noun-select');
  renderNounTable();
  refreshFormPicker('noun');
}

function toggleNounInfo() {
  const panel = document.getElementById('noun-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function openNounDecline() {
  setNounNumber(nounState.number);
  showGrammarPanel('noun');
}

function setNounNumber(num) {
  nounState.number = num;
  ['sg', 'pl', 'both'].forEach(n => { const b = document.getElementById('noun-num-btn-' + n); if (b) b.classList.toggle('active', num === n); });
  saveToolSettings();
  rebuildNounSelect();
}
// Zahlen, die gerade abgefragt werden (Beide: Singular und Plural nebeneinander, 12.11.)
function nounNums() { return nounState.number === 'both' ? ['sg', 'pl'] : [nounState.number]; }
// Lernstand-Schlüssel der Tabelle; bei „Beide“ zählen beide Zahlen, die das Wort hat
function nounSrsKeysFor(noun) { return nounNums().filter(n => nounHas(noun, n)).map(n => n === 'pl' ? 'noun:pl' : 'noun'); }
// Fragewörter unter den Fallnamen (12.11.)
const NOUN_FRAGE = { 'Nom.': 'кто? что?', 'Gen.': 'кого? чего?', 'Dat.': 'кому? чему?', 'Akk.': 'кого? что?', 'Instr.': 'кем? чем?', 'Präp.': 'о ком? о чём?' };
const NOUN_NUM_NAME = { sg: 'Singular', pl: 'Plural' };
// Muster (12.11.): ein anderes Wort mit genau derselben Klassenbeschreibung, z. B. вода wie школа
function nounMusterWort(noun) {
  const d = nounDeclensionData[noun], lab = (d || {}).typeLabel;
  if (!lab) return null;
  // gleiche Klasse und gleiche Belebtheit (Akkusativ!), z. B. вода wie книга, aber nicht книга wie мама
  const belebt = isAnimate(d, noun);
  return Object.keys(nounDeclensionData).find(n => n !== noun && nounDeclensionData[n].typeLabel === lab && isAnimate(nounDeclensionData[n], n) === belebt) || null;
}
// Lernstand je Fall (12.11.): nur für die Punkte am Wort, zählt nicht im Gesamtstand
const NOUN_FALL_KEY = 'noun:fall';
function nounFallMark(id, ok) {
  const all = loadGrammarSrs(), m = all[NOUN_FALL_KEY] || (all[NOUN_FALL_KEY] = {});
  const s = m[id] || { correct: 0, wrong: 0, box: 0 };
  if (ok) { s.correct++; s.box = Math.min(GRAMMAR_SRS_MAX_BOX, s.box + 1); } else { s.wrong++; s.box = 0; }
  s.lastSeen = Date.now(); m[id] = s;
  saveGrammarSrs();
}
function nounFallInputs() { return [...document.querySelectorAll('#noun-grid .conj-input')].filter(i => !i.disabled); }
function updateNounDots() {
  const el = document.getElementById('noun-dots'); if (!el) return;
  const noun = document.getElementById('noun-select').value, m = loadGrammarSrs()[NOUN_FALL_KEY] || {};
  let n = 0, t = 0; const titel = [];
  el.innerHTML = nounNums().filter(num => nounHas(noun, num)).map(num => '<span class="noun-dot-gruppe">' +
    Object.keys(nounDeclensionData[noun][num]).filter(k => !(num === 'sg' && k === 'Nom.')).map(k => {
      const fertig = srsDone(m[noun + '|' + num + '|' + k]) || nounFormFertig(noun, num, k); t++; if (fertig) n++;
      titel.push((nounState.number === 'both' ? (num === 'sg' ? 'Sg. ' : 'Pl. ') : '') + k + (fertig ? ' ✓' : ' –'));
      return '<span class="conj-dot' + (fertig ? ' fertig' : '') + '"></span>';
    }).join('') + '</span>').join('');
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', n + ' von ' + t + ' Fällen sicher');
  el.title = 'Fälle: ' + titel.join(' · ');
}
// Gleiche Formen (12.11.): Akk. = Nom. bei Unbelebtem, Akk. = Gen. bei Belebtem, Dat. = Präp. usw.
function nounGleicheFormen(noun) {
  const data = nounDeclensionData[noun], belebt = isAnimate(data, noun), teile = [];
  nounNums().filter(num => nounHas(noun, num)).forEach(num => {
    const f = data[num], ks = Object.keys(f), erst = v => String(v).split(/\s*[\/|]\s*/)[0];
    const gruppen = [];
    ks.forEach(k => { const g = gruppen.find(x => erst(f[x[0]]) === erst(f[k])); if (g) g.push(k); else gruppen.push([k]); });
    const txt = gruppen.filter(g => g.length > 1).map(g => {
      const akk = g.includes('Akk.') ? (g.includes('Nom.') && !belebt ? ' (unbelebt)' : g.includes('Gen.') && belebt ? ' (belebt)' : '') : '';
      return (g.includes('Akk.') ? ['Akk.', ...g.filter(k => k !== 'Akk.')] : g).join(' = ') + akk;
    });
    if (txt.length) teile.push((nounState.number === 'both' ? NOUN_NUM_NAME[num] + ': ' : '') + txt.join(' · '));
  });
  return teile;
}
function nounColHtml(noun, num, start) {
  const data = nounDeclensionData[noun], forms = data[num], has = nounHas(noun, num), ks = Object.keys(forms);
  const nomGegeben = num === 'sg' && has;   // Nominativ Singular steht schon da (12.11.)
  // Nur Endungen: gemeinsamer Anfang der abgefragten Formen ist vorgegeben
  const stamm = nounState.endings && has ? conjStem(ks.filter(k => !(nomGegeben && k === 'Nom.')).map(k => forms[k])) : '';
  const kopf = nounState.number === 'both' ? '<div class="noun-col-kopf">' + NOUN_NUM_NAME[num] + (has ? '' : ' <span class="noun-col-fehlt">– gibt es nicht</span>') + '</div>' : '';
  return '<div class="noun-col" data-num="' + num + '">' + kopf + ks.map((kasus, j) => {
    const i = start + j, gegeben = !has || (nomGegeben && kasus === 'Nom.');
    const name = CF_KASUS_NAME[kasus] || kasus;
    const feld = gegeben
      ? `<input type="text" class="conj-input noun-given" id="noun-input-${i}" data-answer="${forms[kasus]}" data-num="${num}" data-kasus="${kasus}" value="${forms[kasus]}" disabled aria-label="${name}${has ? ', vorgegeben' : ''}">`
      : (stamm ? `<span class="conj-stem-wrap"><span class="conj-stem" lang="ru" aria-hidden="true">${stamm}</span>` : '') +
        `<input type="text" class="conj-input" id="noun-input-${i}" data-answer="${forms[kasus]}" data-num="${num}" data-kasus="${kasus}"${stamm ? ` data-stem="${stamm}"` : ''} aria-label="${name}${nounState.number === 'both' ? ' ' + NOUN_NUM_NAME[num] : ''}${stamm ? ', Endung nach ' + stamm : ''}" autocomplete="off" onkeydown="gtTableEnter(event, checkNounTable)">` + (stamm ? '</span>' : '');
    return `
    <div class="conj-row${gegeben ? ' noun-row-given' : ''}">
      <span class="conj-pronoun">${kasus}<small class="noun-frage" lang="ru">${NOUN_FRAGE[kasus] || ''}</small></span>
      ${feld}
      ${gegeben ? '<span></span>' : `<button class="conj-reveal-one-btn" onclick="revealNounRow(${i})" title="Form zeigen" aria-label="Form zeigen: ${name}"><i class="ti ti-eye"></i></button>`}
    </div>`;
  }).join('') + '</div>';
}

function renderNounTable() {
  gtTableReset('#noun-grid');
  const sel = document.getElementById('noun-select');
  if (!nounNums().some(n => nounHas(sel.value, n))) sel.value = getSortedNouns()[0];
  const noun = sel.value || Object.keys(nounDeclensionData)[0];
  refreshFormPicker('noun');
  const data = nounDeclensionData[noun];
  const muster = nounState.muster ? nounMusterWort(noun) : null;
  document.getElementById('noun-de-hint').innerHTML = '<b lang="ru">' + noun + '</b> — ' + data.de +
    (muster ? ' <span class="conj-class-chip" title="gleiches Deklinationsmuster">wie <span lang="ru">' + muster + '</span></span>' : '') +
    '<span class="conj-dots" id="noun-dots"></span>' +
    (nounState.hintVisible ? ' &nbsp;<span style="opacity:0.7">(' + data.typeLabel + ')</span>' : '');
  setGtToggle(document.getElementById('noun-endings-toggle'), nounState.endings);
  setGtToggle(document.getElementById('noun-muster-toggle'), nounState.muster);
  const noteEl = document.getElementById('noun-note');
  if (data.note) {
    noteEl.textContent = data.note;
    noteEl.style.display = grammarNotesVisible ? 'block' : 'none';
  } else {
    noteEl.style.display = 'none';
  }
  // Info-Panel: Singular- oder Plural-Erklärung passend zum Modus zeigen
  const infoSg = document.getElementById('noun-info-sg');
  const infoPl = document.getElementById('noun-info-pl');
  if (infoSg && infoPl) {
    infoSg.style.display = nounState.number === 'pl' ? 'none' : 'block';
    infoPl.style.display = nounState.number === 'sg' ? 'none' : 'block';
  }
  const grid = document.getElementById('noun-grid');
  grid.classList.toggle('noun-zwei', nounState.number === 'both');
  let start = 0;
  grid.innerHTML = nounNums().map(num => { const h = nounColHtml(noun, num, start); start += Object.keys(data[num]).length; return h; }).join('');
  document.getElementById('noun-result').textContent = '';
  document.getElementById('noun-after').innerHTML = '';
  nounState.allCorrect = false; nounState.attempted = false; nounState.fallMarked = false;
  updateNounScore();
}

function updateNounScore() {
  updateNounDots();
  const el = document.getElementById('noun-score');
  if (el) el.textContent = 'In dieser Sitzung: ' + (nounState.done ? nounState.correct + ' von ' + nounState.done + ' Tabellen richtig' : 'noch keine Tabelle geprüft');
}
// Nach dem Prüfen/Aufdecken (12.11.): gleiche Formen, Muster, Beispielsatz und „Tabelle anhören“
function showNounAfter() {
  const noun = document.getElementById('noun-select').value;
  if (!nounDeclensionData[noun]) return;
  const w = findVocabEntry(noun), satz = w ? getWordSentence(w) : null, gleich = nounGleicheFormen(noun);
  const muster = nounState.muster ? nounMusterWort(noun) : null;
  const musterFormen = muster ? nounNums().filter(n => nounHas(noun, n) && nounHas(muster, n))
    .map(n => (nounState.number === 'both' ? NOUN_NUM_NAME[n] + ': ' : '') + '<span lang="ru">' + Object.values(nounDeclensionData[muster][n]).join(', ') + '</span>').join('<br>') : '';
  document.getElementById('noun-after').innerHTML =
    '<button class="tool-btn" type="button" onclick="speakNounTable()"><i class="ti ti-volume"></i> Tabelle anhören</button>' +
    (gleich.length ? '<div class="noun-gleich"><b>Gleiche Formen:</b> ' + gleich.join('; ') + '</div>' : '') +
    (musterFormen ? '<div class="noun-gleich"><b>Gleiches Muster wie <span lang="ru">' + muster + '</span>:</b><br>' + musterFormen + '</div>' : '') +
    (satz ? '<div class="conj-example"><span lang="ru">' + satz.ru + '</span><span class="conj-example-de">' + satz.de + '</span></div>' : '');
}
function speakNounTable() {
  const noun = document.getElementById('noun-select').value, data = nounDeclensionData[noun];
  if (!data) return;
  const teile = nounNums().filter(n => nounHas(noun, n)).map(n => Object.values(data[n]).map(f => String(f).split(/\s*[\/|]\s*/)[0]).join(', '));
  speak(teile.join('. ') + '.', Math.min(speakRate, 0.9));
}
function toggleNounEndings() { nounState.endings = !nounState.endings; saveToolSettings(); renderNounTable(); updateGtSettingsSummary(); }
function toggleNounMuster() { nounState.muster = !nounState.muster; saveToolSettings(); renderNounTable(); updateGtSettingsSummary(); }
function nounMarkAll(ok) {
  const noun = document.getElementById('noun-select').value;
  nounSrsKeysFor(noun).forEach(k => ok === null ? progressSeen(k, noun) : progressMark(k, noun, ok));
}
function checkNounTable() {
  // Zweiter Klick auf „Prüfen", wenn schon alles richtig war → nächstes Wort
  if (nounState.allCorrect) { nextNounInList(); return; }
  if (gtTablePre('#noun-grid', nextNounInList)) return;
  const vorher = new Set(nounFallInputs().filter(i => i.classList.contains('revealed')));
  const res = checkGridInputs('#noun-grid', 'noun-result');
  gtTablePost('#noun-grid');
  const ins = nounFallInputs(), filled = ins.filter(i => i.value.trim()).length;
  const noun = document.getElementById('noun-select').value;
  // Lernstand je Fall: einmal je Tabelle, sobald alle Felder ausgefüllt sind
  if (!nounState.fallMarked && filled === res.total) {
    nounState.fallMarked = true;
    ins.forEach(i => nounFallMark(noun + '|' + i.dataset.num + '|' + i.dataset.kasus, i.classList.contains('correct') && !vorher.has(i)));
  }
  // vollständig und alle richtig?
  if (res.correct === res.total && filled === res.total) {
    nounState.allCorrect = true;
    const hilfe = gtTableHelped('#noun-grid');
    if (!hilfe) { nounState.done++; nounState.correct++; nounMarkAll(true); }
    else { nounState.attempted = true; nounMarkAll(null); }
    document.getElementById('noun-result').textContent =
      res.correct + ' / ' + res.total + ' richtig' + (hilfe ? GT_HELP_NOTE : '') + ' — nochmal „Prüfen“ für das nächste Wort';
    showNounAfter();
  } else {
    if (!nounState.attempted && filled === res.total) { nounState.attempted = true; nounState.done++; nounMarkAll(false); }
    nounState.allCorrect = false;
    if (filled === res.total) showNounAfter();
  }
  updateNounScore();
}

// springt zum nächsten Substantiv in der aktuellen Sortierreihenfolge
function nextNounInList() {
  const select = document.getElementById('noun-select');
  if (!nounState.allCorrect && !nounState.attempted) nounMarkAll(null);
  const sorted = getSortedNouns();
  select.value = progressNext(nounSrsKey(), sorted, select.value);
  renderNounTable();
}

function revealNounTable() {
  const neu = !nounState.attempted && !nounState.allCorrect, noun = document.getElementById('noun-select').value, keys = nounSrsKeysFor(noun);
  revealFormTable('noun-grid', 'noun-result');
  showNounAfter();
  if (neu) gtTableRateOffer('noun-grid', ok => { nounState.attempted = true; nounState.done++; if (ok) nounState.correct++; keys.forEach(k => progressMark(k, noun, ok));
    if (!nounState.fallMarked) { nounState.fallMarked = true; nounFallInputs().forEach(i => nounFallMark(noun + '|' + i.dataset.num + '|' + i.dataset.kasus, ok)); }
    updateNounScore(); }, nextNounInList);
}
function revealNounRow(i) { revealFormRow('noun-input-', i); }

// ── Grammatik-Wiederholung (Fehlerqueue) ────────────────────────
// Falsche Antworten aus den Grammatik-Drills landen in einer persistenten
// Liste (localStorage) und werden im Panel "Wiederholen" erneut gestellt.
// Richtig beantwortet → raus aus der Liste; falsch → bleibt. Es gibt zwei
// Aufgabenarten: 'choice' (Buttons, z.B. Kasus) und 'text' (Formeingabe).
// ── Wortgruppen (Adjektiv-Substantiv-Kongruenz) ─────────────────
// Kombiniert ein Adjektiv (declensionData) mit einem Substantiv
// (nounDeclensionData) im gewünschten Kasus. Das Adjektiv-Genus richtet sich
// nach dem Substantiv-Genus; beide Formen stammen aus den kuratierten Tabellen.
const WG_CASES = ['Nom.', 'Gen.', 'Dat.', 'Akk.', 'Instr.', 'Präp.'];

// Genus eines Substantivs zuverlässig aus der Nominativ-Singular-Form ableiten.
function nounGender(ru, data) {
  // 3. Klasse + -мя aus typeLabel, sonst über Endung
  if (/-мя/.test(data.typeLabel) || /neutr/.test(data.typeLabel)) return 'n';
  if (/männlich/.test(data.typeLabel)) return 'm';   // мужчина: männlich trotz -а
  if (/3\. Klasse/.test(data.typeLabel) || /fem/.test(data.typeLabel)) {
    // -а/-я → fem (1. Klasse), -ь → fem (3. Klasse)
  }
  const n = ru.toLowerCase();
  if (n.endsWith('а') || n.endsWith('я')) return 'f';
  if (n.endsWith('о') || n.endsWith('е') || n.endsWith('ё')) return 'n';
  if (n.endsWith('ь')) return /fem|3\. Klasse/.test(data.typeLabel) ? 'f' : 'm';
  return 'm';
}
// Belebte Substantive (Personen/Tiere) — für die Akkusativregel. Das typeLabel
// nennt Belebtheit nicht durchgängig, daher hier explizit.
const ANIMATE_NOUNS = new Set(['студент','отец','врач','брат','мать','дочь','сестра','мама']);
function isAnimate(data, ru) {
  if (ru && ANIMATE_NOUNS.has(ru)) return true;
  return /belebt/.test(data.typeLabel) && !/unbelebt/.test(data.typeLabel);
}


// Zustand: Wortgruppen/Satzbau
const wgState = {
  number: 'sg',
  sbNumber: 'sg',        // Satzbau: Zahl bei Besitz/Verneinung – sg | pl | both (19.11.)
  sbAuswahl: false,      // Satzbau: mehrere Satzarten mit je eigenen Zeiten (19.11.)
  sbArtZeigen: true,     // Satzbau: Satzart über der Aufgabe gleich zeigen; aus = erst nach Prüfen/Lösung (3.12.)
  sbUnterAus: '',        // Satzbau: ausgeschaltete Unterarten „dative.zustand,question.fest“ (4.12.)
  sbSel: '',             // „negation:past,future;possession:present,past,future“
  sbFocus: '',           // zuletzt angetippte Satzart der Auswahl (ihre Zeiten stehen in der Zeile „Zeit“)
  wgAuswahl: false,      // Wortgruppen: mehrere Arten mit je eigener Zahl (19.11.)
  wgSel: '',             // „adjnoun:sg,pl;prepphrase:pl;detnoun:sg“
  wgFocus: '',
  sbHintVisible: true,   // Satzbau: Kasus-Hinweis unter dem Satz (10.11.) – alt, seit 12.11. sbHintMode
  sbHintMode: null,      // immer | fehler | nie (null = aus sbHintVisible abgeleitet)
  autoSpeak: true,       // Wortgruppen/Satzbau: Lösung und Wort-Tipps automatisch vorlesen (10.11.)
  caseScope: 'all',
  current: null,
  done: 0,
  pairs: null,
  type: 'adjnoun',
  answerMode: 'type',
  tense: 'present',
  difficulty: 'all',
  tool: 'wordgroup',
  assembled: [],
  correct: 0,
  answered: false,
  lastCorrect: false,
  revealStep: 0,   // wie viele Wörter der Lösung schon einzeln aufgedeckt sind
  hintVisible: true,   // Grundformen über der Übersetzung (nur Wortgruppen)
};

// ── Bausteine für die erweiterte Wortgruppen-/Satzübung ──────────
// Verben mit ihrem Objektkasus (Rektion). Nur Verben mit Konjugationstabelle
// und eindeutigem Objektkasus; deutsche Präsensform je Person für die Anzeige.
const WG_VERBS = {
  'видеть':      { case:'Akk.' },   // sehen
  'читать':      { case:'Akk.' },   // lesen
  'любить':      { case:'Akk.' },   // lieben
  'покупать':    { case:'Akk.' },   // kaufen
  'искать':      { case:'Akk.' },   // suchen
  'знать':       { case:'Akk.' },   // kennen
  'слушать':     { case:'Akk.' },   // hören
  'встречать':   { case:'Akk.' },   // treffen
  'ждать':       { case:'Akk.' },   // erwarten
  'помогать':    { case:'Dat.' },   // helfen
  'звонить':     { case:'Dat.' },   // anrufen
  'бояться':     { case:'Gen.' },   // fürchten
  'благодарить': { case:'Akk.' },   // danken
};
// Verben mit fester Präposition (für den Satztyp mit Präpositionalobjekt).
// prep bestimmt die Präposition, case den davon verlangten Kasus.
const WG_PREP_VERBS = {
  'думать':   { prep:'о',  case:'Präp.' },   // denken an
  'говорить': { prep:'о',  case:'Präp.' },   // sprechen über
  'смотреть': { prep:'на', case:'Akk.'  },   // schauen auf
  'жить':     { prep:'в',  case:'Präp.' },   // wohnen in
  'работать': { prep:'в',  case:'Präp.' },   // arbeiten in
};
// Personalpronomen als Subjekt: Nominativform, Konjugationsschlüssel und
// Genus/Numerus für die Vergangenheitsform. Die deutschen Sätze stehen in SB_ITEMS.
const WG_SUBJECTS = [
  { ru:'я',   key:'я',  pg:'m'  },
  { ru:'ты',  key:'ты', pg:'m'  },
  { ru:'он',  key:'он / она / оно', pg:'m' },
  { ru:'она', key:'он / она / оно', pg:'f' },
  { ru:'мы',  key:'мы', pg:'pl' },
  { ru:'вы',  key:'вы', pg:'pl' },
  { ru:'они', key:'они', pg:'pl' },
];
// russische Vergangenheitsform eines Verbs nach Subjekt-Genus/Numerus
function wgPastForm(verbRu, pg) {
  const p = conjugationData[verbRu].past;
  return pg === 'pl' ? p['они'] : (pg === 'f' ? p['она'] : (pg === 'n' ? p['оно'] : p['он']));
}
// Possessiv- und Demonstrativbegleiter mit vollständiger Deklination (Sg.),
// je Genus/Kasus. Nur die im Singular gebräuchlichen Formen.
const WG_DETERMINERS = {
  'мой':  { de:'mein',  m:{'Nom.':'мой','Gen.':'моего','Dat.':'моему','Akk.':'мой','Instr.':'моим','Präp.':'моём'},
                        f:{'Nom.':'моя','Gen.':'моей','Dat.':'моей','Akk.':'мою','Instr.':'моей','Präp.':'моей'},
                        n:{'Nom.':'моё','Gen.':'моего','Dat.':'моему','Akk.':'моё','Instr.':'моим','Präp.':'моём'} },
  'твой': { de:'dein',  m:{'Nom.':'твой','Gen.':'твоего','Dat.':'твоему','Akk.':'твой','Instr.':'твоим','Präp.':'твоём'},
                        f:{'Nom.':'твоя','Gen.':'твоей','Dat.':'твоей','Akk.':'твою','Instr.':'твоей','Präp.':'твоей'},
                        n:{'Nom.':'твоё','Gen.':'твоего','Dat.':'твоему','Akk.':'твоё','Instr.':'твоим','Präp.':'твоём'} },
  'наш':  { de:'unser', m:{'Nom.':'наш','Gen.':'нашего','Dat.':'нашему','Akk.':'наш','Instr.':'нашим','Präp.':'нашем'},
                        f:{'Nom.':'наша','Gen.':'нашей','Dat.':'нашей','Akk.':'нашу','Instr.':'нашей','Präp.':'нашей'},
                        n:{'Nom.':'наше','Gen.':'нашего','Dat.':'нашему','Akk.':'наше','Instr.':'нашим','Präp.':'нашем'} },
  'этот': { de:'dieser',m:{'Nom.':'этот','Gen.':'этого','Dat.':'этому','Akk.':'этот','Instr.':'этим','Präp.':'этом'},
                        f:{'Nom.':'эта','Gen.':'этой','Dat.':'этой','Akk.':'эту','Instr.':'этой','Präp.':'этой'},
                        n:{'Nom.':'это','Gen.':'этого','Dat.':'этому','Akk.':'это','Instr.':'этим','Präp.':'этом'} },
};
// deutsche Determiner-Flexion (bestimmt genug für die Anzeige)
const WG_DET_DE = {
  'мой':'mein','твой':'dein','наш':'unser','этот':'dies',
};
// Deutsches Genus und Plural je Substantiv — nötig, weil das russische Genus
// nichts über das deutsche aussagt (ответ m, aber „die Antwort").
const WG_DE_NOUNS = {
  'стол':['m','Tische'], 'студент':['m','Studenten'], 'отец':['m','Väter'], 'музей':['n','Museen'],
  'словарь':['n','Wörterbücher'], 'книга':['n','Bücher'], 'неделя':['f','Wochen'], 'площадь':['m','Plätze'],
  'окно':['n','Fenster'], 'море':['n','Meere'], 'время':['f','Zeiten'], 'час':['f','Stunden'],
  'стул':['m','Stühle'], 'нож':['n','Messer'], 'мост':['f','Brücken'], 'поезд':['m','Züge'],
  'ключ':['m','Schlüssel'], 'врач':['m','Ärzte'], 'мама':['f','Mamas'], 'вода':['n','Wasser'],
  'машина':['n','Autos'], 'дорога':['f','Straßen'], 'страна':['n','Länder'], 'школа':['f','Schulen'],
  'дверь':['f','Türen'], 'ночь':['f','Nächte'], 'жизнь':['n','Leben'], 'слово':['n','Wörter'],
  'место':['m','Orte'], 'утро':['m','Morgen'], 'день':['m','Tage'], 'дом':['n','Häuser'],
  'город':['f','Städte'], 'лес':['m','Wälder'], 'сад':['m','Gärten'], 'год':['n','Jahre'],
  'брат':['m','Brüder'], 'мать':['f','Mütter'], 'дочь':['f','Töchter'], 'любовь':['f','Lieben'],
  'семья':['f','Familien'], 'нога':['n','Beine'], 'рука':['f','Hände'], 'голова':['m','Köpfe'],
  'сестра':['f','Schwestern'], 'письмо':['m','Briefe'], 'яйцо':['n','Eier'], 'парк':['m','Parks'],
  'магазин':['m','Läden'], 'вокзал':['m','Bahnhöfe'], 'вопрос':['f','Fragen'], 'ответ':['f','Antworten'],
  'урок':['f','Stunden','Stunde'], 'язык':['f','Sprachen'], 'вечер':['m','Abende'], 'обед':['n','Mittagessen'],
  'хлеб':['n','Brote'], 'суп':['f','Suppen'], 'сок':['m','Säfte'], 'телефон':['n','Telefone'],
  'билет':['n','Tickets'], 'концерт':['n','Konzerte'], 'этаж':['n','Stockwerke'], 'диван':['n','Sofas'],
  'праздник':['m','Feiertage'], 'погода':['n','Wetter'], 'квартира':['f','Wohnungen'], 'комната':['n','Zimmer'],
  'лампа':['f','Lampen'], 'гора':['m','Berge'], 'река':['m','Flüsse'], 'юбка':['m','Röcke'],
  'шапка':['f','Mützen'], 'сумка':['f','Taschen'], 'ложка':['m','Löffel'], 'вилка':['f','Gabeln'],
  'рубашка':['n','Hemden'], 'кухня':['f','Küchen'], 'кровать':['n','Betten'], 'озеро':['m','Seen'],
  'зеркало':['m','Spiegel'], 'кресло':['m','Sessel'], 'кольцо':['m','Ringe'], 'поле':['n','Felder'],
  // Gesamtprüfung 16.11.: die Sonderfall-Substantive fehlten hier (vorher „das Freund“, „mein Kirche“)
  'человек':['m','Menschen'], 'ребёнок':['n','Kinder'], 'друг':['m','Freunde'], 'сын':['m','Söhne'],
  'мужчина':['m','Männer'], 'здание':['n','Gebäude'], 'станция':['f','Stationen'], 'улица':['f','Straßen'],
  'яблоко':['m','Äpfel'], 'платье':['n','Kleider'], 'глаз':['n','Augen'], 'гражданин':['m','Bürger'],
  'сосед':['m','Nachbarn'], 'ухо':['n','Ohren'], 'церковь':['f','Kirchen'],
  // Sonderfälle vom 20.12. (кофе und метро haben keinen Plural und kommen in den Wortgruppen nicht vor)
  'небо':['m','Himmel'], 'чудо':['n','Wunder'], 'господин':['m','Herren'], 'хозяин':['m','Gastgeber'],
  'колено':['n','Knie'], 'плечо':['f','Schultern'], 'пролетарий':['m','Proletarier'],
};
// schwache Maskulina: Akkusativ/Dativ Singular auf -(e)n (den Studenten, dem Nachbarn)
const WG_DE_SCHWACH = { 'студент':'Studenten', 'человек':'Menschen', 'сосед':'Nachbarn', 'господин':'Herrn' };
// Attributive Stämme, die von der Wörterbuchform abweichen
const WG_DE_ADJ_STEM = { 'hoch':'hoh', 'teuer':'teur', 'dunkel':'dunkl', 'böse':'bös', 'leise':'leis', 'müde':'müd', 'weise':'weis', 'fit':'munter' };
// Für einzelne Substantive passt ein anderes deutsches Adjektiv (ein Rock ist „eng“, nicht „schmal“)
const WG_DE_ADJ_PAIR = { 'узкий|юбка': 'eng', 'тупой|вопрос': 'dumm', 'удобный|день': 'passend', 'удобный|время': 'passend',
  'добрый|ответ': 'freundlich', 'древний|лес': 'uralt', 'твёрдый|ответ': 'fest', 'иностранный|язык': 'fremd' };
function wgDeAdjStem(adj, noun) {
  const de = WG_DE_ADJ_PAIR[adj + '|' + noun] || declensionData[adj].de;
  return WG_DE_ADJ_STEM[de] || de.replace(/e$/, '');
}
const WG_ORDINALS = new Set(['первый', 'второй', 'третий', 'четвёртый', 'пятый', 'шестой', 'седьмой', 'восьмой', 'девятый', 'десятый']);
const WG_DE_ART = {
  'Nom': { m:'der', f:'die', n:'das', pl:'die' },
  'Akk': { m:'den', f:'die', n:'das', pl:'die' },
  'Dat': { m:'dem', f:'der', n:'dem', pl:'den' },
};
// schwache Adjektivendung nach Artikel/Begleiter
const WG_DE_ADJ_END = {
  'Nom': { m:'e',  f:'e',  n:'e',  pl:'en' },
  'Akk': { m:'en', f:'e',  n:'e',  pl:'en' },
  'Dat': { m:'en', f:'en', n:'en', pl:'en' },
};
const WG_DE_POSS_END = {   // mein, dein, unser
  'Nom': { m:'',   f:'e',  n:'',   pl:'e'  },
  'Akk': { m:'en', f:'e',  n:'',   pl:'e'  },
  'Dat': { m:'em', f:'er', n:'em', pl:'en' },
};
const WG_DE_DIES_END = {   // dieser
  'Nom': { m:'er', f:'e',  n:'es', pl:'e'  },
  'Akk': { m:'en', f:'e',  n:'es', pl:'e'  },
  'Dat': { m:'em', f:'er', n:'em', pl:'en' },
};
// deutsche Substantivform; im Dativ Plural kommt ein -n dazu (den Häusern)
function wgDeNoun(noun, number, kasus) {
  const info = WG_DE_NOUNS[noun];
  // info[2]: abweichende deutsche Einzahl für die Wortgruppen (урок → Stunde statt Unterricht)
  if (number !== 'pl' && kasus !== 'Nom' && WG_DE_SCHWACH[noun]) return WG_DE_SCHWACH[noun];
  if (number !== 'pl' || !info) return (info && info[2]) || nounDeclensionData[noun].de;
  const pl = info[1];
  return (kasus === 'Dat' && !/[ns]$/.test(pl)) ? pl + 'n' : pl;
}
function wgDeGender(noun, number) {
  if (number === 'pl') return 'pl';
  const info = WG_DE_NOUNS[noun];
  return info ? info[0] : 'n';
}
function wgDeAdj(adj, g, kasus, strong, noun) {
  const stem = wgDeAdjStem(adj, noun);
  return stem + (strong ? (g === 'pl' ? 'e' : WG_DE_ADJ_END[kasus][g]) : WG_DE_ADJ_END[kasus][g]);
}
// baut die deutsche Entsprechung einer Wortgruppe: Artikel bzw. Begleiter,
// Adjektiv mit passender Endung und Substantiv im richtigen Numerus
function wgGermanNP({ det, adj, noun, number, kasus }) {
  const g = wgDeGender(noun, number);
  const out = [];
  if (det) {
    const end = (det === 'этот' ? WG_DE_DIES_END : WG_DE_POSS_END)[kasus][g];
    out.push(WG_DET_DE[det] + end);
  } else {
    out.push(WG_DE_ART[kasus][g]);
  }
  if (adj) out.push(wgDeAdj(adj, g, kasus, false, noun));
  out.push(wgDeNoun(noun, number, kasus));
  return out.join(' ');
}
// Endungen nach ein-/kein-Wörtern (gemischte Deklination) und ohne Artikel
const WG_DE_EIN_END = {
  'Nom': { m:'er', f:'e',  n:'es', pl:'e'  },
  'Akk': { m:'en', f:'e',  n:'es', pl:'e'  },
  'Dat': { m:'en', f:'en', n:'en', pl:'en' },
};
// Objektphrase im Akkusativ: „ein neues Buch" / „kein neues Buch" / „neue Bücher"
// Stoffnomen, die im Deutschen ohne unbestimmten Artikel stehen
const WG_DE_MASS = new Set(['вода', 'сок', 'чай', 'кофе', 'молоко', 'хлеб']);
function wgGermanObject(adj, noun, number, art) {
  const g = wgDeGender(noun, number);
  const subst = wgDeNoun(noun, number, 'Akk');
  if (g === 'pl') {
    if (art === 'kein') return 'keine ' + wgDeAdj(adj, 'pl', 'Akk', false, noun) + ' ' + subst;
    return wgDeAdj(adj, 'pl', 'Akk', true, noun) + ' ' + subst;   // ohne Artikel
  }
  const adjStem = wgDeAdjStem(adj, noun);
  // Stoffnomen ohne Artikel: „Wir haben heißes Wasser", nicht „ein heißes Wasser"
  if (art !== 'kein' && WG_DE_MASS.has(noun)) return adjStem + ({ m:'en', f:'e', n:'es' })[g] + ' ' + subst;
  const stamm = (art === 'kein' ? 'kein' : 'ein');
  const artForm = stamm + ({ m:'en', f:'e', n:'' })[g];
  return artForm + ' ' + adjStem + WG_DE_EIN_END['Akk'][g] + ' ' + subst;
}
// deutsche Entsprechung der Besitzer: Präsens, Vergangenheit, Zukunft
const SB_OWNER_DE = {
  'У меня': ['Ich habe', 'Ich hatte', 'Ich werde'],
  'У тебя': ['Du hast', 'Du hattest', 'Du wirst'],
  'У него': ['Er hat', 'Er hatte', 'Er wird'],
  'У неё':  ['Sie hat', 'Sie hatte', 'Sie wird'],
  'У нас':  ['Wir haben', 'Wir hatten', 'Wir werden'],
  'У них':  ['Sie haben', 'Sie hatten', 'Sie werden'],
};
// deutscher Besitzsatz, je nach Zeit und Verneinung
function sbOwnerSentence(owner, adj, noun, number, zeit, verneint) {
  const d = SB_OWNER_DE[owner] || ['Jemand hat', 'Jemand hatte', 'Jemand wird'];
  const obj = wgGermanObject(adj, noun, number, verneint ? 'kein' : 'ein');
  if (zeit === 'past') return d[1] + ' ' + obj + '.';
  if (zeit === 'future') return d[2] + ' ' + obj + ' haben.';
  return d[0] + ' ' + obj + '.';
}
// russische Vergangenheitsform von „быть" nach Genus/Numerus der Sache
function sbBytForm(noun, number) {
  if (number === 'pl') return 'были';
  const g = nounGender(noun, nounDeclensionData[noun]);
  return g === 'f' ? 'была' : g === 'n' ? 'было' : 'был';
}

// in dem → im, zu dem → zum, bei dem → beim, zu der → zur
const WG_DE_CONTRACT = { 'in dem':'im', 'zu dem':'zum', 'bei dem':'beim', 'zu der':'zur', 'an dem':'am' };
// Ortsangaben: welche der beiden Präpositionen в/на zum Substantiv passt (sonst beide);
// leer = gar keine Ortsangabe (Personen, Zeitwörter). de: abweichende deutsche Präposition.
const WG_LOC_PREPS = {
  на: ['станция', 'улица', 'площадь', 'вокзал', 'урок', 'концерт', 'этаж', 'кухня', 'поле', 'обед', 'праздник', 'мост', 'дорога', 'гора', 'неделя', 'стул', 'нож', 'ключ', 'диван', 'лампа'],
  в: ['здание', 'церковь', 'музей', 'школа', 'страна', 'город', 'лес', 'сад', 'парк', 'магазин', 'дом', 'квартира', 'комната', 'словарь', 'письмо', 'язык', 'семья', 'жизнь', 'год', 'вопрос', 'ответ', 'слово'],
  keine: ['человек', 'ребёнок', 'друг', 'сын', 'мужчина', 'гражданин', 'сосед', 'студент', 'отец', 'врач', 'мама', 'брат', 'мать', 'дочь', 'сестра', 'утро', 'день', 'вечер', 'ночь', 'время', 'час', 'погода', 'любовь'],
};
const WG_LOC_DE = { 'урок': 'in', 'кухня': 'in', 'обед': 'bei', 'неделя': 'in', 'вокзал': 'an' };
function wgLocAllowed(p, noun) {
  if (p !== 'в' && p !== 'на') return true;
  if (WG_LOC_PREPS.keine.includes(noun)) return false;
  if (p === 'в' && WG_LOC_PREPS.на.includes(noun)) return false;
  if (p === 'на' && WG_LOC_PREPS.в.includes(noun)) return false;
  return true;
}
function wgGermanPrep(prepDe, phrase) {
  const first = phrase.split(' ')[0];
  const key = prepDe + ' ' + first;
  if (WG_DE_CONTRACT[key]) return WG_DE_CONTRACT[key] + ' ' + phrase.split(' ').slice(1).join(' ');
  return prepDe + ' ' + phrase;
}
function setWgCase(c) {
  wgState.caseScope = c;
  saveToolSettings();
  markCaseSwitcher(wgEl('case-switcher'), c);
  restartWordgroup();
}
function setWgTense(t) {
  wgState.tense = t;
  saveToolSettings();
  wgToggle('tense-present', t === 'present');
  wgToggle('tense-past', t === 'past');
  wgToggle('tense-future', t === 'future');
  if (typeof sbUnterSync === 'function') sbUnterSync();   // Hinweis „nur Präsens“ an den Unterarten (22.12.)
  restartWordgroup();
}

function toggleWordgroupHint() {
  wgState.hintVisible = !wgState.hintVisible;
  saveToolSettings();
  const btn = document.getElementById('wg-hint-toggle');
  if (btn) {
    setGtToggle(btn, wgState.hintVisible);
  }
  renderWordgroupTask();
}
// Satzbau: Kasus-Hinweis immer, erst nach einer falschen Antwort oder nie (12.11.; vorher Schalter an/aus)
function sbHintModus() { return wgState.sbHintMode || (wgState.sbHintVisible ? 'immer' : 'nie'); }
function wgHintSichtbar() { return wgState.tool !== 'sentence' || sbHintModus() === 'immer'; }
function setSbHintMode(m) {
  wgState.sbHintMode = m; wgState.sbHintVisible = m !== 'nie';
  saveToolSettings();
  markCaseSwitcher(document.getElementById('sb-hint-modes'), m);
  updateGtSettingsSummary();
  if (wgState.tool === 'sentence' && wgState.current && !wgState.answered) renderWordgroupTask();
}
// Wortgruppen/Satzbau (10.11.): automatisches Vorlesen – ein Schalter für beide Werkzeuge
function applyWgAutoSpeak() {
  const cb = document.getElementById('gramspeak-toggle'); if (cb) cb.checked = wgState.autoSpeak;
  document.querySelectorAll('#wg-speak-toggle, #sb-speak-toggle, .gram-speak-toggle').forEach(b => {
    b.classList.toggle('gt-on', wgState.autoSpeak);
    b.setAttribute('aria-pressed', wgState.autoSpeak ? 'true' : 'false');
  });
}
function toggleWgAutoSpeak() {
  wgState.autoSpeak = !wgState.autoSpeak;
  saveToolSettings();
  applyWgAutoSpeak();
  updateGtSettingsSummary();
  if (!wgState.autoSpeak && AUDIO_SUPPORTED) { try { speechSynthesis.cancel(); } catch (e) {} }
}
function wgAutoSpeak(text) { if (wgState.autoSpeak && text) speak(text); }
// Lautsprecher in Wortgruppen/Satzbau: nach der Antwort ganzer Satz, während der Wort-Tipps die aufgedeckten Wörter
function toggleWordgroupInfo() {
  const p = document.getElementById('wordgroup-info-panel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
}

// Bedeutungsklassen, damit Adjektiv und Substantiv zusammenpassen (keine „klugen Meere“):
// P Person · F Familie · O Ort · G Gegenstand · V Fahrzeug · E Essen/Trinken · Z Zeit · A Abstraktes · K Körper · W Wetter
const WG_NOUN_CLASS = {};
'студент отец врач мама брат мать дочь сестра человек ребёнок друг сын мужчина гражданин сосед'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'P'; });
'здание станция улица церковь музей площадь море мост дорога страна школа место дом город лес сад парк магазин вокзал квартира комната гора река кухня озеро поле этаж'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'O'; });
'платье стол словарь книга окно стул нож ключ дверь письмо телефон билет диван лампа юбка шапка сумка ложка вилка рубашка кровать зеркало кресло кольцо'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'G'; });
'поезд машина'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'V'; });
'вода яйцо яблоко хлеб суп сок обед'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'E'; });
'неделя время час ночь утро день год вечер праздник'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'Z'; });
'жизнь слово любовь вопрос ответ урок язык концерт'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'A'; });
'нога рука голова глаз ухо'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'K'; });
'погода'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'W'; });
'господин хозяин пролетарий'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'P'; });   // 20.12.
'колено плечо'.split(' ').forEach(n => { WG_NOUN_CLASS[n] = 'K'; });
WG_NOUN_CLASS['небо'] = 'W'; WG_NOUN_CLASS['чудо'] = 'A';
WG_NOUN_CLASS['семья'] = 'F';   // Familie: nicht jedes Personen-Adjektiv passt (keine „толстая семья“)
// je Adjektiv: [passende Klassen, zusätzlich passende einzelne Substantive]
const WG_ADJ_FIT = {
  'первый': ['POGVZA', ''], 'второй': ['OGVZA', ''], 'третий': ['OGVZA', ''], 'четвёртый': ['OGVZA', ''], 'пятый': ['OGVZA', ''],
  'шестой': ['OGVZA', ''], 'седьмой': ['OGVZA', ''], 'восьмой': ['OGVZA', ''], 'девятый': ['OGVZA', ''], 'десятый': ['OGVZA', ''],
  'новый': ['POGVZAF', ''],
  'тёплый': ['EKW', 'шапка рубашка кровать дом квартира комната кухня море озеро река город страна ночь утро день вечер'],
  'молодой': ['PF', ''],
  'синий': ['', 'море река озеро юбка шапка сумка рубашка машина дверь лампа книга кресло диван'],
  'хороший': ['POGVEZAKWF', ''],
  'большой': ['OGVAKE', 'семья'],
  'маленький': ['OGVK', 'дочь брат сестра сын ребёнок семья вопрос слово концерт'],
  'плохой': ['POGVEZAWF', ''],
  'старый': ['POGVA', ''],
  'быстрый': ['V', 'ответ река обед'],
  'медленный': ['V', 'река'],
  'красивый': ['POGV', 'язык жизнь любовь слово рука нога праздник вечер утро ночь день'],
  'умный': ['P', 'вопрос ответ слово голова книга'],
  'тёмный': ['O', 'ночь вечер утро день платье рубашка юбка шапка машина кресло дверь'],
  'светлый': ['', 'рубашка юбка шапка лампа окно голова день утро праздник музей школа дом квартира комната кухня магазин вокзал этаж'],
  'лёгкий': ['A', 'обед суп сумка стол стул кресло рубашка юбка шапка платье кольцо'],
  'тяжёлый': ['', 'стол стул диван кровать кресло сумка дверь книга словарь кольцо зеркало день неделя год время жизнь вопрос урок'],
  'холодный': ['EKW', 'дом квартира комната кухня море озеро река город страна ночь утро день вечер зеркало'],
  'горячий': ['', 'вода суп обед хлеб чай'],
  'дорогой': ['OGVE', ''],   // ohne Personen: дорогая дочь hieße „liebe“, nicht „teure“ Tochter
  'дешёвый': ['GVE', 'квартира магазин'],
  'интересный': ['PA', 'книга письмо словарь город музей парк место страна вечер день неделя год праздник'],
  'высокий': ['', 'гора дом мост здание церковь музей стул стол дверь окно лампа'],
  'низкий': ['', 'гора дом мост здание стул стол дверь окно лампа'],
  'весёлый': ['PZF', 'концерт слово'],
  'грустный': ['PZA', ''],
  'сильный': ['P', 'рука нога любовь машина'],
  'слабый': ['P', 'рука нога'],
  'чистый': ['GK', 'вода сок комната кухня дом квартира город парк лес море озеро река поле площадь школа'],
  'грязный': ['OGVK', 'вода'],
  'важный': ['PAZ', 'письмо ключ билет место'],
  'трудный': ['AZ', ''],
  'свободный': ['', 'место комната стул кресло время день вечер страна'],
  'добрый': ['P', 'слово утро день вечер ночь ответ'],
  'богатый': ['PF', 'страна город дом музей'],
  'бедный': ['PF', 'страна город дом'],
  'злой': ['P', 'слово ответ'],
  'вкусный': ['E', ''],
  'больной': ['PK', ''],
  'полный': ['', 'сумка комната дом поезд магазин музей вокзал'],
  'пустой': ['', 'сумка комната дом поезд магазин музей вокзал кухня площадь парк город квартира кресло стул место'],
  'скучный': ['PAZ', 'книга город музей письмо'],
  'мокрый': ['GKV', 'дорога поле площадь сад лес погода'],
  'широкий': ['', 'дорога река мост площадь кровать стол окно дверь юбка рука'],
  'узкий': ['', 'дорога река мост кровать стол окно дверь юбка рубашка комната кухня'],
  'сладкий': ['', 'сок яблоко'],
  'здоровый': ['PK', 'обед суп жизнь'],
  'страшный': ['', 'лес ночь вопрос слово год день дорога гора'],
  'толстый': ['P', 'книга словарь нога рука шапка'],
  'серьёзный': ['PA', ''],
  'грубый': ['P', 'слово ответ рука'],
  'древний': ['', 'город страна мост музей книга кольцо язык лес место'],
  'святой': ['', 'место вода любовь слово город праздник'],
  'длинный': ['', 'дорога река мост юбка письмо стол день ночь неделя год вечер слово вопрос ответ урок нога рука поезд'],
  'короткий': ['', 'дорога река мост юбка письмо стол день ночь неделя год вечер слово вопрос ответ урок нога рука поезд'],
  'тонкий': ['', 'книга словарь кольцо рука нога'],
  'острый': ['', 'нож вилка суп язык вопрос'],
  'мягкий': ['', 'диван кровать кресло шапка хлеб стул рука погода'],
  'твёрдый': ['', 'стол стул кровать хлеб яйцо ответ'],
  'бодрый': ['P', 'утро'],
  'простой': ['A', 'обед суп хлеб платье стол стул юбка рубашка шапка сумка дом квартира кольцо телефон'],
  'сложный': ['A', 'время'],
  'правильный': ['', 'ответ слово вопрос дорога место время'],
  'опасный': ['', 'дорога лес гора река море город место вопрос время нож'],
  'удобный': ['V', 'стул диван кресло кровать квартира дом комната место время день'],
  'честный': ['P', 'ответ слово'],
  'ленивый': ['P', ''],
  'смелый': ['P', 'слово ответ вопрос'],
  'вежливый': ['P', 'слово ответ вопрос'],
  'строгий': ['P', 'урок ответ'],
  'жадный': ['P', ''],
  'скромный': ['PF', 'дом квартира обед праздник'],
  'щедрый': ['P', ''],
  'упрямый': ['P', ''],
  'надёжный': ['PV', 'мост ключ дом телефон'],
  'нежный': ['P', 'любовь слово рука утро'],
  'наивный': ['P', 'вопрос ответ'],
  'сухой': ['', 'поле хлеб лес место погода рука рубашка день'],
  'глубокий': ['', 'море озеро река вопрос ночь'],
  'гладкий': ['', 'стол дорога зеркало кольцо рука'],
  'тупой': ['', 'нож вилка вопрос'],
  // Gesamtprüfung 25.10.: neue Tabellen-Adjektive (следующий, мужской, женский, российский, мировой
  // bewusst nicht in den Wortgruppen – die deutsche Seite ließe sich nicht sauber beugen)
  'небольшой': ['OG', ''],
  'иностранный': ['', 'язык машина студент врач гражданин'],
  'центральный': ['', 'площадь парк вокзал музей магазин'],
  'южный': ['', 'город страна море озеро'],
  'гражданский': ['', 'жизнь'],
  'медицинский': ['', 'вопрос книга школа'],
  'шершавый': ['', 'стол рука стул дверь'],
  'мелкий': ['', 'река озеро море вопрос'],
  'прозрачный': ['', 'вода озеро река море окно'],
  'уютный': ['', 'дом квартира комната кухня парк сад кресло диван вечер город'],
  'современный': ['GV', 'город дом квартира музей вокзал магазин школа язык жизнь'],
  'известный': ['PF', 'музей город парк место магазин концерт книга слово праздник'],
  'обычный': ['POGVEZAKWF', ''],
  'готовый': ['', 'обед суп ответ хлеб'],
  'круглый': ['', 'стол кольцо зеркало лампа голова'],
  'местный': ['', 'врач студент музей магазин парк школа вокзал хлеб сок праздник город лес озеро река дорога площадь'],
};
// Stoffe und Abstrakta ohne sinnvolle Mehrzahl (keine „zwei Wasser“)
const WG_MASS = new Set(['вода', 'любовь', 'жизнь', 'погода', 'хлеб', 'сок', 'время']);
function wgFits(adj, noun) {
  const f = WG_ADJ_FIT[adj];
  if (!f) return false;
  return (!!f[0] && f[0].includes(WG_NOUN_CLASS[noun] || '#')) || (' ' + f[1] + ' ').includes(' ' + noun + ' ');
}
// Zieht ein passendes Paar; plural = Mehrzahl oder Zahl 2–4 (dann keine Stoffwörter)
function wgPickAdjNoun(plural, erlaubt, adjOk) {
  let nouns = plural ? wgState.pairs.nouns.filter(n => !WG_MASS.has(n)) : wgState.pairs.nouns;
  if (erlaubt) { const e = nouns.filter(n => erlaubt.has(n)); if (e.length) nouns = e; }
  for (let i = 0; i < 60; i++) {
    const noun = wgRand(nouns);
    const adjs = wgState.pairs.adjs.filter(a => wgFits(a, noun) && (!adjOk || adjOk(a)));
    if (adjs.length) return { adj: wgRand(adjs), noun };
  }
  return { adj: wgRand(wgState.pairs.adjs), noun: wgRand(nouns) };
}

function buildWordgroupPairs() {
  let adjs = Object.keys(declensionData);
  let nouns = Object.keys(nounDeclensionData).filter(n => {
    return nounHas(n, 'sg') && nounHas(n, 'pl');
  });
  if (wgState.difficulty === 'easy') {
    // nur harte Adjektive und reguläre Substantive (keine Sonderfälle)
    adjs = adjs.filter(a => typeof isHardAdj === 'function' ? isHardAdj(a) : true);
    nouns = nouns.filter(n => typeof isIrregularNoun === 'function' ? !isIrregularNoun(n) : true);
  }
  return { adjs, nouns };
}
function setWgDifficulty(d) {
  wgState.difficulty = d;
  saveToolSettings();
  wgToggle('diff-all', d === 'all');
  wgToggle('diff-easy', d === 'easy');
  wgState.pairs = buildWordgroupPairs();
  restartWordgroup();
}

function setWgNumber(num) {
  wgState.number = num;
  saveToolSettings();
  wgToggle('num-btn-sg', num === 'sg');
  wgToggle('num-btn-pl', num === 'pl');
  restartWordgroup();
}
// Die Aufgaben werden von zwei Werkzeugen genutzt: „Wortgruppen" (Phrasen)
// und „Satzbau" (ganze Sätze). Beide teilen sich den Generator, haben aber
// eigene Panels. wgState.tool entscheidet, auf welche Elemente geschrieben wird.
const WG_PHRASE_TYPES = ['adjnoun','detnoun','numadjnoun','prepphrase'];
const WG_SENTENCE_TYPES = ['sentence','prepsentence','possession','negation','dative','question','modal','imperative','place','nebensatz','rede','gespraech'];
function wgId(suffix) { return (wgState.tool === 'sentence' ? 'sb-' : 'wg-') + suffix; }
function wgEl(suffix) { return document.getElementById(wgId(suffix)); }
// Markierung setzen, falls das Bedienelement in diesem Panel existiert
function wgToggle(suffix, on) { const el = wgEl(suffix); if (el) el.classList.toggle('active', on); }

// Beide Panels haben denselben Unterbau: Aufgabe, Eingabe, Bausteinbereich,
// Knöpfe, Ergebnis. Er wird aus einer Vorlage erzeugt, damit Änderungen nicht
// an zwei Stellen gepflegt werden müssen. Nur die Werkzeugleisten oben
// unterscheiden sich und stehen weiterhin im HTML.
function wgPanelBodyHtml(p) {
  const ph = p === 'sb' ? 'Satz eingeben…' : 'Antwort eingeben…';
  return '<div class="gt-task"><div class="case-question" id="' + p + '-q"></div>'
    + '<div class="gt-task-tools"><button class="tool-btn gt-icon-btn" id="' + p + '-speak-btn" onclick="speakWordgroup()" disabled title="Anhören – erst nach dem Prüfen" aria-label="Russisch anhören (erst nach dem Prüfen)"><i class="ti ti-volume"></i></button></div></div>'
    + '<div class="conj-row" id="' + p + '-input-row" style="grid-template-columns: 1fr;">'
    + '<input type="text" class="conj-input" id="' + p + '-input" autocomplete="off" placeholder="' + ph + '"'
    + ' onkeydown="if(event.key===\'Enter\') checkWordgroup()">'
    + '</div>'
    + '<div id="' + p + '-click-area" style="display:none">'
    + '<div id="' + p + '-answer-row" class="sb-answer-row" data-placeholder="Bausteine antippen…" style="min-height:42px; padding:9px 12px; border:1px dashed var(--c-border-input); border-radius:10px; margin-bottom:8px; font-size:16px;"></div>'
    + '<div id="' + p + '-word-bank" class="sb-word-bank" style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;"></div>'
    + '<div class="conj-actions"><button class="tool-btn" onclick="undoWgWord()"><i class="ti ti-backspace"></i> Zurück</button></div>'
    + '</div>'
    + '<div class="wg-stepwise" id="' + p + '-stepwise" style="display:none"></div>'
    + '<div class="conj-actions gt-actions">'
    + '<button class="tool-btn gt-primary" onclick="checkWordgroup()"><i class="ti ti-check"></i> Prüfen <kbd class="gt-kbd" aria-hidden="true">⏎</kbd></button>'
    + '<button class="tool-btn" id="' + p + '-step-btn" style="display:none" onclick="revealWordgroupStep()" title="Deckt das nächste Wort der Lösung auf"><i class="ti ti-bulb"></i> Wort-Tipp <kbd class="gt-kbd" aria-hidden="true">2</kbd></button>'
    + '<button class="tool-btn" onclick="revealWordgroup()"><i class="ti ti-eye"></i> Lösung zeigen <kbd class="gt-kbd" aria-hidden="true">3</kbd></button>'
    + '<button class="tool-btn" onclick="nextWordgroup()">Weiter <i class="ti ti-arrow-right"></i><kbd aria-hidden="true" class="gt-kbd gt-kbd-next">⏎</kbd></button>'
    + '</div>'
    + '<div class="conj-result" id="' + p + '-result" role="status" aria-live="polite"></div>'
    + '<div class="conj-result" id="' + p + '-score"></div>';
}
function wgRenderPanelBodies() {
  ['wg', 'sb'].forEach(p => {
    const el = document.getElementById(p + '-body');
    if (el && !el.firstChild) el.innerHTML = wgPanelBodyHtml(p);
  });
}

