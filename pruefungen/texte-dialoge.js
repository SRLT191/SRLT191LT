// Texte (29.11.): Dialoge mit zwei Stimmen – wörtliche Rede anderer Personen (Satzfeld sp) liest die zweite Stimme,
// Rahmen und Erzähler die Hauptstimme; nur eine russische Stimme → dieselbe etwas höher. Einstellung „Zweite Stimme“.
// Hörtexte zuerst einmal ganz anhören (abschaltbar): Abspielen/Pause, danach Satz für Satz; Abspielkette bricht ab,
// sobald etwas anderes vorgelesen wird oder die Ansicht wechselt.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 950 } });
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.addInitScript(() => {
    window.__sp = []; window.__lang = 5;
    try {
      speechSynthesis.speak = u => { window.__sp.push({ t: u.text, p: u.pitch }); window.__u = u; setTimeout(() => { if (window.__u === u && u.onend) u.onend(); }, window.__lang); };
      const c = speechSynthesis.cancel.bind(speechSynthesis);
      speechSynthesis.cancel = () => { const u = window.__u; window.__u = null; if (u && u.onerror) u.onerror({ error: 'interrupted' }); try { c(); } catch (e) {} };
    } catch (e) {}
    try { localStorage.removeItem('vokabeltrainer-texte'); } catch (e) {}
  });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await page.waitForTimeout(400);

  // ── Daten: Sprecherangaben ──
  const d = await page.evaluate(() => {
    const alle = TEXTE.flatMap(t => t.saetze.map(s => Object.assign({ id: t.id }, s)));
    const sp = alle.filter(s => s.sp);
    return { n: sp.length, ohneZitat: sp.filter(s => s.ru.indexOf('«') < 0).map(s => s.ru), werte: [...new Set(sp.map(s => s.sp))], texte: new Set(sp.map(s => s.id)).size };
  });
  ok('Sprecherangabe sp nur an Sätzen mit «…», Wert 1', d.n > 40 && !d.ohneZitat.length && d.werte.join() === '1', d);

  // ── Aufteilen in Stücke ──
  const t = await page.evaluate(() => ({
    a: satzTeile({ ru: 'Официант спрашивает: «Что вы хотите?»', sp: 1 }),
    b: satzTeile({ ru: '«Пять тысяч», — отвечает он.', sp: 1 }),
    c: satzTeile({ ru: '«Вам нужно неделю лежать и много спать».', sp: 1 }),
    d: satzTeile({ ru: 'Я отвечаю: «Салат и сок, пожалуйста».' }),
    e: satzTeile({ ru: 'Мама говорит: «Привет! Как дела?»', sp: 1 })
  }));
  ok('Rahmen Hauptstimme, «…» zweite Stimme', JSON.stringify(t.a) === JSON.stringify([{ t: 'Официант спрашивает:', v2: false }, { t: 'Что вы хотите?', v2: true }]), t.a);
  ok('Zitat vorn, Rahmen danach', JSON.stringify(t.b) === JSON.stringify([{ t: 'Пять тысяч', v2: true }, { t: 'отвечает он.', v2: false }]), t.b);
  ok('Satz nur aus Zitat (Fortsetzung der Rede)', JSON.stringify(t.c) === JSON.stringify([{ t: 'Вам нужно неделю лежать и много спать', v2: true }]), t.c);
  ok('Erzähler selbst (ohne sp): ein Stück, Hauptstimme', t.d.length === 1 && !t.d[0].v2, t.d);

  // ── Vorlesen im Text (Lesen) ──
  const r = await page.evaluate(async () => {
    setAppView('reading'); setReadModus('ru');
    const txt = TEXTE.find(x => x.saetze.some(s => s.sp) && !x.art);
    openText(txt.id);
    const i = txt.saetze.findIndex(s => s.sp); readGoto(i);
    window.__sp.length = 0; readSpeak();
    await new Promise(r => setTimeout(r, 600));
    const satz = window.__sp.slice();
    window.__sp.length = 0; readGoto(txt.saetze.findIndex(s => !s.sp)); window.__sp.length = 0; readSpeak();
    await new Promise(r => setTimeout(r, 100));
    const normal = window.__sp.slice();
    const altK = window.textKette; window.textKette = x => altK(x).map(i => Object.assign(i, { pause: 0 }));   // Pausen in der Prüfung abkürzen
    window.__sp.length = 0; readSpeakAll();
    await new Promise(r => setTimeout(r, 1500));
    window.textKette = altK;
    const ganz = window.__sp.length, soll = textKette(txt).length;
    const ohneDialog = TEXTE.find(x => !x.art && !x.saetze.some(s => s.sp));
    openText(ohneDialog.id); window.__sp.length = 0; readSpeakAll();
    await new Promise(r => setTimeout(r, 100));
    return { satz, teile: satzTeile(txt.saetze[i]), normal, ganz, soll, ohne: window.__sp.length, ohneText: window.__sp[0] && window.__sp[0].t === ohneDialog.saetze.map(s => s.ru).join(' ') };
  });
  ok('Satz mit Dialog: Stücke nacheinander, zweite Person höher (nur eine Stimme)', r.satz.length === r.teile.length && r.satz.every((x, j) => x.t === r.teile[j].t && (r.teile[j].v2 ? x.p > 1 : x.p === 1)), r);
  ok('Satz ohne Dialog: wie bisher ein Vorlesen', r.normal.length === 1, r.normal);
  ok('„Ganzen Text anhören“ mit Dialog: alle Stücke nacheinander', r.ganz === r.soll, [r.ganz, r.soll]);
  ok('„Ganzen Text anhören“ ohne Dialog: unverändert ein Vorlesen', r.ohne === 1 && r.ohneText, r);

  // ── Zweite Stimme wählen ──
  const v = await page.evaluate(() => {
    const A = { name: 'A', voiceURI: 'a', lang: 'ru-RU' }, B = { name: 'B', voiceURI: 'b', lang: 'ru-RU' }, C = { name: 'C', voiceURI: 'c', lang: 'ru-RU' };
    const altV = window.voicesFor, altR = russianVoice;
    window.voicesFor = lang => lang === 'ru' ? [A, B, C] : [];
    russianVoice = A;
    localStorage.removeItem('vokabeltrainer-voice-ru2'); const auto = stimme2().name;
    localStorage.setItem('vokabeltrainer-voice-ru2', 'c'); const gew = stimme2().name;
    localStorage.setItem('vokabeltrainer-voice-ru2', 'weg'); const fehlt = stimme2().name;
    window.voicesFor = lang => lang === 'ru' ? [A] : []; localStorage.removeItem('vokabeltrainer-voice-ru2'); const eine = stimme2().name;
    openSettings(); fillVoiceSelects();
    const sel = document.getElementById('voice-ru2-select');
    const feld = !!sel && sel.options.length === 2 && sel.disabled;
    closeOverlay('overlay-settings');
    window.voicesFor = altV; russianVoice = altR;
    return { auto, gew, fehlt, eine, feld };
  });
  ok('Zweite Stimme: automatisch die nächste andere, gewählte gilt, fehlende → automatisch', v.auto === 'B' && v.gew === 'C' && v.fehlt === 'B', v);
  ok('Nur eine Stimme: zweite = Hauptstimme (wird höher gesprochen), Auswahl gesperrt', v.eine === 'A' && v.feld, v);

  // ── Hörtexte zuerst ganz anhören ──
  const h = await page.evaluate(async () => {
    localStorage.removeItem('vokabeltrainer-texte-vorab');
    setReadModus('hoer');
    const liste = !!document.querySelector('#reading-list .rd-vorab-schalter input:checked');
    const txt = TEXTE.find(x => x.art === 'hoer' && x.saetze.some(s => s.sp));
    window.__sp.length = 0;
    openText(txt.id);
    const vorab = !!document.querySelector('#reading-text .rd-vorab') && !document.querySelector('#reading-text .rd-s') && window.__sp.length === 0;
    const altK = window.textKette; window.textKette = x => altK(x).map(i => Object.assign(i, { pause: 0 }));
    window.__lang = 40;
    readVorabPlay();
    await new Promise(r => setTimeout(r, 60));
    const laeuft = readState.vorab.laeuft && window.__sp.length >= 1;
    readVorabPlay();                                   // Pause
    const pausiert = readState.vorab.pause; const nP = window.__sp.length;
    await new Promise(r => setTimeout(r, 300));
    const stillInPause = window.__sp.length === nP;
    window.__lang = 2;
    readVorabPlay();                                   // weiter
    for (let k = 0; k < 100 && !readState.vorab.fertig; k++) await new Promise(r => setTimeout(r, 60));
    const fertig = readState.vorab.fertig && !!document.querySelector('#rd-vorab-weiter.gt-primary');
    window.textKette = altK;
    const gesprochen = window.__sp.length >= textKette(txt).length;
    readVorabWeiter();
    await new Promise(r => setTimeout(r, 200));
    const satzweise = !readState.vorab && !!document.querySelector('#reading-text .rd-cur-hoer');
    // begonnener Text: kein Vorab
    readZeigen(); readRate(true); closeText(); openText(txt.id);
    const begonnen = !readState.vorab;
    // Nochmal von vorn: wieder Vorab
    readNeu();
    const vonVorn = !!readState.vorab;
    readVorabWeiter(); closeText();
    // abgeschaltet
    setReadVorab(false);
    const andere = TEXTE.find(x => x.art === 'hoer' && x.id !== txt.id);
    openText(andere.id);
    const aus = !readState.vorab && localStorage.getItem('vokabeltrainer-texte-vorab') === '0';
    closeText(); setReadVorab(true);
    // Lesen-Texte nie
    setReadModus('ru'); openText(TEXTE.find(x => !x.art).id);
    const lesen = !readState.vorab; closeText();
    return { liste, vorab, laeuft, pausiert, stillInPause, fertig, gesprochen, satzweise, begonnen, vonVorn, aus, lesen };
  });
  ok('Schalter „Hörtexte zuerst einmal ganz anhören“ in der Hören-Liste, standardmäßig an', h.liste, h);
  ok('Neuer Hörtext beginnt mit „Einmal ganz anhören“ (Text verdeckt, spielt nicht von selbst)', h.vorab, h);
  ok('Abspielen, Pause hält an, Weiter läuft bis zum Ende', h.laeuft && h.pausiert && h.stillInPause && h.fertig && h.gesprochen, h);
  ok('Danach Satz für Satz wie bisher', h.satzweise, h);
  ok('Begonnener Text ohne Vorab, „Nochmal von vorn“ mit Vorab', h.begonnen && h.vonVorn, h);
  ok('Abgeschaltet: kein Vorab; Lesen-Texte nie', h.aus && h.lesen, h);

  // ── Tasten im Vorab, Abbruch der Kette ──
  const k = await page.evaluate(() => { setReadModus('hoer'); localStorage.removeItem('vokabeltrainer-texte'); openText(TEXTE.find(x => x.art === 'hoer').id); return !!readState.vorab; });
  await page.keyboard.press('Enter');
  const kEnter = await page.evaluate(() => !readState.vorab);
  ok('Vorab: Enter geht zu den Sätzen', k && kEnter, [k, kEnter]);
  const ab = await page.evaluate(async () => {
    closeText(); await new Promise(r => setTimeout(r, 300));   // offener Hörtext liest sonst den Satz von selbst vor
    const txt = TEXTE.find(x => x.saetze.some(s => s.sp));
    window.__lang = 30;
    hoerKette(textKette(txt)); await new Promise(r => setTimeout(r, 50));
    speak('дом');                                       // etwas anderes wird vorgelesen
    await new Promise(r => setTimeout(r, 30)); window.__sp.length = 0;
    await new Promise(r => setTimeout(r, 400));
    const nachSpeak = window.__sp.length;
    hoerKette(textKette(txt)); await new Promise(r => setTimeout(r, 50));
    setAppView('vocab'); window.__sp.length = 0;
    await new Promise(r => setTimeout(r, 400));
    window.__lang = 5;
    return { nachSpeak, nachWechsel: window.__sp.length };
  });
  ok('Kette bricht ab, wenn etwas anderes vorgelesen wird oder die Ansicht wechselt', ab.nachSpeak === 0 && ab.nachWechsel === 0, ab);

  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
