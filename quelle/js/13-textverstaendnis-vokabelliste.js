const READING_KEY = 'vokabeltrainer-texte';
const READING_MODE_KEY = 'vokabeltrainer-texte-modus';
setTimeout(() => { try { pruneReading(); } catch (e) {} }, 0);
// Übungsarten (15.11.): ru = lesen (RU → DE), de = übersetzen (DE → RU), hoer = hören – jede Art hat eigene Texte (Feld art, ohne = ru),
// damit man einen Text nicht schon aus einer anderen Übung kennt
const READ_MODI = { ru: { name: 'Lesen', lang: 'RU → DE', icon: 'ti-book' }, de: { name: 'Übersetzen', lang: 'DE → RU', icon: 'ti-language' }, hoer: { name: 'Hören', lang: 'Hörverständnis', icon: 'ti-headphones' } };
function readModusLaden() { try { const v = localStorage.getItem(READING_MODE_KEY); return v === 'de' || (v === 'hoer' && AUDIO_SUPPORTED) ? v : 'ru'; } catch (e) { return 'ru'; } }
const readState = { id: null, i: 0, offen: false, ende: false, ganz: false, eigene: {}, modus: 'ru', info: false, wort: null };
try { readState.modus = readModusLaden(); } catch (e) {}
function textArt(t) { return t && READ_MODI[t.art] ? t.art : 'ru'; }
function readingTexteDerArt(k) { return TEXTE.filter(t => textArt(t) === k); }
const READ_SEK_JE_SATZ = 25;            // grobe Dauer je Satz für „~ Min.“
const READ_WIEDERHOLEN_TAGE = 2;        // nicht gewusste Sätze kommen nach so vielen Tagen auf die Startseite
// Lesestand: { <Kennung>: { s: { <Satz>: 1 gewusst | 0 nicht }, z: zuletzt, d: wie oft ganz durch } }
function cleanReading(o) {
  const out = {};
  if (!o || typeof o !== 'object' || Array.isArray(o)) return out;
  Object.keys(o).slice(0, 2000).forEach(id => {
    const e = o[id]; if (!e || typeof e !== 'object' || Array.isArray(e)) return;
    const s = {};
    if (e.s && typeof e.s === 'object' && !Array.isArray(e.s)) Object.keys(e.s).slice(0, 500).forEach(k => { if (/^\d{1,3}$/.test(k)) s[k] = e.s[k] ? 1 : 0; });
    const z = Number(e.z), d = Number(e.d), k = String(id).slice(0, 80);
    out[k] = { s, z: Number.isFinite(z) && z > 0 ? z : 0, d: Number.isFinite(d) && d > 0 ? Math.min(999, Math.floor(d)) : 0 };
    if (e.w) out[k].w = 1;   // läuft gerade „Nicht gewusste wiederholen“ – zählt nicht noch einmal als gelesen
  });
  return out;
}
function loadReading() { try { return cleanReading(JSON.parse(localStorage.getItem(READING_KEY) || '{}')); } catch (e) { return {}; } }
// Lesestand zu nicht mehr vorhandenen Texten (alte Kennung nach dem Umschreiben) beim Start entfernen (15.11.)
function pruneReading() {
  if (!TEXTE.length) return;
  try { const raw = localStorage.getItem(READING_KEY); if (!raw) return;
    const m = loadReading(), ids = new Set(TEXTE.map(t => t.id)), alt = Object.keys(m).filter(k => !ids.has(k));
    if (alt.length) { alt.forEach(k => delete m[k]); saveReading(m); } } catch (e) {}
}
function saveReading(m) { try { localStorage.setItem(READING_KEY, JSON.stringify(m)); } catch (e) {} }
// Zusammenführen: je Text gilt der zuletzt gelesene Stand, „ganz durch“ das Höhere
function mergeReading(aRaw, bRaw) {
  let a = {}, b = null;
  try { a = cleanReading(JSON.parse(aRaw || '{}')); } catch (e) {}
  try { const x = JSON.parse(bRaw); if (x && typeof x === 'object' && !Array.isArray(x)) b = cleanReading(x); } catch (e) {}
  if (!b) return null;
  const out = Object.assign({}, a);
  Object.keys(b).forEach(id => { const x = out[id], y = b[id]; out[id] = !x || y.z > x.z ? Object.assign({}, y, { d: Math.max(y.d, x ? x.d : 0) }) : Object.assign({}, x, { d: Math.max(x.d, y.d) }); });
  return JSON.stringify(out);
}
function readingText(id) { return TEXTE.find(t => t.id === id) || null; }
function readingStand(t, m) {
  const e = (m || loadReading())[t.id] || { s: {}, z: 0, d: 0 };
  const idx = t.saetze.map((_, i) => i), bew = idx.filter(i => i in e.s), gew = bew.filter(i => e.s[i] === 1);
  return { e, n: t.saetze.length, bew: bew.length, gew: gew.length, d: e.d };
}
function readingGelesen(t, m) { m = m || loadReading(); return ((m[t.id] || {}).d || 0) > 0; }
// zuletzt gelesener Text (für „Weiterlernen“ und „Zuletzt geübt“)
function readingLetzter() {
  const m = loadReading(); let best = null, bz = 0;
  Object.keys(m).forEach(k => { const t = readingText(k); if (t && m[k].z > bz) { bz = m[k].z; best = t; } });
  return best;
}
// ── Wörter der Texte: Form → Karte (für „Wort antippen“ und „neue Wörter“) ──
let readWortIndex = null;
function readNorm(w) { return String(w).toLowerCase().replace(/ё/g, 'е'); }
function readingWortIndex() {
  if (readWortIndex) return readWortIndex;
  const karte = new Map(), form = new Map();
  allVocabWords().forEach(w => {
    [w.ru].concat(MERGED_CARDS[w.ru] || [], w.ruAlt || [], String(w.ru).split(/\s*\/\s*/)).forEach(x => {
      x = readNorm(x).trim(); if (!x) return; const alt = karte.get(x);
      if (!alt || LEVELS.indexOf(wordLevel(w)) < LEVELS.indexOf(wordLevel(alt))) karte.set(x, w);
    });
  });
  // future = „буду …“ (буду gehört nicht zum Verb); Pronomen zuerst, damit мою, мне nicht bei einem Verb landen
  const ohne = /^(de|note|notes|typeLabel|[a-zA-Z]*Label|ex|example|hint|info|tip|future)$/;
  const walk = (o, lemma, key) => {
    if (o == null || ohne.test(key || '')) return;
    if (typeof o === 'string') { (readNorm(o).match(/[а-я]+(?:-[а-я]+)*/g) || []).forEach(f => { if (!form.has(f)) form.set(f, lemma); }); return; }
    if (Array.isArray(o)) { o.forEach(x => walk(x, lemma, '')); return; }
    if (typeof o === 'object') Object.keys(o).forEach(k => walk(o[k], lemma, k));
  };
  const tabellen = [typeof pronounDeclensionData !== 'undefined' && pronounDeclensionData, typeof possessiveData !== 'undefined' && possessiveData,
    typeof pronounExtraData !== 'undefined' && pronounExtraData, typeof demonstrativeData !== 'undefined' && demonstrativeData, typeof relativeData !== 'undefined' && relativeData,
    typeof nounDeclensionData !== 'undefined' && nounDeclensionData, typeof declensionData !== 'undefined' && declensionData, typeof ADJ_FORMS !== 'undefined' && ADJ_FORMS,
    typeof conjugationData !== 'undefined' && conjugationData, typeof aspectData !== 'undefined' && aspectData, typeof motionData !== 'undefined' && motionData];
  tabellen.forEach(D => { if (D) Object.keys(D).forEach(l => walk(D[l], l, '')); });
  const finde = l => { l = readNorm(l); if (karte.has(l)) return karte.get(l); const teil = l.split(/\s*\/\s*/).find(x => karte.has(x)); return teil ? karte.get(teil) : null; };
  readWortIndex = { karte, form, finde };
  return readWortIndex;
}
// Endungen für Formen, die in keiner Tabelle stehen: [Endung, mögliche Grundform-Endungen, Mindestlänge des Stamms]
// (Adjektive, dann Verben, dann Substantive; es zählt nur ein Treffer im Wortschatz)
const READ_ENDUNGEN = [
  ['ого', 'ый|ий|ой', 2], ['его', 'ий|ый', 2], ['ому', 'ый|ий|ой', 2], ['ему', 'ий', 2], ['ыми', 'ый', 2], ['ими', 'ий|ой', 2], ['ая', 'ый|ий|ой', 2], ['яя', 'ий', 2],
  ['ое', 'ый|ой', 2], ['ее', 'ий', 3], ['ую', 'ый|ой|ий', 2], ['юю', 'ий', 2], ['ые', 'ый', 2], ['ие', 'ий|ой', 2], ['ых', 'ый', 2], ['их', 'ий|ой', 2], ['ым', 'ый', 2], ['им', 'ий|ой|ить|еть', 2],
  ['алась', 'аться', 2], ['ался', 'аться', 2], ['ались', 'аться', 2], ['илась', 'иться', 2], ['ился', 'иться', 2], ['ились', 'иться', 2], ['улась', 'уться', 2], ['улся', 'уться', 2], ['улись', 'уться', 2],
  ['ается', 'аться', 2], ['ится', 'иться', 2], ['ала', 'ать', 3], ['али', 'ать', 3], ['ал', 'ать', 3], ['яла', 'ять', 3], ['яли', 'ять', 3], ['ял', 'ять', 3], ['ила', 'ить', 3], ['или', 'ить', 3], ['ил', 'ить', 3],
  ['ела', 'еть', 3], ['ели', 'еть', 3], ['ел', 'еть', 3], ['аю', 'ать', 2], ['аешь', 'ать', 2], ['ает', 'ать', 2], ['аем', 'ать', 2], ['аете', 'ать', 2], ['ают', 'ать', 2],
  ['яю', 'ять', 2], ['яет', 'ять', 2], ['яют', 'ять', 2], ['ует', 'овать', 2], ['уют', 'овать', 2], ['ит', 'ить|еть', 3], ['ят', 'ить|еть', 3], ['ат', 'ать|ить', 3],
  ['ами', 'а|о||ь', 2], ['ями', 'я|е|ь', 2], ['ах', 'а|о|', 2], ['ях', 'я|е|ь', 2], ['ам', 'а|о|', 2], ['ям', 'я|е|ь', 2], ['ов', '|о', 2], ['ев', 'й|ь', 2],
  ['ом', '|о', 2], ['ем', 'е|ь|й', 2], ['ой', 'а|ый|ой', 2], ['ей', 'я|ь|ий|', 2], ['ою', 'а', 2],
  ['у', '|а|о', 2], ['ю', 'я|ь|й', 2], ['е', '|а|о|я|ь|й', 2], ['и', 'а|я|ь|й|', 2], ['ы', 'а|', 2], ['а', '|о', 2], ['я', 'ь|й|е', 2], ['', 'а|о', 3]
];
// unregelmäßige Formen, die weder in einer Tabelle stehen noch sich über die Endung finden lassen (sonst сел → село)
const READ_FORMEN = { 'сел': 'сесть', 'села': 'сесть', 'сели': 'сесть', 'лег': 'лечь', 'легла': 'лечь', 'легли': 'лечь', 'пришел': 'прийти', 'пришла': 'прийти', 'пришли': 'прийти', 'приду': 'прийти',
  'ушел': 'уйти', 'ушла': 'уйти', 'ушли': 'уйти', 'выхожу': 'выходить', 'понравилось': 'понравиться', 'понравилась': 'понравиться', 'спела': 'петь', 'спел': 'петь', 'деревьев': 'дерево', 'деревья': 'дерево',
  'цветы': 'цветок', 'цветов': 'цветок', 'рынке': 'рынок', 'рынка': 'рынок', 'продавца': 'продавец', 'третьем': 'третий', 'прошлом': 'прошлый', 'мужем': 'муж', 'родителям': 'родители',
  'путешествии': 'путешествие', 'довольна': 'довольный', 'поселке': 'поселок', 'свидания': 'свидание' };
