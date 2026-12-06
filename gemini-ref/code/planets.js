(function () {
  const GW = (window.GW = window.GW || {});

  const PLANET_DEFS = [
    {
      id: 'vaelora',
      name: 'Vaelora',
      x: 145,
      z: -210,
      radius: 28,
      tier: 1,
      credits: 250,
      fuelReward: 35,
      turrets: 2,
      raiders: 2,
      cruisers: 0,
      ringed: true,
      ringCols: ['#7ee8ff', '#d4f7ff'],
      moon: true,
      texCfg: {
        baseColor: '#1b66c9',
        bandA: '#3ebeff',
        bandB: '#12428c',
        swirlColor: '#b9f3ff',
        accentColor: '#2de3b8',
        craterColor: '#0e3670',
        poleColor: '#eefbff'
      }
    },
    {
      id: 'khorath',
      name: 'Khorath',
      x: -295,
      z: -315,
      radius: 32,
      tier: 1,
      credits: 380,
      fuelReward: 40,
      turrets: 3,
      raiders: 3,
      cruisers: 0,
      ringed: false,
      moon: false,
      texCfg: {
        baseColor: '#7a2118',
        bandA: '#c44027',
        bandB: '#4f1210',
        swirlColor: '#ff8a33',
        accentColor: '#ff4229',
        craterColor: '#ffb74d',
        craterFill: '#ff521b',
        poleColor: '#ffaa80'
      }
    },
    {
      id: 'pyrrhos',
      name: 'Pyrrhos',
      x: 425,
      z: -430,
      radius: 35,
      tier: 2,
      credits: 520,
      fuelReward: 45,
      turrets: 3,
      raiders: 3,
      cruisers: 1,
      ringed: false,
      moon: true,
      texCfg: {
        baseColor: '#176b4c',
        bandA: '#36c98e',
        bandB: '#0f4733',
        swirlColor: '#ffca54',
        accentColor: '#7fffa7',
        craterColor: '#0a3324',
        poleColor: '#caffdf'
      }
    },
    {
      id: 'nyxis',
      name: 'Nyxis',
      x: -465,
      z: -610,
      radius: 36,
      tier: 3,
      credits: 700,
      fuelReward: 50,
      turrets: 4,
      raiders: 3,
      cruisers: 1,
      ringed: true,
      ringCols: ['#c98aff', '#7c62ff'],
      moon: false,
      texCfg: {
        baseColor: '#37247a',
        bandA: '#6c49d9',
        bandB: '#231552',
        swirlColor: '#d89bff',
        accentColor: '#66d9ff',
        craterColor: '#b3e5ff',
        poleColor: '#f0e6ff'
      }
    },
    {
      id: 'solara',
      name: 'Solara',
      x: 45,
      z: -935,
      radius: 44,
      tier: 3,
      credits: 1000,
      fuelReward: 60,
      turrets: 5,
      raiders: 3,
      cruisers: 2,
      ringed: true,
      ringCols: ['#ffe17d', '#ff9b42'],
      moon: true,
      texCfg: {
        baseColor: '#c97b18',
        bandA: '#ffc94d',
        bandB: '#8c4410',
        swirlColor: '#fff2a6',
        accentColor: '#ff7033',
        craterColor: '#ffe082',
        poleColor: '#fff9d6'
      }
    }
  ];

  function createPlanetGroup(def) {
    const group = new THREE.Group();
    group.position.set(def.x, 0, def.z);

    const tex = GW.Art.createPlanetTexture(def.texCfg);
    const sphere = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius, 36, 24),
      new THREE.MeshStandardMaterial({
        map: tex,
        roughness: 0.58,
        metalness: 0.12,
        emissive: new THREE.Color(def.texCfg.baseColor),
        emissiveIntensity: 0.18
      })
    );
    group.add(sphere);

    // Subtle atmospheric glow shell
    const atmo = new THREE.Mesh(
      new THREE.SphereGeometry(def.radius * 1.08, 28, 18),
      new THREE.MeshBasicMaterial({
        color: def.texCfg.bandA,
        transparent: true,
        opacity: 0.16,
        side: THREE.BackSide
      })
    );
    group.add(atmo);

    if (def.ringed) {
      const ringTex = GW.Art.createRingTexture(def.ringCols[0], def.ringCols[1]);
      const ringGeo = new THREE.RingGeometry(def.radius * 1.32, def.radius * 1.98, 48);
      const ringMat = new THREE.MeshBasicMaterial({
        map: ringTex,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.82
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = Math.PI * 0.42;
      ring.rotation.y = 0.25;
      group.add(ring);
    }

    let moonPivot = null;
    if (def.moon) {
      moonPivot = new THREE.Group();
      const moonMesh = new THREE.Mesh(
        new THREE.SphereGeometry(def.radius * 0.22, 16, 12),
        new THREE.MeshStandardMaterial({ color: 0xc2d0e6, roughness: 0.85 })
      );
      moonMesh.position.set(def.radius * 1.85, 6, 0);
      moonPivot.add(moonMesh);
      group.add(moonPivot);
    }

    // Orbital capture / shield boundary ring on XZ plane
    const capRing = new THREE.Mesh(
      new THREE.RingGeometry(def.radius + 41, def.radius + 44, 56),
      new THREE.MeshBasicMaterial({
        color: GW.Art.PALETTE.hostile,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.65
      })
    );
    capRing.rotation.x = -Math.PI / 2;
    capRing.position.y = -4;
    group.add(capRing);

    return { group, sphere, moonPivot, capRing };
  }

  function spawnAsteroidField(scene, state) {
    if (state.asteroids) {
      for (const a of state.asteroids) scene.remove(a);
    }
    state.asteroids = [];
    const astMat = new THREE.MeshStandardMaterial({ color: 0x5d6e8c, roughness: 0.88, metalness: 0.15 });
    const centers = [
      [-110, -145], [270, -160], [-140, -455], [220, -640], [-280, -820]
    ];
    for (const c of centers) {
      for (let i = 0; i < 6; i++) {
        const mesh = new THREE.Mesh(new THREE.DodecahedronGeometry(2.6 + (i % 3) * 1.8, 0), astMat);
        const ang = i * 1.1;
        const dist = 16 + (i % 4) * 14;
        mesh.position.set(c[0] + Math.cos(ang) * dist, (i % 3 - 1) * 3.5, c[1] + Math.sin(ang) * dist);
        mesh.rotation.set(i, i * 0.7, 0);
        scene.add(mesh);
        state.asteroids.push(mesh);
      }
    }
  }

  function spawnPlanets(scene, state) {
    for (const pl of state.planets) {
      if (pl.group) scene.remove(pl.group);
    }
    state.planets = [];
    state.capturedCount = 0;

    for (const def of PLANET_DEFS) {
      const visuals = createPlanetGroup(def);
      scene.add(visuals.group);
      state.planets.push({
        ...def,
        owner: 'hostile',
        turretsAlive: def.turrets,
        shieldDown: false,
        captureProgress: 0,
        group: visuals.group,
        sphere: visuals.sphere,
        moonPivot: visuals.moonPivot,
        capRing: visuals.capRing
      });
    }
    spawnAsteroidField(scene, state);
  }

  function completeCapture(scene, state, pl, silent) {
    if (pl.owner === 'allied') return;
    pl.owner = 'allied';
    pl.captureProgress = 100;
    pl.shieldDown = true;
    state.capturedCount += 1;
    state.credits += pl.credits;
    GW.Fuel.refill(state, pl.fuelReward);
    pl.capRing.material.color.setHex(GW.Art.PALETTE.allied);

    if (!silent) {
      GW.Audio.playCapture();
      GW.Art.spawnExplosion(scene, state, new THREE.Vector3(pl.x, 0, pl.z), GW.Art.PALETTE.allied, 26, 55);
      GW.Log.add(
        'CAPTURE',
        pl.name + ' claimed! +' + pl.credits + ' Cr, +' + pl.fuelReward + '% Fuel.',
        'capture'
      );
      GW.Hud.showBanner(pl.name.toUpperCase() + ' CAPTURED!', 'capture', 2.6);
    }
  }

  function updatePlanets(scene, state, dt, onVictory) {
    if (!state.player) return;
    const px = state.player.mesh.position.x;
    const pz = state.player.mesh.position.z;

    let activeCapturePlanet = null;

    for (const pl of state.planets) {
      pl.sphere.rotation.y += dt * 0.14;
      if (pl.moonPivot) pl.moonPivot.rotation.y += dt * 0.35;

      // Keep player outside planet solid core
      const dx = px - pl.x;
      const dz = pz - pl.z;
      const dist = Math.hypot(dx, dz);
      const minDist = pl.radius + 7;
      if (dist < minDist && dist > 0.01) {
        const push = (minDist - dist);
        state.player.mesh.position.x += (dx / dist) * push;
        state.player.mesh.position.z += (dz / dist) * push;
      }

      if (pl.owner === 'allied') {
        pl.capRing.material.color.setHex(GW.Art.PALETTE.allied);
        continue;
      }

      pl.capRing.material.color.setHex(pl.shieldDown ? 0xffd447 : GW.Art.PALETTE.hostile);

      const orbitR = pl.radius + 44;
      if (dist <= orbitR) {
        activeCapturePlanet = pl;
        if (pl.shieldDown) {
          pl.captureProgress = Math.min(100, pl.captureProgress + 25 * dt);
          if (pl.captureProgress >= 100) {
            completeCapture(scene, state, pl, false);
          }
        }
      }
    }

    state.activeCapturePlanet = activeCapturePlanet;

    if (state.capturedCount >= state.planets.length && onVictory) {
      onVictory();
    }
  }

  function getNearestPlanet(pos, state) {
    let best = null;
    let bestD = Infinity;
    for (const pl of state.planets) {
      const d = Math.hypot(pos.x - pl.x, pos.z - pl.z);
      if (d < bestD) {
        bestD = d;
        best = pl;
      }
    }
    return best;
  }

  GW.Planets = {
    PLANET_DEFS,
    spawnPlanets,
    updatePlanets,
    completeCapture,
    getNearestPlanet
  };
})();