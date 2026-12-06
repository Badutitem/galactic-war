// planets.js — the five territories: textured spheres, turrets, patrol ships,
// capture rings. A planet is captured only after its defenders are destroyed
// and the player holds inside its capture radius for 5 seconds.
// Visual v2: repainted 1024x512 canvas textures (clean gold landmasses with a
// crisp pale coastline on Kessar Prime — no stain blob; sharp spiral storm
// arms on Nyxara — no blur), Fresnel rim-glow shell + additive halo per
// planet, thicker patterned ring on Vaelora.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;

export const PLANET_DEFS = [
  {
    id: 'vaelora', name: 'Vaelora', tier: 1, x: 145, z: -210, radius: 28,
    turrets: 2, raiders: 2, cruisers: 0, credits: 250, fuel: 35,
    kind: 'bands', base: '#3d7bd6', band: '#dfeeff', accent: '#9fd0ff',
    atmo: 0x4ce2ff,
    blurb: 'Ringed gas giant, blue/white bands',
  },
  {
    id: 'kessar', name: 'Kessar Prime', tier: 2, x: -180, z: -420, radius: 34,
    turrets: 3, raiders: 2, cruisers: 1, credits: 400, fuel: 45,
    kind: 'continents', base: '#c9a227', band: '#2e7d46', accent: '#f4e2a0',
    atmo: 0xffc84d,
    blurb: 'Vault world, gold continents, green seas',
  },
  {
    id: 'threx', name: 'Threx Hollow', tier: 3, x: 320, z: -480, radius: 30,
    turrets: 3, raiders: 3, cruisers: 1, credits: 550, fuel: 55,
    kind: 'craters', base: '#a34a28', band: '#5e2413', accent: '#d98a5f',
    atmo: 0xff6b38,
    blurb: 'Cratered iron world, rust red',
  },
  {
    id: 'nyxara', name: 'Nyxara', tier: 4, x: -380, z: 90, radius: 36,
    turrets: 4, raiders: 3, cruisers: 2, credits: 700, fuel: 65,
    kind: 'storm', base: '#6a3fb0', band: '#f2f2f2', accent: '#c9a0ff',
    atmo: 0xc27bff,
    blurb: 'Purple storm world, white swirls',
  },
  {
    id: 'solmere', name: 'Solmere', tier: 5, x: 520, z: 60, radius: 40,
    turrets: 5, raiders: 4, cruisers: 2, credits: 900, fuel: 80,
    kind: 'ocean', base: '#1d9db5', band: '#7fe0d0', accent: '#e8fff6',
    atmo: 0x4ef5b0,
    blurb: 'Bright ocean world, turquoise shallows',
  },
];

// A landmass outline from smooth harmonics: clean, blobby-but-crisp coast,
// never a random splat. Stroke order: wide turquoise shelf, gold fill,
// thin pale-amber coastline on top.
function paintLandmass(g, cx, cy, rx, ry, p1, p2) {
  const steps = 48;
  g.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const mod = 1 + 0.18 * Math.sin(2 * a + p1) + 0.10 * Math.cos(3 * a + p2);
    const px = cx + Math.cos(a) * rx * mod;
    const py = cy + Math.sin(a) * ry * mod;
    if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
  }
  g.closePath();
  g.lineWidth = 10;
  g.strokeStyle = '#4ef5c0';
  g.stroke();
  const lg = g.createLinearGradient(cx - rx, cy - ry, cx + rx, cy + ry);
  lg.addColorStop(0, '#ffe378');
  lg.addColorStop(0.55, '#f2b838');
  lg.addColorStop(1, '#cc841d');
  g.fillStyle = lg;
  g.fill();
  g.lineWidth = 3.2;
  g.strokeStyle = '#fff5bd';
  g.stroke();
}

