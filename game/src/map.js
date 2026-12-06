// map.js — the sector map overlay (M): the whole Reach on one 2D canvas.
// Click a planet to set a dotted-line waypoint (also drawn in 3D).
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;
let canvas = null;
let infoEl = null;
let wayLine = null;

// World bounds the map covers.
const MIN_X = -640, MAX_X = 700, MIN_Z = -620, MAX_Z = 480;

GW.Map = {
  open: false,

  init(s) {
    S = s;
    canvas = document.getElementById('map-canvas');
    infoEl = document.getElementById('map-info');
    canvas.addEventListener('click', (e) => this.onClick(e));
    // Dotted waypoint line in 3D, updated every frame while set.
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
    wayLine = new THREE.Line(geo, new THREE.LineDashedMaterial({
      color: 0xffd447, dashSize: 8, gapSize: 6, transparent: true, opacity: 0.9,
    }));
    wayLine.visible = false;
    wayLine.frustumCulled = false;
    GW.Art.scene.add(wayLine);
  },

  toggle() {
    if (S.mode === 'playing') this.show();
    else if (S.mode === 'map') this.hide();
  },

  show() {
    this.open = true;
    S.mode = 'map';
    document.getElementById('map-screen').classList.remove('hidden');
    document.getElementById('hint').style.visibility = 'hidden';
    this.draw();
  },

  hide() {
    this.open = false;
    if (S.mode === 'map') S.mode = 'playing';
    document.getElementById('map-screen').classList.add('hidden');
    document.getElementById('hint').style.visibility = 'visible';
  },

  toMap(x, z) {
    const px = ((x - MIN_X) / (MAX_X - MIN_X)) * canvas.width;
    const py = ((z - MIN_Z) / (MAX_Z - MIN_Z)) * canvas.height;
    return [px, py];
  },

  toWorld(px, py) {
    const x = MIN_X + (px / canvas.width) * (MAX_X - MIN_X);
    const z = MIN_Z + (py / canvas.height) * (MAX_Z - MIN_Z);
    return [x, z];
  },

  draw() {
    const g = canvas.getContext('2d');
    g.clearRect(0, 0, canvas.width, canvas.height);
    // Faint grid.
    g.strokeStyle = 'rgba(90,160,255,0.12)';
    g.lineWidth = 1;
    for (let x = 0; x < canvas.width; x += 46) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, canvas.height); g.stroke(); }
    for (let y = 0; y < canvas.height; y += 46) { g.beginPath(); g.moveTo(0, y); g.lineTo(canvas.width, y); g.stroke(); }
    // Fuel pods (green diamonds) and crates (gold diamonds).
    for (const pod of S.pods) {
      if (pod.taken) continue;
      const [x, y] = this.toMap(pod.x, pod.z);
      g.fillStyle = '#2aff7a';
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-4, -4, 8, 8); g.restore();
    }
    for (const c of S.crates) {
      if (!c.revealed || c.opened) continue;
      const [x, y] = this.toMap(c.x, c.z);
      g.fillStyle = '#ffd447';
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-5, -5, 10, 10); g.restore();
    }
    // Enemies (red dots).
    g.fillStyle = '#ff3333';
    for (const p of S.planets) {
      for (const r of p.raiders) {
        if (!r.alive) continue;
        const [x, y] = this.toMap(r.mesh.position.x, r.mesh.position.z);
        g.fillRect(x - 2, y - 2, 4, 4);
      }
      for (const cr of p.cruisers) {
        if (!cr.alive) continue;
        const [x, y] = this.toMap(cr.mesh.position.x, cr.mesh.position.z);
        g.fillRect(x - 2.5, y - 2.5, 5, 5);
      }
    }
    // Dotted line from the player to the waypoint.
    if (S.waypoint) {
      const [x1, y1] = this.toMap(S.ship.group.position.x, S.ship.group.position.z);
      const [x2, y2] = this.toMap(S.waypoint.def.x, S.waypoint.def.z);
      g.strokeStyle = '#ffd447';
      g.setLineDash([7, 6]);
      g.lineWidth = 2;
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.setLineDash([]);
    }
    // Planets: labelled circles (green = captured, red = hostile).
    for (const p of S.planets) {
      const [x, y] = this.toMap(p.def.x, p.def.z);
      const r = Math.max(13, p.def.radius * 0.42);
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2);
      g.fillStyle = p.captured ? 'rgba(57,231,95,0.85)' : 'rgba(255,70,70,0.8)';
      g.fill();
      g.lineWidth = S.waypoint === p ? 3 : 1.5;
      g.strokeStyle = S.waypoint === p ? '#ffd447' : 'rgba(255,255,255,0.7)';
      g.stroke();
      g.fillStyle = '#ffffff';
      g.font = 'bold 15px Segoe UI, sans-serif';
      g.textAlign = 'center';
      g.fillText(p.def.name.toUpperCase(), x, y - r - 8);
      g.font = '12px Segoe UI, sans-serif';
      g.fillStyle = '#9fd8ff';
      g.fillText('TIER ' + p.def.tier + ' · ' + p.def.credits + ' cr · '
        + Math.round(Math.hypot(p.def.x - S.ship.group.position.x, p.def.z - S.ship.group.position.z)) + 'u',
        x, y + r + 16);
    }
    // Player (white triangle).
    const [px, py] = this.toMap(S.ship.group.position.x, S.ship.group.position.z);
    g.fillStyle = '#ffffff';
    g.save();
    g.translate(px, py);
    g.rotate(-S.ship.heading);
    g.beginPath(); g.moveTo(0, -9); g.lineTo(7, 8); g.lineTo(-7, 8); g.closePath(); g.fill();
    g.restore();
    // Waypoint readout.
    if (S.waypoint) {
      const w = S.waypoint;
      const d = Math.round(Math.hypot(w.def.x - S.ship.group.position.x, w.def.z - S.ship.group.position.z));
      infoEl.textContent = 'TARGET: ' + w.def.name.toUpperCase() + ' — tier ' + w.def.tier
        + ' — ' + w.def.credits + ' cr — ' + d + 'u — ' + (w.captured ? 'CAPTURED' : GW.Planets.defendersAlive(w) + ' defenders remain');
    }
  },

  onClick(e) {
    const rect = canvas.getBoundingClientRect();
    const px = (e.clientX - rect.left) * (canvas.width / rect.width);
    const py = (e.clientY - rect.top) * (canvas.height / rect.height);
    let best = null;
    let bestD = 1e9;
    for (const p of S.planets) {
      const [x, y] = this.toMap(p.def.x, p.def.z);
      const d = (px - x) ** 2 + (py - y) ** 2;
      if (d < bestD) { bestD = d; best = p; }
    }
    if (best && bestD < 60 * 60) {
      S.waypoint = best;
      GW.Log.add('WAYPOINT SET: ' + best.def.name.toUpperCase());
      GW.Audio.click();
      this.draw();
    }
  },

  update() {
    if (!S.waypoint || !S.ship) {
      wayLine.visible = false;
      return;
    }
    wayLine.visible = true;
    const attr = wayLine.geometry.getAttribute('position');
    attr.array[0] = S.ship.group.position.x; attr.array[1] = 1; attr.array[2] = S.ship.group.position.z;
    attr.array[3] = S.waypoint.def.x; attr.array[4] = 1; attr.array[5] = S.waypoint.def.z;
    attr.needsUpdate = true;
    wayLine.computeLineDistances();
  },
};
