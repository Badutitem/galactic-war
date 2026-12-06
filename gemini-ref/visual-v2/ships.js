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
      emissiveIntensity: ei !== undefined ? ei : 0.28,
      roughness: 0.28,
      metalness: 0.62
    });
  }

  // Dark blue-violet tinted canopy material (never white, never opaque egg)
  function makeCanopyMat() {
    return new THREE.MeshStandardMaterial({
      color: 0x171142,
      emissive: 0x35228a,
      emissiveIntensity: 0.45,
      roughness: 0.08,
      metalness: 0.92,
      transparent: true,
      opacity: 0.84
    });
  }

  // Extrude 2D shape laid onto XZ plane: shape X = wingspan, shape Y = +Z (noseward)
  function extrudeFlat(pts, depth, bevel) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    const b = bevel !== undefined ? bevel : 0.12;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth,
      steps: 1,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2
    });
    geo.translate(0, 0, -depth / 2);
    geo.rotateX(Math.PI / 2);
    return geo;
  }

  // Extrude side-profile shape: shape X = +Z (noseward), shape Y = +Y (upward)
  function extrudeSide(pts, width, bevel) {
    const shape = new THREE.Shape();
    shape.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) {
      shape.lineTo(pts[i][0], pts[i][1]);
    }
    shape.closePath();
    const b = bevel !== undefined ? bevel : 0.08;
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: width,
      steps: 1,
      bevelEnabled: b > 0,
      bevelThickness: b,
      bevelSize: b,
      bevelSegments: 2
    });
    geo.translate(0, 0, -width / 2);
    geo.rotateY(-Math.PI / 2);
    return geo;
  }

  function addSleekCanopy(group, pts, width, yOffset) {
    const geo = extrudeSide(pts, width, 0.07);
    const mesh = new THREE.Mesh(geo, makeCanopyMat());
    mesh.position.y = yOffset || 0.55;
    group.add(mesh);
    return mesh;
  }

  function addThruster(group, x, y, z, radius, color) {
    const housing = new THREE.Mesh(
      new THREE.CylinderGeometry(radius * 0.92, radius * 1.18, 1.9, 10),
      makeMat(0x232d45, 0x10182b, 0.15)
    );
    housing.rotation.x = Math.PI / 2;
    housing.position.set(x, y, z);
    group.add(housing);

    // Emissive plasma collar inside nozzle
    const glowRing = new THREE.Mesh(
      new THREE.TorusGeometry(radius * 0.88, radius * 0.18, 8, 16),
      new THREE.MeshBasicMaterial({ color })
    );
    glowRing.position.set(x, y, z - 0.96);
    group.add(glowRing);

    // Outer plasma plume
    const outerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 1.05, 5.2, 10),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.72,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    outerFlame.rotation.x = -Math.PI / 2;
    outerFlame.position.set(x, y, z - 3.3);
    outerFlame.userData.isFlame = true;
    group.add(outerFlame);

    // White-hot inner plasma core
    const innerFlame = new THREE.Mesh(
      new THREE.ConeGeometry(radius * 0.52, 3.2, 8),
      new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0.95,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    innerFlame.rotation.x = -Math.PI / 2;
    innerFlame.position.set(x, y, z - 2.3);
    innerFlame.userData.isFlame = true;
    group.add(innerFlame);
  }

  // All ships face +Z so rotation.y = atan2(dx, dz) points nose cleanly at target
  function buildShipMesh(variantId) {
    const v = VARIANTS[variantId] || VARIANTS.interceptor;
    const g = new THREE.Group();
    const mainM = makeMat(v.colorHex, v.colorHex, 0.30);
    const accM = makeMat(v.accentHex, 0x162244, 0.16);
    const trimM = makeMat(0xe8f4ff, v.colorHex, 0.22);

    if (variantId === 'interceptor') {
      // Razor-sharp sculpted fuselage
      const fuselage = new THREE.Mesh(
        extrudeFlat([
          [0, 7.6], [1.15, 2.2], [1.45, -2.5], [1.05, -4.6],
          [-1.05, -4.6], [-1.45, -2.5], [-1.15, 2.2]
        ], 1.15, 0.14),
        mainM
      );
      g.add(fuselage);

      // Sharp needle nose tip
      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.85, 4.6, 6), trimM);
      needle.rotation.x = Math.PI / 2;
      needle.position.set(0, 0, 8.2);
      g.add(needle);

      // Thin swept-back delta wings
      const wings = new THREE.Mesh(
        extrudeFlat([
          [0, 2.6], [6.8, -3.2], [6.4, -4.5], [1.2, -3.4],
          [-1.2, -3.4], [-6.4, -4.5], [-6.8, -3.2]
        ], 0.22, 0.06),
        accM
      );
      g.add(wings);

      // Forward canards
      const canards = new THREE.Mesh(
        extrudeFlat([
          [0, 5.2], [2.4, 2.9], [2.2, 2.2], [-2.2, 2.2], [-2.4, 2.9]
        ], 0.16, 0.04),
        mainM
      );
      g.add(canards);

      // Twin canted dorsal tail fins
      const finGeo = extrudeSide([[-1.2, 0], [-4.5, 0], [-5.2, 2.3], [-3.6, 2.3]], 0.16, 0.04);
      const finL = new THREE.Mesh(finGeo, mainM);
      finL.position.set(-1.35, 0.45, 0);
      finL.rotation.z = 0.28;
      g.add(finL);
      const finR = new THREE.Mesh(finGeo, mainM);
      finR.position.set(1.35, 0.45, 0);
      finR.rotation.z = -0.28;
      g.add(finR);

      // Sleek dark blue-violet faceted canopy
      addSleekCanopy(g, [[3.4, 0], [1.4, 0.95], [-1.2, 0.92], [-2.6, 0]], 0.92, 0.55);

      addThruster(g, -1.0, 0, -4.8, 0.68, 0x38f3ff);
      addThruster(g, 1.0, 0, -4.8, 0.68, 0x38f3ff);
    } else if (variantId === 'dreadnought') {
      // Angular chined armored cruiser hull
      const hull = new THREE.Mesh(
        extrudeFlat([
          [0, 8.6], [2.6, 5.8], [3.5, 0.5], [3.2, -6.2],
          [-3.2, -6.2], [-3.5, 0.5], [-2.6, 5.8]
        ], 2.0, 0.22),
        accM
      );
      g.add(hull);

      // Crimson armored prow & flared broadside wings
      const prow = new THREE.Mesh(
        extrudeFlat([
          [0, 9.2], [2.1, 6.2], [2.4, 2.2], [0, 3.0], [-2.4, 2.2], [-2.1, 6.2]
        ], 1.2, 0.14),
        mainM
      );
      prow.position.y = 0.65;
      g.add(prow);

      const broadsides = new THREE.Mesh(
        extrudeFlat([
          [2.8, 2.8], [5.8, -0.8], [5.4, -5.0], [2.8, -5.6],
          [-2.8, -5.6], [-5.4, -5.0], [-5.8, -0.8], [-2.8, 2.8]
        ], 0.9, 0.12),
        mainM
      );
      broadsides.position.y = -0.15;
      g.add(broadsides);

      // Twin dorsal cannon barrels
      [-0.85, 0.85].forEach((bx) => {
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.34, 5.6, 8), trimM);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.set(bx, 1.55, 3.2);
        g.add(barrel);
      });

      // Armored dark blue-violet bridge visor
      addSleekCanopy(g, [[1.8, 0], [0.4, 1.05], [-3.0, 1.05], [-4.2, 0]], 2.1, 1.05);

      addThruster(g, -2.1, 0, -6.5, 0.88, 0xff8547);
      addThruster(g, 2.1, 0, -6.5, 0.88, 0xff8547);
      addThruster(g, 0, 0.25, -6.7, 1.08, 0xffcc55);
    } else if (variantId === 'carrier') {
      // Sleek tapered catamaran flight decks
      const deckShape = [
        [0, 7.8], [1.15, 5.2], [1.25, -6.4], [-1.25, -6.4], [-1.15, 5.2]
      ];
      const deckGeo = extrudeFlat(deckShape, 1.05, 0.12);
      const deckL = new THREE.Mesh(deckGeo, mainM);
      deckL.position.set(-2.9, 0, 0);
      g.add(deckL);
      const deckR = new THREE.Mesh(deckGeo, mainM);
      deckR.position.set(2.9, 0, 0);
      g.add(deckR);

      // Swept connecting wing-bridge
      const bridgeWing = new THREE.Mesh(
        extrudeFlat([
          [0, 1.8], [4.6, -1.2], [4.2, -4.6], [-4.2, -4.6], [-4.6, -1.2]
        ], 0.85, 0.1),
        accM
      );
      g.add(bridgeWing);

      // Illuminated emerald launch strips
      [-2.9, 2.9].forEach((dx) => {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(0.55, 0.14, 10.6),
          new THREE.MeshBasicMaterial({ color: 0x6dffbe })
        );
        strip.position.set(dx, 0.64, 0.4);
        g.add(strip);
      });

      // Offset command island with dark violet visor
      const island = new THREE.Mesh(
        extrudeSide([[0.2, 0], [-1.0, 1.8], [-3.8, 1.8], [-4.6, 0]], 1.25, 0.08),
        accM
      );
      island.position.set(2.9, 0.55, 0);
      g.add(island);
      const visor = addSleekCanopy(g, [[0.6, 0], [-0.4, 0.85], [-2.4, 0.85], [-2.8, 0]], 1.38, 1.35);
      visor.position.x = 2.9;

      addThruster(g, -2.9, 0, -6.6, 0.88, 0x34f59a);
      addThruster(g, 2.9, 0, -6.6, 0.88, 0x34f59a);
    } else if (variantId === 'phantom') {
      // Forward-swept crescent stealth flying-wing
      const crescent = new THREE.Mesh(
        extrudeFlat([
          [0, 6.4], [2.0, 1.6], [7.2, 4.6], [6.2, 0.4], [2.4, -3.6],
          [0, -2.2], [-2.4, -3.6], [-6.2, 0.4], [-7.2, 4.6], [-2.0, 1.6]
        ], 0.48, 0.1),
        mainM
      );
      g.add(crescent);

      // Obsidian-blue stealth chine core
      const spine = new THREE.Mesh(
        extrudeFlat([
          [0, 7.2], [1.4, 1.4], [1.1, -3.4], [-1.1, -3.4], [-1.4, 1.4]
        ], 0.95, 0.12),
        accM
      );
      g.add(spine);

      // Flush dark blue-violet stealth canopy slit
      addSleekCanopy(g, [[4.4, 0], [1.8, 0.72], [-1.2, 0.68], [-2.4, 0]], 1.12, 0.48);

      addThruster(g, -1.2, 0, -3.6, 0.65, 0xd18bff);
      addThruster(g, 1.2, 0, -3.6, 0.65, 0xd18bff);
    } else {
      // Artillery: sleek long spinal railgun hull + X-fins
      const hull = new THREE.Mesh(
        extrudeFlat([
          [0, 5.2], [1.9, 1.8], [2.2, -3.2], [1.4, -5.6],
          [-1.4, -5.6], [-2.2, -3.2], [-1.9, 1.8]
        ], 1.25, 0.14),
        accM
      );
      g.add(hull);

      // Twin long forward accelerator rails
      [-0.52, 0.52].forEach((rx) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.58, 13.6), mainM);
        rail.position.set(rx, 0.25, 4.6);
        g.add(rail);
      });

      // Glowing plasma channel core between rails
      const core = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.26, 12.2, 8),
        new THREE.MeshBasicMaterial({ color: 0xffe97d })
      );
      core.rotation.x = Math.PI / 2;
      core.position.set(0, 0.25, 4.4);
      g.add(core);

      // Accelerator capacitor coils
      [3.5, 6.8, 9.6].forEach((cz) => {
        const coil = new THREE.Mesh(
          new THREE.TorusGeometry(0.95, 0.16, 8, 16),
          new THREE.MeshBasicMaterial({ color: 0x5be3ff })
        );
        coil.position.set(0, 0.25, cz);
        g.add(coil);
      });

      // Swept X-stabilizer fins
      const xFinGeo = extrudeFlat([
        [0, 0.8], [5.2, -2.8], [4.6, -4.4], [0.8, -3.0],
        [-0.8, -3.0], [-4.6, -4.4], [-5.2, -2.8]
      ], 0.2, 0.05);
      const xFinA = new THREE.Mesh(xFinGeo, mainM);
      xFinA.position.z = -1.6;
      xFinA.rotation.z = 0.52;
      g.add(xFinA);
      const xFinB = new THREE.Mesh(xFinGeo, mainM);
      xFinB.position.z = -1.6;
      xFinB.rotation.z = -0.52;
      g.add(xFinB);

      addSleekCanopy(g, [[2.6, 0], [0.6, 0.88], [-2.0, 0.85], [-3.2, 0]], 1.18, 0.6);

      addThruster(g, -1.05, 0, -5.8, 0.72, 0xffd447);
      addThruster(g, 1.05, 0, -5.8, 0.72, 0xffd447);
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
        new THREE.SphereGeometry(0.95, 10, 10),
        new THREE.MeshBasicMaterial({ color: 0xfff08a, transparent: true, opacity: 0.9 })
      );
      tip.position.set(0, 0.3, 8.2);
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
    mesh.rotation.y = Math.PI;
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

    const maxSpd = p.spec.speed * speedMult;
    if (p.vel.length() > maxSpd) {
      p.vel.setLength(maxSpd);
    }
    p.vel.multiplyScalar(Math.pow(0.18, dt));
    p.mesh.position.addScaledVector(p.vel, dt);

    p.mesh.position.x = Math.max(-1050, Math.min(1050, p.mesh.position.x));
    p.mesh.position.z = Math.max(-1150, Math.min(350, p.mesh.position.z));
    p.mesh.position.y = Math.sin(state.elapsed * 2.2) * 0.7;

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

    p.mesh.traverse((child) => {
      if (child.userData && child.userData.isFlame) {
        const s = wantBoost ? 1.85 : (thrusting ? 1.2 : 0.65);
        child.scale.set(s * 0.85, s * (0.9 + Math.random() * 0.25), s * 0.85);
      }
    });

    if (p.mesh.userData.flakRing) {
      p.mesh.userData.flakRing.rotation.y += dt * 3.2;
    }
    if (p.mesh.userData.repairRing) {
      p.mesh.userData.repairRing.scale.setScalar(1 + Math.sin(state.elapsed * 4) * 0.08);
    }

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