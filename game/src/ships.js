// ships.js — the five ship variants: distinct silhouettes, colours, stats, movement.
// The player picks one at the start; its attachments exist only as crates in space.
// Visual v2: sleeker beveled hulls (extruded shapes), thin swept wings, dark
// blue-violet faceted TRANSPARENT canopies (never a white egg dome), glowing
// emissive engine nozzles + two-layer additive thrust plumes. Nose = -Z of
// the group, so rotation.y = atan2(-dx, -dz) aims the nose at a direction.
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

function hullMat(hex, emissiveHex, ei) {
  return new THREE.MeshStandardMaterial({
    color: hex,
    emissive: emissiveHex !== undefined ? emissiveHex : hex,
    emissiveIntensity: ei !== undefined ? ei : 0.28,
    roughness: 0.28,
    metalness: 0.62,
  });
}

// Dark blue-violet tinted canopy material: faceted, transparent, never white,
// never an opaque egg.
function canopyMat() {
  return new THREE.MeshStandardMaterial({
    color: 0x171142,
    emissive: 0x35228a,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.92,
    transparent: true,
    opacity: 0.84,
  });
}

// Extrude a flat 2D outline into a beveled hull slab lying on the XZ plane.
// Shape X = wingspan, shape +Y = noseward (-Z). Thickness runs along +Y.
function extrudeFlat(pts, depth, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const b = bevel !== undefined ? bevel : 0.12;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, steps: 1,
    bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  geo.rotateX(-Math.PI / 2);
  return geo;
}

// Extrude a side-profile outline: shape +X = noseward (-Z), shape Y = up.
// Width runs along X.
function extrudeSide(pts, width, bevel) {
  const shape = new THREE.Shape();
  shape.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) shape.lineTo(pts[i][0], pts[i][1]);
  shape.closePath();
  const b = bevel !== undefined ? bevel : 0.08;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width, steps: 1,
    bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelSegments: 2,
  });
  geo.translate(0, 0, -width / 2);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function addCanopy(group, pts, width, yOffset) {
  const mesh = new THREE.Mesh(extrudeSide(pts, width, 0.07), canopyMat());
  mesh.position.y = yOffset || 0.55;
  group.add(mesh);
  return mesh;
}

// Engine nozzle: dark housing, emissive plasma collar, and a two-layer
// additive plume (coloured outer cone + white-hot inner core). Plume cones
// carry userData.isFlame so update() can flicker them with thrust.
function addThruster(group, x, y, z, radius, color) {
  const housing = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.92, radius * 1.18, 1.9, 10),
    hullMat(0x232d45, 0x10182b, 0.15)
  );
  housing.rotation.x = Math.PI / 2;
  housing.position.set(x, y, z);
  group.add(housing);

  const glowRing = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.88, radius * 0.18, 8, 16),
    new THREE.MeshBasicMaterial({ color })
  );
  glowRing.position.set(x, y, z + 0.96);
  group.add(glowRing);

  const outerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 1.05, 5.2, 10),
    new THREE.MeshBasicMaterial({
      color, transparent: true, opacity: 0.72,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  outerFlame.rotation.x = Math.PI / 2;
  outerFlame.position.set(x, y, z + 3.3);
  outerFlame.userData.isFlame = true;
  group.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    new THREE.ConeGeometry(radius * 0.52, 3.2, 8),
    new THREE.MeshBasicMaterial({
      color: 0xffffff, transparent: true, opacity: 0.95,
      blending: THREE.AdditiveBlending, depthWrite: false,
    })
  );
  innerFlame.rotation.x = Math.PI / 2;
  innerFlame.position.set(x, y, z + 2.3);
  innerFlame.userData.isFlame = true;
  group.add(innerFlame);
}

function engineGlow(color) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GW.Art.glowTexture('rgba(255,255,255,0.95)', 'rgba(120,200,255,0.25)'),
    color, transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  spr.scale.set(7, 7, 1);
  return spr;
}

function cone(r, h, material, x, y, z, rx) {
  const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, 8), material);
  m.position.set(x, y, z);
  if (rx) m.rotation.x = rx;
  return m;
}

