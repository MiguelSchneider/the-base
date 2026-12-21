// Offline copy of the game. Every file is stored when the page is first opened; after that each request
// tries the network first (so a new version shows up at once, with no stale scripts) and falls back to
// the stored copy when there is no connection. A new file of the game has to be added to FILES.
var CACHE = "the-base-v4";
var FILES = [
	"./", "index.html", "manifest.webmanifest", "css/style.css",
	"scripts/Box2dWeb-2.1.a.3.min.js", "scripts/i18n.js", "scripts/data.js", "scripts/audio.js", "scripts/art.js", "scripts/art-pro.js", 
	"scripts/game/core.js", "scripts/game/menu.js", "scripts/game/level.js", "scripts/game/build.js", "scripts/game/input.js", "scripts/game/world.js", "scripts/game/damage.js", "scripts/game/effects.js", "scripts/game/shots.js", "scripts/game/aim.js", "scripts/game/turns.js", "scripts/game/main.js",
	"icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"
];

self.addEventListener("install", function (e) {
	e.waitUntil(caches.open(CACHE).then(function (c) {
		return c.addAll(FILES.map(function (f) { return new Request(f, { cache: "reload" }); }));
	}).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
	e.waitUntil(caches.keys().then(function (keys) {
		return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
	}).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
	var req = e.request;
	if (req.method !== "GET" || new URL(req.url).origin !== location.origin) return;
	e.respondWith(
		fetch(req, { cache: "no-cache" }).then(function (res) {
			if (res.ok) { var copy = res.clone(); caches.open(CACHE).then(function (c) { c.put(req, copy); }); }
			return res;
		}).catch(function () {
			// only a page falls back to index.html: handing it out as a script or a style would break the game
			return caches.match(req, { ignoreSearch: true }).then(function (hit) { return hit || (req.mode === "navigate" ? caches.match("index.html") : Response.error()); });
		})
	);
});
