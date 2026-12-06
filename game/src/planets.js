// planets.js — the five territories: textured spheres, turrets, patrol ships,
// capture rings. A planet is captured only after its defenders are destroyed
// and the player holds inside its capture radius for 5 seconds.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;

export const PLANET_DEFS = [
  {
    id: 'vaelora', name: 'Vaelora', tier: 1, x: 145, z: -210, radius: 28,
    turrets: 2, raiders: 2, cruisers: 0, credits: 250, fuel: 35,
    kind: 'bands', base: '#3d7bd6', band: '#dfeeff', accent: '#9fd0ff',
    blurb: 'Ringed gas giant, blue/white bands',
  },
  {
    id: 'kessar', name: 'Kessar Prime', tier: 2, x: -180, z: -420, radius: 34,
    turrets: 3, raiders: 2, cruisers: 1, credits: 400, fuel: 45,
    kind: 'continents', base: '#c9a227', band: '#2e7d46', accent: '#f4e2a0',
    blurb: 'Vault world, gold continents, green seas',
  },
  {
    id: 'threx', name: 'Threx Hollow', tier: 3, x: 320, z: -480, radius: 30,
    turrets: 3, raiders: 3, cruisers: 1, credits: 550, fuel: 55,
    kind: 'craters', base: '#a34a28', band: '#5e2413', accent: '#d98a5f',
    blurb: 'Cratered iron world, rust red',
  },
  {
    id: 'nyxara', name: 'Nyxara', tier: 4, x: -380, z: 90, radius: 36,
    turrets: 4, raiders: 3, cruisers: 2, credits: 700, fuel: 65,
    kind: 'storm', base: '#6a3fb0', band: '#f2f2f2', accent: '#c9a0ff',
    blurb: 'Purple storm world, white swirls',
  },
  {
    id: 'solmere', name: 'Solmere', tier: 5, x: 520, z: 60, radius: 40,
    turrets: 5, raiders: 4, cruisers: 2, credits: 900, fuel: 80,
    kind: 'ocean', base: '#1d9db5', band: '#7fe0d0', accent: '#e8fff6',
    blurb: 'Bright ocean world, turquoise shallows',
  },
];

function planetTexture(def, rng) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = def.base;
  g.fillRect(0, 0, 512, 256);
  if (def.kind === 'bands') {
    for (let i = 0; i < 16; i++) {
      g.fillStyle = i % 2 ? def.band : def.accent;
      g.globalAlpha = 0.25 + rng() * 0.45;
      const y = (i / 16) * 256;
      const h = 6 + rng() * 14;
      g.fillRect(0, y, 512, h);
      // Wavy band edges.
      g.globalAlpha = 0.35;
      for (let x = 0; x < 512; x += 16) {
        g.fillRect(x, y + Math.sin(x * 0.05 + i) * 3, 16, 3);
      }
    }
  } else if (def.kind === 'continents') {
    g.fillStyle = def.band;
    for (let i = 0; i < 9; i++) {
      const x = rng() * 512, y = rng() * 256, r = 18 + rng() * 42;
      g.globalAlpha = 0.85;
      g.beginPath(); g.ellipse(x, y, r, r * (0.5 + rng() * 0.5), rng() * 3, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = def.accent;
    g.globalAlpha = 0.5;
    for (let i = 0; i < 6; i++) {
      g.beginPath(); g.arc(rng() * 512, rng() * 256, 4 + rng() * 10, 0, Math.PI * 2); g.fill();
    }
  } else if (def.kind === 'craters') {
    for (let i = 0; i < 70; i++) {
      const x = rng() * 512, y = rng() * 256, r = 3 + rng() * 13;
      g.fillStyle = def.band; g.globalAlpha = 0.5 + rng() * 0.4;
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = def.accent; g.globalAlpha = 0.35;
      g.beginPath(); g.arc(x - r * 0.3, y - r * 0.3, r * 0.45, 0, Math.PI * 2); g.fill();
    }
  } else if (def.kind === 'storm') {
    for (let i = 0; i < 12; i++) {
      g.strokeStyle = def.band; g.globalAlpha = 0.3 + rng() * 0.4;
      g.lineWidth = 4 + rng() * 10;
      g.beginPath();
      const y0 = rng() * 256;
      g.moveTo(0, y0);
      for (let x = 0; x <= 512; x += 32) g.lineTo(x, y0 + Math.sin(x * 0.03 + i) * 14);
      g.stroke();
    }
    g.fillStyle = def.accent; g.globalAlpha = 0.6;
    g.beginPath(); g.ellipse(340, 150, 46, 20, 0.4, 0, Math.PI * 2); g.fill();
  } else { // ocean
    for (let i = 0; i < 10; i++) {
      g.fillStyle = def.band; g.globalAlpha = 0.3 + rng() * 0.4;
      const y = (i / 10) * 256;
      g.fillRect(0, y, 512, 5 + rng() * 10);
    }
    g.fillStyle = def.accent; g.globalAlpha = 0.55;
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.ellipse(rng() * 512, rng() * 256, 12 + rng() * 26, 6 + rng() * 10, rng() * 3, 0, Math.PI * 2); g.fill();
    }
  }
  g.globalAlpha = 1;
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeRaiderMesh() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.ConeGeometry(1.5, 5.5, 6),
    new THREE.MeshStandardMaterial({ color: 0xd83232, roughness: 0.5, metalness: 0.5 }));
  body.rotation.x = -Math.PI / 2;
  g.add(body);
  const wing = new THREE.Mesh(new THREE.BoxGeometry(5.4, 0.3, 1.6),
    new THREE.MeshStandardMaterial({ color: 0x7a1414, roughness: 0.6, metalness: 0.4 }));
  wing.position.z = 1.2;
  g.add(wing);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.45, 8, 6),
    new THREE.MeshBasicMaterial({ color: 0xff2222 }));
  eye.position.set(0, 0.6, -1.4);
  g.add(eye);
  return g;
}