// Formen aus den B1-Texten (23.11.), die readKarte sonst nicht oder bei einer zu schweren Karte findet
Object.assign(READ_FORMEN, {
  'бесплатно': 'бесплатный', 'ближе': 'близкий', 'болеет': 'болеть', 'болеют': 'болеть', 'больно': 'больной', 'ванной': 'ванная',
  'вернемся': 'вернуться', 'вернется': 'вернуться', 'вернувшись': 'вернуться', 'ветром': 'ветер', 'встречаются': 'встретиться', 'вырастут': 'вырасти',
  'вырос': 'вырасти', 'выходным': 'выходные', 'выходных': 'выходные', 'вышли': 'выйти', 'говоря': 'сказать', 'далекой': 'далёкий', 'дальше': 'далёкий',
  'двумя': 'два', 'двух': 'два', 'деревьями': 'дерево', 'деревьях': 'дерево', 'доволен': 'довольный', 'дольше': 'долгий', 'дует': 'дуть', 'дул': 'дуть',
  'живым': 'живой', 'закусок': 'закуска', 'золотые': 'золотой', 'игрушек': 'игрушка', 'известен': 'известный', 'имена': 'имя', 'конце': 'конец',
  'концу': 'конец', 'коробок': 'коробка', 'крепостью': 'крепость', 'лучшее': 'хороший', 'месяцев': 'месяц', 'мешки': 'мешок', 'мешков': 'мешок',
  'найдет': 'найти', 'научусь': 'научиться', 'нашел': 'найти', 'нашла': 'найти', 'нашли': 'найти', 'никому': 'никто', 'ничего': 'ничто',
  'нормально': 'нормальный', 'огне': 'огонь', 'одна': 'один', 'одним': 'один', 'одно': 'один', 'одного': 'один', 'одну': 'один', 'отдохните': 'отдохнуть',
  'ошибок': 'ошибка', 'палаток': 'палатка', 'певицей': 'певица', 'пирожки': 'пирожок', 'планируете': 'планировать', 'подписью': 'подпись',
  'подростки': 'подросток', 'подростков': 'подросток', 'получило': 'получить', 'помощью': 'помощь', 'попробуем': 'попробовать', 'попробуй': 'попробовать',
  'поселка': 'посёлок', 'поселки': 'посёлок', 'посмотрите': 'посмотреть', 'появляется': 'появиться', 'появлялись': 'появиться', 'правильно': 'правильный',
  'предки': 'предок', 'придет': 'прийти', 'придут': 'прийти', 'приедем': 'приехать', 'принесла': 'принести', 'пробок': 'пробка', 'пройдем': 'пройти',
  'пройдет': 'пройти', 'прошел': 'пройти', 'прошло': 'пройти', 'пятидесяти': 'пятьдесят', 'работая': 'работать', 'равно': 'равный', 'расскажем': 'рассказать',
  'родителей': 'родители', 'свежем': 'свежий', 'скоро': 'скорый', 'скучно': 'скучный', 'смогу': 'смочь', 'сможешь': 'смочь', 'собираемся': 'собираться',
  'советуем': 'посоветовать', 'совещании': 'совещание', 'соревновании': 'соревнование', 'соседнем': 'соседний', 'спокойнее': 'спокойный',
  'спокойно': 'спокойный', 'становилось': 'стать', 'становятся': 'стать', 'столовой': 'столовая', 'столовую': 'столовая', 'страшно': 'страшный',
  'счастлив': 'счастливый', 'счастлива': 'счастливый', 'тихо': 'тихий', 'тренируюсь': 'тренироваться', 'трех': 'три', 'трехстах': 'триста',
  'трогайте': 'трогать', 'углу': 'угол', 'умер': 'умереть', 'упал': 'упасть', 'уставшие': 'устать', 'уставший': 'устать', 'уходя': 'уйти', 'ушло': 'уйти',
  'фотографий': 'фото', 'фотографируйте': 'фотографировать', 'фотографирую': 'фотографировать', 'фруктами': 'фрукты', 'хозяев': 'хозяин',
  'хотелось': 'хотеться', 'экономическом': 'экономический'
});
// Formen aus den B2-Texten (23.11.), die readKarte sonst nicht findet
Object.assign(READ_FORMEN, {
  'аплодисментами': 'аплодисменты', 'бактерий': 'бактерия', 'банок': 'банка', 'белом': 'белый', 'булочные': 'булочная', 'висело': 'висеть',
  'волосами': 'волосы', 'вошел': 'войти', 'выросла': 'вырасти', 'вышел': 'выйти', 'вышла': 'выйти', 'граблями': 'грабли', 'границей': 'граница',
  'движений': 'движение', 'дворце': 'дворец', 'двоюродным': 'двоюродный брат', 'девушек': 'девушка', 'держите': 'держать', 'довольны': 'довольный',
  'живы': 'живой', 'живых': 'живой', 'закрыт': 'закрыть', 'закрыты': 'закрыть', 'звонках': 'звонок', 'звонки': 'звонок', 'золотыми': 'золотой',
  'золотых': 'золотой', 'измерений': 'измерение', 'имени': 'имя', 'исчезла': 'исчезнуть', 'кадров': 'кадры', 'каждом': 'каждый', 'камни': 'камень',
  'камня': 'камень', 'компаний': 'компания', 'концов': 'конец', 'королевском': 'королевский', 'крупном': 'крупный', 'кур': 'курица',
  'ливни': 'ливень', 'лыжах': 'лыжи', 'льда': 'лед', 'льду': 'лед', 'любимого': 'любить', 'любимое': 'любить', 'мнению': 'мнение',
  'молотками': 'молоток', 'мышах': 'мышь', 'наблюдений': 'наблюдение', 'наводнений': 'наводнение', 'надеюсь': 'надеяться', 'научном': 'научный',
  'находимся': 'находиться', 'несколькими': 'несколько', 'нескольких': 'несколько', 'образца': 'образец', 'образцов': 'образец', 'овощами': 'овощи',
  'огня': 'огонь', 'огромны': 'огромный', 'огурцов': 'огурец', 'огурцы': 'огурец', 'одни': 'один', 'одной': 'один', 'одному': 'один',
  'основном': 'основной', 'остановок': 'остановка', 'отлично': 'отличный', 'падающих': 'падать', 'падающую': 'падать', 'подошла': 'подойти',
  'поедем': 'поехать', 'поедет': 'поехать', 'позже': 'поздний', 'полок': 'полка', 'полотенца': 'полотенце', 'полуночи': 'полночь',
  'полутора': 'полтора', 'пользуется': 'пользоваться', 'порядке': 'порядок', 'похорон': 'похороны', 'прекрасно': 'прекрасный', 'пришло': 'прийти',
  'расскажу': 'рассказать', 'растений': 'растение', 'решении': 'решение', 'родителями': 'родители', 'ручью': 'ручей', 'ручья': 'ручей',
  'садилось': 'садиться', 'сапогах': 'сапоги', 'светило': 'светить', 'семисот': 'семьсот', 'случалось': 'случаться', 'солью': 'соль',
  'специально': 'специальный', 'спортивном': 'спортивный', 'стучит': 'стучать', 'терпеливо': 'терпеливый', 'тонет': 'тонуть', 'тремя': 'три',
  'тренируется': 'тренироваться', 'убытки': 'убыток', 'ужасно': 'ужасный', 'упала': 'упасть', 'французском': 'французский', 'хватало': 'хватать',
  'частью': 'часть', 'чашек': 'чашка'
});
// Formen aus den A1/A2-Texten (Gesamtprüfung 27.11.), die readKarte sonst nicht findet
Object.assign(READ_FORMEN, {
  'восьми': 'восемь', 'встречаемся': 'встречаться', 'гостиницей': 'гостиница', 'дворца': 'дворец', 'детском': 'детский',
  'долгой': 'долгий', 'женат': 'женатый', 'закрыто': 'закрыть', 'занимаемся': 'заниматься', 'лучшая': 'хороший',
  'немецком': 'немецкий', 'никого': 'никто', 'общежитии': 'общежитие', 'овощей': 'овощи', 'открыт': 'открыть',
  'открыта': 'открыть', 'подарке': 'подарок', 'подарки': 'подарок', 'приедет': 'приехать', 'принёс': 'принести',
  'принес': 'принести', 'прошла': 'пройти', 'русской': 'русский', 'русском': 'русский', 'свидания': 'до свидания',
  'сможет': 'смочь', 'сообщении': 'сообщение', 'учишься': 'учиться', 'вряд': 'вряд ли'
});
// Namen, die wie eine Wortform aussehen (Лена ≠ лён)
const READ_NAMEN = new Set(['лена', 'лены', 'лене', 'леной', 'лену']);
// Karte zu einer Wortform im Text (oder null)
function readKarte(f) {
  const ix = readingWortIndex(); let n = readNorm(f).replace(/^-+|-+$/g, '');
  if (!n || READ_NAMEN.has(n)) return null;
  if (typeof SB_PREP_FORM !== 'undefined' && SB_PREP_FORM[n] && !ix.karte.has(n)) n = SB_PREP_FORM[n];
  if (ix.karte.has(n)) return ix.karte.get(n);
  if (READ_FORMEN[n]) { const w = ix.finde(READ_FORMEN[n]); if (w) return w; }
  const l = ix.form.get(n); if (l) { const w = ix.finde(l); if (w) return w; }
  for (const [end, ersatz, min] of READ_ENDUNGEN) {
    if (!n.endsWith(end) || n.length - end.length < min) continue;
    const stamm = n.slice(0, n.length - end.length);
    for (const e of ersatz.split('|')) { const k = stamm + e; if (k !== n && ix.karte.has(k)) return ix.karte.get(k); }
  }
  return null;
}
// alle Karten eines Texts (einmal je Karte, Eigennamen und Wörter ohne Karte fallen heraus)
function readKartenText(t) {
  const seen = new Set(), out = [];
  t.saetze.forEach(s => (s.ru.match(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g) || []).forEach(f => { const w = readKarte(f); if (w && !seen.has(w.ru)) { seen.add(w.ru); out.push(w); } }));
  return out;
}
function readNeueWoerter(t) { return readKartenText(t).filter(w => !everLearned(w)); }
function renderReading() {
  const el = document.getElementById('reading-body'); if (!el) return;
  const t = readState.id ? readingText(readState.id) : null;
  const rv = document.getElementById('reading-view'); if (rv) rv.classList.toggle('rd-liste', !t);
  if (!t) { readState.id = null; readState.vorab = null; el.innerHTML = readingListHtml(); return; }
  if (readState.vorab) { el.innerHTML = readVorabHtml(t); return; }
  el.innerHTML = readingTextHtml(t);
  if (readState.modus === 'hoer' && readState.autoHoer && !readState.offen && !readState.ende) { readState.autoHoer = false; setTimeout(readSpeak, 120); }
}
function readModusSeg() {
  return '<div class="set-seg rd-modus" role="group" aria-label="Übungsart">' + Object.keys(READ_MODI).map(k => {
    const x = READ_MODI[k], aus = k === 'hoer' && !AUDIO_SUPPORTED, n = readingTexteDerArt(k).length;
    return '<button type="button" class="' + (readState.modus === k ? 'on' : '') + '" aria-pressed="' + (readState.modus === k) + '" data-modus="' + k + '"' + (aus ? ' disabled title="Keine Sprachausgabe verfügbar"' : ' title="' + x.lang + '"')
      + ' onclick="setReadModus(\'' + k + '\')"><i class="ti ' + x.icon + '" aria-hidden="true"></i> ' + x.name + ' <small>' + x.lang + ' · ' + n + '</small></button>'; }).join('') + '</div>';
}
function readModusMerken(k) { try { if (k === 'ru') localStorage.removeItem(READING_MODE_KEY); else localStorage.setItem(READING_MODE_KEY, k); } catch (e) {} }
function setReadModus(k) {
  if (!READ_MODI[k] || (k === 'hoer' && !AUDIO_SUPPORTED)) return;
  haltAllAudio(); readState.modus = k; readState.id = null; readModusMerken(k); renderReading();
}
function readMinuten(n) { return '~' + Math.max(1, Math.round(n * READ_SEK_JE_SATZ / 60)) + ' Min.'; }
function readingListHtml() {
  const m = loadReading(), mein = LEVELS.indexOf(myLevel), modus = readState.modus, texte = readingTexteDerArt(modus);
  const stufen = LEVELS.map(l => ({ l, ts: texte.filter(t => t.lvl === l) })).filter(g => g.ts.length);
  const karte = t => { const st = readingStand(t, m), offen = st.n - st.bew;
    const stand = st.d ? '<i class="ti ti-check" aria-hidden="true"></i> gelesen' + (st.d > 1 ? ' (' + st.d + '×)' : '') : st.bew ? st.bew + ' von ' + st.n + ' Sätzen' : 'neu';
    const meta = st.d ? st.n + (st.n === 1 ? ' Satz' : ' Sätze') : (st.bew ? readMinuten(offen) + ' übrig' : st.n + ' Sätze · ' + readMinuten(st.n));
    let neu = 0; try { neu = readNeueWoerter(t).length; } catch (e) {}
    const balken = st.bew ? '<span class="rd-bar" aria-hidden="true"><span class="ok" style="width:' + (st.gew / st.n * 100) + '%"></span><span class="no" style="width:' + ((st.bew - st.gew) / st.n * 100) + '%"></span></span>' : '';
    return '<button type="button" class="rd-card" data-id="' + htmlEsc(t.id) + '" onclick="openText(this.dataset.id)" aria-label="' + htmlEsc(t.titel + ' – ' + (t.de || '') + ', ' + stand.replace(/<[^>]+>/g, '').trim() + ', ' + meta + (neu ? ', ' + neu + (neu === 1 ? ' neues Wort' : ' neue Wörter') : '')) + '">'
      + '<span class="rd-card-t" lang="ru">' + htmlEsc(t.titel) + '</span>'
      + '<span class="rd-card-st' + (st.d ? ' fertig' : '') + '">' + stand + ' · ' + meta + '</span>'
      + '<span class="rd-card-de">' + htmlEsc(t.de || '') + (neu ? ' · <span class="rd-neu" title="Wörter dieses Texts, die du noch nie gelernt hast">' + neu + (neu === 1 ? ' neues Wort' : ' neue Wörter') + '</span>' : '') + '</span>'
      + '<span class="rd-card-z">' + (st.e.z ? 'zuletzt ' + homeRelDay(st.e.z) : '') + '</span>' + balken + '</button>'; };
  // Weiterlesen: angefangener Text der gewählten Übungsart, zuletzt gelesen zuerst
  const angefangen = texte.map(t => ({ t, st: readingStand(t, m) })).filter(x => x.st.bew && x.st.bew < x.st.n && !x.st.d).sort((a, b) => b.st.e.z - a.st.e.z)[0]
    || texte.map(t => ({ t, st: readingStand(t, m) })).filter(x => x.st.bew && x.st.bew < x.st.n).sort((a, b) => b.st.e.z - a.st.e.z)[0];
  const weiter = angefangen ? '<button type="button" class="rd-weiter" data-id="' + htmlEsc(angefangen.t.id) + '" onclick="openText(this.dataset.id)"><i class="ti ti-player-play" aria-hidden="true"></i><span>Weiterlesen<strong lang="ru">' + htmlEsc(angefangen.t.titel) + '</strong></span><small>' + angefangen.st.bew + ' von ' + angefangen.st.n + ' Sätzen · ' + readMinuten(angefangen.st.n - angefangen.st.bew) + ' übrig</small></button>' : '';
  const info = readState.info || !Object.keys(m).length;
  const gelesen = texte.filter(t => readingStand(t, m).d).length;
  return '<div class="grammar-panel open" id="reading-list"><div class="grammar-panel-header"><span class="overlay-title-group"><span class="overlay-title"><i class="ti ti-book"></i> Textverständnis</span>'
    + '<button type="button" class="conj-info-btn rd-info-btn" onclick="readState.info = !readState.info; renderReading()" aria-expanded="' + info + '" aria-controls="rd-intro" title="Was ist das?" aria-label="Erklärung ' + (info ? 'ausblenden' : 'zeigen') + '"><i class="ti ti-info-circle"></i></button></span>'
    + '<span class="rd-prog">' + (texte.length ? gelesen + ' von ' + texte.length + ' ' + (modus === 'hoer' ? 'gehört' : modus === 'de' ? 'übersetzt' : 'gelesen') : '') + '</span></div><div class="overlay-body">'
    + (info ? '<p class="rd-intro" id="rd-intro">Kurze Texte, nach Sprachniveau geordnet. <strong>Lesen:</strong> du übersetzt Satz für Satz ins Deutsche, <strong>Übersetzen:</strong> vom Deutschen ins Russische, <strong>Hören:</strong> du hörst den Satz, ohne ihn zu sehen. Jede Übungsart hat eigene Texte. Danach vergleichst du mit der Lösung und bewertest dich selbst. Wörter im aktuellen Satz kannst du antippen.</p>' : '')
    + readModusSeg()
    + (modus === 'hoer' ? '<label class="rd-vorab-schalter"><input type="checkbox"' + (readVorabAn() ? ' checked' : '') + ' onchange="setReadVorab(this.checked)"> Hörtexte zuerst einmal ganz anhören</label>' : '')
    + weiter
    + (stufen.length ? '<div class="rd-spalten">' + stufen.map(g => { const gl = g.ts.filter(t => readingStand(t, m).d).length;
        return '<section class="rd-gruppe"><h3 class="rd-stufe" data-lv="' + g.l + '">' + lvlBadge(g.l) + '<small>' + gl + ' von ' + g.ts.length + (g.ts.length === 1 ? ' Text' : ' Texten') + ' gelesen</small>'
        + (mein >= 0 && LEVELS.indexOf(g.l) > mein ? '<span class="rd-ausblick">über deinem Niveau</span>' : '') + '</h3>' + g.ts.map(karte).join('') + '</section>'; }).join('') + '</div>'
      : '<p class="rd-leer">' + (TEXTE.length ? 'Für „' + READ_MODI[modus].name + '“ gibt es noch keine Texte.' : 'Noch keine Texte vorhanden.') + '</p>')
    + '</div></div>';
}
// russischer Satz mit antippbaren Wörtern
function readWoerterHtml(ru) {
  return htmlEsc(ru).replace(/[А-Яа-яЁё]+(?:-[А-Яа-яЁё]+)*/g, f => '<button type="button" class="rd-w' + (readState.wort === f ? ' on' : '') + '" data-w="' + f + '" onclick="readWort(this.dataset.w)">' + f + '</button>');
}
function readUmschrift(ru) { return transcriptionMode === 'off' ? '' : '<div class="rd-tr" aria-label="Umschrift">' + htmlEsc(transcriptionMode === 'letters' ? trLetters(ru) : trSpeech(ru)) + '</div>'; }
function readWort(f) { readState.wort = readState.wort === f ? null : f; renderReading(); }
function readWortHtml() {
  const f = readState.wort; if (!f) return '';
  const w = readKarte(f);
  if (!w) return '<div class="rd-wort" id="rd-wort" aria-live="polite"><b lang="ru">' + htmlEsc(f) + '</b><span>keine Karte im Wortschatz (Eigenname oder Form unbekannt)</span><button type="button" class="rd-wort-x" onclick="readWort(null)" aria-label="Schließen">×</button></div>';
  const gelernt = everLearned(w);
  return '<div class="rd-wort" id="rd-wort" aria-live="polite"><b lang="ru">' + htmlEsc(f) + '</b>' + (readNorm(f) !== readNorm(w.ru) ? '<span class="rd-wort-l" lang="ru">→ ' + htmlEsc(w.ru) + '</span>' : '')
    + '<span>' + htmlEsc((w.de || []).slice(0, 3).join(', ')) + '</span>' + lvlBadge(wordLevel(w)) + '<small>' + (gelernt ? 'schon gelernt' : 'noch nicht gelernt') + '</small>'
    + (AUDIO_SUPPORTED ? '<button type="button" class="tool-btn gt-icon-btn" onclick="speak(' + htmlEsc(JSON.stringify(w.ru)) + ')" aria-label="Wort anhören"><i class="ti ti-volume"></i></button>' : '')
    + '<button type="button" class="rd-wort-x" onclick="readWort(null)" aria-label="Schließen">×</button></div>';
}
function readingTextHtml(t) {
  const st = readingStand(t), rs = readState, s = t.saetze[rs.i] || t.saetze[0], modus = textArt(t);
  const absaetze = []; t.saetze.forEach((x, i) => { if (i === 0 || x.p) absaetze.push([]); absaetze[absaetze.length - 1].push(i); });
  const kl = i => 'rd-s' + (!rs.ende && i === rs.i ? ' cur' : '') + (i in st.e.s ? (st.e.s[i] ? ' ok' : ' no') : '');
  const standTxt = i => i in st.e.s ? (st.e.s[i] ? ', gewusst' : ', nicht gewusst') : '';
  // was im Text oben steht: Lesen russisch, Übersetzen deutsch, Hören nur die schon bewerteten Sätze (Rest verdeckt)
  const verdeckt = i => modus === 'hoer' && !(i in st.e.s) && !rs.ende && !(i === rs.i && rs.offen);
  const zeile = i => modus === 'de' ? t.saetze[i].de : t.saetze[i].ru;
  const text = absaetze.map(a => '<p>' + a.map(i => '<button type="button" class="' + kl(i) + (verdeckt(i) ? ' verdeckt' : '') + '" data-i="' + i + '" onclick="readGoto(' + i + ')" aria-label="Satz ' + (i + 1) + standTxt(i) + (!rs.ende && i === rs.i ? ', aktuell' : '') + (verdeckt(i) ? ', verdeckt' : ': ' + htmlEsc(zeile(i))) + '"' + (!rs.ende && i === rs.i ? ' aria-current="true"' : '') + '>' + (verdeckt(i) ? '<span aria-hidden="true">' + '· '.repeat(Math.min(12, Math.max(3, Math.round(t.saetze[i].ru.length / 6)))).trim() + '</span>' : htmlEsc(zeile(i))) + '</button>').join(' ') + '</p>').join('');
  const laut = (fn, titel) => AUDIO_SUPPORTED ? '<button type="button" class="tool-btn gt-icon-btn" onclick="' + fn + '" title="' + titel + '" aria-label="' + titel + '"><i class="ti ti-volume"></i></button>' : '';
  let box;
  if (rs.ende) {
    const falsch = t.saetze.map((x, i) => i).filter(i => st.e.s[i] === 0);
    box = '<div class="rd-ende"><h3>Text ' + (modus === 'hoer' ? 'gehört' : modus === 'de' ? 'übersetzt' : 'gelesen') + '</h3><div>' + st.gew + ' von ' + st.n + (st.n === 1 ? ' Satz' : ' Sätzen') + ' gewusst</div>'
      + (falsch.length ? '<ul class="rd-fehler">' + falsch.map(i => '<li><span lang="ru">' + htmlEsc(t.saetze[i].ru) + '</span><span>' + htmlEsc(t.saetze[i].de) + '</span></li>').join('') + '</ul>' : '')
      + '<div class="gt-end-actions">' + (falsch.length ? '<button type="button" class="tool-btn" onclick="readWiederholen()"><i class="ti ti-repeat"></i> Nicht gewusste wiederholen</button>' : '')
      + '<button type="button" class="tool-btn" onclick="readNeu()"><i class="ti ti-refresh"></i> Nochmal von vorn</button><button type="button" class="tool-btn" onclick="closeText()">← Alle Texte</button></div></div>';
  } else {
    const eigene = rs.eigene[rs.i] || '';
    const frage = modus === 'de'
      ? '<div class="rd-cur rd-cur-de" lang="de"><span>' + htmlEsc(s.de) + '</span></div>'
      : modus === 'hoer'
        ? '<div class="rd-cur rd-cur-hoer"><button type="button" class="tool-btn rd-hoer-btn" onclick="readSpeak()" aria-label="Satz anhören"><i class="ti ti-volume" aria-hidden="true"></i> Satz anhören <kbd aria-hidden="true" class="gt-kbd">4</kbd></button>'
          + '<button type="button" class="tool-btn" onclick="readSpeak(true)" title="Langsamer vorlesen">langsam</button></div>'
        : '<div class="rd-cur"><span lang="ru">' + readWoerterHtml(s.ru) + '</span>' + laut('readSpeak()', 'Satz anhören') + '</div>' + readUmschrift(s.ru);
    const loesungRu = '<div lang="ru" class="rd-loesung-ru">' + readWoerterHtml(s.ru) + laut('readSpeak()', 'Satz anhören') + '</div>' + readUmschrift(s.ru);
    const loesung = modus === 'de'
      ? '<b>Original</b>' + loesungRu
      : modus === 'hoer' ? '<b>Gehört</b>' + loesungRu + '<b>Übersetzung</b><div id="rd-muster">' + htmlEsc(s.de) + '</div>'
      : '<b>Musterübersetzung</b><div id="rd-muster">' + htmlEsc(s.de) + '</div>';
    const ph = modus === 'de' ? 'Deine Übersetzung ins Russische (freiwillig)' : modus === 'hoer' ? 'Was hast du gehört? (freiwillig, Russisch)' : 'Deine Übersetzung (freiwillig)';
    box = frage + '<div class="rd-nr">Satz ' + (rs.i + 1) + ' von ' + st.n + '</div>' + (modus === 'ru' ? readWortHtml() : '')
      + (rs.offen
        ? '<div class="rd-loesung" aria-live="polite">' + (eigene.trim() ? '<b>Deine ' + (modus === 'hoer' ? 'Eingabe' : 'Übersetzung') + '</b><div' + (modus === 'ru' ? '' : ' lang="ru"') + '>' + htmlEsc(eigene) + '</div>' : '') + loesung + '</div>'
          + (modus !== 'ru' ? readWortHtml() : '')
          + '<div class="gt-rate" role="group" aria-label="Selbst bewerten"><span class="gt-rate-q">' + (modus === 'hoer' ? 'Verstanden?' : 'Gewusst?') + '</span>'
          + '<button class="tool-btn gt-rate-yes" type="button" onclick="readRate(true)" aria-keyshortcuts="1"><i class="ti ti-check" aria-hidden="true"></i> Gewusst <kbd aria-hidden="true" class="gt-kbd">1</kbd></button>'
          + '<button class="tool-btn gt-rate-no" type="button" onclick="readRate(false)" aria-keyshortcuts="2"><i class="ti ti-x" aria-hidden="true"></i> Nicht gewusst <kbd aria-hidden="true" class="gt-kbd">2</kbd></button></div>'
        : '<textarea id="rd-input" rows="2" lang="' + (modus === 'ru' ? 'de' : 'ru') + '" placeholder="' + ph + '" aria-label="' + ph + '" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" oninput="readState.eigene[readState.i] = this.value">' + htmlEsc(eigene) + '</textarea>'
          + '<div class="rd-actions"><button type="button" class="tool-btn gt-primary" id="rd-show" onclick="readZeigen()"><i class="ti ti-eye"></i> ' + (modus === 'ru' ? 'Übersetzung' : 'Lösung') + ' zeigen <kbd aria-hidden="true" class="gt-kbd">⏎</kbd></button>'
          + '<button type="button" class="tool-btn" onclick="readWeiter()">Überspringen <i class="ti ti-arrow-right"></i></button></div>');
  }
  const ganzName = modus === 'de' ? 'Ganzes Original' : 'Ganze Übersetzung';
  const ganzText = i => modus === 'de' ? t.saetze[i].ru : t.saetze[i].de;
  let neu = []; try { neu = readNeueWoerter(t); } catch (e) {}
  return '<div class="grammar-panel open" id="reading-text"><div class="grammar-panel-header"><span class="overlay-title-group"><button type="button" class="tool-btn rd-back" onclick="closeText()" title="Zurück zur Liste der Texte">← Texte</button>'
    + '<span class="overlay-title"><span lang="ru">' + htmlEsc(t.titel) + '</span> ' + lvlBadge(t.lvl) + '</span></span><span class="rd-prog" id="rd-prog">' + st.bew + ' von ' + st.n + ' Sätzen</span></div>'
    + '<div class="overlay-body"><div class="rd-art"><i class="ti ' + READ_MODI[modus].icon + '" aria-hidden="true"></i> ' + READ_MODI[modus].name + ' · ' + READ_MODI[modus].lang + '</div>'
    + '<div class="rd-text" lang="' + (modus === 'de' ? 'de' : 'ru') + '"' + (modus === 'de' ? ' data-de="1"' : '') + '>' + text + '</div><div class="rd-box">' + box + '</div>'
    + '<div class="rd-tools">' + (AUDIO_SUPPORTED ? '<button type="button" class="tool-btn" onclick="readSpeakAll()"><i class="ti ti-volume"></i> Ganzen Text anhören</button>' : '')
    + '<button type="button" class="tool-btn" id="rd-ganz-btn" aria-pressed="' + (rs.ganz ? 'true' : 'false') + '" onclick="toggleReadGanz()"><i class="ti ti-language"></i> ' + ganzName + ' ' + (rs.ganz ? 'ausblenden' : 'zeigen') + '</button>'
    + '<button type="button" class="tool-btn" id="rd-woerter-btn" onclick="readWoerterUeben()" title="Die Karten dieses Texts als Runde in den Vokabeln"><i class="ti ti-cards"></i> Wörter dieses Texts üben' + (neu.length ? ' <small>' + neu.length + ' neu</small>' : '') + '</button></div>'
    + (rs.ganz ? '<div class="rd-ganz" id="rd-ganz"' + (modus === 'de' ? ' lang="ru"' : '') + '>' + absaetze.map(a => '<p>' + a.map(i => htmlEsc(ganzText(i))).join(' ') + '</p>').join('') + '</div>' : '')
    + '</div></div>';
}
function readFokus() { const f = document.getElementById('rd-input'); if (f && window.matchMedia('(hover: hover)').matches) { try { f.focus({ preventScroll: true }); } catch (e) {} } }
function openText(id) {
  const t = readingText(id); if (!t || !t.saetze.length) return;
  haltAllAudio();
  const st = readingStand(t), offen = t.saetze.findIndex((_, i) => !(i in st.e.s));
  if (textArt(t) === 'hoer' && !AUDIO_SUPPORTED) return;
  if (readState.modus !== textArt(t)) { readState.modus = textArt(t); readModusMerken(readState.modus); }
  Object.assign(readState, { id, i: offen >= 0 ? offen : 0, offen: false, ende: false, ganz: false, eigene: {}, wort: null, autoHoer: true });
  readState.vorab = null; if (!st.bew) readVorabStart(t);
  const m = loadReading(); m[id] = Object.assign({ s: {}, d: 0 }, m[id], { z: Date.now() }); saveReading(m);
  renderReading(); readFokus();
}
function closeText() { haltAllAudio(); readState.id = null; readState.wort = null; renderReading(); }
function readGoto(i) {
  const t = readingText(readState.id); if (!t || !t.saetze[i]) return;
  haltAllAudio();
  Object.assign(readState, { i, offen: false, ende: false, wort: null, autoHoer: true }); renderReading(); readFokus();
}
function readZeigen() { if (!readingText(readState.id) || readState.ende || readState.offen) return; readState.offen = true; renderReading(); }
// nächster noch nicht bewerteter Satz (ab dem aktuellen, dann von vorn); keiner mehr: Abschluss
function readWeiter() {
  const t = readingText(readState.id); if (!t) return;
  const st = readingStand(t), n = t.saetze.length;
  for (let k = 1; k <= n; k++) { const j = (readState.i + k) % n; if (!(j in st.e.s)) { if (j === readState.i) break; return readGoto(j); } }
  if (st.bew < n) return readGoto(readState.i);
  Object.assign(readState, { offen: false, ende: true, wort: null }); renderReading();
}
function readRate(ok) {
  const t = readingText(readState.id); if (!t || !readState.offen) return;
  const m = loadReading(), k = t.id, e = m[k] = Object.assign({ s: {}, d: 0 }, m[k]);
  const vorher = t.saetze.every((_, i) => i in e.s);
  e.s[readState.i] = ok ? 1 : 0; e.z = Date.now();
  if (!vorher && t.saetze.every((_, i) => i in e.s)) { if (e.w) delete e.w; else e.d = (e.d || 0) + 1; }
  saveReading(m);
  try { dayNote(ok); } catch (err) {}   // zählt zum Tagesziel und zu „Tage in Folge“ (15.11.)
  readWeiter();
}
function readNeu() {
  const t = readingText(readState.id); if (!t) return;
  const m = loadReading(), k = t.id; m[k] = Object.assign({ d: 0 }, m[k], { s: {}, z: Date.now() }); delete m[k].w; saveReading(m);
  Object.assign(readState, { i: 0, offen: false, ende: false, eigene: {}, wort: null, autoHoer: true }); readVorabStart(t); renderReading(); readFokus();
}
function readWiederholen() {
  const t = readingText(readState.id); if (!t) return;
  const m = loadReading(), e = m[t.id]; if (!e) return;
  Object.keys(e.s).forEach(k => { if (!e.s[k]) delete e.s[k]; }); e.z = Date.now(); e.w = 1; saveReading(m);
  const i = t.saetze.findIndex((_, k) => !(k in e.s));
  Object.assign(readState, { i: i >= 0 ? i : 0, offen: false, ende: false, eigene: {}, wort: null, autoHoer: true }); renderReading(); readFokus();
}
function toggleReadGanz() { readState.ganz = !readState.ganz; renderReading(); }
function readSpeak(langsam) {
  const t = readingText(readState.id), s = t && t.saetze[readState.i]; if (!s) return;
  const rate = langsam === true ? Math.max(0.5, speakRate * 0.7) : undefined;
  if (s.sp && typeof hoerKette === 'function') hoerKette(satzTeile(s).map(x => ({ t: x.t, v2: x.v2, pause: 150 })), { rate });   // Dialog: zweite Stimme (29.11.)
  else speak(s.ru, rate);
}
function readSpeakAll() {
  const t = readingText(readState.id); if (!t) return;
  if (hatDialog(t) && typeof hoerKette === 'function') hoerKette(textKette(t));   // nur Texte mit Dialog werden in Stücken gelesen
  else speak(t.saetze.map(x => x.ru).join(' '));
}
// ── Hörtexte zuerst einmal ganz anhören (29.11.) ──
// Beim Öffnen eines noch nicht begonnenen Hörtexts (und bei „Nochmal von vorn“) läuft der Text erst am Stück,
// ohne Anzeige; danach Satz für Satz wie bisher. Abschaltbar (Speicher vokabeltrainer-texte-vorab, '0' = aus).
const READ_VORAB_KEY = 'vokabeltrainer-texte-vorab';
function readVorabAn() { try { return localStorage.getItem(READ_VORAB_KEY) !== '0'; } catch (e) { return true; } }
function setReadVorab(an) { try { localStorage.setItem(READ_VORAB_KEY, an ? '1' : '0'); } catch (e) {} renderReading(); }
function readVorabStart(t) { readState.vorab = textArt(t) === 'hoer' && readVorabAn() && AUDIO_SUPPORTED ? { i: 0, laeuft: false, pause: false, fertig: false } : null; }
function readVorabHtml(t) {
  const v = readState.vorab, n = t.saetze.length;
  const knopf = v.laeuft
    ? '<button type="button" class="tool-btn tool-btn-primary hq-play" id="rd-vorab-play" onclick="readVorabPlay()"><i class="ti ' + (v.pause ? 'ti-player-play' : 'ti-player-pause') + '"></i><span>' + (v.pause ? 'Weiter' : 'Pause') + '</span></button>'
    : '<button type="button" class="tool-btn tool-btn-primary hq-play" id="rd-vorab-play" onclick="readVorabPlay()"><i class="ti ti-player-play"></i><span>' + (v.fertig ? 'Nochmal anhören' : 'Abspielen') + '</span></button>';
  return '<div class="grammar-panel open" id="reading-text"><div class="grammar-panel-header"><span class="overlay-title-group"><button type="button" class="tool-btn rd-back" onclick="closeText()" title="Zurück zur Liste der Texte">← Texte</button>'
    + '<span class="overlay-title"><span lang="ru">' + htmlEsc(t.titel) + '</span> ' + lvlBadge(t.lvl) + '</span></span><span class="rd-prog">' + n + ' Sätze</span></div>'
    + '<div class="overlay-body"><div class="rd-art"><i class="ti ' + READ_MODI.hoer.icon + '" aria-hidden="true"></i> ' + READ_MODI.hoer.name + ' · ' + READ_MODI.hoer.lang + '</div>'
    + '<div class="rd-vorab"><h3>Einmal ganz anhören</h3><p>Hör dir den Text erst am Stück an, ohne ihn zu sehen – was verstehst du insgesamt? Danach geht es Satz für Satz weiter.</p>'
    + '<div class="hoer-play-row">' + knopf + '</div>'
    + '<div class="hoer-fort" id="rd-vorab-fort"><div id="rd-vorab-n">' + (v.laeuft || v.fertig ? 'Satz ' + Math.min(n, v.i + 1) + ' von ' + n : '') + '</div><div class="hoer-fort-bar" aria-hidden="true"><i class="ok" style="width:' + (v.fertig ? 100 : Math.round(v.i / n * 100)) + '%"></i><i class="nok"></i></div><div class="hoer-fort-n"></div></div>'
    + '<div class="rd-actions"><button type="button" class="tool-btn' + (v.fertig ? ' gt-primary' : '') + '" id="rd-vorab-weiter" onclick="readVorabWeiter()">' + (v.fertig ? 'Jetzt Satz für Satz' : 'Überspringen') + ' <i class="ti ti-arrow-right"></i> <kbd aria-hidden="true" class="gt-kbd">⏎</kbd></button></div>'
    + '<label class="rd-vorab-schalter"><input type="checkbox" checked onchange="setReadVorab(this.checked)"> Hörtexte zuerst ganz anhören</label></div></div></div>';
}
function readVorabPlay() {
  const t = readingText(readState.id), v = readState.vorab; if (!t || !v) return;
  const fokus = () => { const b = document.getElementById('rd-vorab-play'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} } };
  if (v.laeuft) { v.pause = hoerKettePause(); renderReading(); fokus(); return; }
  Object.assign(v, { laeuft: true, pause: false, fertig: false, i: 0 });
  hoerKette(textKette(t), {
    onTeil: it => { if (readState.vorab !== v) return; v.i = it.satz; const el = document.getElementById('rd-vorab-n'), n = t.saetze.length; if (el) el.textContent = 'Satz ' + (it.satz + 1) + ' von ' + n; const b = document.querySelector('#rd-vorab-fort .ok'); if (b) b.style.width = Math.round(it.satz / n * 100) + '%'; },
    onEnde: () => { if (readState.vorab !== v) return; Object.assign(v, { laeuft: false, pause: false, fertig: true }); renderReading(); const w = document.getElementById('rd-vorab-weiter'); if (w) w.focus(); },
    onAbbruch: () => { if (readState.vorab !== v) return; Object.assign(v, { laeuft: false, pause: false }); renderReading(); }
  });
  renderReading(); fokus();
}
function readVorabWeiter() { haltAllAudio(); readState.vorab = null; readState.autoHoer = true; renderReading(); readFokus(); }
// Wörter dieses Texts als eigene Runde in den Vokabeln (wie „Fällige“ und „Oft falsch“)
let textPoolTitel = '';
function readWoerterUeben(id) {
  const t = readingText(id || readState.id); if (!t) return;
  const list = readKartenText(t); if (!list.length) return;
  haltAllAudio();
  homePool = list; textPoolTitel = t.titel;
  setAppView('vocab');
  activeMain = 'textw'; activeSub = null;
  closeMobileSidebar(); updateMobileSidebarLabel('Wörter aus „' + t.titel + '“');
  buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}
