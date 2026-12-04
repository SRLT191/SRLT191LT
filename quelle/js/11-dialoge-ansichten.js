// Fokus in Dialogen: beim Öffnen in den Dialog, Tab bleibt darin, beim Schließen zurück zum Auslöser
const dialogStack = [];
function dialogFocusables(box) {
  return [...box.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')]
    .filter(e => e.getClientRects().length && !e.closest('[hidden]'));
}
(function initDialogFocus() {
  const obs = new MutationObserver(muts => muts.forEach(m => {
    const o = m.target, offen = o.classList.contains('open'), war = dialogStack.includes(o);
    if (offen && !war) {
      dialogStack.push(o);
      const a = document.activeElement;
      o._opener = a && a !== document.body && !o.contains(a) ? a : null;
      // hat der Dialog den Fokus nicht selbst gesetzt (z. B. Suchfeld), den Dialogkasten fokussieren –
      // so springt am Handy keine Tastatur auf
      requestAnimationFrame(() => {
        if (!o.classList.contains('open') || o.contains(document.activeElement)) return;
        const box = o.querySelector('.overlay-box') || o;
        box.setAttribute('tabindex', '-1'); box.focus({ preventScroll: true });
      });
    } else if (!offen && war) {
      dialogStack.splice(dialogStack.indexOf(o), 1);
      let op = o._opener; o._opener = null;
      // aus dem ⋯-Menü geöffnet: der Menüeintrag ist jetzt versteckt – zurück zum ⋯-Knopf
      if (op && !op.getClientRects().length && op.closest('.gt-more')) op = op.closest('.gt-more').querySelector('.gt-more-btn');
      const a = document.activeElement;
      if ((!a || a === document.body || o.contains(a)) && op && op.isConnected && op.getClientRects().length) op.focus({ preventScroll: true });
    }
  }));
  document.querySelectorAll('.overlay').forEach(o => obs.observe(o, { attributes: true, attributeFilter: ['class'] }));
  document.addEventListener('keydown', e => {
    if (e.key !== 'Tab' || !dialogStack.length) return;
    const o = dialogStack[dialogStack.length - 1], box = o.querySelector('.overlay-box') || o, f = dialogFocusables(box);
    if (!f.length) { e.preventDefault(); return; }
    const first = f[0], last = f[f.length - 1], a = document.activeElement;
    if (!box.contains(a) || a === box) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
    else if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); }
  });
})();
(function initA11y() {
  document.querySelectorAll('.overlay').forEach(o => {
    const box = o.querySelector('.overlay-box') || o;
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    const t = o.querySelector('.overlay-title');
    // Titel-id: vorhandene id des Titels oder eines Elements darin (Vokabelliste) – sonst eine neue,
    // damit keine id doppelt vergeben wird
    if (t) { const inner = [...t.querySelectorAll('[id]')].find(x => x.textContent.trim()); if (!t.id && !inner) t.id = o.id + '-title'; box.setAttribute('aria-labelledby', t.id || inner.id); }
    o.querySelectorAll('.overlay-close').forEach(b => b.setAttribute('aria-label', 'Schließen'));
  });
  // Schalter in den Einstellungen tragen den Text ihrer Zeile als Namen
  document.querySelectorAll('.set-row input[type="checkbox"]').forEach(cb => {
    const st = cb.closest('.set-row').querySelector('strong');
    if (st && !cb.getAttribute('aria-label')) cb.setAttribute('aria-label', st.textContent.trim());
  });
})();
document.addEventListener('keydown', e => {
  const t = e.target;
  if ((e.key === 'Enter' || e.key === ' ') && t && t.tagName === 'TR' && typeof t.onclick === 'function') {
    e.preventDefault(); t.click();
  }
});
(function initAudio() {
  if (!AUDIO_SUPPORTED) {
    const btn = document.getElementById('speak-btn');
    if (btn) btn.classList.add('unsupported');
    ['autoplay-settings-item', 'gramspeak-settings-item'].forEach(id => { const it = document.getElementById(id); if (it) it.style.display = 'none'; });
    ['voice-ru-row', 'voice-de-row'].forEach(id => { const r = document.getElementById(id); if (r) r.style.display = 'none'; });
    autoplayAudio = false;
    return;
  }
  pickRussianVoice();
  speechSynthesis.addEventListener('voiceschanged', pickRussianVoice);
  try {
    const saved = localStorage.getItem(AUTOPLAY_STORAGE_KEY);
    if (saved !== null) autoplayAudio = saved === '1';
  } catch (e) {}
  document.getElementById('autoplay-toggle').checked = autoplayAudio;
})();

