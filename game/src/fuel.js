// fuel.js — War Fuel: burns on thrust/boost, refuels at captured planets and pods.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;
let warnedAt = -10;

const POD_SPOTS = [
  [60, -60], [-90, -300], [260, -330], [-260, -180], [420, -120],
  [-40, 180], [180, 240], [-520, -60], [640, 260], [40, -560],
];

GW.Fuel = {
  MAX: 100,
  THRUST_BURN: 2.2,
  BOOST_BURN: 6.5,
  PLANET_REFUEL: 30,
  POD_REFUEL: 40,

  init(s) {
    S = s;
    warnedAt = -10;
    // 10 glowing green fuel pods scattered through the Reach.
    S.pods = POD_SPOTS.map(([x, z]) => {
      const group = new THREE.Group();
      const core = new THREE.Mesh(
        new THREE.OctahedronGeometry(3.2),
        new THREE.MeshStandardMaterial({ color: 0x2aff7a, emissive: 0x1fd465, emissiveIntensity: 1.4, roughness: 0.3 })
      );
      const halo = new THREE.Sprite(new THREE.SpriteMaterial({
        map: GW.Art.glowTexture('rgba(80,255,140,0.8)', 'rgba(0,0,0,0)'),
        transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending,
      }));
      halo.scale.set(13, 13, 1);
      group.add(core); group.add(halo);
      group.position.set(x, 0, z);
      group.userData = { spin: core, halo };
      GW.Art.scene.add(group);
      return { x, z, group, taken: false };
    });
  },

  burn(amount) {
    S.fuel = Math.max(0, S.fuel - amount);
    if (S.fuel <= 0 && S.time - warnedAt > 4) {
      warnedAt = S.time;
      GW.Log.add('FUEL CRITICAL — FIND A POD');
      GW.Audio.alarm();
    }
  },

  add(amount) {
    S.fuel = Math.min(this.MAX, S.fuel + amount);
  },

  update(dt) {
    for (const pod of S.pods) {
      if (pod.taken) continue;
      pod.group.userData.spin.rotation.y += dt * 1.4;
      pod.group.position.y = Math.sin(S.time * 1.6 + pod.x) * 1.2;
      const dx = S.ship.group.position.x - pod.x;
      const dz = S.ship.group.position.z - pod.z;
      if (dx * dx + dz * dz < 64) {
        pod.taken = true;
        pod.group.visible = false;
        this.add(this.POD_REFUEL);
        GW.Log.add('FUEL POD +40 — WAR FUEL ' + Math.round(S.fuel));
        GW.Audio.pickup();
      }
    }
  },
};
