## 28.11.2026 – Arbeitsablauf, zweite Runde

- Schnelllauf: `alle.sh --schnell` nimmt jetzt auch die Prüfungen, die zu den geänderten Stellen in `quelle/` gehören (`pruefungen/zuordnung.js`: Namen aus geänderten Deklarationen, ids aus `02-koerper.html`, feste Sätze für Stile und Daten, Bereichsliste BEREICHE). Vorher lief bei einer Änderung in `quelle/` nur der Grundsatz.
- 72 Prüfungen einzelner Runden (Wortschatz +5/+65, Satzrunden, Gesamtprüfung 1–16) liegen in `pruefungen/runden/` und laufen gesammelt als `runden-wortschatz`, `runden-saetze`, `runden-gesamtpruefung` (alle Einzelprüfungen bleiben erhalten; einzeln mit `NUR=name`; Prüfungen ohne Zeile „n von m bestanden“ zählen nach OK-/XX-Zeilen). Ganzer Lauf: 139 statt 208 Zeilen.
- `werkzeuge/neue-woerter.js`: bestätigte Wörter in einem Schritt in Wortschatz (Ende der Kategorie), Beispielsatz und Stufe eintragen, Umschrift nach dem Schema der App, Abbruch ohne Schreiben bei Dubletten, unbekannter Kategorie, Satz ohne Lücke, Sperrliste; danach `node bauen.js`.
- Wartungsplan aufgeteilt: Übersicht in `WARTUNGSPLAN.md` (14 statt 91 KB), Einzelheiten je Bereich in `wartung/01–09`; `zahlen.js` liest alle Plandateien (weiter 82 Befehle). Slash-Befehle `/pruefe`, `/pruefe-<bereich>`, `/gesamtpruefung`, `/neue-woerter` in `.claude/commands/`; Start-Hook richtet die Prüfungen beim Sitzungsbeginn im Hintergrund ein.
- Änderungsprotokoll je Zweig in `changelog/` (`werkzeuge/changelog.js`), `CHANGELOG.md` ist ab jetzt Archiv – keine Zusammenführ-Konflikte mehr durch den Eintrag oben.
- `.gitattributes`: `index.html` im PR-Diff auf GitHub zugeklappt. `.github/dependabot.yml`: monatliche PRs für Actions und Playwright.
- Vormerkungen als Issues #232–#241 (Label `vorgemerkt` + Bereich), Vorlage „Vormerkung“; Abschnitt im Wartungsplan verweist darauf.
- Prüfung: zuordnung (über `--schnell`), neue-woerter (neu), changelog (neu), runden-wortschatz, runden-saetze, runden-gesamtpruefung (neu, gesammelt), zahlen (angepasst).
