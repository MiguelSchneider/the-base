// The Base: every picture of the game, as SVG markup. Pieces are drawn around
// (0, 0) in pixels (40 per cell); the game moves them with a transform.
// The mood of a face and the cracks are chosen with classes on the root (see style.css).

var Art = (function () {
	var S = 40;

	// Gradients shared by all the pictures; goes into the <defs> of the main svg
	var defs =
		'<linearGradient id="gWood" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a85c"/><stop offset="1" stop-color="#c07f3a"/></linearGradient>' +
		'<linearGradient id="gStone" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bfc7"/><stop offset="1" stop-color="#8b929c"/></linearGradient>' +
		'<linearGradient id="gSteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#dfe9f3"/><stop offset=".5" stop-color="#8fa3b8"/><stop offset="1" stop-color="#5d7088"/></linearGradient>' +
		'<linearGradient id="gJelly" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9ecb"/><stop offset="1" stop-color="#f0569f"/></linearGradient>' +
		'<linearGradient id="gGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e6fbff" stop-opacity=".85"/><stop offset="1" stop-color="#8fdcf5" stop-opacity=".6"/></linearGradient>' +
		'<linearGradient id="gMetal" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a6275"/><stop offset="1" stop-color="#2a2f3d"/></linearGradient>' +
		'<radialGradient id="gShine" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".5" stop-color="#fff" stop-opacity=".15"/><stop offset="1" stop-color="#000" stop-opacity=".2"/></radialGradient>' +
		'<radialGradient id="gBoom" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="#ffe066"/><stop offset=".7" stop-color="#ff8a3d"/><stop offset="1" stop-color="#ff5a3d" stop-opacity="0"/></radialGradient>' +
		'<radialGradient id="gSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset=".25" stop-color="#fff" stop-opacity=".5"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';

	// A face: eyes that blink and look around, and one mouth per mood
	function face(x, y, s, brows) {
		var delay = (-Math.random() * 5).toFixed(2);
		return '<g class="face" transform="translate(' + x + ',' + y + ') scale(' + s + ')">' +
			'<g class="eyes"><ellipse class="ew" style="animation-delay:' + delay + 's" cx="-7" cy="0" rx="5" ry="5.6"/>' +
			'<ellipse class="ew" style="animation-delay:' + delay + 's" cx="7" cy="0" rx="5" ry="5.6"/>' +
			'<g class="pup"><circle cx="-7" cy="0" r="2.6"/><circle cx="7" cy="0" r="2.6"/></g></g>' +
			'<path class="eyes-x" d="M-11,-3 l7,3 l-7,3 M11,-3 l-7,3 l7,3"/>' +
			(brows ? '<path class="brow" d="M-12,-9 l9,3 M12,-9 l-9,3"/>' : '') +
			'<path class="m m-idle" d="M-5,9 q5,4 10,0"/>' +
			'<ellipse class="m m-scared" cx="0" cy="11" rx="3.6" ry="4.8"/>' +
			'<path class="m m-ouch" d="M-6,8 h12 v5 h-12z M-2,8 v5 M2,8 v5"/>' +
			'<path class="m m-happy" d="M-7,7 q7,11 14,0z"/>' +
			'<path class="m m-sad" d="M-5,13 q5,-6 10,0"/>' +
			'</g>';
	}

	function cracks(w) {
		var k = w > 1 ? ' transform="scale(1.6,1)"' : '';
		return '<path class="crack c1"' + k + ' d="M-17,-6 l7,3 l-3,6 l8,4 M10,-18 l-3,8 l6,5"/>' +
			'<path class="crack c2"' + k + ' d="M17,2 l-8,2 l3,7 l-7,6 M-6,-18 l4,7 l-6,5 M-18,12 l6,-2"/>';
	}

	function box(w, h, fill, stroke, rx, extra, faceMarkup) {
		var W = w * S - 3, H = h * S - 3;
		return '<rect class="shape" x="' + (-W / 2) + '" y="' + (-H / 2) + '" width="' + W + '" height="' + H + '" rx="' + rx + '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="2"/>' +
			'<rect class="band" x="' + (-W / 2 + 1) + '" y="' + (-H / 2 + 1) + '" width="' + (W - 2) + '" height="6" rx="3"/>' +
			extra + cracks(w) + faceMarkup;
	}

	var blockArt = {
		wood: function () {
			return box(1, 1, "url(#gWood)", "#7a4b22", 6,
				'<path d="M-13,-7 q7,-3 14,0 M-1,14 q7,3 13,0 M-14,13 q3,1 6,0" stroke="#9a6430" fill="none" stroke-width="1.5" opacity=".6"/>',
				face(0, 2, 0.9));
		},
		stone: function () {
			return box(1, 1, "url(#gStone)", "#5b626c", 7,
				'<circle cx="-11" cy="12" r="2.4" fill="#767d87"/><circle cx="12" cy="-8" r="1.8" fill="#767d87"/><circle cx="13" cy="13" r="1.4" fill="#767d87"/><path d="M-15,-8 l5,-3" stroke="#d9dde2" stroke-width="2" stroke-linecap="round"/>',
				face(0, 3, 0.9, true));
		},
		beam: function () {
			return box(3, 1, "url(#gWood)", "#7a4b22", 6,
				'<path d="M-52,-6 h30 M-50,12 h22 M24,-6 h28 M30,12 h20" stroke="#9a6430" fill="none" stroke-width="1.5" opacity=".6"/>' +
				'<circle cx="-50" cy="3" r="2.5" fill="#6b6f78"/><circle cx="50" cy="3" r="2.5" fill="#6b6f78"/>',
				face(0, 2, 0.9));
		},
		jelly: function () {
			return box(1, 1, "url(#gJelly)", "#c43a80", 12,
				'<path d="M-12,-9 q3,-5 9,-5" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/><circle cx="13" cy="12" r="2" fill="#fff" opacity=".35"/>',
				face(0, 3, 0.95));
		},
		steel: function () {
			return box(1, 1, "url(#gSteel)", "#3c4a5c", 4,
				'<circle cx="-14" cy="-9" r="1.8" fill="#46566a"/><circle cx="14" cy="-9" r="1.8" fill="#46566a"/><circle cx="-14" cy="14" r="1.8" fill="#46566a"/><circle cx="14" cy="14" r="1.8" fill="#46566a"/>',
				face(0, 3, 0.85, true));
		},
		glass: function () {
			return box(1, 1, "url(#gGlass)", "#5cc3e6", 5,
				'<path d="M-13,6 l14,-18 M-6,12 l8,-10" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".8"/>',
				face(2, 4, 0.75));
		},
		shield: function () {
			return box(1, 1, "#2b3a67", "#151a2e", 8,
				'<circle class="glowRing" cx="0" cy="3" r="13" fill="none" stroke="#7fe9ff" stroke-width="3"/>' +
				'<circle class="pip p1" cx="-9" cy="-14" r="2.8"/><circle class="pip p2" cx="0" cy="-14" r="2.8"/><circle class="pip p3" cx="9" cy="-14" r="2.8"/>',
				face(0, 3, 0.75));
		},
		spring: function () {
			return box(1, 1, "#ffd54f", "#b8860b", 7,
				'<path d="M-13,15 l5,-5 l5,5 l5,-5 l5,5 l5,-5 l1,1" fill="none" stroke="#7a5a06" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>' +
				'<path d="M-12,-10 q3,-4 8,-4" stroke="#fff" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>',
				face(0, 0, 0.85));
		},
		tnt: function () {
			return box(1, 1, "#e5533d", "#8c2a1c", 6,
				'<rect x="-18" y="6" width="36" height="10" fill="#fff3d6" stroke="#8c2a1c" stroke-width="1.2"/><text x="0" y="14.5" text-anchor="middle" font-size="9" font-weight="900" fill="#8c2a1c">TNT</text>' +
				'<path d="M8,-19 q4,-6 9,-3" fill="none" stroke="#3a2a1a" stroke-width="2" stroke-linecap="round"/><circle class="blink" cx="17" cy="-22" r="2.6" fill="#ffd54f"/>',
				face(0, -4, 0.8, true));
		},
		repair: function () {
			return box(1, 1, "#eaf8ee", "#3f9a35", 7,
				'<path d="M-3,-17 h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5z" fill="#3fbf55" stroke="#1f7a30" stroke-width="1.2" stroke-linejoin="round"/>',
				face(0, 8, 0.75));
		},
		earth: function () {
			return box(1, 1, "#9a6b43", "#5e3f25", 5,
				'<path d="M-18.5,-13 v-3 q0,-3 3,-3 h31 q3,0 3,3 v3 q-4,5 -8,0 q-4,5 -8,0 q-4,5 -8,0 q-3,5 -7,0 q-3,3 -6,0z" fill="#63c04a" stroke="#3f9a35" stroke-width="1.2"/>' +
				'<circle cx="-11" cy="13" r="2.2" fill="#7a5233"/><circle cx="12" cy="10" r="1.6" fill="#7a5233"/><circle cx="4" cy="15" r="1.2" fill="#c9a27a"/>',
				face(0, 3, 0.85));
		},
		flag: function () {
			return '<rect class="shape" x="-12" y="12" width="24" height="7" rx="3.5" fill="#8d6e63" stroke="#5d4037" stroke-width="1.5"/>' +
				'<rect x="-2" y="-19" width="4" height="33" rx="2" fill="#a1887f" stroke="#5d4037" stroke-width="1"/>' +
				'<circle cx="0" cy="-19" r="3" fill="#ffd54f" stroke="#b8860b" stroke-width="1"/>' +
				'<path class="cloth" d="M2,-16 q8,-5 17,0 v13 q-9,-5 -17,0z"/>' +
				'<path d="M7,-11 l2,4 l4,-6" stroke="#fff" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".9"/>' +
				cracks(1);
		}
	};

	function coreArt() {
		return '<rect class="shape" x="-38" y="-38" width="76" height="76" rx="16" fill="url(#gMetal)" stroke="#151a2e" stroke-width="2.5"/>' +
			'<rect class="band" x="-36" y="24" width="72" height="12" rx="6"/>' +
			'<path d="M-30,-38 v-5 h8 v5 M22,-38 v-5 h8 v5" fill="#2a2f3d" stroke="#151a2e" stroke-width="2"/>' +
			'<circle class="halo" cx="0" cy="-7" r="27"/>' +
			'<circle class="orb" cx="0" cy="-7" r="23"/>' +
			'<circle cx="0" cy="-7" r="23" fill="url(#gShine)"/>' +
			'<path class="bolt" d="M3,-28 l-9,13 h6 l-3,10 l10,-14 h-6z"/>' +
			cracks(1) + '<g transform="scale(1.7)">' + '</g>' +
			face(0, -2, 1.15) +
			'<path class="crack c2" transform="scale(1.8)" d="M17,2 l-8,2 l3,7 M-6,-18 l4,7"/>';
	}

	// The barrel points to +x; the game turns the .barrel group
	var barrels = {
		cannon: '<rect x="-6" y="-8" width="34" height="16" rx="6" fill="url(#gMetal)" stroke="#151a2e" stroke-width="2"/><rect x="22" y="-10" width="7" height="20" rx="3" fill="#3a4050" stroke="#151a2e" stroke-width="2"/>',
		missile: '<rect x="-8" y="-11" width="30" height="9" rx="3" fill="#5f8f4e" stroke="#2f4f27" stroke-width="2"/><rect x="-8" y="2" width="30" height="9" rx="3" fill="#5f8f4e" stroke="#2f4f27" stroke-width="2"/><path d="M22,-10 l7,3.5 l-7,3.5z M22,3 l7,3.5 l-7,3.5z" fill="#e5533d" stroke="#8c2a1c" stroke-width="1.5"/>',
		cluster: '<path d="M-6,-9 h20 l10,-4 v26 l-10,-4 h-20z" fill="#8e6bd1" stroke="#4b3287" stroke-width="2" stroke-linejoin="round"/><circle cx="2" cy="0" r="3" fill="#ffd54f"/>',
		laser: '<rect x="-8" y="-5" width="34" height="10" rx="4" fill="#e9eef5" stroke="#151a2e" stroke-width="2"/><rect x="2" y="-7" width="6" height="14" rx="2" fill="#5cb4ff" stroke="#151a2e" stroke-width="1.5"/><rect x="14" y="-7" width="6" height="14" rx="2" fill="#5cb4ff" stroke="#151a2e" stroke-width="1.5"/><circle cx="28" cy="0" r="4.5" fill="#ff4d6d" stroke="#151a2e" stroke-width="1.5"/>',
		drill: '<rect x="-8" y="-8" width="20" height="16" rx="5" fill="url(#gMetal)" stroke="#151a2e" stroke-width="2"/><path d="M12,-9 L32,0 L12,9z" fill="#cfd8e3" stroke="#151a2e" stroke-width="2" stroke-linejoin="round"/><path d="M16,-7 l3,12 M22,-4.5 l2,8" stroke="#6b7686" stroke-width="2" stroke-linecap="round"/>',
		bouncer: '<path d="M-8,-8 h16 l12,-5 v26 l-12,-5 h-16z" fill="#4caf50" stroke="#1f5f24" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="0" r="7" fill="#a5e06b" stroke="#1f5f24" stroke-width="2"/><path d="M-3,-8 v16" stroke="#ffd54f" stroke-width="3"/>',
		flame: '<rect x="-12" y="-10" width="16" height="20" rx="6" fill="#e5533d" stroke="#8c2a1c" stroke-width="2"/><rect x="4" y="-4" width="20" height="8" rx="2" fill="url(#gMetal)" stroke="#151a2e" stroke-width="2"/><path d="M24,-6 l6,3 v6 l-6,3z" fill="#3a4050" stroke="#151a2e" stroke-width="1.5"/><path class="flame" d="M30,0 q5,-5 9,0 q-4,5 -9,0"/>',
		mega: '<rect x="-10" y="-12" width="36" height="24" rx="9" fill="#23262f" stroke="#0c0d12" stroke-width="2.5"/><rect x="20" y="-14" width="9" height="28" rx="4" fill="#3a3f4d" stroke="#0c0d12" stroke-width="2"/><path d="M-2,-5 h10 M-2,0 h10 M-2,5 h10" stroke="#ffca28" stroke-width="2"/>'
	};

	function weaponArt(type) {
		return '<circle class="ring" r="30"/>' +
			'<g class="barrel">' + barrels[type] + '</g>' +
			'<path class="shape carriage" d="M-17,2 q0,-8 8,-8 h18 q8,0 8,8 v12 h-34z"/>' +
			'<path d="M-19,13 h38 v3 q0,3 -3,3 h-32 q-3,0 -3,-3z" fill="#3a4050" stroke="#151a2e" stroke-width="1.5"/>' +
			'<circle cx="-11" cy="16" r="3" fill="#151a2e"/><circle cx="0" cy="16" r="3" fill="#151a2e"/><circle cx="11" cy="16" r="3" fill="#151a2e"/>' +
			cracks(1) + face(0, 4, 0.6) +
			'<g class="ammoTag"><circle cx="16" cy="-15" r="8.5"/><text class="ammo" x="16" y="-11">' + WEAPONS[type].ammo + '</text></g>';
	}

	// Projectiles point to +x; the game turns them along their flight
	var projArt = {
		cannon: '<circle r="11" fill="#2a2f3d" stroke="#0c0d12" stroke-width="2"/><circle cx="-3" cy="-4" r="3.5" fill="#fff" opacity=".5"/>',
		missile: '<g transform="scale(1.25)"><path class="flame" d="M-14,0 l-20,-7 l6,7 l-6,7z"/><path class="flame core" d="M-14,0 l-11,-3.5 l3,3.5 l-3,3.5z"/>' +
			'<path d="M-15,-6 l-8,-8 h9 l7,8z M-15,6 l-8,8 h9 l7,-8z" fill="#e5533d" stroke="#8c2a1c" stroke-width="1.2" stroke-linejoin="round"/>' +
			'<path d="M-15,-6 h17 q12,0 17,6 q-5,6 -17,6 h-17z" fill="#f7f7fb" stroke="#333a4d" stroke-width="1.5"/>' +
			'<path d="M6,-5.6 q9,1 12,5.6 q-3,4.6 -12,5.6z" fill="#e5533d"/><rect x="-9" y="-6" width="4" height="12" fill="#e5533d"/>' +
			'<path d="M-13,-3.5 h16" stroke="#fff" stroke-width="1.5" opacity=".9"/><circle cx="0" cy="0" r="2.8" fill="#7fd0ff" stroke="#333a4d" stroke-width="1.2"/></g>',
		cluster: '<circle r="12" fill="#8e6bd1" stroke="#4b3287" stroke-width="2"/><path d="M-12,0 h24 M0,-12 v24" stroke="#ffd54f" stroke-width="3"/><circle cx="-4" cy="-5" r="3" fill="#fff" opacity=".5"/>',
		drill: '<path d="M-12,-7 h12 L16,0 L0,7 h-12z" fill="#cfd8e3" stroke="#2a313c" stroke-width="2" stroke-linejoin="round"/><path d="M-6,-7 l3,14 M1,-6.5 l2.5,11 M7,-4 l1.5,6" stroke="#6b7686" stroke-width="2" stroke-linecap="round"/><rect x="-15" y="-5" width="4" height="10" rx="1.5" fill="#ffca28" stroke="#2a313c" stroke-width="1.2"/>',
		bouncer: '<circle r="12" fill="#6ccf4f" stroke="#1f5f24" stroke-width="2"/><path d="M-12,0 a12,5 0 0 0 24,0" fill="none" stroke="#ffd54f" stroke-width="3"/><circle cx="-4" cy="-5" r="3" fill="#fff" opacity=".6"/>',
		flame: '<path class="flame" d="M-4,0 q-12,-10 -24,0 q12,10 24,0z"/><circle r="10" fill="#ff8a3d" stroke="#c2410c" stroke-width="1.5"/><circle r="5.5" fill="#ffe27a"/>',
		bomblet: '<circle r="7" fill="#b497e6" stroke="#4b3287" stroke-width="1.5"/><circle cx="-2" cy="-2" r="2" fill="#fff" opacity=".6"/>',
		mega: '<circle r="17" fill="#23262f" stroke="#0c0d12" stroke-width="2.5"/><circle cx="-6" cy="-7" r="5" fill="#fff" opacity=".3"/><rect x="-5" y="-22" width="10" height="7" rx="2" fill="#555b6b" stroke="#0c0d12" stroke-width="1.5"/><path class="flame" d="M0,-22 q4,-6 0,-11 q-5,5 0,11"/><circle cx="-5" cy="1" r="2.5" fill="#ffca28"/><circle cx="5" cy="1" r="2.5" fill="#ffca28"/><path d="M-6,8 q6,-5 12,0" stroke="#ffca28" stroke-width="2" fill="none"/>'
	};

	// The markup of a piece: {kind: "block" | "weapon" | "core", type}, of team "p" or "e"
	function piece(kind, type, team) {
		var inner = api.style === "pro" ? api.pro.piece(kind, type) : kind === "core" ? coreArt() : kind === "weapon" ? weaponArt(type) : blockArt[type]();
		return '<g class="body k-' + kind + ' t-' + type + ' team-' + team + ' mood-idle d0"><g class="sq">' + inner + '</g></g>';
	}

	// A piece as a little picture for the palette and the menus
	function icon(kind, type, team) {
		var w = kind === "core" ? 2 : kind === "block" ? BLOCKS[type].w : 1, h = kind === "core" ? 2 : 1;
		var pad = kind === "weapon" ? 14 : 2, vw = w * S + pad * 2, vh = h * S + pad * 2;
		return '<svg class="icon" viewBox="' + (-vw / 2) + ' ' + (-vh / 2) + ' ' + vw + ' ' + vh + '">' +
			piece(kind, type, team || "p").replace('<g class="barrel">', '<g class="barrel" transform="rotate(-30)">') + '</svg>';
	}

	var colours = { shield: "#3f5fb0", spring: "#e0b030", tnt: "#d0402c", repair: "#8fd49b", laser: "#3a4050", drill: "#3a4050", bouncer: "#3a4050", flame: "#3a4050", earth: "#9a6b43", wood: "#c98a45", stone: "#9aa1ab", beam: "#c98a45", jelly: "#f56fb0", steel: "#8fa3b8", glass: "#bfeeff", flag: "#a1887f", core: "#3a4050", cannon: "#3a4050", missile: "#5f8f4e", cluster: "#8e6bd1", mega: "#23262f" };

	// ---- Scenery: a field, generated from a random function ----

	var themes = [
		{ name: "day", sky: ["#58b6f5", "#d4f1ff"], sun: [1250, 150, "#fff7c2"], far: ["#a9dcc0", "#7fc78e"], grass: "#63c04a", grassDark: "#3f9a35", soil: ["#9b7653", "#6e5138"], cloud: "#ffffff" },
		{ name: "sunset", sky: ["#ff8a5c", "#ffe2a8"], sun: [330, 520, "#fff1a8"], far: ["#e0a08a", "#b9785f"], grass: "#8cba45", grassDark: "#5f8f2e", soil: ["#96684a", "#6a4631"], cloud: "#ffe9d6" },
		{ name: "dawn", sky: ["#8f9bff", "#ffd3e6"], sun: [1150, 500, "#ffe9f2"], far: ["#bdb8ee", "#958fd6"], grass: "#59b77a", grassDark: "#3a8f58", soil: ["#8a6a5c", "#5f463c"], cloud: "#fff0f6" },
		{ name: "night", sky: ["#141b47", "#4b5296"], sun: [1300, 140, "#f4f1d8"], far: ["#34427c", "#263060"], grass: "#3f9a63", grassDark: "#2a7048", soil: ["#5c4a44", "#3d302c"], cloud: "#8d94c9", night: true }
	];

	function wavy(rnd, base, amp, step) {
		var a = rnd() * 6, b = rnd() * 6, f1 = 0.003 + rnd() * 0.003, f2 = 0.009 + rnd() * 0.006, d = "M-20,900 L-20," + base;
		for (var x = -20; x <= 1620; x += step)
			d += " L" + x + "," + (base - amp * (0.6 * Math.sin(x * f1 + a) + 0.4 * Math.sin(x * f2 + b) + 0.6)).toFixed(1);
		return d + " L1620,900 Z";
	}

	function tree(x, y, s, col, dark) {
		return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><rect x="-5" y="-40" width="10" height="42" rx="3" fill="#7a5233"/>' +
			'<circle cx="0" cy="-62" r="30" fill="' + dark + '"/><circle cx="-20" cy="-46" r="20" fill="' + dark + '"/><circle cx="20" cy="-46" r="20" fill="' + dark + '"/>' +
			'<circle cx="-6" cy="-68" r="20" fill="' + col + '" opacity=".7"/></g>';
	}

	function pine(x, y, s, dark) {
		return '<g transform="translate(' + x + ',' + y + ') scale(' + s + ')"><rect x="-4" y="-16" width="8" height="18" fill="#6b4a30"/>' +
			'<path d="M0,-95 l26,40 h-14 l20,34 h-64 l20,-34 h-14z" fill="' + dark + '"/></g>';
	}

	// A ravine seen from the front, between x0 and x1 (px): the wall at the back, in shade, a waterfall coming
	// down it from the level of the valley (G) and the river at the bottom. c tints a colour (the hour of the day).
	function ravine(x0, x1, G, c, rnd) {
		c = c || function (h) { return h; };
		var w = x1 - x0, ww = Math.min(150, w * 0.62), cx = (x0 + x1) / 2, fx = cx - ww / 2, s = "", i;
		s += '<rect x="' + x0 + '" y="' + (G - 2) + '" width="' + w + '" height="' + (902 - G) + '" fill="' + c("#3b302a") + '"/>';
		for (i = 0; i < w / 14; i++) {
			var rx = x0 + rnd() * w, ry = G + 6 + rnd() * (860 - G), rw = 14 + rnd() * 30;
			s += '<path d="M' + rx.toFixed(0) + ',' + ry.toFixed(0) + ' h' + rw.toFixed(0) + '" stroke="' + c(rnd() < 0.5 ? "#54463c" : "#2b221d") + '" stroke-width="' + (3 + rnd() * 4).toFixed(0) + '" stroke-linecap="round"/>';
		}
		s += '<rect x="' + fx + '" y="' + (G - 8) + '" width="' + ww + '" height="' + (890 - G) + '" rx="6" fill="' + c("#4aa8ea") + '"/>' +
			'<rect x="' + (fx + ww * 0.12) + '" y="' + (G - 8) + '" width="' + ww * 0.3 + '" height="' + (890 - G) + '" fill="' + c("#8fd0fa") + '" opacity=".7"/>';
		for (i = 0; i < Math.max(3, ww / 22); i++) {
			var lx = fx + 6 + rnd() * (ww - 12);
			s += '<path class="fall" style="animation-delay:' + (-rnd()).toFixed(2) + 's" d="M' + lx.toFixed(0) + ',' + (G - 4) + ' V884" stroke="#fff" stroke-width="' + (2 + rnd() * 3).toFixed(1) + '" stroke-linecap="round" opacity="' + (0.5 + rnd() * 0.4).toFixed(2) + '"/>';
		}
		s += '<ellipse cx="' + cx + '" cy="' + (G - 6) + '" rx="' + (ww / 2 + 4) + '" ry="6" fill="' + c("#e6f6ff") + '"/>' +
			'<rect x="' + x0 + '" y="872" width="' + w + '" height="30" fill="' + c("#2f86cf") + '"/>' +
			'<path class="flow" d="M' + x0 + ',880 H' + x1 + '" stroke="#fff" stroke-width="2.5" stroke-dasharray="14 22" opacity=".6"/>';
		for (i = 0; i < ww / 16; i++)
			s += '<circle class="foam" style="animation-delay:' + (-rnd() * 1.2).toFixed(2) + 's" cx="' + (fx - 6 + rnd() * (ww + 12)).toFixed(0) + '" cy="' + (866 + rnd() * 10).toFixed(0) + '" r="' + (7 + rnd() * 9).toFixed(0) + '" fill="#fff" opacity=".85"/>';
		return s;
	}

	// land: { segs: [{x0, x1, h}], gaps: [{x0, x1}] } in metres (see genLand in game/core.js). groundY in px.
	function scenery(rnd, theme, land, groundY) {
		var t = themes[theme % themes.length], s = "", i, x;
		if (api.style === "pro") return api.pro.scenery(rnd, t, groundY, land);
		function topAt(px) { for (var q = 0; q < land.segs.length; q++) if (px >= land.segs[q].x0 * S && px <= land.segs[q].x1 * S) return groundY - land.segs[q].h * S; return null; }
		s += '<defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t.sky[0] + '"/><stop offset="1" stop-color="' + t.sky[1] + '"/></linearGradient>' +
			'<linearGradient id="gSoil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + t.soil[0] + '"/><stop offset="1" stop-color="' + t.soil[1] + '"/></linearGradient></defs>';
		// On a screen taller than 16:9 the view grows upwards (see fit in game/main.js): more sky above y = 0
		s += '<rect x="-60" y="-460" width="1720" height="404" fill="' + t.sky[0] + '"/>';
		s += '<rect x="-60" y="-60" width="1720" height="1020" fill="url(#gSky)"/>';
		if (t.night)
			for (i = 0; i < 35; i++)
				s += '<circle class="twinkle" style="animation-delay:' + (-rnd() * 4).toFixed(1) + 's" cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (-rnd() * 300).toFixed(0) + '" r="' + (0.8 + rnd() * 1.6).toFixed(1) + '" fill="#fff"/>';
		if (t.night)
			for (i = 0; i < 70; i++)
				s += '<circle class="twinkle" style="animation-delay:' + (-rnd() * 4).toFixed(1) + 's" cx="' + (rnd() * 1600).toFixed(0) + '" cy="' + (rnd() * 560).toFixed(0) + '" r="' + (0.8 + rnd() * 1.6).toFixed(1) + '" fill="#fff"/>';
		s += '<circle cx="' + t.sun[0] + '" cy="' + t.sun[1] + '" r="190" fill="url(#gSun)"/><circle cx="' + t.sun[0] + '" cy="' + t.sun[1] + '" r="' + (t.night ? 44 : 58) + '" fill="' + t.sun[2] + '"/>';
		if (t.night) s += '<circle cx="' + (t.sun[0] - 14) + '" cy="' + (t.sun[1] - 10) + '" r="9" fill="#d9d5b8"/><circle cx="' + (t.sun[0] + 16) + '" cy="' + (t.sun[1] + 12) + '" r="6" fill="#d9d5b8"/>';
		for (i = 0; i < 9; i++) {
			var cy = i < 6 ? 60 + rnd() * 300 : -220 + rnd() * 200, cs = 0.6 + rnd() * 0.9, dur = 90 + rnd() * 120;
			s += '<g class="cloud" style="animation-duration:' + dur.toFixed(0) + 's;animation-delay:' + (-rnd() * dur).toFixed(0) + 's"><g transform="translate(0,' + cy.toFixed(0) + ') scale(' + cs.toFixed(2) + ')" fill="' + t.cloud + '" opacity="' + (t.night ? 0.35 : 0.9) + '">' +
				'<ellipse cx="0" cy="0" rx="70" ry="24"/><ellipse cx="-34" cy="-16" rx="36" ry="26"/><ellipse cx="18" cy="-24" rx="44" ry="32"/><ellipse cx="58" cy="-8" rx="30" ry="20"/></g></g>';
		}
		s += '<path d="' + wavy(rnd, groundY - 110, 120, 40) + '" fill="' + t.far[0] + '"/>';
		for (i = 0; i < 7; i++) s += pine(rnd() * 1600, groundY - 80 - rnd() * 40, 0.5 + rnd() * 0.3, t.far[1]);
		s += '<path d="' + wavy(rnd, groundY - 40, 70, 30) + '" fill="' + t.far[1] + '"/>';
		for (i = 0; i < 9; i++) {
			x = rnd() * 1600;
			s += rnd() < 0.5 ? tree(x, groundY + 2, 0.7 + rnd() * 0.5, t.grass, t.grassDark) : pine(x, groundY + 2, 0.8 + rnd() * 0.5, t.grassDark);
		}
		// The ground: ravines first, then each plateau with its grass
		land.gaps.forEach(function (g) { s += ravine(g.x0 * S, g.x1 * S, groundY, null, rnd); });
		land.segs.forEach(function (g) {
			var x0 = g.x0 * S, w = (g.x1 - g.x0) * S, top = groundY - g.h * S;
			s += '<rect x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + (902 - top) + '" fill="url(#gSoil)"/>' +
				'<rect x="' + x0 + '" y="' + top + '" width="' + w + '" height="' + (902 - top) + '" fill="none" stroke="#000" stroke-opacity=".25" stroke-width="5"/>' +
				'<rect x="' + (x0 - 4) + '" y="' + (top - 2) + '" width="' + (w + 8) + '" height="16" rx="6" fill="' + t.grassDark + '"/>' +
				'<rect x="' + (x0 - 4) + '" y="' + (top - 5) + '" width="' + (w + 8) + '" height="11" rx="5" fill="' + t.grass + '"/>';
		});
		for (i = 0; i < 26; i++) {
			x = rnd() * 1600;
			var y = groundY + 30 + rnd() * 100;
			if (topAt(x) === null || topAt(x + 18) === null || topAt(x - 18) === null) continue;
			s += '<ellipse cx="' + x.toFixed(0) + '" cy="' + y.toFixed(0) + '" rx="' + (6 + rnd() * 12).toFixed(0) + '" ry="' + (3 + rnd() * 5).toFixed(0) + '" fill="#000" opacity=".12"/>';
		}
		for (i = 0; i < 40; i++) {
			x = rnd() * 1600;
			var gy = topAt(x);
			if (gy === null) { rnd(); continue; }
			gy -= 5;
			if (rnd() < 0.35) {
				var c = ["#ffffff", "#ffd54f", "#ff8fb3", "#b39ddb"][Math.floor(rnd() * 4)];
				s += '<path d="M' + x.toFixed(0) + ',' + gy.toFixed(0) + ' v-9" stroke="' + t.grassDark + '" stroke-width="2"/><circle cx="' + x.toFixed(0) + '" cy="' + (gy - 10).toFixed(0) + '" r="3.5" fill="' + c + '"/><circle cx="' + x.toFixed(0) + '" cy="' + (gy - 10).toFixed(0) + '" r="1.3" fill="#ffb300"/>';
			} else
				s += '<path d="M' + x.toFixed(0) + ',' + gy.toFixed(0) + ' l-4,-9 M' + x.toFixed(0) + ',' + gy.toFixed(0) + ' l1,-12 M' + x.toFixed(0) + ',' + gy.toFixed(0) + ' l5,-8" stroke="' + t.grassDark + '" stroke-width="2" stroke-linecap="round"/>';
		}
		return s;
	}

	// style: "toon" (the pictures of this file) or "pro" (art-pro.js)
	var api = { S: S, style: "toon", pro: null, defs: defs, piece: piece, icon: icon, proj: projArt, scenery: scenery, ravine: ravine, themes: themes,
		colour: function (type) { return (api.style === "pro" ? api.pro.colours : colours)[type]; } };
	return api;
})();
