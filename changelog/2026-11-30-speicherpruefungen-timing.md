## 30.11.2026 – Speicherprüfungen ohne Timing-Abhängigkeit

- `speicherformat` und `sicherung-zusammenfuehren` schlugen unter Last gelegentlich fehl (nachgestellt: speicherformat 8 von 24 Läufen bei 2 gleichzeitig, beide Prüfungen bei 4 gleichzeitig deutlich öfter). Ursache im Prüfablauf, nicht in der App: Testdaten wurden per `evaluate` in den localStorage geschrieben und die Seite sofort neu geladen – Chromium gibt solche Schreibvorgänge verzögert weiter, die neue Seite sah dann den alten Stand.
- Teststand jetzt per `addInitScript`: die geladene Seite schreibt ihn selbst vor dem App-Start (einmal je Tab, Sperre über `window.name`, nur auf der App-Seite – auf `about:blank` hätte die Sperre sonst schon gegriffen; eine Sperre in sessionStorage ging unter Last selbst verloren).
- `sicherung-zusammenfuehren`: wartet nach dem Einlesen auf das Neuladen der App statt fest 800 ms; sieht die Seite danach einen leeren localStorage (beobachtet unter starker Last bei file://, beim nächsten Laden ist alles wieder da), lädt sie einmal nach und meldet das als Hinweis.
- Ergebnis: bei 4 gleichzeitig 40 von 40 Läufen grün (vorher speicherformat 4 von 12 und sicherung 3 von 16 rot).
- Prüfung: alle.sh. PR #266
