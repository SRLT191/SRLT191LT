const CAT_ICONS = {
  all:         'ti-grid-dots',
  multi:       'ti-checkbox',
  bookmarks:   'ti-bookmark',
  Substantive: 'ti-cube',
  'Grammatikwörter': 'ti-puzzle',
  'Sprechakte & Umgangssprache': 'ti-message-circle',
  Zahlen:      'ti-calculator',
  Familie:     'ti-users',
  Alltagsobjekte: 'ti-box',
  Essen:       'ti-soup',
  Berufe:      'ti-briefcase',
  Politik:     'ti-building',
  Ökonomie:    'ti-chart-line',
  Kommunismus: 'ti-star',
  Krieg:       'ti-sword',
  Grundverben: 'ti-run',
  Bewegungsverben: 'ti-walk',
  Sozialverben: 'ti-users',
  Handelsverben: 'ti-shopping-cart',
  Denkverben: 'ti-bulb',
  Alltagsverben: 'ti-clock-hour-4',
  Handlungsverben: 'ti-hand-grab',
  "Tagesablauf-Verben": 'ti-sun',
  Kommunikationsverben: 'ti-message-circle',
  "Zustand & Leben": 'ti-heartbeat',
  "Wahrnehmung & Gefühle": 'ti-eye',
  "Schule & Arbeit": 'ti-pencil',
  "Küche & Essen": 'ti-tools-kitchen-2',
  "Natur & Wetter": 'ti-leaf',
  "Lagerverben": 'ti-building-warehouse',
  "Technik & Medien": 'ti-device-laptop',
  "Sport & Freizeit": 'ti-trophy',
  Adjektive:   'ti-color-swatch',
  'Größe & Form': 'ti-ruler-2',
  'Raum & Lage': 'ti-arrows-join',
  'Zeit & Häufigkeit': 'ti-clock-hour-4',
  'Material & Stoff': 'ti-cube',
  'Menge & Maß': 'ti-chart-bar',
  'Natur & Wetter (Adj.)': 'ti-cloud-rain',
  'Gesellschaft & Politik': 'ti-building',
  'Zugehörigkeit & Bereich': 'ti-home',
  'Sinne & Beschaffenheit': 'ti-hand-grab',
  'Charakter & Gefühl': 'ti-star',
  'Zustand & Person': 'ti-heartbeat',
  'Bewertung & Qualität': 'ti-chart-bar',
  Farben:      'ti-palette',
  Nationalitäten: 'ti-flag',
  Pronomen:    'ti-user',
  Interjektionen: 'ti-message',
  'Begrüßungen & Redewendungen': 'ti-hand-stop',
  Konjunktionen:  'ti-link',
  Partikel:    'ti-atom',
  Modalwörter: 'ti-gavel',
  Funktionswörter: 'ti-arrows-shuffle',
  Präpositionen: 'ti-arrows-join',
  Adverbien:   'ti-arrows-exchange',
  'Grad & Menge': 'ti-chart-bar',
  'Einschätzung & Verbindung': 'ti-bulb',
  'Ort & Richtung': 'ti-map-pin',
  'Zeit & Häufigkeit (Adv.)': 'ti-clock',
  'Art & Weise': 'ti-adjustments',
  'Zustand („es ist …“)': 'ti-sun',
  Zeit:        'ti-clock',
  Tiere:       'ti-paw',
  Körperteile: 'ti-walk',
  Kleidung:    'ti-shirt',
  Wohnen:      'ti-home',
  Natur:       'ti-trees',
  Pflanzen:    'ti-plant',
  Geschichte:  'ti-history',
  Religion:    'ti-building-church',
  Geographie:  'ti-world',
  Landwirtschaft: 'ti-plant-2',
  Geologie:    'ti-mountain',
  Gaming:      'ti-player-play',   // 7.12.: kein Gamepad-Symbol in der eingebetteten Schrift
  Umgangssprache: 'ti-flame',
  Lagerlogistik: 'ti-building-warehouse',
  Büro: 'ti-briefcase',
  Sport: 'ti-ball-football',
  Maßeinheiten: 'ti-ruler-2',
  Medizin: 'ti-stethoscope',
  Bildung: 'ti-school',
  Wetter: 'ti-cloud-rain',
  "Allgemeine Begriffe": 'ti-bulb',
  Reisen: 'ti-plane',
  "Freizeit & Kultur": 'ti-ticket',
  "Soziales & Beziehungen": 'ti-users-group',
  Länder: 'ti-flag',
  "Wissenschaft & Forschung": 'ti-flask',
  Verkehr: 'ti-car',
  Menschen: 'ti-users',
  "Handwerk & Werkzeug": 'ti-tool',
  Technik: 'ti-device-mobile',
  "Weltraum & Astronomie": 'ti-planet',
};

// ── Kategorie-Struktur für die Sidebar-Navigation ──
// "Substantive" fasst alle nomen-basierten Themenkategorien als zweite Stufe zusammen
// (Zahlen bleibt bewusst außen vor, da es keine reine Wortart-/Substantiv-Gruppe ist).
const SUBSTANTIVE_THEMEN = ['Familie','Alltagsobjekte','Essen','Berufe','Politik','Ökonomie','Kommunismus','Krieg','Zeit','Tiere','Körperteile','Kleidung','Wohnen','Natur','Pflanzen','Geschichte','Religion','Geographie','Landwirtschaft','Geologie','Lagerlogistik','Büro','Medizin','Bildung','Wetter','Allgemeine Begriffe','Reisen','Maßeinheiten','Sport','Freizeit & Kultur','Soziales & Beziehungen','Länder','Wissenschaft & Forschung','Verkehr','Menschen','Technik','Handwerk & Werkzeug','Weltraum & Astronomie','Gaming'];
// Gruppiert die 32 Substantiv-Themen in 5 Oberkategorien für eine übersichtlichere
// zweistufige Navigation innerhalb von "Substantive" (Sidebar + Kategorien-Picker).
const SUBSTANTIVE_GROUPS = {
  // 16.11.: 8 Gruppen vom Alltäglichen zum Speziellen, innerhalb einer Gruppe die leichtesten
  // Kategorien zuerst (Anteil A1/A2-Wörter)
  'Grundbegriffe': ['Allgemeine Begriffe','Zeit','Maßeinheiten'],
  'Alltag': ['Essen','Wohnen','Freizeit & Kultur','Sport','Kleidung','Alltagsobjekte','Gaming'],
  'Mensch': ['Soziales & Beziehungen','Menschen','Familie','Medizin','Körperteile'],
  'Arbeit & Bildung': ['Bildung','Berufe','Büro','Lagerlogistik','Handwerk & Werkzeug'],
  'Reisen & Welt': ['Verkehr','Reisen','Geographie','Länder'],
  'Gesellschaft & Geschichte': ['Ökonomie','Krieg','Politik','Religion','Geschichte','Kommunismus'],
  'Wissenschaft & Technik': ['Wissenschaft & Forschung','Technik','Weltraum & Astronomie'],
  // 23.11.: Gruppe heißt nicht mehr wie ihre Kategorie „Natur“ – sonst wählte ein Klick auf
  // die Kategorie alle 420 Wörter der Gruppe (isCatGroup prüft vor vocab)
  'Natur & Umwelt': ['Natur','Tiere','Pflanzen','Wetter','Landwirtschaft','Geologie'],
};
const SUBSTANTIVE_GROUP_ICONS = {
  'Grundbegriffe': 'ti-bulb',
  'Alltag': 'ti-home',
  'Mensch': 'ti-users',
  'Arbeit & Bildung': 'ti-briefcase',
  'Reisen & Welt': 'ti-map-pin',
  'Gesellschaft & Geschichte': 'ti-building-bank',
  'Wissenschaft & Technik': 'ti-flask',
  'Natur & Umwelt': 'ti-leaf',
};
// "Zahlen" fasst analog alle Zahlenbereiche (je 100er-Schritte) als zweite Stufe zusammen.
const FLAT_CATS = Object.keys(vocab).filter(c => !SUBSTANTIVE_THEMEN.includes(c));
// Gruppiert die Wortarten-Kategorien (alles außer Substantive und Zahlen) in
// 3 linguistisch motivierte Oberkategorien für eine übersichtlichere
// zweistufige Navigation, analog zu SUBSTANTIVE_GROUPS oben.
// "Zahlen" bleibt bewusst außen vor (eigene Logik/eigenes Icon, keine Wortart
// im klassischen Sinn).
const WORTART_GROUPS = {
  // 16.11.: Grundwortschatz-Verben zuerst, dann Themenverben (Trenner in der Seitenleiste: VERB_THEMEN_AB)
  'Verben': ['Grundverben','Bewegungsverben','Denkverben','Kommunikationsverben','Wahrnehmung & Gefühle','Alltagsverben','Sozialverben','Tagesablauf-Verben',
             'Handlungsverben','Zustand & Leben','Sport & Freizeit','Handelsverben','Schule & Arbeit','Küche & Essen','Technik & Medien','Natur & Wetter','Lagerverben'],
  // 16.11.: leichteste zuerst; Farben und Nationalitäten gehören zu den Adjektiven
  'Adjektive': ['Bewertung & Qualität','Zustand & Person','Zeit & Häufigkeit','Sinne & Beschaffenheit','Zugehörigkeit & Bereich','Gesellschaft & Politik',
                'Größe & Form','Menge & Maß','Farben','Raum & Lage','Charakter & Gefühl','Nationalitäten','Natur & Wetter (Adj.)','Material & Stoff'],
  // 26.11.: Adverbien als Wortart mit Unterkategorien (vorher eine Kategorie), leichteste zuerst (Anteil A1/A2)
  'Adverbien': ['Einschätzung & Verbindung','Grad & Menge','Ort & Richtung','Zeit & Häufigkeit (Adv.)','Art & Weise','Zustand („es ist …“)'],
  'Grammatikwörter': ['Pronomen','Funktionswörter','Präpositionen','Konjunktionen','Partikel','Modalwörter'],
  'Sprechakte & Umgangssprache': ['Interjektionen','Begrüßungen & Redewendungen','Umgangssprache'],
};
// Wortarten, die nur aus einer Kategorie bestehen: stehen als eigene Kachel zwischen den Gruppen,
// sind aber keine Gruppe (der Name ist zugleich die Kategorie). Bis 26.11. die Adverbien, die jetzt eine Gruppe sind.
const EIGENE_WORTARTEN = {};   // Kategorie → steht nach dieser Gruppe
const VERB_THEMEN_AB = 'Handlungsverben';
// Reihenfolge aller Wortart-Kategorien wie in der Seitenleiste
function wortartFolge() {
  const out = [];
  Object.keys(WORTART_GROUPS).forEach(g => { out.push(...WORTART_GROUPS[g]); Object.keys(EIGENE_WORTARTEN).filter(c => EIGENE_WORTARTEN[c] === g && vocab[c]).forEach(c => out.push(c)); });
  return out;
}
// Kategorien, die zu keiner der 4 Gruppen gehören (aktuell nur Zahlen),
// werden weiterhin flach direkt unter "Wortarten" angezeigt.
const UNGROUPED_FLAT_CATS = FLAT_CATS.filter(c => !Object.values(WORTART_GROUPS).flat().includes(c) && !EIGENE_WORTARTEN[c]);
// Oberkategorien, die selbst ein Vokabelpool sind: ein Klick übt alle ihre
// Unterkategorien gemeinsam — wie seit je bei „Substantive“.
const CAT_GROUP_POOLS = Object.assign({ Substantive: SUBSTANTIVE_THEMEN }, SUBSTANTIVE_GROUPS, WORTART_GROUPS);
function isCatGroup(name) { return !!name && Object.prototype.hasOwnProperty.call(CAT_GROUP_POOLS, name); }
function catGroupCats(name) { return (CAT_GROUP_POOLS[name] || []).filter(c => vocab[c]); }

