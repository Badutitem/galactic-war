(function () {
  const GW = (window.GW = window.GW || {});

  const canvas = document.getElementById('game-canvas');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.5, 4000);
  camera.position.set(0, 62, 82);

  GW.Art.initEnvironment(scene);
  GW.Log.init();
  GW.Hud.init();

  const state = (GW.state = {
    phase: 'menu', // 'menu' | 'play' | 'pause' | 'win' | 'lose'
    selectedVariant: 'interceptor',
    credits: 0,
    kills: 0,
    capturedCount: 0,
    mapOpen: false,
    navTargetId: 'vaelora',
    mouseWorld: new THREE.Vector3(0, 0, -100),
    keys: {},
    mouseDown: false,
    elapsed: 0,
    fuel: 100,
    maxFuel: 100,
    timeRemaining: GW.Timer.TOTAL_TIME,
    cycle: 1,
    escalationTier: 0,
    player: null,
    planets: [],
    enemies: [],
    turrets: [],
    projectiles: [],
    crates: [],
    fuelPods: [],
    drones: [],
    particles: [],
    scanRings: [],
    asteroids: [],
    activeCapturePlanet: null,
    stagedMode: null
  });

  GW.MapOverlay.init(state);

  const shipSelectOverlay = document.getElementById('ship-select-overlay');
  const cardsContainer = document.getElementById('ship-cards-container');
  const launchBtn = document.getElementById('launch-btn');
  const endOverlay = document.getElementById('end-overlay');
  const endTitle = document.getElementById('end-title');
  const endSubtitle = document.getElementById('end-subtitle');
  const endStats = document.getElementById('end-stats');
  const restartBtn = document.getElementById('restart-btn');
  const audioToggle = document.getElementById('audio-toggle');

  let previewGroup = null;
  let camOverride = null;

  function buildPreviewShip(variantId) {
    if (previewGroup) scene.remove(previewGroup);
    previewGroup = GW.Ships.buildShipMesh(variantId);
    previewGroup.scale.setScalar(2.4);
    previewGroup.position.set(0, 8, -22);
    scene.add(previewGroup);
  }

  function renderShipSelectCards() {
    cardsContainer.innerHTML = '';
    GW.Ships.VARIANT_ORDER.forEach((id, idx) => {
      const v = GW.Ships.VARIANTS[id];
      const card = document.createElement('div');
      card.className = 'ship-card' + (state.selectedVariant === id ? ' selected' : '');
      card.innerHTML =
        '<div style="display:flex;justify-content:space-between;align-items:center;">' +
        '<strong style="font-size:16px;color:' + v.colorCss + ';">' + (idx + 1) + '. ' + v.name + '</strong>' +
        '<span style="font-size:11px;color:#9fc6ec;">' + v.role + '</span></div>' +
        '<div style="font-size:12px;margin:6px 0;color:#dcecff;">HP ' + v.maxHp + ' · SPD ' + v.speed + ' · DMG ' + v.damage + ' · SCAN ' + v.scanRadius + '</div>' +
        '<div style="font-size:11.5px;color:#9cb8d6;line-height:1.3;">' + v.blurb + '</div>';
      card.addEventListener('click', () => {
        state.selectedVariant = id;
        renderShipSelectCards();
        buildPreviewShip(id);
      });
      cardsContainer.appendChild(card);
    });
  }

  function endMission(won, reason) {
    state.phase = won ? 'win' : 'lose';
    if (won) GW.Audio.playWin(); else GW.Audio.playLose();
    GW.MapOverlay.setVisible(state, false);
    endOverlay.style.display = 'flex';
    endTitle.textContent = won ? 'SECTOR LIBERATED' : 'MISSION FAILED';
    endTitle.style.color = won ? '#34f59a' : '#ff4b3e';
    endSubtitle.textContent = reason;
    endStats.innerHTML =
      'Warship: <strong>' + state.player.spec.name + '</strong><br/>' +
      'Territories Held: <strong>' + state.capturedCount + ' / 5</strong><br/>' +
      'Credits Earned: <strong>' + state.credits + '</strong> · Hostiles Destroyed: <strong>' + state.kills + '</strong><br/>' +
      'Cycle Reached: <strong>' + state.cycle + ' / ' + GW.Timer.TOTAL_CYCLES + '</strong>';
  }

  function startMission(variantId, suppressIntroLog) {
    if (previewGroup) { scene.remove(previewGroup); previewGroup = null; }
    camOverride = null;
    state.phase = 'play';
    state.credits = 0;
    state.kills = 0;
    state.elapsed = 0;
    state.navTargetId = 'vaelora';
    state.activeCapturePlanet = null;

    shipSelectOverlay.style.display = 'none';
    endOverlay.style.display = 'none';
    GW.MapOverlay.setVisible(state, false);
    GW.Hud.setPlayingVisible(true);

    GW.Log.clear();
    GW.Timer.initState(state);
    GW.Planets.spawnPlanets(scene, state);
    GW.Ships.spawnPlayer(scene, state, variantId || state.selectedVariant);
    GW.Fuel.initState(scene, state);
    GW.Attachments.spawnCrates(scene, state);
    GW.Combat.spawnInitialDefenses(scene, state);

    if (!suppressIntroLog) {
      GW.Log.add('CMD', state.player.spec.name + ' deployed. Capture all 5 worlds in 14 cycles.', 'info');
      GW.Log.add('SCAN', 'Press SPACE to scan for hidden ship attachments & fuel.', 'scan');
    }
    GW.Hud.render(state, 0);
  }

  function returnToMenu() {
    state.phase = 'menu';
    state.stagedMode = null;
    camOverride = null;
    endOverlay.style.display = 'none';
    GW.MapOverlay.setVisible(state, false);
    GW.Hud.setPlayingVisible(false);
    shipSelectOverlay.style.display = 'flex';
    buildPreviewShip(state.selectedVariant);
    renderShipSelectCards();
  }

  // Screenshot staging presets via ?stage=cover|battle|danger|map
  function applyStagePreset(stage) {
    state.stagedMode = stage;

    if (stage === 'cover') {
      startMission('interceptor', true);
      GW.Planets.completeCapture(scene, state, state.planets[0], true); // Vaelora
      GW.Planets.completeCapture(scene, state, state.planets[1], true); // Khorath
      state.credits = 630;
      state.kills = 9;
      state.fuel = 86;
      state.cycle = 5;
      state.timeRemaining = 285;
      state.navTargetId = 'pyrrhos';
      GW.Attachments.grantAttachment(scene, state, 'twin_lance', true);

      const p = state.player;
      p.mesh.position.set(84, 2, -138);
      p.mesh.rotation.set(0, Math.PI * 0.82, -0.24);
      for (let i = 0; i < 8; i++) {
        GW.Art.spawnThrustParticle(scene, state, new THREE.Vector3(80 - i * 3, 1.5, -130 + i * 3.5), new THREE.Vector3(-4, 0, 5), 0x38f3ff, 1.4);
      }
      GW.Log.add('CMD', 'Vaelora & Khorath secured. Plotting jump to Pyrrhos.', 'info');
      GW.Log.add('PICKUP', 'Discovered Twin Lance (+1 plasma lance, +20% speed)!', 'pickup');
      GW.Log.add('CAPTURE', 'Khorath claimed! +380 Cr, +40% Fuel.', 'capture');
      GW.Log.add('KILL', 'Destroyed Heavy Cruiser (+120 Cr).', 'kill');
      camOverride = { pos: new THREE.Vector3(64, 22, -96), look: new THREE.Vector3(124, 2, -184) };
    } else if (stage === 'battle') {
      startMission('dreadnought', true);
      GW.Planets.completeCapture(scene, state, state.planets[0], true);
      state.credits = 490;
      state.kills = 6;
      state.fuel = 68;
      state.cycle = 6;
      state.timeRemaining = 248;
      state.navTargetId = 'khorath';
      GW.Attachments.grantAttachment(scene, state, 'siege_cannon', true);

      const p = state.player;
      p.hp = 176;
      p.mesh.position.set(-228, 0, -252);
      p.mesh.rotation.y = Math.PI * 0.78;
      // Place signature crate visible in foreground
      const crate = state.crates[1];
      if (crate) {
        crate.x = -196; crate.z = -242; crate.revealed = true;
        crate.mesh.position.set(crate.x, 1, crate.z);
      }
      // Trigger visible scan ring & fire bolts + explosion
      GW.Scan.spawnScanVisual(scene, state, p.mesh.position, 145, 0x38d6ff);
      const aimDir = new THREE.Vector3(-0.7, 0, -0.7).normalize();
      for (let b = 0; b < 3; b++) {
        GW.Combat.spawnProjectile(scene, state, {
          pos: p.mesh.position.clone().addScaledVector(aimDir, 10 + b * 14),
          dir: aimDir, speed: 200, range: 200, damage: 45, fromPlayer: true, color: 0xffaa3b, radius: 1.3
        });
      }
      GW.Art.spawnExplosion(scene, state, new THREE.Vector3(-258, 2, -282), 0xff6b4a, 24, 30);
      GW.Log.add('SCAN', 'Located Flak Shield Crate (34u).', 'scan');
      GW.Log.add('PICKUP', 'Discovered Siege Cannon (+65% dmg, splash)!', 'pickup');
      GW.Log.add('KILL', 'Khorath turret destroyed (2 left).', 'kill');
      camOverride = { pos: new THREE.Vector3(-186, 36, -206), look: new THREE.Vector3(-242, 0, -274) };
    } else if (stage === 'danger') {
      startMission('interceptor', true);
      GW.Planets.completeCapture(scene, state, state.planets[0], true);
      state.credits = 340;
      state.kills = 5;
      state.fuel = 14;
      state.cycle = 11;
      state.timeRemaining = 108;
      state.navTargetId = 'vaelora';
      const p = state.player;
      p.hp = 24;
      p.mesh.position.set(78, 0, -248);
      p.mesh.rotation.y = 0.72;
      // Move a fuel pod straight ahead toward allied Vaelora
      const pod = state.fuelPods[0];
      if (pod) { pod.x = 104; pod.z = -222; pod.revealed = true; pod.mesh.position.set(104, 0, -222); }
      // Place pursuing enemy raiders behind
      if (state.enemies[2]) {
        state.enemies[2].mesh.position.set(44, 0, -274);
        state.enemies[2].mesh.rotation.y = 0.75;
      }
      if (state.enemies[3]) {
        state.enemies[3].mesh.position.set(52, 0, -286);
        state.enemies[3].mesh.rotation.y = 0.68;
      }
      GW.Combat.spawnProjectile(scene, state, {
        pos: new THREE.Vector3(60, 0, -264), dir: new THREE.Vector3(0.7, 0, 0.7).normalize(),
        speed: 140, range: 120, damage: 10, fromPlayer: false, color: 0xff4b3e, radius: 1.0
      });
      GW.Hud.showBanner('CRITICAL: LOW WAR FUEL (14%) — REACH FUEL POD', 'warn', 99);
      GW.Log.add('ALERT', 'War Fuel critical (<25%)! Boost offline.', 'warn');
      GW.Log.add('ALERT', 'Cycle 10: Heavy blockade cruisers inbound!', 'warn');
      GW.Log.add('SCAN', 'Allied Vaelora refuel beacon 92u ahead.', 'scan');
      camOverride = { pos: new THREE.Vector3(46, 32, -296), look: new THREE.Vector3(96, 0, -226) };
    } else if (stage === 'map') {
      startMission('carrier', true);
      GW.Planets.completeCapture(scene, state, state.planets[0], true);
      GW.Planets.completeCapture(scene, state, state.planets[1], true);
      state.credits = 810;
      state.kills = 11;
      state.fuel = 64;
      state.cycle = 7;
      state.timeRemaining = 222;
      state.navTargetId = 'solara';
      state.player.mesh.position.set(-40, 0, -340);
      state.crates[0].revealed = true;
      state.crates[1].revealed = true;
      state.fuelPods[2].revealed = true;
      state.fuelPods[4].revealed = true;
      GW.Attachments.grantAttachment(scene, state, 'drone_bay', true);
      GW.Log.add('NAV', 'Plotted dotted jump route to Solara (601u).', 'scan');
      GW.Log.add('PICKUP', 'Discovered Drone Bay (+2 escort drones)!', 'pickup');
      GW.Log.add('CAPTURE', 'Khorath claimed! +380 Cr, +40% Fuel.', 'capture');
      GW.MapOverlay.setVisible(state, true);
      camOverride = { pos: new THREE.Vector3(-40, 56, -260), look: new THREE.Vector3(0, 0, -420) };
    }

    GW.MapOverlay.updateWorldWaypoint(scene, state);
    GW.Hud.render(state, 0);
  }

  // Input handlers
  const raycaster = new THREE.Raycaster();
  const aimPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const mouseNdc = new THREE.Vector2();

  window.addEventListener('mousemove', (ev) => {
    mouseNdc.x = (ev.clientX / window.innerWidth) * 2 - 1;
    mouseNdc.y = -(ev.clientY / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(mouseNdc, camera);
    raycaster.ray.intersectPlane(aimPlane, state.mouseWorld);
  });

  window.addEventListener('mousedown', (ev) => {
    if (ev.button === 0 && state.phase === 'play' && !state.mapOpen) {
      GW.Audio.init();
      state.mouseDown = true;
    }
  });
  window.addEventListener('mouseup', () => { state.mouseDown = false; });

  window.addEventListener('keydown', (ev) => {
    state.keys[ev.code] = true;
    GW.Audio.init();

    if (state.phase === 'menu') {
      const idx = ['Digit1', 'Digit2', 'Digit3', 'Digit4', 'Digit5'].indexOf(ev.code);
      if (idx !== -1) {
        state.selectedVariant = GW.Ships.VARIANT_ORDER[idx];
        renderShipSelectCards();
        buildPreviewShip(state.selectedVariant);
      } else if (ev.code === 'Enter') {
        startMission(state.selectedVariant);
      }
      return;
    }

    if (ev.code === 'KeyM' && (state.phase === 'play' || state.phase === 'pause')) {
      GW.MapOverlay.toggle(state);
    } else if (ev.code === 'Space' && state.phase === 'play' && !state.mapOpen) {
      ev.preventDefault();
      GW.Scan.triggerScan(scene, state, false);
    } else if (ev.code === 'KeyP' && (state.phase === 'play' || state.phase === 'pause')) {
      state.phase = state.phase === 'play' ? 'pause' : 'play';
      GW.Hud.showBanner(state.phase === 'pause' ? 'PAUSED [P TO RESUME]' : 'RESUMED', 'info', state.phase === 'pause' ? 999 : 1.2);
    } else if (ev.code === 'KeyR') {
      returnToMenu();
    }
  });

  window.addEventListener('keyup', (ev) => { state.keys[ev.code] = false; });

  launchBtn.addEventListener('click', () => {
    GW.Audio.init();
    startMission(state.selectedVariant);
  });

  restartBtn.addEventListener('click', returnToMenu);

  if (audioToggle) {
    audioToggle.addEventListener('click', () => {
      GW.Audio.setMuted(!GW.Audio.isMuted());
      audioToggle.textContent = GW.Audio.isMuted() ? '[SOUND OFF]' : '[SOUND ON]';
    });
  }

  window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // Boot sequence
  const params = new URLSearchParams(window.location.search);
  const stageParam = params.get('stage');
  if (stageParam && ['cover', 'battle', 'danger', 'map'].includes(stageParam)) {
    applyStagePreset(stageParam);
  } else {
    returnToMenu();
  }

  let lastTime = performance.now();
  function tick(now) {
    requestAnimationFrame(tick);
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;

    if (state.phase === 'menu') {
      camera.position.set(0, 16, 12);
      camera.lookAt(0, 6, -24);
      if (previewGroup) {
        previewGroup.rotation.y += dt * 0.75;
        previewGroup.position.y = 7.5 + Math.sin(now * 0.002) * 0.9;
      }
      GW.Art.updateEnvironment(now * 0.001, camera.position);
      renderer.render(scene, camera);
      window.__GW_READY = true;
      return;
    }

    if (state.phase === 'play' && !state.mapOpen && !state.stagedMode) {
      state.elapsed += dt;
      GW.Ships.updatePlayer(scene, state, dt);
      GW.Fuel.update(scene, state, dt);
      GW.Attachments.updateCrates(scene, state, dt);
      GW.Scan.update(scene, state, dt);
      GW.Combat.updateCombat(scene, state, dt, (reason) => endMission(false, reason));
      GW.Planets.updatePlanets(scene, state, dt, () => endMission(true, 'All 5 frontier planets of Aegis Reach captured!'));
      GW.Timer.update(
        state,
        dt,
        (tier) => GW.Combat.spawnEscalationWave(scene, state, tier),
        () => endMission(false, 'Blockade cycle timer expired before all 5 planets fell.')
      );
      GW.MapOverlay.updateWorldWaypoint(scene, state);
      GW.Hud.render(state, dt);
    } else if (state.stagedMode) {
      // Gentle visual motion only in staged screenshot mode
      for (const pl of state.planets) {
        pl.sphere.rotation.y += dt * 0.12;
        if (pl.moonPivot) pl.moonPivot.rotation.y += dt * 0.3;
      }
      for (const c of state.crates) {
        if (!c.collected) c.mesh.rotation.y += dt * 1.2;
      }
    }

    GW.Art.updateParticles(scene, state, dt);

    if (camOverride) {
      camera.position.copy(camOverride.pos);
      camera.lookAt(camOverride.look);
    } else if (state.player) {
      const targetCam = new THREE.Vector3(
        state.player.mesh.position.x,
        62,
        state.player.mesh.position.z + 82
      );
      camera.position.lerp(targetCam, Math.min(1, dt * 6.5));
      camera.lookAt(
        state.player.mesh.position.x,
        0,
        state.player.mesh.position.z - 18
      );
    }

    GW.Art.updateEnvironment(now * 0.001, camera.position);
    renderer.render(scene, camera);
    window.__GW_READY = true;
  }

  requestAnimationFrame(tick);
})();