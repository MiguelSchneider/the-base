// The Base: what can be built with, what can be fired, and the levels.
// Sizes are in cells (1 cell = 1 Box2D metre = 40 px of the 1600x900 scene).

var BLOCKS = {
	wood:  { name: "Madera",   w: 1, h: 1, hp: 40,  density: 1,   friction: 0.7, bounce: 0.05, beauty: 1, burn: true, desc: "Ligera y barata. Aguanta poco, y arde." },
	stone: { name: "Piedra",   w: 1, h: 1, hp: 95,  density: 2.2, friction: 0.8, bounce: 0.02, beauty: 1, desc: "Pesada y dura. Un buen muro." },
	beam:  { name: "Viga",     w: 3, h: 1, hp: 65,  density: 0.9, friction: 0.7, bounce: 0.05, beauty: 2, burn: true, desc: "Tres celdas de ancho: ideal para techos. Arde." },
	jelly: { name: "Gelatina", w: 1, h: 1, hp: 60,  density: 0.8, friction: 0.5, bounce: 0.7,  beauty: 2, blast: 0.45, desc: "Las balas rebotan y absorbe las explosiones." },
	steel: { name: "Acero",    w: 1, h: 1, hp: 230, density: 4,   friction: 0.6, bounce: 0.02, beauty: 1, desc: "Casi indestructible, y pesa una barbaridad." },
	glass: { name: "Cristal",  w: 1, h: 1, hp: 18,  density: 1,   friction: 0.4, bounce: 0.05, beauty: 4, clear: true, desc: "Precioso y frágil. El láser lo atraviesa." },
	// charges: impacts it cancels altogether. spring: shots bounce off it without going off. boom: the blast it makes
	// when it is destroyed. repair: every `every` steps it gives `hp` to the most damaged piece of its side within `radius`.
	shield: { name: "Escudo",    w: 1, h: 1, hp: 35,  density: 1.2, friction: 0.7, bounce: 0.05, beauty: 2, charges: 3, desc: "Anula por completo los 3 primeros impactos que recibe." },
	spring: { name: "Muelle",    w: 1, h: 1, hp: 45,  density: 1,   friction: 0.6, bounce: 0.95, beauty: 1, spring: true, desc: "Los proyectiles rebotan en él sin explotar." },
	tnt:    { name: "Explosivo", w: 1, h: 1, hp: 22,  density: 1.2, friction: 0.7, bounce: 0.05, beauty: 0, boom: { radius: 2.6, dmg: 50, push: 16 }, desc: "Si lo destruyen, explota. Ojo con ponerlo junto a tu núcleo." },
	repair: { name: "Reparadora", w: 1, h: 1, hp: 50, density: 1.5, friction: 0.7, bounce: 0.05, beauty: 2, repair: { radius: 3.2, hp: 6, every: 180 }, desc: "Cada 3 segundos repara la pieza más dañada que tenga cerca." },
	// Only in the construction between the bases, never in the player's inventory
	earth: { name: "Tierra",   w: 1, h: 1, hp: 45,  density: 1.4, friction: 0.9, bounce: 0,    beauty: 0, desc: "Terrón del montículo central." },
	flag:  { name: "Bandera",  w: 1, h: 1, hp: 12,  density: 0.4, friction: 0.7, bounce: 0.05, beauty: 6, burn: true, desc: "No protege nada, pero queda de lujo." }
};

