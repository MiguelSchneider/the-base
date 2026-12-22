// The Base. Aiming: the player's slingshot with its guide, and the enemy's ballistic solution.
"use strict";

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
	if (power >= 0.12) a.far = true; // pulled: letting go near the start now cancels, it is not a tap
	return { power: power, vx: dx / len * sp, vy: dy / len * sp, ux: dx / len, uy: dy / len };
}
function aimUp() {
	if (!G.aim) return;
	var a = G.aim, b = a.b, s = aimShot();
	G.aim = null;
	layers.aim.innerHTML = "";
	var d = b.GetUserData();
	if (G.bodies.indexOf(b) < 0 || d.ammo <= 0) return;
	// A tap on a weapon, with no pull, repeats its last shot: aiming every shot again is too slow for a burst
	if (s.power < 0.12) { if (!d.last || a.far) return; s = d.last; }
	d.last = { vx: s.vx, vy: s.vy };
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
