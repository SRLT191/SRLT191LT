// ── Spaced Repetition (Leitner-System) ────────────────────────
// Box 0 = gerade falsch / neu. Jede richtige Antwort → eine Box höher,
// jede falsche Antwort → zurück auf Box 0. Das Intervall bestimmt, wann
// das Wort frühestens wieder abgefragt wird (hier bewusst in Minutenstufen).
// Ohne Zeitabstände: Ein Wort ist erledigt, sobald es einmal richtig beantwortet
// wurde, und kommt erst nach „Fortschritt zurücksetzen“ wieder. Der Kasten zählt
// nur noch die richtigen Antworten in Folge (für die Statistik).
const SRS_MAX_BOX = 8;
function srsDone(s) { return !!s && s.correct > 0; }
// Lernstand-Schlüssel im Speicherformat 2 (30.11.2026, #241; siehe „Speicherformat 2“ am Ende dieses Teils).
// Die alten Schlüssel ohne „-v2“ werden beim Start übernommen und gelöscht (STATE_OLD_KEYS).
const SCORES_STORAGE_KEY = 'vokabeltrainer-scores-v2';          // Übungsstand RU → DE
const SCORES_DE_RU_KEY = 'vokabeltrainer-scores-de-ru-v2';        // Übungsstand DE → RU
const GRAMMAR_SRS_KEY = 'vokabeltrainer-grammar-srs-v2';         // Übungsstand Grammatik
const SCORES_SPLIT_FLAG = 'vokabeltrainer-scores-split';
function scoresKeyFor(dir) { return dir === 'de-ru' ? SCORES_DE_RU_KEY : SCORES_STORAGE_KEY; }
// Richtung, deren Übungsstand gerade in „scores“ liegt
let scoresDir = (() => { try { return localStorage.getItem('vokabeltrainer-direction') === 'de-ru' ? 'de-ru' : 'ru-de'; } catch (e) { return 'ru-de'; } })();
// Einmalig beim Trennen der Richtungen: der bisherige gemeinsame Stand gehört zur zuletzt benutzten Richtung
// (betrifft nur die alten Schlüssel; sie werden danach ins Speicherformat 2 übernommen)
(function splitScoresOnce() {
  try {
    if (localStorage.getItem(SCORES_SPLIT_FLAG)) return;
    const ALT_RU = 'vokabeltrainer-scores', ALT_DE = 'vokabeltrainer-scores-de-ru';
    if (scoresDir === 'de-ru' && localStorage.getItem(ALT_RU) && !localStorage.getItem(ALT_DE)) {
      localStorage.setItem(ALT_DE, localStorage.getItem(ALT_RU));
      localStorage.setItem(ALT_RU, '{}');
    }
    localStorage.setItem(SCORES_SPLIT_FLAG, '1');
  } catch (e) {}
})();

