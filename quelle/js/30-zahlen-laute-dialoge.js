// =============================================================
//  HÖREN: Dialoge mit zwei Stimmen, Zahlen hören, Laute unterscheiden (29.11.2026)
//
//  Hinweis: Der Start des Skripts (Ende von 28-hoeren-start.js) kann schon eine Ansicht öffnen,
//  bevor dieser Teil ausgeführt ist. Deshalb nur Funktionen und `var` ohne Startwert –
//  der Zustand wird in den Funktionen angelegt.
// =============================================================

// ── Abspielkette: mehrere Stücke nacheinander, je mit Haupt- oder zweiter Stimme ──
// items: [{ t: Text, v2: zweite Stimme?, pause: ms danach, satz: Satznummer }]
// Abbruch, sobald etwas anderes vorgelesen wird (speak() bricht ab → 'interrupted') oder haltAllAudio().
var hkState;
function hoerKetteStopp() {
  if (hkState) { hkState.aktiv = false; clearTimeout(hkState.timer); }
}
function hoerKette(items, o) {
  hoerKetteStopp();
  if (!AUDIO_SUPPORTED || !items || !items.length) return null;
  try { speechSynthesis.cancel(); } catch (e) {}
  if (!russianVoice) pickRussianVoice();
  const k = { aktiv: true, pause: false, items, i: 0, o: o || {} };
  hkState = k;
  hkSprich(k);
  return k;
}
function hkSprich(k) {
  if (!k.aktiv || k.pause || hkState !== k) return;
  if (k.i >= k.items.length) { k.aktiv = false; if (k.o.onEnde) k.o.onEnde(); return; }
  const it = k.items[k.i];
  if (k.o.onTeil) { try { k.o.onTeil(it, k.i); } catch (e) {} }
  let fertig = false;
  const ende = abbruch => {
    if (fertig) return; fertig = true;
    if (hkState !== k || !k.aktiv || k.pause) return;   // pausiert: das Stück beginnt beim Fortsetzen neu
    if (!abbruch) { try { if (speechSynthesis.pending) abbruch = true; } catch (e) {} }   // etwas anderes wartet (Firefox meldet beim Abbruch onend)
    if (abbruch) { k.aktiv = false; if (k.o.onAbbruch) k.o.onAbbruch(); return; }
    k.i++;
    k.timer = setTimeout(() => hkSprich(k), it.pause != null ? it.pause : 250);
  };
  try {
    const u = new SpeechSynthesisUtterance(it.t);
    u.lang = 'ru-RU';
    const v = it.v2 ? stimme2() : russianVoice;
    if (v) u.voice = v;
    if (it.v2 && (!v || v === russianVoice)) u.pitch = 1.3;   // nur eine Stimme: zweite Person etwas höher
    u.rate = k.o.rate || speakRate;
    u.onend = () => ende(false);
    u.onerror = e => ende(!!(e && (e.error === 'interrupted' || e.error === 'canceled')));
    k.u = u;
    speechSynthesis.speak(u);
  } catch (e) { k.aktiv = false; }
}
// Jedes andere Vorlesen über speak() beendet eine laufende Kette – auch in der Pause zwischen zwei Stücken,
// in der es kein laufendes Stück gibt, das abgebrochen werden könnte.
if (typeof speak === 'function' && !speak.kette) {
  var speakOhneKette = speak;
  speak = function (text, rate) { hoerKetteStopp(); return speakOhneKette(text, rate); };
  speak.kette = true;
}
function hoerKettePause() {
  const k = hkState; if (!k || !k.aktiv) return false;
  k.pause = !k.pause;
  if (k.pause) { clearTimeout(k.timer); try { speechSynthesis.cancel(); } catch (e) {} }
  else hkSprich(k);
  return k.pause;
}

