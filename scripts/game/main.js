// The Base. The loop: one step of the game, drawing a frame, fitting the stage; then it starts.
"use strict";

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
	stageEl.style.width = w + "px";
	stageEl.style.height = w * ratio + "px";
	stageEl.style.fontSize = w / 100 + "px";
	VIEW.h = Math.round(1600 * ratio); VIEW.top = VIEW.h - 900;
	svgEl.setAttribute("viewBox", "0 " + (-VIEW.top) + " 1600 " + VIEW.h);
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
// the game is up: away with the loading screen of index.html
$("splash").classList.add("gone");
setTimeout(function () { $("splash").remove(); }, 500);
