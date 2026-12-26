function sbHint(type, ctx, sb) {
  if (sb && sb.hint) return sb.hint;
  const h = SB_HINTS[type];
  return typeof h === 'function' ? h(ctx || {}) : (h || '');
}
// Auswahl nach demselben SRS wie die übrigen Werkzeuge: ungesehene zuerst,
// dann offene, sonst die ältesten.
// Zustand: Satzbau-Hilfen
const sbState = {
  currentId: null,
  help: 'blocks',
};
function sbItemId(i) { return i.type + '#' + SB_ITEMS.indexOf(i); }
// Zahl bei Besitz und Verneinung (19.11.): Singular · Plural · Beide; Stoffwörter nur im Singular.
// Seit 30.11. auch bei Ganzer Satz und Satz + Präposition: dort nur Sätze mit deutschem Pluralsatz (dePl),
// und bei den fertigen Sätzen (Dativ, Frage, Modal, Aufforderung, Rede): nur Sätze mit bestätigtem Pluralsatz (ruPl)
const SB_ZAHL_TYPEN = ['possession', 'negation', 'sentence', 'prepsentence', 'dative', 'question', 'modal', 'imperative', 'rede'];
function sbZahlAktiv(type) { return SB_ZAHL_TYPEN.includes(type); }
// Wörter, die beim Besitz nur einzeln Sinn ergeben („Er hat strenge Väter“) oder als Gericht gemeint sind (суп)
const SB_NUR_SG = new Set(['отец', 'суп']);
function sbPluralOk(i) {
  if (i.ru) return !!i.ruPl;
  return !!i.noun && !WG_MASS.has(i.noun) && !SB_NUR_SG.has(i.noun) && nounHas(i.noun, 'pl') && nounHas(i.noun, 'sg')
  && (i.type === 'negation' || !!i.dePl); }
function sbNumberFor(sb) {
  const n = sbZahlAktiv(wgState.type) ? (wgState.sbNumber || 'sg') : 'sg';
  if (n === 'sg' || !sbPluralOk(sb)) return 'sg';
  return n === 'pl' ? 'pl' : (Math.random() < 0.5 ? 'pl' : 'sg');
}
// deutscher Satz zu Ganzer Satz / Satz + Präposition nach Zeit und Zahl
function sbSatzDe(sb, zeitKey, number) {
  const pl = number === 'pl';
  return zeitKey === 'future' ? (pl ? sb.dePlFut : sb.deFut) : zeitKey === 'past' ? (pl ? sb.dePlPast : sb.dePast) : (pl ? sb.dePl : sb.de);
}
function setSbNumber(n) {
  wgState.sbNumber = n;
  saveToolSettings();
  ['sg', 'pl', 'both'].forEach(x => wgToggle('num-' + x, x === n));
  sbUnterSync();
  restartWordgroup();
}
function sbSrsKey() { return 'sb:' + wgState.type; }
function sbPick(type) {
  // Besitz und Verneinung teilen sich die Satzbausteine (у меня … / у меня нет …),
  // haben aber getrennte Lernstände.
  const poolType = (type === 'possession') ? 'negation' : type;
  let pool = SB_ITEMS.filter(i => i.type === poolType && (type !== 'possession' || i.owner));
  // Zukunft gibt es nur für Sätze mit deutscher Zukunftsform, Plural nur für zählbare Wörter (19.11.)
  if (wgState.tense === 'future' && (type === 'sentence' || type === 'prepsentence')) pool = pool.filter(i => i.deFut);
  // Dativ-Satz, Frage, Modalsatz: Vergangenheit/Zukunft nur bei Sätzen mit Zeitformen (30.11.)
  // Vorrang der Unterart-Schalter (22.12.): passt in den eingeschalteten Unterarten kein Satz zu Zeit und Zahl, wird erst die Zahl
  // (dann Singular), dann die Zeit (dann Präsens) gelockert – nie kommen ausgeschaltete Unterarten; die Schalter zeigen „kein Plural“/„nur Präsens“
  const zeitFilter = SB_ZEIT_FEST.includes(type) && wgState.tense !== 'present';
  const plFilter = sbZahlAktiv(type) && wgState.sbNumber === 'pl';
  const passt = (i, zeit, pl) => sbUnterAn(type, i) && (!zeit || sbZeitOk(i, wgState.tense)) && (!pl || sbPluralOk(i));
  let unter = [];
  for (const [zeit, pl] of [[zeitFilter, plFilter], [zeitFilter, false], [false, plFilter], [false, false]]) {
    unter = pool.filter(i => passt(i, zeit, pl));
    if (unter.length) { if (zeitFilter && !zeit) wgState.tense = 'present'; break; }
  }
  // ohne eingeschaltete Unterart (kann nicht vorkommen, die letzte bleibt an): wie früher nur nach Zeit und Zahl
  if (!unter.length) unter = pool.filter(i => (!zeitFilter || sbZeitOk(i, wgState.tense)) && (!plFilter || sbPluralOk(i)));
  if (unter.length) pool = unter;
  // jede eingeschaltete Unterart ungefähr gleich oft (21.12.): erst die bisher seltenste Unterart dieser Runde, dann darin
  // nach Lernstand – sonst kommen nur die Unterarten mit vielen oder ungesehenen Sätzen (z. B. nur у … нет)
  if (SB_UNTERARTEN[type]) {
    const arten = [...new Set(pool.map(i => sbUnterart(type, i)).filter(Boolean))];
    if (arten.length > 1) { const u = auswahlSeltenste(auswahlZaehler('sb'), 'u:' + type, arten); pool = pool.filter(i => sbUnterart(type, i) === u); }
  }
  const ids = pool.map(sbItemId);
  const nextId = progressNext(sbSrsKey(), ids, sbState.currentId);
  sbState.currentId = nextId;
  return pool.find(i => sbItemId(i) === nextId) || pool[0];
}
// ── Unterarten (4.12.): je Satzart mit mehreren Mustern ein Schalter pro Muster (Einstellungen → Unterarten) ──
// Zuordnung der Sätze nach ihrer Grundform-Zeile; ausgeschaltet gespeichert („dative.zustand,…“), damit neue Unterarten an sind.
// Die letzte eingeschaltete Unterart einer Satzart bleibt an.
const SB_UNTERARTEN = {
  dative: [['nravitsya', 'нравиться', 'Dativ + нравиться + Sache im Nominativ'], ['zustand', 'Zustandswort auf -о', 'Dativ + Zustandswort auf -о: Мне холодно'],
    ['modal', 'нужно/надо/можно/нельзя + Inf.', 'Dativ + нужно/надо/можно/нельзя + Infinitiv'], ['nuzhen', 'нужен + Sache', 'Dativ + нужен/нужна/нужно + Sache']],
  negation: [['ne', 'не + Verb', 'не vor dem Verb'], ['net', 'нет + Genitiv', 'нет + Genitiv: es gibt kein …'], ['ni', 'ни-Wörter', 'Doppelte Verneinung mit ни-Wörtern'], ['besitz', 'у … нет', 'Besitz verneint: у + Genitiv + нет + Genitiv']],
  question: [['w', 'W-Frage', 'Fragewort zuerst'], ['fall', 'Fragewort mit Fall', 'кому, кого, чем, о чём, с кем'], ['janein', 'Ja/Nein', 'Ja-/Nein-Frage'], ['fest', 'Feste Wendungen', 'Как тебя зовут?, Как дела?, Сколько тебе лет? …']],
  modal: [['hotet', 'хотеть', 'хотеть + Infinitiv'], ['moch', 'мочь', 'мочь + Infinitiv'], ['umet', 'уметь', 'уметь + Infinitiv'], ['dolzhen', 'должен', 'должен + Infinitiv']],
  imperative: [['bitte', 'Bitte/Befehl', 'meist vollendetes Verb'], ['verbot', 'Verbot', 'не + unvollendetes Verb'], ['davaj', 'давай', 'давай/давайте + мы-Form']],
  place: [['wo', 'wo?', 'в/на + Präpositiv'], ['wohin', 'wohin?', 'в/на + Akkusativ']],
  nebensatz: [['chtoby', 'чтобы', 'чтобы'], ['esli', 'если', 'если / если бы'], ['kogda', 'когда', 'когда'], ['hotya', 'хотя', 'хотя'], ['li', 'ли', 'ли (ob)'],
    ['potomu', 'потому что', 'потому что – weil'], ['kotory', 'который', 'который – Relativsatz']],
  gespraech: [['verst', 'Verständigung', 'Ich verstehe nicht, wiederholen Sie …'], ['bitte', 'Bitten', 'Höfliche Bitten und Entschuldigungen'], ['meinung', 'Meinung', 'Zustimmen, widersprechen, einschätzen'],
    ['gespraech', 'Gespräch führen', 'Nachfragen, verabreden, verabschieden'], ['unterwegs', 'Unterwegs', 'Orientierung und Befinden']],
  rede: [['chto', 'что', 'Aussage: сказал, что …'], ['frage', 'Fragewort', 'спросил, где / когда / почему …'], ['li', 'ли', 'Ja-Nein-Frage: спросил, … ли …'], ['chtoby', 'чтобы', 'Aufforderung, Bitte: сказал / попросил, чтобы …']],
};
const SB_FRAGEWOERTER = new Set(['где', 'что', 'кто', 'когда', 'почему', 'куда', 'откуда', 'сколько', 'как', 'чей', 'какой', 'о чём', 'с кем']);
function sbUnterart(type, i) {
  const parts = (i.parts || '').split(' + '), ru = (typeof i.ru === 'object' && i.ru ? i.ru.present : i.ru) || '';
  const erstes = ru.split(/[ ,]/)[0].toLowerCase();
  switch (type) {
    case 'dative': {
      if (parts.includes('нравиться')) return 'nravitsya';
      const k = parts.findIndex(x => /^(нужно|надо|можно|нельзя|нужен|нужна|нужны)$/.test(x));
      if (k < 0) return 'zustand';
      return /^(нужно|надо|можно|нельзя)$/.test(parts[k]) && /(ть|ти|чь)( |$)/.test(parts[k + 1] || '') ? 'modal' : 'nuzhen';
    }
    case 'negation':
      if (i.owner) return 'besitz';
      if (parts.includes('нет')) return 'net';
      return parts.some(x => /^ни(кто|что|чего|когда|где|куда|какой)$/.test(x)) ? 'ni' : 'ne';
    case 'question':
      if (/^(Как тебя зовут|Сколько времени|Как дела|Что случилось|Сколько тебе лет|Как пройти к вокзалу)$/.test(ru)) return 'fest';
      // Präposition + gebeugtes Fragewort als ein Baustein (о чём, с кем, о ком, у кого, с чем – 23.12.)
      if (/^(о|об|с|у|к|за|про|без|для) (ком|кем|кого|кому|чём|чем|чего|чему)$/.test(parts[0])) return 'fall';
      if (!SB_FRAGEWOERTER.has(parts[0])) return 'janein';
      // gebeugtes Fragewort: кто → кому/кого, что → чем
      return parts[0] === 'о чём' || parts[0] === 'с кем' || ((parts[0] === 'кто' || parts[0] === 'что') && erstes !== parts[0]) ? 'fall' : 'w';
    case 'modal': {
      const v = (parts[1] || '').replace(/^не /, '');
      return { 'хотеть': 'hotet', 'мочь': 'moch', 'уметь': 'umet', 'должен': 'dolzhen' }[v] || null;
    }
    case 'imperative': return erstes === 'не' ? 'verbot' : /^давай/.test(erstes) ? 'davaj' : 'bitte';
    case 'place': return i.wohin ? 'wohin' : 'wo';
    case 'nebensatz': {
      // Bindewort am Satzanfang oder nach einem Komma
      const bw = w => new RegExp('(^|, )' + w + '[ ,]', 'i').test(ru);
      return /чтобы/.test(ru) ? 'chtoby' : /потому что/.test(ru) ? 'potomu' : /котор/.test(ru) ? 'kotory' : bw('если') ? 'esli'
        : bw('когда') ? 'kogda' : bw('хотя') ? 'hotya' : / ли /.test(ru) ? 'li' : null;
    }
    case 'gespraech': return i.u || null;
    case 'rede': return / ли /.test(ru) ? 'li' : /чтобы/.test(ru) ? 'chtoby' : /, что /.test(ru) ? 'chto' : 'frage';
    default: return null;
  }
}
function sbUnterAusListe() { return (wgState.sbUnterAus || '').split(',').filter(Boolean); }
function sbUnterAn(type, i) {
  if (!SB_UNTERARTEN[type]) return true;
  const u = sbUnterart(type, i);
  return !u || !sbUnterAusListe().includes(type + '.' + u);
}
function sbUnterKlick(type, u) {
  const aus = sbUnterAusListe(), key = type + '.' + u, k = aus.indexOf(key);
  if (k >= 0) aus.splice(k, 1);
  else {
    // die letzte eingeschaltete Unterart einer Satzart bleibt an
    const an = SB_UNTERARTEN[type].filter(([x]) => !aus.includes(type + '.' + x));
    if (an.length <= 1) return;
    aus.push(key);
  }
  wgState.sbUnterAus = aus.join(',');
  saveToolSettings(); sbUnterSync(); restartWordgroup();
}
// Zeile „Unterarten“ für die gewählte(n) Satzart(en) aufbauen; Kurzfassung „ohne …“
function sbZeitOk(i, z) { return z === 'present' || (typeof i.ru === 'object' && !!i.ru[z]); }
// Hinweis am Unterart-Schalter: „kein Plural“ bei Zahl Plural ohne Pluralsatz, „nur Präsens“ wenn die gewählten Zeiten (Einzeln: die Zeit,
// Auswahl: die Zeiten dieser Satzart) nur Vergangenheit/Zukunft sind und die Unterart dort keinen Satz hat (22.12.)
function sbUnterHinweis(t, u) {
  // wie die Lockerung in sbPick: erst die Zahl, dann die Zeit (22.12.)
  const saetze = SB_ITEMS.filter(i => i.type === t && sbUnterart(t, i) === u);
  const pl = sbZahlAktiv(t) && wgState.sbNumber === 'pl';
  const zeiten = !SB_ZEIT_FEST.includes(t) ? ['present'] : sbAuswahlAn() ? (sbSelLesen()[t] || ['present']) : [wgState.tense || 'present'];
  const inZeit = i => zeiten.some(z => sbZeitOk(i, z));
  if (pl && !saetze.some(i => inZeit(i) && sbPluralOk(i))) return saetze.some(inZeit) ? 'kein Plural' : 'nur Präsens';
  if (!saetze.some(inZeit)) return 'nur Präsens';
  return '';
}
function sbUnterSync() {
  const row = document.getElementById('sb-unter-row'), sw = document.getElementById('sb-unter-switcher');
  if (!row || !sw) return;
  const typen = (sbAuswahlAn() ? Object.keys(sbSelLesen()) : [wgState.type]).filter(t => SB_UNTERARTEN[t]);
  row.style.display = typen.length ? '' : 'none';
  const aus = sbUnterAusListe(), ohne = [];
  sw.innerHTML = typen.map(t => (typen.length > 1 ? '<span class="sb-unter-typ">' + htmlEsc(SB_TYP_NAME[t]) + '</span>' : '')
    + SB_UNTERARTEN[t].map(([u, name, title]) => {
      const an = !aus.includes(t + '.' + u); if (!an) ohne.push(name);
      // Zahl „Plural“ (22.12.): Unterarten ohne Pluralsätze ausgegraut mit Hinweis – sie kommen dann nicht dran
      const hinweis = sbUnterHinweis(t, u);
      return '<button type="button" class="mode-btn' + (an ? ' active' : '') + (hinweis ? ' sb-unter-keinpl' : '') + '" id="sb-unter-' + t + '-' + u + '" aria-pressed="' + an
        + '" title="' + htmlEsc(title + (hinweis === 'kein Plural' ? ' – keine Sätze im Plural' : hinweis ? ' – Sätze nur im Präsens' : '')) + '"' + (hinweis ? ' style="opacity:.45"' : '')
        + ' onclick="sbUnterKlick(\'' + t + '\', \'' + u + '\')">' + htmlEsc(name) + (hinweis ? ' <small>· ' + hinweis + '</small>' : '') + '</button>';
    }).join('')).join('');
  sw.dataset.sumtext = ohne.length ? 'ohne ' + ohne.join(', ') : '';
  if (typeof updateGtSettingsSummary === 'function') updateGtSettingsSummary();
}
// „X von N gelernt" für die Kopfzeile des Satzbau-Werkzeugs
function sbLearnedCount(store) {
  const all = store || loadGrammarSrs();
  let done = 0;
  SB_ITEMS.forEach(i => {
    const e = (all['sb:' + i.type] || {})[sbItemId(i)];
    if (srsDone(e)) done++;
  });
  return done;
}

function setWgType(t) {
  wgState.type = t;
  saveToolSettings();
  ['adjnoun','detnoun','numadjnoun','prepphrase','sentence','prepsentence','possession','negation','dative','question','modal','imperative'].forEach(x => {
    const b = document.getElementById(wgId('type-' + x));
    if (b) b.classList.toggle('active', x === t);
  });
  // Numerus-Umschalter nur bei Nominalphrasen; Kasusfilter nur wo der Kasus frei ist
  // Numerus nur dort, wo er wirklich wirkt: Begleiter sind nur im Singular
  // hinterlegt, Zahl+Adj+Subst bestimmt die Formen selbst.
  const numSwitcher = wgEl('num-switcher');
  const hasNumber = (t === 'adjnoun' || t === 'prepphrase');
  if (numSwitcher) numSwitcher.style.display = hasNumber ? '' : 'none';
  const tenseSwitcher = wgEl('tense-switcher');
  // Zeitstufen gibt es für Satz, Satz mit Präposition, Besitz, Verneinung, Dativ-Satz, Frage und Modalsatz
  const mitZeit = SB_ZEIT_TYPEN.includes(t);
  if (tenseSwitcher) tenseSwitcher.style.display = mitZeit ? '' : 'none';
  // Zukunft bei allen Satzarten mit Zeit
  const futureBtn = document.getElementById('sb-tense-future');
  const mitZukunft = mitZeit;
  // Zahl bei allen Satzarten außer Ort / Richtung und Nebensatz
  const sbZahl = document.getElementById('sb-num-field');
  if (sbZahl) sbZahl.style.display = sbZahlAktiv(t) ? '' : 'none';
  ['sg', 'pl', 'both'].forEach(x => wgToggle('num-' + x, x === (wgState.sbNumber || 'sg')));
  if (futureBtn) futureBtn.style.display = mitZukunft ? '' : 'none';
  if (!mitZukunft && wgState.tense === 'future') wgState.tense = 'present';
  if (!mitZeit && wgState.tense !== 'present') wgState.tense = 'present';
  wgToggle('tense-present', wgState.tense === 'present');
  wgToggle('tense-past', wgState.tense === 'past');
  wgToggle('tense-future', wgState.tense === 'future');
  const caseSelect = wgEl('case-switcher');
  // Kasusfilter nur bei adjnoun/detnoun sinnvoll (sonst bestimmt Präp./Zahl/Verb den Kasus)
  if (caseSelect) caseSelect.style.display = (t === 'adjnoun' || t === 'detnoun') ? '' : 'none';
  if (wgState.tool === 'sentence') { sbSyncTypeInfo(); sbUnterSync(); }
  if (sbAuswahlAn()) sbAuswahlSync();
  if (wgAuswahlAn()) wgAuswahlSync();
  restartWordgroup();
}
function setWgAnswerMode(m) {
  wgState.answerMode = m;
  saveToolSettings();
  wgToggle('ansmode-type', m === 'type');
  wgToggle('ansmode-click', m === 'click');
  restartWordgroup();
}

