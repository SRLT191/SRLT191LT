const rkVerbId = x => x.id || x.v;
// Präposition vor dem Wort (14.11.): во врача, со студентом, об ответе
function rkPrep(prep, form) {
  const k = '[^аеёиоуыэюя]';
  if (prep === 'в' && new RegExp('^[вф]' + k, 'i').test(form)) return 'во';
  if (prep === 'с' && new RegExp('^[сзшж]' + k, 'i').test(form)) return 'со';
  if (prep === 'о' && /^[аиоуэ]/i.test(form)) return 'об';
  return prep;
}
const rkOpt = k => RK_OPTIONS.find(o => o.k === k);
const RK_KASUS_NAME = { 'Akk.': 'Akkusativ', 'Gen.': 'Genitiv', 'Dat.': 'Dativ', 'Instr.': 'Instrumental', 'Präp.': 'Präpositiv' };
const rektionState = {
  mode: 'choose',      // choose | form | list
  queue: [], index: 0, rCorrect: 0, fehler: [], bewertet: -1,   // Runde (8.11.)
  hintVisible: true,
  nurAnders: false, kasus: 'all', pron: true,   // Filter und Pronomen-Aufgaben (14.11.)
  mitFest: false,      // 24.12.: Verben mit Präposition, die nur einen Fall hat (к, от, из, над, перед, по, о), erst auf Wunsch
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  lastCorrect: false,
  lastInput: '',
};
// alle Aufgaben eines Modus (gleiche Liste für Ziehen und Fortschritt)
function rektionItems(mode) {
  if (mode === 'choose') return RK_VERBS.map(x => ({ id: 'w:' + rkVerbId(x), verb: x }));
  if (mode === 'satz') return RK_SAETZE.map(z => { const x = RK_VERBS.find(y => rkVerbId(y) === z.v);
    return x && { id: 's:' + z.v, verb: x, satz: z, noun: z.n, obj: z.a, answer: z.ru.replace('___', z.a) }; }).filter(Boolean);
  const out = [];
  RK_VERBS.forEach(x => x.n.forEach(n => {
    const d = nounDeclensionData[n];
    if (!d) return;
    const o = rkOpt(x.r);
    const form = d.sg[o.kasus];
    const obj = (o.prep ? rkPrep(o.prep, form) + ' ' : '') + form;
    out.push({ id: 'f:' + rkVerbId(x) + ':' + n, verb: x, noun: n, answer: x.v + ' ' + obj, obj });
  }));
  return out;
}
// „Form bilden“ zählt je Verb einmal (12.11.) – die Beispiel-Substantive üben denselben Fall
function rektionTotal() { return rektionItems('choose').length + new Set(rektionItems('form').map(x => rektionEinheit(x.id))).size + rektionItems('satz').length; }
// Erklärung nach dem Antworten: Fall + Vergleich mit dem Deutschen
// Beispiel (8.11.): Wortgruppe aus dem ersten Substantiv mit Formtabelle, sonst das hinterlegte Beispiel
function rektionExampleTeile(x) {
  const o = rkOpt(x.r), moegl = (x.n || []).filter(w => nounDeclensionData[w] && nounHas(w, 'sg'));
  const n = moegl.length ? moegl[Math.max(0, RK_VERBS.indexOf(x)) % moegl.length] : null;   // je Verb ein anderes Substantiv
  if (!n) return null;
  const form = nounDeclensionData[n].sg[o.kasus];
  return { vor: x.v + ' ' + (o.prep ? rkPrep(o.prep, form) + ' ' : ''), n, form };
}
function rektionExample(x) { const t = rektionExampleTeile(x); return t ? t.vor + t.form : (x.bsp || ''); }
// Rückmeldung in drei kurzen Zeilen (14.11.): Regel · Vergleich mit dem Deutschen (seit 28.11. nur bei ≠) · Beispiel zum Antippen (liest vor)
function rektionExplain(x, mitBeispiel, eigenes) {
  const o = rkOpt(x.r), bsp = eigenes || (mitBeispiel ? rektionExample(x) : x.bsp), vgl = rkListVergleich(x);
  return '<span class="rk-fb"><span class="rk-fb-regel"><b lang="ru">' + x.v + '</b> + ' + (o.prep ? '<span lang="ru">' + o.prep + '</span> + ' : '') + RK_KASUS_NAME[o.kasus]
    + ' <span class="rk-fb-de">· ' + htmlEsc(x.de) + '</span></span>'
    + (vgl ? '<span class="rk-fb-vgl">' + (rkAnders(x) ? '<span class="rkl-anders" title="Rektion anders als im Deutschen">≠</span>' : '') + vgl + '</span>' : '')   // 28.11.: kurz wie in der Liste, bei gleicher Rektion keine Zeile
    + (bsp ? '<button type="button" class="rk-fb-bsp" lang="ru" title="Anhören" onmousedown="event.preventDefault()" onclick="speak(this.dataset.t)" data-t="' + htmlEsc(bsp) + '"><i class="ti ti-volume"></i> ' + htmlEsc(bsp) + '</button>' : '')
    + '</span>';
}
// Rektion anders als im Deutschen? (aus dem Vergleichstext)
function rkAnders(x) { return /anders als im Deutschen|Russisch/.test(x.dt); }
// Liste (28.11.): Vergleich nur als deutsche Wendung – „dt. warten auf + Akk.“, „dt. jemandem danken (Dat.)“
function rkListVergleich(x) {
  const m = /^(.*?)(?: – (.*))?$/.exec(x.dt), haupt = m[1], rest = m[2] || '';
  if (!rkAnders(x)) return /^(wie|anders als) im Deutschen$/.test(rest) ? '' : rest;   // gleich: nur ein Hinweis wie bei нравиться
  return 'dt. ' + haupt.replace(/ (\S+) \(\1 \+ ([^)]+)\)$/, ' $1 + $2');
}
// Endung im Beispiel hervorheben: gemeinsamer Anfang von Grundform und Form (брат → брат<b>а</b>)
function rkEndungHtml(n, form) {
  let i = 0; while (i < n.length && i < form.length && n[i] === form[i]) i++;
  return i < form.length ? htmlEsc(form.slice(0, i)) + '<b class="rkl-end">' + htmlEsc(form.slice(i)) + '</b>' : htmlEsc(form);
}
const RKL_ORDER = ['Gen', 'Dat', 'Akk', 'Instr'];   // nur die Liste: Akkusativ nach Dativ; Präpositionen wie in RK_OPTIONS
const rkListOptionen = () => RKL_ORDER.map(rkOpt).concat(RK_OPTIONS.filter(o => !RKL_ORDER.includes(o.k)));
const RKL_FRAGE = { Akk: 'кого? что?', Gen: 'кого? чего?', Dat: 'кому? чему?', Instr: 'кем? чем?', oPraep: 'о ком? о чём?', naAkk: 'на кого? на что?',
  naPraep: 'на ком? на чём?', vAkk: 'в кого? во что?', nadInstr: 'над кем? над чем?', otGen: 'от кого? от чего?', kDat: 'к кому? к чему?', vPraep: 'в ком? в чём?',
  zaAkk: 'за кого? за что?', izGen: 'из кого? из чего?', sInstr: 'с кем? с чем?', poDat: 'по кому? по чему?', peredInstr: 'перед кем? перед чем?', zaInstr: 'за кем? за чем?' };
