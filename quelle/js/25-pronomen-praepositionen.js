function pronounEntry(p) {
  if (pronounDeclensionData[p]) return { kind: 'simple', d: pronounDeclensionData[p] };
  if (pronounExtraData[p]) return { kind: 'simple', d: pronounExtraData[p] };
  if (possessiveData[p]) return { kind: 'gender', d: possessiveData[p] };
  if (demonstrativeData[p]) return { kind: 'gender', d: demonstrativeData[p] };
  if (relativeData[p]) return { kind: 'gender', d: relativeData[p] };
  return null;
}
function togglePronounInfo() {
  const panel = document.getElementById('pronoun-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

let pronounGender = 'masc';
const PRONOUN_GENDERS = ['masc', 'fem', 'neut', 'plural'];
function setPronounGender(g, ohneTabelle) {
  if (!PRONOUN_GENDERS.includes(g)) return;
  pronounGender = g;
  saveToolSettings();
  ['masc','fem','neut','plural'].forEach(x => {
    const b = document.getElementById('pronoun-gender-' + x);
    if (b) b.classList.toggle('active', x === g);
  });
  if (!ohneTabelle) renderPronounTable();
}
// Weiter nach Gewusst/Nicht gewusst bzw. zweitem „Prüfen“ (29.11.): Pronomen mit Geschlecht gehen erst
// m → f → n → Pl durch, nach Pl (und bei Pronomen ohne Geschlecht) kommt das nächste Pronomen, wieder ab m.
function pronounHatGeschlecht() { const e = pronounEntry((document.getElementById('pronoun-select') || {}).value); return !!e && e.kind === 'gender'; }
function pronounNaechstesGeschlecht() { const i = PRONOUN_GENDERS.indexOf(pronounGender); return pronounHatGeschlecht() && i >= 0 && i < PRONOUN_GENDERS.length - 1 ? PRONOUN_GENDERS[i + 1] : null; }
function pronounWeiter() { const g = pronounNaechstesGeschlecht(); if (g) setPronounGender(g); else pronounNaechstes(); }
// „Nächstes Pronomen“: springt gleich zum nächsten Pronomen und beginnt dort bei m
function pronounNaechstes() { setPronounGender('masc', true); nextPronounItem(); }

function openPronoun() {
  const select = document.getElementById('pronoun-select');
  const vorher = select.value;
  select.innerHTML = PRONOUN_GROUPS.map(([label, liste]) =>
    '<optgroup label="' + label + '">' + liste().map(p => `<option value="${p}">${p}</option>`).join('') + '</optgroup>').join('');
  if (!applySavedSelect('pronoun-select') && vorher) select.value = vorher;
  renderPronounTable();
  showGrammarPanel('pronoun');
}

let pronounAllCorrect = false;
let pronounAttempted = false;   // Lernstand nur beim ersten vollständigen Versuch je Pronomen
function renderPronounTable() {
  pronounAllCorrect = false;
  pronounAttempted = false;
  saveToolSettings();
  gtTableReset('#pronoun-grid');
  const pron = document.getElementById('pronoun-select').value || 'я';
  refreshFormPicker('pronoun');
  const eintrag = pronounEntry(pron) || pronounEntry('я');
  const isPoss = eintrag.kind === 'gender';
  const genderSwitcher = document.getElementById('pronoun-gender-switcher');
  if (genderSwitcher) genderSwitcher.style.display = isPoss ? '' : 'none';

  let forms, de, note;
  if (isPoss) {
    const d = eintrag.d;
    const gk = PRONOUN_GENDERS.includes(pronounGender) ? pronounGender : 'masc';
    forms = d[gk] || d.masc;
    const gLabel = { masc:'männlich', fem:'weiblich', neut:'Neutrum', plural:'Mehrzahl' }[gk];
    de = d.de + ' — ' + gLabel;
    note = d.note;
  } else {
    const data = eintrag.d;
    forms = data.forms; de = data.de; note = data.note;
  }
  document.getElementById('pronoun-de-hint').innerHTML = '<b lang="ru">' + pron + '</b> — ' + de;
  const noteEl = document.getElementById('pronoun-note');
  if (note) { noteEl.textContent = note; noteEl.style.display = grammarNotesVisible ? 'block' : 'none'; }
  else noteEl.style.display = 'none';
  const grid = document.getElementById('pronoun-grid');
  // Fälle ohne Form (себя hat keinen Nominativ) erscheinen nicht als Eingabefeld
  grid.innerHTML = Object.keys(forms).filter(k => forms[k] !== '—').map((kasus, i) => `
    <div class="conj-row">
      <span class="conj-pronoun">${kasus}</span>
      <input type="text" class="conj-input" id="pronoun-input-${i}" data-answer="${forms[kasus]}" aria-label="${CF_KASUS_NAME[kasus] || kasus}" autocomplete="off" onkeydown="gtTableEnter(event, checkPronounTable)">
      <button class="conj-reveal-one-btn" onclick="revealPronounRow(${i})" title="Nur diese Form anzeigen" aria-label="Nur diese Form anzeigen"><i class="ti ti-eye"></i></button>
    </div>`).join('');
  document.getElementById('pronoun-result').textContent = '';
  document.getElementById('pronoun-after').innerHTML = '';
}
function showPronounAfter() {
  const f = {}; document.querySelectorAll('#pronoun-grid .conj-row').forEach(r => { f[r.querySelector('.conj-pronoun').textContent] = r.querySelector('input').dataset.answer; });
  const gleich = gtGleicheFormen(f);
  document.getElementById('pronoun-after').innerHTML =
    '<button class="tool-btn" type="button" onclick="gtSpeakGrid(\'pronoun-grid\')"><i class="ti ti-volume"></i> Tabelle anhören</button>' +
    (gleich.length ? '<div class="noun-gleich"><b>Gleiche Formen:</b> ' + gleich.join(' · ') + '</div>' : '');
}

// Eigene Prüfung statt checkGridInputs: die н-Variante in Klammern ist optional
// — sowohl "его" als auch "него" (oder die volle Klammerform) gelten.
function checkPronounTable() {
  // Zweiter Klick auf „Prüfen", wenn schon alles richtig war → nächstes Pronomen
  if (pronounAllCorrect) { pronounWeiter(); return; }
  if (gtTablePre('#pronoun-grid', pronounWeiter)) return;
  const inputs = document.querySelectorAll('#pronoun-grid .conj-input');
  let correctCount = 0, typoCount = 0;
  inputs.forEach(input => {
    input.classList.remove('revealed');
    clearPartialFeedback(input);
    const answer = input.dataset.answer;
    const val = normalizeYo(input.value.trim().toLowerCase());
    if (!val) { input.classList.remove('correct', 'wrong'); return; }
    const base = answer.replace(/\s*\([^)]*\)/, '');
    const nVar = (answer.match(/\(([^)]*)\)/) || [])[1];
    const kandidaten = [base, answer].concat(nVar ? [nVar] : []);
    let res = { ok: false, typo: false };
    for (const k of kandidaten) {
      const r = gramMatch(val, k);
      if (r.ok && (!res.ok || !r.typo)) res = r;
    }
    const ok = res.ok;
    input.classList.toggle('correct', ok);
    input.classList.toggle('wrong', !ok);
    if (ok) correctCount++;
    if (!ok || res.typo) setPartialFeedback(input, base);
    if (res.typo) typoCount++;
  });
  document.getElementById('pronoun-result').textContent = correctCount + ' / ' + inputs.length + ' richtig'
    + (typoCount ? ' (' + typoCount + ' mit Tippfehler)' : '');
  // Lernstand je Pronomen: vollständig richtig = gelernt
  const pron = (document.getElementById('pronoun-select') || {}).value;
  const gefuellt = [...inputs].filter(i => i.value.trim()).length;
  gtTablePost('#pronoun-grid');
  const hilfe = gtTableHelped('#pronoun-grid');
  if (pron && gefuellt === inputs.length && inputs.length && !pronounAttempted) {
    pronounAttempted = true;
    if (hilfe) progressSeen(pronounSrsKey(pron), pron);
    else progressMark(pronounSrsKey(pron), pron, correctCount === inputs.length);
  }
  pronounAllCorrect = inputs.length > 0 && gefuellt === inputs.length && correctCount === inputs.length;
  if (gefuellt === inputs.length && inputs.length) showPronounAfter();
  if (pronounAllCorrect) {
    document.getElementById('pronoun-result').textContent =
      correctCount + ' / ' + inputs.length + ' richtig' + (hilfe ? GT_HELP_NOTE : '') + ' — nochmal „Prüfen“ für ' + (pronounNaechstesGeschlecht() ? 'das nächste Geschlecht' : 'das nächste Pronomen');
  }
}

