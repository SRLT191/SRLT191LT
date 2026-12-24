// Zustand: Bewegungsverben
const motionState = {
  mode: 'pair',
  dir: 'fwd',          // fwd: einmalig -> wiederholt, back: umgekehrt
  hintVisible: true,   // Hilfe: deutsche Bedeutung beim Partnerverb (3.12.)
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
  lastInput: '',
  queue: [],
  qIndex: 0,
  qCorrect: 0,
  fehler: [],
};

// Wahl-Drill: der Kontext im Satz entscheidet, welche der beiden Formen passt.
const MOTION_QUIZ = [
  { ru: "Сейчас я ___ в школу.",          de: "Ich gehe gerade zur Schule.",        a: "иду",      b: "хожу",    correct: "иду",      why: "сейчас – einmalige Bewegung, gerade jetzt" },
  { ru: "Каждый день я ___ в школу.",     de: "Jeden Tag gehe ich zur Schule.",     a: "иду",      b: "хожу",    correct: "хожу",     why: "каждый день – wiederholte Bewegung" },
  { ru: "Летом мы часто ___ на море.",    de: "Im Sommer fahren wir oft ans Meer.", a: "едем",     b: "ездим",   correct: "ездим",    why: "часто – wiederholt, mit Rückweg" },
  { ru: "Смотри, автобус ___!",          de: "Schau, der Bus kommt!",              a: "идёт",     b: "ходит",   correct: "идёт",     why: "gerade jetzt sichtbar unterwegs" },
  { ru: "Он ___ по утрам в парке.",       de: "Er joggt morgens im Park.",          a: "бежит",    b: "бегает",  correct: "бегает",   why: "по утрам – Gewohnheit" },
  { ru: "Он ___ к автобусу.",             de: "Er rennt zum Bus.",                  a: "бежит",    b: "бегает",  correct: "бежит",    why: "ein Ziel, gerade jetzt" },
  { ru: "Осенью птицы ___ на юг.",        de: "Im Herbst ziehen die Vögel nach Süden.", a: "летят", b: "летают", correct: "летят",   why: "gerichtete Bewegung mit Ziel" },
  { ru: "Дети любят ___ на самолёте.",    de: "Kinder fliegen gern mit dem Flugzeug.", a: "лететь", b: "летать", correct: "летать",  why: "allgemeine Aussage, keine konkrete Fahrt" },
  { ru: "Она хорошо ___.",               de: "Sie kann gut schwimmen.",            a: "плывёт",   b: "плавает", correct: "плавает",  why: "Fähigkeit – immer indeterminiert" },
  { ru: "Лодка ___ к берегу.",            de: "Das Boot fährt zum Ufer.",           a: "плывёт",   b: "плавает", correct: "плывёт",   why: "ein Ziel, gerade jetzt" },
  { ru: "Он ___ чемодан на вокзал.",      de: "Er trägt den Koffer zum Bahnhof.",   a: "несёт",    b: "носит",   correct: "несёт",    why: "einmalig, mit Ziel" },
  { ru: "Он ___ очки.",                   de: "Er trägt eine Brille.",              a: "несёт",    b: "носит",   correct: "носит",    why: "Kleidung tragen – immer носить" },
  { ru: "Отец хорошо ___ машину.",        de: "Vater fährt gut Auto.",              a: "ведёт",    b: "водит",   correct: "водит",    why: "Fähigkeit – immer indeterminiert" },
  { ru: "Он ___ детей в школу.",          de: "Er bringt die Kinder gerade zur Schule.", a: "ведёт", b: "водит",  correct: "ведёт",    why: "einmalig, gerade jetzt" },
  { ru: "Этот грузовик сейчас ___ хлеб в магазин.", de: "Dieser Lastwagen bringt gerade Brot zum Laden.", a: "везёт", b: "возит", correct: "везёт", why: "сейчас – gerade jetzt, mit Ziel" },
  { ru: "Отец каждое утро ___ детей в школу на машине.", de: "Vater fährt die Kinder jeden Morgen mit dem Auto zur Schule.", a: "везёт", b: "возит", correct: "возит", why: "каждое утро – wiederholt" },
  { ru: "Смотри, кошка ___ на дерево!", de: "Schau, die Katze klettert auf den Baum!", a: "лезет", b: "лазит", correct: "лезет", why: "gerade jetzt, ein Ziel" },
  { ru: "Мальчик любит ___ по деревьям.", de: "Der Junge klettert gern auf Bäume.", a: "лезть", b: "лазить", correct: "лазить", why: "allgemein, ohne bestimmte Richtung" },
  { ru: "Он ___ тяжёлый чемодан к поезду.", de: "Er schleppt den schweren Koffer zum Zug.", a: "тащит", b: "таскает", correct: "тащит", why: "einmalig, mit Ziel" },
  { ru: "Каждый день она ___ сумки с продуктами домой.", de: "Jeden Tag schleppt sie die Einkaufstaschen nach Hause.", a: "тащит", b: "таскает", correct: "таскает", why: "каждый день – wiederholt" },
  { ru: "Черепаха медленно ___ к воде.", de: "Die Schildkröte kriecht langsam zum Wasser.", a: "ползёт", b: "ползает", correct: "ползёт", why: "ein Ziel, gerade jetzt" },
  { ru: "Ребёнку год, он уже хорошо ___.", de: "Das Kind ist ein Jahr alt und krabbelt schon gut.", a: "ползёт", b: "ползает", correct: "ползает", why: "Fähigkeit – immer die wiederholte Form" },
  { ru: "Вчера я ___ в кино.", de: "Gestern war ich im Kino.", a: "шёл", b: "ходил", correct: "ходил", why: "hin und zurück (Vergangenheit)" },
  { ru: "Когда я ___ домой, я встретил друга.", de: "Als ich nach Hause ging, traf ich einen Freund.", a: "шёл", b: "ходил", correct: "шёл", why: "unterwegs in eine Richtung (Vergangenheit)" },
  { ru: "Летом мы ___ на море.", de: "Im Sommer sind wir ans Meer gefahren.", a: "ехали", b: "ездили", correct: "ездили", why: "Reise hin und zurück (Vergangenheit)" },
  { ru: "Мы ___ два часа и наконец увидели город.", de: "Wir fuhren zwei Stunden und sahen endlich die Stadt.", a: "ехали", b: "ездили", correct: "ехали", why: "unterwegs in eine Richtung (Vergangenheit)" },
  { ru: "В прошлом году она ___ в Москву.", de: "Letztes Jahr ist sie nach Moskau geflogen.", a: "летела", b: "летала", correct: "летала", why: "Reise hin und zurück (Vergangenheit)" },
  { ru: "Когда самолёт ___ над морем, начался шторм.", de: "Als das Flugzeug über das Meer flog, begann ein Sturm.", a: "летел", b: "летал", correct: "летел", why: "unterwegs, Hintergrund (Vergangenheit)" },
];

