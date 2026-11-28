# Wartungsplan · Vollständigkeit

Teil von [`WARTUNGSPLAN.md`](../WARTUNGSPLAN.md). Feste Regeln: [`CLAUDE.md`](../CLAUDE.md).

## Vollständigkeit

Sammelbefehl: **Prüfe die Vollständigkeit**

**Aufbau, gegen den geprüft wird:** Vollständigkeit wird gegen feste Bezugspunkte gemessen, nicht nach Gefühl: Wortschatz gegen die Mindestlisten (A1 FIPI „Уровень 1“, A2 Lexikalisches Minimum „Базовый уровень“; B1 erst mit einer ТРКИ-1-Liste), Grammatik gegen den Stufenkatalog (in `pruefungen/vollstaendigkeit.js` als KATALOG: je Thema Stufe und eine Prüfung im Code – gebaut, teilweise, fehlt; neue Themen dort eintragen), Fertigkeiten (Wortschatz, Grammatik, Lesen, Übersetzen DE → RU, Hören, freies Schreiben, Sprechen). Ziele je Stufe (wie viele Texte, welche Abdeckung) legt der Besitzer fest.

| Befehl | Was geprüft wird | Typischer Fund |
| --- | --- | --- |
| Prüfe die Vollständigkeit | Bericht von `pruefungen/vollstaendigkeit.js`: Karten je Stufe und mit Beispielsatz, Werkzeuge und Teile je Stufe, Grammatik-Katalog je Stufe in Prozent mit der Liste des Fehlenden, Texte je Übungsart und Stufe, Anteil der A1/A2-Karten, die in einem Text vorkommen, Fertigkeiten; dazu von Hand der Stand der Mindestlisten (Vormerkung „Wortschatz-Lücken“). Ausgabe: Tabelle je Stufe (Wortschatz, Grammatik, Texte) und Vorschläge, was als Nächstes die größte Lücke schließt | B2-Grammatik zu 57 % gebaut; keine B1-Texte; nur 12 % der A2-Karten kommen in Texten vor |