// ── Gesamtstand ──────────────────────────────────────────────────
// Neben dem Übungsstand (Kasten, Fälligkeit, „offen“ – zurücksetzbar) gibt es einen
// Gesamtstand, der nie zurückgesetzt wird: je Wort bzw. Grammatik-Aufgabe die
// richtigen und falschen Antworten insgesamt, der höchste erreichte Kasten und
// wann sie zum ersten Mal gelernt (= richtig beantwortet) war. v = Vokabeln, g = Grammatik je Lernstand-Schlüssel.
// Zu einer Karte zusammengelegte Wörter (Lernstand der Einzelkarten wird übernommen)
const MERGED_CARDS = {
  'паллета / поддон': ['паллета', 'поддон'],
  'отель / гостиница': ['отель', 'гостиница'],
  // 16.11.: Synonyme aus den Substantivkategorien
  'платформа / перрон': ['платформа', 'перрон'],
  'миг / мгновение': ['миг', 'мгновение'],
  'фотография / фото': ['фотография', 'фото'],
  'двигатель / мотор': ['двигатель', 'мотор'],
  'зарядное устройство / зарядка': ['зарядное устройство', 'зарядка'],
  'экскурсовод / гид': ['экскурсовод', 'гид'],
  'континент / материк': ['континент', 'материк'],
  'пейзаж / ландшафт': ['пейзаж', 'ландшафт'],
  'летопись / хроника': ['летопись', 'хроника'],
  'святыня / святилище': ['святыня', 'святилище'],
  'торнадо / смерч': ['торнадо', 'смерч'],
  'тропа / тропинка': ['тропа', 'тропинка'],
  'соотечественник / земляк': ['соотечественник', 'земляк'],
  'болельщик / фанат': ['болельщик', 'фанат'],
  'надо / нужно': ['надо', 'нужно'],
  'будто / словно': ['будто', 'словно'],
  'нисколько / ничуть': ['нисколько', 'ничуть'],
  'человек / люди': ['человек', 'люди'],
  'ребёнок / дети': ['ребёнок', 'дети'],
  'ничто / ничего': ['ничто', 'ничего'],
  'всего доброго / всего хорошего': ['всего доброго', 'всего хорошего'],
  'извините / простите': ['извините', 'простите'],
  'начальник / шеф': ['начальник', 'шеф'],
  'договор / контракт': ['договор', 'контракт'],
  'который час / сколько времени': ['который час', 'сколько времени'],
  'так как / поскольку': ['так как', 'поскольку'],
  'становиться / стать': ['становиться', 'стать'],
  'близнец / близнецы': ['близнец', 'близнецы'],
  'лист / листья': ['лист', 'листья'],
  'семя / семена': ['семя', 'семена'],
  'год / лет': ['год', 'лет'],
  // Aspektpaare: unvollendet / vollendet (1.11.)
  'брать / взять': ['брать', 'взять'],
  'видеть / увидеть': ['видеть', 'увидеть'],
  'давать / дать': ['давать', 'дать'],
  'делать / сделать': ['делать', 'сделать'],
  'закрывать / закрыть': ['закрывать', 'закрыть'],
  'звонить / позвонить': ['звонить', 'позвонить'],
  'открывать / открыть': ['открывать', 'открыть'],
  'писать / написать': ['писать', 'написать'],
  'покупать / купить': ['покупать', 'купить'],
  'понимать / понять': ['понимать', 'понять'],
  'отвечать / ответить': ['отвечать', 'ответить'],
  'читать / прочитать': ['читать', 'прочитать'],
  'узнавать / узнать': ['узнавать', 'узнать'],
  'мочь / смочь': ['мочь', 'смочь'],
  'обедать / пообедать': ['обедать', 'пообедать'],
  'отдыхать / отдохнуть': ['отдыхать', 'отдохнуть'],
  'повторять / повторить': ['повторять', 'повторить'],
  'получать / получить': ['получать', 'получить'],
  'предлагать / предложить': ['предлагать', 'предложить'],
  'приглашать / пригласить': ['приглашать', 'пригласить'],
  'рождаться / родиться': ['рождаться', 'родиться'],
  'смотреть / посмотреть': ['смотреть', 'посмотреть'],
  'строить / построить': ['строить', 'построить'],
  'спрашивать / спросить': ['спрашивать', 'спросить'],
  'приходить / прийти': ['приходить', 'прийти'],
  'заказывать / заказать': ['заказывать', 'заказать'],
  'говорить / сказать': ['говорить', 'сказать'],
  // Bewegungsverben mit Vorsilben und weitere Paare (3.11.)
  'приезжать / приехать': ['приезжать', 'приехать'],
  'уезжать / уехать': ['уезжать', 'уехать'],
  'входить / войти': ['входить', 'войти'],
  'выходить / выйти': ['выходить', 'выйти'],
  'переходить / перейти': ['переходить', 'перейти'],
  'проходить / пройти': ['проходить', 'пройти'],
  'уходить / уйти': ['уходить', 'уйти'],
  'возвращаться / вернуться': ['возвращаться', 'вернуться'],
  // Lagerverben (17.11.)
  'грузить / погрузить': ['грузить', 'погрузить'],
  'упаковывать / упаковать': ['упаковывать', 'упаковать'],
  'разгружать / разгрузить': ['разгружать', 'разгрузить'],
  'взвешивать / взвесить': ['взвешивать', 'взвесить'],
  // Lagerverben auf 30 (17.11.)
  'отгружать / отгрузить': ['отгружать', 'отгрузить'],
  'пересчитывать / пересчитать': ['пересчитывать', 'пересчитать'],
  'принимать / принять': ['принимать', 'принять'],
  'отслеживать / отследить': ['отслеживать', 'отследить'],
  'подвозить / подвезти': ['подвозить', 'подвезти'],
  'перевозить / перевезти': ['перевозить', 'перевезти'],
  'размещать / разместить': ['размещать', 'разместить'],
  'вывозить / вывезти': ['вывозить', 'вывезти'],
  'оформлять / оформить': ['оформлять', 'оформить'],
  'обрабатывать / обработать': ['обрабатывать', 'обработать'],
  'перемещать / переместить': ['перемещать', 'переместить'],
  'закреплять / закрепить': ['закреплять', 'закрепить'],
  'распаковывать / распаковать': ['распаковывать', 'распаковать'],
  'фасовать / расфасовать': ['фасовать', 'расфасовать'],
  'пломбировать / опломбировать': ['пломбировать', 'опломбировать'],
  'перегружать / перегрузить': ['перегружать', 'перегрузить'],
  'сверять / сверить': ['сверять', 'сверить'],
  'обматывать / обмотать': ['обматывать', 'обмотать'],
  'резервировать / зарезервировать': ['резервировать', 'зарезервировать'],
  // Bewegungsverben +5 (17.11.)
  'доезжать / доехать': ['доезжать', 'доехать'],
  'приносить / принести': ['приносить', 'принести'],
  'подходить / подойти': ['подходить', 'подойти'],
  'заходить / зайти': ['заходить', 'зайти'],
  // weitere Aspektpaare (3.11.)
  'рассказывать / рассказать': ['рассказывать', 'рассказать'],
  'сообщать / сообщить': ['сообщать', 'сообщить'],
  'поздравлять / поздравить': ['поздравлять', 'поздравить'],
  'просить / попросить': ['просить', 'попросить'],
  'советовать / посоветовать': ['советовать', 'посоветовать'],
  'звать / позвать': ['звать', 'позвать'],
  'нравиться / понравиться': ['нравиться', 'понравиться'],
  'слушать / послушать': ['слушать', 'послушать'],
  'улыбаться / улыбнуться': ['улыбаться', 'улыбнуться'],
  'любить / полюбить': ['любить', 'полюбить'],
  'передавать / передать': ['передавать', 'передать'],
  'терять / потерять': ['терять', 'потерять'],
  'находить / найти': ['находить', 'найти'],
  'собирать / собрать': ['собирать', 'собрать'],
  'изменять / изменить': ['изменять', 'изменить'],
  'садиться / сесть': ['садиться', 'сесть'],
  // vollendete Verben auf ihren Karten (4.11.)
  'появляться / появиться': ['появляться', 'появиться'],
  'переезжать / переехать': ['переезжать', 'переехать'],
  'исчезать / исчезнуть': ['исчезать', 'исчезнуть'],
  'начинать / начать': ['начинать', 'начать'],
  'заканчивать / закончить': ['заканчивать', 'закончить'],
  'ждать / подождать': ['ждать', 'подождать'],
  'вспоминать / вспомнить': ['вспоминать', 'вспомнить'],
  'думать / подумать': ['думать', 'подумать'],
  'забывать / забыть': ['забывать', 'забыть'],
  'решать / решить': ['решать', 'решить'],
  'верить / поверить': ['верить', 'поверить'],
  'вставать / встать': ['вставать', 'встать'],
  'мыть / вымыть': ['мыть', 'вымыть'],
  'завтракать / позавтракать': ['завтракать', 'позавтракать'],
  'ужинать / поужинать': ['ужинать', 'поужинать'],
  'есть / съесть': ['есть', 'съесть'],
  'встречать / встретить': ['встречать', 'встретить'],
  'встречаться / встретиться': ['встречаться', 'встретиться'],
  'помогать / помочь': ['помогать', 'помочь'],
  'учиться / научиться': ['учиться', 'научиться'],
  'платить / заплатить': ['платить', 'заплатить'],
  'дарить / подарить': ['дарить', 'подарить'],
  'продавать / продать': ['продавать', 'продать'],
  'класть / положить': ['класть', 'положить'],
  'ставить / поставить': ['ставить', 'поставить'],
  'выключать / выключить': ['выключать', 'выключить'],
  'выбирать / выбрать': ['выбирать', 'выбрать'],
  'посылать / послать': ['посылать', 'послать'],
  'рисовать / нарисовать': ['рисовать', 'нарисовать'],
  'петь / спеть': ['петь', 'спеть'],
  'играть / сыграть': ['играть', 'сыграть'],
  'показывать / показать': ['показывать', 'показать'],
  'падать / упасть': ['падать', 'упасть'],
  'уставать / устать': ['уставать', 'устать'],
  'умирать / умереть': ['умирать', 'умереть'],
  'продолжать / продолжить': ['продолжать', 'продолжить'],
  'запоминать / запомнить': ['запоминать', 'запомнить'],
  'замечать / заметить': ['замечать', 'заметить'],
  'доказывать / доказать': ['доказывать', 'доказать'],
  'опаздывать / опоздать': ['опаздывать', 'опоздать'],
  'благодарить / поблагодарить': ['благодарить', 'поблагодарить'],
  'знакомиться / познакомиться': ['знакомиться', 'познакомиться'],
  'обещать / пообещать': ['обещать', 'пообещать'],
  'изучать / изучить': ['изучать', 'изучить'],
  'организовывать / организовать': ['организовывать', 'организовать'],
  'включать / включить': ['включать', 'включить'],
  'готовить / приготовить': ['готовить', 'приготовить'],
  'пробовать / попробовать': ['пробовать', 'попробовать'],
  'переводить / перевести': ['переводить', 'перевести'],
  'объяснять / объяснить': ['объяснять', 'объяснить'],
  'выступать / выступить': ['выступать', 'выступить'],
  'побеждать / победить': ['побеждать', 'победить'],
  'расти / вырасти': ['расти', 'вырасти'],
  'убирать / убрать': ['убирать', 'убрать'],
  'чистить / почистить': ['чистить', 'почистить'],
  'гладить / погладить': ['гладить', 'погладить']
};
const LIFETIME_KEY = 'vokabeltrainer-lifetime-v2';
const LIFE_RUNS_MAX = 5;   // ab Wiederholungsstufe 5 gilt ein Wort als sicher
// Wiederholung mit Abstand: die Stufe steigt nur bei einer richtigen Antwort und nur, wenn
// seit dem letzten Anstieg (dd) genug Zeit vergangen ist – 0 → 1 sofort, 1 → 2 nach 1 Tag,
// 2 → 3 nach 3, 3 → 4 nach 7, 4 → 5 nach 14 Tagen. Zurücksetzen bringt keine Stufe.
const LIFE_STEP_DAYS = [0, 1, 3, 7, 14];
const LIFE_DAY_MS = 864e5;
// Wahlweise (Einstellungen, standardmäßig aus): falsch = eine Stufe zurück, höchstens einmal am Tag
const LIFE_DEMOTE_KEY = 'vokabeltrainer-life-demote';
let lifeDemote = false;
try { lifeDemote = localStorage.getItem(LIFE_DEMOTE_KEY) === '1'; } catch (e) {}
function toggleLifeDemote() {
  lifeDemote = !!document.getElementById('lifedemote-toggle').checked;
  try { localStorage.setItem(LIFE_DEMOTE_KEY, lifeDemote ? '1' : '0'); } catch (e) {}
}
// frühester Zeitpunkt für die nächste Stufe (0 = sofort bzw. schon ganz oben)
function lifeNextDue(e) {
  const d = (e && e.d) || 0;
  if (!d || d >= LIFE_RUNS_MAX) return 0;
  return (e.dd || 0) + LIFE_STEP_DAYS[d] * LIFE_DAY_MS;
}
// Formatierer einmal anlegen: toLocaleString legt ihn bei jedem Aufruf neu an – in der Vokabelliste (3 Daten je Wort,
// rund 4000 Wörter) kostete das bei vollem Lernstand 2 s (1.12.2026)
let LIFE_DATUM_FORMAT = null;
function lifeDateTime(t) {
  if (!LIFE_DATUM_FORMAT) LIFE_DATUM_FORMAT = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  return LIFE_DATUM_FORMAT.format(new Date(t));
}
// „Wiederholt: 3 von 5 · nächste Stufe ab … · zuletzt geübt …“
function lifeRunsText(e) {
  if (!e || (!e.d && !e.z)) return '';
  let s = 'Wiederholt: ' + (e.d || 0) + ' von ' + LIFE_RUNS_MAX + ((e.d || 0) >= LIFE_RUNS_MAX ? ' (sicher)' : '');
  if (e.d && e.d < LIFE_RUNS_MAX) { const due = lifeNextDue(e); s += due > Date.now() ? ' · nächste Stufe ab ' + lifeDateTime(due) : ' · nächste Stufe jetzt möglich'; }
  if (e.z) s += ' · zuletzt geübt ' + lifeDateTime(e.z);
  else if (e.dd) s += ' · zuletzt am ' + new Date(e.dd).toLocaleDateString('de-DE');
  return s;
}
// Vokabelliste: Hinweis, ob ein Wort jetzt mit einer richtigen Antwort eine Wiederholungsstufe
// aufsteigen kann („↑ jetzt“) oder ab wann („ab 4.11.“, heute „ab 18 Uhr“); sichere Wörter ohne Hinweis
function lifeStufeBereit(e, now) {
  const d = (e && e.d) || 0;
  if (!d || d >= LIFE_RUNS_MAX) return null;
  const due = lifeNextDue(e);
  return { jetzt: due <= now, due };
}
function lifeStufeHinweisHtml(e, now) {
  const b = lifeStufeBereit(e, now);
  if (!b) return '';
  if (b.jetzt) return ' <span class="runs-up" title="Nächste Wiederholungsstufe jetzt möglich – eine richtige Antwort bringt das Wort auf ' + (e.d + 1) + ' von ' + LIFE_RUNS_MAX + '">↑<span class="runs-up-t"> jetzt</span></span>';
  const t = new Date(b.due), heute = new Date(now).toDateString() === t.toDateString();
  const kurz = heute ? 'ab ' + t.getHours() + ' Uhr' : 'ab ' + t.getDate() + '.' + (t.getMonth() + 1) + '.';
  return ' <span class="runs-wait" title="Nächste Wiederholungsstufe ab ' + lifeDateTime(b.due) + '">' + kurz + '</span>';
}
let lifetime = null;
function lifeFromSrs(map, id, st) {
  if (!st || (!st.correct && !st.wrong)) return;
  map[id] = { c: st.correct || 0, w: st.wrong || 0, mb: st.box || 0, l: st.correct > 0 ? (st.lastSeen || Date.now()) : 0 };
}
// Nur Zahlen übernehmen – der Gesamtstand kann aus einer fremden Sicherung stammen
// z = zuletzt geübt (jede Antwort), dw = letzte Rückstufung; lr (und lifetime.run) = alter
// Durchgangszähler – wird nur noch aus alten Ständen gelesen, nicht mehr fortgeschrieben
const LIFE_FIELDS = ['c', 'w', 'mb', 'l', 'd', 'dd', 'lr', 'z', 'dw'];
const LV_NAMES = ['A1', 'A2', 'B1', 'B2', 'C1'];   // wie LEVELS, aber schon beim Start verfügbar
function cleanLifeEntry(e) {
  if (!e || typeof e !== 'object') return null;
  const o = {};
  LIFE_FIELDS.forEach(f => { const v = Number(e[f]); o[f] = Number.isFinite(v) && v >= 0 ? v : 0; });
  o.d = Math.min(LIFE_RUNS_MAX, Math.round(o.d));
  // Fehlerzähler nur übernehmen, wenn vorhanden – sonst gilt der Startwert aus falsch minus richtig
  if (e.f !== undefined && e.f !== null) { const v = Number(e.f); if (Number.isFinite(v) && v >= 0) o.f = Math.round(v); }
  return o;
}
// Fehlerzähler für „Oft falsch“: +1 bei falsch, −1 bei richtig, nie unter 0.
// Ältere Einträge ohne Zähler starten mit „falsch minus richtig“.
function lifeFehler(e) {
  if (!e) return 0;
  return typeof e.f === 'number' ? e.f : Math.max(0, (e.w || 0) - (e.c || 0));
}
function cleanLifeMap(m) {
  const out = {};
  if (m && typeof m === 'object' && !Array.isArray(m)) Object.keys(m).forEach(k => { const e = cleanLifeEntry(m[k]); if (e) out[k] = e; });
  return out;
}
function cleanLifetime(x) {
  if (!x || typeof x !== 'object' || Array.isArray(x) || !x.v || !x.g || typeof x.v !== 'object' || typeof x.g !== 'object') return null;
  const out = { v: cleanLifeMap(x.v), g: {} };
  Object.keys(x.g).forEach(t => { if (x.g[t] && typeof x.g[t] === 'object') out.g[t] = cleanLifeMap(x.g[t]); });
  const ver = Number(x.ver), run = Number(x.run);
  if (Number.isFinite(ver)) out.ver = ver;
  if (Number.isFinite(run) && run >= 1) out.run = Math.round(run);
  if (x.lv && typeof x.lv === 'object') {
    out.lv = {};
    LV_NAMES.forEach(l => { const v = Number(x.lv[l]); if (Number.isFinite(v) && v > 0) out.lv[l] = v; });
  }
  return out;
}
function loadLifetime() {
  if (lifetime) return lifetime;
  try { lifetime = cleanLifetime(loadState(LIFETIME_KEY)); } catch (e) { lifetime = null; }
  if (!lifetime || typeof lifetime !== 'object' || !lifetime.v || !lifetime.g) {
    // erster Start mit Gesamtstand: aus dem bisherigen Lernstand aufbauen, damit nichts verloren geht
    lifetime = { v: {}, g: {} };
    Object.entries(scores || {}).forEach(([k, st]) => lifeFromSrs(lifetime.v, k, st));
    Object.entries(loadGrammarSrs()).forEach(([tool, m]) => {
      lifetime.g[tool] = {};
      Object.entries(m || {}).forEach(([id, st]) => lifeFromSrs(lifetime.g[tool], id, st));
    });
    lifetime.ver = 3; lifetime.run = 1;
    Object.values(lifetime.v).forEach(e => { if (e.l) { e.d = 1; e.dd = e.l; e.lr = 1; } });
    Object.values(lifetime.g).forEach(m => Object.values(m).forEach(e => { if (e.l) { e.d = 1; e.dd = e.l; e.lr = 1; } }));
    saveLifetime();
  }
  if (!lifetime.ver || lifetime.ver < 2) {
    // „gelernt“ heißt jetzt: einmal richtig. Ältere Einträge entsprechend nachtragen.
    const fix = m => Object.values(m || {}).forEach(e => { if (e && e.c > 0 && !e.l) e.l = Date.now(); });
    fix(lifetime.v); Object.values(lifetime.g).forEach(fix);
    lifetime.ver = 2;
    saveLifetime();
  }
  if (lifetime.ver < 3) {
    // Durchgänge: wer schon einmal gelernt war, hat mindestens einen Durchgang.
    // Zählt für den laufenden Durchgang nur, wenn das Wort gerade erledigt ist.
    lifetime.run = 1;
    const gs = loadGrammarSrs();
    const mig = (m, cur) => Object.entries(m || {}).forEach(([id, e]) => {
      if (!e || !e.l) return;
      e.d = 1; e.dd = e.l; e.lr = srsDone(cur && cur[id]) ? 1 : 0;
    });
    mig(lifetime.v, scores);
    Object.entries(lifetime.g).forEach(([tool, m]) => mig(m, gs[tool]));
    lifetime.ver = 3;
    saveLifetime();
  }
  return lifetime;
}
// Einstellungen → „Gesamtstand löschen“: leert den dauerhaften Speicher für alles.
// Der Übungsstand bleibt; der Gesamtstand füllt sich ab jetzt neu.
function resetLifetime() {
  if (!confirm('Gesamtstand wirklich löschen? Für Vokabeln und Grammatik geht verloren, was schon einmal gelernt war '
    + '(Zählungen, „gelernt seit“). Der Übungsstand bleibt. Tipp: Vorher unter „Sicherung“ sichern.')) return;
  lifetime = { v: {}, g: {}, ver: 3, run: 1 };
  saveLifetime();
  fehlMem = {}; try { localStorage.removeItem(FEHL_KEY); } catch (e) {}
  noteReset('life');
  flushSaves();
  ghAfterReset();
  if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress();
  if (document.getElementById('overlay-vocab').classList.contains('open')) renderVocabTable();
  const lv = document.getElementById('overlay-levels');
  if (lv && lv.classList.contains('open')) openLevelOverview();
}
// ── Gebündelt speichern ─────────────────────────────────────────
// Der Lernstand (Übungsstand, Gesamtstand, Grammatik, Tagesprotokoll) ist zusammen über 1 MB
// groß. Statt ihn nach jeder Antwort ganz neu zu schreiben, wird gesammelt: spätestens
// SAVE_DELAY ms nach der letzten Änderung, sofort beim Wegwechseln/Schließen und vor allem,
// was den gespeicherten Stand liest (Sicherung, GitHub, Zusammenführen, Richtungswechsel).
const SAVE_DELAY = 1000;
const pendingSaves = new Map();
let saveTimer = null, savesFrozen = false;
function deferSave(key, write) {
  if (savesFrozen) return;
  pendingSaves.set(key, write);
  clearTimeout(saveTimer); saveTimer = setTimeout(flushSaves, SAVE_DELAY);
}
function flushSaves() {
  clearTimeout(saveTimer); saveTimer = null;
  if (savesFrozen) { pendingSaves.clear(); return; }
  const list = [...pendingSaves.values()]; pendingSaves.clear();
  list.forEach(w => { try { w(); } catch (e) { console.warn('Sprachtool: Speichern fehlgeschlagen.', e); } });
}
// vor einem Neuladen nach dem Zusammenführen: nichts Altes aus dem Arbeitsspeicher zurückschreiben
function freezeSaves() { savesFrozen = true; pendingSaves.clear(); clearTimeout(saveTimer); }
window.addEventListener('pagehide', flushSaves);
window.addEventListener('beforeunload', flushSaves);
document.addEventListener('visibilitychange', () => { if (document.hidden) flushSaves(); });
// nach dem Zusammenführen den Arbeitsspeicher aus dem gespeicherten Stand neu laden, damit
// eine Antwort währenddessen den zusammengeführten Stand nicht überschreibt
function reloadStateFromStorage() {
  try {
    Object.keys(scores).forEach(k => delete scores[k]); Object.assign(scores, loadScores());
    lifetime = null; loadLifetime();
    grammarSrs = null; loadGrammarSrs();
    bookmarkedWords = loadBookmarks();
    daylogMem = null; fehlMem = null;
    // Tagesziel und „Oft falsch“-Schwelle können beim Zusammenführen neu hinzukommen
    { const v = parseInt(localStorage.getItem(DAY_GOAL_KEY), 10); if (v > 0) dayGoal = v; }
    { const v = Number(localStorage.getItem(HARD_MIN_KEY)); if (HARD_MINS.includes(v)) hardMin = v; }
    loadDuePortion();
  } catch (e) {}
}
function saveLifetime() {
  deferSave(LIFETIME_KEY, () => { if (lifetime) storeState(LIFETIME_KEY, lifetime); });
}
function lifeNote(map, id, ok, box, ohneTag) {
  if (!ohneTag) dayNote(ok);
  const e = map[id] || (map[id] = { c: 0, w: 0, mb: 0, l: 0 });
  const fehler = lifeFehler(e);
  e.f = ok ? Math.max(0, fehler - 1) : fehler + 1;
  if (ok) e.c++; else e.w++;
  e.mb = Math.max(e.mb, box);
  const now = Date.now();
  if (ok && !e.l) e.l = now;
  e.z = now;
  // Wiederholungsstufe: nur mit Abstand (LIFE_STEP_DAYS), bis 5
  if (ok) {
    if ((e.d || 0) < LIFE_RUNS_MAX && now >= lifeNextDue(e)) { e.d = (e.d || 0) + 1; e.dd = now; }
  } else if (lifeDemote && e.d > 0 && now - (e.dw || 0) >= LIFE_DAY_MS) {
    e.d--; e.dd = now; e.dw = now;   // Abstand zur nächsten Stufe läuft ab jetzt
  }
  saveLifetime();
}

