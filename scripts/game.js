// The Base: build a base around your core, then trade shots with the enemy base.
// Physics is Box2dWeb (1 unit = 1 cell = 40 px); everything is drawn with SVG.
(function () {
"use strict";

var b2Vec2 = Box2D.Common.Math.b2Vec2, b2World = Box2D.Dynamics.b2World, b2BodyDef = Box2D.Dynamics.b2BodyDef,
	b2Body = Box2D.Dynamics.b2Body, b2FixtureDef = Box2D.Dynamics.b2FixtureDef,
	b2PolygonShape = Box2D.Collision.Shapes.b2PolygonShape, b2CircleShape = Box2D.Collision.Shapes.b2CircleShape,
	b2ContactListener = Box2D.Dynamics.b2ContactListener;

var S = 40;            // pixels per metre
var GROUND = 18;       // y of the ground (metres from the top)
var ZONE_W = 12, ZONE_H = 11; // the grid a base is built in (cells)
var ZP = 1, ZE = 27;   // x where the player's and the enemy's grid start
var ZM = 14;           // x where the grid of the construction between them starts (team "n", neutral)
var GRAV = 12, DT = 1 / 60;
var TOUCH_PULL = 4.5;   // the same with a finger: less room near the edge of a tablet
var MAX_PULL = 5.5;    // metres of drag for full power
var HIT_MIN = 2.5, HIT_DAMAGE = 1.3, HIT_SPEED = 2; // knocks: impulse ignored, damage per impulse, speed below which it is resting
var NS = "http://www.w3.org/2000/svg";
var unlockAll = /[?&]unlock/.test(location.search);
// Free mode: every level can be opened from the menu (the player chooses it there)
// Settings (the Ajustes panel of the menu). Continuous fire and the industrial pictures are the defaults.
function liveMode() { return localStorage.getItem("base.mode") !== "turns"; }
function proMode() { return localStorage.getItem("base.gfx") !== "toon"; }
function applyStyle() {
	Art.style = proMode() ? "pro" : "toon";
	stage.classList.toggle("pro", proMode());
}
function diff() { return DIFFS[localStorage.getItem("base.diff")] || DIFFS.normal; }
// Continuous fire heats the player's weapons: a shot adds HEAT_SHOT (times the difficulty), HEAT_COOL goes every step;
// at 1 the weapon is too hot and cannot fire until it is back under HEAT_OK. A burst is a choice, not the rule.
var HEAT_SHOT = 0.3, HEAT_COOL = 0.004, HEAT_OK = 0.3;
var RELOAD = 15, AMMO_LIVE = 2; // steps a player's weapon takes to reload, and the factor on ammo, in continuous fire
function ammoOf(type) { return WEAPONS[type].ammo * (liveMode() ? AMMO_LIVE : 1); }
function freeMode() { return unlockAll || localStorage.getItem("base.free") === "on"; }

function $(id) { return document.getElementById(id); }
var stage = $("stage"), svg = $("svg");
var layers = { scenery: $("scenery"), decals: $("decals"), zone: $("zone"), bodies: $("bodies"), fx: $("fx"), aim: $("aim") };
$("defs").innerHTML = Art.defs + Art.pro.defs;

// Two ways to play, chosen in the menu (liveMode): by turns, where a turn is one shot with one of the
// side's weapons that still has ammo; or continuous fire (phase "live"), where the player fires any weapon
// that has reloaded and the enemy fires every LEVELS[n].ai.rate seconds. Ammo is doubled in continuous fire.
// phase: menu, build, settle, aim (player chooses a shot), ai (enemy turns its barrel), flight, over
var G = {
	level: 0, phase: "menu", seed: 1, world: null, bodies: [], projs: [], shards: [], dead: [], parts: [],
	pieces: [], enemy: [], sel: null, drag: null, paint: false, aim: null, over: null, armed: false,
	timeScale: 1, shake: 0, t: 0, pt: 0, q: 0, turn: "p", turnNo: 0, pointer: { x: 0, y: 0 }
};

// ---------------------------------------------------------------- helpers

function el(markup) {
	var g = document.createElementNS(NS, "g");
	g.innerHTML = markup;
	return g.firstChild;
}
function rng(seed) {
	var a = seed >>> 0;
	return function () {
		a = (a + 0x6D2B79F5) | 0;
		var t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }
function pick(a) { return a[Math.floor(Math.random() * a.length)]; }
function kindOf(type) { return type === "core" ? "core" : BLOCKS[type] ? "block" : "weapon"; }
function sizeOf(p) { return p.kind === "core" ? [2, 2] : p.kind === "block" ? [BLOCKS[p.type].w, BLOCKS[p.type].h] : [1, 1]; }
function nameOf(type) { return T((BLOCKS[type] || WEAPONS[type]).name); }

// The ground: plateaus (segs, x in metres, h = height above GROUND) with ravines between them (gaps).
// Each base stands on its own plateau; the construction in the middle, on the rock in the ravine.
function genLand(n, rnd) {
	var cfg = LEVELS[n].land, type = cfg.types[Math.floor(rnd() * cfg.types.length)], L = { type: type, p: 0, e: 0, m: 0, mx: ZM, mw: ZONE_W };
	if (type === "flat") { L.segs = [{ x0: -2, x1: 42, h: 0 }]; L.gaps = []; return L; }
	L.p = 1 + Math.floor(rnd() * cfg.dh); L.e = 1 + Math.floor(rnd() * cfg.dh);   // at least one cell up, so the ravine has depth
	L.segs = [{ x0: -2, x1: 13.5, h: L.p }, { x0: 26.5, x1: 42, h: L.e }];
	if (type === "island") {
		L.m = Math.floor(rnd() * 3); L.mx = 16; L.mw = 8;
		L.segs.splice(1, 0, { x0: 16, x1: 24, h: L.m });
		L.gaps = [{ x0: 13.5, x1: 16 }, { x0: 24, x1: 26.5 }];
	} else { L.mw = 0; L.gaps = [{ x0: 13.5, x1: 26.5 }]; }
	return L;
}
var PIT = 40;   // "ground" under a ravine: far below the screen
function groundAt(x) {
	var segs = G.land ? G.land.segs : [], i;
	for (i = 0; i < segs.length; i++) if (x >= segs[i].x0 && x <= segs[i].x1) return GROUND - segs[i].h;
	return segs.length ? PIT : GROUND;
}
// y of the ground under the grid that starts at zx
function baseY(zx) { var L = G.land; return GROUND - (!L ? 0 : zx === ZP ? L.p : zx === ZE ? L.e : L.m); }

function toast(text, small) {
	var t = $("toast");
	t.textContent = text;
	t.className = small ? "small" : "";
	void t.offsetWidth;
	t.classList.add("show");
}
function getStars(n) { return +localStorage.getItem("base.stars." + n) || 0; }

// ---------------------------------------------------------------- menu

// The campaign was redone with more levels: stars and layouts of the old one belong to other levels
if (localStorage.getItem("base.campaign") !== "2") {
	Object.keys(localStorage).forEach(function (k) { if (/^base\.(stars|layout)\./.test(k)) localStorage.removeItem(k); });
	localStorage.setItem("base.campaign", "2");
}
// Texts written in index.html carry their Spanish original in data-t (data-t-title for a tooltip and its aria-label)
function applyLang() {
	var en = Lang.get() === "en";
	document.documentElement.lang = Lang.get();
	document.documentElement.classList.toggle("en", en);
	Array.prototype.forEach.call(document.querySelectorAll("[data-t]"), function (e) { e.innerHTML = T(e.dataset.t); });
	Array.prototype.forEach.call(document.querySelectorAll("[data-t-title]"), function (e) { e.title = T(e.dataset.tTitle); e.setAttribute("aria-label", e.title); });
	Array.prototype.forEach.call($("langPick").children, function (b) { b.classList.toggle("on", b.dataset.lang === Lang.get()); });
}
$("langPick").addEventListener("click", function (e) {
	var b = e.target.closest("button");
	if (!b || b.dataset.lang === Lang.get()) return;
	Lang.set(b.dataset.lang);
	Sfx.click();
	showMenu();
	showSettings();
});
function showMenu() {
	applyStyle();
	applyLang();
	G.phase = "menu";
	clearWorld();
	stage.classList.remove("build");
	$("result").classList.remove("show");
	var h = "", dots = "";
	LEVELS.forEach(function (L, i) {
		if (i % PER_PAGE === 0) { h += (i ? '</div>' : '') + '<div class="page">'; dots += '<button data-p="' + i / PER_PAGE + '" aria-label="' + T("Página {0}", i / PER_PAGE + 1) + '"></button>'; }
		var open = freeMode() || i === 0 || getStars(i - 1) > 0, st = getStars(i), icons = "";
		L.news.forEach(function (t) { icons += Art.icon(kindOf(t), t, "p"); });
		h += '<button class="level' + (open ? "" : " locked") + '" data-n="' + i + '"><span class="num">' + T("Nivel {0}", i + 1) + '</span>' +
			'<span class="nm">' + T(L.name) + '</span><span class="icons">' + icons + '</span>' +
			'<span class="st"><i class="' + (st > 0 ? "on" : "") + '">⭐</i><i class="' + (st > 1 ? "on" : "") + '">⭐</i><i class="' + (st > 2 ? "on" : "") + '">⭐</i></span></button>';
	});
	$("track").innerHTML = h + '</div>';
	$("dots").innerHTML = dots;
	// Open on the page of the level just played, or of the first one not yet won
	var at = typeof G.level === "number" ? G.level : 0;
	if (typeof G.level !== "number") while (at < LEVELS.length - 1 && getStars(at) > 0) at++;
	setPage(Math.floor(at / PER_PAGE), true);
	$("btnSettings").textContent = "⚙ " + T("Ajustes") + " · " + T(diff().name) + " · " + T(liveMode() ? "Fuego continuo" : "Por turnos") + " · " + T(proMode() ? "Gráficos industriales" : "Gráficos de dibujos");
	$("menu").classList.add("show");
}
// The levels come in pages: arrows, dots, the arrow keys, or a swipe over the cards
var PER_PAGE = 10, menuPage = 0, swipe = null, swiped = false;
function pageCount() { return Math.ceil(LEVELS.length / PER_PAGE); }
function setPage(p, now) {
	menuPage = Math.max(0, Math.min(pageCount() - 1, p));
	var tr = $("track");
	tr.classList.toggle("drag", !!now);
	tr.style.transform = "translateX(" + (-menuPage * 100) + "%)";
	if (now) { tr.getBoundingClientRect(); tr.classList.remove("drag"); }
	$("pgPrev").disabled = menuPage === 0;
	$("pgNext").disabled = menuPage === pageCount() - 1;
	Array.prototype.forEach.call($("dots").children, function (d, i) { d.classList.toggle("on", i === menuPage); });
}
function turnPage(d) { if (menuPage + d >= 0 && menuPage + d < pageCount()) { Sfx.click(); setPage(menuPage + d); } }
$("pgPrev").addEventListener("click", function () { turnPage(-1); });
$("pgNext").addEventListener("click", function () { turnPage(1); });
$("dots").addEventListener("click", function (e) { if (e.target.dataset.p !== undefined && +e.target.dataset.p !== menuPage) { Sfx.click(); setPage(+e.target.dataset.p); } });
window.addEventListener("keydown", function (e) {
	if (G.phase !== "menu" || $("settings").classList.contains("show")) return;
	if (e.key === "ArrowLeft") turnPage(-1); else if (e.key === "ArrowRight") turnPage(1);
});
$("levels").addEventListener("pointerdown", function (e) {
	if (swipe || (e.pointerType === "mouse" && e.button !== 0)) return;
	swipe = { id: e.pointerId, x: e.clientX, dx: 0, on: false };
});
$("levels").addEventListener("pointermove", function (e) {
	if (!swipe || e.pointerId !== swipe.id) return;
	swipe.dx = e.clientX - swipe.x;
	if (!swipe.on && Math.abs(swipe.dx) > 10) { swipe.on = true; $("track").classList.add("drag"); try { $("levels").setPointerCapture(e.pointerId); } catch (err) {} }
	if (!swipe.on) return;
	// at the first and the last page the cards follow the finger only a little
	var edge = (menuPage === 0 && swipe.dx > 0) || (menuPage === pageCount() - 1 && swipe.dx < 0);
	$("track").style.transform = "translateX(calc(" + (-menuPage * 100) + "% + " + (swipe.dx * (edge ? 0.25 : 1)).toFixed(0) + "px))";
});
function swipeEnd(e) {
	if (!swipe || e.pointerId !== swipe.id) return;
	var s = swipe, w = $("levels").clientWidth;
	swipe = null;
	if (!s.on) return;
	swiped = true; setTimeout(function () { swiped = false; }, 60);
	var d = e.type === "pointercancel" || Math.abs(s.dx) < w * 0.12 ? 0 : s.dx < 0 ? 1 : -1;
	if (d && menuPage + d >= 0 && menuPage + d < pageCount()) Sfx.click();
	setPage(menuPage + d);
}
$("levels").addEventListener("pointerup", swipeEnd);
$("levels").addEventListener("pointercancel", swipeEnd);
$("levels").addEventListener("click", function (e) {
	var b = e.target.closest(".level");
	if (swiped) return;
	if (!b || b.classList.contains("locked")) return;
	Sfx.click();
	openLevel(+b.dataset.n);
});

// The settings are cards with a drawing of what each choice means, made with the game's own pieces
var SETTINGS = [
	{ key: "base.diff", label: "Dificultad", wide: true, opts: [["easy", "Fácil", "Enemigo lento y torpe · guía de tiro completa"], ["normal", "Normal", "Guía de tiro a medias · las ráfagas calientan"], ["hard", "Difícil", "Enemigo rápido y certero · guía muy corta"]] },
	{ key: "base.mode", label: "Modo de juego", opts: [["live", "Fuego continuo", "Todos disparan a la vez"], ["turns", "Por turnos", "Un disparo cada uno, con calma"]] },
	{ key: "base.gfx", label: "Gráficos", opts: [["pro", "Industrial", "Acero, ladrillo y reactores"], ["toon", "Dibujos", "Bloques con cara y mucho color"]] },
	{ key: "base.free", label: "Niveles", opts: [["off", "Campaña", "Gana para abrir el siguiente"], ["on", "Todos abiertos", "Juega el nivel que quieras"]] },
	{ key: "base.sound", label: "Sonido", opts: [["on", "Con sonido", "Disparos, golpes y explosiones"], ["off", "Silencio", "Sin efectos de sonido"]] }
];

function settingArt(key, val) {
	var s = "", i, was = Art.style;
	function pc(kind, type, team, x, y, rot, sc) {
		return '<g transform="translate(' + x + ' ' + y + ') scale(' + (sc || 1) + ')">' + Art.piece(kind, type, team).replace('<g class="barrel">', '<g class="barrel" transform="rotate(' + (rot || 0) + ')">') + '</g>';
	}
	function shell(x, y, team) { return '<circle cx="' + x + '" cy="' + y + '" r="5" fill="#20263a" stroke="' + (team === "p" ? "#5cb4ff" : "#ff6b5e") + '" stroke-width="2.5"/>'; }
	function arc(d, team, dim) { return '<path d="' + d + '" fill="none" stroke="' + (team === "p" ? "#5cb4ff" : "#ff6b5e") + '" stroke-width="2.5" stroke-linecap="round" stroke-dasharray="1 7" opacity="' + (dim ? 0.3 : 0.9) + '"/>'; }
	function ground(sky) { return '<rect x="0" y="0" width="200" height="90" rx="10" fill="' + sky + '"/><path d="M0,82 h200 v0 a10,10 0 0 1 -10,8 h-180 a10,10 0 0 1 -10,-8z" fill="#3f9a35"/>'; }
	function lock(x, y) { return '<g transform="translate(' + x + ' ' + y + ')"><path d="M-4,-2 v-4 a4,4 0 0 1 8,0 v4" fill="none" stroke="#8d97b8" stroke-width="2.4"/><rect x="-6.5" y="-2" width="13" height="10" rx="2.5" fill="#8d97b8"/></g>'; }
	function star(x, y, r) {
		var d = "";
		for (var k = 0; k < 10; k++) { var a = -Math.PI / 2 + k * Math.PI / 5, q = k % 2 ? r * 0.45 : r; d += (k ? "L" : "M") + (x + Math.cos(a) * q).toFixed(1) + "," + (y + Math.sin(a) * q).toFixed(1); }
		return '<path d="' + d + 'Z" fill="#ffca28" stroke="#b8860b" stroke-width="1"/>';
	}
	if (key === "base.diff") {
		// how much of the flight the guide shows, and how often the enemy fires
		var n = val === "easy" ? 16 : val === "normal" ? 9 : 4, shells = val === "easy" ? 1 : val === "normal" ? 2 : 3;
		s += '<rect width="200" height="46" rx="8" fill="#22305e"/>';
		for (i = 0; i < 16; i++) {
			var u = i / 15, px = 16 + u * 120, py = 38 - 4 * 26 * u * (1 - u);
			s += '<circle cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="2.4" fill="' + (i < n ? "#fff" : "#3a4878") + '"/>';
		}
		if (val === "easy") s += '<circle cx="136" cy="38" r="6" fill="none" stroke="#fff" stroke-width="2"/><circle cx="136" cy="38" r="2" fill="#ff3b30"/>';
		for (i = 0; i < 3; i++) s += '<circle cx="' + (158 + i * 14) + '" cy="23" r="5" fill="' + (i < shells ? "#ff6b5e" : "none") + '" stroke="' + (i < shells ? "#ff6b5e" : "#5b6694") + '" stroke-width="2"/>';
		return '<svg viewBox="0 0 200 46">' + s + '</svg>';
	}
	if (key === "base.mode") {
		s += ground("#22305e") + pc("weapon", "cannon", "p", 26, 62, -45) + pc("weapon", "cannon", "e", 174, 62, -135);
		if (val === "live") {
			s += arc("M42,44 Q100,-18 150,40", "p") + shell(64, 25, "p") + shell(98, 12, "p") + shell(132, 24, "p") +
				arc("M158,48 Q100,6 50,52", "e") + shell(128, 33, "e") + shell(84, 34, "e");
		} else {
			s += arc("M42,44 Q100,-18 150,40", "p") + shell(98, 12, "p") + arc("M158,48 Q100,6 50,52", "e", true) +
				'<g font-family="inherit" font-weight="900" font-size="13" text-anchor="middle"><circle cx="26" cy="20" r="10" fill="#ffca28"/><text x="26" y="24.5" fill="#1c2340">1</text>' +
				'<circle cx="174" cy="20" r="10" fill="none" stroke="#8d97b8" stroke-width="2"/><text x="174" y="24.5" fill="#8d97b8">2</text></g>';
		}
	} else if (key === "base.gfx") {
		Art.style = val;
		s += ground(val === "pro" ? "#2f7fd6" : "#7fd0ff") + pc("block", "wood", "p", 30, 62) + pc("block", "stone", "p", 70, 62) + pc("weapon", "cannon", "p", 70, 22, -30) +
			pc("block", "flag", "p", 30, 22) + pc("core", "core", "p", 140, 42) ;
		Art.style = was;
		if (val === "pro") s = '<g class="pro">' + s + '</g>';
	} else if (key === "base.free") {
		s += '<rect width="200" height="90" rx="10" fill="#22305e"/><path d="M24,58 Q62,20 100,45 T176,34" fill="none" stroke="#5b6694" stroke-width="4" stroke-linecap="round" stroke-dasharray="2 9"/>';
		var nodes = [[24, 58], [62, 38], [100, 45], [138, 52], [176, 34]];
		for (i = 0; i < 5; i++) {
			var open = val === "on" || i < 3, done = val === "off" && i < 2, x = nodes[i][0], y = nodes[i][1];
			s += '<circle cx="' + x + '" cy="' + y + '" r="14" fill="' + (open ? "#f2f5ff" : "#2c365c") + '" stroke="' + (val === "off" && i === 2 ? "#ffca28" : open ? "#5cb4ff" : "#5b6694") + '" stroke-width="3"/>';
			s += open ? '<text x="' + x + '" y="' + (y + 5) + '" text-anchor="middle" font-weight="900" font-size="14" fill="#1c2340">' + (i + 1) + '</text>' : lock(x, y);
			if (done) s += star(x - 7, y - 19, 5) + star(x + 5, y - 21, 5);
		}
	} else {
		var on = val === "on", c1 = on ? "#f2f5ff" : "#8d97b8";
		s += '<rect width="200" height="90" rx="10" fill="#22305e"/><path d="M62,36 h14 l20,-16 v50 l-20,-16 h-14z" fill="' + c1 + '" stroke="#11162c" stroke-width="2" stroke-linejoin="round"/>';
		if (on) s += '<g class="waves" fill="none" stroke="#ffca28" stroke-width="5" stroke-linecap="round"><path d="M108,33 q9,12 0,24"/><path d="M120,24 q16,21 0,42"/><path d="M132,15 q23,30 0,60"/></g>';
		else s += '<path d="M112,32 l26,26 M138,32 l-26,26" stroke="#ff6b5e" stroke-width="6" stroke-linecap="round"/>';
	}
	return '<svg viewBox="0 0 200 90">' + s + '</svg>';
}

function showSettings() {
	var cur = { "base.diff": DIFFS[localStorage.getItem("base.diff")] ? localStorage.getItem("base.diff") : "normal", "base.mode": liveMode() ? "live" : "turns", "base.gfx": proMode() ? "pro" : "toon", "base.free": freeMode() ? "on" : "off", "base.sound": Sfx.isOn() ? "on" : "off" };
	$("setGrid").innerHTML = SETTINGS.map(function (g) {
		return '<div class="set' + (g.wide ? " wide" : "") + '"><span>' + T(g.label) + '</span><div class="seg" data-key="' + g.key + '">' + g.opts.map(function (o) {
			return '<button data-val="' + o[0] + '"' + (cur[g.key] === o[0] ? ' class="on"' : '') + '>' + settingArt(g.key, o[0]) + '<b>' + T(o[1]) + '</b><small>' + T(o[2]) + '</small></button>';
		}).join("") + '</div></div>';
	}).join("");
	$("settings").classList.add("show");
}
$("btnSettings").onclick = function () { Sfx.click(); showSettings(); };
$("setClose").onclick = function () { Sfx.click(); $("settings").classList.remove("show"); };
$("settings").addEventListener("click", function (e) {
	var b = e.target.closest(".seg button");
	if (!b) return;
	var key = b.parentNode.dataset.key;
	if (key === "base.sound") { if (Sfx.isOn() !== (b.dataset.val === "on")) $("btnSound").onclick(); }
	else localStorage.setItem(key, b.dataset.val);
	Sfx.click();
	showMenu();
	showSettings();
});

// ---------------------------------------------------------------- a level: scene, enemy base, build phase

function clearWorld() {
	$("tip").classList.remove("show"); $("card").classList.remove("show");
	G.world = null;
	G.bodies = []; G.projs = []; G.shards = []; G.dead = []; G.parts = [];
	G.aim = null; G.ai = null; G.over = null; G.armed = false; G.timeScale = 1; G.shake = 0;
	layers.bodies.innerHTML = ""; layers.fx.innerHTML = ""; layers.decals.innerHTML = ""; layers.aim.innerHTML = ""; layers.zone.innerHTML = "";
	clearTimeout(G.resultTimer); clearTimeout(G.slowTimer);
	(G.fxTimers || []).forEach(clearTimeout); G.fxTimers = [];
}

// keep: same scene and enemy base as before (after "rebuild"); otherwise a new random one
function openLevel(n, keep) {
	clearWorld();
	G.level = n;
	if (!keep) G.seed = (Math.random() * 1e9) | 0;
	var rnd = rng(G.seed), L = LEVELS[n];
	G.land = genLand(n, rnd);
	G.middle = G.land.mw ? genMiddle(n, rnd, G.land.mw) : [];
	layers.scenery.innerHTML = Art.scenery(rnd, Math.floor(rnd() * Art.themes.length), G.land, GROUND * S);
	G.enemy = genEnemy(n, rnd);
	G.pieces = loadLayout(n);
	G.sel = null; G.drag = null;
	G.phase = "build";
	$("menu").classList.remove("show");
	$("result").classList.remove("show");
	stage.classList.add("build");
	$("levelName").textContent = T("Nivel {0}", n + 1) + " · " + T(L.name);
	$("turn").textContent = T("Construye tu base");
	$("hpP").style.width = $("hpE").style.width = "100%";
	drawZone();
	renderPalette();
	drawBuild();
	var msg = [];
	if (G.from !== null) msg.push(T(G.lost > 1 ? "Tu base del nivel {0} ({1} piezas no están en este)" : G.lost ? "Tu base del nivel {0} (1 pieza no está en este)" : "Tu base del nivel {0}", G.from + 1, G.lost));
	if (L.news.length) msg.push(T("Nuevo: {0}", L.news.map(nameOf).join(T(" y "))));
	if (!keep && msg.length) toast(msg.join(" · "), true);
}

// The enemy base, grown on the same grid as the player's: shells around the core,
// towers, then weapons on the highest columns. Its front is the left side.
function genEnemy(n, rnd) {
	var cfg = LEVELS[n].ai, bud = Object.assign({}, cfg.blocks), list = [], occ = {};
	var strong = ["steel", "stone", "jelly", "wood"], weak = ["wood", "jelly", "stone", "steel"];
	var cc = 4 + Math.floor(rnd() * 4), l, r, c, i;
	function free(c, r) { return c >= 0 && c < ZONE_W && r >= 0 && r < ZONE_H && !occ[c + "," + r]; }
	function put(kind, type, c, r) {
		list.push({ kind: kind, type: type, c: c, r: r });
		var s = kind === "core" ? 2 : 1;
		for (var i = 0; i < s; i++) for (var j = 0; j < s; j++) occ[(c + i) + "," + (r + j)] = 1;
	}
	function block(c, r, order) {
		if (!free(c, r) || (r > 0 && !occ[c + "," + (r - 1)])) return false;
		for (var i = 0; i < order.length; i++)
			if (bud[order[i]] > 0) { bud[order[i]]--; put("block", order[i], c, r); return true; }
		return false;
	}
	function height(c) { var h = 0; while (occ[c + "," + h]) h++; return h; }

	// Some blocks are kept aside to shelter the weapons
	var keep = {}, k;
	for (k = 0; k < cfg.weapons.length * 2; k++)
		for (i = 0; i < strong.length; i++) if (bud[strong[i]] > 0) { bud[strong[i]]--; keep[strong[i]] = (keep[strong[i]] || 0) + 1; break; }
	put("core", "core", cc, 0);
	for (l = 1; l <= cfg.layers; l++) {
		var top = 1 + l, lo = cc - l, hi = cc + 1 + l;
		for (r = 0; r <= top; r++) block(lo, r, strong);
		for (c = lo + 1; c < hi; c++) block(c, top, strong);
		for (r = 0; r <= top; r++) block(hi, r, l === 1 ? strong : weak);
	}
	var outside = [];
	for (c = 0; c < ZONE_W; c++) if (c < cc - cfg.layers || c > cc + 1 + cfg.layers) outside.push(c);
	for (i = 0; i < cfg.towers && outside.length; i++) {
		c = outside.splice(Math.floor(rnd() * outside.length), 1)[0];
		var th = 2 + Math.floor(rnd() * 3);
		for (r = 0; r < th; r++) block(c, r, weak);
	}
	// What is left thickens the front
	for (c = cc - cfg.layers - 1; c >= 0; c--)
		for (r = 0; r < 3; r++) block(c, r, weak);

	for (k in keep) bud[k] += keep[k];

	// Special blocks take the place of ordinary ones: shields in the front wall, springs on the roof,
	// the repairer behind the core, explosives anywhere in front
	var where = {
		shield: function (q) { return q.c === cc - 1; }, spring: function (q) { return q.r === 2 && q.c >= cc - 1 && q.c <= cc + 2; },
		repair: function (q) { return q.c === cc + 2 && q.r < 2; }, tnt: function (q) { return q.c < cc - 1; }
	};
	Object.keys(where).forEach(function (t) {
		for (var left = cfg.blocks[t] || 0; left > 0; left--) {
			var plain = list.filter(function (q) { return q.kind === "block" && strong.indexOf(q.type) >= 0; }), cand = plain.filter(where[t]);
			if (!cand.length) cand = plain;
			if (cand.length) cand[Math.floor(rnd() * cand.length)].type = t;
		}
	});

	// Weapons go on the highest columns, a little towards the back, each behind a parapet:
	// the column in front of it is raised one block above its feet
	var cols = [], used = {};
	for (c = 0; c < ZONE_W; c++) {
		var h = height(c);
		if (h > 0 && h < ZONE_H - 1) cols.push({ c: c, h: h, k: h + rnd() * 0.9 - (c === cc || c === cc + 1 ? 1.5 : 0) + (c > cc + 1 ? 0.6 : 0) });
	}
	cols.sort(function (a, b) { return b.k - a.k; });
	cfg.weapons.forEach(function (w) {
		var col = cols.filter(function (q) { return !used[q.c]; })[0];
		if (!col) {
			for (c = ZONE_W - 1; c >= 0; c--) if (free(c, 0)) { put("weapon", w, c, 0); used[c] = 1; break; }
			return;
		}
		used[col.c] = 1;
		put("weapon", w, col.c, col.h);
		if (col.c > 0 && !used[col.c - 1]) {
			for (r = height(col.c - 1); r <= col.h; r++) block(col.c - 1, r, strong);
			used[col.c - 1] = 1;
		}
	});
	cols.forEach(function (col) {
		var t = bud.flag > 0 ? "flag" : bud.glass > 0 ? "glass" : null;
		if (t && !used[col.c] && free(col.c, col.h)) { bud[t]--; put("block", t, col.c, col.h); }
	});
	return list;
}

// The construction between the bases: neutral blocks that both sides can knock down.
// Mounds and pyramids are earth; towers, walls and castles are masonry.
function genMiddle(n, rnd, W) {
	var cfg = LEVELS[n].mid, style = cfg.styles[Math.floor(rnd() * cfg.styles.length)];
	var H = Math.round(cfg.h[0] + rnd() * (cfg.h[1] - cfg.h[0])), mid = (W - 1) / 2 + (rnd() - 0.5) * W / 6, list = [], best = 0, c, r;
	var natural = style === "mound" || style === "pyramid";
	for (c = 0; c < W; c++) {
		var u = Math.abs(c - mid) * ZONE_W / W, h;   // the shapes are written for a full grid
		if (style === "mound") h = Math.round(H * Math.pow(Math.cos(Math.min(1, u / 6) * Math.PI / 2), 2));
		else if (style === "pyramid") h = Math.round(H - u * H / 5);
		else if (style === "towers") h = Math.abs(u - 3) < 1 ? H : u < 3 ? Math.max(1, Math.round(H / 3)) : 0;
		else if (style === "wall") h = u < 2 ? H : u < 3.2 ? Math.round(H / 3) : 0;
		else h = u < 3.2 ? H - 1 + c % 2 : u < 4.2 ? H + 1 : 0;
		h = Math.max(0, Math.min(ZONE_H - 1, h));
		for (r = 0; r < h; r++) {
			var t = natural ? (r < h - 1 && rnd() < 0.15 ? "stone" : "earth")
				: r === 0 ? "stone" : rnd() < cfg.steel ? "steel" : rnd() < 0.25 ? "wood" : rnd() < 0.3 ? "earth" : "stone";
			list.push({ kind: "block", type: t, c: c, r: r });
		}
		if (h > best) best = h;
		if (h > 0 && h === best && rnd() < 0.5) list.flagAt = { c: c, r: h };
	}
	if (list.flagAt && !pieceAt(list.flagAt.c, list.flagAt.r, list)) list.push({ kind: "block", type: "flag", c: list.flagAt.c, r: list.flagAt.r });
	return list;
}

// ---- the player's layout

// A level that has no base of its own yet takes the one of the nearest level before it (the player carries the base
// from level to level and adds the new pieces to it); what this level's inventory does not have is left out.
// G.from tells where the base came from (null: its own or none) and G.lost how many pieces were left out.
function loadLayout(n) {
	var inv = LEVELS[n].inv, used = {}, out = [], saved = null, from = n;
	for (; from >= 0 && !saved; from--) {
		try { saved = JSON.parse(localStorage.getItem("base.layout." + from)); } catch (e) {}
		if (!Array.isArray(saved)) saved = null;
	}
	from++;
	G.from = saved && from !== n ? from : null; G.lost = 0;
	(saved || []).forEach(function (p) {
		if (!p || kindOf(p.type) !== p.kind) return;
		if (p.kind === "core" ? out.some(function (q) { return q.kind === "core"; }) : (used[p.type] || 0) >= (inv[p.type] || 0)) { G.lost++; return; }
		if (!canPlace(p, p.c, p.r, null, out)) return;
		used[p.type] = (used[p.type] || 0) + 1;
		out.push({ kind: p.kind, type: p.type, c: p.c, r: p.r });
	});
	if (!out.some(function (q) { return q.kind === "core"; })) out = [{ kind: "core", type: "core", c: 5, r: 0 }];
	return out;
}
function saveLayout() { localStorage.setItem("base.layout." + G.level, JSON.stringify(G.pieces)); }

function pieceAt(c, r, list) {
	list = list || G.pieces;
	for (var i = 0; i < list.length; i++) {
		var p = list[i], s = sizeOf(p);
		if (c >= p.c && c < p.c + s[0] && r >= p.r && r < p.r + s[1]) return p;
	}
	return null;
}
function canPlace(p, c, r, ignore, list) {
	var s = sizeOf(p);
	if (c < 0 || r < 0 || c + s[0] > ZONE_W || r + s[1] > ZONE_H) return false;
	for (var i = 0; i < s[0]; i++) for (var j = 0; j < s[1]; j++) {
		var q = pieceAt(c + i, r + j, list);
		if (q && q !== ignore) return false;
	}
	return true;
}
function remaining(type) {
	var n = LEVELS[G.level].inv[type] || 0;
	G.pieces.forEach(function (p) { if (p.type === type) n--; });
	return n;
}
// Which pieces rest on the ground or on a piece that does
function supported(list) {
	var ok = list.map(function (p) { return p.r === 0; }), changed = true;
	while (changed) {
		changed = false;
		list.forEach(function (p, i) {
			if (ok[i]) return;
			for (var k = 0; k < sizeOf(p)[0]; k++) {
				var q = pieceAt(p.c + k, p.r - 1, list);
				if (q && ok[list.indexOf(q)]) { ok[i] = changed = true; return; }
			}
		});
	}
	return ok;
}
// Beauty: pretty pieces, variety, and symmetry around the core
function computeBeauty(list) {
	var core = list.filter(function (p) { return p.kind === "core"; })[0], axis = core.c + 1, score = 0, types = {}, mirrored = 0, count = 0;
	list.forEach(function (p) {
		if (p.kind === "core") return;
		var w = sizeOf(p)[0], q = pieceAt(Math.round(2 * axis - p.c - w), p.r, list);
		count++;
		types[p.type] = 1;
		if (p.kind === "block") score += BLOCKS[p.type].beauty;
		if (q && q.type === p.type) mirrored++;
	});
	score += Object.keys(types).length * 2 + (count ? Math.round(10 * mirrored / count) : 0);
	return { score: score, flowers: score >= 28 ? 3 : score >= 18 ? 2 : score >= 10 ? 1 : 0 };
}

function piecePos(p, zx) {
	var s = sizeOf(p);
	return { x: zx + p.c + s[0] / 2, y: baseY(zx) - p.r - s[1] / 2 };
}
function staticPiece(p, team, zx) {
	var e = el(Art.piece(p.kind, p.type, team)), pos = piecePos(p, zx), barrel = e.querySelector(".barrel");
	e.setAttribute("transform", "translate(" + pos.x * S + " " + pos.y * S + ")");
	if (barrel) { barrel.setAttribute("transform", "rotate(" + (team === "p" ? -30 : -150) + ")"); e.querySelector(".ammo").textContent = ammoOf(p.type); }
	return e;
}

function drawZone() {
	var x = ZP * S, y = (baseY(ZP) - ZONE_H) * S, ye = (baseY(ZE) - ZONE_H) * S, w = ZONE_W * S, h = ZONE_H * S, s = "";
	s += '<rect class="area" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="10"/>';
	for (var c = 1; c < ZONE_W; c++) for (var r = 1; r < ZONE_H; r++)
		s += '<circle class="dot" cx="' + (x + c * S) + '" cy="' + (y + r * S) + '" r="1.6"/>';
	s += '<text x="' + (x + w / 2) + '" y="' + (y - 12) + '">' + T("TU ZONA") + '</text>';
	s += '<rect class="enemyArea" x="' + ZE * S + '" y="' + ye + '" width="' + w + '" height="' + h + '" rx="10"/>';
	s += '<text x="' + (ZE * S + w / 2) + '" y="' + (ye - 12) + '">' + T("BASE ENEMIGA") + '</text><g id="ghost"></g>';
	layers.zone.innerHTML = s;
}

function drawBuild() {
	layers.bodies.innerHTML = "";
	var ok = supported(G.pieces);
	G.pieces.forEach(function (p, i) {
		if (G.drag && G.drag.p === p && G.drag.moved) return;
		var e = staticPiece(p, "p", ZP);
		if (!ok[i]) e.classList.add("float");
		layers.bodies.appendChild(e);
	});
	G.enemy.forEach(function (p) { layers.bodies.appendChild(staticPiece(p, "e", ZE)); });
	G.middle.forEach(function (p) { layers.bodies.appendChild(staticPiece(p, "n", G.land.mx)); });
	var b = computeBeauty(G.pieces), f = T("Belleza") + " ";
	for (var i = 0; i < 3; i++) f += '<span class="f' + (b.flowers > i ? " on" : "") + '">🌸</span>';
	$("beauty").innerHTML = f;
	Array.prototype.forEach.call(document.querySelectorAll(".item"), function (it) {
		var n = remaining(it.dataset.type);
		it.querySelector(".n").textContent = n;
		it.classList.toggle("out", n <= 0);
		it.classList.toggle("sel", G.sel === it.dataset.type);
	});
}

function renderPalette() {
	var L = LEVELS[G.level], h = "", sep = false;
	Object.keys(L.inv).forEach(function (t) {
		if (!sep && WEAPONS[t]) { h += '<div class="sep"></div>'; sep = true; }
		h += '<div class="item' + (L.news.indexOf(t) >= 0 ? " new" : "") + '" data-type="' + t + '">' + Art.icon(kindOf(t), t, "p") + '<span>' + nameOf(t) + '</span><span class="n"></span></div>';
	});
	$("items").innerHTML = h;
	$("items").classList.toggle("many", document.querySelectorAll("#items .item").length > 10);
	setInfo(null);
}
// True while the last pointer seen was a finger or a pencil: no hover, a tap on a piece removes it,
// and aiming is relative to where the finger went down (it need not sit on the weapon)
var touch = false;
window.addEventListener("pointerdown", function (e) {
	var t = e.pointerType !== "mouse";
	if (t !== touch) { touch = t; if (G.phase === "build") setInfo(G.sel); }
}, true);

function setInfo(t) {
	var d = t && (BLOCKS[t] || WEAPONS[t]);
	$("info").innerHTML = d ? "<b>" + T(d.name) + "</b> · " + T(d.desc) + (d.ammo ? " <b>" + T("{0} disparos.", d.ammo) + "</b>" : "") : T(touch ? "Toca: colocar · Arrastra: mover · Toca una pieza: quitar." : "Clic: colocar · Arrastra: mover · Clic derecho: quitar.") + " " + T("Las piezas que parpadean no tienen apoyo y caerán.");
}
$("items").addEventListener("click", function (e) {
	var it = e.target.closest(".item");
	if (!it) return;
	G.sel = G.sel === it.dataset.type ? null : it.dataset.type;
	Sfx.click();
	setInfo(G.sel);
	drawBuild();
	// With a finger there is no hover: the card of the piece comes up when it is picked and stays
	// until the finger goes to the zone (buildDown) or the piece is put back
	if (touch) { if (G.sel) showCard(it); else $("card").classList.remove("show"); }
});
$("items").addEventListener("mouseover", function (e) {
	var it = e.target.closest(".item");
	if (it && !touch) { setInfo(it.dataset.type); showCard(it); }
});
$("items").addEventListener("mouseleave", function () { setInfo(G.sel); $("card").classList.remove("show"); });

// What a direct missile takes from a piece (the yardstick of the cards)
var MISSILE_HIT = 49;
function stat(label, value, max, text, cls) {
	return '<div class="stat ' + (cls || "") + '"><span>' + T(label) + '</span><span class="b"><i style="width:' + Math.max(3, Math.min(100, value / max * 100)) + '%"></i></span><span class="v">' + text + '</span></div>';
}
function plural(n, one, many) { return n + " " + T(n === 1 ? one : many); }
function cardHtml(t) {
	var B = BLOCKS[t], W = WEAPONS[t], d = B || W, h = '<div class="head">' + Art.icon(kindOf(t), t, "p") + '<div><h3>' + T(d.name) + '</h3><div class="d">' + T(d.desc) + '</div></div></div>', note = "";
	if (B) {
		var mass = B.density * B.w * B.h, hits = Math.ceil(B.hp / (MISSILE_HIT * (B.blast || 1)));
		h += stat("Resistencia", B.hp, 230, B.hp + " " + T("PV")) +
			stat("Peso", mass, 4, T(mass < 1 ? "ligero" : mass < 2 ? "medio" : mass < 3 ? "pesado" : "muy pesado")) +
			stat("Rebote", B.bounce, 0.7, T(B.bounce > 0.3 ? "mucho" : "casi nada")) +
			stat("Belleza", B.beauty, 6, "🌸 " + B.beauty, "pink");
		var also = function (on, text, a, b) { return on ? " " + T(text, a, b) : ""; };
		note = (B.charges ? T("Los {0} primeros impactos no le hacen nada, por fuertes que sean. Después, aguanta", B.charges) : T("Aguanta")) + " <b>" + plural(hits, "misil directo", "misiles directos") + "</b>." +
			also(B.burn, "Arde con el lanzallamas.") + also(B.clear, "El láser pasa a través sin dañarlo.") +
			also(B.spring, "Devuelve balas, misiles y bombas; las explosiones cercanas sí lo dañan.") +
			also(B.boom, "Al romperse explota con un radio de {0} celdas.", B.boom && B.boom.radius) +
			also(B.repair, "Repara {0} PV cada vez, a {1} celdas a la redonda (al núcleo, la mitad).", B.repair && B.repair.hp, B.repair && B.repair.radius) +
			also(B.blast, "Las explosiones solo le hacen el {0}% del daño.", Math.round(B.blast * 100)) +
			also(mass >= 2, "Si cae sobre otra pieza, la aplasta.") +
			also(B.w > 1, "Ocupa {0} celdas: necesita apoyo debajo.", B.w);
	} else {
		var n = W.split || (W.burst ? W.burst.bomblets : W.pierce ? W.pierce.n : 1), dmg = W.blast ? W.blast.dmg : W.laser ? W.laser.dmg : W.pierce ? W.pierce.dmg : W.burst ? WEAPONS.cluster.blast.dmg : W.fire ? 55 : 45;
		h += stat("Munición", W.ammo, 8, plural(ammoOf(t), "disparo", "disparos"), "red") +
			stat("Daño", dmg * n, 96, (n > 1 ? n + " × " : "") + dmg + " " + T("PV"), "red") +
			stat("Explosión", W.blast ? W.blast.radius : 0, 3.8, W.blast ? W.blast.radius + " " + T("celdas") : T("no explota"), "red") +
			stat("Alcance", W.speed, 27, T(W.speed >= 26 ? "largo" : "medio"), "red") +
			stat("Resistencia", W.hp, 230, W.hp + " " + T("PV"));
		note = T(W.laser ? "No hace falta fuerza: solo apuntar. Se detiene en el primer bloque que no sea de cristal, y no pasa por encima de nada."
			: W.pierce ? "Atraviesa cada bloque haciéndole daño y sigue. Después del tercero es una bala normal."
			: W.burst ? "Rebota en lo que toque; al tercer golpe estalla y lanza cuatro bombas alrededor."
			: W.fire ? "Prende la madera, las vigas y las banderas: arden unos 5 segundos y contagian a las de al lado. A lo demás le hace poco."
			: W.blast ? "El daño es máximo en el centro y baja con la distancia. Un muro delante lo deja en el 30%."
			: "Daña por el golpe: cuanto más rápida llega la bala, más daño. Puede atravesar varios bloques flojos.");
		if (W.split) note += " " + T("Las tres bombas caen separadas: ideal contra techos.");
		note += " " + T("Si la destruyen, explota. <b>Tus disparos chocan con tus propias piezas</b>: deja libre la salida del cañón.");
	}
	return h + '<div class="note">' + note + '</div>';
}
// The cards can be switched off with the "i" button of the top bar (localStorage "base.info")
function infoOn() { return localStorage.getItem("base.info") !== "off"; }
$("btnInfo").onclick = function () {
	localStorage.setItem("base.info", infoOn() ? "off" : "on");
	$("btnInfo").classList.toggle("off", !infoOn());
	$("card").classList.remove("show");
	Sfx.click();
};
$("btnInfo").classList.toggle("off", !infoOn());
$("card").addEventListener("click", function (e) { if (e.target.closest(".x")) { $("card").classList.remove("show"); Sfx.click(); } });
function showCard(it) {
	var c = $("card"), r = it.getBoundingClientRect(), sr = stage.getBoundingClientRect(), em = sr.width / 100;
	if (!infoOn()) return;
	// with a finger the card stays up, so it has a cross to close it
	c.innerHTML = (touch ? '<button class="x" aria-label="' + T("Cerrar") + '"><svg viewBox="0 0 24 24"><path d="M6,6 L18,18 M18,6 L6,18"/></svg></button>' : '') + cardHtml(it.dataset.type);
	c.classList.toggle("sticky", touch);
	c.style.left = Math.max(em, Math.min(sr.width - 26 * em, r.left - sr.left + r.width / 2 - 12.5 * em)) + "px";
	c.classList.add("show");
}

// In battle: what the piece under the pointer is and how much it has left
function showTip(pt) {
	var tip = $("tip"), best = null;
	if (G.world && !G.aim && G.phase !== "build" && G.phase !== "menu")
		G.bodies.forEach(function (b) {
			var d = b.GetUserData(), p = b.GetPosition();
			if (Math.abs(p.x - pt.x / S) < d.w / 2 && Math.abs(p.y - pt.y / S) < d.h / 2) best = b;
		});
	if (!best) { tip.classList.remove("show"); return; }
	var d = best.GetUserData(), p = best.GetPosition(), name = d.kind === "core" ? T("Núcleo") : nameOf(d.type);
	tip.innerHTML = name + " · " + Math.max(0, Math.ceil(d.hp)) + "/" + d.maxhp + " " + T("PV") + (d.kind === "weapon" ? " · " + plural(d.ammo, "disparo", "disparos") : "") +
		'<div class="b"><i style="width:' + Math.max(0, d.hp / d.maxhp * 100) + '%"></i></div>';
	tip.style.left = p.x * S / 16 + "%";
	tip.style.top = ((p.y - d.h / 2) * S + VIEW.top) / VIEW.h * 100 + "%";
	tip.classList.add("show");
}
$("btnClear").onclick = function () {
	G.pieces = G.pieces.filter(function (p) { return p.kind === "core"; });
	Sfx.remove(); saveLayout(); drawBuild();
};
$("btnGo").onclick = startBattle;

// ---- build input

function svgPoint(e) {
	var r = svg.getBoundingClientRect();
	return { x: (e.clientX - r.left) / r.width * 1600, y: (e.clientY - r.top) / r.height * VIEW.h - VIEW.top };
}
function cellAt(pt) { return { c: Math.floor(pt.x / S - ZP), r: Math.floor(baseY(ZP) - pt.y / S) }; }

function showGhost(p, c, r, ok) {
	var g = $("ghost");
	if (!g) return;
	if (!p) { g.innerHTML = ""; return; }
	var e = staticPiece({ kind: p.kind, type: p.type, c: c, r: r }, "p", ZP);
	e.setAttribute("class", e.getAttribute("class") + " ghost" + (ok ? "" : " bad"));
	g.innerHTML = "";
	g.appendChild(e);
}
function tryPlace(cell) {
	if (!G.sel) return;
	var p = { kind: kindOf(G.sel), type: G.sel }, c = cell.c - Math.floor(sizeOf(p)[0] / 2);
	if (remaining(G.sel) <= 0 || !canPlace(p, c, cell.r)) return;
	p.c = c; p.r = cell.r;
	G.pieces.push(p);
	Sfx.place(); saveLayout(); drawBuild();
}
function buildDown(e, pt) {
	$("card").classList.remove("show");
	if (e.button === 2) return;
	var cell = cellAt(pt), p = pieceAt(cell.c, cell.r);
	if (p) G.drag = { p: p, dc: cell.c - p.c, dr: cell.r - p.r, moved: false, c: p.c, r: p.r, tap: touch };
	else if (G.sel) {
		if (remaining(G.sel) <= 0) { Sfx.nope(); toast(T("No te quedan piezas de {0}", nameOf(G.sel)), true); return; }
		G.paint = true; tryPlace(cell);
	}
}
function buildMove(pt) {
	var cell = cellAt(pt), d = G.drag;
	if (d) {
		var c = cell.c - d.dc, r = cell.r - d.dr;
		if (!d.moved && (c !== d.p.c || r !== d.p.r)) { d.moved = true; drawBuild(); }
		d.c = c; d.r = r;
		if (d.moved) showGhost(d.p, Math.max(-1, Math.min(ZONE_W, c)), Math.max(0, Math.min(ZONE_H, r)), canPlace(d.p, c, r, d.p));
	} else if (G.sel) {
		if (G.paint && BLOCKS[G.sel]) tryPlace(cell);
		var p = { kind: kindOf(G.sel), type: G.sel }, gc = cell.c - Math.floor(sizeOf(p)[0] / 2);
		if (cell.c >= 0 && cell.c < ZONE_W && cell.r >= 0 && cell.r < ZONE_H && remaining(G.sel) > 0) showGhost(p, gc, cell.r, canPlace(p, gc, cell.r));
		else showGhost(null);
	}
}
function buildUp() {
	var d = G.drag;
	G.paint = false;
	if (!d) return;
	G.drag = null;
	if (d.moved) {
		if (canPlace(d.p, d.c, d.r, d.p)) { d.p.c = d.c; d.p.r = d.r; Sfx.place(); }
		else if (d.p.kind !== "core" && (d.c < -1 || d.c > ZONE_W || d.r < -1 || d.r > ZONE_H)) removePiece(d.p);
		else Sfx.nope();
		saveLayout();
	} else if (d.tap) return removePiece(d.p);
	showGhost(null);
	drawBuild();
}
function removePiece(p) {
	if (!p || p.kind === "core") return;
	G.pieces.splice(G.pieces.indexOf(p), 1);
	Sfx.remove(); saveLayout(); drawBuild();
}

// One pointer at a time: a second finger does nothing while the first is down
var activePointer = null;
svg.addEventListener("pointerdown", function (e) {
	if (activePointer !== null) return;
	activePointer = e.pointerId;
	var pt = svgPoint(e);
	G.pointer = pt;
	$("card").classList.remove("show");
	if (G.phase === "build") buildDown(e, pt);
	else if (G.phase === "aim" || G.phase === "live") aimDown(pt);
	try { svg.setPointerCapture(e.pointerId); } catch (err) {}
});
svg.addEventListener("pointermove", function (e) {
	if (activePointer !== null && e.pointerId !== activePointer) return;
	var pt = svgPoint(e);
	G.pointer = pt;
	if (G.phase === "build") buildMove(pt);
	showTip(pt);
});
svg.addEventListener("pointerleave", function () { $("tip").classList.remove("show"); });
function pointerEnd(e, cancelled) {
	if (e.pointerId !== activePointer) return;
	activePointer = null;
	if (touch) $("tip").classList.remove("show");
	if (G.phase === "build") { if (cancelled && G.drag) G.drag.tap = false; buildUp(); }
	else if (cancelled) { G.aim = null; layers.aim.innerHTML = ""; }
	else if (G.phase === "aim" || G.phase === "live") aimUp();
}
svg.addEventListener("pointerup", function (e) { pointerEnd(e, false); });
svg.addEventListener("pointercancel", function (e) { pointerEnd(e, true); });
svg.addEventListener("contextmenu", function (e) {
	e.preventDefault();
	if (G.phase !== "build") return;
	var cell = cellAt(svgPoint(e));
	removePiece(pieceAt(cell.c, cell.r));
});

// ---------------------------------------------------------------- the battle: world and bodies

function startBattle() {
	if (G.phase !== "build") return;
	if (!G.pieces.some(function (p) { return p.kind === "weapon"; })) { Sfx.nope(); toast(T("¡Coloca al menos un arma!"), true); return; }
	saveLayout();
	G.beauty = computeBeauty(G.pieces);
	stage.classList.remove("build");
	layers.zone.innerHTML = ""; layers.bodies.innerHTML = "";
	buildWorld();
	G.pieces.forEach(function (p) { spawnPiece(p, "p", ZP); });
	G.enemy.forEach(function (p) { spawnPiece(p, "e", ZE); });
	G.middle.forEach(function (p) { spawnPiece(p, "n", G.land.mx); });
	G.phase = "settle"; G.pt = 0; G.armed = false; G.over = null; G.turnNo = 0;
	$("turn").textContent = T("¡Preparados!");
	$("hint").textContent = "";
	Sfx.turn();
}

function buildWorld() {
	var world = G.world = new b2World(new b2Vec2(0, GRAV), true);
	var bd = new b2BodyDef(), fd = new b2FixtureDef(), ground, x;
	bd.type = b2Body.b2_staticBody;
	ground = world.CreateBody(bd);
	ground.SetUserData({ kind: "ground" });
	fd.friction = 0.8; fd.restitution = 0.1;
	fd.shape = new b2PolygonShape();
	G.land.segs.forEach(function (g) {
		var x0 = g.x0 < 0 ? -40 : g.x0, x1 = g.x1 > 40 ? 80 : g.x1, hh = (8 + g.h) / 2;
		fd.shape = new b2PolygonShape();
		fd.shape.SetAsOrientedBox((x1 - x0) / 2, hh, new b2Vec2((x0 + x1) / 2, GROUND - g.h + hh), 0);
		ground.CreateFixture(fd);
	});

	var L = new b2ContactListener();
	// A shot only ignores the weapon that fired it (while it leaves the barrel); shards never stop a shot
	L.PreSolve = function (c) {
		var a = c.GetFixtureA().GetBody().GetUserData(), b = c.GetFixtureB().GetBody().GetUserData();
		if (!a || !b) return;
		if (a.kind !== "proj") { var t = a; a = b; b = t; }
		if (a.kind !== "proj") return;
		if (b.kind === "proj" || b.kind === "shard" || (a.grace > 0 && b === a.owner)) return c.SetEnabled(false);
		// A drill goes through the pieces it meets (not a spring), up to its number; the damage is done in updateProjs
		if (a.seen) {
			if (a.seen.indexOf(b) >= 0) return c.SetEnabled(false);
			if (a.pierce > 0 && b.maxhp && !(BLOCKS[b.type] && BLOCKS[b.type].spring)) { a.pierce--; a.seen.push(b); a.todo.push(b); c.SetEnabled(false); }
		}
	};
	L.PostSolve = function (c, impulse) {
		var A = c.GetFixtureA().GetBody(), B = c.GetFixtureB().GetBody(), a = A.GetUserData(), b = B.GetUserData();
		if (!a || !b) return;
		var n = Math.max(impulse.normalImpulses[0] || 0, impulse.normalImpulses[1] || 0), k = 1;
		// A spring throws a shot back: it does not go off and nobody is hurt
		var pr = a.kind === "proj" ? a : b.kind === "proj" ? b : null, ot = pr === a ? b : a;
		if (pr && ot.kind === "block" && BLOCKS[ot.type].spring) { squash(ot, 1.6); if (G.t - (pr.lastS || -9) > 5) { pr.lastS = G.t; Sfx.split(); } return; }
		if (pr && pr.burst && G.t - (pr.lastB || -9) > 5) { pr.lastB = G.t; pr.bounces++; }
		if (a.kind === "proj") { a.hits++; if (a.blast || a.fire) { a.boom = true; return; } k = a.impact; }
		if (b.kind === "proj") { b.hits++; if (b.blast || b.fire) { b.boom = true; return; } k = b.impact; }
		if (!G.armed || a.kind === "shard" || b.kind === "shard" || n < HIT_MIN) return;
		var rel = Math.hypot((a.pvx || 0) - (b.pvx || 0), (a.pvy || 0) - (b.pvy || 0));
		if (rel < HIT_SPEED) return;
		var dmg = (n - HIT_MIN) * HIT_DAMAGE * k;
		hurt(A, dmg); hurt(B, dmg);
		Sfx.thud(n);
		// A jelly wobbles even when it is not hurt
		if (a.sq && a.type === "jelly") squash(a, 1.4);
		if (b.sq && b.type === "jelly") squash(b, 1.4);
	};
	world.SetContactListener(L);
}

function spawnPiece(p, team, zx) {
	var s = sizeOf(p), pos = piecePos(p, zx), def = p.kind === "block" ? BLOCKS[p.type] : p.kind === "weapon" ? WEAPONS[p.type] : { hp: CORE_HP };
	var bd = new b2BodyDef(), fd = new b2FixtureDef();
	bd.type = b2Body.b2_dynamicBody;
	bd.position.Set(pos.x, pos.y);
	fd.shape = new b2PolygonShape();
	fd.shape.SetAsBox(s[0] / 2 - 0.015, s[1] / 2 - 0.015);
	fd.density = p.kind === "block" ? def.density : p.kind === "core" ? 2 : 1.5;
	fd.friction = def.friction || 0.7;
	fd.restitution = def.bounce || 0.05;
	var b = G.world.CreateBody(bd), e = el(Art.piece(p.kind, p.type, team));
	b.CreateFixture(fd);
	layers.bodies.appendChild(e);
	if (p.kind === "weapon") e.querySelector(".ammo").textContent = ammoOf(p.type);
	var heatEl = null;
	if (p.kind === "weapon" && team === "p" && liveMode()) {
		e.appendChild(el('<g class="heatBar"><rect class="heatBg" x="-15" y="-28" width="22" height="5" rx="2.5"/><rect class="heatFill" x="-14" y="-27" width="0" height="3" rx="1.5"/></g>'));
		heatEl = e.querySelector(".heatFill");
	}
	b.SetUserData({
		heat: 0, hot: false, heatEl: heatEl, charges: def.charges || 0, maxCharges: def.charges || 0, burn: 0, rt: Math.floor(Math.random() * 120),
		kind: p.kind, type: p.type, team: team, hp: def.hp, maxhp: def.hp, w: s[0], h: s[1],
		armor: p.kind === "core" ? 0.4 : 1, blastK: def.blast || 1,
		el: e, sq: e.firstChild, pup: e.querySelector(".pup"), barrel: e.querySelector(".barrel"),
		base: "body k-" + p.kind + " t-" + p.type + " team-" + team, mood: "idle", stage: 0, ouch: 0,
		aim: team === "p" ? -0.52 : -2.62, ammo: p.kind === "weapon" ? ammoOf(p.type) : 0, ammoEl: e.querySelector(".ammo"), cool: 0, ready: false, wander: Math.random() * 10
	});
	G.bodies.push(b);
	return b;
}

function setLook(d) {
	var cls = d.base + " mood-" + d.mood + " d" + d.stage + (d.ready ? " ready" : "") + (d.kind === "weapon" && d.ammo <= 0 ? " empty" : "") + (d.cool > 0 ? " reload" : "") + (d.hot ? " hot" : "") + (d.maxCharges ? " ch" + d.charges : "") + (d.burn > 0 ? " burning" : "");
	if (cls !== d.cls) { d.cls = cls; d.el.setAttribute("class", cls); }
}
function squash(d, k) {
	if (!d.sq.animate || (d.sqT && G.t - d.sqT < 12)) return;
	d.sqT = G.t;
	var a = 1 + 0.16 * k, b = 1 - 0.14 * k;
	d.sq.animate([{ transform: "scale(" + a + "," + b + ")" }, { transform: "scale(" + (2 - a) + "," + (2 - b) + ")" }, { transform: "scale(1.04,.97)" }, { transform: "scale(1,1)" }],
		{ duration: 420, easing: "ease-out" });
}
function wakeAll() {
	for (var b = G.world.GetBodyList(); b; b = b.GetNext()) b.SetAwake(true);
}
// loaded: only the ones that still have ammo
function weapons(team, loaded) {
	return G.bodies.filter(function (b) { var d = b.GetUserData(); return d.kind === "weapon" && d.team === team && !d.dead && (!loaded || d.ammo > 0); });
}
function coreOf(team) {
	return G.bodies.filter(function (b) { var d = b.GetUserData(); return d.kind === "core" && d.team === team; })[0];
}

// ---------------------------------------------------------------- damage, explosions, debris

var OUCH = ["¡Ay!", "¡Uf!", "¡Mamá!", "¡Eh!", "¡Cuidado!", "¡Auch!"], LAUGH = ["¡Ja, ja!", "¡Fallaste!", "¡Casi!", "¡Ni de lejos!"], CRY = ["¡Nooo!", "¡Compañero!", "¡Socorro!"];

function hurt(b, dmg) {
	var d = b.GetUserData();
	if (!d || !d.maxhp || d.dead || !G.armed || dmg <= 0) return 0;
	dmg *= d.armor;
	if (d.maxCharges) {
		var sp = b.GetPosition();
		if (G.t - (d.shT || -99) <= 20) return 0;   // the rest of the same impact
		if (d.charges > 0 && dmg >= 4) {
			d.charges--; d.shT = G.t;
			sparks(sp.x, sp.y, 12, "#7fe9ff", 6);
			pop(sp.x * S, sp.y * S - 26, d.charges ? "⚡ " + d.charges : "⚡ " + T("agotado"), "say");
			Sfx.split(); squash(d, 1.2); setLook(d);
			return 0;
		}
	}
	d.hp -= dmg;
	d.ouch = 45;
	G.hitSum += dmg;
	if (dmg > 2) squash(d, Math.min(2, 0.6 + dmg / 30));
	var p = b.GetPosition();
	if (dmg >= 5 && G.t - (d.popT || -99) > 18) {
		d.popT = G.t;
		pop(p.x * S, p.y * S - d.h * 20 - 6, "-" + Math.round(dmg));
		if (dmg > 18 && Math.random() < 0.3) pop(p.x * S, p.y * S - d.h * 20 - 30, T(pick(OUCH)), "say");
	}
	d.stage = d.hp < d.maxhp * 0.34 ? 2 : d.hp < d.maxhp * 0.67 ? 1 : 0;
	if (d.kind === "core") updateHud();
	if (d.hp <= 0) { d.dead = true; G.dead.push(b); }
	return dmg;
}

function explode(x, y, bl, team) {
	var R = bl.radius, sum = 0, from = new b2Vec2(x, y);
	boomFx(x, y, R);
	G.bodies.concat(G.shards).forEach(function (b) {
		var d = b.GetUserData(), p = b.GetPosition(), dx = p.x - x, dy = p.y - y, len = Math.hypot(dx, dy) || 0.01;
		var dist = Math.max(0, len - 0.45 * Math.min(d.w || 0.3, d.h || 0.3));
		if (dist >= R || d.dead) return;
		var f = 1 - dist / R, shield = 1;
		if (d.kind !== "shard" && len > 0.3) {
			var hit = G.world.RayCastOne(from, p), hd = hit && hit.GetBody() !== b && hit.GetBody().GetUserData();
			if (hd && hd.kind !== "shard" && hd.kind !== "proj") shield = 0.3;
		}
		b.SetAwake(true);
		b.ApplyImpulse(new b2Vec2(dx / len * bl.push * f * shield, (dy / len - 0.25) * bl.push * f * shield), b.GetWorldCenter());
		if (d.kind !== "shard") {
			b.SetAngularVelocity(b.GetAngularVelocity() + (Math.random() - 0.5) * 4 * f);
			sum += hurt(b, bl.dmg * f * shield * d.blastK);
		}
	});
	// Somebody laughs at a shot that hurt nobody
	if (team && sum < 1 && !G.over && Math.random() < 0.6) {
		var others = G.bodies.filter(function (b) { var d = b.GetUserData(); return d.team !== team && d.pup; });
		if (others.length) { var o = pick(others).GetPosition(); pop(o.x * S, o.y * S - 34, T(pick(LAUGH)), "say"); }
	}
}

function destroy(b) {
	var d = b.GetUserData(), p = b.GetPosition(), x = p.x, y = p.y, v = b.GetLinearVelocity(), i = G.bodies.indexOf(b);
	if (i < 0) return;
	G.bodies.splice(i, 1);
	makeShards(x, y, d.w, d.h, v.x, v.y, Art.colour(d.type));
	puff(x, y, 6, "#fff", 2, 10);
	Sfx.crack();
	G.world.DestroyBody(b);
	d.el.remove();
	wakeAll();
	if (d.kind === "weapon") explode(x, y, { radius: 1.6, dmg: 22, push: 7 });
	else if (d.kind === "core") coreLost(d.team, x, y);
	else if (BLOCKS[d.type] && BLOCKS[d.type].boom) explode(x, y, BLOCKS[d.type].boom);
	else if (Math.random() < 0.25 && !G.over) {
		var mates = G.bodies.filter(function (o) { var od = o.GetUserData(); return od.team === d.team && od.pup; });
		if (mates.length) { var m = pick(mates).GetPosition(); pop(m.x * S, m.y * S - 34, T(pick(CRY)), "say"); }
	}
}

// The end of a core, drawing only: a column of light, three shock waves that cross the screen, a glow in the
// colour of the core, a burst of embers, and then a chain of blasts over the ruins and a column of smoke
function coreFx(team, x, y) {
	var px = x * S, py = y * S, col = team === "p" ? "#7fd4ff" : "#ff8f6b", i, an, v;
	var g = el('<g><rect class="coreBeam" x="' + (px - 45) + '" y="' + (py - 1500) + '" width="90" height="1500" fill="' + col + '"/>' +
		'<rect class="coreBeam thin" x="' + (px - 16) + '" y="' + (py - 1500) + '" width="32" height="1500" fill="#fff"/>' +
		'<circle class="coreGlow" cx="' + px + '" cy="' + py + '" r="330" fill="' + col + '"/>' +
		'<circle class="coreGlow white" cx="' + px + '" cy="' + py + '" r="150" fill="#fff"/>' +
		'<circle class="coreWave" cx="' + px + '" cy="' + py + '" r="900" stroke="#fff"/>' +
		'<circle class="coreWave w2" cx="' + px + '" cy="' + py + '" r="700" stroke="' + col + '"/>' +
		'<circle class="coreWave w3" cx="' + px + '" cy="' + py + '" r="1100" stroke="#ffe9a8"/></g>');
	layers.fx.appendChild(g);
	G.fxTimers.push(setTimeout(function () { g.remove(); }, 2600));
	for (i = 0; i < 46; i++) {
		an = Math.random() * 6.283; v = 6 + Math.random() * 20;
		part(x, y, Math.cos(an) * v, Math.sin(an) * v - 5, 2.5 + Math.random() * 3.5, i % 3 ? col : "#fff", 50 + Math.random() * 60, 0.1, -0.03);
	}
	fireball(x, y, 26, 11, 20);
	// what is left of the base goes up bit by bit: these blasts are real, they throw the pieces about
	for (i = 0; i < 7; i++) (function (k) {
		G.fxTimers.push(setTimeout(function () {
			if (!G.world) return;
			var ex = x + (Math.random() - 0.5) * 7, ey = Math.min(groundAt(x) - 0.4, y + 0.5 - Math.random() * 4.5);
			explode(ex, ey, { radius: 1.8 + Math.random() * 1.4, dmg: 30, push: 14 });
			if (k % 2) fireball(x + (Math.random() - 0.5) * 2, y - 1 - k * 0.5, 8, 3, 16);
		}, 260 + k * 300 + Math.random() * 120));
	})(i);
	for (i = 0; i < 16; i++) (function (k) {
		G.fxTimers.push(setTimeout(function () {
			part(x + (Math.random() - 0.5) * 1.6, y - 0.3, (Math.random() - 0.5) * 1.2, -2.2 - Math.random() * 2.2, 16 + Math.random() * 14, "rgba(52,50,60,.55)", 90 + Math.random() * 50, -0.012, 0.5);
		}, 300 + k * 150));
	})(i);
}
function coreLost(team, x, y) {
	explode(x, y, { radius: 5, dmg: 70, push: 30 });
	coreFx(team, x, y);
	pop(x * S, y * S - 60, T("¡BUUUM!"), "big");
	flash(1);
	G.shake = 60;
	Sfx.coreBoom();
	if (G.over) return;
	G.over = team === "p" ? "e" : "p";
	G.phase = "over";
	G.aim = null;
	G.bodies.forEach(function (b) { b.GetUserData().ready = false; });
	G.timeScale = 0.16;
	G.slowTimer = setTimeout(function () { G.timeScale = 0.5; G.slowTimer = setTimeout(function () { G.timeScale = 1; }, 900); }, 1500);
	G.resultTimer = setTimeout(showResult, 4600);
	updateHud();
}

function makeShards(x, y, w, h, vx, vy, colour) {
	var n = Math.min(3 + w * h * 2, 9);
	for (var i = 0; i < n && G.shards.length < 70; i++) {
		var bd = new b2BodyDef(), fd = new b2FixtureDef(), hs = 0.1 + Math.random() * 0.1;
		bd.type = b2Body.b2_dynamicBody;
		bd.position.Set(x + (Math.random() - 0.5) * w * 0.7, y + (Math.random() - 0.5) * h * 0.7);
		bd.angle = Math.random() * 6;
		fd.shape = new b2PolygonShape();
		fd.shape.SetAsBox(hs, hs * (0.6 + Math.random() * 0.6));
		fd.density = 0.4; fd.friction = 0.6; fd.restitution = 0.35;
		var b = G.world.CreateBody(bd);
		b.CreateFixture(fd);
		b.SetLinearVelocity(new b2Vec2(vx + (Math.random() - 0.5) * 9, vy - Math.random() * 7));
		b.SetAngularVelocity((Math.random() - 0.5) * 20);
		var e = el('<rect x="' + (-hs * S) + '" y="' + (-hs * S * 0.8) + '" width="' + hs * 2 * S + '" height="' + hs * 1.6 * S + '" rx="2" fill="' + colour + '" stroke="rgba(0,0,0,.35)" stroke-width="1"/>');
		layers.fx.appendChild(e);
		b.SetUserData({ kind: "shard", el: e, life: 150 + Math.random() * 90 });
		G.shards.push(b);
	}
}

// ---- effects that are drawing only

function part(x, y, vx, vy, r, colour, life, g, grow) {
	if (G.parts.length > 420) return null;
	var e = document.createElementNS(NS, "circle");
	e.setAttribute("fill", colour);
	layers.fx.appendChild(e);
	var q = { el: e, x: x * S, y: y * S, vx: vx * S / 60, vy: vy * S / 60, r: r, life: life, max: life, g: g || 0, grow: grow || 0 };
	G.parts.push(q);
	return q;
}
function puff(x, y, n, colour, speed, size) {
	for (var i = 0; i < n; i++) {
		var a = Math.random() * 6.283, v = Math.random() * speed;
		part(x, y, Math.cos(a) * v, Math.sin(a) * v - 0.6, size * (0.5 + Math.random() * 0.6), colour, 28 + Math.random() * 24, -0.01, 0.25);
	}
}
// Fire: a ball that goes from white to yellow, orange and smoke as it dies
var FIRE = ["#4d4347", "#ff5a1f", "#ff9d2e", "#ffd75e", "#fff8d6"];
function fire1(x, y, vx, vy, r, life, grow) {
	var q = part(x, y, vx, vy, r, FIRE[4], life, -0.012, grow);
	if (q) q.fire = 5;
}
function fireball(x, y, n, speed, size) {
	for (var i = 0; i < n; i++) {
		var a = Math.random() * 6.283, v = Math.random() * speed;
		fire1(x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, Math.cos(a) * v, Math.sin(a) * v - 0.8, size * (0.5 + Math.random() * 0.7), 22 + Math.random() * 26, 0.35);
	}
}
// A short moment of slow motion that gives weight to a blast
function hitStop(ms) {
	if (G.over || G.timeScale < 1) return;
	G.timeScale = 0.3;
	G.slowTimer = setTimeout(function () { if (!G.over) G.timeScale = 1; }, ms);
}
function sparks(x, y, n, colour, speed) {
	for (var i = 0; i < n; i++) {
		var a = Math.random() * 6.283, v = (0.4 + Math.random() * 0.6) * speed;
		part(x, y, Math.cos(a) * v, Math.sin(a) * v, 2 + Math.random() * 2.5, colour, 18 + Math.random() * 22, 0.09, -0.04);
	}
}
function boomFx(x, y, R) {
	var px = x * S, py = y * S, a = el('<circle class="boomFlash" cx="' + px + '" cy="' + py + '" r="' + R * S * 0.85 + '"/>'),
		b = el('<circle class="boomRing" cx="' + px + '" cy="' + py + '" r="' + R * S + '"/>');
	layers.fx.appendChild(a); layers.fx.appendChild(b);
	var rays = '<g transform="translate(' + px + ',' + py + ')"><g class="boomRays">', c = el('<circle class="boomRing late" cx="' + px + '" cy="' + py + '" r="' + R * S * 1.25 + '"/>');
	for (var i = 0; i < 10; i++) {
		var an = i * 0.628 + Math.random() * 0.4, r0 = R * S * (0.3 + Math.random() * 0.2), r1 = R * S * (0.8 + Math.random() * 0.4);
		rays += '<line x1="' + (Math.cos(an) * r0).toFixed(0) + '" y1="' + (Math.sin(an) * r0).toFixed(0) + '" x2="' + (Math.cos(an) * r1).toFixed(0) + '" y2="' + (Math.sin(an) * r1).toFixed(0) + '"/>';
	}
	rays = el(rays + '</g></g>');
	layers.fx.appendChild(rays); layers.fx.appendChild(c);
	setTimeout(function () { a.remove(); b.remove(); rays.remove(); c.remove(); }, 700);
	fireball(x, y, Math.round(8 + R * 6), 1.5 + R * 1.6, 7 + R * 4);
	puff(x, y - 0.3, Math.round(4 + R * 2), "rgba(60,58,66,.6)", 1 + R * 0.6, 10 + R * 4);
	if (R >= 2.2) hitStop(130);
	sparks(x, y, Math.round(8 + R * 5), Math.random() < 0.5 ? "#ffd54f" : "#ff8a3d", 6 + R * 3);
	G.shake = Math.max(G.shake, R * 5);
	Sfx.boom(Math.min(1, R / 4));
	if (R >= 3.5) { pop(px, py - 40, T("¡BUM!"), "big"); flash(0.5); }
	// A scorch mark where it went off near the ground
	var gy = groundAt(x);
	if (Math.abs(y - gy) < 1.3 && layers.decals.childNodes.length < 40)
		layers.decals.appendChild(el('<ellipse cx="' + px + '" cy="' + (gy * S + 3) + '" rx="' + R * 11 + '" ry="' + (3 + R * 2) + '" fill="#000" opacity=".28"/>'));
}
function pop(x, y, text, cls) {
	var g = el('<g transform="translate(' + x.toFixed(0) + ',' + y.toFixed(0) + ')"><text class="pop ' + (cls || "") + '">' + text + '</text></g>');
	layers.fx.appendChild(g);
	setTimeout(function () { g.remove(); }, 1000);
}
function flash(v) {
	var f = $("flash");
	if (f.animate) f.animate([{ opacity: v }, { opacity: 0 }], { duration: 500, easing: "ease-out" });
}

// ---------------------------------------------------------------- shots

function spawnProj(type, team, x, y, vx, vy, grace, owner) {
	var W = type === "bomblet" ? { r: 0.17, density: 2, blast: WEAPONS.cluster.blast } : WEAPONS[type];
	var bd = new b2BodyDef(), fd = new b2FixtureDef();
	bd.type = b2Body.b2_dynamicBody;
	bd.bullet = true;
	bd.position.Set(x, y);
	fd.shape = new b2CircleShape(W.r);
	fd.density = W.density; fd.friction = 0.5; fd.restitution = W.bounce || 0.25;
	var b = G.world.CreateBody(bd), e = el('<g>' + Art.proj[type] + '</g>');
	b.CreateFixture(fd);
	b.SetLinearVelocity(new b2Vec2(vx, vy));
	layers.bodies.appendChild(e);
	b.SetUserData({ kind: "proj", type: type, team: team, el: e, blast: W.blast || null, split: W.split || 0, impact: W.impact || 1, grace: grace, owner: owner || null, age: 0, hits: 0, life: 170,
		pierce: W.pierce ? W.pierce.n : 0, seen: W.pierce ? [] : null, todo: [], burst: W.burst || null, bounces: 0, fuse: 0, fire: W.fire || null });
	G.projs.push(b);
	return b;
}
function removeProj(b) {
	var i = G.projs.indexOf(b);
	if (i < 0) return;
	G.projs.splice(i, 1);
	b.GetUserData().el.remove();
	G.world.DestroyBody(b);
}
function updateProjs() {
	G.projs.slice().forEach(function (b) {
		var d = b.GetUserData(), p = b.GetPosition(), v = b.GetLinearVelocity(), k;
		d.age++; d.grace--;
		if (p.x < -8 || p.x > 48 || p.y > GROUND + 5) return removeProj(b);
		if (d.boom) {
			var x = p.x, y = p.y;
			removeProj(b);
			return d.fire ? ignite(x, y, d.fire) : explode(x, y, d.blast, d.team);
		}
		// what the drill went through in this step
		while (d.todo.length) {
			var hitD = d.todo.shift(), hb = G.bodies.filter(function (o) { return o.GetUserData() === hitD; })[0];
			if (hb) { var hp0 = hb.GetPosition(); hurt(hb, WEAPONS.drill.pierce.dmg); sparks(hp0.x, hp0.y, 8, "#ffd54f", 5); Sfx.thud(6); }
			b.SetLinearVelocity(new b2Vec2(v.x * 0.82, v.y * 0.82));
		}
		// the bouncer goes off at its last bounce, or a while after the first one
		if (d.burst && (d.bounces >= d.burst.bounces || (d.bounces > 0 && ++d.fuse > 150))) {
			var bx = p.x, by = p.y, nb = d.burst.bomblets, tm = d.team, bl = d.burst.blast;
			removeProj(b);
			explode(bx, by, bl, tm);
			for (k = 0; k < nb; k++) { var ba = -Math.PI / 2 + (k - (nb - 1) / 2) * 0.55; spawnProj("bomblet", tm, bx, by - 0.4, Math.cos(ba) * 7, Math.sin(ba) * 7, 6); }
			return;
		}
		if (d.split && v.y > 0.5 && d.age > 18) {
			var sp = Math.hypot(v.x, v.y), an = Math.atan2(v.y, v.x);
			for (k = -1; k <= 1; k++) spawnProj("bomblet", d.team, p.x, p.y, Math.cos(an + k * 0.13) * sp * (1 - k * 0.04), Math.sin(an + k * 0.13) * sp * (1 - k * 0.04), 6);
			sparks(p.x, p.y, 10, "#d1b3ff", 5);
			Sfx.split();
			return removeProj(b);
		}
		if (!d.blast && !d.burst && d.hits > 0 && (--d.life <= 0 || (Math.hypot(v.x, v.y) < 0.4 && d.life < 140))) {
			puff(p.x, p.y, 5, "#ccc", 1.5, 7);
			return removeProj(b);
		}
		if (d.hits === 0) trail(d, p, v);
	});
}
// What a shot leaves behind in the air
function trail(d, p, v) {
	var sp = Math.hypot(v.x, v.y) || 1, ux = v.x / sp, uy = v.y / sp, r = Math.random;
	if (d.type === "missile") {
		fire1(p.x - ux * 0.75, p.y - uy * 0.75, -ux * 2 + (r() - 0.5) * 1.5, -uy * 2 + (r() - 0.5) * 1.5, 5 + r() * 3, 12 + r() * 8, -0.15);
		if (d.age % 2 === 0) part(p.x - ux * 0.9, p.y - uy * 0.9, (r() - 0.5) * 0.6, (r() - 0.5) * 0.6 - 0.3, 4 + r() * 3, "rgba(235,235,245,.6)", 50 + r() * 25, -0.004, 0.16);
		if (d.age % 5 === 0) sparks(p.x - ux * 0.7, p.y - uy * 0.7, 1, "#ffd75e", 3);
	} else if (d.type === "mega") {
		if (d.age % 2 === 0) part(p.x, p.y - 0.4, (r() - 0.5) * 0.5, -0.4, 8 + r() * 4, "rgba(50,48,56,.5)", 45, -0.004, 0.12);
		fire1(p.x, p.y - 0.75, (r() - 0.5) * 2, -1 - r() * 2, 2.5, 10, -0.1);
	} else if (d.type === "cluster" || d.type === "bomblet") {
		if (d.age % 2 === 0) part(p.x, p.y, (r() - 0.5) * 1.5, (r() - 0.5) * 1.5, d.type === "cluster" ? 4 : 2.5, r() < 0.5 ? "#d9c2ff" : "#ffe27a", 20 + r() * 10, 0.02, -0.1);
	} else if (d.type === "flame") {
		fire1(p.x - ux * 0.3, p.y - uy * 0.3, -ux + (r() - 0.5) * 2, -uy + (r() - 0.5) * 2, 6 + r() * 4, 14 + r() * 8, -0.15);
	} else if (d.type === "drill") {
		if (d.age % 3 === 0) sparks(p.x - ux * 0.4, p.y - uy * 0.4, 1, "#cfd8e3", 2);
	} else if (d.age % 2 === 0)
		part(p.x, p.y, 0, 0, 5, "rgba(70,70,80,.35)", 20, 0, -0.18);
}

// Every fixture a segment crosses, nearest first: [{b, d, x, y}]
function rayHits(x0, y0, x1, y1) {
	var out = [];
	G.world.RayCast(function (f, pt, nrm, fr) { out.push({ b: f.GetBody(), d: f.GetBody().GetUserData(), x: pt.x, y: pt.y, f: fr }); return 1; }, new b2Vec2(x0, y0), new b2Vec2(x1, y1));
	return out.sort(function (a, b) { return a.f - b.f; });
}
// Where a ray from the weapon d stops: the first thing that is not itself, debris, a shot or a clear block
function laserEnd(d, x0, y0, c, s) {
	var R = WEAPONS.laser.laser.range, hits = rayHits(x0, y0, x0 + c * R, y0 + s * R), through = [];
	for (var i = 0; i < hits.length; i++) {
		var h = hits[i];
		if (!h.d || h.d === d || h.d.kind === "shard" || h.d.kind === "proj") continue;
		if (h.d.kind === "block" && BLOCKS[h.d.type].clear) { through.push(h); continue; }
		return { x: h.x, y: h.y, hit: h, through: through };
	}
	return { x: x0 + c * R, y: y0 + s * R, hit: null, through: through };
}
function fireLaser(b, c, s) {
	var d = b.GetUserData(), p = b.GetPosition(), e = laserEnd(d, p.x, p.y, c, s), col = d.team === "p" ? "#6fd3ff" : "#ff6b5e";
	var line = el('<g><line class="beam glow" stroke="' + col + '" x1="' + (p.x + c * 0.8) * S + '" y1="' + (p.y + s * 0.8) * S + '" x2="' + e.x * S + '" y2="' + e.y * S + '"/>' +
		'<line class="beam" x1="' + (p.x + c * 0.8) * S + '" y1="' + (p.y + s * 0.8) * S + '" x2="' + e.x * S + '" y2="' + e.y * S + '"/></g>');
	layers.fx.appendChild(line);
	setTimeout(function () { line.remove(); }, 220);
	e.through.forEach(function (h) { sparks(h.x, h.y, 3, "#e6fbff", 2); });
	sparks(e.x, e.y, 14, col, 7);
	puff(e.x, e.y, 4, "rgba(255,255,255,.7)", 1.5, 8);
	if (e.hit && e.hit.d.maxhp) hurt(e.hit.b, WEAPONS.laser.laser.dmg);
}

// A fire bomb: what can burn around it catches fire, the rest is only singed
function ignite(x, y, F) {
	fireball(x, y, 16, 3.5, 10);
	puff(x, y - 0.3, 5, "rgba(60,58,66,.6)", 1.2, 10);
	G.shake = Math.max(G.shake, 6);
	Sfx.boom(0.35);
	G.bodies.forEach(function (b) {
		var d = b.GetUserData(), p = b.GetPosition(), dist = Math.hypot(p.x - x, p.y - y);
		if (dist >= F.radius + 0.5 || d.dead) return;
		if (d.kind === "block" && BLOCKS[d.type].burn) { d.burn = Math.max(d.burn, F.time); setLook(d); }
		else hurt(b, F.dmg * (1 - dist / (F.radius + 0.5)));
	});
}
// Called every 10 steps: burning blocks lose health and may set their neighbours alight
function burnTick() {
	var F = WEAPONS.flame.fire;
	G.bodies.forEach(function (b) {
		var d = b.GetUserData(), p = b.GetPosition();
		if (!(d.burn > 0) || d.dead) return;
		d.burn -= 10;
		hurt(b, 1.7);
		fire1(p.x + (Math.random() - 0.5) * d.w * 0.8, p.y - d.h * 0.3, (Math.random() - 0.5), -1.5 - Math.random(), 6 + Math.random() * 5, 18 + Math.random() * 10, 0.1);
		if (G.t % 30 === 0)
			G.bodies.forEach(function (o) {
				var od = o.GetUserData(), q = o.GetPosition();
				if (od.kind === "block" && BLOCKS[od.type].burn && !(od.burn > 0) && !od.dead && Math.abs(q.x - p.x) < d.w / 2 + od.w / 2 + 0.25 && Math.abs(q.y - p.y) < 1.25 && Math.random() < 0.3) { od.burn = F.time * 0.75; setLook(od); }
			});
		if (d.burn <= 0) setLook(d);
	});
}
// Called every 10 steps: each repairer mends the most damaged piece of its side that it can reach
function repairTick() {
	if (G.over || !G.armed) return;
	G.bodies.forEach(function (b) {
		var d = b.GetUserData(), R = d.kind === "block" && BLOCKS[d.type].repair;
		if (!R || d.dead || (d.rt += 10) < R.every) return;
		var p = b.GetPosition(), best = null, bk = 1;
		G.bodies.forEach(function (o) {
			var od = o.GetUserData(), q = o.GetPosition(), k = od.hp / od.maxhp;
			if (o !== b && od.team === d.team && !od.dead && k < bk && Math.hypot(q.x - p.x, q.y - p.y) <= R.radius) { bk = k; best = o; }
		});
		if (!best) return;
		d.rt = 0;
		var bd = best.GetUserData(), q = best.GetPosition(), got = Math.min(bd.maxhp - bd.hp, bd.kind === "core" ? R.hp / 2 : R.hp);
		bd.hp += got;
		bd.stage = bd.hp < bd.maxhp * 0.34 ? 2 : bd.hp < bd.maxhp * 0.67 ? 1 : 0;
		setLook(bd);
		var line = el('<line class="beam heal" x1="' + p.x * S + '" y1="' + p.y * S + '" x2="' + q.x * S + '" y2="' + q.y * S + '"/>');
		layers.fx.appendChild(line);
		setTimeout(function () { line.remove(); }, 300);
		pop(q.x * S, q.y * S - bd.h * 20 - 6, "+" + Math.round(got), "heal");
		squash(d, 0.8);
		if (bd.kind === "core") updateHud();
	});
}
function updateShards() {
	for (var i = G.shards.length - 1; i >= 0; i--) {
		var b = G.shards[i], d = b.GetUserData();
		if (--d.life <= 0 || b.GetPosition().y > GROUND + 8) {
			d.el.remove();
			G.world.DestroyBody(b);
			G.shards.splice(i, 1);
		}
	}
}

function fire(b, vx, vy) {
	var d = b.GetUserData(), p = b.GetPosition(), an = Math.atan2(vy, vx), c = Math.cos(an), s = Math.sin(an);
	d.aim = an; d.ammo--;
	if (d.ammoEl) d.ammoEl.textContent = d.ammo;
	if (G.phase === "live") {
		d.ready = false; d.cool = RELOAD;
		if (d.team === "p") {
			d.heat += HEAT_SHOT * diff().heat;
			if (d.heat >= 1) { d.heat = 1; d.hot = true; pop(p.x * S, p.y * S - 40, T("¡Sobrecalentada!"), "say"); Sfx.nope(); }
		}
	} else G.bodies.forEach(function (o) { o.GetUserData().ready = false; });
	setLook(d);
	if (WEAPONS[d.type].laser) fireLaser(b, c, s);
	else spawnProj(d.type, d.team, p.x + c * 0.8, p.y + s * 0.8, vx, vy, 12, d);
	b.SetAwake(true);
	b.ApplyImpulse(new b2Vec2(-c * 1.2, -s * 1.2), b.GetWorldCenter());
	squash(d, 1.2);
	puff(p.x + c * 1.1, p.y + s * 1.1, 6, "rgba(255,255,255,.8)", 2, 7);
	sparks(p.x + c, p.y + s, 6, "#ffd54f", 5);
	Sfx.shoot(d.type === "mega");
	if (d.type === "missile") { fireball(p.x - c * 0.6, p.y - s * 0.6, 8, 3, 7); puff(p.x - c, p.y - s, 8, "rgba(235,235,245,.7)", 3, 9); Sfx.whistle(); }
	// only the big one shakes the screen when it fires: a shake at every shot of a burst reads as flicker
	if (d.type === "mega") G.shake = Math.max(G.shake, 6);
	G.hitSum = 0;
	if (G.phase === "live") return;
	G.phase = "flight"; G.pt = 0; G.q = 0;
	$("hint").textContent = "";
}

// ---- the player's shot: a slingshot pulled back from the weapon

function aimDown(pt) {
	var best = null, bd = touch ? 2.6 : 1.4;
	weapons("p", true).forEach(function (b) {
		if (b.GetUserData().cool > 0 || b.GetUserData().hot) return;
		var p = b.GetPosition(), d = Math.hypot(p.x - pt.x / S, p.y - pt.y / S);
		if (d < bd) { bd = d; best = b; }
	});
	if (!best) return;
	var q = best.GetPosition();
	G.aim = touch ? { b: best, ox: q.x - pt.x / S, oy: q.y - pt.y / S, pull: TOUCH_PULL } : { b: best };
}
function aimShot() {
	var a = G.aim, p = a.b.GetPosition(), d = a.b.GetUserData(), dx = p.x - G.pointer.x / S - (a.ox || 0), dy = p.y - G.pointer.y / S - (a.oy || 0), len = Math.hypot(dx, dy) || 0.001;
	var power = Math.min(1, len / (a.pull || MAX_PULL)), sp = WEAPONS[d.type].speed * power;
	return { power: power, vx: dx / len * sp, vy: dy / len * sp, ux: dx / len, uy: dy / len };
}
function aimUp() {
	if (!G.aim) return;
	var b = G.aim.b, s = aimShot();
	G.aim = null;
	layers.aim.innerHTML = "";
	if (s.power < 0.12 || G.bodies.indexOf(b) < 0 || b.GetUserData().ammo <= 0) return;
	fire(b, s.vx, s.vy);
}
function drawAim() {
	var a = G.aim;
	if (!a) { if (layers.aim.firstChild) layers.aim.innerHTML = ""; return; }
	var s = aimShot(), p = a.b.GetPosition(), d = a.b.GetUserData(), pull = s.power * MAX_PULL;
	d.aim = Math.atan2(s.uy, s.ux);
	Sfx.stretch(s.power);
	var col = "hsl(" + Math.round(50 - s.power * 45) + ",100%,55%)", kx = (p.x - s.ux * pull) * S, ky = (p.y - s.uy * pull) * S;
	var h = '<line class="strand" stroke="' + col + '" x1="' + p.x * S + '" y1="' + p.y * S + '" x2="' + kx + '" y2="' + ky + '"/><circle class="knob" cx="' + kx + '" cy="' + ky + '" r="9"/>';
	// The whole flight, step by step as Box2D will do it, until it meets the ground or a piece
	// (anything but the weapon itself, shards and other shots); a target marks where it lands
	// How much of it is shown depends on the difficulty: all of it, or only its first steps and no target.
	var x = p.x + s.ux * 0.8, y = p.y + s.uy * 0.8, vx = s.vx, vy = s.vy, px = x, py = y, land = null, guide = diff().guide, steps = guide || 720;
	if (WEAPONS[d.type].laser) {
		// a laser goes straight: a line up to where it stops, or only its first metres
		var le = laserEnd(d, p.x, p.y, s.ux, s.uy), ll = Math.hypot(le.x - p.x, le.y - p.y), show = guide ? Math.min(ll, guide * 0.16) : ll;
		if (s.power >= 0.12) {
			h += '<line class="laserGuide" x1="' + x * S + '" y1="' + y * S + '" x2="' + (p.x + s.ux * show) * S + '" y2="' + (p.y + s.uy * show) * S + '"/>';
			if (!guide) land = { x: le.x, y: le.y };
		}
		steps = 0;
	}
	for (var i = 1; i <= steps && s.power >= 0.12 && !land; i++) {
		vy += GRAV * DT; x += vx * DT; y += vy * DT;
		if (i % 2 === 0) {
			var hit = G.world.RayCastOne(new b2Vec2(px, py), new b2Vec2(x, y)), hd = hit && hit.GetBody().GetUserData();
			if (hd && hd !== d && hd.kind !== "shard" && hd.kind !== "proj") {
				// walk back along the segment to the edge of what was hit
				for (var k = 0; k < 8; k++) { var mx = (px + x) / 2, my = (py + y) / 2; if (hit.TestPoint(new b2Vec2(mx, my))) { x = mx; y = my; } else { px = mx; py = my; } }
				land = { x: px, y: py };
			} else { px = x; py = y; }
		}
		if (x < -6 || x > 46 || y > 23) break;
		if (i % 3 === 0 && !land) h += '<circle class="dotp" cx="' + (x * S).toFixed(1) + '" cy="' + (y * S).toFixed(1) + '" r="' + (i < 60 ? 5.5 - i * 0.04 : 3.1).toFixed(1) + '" opacity="' + (i < 60 ? 1 : 0.8) + '"/>';
	}
	if (land && !guide) h += '<g class="landing" transform="translate(' + (land.x * S).toFixed(1) + ',' + (land.y * S).toFixed(1) + ')"><circle r="15"/><circle r="5" class="c"/><path d="M-23,0 h13 M10,0 h13 M0,-23 v13 M0,10 v13"/></g>';
	// Angle and power, next to the pointer
	var deg = Math.round(Math.atan2(-s.uy, Math.abs(s.ux)) * 57.296), lx = Math.max(70, Math.min(1530, a.ox !== undefined ? p.x * S : kx)), ly = Math.max(40, a.ox !== undefined ? p.y * S - 62 : ky - 38);   // over the weapon when a finger would hide it
	h += '<g transform="translate(' + lx.toFixed(0) + ',' + ly.toFixed(0) + ')"><rect class="aimBox" x="-58" y="-22" width="116" height="40" rx="8"/>' +
		'<text class="aimText" y="-3">' + deg + '°  ' + Math.round(s.power * 100) + '%</text>' +
		'<rect class="aimBarBg" x="-48" y="4" width="96" height="7" rx="3.5"/><rect class="aimBar" x="-48" y="4" width="' + (96 * s.power).toFixed(0) + '" height="7" rx="3.5" fill="' + col + '"/></g>';
	layers.aim.innerHTML = h;
}

// ---- the enemy's shot: a ballistic solution, spoilt by an error that shrinks every turn

// mode 0: the path must be free of its own base and of the construction in the middle;
// 1: only of its own base (it will chew through the middle); 2: fire anyway
function aiSolve(b, mode) {
	var d = b.GetUserData(), W = WEAPONS[d.type], o = b.GetPosition(), ws = weapons("p"), core = coreOf("p");
	var tb = core && (Math.random() < 0.72 || !ws.length) ? core : ws.length ? pick(ws) : core;
	if (!tb) return null;
	var t = tb.GetPosition(), dx = o.x - t.x, up = o.y - t.y, cands = [], deg, th, v;
	var err = Math.max(0.02, LEVELS[G.level].ai.err * diff().err * Math.pow(0.9, G.turnNo - 1));
	if (W.laser) {
		// a straight shot: only if nothing of its own (or, at first, of the middle) or the ground is in the way
		var la = Math.atan2(t.y - o.y, t.x - o.x), e = laserEnd(d, o.x, o.y, Math.cos(la), Math.sin(la)), ht = e.hit && e.hit.d;
		if (mode < 2 && (!ht || ht.kind === "ground" || ht.team === "e" || (mode < 1 && ht.team === "n"))) return null;
		la += gauss() * err * 0.4;
		return { vx: Math.cos(la) * 10, vy: Math.sin(la) * 10 };
	}
	for (deg = 24; deg <= 80; deg += 2) {
		th = deg * Math.PI / 180;
		var c = Math.cos(th), den = 2 * c * c * (dx * Math.tan(th) - up);
		if (den <= 0) continue;
		v = Math.sqrt(GRAV * dx * dx / den);
		if (v <= W.speed && clearPath(b, o, th, v, dx, mode, W.r + 0.1)) cands.push([th, v]);
	}
	if (cands.length) { var r = Math.random(); th = cands[Math.floor(r * r * cands.length)]; v = th[1]; th = th[0]; }
	else if (mode < 2) return null;
	else { th = 0.95; v = Math.min(W.speed, Math.sqrt(GRAV * Math.abs(dx)) * 1.02); }
	v *= 1 + gauss() * err;
	th += gauss() * err * 0.5;
	return { vx: -Math.cos(th) * v, vy: -Math.sin(th) * v };
}
function clearPath(self, o, th, v, dx, mode, margin) {
	if (mode >= 2) return true;
	var T = dx / (v * Math.cos(th)), solid = G.bodies.filter(function (b) {
		var t = b.GetUserData().team;
		return b !== self && t !== "p" && (mode < 1 || t !== "n");
	});
	for (var i = 1; i <= 90; i++) {
		var tt = T * i / 91, x = o.x - v * Math.cos(th) * tt, y = o.y - v * Math.sin(th) * tt + GRAV * tt * tt / 2;
		if (y > groundAt(x) - margin) return false;
		for (var k = 0; k < solid.length; k++) {
			var p = solid[k].GetPosition(), d = solid[k].GetUserData();
			if (Math.abs(p.x - x) < d.w / 2 + margin && Math.abs(p.y - y) < d.h / 2 + margin) return false;
		}
	}
	return true;
}

// ---------------------------------------------------------------- turns

function beginTurn(team, second) {
	if (G.over) return;
	G.projs.slice().forEach(removeProj);
	G.turn = team;
	var ws = weapons(team, true);
	if (!ws.length) {
		if (second) return tie();
		toast(T(team === "p" ? "¡No te queda munición!" : "¡El enemigo no tiene munición!"), true);
		return beginTurn(team === "p" ? "e" : "p", true);
	}
	if (team === "p") {
		G.turnNo++;
		ws.forEach(function (b) { b.GetUserData().ready = true; });
		toast(T("¡Tu turno!")); Sfx.turn();
		$("turn").textContent = T("Tu turno");
		$("hint").textContent = T("Elige un arma: arrastra hacia atrás desde ella y suelta para disparar. Un disparo por turno.");
		G.phase = "aim";
	} else {
		if (!aiPick(ws)) return;
		toast(T("Turno enemigo")); Sfx.enemy();
		$("turn").textContent = T("Turno enemigo");
		$("hint").textContent = "";
		G.phase = "ai"; G.pt = 0;
	}
}
// The enemy chooses its shot: the first weapon with a free line of fire; failing that, one that can at least open a way
function aiPick(ws) {
	var b = null, shot = null, mode, i;
	ws.sort(function () { return Math.random() - 0.5; });
	for (mode = 0; mode < 3 && !shot; mode++)
		for (i = 0; i < ws.length && !shot; i++) { b = ws[i]; shot = aiSolve(b, mode); }
	G.ai = shot ? { b: b, shot: shot, from: b.GetUserData().aim, to: Math.atan2(shot.vy, shot.vx), t: 0 } : null;
	return G.ai;
}
// Continuous fire: weapons reload, the enemy shoots at its cadence, and it is a tie when nobody can shoot any more
function beginLive() {
	G.phase = "live"; G.q = 0;
	G.aiT = Math.round(LEVELS[G.level].ai.rate * diff().rate * 30);
	weapons("p", true).forEach(function (b) { b.GetUserData().ready = true; });
	Sfx.turn();
	$("turn").textContent = T("Fuego continuo");
	$("hint").textContent = T("Arrastra hacia atrás desde cualquier arma y suelta. Puedes disparar a ráfagas, pero el arma se calienta: si llega al rojo, toca esperar.");
}
function liveLogic() {
	G.bodies.forEach(function (b) {
		var d = b.GetUserData();
		if (d.cool > 0 && --d.cool === 0) { d.ready = d.team === "p" && d.ammo > 0 && !d.hot; setLook(d); }
		if (d.heat > 0) {
			d.heat = Math.max(0, d.heat - HEAT_COOL);
			if (d.hot && d.heat < HEAT_OK) { d.hot = false; d.ready = d.ammo > 0 && d.cool <= 0; setLook(d); }
			if (d.hot && G.t % 7 === 0) { var hp1 = b.GetPosition(); part(hp1.x + (Math.random() - 0.5) * 0.5, hp1.y - 0.5, 0, -0.8, 5, "rgba(240,240,250,.6)", 26, -0.01, 0.2); }
		}
	});
	var a = G.ai;
	if (a) {
		if (G.bodies.indexOf(a.b) < 0) G.ai = null;
		else {
			a.b.GetUserData().aim = a.from + (a.to - a.from) * Math.min(1, ++a.t / 35);
			if (a.t >= 45) { G.ai = null; G.turnNo++; fire(a.b, a.shot.vx, a.shot.vy); G.aiT = Math.round(LEVELS[G.level].ai.rate * diff().rate * 60); }
		}
	} else if (--G.aiT <= 0) {
		var ws = weapons("e", true);
		if (!ws.length || !aiPick(ws)) G.aiT = 60;
	}
	if (!G.projs.length && !weapons("p", true).length && !weapons("e", true).length && quiet()) { if (++G.q > 90) tie(); }
	else G.q = 0;
}
function otherTurn() { beginTurn(G.turn === "p" ? "e" : "p"); }
function tie() {
	G.over = "tie"; G.phase = "over";
	G.resultTimer = setTimeout(showResult, 1200);
}
function quiet() {
	for (var i = 0; i < G.bodies.length; i++) {
		var b = G.bodies[i], v = b.GetLinearVelocity();
		if (b.IsAwake() && (Math.hypot(v.x, v.y) > 0.35 || Math.abs(b.GetAngularVelocity()) > 0.5)) return false;
	}
	return true;
}
function phaseLogic() {
	G.pt++;
	if (G.phase === "settle") {
		// 3, 2, 1, fire: one number a second while the base settles, so the player is ready when it starts
		var cy = (900 - VIEW.top) / 2 + 40;
		if (G.pt === 30 || G.pt === 90 || G.pt === 150) { pop(800, cy, String(3 - (G.pt - 30) / 60), "big count"); Sfx.click(); }
		if (G.pt > 210) { G.armed = true; G.turnNo = 0; pop(800, cy, T("¡Fuego!"), "big count"); if (liveMode()) beginLive(); else beginTurn("p"); }
	} else if (G.phase === "live") {
		liveLogic();
	} else if (G.phase === "flight") {
		G.q = !G.projs.length && quiet() ? G.q + 1 : 0;
		if (G.q > 35 || G.pt > 660) otherTurn();
	} else if (G.phase === "ai") {
		var a = G.ai, d = a.b.GetUserData();
		if (G.bodies.indexOf(a.b) < 0) return beginTurn("e");
		d.aim = a.from + (a.to - a.from) * Math.min(1, G.pt / 40);
		if (G.pt >= 55) { G.ai = null; fire(a.b, a.shot.vx, a.shot.vy); }
	}
}
$("btnPass").onclick = function () {
	if (G.phase !== "aim") return;
	G.aim = null;
	G.bodies.forEach(function (b) { b.GetUserData().ready = false; });
	Sfx.click();
	otherTurn();
};

// ---------------------------------------------------------------- the end of a battle

function updateHud() {
	["p", "e"].forEach(function (t) {
		var c = coreOf(t), d = c && c.GetUserData();
		$(t === "p" ? "hpP" : "hpE").style.width = (d && !d.dead ? Math.max(0, d.hp / d.maxhp * 100) : 0) + "%";
	});
}
function showResult() {
	var win = G.over === "p", core = coreOf("p"), frac = core ? Math.max(0, core.GetUserData().hp / CORE_HP) : 0;
	var healthy = win && frac >= 0.5, pretty = win && G.beauty.flowers >= 2, stars = win ? 1 + healthy + pretty : 0, lines = "", s = "", i;
	if (win) {
		if (stars > getStars(G.level)) localStorage.setItem("base.stars." + G.level, stars);
		lines = "<li>⭐ " + T("Núcleo enemigo destruido") + "</li><li>" + (healthy ? "⭐" : "✖") + " " + T("Tu núcleo conserva el {0}% (hace falta el 50%)", Math.round(frac * 100)) + "</li>" +
			"<li>" + (pretty ? "⭐" : "✖") + " " + T("Base bonita: {0} (hacen falta 2 flores)", G.beauty.flowers ? "🌸".repeat(G.beauty.flowers) : T("ninguna flor")) + "</li>";
		Sfx.win();
	} else {
		lines = G.over === "tie" ? "<li>" + T("Nadie tiene munición ya. Reconstruye y vuelve a intentarlo.") + "</li>" : "<li>" + T("Han destruido tu núcleo.") + "</li><li>" + T("Prueba con más muros, o un techo sobre el núcleo.") + "</li>";
		Sfx.lose();
	}
	for (i = 0; i < 3; i++) s += '<i class="' + (stars > i ? "on" : "") + '" style="animation-delay:' + (0.3 + i * 0.25) + 's">⭐</i>';
	$("resTitle").textContent = T(win ? "¡Victoria!" : G.over === "tie" ? "¡Empate!" : "Derrota");
	$("resStars").innerHTML = s;
	$("resLines").innerHTML = lines;
	$("resNext").style.display = win && G.level + 1 < LEVELS.length ? "" : "none";
	$("result").className = "panel card show " + (win ? "win" : "lose");
}
$("resMenu").onclick = $("btnMenu").onclick = function () { Sfx.click(); showMenu(); };
$("resRetry").onclick = $("btnRestart").onclick = function () { if (G.phase !== "menu") { Sfx.click(); openLevel(G.level, true); } };
$("resNext").onclick = function () { Sfx.click(); openLevel(G.level + 1); };
$("btnSound").onclick = function () { $("btnSound").classList.toggle("off", !Sfx.toggle()); };
$("btnSound").classList.toggle("off", !Sfx.isOn());

// ---------------------------------------------------------------- the loop

function step() {
	G.t++;
	var i, b, d;
	if (G.world && G.phase !== "build" && G.phase !== "menu") {
		for (b = G.world.GetBodyList(); b; b = b.GetNext()) {
			d = b.GetUserData();
			if (d) { var v = b.GetLinearVelocity(); d.pvx = v.x; d.pvy = v.y; }
		}
		for (var pi = 0; pi < G.projs.length; pi++) { var pd = G.projs[pi].GetUserData(), pp = G.projs[pi].GetPosition(); pd.px = pp.x; pd.py = pp.y; }
		G.world.Step(DT, 8, 3);
		G.world.ClearForces();
		updateProjs();
		while (G.dead.length) destroy(G.dead.shift());
		updateShards();
		if (G.t % 8 === 0) moods();
		if (G.t % 10 === 0) { burnTick(); repairTick(); }
		// A piece pushed off the sides of the screen is lost (a weapon out there could go on firing unseen)
		if (G.t % 10 === 0)
			G.bodies.slice().forEach(function (b) {
				var p = b.GetPosition(), d = b.GetUserData(), half = Math.max(d.w, d.h) / 2;
				if (p.y > 22.3 && !d.dead) puff(p.x, 21.9, 8, "#d6f1ff", 3, 16);   // into the water of the ravine
				if ((p.y > 22.3 || p.x < -half || p.x > 1600 / S + half) && !d.dead) { d.dead = true; G.dead.push(b); }
			});
		if (!G.over) phaseLogic();
	}
	for (i = G.parts.length - 1; i >= 0; i--) {
		var q = G.parts[i];
		q.vy += q.g; q.x += q.vx; q.y += q.vy; q.r = Math.max(0.2, q.r + q.grow);
		if (--q.life <= 0) { q.el.remove(); G.parts.splice(i, 1); }
	}
	if (G.shake > 0.2) G.shake *= 0.88; else G.shake = 0;
}

function moods() {
	var threat = { p: false, e: false };
	G.projs.forEach(function (b) { threat[b.GetUserData().team === "p" ? "e" : "p"] = true; });
	if (G.phase === "ai" || G.ai) threat.p = true;
	if (G.aim && aimShot().power > 0.3) threat.e = true;
	G.bodies.forEach(function (b) {
		var d = b.GetUserData(), v = b.GetLinearVelocity();
		if (d.ouch > 0) { d.ouch -= 8; d.mood = "ouch"; }
		else if (G.over && d.team !== "n") d.mood = d.team === G.over ? "happy" : "sad";
		else if (threat[d.team] || Math.hypot(v.x, v.y) > 2.5) d.mood = "scared";
		else d.mood = "idle";
		setLook(d);
	});
}

var lastT = 0, acc = 0;
function render() {
	var i, b, d, p, a, tr, look = null, mix = Math.max(0, Math.min(1, acc / DT));
	if (G.projs.length) { p = G.projs[0].GetPosition(); look = { x: p.x, y: p.y }; }
	else if (G.aim) look = { x: G.pointer.x / S, y: G.pointer.y / S };
	for (i = 0; i < G.bodies.length; i++) {
		b = G.bodies[i]; d = b.GetUserData(); p = b.GetPosition(); a = b.GetAngle();
		tr = "translate(" + (p.x * S).toFixed(1) + " " + (p.y * S).toFixed(1) + ") rotate(" + (a * 57.296).toFixed(1) + ")";
		if (tr !== d.tr) { d.tr = tr; d.el.setAttribute("transform", tr); }
		if (d.barrel) {
			tr = "rotate(" + ((d.aim - a) * 57.296).toFixed(0) + ")";
			if (tr !== d.btr) { d.btr = tr; d.barrel.setAttribute("transform", tr); }
		}
		if (d.pup) {
			var lx, ly;
			if (look) { lx = look.x - p.x; ly = look.y - p.y; var ll = Math.hypot(lx, ly) || 1; lx /= ll; ly /= ll; }
			else { lx = Math.sin(G.t * 0.011 + d.wander) * 0.8; ly = Math.sin(G.t * 0.007 + d.wander * 2) * 0.4; }
			var ca = Math.cos(-a), sa = Math.sin(-a);
			tr = "translate(" + ((lx * ca - ly * sa) * 2.3).toFixed(1) + " " + ((lx * sa + ly * ca) * 2.3).toFixed(1) + ")";
			if (tr !== d.ptr) { d.ptr = tr; d.pup.setAttribute("transform", tr); }
		}
		if (d.ready !== d.wasReady) { d.wasReady = d.ready; setLook(d); }
		if (d.heatEl) {
			var hw = Math.round(d.heat * 20);
			if (hw !== d.hw) { d.hw = hw; d.heatEl.setAttribute("width", hw); d.heatEl.setAttribute("fill", d.heat < 0.5 ? "#ffd54f" : d.heat < 0.8 ? "#ff9d2e" : "#ff3b30"); }
		}
	}
	for (i = 0; i < G.projs.length; i++) {
		b = G.projs[i]; d = b.GetUserData(); p = b.GetPosition();
		// a shot is drawn between its last two steps, by how far the clock is into the next one: it moves evenly
		// whatever the rhythm of the frames
		if (d.px !== undefined) p = { x: d.px + (p.x - d.px) * mix, y: d.py + (p.y - d.py) * mix };
		var v = b.GetLinearVelocity(), ang = d.type === "missile" || d.type === "drill" || d.type === "flame" ? Math.atan2(v.y, v.x) : d.type === "mega" ? 0 : b.GetAngle();
		d.el.setAttribute("transform", "translate(" + (p.x * S).toFixed(1) + " " + (p.y * S).toFixed(1) + ") rotate(" + (ang * 57.296).toFixed(0) + ")");
	}
	for (i = 0; i < G.shards.length; i++) {
		b = G.shards[i]; d = b.GetUserData(); p = b.GetPosition();
		d.el.setAttribute("transform", "translate(" + (p.x * S).toFixed(1) + " " + (p.y * S).toFixed(1) + ") rotate(" + (b.GetAngle() * 57.296).toFixed(0) + ")");
		if (d.life < 40) d.el.setAttribute("opacity", (d.life / 40).toFixed(2));
	}
	for (i = 0; i < G.parts.length; i++) {
		var q = G.parts[i];
		q.el.setAttribute("cx", q.x.toFixed(1)); q.el.setAttribute("cy", q.y.toFixed(1));
		q.el.setAttribute("r", q.r.toFixed(1)); q.el.setAttribute("opacity", (q.fire ? Math.min(1, q.life / q.max * 2.2) : q.life / q.max).toFixed(2));
		if (q.fire) { var fs = Math.min(4, Math.floor(q.life / q.max * 5)); if (fs !== q.fire) { q.fire = fs; q.el.setAttribute("fill", FIRE[fs]); } }
	}
	tr = G.shake ? "translate(" + ((Math.random() - 0.5) * G.shake).toFixed(1) + " " + ((Math.random() - 0.5) * G.shake).toFixed(1) + ")" : "";
	if (tr !== G.camTr) { G.camTr = tr; $("cam").setAttribute("transform", tr); }
	drawAim();
}

function frame(ts) {
	var dt = Math.min(0.05, (ts - lastT) / 1000 || 0), n = 0;
	lastT = ts;
	// Screens draw at 60 or 120 Hz, but the time between two frames wobbles a little, and with the raw time some
	// frames would get two steps of physics and others none: a fast shot then moves in fits and starts. A frame
	// that lasts about one step, or about half of one, counts as exactly that.
	if (Math.abs(dt - DT) < DT * 0.2) dt = DT;
	else if (Math.abs(dt - DT / 2) < DT * 0.1) dt = DT / 2;
	acc += dt * G.timeScale;
	while (acc >= DT && n < 4) { step(); acc -= DT; n++; }
	if (n === 4) acc = 0;
	render();
	requestAnimationFrame(frame);
}

// The stage is 16:9 on a wide screen and grows taller, up to 4:3, on a squarer one (an iPad) so that it fills it.
// The scene keeps its 1600 x 900 and its coordinates: the extra height is sky, VIEW.top units above y = 0.
var VIEW = { top: 0, h: 900 };
function fit() {
	var ratio = Math.max(9 / 16, Math.min(3 / 4, window.innerHeight / window.innerWidth));
	var w = Math.min(window.innerWidth, window.innerHeight / ratio);
	stage.style.width = w + "px";
	stage.style.height = w * ratio + "px";
	stage.style.fontSize = w / 100 + "px";
	VIEW.h = Math.round(1600 * ratio); VIEW.top = VIEW.h - 900;
	svg.setAttribute("viewBox", "0 " + (-VIEW.top) + " 1600 " + VIEW.h);
}
window.addEventListener("resize", fit);
window.addEventListener("orientationchange", function () { setTimeout(fit, 200); });
document.addEventListener("gesturestart", function (e) { e.preventDefault(); });
window.addEventListener("keydown", function (e) {
	if (e.key === "Escape" && G.phase === "build") { G.sel = null; setInfo(null); showGhost(null); drawBuild(); }
});

// For testing from the console
window.Base = { G: G, groundAt: groundAt, genEnemy: genEnemy, genMiddle: genMiddle, rng: rng, openLevel: openLevel, startBattle: startBattle, step: step, fire: fire, weapons: weapons, coreOf: coreOf, aiSolve: aiSolve };

fit();
showMenu();
requestAnimationFrame(frame);
})();
