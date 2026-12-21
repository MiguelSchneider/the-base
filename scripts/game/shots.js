// The Base. Shots: projectiles and the special weapons (laser, drill, bouncer, fire), repair.
"use strict";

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