function openWordgroup() {
  wgState.tool = 'wordgroup';
  if (!WG_PHRASE_TYPES.includes(wgState.type)) wgState.type = 'adjnoun';
  if (!wgState.pairs) wgState.pairs = buildWordgroupPairs();
  wgState.done = 0; wgState.correct = 0;
  // Weitere Einstellungen beim Öffnen des Werkzeugs zugeklappt (3.12.)
  const weitere = document.getElementById('wg-weitere'); if (weitere) weitere.open = false;
  setWgType(wgState.type);
  showGrammarPanel('wordgroup');
}
function openSentenceBuild() {
  wgState.tool = 'sentence';
  if (!WG_SENTENCE_TYPES.includes(wgState.type)) wgState.type = 'sentence';
  if (!wgState.pairs) wgState.pairs = buildWordgroupPairs();
  wgState.done = 0; wgState.correct = 0;
  // Weitere Einstellungen beim Öffnen des Werkzeugs zugeklappt (3.12.)
  const weitere = document.getElementById('sb-weitere'); if (weitere) weitere.open = false;
  applySbArt();
  setWgType(wgState.type);
  showGrammarPanel('sentencebuild');
}
function toggleDictationInfo() {
  const el = document.getElementById('dictation-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
function toggleHoertrainerInfo() {
  const el = document.getElementById('hoertrainer-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
// ── Satzbau „Auswahl“ (19.11.): mehrere Satzarten, je Satzart eigene Zeiten ──
// Klick auf eine neue Satzart: kommt mit allen Zeiten dazu und wird angetippt; Klick auf eine gewählte,
// nicht angetippte: wird angetippt (Zeile „Zeit“ zeigt ihre Zeiten); zweiter Klick: abgewählt.
// Klick auf eine Zeit: für die angetippte Satzart dazu oder ab. Je eine Satzart und eine Zeit bleiben immer.
// Zeiten seit 30.11. auch bei Dativ-Satz, Frage und Modalsatz (dort nur Sätze mit Zeitformen, ru als { present, past, future })
const SB_ZEIT_TYPEN = ['sentence', 'prepsentence', 'possession', 'negation', 'dative', 'question', 'modal'];
const SB_ZEIT_FEST = ['dative', 'question', 'modal'];
const SB_ZEITEN = ['present', 'past', 'future'];
const SB_TYP_NAME = { sentence: 'Ganzer Satz', prepsentence: 'Satz + Präposition', possession: 'Besitz', negation: 'Verneinung',
  dative: 'Dativ-Satz', question: 'Frage', modal: 'Modalsatz', imperative: 'Aufforderung', place: 'Ort / Richtung', nebensatz: 'Nebensatz', rede: 'Indirekte Rede', gespraech: 'Gesprächssätze' };
const SB_ZEIT_NAME = { present: 'Präsens', past: 'Vergangenheit', future: 'Zukunft' };
const SB_ZEIT_KURZ = { present: 'Präs.', past: 'Verg.', future: 'Zuk.' };
function sbSelLesen() {
  const sel = {};
  (wgState.sbSel || '').split(';').forEach(t => {
    const [typ, z] = t.split(':');
    if (!WG_SENTENCE_TYPES.includes(typ)) return;
    const zeiten = SB_ZEIT_TYPEN.includes(typ) ? (z || '').split(',').filter(x => SB_ZEITEN.includes(x)) : ['present'];
    sel[typ] = zeiten.length ? zeiten : ['present'];
  });
  return sel;
}
function sbSelSchreiben(sel) { wgState.sbSel = Object.entries(sel).map(([t, z]) => t + ':' + z.join(',')).join(';'); }
function sbAlleZeiten(typ) { return SB_ZEIT_TYPEN.includes(typ) ? [...SB_ZEITEN] : ['present']; }
function sbAuswahlAn() { return wgState.tool === 'sentence' && wgState.sbAuswahl; }
function toggleSbAuswahl() {
  wgState.sbAuswahl = !wgState.sbAuswahl;
  if (wgState.sbAuswahl) {
    let sel = sbSelLesen();
    if (!Object.keys(sel).length) sel = { [wgState.type]: SB_ZEIT_TYPEN.includes(wgState.type) ? [wgState.tense] : ['present'] };
    if (!sel[wgState.type]) sel[wgState.type] = SB_ZEIT_TYPEN.includes(wgState.type) ? [wgState.tense] : ['present'];
    sbSelSchreiben(sel); wgState.sbFocus = wgState.type;
    saveToolSettings(); sbAuswahlSync(); restartWordgroup();
  } else {
    const sel = sbSelLesen(), f = sel[wgState.sbFocus] ? wgState.sbFocus : Object.keys(sel)[0] || 'sentence';
    wgState.tense = (sel[f] || ['present'])[0];
    saveToolSettings();
    document.getElementById('sb-auswahl-toggle').setAttribute('aria-pressed', 'false');
    document.getElementById('sb-type-switcher').querySelectorAll('.mode-btn').forEach(b => { b.classList.remove('sb-fokus'); delete b.dataset.sum; });
    const tsw = document.getElementById('sb-tense-switcher'); if (tsw) delete tsw.dataset.sumskip;
    setWgType(f);
  }
}
function sbTypeClick(t) {
  if (!sbAuswahlAn()) return setWgType(t);
  const sel = sbSelLesen();
  if (!sel[t]) { sel[t] = sbAlleZeiten(t); wgState.sbFocus = t; }
  else if (wgState.sbFocus !== t) wgState.sbFocus = t;
  else if (Object.keys(sel).length > 1) { delete sel[t]; wgState.sbFocus = Object.keys(sel).pop(); }
  sbSelSchreiben(sel); saveToolSettings(); sbAuswahlSync(); restartWordgroup();
}
function sbTenseClick(z) {
  if (!sbAuswahlAn()) return setWgTense(z);
  const sel = sbSelLesen(), f = wgState.sbFocus;
  if (!sel[f] || !SB_ZEIT_TYPEN.includes(f)) return;
  const i = sel[f].indexOf(z);
  if (i < 0) sel[f] = SB_ZEITEN.filter(x => x === z || sel[f].includes(x));
  else if (sel[f].length > 1) sel[f].splice(i, 1);
  sbSelSchreiben(sel); saveToolSettings(); sbAuswahlSync(); restartWordgroup();
}
// Knöpfe, Zeile „Zeit“, Zahl und Kurzfassung nach der Auswahl stellen
function sbAuswahlSync() {
  const an = sbAuswahlAn(), tg = document.getElementById('sb-auswahl-toggle');
  if (tg) tg.setAttribute('aria-pressed', an ? 'true' : 'false');
  if (!an) return;
  const sel = sbSelLesen();
  if (!sel[wgState.sbFocus]) wgState.sbFocus = Object.keys(sel)[0];
  const f = wgState.sbFocus;
  WG_SENTENCE_TYPES.forEach(t => {
    const b = document.getElementById('sb-type-' + t); if (!b) return;
    b.classList.toggle('active', !!sel[t]);
    b.classList.toggle('sb-fokus', t === f);
    b.setAttribute('aria-pressed', sel[t] ? 'true' : 'false');
    if (sel[t] && SB_ZEIT_TYPEN.includes(t)) b.dataset.sum = SB_TYP_NAME[t] + (sel[t].length === 3 ? '' : ' (' + sel[t].map(z => SB_ZEIT_KURZ[z]).join(', ') + ')');
    else delete b.dataset.sum;
  });
  const tsw = document.getElementById('sb-tense-switcher');
  if (tsw) { tsw.dataset.sumskip = '1'; tsw.style.display = SB_ZEIT_TYPEN.includes(f) ? '' : 'none'; }
  const fut = document.getElementById('sb-tense-future'); if (fut) fut.style.display = '';
  SB_ZEITEN.forEach(z => wgToggle('tense-' + z, SB_ZEIT_TYPEN.includes(f) && sel[f].includes(z)));
  const zahl = document.getElementById('sb-num-field');
  if (zahl) zahl.style.display = SB_ZAHL_TYPEN.some(t => sel[t]) ? '' : 'none';
  ['sg', 'pl', 'both'].forEach(x => wgToggle('num-' + x, x === (wgState.sbNumber || 'sg')));
  const cs = wgEl('case-switcher'); if (cs) cs.style.display = 'none';
  document.querySelectorAll('#sentencebuild-info-panel .sb-type-info').forEach(d => { d.hidden = d.dataset.sbtype !== f; });
  sbUnterSync();
}
// nächste Kombination für eine Aufgabe: Satzart nach Zufall, dann eine ihrer Zeiten (Plural nur wo möglich)
// Gleich oft (29.11.): in einer Runde kommt jede gewählte Art (und je Art jede gewählte Zeit bzw. Zahl) ungefähr gleich oft –
// gezogen wird zufällig unter den bisher seltensten. Zähler je Werkzeug, neu bei jedem Rundenbeginn.
const AUSWAHL_ZAEHLER = {};
function auswahlZaehler(id) {
  const R = GT_RUNDEN[id];
  if (!AUSWAHL_ZAEHLER[id] || !R || R.rs.n === 0) AUSWAHL_ZAEHLER[id] = {};
  return AUSWAHL_ZAEHLER[id];
}
function auswahlSeltenste(z, schluessel, liste) {
  const k = x => schluessel + '|' + x, min = Math.min(...liste.map(x => z[k(x)] || 0));
  const wahl = wgRand(liste.filter(x => (z[k(x)] || 0) === min));
  z[k(wahl)] = (z[k(wahl)] || 0) + 1;
  return wahl;
}
function sbAuswahlZiehen() {
  const sel = sbSelLesen(), typen = Object.keys(sel);
  if (!typen.length) return;
  const z = auswahlZaehler('sb'), t = auswahlSeltenste(z, '', typen);
  wgState.type = t;
  wgState.tense = SB_ZEIT_TYPEN.includes(t) ? auswahlSeltenste(z, t, sel[t]) : 'present';
}
// ── Wortgruppen „Auswahl“ (19.11.): wie im Satzbau, statt der Zeiten die Zahl je Art ──
const WG_ZAHL_TYPEN = ['adjnoun', 'prepphrase'];
const WG_ZAHLEN = ['sg', 'pl'];
const WG_TYP_NAME = { adjnoun: 'Adj + Subst', detnoun: 'Begleiter + Subst', numadjnoun: 'Zahl + Adj + Subst', prepphrase: 'Präposition' };
const WG_ZAHL_NAME = { sg: 'Singular', pl: 'Plural' };
function wgAuswahlAn() { return wgState.tool === 'wordgroup' && wgState.wgAuswahl; }
function wgSelLesen() {
  const sel = {};
  (wgState.wgSel || '').split(';').forEach(t => {
    const [typ, z] = t.split(':');
    if (!WG_PHRASE_TYPES.includes(typ)) return;
    const zahlen = WG_ZAHL_TYPEN.includes(typ) ? (z || '').split(',').filter(x => WG_ZAHLEN.includes(x)) : ['sg'];
    sel[typ] = zahlen.length ? zahlen : ['sg'];
  });
  return sel;
}
function wgSelSchreiben(sel) { wgState.wgSel = Object.entries(sel).map(([t, z]) => t + ':' + z.join(',')).join(';'); }
function wgAlleZahlen(typ) { return WG_ZAHL_TYPEN.includes(typ) ? [...WG_ZAHLEN] : ['sg']; }
function toggleWgAuswahl() {
  wgState.wgAuswahl = !wgState.wgAuswahl;
  if (wgState.wgAuswahl) {
    const sel = wgSelLesen(), t = WG_PHRASE_TYPES.includes(wgState.type) ? wgState.type : 'adjnoun';
    if (!sel[t]) sel[t] = WG_ZAHL_TYPEN.includes(t) ? [wgState.number === 'pl' ? 'pl' : 'sg'] : ['sg'];
    wgSelSchreiben(sel); wgState.wgFocus = t;
    saveToolSettings(); wgAuswahlSync(); restartWordgroup();
  } else {
    const sel = wgSelLesen(), f = sel[wgState.wgFocus] ? wgState.wgFocus : Object.keys(sel)[0] || 'adjnoun';
    wgState.number = (sel[f] || ['sg'])[0];
    saveToolSettings();
    document.getElementById('wg-auswahl-toggle').setAttribute('aria-pressed', 'false');
    document.getElementById('wg-type-switcher').querySelectorAll('.mode-btn').forEach(b => { b.classList.remove('sb-fokus'); delete b.dataset.sum; });
    const nsw = document.getElementById('wg-num-switcher'); if (nsw) delete nsw.dataset.sumskip;
    wgToggle('num-btn-sg', wgState.number === 'sg'); wgToggle('num-btn-pl', wgState.number === 'pl');
    setWgType(f);
  }
}
function wgTypeKlick(t) {
  if (!wgAuswahlAn()) return setWgType(t);
  const sel = wgSelLesen();
  if (!sel[t]) { sel[t] = wgAlleZahlen(t); wgState.wgFocus = t; }
  else if (wgState.wgFocus !== t) wgState.wgFocus = t;
  else if (Object.keys(sel).length > 1) { delete sel[t]; wgState.wgFocus = Object.keys(sel).pop(); }
  wgSelSchreiben(sel); saveToolSettings(); wgAuswahlSync(); restartWordgroup();
}
function wgNumKlick(n) {
  if (!wgAuswahlAn()) return setWgNumber(n);
  const sel = wgSelLesen(), f = wgState.wgFocus;
  if (!sel[f] || !WG_ZAHL_TYPEN.includes(f)) return;
  const i = sel[f].indexOf(n);
  if (i < 0) sel[f] = WG_ZAHLEN.filter(x => x === n || sel[f].includes(x));
  else if (sel[f].length > 1) sel[f].splice(i, 1);
  wgSelSchreiben(sel); saveToolSettings(); wgAuswahlSync(); restartWordgroup();
}
function wgAuswahlSync() {
  const an = wgAuswahlAn(), tg = document.getElementById('wg-auswahl-toggle');
  if (tg) tg.setAttribute('aria-pressed', an ? 'true' : 'false');
  if (!an) return;
  const sel = wgSelLesen();
  if (!sel[wgState.wgFocus]) wgState.wgFocus = Object.keys(sel)[0];
  const f = wgState.wgFocus;
  WG_PHRASE_TYPES.forEach(t => {
    const b = document.getElementById('wg-type-' + t); if (!b) return;
    b.classList.toggle('active', !!sel[t]);
    b.classList.toggle('sb-fokus', t === f);
    b.setAttribute('aria-pressed', sel[t] ? 'true' : 'false');
    if (sel[t] && WG_ZAHL_TYPEN.includes(t) && sel[t].length === 1) b.dataset.sum = WG_TYP_NAME[t] + ' (' + (sel[t][0] === 'pl' ? 'Pl.' : 'Sg.') + ')';
    else delete b.dataset.sum;
  });
  const nsw = document.getElementById('wg-num-switcher');
  if (nsw) { nsw.dataset.sumskip = '1'; nsw.style.display = WG_ZAHL_TYPEN.includes(f) ? '' : 'none'; }
  WG_ZAHLEN.forEach(z => wgToggle('num-btn-' + z, WG_ZAHL_TYPEN.includes(f) && sel[f].includes(z)));
  const cs = document.getElementById('wg-case-switcher');
  if (cs) cs.style.display = (sel.adjnoun || sel.detnoun) ? '' : 'none';
  if (typeof updateGtSettingsSummary === 'function') updateGtSettingsSummary();
}
function wgAuswahlZiehen() {
  const sel = wgSelLesen(), typen = Object.keys(sel);
  if (!typen.length) return;
  const z = auswahlZaehler('wg'), t = auswahlSeltenste(z, '', typen);
  wgState.type = t;
  if (WG_ZAHL_TYPEN.includes(t)) wgState.number = auswahlSeltenste(z, t, sel[t]);
}
// Im Infofenster nur die Erklärung zur gewählten Satzart zeigen
function sbSyncTypeInfo() {
  document.querySelectorAll('#sentencebuild-info-panel .sb-type-info')
    .forEach(d => { d.hidden = d.dataset.sbtype !== wgState.type; });
}
function toggleSentenceBuildInfo() {
  sbSyncTypeInfo();
  const el = document.getElementById('sentencebuild-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}

// Hilfsfunktionen ------------------------------------------------
const wgRand = arr => arr[Math.floor(Math.random() * arr.length)];

// dekliniert Adjektiv+Substantiv (mit optionalem Begleiter) in Kasus/Numerus
// gibt { ru, de, tokens:[...] } zurück. tokens = einzelne Wörter für Klick-Modus.
function wgDeclineNP({ det, adj, noun, kasus, number }) {
  const nd = nounDeclensionData[noun];
  const g = nounGender(noun, nd);
  const gk = number === 'pl' ? 'plural' : { m:'masc', f:'fem', n:'neut' }[g];
  const anim = isAnimate(nd, noun);
  const tokens = [];
  // Determiner (nur Singular unterstützt)
  if (det) {
    let dform = WG_DETERMINERS[det][g][kasus];
    if (kasus === 'Akk.' && g === 'm' && anim) dform = WG_DETERMINERS[det][g]['Gen.'];
    tokens.push(dform);
  }
  // Adjektiv
  if (adj) {
    let aform = declensionData[adj][gk][kasus];
    if (kasus === 'Akk.') {
      if (number === 'sg' && g === 'm' && anim) aform = declensionData[adj]['masc']['Gen.'];
      if (number === 'pl' && anim) aform = declensionData[adj]['plural']['Gen.'];
    }
    tokens.push(aform);
  }
  // Substantiv — belebt im Akkusativ wie der Genitiv (Plural immer,
  // Singular nur maskulin). Die Regel steht hier und nicht in den Tabellen,
  // damit neue Einträge nicht einzeln gepflegt werden müssen.
  // Ausnahme: männliche Wörter auf -а/-я (мужчина) haben ihren eigenen Akkusativ (мужчину), nur das Adjektiv folgt der Regel.
  let nform = nd[number][kasus];
  if (kasus === 'Akk.' && anim && (number === 'pl' || (g === 'm' && !/[ая]$/.test(nd.sg['Nom.'])))) nform = nd[number]['Gen.'];
  tokens.push(nform);
  return { ru: tokens.join(' '), tokens, g };
}

// Ortsformen auf -у (Verwendung in applyLocative)
const NOUN_LOCATIVE = { 'лес': { 'в': 'лесу' }, 'сад': { 'в': 'саду' }, 'год': { 'в': 'году' }, 'мост': { 'на': 'мосту' } };
// Bei я und ты ist das Geschlecht offen: In der Vergangenheit gilt auch die
// weibliche Verbform (я читал → я читала). Liefert [männlich, weiblich] oder null.
// Futur mit буду + Infinitiv (19.11.: Zukunft bei „Ganzer Satz“ und „Satz + Präposition“)
const SB_BUDU = { 'я': 'буду', 'ты': 'будешь', 'он / она / оно': 'будет', 'мы': 'будем', 'вы': 'будете', 'они': 'будут' };
function sbVerbForm(verbRu, subj, zeit) {
  if (zeit === 'past') return wgPastForm(verbRu, subj.pg);
  if (zeit === 'future') return SB_BUDU[subj.key] + ' ' + verbRu;
  return conjugationData[verbRu].nonPast[subj.key];
}
const SB_ZEIT_DE = { present: 'Präsens', past: 'Vergangenheit', future: 'Zukunft' };
function sbFemSwap(subj, past, verbRu, verbForm) {
  if (!past || (subj.ru !== 'я' && subj.ru !== 'ты')) return null;
  const f = wgPastForm(verbRu, 'f');
  return f && f !== verbForm ? [verbForm, f] : null;
}
// Zerlegt einen fertigen Satz anhand der Grundform-Zeile in Satzglieder.
// Jeder Teil der Grundform-Zeile („он + не + работать + сегодня“) entspricht
// gleich vielen Wörtern im Satz; dazu kommen Hilfsformen der Zeit (не было,
// не будет, будет + Infinitiv). Passt die Zählung nicht, gibt es keine Varianten.
const SB_GLUE = new Set(['не', 'в', 'во', 'на', 'о', 'об', 'обо', 'с', 'со', 'у', 'к', 'ко', 'по', 'для', 'из', 'от', 'за', 'над', 'под', 'при', 'без', 'давай', 'давайте']);
function sbFixedBlocks(parts, ru) {
  if (!parts || / ли( |$)|^ли /.test(parts)) return null;      // Satzfrage mit ли: feste Stellung
  const teile = parts.replace(/^(ты|вы):\s*/, '').split(' + ').map(x => x.trim());
  const words = ru.replace(/[,.!?]/g, '').trim().split(/\s+/);
  const out = [];
  let k = 0;
  for (const t of teile) {
    let n = t.includes('/') ? 1 : t.split(' ').length;
    if (t === 'нет' && /^не$/i.test(words[k])) n = 2;                       // не было / не будет
    else if (t !== 'нет' && /^буд(у|ешь|ет|ем|ете|ут)$/i.test(words[k]) && t !== 'быть') n += 1;   // будет работать
    if (k + n > words.length) return null;
    out.push(words.slice(k, k + n).join(' '));
    k += n;
  }
  if (k !== words.length) return null;
  // не, Präpositionen und давай hängen am folgenden Satzglied
  const blocks = [];
  for (let i = 0; i < out.length; i++) {
    if (SB_GLUE.has(out[i].toLowerCase()) && i + 1 < out.length) { out[i + 1] = out[i] + ' ' + out[i + 1]; continue; }
    blocks.push(out[i]);
  }
  return blocks;
}
// Alle Reihenfolgen der Satzglieder (bei Fragen bleibt das Fragewort vorn)
function sbOrders(blocks, frage) {
  const perms = arr => arr.length <= 1 ? [arr]
    : arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map(r => [x, ...r]));
  if (blocks.length > 5) return [blocks];
  return frage ? perms(blocks.slice(1)).map(r => [blocks[0], ...r]) : perms(blocks);
}
// ── Aufgaben-Erzeuger des Wortgruppen-/Satzbau-Werkzeugs ─────
// Je Aufgabentyp eine Funktion, die alles Nötige für eine Aufgabe liefert:
// { answer, tokens, promptTop, promptDe, hint, blocks? }.
// blocks = Satzbausteine, deren Reihenfolge frei sein darf.
const WG_BUILDERS = {
  // Fertige Sätze aus SB_ITEMS (Dativ, Frage, Modalsatz)
  fixed(sb) {
    // Sätze mit Zeitformen (ru/de als { present, past, future })
    let z = 'present';
    if (typeof sb.ru === 'object') {
      z = wgState.tense in sb.ru ? wgState.tense : 'present';
      const zeitHint = z === 'past' ? ' — Vergangenheit' : z === 'future' ? ' — Zukunft' : '';
      let h = sb.hint;
      if (z !== 'present' && h && h.startsWith('нет')) h = (z === 'past' ? 'не было' : 'не будет') + h.slice(3)
        .replace('es gibt kein …', z === 'past' ? 'es gab kein …' : 'es wird kein … geben');
      const zeitwert = x => (x && typeof x === 'object' && !Array.isArray(x)) ? x[z] : x;
      sb = Object.assign({}, sb, { ru: sb.ru[z], de: sb.de[z], hint: (h || '') + zeitHint, zeitHint,
        ruPl: zeitwert(sb.ruPl), dePl: zeitwert(sb.dePl),
        // weitere Fassungen je Zeit (weibliche Form, Wortstellung); die Präsens-Fassungen gelten nur im Präsens
        alt: z === 'present' ? sb.alt : (sb.altZeit || {})[z] || (sb.altZeit ? [] : sb.alt),
        altPl: z === 'present' ? sb.altPl : (sb.altPlZeit || {})[z] || [] });
    }
    // Plural (30.11.): bestätigter Pluralsatz statt des Singularsatzes
    if (sb.ruPl && sbNumberFor(sb) === 'pl') sb = Object.assign({}, sb, { ru: sb.ruPl, de: sb.dePl, alt: sb.altPl || [], hint: sb.hintPl ? sb.hintPl + (sb.zeitHint || '') : sb.hint });
    // Freie Wortstellung: Die Satzglieder dürfen getauscht werden (не bleibt
    // an seinem Wort, Präpositionen und давай am folgenden, das Fragewort vorn).
    // пожалуйста darf fehlen oder vorn, nach dem ersten Satzglied oder am Ende stehen.
    // sb.alt = weitere richtige Fassungen.
    let alt = (sb.alt || []).slice();
    const bitte = /пожалуйста/i.test(sb.ru);
    const ohne = sb.ru.replace(/,?\s*пожалуйста,?/i, '').replace(/\s+/g, ' ').trim();
    const blocks = sb.fest ? null : sbFixedBlocks(sb.parts, ohne);     // Nebensätze: feste Wortstellung
    const fassungen = blocks ? sbOrders(blocks, wgState.type === 'question') : [[ohne]];
    fassungen.forEach(f => {
      const satz = f.join(' ');
      alt.push(satz);
      if (bitte) alt.push('пожалуйста ' + satz, satz + ' пожалуйста', f[0] + ' пожалуйста ' + f.slice(1).join(' '));
    });
    alt = [...new Set(alt)];
    // я/ты + должен (рад, готов): auch die weibliche Form gilt
    // (nur im Präsens; in Vergangenheit/Zukunft stehen die weiblichen Fassungen in altZeit)
    const fm = z === 'present' ? sb.ru.match(/^(?:Я|Ты)(?: не)? (должен|рад|готов)(?= )/) : null;
    return {
      alt,
      femSwap: fm ? [fm[1], { 'должен': 'должна', 'рад': 'рада', 'готов': 'готова' }[fm[1]]] : null,
      answer: sb.ru,
      tokens: sb.ru.split(' '),
      promptTop: sb.parts,
      promptDe: sb.de,
      hint: sbHint(wgState.type, {}, sb),
    };
  },

  // Subjekt (Pronomen) + konjugiertes Verb + Objekt (Adj + Subst im Objektkasus)
  sentence(sb) {
    const subj = WG_SUBJECTS.find(x => x.ru === sb.subj);
    const verbRu = sb.verb;
    const verb = WG_VERBS[verbRu];
    const adj = sb.adj, noun = sb.noun;
    const zeitKey = wgState.tense === 'future' && sb.deFut ? 'future' : wgState.tense === 'past' ? 'past' : 'present';
    const past = zeitKey === 'past';
    const verbForm = sbVerbForm(verbRu, subj, zeitKey);
    const number = sbNumberFor(sb);
    const obj = wgDeclineNP({ adj, noun, kasus: verb.case, number });
    const zeit = SB_ZEIT_DE[zeitKey];
    return {
      answer: subj.ru + ' ' + verbForm + ' ' + obj.ru,
      tokens: [subj.ru, ...verbForm.split(' '), ...obj.tokens],
      blocks: [subj.ru, verbForm, obj.ru],
      promptTop: subj.ru + ' + ' + verbRu + ' + ' + adj + ' ' + noun,
      promptDe: sbSatzDe(sb, zeitKey, number),
      hint: sbHint('sentence', { zeit, kasus: verb.case.replace('.', '') }, sb),
      femSwap: sbFemSwap(subj, past, verbRu, verbForm),
    };
  },

  // Ort / Richtung: „я в парке“ (wo?) gegen „я иду в парк“ (wohin?) – Subjekt wechselt zufällig
  place(sb) {
    const subj = wgRand(WG_SUBJECTS), [p, deWo, deWohin] = SB_ORTE[sb.noun];
    const kasus = sb.wohin ? 'Akk.' : 'Präp.';
    const toks = [nounDeclensionData[sb.noun].sg[kasus]];
    if (!sb.wohin) applyLocative(p, sb.noun, 'sg', toks);
    const prep = wgPrepForm(p, toks[0]);
    const verb = sb.wohin ? conjugationData['идти'].nonPast[subj.key] : null;
    const de = SB_ORT_DE[subj.ru];
    return {
      answer: [subj.ru, verb, prep, toks[0]].filter(Boolean).join(' '),
      tokens: [subj.ru, verb, prep, toks[0]].filter(Boolean),
      blocks: [subj.ru, verb, prep + ' ' + toks[0]].filter(Boolean),
      promptTop: subj.ru + (sb.wohin ? ' + идти' : '') + ' + ' + p + ' + ' + sb.noun + (sb.wohin ? ' (wohin?)' : ' (wo?)'),
      promptDe: de[0] + ' ' + (sb.wohin ? de[2] + ' ' + deWohin : de[1] + ' ' + deWo) + '.',
      hint: sbHint('place', { wohin: sb.wohin, prep: p }, sb),
    };
  },

  // Subjekt + Verb + Präposition + Objekt im Kasus der Präposition
  prepsentence(sb) {
    const subj = WG_SUBJECTS.find(x => x.ru === sb.subj);
    const verbRu = sb.verb;
    const verb = WG_PREP_VERBS[verbRu];
    const adj = sb.adj, noun = sb.noun;
    const zeitKey = wgState.tense === 'future' && sb.deFut ? 'future' : wgState.tense === 'past' ? 'past' : 'present';
    const past = zeitKey === 'past';
    const verbForm = sbVerbForm(verbRu, subj, zeitKey);
    const number = sbNumberFor(sb);
    const obj = wgDeclineNP({ adj, noun, kasus: verb.case, number });
    if (verb.case === 'Präp.') { applyLocative(verb.prep, noun, number, obj.tokens); obj.ru = obj.tokens.join(' '); }
    const prep = wgPrepForm(verb.prep, obj.ru);
    const zeit = SB_ZEIT_DE[zeitKey];
    return {
      answer: subj.ru + ' ' + verbForm + ' ' + prep + ' ' + obj.ru,
      tokens: [subj.ru, ...verbForm.split(' '), prep, ...obj.tokens],
      blocks: [subj.ru, verbForm, prep + ' ' + obj.ru],
      promptTop: subj.ru + ' + ' + verbRu + ' ' + prep + ' + ' + adj + ' ' + noun,
      promptDe: sbSatzDe(sb, zeitKey, number),
      hint: sbHint('prepsentence', { zeit, prep, kasus: verb.case.replace('.', '') }, sb),
      femSwap: sbFemSwap(subj, past, verbRu, verbForm),
    };
  },

  // Verneinung: „У меня нет" + Genitiv
  negation(sb) {
    const adj = sb.adj, noun = sb.noun;
    const zeit = wgState.tense;
    const number = sbNumberFor(sb);
    const obj = wgDeclineNP({ adj, noun, kasus: 'Gen.', number });
    // нет / не было / не будет — die mittleren Teile ändern sich nie
    const mitte = zeit === 'past' ? 'не было' : zeit === 'future' ? 'не будет' : 'нет';
    // im Präsens bleibt der kuratierte deutsche Satz, sonst wird er gebildet
    const de = (zeit === 'present' && number === 'sg') ? sb.de
      : sbOwnerSentence(sb.owner, adj, noun, number, zeit, true);
    return {
      answer: sb.owner + ' ' + mitte + ' ' + obj.ru,
      tokens: [...sb.owner.split(' '), ...mitte.split(' '), ...obj.tokens],
      promptTop: sb.owner + ' ' + mitte + ' + ' + adj + ' ' + noun,
      promptDe: de,
      hint: sbHint('negation', { zeit }, sb),
      // umgestellt ebenfalls richtig: „Мягкого дивана у меня нет“
      alt: [obj.ru + ' ' + sb.owner.toLowerCase() + ' ' + mitte],
    };
  },

  // Besitz: у меня (есть) новая книга — die Sache steht im Nominativ
  possession(sb) {
    const adj = sb.adj, noun = sb.noun;
    const zeit = wgState.tense;
    const number = sbNumberFor(sb);
    const obj = wgDeclineNP({ adj, noun, kasus: 'Nom.', number });
    const mitte = zeit === 'past' ? sbBytForm(noun, number) : zeit === 'future' ? (number === 'pl' ? 'будут' : 'будет') : '';
    const teile = [sb.owner, mitte, obj.ru].filter(Boolean);
    return {
      answer: teile.join(' '),
      tokens: [...sb.owner.split(' '), ...(mitte ? [mitte] : []), ...obj.tokens],
      promptTop: sb.owner + (mitte ? ' ' + mitte : '') + ' + ' + adj + ' ' + noun,
      promptDe: sbOwnerSentence(sb.owner, adj, noun, number, zeit, false),
      hint: sbHint('possession', { zeit }, sb),
      // mit есть ist der Satz ebenfalls richtig (betont, dass man die Sache hat)
      // umgestellt ebenfalls richtig: „Новая книга у меня (есть)“, „…у меня была“
      alt: [...(zeit === 'present' ? [sb.owner + ' есть ' + obj.ru, obj.ru + ' ' + sb.owner.toLowerCase() + ' есть'] : []),
        [obj.ru, sb.owner.toLowerCase(), mitte].filter(Boolean).join(' ')],
    };
  },

  // Zahl 2–4 + Adjektiv (Gen. Pl.) + Substantiv (Gen. Sg.)
  numadjnoun() {
    // keine Ordnungszahlen („два первых моста“) und Körperteile nur paarweise (keine „три руки“) – Gesamtprüfung 16.11.
    const { adj, noun } = wgPickAdjNoun(true, null, a => !WG_ORDINALS.has(a));
    const nd = nounDeclensionData[noun];
    const g = nounGender(noun, nd);
    let numeral = WG_NOUN_CLASS[noun] === 'K' ? 'два' : wgRand(['два', 'три', 'четыре']);
    // два/две richtet sich nach dem Genus des Substantivs
    if (numeral === 'два' && g === 'f') numeral = 'две';
    // feminin: Adjektiv im Nominativ Plural (две новые книги),
    // maskulin/neutrum: Genitiv Plural (два новых дома)
    const adjForm = g === 'f' ? declensionData[adj]['plural']['Nom.'] : declensionData[adj]['plural']['Gen.'];
    const nounForm = nd.sg['Gen.'];
    const deNum = (numeral === 'два' || numeral === 'две') ? 'zwei' : numeral === 'три' ? 'drei' : 'vier';
    return {
      answer: numeral + ' ' + adjForm + ' ' + nounForm,
      tokens: [numeral, adjForm, nounForm],
      promptTop: numeral + ' + ' + adj + ' ' + noun,
      promptDe: deNum + ' ' + wgDeAdj(adj, 'pl', 'Nom', true, noun) + ' ' + wgDeNoun(noun, 'pl', 'Nom'),
      hint: 'Zahl 2–4 → Substantiv im Genitiv Singular, Adjektiv im '
        + (g === 'f' ? 'Nominativ Plural' : 'Genitiv Plural'),
      srsKey: 'numadjnoun:' + g,
    };
  },

  // Nominalphrasen: adjnoun, detnoun, prepphrase (Präposition bestimmt den Kasus)
  np() {
    const det = wgState.type === 'detnoun' ? wgRand(Object.keys(WG_DETERMINERS)) : null;
    const mitAdj = wgState.type === 'adjnoun' || wgState.type === 'prepphrase';
    let prep = null, erlaubt = null;
    if (wgState.type === 'prepphrase') {
      // dk = der Fall, den die deutsche Präposition verlangt. Substantive nur, wenn sie zur Präposition
      // passen (dieselben Listen wie im Kasus-Drill, PREP_SATZ) – kein „в простом яйце“ (Gesamtprüfung 10.11.)
      const passend = x => new Set((PREP_SATZ[x.p + ':' + x.k] || []).flatMap(t => t.n).filter(n => wgState.pairs.nouns.includes(n) && wgLocAllowed(x.p, n)));
      const kand = [
        { p: 'в', k: 'Präp.', de: 'in', dk: 'Dat' }, { p: 'на', k: 'Präp.', de: 'auf', dk: 'Dat' },
        { p: 'с', k: 'Instr.', de: 'mit', dk: 'Dat' }, { p: 'у', k: 'Gen.', de: 'bei', dk: 'Dat' },
        { p: 'к', k: 'Dat.', de: 'zu', dk: 'Dat' },
        { p: 'о', k: 'Präp.', de: 'über', dk: 'Akk' }, { p: 'для', k: 'Gen.', de: 'für', dk: 'Akk' },
      ].map(x => Object.assign({ n: passend(x) }, x)).filter(x => x.n.size);
      prep = wgRand(kand); erlaubt = prep.n;
    }
    const paar = mitAdj ? wgPickAdjNoun(!det && wgState.number === 'pl', erlaubt) : null;
    const noun = paar ? paar.noun : wgRand(wgState.pairs.nouns);
    const adj = paar ? paar.adj : null;
    let effKasus = wgState.caseScope === 'all' ? wgRand(WG_CASES) : wgState.caseScope;
    if (prep) {
      if (prep.p === 'на' && WG_LOC_DE[noun]) prep = Object.assign({}, prep, { de: WG_LOC_DE[noun] });
      effKasus = prep.k;
    }
    // Begleiter existieren nur im Singular — sonst entstünden Formen wie „нашего мостов"
  const number = det ? 'sg' : wgState.number;
  const np = wgDeclineNP({ det, adj, noun, kasus: effKasus, number });
    if (prep && effKasus === 'Präp.') { applyLocative(prep.p, noun, number, np.tokens); np.ru = np.tokens.join(' '); }
    // о → об vor Vokal, с → со und в → во vor Konsonantengruppe
    const prepRu = prep ? wgPrepForm(prep.p, np.ru) : null;
    const parts = [prepRu, det, adj, noun].filter(Boolean);
    // Deutsche Seite: ohne Präposition im Nominativ (der Fall steht im Hinweis),
    // mit Präposition im Fall, den die deutsche Präposition verlangt.
    const deNP = wgGermanNP({ det, adj, noun, number, kasus: prep ? prep.dk : 'Nom' });
    const numTxt = number === 'pl' ? 'Plural' : 'Singular';
    return {
      answer: (prepRu ? prepRu + ' ' : '') + np.ru,
      tokens: prepRu ? [prepRu, ...np.tokens] : np.tokens,
      promptTop: parts.join(' + '),
      promptDe: prep ? wgGermanPrep(prep.de, deNP) : deNP,
      hint: prep ? (prepRu + ' → ' + effKasus + ' ' + numTxt) : (effKasus + ' ' + numTxt),
      // Lernstand je Aufgabentyp, Fall bzw. Präposition und Zahl
      srsKey: wgState.type + ':' + (prep ? prep.p : effKasus) + ':' + number,
    };
  },
};

// Ortsform auf -у nach в bzw. на (в лесу, в саду, в году, на мосту); nach о bleibt -е.
function applyLocative(prep, noun, number, tokens) {
  const loc = NOUN_LOCATIVE[noun] && NOUN_LOCATIVE[noun][prep];
  if (loc && number === 'sg') tokens[tokens.length - 1] = loc;
  return tokens;
}

// о/об, в/во, с/со: vor bestimmten Anlauten wird die Präposition verlängert.
function wgPrepForm(prep, following) {
  const f = (following || '').toLowerCase();
  const kons = 'бвгджзйклмнпрстфхцчшщ';
  // об nur vor den Vokalen а, э, и, о, у (nicht vor я, е, ё, ю)
  if (prep === 'о') return 'аэиоу'.includes(f[0]) ? 'об' : 'о';
  // во/со nur vor Konsonantengruppen: с светлой → со светлой, aber с синим bleibt
  if (prep === 'в') return (/^[вф]/.test(f) && kons.includes(f[1])) || /^(мн|вс|вт|вр|льв)/.test(f) ? 'во' : 'в';
  if (prep === 'с') return (/^[сзшж]/.test(f) && kons.includes(f[1])) || /^(мн|вс|вт|вр|льв|рт)/.test(f) ? 'со' : 'с';
  return prep;
}

// Erzeugt die nächste Aufgabe und zeigt sie an.
const wgRundeId = () => wgState.tool === 'sentence' ? 'sb' : 'wg';
// Rundengröße „alle“ (24.12.): Satzbau zählt alle Sätze der gewählten Satzarten, auch die gelernten (ohne ausgeschaltete
// Unterarten) – die Runde zeigt „1 / x“ und endet nach x Aufgaben
function sbRundeAnzahl() {
  const typen = sbAuswahlAn() ? Object.keys(sbSelLesen()) : [wgState.type];
  return typen.reduce((n, t) => {
    const poolTyp = t === 'possession' ? 'negation' : t;
    const pool = SB_ITEMS.filter(i => i.type === poolTyp && (t !== 'possession' || i.owner));
    const an = pool.filter(i => sbUnterAn(t, i));
    return n + (an.length ? an : pool).length;
  }, 0);
}
['wg', 'sb'].forEach(k => gtRundeRegistrieren(k, { restart: () => restartWordgroup(), panel: k === 'sb' ? 'overlay-sentencebuild' : 'overlay-wordgroup',
  q: k + '-q', score: k + '-score', anzahl: k === 'sb' ? sbRundeAnzahl : null,
  zeile: t => ({ satz: '<span lang="ru">' + htmlEsc(t.fullAnswer || t.answer) + '</span> – ' + String(t.promptDe || '').replace(/<[^>]+>/g, '') }) }));
function restartWordgroup() {
  if (!wgState.pairs) wgState.pairs = buildWordgroupPairs();
  const z = gtRundeZwang(wgRundeId());
  if (z) {
    wgState.current = z;
    if (sbAuswahlAn() && z.sbType) { wgState.type = z.sbType; wgState.tense = z.sbTense; }
    if (wgAuswahlAn() && z.wgType) { wgState.type = z.wgType; wgState.number = z.wgNumber; }
  }
  else {
  if (sbAuswahlAn()) sbAuswahlZiehen();
  if (wgAuswahlAn()) wgAuswahlZiehen();
  // Im Satzbau kommen Subjekt, Verb und Objekt aus SB_ITEMS, damit die Sätze
  // auch inhaltlich Sinn ergeben.
  const sb = (wgState.tool === 'sentence') ? sbPick(wgState.type) : null;
  const sbId = sb ? sbItemId(sb) : null;
  const build = (sb && sb.ru) ? WG_BUILDERS.fixed : (WG_BUILDERS[wgState.type] || WG_BUILDERS.np);
  // Wortgruppen: Kategorie nach Lernstand (13.11.)
  const task = wgState.tool === 'sentence' ? build(sb) : gtBesteAufgabe(() => build(sb), 'wordgroup', x => x.srsKey || null, 20);

  // Freie Wortstellung: alle Reihenfolgen der Satzblöcke gelten als richtig
  let altAnswers = [];
  if (task.blocks && task.blocks.length > 1) {
    const perms = (arr) => arr.length <= 1 ? [arr]
      : arr.flatMap((x, i) => perms([...arr.slice(0, i), ...arr.slice(i + 1)]).map(r => [x, ...r]));
    altAnswers = perms(task.blocks).map(p => p.join(' '));
  }
  if (task.alt && task.alt.length) altAnswers = altAnswers.concat(task.alt);
  // надо und нужно sind gleichbedeutend (eine Vokabelkarte): jede Fassung gilt auch mit dem anderen Wort
  const nadoRe = /(^|\s)(надо|нужно)(?=[\s,.!?]|$)/i;
  altAnswers = altAnswers.concat([task.answer, ...altAnswers].filter(a => nadoRe.test(a))
    .map(a => a.replace(nadoRe, (x, p, w) => p + ({ 'надо': 'нужно', 'нужно': 'надо', 'Надо': 'Нужно', 'Нужно': 'Надо' })[w])));
  // weibliche Fassungen aller richtigen Antworten (я/ты in der Vergangenheit, я должна …)
  let femAnswers = [];
  if (task.femSwap) {
    const [m, f] = task.femSwap;
    const re = new RegExp('(^|\\s)' + m + '(?=[\\s,.!?]|$)', 'i');
    femAnswers = [task.answer, ...altAnswers].map(a => a.replace(re, (x, p) => p + (/^[А-ЯЁ]/.test(x.trim()) ? f.charAt(0).toUpperCase() + f.slice(1) : f)));
    altAnswers = altAnswers.concat(femAnswers);
  }
  wgState.current = {
    answer: task.answer, tokens: task.tokens, promptTop: task.promptTop, promptDe: task.promptDe,
    hint: task.hint, sbId, altAnswers, fullAnswer: task.answer, srsKey: task.srsKey || null,
    femAnswers, femSwap: task.femSwap || null,
    sbType: wgState.tool === 'sentence' ? wgState.type : null, sbTense: wgState.tool === 'sentence' ? wgState.tense : null,
    wgType: wgState.tool === 'wordgroup' ? wgState.type : null, wgNumber: wgState.tool === 'wordgroup' ? wgState.number : null,
  };
  }
  applySbHelpLevel();
  wgState.answered = false; wgState.lastCorrect = false; wgState.lastInput = '';
  wgState.revealStep = 0; wgState.revealed = false;
  renderWordgroupTask();
  wgSyncSpeak();
  renderWgStepwise();
  const stepBtn = wgEl('step-btn');
  if (stepBtn) stepBtn.style.display = (wgState.tool === 'sentence') ? '' : 'none';
  wgEl('result').textContent = '';
  wgEl('score').textContent = wgState.done ? wgState.correct + ' von ' + wgState.done + ' richtig' : '';
  gtRundeAnzeige(wgRundeId());
}

// Wörter, die als Lücke nichts abfragen: Subjektpronomen, Präpositionen,
// Verneinungs- und Fragepartikeln.
const SB_GAP_SKIP = new Set([
  'я','ты','он','она','оно','мы','вы','они','это',
  'в','на','о','об','с','со','у','к','для','из','от','по','за','над','под','при',
  'не','нет','ли','бы','же','пожалуйста','давай','давайте',
]);
// Hilfestufe im Satzbau: 'blocks' = Bausteine in Grundform (Standard),
// 'gap' = fertiger Satz mit einer Lücke, 'free' = nur die Übersetzung.
function setSbHelp(level) {
  // Beide Stufen sind Umschalter: erneutes Tippen auf die aktive Stufe führt
  // zurück zur Grundanzeige mit den Wörtern in Grundform.
  sbState.help = level;
  ['blocks','gap','free'].forEach(x => {
    const b = document.getElementById('sb-help-' + x);
    if (b) b.classList.toggle('active', sbState.help === x);
  });
  saveToolSettings();
  restartWordgroup();
}
function applySbHelpLevel() {
  if (wgState.tool !== 'sentence' || sbState.help === 'blocks') return;
  if (sbState.help === 'free') { wgState.current.promptTop = ''; return; }
  // Lückensatz: ein Wort fehlt, genau dieses ist gesucht. Pronomen, Präpositionen
  // und нет sind als Lücke wertlos — gesucht wird ein Inhaltswort.
  const toks = wgState.current.tokens;
  const cand = toks.map((t, k) => k).filter(k => !SB_GAP_SKIP.has(normalizeYo(toks[k].toLowerCase())));
  const from = cand.length ? cand : toks.map((t, k) => k);
  const i = from[Math.floor(Math.random() * from.length)];
  wgState.current.promptTop = toks.map((t, k) => k === i ? '___' : t).join(' ');
  wgState.current.answer = toks[i];
  wgState.current.tokens = [toks[i]];
  wgState.current.altAnswers = [];
  wgState.current.hint = 'nur das fehlende Wort eintragen';
}
// ── Vorlesen in den Grammatikwerkzeugen ────────────────────────
// Tabellen lesen das gewählte Stichwort, Drills die Aufgabenstellung.
function speakGrammarSelect(selectId) {
  const el = document.getElementById(selectId);
  if (el && el.value) speak(el.value);
}
function speakAspect() {
  // vor der Antwort nur das gegebene Verb (las früher bei „vollendet → unvollendet“ die Lösung), danach das Paar
  const c = aspectState.current;
  if (c) speak(aspectState.answered ? c.given + ', ' + c.answer : c.given);
}
function speakTransform() {
  const item = transformState.queue[transformState.index];
  if (item) speak(item.kind === 'passiv' ? (transformState.answered ? item.satz.replace('___', item.answer) : item.from) : transformState.answered ? item.answer : item.from);
}
function speakCaseDrill() {
  // vor der Antwort nur Präposition und Grundform, danach der ganze Satz
  const t = caseState.mode === 'word' && caseState.wordCurrent;
  if (t) speak(caseState.wordAnswered ? caseWordSatz(t) : t.prep + ' ' + t.nounNom);
  else {
    const item = caseState.queue[caseState.index];
    const bsp = item && CASE_CHOICE.answered && prepListExample(item);
    if (item) speak(bsp ? caseWordSatz(bsp) : item.prep);
  }
}
// Zahl als Wort, damit die Sprachausgabe 1 und 2 im richtigen Genus liest (одна книга, две книги)
function numWordRu(n, g) {
  const eins = { m: 'один', f: 'одна', n: 'одно' }, zwei = { m: 'два', f: 'две', n: 'два' };
  const units = ['ноль', '', '', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять'];
  const teens = ['десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const tens = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const unit = d => d === 1 ? eins[g] || eins.m : d === 2 ? zwei[g] || zwei.m : units[d];
  if (n === 100) return 'сто';
  if (n < 0 || n > 99) return String(n);
  if (n < 10) return unit(n);
  if (n < 20) return teens[n - 10];
  return tens[Math.floor(n / 10)] + (n % 10 ? ' ' + unit(n % 10) : '');
}
function speakNumNoun() {
  // vor der Antwort Zahl und Grundform (sonst wäre die Lösung zu hören), danach die Lösung
  const c = numNounState.current;
  if (c && c.fall) { speak(numNounState.answered ? c.praep + ' ' + c.answer : c.noun); return; }
  if (c) speak(numNounState.answered && c.schreiben ? c.answer : nnZahlwort(c.n, c.noun) + ' ' + (numNounState.answered ? c.form : c.noun));
}

// liest den gesuchten Satz vor (Hörhilfe)
function speakWordgroup() {
  const c = wgState.current;
  if (!c) return;
  if (wgState.answered) speak(c.fullAnswer || c.answer);
  else if (wgState.revealStep > 0) speak((c.tokens || []).slice(0, wgState.revealStep).join(' '));
}
function speakWordgroupAuto() { if (wgState.current) wgAutoSpeak(wgState.current.fullAnswer || wgState.current.answer); }
// Lautsprecher erst freigeben, wenn die Lösung feststeht – sonst verrät er sie
function wgSyncSpeak() {
  const b = wgEl('speak-btn');
  if (!b) return;
  const frei = wgState.answered || wgState.revealStep > 0;
  b.disabled = !frei;
  const t = wgState.answered ? 'Russisch anhören' : frei ? 'Aufgedeckte Wörter anhören' : 'Russisch anhören (erst nach dem Prüfen)';
  b.title = (wgState.answered ? 'Anhören' : frei ? 'Aufgedeckte Wörter anhören' : 'Anhören – erst nach dem Prüfen') + ' (Taste 4)';
  b.setAttribute('aria-label', t);
}

// zeigt die Aufgabe je nach Antwortmodus (Eingabe oder Klick-Bausteine)
// Satzart über der Aufgabe (3.12.): mit „Satzart zeigen“ aus erst nach Prüfen oder Lösung sichtbar
function sbArtVerdeckt() { return wgState.tool === 'sentence' && wgState.sbArtZeigen === false; }
function sbArtAufdecken() { const c = wgEl('q') && wgEl('q').querySelector('.sb-auswahl-chip'); if (c) c.classList.remove('sb-art-verdeckt'); }
function toggleSbArt() {
  wgState.sbArtZeigen = wgState.sbArtZeigen === false;
  saveToolSettings(); applySbArt(); updateGtSettingsSummary();
  const c = wgEl('q') && wgEl('q').querySelector('.sb-auswahl-chip');
  if (c) c.classList.toggle('sb-art-verdeckt', sbArtVerdeckt() && !wgState.answered && !wgState.revealed);
}
function applySbArt() { setGtToggle(document.getElementById('sb-art-toggle'), wgState.sbArtZeigen !== false); }
function renderWordgroupTask() {
  // In den Wortgruppen lassen sich die Grundformen ausblenden — dann steht nur
  // die deutsche Entsprechung da (im Satzbau machen das die Hilfestufen).
  const zeigeTop = wgState.current.promptTop && (wgState.tool === 'sentence' || wgState.hintVisible);
  // Satzbau „Nur Deutsch“: der deutsche Satz ist die Aufgabe – groß, mit dem Lautsprecher daneben (12.11.)
  const deGross = !zeigeTop && wgState.tool === 'sentence';
  const cur = wgState.current;
  const abz = sbAuswahlAn() && cur.sbType
    ? '<span class="cf-form-chip sb-auswahl-chip' + (sbArtVerdeckt() && !wgState.answered && !wgState.revealed ? ' sb-art-verdeckt' : '') + '">' + SB_TYP_NAME[cur.sbType] + (SB_ZEIT_TYPEN.includes(cur.sbType) ? ' · ' + SB_ZEIT_NAME[cur.sbTense] : '') + '</span>'
    : wgAuswahlAn() && cur.wgType
    ? '<span class="cf-form-chip sb-auswahl-chip">' + WG_TYP_NAME[cur.wgType] + (WG_ZAHL_TYPEN.includes(cur.wgType) ? ' · ' + WG_ZAHL_NAME[cur.wgNumber] : '') + '</span>' : '';
  wgEl('q').innerHTML = abz +
    (zeigeTop ? '<span class="case-prep" lang="ru">' + wgState.current.promptTop + '</span>' : '')
    + (deGross ? '<span class="case-prep sb-de-gross">' + wgState.current.promptDe + '</span>' : wgState.current.promptDe) +
    (wgState.current.hint && wgHintSichtbar() ? '<span class="' + (wgState.tool === 'sentence' ? 'case-hint' : 'cf-form-chip') + '">' + (wgState.tool === 'sentence' ? 'Hinweis: ' : '') + wgState.current.hint + '</span>' : '');
  const inputRow = wgEl('input-row');
  const clickArea = wgEl('click-area');
  if (wgState.answerMode === 'click') {
    inputRow.style.display = 'none';
    clickArea.style.display = 'block';
    renderWgClickBank();
  } else {
    inputRow.style.display = '';
    clickArea.style.display = 'none';
    const input = wgEl('input');
    input.value = ''; input.className = 'conj-input'; input.disabled = false;
    clearPartialFeedback(input);
  }
}

// Sucht Ablenker für den Bausteine-Modus: andere Formen genau der Wörter, die
// in der Lösung stehen (новую → новое, новой). Das erzeugt echte Minimalpaare
// statt beliebiger Wörter. formVariantIndex ist eine Map Form → andere Formen.
function wgClickDistractors(target, count) {
  if (!formVariantIndex) formVariantIndex = buildFormVariantIndex();
  const taken = new Set(target.map(t => normalizeToken(t)));
  const pool = [];
  target.forEach(tok => {
    (formVariantIndex.get(normalizeToken(tok)) || []).forEach(f => {
      const k = normalizeToken(f);
      if (taken.has(k)) return;
      taken.add(k);
      pool.push(f);
    });
  });
  const picks = [];
  while (picks.length < count && pool.length) {
    picks.push(pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
  }
  return picks;
}

// Klick-Modus: Zielwörter + Distraktoren als Bausteine
function renderWgClickBank() {
  wgState.assembled = [];
  const target = wgState.current.tokens;
  const picks = wgClickDistractors(target, 3);
  const bank = [...target, ...picks].sort(() => Math.random() - 0.5);
  const bankEl = wgEl('word-bank');
  const ansEl = wgEl('answer-row');
  ansEl.innerHTML = '';
  bankEl.innerHTML = '';
  bank.forEach((wd, i) => {
    const b = document.createElement('button');
    b.className = 'sentence-word-btn';
    b.textContent = wd;
    b.onclick = () => { if (b.disabled) return; b.disabled = true; b.classList.add('placed'); wgState.assembled.push({ word: wd, btn: b }); renderWgAssembled(); wgAutoSpeak(wd); };
    bankEl.appendChild(b);
  });
}
function renderWgAssembled() {
  const ansEl = wgEl('answer-row');
  ansEl.textContent = wgState.assembled.map(x => x.word).join(' ');
}
function undoWgWord() {
  const last = wgState.assembled.pop();
  if (last) { last.btn.disabled = false; last.btn.classList.remove('placed'); renderWgAssembled(); }
}

function checkWordgroup() {
  if (!wgState.current) return;
  let val;
  if (wgState.answerMode === 'click') {
    val = wgState.assembled.map(x => x.word).join(' ');
  } else {
    val = wgEl('input').value.trim().replace(/\s+/g, ' ');
  }
  if (wgState.revealed || (wgState.answered && (wgState.lastCorrect || val === wgState.lastInput))) { nextWordgroup(); return; }
  if (!val) return;
  wgState.lastInput = val;
  const strip = t => normalizeYo(t.toLowerCase()).replace(/[.?!,]+/g, '').replace(/\s+/g, ' ').trim();
  const target = strip(wgState.current.answer);
  const alts = (wgState.current.altAnswers || []).map(strip);
  const cands = [target, ...alts];
  const user = strip(val);
  let ok = cands.includes(user);
  let typo = '';
  if (!ok) {
    // Tippfehler-Toleranz wie bei den Vokabeln: 1 Fehler je 12 Zeichen, max. 3 –
    // aber nur im Wortstamm (gramTypoOk): kurze Wörter und Endungen müssen stimmen.
    // Sonst ginge „он читал“ statt „я читал“ oder „книге“ statt „книги“ durch.
    const best = cands.filter(c => gramTypoOk(user, c)).reduce((b, c) => {
      const d = levenshtein(user, c);
      return (b === null || d < b.d) ? { c, d } : b;
    }, null);
    const allowed = Math.min(3, Math.max(1, Math.floor(target.length / 12)));
    if (best && best.d > 0 && best.d <= allowed) {
      ok = true;
      typo = ' (Tippfehler – richtig: „' + wgState.current.answer + '“)';
    }
  }
  wgState.lastCorrect = ok;
  // Wort für Wort teilweise aufgedeckt: mit Lösungshilfe, zählt nur als gesehen
  const hilfe = wgState.revealStep > 0;
  if (!wgState.answered) {
    const cur = wgState.current;
    if (hilfe) {
      if (cur.srsKey) progressSeen('wordgroup', cur.srsKey);
      if (cur.sbId) progressSeen(sbSrsKey(), cur.sbId);
    } else {
      wgState.done++; if (ok) wgState.correct++;
      if (cur.srsKey) wgMark(cur, ok);
      if (cur.sbId) progressMark(sbSrsKey(), cur.sbId, ok);
    }
    wgState.rOk = ok && !hilfe;
  }
  const ersteAntwort = !wgState.answered;
  wgState.answered = true;
  sbArtAufdecken();
  wgSyncSpeak(); renderWgStepwise();
  if (ersteAntwort) speakWordgroupAuto();
  if (wgState.answerMode === 'type') {
    wgEl('input').className = 'conj-input ' + (ok ? 'correct' : 'wrong');
  }
  // weibliche Form erkannt bzw. Hinweis darauf, dass sie auch gilt
  const femTreffer = ok && (wgState.current.femAnswers || []).map(strip).includes(user);
  const femNote = !ok || !wgState.current.femSwap ? ''
    : femTreffer ? ' (weibliche Form — auch richtig)'
    : ' (als Frau: ' + wgState.current.femSwap[1] + ')';
  const orderNote = (ok && !typo && !femTreffer && user !== target) ? ' (andere Wortstellung — auch richtig)' : femNote;
  const voll = (wgState.current.fullAnswer || wgState.current.answer).split(' ');
  const tipps = ok ? [] : sbTipps(val, voll);
  wgEl('result').innerHTML = (ok
    ? 'Richtig' + typo + orderNote + (hilfe ? GT_HELP_NOTE : '') + ' — nochmal „Prüfen“ für die nächste Aufgabe'
    : 'Richtig wäre: ' + wordgroupBreakdown(val, wgState.current.tokens) + tipps.map(t => '<span class="case-tipp">' + htmlEsc(t) + '</span>').join(''))
    + sbErklaerung(voll) + (!ok && wgState.current.hint && wgState.tool === 'sentence' && sbHintModus() === 'fehler' ? '<span class="case-hint">Hinweis: ' + wgState.current.hint + '</span>' : '');
  wgEl('score').textContent = wgState.correct + ' von ' + wgState.done + ' richtig';
}


// ── Satzbau/Wortgruppen: Erklärung Wort für Wort und Tipps bei falschen Formen (12.11.) ──
// Formverzeichnis: Form → [{ art: n|a|p|v, lemma, kasus, num, gen, person, zeit }] aus den Tabellen des Tools
let sbFormIndex = null;
// vollendete Verben der Satzbau-Sätze, die in aspectData/conjugationData fehlen (22.12.): Infinitiv → [unvollendeter Partner, Futur ich…sie, Vergangenheit m/f/n/pl, Imperativ du/Sie]
const SB_PF_ERG = {
  'смочь': ['мочь', 'смогу сможешь сможет сможем сможете смогут', 'смог смогла смогло смогли', ''],
  'прийти': ['приходить', 'приду придёшь придёт придём придёте придут', 'пришёл пришла пришло пришли', 'приди придите'],
  'поехать': ['ехать', 'поеду поедешь поедет поедем поедете поедут', 'поехал поехала поехало поехали', 'поезжай поезжайте'],
  'устать': ['уставать', 'устану устанешь устанет устанем устанете устанут', 'устал устала устало устали', ''],
  'отдохнуть': ['отдыхать', 'отдохну отдохнёшь отдохнёт отдохнём отдохнёте отдохнут', 'отдохнул отдохнула отдохнуло отдохнули', 'отдохни отдохните'],
  'лечь': ['ложиться', 'лягу ляжешь ляжет ляжем ляжете лягут', 'лёг легла легло легли', 'ляг лягте'],
  'опоздать': ['опаздывать', 'опоздаю опоздаешь опоздает опоздаем опоздаете опоздают', 'опоздал опоздала опоздало опоздали', ''],
  'вернуться': ['возвращаться', 'вернусь вернёшься вернётся вернёмся вернётесь вернутся', 'вернулся вернулась вернулось вернулись', 'вернись вернитесь'],
  'попросить': ['просить', 'попрошу попросишь попросит попросим попросите попросят', 'попросил попросила попросило попросили', 'попроси попросите'],
  'повторить': ['повторять', 'повторю повторишь повторит повторим повторите повторят', 'повторил повторила повторило повторили', 'повтори повторите'],
  'подождать': ['ждать', 'подожду подождёшь подождёт подождём подождёте подождут', 'подождал подождала подождало подождали', 'подожди подождите'],
  'задать': ['задавать', 'задам задашь задаст зададим зададите зададут', 'задал задала задало задали', 'задай задайте'],
  'встретиться': ['встречаться', 'встречусь встретишься встретится встретимся встретитесь встретятся', 'встретился встретилась встретилось встретились', 'встреться встретьтесь'],
  'рассказать': ['рассказывать', 'расскажу расскажешь расскажет расскажем расскажете расскажут', 'рассказал рассказала рассказало рассказали', 'расскажи расскажите'],
  'спросить': ['спрашивать', 'спрошу спросишь спросит спросим спросите спросят', 'спросил спросила спросило спросили', 'спроси спросите'],
  'случиться': ['случаться', '- - случится - - случатся', 'случился случилась случилось случились', ''],
  'пройти': ['проходить', 'пройду пройдёшь пройдёт пройдём пройдёте пройдут', 'прошёл прошла прошло прошли', 'пройди пройдите']
};
const SB_PERS6 = ['я', 'ты', 'он / она / оно', 'мы', 'вы', 'они'], SB_PERS_VG = ['он', 'она', 'оно', 'они'];
// alle vollendeten Infinitive mit ihrem unvollendeten Partner (für „купить (vollendet, zu покупать)“)
let sbPfIndex = null;
function sbPfPartner() {
  if (sbPfIndex) return sbPfIndex;
  const M = {};
  Object.entries(aspectData).forEach(([impf, d]) => { if (d.pf) M[d.pf] = impf; });
  Object.entries(SB_PF_ERG).forEach(([pf, d]) => { M[pf] = d[0]; });
  M['пойти'] = M['пойти'] || 'идти';
  Object.entries(conjugationData).forEach(([v, d]) => { if (/vollendet/.test(d.nonPastLabel || '') && !/unvollendet/.test(d.nonPastLabel || '') && !M[v]) M[v] = ''; });
  return (sbPfIndex = M);
}
function sbFormen() {
  if (sbFormIndex) return sbFormIndex;
  const M = new Map(), add = (f, x) => { if (!f || f === '—') return; f.split(/\s*[()]\s*|\s*,\s*/).filter(Boolean).forEach(g => { const k = normalizeToken(g); if (!M.has(k)) M.set(k, []); M.get(k).push(x); }); };
  Object.entries(nounDeclensionData).forEach(([n, d]) => ['sg', 'pl'].forEach(num => Object.entries(d[num] || {}).forEach(([k, f]) => add(f, { art: 'n', lemma: n, kasus: k, num }))));
  Object.entries(declensionData).forEach(([a, d]) => ['masc', 'fem', 'neut', 'plural'].forEach(g => Object.entries(d[g] || {}).forEach(([k, f]) => add(f, { art: 'a', lemma: a, kasus: k, num: g === 'plural' ? 'pl' : 'sg', gen: g }))));
  Object.entries(pronounDeclensionData).forEach(([pr, d]) => Object.entries(d.forms || {}).forEach(([k, f]) => add(f, { art: 'p', lemma: pr, kasus: k })));
  Object.entries(conjugationData).forEach(([v, d]) => {
    const pf = /vollendet/.test(d.nonPastLabel || '') && !/unvollendet/.test(d.nonPastLabel || '');
    Object.entries(d.nonPast || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: v, person: pe, zeit: pf ? 'Futur' : d.nonPastLabel || 'Präsens', pf }));
    Object.entries(d.past || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: v, person: pe, zeit: 'Vergangenheit', pf }));
    Object.entries(d.imperative || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: v, person: pe, zeit: 'Imperativ', pf: /vollendet/.test(d.nonPastLabel || '') && !/unvollendet/.test(d.nonPastLabel || '') }));
  });
  // vollendete Partner (22.12.): Formen aus aspectData, damit сможет, приду, открой … erkannt und als vollendet erklärt werden
  Object.entries(aspectData).forEach(([impf, d]) => {
    if (!d.pf || conjugationData[d.pf]) return;
    Object.entries(d.nonPast || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: d.pf, impf, person: pe, zeit: 'Futur', pf: true }));
    Object.entries(d.past || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: d.pf, impf, person: pe, zeit: 'Vergangenheit', pf: true }));
    Object.entries(d.imperative || {}).forEach(([pe, f]) => add(f, { art: 'v', lemma: d.pf, impf, person: pe, zeit: 'Imperativ', pf: true }));
  });
  Object.entries(SB_PF_ERG).forEach(([pf, [impf, fut, verg, imp]]) => {
    fut.split(' ').forEach((f, k) => { if (f !== '-') add(f, { art: 'v', lemma: pf, impf, person: SB_PERS6[k], zeit: 'Futur', pf: true }); });
    verg.split(' ').forEach((f, k) => add(f, { art: 'v', lemma: pf, impf, person: SB_PERS_VG[k], zeit: 'Vergangenheit', pf: true }));
    imp.split(' ').filter(Boolean).forEach((f, k) => add(f, { art: 'v', lemma: pf, impf, person: k ? 'вы' : 'ты', zeit: 'Imperativ', pf: true }));
  });
  return (sbFormIndex = M);
}
const SB_PREP_FORM = { 'во': 'в', 'со': 'с', 'об': 'о', 'обо': 'о', 'ко': 'к', 'изо': 'из', 'подо': 'под', 'надо': 'над', 'передо': 'перед' };
function sbVerbKasus(lemma) {
  if (WG_VERBS[lemma]) return WG_VERBS[lemma].case;
  const rk = RK_VERBS.find(x => x.v === lemma);
  const m = rk && /^(Gen|Dat|Akk|Instr)$/.exec(rk.r);
  return m ? m[1] + '.' : null;
}
const SB_KASUS_DE = { 'Nom.': 'Nominativ', 'Gen.': 'Genitiv', 'Dat.': 'Dativ', 'Akk.': 'Akkusativ', 'Instr.': 'Instrumental', 'Präp.': 'Präpositiv' };
const sbZeitDe = z => z === 'Futur' ? 'Zukunft' : z;   // 26.12.: wie das Zeit-Abzeichen (Präsens / Vergangenheit / Zukunft)
const SB_PERSON_DE = { 'я': 'ich-Form', 'ты': 'du-Form', 'он / она / оно': 'er/sie-Form', 'мы': 'wir-Form', 'вы': 'ihr/Sie-Form', 'они': 'sie-Form (Plural)', 'он': 'männlich', 'она': 'weiblich', 'оно': 'sächlich' };
// ни-Wörter (21.12.): Form → mögliche Fälle; der Fall ergibt sich aus dem Verb des Satzes (steht meist erst danach)
const SB_NI_FORMEN = { 'никто': [['никто', 'Nom.']], 'никого': [['никто', 'Gen.'], ['никто', 'Akk.']], 'никому': [['никто', 'Dat.']], 'никем': [['никто', 'Instr.']],
  'ничто': [['ничто', 'Nom.']], 'ничего': [['ничто', 'Gen.']], 'ничему': [['ничто', 'Dat.']], 'ничем': [['ничто', 'Instr.']] };
