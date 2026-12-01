// Hintergrund-Helfer für die installierte App.
// Regel: immer zuerst das Netz (neueste Version), die gespeicherte Kopie nur ohne Internet.
// Anfragen an andere Adressen (z. B. api.github.com) werden nicht angefasst.
// srlt191.github.io teilen sich alle Seiten des Kontos: daher nur eigene Speicher ("russisch-…")
// anfassen und nur Dateien innerhalb des eigenen Pfads speichern.
const CACHE = 'russisch-v2';   // Name bleibt: die gespeicherte Kopie gilt weiter
const DATEIEN = ['./index.html', './manifest.webmanifest',
  './icons/icon-192.png', './icons/icon-512.png', './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png', './icons/favicon-32.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(DATEIEN.map(u => new Request(u, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('russisch-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});

// Speicherschlüssel ohne ?… und #…, Seitenaufrufe der Startseite immer als index.html –
// so wächst der Speicher nicht mit jeder Adressvariante
function schluessel(req) {
  const u = new URL(req.url); const basis = new URL(self.registration.scope).pathname;
  if (!u.pathname.startsWith(basis)) return null;
  if (req.mode === 'navigate' && (u.pathname === basis || u.pathname === basis + 'index.html')) return new URL('./index.html', self.registration.scope).href;
  return u.origin + u.pathname;
}

// Netz-Frist (1.12.2026): antwortet das Netz nicht binnen NETZ_FRIST ms (schlechter Empfang), die gespeicherte Kopie
// zeigen und im Hintergrund weiterladen – die neue Fassung ist dann beim nächsten Öffnen da. Bei normalem Netz kommt
// wie bisher immer die neueste Fassung. Ohne gespeicherte Kopie wird auf das Netz gewartet.
const NETZ_FRIST = 3000;
// Kopie nur neu schreiben, wenn sich die Datei geändert hat (gleiche ETag bzw. Last-Modified) – vorher wurden bei
// jedem Öffnen 2,8 MB neu in den Speicher geschrieben
function merken(key, res) {
  return caches.open(CACHE).then(c => c.match(key).then(alt => {
    const marke = r => (r && (r.headers.get('etag') || r.headers.get('last-modified'))) || '';
    if (alt && marke(res) && marke(alt) === marke(res)) return;
    return c.put(key, res);
  }));
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  const key = schluessel(req);
  if (!key) return;
  const seite = req.mode === 'navigate';
  let kopie = null;
  // Seitenaufrufe (mode "navigate") dürfen nicht mit Zusatzoptionen kopiert werden, daher über die Adresse.
  const netz = fetch(seite ? req.url : req, { cache: 'no-cache' }).then(res => {
    // umgeleitete Seitenaufrufe als Umleitung weitergeben (sonst bricht der Browser ab)
    if (res.redirected && seite) return Response.redirect(res.url, 302);
    if (res.ok && res.type === 'basic') kopie = res.clone();
    return res;
  });
  const gespeichert = () => caches.match(key)
    .then(r => r || (seite ? caches.match(new URL('./index.html', self.registration.scope).href) : undefined));
  e.respondWith(new Promise(fertig => {
    let erledigt = false;
    const gib = r => { if (!erledigt) { erledigt = true; fertig(r); } };
    const frist = setTimeout(() => gespeichert().then(r => { if (r) gib(r); }), NETZ_FRIST);
    netz.then(res => { clearTimeout(frist); gib(res); },
      () => { clearTimeout(frist); gespeichert().then(r => gib(r || Response.error())); });
  }));
  // auch nach einer Antwort aus der Kopie fertig laden und die Kopie erneuern
  e.waitUntil(netz.then(() => kopie && merken(key, kopie)).catch(() => {}));
});
