(function () {
  const GW = (window.GW = window.GW || {});

  const VARIANTS = {
    interceptor: {
      id: 'interceptor',
      name: 'Interceptor',
      role: 'Swift Strike',
      colorHex: 0x22e6ff,
      accentHex: 0xffffff,
      colorCss: '#22e6ff',
      maxHp: 90,
      speed: 78,
      boostMult: 1.55,
      fuelBurn: 0.72,
      fireRate: 0.16,
      damage: 15,
      range: 265,
      projSpeed: 290,
      scanRadius: 175,
      attachments: ['twin_lance', 'afterburner'],
      blurb: 'Fast, agile, fuel-efficient. Crates: Twin Lance, Afterburner.'
    },
    dreadnought: {
      id: 'dreadnought',
      name: 'Dreadnought',
      role: 'Heavy Bruiser',
      colorHex: 0xff4b3e,
      accentHex: 0x5c6b7a,
      colorCss: '#ff4b3e',
      maxHp: 220,
      speed: 44,
      boostMult: 1.42,
      fuelBurn: 1.42,
      fireRate: 0.34,
      damage: 34,
      range: 245,
      projSpeed: 225,
      scanRadius: 150,
      attachments: ['siege_cannon', 'flak_shield'],
      blurb: 'Thick armor, heavy cannons, fuel-hungry. Crates: Siege Cannon, Flak Shield.'
    },
    carrier: {
      id: 'carrier',
      name: 'Carrier',
      role: 'Drone Support',
      colorHex: 0x34f59a,
      accentHex: 0xeaf4ff,
      colorCss: '#34f59a',
      maxHp: 150,
      speed: 55,
      boostMult: 1.45,
      fuelBurn: 1.05,
      fireRate: 0.27,
      damage: 18,
      range: 235,
      projSpeed: 240,
      scanRadius: 185,
      attachments: ['drone_bay', 'repair_field'],
      blurb: 'Escort fighter drone & balanced hull. Crates: Drone Bay, Repair Field.'
    },
    phantom: {
      id: 'phantom',
      name: 'Phantom',
      role: 'Stealth Scout',
      colorHex: 0xb967ff,
      accentHex: 0x1e2c54,
      colorCss: '#b967ff',
      maxHp: 105,
      speed: 68,
      boostMult: 1.50,
      fuelBurn: 0.84,
      fireRate: 0.23,
      damage: 16,
      range: 240,
      projSpeed: 265,
      scanRadius: 265,
      attachments: ['cloak_field', 'scan_pulse'],
      blurb: 'Massive scan bonus & stealth profile. Crates: Cloak Field, Scan Pulse.'
    },
    artillery: {
      id: 'artillery',
      name: 'Artillery',
      role: 'Long-Range Lance',
      colorHex: 0xffcc33,
      accentHex: 0x264b8c,
      colorCss: '#ffcc33',
      maxHp: 85,
      speed: 52,
      boostMult: 1.45,
      fuelBurn: 1.0,
      fireRate: 0.58,
      damage: 62,
      range: 440,
      projSpeed: 390,
      scanRadius: 180,
      attachments: ['railgun', 'piercing_rounds'],
      blurb: 'Extreme range spinal cannon, fragile hull. Crates: Railgun, Piercing Rounds.'
    }
  };

  const VARIANT_ORDER = ['interceptor', 'dreadnought', 'carrier', 'phantom', 'artillery'];

  function makeMat(hex, emissiveHex, ei) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      emissive: emissiveHex !== undefined ? emissiveHex : hex,
      emissiveIntensity: ei !== undefined ? ei : 0.22,
      roughness: 0.32,
      metalness: 0.55
    });
  }

  function addThruster(group, x, y, z, radius, color) {
    const nozzle = new THREE.Mesh(
      new THREE.CylinderGeometry(radius, radius * 1.2, 2.2, 8),
      makeMat(0x28344a, 0x000000, 0)
    );
    nozzle.rotation.x = Math.PI / 2;
    nozzle.position.set(x, y, z);
    group.add(nozzle);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.95, 4.2, 8),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.88 })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(x, y, z - 2.6);
    flame.userData.isFlame = true;
    group.add(flame);
  }

  // All ships face +Z so rotation.y = atan2(dx, dz) points nose cleanly at target
  function buildShipMesh(variantId) {
    const v = VARIANTS[variantId] || VARIANTS.interceptor;
    const g = new THREE.Group();
    const mainM = makeMat(v.colorHex, v.colorHex, 0.25);
    const accM = makeMat(v.accentHex, 0x101830, 0.12);
    const glassM = makeMat(0x9cf4ff, 0x38d6ff, 0.55);

    if (variantId === 'interceptor') {
      const nose = new THREE.Mesh(new THREE.ConeGeometry(2.1, 10.5, 6), mainM);
      nose.rotation.x = Math.PI / 2;
      nose.position.z = 2.0;
      g.add(nose);

      const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.1, 3.2), glassM);
      canopy.position.set(0, 1.0, 0.6);
      g.add(canopy);

      const wingL = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.45, 3.6), accM);
      wingL.position.set(-3.2, 0, -1.2);
      wingL.rotation.y = 0.35;
      g.add(wingL);

      const wingR = wingL.clone();
      wingR.position.x = 3.2;
      wingR.rotation.y = -0.35;
      g.add(wingR);

      const finL = new THREE.Mesh(new THREE.BoxGeometry(0.4, 2.2, 2.8), mainM);
      finL.position.set(-1.6, 1.2, -2.5);
      g.add(finL);
      const finR = finL.clone();
      finR.position.x = 1.6;
      g.add(finR);

      addThruster(g, -1.2, 0, -3.5, 0.75, 0x38f3ff);
      addThruster(g, 1.2, 0, -3.5, 0.75, 0x38f3ff);
    } else if (variantId === 'dreadnought') {
      const hull = new THREE.Mesh(new THREE.BoxGeometry(5.6, 2.8, 12.2), accM);
      g.add(hull);

      const prow = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.2, 4.0), mainM);
      prow.position.set(0, 0.1, 6.4);
      g.add(prow);

      const sponsonL = new THREE.Mesh(new THREE.BoxGeometry(2.4, 2.0, 8.2), mainM);
      sponsonL.position.set(-3.8, -0.2, -0.4);
      g.add(sponsonL);
      const sponsonR = sponsonL.clone();
      sponsonR.position.x = 3.8;
      g.add(sponsonR);

      const bridge = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.8, 4.2), mainM);
      bridge.position.set(0, 2.0, -1.6);
      g.add(bridge);

      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 4.5, 8), glassM);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 1.7, 2.8);
      g.add(barrel);

      addThruster(g, -2.2, 0, -6.4, 1.0, 0xff8547);
      addThruster(g, 2.2, 0, -6.4, 1.0, 0xff8547);
      addThruster(g, 0, 0.3, -6.4, 1.15, 0xffcc55);
    } else if (variantId === 'carrier') {
      const deckL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 12.6), mainM);
      deckL.position.set(-2.9, 0, 0);
      g.add(deckL);

      const deckR = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.4, 12.6), mainM);
      deckR.position.set(2.9, 0, 0);
      g.add(deckR);

      const cross = new THREE.Mesh(new THREE.BoxGeometry(6.8, 1.2, 4.2), accM);
      cross.position.set(0, 0.2, -1.4);
      g.add(cross);

      const tower = new THREE.Mesh(new THREE.BoxGeometry(1.8, 2.8, 3.6), accM);
      tower.position.set(2.8, 1.8, -2.5);
      g.add(tower);

      const bay = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 5.4), glassM);
      bay.position.set(0, 0.3, 1.8);
      g.add(bay);

      addThruster(g, -2.9, 0, -6.5, 0.95, 0x34f59a);
      addThruster(g, 2.9, 0, -6.5, 0.95, 0x34f59a);
    } else if (variantId === 'phantom') {
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(2.8, 0), mainM);
      core.scale.set(1.1, 0.48, 2.1);
      g.add(core);

      const bladeL = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.38, 2.4), accM);
      bladeL.position.set(-3.4, 0, 1.8);
      bladeL.rotation.y = -0.58;
      g.add(bladeL);

      const bladeR = bladeL.clone();
      bladeR.position.x = 3.4;
      bladeR.rotation.y = 0.58;
      g.add(bladeR);

      const visor = new THREE.Mesh(new THREE.SphereGeometry(1.1, 10, 8), glassM);
      visor.scale.set(1.0, 0.5, 1.6);
      visor.position.set(0, 0.85, 1.2);
      g.add(visor);

      addThruster(g, -1.3, 0, -4.6, 0.7, 0xd18bff);
      addThruster(g, 1.3, 0, -4.6, 0.7, 0xd18bff);
    } else {
      // artillery
      const body = new THREE.Mesh(new THREE.BoxGeometry(3.6, 2.0, 8.0), accM);
      body.position.set(0, 0, -1.2);
      g.add(body);

      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.95, 13.5, 8), mainM);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(0, 0.4, 4.2);
      g.add(rail);

      const coil = new THREE.Mesh(new THREE.TorusGeometry(1.35, 0.28, 8, 16), glassM);
      coil.position.set(0, 0.4, 4.5);
      g.add(coil);

      const finTop = new THREE.Mesh(new THREE.BoxGeometry(0.45, 5.2, 3.0), mainM);
      finTop.position.set(0, 0, -2.8);
      finTop.rotation.z = 0.78;
      g.add(finTop);
      const finBot = finTop.clone();
      finBot.rotation.z = -0.78;
      g.add(finBot);

      addThruster(g, -1.1, 0, -5.5, 0.8, 0xffd447);
      addThruster(g, 1.1, 0, -5.5, 0.8, 0xffd447);
    }

    return g;
  }

  function applyAttachmentVisual(player, attachmentId) {
    const m = player.mesh;
    if (attachmentId === 'flak_shield' && !m.userData.flakRing) {
      const ring = new THREE.Group();
      const torus = new THREE.Mesh(
        new THREE.TorusGeometry(8.5, 0.28, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xffaa3b, transparent: true, opacity: 0.75 })
      );
      torus.rotation.x = Math.PI / 2;
      ring.add(torus);
      m.add(ring);
      m.userData.flakRing = ring;
    } else if (attachmentId === 'repair_field' && !m.userData.repairRing) {
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(8.2, 0.26, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0x34f59a, transparent: true, opacity: 0.7 })
      );
      aura.rotation.x = Math.PI / 2;
      m.add(aura);
      m.userData.repairRing = aura;
    } else if (attachmentId === 'cloak_field' && !m.userData.cloakRing) {
      const aura = new THREE.Mesh(
        new THREE.TorusGeometry(7.2, 0.25, 8, 24),
        new THREE.MeshBasicMaterial({ color: 0xd08aff, transparent: true, opacity: 0.65 })
      );
      aura.rotation.x = Math.PI / 2;
      m.add(aura);
      m.userData.cloakRing = aura;
    } else if (attachmentId === 'railgun' || attachmentId === 'twin_lance' || attachmentId === 'siege_cannon') {
      const tip = new THREE.Mesh(
        new THREE.SphereGeometry(1.15, 8, 8),
        new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.9 })
      );
      tip.position.set(0, 0.4, 7.2);
      m.add(tip);
    }
  }

  function spawnPlayer(scene, state, variantId) {
    if (state.player && state.player.mesh) {
      scene.remove(state.player.mesh);
    }
    const spec = VARIANTS[variantId] || VARIANTS.interceptor;
    const mesh = buildShipMesh(spec.id);
    mesh.position.set(0, 0, 0);
    mesh.rotation.y = Math.PI; // face -Z (toward frontier planets)
    scene.add(mesh);

    state.player = {
      spec,
      mesh,
      vel: new THREE.Vector3(),
      hp: spec.maxHp,
      maxHp: spec.maxHp,
      fireCd: 0,
      scanCd: 0,
      boostActive: false,
      attachments: [],
      hasAttachment(id) {
        return this.attachments.indexOf(id) !== -1;
      },
      timeSinceFire: 5
    };

    if (spec.id === 'carrier') {
      GW.Combat.spawnDrone(scene, state);
    }
    return state.player;
  }

  function updatePlayer(scene, state, dt) {
    const p = state.player;
    if (!p) return;
    const keys = state.keys;

    let ax = 0;
    let az = 0;
    if (keys['KeyW'] || keys['ArrowUp']) az -= 1;
    if (keys['KeyS'] || keys['ArrowDown']) az += 1;
    if (keys['KeyA'] || keys['ArrowLeft']) ax -= 1;
    if (keys['KeyD'] || keys['ArrowRight']) ax += 1;

    const thrusting = ax !== 0 || az !== 0;
    const wantBoost = !!(keys['ShiftLeft'] || keys['ShiftRight']) && thrusting && state.fuel > 0;
    p.boostActive = wantBoost;

    let speedMult = state.fuel > 0 ? 1.0 : 0.38;
    let boostMult = p.spec.boostMult;
    let burnMult = p.spec.fuelBurn;

    if (wantBoost) {
      if (p.hasAttachment('afterburner')) {
        boostMult *= 1.45;
        burnMult *= 0.65;
      }
      speedMult *= boostMult;
    }

    if (thrusting) {
      const dir = new THREE.Vector3(ax, 0, az).normalize();
      const accel = p.spec.speed * speedMult * 3.4;
      p.vel.addScaledVector(dir, accel * dt);

      const burnRate = wantBoost ? 7.8 * burnMult : 2.1 * burnMult;
      GW.Fuel.consume(state, burnRate * dt);

      // Engine trail particles
      if (Math.random() < (wantBoost ? 0.85 : 0.4)) {
        const back = new THREE.Vector3(0, 0, -5.5).applyAxisAngle(new THREE.Vector3(0, 1, 0), p.mesh.rotation.y);
        const emitPos = p.mesh.position.clone().add(back);
        const emitVel = p.vel.clone().multiplyScalar(-0.25);
        GW.Art.spawnThrustParticle(
          scene,
          state,
          emitPos,
          emitVel,
          wantBoost ? 0xffd447 : p.spec.colorHex,
          wantBoost ? 1.3 : 0.85
        );
      }
    }

    // Smooth space drift damping
    const maxSpd = p.spec.speed * speedMult;
    if (p.vel.length() > maxSpd) {
      p.vel.setLength(maxSpd);
    }
    p.vel.multiplyScalar(Math.pow(0.18, dt));
    p.mesh.position.addScaledVector(p.vel, dt);

    // Keep within sector perimeter
    p.mesh.position.x = Math.max(-1050, Math.min(1050, p.mesh.position.x));
    p.mesh.position.z = Math.max(-1150, Math.min(350, p.mesh.position.z));
    p.mesh.position.y = Math.sin(state.elapsed * 2.2) * 0.7;

    // Face mouse aim target on XZ plane
    const aimDx = state.mouseWorld.x - p.mesh.position.x;
    const aimDz = state.mouseWorld.z - p.mesh.position.z;
    if (aimDx * aimDx + aimDz * aimDz > 4) {
      const targetYaw = Math.atan2(aimDx, aimDz);
      let diff = targetYaw - p.mesh.rotation.y;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      p.mesh.rotation.y += diff * Math.min(1, dt * 12);
      p.mesh.rotation.z = THREE.MathUtils.lerp(p.mesh.rotation.z, -diff * 0.35, dt * 8);
    }

    // Thruster flame visual scale
    p.mesh.traverse((child) => {
      if (child.userData && child.userData.isFlame) {
        const s = wantBoost ? 1.85 : (thrusting ? 1.2 : 0.45);
        child.scale.set(s * 0.85, s * (0.9 + Math.random() * 0.25), s * 0.85);
      }
    });

    if (p.mesh.userData.flakRing) {
      p.mesh.userData.flakRing.rotation.y += dt * 3.2;
    }
    if (p.mesh.userData.repairRing) {
      p.mesh.userData.repairRing.scale.setScalar(1 + Math.sin(state.elapsed * 4) * 0.08);
    }

    // Carrier Repair Field passive hull regen
    if (p.hasAttachment('repair_field')) {
      p.hp = Math.min(p.maxHp, p.hp + 4.0 * dt);
    }

    p.fireCd = Math.max(0, p.fireCd - dt);
    p.scanCd = Math.max(0, p.scanCd - dt);
    p.timeSinceFire += dt;
  }

  GW.Ships = {
    VARIANTS,
    VARIANT_ORDER,
    buildShipMesh,
    spawnPlayer,
    updatePlayer,
    applyAttachmentVisual
  };
})();