function toggleMobileSidebar() {
  document.getElementById('sidebar').classList.toggle('expanded');
}
function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('expanded');
}
function updateMobileSidebarLabel(text) {
  const label = document.getElementById('sidebar-mobile-label');
  if (label) label.textContent = text;
  updateBlocksToolBtn();
}
// Handy: Knopf neben Vokabelliste/Alphabet öffnet die Blockwahl der gewählten Kategorie direkt;
// er zeigt, was gewählt ist: „alle“, ein Block („6–10“) oder „3/13“. Nur bei Kategorien mit mehreren Blöcken.
function updateBlocksToolBtn() {
  const btn = document.getElementById('blocks-tool-btn'); if (!btn) return;
  const cat = activeMain, c = cat && vocab[cat];
  const n = c && c.blocks ? getBlockCount(cat) + (c.newBlock && c.newBlock.length ? 1 : 0) : 0;
  btn.hidden = n < 2;
  if (n < 2) return;
  const sel = [...(selectedBlocksByCat[cat] || [])];
  const text = !sel.length || sel.length >= n ? 'alle' : sel.length === 1 ? getBlockLabel(sel[0], cat) : sel.length + '/' + n;
  document.getElementById('blocks-tool-n').textContent = text;
  btn.title = btn.ariaLabel = cat + ': Blöcke wählen (' + (text === 'alle' ? 'alle gewählt' : text + ' gewählt') + ')';
  btn.setAttribute('aria-label', btn.title);
}
// umbenannte Kategorien: alte gespeicherte Namen auf neue abbilden
const RENAMED_CATS = { 'Verben': 'Grundverben', 'Adverben': 'Adverbien', 'Wetter & Natur': 'Natur & Wetter (Adj.)', 'Begrüßungen': 'Begrüßungen & Redewendungen' };
function migrateCatName(c) { return RENAMED_CATS[c] || c; }
// aufgeteilte Kategorien (26.11.: Adverbien → Gruppe mit Unterkategorien): gespeicherte Auswahllisten
// nehmen statt der alten Kategorie alle neuen Unterkategorien
const SPLIT_CATS = { 'Adverbien': ['Grad & Menge','Einschätzung & Verbindung','Ort & Richtung','Zeit & Häufigkeit (Adv.)','Art & Weise','Zustand („es ist …“)'] };
function migrateCatNames(c) { const m = migrateCatName(c); return SPLIT_CATS[m] || [m]; }
const FAVORITE_CATS_STORAGE_KEY = 'vokabeltrainer-favorite-cats';
let favoriteCats = new Set();
function loadFavoriteCats() {
  try {
    const saved = localStorage.getItem(FAVORITE_CATS_STORAGE_KEY);
    if (saved) favoriteCats = new Set(JSON.parse(saved).flatMap(migrateCatNames));
  } catch (e) { console.warn('Sprachtool: Favoriten konnten nicht geladen werden.', e); }
}
function saveFavoriteCats() {
  try { localStorage.setItem(FAVORITE_CATS_STORAGE_KEY, JSON.stringify([...favoriteCats])); }
  catch (e) { console.warn('Sprachtool: Favoriten konnten nicht gespeichert werden.', e); }
}
function toggleFavoriteCat(catName) {
  if (favoriteCats.has(catName)) favoriteCats.delete(catName);
  else favoriteCats.add(catName);
  saveFavoriteCats();
  buildNav();
}
// Sortiert eine Liste von Kategorienamen so, dass Favoriten zuerst kommen
// (innerhalb der beiden Gruppen bleibt die ursprüngliche Reihenfolge erhalten).
function sortByFavorite(catNames) {
  const favs = catNames.filter(c => favoriteCats.has(c));
  const rest = catNames.filter(c => !favoriteCats.has(c));
  return [...favs, ...rest];
}
loadFavoriteCats();

// Stern-Knopf für Favoriten — identisch in Kacheln und Unterzeilen.
// Oberkategorien in der Seitenleiste: ein Klick klappt auf/zu, ein Doppelklick übt alle
// Wörter aller Unterkategorien. Eigene Erkennung statt dblclick, weil buildNav die Knöpfe
// nach dem ersten Klick neu baut (der Browser sähe sonst zwei verschiedene Ziele).
const NAV_DOPPEL_MS = 400;
let navTipp = { key: null, t: 0 };
function navGroupTap(key, einfach, doppelt) {
  const now = Date.now();
  if (navTipp.key === key && now - navTipp.t < NAV_DOPPEL_MS) { navTipp = { key: null, t: 0 }; doppelt(); }
  else { navTipp = { key, t: now }; einfach(); }
}
const NAV_GROUP_TITLE = 'Klick: auf- und zuklappen · Doppelklick: alle Wörter üben';
function makeFavStar(key) {
  const isFav = favoriteCats.has(key);
  const star = document.createElement('button');
  star.className = 'tile-fav-btn' + (isFav ? ' active' : '');
  star.innerHTML = '<i class="ti ' + (isFav ? 'ti-star-filled' : 'ti-star') + '" aria-hidden="true"></i>';
  star.title = isFav ? 'Aus Favoriten entfernen' : 'Als Favorit markieren';
  star.onclick = (e) => { e.stopPropagation(); toggleFavoriteCat(key); };
  return star;
}