function revealPronounTable() {
  const pron = (document.getElementById('pronoun-select') || {}).value, neu = !!pron && !pronounAttempted && !pronounAllCorrect;
  revealFormTable('pronoun-grid', 'pronoun-result');
  showPronounAfter();
  if (neu) { const key = pronounSrsKey(pron); progressSeen(key, pron); gtTableRateOffer('pronoun-grid', ok => { pronounAttempted = true; progressMark(key, pron, ok); }, pronounWeiter); }
}

function revealPronounRow(i) {
  const input = document.getElementById('pronoun-input-' + i);
  if (!input) return;
  clearPartialFeedback(input);
  input.value = input.dataset.answer;
  input.classList.remove('correct', 'wrong');
  input.classList.add('revealed');
  // Aufgedeckte Form vorlesen (Schalter „Vorlesen“); н-Variante in Klammern nicht mitsprechen
  wgAutoSpeak(String(input.dataset.answer).replace(/\s*\([^)]*\)/, ''));
  gtTableAllRevealed(input);
}

// ── Kasus-Drill (Präpositionenrektion) ──────────────────────────
// Jede Präposition der Kategorie mit ihrem regierten Kasus. Präpositionen
// mit zwei Kasus stehen zweimal in der Liste – einmal je Bedeutung –,
// damit die Unterscheidung Richtung/Ort selbst geübt wird.
const CASE_LABELS = ['Gen.', 'Dat.', 'Akk.', 'Instr.', 'Präp.'];
const PREP_CASES = [
  { prep: "в",           de: "in",              hint: "Richtung – wohin?", kasus: "Akk.",   dual: true },
  { prep: "в",           de: "in",              hint: "Ort – wo?",         kasus: "Präp.",  dual: true },
  { prep: "на",          de: "auf",             hint: "Richtung – wohin?", kasus: "Akk.",   dual: true },
  { prep: "на",          de: "auf",             hint: "Ort – wo?",         kasus: "Präp.",  dual: true },
  { prep: "за",          de: "hinter, für",     hint: "Richtung – wohin?", kasus: "Akk.",   dual: true },
  { prep: "за",          de: "hinter",          hint: "Ort – wo?",         kasus: "Instr.", dual: true },
  { prep: "под",         de: "unter",           hint: "Richtung – wohin?", kasus: "Akk.",   dual: true },
  { prep: "под",         de: "unter",           hint: "Ort – wo?",         kasus: "Instr.", dual: true },
  { prep: "с",           de: "mit",             hint: "Begleitung",        kasus: "Instr.", dual: true },
  { prep: "с",           de: "von, seit",       hint: "Herkunft, Zeit",    kasus: "Gen.",   dual: true },
  { prep: "у",           de: "bei",             hint: "",                  kasus: "Gen." },
  { prep: "из",          de: "aus",             hint: "",                  kasus: "Gen." },
  { prep: "от",          de: "von",             hint: "",                  kasus: "Gen." },
  { prep: "для",         de: "für",             hint: "",                  kasus: "Gen." },
  { prep: "без",         de: "ohne",            hint: "",                  kasus: "Gen." },
  { prep: "до",          de: "bis",             hint: "",                  kasus: "Gen." },
  { prep: "после",       de: "nach",            hint: "",                  kasus: "Gen." },
  { prep: "кроме",       de: "außer",           hint: "",                  kasus: "Gen." },
  { prep: "вместо",      de: "statt",           hint: "",                  kasus: "Gen." },
  { prep: "вокруг",      de: "ringsherum",      hint: "",                  kasus: "Gen." },
  { prep: "вдоль",       de: "entlang",         hint: "",                  kasus: "Gen." },
  { prep: "напротив",    de: "gegenüber",       hint: "",                  kasus: "Gen." },
  { prep: "среди",       de: "inmitten",        hint: "",                  kasus: "Gen." },
  { prep: "ради",        de: "zuliebe",         hint: "",                  kasus: "Gen." },
  { prep: "насчёт",      de: "bezüglich",       hint: "",                  kasus: "Gen." },
  { prep: "вследствие",  de: "infolge",         hint: "",                  kasus: "Gen." },
  { prep: "из-за",       de: "wegen",           hint: "",                  kasus: "Gen." },
  { prep: "против",      de: "gegen",           hint: "",                  kasus: "Gen." },
  { prep: "около",       de: "neben, bei",      hint: "",                  kasus: "Gen." },
  { prep: "мимо",        de: "vorbei",          hint: "",                  kasus: "Gen." },
  { prep: "возле",       de: "neben",           hint: "",                  kasus: "Gen." },
  { prep: "поперёк",     de: "quer",            hint: "",                  kasus: "Gen." },
  { prep: "внутри",      de: "innerhalb",       hint: "",                  kasus: "Gen." },
  { prep: "к",           de: "zu",              hint: "",                  kasus: "Dat." },
  { prep: "по",          de: "entlang",         hint: "",                  kasus: "Dat." },
  { prep: "благодаря",   de: "dank",            hint: "",                  kasus: "Dat." },
  { prep: "согласно",    de: "gemäß",           hint: "",                  kasus: "Dat." },
  { prep: "вопреки",     de: "entgegen",        hint: "",                  kasus: "Dat." },
  { prep: "через",       de: "durch",           hint: "",                  kasus: "Akk." },
  { prep: "сквозь",      de: "hindurch",        hint: "",                  kasus: "Akk." },
  { prep: "перед",       de: "vor",             hint: "",                  kasus: "Instr." },
  { prep: "над",         de: "über",            hint: "(oberhalb)",        kasus: "Instr." },
  { prep: "между",       de: "zwischen",        hint: "",                  kasus: "Instr." },
  { prep: "о",           de: "über",            hint: "",                  kasus: "Präp." },
  { prep: "при",         de: "bei",             hint: "",                  kasus: "Präp." },
];
// „Form bilden“: Mini-Sätze je Präposition und Fall, dazu nur Substantive, die
// inhaltlich passen (10.11.). pl: auch im Plural sinnvoll; only: 'pl' = nur Plural;
// pde: eigene deutsche Bedeutung für diesen Satz; f: Formen am Satz (siehe вследствие/согласно/вопреки unten).
const CASE_P_PERS = ['брат', 'сестра', 'друг', 'мама', 'отец', 'сын', 'дочь', 'сосед', 'врач', 'мать'];
const PREP_SATZ = {
  'в:Akk.':  [{ ru: 'Мы идём ___.', de: 'Wir gehen ___.', n: ['школа', 'магазин', 'парк', 'музей', 'сад', 'лес', 'город', 'церковь', 'комната', 'кухня'] }],
  'в:Präp.': [{ ru: 'Мы были ___.', de: 'Wir waren ___.', pl: true, n: ['школа', 'магазин', 'парк', 'музей', 'сад', 'лес', 'город', 'церковь', 'комната', 'кухня'] }],
  'на:Akk.': [{ ru: 'Я кладу ключ ___.', de: 'Ich lege den Schlüssel ___.', n: ['стол', 'стул', 'диван', 'кровать', 'кресло'] },
              { ru: 'Мы идём ___.', de: 'Wir gehen ___.', n: ['вокзал', 'концерт', 'урок', 'обед', 'станция', 'улица', 'площадь', 'праздник'] }],
  'на:Präp.': [{ ru: 'Книга лежит ___.', de: 'Das Buch liegt ___.', n: ['стол', 'стул', 'диван', 'кровать', 'кресло'] },
               { ru: 'Мы встретились ___.', de: 'Wir haben uns ___ getroffen.', n: ['мост', 'улица', 'площадь', 'станция', 'вокзал', 'концерт', 'урок', 'праздник'] }],
  'за:Akk.': [{ ru: 'Мы садимся ___.', de: 'Wir setzen uns ___.', n: ['стол'] },
              { ru: 'Солнце зашло ___.', de: 'Die Sonne ging ___ unter.', pl: true, n: ['гора', 'лес', 'дом', 'здание'] }],
  'за:Instr.': [{ ru: 'Машина стоит ___.', de: 'Das Auto steht ___.', pl: true, n: ['дом', 'здание', 'магазин', 'вокзал', 'школа', 'церковь', 'сад', 'парк'] }],
  'под:Akk.': [{ ru: 'Кошка залезла ___.', de: 'Die Katze kroch ___.', n: ['стол', 'стул', 'диван', 'кровать', 'кресло', 'машина'] }],
  'под:Instr.': [{ ru: 'Кошка спит ___.', de: 'Die Katze schläft ___.', n: ['стол', 'стул', 'диван', 'кровать', 'кресло', 'машина'] }],
  'с:Instr.': [{ ru: 'Я гуляю ___.', de: 'Ich gehe ___ spazieren.', pl: true, n: ['брат', 'сестра', 'друг', 'мама', 'отец', 'сын', 'дочь', 'мать', 'сосед', 'ребёнок'] }],
  'с:Gen.':  [{ ru: 'Он вернулся ___.', de: 'Er kam ___ zurück.', n: ['урок', 'концерт', 'вокзал', 'станция', 'обед', 'улица'] }],
  'у:Gen.':  [{ ru: 'Я был ___.', de: 'Ich war ___.', pl: true, n: ['врач', 'брат', 'сестра', 'друг', 'мама', 'отец', 'сосед', 'мать', 'дочь'] }],
  'из:Gen.': [{ ru: 'Мы вернулись ___.', de: 'Wir kamen ___ zurück.', n: ['школа', 'магазин', 'парк', 'музей', 'лес', 'сад', 'город', 'церковь'] }],
  'от:Gen.': [{ ru: 'Я получил письмо ___.', de: 'Ich habe einen Brief ___ bekommen.', pl: true, n: CASE_P_PERS }],
  'для:Gen.': [{ ru: 'Это подарок ___.', de: 'Das ist ein Geschenk ___.', pl: true, n: [...CASE_P_PERS, 'семья'] }],
  'без:Gen.': [{ ru: 'Он ушёл ___.', de: 'Er ging ___ weg.', n: ['шапка', 'сумка', 'ключ', 'телефон', 'билет'] }],
  'до:Gen.': [{ ru: 'Мы дошли ___.', de: 'Wir gingen ___.', n: ['вокзал', 'станция', 'мост', 'река', 'школа', 'магазин', 'парк', 'лес'] }],
  'после:Gen.': [{ ru: 'Мы встретимся ___.', de: 'Wir treffen uns ___.', pl: true, n: ['урок', 'обед', 'концерт', 'праздник'] }],
  'кроме:Gen.': [{ ru: 'Все пришли, ___.', de: 'Alle sind gekommen, ___.', pl: true, n: ['брат', 'сестра', 'друг', 'сосед', 'врач', 'отец', 'мама'] }],
  'вместо:Gen.': [{ ru: 'Он пришёл ___.', de: 'Er kam ___.', n: ['брат', 'сестра', 'друг', 'отец', 'мама', 'сосед', 'врач'] }],
  'вокруг:Gen.': [{ ru: 'Дети бегают ___.', de: 'Die Kinder laufen ___ herum.', n: ['дом', 'стол', 'озеро', 'здание', 'церковь'] }],
  'вдоль:Gen.': [{ ru: 'Мы идём ___.', de: 'Wir gehen ___ entlang.', n: ['река', 'дорога', 'улица', 'озеро', 'море', 'лес'] }],
  'напротив:Gen.': [{ ru: 'Мы живём ___.', de: 'Wir wohnen ___.', n: ['школа', 'магазин', 'парк', 'музей', 'вокзал', 'церковь', 'станция'] }],
  'среди:Gen.': [{ ru: 'Дом стоит ___.', de: 'Das Haus steht ___.', n: ['лес', 'поле'] }],
  'ради:Gen.': [{ ru: 'Он сделал это ___.', de: 'Er tat es ___.', n: ['мама', 'семья', 'сын', 'дочь', 'брат', 'сестра', 'друг', 'любовь'] }],
  'насчёт:Gen.': [{ ru: 'Я звоню ___.', de: 'Ich rufe ___ an.', n: ['билет', 'квартира', 'урок', 'концерт', 'машина'] }],
  'из-за:Gen.': [{ ru: 'Он опоздал ___.', de: 'Er kam ___ zu spät.', n: ['поезд', 'погода', 'брат', 'сестра', 'друг', 'сосед'] }],
  'против:Gen.': [{ ru: 'Мы играем ___.', de: 'Wir spielen ___.', n: ['брат', 'сестра', 'друг', 'сосед', 'отец'] }],
  'около:Gen.': [{ ru: 'Мы ждём ___.', de: 'Wir warten ___.', n: ['школа', 'магазин', 'вокзал', 'станция', 'музей', 'церковь', 'дом', 'мост', 'парк'] }],
  'мимо:Gen.': [{ ru: 'Мы прошли ___.', de: 'Wir gingen ___ vorbei.', n: ['школа', 'магазин', 'музей', 'вокзал', 'церковь', 'парк', 'дом', 'здание', 'станция'] }],
  'возле:Gen.': [{ ru: 'Он живёт ___.', de: 'Er wohnt ___.', n: ['школа', 'парк', 'вокзал', 'станция', 'озеро', 'река', 'лес', 'море'] }],
  'поперёк:Gen.': [{ ru: 'Дерево лежит ___.', de: 'Ein Baum liegt ___.', n: ['дорога', 'улица', 'река'] }],
  'внутри:Gen.': [{ ru: '___ было тепло.', de: '___ war es warm.', n: ['здание', 'дом', 'машина', 'комната', 'квартира', 'церковь', 'музей'] }],
  'к:Dat.': [{ ru: 'Я иду ___.', de: 'Ich gehe ___.', pl: true, n: ['врач', 'брат', 'сестра', 'друг', 'мама', 'отец', 'сосед', 'мать', 'дочь'] }],
  'по:Dat.': [{ ru: 'Мы гуляем ___.', de: 'Wir spazieren ___.', pl: true, n: ['парк', 'улица', 'город', 'лес', 'сад', 'поле', 'площадь', 'дорога', 'мост'] }],
  'благодаря:Dat.': [{ ru: 'Я сдал экзамен ___.', de: 'Ich habe die Prüfung ___ bestanden.', n: ['брат', 'сестра', 'друг', 'мама', 'отец', 'сосед'] }],
  'через:Akk.': [{ ru: 'Мы идём ___.', de: 'Wir gehen ___.', n: ['парк', 'лес', 'улица', 'мост', 'площадь', 'поле', 'дорога', 'сад', 'река'] },
                 { ru: 'Я вернусь ___.', de: 'Ich komme ___ zurück.', pde: 'in', n: ['час', 'неделя', 'год', 'день'] }],
  'сквозь:Akk.': [{ ru: 'Свет проходит ___.', de: 'Das Licht geht ___ hindurch.', n: ['окно', 'вода', 'лес'] }],
  'перед:Instr.': [{ ru: 'Мы встретились ___.', de: 'Wir haben uns ___ getroffen.', n: ['школа', 'магазин', 'музей', 'вокзал', 'церковь', 'дом', 'здание', 'станция'] },
                   { ru: 'Я позвоню ___.', de: 'Ich rufe ___ an.', n: ['урок', 'обед', 'концерт'] }],
  'над:Instr.': [{ ru: 'Лампа висит ___.', de: 'Die Lampe hängt ___.', n: ['стол', 'диван', 'кровать', 'кресло', 'дверь', 'зеркало', 'окно'] }],
  'между:Instr.': [{ ru: 'Дети играют ___.', de: 'Die Kinder spielen ___.', only: 'pl', n: ['дом', 'машина', 'здание'] }],
  'о:Präp.': [{ ru: 'Мы говорим ___.', de: 'Wir sprechen ___.', n: ['брат', 'сестра', 'друг', 'мама', 'отец', 'погода', 'город', 'школа', 'урок', 'концерт', 'ответ', 'озеро'] }],
  'при:Präp.': [{ ru: 'Не говори это ___.', de: 'Sag das nicht ___.', pde: 'in Gegenwart von', pl: true, n: ['мама', 'отец', 'ребёнок', 'брат', 'сестра', 'сосед', 'мать', 'дочь'] }],
  // Formen am Satz (29.11., #238): f = Substantiv → [Form im verlangten Fall, Übersetzung der Karte] für Substantive
  // ohne Deklinationstabelle (nur Einzahl); die Tabelle bekommt nur neue Muster und Sonderfälle
  'вследствие:Gen.': [{ ru: 'Матч отменили ___.', de: 'Das Spiel wurde ___ abgesagt.', n: ['дождь', 'снег', 'туман'],
    f: { 'дождь': ['дождя', 'Regen'], 'снег': ['снега', 'Schnee'], 'туман': ['тумана', 'Nebel'] } }],
  'согласно:Dat.': [{ ru: 'Мы работаем ___.', de: 'Wir arbeiten ___.', n: ['план', 'правило', 'закон', 'расписание', 'договор'],
    f: { 'план': ['плану', 'Plan'], 'правило': ['правилу', 'Regel'], 'закон': ['закону', 'Gesetz'], 'расписание': ['расписанию', 'Stundenplan'], 'договор': ['договору', 'Vertrag'] } }],
  'вопреки:Dat.': [{ ru: 'Он сделал это ___.', de: 'Er tat es ___.', n: ['совет', 'приказ', 'запрет'],
    f: { 'совет': ['совету', 'Rat'], 'приказ': ['приказу', 'Anweisung'], 'запрет': ['запрету', 'Verbot'] } }],
};
// Formen eines Substantivs im Drill: aus der Deklinationstabelle oder vom Satz (f, nur Einzahl, nur der verlangte Fall)
function caseNounData(id, noun) {
  const satz = (PREP_SATZ[id] || []).find(z => z.f && z.f[noun]);
  if (!satz) return nounDeclensionData[noun];
  const [form, de] = satz.f[noun];
  return { de, typeLabel: '', sg: { 'Nom.': noun, [id.split(':')[1]]: form } };
}
function caseNounHas(id, noun, num) { const f = (caseNounData(id, noun) || {})[num]; return !!f && !!f['Nom.'] && f['Nom.'] !== '—'; }
function casePrepId(p) { return p.prep + ':' + p.kasus; }
// Zustand: Kasus-Drill
const caseState = {
  scope: 'all',
  mode: 'abstract',
  hintVisible: true,
  queue: [],
  index: 0,
  correct: 0,
  answered: 0,
  fehler: [],
  kasus: 'all',      // nur Präpositionen mit diesem Fall (10.11.)
  plural: false,     // „Form bilden“ auch im Plural
  wordCurrent: null,
  wordQueue: [],
  wordIndex: 0,
  wordCorrect: 0,
  wordFehler: [],
  wordAnswered: false,
};
function toggleCaseHint() {
  caseState.hintVisible = !caseState.hintVisible;
  saveToolSettings();
  const hintEl = document.getElementById('case-word-hint');
  if (hintEl) hintEl.style.visibility = caseState.hintVisible ? 'visible' : 'hidden';
  const btn = document.getElementById('case-hint-toggle');
  if (btn) {
    setGtToggle(btn, caseState.hintVisible);
  }
  updateGtSettingsSummary();
}

