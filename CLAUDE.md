# Russisch Sprachtool – Arbeitsregeln für Claude

Der Besitzer schreibt Deutsch, knapp und oft mit Tippfehlern; antworte auf Deutsch. Die App ist eine einzige Datei `index.html` (GitHub Pages aus `main`), gebaut aus den Teilen in `quelle/`: **bearbeitet wird nur `quelle/`, danach `node bauen.js`** – nie `index.html` direkt (Prüfung `gebaut`). Daten liegen in `quelle/js/NN-daten-*.js` (Wortschatz, Beispielsätze, Stufen, Texte, Tabellen …), Code in den übrigen `quelle/js/NN-*.js`; alle JS-Teile bilden zusammen ein Skript in der Reihenfolge ihrer Nummer, Stile in `quelle/01-stil.css`, Oberfläche in `quelle/02-koerper.html`. Prüfbefehle („Überprüfe …“, „Prüfe …“, „Mach eine Gesamtprüfung“) stehen in `WARTUNGSPLAN.md`, der Verlauf steht in `CHANGELOG.md`.

## Ablauf jeder Änderung

1. Sitzung vorbereiten: `bash pruefungen/setup.sh` (installiert die Prüfungen; nach einem Container-Reset einfach erneut).
2. Eigener Zweig von `main` mit sprechendem Namen (z. B. `adverbien-plus3`). Nie direkt nach `main` pushen, kein Force-Push, nie selbst mergen – das macht nur der Besitzer.
3. Vorschläge (Wörter, Übersetzungen, Sätze, Texte, Umbauten) erst im Chat bestätigen lassen, dann einbauen. Nur das Bestätigte eintragen, nichts dazuerfinden.
4. Vor einem Umbau eine Sicherungskopie (`*.backup*.html`, steht in `.gitignore`).
5. Nach jeder Änderung in `quelle/`: `node bauen.js` (vor dem Prüfen, sonst prüfen die Prüfungen den alten Stand). Ein neuer JS-Teil beginnt an einer Deklarationsgrenze, bekommt die passende Nummer und die folgenden rücken nach.
6. Prüfen: während der Arbeit `bash pruefungen/alle.sh --schnell` (nur die zur Änderung passenden Prüfungen), vor dem Pull Request einmal ganz `bash pruefungen/alle.sh`. `node --check` allein reicht nie. Nach einem Umbau Funktionsliste und Knopf-Handler mit der Sicherungskopie vergleichen (Prüfung `knopf-handler`).
7. Zahlen in README und Wartungsplan: `node pruefungen/zahlen.js --schreiben` (die Prüfung `zahlen` meldet veraltete Zahlen).
8. Eine neue Funktion bekommt eine eigene Prüfung in `pruefungen/`; ein neues Werkzeug wird sofort in alle Prüfskripte eingetragen.
9. Eintrag oben in `CHANGELOG.md` (Datum, was, Prüfung, PR), dann Pull Request. Selbst verursachte Fehler im Bericht nennen, auch wenn sie schon behoben sind.

## Inhalt

- Pro Runde höchstens 5 neue Wörter, außer es wird ausdrücklich mehr verlangt.
- Reihenfolge der Vorschläge: zuerst A1 (FIPI „Уровень 1“, `Op_trebovaniya.pdf` im Claude-Projekt), dann A2 (Lexikalisches Minimum „Базовый уровень“), dann schwerere. Kategorie Kommunismus: ohne passende A1/A2-Wörter Wörter aus bekannten marxistischen Klassikern.
- Neue Wörter immer ans Ende ihrer Kategorie, auch mit niedrigerer Stufe; nach Stufe sortiert wird später gesammelt.
- Übersetzungen knapp halten: zu viele Übersetzungen erschweren das Lernen. Ist die naheliegende Übersetzung schon belegt, nicht ausweichen – sie bleibt die erste, notfalls mit unterscheidender Zusatzbedeutung; gleiche Übersetzung bei verschiedenen Wörtern ist in Ordnung.
- Wörter mit verschiedener Bedeutung nicht zusammenlegen. Echte Synonyme, Aspektpaare (erst unvollendet, dann vollendet: брать / взять) und Einzahl/Mehrzahl (год / лет) dürfen eine Karte „A / B“ bilden (MERGED_CARDS übernimmt den Lernstand).
- Beispielsatz: enthält das Wort in der Grundform und die Kartenübersetzung, ist nicht schwerer als das Wort.
- Konjugieren und Substantiv-Deklination: nur neue Bildungsmuster und Sonderfälle ergänzen, keine weiteren Wörter mit gleichem Muster.
- Präpositionen-Drill und Rektion: nur Wörter, die im Wortschatz stehen.
- Texte im Textverständnis nur auf Zuruf, einzeln, mit bestätigtem Wortlaut; Stufenregel im Wartungsplan (*Textverständnis*).
- Sperrliste: Israel kommt nicht in die App – kein Wort, kein Satz, kein Text, auch nicht in Vorschlägen (Prüfung `sperrliste`). Neue Einträge nur auf ausdrücklichen Wunsch.

## Abgelehnt (nicht wieder vorschlagen)

Betonungszeichen (auch in Tabellen), zweispaltige Konjugationstabelle, Zeitabstände im Übungsstand (einmal richtig = erledigt bis zum Zurücksetzen), Knopf „Langsam“ im Hörquiz, Tagespaket auf der Startseite, Lückentext, Zweitbedeutungen bei Verben (считать, готовить, мешать …), Klammern im Beispielsatz ausblenden, Zahlen in eine Wortartgruppe, Geräteprotokoll/Zähldienst, PR-Vorschau (vorerst).

## Sicherheit und Daten

- Lernstand, Sicherungsdateien, `lernstand.json`, Token und persönliche Daten (Name, private E-Mail) nie ins Repository – auch nicht als Commit-Autor. Commits als `Claude <noreply@anthropic.com>`.
- Die App spricht nur mit `api.github.com` (GitHub-Speicher); die Content-Security-Policy in `index.html` bleibt.
- localStorage-Schlüssel heißen weiter `vokabeltrainer-*`; ein neuer Schlüssel muss in BACKUP_KEYS und in die Prüfung `speicher-beschaedigt`, neue Felder an Lernstand-Einträgen in `mergeSrsEntry`.

## Wartungsplan

`WARTUNGSPLAN.md` ist die einzige gültige Fassung; das Projektdokument im Claude-Projekt „Russisch“ verweist nur darauf und wird nicht mehr abgeglichen.