document.getElementById('answer-input').addEventListener('keydown', e => {
  if (e.key === 'Enter') { if (answered) nextWord(); else checkAnswer(); }
});

// ── Kategorien-Mehrfachauswahl ───────────────────────────────
function openCategoryPicker() {
  const body = document.getElementById('category-picker-body');
  buildCatPickerBody(body, cat => selectedCats.has(cat), updateCatPickerCount);
  document.getElementById('cat-picker-search').value = '';
  filterCategoryPicker();
  updateCatPickerCount();
  document.getElementById('overlay-categories').classList.add('open');
}

// Baut die Kategorienliste für Vokabel-, Hörquiz- und Hörtrainer-Auswahl.
// Jede Gruppe — auch die Oberkategorien „Substantive" und „Wortarten" —
// bekommt ein eigenes Kästchen, das die ganze Gruppe an- und abwählt.
// opts.collapsible: Untergruppen auf- und zuklappbar (Zustand in body._collapsed),
// mit „n von m“ hinter dem Gruppennamen — derzeit nur im Hörtrainer.
function buildCatPickerBody(body, isChecked, onChange, opts) {
  opts = opts || {};
  body.innerHTML = '';
  if (opts.collapsible && !body._collapsed) body._collapsed = new Set(Object.keys(SUBSTANTIVE_GROUPS).concat(Object.keys(WORTART_GROUPS), Object.keys(EIGENE_WORTARTEN), UNGROUPED_FLAT_CATS));
  const sync = () => { updateCatPickerGroupChecks(body); if (onChange) onChange(); };

  const makeRow = (cat, sub) => {
    const count = getAllWordsOfCat(cat).length;
    const icon = CAT_ICONS[cat] || 'ti-book';
    const row = document.createElement('label');
    row.className = 'cat-check-row';
    row.dataset.catname = cat.toLowerCase();
    row.innerHTML = '<input type="checkbox" data-cat="' + cat + '"' + (isChecked(cat) ? ' checked' : '') + '>'
      + '<i class="ti ' + icon + '"></i><span>' + cat + '</span>'
      + '<span class="cat-count">' + count + ' Wörter</span>';
    row.querySelector('input').onchange = sync;
    if (sub) row.dataset.sub = sub;
    return row;
  };
  const makeGroupTitle = (label, cats, sub) => {
    const t = document.createElement('div');
    t.className = 'cat-group-title' + (sub ? ' cat-subgroup-title' : '');
    if (cats && cats.length) {
      t.dataset.cats = cats.join('|');
      t.style.display = 'flex'; t.style.alignItems = 'center'; t.style.gap = '8px'; t.style.cursor = 'pointer';
      const klapp = opts.collapsible && sub;
      t.innerHTML = '<label class="cat-group-hit" style="display:inline-flex;cursor:pointer"><input type="checkbox" class="cat-group-check" aria-label="Alle aus „' + label + '“" style="width:15px;height:15px;accent-color:var(--c-accent)"></label>'
        + '<span style="flex:1">' + label + (opts.collapsible ? ' <span class="cat-group-sel"></span>' : '') + '</span>'
        + (klapp ? '<button type="button" class="cat-group-toggle" aria-label="„' + label + '“ auf- oder zuklappen"><i class="ti ti-chevron-down"></i></button>' : '');
      if (klapp) {
        t.dataset.sub = label;
        t.onclick = (e) => {
          if (e.target.closest('.cat-group-check, .cat-group-hit')) return;
          if (body._collapsed.has(label)) body._collapsed.delete(label); else body._collapsed.add(label);
          applyCatPickerFilter(body, body._query || '');
        };
      }
      const gc = t.querySelector('.cat-group-check');
      gc.onclick = (e) => e.stopPropagation();
      gc.onchange = () => {
        cats.forEach(c => {
          const cb = body.querySelector('input[data-cat="' + c + '"]');
          if (cb) cb.checked = gc.checked;
        });
        sync();
      };
    } else {
      t.textContent = label;
    }
    return t;
  };

  const substCats = Object.values(SUBSTANTIVE_GROUPS).flat();
  body.appendChild(makeGroupTitle('Substantive', substCats));
  Object.keys(SUBSTANTIVE_GROUPS).forEach(groupName => {
    body.appendChild(makeGroupTitle(groupName, SUBSTANTIVE_GROUPS[groupName], true));
    SUBSTANTIVE_GROUPS[groupName].forEach(cat => body.appendChild(makeRow(cat, groupName)));
  });
  const wortartCats = wortartFolge().concat(UNGROUPED_FLAT_CATS);
  body.appendChild(makeGroupTitle('Wortarten', wortartCats));
  // eigene Wortarten (Adverbien) und ungruppierte (Zahlen): in klappbaren Listen als eigene Gruppe, sonst als Zeile
  const einzeln = cat => { if (opts.collapsible) { body.appendChild(makeGroupTitle(cat, [cat], true)); body.appendChild(makeRow(cat, cat)); } else body.appendChild(makeRow(cat)); };
  Object.keys(WORTART_GROUPS).forEach(groupName => {
    body.appendChild(makeGroupTitle(groupName, WORTART_GROUPS[groupName], true));
    WORTART_GROUPS[groupName].forEach(cat => body.appendChild(makeRow(cat, groupName)));
    Object.keys(EIGENE_WORTARTEN).filter(c => EIGENE_WORTARTEN[c] === groupName && vocab[c]).forEach(einzeln);
  });
  UNGROUPED_FLAT_CATS.forEach(einzeln);
  updateCatPickerGroupChecks(body);
  if (opts.collapsible) applyCatPickerFilter(body, body._query || '');
}
// Gruppen-Kästchen spiegeln den Stand ihrer Kategorien: alle, teilweise, keine
function updateCatPickerGroupChecks(body) {
  body.querySelectorAll('.cat-group-title[data-cats]').forEach(t => {
    const gc = t.querySelector('.cat-group-check');
    if (!gc) return;
    const cats = t.dataset.cats.split('|');
    let on = 0, total = 0;
    cats.forEach(c => {
      const cb = body.querySelector('input[data-cat="' + c + '"]');
      if (!cb) return;
      total++;
      if (cb.checked) on++;
    });
    gc.checked = total > 0 && on === total;
    gc.indeterminate = on > 0 && on < total;
    const sel = t.querySelector('.cat-group-sel');
    if (sel) {
      // Kategorien und Wörter einheitlich zählen (wie die Zeilen: „N Wörter“)
      let woerter = 0;
      cats.forEach(c => { if (body.querySelector('input[data-cat="' + c + '"]')) woerter += getAllWordsOfCat(c).length; });
      sel.textContent = on + ' von ' + total + (total === 1 ? ' Kategorie' : ' Kategorien') + ' · ' + woerter + ' Wörter';
      sel.classList.toggle('some', on > 0);
    }
  });
}
// Suche und zugeklappte Gruppen gemeinsam anwenden: bei aktiver Suche sind alle
// Gruppen offen und nur Treffer sichtbar, sonst entscheidet der Klappzustand.
function applyCatPickerFilter(body, q) {
  body._query = q;
  const zu = body._collapsed || new Set();
  body.querySelectorAll('.cat-check-row').forEach(r => {
    const hit = !q || r.dataset.catname.includes(q);
    r.style.display = hit && (q || !r.dataset.sub || !zu.has(r.dataset.sub)) ? '' : 'none';
  });
  body.querySelectorAll('.cat-group-title').forEach(t => {
    if (t.dataset.sub) {
      const icon = t.querySelector('.cat-group-toggle i');
      const offen = !!q || !zu.has(t.dataset.sub);
      if (icon) icon.className = 'ti ' + (offen ? 'ti-chevron-up' : 'ti-chevron-down');
      const btn = t.querySelector('.cat-group-toggle');
      if (btn) btn.setAttribute('aria-expanded', offen ? 'true' : 'false');
    }
    if (!q) { t.style.display = 'flex'; return; }
    const cats = (t.dataset.cats || '').split('|');
    const any = cats.some(c => { const cb = body.querySelector('input[data-cat="' + c + '"]'); return cb && cb.closest('.cat-check-row').style.display !== 'none'; });
    t.style.display = any ? 'flex' : 'none';
  });
}

