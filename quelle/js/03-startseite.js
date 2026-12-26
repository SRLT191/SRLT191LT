function homeContinue() {
  // Vokabeln: ist in der gewählten Kategorie nichts mehr offen, geht es in der nächsten weiter (9.11.)
  const n = viewTimes().last === 'vocab' ? homeNextCat() : null;
  if (n) { setAppView('vocab'); selectWholeCat(n.cat); return; }
  setAppView(viewTimes().last);
}
// große Zahlen mit Tausenderpunkt (27.523)
function fmtN(n) { return Number(n || 0).toLocaleString('de-DE'); }
// Reihenfolge der Kategorien wie in der Seitenleiste
function homeCatOrder() { return [...Object.values(SUBSTANTIVE_GROUPS).flat(), ...wortartFolge(), ...UNGROUPED_FLAT_CATS].filter(c => vocab[c]); }
// Nächste Kategorie mit offenen Wörtern – nur wenn in der aktuellen Auswahl nichts mehr offen ist
function homeNextCat() {
  try {
    if (getPool().some(w => !hasCorrectAnswer(w))) return null;
    const order = homeCatOrder(), cur = activeSub && order.includes(activeSub) ? activeSub : order.includes(activeMain) ? activeMain : null;
    const start = cur ? order.indexOf(cur) + 1 : 0;
    for (let i = 0; i < order.length; i++) {
      const cat = order[(start + i) % order.length];
      const offen = getAllWordsOfCat(cat).filter(w => !hasCorrectAnswer(w)).length;
      if (offen) return { cat, offen };
    }
  } catch (e) {}
  return null;
}
// Grammatik je Werkzeug: fällige und oft falsche Aufgaben (Schlüssel im Lernstand → Werkzeug)
function homeGrammarTools() {
  const src = grammarToolSources(), g = loadLifetime().g || {}, now = Date.now(), out = {};
  Object.keys(src).forEach(t => {
    let due = 0; const hard = [];
    src[t][0].forEach(k => Object.entries(g[k] || {}).forEach(([id, e]) => {
      if (e && e.d > 0 && e.d < LIFE_RUNS_MAX && now >= lifeNextDue(e) && gtZaehlt(k, id) && (!src[t][4] || !musterGesperrt(k, id))) due++;
      const f = lifeFehler(e); if (e && f >= 2 && (e.d || 0) < LIFE_RUNS_MAX) hard.push({ t, id, f });
    }));
    out[t] = { due, hard };
  });
  return out;
}
function homeToolName(t) { const c = document.getElementById('gchip-' + t); return c ? c.textContent.replace(/\s+/g, ' ').trim() : t; }
function homeOpenTool(t) { setAppView('grammar'); const c = document.getElementById('gchip-' + t); if (c) c.click(); }
// Grammatikfehler üben (15.11.): das Werkzeug mit den meisten oft falschen Aufgaben
function homeGrammarHard() {
  const tools = homeGrammarTools(), t = Object.keys(tools).sort((a, b) => tools[b].hard.length - tools[a].hard.length)[0];
  if (t && tools[t].hard.length) homeOpenTool(t); else setAppView('grammar');
}
// Grammatik wiederholen: das Werkzeug mit den meisten fälligen Aufgaben
function homeGrammarDue() {
  const tools = homeGrammarTools(), t = Object.keys(tools).sort((a, b) => tools[b].due - tools[a].due)[0];
  if (t && tools[t].due) homeOpenTool(t); else setAppView('grammar');
}
// lesbare Aufgabe aus dem Schlüssel im Lernstand („f:пользоваться:телефон“ → „пользоваться · телефон“)
function homeGrammarTaskText(id) {
  // Satzbau (22.11.): Kennung „negation#100“ → der Satz selbst (russisch, sonst die deutsche Vorgabe)
  const sb = /^([a-z]+)#(\d+)$/.exec(String(id));
  if (sb && typeof SB_ITEMS !== 'undefined' && SB_ITEMS[+sb[2]] && SB_ITEMS[+sb[2]].type === sb[1]) {
    const i = SB_ITEMS[+sb[2]], zeit = x => x && typeof x === 'object' ? (x.present || Object.values(x)[0] || '') : (x || '');
    const ru = String(zeit(i.ru)).trim();
    return ru ? (/[.!?]$/.test(ru) ? ru : ru + '.') : String(zeit(i.de));
  }
  return String(id).replace(/^(f|c|past|apast|sb|w):/, '').replace(/:(Vergangenheit|Imperativ|vollendet \((Futur|Vergangenheit)\))$/, ' ($1)').split(':').join(' · ').replace(/ \+ /g, ' + ');
}
function homeRelDay(ts) {
  if (!ts) return '';
  const d = new Date(ts), heute = dayKey(), gestern = dayKey(daysAgo(1));
  if (dayKey(d) === heute) return 'heute';
  if (dayKey(d) === gestern) return 'gestern';
  return d.toLocaleDateString('de-DE', { weekday: 'short', day: '2-digit', month: '2-digit' });
}
// Zahlen für die Startseite (auch für die Prüfung abrufbar)
// Eine Zeile der Stufenkarten: Anzahl je Wiederholungsstufe (stufen[i] = Stufe i+1, letzte = sicher),
// heute aufstiegsbereit (Wartezeit abgelaufen) und die Termine, ab denen Wörter auf Stufe 4 sicher werden können
function homeStufenZeile(L, total, entries, now) {
  let sicher = 0, arbeit = 0, bereit = 0; const stufen = Array(LIFE_RUNS_MAX).fill(0), sicherAb = [];
  entries.forEach(e => {
    const d = (e && e.d) || 0; if (!d) return;
    stufen[Math.min(d, LIFE_RUNS_MAX) - 1]++;
    if (d >= LIFE_RUNS_MAX) { sicher++; return; }
    arbeit++;
    const due = lifeNextDue(e);
    if (now >= due) bereit++;
    else if (d === LIFE_RUNS_MAX - 1) sicherAb.push(due);
  });
  // nie weniger Aufgaben als geübte (alte Einträge von entfernten Aufgaben)
  return { L, total: Math.max(total, sicher + arbeit), sicher, arbeit, stufen, bereit, sicherAb: sicherAb.sort((a, b) => a - b) };
}
// „frühestens sicher: 3 ab Mo 2.11. · 1 ab Mi 4.11.“ – die nächsten drei Termine
function homeSicherAbText(liste) {
  if (!liste.length) return '';
  const tage = new Map();
  liste.forEach(t => { const k = dayKey(new Date(t)); const x = tage.get(k); if (x) x.n++; else tage.set(k, { n: 1, t }); });
  const fmt = t => new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }).replace(',', '');
  return 'frühestens sicher: ' + [...tage.values()].slice(0, 3).map(x => x.n + ' ab ' + fmt(x.t)).join(' · ') + (tage.size > 3 ? ' · …' : '');
}
// Text für Tooltip, Bildschirmleser und die aufgeklappte Zeile (Handy)
function homeZeileText(l, wort) {
  const teile = [];
  if (l.stufen.some(n => n)) teile.push(homeStufenText(l.stufen));
  teile.push('noch nicht geübt: ' + (l.total - l.sicher - l.arbeit));
  if (l.bereit) teile.push(l.bereit + ' ' + (l.bereit === 1 ? wort[0] : wort[1]) + ' heute aufstiegsbereit');
  const ab = homeSicherAbText(l.sicherAb); if (ab) teile.push(ab);
  return teile.join(' · ');
}
// Zeilen einer Stufenkarte (Vokabeln oder Grammatik)
function homeStufenRows(rows, opt) {
  const wort = opt.wort || ['Wort', 'Wörter'];
  return rows.map((l, idx) => {
    const sum = l.L === 'Gesamt', key = (opt.id || 'lv') + '-' + idx, txt = homeZeileText(l, wort), name = l.name || (sum ? 'Gesamt' : l.L);
    const klick = sum || opt.flach ? (l.tool ? `role="button" tabindex="0" onclick="homeOpenTool('${l.tool}')" onkeydown="homeKey(event)"` : '') : `role="button" tabindex="0" aria-expanded="false" aria-controls="home-det-${key}" onclick="homeLvClick(event, '${key}', ${opt.klick ? `'${opt.klick}'` : 'null'})" onkeydown="homeKey(event)"`;
    const segs = l.stufen.map((n, i) => n ? `<span class="s${i + 1}" data-st="${i + 1}" style="width:${l.anteil ? l.anteil[i] * 100 : l.total ? n / l.total * 100 : 0}%" title="${htmlEsc(name)} · Wiederholung ${i + 1}${i + 1 === LIFE_RUNS_MAX ? ' (sicher)' : ''}: ${n} ${n === 1 ? wort[0] : wort[1]} (${homeProz(n, l.total)} von ${l.total})"></span>` : '').reverse().join('');
    const up = l.bereit ? `<span class="home-up" title="${l.bereit} ${l.bereit === 1 ? wort[0] + ' kann' : wort[1] + ' können'} heute mit einer richtigen Antwort eine Stufe aufsteigen">↑${fmtN(l.bereit)}</span>` : '<span class="home-up" aria-hidden="true"></span>';
    return `<div class="home-lvr${sum ? ' home-lvr-sum' : ''}${l.tools && l.tools.length ? ' home-lvr-auf' : ''}" data-key="${key}" data-stufen="${l.stufen.join(',')}" data-total="${l.total}" ${klick} aria-label="${htmlEsc(name)}: ${l.sicher + l.arbeit} von ${l.total} geübt · ${htmlEsc(txt)}" title="${htmlEsc(txt)}"><b>${sum ? 'Σ' : htmlEsc(l.L)}</b><div class="home-t">${segs}</div>${up}<span class="home-n" title="geübt (Wiederholung 1–5) von gesamt – über einen Balkenabschnitt oder die Legende fahren zeigt eine einzelne Wiederholungsstufe">${fmtN(l.sicher + l.arbeit)} / ${fmtN(l.total)}</span><span class="home-p" title="Fortschritt: jede Wiederholungsstufe zählt ein Fünftel (Wiederholung 1 = 20 %, 5 sicher = 100 %)${l.anteil ? ' – Durchschnitt der Werkzeuge, jedes zählt gleich viel' : ''}">${homeProz(homeFortschritt(l), 1)}</span></div>`
      + (sum || opt.flach ? '' : `<div class="home-lv-det" id="home-det-${key}" hidden>${l.name ? '<b>' + htmlEsc(l.name) + ':</b> ' : ''}${htmlEsc(txt)}${opt.klick ? ` <button type="button" class="home-lv-link" onclick="${opt.klick}()">${opt.klickText || 'Übersicht'} →</button>` : ''}${l.tools && l.tools.length ? `<div class="home-lv home-lv-tools">${homeStufenRows(l.tools, { id: key + 't', wort: wort, flach: true })}</div>` : ''}</div>`);
  }).join('');
}
// Wiederholungsstufe hervorheben: Darüberfahren über einen Balkenabschnitt (diese Zeile) oder über die Legende
// (alle Zeilen der Karte) zeigt rechts Anzahl und Anteil genau dieser Stufe; Wegfahren stellt „geübt“ wieder her
function stufeZeigen(el, an) {
  const k = +el.dataset.st; if (!k) return;
  const legende = el.classList.contains('home-lgi');
  const scope = legende ? el.closest('.home-card, #level-overview-body') : el.closest('[data-stufen]');
  if (!scope) return;
  const rows = scope.matches('[data-stufen]') ? [scope] : [...scope.querySelectorAll('[data-stufen]')];
  rows.forEach(r => {
    const nEl = r.querySelector('.home-n, .lvl-num'), pEl = r.querySelector('.home-p, .lvl-pct');
    if (an) {
      const st = r.dataset.stufen.split(',').map(Number), tot = +r.dataset.total || 0, n = st[k - 1] || 0;
      [nEl, pEl].forEach(x => { if (x && x.dataset.orig == null) x.dataset.orig = x.textContent; });
      if (nEl) nEl.textContent = n + ' / ' + tot;
      if (pEl) pEl.textContent = homeProz(n, tot);
      r.dataset.hl = k;
    } else {
      [nEl, pEl].forEach(x => { if (x && x.dataset.orig != null) { x.textContent = x.dataset.orig; delete x.dataset.orig; } });
      delete r.dataset.hl;
    }
  });
}
['mouseover', 'focusin'].forEach(ev => document.addEventListener(ev, e => {
  const t = e.target.closest && e.target.closest('.home-t span[data-st], .home-lgi[data-st]'); if (t) stufeZeigen(t, true);
}));
['mouseout', 'focusout'].forEach(ev => document.addEventListener(ev, e => {
  const t = e.target.closest && e.target.closest('.home-t span[data-st], .home-lgi[data-st]'); if (!t) return;
  if (e.relatedTarget && t.contains(e.relatedTarget)) return;
  stufeZeigen(t, false);
}));
// Klick auf eine Zeile: am PC die Übersicht öffnen (falls es eine gibt), sonst – und immer am Handy,
// wo es kein Überfahren gibt – die Zahlen darunter auf- und zuklappen
function homeLvClick(ev, key, fn) {
  if (ev && ev.target && ev.target.closest && ev.target.closest('.home-lv-link')) return;
  const touch = !!(window.matchMedia && matchMedia('(hover: none)').matches);
  if (!touch && fn && typeof window[fn] === 'function') { window[fn](); return; }
  const det = document.getElementById('home-det-' + key), row = document.querySelector('.home-lvr[data-key="' + key + '"]');
  if (!det) return;
  det.hidden = !det.hidden; if (row) row.setAttribute('aria-expanded', String(!det.hidden));
}
// Grammatik: Stand je Bereich (Verben, Substantive …) aus dem Gesamtstand
const GRAMMAR_CAT_LABEL = { verb: 'Verben', noun: 'Substantive', adj: 'Adjektive', pron: 'Pronomen', prep: 'Präpositionen', syntax: 'Sätze' };
// je Werkzeug: Schlüssel im Lernstand und Zahl der Aufgaben (wie „X von Y gelernt“ im Werkzeug)
function grammarToolSources() {
  const aspN = Object.keys(aspectPairs()).length;
  return {
    conjugate: musterQuelle('conjugate', CONJ_SRS_KEYS), aspect: [['aspect:fwd', 'aspect:back'], aspN * 2],
    motion: [['motion:fwd', 'motion:back', 'motion:quiz', 'motion:prefix'], motionPairKeys().length * 2 + MOTION_QUIZ.length + MOTION_PREFIX.length],
    transform: musterQuelle('transform', ['transform']), rektion: [['rektion'], rektionTotal(), null, rektionEinheit],
    noun: [['noun', 'noun:pl'], nounTotal()], caseform: musterQuelle('caseform', ['caseform'], cfZaehlt),
    numnoun: [['numnoun'], numNounNouns().length * 2 + nnElfZaehlend().size, nnZaehlt, null, null, numNounNouns().length - nnElfZaehlend().size], gender: [['gender'], genderTotal(), genderZaehlt],
    decline: musterQuelle('decline', DECL_SRS_KEYS),
    caseadj: musterQuelle('caseadj', ['caseadj'], caZaehlt), adjform: musterQuelle('adjform', ['adjform']),
    pronoun: [PRONOUN_SRS_KEYS, pronounTotal()], pronform: [['pronform'], pronFormTotal()], ni: [['ni'], niTotal()], datum: [['datum'], duTotal()],
    casedrill: [['case', 'case:word'], PREP_CASES.length + caseWordCount()], wordgroup: [['wordgroup'], 12 + 6 + 14 + 3, wgZaehlt],
    sentencebuild: [Object.keys(loadLifetime().g || {}).filter(k => k.startsWith('sb:')), SB_ITEMS.length],
  };
}
// Stand Grammatik (9.11.): Balken und Prozent als Durchschnitt der Werkzeuge – jedes Werkzeug zählt gleich viel,
// sonst bestimmen die Werkzeuge mit Tausenden Einzelformen (Kasus bilden) das Bild; die Zahlen bleiben echte Anzahlen
// ── Muster: zählende Aufgaben und Übung (4.12., vorher „Muster sitzt“ vom 12.11.) ──────────────
// Regelmäßige Formen gehören zu einem Muster (z. B. hartes Adjektiv · weiblich · Genitiv). Je Muster zählen fest
// MUSTER_NEED Wörter für den Fortschritt (zuerst die niedrigste Stufe, dann die Reihenfolge im Wortschatz); die übrigen
// Wörter sind „Übung“: Sie zählen nicht, stehen nicht im „von Y“ und kommen erst dran, wenn die zählenden gelernt sind.
// Ein Muster ist sicher, wenn seine zählenden Aufgaben gelernt sind; seine Übung bleibt dann aus, außer mit dem Schalter
// „auch sichere Muster“. Sonderfälle zählen einzeln. Der alte Speicher „muster“ bleibt erhalten, wird aber nicht mehr gelesen.
const MUSTER_NEED = 5, MUSTER_KEY = 'muster';
const musterState = { alle: false, zuletzt: {} };   // alle: auch sichere Muster üben
const MUSTER_TOOLS = { ca: 'caseadj', cf: 'caseform', tf: 'transform', cj: 'conjugate', dc: 'decline', af: 'adjform' };
let musterDaten = null;
// regelmäßige Vergangenheit: Infinitiv -ть → -л, -ла, -ли (auch reflexiv)
function musterPastRegel(inf) {
  const d = (conjugationData[inf] || {}).past; if (!d || !/ть(ся)?$/.test(inf)) return false;
  const refl = /ся$/.test(inf), st = inf.replace(/ть(ся)?$/, '');
  return d['он'] === st + 'л' + (refl ? 'ся' : '') && d['она'] === st + 'ла' + (refl ? 'сь' : '') && d['они'] === st + 'ли' + (refl ? 'сь' : '');
}
// alle gezählten Aufgaben der sechs Werkzeuge mit ihrem Muster (null = zählt einzeln)
function musterBauen() {
  if (musterDaten) return musterDaten;
  const items = { caseadj: [], caseform: [], transform: [], conjugate: [], decline: [], adjform: [] };
  const von = new Map(), woerter = {}, wort = new Map();
  const add = (tool, key, id, mid, w) => {
    items[tool].push([key, id]);
    if (!mid) return;
    von.set(key + '\u0001' + id, mid); wort.set(key + '\u0001' + id, w);
    (woerter[mid] = woerter[mid] || new Set()).add(w);
  };
  // Adjektive: Kasus bilden (Typ × Genus × Fall) und Deklination (Typ × Genus); gleichbedeutende Typnamen zusammengelegt
  const adjTyp = l => l === 'hart, betonter Stamm' ? 'hart' : l === 'hart, endbetont (-ой)' ? 'endbetont (-ой)' : l;
  Object.entries(declensionData).forEach(([a, d0]) => {
    const d = Object.assign({}, d0, { typeLabel: adjTyp(d0.typeLabel) });
    ['masc', 'fem', 'neut', 'plural'].forEach((gk, gi) => {
      add('decline', DECL_SRS_KEYS[gi], a, 'dc|' + d.typeLabel + '|' + gk, a);
      CF_KASUS.forEach(k => {
        if (!d[gk] || !d[gk][k]) return;
        const id = 'a:' + a + ':' + gk + ':' + k;
        if (caZaehlt(id)) add('caseadj', 'caseadj', id, 'ca|' + d.typeLabel + '|' + gk + '|' + k, a);
        if (k === 'Akk.' && (gk === 'masc' || gk === 'plural')) add('caseadj', 'caseadj', id + ':belebt', 'ca|' + d.typeLabel + '|' + gk + '|Akk.|belebt', a);
      });
    });
  });
  // Substantive: Kasus bilden. Dat./Instr./Präp. Plural (-ам, -ами, -ах / -ям, -ями, -ях) ist für alle ein Muster;
  // sonst Klasse × Zahl × Fall bei regelmäßigen Wörtern, Sonderfälle einzeln
  const PL3 = { 'Dat.': ['ам', 'ям'], 'Instr.': ['ами', 'ями'], 'Präp.': ['ах', 'ях'] };
  Object.entries(nounDeclensionData).forEach(([n, d]) => ['sg', 'pl'].forEach(num => CF_KASUS.forEach(k => {
    const f = (d[num] || {})[k];
    if (!f || f === '—' || cfIstGrundform(d, num, k)) return;
    let mid = null;
    if (num === 'pl' && PL3[k]) {
      const st = String(d.pl['Nom.']).slice(0, -1);
      if (f === st + PL3[k][0]) mid = 'cf|Plural|' + k + '|hart'; else if (f === st + PL3[k][1]) mid = 'cf|Plural|' + k + '|weich';
    }
    if (!mid && !isIrregularNoun(n)) mid = 'cf|' + d.typeLabel + '|' + num + '|' + k;
    add('caseform', 'caseform', 'n:' + n + ':' + num + ':' + k, mid, n);
  })));
  // Verben umformen: regelmäßige Vergangenheit je Form
  const gesehen = new Set();
  buildTransformItems().filter(t => t.kind !== 'future').forEach(t => {
    const id = transformUnitId(t); if (gesehen.has(id)) return; gesehen.add(id);
    add('transform', 'transform', id, t.kind === 'past' && musterPastRegel(t.inf) ? 'tf|Vergangenheit|' + t.pkey : null, t.inf);
  });
  // Konjugieren: Präsens je Klasse (ohne Stammwechsel, Wechsel in der 1. Person, Sonderfälle), Vergangenheit regelmäßig, Imperativ 1. Konj.
  const KL = { k1: 1, k2: 1, k2a: 1, k1t: 1 };
  Object.keys(conjugationData).forEach(v => {
    const kl = verbClassKey(v), name = (VERB_CLASS_INFO[kl] || {}).kurz || kl;
    add('conjugate', 'conj', v, KL[kl] ? 'cj|Präsens|' + name : null, v);
    add('conjugate', 'conj:past', v, musterPastRegel(v) ? 'cj|Vergangenheit' : null, v);
    if (conjugationData[v].imperative) add('conjugate', 'conj:imperative', v, kl === 'k1' ? 'cj|Imperativ|' + name : null, v);   // мочь: kein Imperativ
  });
  conjPfVerben().forEach(v => CONJ_SRS_KEYS.forEach(k => add('conjugate', k, aspectData[v].pf, null, v)));
  // Kurzform & Steigerung: Superlativ mit самый, regelmäßige Kurzformen je Genus
  adjFormItems().forEach(x => {
    let mid = null;
    if (x.typ === 'sup' && !x.satz && x.answer === 'самый ' + x.adj) mid = 'af|Superlativ';
    else if (x.typ === 'short' && !x.satz && !(ADJ_FORMS[x.adj] || {}).sn) {
      const st = x.adj.replace(/(ый|ой|ий)$/, '').replace(/ё/g, 'е'), f = String(x.answer).replace(/ё/g, 'е');
      if (x.g === 'masc' ? f === st : f.length === st.length + 1 && f.startsWith(st)) mid = 'af|Kurzform|' + x.g;
    }
    add('adjform', 'adjform', x.id, mid, x.adj);
  });
  const need = {}; Object.keys(woerter).forEach(m => { need[m] = Math.min(MUSTER_NEED, woerter[m].size); });
  // zählende Wörter je Muster: niedrigste Stufe zuerst, dann Reihenfolge im Wortschatz, dann alphabetisch
  const rang = musterRang(), r = w => rang.has(w) ? rang.get(w) : 9e9;
  const zaehlt = {};
  Object.entries(woerter).forEach(([m, ws]) => { zaehlt[m] = new Set([...ws].sort((a, b) => r(a) - r(b) || a.localeCompare(b, 'ru')).slice(0, need[m])); });
  const aufgaben = {};   // Muster → zählende Aufgaben [Schlüssel, Kennung]
  von.forEach((m, kid) => { if (zaehlt[m].has(wort.get(kid))) (aufgaben[m] = aufgaben[m] || []).push(kid.split('\u0001')); });
  musterDaten = { items, von, wort, need, zaehlt, aufgaben, anzahl: Object.fromEntries(Object.entries(woerter).map(([m, w]) => [m, w.size])) };
  return musterDaten;
}
function musterOf(key, id) { return musterBauen().von.get(key + '\u0001' + id) || null; }
// Rang eines Wortes: Stufe (A1 zuerst) × 100000 + Stelle im Wortschatz; beide Hälften einer Paarkarte
function musterRang() {
  const m = new Map(); let i = 0;
  Object.keys(vocab).forEach(cat => { const c = vocab[cat]; [...(c.blocks || []).flat(), ...(c.newBlock || [])].forEach(w => {
    const l = LEVELS.indexOf(WORD_LEVEL.get(w.ru)), rr = (l < 0 ? LEVELS.length : l) * 100000 + (i++);
    w.ru.split(' / ').forEach(h => { if (!m.has(h) || m.get(h) > rr) m.set(h, rr); });
  }); });
  return m;
}
// Quelle eines Musterwerkzeugs: nur die zählenden Aufgaben; s[5] = Zahl der Übungsaufgaben
function musterQuelle(tool, keys, filter) {
  const D = musterBauen(), alle = D.items[tool], z = alle.filter(([k, id]) => gtZaehlt(k, id));
  return [keys, z.length, filter || null, null, () => z, alle.length - z.length];
}
// zählt diese Aufgabe für den Fortschritt? (Übung: weiteres Wort eines Musters, 11–14 bei Zahl + Substantiv, Regelfall beim Geschlecht)
function gtZaehlt(key, id) {
  if (id == null) return true;
  if (key === 'numnoun') return nnZaehlt(id);
  if (key === 'gender') return genderZaehlt(id);
  const D = musterBauen(), kid = key + '\u0001' + id, mid = D.von.get(kid);
  return !mid || D.zaehlt[mid].has(D.wort.get(kid));
}
// Muster sicher: alle zählenden Aufgaben gelernt
function musterSicher(mid) {
  if (!mid) return false;
  const all = loadGrammarSrs(), a = musterBauen().aufgaben[mid] || [];
  return a.length > 0 && a.every(([k, id]) => srsDone((all[k] || {})[id]));
}
// wird diese Aufgabe gerade ausgelassen? (Übung eines sicheren Musters, Schalter „auch sichere Muster“ aus)
function musterGesperrt(key, id) {
  if (musterState.alle) return false;
  const mid = musterOf(key, id);
  return !!mid && !gtZaehlt(key, id) && musterSicher(mid);
}
function musterFrei(liste, key, idOf) { const f = liste.filter(x => !musterGesperrt(key, idOf(x))); return f.length ? f : liste; }
// nach jeder gewerteten Antwort (aus progressMark): nur noch „zuletzt geübtes Muster“ für das Abzeichen
function musterNote(key, id) {
  const mid = musterOf(key, id); if (mid) musterState.zuletzt[mid.split('|')[0]] = mid;
}
// lesbarer Name eines Musters („hart · weiblich · Genitiv“)
const MUSTER_WORT = { masc: 'männlich', fem: 'weiblich', neut: 'sächlich', plural: 'Plural', sg: 'Singular', pl: 'Plural' };
function musterName(mid) { return mid.split('|').slice(1).map(x => MUSTER_WORT[x] || x).join(' · '); }
// Grund für das Kennzeichen „zählt“ / „Übung“
function gtZaehltGrund(key, id, z) {
  const UEB = ' Übung kommt erst dran, wenn die zählenden Aufgaben gelernt sind.';
  if (key === 'numnoun') return z ? 'Zählt für den Fortschritt.' : 'Übung – zählt nicht: 11–14 hat dieselbe Antwort wie 5–0 (Genitiv Plural) und zählt nur bei ' + nnElfZaehlend().size + ' Wörtern (' + [...nnElfZaehlend()].join(', ') + ').' + UEB;
  if (key === 'gender') return z ? 'Zählt für den Fortschritt.' : 'Übung – zählt nicht: Regelfall, die Endung zeigt das Geschlecht.';
  const mid = musterOf(key, id);
  if (!mid) return 'Zählt für den Fortschritt: Sonderfall, zählt einzeln.';
  const D = musterBauen(), liste = [...D.zaehlt[mid]].join(', ');
  return z ? 'Zählt für den Fortschritt: eines der ' + D.need[mid] + ' Wörter, mit denen das Muster „' + musterName(mid) + '“ zählt (' + liste + ').'
    : 'Übung – zählt nicht: Das Muster „' + musterName(mid) + '“ zählt mit ' + D.need[mid] + ' Wörtern (' + liste + '); weitere Wörter mit derselben Bildung sind Übung.' + UEB;
}
// Kennzeichen unter der Aufgabe (nur in Werkzeugen mit Übung)
function gtZaehltMarke(panelId, key, id) {
  const panel = document.getElementById(panelId); if (!panel) return;
  // ohne Layout abzufragen (getClientRects würde hier Übergänge der Seitenleiste auslösen): erste Aufgabe ohne versteckten Vorfahren
  const sichtbar = x => { for (let e = x; e && e !== panel; e = e.parentElement) if (e.style && e.style.display === 'none') return false; return true; };
  const task = [...panel.querySelectorAll('.gt-task')].find(sichtbar) || panel.querySelector('.gt-task'); if (!task) return;
  let m = panel.querySelector('.gt-zaehlt-marke');
  if (!m || m.parentElement.previousElementSibling !== task) {
    if (m) m.parentElement.remove();
    task.insertAdjacentHTML('afterend', '<div class="gt-zaehlt-zeile"><span class="gt-zaehlt-marke" tabindex="0"></span></div>');
    m = panel.querySelector('.gt-zaehlt-marke');
  }
  m.parentElement.hidden = id == null;
  if (id == null) return;
  const z = gtZaehlt(key, id);
  m.textContent = z ? 'zählt' : 'Übung';
  m.classList.toggle('uebung', !z);
  m.title = gtZaehltGrund(key, id, z);
}
function toggleMusterAlle() {
  musterState.alle = !musterState.alle; saveToolSettings(); musterSync();
  caseFormState.queue = [];
  updateGtSettingsSummary();
}
// „Neue Runde“ im ⋯-Menü jedes Rundenwerkzeugs (13.11.): fehlt Menü oder Eintrag, wird er angelegt
// „Vorlesen“ in jeder Einstellungen-Leiste (13.11.): ein gemeinsamer Schalter für alle Grammatikwerkzeuge
function gtVorlesenErgaenzen() {
  document.querySelectorAll('.grammar-panel .gt-settings-body').forEach(body => {
    if (body.querySelector('#wg-speak-toggle, #sb-speak-toggle, .gram-speak-toggle')) return;
    const row = [...body.querySelectorAll('.gt-settings-row')].pop(); if (!row) return;
    if (!row.querySelector('.gt-settings-sep')) row.insertAdjacentHTML('beforeend', '<span aria-hidden="true" class="gt-settings-sep"></span>');
    row.insertAdjacentHTML('beforeend', '<button aria-pressed="true" class="tool-btn gt-toggle gram-speak-toggle" data-std="1" data-sum="Vorlesen" onclick="toggleWgAutoSpeak()" title="Lösungen automatisch vorlesen (gilt für alle Grammatikwerkzeuge)" type="button"><i class="ti ti-volume"></i> <span>Vorlesen</span></button>');
  });
  applyWgAutoSpeak();
}
function gtMenueErgaenzen() {
  Object.entries(GT_RUNDEN).forEach(([id, R]) => {
    const view = document.getElementById(R.panel), panel = view && view.closest('.grammar-panel'); if (!panel || view.dataset.rundeMenue) return;
    view.dataset.rundeMenue = '1';
    const kopf = panel.querySelector('.grammar-panel-header'); if (!kopf) return;
    const ansicht = view !== panel && view.id ? ' data-view="' + view.id + '"' : '';
    let more = kopf.querySelector('.gt-more');
    if (!more) {
      kopf.insertAdjacentHTML('beforeend', '<div class="gt-more"><button aria-expanded="false" aria-haspopup="menu" aria-label="Weitere Aktionen" class="gt-more-btn" onclick="toggleGtMore(this)" title="Weitere Aktionen" type="button"><i class="ti ti-dots"></i></button><div class="gt-more-menu"></div></div>');
      more = kopf.querySelector('.gt-more');
    }
    const menu = more.querySelector('.gt-more-menu');
    // Rundengröße „alle“ (24.11.): Runde ohne festes Ende jederzeit beenden – nur dann sichtbar (html.runde-alle)
    menu.insertAdjacentHTML('afterbegin', '<button class="gt-more-item gt-runde-beenden"' + ansicht + ' onclick="closeGtMore(); gtRundeBeenden(\'' + id + '\')" type="button"><i class="ti ti-player-stop"></i> <span>Runde beenden</span></button>');
    if (!ansicht && [...menu.querySelectorAll('.gt-more-item')].some(x => /Neue Runde/.test(x.textContent))) return;
    gtHeadRight();
    menu.insertAdjacentHTML('afterbegin', '<button class="gt-more-item"' + ansicht + ' onclick="closeGtMore(); gtRundeNeu(\'' + id + '\')" type="button"><i class="ti ti-arrows-shuffle"></i> <span>Neue Runde</span></button>');
  });
}
// Schalter und Zeile „Muster sicher: X von Y“ in den sechs Werkzeugen anlegen und nachziehen
function musterSync() {
  const D = musterBauen(), srs = loadGrammarSrs()[MUSTER_KEY] || {};
  Object.entries(MUSTER_TOOLS).forEach(([kz, tool]) => {
    const panel = document.getElementById('overlay-' + tool); if (!panel) return;
    const row = panel.querySelector('.gt-settings-row');
    const sep = row && row.querySelector('.gt-settings-sep');
    if (row && !row.querySelector('.muster-alle-toggle')) (sep || row).insertAdjacentHTML(sep ? 'beforebegin' : 'beforeend', '<button aria-pressed="false" class="tool-btn gt-toggle muster-alle-toggle" data-sum="auch sichere Muster" onclick="toggleMusterAlle()" title="Regelmäßige Formen weiter abfragen, auch wenn ihr Muster schon sicher ist (10 verschiedene Wörter richtig)" type="button"><i class="ti ti-eye-off"></i> <span>Sichere Muster</span></button>');
    const btn = panel.querySelector('.muster-alle-toggle'); if (btn) setGtToggle(btn, musterState.alle);
    // Abzeichen in der Kopfzeile neben „X von Y gelernt“ (13.11.)
    let zeile = panel.querySelector('.gt-muster');
    if (!zeile) { const anker = panel.querySelector('.grammar-panel-progress'); if (!anker) return; anker.insertAdjacentHTML('afterend', '<span class="gt-muster"></span>'); zeile = panel.querySelector('.gt-muster'); }
    const mids = Object.keys(D.need).filter(m => m.startsWith(kz + '|') && D.anzahl[m] >= 2);
    const sicher = mids.filter(musterSicher).length, z = musterState.zuletzt[kz];
    const stand = z && D.anzahl[z] >= 2 ? 'Zuletzt geübt: ' + musterName(z) + ' – zählt mit ' + [...D.zaehlt[z]].join(', ') + '. ' : '';
    zeile.textContent = mids.length ? 'Muster ' + sicher + '/' + mids.length : '';
    zeile.title = stand + 'Je Muster zählen ' + MUSTER_NEED + ' Wörter für den Fortschritt (kleinere Muster: alle); ein Muster ist sicher, wenn diese gelernt sind. Weitere Wörter mit derselben Bildung sind Übung: Sie zählen nicht und kommen erst dran, wenn die zählenden gelernt sind – bei sicheren Mustern nur mit dem Schalter „auch sichere Muster“.';
  });
}
// Einträge eines Werkzeugs im Lernstand. s[4]: optionale Liste aller Aufgaben [Schlüssel, Kennung] (Werkzeuge mit Mustern). s[2]: optionaler Filter (id, Eintrag), z. B. Geschlecht ohne Regelfälle;
// s[3]: optionale Einheit (id → Einheit) – mehrere Aufgaben zählen als eine (Rektion „Form bilden“: je Verb), es gilt der beste Eintrag
function srcEntries(s, g) {
  const out = []; if (!s) return out;
  if (s[4]) {
    // nur die zählenden Aufgaben (4.12.)
    s[4]().forEach(([k, id]) => { const e = (g[k] || {})[id]; if (e) out.push(e); });
    return out;
  }
  const je = {};
  s[0].forEach(k => Object.entries(g[k] || {}).forEach(([id, e]) => {
    if (s[2] && !s[2](id, e)) return;
    if (!s[3]) { out.push(e); return; }
    const u = s[3](id), alt = je[u];
    if (!alt || ((e && e.d) || 0) > ((alt && alt.d) || 0) || (!(alt && alt.l) && e && e.l)) je[u] = e;
  }));
  return out.concat(Object.values(je));
}
// „X von Y gelernt“ eines Werkzeugs aus dem Übungsstand – mit Filter und Einheit der Quelle (12.11.)
function srcGelernt(s, all) {
  const uebung = s[5] ? ' · +' + s[5] + ' Übung' : '';
  if (s[4]) return s[4]().filter(([k, id]) => srsDone((all[k] || {})[id])).length + ' von ' + s[1] + ' gelernt' + uebung;
  const units = new Set(); let n = 0;
  s[0].forEach(k => Object.entries(all[k] || {}).forEach(([id, e]) => {
    if (!srsDone(e) || (s[2] && !s[2](id, e))) return;
    if (s[3]) units.add(s[3](id)); else n++;
  }));
  return (n + units.size) + ' von ' + s[1] + ' gelernt' + uebung;
}
// Zählregeln (Prüfung 12.11.)
function rektionEinheit(id) { if (!id.startsWith('f:')) return id; const v = RK_VERBS.map(rkVerbId).filter(v => id.startsWith('f:' + v + ':')).sort((a, b) => b.length - a.length)[0]; return v ? 'f:' + v : id; }
// „1 стол → стол“ ist das Wort selbst; 11–14 hat dieselbe Antwort wie 5–0 und zählt nur bei 5 Wörtern (4.12.)
function nnZaehlt(id) {
  if (id.endsWith(':' + NN_WHY.r1)) return false;
  return !id.endsWith(':' + NN_WHY.r11) || nnElfZaehlend().has(id.slice(0, -(NN_WHY.r11.length + 1)));
}
let nnElfCache = null;
function nnElfZaehlend() {
  if (nnElfCache) return nnElfCache;
  const rang = musterRang(), r = w => rang.has(w) ? rang.get(w) : 9e9;
  return (nnElfCache = new Set(numNounNouns().slice().sort((a, b) => r(a) - r(b) || a.localeCompare(b, 'ru')).slice(0, MUSTER_NEED)));
}
function caZaehlt(id) { return !/^a:[^:]+:masc:(Nom\.|Akk\.)$/.test(id); }   // Nom. m und Akk. m (Ding) sind die Grundform
// Wortgruppen: eine Kategorie gilt erst nach 3 richtigen Antworten mit verschiedenen Wörtern als gelernt
function wgZaehlt(id, e) { return !!e && (Array.isArray(e.w) ? e.w.length : (e.correct != null ? e.correct : e.c) || 0) >= 3; }
function homeToolAnteile(t, g, src, now) {
  const s = src[t]; if (!s || !s[1]) return null;
  const entries = srcEntries(s, g);
  const z = homeStufenZeile(t, s[1], entries, now);
  return z.stufen.map(n => Math.min(1, n / z.total));
}
function homeMittel(listen) { const ok = listen.filter(Boolean); return Array(LIFE_RUNS_MAX).fill(0).map((_, i) => ok.length ? ok.reduce((a, l) => a + l[i], 0) / ok.length : 0); }
function homeGrammarRows(now) {
  const g = loadLifetime().g || {}, src = grammarToolSources();
  return Object.keys(GRAMMAR_CATS).map(c => {
    let total = 0; const entries = [];
    GRAMMAR_CATS[c].forEach(t => { const s = src[t]; if (!s) return; total += s[1]; entries.push(...srcEntries(s, g)); });
    const z = homeStufenZeile(GRAMMAR_CAT_LABEL[c], total, entries, now);
    z.anteil = homeMittel(GRAMMAR_CATS[c].map(t => homeToolAnteile(t, g, src, now)));
    // die Werkzeuge einzeln (15.11.): aufklappbar unter der Zeile
    z.tools = GRAMMAR_CATS[c].map(t => { const s = src[t]; if (!s || !s[1]) return null; const r = homeStufenZeile(homeToolName(t).replace(/^\S+ · /, '').replace(/\s+(A1|A2|B1|B2|C1)$/, ''), s[1], srcEntries(s, g), now); r.tool = t; return r; }).filter(Boolean);
    return z;
  });
}
// Stand Grammatik (22.11.): heute geübte Aufgaben je Bereich und Bereiche, die noch nie geübt wurden
function homeGrammarHeute() {
  const g = loadLifetime().g || {}, src = grammarToolSources(), h0 = daysAgo(0); h0.setHours(0, 0, 0, 0);
  return Object.keys(GRAMMAR_CATS).map(c => {
    let heute = 0, je = 0;
    GRAMMAR_CATS[c].forEach(t => { const q = src[t]; if (!q) return; q[0].forEach(k => Object.values(g[k] || {}).forEach(e => { if (!e) return; je++; if ((e.z || 0) >= h0.getTime()) heute++; })); });
    return { c, name: GRAMMAR_CAT_LABEL[c], heute, nie: !je, tool: GRAMMAR_CATS[c].find(t => src[t]) };
  });
}
function homeGrammarHeuteHtml() {
  const z = homeGrammarHeute(), geuebt = z.filter(x => x.heute), nie = z.filter(x => x.nie && x.tool);
  return `<div class="home-s home-g-heute" id="home-g-heute">${geuebt.length ? 'Heute geübt: ' + geuebt.map(x => x.name + ' <b>' + fmtN(x.heute) + '</b>').join(' · ') : 'Heute noch keine Grammatik geübt.'}</div>`
    + (nie.length ? `<div class="home-g-nie" id="home-g-nie"><span class="home-s">Noch nie geübt:</span>${nie.map(x => `<button type="button" class="home-btn home-btn-2" onclick="homeOpenTool('${x.tool}')" title="${htmlEsc(homeToolName(x.tool))} öffnen"><i class="ti ti-player-play"></i>${x.name}</button>`).join('')}</div>` : '');
}
function homeGrammarSumAnteil(now) {
  const g = loadLifetime().g || {}, src = grammarToolSources();
  return homeMittel(Object.values(GRAMMAR_CATS).flat().map(t => homeToolAnteile(t, g, src, now)));
}
// Verlauf der sicheren Vokabeln: Stand am Ende jeder der letzten Wochen
// (aus dem Tag, an dem ein Wort Stufe 5 erreicht hat; heute = letzter Punkt)
function homeSicherVerlauf(now, wochen) {
  const n = wochen || 12, ts = [];
  allVocabWords().forEach(w => { const e = lifeVocabEntry(w); if (e && e.d >= LIFE_RUNS_MAX) ts.push(e.dd || 0); });
  const ende = daysAgo(0, now); ende.setHours(23, 59, 59, 999);
  return Array.from({ length: n }, (_, i) => { const t = new Date(ende); t.setDate(t.getDate() - (n - 1 - i) * 7); return { t: t.getTime(), n: ts.filter(x => x <= t.getTime()).length }; });
}
function homeVerlaufSvg(punkte) {
  const W = 240, H = 40, max = Math.max(1, ...punkte.map(p => p.n));
  const xy = punkte.map((p, i) => [Math.round(i / (punkte.length - 1) * (W - 8)) + 4, Math.round(H - 4 - p.n / max * (H - 10))]);
  const fmt = t => new Date(t).toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric' });
  return `<div class="home-verlauf" title="Sichere Vokabeln am Ende jeder Woche (ab dem Tag, an dem ein Wort Wiederholung 5 erreicht hat)"><span class="home-s">Sicher, letzte ${punkte.length} Wochen</span>`
    + `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="Sichere Vokabeln je Woche: ${punkte.map(p => fmt(p.t) + ' ' + p.n).join(', ')}">`
    + `<polyline points="${xy.map(p => p.join(',')).join(' ')}" fill="none" stroke="var(--c-st5)" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`
    + xy.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="${i === xy.length - 1 ? 3 : 1.6}" fill="var(--c-st5)"><title>${fmt(punkte[i].t)}: ${punkte[i].n} sicher</title></circle>`).join('')
    + `</svg><b class="home-verlauf-n" title="heute sicher">${punkte[punkte.length - 1].n}</b></div>`;
}
// Erklärung je Wiederholungsstufe für die Legende: wann man sie frühestens erreicht
function homeStufeInfo(i) {
  if (i === 1) return 'Wiederholung 1: sofort mit der ersten richtigen Antwort';
  const t = LIFE_STEP_DAYS[i - 1];
  return 'Wiederholung ' + i + ': frühestens ' + t + (t === 1 ? ' Tag' : ' Tage') + ' nach Wiederholung ' + (i - 1) + ' mit einer richtigen Antwort'
    + (i === LIFE_RUNS_MAX ? ' – dann gilt das Wort als sicher' : '');
}
// Fortschritt einer Zeile (15.11.): Wiederholung k zählt k/5, sicher = 1 – statt nur „geübt“
function homeFortschritt(l) {
  if (l.anteil) return l.anteil.reduce((a, x, i) => a + x * (i + 1) / LIFE_RUNS_MAX, 0);
  return l.total ? l.stufen.reduce((a, n, i) => a + n * (i + 1), 0) / (LIFE_RUNS_MAX * l.total) : 0;
}
function homeProz(n, total) { if (!total) return '0 %'; const p = n / total * 100; return (p > 0 && p < 1 ? '<1' : Math.round(p)) + ' %'; }
// Summe über alle Sprachstufen (Zeile „Σ“)
function homeLevelSumme(levels) {
  const s = levels.reduce((a, l) => ({ L: 'Gesamt', total: a.total + l.total, sicher: a.sicher + l.sicher, arbeit: a.arbeit + l.arbeit,
    stufen: a.stufen.map((n, i) => n + l.stufen[i]), bereit: a.bereit + (l.bereit || 0), sicherAb: a.sicherAb.concat(l.sicherAb || []) }),
    { L: 'Gesamt', total: 0, sicher: 0, arbeit: 0, stufen: Array(LIFE_RUNS_MAX).fill(0), bereit: 0, sicherAb: [] });
  s.sicherAb.sort((x, y) => x - y);
  return s;
}
// „Wiederholung 5 (sicher): 12 · Wiederholung 4: 3 …“ – nur Wiederholungsstufen mit Wörtern
function homeStufenText(st) { return st.map((n, i) => ({ n, i })).filter(x => x.n).reverse().map(x => 'Wiederholung ' + (x.i + 1) + (x.i + 1 === LIFE_RUNS_MAX ? ' (sicher)' : '') + ': ' + x.n).join(' · '); }
function homeStats() {
  const now = Date.now(), log = loadDaylog();
  let streak = 0; { let d = daysAgo(0); if (!log[dayKey(d)]) d = daysAgo(1); while (log[dayKey(d)]) { streak++; d = daysAgo(1, d); } }
  const faellig = e => e && e.d > 0 && e.d < LIFE_RUNS_MAX && now >= lifeNextDue(e);
  const words = allVocabWords();
  const dueWords = words.filter(w => faellig(lifeVocabEntry(w))).length;
  let dueGrammar = 0; Object.values(loadLifetime().g || {}).forEach(m => Object.values(m || {}).forEach(e => { if (faellig(e)) dueGrammar++; }));
  const week = []; for (let i = 6; i >= 0; i--) { const d = daysAgo(i); week.push({ k: dayKey(d), tag: d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''), n: (log[dayKey(d)] || [0])[0], r: (log[dayKey(d)] || [0, 0])[1] || 0 }); }
  const levels = LV_NAMES.map(L => { const ws = words.filter(w => wordLevel(w) === L); return homeStufenZeile(L, ws.length, ws.map(lifeVocabEntry), now); });
  const today = log[dayKey()] || [0, 0];
  // Vorschau: wie viele Wörter und Grammatikaufgaben an den nächsten Tagen fällig werden (0 = heute später)
  const start = new Date(); start.setHours(0, 0, 0, 0);
  const forecast = Array.from({ length: 8 }, (_, i) => { const d = new Date(start.getTime() + i * 864e5 + 3600e3); return { tag: i === 0 ? 'heute' : i === 1 ? 'morgen' : d.toLocaleDateString('de-DE', { weekday: 'short' }).replace('.', ''), n: 0 }; });
  const vormerken = e => {
    if (!e || !(e.d > 0) || e.d >= LIFE_RUNS_MAX) return;
    const due = lifeNextDue(e); if (due <= now) return;
    const t = new Date(due); t.setHours(0, 0, 0, 0);
    const i = Math.round((t - start) / 864e5); if (i >= 0 && i < forecast.length) forecast[i].n++;
  };
  words.forEach(w => vormerken(lifeVocabEntry(w)));
  Object.values(loadLifetime().g || {}).forEach(m => Object.values(m || {}).forEach(vormerken));
  // Oft falsch: Fehlerzähler ab 2 (sinkt mit jeder richtigen Antwort), noch nicht sicher; die höchsten zuerst
  const hardAll = words.map(w => ({ w, e: lifeVocabEntry(w) })).map(x => Object.assign(x, { f: lifeFehler(x.e) })).filter(x => x.e && x.f >= 2 && (x.e.d || 0) < LIFE_RUNS_MAX)
    .sort((a, b) => b.f - a.f || (b.e.w || 0) - (a.e.w || 0) || (b.e.z || 0) - (a.e.z || 0))
    .map(x => ({ w: x.w, falsch: x.f, richtig: x.e.c }));
  const hard = hardAll.slice(0, 5);
  const weekSum = week.reduce((a, d) => a + d.n, 0), weekRight = week.reduce((a, d) => a + ((log[d.k] || [0, 0])[1] || 0), 0);
  // fällige Vokabeln nach Wiederholungsstufe (1–4)
  const dueStufen = Array(LIFE_RUNS_MAX - 1).fill(0);
  words.forEach(w => { const e = lifeVocabEntry(w); if (faellig(e)) dueStufen[e.d - 1]++; });
  // heute erreicht: neu gelernt (0 → 1) und aufgestiegen (auf Stufe 2 und höher), Vokabeln und Grammatik
  const heute0 = daysAgo(0); heute0.setHours(0, 0, 0, 0);
  const heuteAuf = e => e && e.d > 0 && (e.dd || 0) >= heute0.getTime();
  const gewinn = { neu: 0, auf: 0, gNeu: 0, gAuf: 0 };
  words.forEach(w => { const e = lifeVocabEntry(w); if (heuteAuf(e)) gewinn[e.d === 1 ? 'neu' : 'auf']++; });
  Object.values(loadLifetime().g || {}).forEach(m => Object.values(m || {}).forEach(e => { if (heuteAuf(e)) gewinn[e.d === 1 ? 'gNeu' : 'gAuf']++; }));
  const weekDays = week.filter(d => d.n).length;
  // heute geübt: verschiedene Wörter und Grammatikaufgaben (zuletzt beantwortet ab Mitternacht)
  const heuteTeile = { v: 0, g: 0 };
  words.forEach(w => { const e = lifeVocabEntry(w); if (e && (e.z || 0) >= heute0.getTime()) heuteTeile.v++; });
  Object.values(loadLifetime().g || {}).forEach(m => Object.values(m || {}).forEach(e => { if (e && (e.z || 0) >= heute0.getTime()) heuteTeile.g++; }));
  return { heuteTeile, streak, dueWords, dueGrammar, dueStufen, week, weekSum, weekRight, weekDays, forecast, hard, hardAll, levels, today: { a: today[0], r: today[1] }, gewinn, goal: dayGoal, times: viewTimes(), bookmarks: bookmarkedWords.size };
}
// Startseite → gezielt üben: fällige Wörter bzw. „Oft falsch“ als feste Liste für diese Runde
let homePool = [];
// „Oft falsch“: ab wie vielen Fehlern geübt wird (Schalter auf der Startseite, je Gerät gemerkt)
const HARD_MIN_KEY = 'vokabeltrainer-hard-min', HARD_MINS = [2, 3, 5, 10];
let hardMin = 2;
try { const v = Number(localStorage.getItem(HARD_MIN_KEY)); if (HARD_MINS.includes(v)) hardMin = v; } catch (e) {}
// gewählte Schwelle; liegt sie über dem größten Fehlerzähler, gilt „ab 2×“ (gemerkte Wahl bleibt)
function homeHardMin(all) { return (all || []).some(x => x.falsch >= hardMin) ? hardMin : 2; }
function homeHardList(all) { const m = homeHardMin(all); return (all || []).filter(x => x.falsch >= m); }
function setHardMin(n) {
  if (!HARD_MINS.includes(n)) return;
  hardMin = n; try { localStorage.setItem(HARD_MIN_KEY, String(n)); } catch (e) {}
  renderHome();
  const b = document.querySelector('#home-hard .set-seg button.on'); if (b) b.focus();
}
// „Älteste zuerst“: bei den fälligen Wörtern zuerst die, deren Wartezeit am längsten abgelaufen ist
let homeDueOrder = 'zufall';
// Wiederholen in Portionen (22.11.): „Wiederholen“ nimmt höchstens so viele fällige Wörter, die dringendsten zuerst
// (niedrigste Wiederholungsstufe, dann am längsten fällig); 0 = alle. Je Gerät gemerkt, Standard 100.
const DUE_PORTION_KEY = 'vokabeltrainer-due-portion', DUE_PORTIONS = [0, 50, 100, 200, 500];
let duePortion = 100;
function loadDuePortion() { try { const r = localStorage.getItem(DUE_PORTION_KEY); if (r !== null && DUE_PORTIONS.includes(Number(r))) duePortion = Number(r); } catch (e) {} }
loadDuePortion();
function setDuePortion(v) {
  const n = Number(v); if (!DUE_PORTIONS.includes(n)) return;
  duePortion = n; try { localStorage.setItem(DUE_PORTION_KEY, String(n)); } catch (e) {}
  const sel = document.getElementById('dueportion-select'); if (sel) sel.value = String(n);
  if (appView === 'home') renderHome();
}
function homePortion(n) { return duePortion && n > duePortion ? duePortion : n; }
function homePortionText(n) { return homePortion(n) < n ? fmtN(homePortion(n)) + ' von ' + fmtN(n) : fmtN(n) + ' fällig'; }
function homeStartPool(kind, order, max) {
  homeDueOrder = kind === 'due' && order === 'alt' ? 'alt' : 'zufall';
  const now = Date.now();
  let list;
  if (kind === 'due') {
    const due = allVocabWords().map(w => ({ w, e: lifeVocabEntry(w) })).filter(x => x.e && x.e.d > 0 && x.e.d < LIFE_RUNS_MAX && now >= lifeNextDue(x.e));
    // dringendste zuerst: niedrige Wiederholungsstufe (sonst rutscht ein Wort ganz heraus), dann am längsten fällig;
    // „Älteste zuerst“ nur nach Fälligkeit
    due.sort((a, b) => (order === 'alt' ? 0 : a.e.d - b.e.d) || lifeNextDue(a.e) - lifeNextDue(b.e));
    list = due.slice(0, homePortion(due.length)).map(x => x.w);
  } else list = homeHardList(homeStats().hardAll).map(x => x.w).slice(0, max || undefined);
  if (!list.length) {
    if (kind === 'due' && homeStats().dueGrammar) setAppView('grammar');
    return;
  }
  homePool = list;
  setAppView('vocab');
  activeMain = kind; activeSub = null;
  closeMobileSidebar();
  updateMobileSidebarLabel(kind === 'due' ? 'Fällige Wörter' : 'Oft falsch');
  buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}
// Karten mit role="button": Enter und Leertaste wie ein Klick
function homeKey(e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.currentTarget.click(); } }
// Tagesziel: Einstellungen beim Bereich „Üben“ öffnen
function homeOpenGoal() {
  openSettings();
  settingsUi.tab = 'ueben';
  if (!settingsUi.open.includes('ueben')) settingsUi.open = settingsUi.open.concat('ueben');
  saveSettingsUi(); renderSettingsSections();
  const sel = document.getElementById('daygoal-select');
  if (sel) { sel.value = String(dayGoal); sel.scrollIntoView({ block: 'center' }); sel.focus(); }
}
// Was „Weiterlernen“ als Nächstes öffnet
function homePlanText(s) {
  const last = viewTimes().last;
  try {
    if (last === 'reading') { const t = readingLetzter(); return 'Textverständnis' + (t ? ' · ' + t.titel : ''); }
    if (last === 'grammar' || last === 'listening') {
      const p = last === 'grammar' ? readStoredPanel(GRAMMAR_PANEL_KEY, 'grammarPanel') : readStoredPanel(LISTENING_PANEL_KEY, 'listeningPanel');
      const name = last === 'grammar' ? (p && document.querySelector('#overlay-' + p + ' .overlay-title')) : (p && document.getElementById('lchip-' + p));
      const t = name ? (() => { const c = name.cloneNode(true); c.querySelectorAll('.lvl-badge').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); })() : '';
      return (last === 'grammar' ? 'Grammatik' : 'Hören') + (t ? ' · ' + t.replace(/^\S+ · /, '') : '') + (last === 'grammar' && s.dueGrammar ? ' · ' + s.dueGrammar + ' fällig' : '');
    }
    const name = activeMain === 'all' ? 'Alle Kategorien' : activeMain === 'multi' ? 'Auswahl (' + selectedCats.size + ')' : activeMain === 'bookmarks' ? 'Merkliste'
      : activeMain === 'exam' && levelExam ? 'Abschluss ' + levelExam.level : activeMain === 'session' ? 'Fehler dieser Runde' : activeMain === 'due' ? 'Fällige Wörter' : activeMain === 'hard' ? 'Oft falsch' : activeMain === 'textw' ? 'Wörter aus „' + textPoolTitel + '“'
      : activeMain + (activeSub ? ' · ' + activeSub : '');
    const pool = getPool(), now = Date.now();
    const faellig = pool.filter(w => { const e = lifeVocabEntry(w); return e && e.d > 0 && e.d < LIFE_RUNS_MAX && now >= lifeNextDue(e); }).length;
    const neu = pool.filter(w => !lifeVocabEntry(w)).length;
    const teile = [faellig ? fmtN(faellig) + ' fällig' : '', neu ? fmtN(neu) + ' neu' : ''].filter(Boolean);
    const n = !pool.some(w => !hasCorrectAnswer(w)) ? homeNextCat() : null;
    if (n) return 'Vokabeln · ' + name + ' erledigt – weiter mit ' + n.cat;
    return 'Vokabeln · ' + name + (teile.length ? ': ' + teile.join(', ') : '');
  } catch (e) { return ''; }
}
// „Weiterlernen“: was als Nächstes kommt (Bereich bzw. Auswahl und wie viel darin offen ist)
function homeGoLabel() {
  const last = viewTimes().last;
  try {
    if (last === 'reading') { const t = readingLetzter(); return t ? t.titel : 'Textverständnis'; }
    if (last === 'grammar' || last === 'listening') {
      const p = last === 'grammar' ? readStoredPanel(GRAMMAR_PANEL_KEY, 'grammarPanel') : readStoredPanel(LISTENING_PANEL_KEY, 'listeningPanel');
      const name = last === 'grammar' ? (p && document.querySelector('#overlay-' + p + ' .overlay-title')) : (p && document.getElementById('lchip-' + p));
      const t = name ? (() => { const c = name.cloneNode(true); c.querySelectorAll('.lvl-badge').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); })() : '';
      return (t ? t.replace(/^\S+ · /, '') : (last === 'grammar' ? 'Grammatik' : 'Hören'));
    }
    const name = activeMain === 'all' ? 'Alle Kategorien' : activeMain === 'multi' ? 'Auswahl' : activeMain === 'bookmarks' ? 'Merkliste'
      : activeMain === 'exam' && levelExam ? 'Abschluss ' + levelExam.level : activeMain === 'session' ? 'Fehler der Runde' : activeMain === 'due' ? 'Fällige' : activeMain === 'hard' ? 'Oft falsch' : activeMain === 'textw' ? textPoolTitel
      : (activeSub || activeMain);
    const offen = getPool().filter(w => !hasCorrectAnswer(w)).length;
    if (!offen) { const n = homeNextCat(); if (n) return n.cat + ' · ' + fmtN(n.offen) + ' offen'; }
    return name + ' · ' + (offen ? fmtN(offen) + ' offen' : 'alles erledigt');
  } catch (e) { return ''; }
}
// Frühester Tag, an dem ein Wort sicher (Wiederholung 5) sein kann – bei jeder Wiederholung pünktlich richtig
function homeErsteSicher(now) {
  let best = 0;
  allVocabWords().forEach(w => {
    const e = lifeVocabEntry(w), d = (e && e.d) || 0; if (!d || d >= LIFE_RUNS_MAX) return;
    let t = Math.max(now, lifeNextDue(e));
    for (let k = d + 1; k < LIFE_RUNS_MAX; k++) t += LIFE_STEP_DAYS[k] * LIFE_DAY_MS;
    if (!best || t < best) best = t;
  });
  return best;
}
// Bestwerte aus dem Tagesprotokoll: bester Tag und längste Serie
function homeBestwerte(log) {
  const keys = Object.keys(log).filter(k => (log[k] || [0])[0] > 0).sort();
  let bestK = '', bestN = 0, serie = 0, lang = 0, vor = null;
  keys.forEach(k => {
    const n = log[k][0]; if (n > bestN) { bestN = n; bestK = k; }
    const d = new Date(k + 'T12:00:00');
    serie = vor && Math.round((d - vor) / LIFE_DAY_MS) === 1 ? serie + 1 : 1; vor = d; lang = Math.max(lang, serie);
  });
  return { bestK, bestN, lang };
}
// Vorwoche: Antworten der sieben Tage vor dieser Woche
function homeVorwoche(log) { let n = 0; for (let i = 7; i < 14; i++) n += (log[dayKey(daysAgo(i))] || [0])[0]; return n; }
// Tag der Woche antippen: Antworten, Bereiche und Lernzeit dieses Tags (15.11.)
function homeWeekTag(k) {
  const el = document.getElementById('home-weektag'); if (!el) return;
  if (el.dataset.tag === k && !el.hidden) { el.hidden = true; document.querySelectorAll('.home-week div.gewaehlt').forEach(x => x.classList.remove('gewaehlt')); return; }
  const log = loadDaylog()[k] || [0, 0], d = loadDaystats()[k], t = dayStatTeile(d);
  const name = new Date(k + 'T12:00:00').toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'numeric' });
  el.innerHTML = '<b>' + htmlEsc(name) + ':</b> ' + (log[0] ? fmtN(log[0]) + (log[0] === 1 ? ' Antwort' : ' Antworten') + ', ' + Math.round(log[1] / log[0] * 100) + ' % richtig' : 'nicht geübt')
    + (t.length ? ' · ' + t.map(x => BEREICH_NAME[x.v] + ' ' + fmtN(x.a)).join(', ') : '') + (d && d.ms ? ' · ' + fmtDauer(d.ms) : '');
  el.dataset.tag = k; el.hidden = false;
  document.querySelectorAll('.home-week div').forEach(x => x.classList.toggle('gewaehlt', x.dataset.tag === k));
}
// Startseite: Karte „Diese Woche“ (Balken, Zahlen je Tag, Vorwoche, Bestwerte)
function homeWeekCard(s) {
  const max = Math.max(1, ...s.week.map(d => d.n));
  return `<div class="home-card"><div class="home-k"><i class="ti ti-chart-bar"></i>Diese Woche</div>
      ${s.weekSum ? `<div class="home-week" role="img" aria-label="Antworten der letzten sieben Tage: ${s.week.map(d => d.tag + ' ' + d.n).join(', ')}">${s.week.map((d, i) => `<div class="${d.n ? '' : 'leer'}${i === 6 ? ' heute' : ''}" data-tag="${d.k}" onclick="homeWeekTag('${d.k}')" style="height:${d.n ? Math.max(8, Math.round(d.n / max * 100)) : 6}%" title="${d.tag}: ${d.n ? d.n + (d.n === 1 ? ' Antwort' : ' Antworten') + ' · ' + Math.round(d.r / d.n * 100) + ' % richtig' : 'nicht geübt'}"></div>`).join('')}</div>
      <div class="home-wl">${s.week.map((d, i) => `<span${i === 6 ? ' class="heute"' : ''}>${d.tag}</span>`).join('')}</div>
      <div class="home-wl home-wn" id="home-weeknums">${s.week.map((d, i) => `<span${i === 6 ? ' class="heute"' : ''}>${d.n ? fmtN(d.n) : '–'}</span>`).join('')}</div>
      <div class="home-s" id="home-weeksum">${fmtN(s.weekSum)} ${s.weekSum === 1 ? 'Antwort' : 'Antworten'} · Ø ${fmtN(Math.round(s.weekSum / Math.max(1, s.weekDays)))} je Übungstag (${s.weekDays} von 7) · ${Math.round(s.weekRight / s.weekSum * 100)} % richtig</div>
      ${(() => { const log = loadDaylog(), vw = homeVorwoche(log), b = homeBestwerte(log);
        const vergleich = vw ? `<div class="home-s" id="home-vorwoche">${s.weekSum >= vw ? '+' : '−'}${Math.abs(Math.round((s.weekSum - vw) / vw * 100))} % zur Vorwoche (${fmtN(vw)})</div>` : '';
        const best = b.bestN ? `<div class="home-s home-best" id="home-best"><i class="ti ti-trophy"></i>Bester Tag: ${b.bestK === dayKey() ? 'heute' : new Date(b.bestK + 'T12:00:00').toLocaleDateString('de-DE', { day: 'numeric', month: 'numeric', year: '2-digit' })} (${fmtN(b.bestN)}) · längste Serie: ${b.lang} ${b.lang === 1 ? 'Tag' : 'Tage'}</div>` : '';
        const st = loadDaystats(), ms = s.week.reduce((a, d) => a + ((st[d.k] || {}).ms || 0), 0);
        const zeit = ms ? `<div class="home-s" id="home-weektime"><i class="ti ti-clock"></i>Lernzeit ${fmtDauer(ms)}</div>` : '';
        return zeit + vergleich + best; })()}
      <div class="home-s home-weektag" id="home-weektag" hidden></div>`
      : '<div class="home-s home-empty" id="home-weeksum">Diese Woche noch nichts geübt.</div>'}</div>`;
}
// Startseite in Teilen (Gesamtprüfung 16.11.): renderHome setzt nur noch die Karten zusammen
function homeKopfHtml(s) {
  const h = new Date().getHours();
  const gruss = h < 5 ? 'Доброй ночи!' : h < 11 ? 'Доброе утро!' : h < 18 ? 'Добрый день!' : h < 23 ? 'Добрый вечер!' : 'Доброй ночи!';
  const datum = new Date().toLocaleDateString('de-DE', { weekday: 'long', day: 'numeric', month: 'long' });
  const plan = homePlanText(s), goLabel = homeGoLabel();
  return `<div class="home-hello"><div><h1 lang="ru">${gruss}</h1><p>${htmlEsc(datum)}${s.streak ? ' · <i class="ti ti-flame"></i> ' + s.streak + (s.streak === 1 ? ' Tag' : ' Tage') + ' in Folge geübt' : ''}</p></div>
    <div class="home-go-wrap"><div class="home-go-row">${s.dueWords ? `<button class="home-go-due" id="home-go-due" type="button" onclick="homeStartPool('due')"><i class="ti ti-repeat"></i>Wiederholen<span>· ${homePortionText(s.dueWords)}</span></button>` : ''}<button class="home-go${s.dueWords ? ' home-go-2' : ''}" type="button" onclick="homeContinue()"${goLabel ? ' title="Weiterlernen · ' + htmlEsc(goLabel) + '"' : ''}><i class="ti ti-player-play"></i>Weiterlernen</button></div>
    ${plan || goLabel ? `<div class="home-plan" id="home-plan">${htmlEsc(plan || goLabel)}</div>` : ''}</div></div>
  <div class="home-sync" id="home-sync" role="status" hidden><i class="ti ti-upload"></i><span>Lernstand noch nicht auf GitHub gespeichert</span><button type="button" onclick="ghSync()">Jetzt speichern</button></div>`;
}
function homeDueCard(s) {
  const due = s.dueWords + s.dueGrammar, naechste = s.forecast.find(d => d.n);
      const fmax = Math.max(1, ...s.forecast.map(d => d.n)), dsum = s.dueStufen.reduce((a, b) => a + b, 0);
      let rdue = []; try { rdue = readingFaellig(); } catch (e) {}
      const rsum = rdue.reduce((a, x) => a + x.n, 0);
      const vorschau = s.forecast.some(d => d.n) ? `<div class="home-fc" id="home-forecast" role="img" aria-label="Fällig in den kommenden Tagen: ${s.forecast.map((d, i) => (i === 0 ? 'später heute' : d.tag) + ' ' + d.n).join(', ')}">
        <div class="home-fc-bars">${s.forecast.map((d, i) => `<div title="${i === 0 ? 'kommen im Lauf des Tages noch dazu' : d.tag}: ${i === 0 ? '+' : ''}${d.n} fällig"><small>${d.n ? (i === 0 ? '+' : '') + fmtN(d.n) : ''}</small><span class="${d.n ? '' : 'leer'}" style="height:${d.n ? Math.max(10, Math.round(d.n / fmax * 100)) : 6}%"></span></div>`).join('')}</div>
        <div class="home-wl">${s.forecast.map((d, i) => `<span${i === 0 ? ' title="kommen im Lauf des Tages noch dazu (die schon fälligen stehen oben)"' : ''}>${i === 0 ? '<span class="home-lang">noch </span>heute' : d.tag}</span>`).join('')}</div></div>` : '';
      const stufenBalken = dsum ? `<div class="home-t home-due-st" role="img" aria-label="Fällige nach Wiederholungsstufe: ${s.dueStufen.map((n, i) => 'Wiederholung ' + (i + 1) + ' ' + n).join(', ')}">${s.dueStufen.map((n, i) => n ? `<span class="s${i + 1}" style="width:${n / dsum * 100}%" title="Wiederholung ${i + 1}: ${n} fällig – mit einer richtigen Antwort auf Wiederholung ${i + 2}"></span>` : '').join('')}</div>
        <div class="home-s home-due-st-t" title="fällig je Wiederholungsstufe">${s.dueStufen.map((n, i) => n ? '<span class="home-due-st-i" title="Wiederholung ' + (i + 1) + '"><span class="home-lg s' + (i + 1) + '"></span>' + (i + 1) + ' <b>' + fmtN(n) + '</b></span>' : '').filter(Boolean).join('')}</div>` : '';
      return `<div class="home-card home-pair" id="home-due"${due ? ' onclick="if (!event.target.closest(\'button\')) homeStartPool(\'due\')"' : ''}><div class="home-k"><i class="ti ti-repeat"></i>Fällig<span class="home-lang"> zur Wiederholung</span></div>
      <div class="home-big home-warm">${fmtN(s.dueWords)} <small>${s.dueWords === 1 ? 'Wort' : 'Wörter'}</small></div>
      <div class="home-s">${s.dueGrammar ? 'dazu ' + fmtN(s.dueGrammar) + (s.dueGrammar === 1 ? ' Grammatikaufgabe' : ' Grammatikaufgaben') : ''}${rsum ? (s.dueGrammar ? ' · ' : due ? 'dazu ' : '') + fmtN(rsum) + (rsum === 1 ? ' Satz' : ' Sätze') + ' aus Texten' + (due ? '' : ' zum Wiederholen') : ''}${!due && !rsum ? (naechste ? 'Nächste: ' + (naechste === s.forecast[0] ? 'später heute' : naechste.tag) + ' · ' + naechste.n : 'Noch nichts in Wiederholung') : ''}</div>
      ${stufenBalken}
      ${due || rsum ? `<div class="home-due-btns">${s.dueWords ? `<button type="button" class="home-btn" onclick="homeStartPool('due')" aria-label="Fällige wiederholen: ${homePortionText(s.dueWords)}"${homePortion(s.dueWords) < s.dueWords ? ` title="Die ${fmtN(homePortion(s.dueWords))} dringendsten zuerst – Portion unter Einstellungen → Üben"` : ''}><i class="ti ti-player-play"></i>Wiederholen${homePortion(s.dueWords) < s.dueWords ? ' <small>' + fmtN(homePortion(s.dueWords)) + '</small>' : ''}</button><button type="button" class="home-btn home-btn-2" onclick="homeStartPool('due', 'alt')" title="Zuerst die Wörter, deren Wartezeit am längsten abgelaufen ist"><i class="ti ti-clock"></i>Älteste zuerst</button>` : ''}${s.dueGrammar ? `<button type="button" class="home-btn home-btn-2" id="home-gram-due" onclick="homeGrammarDue()" title="Öffnet das Grammatikwerkzeug mit den meisten fälligen Aufgaben"><i class="ti ti-book-2"></i>Grammatik wiederholen</button>` : ''}${rsum ? `<button type="button" class="home-btn home-btn-2" id="home-read-due" onclick="homeReadingDue()" title="Nicht gewusste Sätze aus „${htmlEsc(rdue[0].t.titel)}“, zuletzt vor mindestens ${READ_WIEDERHOLEN_TAGE} Tagen gelesen"><i class="ti ti-book"></i>Sätze wiederholen</button>` : ''}</div>` : ''}
      ${vorschau}</div>`;
}
function homeTodayCard(s) {
  const ziel = s.goal > 0 ? Math.min(100, Math.round(s.today.a / s.goal * 100)) : 0;
  // Ring direkt neben der Zahl, Inhalt oben (22.11.) – vorher stand der Ring mittig mit viel Leerraum daneben
  return `<div class="home-card home-pair home-click" id="home-today" role="button" tabindex="0" onclick="homeOpenGoal()" onkeydown="homeKey(event)" title="${s.goal ? 'Tagesziel ändern' : 'Tagesziel festlegen'}">
      <div class="home-k"><i class="ti ti-target-arrow"></i>Heute</div><div class="home-today-body"><div class="home-today-top">${s.goal > 0 ? `<div class="home-ring${s.today.a >= s.goal ? ' voll' : ''}" style="--p:${ziel}%" role="img" aria-label="${s.today.a} von ${s.goal}"><span>${s.today.a >= s.goal ? '<i class="ti ti-check"></i>' : ziel + ' %'}</span></div>` : ''}<div><div class="home-big">${fmtN(s.today.a)} <small>${s.goal > 0 ? (s.today.a >= s.goal ? (s.today.a >= 2 * s.goal ? (s.today.a / s.goal).toLocaleString('de-DE', { maximumFractionDigits: 1 }) + ' × Tagesziel ✓' : 'von ' + fmtN(s.goal) + ' ✓') : 'von ' + fmtN(s.goal)) : (s.today.a === 1 ? 'Antwort' : 'Antworten')}</small></div>
      <div class="home-s">${fmtN(s.today.r)} richtig · ${fmtN(s.today.a - s.today.r)} falsch</div></div></div>
      ${(() => { const h = s.heuteTeile; const sum = h.v + h.g; if (!sum) return '';
        return `<div class="home-split" id="home-split" title="heute geübte verschiedene Wörter und Grammatikaufgaben"><div class="home-split-bar"><span class="v" style="width:${h.v / sum * 100}%"></span><span class="g" style="width:${h.g / sum * 100}%"></span></div>
        <div class="home-s"><span class="home-split-dot v"></span>${fmtN(h.v)} ${h.v === 1 ? 'Wort' : 'Wörter'} · <span class="home-split-dot g"></span>${fmtN(h.g)} ${h.g === 1 ? 'Grammatikaufgabe' : 'Grammatikaufgaben'}</div></div>`; })()}
      ${(() => { const d = loadDaystats()[dayKey()], t = dayStatTeile(d); if (!t.length) return '';
        return `<div class="home-s home-bereiche" id="home-bereiche" title="Antworten heute je Bereich (richtig/gesamt)">${t.map(x => `<span><b>${BEREICH_NAME[x.v]}</b> ${fmtN(x.r)}/${fmtN(x.a)}</span>`).join('')}<span class="home-zeit"><i class="ti ti-clock"></i>${fmtDauer(d.ms)}</span></div>`; })()}
      ${s.gewinn.neu + s.gewinn.auf + s.gewinn.gNeu + s.gewinn.gAuf ? `<div class="home-s home-gewinn" id="home-gewinn"><i class="ti ti-chart-line"></i>${[s.gewinn.neu ? s.gewinn.neu + ' neu gelernt' : '', s.gewinn.auf ? s.gewinn.auf + ' aufgestiegen' : '', s.gewinn.gNeu + s.gewinn.gAuf ? 'Grammatik ' + (s.gewinn.gNeu + s.gewinn.gAuf) : ''].filter(Boolean).join(' · ')}</div>` : ''}
      ${s.goal > 0 && s.today.a >= 2 * s.goal && DAY_GOALS.some(n => n > s.goal) ? `<div class="home-goal-pick" id="home-goal-up" role="group" aria-label="Höheres Tagesziel wählen"><span class="home-s">Höheres Ziel:</span>${DAY_GOALS.filter(n => n > s.goal).slice(0, 3).map(n => `<button type="button" onclick="event.stopPropagation(); setDayGoal(${n})">${n}</button>`).join('')}</div>` : ''}
      ${s.goal > 0 ? '' : `<div class="home-goal-pick" role="group" aria-label="Tagesziel festlegen"><span class="home-s">Tagesziel:</span>${DAY_GOALS.map(n => `<button type="button" onclick="event.stopPropagation(); setDayGoal(${n})">${n}</button>`).join('')}</div>`}</div></div>`;
}
function homeStandCards(s) {
     const summe = homeLevelSumme(s.levels), gram = homeGrammarRows(Date.now()), gsum = homeLevelSumme(gram); gsum.anteil = homeGrammarSumAnteil(Date.now());
      return `<div class="home-card home-wide" id="home-stufen"><div class="home-k"><i class="ti ti-school"></i>Stand je Sprachstufe<span class="home-legend">Wiederholung${[1, 2, 3, 4, 5].map(i => `<span class="home-lgi" tabindex="0" data-st="${i}" title="${homeStufeInfo(i)}"><span class="home-lg s${i}"></span>${i === 5 ? '5 sicher' : i}</span>`).join('')}</span></div>
      <div class="home-lv">${homeStufenRows([...s.levels, summe], { id: 'lv', klick: 'openLevelOverview', klickText: 'Stufenübersicht' })}</div>
      <div class="home-s home-lv-sum">${fmtN(summe.total)} Vokabeln insgesamt · ${fmtN(summe.sicher)} sicher · ${fmtN(summe.arbeit)} in Wiederholung · ${fmtN(summe.total - summe.sicher - summe.arbeit)} noch nicht geübt${summe.bereit ? ' · ' + fmtN(summe.bereit) + ' heute aufstiegsbereit' : ''}${summe.sicherAb.length ? ' · ' + homeSicherAbText(summe.sicherAb) : ''}</div>
      ${(() => { const v = homeSicherVerlauf(Date.now()); if (v.some(p => p.n)) return homeVerlaufSvg(v); if (summe.sicherAb.length) return ''; const t = homeErsteSicher(Date.now());
        return t ? `<div class="home-s home-erste-sicher" id="home-erste-sicher"><i class="ti ti-flag"></i>Erste sichere Wörter frühestens am ${new Date(t).toLocaleDateString('de-DE', { weekday: 'short', day: 'numeric', month: 'numeric' }).replace(',', '')}</div>` : ''; })()}
      ${(() => { const z = levelZiel(s.levels); return `<div class="home-lv-actions"><button type="button" class="home-btn" id="home-lv-ueben" onclick="practiceLevel('${z.l}')" title="${htmlEsc('Ziel ' + z.l + ': ' + z.warum)}"><i class="ti ti-player-play"></i>Wörter bis ${z.l} üben</button></div>`; })()}</div>
      <div class="home-card home-wide" id="home-gstufen"><div class="home-k"><i class="ti ti-book"></i>Stand Grammatik</div>
      <div class="home-lv">${homeStufenRows([...gram, gsum], { id: 'gr', wort: ['Aufgabe', 'Aufgaben'] })}</div>
      <div class="home-s home-lv-sum">${fmtN(gsum.total)} Grammatikaufgaben · ${fmtN(gsum.sicher)} sicher · ${fmtN(gsum.arbeit)} in Wiederholung · ${fmtN(gsum.total - gsum.sicher - gsum.arbeit)} noch nicht geübt${gsum.bereit ? ' · ' + fmtN(gsum.bereit) + ' heute aufstiegsbereit' : ''}</div>
      ${homeGrammarHeuteHtml()}
      <div class="home-s">Prozent: Fortschritt über die Wiederholungsstufen, Durchschnitt der Werkzeuge – jedes zählt gleich viel. Ein Klick auf einen Bereich zeigt die Werkzeuge einzeln.</div></div>`; 
}
function homeHardCard(s) {
  return `${(() => { const gh = Object.values(homeGrammarTools()).flatMap(x => x.hard).sort((a, b) => b.f - a.f); s.gHard = gh; return ''; })()}
    ${s.hardAll.length || s.gHard.length ? (() => {
      const liste = homeHardList(s.hardAll), mehr = liste.length - 5, eff = homeHardMin(s.hardAll);
      const gram = s.gHard.length ? `<div class="home-hard-g" id="home-hard-g"><div class="home-s home-hard-g-k">Grammatik</div><div class="home-hard-g-rows">${s.gHard.slice(0, 5).map(x => `<button type="button" class="home-hard-g-row" onclick="homeOpenTool('${x.t}')" title="${htmlEsc(homeToolName(x.t))} öffnen">${(() => { const t = homeGrammarTaskText(x.id); return `<b lang="${/[а-яё]/i.test(t) ? 'ru' : 'de'}">${htmlEsc(t)}</b>`; })()}<span>${htmlEsc(homeToolName(x.t))}</span><small>${x.f}× falsch</small></button>`).join('')}</div>${s.gHard.length > 5 ? `<div class="home-s home-hard-mehr">und ${s.gHard.length - 5} weitere</div>` : ''}<div class="home-hard-sw"><button type="button" class="home-btn" id="home-hard-g-btn" onclick="homeGrammarHard()" title="Öffnet das Grammatikwerkzeug mit den meisten oft falschen Aufgaben"><i class="ti ti-player-play"></i>Grammatikfehler üben</button></div></div>` : '';
      if (!s.hardAll.length) return `<div class="home-card" id="home-hard"><div class="home-k"><i class="ti ti-circle-x"></i>Oft falsch</div>${gram}</div>`;
      return `<div class="home-card" id="home-hard"><div class="home-k"><i class="ti ti-circle-x"></i>Oft falsch</div>
      <div class="home-hard">${liste.slice(0, 5).map(x => { const fa = x.falsch >= 10 ? topFehlantwort(x.w) : null;
        return `<div><b lang="ru">${htmlEsc(x.w.ru)}</b><span>${htmlEsc((x.w.de || [])[0] || '')}${fa ? `<em class="home-hard-fa" title="deine häufigste falsche Antwort (${fa.n}×)">oft: „<span lang="${/[а-яё]/i.test(fa.a) ? 'ru' : 'de'}">${htmlEsc(fa.a)}</span>“</em>` : ''}</span><small title="Fehlerzähler: +1 bei falsch, −1 bei richtig">${x.falsch}× falsch</small></div>`; }).join('')}</div>
      ${mehr > 0 ? `<div class="home-s home-hard-mehr">und ${mehr} ${mehr === 1 ? 'weiteres' : 'weitere'}</div>` : ''}
      <div class="home-hard-sw"><div class="set-seg" role="group" aria-label="Wörter üben ab so vielen Fehlern">${HARD_MINS.map(n => { const k = s.hardAll.filter(x => x.falsch >= n).length; return `<button type="button" class="${n === eff ? 'on' : ''}" aria-pressed="${n === eff}" ${k ? '' : 'disabled'} onclick="setHardMin(${n})" title="${k} ${k === 1 ? 'Wort' : 'Wörter'} mit mindestens ${n} Fehlern">ab ${n}× <small>${k}</small></button>`; }).join('')}</div>
      <button type="button" class="home-btn" onclick="homeStartPool('hard')"><i class="ti ti-player-play"></i>${liste.length === 1 ? 'Dieses Wort' : 'Alle ' + liste.length} üben</button>${liste.length > 5 ? `<button type="button" class="home-btn home-btn-2" id="home-hard-top5" onclick="homeStartPool('hard', null, 5)" title="Nur die fünf Wörter mit den meisten Fehlern"><i class="ti ti-player-play"></i>Top 5 üben</button>` : ''}</div>${gram}</div>`;
    })() : ''}`;
}
function homeZuletztCard(s) {
  const ansicht = { vocab: ['ti-cards', 'Vokabeln'], grammar: ['ti-book-2', 'Grammatik'], listening: ['ti-headphones', 'Hören'], reading: ['ti-book', 'Textverständnis'] };
  const panelName = v => {
    try {
      const text = el => { if (!el) return ''; const c = el.cloneNode(true); c.querySelectorAll('.lvl-badge').forEach(x => x.remove()); return c.textContent.replace(/\s+/g, ' ').trim(); };
      if (v === 'grammar') { const p = readStoredPanel(GRAMMAR_PANEL_KEY, 'grammarPanel'); return text(p && document.querySelector('#overlay-' + p + ' .overlay-title')); }
      if (v === 'listening') { const p = readStoredPanel(LISTENING_PANEL_KEY, 'listeningPanel'); return text(p && document.getElementById('lchip-' + p)); }
      if (v === 'reading') { const t = readingLetzter(); return t ? t.titel : ''; }
    } catch (e) {}
    return '';
  };
  const zuletzt = LERN_ANSICHTEN.filter(v => s.times[v]).sort((a, b) => s.times[b] - s.times[a]);
  return `<div class="home-card home-full" id="home-zuletzt"><div class="home-k"><i class="ti ti-history"></i>Zuletzt geübt</div><div class="home-res">
      ${zuletzt.map(v => { const tag = dayKey(new Date(s.times[v])), d = (loadDaystats()[tag] || {})[v];
        const wann = tag === dayKey() ? new Date(s.times[v]).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) : homeRelDay(s.times[v]);
        const menge = d ? `<em class="home-res-n">${fmtN(d[0])} ${d[0] === 1 ? 'Antwort' : 'Antworten'} · ${fmtN(d[1])} richtig</em>` : '';
        return `<button type="button" onclick="setAppView('${v}')" title="Dort weitermachen, wo du aufgehört hast"><i class="ti ${ansicht[v][0]}"></i><span>${ansicht[v][1]}${panelName(v) ? ' · ' + htmlEsc(panelName(v).replace(/^\S+ · /, '')) : ''}${menge}</span><small>${wann}</small></button>`; }).join('') || '<div class="home-s">Noch nichts geübt – los geht’s mit „Weiterlernen“.</div>'}
      ${s.bookmarks ? `<button type="button" onclick="setAppView('vocab'); selectMainCat('bookmarks')"><i class="ti ti-bookmark"></i><span>Merkliste · ${s.bookmarks}</span><small></small></button>` : ''}</div></div>`;
}
function renderHome() {
  const el = document.getElementById('home-view'); if (!el) return;
  const s = homeStats();
  el.innerHTML = `
  ${homeKopfHtml(s)}
  <div class="home-grid">
    ${homeDueCard(s)}
    ${homeTodayCard(s)}
    ${homeWeekCard(s)}
    ${homeStandCards(s)}
    ${homeHardCard(s)}
    ${homeZuletztCard(s)}
  </div>`;
  try { if (typeof ghUpdateIndicator === 'function') ghUpdateIndicator(); } catch (e) {}
}
// ── Mehrere Tabs: Lernstand aus dem anderen Tab übernehmen, bevor hier weitergeschrieben wird ──
window.addEventListener('storage', e => {
  if (!e.key || e.storageArea !== localStorage) return;
  try {
    // Hat dieser Tab noch ungeschriebene Antworten für denselben Schlüssel, werden beide Stände
    // zusammengeführt (je Eintrag das Höhere) – so geht in keinem der beiden Tabs etwas verloren.
    if (pendingSaves.has(e.key) && e.newValue != null && [scoresKeyFor(scoresDir), GRAMMAR_SRS_KEY, LIFETIME_KEY, DAYLOG_KEY].includes(e.key)) {
      const ours = JSON.stringify(e.key === LIFETIME_KEY ? lifetime : e.key === GRAMMAR_SRS_KEY ? grammarSrs : e.key === DAYLOG_KEY ? daylogMem : scores);
      pendingSaves.delete(e.key);
      const merged = e.key === DAYLOG_KEY ? mergeDaylog(e.newValue, ours) : mergeBackupValue(e.key, e.newValue, ours);
      if (merged != null) localStorage.setItem(e.key, merged);
    }
    if (e.key === DAYLOG_KEY) { daylogMem = null; return; }
    if (e.key === scoresKeyFor(scoresDir)) {
      Object.keys(scores).forEach(k => delete scores[k]);
      Object.assign(scores, loadScores());
    } else if (e.key === GRAMMAR_SRS_KEY) {
      grammarSrs = null; loadGrammarSrs();
    } else if (e.key === LIFETIME_KEY) {
      lifetime = null; loadLifetime();
    } else if (e.key === BOOKMARKS_STORAGE_KEY) {
      bookmarkedWords = loadBookmarks();
    } else return;
    updateProgress();
    if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress();
  } catch (err) {}
});
// ── Stufe abschließen ──────────────────────────────────────────
// Ein Durchgang über alle Wörter einer Stufe; gezählt wird nur der erste Versuch je Wort.
// Bestanden ab 90 % – dann steht die Stufe mit Datum im Gesamtstand (lifetime.lv).
const LEVEL_EXAM_KEY = 'vokabeltrainer-level-exam';
const LEVEL_EXAM_PASS = 0.9;
let levelExam = null;   // { level, first: { ru: true/false }, start }
try {
  const x = JSON.parse(localStorage.getItem(LEVEL_EXAM_KEY) || 'null');
  if (x && LV_NAMES.includes(x.level) && x.first && typeof x.first === 'object' && !Array.isArray(x.first)) {
    const first = {}; Object.keys(x.first).forEach(k => { first[k] = x.first[k] === true; });
    levelExam = { level: x.level, first, start: Number(x.start) || Date.now() };
  }
} catch (e) {}
function saveLevelExam() {
  try { if (levelExam) localStorage.setItem(LEVEL_EXAM_KEY, JSON.stringify(levelExam)); else localStorage.removeItem(LEVEL_EXAM_KEY); } catch (e) {}
}
function examNote(key, ok) {
  if (activeMain !== 'exam' || !levelExam || key in levelExam.first) return;
  levelExam.first[key] = !!ok;
  saveLevelExam();
}
function lifeVocab(key, ok, box) { lifeNote(loadLifetime().v, key, ok, box); }
function lifeGrammar(tool, id, ok, box) { const g = loadLifetime().g; lifeNote(g[tool] || (g[tool] = {}), id, ok, box); }
// für „Bewertung zurücknehmen“: Eintrag sichern und wiederherstellen
function lifeSnap(map, id) { return map[id] ? JSON.parse(JSON.stringify(map[id])) : null; }
function lifeRestore(map, id, snap) { if (snap) map[id] = snap; else delete map[id]; saveLifetime(); }
function lifeVocabEntry(w) { return loadLifetime().v[getKey(w)] || null; }
function everLearned(w) { const e = lifeVocabEntry(w); return !!(e && e.l); }
// Gesamtstand der Grammatik in der Form des Übungsstands (gelernt = einmal richtig)
function lifetimeAsSrs() {
  const out = {};
  Object.entries(loadLifetime().g).forEach(([tool, m]) => {
    out[tool] = {};
    Object.entries(m).forEach(([id, e]) => { out[tool][id] = { correct: e.l ? Math.max(1, e.c || 1) : 0 }; });
  });
  return out;
}
function loadScores(key) {
  try {
    const raw = localStorage.getItem(stateNewKey(key || scoresKeyFor(scoresDir)));
    if (!raw) return {};
    const parsed = unpackState('srs', raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      console.warn('Sprachtool: gespeicherter Fortschritt hat unerwartetes Format, wird ignoriert.');
      return {};
    }
    const clean = {};
    Object.keys(parsed).forEach(key => {
      const entry = parsed[key];
      if (!entry || typeof entry !== 'object') return;
      const num = (v, fallback) => (typeof v === 'number' && Number.isFinite(v)) ? v : fallback;
      const now = Date.now();
      let box = num(entry.box, 0);
      box = Math.min(SRS_MAX_BOX, Math.max(0, Math.round(box)));
      clean[key] = {
        correct: Math.max(0, Math.round(num(entry.correct, 0))),
        wrong: Math.max(0, Math.round(num(entry.wrong, 0))),
        box,
        lastSeen: num(entry.lastSeen, now),
      };
    });
    return clean;
  } catch (e) {
    console.warn('Sprachtool: gespeicherter Fortschritt konnte nicht gelesen werden, starte ohne.', e);
    return {};
  }
}
function saveScores() {
  const key = scoresKeyFor(scoresDir);   // Richtungswechsel speichert vorher sofort (switchScoresDir)
  deferSave(key, () => storeState(key, scores));
}
// Ein Klick setzt den Übungsstand von Vokabeln und Grammatik zurück (alles wieder offen).
// Der Gesamtstand bleibt.
function resetProgress() { doResetProgress('all'); }
// Taste + (auch auf dem Ziffernblock): einfaches Zurücksetzen. Nicht in Eingabefeldern (ein vertipptes
// „+“ löschte sonst den Übungsstand – Gesamtprüfung 16.11.), nicht mit Strg/⌘ (Zoom)
// und nicht, solange ein Dialog offen ist.
document.addEventListener('keydown', e => {
  if (e.key !== '+' || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  if (document.querySelector('.overlay.open')) return;
  const t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable)) return;
  e.preventDefault();
  resetProgress();
});
// scope: 'vocab' | 'grammar' | 'all'
function doResetProgress(scope) {
  flipUndo = null;   // nach dem Zurücksetzen gibt es nichts mehr zurückzunehmen
  loadLifetime();   // Gesamtstand vor dem Löschen sicher aufbauen
  if (scope === 'vocab' || scope === 'all') {
    Object.keys(scores).forEach(k => delete scores[k]);
    saveScores();
    // auch die andere Richtung
    try { storeState(scoresKeyFor(scoresDir === 'de-ru' ? 'ru-de' : 'de-ru'), {}); } catch (e) {}
  }
  if (scope === 'grammar' || scope === 'all') {
    grammarSrs = {};
    saveGrammarSrs();
  }
  if (scope === 'vocab' || scope === 'all') noteReset('v');
  if (scope === 'grammar' || scope === 'all') noteReset('g');
  flushSaves();   // Zurücksetzen sofort festschreiben
  afterProgressChange();
  ghAfterReset();
}
// Anzeigen nach dem Zurücksetzen auffrischen
function afterProgressChange() {
  // Die laufende Runde (Zähler + Fehlerliste) bleibt absichtlich stehen.
  updateProgress();
  if (document.getElementById('overlay-vocab').classList.contains('open')) {
    vocabListPool = getPool();
    renderVocabTable();
  }
  nextWord();
  if (typeof updateGrammarTileProgress === 'function') updateGrammarTileProgress();
  if (typeof updateHearquizInfo === 'function' && hqState && hqState.pool) updateHearquizInfo();
}

// Zusammengelegte Karten (MERGED_CARDS): Einzelkarten-Schlüssel in die Karte falten – beim Start und für jede eingelesene
// Sicherung bzw. lernstand.json (foldStateData in mergeAllFromBackup). Gibt es die Karte noch nicht, werden die Einzelkarten
// zusammengezählt (getrennte Verläufe, z. B. alte Sicherung); gibt es sie schon, ist ein Einzelkarten-Eintrag eine alte Kopie
// und wird wie beim Abgleich zusammengeführt (das Höhere, Fehlerzähler bleibt). Vorher wurde auch dann addiert und der
// Fehlerzähler ging verloren: kam der alte Eintrag über lernstand.json bei jedem Öffnen zurück, stieg „Oft falsch“ um 1 (1.12.2026).
function foldMergedCards(m, art) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return false;
  const n = v => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? x : 0; };
  const summe = art === 'life'
    ? (a, b) => ({ c: n(a.c) + n(b.c), w: n(a.w) + n(b.w), mb: Math.max(n(a.mb), n(b.mb)),
        l: n(a.l) && n(b.l) ? Math.min(n(a.l), n(b.l)) : (n(a.l) || n(b.l)), d: Math.max(n(a.d), n(b.d)), dd: Math.max(n(a.dd), n(b.dd)),
        z: Math.max(n(a.z), n(b.z)), dw: Math.max(n(a.dw), n(b.dw)), f: lifeFehler(cleanLifeEntry(a)) + lifeFehler(cleanLifeEntry(b)) })
    : (a, b) => ({ correct: n(a.correct) + n(b.correct), wrong: n(a.wrong) + n(b.wrong), box: Math.max(n(a.box), n(b.box)), lastSeen: Math.max(n(a.lastSeen), n(b.lastSeen)) });
  const zusammen = art === 'life' ? mergeLifeEntry : mergeSrsEntry;
  let ch = false;
  Object.entries(MERGED_CARDS).forEach(([ru, parts]) => {
    const da = parts.filter(pt => m[pt] && typeof m[pt] === 'object');
    if (!da.length) return;
    if (m[ru] && typeof m[ru] === 'object') da.forEach(pt => { const e = zusammen(m[ru], m[pt]); if (e) m[ru] = e; });
    else m[ru] = da.map(pt => m[pt]).reduce((a, b) => summe(a, b));
    da.forEach(pt => { delete m[pt]; });
    ch = true;
  });
  return ch;
}
function foldMergedBookmarks(o) {
  if (!Array.isArray(o)) return false;
  let ch = false;
  o.forEach((r, i) => { const hit = Object.entries(MERGED_CARDS).find(([, parts]) => parts.includes(r)); if (hit) { o[i] = hit[0]; ch = true; } });
  if (ch) { const u = [...new Set(o)]; o.length = 0; o.push(...u); }
  return ch;
}
// Lernstand-Teile (Übungsstand, Hörquiz im Grammatik-Lernstand, Gesamtstand) eines Objekts falten
const FOLD_TEILE = {
  srs: o => foldMergedCards(o, 'srs'),
  grammar: o => Object.keys(o).filter(t => t.startsWith('hearquiz')).map(t => foldMergedCards(o[t], 'srs')).some(Boolean),
  life: o => [foldMergedCards(o.v, 'life'), ...Object.keys(o.g || {}).filter(t => t.startsWith('hearquiz')).map(t => foldMergedCards(o.g[t], 'life'))].some(Boolean)
};
// Sicherung bzw. lernstand.json (Schlüssel → Text, schon mit normalizeStateData): Einzelkarten falten
function foldStateData(data) {
  const out = Object.assign({}, data);
  [SCORES_STORAGE_KEY, SCORES_DE_RU_KEY, GRAMMAR_SRS_KEY, LIFETIME_KEY].forEach(k => {
    if (typeof out[k] !== 'string') return;
    const art = stateKind(k), o = unpackState(art, out[k]);
    if (o && typeof o === 'object' && !Array.isArray(o) && FOLD_TEILE[art](o)) out[k] = packState(art, o);
  });
  if (typeof out['vokabeltrainer-bookmarks'] === 'string') {
    try { const o = JSON.parse(out['vokabeltrainer-bookmarks']); if (foldMergedBookmarks(o)) out['vokabeltrainer-bookmarks'] = JSON.stringify(o); } catch (e) {}
  }
  return out;
}
const scores = loadScores();
(function migrateMergedCards() {
  const raw = (k, f) => { try { const st = stateKind(k), o = st ? loadState(k) : JSON.parse(localStorage.getItem(k) || 'null'); if (o && f(o)) { if (st) storeState(k, o); else localStorage.setItem(k, JSON.stringify(o)); } } catch (e) {} };
  if (foldMergedCards(scores, 'srs')) saveScores();
  raw(scoresKeyFor(scoresDir === 'de-ru' ? 'ru-de' : 'de-ru'), FOLD_TEILE.srs);
  raw(GRAMMAR_SRS_KEY, o => typeof o === 'object' && !Array.isArray(o) && FOLD_TEILE.grammar(o));
  raw(LIFETIME_KEY, o => typeof o === 'object' && !Array.isArray(o) && FOLD_TEILE.life(o));
  raw('vokabeltrainer-bookmarks', foldMergedBookmarks);
})();
// Einmalig (8.11.): Umformen – Vergangenheit je Verb statt je Person („он + делать:Vergangenheit“ → „past:делать“),
// Futur unter eigenen Schlüssel „transform:future“ (zählt nicht mehr)
(function migrateTransformIds() {
  const n = v => { const x = Number(v); return Number.isFinite(x) && x >= 0 ? x : 0; };
  const srs = (a, b) => ({ correct: n(a.correct) + n(b.correct), wrong: n(a.wrong) + n(b.wrong), box: Math.max(n(a.box), n(b.box)), lastSeen: Math.max(n(a.lastSeen), n(b.lastSeen)) });
  const life = (a, b) => ({ c: n(a.c) + n(b.c), w: n(a.w) + n(b.w), mb: Math.max(n(a.mb), n(b.mb)),
    l: n(a.l) && n(b.l) ? Math.min(n(a.l), n(b.l)) : (n(a.l) || n(b.l)), d: Math.max(n(a.d), n(b.d)), dd: Math.max(n(a.dd), n(b.dd)), lr: Math.max(n(a.lr), n(b.lr)), z: Math.max(n(a.z), n(b.z)), dw: Math.max(n(a.dw), n(b.dw)) });
  const fix = (o, fn) => {
    const m = o && o.transform; if (!m || typeof m !== 'object') return false;
    let ch = false;
    Object.keys(m).forEach(id => {
      const e = m[id]; if (!e || typeof e !== 'object') return;
      const past = id.match(/^(?:он|она|они) \+ (.+):Vergangenheit$/);
      if (past) { const u = 'past:' + past[1]; m[u] = m[u] ? fn(m[u], e) : e; delete m[id]; ch = true; }
      else if (/:Futur \(unvollendet\)$/.test(id)) { o['transform:future'] = o['transform:future'] || {}; o['transform:future'][id] = e; delete m[id]; ch = true; }
    });
    return ch;
  };
  try { const o = loadState(GRAMMAR_SRS_KEY); if (o && typeof o === 'object' && fix(o, srs)) storeState(GRAMMAR_SRS_KEY, o); } catch (e) {}
  try { const o = loadState(LIFETIME_KEY); if (o && typeof o === 'object' && o.g && fix(o.g, life)) storeState(LIFETIME_KEY, o); } catch (e) {}
})();
// Richtung wechseln: den Übungsstand der anderen Richtung einsetzen
function switchScoresDir(dir) {
  if (dir === scoresDir) return;
  saveScores(); flushSaves();
  Object.keys(scores).forEach(k => delete scores[k]);
  scoresDir = dir;
  Object.assign(scores, loadScores());
}

// ── Persönliche Merkliste ─────────────────────────────────────
const BOOKMARKS_STORAGE_KEY = 'vokabeltrainer-bookmarks';
function loadBookmarks() {
  try {
    const raw = localStorage.getItem(BOOKMARKS_STORAGE_KEY);
    const arr = raw ? JSON.parse(raw) : [];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch (e) { console.warn('Sprachtool: Merkliste konnte nicht geladen werden.', e); return new Set(); }
}
function saveBookmarks() {
  try { localStorage.setItem(BOOKMARKS_STORAGE_KEY, JSON.stringify([...bookmarkedWords])); }
  catch (e) { console.warn('Sprachtool: Merkliste konnte nicht gespeichert werden.', e); }
}
let bookmarkedWords = loadBookmarks();
function isBookmarked(ru) { return bookmarkedWords.has(ru); }
function toggleBookmark(ru) {
  if (bookmarkedWords.has(ru)) bookmarkedWords.delete(ru); else bookmarkedWords.add(ru);
  saveBookmarks();
  buildNav();
}
function toggleCurrentBookmark() {
  if (!currentWord) return;
  toggleBookmark(currentWord.ru);
  updateBookmarkBtnIcon();
}
function updateBookmarkBtnIcon() {
  const btn = document.getElementById('bookmark-btn');
  if (!btn || !currentWord) return;
  const active = isBookmarked(currentWord.ru);
  btn.classList.toggle('active', active);
  const i = btn.querySelector('i');
  if (i) i.className = active ? 'ti ti-bookmark-filled' : 'ti ti-bookmark';
}
function computeBookmarkedWords() {
  const allWords = Object.keys(vocab).flatMap(cat => getAllWordsOfCat(cat));
  return allWords.filter(w => bookmarkedWords.has(w.ru));
}

const wordCategoryMap = {};
Object.keys(vocab).forEach(catName => {
  getAllWordsOfCat(catName).forEach(w => {
    if (!wordCategoryMap[w.ru]) wordCategoryMap[w.ru] = catName;
  });
});
function getWordCategory(w) { return wordCategoryMap[w.ru] || ''; }
function getKey(w) { return w.ru; }
// „Offen“ = seit dem letzten Zurücksetzen noch nie richtig beantwortet
// (auch falsch beantwortete Wörter bleiben offen). Nur offene Wörter werden abgefragt.
function hasCorrectAnswer(w) { return srsDone(scores[getKey(w)]); }
function getWeight(w) {
  const s = scores[getKey(w)];
  if (!s) return 100; // nie gesehene Wörter haben höchste Priorität
  return Math.max(5, 100 - s.box * 11);
}
// Im Satzbau-Modus sind Zahlen-Kategorien grammatisch kaum sinnvoll
// einzubauen und würden wegen ihrer schieren Menge (1000 Wörter) sonst
// einen Großteil der Sätze dominieren. Deshalb hier ein extremer Abschlag,
// statt sie ganz auszuschließen (gelegentlich dürfen sie noch vorkommen).
// Häufigste falsche Antworten je Wort (22.11.): für „Oft falsch“ – zeigt, womit ein Wort verwechselt wird.
// Je Wort höchstens FEHL_MAX Antworten (die häufigsten bleiben), in Sicherung und GitHub-Abgleich (je Antwort das Höhere).
const FEHL_KEY = 'vokabeltrainer-fehlantworten', FEHL_MAX = 5;
let fehlMem = null;
function cleanFehlMap(x) {
  const out = {};
  if (!x || typeof x !== 'object' || Array.isArray(x)) return out;
  Object.keys(x).forEach(k => {
    const m = x[k]; if (!m || typeof m !== 'object' || Array.isArray(m)) return;
    const e = Object.entries(m).filter(([a, n]) => a && a.length <= 60 && Number.isFinite(Number(n)) && Number(n) > 0).map(([a, n]) => [a, Math.round(Number(n))]);
    if (e.length) out[k] = Object.fromEntries(e.sort((a, b) => b[1] - a[1]).slice(0, FEHL_MAX));
  });
  return out;
}
function loadFehl() { if (!fehlMem) { try { fehlMem = cleanFehlMap(JSON.parse(localStorage.getItem(FEHL_KEY) || '{}')); } catch (e) { fehlMem = {}; } } return fehlMem; }
function noteFehlantwort(w, text) {
  const a = String(text || '').trim().toLowerCase().replace(/\s+/g, ' ').slice(0, 60); if (!a) return;
  const m = loadFehl(), k = getKey(w), e = m[k] || (m[k] = {});
  e[a] = (e[a] || 0) + 1;
  m[k] = Object.fromEntries(Object.entries(e).sort((x, y) => y[1] - x[1]).slice(0, FEHL_MAX));
  deferSave(FEHL_KEY, () => { try { localStorage.setItem(FEHL_KEY, JSON.stringify(fehlMem || {})); } catch (err) {} });
}
// häufigste falsche Antwort eines Worts (ab 2×), sonst null
function topFehlantwort(w) { const e = loadFehl()[getKey(w)]; if (!e) return null; const t = Object.entries(e).sort((a, b) => b[1] - a[1])[0]; return t && t[1] >= 2 ? { a: t[0], n: t[1] } : null; }
function mergeFehl(localRaw, backupRaw) {
  const p = r => { try { return cleanFehlMap(JSON.parse(r)); } catch (e) { return {}; } };
  const a = p(localRaw), b = p(backupRaw);
  Object.keys(b).forEach(k => { const m = a[k] || (a[k] = {}); Object.entries(b[k]).forEach(([x, n]) => { m[x] = Math.max(m[x] || 0, n); }); });
  return JSON.stringify(cleanFehlMap(a));
}
function updateScore(w, isCorrect) {
  const k = getKey(w);
  const now = Date.now();
  if (!scores[k]) scores[k] = { correct: 0, wrong: 0, box: 0, lastSeen: now };
  const s = scores[k];
  if (typeof s.box !== 'number' || !Number.isFinite(s.box)) s.box = 0;
  if (typeof s.correct !== 'number' || !Number.isFinite(s.correct)) s.correct = 0;
  if (typeof s.wrong !== 'number' || !Number.isFinite(s.wrong)) s.wrong = 0;
  if (isCorrect) {
    s.correct++;
    s.box = Math.min(SRS_MAX_BOX, s.box + 1);
  } else {
    s.wrong++;
    s.box = 0;
  }
  s.lastSeen = now;
  saveScores();
  lifeVocab(k, isCorrect, s.box);
  examNote(k, isCorrect);
  updateProgress();
}
function updateExamBar() {
  const bar = document.getElementById('exam-bar'); if (!bar) return;
  const on = activeMain === 'exam' && !!levelExam;
  bar.style.display = on ? 'flex' : 'none';
  if (on) {
    const st = examStats(levelExam);
    document.getElementById('exam-bar-text').textContent = 'Abschluss ' + levelExam.level + ' · ' + st.done + ' von ' + st.total + ' Wörtern · ' + st.ok + ' richtig im ersten Versuch';
  }
}
// Seitenleiste nach jeder Antwort nachführen: Fortschrittsstrich und „erledigt“ je Kategorie,
// bei Zahlen die Zahl in der Kachel (ohne die Leiste neu aufzubauen)
function refreshNavCounts() {
  document.querySelectorAll('#main-row [data-cat]').forEach(el => {
    const cat = el.dataset.cat, alle = getAllWordsOfCat(cat); if (!alle.length) return;
    const fertig = alle.filter(hasCorrectAnswer).length;
    el.title = el.title.replace(/· \d+ von \d+ erledigt/, '· ' + fertig + ' von ' + alle.length + ' erledigt');
    if (el.classList.contains('sub-btn')) el.style.setProperty('--sub-p', Math.round(fertig / alle.length * 100) + '%');
    else { const sp = el.querySelector('span'); if (sp && el.dataset.short) sp.textContent = el.dataset.short + ' (' + fertig + '/' + alle.length + ')'; }
  });
}
function updateProgress() {
  updateBlocksToolBtn();
  updateSessionGoal();
  updateExamBar();
  updateSessionBar();
  const pool = getPool();
  const mastered = activeMain === 'exam' && levelExam ? pool.filter(w => getKey(w) in levelExam.first).length : pool.filter(hasCorrectAnswer).length;
  document.getElementById('progress-bar').style.width = (pool.length ? Math.round((mastered/pool.length)*100) : 0) + '%';
  updateInfoPanel();
  refreshNavCounts();
}
function updateInfoPanel() {
  const panel = document.getElementById('info-panel');
  const pool = getPool();
  if (pool.length > 0) {
    // "Offen" = noch nie richtig beantwortet – genau diese Wörter werden abgefragt.
    const open = activeMain === 'exam' && levelExam ? pool.filter(w => !(getKey(w) in levelExam.first)).length
      : pool.filter(w => !hasCorrectAnswer(w)).length;
    document.getElementById('info-total').textContent = pool.length;
    document.getElementById('info-open').textContent = open;
    panel.style.display = 'flex';
  } else {
    panel.style.display = 'none';
  }
  const pt = document.getElementById('progress-text');
  if (pt) {
    const offen = pool.length ? +document.getElementById('info-open').textContent : 0;
    pt.innerHTML = pool.length ? '<b>' + fmtN(pool.length - offen) + '</b> von ' + fmtN(pool.length) + (activeMain === 'exam' && levelExam ? ' abgefragt' : ' erledigt') : '';
  }
}

let activeMain = 'all', activeSub = null, expandedMain = null, expandedTheme = null;
// Welche Blöcke (10er-Gruppen) sind für die aktuell aktive Kategorie ausgewählt?
// Map: Kategoriename -> Set von Block-Indizes (0-basiert)
let selectedBlocksByCat = {};
let blockPickerCat = null; // Kategorie, für die das Block-Auswahl-Fenster gerade offen ist
let selectedCats = new Set(); // für Mehrfachauswahl-Modus ('multi')
let currentWord = null;
// Start: noch keine Ansicht – sie wird am Ende des Skripts gesetzt (meist „Heute“)
let appView = '';
let cardSpeakPending = false;
let correct = 0, wrong = 0, streak = 0, answered = false, showTranscription = true;
// Transliteration: 'speech' = nach der Aussprache, 'letters' = Buchstabe für Buchstabe, 'off' = aus
let transcriptionMode = 'speech';
// Falsch beantwortete Wörter dieser Sitzung (für die Runden-Zusammenfassung)
let sessionWrong = [];
function noteSessionWrong(w) {
  if (!w || sessionWrong.some(x => x.ru === w.ru)) return;
  sessionWrong.push(w);
  updateSessionButton();
}
function updateSessionButton() {
  const el = document.getElementById('session-btn-label');
  if (el) el.textContent = (correct + wrong) ? `Runde (${correct}/${correct + wrong})` : 'Runde';
  updateSessionGoal();
}
// ── Einstellungen, Sicherung, Sitzungsziel ──────────────────
// Aufbau der Einstellungen: am PC ein Bereich nach dem anderen (Leiste links), am Handy
// aufklappbare Gruppen mit Kurzfassung. Gemerkt werden Bereich und offene Gruppen.
const SETTINGS_UI_KEY = 'vokabeltrainer-settings-ui';
const SETTINGS_SECS = ['ueben', 'niveau', 'aussprache', 'darstellung', 'kuerzel', 'speichern', 'zuruecksetzen'];
let settingsUi = { tab: 'ueben', open: [] };
try {
  const x = JSON.parse(localStorage.getItem(SETTINGS_UI_KEY) || 'null');
  if (x && typeof x === 'object') {
    if (SETTINGS_SECS.includes(x.tab)) settingsUi.tab = x.tab;
    if (Array.isArray(x.open)) settingsUi.open = x.open.filter(s => SETTINGS_SECS.includes(s));
  }
} catch (e) {}
function saveSettingsUi() { try { localStorage.setItem(SETTINGS_UI_KEY, JSON.stringify(settingsUi)); } catch (e) {} }
function renderSettingsSections() {
  document.querySelectorAll('#overlay-settings .set-sec').forEach(s => {
    const id = s.dataset.sec, offen = settingsUi.open.includes(id);
    s.classList.toggle('active', id === settingsUi.tab);
    s.classList.toggle('open', offen);
    s.querySelector('.set-acc').setAttribute('aria-expanded', offen ? 'true' : 'false');
  });
  document.querySelectorAll('#overlay-settings .set-nav-btn').forEach(b => {
    const on = b.dataset.sec === settingsUi.tab; b.classList.toggle('active', on);
    if (on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
  });
  updateSettingsSummaries();
}
function showSettingsTab(sec) { if (!SETTINGS_SECS.includes(sec)) return; settingsUi.tab = sec; saveSettingsUi(); renderSettingsSections(); }
function toggleSettingsSection(sec) {
  if (!SETTINGS_SECS.includes(sec)) return;
  settingsUi.open = settingsUi.open.includes(sec) ? settingsUi.open.filter(s => s !== sec) : settingsUi.open.concat(sec);
  saveSettingsUi(); renderSettingsSections();
}
// Kurzfassung je Gruppe (Handy, zugeklappt)
function updateSettingsSummaries() {
  const sel = id => { const e = document.getElementById(id); return e && e.selectedOptions && e.selectedOptions[0] ? e.selectedOptions[0].textContent.trim() : ''; };
  const an = id => { const e = document.getElementById(id); return !!(e && e.checked); };
  const T = {
    ueben: [sel('maxlevel-select'), sel('blocksize-select'), 'Tagesziel ' + sel('daygoal-select'), 'Portion ' + sel('dueportion-select'), 'Runde ' + sel('roundsize-select'), 'Ziel ' + sel('sessiongoal-select'), an('cognate-toggle') ? 'ohne Lehnwörter' : '', an('lifedemote-toggle') ? 'Rückstufung an' : ''],
    niveau: [sel('mylevel-select')],
    aussprache: ['Vorlesen ' + (an('autoplay-toggle') ? 'an' : 'aus'), (() => { try { return russianVoice ? russianVoice.name : ''; } catch (e) { return ''; } })(), sel('speakrate-select'), 'Umschrift: ' + (typeof TR_MODE_LABEL !== 'undefined' ? ({ speech: 'Aussprache', letters: 'Buchstaben', off: 'aus' })[transcriptionMode] : '')],
    darstellung: [{ light: 'hell', dark: 'dunkel', system: 'wie das System' }[themeMode()], ruFontMode() === 'sans' ? 'Russisch ohne Serifen' : 'Russisch mit Serifen', { auto: '', gross: 'Karte groß', sehrgross: 'Karte sehr groß' }[cardSizeMode()]],
    speichern: [typeof ghConnected === 'function' && ghConnected() ? 'GitHub · ' + (ghDirty() ? 'nicht gespeichert' : 'gespeichert') : 'Sicherung als Datei'],
    kuerzel: ['Enter, Pfeile, 1–5, Leer, Esc, +, ?'],
    zuruecksetzen: ['Übungsstand · Gesamtstand'],
  };
  Object.entries(T).forEach(([k, v]) => { const e = document.getElementById('set-sum-' + k); if (e) e.textContent = v.filter(Boolean).join(' · '); });
}
// Übungsstand zurücksetzen aus den Einstellungen (mit Rückfrage – die Taste + fragt nicht)
function resetProgressFromSettings() {
  if (!confirm('Übungsstand zurücksetzen? Alle Vokabeln und Grammatik sind danach wieder offen. Der Gesamtstand bleibt.')) return;
  resetProgress();
}
function openSettings() {
  document.getElementById('overlay-settings').classList.add('open');
  const ld = document.getElementById('lifedemote-toggle'); if (ld) ld.checked = lifeDemote;
  ghEditing = false;
  ghFillForm();
  applyThemeButton();
  applyRuFont(); applyCardSize();
  applyTranscriptionButton();
  fillVoiceSelects();
  renderSettingsSections();
}
// Kurzfassungen nach jeder Änderung in den Einstellungen auffrischen
document.getElementById('overlay-settings').addEventListener('change', () => updateSettingsSummaries());
// Taste ? : Einstellungen beim Bereich „Tastenkürzel“ (am Handy die Gruppe aufgeklappt)
function openShortcuts() {
  openSettings();
  settingsUi.tab = 'kuerzel';
  if (!settingsUi.open.includes('kuerzel')) settingsUi.open = settingsUi.open.concat('kuerzel');
  saveSettingsUi(); renderSettingsSections();
  const sec = document.getElementById('set-sec-kuerzel'); if (sec && !DESK_MQ.matches) sec.scrollIntoView({ block: 'start' });
}

// Welches Werkzeug ist offen und wie heißt dort „Lösung zeigen"?
const TOOL_REVEALS = {
  'overlay-conjugate': () => revealConjugationTable(),
  'overlay-decline': () => revealDeclensionTable(),
  'overlay-noun': () => revealNounTable(),
  'overlay-pronoun': () => revealPronounTable(),
  'overlay-motion': () => { if (motionState.mode === 'pair') revealMotionPair(); else if (motionState.mode === 'quiz') gtChoiceReveal(MOTION_CHOICE); else if (motionState.mode === 'prefix') gtChoiceReveal(MOTION_PREFIX_CHOICE); else return false; },
  'overlay-aspect': () => { if (aspectState.mode === 'satz') gtChoiceReveal(ASPECT_SATZ_CHOICE); else revealAspect(); },
  'overlay-transform': () => revealTransform(),
  'overlay-numnoun': () => revealNumNoun(),
  'overlay-caseform': () => revealCaseForm('noun'),
  'overlay-caseadj': () => revealCaseForm('adj'),
  'overlay-pronform': () => revealPronForm(),
  'overlay-ni': () => revealNi(),
  'overlay-datum': () => revealDu(),
  'overlay-adjform': () => revealAdjForm(),
  'overlay-rektion': () => revealRektion(),
  'overlay-gender': () => revealGender(),
  'overlay-wordgroup': () => revealWordgroup(),
  'overlay-sentencebuild': () => revealWordgroup(),
  'overlay-dictation': () => revealDictation(),
  // nur dort sinnvoll, wo es die Lösung auch zu sehen gibt
  'overlay-casedrill': () => { if (caseState.mode === 'word') revealCaseWord(); else gtChoiceReveal(CASE_CHOICE); },
  'listening-hearquiz': () => { if (hqState.mode !== 'type' || hqState.ende || hqState.answered) return false; revealHearquiz(); },
};
// Blendet die Lösung des gerade offenen Werkzeugs ein; true, wenn etwas geschah
function revealCurrentTool() {
  // Panels der anderen Ansicht bleiben „open", sind aber unsichtbar —
  // deshalb zählt nur, was gerade wirklich auf dem Schirm steht.
  const offen = [...document.querySelectorAll('.grammar-panel.open')]
    .filter(p => p.getClientRects().length > 0);
  for (const panel of offen) {
    const fn = TOOL_REVEALS[panel.id];
    if (!fn) continue;
    return fn() !== false;
  }
  return false;
}

// ── Wortdetails ──────────────────────────────────────────────
// Zeigt zu einem Wort: Aussprache, Übersetzungen, Beispielsatz, Kategorie,
// SRS-Stand und — falls vorhanden — den Sprung in die passende Formtabelle.
let wdWord = null;
// Für die Detailansicht nur Wörterbuchformen zulassen: der volle Formindex
// enthält auch gebeugte Formen, und die kollidieren mit anderen Vokabeln
// (мыло = Seife, zugleich Vergangenheit von мыть) — das würde die falsche
// Tabelle anbieten.
let headwordIndex = null;
function buildHeadwordIndex() {
  const m = new Map();
  const add = (word, tool, selectValue) => {
    if (!word || word.includes(' ')) return;
    const k = normalizeToken(word);
    if (!m.has(k)) m.set(k, { tool, selectValue });
  };
  Object.keys(conjugationData).forEach(inf => add(inf, 'conjugate', inf));
  Object.entries(aspectData).forEach(([inf, d]) => { add(inf, 'conjugate', inf); add(d.pf, 'conjugate', inf); });
  Object.entries(motionData).forEach(([pair, d]) => {
    ['det', 'indet'].forEach(kind => { if (d[kind]) add(d[kind].inf, 'conjugate', d[kind].inf); });
    // zusammengefasste Vokabelkarte „идти / ходить" trägt den Paarnamen selbst
    const k = normalizeToken(pair);
    if (!m.has(k)) m.set(k, { tool: 'motion', selectValue: pair });
  });
  Object.keys(nounDeclensionData).forEach(n => add(n, 'noun', n));
  Object.keys(declensionData).forEach(a => add(a, 'decline', a));
  return m;
}
// Kuratierten Beispielsatz eines Wortes holen (Lücke mit Wörterbuchform gefüllt)
function getWordSentence(w) {
  const cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  // Zusammengefasste Karten (идти / ходить): Sätze der einzelnen Hälften verwenden
  const keys = w.ru.includes(' / ') ? w.ru.split(' / ') : [w.ru];
  // Satzpaar genau für diese Karte (z. B. „идти / пойти“) hat Vorrang
  const eigen = SENTENCE_PAIRS.find(p => (p.targets || []).includes(w.ru) && w.ru.includes(' / ') && p.ru && !p.ru.includes('%rand%'));
  if (eigen) return { ru: eigen.ru, de: eigen.de };
  for (const k of keys) {
    const ov = (SENTENCE_OVERRIDES[k] || []).find(v => v.ru && v.ru.includes('___') && !v.ru.includes('%rand%'));
    // Deutsch wie im Satzdiktat aus der Karte, zu der die Hälfte zuerst gehört
    const deWort = keys.length > 1 ? (findVocabEntry(k) || w).de[0] : w.de[0];
    if (ov) return { ru: cap(ov.ru.replace(/___/g, k)), de: cap(ov.de.replace(/___/g, stripClarification(deWort))) };
  }
  const pair = SENTENCE_PAIRS.find(p => (p.targets || []).some(t => t === w.ru || keys.includes(t)) && p.ru && !p.ru.includes('%rand%'));
  return pair ? { ru: pair.ru, de: pair.de } : null;
}
// Geschlecht eines Substantivs für die Wortdetails: nur in Substantivkategorien, bei Paar-Karten („человек / люди“)
// nach dem ersten Wort. Bei Ausdrücken aus mehreren Wörtern zählt das Hauptwort = das erste Wort, das kein Adjektiv ist
// (время года → время, лунный свет → свет). Was genderOf() nicht sicher kennt (zwei Geschlechter, Mehrzahlformen), bleibt leer.
function wdGender(w) {
  if (!SUBSTANTIVE_THEMEN.includes(getWordCategory(w))) return '';
  const ru = w.ru.split(' / ')[0];
  if (GENDER_EXCLUDE.has(ru)) return '';
  const woerter = ru.split(' ');
  const haupt = woerter.find(x => !/(ый|ий|ой|ая|яя|ое|ее|ые|ие)$/.test(x)) || woerter[woerter.length - 1];
  const r = genderOf(haupt);
  return r ? GENDER_NAME[r.g] : '';
}
function openWordDetail(w) {
  if (!w) return;
  wdWord = w;
  document.getElementById('wd-ru').textContent = w.ru;
  const trS = trFor(w, 'speech'), trL = trFor(w, 'letters');
  document.getElementById('wd-tr').textContent = '[ ' + trS + ' ]' + (trL !== trS ? '  ·  Buchstaben: [ ' + trL + ' ]' : '');
  document.getElementById('wd-de').textContent = w.de.join(', ');
  const wdG = wdGender(w);
  if (wdG) {   // Geschlecht bei Substantiven (Stil hier statt in 01-stil.css)
    const g = document.createElement('div');
    g.id = 'wd-gender'; g.textContent = wdG;
    g.style.cssText = 'font-size:14px;color:var(--c-text-secondary);margin-top:4px';
    document.getElementById('wd-de').appendChild(g);
  }
  const sent = getWordSentence(w);
  const sentRow = document.getElementById('wd-sentence-row');
  sentRow.style.display = sent ? '' : 'none';
  if (sent) {
    document.getElementById('wd-sentence-ru').textContent = sent.ru;
    document.getElementById('wd-sentence-ru').insertAdjacentHTML('beforeend', ' ' + lvlBadge(sentenceLevel(sent.ru, [w.ru])));
    document.getElementById('wd-sentence-de').textContent = sent.de;
  }
  const cat = getWordCategory(w);
  const block = getWordBlockLabel(w, cat);
  document.getElementById('wd-cat').textContent = cat + (block ? ' · ' + block : '');
  const wl = wordLevel(w);
  document.getElementById('wd-level').textContent = wl ? wl + ' (Richtwert)' : 'keine Angabe';
  wdRektion(w);
  const s = scores[getKey(w)];
  const le = lifeVocabEntry(w);
  document.getElementById('wd-srs').textContent = (scoresDir === 'de-ru' ? 'DE → RU: ' : 'RU → DE: ') + (!s ? 'noch nicht abgefragt'
    : srsDone(s) ? 'erledigt – kommt nach dem Zurücksetzen wieder' : 'offen (' + s.wrong + '× falsch)')
    + (le ? ' · Gesamt: ' + le.c + '× richtig, ' + le.w + '× falsch' + (le.l ? ', gelernt seit ' + new Date(le.l).toLocaleDateString('de-DE') : '') : '')
    + (le && (le.d || le.z) ? ' · ' + lifeRunsText(le) : '');
  const pill = document.getElementById('wd-score');
  if (!s || (s.correct === 0 && s.wrong === 0)) {
    pill.className = 'score-pill unseen'; pill.textContent = '–';
  } else {
    const good = s.correct / (s.correct + s.wrong) >= 0.6;
    pill.className = 'score-pill ' + (good ? 'good' : 'bad');
    pill.textContent = s.correct + '/' + (s.correct + s.wrong);
  }
  wdUpdateBookmark();
  const speakBtn = document.getElementById('wd-speak');
  if (speakBtn) speakBtn.style.display = AUDIO_SUPPORTED ? '' : 'none';
  if (!headwordIndex) headwordIndex = buildHeadwordIndex();
  // Karten mit zwei Verben (брать / взять): sonst die Tabelle des ersten Teils anbieten
  const hit = headwordIndex.get(normalizeToken(w.ru)) || w.ru.split(' / ').map(t => headwordIndex.get(normalizeToken(t))).find(Boolean);
  const gRow = document.getElementById('wd-grammar-row');
  gRow.style.display = hit ? '' : 'none';
  if (hit) {
    const names = { conjugate: 'Konjugation', motion: 'Bewegungsverben', noun: 'Substantivdeklination', decline: 'Adjektivdeklination' };
    document.getElementById('wd-grammar-hint').textContent = names[hit.tool] || 'Alle Formen dieses Wortes';
  }
  document.getElementById('overlay-worddetail').classList.add('open');
}
// Rektion (23.12.2026): geforderter Fall aus RK_VERBS, je Eintrag Fall mit Fragewort, Beispiel und deutscher Entsprechung;
// bei zusammengefassten Karten (говорить / сказать) für jede Hälfte, die Rektionsdaten hat
function wdRektionEintraege(w) {
  const teile = w.ru.split(' / ').map(t => t.trim());
  return RK_VERBS.filter(x => teile.includes(x.v));
}
function wdRektion(w) {
  const row = document.getElementById('wd-rektion-row'), el = document.getElementById('wd-rektion'); if (!row || !el) return;
  const e = wdRektionEintraege(w);
  row.style.display = e.length ? '' : 'none';
  el.innerHTML = e.map(x => { const o = rkOpt(x.r), bsp = rektionExample(x);
    return '<span class="wd-rk"><b lang="ru">' + (e.some(y => y.v !== x.v) ? htmlEsc(x.v) + ' ' : '') + (o.prep ? o.prep + ' + ' : '') + htmlEsc(o.kasus) + '</b>'
      + ' <span lang="ru">' + htmlEsc(RKL_FRAGE[x.r] || '') + '</span>'
      + (bsp ? ' · <span lang="ru">' + htmlEsc(bsp) + '</span>' : '')
      + ' · ' + htmlEsc(x.dt.split(' – ')[0]) + (rkAnders(x) ? ' <span class="wd-rk-anders" title="Rektion anders als im Deutschen">≠</span>' : '') + '</span>'; }).join('');
}
function wdOpenRektion() {
  if (!wdWord) return;
  const v = (wdRektionEintraege(wdWord)[0] || {}).v || '';
  closeOverlay('overlay-worddetail');
  const such = document.getElementById('rektion-list-search'); if (such) such.value = v;
  openRektionList();
}
function wdSpeak() { if (wdWord) speak(wdWord.ru); }
function wdToggleBookmark() {
  if (!wdWord) return;
  toggleBookmark(wdWord.ru);
  wdUpdateBookmark();
  updateBookmarkBtnIcon();
  if (document.getElementById('overlay-vocab').classList.contains('open')) renderVocabTable();
}
function wdUpdateBookmark() {
  const btn = document.getElementById('wd-bookmark');
  if (!btn || !wdWord) return;
  const on = isBookmarked(wdWord.ru);
  btn.classList.toggle('active', on);
  btn.querySelector('i').className = 'ti ' + (on ? 'ti-bookmark-filled' : 'ti-bookmark');
}
function wdOpenGrammar() {
  if (!wdWord) return;
  if (!headwordIndex) headwordIndex = buildHeadwordIndex();
  const hit = headwordIndex.get(normalizeToken(wdWord.ru));
  if (!hit) return;
  document.querySelectorAll('.overlay.open').forEach(el => el.classList.remove('open'));
  openGrammarTable(hit);
}

// ── Kyrillische Bildschirmtastatur (für Deutsch → Russisch) ──
const CYR_KEY_KEY = 'vokabeltrainer-cyr-keyboard';
const CYR_ROWS = ['йцукенгшщзхъ', 'фывапролджэ', 'ячсмитьбю', 'ё'];
let cyrKeyboard = false;
function loadCyrKeyboard() {
  try { cyrKeyboard = localStorage.getItem(CYR_KEY_KEY) === '1'; } catch (e) {}
  const cb = document.getElementById('cyrkbd-toggle');
  if (cb) cb.checked = cyrKeyboard;
  buildCyrKeyboard();
  updateCyrKeyboard();
}
function toggleCyrKeyboard() {
  cyrKeyboard = document.getElementById('cyrkbd-toggle').checked;
  try { localStorage.setItem(CYR_KEY_KEY, cyrKeyboard ? '1' : '0'); } catch (e) {}
  updateCyrKeyboard();
}
function buildCyrKeyboard() {
  const box = document.getElementById('cyr-keyboard');
  if (!box || box.dataset.built) return;
  box.innerHTML = CYR_ROWS.map(r =>
    '<div class="cyr-row">' + [...r].map(c => `<button type="button" onclick="cyrType('${c}')">${c}</button>`).join('') + '</div>'
  ).join('') + '<div class="cyr-row">'
    + '<button type="button" class="cyr-wide" onclick="cyrType(\' \')">Leer</button>'
    + '<button type="button" class="cyr-wide" onclick="cyrBackspace()">Löschen</button></div>';
  box.dataset.built = '1';
}
// Zeigt die Tastatur nur dort, wo Russisch getippt wird
function updateCyrKeyboard() {
  const box = document.getElementById('cyr-keyboard');
  if (!box) return;
  box.style.display = (cyrKeyboard && quizDirection === 'de-ru' && quizMode === 'free') ? 'flex' : 'none';
}
function cyrType(ch) {
  const el = document.getElementById('answer-input');
  const start = el.selectionStart ?? el.value.length, end = el.selectionEnd ?? el.value.length;
  el.value = el.value.slice(0, start) + ch + el.value.slice(end);
  el.selectionStart = el.selectionEnd = start + ch.length;
  el.focus();
}
function cyrBackspace() {
  const el = document.getElementById('answer-input');
  const start = el.selectionStart ?? el.value.length, end = el.selectionEnd ?? el.value.length;
  if (start === end && start > 0) {
    el.value = el.value.slice(0, start - 1) + el.value.slice(end);
    el.selectionStart = el.selectionEnd = start - 1;
  } else {
    el.value = el.value.slice(0, start) + el.value.slice(end);
    el.selectionStart = el.selectionEnd = start;
  }
  el.focus();
}

// Alles, was der Trainer dauerhaft speichert — für Sicherung und Einlesen
// Kennung in der Sicherungsdatei. Die frühere Kennung wird weiter akzeptiert,
// damit ältere Sicherungen nicht abgewiesen werden.
// Seit Speicherformat 2 (30.11.2026) eine neue Kennung: App-Fassungen davor kennen sie nicht und weisen eine
// neue Sicherung bzw. lernstand.json ab, statt das neue Format als leer zu lesen und zu überschreiben.
const APP_ID = 'russisch-sprachtool-v2';
const APP_ID_ACCEPTED = [APP_ID, 'russisch-sprachtool', 'russisch-vokabeltrainer'];
const BACKUP_VERSION = 2;
// Schlüssel entfernter Einstellungen aufräumen
try { localStorage.removeItem('vokabeltrainer-strict-mode'); } catch (e) {}
const BACKUP_KEYS = ['vokabeltrainer-grammar-info-open','vokabeltrainer-grammar-cat-last',SCORES_STORAGE_KEY,'vokabeltrainer-bookmarks',GRAMMAR_SRS_KEY,SCORES_DE_RU_KEY,'vokabeltrainer-level-plan','vokabeltrainer-level-exam',
  'vokabeltrainer-favorite-cats','vokabeltrainer-selection','vokabeltrainer-tool-settings',
  'vokabeltrainer-hearquiz-settings','vokabeltrainer-hoertrainer-cats','vokabeltrainer-hoertrainer-pause',
  'vokabeltrainer-hoertrainer-opts','vokabeltrainer-dictation-opts','vokabeltrainer-daystats',
  'vokabeltrainer-autoplay','vokabeltrainer-block-size','vokabeltrainer-direction',
  'vokabeltrainer-skip-cognates','vokabeltrainer-theme','vokabeltrainer-session-goal',
  'vokabeltrainer-cyr-keyboard','vokabeltrainer-max-level',LIFETIME_KEY,'vokabeltrainer-level-order','vokabeltrainer-my-level','vokabeltrainer-speak-rate','vokabeltrainer-view','vokabeltrainer-grammar-panel','vokabeltrainer-listening-panel','vokabeltrainer-sidebar-width','vokabeltrainer-width-vocab','vokabeltrainer-width-grammar','vokabeltrainer-width-listening','vokabeltrainer-width-reading','vokabeltrainer-texte','vokabeltrainer-texte-modus','vokabeltrainer-dialog-sizes','vokabeltrainer-voice-ru','vokabeltrainer-voice-ru2','vokabeltrainer-voice-de','vokabeltrainer-zahlen-opts','vokabeltrainer-texte-vorab','vokabeltrainer-life-demote','vokabeltrainer-reset-marks','vokabeltrainer-settings-ui','vokabeltrainer-ru-font','vokabeltrainer-daylog','vokabeltrainer-day-goal','vokabeltrainer-hard-min','vokabeltrainer-due-portion','vokabeltrainer-round-size','vokabeltrainer-fehlantworten','vokabeltrainer-alphabet-order','vokabeltrainer-card-size'];
function exportBackup() {
  flushSaves();
  const data = { app: APP_ID, version: BACKUP_VERSION, saved: new Date().toISOString(), data: {} };
  BACKUP_KEYS.forEach(k => { try { const v = localStorage.getItem(k); if (v !== null) data.data[k] = v; } catch (e) {} });
  const blob = new Blob([JSON.stringify(data)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = 'sprachtool-sicherung-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  const info = document.getElementById('backup-info');
  let n = 0;
  try { n = stateWordCount(data.data); } catch (e) {}
  if (info) info.textContent = 'Gesichert: ' + Object.keys(data.data).length + ' Einträge, ' + n + ' Wörter mit Lernstand (beide Richtungen)';
}
// ── Sicherung zusammenführen ───────────────────────────────────
// Lernstände: je Eintrag das Höhere (richtig/falsch/Kasten), „gelernt seit“ das Frühere.
function mergeSrsEntry(a, b) {
  const num = (o, f) => { const v = Number(o && o[f]); return Number.isFinite(v) && v >= 0 ? v : 0; };
  const m = {};
  ['correct', 'wrong', 'box', 'lastSeen'].forEach(f => { m[f] = Math.max(num(a, f), num(b, f)); });
  if (!m.correct && ((a && a.seenOnly) || (b && b.seenOnly))) m.seenOnly = true;
  // Wortlisten (Muster: 10 verschiedene Wörter, Wortgruppen: 3) vereinigen – sonst ginge „Muster sicher“ bei jedem Abgleich verloren (13.11.)
  const wa = a && Array.isArray(a.w) ? a.w : null, wb = b && Array.isArray(b.w) ? b.w : null;
  if (wa || wb) m.w = [...new Set([...(wa || []), ...(wb || [])].filter(x => typeof x === 'string'))].slice(0, 10);
  return m;
}
function mergeSrsMap(a, b) {
  const out = Object.assign({}, a || {});
  Object.entries(b || {}).forEach(([k, v]) => { if (v && typeof v === 'object') out[k] = mergeSrsEntry(out[k], v); });
  return out;
}
function mergeLifeEntry(a, b) {
  a = cleanLifeEntry(a); b = cleanLifeEntry(b);
  if (!a) return b || null;
  if (!b) return a;
  const m = Object.assign({}, a);
  // Fehlerzähler: der zuletzt geübte Stand zählt (sonst bliebe ein alter, höherer Wert stehen)
  const neuer = (b.z || 0) > (a.z || 0) ? b : a;
  ['c', 'w', 'mb', 'd', 'dd', 'z', 'dw'].forEach(f => { m[f] = Math.max(a[f] || 0, b[f] || 0); });
  m.l = a.l && b.l ? Math.min(a.l, b.l) : (a.l || b.l || 0);
  if (typeof a.f === 'number' || typeof b.f === 'number') m.f = lifeFehler(neuer); else delete m.f;
  return m;
}
function mergeLifeMap(a, b) {
  const out = Object.assign({}, a || {});
  Object.entries(b || {}).forEach(([k, v]) => { if (v && typeof v === 'object') { const e = mergeLifeEntry(out[k], v); if (e) out[k] = e; } });
  return out;
}
// liefert den zusammengeführten Wert als Zeichenkette (oder null = nichts ändern)
function mergeBackupValue(key, localRaw, backupRaw) {
  const parse = r => { try { const v = JSON.parse(r); return v && typeof v === 'object' ? v : null; } catch (e) { return null; } };
  // Lernstand: beide Speicherformate lesen, Format 2 schreiben
  const kind = stateKind(key);
  const st = r => { const v = unpackState(kind, r); return v && typeof v === 'object' ? v : null; };
  if (kind === 'srs') {
    const b = st(backupRaw); if (!b || Array.isArray(b)) return null;
    const a = st(localRaw);
    return packState(kind, mergeSrsMap(a && !Array.isArray(a) ? a : null, b));
  }
  if (kind === 'grammar') {
    let a = st(localRaw) || {}; const b = st(backupRaw); if (!b || Array.isArray(b)) return null;
    if (Array.isArray(a)) a = {};
    const out = Object.assign({}, a);
    Object.entries(b).forEach(([tool, m]) => { if (m && typeof m === 'object') out[tool] = mergeSrsMap(out[tool], m); });
    return packState(kind, out);
  }
  if (kind === 'life') {
    const a = cleanLifetime(st(localRaw)), b = cleanLifetime(st(backupRaw)); if (!b) return null;
    if (!a) return packState(kind, Object.assign(b, { run: 1 }));
    const out = Object.assign({}, a, { v: mergeLifeMap(a.v, b.v), g: Object.assign({}, a.g) });
    Object.entries(b.g || {}).forEach(([tool, m]) => { out.g[tool] = mergeLifeMap(out.g[tool], m); });
    if (b.lv) { out.lv = Object.assign({}, b.lv, a.lv || {}); Object.keys(b.lv).forEach(l => { if (a.lv && a.lv[l]) out.lv[l] = Math.min(a.lv[l], b.lv[l]); }); }
    Object.keys(out.v).forEach(k => { if (!out.v[k]) delete out.v[k]; });
    return packState(kind, out);
  }
  if (key === 'vokabeltrainer-daylog') return mergeDaylog(localRaw, backupRaw);
  if (key === DAYSTATS_KEY) return mergeDaystats(localRaw, backupRaw);
  if (key === 'vokabeltrainer-texte') return mergeReading(localRaw, backupRaw);
  if (key === FEHL_KEY) return mergeFehl(localRaw, backupRaw);
  if (key === 'vokabeltrainer-bookmarks') {
    const a = parse(localRaw), b = parse(backupRaw);
    if (!Array.isArray(b)) return null;
    return JSON.stringify([...new Set([...(Array.isArray(a) ? a : []), ...b])]);
  }
  // Einstellungen: vorhandene behalten, fehlende ergänzen
  return localRaw === null ? backupRaw : null;
}
// ── Zurücksetzen und Löschen über Geräte hinweg ─────────────────
// Zusammenführen nimmt sonst immer das Höhere – ein gelöschter Stand käme von einem anderen
// Gerät, aus Tool-Save oder einer alten Sicherung zurück. Darum wird der Zeitpunkt jedes
// Zurücksetzens bzw. Löschens gemerkt (v = Vokabeln beide Richtungen, g = Grammatik,
// life = Gesamtstand). Beim Zusammenführen gilt je Bereich der jüngste Zeitpunkt, und alle
// Einträge, die zuletzt davor geübt wurden, fallen weg – auf beiden Seiten. Was danach
// geübt wurde, bleibt.
const RESET_MARKS_KEY = 'vokabeltrainer-reset-marks';
function parseResetMarks(raw) {
  let x = null; try { x = JSON.parse(raw || 'null'); } catch (e) {}
  const out = { v: 0, g: 0, life: 0 };
  if (x && typeof x === 'object') Object.keys(out).forEach(k => { const n = Number(x[k]); if (Number.isFinite(n) && n > 0) out[k] = n; });
  return out;
}
function noteReset(kind) {
  let m; try { m = parseResetMarks(localStorage.getItem(RESET_MARKS_KEY)); } catch (e) { m = parseResetMarks(null); }
  m[kind] = Date.now();
  try { localStorage.setItem(RESET_MARKS_KEY, JSON.stringify(m)); } catch (e) {}
}
function lifeEntryTime(e) { return Number(e && e.z) || Math.max(Number(e && e.dd) || 0, Number(e && e.l) || 0); }
// Eintrag eines Speicherschlüssels ohne alles, was vor dem jüngsten Zurücksetzen liegt
function filterByResetMarks(key, raw, M) {
  if (raw == null) return raw;
  const kind = stateKind(key);
  if (!kind) return raw;
  const x = unpackState(kind, raw);
  if (!x || typeof x !== 'object' || Array.isArray(x)) return raw;
  const drop = (map, mark, time) => { if (!mark || !map || typeof map !== 'object') return; Object.keys(map).forEach(k => { if (time(map[k]) <= mark) delete map[k]; }); };
  if (key === SCORES_STORAGE_KEY || key === SCORES_DE_RU_KEY) {
    if (!M.v) return raw;
    drop(x, M.v, e => Number(e && e.lastSeen) || 0);
  } else if (key === GRAMMAR_SRS_KEY) {
    if (!M.g) return raw;
    Object.values(x).forEach(m => drop(m, M.g, e => Number(e && e.lastSeen) || 0));
  } else if (key === LIFETIME_KEY) {
    if (!M.life) return raw;
    drop(x.v, M.life, lifeEntryTime);
    if (x.g && typeof x.g === 'object') Object.values(x.g).forEach(m => drop(m, M.life, lifeEntryTime));
    drop(x.lv, M.life, t => Number(t) || 0);
  } else return raw;
  return packState(kind, x);
}
// Sicherung bzw. GitHub-Stand (data = { Schlüssel: Text }) in den Gerätestand einarbeiten;
// true = es hat sich etwas geändert
function mergeAllFromBackup(data) {
  flushSaves();
  data = normalizeStateData(data);   // ältere Sicherungen: Lernstand unter den alten Schlüsseln
  data = foldStateData(data);        // Einzelkarten zusammengelegter Karten nicht wieder einschleppen
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const a = parseResetMarks(get(RESET_MARKS_KEY)), b = parseResetMarks(typeof data[RESET_MARKS_KEY] === 'string' ? data[RESET_MARKS_KEY] : null);
  const M = { v: Math.max(a.v, b.v), g: Math.max(a.g, b.g), life: Math.max(a.life, b.life) };
  let changed = false;
  if (M.v !== a.v || M.g !== a.g || M.life !== a.life) { set(RESET_MARKS_KEY, JSON.stringify(M)); changed = true; }
  BACKUP_KEYS.forEach(k => {
    if (k === RESET_MARKS_KEY) return;
    const local = get(k), fremd = typeof data[k] === 'string' ? data[k] : null;
    const fl = filterByResetMarks(k, local, M), fb = filterByResetMarks(k, fremd, M);
    let res = fb === null ? fl : mergeBackupValue(k, fl, fb);
    if (res === null) res = fl;
    if (res !== null && ghCanonRaw(res) !== ghCanonRaw(local)) { set(k, res); changed = true; }
  });
  if (changed) reloadStateFromStorage();
  return changed;
}
function importBackup(input) {
  const file = input.files && input.files[0];
  input.value = '';
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    let d;
    try { d = JSON.parse(reader.result); } catch (e) { alert('Die Datei ist keine gültige Sicherung.'); return; }
    if (!d || !APP_ID_ACCEPTED.includes(d.app) || typeof d.data !== 'object' || !d.data) {
      alert('Die Datei stammt nicht aus diesem Trainer.'); return;
    }
    // Nur Zeichenketten übernehmen und nur die bekannten Schlüssel — eine
    // fremde Datei soll weder andere Einträge setzen noch Objekte einschleusen.
    const entries = [...BACKUP_KEYS, ...Object.values(STATE_OLD_KEYS)].filter(k => typeof d.data[k] === 'string');
    if (!entries.length) { alert('Die Sicherung enthält keine lesbaren Daten.'); return; }
    let n = 0;
    try { n = stateWordCount(d.data); } catch (e) { n = 0; }
    const savedAt = typeof d.saved === 'string' ? d.saved.slice(0, 10) : 'unbekanntem Datum';
    // Seit der Sicherung zurückgesetzt oder gelöscht? Dann kommt der ältere Stand nicht zurück.
    let resetHinweis = '';
    try {
      const mk = parseResetMarks(localStorage.getItem(RESET_MARKS_KEY)), saved = Date.parse(d.saved) || 0;
      const nach = [['v', 'Vokabeln zurückgesetzt'], ['g', 'Grammatik zurückgesetzt'], ['life', 'Gesamtstand gelöscht']].filter(([k]) => mk[k] > saved);
      if (nach.length) resetHinweis = '\n\nHinweis: Seit dieser Sicherung wurde ' + nach.map(([k, t]) => t + ' (' + lifeDateTime(mk[k]) + ')').join(', ')
        + '. Was davor gelernt war, wird dafür nicht wiederhergestellt.';
    } catch (e) {}
    if (!confirm('Sicherung vom ' + savedAt + ' einlesen?\n'
      + n + ' Wörter mit Lernstand. Lernstand, Gesamtstand und Merkliste werden mit dem jetzigen Stand zusammengeführt – '
      + 'es geht nichts verloren. Deine Einstellungen bleiben, fehlende werden aus der Sicherung ergänzt.' + resetHinweis)) return;
    saveScores();   // laufenden Stand sicher ablegen, bevor zusammengeführt wird
    mergeAllFromBackup(d.data);
    try { sessionStorage.setItem('vokabeltrainer-return-view', appView); } catch (e) {}
    ghSkipWarn = true; freezeSaves();
    location.reload();
  };
  reader.readAsText(file);
}

// ── GitHub-Speicher ─────────────────────────────────────────────
// Lernstand in einem eigenen privaten GitHub-Repo (nie im App-Repo). Die Datei
// lernstand.json hat dasselbe Format wie die Sicherung und lässt sich auch über
// „Einlesen“ einspielen. Ablauf beim Abgleichen: holen → zusammenführen (wie beim
// Einlesen) → prüfen → hochladen; GitHub schreibt nur, wenn die Datei seit dem Holen
// unverändert ist, sonst wird neu zusammengeführt. Eine Datei wird immer ganz oder gar
// nicht geschrieben. Der Token bleibt nur auf diesem Gerät – nicht in der Sicherung,
// nicht in der Datei – und geht nur an api.github.com.
const GH_SETTINGS_KEY = 'vokabeltrainer-gh-settings';
const GH_TOKEN_KEY = 'vokabeltrainer-gh-token';
const GH_API = 'https://api.github.com';
const GH_FILE = 'lernstand.json';
// Lernstand-Schlüssel: nur deren Änderung zählt als „nicht gespeichert“
const GH_STATE_KEYS = [SCORES_STORAGE_KEY, SCORES_DE_RU_KEY, GRAMMAR_SRS_KEY, LIFETIME_KEY, 'vokabeltrainer-bookmarks'];
