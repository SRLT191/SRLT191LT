# Wartungsplan Russisch Sprachtool

Stand: 2026-11-28. Jeder Befehl löst eine vollständige Prüfroutine aus: Der Befehl wird gegeben, Claude arbeitet ihn ab und meldet Funde mit Korrekturvorschlag. Einbau erst nach Bestätigung.

**Ort:** Repository `srlt191/SRLT191LT` (öffentlich; bis 30.10. `Russisch-Tool`), App in den Teilen unter `quelle/` im Zweig `main` (bearbeitet wird nur `quelle/`; `index.html` liegt nicht im Repository, Prüfung `gebaut`), Seite unter https://srlt191.github.io/SRLT191LT/ (GitHub Pages, Quelle „GitHub Actions“: der Workflow „Seite veröffentlichen“ baut nach grünen Prüfungen auf `main` und lädt nur die Seitendateien hoch, Prüfung `seite`). Prüfskripte im Repository unter `pruefungen/` (Sammellauf `alle.sh`, läuft bei jedem Pull Request und jedem Push auf `main` als GitHub Action „pruefen“ mit festem Startwert `SEED=1`, vier Prüfungen gleichzeitig; dazu sonntags 3:17 Uhr die Action „Wöchentliche Zufallsprüfung“ mit neuem Startwert, die bei einem Fund ein Issue mit Label `zufallsprüfung` öffnet oder ergänzt).

**Umfang heute:** 4020 Karten mit 4200 russischen Wörtern in 85 Kategorien (180 Karten mit zwei Wörtern – Synonyme, Einzahl/Mehrzahl und Aspektpaare „unvollendet / vollendet“ –, MERGED_CARDS; Zahlen werden von `pruefungen/zahlen.js` geprüft und mit `--schreiben` eingetragen), 19 Grammatikwerkzeuge in 6 Oberkategorien (Verben 5, Substantive 5, Adjektive 3, Pronomen 3, Präpositionen 1, Sätze 2) und 5 Hörwerkzeuge, 158 Konjugationstabellen für 483 Verben, 100 Substantiv- und 112 Adjektivtabellen, Kurzform und Steigerung für 59 Adjektive, Pronomen-Deklination für 19 Pronomen (inkl. кто, что, себя, весь, этот, тот), Rektion für 76 Verben (je ein Satz „Im Satz“), Geschlecht für 2505 Substantive aus dem Wortschatz, Satzbau mit 11 Satzarten und 238 Sätzen, Ansicht Textverständnis (Texte nach Stufe zum Übersetzen; 60 Texte, A1 je 34–36 Sätze, A2 je 39–41, B1 je 43–46, B2 je 50 (beide seit 23.11.) – am 15.11. und erneut am 22.11.2026 alle verlängert und überarbeitet, jeweils neue Kennungen – Lesen: A1 „Моя семья“, „Наша квартира“, „Мой день“, „Суббота в центре“, „В магазине“; A2 „Отпуск на море“, „День рождения бабушки“, „У врача“, „Дорога на работу“, „Новый город“; Übersetzen: A1 „В ресторане“, „На вокзале“, „На стройке“, „Зимой“, „В банке“; A2 „Новая работа“, „Поездка в Петербург“, „Как я учу русский язык“, „Новая квартира“, „Праздник на работе“; Hören: A1 „Моя неделя“, „На рынке“, „В поликлинике“, „Пётр Иванович“, „На почте“; A2 „Выходные за городом“, „Экскурсия по городу“, „На стадионе“, „Концерт“, „Потерянный ключ“; B1 – Lesen: „Работа мечты“, „Жизнь за городом“, „Старый фотоаппарат“, „Первое соревнование“, „Чистый двор“; Übersetzen: „Первый рабочий день“, „Опоздание на самолёт“, „Ремонт“, „Водительские права“, „Помолвка сестры“; Hören: „Погода на выходные“, „Аллергия“, „В горах“, „Фестиваль“, „В музее истории“; B2 – Lesen: „Своё дело“, „Наводнение“, „Открытие“, „Письма из чемодана“, „Ночь в ущелье“; Übersetzen: „Собеседование“, „Смартфон для бабушки“, „Соседи сверху“, „Урожай“, „На пароме“; Hören: „Звёздное небо“, „Премьера“, „Марафон“, „Перелом“, „Старая крепость“). Jedes Wort und jeder Übungssatz hat ein Sprachniveau (Karten: A1 857 · A2 878 · B1 494 · B2 805 · C1 986; Richtwert: A1 nach FIPI „Уровень 1“ 2023, A2 nach dem „Лексический минимум … Базовый уровень“ (Златоуст 2019), sonst nach Häufigkeit in OpenSubtitles mit Formen aus OpenRussian.org), jedes Grammatikwerkzeug eine Stufe.