// Fragewörter in gebeugter Form (22.12.): о чём ← что: Präpositiv – nach о; кому ← кто: Dativ – звонить verlangt den Dativ
const SB_FRAGE_FORMEN = { 'кого': [['кто', 'Gen.'], ['кто', 'Akk.']], 'кому': [['кто', 'Dat.']], 'кем': [['кто', 'Instr.']], 'ком': [['кто', 'Präp.']],
  'чего': [['что', 'Gen.']], 'чему': [['что', 'Dat.']], 'чем': [['что', 'Instr.'], ['что', 'Präp.']] };
function sbNiAufloesen(out, verb) {
  const vk = verb ? sbVerbKasus(verb) : null;
  out.filter(e => e.art === 'ni').forEach(e => {
    const opts = e.opts, hat = k => opts.find(o => o[1] === k);
    let o = null, grund = '';
    const ek = e.erw && e.erw.find(k => hat(k));
    if (ek) { o = hat(ek); grund = e.pgrund; }
    // ohne Präposition gibt es keinen Präpositiv; mitten im Satz ohne passende Rektion (лучше, чем …) keine Erklärung
    else if (e.frage && !(vk && hat(vk)) && (e.i > 0 || opts.filter(o => o[1] !== 'Präp.').length !== 1)) { e.x = null; return; }
    else if (e.frage && !(vk && hat(vk))) { o = opts.find(o => o[1] !== 'Präp.'); }
    else if (vk && hat(vk)) { o = hat(vk); grund = verb + ' verlangt den ' + SB_KASUS_DE[vk]; }
    else if (hat('Nom.')) { o = hat('Nom.'); grund = 'Subjekt'; }
    else if (opts[0][0] === 'ничто' && hat('Gen.')) { o = hat('Gen.'); grund = 'Objekt im verneinten Satz: ничего statt ничто'; }
    else if (hat('Akk.') && (!vk || vk === 'Akk.')) { o = hat('Akk.'); grund = verb ? verb + ' verlangt den Akkusativ' : 'Objekt'; }
    else o = opts[0];
    e.x = { art: 'ni', lemma: o[0], kasus: o[1] }; e.grund = grund;
  });
  return out;
}
// Analyse eines Satzes: je Wort die gewählte Form mit Grund (Kontext: Präposition, нет, у, Verb-Rektion, folgendes Substantiv)
const SB_NUZHEN = { 'нужен': 'männlich', 'нужна': 'weiblich', 'нужно': 'sächlich', 'нужны': 'Plural' };
const SB_MENGE = new Set(['сколько', 'много', 'мало', 'несколько']);
const SB_ZEIT_INSTR = new Set(['утром', 'днем', 'вечером', 'ночью', 'летом', 'зимой', 'весной', 'осенью']);
const SB_KLEINWORT = new Set(['и', 'или', 'ли', 'бы', 'не', 'ни', 'уже', 'еще', 'тоже', 'очень', 'здесь', 'там', 'где', 'когда', 'почему', 'хотя', 'если', 'чтобы', 'что', 'кто', 'как', 'так', 'все', 'эти', 'мои', 'твои', 'чьи', 'свои', 'наши', 'ваши', 'мой', 'твой', 'свой', 'чей', 'этот', 'тот', 'пожалуйста', 'давай', 'давайте', 'сегодня', 'завтра', 'вчера', 'громче', 'медленнее', 'по-русски', 'домой', 'поздно', 'рано', 'много', 'мало']);
const SB_KOPULA = new Set(['быть', 'стать', 'являться', 'становиться', 'называться']);
function sbAnalyse(tokens) {
  const F = sbFormen(), toks = tokens.map(t => normalizeToken(t)), roh = tokens.map(t => t.replace(/[,.!?;:]+$/, '')), out = [];
  let erwartet = null, grund = '', verb = null, halten = false;
  // je Teilsatz (bis zum Komma): Beginn in out, Verb des Teilsatzes (auch Infinitiv) – für Objekt und Rektion (22.12.)
  let klausel = 0, kVerb = null, kUnbekannt = false, kVergUnb = false, rekInf = null, kAnf = toks[0];
  const PF = sbPfPartner();
  const praep = p => PREP_CASES.filter(x => x.prep === p);
  const istInf = x => /(ть|ти|чь|ться|тись)$/.test(x || '');
  const imperSatz = typeof wgState !== 'undefined' && wgState.tool === 'sentence' && wgState.type === 'imperative';
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i], basis = SB_PREP_FORM[t] || t;
    if (i > 0 && /,$/.test(tokens[i - 1]) && t !== 'пожалуйста' && toks[i - 1] !== 'пожалуйста') { erwartet = null; grund = ''; halten = false; klausel = out.length; kVerb = null; kUnbekannt = false; kVergUnb = false; kAnf = t; }
    // Mengenwörter + Genitiv (сколько времени, мало времени); gilt bis zum passenden Wort (Сколько тебе лет)
    if (SB_MENGE.has(t)) { erwartet = ['Gen.']; grund = 'nach ' + t; halten = true; continue; }
    // дома = zu Hause (Adverb), außer nach Adjektiv/это (новые дома, Чьи это дома)
    if (t === 'дома' && !(out.length && out[out.length - 1].art === 'a') && !['это', 'эти', 'мои', 'чьи', 'наши', 'все', 'нужны'].includes(toks[i - 1])) continue;
    // его/её/их vor einem Substantiv: besitzanzeigend (sein/ihr), unveränderlich
    if (['его', 'ее', 'их'].includes(t) && (F.get(toks[i + 1]) || []).some(x => x.art === 'n')) continue;
    if (praep(basis).length) {
      const ps = praep(basis); erwartet = ps.map(x => x.kasus);
      grund = 'nach ' + t; out.push({ i, art: 'prep', prep: basis, form: t, ps }); continue;
    }
    if (t === 'нет' || (t === 'было' && toks[i - 1] === 'не' && !istInf(toks[i + 1])) || (t === 'будет' && toks[i - 1] === 'не' && !istInf(toks[i + 1]))) { erwartet = ['Gen.']; grund = 'nach ' + (t === 'нет' ? 'нет' : 'не ' + t); out.push({ i, art: 'neg' }); continue; }
    if (SB_NI_FORMEN[t] && toks[i - 1] !== 'ни') { out.push({ i, art: 'ni', form: roh[i], opts: SB_NI_FORMEN[t] }); continue; }
    // gebeugtes Fragewort; чем ohne Präposition nur am Satzanfang oder nach Verb mit Instrumental (sonst „als“: лучше, чем …)
    if (SB_FRAGE_FORMEN[t]) { out.push({ i, art: 'ni', frage: true, form: roh[i], opts: SB_FRAGE_FORMEN[t], erw: erwartet, pgrund: grund }); erwartet = null; grund = ''; continue; }
    // нужен/нужна/нужно/нужны (22.12.): Kurzform von нужный, richtet sich nach der Sache im Nominativ (aufgelöst unten)
    if (SB_NUZHEN[t]) { out.push({ i, art: 'kurz', form: roh[i], gen: SB_NUZHEN[t] }); continue; }
    const c0 = F.get(t) || [];
    // все = alle (Plural von весь); всё (mit ё) = alles bleibt ohne Zeile (23.12.)
    if (t === 'все' && !/ё/i.test(tokens[i])) {
      const vorN = (F.get(toks[i + 1]) || []).find(x => x.art === 'n' && x.num === 'pl');
      out.push({ i, art: 'ves', form: roh[i], vor: vorN ? roh[i + 1] : null, grund: vorN ? '' : 'Subjekt', x: { kasus: 'Nom.' } });
      continue;
    }
    // мой vor Substantiv/Adjektiv ist „mein“, nicht die Befehlsform von мыть (22.12.)
    // (nur vor männlichem Singular im Nominativ/Akkusativ – „Мой руки!“ bleibt die Befehlsform)
    const folgtNomen = (F.get(toks[i + 1]) || []).some(x => (x.art === 'n' || x.art === 'a') && ['Nom.', 'Akk.'].includes(x.kasus) && x.num !== 'pl'
      && (x.art === 'a' || nounHas(x.lemma, 'sg') && (!nounDeclensionData[x.lemma] || nounGender(x.lemma, nounDeclensionData[x.lemma]) === 'm')));
    const c = (t === 'мой' && folgtNomen) ? c0.filter(x => x.art !== 'v') : c0;
    if (!c.length && c0.length) continue;
    // Infinitiv (купить, помочь): seine Rektion gilt für die folgenden Wörter (Я хочу купить книгу – купить verlangt den Akkusativ)
    if (istInf(t) && !SB_KLEINWORT.has(t) && !c.some(x => x.art === 'n' || x.art === 'p' || x.art === 'a')) {
      // vollendeter Infinitiv (купить, помочь, пройти): erklären, warum vollendet (22.12.)
      if (t in PF) out.push({ i, art: 'inf', form: roh[i], lemma: t, impf: PF[t], vor: toks[i - 1], kAnf });
      kVerb = t; const k = sbVerbKasus(t);
      if (k) { erwartet = [k]; grund = t + ' verlangt den ' + SB_KASUS_DE[k]; halten = false; if (!rekInf) rekInf = t; }
      continue;
    }
    if (!c.length) {
      // Wort ohne Formentabelle (помощь, музыку): Fall aus Präposition oder Verb davor (26.12.)
      if (erwartet && erwartet.length === 1 && /^[а-яё-]+$/.test(t) && !SB_KLEINWORT.has(t) && !istInf(t) && !/(л|ла|ло|ли|ет|ют|ит|ят|ешь|ишь)$/.test(t)) {
        out.push({ i, art: 'unb', form: roh[i], kasus: erwartet[0], grund });
        if (!(toks[i + 1] && !(F.get(toks[i + 1]) || []).length && !SB_KLEINWORT.has(toks[i + 1]))) { erwartet = null; grund = ''; halten = false; }
        continue;
      }
      if (/(л|ла|ло|ли|й|йте|и|ите)$/.test(t) && !SB_KLEINWORT.has(t)) { kUnbekannt = true; if (/(л|ла|ло|ли)$/.test(t)) kVergUnb = true; }
      continue;
    }
    const vAlle = c.filter(x => x.art === 'v');
    if (vAlle.length && !c.some(x => x.art === 'n' && x.kasus === 'Nom.' && x.lemma === t)) kVerb = kVerb || vAlle[0].lemma;
    // nur ein gebeugtes Verb je Satz – sonst würde z. B. мою (meine) als „ich wasche“ gelesen
    // стоит/стоят bei сколько: стоить (kosten), nicht стоять; am Satzanfang lieber die Befehlsform (Говорите медленнее)
    // weiteres gebeugtes Verb, wenn vollendet (Я хочу, чтобы ты пришёл): nur zur Erklärung des Aspekts
    const vPf = verb && !c.some(x => x.art === 'n' && x.kasus === 'Nom.' && x.lemma === t) && vAlle.find(x => x.pf);
    if (vPf) {
      out.push({ i, art: 'v', zweit: true, form: roh[i], x: vPf, vor: toks[i - 1], kAnf, chtoby: toks.slice(0, i).includes('чтобы') });
      kVerb = vPf.lemma; if (vPf.zeit === 'Vergangenheit') kVergUnb = true; continue;
    }
    // weiteres unvollendetes Verb (Он спросил, знаю ли я его брата): seine Rektion gilt im Teilsatz
    if (verb && vAlle.length && !c.some(x => ['n', 'p', 'a'].includes(x.art))) {
      kVerb = vAlle[0].lemma; const k = sbVerbKasus(kVerb);
      // чтобы + Vergangenheitsform (… чтобы все слышали): erklären (23.12.)
      const vg = vAlle.find(x => x.zeit === 'Vergangenheit');
      if (vg && toks.slice(0, i).includes('чтобы')) out.push({ i, art: 'v', zweit: true, form: roh[i], x: vg, vor: toks[i - 1], kAnf, chtoby: true });
      if (k) { erwartet = [k]; grund = kVerb + ' verlangt den ' + SB_KASUS_DE[k]; halten = false; }
      continue;
    }
    const v = !verb && ((toks.includes('сколько') && vAlle.find(x => x.lemma === 'стоить')) || (i === 0 && vAlle.find(x => x.zeit === 'Imperativ')) || vAlle[0]);
    if (v && !c.some(x => x.art === 'n' && x.kasus === 'Nom.' && x.lemma === t)) {
      kVerb = v.lemma;
      verb = v.lemma; out.push({ i, art: 'v', form: roh[i], x: v, vor: toks[i - 1], kAnf, chtoby: toks.slice(0, i).includes('чтобы') });
      // давай/давайте + мы-Form: Hilfswort, keine Rektion von давать
      const k = ['давай', 'давайте'].includes(t) ? null : sbVerbKasus(v.lemma); if (k && !erwartet) { erwartet = [k]; grund = v.lemma + ' verlangt den ' + SB_KASUS_DE[k]; }
      continue;
    }
    // Substantiv/Pronomen/Adjektiv: erwarteten Fall bevorzugen
    // am Satzanfang ohne Nominativ den Dativ bevorzugen (Им интересно: им = они, Dativ, nicht он, Instrumental)
    const nimm = arten => { const k = c.filter(x => arten.includes(x.art)); return (erwartet && k.find(x => erwartet.includes(x.kasus))) || k.find(x => x.kasus === 'Nom.') || (i === 0 && k.find(x => x.kasus === 'Dat.')) || k[0]; };
    let n = nimm(['n', 'p']); const a = !n || c.some(x => x.art === 'a') ? nimm(['a']) : null;
    if (a && (!n || c.indexOf(a) < c.indexOf(n) || n.lemma !== t)) {
      // Adjektiv: richtet sich nach dem folgenden Substantiv
      const folg = (F.get(toks[i + 1]) || []).filter(x => x.art === 'n');
      let ax = a, nn = (erwartet && folg.find(x => erwartet.includes(x.kasus) && x.kasus === a.kasus)) || folg.find(x => x.kasus === a.kasus) || null;
      // belebter Akkusativ: Adjektiv in Genitiv-Form, das Substantiv steht im Akkusativ (умного студента)
      if (erwartet && erwartet.includes('Akk.') && a.kasus === 'Gen.' && folg.some(x => x.kasus === 'Akk.')) { ax = Object.assign({}, a, { kasus: 'Akk.', belebt: true }); nn = folg.find(x => x.kasus === 'Akk.'); }
      out.push({ i, art: 'a', form: roh[i], x: ax, nach: nn && nn.lemma, grund: erwartet && !erwartet.includes(ax.kasus) ? '' : grund, erwartet });
      continue;
    }
    if (n) {
      const vorher = out.length ? out[out.length - 1] : null;
      // nach einem Adjektiv: Fall und Zahl wie das Adjektiv (на пустые площади – Akkusativ Plural, nicht Präpositiv Singular)
      if (vorher && vorher.art === 'a') {
        const wie = c.find(x => x.art === 'n' && x.kasus === vorher.x.kasus && (vorher.x.num === 'pl') === (x.num === 'pl'));
        if (wie) n = wie;
      }
      const ps = vorher && (vorher.art === 'prep' ? vorher.ps : vorher.art === 'a' && out[out.length - 2] && out[out.length - 2].art === 'prep' ? out[out.length - 2].ps : null);
      // Ortsform auf -у nach в/на (в лесу, на мосту) – gleich lautend mit dem Dativ
      const lok = ps && typeof NOUN_LOCATIVE !== 'undefined' && NOUN_LOCATIVE[n.lemma] && Object.values(NOUN_LOCATIVE[n.lemma]).includes(t);
      if (lok) n = { art: 'n', lemma: n.lemma, kasus: 'Präp.', num: 'sg', lok: true };
      const pe = ps && ps.find(x => x.kasus === n.kasus);
      // Subjekt nach dem Verb (Знаешь ли ты ответы): der vom Verb verlangte Fall gilt für das nächste Wort (22.12.)
      const subjNachVerb = n.art === 'p' && n.kasus === 'Nom.' && erwartet && !erwartet.includes('Nom.') && / verlangt den /.test(grund);
      if (subjNachVerb) { out.push({ i, art: n.art, form: roh[i], x: n, grund: 'Subjekt', erwartet: null }); continue; }
      // der Grund gilt nur, wenn der Fall passt (Если бы я знал, я бы сказал тебе: тебе ist nicht „знать verlangt den Akkusativ“)
      const passt = !erwartet || erwartet.includes(n.kasus);
      let g = passt ? grund : '';
      if (pe) g = 'nach ' + pe.prep + (pe.dual ? ' (' + (pe.hint || pe.de) + ')' : '');
      if (!g && i === 0 && n.kasus === 'Dat.') g = 'Person im Dativ';
      if (!g && n.kasus === 'Instr.' && SB_ZEIT_INSTR.has(t)) g = 'Zeitangabe (wann?)';
      // Objekt im Akkusativ statt „Nominativ – Subjekt“ (22.12.): im Teilsatz gibt es schon ein Subjekt oder eine Befehlsform,
      // und ein Verb (bekannt oder unbekannt, z. B. сделал, открыли); nicht bei быть/это
      const kOut = out.slice(klausel), kopula = (kVerb && SB_KOPULA.has(kVerb)) || toks.slice(0, i).includes('это');
      const hatSubj = kOut.some(e => e.grund === 'Subjekt' || (e.art === 'v' && e.x.zeit === 'Imperativ')) || (imperSatz && klausel === 0) || kVergUnb;
      if (!g && n.kasus === 'Nom.' && !kopula && hatSubj && (kVerb || kUnbekannt)) {
        const akk = c.find(x => ['n', 'p'].includes(x.art) && x.kasus === 'Akk.' && x.lemma === n.lemma && x.num === n.num);
        if (akk) {
          n = akk; g = (kVerb ? kVerb + ': ' : '') + 'Objekt im Akkusativ';
          const adj = out[out.length - 1];
          if (adj && adj.art === 'a' && adj.x.kasus === 'Nom.' && adj.nach === n.lemma) { adj.x = Object.assign({}, adj.x, { kasus: 'Akk.' }); adj.grund = ''; }
        }
      }
      // Pronomen in Genitiv-/Akkusativform ohne Präposition oder нет: Objekt im Akkusativ (Не забывай меня, Как тебя зовут)
      if (!g && n.art === 'p' && n.kasus === 'Gen.') {
        const akk = c.find(x => x.art === 'p' && x.kasus === 'Akk.' && x.lemma === n.lemma);
        if (akk) { n = akk; g = (kVerb && !SB_KOPULA.has(kVerb) ? kVerb + ': ' : '') + 'Objekt im Akkusativ'; }
      }
      if (!g && n.kasus === 'Nom.') g = 'Subjekt';
      out.push({ i, art: n.art, form: roh[i], x: n, grund: g, erwartet });
      if (passt || !halten) { erwartet = null; grund = ''; halten = false; }
    }
  }
  // Kurzform нужен …: nächstes Substantiv im Nominativ; был/была/было/были im selben Satz richtet sich ebenso danach
  out.filter(e => e.art === 'kurz').forEach(e => {
    const n = out.find(x => x.i > e.i && (x.art === 'n' || x.art === 'p') && x.x.kasus === 'Nom.');
    // unbekanntes Wort (z. B. помощь): das nächste Wort, das keine Form von быть und kein Infinitiv ist
    const w = toks.slice(e.i + 1).findIndex(x => !/^(был|была|было|были|будет|будут)$/.test(x));
    const roh = w >= 0 ? tokens[e.i + 1 + w] : null;
    e.nach = n ? n.form : (roh && !/(ть|ти|чь|ться|тись)$/.test(normalizeToken(roh)) && !(F.get(normalizeToken(roh)) || []).length) ? normalizeToken(roh) : null;
    out.filter(x => x.art === 'v' && x.x.lemma === 'быть' && ['Vergangenheit', 'Futur'].includes(x.x.zeit)).forEach(x => { x.nach = e.nach || '(unpersönlich)'; });
  });
  // Мне было холодно, Ему будет грустно: быть ohne Subjekt in der Person im Dativ – unpersönlich
  // (nur vor einem Zustandswort auf -о oder nach нужно/надо/можно/нельзя – Тебе будет нравиться … ist Futur, nicht unpersönlich)
  if (out.some(e => e.grund === 'Person im Dativ') && !out.some(e => e.art === 'kurz' || e.grund === 'Subjekt'))
    out.filter(x => x.art === 'v' && x.x.lemma === 'быть' && !x.nach && ['было', 'будет'].includes(toks[x.i])
      && (['нужно', 'надо', 'можно', 'нельзя'].includes(toks[x.i - 1]) || (/о$/.test(toks[x.i + 1] || '') && !istInf(toks[x.i + 1]))))
      .forEach(x => { x.nach = '(unpersönlich)'; });
  out.filter(e => e.art === 'v' && e.chtoby).forEach(e => {
    const ch = toks.lastIndexOf('чтобы', e.i), s = out.find(x => x.i > ch && x.grund === 'Subjekt');
    e.subj = s ? s.form : null;
  });
  // Rektion für ни-Wörter: im Futur (не будут ждать) zählt der Infinitiv, nicht быть
  return sbNiAufloesen(out, (verb === 'быть' || (verb && !sbVerbKasus(verb))) && rekInf ? rekInf : verb);
}
// чтобы + Vergangenheitsform (23.12.): Hat der Nebensatz ein eigenes Subjekt, steht das Verb in der Vergangenheitsform – auch für Gegenwart und Zukunft
function sbChtobyGrund(e) {
  return 'чтобы + Vergangenheitsform, weil der Nebensatz ein eigenes Subjekt hat' + (e.subj ? ' (' + e.subj + ')' : '') + ' – gemeint ist keine Vergangenheit';
}
// vollendete Verben (22.12.): warum hier vollendet – сможет ← смочь (vollendet, zu мочь): Futur, er/sie-Form – …
function sbPfZeile(e) {
  const lemma = e.art === 'inf' ? e.lemma : e.x.lemma, impf = e.art === 'inf' ? e.impf : (e.x.impf || sbPfPartner()[lemma] || '');
  const kopf = '<b lang="ru">' + htmlEsc(e.form) + '</b>' + (normalizeToken(e.form) === lemma ? ': ' : ' ← ' + htmlEsc(lemma) + ': ')
    + 'vollendet' + (impf ? ' (unvollendet: ' + htmlEsc(impf) + ')' : '');
  if (e.art === 'inf') {
    const grund = e.vor === 'как' ? 'как + vollendeter Infinitiv: Frage nach dem Weg, einmalig ans Ziel'
      : 'einmalige Handlung mit Ergebnis (nicht wiederholt oder andauernd)';
    return kopf + ' – ' + grund;
  }
  const z = e.x.zeit, form = z === 'Vergangenheit' ? 'Vergangenheit, ' + (e.x.person === 'они' ? 'Plural' : SB_PERSON_DE[e.x.person] || e.x.person)
    : sbZeitDe(z) + ', ' + (SB_PERSON_DE[e.x.person] || e.x.person);
  let grund;
  if (z === 'Futur') {
    if (lemma === 'смочь') grund = 'мочь hat keine eigene Zukunft: „können“ in der Zukunft heißt смогу, сможешь, сможет …';
    else if (['давай', 'давайте'].includes(e.vor)) grund = 'давай + мы-Form des vollendeten Verbs: Vorschlag für eine einmalige Handlung';
    else if (['когда', 'если'].includes(e.kAnf)) grund = e.kAnf + ' + vollendete Zukunft: die Handlung ist dann abgeschlossen';
    else grund = 'vollendete Verben haben keine Gegenwart – die Präsens-Endungen bedeuten Zukunft (einmalig, mit Ergebnis)';
  } else if (z === 'Vergangenheit') {
    grund = e.chtoby ? sbChtobyGrund(e) + '; vollendet: ein einmaliges Ergebnis ist gewünscht' : 'abgeschlossene, einmalige Handlung mit Ergebnis';
  } else grund = 'Bitte um eine einmalige Handlung (ein Verbot steht dagegen mit unvollendetem Verb)';
  return kopf + ', ' + form + ' – ' + grund;
}
// Zeilen der Erklärung: nur Wörter, deren Form sich gegenüber der Grundform ändert
function sbErklaerungZeilen(tokens) {
  const alle = [], ana = sbAnalyse(tokens);
  ana.forEach(e => {
    const zeilen = { push: h => alle.push({ html: h, e }) };
    if (e.art === 'v' && e.x.pf) { zeilen.push(sbPfZeile(e)); return; }
    if (e.art === 'inf') { zeilen.push(sbPfZeile(e)); return; }
    if (e.art === 'v') {
      if (normalizeToken(e.form) === e.x.lemma) return;
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b> ← ' + htmlEsc(e.x.lemma) + ': ' + (e.x.zeit === 'Vergangenheit' ? 'Vergangenheit, ' + (e.x.person === 'они' ? 'Plural' : SB_PERSON_DE[e.x.person] || e.x.person) : sbZeitDe(e.x.zeit) + ', ' + (SB_PERSON_DE[e.x.person] || e.x.person))
        + (e.nach ? (e.nach.startsWith('(') ? ' – unpersönlich' : ' – richtet sich nach ' + htmlEsc(e.nach)) : '')
        + (e.chtoby && e.x.zeit === 'Vergangenheit' ? ' – ' + sbChtobyGrund(e) : ''));
    } else if (e.art === 'ves') {
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b> ← весь: Nominativ Plural – „alle“' + (e.vor ? ' (wie ' + htmlEsc(e.vor) + ')' : ', allein stehend als Subjekt'));
    } else if (e.art === 'kurz') {
      // нужен ← нужный: Kurzform männlich – richtet sich nach дом (Nominativ); нужно + Infinitiv: unpersönlich
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b> ← нужный: Kurzform ' + e.gen + (e.nach ? ' – richtet sich nach ' + htmlEsc(e.nach) + ' (die Sache steht im Nominativ)'
        : e.gen === 'sächlich' ? ' – unpersönlich, mit Infinitiv' : ''));
    } else if (e.art === 'n' || e.art === 'p') {
      // auch unveränderte Formen erklären, wenn sie nicht im Nominativ stehen (покупать → билет: Akkusativ = Nominativ)
      const gleich = normalizeToken(e.form) === normalizeToken(e.x.lemma);
      if (gleich && e.x.kasus === 'Nom.') return;
      const nd = e.art === 'n' && nounDeclensionData[e.x.lemma], fs = nd && nd[e.x.num || 'sg'];
      const belebt = fs && e.x.kasus === 'Akk.' && fs['Akk.'] === fs['Gen.'] && fs['Akk.'] !== fs['Nom.'];
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b>' + (gleich ? '' : ' ← ' + htmlEsc(e.x.lemma)) + ': ' + SB_KASUS_DE[e.x.kasus] + (e.x.num === 'pl' ? ' Plural' : '')
        + (e.x.lok ? ' (Ortsform auf -у)' : belebt ? ' (belebt: wie der Genitiv)' : gleich ? ' (gleich dem Nominativ)' : '') + (e.grund ? ' – ' + htmlEsc(e.grund) : ''));
    } else if (e.art === 'ni') {
      // никому ← никто: Dativ – помогать verlangt den Dativ
      if (!e.x || e.x.kasus === 'Nom.') return;
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b> ← ' + htmlEsc(e.x.lemma) + ': ' + SB_KASUS_DE[e.x.kasus]
        + (e.x.kasus === 'Akk.' && (e.x.lemma === 'никто' || e.x.lemma === 'кто') ? ' (belebt: wie der Genitiv)' : '') + (e.grund ? ' – ' + htmlEsc(e.grund) : ''));
    } else if (e.art === 'a') {
      const gl = normalizeToken(e.form) === normalizeToken(e.x.lemma);
      if (gl && e.x.kasus === 'Nom.') return;
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b>' + (gl ? '' : ' ← ' + htmlEsc(e.x.lemma)) + ': ' + SB_KASUS_DE[e.x.kasus] + ' ' + ({ masc: 'männlich', fem: 'weiblich', neut: 'sächlich', plural: 'Plural' })[e.x.gen] + (gl ? ' (gleich dem Nominativ)' : '')
        + (e.x.belebt ? ' (belebt: wie der Genitiv)' : '') + (e.nach ? ' – wie ' + htmlEsc(e.nach) : ''));
    } else if (e.art === 'unb') {
      // Wort ohne Formentabelle: Fall aus Präposition oder Verb (26.12.)
      zeilen.push('<b lang="ru">' + htmlEsc(e.form) + '</b>: ' + SB_KASUS_DE[e.kasus] + (e.grund ? ' – ' + htmlEsc(e.grund) : ''));
    }
  });
  return { zeilen: alle, ana };
}
// ── Erklärung nach dem Aufdecken (26.12.): Satzmuster, wörtlich, Wortstellung, wichtigste Zeile zuerst, „mehr“, Werkzeug-Links ──
const SB_MUSTER = {
  sentence: 'Subjekt (Nominativ) + Verb + Objekt im Fall, den das Verb verlangt',
  prepsentence: 'Subjekt + Verb + Präposition + Fall, den die Präposition verlangt',
  possession: 'у + Person im Genitiv + (есть) + Sache im Nominativ',
  'place.wo': 'в/на + Präpositiv: wo?', 'place.wohin': 'в/на + Akkusativ: wohin?',
  'negation.ne': 'не direkt vor dem Verb', 'negation.net': 'нет / не было / не будет + Genitiv: es gibt kein …',
  'negation.ni': 'ни-Wort + не + Verb: doppelte Verneinung', 'negation.besitz': 'у + Person im Genitiv + нет + Sache im Genitiv',
  'dative.nravitsya': 'Person im Dativ + нравиться + Sache im Nominativ (Subjekt)', 'dative.zustand': 'Person im Dativ + Zustandswort auf -о (unpersönlich)',
  'dative.modal': 'Person im Dativ + нужно/надо/можно/нельзя + Infinitiv', 'dative.nuzhen': 'Person im Dativ + нужен/нужна/нужно/нужны + Sache im Nominativ',
  'question.w': 'Fragewort zuerst, dann Verb und Subjekt', 'question.fall': '(Präposition +) Fragewort im passenden Fall, dann der Rest',
  'question.janein': 'gebaut wie eine Aussage – die Satzmelodie (oder ли) macht die Frage', 'question.fest': 'feste Wendung',
  'modal.hotet': 'Subjekt + хотеть (gebeugt) + Infinitiv', 'modal.moch': 'Subjekt + мочь (gebeugt) + Infinitiv',
  'modal.umet': 'Subjekt + уметь (gebeugt) + Infinitiv: gelernte Fähigkeit', 'modal.dolzhen': 'Subjekt + должен/должна/должны + Infinitiv',
  'imperative.bitte': 'Imperativ (meist vollendet) + Rest', 'imperative.verbot': 'не + Imperativ des unvollendeten Verbs',
  'imperative.davaj': 'давай/давайте + мы-Form (vollendet) oder + Infinitiv (unvollendet)',
  'nebensatz.chtoby': 'Hauptsatz, чтобы + Infinitiv (gleiches Subjekt) oder + Vergangenheitsform (anderes Subjekt)',
  'nebensatz.esli': 'если + Präsens/Zukunft, Hauptsatz – если бы + Vergangenheit: nicht wirklich', 'nebensatz.kogda': 'когда + Nebensatz, Hauptsatz – Zeit wie gemeint, auch Zukunft',
  'nebensatz.hotya': 'хотя + Nebensatz, Hauptsatz: obwohl', 'nebensatz.li': 'Hauptsatz, Wort + ли + Rest: ob',
  'nebensatz.potomu': 'Hauptsatz, потому что + Begründung', 'nebensatz.kotory': 'Bezugswort, который (Geschlecht und Zahl vom Bezugswort, Fall aus dem Nebensatz) …',
  'rede.chto': 'Einleitung, что + Aussage – Zeit wie in der direkten Rede', 'rede.frage': 'Einleitung, Fragewort + Frage – Zeit wie in der direkten Rede',
  'rede.li': 'Einleitung, Wort + ли + Rest', 'rede.chtoby': 'Einleitung (сказал, попросил), чтобы + Vergangenheitsform'
};
const SB_WOERTLICH = {
  possession: 'wörtlich: „bei mir (ist) …“', 'negation.besitz': 'wörtlich: „bei mir ist kein …“', 'negation.net': 'wörtlich: „(es) ist nicht … da“',
  'negation.ni': 'wörtlich: „niemand … nicht“ – im Russischen bleibt не trotzdem stehen',
  'dative.nravitsya': 'wörtlich: „mir gefällt …“ – was gefällt, ist das Subjekt', 'dative.zustand': 'wörtlich: „mir ist kalt / langweilig …“',
  'dative.modal': 'wörtlich: „mir ist nötig / erlaubt … zu …“', 'dative.nuzhen': 'wörtlich: „mir ist … nötig“'
};
// wichtigste Zeile je Satzart (wird hervorgehoben und nach oben gestellt)
const SB_FOKUS = {
  sentence: e => / verlangt den /.test(e.grund || ''), prepsentence: e => /^nach /.test(e.grund || ''), place: e => /^nach /.test(e.grund || ''),
  possession: e => /^nach у/.test(e.grund || ''), 'negation.net': e => /^nach (нет|не было|не будет)/.test(e.grund || ''), 'negation.ni': e => e.art === 'ni',
  'negation.besitz': e => /^nach (у|нет|не было|не будет)/.test(e.grund || ''), 'negation.ne': e => e.art === 'v',
  dative: e => e.grund === 'Person im Dativ' || e.art === 'kurz', 'question.fall': e => e.art === 'ni', modal: e => e.art === 'v' && !e.zweit,
  imperative: e => e.art === 'v' && e.x && e.x.zeit === 'Imperativ', 'nebensatz.chtoby': e => !!e.chtoby, 'rede.chtoby': e => !!e.chtoby
};
const SB_KOMMA_WORT = ['что', 'чтобы', 'если', 'когда', 'потому', 'который', 'которая', 'которое', 'которые', 'которую', 'котором', 'хотя', 'где', 'кто', 'почему', 'куда', 'сколько'];
function sbWortstellung(tokens, typ, u) {
  const toks = tokens.map(t => normalizeToken(t)), z = [];
  const li = toks.indexOf('ли');
  if (li > 0) z.push('<b lang="ru">ли</b> steht direkt hinter dem Wort, nach dem gefragt wird (hier: ' + htmlEsc(tokens[li - 1].replace(/[,.!?]+$/, '')) + ')');
  if (typ === 'question' && (u === 'w' || u === 'fall')) z.push('Das Fragewort steht am Satzanfang');
  if ((typ === 'negation' && u === 'ne') || (typ === 'imperative' && u === 'verbot')) z.push('<b lang="ru">не</b> steht direkt vor dem verneinten Wort, meist vor dem Verb');
  const k = toks.findIndex((t, i) => i > 0 && /,$/.test(tokens[i - 1]) && SB_KOMMA_WORT.includes(t));
  if (k > 0) z.push('Vor <b lang="ru">' + htmlEsc(toks[k] === 'потому' ? 'потому что' : toks[k]) + '</b> steht im Russischen immer ein Komma');
  else if (SB_KOMMA_WORT.includes(toks[0]) && tokens.some(t => /,$/.test(t)) && typ !== 'question') z.push('Der Nebensatz mit <b lang="ru">' + htmlEsc(toks[0]) + '</b> wird durch ein Komma abgetrennt');
  return z;
}
// Werkzeug zum Üben einer Zeile
function sbLinkFuer(e) {
  if (!e) return null;
  if ((e.art === 'v' && e.x && e.x.pf) || e.art === 'inf') return ['openAspect()', 'Aspekt'];
  if (e.art === 'ni' && !e.frage) return ['openNi()', 'ни-Wörter'];
  if (/ verlangt den /.test(e.grund || '')) return ['openRektion()', 'Rektion'];
  if (/^nach (в|во|на|с|со|к|ко|о|об|от|из|у|за|под|над|перед|по|без|для|до|после|через|про)( |$)/.test(e.grund || '')) return ['openCaseDrill()', 'Präpositionen'];
  if (e.art === 'v') return ['openConjugate()', 'Konjugieren'];
  if (e.art === 'n') return ['openCaseForm(\'noun\')', 'Kasus bilden'];
  return null;
}
function sbErklaerung(tokens) {
  const { zeilen } = sbErklaerungZeilen(tokens);
  const satzbau = typeof wgState !== 'undefined' && wgState.tool === 'sentence';
  const it = satzbau && typeof sbState !== 'undefined' ? SB_ITEMS.find(i => sbItemId(i) === sbState.currentId) : null;
  const typ = satzbau ? wgState.type : null, u = it && typ ? sbUnterart(typ, it) : null, tu = typ + (u ? '.' + u : '');
  const kopf = [], fuss = [];
  if (satzbau) {
    const muster = SB_MUSTER[tu] || SB_MUSTER[typ];
    if (muster) kopf.push('<span class="sb-muster">Muster: ' + htmlEsc(muster) + '</span>');
    const w = SB_WOERTLICH[tu] || SB_WOERTLICH[typ];
    if (w) kopf.push('<span class="sb-woertlich">' + htmlEsc(w) + '</span>');
    sbWortstellung(tokens, typ, u).forEach(x => fuss.push('<span class="sb-stellung">Wortstellung: ' + x + '</span>'));
  }
  const fok = satzbau && (SB_FOKUS[tu] || SB_FOKUS[typ]);
  const z = zeilen.map(x => ({ html: x.html, e: x.e, fokus: !!(fok && fok(x.e)) }));
  const sortiert = z.filter(x => x.fokus).concat(z.filter(x => !x.fokus));
  const html = x => '<span' + (x.fokus ? ' class="sb-fokus"' : '') + '>' + x.html + '</span>';
  // höchstens 4 Wortzeilen sichtbar, der Rest hinter „mehr“
  const sichtbar = sortiert.slice(0, 4).map(html).join(''), rest = sortiert.slice(4).map(html).join('');
  const links = [...new Map(sortiert.map(x => sbLinkFuer(x.e)).filter(Boolean).map(l => [l[1], l])).values()];
  const linkZeile = satzbau && links.length ? '<span class="sb-links">Üben: ' + links.map(([f, n]) => '<button type="button" class="sb-link" onclick="' + f + '">' + n + '</button>').join(' · ') + '</span>' : '';
  const teile = kopf.join('') + sichtbar + (rest ? '<details class="sb-mehr"><summary>mehr (' + (sortiert.length - 4) + ')</summary>' + rest + '</details>' : '') + fuss.join('') + linkZeile;
  return teile ? '<span class="sb-erkl">' + teile + '</span>' : '';
}
// Tipp: Wort der Eingabe ist eine andere Form desselben Wortes (falscher Fall, falsche Person) oder Präposition nicht angepasst
function sbTipps(userVal, tokens) {
  const F = sbFormen(), ana = sbAnalyse(tokens), user = userVal.trim().split(/\s+/).map(normalizeToken), tipps = [];
  ana.forEach(e => {
    if (!e.x) return;
    const soll = normalizeToken(e.form); if (user.includes(soll)) return;
    const u = user.find(w => (F.get(w) || []).some(x => x.lemma === e.x.lemma && x.art === e.x.art));
    if (!u) return;
    if (e.art === 'v') {
      const ux = (F.get(u) || []).find(x => x.lemma === e.x.lemma);
      const form = x => (x.zeit === 'Vergangenheit' ? 'Vergangenheit, ' + (x.person === 'они' ? 'Plural' : SB_PERSON_DE[x.person] || x.person) : sbZeitDe(x.zeit) + ', ' + (SB_PERSON_DE[x.person] || x.person));
      tipps.push('Du hast „' + u + '“ geschrieben (' + form(ux) + ') – richtig ist „' + e.form + '“ (' + form(e.x) + ')' + (e.nach && !e.nach.startsWith('(') ? ', richtet sich nach ' + e.nach : '') + '.');
    } else {
      const ks = [...new Set((F.get(u) || []).filter(x => x.lemma === e.x.lemma).map(x => SB_KASUS_DE[x.kasus]))];
      const g = e.grund || '', m = g.match(/^(.+) verlangt den (.+)$/);
      const warum = m ? ', weil ' + m[1] + ' den ' + m[2] + ' verlangt' : /^nach /.test(g) ? ' – ' + g : g ? ' – ' + g : '';
      tipps.push('Du hast „' + u + '“ geschrieben (' + (ks.length ? ks.join(' oder ') : 'andere Form') + ') – richtig ist „' + e.form + '“ (' + SB_KASUS_DE[e.x.kasus] + ')' + warum + '.');
    }
  });
  // Präposition nicht angepasst (в → во, с → со, о → об)
  ana.filter(e => e.art === 'prep' && e.form !== e.prep && user.includes(e.prep) && !user.includes(e.form)).forEach(e => tipps.push('Hier heißt es ' + e.form + ' statt ' + e.prep + ' (' + (e.prep === 'о' ? 'vor Vokal' : 'vor Konsonantengruppe') + ').'));
  return tipps.slice(0, 2);
}
// Vergleicht die Eingabe Wort für Wort mit den Ziel-Bausteinen und zeigt jeden
// Baustein einzeln: korrekte grün, abweichende mit Teilrückmeldung (grüner
// gemeinsamer Anfang + roter Rest). So ist erkennbar, welches Wort falsch war.
function wordgroupBreakdown(userVal, targetTokens) {
  const userTokens = userVal.trim().replace(/\s+/g, ' ').split(' ');
  return targetTokens.map((tok, i) => {
    const u = userTokens[i] || '';
    if (normalizeYo(u.toLowerCase()) === normalizeYo(tok.toLowerCase()))
      return '<span class="stem-ok">' + tok + '</span>';
    return partialFeedbackHtml(u, tok);
  }).join(' ');
}

