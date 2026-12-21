// The Base. Effects that are drawing only: particles, fire, blasts, pops.
"use strict";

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
	if (R >= 3.5) { pop(px, py - 40, T("¡BUM!"), "big"); flashScreen(0.5); }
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
function flashScreen(v) {
	var f = $("flash");
	if (f.animate) f.animate([{ opacity: v }, { opacity: 0 }], { duration: 500, easing: "ease-out" });
}
