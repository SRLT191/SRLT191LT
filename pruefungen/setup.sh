#!/usr/bin/env bash
# Richtet die Prüfungen ein – nach dem Klonen und nach jedem Container-Reset einmal ausführen.
# 1. npm install  2. Chromium für Playwright holen  3. geht kein Download: vorhandenes Chromium suchen
#    und seinen Pfad in .chromium-pfad ablegen (zufall.js gibt ihn an jede Prüfung weiter).
set -e
cd "$(dirname "$0")"
npm install --no-audit --no-fund --loglevel=error
rm -f .chromium-pfad
if node -e "require('playwright').chromium.launch().then(b=>b.close())" 2>/dev/null; then
  echo "Chromium passt zur Playwright-Version."
elif timeout 300 npx playwright install chromium >/dev/null 2>&1; then
  echo "Chromium für Playwright installiert."
else
  pfad=$(find "${PLAYWRIGHT_BROWSERS_PATH:-$HOME/.cache/ms-playwright}" /opt -name chrome-headless-shell -type f 2>/dev/null | sort -V | tail -1)
  [ -z "$pfad" ] && pfad=$(command -v chromium || command -v chromium-browser || command -v google-chrome || true)
  if [ -z "$pfad" ]; then echo "Kein Chromium gefunden – Prüfungen laufen hier nicht." >&2; exit 1; fi
  echo "$pfad" > .chromium-pfad
  echo "Kein Download möglich, nutze vorhandenes Chromium: $pfad"
fi
node -r ./zufall.js -e "require('playwright').chromium.launch().then(b=>{console.log('Startprobe ok');return b.close()})"