function toggleMotionInfo() {
  const panel = document.getElementById('motion-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function openMotion() {
  motionState.done = 0; motionState.correct = 0;
  restartMotionPair();
  restartMotionQuiz();
  restartMotionPrefix();
  setMotionMode('pair');
  showGrammarPanel('motion');
}

// ── Vorsilben (8.11.) ───────────────────────────────────────────
// Satz mit Lücke, vier Formen mit gleichem Stamm; nach der Antwort die Bedeutung der Vorsilbe.
const MOTION_PREFIX_MEANING = { 'при-': 'при- = ankommen', 'у-': 'у- = weggehen, wegfahren', 'в-': 'в- = hinein', 'вы-': 'вы- = hinaus', 'пере-': 'пере- = hinüber, umziehen', 'про-': 'про- = vorbei' };
const MOTION_PREFIX = [
  { ru: "Он ___ домой в шесть часов.", de: "Er kam um sechs nach Hause.", opts: ["пришёл", "ушёл", "вошёл", "вышел"], correct: "пришёл", pre: "при-" },
  { ru: "Утром отец ___ на работу в восемь.", de: "Morgens ging Vater um acht zur Arbeit.", opts: ["ушёл", "пришёл", "перешёл", "прошёл"], correct: "ушёл", pre: "у-" },
  { ru: "Она ___ в комнату и включила свет.", de: "Sie kam ins Zimmer und machte das Licht an.", opts: ["вошла", "вышла", "ушла", "прошла"], correct: "вошла", pre: "в-" },
  { ru: "Мы ___ из дома в семь.", de: "Wir verließen das Haus um sieben.", opts: ["вышли", "вошли", "пришли", "перешли"], correct: "вышли", pre: "вы-" },
  { ru: "Дети ___ улицу на зелёный свет.", de: "Die Kinder überquerten die Straße bei Grün.", opts: ["перешли", "прошли", "вышли", "ушли"], correct: "перешли", pre: "пере-" },
  { ru: "Мы ___ мимо музея.", de: "Wir gingen am Museum vorbei.", opts: ["прошли", "перешли", "вошли", "пришли"], correct: "прошли", pre: "про-" },
  { ru: "Бабушка ___ к нам в субботу.", de: "Die Oma kam am Samstag zu uns.", opts: ["приехала", "уехала", "переехала", "проехала"], correct: "приехала", pre: "при-" },
  { ru: "В прошлом году мы ___ в новую квартиру.", de: "Letztes Jahr sind wir in eine neue Wohnung umgezogen.", opts: ["переехали", "приехали", "уехали", "проехали"], correct: "переехали", pre: "пере-" },
  { ru: "Гости ___ поздно ночью, и мы легли спать.", de: "Die Gäste fuhren spät in der Nacht weg, und wir gingen schlafen.", opts: ["уехали", "приехали", "переехали", "проехали"], correct: "уехали", pre: "у-" },
  { ru: "Почтальон ___ к нам каждое утро.", de: "Der Briefträger kommt jeden Morgen zu uns.", opts: ["приходит", "уходит", "проходит", "переходит"], correct: "приходит", pre: "при-" },
  // übertragene Bedeutung (B2, bestätigt 15.11.)
  { ru: "Я хорошо ___ экзамен.", de: "Ich habe die Prüfung gut bestanden.", opts: ["прошёл", "пришёл", "перешёл", "вышел"], correct: "прошёл", pre: "про-", bed: "übertragen: пройти экзамен – eine Prüfung bestehen" },
  { ru: "Время быстро ___.", de: "Die Zeit verging schnell.", opts: ["прошло", "пришло", "вошло", "перешло"], correct: "прошло", pre: "про-", bed: "übertragen: время прошло – die Zeit verging" },
  { ru: "Мне ___ в голову хорошая мысль.", de: "Mir ist ein guter Gedanke gekommen.", opts: ["пришла", "ушла", "вышла", "прошла"], correct: "пришла", pre: "при-", bed: "übertragen: прийти в голову – einfallen" },
  { ru: "Новый фильм ___ в пятницу.", de: "Der neue Film kommt am Freitag heraus.", opts: ["выйдет", "войдёт", "уйдёт", "перейдёт"], correct: "выйдет", pre: "вы-", bed: "übertragen: выйти – erscheinen (Film, Buch)" },
];
function restartMotionPrefix() { startMotionPrefixRound(gtRundeSchnitt(shuffleInPlace(MOTION_PREFIX.slice()))); }
function startMotionPrefixRound(queue) {
  // Antworten je Runde mischen (in den Daten steht die richtige vorne)
  motionState.pQueue = queue.map(it => Object.assign({}, it, { opts: shuffleInPlace(it.opts.slice()) }));
  motionState.pIndex = 0; motionState.pCorrect = 0; motionState.pFehler = [];
  renderMotionPrefix();
}
function repeatMotionPrefixErrors() { if (motionState.pFehler.length) startMotionPrefixRound(shuffleInPlace(motionState.pFehler.slice())); }
function renderMotionPrefix() {
  gtChoiceReset(MOTION_PREFIX_CHOICE);
  const qEl = document.getElementById('motion-p-q'), optEl = document.getElementById('motion-p-opts');
  document.getElementById('motion-p-result').textContent = '';
  const fertig = motionState.pIndex >= motionState.pQueue.length;
  gtSetDone('motion-prefix-view', fertig);
  if (fertig) {
    qEl.innerHTML = gtRoundEndHtml(motionState.pCorrect, motionState.pQueue.length, motionState.pFehler.map(x => ({ satz: '<span lang="ru">' + htmlEsc(x.ru).replace('___', '<b>' + htmlEsc(x.correct) + '</b>') + '</span>' })), 'motion-p', 'repeatMotionPrefixErrors()', 'restartMotionPrefix()');
    optEl.innerHTML = ''; document.getElementById('motion-p-score').textContent = '';
    return;
  }
  const it = motionState.pQueue[motionState.pIndex];
  qEl.innerHTML = '<span class="case-sentence" lang="ru">' + it.ru + '</span>' + it.de;
  optEl.innerHTML = it.opts.map((f, i) =>
    `<button class="case-opt" type="button" data-k="${f}" lang="ru" aria-keyshortcuts="${i + 1}" onclick="gtChoose(MOTION_PREFIX_CHOICE, '${f}')">${f}<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">${i + 1}</kbd></button>`).join('');
  motionPrefixScore();
}
function motionPrefixScore() {
  document.getElementById('motion-p-score').textContent = (motionState.pIndex + 1) + ' / ' + motionState.pQueue.length + ' · ' + motionState.pCorrect + ' richtig';
}
function speakMotionPrefix() {
  const it = motionState.pQueue && motionState.pQueue[motionState.pIndex]; if (!it) return;
  speak(it.ru.replace('___', MOTION_PREFIX_CHOICE.answered ? it.correct : '…'));
}
const MOTION_PREFIX_CHOICE = {
  panel: 'overlay-motion', opts: 'motion-p-opts', result: 'motion-p-result',
  active: () => motionState.mode === 'prefix',
  item: () => motionState.pQueue[motionState.pIndex], right: it => it.correct,
  srs: it => ['motion:prefix', it.ru],
  text: (it, ok) => (ok ? 'Richtig — ' : ok === false ? 'Falsch — ' : '') + it.correct + ': ' + (it.bed || MOTION_PREFIX_MEANING[it.pre]),
  onAnswer: (it, ok) => { if (ok) motionState.pCorrect++; motionPrefixScore(); },
  advance: () => { motionState.pIndex++; renderMotionPrefix(); },
  fehler: it => motionState.pFehler.push(it),
  unfehler: it => gtDropFehler(motionState.pFehler, it),
};
GT_CHOICES.push(MOTION_PREFIX_CHOICE);

function setMotionMode(mode) {
  motionState.mode = mode;
  ['pair', 'quiz', 'prefix', 'list'].forEach(m => {
    const btn = document.getElementById('motion-mode-btn-' + m);
    if (btn) btn.classList.toggle('active', mode === m);
    const view = document.getElementById('motion-' + m + '-view');
    if (view) view.style.display = mode === m ? 'block' : 'none';
  });
  if (mode === 'list') renderMotionList();
  updateGtSettingsSummary();
}
function toggleMotionHint() { motionState.hintVisible = !motionState.hintVisible; saveToolSettings(); applyMotionHint(); updateGtSettingsSummary(); }
function applyMotionHint() {
  setGtToggle(document.getElementById('motion-hint-toggle'), motionState.hintVisible);
  const de = document.getElementById('motion-pair-de'); if (de) de.style.visibility = motionState.hintVisible ? '' : 'hidden';
}

function setMotionDir(dir) {
  motionState.dir = dir;
  saveToolSettings();
  document.getElementById('motion-dir-btn-fwd').classList.toggle('active', dir === 'fwd');
  document.getElementById('motion-dir-btn-back').classList.toggle('active', dir === 'back');
  restartMotionPair();
}

// Paare mit beiden Seiten; nur die taugen für den Partner-Drill.
function motionPairKeys() {
  return Object.keys(motionData).filter(p => motionData[p].det && motionData[p].indet);
}

// Partner-Drill: gegeben ist eine Seite des Paares, gesucht die andere.
function restartMotionPair(forcePair) {
  const keys = motionPairKeys();
  const z = gtRundeZwang('motion-pair');
  if (z && !forcePair) forcePair = z.pair;
  const pair = (forcePair && motionData[forcePair])
    ? forcePair
    : progressNext('motion:' + motionState.dir, keys, motionState.current ? motionState.current.pair : null);
  const d = motionData[pair];
  const given = motionState.dir === 'fwd' ? d.det.inf : d.indet.inf;
  const answer = motionState.dir === 'fwd' ? d.indet.inf : d.det.inf;
  const givenLabel = motionState.dir === 'fwd' ? 'einmalig, gerichtet' : 'wiederholt, allgemein';
  const wantLabel = motionState.dir === 'fwd' ? 'wiederholte' : 'einmalige';
  motionState.current = { pair, given, answer, de: d.de, note: d.note || '' };
  motionState.answered = false; motionState.lastCorrect = false; motionState.lastInput = '';
  const input = document.getElementById('motion-pair-input');
  input.value = ''; input.className = 'conj-input'; input.disabled = false;
  clearPartialFeedback(input);
  document.getElementById('motion-pair-q').innerHTML =
    '<span class="case-prep" lang="ru">' + given + '</span><span id="motion-pair-de">' + d.de + '</span>' +
    '<span class="case-hint">' + givenLabel + ' — gesucht: ' + wantLabel + 'r Partner</span>';
  document.getElementById('motion-pair-result').textContent = '';
  document.getElementById('motion-pair-note').style.display = 'none';
  document.getElementById('motion-pair-score').textContent =
    motionState.done ? motionState.correct + ' von ' + motionState.done + ' richtig' : '';
  applyMotionHint();
  gtRundeAnzeige('motion-pair');
}

// Tipp bei falscher Antwort (3.12.): vorgegebenes Verb abgeschrieben oder ein Verb eines anderen Paars
function motionPairTipp(val, t) {
  const v = normalizeYo(String(val || '').trim().toLowerCase()); if (!v) return '';
  const gesucht = motionState.dir === 'fwd' ? 'das wiederholte (ходить-Typ)' : 'das einmalige (идти-Typ)';
  if (v === normalizeYo(t.given)) return 'Das ist das vorgegebene Verb – gesucht ist ' + gesucht + ' Partnerverb derselben Bewegung.';
  const fremd = Object.entries(motionData).find(([k, d]) => k !== t.pair && [d.det.inf, d.indet.inf].map(normalizeYo).includes(v));
  if (fremd) return v + ' gehört zu ' + fremd[0] + ' (' + fremd[1].de + '). Gesucht ist der Partner von ' + t.given + ' (' + motionData[t.pair].de + ').';
  return '';
}
const MOTION_DRILL = {
  p: 'motion-pair', st: motionState, task: () => motionState.current,
  srs: () => 'motion:' + motionState.dir, id: t => t.pair,
  restart: () => restartMotionPair(), weiter: 'das nächste Paar',
  extra: (t, ok) => { const x = ok === false ? motionPairTipp(document.getElementById('motion-pair-input').value, t) : ''; return x ? '<span class="case-tipp">' + htmlEsc(x) + '</span>' : ''; },
  runde: gtRundeRegistrieren('motion-pair', { anzahl: () => gtOffenAnzahl('motion:' + motionState.dir, motionPairKeys()), restart: () => restartMotionPair(), panel: 'motion-pair-view', q: 'motion-pair-q', score: 'motion-pair-score',
    zeile: t => gtRundeZeile('<span lang="ru">' + htmlEsc(t.given) + '</span>', t.answer) }) && 'motion-pair',
  after: () => showMotionPairNote(),
};
function checkMotionPair() { gtCheck(MOTION_DRILL); }

// Notiz zum Paar (unregelmäßige Vergangenheit, Sonderbedeutungen) nach dem Prüfen
function showMotionPairNote() {
  const noteEl = document.getElementById('motion-pair-note');
  if (motionState.current && motionState.current.note) {
    noteEl.textContent = motionState.current.note;
    noteEl.style.display = 'block';
  } else noteEl.style.display = 'none';
}

function revealMotionPair() { gtReveal(MOTION_DRILL); }

function nextMotionPair() { gtNext(MOTION_DRILL); }

// Wahl: vor der Antwort der Satz mit Pause an der Lücke, danach der vollständige Satz
function speakMotionQuiz() {
  const item = motionState.queue && motionState.queue[motionState.qIndex];
  if (!item) return;
  const beantwortet = !!document.getElementById('motion-q-result').textContent;
  speak(item.ru.replace('___', beantwortet ? item.correct : '…'));
}
function speakMotionPair() {
  const c = motionState.current;
  if (c) speak(motionState.answered ? c.given + ', ' + c.answer : c.given);
}

// Sprung aus einer Vokabelkarte: Panel öffnen und genau dieses Paar abfragen
function openMotionPairFor(pair) {
  motionState.done = 0; motionState.correct = 0;
  motionState.current = null;
  restartMotionPair(pair);
  restartMotionQuiz();
  restartMotionPrefix();
  setMotionMode('pair');
  showGrammarPanel('motion');
}

function renderMotionList() {
  const tbody = document.getElementById('motion-list-body');
  if (!tbody) return;
  tbody.innerHTML = '';
  motionPairKeys().forEach(pair => {
    const d = motionData[pair];
    const tr = document.createElement('tr');
    const de = d.de + (d.note ? '<span class="motion-list-note">' + d.note + '</span>' : '');
    // Formen (8.11.): я · он · Vergangenheit männlich
    const formen = side => '<span class="motion-list-forms">' + [side.present['я'], side.present['он / она / оно'], side.past['он']].join(' · ') + '</span>';
    tr.innerHTML = '<td class="td-ru" lang="ru">' + d.det.inf + formen(d.det) + '</td><td class="td-ru" lang="ru">' + d.indet.inf + formen(d.indet) +
      '</td><td class="td-de">' + de + '</td>';
    tbody.appendChild(tr);
  });
}

function restartMotionQuiz() {
  motionState.queue = [...MOTION_QUIZ];
  for (let i = motionState.queue.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [motionState.queue[i], motionState.queue[j]] = [motionState.queue[j], motionState.queue[i]];
  }
  startMotionRound(gtRundeSchnitt(motionState.queue));
}
function startMotionRound(queue) {
  motionState.queue = queue;
  motionState.qIndex = 0;
  motionState.qCorrect = 0;
  motionState.fehler = [];
  renderMotionQuestion();
}
function repeatMotionErrors() { if (motionState.fehler.length) startMotionRound(shuffleInPlace(motionState.fehler.slice())); }

function renderMotionQuestion() {
  gtChoiceReset(MOTION_CHOICE);
  const qEl = document.getElementById('motion-q');
  const optEl = document.getElementById('motion-opts');
  document.getElementById('motion-q-result').textContent = '';
  const fertig = motionState.qIndex >= motionState.queue.length;
  gtSetDone('motion-quiz-view', fertig);
  if (fertig) {
    qEl.innerHTML = gtRoundEndHtml(motionState.qCorrect, motionState.queue.length, (motionState.fehler || []).map(x => ({ satz: '<span lang="ru">' + htmlEsc(x.ru).replace('___', '<b>' + htmlEsc(x.correct) + '</b>') + '</span>' })), 'motion', 'repeatMotionErrors()', 'restartMotionQuiz()');
    optEl.innerHTML = '';
    document.getElementById('motion-q-score').textContent = '';
    return;
  }
  const item = motionState.queue[motionState.qIndex];
  qEl.innerHTML = '<span class="case-sentence" lang="ru">' + item.ru + '</span>' + item.de;
  optEl.innerHTML = [item.a, item.b].map((f, i) =>
    `<button class="case-opt" type="button" data-k="${f}" lang="ru" aria-keyshortcuts="${i + 1}" onclick="answerMotionQuiz('${f}')">${f}<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">${i + 1}</kbd></button>`).join('');
  document.getElementById('motion-q-score').textContent =
    (motionState.qIndex + 1) + ' / ' + motionState.queue.length + ' · ' + motionState.qCorrect + ' richtig';
}

const MOTION_CHOICE = {
  panel: 'overlay-motion', opts: 'motion-opts', result: 'motion-q-result',
  active: () => motionState.mode === 'quiz',
  item: () => motionState.queue[motionState.qIndex], right: it => it.correct,
  srs: it => ['motion:quiz', it.ru],
  text: (it, ok) => (ok ? 'Richtig — ' : ok === false ? 'Falsch — ' : '') + it.correct + ': ' + it.why,
  onAnswer: (it, ok) => {
    if (ok) motionState.qCorrect++;
    document.getElementById('motion-q-score').textContent =
      (motionState.qIndex + 1) + ' / ' + motionState.queue.length + ' · ' + motionState.qCorrect + ' richtig';
  },
  advance: () => { motionState.qIndex++; renderMotionQuestion(); },
  fehler: it => motionState.fehler.push(it),
  unfehler: it => gtDropFehler(motionState.fehler, it),
};
GT_CHOICES.push(MOTION_CHOICE);
function answerMotionQuiz(form) { gtChoose(MOTION_CHOICE, form); }

// ── Umformen (Formbildung aus einer gegebenen Form) ─────────────
// Die Aufgaben werden zur Laufzeit aus conjugationData und aspectData erzeugt:
// gezeigt wird eine Ausgangsform, verlangt ist eine andere Form desselben
// Verbs. Es wird nichts geraten – Ausgangs- und Zielform stammen beide aus den
// hinterlegten Tabellen.
const TRANSFORM_PERSONS = ['я', 'ты', 'он / она / оно', 'мы', 'вы', 'они'];
// Für die Vergangenheit ist die Form geschlechtsabhängig; deshalb wird hier mit
// eindeutigen Pronomen gearbeitet statt mit der Sammelzeile "он / она / оно".
const PAST_PERSONS = [['он', 'он'], ['она', 'она'], ['они', 'они']];
// Zustand: Umformen
const transformState = {
  regOnly: false,
  hintVisible: true,   // Zielverb im Hinweis (bei Aspekt der vollendete Partner)
  scope: 'all',
  queue: [],
  index: 0,
  correct: 0,
  answered: false,
  lastInput: '',
  fehler: [],          // in dieser Runde falsch, aufgedeckt oder übersprungen
  bewertet: -1,        // Index der Aufgabe, deren erste Bewertung schon zählt
};

// regelmäßig: keine Sonderfälle, kein Stammwechsel, regelmäßige Vergangenheit
function transformIstRegel(t) { const k = verbClassKey(t.inf); return k !== 'sonder' && k !== 'k1s' && k !== 'none' && musterPastRegel(t.inf); }
function toggleTransformReg() { transformState.regOnly = !transformState.regOnly; setGtToggle(document.getElementById('transform-reg-toggle'), transformState.regOnly); saveToolSettings(); restartTransform(); updateGtSettingsSummary(); }
function toggleTransformHint() {
  transformState.hintVisible = !transformState.hintVisible;
  saveToolSettings();
  const btn = document.getElementById('transform-hint-toggle');
  if (btn) {
    setGtToggle(btn, transformState.hintVisible);
  }
  renderTransform();
}
function toggleTransformInfo() {
  const panel = document.getElementById('transform-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function buildTransformItems() {
  const items = [];
  Object.entries(conjugationData).forEach(([inf, d]) => {
    if (!d.nonPast || !d.past) return;
    const pres = d.nonPast['он / она / оно'];
    if (!pres) return;
    // Präsens → Vergangenheit
    PAST_PERSONS.forEach(([pron, key]) => {
      if (d.past[key]) {
        items.push({ kind: 'past', from: pres, fromPron: 'он', inf, pkey: key, prompt: pron + ' + ' + inf, task: 'Vergangenheit', answer: d.past[key], de: d.de });
      }
    });
    // Konjunktiv (B1, 15.11.): Vergangenheit + бы – я знал бы, она знала бы; zählt je Verb einmal
    PAST_PERSONS.forEach(([pron, key]) => {
      if (d.past[key]) items.push({ kind: 'konj', from: inf, inf, pkey: key, prompt: pron + ' + ' + inf, task: 'Konjunktiv (бы)', answer: d.past[key] + ' бы', de: d.de });
    });
    // Präsens → Futur (unvollendet, буду-Form)
    // (nur echtes буду-Futur – мочь hat dort die vollendeten смочь-Formen, 22.12.)
    if (d.future && d.future['я'] && /^буду /.test(d.future['я'])) {
      items.push({ kind: 'future', from: d.nonPast['я'], fromPron: 'я', inf, pkey: 'я', prompt: 'я + ' + inf, task: 'Futur (unvollendet)', answer: d.future['я'], de: d.de });
    }
    // Präsens → Imperativ
    if (d.imperative && d.imperative['ты']) {
      items.push({ kind: 'imperative', from: pres, fromPron: 'он', inf, pkey: 'ты', prompt: 'ты + ' + inf, task: 'Imperativ', answer: d.imperative['ты'], de: d.de });
    }
    // unvollendet → vollendet (einfaches Futur)
    const pf = aspectData[inf];
    if (pf && pf.nonPast) {
      TRANSFORM_PERSONS.forEach(p => {
        if (d.nonPast[p] && pf.nonPast[p]) {
          // Ausgangsform ist die Wörterbuchform des unvollendeten Verbs —
          // die Person steht im Hinweis darunter, nicht in der Vorgabe.
          items.push({ kind: 'aspect', from: inf, inf, pkey: p, prompt: p + ' + ' + pf.pf,
            task: 'vollendet (Futur)', answer: pf.nonPast[p], de: d.de });
        }
      });
      // vollendete Vergangenheit (8.11.): он сказал, она написала
      if (pf.past) PAST_PERSONS.forEach(([pron, key]) => {
        if (pf.past[key]) items.push({ kind: 'aspect', from: inf, inf, pkey: key, prompt: pron + ' + ' + pf.pf,
          task: 'vollendet (Vergangenheit)', answer: pf.past[key], de: d.de });
      });
    }
  });
  TF_GERUND.forEach(([inf, f]) => items.push({ kind: 'gerund', from: inf, inf, pkey: '', prompt: 'Adverbialpartizip + ' + inf,
    task: 'Adverbialpartizip (' + (tfVollendet(inf) ? 'vollendet' : 'unvollendet') + ')', answer: f, de: tfDe(inf) }));
  Object.entries(TF_PARTIZIP).forEach(([art, liste]) => liste.forEach(([inf, f]) => items.push({ kind: 'part', from: inf, inf, pkey: '', prompt: art + ' + ' + inf, task: art, answer: f, de: tfDe(inf) })));
  TF_PASSIV.forEach(x => items.push({ kind: 'passiv', from: x.aktiv, inf: x.inf, pkey: '', prompt: 'Passiv + ' + x.inf, task: 'Passiv mit -ся', answer: x.answer, satz: x.satz, de: x.de }));
  // Aufgaben verwerfen, bei denen Ausgangs- und Zielform identisch sind – das
  // passiert bei быть (Präsensspalte ist bereits das Futur) und bei bereits
  // vollendeten Verben wie сказать.
  return items.filter(i => normalizeYo(i.from.toLowerCase()) !== normalizeYo(i.answer.toLowerCase()));
}

const TRANSFORM_SCOPES = ['all', 'past', 'future', 'imperative', 'aspect', 'konj', 'gerund', 'part', 'passiv'];
// B1 (15.11., bestätigt): Adverbialpartizipien, Partizipien, Passiv mit -ся – feste Formen, nichts wird per Regel geraten
const TF_GERUND = [['читать', 'читая'], ['прочитать', 'прочитав'], ['говорить', 'говоря'], ['сказать', 'сказав'], ['делать', 'делая'], ['сделать', 'сделав'],
  ['смотреть', 'смотря'], ['посмотреть', 'посмотрев'], ['слушать', 'слушая'], ['думать', 'думая'], ['работать', 'работая'], ['написать', 'написав'],
  ['отвечать', 'отвечая'], ['ответить', 'ответив'], ['гулять', 'гуляя'], ['отдыхать', 'отдыхая'], ['отдохнуть', 'отдохнув'], ['готовить', 'готовя'],
  ['приготовить', 'приготовив'], ['сидеть', 'сидя'], ['стоять', 'стоя'], ['лежать', 'лёжа'], ['идти', 'идя'], ['покупать', 'покупая'], ['купить', 'купив'],
  ['открывать', 'открывая'], ['открыть', 'открыв'], ['вставать', 'вставая'], ['давать', 'давая'], ['волноваться', 'волнуясь'], ['возвращаться', 'возвращаясь'],
  ['вернуться', 'вернувшись']];
const TF_PARTIZIP = {
  'Partizip Präsens Aktiv': [['читать', 'читающий'], ['говорить', 'говорящий'], ['работать', 'работающий'], ['жить', 'живущий'], ['писать', 'пишущий'], ['идти', 'идущий'],
    ['сидеть', 'сидящий'], ['стоять', 'стоящий'], ['лежать', 'лежащий'], ['знать', 'знающий'], ['любить', 'любящий'], ['делать', 'делающий']],
  'Partizip Präteritum Aktiv': [['читать', 'читавший'], ['прочитать', 'прочитавший'], ['сказать', 'сказавший'], ['написать', 'написавший'], ['купить', 'купивший'],
    ['сделать', 'сделавший'], ['жить', 'живший'], ['видеть', 'видевший'], ['прийти', 'пришедший'], ['уйти', 'ушедший']],
  'Partizip Präteritum Passiv': [['прочитать', 'прочитанный'], ['написать', 'написанный'], ['сделать', 'сделанный'], ['купить', 'купленный'], ['открыть', 'открытый'],
    ['закрыть', 'закрытый'], ['построить', 'построенный'], ['приготовить', 'приготовленный'], ['сказать', 'сказанный'], ['дать', 'данный'], ['взять', 'взятый'], ['забыть', 'забытый']],
  'Partizip Präsens Passiv': [['любить', 'любимый'], ['получать', 'получаемый'], ['читать', 'читаемый']],
};
// Passiv mit -ся: Aktivsatz → Passivsatz, gesucht ist die Verbform
const TF_PASSIV = [
  { inf: 'открывать', aktiv: 'Магазин открывают в девять.', satz: 'Магазин ___ в девять.', answer: 'открывается', de: 'Der Laden wird um neun geöffnet.' },
  { inf: 'строить', aktiv: 'Здесь строят новый дом.', satz: 'Здесь ___ новый дом.', answer: 'строится', de: 'Hier wird ein neues Haus gebaut.' },
  { inf: 'закрывать', aktiv: 'Магазин закрывают в восемь.', satz: 'Магазин ___ в восемь.', answer: 'закрывается', de: 'Der Laden wird um acht geschlossen.' },
  { inf: 'читать', aktiv: 'Эту книгу читают везде.', satz: 'Эта книга ___ везде.', answer: 'читается', de: 'Dieses Buch wird überall gelesen.' },
  { inf: 'писать', aktiv: 'Это слово пишут с большой буквы.', satz: 'Это слово ___ с большой буквы.', answer: 'пишется', de: 'Dieses Wort wird großgeschrieben.' },
  { inf: 'готовить', aktiv: 'Обед готовят в школе.', satz: 'Обед ___ в школе.', answer: 'готовится', de: 'Das Mittagessen wird in der Schule zubereitet.' },
  { inf: 'продавать', aktiv: 'Билеты продают в кассе.', satz: 'Билеты ___ в кассе.', answer: 'продаются', de: 'Fahrkarten werden an der Kasse verkauft.' },
];
// deutsche Bedeutung eines Verbs: Konjugationstabelle, vollendeter Partner, sonst die Karte
function tfDe(inf) {
  if (conjugationData[inf]) return conjugationData[inf].de;
  const ipf = Object.keys(aspectData).find(k => aspectData[k].pf === inf); if (ipf) return aspectData[ipf].de || (conjugationData[ipf] || {}).de || '';
  try { const w = readKarte(inf); if (w) return (w.de || []).slice(0, 2).join(', '); } catch (e) {}
  return '';
}
function tfVollendet(inf) { return Object.keys(aspectData).some(k => aspectData[k].pf === inf) || /^(прочитать|сказать|сделать|посмотреть|написать|ответить|отдохнуть|приготовить|купить|открыть|вернуться|прийти|уйти|закрыть|построить|дать|взять|забыть)$/.test(inf); }
function setTransformScope(scope) {
  if (!scope || !mfListe(scope).every(x => TRANSFORM_SCOPES.includes(x) && x !== 'all')) scope = 'all';
  transformState.scope = scope;
  saveToolSettings();
  mfKnoepfe(Object.fromEntries(TRANSFORM_SCOPES.map(s => [s, 'transform-scope-btn-' + s])), scope);
  restartTransform();
}
function transformScopeKlick(v) { setTransformScope(mfKlick(transformState.scope, v, TRANSFORM_SCOPES.slice(1))); }

function openTransform() {
  setTransformScope(transformState.scope || 'all');
  showGrammarPanel('transform');
}

function transformId(t) { return t.prompt + ':' + t.task; }
// Lernstand: Vergangenheit zählt seit 12.11. je Form (vorher je Verb), das Futur
// (буду + Infinitiv) steht unter eigenem Schlüssel und zählt nicht
function transformUnitId(t) {
  // Vergangenheit zählt je Form (12.11.): он behält die alte Kennung, она/они eigene
  if (t.kind === 'past') return 'past:' + t.inf + (t.pkey === 'он' ? '' : ':' + t.pkey);
  if (t.task === 'vollendet (Vergangenheit)') return 'apast:' + t.inf;
  if (t.kind === 'konj') return 'konj:' + t.inf;
  return transformId(t);
}
function transformSrsKey(t) { return t.kind === 'future' ? 'transform:future' : 'transform'; }
function transformTotal() { return new Set(buildTransformItems().filter(t => t.kind !== 'future').map(transformUnitId)).size; }
function shuffleInPlace(a) {
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
// Runde zusammenstellen: 1. fällige Wiederholungen  2. zuletzt falsch (gesehen,
// aber noch nie richtig)  3. neue  4. die am längsten nicht geübten.
// Innerhalb einer Gruppe zufällig, die fertige Runde wird noch einmal gemischt.
function transformRoundPick(pool, now) {
  const alle = loadGrammarSrs(), lifeAlle = loadLifetime().g;
  const t0 = now || Date.now();
  const gruppe = t => {
    const id = transformUnitId(t), k = transformSrsKey(t), e = (lifeAlle[k] || {})[id], s = (alle[k] || {})[id];
    const z = gtZaehlt(k, id);   // zählende Aufgaben zuerst (4.12.)
    if (e && e.d && e.d < LIFE_RUNS_MAX && lifeNextDue(e) <= t0) return gtKlasse(0, z);
    if (s && !srsDone(s)) return gtKlasse(1, z);
    if (!s) return gtKlasse(2, z);
    return 6;
  };
  const g = [[], [], [], [], [], [], []];
  shuffleInPlace(pool.slice()).forEach(t => g[gruppe(t)].push(t));
  const zuletzt = t => ((alle[transformSrsKey(t)] || {})[transformUnitId(t)] || {}).lastSeen || 0;
  g[6].sort((a, b) => zuletzt(a) - zuletzt(b));
  // bei „Alle“ höchstens zwei Futur-Aufgaben je Runde (буду + Infinitiv ist immer gleich gebaut)
  const runde = []; let futur = 0;
  const [quelle, grenze] = gtRundeQuelle(g);
  for (const t of quelle) {
    if (runde.length >= grenze) break;
    // Vergangenheit: je Verb höchstens eine Form je Runde (он/она/они zählen seit 12.11. einzeln)
    if ((t.kind === 'past' || t.kind === 'konj') && runde.some(x => x.kind === t.kind && x.inf === t.inf)) continue;
    if (t.kind === 'future' && transformState.scope === 'all') { if (futur >= 2) continue; futur++; }
    runde.push(t);
  }
  return shuffleInPlace(runde);
}
function transformPool() {
  const pool = buildTransformItems();
  const auswahl = transformState.scope === 'all' ? pool : pool.filter(i => mfHat(transformState.scope, i.kind));
  // je Einheit eine Aufgabe
  const je = {};
  shuffleInPlace(auswahl.slice()).forEach(t => { const u = transformUnitId(t); if (!je[u]) je[u] = t; });
  let liste = Object.values(je);
  if (transformState.regOnly) { const r = liste.filter(transformIstRegel); if (r.length) liste = r; }
  return musterFrei(liste, 'transform', transformUnitId);
}
function startTransformRound(queue) {
  transformState.queue = queue;
  transformState.index = 0;
  transformState.correct = 0;
  transformState.fehler = [];
  transformState.bewertet = -1;
  renderTransform();
}
function restartTransform() { startTransformRound(transformRoundPick(transformPool())); }
function repeatTransformErrors() {
  if (!transformState.fehler.length) return;
  startTransformRound(shuffleInPlace(transformState.fehler.slice()));
  const input = document.getElementById('transform-input');
  if (input) input.focus();
}
// erste Bewertung einer Aufgabe: falsch oder aufgedeckt → Fehlerliste der Runde
function transformNoteResult(t, ok) {
  const st = transformState;
  if (st.bewertet === st.index) return;
  st.bewertet = st.index;
  if (ok !== true) st.fehler.push(t);
}
// gesuchte Form als Lücke: „они ___“, beim Imperativ „(ты) ___!“
function transformPerson(item) { const p = item.prompt.split(' + ')[0]; return p === 'он / она / оно' ? 'он' : p; }
const TF_OHNE_PERSON = ['gerund', 'part', 'passiv'];
function transformGapHtml(item, fill) {
  const person = transformPerson(item);
  const luecke = fill
    ? '<span class="tf-blank tf-filled ' + fill.cls + '">' + htmlEsc(fill.text) + '</span>'
    : '<span class="tf-blank"><span class="sr-only">Lücke</span><span aria-hidden="true">___</span></span>';
  if (item.kind === 'passiv') { const [a, b] = item.satz.split('___'); return htmlEsc(a) + luecke + htmlEsc(b); }
  if (TF_OHNE_PERSON.includes(item.kind)) return luecke;
  return item.kind === 'imperative'
    ? '<span class="tf-person">(' + person + ')</span> ' + luecke + '!'
    : '<span class="tf-person">' + person + '</span> ' + luecke;
}
function transformPlaceholder(item) {
  return TF_OHNE_PERSON.includes(item.kind) ? item.task : item.task + ' für ' + transformPerson(item);
}
// Zeile der Fehlerliste am Rundenende
function transformFehlerZeile(t) {
  if (t.kind === 'passiv') return '<span lang="ru">' + htmlEsc(t.satz.replace('___', '')).replace(/\s+/g, ' ') + '</span> → <span lang="ru"><b>' + htmlEsc(t.answer) + '</b></span>';
  if (TF_OHNE_PERSON.includes(t.kind)) return '<span lang="ru">' + htmlEsc(t.from) + '</span> → <span lang="ru"><b>' + htmlEsc(t.answer) + '</b></span> · ' + htmlEsc(t.task);
  return '<span lang="ru">' + (t.fromPron ? t.fromPron + ' ' : '') + htmlEsc(t.from) + '</span> → <span lang="ru">'
        + (t.kind === 'imperative' ? '(ты) <b>' + htmlEsc(t.answer) + '</b>!' : transformPerson(t) + ' <b>' + htmlEsc(t.answer) + '</b>') + '</span>';
}

function renderTransform() {
  transformState.lastInput = '';
  const item = transformState.queue[transformState.index];
  const input = document.getElementById('transform-input');
  if (item) gtZaehltMarke('overlay-transform', transformSrsKey(item), transformUnitId(item));
  transformState.answered = false;
  input.value = '';
  input.className = 'conj-input';
  input.disabled = false;
  document.getElementById('transform-result').textContent = '';
  const panel = document.getElementById('overlay-transform');
  if (panel) panel.classList.toggle('gt-done', !item);
  if (!item) {
    const st = transformState;
    document.getElementById('transform-q').innerHTML = gtRoundEndHtml(st.correct, st.queue.length,
      st.fehler.map(t => ({ satz: transformFehlerZeile(t) })),
      'transform', 'repeatTransformErrors()', 'restartTransform()', gtFehlerGruppen(st.fehler, t => t.task));
    document.getElementById('transform-score').textContent = '';
    input.disabled = true;
    input.placeholder = 'Runde fertig';
    return;
  }
  // Groß steht die gesuchte Form als Lücke, darüber Ausgangsform und Art der
  // Umformung. Der Hinweis nennt das Zielverb – das verrät bei Aspektaufgaben den
  // vollendeten Partner, deshalb lässt er sich ausblenden.
  const ziel = item.prompt.split(' + ')[1];
  document.getElementById('transform-q').innerHTML =
    '<span class="tf-from"><span lang="ru">' + (item.fromPron ? item.fromPron + ' ' : '') + htmlEsc(item.from) + '</span> · ' + htmlEsc(item.de) + '</span>'
    + '<span class="tf-task cf-form-chip">' + htmlEsc(item.task) + '</span>'
    + '<span class="case-prep tf-gap" id="transform-gap" lang="ru">' + transformGapHtml(item) + '</span>'
    + (transformState.hintVisible ? '<span class="case-hint">von <span lang="ru">' + htmlEsc(ziel) + '</span></span>' : '');
  input.placeholder = transformPlaceholder(item);
  document.getElementById('transform-score').textContent =
    (transformState.index + 1) + ' / ' + transformState.queue.length + ' · ' + transformState.correct + ' richtig';
}

// Umformen arbeitet eine feste Runde ab (queue/index) und zählt selbst mit.
const TRANSFORM_DRILL = {
  p: 'transform', st: transformState, task: () => transformState.queue[transformState.index],
  srs: transformSrsKey, id: transformUnitId,
  restart: () => {
    if (transformState.index >= transformState.queue.length) return;
    const t = transformState.queue[transformState.index];
    if (t && !transformState.answered) transformNoteResult(t, null);   // übersprungen
    transformState.index++;
    renderTransform();
  },
  after: (t, ok) => {
    transformNoteResult(t, ok);
    const gap = document.getElementById('transform-gap');
    if (gap) gap.innerHTML = transformGapHtml(t, { text: t.answer, cls: ok === true ? 'ok' : ok === false ? 'bad' : 'shown' });
  },
  score: st => (st.index + 1) + ' / ' + st.queue.length + ' · ' + st.correct + ' richtig',
  rated: (t, ok) => { if (ok) gtDropFehler(transformState.fehler, t); },
  extra: (t, ok) => { const tipp = ok ? '' : transformTipp(t, document.getElementById('transform-input').value); return tipp ? '<span class="case-hint tf-tipp">Tipp: ' + tipp + '</span>' : ''; },
};
// typische Fehler erkennen (8.11.): Endung der Vergangenheit, -ся, -те beim Imperativ, буду-Form, Aspekt verwechselt
function transformTipp(t, eingabe) {
  const n = x => normalizeYo(String(x || '').trim().toLowerCase().replace(/\s+/g, ' '));
  const v = n(eingabe), a = n(t.answer);
  if (!v || v === a) return '';
  const ipf = conjugationData[t.inf] || {};
  if (t.kind === 'aspect') {
    const unv = t.task === 'vollendet (Vergangenheit)' ? (ipf.past || {})[t.pkey] : (ipf.nonPast || {})[t.pkey];
    if (unv && v === n(unv)) return 'Das ist die unvollendete Form – gesucht ist der vollendete Partner.';
  }
  if (/(ся|сь)$/.test(a) && !/(ся|сь)$/.test(v)) return 'rückbezügliches Verb: -ся / -сь nicht vergessen.';
  if (t.kind === 'past' || t.task === 'vollendet (Vergangenheit)') {
    const stamm = x => x.replace(/(л|ла|ло|ли)(ся|сь)?$/, '');
    if (/(л|ла|ло|ли)(ся|сь)?$/.test(v) && stamm(v) === stamm(a)) return 'Endung der Vergangenheit: он -л, она -ла, они -ли.';
  }
  if (t.kind === 'konj') {
    const ohne = a.replace(/ бы$/, '');
    if (v === 'бы ' + ohne) return 'richtig wäre auch „' + v + '“ – hier bitte бы hinter das Verb: ' + a + '.';
    if (v === ohne) return 'Konjunktiv = Vergangenheit + бы.';
    if (/ бы$/.test(v)) return 'Vergangenheitsform passend zur Person: он -л, она -ла, они -ли, dann бы.';
  }
  if (t.kind === 'gerund') {
    if (/(в|вшись)$/.test(a) && /[яа](сь)?$/.test(v)) return 'vollendetes Verb: Adverbialpartizip auf -в (rückbezüglich -вшись).';
    if (/[яа](сь)?$/.test(a) && /(в|вшись)$/.test(v)) return 'unvollendetes Verb: Adverbialpartizip vom Präsensstamm auf -я/-а.';
  }
  if (t.kind === 'part' && v.length > 3 && !/(ий|ый)$/.test(v)) return 'Partizipien enden in der Grundform wie Adjektive auf -ий/-ый.';
  if (t.kind === 'passiv') {
    if (!/(ся|сь)$/.test(v)) return 'Passiv mit -ся: Verbform + -ся.';
    if (/(ю|я|у|а)тся$/.test(a) && /(е|ё|и)тся$/.test(v)) return 'Mehrzahl: они-Form + -ся.';
  }
  if (t.kind === 'imperative') {
    if (v === a + 'те' || v === a.replace(/(ся|сь)$/, '') + 'тесь') return 'gesucht ist die ты-Form, ohne -те.';
    if (v.slice(0, -1) === a.slice(0, -1) && /[йи]$/.test(v) && /[йи]$/.test(a)) return 'nach Vokal endet der Imperativ meist auf -й, nach Konsonant auf -и.';
  }
  if (t.kind === 'future') {
    if (!/^буд/.test(v)) return 'unvollendetes Futur = буду, будешь … + Infinitiv.';
    if (v.split(' ')[1] === a.split(' ')[1]) return 'Form von быть passend zur Person: я буду, ты будешь, он будет …';
  }
  return '';
}
function checkTransform() { gtCheck(TRANSFORM_DRILL); }

function revealTransform() { gtReveal(TRANSFORM_DRILL); }

function nextTransform() { gtNext(TRANSFORM_DRILL); }

// ── Satzdiktat ──────────────────────────────────────────────────
// Ein Satz aus der kuratierten Satzbank wird vorgelesen und muss getippt
// werden. Die Rückmeldung nutzt denselben Wort-für-Wort-Abgleich wie der
// Satzbau-Modus, damit sichtbar wird, welches Wort abweicht.
// Zustand: Satzdiktat
const dictState = {
  pool: null,
  current: null,
  done: 0,
  correct: 0,
  runde: [], idx: 0, fehler: [], richtig: 0, ende: false,
  bewertet: false, tipp: 0, aufgedeckt: false,
};
// Einstellungen (15.11.): Stufe, Kategorien, nur gelernte Wörter, Sätze aus den Texten
const DICT_OPTS_KEY = 'vokabeltrainer-dictation-opts';
const dictOpts = { level: '', cats: [], gelernt: false, texte: false };
function loadDictOpts() {
  try {
    const d = JSON.parse(localStorage.getItem(DICT_OPTS_KEY) || 'null') || {};
    if (d.level === '' || LEVELS.includes(d.level)) dictOpts.level = d.level;
    if (Array.isArray(d.cats)) dictOpts.cats = d.cats.flatMap(migrateCatNames).filter(c => vocab[c]);
    dictOpts.gelernt = d.gelernt === true; dictOpts.texte = d.texte === true;
  } catch (e) {}
}
function saveDictOpts() { try { localStorage.setItem(DICT_OPTS_KEY, JSON.stringify(dictOpts)); } catch (e) {} }
function markDictOpts() {
  if (typeof hcSumAktualisieren === 'function') hcSumAktualisieren();
  document.querySelectorAll('#dict-level-switch .mode-btn').forEach(b => b.classList.toggle('active', b.dataset.l === dictOpts.level));
  const g = document.getElementById('dict-gelernt'); if (g) g.checked = dictOpts.gelernt;
  const t = document.getElementById('dict-texte'); if (t) t.checked = dictOpts.texte;
  const info = document.getElementById('dict-opt-info');
  if (info) {
    const teile = [dictOpts.level ? 'bis ' + dictOpts.level : null, dictOpts.cats.length ? dictOpts.cats.length + (dictOpts.cats.length === 1 ? ' Kategorie' : ' Kategorien') : null,
      dictOpts.gelernt ? 'nur gelernte Wörter' : null, dictOpts.texte ? 'mit Texten' : null].filter(Boolean);
    info.textContent = '· ' + dictPoolGefiltert().length + ' Sätze' + (teile.length ? ' · ' + teile.join(' · ') : '');
  }
}
function setDictOpt(k, v) { dictOpts[k] = v; saveDictOpts(); markDictOpts(); dictNeueRunde(); }
function renderDictCats() {
  const body = document.getElementById('dict-cat-body'); if (!body) return;
  const sel = new Set(dictOpts.cats);
  buildCatPickerBody(body, c => sel.has(c), () => {
    dictOpts.cats = [...body.querySelectorAll('input[data-cat]:checked')].map(cb => cb.dataset.cat);
    saveDictOpts(); markDictOpts(); dictNeueRunde();
  }, { collapsible: true });
}
function setDictCats(art) {
  dictOpts.cats = art === 'alle' ? Object.keys(vocab) : art === 'vokabeln' ? vocabSelectionCats() : [];
  saveDictOpts(); renderDictCats(); markDictOpts(); dictNeueRunde();
}

function buildDictationPool() {
  const out = [];
  const capitalize = t => t.charAt(0).toUpperCase() + t.slice(1);
  Object.entries(SENTENCE_OVERRIDES).forEach(([word, variants]) => {
    (variants || []).forEach(v => {
      if (!v.ru || !v.ru.includes('___') || v.ru.includes('%rand%')) return;
      const entry = findVocabEntry(word);
      const de = entry ? v.de.replace(/___/g, stripClarification(entry.de[0])) : v.de.replace(/___/g, '…');
      out.push({ ru: capitalize(v.ru.replace(/___/g, word)), de: capitalize(de), tg: [word] });
    });
  });
  SENTENCE_PAIRS.forEach(p => {
    if (p.ru && !p.ru.includes('%rand%')) out.push({ ru: p.ru, de: p.de, tg: p.targets || [] });
  });
  // gleiche Sätze nur einmal (sie kommen aus Vorlagen und Satzpaaren)
  const gesehen = new Set();
  return out.filter(x => !gesehen.has(x.ru) && gesehen.add(x.ru)).map(x => Object.assign(x, { lvl: sentenceLevel(x.ru, x.tg) }));
}
// Sätze aus den Texten: Stufe des Texts
function dictTextSaetze() {
  const out = [];
  (typeof TEXTE !== 'undefined' ? TEXTE : []).forEach(t => (t.saetze || []).forEach(x => out.push({ ru: x.ru, de: x.de, tg: [], lvl: t.lvl, text: t.titel })));
  return out;
}
function dictPoolGefiltert() {
  if (!dictState.pool) dictState.pool = buildDictationPool();
  let pool = dictState.pool;
  if (dictOpts.cats.length) {
    const woerter = new Set();
    dictOpts.cats.forEach(c => getAllWordsOfCat(c).forEach(w => { woerter.add(w.ru); w.ru.split(' / ').forEach(x => woerter.add(x)); }));
    pool = pool.filter(x => (x.tg || []).some(t => woerter.has(t)));
  }
  if (dictOpts.gelernt) {
    const life = loadLifetime().v || {}, gelernt = new Set();
    Object.keys(life).forEach(k => { if (life[k] && life[k].c > 0) { gelernt.add(k); k.split(' / ').forEach(x => gelernt.add(x)); } });
    pool = pool.filter(x => (x.tg || []).length && x.tg.every(t => gelernt.has(t)));
  }
  if (dictOpts.texte) pool = pool.concat(dictTextSaetze());
  if (dictOpts.level) { const max = levelIdx(dictOpts.level); return pool.filter(x => levelIdx(x.lvl) <= max); }
  return filterLevelOrAll(pool, x => x.lvl);
}

function openDictation() {
  if (!dictState.pool) dictState.pool = buildDictationPool();
  loadDictOpts(); renderDictCats(); markDictOpts();
  if (dictState.runde && dictState.runde.length) return;   // Zurückkommen: laufende Runde behalten (30.11.)
  dictState.done = 0;
  dictState.correct = 0;
  dictNeueRunde();
}
// neue Runde: 15 Sätze nach Lernstand (fällige, zuletzt falsche, neue, dann die am längsten nicht geübten)
function dictNeueRunde(liste) {
  const pool = liste || dictPoolGefiltert();
  dictState.runde = liste ? shuffleInPlace(liste.slice()) : gtLernstandRunde(pool, 'dictation', x => x.ru, x => (x.tg && x.tg[0]) || x.ru);
  dictState.idx = 0; dictState.fehler = []; dictState.richtig = 0; dictState.ende = false;
  document.getElementById('dictation-ende').style.display = 'none';
  document.getElementById('dictation-eingabe').style.display = '';
  if (!dictState.runde.length) {
    dictState.current = null;
    document.getElementById('dictation-hint').innerHTML = '<span class="case-hint">Keine Sätze für diese Auswahl – ändere die Einstellungen.</span>';
    document.getElementById('dictation-woerter').innerHTML = ''; document.getElementById('dictation-runde').textContent = '';
    return;
  }
  dictZeigeSatz();
}
function dictWiederholen() { dictNeueRunde(dictState.fehler.map(f => f.item)); }
function dictZeigeSatz() {
  dictState.current = dictState.runde[dictState.idx];
  dictState.bewertet = false; dictState.tipp = 0; dictState.aufgedeckt = false;
  const input = document.getElementById('dictation-input');
  input.value = '';
  input.className = 'conj-input';
  input.disabled = false;
  const hint = document.getElementById('dictation-hint');
  hint.dataset.shown = '0';
  hint.innerHTML = '<span class="case-hint">Hör zu und schreibe den Satz auf.</span> ' + lvlBadge(dictState.current.lvl);
  document.getElementById('dictation-runde').textContent = 'Satz ' + (dictState.idx + 1) + ' von ' + dictState.runde.length;
  hoerFortschritt('dictation-fort', dictState.runde.length, dictState.richtig, dictState.idx - dictState.richtig);
  dictZeigeWoerter();
  ['dictation-diff', 'dictation-loesung', 'dictation-selbst'].forEach(id => { document.getElementById(id).style.display = 'none'; });
  document.getElementById('dictation-result').textContent = '';
  document.getElementById('dictation-check-btn').innerHTML = '<i class="ti ti-check"></i> Prüfen';
  document.getElementById('dictation-score').textContent =
    dictState.done ? dictState.correct + ' von ' + dictState.done + ' richtig' : '';
  if (dictState.idx > 0 && window.matchMedia && matchMedia('(hover: hover)').matches) { try { input.focus({ preventScroll: true }); } catch (e) {} }
  playDictation();
}
function dictWoerterListe() { return tokenizeSentence(dictState.current.ru).filter(t => /[а-яёa-z0-9]/i.test(t)); }
function dictZeigeWoerter() {
  const el = document.getElementById('dictation-woerter'); if (!dictState.current) { el.innerHTML = ''; return; }
  const w = dictWoerterListe();
  el.innerHTML = w.map((x, i) => '<span class="dw' + (i < dictState.tipp ? ' offen' : '') + '">' + (i < dictState.tipp ? htmlEsc(x) : '&nbsp;') + '</span>').join('')
    + '<span class="dw-n">' + w.length + (w.length === 1 ? ' Wort' : ' Wörter') + '</span>';
}
function tippDictation() {
  if (!dictState.current || dictState.bewertet) return;
  dictState.tipp = Math.min(dictWoerterListe().length, dictState.tipp + 1);
  dictZeigeWoerter();
}

function restartDictation() {
  if (!dictState.pool) dictState.pool = buildDictationPool();
  if (dictState.ende || !dictState.runde.length) { dictNeueRunde(); return; }
  dictState.idx++;
  if (dictState.idx >= dictState.runde.length) { dictRundenEnde(); return; }
  dictZeigeSatz();
}
function dictRundenEnde() {
  dictState.ende = true;
  try { speechSynthesis.cancel(); } catch (e) {}
  document.getElementById('dictation-eingabe').style.display = 'none';
  ['dictation-diff', 'dictation-loesung', 'dictation-selbst'].forEach(id => { document.getElementById(id).style.display = 'none'; });
  document.getElementById('dictation-result').textContent = '';
  document.getElementById('dictation-woerter').innerHTML = '';
  document.getElementById('dictation-hint').innerHTML = '';
  document.getElementById('dictation-runde').textContent = '';
  const ende = document.getElementById('dictation-ende');
  ende.innerHTML = gtRoundEndHtml(dictState.richtig, dictState.runde.length,
    dictState.fehler.map(f => ({ satz: '<span lang="ru">' + htmlEsc(f.item.ru) + '</span><br><span class="case-hint">' + htmlEsc(f.item.de) + '</span>', ru: f.item.ru })),
    'dictation', 'dictWiederholen()', 'dictNeueRunde()');
  ende.style.display = '';
}

function dictationRate() {
  const el = document.getElementById('dictation-speed-range');
  return el ? parseInt(el.value, 10) / 10 : 0.9;
}
function updateDictationSpeedLabel() {
  saveToolSettings();
  const v = parseInt(document.getElementById('dictation-speed-range').value, 10) / 10;
  document.getElementById('dictation-speed-value').textContent = v.toFixed(1).replace('.', ',') + '×';
}
function playDictation(rate) {
  if (!dictState.current) return;
  if (!AUDIO_SUPPORTED) {
    document.getElementById('dictation-result').textContent = 'Dieses Gerät unterstützt keine Sprachausgabe.';
    return;
  }
  speak(dictState.current.ru, typeof rate === 'number' ? rate : dictationRate());
}
// nur die hintere Hälfte des Satzes (ab dem mittleren Wort)
function playDictationHalf() {
  if (!dictState.current || !AUDIO_SUPPORTED) return;
  const w = dictState.current.ru.split(/\s+/);
  speak(w.slice(Math.floor(w.length / 2)).join(' '), dictationRate());
}

function toggleDictationTranslation() {
  if (!dictState.current) return;
  const el = document.getElementById('dictation-hint');
  const shown = el.dataset.shown === '1';
  el.dataset.shown = shown ? '0' : '1';
  el.innerHTML = (shown
    ? '<span class="case-hint">Hör zu und schreibe den Satz auf.</span>'
    : '<span class="case-hint">' + htmlEsc(dictState.current.de) + '</span>') + ' ' + lvlBadge(dictState.current.lvl);
}
// Satz groß mit Übersetzung und Anhören-Knopf
function dictZeigeLoesung() {
  const el = document.getElementById('dictation-loesung');
  el.innerHTML = '<div class="dl-ru" lang="ru">' + htmlEsc(dictState.current.ru) + '</div><div class="dl-de">' + htmlEsc(dictState.current.de) + '</div>'
    + (AUDIO_SUPPORTED ? '<button class="tool-btn" type="button" onclick="playDictation()"><i class="ti ti-volume"></i> Anhören</button>' : '');
  el.style.display = '';
  document.getElementById('dictation-check-btn').innerHTML = '<i class="ti ti-arrow-right"></i> Weiter';
}
function dictWerte(ok) {
  progressMark('dictation', dictState.current.ru, ok);
  dictState.done++;
  if (ok) { dictState.correct++; dictState.richtig++; }
  else if (!dictState.fehler.some(f => f.item === dictState.current)) dictState.fehler.push({ item: dictState.current });
  document.getElementById('dictation-score').textContent = dictState.correct + ' von ' + dictState.done + ' richtig';
  hoerFortschritt('dictation-fort', dictState.runde.length, dictState.richtig, dictState.idx + 1 - dictState.richtig);
}

function checkDictation() {
  if (dictState.ende) { dictNeueRunde(); return; }
  if (!dictState.current) return;
  const input = document.getElementById('dictation-input');
  const val = input.value.trim();
  // bereits geprüft oder aufgedeckt: „Prüfen“ holt den nächsten Satz
  if (dictState.aufgedeckt) { dictSelbst(false); return; }   // aufgedeckt, nicht bewertet: zählt als „nicht gewusst“
  if (input.disabled) { restartDictation(); return; }
  if (!val) return;
  const ok = isSentenceMatch(val, dictState.current.ru);
  input.className = 'conj-input ' + (ok ? 'correct' : 'wrong');
  input.disabled = true;
  dictState.bewertet = true;
  dictWerte(ok);
  const diffEl = document.getElementById('dictation-diff');
  diffEl.innerHTML = renderSentenceDiff(tokenizeSentence(val), tokenizeSentence(dictState.current.ru));
  diffEl.style.display = 'block';
  document.getElementById('dictation-result').textContent = ok ? 'Richtig' : '';
  dictZeigeLoesung();
  dictFokusFrei();
}

function revealDictation() {
  if (!dictState.current || dictState.bewertet) return;
  const input = document.getElementById('dictation-input');
  input.value = dictState.current.ru;
  input.className = 'conj-input revealed';
  input.disabled = true;
  dictState.bewertet = true; dictState.aufgedeckt = true;
  dictZeigeLoesung();
  document.getElementById('dictation-selbst').style.display = '';
  dictFokusFrei();
}
// Selbstbewertung nach „Lösung zeigen“ (wie im Aufdecken-Modus der Vokabeln)
function dictSelbst(gewusst) {
  if (!dictState.aufgedeckt) return;
  dictState.aufgedeckt = false;
  document.getElementById('dictation-selbst').style.display = 'none';
  dictWerte(gewusst);
  restartDictation();
}
// Tasten: Strg+Leertaste vorlesen, Strg+Umschalt+Leertaste langsam; nach dem Prüfen Enter = weiter
// (das Feld ist dann gesperrt und hat keinen Fokus mehr), nach „Lösung zeigen“ 1 = gewusst, 2 = nicht gewusst
document.addEventListener('keydown', e => {
  if (appView !== 'listening' || document.querySelector('.overlay.open')) return;
  const p = document.getElementById('overlay-dictation');
  if (!p || !p.classList.contains('open')) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === ' ' || e.code === 'Space')) { e.preventDefault(); playDictation(e.shiftKey ? 0.5 : undefined); return; }
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'textarea' || tag === 'select' || tag === 'input') return;   // das Feld wertet Enter selbst aus
  if (dictState.aufgedeckt && (e.key === '1' || e.key === '2')) { e.preventDefault(); dictSelbst(e.key === '1'); return; }
  if (e.key === 'Enter' && tag !== 'button' && (dictState.ende || dictState.bewertet)) { e.preventDefault(); checkDictation(); }
});
// nach dem Prüfen/Aufdecken: Fokus vom gesperrten Feld bzw. Knopf nehmen, damit Enter und 1/2 ankommen
function dictFokusFrei() {
  const a = document.activeElement;
  if (a && a !== document.body && document.getElementById('overlay-dictation').contains(a) && a.id !== 'dictation-check-btn') a.blur();
}

