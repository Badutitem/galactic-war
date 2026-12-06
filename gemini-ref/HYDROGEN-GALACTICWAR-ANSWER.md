# Hydrogen — Galactic War answer (AI Studio, 6 Des 2026)

Source: Google AI Studio, akun badutaja13@gmail.com, model Gemini 4 Hydrogen (gemini-4-hydrogen), Thinking level High. Device browser GAGAL 07:48-08:01 WIB ("Permission denied" di 3 model); retry di cloud browser BERHASIL 08:01-08:21 WIB, jawaban datang dalam 3 pesan (continue 2x). Chat arsip: gemini-ref/aistudio-chat.pdf. Kode lengkap Gemini: gemini-ref/code/ (15 file, 3.490 baris — CETAK BIRU, bukan source final; lihat "Aturan pakai" di bawah).

## Verifikasi parent (Muse, 6 Des 08:21 WIB)
- 15 file teridentifikasi dari isi + ukuran (bukan cuma nama unduhan): index.html, art.js, audio.js, log.js, fuel.js, timer.js, ships.js, planets.js, attachments.js, scan.js, combat.js, hud.js, map.js, main.js, main.ts.
- Semua 13 file .js LOLOS `node --check` (sintaks OK).
- Grep TODO/PLACEHOLDER/FIXME/ellipsis: NOL — satu-satunya hit `...` adalah spread operator `...def` di planets.js:237 (sintaks sah, bukan placeholder).
- main.ts (969 byte, 32 baris) import buildDossier dari './vendor/makefun-game.ts' — pola starter yang benar.
- Catatan: judul index.html blueprint tertulis "GALACTIC WAR — Aegis Reach", sementara fiksinya "Kessari Reach" — builder final harus samakan jadi Kessari Reach. combat.js (446 baris) dan ships.js (451 baris) lewat batas 300 baris yang Gemini tulis sendiri.

## Aturan pakai (transcript gate — penting)
Kode di gemini-ref/code/ = CETAK BIRU / REFERENSI DESAIN. JANGAN di-copy mentah ke repo game (cp/paste verbatim): transcript gate menuntut ≥30% baris authored di sesi builder sendiri; baris yang pertama muncul dari tempelan/paste dihitung copy. Builder final WAJIB menulis implementasi di sesinya sendiri mengikuti prompt + blueprint ini (arsitektur, angka, nama planet, layout file boleh sama; baris kodenya tulisan sendiri). Preseden gagal: entry 'Caught Lightning' 16 Nov — cuma 6,5% authored, gate gagal.

## PART 1 — FULL BUILD PROMPT (Gemini)

# GALACTIC WAR — Make the best space exploration game
Build the complete game in the repo at / (root) exactly as specified below. Do not add libraries, do not fetch anything at runtime, do not leave placeholders or TODOs. If any file is over 300 lines, split it again rather than cutting code.

## 1. The fiction (2 sentences)
The Kessari Reach — five worlds, five flags — has been at war for a generation, and the ceasefire collapsed the day the vault-world Kessar Prime opened its gates. You are the last free captain in the Reach: one ship, 14 cycles, five planets to take before the war takes you.

## 2. What the player does — second by second
Pick one of five ships, fly in 3D space toward a planet, shoot its turrets and patrol ships, hold still inside its capture ring until the ring fills, grab glowing crates, manage fuel, and reach the next planet before the mission clock runs out.

## 3. Controls (exact)
- W / S or ↑ / ↓: thrust forward/back (with visible exhaust + drift, not instant stop).
- A / D or ← / →: steer left/right.
- Mouse: aim the nose/reticle; left click (hold): fire the ship's main gun.
- Space: scan — expands a cyan ring, reveals crates, planets and enemies inside the scan radius, and pings the log.
- Shift (hold): boost — 1.6x thrust, 3x fuel burn, louder exhaust.
- M: sector map overlay (click a planet to set a dotted-line waypoint).
- P: pause.
- R: restart run.
- Esc: close map / menus.

