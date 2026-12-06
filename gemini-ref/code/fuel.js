(function () {
  const GW = (window.GW = window.GW || {});

  const POD_POSITIONS = [
    [130, -90],
    [-160, 140],
    [290, 135],
    [-330, -140],
    [450, -40],
    [-470, 240],
    [120, -410],
    [-140, 460],
    [610, -290],
    [-640, -340]
  ];

  let lowWarned = false;

  function buildPodMesh() {
    const g = new THREE.Group();
    const cylGeo = new THREE.CylinderGeometry(2.6, 2.6, 7.5, 10);
    const cylMat = new THREE.MeshStandardMaterial({
      color: 0x22f0c8,
      emissive: 0x0b7b66,
      emissiveIntensity: 0.75,
      roughness: 0.25,
      metalness: 0.5
    });
    const body = new THREE.Mesh(cylGeo, cylMat);
    body.rotation.z = Math.PI * 0.35;
    g.add(body);

    const ringGeo = new THREE.TorusGeometry(4.2, 0.35, 8, 20);
    const ringMat = new THREE.MeshBasicMaterial({ color: 0x8dffe9, transparent: true, opacity: 0.75 });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI * 0.5;
    g.add(ring);

    const beamGeo = new THREE.CylinderGeometry(0.4, 1.4, 24, 8, 1, true);
    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x22f0c8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false
    });
    const beam = new THREE.Mesh(beamGeo, beamMat);
    beam.position.y = 12;
    g.add(beam);

    return g;
  }

  function initState(scene, state) {
    state.fuel = 100;
    state.maxFuel = 100;
    lowWarned = false;

    for (const pod of state.fuelPods) {
      if (pod.mesh) scene.remove(pod.mesh);
    }
    state.fuelPods = [];

    POD_POSITIONS.forEach((coords, idx) => {
      const mesh = buildPodMesh();
      mesh.position.set(coords[0], 0, coords[1]);
      scene.add(mesh);
      state.fuelPods.push({
        id: 'fuel-' + idx,
        x: coords[0],
        z: coords[1],
        amount: 35,
        collected: false,
        revealed: false,
        mesh
      });
    });
  }

  function consume(state, amount) {
    state.fuel = Math.max(0, state.fuel - amount);
    if (state.fuel <= 25 && !lowWarned) {
      lowWarned = true;
      GW.Log.add('ALERT', 'War Fuel critical (<25%)! Seek Fuel Pod or allied planet.', 'warn');
      GW.Audio.playWarning();
    }
    return state.fuel;
  }

  function refill(state, amount) {
    state.fuel = Math.min(state.maxFuel, state.fuel + amount);
    if (state.fuel > 32) lowWarned = false;
  }

  function update(scene, state, dt) {
    if (!state.player) return;
    const px = state.player.mesh.position.x;
    const pz = state.player.mesh.position.z;

    for (const pod of state.fuelPods) {
      if (pod.collected) continue;
      pod.mesh.rotation.y += dt * 1.4;
      pod.mesh.position.y = Math.sin(state.elapsed * 2.4 + pod.x) * 1.2;

      const dx = px - pod.x;
      const dz = pz - pod.z;
      if (dx * dx + dz * dz < 16 * 16) {
        pod.collected = true;
        scene.remove(pod.mesh);
        refill(state, pod.amount);
        GW.Audio.playFuel();
        GW.Log.add('FUEL', 'Collected Fuel Pod (+' + pod.amount + '% War Fuel).', 'pickup');
        GW.Art.spawnExplosion(scene, state, new THREE.Vector3(pod.x, 0, pod.z), 0x22f0c8, 10, 26);
      }
    }

    // Orbital refuel & repair at allied captured planets
    for (const pl of state.planets) {
      if (pl.owner !== 'allied') continue;
      const dx = px - pl.x;
      const dz = pz - pl.z;
      const orbitR = pl.radius + 46;
      if (dx * dx + dz * dz <= orbitR * orbitR) {
        refill(state, 18 * dt);
        state.player.hp = Math.min(state.player.maxHp, state.player.hp + 3.5 * dt);
      }
    }
  }

  GW.Fuel = {
    initState,
    consume,
    refill,
    update
  };
})();