// ── Startseite „Heute“ ──────────────────────────────────────────
// Tagesprotokoll: je Tag Antworten und richtige (für Wochenverlauf und „Tage in Folge“)
const DAYLOG_KEY = 'vokabeltrainer-daylog';
const VIEW_TIMES_KEY = 'vokabeltrainer-view-times';
// Kalendertag vor n Tagen (mittags) – nicht „jetzt minus n × 24 Stunden“: nach der Zeitumstellung
// trifft das kurz vor Mitternacht sonst einen Tag doppelt und überspringt einen anderen
function daysAgo(n, from) { const d = from ? new Date(from) : new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate() - n, 12); }
function dayKey(d) { d = d || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
function cleanDaylog(x) {
  const out = {};
  if (x && typeof x === 'object' && !Array.isArray(x)) Object.keys(x).forEach(k => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !Array.isArray(x[k])) return;
    const a = Math.max(0, Math.round(Number(x[k][0]) || 0)), r = Math.min(a, Math.max(0, Math.round(Number(x[k][1]) || 0)));
    if (a) out[k] = [a, r];
  });
  return out;
}
let daylogMem = null;   // nur gesetzt, solange eine Änderung noch nicht geschrieben ist
function loadDaylog() {
  if (daylogMem && pendingSaves.has(DAYLOG_KEY)) return cleanDaylog(daylogMem);
  try { return cleanDaylog(JSON.parse(localStorage.getItem(DAYLOG_KEY) || '{}')); } catch (e) { return {}; }
}
function dayNote(ok) {
  const log = loadDaylog(), k = dayKey(), e = log[k] || [0, 0];
  e[0]++; if (ok) e[1]++; log[k] = e;
  try { dayStatNote(ok); } catch (err) {}
  const keys = Object.keys(log).sort(); keys.slice(0, Math.max(0, keys.length - 400)).forEach(x => delete log[x]);
  daylogMem = log;
  deferSave(DAYLOG_KEY, () => { localStorage.setItem(DAYLOG_KEY, JSON.stringify(daylogMem || log)); daylogMem = null; });
}
// Tagesstatistik (15.11.): Antworten je Bereich (Vokabeln, Grammatik, Hören, Texte) und ungefähre Lernzeit.
// Lernzeit = Abstände zwischen zwei Antworten bis 5 Minuten (längere Pausen zählen 15 s). Nur auf diesem Gerät.
const DAYSTATS_KEY = 'vokabeltrainer-daystats';
function cleanDaystats(x) {
  const out = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  const zahl = v => Math.max(0, Math.round(Number(v) || 0));
  Object.keys(x).forEach(k => {
    if (k === 'last') { out.last = zahl(x.last); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k) || !x[k] || typeof x[k] !== 'object' || Array.isArray(x[k])) return;
    const d = { ms: zahl(x[k].ms) };
    LERN_ANSICHTEN.forEach(v => { const e = x[k][v]; if (Array.isArray(e)) { const a = zahl(e[0]); if (a) d[v] = [a, Math.min(a, zahl(e[1]))]; } });
    out[k] = d;
  });
  return out;
}
function loadDaystats() { try { return cleanDaystats(JSON.parse(localStorage.getItem(DAYSTATS_KEY) || '{}')); } catch (e) { return {}; } }
function dayStatNote(ok) {
  const v = LERN_ANSICHTEN.includes(appView) ? appView : 'vocab';
  const st = loadDaystats(), k = dayKey(), now = Date.now();
  const d = st[k] || (st[k] = { ms: 0 });
  const e = d[v] || (d[v] = [0, 0]); e[0]++; if (ok) e[1]++;
  const gap = now - (st.last || 0);
  d.ms += gap >= 0 && gap < 300000 ? gap : 15000;
  st.last = now;
  const tage = Object.keys(st).filter(x => x !== 'last').sort(); tage.slice(0, Math.max(0, tage.length - 60)).forEach(x => delete st[x]);
  try { localStorage.setItem(DAYSTATS_KEY, JSON.stringify(st)); } catch (err) {}
}
// Zusammenführen (Sicherung, GitHub): je Tag und Bereich das Höhere, Lernzeit das Höhere
function mergeDaystats(aRaw, bRaw) {
  let a, b; try { a = cleanDaystats(JSON.parse(aRaw || '{}')); } catch (e) { a = {}; }
  try { b = JSON.parse(bRaw); } catch (e) { return null; }
  if (!b || typeof b !== 'object' || Array.isArray(b)) return null;
  b = cleanDaystats(b);
  const out = Object.assign({}, a);
  Object.keys(b).forEach(k => {
    if (k === 'last') { out.last = Math.max(a.last || 0, b.last); return; }
    const x = out[k] || { ms: 0 }, y = b[k], z = { ms: Math.max(x.ms || 0, y.ms || 0) };
    LERN_ANSICHTEN.forEach(v => { const p = x[v] || [0, 0], q = y[v] || [0, 0]; const n = p[0] >= q[0] ? p : q; if (n[0]) z[v] = n.slice(); });
    out[k] = z;
  });
  const tage = Object.keys(out).filter(x => x !== 'last').sort(); tage.slice(0, Math.max(0, tage.length - 60)).forEach(x => delete out[x]);
  return JSON.stringify(out);
}
// „ca. 1 h 10 min“
function fmtDauer(ms) {
  const min = Math.round((ms || 0) / 60000);
  if (min < 1) return 'unter 1 min';
  return 'ca. ' + (min >= 60 ? Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) + ' min' : '') : min + ' min');
}
const BEREICH_NAME = { vocab: 'Vokabeln', grammar: 'Grammatik', listening: 'Hören', reading: 'Texte' };
function dayStatTeile(d) { return d ? LERN_ANSICHTEN.filter(v => d[v]).map(v => ({ v, a: d[v][0], r: d[v][1] })) : []; }
function mergeDaylog(aRaw, bRaw) {
  let a = {}, b = {}; try { a = cleanDaylog(JSON.parse(aRaw || '{}')); } catch (e) {} try { b = cleanDaylog(JSON.parse(bRaw || '{}')); } catch (e) {}
  const out = Object.assign({}, a);
  Object.entries(b).forEach(([k, v]) => { const o = out[k] || [0, 0]; out[k] = [Math.max(o[0], v[0]), Math.max(o[1], v[1])]; });
  return JSON.stringify(out);
}
const LERN_ANSICHTEN = ['vocab', 'grammar', 'listening', 'reading'];
function noteLearnView(view) {
  if (!LERN_ANSICHTEN.includes(view)) return;
  let t = {}; try { t = JSON.parse(localStorage.getItem(VIEW_TIMES_KEY) || '{}') || {}; } catch (e) {}
  t[view] = Date.now(); t.last = view;
  try { localStorage.setItem(VIEW_TIMES_KEY, JSON.stringify(t)); } catch (e) {}
}
function viewTimes() {
  let t = {}; try { t = JSON.parse(localStorage.getItem(VIEW_TIMES_KEY) || '{}') || {}; } catch (e) {}
  const out = { last: LERN_ANSICHTEN.includes(t.last) ? t.last : 'vocab' };
  LERN_ANSICHTEN.forEach(v => { const n = Number(t[v]); out[v] = Number.isFinite(n) && n > 0 ? n : 0; });
  return out;
}

