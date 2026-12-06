(function () {
  const GW = (window.GW = window.GW || {});

  const PALETTE = {
    bgDeep: 0x0b1530,
    nebulaCyan: '#23c9ff',
    nebulaMagenta: '#b83cff',
    nebulaGold: '#ff9d3b',
    allied: 0x34f59a,
    hostile: 0xff4b3e,
    crate: 0xffd447,
    fuel: 0x22f0c8,
    scan: 0x4be8ff
  };

  let skyDome = null;
  let starFieldNear = null;
  let starFieldFar = null;
  let gridHelper = null;

  function createNebulaTexture() {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    const grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0, '#0a1432');
    grad.addColorStop(0.38, '#172b5c');
    grad.addColorStop(0.55, '#271e58');
    grad.addColorStop(0.75, '#13284f');
    grad.addColorStop(1, '#091229');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 512);

    const clouds = [
      { x: 220, y: 210, r: 240, col: 'rgba(42, 185, 255, 0.28)' },
      { x: 540, y: 260, r: 290, col: 'rgba(182, 68, 255, 0.25)' },
      { x: 820, y: 200, r: 220, col: 'rgba(255, 148, 60, 0.22)' },
      { x: 370, y: 310, r: 200, col: 'rgba(54, 240, 185, 0.18)' },
      { x: 700, y: 160, r: 230, col: 'rgba(72, 140, 255, 0.24)' }
    ];
    for (const cl of clouds) {
      const g = ctx.createRadialGradient(cl.x, cl.y, 12, cl.x, cl.y, cl.r);
      g.addColorStop(0, cl.col);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cl.x, cl.y, cl.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp painted stars inside sky dome
    for (let i = 0; i < 650; i++) {
      const sx = (i * 197 + 43) % 1024;
      const sy = (i * 313 + 71) % 512;
      const size = (i % 7 === 0) ? 2.1 : (i % 3 === 0 ? 1.3 : 0.8);
      ctx.fillStyle = i % 11 === 0 ? '#9be7ff' : (i % 13 === 0 ? '#ffe4a8' : '#ffffff');
      ctx.globalAlpha = 0.45 + (i % 5) * 0.11;
      ctx.fillRect(sx, sy, size, size);
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function createPlanetTexture(cfg) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');

    ctx.fillStyle = cfg.baseColor;
    ctx.fillRect(0, 0, 512, 256);

    // Atmospheric / geological horizontal bands
    for (let y = 0; y < 256; y += 6) {
      const wave = Math.sin(y * 0.08) * 0.5 + 0.5;
      ctx.fillStyle = y % 12 === 0 ? cfg.bandA : cfg.bandB;
      ctx.globalAlpha = 0.22 + wave * 0.28;
      ctx.fillRect(0, y, 512, 6 + (y % 5));
    }

    // Swirling storm / continent patches
    for (let i = 0; i < 28; i++) {
      const x = (i * 89 + 29) % 512;
      const y = 26 + ((i * 53) % 204);
      const rx = 22 + (i % 5) * 14;
      const ry = 8 + (i % 4) * 6;
      ctx.fillStyle = i % 2 === 0 ? cfg.swirlColor : cfg.accentColor;
      ctx.globalAlpha = 0.34;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, ry, (i % 3) * 0.25, 0, Math.PI * 2);
      ctx.fill();
    }

    // Craters / glowing fissures
    for (let i = 0; i < 36; i++) {
      const x = (i * 137 + 19) % 512;
      const y = 18 + ((i * 71) % 220);
      const r = 4 + (i % 6) * 2.4;
      ctx.globalAlpha = 0.42;
      ctx.strokeStyle = cfg.craterColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();

      ctx.globalAlpha = 0.24;
      ctx.fillStyle = cfg.craterFill || '#0b1020';
      ctx.fill();
    }

    // Polar caps
    ctx.globalAlpha = 0.48;
    const topCap = ctx.createLinearGradient(0, 0, 0, 32);
    topCap.addColorStop(0, cfg.poleColor || '#dff6ff');
    topCap.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = topCap;
    ctx.fillRect(0, 0, 512, 32);

    const botCap = ctx.createLinearGradient(0, 224, 0, 256);
    botCap.addColorStop(0, 'rgba(255,255,255,0)');
    botCap.addColorStop(1, cfg.poleColor || '#dff6ff');
    ctx.fillStyle = botCap;
    ctx.fillRect(0, 224, 512, 32);

    ctx.globalAlpha = 1;
    return new THREE.CanvasTexture(c);
  }

  function createRingTexture(colA, colB) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 32;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 256; x++) {
      const t = x / 255;
      const alpha = Math.sin(t * Math.PI) * (0.35 + 0.5 * Math.abs(Math.sin(t * 28)));
      ctx.fillStyle = x % 9 < 5 ? colA : colB;
      ctx.globalAlpha = Math.max(0, Math.min(0.85, alpha));
      ctx.fillRect(x, 0, 1, 32);
    }
    return new THREE.CanvasTexture(c);
  }

  function buildStarLayer(count, spread, yMin, yMax, size, color) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.PointsMaterial({ color, size, transparent: true, opacity: 0.85 });
    return new THREE.Points(geo, mat);
  }

  function initEnvironment(scene) {
    scene.background = new THREE.Color(PALETTE.bgDeep);
    scene.fog = new THREE.FogExp2(0x101d40, 0.00055);

    const skyGeo = new THREE.SphereGeometry(2400, 32, 20);
    const skyMat = new THREE.MeshBasicMaterial({
      map: createNebulaTexture(),
      side: THREE.BackSide,
      depthWrite: false
    });
    skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    starFieldFar = buildStarLayer(900, 2600, -320, 420, 3.0, 0xcbe8ff);
    starFieldNear = buildStarLayer(420, 2000, -110, 160, 2.2, 0xffe5b8);
    scene.add(starFieldFar);
    scene.add(starFieldNear);

    // Subtle tactical sector grid below orbital plane for clear motion & speed cues
    gridHelper = new THREE.GridHelper(2600, 52, 0x2a6fb8, 0x17315c);
    gridHelper.position.y = -24;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.28;
    scene.add(gridHelper);

    const hemi = new THREE.HemisphereLight(0x88c8ff, 0x241848, 0.95);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff1dc, 1.55);
    sun.position.set(280, 340, 220);
    scene.add(sun);

    const rim = new THREE.DirectionalLight(0x42b4ff, 0.72);
    rim.position.set(-320, 110, -280);
    scene.add(rim);
  }

  function updateEnvironment(time, camPos) {
    if (skyDome) {
      skyDome.position.copy(camPos);
      skyDome.rotation.y = time * 0.004;
    }
  }

  function spawnParticle(scene, state, pos, vel, color, size, life) {
    const geo = new THREE.SphereGeometry(size, 6, 6);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.copy(pos);
    scene.add(mesh);
    state.particles.push({ mesh, vel: vel.clone(), life, maxLife: life });
  }

  function spawnExplosion(scene, state, pos, color, count, speed) {
    const n = count || 14;
    const spd = speed || 45;
    for (let i = 0; i < n; i++) {
      const dir = new THREE.Vector3(
        (Math.random() - 0.5) * 2,
        (Math.random() - 0.35) * 1.4,
        (Math.random() - 0.5) * 2
      ).normalize().multiplyScalar(spd * (0.4 + Math.random() * 0.9));
      const c = i % 3 === 0 ? 0xffffff : (i % 2 === 0 ? 0xffb347 : color);
      spawnParticle(scene, state, pos, dir, c, 1.1 + Math.random() * 1.8, 0.35 + Math.random() * 0.45);
    }
  }

  function spawnThrustParticle(scene, state, pos, vel, color, size) {
    spawnParticle(scene, state, pos, vel, color, size || 0.85, 0.24 + Math.random() * 0.14);
  }

  function updateParticles(scene, state, dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        scene.remove(p.mesh);
        p.mesh.geometry.dispose();
        p.mesh.material.dispose();
        state.particles.splice(i, 1);
        continue;
      }
      p.mesh.position.addScaledVector(p.vel, dt);
      const t = p.life / p.maxLife;
      p.mesh.material.opacity = t;
      p.mesh.scale.setScalar(0.35 + t * 0.85);
    }
  }

  GW.Art = {
    PALETTE,
    initEnvironment,
    updateEnvironment,
    createPlanetTexture,
    createRingTexture,
    spawnExplosion,
    spawnThrustParticle,
    updateParticles
  };
})();