// Übersetzung vor der Antwort (14.11.): die Klammer verrät oft die Rektion („lachen (über)“, „glauben (jemandem)“).
// Sie fällt weg bzw. wird neutral („Person“); was zur Unterscheidung nötig ist (Spiel/Instrument), bleibt.
const RK_FRAGE = { 'верить:в': 'glauben (an etwas)', 'отвечать:на': 'antworten (Frage, Brief)', 'работать:кем': 'arbeiten (Beruf)', 'бороться за': 'kämpfen (Ziel)' };
function rkDeFrage(x) {
  return RK_FRAGE[rkVerbId(x)] || x.de.replace(/\((jemandem|wem\?)\)/, '(Person)').replace(/\s*\((?!ein |vom |etwas|Person)[^)]*\)/g, '');
}
// Stand je Verb: 0 neu · 1 geübt, noch nicht richtig · 2 eines von beiden richtig · 3 sicher (Fall wählen und Form bilden)
function rkStaende() {
  const srs = loadGrammarSrs().rektion || {}, je = {};
  Object.keys(srs).forEach(k => { const u = rektionEinheit(k); (je[u] = je[u] || []).push(srs[k]); });
  const out = {};
  RK_VERBS.forEach(x => {
    const id = rkVerbId(x), w = je['w:' + id] || [], f = (je['f:' + id] || []).concat(je['s:' + id] || []), alle = w.concat(f);
    const hatForm = (x.n || []).some(n => nounDeclensionData[n]), wOk = w.some(srsDone), fOk = f.some(srsDone);
    out[id] = { s: wOk && (fOk || !hatForm) ? 3 : wOk || fOk ? 2 : alle.length ? 1 : 0,
      falsch: alle.reduce((n, e) => n + (e.wrong || 0), 0), richtig: alle.reduce((n, e) => n + (e.correct || 0), 0) };
  });
  return out;
}
const RK_STAND_TEXT = ['neu', 'geübt, noch nicht richtig', 'eines von beiden richtig (Fall wählen / Form bilden oder Im Satz)', 'sicher'];
// Liste (9.11.): eigenes Fenster, alle Verben nach Fall bzw. Präposition + Fall; „≠ Deutsch“, Stand, Gruppe üben
// 14.11.: Suche, Sprungmarken, „nur offene“, Sortierung, Aspektpartner, Beispiel liest vor, Stand als Punkt
// 28.11.: Reihenfolge Gen · Dat · Akk · Instr, zwei Spalten, Vergleich kurz und nur bei ≠, Endung fett, Fragewörter, Legende
const rkList = { nurAnders: false, nurOffen: false, sort: 'fall' };
function openRektionList() { renderRektionList(); document.getElementById('overlay-rektionlist').classList.add('open'); }
function toggleRektionListAnders() { rkList.nurAnders = !rkList.nurAnders; renderRektionList(); }
function toggleRektionListOffen() { rkList.nurOffen = !rkList.nurOffen; renderRektionList(); }
function setRektionListSort(v) { rkList.sort = v; renderRektionList(); }
function rkListSprung(k) {
  const el = document.getElementById('rkl-g-' + k), sp = document.getElementById('rektion-list-sprung'), box = el && el.closest('.overlay-body'); if (!el) return;
  if (!box || !sp) { el.scrollIntoView({ block: 'start' }); return; }
  for (let i = 0; i < 2; i++)   // Leiste bricht um und ist verschieden hoch; nach dem ersten Schritt klebt sie oben
    box.scrollTop += el.getBoundingClientRect().top - Math.max(box.getBoundingClientRect().top, sp.getBoundingClientRect().bottom) - 4;
}
function renderRektionList() {
  const body = document.getElementById('rektion-list-body'); if (!body) return;
  const stand = rkStaende(), paare = aspectPairs();
  [['rektion-list-anders', rkList.nurAnders], ['rektion-list-offen', rkList.nurOffen]].forEach(([id, an]) => {
    const btn = document.getElementById(id); if (btn) { btn.setAttribute('aria-pressed', an ? 'true' : 'false'); btn.classList.toggle('active', an); } });
  markCaseSwitcher(document.getElementById('rektion-list-sort'), rkList.sort);
  const such = ((document.getElementById('rektion-list-search') || {}).value || '').trim().toLowerCase().replace(/ё/g, 'е');
  const pf = x => (paare[x.v] || {}).pf || '';
  const passt = x => (!rkList.nurAnders || rkAnders(x)) && (!rkList.nurOffen || stand[rkVerbId(x)].s < 3)
    && (!such || (x.v + ' ' + pf(x) + ' ' + x.de + ' ' + rektionExample(x)).toLowerCase().replace(/ё/g, 'е').includes(such));
  // 28.11.: zwei Spalten – links Verb (Partner klein) und Übersetzung, rechts Beispiel (Endung fett) und Vergleich; ≠ als Rand links
  const zeile = (x, mitFall) => { const st = stand[rkVerbId(x)], t = rektionExampleTeile(x), bsp = rektionExample(x), o = rkOpt(x.r), an = rkAnders(x), vgl = rkListVergleich(x);
    const bspHtml = t ? htmlEsc(t.vor) + rkEndungHtml(t.n, t.form) : htmlEsc(bsp);
    return '<div class="rkl-row' + (an ? ' anders' : '') + '"><span class="rkl-links"><span class="rkl-v" lang="ru">' + x.v + (pf(x) ? '<span class="rkl-pf" title="vollendeter Partner"> / ' + pf(x) + '</span>' : '') + '</span>'
      + '<span class="rkl-de">' + x.de + '</span></span>'
      + '<span class="rkl-rechts"><button class="rkl-bsp" lang="ru" type="button" title="Anhören" data-t="' + htmlEsc(bsp) + '" onclick="speak(this.dataset.t)">' + bspHtml + '</button>'
      + (mitFall || vgl ? '<span class="rkl-vgl">' + (mitFall ? '<span class="rkl-fall">' + o.label + '</span>' : '') + (an ? '<span class="rkl-anders" title="Rektion anders als im Deutschen">≠</span>' : '') + (vgl ? '<span class="rkl-vgl-t">' + vgl + '</span>' : '') + '</span>' : '') + '</span>'
      + '<span class="rkl-st rk-dot s' + st.s + '" role="img" title="' + RK_STAND_TEXT[st.s] + '" aria-label="' + RK_STAND_TEXT[st.s] + '"></span></div>'; };
  const sprung = document.getElementById('rektion-list-sprung');
  if (rkList.sort === 'fall') {
    const gruppen = rkListOptionen().map(o => ({ o, alle: RK_VERBS.filter(x => x.r === o.k) })).map(g => Object.assign(g, { vs: g.alle.filter(passt) })).filter(g => g.vs.length);
    if (sprung) sprung.innerHTML = gruppen.length > 1 ? gruppen.map(g => '<button type="button" onclick="rkListSprung(\'' + g.o.k + '\')">' + g.o.label + ' <span class="rkl-sprung-n">' + g.vs.length + '</span></button>').join('') : '';
    body.innerHTML = gruppen.map(({ o, alle, vs }) => '<section class="rkl-group" id="rkl-g-' + o.k + '"><div class="rkl-head"><span class="rkl-title">' + (o.prep ? '<span lang="ru">' + o.prep + '</span> + ' : '') + RK_KASUS_NAME[o.kasus] + '</span><span class="rkl-frage" lang="ru">' + RKL_FRAGE[o.k] + '</span>'
      + '<span class="rkl-n">' + alle.filter(x => stand[rkVerbId(x)].s === 3).length + ' von ' + alle.length + ' sicher</span>'
      + '<button class="tool-btn rkl-ueben" type="button" onclick="practiceRektionGroup(\'' + o.k + '\')" title="Runde nur mit diesen Verben"><i class="ti ti-player-play"></i> üben</button></div>'
      + vs.map(x => zeile(x, false)).join('') + '</section>').join('') || '<p class="rkl-leer">Keine Verben für diese Auswahl.</p>';
    return;
  }
  if (sprung) sprung.innerHTML = '';
  const vs = RK_VERBS.filter(passt), S = x => stand[rkVerbId(x)];
  if (rkList.sort === 'abc') vs.sort((a, b) => a.v.localeCompare(b.v, 'ru') || RK_VERBS.indexOf(a) - RK_VERBS.indexOf(b));
  else vs.sort((a, b) => (S(b).falsch - S(b).richtig) - (S(a).falsch - S(a).richtig) || S(b).falsch - S(a).falsch || S(a).s - S(b).s || RK_VERBS.indexOf(a) - RK_VERBS.indexOf(b));
  body.innerHTML = vs.length ? '<section class="rkl-group">' + vs.map(x => zeile(x, true)).join('') + '</section>' : '<p class="rkl-leer">Keine Verben für diese Auswahl.</p>';
}
// Gruppe üben: Runde „Form bilden“ nur mit diesen Verben (ohne Substantive: „Fall wählen“)
function practiceRektionGroup(k) {
  closeOverlay('overlay-rektionlist');
  const form = rektionItems('form').filter(t => t.verb.r === k);
  setRektionMode(form.length ? 'form' : 'choose');
  const pool = form.length ? form : rektionItems('choose').filter(t => t.verb.r === k);
  startRektionRound(gtRundeSchnitt(shuffleInPlace(pool.slice())));
}
function toggleRektionInfo() {
  const el = document.getElementById('rektion-info-panel');
  el.style.display = el.style.display === 'none' ? 'block' : 'none';
}
function applyRektionHint() {
  const st = rektionState, form = st.mode === 'form', tippen = st.mode !== 'choose';
  setGtToggle(document.getElementById('rektion-hint-toggle'), st.hintVisible);
  setGtToggle(document.getElementById('rektion-anders-toggle'), st.nurAnders);
  setGtToggle(document.getElementById('rektion-fest-toggle'), st.mitFest);
  setGtToggle(document.getElementById('rektion-pron-toggle'), st.pron);
  markCaseSwitcher(document.getElementById('rektion-kasus-switcher'), st.kasus);
  rkPraepAnzeige();
  // Hilfe (= verlangter Fall) und Pronomen gibt es nur bei „Form bilden“; die Filter gelten für beide Modi (14.11.)
  [['rektion-hint-toggle', tippen], ['rektion-pron-toggle', form]].forEach(([id, an]) => { const b = document.getElementById(id); if (b) b.style.display = an ? '' : 'none'; });
  const el = document.getElementById('rektion-hint');
  if (el) el.style.visibility = st.hintVisible ? '' : 'hidden';
  updateGtSettingsSummary(document.getElementById('overlay-rektion'));
}
function toggleRektionHint() {
  rektionState.hintVisible = !rektionState.hintVisible;
  saveToolSettings();
  applyRektionHint();
}
function toggleRektionAnders() { rektionState.nurAnders = !rektionState.nurAnders; saveToolSettings(); restartRektion(); }
function toggleRektionPron() { rektionState.pron = !rektionState.pron; saveToolSettings(); restartRektion(); }
function setRektionKasus(k) { rektionState.kasus = k; saveToolSettings(); restartRektion(); }
// Präpositionen einzeln (28.11.): „mit Präposition“ klappt eine Zeile mit allen Präposition + Fall auf (Klick),
// Doppelklick wählt alle an oder ab; gespeichert wird die Liste der Schlüssel („Dat,naAkk,kDat“). Altes „praep“ = alle.
const RK_PRAEP_K = RK_OPTIONS.filter(o => o.prep).sort((a, b) => a.prep.localeCompare(b.prep, 'ru') || a.label.localeCompare(b.label)).map(o => o.k);
const RK_KASUS_FILTER = ['Dat', 'Gen', 'Instr', 'Akk'].concat(RK_PRAEP_K);
function rkKasusListe() { return mfListe(rektionState.kasus).flatMap(k => k === 'praep' ? RK_PRAEP_K : [k]); }
function rkKasusSetzen(liste) { const g = RK_KASUS_FILTER.filter(k => liste.includes(k)); setRektionKasus(g.length ? g.join(',') : 'all'); }
function rektionKasusKlick(k) {
  if (k === 'all') { rektionState.praepOffen = false; setRektionKasus('all'); return; }
  const l = rkKasusListe(); rkKasusSetzen(l.includes(k) ? l.filter(x => x !== k) : l.concat(k));
}
function rkPraepKlick() { rektionState.praepOffen = !rektionState.praepOffen; applyRektionHint(); }
function rkPraepAlle() {
  const l = rkKasusListe(), alle = RK_PRAEP_K.every(k => l.includes(k));
  rektionState.praepOffen = true;
  rkKasusSetzen(alle ? l.filter(k => !RK_PRAEP_K.includes(k)) : l.concat(RK_PRAEP_K));
}
function rkPraepAnzeige() {
  const st = rektionState, l = rkKasusListe(), n = RK_PRAEP_K.filter(k => l.includes(k)).length, alle = n === RK_PRAEP_K.length;
  if (st.praepOffen === undefined) st.praepOffen = n > 0 && !alle;   // nach dem Laden: Teilauswahl gleich sichtbar
  const b = document.querySelector('#rektion-kasus-switcher [data-v="praep"]');
  if (b) { b.classList.toggle('active', n > 0); b.setAttribute('aria-expanded', st.praepOffen ? 'true' : 'false');
    b.dataset.sum = 'mit Präp.' + (n && !alle ? ' (' + n + ')' : '');
    b.innerHTML = 'mit Präposition' + (n && !alle ? ' <span class="rk-praep-n">' + n + '/' + RK_PRAEP_K.length + '</span>' : '') + ' <i class="ti ' + (st.praepOffen ? 'ti-chevron-up' : 'ti-chevron-down') + '" aria-hidden="true"></i>'; }
  const feld = document.getElementById('rektion-praep-feld'), sw = document.getElementById('rektion-praep-switcher'); if (!feld || !sw) return;
  feld.hidden = !st.praepOffen;
  sw.innerHTML = '<button class="mode-btn rk-praep-alle' + (alle ? ' active' : '') + '" type="button" onclick="rkPraepAlle()" title="Alle Präpositionen an/aus (auch Doppelklick auf „mit Präposition“)">alle</button>'
    + RK_PRAEP_K.map(k => '<button class="mode-btn' + (l.includes(k) ? ' active' : '') + '" type="button" lang="ru" data-v="' + k + '" onclick="rektionKasusKlick(\'' + k + '\')">' + rkOpt(k).label + '</button>').join('');
}
// Filter der Einstellungen; passt nichts, gilt alles
// Präposition mit nur einem Fall (24.12., nach PREP_CASES): der Fall folgt aus der Präposition – das übt das Präpositionen-Werkzeug
function rkPraepFest(r) {
  const o = rkOpt(r); if (!o || !o.prep) return false;
  return new Set(PREP_CASES.filter(x => x.prep === o.prep).map(x => x.kasus)).size === 1;
}
function toggleRektionMitFest() { rektionState.mitFest = !rektionState.mitFest; saveToolSettings(); restartRektion(); }
function rkPasst(x) {
  const st = rektionState;
  if (st.nurAnders && !rkAnders(x)) return false;
  if (!st.mitFest && rkPraepFest(x.r)) return false;
  return st.kasus === 'all' || rkKasusListe().includes(x.r);
}
function rektionPool(mode) { const alle = rektionItems(mode), p = alle.filter(t => rkPasst(t.verb)); return p.length ? p : alle; }
// „Form bilden“ ab und zu mit Pronomen (14.11.): bei Personen statt мама/брат ein Personalpronomen –
// ohne Präposition ему/ей, mit Präposition die н-Form (о нём, на неё) und обо мне / ко мне / надо мной.
// Zählt zur selben Einheit wie die Substantive des Verbs.
const RK_PERSON = ['мама', 'брат', 'сестра', 'отец', 'врач', 'студент', 'друг', 'сосед', 'дочь'];
const RK_PRON = ['я', 'ты', 'он', 'она', 'мы', 'вы', 'они'], RK_PRON_OHNE = ['становиться', 'работать:кем', 'скучать'], RK_PRON_ANTEIL = 0.3;
function rkPronTask(t, pron) {
  const o = rkOpt(t.verb.r), p = pron || RK_PRON[Math.floor(Math.random() * RK_PRON.length)];
  const form = pfForm(pronounDeclensionData[p].forms[o.kasus], !!o.prep), obj = (o.prep ? pfPrep(o.prep, form) + ' ' : '') + form;
  return { id: 'f:' + rkVerbId(t.verb) + ':~' + p, verb: t.verb, noun: p, pron: true, answer: t.verb.v + ' ' + obj, obj };
}
function rkPronMoeglich(t) { return !!t.noun && !t.pron && !t.satz && RK_PERSON.includes(t.noun) && !RK_PRON_OHNE.includes(rkVerbId(t.verb)); }
// Verwechslungspaare (14.11.): nach einem Fehler kommt das Gegenstück gleich als nächste Aufgabe derselben Runde
const RK_PAARE = [['играть:в', 'играть:на'], ['отвечать:кому', 'отвечать:на'], ['благодарить', 'помогать'], ['поздравлять', 'желать'], ['звонить', 'звать'],
  ['радоваться', 'смеяться'], ['удивляться', 'жаловаться'], ['надеяться', 'жениться'], ['думать', 'мечтать'], ['заниматься', 'интересоваться'],
  ['просить', 'спрашивать'], ['зависеть', 'отказываться'], ['готовиться', 'привыкать'], ['участвовать', 'играть:в'], ['болеть за', 'бороться за'],
  ['верить', 'верить:в'], ['знакомиться', 'встречаться'], ['доверять', 'сомневаться'], ['слушать', 'разговаривать'], ['прощаться', 'извиняться'], ['скучать', 'ждать']];