function setCaseMode(mode) {
  caseState.mode = mode;
  gtSetDone('overlay-casedrill', false);
  saveToolSettings();
  document.getElementById('case-mode-btn-abstract').classList.toggle('active', mode === 'abstract');
  document.getElementById('case-mode-btn-word').classList.toggle('active', mode === 'word');
  const abstractUI = mode === 'abstract';
  document.getElementById('case-options').style.display = abstractUI ? '' : 'none';
  document.getElementById('case-input-row').style.display = abstractUI ? 'none' : '';
  document.getElementById('case-input-actions').style.display = abstractUI ? 'none' : '';
  document.getElementById('case-choice-actions').style.display = abstractUI ? '' : 'none';
  ['case-hint-toggle', 'case-plural-toggle', 'case-kasus-group'].forEach(id => { document.getElementById(id).style.display = abstractUI ? 'none' : ''; });
  applyCaseMenu();
  updateGtSettingsSummary();
  restartCaseDrill();
}

function toggleCaseInfo() {
  const panel = document.getElementById('case-info-panel');
  const open = panel.style.display === 'none';
  if (open) {
    const rows = CASE_LABELS.map(k => {
      const preps = PREP_CASES.filter(p => p.kasus === k).map(p => p.prep);
      return '<tr><td>' + k + '</td><td>' + [...new Set(preps)].join(', ') + '</td></tr>';
    }).join('');
    document.getElementById('case-info-table').innerHTML =
      '<tr><th>Kasus</th><th>Präpositionen</th></tr>' + rows;
  }
  panel.style.display = open ? 'block' : 'none';
}

