## 14.12.2026 – Prüfung rektion-praep-filter ohne Zufallsfehler

- Die wöchentliche Zufallsprüfung schlug mit Startwert 214952 fehl (Issue #298): „Mit reinem Fall kombinierbar“ erwartete in der Runde alle drei gewählten Fälle (Dat, к + Dat, на + Akk). Eine Runde hat aber nur 15 von 72 passenden Aufgaben, davon nur 6 mit к – sie fehlen je nach Startwert (etwa jede vierte Runde). Fehler der Prüfung, nicht der App: der Filter arbeitete richtig.
- Die Prüfung vergleicht jetzt die Fälle der Auswahl (`rektionPool`) und verlangt zusätzlich, dass jede Aufgabe der Runde aus der Auswahl stammt.
- Prüfung: `rektion-praep-filter` mit Startwert 214952 und 1–12 grün, `alle.sh` grün
- PR: #299