// ammo: shots a weapon has for the whole battle (one weapon fires per turn).
// speed: muzzle speed at full power (m/s). impact: factor on the damage of the knock itself.
// blast: {radius (m), dmg at the centre, push (impulse at the centre)}. split: bomblets it opens into.
var WEAPONS = {
	cannon: { ammo: 8, name: "Cañón",   hp: 70, speed: 27, r: 0.28, density: 7, impact: 1.4, desc: "Bala maciza: golpea fuerte, no explota." },
	missile: { ammo: 6, name: "Misil",   hp: 60, speed: 26, r: 0.22, density: 2, blast: { radius: 2.4, dmg: 55, push: 13 }, desc: "Explota al tocar. Los muros hacen de escudo." },
	cluster: { ammo: 4, name: "Racimo",  hp: 60, speed: 26, r: 0.3,  density: 2, split: 3, blast: { radius: 1.7, dmg: 32, push: 9 }, desc: "Se abre en tres bombas al caer." },
	// laser: a straight, instant ray (it goes through blocks marked clear). pierce: blocks it goes through, hurting each.
	// burst: it bounces `bounces` times and then goes off and throws `bomblets`. fire: what it sets alight (blocks marked burn).
	laser: { ammo: 5, name: "Láser",   hp: 55, speed: 27, r: 0.1, density: 1, laser: { dmg: 38, range: 46 }, desc: "Rayo recto e instantáneo. Atraviesa el cristal." },
	drill: { ammo: 5, name: "Taladro", hp: 60, speed: 28, r: 0.22, density: 6, impact: 1, pierce: { n: 3, dmg: 45 }, desc: "Perfora hasta tres bloques seguidos." },
	bouncer: { ammo: 4, name: "Rebotadora", hp: 60, speed: 24, r: 0.3, density: 2, impact: 0.4, bounce: 0.72, burst: { bounces: 3, bomblets: 4, blast: { radius: 1.8, dmg: 30, push: 10 } }, desc: "Rebota dos veces y al tercer golpe revienta en cuatro bombas." },
	flame: { ammo: 4, name: "Lanzallamas", hp: 60, speed: 25, r: 0.24, density: 1.5, fire: { radius: 2.2, time: 330, dmg: 8 }, desc: "Bola de fuego: la madera arde y el fuego se contagia." },
	mega: { ammo: 2, name: "Bombazo", hp: 80, speed: 23, r: 0.42, density: 4, blast: { radius: 3.8, dmg: 80, push: 26 }, desc: "Lento, enorme y devastador." }
};

var CORE_HP = 100;

