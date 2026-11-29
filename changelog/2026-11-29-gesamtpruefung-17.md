## 29.11.2026 – Gesamtprüfung 17: Funde behoben

- Gesamtprüfung vom 28.11. (alle neun Bereiche, `alle.sh` 142/142, zwei Läufe mit Zufallsstartwert ohne Fund); bestätigte Funde behoben:
- Übersetzungen: пуля nur „Kugel“ (Patrone = патрон), глина „Ton; Lehm“ (passend zu глиняный = Ton-), ссориться „sich streiten“ (wie in der Konjugationstabelle).
- Fachbegriff „vollendet“ statt „perfektiv“: Karten идти / пойти und ехать / поехать, Konjugieren bei сказать, стать, пойти („Futur (vollendet)“).
- Konjugationsklasse: Verben auf -оть(ся) dürfen nach Konsonant weiche Endungen haben – бороться ist jetzt Stammwechsel statt Sonderfall.
- время heißt „Sonderfall · Neutrum · auf -мя“ wie die übrigen Tabellen; дети steht bewusst in GENDER_EXCLUDE (Mehrzahl von ребёнок).
- Infotexte Geschlecht, Kasus-Drill und Umformen nennen die eingestellte Rundengröße statt fest 15; Hörtrainer erklärt die Taste N (Nochmal).
- Leiste unten am Handy 11 px statt 10,5 px (passt auch bei 320 px); Prüfung `oberflaeche` misst jetzt fünf Ansichten und zusätzlich bei 390 px.
- „Старая крепость“ Satz 45: Museum „в старом доме рядом с собором“ statt im zerstörten Fürstenhaus.
- Beispielsätze (bestätigt): перец „Дай мне, пожалуйста, соль и перец.“, уровень „Какой у тебя уровень русского языка?“, хотеть „Он хочет новую машину.“, хочется „Ich möchte gern schlafen.“, ссориться deutsch „Man soll sich nicht streiten, sondern sich lieber versöhnen.“
- Nicht geändert: „Премьера“ 43 und „Перелом“ 29 – букет und палата sind C1 und dürfen nicht in B2-Texte.
- Eigener Fehler, behoben vor dem Commit: die neue Übersetzung von глина ließ die Rundenprüfung `substantive-70` scheitern (erwartete nur „Lehm“); sie prüft den Satz jetzt gegen jede Übersetzung der Karte.
- Prüfung: runden/gesamtpruefung/gesamtpruefung-17 (19 Punkte), oberflaeche, alle.sh. PR #254
