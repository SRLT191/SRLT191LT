## 28.11.2026 – Seite per Workflow veröffentlichen (Schritt 1)

- Neuer Workflow `.github/workflows/seite.yml` „Seite veröffentlichen“: läuft, wenn die Prüfungen auf `main` grün sind (oder von Hand), baut mit `node bauen.js --seite _site` und veröffentlicht auf GitHub Pages. Actions auf Prüfsummen gepinnt; Schreibrechte nur im Veröffentlichen-Schritt.
- Online gehen nur noch `index.html`, `manifest.webmanifest`, `sw.js` und `icons/` – bisher lag über „Deploy from a branch“ das ganze Repository auf der Seite (Prüfungen, Wartungsplan, Quellen).
- `bauen.js --seite <ordner>` neu; `index.html` bleibt in diesem Schritt noch im Repository (fällt erst in Schritt 2 weg, wenn die Seite über den Workflow läuft).
- Voraussetzung: Settings → Pages → Source „GitHub Actions“ (vom Besitzer umzustellen).
- Prüfung: seite (neu); zuordnung kennt jetzt bauen.js, sw.js, manifest, icons und seite.yml. PR #244
