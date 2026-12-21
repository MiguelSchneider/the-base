// The Base. Damage, explosions, the end of a core, debris.
"use strict";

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
	flashScreen(1);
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
