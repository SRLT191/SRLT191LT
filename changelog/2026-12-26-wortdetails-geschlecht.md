## 26.12.2026 – Wortdetails: Geschlecht der Substantive

- In den Wortdetails steht bei Substantiven unter der Übersetzung das Geschlecht (männlich, weiblich, sächlich, nur Plural), ermittelt mit genderOf() wie im Werkzeug „Geschlecht“. Paar-Karten (человек / люди) nach dem ersten Wort; bei Mehrwort-Ausdrücken zählt das Hauptwort = erstes Wort, das kein Adjektiv ist (время года → sächlich, порыв ветра → männlich). Unsichere Wörter (zwei Geschlechter, Mehrzahlformen, Abkürzungen) und andere Wortarten zeigen keine Zeile – 2665 von 2726 Substantiven haben eine Angabe.
- Stil direkt im Code, nicht in 01-stil.css (belegt durch #319).
- Neue Prüfung wortdetails-geschlecht.
- Eigener Fehler, vor dem Commit behoben: erste Fassung nahm bei Mehrwort-Ausdrücken die Endung des ganzen Ausdrucks (время года wäre „weiblich“ gewesen).
- Prüfung: alle.sh. PR #320