// Kachel der ersten Ebene (Alle, Auswahl, Substantive, Wortartgruppen …).
function makeNavTile(key, label, isActive, onclick, opensOverlay, favoritable) {
  const btn = document.createElement('button');
  btn.className = 'tile' + (isActive ? ' active' : '');
  btn.innerHTML = '<i class="ti ' + (CAT_ICONS[key] || 'ti-book') + '" aria-hidden="true"></i><span>' + label + '</span>';
  if (isCatGroup(key)) btn.title = label + ' · ' + NAV_GROUP_TITLE;
  btn.onclick = () => {
    onclick();
    if (key !== 'multi' && !opensOverlay) { closeMobileSidebar(); updateMobileSidebarLabel(label); }
  };
  if (!favoritable) return btn;
  const wrap = document.createElement('div');
  wrap.className = 'tile-wrap';
  wrap.appendChild(btn);
  wrap.appendChild(makeFavStar(key));
  return wrap;
}

// Kategoriezeile der zweiten Ebene: Knopf (öffnet die Gruppenauswahl) + Stern.
function makeCatRow(cat) {
  const selCount = (selectedBlocksByCat[cat] || new Set()).size;
  const btn = document.createElement('button');
  btn.className = 'sub-btn' + (activeMain === cat ? ' active' : '');
  const alle = getAllWordsOfCat(cat), fertig = alle.filter(hasCorrectAnswer).length;
  const anteil = alle.length ? Math.round(fertig / alle.length * 100) : 0;
  const nBlocks = vocab[cat] && vocab[cat].blocks ? getBlocksOfCat(cat).length + ((vocab[cat].newBlock || []).length ? 1 : 0) : 0;
  btn.title = cat + ' · ' + fertig + ' von ' + alle.length + ' erledigt' + (selCount > 0 ? ' · ' + selCount + (nBlocks ? ' von ' + nBlocks + ' Blöcken' : (selCount === 1 ? ' Block' : ' Blöcke')) + ' gewählt' : '');
  btn.style.setProperty('--sub-p', anteil + '%');
  btn.dataset.cat = cat;
  // Blockzahl nur zeigen, wenn nicht alle Blöcke gewählt sind (ein Klick wählt ohnehin alle)
  const teilweise = selCount > 0 && !(nBlocks && selCount >= nBlocks);
  btn.innerHTML = '<i class="ti ' + (CAT_ICONS[cat] || 'ti-book') + '" aria-hidden="true"></i><span class="sub-btn-name">'
    + cat + '</span>' + (teilweise ? '<span class="sub-btn-sel" aria-label="' + selCount + (selCount === 1 ? ' Block' : ' Blöcke') + ' gewählt">' + selCount + '</span>' : '')
    + '<span class="sub-btn-count">' + alle.length + '</span>';
  btn.title += ' · Klick: alle Wörter üben';
  btn.onclick = (e) => { e.stopPropagation(); selectWholeCat(cat); };
  const wrap = document.createElement('div');
  wrap.className = 'tile-wrap';
  wrap.appendChild(btn);
  if (vocab[cat] && vocab[cat].blocks) wrap.appendChild(makeBlockPickBtn(cat));
  if (activeMain === cat) wrap.classList.add('tile-wrap-active');
  wrap.appendChild(makeFavStar(cat));
  return wrap;
}

// Aufgeklappte Liste von Kategoriezeilen (Favoriten zuerst).
function makeCatList(cats, extraClass, themenAb) {
  const wrap = document.createElement('div');
  wrap.className = 'sub-inline open' + (extraClass ? ' ' + extraClass : '');
  const liste = sortByFavorite(cats);
  // Verben (16.11.): Zwischenzeilen „Grundwortschatz“ / „Themen“ – nur ohne umsortierte Favoriten
  const trenner = themenAb && liste.every((c, i) => c === cats[i]);
  const zeile = t => { const d = document.createElement('div'); d.className = 'sub-trenner'; d.textContent = t; wrap.appendChild(d); };
  liste.forEach(cat => {
    if (trenner && cat === liste[0]) zeile('Grundwortschatz');
    if (trenner && cat === themenAb) zeile('Themen');
    wrap.appendChild(makeCatRow(cat));
  });
  return wrap;
}

// Wechselt die Hauptkategorie und baut Navigation, Fortschritt und Karte neu auf.
function selectMainCat(key) {
  activeMain = key; activeSub = null; expandedMain = null; expandedTheme = null;
  buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}

// Doppelklick auf eine Oberkategorie: aufgeklappt lassen und alle ihre Wörter üben
function practiseCatGroup(groupName, expand) {
  expand();
  activateCatGroup(groupName);
  saveSelection(); buildNav(); updateInfoPanel();
  closeMobileSidebar(); updateMobileSidebarLabel(groupName);
}
// Unterkategorie (z. B. Kleidung): ein Klick wählt alle Wörter der Kategorie
function selectWholeCat(cat) {
  const c = vocab[cat]; if (!c) return;
  if (c.blocks) {
    const idx = Array.from({ length: getBlockCount(cat) }, (_, i) => i);
    if (c.newBlock && c.newBlock.length) idx.push('new');
    selectedBlocksByCat[cat] = new Set(idx);
  }
  activeMain = cat; activeSub = null;
  saveSelection();
  closeMobileSidebar(); updateMobileSidebarLabel(cat);
  buildNav(); updateProgress(); updateInfoPanel(); nextWord();
}
// kleiner Knopf neben einer Kategorie: Blöcke einzeln wählen (die bisherige Auswahl)
function makeBlockPickBtn(cat) {
  const b = document.createElement('button');
  b.className = 'tile-fav-btn tile-blocks-btn';
  b.innerHTML = '<i class="ti ti-list-details" aria-hidden="true"></i>';
  b.title = 'Blöcke einzeln wählen'; b.setAttribute('aria-label', cat + ': Blöcke einzeln wählen');
  b.onclick = (e) => { e.stopPropagation(); openBlockPicker(cat); };
  return b;
}

// Setzt eine Oberkategorie als Pool: alle ihre Unterkategorien kommen dran.
function activateCatGroup(groupName) {
  if (!isCatGroup(groupName)) return;
  activeMain = groupName; activeSub = null;
  updateProgress();
  nextWord();
}

