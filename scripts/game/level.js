// The Base. A level: its scene, the enemy base and the construction in the middle.
"use strict";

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
	stillScenery();
	G.enemy = genEnemy(n, rnd);
	G.pieces = loadLayout(n);
	G.sel = null; G.drag = null;
	G.phase = "build";
	$("menu").classList.remove("show");
	$("result").classList.remove("show");
	stageEl.classList.add("build");
	$("levelName").textContent = T("Nivel {0}", n + 1) + " · " + T(L.name);
	$("turn").textContent = T("Construye tu base");
	$("hpP").style.width = $("hpE").style.width = "100%";
	drawZone();
	renderPalette();
	drawBuild();
	var msg = [];
	if (G.from !== null) msg.push(T(G.lost > 1 ? "Tu base del nivel {0} ({1} piezas no están en este)" : G.lost ? "Tu base del nivel {0} (1 pieza no está en este)" : "Tu base del nivel {0}", G.from + 1, G.lost));
	if (L.news.length) msg.push(T("Nuevo: {0}", L.news.map(nameOf).join(T(" y "))));
	if (!keep && msg.length) showToast(msg.join(" · "), true);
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
