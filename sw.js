var CACHE = "ts-connect-v2";
var ARQUIVOS = ["./manifest.webmanifest", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png"];

self.addEventListener("install", function (e) {
  e.waitUntil(
    caches.open(CACHE).then(function (c) { return c.addAll(ARQUIVOS); }).then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener("activate", function (e) {
  e.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(keys.map(function (k) { if (k !== CACHE) return caches.delete(k); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener("fetch", function (e) {
  var req = e.request;
  if (req.method !== "GET") return;
  var url = new URL(req.url);
  // Supabase (dados + fotos do Storage): sempre rede, nunca cache do SW
  if (url.hostname.indexOf("supabase.co") > -1) return;
  // Pagina (index.html): sempre rede primeiro para nao travar versao velha
  if (req.mode === "navigate") {
    e.respondWith(
      fetch(req, { cache: "no-cache" }).catch(function () { return caches.match("./index.html"); })
    );
    return;
  }
  // Icones/manifest: cache primeiro
  e.respondWith(
    caches.match(req).then(function (hit) {
      if (hit) return hit;
      return fetch(req).then(function (res) {
        if (res.ok && url.origin === location.origin) {
          var copia = res.clone();
          caches.open(CACHE).then(function (c) { c.put(req, copia); });
        }
        return res;
      });
    })
  );
});
