// scan.js — Space: an expanding cyan ring that reveals crates, planets and
// enemies inside the scan radius and pings the log.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;
let ring = null;
let active = false;
let radius = 0;
let maxRadius = 0;

GW.Scan = {
  BASE_RADIUS: 260,
  init(s) {
    S = s;
    ring = new THREE.Mesh(
      new THREE.RingGeometry(0.94, 1, 72),
      new THREE.MeshBasicMaterial({
        color: 0x33e0ff, transparent: true, opacity: 0.85,
        side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending,
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.visible = false;
    GW.Art.scene.add(ring);
  },

  fire() {
    if (active || S.mode !== 'playing') return;
    const st = GW.Ships.stats(S.ship);
    active = true;
    radius = 6;
    maxRadius = this.BASE_RADIUS * st.scanMul;
    ring.visible = true;
    GW.Audio.scan();
    // Reveal everything the ring passes over.
    for (const c of S.crates) {
      if (c.opened) continue;
      const d = Math.hypot(c.x - S.ship.group.position.x, c.z - S.ship.group.position.z);
      if (d <= maxRadius) { c.revealed = true; c.group.visible = true; }
    }
    const near = [];
    for (const p of S.planets) {
      const d = Math.hypot(p.def.x - S.ship.group.position.x, p.def.z - S.ship.group.position.z);
      if (d <= maxRadius + p.def.radius) near.push(p.def.name);
    }
    if (st.scanMul > 1) GW.Attachments.revealAll();
    GW.Log.add('SCAN: ' + (near.length ? near.join(', ') + ' located' : 'no planets in range')
      + ' — ' + S.crates.filter(c => c.revealed && !c.opened).length + ' crates known');
  },

  update(dt) {
    if (!active) return;
    radius += dt * 340;
    const p = S.ship.group.position;
    ring.position.set(p.x, 0.6, p.z);
    ring.scale.set(radius, radius, 1);
    ring.material.opacity = Math.max(0, 0.85 * (1 - radius / maxRadius));
    if (radius >= maxRadius) {
      active = false;
      ring.visible = false;
    }
  },
};
