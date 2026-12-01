# Russisch Sprachtool – Arbeitsregeln für Claude

Der Besitzer schreibt Deutsch, knapp und oft mit Tippfehlern; antworte auf Deutsch. Die App ist eine einzige Datei `index.html`, gebaut aus den Teilen in `quelle/`: **bearbeitet wird nur `quelle/`**. `index.html` liegt nicht im Repository (`.gitignore`, Prüfung `gebaut`): online baut sie der Workflow `seite.yml` nach grünen Prüfungen auf `main` (`node bauen.js --seite _site`, veröffentlicht nur `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`; Prüfung `seite`), lokal entsteht sie mit `node bauen.js`, und die Prüfungen bauen sie selbst. Daten liegen in `quelle/js/NN-daten-*.js` (Wortschatz, Beispielsätze, Stufen, Texte, Tabellen …), Code in den übrigen `quelle/js/NN-*.js` (große reine Daten-Deklarationen bettet `bauen.js` als `JSON.parse('…')` ein – lädt schneller; in `index.html` stehen sie daher nicht im Quelltext-Wortlaut, Prüfung `leistung`); alle JS-Teile bilden zusammen ein Skript in der Reihenfolge ihrer Nummer, Stile in `quelle/01-stil.css`, Oberfläche in `quelle/02-koerper.html`. Prüfbefehle („Überprüfe …“, „Prüfe …“, „Mach eine Gesamtprüfung“): Übersicht in `WARTUNGSPLAN.md`, Einzelheiten je Bereich in `wartung/NN-bereich.md` – für einen Befehl nur die Datei seines Bereichs lesen; als Slash-Befehle `/pruefe <Befehl>`, `/pruefe-<bereich>`, `/gesamtpruefung`, `/neue-woerter` (`.claude/commands/`). Verlauf: `node werkzeuge/changelog.js` (Einträge in `changelog/`, Archiv bis 28.11. in `CHANGELOG.md`). Vormerkungen: GitHub-Issues mit Label `vorgemerkt`.

## Ablauf jeder Änderung