// aktualisiert den Zähler „X Kategorien · Y Wörter" und die Gruppen-Kästchen
function updateCatPickerCount() {
  const checks = [...document.querySelectorAll('#category-picker-body input[data-cat]')];
  const chosen = checks.filter(cb => cb.checked);
  let words = 0;
  chosen.forEach(cb => { words += getAllWordsOfCat(cb.dataset.cat).length; });
  const el = document.getElementById('cat-picker-count');
  if (el) el.textContent = chosen.length + ' Kategorien · ' + words + ' Wörter';
  updateCatPickerGroupChecks(document.getElementById('category-picker-body'));
}

function setAllCatCheckboxes(state) {
  // nur die aktuell sichtbaren (gefilterten) Kategorien betreffen
  document.querySelectorAll('#category-picker-body .cat-check-row').forEach(row => {
    if (row.style.display === 'none') return;
    const cb = row.querySelector('input[data-cat]');
    if (cb) cb.checked = state;
  });
  updateCatPickerCount();
}

// filtert die Kategorienliste nach dem Suchbegriff
function filterCategoryPicker() {
  const q = (document.getElementById('cat-picker-search').value || '').trim().toLowerCase();
  const rows = document.querySelectorAll('#category-picker-body .cat-check-row');
  rows.forEach(r => { r.style.display = (!q || r.dataset.catname.includes(q)) ? '' : 'none'; });
  // Gruppentitel nur zeigen, wenn darunter sichtbare Zeilen sind
  document.querySelectorAll('#category-picker-body .cat-group-title').forEach(t => {
    let sib = t.nextElementSibling, anyVisible = false;
    while (sib && !sib.classList.contains('cat-group-title')) {
      if (sib.classList.contains('cat-check-row') && sib.style.display !== 'none') { anyVisible = true; break; }
      sib = sib.nextElementSibling;
    }
    t.style.display = (!q || anyVisible) ? '' : 'none';
  });
}