function openCaseDrill() {
  restartCaseDrill();
  showGrammarPanel('casedrill');
}

// Menü an den Zustand angleichen (Fall-Auswahl, Plural)
function applyCaseMenu() {
  markCaseSwitcher(document.getElementById('case-kasus-chips'), caseState.kasus);
  const pl = document.getElementById('case-plural-toggle');
  if (pl) { pl.classList.toggle('gt-on', caseState.plural); pl.setAttribute('aria-pressed', caseState.plural ? 'true' : 'false'); }
}
function setCaseKasus(k) {
  caseState.kasus = k;
  saveToolSettings(); applyCaseMenu(); updateGtSettingsSummary();
  restartCaseDrill();
}
function toggleCasePlural() {
  caseState.plural = !caseState.plural;
  saveToolSettings(); applyCaseMenu(); updateGtSettingsSummary();
  if (caseState.mode === 'word') restartCaseDrill();
}
function setCaseScope(scope) {
  caseState.scope = scope;
  saveToolSettings();
  document.getElementById('case-scope-btn-all').classList.toggle('active', scope === 'all');
  document.getElementById('case-scope-btn-single').classList.toggle('active', scope === 'single');
  document.getElementById('case-scope-btn-dual').classList.toggle('active', scope === 'dual');
  restartCaseDrill();
}

// Liefert die aktive Präpositionsmenge je nach Scope.
function caseScopePool() {
  let pool = PREP_CASES;
  if (caseState.scope === 'dual') pool = pool.filter(p => p.dual);
  if (caseState.scope === 'single') pool = pool.filter(p => !p.dual);
  if (caseState.kasus !== 'all' && caseState.mode === 'word') pool = pool.filter(p => p.kasus === caseState.kasus);
  return pool;
}