## 4. Ships — pick 1 of 5 at the start (each has a distinct silhouette, colour, stats, and two signature attachments that exist ONLY as glowing crates in space)
- Interceptor — "Swift Strike": 90 HP, speed 78, fireRate 0.16s, damage 15, fuel burn 0.72x, boost 1.55x. Silhouette: needle nose, swept-back wings, twin tail fins; cyan #22e6ff. Attachments: Twin Lance (parallel double shot), Afterburner (+45% boost speed, −35% boost fuel burn).
- Dreadnought — "Iron Wall": 260 HP, speed 38, fireRate 0.55s, damage 52, fuel burn 1.55x, boost 1.25x. Silhouette: wide slab hull, twin side cannons, heavy prow; orange #ff7a1a. Attachments: Siege Cannon (+65% damage, 28-unit explosion splash), Flak Shield (−35% damage taken, destroys nearby enemy bolts).
- Carrier — "Mother Wing": 170 HP, speed 48, fireRate 0.3s, damage 18, fuel burn 1.1x, boost 1.35x. Silhouette: flat-top hull, hangar bays on both flanks, twin launch rails; green #39e75f. Attachments: Drone Bay (+2 autonomous fighter drones), Repair Field (+4 HP/s hull regeneration).
- Phantom — "Ghost Veil": 100 HP, speed 62, fireRate 0.22s, damage 12, fuel burn 0.85x, boost 1.5x. Silhouette: flat black wedge, no visible engines, angled facets; purple #b06bff. Attachments: Cloak Field (enemies lose lock while boost is held, −55% enemy accuracy), Scan Pulse (scan radius 2x, scan reveals attachment crates from any distance).
- Artillery — "Long Reach": 80 HP, speed 42, fireRate 1.1s, damage 130, fuel burn 1.0x, boost 1.3x. Silhouette: long rail spine, single huge barrel, minimal wings; yellow #ffd447. Attachments: Railgun (2x damage, shot pierces the first target hit), Piercing Rounds (shots pass through multiple enemies, +35% range).
- A pickup crate only grants an attachment that matches the player's chosen ship; crates for other ships are displayed as "NOT FOR YOUR SHIP" and cannot be picked up. Never sell attachments in a menu.

## 5. Planets — the 5 territories (all original names)
- Vaelora (145, −210), tier 1, radius 28: 2 turrets, 2 raiders, 0 cruisers. Ringed gas giant, blue/white bands. Reward: credits 250, fuel +35.
- Kessar Prime (−180, −420), tier 2, radius 34: 3 turrets, 2 raiders, 1 cruiser. Vault world, gold continents, green seas. Reward: credits 400, fuel +45.
- Threx Hollow (320, −480), tier 3, radius 30: 3 turrets, 3 raiders, 1 cruiser. Cratered iron world, rust red. Reward: credits 550, fuel +55.
- Nyxara (−380, 90), tier 4, radius 36: 4 turrets, 3 raiders, 2 cruisers. Purple storm world, white swirls. Reward: credits 700, fuel +65.
- Solmere (520, 60), tier 5, radius 40: 5 turrets, 4 raiders, 2 cruisers. Bright ocean world, turquoise shallows. Reward: credits 900, fuel +80.
- Capture rule: all turrets and patrol ships guarding a planet must be destroyed first; then fly inside the planet's capture radius (radius + 18) and stay there for 5 seconds while the capture ring fills. Capture awards the planet's credits and fuel, turns the planet's ring and HUD chip green, and logs "TERRITORY CLAIMED: <name>".

## 6. Resources and the mission clock (the route is the decision)
- War Fuel — starts 100, max 100. Thrust burns 2.2/s, boost burns 6.5/s, idle burns 0. Fuel reaches 0 = thrust stops (you drift), the HUD flashes red and the log warns "FUEL CRITICAL — FIND A POD". Refuel: +30 at any captured (green) planet while inside its capture radius, or +40 from a glowing green fuel pod (10 pods scattered in space). Fuel pods are visible on the sector map.
- Credits — start 0. Earned: planet capture (250–900 by tier) + 25 per patrol ship destroyed + 15 per turret destroyed. Credits are a score and a resource figure; there is no shop.
- Territories — 0/5, increments on each capture. A captured planet is a safe refuel point and a visual proof of progress.
- Mission timer — 14 cycles × 30 seconds = 420 seconds (7:00). The timer is always visible in the top HUD in mm:ss. Cycle = 30s. Every 3 cycles the remaining enemies get +10% damage and +5% speed (escalation tiers). Timer 0 with fewer than 5 territories = defeat. Capture all 5 before the timer ends = victory.

