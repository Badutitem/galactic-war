// ships.js — the five ship variants: distinct silhouettes, colours, stats, movement.
// The player picks one at the start; its attachments exist only as crates in space.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;

export const SHIP_DEFS = [
  {
    id: 'interceptor', name: 'Interceptor', callsign: 'Swift Strike',
    role: 'Fast strike fighter', color: 0x22e6ff, css: '#22e6ff',
    hp: 90, speed: 78, fireRate: 0.16, damage: 15, fuelBurn: 0.72, boost: 1.55,
    attachments: [
      { id: 'twin', name: 'Twin Lance', desc: 'Parallel double shot' },
      { id: 'afterburner', name: 'Afterburner', desc: '+45% boost, −35% boost fuel' },
    ],
  },
  {
    id: 'dreadnought', name: 'Dreadnought', callsign: 'Iron Wall',
    role: 'Heavy siege battleship', color: 0xff7a1a, css: '#ff7a1a',
    hp: 260, speed: 38, fireRate: 0.55, damage: 52, fuelBurn: 1.55, boost: 1.25,
    attachments: [
      { id: 'siege', name: 'Siege Cannon', desc: '+65% damage, 28u splash' },
      { id: 'flak', name: 'Flak Shield', desc: '−35% damage taken, kills bolts' },
    ],
  },
  {
    id: 'carrier', name: 'Carrier', callsign: 'Mother Wing',
    role: 'Drone support carrier', color: 0x39e75f, css: '#39e75f',
    hp: 170, speed: 48, fireRate: 0.3, damage: 18, fuelBurn: 1.1, boost: 1.35,
    attachments: [
      { id: 'drones', name: 'Drone Bay', desc: '+2 fighter drones' },
      { id: 'repair', name: 'Repair Field', desc: '+4 HP/s regeneration' },
    ],
  },
  {
    id: 'phantom', name: 'Phantom', callsign: 'Ghost Veil',
    role: 'Stealth infiltrator', color: 0xb06bff, css: '#b06bff',
    hp: 100, speed: 62, fireRate: 0.22, damage: 12, fuelBurn: 0.85, boost: 1.5,
    attachments: [
      { id: 'cloak', name: 'Cloak Field', desc: 'Boost hides you — enemies lose lock' },
      { id: 'scanpulse', name: 'Scan Pulse', desc: 'Scan radius 2x, reveals all crates' },
    ],
  },
  {
    id: 'artillery', name: 'Artillery', callsign: 'Long Reach',
    role: 'Long-range railgunner', color: 0xffd447, css: '#ffd447',
    hp: 80, speed: 42, fireRate: 1.1, damage: 130, fuelBurn: 1.0, boost: 1.3,
    attachments: [
      { id: 'railgun', name: 'Railgun', desc: '2x damage, pierces first target' },
      { id: 'piercing', name: 'Piercing Rounds', desc: 'Shots pass through, +35% range' },
    ],
  },
];

function mat(color, extra) {
  return new THREE.MeshStandardMaterial(Object.assign(
    { color, roughness: 0.45, metalness: 0.65 }, extra || {}
  ));
}

function box(w, h, d, color, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  return m;
}

function cone(r, h, color, x, y, z, rx, ry, rz) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), mat(color));
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  return m;
}

function cyl(rt, rb, h, color, x, y, z, rx, ry, rz) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 10), mat(color));
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  if (ry) m.rotation.y = ry;
  if (rz) m.rotation.z = rz;
  return m;
}

function engineGlow(color) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GW.Art.glowTexture('rgba(255,255,255,0.95)', 'rgba(120,200,255,0.25)'),
    color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  spr.scale.set(7, 7, 1);
  return spr;
}