function revealWordgroup() {
  if (!wgState.current) return;
  if (wgState.answerMode === 'type') {
    const input = wgEl('input');
    input.value = wgState.current.answer;
    input.className = 'conj-input revealed';
  } else {
    wgEl('answer-row').textContent = wgState.current.answer;
  }
  const neu = !wgState.answered;
  wgState.answered = true;
  sbArtAufdecken();
  wgSyncSpeak(); renderWgStepwise();
  if (neu) { wgOfferRate(); speakWordgroupAuto(); }
}
// Wortgruppen: richtige Antwort mit ihrem Wortlaut merken (höchstens 3 verschiedene) – Grundlage für „gelernt“
function wgMark(cur, ok) {
  progressMark('wordgroup', cur.srsKey, ok);
  const e = (loadGrammarSrs().wordgroup || {})[cur.srsKey]; if (!e) return;
  if (!Array.isArray(e.w)) e.w = [];
  const a = cur.fullAnswer || cur.answer;
  if (ok && a && !e.w.includes(a) && e.w.length < 3) { e.w.push(a); saveGrammarSrs(); }
}
// Lösung ganz aufgedeckt (auf einmal oder Wort für Wort): Selbstbewertung; „Prüfen“ führt weiter
function wgOfferRate() {
  const cur = wgState.current;
  wgState.revealed = true; wgState.rOk = false;
  sbArtAufdecken();
  if (cur.srsKey) progressSeen('wordgroup', cur.srsKey);
  if (cur.sbId) progressSeen(sbSrsKey(), cur.sbId);
  wgEl('result').innerHTML = sbErklaerung((cur.fullAnswer || cur.answer).split(' '));
  gtRateOffer(wgEl('result'), ok => {
    wgState.done++; if (ok) wgState.correct++; wgState.rOk = ok;
    if (cur.srsKey) wgMark(cur, ok);
    if (cur.sbId) progressMark(sbSrsKey(), cur.sbId, ok);
    wgEl('score').textContent = wgState.correct + ' von ' + wgState.done + ' richtig';
  }, nextWordgroup);
}

