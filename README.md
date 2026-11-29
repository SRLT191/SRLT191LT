# Russisch Sprachtool

Ein Russisch-Trainer in einer einzigen Datei – keine Installation, kein Server; wahlweise als App installierbar. Die Datei `index.html` liegt nicht im Repository, sondern wird aus `quelle/` gebaut: online über die Seite, lokal mit `node bauen.js`. Wer sie als Datei haben will, öffnet die Seite und speichert sie im Browser (*Seite speichern unter*).

**Online:** https://srlt191.github.io/SRLT191LT/

**Als App installieren:** die Online-Seite in Vivaldi (oder Chrome/Edge) öffnen, dann im Menü *App installieren* bzw. auf dem Handy *Zum Startbildschirm hinzufügen*. Die App startet im eigenen Fenster, holt bei Internet immer die neueste Fassung und läuft auch ohne Internet (`manifest.webmanifest`, `sw.js`, Symbole in `icons/`). Der Lernstand ist derselbe wie in der Online-Seite im selben Browser; vor dem ersten Installieren trotzdem mit GitHub abgleichen oder eine Sicherung machen.

- **Startseite „Heute“:** Weiterlernen (mit Vorschau, was kommt), fällige Wiederholungen nach Stufe mit „Älteste zuerst“ und Vorschau der nächsten Tage als Balken, heute geübt mit neu gelernten und aufgestiegenen Wörtern und Tagesziel, Woche mit Summe, Schnitt je Übungstag und Quote, Stand je Sprachstufe (Balken nach Wiederholungsstufe 1–5 in eigener Farbe, Tooltips mit Anzahl und Mindestabstand je Stufe, Summe aller Vokabeln, heute aufstiegsbereit, frühester Termin für „sicher“, Verlauf der sicheren Wörter; am Handy Zahlen per Antippen), „Stand Grammatik“ mit denselben Angaben je Bereich, „Oft falsch“ zum gezielten Üben mit Schalter ab 2×, 3×, 5× oder 10× falsch (Fehlerzähler: +1 bei falsch, −1 bei richtig), Hinweis wenn nicht auf GitHub gespeichert
- **Vokabeln:** 3999 Karten (4170 Wörter) in 85 Kategorien (Seitenleiste: Oberkategorie mit Klick aufklappen, mit Doppelklick alles üben; Unterkategorie mit einem Klick üben), RU → DE und DE → RU, Freitext, Auswahl und Aufdecken; Umschrift wahlweise nach der Aussprache oder Buchstabe für Buchstabe; Vorlesen mit wählbarer russischer und deutscher Stimme
- **Grammatik:** 17 Werkzeuge (Verben, Substantive, Adjektive, Pronomen, Präpositionen, Sätze)
- **Hörverstehen:** Hörtrainer, Hörquiz, Satzdiktat, Zahlen hören, Laute unterscheiden
- **Textverständnis:** 60 Texte von A1 bis B2 in drei Übungsarten – Lesen (RU → DE), Übersetzen (DE → RU) und Hören –, je Art eigene Texte; Satz für Satz übersetzen und mit der Musterübersetzung vergleichen, Wörter antippen, Lesestand je Text
- **Sprachniveau:** jedes Wort und jeder Satz mit Stufe (A1–C1), Stufenplan, Einstufungstest, Stufe abschließen; Übersicht „Fortschritt nach Stufen“ mit Ziel, Wörtern und Grammatik je Stufe in den Farben der Wiederholungsstufen, was bis zum Ziel fehlt, Stufenplan per Klick auf eine Stufe
- **Kyrillisches Alphabet:** alle 33 Buchstaben nach Lauten oder alphabetisch, Lautwert, falsche Freunde (В Е Н Р С У Х), Beispielwort zum Anhören, Umschrift nach dem gewählten Schalter

## Aufbau

`index.html` wird aus den Teilen in `quelle/` gebaut und nicht im Repository gespeichert (`.gitignore`):

```bash
node bauen.js               # quelle/ → index.html (zum Ansehen im Browser)
node bauen.js --seite _site # die veröffentlichte Seite in einen Ordner (wie der Workflow)
```

Die Prüfungen bauen selbst, vorher muss nichts gebaut werden.

- `quelle/00-kopf.html` – Kopf mit Content-Security-Policy und eingebetteten Schriften
- `quelle/01-stil.css` – Stile
- `quelle/02-koerper.html` – Oberfläche
- `quelle/js/NN-daten-*.js` – Lerninhalte (Wortschatz, Beispielsätze, Stufen, Texte, Konjugation, Deklination, Satzbau, Rektion, Pronomen, Bewegungsverben)
- `quelle/js/NN-*.js` – Programmcode nach Bereich; alle JS-Teile bilden in der Reihenfolge ihrer Nummer ein einziges Skript
- `quelle/99-ende.html` – Abschluss