// ── Zweite Stimme (Dialoge) ──
// Gespeichert wird die voiceURI; „Automatisch“ = erste andere russische Stimme, sonst dieselbe etwas höher.
var STIMME2_KEY = 'vokabeltrainer-voice-ru2';
function stimme2() {
  const list = voicesFor('ru'); let uri = '';
  try { uri = localStorage.getItem('vokabeltrainer-voice-ru2') || ''; } catch (e) {}
  const gew = uri && list.find(v => v.voiceURI === uri || v.name === uri);
  if (gew) return gew;
  return list.find(v => v !== russianVoice && (!russianVoice || v.voiceURI !== russianVoice.voiceURI)) || russianVoice || null;
}
function fillVoice2Select() {
  const sel = document.getElementById('voice-ru2-select'); if (!sel) return;
  const list = voicesFor('ru'); let uri = '';
  try { uri = localStorage.getItem('vokabeltrainer-voice-ru2') || ''; } catch (e) {}
  const auto = list.find(v => v !== russianVoice && (!russianVoice || v.voiceURI !== russianVoice.voiceURI));
  sel.innerHTML = '';
  const o0 = document.createElement('option'); o0.value = '';
  o0.textContent = !list.length ? 'keine Stimme gefunden' : auto ? 'Automatisch (' + voiceLabel(auto) + ')' : 'Automatisch (Hauptstimme, etwas höher)';
  sel.appendChild(o0);
  list.forEach(v => { const o = document.createElement('option'); o.value = v.voiceURI || v.name; o.textContent = voiceLabel(v); sel.appendChild(o); });
  sel.value = uri && list.some(v => (v.voiceURI || v.name) === uri) ? uri : '';
  sel.disabled = list.length < 2;
}
function setVoice2(uri) {
  try { if (uri) localStorage.setItem('vokabeltrainer-voice-ru2', uri); else localStorage.removeItem('vokabeltrainer-voice-ru2'); } catch (e) {}
  fillVoice2Select();
  probeStimme2();
}
function probeStimme2() { hoerKette([{ t: 'Здравствуйте!' }, { t: 'Добрый день! Как дела?', v2: true }]); }

// Satz in Stücke: Rahmen in der Hauptstimme, «…» in der zweiten, wenn der Satz sp hat (jemand anderes spricht)
function satzTeile(s) {
  if (!s || !s.sp || s.ru.indexOf('«') < 0) return [{ t: s ? s.ru : '' }];
  const out = []; const re = /«([^»]*)»/g; let m, ab = 0;
  const dazu = (t, v2) => { if (/[А-Яа-яЁё0-9]/.test(t)) out.push({ t: t.trim(), v2 }); };
  while ((m = re.exec(s.ru))) { dazu(s.ru.slice(ab, m.index).replace(/^[\s,.—–-]+/, ''), false); dazu(m[1], true); ab = re.lastIndex; }
  dazu(s.ru.slice(ab).replace(/^[\s,.—–-]+/, ''), false);
  return out.length ? out : [{ t: s.ru }];
}
function hatDialog(t) { return !!(t && t.saetze && t.saetze.some(s => s.sp)); }
// ganzer Text als Kette: kurze Pause nach jedem Satz, längere nach einem Absatz
function textKette(t) {
  const items = [];
  t.saetze.forEach((s, i) => {
    const teile = satzTeile(s), naechster = t.saetze[i + 1];
    teile.forEach((x, j) => items.push({ t: x.t, v2: x.v2, satz: i, pause: j < teile.length - 1 ? 150 : (naechster && naechster.p ? 900 : 400) }));
  });
  return items;
}