// Each builder returns a THREE.Group whose nose points along -Z... we use +X as
// forward in world space via group.rotation.y; parts are laid out nose = -Z of the
// group so that rotation.y = atan2(-dx, -dz) aims the nose at a direction.
function buildModel(def) {
  const g = new THREE.Group();
  const c = def.color;
  const dark = new THREE.Color(c).multiplyScalar(0.45).getHex();
  if (def.id === 'interceptor') {
    g.add(cone(1.6, 6.5, c, 0, 0, -3.4, -Math.PI / 2)); // needle nose
    g.add(box(2.2, 0.7, 4.5, c, 0, 0, 0.6)); // fuselage
    const wingL = box(5.2, 0.25, 1.9, dark, -2.6, 0, 1.6);
    wingL.rotation.y = 0.5; g.add(wingL);
    const wingR = box(5.2, 0.25, 1.9, dark, 2.6, 0, 1.6);
    wingR.rotation.y = -0.5; g.add(wingR);
    g.add(box(0.3, 1.6, 1.4, c, -0.9, 0.7, 2.6)); // twin tail fins
    g.add(box(0.3, 1.6, 1.4, c, 0.9, 0.7, 2.6));
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8),
      new THREE.MeshStandardMaterial({ color: 0xbfefff, roughness: 0.1, metalness: 0.2 })));
  } else if (def.id === 'dreadnought') {
    g.add(box(7.5, 2.2, 8.5, c, 0, 0, 0)); // wide slab hull
    g.add(box(4.5, 1.4, 4, dark, 0, 1.6, -0.5)); // armoured deck
    g.add(cyl(0.7, 0.7, 6.5, dark, -3.4, 0.4, -3.5, Math.PI / 2)); // side cannons
    g.add(cyl(0.7, 0.7, 6.5, dark, 3.4, 0.4, -3.5, Math.PI / 2));
    g.add(cone(2.2, 4, dark, 0, 0, -5.6, -Math.PI / 2)); // heavy prow
    g.add(box(1.6, 1.2, 2.2, 0xdddddd, 0, 1.9, 1.8)); // bridge
  } else if (def.id === 'carrier') {
    g.add(box(5.5, 1.1, 9.5, c, 0, 0, 0)); // flat-top hull
    g.add(box(2.2, 1.5, 5.5, dark, -3.6, 0.2, 0)); // hangar bays
    g.add(box(2.2, 1.5, 5.5, dark, 3.6, 0.2, 0));
    g.add(box(0.4, 0.4, 7.5, 0xdddddd, -2.6, 0.9, -1)); // launch rails
    g.add(box(0.4, 0.4, 7.5, 0xdddddd, 2.6, 0.9, -1));
    g.add(box(1.8, 1.6, 2.5, dark, 0, 1.2, 3.2)); // tower
    g.add(cone(1.2, 3, c, 0, 0, -5.2, -Math.PI / 2));
  } else if (def.id === 'phantom') {
    // Flat black wedge: a 4-sided cone, squashed, with angled facets.
    const wedge = new THREE.Mesh(new THREE.ConeGeometry(3.4, 9, 4),
      new THREE.MeshStandardMaterial({ color: 0x1a1026, roughness: 0.25, metalness: 0.9 }));
    wedge.rotation.x = -Math.PI / 2;
    wedge.rotation.y = Math.PI / 4;
    wedge.scale.set(1, 1, 0.42);
    g.add(wedge);
    const edge = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.14, 6, 4),
      new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6 }));
    edge.rotation.x = Math.PI / 2;
    edge.rotation.z = Math.PI / 4;
    edge.scale.set(1, 1, 0.5);
    g.add(edge);
    g.add(box(0.5, 0.3, 3.5, c, 0, 0.2, -2));
  } else { // artillery
    g.add(cyl(0.55, 0.55, 13, c, 0, 0, -1.5, Math.PI / 2)); // long rail spine
    g.add(cyl(0.95, 0.95, 5.5, dark, 0, 0, -6.5, Math.PI / 2)); // huge barrel
    g.add(box(3.2, 0.8, 3.2, c, 0, 0, 3.5)); // breech block
    g.add(box(3.6, 0.22, 1.2, dark, 0, 0, 4.6)); // minimal wings
    g.add(new THREE.Mesh(new THREE.SphereGeometry(0.8, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xfff2b0, emissive: 0xffd447, emissiveIntensity: 0.8 })));
  }
  const glow = engineGlow(c);
  glow.position.set(0, 0, def.id === 'artillery' ? 5.6 : 4.6);
  g.add(glow);
  g.userData.glow = glow;
  return g;
}