Die Seite bleibt eine einzige Datei ohne Nachladen. Veröffentlicht wird sie vom Workflow `.github/workflows/seite.yml`: Sind die Prüfungen auf `main` grün, baut er mit `node bauen.js --seite _site` und lädt nur `index.html`, `manifest.webmanifest`, `sw.js` und `icons/` auf GitHub Pages.

## Lernstand

Der Lernstand liegt **nur im Browser** (localStorage) – nicht in diesem Repository. Neben dem Übungsstand (offen/erledigt) führt die App je Wort und Aufgabe eine **Wiederholungsstufe 0–5**, die nur mit wachsendem Abstand steigt (sofort, dann nach 1, 3, 7 und 14 Tagen), dazu „zuletzt geübt“. Unter *Einstellungen → Speichern → Sicherung* lässt er sich als Datei sichern und wieder einlesen; beim Einlesen wird zusammengeführt, nichts geht verloren. Sicherungsdateien gehören nicht ins Repository (siehe `.gitignore`). Wahlweise speichert *Einstellungen → Speichern → GitHub-Speicher* den Lernstand in einem **eigenen privaten Repo** (Datei `lernstand.json`, Zugang über einen fein eingeschränkten Token nur für dieses Repo); der Token bleibt im Browser des Geräts.

## Prüfungen

`pruefungen/` enthält Browser-Prüfungen (Playwright), die die App in einem echten Chromium durchklicken. Sie laufen bei jedem Pull Request und jedem Push auf `main` automatisch (GitHub Actions), vier gleichzeitig und mit festem Startwert für den Zufall, damit jeder Lauf dieselben Wörter und Aufgaben zieht. Zusätzlich läuft sonntags nachts eine Zufallsprüfung mit neuem Startwert; findet sie etwas, öffnet sie ein Issue mit dem Startwert. Lokal:

```bash
bash pruefungen/setup.sh # npm install + Chromium (nimmt ein vorhandenes, wenn kein Download geht)
cd pruefungen
npm test                 # fester Startwert 1
bash alle.sh --schnell   # Grundprüfungen + geänderte Prüfungen + Prüfungen zu den geänderten Stellen in quelle/
node zuordnung.js        # zeigt, welche Prüfungen zu den Änderungen gehören
bash alle.sh --nur zahlen,sperrliste
node zahlen.js --schreiben  # Zahlen in README und Wartungsplan aus der App eintragen
SEED=48213 npm test      # einen gemeldeten Startwert nachstellen
SEED=zufall npm test     # neuen Startwert ziehen
```

## Arbeitsweise

Siehe `WARTUNGSPLAN.md` (Prüfbefehle, wann welcher Befehl; Einzelheiten je Bereich in `wartung/`), `CLAUDE.md` (feste Regeln) und das Änderungsprotokoll (`node werkzeuge/changelog.js`: Einträge je Zweig in `changelog/`, Archiv bis 28.11.2026 in `CHANGELOG.md`). Vormerkungen sind Issues mit Label `vorgemerkt`. Änderungen kommen über einen eigenen Zweig und einen Pull Request; eingebaut wird erst nach Bestätigung.

Helfer in `werkzeuge/`:

```bash
node werkzeuge/neue-woerter.js eintrag.txt              # Probe: zeigt, was eingetragen würde
node werkzeuge/neue-woerter.js eintrag.txt --schreiben  # Wortschatz + Beispielsatz + Stufe, dann bauen
node werkzeuge/changelog.js --neu "Titel"               # Protokolleintrag für diesen Zweig anlegen
node werkzeuge/changelog.js --letzte 5                  # letzte Einträge lesen
```

In Claude-Sitzungen mit dem Repository gibt es die Prüfbefehle auch als Slash-Befehle (`.claude/commands/`), und die Prüfungen werden beim Start von selbst eingerichtet.

## Quellen

Sprachniveaus als Richtwert: A1 nach den FIPI-Anforderungen „Уровень 1“ (2023), A2 nach dem „Лексический минимум по русскому языку как иностранному. Базовый уровень“ (Н.П. Андрюшина, Т.В. Козлова, Златоуст 2019), sonst nach Worthäufigkeit (OpenSubtitles-Liste, hermitdave/FrequencyWords) mit Wortformen aus OpenRussian.org (CC BY-SA 4.0).

Schriften: Noto Sans und Literata (SIL Open Font License 1.1), Symbole: Tabler Icons (MIT), alle eingebettet in `index.html`.
