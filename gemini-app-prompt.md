# Galactic War — prompt siap tempel ke Gemini di HP

> Catatan buat builder (bukan bagian prompt): file ini fallback kalau Google AI
> Studio di browser gagal. User tempel blok prompt di bawah ke aplikasi Gemini
> di HP (AI Plus, Hydrogen jalan di sana). Jawaban Gemini = CETAK BIRU.
> Kode final tetap ditulis ulang builder di sesinya sendiri (transcript gate
> make.fun: minimal 30% baris harus authored di sesi builder, jangan tempel
> mentah-mentah). Deadline submit: 7 Des 2026 19:00 WIB.

---

```text
You are building a complete browser game for the make.fun bounty "Make the
best space exploration game" (pot $175, 50 paid places, 1st $35).
Deadline: submit before 7 Dec 2026 19:00 WIB. Output a full build prompt AND
complete, runnable code, file per file. No placeholders, no TODOs, no
truncated files.

## The game: GALACTIC WAR — interplanetary war

A 3D space-combat exploration game. The player picks one of 5 warships, flies
between planets that are war territories to capture and defend, fights enemy
patrol ships, and collects ship attachments floating in space. Attachments are
discoveries: finding one changes how the next minutes play.

### The 5 ships (player picks one at start — distinct silhouette AND color
per ship so a judge can tell them apart in a tiny screenshot)

1. Interceptor — fast, nimble, thin hull, fuel-efficient. Signature
   attachments: Twin Lance (double shot), Afterburner.
2. Dreadnought — slow, heavy cannon, thick hull, fuel-hungry. Signature
   attachments: Siege Cannon, Flak Shield.
3. Carrier — carries combat drones, support role. Signature attachments:
   Drone Bay, Repair Field.
4. Phantom — stealth infiltrator, good for sneaking and scanning, weak
   weapons. Signature attachments: Cloak Field, Scan Pulse.
5. Artillery — long-range fire, huge damage, slow fire rate, fragile.
   Signature attachments: Railgun, Piercing Rounds.

Attachments are NEVER bought in a menu. They float in space as pickups and
are found by exploring and scanning.

### Controls (keyboard + mouse)

- W/A/S/D or arrows: thrust with inertia and drift. Shift: boost.
- Mouse aim, click: fire the ship's main weapon.
- Space (hold near a planet): scan. M: star map; click a planet on the map
  to set a target, dashed route line appears.

### Systems the judge scores

- Fuel + time force real routing decisions. Fuel drains on thrust/boost,
  refuel at friendly planets. A mission timer counts down; planets in the
  Outer Rim only open after the halfway mark, so route order matters.
- Planets are war territories: capture a planet by clearing its defenders
  and holding the scan; captured planets refuel you and pay War Score.
  Invent 5 original planet/sector names.
- Resources always visible as big numbers: Fuel, Hull, Ammo/Energy,
  War Score. Win at 1,250 War Score before the timer ends. Lose if Hull
  hits 0 or the timer hits 0.
- Discovery log (right side): one stamped entry per discovery, capture,
  and attachment found. The log must read like a war report, not a debug
  dump.

### Look (this decides the AI judge — screenshots are judged small)

Bright, busy, high-contrast. No dark empty void: the frame must be full of
nebula color, planets that read as places (terrain, structures, atmosphere),
ships with readable silhouettes, and a HUD that matches the war story.
Original names, art, and sound only — nothing copied from a commercial game.

### Tech (must fit the existing kit)

- 3D with three.js, vendored at game/vendor/three.min.js. Full HD in the
  browser.
- JavaScript (bukan TypeScript — game/ adalah file statis tanpa build step,
  browser tidak menjalankan .ts), source split by responsibility, one file
  per task, clear names, under game/src/ (e.g. ships.js, planets.js,
  combat.js, attachments.js, hud.js, log.js, main.js game entry). Three.js
  must be vendored by the builder as game/vendor/three.min.js (download a
  minified build; it does not ship in the kit). The kit already has main.ts
  (copies game + screenshots to output and writes the dossier with
  buildDossier from vendor/makefun-game.ts), serve.ts, shots.json, and
  vendor/makefun-game.ts — write the game source to fit those, do not
  rewrite main.ts to only print a report and never import the vendor.
- Screenshots staged at 1280x720 (max long side 1280 per kit rules), three
  shots in shots.json: 1-start, 2-play, 3-end. Every screenshot must show
  all four in one frame: the ship on the map, a planet worth visiting,
  resource numbers, and the discovery log.

## Deliver

1. A short build prompt (one paragraph) summarizing this game for a coding
   agent.
2. Then the COMPLETE code, file per file, each with its exact path
   (game/src/..., main.ts only if the existing one must change), in
   order, fully written out. Every system above must actually work:
   thrust/drift, weapons, enemy patrols, planet capture, attachment
   pickups, fuel/timer, win/lose, HUD, log, star map, and the three
   staged screenshots.
```

---

## Kalau jawaban Gemini masuk

1. Kirim jawaban + kode ke chat game eksplorasi (bukan chat utama).
2. Builder pakai sebagai cetak biru, tulis ulang kode final di sesinya
   sendiri, lalu verifikasi: game jalan, 3 screenshot keluar 1280x720,
   4 elemen kelihatan di tiap screenshot.
3. Salvage Squad di `~/workspace/makefun/space-salvage/` tetap cadangan
   siap submit kalau Galactic War tidak keburu.
