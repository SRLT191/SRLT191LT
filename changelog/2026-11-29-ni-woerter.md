## 29.11.2026 – ни-Wörter ergänzt

- 8 neue Karten, jeweils hinten in ihrer Kategorie, mit eigenem Beispielsatz und Stufe: Ort & Richtung нигде (nirgends, A2), никуда (nirgendwohin, A2), ниоткуда (von nirgendwoher, B2); Funktionswörter ничего (nichts, A2), никакой (kein, keinerlei, A1); Art & Weise никак (auf keine Weise, A2); Partikel ни (nicht einmal, weder … noch, A2); Grad & Menge нисколько / ничуть (kein bisschen, B2) als Synonym-Karte mit MERGED_CARDS und zwei Sätzen. „ни … ни“ nicht als eigene Karte (getrennte Teile passen in keine Lücke), sondern als zweite Übersetzung von ни.
- Adverbien: „Grad & Menge“ hat durch die B2-Karte einen kleineren A1/A2-Anteil und steht jetzt hinter „Einschätzung & Verbindung“ (leichteste Unterkategorie zuerst).
- `werkzeuge/neue-woerter.js` findet jetzt auch Kategorien mit einfachen Anführungszeichen im Schlüssel ('Ort & Richtung', 'Art & Weise' …) – vorher „Kategorie gibt es nicht“.
- Prüfungen angepasst: adverbien-wortart (Zahlen und Reihenfolge der Unterkategorien), zusammengelegte-karten (159 Karten), runden/wortschatz/adverbien-3 (mindestens statt genau 15 Wörter).
- Eigener Fehler, vor dem Commit behoben: Umschrift von нисколько zuerst von Hand als „nisskol'ko“ statt „niskol'ko“.
- Prüfung: alle.sh. PR #260