// nicht gewusste Sätze, die seit ein paar Tagen liegen (Startseite)
function readingFaellig(now) {
  now = now || Date.now(); const m = loadReading(), out = [];
  Object.keys(m).forEach(k => { const t = readingText(k), e = m[k]; if (!t || !e.z || now - e.z < READ_WIEDERHOLEN_TAGE * 864e5) return;
    const n = Object.keys(e.s).filter(i => e.s[i] === 0 && t.saetze[i]).length; if (n) out.push({ t, k, n, modus: textArt(t), z: e.z }); });
  return out.sort((a, b) => b.n - a.n || a.z - b.z);
}
function homeReadingDue() {
  const x = readingFaellig()[0]; if (!x) return;
  if (x.modus === 'hoer' && !AUDIO_SUPPORTED) return;
  setAppView('reading'); openText(x.t.id); readWiederholen();
}
// Tasten: ⏎ zeigt die Lösung (im Feld: Umschalt+⏎ = neue Zeile), danach 1 = gewusst, 2 = nicht gewusst; 4 liest den Satz;
// in der Liste ↑/↓ von Text zu Text
function keyReading(e) {
  if (appView !== 'reading' || document.querySelector('.overlay.open') || e.ctrlKey || e.metaKey || e.altKey) return false;
  const el = e.target, tag = ((el && el.tagName) || '').toLowerCase(), imFeld = tag === 'textarea' || tag === 'input' || tag === 'select';
  if (!readState.id) {
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && !imFeld) {
      const ks = [...document.querySelectorAll('#reading-list .rd-weiter, #reading-list .rd-card')]; if (!ks.length) return false;
      const i = ks.indexOf(document.activeElement), j = i < 0 ? 0 : Math.max(0, Math.min(ks.length - 1, i + (e.key === 'ArrowDown' ? 1 : -1)));
      e.preventDefault(); ks[j].focus(); return true;
    }
    return false;
  }
  if (readState.vorab) {   // „Einmal ganz anhören“: Enter weiter, 4 / Leertaste abspielen bzw. Pause
    if (imFeld) return false;
    if (e.key === 'Enter' && !(el && el.closest && el.closest('button'))) { e.preventDefault(); if (!e.repeat) readVorabWeiter(); return true; }
    if ((e.key === '4' || e.key === ' ') && !(el && el.closest && el.closest('button'))) { e.preventDefault(); if (!e.repeat) readVorabPlay(); return true; }
    return false;
  }
  if (readState.ende) return false;
  if (e.key === 'Enter' && !e.shiftKey && !readState.offen && (tag === 'textarea' || tag === 'body' || !el || !el.closest || !el.closest('button, a'))) { e.preventDefault(); if (!e.repeat) readZeigen(); return true; }
  if (imFeld) return false;
  if (readState.offen && (e.key === '1' || e.key === '2')) { e.preventDefault(); if (!e.repeat) readRate(e.key === '1'); return true; }
  if (!readState.offen && e.key === '3') { e.preventDefault(); if (!e.repeat) readZeigen(); return true; }
  if (e.key === '4' && AUDIO_SUPPORTED) { e.preventDefault(); if (!e.repeat) readSpeak(); return true; }
  return false;
}