// Baut die Seitenleiste neu auf: feste Kacheln, Substantive (zweistufig),
// Wortartgruppen (zweistufig) und die ungruppierten Reste.
function buildNav() {
  saveSelection();
  const mr = document.getElementById('main-row');
  mr.innerHTML = '';

  mr.appendChild(makeNavTile('all', 'Alle', activeMain === 'all', () => selectMainCat('all')));
  mr.appendChild(makeNavTile('multi', selectedCats.size > 0 ? `Auswahl (${selectedCats.size})` : 'Auswahl',
    activeMain === 'multi', () => openCategoryPicker()));

  const bookmarkCount = computeBookmarkedWords().length;
  mr.appendChild(makeNavTile('bookmarks', bookmarkCount > 0 ? `Merkliste (${bookmarkCount})` : 'Merkliste',
    activeMain === 'bookmarks', () => selectMainCat('bookmarks')));

  if (activeMain === 'bookmarks' && bookmarkCount > 0) {
    const clearBtn = document.createElement('button');
    clearBtn.className = 'tile tile-clear-bookmarks';
    clearBtn.title = 'Merkliste leeren';
    clearBtn.innerHTML = '<i class="ti ti-trash" aria-hidden="true"></i>';
    clearBtn.onclick = (e) => {
      e.stopPropagation();
      if (!confirm('Merkliste wirklich leeren? Alle ' + bookmarkCount + ' gemerkten Wörter werden entfernt.')) return;
      bookmarkedWords.clear();
      saveBookmarks();
      updateBookmarkBtnIcon();
      selectMainCat('bookmarks');
    };
    mr.appendChild(clearBtn);
  }

  const divider = document.createElement('div');
  divider.className = 'sidebar-divider';
  mr.appendChild(divider);

  // ── Stufe 1: Substantive (Themen liegen zwei Ebenen tiefer) ──
  const substantiveActive = activeMain === 'Substantive' || SUBSTANTIVE_THEMEN.includes(activeMain)
    || !!SUBSTANTIVE_GROUPS[activeMain];
  mr.appendChild(makeNavTile('Substantive', 'Substantive', substantiveActive, () => navGroupTap('Substantive', () => {
    if (expandedMain === 'Substantive') { expandedMain = null; expandedTheme = null; }
    else { expandedMain = 'Substantive'; expandedTheme = null; }
    buildNav();
  }, () => practiseCatGroup('Substantive', () => { expandedMain = 'Substantive'; expandedTheme = null; })), true));

  if (expandedMain === 'Substantive') {
    const groupWrap = document.createElement('div');
    groupWrap.className = 'sub-inline open';
    Object.keys(SUBSTANTIVE_GROUPS).forEach(groupName => {
      const groupCats = SUBSTANTIVE_GROUPS[groupName];
      const groupBtn = document.createElement('button');
      groupBtn.className = 'sub-btn' + (activeMain === groupName || expandedTheme === groupName
        || groupCats.includes(activeMain) ? ' active' : '');
      groupBtn.innerHTML = '<i class="ti ' + (SUBSTANTIVE_GROUP_ICONS[groupName] || 'ti-folder') + '" aria-hidden="true"></i><span>' + groupName + '</span>';
      groupBtn.title = groupName + ' · ' + NAV_GROUP_TITLE;
      groupBtn.onclick = (e) => {
        e.stopPropagation();
        navGroupTap(groupName, () => { expandedTheme = expandedTheme === groupName ? null : groupName; buildNav(); },
          () => practiseCatGroup(groupName, () => { expandedTheme = groupName; }));
      };
      groupWrap.appendChild(groupBtn);
      if (expandedTheme === groupName) groupWrap.appendChild(makeCatList(groupCats, 'sub-inline-nested'));
    });
    mr.appendChild(groupWrap);
  }

  // ── Wortartgruppen (Verben, Adjektive, …) ──
  Object.keys(WORTART_GROUPS).forEach(groupName => {
    const groupCats = WORTART_GROUPS[groupName];
    mr.appendChild(makeNavTile(groupName, groupName,
      activeMain === groupName || expandedTheme === groupName || groupCats.includes(activeMain), () => navGroupTap(groupName,
        () => { expandedTheme = expandedTheme === groupName ? null : groupName; buildNav(); },
        () => practiseCatGroup(groupName, () => { expandedTheme = groupName; })), true));
    if (expandedTheme === groupName) mr.appendChild(makeCatList(groupCats, 'sub-inline-nested', groupName === 'Verben' ? VERB_THEMEN_AB : null));
    Object.keys(EIGENE_WORTARTEN).filter(c => EIGENE_WORTARTEN[c] === groupName && vocab[c]).forEach(c => mr.appendChild(makeFlatCatTile(c)));
  });

  // ── Ungruppierte Reste (aktuell nur Zahlen) ──
  sortByFavorite(UNGROUPED_FLAT_CATS).forEach(cat => mr.appendChild(makeFlatCatTile(cat)));
}
// Kachel für eine Kategorie direkt unter den Wortarten (Adverbien, Zahlen)
function makeFlatCatTile(cat) {
  const shortLabel = cat.length > 9 ? cat.slice(0, 8) + '…' : cat;
  // wie bei den Unterkategorien: erledigt / gesamt (vorher stand hier die Zahl der gewählten Blöcke)
  const alle = getAllWordsOfCat(cat), total = alle.length, fertig = alle.filter(hasCorrectAnswer).length;
  const label = `${shortLabel} (${fertig}/${total})`;
  const t = makeNavTile(cat, label, activeMain === cat, () => selectWholeCat(cat), true, true);
  t.querySelector('.tile').title = cat + ' · ' + fertig + ' von ' + total + ' erledigt · Klick: alle Wörter üben';
  t.querySelector('.tile').dataset.cat = cat; t.querySelector('.tile').dataset.short = shortLabel;
  if (vocab[cat] && vocab[cat].blocks) t.insertBefore(makeBlockPickBtn(cat), t.lastChild);
  if (activeMain === cat) t.classList.add('tile-wrap-active');
  return t;
}

// ── Transliteration: nach der Aussprache oder Buchstabe für Buchstabe ──
// Buchstaben: das feste deutsche Schema (з→s, ж→sch, ц→z, в→w, х→ch, щ→schtsch, ё→jo,
// ы→y, ь→', с→ss zwischen Vokalen, е→je am Wortanfang und nach Vokal/ь/ъ) – so steht
// es auch in den Daten (w.tr).
const TR_MAP = { а:'a', б:'b', в:'w', г:'g', д:'d', ж:'sch', з:'s', и:'i', й:'j', к:'k', л:'l', м:'m', н:'n', о:'o',
  п:'p', р:'r', т:'t', у:'u', ф:'f', х:'ch', ц:'z', ч:'tsch', ш:'sch', щ:'schtsch', ы:'y', ь:"'", ъ:'', э:'e', ю:'ju', я:'ja', ё:'jo' };
const TR_VOWELS = 'аеёиоуыэюя';
function trLettersWord(w) {
  const lw = w.toLowerCase();
  let out = '';
  for (let i = 0; i < lw.length; i++) {
    const ch = lw[i], prev = lw[i - 1] || '', next = lw[i + 1] || '';
    let t;
    if (ch === 'е') t = (i === 0 || 'аеёиоуыэюяьъ'.includes(prev)) ? 'je' : 'e';
    else if (ch === 'с') t = (prev && next && TR_VOWELS.includes(prev) && TR_VOWELS.includes(next)) ? 'ss' : 's';
    else t = TR_MAP[ch] !== undefined ? TR_MAP[ch] : ch;
    if (w[i] !== lw[i] && t) t = t.charAt(0).toUpperCase() + t.slice(1);   // Großbuchstabe (Namen)
    out += t;
  }
  return out;
}
function trLetters(ru) { return String(ru).replace(/[А-Яа-яЁё]+/g, trLettersWord); }
// Aussprache: dieselbe Umschrift, vorher werden die Laute so umgeschrieben, wie man sie
// spricht – Auslautverhärtung (хлеб → chlep), Angleichung an den Nachbarlaut (вокзал →
// wogsal, всё → fsjo), stumme Konsonanten (здравствуйте, праздник, солнце, честный, тридцать),
// -ться/-тся wie [za], -ого/-его wie [owo/ewo]. Unbetonte Vokale bleiben stehen, weil die
// Betonung nicht hinterlegt ist.
const TR_SPEECH_WORDS = { 'что': 'schto', 'чтобы': 'schtoby', 'конечно': 'koneschno', 'скучно': 'skuschno', 'скучный': 'skuschnyj',
  'его': 'jewo', 'ничего': 'nitschewo', 'сегодня': 'sewodnja', 'сегодняшний': 'sewodnjaschnij', 'бог': 'boch' };
