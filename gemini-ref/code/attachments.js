(function () {
  const GW = (window.GW = window.GW || {});

  const DEFS = {
    twin_lance: { id: 'twin_lance', name: 'Twin Lance', ship: 'interceptor', desc: 'Dual parallel plasma bolts (+20% velocity)' },
    afterburner: { id: 'afterburner', name: 'Afterburner', ship: 'interceptor', desc: '+45% boost speed, -35% boost fuel burn' },
    siege_cannon: { id: 'siege_cannon', name: 'Siege Cannon', ship: 'dreadnought', desc: '+65% damage, 28u explosive splash' },
    flak_shield: { id: 'flak_shield', name: 'Flak Shield', ship: 'dreadnought', desc: '-35% damage taken, intercepts enemy bolts' },
    drone_bay: { id: 'drone_bay', name: 'Drone Bay', ship: 'carrier', desc: 'Deploys +2 autonomous fighter drones' },
    repair_field: { id: 'repair_field', name: 'Repair Field', ship: 'carrier', desc: 'Passive +4 HP/s hull regeneration' },
    cloak_field: { id: 'cloak_field', name: 'Cloak Field', ship: 'phantom', desc: 'Enemies lose lock & 55% accuracy while stealthing' },
    scan_pulse: { id: 'scan_pulse', name: 'Scan Pulse', ship: 'phantom', desc: '2x faster scan, 450u reveal, stuns hostiles' },
    railgun: { id: 'railgun', name: 'Railgun', ship: 'artillery', desc: '+50% damage, +140u range, hyper-lance bolt' },
    piercing_rounds: { id: 'piercing_rounds', name: 'Piercing Rounds', ship: 'artillery', desc: 'Bolts pierce through multiple targets' }
  };

  function buildCrateMesh(isSignature) {
    const g = new THREE.Group();
    const color = isSignature ? 0xffd447 : 0x56d8ff;

    const core = new THREE.Mesh(
      new THREE.BoxGeometry(5.2, 5.2, 5.2),
      new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.2,
        metalness: 0.6
      })
    );
    g.add(core);

    const frame = new THREE.Mesh(
      new THREE.OctahedronGeometry(5.2, 0),
      new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: 0.72 })
    );
    g.add(frame);

    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(6.6, 0.35, 8, 24),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75 })
    );
    halo.rotation.x = Math.PI / 2;
    g.add(halo);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.5, 2.2, 32, 10, 1, true),
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 0.26,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    pillar.position.y = 16;
    g.add(pillar);

    return g;
  }

  function spawnCrates(scene, state) {
    for (const c of state.crates) {
      if (c.mesh) scene.remove(c.mesh);
    }
    state.crates = [];
    if (!state.player) return;

    const sigIds = state.player.spec.attachments;
    const spots = [
      { x: -135, z: -155, kind: 'signature', attId: sigIds[0] },
      { x: 260, z: -610, kind: 'signature', attId: sigIds[1] },
      { x: 255, z: -55, kind: 'salvage', attId: null },
      { x: -375, z: -120, kind: 'salvage', attId: null },
      { x: 485, z: -210, kind: 'salvage', attId: null },
      { x: -195, z: -760, kind: 'salvage', attId: null }
    ];

    spots.forEach((s, idx) => {
      const isSig = s.kind === 'signature';
      const mesh = buildCrateMesh(isSig);
      mesh.position.set(s.x, 0, s.z);
      scene.add(mesh);
      state.crates.push({
        id: 'crate-' + idx,
        x: s.x,
        z: s.z,
        kind: s.kind,
        attId: s.attId,
        label: isSig ? DEFS[s.attId].name : 'Tactical Salvage Cache',
        collected: false,
        revealed: false,
        mesh
      });
    });
  }

  function grantAttachment(scene, state, attId, silent) {
    const p = state.player;
    const def = DEFS[attId];
    if (!p || !def) return;
    if (!p.hasAttachment(attId)) {
      p.attachments.push(attId);
      GW.Ships.applyAttachmentVisual(p, attId);
    }

    if (attId === 'drone_bay') {
      GW.Combat.spawnDrone(scene, state);
      GW.Combat.spawnDrone(scene, state);
    }

    if (!silent) {
      GW.Audio.playPickup();
      GW.Log.add('PICKUP', 'Discovered ' + def.name + ' (' + def.desc + ')!', 'pickup');
      GW.Hud.showBanner('ATTACHMENT EQUIPPED: ' + def.name.toUpperCase(), 'pickup', 2.8);
    }
  }

  function updateCrates(scene, state, dt) {
    if (!state.player) return;
    const px = state.player.mesh.position.x;
    const pz = state.player.mesh.position.z;

    for (const c of state.crates) {
      if (c.collected) continue;
      c.mesh.rotation.y += dt * 1.8;
      c.mesh.position.y = Math.sin(state.elapsed * 2.8 + c.x) * 1.5;

      const dx = px - c.x;
      const dz = pz - c.z;
      if (dx * dx + dz * dz < 16 * 16) {
        c.collected = true;
        c.revealed = true;
        scene.remove(c.mesh);
        GW.Art.spawnExplosion(scene, state, new THREE.Vector3(c.x, 0, c.z), 0xffd447, 16, 36);

        if (c.kind === 'signature' && c.attId) {
          grantAttachment(scene, state, c.attId, false);
        } else {
          state.credits += 160;
          GW.Fuel.refill(state, 25);
          state.player.hp = Math.min(state.player.maxHp, state.player.hp + 20);
          GW.Audio.playPickup();
          GW.Log.add('PICKUP', 'Salvage Cache: +160 Cr, +25% Fuel, +20 Hull.', 'pickup');
        }
      }
    }
  }

  GW.Attachments = {
    DEFS,
    spawnCrates,
    updateCrates,
    grantAttachment
  };
})();