function showListeningPanel(name) {
  haltAllAudio();
  appView = 'listening';
  applyViewVisibility('listening');
  document.getElementById('listening-hoertrainer').classList.toggle('open', name === 'hoertrainer');
  document.getElementById('overlay-dictation').classList.toggle('open', name === 'dictation');
  document.getElementById('listening-hearquiz').classList.toggle('open', name === 'hearquiz');
  document.getElementById('lchip-hoertrainer').classList.toggle('active', name === 'hoertrainer');
  document.getElementById('lchip-dictation').classList.toggle('active', name === 'dictation');
  document.getElementById('lchip-hearquiz').classList.toggle('active', name === 'hearquiz');
  ['zahlen', 'laute'].forEach(n => {   // 29.11.: Zahlen hören, Laute unterscheiden
    document.getElementById('listening-' + n).classList.toggle('open', name === n);
    document.getElementById('lchip-' + n).classList.toggle('active', name === n);
  });
  try { localStorage.setItem(LISTENING_PANEL_KEY, name); } catch (e) {}
  if (name === 'hoertrainer') openHoertrainer();
  else if (name === 'hearquiz') openHearquiz();
  else if (name === 'zahlen') openZahlen();
  else if (name === 'laute') openLaute();
  else openDictation();
}

function showGrammarPanel(name) {
  setAppViewSilent('grammar');
  GRAMMAR_PANELS.forEach(p => {
    const el = document.getElementById('overlay-' + p);
    if (el) el.classList.toggle('open', p === name);
    const chip = document.getElementById('gchip-' + p);
    if (chip) chip.classList.toggle('active', p === name);
  });
  try { localStorage.setItem(GRAMMAR_PANEL_KEY, name); } catch (e) {}
  showGrammarCategory(GRAMMAR_TOOL_CAT[name], name);
  closeGtMore();
  syncGtToggles();
  const offen = document.getElementById('overlay-' + name);
  restoreGtInfo(offen);
  setTimeout(() => updateGtSettingsSummary(offen), 0);
  updateGrammarTileProgress();
}