// One spiral storm vortex: two sharp curved arms (lavender outer, white/cyan
// inner) winding into a bright eye. Everything is a stroked path — no blur,
// no smear.
function paintVortex(g, cx, cy, rMax, dir, armCols) {
  for (let arm = 0; arm < 2; arm++) {
    const baseA = arm * Math.PI;
    g.beginPath();
    for (let t = 0; t <= 64; t++) {
      const f = t / 64;
      const r = 6 + f * rMax;
      const ang = baseA + dir * f * Math.PI * 2.5;
      const px = cx + Math.cos(ang) * r;
      const py = cy + Math.sin(ang) * r * 0.78;
      if (t === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.lineCap = 'round';
    g.lineWidth = 7.5;
    g.strokeStyle = '#a87dff';
    g.stroke();
    g.lineWidth = 3.2;
    g.strokeStyle = armCols[arm % armCols.length];
    g.stroke();
  }
  g.fillStyle = '#ffffff';
  g.beginPath(); g.arc(cx, cy, 6.5, 0, Math.PI * 2); g.fill();
}

function planetTexture(def, rng) {
  const c = document.createElement('canvas');
  c.width = 1024; c.height = 512;
  const g = c.getContext('2d');
  const W = 1024, H = 512;

  if (def.kind === 'bands') {
    // Vaelora: deep blue base, crisp high-contrast wavy bands, pale swirls.
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#165cc4');
    bg.addColorStop(0.5, '#1e6fd8');
    bg.addColorStop(1, '#12428c');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 11; i++) {
      const y0 = 28 + i * 42;
      const bh = 16 + (i % 3) * 6;
      g.fillStyle = i % 2 === 0 ? '#3cc7ff' : '#12428c';
      g.beginPath();
      g.moveTo(0, y0);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, y0 + Math.sin((x / W) * Math.PI * 4 + i) * 9);
      for (let x = W; x >= 0; x -= 32) g.lineTo(x, y0 + bh + Math.sin((x / W) * Math.PI * 4 + i) * 9);
      g.closePath();
      g.fill();
    }
    for (let i = 0; i < 12; i++) {
      const cx = (i * 173 + 85) % W;
      const cy = 65 + ((i * 97) % (H - 130));
      g.strokeStyle = i % 2 === 0 ? '#ccf7ff' : '#36f0c4';
      g.lineWidth = 4.5;
      g.lineCap = 'round';
      g.beginPath();
      // Closed oval swirls read as storm rings; open arcs looked like scribbles.
      g.ellipse(cx, cy, 38 + (i % 3) * 18, 14 + (i % 2) * 8, (i % 3 - 1) * 0.2, 0, Math.PI * 2);
      g.stroke();
    }
  } else if (def.kind === 'continents') {
    // Kessar Prime: the SEA is the base (smooth emerald gradient + soft
    // current patches); the LAND is gold, drawn on top with a crisp coast.
    // The v1 bug was green blobs splatted over a gold base — inverted here.
    const sea = g.createLinearGradient(0, 0, 0, H);
    sea.addColorStop(0, '#1aa87e');
    sea.addColorStop(0.25, '#0d6b53');
    sea.addColorStop(0.5, '#128567');
    sea.addColorStop(0.75, '#0d6b53');
    sea.addColorStop(1, '#1aa87e');
    g.fillStyle = sea;
    g.fillRect(0, 0, W, H);
    const currents = [
      { x: 240, y: 150, rx: 145, ry: 44, rot: -0.15 },
      { x: 740, y: 340, rx: 165, ry: 48, rot: 0.18 },
      { x: 520, y: 210, rx: 110, ry: 32, rot: 0.08 },
    ];
    for (const s of currents) {
      g.save();
      g.translate(s.x, s.y);
      g.rotate(s.rot);
      g.fillStyle = '#1fb588';
      g.beginPath(); g.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2); g.fill();
      g.restore();
    }
    const lands = [
      { cx: 185, cy: 255, rx: 115, ry: 78, p1: 0.4, p2: 1.1 },
      { cx: 470, cy: 165, rx: 95, ry: 62, p1: 1.7, p2: 0.3 },
      { cx: 560, cy: 335, rx: 125, ry: 72, p1: 2.4, p2: 1.8 },
      { cx: 835, cy: 210, rx: 112, ry: 76, p1: 0.9, p2: 2.5 },
      { cx: 340, cy: 375, rx: 68, ry: 40, p1: 1.2, p2: 0.7 },
    ];
    for (const land of lands) paintLandmass(g, land.cx, land.cy, land.rx, land.ry, land.p1, land.p2);
  } else if (def.kind === 'craters') {
    // Threx Hollow: rust base, crisp ringed craters with lit rims.
    g.fillStyle = def.base;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 11; i++) {
      const y0 = 28 + i * 42;
      g.fillStyle = i % 2 === 0 ? def.band : '#7c3018';
      g.globalAlpha = 0.5;
      g.fillRect(0, y0, W, 10 + (i % 3) * 5);
    }
    g.globalAlpha = 1;
    for (let i = 0; i < 18; i++) {
      const x = (i * 211 + 52) % W;
      const y = 44 + ((i * 83) % (H - 88));
      const r = 8 + (i % 4) * 4;
      g.fillStyle = 'rgba(10,18,42,0.35)';
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = 2.4;
      g.strokeStyle = def.accent;
      g.stroke();
    }
  } else if (def.kind === 'storm') {
    // Nyxara: deep indigo-violet base, crisp latitude ribbons, three sharp
    // spiral vortices in frozen white / mint / pale cyan. No blur anywhere.
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#362285');
    bg.addColorStop(0.28, '#281866');
    bg.addColorStop(0.5, '#3c258c');
    bg.addColorStop(0.72, '#281866');
    bg.addColorStop(1, '#362285');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    const ribbons = [
      { y: 82, h: 16, col: '#5a3ec8' },
      { y: 158, h: 14, col: '#4a31ad' },
      { y: 248, h: 20, col: '#6947db' },
      { y: 342, h: 14, col: '#4a31ad' },
      { y: 416, h: 16, col: '#5a3ec8' },
    ];
    for (const b of ribbons) {
      g.fillStyle = b.col;
      g.beginPath();
      g.moveTo(0, b.y);
      for (let x = 0; x <= W; x += 32) g.lineTo(x, b.y + Math.sin((x / W) * Math.PI * 4) * 10);
      for (let x = W; x >= 0; x -= 32) g.lineTo(x, b.y + b.h + Math.sin((x / W) * Math.PI * 4) * 10);
      g.closePath();
      g.fill();
    }
    paintVortex(g, 260, 256, 108, 1, ['#f3ebff', '#7ae7ff']);
    paintVortex(g, 615, 185, 84, -1, ['#7ae7ff', '#f3ebff']);
    paintVortex(g, 830, 325, 92, 1, ['#f3ebff', '#7ae7ff']);
  } else { // ocean — Solmere
    const bg = g.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#1d9db5');
    bg.addColorStop(0.5, '#25b8c9');
    bg.addColorStop(1, '#157a96');
    g.fillStyle = bg;
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) {
      g.fillStyle = def.band;
      g.globalAlpha = 0.35 + rng() * 0.35;
      const y = (i / 10) * H;
      g.fillRect(0, y, W, 5 + rng() * 10);
    }
    g.globalAlpha = 0.55;
    g.fillStyle = def.accent;
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.ellipse(rng() * W, rng() * H, 12 + rng() * 26, 6 + rng() * 10, rng() * 3, 0, Math.PI * 2);
      g.fill();
    }
    g.globalAlpha = 1;
  }
  // Crisp polar caps on every world.
  g.fillStyle = def.kind === 'storm' ? '#efe5ff' : (def.kind === 'continents' ? '#d8fff0' : '#e4f8ff');
  g.fillRect(0, 0, W, 24);
  g.fillRect(0, H - 24, W, 24);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Striped ring texture: alternating bright/dim bands with a sine alpha