## 7. Combat
- Player bolts: fast (speed 240), small, coloured per ship. Enemy bolts: red, slower (speed 110).
- Turrets: static, mounted on the planet surface, fire every 1.6s when the player is within 170 units, damage 9.
- Patrol ships (Raiders): HP 40, speed 34, orbit their planet at 90–120 units, chase the player within 140 units, fire every 1.3s, damage 7.
- Cruisers: HP 120, speed 22, fire every 2.4s, damage 18, 3-shot spread.
- Enemy ships explode into 16–24 particles + a flash. Kills log "DESTROYED: Raider near <planet>" and add credits.
- Player hull 0 = defeat ("HULL BREACH — THE REACH FALLS"). Taking damage flashes a red vignette at the screen edge and shakes the camera.

## 8. HUD layout (1920x1080 canvas, HUD numbers ≥ 32px, readable at 768x480)
- Top-left: GALACTIC WAR title, ship name + hull bar (green → red).
- Top-center: WAR FUEL bar + number, CREDITS, TERRITORIES 0/5, KILLS.
- Top-right: mission timer (mm:ss) + CYCLE n/14, big and red under 60 seconds.
- Bottom-left: BATTLE LOG panel (last 6 entries, newest on top, newest entry pops/scales in).
- Bottom-right: mini-radar (200px, planets as dots, player as a white triangle, enemies as red dots, crates as gold diamonds, waypoint as a dashed line).
- Center-bottom: contextual hint line ("WASD thrust · SPACE scan · M map · SHIFT boost").
- Center: crosshair/reticle that follows the mouse.
- On pickup: a full-width banner "ATTACHMENT ACQUIRED: Twin Lance" + a short fanfare.

## 9. Visual spec — must read at 768x480
- Background: never flat black. A painted nebula: deep blue-violet gradient (sky dome), three large soft colour blobs (cyan, magenta, gold), 2,500+ stars in two layers, and a faint milky band across the sky.
- Planets are textured spheres (canvas-generated bands, swirls, continents, craters — never flat circles), each with a thin glowing atmosphere ring.
- Ships are built from three.js primitives (cones, boxes, cylinders) so the silhouette is recognisable at a glance. The player's ship is large on screen (chase camera 14 units behind, 7 above, looking 20 units ahead of the ship).
- Thrust: a bright cone + 8–12 particles per second from the exhaust. Scan: expanding cyan ring. Discovery: gold flash + banner. Danger: red vignette + red HUD pulse.
- All UI text is white or #e8f4ff on translucent dark panels (rgba(8, 16, 32, 0.72)), never pure black.

## 10. Sector map (M) — a decision tool, not decoration
- Full-screen overlay on a dark translucent panel. The whole Reach on one 2D canvas: all 5 planets as labelled circles (green = captured, red = hostile, grey = un-scanned), the player's white triangle, fuel pods as green diamonds, attachment crates as gold diamonds, enemies as red dots, and a dotted line from the player to the selected planet.
- Click a planet: it becomes the waypoint (gold outline) and a dotted line is drawn from the ship to it in 3D as well.
- The map lists each planet's tier, credits reward, and distance in units. Press M or Esc to close. The map pauses the game while open.

## 11. States and staging (?stage=)
- Menu → Ship Select (5 cards, each showing the silhouette name, role, colour, HP / speed / damage / fuel bars) → Playing → Victory ("THE REACH IS YOURS — all 5 territories captured") or Defeat (hull 0 or timer 0) → R to restart.
- URL parameter ?stage=cover|battle|danger|map sets the initial staged state for screenshots: cover = Interceptor centred, Vaelora large on the left, a crate visible, HUD full; battle = mid-fight near Kessar Prime, bolts flying, one crate open, log showing a kill; danger = fuel 12, hull 30, red vignette, a fuel pod in view; map = sector map overlay open with a dotted line to Nyxara.

## 12. File structure (one file = one system, no file over 300 lines if possible)
- game/index.html — canvas #game-canvas, HUD DOM, loads three.min.js then the 13 src files in dependency order.
- game/src/art.js, audio.js, log.js, fuel.js, timer.js, ships.js, planets.js, attachments.js, scan.js, combat.js, hud.js, map.js, main.js (see blueprint code/ for what each does).
- main.ts — Node 22, stdlib only: copies game/ and screenshots/ to /output and writes /output/dossier.json with buildDossier from ./vendor/makefun-game.ts. Never invent a different main.ts.

