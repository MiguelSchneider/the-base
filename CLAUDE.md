# CLAUDE.md

## What this is

"The Base": a turn-based artillery game for desktop browsers. The player builds a base of blocks and weapons around a core on a grid, the program generates a random field and an enemy base, and both sides trade shots until a core is destroyed. Static page, plain JavaScript, Box2dWeb physics, everything drawn with SVG. It is a sibling of the game in `../Juego` (Bouncer), whose style (faces on the blocks, synthesised sounds, no build step) it follows. The interface is in Spanish and English (see `scripts/i18n.js`); code and comments in English.

## Running

No build step, no tests. Serve the folder and open `index.html`:

```
python3 -m http.server 8123 --bind 127.0.0.1
```

`index.html?unlock` opens every level. `window.Base` exposes the state (`Base.G`) and a few functions (`openLevel`, `startBattle`, `step`, `fire`, `weapons`, `coreOf`) so a battle can be played from the console without drawing (call `Base.step()` in a loop).

## Files

- `scripts/data.js`: `BLOCKS`, `WEAPONS`, `CORE_HP`, `LEVELS` (20 levels: inventory of the player, budget of the enemy, middle construction, land, pieces presented; levels 1 to 17 present one new piece each, and no level gives more than 14 kinds of piece because the palette does not fit more), `DIFFS`. The enemy's `err` and `rate` are not written per level: a loop under `LEVELS` spreads them evenly from the first to the last. Balance lives here.
- `scripts/art.js`: `Art`, all SVG markup (pieces, projectiles, scenery, gradients). Moods and cracks are chosen with classes on the root of a piece (`mood-*`, `d0..d2`), styled in `css/style.css`.
- `scripts/art-pro.js`: `Art.pro`, a second set of pictures (industrial: steel frames, masonry, crates, a reactor core, mountains). `Art.style` ("pro" or "toon") makes `Art.piece` and `Art.scenery` use one or the other; it keeps the same classes but has no faces, so everything that looks for `.pup` simply finds nothing. The stage gets the class `pro`.
- `scripts/i18n.js`: `Lang` and `T(text, ...)`. The game is written in Spanish and `T` looks the Spanish text up in `Lang.EN` (a text missing there stays in Spanish), so a new text needs `T("...")` where it is shown and a line in `EN`. Texts in `index.html` carry `data-t` / `data-t-title` and are filled by `applyLang()`. Names and descriptions in `data.js` stay in Spanish and are translated where they are shown. Language: `localStorage["base.lang"]`, else Spanish if the browser is in Spanish and English otherwise; the picker is at the top of Ajustes.
- `scripts/audio.js`: `Sfx`, Web Audio only.
- `scripts/game/`: everything else, in twelve plain scripts that `index.html` loads in this order and that share the global scope (no modules, no closure: a top-level name of one file is visible in all, so it must be unique, and must not be the name of a property of `window` nor the id of an element of the page: older Safari does not let a global shadow an element's id, which is why it is `stageEl`, `svgEl`, `showToast`, `flashScreen`). What a file runs while it loads may only use its own file or an earlier one; functions call each other freely. A new file has to be added to `index.html` and to `sw.js`.
  - `core.js`: constants, settings readers, the state `G`, helpers, the land (`genLand`, `groundAt`).
  - `menu.js`: language, pages of levels, the settings panel.
  - `level.js`: `openLevel`, `genEnemy`, `genMiddle`.
  - `build.js`: the player's layout (`loadLayout`, `saveLayout`), the palette, the cards.
  - `input.js`: building with the pointer, and the pointer events of `#svg`.
  - `world.js`: `startBattle`, the Box2D world, bodies, contacts.
  - `damage.js`: `hurt`, `explode`, `destroy`, the end of a core, shards.
  - `effects.js`: particles and other drawing-only effects.
  - `shots.js`: projectiles, the special weapons, `fire`, repair.
  - `aim.js`: the player's slingshot and its guide (`drawAim`), the enemy's solution (`aiSolve`).
  - `turns.js`: turns, continuous fire, `phaseLogic`, the result.
  - `main.js`: `step`, `render`, `frame`, `fit`, `window.Base`, and the three calls that start the game.

## Installing on a tablet, offline

`manifest.webmanifest`, `icons/` and `sw.js` make the page installable on a home screen (full screen, landscape) and playable offline. `sw.js` lists every file of the game in `FILES`: add new files there. It is network-first, so with a connection the latest files are always used; when the network fails, or does not answer in three seconds, it gives the stored copy. The line under the settings (`offlineState` in `menu.js`) says whether this browser has the copy: on a tablet the browser and the icon on the home screen each keep their own. While the game loads, `#splash` (markup and style inline in `index.html`, so it is painted before anything else arrives) covers the page; `main.js` removes it. Before that, opening from the home screen, iOS shows one of `icons/splash/*.png` (`apple-touch-startup-image`, one per size of iPad and orientation; `tools/splash.sh` makes them from `tools/splash.html` with headless Chrome). iOS takes that picture when the icon is added to the home screen. Service workers only run over https or on localhost, so over plain `http://<lan-ip>` the game works but is not kept offline.

## How it works

- Settings are in the Ajustes panel of the menu and live in `localStorage`: `base.mode` (`live` by default, or `turns`), `base.gfx` (`pro` by default, or `toon`), `base.free` (every level open), `base.sound`, `base.info` (the cards of the pieces, switched with the "i" button of the top bar while building), `base.diff` (`easy`, `normal` by default, `hard`).
- Scene is 1600×900 (SVG viewBox), 40 px per Box2D metre, base ground level at `GROUND` = 18 m. Each base is built on a grid of `ZONE_W`×`ZONE_H` cells starting at x = `ZP` (player) and `ZE` (enemy). A piece is `{kind: block|weapon|core, type, c, r}` (r = 0 on the ground). `#stage` is 16:9 on a wide screen and grows up to 4:3 on a squarer one (`fit`): the scene keeps its coordinates and the viewBox grows upwards by `VIEW.top` (more sky), so anything that turns screen pixels into scene units, or back, goes through `VIEW`. Its font-size is 1% of its width, so the HTML over the SVG is sized in em.
- The ground (`genLand`, `G.land`, per `LEVELS[n].land`) is `flat`, `island` (each base on its own plateau, raised 1..dh cells, and between them a ravine with a rock where the middle construction stands on a grid of 8 cells) or `ravine` (one wide ravine, no construction). `groundAt(x)` gives the ground under x (`PIT` in a ravine), `baseY(zx)` the ground of a grid. Box2D gets one box per plateau; what falls into the ravine is lost. `Art.scenery` draws the land from `G.land` (`Art.ravine` is the waterfall, shared by both styles).
- `openLevel(n, keep)` seeds `rng`, makes the hill (`G.hill`, `hillAt(x)`), the scenery and the enemy base (`genEnemy`), and enters the build phase (pieces drawn statically, no physics). The player's layout is saved per level in `localStorage["base.layout.N"]`; a level without one takes that of the nearest earlier level (`loadLayout`), minus the pieces its inventory lacks, so the base is carried from level to level; stars in `base.stars.N`. `base.campaign` is the version of the level list: when it changes, `menu.js` deletes stars and layouts, which belonged to other levels.
- `startBattle()` creates the Box2D world and one body per piece. Phases: `settle` (no damage; it lasts three and a half seconds and shows the countdown 3, 2, 1, fire) → `aim` (player drags back from one weapon: a turn is one shot, and each weapon has `ammo` shots for the whole battle, shown on its badge; when nobody has ammo left it is a tie) → `flight` (until no projectile and nothing moves, or a timeout) → `ai` → `flight` … → `over`.
- Continuous fire (`liveMode()`, `localStorage["base.mode"] = "live"`, chosen in the menu) replaces the turn phases with one phase `live` (`beginLive`, `liveLogic`): the player fires any weapon whose `cool` has run out (`RELOAD` steps, a quarter of a second: the owner wants to fire in bursts without waiting for the previous shot), the enemy fires every `LEVELS[n].ai.rate` seconds, ammo is multiplied by `AMMO_LIVE`.
- Damage: knocks in `PostSolve` (impulse above `HIT_MIN`, only if the bodies were moving relative to each other before the step, so resting loads in a stack do not hurt) and explosions (`explode`: falls off with distance, ×0.3 if a ray from the blast to the body hits something else first, which is what makes walls a shelter). Bodies are never destroyed inside callbacks: `hurt` queues them in `G.dead`. Box2D does not wake bodies when their support is removed, hence `wakeAll()`.
- While aiming, `drawAim` draws the whole flight (the owner asked for full guides: long shots were too hard to judge): it repeats Box2D's integration, ray-casts each stretch against the world and puts a target where the shot will land.
- Difficulty (`DIFFS` in `data.js`, read with `diff()`) multiplies the enemy's seconds between shots and its aiming error, what a shot heats the player's weapon, and cuts the aiming guide: `guide` is the number of steps of the flight that `drawAim` shows (0: all of it, with the target).
- Overheating, continuous fire and player only: a shot adds `HEAT_SHOT` to the weapon's `heat`, `HEAT_COOL` goes every step; at 1 the weapon is `hot` and cannot fire until it is under `HEAT_OK`. The bar over the weapon (`.heatBar`) shows it. A tap on a weapon with no pull repeats its last shot (`d.last`, in `aimUp`): aiming every shot is too slow to heat anything, so this is what makes a burst possible.
- Special weapons, each marked by a field in `WEAPONS`: `laser` (no projectile: `fireLaser` ray-casts with `rayHits`/`laserEnd`, goes through blocks marked `clear` and hurts the first other thing; the enemy only fires it with a free straight line), `pierce` (the drill: `PreSolve` disables the contact with up to n pieces and `updateProjs` hurts them), `burst` (the bouncer: counts bounces in `PostSolve`, then a small blast and bomblets), `fire` (`ignite` sets alight the blocks marked `burn`; `burnTick` hurts them and spreads the fire).
- Special blocks, each marked by a field in `BLOCKS`: `charges` (the shield: `hurt` cancels that many impacts of 4 or more), `spring` (`PostSolve` returns before a shot goes off or hurts), `boom` (`destroy` makes it explode), `repair` (`repairTick`). `genEnemy` swaps ordinary blocks of the finished base for the special ones in its budget.
- The menu shows the levels in pages of `PER_PAGE` (`#levels` clips `#track`, one `.page` per page, moved with a transform in %): arrows, dots, the arrow keys, or a swipe over the cards (`swipe`; the click that ends a swipe is ignored). It opens on the page of the level just played, or of the first one not yet won.
- `frame` runs the physics in fixed steps of `DT` and counts a frame that lasts about one step (or half of one, at 120 Hz) as exactly that; `render` draws each shot between its last two steps (`d.px/py`, `mix`), so it moves evenly whatever the rhythm of the frames. Only the mega cannon shakes the screen when it fires.
- When a core dies, `coreLost` ends the battle and `coreFx` draws its end: a column of light, shock waves, a glow, and a chain of real blasts over the ruins on timers kept in `G.fxTimers` (cleared by `clearWorld`). The result comes up 4.6 s later.
- A piece wholly off the sides of the screen is destroyed (`step`), so a weapon knocked out of view cannot keep firing.
- Input is pointer events on `#svg`, one pointer at a time. With a finger (`touch`, set from the last `pointerType`): no hover: the card of a piece comes up in the middle of the screen (clear of the zone) when it is picked in the palette and goes when the finger touches the zone; a tap on a piece removes it, and aiming is relative to where the finger went down (`G.aim.ox/oy`, `TOUCH_PULL`), so the finger need not cover the weapon. Tested with synthetic touch events at iPad size, not on a real iPad.
- A shot collides with everything, its own base included; it only ignores the weapon that fired it for `grace` steps (`PreSolve`). So a weapon needs a free line of fire.
- Between the bases stands a neutral construction (`genMiddle`, team `n`, grid at `ZM`): a mound or pyramid of earth, or towers, a wall or a castle of masonry, per `LEVELS[n].mid`. It is made of ordinary blocks and both sides can knock it down. Its grid starts at `G.land.mx`, not always `ZM`.
- `genEnemy` keeps two blocks per weapon to raise a parapet in front of each one.
- The enemy aims with a ballistic solution over a range of angles (`aiSolve`, `clearPath` rejects paths through the middle construction or its own base; if no weapon has a free path it shoots at the construction, and as a last resort through anything) plus an error that shrinks every turn.
- CSS transforms override the `transform` attribute, so animated SVG elements (`.sq`, `.ew`, `.orb`…) never carry the attribute; the game moves their parent.

Balance was only checked with simulated battles (a bot firing at the enemy core); it has not been tuned by hand play.

## Android app

`android/` is a Gradle project (Java, no libraries) that packs the game for Google Play: one activity, `MainActivity`, with a full-screen WebView in landscape. At every build the task `copyWeb` copies `index.html`, `sw.js`, `css/`, `scripts/` and the icons into the assets, and the WebView is given them under the made-up address `https://appassets.androidplatform.net/` (`serve`), for the page and for its service worker; so there is nothing to keep in step by hand, and the app asks for no permission. Back leaves a level for the menu and the menu for the launcher (`BACK` clicks `#btnMenu`). Application id `io.github.miguelschneider.thebase`; raise `versionCode` in `app/build.gradle` for every upload.

Build (needs `openjdk@17` and the Android SDK from Homebrew's `android-commandlinetools`; `android/local.properties` says where the SDK is):

```
cd android && JAVA_HOME=/opt/homebrew/opt/openjdk@17 ./gradlew bundleRelease   # app/build/outputs/bundle/release/app-release.aab
```

The bundle is signed with the upload key `android/upload.jks`, whose passwords are in `android/keystore.properties`; neither is in the repository, so keep a copy of both. In the emulator use `-gpu host`: with software drawing the WebView paints parts of the page twice.

In the WebView the scenery stands still (`STILL` and `stillScenery` in `core.js`, by the `; wv)` of the user agent): with clouds, windmills or stars animated by CSS, each one a layer for the browser, the WebView of the emulator stopped painting what changes every frame above them, so the aiming guide and the top bar vanished while aiming. Seen only in the emulator (Android 16, WebView 133); not checked on a real device. To look inside the app from the Mac: `adb forward tcp:9333 localabstract:webview_devtools_remote_<pid>` and the debug build answers the Chrome DevTools protocol there.
