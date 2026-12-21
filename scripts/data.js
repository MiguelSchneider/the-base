// The Base: what can be built with, what can be fired, and the levels.
// Sizes are in cells (1 cell = 1 Box2D metre = 40 px of the 1600x900 scene).

var BLOCKS = {
	wood:  { name: "Madera",   w: 1, h: 1, hp: 40,  density: 1,   friction: 0.7, bounce: 0.05, beauty: 1, desc: "Ligera y barata. Aguanta poco." },
	stone: { name: "Piedra",   w: 1, h: 1, hp: 95,  density: 2.2, friction: 0.8, bounce: 0.02, beauty: 1, desc: "Pesada y dura. Un buen muro." },
	beam:  { name: "Viga",     w: 3, h: 1, hp: 65,  density: 0.9, friction: 0.7, bounce: 0.05, beauty: 2, desc: "Tres celdas de ancho: ideal para techos." },
	jelly: { name: "Gelatina", w: 1, h: 1, hp: 60,  density: 0.8, friction: 0.5, bounce: 0.7,  beauty: 2, blast: 0.45, desc: "Las balas rebotan y absorbe las explosiones." },
	steel: { name: "Acero",    w: 1, h: 1, hp: 230, density: 4,   friction: 0.6, bounce: 0.02, beauty: 1, desc: "Casi indestructible, y pesa una barbaridad." },
	glass: { name: "Cristal",  w: 1, h: 1, hp: 18,  density: 1,   friction: 0.4, bounce: 0.05, beauty: 4, desc: "Precioso y frágil. Sube la belleza." },
	// Only in the construction between the bases, never in the player's inventory
	earth: { name: "Tierra",   w: 1, h: 1, hp: 45,  density: 1.4, friction: 0.9, bounce: 0,    beauty: 0, desc: "Terrón del montículo central." },
	flag:  { name: "Bandera",  w: 1, h: 1, hp: 12,  density: 0.4, friction: 0.7, bounce: 0.05, beauty: 6, desc: "No protege nada, pero queda de lujo." }
};

// ammo: shots a weapon has for the whole battle (one weapon fires per turn).
// speed: muzzle speed at full power (m/s). impact: factor on the damage of the knock itself.
// blast: {radius (m), dmg at the centre, push (impulse at the centre)}. split: bomblets it opens into.
var WEAPONS = {
	cannon: { ammo: 8, name: "Cañón",   hp: 70, speed: 27, r: 0.28, density: 7, impact: 1.4, desc: "Bala maciza: golpea fuerte, no explota." },
	missile: { ammo: 6, name: "Misil",   hp: 60, speed: 26, r: 0.22, density: 2, blast: { radius: 2.4, dmg: 55, push: 13 }, desc: "Explota al tocar. Los muros hacen de escudo." },
	cluster: { ammo: 4, name: "Racimo",  hp: 60, speed: 26, r: 0.3,  density: 2, split: 3, blast: { radius: 1.7, dmg: 32, push: 9 }, desc: "Se abre en tres bombas al caer." },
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
var LEVELS = [
	{ name: "Primer contacto", inv: { wood: 8, cannon: 1 },
	  ai: { blocks: { wood: 10 }, weapons: ["cannon"], layers: 1, towers: 0, err: 0.11, rate: 7 }, mid: { styles: ["mound"], h: [2, 3], steel: 0 }, land: { types: ["flat"], dh: 0 }, news: ["wood", "cannon"] },
	{ name: "Piedra sobre piedra", inv: { wood: 10, stone: 4, cannon: 2 },
	  ai: { blocks: { wood: 11, stone: 3 }, weapons: ["cannon", "cannon"], layers: 1, towers: 1, err: 0.10, rate: 6.5 }, mid: { styles: ["pyramid", "mound"], h: [3, 4], steel: 0 }, land: { types: ["island"], dh: 1 }, news: ["stone"] },
	{ name: "Fuego a discreción", inv: { wood: 8, stone: 5, beam: 2, cannon: 1, missile: 1 },
	  ai: { blocks: { wood: 12, stone: 6 }, weapons: ["cannon", "missile"], layers: 2, towers: 1, err: 0.09, rate: 6 }, mid: { styles: ["mound", "towers"], h: [3, 5], steel: 0 }, land: { types: ["island", "flat"], dh: 2 }, news: ["beam", "missile"] },
	{ name: "Castillo de gelatina", inv: { wood: 8, stone: 6, beam: 2, jelly: 4, flag: 1, cannon: 1, missile: 2 },
	  ai: { blocks: { wood: 9, stone: 8, jelly: 4, flag: 1 }, weapons: ["cannon", "missile", "missile"], layers: 2, towers: 1, err: 0.085, rate: 5.5 }, mid: { styles: ["towers", "pyramid"], h: [4, 6], steel: 0 }, land: { types: ["ravine"], dh: 2 }, news: ["jelly", "flag"] },
	{ name: "Nervios de acero", inv: { wood: 8, stone: 6, beam: 3, jelly: 3, steel: 3, flag: 1, cannon: 1, missile: 1, cluster: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 4, steel: 3, flag: 1 }, weapons: ["missile", "cluster", "cannon"], layers: 2, towers: 2, err: 0.08, rate: 5 }, mid: { styles: ["wall", "castle"], h: [5, 7], steel: 0.05 }, land: { types: ["island"], dh: 3 }, news: ["steel", "cluster"] },
	{ name: "Palacio de cristal", inv: { wood: 8, stone: 7, beam: 3, jelly: 4, steel: 4, glass: 5, flag: 2, cannon: 1, missile: 2, cluster: 1 },
	  ai: { blocks: { wood: 9, stone: 10, jelly: 5, steel: 5, glass: 3, flag: 1 }, weapons: ["missile", "missile", "cluster"], layers: 2, towers: 2, err: 0.07, rate: 4.5 }, mid: { styles: ["castle", "towers"], h: [6, 8], steel: 0.1 }, land: { types: ["island", "ravine"], dh: 3 }, news: ["glass"] },
	{ name: "El Bombazo", inv: { wood: 8, stone: 8, beam: 3, jelly: 5, steel: 5, glass: 4, flag: 2, cannon: 1, missile: 1, cluster: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 12, jelly: 5, steel: 7, glass: 2, flag: 1 }, weapons: ["missile", "cluster", "mega"], layers: 3, towers: 2, err: 0.065, rate: 4 }, mid: { styles: ["wall", "castle"], h: [7, 9], steel: 0.15 }, land: { types: ["island"], dh: 3 }, news: ["mega"] },
	{ name: "La gran batalla", inv: { wood: 8, stone: 10, beam: 4, jelly: 6, steel: 7, glass: 5, flag: 3, cannon: 1, missile: 2, cluster: 1, mega: 1 },
	  ai: { blocks: { wood: 9, stone: 14, jelly: 6, steel: 10, glass: 3, flag: 2 }, weapons: ["missile", "missile", "cluster", "mega"], layers: 3, towers: 3, err: 0.06, rate: 3.5 }, mid: { styles: ["castle", "wall"], h: [8, 10], steel: 0.2 }, land: { types: ["island", "ravine"], dh: 3 }, news: [] }
];
