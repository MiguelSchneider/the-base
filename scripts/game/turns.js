// The Base. Turns and continuous fire, the phases of a battle, and its end.
"use strict";

// ---------------------------------------------------------------- turns

function beginTurn(team, second) {
	if (G.over) return;
	G.projs.slice().forEach(removeProj);
	G.turn = team;
	var ws = weapons(team, true);
	if (!ws.length) {
		if (second) return tie();
		showToast(T(team === "p" ? "¡No te queda munición!" : "¡El enemigo no tiene munición!"), true);
		return beginTurn(team === "p" ? "e" : "p", true);
	}
	if (team === "p") {
		G.turnNo++;
		ws.forEach(function (b) { b.GetUserData().ready = true; });
		showToast(T("¡Tu turno!")); Sfx.turn();
		$("turn").textContent = T("Tu turno");
		$("hint").textContent = T("Elige un arma: arrastra hacia atrás desde ella y suelta para disparar. Un disparo por turno.");
		G.phase = "aim";
	} else {
		if (!aiPick(ws)) return;
		showToast(T("Turno enemigo")); Sfx.enemy();
		$("turn").textContent = T("Turno enemigo");
		$("hint").textContent = "";
		G.phase = "ai"; G.pt = 0;
	}
}
// The enemy chooses its shot: the first weapon with a free line of fire; failing that, one that can at least open a way
function aiPick(ws) {
	var b = null, shot = null, mode, i;
	ws.sort(function () { return Math.random() - 0.5; });
	for (mode = 0; mode < 3 && !shot; mode++)
		for (i = 0; i < ws.length && !shot; i++) { b = ws[i]; shot = aiSolve(b, mode); }
	G.ai = shot ? { b: b, shot: shot, from: b.GetUserData().aim, to: Math.atan2(shot.vy, shot.vx), t: 0 } : null;
	return G.ai;
}
// Continuous fire: weapons reload, the enemy shoots at its cadence, and it is a tie when nobody can shoot any more
function beginLive() {
	G.phase = "live"; G.q = 0;
	G.aiT = Math.round(LEVELS[G.level].ai.rate * diff().rate * 30);
	weapons("p", true).forEach(function (b) { b.GetUserData().ready = true; });
	Sfx.turn();
	$("turn").textContent = T("Fuego continuo");
	$("hint").textContent = T("Arrastra hacia atrás desde un arma y suelta. Después, toca el arma para repetir el disparo: las ráfagas la calientan y, si llega al rojo, toca esperar.");
}
function liveLogic() {
	G.bodies.forEach(function (b) {
		var d = b.GetUserData();
		if (d.cool > 0 && --d.cool === 0) { d.ready = d.team === "p" && d.ammo > 0 && !d.hot; setLook(d); }
		if (d.heat > 0) {
			d.heat = Math.max(0, d.heat - HEAT_COOL);
			if (d.hot && d.heat < HEAT_OK) { d.hot = false; d.ready = d.ammo > 0 && d.cool <= 0; setLook(d); }
			if (d.hot && G.t % 7 === 0) { var hp1 = b.GetPosition(); part(hp1.x + (Math.random() - 0.5) * 0.5, hp1.y - 0.5, 0, -0.8, 5, "rgba(240,240,250,.6)", 26, -0.01, 0.2); }
		}
	});
	var a = G.ai;
	if (a) {
		if (G.bodies.indexOf(a.b) < 0) G.ai = null;
		else {
			a.b.GetUserData().aim = a.from + (a.to - a.from) * Math.min(1, ++a.t / 35);
			if (a.t >= 45) { G.ai = null; G.turnNo++; fire(a.b, a.shot.vx, a.shot.vy); G.aiT = Math.round(LEVELS[G.level].ai.rate * diff().rate * 60); }
		}
	} else if (--G.aiT <= 0) {
		var ws = weapons("e", true);
		if (!ws.length || !aiPick(ws)) G.aiT = 60;
	}
	if (!G.projs.length && !weapons("p", true).length && !weapons("e", true).length && quiet()) { if (++G.q > 90) tie(); }
	else G.q = 0;
}
function otherTurn() { beginTurn(G.turn === "p" ? "e" : "p"); }
function tie() {
	G.over = "tie"; G.phase = "over";
	G.resultTimer = setTimeout(showResult, 1200);
}
function quiet() {
	for (var i = 0; i < G.bodies.length; i++) {
		var b = G.bodies[i], v = b.GetLinearVelocity();
		if (b.IsAwake() && (Math.hypot(v.x, v.y) > 0.35 || Math.abs(b.GetAngularVelocity()) > 0.5)) return false;
	}
	return true;
}
function phaseLogic() {
	G.pt++;
	if (G.phase === "settle") {
		// 3, 2, 1, fire: one number a second while the base settles, so the player is ready when it starts
		var cy = (900 - VIEW.top) / 2 + 40;
		if (G.pt === 30 || G.pt === 90 || G.pt === 150) { pop(800, cy, String(3 - (G.pt - 30) / 60), "big count"); Sfx.click(); }
		if (G.pt > 210) { G.armed = true; G.turnNo = 0; pop(800, cy, T("¡Fuego!"), "big count"); if (liveMode()) beginLive(); else beginTurn("p"); }
	} else if (G.phase === "live") {
		liveLogic();
	} else if (G.phase === "flight") {
		G.q = !G.projs.length && quiet() ? G.q + 1 : 0;
		if (G.q > 35 || G.pt > 660) otherTurn();
	} else if (G.phase === "ai") {
		var a = G.ai, d = a.b.GetUserData();
		if (G.bodies.indexOf(a.b) < 0) return beginTurn("e");
		d.aim = a.from + (a.to - a.from) * Math.min(1, G.pt / 40);
		if (G.pt >= 55) { G.ai = null; fire(a.b, a.shot.vx, a.shot.vy); }
	}
}
$("btnPass").onclick = function () {
	if (G.phase !== "aim") return;
	G.aim = null;
	G.bodies.forEach(function (b) { b.GetUserData().ready = false; });
	Sfx.click();
	otherTurn();
};