// Antwortfelder (13.11.): Rechtschreibprüfung, Autokorrektur und automatische Großschreibung aus –
// sonst „verbessert“ die Handy-Tastatur russische Antworten und der Browser unterkringelt sie
document.addEventListener('focusin', e => {
  const t = e.target;
  if (!t || t.tagName !== 'INPUT' || !(t.classList.contains('conj-input') || t.id === 'answer-input') || t.hasAttribute('spellcheck')) return;
  t.setAttribute('spellcheck', 'false'); t.setAttribute('autocapitalize', 'off'); t.setAttribute('autocorrect', 'off');
});

// ── Einheitliches Gerüst: Helfer für Einstellungen, ⋯-Menü, Infotext, Tasten ──
// Hilfe-Schalter: Zustand zeigt die gedrückte Optik, die Beschriftung bleibt „Hilfe“
function setGtToggle(btn, on) {
  if (!btn) return;
  btn.classList.toggle('gt-on', !!on);
  btn.setAttribute('aria-pressed', on ? 'true' : 'false');
  const i = btn.querySelector('i');
  if (i) i.className = 'ti ' + (on ? 'ti-eye' : 'ti-eye-off');
}
// alle Hilfe-Schalter an den gespeicherten Zustand angleichen (auch nach dem Neuladen)
function syncGtToggles() {
  const st = {
    'noun-hint-toggle': () => nounState.hintVisible, 'case-hint-toggle': () => caseState.hintVisible,
    'cf-hint-toggle': () => caseFormState.hintVisible, 'ca-hint-toggle': () => caseAdjState.hintVisible,
    'pronform-hint-toggle': () => pronFormState.hintVisible, 'motion-hint-toggle': () => motionState.hintVisible, 'ni-hint-toggle': () => niState.hintVisible, 'datum-hint-toggle': () => duState.hintVisible, 'sb-art-toggle': () => wgState.sbArtZeigen !== false, 'transform-hint-toggle': () => transformState.hintVisible,
    'wg-hint-toggle': () => wgState.hintVisible, 'adjform-hint-toggle': () => adjFormState.hintVisible, 'rektion-hint-toggle': () => rektionState.hintVisible,
    'rektion-anders-toggle': () => rektionState.nurAnders, 'rektion-fest-toggle': () => rektionState.mitFest, 'rektion-pron-toggle': () => rektionState.pron,
  };
  Object.keys(st).forEach(id => { const b = document.getElementById(id); if (b) setGtToggle(b, st[id]()); });
}
// Fall-Knopfgruppe (Alle/Nom/…) markieren; v darf eine Liste „Dat,Instr“ sein
function markCaseSwitcher(el, v) {
  if (!el) return;
  el.querySelectorAll('[data-v]').forEach(b => b.classList.toggle('active', b.dataset.v === v || (v !== 'all' && b.dataset.v !== 'all' && String(v).split(',').includes(b.dataset.v))));
}
// Mehrfachauswahl wie in Kasus bilden (19.11.): Klick wählt einen Bereich dazu oder ab, „Alle“ setzt zurück;
// ist nichts mehr gewählt, gilt wieder „Alle“. Gespeichert als 'all' oder „a,b“ (Reihenfolge wie die Knöpfe).
function mfListe(cur) { return !cur || cur === 'all' ? [] : String(cur).split(','); }
function mfHat(cur, v) { return mfListe(cur).includes(v); }
function mfKlick(cur, v, reihenfolge) {
  if (v === 'all') return 'all';
  const set = mfListe(cur), neu = set.includes(v) ? set.filter(x => x !== v) : set.concat(v);
  const geordnet = reihenfolge.filter(x => neu.includes(x));
  return geordnet.length ? geordnet.join(',') : 'all';
}
function mfKnoepfe(ids, cur) {   // ids: Wert → Element-Id
  Object.entries(ids).forEach(([v, id]) => { const b = document.getElementById(id); if (b) b.classList.toggle('active', v === 'all' ? cur === 'all' : mfHat(cur, v)); });
}
// Einstellungen: auf schmalen Schirmen zugeklappt, mit Zusammenfassung im Kopf
function toggleGtSettings(btn) {
  const box = btn.closest('.gt-settings');
  const open = !box.classList.contains('open');
  box.classList.toggle('open', open);
  btn.setAttribute('aria-expanded', open ? 'true' : 'false');
}
// Kurzfassung der zugeklappten Leiste (13.11.): nur, was vom Standard abweicht – sonst „Standard“.
// Der Standard steht im Seitenquelltext: data-std am voreingestellten Knopf bzw. am eingeschalteten Schalter.
function updateGtSettingsSummary(root) {
  (root || document).querySelectorAll('.gt-settings').forEach(box => {
    const parts = [];
    box.querySelectorAll('.gt-settings-body .tense-switcher').forEach(sw => {
      if (sw.offsetParent === null && sw.style.display === 'none') return;
      if (sw.dataset.sumtext !== undefined) { if (sw.dataset.sumtext) parts.push(sw.dataset.sumtext); return; }
      if (sw.dataset.sumskip) return;
      const aktiv = [...sw.querySelectorAll('.mode-btn.active')];
      const txt = aktiv.map(a => a.dataset.sum || a.textContent.trim()).join('+');
      if (aktiv.length && !(aktiv.length === 1 && aktiv[0].dataset.std)) parts.push(txt);
    });
    box.querySelectorAll('.gt-settings-body .gt-toggle').forEach(t => {
      if (t.style.display === 'none') return;
      const an = t.getAttribute('aria-pressed') === 'true';
      if (an === !!t.dataset.std) return;
      const name = t.dataset.sum || (t.querySelector('span') || t).textContent.trim();
      parts.push(an ? name : name + ' aus');
    });
    const sum = box.querySelector('.gt-settings-sum');
    if (sum) sum.textContent = parts.length ? parts.join(' · ') : 'Standard';
    // Weitere Einstellungen (3.12.): eingeklappt stehen in der Kopfzeile alle aktuellen Werte
    box.querySelectorAll('.gt-weitere').forEach(w => {
      const werte = [];
      w.querySelectorAll('.tense-switcher').forEach(sw => {
        const label = (sw.closest('.gt-field') || {}).querySelector ? sw.closest('.gt-field').querySelector('.gt-field-label') : null;
        const aktiv = [...sw.querySelectorAll('.mode-btn.active')].map(a => a.textContent.trim()).join('+');
        if (aktiv) werte.push(label && label.textContent.trim() === 'Hinweis' ? 'Hinweis: ' + aktiv.toLowerCase() : aktiv);
      });
      w.querySelectorAll('.gt-toggle').forEach(t => {
        const name = (t.querySelector('span') || t).textContent.trim();
        werte.push(name + (t.getAttribute('aria-pressed') === 'true' ? ' an' : ' aus'));
      });
      const ws = w.querySelector('.gt-weitere-sum');
      if (ws) ws.textContent = w.open ? '' : werte.join(' · ');
    });
  });
}
// ⋯-Menü in der Kopfzeile; Einträge mit data-view nur, wenn diese Ansicht sichtbar ist
// Lautsprecher direkt neben dem Wort (12.11.): ein Knopf im Hauptwort der Aufgabe, der den Lautsprecher der
// Werkzeugleiste auslöst (der bleibt als Quelle, wird nur versteckt). Ein Beobachter setzt ihn nach jedem Neuaufbau neu.
function gtInlineSpeak(task) {
  const q = task.firstElementChild, src = task.querySelector(':scope > .gt-task-tools button[onclick*="speak"]');
  if (!q || !src) return;
  const ziel = q.querySelector(':scope > .case-satz, :scope > .case-sentence, :scope > .tf-from, :scope > .case-prep, :scope > b');
  let btn = q.querySelector('.gt-speak-inline');
  if (!ziel) { if (btn) btn.remove(); task.classList.remove('has-inline-speak'); return; }
  if (!btn || btn.parentNode !== ziel) {
    if (btn) btn.remove();
    btn = document.createElement('button');
    btn.type = 'button'; btn.className = 'gt-speak-inline';
    btn.setAttribute('aria-label', src.getAttribute('aria-label') || 'Anhören');
    btn.innerHTML = '<i class="ti ti-volume" aria-hidden="true"></i>';
    btn.addEventListener('click', e => { e.stopPropagation(); src.click(); });
    ziel.appendChild(btn);
  }
  // nur bei Änderung setzen – sonst meldet der Beobachter seine eigenen Schreibzugriffe endlos
  if (btn.disabled !== src.disabled) btn.disabled = src.disabled;
  const ti = src.title || 'Anhören'; if (btn.title !== ti) btn.title = ti;
  if (!task.classList.contains('has-inline-speak')) task.classList.add('has-inline-speak');
}
// ein Beobachter für die ganze Grammatik-Ansicht (auch für Aufgaben, die erst später gebaut werden: Wortgruppen/Satzbau)
(function gtInlineSpeakInit() {
  const root = document.getElementById('grammar-view'); if (!root) return;
  root.querySelectorAll('.gt-task').forEach(gtInlineSpeak);
  new MutationObserver(list => {
    const tasks = new Set();
    list.forEach(m => {
      const el = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!el) return;
      const t = el.closest('.gt-task'); if (t) tasks.add(t);
      if (m.type === 'childList') el.querySelectorAll('.gt-task').forEach(x => tasks.add(x));
    });
    tasks.forEach(gtInlineSpeak);
  }).observe(root, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled', 'title'] });
})();
// Kopf der Grammatik-Werkzeuge (10.11.): Fortschritt und ⋯ bleiben zusammen rechts – bricht der Kopf
// am Handy um, rutschte das ⋯ sonst allein nach links und sein Menü aus dem Bild
function gtHeadRight() {
  document.querySelectorAll('.grammar-panel-header').forEach(h => {
    const pr = h.querySelector(':scope > .grammar-panel-progress'), m = h.querySelector(':scope > .gt-more');
    const da = h.querySelector(':scope > .gt-head-right');
    if (da) { if (m) da.append(m); return; }   // nachträglich angelegtes ⋯-Menü (13.11.)
    if (!pr || !m) return;
    const w = document.createElement('span'); w.className = 'gt-head-right';
    pr.before(w); w.append(pr, ...[...h.querySelectorAll(':scope > .gt-muster')], m);
  });
}
gtHeadRight();
function toggleGtMore(btn) {
  const box = btn.closest('.gt-more');
  const open = !box.classList.contains('open');
  closeGtMore();
  if (!open) return;
  box.querySelectorAll('.gt-more-item[data-view]').forEach(it => {
    const v = document.getElementById(it.dataset.view);
    it.style.display = v && v.style.display !== 'none' ? '' : 'none';
  });
  box.querySelectorAll('.gt-more-item.grammar-note-toggle').forEach(it => setGtToggle(it, grammarNotesVisible));
  box.classList.add('open');
  btn.setAttribute('aria-expanded', 'true');
  const first = [...box.querySelectorAll('.gt-more-item')].find(it => it.style.display !== 'none');
  if (first) first.focus();
}
function closeGtMore() {
  document.querySelectorAll('.gt-more.open').forEach(b => {
    b.classList.remove('open');
    const btn = b.querySelector('.gt-more-btn');
    if (btn) btn.setAttribute('aria-expanded', 'false');
    // Fokus lag im Menü: zurück auf den ⋯-Knopf (sonst landet er im Nichts, auch nach einem Dialog)
    if (btn && b.querySelector('.gt-more-menu').contains(document.activeElement)) btn.focus({ preventScroll: true });
  });
}
document.addEventListener('click', e => { if (!e.target.closest('.gt-more')) closeGtMore(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeGtMore(); });
// im offenen ⋯-Menü: Pfeiltasten, Pos1 und Ende wandern durch die Einträge
document.addEventListener('keydown', e => {
  const menu = e.target.closest && e.target.closest('.gt-more.open');
  if (!menu || !['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(e.key)) return;
  const items = [...menu.querySelectorAll('.gt-more-item')].filter(it => it.style.display !== 'none');
  if (!items.length) return;
  e.preventDefault();
  const i = items.indexOf(document.activeElement);
  let n = e.key === 'Home' ? 0 : e.key === 'End' ? items.length - 1
    : e.key === 'ArrowDown' ? (i + 1) % items.length : (i - 1 + items.length) % items.length;
  items[n].focus();
});
// Infotext: Zustand je Werkzeug merken; × schließt über den ⓘ-Knopf (dessen Logik bleibt)
const GT_INFO_KEY = 'vokabeltrainer-grammar-info-open';
const GRAMMAR_CAT_LAST_KEY = 'vokabeltrainer-grammar-cat-last';
// frühere Schlüsselnamen (ru_…) einmalig übernehmen
(function migrateGtKeys() {
  try {
    [['ru_grammar_info_open_v1', GT_INFO_KEY], ['ru_grammar_cat_last_v1', GRAMMAR_CAT_LAST_KEY]].forEach(([alt, neu]) => {
      const v = localStorage.getItem(alt);
      if (v !== null) { if (localStorage.getItem(neu) === null) localStorage.setItem(neu, v); localStorage.removeItem(alt); }
    });
  } catch (e) {}
})();
function gtInfoState() { try { return JSON.parse(localStorage.getItem(GT_INFO_KEY)) || {}; } catch (e) { return {}; } }
function gtCloseInfo(btn) {
  const panel = btn.closest('.grammar-panel');
  const ib = panel && panel.querySelector('.conj-info-btn');
  if (ib) ib.click();
}
document.addEventListener('click', e => {
  const ib = e.target.closest('.grammar-panel .conj-info-btn');
  if (!ib) return;
  setTimeout(() => {
    const panel = ib.closest('.grammar-panel');
    const ip = panel.querySelector('.conj-info-panel');
    if (!ip) return;
    const st = gtInfoState();
    st[panel.id] = ip.style.display !== 'none';
    try { localStorage.setItem(GT_INFO_KEY, JSON.stringify(st)); } catch (err) {}
  }, 0);
});
function restoreGtInfo(panel) {
  if (!panel) return;
  const ip = panel.querySelector('.conj-info-panel');
  const ib = panel.querySelector('.conj-info-btn');
  if (!ip || !ib) return;
  const soll = !!gtInfoState()[panel.id];
  const ist = ip.style.display !== 'none';
  if (soll !== ist) ib.click();
}
// Tabellen: Enter springt ins nächste leere Feld (12.11.); ist keins mehr leer oder wurde schon geprüft, wird geprüft
function gtTableEnter(e, check) {
  if (e.key !== 'Enter') return;
  e.preventDefault();
  const inp = e.target;
  const grid = inp.closest('.conj-grid');
  const all = grid ? [...grid.querySelectorAll('input.conj-input')].filter(i => !i.disabled) : [];
  const geprueft = all.some(i => /\b(correct|wrong|revealed)\b/.test(i.className));
  const k = all.indexOf(inp);
  const leer = k < 0 ? null : all.slice(k + 1).concat(all.slice(0, k)).find(i => !i.value.trim());
  if (!geprueft && leer) { leer.focus(); return; }
  check();
}
// Zusammenfassung der Einstellungen nach jeder Änderung nachziehen
document.addEventListener('click', e => {
  if (e.target.closest('.gt-settings-body')) setTimeout(() => updateGtSettingsSummary(e.target.closest('.grammar-panel')), 0);
});

// Oberkategorien der Grammatik: obere Zeile Bereiche, untere Zeile nur die
// Werkzeuge des gewählten Bereichs (Zuordnung über data-cat an den Knöpfen)
const GRAMMAR_CATS = {
  verb: ['conjugate', 'aspect', 'motion', 'transform', 'rektion'],
  noun: ['noun', 'caseform', 'numnoun', 'gender', 'datum'],
  adj: ['decline', 'caseadj', 'adjform'],
  pron: ['pronoun', 'pronform', 'ni'],
  prep: ['casedrill'],
  syntax: ['wordgroup', 'sentencebuild'],
};
const GRAMMAR_TOOL_CAT = {};
Object.keys(GRAMMAR_CATS).forEach(c => GRAMMAR_CATS[c].forEach(t => { GRAMMAR_TOOL_CAT[t] = c; }));
function loadGrammarCatLast() {
  try { return JSON.parse(localStorage.getItem(GRAMMAR_CAT_LAST_KEY)) || {}; } catch (e) { return {}; }
}
// markiert den Bereich und blendet nur dessen Werkzeug-Knöpfe ein
function showGrammarCategory(cat, tool) {
  if (!cat) return;
  Object.keys(GRAMMAR_CATS).forEach(c => {
    const b = document.getElementById('gcat-' + c);
    if (b) { b.classList.toggle('active', c === cat); b.setAttribute('aria-pressed', c === cat ? 'true' : 'false'); }
  });
  document.querySelectorAll('#grammar-nav .grammar-chip').forEach(b => { b.hidden = b.dataset.cat !== cat; });
  // in der Seitenleiste stehen die Werkzeuge direkt unter ihrem Bereich
  const catKeys = Object.keys(GRAMMAR_CATS);
  catKeys.forEach((c, i) => { const b = document.getElementById('gcat-' + c); if (b) b.style.order = String(i * 2); });
  document.getElementById('grammar-nav').style.order = String(catKeys.indexOf(cat) * 2 + 1);
  const single = GRAMMAR_CATS[cat].length < 2;
  document.getElementById('grammar-nav').classList.toggle('single', single);
  document.getElementById('grammar-cats').classList.toggle('no-tools', single);
  // Handy: Bereiche zuklappen, aktives Werkzeug in der Werkzeugzeile sichtbar scrollen (ohne die Seite zu bewegen)
  document.getElementById('grammar-cats').classList.add('zu');
  const nav = document.getElementById('grammar-nav'), chip = tool && document.getElementById('gchip-' + tool);
  if (chip && nav.scrollWidth > nav.clientWidth) requestAnimationFrame(() => { nav.scrollLeft = Math.max(0, chip.offsetLeft - nav.offsetLeft - (nav.clientWidth - chip.offsetWidth) / 2); });
  if (tool) {
    const last = loadGrammarCatLast();
    last[cat] = tool;
    try { localStorage.setItem(GRAMMAR_CAT_LAST_KEY, JSON.stringify(last)); } catch (e) {}
  }
}
// Klick auf einen Bereich: zuletzt benutztes Werkzeug darin, sonst das erste
// Handy: Bereichsknopf des aktiven Bereichs klappt die übrigen Bereiche auf (12.11.)
function grammarCatClick(cat) {
  const cats = document.getElementById('grammar-cats');
  const aktiv = document.getElementById('gcat-' + cat).classList.contains('active');
  if (cats.classList.contains('zu') && aktiv && matchMedia('(max-width: 600px)').matches) { cats.classList.remove('zu'); return; }
  openGrammarCategory(cat);
}
function openGrammarCategory(cat) {
  const last = loadGrammarCatLast()[cat];
  const tool = GRAMMAR_CATS[cat].includes(last) ? last : GRAMMAR_CATS[cat][0];
  GRAMMAR_PANEL_OPENERS[tool]();
}

// zeigt pro Werkzeug „X von Y gelernt" (mindestens einmal richtig) in der Kopfzeile des Werkzeugs
// store: Lernstand (Standard: Übungsstand); sink: statt Anzeige die Texte sammeln
// Fortschrittsanzeige (gtp-…) → Werkzeug-Knopf in der Seitenleiste (gchip-…)
const GTP_CHIP = {
  'gtp-conj': 'conjugate', 'gtp-aspect-fwd': 'aspect', 'gtp-motion': 'motion', 'gtp-transform': 'transform', 'gtp-rektion': 'rektion',
  'gtp-noun': 'noun', 'gtp-caseform': 'caseform', 'gtp-numnoun': 'numnoun', 'gtp-gender': 'gender', 'gtp-decl': 'decline',
  'gtp-caseadj': 'caseadj', 'gtp-adjform': 'adjform', 'gtp-pronoun': 'pronoun', 'gtp-pronform': 'pronform', 'gtp-ni': 'ni', 'gtp-datum': 'datum', 'gtp-case': 'casedrill',
  'gtp-wordgroup': 'wordgroup', 'gtp-sentencebuild': 'sentencebuild',
};
// Kopfzeile „X von Y gelernt · +Z Übung“ (4.12.): Erklärung im Tooltip
const GT_UEBUNG_KOPF = { 'gtp-conj': 'conjugate', 'gtp-decl': 'decline', 'gtp-transform': 'transform', 'gtp-caseform': 'caseform', 'gtp-caseadj': 'caseadj', 'gtp-adjform': 'adjform', 'gtp-numnoun': 'numnoun' };
function gtUebungTitel(src) {
  Object.entries(GT_UEBUNG_KOPF).forEach(([gtp, t]) => {
    const el = document.getElementById(gtp), s = src[t]; if (!el || !s) return;
    el.title = (el.title ? el.title + '\n' : '') + 'Gezählt werden ' + s[1] + ' Aufgaben'
      + (t === 'numnoun' ? ': je Wort 2–4 und 5–0; 11–14 hat dieselbe Antwort wie 5–0 und zählt nur bei ' + MUSTER_NEED + ' Wörtern.'
        : ': je Muster ' + MUSTER_NEED + ' Wörter und alle Sonderfälle.')
      + (s[5] ? ' Dazu ' + s[5] + ' Übungsaufgaben – sie zählen nicht und kommen erst dran, wenn die zählenden gelernt sind. Unter jeder Aufgabe steht „zählt“ oder „Übung“.' : '');
  });
}
function updateGrammarTileProgress(store, sink) {
  const all = store || loadGrammarSrs();
  const learned = (toolKey, total) => {
    const map = all[toolKey] || {};
    const n = Object.values(map).filter(srsDone).length;
    return n + ' von ' + total + ' gelernt';
  };
  const set = sink ? (spanId, text) => { sink[spanId] = text; }
    : (spanId, text) => { const el = document.getElementById(spanId); if (el) el.textContent = text; };

  // mehrere Lernstände zusammenzählen (Aspekt: beide Richtungen; Bewegung: beide Richtungen + Wahl)
  const learnedMulti = (keys, total) => {
    const n = keys.reduce((sum, k) => sum + Object.values(all[k] || {}).filter(srsDone).length, 0);
    return n + ' von ' + total + ' gelernt';
  };
  const src = grammarToolSources();
  set('gtp-conj', srcGelernt(src.conjugate, all));
  const aspN = Object.keys(aspectPairs()).length;
  set('gtp-aspect-fwd', learnedMulti(['aspect:fwd', 'aspect:back'], aspN * 2));
  set('gtp-noun', learnedMulti(['noun', 'noun:pl'], nounTotal()));
  set('gtp-decl', srcGelernt(src.decline, all));
  set('gtp-sentencebuild', sbLearnedCount(all) + ' von ' + SB_ITEMS.length + ' gelernt');
  // Wortgruppen: Adj+Subst 6 Fälle × 2 Zahlen, Begleiter 6 Fälle, Präposition 7 × 2, Zahl 3 Genera
  set('gtp-wordgroup', srcGelernt(src.wordgroup, all));   // je Kategorie erst nach 3 verschiedenen richtigen Antworten
  set('gtp-motion', learnedMulti(['motion:fwd', 'motion:back', 'motion:quiz', 'motion:prefix'], motionPairKeys().length * 2 + MOTION_QUIZ.length + MOTION_PREFIX.length));
  set('gtp-transform', srcGelernt(src.transform, all));
  set('gtp-case', learnedMulti(['case', 'case:word'], PREP_CASES.length + caseWordCount()));
  set('gtp-pronoun', learnedMulti(PRONOUN_SRS_KEYS, pronounTotal()));
  set('gtp-numnoun', srcGelernt(src.numnoun, all));   // 3 Regelfälle: 2–4 · 5–0 · 11–14; „1“ ist das Wort selbst und zählt nicht (12.11.)
  set('gtp-caseform', srcGelernt(src.caseform, all));
  set('gtp-caseadj', srcGelernt(src.caseadj, all));
  set('gtp-pronform', learned('pronform', pronFormTotal()));
  set('gtp-ni', learned('ni', niTotal()));
  set('gtp-datum', learned('datum', duTotal()));
  set('gtp-adjform', srcGelernt(src.adjform, all));
  if (!sink && !store) { musterSync(); gtMenueErgaenzen(); if (!document.querySelector('.gram-speak-toggle')) gtVorlesenErgaenzen(); }
  set('gtp-rektion', srcGelernt(src.rektion, all));
  // Seitenleiste/Startseite: alle Nicht-Regelfälle; Kopf des Werkzeugs: gewählter Bereich
  set('gtp-gender', sink ? Object.entries(all.gender || {}).filter(([id, e]) => genderZaehlt(id) && srsDone(e)).length + ' von ' + genderTotal() + ' gelernt' : genderProgressText(all));
  // Seitenleiste: Fortschrittsstrich je Werkzeug (wie bei den Vokabelkategorien)
  if (!sink && !store) {
    const stand = {};
    updateGrammarTileProgress(all, stand);
    Object.entries(GTP_CHIP).forEach(([gtp, tool]) => {
      const chip = document.getElementById('gchip-' + tool), m = /^(\d+) von (\d+)/.exec(stand[gtp] || '');
      if (!chip || !m || !+m[2]) return;
      const anteil = +m[1] / +m[2] * 100;
      chip.style.setProperty('--gt-p', (anteil > 0 && anteil < 1 ? 1 : Math.round(anteil)) + '%');
      chip.dataset.stand = m[1] + ' von ' + m[2] + ' gelernt';
      chip.title = (chip.title ? chip.title.replace(/ · \d+ von \d+ gelernt$/, '') + ' · ' : '') + chip.dataset.stand;
    });
  }
  // Tooltip: Gesamtstand (je gelernt) zum Vergleich
  if (!sink && !store) {
    const ever = {};
    updateGrammarTileProgress(lifetimeAsSrs(), ever);
    Object.entries(ever).forEach(([id, t]) => {
      const el = document.getElementById(id);
      if (el) el.title = 'Aktuell mindestens einmal richtig · Gesamtstand: ' + t.replace(' · +', ' (+').replace(/ Übung$/, ' Übung)').replace('gelernt', 'schon einmal gelernt');
    });
    gtUebungTitel(src);
  }
}

// Wie setAppView, aber ohne erneut das letzte Panel zu öffnen – wird von
// showGrammarPanel benutzt, um Rekursion zu vermeiden.
function setAppViewSilent(view) {
  haltAllAudio();
  appView = view;
  applyViewVisibility(view);
}

function closeOverlay(id) {
  if (id === 'overlay-hoertrainer' && htState.playing) {
    htState.playing = false;
    clearTimeout(htState.timer);
    try { speechSynthesis.cancel(); } catch (e) {}
  }
  document.getElementById(id).classList.remove('open');
}
document.querySelectorAll('.overlay').forEach(el => {
  // Klick auf den Hintergrund schließt – aber nicht, wenn die Maus im Dialog gedrückt wurde
  // (Größe ziehen oder Text markieren und außerhalb loslassen)
  el.addEventListener('pointerdown', e => { el._downInside = e.target !== el; });
  el.addEventListener('click', e => { const innen = el._downInside; el._downInside = false; if (e.target === el && !innen) el.classList.remove('open'); });
});
// Tastenkürzel, aufgeteilt nach Bereich; jede Teilfunktion meldet true, wenn sie die Taste verbraucht hat
function keyGlobal(e) {
  if (e.key === 'Escape') {
    // Wortdetails liegen über der Vokabelliste — erst nur sie schließen,
    // damit die Liste samt Suche und Position erhalten bleibt.
    const wd = document.getElementById('overlay-worddetail');
    if (wd && wd.classList.contains('open')) wd.classList.remove('open');
    else {
      document.querySelectorAll('.overlay.open').forEach(el => el.classList.remove('open'));
      closeToolsMenu();
    }
  }
  // "?" öffnet die Tastenkürzel-Übersicht. Das Antwortfeld hat meist den Fokus,
  // dort ist "?" nie Teil einer Antwort — deshalb greift die Taste auch dort.
  if (e.key === '?' && !document.querySelector('.overlay.open')) {
    const el = e.target;
    const tag = ((el && el.tagName) || '').toLowerCase();
    const isAnswer = el && el.id === 'answer-input';
    if (isAnswer || (tag !== 'input' && tag !== 'textarea' && tag !== 'select')) {
      e.preventDefault(); openShortcuts(); return true;
    }
  }
  return false;
}
function keyVocabChoice(e) {
  // Im Auswahl-Modus: nach dem Antworten springt Enter direkt zum nächsten Wort.
  if (e.key === 'Enter' && appView === 'vocab' && quizMode === 'mc' && answered) {
    const anyOverlayOpen = document.querySelector('.overlay.open');
    if (!anyOverlayOpen) nextWord();
  }
  // Im Auswahl-Modus: Tasten 1–4 wählen direkt die entsprechende Option —
  // aber nicht, wenn gerade in ein Eingabefeld getippt wird oder ein
  // Overlay offen ist.
  if (appView === 'vocab' && quizMode === 'mc' && !answered && ['1','2','3','4'].includes(e.key)) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (!typing && !document.querySelector('.overlay.open') && currentWord) {
      checkMC(Number(e.key) - 1);
    }
  }
}
function keyListeningSpace(e) {
  // Hörverstehen: Leertaste spielt das Wort erneut ab
  if (appView === 'listening' && !document.querySelector('.overlay.open')
      && (e.key === ' ' || e.code === 'Space') && !e.ctrlKey && !e.metaKey) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
      e.preventDefault();
      if (document.getElementById('listening-hearquiz').classList.contains('open')) speakHearquiz();
      return true;
    }
  }
  return false;
}
// Bewegungsverben „Wahl“ (8.11.): 1 = erste, 2 = zweite Antwort (solange noch nicht geantwortet)
// Vorsilben: 1–4 wählen eine der vier Formen (dort zeigt nur der Knopf die Lösung, Taste 3 wählt)
function keyMotionChoice(e) {
  if (!/^[1-4]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open')) return false;
  const prefix = motionState.mode === 'prefix', c = prefix ? MOTION_PREFIX_CHOICE : MOTION_CHOICE;
  if ((motionState.mode !== 'quiz' && !prefix) || c.answered) return false;
  const view = document.getElementById(prefix ? 'motion-prefix-view' : 'motion-quiz-view');
  if (!view || !view.getClientRects().length || view.classList.contains('gt-done')) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  const it = c.item(); if (!it) return false;
  const opts = prefix ? it.opts : [it.a, it.b], f = opts[+e.key - 1];
  if (!f) return false;
  e.preventDefault(); gtChoose(c, f);
  return true;
}

function keyGtRate(e) {
  // Nach „Lösung zeigen“ in der Grammatik: 1 = gewusst, 2 = nicht gewusst (auch im Feld mit der Lösung)
  if ((e.key !== '1' && e.key !== '2') || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open')) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'textarea' || tag === 'select' || !gtRateLive()) return false;
  e.preventDefault(); gtRateAnswer(e.key === '1');
  return true;
}
// Taste 4 in Wortgruppen/Satzbau: Satz (bzw. aufgedeckte Wörter) anhören
function keyWgSpeak(e) {
  if (e.key !== '4' || e.ctrlKey || e.metaKey || e.altKey || appView !== 'grammar' || document.querySelector('.overlay.open')) return false;
  const p = ['overlay-wordgroup', 'overlay-sentencebuild'].map(id => document.getElementById(id)).find(x => x && x.classList.contains('open') && x.getClientRects().length);
  if (!p) return false;
  const btn = p.querySelector('.gt-task-tools button[onclick*="speak"]');
  if (!btn || btn.disabled) return false;
  e.preventDefault(); btn.click();
  return true;
}
function keyToolReveal(e) {
  // Taste 2 im Satzbau: Wort-Tipp (gleiche Regel wie Taste 3)
  if (e.key === '2' && appView === 'grammar' && !document.querySelector('.overlay.open')) {
    const p = document.getElementById('overlay-sentencebuild');
    const el = e.target, tag = ((el && el.tagName) || '').toLowerCase();
    const imFeld = tag === 'input' || tag === 'textarea' || tag === 'select';
    if (p && p.classList.contains('open') && p.getClientRects().length && wgState.tool === 'sentence'
        && (!imFeld || (tag === 'input' && el.value === ''))) { e.preventDefault(); revealWordgroupStep(); return true; }
  }
  // Taste 3 blendet die Lösung ein — überall dort, wo es den Knopf dafür gibt
  if (e.key === '3' && !document.querySelector('.overlay.open')
      && (appView === 'grammar' || appView === 'listening')) {
    const el = e.target;
    const tag = ((el && el.tagName) || '').toLowerCase();
    const imFeld = tag === 'input' || tag === 'textarea' || tag === 'select';
    // im Eingabefeld nur, solange dort nichts steht (sonst wäre „3" Teil der Antwort)
    if (!imFeld || (tag === 'input' && el.value === '')) {
      if (revealCurrentTool()) { e.preventDefault(); return true; }
    }
  }
  return false;
}
function keyHearquizFlip(e) {
  // Hörquiz im Aufdecken-Modus: Enter deckt auf, 1 = gewusst, 2 = nicht gewusst
  if (appView === 'listening' && !document.querySelector('.overlay.open')
      && hqState.mode === 'flip' && document.getElementById('listening-hearquiz').classList.contains('open')
      && ['Enter', '1', '2', '3', '4'].includes(e.key)) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
      e.preventDefault();
      if (e.key === '3') speakHearquiz();            // Wort erneut vorlesen
      else if (e.key === '4') undoHearquizRate();    // falsch bewertet: zurück
      else if (!hqState.revealed) revealHearquizFlip();
      else rateHearquiz(e.key !== '2');
      return true;
    }
  }
  return false;
}
function keyVocabCard(e) {
  // Lernkarte am Rechner (Gegenstück zu den Wischgesten):
  // Pfeil rechts = nächstes Wort, Pfeil links = auflösen, Leertaste =
  // Aussprache. Die Pfeile greifen im Eingabefeld nur, wenn dort nichts
  // steht, damit man weiter im getippten Text navigieren kann; die
  // Leertaste nie, weil sie dort ein Leerzeichen ist.
  // Vokabeln im Aufdecken-Modus: 3 = letzte Bewertung zurücknehmen (auch nach „Alles gelernt!“),
  // Enter bei „Alles gelernt!“ = Fortschritt zurücksetzen
  if (appView === 'vocab' && quizMode === 'flip' && !document.querySelector('.overlay.open')
      && (e.key === '3' || e.key === 'Enter')) {
    const tag = ((e.target && e.target.tagName) || '').toLowerCase();
    if (tag !== 'input' && tag !== 'textarea' && tag !== 'select') {
      if (e.key === '3' && flipUndo) { e.preventDefault(); undoFlip(); return; }
      if (e.key === 'Enter' && caughtUpShown()) { e.preventDefault(); resetProgress(); return; }
    }
  }
  if (appView !== 'vocab' || document.querySelector('.overlay.open') || !currentWord) return;
  const el = e.target;
  const tag = ((el && el.tagName) || '').toLowerCase();
  const inField = tag === 'input' || tag === 'textarea' || tag === 'select';
  const inAnswer = el && el.id === 'answer-input';
  if (e.key === ' ' || e.code === 'Space') {
    if (inField) return;
    e.preventDefault();
    speakCurrentWord();
  } else if (quizMode === 'flip' && !inField && (e.key === 'Enter' || e.key === '1' || e.key === '2')) {
    e.preventDefault();
    if (document.getElementById('flip-show-btn').style.display !== 'none') flipReveal();
    else flipJudge(e.key !== '2');
  } else if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
    if (inField && !(inAnswer && el.value === '')) return;
    e.preventDefault();
    if (e.key === 'ArrowRight') nextWord();
    else if (quizMode === 'flip') flipReveal();
    else revealCurrentWord();
  }
}
document.addEventListener('keydown', e => {
  if (keyGlobal(e)) return;
  keyVocabChoice(e);
  if (keyReading(e) || keyListeningSpace(e) || keyGtRate(e) || keyMotionChoice(e) || keyAspectChoice(e) || keyRektionChoice(e) || keyCaseChoice(e) || keyGenderChoice(e) || keyWgSpeak(e) || keyToolReveal(e) || keyHearquizFlip(e)) return;
  keyVocabCard(e);
});

