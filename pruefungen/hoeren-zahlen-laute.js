// Hören, neue Übungen (29.11.): „Zahlen hören“ (Zahl vorlesen, Ziffern eintippen – bis 20/100/1000/10000, Preise,
// Uhrzeit, Telefon) und „Laute unterscheiden“ (zwei Wörter, eins wird vorgelesen, Tasten 1/2, „Beide anhören“).
// Zahlwörter, Rubel-Endungen, Eingabe-Vergleich, Runden mit Fehlerliste, Tagesziel, Tasten, Speicher, Schmalansicht.
const { chromium } = require('playwright');
const path = require('path');
let fehler = 0, n = 0;
const ok = (name, bed, info) => { n++; if (bed) console.log('OK  ' + name); else { fehler++; console.log('XX ' + name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 600) : '')); } };
(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1300, height: 950 } });
  const fehlerJs = []; page.on('pageerror', e => fehlerJs.push(e.message));
  await page.addInitScript(() => {
    window.__sp = [];
    try { speechSynthesis.speak = u => { window.__sp.push(u.text); setTimeout(() => u.onend && u.onend(), 5); }; } catch (e) {}
  });
  await page.goto('file://' + path.resolve(__dirname, '..', 'index.html'));
  await page.waitForTimeout(400);

  // ── Zahlwörter und Endungen ──
  const w = await page.evaluate(() => ({
    zahl: [0, 1, 11, 14, 20, 21, 40, 100, 101, 115, 240, 999, 1000, 1001, 2000, 2345, 5000, 9999].map(zahlWort),
    rubel: [1, 2, 4, 5, 11, 12, 14, 21, 22, 25, 101, 111, 112, 1004].map(x => x + ' ' + rubelWort(x)),
    gruppe: ['05', '045', '00', '912'].map(zahlGruppe)
  }));
  ok('Zahlwörter 0–9999', JSON.stringify(w.zahl) === JSON.stringify(['ноль', 'один', 'одиннадцать', 'четырнадцать', 'двадцать', 'двадцать один', 'сорок', 'сто', 'сто один', 'сто пятнадцать', 'двести сорок', 'девятьсот девяносто девять', 'тысяча', 'тысяча один', 'две тысячи', 'две тысячи триста сорок пять', 'пять тысяч', 'девять тысяч девятьсот девяносто девять']), w.zahl);
  ok('Rubel-Endungen (рубль/рубля/рублей, 11–14 → рублей)', JSON.stringify(w.rubel) === JSON.stringify(['1 рубль', '2 рубля', '4 рубля', '5 рублей', '11 рублей', '12 рублей', '14 рублей', '21 рубль', '22 рубля', '25 рублей', '101 рубль', '111 рублей', '112 рублей', '1004 рубля']), w.rubel);
  ok('Telefongruppen mit führender Null', JSON.stringify(w.gruppe) === JSON.stringify(['ноль пять', 'ноль сорок пять', 'ноль ноль', 'девятьсот двенадцать']), w.gruppe);

  // ── Aufgaben je Art ──
  const a = await page.evaluate(() => {
    const r = {};
    ZAHLEN_ARTEN.forEach(([art]) => {
      let gut = true, bsp = null;
      for (let i = 0; i < 300; i++) {
        const x = zahlAufgabe(art); bsp = bsp || x;
        if (!x.text || !x.loesung || !/^\d+$/.test(x.soll)) gut = false;
        if (zahlEingabe(x.loesung, x) !== x.soll) gut = false;          // die angezeigte Lösung gilt als richtige Eingabe
        const v = parseInt(x.soll, 10);
        if (art === 'z20' && v > 20) gut = false;
        if (art === 'z100' && v > 100) gut = false;
        if (art === 'z1000' && v > 1000) gut = false;
        if (art === 'z10000' && v > 9999) gut = false;
        if (art === 'preis' && (v < 1 || v > 5000 || !/рубл/.test(x.text))) gut = false;
        if (art === 'zeit') { const h = Math.floor(v / 100), m = v % 100; if (h < 2 || h > 23 || m > 59 || !/^\d{1,2}:\d\d$/.test(x.loesung)) gut = false; }
        if (art === 'tel' && (x.soll.length !== 11 || x.soll[0] !== '8' || x.soll[1] !== '9')) gut = false;
        if (/\d/.test(x.text)) gut = false;                               // gesprochen wird nur in Worten
      }
      r[art] = { gut, bsp };
    });
    return r;
  });
  ok('Aufgaben aller sieben Arten im Bereich, Lösung = gültige Eingabe, gesprochen nur in Worten', Object.values(a).every(x => x.gut), a);
  const e = await page.evaluate(() => {
    const z = { soll: '730' }, t = { soll: '89123456789', tel: true }, p = { soll: '135' };
    return {
      zeit: ['7:30', '07:30', '7.30', '730', '07 30'].every(x => zahlEingabe(x, z) === '730') && zahlEingabe('7:03', z) !== '730',
      tel: zahlEingabe('+7 912 345-67-89', t) === t.soll && zahlEingabe('8 (912) 345 67 89', t) === t.soll,
      preis: zahlEingabe('135 ₽', p) === '135' && zahlEingabe('0135', p) === '135' && zahlEingabe('', p) === ''
    };
  });
  ok('Eingabe-Vergleich: Uhrzeit 7:30 = 07.30 = 730, Telefon +7 = 8, Preis mit ₽', e.zeit && e.tel && e.preis, e);

  // ── Zahlen hören: Ablauf ──
  const z = await page.evaluate(async () => {
    const tage = []; const alt = window.dayNote; window.dayNote = ok => tage.push(ok);
    setRoundSize(10);
    setAppView('listening'); showListeningPanel('zahlen'); setZahlenArt('z100');
    await new Promise(r => setTimeout(r, 250));
    const panel = document.getElementById('listening-zahlen');
    const offen = panel.classList.contains('open') && document.getElementById('lchip-zahlen').classList.contains('active');
    const gesprochen = window.__sp.includes(zlState.aktuell.text);
    const arten = [...panel.querySelectorAll('.zl-arten .mode-btn')].map(b => b.textContent);
    const inp = () => document.getElementById('zl-input');
    inp().value = zlState.aktuell.soll; zahlenPruefen();
    const richtig = zlState.ok === true && !!panel.querySelector('.zl-ziffern') && panel.querySelector('.zl-wort').textContent.trim() === zlState.aktuell.text;
    zahlenPruefen();                                  // weiter
    const zweite = zlState.n === 1 && !zlState.geprueft;
    inp().value = ''; zahlenPruefen();                // leer = Lösung, zählt falsch
    const leer = zlState.ok === false && zlState.fehler.length === 1;
    for (let i = 0; i < 20 && !zlState.ende; i++) { if (!zlState.geprueft) { inp().value = '9999'; zahlenPruefen(); } zahlenPruefen(); }
    const ende = zlState.ende && zlState.n === 10 && !!panel.querySelector('#zahlen-repeat-btn');
    const nFehler = zlState.fehler.length;
    zahlenWiederholen();
    const wdh = zlState.wdh && zlState.wdh.length === nFehler && zlState.aktuell === zlState.wdh[0];
    setZahlenArt('tel');
    let gespeichert = ''; try { gespeichert = JSON.parse(localStorage.getItem('vokabeltrainer-zahlen-opts')).art; } catch (e) {}
    zahlenBeenden();
    const beendet = zlState.ende;
    window.dayNote = alt;
    return { offen, gesprochen, arten, richtig, zweite, leer, ende, wdh, gespeichert, beendet, tage: tage.length };
  });
  ok('Zahlen: Reiter öffnet das Panel, Zahl wird vorgelesen', z.offen && z.gesprochen, z);
  ok('Zahlen: sieben Arten im Umschalter', z.arten.join('|') === 'bis 20|bis 100|bis 1000|bis 10000|Preise|Uhrzeit|Telefon', z.arten);
  ok('Zahlen: richtige Eingabe → Richtig, Lösung als Ziffern und Wort; Enter geht weiter', z.richtig && z.zweite, z);
  ok('Zahlen: leeres Feld zeigt die Lösung und zählt als Fehler', z.leer, z);
  ok('Zahlen: Runde endet nach der Rundengröße (10), „Fehler wiederholen“ übt genau die Fehler', z.ende && z.wdh, z);
  ok('Zahlen: Art gespeichert, „Runde beenden“ beendet', z.gespeichert === 'tel' && z.beendet, z);
  ok('Zahlen: jede Antwort zählt zum Tagesziel', z.tage >= 10, z);

  // Taste: Enter im Feld prüft, zweites Enter geht weiter
  await page.evaluate(() => { setZahlenArt('z20'); });
  await page.fill('#zl-input', await page.evaluate(() => zlState.aktuell.soll));
  await page.press('#zl-input', 'Enter');
  const k1 = await page.evaluate(() => zlState.geprueft && zlState.ok);
  await page.keyboard.press('Enter');
  const k2 = await page.evaluate(() => zlState.n === 1 && !zlState.geprueft);
  ok('Zahlen: Enter prüft, zweites Enter → nächste Zahl', k1 && k2, [k1, k2]);

  // ── Laute unterscheiden ──
  const l = await page.evaluate(async () => {
    const paare = lautpaareDaten();
    const karten = paare.flatMap(p => [p.a, p.b]).map(ru => ({ ru, de: lautDe(ru) }));
    const ohne = karten.filter(k => !k.de).map(k => k.ru);
    const doppelt = new Set(paare.map(p => p.a + '|' + p.b)).size !== paare.length;
    window.__sp.length = 0;
    showListeningPanel('laute');
    await new Promise(r => setTimeout(r, 250));
    const panel = document.getElementById('listening-laute');
    const x = lauteAktuell();
    const gesprochen = window.__sp.includes(x.b ? x.p.b : x.p.a);
    const opts = [...panel.querySelectorAll('.lp-opt')].map(b => b.querySelector('.lp-ru').textContent);
    return { n: paare.length, ohne, doppelt, gesprochen, opts, paar: [x.p.a, x.p.b], rundeN: lpState.runde.length };
  });
  ok('Laute: 10 bestätigte Paare, jedes Wort hat eine Karte mit Übersetzung, keine doppelten', l.n === 10 && !l.ohne.length && !l.doppelt, l);
  ok('Laute: Paar angezeigt (beide Wörter), eins vorgelesen, Runde in Rundengröße', l.gesprochen && l.opts.join() === l.paar.join() && l.rundeN === 10, l);
  const richtigeTaste = await page.evaluate(() => lauteAktuell().b ? '2' : '1');
  await page.keyboard.press(richtigeTaste);
  const t1 = await page.evaluate(() => ({ r: lpState.richtig, gew: lpState.gewaehlt, korrekt: !!document.querySelector('#listening-laute .lp-opt.correct'), aus: [...document.querySelectorAll('#listening-laute .lp-opt')].every(b => b.disabled) }));
  ok('Laute: Taste 1/2 wählt, richtige Wahl grün, Knöpfe danach gesperrt', t1.r === 1 && t1.gew !== null && t1.korrekt && t1.aus, t1);
  const vergleich = await page.evaluate(async () => { window.__sp.length = 0; const x = lauteAktuell(); lauteVergleich(); await new Promise(r => setTimeout(r, 1200)); return { sp: window.__sp.slice(), soll: [x.p.a, x.p.b] }; });
  ok('Laute: „Beide anhören“ liest beide Wörter nacheinander', JSON.stringify(vergleich.sp) === JSON.stringify(vergleich.soll), vergleich);
  await page.keyboard.press('Enter');
  const falscheTaste = await page.evaluate(() => lauteAktuell().b ? '1' : '2');
  await page.keyboard.press(falscheTaste);
  const t2 = await page.evaluate(() => ({ n: lpState.n, f: lpState.fehler.length, rot: !!document.querySelector('#listening-laute .lp-opt.wrong'), gruen: !!document.querySelector('#listening-laute .lp-opt.correct') }));
  ok('Laute: Enter weiter; falsche Wahl rot, richtige grün, zählt als Fehler', t2.n === 1 && t2.f === 1 && t2.rot && t2.gruen, t2);
  const le = await page.evaluate(() => { lauteBeenden(); const ende = lpState.ende && !!document.querySelector('#laute-repeat-btn'); lauteWiederholen(); return { ende, wdh: lpState.runde.length === 1 && !lpState.ende }; });
  ok('Laute: Runde beenden zeigt Fehler, „Fehler wiederholen“ übt sie', le.ende && le.wdh, le);

  // ── Ansicht merken, Sicherung, Schmalansicht ──
  const s = await page.evaluate(() => {
    setAppView('vocab'); setAppView('listening');
    const gemerkt = document.getElementById('listening-laute').classList.contains('open');
    return { gemerkt, keys: ['vokabeltrainer-zahlen-opts', 'vokabeltrainer-voice-ru2', 'vokabeltrainer-texte-vorab'].every(k => BACKUP_KEYS.includes(k)) };
  });
  ok('Zuletzt benutzter Hör-Reiter (Laute) wird wiederhergestellt', s.gemerkt, s);
  ok('Neue Speicher in der Sicherung (BACKUP_KEYS)', s.keys, s);
  await page.setViewportSize({ width: 360, height: 800 });
  for (const nm of ['zahlen', 'laute']) {
    const h = await page.evaluate(nm => { showListeningPanel(nm); return { ueber: document.documentElement.scrollWidth > innerWidth + 1 }; }, nm);
    ok('Handy (360 px): ' + nm + ' ohne waagerechten Überlauf', !h.ueber, h);
  }

  ok('keine JS-Fehler', !fehlerJs.length, fehlerJs);
  console.log(n - fehler + ' von ' + n + ' bestanden');
  await browser.close();
  process.exit(fehler ? 1 : 0);
})();
