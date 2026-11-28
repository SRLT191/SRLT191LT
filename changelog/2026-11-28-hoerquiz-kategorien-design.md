## 28.11.2026 – Kategorienfenster der Hörwerkzeuge als Baum

- Kategorienfenster von Hörquiz, Hörtrainer und Satzdiktat (`#overlay-hoercats`, nur CSS in `01-stil.css`): aufgeklappte Kategorien stehen eingerückt unter ihrer Gruppe statt links davor, mit Linie links (blau, wenn gewählt); Wortzahl rechtsbündig statt in der Zeilenmitte (`.cat-count` hatte `flex: 1`); Kategorienzeilen und Gruppenzeilen kompakter, Trennlinie vor „Wortarten“. Auf Touch-Geräten bleiben 44 px Tippfläche. Andere Kategorienlisten (Vokabeln) unverändert.
- Prüfung: `hoeren-kategorien-baum` (hell, dunkel, 380 px). PR #253