1. Sitzung vorbereiten: `pruefungen/setup.sh` startet beim Sitzungsbeginn von selbst im Hintergrund (Start-Hook in `.claude/settings.json`, Protokoll `/tmp/sprachtool-setup.log`). Fehlt Playwright oder Chromium (z. B. nach einem Container-Reset), `bash pruefungen/setup.sh` von Hand.
2. Eigener Zweig von `main` mit sprechendem Namen (z. B. `adverbien-plus3`). Nie direkt nach `main` pushen, kein Force-Push, nie selbst mergen – das macht nur der Besitzer.
3. Vorschläge (Wörter, Übersetzungen, Sätze, Texte, Umbauten) erst im Chat bestätigen lassen, dann einbauen. Nur das Bestätigte eintragen, nichts dazuerfinden. Neue Wörter mit `node werkzeuge/neue-woerter.js datei.txt` (erst Probe, dann `--schreiben`; trägt Wortschatz, Beispielsatz und Stufe ein und baut).
4. Vor einem Umbau eine Sicherungskopie der gebauten Fassung (`node bauen.js`, dann `cp index.html index.backup-….html`; steht in `.gitignore`).
5. Gebaut wird von selbst: `alle.sh` baut vor den Prüfungen, und jede einzeln gestartete Prüfung baut über `zufall.js`, wenn `index.html` fehlt oder älter als `quelle/` ist. `node bauen.js` nur zum Ansehen im Browser oder für eine Sicherungskopie. `index.html` nie committen. Ein neuer JS-Teil beginnt an einer Deklarationsgrenze, bekommt die passende Nummer und die folgenden rücken nach.
6. Prüfen: während der Arbeit `bash pruefungen/alle.sh --schnell` (Grundprüfungen, geänderte Prüfungen und die zu den geänderten Stellen in `quelle/` gehörenden – `node pruefungen/zuordnung.js` zeigt sie), vor dem Pull Request einmal ganz `bash pruefungen/alle.sh`. `node --check` allein reicht nie. Nach einem Umbau Funktionsliste und Knopf-Handler mit der Sicherungskopie vergleichen (Prüfung `knopf-handler`). Die Prüfungen öffnen die App mit `page.goto('file://…/index.html')`, `zufall.js` lädt sie aber über einen lokalen Webserver (`http://127.0.0.1`, Service Worker gesperrt außer mit `serviceWorkers: 'allow'`; Prüfung `webserver`) – bei `file://` gingen in Chromium unter Last Speicher-Schreibvorgänge vor einem Neuladen verloren. `FILE_URL=1` schaltet zum Vergleichen zurück.
7. Zahlen in README und Wartungsplan: `node pruefungen/zahlen.js --schreiben` (die Prüfung `zahlen` meldet veraltete Zahlen).
8. Eine neue Funktion bekommt eine eigene Prüfung in `pruefungen/`; ein neues Werkzeug wird sofort in alle Prüfskripte eingetragen. Ein neuer Teil in `quelle/js/` oder eine Prüfung, deren Name nicht zum Bereich passt, kommt in BEREICHE in `pruefungen/zuordnung.js`. Prüfungen, die nur eine einzelne Runde absichern (Wortschatz +5, Satzrunde, Gesamtprüfung n), kommen in `pruefungen/runden/wortschatz|saetze|gesamtpruefung/` (laufen gesammelt als `runden-*`).
9. Eintrag als eigene Datei: `node werkzeuge/changelog.js --neu "Titel"` legt `changelog/JJJJ-MM-TT-zweig.md` an (Datum, was, Prüfung, PR; Prüfung `changelog`) – nicht mehr in `CHANGELOG.md` schreiben. Dann Pull Request; erledigt er ein Issue, „Closes #n“ in die Beschreibung (siehe *Vormerkungen und Issues*). Selbst verursachte Fehler im Bericht nennen, auch wenn sie schon behoben sind.

## Mehrere Chats gleichzeitig

Es können mehrere Chats parallel arbeiten. Jeder Chat hat eine von zwei Rollen; der Besitzer nennt sie zu Beginn („Du bist Main“, „Du bist Helper Wortschatz“). Ohne Angabe nachfragen.

- **Main** (höchstens einer gleichzeitig) kümmert sich um die ganze App: Prüfbefehle und Gesamtprüfungen samt Behebung der Funde, Umbauten über mehrere Bereiche (Aufbau, Code, Oberfläche, Prüfskripte, Workflows), Arbeitsregeln (CLAUDE.md, Wartungsplan, `.claude/`). Neue Inhalte (Wörter, Sätze, Texte, Grammatikstoff) überlässt Main den Helpern, außer der Besitzer sagt es anders. Main darf jede Datei ändern, aber keine, die ein offener PR eines Helpers belegt: dann den Fund dem Besitzer melden (oder als Issue vormerken, wenn er das will) und nach dessen Merge beheben.
- **Helper** kümmert sich nur um einen festgelegten Bereich (z. B. Wortschatz, Grammatikwerkzeuge, Hören, Textverständnis) und ändert nur dessen Dateien (Schritt 3). Findet ein Helper etwas außerhalb seines Bereichs, meldet er es, statt es selbst zu ändern; Sache von Main ist es, wenn es die ganze App betrifft.

Damit sie sich nicht in die Quere kommen:

1. **Vor dem Start nachsehen:** offene PRs und ihre Dateien abfragen – `gh api "repos/srlt191/srlt191lt/pulls?state=open" --jq '.[] | "#\(.number) \(if .draft then "Entwurf" else "bereit" end) \(.head.ref): \(.title)"'`, die Dateien eines PRs mit `gh api repos/srlt191/srlt191lt/pulls/<n>/files --jq '.[].filename'`. Ändert ein offener PR schon Dateien, die die eigene Aufgabe braucht, nicht loslegen, sondern dem Besitzer melden, welcher PR welche Dateien belegt.
2. **Gleich zu Beginn reservieren:** Zweig anlegen, einen leeren Commit (`git commit --allow-empty -m "Reservierung: <Bereich>"`) pushen und sofort einen Entwurfs-PR öffnen (`gh api repos/srlt191/srlt191lt/pulls -f title='…' -f head='<zweig>' -f base=main -f body='…' -F draft=true`). In die Beschreibung: Rolle (Main oder Helper + Bereich), Aufgabe und die Dateien in `quelle/`, die voraussichtlich geändert werden. Kommen später weitere Dateien dazu, Beschreibung ergänzen.
3. **Bereich einhalten:** Helper ändern nur Dateien des eigenen Bereichs, Main nur Dateien, die kein offener PR belegt. Braucht die Aufgabe eine Datei eines anderen Bereichs (z. B. neues Verb mit Sonderkonjugation → `14-daten-konjugation.js`), vorher nachsehen (Schritt 1) und das im PR vermerken. Gemeinsame Dateien (`02-koerper.html`, `01-stil.css`, `12-daten-texte.js`, README/Wartungsplan-Zahlen) so knapp wie möglich ändern.
4. **Freigeben:** Wenn alles fertig und geprüft ist, Zweig auf den neuesten Stand von `main` bringen (Schritt 5), `bash pruefungen/alle.sh` erneut laufen lassen, dann den Entwurf auf bereit stellen (`gh api -X POST repos/srlt191/srlt191lt/pulls/<n>/ccr/ready_for_review`). Den Changelog-Eintrag (`changelog/`) hat jeder Zweig für sich, er verursacht keine Konflikte.
5. **Nach einem Merge:** Meldet der eigene PR Konflikte oder ist `main` weitergezogen, `main` in den eigenen Zweig holen (`git fetch --depth=50 origin main` und `git merge origin/main`, dann normal pushen – kein Rebase, weil das einen Force-Push bräuchte), Konflikte lösen, alle Prüfungen erneut laufen lassen und dem Besitzer kurz melden.
6. Der Besitzer mergt nacheinander; ein Chat mergt nie und ändert nie fremde Zweige.

## Vormerkungen und Issues

Gilt für alle Chats.

1. **Vormerken heißt Issue anlegen:** Sagt der Besitzer, ein Vorschlag soll vorgemerkt werden (z. B. „vormerken“, „merk dir das für später“), sofort ein Issue anlegen – nicht nur im Chat, Changelog oder Plan notieren. Vorlage „Vormerkung“ (`.github/ISSUE_TEMPLATE/vormerkung.md`: Was, Anlass mit Datum, offene Fragen), Label `vorgemerkt` plus Bereichslabel (`wortschatz`, `grammatik`, `textverstaendnis`, `speicher` …): `gh api repos/srlt191/srlt191lt/issues -f title='…' -f body='…' -f 'labels[]=vorgemerkt' -f 'labels[]=<bereich>'`. Danach dem Besitzer die Nummer nennen. Vorgemerktes wird erst nach ausdrücklichem Auftrag gebaut.
2. **Vorher nachsehen:** Gibt es schon ein offenes Issue zum selben Thema (`gh api "repos/srlt191/srlt191lt/issues?state=open&labels=vorgemerkt" --jq '.[] | "#\(.number) \(.title)"'`), dieses ergänzen (Kommentar) statt ein zweites anzulegen.
3. **Erledigt ein PR ein Issue ganz:** „Closes #n“ in die PR-Beschreibung (eine Zeile je Issue) – GitHub schließt es dann beim Merge von selbst; „Erledigt #n“ schließt nicht. Kann ein Chat das Issue nicht so schließen (z. B. weil der PR es nur teilweise erledigt), im PR vermerken: „Teilweise erledigt: #n – offen bleibt …“, und dasselbe als Kommentar ins Issue schreiben.

## Inhalt

