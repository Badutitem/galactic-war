// attachments.js — glowing crates floating in space. Each crate holds one
// attachment for ONE ship variant; only the matching ship can pick it up.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;

// Fixed crate spots: two per ship, spread across the Reach.
const CRATE_SPOTS = [
  { ship: 'interceptor', att: 'twin', x: 30, z: -320 },
  { ship: 'interceptor', att: 'afterburner', x: -300, z: -120 },
  { ship: 'dreadnought', att: 'siege', x: 430, z: -260 },
  { ship: 'dreadnought', att: 'flak', x: -60, z: -520 },
  { ship: 'carrier', att: 'drones', x: 250, z: 180 },
  { ship: 'carrier', att: 'repair', x: -460, z: 240 },
  { ship: 'phantom', att: 'cloak', x: -140, z: 330 },
  { ship: 'phantom', att: 'scanpulse', x: 620, z: -40 },
  { ship: 'artillery', att: 'railgun', x: 60, z: 420 },
  { ship: 'artillery', att: 'piercing', x: -560, z: -320 },
];

GW.Attachments = {
  init(s) {
    S = s;
    S.crates = CRATE_SPOTS.map((spot) => {
      const def = GW.Ships.byId(spot.ship).attachments.find(a => a.id === spot.att);
      const group = new THREE.Group();
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(4.4, 4.4, 4.4),
        new THREE.MeshStandardMaterial({
          color: 0xffd447, emissive: 0xaa7700, emissiveIntensity: 0.7,
          roughness: 0.35, metalness: 0.6,
        })
      );
      const edge = new THREE.Mesh(
        new THREE.BoxGeometry(5, 5, 5),
        new THREE.MeshBasicMaterial({ color: 0xffe9a0, wireframe: true, transparent: true, opacity: 0.8 })
      );
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: GW.Art.glowTexture('rgba(255,220,110,0.9)', 'rgba(0,0,0,0)'),
        transparent: true, opacity: 0.75, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      halo.scale.set(14, 14, 1);
      group.add(box); group.add(edge); group.add(halo);
      group.position.set(spot.x, 0, spot.z);
      group.userData = { box, halo };
      group.visible = false; // hidden until revealed by scan or proximity
      GW.Art.scene.add(group);
      return {
        ship: spot.ship, att: spot.att, def, x: spot.x, z: spot.z,
        group, revealed: false, opened: false,
      };
    });
  },

  revealAll() {
    for (const c of S.crates) {
      if (!c.opened) { c.revealed = true; c.group.visible = true; }
    }
  },

  update(dt) {
    const px = S.ship.group.position.x;
    const pz = S.ship.group.position.z;
    for (const c of S.crates) {
      if (c.opened) continue;
      c.group.userData.box.rotation.y += dt * 0.9;
      c.group.position.y = Math.sin(S.time * 1.4 + c.x * 0.05) * 1.4;
      // Proximity reveals a crate even without scanning.
      if (!c.revealed) {
        const dx = px - c.x, dz = pz - c.z;
        if (dx * dx + dz * dz < 150 * 150) {
          c.revealed = true;
          c.group.visible = true;
          GW.Log.add('CONTACT: unidentified crate — ' + Math.round(Math.hypot(dx, dz)) + 'u');
        }
      }
      if (!c.revealed) continue;
      const dx = px - c.x, dz = pz - c.z;
      if (dx * dx + dz * dz < 64) {
        if (c.ship === S.ship.def.id) {
          c.opened = true;
          c.group.visible = false;
          S.ship.attachments.add(c.att);
          if (c.att === 'drones') GW.Ships.addDrones();
          GW.Log.add('ATTACHMENT ACQUIRED: ' + c.def.name.toUpperCase() + ' — ' + c.def.desc);
          GW.HUD.banner('ATTACHMENT ACQUIRED: ' + c.def.name.toUpperCase(), 2600);
          GW.Audio.pickup();
          GW.Art.explode(new THREE.Vector3(c.x, 0, c.z), 0xffd447, 18, 3);
        } else {
          // Wrong ship: refuse, with a cooldown so the log is not spammed.
          if (!c.refuseCd || S.time - c.refuseCd > 3) {
            c.refuseCd = S.time;
            GW.Log.add('CRATE REFUSED: ' + c.def.name.toUpperCase() + ' — NOT FOR YOUR SHIP (' + GW.Ships.byId(c.ship).name.toUpperCase() + ' only)');
            GW.Audio.click();
          }
        }
      }
    }
  },
};