function applyCategorySelection() {
  const checked = document.querySelectorAll('#category-picker-body input[type="checkbox"]:checked');
  selectedCats = new Set([...checked].map(cb => cb.dataset.cat));
  activeMain = 'multi'; activeSub = null; expandedMain = null;
  saveSelection();
  closeOverlay('overlay-categories');
  buildNav();
  updateProgress();
  updateInfoPanel();
  nextWord();
}

// ── Block-Auswahl (10er-Gruppen innerhalb einer Kategorie) ──────
function openBlockPicker(catName) {
  if (!vocab[catName]) return;   // nur für echte Kategorien (nicht „Alle“, Auswahl, Fehlerrunde)
  blockPickerCat = catName;
  const body = document.getElementById('block-picker-body');
  body.innerHTML = '';
  document.getElementById('block-picker-title').textContent = catName + ' — Gruppen wählen';

  const blockCount = getBlockCount(catName);
  const already = selectedBlocksByCat[catName] || new Set();
  const cat = vocab[catName];

  // "Neu"-Block (zuletzt hinzugefügte Wörter) zuerst und visuell hervorgehoben anzeigen
  if (cat.newBlock && cat.newBlock.length > 0) {
    const row = document.createElement('label');
    row.className = 'cat-check-row cat-check-row-new';
    row.innerHTML = `
      <input type="checkbox" data-block="new" ${already.has('new') ? 'checked' : ''}>
      <i class="ti ti-sparkles"></i>
      <span>${getBlockLabel('new')}</span>
      <span class="cat-count">${cat.newBlock.length} Wörter</span>`;
    body.appendChild(row);
  }

  const dynBlocks = getBlocksOfCat(catName);
  for (let i = 0; i < blockCount; i++) {
    const wordCount = dynBlocks[i].length;
    // Lernstand des Blocks: wie viele Wörter schon einmal richtig waren
    const done = dynBlocks[i].filter(hasCorrectAnswer).length;
    const row = document.createElement('label');
    row.className = 'cat-check-row' + (done === wordCount ? ' cat-check-row-done' : '');
    row.innerHTML = `
      <input type="checkbox" data-block="${i}" ${already.has(i) ? 'checked' : ''}>
      <i class="ti ti-stack-2"></i>
      <span>${getBlockLabel(i, catName, true)}</span>
      <span class="cat-count">${wordCount} Wörter · ${done} gelernt</span>`;
    body.appendChild(row);
  }

  document.getElementById('overlay-blocks').classList.add('open');
}