// ---------------------------------------------------------------- the end of a battle

function updateHud() {
	["p", "e"].forEach(function (t) {
		var c = coreOf(t), d = c && c.GetUserData();
		$(t === "p" ? "hpP" : "hpE").style.width = (d && !d.dead ? Math.max(0, d.hp / d.maxhp * 100) : 0) + "%";
	});
}
function showResult() {
	var win = G.over === "p", core = coreOf("p"), frac = core ? Math.max(0, core.GetUserData().hp / CORE_HP) : 0;
	var healthy = win && frac >= 0.5, pretty = win && G.beauty.flowers >= 2, stars = win ? 1 + healthy + pretty : 0, lines = "", s = "", i;
	if (win) {
		if (stars > getStars(G.level)) localStorage.setItem("base.stars." + G.level, stars);
		lines = "<li>⭐ " + T("Núcleo enemigo destruido") + "</li><li>" + (healthy ? "⭐" : "✖") + " " + T("Tu núcleo conserva el {0}% (hace falta el 50%)", Math.round(frac * 100)) + "</li>" +
			"<li>" + (pretty ? "⭐" : "✖") + " " + T("Base bonita: {0} (hacen falta 2 flores)", G.beauty.flowers ? "🌸".repeat(G.beauty.flowers) : T("ninguna flor")) + "</li>";
		Sfx.win();
	} else {
		lines = G.over === "tie" ? "<li>" + T("Nadie tiene munición ya. Reconstruye y vuelve a intentarlo.") + "</li>" : "<li>" + T("Han destruido tu núcleo.") + "</li><li>" + T("Prueba con más muros, o un techo sobre el núcleo.") + "</li>";
		Sfx.lose();
	}
	for (i = 0; i < 3; i++) s += '<i class="' + (stars > i ? "on" : "") + '" style="animation-delay:' + (0.3 + i * 0.25) + 's">⭐</i>';
	$("resTitle").textContent = T(win ? "¡Victoria!" : G.over === "tie" ? "¡Empate!" : "Derrota");
	$("resStars").innerHTML = s;
	$("resLines").innerHTML = lines;
	$("resNext").style.display = win && G.level + 1 < LEVELS.length ? "" : "none";
	$("result").className = "panel card show " + (win ? "win" : "lose");
}
$("resMenu").onclick = $("btnMenu").onclick = function () { Sfx.click(); showMenu(); };
$("resRetry").onclick = $("btnRestart").onclick = function () { if (G.phase !== "menu") { Sfx.click(); openLevel(G.level, true); } };
$("resNext").onclick = function () { Sfx.click(); openLevel(G.level + 1); };
$("btnSound").onclick = function () { $("btnSound").classList.toggle("off", !Sfx.toggle()); };
$("btnSound").classList.toggle("off", !Sfx.isOn());
