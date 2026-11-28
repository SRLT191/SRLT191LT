# Änderungsprotokoll

Was wann gebaut wurde und welche Prüfung in `pruefungen/` es absichert.

**Neue Einträge stehen seit 28.11.2026 in `changelog/`** – eine Datei je Zweig (`changelog/JJJJ-MM-TT-zweig.md`, anlegen mit `node werkzeuge/changelog.js --neu "Titel"`), damit offene Pull Requests sich nicht gegenseitig blockieren. Diese Datei hier bleibt das Archiv bis dahin und wird nicht mehr ergänzt. Das ganze Protokoll, neueste zuerst: `node werkzeuge/changelog.js` (oder `--letzte 5`).

## 28.11.2026 – Rektion: Rückmeldung mit kurzem Vergleich

- Rückmeldung nach der Antwort: Vergleich wie in der Liste nur noch als deutsche Wendung mit ≠ („dt. warten auf + Akk.“) und nur bei abweichender Rektion; bei gleicher Rektion entfällt die Zeile („Deutsch: … – wie im Deutschen“ fällt weg). Hinweis bei нравиться bleibt. Erklärung angepasst; rkVergleichKurz entfernt.
- Prüfung: rektion-verbesserungen (Checks angepasst und ergänzt). PR #PRNR

## 28.11.2026 – Rektion: Gegenstück hält den Fall-Filter ein

- Verwechslungspaare: Nach einem Fehler kam das Gegenstück auch dann, wenn es nicht zum gewählten Fall passte (Filter Dat./Gen./Akk. → разговаривать с + Instr. als Gegenstück zu слушать). Jetzt nur noch, wenn es zum Filter (Fall, nur ≠ Deutsch) passt. Erklärung ergänzt.
- Ursache: Seit den Verwechslungspaaren (14.11.) wurde das Gegenstück aus allen Verben gezogen, ohne den Filter der Einstellungen zu beachten.
- Prüfung: rektion-verbesserungen (neuer Check). PR #243

## 28.11.2026 – Rektion-Liste übersichtlicher

- Liste „Rektion · alle Verben nach Fall“: Reihenfolge Genitiv · Dativ · Akkusativ · Instrumental, dann die Präpositionen (nur in der Liste; Antworttasten unverändert).
- Zwei Spalten statt vier: links Verb (vollendeter Partner klein daneben) und Übersetzung, rechts Beispiel und Vergleich; Endung im Beispiel hervorgehoben (маме).
- Vergleich nur noch als deutsche Wendung („dt. warten auf + Akk.“) und nur, wenn die Rektion abweicht; „≠ Deutsch“ ist jetzt ein oranger Rand mit kleinem ≠. Hinweis bei нравиться bleibt.
- Abschnittskopf mit Fragewörtern (кому? чему?), Sprungleiste bricht um und zählt die Verben, Sprung landet unter der Leiste; Legende für die Punkte; Handy ohne Aufklappen, Sprungleiste dort nicht mehr festgeheftet. Erklärung angepasst.
- Prüfung: rektion-liste-design (neu); rektion-verbesserungen ohne die beiden alten Handy-Checks (ersetzt). PR #231

## 28.11.2026 – Texte überarbeitet

- Alle 60 Texte Satz für Satz gelesen; 50 bestätigte Korrekturen in 31 Texten, vor allem auf der deutschen Seite (посёлок = Ort/Dorf statt „Siedlung“, стол im Büro = Schreibtisch, idiomatisches Deutsch), auf der russischen Seite Bezüge („их“, „Он“), Wiederholungen („теперь“, „Скоро“, „Муж“), Widersprüche (Auto/Bus im „Звёздное небо“) und Wendungen („до полуночи“, рюкзаки beim Wandern). Kennungen und Satzzahl unverändert, Lesestand bleibt. Jedes neue Wort hat eine Karte bis zur Stufe des Texts (texte-feinschliff).

## 28.11.2026 – Dokumentation nach der Gesamtprüfung

- `CLAUDE.md`: Knopf „Langsam“ im Hörquiz nicht mehr unter „Abgelehnt“ – er ist seit #221 eingebaut und bleibt (Entscheidung 28.11.).
- Eintrag Hörwerkzeuge-Design nennt den Knopf „Kategorien wählen …“; die Prüfungen deklination-substantive, kasus-bilden und zahl-substantiv stehen jetzt im Verlauf.

## 28.11.2026 – index.html aus quelle/ gebaut

- `index.html` (33.909 Zeilen) in 32 Teile unter `quelle/` aufgeteilt: Kopf, Stile, Oberfläche, Abschluss und 28 JS-Teile (11 mit Daten, 17 mit Code), geschnitten an Deklarationsgrenzen, Reihenfolge unverändert. `node bauen.js` setzt sie wieder zusammen; das erste Bauergebnis ist Byte für Byte gleich der vorherigen Datei (gebaut).
- Prüfung `gebaut`: index.html entspricht quelle/, jeder JS-Teil für sich syntaktisch gültig, Teile fortlaufend nummeriert; läuft auch im Schnelllauf.

## 28.11.2026 – Arbeitsablauf

- Wartungsplan entschlackt: Verlauf (Liste in „Überprüfe alle Funktionen“, Gesamtprüfung 16.11.) nach `CHANGELOG.md`, feste Regeln nach `CLAUDE.md`; der Plan im Repository ist die einzige Fassung, das Projektdokument nur noch ein Verweis.
- `pruefungen/setup.sh` richtet die Prüfungen nach einem Container-Reset in einem Schritt ein; ohne Download-Zugriff nimmt es ein vorhandenes Chromium (`.chromium-pfad`, über `zufall.js`).
- `alle.sh --schnell` (Grundprüfungen + geänderte Prüfungen) und `alle.sh --nur a,b`.
- Prüfung `zahlen`: Karten, Wörter, Kategorien, Stufen, Texte, Werkzeuge und Befehlszahlen in README und Wartungsplan gegen App und Plan; `--schreiben` trägt sie ein (zahlen).

## Bis 28.11.2026 (aus dem Wartungsplan übernommen, nach Prüfung geordnet)

