let mcOptions = []; // aktuell angezeigte MC-Optionen

// Liefert alle Wörter einer Kategorie. Zahlen-Kategorien nutzen eine flache
// Liste ohne Unterteilung, alle anderen Kategorien das Block-Format
// (inkl. optionalem "Neu"-Block mit den zuletzt hinzugefügten Wörtern).
function getAllWordsOfCat(catName) {
  const c = vocab[catName];
  if (!c) return [];
  if (c.blocks) return c.blocks.flat().concat(c.newBlock || []);
  if (c.words) return c.words;
  return [];
}
// ── Dynamische Blöcke ────────────────────────────────────────
// In den Daten steht pro Kategorie nur noch eine Hauptliste (blocks[0], die
// älteren Wörter in Reihenfolge des Hinzufügens) plus der newBlock. Die
// Einteilung in Block A/B/C entsteht erst hier, nach der eingestellten Größe.
const BLOCK_SIZE_KEY = 'vokabeltrainer-block-size';
const BLOCK_SIZE_OPTIONS = [5, 10, 20, 0];   // 0 = alles in einem Block
let blockSize = 10;
function loadBlockSize() {
  try {
    const raw = parseInt(localStorage.getItem(BLOCK_SIZE_KEY), 10);
    if (BLOCK_SIZE_OPTIONS.includes(raw)) blockSize = raw;
  } catch (e) {}
  const sel = document.getElementById('blocksize-select');
  if (sel) sel.value = String(blockSize);
}
// Hauptliste einer Kategorie (alles außer dem newBlock)
function getMainWordsOfCat(catName) {
  const c = vocab[catName];
  if (!c || !c.blocks) return [];
  return c.blocks.flat();
}
// Hauptliste in Blöcke der eingestellten Größe geschnitten
function getBlocksOfCat(catName) {
  const words = getMainWordsOfCat(catName);
  if (!words.length) return [];
  if (!blockSize) return [words];
  const out = [];
  for (let i = 0; i < words.length; i += blockSize) out.push(words.slice(i, i + blockSize));
  return out;
}
function setBlockSize(value) {
  const v = parseInt(value, 10);
  if (!BLOCK_SIZE_OPTIONS.includes(v)) return;
  blockSize = v;
  try { localStorage.setItem(BLOCK_SIZE_KEY, String(v)); } catch (e) {}
  // Blocknummern meinen jetzt andere Wörter → jede bisherige Auswahl auf
  // „alle Blöcke" setzen, damit kein Pool unbeabsichtigt leer wird.
  Object.keys(selectedBlocksByCat).forEach(cat => {
    if (!selectedBlocksByCat[cat] || selectedBlocksByCat[cat].size === 0) return;
    const idx = getBlocksOfCat(cat).map((_, i) => i);
    if (hasNewBlock(cat)) idx.push('new');
    selectedBlocksByCat[cat] = new Set(idx);
  });
  buildNav();
  updateProgress();
  updateInfoPanel();
  nextWord();
}
// Liefert alle Wörter bestimmter Blöcke einer Kategorie. blockIndices kann
// normale Zahlen-Indizes (0-basiert) und/oder den String 'new' enthalten.
function getWordsOfBlocks(catName, blockIndices) {
  const c = vocab[catName];
  if (!c || !c.blocks) return [];
  const blocks = getBlocksOfCat(catName);
  return blockIndices.flatMap(i => {
    if (i === 'new') return c.newBlock || [];
    return blocks[i] || [];
  });
}
function getBlockCount(catName) {
  return getBlocksOfCat(catName).length;
}
function hasNewBlock(catName) {
  const c = vocab[catName];
  return !!(c && c.newBlock && c.newBlock.length > 0);
}
// Label eines Blocks. Seit den dynamischen Blöcken sagt „Block A" nichts mehr
// über den Inhalt, deshalb der Wortbereich (z.B. „11–20"). Mit preview=true
// kommen zusätzlich erstes und letztes Wort dazu.
function getBlockLabel(i, catName, preview) {
  if (i === 'new') return 'Neu';
  if (!catName || !vocab[catName] || !vocab[catName].blocks) return 'Block ' + String.fromCharCode(65 + i);
  const blocks = getBlocksOfCat(catName);
  const b = blocks[i];
  if (!b) return 'Block ' + String.fromCharCode(65 + i);
  let start = 1;
  for (let k = 0; k < i; k++) start += blocks[k].length;
  const label = start + '–' + (start + b.length - 1);
  if (!preview || b.length < 2) return label;
  return label + ' · ' + b[0].ru + ' … ' + b[b.length - 1].ru;
}