- Pro Runde höchstens 5 neue Wörter, außer es wird ausdrücklich mehr verlangt.
- Reihenfolge der Vorschläge: zuerst A1 (FIPI „Уровень 1“, `Op_trebovaniya.pdf` im Claude-Projekt), dann A2 (Lexikalisches Minimum „Базовый уровень“), dann schwerere. Kategorie Kommunismus: ohne passende A1/A2-Wörter Wörter aus bekannten marxistischen Klassikern.
- Neue Wörter immer ans Ende ihrer Kategorie, auch mit niedrigerer Stufe; nach Stufe sortiert wird später gesammelt.
- Übersetzungen knapp halten: zu viele Übersetzungen erschweren das Lernen. Ist die naheliegende Übersetzung schon belegt, nicht ausweichen – sie bleibt die erste, notfalls mit unterscheidender Zusatzbedeutung; gleiche Übersetzung bei verschiedenen Wörtern ist in Ordnung.
- Wörter mit verschiedener Bedeutung nicht zusammenlegen. Echte Synonyme, Aspektpaare (erst unvollendet, dann vollendet: брать / взять) und Einzahl/Mehrzahl (год / лет) dürfen eine Karte „A / B“ bilden (MERGED_CARDS übernimmt den Lernstand).
- Beispielsatz: enthält das Wort in der Grundform und die Kartenübersetzung, ist nicht schwerer als das Wort.
- Konjugieren und Substantiv-Deklination: nur neue Bildungsmuster und Sonderfälle ergänzen, keine weiteren Wörter mit gleichem Muster.
- Präpositionen-Drill und Rektion: nur Wörter, die im Wortschatz stehen.
- Texte im Textverständnis nur auf Zuruf, einzeln, mit bestätigtem Wortlaut; Stufenregel in `wartung/07-textverstaendnis.md`.
- Sperrliste: Israel kommt nicht in die App – kein Wort, kein Satz, kein Text, auch nicht in Vorschlägen (Prüfung `sperrliste`). Neue Einträge nur auf ausdrücklichen Wunsch.

## Abgelehnt (nicht wieder vorschlagen)

Betonungszeichen (auch in Tabellen), zweispaltige Konjugationstabelle, Zeitabstände im Übungsstand (einmal richtig = erledigt bis zum Zurücksetzen), Tagespaket auf der Startseite, Lückentext, Zweitbedeutungen bei Verben (считать, готовить, мешать …), Klammern im Beispielsatz ausblenden, Zahlen in eine Wortartgruppe, Geräteprotokoll/Zähldienst, PR-Vorschau (vorerst).

## Sicherheit und Daten

- Lernstand, Sicherungsdateien, `lernstand.json`, Token und persönliche Daten (Name, private E-Mail) nie ins Repository – auch nicht als Commit-Autor. Commits als `Claude <noreply@anthropic.com>`.
- Die App spricht nur mit `api.github.com` (GitHub-Speicher); die Content-Security-Policy (`quelle/00-kopf.html`) bleibt.
- localStorage-Schlüssel heißen weiter `vokabeltrainer-*`; ein neuer Schlüssel muss in BACKUP_KEYS und in die Prüfung `speicher-beschaedigt`, neue Felder an Lernstand-Einträgen in `mergeSrsEntry` und ins Speicherformat 2 (`SRS_PACK_FIELDS` bzw. `LIFE_PACK_FIELDS` mit `packSrsEntry`/`packLifeEntry`, sonst bleibt der Eintrag ein Objekt). Übungsstand, Grammatik und Gesamtstand nur über `loadState`/`storeState` bzw. `packState`/`unpackState` lesen und schreiben, nie mit `JSON.parse(localStorage…)`.

## Wartungsplan

`WARTUNGSPLAN.md` mit den Bereichsdateien in `wartung/` ist die einzige gültige Fassung; das Projektdokument im Claude-Projekt „Russisch“ verweist nur darauf und wird nicht mehr abgeglichen. Neue Vormerkungen als Issue (siehe *Vormerkungen und Issues*), nicht in den Plan.
