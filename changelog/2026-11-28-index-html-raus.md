## 28.11.2026 – index.html nicht mehr im Repository (Schritt 2)

- `index.html` aus dem Repository genommen und in `.gitignore` (dazu `_site/`); online baut sie seit #244 der Workflow „Seite veröffentlichen“. PRs ändern nur noch `quelle/` – keine Konflikte mehr an der 3-MB-Datei, wenn mehrere PRs offen sind.
- Prüfungen bauen selbst: `alle.sh` baut vor dem Lauf, jede einzeln gestartete Prüfung über `zufall.js` (`bauenWennNoetig`: nur wenn `index.html` fehlt oder ein Teil in `quelle/` neuer ist). `bauen.js` schreibt über eine Hilfsdatei, damit gleichzeitig laufende Prüfungen nie eine halbe Datei lesen.
- `.gitattributes` entfernt (nichts mehr zum Zuklappen).
- `CLAUDE.md`, README, Wartungsplan (Ort, *Überprüfe das Repository*) angepasst: kein „danach node bauen.js“ mehr, Sicherungskopie aus der gebauten Fassung, Datei zum Mitnehmen über *Seite speichern unter*.
- Prüfung: gebaut (neu: index.html und _site/ nicht im Repository, in .gitignore), seite, ganzer Lauf. PR #246