// ── Durchsichtige Lehnwörter ─────────────────────────────────
// Internationalismen (информация, демократия, планировать …) und englische
// Lehnwörter (смартфон, роутер …). Wer sie nicht abgefragt bekommen will,
// blendet sie mit dem Schalter in den Einstellungen aus. Germanismen mit
// verschobener Bedeutung (бухгалтер, галстук) und Erbwörter (волк, солнце)
// stehen bewusst NICHT in der Liste, die muss man lernen.
const COGNATE_WORDS = new Set([
  "ГУЛАГ", "авангард", "август", "автомобиль", "автономия", "агитация", "агроном", "акация",
  "акционер", "акция", "аллергия", "ампер", "анархия", "антенна", "антициклон", "апрель",
  "аптека", "армия", "арсенал", "артерия", "артефакт", "артиллерия", "археология", "архив",
  "архипелаг", "архитектор", "аскет", "аспект", "астероид", "астрономия", "атлас", "атмосфера",
  "атолл", "атом", "аукцион", "балет", "балкон", "бамбук", "банан", "банк",
  "банкротство", "бар", "баррель", "баскетбол", "бензин", "библиотека", "библиотекарь", "биология",
  "блузка", "большевик", "бомба", "буддизм", "бункер", "бюрократия", "бюст", "вагон",
  "вакуум", "ватт", "вернисаж", "ветеран", "видео", "вирус", "вольт", "вулкан",
  "галактика", "гардероб", "гарнизон", "гейзер", "гектар", "генеалогия", "генерал", "геолог",
  "герц", "гимнастика", "гипотеза", "горизонт", "горилла", "гравитация", "градус", "грамм",
  "грамматика", "граница", "декрет", "делегация", "дельта", "дельфин", "демократический централизм", "демократия",
  "десерт", "джунгли", "диагноз", "диагностика", "дивиденд", "диета", "диктант", "диктатура",
  "диктатура пролетариата", "династия", "диплом", "дипломат", "дипломатия", "директор", "дисплей", "диссертация",
  "документ", "допинг", "дьюти-фри", "журналист", "зонд", "идеология", "идея", "идиот",
  "икона", "иммунитет", "империализм", "импорт", "инвестиция", "инспектор", "интернационал", "интернет",
  "инфекция", "информация", "инфраструктура", "ипотека", "ислам", "йогурт", "кабель", "кактус",
  "календарь", "калория", "камера", "кандидат", "канцелярия", "каньон", "капитал", "капитуляция",
  "карат", "кардиолог", "карта", "картофель", "кассир", "каталог", "категория", "каштан",
  "килограмм", "километр", "кино", "класс", "климат", "клитор", "клуб", "колба",
  "коллега", "коллектив", "коллективизация", "колония", "колхоз", "комета", "комиссар", "коммунизм",
  "компас", "компромисс", "конкуренция", "континент", "конференция", "конфликт", "концерт", "концертный зал",
  "координаты", "копировать", "копия", "коррупция", "космонавт", "кран", "кредит", "кризис",
  "критик", "крокодил", "кубометр", "курс", "лаборант", "лагуна", "лампа", "легенда",
  "ленинизм", "либретто", "линза", "литр", "литургия", "логистика", "магнит", "май",
  "максимум", "мандат", "манифест", "манускрипт", "марафон", "мариновать", "Марс", "март",
  "масса", "массаж", "материализм", "матч", "медаль", "меньшевик", "меню", "меридиан",
  "Меркурий", "метеор", "метеорит", "метод", "метр", "микроскоп", "микрофон", "миллиграмм",
  "миллилитр", "миллиметр", "минерал", "минимум", "министр", "минута", "мобилизация", "модель",
  "модем", "модуль", "молекула", "момент", "монархия", "монитор", "монополия", "музей",
  "музыка", "невролог", "нейтралитет", "некрополь", "Нептун", "номенклатура", "нотариус", "оазис",
  "океан", "олимпиада", "опера", "операция", "оппозиция", "оппортунизм", "организовывать", "отель",
  "паллета", "пальма", "парк", "парламент", "парламентарий", "партизан", "партитура", "партия",
  "пассажир", "пауза", "пациент", "педагог", "пенис", "персона", "пиксель", "пилот",
  "пингвин", "план", "планета", "планировать", "плата", "полицейский", "полуфинал", "презентация",
  "президент", "премьера", "приз", "проблема", "пробовать", "программа", "программировать", "программист",
  "проект", "пролетариат", "промилле", "пропаганда", "протест", "профессор", "процент", "процесс",
  "процессор", "публикация", "пульс", "пульсар", "ракета", "реакция", "ревизионизм", "революционер",
  "регент", "регион", "регламент", "редактор", "рекорд", "религия", "реликвия", "рельеф",
  "репертуар", "республика", "реставрация", "реферат", "референдум", "реформа", "реформатор", "рецессия",
  "рис", "ритуал", "риф", "робот", "роза", "роутер", "саванна", "салат",
  "сандалии", "санкции", "сантиметр", "сапфир", "Сатурн", "сезон", "секунда", "семестр",
  "семинар", "сигнал", "симпатия", "симптом", "синагога", "система", "сканировать", "скульптура",
  "смартфон", "советы", "совхоз", "солдат", "солидарность", "соус", "социализм", "спектр",
  "спорт", "стадион", "статистика", "степь", "стипендия", "стратегия", "студент", "сувенир",
  "таблетка", "такси", "тактика", "танцевать", "тариф", "театр", "телескоп", "телефон",
  "температура", "теннис", "теория", "терапия", "терминал", "терраса", "территория", "тигр",
  "тип", "тонна", "торнадо", "трактат", "трактор", "транзит", "транспортировка", "тренировать",
  "трибуна", "трон", "тундра", "туннель", "турист", "университет", "унция", "Уран",
  "фабрика", "фактор", "факультет", "фанат", "федерация", "феодализм", "фестиваль", "фехтовать",
  "финал", "форма", "формула", "фото", "фотограф", "фотографировать", "франшиза", "фронт",
  "фунт", "фьорд", "хартия", "химия", "хирург", "хобби", "христианство", "хронология",
  "царь", "цемент", "цензура", "центр", "цивилизация", "циклон", "чемпион", "чип",
  "школа", "шоколад", "шорты", "экзопланета", "экспедитор", "эксперимент", "экспорт", "электрик",
  "элемент", "эмигрант", "эмпатия", "энергия", "эпоха", "эра", "эрозия", "Юпитер",
  "юрист", "ягуар", "январь", "ярд",
]);
const SKIP_COGNATES_KEY = 'vokabeltrainer-skip-cognates';
let skipCognates = false;
function loadSkipCognates() {
  try { skipCognates = localStorage.getItem(SKIP_COGNATES_KEY) === '1'; } catch (e) {}
  const cb = document.getElementById('cognate-toggle');
  if (cb) cb.checked = skipCognates;
}
function toggleCognates() {
  skipCognates = document.getElementById('cognate-toggle').checked;
  try { localStorage.setItem(SKIP_COGNATES_KEY, skipCognates ? '1' : '0'); } catch (e) {}
  updateProgress();
  updateInfoPanel();
  nextWord();
}
function filterCognates(words) {
  if (!skipCognates) return words;
  const rest = words.filter(w => !COGNATE_WORDS.has(w.ru));
  // Bestünde die Auswahl nur aus Lehnwörtern, bliebe sonst gar nichts übrig
  return rest.length ? rest : words;
}