function makeCruiserMesh() {
  const g = new THREE.Group();
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.5, 2.2, 10),
    new THREE.MeshStandardMaterial({ color: 0x8a1f2e, roughness: 0.5, metalness: 0.6 }));
  g.add(hull);
  const nose = new THREE.Mesh(new THREE.ConeGeometry(2.2, 4, 4),
    new THREE.MeshStandardMaterial({ color: 0xc22a3a, roughness: 0.5, metalness: 0.5 }));
  nose.rotation.x = -Math.PI / 2;
  nose.position.z = -6.5;
  g.add(nose);
  const tower = new THREE.Mesh(new THREE.BoxGeometry(2, 1.6, 3),
    new THREE.MeshStandardMaterial({ color: 0x5c1020, roughness: 0.6, metalness: 0.5 }));
  tower.position.y = 1.8;
  g.add(tower);
  return g;
}

function makeTurretMesh() {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.8, 1.6, 8),
    new THREE.MeshStandardMaterial({ color: 0x3a3f4a, roughness: 0.6, metalness: 0.6 }));
  g.add(base);
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5, 6),
    new THREE.MeshStandardMaterial({ color: 0xd83232, roughness: 0.4, metalness: 0.7 }));
  barrel.rotation.x = Math.PI / 2.4;
  barrel.position.set(0, 1.4, -1.2);
  g.add(barrel);
  return g;
}

