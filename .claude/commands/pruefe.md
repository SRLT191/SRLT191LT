---
description: Einen einzelnen Prüfbefehl aus dem Wartungsplan ausführen, z. B. /pruefe Überprüfe alle Transliterationen
argument-hint: <Befehl, z. B. Überprüfe die Schmalansicht>
---
Führe den Prüfbefehl **$ARGUMENTS** aus.

1. Suche den Befehl in der Tabelle „Befehle nach Bereich“ in `WARTUNGSPLAN.md` und lies nur die genannte Bereichsdatei in `wartung/`. Passt der Wortlaut nicht genau, nimm den Befehl mit der nächsten Bedeutung und sag, welchen du genommen hast. Ist es ein Sammelbefehl, arbeite alle Befehle seiner Tabelle ab.
2. Arbeite die Zeile vollständig ab: Maßstab ist der Abschnitt „Aufbau, gegen den geprüft wird“ bzw. „Grundgerüst“ der Bereichsdatei und die Spalte „Was geprüft wird“; nutze die dort genannten Prüfungen (`bash pruefungen/alle.sh --nur a,b`).
3. Melde die Funde mit je einem Korrekturvorschlag. Eingebaut wird erst nach Bestätigung, dann im eigenen Zweig mit Pull Request (CLAUDE.md).
