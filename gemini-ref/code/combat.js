(function () {
  const GW = (window.GW = window.GW || {});

  function buildEnemyMesh(kind) {
    const g = new THREE.Group();
    const isCruiser = kind === 'cruiser';
    const bodyMat = new THREE.MeshStandardMaterial({
      color: isCruiser ? 0xff425c : 0xff7638,
      emissive: isCruiser ? 0x6b0b1d : 0x551806,
      emissiveIntensity: 0.45,
      roughness: 0.35,
      metalness: 0.5
    });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x2a3348, roughness: 0.5, metalness: 0.6 });

    if (isCruiser) {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5.2, 2.4, 11.5), darkMat);
      g.add(hull);
      const prow = new THREE.Mesh(new THREE.ConeGeometry(3.2, 6.2, 6), bodyMat);
      prow.rotation.x = Math.PI / 2;
      prow.position.z = 6.5;
      g.add(prow);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.8, 4.2), bodyMat);
      wing.position.z = -1.2;
      g.add(wing);
    } else {
      const dart = new THREE.Mesh(new THREE.ConeGeometry(2.2, 7.6, 5), bodyMat);
      dart.rotation.x = Math.PI / 2;
      g.add(dart);
      const wing = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.4, 2.4), darkMat);
      wing.position.z = -1.6;
      g.add(wing);
    }
    return g;
  }

  function buildTurretMesh() {
    const g = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(3.2, 4.2, 3.2, 8),
      new THREE.MeshStandardMaterial({ color: 0x3b4966, metalness: 0.65, roughness: 0.35 })
    );
    g.add(base);

    const head = new THREE.Mesh(
      new THREE.SphereGeometry(2.4, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0xff4b3e, emissive: 0x991812, emissiveIntensity: 0.55 })
    );
    head.position.y = 2.0;
    g.add(head);

    const gun = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.55, 5.2, 8),
      new THREE.MeshStandardMaterial({ color: 0xffc16b, metalness: 0.7 })
    );
    gun.rotation.x = Math.PI / 2;
    gun.position.set(0, 2.0, 2.8);
    g.add(gun);

    return g;
  }

  function spawnEnemy(scene, state, planet, kind, angleOffset) {
    const isCruiser = kind === 'cruiser';
    const mesh = buildEnemyMesh(kind);
    const orbitDist = planet.radius + (isCruiser ? 64 : 52);
    mesh.position.set(
      planet.x + Math.cos(angleOffset) * orbitDist,
      0,
      planet.z + Math.sin(angleOffset) * orbitDist
    );
    scene.add(mesh);

    state.enemies.push({
      kind,
      planetId: planet.id,
      homeX: planet.x,
      homeZ: planet.z,
      orbitDist,
      orbitAngle: angleOffset,
      mesh,
      hp: isCruiser ? 115 : 46,
      maxHp: isCruiser ? 115 : 46,
      speed: isCruiser ? 38 : 56,
      fireCd: 0.8 + Math.random() * 0.8,
      stunTimer: 0,
      credits: isCruiser ? 120 : 55
    });
  }

  function spawnTurret(scene, state, planet, angle) {
    const mesh = buildTurretMesh();
    const r = planet.radius + 19;
    mesh.position.set(planet.x + Math.cos(angle) * r, 0, planet.z + Math.sin(angle) * r);
    scene.add(mesh);
    state.turrets.push({
      planetId: planet.id,
      mesh,
      hp: 65 + planet.tier * 18,
      maxHp: 65 + planet.tier * 18,
      fireCd: 1.0 + Math.random(),
      stunTimer: 0,
      credits: 70
    });
  }

  function spawnInitialDefenses(scene, state) {
    for (const e of state.enemies) scene.remove(e.mesh);
    for (const t of state.turrets) scene.remove(t.mesh);
    for (const pr of state.projectiles) scene.remove(pr.mesh);
    for (const d of state.drones) scene.remove(d.mesh);
    state.enemies = [];
    state.turrets = [];
    state.projectiles = [];
    state.drones = [];

    for (const pl of state.planets) {
      for (let i = 0; i < pl.turrets; i++) {
        spawnTurret(scene, state, pl, (i / pl.turrets) * Math.PI * 2);
      }
      for (let i = 0; i < pl.raiders; i++) {
        spawnEnemy(scene, state, pl, 'raider', (i / Math.max(1, pl.raiders)) * Math.PI * 2 + 0.4);
      }
      for (let i = 0; i < pl.cruisers; i++) {
        spawnEnemy(scene, state, pl, 'cruiser', i * Math.PI + 1.0);
      }
    }
  }

  function spawnEscalationWave(scene, state, tier) {
    for (const pl of state.planets) {
      if (pl.owner === 'allied') continue;
      spawnEnemy(scene, state, pl, tier >= 2 ? 'cruiser' : 'raider', Math.random() * Math.PI * 2);
    }
  }

  function spawnDrone(scene, state) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.7, 0),
      new THREE.MeshStandardMaterial({ color: 0x34f59a, emissive: 0x199e5f, emissiveIntensity: 0.65 })
    );
    scene.add(mesh);
    state.drones.push({
      mesh,
      angle: state.drones.length * 2.1,
      fireCd: 0.5
    });
  }

  function spawnProjectile(scene, state, opts) {
    const isRail = !!opts.rail;
    const geo = isRail
      ? new THREE.CylinderGeometry(0.42, 0.42, 12, 6)
      : new THREE.SphereGeometry(opts.radius || 0.72, 6, 6);
    if (isRail) geo.rotateX(Math.PI / 2);

    const mat = new THREE.MeshBasicMaterial({ color: opts.color });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(opts.pos);
    mesh.rotation.y = Math.atan2(opts.dir.x, opts.dir.z);
    scene.add(mesh);

    state.projectiles.push({
      mesh,
      vel: opts.dir.clone().multiplyScalar(opts.speed),
      fromPlayer: !!opts.fromPlayer,
      damage: opts.damage,
      life: opts.range / opts.speed,
      splash: opts.splash || 0,
      pierce: !!opts.pierce,
      hitIds: []
    });
  }

  function firePlayerWeapon(scene, state, silent) {
    const p = state.player;
    if (!p || p.fireCd > 0) return;

    p.fireCd = p.spec.fireRate;
    p.timeSinceFire = 0;

    const fwd = new THREE.Vector3(Math.sin(p.mesh.rotation.y), 0, Math.cos(p.mesh.rotation.y));
    const right = new THREE.Vector3(fwd.z, 0, -fwd.x);

    let dmg = p.spec.damage;
    let speed = p.spec.projSpeed;
    let range = p.spec.range;
    let splash = 0;
    let pierce = p.hasAttachment('piercing_rounds');
    let isRail = p.hasAttachment('railgun');

    if (p.hasAttachment('twin_lance')) speed *= 1.2;
    if (p.hasAttachment('siege_cannon')) { dmg *= 1.65; splash = 28; }
    if (isRail) { dmg *= 1.5; range += 140; speed *= 1.3; }

    if (!silent) GW.Audio.playLaser(p.spec.id);

    if (p.hasAttachment('twin_lance')) {
      [-2.1, 2.1].forEach((offset) => {
        const origin = p.mesh.position.clone().addScaledVector(fwd, 5.5).addScaledVector(right, offset);
        spawnProjectile(scene, state, {
          pos: origin, dir: fwd, speed, range, damage: dmg, fromPlayer: true,
          color: 0x66f7ff, radius: 0.72, splash, pierce, rail: isRail
        });
      });
    } else {
      const origin = p.mesh.position.clone().addScaledVector(fwd, 6.2);
      spawnProjectile(scene, state, {
        pos: origin, dir: fwd, speed, range, damage: dmg, fromPlayer: true,
        color: isRail ? 0xfff380 : p.spec.colorHex,
        radius: p.spec.id === 'dreadnought' ? 1.15 : 0.8,
        splash, pierce, rail: isRail
      });
    }
  }

  function damagePlayer(scene, state, amount, onLose) {
    const p = state.player;
    if (!p) return;
    let dmg = amount;
    if (p.hasAttachment('flak_shield')) dmg *= 0.65;
    p.hp = Math.max(0, p.hp - dmg);
    GW.Audio.playHit();

    if (p.hp <= 0 && onLose) {
      GW.Art.spawnExplosion(scene, state, p.mesh.position, p.spec.colorHex, 32, 65);
      onLose('Warship hull destroyed in combat.');
    }
  }

  function destroyEnemy(scene, state, idx) {
    const e = state.enemies[idx];
    GW.Art.spawnExplosion(scene, state, e.mesh.position, 0xff6b4a, 18, 45);
    GW.Audio.playExplosion(e.kind === 'cruiser');
    scene.remove(e.mesh);
    state.enemies.splice(idx, 1);
    state.kills += 1;
    state.credits += e.credits;
    GW.Log.add('KILL', 'Destroyed ' + (e.kind === 'cruiser' ? 'Heavy Cruiser' : 'Patrol Raider') + ' (+' + e.credits + ' Cr).', 'kill');
  }

  function destroyTurret(scene, state, idx) {
    const t = state.turrets[idx];
    GW.Art.spawnExplosion(scene, state, t.mesh.position, 0xff4b3e, 20, 48);
    GW.Audio.playExplosion(true);
    scene.remove(t.mesh);
    state.turrets.splice(idx, 1);
    state.kills += 1;
    state.credits += t.credits;

    const pl = state.planets.find((p) => p.id === t.planetId);
    if (pl) {
      pl.turretsAlive = Math.max(0, pl.turretsAlive - 1);
      if (pl.turretsAlive === 0 && !pl.shieldDown) {
        pl.shieldDown = true;
        GW.Log.add('CAPTURE', pl.name + ' shields DOWN! Enter orbit to capture.', 'capture');
        GW.Hud.showBanner(pl.name.toUpperCase() + ' SHIELDS DOWN — CAPTURE NOW', 'capture', 2.4);
      } else {
        GW.Log.add('KILL', pl.name + ' turret destroyed (' + pl.turretsAlive + ' left).', 'kill');
      }
    }
  }

  function updateCombat(scene, state, dt, onLose) {
    const p = state.player;
    if (!p) return;
    const pPos = p.mesh.position;

    if (state.mouseDown) {
      firePlayerWeapon(scene, state, false);
    }

    const cloaked = p.hasAttachment('cloak_field') && (p.boostActive || p.timeSinceFire > 1.0);

    // Update carrier drones
    for (const d of state.drones) {
      d.angle += dt * 2.4;
      d.mesh.position.set(pPos.x + Math.cos(d.angle) * 11, 2.4, pPos.z + Math.sin(d.angle) * 11);
      d.mesh.rotation.y += dt * 3;
      d.fireCd = Math.max(0, d.fireCd - dt);
      if (d.fireCd <= 0) {
        let best = null;
        let bestD = 190;
        for (const e of state.enemies) {
          const dist = e.mesh.position.distanceTo(d.mesh.position);
          if (dist < bestD) { bestD = dist; best = e; }
        }
        if (!best) {
          for (const t of state.turrets) {
            const dist = t.mesh.position.distanceTo(d.mesh.position);
            if (dist < bestD) { bestD = dist; best = t; }
          }
        }
        if (best) {
          d.fireCd = 0.55;
          const dir = best.mesh.position.clone().sub(d.mesh.position).setY(0).normalize();
          spawnProjectile(scene, state, {
            pos: d.mesh.position.clone(), dir, speed: 240, range: 200,
            damage: 11, fromPlayer: true, color: 0x34f59a, radius: 0.55
          });
        }
      }
    }

    // Update turrets
    for (const t of state.turrets) {
      if (t.stunTimer > 0) { t.stunTimer -= dt; continue; }
      const d = t.mesh.position.distanceTo(pPos);
      const maxAggro = cloaked ? 115 : 225;
      if (d < maxAggro) {
        const dir = pPos.clone().sub(t.mesh.position).setY(0).normalize();
        t.mesh.rotation.y = Math.atan2(dir.x, dir.z);
        t.fireCd -= dt;
        if (t.fireCd <= 0) {
          t.fireCd = 1.45;
          if (cloaked && Math.random() < 0.55) continue;
          spawnProjectile(scene, state, {
            pos: t.mesh.position.clone().setY(2), dir, speed: 155, range: 245,
            damage: 13, fromPlayer: false, color: 0xff4b3e, radius: 0.9
          });
        }
      }
    }

    // Update enemy patrols
    for (const e of state.enemies) {
      if (e.stunTimer > 0) { e.stunTimer -= dt; continue; }
      const dToPlayer = e.mesh.position.distanceTo(pPos);
      const aggroR = cloaked ? 130 : 250;

      let goalX, goalZ;
      if (dToPlayer < aggroR) {
        goalX = pPos.x;
        goalZ = pPos.z;
      } else {
        e.orbitAngle += dt * 0.45;
        goalX = e.homeX + Math.cos(e.orbitAngle) * e.orbitDist;
        goalZ = e.homeZ + Math.sin(e.orbitAngle) * e.orbitDist;
      }

      const dx = goalX - e.mesh.position.x;
      const dz = goalZ - e.mesh.position.z;
      const distGoal = Math.hypot(dx, dz);
      if (distGoal > 12) {
        const moveStep = (dToPlayer < 45 ? e.speed * 0.45 : e.speed) * dt;
        e.mesh.position.x += (dx / distGoal) * moveStep;
        e.mesh.position.z += (dz / distGoal) * moveStep;
        e.mesh.rotation.y = Math.atan2(dx, dz);
      }

      e.fireCd -= dt;
      if (dToPlayer < (cloaked ? 120 : 210) && e.fireCd <= 0) {
        e.fireCd = e.kind === 'cruiser' ? 1.15 : 1.55;
        if (cloaked && Math.random() < 0.55) continue;
        const dir = pPos.clone().sub(e.mesh.position).setY(0).normalize();
        spawnProjectile(scene, state, {
          pos: e.mesh.position.clone(), dir, speed: 165, range: 230,
          damage: e.kind === 'cruiser' ? 15 : 9, fromPlayer: false, color: 0xff6238, radius: 0.82
        });
      }
    }

    // Update projectiles
    for (let i = state.projectiles.length - 1; i >= 0; i--) {
      const pr = state.projectiles[i];
      pr.life -= dt;
      pr.mesh.position.addScaledVector(pr.vel, dt);

      if (pr.life <= 0) {
        scene.remove(pr.mesh);
        state.projectiles.splice(i, 1);
        continue;
      }

      if (!pr.fromPlayer) {
        if (p.hasAttachment('flak_shield') && pr.mesh.position.distanceTo(pPos) < 16 && Math.random() < 0.45) {
          GW.Art.spawnExplosion(scene, state, pr.mesh.position, 0xffaa3b, 4, 18);
          scene.remove(pr.mesh);
          state.projectiles.splice(i, 1);
          continue;
        }
        if (pr.mesh.position.distanceTo(pPos) < 6.2) {
          GW.Art.spawnExplosion(scene, state, pr.mesh.position, 0xff4b3e, 6, 22);
          scene.remove(pr.mesh);
          state.projectiles.splice(i, 1);
          damagePlayer(scene, state, pr.damage, onLose);
        }
        continue;
      }

      // Player bolt hitting enemies & turrets
      let removed = false;
      for (let ei = state.enemies.length - 1; ei >= 0; ei--) {
        const e = state.enemies[ei];
        if (pr.hitIds.includes(e)) continue;
        const hitR = e.kind === 'cruiser' ? 7.5 : 5.4;
        if (pr.mesh.position.distanceTo(e.mesh.position) < hitR) {
          e.hp -= pr.damage;
          pr.hitIds.push(e);
          GW.Art.spawnExplosion(scene, state, pr.mesh.position, 0xffd447, 5, 20);
          if (pr.splash > 0) {
            for (let oe = state.enemies.length - 1; oe >= 0; oe--) {
              if (oe !== ei && state.enemies[oe].mesh.position.distanceTo(pr.mesh.position) <= pr.splash) {
                state.enemies[oe].hp -= pr.damage * 0.5;
                if (state.enemies[oe].hp <= 0) destroyEnemy(scene, state, oe);
              }
            }
          }
          if (e.hp <= 0) destroyEnemy(scene, state, ei);
          if (!pr.pierce) {
            scene.remove(pr.mesh);
            state.projectiles.splice(i, 1);
            removed = true;
            break;
          }
        }
      }
      if (removed) continue;

      for (let ti = state.turrets.length - 1; ti >= 0; ti--) {
        const t = state.turrets[ti];
        if (pr.hitIds.includes(t)) continue;
        if (pr.mesh.position.distanceTo(t.mesh.position) < 6.2) {
          t.hp -= pr.damage;
          pr.hitIds.push(t);
          GW.Art.spawnExplosion(scene, state, pr.mesh.position, 0xff9d3b, 5, 20);
          if (t.hp <= 0) destroyTurret(scene, state, ti);
          if (!pr.pierce) {
            scene.remove(pr.mesh);
            state.projectiles.splice(i, 1);
            break;
          }
        }
      }
    }
  }

  GW.Combat = {
    spawnInitialDefenses,
    spawnEscalationWave,
    spawnDrone,
    firePlayerWeapon,
    spawnProjectile,
    updateCombat,
    damagePlayer
  };
})();