// Deckt die Lösung Wort für Wort auf: jeder Druck zeigt das nächste Wort.
// Im Bausteine-Modus wird der passende Baustein gleich mitgesetzt.
function revealWordgroupStep() {
  if (!wgState.current) return;
  const toks = wgState.current.tokens || [];
  if (wgState.revealStep >= toks.length) return;
  wgState.revealStep++;
  let gesprochen = false;   // Baustein-Klick liest das Wort schon vor
  if (wgState.answerMode === 'click') {
    const wort = toks[wgState.revealStep - 1];
    const btn = [...wgEl('word-bank').querySelectorAll('button')]
      .find(b => b.textContent === wort && !b.disabled);
    if (btn) { btn.click(); gesprochen = true; }
  }
  renderWgStepwise();
  wgSyncSpeak();
  // Wort-Tipp vorlesen; beim letzten Wort den ganzen Satz
  if (wgState.revealStep < toks.length) { if (!gesprochen) wgAutoSpeak(toks[wgState.revealStep - 1]); }
  else if (!wgState.answered) speakWordgroupAuto();
  // alles aufgedeckt = Lösung gezeigt
  if (wgState.revealStep >= toks.length) {
    const neu = !wgState.answered;
    wgState.answered = true;
    sbArtAufdecken();
    wgSyncSpeak();
    if (wgState.answerMode === 'type') {
      const input = wgEl('input');
      input.value = wgState.current.answer;
      input.className = 'conj-input revealed';
    }
    renderWgStepwise();
    if (neu) wgOfferRate();
  }
}
// Zeigt die bisher aufgedeckten Wörter, der Rest bleibt als Platzhalter stehen
function renderWgStepwise() {
  const el = wgEl('stepwise');
  if (!el) return;
  const toks = (wgState.current && wgState.current.tokens) || [];
  // nach dem Aufdecken steht die Lösung im Eingabefeld – hier nicht noch einmal (12.11.)
  if (!wgState.revealStep || !toks.length || (wgState.answered && wgState.answerMode !== 'click')) { el.style.display = 'none'; el.innerHTML = ''; return; }
  el.style.display = '';
  el.textContent = '';
  toks.forEach((t, i) => {
    if (i) el.appendChild(document.createTextNode(' '));
    if (i < wgState.revealStep) {
      el.appendChild(document.createTextNode(t));
    } else {
      const sp = document.createElement('span');
      sp.className = 'wg-step-open';
      sp.textContent = '·'.repeat(Math.max(2, t.length));
      el.appendChild(sp);
    }
  });
}

function nextWordgroup() {
  if (wgState.current && wgState.current.sbId && !wgState.answered) progressSeen(sbSrsKey(), wgState.current.sbId);
  if (gtRundeWeiter(wgRundeId(), wgState.current, wgState.answered && wgState.rOk)) return;
  restartWordgroup();
}

// ── Kasus bilden: Substantive und Adjektive (zwei Werkzeuge, ein Motor) ──
// Ein Wort steht in der Grundform, gefragt ist eine bestimmte Form davon.
// Die Formen kommen aus denselben kuratierten Tabellen wie die Wortgruppen,
// es wird nichts abgeleitet. t = 'noun' (Panel caseform) oder 'adj' (caseadj).
const CF_KASUS = ['Nom.', 'Gen.', 'Dat.', 'Akk.', 'Instr.', 'Präp.'];
const CF_KASUS_NAME = { 'Nom.': 'Nominativ', 'Gen.': 'Genitiv', 'Dat.': 'Dativ',
  'Akk.': 'Akkusativ', 'Instr.': 'Instrumental', 'Präp.': 'Präpositiv' };
const CF_GENUS_NAME = { masc: 'männlich', fem: 'weiblich', neut: 'sächlich' };
const cfNewState = extra => Object.assign({
  number: 'mixed',     // mixed | sg | pl
  kasus: 'all',
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
  lastInput: '',
  hintVisible: true,   // Deklinationsklasse bzw. Adjektivtyp hinter der Aufgabe
  regOnly: false,      // nur regelmäßige Wörter (Substantive, 12.11.)
  queue: [],           // vorbereitete Runde nach Lernstand (Substantive, 12.11.)
}, extra || {});
const caseFormState = cfNewState();                    // Substantive
const caseAdjState = cfNewState({ genus: 'all' });     // Adjektive: all | masc | fem | neut
// je Werkzeug: Zustand, Kennung im HTML (Panel/Felder), Kürzel der Schalter, Lernstand-Schlüssel
const CF_TOOLS = {
  noun: { s: caseFormState, p: 'caseform', k: 'cf', srs: 'caseform', },
  adj:  { s: caseAdjState,  p: 'caseadj',  k: 'ca', srs: 'caseadj',  },
};
const cfT = t => CF_TOOLS[t === 'adj' ? 'adj' : 'noun'];