function restartCaseDrill() {
  if (caseState.mode === 'word') { restartCaseWord(); return; }
  // Runde mit Rundengröße Aufgaben wie überall (13.11./24.11.): bevorzugt neue und noch nicht sichere Präpositionen
  const pool = caseScopePool(), ids = pool.map(it => it.prep + ':' + it.kasus), queue = [];
  let prev = null;
  const ziel = gtRundeZiel(ids, 'case');
  while (queue.length < ziel) {
    const id = progressNext('case', ids.filter(x => !queue.includes(x)), prev);
    queue.push(id); prev = id;
  }
  startCaseRound(queue.map(id => pool[ids.indexOf(id)]));
}
function startCaseRound(queue) {
  caseState.queue = queue;
  caseState.index = 0;
  caseState.correct = 0;
  caseState.answered = 0;
  caseState.fehler = [];
  renderCaseQuestion();
}
function repeatCaseErrors() { if (caseState.fehler.length) startCaseRound(shuffleInPlace(caseState.fehler.slice())); }

function renderCaseQuestion() {
  gtChoiceReset(CASE_CHOICE);
  const qEl = document.getElementById('case-question');
  const optEl = document.getElementById('case-options');
  document.getElementById('case-result').textContent = '';
  const fertig = caseState.index >= caseState.queue.length;
  gtSetDone('overlay-casedrill', fertig && caseState.mode === 'abstract');
  if (fertig) {
    qEl.innerHTML = gtRoundEndHtml(caseState.correct, caseState.queue.length, (caseState.fehler || []).map(x => { const bsp = prepListExample(x); return { frage: '<span lang="ru">' + htmlEsc(x.prep) + '</span>' + (x.hint ? ' (' + htmlEsc(x.hint) + ')' : ''), loesung: htmlEsc(x.kasus), ru: bsp ? caseWordSatz(bsp) : x.prep }; }), 'case', 'repeatCaseErrors()', 'restartCaseDrill()', gtFehlerGruppen(caseState.fehler || [], x => x.kasus));
    optEl.innerHTML = '';
    document.getElementById('case-score').textContent = '';
    return;
  }
  const item = caseState.queue[caseState.index];
  qEl.innerHTML = '<span class="case-prep" lang="ru">' + item.prep + '</span>' + item.de +
    (item.hint ? '<span class="case-hint">' + item.hint + '</span>' : '');
  optEl.innerHTML = CASE_LABELS.map((k, i) =>
    `<button class="case-opt" type="button" data-k="${k}" aria-keyshortcuts="${i + 1}" onclick="answerCaseDrill('${k}')">${k}<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">${i + 1}</kbd></button>`).join('');
  document.getElementById('case-score').textContent =
    (caseState.index + 1) + ' / ' + caseState.queue.length + ' · ' + caseState.correct + ' richtig';
}

const CASE_CHOICE = {
  panel: 'overlay-casedrill', opts: 'case-options', result: 'case-result',
  active: () => caseState.mode === 'abstract',
  item: () => caseState.queue[caseState.index], right: it => it.kasus,
  srs: it => ['case', it.prep + ':' + it.kasus],
  text: (it, ok) => ok ? 'Richtig — ' + it.prep + ' + ' + it.kasus : (ok === false ? 'Falsch — ' : '') + caseRuleExplanation(it),
  onAnswer: (it, ok) => {
    caseState.answered++;
    if (ok) caseState.correct++;
    document.getElementById('case-score').textContent =
      (caseState.index + 1) + ' / ' + caseState.queue.length + ' · ' + caseState.correct + ' richtig';
  },
  advance: () => { caseState.index++; renderCaseQuestion(); },
  fehler: it => caseState.fehler.push(it),
  unfehler: it => gtDropFehler(caseState.fehler, it),
};
GT_CHOICES.push(CASE_CHOICE);
function answerCaseDrill(kasus) { gtChoose(CASE_CHOICE, kasus); }

// erklärt, warum eine Präposition einen bestimmten Kasus verlangt
function caseRuleExplanation(item) {
  const kasusName = { 'Nom.':'Nominativ', 'Gen.':'Genitiv', 'Dat.':'Dativ',
    'Akk.':'Akkusativ', 'Instr.':'Instrumental', 'Präp.':'Präpositiv' }[item.kasus] || item.kasus;
  let txt = '<b>' + item.prep + '</b> verlangt den <b>' + kasusName + '</b>';
  if (item.dual && item.hint) {
    // Wechselpräposition: Richtung (Akk.) vs. Ort (Präp./Instr.)
    txt += ' — bei „' + item.hint + '“. ' +
      (item.kasus === 'Akk.' ? 'Bei Bewegung auf ein Ziel steht der Akkusativ.'
        : 'Bei einem ruhenden Ort steht nicht der Akkusativ.');
  }
  return txt;
}

// ── Kasus-Drill: Übersicht aller Präpositionen nach Fall (eigenes Fenster) ──
function prepListExample(p) {
  const satz = (PREP_SATZ[casePrepId(p)] || [])[0];
  if (!satz) return null;
  return caseWordTask(p, satz, satz.n[0], satz.only === 'pl' ? 'pl' : 'sg');
}
function openPrepList() { renderPrepList(); document.getElementById('overlay-preplist').classList.add('open'); }
function renderPrepList() {
  const body = document.getElementById('prep-list-body'); if (!body) return;
  const srs = loadGrammarSrs()['case:word'] || {}, srsA = loadGrammarSrs().case || {};
  body.innerHTML = CASE_LABELS.map(k => {
    const ps = PREP_CASES.filter(p => p.kasus === k); if (!ps.length) return '';
    return '<section class="rkl-group"><div class="rkl-head"><span class="rkl-title">' + CASE_KASUS_NAME[k] + '</span><span class="rkl-n">' + ps.length + '</span>'
      + '<button class="tool-btn rkl-ueben" type="button" onclick="practicePrepGroup(\'' + k + '\')" title="Runde „Form bilden“ nur mit diesem Fall"><i class="ti ti-player-play"></i> üben</button></div>'
      + ps.map(p => {
        const id = casePrepId(p), t = prepListExample(p), ok = srsDone(srs[id]) || srsDone(srsA[id]);
        const satz = t ? caseWordSatz(t) : '';
        return '<div class="ppl-row"><span class="ppl-p" lang="ru">' + p.prep + (p.dual ? '<span class="ppl-wechsel" title="Wechselpräposition: der Fall hängt von der Bedeutung ab">Wechsel</span>' : '') + '</span>'
          + '<span class="ppl-de">' + htmlEsc(p.de) + (p.hint ? ' · ' + htmlEsc(p.hint) : '') + '</span>'
          + '<span class="ppl-bsp" lang="ru">' + (t ? caseWordSatz(t, true) : '<span class="ppl-de">nur in „Fall wählen“</span>') + '</span>'
          + (t ? '<button aria-label="Beispiel anhören" class="tool-btn gt-icon-btn" onclick="speak(' + htmlEsc(JSON.stringify(satz)) + ')" title="Anhören" type="button"><i class="ti ti-volume"></i></button>' : '<span></span>')
          + '<span class="rkl-st' + (ok ? ' ok' : '') + '" title="' + (ok ? 'schon richtig' : 'noch nicht richtig') + '">' + (ok ? '<i class="ti ti-check"></i>' : '') + '</span></div>';
      }).join('') + '</section>';
  }).join('');
}
function practicePrepGroup(k) {
  closeOverlay('overlay-preplist');
  caseState.kasus = k; caseState.scope = 'all';
  saveToolSettings();
  ['all', 'single', 'dual'].forEach(x => document.getElementById('case-scope-btn-' + x).classList.toggle('active', x === 'all'));
  setCaseMode('word');
}