## Sammelbefehle

| Befehl | Was er auslöst |
| --- | --- |
| Prüfe Lerndaten | Alle dreizehn Befehle der Tabelle *Lerndaten* nacheinander |
| Prüfe Code und Oberfläche | Alle zwanzig Befehle der Tabelle *Code und Oberfläche* nacheinander |
| Prüfe Bedienung und Lernführung | Alle zwölf Befehle der Tabelle *Bedienung und Lernführung* nacheinander |
| Prüfe die Benutzeroberfläche | Alle acht Befehle der Tabelle *Benutzeroberfläche* nacheinander |
| Prüfe die Grammatikwerkzeuge | Alle fünf Befehle der Tabelle *Grammatikwerkzeuge* nacheinander |
| Prüfe Speicher und Lernniveau | Alle elf Befehle der Tabelle *Speicher und Lernniveau* nacheinander |
| Prüfe GitHub und Seite | Alle sieben Befehle der Tabelle *GitHub und Seite* nacheinander |
| Prüfe das Textverständnis | Alle fünf Befehle der Tabelle *Textverständnis* nacheinander |
| Prüfe die Vollständigkeit | Der Befehl der Tabelle *Vollständigkeit* |
| Mach eine Gesamtprüfung | Alle neun Tabellen, also jeden Befehl dieses Plans (82 Befehle) |

Bei einem Sammelbefehl wird jeder Einzelbefehl vollständig abgearbeitet; gemeldet wird am Ende eine Liste der Funde, nach Befehl gruppiert, mit je einem Korrekturvorschlag. „Überprüfe alle Übersetzungen“ und „Überprüfe die Texte inhaltlich“ werden Wort für Wort bzw. Satz für Satz gelesen und dauern entsprechend lange.

## Befehle nach Bereich

Die Einzelheiten (Aufbau, gegen den geprüft wird, und was jeder Befehl prüft) stehen je Bereich in einer eigenen Datei in `wartung/` – für einen Befehl nur die Datei seines Bereichs lesen. In Claude-Sitzungen mit dem Repository gibt es dafür auch Slash-Befehle (`.claude/commands/`): `/pruefe <Befehl>`, je Bereich `/pruefe-<bereich>` und `/gesamtpruefung`.

