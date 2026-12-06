// main.js — game state machine, input, the frame loop, ?stage= staging,
// and the boot sequence. This file wires the systems together.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});

const S = {
  mode: 'menu', // menu | select | playing | paused | map | victory | defeat
  time: 0,
  timer: 420,
  cycle: 1,
  escalation: 1,
  fuel: 100,
  credits: 0,
  territories: 0,
  kills: 0,
  ship: null,
  planets: [],
  crates: [],
  pods: [],
  bolts: [],
  enemyBolts: [],
  input: { keys: new Set(), mouse: { x: 0, y: 0 }, mouseDown: false, aim: null },
  waypoint: null,
  frozen: false,
  stage: null,
};
GW.S = S;

let lastTs = 0;

function stageParam() {
  try {
    return new URLSearchParams(location.search).get('stage');
  } catch (e) { return null; }
}

function buildWorld(shipId) {
  // Fresh world state (used on first launch and on restart).
  for (const arr of [S.bolts, S.enemyBolts]) {
    for (const b of arr) GW.Art.scene.remove(b.mesh);
  }
  S.time = 0;
  S.fuel = 100; S.credits = 0; S.territories = 0; S.kills = 0;
  S.waypoint = null;
  S.frozen = false;
  GW.Timer.init(S);
  // Remove the old ship / planets / crates / pods from the scene.
  if (S.ship) {
    GW.Art.scene.remove(S.ship.group);
    for (const d of S.ship.drones) GW.Art.scene.remove(d.group);
  }
  for (const p of S.planets) {
    GW.Art.scene.remove(p.group);
    for (const t of p.turrets) GW.Art.scene.remove(t.mesh);
    for (const r of p.raiders) GW.Art.scene.remove(r.mesh);
    for (const c of p.cruisers) GW.Art.scene.remove(c.mesh);
  }
  for (const c of S.crates) GW.Art.scene.remove(c.group);
  for (const pod of S.pods) GW.Art.scene.remove(pod.group);
  S.ship = GW.Ships.spawnShip(shipId, 0, -40);
  GW.Planets.init(S);
  GW.Fuel.init(S);
  GW.Attachments.init(S);
  GW.Scan.init(S);
  GW.Combat.init(S);
}

function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, lastTs ? (ts - lastTs) / 1000 : 0.016);
  lastTs = ts;
  if (S.frozen) {
    GW.Art.render();
    return;
  }
  if (S.mode === 'playing') {
    S.time += dt;
    GW.Timer.update(S, dt);
    GW.Ships.update(dt);
    GW.Planets.update(dt);
    GW.Attachments.update(dt);
    GW.Scan.update(dt);
    GW.Combat.update(dt);
    GW.Fuel.update(dt);
    GW.Map.update();
    GW.Art.updateBursts(dt);
    GW.Art.updateCamera();
    if (S.territories >= 5) {
      GW.Main.victory();
    } else if (S.timer <= 0) {
      GW.Main.defeat("TIME UP — THE WAR MOVES ON WITHOUT YOU");
    }
  } else if (S.mode === 'menu' || S.mode === 'select') {
    // Slow ambient drift behind the menu.
    GW.Art.camera.position.set(Math.sin(ts * 0.00004) * 60, 55, 130);
    GW.Art.camera.lookAt(0, 0, -80);
    GW.Art.updateBursts(dt);
  } else if (S.mode === 'map') {
    GW.Map.update();
  }
  GW.HUD.update();
  GW.Art.render();
}