function buildModel(def) {
  const g = new THREE.Group();
  const c = def.color;
  const dark = new THREE.Color(c).multiplyScalar(0.45).getHex();
  const mainM = hullMat(c, c, 0.30);
  const darkM = hullMat(dark, 0x162244, 0.16);
  const trimM = hullMat(0xe8f4ff, c, 0.22);

  if (def.id === 'interceptor') {
    // Razor-sharp sculpted fuselage, needle nose, thin swept delta wings.
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 7.6], [1.15, 2.2], [1.45, -2.5], [1.05, -4.6],
      [-1.05, -4.6], [-1.45, -2.5], [-1.15, 2.2],
    ], 1.15, 0.14), mainM));
    g.add(cone(0.85, 4.6, trimM, 0, 0, -8.2, -Math.PI / 2));
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 2.6], [6.8, -3.2], [6.4, -4.5], [1.2, -3.4],
      [-1.2, -3.4], [-6.4, -4.5], [-6.8, -3.2],
    ], 0.22, 0.06), darkM));
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 5.2], [2.4, 2.9], [2.2, 2.2], [-2.2, 2.2], [-2.4, 2.9],
    ], 0.16, 0.04), mainM));
    // Twin canted dorsal tail fins.
    const finGeo = extrudeSide([[-1.2, 0], [-4.5, 0], [-5.2, 2.3], [-3.6, 2.3]], 0.16, 0.04);
    const finL = new THREE.Mesh(finGeo, mainM);
    finL.position.set(-1.35, 0.45, 0);
    finL.rotation.z = 0.28;
    g.add(finL);
    const finR = new THREE.Mesh(finGeo, mainM);
    finR.position.set(1.35, 0.45, 0);
    finR.rotation.z = -0.28;
    g.add(finR);
    // Sleek dark faceted canopy — not a white dome.
    addCanopy(g, [[3.4, 0], [1.4, 0.95], [-1.2, 0.92], [-2.6, 0]], 0.92, 0.55);
    addThruster(g, -1.0, 0, 4.8, 0.68, 0x38f3ff);
    addThruster(g, 1.0, 0, 4.8, 0.68, 0x38f3ff);
  } else if (def.id === 'dreadnought') {
    // Angular chined armoured hull, crimson prow, flared broadside wings.
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 8.6], [2.6, 5.8], [3.5, 0.5], [3.2, -6.2],
      [-3.2, -6.2], [-3.5, 0.5], [-2.6, 5.8],
    ], 2.0, 0.22), darkM));
    const prow = new THREE.Mesh(extrudeFlat([
      [0, 9.2], [2.1, 6.2], [2.4, 2.2], [0, 3.0], [-2.4, 2.2], [-2.1, 6.2],
    ], 1.2, 0.14), mainM);
    prow.position.y = 0.65;
    g.add(prow);
    const broadsides = new THREE.Mesh(extrudeFlat([
      [2.8, 2.8], [5.8, -0.8], [5.4, -5.0], [2.8, -5.6],
      [-2.8, -5.6], [-5.4, -5.0], [-5.8, -0.8], [-2.8, 2.8],
    ], 0.9, 0.12), mainM);
    broadsides.position.y = -0.15;
    g.add(broadsides);
    // Twin dorsal cannon barrels.
    for (const bx of [-0.85, 0.85]) {
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 5.6, 8), trimM);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(bx, 1.55, -3.2);
      g.add(barrel);
    }
    // Armoured dark bridge visor.
    addCanopy(g, [[1.8, 0], [0.4, 1.05], [-3.0, 1.05], [-4.2, 0]], 2.1, 1.05);
    addThruster(g, -2.1, 0, 6.5, 0.88, 0xff8547);
    addThruster(g, 2.1, 0, 6.5, 0.88, 0xff8547);
    addThruster(g, 0, 0.25, 6.7, 1.08, 0xffcc55);
  } else if (def.id === 'carrier') {
    // Sleek tapered twin flight decks + swept connecting wing-bridge.
    const deckGeo = extrudeFlat([
      [0, 7.8], [1.15, 5.2], [1.25, -6.4], [-1.25, -6.4], [-1.15, 5.2],
    ], 1.05, 0.12);
    const deckL = new THREE.Mesh(deckGeo, mainM);
    deckL.position.set(-2.9, 0, 0);
    g.add(deckL);
    const deckR = new THREE.Mesh(deckGeo, mainM);
    deckR.position.set(2.9, 0, 0);
    g.add(deckR);
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 1.8], [4.6, -1.2], [4.2, -4.6], [-4.2, -4.6], [-4.6, -1.2],
    ], 0.85, 0.1), darkM));
    // Illuminated launch strips.
    for (const dx of [-2.9, 2.9]) {
      const strip = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.14, 10.6),
        new THREE.MeshBasicMaterial({ color: 0x6dffbe })
      );
      strip.position.set(dx, 0.64, -0.4);
      g.add(strip);
    }
    // Offset command island with a dark violet visor.
    const island = new THREE.Mesh(
      extrudeSide([[0.2, 0], [-1.0, 1.8], [-3.8, 1.8], [-4.6, 0]], 1.25, 0.08),
      darkM
    );
    island.position.set(2.9, 0.55, 0);
    g.add(island);
    const visor = addCanopy(g, [[0.6, 0], [-0.4, 0.85], [-2.4, 0.85], [-2.8, 0]], 1.38, 1.35);
    visor.position.x = 2.9;
    addThruster(g, -2.9, 0, 6.6, 0.88, 0x34f59a);
    addThruster(g, 2.9, 0, 6.6, 0.88, 0x34f59a);
  } else if (def.id === 'phantom') {
    // Forward-swept crescent stealth flying-wing + obsidian spine.
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 6.4], [2.0, 1.6], [7.2, 4.6], [6.2, 0.4], [2.4, -3.6],
      [0, -2.2], [-2.4, -3.6], [-6.2, 0.4], [-7.2, 4.6], [-2.0, 1.6],
    ], 0.48, 0.1), mainM));
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 7.2], [1.4, 1.4], [1.1, -3.4], [-1.1, -3.4], [-1.4, 1.4],
    ], 0.95, 0.12), hullMat(0x1e2c54, 0x1e2c54, 0.2)));
    // Flush dark stealth canopy slit.
    addCanopy(g, [[4.4, 0], [1.8, 0.72], [-1.2, 0.68], [-2.4, 0]], 1.12, 0.48);
    addThruster(g, -1.2, 0, 3.6, 0.65, 0xd18bff);
    addThruster(g, 1.2, 0, 3.6, 0.65, 0xd18bff);
  } else { // artillery
    // Long spinal railgun hull, twin accelerator rails, plasma core, coils.
    g.add(new THREE.Mesh(extrudeFlat([
      [0, 5.2], [1.9, 1.8], [2.2, -3.2], [1.4, -5.6],
      [-1.4, -5.6], [-2.2, -3.2], [-1.9, 1.8],
    ], 1.25, 0.14), darkM));
    for (const rx of [-0.52, 0.52]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 13.6), mainM);
      rail.position.set(rx, 0.25, -4.6);
      g.add(rail);
    }
    const core = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.26, 12.2, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe97d })
    );
    core.rotation.x = Math.PI / 2;
    core.position.set(0, 0.25, -4.4);
    g.add(core);
    for (const cz of [-3.5, -6.8, -9.6]) {
      const coil = new THREE.Mesh(
        new THREE.TorusGeometry(0.95, 0.16, 8, 16),
        new THREE.MeshBasicMaterial({ color: 0x5be3ff })
      );
      coil.position.set(0, 0.25, cz);
      g.add(coil);
    }
    // Swept X-stabilizer fins.
    const xFinGeo = extrudeFlat([
      [0, 0.8], [5.2, -2.8], [4.6, -4.4], [0.8, -3.0],
      [-0.8, -3.0], [-4.6, -4.4], [-5.2, -2.8],
    ], 0.2, 0.05);
    const xFinA = new THREE.Mesh(xFinGeo, mainM);
    xFinA.position.z = 1.6;
    xFinA.rotation.z = 0.52;
    g.add(xFinA);
    const xFinB = new THREE.Mesh(xFinGeo, mainM);
    xFinB.position.z = 1.6;
    xFinB.rotation.z = -0.52;
    g.add(xFinB);
    addCanopy(g, [[2.6, 0], [0.6, 0.88], [-2.0, 0.85], [-3.2, 0]], 1.18, 0.6);
    addThruster(g, -1.05, 0, 5.8, 0.72, 0xffd447);
    addThruster(g, 1.05, 0, 5.8, 0.72, 0xffd447);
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
    // Thruster plumes flicker with thrust: big on boost, small at idle.
    ship.group.traverse((child) => {
      if (child.userData && child.userData.isFlame) {
        const s = ship.boosting ? 1.85 : (ship.thrusting ? 1.2 : 0.65);
        child.scale.set(s * 0.85, s * (0.9 + Math.random() * 0.25), s * 0.85);
      }
    });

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