| Bereich | Datei | Befehle |
| --- | --- | --- |
| Lerndaten | [`wartung/01-lerndaten.md`](wartung/01-lerndaten.md) | Überprüfe alle Übersetzungen · Überprüfe alle Transliterationen · Überprüfe alle Beispielsätze · Überprüfe die Grammatiktabellen · Überprüfe die Konjugationsklassen · Prüfe den Wortschatz auf Lücken · Prüfe die Kategoriezuordnung · Überprüfe die Satzgeneratoren · Überprüfe die Antwortvarianten · Überprüfe die deutschen Übungssätze · Überprüfe die Querbezüge der Daten · Prüfe neue Wörter für die Grammatikwerkzeuge · Sortiere die Kategorien nach Stufe |
| Code und Oberfläche | [`wartung/02-code-oberflaeche.md`](wartung/02-code-oberflaeche.md) | Überprüfe den Code auf Fehler · Überprüfe alle Funktionen · Überprüfe auf Sicherheitslücken · Überprüfe auf Spaghetticode · Überprüfe die Schmalansicht · Überprüfe die Dunkelansicht · Überprüfe Speicher und Lernstand · Überprüfe die Dateigröße · Vergleiche mit der letzten Sicherung · Überprüfe die Prüfskripte · Überprüfe die Geschwindigkeit · Überprüfe andere Browser · Überprüfe die Zählung des Lernstands · Überprüfe neue Felder im Lernstand · Überprüfe die Prüfskripte auf Zufall · Überprüfe beschädigte und alte Speicherwerte · Überprüfe eine präparierte Sicherung · Klicke alles durch · Überprüfe den einheitlichen Aufbau · Überprüfe die erzeugten Aufgaben |
| Bedienung und Lernführung | [`wartung/03-bedienung-lernfuehrung.md`](wartung/03-bedienung-lernfuehrung.md) | Überprüfe die Lernlogik · Überprüfe die Auswahllisten · Überprüfe die Tastenkürzel · Überprüfe die Hinweise und Hilfen · Überprüfe die Infotexte · Überprüfe die Sprachausgabe · Überprüfe die Prüfen-Knöpfe · Überprüfe die Startseite · Überprüfe das Design · Überprüfe die Einstellungen · Überprüfe die Barrierefreiheit · Überprüfe die Handybedienung |
| Benutzeroberfläche | [`wartung/04-benutzeroberflaeche.md`](wartung/04-benutzeroberflaeche.md) | Überprüfe die Dialoge · Überprüfe Texte und Begriffe · Überprüfe die Symbole · Überprüfe Leer- und Grenzzustände · Überprüfe Hinweise und Touch-Ersatz · Überprüfe Kontraste und Farben · Überprüfe Zoom und Schriftgröße · Überprüfe Bewegung und Layoutsprünge |
| Grammatikwerkzeuge | [`wartung/05-grammatikwerkzeuge.md`](wartung/05-grammatikwerkzeuge.md) | Überprüfe die Grammatikwerkzeuge auf Ungereimtheiten · Überprüfe die Grammatikwerkzeuge auf fehlende Funktionen · Überprüfe die Grammatikwerkzeuge auf Redundanzen · Überprüfe die Oberkategorien · Prüfe den Lernstoff gegen die Niveaustufen |
| Speicher und Lernniveau | [`wartung/06-speicher-lernniveau.md`](wartung/06-speicher-lernniveau.md) | Überprüfe den Übungsstand · Überprüfe den Gesamtstand · Überprüfe Sicherung und Zusammenführen · Überprüfe den GitHub-Speicher · Überprüfe die Speicherschlüssel · Überprüfe die Speicherfestigkeit · Überprüfe die Wortstufen · Überprüfe die Satzstufen · Überprüfe die Stufenfilter · Überprüfe Stufenplan und Abschluss · Überprüfe den Einstufungstest |
| Textverständnis | [`wartung/07-textverstaendnis.md`](wartung/07-textverstaendnis.md) | Überprüfe die Texte inhaltlich · Überprüfe die Stufe der Texte · Überprüfe den Wortschatz der Texte · Überprüfe die Ansicht Textverständnis · Überprüfe den Lesestand der Texte |
| Vollständigkeit | [`wartung/08-vollstaendigkeit.md`](wartung/08-vollstaendigkeit.md) | Prüfe die Vollständigkeit |
| GitHub und Seite | [`wartung/09-github-seite.md`](wartung/09-github-seite.md) | Überprüfe das Repository · Überprüfe die Schutzregeln · Überprüfe die automatischen Prüfungen · Überprüfe die Seite · Überprüfe Konto und Einstellungen · Überprüfe Adressen und Namen · Überprüfe die Zahlen in den Dokumenten |

## Wann welcher Befehl

