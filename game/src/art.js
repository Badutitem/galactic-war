// art.js — renderer, chase camera, painted nebula sky, stars, particle bursts.
// Owns the THREE scene. Every other system adds its meshes to GW.Art.scene.
// Visual v2: brighter painted nebula (baked sky texture + 3D cloud billboards
// that follow the camera), two-layer coloured stars, raised lighting, ACES 1.24.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function glowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(0.45, outer);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Ring-shaped halo: transparent core, bright band at ~42% radius, soft falloff.
// Used by planets.js so every world pops against space.
function haloTexture(colorHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  const col = new THREE.Color(colorHex);
  const r = Math.round(col.r * 255);
  const gg = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const grad = g.createRadialGradient(128, 128, 40, 128, 128, 126);
  grad.addColorStop(0, `rgba(${r},${gg},${b},0)`);
  grad.addColorStop(0.42, `rgba(${r},${gg},${b},0.6)`);
  grad.addColorStop(0.68, `rgba(${r},${gg},${b},0.22)`);
  grad.addColorStop(1, `rgba(${r},${gg},${b},0)`);
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

let S = null;
let renderer = null;
let camera = null;
let scene = null;
let skyGroup = null;
const bursts = [];
const tmpV = new THREE.Vector3();

// The whole sky is painted once onto a 2048x1024 canvas and wrapped on a dome:
// deep blue-violet gradient, a tilted milky band with stardust wisps, three
// large soft colour clouds (cyan / magenta / gold) that fill the frame, and
// crisp painted star clusters. Seeded, so every render is identical.
function paintSkyTexture(rng) {
  const c = document.createElement('canvas');
  c.width = 2048; c.height = 1024;
  const g = c.getContext('2d');

  const grad = g.createLinearGradient(0, 0, 0, 1024);
  grad.addColorStop(0, '#101948');
  grad.addColorStop(0.28, '#232066');
  grad.addColorStop(0.5, '#2c2270');
  grad.addColorStop(0.74, '#1a2c64');
  grad.addColorStop(1, '#0f183d');
  g.fillStyle = grad;
  g.fillRect(0, 0, 2048, 1024);

  // Tilted milky band across the upper-mid sky.
  g.save();
  g.translate(1024, 430);
  g.rotate(-0.24);
  const milky = g.createLinearGradient(0, -180, 0, 180);
  milky.addColorStop(0, 'rgba(130,165,255,0)');
  milky.addColorStop(0.32, 'rgba(150,175,255,0.16)');
  milky.addColorStop(0.5, 'rgba(225,210,255,0.30)');
  milky.addColorStop(0.68, 'rgba(145,195,255,0.15)');
  milky.addColorStop(1, 'rgba(120,150,255,0)');
  g.fillStyle = milky;
  g.fillRect(-1400, -180, 2800, 360);
  // Stardust wisps inside the band.
  for (let i = 0; i < 420; i++) {
    const mx = ((i * 223 + 17) % 2400) - 1200;
    const my = Math.sin(i * 0.71) * 95 + ((i * 41) % 60) - 30;
    const rr = 18 + (i % 5) * 14;
    const mg = g.createRadialGradient(mx, my, 2, mx, my, rr);
    mg.addColorStop(0, i % 3 === 0 ? 'rgba(255,224,175,0.11)' : 'rgba(170,218,255,0.11)');
    mg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = mg;
    g.beginPath(); g.arc(mx, my, rr, 0, Math.PI * 2); g.fill();
  }
  g.restore();

  // Three large soft clouds, placed to cover left / centre / right of the frame.
  const clouds = [
    { x: 480, y: 360, rx: 540, ry: 280, rot: -0.22, inner: 'rgba(38,224,255,0.44)', mid: 'rgba(28,165,255,0.20)' },
    { x: 1080, y: 330, rx: 580, ry: 300, rot: 0.16, inner: 'rgba(218,72,255,0.42)', mid: 'rgba(148,52,235,0.18)' },
    { x: 1620, y: 390, rx: 520, ry: 270, rot: -0.15, inner: 'rgba(255,182,66,0.40)', mid: 'rgba(255,118,54,0.17)' },
  ];
  for (const cl of clouds) {
    g.save();
    g.translate(cl.x, cl.y);
    g.rotate(cl.rot);
    g.scale(1, cl.ry / cl.rx);
    const cg = g.createRadialGradient(0, 0, 20, 0, 0, cl.rx);
    cg.addColorStop(0, cl.inner);
    cg.addColorStop(0.45, cl.mid);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = cg;
    g.beginPath(); g.arc(0, 0, cl.rx, 0, Math.PI * 2); g.fill();
    g.restore();
  }

  // Painted star clusters across the dome.
  for (let i = 0; i < 1200; i++) {
    const sx = Math.floor(rng() * 2048);
    const sy = Math.floor(rng() * 1024);
    const size = i % 11 === 0 ? 2.4 : (i % 4 === 0 ? 1.5 : 0.9);
    g.fillStyle = i % 9 === 0 ? '#9be7ff' : (i % 13 === 0 ? '#ffe4a8' : (i % 17 === 0 ? '#f4bfff' : '#ffffff'));
    g.globalAlpha = 0.55 + (i % 5) * 0.1;
    g.fillRect(sx, sy, size, size);
  }
  g.globalAlpha = 1;

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  return tex;
}

function buildSky(rng) {
  // Painted nebula dome (never flat black).
  skyGroup = new THREE.Group();
  scene.add(skyGroup);
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2400, 32, 20),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      map: paintSkyTexture(rng),
      fog: false,
    })
  );
  skyGroup.add(dome);

  // Three large luminous 3D cloud billboards across the upper horizon.
  // They live in skyGroup, which follows the camera, so they never drift away.
  const cloudSpecs = [
    { rgb: '38, 224, 255', offset: [-420, 140, -680], scale: 950 },
    { rgb: '218, 76, 255', offset: [20, 175, -760], scale: 1050 },
    { rgb: '255, 182, 66', offset: [460, 130, -640], scale: 920 },
  ];
  for (const cs of cloudSpecs) {
    const tex = glowTexture(`rgba(${cs.rgb},0.42)`, 'rgba(0,0,0,0)');
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.65, depthWrite: false, fog: false,
      blending: THREE.AdditiveBlending,
    }));
    spr.position.set(cs.offset[0], cs.offset[1], cs.offset[2]);
    spr.scale.set(cs.scale * 1.4, cs.scale * 0.85, 1);
    spr.userData.cloudOffset = new THREE.Vector3(cs.offset[0], cs.offset[1], cs.offset[2]);
    skyGroup.add(spr);
  }

  // Milky band ribbon, brighter than v1.
  const bandTex = glowTexture('rgba(190,220,255,0.4)', 'rgba(0,0,0,0)');
  const band = new THREE.Sprite(new THREE.SpriteMaterial({
    map: bandTex, transparent: true, opacity: 0.6, depthWrite: false, fog: false,
  }));
  band.position.set(0, 300, -1700);
  band.scale.set(3600, 420, 1);
  band.material.rotation = 0.35;
  band.userData.cloudOffset = new THREE.Vector3(0, 300, -1700);
  skyGroup.add(band);

  // 2,710 stars in two layers, four tints, seeded positions.
  const layers = [
    { count: 1750, size: 3.2, rMin: 900, rMax: 2100 },
    { count: 960, size: 2.4, rMin: 1000, rMax: 2200 },
  ];
  const tints = [
    new THREE.Color(0xffffff), new THREE.Color(0xa6e7ff),
    new THREE.Color(0xffe7a8), new THREE.Color(0xe6b8ff),
  ];
  for (const L of layers) {
    const pos = new Float32Array(L.count * 3);
    const col = new Float32Array(L.count * 3);
    for (let i = 0; i < L.count; i++) {
      const r = L.rMin + rng() * (L.rMax - L.rMin);
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(2 * rng() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.55 - 120;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
      const tint = tints[i % tints.length];
      col[i * 3] = tint.r; col[i * 3 + 1] = tint.g; col[i * 3 + 2] = tint.b;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size: L.size, sizeAttenuation: false, fog: false, vertexColors: true,
      transparent: true, opacity: 0.95, depthWrite: false,
    });
    skyGroup.add(new THREE.Points(geo, mat));
  }
}