// Wählt den ersten Block, in dem noch nicht alle Wörter einmal richtig waren
function selectNextOpenBlock() {
  const blocks = getBlocksOfCat(blockPickerCat);
  const cat = vocab[blockPickerCat];
  let target = blocks.findIndex(b => b.some(w => !hasCorrectAnswer(w)));
  let useNew = false;
  if (target === -1 && cat.newBlock && cat.newBlock.some(w => !hasCorrectAnswer(w))) useNew = true;
  if (target === -1 && !useNew) { alert('In dieser Kategorie ist schon jedes Wort einmal richtig beantwortet.'); return; }
  setAllBlockCheckboxes(false);
  const sel = document.querySelector('#block-picker-body input[data-block="' + (useNew ? 'new' : target) + '"]');
  if (sel) {
    sel.checked = true;
    const row = sel.closest('.cat-check-row');
    if (row && row.scrollIntoView) row.scrollIntoView({ block: 'nearest' });
  }
}
function setAllBlockCheckboxes(state) {
  document.querySelectorAll('#block-picker-body input[type="checkbox"]').forEach(cb => cb.checked = state);
}

function applyBlockSelection() {
  const checked = document.querySelectorAll('#block-picker-body input[type="checkbox"]:checked');
  const indices = [...checked].map(cb => cb.dataset.block === 'new' ? 'new' : parseInt(cb.dataset.block, 10));
  selectedBlocksByCat[blockPickerCat] = new Set(indices);
  activeMain = blockPickerCat; activeSub = null;
  saveSelection();
  closeOverlay('overlay-blocks');
  closeMobileSidebar();
  updateMobileSidebarLabel(blockPickerCat);
  buildNav();
  updateProgress();
  updateInfoPanel();
  nextWord();
}

loadBlockSize();
loadSkipCognates();
loadLevelSettings();
loadSelection();
loadSessionGoal();
loadCyrKeyboard();
buildNav();
updateInfoPanel();
nextWord();

// ── Overlay helpers ──────────────────────────────────────────
// ── Ansichts-Umschaltung Vokabeln / Grammatik ───────────────────
// Die Grammatikwerkzeuge sind keine Overlays mehr, sondern Panels einer
// eigenen Hauptansicht. setAppView tauscht die komplette Hauptfläche;
// showGrammarPanel zeigt genau ein Panel und merkt es sich für den nächsten
// Besuch. Beim allerersten Öffnen erscheint die Kachelübersicht, danach
// immer das zuletzt genutzte Panel.
// Zuletzt geöffnete Ansicht/Panels — Schlüssel mit Trainer-Präfix, damit sie
// sich nicht mit anderen Seiten derselben Herkunft (file://) überschneiden.
// Beim ersten Start werden die alten Namen ohne Präfix einmalig übernommen.
const VIEW_KEY = 'vokabeltrainer-view';
const GRAMMAR_PANEL_KEY = 'vokabeltrainer-grammar-panel';
const LISTENING_PANEL_KEY = 'vokabeltrainer-listening-panel';
function readStoredPanel(key, legacyKey) {
  try {
    const v = localStorage.getItem(key);
    if (v !== null) return v;
    const old = localStorage.getItem(legacyKey);
    if (old !== null) { try { localStorage.setItem(key, old); localStorage.removeItem(legacyKey); } catch (e) {} }
    return old;
  } catch (e) { return null; }
}

const GRAMMAR_PANELS = ['adjform', 'rektion', 'gender', 'conjugate', 'aspect', 'decline', 'noun', 'pronoun', 'wordgroup', 'sentencebuild', 'numnoun', 'caseform', 'caseadj', 'pronform', 'ni', 'datum', 'casedrill', 'motion', 'transform'];
const GRAMMAR_PANEL_OPENERS = {
  conjugate: () => openConjugate(), decline: () => openDecline(), noun: () => openNounDecline(),
  casedrill: () => openCaseDrill(), motion: () => openMotion(), transform: () => openTransform(), rektion: () => openRektion(), gender: () => openGender(),
  pronoun: () => openPronoun(), numnoun: () => openNumNoun(),
  wordgroup: () => openWordgroup(), sentencebuild: () => openSentenceBuild(), aspect: () => openAspect(),
  caseform: () => openCaseForm('noun'), caseadj: () => openCaseAdj(), pronform: () => openPronForm(), ni: () => openNi(), datum: () => openDatum(), adjform: () => openAdjForm(),
};

