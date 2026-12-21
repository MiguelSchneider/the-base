// Sounds: everything is synthesised with Web Audio, there are no files.

var Sfx = (function () {
	var ctx = null, on = localStorage.getItem("base.sound") !== "off", last = {};

	function unlock() {
		try {
			if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
			if (ctx.state !== "running") ctx.resume();
		} catch (e) {}
	}
	window.addEventListener("pointerdown", unlock, true);
	window.addEventListener("keydown", unlock, true);

	function ok() { return on && ctx && ctx.state === "running"; }

	function tone(type, from, to, dur, vol, delay) {
		if (!ok()) return;
		var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
		o.type = type;
		o.frequency.setValueAtTime(from, t);
		o.frequency.exponentialRampToValueAtTime(Math.max(to, 1), t + dur);
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(vol, t + 0.012);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		o.connect(g); g.connect(ctx.destination);
		o.start(t); o.stop(t + dur + 0.03);
	}

	function noise(dur, vol, from, to) {
		if (!ok()) return;
		var n = Math.floor(ctx.sampleRate * dur), buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
		for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
		var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime;
		s.buffer = buf; f.type = "lowpass";
		f.frequency.setValueAtTime(from, t);
		f.frequency.exponentialRampToValueAtTime(to, t + dur);
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		s.connect(f); f.connect(g); g.connect(ctx.destination);
		s.start(t);
	}

	// No more than one sound of a kind every `gap` ms
	function rare(name, gap) {
		var now = performance.now();
		if (last[name] && now - last[name] < gap) return false;
		last[name] = now;
		return true;
	}

	return {
		isOn: function () { return on; },
		toggle: function () { on = !on; localStorage.setItem("base.sound", on ? "on" : "off"); return on; },
		click: function () { tone("triangle", 700, 900, 0.06, 0.08); },
		place: function () { tone("sine", 320, 520, 0.09, 0.14); },
		remove: function () { tone("sine", 420, 200, 0.1, 0.1); },
		nope: function () { tone("square", 160, 120, 0.12, 0.05); },
		stretch: function (p) { if (rare("st", 60)) tone("triangle", 260 + p * 500, 280 + p * 520, 0.04, 0.04); },
		shoot: function (big) { noise(0.25, 0.35, big ? 900 : 1800, 200); tone("sine", big ? 160 : 240, 50, 0.22, 0.3); },
		boom: function (size) {
			if (!rare("boom", 50)) return;
			noise(0.35 + size * 0.5, Math.min(0.9, 0.35 + size * 0.5), 1400, 60);
			tone("sine", 120, 28, 0.4 + size * 0.4, 0.5);
		},
		// the end of a core: a long low rumble under a crack, and a falling tone
		coreBoom: function () {
			noise(1.8, 0.9, 1800, 40); noise(0.25, 0.6, 6000, 600);
			tone("sine", 140, 22, 1.6, 0.6); tone("sawtooth", 420, 40, 0.9, 0.12); tone("sine", 70, 30, 1.2, 0.45, 0.35);
		},
		thud: function (v) { if (rare("thud", 70)) tone("sine", 150, 60, 0.12, Math.min(0.3, 0.05 + v * 0.02)); },
		crack: function () { if (rare("crack", 60)) { noise(0.12, 0.25, 5000, 800); tone("square", 500, 120, 0.08, 0.05); } },
		whistle: function () { tone("sine", 1500, 500, 1.1, 0.035, 0.15); },
		split: function () { tone("square", 900, 1500, 0.08, 0.06); },
		turn: function () { tone("triangle", 520, 780, 0.12, 0.1); tone("triangle", 780, 1040, 0.14, 0.1, 0.1); },
		enemy: function () { tone("sawtooth", 300, 200, 0.18, 0.06); tone("sawtooth", 200, 140, 0.2, 0.06, 0.14); },
		win: function () { [523, 659, 784, 1047, 1319].forEach(function (f, i) { tone("triangle", f, f * 1.01, 0.25, 0.16, i * 0.12); }); },
		lose: function () { [392, 330, 262, 196].forEach(function (f, i) { tone("triangle", f, f * 0.97, 0.35, 0.14, i * 0.2); }); }
	};
})();