// Keep the sky (dome, clouds, band, stars) centred on the camera so the
// painted nebula always fills the frame, wherever the ship flies.
function centreSkyOnCamera() {
  if (!skyGroup || !camera) return;
  skyGroup.position.set(camera.position.x, 0, camera.position.z);
}

function buildLights() {
  const amb = new THREE.AmbientLight(0x708cd4, 0.95);
  scene.add(amb);
  const hemi = new THREE.HemisphereLight(0xaad8ff, 0x432f7a, 1.35);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff4e0, 1.85);
  sun.position.set(280, 340, 240);
  scene.add(sun);
  const rimCyan = new THREE.DirectionalLight(0x4be2ff, 1.12);
  rimCyan.position.set(-340, 130, -280);
  scene.add(rimCyan);
  const rimViolet = new THREE.DirectionalLight(0xc86eff, 0.58);
  rimViolet.position.set(220, 90, -340);
  scene.add(rimViolet);
}

GW.Art = {
  init(s) {
    S = s;
    const canvas = document.getElementById('game-canvas');
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.24;
    camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 5000);
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x1a2658, 0.00032);
    const rng = mulberry32(1337);
    buildSky(rng);
    buildLights();
    window.addEventListener('resize', () => {
      camera.aspect = window.innerWidth / window.innerHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(window.innerWidth, window.innerHeight);
    });
    this.renderer = renderer;
    this.camera = camera;
    this.scene = scene;
    this.glowTexture = glowTexture;
    this.haloTexture = haloTexture;
    this.rng = mulberry32(90210);
  },

  // Chase camera: 14 units behind, 7 above, looking 20 ahead of the ship.
  // snapCamera places it exactly on the chase point (used for staged shots).
  snapCamera() {
    if (!S || !S.ship || !S.ship.group) return;
    const g = S.ship.group;
    const back = tmpV.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)).multiplyScalar(14);
    camera.position.set(g.position.x + back.x, 7, g.position.z + back.z);
    camera.lookAt(
      g.position.x - Math.sin(g.rotation.y) * 20, 0,
      g.position.z - Math.cos(g.rotation.y) * 20
    );
    centreSkyOnCamera();
  },

  updateCamera() {
    if (!S || !S.ship || !S.ship.group) return;
    const g = S.ship.group;
    const back = tmpV.set(Math.sin(g.rotation.y), 0, Math.cos(g.rotation.y)).multiplyScalar(14);
    const target = new THREE.Vector3(g.position.x + back.x, 7, g.position.z + back.z);
    camera.position.lerp(target, 0.16);
    const look = new THREE.Vector3(
      g.position.x - Math.sin(g.rotation.y) * 20, 0,
      g.position.z - Math.cos(g.rotation.y) * 20
    );
    camera.lookAt(look);
    centreSkyOnCamera();
  },

  // Convert a screen pixel to a point on the y=0 flight plane.
  screenToGround(px, py) {
    const ndc = new THREE.Vector2(
      (px / window.innerWidth) * 2 - 1,
      -(py / window.innerHeight) * 2 + 1
    );
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, camera);
    const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const hit = new THREE.Vector3();
    return ray.ray.intersectPlane(plane, hit) ? hit : null;
  },

  // Explosion: 16-24 glowing particles + a flash sprite, lives ~0.7s.
  explode(pos, color, count, scale) {
    const n = count || 20;
    const geo = new THREE.BufferGeometry();
    const posArr = new Float32Array(n * 3);
    const vels = [];
    for (let i = 0; i < n; i++) {
      posArr[i * 3] = pos.x; posArr[i * 3 + 1] = pos.y; posArr[i * 3 + 2] = pos.z;
      const a = this.rng() * Math.PI * 2;
      const sp = 12 + this.rng() * 26;
      vels.push(new THREE.Vector3(Math.cos(a) * sp, (this.rng() - 0.4) * 14, Math.sin(a) * sp));
    }
    geo.setAttribute('position', new THREE.BufferAttribute(posArr, 3));
    const mat = new THREE.PointsMaterial({
      color, size: (scale || 3) * 1.4, transparent: true, opacity: 1,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    });
    const points = new THREE.Points(geo, mat);
    scene.add(points);
    const flash = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture('rgba(255,255,255,0.95)', 'rgba(255,180,60,0.4)'),
      transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    flash.position.copy(pos);
    flash.scale.set(46, 46, 1);
    scene.add(flash);
    bursts.push({ points, flash, vels, life: 0.7, maxLife: 0.7 });
  },

  updateBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i];
      b.life -= dt;
      if (b.life <= 0) {
        scene.remove(b.points); scene.remove(b.flash);
        b.points.geometry.dispose(); b.points.material.dispose(); b.flash.material.dispose();
        bursts.splice(i, 1);
        continue;
      }
      const attr = b.points.geometry.getAttribute('position');
      for (let j = 0; j < b.vels.length; j++) {
        attr.array[j * 3] += b.vels[j].x * dt;
        attr.array[j * 3 + 1] += b.vels[j].y * dt;
        attr.array[j * 3 + 2] += b.vels[j].z * dt;
        b.vels[j].multiplyScalar(1 - 1.8 * dt);
      }
      attr.needsUpdate = true;
      const k = b.life / b.maxLife;
      b.points.material.opacity = k;
      b.flash.material.opacity = k * 0.9;
      b.flash.scale.set(46 * (1.6 - k * 0.6), 46 * (1.6 - k * 0.6), 1);
    }
  },

  render() { renderer.render(scene, camera); },
};