// ── Zahlen hören ──
// Zahl wird vorgelesen, Ziffern eintippen. Zufällig erzeugt, kein Lernstand; Runden in der Rundengröße,
// jede Antwort zählt zum Tagesziel.
var ZAHLEN_OPTS_KEY = 'vokabeltrainer-zahlen-opts';
var ZAHLEN_ARTEN = [
  ['z20', 'bis 20'], ['z100', 'bis 100'], ['z1000', 'bis 1000'], ['z10000', 'bis 10000'],
  ['preis', 'Preise'], ['zeit', 'Uhrzeit'], ['tel', 'Telefon']
];
var zlState;
function zahlWort(n) {
  const E = ['ноль', 'один', 'два', 'три', 'четыре', 'пять', 'шесть', 'семь', 'восемь', 'девять', 'десять', 'одиннадцать', 'двенадцать', 'тринадцать', 'четырнадцать', 'пятнадцать', 'шестнадцать', 'семнадцать', 'восемнадцать', 'девятнадцать'];
  const Z = ['', '', 'двадцать', 'тридцать', 'сорок', 'пятьдесят', 'шестьдесят', 'семьдесят', 'восемьдесят', 'девяносто'];
  const H = ['', 'сто', 'двести', 'триста', 'четыреста', 'пятьсот', 'шестьсот', 'семьсот', 'восемьсот', 'девятьсот'];
  const T = ['', 'тысяча', 'две тысячи', 'три тысячи', 'четыре тысячи', 'пять тысяч', 'шесть тысяч', 'семь тысяч', 'восемь тысяч', 'девять тысяч'];
  n = Math.floor(n);
  if (n < 20) return E[n];
  const w = [];
  if (n >= 1000) w.push(T[Math.floor(n / 1000)]);
  const r = n % 1000;
  if (r >= 100) w.push(H[Math.floor(r / 100)]);
  const d = r % 100;
  if (d >= 20) { w.push(Z[Math.floor(d / 10)]); if (d % 10) w.push(E[d % 10]); }
  else if (d > 0) w.push(E[d]);
  return w.join(' ');
}
function rubelWort(n) {
  const d = n % 100, e = n % 10;
  if (d >= 11 && d <= 14) return 'рублей';
  return e === 1 ? 'рубль' : (e >= 2 && e <= 4) ? 'рубля' : 'рублей';
}
// Gruppe einer Telefonnummer: führende Null wird gesprochen („ноль пять“)
function zahlGruppe(g) { return g.length > 1 && g[0] === '0' ? 'ноль ' + zahlGruppe(g.slice(1)) : zahlWort(parseInt(g, 10)); }
function zufall(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
// Aufgabe: { text (gesprochen), loesung (angezeigt), soll (verglichene Ziffern) }
function zahlAufgabe(art) {
  const zahl = max => { const n = zufall(0, max); return { text: zahlWort(n), loesung: String(n), soll: String(n) }; };
  if (art === 'z20') return zahl(20);
  if (art === 'z1000') return zahl(1000);
  if (art === 'z10000') return zahl(9999);
  if (art === 'preis') {
    const n = Math.random() < 0.5 ? zufall(1, 300) : zufall(300, 5000);
    return { text: zahlWort(n) + ' ' + rubelWort(n), loesung: n + ' ₽', soll: String(n) };
  }
  if (art === 'zeit') {
    const h = zufall(2, 23), m = Math.random() < 0.6 ? zufall(0, 11) * 5 : zufall(0, 59);
    const mw = m === 0 ? 'ноль-ноль' : m < 10 ? 'ноль ' + zahlWort(m) : zahlWort(m);
    return { text: zahlWort(h) + ' ' + mw, loesung: h + ':' + String(m).padStart(2, '0'), soll: String(h * 100 + m) };
  }
  if (art === 'tel') {
    const g = ['8', '9' + String(zufall(0, 99)).padStart(2, '0'), String(zufall(0, 999)).padStart(3, '0'), String(zufall(0, 99)).padStart(2, '0'), String(zufall(0, 99)).padStart(2, '0')];
    return { text: g.map(zahlGruppe).join(', '), loesung: g[0] + ' ' + g[1] + ' ' + g[2] + '-' + g[3] + '-' + g[4], soll: g.join(''), tel: true };
  }
  return zahl(100);
}
// Eingabe → verglichene Ziffern (Uhrzeit: 7:30, 07.30, 730 … gleich; Telefon: +7 am Anfang = 8)
function zahlEingabe(roh, a) {
  let d = String(roh || '').replace(/\D/g, '');
  if (!d) return '';
  if (a.tel) { if (d.length === 11 && d[0] === '7') d = '8' + d.slice(1); return d; }
  return String(parseInt(d, 10));
}
function zahlenOptsLaden() {
  let o = {}; try { o = JSON.parse(localStorage.getItem('vokabeltrainer-zahlen-opts') || '{}') || {}; } catch (e) {}
  return { art: ZAHLEN_ARTEN.some(x => x[0] === o.art) ? o.art : 'z100' };
}
function zahlenRundeGroesse() { return typeof roundSize === 'number' ? roundSize : 15; }
function openZahlen() {
  if (!zlState) zlState = { opts: zahlenOptsLaden() };
  if ((zlState.aktuell || zlState.ende) && document.getElementById('zl-spiel')) return;   // Zurückkommen: Runde und Eingabe bleiben stehen (30.11.)
  zahlenNeueRunde();
}
function setZahlenArt(art) {
  if (!zlState) zlState = { opts: zahlenOptsLaden() };
  zlState.opts.art = art;
  try { localStorage.setItem('vokabeltrainer-zahlen-opts', JSON.stringify(zlState.opts)); } catch (e) {}
  zahlenNeueRunde();
}
function zahlenNeueRunde(liste) {
  Object.assign(zlState, { n: 0, richtig: 0, fehler: [], wdh: liste ? liste.slice() : null, aktuell: null, geprueft: false, ende: false });
  zahlenNaechste();
}
function zahlenWiederholen() { zahlenNeueRunde(zlState.fehler); }
function zahlenNaechste() {
  const max = zlState.wdh ? zlState.wdh.length : zahlenRundeGroesse();
  if (max && zlState.n >= max) return zahlenEnde();
  zlState.aktuell = zlState.wdh ? zlState.wdh[zlState.n] : zahlAufgabe(zlState.opts.art);
  zlState.geprueft = false; zlState.ok = null; zlState.eingabe = '';
  renderZahlen();
  const inp = document.getElementById('zl-input'); if (inp) { try { inp.focus({ preventScroll: true }); } catch (e) {} }
  setTimeout(zahlenAnhoeren, 150);
}
function zahlenAnhoeren(rate) { if (zlState && zlState.aktuell) speak(zlState.aktuell.text, typeof rate === 'number' ? rate : undefined); }
function zahlenPruefen() {
  if (!zlState || !zlState.aktuell || zlState.ende) return;
  if (zlState.geprueft) { zlState.n++; return zahlenNaechste(); }
  const inp = document.getElementById('zl-input'), a = zlState.aktuell;
  zlState.eingabe = inp ? inp.value : '';
  zlState.ok = zahlEingabe(zlState.eingabe, a) === a.soll;
  zlState.geprueft = true;
  if (zlState.ok) zlState.richtig++; else zlState.fehler.push(a);
  try { dayNote(zlState.ok); } catch (e) {}
  renderZahlen();
  const b = document.getElementById('zl-check'); if (b) { try { b.focus({ preventScroll: true }); } catch (e) {} }
}
function zahlenEnde() {
  try { speechSynthesis.cancel(); } catch (e) {}
  zlState.ende = true; zlState.aktuell = null;
  renderZahlen();
}
function zahlenBeenden() { if (zlState && !zlState.ende) { if (zlState.geprueft) zlState.n++; zahlenEnde(); } }
function renderZahlen() {
  const el = document.getElementById('zahlen-body'); if (!el || !zlState) return;
  const s = zlState, a = s.aktuell, max = s.wdh ? s.wdh.length : zahlenRundeGroesse();
  const seg = '<div class="hq-lang-wrap"><span class="hq-lang-lbl">Art</span><div class="tense-switcher zl-arten" role="group" aria-label="Art der Zahlen">'
    + ZAHLEN_ARTEN.map(x => '<button type="button" class="mode-btn' + (s.opts.art === x[0] ? ' active' : '') + '" aria-pressed="' + (s.opts.art === x[0]) + '" onclick="setZahlenArt(\'' + x[0] + '\')">' + x[1] + '</button>').join('') + '</div></div>';
  const fort = '<div class="hoer-fort" id="zl-fort"><div>' + (s.ende ? '' : 'Zahl ' + (s.n + 1) + (max ? ' von ' + max : '')) + '</div><div class="hoer-fort-bar" aria-hidden="true"><i class="ok"></i><i class="nok"></i></div><div class="hoer-fort-n"></div></div>';
  let spiel;
  if (s.ende) {
    spiel = '<div id="zl-ende" class="zl-ende">' + gtRoundEndHtml(s.richtig, s.n, s.fehler.map(f => ({ satz: '<b>' + htmlEsc(f.loesung) + '</b> – <span lang="ru">' + htmlEsc(f.text) + '</span>', ru: f.text })), 'zahlen', 'zahlenWiederholen()', 'zahlenNeueRunde()') + '</div>';
  } else {
    const ph = s.opts.art === 'zeit' ? 'z. B. 7:30' : s.opts.art === 'tel' ? 'Telefonnummer, nur Ziffern' : 'Gehörte Zahl in Ziffern';
    spiel = '<div class="hoer-play-row"><button type="button" class="tool-btn tool-btn-primary hq-play" onclick="zahlenAnhoeren()" title="Anhören (Leertaste außerhalb des Felds)"><i class="ti ti-volume"></i><span>Anhören</span></button>'
      + '<button type="button" class="tool-btn hoer-langsam" onclick="zahlenAnhoeren(0.6)"><i class="ti ti-volume"></i> Langsam</button></div>'
      + '<input type="text" class="conj-input" id="zl-input" inputmode="' + (s.opts.art === 'zeit' ? 'decimal' : 'numeric') + '" autocomplete="off" aria-label="' + ph + '" placeholder="' + ph + '" value="' + htmlEsc(s.eingabe || '') + '"' + (s.geprueft ? ' readonly' : '') + ' onkeydown="if(event.key===\'Enter\'){event.preventDefault();zahlenPruefen();}">'
      + (s.geprueft ? '<div class="conj-result ' + (s.ok ? 'ok' : 'nok') + '" role="status" aria-live="polite">' + (s.ok ? '<i class="ti ti-check"></i> Richtig' : '<i class="ti ti-x"></i> ' + (zahlEingabe(s.eingabe, a) ? 'Nicht ganz' : 'Lösung')) + '</div>'
        + '<div class="hq-loesung zl-loesung"><div class="zl-ziffern">' + htmlEsc(a.loesung) + '</div><div lang="ru" class="zl-wort">' + htmlEsc(a.text) + '</div></div>' : '')
      + '<div class="conj-actions gt-actions"><button type="button" class="tool-btn gt-primary" id="zl-check" onclick="zahlenPruefen()"><i class="ti ' + (s.geprueft ? 'ti-arrow-right' : 'ti-check') + '"></i> ' + (s.geprueft ? 'Weiter' : 'Prüfen') + '</button>'
      + '<button type="button" class="tool-btn" onclick="zahlenBeenden()">Runde beenden</button></div>';
  }
  el.innerHTML = '<div class="conj-toolbar hq-toolbar">' + seg + '</div>' + fort + '<div id="zl-spiel">' + spiel + '</div>';
  hoerFortschritt('zl-fort', max || Math.max(s.n, 1), s.richtig, s.fehler.length);
}

// ── Laute unterscheiden ──
// Zwei Wörter, eins wird vorgelesen; tippen, welches man gehört hat (Tasten 1 / 2). Danach beide vergleichen.
var lpState;
function lautKarte(ru) {
  const l = typeof allVocabWords === 'function' ? allVocabWords() : [];
  return l.find(w => w.ru === ru) || l.find(w => String(w.ru).split(' / ').includes(ru)) || null;
}
function lautDe(ru) { const w = lautKarte(ru); return w ? getDeDisplay(w) : ''; }
function openLaute() { if (lpState && document.getElementById('lp-spiel')) return; lauteNeueRunde(); }   // Zurückkommen: Runde behalten (30.11.)
function lauteNeueRunde(liste) {
  const paare = lautpaareDaten(), n = zahlenRundeGroesse() || paare.length * 2;
  let runde = [];
  if (liste) runde = liste.slice();
  else {
    let letztes = -1;
    while (runde.length < n) {
      let p = zufall(0, paare.length - 1);
      if (p === letztes && paare.length > 1) p = (p + 1) % paare.length;
      letztes = p;
      runde.push({ p: paare[p], b: Math.random() < 0.5 });
    }
  }
  lpState = { runde, n: 0, richtig: 0, fehler: [], gewaehlt: null, ende: false };
  lauteZeigen();
}
function lauteWiederholen() { lauteNeueRunde(lpState.fehler); }
function lauteAktuell() { return lpState && !lpState.ende ? lpState.runde[lpState.n] : null; }
function lauteZeigen() {
  if (lpState.n >= lpState.runde.length) { lpState.ende = true; try { speechSynthesis.cancel(); } catch (e) {} }
  renderLaute();
  if (!lpState.ende) setTimeout(() => lauteAnhoeren(), 150);
}
function lauteAnhoeren(rate) { const x = lauteAktuell(); if (x) speak(x.b ? x.p.b : x.p.a, typeof rate === 'number' ? rate : undefined); }
function lauteVergleich() { const x = lauteAktuell(); if (x) hoerKette([{ t: x.p.a, pause: 700 }, { t: x.p.b }]); }
function lauteWahl(b) {
  const x = lauteAktuell(); if (!x || lpState.gewaehlt !== null) return;
  lpState.gewaehlt = b;
  const ok = b === x.b;
  if (ok) lpState.richtig++; else lpState.fehler.push(x);
  try { dayNote(ok); } catch (e) {}
  renderLaute();
  const w = document.getElementById('lp-weiter'); if (w) { try { w.focus({ preventScroll: true }); } catch (e) {} }
}
function lauteWeiter() {
  if (!lpState || lpState.ende) return;
  if (lpState.gewaehlt === null) return;
  lpState.n++; lpState.gewaehlt = null;
  lauteZeigen();
}
function lauteBeenden() { if (lpState && !lpState.ende) { if (lpState.gewaehlt !== null) lpState.n++; lpState.runde = lpState.runde.slice(0, lpState.n); lpState.gewaehlt = null; lauteZeigen(); } }
function renderLaute() {
  const el = document.getElementById('laute-body'); if (!el || !lpState) return;
  const s = lpState, x = lauteAktuell(), max = s.runde.length;
  const fort = '<div class="hoer-fort" id="lp-fort"><div>' + (s.ende ? '' : 'Paar ' + (s.n + 1) + ' von ' + max) + '</div><div class="hoer-fort-bar" aria-hidden="true"><i class="ok"></i><i class="nok"></i></div><div class="hoer-fort-n"></div></div>';
  let spiel;
  if (s.ende) {
    spiel = '<div class="zl-ende">' + gtRoundEndHtml(s.richtig, max, s.fehler.map(f => ({ satz: 'Gehört: <b lang="ru">' + htmlEsc(f.b ? f.p.b : f.p.a) + '</b> (nicht <span lang="ru">' + htmlEsc(f.b ? f.p.a : f.p.b) + '</span>)', ru: f.b ? f.p.b : f.p.a })), 'laute', 'lauteWiederholen()', 'lauteNeueRunde()') + '</div>';
  } else {
    const gew = s.gewaehlt, knopf = (b, nr) => {
      const ru = b ? x.p.b : x.p.a, richtig = b === x.b;
      const kl = gew === null ? '' : richtig ? ' correct' : gew === b ? ' wrong' : '';
      return '<button type="button" class="case-opt lp-opt' + kl + '" onclick="lauteWahl(' + b + ')"' + (gew !== null ? ' disabled' : '') + ' aria-keyshortcuts="' + nr + '">'
        + '<span lang="ru" class="lp-ru">' + htmlEsc(ru) + '</span><span class="lp-de">' + htmlEsc(lautDe(ru)) + '</span><kbd aria-hidden="true" class="gt-kbd">' + nr + '</kbd></button>';
    };
    spiel = '<div class="lp-laut">' + htmlEsc(x.p.laut) + '</div>'
      + '<div class="hoer-play-row"><button type="button" class="tool-btn tool-btn-primary hq-play" onclick="lauteAnhoeren()" title="Anhören (Leertaste)"><i class="ti ti-volume"></i><span>Anhören</span></button>'
      + '<button type="button" class="tool-btn hoer-langsam" onclick="lauteAnhoeren(0.6)"><i class="ti ti-volume"></i> Langsam</button></div>'
      + '<div class="lp-wahl" role="group" aria-label="Welches Wort hast du gehört?">' + knopf(false, 1) + knopf(true, 2) + '</div>'
      + (gew !== null ? '<div class="conj-result ' + (gew === x.b ? 'ok' : 'nok') + '" role="status" aria-live="polite">' + (gew === x.b ? '<i class="ti ti-check"></i> Richtig' : '<i class="ti ti-x"></i> Gehört war <span lang="ru">' + htmlEsc(x.b ? x.p.b : x.p.a) + '</span>') + '</div>' : '')
      + '<div class="conj-actions gt-actions">' + (gew !== null
        ? '<button type="button" class="tool-btn gt-primary" id="lp-weiter" onclick="lauteWeiter()"><i class="ti ti-arrow-right"></i> Weiter <kbd aria-hidden="true" class="gt-kbd">⏎</kbd></button>'
          + (AUDIO_SUPPORTED ? '<button type="button" class="tool-btn" onclick="lauteVergleich()"><i class="ti ti-volume"></i> Beide anhören</button>' : '')
        : '') + '<button type="button" class="tool-btn" onclick="lauteBeenden()">Runde beenden</button></div>';
  }
  el.innerHTML = fort + '<div id="lp-spiel">' + spiel + '</div>';
  hoerFortschritt('lp-fort', max || 1, s.richtig, s.fehler.length);
}

// ── Tasten in „Zahlen“ und „Laute“ ──
document.addEventListener('keydown', e => {
  if (appView !== 'listening' || document.querySelector('.overlay.open') || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const tag = ((e.target && e.target.tagName) || '').toLowerCase(), tippt = tag === 'input' || tag === 'textarea' || tag === 'select';
  const zl = document.getElementById('listening-zahlen'), lp = document.getElementById('listening-laute');
  if (zl && zl.classList.contains('open')) {
    if ((e.key === ' ' || e.code === 'Space') && !tippt) { e.preventDefault(); zahlenAnhoeren(); }
    else if (e.key === 'Enter' && !tippt && zlState && zlState.geprueft && e.target.tagName !== 'BUTTON') { e.preventDefault(); zahlenPruefen(); }
  } else if (lp && lp.classList.contains('open') && !tippt && lpState && !lpState.ende) {
    if (e.key === ' ' || e.code === 'Space') { e.preventDefault(); lauteAnhoeren(); }
    else if ((e.key === '1' || e.key === '2') && lpState.gewaehlt === null) { e.preventDefault(); lauteWahl(e.key === '2'); }
    else if (e.key === 'Enter' && lpState.gewaehlt !== null && e.target.tagName !== 'BUTTON') { e.preventDefault(); lauteWeiter(); }
  }
});