// ── Kasus-Drill: Wort-Modus (Präposition + Substantiv → Form bilden) ──
// Kombiniert eine Präposition mit einem zufälligen Substantiv und verlangt die
// flektierte Gruppe (у стола, в школе). Die Form kommt aus nounDeclensionData oder vom Satz (f, caseNounData).

const CASE_KASUS_NAME = { 'Nom.': 'Nominativ', 'Gen.': 'Genitiv', 'Dat.': 'Dativ', 'Akk.': 'Akkusativ', 'Instr.': 'Instrumental', 'Präp.': 'Präpositiv' };
// Präpositionen, die es auch in „Form bilden“ gibt (mit Satz und passenden Substantiven)
function caseWordPool() { return caseScopePool().filter(p => PREP_SATZ[casePrepId(p)]); }
function caseWordCount() { return PREP_CASES.filter(p => PREP_SATZ[casePrepId(p)]).length; }

// Baut eine Aufgabe: Präposition + passendes Substantiv im verlangten Fall.
// sonder: Besonderheiten der Form (об/во/со, Ortsform auf -у, belebter Akkusativ)
function caseWordTask(item, satz, noun, number) {
  const nd = caseNounData(casePrepId(item), noun), kasus = item.kasus, forms = nd[number];
  let nounForm = forms[kasus], lok = false;
  if (kasus === 'Präp.' && number === 'sg') {
    const f = applyLocative(item.prep, noun, 'sg', [nounForm])[0];
    lok = f !== nounForm; nounForm = f;
  }
  const prepForm = wgPrepForm(item.prep, nounForm);
  const sonder = [];
  if (prepForm !== item.prep) sonder.push('prep');
  if (lok) sonder.push('lok');
  if (kasus === 'Akk.' && forms['Akk.'] !== forms['Nom.'] && forms['Akk.'] === forms['Gen.'] && isAnimate(nd, noun)) sonder.push('belebt');
  return {
    prep: item.prep, de: satz.pde || item.de, hint: item.hint, kasus, dual: item.dual, id: casePrepId(item),
    noun, nounNom: forms['Nom.'], nounDe: nd.de, number, nounForm, prepForm, sonder,
    answer: prepForm + ' ' + nounForm, satzRu: satz.ru, satzDe: satz.de,
  };
}
// alle sinnvollen Kombinationen einer Präposition (je Satz und Substantiv)
function caseWordOptions(item, plural) {
  const out = [];
  (PREP_SATZ[casePrepId(item)] || []).forEach(satz => satz.n.forEach(noun => {
    const id = casePrepId(item);
    if (satz.only !== 'pl' && caseNounHas(id, noun, 'sg')) out.push({ satz, noun, number: 'sg' });
    if ((satz.only === 'pl' || (plural && satz.pl)) && caseNounHas(id, noun, 'pl')) out.push({ satz, noun, number: 'pl' });
  }));
  return out;
}
function caseWordPick(item, preferSonder, avoid) {
  let opts = caseWordOptions(item, caseState.plural);
  // Plural nicht öfter als etwa jedes dritte Mal
  if (caseState.plural && opts.some(o => o.number === 'sg') && Math.random() < 0.65) opts = opts.filter(o => o.number === 'sg') ;
  let tasks = opts.map(o => caseWordTask(item, o.satz, o.noun, o.number));
  const ohne = tasks.filter(t => !avoid || t.noun !== avoid); if (ohne.length) tasks = ohne;
  const sonder = tasks.filter(t => t.sonder.length);
  if (preferSonder && sonder.length) tasks = sonder;
  return tasks[Math.floor(Math.random() * tasks.length)];
}

function restartCaseWord() {
  const pool = caseWordPool();
  const queue = [];
  if (pool.length) {
    let reihe = [];
    const ziel = roundSize || pool.length;
    while (queue.length < ziel) {
      if (!reihe.length) reihe = shuffleInPlace(pool.slice());
      const item = reihe.pop(), vorher = queue[queue.length - 1];
      // Sonderfälle gezielt einstreuen: die ersten fünf bevorzugt, danach gemischt
      queue.push(caseWordPick(item, queue.length < 5, vorher && vorher.noun));
    }
    // mindestens vier Sonderfälle (об, со, Ortsform, belebter Akkusativ), soweit es sie hier gibt
    const sonder = shuffleInPlace(pool.flatMap(item => caseWordOptions(item, caseState.plural)
      .map(o => caseWordTask(item, o.satz, o.noun, o.number)).filter(t => t.sonder.length)));
    const schon = t => queue.some(x => x.id === t.id && x.noun === t.noun && x.number === t.number);
    let n = queue.filter(t => t.sonder.length).length;
    for (const t of sonder) {
      if (n >= 4) break;
      if (schon(t)) continue;
      const frei = queue.map((x, i) => x.sonder.length ? -1 : i).filter(i => i >= 0);
      if (!frei.length) break;
      queue[frei[Math.floor(Math.random() * frei.length)]] = t; n++;
    }
  }
  shuffleInPlace(queue);
  // nicht zweimal dieselbe Aufgabe direkt hintereinander
  const gleich = (a, b) => a && b && a.id === b.id && a.noun === b.noun && a.number === b.number;
  for (let i = 1; i < queue.length; i++) if (gleich(queue[i], queue[i - 1])) {
    const j = queue.findIndex((x, k) => k !== i && !gleich(x, queue[i - 1]) && !gleich(x, queue[i + 1]) && !gleich(queue[i], queue[k - 1]) && !gleich(queue[i], queue[k + 1]));
    if (j >= 0) [queue[i], queue[j]] = [queue[j], queue[i]];
  }
  startCaseWordRound(queue);
}
function startCaseWordRound(queue) {
  caseState.wordQueue = queue;
  caseState.wordIndex = 0;
  caseState.wordCorrect = 0;
  caseState.wordFehler = [];
  nextCaseWordShow();
}
function repeatCaseWordErrors() { if (caseState.wordFehler.length) startCaseWordRound(shuffleInPlace(caseState.wordFehler.slice())); }
function caseWordScore() {
  const q = caseState.wordQueue || [];
  document.getElementById('case-score').textContent = q.length && caseState.wordIndex < q.length
    ? (caseState.wordIndex + 1) + ' / ' + q.length + ' · ' + caseState.wordCorrect + ' richtig' : '';
}
// Satz mit eingesetzter Lösung (Großschreibung am Satzanfang)
function caseWordSatz(t, html) {
  const a = html ? '<b>' + htmlEsc(t.answer) + '</b>' : t.answer;
  let s = t.satzRu.replace('___', a);
  if (t.satzRu.startsWith('___')) s = html ? '<b>' + htmlEsc(t.answer.charAt(0).toUpperCase() + t.answer.slice(1)) + '</b>' + t.satzRu.slice(3)
    : t.answer.charAt(0).toUpperCase() + t.answer.slice(1) + t.satzRu.slice(3);
  return s;
}
function nextCaseWord() {
  if (caseState.wordCurrent) caseState.wordIndex++;   // auch beim Überspringen
  nextCaseWordShow();
}
function nextCaseWordShow() {
  caseState.wordLastInput = '';
  caseState.wordAnswered = false;
  const q = caseState.wordQueue || [];
  const input = document.getElementById('case-input');
  input.value = ''; input.className = 'conj-input'; input.disabled = false;
  clearPartialFeedback(input);
  document.getElementById('case-result').textContent = '';
  const fertig = caseState.wordIndex >= q.length;
  gtSetDone('overlay-casedrill', fertig);
  if (fertig) {
    caseState.wordCurrent = null;
    document.getElementById('case-question').innerHTML = q.length
      ? gtRoundEndHtml(caseState.wordCorrect, q.length, caseState.wordFehler.map(t => ({ satz: '<span lang="ru">' + caseWordSatz(t, true) + '</span>' })), 'caseword', 'repeatCaseWordErrors()', 'restartCaseWord()')
      : '<span class="case-hint">Für diese Auswahl gibt es keine Aufgaben zum Bilden.</span>';
    caseWordScore();
    return;
  }
  const t = caseState.wordCurrent = q[caseState.wordIndex];
  const pl = t.number === 'pl';
  const hintText = (t.hint ? t.hint + ' → ' : '→ ') + t.kasus + (pl ? ' Plural' : '');
  const hint = '<span class="case-hint" id="case-word-hint"'
    + (caseState.hintVisible ? '' : ' style="visibility:hidden"') + '>' + hintText + '</span>';
  document.getElementById('case-question').innerHTML =
    '<span class="case-satz" lang="ru">' + htmlEsc(t.satzRu) + '</span>'
    + '<span class="case-satz-de">' + htmlEsc(t.satzDe) + '</span>'
    + '<span class="case-prep" lang="ru">' + t.prep + ' + ' + t.nounNom + (pl ? ' <span class="case-pl">Pl.</span>' : '') + '</span>'
    + t.de + ' + ' + htmlEsc(t.nounDe) + hint;
  caseWordScore();
}