const TR_OGO_KEEP = ['много', 'немного', 'дорого', 'недорого', 'строго', 'убого'];
function trSpeechWord(w) {
  const lw = w.toLowerCase().replace(/ё/g, 'ё');
  const fix = TR_SPEECH_WORDS[lw];
  let out;
  if (fix) out = fix;
  else {
    let s = lw;
    s = s.replace(/т?ь?ся$/, m => /^ть?ся$/.test(m) ? 'ца' : m);            // -ться/-тся → [ца]
    s = s.replace(/вств/g, 'ств').replace(/стн/g, 'сн').replace(/здн/g, 'зн').replace(/лнц/g, 'нц').replace(/рдц/g, 'рц').replace(/[дт]ц/g, 'ц');
    s = s.replace(/[сз]ч/g, 'щ');                                             // счастье → щастье
    if (s.length > 3 && /[ое]го$/.test(s) && !TR_OGO_KEEP.includes(s)) s = s.replace(/го$/, 'во');
    s = s.replace(/г(?=[кч])/g, 'х');                                         // лёгкий → лёхкий
    const stl = { б: 'п', в: 'ф', г: 'к', д: 'т', з: 'с', ж: 'ш' }, sth = { к: 'г', п: 'б', т: 'д', с: 'з', ф: 'в', ш: 'ж' };
    s = s.replace(/[бвгдзж](?=[кпстфхцчшщ])/g, c => stl[c]);                 // vor stimmlosem Laut stimmlos
    s = s.replace(/[кптсфш](?=[бгджз])/g, c => sth[c]);                      // vor stimmhaftem Laut stimmhaft
    s = s.replace(/[бвгдзж](?=ь?$)/, c => stl[c]);                            // Auslautverhärtung
    out = trLettersWord(s);
  }
  if (w[0] !== lw[0]) out = out.charAt(0).toUpperCase() + out.slice(1);
  return out;
}
function trSpeech(ru) { return String(ru).replace(/[А-Яа-яЁё]+/g, trSpeechWord); }
// Umschrift eines Worts in der gewählten Art (bei „aus“ die Aussprache, z. B. für die Liste)
function trFor(w, mode) {
  const m = mode || (transcriptionMode === 'off' ? 'speech' : transcriptionMode);
  return m === 'letters' ? (w.tr || trLetters(w.ru)) : trSpeech(w.ru);
}
const TR_MODE_LABEL = { speech: 'Aussprache', letters: 'Buchstaben', off: 'Transliteration aus' };
// Schalter: Aussprache → Buchstaben → aus → Aussprache
function toggleTranscription() {
  setTranscriptionMode({ speech: 'letters', letters: 'off', off: 'speech' }[transcriptionMode] || 'speech');
}
function setTranscriptionMode(mode) {
  transcriptionMode = ['speech', 'letters', 'off'].includes(mode) ? mode : 'speech';
  showTranscription = transcriptionMode !== 'off';
  saveSelection();
  applyTranscriptionButton();
  renderTranscription();
  if (appView === 'reading' && readState.id) renderReading();
  const al = document.getElementById('overlay-alphabet'); if (al && al.classList.contains('open')) renderAlphabet();
}
// Zustand des Transliterations-Knopfs in der Werkzeugleiste
function applyTranscriptionButton() {
  const btn = document.getElementById('transcription-btn');
  if (!btn) return;
  btn.classList.toggle('active', showTranscription);
  // drei Zustände: kein aria-pressed (an/aus), der Zustand steht in der Beschriftung
  btn.setAttribute('aria-label', 'Transliteration: ' + TR_MODE_LABEL[transcriptionMode] + ' (weiter mit Klick)');
  const icon = document.getElementById('transcription-btn-icon');
  if (icon) icon.className = 'ti ' + (transcriptionMode === 'off' ? 'ti-eye-off' : transcriptionMode === 'letters' ? 'ti-abc' : 'ti-eye');
  const label = document.getElementById('transcription-btn-label');
  if (label) label.textContent = TR_MODE_LABEL[transcriptionMode];
  document.querySelectorAll('#translit-seg button').forEach(b => { const on = b.dataset.mode === transcriptionMode; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on ? 'true' : 'false'); });
  if (typeof updateSettingsSummaries === 'function') updateSettingsSummaries();
}
function renderTranscription(forceShow) {
  // forceShow wird nach einer Antwort verwendet, um die Transkription auch im
  // Hörmodus oder im DE→RU-Modus kurz einzublenden — aber nur, wenn der
  // Transkriptions-Schalter selbst eingeschaltet ist.
  const show = showTranscription && (forceShow || quizDirection === 'ru-de');
  const el = document.getElementById('transcription');
  if (!show || !currentWord) { el.textContent = ''; return; }
  const kurz = cardRu(currentWord) !== currentWord.ru;
  el.textContent = '[ ' + trFor(kurz ? { ru: cardRu(currentWord), tr: currentWord.tr && String(currentWord.tr).split(' / ')[0] } : currentWord) + ' ]';
}

function weightedPick(pool, weightFn) {
  const fn = weightFn || getWeight;
  const weights = pool.map(w => fn(w));
  const total = weights.reduce((a,b) => a+b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < pool.length; i++) { r -= weights[i]; if (r <= 0) return pool[i]; }
  return pool[pool.length - 1];
}

// Blendet Karte und Eingabebereich aus (für „alles gelernt" und leeren Pool).
function hideCardArea() {
  document.getElementById('word-card').style.display = 'none';
  document.getElementById('input-row').style.display = 'none';
  document.getElementById('mc-grid').classList.remove('visible');
  document.getElementById('result-banner').style.display = 'none';
  document.getElementById('next-btn').style.display = 'none';
  const flipRow = document.getElementById('flip-row');
  if (flipRow) flipRow.style.display = 'none';
}

function showCaughtUp(pool) {
  hideCardArea();
  document.getElementById('caught-up-icon').className = 'ti ti-confetti';
  document.getElementById('caught-up-title').textContent = 'Alles gelernt!';
  document.getElementById('caught-up-sub').textContent = '';
  document.getElementById('caught-up-sub').style.display = 'none';
  document.getElementById('caught-up-btn').style.display = 'none';
  document.getElementById('caught-up-reset').style.display = 'inline-flex';
  // Aufdecken-Modus: Enter setzt zurück, 3 holt das zuletzt bewertete Wort zurück
  document.getElementById('caught-up-reset-kbd').style.display = quizMode === 'flip' ? '' : 'none';
  document.getElementById('caught-up-undo').style.display = (quizMode === 'flip' && flipUndo) ? 'inline-flex' : 'none';
  document.getElementById('caught-up-panel').style.display = 'flex';
}
// „Alles gelernt!“ mit Zurücksetzen-Knopf wird gerade angezeigt
function caughtUpShown() {
  const p = document.getElementById('caught-up-panel'), r = document.getElementById('caught-up-reset');
  return !!p && p.style.display === 'flex' && !!r && r.style.display !== 'none';
}
function showEmptyPool() {
  hideCardArea();
  document.getElementById('caught-up-reset').style.display = 'none';
  document.getElementById('caught-up-undo').style.display = 'none';
  document.getElementById('caught-up-sub').style.display = '';
  const icon = document.getElementById('caught-up-icon');
  const title = document.getElementById('caught-up-title');
  const btn = document.getElementById('caught-up-btn');
  if (activeMain === 'bookmarks') {
    icon.className = 'ti ti-bookmark';
    title.textContent = 'Merkliste ist leer';
    document.getElementById('caught-up-sub').textContent = 'Markiere Wörter mit dem Lesezeichen-Symbol, um sie hier zu sammeln.';
  } else {
    icon.className = 'ti ti-info-circle';
    title.textContent = 'Keine Wörter ausgewählt';
    document.getElementById('caught-up-sub').textContent = 'Wähle mindestens eine Gruppe (Block) für diese Kategorie aus.';
    if (vocab[activeMain] && vocab[activeMain].blocks) {
      btn.textContent = 'Gruppen wählen';
      btn.onclick = () => openBlockPicker(activeMain);
      btn.style.display = 'block';
      document.getElementById('caught-up-panel').style.display = 'flex';
      return;
    }
  }
  btn.style.display = 'none';
  document.getElementById('caught-up-panel').style.display = 'flex';
}
function hideCaughtUp() {
  document.getElementById('caught-up-panel').style.display = 'none';
  document.getElementById('word-card').style.display = '';
}

// Wählt das nächste Wort aus dem aktuellen Pool. Liefert null, wenn nichts
// ansteht — dann wurde schon die passende Meldung angezeigt.
function pickNextWord() {
  const fullPool = getPool();
  if (!fullPool.length) { showEmptyPool(); return null; }

  // nur offene Wörter (noch nicht richtig beantwortet); sind alle erledigt → „Alles gelernt!“
  if (activeMain === 'exam') {
    // Abschluss: jedes Wort der Stufe genau einmal, Erstversuch zählt
    const rest = fullPool.filter(w => !(getKey(w) in levelExam.first));
    if (!rest.length) { showExamResult(); return null; }
    return weightedPick(rest, () => 1);
  }
  let pool = fullPool.filter(w => !hasCorrectAnswer(w));
  if (!pool.length) { showCaughtUp(fullPool); return null; }
  if (activeMain === 'due' && homeDueOrder === 'alt') {
    const due = w => lifeNextDue(lifeVocabEntry(w)) || 0;
    return pool.reduce((a, w) => due(w) < due(a) ? w : a);
  }
  pool = applyLevelOrder(pool);
  let candidate = weightedPick(pool, getWeight);
  // zweiter Versuch, damit nicht zweimal hintereinander dasselbe Wort kommt
  if (pool.length > 1 && currentWord && candidate.ru === currentWord.ru) candidate = weightedPick(pool, getWeight);
  return candidate;
}

