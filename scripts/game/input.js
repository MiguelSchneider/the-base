// The Base. Pointer input: building with mouse or finger, and passing the pointer on to the aim.
"use strict";

// ---- build input

function svgPoint(e) {
	var r = svgEl.getBoundingClientRect();
	return { x: (e.clientX - r.left) / r.width * 1600, y: (e.clientY - r.top) / r.height * VIEW.h - VIEW.top };
}
function cellAt(pt) { return { c: Math.floor(pt.x / S - ZP), r: Math.floor(baseY(ZP) - pt.y / S) }; }

function showGhost(p, c, r, ok) {
	var g = $("ghost");
	if (!g) return;
	if (!p) { g.innerHTML = ""; return; }
	var e = staticPiece({ kind: p.kind, type: p.type, c: c, r: r }, "p", ZP);
	e.setAttribute("class", e.getAttribute("class") + " ghost" + (ok ? "" : " bad"));
	g.innerHTML = "";
	g.appendChild(e);
}
function tryPlace(cell) {
	if (!G.sel) return;
	var p = { kind: kindOf(G.sel), type: G.sel }, c = cell.c - Math.floor(sizeOf(p)[0] / 2);
	if (remaining(G.sel) <= 0 || !canPlace(p, c, cell.r)) return;
	p.c = c; p.r = cell.r;
	G.pieces.push(p);
	Sfx.place(); saveLayout(); drawBuild();
}
function buildDown(e, pt) {
	$("card").classList.remove("show");
	if (e.button === 2) return;
	var cell = cellAt(pt), p = pieceAt(cell.c, cell.r);
	if (p) G.drag = { p: p, dc: cell.c - p.c, dr: cell.r - p.r, moved: false, c: p.c, r: p.r, tap: touch };
	else if (G.sel) {
		if (remaining(G.sel) <= 0) { Sfx.nope(); showToast(T("No te quedan piezas de {0}", nameOf(G.sel)), true); return; }
		G.paint = true; tryPlace(cell);
	}
}
function buildMove(pt) {
	var cell = cellAt(pt), d = G.drag;
	if (d) {
		var c = cell.c - d.dc, r = cell.r - d.dr;
		if (!d.moved && (c !== d.p.c || r !== d.p.r)) { d.moved = true; drawBuild(); }
		d.c = c; d.r = r;
		if (d.moved) showGhost(d.p, Math.max(-1, Math.min(ZONE_W, c)), Math.max(0, Math.min(ZONE_H, r)), canPlace(d.p, c, r, d.p));
	} else if (G.sel) {
		if (G.paint && BLOCKS[G.sel]) tryPlace(cell);
		var p = { kind: kindOf(G.sel), type: G.sel }, gc = cell.c - Math.floor(sizeOf(p)[0] / 2);
		if (cell.c >= 0 && cell.c < ZONE_W && cell.r >= 0 && cell.r < ZONE_H && remaining(G.sel) > 0) showGhost(p, gc, cell.r, canPlace(p, gc, cell.r));
		else showGhost(null);
	}
}
function buildUp() {
	var d = G.drag;
	G.paint = false;
	if (!d) return;
	G.drag = null;
	if (d.moved) {
		if (canPlace(d.p, d.c, d.r, d.p)) { d.p.c = d.c; d.p.r = d.r; Sfx.place(); }
		else if (d.p.kind !== "core" && (d.c < -1 || d.c > ZONE_W || d.r < -1 || d.r > ZONE_H)) removePiece(d.p);
		else Sfx.nope();
		saveLayout();
	} else if (d.tap) return removePiece(d.p);
	showGhost(null);
	drawBuild();
}
function removePiece(p) {
	if (!p || p.kind === "core") return;
	G.pieces.splice(G.pieces.indexOf(p), 1);
	Sfx.remove(); saveLayout(); drawBuild();
}

// One pointer at a time: a second finger does nothing while the first is down
var activePointer = null;
svgEl.addEventListener("pointerdown", function (e) {
	if (activePointer !== null) return;
	activePointer = e.pointerId;
	var pt = svgPoint(e);
	G.pointer = pt;
	$("card").classList.remove("show");
	if (G.phase === "build") buildDown(e, pt);
	else if (G.phase === "aim" || G.phase === "live") aimDown(pt);
	try { svgEl.setPointerCapture(e.pointerId); } catch (err) {}
});
svgEl.addEventListener("pointermove", function (e) {
	if (activePointer !== null && e.pointerId !== activePointer) return;
	var pt = svgPoint(e);
	G.pointer = pt;
	if (G.phase === "build") buildMove(pt);
	showTip(pt);
});
svgEl.addEventListener("pointerleave", function () { $("tip").classList.remove("show"); });
function pointerEnd(e, cancelled) {
	if (e.pointerId !== activePointer) return;
	activePointer = null;
	if (touch) $("tip").classList.remove("show");
	if (G.phase === "build") { if (cancelled && G.drag) G.drag.tap = false; buildUp(); }
	else if (cancelled) { G.aim = null; layers.aim.innerHTML = ""; }
	else if (G.phase === "aim" || G.phase === "live") aimUp();
}
svgEl.addEventListener("pointerup", function (e) { pointerEnd(e, false); });
svgEl.addEventListener("pointercancel", function (e) { pointerEnd(e, true); });
svgEl.addEventListener("contextmenu", function (e) {
	e.preventDefault();
	if (G.phase !== "build") return;
	var cell = cellAt(svgPoint(e));
	removePiece(pieceAt(cell.c, cell.r));
});
