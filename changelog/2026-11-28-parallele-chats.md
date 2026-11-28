## 28.11.2026 – Regeln für mehrere Chats gleichzeitig

- `CLAUDE.md`: neuer Abschnitt „Mehrere Chats gleichzeitig“ – vor dem Start offene PRs und ihre Dateien abfragen, zu Beginn per leerem Commit + Entwurfs-PR mit Bereich und Dateien reservieren, im eigenen Bereich bleiben, vor der Freigabe `main` hineinholen (Merge statt Rebase, kein Force-Push) und alle Prüfungen erneut laufen lassen, dann Entwurf auf bereit stellen. Befehle über die GitHub-REST-API (`gh api`), weil GraphQL in Claude-Sitzungen gesperrt ist.
- Prüfung: alle.sh (nur Regeltext geändert, keine App-Änderung). PR #249
