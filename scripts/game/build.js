// The Base. The build phase: the player's layout, the palette and the cards of the pieces.
"use strict";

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
	var c = $("card"), r = it.getBoundingClientRect(), sr = stageEl.getBoundingClientRect(), em = sr.width / 100;
	if (!infoOn()) return;
	// with a finger the card stays up, so it has a cross to close it
	c.innerHTML = (touch ? '<button class="x" aria-label="' + T("Cerrar") + '"><svg viewBox="0 0 24 24"><path d="M6,6 L18,18 M18,6 L6,18"/></svg></button>' : '') + cardHtml(it.dataset.type);
	c.classList.toggle("sticky", touch);
	// with the mouse, over the piece of the palette; with a finger it stays up, so in the middle of the screen, clear of
	// both zones (css lifts it): over the palette it covered the cells around the core
	c.style.left = (touch ? (sr.width - 25 * em) / 2 : Math.max(em, Math.min(sr.width - 26 * em, r.left - sr.left + r.width / 2 - 12.5 * em))) + "px";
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
$("btnGo").onclick = function () { startBattle(); };
