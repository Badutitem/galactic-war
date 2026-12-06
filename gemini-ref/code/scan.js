(function () {
  const GW = (window.GW = window.GW || {});

  function spawnScanVisual(scene, state, pos, maxRadius, color) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(2, 5.5, 48),
      new THREE.MeshBasicMaterial({
        color: color || GW.Art.PALETTE.scan,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.9,
        depthWrite: false
      })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(pos.x, 0.5, pos.z);
    scene.add(ring);

    state.scanRings.push({
      mesh: ring,
      age: 0,
      duration: 0.85,
      maxRadius
    });
  }

  function triggerScan(scene, state, silent) {
    const p = state.player;
    if (!p || p.scanCd > 0) return false;

    const hasPulse = p.hasAttachment('scan_pulse');
    p.scanCd = hasPulse ? 2.0 : 4.0;
    const radius = hasPulse ? 450 : p.spec.scanRadius;

    if (!silent) GW.Audio.playScan();
    spawnScanVisual(scene, state, p.mesh.position, radius, hasPulse ? 0xd08aff : 0x38d6ff);

    const px = p.mesh.position.x;
    const pz = p.mesh.position.z;
    let foundCount = 0;

    for (const c of state.crates) {
      if (c.collected) continue;
      const d = Math.hypot(c.x - px, c.z - pz);
      if (d <= radius && !c.revealed) {
        c.revealed = true;
        foundCount++;
        if (!silent) {
          GW.Log.add('SCAN', 'Located ' + c.label + ' (' + Math.round(d) + 'u).', 'scan');
        }
      }
    }

    for (const pod of state.fuelPods) {
      if (pod.collected) continue;
      const d = Math.hypot(pod.x - px, pod.z - pz);
      if (d <= radius && !pod.revealed) {
        pod.revealed = true;
        foundCount++;
      }
    }

    // Scan Pulse attachment stuns nearby hostiles
    if (hasPulse) {
      let stunned = 0;
      for (const e of state.enemies) {
        if (Math.hypot(e.mesh.position.x - px, e.mesh.position.z - pz) <= 185) {
          e.stunTimer = 2.6;
          stunned++;
        }
      }
      for (const t of state.turrets) {
        if (Math.hypot(t.mesh.position.x - px, t.mesh.position.z - pz) <= 185) {
          t.stunTimer = 2.6;
          stunned++;
        }
      }
      if (stunned > 0 && !silent) {
        GW.Log.add('SCAN', 'Scan Pulse EMP stunned ' + stunned + ' hostile units!', 'scan');
      }
    }

    // Accelerates planet capture if orbital shields are down
    const pl = state.activeCapturePlanet;
    if (pl && pl.owner === 'hostile' && pl.shieldDown) {
      pl.captureProgress = Math.min(100, pl.captureProgress + 25);
      if (!silent) {
        GW.Log.add('SCAN', 'Uplink surge on ' + pl.name + ' (+25% capture).', 'scan');
      }
      if (pl.captureProgress >= 100) {
        GW.Planets.completeCapture(scene, state, pl, silent);
      }
    } else if (foundCount === 0 && !silent) {
      GW.Log.add('SCAN', 'Sector sweep complete (' + radius + 'u range).', 'scan');
    }

    return true;
  }

  function update(scene, state, dt) {
    for (let i = state.scanRings.length - 1; i >= 0; i--) {
      const r = state.scanRings[i];
      r.age += dt;
      if (r.age >= r.duration) {
        scene.remove(r.mesh);
        r.mesh.geometry.dispose();
        r.mesh.material.dispose();
        state.scanRings.splice(i, 1);
        continue;
      }
      const t = r.age / r.duration;
      const scale = 1 + (r.maxRadius / 5.5) * t;
      r.mesh.scale.set(scale, scale, 1);
      r.mesh.material.opacity = (1 - t) * 0.85;
    }
  }

  GW.Scan = {
    triggerScan,
    spawnScanVisual,
    update
  };
})();