function toggleCaseFormHint(t) {
  const c = cfT(t);
  c.s.hintVisible = !c.s.hintVisible;
  saveToolSettings();
  applyCaseFormHint(t);
}
// Knopf und Hinweiszeile an den aktuellen Zustand angleichen
function applyCaseFormHint(t) {
  const c = cfT(t);
  const btn = document.getElementById(c.k + '-hint-toggle');
  if (btn) {
    setGtToggle(btn, c.s.hintVisible);
  }
  const el = document.getElementById(c.p + '-class');
  if (el) el.style.display = c.s.hintVisible ? '' : 'none';
}
function toggleCaseFormInfo(t) {
  const el = document.getElementById(cfT(t).p + '-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
// Schalter-Markierungen (Zahl, Genus, Fall) nachziehen
function markCaseFormButtons(t) {
  const c = cfT(t);
  ['mixed', 'sg', 'pl'].forEach(x => {
    const b = document.getElementById(c.k + '-num-' + x);
    if (b) b.classList.toggle('active', x === c.s.number);
  });
  if (c.s.genus) ['all', 'masc', 'fem', 'neut'].forEach(x => {
    const b = document.getElementById(c.k + '-gen-' + x);
    if (b) b.classList.toggle('active', x === c.s.genus);
  });
  const sw = document.getElementById(c.k + '-case-switcher');
  if (sw) {
    const liste = cfKasusListe(c.s);
    sw.querySelectorAll('[data-v]').forEach(b => {
      const an = b.dataset.v === 'all' ? c.s.kasus === 'all' : c.s.kasus !== 'all' && liste.includes(b.dataset.v);
      b.classList.toggle('active', an); b.setAttribute('aria-pressed', an ? 'true' : 'false');
      if (t !== 'adj' && b.dataset.v === 'Nom.') { b.disabled = c.s.number === 'sg'; b.title = b.disabled ? 'Nominativ Singular ist das Wort selbst' : 'Nominativ'; }
    });
  }
  setGtToggle(document.getElementById(t === 'adj' ? 'ca-reg-toggle' : 'cf-reg-toggle'), c.s.regOnly);
}
function setCaseFormNumber(v, t) {
  cfT(t).s.number = v;
  cfT(t).s.queue = [];
  cfNomPruefen(t);
  markCaseFormButtons(t);
  saveToolSettings();
  restartCaseForm(t);
}
function setCaseFormGenus(v) {
  caseAdjState.genus = v;
  markCaseFormButtons('adj');
  saveToolSettings();
  restartCaseForm('adj');
}
// mehrere Fälle wählbar (12.11.): Klick schaltet einen Fall dazu/weg, „Alle“ setzt zurück; gespeichert als „Gen.,Präp.“
function cfKasusListe(st) { return st.kasus === 'all' ? CF_KASUS.slice() : st.kasus.split(',').filter(k => CF_KASUS.includes(k)); }
const cfKasusOk = v => v === 'all' || (typeof v === 'string' && v.split(',').every(k => CF_KASUS.includes(k)));
function setCaseFormCase(v, t) {
  const c = cfT(t), st = c.s;
  if (v === 'all') st.kasus = 'all';
  else {
    const set = st.kasus === 'all' ? [] : cfKasusListe(st);
    const neu = set.includes(v) ? set.filter(k => k !== v) : set.concat(v);
    const geordnet = CF_KASUS.filter(k => neu.includes(k));
    st.kasus = !geordnet.length || geordnet.length === CF_KASUS.length ? 'all' : geordnet.join(',');
  }
  cfNomPruefen(t);
  st.queue = [];
  markCaseFormButtons(t);
  saveToolSettings();
  restartCaseForm(t);
}
// Substantive: Nominativ Singular ist das Wort selbst – mit „Singular“ ist „Nom“ gesperrt
function cfNomPruefen(t) {
  const st = cfT(t).s;
  if (t !== 'adj' && st.number === 'sg' && st.kasus !== 'all' && cfKasusListe(st).includes('Nom.')) {
    const rest = cfKasusListe(st).filter(k => k !== 'Nom.');
    st.kasus = rest.length ? rest.join(',') : 'all';
  }
}
function toggleCaseAdjReg() {
  caseAdjState.regOnly = !caseAdjState.regOnly;
  setGtToggle(document.getElementById('ca-reg-toggle'), caseAdjState.regOnly);
  saveToolSettings(); restartCaseForm('adj'); updateGtSettingsSummary();
}
// regelmäßig heißt bei Adjektiven: harter Stamm ohne Schreibregel, weichen Stamm oder Endbetonung
function adjIstRegel(a) { return /^hart(, betonter Stamm)?$/.test((declensionData[a] || {}).typeLabel || ''); }
function toggleCaseFormReg() {
  caseFormState.regOnly = !caseFormState.regOnly; caseFormState.queue = [];
  setGtToggle(document.getElementById('cf-reg-toggle'), caseFormState.regOnly);
  saveToolSettings(); restartCaseForm('noun'); updateGtSettingsSummary();
}
function openCaseForm(t) {
  const c = cfT(t);
  c.s.done = 0;
  c.s.correct = 0;
  markCaseFormButtons(t);
  restartCaseForm(t);
  showGrammarPanel(c.p);
}
function openCaseAdj() { openCaseForm('adj'); }
// Zahl aller möglichen Aufgaben für den Fortschritt in der Kopfzeile
function caseFormTotal(t) {
  if (t === 'adj') return Object.keys(declensionData).length * (4 * 6 + 2 - 2);   // 4 Genera × 6 Fälle + belebter Akk. m/Pl − Nom. m und Akk. m (Ding) = Grundform
  // ohne Nominativ Singular: der ist das vorgegebene Wort selbst (12.11.)
  return Object.values(nounDeclensionData).reduce((n, d) =>
    n + ['sg', 'pl'].reduce((m, num) => m + Object.entries(d[num] || {}).filter(([k, f]) => f && f !== '—' && !cfIstGrundform(d, num, k)).length, 0), 0);
}
// Nicht gefragt und nicht gezählt wird nur die Grundform selbst: Nom. Sg. (bei деньги: Nom. Pl.).
// Formen, die ihr gleichen (Akk. стол, Gen. Pl. глаз), sind Stoff und zählen (Prüfung 12.11.)
function cfIstGrundform(d, num, k) { return k === 'Nom.' && (num === 'sg' || !(d.sg && d.sg['Nom.'] && d.sg['Nom.'] !== '—')); }
function cfZaehlt(id) {
  const m = /^n:(.+):(sg|pl):(.+)$/.exec(id); if (!m) return true;
  const d = nounDeclensionData[m[1]]; if (!d) return false;
  return !cfIstGrundform(d, m[2], m[3]);
}
// Mini-Kontext (12.11.): typische Wendung vor/nach dem Feld, nur mit Wörtern aus dem Wortschatz
const CF_RAHMEN = {
  'Nom.': { pl: ['Это', '.'] }, 'Gen.': { sg: ['нет', ''], pl: ['много', ''] }, 'Dat.': { sg: ['к', ''], pl: ['к', ''] },
  'Akk.': { sg: ['Я вижу', '.'], pl: ['Я вижу', '.'] }, 'Instr.': { sg: ['с', ''], pl: ['с', ''] }, 'Präp.': { sg: ['Я думаю о', '.'], pl: ['Я думаю о', '.'] },
};
// Lautregeln: об vor Vokal (об окне), со vor с/з/ш/ж + Konsonant (со словарём)
function cfRahmen(task) {
  const r = (CF_RAHMEN[task.kasus] || {})[task.number]; if (!r) return null;
  const f = String(task.answer).split(/\s*[\/|]\s*/)[0].toLowerCase();
  let pre = r[0];
  if (/(^| )о$/.test(pre) && /^[аоуэи]/.test(f)) pre = pre.replace(/о$/, 'об');
  if (pre === 'с' && /^[сзшж][бвгджзйклмнпрстфхцчшщ]/.test(f)) pre = 'со';
  return [pre, r[1]];
}
function cfRahmenText(task, form) { const r = cfRahmen(task); return r ? (r[0] + ' ' + form + r[1]).trim() : form; }
// Aufgabe für ein Substantiv in Zahl und Fall
function cfNounTask(noun, number, kasus) {
  const d = nounDeclensionData[noun];
  return {
    word: noun, de: d.de, number, kasus,
    answer: d[number][kasus],
    frage: CF_KASUS_NAME[kasus] + ' ' + (number === 'pl' ? 'Plural' : 'Singular'),
    zusatz: d.typeLabel || '',
    id: 'n:' + noun + ':' + number + ':' + kasus,
  };
}
// 5: Runde nach Lernstand – fällige, zuletzt falsche, neue, dann die am längsten nicht geübten
function cfNounPool(st) {
  const kas = cfKasusListe(st), nums = st.number === 'mixed' ? ['sg', 'pl'] : [st.number], pool = [];
  Object.keys(nounDeclensionData).forEach(n => {
    if (st.regOnly && isIrregularNoun(n)) return;
    const d = nounDeclensionData[n];
    nums.forEach(num => kas.forEach(k => {
      const f = (d[num] || {})[k];
      if (!f || f === '—' || cfIstGrundform(d, num, k)) return;
      pool.push([n, num, k]);
    }));
  });
  return musterFrei(pool, 'caseform', x => 'n:' + x.join(':'));
}
// Klassen der Auswahl (4.12.): Lernstand-Gruppe k (0 fällig, 1 zuletzt falsch, 2 neu, 3 gelernt) – offene zählende Aufgaben
// vor offener Übung, gelernte (zählend oder Übung) zuletzt: 0–2 zählend, 3–5 Übung, 6 gelernt
function gtKlasse(k, zaehlt) { return k < 3 ? (zaehlt ? k : k + 3) : 6; }
// Werkzeuge, die ihre Aufgaben zufällig bauen (Kasus bilden Adjektive, Pronomen umformen, Wortgruppen), wählen seit 13.11.
// aus mehreren Kandidaten nach Lernstand: fällig → zuletzt falsch → neu → am längsten nicht geübt (zählende zuerst)
function gtBesteAufgabe(build, key, idOf, n) {
  const srs = loadGrammarSrs()[key] || {}, life = loadLifetime().g[key] || {}, now = Date.now(), seen = new Set(), k = [];
  for (let i = 0; i < (n || 14) * 3 && k.length < (n || 14); i++) { const t = build(); if (!t) continue; const id = idOf(t); if (id == null) return t; if (!seen.has(id)) { seen.add(id); k.push(t); } }
  if (!k.length) return null;
  const klasse = t => { const id = idOf(t), e = life[id], x = srs[id]; return gtKlasse(e && e.d && e.d < LIFE_RUNS_MAX && lifeNextDue(e) <= now ? 0 : x && !srsDone(x) ? 1 : !x ? 2 : 3, gtZaehlt(key, id)); };
  const beste = Math.min(...k.map(klasse)), pool = k.filter(t => klasse(t) === beste);
  if (beste === 6) pool.sort((a, b) => ((srs[idOf(a)] || {}).lastSeen || 0) - ((srs[idOf(b)] || {}).lastSeen || 0));
  return beste === 6 ? pool[0] : pool[Math.floor(Math.random() * pool.length)];
}
function cfNounRound(st) { return gtLernstandRunde(cfNounPool(st), 'caseform', x => 'n:' + x.join(':'), x => x[0]); }
// Runde nach Lernstand (12.11.): fällige, zuletzt falsche, neue, dann die am längsten nicht geübten;
// jedes Wort (wortOf) höchstens einmal je Runde. Kasus bilden und Zahl + Substantiv.
function gtLernstandRunde(pool, key, idOf, wortOf) {
  const srs = loadGrammarSrs()[key] || {}, life = loadLifetime().g[key] || {}, now = Date.now();
  const g = [[], [], [], [], [], [], []];
  shuffleInPlace(pool.slice()).forEach(x => {
    const id = idOf(x), e = life[id], s = srs[id];
    g[gtKlasse(e && e.d && e.d < LIFE_RUNS_MAX && lifeNextDue(e) <= now ? 0 : s && !srsDone(s) ? 1 : !s ? 2 : 3, gtZaehlt(key, id))].push(x);
  });
  const zuletzt = x => (srs[idOf(x)] || {}).lastSeen || 0;
  g[6].sort((a, b) => zuletzt(a) - zuletzt(b));
  const runde = [], [quelle, grenze] = gtRundeQuelle(g);
  for (const x of quelle) { if (runde.length >= grenze) break; if (!runde.some(y => wortOf(y) === wortOf(x))) runde.push(x); }
  return shuffleInPlace(runde);
}
// zieht eine Aufgabe: Wort, Numerus, Kasus (bei Adjektiven auch Genus und Belebtheit)
function buildCaseFormTask(t) {
  const c = cfT(t), st = c.s;
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];
  const kasus = rand(cfKasusListe(st));
  let number = st.number;
  if (number === 'mixed') number = Math.random() < 0.5 ? 'sg' : 'pl';
  const zahl = number === 'pl' ? 'Plural' : 'Singular';

  if (c === CF_TOOLS.noun) {
    if (!st.queue.length) st.queue = cfNounRound(st);
    const x = st.queue.shift();
    if (x) return cfNounTask(...x);
    const nouns = Object.keys(nounDeclensionData).filter(n => {
      const d = nounDeclensionData[n][number];
      return d && d[kasus] && d[kasus] !== '—';
    });
    if (!nouns.length) return null;
    const noun = rand(nouns);
    const d = nounDeclensionData[noun];
    // Form gleich der Grundform (стол → Nominativ Singular) nur, wenn der Fall eigens gewählt ist
    if (st.kasus === 'all' && d[number][kasus] === noun) return null;
    return {
      word: noun, de: d.de, number, kasus,
      answer: d[number][kasus],
      frage: CF_KASUS_NAME[kasus] + ' ' + zahl,
      zusatz: d.typeLabel || '',
      id: 'n:' + noun + ':' + number + ':' + kasus,
    };
  }
  const adj = rand(Object.keys(declensionData).filter(a => !st.regOnly || adjIstRegel(a)));
  const d = declensionData[adj];
  // im Plural gibt es kein Genus; ein gewähltes Genus gilt nur für den Singular
  if (number === 'pl' && st.genus !== 'all' && st.number === 'mixed') number = 'sg';
  const gk = number === 'pl' ? 'plural' : (st.genus === 'all' ? rand(['masc', 'fem', 'neut']) : st.genus);
  if (!d[gk] || !d[gk][kasus]) return null;
  let answer = d[gk][kasus];
  let belebt = '';
  // Akkusativ männlich und Plural: Lebewesen wie Genitiv, Dinge wie Nominativ
  if (kasus === 'Akk.' && (gk === 'masc' || gk === 'plural')) {
    const lebewesen = Math.random() < 0.5;
    if (lebewesen) answer = d[gk]['Gen.'];
    belebt = lebewesen ? 'Lebewesen' : 'Ding';
  }
  // Grundform (Nom. m, Akk. m Ding) nur, wenn genau dieser Fall gewählt ist; молодой (f Gen.) = Grundform wird gefragt (12.11.)
  if (cfKasusListe(st).length > 1 && gk === 'masc' && answer === adj && (kasus === 'Nom.' || kasus === 'Akk.')) return null;
  return {
    word: adj, de: d.de, number, kasus, gk,
    answer,
    frage: CF_KASUS_NAME[kasus] + ' ' + (number === 'pl' ? 'Plural' : 'Singular')
      + (number === 'pl' ? '' : ' · ' + CF_GENUS_NAME[gk]) + (belebt ? ' · ' + belebt : ''),
    zusatz: d.typeLabel || '',
    id: 'a:' + adj + ':' + gk + ':' + kasus + (belebt === 'Lebewesen' ? ':belebt' : ''),
  };
}
function restartCaseForm(t) {
  const c = cfT(t), st = c.s;
  let task = gtRundeZwang(c.k);
  // Formen sicherer Muster auslassen (Adjektive werden zufällig gezogen); findet sich nichts anderes, gilt jede Aufgabe
  if (!task && t === 'adj') {
    // zählende Formen zuerst (4.12.): solange davon welche offen sind, nur sie (findet der Zufall keine, auch andere)
    const srs = loadGrammarSrs().caseadj || {}, offen = musterBauen().items.caseadj.some(([k, id]) => gtZaehlt(k, id) && !srsDone(srs[id]));
    const bau = egal => { for (let i = 0; i < 60; i++) { const x = buildCaseFormTask(t); if (x && (egal || (!musterGesperrt('caseadj', x.id) && (!offen || i >= 40 || gtZaehlt('caseadj', x.id))))) return x; } return null; };
    task = gtBesteAufgabe(() => bau(false), 'caseadj', x => x.id) || bau(true);
  }
  for (let i = 0; i < 400 && !task; i++) task = buildCaseFormTask(t);
  st.current = task;
  gtZaehltMarke('overlay-' + c.p, c.srs, task ? task.id : null);
  st.answered = false;
  st.lastCorrect = false;
  st.lastInput = '';
  const input = document.getElementById(c.p + '-input');
  if (input) { input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input); }
  const q = document.getElementById(c.p + '-q');
  if (q && task) {
    // 1: gesuchte Form als deutliches Abzeichen, darunter die Fragewörter (12.11.)
    const teile = [task.kasus, task.number === 'pl' ? 'Pl.' : 'Sg.'];
    if (task.gk && task.number !== 'pl') teile.push(CF_GENUS_NAME[task.gk]);
    if (/Lebewesen|Ding/.test(task.frage)) teile.push(task.frage.split(' · ').pop());
    q.innerHTML = '<span class="case-prep" lang="ru">' + task.word + '</span>' + task.de
      + '<span class="cf-form-chip" title="gesuchte Form: ' + task.frage + '">' + teile.join(' · ') + '</span>'
      + (t !== 'adj' && NOUN_FRAGE[task.kasus] ? '<span class="cf-frage" lang="ru">' + NOUN_FRAGE[task.kasus] + '</span>' : '')
      + (t !== 'adj' ? '<span class="conj-dots cf-dots" id="caseform-dots"></span>' : '')
      + (task.zusatz ? '<span class="case-hint" id="' + c.p + '-class">' + task.zusatz + '</span>' : '');
    applyCaseFormHint(t);
    if (t !== 'adj') cfDots(task);
  }
  // höchstens Fall + Zahl (Genus und Belebtheit stehen im Abzeichen)
  if (input && task) input.placeholder = CF_KASUS_NAME[task.kasus] + ' ' + (task.number === 'pl' ? 'Plural' : 'Singular') + ' eingeben…';
  if (t !== 'adj') {
    const r = task ? cfRahmen(task) : null;
    document.getElementById('caseform-pre').textContent = r ? r[0] : '';
    document.getElementById('caseform-post').textContent = r ? r[1] : '';
  }
  const res = document.getElementById(c.p + '-result');
  if (res) res.textContent = '';
  const score = document.getElementById(c.p + '-score');
  if (score) score.textContent = st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige(c.k);
}
// Substantive und Adjektive teilen sich Kasus bilden; t = 'noun' | 'adj'
function cfDrill(t) {
  const c = cfT(t);
  gtRundeRegistrieren(c.k, { restart: () => restartCaseForm(t), panel: 'overlay-' + c.p, q: c.p + '-q', score: c.p + '-score',
    anzahl: t === 'noun' ? () => (c.s.queue = cfNounRound(c.s)).length : null,   // Rundengröße „alle“: alle offenen Wörter je einmal
    zeile: x => t === 'adj' ? gtRundeZeile('<span lang="ru">' + htmlEsc(x.word) + '</span> (' + x.frage + ')', x.answer)
      : Object.assign(gtRundeZeile('<span lang="ru">' + htmlEsc(x.word) + '</span> (' + x.frage + ')', x.answer), { ru: cfRahmenText(x, x.answer) }),
    gruppe: x => x.kasus + ' ' + (x.number === 'pl' ? 'Pl.' : 'Sg.') });
  return { p: c.p, st: c.s, task: () => c.s.current, srs: () => c.srs, id: x => x.id, restart: () => restartCaseForm(t), zufall: true, runde: c.k,
    extra: t === 'adj' ? null : (x, ok) => cfNachher(x), after: t === 'adj' ? null : x => cfDots(x) };
}
['noun', 'adj'].forEach(t => cfDrill(t));   // Runden beider Werkzeuge gleich anmelden
function checkCaseForm(t) { gtCheck(cfDrill(t)); }
function revealCaseForm(t) { gtReveal(cfDrill(t)); }
function nextCaseForm(t) { gtNext(cfDrill(t)); }
function speakCaseForm(t) {
  const st = cfT(t).s;
  // vorgelesen wird die gesuchte Form – erst nach dem Prüfen (bei Substantiven mit Rahmen: „много супов“), sonst die Grundform
  if (!st.current) return;
  const f = String(st.current.answer).split(/\s*[\/|]\s*/)[0];
  speak(st.answered ? (t === 'adj' ? st.current.answer : cfRahmenText(st.current, f)) : st.current.word);
}
// 4: nach dem Prüfen der ganze Fall in beiden Zahlen und der Weg zur Tabelle
function cfNachher(x) {
  const d = nounDeclensionData[x.word]; if (!d) return '';
  const formen = ['sg', 'pl'].filter(n => nounHas(x.word, n)).map(n => '<span lang="ru"' + (n === x.number ? ' class="cf-jetzt"' : '') + '>' + d[n][x.kasus] + '</span>').join(' · ');
  return '<span class="cf-nachher"><span class="cf-fall">' + x.kasus + ' ' + formen + '</span>'
    + '<button class="tool-btn" onclick="cfZurTabelle()" type="button"><i class="ti ti-table"></i> In Deklination öffnen</button></span>';
}
function cfZurTabelle(wort) {
  const w = wort || (caseFormState.current || {}).word; if (!w) return;
  openNounDecline();
  const sel = document.getElementById('noun-select');
  if (![...sel.options].some(o => o.value === w)) setNounNumber('both');
  sel.value = w; saveToolSettings(); renderNounTable();
}
// 7: Punkte je Fall – gemeinsam mit der Deklination (dort „noun:fall“, hier „caseform“)
function nounFormFertig(noun, num, k) {
  const g = loadGrammarSrs();
  return srsDone((g['noun:fall'] || {})[noun + '|' + num + '|' + k]) || srsDone((g.caseform || {})['n:' + noun + ':' + num + ':' + k]);
}
function cfDots(x) {
  const el = document.getElementById('caseform-dots'); if (!el || !x || !nounDeclensionData[x.word]) return;
  const ks = Object.keys(nounDeclensionData[x.word][x.number]).filter(k => !(x.number === 'sg' && k === 'Nom.'));
  const fertig = ks.filter(k => nounFormFertig(x.word, x.number, k));
  el.innerHTML = ks.map(k => '<span class="conj-dot' + (fertig.includes(k) ? ' fertig' : '') + (k === x.kasus ? ' jetzt' : '') + '"></span>').join('');
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', fertig.length + ' von ' + ks.length + ' Fällen sicher');
  el.title = (x.number === 'pl' ? 'Plural: ' : 'Singular: ') + ks.map(k => k + (fertig.includes(k) ? ' ✓' : ' –')).join(' · ');
}