// ── Werkzeuge-Dropdown ───────────────────────────────────────
// ── Wortsuche ────────────────────────────────────────────────
// Liefert das Block-Label (Block A/B/… oder "Neu") eines Wortes in seiner Kategorie.
function getWordBlockLabel(w, catName) {
  const c = vocab[catName];
  if (!c) return '';
  if (c.blocks) {
    const blocks = getBlocksOfCat(catName);
    for (let i = 0; i < blocks.length; i++) {
      if (blocks[i].some(x => x.ru === w.ru)) return getBlockLabel(i, catName);
    }
    if ((c.newBlock || []).some(x => x.ru === w.ru)) return getBlockLabel('new');
  }
  return '';
}
// Das frühere „Weitere Werkzeuge"-Menü wurde entfernt; Alphabet ist jetzt
// ein direkter Button. closeToolsMenu bleibt als wirkungsloser Stub, weil der
// Escape-Handler es weiterhin aufruft.
function closeToolsMenu() {}

// ── Vokabelliste ─────────────────────────────────────────────
let vocabListPool = [];
// Die Vokabelliste hat bei allen Wörtern über 36.000 Elemente. Sobald sie
// geschlossen wird – egal wie –, wird sie geleert, damit die Seite leicht bleibt.
(function () {
  const ov = document.getElementById('overlay-vocab');
  if (!ov || typeof MutationObserver === 'undefined') return;
  new MutationObserver(() => {
    if (ov.classList.contains('open')) return;
    const tb = document.getElementById('vocab-table-body');
    vlRest = null; vlLauf++;   // stückweisen Aufbau abbrechen
    if (tb && tb.firstChild) tb.textContent = '';
    vocabListPool = [];
    vocabListRows = [];
  }).observe(ov, { attributes: true, attributeFilter: ['class'] });
})();
// Handy: Öffnet sich die Bildschirmtastatur, soll die Aufgabe über dem Feld
// sichtbar bleiben – sonst schiebt der Browser nur das Feld ins Bild.
document.addEventListener('focusin', e => {
  const inp = e.target;
  if (!inp || inp.tagName !== 'INPUT' || inp.type === 'checkbox' || inp.type === 'range') return;
  if (!matchMedia('(pointer: coarse)').matches) return;
  const panel = inp.closest('.grammar-panel');
  const top = panel ? panel.querySelector('.gt-task') : inp.id === 'answer-input' ? document.getElementById('word-card') : null;
  if (!top) return;
  // Platz unter der Seite, damit sie weit genug nach oben rollen kann
  document.body.classList.add('kb-offen');
  setTimeout(() => {
    const vh = window.visualViewport ? window.visualViewport.height : innerHeight;
    const r1 = top.getBoundingClientRect(), r2 = inp.getBoundingClientRect();
    // passt Aufgabe + Feld in den sichtbaren Bereich, Aufgabe nach oben holen; sonst nur das Feld
    if (r2.bottom - r1.top + 16 <= vh) window.scrollBy({ top: r1.top - 8, behavior: 'smooth' });
    else inp.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, 350);
});
document.addEventListener('focusout', () => {
  setTimeout(() => {
    const a = document.activeElement;
    if (!a || a.tagName !== 'INPUT') document.body.classList.remove('kb-offen');
  }, 200);
});
function openVocabList() {
  vocabListPool = getPool();
  const blockInfo = (cat) => {
    const sel = selectedBlocksByCat[cat];
    if (!sel || sel.size === 0) return cat;
    const labels = [...sel].sort((a,b)=>a-b).map(i => getBlockLabel(i, cat));
    return cat + ' – ' + labels.join(', ');
  };
  const catLabel = activeMain === 'all' ? 'Alle Kategorien' :
    activeMain === 'multi' ? `Auswahl (${selectedCats.size} Kategorien)` :
    activeMain === 'Substantive' ? 'Substantive (alle Themen)' :
    isCatGroup(activeMain) ? activeMain + ' (alle Unterkategorien)' :
    blockInfo(activeMain);
  document.getElementById('overlay-vocab-title').textContent = 'Vokabelliste · ' + catLabel;

  // Kategorie-Filter nur einblenden, wenn der Pool mehrere Kategorien umfasst
  const catFilter = document.getElementById('vocab-cat-filter');
  const spansMultiple = activeMain === 'all' || activeMain === 'multi' || isCatGroup(activeMain);
  if (spansMultiple) {
    const cats = [...new Set(vocabListPool.map(getWordCategory))].sort();
    catFilter.innerHTML = '<option value="all">Alle Kategorien</option>' +
      cats.map(c => `<option value="${c}">${c}</option>`).join('');
    catFilter.style.display = '';
  } else {
    catFilter.style.display = 'none';
  }

  document.getElementById('vocab-search').value = '';
  document.getElementById('vocab-sort').value = 'default';
  // immer links oben beginnen (sonst bleibt eine alte waagerechte Rollposition stehen) – vor dem Füllen, damit die
  // Tabelle stückweise aufgebaut werden kann (renderVocabTable)
  const vb = document.querySelector('#overlay-vocab .overlay-body'); if (vb) { vb.scrollLeft = 0; vb.scrollTop = 0; }
  renderVocabTable();
  document.getElementById('overlay-vocab').classList.add('open');
}

let vocabListRows = [];
// Stückweiser Aufbau (1.12.2026): alle ~4000 Zeilen auf einmal einzusetzen und anzuordnen dauerte bei vollem Lernstand rund 1 s
// (am Handy mehrere Sekunden). Steht die Liste oben, kommen die ersten VL_ERSTE Zeilen sofort, der Rest in Stücken direkt danach;
// ist sie heruntergerollt (z. B. Merkzeichen gesetzt), alles auf einmal, damit nichts springt. vocabListFlush() setzt den Rest sofort ein.
const VL_ERSTE = 150, VL_STUECK = 500;
let vlRest = null, vlLauf = 0;
function vocabListFlush() { if (vlRest) { const r = vlRest; vlRest = null; vlLauf++; document.getElementById('vocab-table-body').insertAdjacentHTML('beforeend', r.join('')); } }
function renderVocabTable() {
  const search = document.getElementById('vocab-search').value.trim().toLowerCase();
  const sortMode = document.getElementById('vocab-sort').value;
  const catFilterVal = document.getElementById('vocab-cat-filter').value;

  let list = vocabListPool.filter(w => {
    if (catFilterVal && catFilterVal !== 'all' && getWordCategory(w) !== catFilterVal) return false;
    if (!search) return true;
    return w.ru.toLowerCase().includes(search) ||
           w.tr.toLowerCase().includes(search) || trSpeech(w.ru).toLowerCase().includes(search) ||
           w.de.some(d => d.toLowerCase().includes(search));
  });

  const statusRatio = w => {
    const s = scores[w.ru];
    if (!s || (s.correct === 0 && s.wrong === 0)) return -1; // ungesehen
    return srsDone(s) ? 1 : 0;
  };

  if (sortMode === 'ru-asc') list = [...list].sort((a, b) => a.ru.localeCompare(b.ru, 'ru'));
  else if (sortMode === 'ru-desc') list = [...list].sort((a, b) => b.ru.localeCompare(a.ru, 'ru'));
  else if (sortMode === 'de-asc') list = [...list].sort((a, b) => a.de[0].localeCompare(b.de[0], 'de'));
  else if (sortMode === 'level-asc') list = [...list].sort((a, b) => {
    const x = levelIdx(wordLevel(a)), y = levelIdx(wordLevel(b));
    return (x < 0 ? 9 : x) - (y < 0 ? 9 : y) || a.ru.localeCompare(b.ru, 'ru');
  });
  else if (sortMode === 'cat-asc') list = [...list].sort((a, b) => {
    const ca = getWordCategory(a), cb = getWordCategory(b);
    return ca === cb ? a.ru.localeCompare(b.ru, 'ru') : ca.localeCompare(cb, 'de');
  });
  else if (sortMode === 'status-open') list = [...list].sort((a, b) => statusRatio(a) - statusRatio(b));
  else if (sortMode === 'status-learned') list = [...list].sort((a, b) => statusRatio(b) - statusRatio(a));
  else if (sortMode === 'runs-ready') { const now = Date.now(), rang = w => { const b = lifeStufeBereit(lifeVocabEntry(w), now); return b ? (b.jetzt ? 0 : b.due) : Infinity; };
    list = [...list].sort((a, b) => rang(a) - rang(b) || a.ru.localeCompare(b.ru, 'ru')); }
  else if (sortMode === 'runs-asc') list = [...list].sort((a, b) => ((lifeVocabEntry(a) || {}).d || 0) - ((lifeVocabEntry(b) || {}).d || 0) || a.ru.localeCompare(b.ru, 'ru'));

  const tbody = document.getElementById('vocab-table-body');
  const emptyMsg = document.getElementById('vocab-empty');
  // Rollposition vor dem Leeren lesen: danach würde das Lesen die Tabelle zusammenfallen lassen und nach oben springen
  const vb = document.querySelector('#overlay-vocab .overlay-body'), oben = !vb || vb.scrollTop < 200;
  tbody.innerHTML = '';
  vlRest = null; const lauf = ++vlLauf;
  vocabListRows = list;
  // Zeilen als ein HTML-Text auf einmal einsetzen (statt 3600 einzelner Elemente) – Klick über die Tabelle
  if (!tbody.dataset.klick) {
    tbody.dataset.klick = '1';
    tbody.addEventListener('click', ev => {
      const tr = ev.target.closest('tr[data-i]');
      if (tr && !ev.target.closest('button')) openWordDetail(vocabListRows[+tr.dataset.i]);
    });
  }

  if (list.length === 0) {
    emptyMsg.style.display = 'block';
  } else {
    emptyMsg.style.display = 'none';
    const rows = [], jetzt = Date.now();
    list.forEach((w, i) => {
      const s = scores[w.ru];
      let pill;
      if (!s || (s.correct === 0 && s.wrong === 0)) {
        pill = '<span class="score-pill unseen">–</span>';
      } else if (srsDone(s)) {
        pill = '<span class="score-pill good" title="Richtig beantwortet – kommt nach dem Zurücksetzen wieder"><i class="ti ti-check" style="font-size:10px"></i>erledigt</span>';
      } else {
        pill = '<span class="score-pill bad" title="' + s.wrong + '× falsch, noch offen"><i class="ti ti-x" style="font-size:10px"></i>offen</span>';
      }
      const bm = isBookmarked(w.ru);
      const ruEsc = w.ru.replace(/'/g, "\\'");
      const bookmarkCell = `<button class="bookmark-mini-btn${bm ? ' active' : ''}" onclick="toggleBookmark('${ruEsc}'); renderVocabTable();" title="Zur Merkliste"><i class="ti ${bm ? 'ti-bookmark-filled' : 'ti-bookmark'}"></i></button>`;
      const cat = getWordCategory(w);
      const block = getWordBlockLabel(w, cat);
      const catText = cat + (block ? ' · ' + block : '');
      rows.push(`<tr data-i="${i}" tabindex="0" title="Details zu diesem Wort">
        <td><div class="td-ru" lang="ru">${w.ru} ${lvlBadge(wordLevel(w))}</div><div class="td-tr">[ ${trFor(w)} ]</div></td>
        <td class="td-de">${w.de.join(', ')}</td>
        <td class="td-cat">${catText}</td>
        <td class="td-score">${pill}${(le => le && le.d ? ' <span class="ever-ok runs-' + le.d + '" role="img" title="' + lifeRunsText(le) + '" aria-label="' + lifeRunsText(le) + '"><i class="ti ti-circle-check" aria-hidden="true"></i>' + le.d + '/' + LIFE_RUNS_MAX + '</span>' + lifeStufeHinweisHtml(le, jetzt) : '')(lifeVocabEntry(w))}</td>
        <td class="td-bookmark">${bookmarkCell}</td></tr>`);
    });
    const stueckweise = rows.length > VL_ERSTE && oben;
    tbody.innerHTML = (stueckweise ? rows.slice(0, VL_ERSTE) : rows).join('');
    if (stueckweise) {
      vlRest = rows.slice(VL_ERSTE);
      const weiter = () => {
        if (lauf !== vlLauf || !vlRest) return;   // inzwischen neu aufgebaut oder schon eingesetzt
        const teil = vlRest.splice(0, VL_STUECK);
        if (!vlRest.length) vlRest = null;
        tbody.insertAdjacentHTML('beforeend', teil.join(''));
        if (vlRest) setTimeout(weiter, 0);
      };
      setTimeout(weiter, 0);
    }
  }
}

// ── Schwierige Wörter ─────────────────────────────────────────

