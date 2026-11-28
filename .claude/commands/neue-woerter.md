---
description: Neue Wörter für eine Kategorie vorschlagen und nach Bestätigung mit werkzeuge/neue-woerter.js eintragen
argument-hint: <Kategorie> [Anzahl, Standard 5]
---
Neue Wörter für **$ARGUMENTS**.

1. Vorschlag: höchstens 5 Wörter, außer es wird ausdrücklich mehr verlangt. Reihenfolge A1 (FIPI „Уровень 1“) → A2 (Lexikalisches Minimum) → schwerere; zuerst offene Issues mit Label `vorgemerkt` und Bereich `wortschatz` prüfen, ob dort passende Wörter vorgemerkt sind. Je Wort: russisch, knappe Übersetzung(en), Stufe, Beispielsatz RU und DE mit Lücke `___` (Satz enthält das Wort in der Grundform und die Kartenübersetzung, nicht schwerer als das Wort). Regeln in CLAUDE.md (*Inhalt*), Sperrliste beachten.
2. Auf Bestätigung warten. Nur das Bestätigte eintragen.
3. Eigener Zweig, dann eine Eingabedatei schreiben (nicht ins Repository) und erst `node werkzeuge/neue-woerter.js datei.txt` (Probe), dann mit `--schreiben`. Format siehe Kopf von `werkzeuge/neue-woerter.js`. Aspektpaar-Karten „A / B“ von Hand.
4. `bash pruefungen/alle.sh --schnell`, `node pruefungen/zahlen.js --schreiben`, Eintrag in `changelog/`, Pull Request.