// PC (> 700 px): Bereiche und Werkzeuge der Grammatik stehen in der Seitenleiste,
// am Handy wie bisher über dem Werkzeug
const DESK_MQ = window.matchMedia('(min-width: 701px)');
function placeGrammarNav() {
  const cats = document.getElementById('grammar-cats'), nav = document.getElementById('grammar-nav');
  const side = document.getElementById('grammar-side'), view = document.getElementById('grammar-view');
  if (!cats || !nav || !side || !view) return;
  if (DESK_MQ.matches) { if (cats.parentElement !== side) { side.appendChild(cats); side.appendChild(nav); } }
  else if (cats.parentElement !== view) { view.insertBefore(nav, view.firstChild); view.insertBefore(cats, nav); }
}
if (DESK_MQ.addEventListener) DESK_MQ.addEventListener('change', () => { if (typeof appView !== 'undefined') applyViewVisibility(appView); });
function applyViewVisibility(view) {
  const vocab = view === 'vocab', grammar = view === 'grammar', listening = view === 'listening', home = view === 'home', reading = view === 'reading';
  const hv = document.getElementById('home-view'); if (hv) hv.style.display = home ? '' : 'none';
  const hb = document.getElementById('view-btn-home'); if (hb) hb.classList.toggle('active', home);
  if (!home) noteLearnView(view);
  document.getElementById('inner').style.display = vocab ? '' : 'none';
  document.getElementById('grammar-view').style.display = grammar ? '' : 'none';
  const lv = document.getElementById('listening-view');
  if (lv) lv.style.display = listening ? '' : 'none';
  const rv = document.getElementById('reading-view'); if (rv) rv.style.display = reading ? '' : 'none';
  const rbtn = document.getElementById('view-btn-reading'); if (rbtn) rbtn.classList.toggle('active', reading);
  document.body.dataset.view = view;
  placeGrammarNav();
  const sidebar = document.getElementById('sidebar');
  if (sidebar) sidebar.style.display = vocab || (grammar && DESK_MQ.matches) ? '' : 'none';
  document.getElementById('view-btn-vocab').classList.toggle('active', vocab);
  document.getElementById('view-btn-grammar').classList.toggle('active', grammar);
  const lbtn = document.getElementById('view-btn-listening');
  if (lbtn) lbtn.classList.toggle('active', listening);
  try { localStorage.setItem(VIEW_KEY, view); } catch (e) {}
}

// stoppt jede laufende Sprachausgabe (Hörtrainer-Schleife, Diktat, Hörquiz)
function haltAllAudio() {
  if (typeof htState.playing !== 'undefined') htState.playing = false;
  if (typeof htState.timer !== 'undefined') clearTimeout(htState.timer);
  if (typeof hoerKetteStopp === 'function') hoerKetteStopp();   // Abspielkette (Dialoge, ganzer Text)
  try { speechSynthesis.cancel(); } catch (e) {}
  if (typeof setHoertrainerPlayButton === 'function') { try { setHoertrainerPlayButton(false); } catch (e) {} }
}

function setAppView(view) {
  haltAllAudio();
  appView = view;
  applyViewVisibility(view);
  if (view === 'home') renderHome();
  if (view === 'vocab' && cardSpeakPending && currentWord && !answered && autoplayAudio && quizDirection === 'ru-de') { cardSpeakPending = false; speak(cardRu(currentWord)); }
  if (view === 'grammar' && !document.querySelector('#grammar-view .grammar-panel.open')) {
    const last = readStoredPanel(GRAMMAR_PANEL_KEY, 'grammarPanel');
    if (last && GRAMMAR_PANEL_OPENERS[last]) GRAMMAR_PANEL_OPENERS[last]();
    else openConjugate();
  }
  if (view === 'listening') {
    const last = readStoredPanel(LISTENING_PANEL_KEY, 'listeningPanel');
    showListeningPanel(['dictation','hearquiz','zahlen','laute'].includes(last) ? last : 'hoertrainer');
  }
  if (view === 'reading') renderReading();
}

