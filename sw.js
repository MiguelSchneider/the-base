// Offline copy of the game. Every file is stored when the page is first opened; after that each request
// tries the network first (so a new version shows up at once, with no stale scripts) and falls back to
// the stored copy when there is no connection, or when the network does not answer in WAIT ms (a tablet
// without a connection does not always fail at once). A new file of the game has to be added to FILES.
var CACHE = "the-base-v6", WAIT = 3000;
var FILES = [
	"./", "index.html", "manifest.webmanifest", "css/style.css",
	"scripts/Box2dWeb-2.1.a.3.min.js", "scripts/i18n.js", "scripts/data.js", "scripts/audio.js", "scripts/art.js", "scripts/art-pro.js", 
	"scripts/game/core.js", "scripts/game/menu.js", "scripts/game/level.js", "scripts/game/build.js", "scripts/game/input.js", "scripts/game/world.js", "scripts/game/damage.js", "scripts/game/effects.js", "scripts/game/shots.js", "scripts/game/aim.js", "scripts/game/turns.js", "scripts/game/main.js",
	"icons/icon.svg", "icons/icon-180.png", "icons/icon-192.png", "icons/icon-512.png"
];

// The stored copy is kept under the address without its query, and looked up the same way
function keyOf(url) { var u = new URL(url, location.href); u.search = ""; u.hash = ""; return u.href; }
function stored(url) {
	return caches.open(CACHE).then(function (c) { return c.match(keyOf(url), { ignoreVary: true }); });
}
function store(url, res) {
	return caches.open(CACHE).then(function (c) { return c.put(keyOf(url), res); });
}

self.addEventListener("install", function (e) {
	e.waitUntil(Promise.all(FILES.map(function (f) {
		return fetch(f, { cache: "reload" }).then(function (res) {
			if (!res.ok) throw new Error(f + " " + res.status);
			return store(f, res);
		});
	})).then(function () { return self.skipWaiting(); }));
});

self.addEventListener("activate", function (e) {
	e.waitUntil(caches.keys().then(function (keys) {
		return Promise.all(keys.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); }));
	}).then(function () { return self.clients.claim(); }));
});

self.addEventListener("fetch", function (e) {
	var req = e.request, url = req.url;
	if (req.method !== "GET" || new URL(url).origin !== location.origin) return;
	var page = req.mode === "navigate";
	// only a page falls back to index.html: handing it out as a script or a style would break the game
	function copy() {
		return stored(url).then(function (hit) { return hit || (page ? stored("index.html") : undefined); });
	}
	e.respondWith(new Promise(function (done) {
		var over = false;
		function give(res) { if (!over) { over = true; clearTimeout(timer); done(res); } }
		function fromCopy() { copy().then(function (hit) { give(hit || Response.error()); }, function () { give(Response.error()); }); }
		// too slow: the stored copy, if there is one (if not, keep waiting for the network)
		var timer = setTimeout(function () { copy().then(function (hit) { if (hit) give(hit); }, function () {}); }, WAIT);
		// asked by address, not with the page's own request: a navigation request cannot be fetched again as it is
		fetch(url, { cache: "no-cache", credentials: "same-origin" }).then(function (res) {
			if (res.ok) { store(url, res.clone()).catch(function () {}); give(res); }
			else if (res.status >= 500) fromCopy();
			else give(res);
		}, fromCopy);
	}));
});