GW.Planets = {
  defs: PLANET_DEFS,

  init(s) {
    S = s;
    let seed = 777;
    const rng = () => {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    };
    S.planets = PLANET_DEFS.map((def) => {
      const group = new THREE.Group();
      group.position.set(def.x, 0, def.z);
      const mesh = new THREE.Mesh(
        new THREE.SphereGeometry(def.radius, 40, 28),
        new THREE.MeshStandardMaterial({ map: planetTexture(def, rng), roughness: 0.85, metalness: 0.05 })
      );
      group.add(mesh);
      // Thin glowing atmosphere ring.
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(def.radius * 1.07, 40, 28),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(def.accent), transparent: true, opacity: 0.16,
          blending: THREE.AdditiveBlending, side: THREE.BackSide, depthWrite: false,
        })
      );
      group.add(atmo);
      // Capture ring: red while hostile, green once claimed.
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(def.radius + 18, def.radius + 21, 64),
        new THREE.MeshBasicMaterial({
          color: 0xff3333, transparent: true, opacity: 0.55,
          side: THREE.DoubleSide, depthWrite: false,
        })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -def.radius * 0.4;
      group.add(ring);
      // Vaelora's orbital ring.
      if (def.id === 'vaelora') {
        const orbit = new THREE.Mesh(
          new THREE.RingGeometry(def.radius * 1.35, def.radius * 1.6, 64),
          new THREE.MeshBasicMaterial({
            color: 0xcfe6ff, transparent: true, opacity: 0.5,
            side: THREE.DoubleSide, depthWrite: false,
          })
        );
        orbit.rotation.x = -Math.PI / 2 + 0.35;
        group.add(orbit);
      }
      GW.Art.scene.add(group);

      const planet = {
        def, group, mesh, ring,
        captured: false, captureProgress: 0,
        turrets: [], raiders: [], cruisers: [],
      };
      // Turrets sit on the planet's near rim, facing outward.
      for (let i = 0; i < def.turrets; i++) {
        const a = (i / def.turrets) * Math.PI * 2 + def.tier;
        const tm = makeTurretMesh();
        const tx = def.x + Math.cos(a) * (def.radius * 0.92);
        const tz = def.z + Math.sin(a) * (def.radius * 0.92);
        tm.position.set(tx, def.radius * 0.28, tz);
        tm.lookAt(def.x, def.radius * 0.28, def.z);
        tm.rotateY(Math.PI);
        GW.Art.scene.add(tm);
        planet.turrets.push({ mesh: tm, x: tx, z: tz, hp: 30, cd: 1 + rng() * 0.8, alive: true });
      }
      // Raiders orbit the planet.
      for (let i = 0; i < def.raiders; i++) {
        const rm = makeRaiderMesh();
        const a = (i / def.raiders) * Math.PI * 2;
        const orbit = 90 + rng() * 30;
        rm.position.set(def.x + Math.cos(a) * orbit, 0, def.z + Math.sin(a) * orbit);
        GW.Art.scene.add(rm);
        planet.raiders.push({
          mesh: rm, planet, hp: 40, speed: 34, cd: 1 + rng(), alive: true,
          orbit, angle: a, state: 'orbit',
        });
      }
      // Cruisers hold a wide patrol circle.
      for (let i = 0; i < def.cruisers; i++) {
        const cm = makeCruiserMesh();
        const a = (i / def.cruisers) * Math.PI * 2 + 1;
        const orbit = 130 + rng() * 20;
        cm.position.set(def.x + Math.cos(a) * orbit, 0, def.z + Math.sin(a) * orbit);
        GW.Art.scene.add(cm);
        planet.cruisers.push({
          mesh: cm, planet, hp: 120, speed: 22, cd: 1.5 + rng(), alive: true,
          orbit, angle: a, state: 'orbit',
        });
      }
      return planet;
    });
  },

  defendersAlive(p) {
    return p.turrets.filter(t => t.alive).length
      + p.raiders.filter(r => r.alive).length
      + p.cruisers.filter(c => c.alive).length;
  },

  update(dt) {
    for (const p of S.planets) {
      p.mesh.rotation.y += dt * 0.02;
      // Capture: all defenders dead + player inside the ring for 5 seconds.
      if (!p.captured && this.defendersAlive(p) === 0) {
        const dx = S.ship.group.position.x - p.def.x;
        const dz = S.ship.group.position.z - p.def.z;
        const rr = p.def.radius + 18;
        if (dx * dx + dz * dz < rr * rr) {
          p.captureProgress += dt / 5;
          if (p.captureProgress >= 1) this.capture(p);
        } else {
          p.captureProgress = Math.max(0, p.captureProgress - dt / 5);
        }
        // Gold while the ring is filling; capture() itself sets it green.
        if (!p.captured) {
          p.ring.material.color.setHex(0xffd447);
          p.ring.material.opacity = 0.55 + p.captureProgress * 0.4;
        }
      } else if (!p.captured) {
        p.ring.material.color.setHex(0xff3333);
      }
    }
  },

  capture(p) {
    p.captured = true;
    p.captureProgress = 1;
    p.ring.material.color.setHex(0x39e75f);
    p.ring.material.opacity = 0.85;
    S.territories += 1;
    S.credits += p.def.credits;
    GW.Fuel.add(p.def.fuel);
    GW.Log.add('TERRITORY CLAIMED: ' + p.def.name.toUpperCase() + '  +' + p.def.credits + 'cr  +' + p.def.fuel + ' fuel');
    GW.HUD.banner('TERRITORY CLAIMED: ' + p.def.name.toUpperCase(), 2600);
    GW.Audio.capture();
    GW.Art.explode(new THREE.Vector3(p.def.x, 0, p.def.z), 0x39e75f, 24, 4);
  },
};