// ── Pronomen umformen ───────────────────────────────────────────
// Wie „Umformen" bei den Verben, nur für Pronomen: eine Form ist gegeben,
// die verlangte wird getippt. Drei Aufgabentypen:
//   case – Personalpronomen in einen Fall (я → Dativ = мне)
//   prep – Präposition + Personalpronomen (к + он = к нему, с + я = со мной)
//   poss – Possessivpronomen nach Genus und Fall (мой → weiblich, Genitiv = моей)
// Die Formen stammen aus pronounDeclensionData und possessiveData.
const PF_PERSONAL = ['я', 'ты', 'он', 'она', 'оно', 'мы', 'вы', 'они'];
const PF_CASES = ['Gen.', 'Dat.', 'Akk.', 'Instr.'];            // Präpositiv nur mit Präposition
// Präpositionen mit Fall und deutscher Entsprechung (dk = Fall der dt. Präposition)
const PF_PREPS = [
  { p: 'у', k: 'Gen.', de: 'bei', dk: 'Dat' }, { p: 'без', k: 'Gen.', de: 'ohne', dk: 'Akk' },
  { p: 'для', k: 'Gen.', de: 'für', dk: 'Akk' }, { p: 'от', k: 'Gen.', de: 'von', dk: 'Dat' },
  { p: 'к', k: 'Dat.', de: 'zu', dk: 'Dat' }, { p: 'за', k: 'Instr.', de: 'hinter', dk: 'Dat' },
  { p: 'через', k: 'Akk.', de: 'durch', dk: 'Akk' },
  { p: 'с', k: 'Instr.', de: 'mit', dk: 'Dat' }, { p: 'перед', k: 'Instr.', de: 'vor', dk: 'Dat' },
  { p: 'о', k: 'Präp.', de: 'über', dk: 'Akk' },
];
// deutsche Formen der Personalpronomen nach Dativ/Akkusativ
const PF_DE = {
  'я':   { nom: 'ich', Dat: 'mir', Akk: 'mich' },  'ты':  { nom: 'du', Dat: 'dir', Akk: 'dich' },
  'он':  { nom: 'er', Dat: 'ihm', Akk: 'ihn' },    'она': { nom: 'sie', Dat: 'ihr', Akk: 'sie' },
  'оно': { nom: 'es', Dat: 'ihm', Akk: 'es' },     'мы':  { nom: 'wir', Dat: 'uns', Akk: 'uns' },
  'вы':  { nom: 'ihr / Sie', Dat: 'euch / Ihnen', Akk: 'euch / Sie' }, 'они': { nom: 'sie (Plural)', Dat: 'ihnen', Akk: 'sie' },
};
const PF_GENUS = { masc: 'männlich', fem: 'weiblich', neut: 'sächlich', plural: 'Plural' };
const pronFormState = {
  scope: 'all',        // all | case | prep | poss | extra | rel (B1, nur über die eigene Auswahl)
  hintVisible: true,   // deutsche Entsprechung als Hilfe
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
  lastInput: '',
};
// Grundform ohne die н-Variante in Klammern: „его (него)" → его bzw. него
function pfForm(raw, mitN) {
  const m = String(raw).match(/^(\S+)(?:\s*\((\S+)\))?$/);
  if (!m) return raw;
  return mitN && m[2] ? m[2] : m[1];
}
// Präposition vor Pronomen: ко мне, со мной, обо мне, передо мной
function pfPrep(p, form) {
  if (form === 'мне' || form === 'мной') {
    if (p === 'к') return 'ко';
    if (p === 'с') return 'со';
    if (p === 'о') return 'обо';
    if (p === 'перед') return 'передо';
    if (p === 'над') return 'надо';
    if (p === 'в' && form === 'мне') return 'во';
  }
  return p;
}
function buildPronFormTask() {
  const rand = arr => arr[Math.floor(Math.random() * arr.length)];
  const typ = pronFormState.scope === 'all' ? rand(['case', 'prep', 'poss', 'extra', 'svoj']) : rand(mfListe(pronFormState.scope));
  if (typ === 'extra') return rand(pfExtraTasks());
  if (typ === 'rel') return rand(pfRelTasks().filter(t => t.typ === 'rel'));
  if (typ === 'svoj') return rand(pfSvojTasks());
  if (typ === 'tonibud') return rand(pfToNibudTasks());
  // Possessiv: jede vierte Aufgabe ist eine его/её/их-Wendung
  if (typ === 'poss' && Math.random() < 0.25) return rand(pfEgoTasks());
  if (typ === 'case') {
    const pr = rand(PF_PERSONAL), k = rand(PF_CASES);
    const d = pronounDeclensionData[pr];
    const deK = k === 'Dat.' ? 'Dat' : k === 'Akk.' ? 'Akk' : null;
    return {
      typ, from: pr, say: pr, task: CF_KASUS_NAME[k], answer: pfForm(d.forms[k], false),
      de: d.de + (deK ? ' → ' + PF_DE[pr][deK] : ''),
      id: 'case:' + pr + ':' + k,
    };
  }
  if (typ === 'prep') {
    const pr = rand(PF_PERSONAL), prep = rand(PF_PREPS);
    const d = pronounDeclensionData[pr];
    const form = pfForm(d.forms[prep.k], true);       // nach Präposition die н-Form
    const p = pfPrep(prep.p, form);
    return {
      typ, from: prep.p + ' + ' + pr, say: pr, task: 'mit Präposition (' + CF_KASUS_NAME[prep.k] + ')',
      answer: p + ' ' + form,
      de: prep.de + ' ' + PF_DE[pr][prep.dk],
      id: 'prep:' + prep.p + ':' + pr,
    };
  }
  const pos = rand(Object.keys(possessiveData));
  const d = possessiveData[pos];
  const gk = rand(['masc', 'fem', 'neut', 'plural']);
  const k = rand(CF_KASUS);
  let answer = d[gk][k], belebt = '';
  // Akkusativ männlich und Plural: Lebewesen wie Genitiv, Dinge wie Nominativ
  if (k === 'Akk.' && (gk === 'masc' || gk === 'plural')) {
    const lebewesen = Math.random() < 0.5;
    if (lebewesen) answer = d[gk]['Gen.'];
    belebt = lebewesen ? 'Lebewesen' : 'Ding';
  }
  // Aufgaben, deren Lösung schon dasteht (мой → männlich, Nominativ), neu ziehen
  if (answer === pos) return buildPronFormTask();
  return {
    typ: 'poss', from: pos, say: pos, task: PF_GENUS[gk] + ', ' + CF_KASUS_NAME[k] + (belebt ? ' · ' + belebt : ''),
    answer, de: d.de, id: 'poss:' + pos + ':' + gk + ':' + k + (belebt === 'Lebewesen' ? ':belebt' : ''),
  };
}
// Fragewörter, себя, весь/этот/тот: alle Aufgaben aufgezählt (gleiche Liste für Ziehen und Fortschritt)
const PF_EXTRA_DE = { 'кто': { Dat: 'wem', Akk: 'wen', Präp: 'über wen' }, 'что': { Akk: 'was', Präp: 'worüber' }, 'себя': { Dat: 'sich', Akk: 'sich', Präp: 'über sich' } };
function pfExtraTasks() {
  const out = [];
  // nur Pronomen mit deutscher Hilfe (кто, что, себя); друг друга (20.12.) übt das Werkzeug Pronomen, die Präposition steht dort in der Mitte
  Object.keys(pronounExtraData).filter(pr => PF_EXTRA_DE[pr]).forEach(pr => {
    const d = pronounExtraData[pr];
    PF_CASES.forEach(k => {
      const answer = d.forms[k];
      if (!answer || answer === '—' || answer === pr) return;     // что → Akk. = что steht schon da
      const deK = k === 'Dat.' ? 'Dat' : k === 'Akk.' ? 'Akk' : null;
      out.push({ typ: 'extra', from: pr, say: pr, task: CF_KASUS_NAME[k], answer,
        de: d.de + (deK && PF_EXTRA_DE[pr][deK] ? ' → ' + PF_EXTRA_DE[pr][deK] : ''), id: 'extra:' + pr + ':' + k });
    });
    const praep = d.forms['Präp.'];
    out.push({ typ: 'extra', from: 'о + ' + pr, say: pr, task: 'mit Präposition (Präpositiv)',
      answer: (praep === 'мне' ? 'обо' : 'о') + ' ' + praep, de: PF_EXTRA_DE[pr].Präp, id: 'extra:о:' + pr });
  });
  Object.keys(demonstrativeData).forEach(pos => {
    const d = demonstrativeData[pos];
    ['masc', 'fem', 'neut', 'plural'].forEach(gk => CF_KASUS.forEach(k => {
      const varianten = (k === 'Akk.' && (gk === 'masc' || gk === 'plural'))
        ? [['Ding', d[gk]['Akk.']], ['Lebewesen', d[gk]['Gen.']]] : [['', d[gk][k]]];
      varianten.forEach(([belebt, answer]) => {
        if (answer === pos) return;                                  // весь → männlich, Nominativ
        out.push({ typ: 'extra', from: pos, say: pos, task: PF_GENUS[gk] + ', ' + CF_KASUS_NAME[k] + (belebt ? ' · ' + belebt : ''),
          answer, de: d.de, id: 'extra:' + pos + ':' + gk + ':' + k + (belebt === 'Lebewesen' ? ':belebt' : '') });
      });
    }));
  });
  return out;
}
// B1 (15.11., bestätigt): который im Relativsatz, unbestimmte und verneinte Pronomen – feste Sätze
const PF_REL = [
  ['Это друг, ___ я давно знаю.', 'которого', 'который · Akk. m · Lebewesen', 'Das ist ein Freund, den ich schon lange kenne.'],
  ['Это книга, ___ я читаю.', 'которую', 'который · Akk. f', 'Das ist das Buch, das ich lese.'],
  ['Вот дом, в ___ я живу.', 'котором', 'который · Präp. m', 'Hier ist das Haus, in dem ich wohne.'],
  ['Это девушка, с ___ я работаю.', 'которой', 'который · Instr. f', 'Das ist die junge Frau, mit der ich arbeite.'],
  ['Это люди, ___ мы помогаем.', 'которым', 'который · Dat. Pl.', 'Das sind die Leute, denen wir helfen.'],
  ['Это город, из ___ я приехал.', 'которого', 'который · Gen. m', 'Das ist die Stadt, aus der ich gekommen bin.'],
  ['Вот письмо, ___ пришло вчера.', 'которое', 'который · Nom. n', 'Hier ist der Brief, der gestern kam.'],
  ['Это фильм, о ___ все говорят.', 'котором', 'который · Präp. m', 'Das ist der Film, über den alle reden.'],
  ['Это мои друзья, ___ живут в Москве.', 'которые', 'который · Nom. Pl.', 'Das sind meine Freunde, die in Moskau wohnen.'],
  ['Это врач, к ___ я хожу.', 'которому', 'который · Dat. m', 'Das ist der Arzt, zu dem ich gehe.'],
  null,   // gestrichen 3.12. – ни-Wörter übt das ни-Werkzeug (Platz bleibt, IDs der übrigen Sätze unverändert)
  null,   // gestrichen 3.12. – ни-Wörter übt das ни-Werkzeug (Platz bleibt, IDs der übrigen Sätze unverändert)
  null,   // gestrichen 3.12. – ни-Wörter übt das ни-Werkzeug (Platz bleibt, IDs der übrigen Sätze unverändert)
  null,   // gestrichen 3.12. – ни-Wörter übt das ни-Werkzeug (Platz bleibt, IDs der übrigen Sätze unverändert)
  ['Мне ___ спросить.', 'некого', 'niemand(en) – zum Fragen', 'Ich habe niemanden, den ich fragen kann.'],
  ['Нам ___ делать.', 'нечего', 'nichts – zu tun', 'Wir haben nichts zu tun.'],
  ['___ звонит в дверь.', 'кто-то', 'jemand', 'Jemand klingelt an der Tür.'],
  ['Ты ___ хочешь?', 'что-нибудь', 'etwas (Frage)', 'Möchtest du etwas?'],
  ['Он ___ пишет письмо.', 'кому-то', 'jemandem', 'Er schreibt jemandem einen Brief.'],
  ['Расскажи ___ интересное.', 'что-нибудь', 'etwas (Bitte)', 'Erzähl etwas Interessantes.'],
];
// Sätze mit -то/-нибудь aus PF_REL zählen zum Bereich „-то / -нибудь“ (ID bleibt rel:n, damit der Lernstand bleibt)
function pfRelTasks() {
  return PF_REL.map((x, i) => x && ({ typ: /-(то|нибудь)$/.test(x[1]) ? 'tonibud' : 'rel', from: x[0], say: x[0].replace('___', '…'), satz: x[0], task: x[2], answer: x[1], de: x[3], id: 'rel:' + i }))
    .filter(Boolean);
}
// ── свой oder его/её/их (3.12., bestätigt): nur 3. Person; [Satz, Lösung, Deutsch, Art] – Art: svoj = gehört dem Subjekt,
// ego = gehört einem anderen, subj = steht selbst im Subjekt
const PF_SVOJ = [
  ['Он любит ___ маму.', 'свою', 'Er liebt seine (eigene) Mutter.', 'svoj'],
  ['Иван дома. Я знаю ___ маму.', 'его', 'Ich kenne seine Mutter.', 'ego'],
  ['Она читает ___ книгу.', 'свою', 'Sie liest ihr (eigenes) Buch.', 'svoj'],
  ['Это Анна. ___ книга на столе.', 'Её', 'Ihr Buch liegt auf dem Tisch.', 'subj'],
  ['Они живут в ___ доме.', 'своём', 'Sie wohnen in ihrem (eigenen) Haus.', 'svoj'],
  ['Это наши соседи. Мы были в ___ доме.', 'их', 'Wir waren in ihrem Haus.', 'ego'],
  ['Брат звонит ___ другу.', 'своему', 'Der Bruder ruft seinen (eigenen) Freund an.', 'svoj'],
  ['Олег пришёл. Я говорю с ___ сестрой.', 'его', 'Ich spreche mit seiner Schwester.', 'ego'],
  ['Мама думает о ___ детях.', 'своих', 'Mama denkt an ihre (eigenen) Kinder.', 'svoj'],
  ['___ дети живут в Москве.', 'Его', 'Seine Kinder wohnen in Moskau.', 'subj'],
  ['Она показала мне ___ фотографии.', 'свои', 'Sie hat mir ihre (eigenen) Fotos gezeigt.', 'svoj'],
  ['Мы видели Анну и ___ мужа.', 'её', 'Wir haben Anna und ihren Mann gesehen.', 'ego'],
  ['Он ищет ___ ключ.', 'свой', 'Er sucht seinen (eigenen) Schlüssel.', 'svoj'],
  ['Они продают ___ машину.', 'свою', 'Sie verkaufen ihr (eigenes) Auto.', 'svoj'],
  ['Это наши соседи. Я знаю ___ сына.', 'их', 'Ich kenne ihren Sohn.', 'ego'],
];
function pfSvojTasks() {
  return PF_SVOJ.map(([satz, answer, de, art], i) => ({ typ: 'svoj', from: satz, say: satz.replace('___', '…'), satz, task: 'свой oder его/её/их?', answer, de, art, id: 'svoj:' + i }));
}
// ── его/её/их bleiben unverändert (3.12., bestätigt): мой-Wendung → его/её/их-Wendung, Teil des Bereichs Possessiv
const PF_EGO = [
  ['моего брата', 'sein', 'его брата'], ['моей сестре', 'ihr', 'её сестре'], ['с моими друзьями', 'ihr (Pl.)', 'с их друзьями'],
  ['в моём доме', 'sein', 'в его доме'], ['мою книгу', 'ihr', 'её книгу'], ['моему отцу', 'ihr (Pl.)', 'их отцу'],
  ['о моей маме', 'sein', 'о его маме'], ['моих детей', 'ihr', 'её детей'],
];
function pfEgoTasks() {
  return PF_EGO.map(([von, wer, answer], i) => ({ typ: 'poss', ego: true, from: von, say: von, task: '→ ' + wer, answer, de: 'mein → ' + wer.replace(' (Pl.)', ''), id: 'poss-ego:' + i }));
}
// ── -то oder -нибудь (3.12., bestätigt, B1); dazu die vier Sätze aus PF_REL
const PF_TONIBUD = [
  ['___ звонил тебе утром.', 'Кто-то', 'Jemand hat dich heute Morgen angerufen.'],
  ['Тебе ___ звонил?', 'кто-нибудь', 'Hat dich irgendwer angerufen?'],
  ['Он ___ купил в магазине.', 'что-то', 'Er hat im Laden etwas gekauft.'],
  ['Купи ___ на ужин.', 'что-нибудь', 'Kauf irgendwas zum Abendessen.'],
  ['Я ___ поеду в Москву.', 'когда-нибудь', 'Ich fahre irgendwann nach Moskau.'],
  ['Она ___ уехала.', 'куда-то', 'Sie ist irgendwohin weggefahren.'],
  ['Давай пойдём ___ вечером.', 'куда-нибудь', 'Lass uns heute Abend irgendwohin gehen.'],
  ['Я ___ видел этого человека.', 'где-то', 'Ich habe diesen Menschen irgendwo gesehen.'],
  ['Ты ___ был в Сибири?', 'когда-нибудь', 'Warst du schon einmal in Sibirien?'],
  ['Мне ___ сказал об этом.', 'кто-то', 'Jemand hat mir davon erzählt.'],
  ['Спроси ___ на улице.', 'кого-нибудь', 'Frag irgendwen auf der Straße.'],
  ['Он ___ думает.', 'о чём-то', 'Er denkt über etwas nach.'],
];
function pfToNibudTasks() {
  return PF_TONIBUD.map(([satz, answer, de], i) => ({ typ: 'tonibud', from: satz, say: satz.replace('___', '…'), satz, task: '-то oder -нибудь?', answer, de, id: 'tonibud:' + i }))
    .concat(pfRelTasks().filter(t => t.typ === 'tonibud'));
}
// Tipps bei falscher Antwort (3.12.)
function pfTipp(val, t) {
  const v = normalizeYo(String(val || '').toLowerCase().trim()), a = normalizeYo(t.answer.toLowerCase());
  if (!v) return '';
  if (t.typ === 'svoj') {
    if (t.art === 'svoj' && /^(его|её|ее|их)$/.test(v)) return 'Es gehört dem Subjekt des Satzes → свой in der passenden Form.';
    if (t.art !== 'svoj' && /^сво/.test(v)) return t.art === 'subj' ? 'Im Subjekt selbst steht nie свой → его/её/их.' : 'Es gehört nicht dem Subjekt, sondern einem anderen → его/её/их.';
    return '';
  }
  if (t.ego) {
    // a und v sind schon ohne ё (её → ее)
    const m = a.match(/(?:^| )(его|ее|их)(?= |$)/), pr = m && m[1];
    if (pr && !(' ' + v + ' ').includes(' ' + pr + ' ')) return 'его/её/их ändern sich nie, nur das Substantiv steht im Fall: ' + t.answer + '.';
    return '';
  }
  if (t.typ === 'tonibud') {
    const stamm = x => x.replace(/-(то|нибудь)$/, '');
    if (/-(то|нибудь)$/.test(v) && stamm(v) === stamm(a) && v !== a) return /-то$/.test(a)
      ? '-то: jemand oder etwas Bestimmtes, nur unbekannt – meist in Aussagen über Vergangenheit oder Gegenwart.'
      : '-нибудь: irgendeiner, egal wer – in Fragen, Bitten und der Zukunft.';
  }
  return '';
}
// Zahl aller möglichen Aufgaben (für den Fortschritt in der Kopfzeile)
function pronFormTotal() {
  return PF_PERSONAL.length * PF_CASES.length + PF_PERSONAL.length * PF_PREPS.length
    + Object.keys(possessiveData).length * (4 * 6 + 2 - 2)   // + belebter Akk., − Formen gleich der Grundform
    + pfExtraTasks().length + pfRelTasks().length + PF_SVOJ.length + PF_EGO.length + PF_TONIBUD.length;
}
function togglePronFormInfo() {
  const el = document.getElementById('pronform-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
function applyPronFormHint() {
  const btn = document.getElementById('pronform-hint-toggle');
  if (btn) {
    setGtToggle(btn, pronFormState.hintVisible);
  }
  const el = document.getElementById('pronform-de');
  if (el) el.style.visibility = pronFormState.hintVisible ? '' : 'hidden';
}
function togglePronFormHint() {
  pronFormState.hintVisible = !pronFormState.hintVisible;
  saveToolSettings();
  applyPronFormHint();
}
const PF_SCOPES = ['case', 'prep', 'poss', 'extra', 'svoj', 'rel', 'tonibud'];
function pronFormScopeKlick(v) { setPronFormScope(mfKlick(pronFormState.scope, v, PF_SCOPES)); }
function setPronFormScope(v) {
  if (!v || (v !== 'all' && !mfListe(v).every(x => PF_SCOPES.includes(x)))) v = 'all';
  pronFormState.scope = v;
  mfKnoepfe(Object.fromEntries(['all', ...PF_SCOPES].map(x => [x, 'pronform-scope-' + x])), v);
  saveToolSettings();
  restartPronForm();
}
function openPronForm() {
  pronFormState.done = 0;
  pronFormState.correct = 0;
  setPronFormScope(pronFormState.scope);
  showGrammarPanel('pronform');
}
const PF_SATZ_TYPEN = ['rel', 'svoj', 'tonibud'];
function restartPronForm() {
  const st = pronFormState;
  st.current = gtRundeZwang('pronform') || gtBesteAufgabe(buildPronFormTask, 'pronform', x => x.id);
  st.answered = false;
  st.lastCorrect = false;
  st.lastInput = '';
  const t = st.current;
  const input = document.getElementById('pronform-input');
  if (input) { input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input); }
  const q = document.getElementById('pronform-q');
  if (q) q.innerHTML = '<span class="case-prep' + (PF_SATZ_TYPEN.includes(t.typ) ? ' pf-satz' : '') + '" lang="ru">' + htmlEsc(t.from) + '</span>'
    + '<span id="pronform-de">' + t.de + '</span>'
    + '<span class="cf-form-chip">' + t.task + '</span>';
  if (input) input.placeholder = PF_SATZ_TYPEN.includes(t.typ) ? 'Fehlendes Wort…' : /^mit Präposition/.test(t.task) ? 'Form nach der Präposition…' : String(t.task).replace(/\s*\(.*$/, '') + ' eingeben…';
  applyPronFormHint();
  document.getElementById('pronform-result').textContent = '';
  document.getElementById('pronform-score').textContent = st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige('pronform');
}
const PRONFORM_DRILL = {
  p: 'pronform', st: pronFormState, task: () => pronFormState.current,
  srs: () => 'pronform', id: t => t.id, restart: () => restartPronForm(), zufall: true,
  extra: (t, ok) => { const tipp = ok === false ? pfTipp(document.getElementById('pronform-input').value, t) : ''; return tipp ? '<span class="case-tipp">' + htmlEsc(tipp) + '</span>' : ''; },
  runde: gtRundeRegistrieren('pronform', { gruppe: x => ({ case: 'Personal', prep: 'Mit Präposition', poss: 'Possessiv', extra: 'кто · весь', svoj: 'свой / его', rel: 'который · некого', tonibud: '-то / -нибудь' })[x.typ] || x.typ, restart: () => restartPronForm(), panel: 'overlay-pronform', q: 'pronform-q', score: 'pronform-score',
    zeile: t => gtRundeZeile('<span lang="ru">' + htmlEsc(t.from) + '</span> → ' + t.task, t.answer) }) && 'pronform',
};
function checkPronForm() { gtCheck(PRONFORM_DRILL); }
function revealPronForm() { gtReveal(PRONFORM_DRILL); }
function nextPronForm() { gtNext(PRONFORM_DRILL); }
function speakPronForm() {
  const st = pronFormState;
  const t = st.current; if (!t) return;
  if (t.typ === 'rel') { const satz = t.satz.replace('___', t.answer); speak(st.answered ? satz.charAt(0).toUpperCase() + satz.slice(1) : t.say); return; }
  speak(st.answered ? t.answer : t.say);
}

// ── Adjektive · Kurzform & Steigerung ───────────────────────────
// Ein Adjektiv ist gegeben, gebildet wird die Kurzform (готов, больна),
// der Komparativ (больше, интереснее) oder der Superlativ (самый новый).
// Alle Formen stehen fest in der Tabelle – nichts wird per Regel geraten.
// Aufbau je Adjektiv: s = Kurzformen [m, f, n, Pl] (null = ungebräuchlich),
// c = Komparativ (Array: erste Form ist die Hauptform), x = Sonderform des Superlativs,
// de = Bedeutung, wo das Adjektiv nicht in declensionData steht.
const ADJ_FORMS = {
  'новый':      { s: ['нов', 'нова', 'ново', 'новы'], c: ['новее'] },
  'тёплый':     { s: ['тёпел', 'тепла', 'тепло', 'теплы'], c: ['теплее'] },
  'молодой':    { s: ['молод', 'молода', 'молодо', 'молоды'], c: ['моложе', 'младше'] },
  'хороший':    { s: ['хорош', 'хороша', 'хорошо', 'хороши'], c: ['лучше'], x: ['лучший', 'самый лучший', 'самый хороший'] },
  'большой':    { s: ['велик', 'велика', 'велико', 'велики'], c: ['больше'], sn: 'Die Kurzform von большой heißt велик und bedeutet „zu groß“.' },
  'маленький':  { s: ['мал', 'мала', 'мало', 'малы'], c: ['меньше'], sn: 'Die Kurzform von маленький heißt мал und bedeutet „zu klein“.' },
  'плохой':     { s: ['плох', 'плоха', 'плохо', 'плохи'], c: ['хуже'], x: ['худший', 'самый худший', 'самый плохой'] },
  'старый':     { s: ['стар', 'стара', 'старо', 'стары'], c: ['старше', 'старее'], cn: 'старше bei Menschen (älter an Jahren), старее bei Dingen.' },
  'быстрый':    { s: ['быстр', 'быстра', 'быстро', 'быстры'], c: ['быстрее'] },
  'медленный':  { s: ['медлен', 'медленна', 'медленно', 'медленны'], c: ['медленнее'] },
  'красивый':   { s: ['красив', 'красива', 'красиво', 'красивы'], c: ['красивее'] },
  'умный':      { s: ['умён', 'умна', 'умно', 'умны'], c: ['умнее'] },
  'тёмный':     { s: ['тёмен', 'темна', 'темно', 'темны'], c: ['темнее'] },
  'светлый':    { s: ['светел', 'светла', 'светло', 'светлы'], c: ['светлее'] },
  'лёгкий':     { s: ['лёгок', 'легка', 'легко', 'легки'], c: ['легче'] },
  'тяжёлый':    { s: ['тяжёл', 'тяжела', 'тяжело', 'тяжелы'], c: ['тяжелее'] },
  'холодный':   { s: ['холоден', 'холодна', 'холодно', 'холодны'], c: ['холоднее'] },
  'горячий':    { s: ['горяч', 'горяча', 'горячо', 'горячи'], c: ['горячее'] },
  'дорогой':    { s: ['дорог', 'дорога', 'дорого', 'дороги'], c: ['дороже'] },
  'дешёвый':    { s: ['дёшев', 'дешева', 'дёшево', 'дёшевы'], c: ['дешевле'] },
  'интересный': { s: ['интересен', 'интересна', 'интересно', 'интересны'], c: ['интереснее'] },
  'высокий':    { s: ['высок', 'высока', 'высоко', 'высоки'], c: ['выше'] },
  'низкий':     { s: ['низок', 'низка', 'низко', 'низки'], c: ['ниже'] },
  'сильный':    { s: ['силён', 'сильна', 'сильно', 'сильны'], c: ['сильнее'] },
  'слабый':     { s: ['слаб', 'слаба', 'слабо', 'слабы'], c: ['слабее'] },
  'чистый':     { s: ['чист', 'чиста', 'чисто', 'чисты'], c: ['чище'] },
  'важный':     { s: ['важен', 'важна', 'важно', 'важны'], c: ['важнее'] },
  'трудный':    { s: ['труден', 'трудна', 'трудно', 'трудны'], c: ['труднее'] },
  'свободный':  { s: ['свободен', 'свободна', 'свободно', 'свободны'], c: ['свободнее'] },
  'богатый':    { s: ['богат', 'богата', 'богато', 'богаты'], c: ['богаче'] },
  'бедный':     { s: ['беден', 'бедна', 'бедно', 'бедны'], c: ['беднее'] },
  'злой':       { s: ['зол', 'зла', 'зло', 'злы'], c: ['злее'] },
  'больной':    { s: ['болен', 'больна', null, 'больны'], c: null },
  'полный':     { s: ['полон', 'полна', 'полно', 'полны'], c: ['полнее'] },
  'пустой':     { s: ['пуст', 'пуста', 'пусто', 'пусты'], c: null },
  'широкий':    { s: ['широк', 'широка', 'широко', 'широки'], c: ['шире'] },
  'узкий':      { s: ['узок', 'узка', 'узко', 'узки'], c: ['уже'] },
  'сладкий':    { s: ['сладок', 'сладка', 'сладко', 'сладки'], c: ['слаще'] },
  'здоровый':   { s: ['здоров', 'здорова', 'здорово', 'здоровы'], c: ['здоровее'] },
  'длинный':    { s: ['длинен', 'длинна', 'длинно', 'длинны'], c: ['длиннее'] },
  'короткий':   { s: ['короток', 'коротка', 'коротко', 'коротки'], c: ['короче'] },
  'тонкий':     { s: ['тонок', 'тонка', 'тонко', 'тонки'], c: ['тоньше'] },
  'мягкий':     { s: ['мягок', 'мягка', 'мягко', 'мягки'], c: ['мягче'] },
  'простой':    { s: ['прост', 'проста', 'просто', 'просты'], c: ['проще'] },
  'сложный':    { s: ['сложен', 'сложна', 'сложно', 'сложны'], c: ['сложнее'] },
  'опасный':    { s: ['опасен', 'опасна', 'опасно', 'опасны'], c: ['опаснее'] },
  'глубокий':   { s: ['глубок', 'глубока', 'глубоко', 'глубоки'], c: ['глубже'] },
  'готовый':    { s: ['готов', 'готова', 'готово', 'готовы'], c: null },
  'честный':    { s: ['честен', 'честна', 'честно', 'честны'], c: ['честнее'] },
  'толстый':    { s: ['толст', 'толста', 'толсто', 'толсты'], c: ['толще'] },
  'весёлый':    { s: ['весел', 'весела', 'весело', 'веселы'], c: ['веселее'] },
  'грустный':   { s: ['грустен', 'грустна', 'грустно', 'грустны'], c: ['грустнее'] },
  'строгий':    { s: ['строг', 'строга', 'строго', 'строги'], c: ['строже'] },
  'твёрдый':    { s: ['твёрд', 'тверда', 'твёрдо', 'тверды'], c: ['твёрже'] },
  'удобный':    { s: ['удобен', 'удобна', 'удобно', 'удобны'], c: ['удобнее'] },
  'серьёзный':  { s: ['серьёзен', 'серьёзна', 'серьёзно', 'серьёзны'], c: ['серьёзнее'] },
  'смелый':     { s: ['смел', 'смела', 'смело', 'смелы'], c: ['смелее'] },
  'скромный':   { s: ['скромен', 'скромна', 'скромно', 'скромны'], c: ['скромнее'] },
  'вкусный':    { s: ['вкусен', 'вкусна', 'вкусно', 'вкусны'], c: ['вкуснее'] },
  // Kurzformen aus Issue #236 (bestätigt 3.12.): ohne Komparativ; nicht in der Deklinationstabelle, daher Bedeutung de
  'довольный':  { s: ['доволен', 'довольна', 'довольно', 'довольны'], c: null, de: 'zufrieden' },
  'занятый':    { s: ['занят', 'занята', 'занято', 'заняты'], c: null, de: 'beschäftigt' },
  'знакомый':   { s: ['знаком', 'знакома', 'знакомо', 'знакомы'], c: null, de: 'bekannt' },
  'живой':      { s: ['жив', 'жива', 'живо', 'живы'], c: null, de: 'lebendig' },
  // Abgleich mit dem Wortschatz (20.12.): A1-Adjektive mit gebräuchlicher Kurzform
  'странный': { s: ['странен', 'странна', 'странно', 'странны'], c: ['страннее'], de: 'seltsam' },
  'известный': { s: ['известен', 'известна', 'известно', 'известны'], c: ['известнее'] },
  'страшный': { s: ['страшен', 'страшна', 'страшно', 'страшны'], c: ['страшнее'] },
  'прекрасный': { s: ['прекрасен', 'прекрасна', 'прекрасно', 'прекрасны'], c: null, de: 'wunderbar' },
  'долгий': { s: ['долог', 'долга', 'долго', 'долги'], c: ['дольше'], de: 'lang (zeitlich)' },
  'тихий': { s: ['тих', 'тиха', 'тихо', 'тихи'], c: ['тише'], de: 'leise' },
  'огромный': { s: ['огромен', 'огромна', 'огромно', 'огромны'], c: null, de: 'riesig' },
  'прямой': { s: ['прям', 'пряма', 'прямо', 'прямы'], c: ['прямее'], de: 'gerade' },
  'равный': { s: ['равен', 'равна', 'равно', 'равны'], c: null, de: 'gleich' },
  'целый': { s: ['цел', 'цела', 'цело', 'целы'], c: null, de: 'ganz' },
  'близкий': { s: ['близок', 'близка', 'близко', 'близки'], c: ['ближе'], de: 'nah' },
  'далёкий': { s: ['далёк', 'далека', 'далеко', 'далеки'], c: ['дальше'], de: 'weit entfernt' },
  'счастливый': { s: ['счастлив', 'счастлива', 'счастливо', 'счастливы'], c: ['счастливее'], de: 'glücklich' },
  'глупый': { s: ['глуп', 'глупа', 'глупо', 'глупы'], c: ['глупее'], de: 'dumm' },
  'спокойный': { s: ['спокоен', 'спокойна', 'спокойно', 'спокойны'], c: ['спокойнее'], de: 'ruhig' },
  'добрый': { s: ['добр', 'добра', 'добро', 'добры'], c: ['добрее'] },
};
// Komparative, die nicht der Regel „Stamm + -ее“ oder „Konsonantenwechsel + -е“ folgen
const ADJ_COMP_IRREG = ['лучше', 'хуже', 'больше', 'меньше', 'старше', 'моложе', 'младше', 'дешевле', 'тоньше', 'глубже', 'шире', 'уже', 'выше', 'ниже', 'короче', 'слаще'];
// Sätze: Kurzform bzw. Komparativ im Zusammenhang (Lücke ___, Grundform in Klammern)
const ADJ_SENTENCES = [
  { t: 'short', a: 'готовый', ru: 'Обед уже ___.', ans: 'готов', de: 'Das Mittagessen ist schon fertig.' },
  { t: 'short', a: 'больной', ru: 'Мама сегодня ___.', ans: 'больна', de: 'Mama ist heute krank.' },
  { t: 'short', a: 'свободный', ru: 'Это место ___?', ans: 'свободно', de: 'Ist dieser Platz frei?' },
  { t: 'short', a: 'полный', ru: 'Стакан ___.', ans: 'полон', de: 'Das Glas ist voll.' },
  { t: 'short', a: 'пустой', ru: 'Холодильник совсем ___.', ans: 'пуст', de: 'Der Kühlschrank ist ganz leer.' },
  { t: 'short', a: 'маленький', ru: 'Эти туфли мне ___.', ans: 'малы', de: 'Diese Schuhe sind mir zu klein.' },
  { t: 'short', a: 'большой', ru: 'Пальто мне ___.', ans: 'велико', de: 'Der Mantel ist mir zu groß.' },
  { t: 'short', a: 'здоровый', ru: 'Он ___?', ans: 'здоров', de: 'Ist er gesund?' },
  { t: 'short', a: 'трудный', ru: 'Эта задача очень ___.', ans: 'трудна', de: 'Diese Aufgabe ist sehr schwer.' },
  { t: 'short', a: 'важный', ru: 'Этот вопрос очень ___.', ans: 'важен', de: 'Diese Frage ist sehr wichtig.' },
  { t: 'short', a: 'тяжёлый', ru: 'Сумка слишком ___.', ans: 'тяжела', de: 'Die Tasche ist zu schwer.' },
  { t: 'short', a: 'холодный', ru: 'Вода сегодня ___.', ans: 'холодна', de: 'Das Wasser ist heute kalt.' },
  { t: 'short', a: 'дорогой', ru: 'Билеты очень ___.', ans: 'дороги', de: 'Die Tickets sind sehr teuer.' },
  { t: 'short', a: 'красивый', ru: 'Она очень ___.', ans: 'красива', de: 'Sie ist sehr schön.' },
  { t: 'short', a: 'готовый', ru: 'Мы ___ к поездке.', ans: 'готовы', de: 'Wir sind bereit für die Reise.' },
  { t: 'short', a: 'честный', ru: 'Он всегда ___ со мной.', ans: 'честен', de: 'Er ist immer ehrlich zu mir.' },
  { t: 'short', a: 'вкусный', ru: 'Суп очень ___.', ans: 'вкусен', de: 'Die Suppe ist sehr lecker.' },
  { t: 'short', a: 'узкий', ru: 'Эта улица слишком ___.', ans: 'узка', de: 'Diese Straße ist zu schmal.' },
  { t: 'comp', a: 'большой', ru: 'Этот дом ___, чем тот.', ans: 'больше', de: 'Dieses Haus ist größer als jenes.' },
  { t: 'comp', a: 'тёплый', ru: 'Сегодня ___, чем вчера.', ans: 'теплее', de: 'Heute ist es wärmer als gestern.' },
  { t: 'comp', a: 'дешёвый', ru: 'Чай ___, чем кофе.', ans: 'дешевле', de: 'Tee ist billiger als Kaffee.' },
  { t: 'comp', a: 'старый', ru: 'Мой брат ___ меня.', ans: 'старше', de: 'Mein Bruder ist älter als ich.' },
  { t: 'comp', a: 'быстрый', ru: 'Поезд едет ___, чем автобус.', ans: 'быстрее', de: 'Der Zug fährt schneller als der Bus.' },
  { t: 'comp', a: 'интересный', ru: 'Книга ___, чем фильм.', ans: 'интереснее', de: 'Das Buch ist interessanter als der Film.' },
  { t: 'comp', a: 'глубокий', ru: 'Здесь река ___.', ans: 'глубже', de: 'Hier ist der Fluss tiefer.' },
  { t: 'comp', a: 'хороший', ru: 'Сегодня погода ___, чем вчера.', ans: 'лучше', de: 'Heute ist das Wetter besser als gestern.' },
  { t: 'comp', a: 'простой', ru: 'Эта задача ___, чем та.', ans: 'проще', de: 'Diese Aufgabe ist einfacher als jene.' },
  { t: 'comp', a: 'дорогой', ru: 'Жизнь в Москве ___, чем в деревне.', ans: 'дороже', de: 'Das Leben in Moskau ist teurer als auf dem Dorf.' },
  { t: 'comp', a: 'широкий', ru: 'Эта улица ___, чем та.', ans: 'шире', de: 'Diese Straße ist breiter als jene.' },
  { t: 'comp', a: 'лёгкий', ru: 'Мой чемодан ___, чем твой.', ans: 'легче', de: 'Mein Koffer ist leichter als deiner.' },
  { t: 'comp', a: 'высокий', ru: 'Эта гора ___, чем та.', ans: 'выше', de: 'Dieser Berg ist höher als jener.' },
  { t: 'comp', a: 'плохой', ru: 'Сегодня мне ___, чем вчера.', ans: 'хуже', de: 'Heute geht es mir schlechter als gestern.' },
];
const ADJ_GENUS_IDX = { masc: 0, fem: 1, neut: 2, plural: 3 };
// Kurzform der Passivpartizipien (B2, bestätigt 15.11.): -нный → -н, -тый → -т
const ADJ_PPP = {
  'прочитанный': ['прочитан', 'прочитана', 'прочитано', 'прочитаны'], 'написанный': ['написан', 'написана', 'написано', 'написаны'],
  'сделанный': ['сделан', 'сделана', 'сделано', 'сделаны'], 'купленный': ['куплен', 'куплена', 'куплено', 'куплены'],
  'открытый': ['открыт', 'открыта', 'открыто', 'открыты'], 'закрытый': ['закрыт', 'закрыта', 'закрыто', 'закрыты'],
  'построенный': ['построен', 'построена', 'построено', 'построены'], 'приготовленный': ['приготовлен', 'приготовлена', 'приготовлено', 'приготовлены'],
};
// Verb zum Partizip (für die Bedeutung)
function adjPppVerb(p) { const x = (TF_PARTIZIP['Partizip Präteritum Passiv'] || []).find(y => y[1] === p); return x ? x[0] : ''; }
const adjFormState = {
  regOnly: false,
  scope: 'all',        // all | short | comp | sup | ppp (B2, nur über die eigene Auswahl)
  hintVisible: true,   // Regel/Übersetzung als Hilfe
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
  lastInput: '',
};
// Regelhinweis für die Hilfe-Zeile
function adjShortRule(adj, form) {
  const e = ADJ_FORMS[adj];
  if (e.sn) return 'Sonderform – eigenes Wort';
  if (!form) return '';
  const stamm = adj.replace(/(ый|ой|ий)$/, '');
  const ohne = stamm.replace(/ё/g, 'е');
  if (form.replace(/ё/g, 'е') === ohne) return 'männlich: Endung weg';
  // ь im Stamm zählt nicht mit (довольн-ый → доволен)
  if (form.length > stamm.replace(/ь/g, '').length && /[её]н$|[оё]к$|[её]л$/.test(form)) return 'männlich: Endung weg, flüchtiges е/о schiebt sich ein';
  return 'Endung -а / -о / -ы (-и) an den Stamm';
}
function adjCompRule(c) {
  if (ADJ_COMP_IRREG.includes(c)) return 'unregelmäßig – auswendig lernen';
  if (/ее$/.test(c)) return 'Stamm + -ее';
  return 'Konsonantenwechsel (г→ж, к→ч, х→ш, ст→щ) + -е';
}
// alle möglichen Aufgaben (für Lernstand-Kennungen und Fortschritt)
function adjFormItems() {
  const items = [];
  Object.keys(ADJ_FORMS).forEach(adj => {
    const e = ADJ_FORMS[adj];
    ['masc', 'fem', 'neut', 'plural'].forEach(g => {
      const f = e.s && e.s[ADJ_GENUS_IDX[g]];
      if (f) items.push({ typ: 'short', adj, g, answer: f, alts: [f], id: 'short:' + adj + ':' + g });
    });
    if (e.c) {
      items.push({ typ: 'comp', adj, answer: e.c[0], alts: e.c, id: 'comp:' + adj });
      const sup = e.x || ['самый ' + adj];
      items.push({ typ: 'sup', adj, answer: sup[0], alts: sup, id: 'sup:' + adj });
    }
  });
  ADJ_SENTENCES.forEach((s, i) => items.push({ typ: s.t, adj: s.a, satz: s, answer: s.ans, alts: [s.ans], id: 'satz:' + i }));
  Object.entries(ADJ_PPP).forEach(([adj, f]) => ['masc', 'fem', 'neut', 'plural'].forEach((g, i) => items.push({ typ: 'ppp', adj, g, answer: f[i], alts: [f[i]], id: 'ppp:' + adj + ':' + g })));
  return items;
}
function adjFormTotal() { return adjFormItems().length; }
function adjFormBasis() {
  let basis = adjFormItems().filter(x => adjFormState.scope === 'all' ? x.typ !== 'ppp' : mfHat(adjFormState.scope, x.typ));
  if (adjFormState.regOnly) { const r = basis.filter(adjFormIstRegel); if (r.length) basis = r; }
  return basis;
}
function buildAdjFormTask() {
  const pool = musterFrei(adjFormBasis(), 'adjform', x => x.id);
  const ids = pool.map(x => x.id);
  const prev = adjFormState.current ? adjFormState.current.id : null;
  const id = progressNext('adjform', ids, prev);
  const it = pool.find(x => x.id === id) || pool[Math.floor(Math.random() * pool.length)];
  const de = (declensionData[it.adj] || {}).de || (ADJ_FORMS[it.adj] || {}).de || (it.typ === 'ppp' ? 'Partizip von ' + adjPppVerb(it.adj) + ' (' + tfDe(adjPppVerb(it.adj)) + ')' : '');
  const t = Object.assign({}, it);
  if (it.satz) {
    t.from = it.satz.ru.replace('___', '____');
    t.task = (it.typ === 'short' ? 'Kurzform' : 'Komparativ') + ' von ' + it.adj;
    t.de = it.satz.de;
    t.rule = it.typ === 'short' ? adjShortRule(it.adj, it.answer) : adjCompRule(it.answer);
    t.say = it.satz.ru.replace('___', '…');
    t.sayAnswer = it.satz.ru.replace('___', it.answer);
  } else {
    t.from = it.adj;
    t.de = de;
    t.task = it.typ === 'ppp' ? 'Partizip-Kurzform · ' + PF_GENUS[it.g] : it.typ === 'short' ? 'Kurzform · ' + PF_GENUS[it.g]
      : it.typ === 'comp' ? 'Komparativ (größer, schneller …)' : 'Superlativ (der größte …)';
    t.rule = it.typ === 'ppp' ? 'Passivpartizip: -нный → -н, -тый → -т; dazu -а / -о / -ы (дом построен, дверь открыта)'
      : it.typ === 'short' ? adjShortRule(it.adj, it.answer)
      : it.typ === 'comp' ? adjCompRule(it.answer)
      : (ADJ_FORMS[it.adj].x ? 'Sonderform – eigenes Wort' : 'самый + Adjektiv');
    t.say = it.adj;
    t.sayAnswer = it.answer;
  }
  return t;
}
// regelmäßig: Formen mit Muster (самый + Adjektiv, Kurzform ohne flüchtigen Vokal) und Komparative auf -ее
function adjFormIstRegel(x) { return !x.satz && (!!musterOf('adjform', x.id) || (x.typ === 'comp' && /ее$/.test(x.answer) && !ADJ_COMP_IRREG.includes(x.answer))); }
function toggleAdjFormReg() { adjFormState.regOnly = !adjFormState.regOnly; setGtToggle(document.getElementById('adjform-reg-toggle'), adjFormState.regOnly); saveToolSettings(); restartAdjForm(); updateGtSettingsSummary(); }
function toggleAdjFormInfo() {
  const el = document.getElementById('adjform-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
function applyAdjFormHint() {
  setGtToggle(document.getElementById('adjform-hint-toggle'), adjFormState.hintVisible);
  const el = document.getElementById('adjform-hint');
  if (el) el.style.visibility = adjFormState.hintVisible ? '' : 'hidden';
}
function toggleAdjFormHint() {
  adjFormState.hintVisible = !adjFormState.hintVisible;
  saveToolSettings();
  applyAdjFormHint();
}
const AF_SCOPES = ['short', 'comp', 'sup', 'ppp'];
function adjFormScopeKlick(v) { setAdjFormScope(mfKlick(adjFormState.scope, v, AF_SCOPES)); }
function setAdjFormScope(v) {
  if (!v || (v !== 'all' && !mfListe(v).every(x => AF_SCOPES.includes(x)))) v = 'all';
  adjFormState.scope = v;
  mfKnoepfe(Object.fromEntries(['all', ...AF_SCOPES].map(x => [x, 'adjform-scope-' + x])), v);
  saveToolSettings();
  restartAdjForm();
}
function openAdjForm() {
  adjFormState.done = 0;
  adjFormState.correct = 0;
  setAdjFormScope(adjFormState.scope);
  showGrammarPanel('adjform');
}
function restartAdjForm() {
  const st = adjFormState;
  st.current = gtRundeZwang('adjform') || buildAdjFormTask();
  st.answered = false;
  st.lastCorrect = false;
  st.lastInput = '';
  const t = st.current;
  const input = document.getElementById('adjform-input');
  if (input) { input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input); }
  const q = document.getElementById('adjform-q');
  if (q) q.innerHTML = '<span class="' + (t.satz ? 'case-sentence' : 'case-prep') + '" lang="ru">' + t.from + '</span>'
    + '<span>' + t.de + '</span>'
    + '<span class="cf-form-chip">' + t.task.replace(/\s*\(.*$/, '') + '</span>'
    + '<span class="case-hint" id="adjform-hint">' + t.rule + '</span>';
  if (input) input.placeholder = t.task.replace(/\s*\(.*$/, '').replace(/ von .*$/, '') + ' eingeben…';
  applyAdjFormHint();
  gtZaehltMarke('overlay-adjform', 'adjform', t.id);
  document.getElementById('adjform-result').textContent = '';
  document.getElementById('adjform-score').textContent = st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige('adjform');
}
// Wo zwei Formen richtig sind (старше/старее, лучший/самый лучший), gilt jede
// Tipp bei falscher Antwort (3.12.): unregelmäßiger Komparativ, Superlativ mit самый, Kurzform mit Langendung
function adjFormTipp(val, t) {
  const v = normalizeYo(String(val || '').trim().toLowerCase()); if (!v) return '';
  if (t.typ === 'comp' && t.alts.some(a => ADJ_COMP_IRREG.includes(a)) && /ее$/.test(v)) return 'Unregelmäßiger Komparativ – nicht mit -ее: ' + t.adj + ' → ' + t.answer + '.';
  if (t.typ === 'sup' && !/^самый /.test(v) && t.alts.some(a => /^самый /.test(a)) && !t.alts.map(normalizeYo).includes(v)) return 'Superlativ: самый + Grundform (' + t.alts.find(a => /^самый /.test(a)) + ').';
  if (t.typ === 'short') {
    const e = ADJ_FORMS[t.adj] || {};
    if (e.sn) return e.sn;
    if (/(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(v)) return 'Kurzform ohne Langendung: männlich Endung weg (нов), weiblich -а, sächlich -о, Plural -ы/-и.';
  }
  return '';
}
const ADJFORM_DRILL = {
  p: 'adjform', st: adjFormState, task: () => adjFormState.current,
  srs: () => 'adjform', id: t => t.id, answers: t => t.alts, restart: () => restartAdjForm(), zufall: true,
  extra: (t, ok) => { const x = ok === false ? adjFormTipp(document.getElementById('adjform-input').value, t) : ''; return x ? '<span class="case-tipp">' + htmlEsc(x) + '</span>' : ''; },
  runde: gtRundeRegistrieren('adjform', { anzahl: () => gtAlleAnzahl(musterFrei(adjFormBasis(), 'adjform', x => x.id).map(x => x.id)), gruppe: x => ({ short: 'Kurzform', comp: 'Komparativ', sup: 'Superlativ' })[x.typ] || x.typ, restart: () => restartAdjForm(), panel: 'overlay-adjform', q: 'adjform-q', score: 'adjform-score',
    zeile: t => t.satz ? { satz: '<span lang="ru">' + htmlEsc(t.from).replace(/_{2,}|…/, '<b>' + htmlEsc(t.answer) + '</b>') + '</span>' } : gtRundeZeile('<span lang="ru">' + htmlEsc(t.from) + '</span> → ' + t.task, t.answer) }) && 'adjform',
};
function checkAdjForm() { gtCheck(ADJFORM_DRILL); }
function revealAdjForm() { gtReveal(ADJFORM_DRILL); }
function nextAdjForm() { gtNext(ADJFORM_DRILL); }
function speakAdjForm() {
  const st = adjFormState;
  if (st.current) speak(st.answered ? st.current.sayAnswer : st.current.say);
}

// ── Substantive · Geschlecht ─────────────────────────────────────
// Zu einem Substantiv aus dem Wortschatz wird das Geschlecht gewählt (m · f · n
// oder „nur Pl“). Die Wörter kommen zur Laufzeit aus dem Wortschatz: Substantive
// erkennt man an der großgeschriebenen deutschen Übersetzung. Das Geschlecht
// ergibt sich aus der Endung; wo die Endung nichts sagt (-ь, Ausnahmen), steht
// es in GENDER_LIST. Was keine Regel und keinen Eintrag hat, bleibt draußen.
const GENDER_SKIP_CATS = new Set(['Begrüßungen & Redewendungen', 'Umgangssprache', 'Zugehörigkeit & Bereich', 'Material & Stoff',
  'Natur & Wetter (Adj.)', 'Sport & Freizeit', 'Tagesablauf-Verben', 'Wahrnehmung & Gefühle', 'Grundverben']);
// Wörter mit -ь ohne Faustregel sowie Ausnahmen zur Endungsregel
const GENDER_LIST = {
  m: ('щебень голубь лебедь тополь пластырь рыцарь князь рубль парень шампунь штабель пароль баррель кашель дождь ливень штиль уровень корабль зять картофель февраль апрель июнь июль '
    + 'сентябрь октябрь ноябрь декабрь день полдень медведь олень гусь лось локоть ноготь ремень огонь корень стебель '
    + 'король некрополь монастырь ячмень никель уголь спектакль фестиваль руль автомобиль туннель гвоздь кабель пиксель модуль '
    + 'гость папа дедушка дядя мужчина юноша кофе камень зверь конь').split(' '),
  f: ('Беларусь мазь сирень смерть кисть очередь подпись печать медаль деталь площадь степень болезнь боль тетрадь изморось оттепель слякоть жизнь цель часть '
    + 'свекровь мать соль морковь власть прибыль лошадь грудь ладонь печень бровь голень скатерть цепь обувь дверь мебель '
    + 'кровать тень ель водоросль летопись церковь заповедь исповедь проповедь мечеть ересь степь медь ртуть любовь '
    + 'ненависть зависть мысль модель смесь дрель сеть память метель четверть осень кровь ткань запись грязь пыль пропасть плесень область нефть сталь шерсть изгородь ось бронь').split(' '),
  n: 'меню хобби такси цунами'.split(' '),
  pl: ('щи Нидерланды обои похороны наличные сбережения шахматы ворота весы ножницы каникулы деньги сумерки будни брюки джинсы трусы колготки очки часы шорты плавки подтяжки джунгли заросли грабли '
    + 'аплодисменты тиски плоскогубцы пассатижи опилки макароны выборы переговоры осадки гастроли вилы кадры права сутки').split(' '),
};
// Wörter mit zwei Geschlechtern, reine Pluralformen zählbarer Wörter und Unsicheres
const GENDER_EXCLUDE = new Set(('лет коллега валенки усы судья сирота тёзка полвека полгода полчаса торнадо промилле пенальти дьюти-фри листья семена данные '
  + 'выходные лёгкие родители дети '   // дети: Mehrzahl von ребёнок (Gesamtprüfung 17)
  // im Wortschatz in der Mehrzahl, haben aber eine Einzahl – „nur Pl“ wäre falsch
  + 'лыжи заморозки близнецы показатели советы санкции потери волосы ягодицы спички перчатки носки сапоги '
  + 'кроссовки ботинки коньки варежки тапочки сандалии серьги чулки туфли грибы раскопки координаты рельсы люди наушники продукты овощи фрукты').split(' ').concat(['день рождения', 'зубная паста', 'прибавочная стоимость', 'рабочая сила', 'средства производства', 'производительные силы', 'производственные отношения']));
const GENDER_NAME = { m: 'männlich', f: 'weiblich', n: 'sächlich', pl: 'nur Plural' };
const GENDER_MONTHS = new Set('январь февраль апрель июнь июль сентябрь октябрь ноябрь декабрь'.split(' '));
// Geschlecht + Begründung + Schwierigkeit für ein Wort (null = nicht abfragen)
function genderOf(ru) {
  if (GENDER_EXCLUDE.has(ru)) return null;
  const inList = g => GENDER_LIST[g].includes(ru);
  if (inList('pl')) return { g: 'pl', why: 'Nur Plural: Es gibt keine Einzahl – das Wort steht immer in der Mehrzahl.', hard: true, typ: 'pl', end: /(ы|и)$/ };
  if (['папа', 'дедушка', 'дядя', 'мужчина', 'юноша'].includes(ru))
    return { g: 'm', why: 'Männlich trotz -а/-я: Gemeint ist eine männliche Person.', hard: true, typ: 'exc', end: /[ая]$/ };
  if (ru === 'кофе') return { g: 'm', why: 'кофе ist eine Ausnahme: männlich, obwohl es auf -е endet und unveränderlich ist.', hard: true, typ: 'exc', end: /е$/ };
  if (ru === 'пони' || ru === 'кенгуру') return { g: 'm', why: 'Unveränderliche Fremdwörter für Tiere sind männlich (пони, кенгуру, шимпанзе).', hard: true, typ: 'exc', end: /[иу]$/ };
  if (inList('n')) return { g: 'n', why: 'Unveränderliches Fremdwort auf -у/-ю/-и → sächlich.', hard: true, typ: 'exc', end: /[уюиоеэ]$/ };
  if (/мя$/.test(ru)) return { g: 'n', why: 'Wörter auf -мя sind sächlich (время, имя, семя).', hard: true, typ: 'exc', end: /мя$/ };
  if (/ь$/.test(ru)) {
    if (ru === 'гость') return { g: 'm', why: 'гость ist männlich – Ausnahme zur Regel „-ость → weiblich“ (eine männliche Person).', hard: true, typ: 'soft', grp: 'ausn-m', end: /ость$/ };
    if (ru === 'тесть') return { g: 'm', why: 'тесть ist männlich – Ausnahme zur Regel „-есть → weiblich“ (eine männliche Person: der Schwiegervater).', hard: true, typ: 'soft', grp: 'ausn-m', end: /есть$/ };
    if (ru === 'метель') return { g: 'f', why: 'метель ist weiblich – Ausnahme zur Regel „-тель → männlich“.', hard: true, typ: 'soft', grp: 'ausn-f', end: /тель$/ };
    if (/тель$/.test(ru)) return { g: 'm', why: '-ь, aber -тель → männlich (Personen und Geräte: учитель, выключатель).', hard: true, typ: 'soft', grp: 'tel', end: /тель$/ };
    if (/арь$/.test(ru)) return { g: 'm', why: '-ь, aber -арь → männlich (словарь, январь, пекарь).', hard: true, typ: 'soft', grp: 'ar', end: /арь$/ };
    if (/(ость|есть)$/.test(ru)) return { g: 'f', why: '-ь, aber -ость/-есть → weiblich (Eigenschaften: скорость, радость).', hard: true, typ: 'soft', grp: 'ost', end: /(ость|есть)$/ };
    if (/[жшчщ]ь$/.test(ru)) return { g: 'f', why: '-ь nach ж, ш, ч, щ → immer weiblich (ночь, вещь, мышь).', hard: true, typ: 'soft', grp: 'zisch', end: /[жшчщ]ь$/ };
    if (GENDER_MONTHS.has(ru)) return { g: 'm', why: 'Monatsnamen sind männlich – auch die auf -ь.', hard: true, typ: 'soft', grp: 'monat', end: /ь$/ };
    if (inList('m')) return { g: 'm', why: '-ь ohne Faustregel: männlich – muss man mitlernen.', hard: true, typ: 'soft', grp: 'lern-m', end: /ь$/ };
    if (inList('f')) return { g: 'f', why: '-ь ohne Faustregel: weiblich – muss man mitlernen.', hard: true, typ: 'soft', grp: 'lern-f', end: /ь$/ };
    return null;
  }
  if (/[ая]$/.test(ru)) return { g: 'f', why: 'Endet auf -а/-я → weiblich.', hard: false, typ: 'easy', end: /[ая]$/ };
  if (/[оеё]$/.test(ru)) return { g: 'n', why: 'Endet auf -о/-е → sächlich.', hard: false, typ: 'easy', end: /[оеё]$/ };
  if (/[бвгджзйклмнпрстфхцчшщ]$/.test(ru)) return { g: 'm', why: 'Endet auf Konsonant oder -й → männlich.', hard: false, typ: 'easy', end: /.$/ };
  return null;
}
let genderPoolCache = null;
const GENDER_ADJ_NOUN = /^[a-zäöüß]+(e|er|es|en) [A-ZÄÖÜ][a-zäöüß]+$/;
// Substantive mit kleingeschriebener Übersetzung (десяток = „zehn Stück“), die trotzdem abgefragt werden
const GENDER_INCLUDE = new Set(['десяток', 'сутки']);   // Übersetzung beginnt nicht mit Großbuchstaben (zehn Stück, 24-Stunden-Tag)
function genderPool() {
  if (genderPoolCache) return genderPoolCache;
  const seen = new Map();
  Object.keys(vocab).forEach(cat => {
    if (GENDER_SKIP_CATS.has(cat)) return;
    getAllWordsOfCat(cat).forEach(w => {
      const de = (w.de && w.de[0]) || '';
      // Karten mit zwei Wörtern (паллета / поддон): jedes Wort einzeln abfragen
      (w.ru || '').split(' / ').forEach(ru => {
        // Substantiv = deutsche Übersetzung großgeschrieben oder „Adjektiv + Substantiv“ (alter Mann, offene Stelle)
        if (!ru || seen.has(ru) || !/^[а-яё-]+$/.test(ru) || !(/^[A-ZÄÖÜ]/.test(de) || GENDER_ADJ_NOUN.test(de) || GENDER_INCLUDE.has(ru))) return;
        const info = genderOf(ru);
        if (info) seen.set(ru, Object.assign({ id: ru, ru, de: stripClarification(de) }, info));
      });
    });
  });
  genderPoolCache = [...seen.values()];
  return genderPoolCache;
}
// Regelfälle (Endung verrät das Geschlecht) zählen nicht zum Fortschritt (12.11.): gespeichert wird alles unter
// „gender“, gezählt nur die übrigen (grammarToolSources: dritter Eintrag = Filter)
function genderZaehlt(id) { const x = genderById().get(id); return !!x && x.typ !== 'easy'; }
let genderByIdCache = null, genderByIdPool = null;
function genderById() { const p = genderPool(); if (genderByIdPool !== p) { genderByIdPool = p; genderByIdCache = new Map(p.map(x => [x.id, x])); } return genderByIdCache; }
const genderState = {
  scope: 'all',        // all | easy | soft | exc | pl (12.11.: statt „Schwierige“ feiner)
  queue: [],
  index: 0,
  correct: 0,
  answered: false,
  fehler: [],
};
const GENDER_SCOPES = { all: 'Alle', easy: 'Regelfälle', soft: '-ь-Wörter', exc: 'Ausnahmen', pl: 'nur Plural' };
function genderScopePool() {
  const p = genderPool();
  return genderState.scope === 'all' ? p : p.filter(x => mfHat(genderState.scope, x.typ));
}
// Fortschritt: nur Wörter, deren Geschlecht man nicht an der Endung ablesen kann
function genderTotal() { return genderPool().filter(x => x.typ !== 'easy').length; }
// Kopf: gewählter Bereich („-ь-Wörter: 40 von 160 gelernt“); „Alle“ = alle außer Regelfällen
function genderProgressText(all) {
  const sc = genderState.scope, key = 'gender';
  const pool = sc === 'all' ? genderPool().filter(x => x.typ !== 'easy') : genderScopePool();
  const map = all[key] || {}, n = pool.filter(x => srsDone(map[x.id])).length;
  return (sc === 'all' ? '' : mfListe(sc).map(x => GENDER_SCOPES[x]).join(' + ') + ': ') + n + ' von ' + pool.length + ' gelernt';
}
function toggleGenderInfo() {
  const el = document.getElementById('gender-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
function genderScopeKlick(v) { setGenderScope(mfKlick(genderState.scope, v, Object.keys(GENDER_SCOPES).slice(1))); }
function setGenderScope(v) {
  if (!v || (v !== 'all' && !mfListe(v).every(x => GENDER_SCOPES[x] && x !== 'all'))) v = 'all';
  genderState.scope = v;
  mfKnoepfe(Object.fromEntries(Object.keys(GENDER_SCOPES).map(x => [x, 'gender-scope-' + x])), v);
  saveToolSettings();
  updateGrammarTileProgress();
  restartGender();
}
function openGender() {
  setGenderScope(genderState.scope);
  showGrammarPanel('gender');
}
// Neue Runde (Rundengröße), nach Lernstand gezogen (ungesehene und offene zuerst)
function restartGender() {
  const pool = genderScopePool();
  const ids = pool.map(x => x.id);
  const queue = [];
  let prev = null;
  const ziel = gtRundeZiel(ids, 'gender');
  while (queue.length < ziel) {
    const rest = ids.filter(id => !queue.includes(id));
    const id = progressNext('gender', rest, prev);
    queue.push(id); prev = id;
  }
  startGenderRound(queue.map(id => pool.find(x => x.id === id)));
}
function startGenderRound(queue) {
  genderState.queue = queue;
  genderState.index = 0;
  genderState.correct = 0;
  genderState.fehler = [];
  renderGenderQuestion();
}
function repeatGenderErrors() { if (genderState.fehler.length) startGenderRound(shuffleInPlace(genderState.fehler.slice())); }
function renderGenderQuestion() {
  const st = genderState;
  gtChoiceReset(GENDER_CHOICE);
  const qEl = document.getElementById('gender-q');
  const optEl = document.getElementById('gender-opts');
  document.getElementById('gender-result').textContent = '';
  const item = st.queue[st.index];
  gtSetDone('overlay-gender', !item);
  gtZaehltMarke('overlay-gender', 'gender', item ? item.id : null);
  if (!item) {
    qEl.innerHTML = gtRoundEndHtml(st.correct, st.queue.length, (st.fehler || []).map(x => ({ frage: '<span lang="ru">' + htmlEsc(x.ru) + '</span> (' + htmlEsc(x.de) + ')', loesung: x.g === 'pl' ? 'nur Plural' : x.g + ' – ' + GENDER_NAME[x.g] })), 'gender', 'repeatGenderErrors()', 'restartGender()', gtFehlerGruppen(st.fehler || [], x => ({ m: 'männlich', f: 'weiblich', n: 'sächlich', pl: 'nur Plural' })[x.g] || x.g));
    optEl.innerHTML = '';
    document.getElementById('gender-score').textContent = '';
    return;
  }
  qEl.innerHTML = '<span class="case-prep gd-wort" id="gender-wort" lang="ru">' + item.ru + '</span>' + htmlEsc(item.de);
  optEl.innerHTML = ['m', 'f', 'n', 'pl'].map((g, i) =>
    '<button class="case-opt gd-opt gd-' + g + '" type="button" data-k="' + g + '" aria-keyshortcuts="' + (i + 1) + '" aria-label="' + GENDER_NAME[g] + '" onclick="answerGender(\'' + g + '\')">'
    + '<span class="gd-k">' + (g === 'pl' ? 'Pl.' : g) + '</span><span class="gd-l">' + (g === 'pl' ? 'nur Plural' : GENDER_NAME[g]) + '</span>'
    + '<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">' + (i + 1) + '</kbd></button>').join('');
  document.getElementById('gender-score').textContent = (st.index + 1) + ' / ' + st.queue.length + ' · ' + st.correct + ' richtig';
}
const GENDER_CHOICE = {
  panel: 'overlay-gender', opts: 'gender-opts', result: 'gender-result',
  item: () => genderState.queue[genderState.index], right: it => it.g, srs: it => ['gender', it.id],
  text: (it, ok) => { genderZeigeLoesung(it);
    return (ok ? 'Richtig — ' : (ok === false ? 'Falsch — ' : '') + '<b>' + it.ru + '</b> ist ' + GENDER_NAME[it.g] + '. ') + it.why
      + '<span class="gd-bsp">Mit Begleiter: <b lang="ru">' + htmlEsc(genderBeispiel(it)) + '</b></span>'; },
  onAnswer: (it, ok) => {
    const st = genderState;
    if (ok) st.correct++;
    document.getElementById('gender-score').textContent = (st.index + 1) + ' / ' + st.queue.length + ' · ' + st.correct + ' richtig';
  },
  advance: () => { genderState.index++; renderGenderQuestion(); },
  fehler: it => genderState.fehler.push(it),
  unfehler: it => gtDropFehler(genderState.fehler, it),
};
GT_CHOICES.push(GENDER_CHOICE);
function answerGender(g) { gtChoose(GENDER_CHOICE, g); }
// „Lösung zeigen“ (Taste 3): richtige Antwort markieren, zählt als gesehen
function revealGender() { gtChoiceReveal(GENDER_CHOICE); }
function nextGender() { gtChoiceNext(GENDER_CHOICE); }
function speakGender() {
  // nach der Antwort mit Begleiter (моя мебель), vorher nur das Wort
  const item = genderState.queue[genderState.index];
  if (item) speak(GENDER_CHOICE.answered ? genderBeispiel(item) : item.ru);
}
// ── Liste der -ь-Wörter (eigenes Fenster): nach Faustregel geordnet, je Gruppe „üben“ ──
const GENDER_GRUPPEN = [
  ['tel', 'm', '-тель → männlich', 'Personen und Geräte'], ['ar', 'm', '-арь → männlich', ''], ['monat', 'm', 'Monatsnamen → männlich', ''],
  ['ausn-m', 'm', 'Ausnahmen: männlich', 'trotz -ость/-есть'], ['lern-m', 'm', 'männlich ohne Faustregel', 'mitlernen'],
  ['ost', 'f', '-ость/-есть → weiblich', 'Eigenschaften'], ['zisch', 'f', 'nach ж, ш, ч, щ → weiblich', ''],
  ['ausn-f', 'f', 'Ausnahme: weiblich', 'trotz -тель'], ['lern-f', 'f', 'weiblich ohne Faustregel', 'mitlernen'],
];
function openGenderList() { renderGenderList(); document.getElementById('overlay-genderlist').classList.add('open'); }
function renderGenderList() {
  const body = document.getElementById('gender-list-body'); if (!body) return;
  const pool = genderPool().filter(x => x.typ === 'soft'), srs = loadGrammarSrs().gender || {};
  body.innerHTML = GENDER_GRUPPEN.map(([grp, g, titel, zusatz]) => {
    const ws = pool.filter(x => x.grp === grp).sort((a, b) => a.ru.localeCompare(b.ru, 'ru'));
    if (!ws.length) return '';
    const fertig = ws.filter(x => srsDone(srs[x.id])).length;
    return '<section class="rkl-group gd-' + g + '"><div class="rkl-head"><span class="rkl-title gd-grp-t">' + titel + (zusatz ? ' <small class="gdl-zusatz">' + zusatz + '</small>' : '') + '</span>'
      + '<span class="rkl-n">' + fertig + ' / ' + ws.length + '</span>'
      + '<button class="tool-btn rkl-ueben" type="button" onclick="practiceGenderGroup(\'' + grp + '\')" title="Runde nur mit diesen Wörtern"><i class="ti ti-player-play"></i> üben</button></div>'
      + '<div class="gdl-woerter">' + ws.map(x => '<button class="gdl-w' + (srsDone(srs[x.id]) ? ' ok' : '') + '" type="button" onclick="speak(' + htmlEsc(JSON.stringify(genderBeispiel(x))) + ')" title="' + htmlEsc(x.de) + ' – anhören: ' + htmlEsc(genderBeispiel(x)) + '">'
        + '<span lang="ru">' + htmlEsc(x.ru) + '</span><span class="gdl-de">' + htmlEsc(x.de) + '</span>' + (srsDone(srs[x.id]) ? '<i class="ti ti-check"></i>' : '') + '</button>').join('') + '</div></section>';
  }).join('');
}
function practiceGenderGroup(grp) {
  document.getElementById('overlay-genderlist').classList.remove('open');
  const ws = shuffleInPlace(genderPool().filter(x => x.grp === grp));
  startGenderRound(gtRundeSchnitt(ws));
}
// Begleiter zeigt das Geschlecht: мой дом, моя мебель, моё окно, мои часы
const GENDER_MOJ = { m: 'мой', f: 'моя', n: 'моё', pl: 'мои' };
function genderBeispiel(it) { return GENDER_MOJ[it.g] + ' ' + it.ru; }
// nach der Antwort: Wort in der Farbe des Geschlechts, entscheidende Endung markiert
function genderZeigeLoesung(it) {
  const el = document.getElementById('gender-wort'); if (!el) return;
  const m = it.end && it.ru.match(it.end);
  el.innerHTML = m && m.index > 0 ? htmlEsc(it.ru.slice(0, m.index)) + '<span class="gd-end">' + htmlEsc(m[0]) + '</span>' : (m ? '<span class="gd-end">' + htmlEsc(it.ru) + '</span>' : htmlEsc(it.ru));
  el.className = 'case-prep gd-wort gd-' + it.g;
}