// Erklärung nach der Antwort: Regel, Endung, Besonderheit und der ganze Satz
function caseWordErklaerung(t) {
  const besonders = {
    prep: t.prep === 'о' ? 'vor Vokal wird о zu <b>об</b>' : t.prep + ' wird vor der Konsonantengruppe zu <b>' + t.prepForm + '</b>',
    lok: 'nach ' + t.prep + ' steht hier die Ortsform auf <b>-у</b> (sonst -е)',
    belebt: 'belebt: Akkusativ wie der Genitiv',
  };
  return '<span class="case-erkl">' + caseRuleExplanation(t) + ' · <span lang="ru">' + t.nounNom + ' → ' + t.nounForm + '</span> ('
    + CASE_KASUS_NAME[t.kasus] + ' ' + (t.number === 'pl' ? 'Plural' : 'Singular') + ')'
    + t.sonder.map(k => ' · ' + besonders[k]).join('') + '</span>'
    + '<span class="case-satz-voll"><span lang="ru">' + caseWordSatz(t, true) + '</span>'
    + ' <button aria-label="Satz anhören" class="tool-btn gt-icon-btn" onclick="speak(caseWordSatz(caseState.wordCurrent))" title="Satz anhören" type="button"><i class="ti ti-volume"></i></button></span>';
}
// Tipp bei typischen Fehlern: Präposition nicht angepasst, Ortsform, belebter Akkusativ, falscher Fall/Zahl
function caseWordTipp(val, t) {
  const norm = x => (x || '').toLowerCase().replace(/ё/g, 'е').trim();
  const teile = norm(val).split(' '), vp = teile[0], rest = teile.slice(1).join(' ');
  const nd = caseNounData(t.id, t.noun), forms = nd[t.number];
  if (rest === norm(t.nounForm) && vp !== norm(t.prepForm))
    return vp === norm(t.prep) && t.prepForm !== t.prep
      ? (t.prep === 'о' ? 'Vor einem Vokal wird о zu об: ' : 'Vor dieser Konsonantengruppe heißt es ') + t.prepForm + ' ' + t.nounForm + '.'
      : 'Die Form stimmt, nur die Präposition heißt ' + t.prepForm + '.';
  const ks = Object.keys(forms).filter(c => c !== t.kasus && norm(forms[c]) === rest && norm(forms[c]) !== norm(t.nounForm)), k = ks[0];
  if (t.sonder.includes('lok') && rest === norm(forms['Präp.'])) return 'Nach ' + t.prep + ' hat ' + t.nounNom + ' die Ortsform auf -у: ' + t.nounForm + '.';
  if (k === 'Nom.' && t.sonder.includes('belebt')) return t.nounNom + ' ist belebt – der Akkusativ ist hier gleich dem Genitiv: ' + t.nounForm + '.';
  if (k) return '„' + forms[k] + '“ ist der ' + ks.map(c => CASE_KASUS_NAME[c]).join(' oder ') + ' – nach ' + t.prep + ' steht der ' + CASE_KASUS_NAME[t.kasus] + '.';
  const andere = nd[t.number === 'pl' ? 'sg' : 'pl'];
  if (andere && norm(andere[t.kasus]) === rest) return 'Der Fall stimmt, gefragt ist aber der ' + (t.number === 'pl' ? 'Plural' : 'Singular') + '.';
  return '';
}

function caseWordBewerten(t, ok) {
  progressMark('case:word', t.id, ok);
  if (ok) caseState.wordCorrect++; else caseState.wordFehler.push(t);
  caseWordScore();
}
function checkCaseWord() {
  const t = caseState.wordCurrent;
  if (!t) return;
  const input = document.getElementById('case-input');
  const val = input.value.trim().replace(/\s+/g, ' ');
  if (caseState.wordAnswered && (caseState.wordLastOk || val === caseState.wordLastInput)) { nextCaseWord(); return; }
  if (!val) return;
  caseState.wordLastInput = val;
  const res = gramMatch(val, t.answer);
  const ok = res.ok;
  input.className = 'conj-input ' + (ok ? 'correct' : 'wrong');
  if (!caseState.wordAnswered) caseWordBewerten(t, ok);
  const ersteAntwort = !caseState.wordAnswered;
  caseState.wordAnswered = true; caseState.wordLastOk = ok;
  if (ersteAntwort) gramAutoSpeak('overlay-casedrill');
  const tipp = ok ? '' : caseWordTipp(val, t);
  document.getElementById('case-result').innerHTML = (ok
    ? 'Richtig' + (res.typo ? gramTypoNote(t.answer) : '')
    : 'Richtig wäre: ' + partialFeedbackHtml(val, t.answer) + (tipp ? '<span class="case-tipp">' + htmlEsc(tipp) + '</span>' : ''))
    + caseWordErklaerung(t);
}

function revealCaseWord() {
  const t = caseState.wordCurrent;
  if (!t) return;
  const input = document.getElementById('case-input');
  input.value = t.answer;
  input.className = 'conj-input revealed';
  const neu = !caseState.wordAnswered;
  caseState.wordAnswered = true; caseState.wordLastOk = false;
  caseState.wordLastInput = t.answer;
  if (!neu) return;
  progressSeen('case:word', t.id);
  gramAutoSpeak('overlay-casedrill');
  const res = document.getElementById('case-result');
  res.innerHTML = caseWordErklaerung(t);
  gtRateOffer(res, ok => caseWordBewerten(t, ok), nextCaseWord);
}