- Nach neuen Wörtern oder Kategorien: Transliterationen + Beispielsätze + Kategoriezuordnung + neue Wörter für die Grammatikwerkzeuge.
- Nach neuen Formen oder Verben: Grammatiktabellen + Konjugationsklassen.
- Nach Änderungen an der Oberfläche: alle Funktionen + Design + Schmalansicht + Dunkelansicht + Handybedienung.
- Nach einem neuen oder umgebauten Werkzeug: Prüfe Bedienung und Lernführung (enthält die Infotexte) + Prüfe die Grammatikwerkzeuge.
- Bevor ein neues Grammatikwerkzeug geplant wird: Lernstoff gegen die Niveaustufen + Grammatikwerkzeuge auf fehlende Funktionen und auf Redundanzen — zeigt, was fehlt und ob der Stoff schon abgedeckt ist.
- Nach neuen Schaltern, Modi oder Aufgabentypen: Infotexte; nach einer neuen Einstellung: Einstellungen.
- Nach Umbauten im Code: Code auf Fehler, Vergleich mit der letzten Sicherung, danach alle Funktionen — oder gleich Prüfe Code und Oberfläche.
- Nach jedem Umbau: Vergleich mit der letzten Sicherung + Prüfskripte.
- Nach neuen oder geänderten Übungssätzen: Antwortvarianten + deutsche Übungssätze + Querbezüge + Satzstufen.
- Nach neuen Wörtern zusätzlich: Wortstufen; nach einer FIPI-Runde auch Stufenplan und Abschluss.
- Nach Änderungen am Speichern oder am GitHub-Speicher: GitHub-Speicher + Speicherfestigkeit + Sicherung und Zusammenführen.
- Nach Änderungen an der Startseite: Startseite + Design.
- Nach einem neuen oder umgebauten Dialog: Dialoge + Texte und Begriffe + Kontraste und Farben + Leer- und Grenzzustände.
- Nach neuen Symbolen: Symbole (Prüfung `symbole` läuft automatisch mit).
- Nach größeren Änderungen an Oberfläche oder Schrift: Prüfe die Benutzeroberfläche.
- Nach größeren Änderungen an Oberfläche, Schrift oder Sprachausgabe: andere Browser (entfällt, solange nur Vivaldi benutzt wird).
- Nach Änderungen an Lernlogik, Zurücksetzen oder Gesamtstand: Übungsstand + Gesamtstand + Sicherung und Zusammenführen.
- Nach einem neuen Speicherschlüssel oder einer neuen Einstellung: Speicherschlüssel + Sicherung und Zusammenführen.
- Nach Änderungen an Stufen, Filtern oder Hörwerkzeugen: Stufenfilter + Stufenplan und Abschluss + Einstufungstest.
- Nach einem neuen oder umgeschriebenen Text: Texte inhaltlich + Stufe der Texte + Wortschatz der Texte; bei umgeschriebenem Text auch Lesestand der Texte.
- Nach Änderungen an der Ansicht Textverständnis: Ansicht Textverständnis + Lesestand der Texte + Schmal- und Dunkelansicht.
- Nach einer größeren Wortschatzrunde: Prüfe Lerndaten (enthält das Neusortieren nach Stufe).
- Nach jedem Merge: Überprüfe die Seite (Kurzform: erreichbar, Stand von `main`).
- Nach Änderungen am Workflow oder an den Prüfskripten: Überprüfe die automatischen Prüfungen.
- Nach Änderungen an Schutzregeln oder Repository-Einstellungen: Überprüfe die Schutzregeln.
- Nach einer Umbenennung von Konto oder Repository: Überprüfe Adressen und Namen.
- Alle paar Monate: Überprüfe Konto und Einstellungen.
- Nach einem größeren Inhaltspaket (Wörter, Grammatik, Texte) und alle paar Monate: Prüfe die Vollständigkeit.
- Alle paar Monate oder vor dem Weitergeben: Mach eine Gesamtprüfung.

## Vorgemerkt

Vorgemerktes steht seit 28.11.2026 als GitHub-Issue mit Label `vorgemerkt` (dazu ein Bereichslabel); wird erst nach ausdrücklichem Auftrag umgesetzt. Soll ein Vorschlag auf Wunsch des Besitzers vorgemerkt werden, legt der Chat sofort ein Issue an; ein Pull Request, der ein Issue erledigt, schließt es mit „Closes #n“ in der Beschreibung beim Merge, sonst vermerkt er es im PR (Regeln in CLAUDE.md, *Vormerkungen und Issues*).

Übernommen am 28.11.: #232 Grammatik B1–C1 · #233 fällige Wörter wieder offen · #234 Substantivkategorien nach Stufe sortieren · #235 Wortschatz-Lücken A1/A2 · #236 neue Kategorien und Kurzformen · #237 Englisch · #238 Präpositionen-Drill вследствие/согласно/вопреки · #239 weitere Texte · #240 Textthemen · #241 kleineres Speicherformat. Liste: https://github.com/srlt191/SRLT191LT/issues?q=is%3Aopen+label%3Avorgemerkt

## Feste Regeln

Die festen Regeln stehen in `CLAUDE.md` (wird von Claude bei jeder Sitzung automatisch gelesen).