// falloff toward the edges, so Vaelora's ring reads as patterned, not flat.
function ringTexture(colA, colB) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 32;
  const g = c.getContext('2d');
  for (let x = 0; x < 512; x++) {
    const t = x / 511;
    const alpha = Math.sin(t * Math.PI) * (0.4 + 0.5 * Math.abs(Math.sin(t * 34)));
    g.fillStyle = x % 14 < 8 ? colA : colB;
    g.globalAlpha = Math.max(0, Math.min(0.92, alpha));
    g.fillRect(x, 0, 1, 32);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Fresnel atmosphere: bright only at the silhouette rim, fading to nothing
// face-on. A shell slightly larger than the planet, additive.
function rimMaterial(colorHex, intensity) {
  return new THREE.ShaderMaterial({
    uniforms: {
      uColor: { value: new THREE.Color(colorHex) },
      uIntensity: { value: intensity || 1.45 },
    },
    vertexShader: [
      'varying vec3 vNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  vec4 mvPos = modelViewMatrix * vec4(position, 1.0);',
      '  vNormal = normalize(normalMatrix * normal);',
      '  vViewDir = normalize(-mvPos.xyz);',
      '  gl_Position = projectionMatrix * mvPos;',
      '}',
    ].join('\n'),
    fragmentShader: [
      'uniform vec3 uColor;',
      'uniform float uIntensity;',
      'varying vec3 vNormal;',
      'varying vec3 vViewDir;',
      'void main() {',
      '  float ndotv = clamp(dot(normalize(vNormal), normalize(vViewDir)), 0.0, 1.0);',
      '  float rim = pow(1.0 - ndotv, 2.3) * uIntensity;',
      '  gl_FragColor = vec4(uColor, clamp(rim, 0.0, 0.95));',
      '}',
    ].join('\n'),
    transparent: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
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
        new THREE.SphereGeometry(def.radius, 44, 28),
        new THREE.MeshStandardMaterial({
          map: planetTexture(def, rng),
          roughness: 0.48, metalness: 0.1,
          emissive: new THREE.Color(def.base), emissiveIntensity: 0.24,
        })
      );
      group.add(mesh);
      // Fresnel rim-glow shell.
      const atmo = new THREE.Mesh(
        new THREE.SphereGeometry(def.radius * 1.05, 36, 24),
        rimMaterial(def.atmo, 1.45)
      );
      group.add(atmo);
      // Soft additive halo so the planet pops against space.
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: GW.Art.haloTexture(def.atmo),
        transparent: true, opacity: 0.85,
        blending: THREE.AdditiveBlending, depthWrite: false,
      }));
      halo.scale.set(def.radius * 2.85, def.radius * 2.85, 1);
      group.add(halo);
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
      // Vaelora's orbital ring: thicker, brighter, patterned.
      if (def.id === 'vaelora') {
        const orbit = new THREE.Mesh(
          new THREE.RingGeometry(def.radius * 1.32, def.radius * 1.98, 56),
          new THREE.MeshBasicMaterial({
            map: ringTexture('#7ee8ff', '#d4f7ff'),
            transparent: true, opacity: 0.88,
            side: THREE.DoubleSide, depthWrite: false,
          })
        );
        orbit.rotation.x = -Math.PI / 2 + 0.42;
        orbit.rotation.y = 0.25;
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
