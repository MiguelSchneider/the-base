// The Base: the "industrial" set of pictures (steel, masonry, crates, a reactor for a core;
// mountains and pine forests behind). Same contract as art.js: pieces drawn around (0, 0),
// 40 px per cell, with the classes the game and the stylesheet rely on (shape, band, crack,
// barrel, ring, ammoTag/ammo, halo, orb). No faces here.
// Chosen with Art.style = "pro" (art.js dispatches to Art.pro).

Art.pro = (function () {
	var S = 40, DARK = "#1d232d", FRAME = "#3b4452", LIGHT = "#8d99a8";

	var defs =
		'<pattern id="pHaz" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="10" height="10" fill="#f5c518"/><rect width="5" height="10" fill="#1d1d1d"/></pattern>' +
		'<linearGradient id="gBrick" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4bac2"/><stop offset="1" stop-color="#8f959e"/></linearGradient>' +
		'<linearGradient id="gCrate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0b548"/><stop offset="1" stop-color="#d08a26"/></linearGradient>' +
		'<linearGradient id="gPlate" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c9d3de"/><stop offset=".5" stop-color="#7d8c9d"/><stop offset="1" stop-color="#4b596b"/></linearGradient>' +
		'<linearGradient id="gGel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9ff3ff" stop-opacity=".9"/><stop offset="1" stop-color="#1fb6d9" stop-opacity=".75"/></linearGradient>' +
		'<linearGradient id="gDirt" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a5636"/><stop offset="1" stop-color="#553a24"/></linearGradient>' +
		'<linearGradient id="gBarrel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa6b5"/><stop offset=".45" stop-color="#4d5869"/><stop offset="1" stop-color="#232a35"/></linearGradient>' +
		'<radialGradient id="gCoreGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>';

	function cracks(w) {
		var k = w > 1 ? ' transform="scale(1.6,1)"' : '';
		return '<path class="crack c1"' + k + ' d="M-17,-6 l7,3 l-3,6 l8,4 M10,-18 l-3,8 l6,5"/>' +
			'<path class="crack c2"' + k + ' d="M17,2 l-8,2 l3,7 l-7,6 M-6,-18 l4,7 l-6,5 M-18,12 l6,-2"/>';
	}
	function bolts(pts, col) {
		var s = "";
		for (var i = 0; i < pts.length; i += 2) s += '<circle cx="' + pts[i] + '" cy="' + pts[i + 1] + '" r="1.6" fill="' + (col || DARK) + '"/>';
		return s;
	}
	// A steel frame of w x h cells with the team's trim plate on top; `body` is what fills it
	function frame(w, h, body, fill) {
		var W = w * S - 2, H = h * S - 2, x = -W / 2, y = -H / 2;
		return '<rect class="shape" x="' + x + '" y="' + y + '" width="' + W + '" height="' + H + '" rx="2.5" fill="' + (fill || FRAME) + '" stroke="' + DARK + '" stroke-width="2"/>' +
			body +
			'<g class="trim"><rect class="band" x="' + (x + 1) + '" y="' + (y + 1) + '" width="' + (W - 2) + '" height="6.5" rx="1.5" stroke="' + DARK + '" stroke-width="1"/>' +
			bolts([x + 5, y + 4.2, -x - 5, y + 4.2], "rgba(0,0,0,.55)") + '</g>' + cracks(w);
	}

	var blocks = {
		wood: function () {
			return frame(1, 1,
				'<rect x="-16" y="-11" width="32" height="27" rx="1.5" fill="url(#gCrate)" stroke="#7d4f15" stroke-width="1.5"/>' +
				'<path d="M-12,-7 L12,12 M12,-7 L-12,12" stroke="#a86a1a" stroke-width="4.5" stroke-linecap="round"/>' +
				'<rect x="-13.5" y="-8.5" width="27" height="22" fill="none" stroke="#a86a1a" stroke-width="3"/>' +
				'<path d="M-15,-9.5 h30" stroke="#ffd98a" stroke-width="1" opacity=".7"/>', "#8a5a1c");
		},
		stone: function () {
			return frame(1, 1,
				'<rect x="-17" y="-11" width="34" height="28" fill="url(#gBrick)"/>' +
				'<path d="M-17,-2 h34 M-17,8 h34 M-3,-11 v9 M9,-2 v10 M-9,-2 v10 M-1,8 v9 M12,8 v9 M-12,8 v9" stroke="#666c75" stroke-width="1.6" fill="none"/>' +
				'<path d="M-16,-10 h12 M-2,-10 h18 M-8,-1 h16 M0,9 h11" stroke="#dfe3e8" stroke-width="1" opacity=".8"/>', "#666c75");
		},
		beam: function () {
			var z = "M-56,15";
			for (var i = 0; i < 8; i++) z += " L" + (-56 + (i + 1) * 14) + "," + (i % 2 ? 15 : -9);
			return frame(3, 1,
				'<rect x="-57" y="-11" width="114" height="28" fill="#232a35"/>' +
				'<path d="' + z + '" fill="none" stroke="' + LIGHT + '" stroke-width="4" stroke-linejoin="round"/>' +
				'<rect x="-57" y="12" width="114" height="5" fill="' + LIGHT + '"/><rect x="-57" y="-11" width="114" height="4" fill="#6f7b8a"/>' +
				bolts([-50, 14.5, -25, 14.5, 0, 14.5, 25, 14.5, 50, 14.5]));
		},
		jelly: function () {
			return frame(1, 1,
				'<rect x="-15" y="-10" width="30" height="25" rx="5" fill="#0d2a36"/>' +
				'<rect class="gel" x="-14" y="-9" width="28" height="23" rx="4.5" fill="url(#gGel)" stroke="#bff6ff" stroke-width="1"/>' +
				'<path d="M-10,-5 q3,-2 8,-2 M-10,0 q1,-1 3,-1" stroke="#fff" stroke-width="2" stroke-linecap="round" fill="none" opacity=".9"/>' +
				'<circle cx="7" cy="6" r="2" fill="#fff" opacity=".45"/><circle cx="2" cy="10" r="1.2" fill="#fff" opacity=".45"/>');
		},
		steel: function () {
			return frame(1, 1,
				'<rect x="-17" y="-11" width="34" height="28" fill="url(#gPlate)"/>' +
				'<rect x="-13" y="-7" width="26" height="20" rx="1.5" fill="none" stroke="#3a4656" stroke-width="1.5"/>' +
				'<path d="M-13,13 L13,-7" stroke="#3a4656" stroke-width="3"/><path d="M-13,12 L12,-7" stroke="#e6edf4" stroke-width="1" opacity=".7"/>' +
				bolts([-15, -9, 15, -9, -15, 15, 15, 15], "#2a3340"), "#4b596b");
		},
		glass: function () {
			return frame(1, 1,
				'<rect x="-15" y="-10" width="30" height="25" fill="url(#gGlass)" stroke="#5a6575" stroke-width="2"/>' +
				'<path d="M0,-10 v25 M-15,2.5 h30" stroke="#5a6575" stroke-width="2.5"/>' +
				'<path d="M-12,0 l7,-8 M4,12 l8,-9" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".85"/>', "#5a6575");
		},
		shield: function () {
			return frame(1, 1,
				'<rect x="-16" y="-11" width="32" height="27" rx="2" fill="#0d1a2e"/>' +
				'<path class="glowRing" d="M0,-9 l8,3.5 v6 q0,6 -8,9 q-8,-3 -8,-9 v-6z" fill="#12395a" stroke="#7fe9ff" stroke-width="2" stroke-linejoin="round"/>' +
				'<circle class="pip p1" cx="-9" cy="12.5" r="2.3"/><circle class="pip p2" cx="0" cy="12.5" r="2.3"/><circle class="pip p3" cx="9" cy="12.5" r="2.3"/>', "#27405f");
		},
		spring: function () {
			return frame(1, 1,
				'<rect x="-16" y="-11" width="32" height="27" fill="#2a313c"/>' +
				'<path d="M-11,-7 h22 M-11,-7 l22,6 l-22,6 l22,6 M-11,11 h22" fill="none" stroke="#ffca28" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>' +
				'<rect x="-14" y="12" width="28" height="4" fill="url(#pHaz)"/>', "#6b5a1c");
		},
		tnt: function () {
			return frame(1, 1,
				'<rect x="-15" y="-11" width="30" height="27" rx="3" fill="#c8321f" stroke="#6e170c" stroke-width="1.5"/>' +
				'<path d="M-15,-4 h30 M-15,9 h30" stroke="#6e170c" stroke-width="1.5"/>' +
				'<rect x="-12" y="-2" width="24" height="9" fill="#fff3d6"/><text x="0" y="5.5" text-anchor="middle" font-size="8.5" font-weight="900" fill="#6e170c">TNT</text>' +
				'<circle class="blink" cx="11" cy="-7.5" r="2" fill="#ffd54f"/>', "#6e170c");
		},
		repair: function () {
			return frame(1, 1,
				'<rect x="-16" y="-11" width="32" height="27" rx="2" fill="#eef3f0"/>' +
				'<path d="M-4,-7 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6z" fill="#2fae4d" stroke="#176b2c" stroke-width="1.5" stroke-linejoin="round"/>' +
				'<circle class="blink" cx="12" cy="-7" r="1.8" fill="#2fae4d"/>', "#3d7a4c");
		},
		earth: function () {
			return '<rect class="shape" x="-19" y="-19" width="38" height="38" rx="3" fill="url(#gDirt)" stroke="#33220f" stroke-width="2"/>' +
				'<path d="M-12,2 l5,-3 l5,3 l-2,5 h-6z M6,6 l6,-2 l3,5 l-5,4z M-3,12 l4,-1 l2,4 l-5,1z" fill="#8a8f98" stroke="#4c4f56" stroke-width="1"/>' +
				'<path d="M-18,-12 v-4 q0,-2 2,-2 h32 q2,0 2,2 v4 l-3,4 l-3,-4 l-3,5 l-4,-5 l-3,4 l-3,-4 l-4,5 l-3,-5 l-3,4 l-3,-4 l-2,3z" fill="#4f9e3a" stroke="#2f6e22" stroke-width="1.2" stroke-linejoin="round"/>' +
				'<path d="M-16,-16 h32" stroke="#8fd46e" stroke-width="1.5" opacity=".8"/>' + cracks(1);
		},
		flag: function () {
			return '<rect class="shape" x="-13" y="11" width="26" height="8" rx="1.5" fill="' + FRAME + '" stroke="' + DARK + '" stroke-width="1.5"/>' +
				'<rect x="-13" y="11" width="26" height="3" fill="url(#pHaz)"/>' +
				'<path d="M0,12 V-17 M-7,12 L0,-4 L7,12 M-4,4 h8 M-5,-9 h10 M-3,-13 h6" stroke="' + LIGHT + '" stroke-width="2" fill="none" stroke-linecap="round"/>' +
				'<path class="cloth" d="M1,-17 h14 l-4,4 l4,4 h-14z"/>' +
				'<circle class="blink" cx="0" cy="-19" r="2.6" fill="#ff3b30"/>' + cracks(1);
		}
	};

	function core() {
		var rays = "";
		for (var i = 0; i < 8; i++) rays += '<path d="M0,-9 L0,-20" transform="rotate(' + i * 45 + ')"/>';
		return '<rect class="shape" x="-38" y="-38" width="76" height="76" rx="5" fill="url(#gMetal)" stroke="' + DARK + '" stroke-width="2.5"/>' +
			'<path d="M-38,-38 h14 l-14,14z M38,-38 h-14 l14,14z M-38,38 h14 l-14,-14z M38,38 h-14 l14,-14z" fill="' + LIGHT + '" stroke="' + DARK + '" stroke-width="1.5"/>' +
			'<rect x="-22" y="27" width="44" height="8" fill="url(#pHaz)" stroke="' + DARK + '" stroke-width="1.2"/>' +
			'<rect x="-22" y="-35" width="44" height="6" fill="url(#pHaz)" stroke="' + DARK + '" stroke-width="1.2"/>' +
			'<rect class="band" x="-37" y="-9" width="7" height="18" rx="1.5" stroke="' + DARK + '" stroke-width="1"/><rect class="band" x="30" y="-9" width="7" height="18" rx="1.5" stroke="' + DARK + '" stroke-width="1"/>' +
			'<circle cx="0" cy="0" r="27" fill="#0d1118" stroke="' + LIGHT + '" stroke-width="4"/>' +
			'<circle cx="0" cy="0" r="27" fill="none" stroke="' + DARK + '" stroke-width="1" stroke-dasharray="3 7.6"/>' +
			'<circle class="halo" cx="0" cy="0" r="22"/>' +
			'<circle class="orb" cx="0" cy="0" r="20"/>' +
			'<g class="spin rays">' + rays + '</g>' +
			'<circle cx="0" cy="0" r="20" fill="url(#gCoreGlow)"/>' +
			'<circle cx="0" cy="0" r="6" fill="#fff"/>' +
			bolts([-31, -31, 31, -31, -31, 31, 31, 31]) +
			cracks(1) + '<path class="crack c2" transform="scale(1.8)" d="M17,2 l-8,2 l3,7 M-6,-18 l4,7"/>';
	}

	// Barrels point to +x and turn around (0, 0)
	var barrels = {
		cannon: '<path d="M-8,-8 h20 l14,-2.5 v21 l-14,-2.5 h-20z" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/>' +
			'<rect x="24" y="-12" width="7" height="24" rx="2" fill="#2a313c" stroke="' + DARK + '" stroke-width="2"/><rect x="2" y="-9" width="4" height="18" fill="' + DARK + '" opacity=".6"/><rect class="band" x="-8" y="-9" width="5" height="18"/>',
		missile: '<rect x="-10" y="4" width="34" height="5" rx="1.5" fill="#2a313c" stroke="' + DARK + '" stroke-width="1.5"/>' +
			'<path d="M-9,-6 l-5,-5 h7 l4,5z M-9,4 l-5,4 h7 l4,-4z" class="band" stroke="' + DARK + '" stroke-width="1"/>' +
			'<path d="M-10,-6 h24 q9,1 13,5 q-4,4 -13,5 h-24z" fill="#eef1f5" stroke="' + DARK + '" stroke-width="1.5"/>' +
			'<path d="M14,-6 q9,1 13,5 q-4,4 -13,5z" class="band"/><rect x="-4" y="-6" width="4" height="10" class="band"/>',
		cluster: '<rect x="-8" y="-12" width="32" height="24" rx="3" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2"/>' +
			'<rect class="band" x="-8" y="-12" width="6" height="24"/>' +
			'<g fill="#0d1118" stroke="' + LIGHT + '" stroke-width="1.2"><circle cx="4" cy="-5.5" r="4"/><circle cx="15" cy="-5.5" r="4"/><circle cx="4" cy="5.5" r="4"/><circle cx="15" cy="5.5" r="4"/></g>',
		laser: '<rect x="-9" y="-5" width="36" height="10" rx="2" fill="#dfe6ee" stroke="' + DARK + '" stroke-width="2"/>' +
			'<rect class="band" x="-9" y="-7" width="7" height="14"/><rect x="5" y="-7" width="4" height="14" fill="#2a313c"/><rect x="14" y="-7" width="4" height="14" fill="#2a313c"/>' +
			'<circle cx="28" cy="0" r="4.5" fill="#ff3b5c" stroke="' + DARK + '" stroke-width="1.5"/><circle cx="27" cy="-1" r="1.5" fill="#fff" opacity=".8"/>',
		drill: '<rect x="-9" y="-9" width="20" height="18" rx="2" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2"/><rect class="band" x="-9" y="-9" width="5" height="18"/>' +
			'<path d="M11,-10 L33,0 L11,10z" fill="#cdd6e0" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/><path d="M15,-8 l3,14 M21,-5.5 l2,10 M26,-3 l1,5" stroke="#5a6575" stroke-width="2" stroke-linecap="round"/>',
		bouncer: '<path d="M-9,-8 h16 l10,-5 v26 l-10,-5 h-16z" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/><rect class="band" x="-9" y="-8" width="5" height="16"/>' +
			'<circle cx="19" cy="0" r="8" fill="#5fbf45" stroke="' + DARK + '" stroke-width="2"/><path d="M11,0 a8,3.5 0 0 0 16,0" fill="none" stroke="#ffca28" stroke-width="2.5"/>',
		flame: '<rect x="-13" y="-11" width="15" height="22" rx="4" fill="#c8321f" stroke="' + DARK + '" stroke-width="2"/><rect x="-13" y="-4" width="15" height="5" fill="url(#pHaz)"/>' +
			'<rect x="2" y="-4" width="22" height="8" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2"/><path d="M24,-7 l7,2 v10 l-7,2z" fill="#2a313c" stroke="' + DARK + '" stroke-width="1.5"/><circle class="blink" cx="33" cy="0" r="2.5" fill="#ff9d2e"/>',
		mega: '<path d="M-10,-13 h26 l8,-3 v32 l-8,-3 h-26z" fill="url(#gBarrel)" stroke="' + DARK + '" stroke-width="2.5" stroke-linejoin="round"/>' +
			'<rect x="0" y="-13" width="9" height="26" fill="url(#pHaz)" stroke="' + DARK + '" stroke-width="1"/><ellipse cx="24" cy="0" rx="3" ry="13" fill="#0d1118"/>'
	};

	function weapon(type) {
		return '<circle class="ring" r="30"/>' +
			'<path d="M-8,19 L-5,2 h10 L8,19z" fill="' + FRAME + '" stroke="' + DARK + '" stroke-width="2" stroke-linejoin="round"/>' +
			'<g class="barrel">' + barrels[type] + '</g>' +
			'<circle cx="0" cy="0" r="7" fill="' + LIGHT + '" stroke="' + DARK + '" stroke-width="2"/><circle cx="0" cy="0" r="2.5" fill="' + DARK + '"/>' +
			'<path class="shape carriage" d="M-19,19 v-5 l5,-5 h28 l5,5 v5z"/>' +
			'<rect x="-19" y="15" width="38" height="4" fill="url(#pHaz)" stroke="' + DARK + '" stroke-width="1"/>' +
			cracks(1) +
			'<g class="ammoTag"><circle cx="16" cy="-15" r="8.5"/><text class="ammo" x="16" y="-11">' + WEAPONS[type].ammo + '</text></g>';
	}

	function piece(kind, type) {
		return kind === "core" ? core() : kind === "weapon" ? weapon(type) : blocks[type]();
	}

	var colours = { shield: "#3fa9d6", spring: "#d9a91e", tnt: "#c8321f", repair: "#9fd4ab", laser: "#4d5869", drill: "#4d5869", bouncer: "#4d5869", flame: "#4d5869", earth: "#6b4a2e", wood: "#d9952e", stone: "#a3a9b1", beam: "#6f7b8a", jelly: "#4fd3ee", steel: "#7d8c9d", glass: "#bfeeff", flag: "#8d99a8", core: "#4d5869", cannon: "#4d5869", missile: "#4d5869", cluster: "#4d5869", mega: "#2a313c" };

	// ---- Scenery: snowy mountains with a lit and a shaded face, rolling hills with pine woods,
	// a river and windmills in the valley, and in front the ledge the bases stand on: grass over a rock face.
	// Everything is drawn in daylight colours and multiplied by the tint of the hour.

	var SKIES = {
		day: ["#1d78dc", "#56b0f5", "#cdeeff"], sunset: ["#4a3a8c", "#f0764a", "#ffd9a0"],
		dawn: ["#4f63d6", "#b79cf0", "#ffd2e2"], night: ["#060a24", "#141d52", "#39417f"]
	};
	var TINTS = { day: [255, 255, 255], sunset: [255, 196, 160], dawn: [232, 208, 255], night: [84, 100, 176] };

	function f0(n) { return n.toFixed(0); }

	function scenery(rnd, t, groundY, land) {
		var tint = TINTS[t.name] || TINTS.day, sky = SKIES[t.name] || SKIES.day, G = groundY, s = "", i, x, y;
		function c(hex) {
			var n = parseInt(hex.slice(1), 16);
			return "rgb(" + Math.round((n >> 16) * tint[0] / 255) + "," + Math.round(((n >> 8) & 255) * tint[1] / 255) + "," + Math.round((n & 255) * tint[2] / 255) + ")";
		}
		function grad(id, a, b) {
			return '<linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + a + '"/><stop offset="1" stop-color="' + b + '"/></linearGradient>';
		}
		s += '<defs><linearGradient id="gSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[0] + '"/><stop offset=".55" stop-color="' + sky[1] + '"/><stop offset="1" stop-color="' + sky[2] + '"/></linearGradient>' +
			'<linearGradient id="gHaze" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + sky[2] + '" stop-opacity="0"/><stop offset="1" stop-color="' + sky[2] + '" stop-opacity=".75"/></linearGradient>' +
			grad("gHillA", c("#6fae8c"), c("#4f9478")) + grad("gHillB", c("#5fb35a"), c("#3f8f48")) + grad("gHillC", c("#7fd04f"), c("#4fa83c")) + grad("gHillD", c("#8fdc55"), c("#58b53f")) +
			grad("gCliff", c("#8a7460"), c("#3d3129")) + '<linearGradient id="gDepth" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a120c" stop-opacity=".15"/><stop offset="1" stop-color="#1a120c" stop-opacity=".6"/></linearGradient>' + grad("gWater", c("#bfeaff"), c("#3f9fe0")) + '</defs>';
		// On a screen taller than 16:9 the view grows upwards (see fit in game/main.js): more sky above y = 0
		s += '<rect x="-60" y="-460" width="1720" height="404" fill="' + sky[0] + '"/>';
		s += '<rect x="-60" y="-60" width="1720" height="' + (G + 60) + '" fill="url(#gSky)"/>';
		if (t.night)
			for (i = 0; i < 40; i++)
				s += '<circle class="twinkle" style="animation-delay:' + (-rnd() * 4).toFixed(1) + 's" cx="' + f0(rnd() * 1600) + '" cy="' + f0(-rnd() * 300) + '" r="' + (0.8 + rnd() * 1.5).toFixed(1) + '" fill="#fff"/>';
		if (t.night)
			for (i = 0; i < 80; i++)
				s += '<circle class="twinkle" style="animation-delay:' + (-rnd() * 4).toFixed(1) + 's" cx="' + f0(rnd() * 1600) + '" cy="' + f0(rnd() * 380) + '" r="' + (0.8 + rnd() * 1.5).toFixed(1) + '" fill="#fff"/>';
		s += '<circle cx="' + t.sun[0] + '" cy="' + t.sun[1] + '" r="230" fill="url(#gSun)"/><circle cx="' + t.sun[0] + '" cy="' + t.sun[1] + '" r="' + (t.night ? 40 : 48) + '" fill="' + t.sun[2] + '"/>';

		// Cumulus: a flat shaded base under white puffs
		function cloud(cx, cy, sc) {
			var k = '<g transform="translate(' + f0(cx) + ',' + f0(cy) + ') scale(' + sc.toFixed(2) + ')">', n = 5 + Math.floor(rnd() * 3), j, px = -70;
			k += '<ellipse cx="0" cy="8" rx="92" ry="16" fill="' + c("#b9d3ee") + '"/>';
			for (j = 0; j < n; j++) {
				var r = 22 + rnd() * 20 + (j === Math.floor(n / 2) ? 12 : 0);
				k += '<circle cx="' + f0(px) + '" cy="' + f0(-r * 0.55) + '" r="' + f0(r) + '" fill="' + c("#ffffff") + '"/>';
				px += 140 / n + rnd() * 8;
			}
			return k + '<ellipse cx="0" cy="0" rx="86" ry="14" fill="' + c("#ffffff") + '"/><ellipse cx="6" cy="9" rx="70" ry="6" fill="' + c("#d3e4f5") + '"/></g>';
		}
		for (i = 0; i < 10; i++) {
			var dur = 140 + rnd() * 160;
			s += '<g class="cloud" opacity="' + (t.night ? 0.35 : 0.95) + '" style="animation-duration:' + f0(dur) + 's;animation-delay:' + f0(-rnd() * dur) + 's">' + cloud(0, i < 7 ? 60 + rnd() * 230 : -230 + rnd() * 190, 0.6 + rnd() * 0.9) + '</g>';
		}

		// Mountains. A range is one broken ridgeline (peaks and passes, roughened by midpoint displacement),
		// filled with rock that fades into the haze at its foot. Snow lies around each summit, cut to the
		// ridgeline, with fingers running down. Then every peak throws a shadow on its right flank, bounded
		// by a spur that zigzags down from the summit; being translucent it turns the snow under it blue.
		function range(id, base, n, hMin, hMax, rock, foot, shade, snowK) {
			var ctrl = [], step = 1840 / n, hs = [], j, k, m;
			for (j = 0; j < n; j++) hs.push(hMin + rnd() * (hMax - hMin));
			ctrl.push({ x: -140, y: base - hs[0] * 0.4, pass: true });
			for (j = 0; j < n; j++) {
				ctrl.push({ x: -120 + (j + 0.3 + rnd() * 0.4) * step, y: base - hs[j], peak: true, h: hs[j] });
				ctrl.push({ x: -120 + (j + 1) * step + (rnd() - 0.5) * step * 0.2, y: base - Math.min(hs[j], hs[j + 1] || hs[j]) * (0.3 + rnd() * 0.3), pass: true });
			}
			function rough(pts, amp, depth) {
				if (!depth) return pts;
				var out = [pts[0]];
				for (var q = 0; q < pts.length - 1; q++) {
					var a = pts[q], b = pts[q + 1], len = Math.hypot(b.x - a.x, b.y - a.y);
					out.push({ x: (a.x + b.x) / 2 + (rnd() - 0.5) * len * 0.1, y: (a.y + b.y) / 2 + (rnd() - 0.35) * len * amp }, b);
				}
				return rough(out, amp * 0.62, depth - 1);
			}
			var pts = rough(ctrl, 0.2, 3), sil = "M-140,900";
			pts.forEach(function (p) { sil += " L" + f0(p.x) + "," + f0(p.y); });
			sil += " L1720,900 Z";
			var out = '<defs><clipPath id="clip' + id + '"><path d="' + sil + '"/></clipPath>' +
				'<linearGradient id="gRange' + id + '" gradientUnits="userSpaceOnUse" x1="0" y1="' + f0(base - hMax) + '" x2="0" y2="' + base + '"><stop offset="0" stop-color="' + rock + '"/><stop offset="1" stop-color="' + foot + '"/></linearGradient></defs>' +
				'<path d="' + sil + '" fill="url(#gRange' + id + ')"/>';
			var snow = "", shadows = "", lines = "";
			pts.forEach(function (p, i) {
				if (!p.peak) return;
				var h = p.h, e = i + 1;
				while (e < pts.length - 1 && !pts[e].pass) e++;
				var pass = pts[e];
				// the spur
				var spur = [], sx = p.x, sy = p.y, run = (pass.x - p.x) * 0.38;
				for (k = 1; k <= 7; k++) {
					sx += run / 7 * (0.2 + rnd() * 1.6) + (k % 2 ? 1 : -1) * h * 0.035;
					sy += (base - p.y) / 7;
					spur.push([sx, sy]);
				}
				var d = "M" + f0(p.x) + "," + f0(p.y);
				for (k = i + 1; k <= e; k++) d += " L" + f0(pts[k].x) + "," + f0(pts[k].y);
				d += " L" + f0(pass.x) + "," + (base + 40) + " L" + f0(spur[6][0]) + "," + (base + 40);
				for (k = 6; k >= 0; k--) d += " L" + f0(spur[k][0]) + "," + f0(spur[k][1]);
				shadows += '<path d="' + d + 'Z"/>';
				// a smaller facet on the lit side, and a few gullies
				var fx = p.x - h * (0.25 + rnd() * 0.2), fy = p.y + h * (0.3 + rnd() * 0.15);
				shadows += '<path opacity=".55" d="M' + f0(fx) + ',' + f0(fy) + ' L' + f0(fx + h * 0.12) + ',' + f0(fy + h * 0.3) + ' L' + f0(fx + h * 0.02) + ',' + f0(fy + h * 0.55) + ' L' + f0(fx - h * 0.1) + ',' + (base + 40) + ' L' + f0(fx - h * 0.32) + ',' + (base + 40) + 'Z"/>';
				for (k = 0; k < 4; k++) {
					var gx = p.x - h * (0.08 + rnd() * 0.6), gy = p.y + h * (0.3 + rnd() * 0.3);
					lines += '<path d="M' + f0(gx) + ',' + f0(gy) + ' l' + f0(-h * 0.03) + ',' + f0(h * 0.1) + ' l' + f0(h * 0.02) + ',' + f0(h * 0.09) + ' l' + f0(-h * 0.04) + ',' + f0(h * 0.12) + '"/>';
				}
				// the snow
				if (snowK > 0) {
					var sw = h * 0.75, depth = h * snowK * (0.75 + rnd() * 0.5), teeth = 11;
					d = "M" + f0(p.x - sw) + "," + f0(p.y - 30) + " L" + f0(p.x - sw) + "," + f0(p.y + depth * 0.35);
					for (m = 1; m < teeth; m++) {
						var u = m / teeth, near = 1 - Math.abs(u - 0.5) * 1.3;
						d += " L" + f0(p.x - sw + 2 * sw * u) + "," + f0(p.y + depth * near * (m % 2 ? 1 + rnd() * 0.5 : 0.45 + rnd() * 0.25));
					}
					snow += '<path d="' + d + ' L' + f0(p.x + sw) + ',' + f0(p.y + depth * 0.35) + ' L' + f0(p.x + sw) + ',' + f0(p.y - 30) + 'Z"/>';
				}
			});
			return out + '<g clip-path="url(#clip' + id + ')"><g fill="' + c("#ffffff") + '">' + snow + '</g>' +
				'<g fill="none" stroke="' + shade + '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" opacity=".3">' + lines + '</g>' +
				'<g fill="' + shade + '" opacity=".42">' + shadows + '</g></g>';
		}
		s += range("A", G - 110, 5, 330, 500, c("#b3caee"), c("#c9dcf5"), c("#3a5fa8"), 0.42);
		s += '<rect x="-60" y="' + (G - 420) + '" width="1720" height="300" fill="url(#gHaze)" opacity=".45"/>';
		s += range("B", G - 110, 6, 230, 360, c("#86a6da"), c("#a9c3ea"), c("#284a8c"), 0.3);
		s += '<rect x="-60" y="' + (G - 340) + '" width="1720" height="220" fill="url(#gHaze)" opacity=".5"/>';
		s += range("C", G - 110, 8, 130, 230, c("#5f82bf"), c("#86a6d6"), c("#1d3a73"), 0.12);
		s += '<rect x="-60" y="' + (G - 300) + '" width="1720" height="180" fill="url(#gHaze)" opacity=".8"/>';

		// Hills
		function hill(base, amp, fill, f1, f2) {
			var a = rnd() * 6, b = rnd() * 6, d = "M-40,900 L-40," + base, hx;
			function yAt(q) { return base - amp * (0.6 * Math.sin(q * f1 + a) + 0.4 * Math.sin(q * f2 + b) + 0.7); }
			for (hx = -40; hx <= 1640; hx += 24) d += " L" + hx + "," + f0(yAt(hx));
			return { path: '<path d="' + d + ' L1640,900 Z" fill="' + fill + '"/>', y: yAt };
		}
		function pine(px, py, sc, light, dark) {
			var k = '<g transform="translate(' + f0(px) + ',' + f0(py) + ') scale(' + sc.toFixed(2) + ')"><rect x="-4" y="-14" width="8" height="16" fill="' + c("#5a3d28") + '"/>', j;
			for (j = 3; j >= 0; j--) {
				var ty = -112 + j * 22, hw = 11 + j * 8;
				k += '<path d="M0,' + ty + ' L' + (-hw) + ',' + (ty + 36) + ' L0,' + (ty + 36) + 'Z" fill="' + light + '"/><path d="M0,' + ty + ' L' + hw + ',' + (ty + 36) + ' L0,' + (ty + 36) + 'Z" fill="' + dark + '"/>';
			}
			return k + '</g>';
		}
		function simplePine(px, py, sc, fill) {
			return '<path transform="translate(' + f0(px) + ',' + f0(py) + ') scale(' + sc.toFixed(2) + ')" d="M0,-100 l16,34 h-8 l15,32 h-9 l16,32 h-60 l16,-32 h-9 l15,-32 h-8z" fill="' + fill + '"/>';
		}
		// A wood: pines packed around a few spots of a hill, the far ones drawn first
		function wood(h, spots, perSpot, sc, light, dark, keepOut) {
			var list = [], j, q;
			for (j = 0; j < spots; j++) {
				var cx = rnd() * 1600, spread = 60 + rnd() * 110;
				for (q = 0; q < perSpot; q++) {
					var px = cx + (rnd() - 0.5) * 2 * spread;
					if (keepOut && Math.abs(px - 800) < keepOut) continue;
					list.push({ x: px, y: h.y(px) + 4 + rnd() * 26, s: sc * (0.7 + rnd() * 0.6) });
				}
			}
			list.sort(function (a, b) { return a.y - b.y; });
			return list.map(function (p) { return dark ? pine(p.x, p.y, p.s, light, dark) : simplePine(p.x, p.y, p.s, light); }).join("");
		}
		function windmill(px, py, sc) {
			return '<g transform="translate(' + f0(px) + ',' + f0(py) + ') scale(' + sc + ')"><path d="M-9,0 L-6,-34 h12 L9,0z" fill="' + c("#f4efe6") + '" stroke="' + c("#8a8073") + '" stroke-width="1.5"/>' +
				'<path d="M-8,-34 L0,-44 L8,-34z" fill="' + c("#b5533c") + '"/><rect x="-2.5" y="-10" width="5" height="10" fill="' + c("#7a5233") + '"/>' +
				'<g transform="translate(0,-36)"><g class="spin slow" fill="' + c("#e8dcc4") + '" stroke="' + c("#7a6a55") + '" stroke-width="1">' +
				'<rect x="-3" y="-30" width="6" height="26"/><rect x="-3" y="4" width="6" height="26"/><rect x="-30" y="-3" width="26" height="6"/><rect x="4" y="-3" width="26" height="6"/></g>' +
				'<circle r="3" fill="' + c("#7a6a55") + '"/></g></g>';
		}

		var h1 = hill(G - 150, 60, "url(#gHillA)", 0.0031, 0.0083), h2 = hill(G - 95, 55, "url(#gHillB)", 0.0042, 0.011),
			h3 = hill(G - 40, 34, "url(#gHillC)", 0.0036, 0.0127), h4 = hill(G - 6, 16, "url(#gHillD)", 0.005, 0.016);
		s += h1.path + wood(h1, 9, 16, 0.3, c("#3f7f66"), null);
		s += '<rect x="-60" y="' + (G - 240) + '" width="1720" height="150" fill="url(#gHaze)" opacity=".55"/>';
		s += h2.path + wood(h2, 7, 15, 0.42, c("#2f7a45"), c("#1f5c33"));
		s += windmill(610 + rnd() * 60, h2.y(640) + 6, 1.1) + windmill(960 + rnd() * 60, h2.y(990) + 6, 0.95);
		s += h3.path;
		// The river: it comes down the valley towards us, wider as it gets near, and goes behind the ledge
		var L = "", R = "", mid = "", ry;
		for (i = 0; i <= 12; i++) {
			var u = i / 12, cx = 800 + Math.sin(u * 5.2 + 1) * (70 - u * 30) + (1 - u) * 60, hw = 5 + u * u * 62;
			ry = h3.y(800) - 6 + (G + 6 - h3.y(800)) * u;
			L += (i ? " L" : "M") + f0(cx - hw) + "," + f0(ry);
			R = " L" + f0(cx + hw) + "," + f0(ry) + R;
			mid += (i ? " L" : "M") + f0(cx + hw * 0.25) + "," + f0(ry);
		}
		s += '<path d="' + L + R + 'Z" fill="url(#gWater)" stroke="' + c("#3f8f48") + '" stroke-width="3" stroke-linejoin="round"/>' +
			'<path class="flow" d="' + mid + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-dasharray="14 22" opacity=".75"/>';
		s += wood(h3, 6, 12, 0.6, c("#2f8a40"), c("#1c6130"), 150);
		s += h4.path + wood(h4, 4, 7, 0.85, c("#2c8038"), c("#17552a"), 520);

		// The land: ravines at the back, then the plateaus. A plateau is a rock face of fitted stones
		// (drawn once over everything and cut to the plateaus), a layer of earth and the grass on top.
		var segs = land.segs.map(function (g) { return { x0: g.x0 * 40, x1: g.x1 * 40, top: G - g.h * 40 }; }), high = G;
		function topAt(px) { for (var q = 0; q < segs.length; q++) if (px >= segs[q].x0 && px <= segs[q].x1) return segs[q].top; return null; }
		segs.forEach(function (g) { high = Math.min(high, g.top); });
		land.gaps.forEach(function (g) { s += Art.ravine(g.x0 * 40, g.x1 * 40, G, c, rnd); });
		s += '<defs><clipPath id="clipLand">' + segs.map(function (g) { return '<rect x="' + g.x0 + '" y="' + g.top + '" width="' + (g.x1 - g.x0) + '" height="' + (902 - g.top) + '"/>'; }).join("") + '</clipPath></defs><g clip-path="url(#clipLand)">';
		s += '<rect x="-80" y="' + high + '" width="1760" height="' + (902 - high) + '" fill="url(#gCliff)"/>';
		var greys = ["#9a8f84", "#857a70", "#a89c8e", "#6f655c", "#b3a698"];
		for (y = high + 20; y < 900; y += 30 + rnd() * 8) {
			x = -40 - rnd() * 40;
			while (x < 1640) {
				var w = 44 + rnd() * 66, hh = 26 + rnd() * 8, k = 6 + rnd() * 6, fy = y + rnd() * 5;
				if (topAt(x) !== null || topAt(x + w) !== null)
					s += '<path d="M' + f0(x + k) + ',' + f0(fy) + ' h' + f0(w - 2 * k) + ' l' + f0(k) + ',' + f0(k * 0.8) + ' v' + f0(hh - k * 1.6) + ' l' + f0(-k) + ',' + f0(k * 0.8) + ' h' + f0(-(w - 2 * k)) + ' l' + f0(-k) + ',' + f0(-k * 0.8) + ' v' + f0(-(hh - k * 1.6)) + 'z" fill="' + c(greys[Math.floor(rnd() * greys.length)]) + '" stroke="' + c("#2e2622") + '" stroke-width="2" stroke-linejoin="round"/>' +
						'<path d="M' + f0(x + k + 2) + ',' + f0(fy + 3) + ' h' + f0(w - 2 * k - 6) + '" stroke="#fff" stroke-width="2" stroke-linecap="round" opacity=".28"/>';
				x += w + 3;
			}
		}
		s += '</g>';
		segs.forEach(function (g) {
			var w = g.x1 - g.x0, T = g.top;
			s += '<rect x="' + g.x0 + '" y="' + T + '" width="' + w + '" height="160" fill="url(#gDepth)"/>';
			// the faces that look into a ravine are in shade
			if (g.x0 > 0) s += '<rect x="' + g.x0 + '" y="' + T + '" width="16" height="' + (902 - T) + '" fill="#000" opacity=".3"/>';
			if (g.x1 < 1600) s += '<rect x="' + (g.x1 - 16) + '" y="' + T + '" width="16" height="' + (902 - T) + '" fill="#000" opacity=".3"/>';
			s += '<rect x="' + g.x0 + '" y="' + T + '" width="' + w + '" height="20" fill="' + c("#5a3f2a") + '"/>';
			var edge = "M" + (g.x0 - 5) + "," + (T - 6);
			for (x = g.x0 - 5; x < g.x1 + 5;) { var bw = Math.min(14 + rnd() * 16, g.x1 + 6 - x), bd = 8 + rnd() * 12; edge += " q" + f0(bw / 2) + "," + f0(bd * 2) + " " + f0(bw) + ",0"; x += bw; }
			s += '<path d="' + edge + ' V' + (T - 8) + ' H' + (g.x0 - 5) + 'Z" fill="' + c("#3f9a35") + '" stroke="' + c("#2a6e24") + '" stroke-width="2"/>' +
				'<rect x="' + (g.x0 - 5) + '" y="' + (T - 7) + '" width="' + (w + 10) + '" height="10" rx="4" fill="' + c("#6fd04a") + '"/>' +
				'<rect x="' + (g.x0 - 5) + '" y="' + (T - 7) + '" width="' + (w + 10) + '" height="3" rx="1.5" fill="' + c("#b6f07a") + '" opacity=".8"/>';
		});
		// Tufts and flowers everywhere; bushes and the big pines only where nothing is built
		for (i = 0; i < 60; i++) {
			x = rnd() * 1600;
			var T = topAt(x), isFlower = rnd() < 0.4;
			if (isFlower) {
				var fc = c(["#ffffff", "#ffd54f", "#ff7fb0", "#ff7fb0", "#c9a0ff"][Math.floor(rnd() * 5)]), fh = 9 + rnd() * 9;
				if (T !== null) s += '<path d="M' + f0(x) + ',' + (T - 5) + ' v' + f0(-fh) + '" stroke="' + c("#2a6e24") + '" stroke-width="2"/><circle cx="' + f0(x) + '" cy="' + f0(T - 6 - fh) + '" r="3.4" fill="' + fc + '"/><circle cx="' + f0(x) + '" cy="' + f0(T - 6 - fh) + '" r="1.3" fill="' + c("#ffb300") + '"/>';
			} else if (T !== null)
				s += '<path d="M' + f0(x) + ',' + (T - 5) + ' l-4,-9 M' + f0(x) + ',' + (T - 5) + ' l1,-13 M' + f0(x) + ',' + (T - 5) + ' l5,-8" stroke="' + c("#3f9a35") + '" stroke-width="2" stroke-linecap="round"/>';
		}
		[524, 1076, 18, 1584].forEach(function (bx) {
			var T = topAt(bx);
			if (T !== null) s += '<g transform="translate(' + bx + ',' + (T - 4) + ')"><circle cx="-11" cy="-7" r="10" fill="' + c("#2f8a35") + '"/><circle cx="10" cy="-8" r="11" fill="' + c("#2f8a35") + '"/><circle cx="0" cy="-13" r="12" fill="' + c("#4fb043") + '"/>' +
				'<circle cx="-5" cy="-15" r="2" fill="' + c("#ff7fb0") + '"/><circle cx="6" cy="-10" r="2" fill="' + c("#ff7fb0") + '"/></g>';
		});
		s += pine(-6, topAt(0) + 6, 2.1, c("#2c8038"), c("#144d24")) + pine(1608, topAt(1600) + 6, 2.3, c("#2c8038"), c("#144d24"));
		return s;
	}

	return { defs: defs, piece: piece, colours: colours, scenery: scenery };
})();
