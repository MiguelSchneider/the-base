// The Base. The battle: the Box2D world, one body per piece, contacts.
"use strict";

// ---------------------------------------------------------------- the battle: world and bodies

function startBattle() {
	if (G.phase !== "build") return;
	if (!G.pieces.some(function (p) { return p.kind === "weapon"; })) { Sfx.nope(); showToast(T("¡Coloca al menos un arma!"), true); return; }
	saveLayout();
	G.beauty = computeBeauty(G.pieces);
	stageEl.classList.remove("build");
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