GW.Ships = {
  defs: SHIP_DEFS,
  byId(id) { return SHIP_DEFS.find(d => d.id === id); },

  init(s) {
    S = s;
  },

  spawnShip(defId, x, z) {
    const def = this.byId(defId);
    const group = buildModel(def);
    group.position.set(x || 0, 0, z || 0);
    GW.Art.scene.add(group);
    const ship = {
      def, group,
      vel: new THREE.Vector3(0, 0, 0),
      heading: 0, // yaw; nose direction = (-sin h, 0, -cos h)
      hull: def.hp,
      maxHull: def.hp,
      fireCd: 0,
      attachments: new Set(),
      drones: [],
      droneCd: 0,
      thrusting: false,
      boosting: false,
      exhaust: null,
    };
    // Exhaust cone behind the ship (bright, additive).
    const ex = new THREE.Mesh(
      new THREE.ConeGeometry(1.1, 5, 8),
      new THREE.MeshBasicMaterial({ color: 0x9fefff, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    ex.rotation.x = Math.PI / 2;
    ex.position.set(0, 0, def.id === 'artillery' ? 6.4 : 5.4);
    ex.visible = false;
    group.add(ex);
    ship.exhaust = ex;
    return ship;
  },

  // Effective stats with attachments applied.
  stats(ship) {
    const d = ship.def;
    const has = (id) => ship.attachments.has(id);
    return {
      damage: d.damage * (has('siege') ? 1.65 : 1) * (has('railgun') ? 2 : 1),
      splash: has('siege') ? 28 : 0,
      pierce: has('railgun') || has('piercing'),
      rangeMul: has('piercing') ? 1.35 : 1,
      shots: has('twin') ? 2 : 1,
      boostMul: d.boost * (has('afterburner') ? 1.45 : 1),
      boostFuelMul: has('afterburner') ? 0.65 : 1,
      damageTakenMul: has('flak') ? 0.65 : 1,
      regen: has('repair') ? 4 : 0,
      cloak: has('cloak'),
      scanMul: has('scanpulse') ? 2 : 1,
    };
  },

  update(dt) {
    const ship = S.ship;
    if (!ship || S.mode !== 'playing') return;
    const st = this.stats(ship);
    const inp = S.input;
    const d = ship.def;

    // Aim: nose tracks the mouse ground point; A/D steer when the mouse is idle.
    if (inp.aim) {
      const dx = inp.aim.x - ship.group.position.x;
      const dz = inp.aim.z - ship.group.position.z;
      if (dx * dx + dz * dz > 4) {
        const want = Math.atan2(-dx, -dz);
        let diff = want - ship.heading;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        ship.heading += diff * Math.min(1, dt * 7);
      }
    }
    if (inp.keys.has('KeyA') || inp.keys.has('ArrowLeft')) ship.heading += dt * 2.4;
    if (inp.keys.has('KeyD') || inp.keys.has('ArrowRight')) ship.heading -= dt * 2.4;

    const fwd = new THREE.Vector3(-Math.sin(ship.heading), 0, -Math.cos(ship.heading));
    const thrusting = (inp.keys.has('KeyW') || inp.keys.has('ArrowUp'));
    const reversing = (inp.keys.has('KeyS') || inp.keys.has('ArrowDown'));
    const boosting = (inp.keys.has('ShiftLeft') || inp.keys.has('ShiftRight')) && S.fuel > 0;
    ship.thrusting = thrusting || reversing;
    ship.boosting = boosting && thrusting;

    if (S.fuel > 0 && thrusting) {
      const accel = boosting ? 62 * st.boostMul : 46;
      ship.vel.addScaledVector(fwd, accel * dt);
      GW.Fuel.burn((boosting ? GW.Fuel.BOOST_BURN * st.boostFuelMul : GW.Fuel.THRUST_BURN) * d.fuelBurn * dt);
    } else if (S.fuel > 0 && reversing) {
      ship.vel.addScaledVector(fwd, -26 * dt);
      GW.Fuel.burn(GW.Fuel.THRUST_BURN * d.fuelBurn * dt * 0.6);
    }
    // Drift: velocity decays slowly, never an instant stop.
    ship.vel.multiplyScalar(Math.max(0, 1 - 0.55 * dt));
    const maxSp = d.speed * (ship.boosting ? st.boostMul : 1);
    if (ship.vel.length() > maxSp) ship.vel.setLength(maxSp);
    ship.group.position.addScaledVector(ship.vel, dt);
    ship.group.rotation.y = ship.heading;

    // Exhaust flame + thrust particles.
    ship.exhaust.visible = ship.thrusting;
    if (ship.thrusting) {
      const s = ship.boosting ? 1.7 : 1;
      ship.exhaust.scale.set(s, s, s * (0.8 + Math.random() * 0.5));
      ship.group.userData.glow.material.opacity = 0.6 + Math.random() * 0.4;
      if (Math.random() < 0.6) {
        const back = ship.group.position.clone().addScaledVector(fwd, -5);
        GW.Art.explode(back, 0x66e0ff, 1, 1.1);
      }
    }

    // Hull regeneration (Repair Field).
    if (st.regen > 0 && ship.hull < ship.maxHull) {
      ship.hull = Math.min(ship.maxHull, ship.hull + st.regen * dt);
    }

    // Firing (hold mouse).
    ship.fireCd -= dt;
    if (inp.mouseDown && ship.fireCd <= 0) {
      ship.fireCd = d.fireRate;
      GW.Combat.firePlayer();
    }

    // Fighter drones (Drone Bay): orbit and auto-fire at the nearest enemy.
    if (ship.drones.length) {
      ship.droneCd -= dt;
      const t = S.time * 1.5;
      ship.drones.forEach((dr, i) => {
        const a = t + (i / ship.drones.length) * Math.PI * 2;
        dr.group.position.set(
          ship.group.position.x + Math.cos(a) * 9,
          1.5, ship.group.position.z + Math.sin(a) * 9
        );
        dr.group.rotation.y = ship.heading;
      });
      if (ship.droneCd <= 0) {
        ship.droneCd = 0.8;
        const target = GW.Combat.nearestEnemy(ship.group.position, 220);
        if (target) {
          GW.Combat.fireDrone(ship.drones[0].group.position, target);
          GW.Audio.shoot();
        }
      }
    }
  },

  // Drone Bay attachment: spawn 2 autonomous fighter drones around the ship.
  addDrones() {
    const ship = S.ship;
    if (!ship || ship.drones.length) return;
    for (let i = 0; i < 2; i++) {
      const g = new THREE.Group();
      const body = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.4, 6),
        new THREE.MeshStandardMaterial({ color: 0x39e75f, roughness: 0.4, metalness: 0.6 }));
      body.rotation.x = -Math.PI / 2;
      g.add(body);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 1),
        new THREE.MeshStandardMaterial({ color: 0x1d7a35, roughness: 0.5, metalness: 0.5 }));
      g.add(wing);
      g.position.copy(ship.group.position);
      GW.Art.scene.add(g);
      ship.drones.push({ group: g });
    }
  },

  takeDamage(amount, fromPos) {
    const ship = S.ship;
    if (!ship || S.mode !== 'playing') return;
    const st = this.stats(ship);
    const dmg = amount * st.damageTakenMul;
    ship.hull -= dmg;
    GW.HUD.flashVignette();
    GW.Art.camera.position.x += (Math.random() - 0.5) * 1.2;
    if (st.damageTakenMul < 1 && fromPos) {
      // Flak Shield destroys nearby enemy bolts.
      for (let i = S.enemyBolts.length - 1; i >= 0; i--) {
        const b = S.enemyBolts[i];
        if (b.mesh.position.distanceToSquared(ship.group.position) < 625) {
          GW.Art.scene.remove(b.mesh);
          S.enemyBolts.splice(i, 1);
        }
      }
    }
    if (ship.hull <= 0) {
      ship.hull = 0;
      GW.Main.defeat('HULL BREACH — THE REACH FALLS');
    }
  },
};