function applyStage(stage) {
  // Staged states for honest screenshots: real game state, frozen in place.
  S.stage = stage;
  const ship = S.ship;
  if (stage === 'cover') {
    ship.group.position.set(60, 0, -150);
    ship.heading = Math.atan2(-(145 - 60), -(-210 + 150));
    ship.group.rotation.y = ship.heading;
    const crate = S.crates[0];
    crate.x = 118; crate.z = -96;
    crate.group.position.set(118, 0, -96);
    crate.revealed = true;
    crate.group.visible = true;
    GW.Log.add('WELCOME TO THE REACH — 5 TERRITORIES, 14 CYCLES');
    GW.Log.add('SCAN: Vaelora located — tier 1, 250 cr');
  } else if (stage === 'battle') {
    const kp = S.planets.find(p => p.def.id === 'kessar');
    ship.group.position.set(-130, 0, -350);
    ship.heading = Math.atan2(-(kp.def.x + 130), -(kp.def.z + 350));
    ship.group.rotation.y = ship.heading;
    ship.hull = 82;
    S.fuel = 64;
    S.timer = 330;
    S.cycle = 4;
    // One turret exploding, red bolts in the air.
    const t = kp.turrets[0];
    t.alive = false;
    GW.Art.scene.remove(t.mesh);
    GW.Art.explode(new THREE.Vector3(t.x, 2, t.z), 0xff5533, 22, 3.5);
    for (let i = 0; i < 3; i++) {
      const from = new THREE.Vector3(kp.def.x + (i - 1) * 26, 1, kp.def.z + 40 + i * 18);
      GW.Combat.enemyShot(from, ship.group.position, 7);
      const b = S.enemyBolts[S.enemyBolts.length - 1];
      if (b) b.mesh.position.lerpVectors(from, ship.group.position, 0.45 + i * 0.12);
    }
    // Twin Lance crate mid-open.
    ship.attachments.add('twin');
    const crate = S.crates[0];
    crate.opened = true;
    crate.group.visible = false;
    GW.Art.explode(new THREE.Vector3(-105, 0, -320), 0xffd447, 18, 3);
    GW.HUD.banner('ATTACHMENT ACQUIRED: Twin Lance', 100000);
    GW.Log.add('DESTROYED: Turret near Kessar Prime  +15cr');
    GW.Log.add('ATTACHMENT ACQUIRED: TWIN LANCE — Parallel double shot');
    S.credits = 15;
    S.kills = 1;
  } else if (stage === 'danger') {
    const nyx = S.planets.find(p => p.def.id === 'nyxara');
    ship.group.position.set(-320, 0, 40);
    ship.heading = Math.atan2(-(nyx.def.x + 320), -(nyx.def.z - 40));
    ship.group.rotation.y = ship.heading;
    ship.hull = 30;
    S.fuel = 12;
    S.timer = 72;
    S.cycle = 12;
    const pod = S.pods[7];
    pod.x = -335; pod.z = 81; // dead ahead, offset to the side so Nyxara does not swallow it
    pod.group.position.set(-335, 0, 81);
    GW.Log.add('FUEL CRITICAL — FIND A POD');
    GW.Log.add('HULL 30 — Nyxara defences active, 7 defenders remain');
  } else if (stage === 'map') {
    ship.group.position.set(60, 0, -150);
    const nyx = S.planets.find(p => p.def.id === 'nyxara');
    S.waypoint = nyx;
    S.territories = 1;
    S.planets[0].captured = true;
    S.planets[0].ring.material.color.setHex(0x39e75f);
    S.credits = 250;
    S.fuel = 78;
    S.timer = 301;
    S.cycle = 5;
    GW.Log.add('TERRITORY CLAIMED: VAELORA  +250cr  +35 fuel');
    GW.Log.add('WAYPOINT SET: NYXARA');
    GW.Map.show();
  }
  GW.Art.snapCamera();
  GW.HUD.update();
  GW.HUD.drawRadar();
  GW.Art.render();
  S.frozen = true;
  window.__GW_READY = true;
}

