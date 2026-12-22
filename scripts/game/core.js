// The Base: build a base around your core, then trade shots with the enemy base.
// Physics is Box2dWeb (1 unit = 1 cell = 40 px); everything is drawn with SVG.
//
// The game is split over the files of scripts/game/, loaded in this order by index.html: core, menu, level,
// build, input, world, damage, effects, shots, aim, turns, main. They are plain scripts that share the global
// scope (no build step, no modules): a function of one file is called from any other. So a name declared at the
// top of one of them is taken in all (and it must not be the id of an element of the page: older Safari does not
// let a global shadow it), and what a file runs while it loads (beyond declaring functions and adding
// listeners) may only use what its own file or an earlier one declares. main.js, the last one, starts the game.
//
// This file: constants, settings, the state of the game (G) and small helpers; the land.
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
	stageEl.classList.toggle("pro", proMode());
}
function diff() { return DIFFS[localStorage.getItem("base.diff")] || DIFFS.normal; }
// Continuous fire heats the player's weapons: a shot adds HEAT_SHOT (times the difficulty), HEAT_COOL goes every step;
// at 1 the weapon is too hot and cannot fire until it is back under HEAT_OK. A burst is a choice, not the rule.
var HEAT_SHOT = 0.3, HEAT_COOL = 0.004, HEAT_OK = 0.3;
var RELOAD = 15, AMMO_LIVE = 2; // steps a player's weapon takes to reload, and the factor on ammo, in continuous fire
function ammoOf(type) { return WEAPONS[type].ammo * (liveMode() ? AMMO_LIVE : 1); }
function freeMode() { return unlockAll || localStorage.getItem("base.free") === "on"; }

function $(id) { return document.getElementById(id); }
var stageEl = $("stage"), svgEl = $("svg");
var layers = { scenery: $("scenery"), decals: $("decals"), zone: $("zone"), bodies: $("bodies"), fx: $("fx"), aim: $("aim") };
// In the WebView of the Android app the scenery stands still. Whatever moves by itself there (clouds, windmills, stars)
// is a layer of its own for the browser, and with those layers under it the WebView stops painting what changes
// every frame above them: the aiming guide, and with it the top bar. Each cloud stays where its drift had it at the
// start; the waterfall keeps flowing, because it is repainted and makes no layer.
var STILL = /; wv\)/.test(navigator.userAgent);
// and the panels over the drawing (top bar, palette, hint...) each get a layer of their own (.still in style.css): sharing
// one with the drawing, they vanished for a frame every now and then while it was repainted
if (STILL) stageEl.classList.add("still");
function stillScenery() {
	if (!STILL) return;
	var all = layers.scenery.querySelectorAll("*"), i, el, cs;
	for (i = 0; i < all.length; i++) {
		el = all[i]; cs = getComputedStyle(el);
		if (cs.animationName === "none" || cs.animationName === "flow") continue;
		if (el.classList.contains("cloud")) el.setAttribute("transform", "translate(" + (-220 + 2040 * -parseFloat(cs.animationDelay) / parseFloat(cs.animationDuration)).toFixed(0) + ",0)");
		el.style.animation = "none";
	}
}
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

function showToast(text, small) {
	var t = $("toast");
	t.textContent = text;
	t.className = small ? "small" : "";
	void t.offsetWidth;
	t.classList.add("show");
}
function getStars(n) { return +localStorage.getItem("base.stars." + n) || 0; }