// ── Kyrillisches Alphabet ───────────────────────────────────────
const ALPHABET_LETTERS = [
  { upper:'А', lower:'а', tr:'a', kind:'v', desc:'Wie kurzes deutsches „a“ (Mann).', example:{ru:'мама', de:'Mama'} },
  { upper:'Б', lower:'б', tr:'b', kind:'k', desc:'Wie deutsches „b“.', example:{ru:'банан', de:'Banane'} },
  { upper:'В', lower:'в', tr:'w', kind:'k', ff:'Sieht aus wie lateinisches B – klingt wie „w“.', desc:'Wie deutsches „w“ (Wasser).', example:{ru:'вода', de:'Wasser'} },
  { upper:'Г', lower:'г', tr:'g', kind:'k', desc:'Wie deutsches „g“.', example:{ru:'город', de:'Stadt'} },
  { upper:'Д', lower:'д', tr:'d', kind:'k', desc:'Wie deutsches „d“.', example:{ru:'дом', de:'Haus'} },
  { upper:'Е', lower:'е', tr:'je / e', kind:'v', ff:'Sieht aus wie lateinisches E – klingt am Wortanfang und nach Vokal wie „je“.', desc:'Am Wortanfang und nach Vokal „je“ wie in „jetzt“, nach Konsonant nur „e“.', example:{ru:'есть', de:'essen'} },
  { upper:'Ё', lower:'ё', tr:'jo', kind:'v', desc:'Wie „jo“ in „Joghurt“. Wird oft als е geschrieben, aber „jo“ gesprochen.', example:{ru:'жёлтый', de:'gelb'} },
  { upper:'Ж', lower:'ж', tr:'sch (stimmhaft)', kind:'k', desc:'Stimmhaftes „sch“, wie französisches „j“ in „Jacques“.', example:{ru:'живот', de:'Bauch'} },
  { upper:'З', lower:'з', tr:'s (stimmhaft)', kind:'k', desc:'Stimmhaftes „s“ wie in „Sonne“.', example:{ru:'завтра', de:'morgen'} },
  { upper:'И', lower:'и', tr:'i', kind:'v', desc:'Wie deutsches „i“.', example:{ru:'или', de:'oder'} },
  { upper:'Й', lower:'й', tr:'j (kurzes i)', kind:'k', desc:'Kurzes „j“ wie in „Mayer“, verschmilzt mit dem vorigen Vokal zum Doppellaut.', example:{ru:'май', de:'Mai'} },
  { upper:'К', lower:'к', tr:'k', kind:'k', desc:'Wie deutsches „k“.', example:{ru:'кофе', de:'Kaffee'} },
  { upper:'Л', lower:'л', tr:'l', kind:'k', desc:'Wie deutsches „l“.', example:{ru:'лес', de:'Wald'} },
  { upper:'М', lower:'м', tr:'m', kind:'k', desc:'Wie deutsches „m“.', example:{ru:'мир', de:'Frieden, Welt'} },
  { upper:'Н', lower:'н', tr:'n', kind:'k', ff:'Sieht aus wie lateinisches H – klingt wie „n“.', desc:'Wie deutsches „n“.', example:{ru:'нос', de:'Nase'} },
  { upper:'О', lower:'о', tr:'o', kind:'v', desc:'Wie deutsches „o“.', example:{ru:'окно', de:'Fenster'} },
  { upper:'П', lower:'п', tr:'p', kind:'k', desc:'Wie deutsches „p“.', example:{ru:'пить', de:'trinken'} },
  { upper:'Р', lower:'р', tr:'r', kind:'k', ff:'Sieht aus wie lateinisches P – klingt wie „r“.', desc:'Gerolltes Zungenspitzen-„r“.', example:{ru:'рыба', de:'Fisch'} },
  { upper:'С', lower:'с', tr:'s', kind:'k', ff:'Sieht aus wie lateinisches C – klingt wie „s“.', desc:'Stimmloses „s“ wie in „Hass“.', example:{ru:'сыр', de:'Käse'} },
  { upper:'Т', lower:'т', tr:'t', kind:'k', desc:'Wie deutsches „t“.', example:{ru:'торт', de:'Kuchen'} },
  { upper:'У', lower:'у', tr:'u', kind:'v', ff:'Sieht aus wie lateinisches y – klingt wie „u“.', desc:'Wie deutsches „u“.', example:{ru:'утро', de:'Morgen'} },
  { upper:'Ф', lower:'ф', tr:'f', kind:'k', desc:'Wie deutsches „f“.', example:{ru:'фотограф', de:'Fotograf'} },
  { upper:'Х', lower:'х', tr:'ch', kind:'k', ff:'Sieht aus wie lateinisches X – klingt wie „ch“ in „Bach“.', desc:'Wie „ch“ in „Bach“.', example:{ru:'хлеб', de:'Brot'} },
  { upper:'Ц', lower:'ц', tr:'z (ts)', kind:'k', desc:'Wie deutsches „z“ in „Zeit“ – ein „ts“-Laut.', example:{ru:'цена', de:'Preis'} },
  { upper:'Ч', lower:'ч', tr:'tsch', kind:'k', desc:'Wie „tsch“ in „Tschüss“.', example:{ru:'чай', de:'Tee'} },
  { upper:'Ш', lower:'ш', tr:'sch', kind:'k', desc:'Wie „sch“ in „Schule“.', example:{ru:'шапка', de:'Mütze'} },
  { upper:'Щ', lower:'щ', tr:'schtsch', kind:'k', desc:'Weiches „sch“ und „tsch“ verschmolzen – ein einziger, langer weicher Laut.', example:{ru:'ещё', de:'noch'} },
  { upper:'Ъ', lower:'ъ', tr:'hartes Zeichen', kind:'z', desc:'Kein eigener Laut. Trennt den Konsonanten vom folgenden Vokal, meist nach Vorsilben: „j“ wird mitgesprochen.', example:{ru:'подъезд', de:'Hauseingang'} },
  { upper:'Ы', lower:'ы', tr:'y', kind:'v', desc:'Eigener russischer Laut: dunkles „i“, etwa wie „ü“ ohne Lippenrundung.', example:{ru:'ты', de:'du'} },
  { upper:'Ь', lower:'ь', tr:"weiches Zeichen (')", kind:'z', desc:'Kein eigener Laut. Erweicht den vorangehenden Konsonanten – in der Umschrift ein Apostroph.', example:{ru:'день', de:'Tag'} },
  { upper:'Э', lower:'э', tr:'e', kind:'v', desc:'Offenes, kurzes „ä“ – ohne vorangehendes „j“ (anders als е).', example:{ru:'это', de:'das, dies'} },
  { upper:'Ю', lower:'ю', tr:'ju', kind:'v', desc:'Wie „ju“ in „Jugend“.', example:{ru:'юбка', de:'Rock'} },
  { upper:'Я', lower:'я', tr:'ja', kind:'v', desc:'Wie „ja“ in „Jacht“.', example:{ru:'я', de:'ich'} },
];
// Ansicht „Nach Lauten“: Gruppen; „Alphabetisch“: alle 33 in der Reihenfolge А–Я
const ALPHABET_GROUPS = [
  { title: 'Vokale', test: l => l.kind === 'v' && !l.ff },
  { title: 'Falsche Freunde', hint: 'sehen lateinisch aus, klingen aber anders', test: l => !!l.ff },
  { title: 'Konsonanten', test: l => l.kind === 'k' && !l.ff },
  { title: 'Zeichen ohne eigenen Laut', test: l => l.kind === 'z' },
];
const ALPHA_ORDER_KEY = 'vokabeltrainer-alphabet-order';
function alphaOrder() { try { return localStorage.getItem(ALPHA_ORDER_KEY) === 'abc' ? 'abc' : 'laut'; } catch (e) { return 'laut'; } }
function setAlphaOrder(o) { try { localStorage.setItem(ALPHA_ORDER_KEY, o === 'abc' ? 'abc' : 'laut'); } catch (e) {} renderAlphabet(); }
function openAlphabet() {
  renderAlphabet();
  document.getElementById('overlay-alphabet').classList.add('open');
}
function alphaCard(l) {
  const nr = ALPHABET_LETTERS.indexOf(l) + 1, ex = l.example;
  const tr = ex && transcriptionMode !== 'off' ? trFor({ ru: ex.ru }) : '';
  return `<div class="alpha-card" data-letter="${l.lower}">
      <div class="alpha-card-top"><span class="alpha-letters" lang="ru">${l.upper}<span>${l.lower}</span></span>
        <button class="alpha-speak-btn" type="button" onclick="speak('${l.lower}')" title="Buchstaben anhören" aria-label="${l.upper} anhören"><i class="ti ti-volume" aria-hidden="true"></i></button></div>
      ${alphaOrder() === 'abc' ? `<span class="alpha-nr" aria-label="Buchstabe ${nr} von 33">${nr}</span>` : ''}
      <span class="alpha-tr" title="Lautwert">${l.tr}</span>
      ${l.ff ? `<span class="alpha-ff"><i class="ti ti-eye" aria-hidden="true"></i>${l.ff}</span>` : ''}
      <span class="alpha-desc">${l.desc}</span>
      ${ex ? `<button class="alpha-example" type="button" onclick="speak('${ex.ru}')" title="Beispiel anhören" aria-label="Beispiel ${ex.ru} – ${ex.de} anhören"><b lang="ru">${ex.ru}</b>${tr ? `<span>[${tr}]</span>` : ''}<span>– ${ex.de}</span><i class="ti ti-volume" aria-hidden="true"></i></button>` : ''}
    </div>`;
}
function renderAlphabet() {
  const container = document.getElementById('alphabet-content');
  if (!container) return;
  const o = alphaOrder();
  const bar = `<div class="alpha-bar"><div class="set-seg" role="group" aria-label="Reihenfolge">`
    + [['laut', 'Nach Lauten'], ['abc', 'Alphabetisch']].map(([k, t]) => `<button type="button" class="${o === k ? 'on' : ''}" aria-pressed="${o === k}" onclick="setAlphaOrder('${k}')">${t}</button>`).join('')
    + `</div><span class="alpha-bar-hint">Beispielwort antippen zum Anhören</span></div>`;
  container.innerHTML = bar + (o === 'abc'
    ? `<div class="alpha-grid">${ALPHABET_LETTERS.map(alphaCard).join('')}</div>`
    : ALPHABET_GROUPS.map(g => `<div class="alpha-section-title">${g.title}${g.hint ? ` <small>– ${g.hint}</small>` : ''}</div><div class="alpha-grid">${ALPHABET_LETTERS.filter(g.test).map(alphaCard).join('')}</div>`).join(''));
}

// ── Hörtrainer ────────────────────────────────────────────────
// Eigenständiger Modus: Kategorien wählen, dann werden alle Wörter
// automatisch vorgelesen im Muster Wort (RU) → Pause → Übersetzung (DE),
// mit einstellbarer Pausenlänge (1-10 Sekunden). Unabhängig vom
// bestehenden "Hörmodus"-Toggle der normalen Abfrage.
const HOERTRAINER_CATS_KEY = 'vokabeltrainer-hoertrainer-cats';
const HOERTRAINER_PAUSE_KEY = 'vokabeltrainer-hoertrainer-pause';