// inv: what the player gets. ai.blocks / ai.weapons: what the enemy base is generated with.
// ai.layers: how many shells around its core. ai.towers: extra columns. ai.err: aiming error (fraction).
// ai.rate: seconds between enemy shots in continuous fire.
// mid: the construction between the bases: styles it is drawn from (mound, pyramid, towers, wall, castle),
// land: the ground. types it is drawn from: flat, island (a ravine with a rock in the middle, where the construction stands)
// or ravine (one wide ravine and no construction); dh: the plateaus of the two bases are raised 1..dh cells, each its own.
// h: [min, max] height in cells, steel: share of steel blocks in walls and castles. news: pieces presented in this level.
// One new piece per level (news), then three levels with everything. The enemy's aiming error (err) and its seconds
// between shots in continuous fire (rate) are not written here: they go evenly from the first level to the last (below).
var LEVELS = [
	{ name: "Primer contacto", inv: { wood: 8, cannon: 1 },
	  ai: { blocks: { wood: 10 }, weapons: ["cannon"], layers: 1, towers: 0 }, mid: { styles: ["mound"], h: [2, 3], steel: 0 }, land: { types: ["flat"], dh: 0 }, news: ["wood", "cannon"] },
	{ name: "Piedra sobre piedra", inv: { wood: 10, stone: 4, cannon: 2 },
	  ai: { blocks: { wood: 11, stone: 3 }, weapons: ["cannon", "cannon"], layers: 1, towers: 1 }, mid: { styles: ["pyramid", "mound"], h: [3, 4], steel: 0 }, land: { types: ["island"], dh: 1 }, news: ["stone"] },
	{ name: "A cubierto", inv: { wood: 9, stone: 5, beam: 2, cannon: 2 },
	  ai: { blocks: { wood: 12, stone: 5 }, weapons: ["cannon", "cannon"], layers: 1, towers: 1 }, mid: { styles: ["mound", "towers"], h: [3, 4], steel: 0 }, land: { types: ["flat", "island"], dh: 1 }, news: ["beam"] },
	{ name: "Fuego a discreción", inv: { wood: 8, stone: 5, beam: 2, cannon: 1, missile: 1 },
	  ai: { blocks: { wood: 12, stone: 6 }, weapons: ["cannon", "missile"], layers: 2, towers: 1 }, mid: { styles: ["mound", "towers"], h: [3, 5], steel: 0 }, land: { types: ["island"], dh: 2 }, news: ["missile"] },
	{ name: "Castillo de gelatina", inv: { wood: 8, stone: 5, beam: 2, jelly: 4, cannon: 1, missile: 1 },
	  ai: { blocks: { wood: 10, stone: 7, jelly: 4 }, weapons: ["cannon", "missile"], layers: 2, towers: 1 }, mid: { styles: ["towers", "pyramid"], h: [4, 5], steel: 0 }, land: { types: ["island", "flat"], dh: 2 }, news: ["jelly"] },
	{ name: "Abriendo brecha", inv: { wood: 8, stone: 6, beam: 2, jelly: 3, cannon: 1, missile: 1, drill: 1 },
	  ai: { blocks: { wood: 9, stone: 8, jelly: 4 }, weapons: ["cannon", "missile", "drill"], layers: 2, towers: 1 }, mid: { styles: ["towers", "wall"], h: [4, 6], steel: 0 }, land: { types: ["ravine"], dh: 2 }, news: ["drill"] },
	{ name: "Nervios de acero", inv: { wood: 8, stone: 6, beam: 3, jelly: 3, steel: 3, cannon: 1, missile: 1, drill: 1 },
	  ai: { blocks: { wood: 9, stone: 9, jelly: 4, steel: 3 }, weapons: ["cannon", "missile", "drill"], layers: 2, towers: 2 }, mid: { styles: ["wall", "castle"], h: [5, 6], steel: 0.05 }, land: { types: ["island"], dh: 2 }, news: ["steel"] },
	{ name: "Lluvia de bombas", inv: { wood: 8, stone: 6, beam: 3, jelly: 3, steel: 3, missile: 1, drill: 1, cluster: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 4, steel: 3 }, weapons: ["missile", "cluster", "drill"], layers: 2, towers: 2 }, mid: { styles: ["castle", "towers"], h: [5, 7], steel: 0.05 }, land: { types: ["island"], dh: 3 }, news: ["cluster"] },
	{ name: "Manejar con cuidado", inv: { wood: 8, stone: 6, beam: 3, jelly: 3, steel: 3, tnt: 2, missile: 1, drill: 1, cluster: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 4, steel: 3, tnt: 2 }, weapons: ["missile", "cluster", "cannon"], layers: 2, towers: 2 }, mid: { styles: ["wall", "castle"], h: [5, 7], steel: 0.05 }, land: { types: ["island", "flat"], dh: 2 }, news: ["tnt"] },
	{ name: "Palacio de cristal", inv: { wood: 8, stone: 7, beam: 3, steel: 4, glass: 5, tnt: 1, flag: 2, missile: 1, drill: 1, cluster: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 5, steel: 4, glass: 3, tnt: 1, flag: 1 }, weapons: ["missile", "cluster", "drill"], layers: 2, towers: 2 }, mid: { styles: ["castle", "towers"], h: [6, 7], steel: 0.1 }, land: { types: ["island"], dh: 3 }, news: ["glass", "flag"] },
	{ name: "Luz y precisión", inv: { wood: 8, stone: 7, beam: 3, steel: 4, glass: 5, flag: 1, missile: 1, cluster: 1, laser: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 5, steel: 4, glass: 3, tnt: 1, flag: 1 }, weapons: ["missile", "laser", "cluster"], layers: 2, towers: 2 }, mid: { styles: ["towers", "wall"], h: [5, 7], steel: 0.1 }, land: { types: ["ravine", "island"], dh: 2 }, news: ["laser"] },
	{ name: "Devuelto al remitente", inv: { wood: 8, stone: 7, beam: 3, steel: 4, glass: 4, spring: 2, flag: 1, missile: 1, cluster: 1, laser: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 5, steel: 5, glass: 3, spring: 2, tnt: 1, flag: 1 }, weapons: ["missile", "laser", "cluster", "cannon"], layers: 2, towers: 2 }, mid: { styles: ["castle", "wall"], h: [6, 8], steel: 0.1 }, land: { types: ["island"], dh: 3 }, news: ["spring"] },
	{ name: "Jugar con fuego", inv: { wood: 8, stone: 7, beam: 3, steel: 4, glass: 3, spring: 2, flag: 1, missile: 1, drill: 1, laser: 1, flame: 1 },
	  ai: { blocks: { wood: 14, stone: 8, jelly: 4, steel: 4, spring: 1, tnt: 1, flag: 1 }, weapons: ["missile", "flame", "cluster"], layers: 2, towers: 2 }, mid: { styles: ["towers", "castle"], h: [6, 8], steel: 0.1 }, land: { types: ["island", "flat"], dh: 3 }, news: ["flame"] },
	{ name: "Escudos arriba", inv: { wood: 8, stone: 8, beam: 3, jelly: 3, steel: 4, shield: 2, spring: 1, flag: 2, missile: 1, cluster: 1, laser: 1, flame: 1 },
	  ai: { blocks: { wood: 9, stone: 11, jelly: 5, steel: 5, shield: 2, spring: 1, tnt: 1, flag: 1 }, weapons: ["missile", "flame", "laser", "cluster"], layers: 3, towers: 2 }, mid: { styles: ["wall", "castle"], h: [6, 8], steel: 0.15 }, land: { types: ["island"], dh: 3 }, news: ["shield"] },
	{ name: "Bota y rebota", inv: { wood: 8, stone: 8, beam: 3, jelly: 4, steel: 5, shield: 2, tnt: 1, flag: 2, missile: 1, drill: 1, flame: 1, bouncer: 1 },
	  ai: { blocks: { wood: 9, stone: 12, jelly: 5, steel: 6, shield: 1, spring: 1, tnt: 2, flag: 1 }, weapons: ["missile", "bouncer", "drill", "cluster"], layers: 3, towers: 2 }, mid: { styles: ["castle", "towers"], h: [7, 9], steel: 0.15 }, land: { types: ["island", "ravine"], dh: 3 }, news: ["bouncer"] },
	{ name: "Taller de campaña", inv: { wood: 8, stone: 9, beam: 3, steel: 6, glass: 3, shield: 2, spring: 1, repair: 1, flag: 2, missile: 1, cluster: 1, laser: 1, bouncer: 1 },
	  ai: { blocks: { wood: 9, stone: 12, jelly: 5, steel: 7, glass: 2, shield: 1, spring: 1, repair: 1, tnt: 1, flag: 1 }, weapons: ["missile", "laser", "bouncer", "cluster"], layers: 3, towers: 2 }, mid: { styles: ["wall", "castle"], h: [7, 9], steel: 0.15 }, land: { types: ["island"], dh: 3 }, news: ["repair"] },
	{ name: "El Bombazo", inv: { wood: 8, stone: 9, beam: 4, jelly: 4, steel: 6, shield: 2, repair: 1, flag: 2, missile: 1, flame: 1, bouncer: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 13, jelly: 5, steel: 8, glass: 2, shield: 1, spring: 1, repair: 1, tnt: 2, flag: 1 }, weapons: ["missile", "flame", "bouncer", "mega"], layers: 3, towers: 2 }, mid: { styles: ["wall", "castle"], h: [7, 9], steel: 0.15 }, land: { types: ["island"], dh: 3 }, news: ["mega"] },
	{ name: "Al borde del abismo", inv: { wood: 8, stone: 10, beam: 4, steel: 7, glass: 4, shield: 2, spring: 2, flag: 3, missile: 1, drill: 1, cluster: 1, laser: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 13, jelly: 6, steel: 9, glass: 3, shield: 2, spring: 1, tnt: 2, flag: 2 }, weapons: ["missile", "laser", "drill", "cluster", "mega"], layers: 3, towers: 3 }, mid: { styles: ["castle"], h: [8, 9], steel: 0.2 }, land: { types: ["ravine"], dh: 3 }, news: [] },
	{ name: "La fortaleza", inv: { wood: 8, stone: 10, beam: 4, jelly: 4, steel: 7, shield: 2, tnt: 2, repair: 1, flag: 3, missile: 1, drill: 1, flame: 1, bouncer: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 14, jelly: 6, steel: 10, shield: 2, spring: 1, repair: 1, tnt: 2, flag: 2 }, weapons: ["missile", "drill", "bouncer", "flame", "mega"], layers: 3, towers: 3 }, mid: { styles: ["castle", "wall"], h: [9, 10], steel: 0.25 }, land: { types: ["island"], dh: 3 }, news: [] },
	{ name: "La gran batalla", inv: { wood: 8, stone: 10, beam: 4, steel: 8, glass: 4, shield: 3, spring: 2, repair: 1, flag: 3, missile: 1, laser: 1, flame: 1, bouncer: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 14, jelly: 6, steel: 10, glass: 3, shield: 2, spring: 1, repair: 1, tnt: 2, flag: 2 }, weapons: ["missile", "laser", "drill", "cluster", "mega"], layers: 3, towers: 3 }, mid: { styles: ["castle", "wall"], h: [8, 10], steel: 0.2 }, land: { types: ["island", "ravine"], dh: 3 }, news: [] }
];
LEVELS.forEach(function (L, i) {
	var t = i / (LEVELS.length - 1);
	L.ai.err = 0.10 - 0.055 * t;
	L.ai.rate = 6 - 3.5 * t;
});

// Difficulty (Ajustes): rate and err multiply the enemy's seconds between shots and its aiming error; heat multiplies
// what a shot heats the player's weapon in continuous fire; guide is how many steps of the flight the aiming guide
// shows (0: all of it, with the point of impact).
var DIFFS = {
	easy:   { name: "Fácil",   rate: 1.4,  err: 1.5, heat: 0.7, guide: 0 },
	normal: { name: "Normal",  rate: 1,    err: 1,   heat: 1,   guide: 95 },
	hard:   { name: "Difícil", rate: 0.68, err: 0.6, heat: 1.3, guide: 38 }
};
