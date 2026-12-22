// The Base. The menu: language, levels in pages, the settings panel.
"use strict";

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
	stageEl.classList.remove("build");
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
	offlineState();
}
// Says, under the settings, whether this browser keeps a copy of the game for playing without a connection:
// the copy belongs to the place the game is opened from (the browser, or the icon on the home screen)
function offlineState() {
	var box = $("offlineState");
	function say(cls, text) { box.className = cls; box.textContent = text; }
	if (!("serviceWorker" in navigator) || !window.caches) return say("no", T("Sin conexión: no disponible en este navegador"));
	say("", T("Sin conexión: guardando el juego…"));
	Promise.all([navigator.serviceWorker.getRegistration(), caches.keys()]).then(function (r) {
		var name = r[1].filter(function (k) { return k.indexOf("the-base-") === 0; }).pop();
		if (!r[0] || !name) return say("no", T("Sin conexión: todavía no hay copia. Abre el juego otra vez con conexión."));
		return caches.open(name).then(function (c) { return c.keys(); }).then(function (keys) {
			var need = Array.prototype.map.call(document.querySelectorAll("script[src], link[rel=stylesheet]"), function (n) { return (n.src || n.href).split("?")[0]; });
			var have = keys.map(function (k) { return k.url.split("?")[0]; });
			var miss = need.filter(function (u) { return have.indexOf(u) < 0; }).length;
			if (miss) say("no", T("Sin conexión: faltan {0} ficheros. Abre el juego otra vez con conexión.", miss));
			else say("ok", T("Sin conexión: copia lista ✓") + " (" + name.replace("the-base-", "") + ")");
		});
	}).catch(function () { say("no", T("Sin conexión: no disponible en este navegador")); });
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