// Baut die Karte für ein Wort auf: Anzeige, Aussprache, Eingabebereich je Modus.
// Vollendete Partner ausblenden (16.11.): Auf Verbkarten mit Aspektpaar („просить / попросить“)
// zeigt die Karte dann nur das unvollendete Verb – Anzeige, Lösung, Umschrift, Vorlesen und
// Mehrfachauswahl. Als Antwort gilt weiter jede Form (ruAlt). Bewegungsverb-Paare (идти / ходить) bleiben ganz.
let hidePf = false;
function isAspectPairCard(w) {
  const t = w && MERGED_CARDS[w.ru];
  if (!t || t.length !== 2) return false;
  try { if (MOTION_INDET.includes(t[1])) return false; } catch (e) { return false; }
  return WORTART_GROUPS['Verben'].includes(getWordCategory(w));
}
// russische Anzeige einer Karte nach dem Schalter
function cardRu(w) { return w && hidePf && isAspectPairCard(w) ? MERGED_CARDS[w.ru][0] : (w ? w.ru : ''); }
function applyPfButton() {
  const btn = document.getElementById('pf-btn'); if (!btn) return;
  btn.style.display = isAspectPairCard(currentWord) ? '' : 'none';
  btn.classList.toggle('active', hidePf);
  btn.setAttribute('aria-pressed', hidePf ? 'true' : 'false');
  const t = hidePf ? 'Vollendeten Partner auf Verbkarten wieder zeigen' : 'Vollendeten Partner auf Verbkarten ausblenden';
  btn.title = t; btn.setAttribute('aria-label', t);
  const ic = document.getElementById('pf-btn-icon'); if (ic) ic.className = 'ti ' + (hidePf ? 'ti-eye-off' : 'ti-eye');
}
function togglePfVisible() {
  hidePf = !hidePf; saveSelection(); applyPfButton();
  if (!currentWord) return;
  const useRu = quizDirection === 'de-ru';
  if (!useRu) { const el = document.getElementById('russian-word'); el.textContent = cardRu(currentWord); }
  const rv = document.getElementById('correct-reveal-text');
  if (rv && useRu && document.getElementById('correct-reveal').style.display === 'block') rv.textContent = cardRu(currentWord);
  if (quizMode === 'mc' && !answered) renderMC();
  renderTranscription(answered);
}
function renderCard(word) {
  currentWord = word;
  const wordEl = document.getElementById('russian-word');
  wordEl.textContent = quizDirection === 'de-ru' ? getDeDisplay(currentWord) : cardRu(currentWord);
  applyPfButton();
  // Sprache auszeichnen, damit Screenreader russische Wörter russisch lesen
  wordEl.lang = quizDirection === 'de-ru' ? 'de' : 'ru';
  { const n = wordEl.textContent.length; wordEl.dataset.len = n > 22 ? 'sehrlang' : n > 13 ? 'lang' : ''; }
  const revealEl = document.getElementById('correct-reveal-text');
  if (revealEl) revealEl.lang = quizDirection === 'de-ru' ? 'ru' : 'de';
  renderTranscription();
  const speakBtn = document.getElementById('speak-btn');
  if (speakBtn) speakBtn.style.display = (quizDirection === 'ru-de') ? '' : 'none';
  // Auto-Vorlesen nur, wenn die Vokabeln zu sehen sind – sonst beim Wechsel dorthin nachholen
  cardSpeakPending = false;
  if (autoplayAudio && quizDirection === 'ru-de') {
    if (appView === 'vocab') speak(cardRu(currentWord)); else cardSpeakPending = true;
  }
  updateBookmarkBtnIcon();
  const lvEl = document.getElementById('card-level');
  if (lvEl) { const lv = wordLevel(word); lvEl.innerHTML = lvlBadge(lv); lvEl.dataset.lv = lv || ''; }
  { const ce = document.getElementById('card-cat'); if (ce) { const c = getWordCategory(word); ce.textContent = c; ce.title = c ? 'Kategorie: ' + c : ''; } }

  document.getElementById('correct-reveal').style.display = 'none';
  { const sd = document.getElementById('sentence-diff'); if (sd) { sd.classList.remove('visible'); sd.style.display = 'none'; } }
  document.getElementById('word-card').className = '';
  document.getElementById('result-banner').className = '';
  document.getElementById('result-banner').style.display = 'none';
  document.getElementById('next-btn').style.display = 'none';

  const flipRow = document.getElementById('flip-row');
  flipRow.style.display = quizMode === 'flip' ? 'flex' : 'none';
  document.getElementById('flip-judge').classList.remove('visible');
  document.getElementById('flip-show-btn').style.display = '';
  const undoBtn = document.getElementById('flip-undo-btn');
  if (undoBtn) undoBtn.style.display = (quizMode === 'flip' && flipUndo) ? '' : 'none';

  const inputRow = document.getElementById('input-row');
  if (quizMode === 'flip') {
    // Karteikarten-Modus: erst aufdecken, dann selbst bewerten
    inputRow.style.display = 'none';
    document.getElementById('mc-grid').classList.remove('visible');
  } else if (quizMode === 'mc') {
    inputRow.style.display = 'none';
    renderMC();
  } else {
    inputRow.style.display = 'flex';
    document.getElementById('mc-grid').classList.remove('visible');
    const ansEl = document.getElementById('answer-input');
    ansEl.value = '';
    ansEl.className = '';
    ansEl.placeholder = quizDirection === 'de-ru' ? 'Russisches Wort…' : 'Deutsche Übersetzung…';
    ansEl.lang = quizDirection === 'de-ru' ? 'ru' : 'de';
    // Auf Mobilgeräten NICHT automatisch fokussieren: das würde die Tastatur
    // öffnen und das Interface ungewollt nach unten scrollen.
    if (window.innerWidth > 700) ansEl.focus();
  }
}

// Nächstes Wort zeigen. forceWord überspringt die Auswahl (Rückgängig im
// Aufdecken-Modus zeigt gezielt das zuletzt bewertete Wort erneut).
function nextWord(forceWord) {
  answered = false;
  const word = forceWord || pickNextWord();
  if (!word) return;
  hideCaughtUp();
  renderCard(word);
}

