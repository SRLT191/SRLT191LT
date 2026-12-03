## 03.12.2026 – Gesamtprüfung 18 und Behebungen

**Gesamtprüfung 18** (Stand nach #279, seit Gesamtprüfung 17 / #254): `alle.sh` zweimal grün (Seed 1 und Zufallsseed 130954, 156/156), CI grün; alle neun Bereiche des Wartungsplans abgearbeitet. Entfallen wie vermerkt: andere Browser, Konto-Checkliste, Angriffstest „direkt nach main pushen“ (absichtlich nicht ausgeführt; Regelsatz „main schützen“ aktiv, Bypass 0). Kontrast-, Dialog-, Textregel- und Zoom-200-%-Durchlauf: außer den beiden Kontrastfunden ohne Befund; das ни-Werkzeug ist überall eingetragen (18 Werkzeuge, Pronomen, A2).

Funde und Behebung (vom Besitzer bestätigt: „Alles außer 12“):

- **Grammatik · ни-Wörter:** „Verneint antworten“ nahm nur die männliche Vergangenheit an. Jetzt gilt bei „Я …“ auch die weibliche Form („Я никого не видела.“), und das Datenfeld `alt` wird ausgewertet; neue Variante „Ни брат, ни сестра не пришли.“ (`niAntworten`, `answers` in NI_DRILL).
- **Lerndaten · Beispielsatz** „который час / сколько времени“: Deutsch zeigte „Entschuldigung, Wie spät ist es?“ – jetzt feste Fassung „Entschuldigung, wie spät ist es?“.
- **Lerndaten · Stufen:** Begrüßungen & Redewendungen, Partikel, Funktionswörter, Ort & Richtung, Art & Weise nach Stufe sortiert (A1 → C1, innerhalb der Stufe alte Reihenfolge); `stufen-sortierung` meldet keinen Hinweis mehr.
- **Code · Wartungsplan:** „3 Hörwerkzeuge“ → 5 (Hörtrainer, Satzdiktat, Hörquiz, Zahlen, Laute); `zahlen.js` zählt sie jetzt selbst.
- **Code · tote Stilregeln** entfernt: `reset-label`, `hq-flip-sub`, `gt-task-result`, `home-row`.
- **Oberfläche · Kontrast:** dunkel `--c-accent` #4C9FE8 → #5AA8EC (aktive Grammatik-Chips und Lese-Reiter 4,43 → 4,92:1); hell `--c-text-dim` #777 → #6b6b6b (Hinweis unter der Konjugationstabelle 3,92 → 4,66:1).
- **Oberfläche · offene Punkte vom 30.11.:** Schließen-Knopf der Fenster auf Touch/≤ 700 px 44 × 44 px (vorher 19 × 24); Fall-Kürzel in Wortgruppen und „Pl.“ in Deklination/Pronomen einheitlich mit Punkt; Wortzahlen mit Tausenderpunkt (Vokabeln „von 4.010 erledigt“, Hörtrainer, Hörquiz, Stufenplan); Reiter „Übersetzen“ im Textverständnis bricht auf dem Handy nicht mehr um.
- Nicht umgesetzt: Punkt 12 (Titel „Работа мечты – Die Traumarbeit“) bleibt.

- Prüfung: `ni-woerter` (weibliche Form, alt-Antwort), neu `beispielsatz-luecke-gross`, neu `oberflaeche-gp18` (Kontrast, Schließen-Knopf, Reiter, Kürzel, Tausenderpunkt), `stufen-sortierung`, `zahlen`
- PR: #280
