// art.js — renderer, chase camera, painted nebula sky, stars, particle bursts.
// Owns the THREE scene. Every other system adds its meshes to GW.Art.scene.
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

let S = null;
let renderer = null;
let camera = null;
let scene = null;
const bursts = [];
const tmpV = new THREE.Vector3();

function buildSky(rng) {
  // Deep blue-violet gradient dome (never flat black).
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(2400, 24, 16),
    new THREE.MeshBasicMaterial({
      side: THREE.BackSide,
      map: (() => {
        const c = document.createElement('canvas');
        c.width = 4; c.height = 256;
        const g = c.getContext('2d');
        const grad = g.createLinearGradient(0, 0, 0, 256);
        grad.addColorStop(0, '#0a1030');
        grad.addColorStop(0.45, '#1b1445');
        grad.addColorStop(0.75, '#2a1a52');
        grad.addColorStop(1, '#0d0a26');
        g.fillStyle = grad;
        g.fillRect(0, 0, 4, 256);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
      fog: false,
    })
  );
  scene.add(dome);

  // Three large soft colour blobs: cyan, magenta, gold.
  const blobCols = ['rgba(34,230,255,0.55)', 'rgba(255,90,200,0.45)', 'rgba(255,200,80,0.5)'];
  const blobPos = [[-900, -260, -1400], [700, 180, -1500], [150, -420, 1300]];
  for (let i = 0; i < 3; i++) {
    const tex = glowTexture(blobCols[i], 'rgba(0,0,0,0)');
    const spr = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: 0.65, depthWrite: false, fog: false,
    }));
    spr.position.set(blobPos[i][0], blobPos[i][1], blobPos[i][2]);
    spr.scale.set(1500, 900, 1);
    scene.add(spr);
  }

  // Milky band: a long faint tilted ribbon of stars and haze.
  const bandTex = glowTexture('rgba(190,220,255,0.35)', 'rgba(0,0,0,0)');
  const band = new THREE.Sprite(new THREE.SpriteMaterial({
    map: bandTex, transparent: true, opacity: 0.55, depthWrite: false, fog: false,
  }));
  band.position.set(0, 300, -1700);
  band.scale.set(3600, 420, 1);
  band.material.rotation = 0.35;
  scene.add(band);

  // 2,500+ stars in two layers: near small dim, far bright.
  const layers = [
    { count: 1900, size: 1.6, rMin: 900, rMax: 2100 },
    { count: 800, size: 2.8, rMin: 1000, rMax: 2200 },
  ];
  for (const L of layers) {
    const pos = new Float32Array(L.count * 3);
    for (let i = 0; i < L.count; i++) {
      const r = L.rMin + rng() * (L.rMax - L.rMin);
      const th = rng() * Math.PI * 2;
      const ph = Math.acos(2 * rng() - 1);
      pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
      pos[i * 3 + 1] = Math.abs(r * Math.cos(ph)) * 0.55 - 120;
      pos[i * 3 + 2] = r * Math.sin(ph) * Math.sin(th);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({
      color: 0xdfeaff, size: L.size, sizeAttenuation: false, fog: false,
      transparent: true, opacity: 0.95, depthWrite: false,
    });
    scene.add(new THREE.Points(geo, mat));
  }
}

function buildLights() {
  const amb = new THREE.AmbientLight(0x8899cc, 0.85);
  scene.add(amb);
  const sun = new THREE.DirectionalLight(0xfff2d0, 1.6);
  sun.position.set(300, 500, 200);
  scene.add(sun);
  const rim = new THREE.DirectionalLight(0x4488ff, 0.7);
  rim.position.set(-400, -200, -300);
  scene.add(rim);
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
    renderer.toneMappingExposure = 1.15;
    camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 5000);
    scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x0a0e24, 0.00045);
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