// ── Speicherformat 2 (30.11.2026, #241) ─────────────────────────
// Übungsstand (beide Richtungen), Grammatik-Lernstand und Gesamtstand werden kompakt gespeichert –
// im Speicher des Browsers, in der Sicherung und in lernstand.json. Im Arbeitsspeicher bleibt alles
// wie bisher (Objekte mit Feldnamen); umgewandelt wird nur beim Schreiben (packState) und Lesen
// (unpackState). Gelesen werden beide Formate, geschrieben nur noch Format 2:
//   Übungsstand  {"f":2,"e":{Wort:[richtig,falsch,Kasten,zuletzt(,nurGesehen(,Wortliste))]}}
//   Grammatik    {"f":2,"e":{Werkzeug:{Aufgabe:[…wie oben…]}}}
//   Gesamtstand  {"f":2,"v":{Wort:[c,w,mb,l,d,dd,z,dw(,f)]},"g":{Werkzeug:{…}},"ver":3,"run":1,"lv":{…}}
// Zeitpunkte in ganzen Sekunden ab 1.1.2025 (aufgerundet, damit nichts vor einem Zurücksetzen landet,
// das danach geübt wurde); Nullen am Ende fehlen. Ein Eintrag mit unbekannten Feldern bleibt als
// Objekt stehen, damit nichts verloren geht. Das alte Feld lr wird nicht mehr geschrieben.
const STATE_FORMAT = 2;
const STATE_T0 = Date.UTC(2025, 0, 1);
// neuer Schlüssel → alter Schlüssel (Format 1); alte Schlüssel werden beim Start übernommen und gelöscht.
// Eigene Namen, damit ein noch offener Tab mit der alten App-Fassung das neue Format nicht als leer liest
// und überschreibt – er schreibt weiter in die alten Schlüssel, die beim nächsten Start zusammengeführt werden.
const STATE_OLD_KEYS = { [SCORES_STORAGE_KEY]: 'vokabeltrainer-scores', [SCORES_DE_RU_KEY]: 'vokabeltrainer-scores-de-ru',
  [GRAMMAR_SRS_KEY]: 'vokabeltrainer-grammar-srs', [LIFETIME_KEY]: 'vokabeltrainer-lifetime' };
