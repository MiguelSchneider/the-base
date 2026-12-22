// Languages. The game is written in Spanish; T(text) gives the text in the language in use, looking the Spanish
// one up in EN (a text that is not there stays in Spanish). {0}, {1} are replaced by the other arguments.
// The language is the one chosen in Ajustes (localStorage "base.lang") or, failing that, the browser's:
// Spanish if the browser is in Spanish, English otherwise.
var Lang = (function () {
	var EN = {
		// pieces
		"Madera": "Wood", "Ligera y barata. Aguanta poco, y arde.": "Light and cheap. Weak, and it burns.",
		"Piedra": "Stone", "Pesada y dura. Un buen muro.": "Heavy and hard. Makes a good wall.",
		"Viga": "Beam", "Tres celdas de ancho: ideal para techos. Arde.": "Three cells wide: ideal for roofs. It burns.",
		"Gelatina": "Jelly", "Las balas rebotan y absorbe las explosiones.": "Shells bounce off it and it soaks up blasts.",
		"Acero": "Steel", "Casi indestructible, y pesa una barbaridad.": "Almost indestructible, and it weighs a ton.",
		"Cristal": "Glass", "Precioso y frágil. El láser lo atraviesa.": "Pretty and fragile. The laser goes through it.",
		"Escudo": "Shield", "Anula por completo los 3 primeros impactos que recibe.": "Cancels the first 3 hits it takes altogether.",
		"Muelle": "Spring", "Los proyectiles rebotan en él sin explotar.": "Shots bounce off it without going off.",
		"Explosivo": "Explosive", "Si lo destruyen, explota. Ojo con ponerlo junto a tu núcleo.": "It explodes when destroyed. Careful about putting it next to your core.",
		"Reparadora": "Repairer", "Cada 3 segundos repara la pieza más dañada que tenga cerca.": "Every 3 seconds it mends the most damaged piece nearby.",
		"Tierra": "Earth", "Terrón del montículo central.": "A clod from the mound in the middle.",
		"Bandera": "Flag", "No protege nada, pero queda de lujo.": "Protects nothing, but it looks great.",
		"Cañón": "Cannon", "Bala maciza: golpea fuerte, no explota.": "Solid shot: hits hard, does not explode.",
		"Misil": "Missile", "Explota al tocar. Los muros hacen de escudo.": "Explodes on contact. Walls give shelter.",
		"Racimo": "Cluster", "Se abre en tres bombas al caer.": "Splits into three bombs on the way down.",
		"Láser": "Laser", "Rayo recto e instantáneo. Atraviesa el cristal.": "A straight, instant ray. It goes through glass.",
		"Taladro": "Drill", "Perfora hasta tres bloques seguidos.": "Bores through up to three blocks in a row.",
		"Rebotadora": "Bouncer", "Rebota dos veces y al tercer golpe revienta en cuatro bombas.": "Bounces twice and on the third hit bursts into four bombs.",
		"Lanzallamas": "Flamer", "Bola de fuego: la madera arde y el fuego se contagia.": "Fireball: wood burns and the fire spreads.",
		"Bombazo": "Big Bomb", "Lento, enorme y devastador.": "Slow, huge and devastating.",
		"Núcleo": "Core",
		// levels
		"Primer contacto": "First contact", "Piedra sobre piedra": "Stone upon stone", "A cubierto": "Under cover",
		"Fuego a discreción": "Fire at will", "Castillo de gelatina": "Jelly castle", "Abriendo brecha": "Breaking through",
		"Nervios de acero": "Nerves of steel", "Lluvia de bombas": "Raining bombs", "Manejar con cuidado": "Handle with care",
		"Palacio de cristal": "Crystal palace", "Luz y precisión": "Light and precision", "Devuelto al remitente": "Return to sender",
		"Jugar con fuego": "Playing with fire", "Escudos arriba": "Shields up", "Bota y rebota": "Bounce, bounce",
		"Taller de campaña": "Field workshop", "El Bombazo": "The Big Bomb", "Al borde del abismo": "On the brink",
		"La fortaleza": "The fortress", "La gran batalla": "The great battle",
		// menu and settings
		"Construye tu base, protege el núcleo y destruye el del enemigo.": "Build your base, protect the core and destroy the enemy's.",
		"🧱 Coloca bloques y armas &nbsp;·&nbsp; 🎯 Arrastra hacia atrás desde un arma y suelta para disparar &nbsp;·&nbsp; 💥 Gana quien revienta el núcleo rival":
			"🧱 Place blocks and weapons &nbsp;·&nbsp; 🎯 Drag back from a weapon and let go to fire &nbsp;·&nbsp; 💥 Blow up the other core to win",
		"Nivel {0}": "Level {0}", "Página {0}": "Page {0}", "Página anterior": "Previous page", "Página siguiente": "Next page",
		"Ajustes": "Settings", "Hecho": "Done", "Idioma": "Language",
		"Sin conexión: no disponible en este navegador": "Offline: not available in this browser",
		"Sin conexión: guardando el juego…": "Offline: saving the game…",
		"Sin conexión: todavía no hay copia. Abre el juego otra vez con conexión.": "Offline: no copy yet. Open the game again with a connection.",
		"Sin conexión: faltan {0} ficheros. Abre el juego otra vez con conexión.": "Offline: {0} files missing. Open the game again with a connection.",
		"Sin conexión: copia lista ✓": "Offline: copy ready ✓",
		"Dificultad": "Difficulty", "Fácil": "Easy", "Normal": "Normal", "Difícil": "Hard",
		"Enemigo lento y torpe · guía de tiro completa": "Slow, clumsy enemy · full aiming guide",
		"Guía de tiro a medias · las ráfagas calientan": "Half an aiming guide · bursts heat the weapon",
		"Enemigo rápido y certero · guía muy corta": "Fast, accurate enemy · very short guide",
		"Modo de juego": "Game mode", "Fuego continuo": "Continuous fire", "Todos disparan a la vez": "Everybody fires at once",
		"Por turnos": "Turn by turn", "Un disparo cada uno, con calma": "One shot each, no hurry",
		"Gráficos": "Graphics", "Industrial": "Industrial", "Acero, ladrillo y reactores": "Steel, brick and reactors",
		"Dibujos": "Cartoon", "Bloques con cara y mucho color": "Blocks with faces and lots of colour",
		"Gráficos industriales": "Industrial graphics", "Gráficos de dibujos": "Cartoon graphics",
		"Niveles": "Levels", "Campaña": "Campaign", "Gana para abrir el siguiente": "Win to open the next one",
		"Todos abiertos": "All open", "Juega el nivel que quieras": "Play any level you like",
		"Sonido": "Sound", "Con sonido": "Sound on", "Disparos, golpes y explosiones": "Shots, knocks and explosions",
		"Silencio": "Silent", "Sin efectos de sonido": "No sound effects",
		"Gira la pantalla para jugar": "Turn your screen to play",
		// building
		"Tu núcleo": "Your core", "Núcleo enemigo": "Enemy core", "Pasar turno": "Skip turn", "Volver a construir": "Build again",
		"Elige una pieza y haz clic en tu zona.": "Pick a piece and click in your zone.",
		"Belleza de tu base: variedad, simetría y piezas bonitas": "How pretty your base is: variety, symmetry and pretty pieces",
		"Cerrar": "Close", "Fichas de las piezas": "Piece cards", "Vaciar": "Clear", "¡A la batalla!": "To battle!", "Belleza": "Beauty", "NUEVO": "NEW",
		"TU ZONA": "YOUR ZONE", "BASE ENEMIGA": "ENEMY BASE",
		"Construye tu base": "Build your base",
		"Tu base del nivel {0}": "Your base from level {0}",
		"Tu base del nivel {0} (1 pieza no está en este)": "Your base from level {0} (1 piece is not in this one)",
		"Tu base del nivel {0} ({1} piezas no están en este)": "Your base from level {0} ({1} pieces are not in this one)",
		"Nuevo: {0}": "New: {0}", " y ": " and ",
		"{0} disparos.": "{0} shots.",
		"Toca: colocar · Arrastra: mover · Toca una pieza: quitar.": "Tap: place · Drag: move · Tap a piece: remove.",
		"Clic: colocar · Arrastra: mover · Clic derecho: quitar.": "Click: place · Drag: move · Right click: remove.",
		"Las piezas que parpadean no tienen apoyo y caerán.": "Blinking pieces have no support and will fall.",
		"No te quedan piezas de {0}": "You have no {0} left",
		"¡Coloca al menos un arma!": "Place at least one weapon!",
		// cards
		"Resistencia": "Strength", "Peso": "Weight", "Rebote": "Bounce", "Munición": "Ammo", "Daño": "Damage", "Explosión": "Blast", "Alcance": "Range",
		"PV": "HP", "ligero": "light", "medio": "medium", "pesado": "heavy", "muy pesado": "very heavy", "mucho": "a lot", "casi nada": "hardly any",
		"disparo": "shot", "disparos": "shots", "celdas": "cells", "no explota": "no blast", "largo": "long",
		"misil directo": "direct missile", "misiles directos": "direct missiles",
		"Los {0} primeros impactos no le hacen nada, por fuertes que sean. Después, aguanta": "The first {0} hits do nothing to it, however hard. After that, it takes",
		"Aguanta": "It takes",
		"Arde con el lanzallamas.": "The flamer sets it alight.",
		"El láser pasa a través sin dañarlo.": "The laser goes through without hurting it.",
		"Devuelve balas, misiles y bombas; las explosiones cercanas sí lo dañan.": "Throws back shells, missiles and bombs; blasts nearby do hurt it.",
		"Al romperse explota con un radio de {0} celdas.": "When it breaks it explodes with a radius of {0} cells.",
		"Repara {0} PV cada vez, a {1} celdas a la redonda (al núcleo, la mitad).": "Mends {0} HP each time, within {1} cells (half for the core).",
		"Las explosiones solo le hacen el {0}% del daño.": "Blasts only do {0}% of their damage to it.",
		"Si cae sobre otra pieza, la aplasta.": "If it falls on another piece, it crushes it.",
		"Ocupa {0} celdas: necesita apoyo debajo.": "It takes up {0} cells: it needs support underneath.",
		"No hace falta fuerza: solo apuntar. Se detiene en el primer bloque que no sea de cristal, y no pasa por encima de nada.": "No power needed: just aim. It stops at the first block that is not glass, and cannot go over anything.",
		"Atraviesa cada bloque haciéndole daño y sigue. Después del tercero es una bala normal.": "It goes through each block, hurting it, and carries on. After the third it is an ordinary shell.",
		"Rebota en lo que toque; al tercer golpe estalla y lanza cuatro bombas alrededor.": "It bounces off whatever it touches; on the third hit it bursts and throws four bombs around.",
		"Prende la madera, las vigas y las banderas: arden unos 5 segundos y contagian a las de al lado. A lo demás le hace poco.": "Sets wood, beams and flags alight: they burn for about 5 seconds and spread the fire to their neighbours. It does little to the rest.",
		"El daño es máximo en el centro y baja con la distancia. Un muro delante lo deja en el 30%.": "Damage is highest at the centre and falls off with distance. A wall in front cuts it to 30%.",
		"Las tres bombas caen separadas: ideal contra techos.": "The three bombs land apart: ideal against roofs.",
		"Daña por el golpe: cuanto más rápida llega la bala, más daño. Puede atravesar varios bloques flojos.": "It hurts by impact: the faster the shell arrives, the more damage. It can go through several weak blocks.",
		"Si la destruyen, explota. <b>Tus disparos chocan con tus propias piezas</b>: deja libre la salida del cañón.": "It explodes when destroyed. <b>Your shots hit your own pieces</b>: keep the muzzle clear.",
		// battle
		"¡Preparados!": "Get ready!", "¡Tu turno!": "Your turn!", "Tu turno": "Your turn", "Turno enemigo": "Enemy turn", "¡Fuego!": "Fire!",
		"Elige un arma: arrastra hacia atrás desde ella y suelta para disparar. Un disparo por turno.": "Pick a weapon: drag back from it and let go to fire. One shot per turn.",
		"Arrastra hacia atrás desde un arma y suelta. Después, toca el arma para repetir el disparo: las ráfagas la calientan y, si llega al rojo, toca esperar.": "Drag back from a weapon and let go. Then tap the weapon to repeat the shot: bursts heat it up and, if it goes red, you have to wait.",
		"¡No te queda munición!": "You are out of ammo!", "¡El enemigo no tiene munición!": "The enemy is out of ammo!",
		"¡Sobrecalentada!": "Overheated!", "agotado": "spent", "¡BUUUM!": "BOOOM!", "¡BUM!": "BOOM!",
		"¡Ay!": "Ow!", "¡Uf!": "Oof!", "¡Mamá!": "Mummy!", "¡Eh!": "Hey!", "¡Cuidado!": "Watch out!", "¡Auch!": "Ouch!",
		"¡Ja, ja!": "Ha, ha!", "¡Fallaste!": "Missed!", "¡Casi!": "Nearly!", "¡Ni de lejos!": "Not even close!",
		"¡Nooo!": "Nooo!", "¡Compañero!": "My friend!", "¡Socorro!": "Help!",
		// result
		"¡Victoria!": "Victory!", "¡Empate!": "It's a tie!", "Derrota": "Defeat",
		"Reconstruir": "Rebuild", "Siguiente ▶": "Next ▶",
		"Núcleo enemigo destruido": "Enemy core destroyed",
		"Tu núcleo conserva el {0}% (hace falta el 50%)": "Your core keeps {0}% (50% needed)",
		"Base bonita: {0} (hacen falta 2 flores)": "Pretty base: {0} (2 flowers needed)", "ninguna flor": "no flowers",
		"Nadie tiene munición ya. Reconstruye y vuelve a intentarlo.": "Nobody has any ammo left. Rebuild and try again.",
		"Han destruido tu núcleo.": "Your core has been destroyed.",
		"Prueba con más muros, o un techo sobre el núcleo.": "Try more walls, or a roof over the core."
	};
	function get() {
		var l = localStorage.getItem("base.lang");
		if (l === "es" || l === "en") return l;
		return /^es\b/i.test(navigator.language || "") ? "es" : "en";
	}
	var api = { EN: EN, get: get, set: function (l) { localStorage.setItem("base.lang", l); } };
	return api;
})();

function T(text) {
	var s = Lang.get() === "en" && Lang.EN.hasOwnProperty(text) ? Lang.EN[text] : text, a = arguments;
	return s.replace(/\{(\d)\}/g, function (m, i) { return a[+i + 1]; });
}