- Zurücksetzen (zuruecksetzen, zuruecksetzen-taste, zuruecksetzen-geraete)
- Deklination Substantive (12.11.): Nominativ Singular vorgegeben, Nur Endungen, Muster, gleiche Formen, Beispielsatz und „Tabelle anhören“, Beide (Sg + Pl), Punkte je Fall, Fragewörter, Enter → nächstes leeres Feld (deklination-substantive)
- Kasus bilden – Substantive (12.11.): Abzeichen der Form, Fragewörter, Rahmen mit об/со, Runden nach Lernstand, ohne Nominativ Singular, gemeinsame Punkte mit der Deklination, nur regelmäßige, mehrere Fälle, Rundenende nach Fall (kasus-bilden)
- Zahl + Substantiv (12.11.): Zahl vor dem Feld, Regel als Hilfe, drei Formen danach, Runden nach Lernstand, vier Regelfälle, Zahlbereich, Regelfälle wählbar, Zahl ausschreiben, Zählform und nur regelmäßige (zahl-substantiv)
- Lernlogik ohne Zeit (lernlogik)
- Wiederholungsstufen mit Abstand (wiederholung-abstaende)
- Richtungen RU/DE (richtungen)
- Sicherung zusammenführen (sicherung-zusammenfuehren)
- Stufen fürs Hören und Sätze (stufen-hoeren-saetze)
- Stufenplan und Abschluss (stufenplan-abschluss)
- Einstufungstest (einstufungstest)
- Fixes der Gesamtprüfungen (gesamtpruefung-1 bis -15; -12 bis -15: siehe Eintrag „Gesamtprüfung 16.11.“; -11: siehe Eintrag „Gesamtprüfung 10.11.“; -10: Satzstufe nie unter dem Zielwort, Geschlecht mit „Adjektiv + Substantiv“, Grautöne ≥ 4,5 : 1, keine undefinierten Farbvariablen, Vokabelliste als ein Block, kein Vorlesen auf „Heute“, Rundenende mit Fehlerliste in allen Runden-Werkzeugen; -9: Satz zu дикий, Reste der alten Stufen-Übersicht, Kontrast im Alphabet; -8: Tagesziel und „Oft falsch“-Schwelle in der Sicherung, Schalter „Oft falsch“ passt in die Karte, Beispielsätze, Bedeutungsklassen, aufgeteilte Tastenkürzel), Schutzschild/CSP (schutzschild)
- Abschluss in der Sicherung (abschluss-sicherung)
- zusammengelegte Karten (zusammengelegte-karten)
- Adjektivkategorien ≥ 20, ≥ 25 und ≥ 30 (adjektive-20, adjektive-25, adjektive-30)
- Jahreszeiten (jahreszeiten)
- Essen +5 und Besteck in Alltagsobjekte (essen-65)
- Essen +6 (essen-6)
- Familie +15 (familie-15)
- Körperteile +5 (koerperteile-65)
- Kleidung +15 (kleidung-65)
- Startseite zur Zeitumstellung kurz vor/nach Mitternacht (zeitumstellung)
- Alltagsobjekte +9 (alltagsobjekte-65)
- Medizin +15 (medizin-65)
- Sport +17 (sport-65)
- Berufe +15 (berufe-65)
- Freizeit & Kultur +11 (freizeit-65)
- Soziales & Beziehungen +13 (soziales-65)
- Menschen +15 (menschen-65)
- Politik +16 (politik-65)
- Ökonomie +13 (oekonomie-65)
- Kommunismus +15 (kommunismus-65)
- Krieg +16 (krieg-65)
- Geschichte +16 (geschichte-65)
- Religion +17 (religion-65)
- Natur +19 (natur-65)
- Pflanzen +16 (pflanzen-65)
- Tiere +15 (tiere-65)
- Wetter +14 (wetter-65)
- Geographie +15 (geographie-65)
- Geologie +15 (geologie-65)
- Landwirtschaft +17 (landwirtschaft-65)
- Weltraum & Astronomie +15 (weltraum-65)
- alle 38 Substantivkategorien auf 70 Wörter, 197 neue (substantive-70)
- Darüberfahren über Balkenabschnitt oder Legende zeigt Anzahl und Anteil dieser Wiederholungsstufe (stufen-hover)
- Vokabelliste zeigt je Wort „↑ jetzt“ (nächste Wiederholungsstufe möglich) oder „ab …“, Sortierung „Nächste Stufe: jetzt möglich zuerst“ (liste-stufe-bereit)
- Handy: Blöcke der gewählten Kategorie direkt über einen Knopf mit Stand („alle“, „6–10“, „2/3“) (bloecke-knopf)
- Lernstand in allen Grammatikwerkzeugen gezählt, je Form getrennt: vier Zeiten beim Konjugieren (Gesamt = Verben mit Tabelle × 4), Singular/Plural, Pronomen-Geschlechter, beide Präpositionsmodi; bisheriger Stand gilt für Präsens/Singular/m (fortschritt-formen)
- Grammatik: nach „Lösung zeigen“ selbst bewerten wie im Aufdecken-Modus der Vokabeln (Gewusst = 1 zählt als richtig, Nicht gewusst = 2 als falsch, ohne Bewertung nur gesehen; in allen 17 Werkzeugen, Tabellen nur bei ganz aufgedeckter Tabelle), Satzbau zählt nur die erste Prüfung, Wort für Wort teilweise aufgedeckt = mit Lösungshilfe (aufdecken-bewerten)
- Aspektpaare aus allen Verbkarten mit beiden Aspekten und seit 16.11. aus ASPECT_PARTNER_ERGAENZT (272 eindeutige Partner für Karten mit nur einem Aspekt, Bedeutung von der Karte; zusammen 380 Paare; nicht eindeutig und bewusst draußen: стирать, искать, вязать, мёрзнуть, бить, болеть, учить, резать, делить, считать, ругать; Bewegungsverb-Paare wie идти / ходить bleiben draußen; neue Paarkarten kommen von selbst dazu; aspectData bleibt für Formen und Notizen maßgeblich) (aspektpaare-vokabeln)
- Vokabelkarten: Knopf „Vollendet“ (Auge) neben „Aussprache“ nur auf Verbkarten mit Aspektpaar blendet den vollendeten Partner aus und wieder ein – Anzeige, Lösung, Umschrift, Vorlesen und Mehrfachauswahl zeigen dann nur das unvollendete Verb, als Antwort gilt weiter jede Form; Bewegungsverb-Paare bleiben ganz; gemerkt in vokabeltrainer-selection (hidePf) (vollendet-ausblenden)
- Aspektpaare zeigen nach der Antwort die Bildungsart (Vorsilbe, Suffix -ва-/-ыва-/-ива-/-ну-, Endung -ать → -ить mit Konsonantenwechsel, Stammwechsel, anderer Stamm, Bewegungsverb mit Vorsilbe), auch als Spalte in der Liste; Regeln plus Einträge von Hand, unbekannte Paare ohne Angabe (aspekt-bildung)
- Bewegungsverben +6: Vorsilben-Verben als Aspektpaar-Karten, уйти/вернуться auf bestehende Karten (bewegungsverben-25)
- Bewegungsverben +5 hinten angehängt (17.11.): ехать / поехать, доезжать / доехать (A2), приносить / принести, подходить / подойти, заходить / зайти (A1), Formen von поехать/доехать als A2 in SENT_FORM_LISTS (bewegungsverben-30)
- neue Verbkategorie Lagerverben (17.11., letzte Themenkategorie der Verben, Symbol wie Lagerlogistik): хранить (A2), грузить / погрузить, упаковывать / упаковать (B2), разгружать / разгрузить, взвешивать / взвесить (C1), Infinitive der Sätze in SENT_FORM_LISTS auf Wortstufe (lagerverben)
- Lagerverben auf 30 (17.11. abends): отгружать / отгрузить, комплектовать, пересчитывать / пересчитать und 22 weitere hinten angehängt (принимать / принять A1, отслеживать / отследить A2, подвозить / подвезти B1, sieben B2, zwölf C1), Bildungsart der neuen Paare von Hand, Infinitive der Sätze auf Wortstufe (lagerverben-30)
- год / лет als Einzahl/Mehrzahl-Karte (18.11., Jahr / Jahre, A1, Lernstand von год übernommen, лет nicht im Werkzeug Geschlecht) (god-let)
- Satzbau: Zukunft bei „Ganzer Satz“ und „Satz + Präposition“ (19.11., буду + Infinitiv, 50 bestätigte deutsche Zukunftssätze im Feld deFut, знать/любить ohne Zukunft) und Zahl Singular · Plural · Beide bei Besitz und Verneinung (A2; Stoffwörter sowie отец und суп nur Singular, SB_NUR_SG) (satzbau-zukunft-plural)
- Satzbau „Auswahl“ (19.11.): Schalter vor der Satzart, mehrere Satzarten mit je eigenen Zeiten (neue Satzart = alle Zeiten, gewählte Satzart erst nach vorn und umrandet, zweiter Klick wählt ab, Zeit-Klick gilt der umrandeten Satzart, je eine Satzart und Zeit bleiben), Aufgaben gemischt mit Abzeichen „Satzart · Zeit“, Wiederholung behält ihre Kombination, gespeichert in sbAuswahl/sbSel/sbFocus (satzbau-auswahl)
- Mehrfachauswahl (19.11.): Verben umformen, Kurzform & Steigerung, Pronomen umformen, Geschlecht und Rektion – Klick wählt einen Bereich bzw. Fall dazu oder ab, „Alle“ setzt zurück, nichts gewählt = Alle (mfKlick/mfHat, gespeichert als „a,b“, tsMulti); Konjugieren – Klick auf eine Zeit wählt sie dazu oder ab, ab zwei Zeiten gemischt (conjState.zeiten, leer = Gemischt mit Präsens/Vergangenheit/Imperativ), eine Zeit = feste Tabelle; Wortgruppen „Auswahl“ wie im Satzbau mit Zahl je Art (wgSel/wgFocus, Zahl nur bei Adj + Subst und Präposition) (mehrfachauswahl)
- Tabellen ganz aufgedeckt (20.11.): nach „Lösung zeigen“ oder dem Auge auf dem letzten Feld ersetzen „Gewusst“ (1) / „Nicht gewusst“ (2) den Knopf „Prüfen“ (gtTableRateOffer, gtTableAllRevealed); Gewusst = Tabelle und Punkte je Fall gelernt, Prüfen/Enter springt nicht ohne Bewertung weiter; teils eingetippt, teils aufgedeckt bleibt „mit Hilfe“ (tabelle-selbstbewertung)
- Umgangssprache +10 (26.11.): ладно (A1), ага, чувак, мужик, круто, окей, ерунда, супер, угу, пацан (A2, Häufigkeit OpenSubtitles, umgangssprachlich höchstens A2) hinten angehängt, Kategorie jetzt 20 Wörter, bisher fast nur Schimpfwörter; тачка bewusst nicht, weil schon „Schubkarre“ (umgangssprache-20)
- Adverbien +3 (27.11.): довольно (A2, Häufigkeit OpenSubtitles) in Grad & Menge, может быть (A1, Grundwortschatz nach Häufigkeit) und по-моему (A2, Lexikalisches Minimum) in Einschätzung & Verbindung, hinten angehängt (adverbien-3)
- Gesamtprüfung 27.11.: Infotexte der Hörwerkzeuge nennen den Knopf „Kategorien wählen …“ (vorher „Ändern“, Fehler aus #221); fünf Beispielsätze verbessert (мегаполис, хвоя: Fichte, плитка: Fliesen, децибел, deutscher Gedankenstrich –); Москва, Берлин, Петербург als Eigennamen aus SENT_FORM_LISTS (hoben 7 Beispielsätze und 4 Textsätze auf B1/C1); 29 Formen aus den A1/A2-Texten in READ_FORMEN (женат, принёс, гостиницей …), Namen in READ_NAMEN (Лена zeigte die Karte лён); „На рынке“: «Привет! Как дела?»; Geschlecht: щи und Нидерланды nur Plural, Беларусь weiblich (gesamtpruefung-16)
- Beispielsätze Runde 1 (28.11.): die 30 Redewendungen vom 22.11. haben einen Satz, 20 A1-Wörter einen leichteren (доставка, кладовщик, учёт, сотрудник, договор, бассейн, стоматолог, терапевт, тепло, цель, язык, часть, правда, масло, рис, картофель, макароны, помидор, сахар, соль; vorher B1–C1, teils Sammelsätze); jeder Satz enthält das Wort in der Grundform, wie SENTENCE_PAIRS es für die Lückenaufgabe verlangt (beispielsaetze-runde-1)
- Beispielsätze Runde 2 (28.11.): 130 A1/A2-Wörter bekommen einen Satz, der höchstens so schwer ist wie das Wort (vorher mindestens zwei Stufen schwerer; Sammelsätze bleiben für die übrigen Wörter), лыжи und носки nicht mehr als B2 in SENT_FORM_LISTS; übrig nur некоторый, weil es keinen natürlichen A1-Satz mit der Grundform gibt (beispielsaetze-runde-2)
- Begrüßungen heißen „Begrüßungen & Redewendungen“ (22.11., alter Name wird übernommen), 10 Redewendungen hinten angehängt: не за что, без проблем (A1), всё в порядке, ничего страшного, с удовольствием, удачи, будьте здоровы, счастливого пути, так себе, с Новым годом (A2; nur с удовольствием steht im Lexikalischen Minimum, die anderen sind ohne Quelle eingestuft wie за здоровье), всего доброго und (22.11. mittags) с днём рождения nach dem Lexikalischen Minimum von B1 auf A2; zweite Runde (22.11. mittags) aus den Quellen: алло, меня зовут, давайте познакомимся (A1, FIPI), очень приятно, простите, к сожалению, очень жаль, всего хорошего, с праздником, будьте добры (A2, Lexikalisches Minimum); dritte Runde (22.11. nachmittags): уважаемые пассажиры, я говорю по-русски, моя фамилия (A1, FIPI), рад вас видеть, как вы себя чувствуете, минуточку, познакомьтесь, приходите в гости, дорогие друзья, как здоровье (A2, Lexikalisches Minimum) – Kategorie jetzt 50 Wörter; aus beiden Listen übrig sind vor allem Telefonformeln mit Ergänzung (позовите / передайте, пожалуйста) (redewendungen)
- Startseite 22.11.: Satzbau-Aufgaben unter „Oft falsch“ als Satz statt Kennung („negation#100“ → russischer Satz, sonst die deutsche Vorgabe), Knopf nur „Weiterlernen“ (Ziel im Tooltip und in der Zeile darunter), Wiederholen in Portionen (Einstellungen → Üben: 50/100/200/500/alle, Standard 100, je Gerät in vokabeltrainer-due-portion; dringendste zuerst: niedrigste Wiederholungsstufe, dann am längsten fällig; „Älteste zuerst“ ebenfalls als Portion), Vorschau „noch heute +N“ (was im Lauf des Tages dazukommt), Ring neben der Zahl in „Heute“ (am Handy oben rechts), Stand Grammatik mit „Heute geübt“ je Bereich und Knöpfen für „Noch nie geübt“, häufigste falsche Antwort je Wort (vokabeltrainer-fehlantworten, höchstens 5 je Wort, in der Sicherung, Zusammenführen je Antwort das Höhere; „oft: …“ bei Wörtern ab 10 Fehlern mit Antwort ab 2×; „Gesamtstand löschen“ leert sie), „Zuletzt geübt“ über die ganze Breite, Grammatikliste in „Oft falsch“ wie die Wortliste (startseite-verbesserungen)
- Werkzeug Bewegungsverben mit allen 11 Paaren der Vokabelkategorie (neu лезть / лазить, тащить / таскать, ползти / ползать), Hilfetexte nennen die Selbstbewertung (bewegungsverben-tool)
- Bewegungsverben „Wahl“: Tasten 1/2, Rundenende zeigt den vollständigen Satz mit Lösung, Lautsprecher am Handy über dem Satz und am Rundenende aus (gilt für alle Runden-Werkzeuge); Liste mit Formen (я · он · Vergangenheit) (bewegungsverben-wahl)
- Bewegungsverben: 14 neue Wahl-Sätze (alle 11 Paare, 6 in der Vergangenheit, jetzt 28) und Modus „Vorsilben“ (при-, у-, в-, вы-, пере-, про-; 10 Sätze, vier Formen, Tasten 1–4, Runde mit Fehlerliste, Bedeutung nach der Antwort) (bewegungsverben-vorsilben)
- Kommunikationsverben +1 und Wahrnehmung & Gefühle +2 hinten angehängt, zehn vollendete A2-Verben auf ihren Karten (verben-30)
- Alltagsverben +3 hinten angehängt, fünf vollendete A2-Verben auf ihren Karten (alltagsverben-30)
- Zustand & Leben +4 hinten angehängt, 53 vollendete Verben auf ihren Karten (стирать, сдавать, учить bewusst ohne), Satzstufe in den Wortdetails nach der Karte (vollendete-verben)
- Konjugieren: nur neue Bildungsmuster statt gleicher Tabellen – 12 Sonderfälle (звать, танцевать, жевать, класть, расти, печь, лить, бороться, бриться, мёрзнуть, чистить, кормить), 158 Verben (konjugation-sonderfaelle)
- Konjugieren aufgeräumt: Reihenfolge und „Auch Verben ohne Tabelle“ im ⋯-Menü, Schalter „Muster“ (Konjugationsklasse neben dem Verb) und „Nur Endungen“ (Stamm vorgegeben, nicht beim буду-Futur), Sitzungszähler „In dieser Sitzung: …“ (konjugieren-bedienung)
- Konjugieren üben: Futur (буду + Infinitiv) übbar, zählt aber nicht im Lernstand (Verben × 3), Auswahl „Gemischt“ (offene Zeiten zuerst), Punkte je Zeit beim Verb, nach dem Lösen Beispielsatz und „Tabelle anhören“, Größe der Grammatik ab 1900 px breiter (automatisch 1000, groß 1140, sehr groß 1320 px) (konjugieren-ueben)
- B1-Paket 2 (15.11.): Aspektpaare „Im Satz“ (14 Sätze, 2 davon C1, Tasten 1/2), Satzbau „Nebensatz“ (12, B1) und „Indirekte Rede“ (4, B2) mit fester Wortstellung (fest), Bewegungsverben „Vorsilben“ +4 übertragene Bedeutungen (14), Ordnungszahlen первый–десятый in der Adjektiv-Deklination, Kurzform & Steigerung „Partizip-Kurzform“ (B2, 32 Aufgaben, nicht unter „Alle“) (b1-paket-2)
- B1-Paket 1 (15.11.): Verben umformen – Adverbialpartizip (32), Partizip (37), Passiv mit -ся (7 Sätze); Pronomen – который als Tabelle, Pronomen umformen „который · никто“ (20 Sätze, nicht unter „Alle“); Zahl + Substantiv „Mit Fall“ (Zahlwort gebeugt, оба/обе, eigener Lernstand numnoun:fall) (b1-paket-1)
- Umformen · Konjunktiv (B1, 15.11.): Vergangenheit + бы, je Verb eine Einheit, Tipps, Punkt im Stufenplan B1 (umformen-konjunktiv)
- Umformen: Ausgangsform mit Person, Rundenende als Satz, „он“ statt „он / она / оно“, Erklärung mit Selbstbewertung; Futur zählt nicht (eigener Schlüssel transform:future, bei „Alle“ höchstens 2 je Runde), Vergangenheit je Verb einmal (past:<Verb>, alte Einträge einmalig übertragen), vollendete Vergangenheit, Tipps bei typischen Fehlern; 456 statt 906 Aufgaben (umformen-ueben)
- Rektion: Runden mit 15 Aufgaben, Fehlerliste und ⋯-Menü, Antworten in zwei Gruppen (Fall / Präposition + Fall) mit Tasten 1–9, Beispiel-Wortgruppe nach der Antwort, „Form bilden“ nur mit der Ergänzung, Modus „Liste“ nach Fällen; am Handy Lautsprecher über jeder Grammatik-Aufgabe (rektion-ueben)
- Rektion-Liste als eigenes Fenster (nach Fall, „≠ Deutsch“ mit Schalter, Häkchen je Verb, „üben“ je Gruppe, wechselnde Beispiele, am Handy Blöcke), Erklärung aktualisiert; 12 neue Verben mit от, к, в + Präp., за, из (52 Verben, 14 Antworten) (rektion-liste)
- Rektion 14.11.: Liste mit Stand, Suche, Sortierung, Werkzeug mit Filtern, Verwechslungspaaren und Pronomen – siehe Eintrag „Rektion – Liste und Werkzeug“ (rektion-verbesserungen)
- Rektion „Im Satz“ mit einem Satz je Verb (76), 24 weitere Verben, с/по/перед (rektion-im-satz)
- Ansicht Textverständnis: Liste nach Stufe, Satz für Satz übersetzen und selbst bewerten, Lesestand in Sicherung und GitHub-Abgleich (textverstaendnis)
- 15 B1-Texte, je fünf für Lesen, Übersetzen und Hören, 43–46 Sätze, jedes Wort mit Karte bis B1, jeder Satz höchstens B1, READ_FORMEN um 127 Formen ergänzt, damit Antippen jedes Wort findet (texte-b1)
- Textverständnis-Ausbau 15.11.: zwei Spalten, Stand je Stufe, Balken, Dauer, Weiterlesen, Wort antippen, neue Wörter je Text, „Wörter dieses Texts üben“, Umschrift, Schriftgröße, Übungsarten DE → RU und Hören mit eigenen Texten, Tagesprotokoll, Stufenplan, „Sätze wiederholen“ (textverstaendnis-ausbau)
- Satzbau: Schalter „Kasus-Hinweis“ blendet „Hinweis: Objekt im Akk“ aus, bleibt gemerkt (satzbau-hinweis)
- Wortgruppen/Satzbau: Schalter „Vorlesen“ (gemerkt, gilt für beide) liest die Lösung nach Prüfen/Aufdecken und jeden Wort-Tipp automatisch, beim letzten Tipp den ganzen Satz; Lautsprecher-Knopf unverändert (satzbau-vorlesen)
- Grammatik vorlesen: ein Schalter für alle Grammatikwerkzeuge (in Wortgruppen/Satzbau und unter Einstellungen → Grammatik vorlesen) liest nach Prüfen, Wahl oder Aufdecken, was der Lautsprecher der Aufgabe liest (Eingabe- und Wahl-Motor, Kasus-Drill, Wortgruppen/Satzbau; Tabellen nicht); Bausteine beim Antippen, Taste 4 und Lautsprecher schon während der Wort-Tipps im Satzbau, Lautsprecher je Fehler am Rundenende; Lautsprecher verrät vorher nichts mehr (Zahl + Substantiv: Grundform, Aspektpaare rückwärts: gegebenes Verb), nach der Antwort Paar (Aspekt, Bewegungsverben-Partner), Beispiel (Rektion „Fall wählen“) bzw. Beispielsatz (Kasus-Drill „Fall wählen“) (grammatik-vorlesen)
- Gesamtprüfung 10.11.: Runden mit Fehlerliste in neun weiteren Werkzeugen, keine identische Aufgabe zweimal hintereinander, Wortgruppen „Präposition“ nur mit passenden Substantiven (дорогой nicht bei Personen), десяток im Werkzeug Geschlecht, sieben Ersatzsätze, Einstellungen einheitlich in der Leiste, Fortschritt und ⋯ zusammen rechts (Menü am Handy im Bild), Fokus nach Dialog aus dem ⋯-Menü, Tastenkürzel-Übersicht, A2-Abzeichen „Auch Plural“, Literata in Kasus-Drill und Rektion-Liste, Farbe --c-warn definiert, Prüfungen ohne Zufallsfehler, alle.sh zeigt bei Exit-Code-Fehlern die Fundzeilen (gesamtpruefung-11)
- Geschlecht: Tasten 1–4, Runde 15, Bereiche Regelfälle/-ь-Wörter/Ausnahmen/nur Plural (genderOf liefert typ, grp, end), nach der Antwort Wort in der Farbe des Geschlechts (m blau, f rot, n grün, Pl. grau; --g-m … --g-pl) mit markierter Endung und Beispiel mit Begleiter (моя мебель, auch vorgelesen), Knöpfe beschriftet, „Liste der -ь-Wörter“ als eigenes Fenster mit „üben“ je Faustregel-Gruppe; Regelfälle zählen nicht zum Fortschritt (grammarToolSources: dritter Eintrag = Filter, srcEntries), Kopf zeigt den gewählten Bereich (geschlecht-werkzeug)
- Design: Lautsprecher direkt neben dem Wort in allen Grammatikwerkzeugen (gtInlineSpeak, ein Beobachter auf #grammar-view; der Lautsprecher der Werkzeugleiste bleibt als versteckte Quelle für Taste 4 und automatisches Vorlesen), Handy: Kopf mit Titel und ⋯ in einer Zeile, Fortschritt klein darunter; Navigation mit zugeklapptem Bereich (antippen = alle Bereiche) und waagerecht scrollbarer Werkzeugzeile (design-handy)
- Satzbau: Erklärung Wort für Wort nach Prüfen/Aufdecken (sbAnalyse/sbErklaerung aus den Formtabellen: Präposition, нет, у, Verb-Rektion, Adjektiv wie Substantiv, belebter Akkusativ, Ortsform -у) und Tipps bei falscher Form (sbTipps) – auch in Wortgruppen; neue Satzart „Ort / Richtung“ (SB_ORTE, 34 Aufgaben, nur Präsens); „Nur Deutsch“ groß mit Lautsprecher daneben; Wort-Tipp-Zeile verschwindet nach dem Aufdecken; Satzarten am Handy in einer scrollbaren Zeile; Hinweis Immer/Nach Fehler/Nie (sbHintMode, alte Einstellung wird übernommen); „Hilfe“-Stufen heißen „Vorgabe“ (satzbau-erklaerung, satzbau-hinweis)
- Rektion-Erklärung mit Merkhilfen (Dativ = an wen, Instrumental = womit/als was, Genitiv = weg von, Präpositionen wie im Deutschen, Akkusativ wie im Englischen, Spiel/Instrument, mit Fragewort lernen) (rektion-merkhilfen)
- Präpositionen · Kasus-Drill: „Form bilden“ mit Mini-Satz je Präposition und nur passenden Substantiven (PREP_SATZ; вследствие, согласно, вопреки nur bei „Fall wählen“), Sonderfälle (об, со, Ortsform auf -у, belebter Akkusativ) mindestens 4 je Runde, Runden mit 15 Aufgaben und Fehlerliste, nach der Antwort Regel, Endung und ganzer Satz zum Anhören, Tipps bei typischen Fehlern, „Fall wählen“ mit Tasten 1–5, „Übersicht nach Fall“ als eigenes Fenster mit Beispiel und „üben“ je Fall, Bereich/Fall/Kasus-Hinweis/Auch Plural im ⋯-Menü; Prüfung meldet, sobald passende Substantive für вследствие/согласно/вопреки in den Deklinationstabellen sind (praepositionen-drill)
- Startseite: „Weiterlernen“ geht bei erledigter Kategorie in die nächste mit offenen Wörtern, Vorschau „heute“ statt „später“, kein doppelter „frühestens sicher“-Hinweis, Tausenderpunkt, Stufenzeile mit Farben, Handy-Zeilen mit vollem Balken, „Grammatik wiederholen“ (Werkzeug mit den meisten Fälligen), Stand Grammatik als Durchschnitt der Werkzeuge, „Oft falsch“ mit Grammatik, Heute-Verteilung Wörter/Grammatik (heute-ueberarbeitung)
- Umformen mit Lücke, Futur/Imperativ-Auswahl, Runde nach Fälligkeit, Fehlerliste und „Fehler wiederholen“, Fortschrittsstrich der Grammatikwerkzeuge, Kartengröße auch für Grammatik, Hilfe-Schalter, ⏎ bei „Weiter“ (grammatik-umformen)
- gehaltene Taste = ein Schritt (keine Tastenwiederholung bei 1–9, Enter, Leertaste) (tasten-halten)
- Lernkarte und Seitenleiste 31.10.: Kategorie auf der Karte, „Größe der Lernkarte“ (automatisch/groß/sehr groß, lange Wörter kleiner), Seitenleiste ab 1600 px größer, Fortschrittsstrich mit Spur (karte-seitenleiste)
- Startseite-Ergänzungen 31.10.: Weiterlernen nennt Kategorie und offene Wörter, Tagesziel als Vielfaches mit höherem Ziel (bis 5000), „Erste sichere Wörter frühestens am …“, Woche mit Zahlen je Tag, Vorwoche und Bestwerten, „Wörter bis … üben“ in der Stufenkarte (heute-plus)
- Wohnen +13 (wohnen-65)
- Büro +20 (buero-65)
- Bildung +15 (bildung-65)
- Reisen +24 (reisen-65)
- Lagerlogistik +24 (lagerlogistik-65)
- Länder +15 (laender-65)
- Verkehr +15 (verkehr-65)
- Zeit +12 (zeit-65)
- Allgemeine Begriffe +2 (allgemeine-65)
- Maßeinheiten +17 (masseinheiten-65)
- Wissenschaft & Forschung +19 (wissenschaft-65)
- Technik +12 (technik-65)
- Handwerk & Werkzeug +14 (handwerk-65)
- vollendete A1-Verben auf der Karte ihres unvollendeten Partners, говорить / сказать zusammengelegt, Lernstand übernommen (aspektpaare-karten)
- Übersicht „Fortschritt nach Stufen“: Ziel und Fehlendes nach dem Gesamtstand, Stufenfarben, Grammatik als Liste, Erklärung hinter ⓘ, zwei Spalten am PC, Klick auf eine Stufe öffnet ihren Stufenplan (stufen-uebersicht)
- Kyrillisches Alphabet: Umschrift nach Schalter, Literata, „Nach Lauten“/„Alphabetisch“ (gemerkt), falsche Freunde, Beispiel vorlesen (alphabet)
- alle benutzten Symbole eingebettet (symbole)
- Benutzeroberfläche: Dialoge mit Titel und Fokusführung (hinein, Tab bleibt drin, zurück zum Auslöser), „Wiederholung 1–5“ statt „Stufe“ für die Wiederholungsstufen, Zahlen der Stufen-Übersicht am Handy, Rahmen der Eingabefelder ≥ 3 : 1, Schrift ≥ 11 px, „Bewegung reduzieren“ (oberflaeche)
- Zahlen-Kachel zeigt erledigt/gesamt und zählt mit, Fortschritt gespeichert (zahlen-fortschritt)
- Vokabelliste passt sich der Dialogbreite an, kein seitliches Rollen (vokabelliste-breite)
- Stand je Sprachstufe mit Farbe je Wiederholungsstufe (stufen-farben)
- Tooltips zu Stufen/Abschnitten, Zeile Σ und Gesamtzahl (stufen-details)
- aufstiegsbereit, frühester Termin für sicher, Antippen am Handy, Verlauf, Stand Grammatik (stufen-mehr)
- Startseite: Plantext, Vorschau-Balken, Woche je Übungstag, Breite, dichtes Raster, heute gelernt, fällige nach Stufe mit „Älteste zuerst“, Tagesziel (startseite-plus)
- Wörter außerhalb der Substantivkategorien nach Stufe A1 → C1 sortiert (stufen-sortierung)
- Substantive: nur fehlende Deklinationstypen ergänzt (человек/люди, ребёнок/дети, друг, сын, мужчина, здание, станция, улица, яблоко, платье, глаз, гражданин, сосед, ухо, церковь, деньги nur Plural); Werkzeuge bieten nur vorhandene Zahlen an (любовь ohne Plural), пять человек, нового мужчину (substantive-sondertypen)
- „Oft falsch“ mit Schalter ab 2×/3×/5×/10× (oft-falsch-schwelle)
- Seitenleiste: Oberkategorie Klick = aufklappen, Doppelklick = alle üben, Unterkategorie Klick = ganz (seitenleiste-klick)
- A2-Stufen nach dem Lexikalischen Minimum (stufen-a2)
- Handy: Aufdecken und kompakter Kopf (handy-aufdecken)
- installierbare App: Manifest, Symbole, ohne Internet, neue Version kommt an, fremde Speicher bleiben, keine ?-Varianten im Speicher, Umleitungen (pwa)
- Seitenleiste verstellbar (sidebar-breite)
- Breite von Lernbereich, Grammatik und Hören sowie Dialoggröße per Ziehen (groesse)
- Auto-Vorlesen DE → RU (vorlesen-de-ru)
- Stimmenwahl RU/DE je Gerät mit Probe und Hinweisen für Windows/Android (stimmen)
- Aufdecken-Modus: Taste 3 = Rückgängig, Enter bei „Alles gelernt!“ = zurücksetzen (aufdecken-tasten)
- Transliteration Aussprache/Buchstaben/aus (transliteration)
- GitHub-Speicher (github-speicher)
- Einstellungen PC/Handy (einstellungen)
- Design (design)
- PC-Design: breite Fenster, Tastenhinweise, Logo, Statusknöpfe, Stufenmarke, Seitenleiste (pc-design)
- Kategorien neu geordnet 16.11.: 8 Substantivgruppen (Grundbegriffe, Alltag, Mensch, Arbeit & Bildung, Reisen & Welt, Gesellschaft & Geschichte, Wissenschaft & Technik, Natur & Umwelt – bis 23.11. „Natur“ wie ihre Kategorie, ein Klick auf die Kategorie wählte dann alle 420 Wörter der Gruppe; eine Oberkategorie darf nie wie eine Kategorie heißen (natur-kategorie); innerhalb leichteste zuerst), Verben mit Grundwortschatz/Themen, Adjektive leichteste zuerst samt Farben und Nationalitäten, Adverbien als eigene Wortart (alter Name „Adverben“ wird übernommen; seit 26.11. Gruppe mit sechs Unterkategorien, leichteste zuerst: Grad & Menge, Einschätzung & Verbindung, Ort & Richtung, Zeit & Häufigkeit (Adv.) – „(Adv.)“, weil die Adjektive schon „Zeit & Häufigkeit“ haben –, Art & Weise, Zustand („es ist …“); Wörter in alter Reihenfolge, Lernstand bleibt, gespeicherte Auswahllisten mit „Adverbien“ nehmen die sechs Unterkategorien – SPLIT_CATS/migrateCatNames; Prüfung adverbien-wortart) (kategorien-ordnung)
- Hörtrainer-Ausbau 15.11.: Startauswahl aus Vokabeln, eigener Stufenumschalter, Richtung DE → RU, Beispielsatz, Zurück/Vor, Tasten Leertaste/←/→/N, zwei Spalten am PC (hoertrainer-ausbau)
- Satzdiktat-Ausbau 15.11.: Stufe, Kategorien, nur gelernte Wörter, Sätze aus Texten, Langsam/2. Hälfte, Wörterzahl + Tipp, 15er-Runden mit Fehlerliste, Lösung zeigen + Selbstbewertung (1/2), Strg+Leertaste, Enter weiter (diktat-ausbau)
- Hörquiz-Ausbau 15.11.: 15er-Runden mit Fehlerliste, Stufe, neue Kategorienauswahl in „Einstellungen“, „Antwort: Russisch / Deutsch“, Lösung zeigen + Selbstbewertung (1/2), Lösung groß mit Beispielsatz, Tasten 1–4 und Strg+Leertaste, leeres Feld überspringt (hoerquiz-ausbau)
- Hörwerkzeuge-Design (26.11.): Kategorien von Hörtrainer, Hörquiz und Satzdiktat in einem eigenen Fenster (overlay-hoercats, Zeile „Kategorien“ mit Kurzfassung und Knopf „Kategorien wählen …“ der Auswahl), Bewertungsknöpfe groß grün / rot mit Tasten 1 / 2, Lösung mit großem russischem Wort in Literata und Beispielsatz mit nur „Satz anhören“, Fortschrittsbalken (grün richtig, rot falsch; Hörtrainer: Stelle in der Liste) statt Zahlenkasten, Kennzahlen klein im Kopf, runder Abspielknopf mit „Langsam“, Tempo in den Einstellungen, Modus-Zeile mit „Art“ und „Antwort“ (hoeren-design)
- Startseite-Ausbau 15.11.: Prozent = Fortschritt über die Wiederholungsstufen, Grammatik je Werkzeug aufklappbar, „Wiederholen“ als Hauptknopf bei fälligen Wörtern, Top 5 / Grammatikfehler üben, Antworten je Bereich und Lernzeit (vokabeltrainer-daystats), Zuletzt geübt mit Uhrzeit und Menge, Wochentag antippen, schmaler GitHub-Hinweis (heute-ausbau)
- Startseite „Heute“ (startseite) und ihre Erweiterungen: Vorschau Fällige, klickbare Karten, Weiterlernen-Zeile, Oft falsch, Wochenzahlen, GitHub-Hinweis, Handy kompakt (heute-seite)
- Fehlerzähler für „Oft falsch“ (fehlerzaehler)
- gebündeltes Speichern und GitHub nur bei Änderungen (speichern)
- Schmal- und Dunkelansicht (schmalansicht, dunkelansicht)
- Grundprüfungen: aufgabenmotor, wahlmotor, pruefen-knoepfe, hilfen, sprachausgabe, sicherheit, knopf-handler

## Gesamtprüfung 16.11.2026

**Gesamtprüfung 16.11. (vollständig, ohne Abkürzungen):** alle Karten, Beispielsätze, 30 Texte, 1244 Satzpaare, Satzbau, Rektion, Aspekt-Sätze und Infotexte gelesen; alle Formen der Konjugations-, Deklinations- und Pronomentabellen maschinell gegen ein Morphologie-Lexikon (pymorphy3) abgeglichen – fehlerfrei, falsch waren nur sieben Konjugationshinweise. Korrigiert in #183–#187: zufallsabhängige Vorlese-Prüfung (Paarkarten werden „мыть, вымыть“ gesprochen); Wortgruppen: jedes Substantiv der Deklinationstabellen braucht einen Eintrag in WG_DE_NOUNS **und** WG_NOUN_CLASS (sonst „das Freund“), deutsche Adjektivstämme ohne End-e (erst-, müd-), schwache Maskulina (WG_DE_SCHWACH), keine Ordnungszahlen bei Zahl + Adj + Subst, Körperteile dort nur mit zwei, Familie als eigene Klasse F (gesamtpruefung-12); Hinweistexte der Grammatik, Taste + nicht im Antwortfeld (gesamtpruefung-13); Texte: Stockwerke auf der deutschen Seite umgerechnet (russ. второй этаж = dt. erster Stock), Gedankenstrich „—“, Gewohnheit mit ходить (gesamtpruefung-14); Wortschatz: Stufen, Übersetzungen, sechs Wörter verschoben, Beispielsätze (gesamtpruefung-15). Regel: ein neuer Beispielsatz muss das Wort in der Grundform und die Kartenübersetzung enthalten und darf nicht schwerer sein als das Wort; wird ein Wort leichter eingestuft, braucht es oft einen leichteren Satz. Sammelsätze mit zwei Wörtern: 118 Wörter haben seit #189/#190 eigene Sätze (Prüfung `saetze-runden`). Substantivkategorien (16.11. abends): sechs Synonympaare zu einer Karte zusammengelegt (платформа / перрон, миг / мгновение, фотография / фото, двигатель / мотор, зарядное устройство / зарядка, экскурсовод / гид), 17 Wörter in passendere Kategorien verschoben und hinten angehängt (аспирантка, школьник, школьница → Bildung; хозяин → Soziales & Beziehungen; дипломат → Politik; остановка → Verkehr; хостел → Reisen; посёлок → Geographie; номер → Allgemeine Begriffe; фотоаппарат, сим-карта, вай-фай → Technik; анкета, договор → Büro; просо → Landwirtschaft; магазин → Ökonomie; полтора → Zahlen), дождик heißt „leichter Regen“; danach Reihenfolge Mensch (Soziales & Beziehungen vor Familie) und Gesellschaft & Geschichte (Krieg vor Politik) nach dem A1/A2-Anteil. Bewusst nicht zusammengelegt: Wörter mit anderer Bedeutung oder Stilebene (завод/фабрика, мама/мать …) und männliche/weibliche Formen; offen gelassen: контракт/договор, слой/пласт, хранение/складирование. Die Kategorietests finden verschobene Wörter in der neuen Kategorie und zusammengelegte auf ihrer Paarkarte. Substantivkategorien auf 70 (17.11.): alle 38 Substantivkategorien haben 70 Wörter – 197 neue Substantive hinten angehängt, jedes mit Stufe und eigenem Beispielsatz (Prüfung `substantive-70`, die Kategorietests zählen 70); Geschlecht ergänzt (-ь-Wörter щебень, голубь, лебедь, тополь, пластырь m; мазь, сирень, смерть, кисть f; nur Plural обои, похороны, наличные, сбережения; валенки, усы ausgenommen; кенгуру wie пони); берет (Baskenmütze) durch косынка ersetzt, weil „берет“ ohne ё die Form „берёт“ in A1-Texten auf C1 hob; Satzformen комедия, каша, зоопарк nach A2 verschoben; Reihenfolge Alltag und Mensch nach dem neuen A1/A2-Anteil. Offen: FIPI-Stufen деревня, гражданство, спецодежда, внимание, фамилия, имя, государство, пол später. Länder (23.11.): Израиль entfernt, Азербайджан (Aserbaidschan, B1, Satz „Азербайджан находится у Каспийского моря.“) hinten angehängt; Prüfung `land-aserbaidschan`.