function stateNewKey(key) { return Object.keys(STATE_OLD_KEYS).find(k => STATE_OLD_KEYS[k] === key) || key; }
// 'srs' (Übungsstand einer Richtung) | 'grammar' | 'life' | null
function stateKind(key) {
  key = stateNewKey(key);
  return key === SCORES_STORAGE_KEY || key === SCORES_DE_RU_KEY ? 'srs' : key === GRAMMAR_SRS_KEY ? 'grammar' : key === LIFETIME_KEY ? 'life' : null;
}
function stEnc(t) { const n = Number(t); if (!(n > 0)) return 0; const v = Math.ceil((n - STATE_T0) / 1000); return v === 0 ? 1 : v; }
function stDec(v) { return typeof v === 'number' && Number.isFinite(v) && v !== 0 ? STATE_T0 + v * 1000 : 0; }
const stInt = v => Number.isInteger(v) && v >= 0;
const stTime = v => typeof v === 'number' && Number.isFinite(v) && v >= 0;
const stObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
function stMap(m, fn) { if (!stObj(m)) return m; const o = {}; Object.keys(m).forEach(k => { o[k] = fn(m[k]); }); return o; }
const SRS_PACK_FIELDS = ['correct', 'wrong', 'box', 'lastSeen', 'seenOnly', 'w'];
function packSrsEntry(e) {
  if (!stObj(e) || Object.keys(e).some(k => !SRS_PACK_FIELDS.includes(k))) return e;
  if (!stInt(e.correct) || !stInt(e.wrong) || !stInt(e.box) || !stTime(e.lastSeen)) return e;
  if (e.seenOnly !== undefined && e.seenOnly !== true) return e;
  if (e.w !== undefined && !(Array.isArray(e.w) && e.w.every(x => typeof x === 'string'))) return e;
  const a = [e.correct, e.wrong, e.box, stEnc(e.lastSeen)];
  if (e.seenOnly || e.w) a.push(e.seenOnly ? 1 : 0);
  if (e.w) a.push(e.w);
  return a;
}
function unpackSrsEntry(a) {
  if (!Array.isArray(a)) return a;
  const n = v => typeof v === 'number' ? v : 0;
  const e = { correct: n(a[0]), wrong: n(a[1]), box: n(a[2]), lastSeen: stDec(a[3]) };
  if (a[4] === 1) e.seenOnly = true;
  if (Array.isArray(a[5])) e.w = a[5].filter(x => typeof x === 'string');
  return e;
}
const LIFE_PACK_FIELDS = ['c', 'w', 'mb', 'l', 'd', 'dd', 'z', 'dw'];
const LIFE_PACK_TIMES = ['l', 'dd', 'z', 'dw'];
function packLifeEntry(e) {
  if (!stObj(e) || Object.keys(e).some(k => !LIFE_PACK_FIELDS.includes(k) && k !== 'f' && k !== 'lr')) return e;
  if (!LIFE_PACK_FIELDS.every(f => e[f] === undefined || (LIFE_PACK_TIMES.includes(f) ? stTime(e[f]) : stInt(e[f])))) return e;
  if (e.f !== undefined && !stInt(e.f)) return e;
  const a = LIFE_PACK_FIELDS.map(f => LIFE_PACK_TIMES.includes(f) ? stEnc(e[f]) : (e[f] || 0));
  if (e.f !== undefined) a.push(e.f);
  else while (a.length && a[a.length - 1] === 0) a.pop();
  return a;
}
function unpackLifeEntry(a) {
  if (!Array.isArray(a)) return a;
  const e = {};
  LIFE_PACK_FIELDS.forEach((f, i) => { e[f] = LIFE_PACK_TIMES.includes(f) ? stDec(a[i]) : (typeof a[i] === 'number' ? a[i] : 0); });
  if (a.length > 8) e.f = a[8];
  return e;
}
// Objekt (Format wie im Arbeitsspeicher) → Text in Format 2
function packState(kind, x) {
  if (!stObj(x)) return JSON.stringify(x === undefined ? null : x);
  if (kind === 'srs') return JSON.stringify({ f: STATE_FORMAT, e: stMap(x, packSrsEntry) });
  if (kind === 'grammar') return JSON.stringify({ f: STATE_FORMAT, e: stMap(x, m => stMap(m, packSrsEntry)) });
  if (kind === 'life') return JSON.stringify(Object.assign({ f: STATE_FORMAT }, x, { v: stMap(x.v, packLifeEntry), g: stMap(x.g, m => stMap(m, packLifeEntry)) }));
  return JSON.stringify(x);
}
// Text in Format 1 oder 2 → Objekt wie im Arbeitsspeicher (ungeprüft; null bei kaputtem Text)
function unpackState(kind, raw) {
  if (raw == null) return null;
  let x; try { x = JSON.parse(raw); } catch (e) { return null; }
  if (!stObj(x) || x.f !== STATE_FORMAT) return x;   // Format 1 (oder Fremdwert – das prüfen die Aufrufer)
  if (kind === 'srs') return stMap(stObj(x.e) ? x.e : {}, unpackSrsEntry);
  if (kind === 'grammar') return stMap(stObj(x.e) ? x.e : {}, m => stMap(m, unpackSrsEntry));
  if (kind === 'life') {
    const o = Object.assign({}, x); delete o.f;
    o.v = stMap(x.v, unpackLifeEntry); o.g = stMap(x.g, m => stMap(m, unpackLifeEntry));
    return o;
  }
  return x;
}
// Lesen und Schreiben eines Lernstand-Schlüssels (auch mit altem Schlüsselnamen aufrufbar)
function loadState(key) { key = stateNewKey(key); try { return unpackState(stateKind(key), localStorage.getItem(key)); } catch (e) { return null; } }
function storeState(key, x) { key = stateNewKey(key); localStorage.setItem(key, packState(stateKind(key), x)); }
// Text (Format 1 oder 2) neu in Format 2 schreiben; null = unlesbar
function stateRepack(key, raw) { const k = stateKind(key), x = unpackState(k, raw); return stObj(x) ? packState(k, x) : null; }
// Sicherung bzw. lernstand.json (Schlüssel → Text): alte Lernstand-Schlüssel in die neuen übernehmen
// (liegen beide vor, je Eintrag das Höhere wie beim Zusammenführen)
function normalizeStateData(data) {
  const out = Object.assign({}, data || {});
  Object.entries(STATE_OLD_KEYS).forEach(([nk, ok]) => {
    const alt = out[ok]; delete out[ok];
    if (typeof alt !== 'string') return;
    const m = typeof out[nk] === 'string' ? mergeBackupValue(nk, out[nk], alt) : stateRepack(nk, alt);
    if (m != null) out[nk] = m;
  });
  return out;
}
// Wörter mit Lernstand in einer Sicherung bzw. lernstand.json (beide Richtungen, beide Formate)
function stateWordCount(data) {
  const d = normalizeStateData(data);
  const keys = k => { const x = typeof d[k] === 'string' ? unpackState('srs', d[k]) : null; return stObj(x) ? Object.keys(x) : []; };
  return new Set([...keys(SCORES_STORAGE_KEY), ...keys(SCORES_DE_RU_KEY)]).size;
}
// Einmalig je Gerät (und erneut, falls ein alter Tab weiter in die alten Schlüssel geschrieben hat):
// alte Schlüssel ins Format 2 übernehmen und löschen. Unlesbare alte Werte bleiben unangetastet.
(function migrateStateFormat() {
  Object.entries(STATE_OLD_KEYS).forEach(([nk, ok]) => {
    try {
      const alt = localStorage.getItem(ok); if (alt === null) return;
      const neu = localStorage.getItem(nk);
      const m = neu !== null ? mergeBackupValue(nk, neu, alt) : stateRepack(nk, alt);
      if (m == null) return;
      localStorage.setItem(nk, m);
      localStorage.removeItem(ok);
    } catch (e) {}
  });
})();
