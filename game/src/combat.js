// combat.js — bolts, enemy AI (raiders, cruisers, turrets), hits, kills, credits.
import * as THREE from 'three';

const GW = window.GW || (window.GW = {});
let S = null;

function boltMesh(color, big) {
  const m = new THREE.Mesh(
    new THREE.SphereGeometry(big ? 1.6 : 0.9, 8, 6),
    new THREE.MeshBasicMaterial({ color, blending: THREE.AdditiveBlending, transparent: true, opacity: 0.95, depthWrite: false })
  );
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({
    map: GW.Art.glowTexture('rgba(255,255,255,0.9)', 'rgba(0,0,0,0)'),
    color, transparent: true, opacity: 0.8, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  halo.scale.set(big ? 10 : 6, big ? 10 : 6, 1);
  m.add(halo);
  return m;
}

function spawnBolt(list, from, dir, speed, damage, color, pierce, splash, life) {
  const mesh = boltMesh(color, splash > 0 || damage >= 100);
  mesh.position.copy(from);
  GW.Art.scene.add(mesh);
  list.push({ mesh, vel: dir.clone().multiplyScalar(speed), damage, pierce, splash, life, hit: new Set() });
}

function enemiesOf(p) {
  const out = [];
  for (const t of p.turrets) if (t.alive) out.push({ kind: 'turret', ref: t, pos: new THREE.Vector3(t.x, 0, t.z), hp: t.hp });
  for (const r of p.raiders) if (r.alive) out.push({ kind: 'raider', ref: r, pos: r.mesh.position, hp: r.hp });
  for (const c of p.cruisers) if (c.alive) out.push({ kind: 'cruiser', ref: c, pos: c.mesh.position, hp: c.hp });
  return out;
}

GW.Combat = {
  init(s) {
    S = s;
    S.bolts = [];
    S.enemyBolts = [];
  },

  firePlayer() {
    const ship = S.ship;
    const st = GW.Ships.stats(ship);
    const nose = ship.group.position.clone();
    const aim = S.input.aim || nose.clone().add(new THREE.Vector3(0, 0, -10));
    const dir = new THREE.Vector3(aim.x - nose.x, 0, aim.z - nose.z);
    if (dir.lengthSq() < 1) dir.set(0, 0, -1);
    dir.normalize();
    const life = 1.3 * st.rangeMul;
    const spawnAt = (off) => {
      const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar(off);
      const from = nose.clone().addScaledVector(dir, 6).add(side);
      spawnBolt(S.bolts, from, dir, 240, st.damage, ship.def.color, st.pierce, st.splash, life);
    };
    if (st.shots === 2) { spawnAt(-1.6); spawnAt(1.6); } else spawnAt(0);
    GW.Audio.shoot();
  },

  fireDrone(from, target) {
    const dir = target.clone().sub(from);
    dir.y = 0;
    if (dir.lengthSq() < 1) return;
    dir.normalize();
    spawnBolt(S.bolts, from, dir, 240, 8, 0x39e75f, false, 0, 1.0);
  },

  nearestEnemy(pos, maxDist) {
    let best = null;
    let bestD = maxDist * maxDist;
    for (const p of S.planets) {
      for (const e of enemiesOf(p)) {
        const d = e.pos.distanceToSquared(pos);
        if (d < bestD) { bestD = d; best = e.pos.clone(); }
      }
    }
    return best;
  },

  damageEnemy(kind, ref, planet, dmg, hitPos) {
    ref.hp -= dmg;
    if (ref.hp > 0) return;
    ref.alive = false;
    const pos = kind === 'turret'
      ? new THREE.Vector3(ref.x, 0, ref.z)
      : ref.mesh.position.clone();
    GW.Art.scene.remove(ref.mesh);
    GW.Art.explode(pos, 0xff5533, kind === 'cruiser' ? 24 : 18, kind === 'cruiser' ? 4 : 3);
    GW.Audio.explosion();
    const label = kind === 'turret' ? 'Turret' : kind === 'raider' ? 'Raider' : 'Cruiser';
    const reward = kind === 'turret' ? 15 : 25;
    S.credits += reward;
    S.kills += 1;
    GW.Log.add('DESTROYED: ' + label + ' near ' + planet.def.name + '  +' + reward + 'cr');
  },

  update(dt) {
    const ship = S.ship;
    const shipPos = ship.group.position;
    const st = GW.Ships.stats(ship);
    const cloaked = st.cloak && ship.boosting;

    // --- Player bolts ---
    for (let i = S.bolts.length - 1; i >= 0; i--) {
      const b = S.bolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let dead = b.life <= 0;
      if (!dead) {
        for (const p of S.planets) {
          for (const e of enemiesOf(p)) {
            if (b.hit.has(e.ref)) continue;
            const rr = (e.kind === 'cruiser' ? 7 : e.kind === 'raider' ? 4.5 : 4) + 1.5;
            if (e.pos.distanceToSquared(b.mesh.position) < rr * rr) {
              b.hit.add(e.ref);
              this.damageEnemy(e.kind, e.ref, p, b.damage, b.mesh.position);
              if (b.splash > 0) {
                GW.Art.explode(b.mesh.position, 0xffa040, 16, 4);
                for (const e2 of enemiesOf(p)) {
                  if (e2.ref === e.ref) continue;
                  if (e2.pos.distanceToSquared(b.mesh.position) < b.splash * b.splash) {
                    this.damageEnemy(e2.kind, e2.ref, p, b.damage * 0.5, b.mesh.position);
                  }
                }
              }
              if (!b.pierce) { dead = true; }
              break;
            }
          }
          if (dead) break;
        }
      }
      if (dead) {
        GW.Art.scene.remove(b.mesh);
        S.bolts.splice(i, 1);
      }
    }

    // --- Enemy AI + enemy bolts ---
    const esc = S.escalation;
    for (const p of S.planets) {
      // Turrets: static, fire within 170u.
      for (const t of p.turrets) {
        if (!t.alive) continue;
        t.cd -= dt;
        const d2 = (shipPos.x - t.x) ** 2 + (shipPos.z - t.z) ** 2;
        if (t.cd <= 0 && d2 < 170 * 170 && !cloaked) {
          t.cd = 1.6 * (cloaked ? 1.8 : 1);
          this.enemyShot(new THREE.Vector3(t.x, 1, t.z), shipPos, 9 * (1 + 0.1 * (esc - 1)));
        } else if (t.cd <= 0) {
          t.cd = 0.4; // idle re-check
        }
      }
      // Raiders: orbit, chase within 140u, fire within 170u.
      for (const r of p.raiders) {
        if (!r.alive) continue;
        const dx = shipPos.x - r.mesh.position.x;
        const dz = shipPos.z - r.mesh.position.z;
        const d = Math.hypot(dx, dz);
        if (d < 140 && !cloaked) {
          r.state = 'chase';
          const sp = r.speed * (1 + 0.05 * (esc - 1));
          r.mesh.position.x += (dx / d) * sp * dt;
          r.mesh.position.z += (dz / d) * sp * dt;
          r.mesh.rotation.y = Math.atan2(-dx, -dz);
        } else {
          r.state = 'orbit';
          r.angle += dt * (r.speed / r.orbit) * 0.4;
          r.mesh.position.x = p.def.x + Math.cos(r.angle) * r.orbit;
          r.mesh.position.z = p.def.z + Math.sin(r.angle) * r.orbit;
          r.mesh.rotation.y = Math.atan2(
            -(p.def.x + Math.cos(r.angle + 0.1) * r.orbit - r.mesh.position.x),
            -(p.def.z + Math.sin(r.angle + 0.1) * r.orbit - r.mesh.position.z)
          );
        }
        r.cd -= dt;
        if (r.cd <= 0 && d < 170 && !cloaked) {
          r.cd = 1.3 * (cloaked ? 1.8 : 1);
          this.enemyShot(r.mesh.position.clone(), shipPos, 7 * (1 + 0.1 * (esc - 1)));
        }
      }
      // Cruisers: wide patrol, 3-shot spread within 200u.
      for (const c of p.cruisers) {
        if (!c.alive) continue;
        c.angle += dt * (c.speed / c.orbit) * 0.25;
        c.mesh.position.x = p.def.x + Math.cos(c.angle) * c.orbit;
        c.mesh.position.z = p.def.z + Math.sin(c.angle) * c.orbit;
        c.mesh.rotation.y = Math.atan2(
          -(shipPos.x - c.mesh.position.x), -(shipPos.z - c.mesh.position.z)
        );
        c.cd -= dt;
        const d = Math.hypot(shipPos.x - c.mesh.position.x, shipPos.z - c.mesh.position.z);
        if (c.cd <= 0 && d < 200 && !cloaked) {
          c.cd = 2.4 * (cloaked ? 1.8 : 1);
          for (const off of [-0.16, 0, 0.16]) {
            const dir = new THREE.Vector3(shipPos.x - c.mesh.position.x, 0, shipPos.z - c.mesh.position.z).normalize();
            const rot = new THREE.Vector3(dir.x * Math.cos(off) - dir.z * Math.sin(off), 0, dir.x * Math.sin(off) + dir.z * Math.cos(off));
            const from = c.mesh.position.clone().addScaledVector(rot, 6);
            spawnBolt(S.enemyBolts, from, rot, 110, 18 * (1 + 0.1 * (esc - 1)), 0xff3333, false, 0, 2.2);
          }
          GW.Audio.enemyShoot();
        }
      }
    }

    // Enemy bolts move + hit the player.
    for (let i = S.enemyBolts.length - 1; i >= 0; i--) {
      const b = S.enemyBolts[i];
      b.life -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      let dead = b.life <= 0;
      if (!dead && b.mesh.position.distanceToSquared(shipPos) < 42) {
        GW.Ships.takeDamage(b.damage, b.mesh.position);
        GW.Art.explode(b.mesh.position, 0xff3333, 6, 1.4);
        dead = true;
      }
      if (dead) {
        GW.Art.scene.remove(b.mesh);
        S.enemyBolts.splice(i, 1);
      }
    }

    // Planet body collision: push the ship out of the sphere.
    for (const p of S.planets) {
      const dx = shipPos.x - p.def.x;
      const dz = shipPos.z - p.def.z;
      const min = p.def.radius + 5;
      const d2 = dx * dx + dz * dz;
      if (d2 < min * min && d2 > 0.01) {
        const d = Math.sqrt(d2);
        shipPos.x = p.def.x + (dx / d) * min;
        shipPos.z = p.def.z + (dz / d) * min;
        ship.vel.multiplyScalar(0.4);
      }
    }
  },

  enemyShot(from, target, damage) {
    const dir = new THREE.Vector3(target.x - from.x, 0, target.z - from.z);
    if (dir.lengthSq() < 1) return;
    dir.normalize();
    spawnBolt(S.enemyBolts, from, dir, 110, damage, 0xff3333, false, 0, 2.0);
    GW.Audio.enemyShoot();
  },
};