function rkPartner(id) { for (const [a, b] of RK_PAARE) { if (a === id) return b; if (b === id) return a; } return null; }
function rkGegenstueck(t) {
  const st = rektionState, pid = rkPartner(rkVerbId(t.verb)); if (!pid || t.paar) return;
  const istP = q => rkVerbId(q.verb) === pid;
  // 28.11.: Gegenstück nur, wenn es zum gewählten Fall passt (Filter Fall / nur ≠ Deutsch); gilt der Filter mangels Treffer nicht, dann immer
  const pv = RK_VERBS.find(x => rkVerbId(x) === pid);
  if (pv && !rkPasst(pv) && RK_VERBS.some(rkPasst)) return;
  if (st.queue.slice(0, st.index).some(istP)) return;   // in dieser Runde schon dran gewesen
  const i = st.queue.findIndex((q, j) => j > st.index && istP(q));
  let neu;
  if (i >= 0) neu = st.queue.splice(i, 1)[0];
  else { const pool = rektionItems(st.mode).filter(istP); if (!pool.length) return; neu = Object.assign({}, pool[Math.floor(Math.random() * pool.length)]); }
  neu.paar = t.verb.v;
  st.queue.splice(st.index + 1, 0, neu);
}
function setRektionMode(m) {
  rektionState.mode = m;
  ['choose', 'form', 'satz'].forEach(x => {
    const b = document.getElementById('rektion-mode-' + x);
    if (b) b.classList.toggle('active', x === m);
  });
  if (m === 'list') m = rektionState.mode = 'choose';   // Liste ist seit 9.11. ein eigenes Fenster
  document.getElementById('rektion-opts').style.display = m === 'choose' ? '' : 'none';
  document.getElementById('rektion-input-row').style.display = m !== 'choose' ? '' : 'none';
  document.getElementById('rektion-check-btn').style.display = m !== 'choose' ? '' : 'none';
  saveToolSettings();
  restartRektion();
}
function openRektion() {
  rektionState.done = 0;
  rektionState.correct = 0;
  setRektionMode(rektionState.mode);
  showGrammarPanel('rektion');
}
// Runde (8.11.): Rundengröße Aufgaben – fällige, zuletzt falsche und neue zuerst; am Ende Fehlerliste
function restartRektion() {
  const st = rektionState, pool = rektionPool(st.mode);
  const srs = loadGrammarSrs().rektion || {}, life = loadLifetime().g.rektion || {}, now = Date.now();
  const gruppe = t => { const e = life[t.id], x = srs[t.id];
    if (e && e.d && e.d < LIFE_RUNS_MAX && lifeNextDue(e) <= now) return 0; if (x && !srsDone(x)) return 1; if (!x) return 2; return 3; };
  const g = [[], [], [], []];
  shuffleInPlace(pool.slice()).forEach(t => g[gruppe(t)].push(t));
  g[3].sort((a, b) => ((srs[a.id] || {}).lastSeen || 0) - ((srs[b.id] || {}).lastSeen || 0));
  const [quelle, grenze] = gtRundeQuelle(g);
  let runde = shuffleInPlace(quelle.slice(0, grenze));
  if (st.mode === 'form' && st.pron) runde = runde.map(t => rkPronMoeglich(t) && Math.random() < RK_PRON_ANTEIL ? rkPronTask(t) : t);
  startRektionRound(runde);
}
function startRektionRound(queue) {
  const st = rektionState;
  queue.forEach(t => { delete t.paar; });
  st.queue = queue; st.index = 0; st.rCorrect = 0; st.fehler = []; st.bewertet = -1;
  renderRektionTask();
}
function repeatRektionErrors() { if (rektionState.fehler.length) startRektionRound(shuffleInPlace(rektionState.fehler.slice())); }
function rektionNoteResult(t, ok, uebersprungen) {
  const st = rektionState;
  if (st.bewertet === st.index) return;
  st.bewertet = st.index;
  if (ok !== true) { st.fehler.push(t); if (!uebersprungen) rkGegenstueck(t); }
}
function rektionAdvance() {
  const st = rektionState;
  if (st.current && !st.answered && st.index < st.queue.length) rektionNoteResult(st.current, null, true);   // übersprungen
  st.index++;
  renderRektionTask();
}
function rektionScoreText() {
  const st = rektionState;
  return st.index < st.queue.length ? (st.index + 1) + ' / ' + st.queue.length + ' · ' + st.rCorrect + ' richtig' : '';
}
function renderRektionTask(behalteArt) {
  const st = rektionState;
  if (!behalteArt) st.art = null;
  st.answered = false; st.lastCorrect = false; st.lastInput = '';
  gtChoiceReset(RK_CHOICE);
  const q = document.getElementById('rektion-q'), t = st.queue[st.index];
  st.current = t || null;
  gtSetDone('rektion-practice-view', !t);
  document.getElementById('rektion-result').textContent = '';
  rkKasusTafel(null);
  if (!t) {
    q.innerHTML = gtRoundEndHtml(st.rCorrect, st.queue.length, st.fehler.map(f => ({ satz: f.satz
      ? '<span lang="ru">' + htmlEsc(f.satz.ru).replace('___', '<b>' + htmlEsc(f.obj) + '</b>') + '</span>' : f.noun
      ? '<span lang="ru">' + htmlEsc(f.verb.v) + ' <b>' + htmlEsc(f.obj) + '</b></span>'
      : '<span lang="ru">' + htmlEsc(f.verb.v) + '</span> + <b>' + htmlEsc(rkOpt(f.verb.r).label) + '</b>' + (rektionExample(f.verb) ? ' · <span lang="ru">' + htmlEsc(rektionExample(f.verb)) + '</span>' : '') })),
      'rektion', 'repeatRektionErrors()', 'restartRektion()', gtFehlerGruppen(st.fehler, f => rkOpt(f.verb.r).label));
    document.getElementById('rektion-opts').innerHTML = '';
    document.getElementById('rektion-score').textContent = '';
    return;
  }
  const x = t.verb;
  const paar = t.paar ? '<span class="rk-paar">Gegenstück zu <span lang="ru">' + t.paar + '</span></span>' : '';
  if (st.mode === 'choose') {
    q.innerHTML = paar + '<span class="case-prep" lang="ru">' + x.v + '</span><span>' + rkDeFrage(x) + '</span>'
      + '<span class="case-hint">Welcher Fall folgt?</span>';
    // reine Fälle oben, Präposition + Fall darunter (8.11.); Tasten 1–9, 0
    const taste = i => i < 9 ? String(i + 1) : i === 9 ? '0' : '';
    const knopf = (o, i) => '<button class="case-opt" type="button" data-k="' + o.k + '"' + (taste(i) ? ' aria-keyshortcuts="' + taste(i) + '"' : '') + ' onclick="answerRektion(\'' + o.k + '\')">' + o.label
      + (taste(i) ? '<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">' + taste(i) + '</kbd>' : '') + '</button>';
    // zwei Schritte (13.11.): erst die Art (reiner Fall oder Präposition + Fall), dann nur die passenden Knöpfe
    const faelle = RK_OPTIONS.filter(o => !o.prep), praep = RK_OPTIONS.filter(o => o.prep);
    const art = (g, name, taste) => '<button class="case-opt rk-art" type="button" aria-keyshortcuts="' + taste + '" onclick="rkArt(\'' + g + '\')">' + name + '<kbd aria-hidden="true" class="gt-kbd motion-opt-kbd">' + taste + '</kbd></button>';
    document.getElementById('rektion-opts').innerHTML = !st.art
      ? '<div class="rk-group"><span class="rk-group-label">Was folgt auf das Verb?</span><div class="rk-group-opts rk-2">' + art('fall', 'reiner Fall', '1') + art('praep', 'Präposition + Fall', '2') + '</div></div>'
      : st.art === 'fall'
        ? '<div class="rk-group"><span class="rk-group-label">Fall</span><div class="rk-group-opts rk-4">' + faelle.map((o, i) => knopf(o, i)).join('') + '</div></div>'
        : '<div class="rk-group"><span class="rk-group-label">Präposition + Fall</span><div class="rk-group-opts">' + praep.map((o, i) => knopf(o, i)).join('') + '</div></div>';
  } else if (t.satz) {
    // Im Satz (14.11.): Satz mit Lücke, Grundform in Klammern; getippt wird die Ergänzung
    const o = rkOpt(x.r);
    q.innerHTML = paar + '<span class="case-prep rk-pair rk-satz" lang="ru">' + htmlEsc(t.satz.ru).replace('___', '<span class="rk-luecke">___</span> <span class="rk-cue">(' + htmlEsc(t.noun) + ')</span>') + '</span><span>' + htmlEsc(t.satz.de) + '</span>'
      + '<span class="case-hint" id="rektion-hint">verlangt: ' + (o.prep ? o.prep + ' + ' : '') + RK_KASUS_NAME[o.kasus] + '</span>';
    const input = document.getElementById('rektion-input');
    input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input);
    input.placeholder = 'Ergänzung für die Lücke' + (o.prep ? ' (mit Präposition)' : '');
  } else {
    // Verb steht da, gesucht ist nur die Ergänzung (8.11.); die ganze Wortgruppe zählt auch
    const o = rkOpt(x.r);
    const nde = ((t.pron ? pronounDeclensionData : nounDeclensionData)[t.noun] || {}).de || '';
    q.innerHTML = paar + '<span class="case-prep rk-pair" lang="ru">' + x.v + ' + ' + t.noun + '</span><span>' + rkDeFrage(x) + ' · ' + nde + '</span>'
      + '<span class="case-hint"><span lang="ru">' + x.v + '</span> ___ – passende Form' + (t.pron ? ' des Pronomens' : ' (Singular)') + '</span>'
      + '<span class="case-hint" id="rektion-hint">verlangt: ' + (o.prep ? o.prep + ' + ' : '') + RK_KASUS_NAME[o.kasus] + '</span>';
    const input = document.getElementById('rektion-input');
    input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input);
    input.placeholder = (o.prep ? 'Präposition + ' : '') + 'Form nach ' + x.v;
  }
  applyRektionHint();
  document.getElementById('rektion-score').textContent = rektionScoreText();
}
// Fall wählen: Klick auf eine Option
const RK_CHOICE = {
  panel: 'overlay-rektion', opts: 'rektion-opts', result: 'rektion-result',
  active: () => rektionState.mode === 'choose',
  item: () => rektionState.current, right: t => t.verb.r, srs: t => ['rektion', t.id],
  text: (t, ok) => (ok ? 'Richtig' : ok === false ? 'Falsch' : '') + rektionExplain(t.verb, true),
  onAnswer: (t, ok) => {
    const st = rektionState;
    st.done++; if (ok) { st.correct++; st.rCorrect++; }
    st.answered = true; st.lastCorrect = ok;
    rektionNoteResult(t, ok);
    document.getElementById('rektion-score').textContent = rektionScoreText();
  },
  advance: () => rektionAdvance(),
  fehler: t => rektionNoteResult(t, null, !RK_CHOICE.answered),   // unbeantwortet weiter = übersprungen (kein Gegenstück)
  unfehler: t => gtDropFehler(rektionState.fehler, t),
};
GT_CHOICES.push(RK_CHOICE);
function answerRektion(k) { if (rektionState.mode === 'choose') gtChoose(RK_CHOICE, k); }
// Schritt 1: Art wählen. Stimmt sie, folgen nur die passenden Knöpfe; stimmt sie nicht, ist die Aufgabe falsch
// und die richtige Gruppe wird mit der Lösung gezeigt.
function rkArt(g) {
  const st = rektionState, t = st.current; if (!t || st.mode !== 'choose' || RK_CHOICE.answered) return;
  const richtig = rkOpt(t.verb.r).prep ? 'praep' : 'fall';
  st.art = richtig; renderRektionTask(true);
  if (g !== richtig) gtChoose(RK_CHOICE, '–');
  else { const b = document.querySelector('#rektion-opts .case-opt'); if (b && document.activeElement && document.activeElement.classList.contains('rk-art')) b.focus(); }
}
// Form bilden: Eingabe prüfen (zweites Prüfen ohne Änderung = weiter)
// „Form bilden“ läuft über den Aufgabenmotor, „Fall wählen“ über die Knöpfe
const REKTION_DRILL = {
  p: 'rektion', st: rektionState, task: () => rektionState.current,
  srs: () => 'rektion', id: t => t.id, restart: () => rektionAdvance(),
  answers: t => [t.obj, t.answer], ohneAuch: true,   // ganze Wortgruppe zählt auch, wird aber nicht als Alternative genannt
  extra: t => rektionExplain(t.verb, false, t.satz ? t.answer : ''),
  after: (t, ok) => { rektionNoteResult(t, ok); if (ok !== true) rkKasusTafel(t); },
  score: () => rektionScoreText(),
  rated: (t, ok) => { if (ok) { gtDropFehler(rektionState.fehler, t); rektionState.rCorrect++; document.getElementById('rektion-score').textContent = rektionScoreText(); } },
};
// 28.11.: Lösung gezeigt oder falsch – gesuchter Fall groß über dem Eingabefeld (Dativ · кому? чему?)
function rkKasusTafel(t) {
  const el = document.getElementById('rektion-kasus-tafel'); if (!el) return;
  if (!t) { el.hidden = true; el.innerHTML = ''; return; }
  const o = rkOpt(t.verb.r);
  el.innerHTML = '<span class="rk-kt-label">gesucht</span><b>' + (o.prep ? '<span lang="ru">' + o.prep + '</span> + ' : '') + RK_KASUS_NAME[o.kasus] + '</b>'
    + '<span class="rk-kt-frage" lang="ru">' + RKL_FRAGE[o.k] + '</span>';
  el.hidden = false;
}
function checkRektion() {
  if (rektionState.mode === 'choose') { if (RK_CHOICE.answered) gtChoiceNext(RK_CHOICE); return; }
  const st = rektionState, vorher = st.answered;
  gtCheck(REKTION_DRILL);
  if (!vorher && st.answered && st.lastCorrect) { st.rCorrect++; document.getElementById('rektion-score').textContent = rektionScoreText(); }
}
function revealRektion() {
  if (rektionState.mode !== 'choose') gtReveal(REKTION_DRILL);
  else {
    // im ersten Schritt (Art wählen) erst die richtige Gruppe zeigen, dann die Lösung markieren
    const st = rektionState; if (st.current && !st.art && !RK_CHOICE.answered) { st.art = rkOpt(st.current.verb.r).prep ? 'praep' : 'fall'; renderRektionTask(true); }
    gtChoiceReveal(RK_CHOICE); rektionState.answered = true;
  }
}
function nextRektion() { if (rektionState.mode === 'choose') gtChoiceNext(RK_CHOICE); else gtNext(REKTION_DRILL); }
function speakRektion() {
  const st = rektionState, t = st.current;
  if (!t) return;
  // Form bilden: die Wortgruppe; Fall wählen: nach der Antwort ein Beispiel
  if (st.mode !== 'choose') speak(st.answered ? t.answer : t.verb.v);
  else speak(RK_CHOICE.answered && rektionExample(t.verb) || t.verb.v);
}
// Fall wählen: Tasten 1–9, 0 (vor der Antwort; „Lösung zeigen“ dort nur per Knopf)
// Geschlecht: Tasten 1–4 (m, f, n, Pl.)
function keyGenderChoice(e) {
  if (!/^[1-4]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open') || GENDER_CHOICE.answered) return false;
  const p = document.getElementById('overlay-gender');
  if (!p || !p.getClientRects().length || p.classList.contains('gt-done')) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  const btn = document.querySelector('#gender-opts .case-opt[aria-keyshortcuts="' + e.key + '"]');
  if (!btn) return false;
  e.preventDefault(); answerGender(btn.dataset.k);
  return true;
}
// Fall wählen im Kasus-Drill: Tasten 1–5
function keyCaseChoice(e) {
  if (!/^[1-5]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open') || caseState.mode !== 'abstract' || CASE_CHOICE.answered) return false;
  const p = document.getElementById('overlay-casedrill');
  if (!p || !p.getClientRects().length || p.classList.contains('gt-done')) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  const btn = document.querySelector('#case-options .case-opt[aria-keyshortcuts="' + e.key + '"]');
  if (!btn) return false;
  e.preventDefault(); answerCaseDrill(btn.dataset.k);
  return true;
}
function keyRektionChoice(e) {
  if (!/^[0-9]$/.test(e.key) || e.ctrlKey || e.metaKey || e.altKey) return false;
  if (appView !== 'grammar' || document.querySelector('.overlay.open') || rektionState.mode !== 'choose' || RK_CHOICE.answered) return false;
  const view = document.getElementById('rektion-practice-view');
  if (!view || !view.getClientRects().length || view.classList.contains('gt-done') || !rektionState.current) return false;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  if (tag === 'input' || tag === 'textarea' || tag === 'select') return false;
  const btn = document.querySelector('#rektion-opts .case-opt[aria-keyshortcuts="' + e.key + '"]');
  if (!btn) return false;
  e.preventDefault(); if (btn.classList.contains('rk-art')) btn.click(); else answerRektion(btn.dataset.k);
  return true;
}

// ── Zahl + Substantiv ───────────────────────────────────────────
// Der Klassiker: welche Substantivform steht nach welcher Zahl? Die Formen
// kommen aus nounDeclensionData — es wird nichts generiert. Regel: Endziffer 1
// → Nom. Sg., Endziffer 2–4 → Gen. Sg., sonst Gen. Pl.; 11–14 immer Gen. Pl.
function numNounRequiredForm(n) {
  const teens = n % 100;
  if (teens >= 11 && teens <= 14) return ['pl', 'Gen.', 'Genitiv Plural (11–14 immer!)'];
  const last = n % 10;
  if (last === 1) return ['sg', 'Nom.', 'Nominativ Singular (Endziffer 1)'];
  if (last >= 2 && last <= 4) return ['sg', 'Gen.', 'Genitiv Singular (Endziffer 2–4)'];
  return ['pl', 'Gen.', 'Genitiv Plural (Endziffer 0, 5–9)'];
}

// Zustand: Zahl + Substantiv
const numNounState = {
  current: null,
  done: 0,
  correct: 0,
  answered: false,
  hintVisible: true,     // Regel vor dem Antworten zeigen (12.11.)
  range: '20',           // 20 | 100 | gross
  faelle: 'all',         // all oder „r1,r24“ (r1 · r24 · r5 · r11)
  schreiben: false,      // Zahl ausschreiben: ganze Wendung in Worten (A2)
  fall: false,           // Mit Fall (B1, 15.11.): Zahlwort und Substantiv in Gen./Dat./Instr./Präp.
  regOnly: false,        // ohne Sonderfälle und Zählformen
  queue: [],
};
// Regelfälle: Kennung, kurzer Name (Knopf, Punkte, Rundenende), Abzeichen
const NN_RULES = [
  ['r1', '1', 'Endziffer 1 → Nom. Sg.'], ['r24', '2–4', 'Endziffer 2–4 → Gen. Sg.'],
  ['r5', '5–0', 'Endziffer 0, 5–9 → Gen. Pl.'], ['r11', '11–14', '11–14 → Gen. Pl.'],
];
function nnRule(n) { const t = n % 100, l = n % 10; return t >= 11 && t <= 14 ? 'r11' : l === 1 ? 'r1' : l >= 2 && l <= 4 ? 'r24' : 'r5'; }
// Lernstand-Kennung wie bisher: Wort + Regeltext (bisheriger Lernstand bleibt gültig)
const NN_WHY = { r1: 'Nominativ Singular (Endziffer 1)', r24: 'Genitiv Singular (Endziffer 2–4)', r5: 'Genitiv Plural (Endziffer 0, 5–9)', r11: 'Genitiv Plural (11–14 immer!)' };
function nnFaelle() { return numNounState.faelle === 'all' ? NN_RULES.map(r => r[0]) : numNounState.faelle.split(',').filter(r => NN_WHY[r]); }
const nnFaelleOk = v => v === 'all' || (typeof v === 'string' && v.split(',').every(r => NN_WHY[r]));
// Zahlen je Bereich; „Zahl ausschreiben“ nur mit Zahlwörtern aus dem Wortschatz (1–24, 30–34, 100)
const NN_GROSS = [101, 102, 105, 111, 112, 114, 121, 122, 125, 200, 201, 211, 213, 222, 300, 301, 500, 512, 1000, 1001, 1002, 1011, 1021, 1024, 1100];
function nnZahlen() {
  const bis = n => Array.from({ length: n }, (_, i) => i + 1);
  if (numNounState.schreiben) return numNounState.range === '20' ? bis(20) : bis(24).concat([30, 31, 32, 33, 34, 100]);
  return numNounState.range === 'gross' ? NN_GROSS : numNounState.range === '100' ? bis(100) : [0].concat(bis(20));
}
function nnZahlwort(n, noun) { return n === 100 ? 'сто' : numWordRu(n, nounGender(noun, nounDeclensionData[noun])); }

function toggleNumNounInfo() {
  const panel = document.getElementById('numnoun-info-panel');
  panel.style.display = panel.style.display === 'none' ? 'block' : 'none';
}

function openNumNoun() {
  // Weitere Einstellungen beim Öffnen zugeklappt (3.12.)
  const weitere = document.getElementById('nn-weitere'); if (weitere) weitere.open = false;
  numNounState.done = 0;
  numNounState.correct = 0;
  nnMarkButtons();
  restartNumNoun();
  showGrammarPanel('numnoun');
}
function nnMarkButtons() {
  const st = numNounState, liste = nnFaelle();
  document.querySelectorAll('#nn-range-switcher [data-v]').forEach(b => { b.classList.toggle('active', b.dataset.v === st.range); b.disabled = st.schreiben && b.dataset.v === 'gross'; });
  document.querySelectorAll('#nn-rule-switcher [data-v]').forEach(b => {
    const an = b.dataset.v === 'all' ? st.faelle === 'all' : st.faelle !== 'all' && liste.includes(b.dataset.v);
    b.classList.toggle('active', an); b.setAttribute('aria-pressed', an ? 'true' : 'false');
  });
  setGtToggle(document.getElementById('nn-hint-toggle'), st.hintVisible);
  setGtToggle(document.getElementById('nn-write-toggle'), st.schreiben);
  setGtToggle(document.getElementById('nn-fall-toggle'), st.fall);
  // „Mit Fall“ hat eigene Zahlen: Zahlbereich, Regelfälle und Ausschreiben gelten dann nicht
  document.querySelectorAll('#nn-range-switcher [data-v], #nn-rule-switcher [data-v], #nn-write-toggle').forEach(b => { if (st.fall) b.disabled = true; else if (!(st.schreiben && b.dataset.v === 'gross')) b.disabled = false; });
  setGtToggle(document.getElementById('nn-reg-toggle'), st.regOnly);
}
function nnNeu() { numNounState.queue = []; nnMarkButtons(); saveToolSettings(); restartNumNoun(); updateGtSettingsSummary(); }
function setNumNounRange(v) { numNounState.range = v; nnNeu(); }
function setNumNounRule(v) {
  const st = numNounState;
  if (v === 'all') st.faelle = 'all';
  else {
    const set = st.faelle === 'all' ? [] : nnFaelle(), neu = set.includes(v) ? set.filter(r => r !== v) : set.concat(v);
    const geordnet = NN_RULES.map(r => r[0]).filter(r => neu.includes(r));
    st.faelle = !geordnet.length || geordnet.length === NN_RULES.length ? 'all' : geordnet.join(',');
  }
  nnNeu();
}
function toggleNumNounHint() { numNounState.hintVisible = !numNounState.hintVisible; nnMarkButtons(); saveToolSettings(); const c = document.getElementById('numnoun-rule'); if (c) c.style.display = numNounState.hintVisible ? '' : 'none'; updateGtSettingsSummary(); }
function toggleNumNounWrite() { numNounState.schreiben = !numNounState.schreiben; if (numNounState.schreiben && numNounState.range === 'gross') numNounState.range = '100'; nnNeu(); }
function toggleNumNounReg() { numNounState.regOnly = !numNounState.regOnly; nnNeu(); }
function toggleNumNounFall() { numNounState.fall = !numNounState.fall; nnNeu(); }
// ── Mit Fall (B1, bestätigt 15.11.): Zahlwort dekliniert, Substantiv im Plural desselben Falls ──
const NN_FALL_KASUS = [['Gen.', 'без', 'Genitiv'], ['Dat.', 'к', 'Dativ'], ['Instr.', 'с', 'Instrumental'], ['Präp.', 'о', 'Präpositiv']];
const NN_FALL_ZAHLEN = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 15, 20, 30, 40, 100, 'оба'];
const NN_FALL_FEST = { 2: ['двух', 'двум', 'двумя', 'двух'], 3: ['трёх', 'трём', 'тремя', 'трёх'], 4: ['четырёх', 'четырём', 'четырьмя', 'четырёх'],
  40: ['сорока', 'сорока', 'сорока', 'сорока'], 100: ['ста', 'ста', 'ста', 'ста'] };
const NN_OBA = { m: ['обоих', 'обоим', 'обоими', 'обоих'], f: ['обеих', 'обеим', 'обеими', 'обеих'] };
function nnZahlFall(n, kasus, g) {
  const i = NN_FALL_KASUS.findIndex(k => k[0] === kasus);
  if (n === 'оба') return NN_OBA[g === 'f' ? 'f' : 'm'][i];
  if (NN_FALL_FEST[n]) return NN_FALL_FEST[n][i];
  const w = numWordRu(n);                                     // пять … двадцать, тридцать
  if (kasus === 'Instr.') return w + 'ю';                     // пятью, восемью, двадцатью
  return w === 'восемь' ? 'восьми' : w.replace(/ь$/, 'и');    // пяти, семи, восьми, двадцати
}
function nnFallPraep(kasus, zahlwort) {
  const p = NN_FALL_KASUS.find(k => k[0] === kasus)[1];
  if (p === 'о' && /^[аеиоуэ]/.test(zahlwort)) return 'об';  // об обоих
  if (p === 'с' && zahlwort === 'ста') return 'со';            // со ста
  return p;
}
function nnFallTask(noun, kasus, n) {
  const nd = nounDeclensionData[noun], g = nounGender(noun, nd), zahl = nnZahlFall(n, kasus, g);
  const form = kasus === 'Gen.' && nd.countGenPl ? nd.countGenPl : nd.pl[kasus];
  const k = NN_FALL_KASUS.find(x => x[0] === kasus);
  return { fall: true, n, noun, kasus, praep: nnFallPraep(kasus, zahl), zahl, form, answer: zahl + ' ' + form, why: k[2] + ' Plural', rule: 'fall', de: nd.de };
}
function nnFallRunde() {
  const pool = [];
  numNounNouns().forEach(n => { if (numNounState.regOnly && isIrregularNoun(n)) return; NN_FALL_KASUS.forEach(k => pool.push([n, k[0]])); });
  return gtLernstandRunde(pool, 'numnoun:fall', x => x[0] + ':fall:' + x[1], x => x[0]);
}

// Zahl + Substantiv braucht Singular und Plural (ohne любовь, деньги)
function numNounNouns() { return Object.keys(nounDeclensionData).filter(n => nounHas(n, 'sg') && nounHas(n, 'pl')); }
// Runde nach Lernstand: Paare [Wort, Regelfall]; die Zahl wird passend zum Regelfall gezogen
function nnRunde() {
  const regeln = nnFaelle(), zahlen = nnZahlen();
  const moeglich = regeln.filter(r => zahlen.some(n => nnRule(n) === r));
  const pool = [];
  numNounNouns().forEach(n => {
    if (numNounState.regOnly && (isIrregularNoun(n) || nounDeclensionData[n].countGenPl)) return;
    moeglich.forEach(r => pool.push([n, r]));
  });
  return gtLernstandRunde(pool, 'numnoun', x => x[0] + ':' + NN_WHY[x[1]], x => x[0]);
}
function nnTask(noun, n) {
  const [num, kasus, why] = numNounRequiredForm(n);
  // Zählform: пять человек (nicht людей)
  const nd = nounDeclensionData[noun], zaehl = num === 'pl' && kasus === 'Gen.' && nd.countGenPl;
  const form = zaehl ? nd.countGenPl : nd[num][kasus];
  const wort = numNounState.schreiben ? nnZahlwort(n, noun) : '';
  return { n, noun, form, answer: wort ? wort + ' ' + form : form, why, rule: nnRule(n), zaehl: !!zaehl, schreiben: !!wort, de: nd.de };
}
function restartNumNoun() {
  const st = numNounState;
  const z = gtRundeZwang('numnoun');
  let task = z;
  if (!task && st.fall) {
    if (!st.queue.length || !Array.isArray(st.queue[0]) || !/\.$/.test(st.queue[0][1])) st.queue = nnFallRunde();
    const x = st.queue.shift() || [numNounNouns()[0], 'Gen.'];
    task = nnFallTask(x[0], x[1], NN_FALL_ZAHLEN[Math.floor(Math.random() * NN_FALL_ZAHLEN.length)]);
  }
  if (!task) {
    if (!st.queue.length || /\.$/.test(String((st.queue[0] || [])[1]))) st.queue = nnRunde();
    const x = st.queue.shift(), zahlen = nnZahlen();
    if (x) {
      const passend = zahlen.filter(n => nnRule(n) === x[1]);
      task = nnTask(x[0], passend[Math.floor(Math.random() * passend.length)]);
    } else {
      const nouns = numNounNouns();
      task = nnTask(nouns[Math.floor(Math.random() * nouns.length)], zahlen[Math.floor(Math.random() * zahlen.length)]);
    }
  }
  st.current = task;
  st.answered = false;
  st.lastInput = '';
  const input = document.getElementById('numnoun-input');
  input.value = '';
  input.className = 'conj-input';
  input.disabled = false;
  input.placeholder = task.fall ? 'Zahl und Substantiv in Worten…' : task.schreiben ? 'Zahl und Substantiv in Worten…' : 'Form nach ' + task.n + ' eingeben…';
  clearPartialFeedback(input);
  const regel = task.fall ? [0, 0, task.why + ' · ' + (task.n === 'оба' ? 'оба/обе' : 'Zahl') + ' mitbeugen'] : NN_RULES.find(r => r[0] === task.rule);
  document.getElementById('numnoun-q').innerHTML =
    '<span class="case-prep" lang="ru">' + task.noun + '</span>' + task.de +
    '<span class="cf-form-chip" id="numnoun-rule"' + (st.hintVisible || task.fall ? '' : ' style="display:none"') + '>' + regel[2] + '</span>' +
    '<span class="conj-dots cf-dots" id="numnoun-dots"></span>';
  document.getElementById('numnoun-pre').textContent = task.fall ? task.praep + ' ' + (task.n === 'оба' ? 'оба/обе' : task.n) + ' →' : task.n + (task.schreiben ? ' →' : '');
  nnDots(task);
  gtZaehltMarke('overlay-numnoun', NUMNOUN_DRILL.srs(task), NUMNOUN_DRILL.id(task));
  document.getElementById('numnoun-result').textContent = '';
  document.getElementById('numnoun-score').textContent =
    st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige('numnoun');
}
// Punkte je Wort: ein Punkt je Regelfall, der aktuelle markiert
function nnDots(t) {
  const el = document.getElementById('numnoun-dots'); if (!el || !t) return;
  if (t.fall) { el.innerHTML = ''; el.removeAttribute('role'); el.removeAttribute('aria-label'); el.title = ''; return; }
  // ohne Regelfall „1“: der zählt nicht (Antwort = das Wort selbst)
  const regeln = NN_RULES.filter(r => r[0] !== 'r1'), m = loadGrammarSrs().numnoun || {}, fertig = regeln.filter(r => srsDone(m[t.noun + ':' + NN_WHY[r[0]]]));
  el.innerHTML = regeln.map(r => '<span class="conj-dot' + (fertig.includes(r) ? ' fertig' : '') + (r[0] === t.rule ? ' jetzt' : '') + '"></span>').join('');
  el.setAttribute('role', 'img'); el.setAttribute('aria-label', fertig.length + ' von ' + regeln.length + ' Regelfällen sicher');
  el.title = regeln.map(r => r[1] + (fertig.includes(r) ? ' ✓' : ' –')).join(' · ');
}
// nach dem Prüfen: Regel, alle drei Formen (1 · 2 · 5) und der Weg zur Tabelle
function nnNachher(t) {
  if (t.fall) return ' <span style="opacity:0.75">(' + t.why + ')</span><span class="cf-nachher"><span class="cf-fall" lang="ru">' + htmlEsc(t.praep + ' ' + t.answer) + '</span>'
    + '<span class="cf-fall"><b>Zahl:</b> <span lang="ru">' + (t.n === 'оба' ? 'оба/обе' : numWordRu(t.n)) + ' → ' + htmlEsc(t.zahl) + '</span> · <b>Substantiv:</b> <span lang="ru">' + htmlEsc(t.form) + '</span></span>'
    + '<button class="tool-btn" onclick="cfZurTabelle(\'' + t.noun + '\')" type="button"><i class="ti ti-table"></i> In Deklination öffnen</button></span>';
  const d = nounDeclensionData[t.noun], fuenf = d.countGenPl || d.pl['Gen.'];
  const formen = [[1, d.sg['Nom.'], 'r1'], [2, d.sg['Gen.'], 'r24'], [5, fuenf, 'r5']];
  const jetzt = t.rule === 'r11' ? 'r5' : t.rule;
  return ' <span style="opacity:0.75">(' + t.why + ')</span>'
    + '<span class="cf-nachher"><span class="cf-fall">' + formen.map(([n, f, r]) => '<span lang="ru"' + (r === jetzt ? ' class="cf-jetzt"' : '') + '>' + n + ' ' + f + '</span>').join(' · ') + '</span>'
    + (t.zaehl || d.countGenPl ? '<span class="cf-fall"><b>Zählform:</b> <span lang="ru">пять ' + d.countGenPl + '</span> (nicht ' + d.pl['Gen.'] + ')</span>' : '')
    + '<button class="tool-btn" onclick="cfZurTabelle(\'' + t.noun + '\')" type="button"><i class="ti ti-table"></i> In Deklination öffnen</button></span>';
}

// Lernstand je Substantiv und Regelfall (Endziffer 1 / 2–4 / sonst / 11–14)
const NUMNOUN_DRILL = {
  p: 'numnoun', st: numNounState, task: () => numNounState.current,
  srs: t => t && t.fall ? 'numnoun:fall' : 'numnoun', id: t => t.fall ? t.noun + ':fall:' + t.kasus : t.noun + ':' + t.why,
  restart: () => restartNumNoun(), zufall: true,
  runde: gtRundeRegistrieren('numnoun', { restart: () => restartNumNoun(), panel: 'overlay-numnoun', q: 'numnoun-q', score: 'numnoun-score',
    anzahl: () => { const st = numNounState; st.queue = st.fall ? nnFallRunde() : nnRunde(); return st.queue.length; },
    zeile: t => t.fall ? gtRundeZeile('<span lang="ru">' + t.praep + ' ' + t.n + ' + ' + htmlEsc(t.noun) + '</span>', t.praep + ' ' + t.answer) : gtRundeZeile('<span lang="ru">' + t.n + ' + ' + htmlEsc(t.noun) + '</span>', t.schreiben ? t.answer : t.n + ' ' + t.answer),
    gruppe: t => t.fall ? t.why : (NN_RULES.find(r => r[0] === t.rule) || ['', '?'])[1] }) && 'numnoun',
  extra: t => nnNachher(t),
  after: t => nnDots(t),
};
function checkNumNoun() { gtCheck(NUMNOUN_DRILL); }

function nextNumNoun() { gtNext(NUMNOUN_DRILL); }

function revealNumNoun() { gtReveal(NUMNOUN_DRILL); }


// ── Substantive · Datum und Uhrzeit (3.12.2026, A2, Inhalt bestätigt) ─────────
// Datum: Ordnungszahl im Neutrum + Monat im Genitiv (пятое мая), auf „Когда?“ beides im Genitiv (пятого мая);
// jeder Tag 1–31 einmal je Frage, die Monate reihum; keine Jahreszahlen.
// Uhrzeit: volle Stunden (три часа / в три часа), mit Minuten (два часа пять минут), halb (половина шестого /
// в половине шестого), Viertel nach (четверть шестого / в четверть шестого), Viertel vor (без четверти шесть).
const DU_TAGE = ['первое', 'второе', 'третье', 'четвёртое', 'пятое', 'шестое', 'седьмое', 'восьмое', 'девятое', 'десятое',
  'одиннадцатое', 'двенадцатое', 'тринадцатое', 'четырнадцатое', 'пятнадцатое', 'шестнадцатое', 'семнадцатое', 'восемнадцатое', 'девятнадцатое', 'двадцатое'];
const DU_MONATE = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const DU_MONATE_NOM = ['январь', 'февраль', 'март', 'апрель', 'май', 'июнь', 'июль', 'август', 'сентябрь', 'октябрь', 'ноябрь', 'декабрь'];
const DU_MONATE_DE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
const DU_STUNDEN = ['час', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать'];
// Minuten je Stunde (1–12): Wortform und Endung минута / минуты / минут
const DU_MINUTEN = [[5, 'пять'], [10, 'десять'], [20, 'двадцать'], [25, 'двадцать пять'], [1, 'одна'], [2, 'две'], [3, 'три'], [40, 'сорок'], [50, 'пятьдесят'], [21, 'двадцать одна'], [22, 'двадцать две'], [35, 'тридцать пять']];
const duState = { scope: 'all', hintVisible: true, current: null, done: 0, correct: 0, answered: false, lastCorrect: false, lastInput: '' };
const DU_SCOPES = ['datum', 'uhrzeit'];
const DU_SCOPE_NAME = { datum: 'Datum', uhrzeit: 'Uhrzeit' };
function duTag(d) { return d <= 20 ? DU_TAGE[d - 1] : d === 30 ? 'тридцатое' : (d < 30 ? 'двадцать ' : 'тридцать ') + DU_TAGE[d % 10 - 1]; }
function duGen(ord) { return ord.replace(/ье$/, 'ьего').replace(/ое$/, 'ого'); }
function duStunde(h) { return h === 1 ? 'час' : DU_STUNDEN[h - 1] + (h <= 4 ? ' часа' : ' часов'); }
function duMinute(m, w) { const r = m % 10, z = m % 100; return w + (r === 1 && z !== 11 ? ' минута' : r >= 2 && r <= 4 && (z < 12 || z > 14) ? ' минуты' : ' минут'); }
function duUhr(h, m) { return h + ':' + String(m).padStart(2, '0'); }
function duTasks() {
  const t = [], WIE = 'Сколько сейчас времени?', WANN = 'Во сколько?';
  for (let d = 1; d <= 31; d++) {
    const mo = (d - 1) % 12, de = d + '. ' + DU_MONATE_DE[mo], nom = duTag(d) + ' ' + DU_MONATE[mo];
    t.push({ typ: 'datum', art: 'nom', id: 'datum:nom:' + d, from: de, frage: 'Какое сегодня число?', answer: nom, de: 'Heute ist der ' + de + '.', rule: 'Ordnungszahl im Neutrum (wie число) + Monat im Genitiv', mo });
    t.push({ typ: 'datum', art: 'gen', id: 'datum:gen:' + d, from: de, frage: 'Когда?', answer: duGen(duTag(d)) + ' ' + DU_MONATE[mo], de: 'am ' + de, rule: 'Wann? – Ordnungszahl und Monat im Genitiv, ohne Präposition', mo });
  }
  for (let h = 1; h <= 12; h++) {
    const n = h % 12 + 1, naechste = duGen(DU_TAGE[n - 1]), [m, mw] = DU_MINUTEN[h - 1];
    const voll = { typ: 'uhrzeit', h, rule: '1 → час, 2–4 → часа, 5–12 → часов' };
    t.push({ ...voll, art: 'voll', id: 'zeit:voll:' + h, from: duUhr(h, 0), frage: WIE, answer: duStunde(h), de: h + ' Uhr' });
    t.push({ ...voll, art: 'voll-wann', id: 'zeit:voll-wann:' + h, from: duUhr(h, 0), frage: WANN, answer: 'в ' + duStunde(h), de: 'um ' + h + ' Uhr', rule: 'um … Uhr: в + Stunde (в час, в три часа, в пять часов)' });
    t.push({ typ: 'uhrzeit', h, art: 'min', id: 'zeit:min:' + h, from: duUhr(h, m), frage: WIE, answer: duStunde(h) + ' ' + duMinute(m, mw), de: h + ' Uhr ' + m,
      rule: 'Stunde + Minuten: 1/21 → одна минута, 2–4/22 → две минуты, sonst минут' });
    const halb = { typ: 'uhrzeit', h, n, rule: 'halb: половина + die angefangene Stunde als Ordnungszahl im Genitiv (5:30 – die sechste Stunde läuft)' };
    t.push({ ...halb, art: 'halb', id: 'zeit:halb:' + h, from: duUhr(h, 30), frage: WIE, answer: 'половина ' + naechste, alt: ['пол' + naechste], de: 'halb ' + n });
    t.push({ ...halb, art: 'halb-wann', id: 'zeit:halb-wann:' + h, from: duUhr(h, 30), frage: WANN, answer: 'в половине ' + naechste, de: 'um halb ' + n, rule: 'um halb: в половине + Ordnungszahl im Genitiv' });
    const viertel = { typ: 'uhrzeit', h, n, rule: 'Viertel nach: четверть + die angefangene Stunde als Ordnungszahl im Genitiv' };
    t.push({ ...viertel, art: 'nach', id: 'zeit:nach:' + h, from: duUhr(h, 15), frage: WIE, answer: 'четверть ' + naechste, de: 'Viertel nach ' + h });
    t.push({ ...viertel, art: 'nach-wann', id: 'zeit:nach-wann:' + h, from: duUhr(h, 15), frage: WANN, answer: 'в четверть ' + naechste, de: 'um Viertel nach ' + h, rule: 'um Viertel nach: в четверть + Ordnungszahl im Genitiv' });
    t.push({ typ: 'uhrzeit', h, n, art: 'vor', id: 'zeit:vor:' + h, from: duUhr(h, 45), frage: WIE, answer: 'без четверти ' + (n === 1 ? 'час' : DU_STUNDEN[n - 1]), de: 'Viertel vor ' + n,
      rule: 'Viertel vor: без четверти + die nächste volle Stunde als Grundzahl (auch auf Во сколько? ohne в)' });
  }
  t.forEach(x => { x.antworten = [x.answer, ...(x.alt || [])]; x.sejchas = x.frage === WIE; });
  return t;
}
function duTotal() { return duTasks().length; }
function duPool() { return duTasks().filter(t => duState.scope === 'all' || mfHat(duState.scope, t.typ)); }
function buildDuTask() { const pool = duPool(); return pool[Math.floor(Math.random() * pool.length)]; }
function duNorm(s) { return normalizeYo(String(s || '').toLowerCase()).replace(/[.,!?;:–—-]/g, ' ').replace(/\s+/g, ' ').trim(); }
// Tipps bei typischen Fehlern: falscher Fall beim Datum, Monat im Nominativ, в vergessen, часа/часов, falsche Stunde bei halb/Viertel
function duTipp(val, t) {
  const v = duNorm(val); if (!v) return '';
  const w = v.split(' ');
  if (t.typ === 'datum') {
    if (DU_MONATE_NOM.map(normalizeYo).some(m => w.includes(m))) return 'Der Monat steht im Genitiv: ' + DU_MONATE[t.mo] + '.';
    if (t.art === 'gen' && /(ое|ье)$/.test(w[0])) return 'Auf „Когда?“ steht auch die Ordnungszahl im Genitiv: ' + t.answer + '.';
    if (t.art === 'nom' && /(ого|его)$/.test(w[0])) return '„Какое число?“ – Ordnungszahl im Nominativ (Neutrum): ' + t.answer + '.';
    return '';
  }
  if (t.frage === 'Во сколько?' && t.art !== 'vor' && w[0] !== 'в') return 'Auf „Во сколько?“ steht в: ' + t.answer + '.';
  if (t.art === 'vor' && w[0] === 'в') return 'Bei без четверти steht kein в: ' + t.answer + '.';
  const cw = w.find(x => /^час(а|ов)?$/.test(x));
  if (/^(voll|min)/.test(t.art) && cw && cw !== duStunde(t.h).split(' ').pop()) return t.h === 1 ? 'Eine Stunde: einfach час.' : t.h <= 4 ? 'Nach 2, 3, 4 steht часа.' : 'Ab 5 steht часов.';
  if (/halb|nach/.test(t.art) && t.h <= 11 && w.includes(normalizeYo(duGen(DU_TAGE[t.h - 1])))) return 'Gezählt wird die angefangene Stunde: ' + t.from + ' → ' + t.answer + '.';
  return '';
}
function duExtra(t, ok) { const x = ok === false ? duTipp(document.getElementById('datum-input').value, t) : ''; return x ? '<span class="case-tipp">' + htmlEsc(x) + '</span>' : ''; }
function toggleDuInfo() { const el = document.getElementById('datum-info-panel'); el.style.display = el.style.display === 'none' ? 'block' : 'none'; }
function applyDuHint() {
  setGtToggle(document.getElementById('datum-hint-toggle'), duState.hintVisible);
  const el = document.getElementById('datum-hint'); if (el) el.style.visibility = duState.hintVisible ? '' : 'hidden';
}
function toggleDuHint() { duState.hintVisible = !duState.hintVisible; saveToolSettings(); applyDuHint(); }
function duScopeKlick(v) { setDuScope(mfKlick(duState.scope, v, DU_SCOPES)); }
function setDuScope(v) {
  if (!v || (v !== 'all' && !mfListe(v).every(x => DU_SCOPES.includes(x)))) v = 'all';
  duState.scope = v;
  mfKnoepfe(Object.fromEntries(['all', ...DU_SCOPES].map(x => [x, 'datum-scope-' + x])), v);
  saveToolSettings();
  restartDu();
}
function openDatum() { duState.done = 0; duState.correct = 0; setDuScope(duState.scope); showGrammarPanel('datum'); }
function restartDu() {
  const st = duState;
  st.current = gtRundeZwang('datum') || gtBesteAufgabe(buildDuTask, 'datum', x => x.id);
  st.answered = false; st.lastCorrect = false; st.lastInput = '';
  const t = st.current;
  const input = document.getElementById('datum-input');
  if (input) { input.value = ''; input.className = 'conj-input'; clearPartialFeedback(input); input.placeholder = t.typ === 'datum' ? 'Datum auf Russisch…' : 'Uhrzeit auf Russisch…'; }
  const q = document.getElementById('datum-q');
  if (q) q.innerHTML = '<span class="case-prep du-zeit">' + htmlEsc(t.from) + '</span>'
    + '<span lang="ru">' + htmlEsc(t.frage) + '</span>'
    + '<span class="cf-form-chip">' + htmlEsc(t.de) + '</span>'
    + '<span class="case-hint" id="datum-hint">' + htmlEsc(t.rule) + '</span>';
  applyDuHint();
  document.getElementById('datum-result').textContent = '';
  document.getElementById('datum-score').textContent = st.done ? st.correct + ' von ' + st.done + ' richtig' : '';
  gtRundeAnzeige('datum');
}
const DU_DRILL = {
  p: 'datum', st: duState, task: () => duState.current,
  srs: () => 'datum', id: t => t.id, restart: () => restartDu(), zufall: true, extra: duExtra, answers: t => t.antworten || [t.answer],
  runde: gtRundeRegistrieren('datum', { gruppe: x => DU_SCOPE_NAME[x.typ] || x.typ, restart: () => restartDu(), panel: 'overlay-datum', q: 'datum-q', score: 'datum-score',
    zeile: t => gtRundeZeile(htmlEsc(t.from) + ' · <span lang="ru">' + htmlEsc(t.frage) + '</span>', t.answer) }) && 'datum',
};
// Eingabe, die sich nur in Satzzeichen oder Großschreibung unterscheidet, gilt als genau richtig;
// auf „Сколько сейчас времени?“ auch mit vorangestelltem „Сейчас“
function checkDu() {
  const t = duState.current, input = document.getElementById('datum-input');
  const v = input ? duNorm(input.value).replace(t && t.sejchas ? /^сейчас / : /^$/, '') : '';
  const gleich = t && input && !duState.answered && v ? t.antworten.find(a => duNorm(a) === v) : null;
  if (gleich) input.value = gleich;
  gtCheck(DU_DRILL);
}
function revealDu() { gtReveal(DU_DRILL); }
function nextDu() { gtNext(DU_DRILL); }
function speakDu() { const t = duState.current; if (t) speak(duState.answered ? t.answer : t.frage); }