// ── Aufdecken-Modus (Karteikarte) ────────────────────────────
// DE → RU: Auto-Vorlesen spricht das russische Wort erst, wenn die Antwort feststeht
// (Prüfen, Auswahl, Aufdecken, Auflösen) – vorher würde es die Lösung verraten.
function speakAnswerAuto() {
  if (autoplayAudio && quizDirection === 'de-ru' && currentWord) speak(cardRu(currentWord));
}
function flipReveal() {
  if (!currentWord || answered) return;
  const useRu = quizDirection === 'de-ru';
  document.getElementById('correct-reveal-text').textContent = useRu ? cardRu(currentWord) : getDeDisplay(currentWord);
  document.getElementById('correct-reveal').className = '';
  document.getElementById('correct-reveal').style.display = 'block';
  renderTranscription(true);
  document.getElementById('speak-btn').style.display = '';
  speakAnswerAuto();
  document.getElementById('flip-show-btn').style.display = 'none';
  document.getElementById('flip-judge').classList.add('visible');
  flipShowAnswerAboveBar();
}
// Handy: die feste Knopfleiste darf die aufgedeckte Antwort nicht verdecken – sonst so weit rollen,
// dass die Antwort direkt über „Gewusst“/„Nicht gewusst“ steht
function flipShowAnswerAboveBar() {
  if (!window.matchMedia || !matchMedia('(max-width: 700px)').matches) return;
  requestAnimationFrame(() => {
    const ans = document.getElementById('correct-reveal'), bar = document.getElementById('flip-row');
    if (!ans || !bar || ans.style.display === 'none') return;
    const a = ans.getBoundingClientRect(), b = bar.getBoundingClientRect();
    const zuViel = a.bottom - (b.top - 6);
    if (zuViel > 0) window.scrollBy({ top: zuViel, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
}
// Selbsteinschätzung: zählt wie eine richtige bzw. falsche Antwort
// Letzte Selbsteinschätzung, um sie zurücknehmen zu können
let flipUndo = null;
function flipJudge(known) {
  if (!currentWord || answered) return;
  answered = true;
  const k = getKey(currentWord);
  flipUndo = {
    word: currentWord,
    known,
    prevScore: scores[k] ? JSON.parse(JSON.stringify(scores[k])) : null,
    prevLife: lifeSnap(loadLifetime().v, k),
    prevExam: !!(levelExam && k in levelExam.first),
    wasInSessionWrong: sessionWrong.some(x => x.ru === currentWord.ru),
    prevStreak: streak,
  };
  updateScore(currentWord, known);
  if (known) { correct++; streak++; updateSessionButton(); }
  else { wrong++; streak = 0; noteSessionWrong(currentWord); }
  updateProgress();
  // Im Aufdecken-Modus geht es ohne Zwischenschritt direkt weiter
  nextWord();
}

// Nimmt die letzte Bewertung im Aufdecken-Modus zurück: SRS-Stand, Runden-
// zähler und Fehlerliste werden auf den Stand davor gesetzt, das Wort kommt
// erneut (unaufgedeckt) auf die Karte.
function undoFlip() {
  if (!flipUndo) return;
  const u = flipUndo;
  flipUndo = null;
  const k = getKey(u.word);
  if (u.prevScore) scores[k] = u.prevScore; else delete scores[k];
  saveScores();
  lifeRestore(loadLifetime().v, k, u.prevLife);
  if (levelExam && !u.prevExam && k in levelExam.first) { delete levelExam.first[k]; saveLevelExam(); }
  if (u.known) correct = Math.max(0, correct - 1);
  else {
    wrong = Math.max(0, wrong - 1);
    if (!u.wasInSessionWrong) {
      const i = sessionWrong.findIndex(x => x.ru === u.word.ru);
      if (i >= 0) sessionWrong.splice(i, 1);
    }
  }
  streak = u.prevStreak;
  updateSessionButton();
  updateProgress();
  nextWord(u.word);
}

function setMode(mode) {
  if (mode === 'sentence') mode = 'free';   // Satzbau-Modus entfernt
  flipUndo = null;
  quizMode = mode;
  document.getElementById('mode-btn-free').classList.toggle('active', mode === 'free');
  document.getElementById('mode-btn-mc').classList.toggle('active', mode === 'mc');
  document.getElementById('mode-btn-flip').classList.toggle('active', mode === 'flip');
  updateCyrKeyboard();
  saveSelection();
  nextWord();
}

// Zerlegt einen Satz in klickbare Tokens (Wörter inkl. angehängter Satzzeichen).
function tokenizeSentence(s) {
  return s.trim().split(/\s+/);
}
function normalizeToken(s) {
  return s.toLowerCase().replace(/ё/g, 'е').replace(/[.,!?;:„“"'…]/g, '');
}
function normalizeSentenceText(s) {
  return s.trim().toLowerCase().replace(/ё/g, 'е').replace(/[.,!?;:„“"'…]/g, '').replace(/\s+/g, ' ').trim();
}
// ── Wort-für-Wort-Abgleich ─────────────────────────────────────
// Richtet zwei Tokenfolgen über die längste gemeinsame Teilfolge aneinander aus
// und liefert je Position, ob das Wort passt, nur ein Tippfehler ist oder fehlt.
function diffSentenceTokens(userTokens, targetTokens) {
  const n = userTokens.length, m = targetTokens.length;
  const dp = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  const eq = (i, j) => normalizeToken(userTokens[i]) === normalizeToken(targetTokens[j]);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = eq(i, j) ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out = [];
  let i = 0, j = 0;
  while (i < n && j < m) {
    if (eq(i, j)) { out.push({ kind: 'ok', word: userTokens[i] }); i++; j++; }
    else if (dp[i + 1][j] >= dp[i][j + 1]) {
      // Ein abweichendes Wort: Tippfehler oder echter Fehler? Sind beide
      // Formen desselben Wortes in den Tabellen hinterlegt (книге/книгу),
      // ist es ein Grammatikfehler — auch bei Abstand 1.
      const uTok = normalizeToken(userTokens[i]), tTok = normalizeToken(targetTokens[j]);
      const sameLemma = getFormVariants(tTok).some(v => normalizeToken(v) === uTok);
      const near = !sameLemma && levenshtein(uTok, tTok) <= 1;
      out.push({ kind: near ? 'typo' : 'wrong', word: userTokens[i], expected: targetTokens[j] });
      i++; if (near || sameLemma) j++;
    } else { out.push({ kind: 'missing', word: targetTokens[j] }); j++; }
  }
  while (i < n) { out.push({ kind: 'wrong', word: userTokens[i] }); i++; }
  while (j < m) { out.push({ kind: 'missing', word: targetTokens[j] }); j++; }
  return out;
}

// Baut aus dem Abgleich eine farbige Zeile: richtig, Tippfehler, falsch, fehlend.
function renderSentenceDiff(userTokens, targetTokens) {
  const esc = t => t.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  if (!formVariantIndex) formVariantIndex = buildFormVariantIndex();
  // Für falsche/fehlende Wörter, die in einer Grammatiktabelle stehen, wird ein
  // Sprunglink angeboten, der das passende Panel mit dem Wort vorausgewählt öffnet.
  const link = word => {
    const key = normalizeToken(word);
    return formToolIndex.has(key)
      ? ` <button class="diff-jump" onclick="openGrammarFor('${esc(key)}')" title="Formtabelle zu diesem Wort öffnen"><i class="ti ti-external-link"></i></button>`
      : '';
  };
  return diffSentenceTokens(userTokens, targetTokens).map(part => {
    if (part.kind === 'ok') return `<span class="diff-ok">${esc(part.word)}</span>`;
    if (part.kind === 'typo') return `<span class="diff-typo" title="Tippfehler – richtig: ${esc(part.expected || '')}">${esc(part.word)}</span>`;
    if (part.kind === 'missing') return `<span class="diff-missing">${esc(part.word)}</span>` + link(part.word);
    return `<span class="diff-wrong">${esc(part.word)}</span>` + link(part.expected || part.word);
  }).join(' ');
}

// ── Aufgabenmotor der Einzelfeld-Werkzeuge ──────────────────────
// Prüfen, Lösung zeigen und Weiter laufen bei allen Werkzeugen mit einem
// Eingabefeld gleich ab: Leere Eingabe tut nichts; nur die erste Antwort je
// Aufgabe zählt für Lernstand und Zähler; ein zweites „Prüfen“ ohne Änderung
// (oder nach einer richtigen Antwort) führt weiter; nach „Lösung zeigen“ bewertet
// man sich selbst (Gewusst/Nicht gewusst, siehe gtRateOffer); Überspringen und
// Weitergehen ohne Bewertung werden als „gesehen, nicht gekonnt“ vermerkt.
// Jedes Werkzeug beschreibt nur, was bei ihm anders ist:
//   p        Präfix der Element-IDs (<p>-input, <p>-result, <p>-score)
//   st       Zustand (answered, lastInput, lastCorrect, done, correct)
//   task()   aktuelle Aufgabe        srs(t), id(t)  Lernstand-Schlüssel
//   answers(t)  [Hauptform, …Varianten] (Standard: [t.answer])
//   restart()   nächste Aufgabe aufbauen
//   weiter      Text hinter „nochmal Prüfen für …“ (Standard: die nächste Aufgabe)
//   extra(t, ok)  HTML, das an die Ergebniszeile angehängt wird (ok = null beim Aufdecken)
//   after(t, ok)  läuft nach Prüfen und Aufdecken (z. B. Notiz einblenden)
//   score(st)     Text der Zählzeile (Standard: „x von y richtig“)
// ── Wahlmotor der Auswahl-Werkzeuge ─────────────────────────────
// Kasus-Drill (Fall wählen), Bewegungsverben (Wahl), Rektion (Fall wählen)
// und Geschlecht laufen gleich ab: Antippen bewertet sofort und markiert die
// richtige Option. Richtig → nach kurzer Pause automatisch weiter. Falsch →
// die Erklärung bleibt stehen, weiter mit Enter oder „Weiter“. „Lösung zeigen“
// (Taste 3) markiert die Lösung; danach Selbstbewertung wie beim Aufgabenmotor.
// Ist das Werkzeug beim Ablauf der Pause nicht mehr zu sehen, wartet es.
//   panel     ID des Panels        opts / result  IDs von Optionen und Ergebniszeile
//   active()  ob gerade der Wahl-Modus läuft (Werkzeuge mit zwei Modi)
//   item()    aktuelle Aufgabe     right(it)  Schlüssel der richtigen Option (data-k)
//   srs(it)   [Lernstand-Schlüssel, ID]
//   text(it, ok)  Rückmeldung      onAnswer(it, ok)  Zähler nachführen
//   advance()     nächste Aufgabe aufbauen (ruft gtChoiceReset)
// ── Selbstbewertung nach dem Aufdecken (5.11.) ────────────────────
// Wie der Aufdecken-Modus der Vokabeln: Nach „Lösung zeigen“ sagt man selbst, ob man es wusste.
// „Gewusst“ (Taste 1) zählt als richtig, „Nicht gewusst“ (Taste 2) als falsch; beides führt weiter.
// Wer ohne Bewertung weitergeht, hat die Aufgabe nur gesehen. Angeboten wird sie nur, solange die
// Aufgabe noch nicht beantwortet war (nach einer falschen Antwort zählt diese).
//   res   Ergebniszeile (Element oder ID)   mark(ok)  Lernstand und Zähler   next()  weiter
let gtRate = null;
function gtRateOffer(res, mark, next) {
  if (typeof res === 'string') res = document.getElementById(res);
  if (!res) return;
  const box = document.createElement('span');
  box.className = 'gt-rate'; box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'Selbst bewerten');
  box.innerHTML = '<span class="gt-rate-q">Gewusst?</span>'
    + '<button class="tool-btn gt-rate-yes" type="button" aria-keyshortcuts="1"><i class="ti ti-check" aria-hidden="true"></i> Gewusst <kbd aria-hidden="true" class="gt-kbd">1</kbd></button>'
    + '<button class="tool-btn gt-rate-no" type="button" aria-keyshortcuts="2"><i class="ti ti-x" aria-hidden="true"></i> Nicht gewusst <kbd aria-hidden="true" class="gt-kbd">2</kbd></button>';
  res.appendChild(box);
  const r = { box, mark, next };
  box.querySelector('.gt-rate-yes').onclick = () => gtRateAnswer(true, r);
  box.querySelector('.gt-rate-no').onclick = () => gtRateAnswer(false, r);
  gtRate = r;
}
function gtRateLive() { const r = gtRate; return r && !r.done && r.box.isConnected && r.box.getClientRects().length ? r : null; }
function gtRateAnswer(ok, r) {
  r = r || gtRateLive();
  if (!r || r.done) return false;
  r.done = true; if (gtRate === r) gtRate = null;
  r.mark(ok); r.next();
  return true;
}
function gtDropFehler(liste, it) { const i = liste.lastIndexOf(it); if (i >= 0) liste.splice(i, 1); }
const GT_CHOICE_PAUSE = 900;
function gtChoiceReset(c) { clearTimeout(c.timer); c.answered = false; }
function gtChoiceMark(c, it, choice) {
  document.querySelectorAll('#' + c.opts + ' .case-opt').forEach(b => {
    b.disabled = true;
    if (b.dataset.k === c.right(it)) b.classList.add('correct');
    else if (choice !== null && b.dataset.k === choice) b.classList.add('wrong');
  });
}
function gtChoose(c, choice) {
  const it = c.item();
  if (!it || c.answered) return;
  c.answered = true;
  const ok = choice === c.right(it);
  if (!ok && c.fehler) c.fehler(it);
  gtChoiceMark(c, it, choice);
  const [key, id] = c.srs(it);
  progressMark(key, id, ok);
  if (c.onAnswer) c.onAnswer(it, ok);
  document.getElementById(c.result).innerHTML = c.text(it, ok)
    + (ok ? '' : '<br><span class="case-hint">Weiter mit Enter oder „Weiter“</span>');
  gramAutoSpeak(c.panel);
  clearTimeout(c.timer);
  if (ok) c.timer = setTimeout(() => {
    const p = document.getElementById(c.panel);
    if (p && p.getClientRects().length && c.answered && c.item() === it) gtChoiceNext(c);
  }, GT_CHOICE_PAUSE);
}
function gtChoiceReveal(c) {
  const it = c.item();
  if (!it || c.answered) return;
  c.answered = true;
  if (c.fehler) c.fehler(it);
  gtChoiceMark(c, it, null);
  const [key, id] = c.srs(it);
  progressSeen(key, id);
  document.getElementById(c.result).innerHTML = c.text(it, null);
  gramAutoSpeak(c.panel);
  gtRateOffer(c.result, ok => {
    progressMark(key, id, ok);
    if (c.onAnswer) c.onAnswer(it, ok);
    if (ok && c.unfehler) c.unfehler(it);
  }, () => gtChoiceNext(c));
}
function gtChoiceNext(c) {
  const it = c.item();
  if (!it) return;
  clearTimeout(c.timer);
  if (!c.answered) { const [key, id] = c.srs(it); progressSeen(key, id); if (c.fehler) c.fehler(it); }
  c.advance();
}
// Enter nach dem Antworten = nächste Aufgabe (im gerade sichtbaren Wahl-Werkzeug)
const GT_CHOICES = [];
document.addEventListener('keydown', e => {
  if (e.key !== 'Enter' || document.querySelector('.overlay.open')) return;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase();
  // Knöpfe lösen Enter selbst aus (sonst würde doppelt weitergeschaltet)
  if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button') return;
  const c = GT_CHOICES.find(x => {
    const p = document.getElementById(x.panel);
    return p && p.classList.contains('open') && p.getClientRects().length && (!x.active || x.active());
  });
  if (!c || !c.answered) return;
  e.preventDefault();
  gtChoiceNext(c);
});

// Rundenende der Werkzeuge mit Runden (Geschlecht, Kasus wählen, Bewegungsverben-Wahl, Umformen):
// Ergebnis, Fehlerliste mit Lösung (falsch, aufgedeckt, übersprungen), „Fehler wiederholen“ und „Neue Runde“.
//   fehler: [{ frage, loesung }] (schon als HTML), id: Präfix für den Wiederholen-Knopf
// Fehler nach Gruppe zählen (12.11., Kasus bilden: „Gen. Pl.: 3 Fehler“)
function gtFehlerGruppen(fehler, gruppe) {
  const z = {}; fehler.forEach(f => { const g = gruppe(f); z[g] = (z[g] || 0) + 1; });
  const e = Object.entries(z).sort((a, b) => b[1] - a[1]);
  return e.length ? '<span class="gt-fehler-gruppen">' + e.map(([g, k]) => '<span class="gt-fg"><b>' + g + '</b>: ' + k + ' Fehler</span>').join('') + '</span>' : '';
}
function gtRoundEndHtml(richtig, n, fehler, id, wiederholen, neu, gruppen) {
  const neuBtn = primary => '<button class="tool-btn' + (primary ? ' gt-primary' : '') + '" onclick="' + neu + '" type="button"><i class="ti ti-arrows-shuffle"></i> Neue Runde</button>';
  return '<span class="case-prep">Runde fertig</span>' + richtig + ' von ' + n + ' richtig' + (gruppen || '')
    + (fehler.length
      ? '<ul class="gt-fehler" aria-label="Fehler dieser Runde">' + fehler.map(f => '<li' + (f.ru ? ' data-ru="' + htmlEsc(f.ru) + '"' : '') + '><span class="gt-fehler-t">' + (f.satz || f.frage + ': <b>' + f.loesung + '</b>') + '</span>'
          + (AUDIO_SUPPORTED ? '<button aria-label="Anhören" class="tool-btn gt-icon-btn gt-fehler-hoeren" onclick="gtSpeakFehler(this)" title="Anhören" type="button"><i class="ti ti-volume"></i></button>' : '') + '</li>').join('') + '</ul>'
        + '<span class="gt-end-actions"><button class="tool-btn gt-primary" id="' + id + '-repeat-btn" onclick="' + wiederholen + '" type="button"><i class="ti ti-repeat"></i> Fehler wiederholen (' + fehler.length + ')</button>' + neuBtn(false) + '</span>'
      : '<span class="case-hint">Keine Fehler.</span><span class="gt-end-actions">' + neuBtn(true) + '</span>');
}
// Rundenende (10.11.): Fehler anhören – eigener Text (data-ru) oder der letzte russische Teil der Zeile
function gtSpeakFehler(btn) {
  const li = btn.closest('li'); if (!li) return;
  const ru = li.dataset.ru || ([...li.querySelectorAll('[lang="ru"]')].pop() || {}).textContent;
  if (ru) speak(ru);
}
function gtSetDone(panelId, done) { const p = document.getElementById(panelId); if (p) p.classList.toggle('gt-done', done); }
function gtAnswers(c, t) { return c.answers ? c.answers(t) : [t.answer]; }
// ── Rundengröße (24.11.) ──
// Eine Einstellung für alle Werkzeuge mit Runden (Einstellungen → Üben): 10 · 15 · 25 · 50 · alle (0), Standard 15.
// „alle“: die Runde nimmt alle offenen Aufgaben (fällig, zuletzt falsch, neu; sind keine offen, alle) –
// wo Aufgaben frei erzeugt werden und es keine feste Liste gibt, läuft sie, bis man sie im ⋯-Menü beendet.
// Gilt ab der nächsten Runde; in der Sicherung.
const GT_RUNDE = 15;   // Standard
const ROUND_SIZE_KEY = 'vokabeltrainer-round-size', ROUND_SIZES = [10, 15, 25, 50, 0];