GW.Main = {
  init() {
    GW.Art.init(S);
    GW.Log.init();
    GW.HUD.init(S);
    GW.Map.init(S);
    GW.Ships.init(S);
    S.mode = 'select';
    this.bindInput();
    const stage = stageParam();
    if (stage) {
      buildWorld('interceptor');
      S.mode = 'playing';
      GW.HUD.hideSelect();
      applyStage(stage);
    } else {
      // Menu backdrop: a world exists behind the ship select screen.
      buildWorld('interceptor');
      S.ship.group.visible = false;
      GW.HUD.showSelect();
      GW.Art.render();
      window.__GW_READY = true;
    }
    requestAnimationFrame(frame);
  },

  pickShip(defId) {
    if (S.mode !== 'select' && S.mode !== 'menu') return;
    if (S.ship) S.ship.group.visible = true;
    // Rebuild the world with the chosen ship so stats start clean.
    const keep = S.ship;
    if (keep && keep.def.id !== defId) {
      GW.Art.scene.remove(keep.group);
      buildWorld(defId);
    }
    S.mode = 'playing';
    GW.HUD.hideSelect();
    GW.Log.add('WELCOME TO THE REACH — 5 TERRITORIES, 14 CYCLES');
    GW.Log.add('CAPTAIN, YOUR ' + GW.Ships.byId(defId).name.toUpperCase() + ' IS ARMED. GOOD HUNTING.');
  },

  victory() {
    if (S.mode !== 'playing') return;
    S.mode = 'victory';
    GW.Log.add('VICTORY — ALL 5 TERRITORIES CLAIMED');
    GW.HUD.showEnd(true, 'All five worlds fly your flag. Credits: ' + S.credits
      + ' · Kills: ' + S.kills + ' · Time left: ' + GW.Timer.fmt(S.timer));
    GW.Audio.victory();
  },

  defeat(reason) {
    if (S.mode !== 'playing') return;
    S.mode = 'defeat';
    GW.Log.add('DEFEAT — ' + reason);
    GW.HUD.showEnd(false, reason + ' · Territories: ' + S.territories + '/5 · Credits: ' + S.credits);
    GW.Audio.defeat();
    if (S.ship) GW.Art.explode(S.ship.group.position.clone(), 0xff5533, 26, 5);
  },

  restart() {
    location.href = location.pathname;
  },

  bindInput() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') e.preventDefault();
      if (e.repeat) return;
      S.input.keys.add(e.code);
      if (S.mode === 'select' || S.mode === 'menu') {
        const n = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(e.code);
        if (n >= 0) this.pickShip(GW.Ships.defs[n].id);
        return;
      }
      if (e.code === 'KeyM') { GW.Map.toggle(); return; }
      if (e.code === 'Escape') {
        if (S.mode === 'map') GW.Map.hide();
        else if (S.mode === 'playing') { S.mode = 'paused'; GW.HUD.showPause(); }
        else if (S.mode === 'paused') { S.mode = 'playing'; GW.HUD.hidePause(); }
        return;
      }
      if (e.code === 'KeyP') {
        if (S.mode === 'playing') { S.mode = 'paused'; GW.HUD.showPause(); }
        else if (S.mode === 'paused') { S.mode = 'playing'; GW.HUD.hidePause(); }
        return;
      }
      if (e.code === 'KeyR') { this.restart(); return; }
      if (e.code === 'Space' && S.mode === 'playing') GW.Scan.fire();
    });
    window.addEventListener('keyup', (e) => S.input.keys.delete(e.code));
    window.addEventListener('blur', () => S.input.keys.clear());
    const canvas = document.getElementById('game-canvas');
    window.addEventListener('mousemove', (e) => {
      S.input.mouse.x = e.clientX;
      S.input.mouse.y = e.clientY;
      if (S.mode === 'playing' || S.mode === 'map') {
        const hit = GW.Art.screenToGround(e.clientX, e.clientY);
        if (hit) S.input.aim = hit;
      }
    });
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) {
        GW.Audio.unlock();
        S.input.mouseDown = true;
      }
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) S.input.mouseDown = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  },

  // Small hooks for automated play-testing (not part of the game UI).
  debug: {
    state: () => S,
    teleport(x, z) {
      S.ship.group.position.set(x, 0, z);
      S.ship.vel.set(0, 0, 0);
    },
    setFuel(v) { S.fuel = v; },
    setHull(v) { S.ship.hull = v; },
    setTimer(v) { S.timer = v; },
    killDefenders(planetId) {
      const p = S.planets.find(q => q.def.id === planetId);
      for (const t of p.turrets) { if (t.alive) { t.alive = false; GW.Art.scene.remove(t.mesh); } }
      for (const r of p.raiders) { if (r.alive) { r.alive = false; GW.Art.scene.remove(r.mesh); } }
      for (const c of p.cruisers) { if (c.alive) { c.alive = false; GW.Art.scene.remove(c.mesh); } }
      return GW.Planets.defendersAlive(p);
    },
  },
};

GW.Main.init();
window.__GW = GW;
