(function () {
  const GW = (window.GW = window.GW || {});

  const PALETTE = {
    bgDeep: 0x121942,
    nebulaCyan: '#2ae0ff',
    nebulaMagenta: '#d44cff',
    nebulaGold: '#ffb444',
    allied: 0x34f59a,
    hostile: 0xff4b3e,
    crate: 0xffd447,
    fuel: 0x22f0c8,
    scan: 0x4be8ff
  };

  let skyDome = null;
  let starFieldFar = null;
  let starFieldNear = null;
  let gridHelper = null;
  let nebulaSprites = [];

  function createNebulaTexture() {
    const c = document.createElement('canvas');
    c.width = 2048;
    c.height = 1024;
    const ctx = c.getContext('2d');

    // Deep blue-violet gradient sky dome (never flat black)
    const grad = ctx.createLinearGradient(0, 0, 0, 1024);
    grad.addColorStop(0.0, '#101948');
    grad.addColorStop(0.28, '#232066');
    grad.addColorStop(0.50, '#2c2270');
    grad.addColorStop(0.74, '#1a2c64');
    grad.addColorStop(1.0, '#0f183d');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 2048, 1024);

    // Faint tilted milky band sweeping across the upper & mid sky
    ctx.save();
    ctx.translate(1024, 430);
    ctx.rotate(-0.24);
    const milky = ctx.createLinearGradient(0, -180, 0, 180);
    milky.addColorStop(0.0, 'rgba(130, 165, 255, 0)');
    milky.addColorStop(0.32, 'rgba(150, 175, 255, 0.16)');
    milky.addColorStop(0.50, 'rgba(225, 210, 255, 0.28)');
    milky.addColorStop(0.68, 'rgba(145, 195, 255, 0.15)');
    milky.addColorStop(1.0, 'rgba(120, 150, 255, 0)');
    ctx.fillStyle = milky;
    ctx.fillRect(-1400, -180, 2800, 360);

    // Dense stardust wisps inside the milky band
    for (let i = 0; i < 420; i++) {
      const mx = ((i * 223 + 17) % 2400) - 1200;
      const my = Math.sin(i * 0.71) * 95 + ((i * 41) % 60) - 30;
      const r = 18 + (i % 5) * 14;
      const mg = ctx.createRadialGradient(mx, my, 2, mx, my, r);
      mg.addColorStop(0, i % 3 === 0 ? 'rgba(255, 224, 175, 0.11)' : 'rgba(170, 218, 255, 0.11)');
      mg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // THREE LARGE soft colour clouds (cyan, magenta, gold) placed so they fill the frame
    const bigClouds = [
      // Cyan cloud sweeping upper-left & mid-left
      { x: 480, y: 360, rx: 520, ry: 270, rot: -0.22, inner: 'rgba(38, 224, 255, 0.42)', mid: 'rgba(28, 165, 255, 0.18)' },
      // Magenta cloud sweeping center & upper-mid
      { x: 1080, y: 330, rx: 560, ry: 290, rot: 0.16, inner: 'rgba(218, 72, 255, 0.40)', mid: 'rgba(148, 52, 235, 0.17)' },
      // Gold cloud glowing right & horizon
      { x: 1620, y: 390, rx: 500, ry: 260, rot: -0.15, inner: 'rgba(255, 182, 66, 0.38)', mid: 'rgba(255, 118, 54, 0.16)' }
    ];

    for (const cl of bigClouds) {
      ctx.save();
      ctx.translate(cl.x, cl.y);
      ctx.rotate(cl.rot);
      ctx.scale(1, cl.ry / cl.rx);
      const g = ctx.createRadialGradient(0, 0, 20, 0, 0, cl.rx);
      g.addColorStop(0.0, cl.inner);
      g.addColorStop(0.45, cl.mid);
      g.addColorStop(1.0, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, cl.rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Crisp painted star clusters across sky dome
    for (let i = 0; i < 1200; i++) {
      const sx = (i * 397 + 43) % 2048;
      const sy = (i * 613 + 71) % 1024;
      const size = i % 11 === 0 ? 2.4 : (i % 4 === 0 ? 1.5 : 0.9);
      ctx.fillStyle = i % 9 === 0 ? '#9be7ff' : (i % 13 === 0 ? '#ffe4a8' : (i % 17 === 0 ? '#f4bfff' : '#ffffff'));
      ctx.globalAlpha = 0.55 + (i % 5) * 0.1;
      ctx.fillRect(sx, sy, size, size);
    }
    ctx.globalAlpha = 1;

    const tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  }

  function createCloudSpriteTexture(rgbStr) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
    g.addColorStop(0.0, 'rgba(' + rgbStr + ', 0.42)');
    g.addColorStop(0.45, 'rgba(' + rgbStr + ', 0.16)');
    g.addColorStop(1.0, 'rgba(' + rgbStr + ', 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function createHaloTexture(colorHex) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const col = new THREE.Color(colorHex);
    const r = Math.round(col.r * 255);
    const g = Math.round(col.g * 255);
    const b = Math.round(col.b * 255);
    const grad = ctx.createRadialGradient(128, 128, 42, 128, 128, 126);
    grad.addColorStop(0.0, 'rgba(' + r + ',' + g + ',' + b + ', 0.0)');
    grad.addColorStop(0.42, 'rgba(' + r + ',' + g + ',' + b + ', 0.58)');
    grad.addColorStop(0.66, 'rgba(' + r + ',' + g + ',' + b + ', 0.24)');
    grad.addColorStop(1.0, 'rgba(' + r + ',' + g + ',' + b + ', 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  function paintContinentsTexture(ctx, cfg) {
    const w = 1024;
    const h = 512;

    // Rich smooth emerald ocean gradient with subtle latitude depth
    const seaGrad = ctx.createLinearGradient(0, 0, 0, h);
    seaGrad.addColorStop(0.0, '#1aa87e');
    seaGrad.addColorStop(0.25, '#0d6b53');
    seaGrad.addColorStop(0.5, '#128567');
    seaGrad.addColorStop(0.75, '#0d6b53');
    seaGrad.addColorStop(1.0, '#1aa87e');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, 0, w, h);

    // Smooth curved ocean current patches (clean edges, no blotches)
    const seas = [
      { x: 240, y: 150, rx: 145, ry: 44, rot: -0.15 },
      { x: 740, y: 340, rx: 165, ry: 48, rot: 0.18 },
      { x: 520, y: 210, rx: 110, ry: 32, rot: 0.08 }
    ];
    for (const s of seas) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.rot);
      ctx.fillStyle = '#1fb588';
      ctx.beginPath();
      ctx.ellipse(0, 0, s.rx, s.ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // Clean gold landmass shapes with smooth harmonic contours & crisp coastline
    const continents = [
      { cx: 185, cy: 255, rx: 115, ry: 78, p1: 0.4, p2: 1.1 },
      { cx: 470, cy: 165, rx: 95, ry: 62, p1: 1.7, p2: 0.3 },
      { cx: 560, cy: 335, rx: 125, ry: 72, p1: 2.4, p2: 1.8 },
      { cx: 835, cy: 210, rx: 112, ry: 76, p1: 0.9, p2: 2.5 },
      { cx: 340, cy: 375, rx: 68, ry: 40, p1: 1.2, p2: 0.7 }
    ];

    for (const ct of continents) {
      const steps = 48;
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const a = (i / steps) * Math.PI * 2;
        const mod = 1 + 0.18 * Math.sin(2 * a + ct.p1) + 0.10 * Math.cos(3 * a + ct.p2);
        const px = ct.cx + Math.cos(a) * ct.rx * mod;
        const py = ct.cy + Math.sin(a) * ct.ry * mod;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();

      // Shallow turquoise coastal shelf halo
      ctx.lineWidth = 10;
      ctx.strokeStyle = '#4ef5c0';
      ctx.stroke();

      // Clean warm gold landmass fill
      const lg = ctx.createLinearGradient(ct.cx - ct.rx, ct.cy - ct.ry, ct.cx + ct.rx, ct.cy + ct.ry);
      lg.addColorStop(0.0, '#ffe378');
      lg.addColorStop(0.55, '#f2b838');
      lg.addColorStop(1.0, '#cc841d');
      ctx.fillStyle = lg;
      ctx.fill();

      // Crisp pale-gold coastline border
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = '#fff5bd';
      ctx.stroke();
    }

    // Crisp polar ice caps
    ctx.fillStyle = cfg.poleColor || '#d8fff0';
    ctx.fillRect(0, 0, w, 26);
    ctx.fillRect(0, h - 26, w, 26);
  }

  function paintSpiralTexture(ctx, cfg) {
    const w = 1024;
    const h = 512;

    // Deep indigo-violet sky base
    const bg = ctx.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0.0, '#362285');
    bg.addColorStop(0.28, '#281866');
    bg.addColorStop(0.50, '#3c258c');
    bg.addColorStop(0.72, '#281866');
    bg.addColorStop(1.0, '#362285');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);

    // Crisp sharp-edged curved latitude ribbons
    const bands = [
      { y: 82, h: 16, col: '#5a3ec8' },
      { y: 158, h: 14, col: '#4a31ad' },
      { y: 248, h: 20, col: '#6947db' },
      { y: 342, h: 14, col: '#4a31ad' },
      { y: 416, h: 16, col: '#5a3ec8' }
    ];
    for (const b of bands) {
      ctx.fillStyle = b.col;
      ctx.beginPath();
      ctx.moveTo(0, b.y);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, b.y + Math.sin((x / w) * Math.PI * 4) * 10);
      }
      for (let x = w; x >= 0; x -= 32) {
        ctx.lineTo(x, b.y + b.h + Math.sin((x / w) * Math.PI * 4) * 10);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Crisp spiral storm vortices with sharp curved arms (no blur, no smear)
    const spirals = [
      { cx: 260, cy: 256, rMax: 108, arms: 2, dir: 1 },
      { cx: 615, cy: 185, rMax: 84, arms: 2, dir: -1 },
      { cx: 830, cy: 325, rMax: 92, arms: 2, dir: 1 }
    ];

    for (const sp of spirals) {
      for (let arm = 0; arm < sp.arms; arm++) {
        const baseA = (arm / sp.arms) * Math.PI * 2;
        // Outer lavender-cyan ribbon
        ctx.beginPath();
        for (let t = 0; t <= 64; t++) {
          const f = t / 64;
          const r = 6 + f * sp.rMax;
          const ang = baseA + sp.dir * f * Math.PI * 2.5;
          const px = sp.cx + Math.cos(ang) * r;
          const py = sp.cy + Math.sin(ang) * r * 0.78;
          if (t === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.lineCap = 'round';
        ctx.lineWidth = 7.5;
        ctx.strokeStyle = '#a87dff';
        ctx.stroke();

        // Crisp white-cyan inner spiral arm
        ctx.lineWidth = 3.2;
        ctx.strokeStyle = arm % 2 === 0 ? '#f3ebff' : '#7ae7ff';
        ctx.stroke();
      }
      // Crisp vortex eye
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(sp.cx, sp.cy, 6.5, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.fillStyle = cfg.poleColor || '#efe5ff';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
  }

  function paintGeneralPlanetTexture(ctx, cfg) {
    const w = 1024;
    const h = 512;
    ctx.fillStyle = cfg.baseColor;
    ctx.fillRect(0, 0, w, h);

    // Crisp wavy atmospheric or geological bands
    for (let i = 0; i < 11; i++) {
      const y0 = 28 + i * 42;
      const bh = 16 + (i % 3) * 6;
      ctx.fillStyle = i % 2 === 0 ? cfg.bandA : cfg.bandB;
      ctx.beginPath();
      ctx.moveTo(0, y0);
      for (let x = 0; x <= w; x += 32) {
        ctx.lineTo(x, y0 + Math.sin((x / w) * Math.PI * 4 + i) * 9);
      }
      for (let x = w; x >= 0; x -= 32) {
        ctx.lineTo(x, y0 + bh + Math.sin((x / w) * Math.PI * 4 + i) * 9);
      }
      ctx.closePath();
      ctx.fill();
    }

    // Crisp curved cyclone swirls or magma/reef arcs
    for (let i = 0; i < 12; i++) {
      const cx = (i * 173 + 85) % w;
      const cy = 65 + ((i * 97) % (h - 130));
      const rx = 38 + (i % 3) * 18;
      const ry = 14 + (i % 2) * 8;
      ctx.strokeStyle = i % 2 === 0 ? cfg.swirlColor : cfg.accentColor;
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, (i % 3 - 1) * 0.2, 0.2, Math.PI * 1.45);
      ctx.stroke();
    }

    // Crisp ringed craters
    for (let i = 0; i < 18; i++) {
      const x = (i * 211 + 52) % w;
      const y = 44 + ((i * 83) % (h - 88));
      const r = 8 + (i % 4) * 4;
      ctx.fillStyle = cfg.craterFill || 'rgba(10, 18, 42, 0.35)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2.4;
      ctx.strokeStyle = cfg.craterColor;
      ctx.stroke();
    }

    ctx.fillStyle = cfg.poleColor || '#e4f8ff';
    ctx.fillRect(0, 0, w, 24);
    ctx.fillRect(0, h - 24, w, 24);
  }

  function createPlanetTexture(cfg) {
    const c = document.createElement('canvas');
    c.width = 1024;
    c.height = 512;
    const ctx = c.getContext('2d');

    if (cfg.style === 'continents') {
      paintContinentsTexture(ctx, cfg);
    } else if (cfg.style === 'spiral') {
      paintSpiralTexture(ctx, cfg);
    } else {
      paintGeneralPlanetTexture(ctx, cfg);
    }

    return new THREE.CanvasTexture(c);
  }

  function createRingTexture(colA, colB) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 32;
    const ctx = c.getContext('2d');
    for (let x = 0; x < 512; x++) {
      const t = x / 511;
      const alpha = Math.sin(t * Math.PI) * (0.4 + 0.5 * Math.abs(Math.sin(t * 34)));
      ctx.fillStyle = x % 14 < 8 ? colA : colB;
      ctx.globalAlpha = Math.max(0, Math.min(0.92, alpha));
      ctx.fillRect(x, 0, 1, 32);
    }
    return new THREE.CanvasTexture(c);
  }

  function buildStarLayer(count, spread, yMin, yMax, size) {
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const starPalette = [
      new THREE.Color(0xffffff),
      new THREE.Color(0xa6e7ff),
      new THREE.Color(0xffe7a8),
      new THREE.Color(0xe6b8ff)
    ];
    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * spread;
      pos[i * 3 + 1] = yMin + Math.random() * (yMax - yMin);
      pos[i * 3 + 2] = (Math.random() - 0.5) * spread;
      const c = starPalette[i % starPalette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({
      size,
      vertexColors: true,
      transparent: true,
      opacity: 0.94
    });
    return new THREE.Points(geo, mat);
  }

  function initEnvironment(scene) {
    scene.background = new THREE.Color(PALETTE.bgDeep);
    scene.fog = new THREE.FogExp2(0x1a2658, 0.00032);

    const skyGeo = new THREE.SphereGeometry(2500, 40, 24);
    const skyMat = new THREE.MeshBasicMaterial({
      map: createNebulaTexture(),
      side: THREE.BackSide,
      depthWrite: false
    });
    skyDome = new THREE.Mesh(skyGeo, skyMat);
    scene.add(skyDome);

    // 2700+ stars across two parallax depth layers
    starFieldFar = buildStarLayer(1750, 2800, -320, 520, 3.2);
    starFieldNear = buildStarLayer(960, 2100, -100, 220, 2.4);
    scene.add(starFieldFar);
    scene.add(starFieldNear);

    // Three large luminous 3D cloud billboards positioned across the upper horizon
    nebulaSprites = [];
    const cloudSpecs = [
      { rgb: '38, 224, 255', offset: new THREE.Vector3(-420, 140, -680), scale: 950 },
      { rgb: '218, 76, 255', offset: new THREE.Vector3(20, 175, -760), scale: 1050 },
      { rgb: '255, 182, 66', offset: new THREE.Vector3(460, 130, -640), scale: 920 }
    ];
    for (const cs of cloudSpecs) {
      const mat = new THREE.SpriteMaterial({
        map: createCloudSpriteTexture(cs.rgb),
        transparent: true,
        opacity: 0.65,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const spr = new THREE.Sprite(mat);
      spr.scale.set(cs.scale * 1.4, cs.scale * 0.85, 1);
      spr.position.copy(cs.offset);
      scene.add(spr);
      nebulaSprites.push({ sprite: spr, offset: cs.offset });
    }

    // Tactical sector grid below orbital plane
    gridHelper = new THREE.GridHelper(2600, 52, 0x3b88d8, 0x1d3f75);
    gridHelper.position.y = -24;
    gridHelper.material.transparent = true;
    gridHelper.material.opacity = 0.28;
    scene.add(gridHelper);

    // Raised ambient & hemisphere lighting + vivid rim lights so nothing is murky
    const ambient = new THREE.AmbientLight(0x708cd4, 0.72);
    scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xaad8ff, 0x432f7a, 1.35);
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfff4e0, 1.85);
    sun.position.set(280, 340, 240);
    scene.add(sun);

    const rimCyan = new THREE.DirectionalLight(0x4be2ff, 1.12);
    rimCyan.position.set(-340, 130, -280);
    scene.add(rimCyan);

    const rimViolet = new THREE.DirectionalLight(0xc86eff, 0.58);
    rimViolet.position.set(220, 90, -340);
    scene.add(rimViolet);
  }

  function updateEnvironment(time, camPos) {
    if (skyDome) {
      skyDome.position.copy(camPos);
      skyDome.rotation.y = time * 0.003;
    }
    for (const ns of nebulaSprites) {
      ns.sprite.position.set(
        camPos.x + ns.offset.x,
        camPos.y + ns.offset.y,
        camPos.z + ns.offset.z
      );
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
    createHaloTexture,
    spawnExplosion,
    spawnThrustParticle,
    updateParticles
  };
})();