// ── Pronomen · ни-Wörter (29.11.2026, Inhalt bestätigt) ─────────
// Verneint antworten: Frage → verneinte Antwort (doppelte Verneinung: ни-Wort + не vor dem Verb).
// Form bilden: никто/ничто im Fall, mit Präposition zwischen ни und dem Pronomen (ни с кем).
// Liste aller ни-Karten im ⋯-Menü. Daten: NI_ANTWORTEN, NI_FORMEN, NI_LISTE (24-daten-pronomen.js).
const niState = { scope: 'all', hintVisible: true, current: null, done: 0, correct: 0, answered: false, lastCorrect: false, lastInput: '' };
const NI_SCOPES = ['antwort', 'form'];
const NI_SCOPE_NAME = { antwort: 'Verneint antworten', form: 'Form bilden' };
// Alle richtigen Antworten: Musterantwort, weitere Antworten (alt) und bei „Я …“ die weibliche Vergangenheit
// („Я никого не видела.“) – vorher galt nur die männliche Form (Gesamtprüfung 18, 3.12.2026)
function niAntworten(x) {
  const alle = [x.a, ...(x.alt || [])];
  alle.slice().forEach(a => { if (/^Я /.test(a)) { const f = a.replace(/ не ([а-яё]+л)(?=[\s.,!?]|$)/g, ' не $1а'); if (f !== a) alle.push(f); } });
  return [...new Set(alle)];
}
function niTasks() {
  return [
    ...NI_ANTWORTEN.map((x, i) => ({ typ: 'antwort', id: 'antwort:' + i, from: x.f, say: x.f, answer: x.a, antworten: niAntworten(x), de: x.de, task: 'verneint antworten', ohneNe: !!x.ohneNe, w: x.w })),
    ...NI_FORMEN.map(x => ({ typ: 'form', id: 'form:' + (x.p ? x.p + ':' : '') + x.von + ':' + x.k, from: (x.p ? x.p + ' + ' : '') + x.von, say: x.von,
      answer: x.a, de: x.von === 'никто' ? 'niemand' : 'nichts', task: x.p ? 'mit Präposition (' + CF_KASUS_NAME[x.k] + ')' : CF_KASUS_NAME[x.k], p: x.p || '' })),
  ];
}
function niTotal() { return niTasks().length; }
function niPool() { return niTasks().filter(t => niState.scope === 'all' || mfHat(niState.scope, t.typ)); }
function buildNiTask() { const pool = niPool(); return pool[Math.floor(Math.random() * pool.length)]; }
// Satzzeichen, Groß-/Kleinschreibung und ё zählen beim Vergleich nicht
function niNorm(s) { return normalizeYo(String(s || '').toLowerCase()).replace(/[.,!?;:–—-]/g, ' ').replace(/\s+/g, ' ').trim(); }
// Tipp bei typischen Fehlern: не vergessen, не ohne Verb, Präposition vor ни
function niTipp(val, t) {
  const v = ' ' + niNorm(val) + ' ', a = ' ' + niNorm(t.answer) + ' ';
  if (!v.trim()) return '';
  const m = t.answer.match(/ни (\S+) (кем|ком|кого|кому|чём|чем|что|чего|чему)(?![а-яё])/);
  if (m && v.includes(' ' + m[1] + ' ни')) return 'Die Präposition steht zwischen ни und dem Pronomen: ' + m[0] + '.';
  if (t.ohneNe && v.includes(' не ')) return 'Ohne Verb steht kein не: ' + t.answer;
  if (t.typ === 'antwort' && a.includes(' не ') && !v.includes(' не ')) return 'Zum ни-Wort gehört zusätzlich не vor dem Verb (doppelte Verneinung).';
  return '';
}
function niExtra(t, ok) {
  const tipp = ok === false ? niTipp(document.getElementById('ni-input').value, t) : '';
  const note = t.ohneNe && !tipp ? 'Hier steht kein Verb – deshalb ohne не.' : '';
  return tipp || note ? '<span class="case-tipp">' + htmlEsc(tipp || note) + '</span>' : '';
}
function toggleNiInfo() { const el = document.getElementById('ni-info-panel'); el.style.display = el.style.display === 'none' ? 'block' : 'none'; }
function applyNiHint() {
  setGtToggle(document.getElementById('ni-hint-toggle'), niState.hintVisible);
  const el = document.getElementById('ni-de'); if (el) el.style.visibility = niState.hintVisible ? '' : 'hidden';
}
function toggleNiHint() { niState.hintVisible = !niState.hintVisible; saveToolSettings(); applyNiHint(); }
function niScopeKlick(v) { setNiScope(mfKlick(niState.scope, v, NI_SCOPES)); }
function setNiScope(v) {
  if (!v || (v !== 'all' && !mfListe(v).every(x => NI_SCOPES.includes(x)))) v = 'all';
  niState.scope = v;
  mfKnoepfe(Object.fromEntries(['all', ...NI_SCOPES].map(x => [x, 'ni-scope-' + x])), v);
  saveToolSettings();
  restartNi();
}
function openNi() { niState.done = 0; niState.correct = 0; setNiScope(niState.scope); showGrammarPanel('ni'); }
function restartNi() {
  const st = niState;
  st.current = gtRundeZwang('ni') || gtBesteAufgabe(buildNiTask, 'ni', x => x.id);
  st.answered = false; st.lastCorrect = false; st.lastInput = '';
  const t = st.current;
  const input = document.getElementById('ni-input');
  if (input) { input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input); input.placeholder = t.typ === 'antwort' ? 'Verneinte Antwort…' : t.p ? 'Form mit Präposition…' : t.task + ' eingeben…'; }
  const q = document.getElementById('ni-q');
  if (q) q.innerHTML = '<span class="case-prep' + (t.typ === 'antwort' ? ' ni-satz' : '') + '" lang="ru">' + htmlEsc(t.from) + '</span>'
    + '<span id="ni-de">' + htmlEsc(t.de) + '</span>'
    + '<span class="cf-form-chip">' + t.task + '</span>';
  applyNiHint();
  document.getElementById('ni-result').textContent = '';
  document.getElementById('ni-score').textContent = st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige('ni');
}
const NI_DRILL = {
  p: 'ni', st: niState, task: () => niState.current,
  srs: () => 'ni', id: t => t.id, restart: () => restartNi(), zufall: true, extra: niExtra, answers: t => t.antworten || [t.answer],
  runde: gtRundeRegistrieren('ni', { gruppe: x => NI_SCOPE_NAME[x.typ] || x.typ, restart: () => restartNi(), panel: 'overlay-ni', q: 'ni-q', score: 'ni-score',
    zeile: t => gtRundeZeile('<span lang="ru">' + htmlEsc(t.from) + '</span>' + (t.typ === 'form' ? ' → ' + t.task : ''), t.answer) }) && 'ni',
};
// Eingabe, die sich nur in Satzzeichen oder Großschreibung unterscheidet, gilt als genau richtig
function checkNi() {
  const t = niState.current, input = document.getElementById('ni-input');
  const gleich = t && input && !niState.answered && niNorm(input.value) ? (t.antworten || [t.answer]).find(a => niNorm(a) === niNorm(input.value)) : null;
  if (gleich) input.value = gleich;
  gtCheck(NI_DRILL);
}
function revealNi() { gtReveal(NI_DRILL); }
function nextNi() { gtNext(NI_DRILL); }
function speakNi() { const t = niState.current; if (t) speak(niState.answered ? t.answer : t.say); }
// Liste (⋯-Menü): alle ни-Karten mit Bedeutung und Beispielsatz
function niListeSatz(ru) {
  const x = NI_ANTWORTEN.find(y => y.w === ru);
  if (x) return { ru: x.a, de: x.de };
  const w = findVocabEntry(ru); return w ? getWordSentence(w) : null;
}
function openNiListe() { renderNiListe(); document.getElementById('overlay-niliste').classList.add('open'); }
function renderNiListe() {
  const body = document.getElementById('ni-liste-body'); if (!body) return;
  body.innerHTML = '<section class="rkl-group">' + NI_LISTE.map(ru => {
    const w = findVocabEntry(ru), s = niListeSatz(ru);
    return '<div class="ppl-row"><span class="ppl-p" lang="ru">' + htmlEsc(ru) + '</span>'
      + '<span class="ppl-de">' + htmlEsc(w ? w.de.join(', ') : '') + '</span>'
      + '<span class="ppl-bsp"><span lang="ru">' + htmlEsc(s ? s.ru : '') + '</span>' + (s ? '<br><span class="ppl-de">' + htmlEsc(s.de) + '</span>' : '') + '</span>'
      + (s ? '<button aria-label="Beispiel anhören" class="tool-btn gt-icon-btn" onclick="speak(' + htmlEsc(JSON.stringify(s.ru)) + ')" title="Anhören" type="button"><i class="ti ti-volume"></i></button>' : '<span></span>')
      + '<span></span></div>';
  }).join('') + '</section>';
}