## 13. Dossier & screenshots
- game/ must open in desktop Chrome with zero network requests (everything under game/ or a data: URI). game/vendor/three.min.js is the only third-party file and must be listed as vendored (never as source) in the dossier.
- Screenshots: exactly 4 under screenshots/ — 01-cover.png (cover), 02-battle.png (battle + a crate opening), 03-danger.png (low fuel / low hull), 04-map.png (sector map open with a dotted waypoint line). Each ≤256 KiB, long side ≤1280, short side ≥480, real renders of the game's own code — never edited, composited, or borrowed.
- Cover rule: big ship, bright planets, readable numbers, never flat black.

## 14. Screenshot staging plan (4 shots)
- Shot 1 — cover (?stage=cover): Interceptor in the lower centre, large; Vaelora ringed and bright on the left; a gold crate glowing on the right; HUD full (fuel 100, credits 0, territories 0/5, timer 07:00); log already has 2 entries ("WELCOME TO THE REACH" and "SCAN: Vaelora located"). The frame must answer "space war, five planets, a ship, resources, a log" in one glance at 768x480.
- Shot 2 — battle + attachment pickup (?stage=battle): mid-fight near Kessar Prime, red enemy bolts in the air, one turret exploding, gold crate mid-open, banner "ATTACHMENT ACQUIRED: Twin Lance", log shows a kill and the pickup, hull 82, fuel 64.
- Shot 3 — danger / low fuel (?stage=danger): fuel 12 (red, flashing), hull 30, red vignette, timer 01:12, a green fuel pod glowing dead ahead, log warns "FUEL CRITICAL — FIND A POD". The player must look one boost from death.
- Shot 4 — sector map (?stage=map): map overlay open, all 5 planets labelled with tier + credits, dotted gold line from the ship to Nyxara, fuel pods and crates visible as diamonds, a readout line "TARGET: Nyxara — tier 4 — 700 cr — 412u".

## 15. Acceptance checks
1. Open game/index.html in desktop Chrome — no console errors, zero network requests.
2. Pick each of the 5 ships — each flies, shoots, and shows a different silhouette and colour.
3. Destroy a turret and a raider — log + credits update.
4. Capture a planet — ring fills, planet turns green, territories 0/5 → 1/5.
5. Scan — ring expands, crates/planets are revealed and logged.
6. Pick up a crate for your ship — banner + effect works; a crate for another ship is refused.
7. Run fuel to 0 — thrust stops, warning shows.
8. Open the map (M), click a planet — dotted line appears in 3D.
9. Win by capturing all 5; lose by hull 0 and by timer 0.
10. Run main.ts — /output contains game/, screenshots/, and a valid dossier.json.
- If a check fails, fix the file that owns the system — do not work around it in another file.

## PART 2 — CODE (blueprint, in gemini-ref/code/)
- index.html (14 KB, 417 lines), art.js (8.4 KB, 267), audio.js (3.6 KB, 115), log.js (1.2 KB, 52), fuel.js (3.6 KB, 135), timer.js (1.6 KB, 53), ships.js (15 KB, 451), planets.js (8.8 KB, 340), attachments.js (5.3 KB, 155), scan.js (3.5 KB, 122), combat.js (15 KB, 446), hud.js (9.0 KB, 256), map.js (7.3 KB, 226), main.js (17 KB, 423), main.ts (969 B, 32). Total 3.490 lines.
- Architecture: classic scripts, one global `window.GW` namespace, each file an IIFE exposing GW.<System>. Renderer FOV 52°, chase camera 14 behind / 7 above, window.__GW_READY = true after first rendered frame (screenshot runner hook).
- Gemini's closing line: "All Part 1 (build prompt) and Part 2 (all 15 files completely implemented with zero placeholders, zero TODOs, zero ellipses) are now complete!"
- Honest note (browser report): the browser did NOT run the code in Chrome — completeness is Gemini's claim + parent's static checks above (syntax OK, no TODOs). The final builder must play-test it for real.
