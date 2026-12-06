(function () {
  const GW = (window.GW = window.GW || {});

  let overlayEl = null;
  let canvasEl = null;
  let readoutEl = null;
  let waypointLine = null;

  // Map projection bounds (world X: -650..650, world Z: -1080..180)
  const BOUNDS = { minX: -660, maxX: 660, minZ: -1080, maxZ: 160 };

  function worldToMap(wx, wz, w, h) {
    const pad = 48;
    const nx = (wx - BOUNDS.minX) / (BOUNDS.maxX - BOUNDS.minX);
    const nz = (wz - BOUNDS.minZ) / (BOUNDS.maxZ - BOUNDS.minZ);
    return [pad + nx * (w - pad * 2), pad + nz * (h - pad * 2)];
  }

  function init(state) {
    overlayEl = document.getElementById('sector-map-overlay');
    canvasEl = document.getElementById('sector-map-canvas');
    readoutEl = document.getElementById('map-route-readout');

    const closeBtn = document.getElementById('close-map-btn');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        if (state.mapOpen) toggle(state);
      });
    }

    if (canvasEl) {
      canvasEl.addEventListener('click', (ev) => {
        const rect = canvasEl.getBoundingClientRect();
        const sx = ((ev.clientX - rect.left) / rect.width) * canvasEl.width;
        const sy = ((ev.clientY - rect.top) / rect.height) * canvasEl.height;

        let picked = null;
        let bestD = 42;
        for (const pl of state.planets) {
          const [mx, my] = worldToMap(pl.x, pl.z, canvasEl.width, canvasEl.height);
          const d = Math.hypot(mx - sx, my - sy);
          if (d < bestD) {
            bestD = d;
            picked = pl;
          }
        }
        if (picked) {
          state.navTargetId = picked.id;
          GW.Log.add('NAV', 'Plotted dotted jump route to ' + picked.name + '.', 'scan');
          render(state);
        }
      });
    }
  }

  function setVisible(state, open) {
    state.mapOpen = !!open;
    if (overlayEl) overlayEl.style.display = state.mapOpen ? 'flex' : 'none';
    if (state.mapOpen) render(state);
  }

  function toggle(state) {
    setVisible(state, !state.mapOpen);
  }

  function render(state) {
    if (!canvasEl || !state.player) return;
    const ctx = canvasEl.getContext('2d');
    const w = canvasEl.width;
    const h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    // Subtle tactical grid
    ctx.strokeStyle = 'rgba(56, 214, 255, 0.14)';
    ctx.lineWidth = 1;
    for (let x = 40; x < w; x += 65) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke();
    }
    for (let y = 30; y < h; y += 55) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    const px = state.player.mesh.position.x;
    const pz = state.player.mesh.position.z;
    const [pmx, pmy] = worldToMap(px, pz, w, h);

    // Dotted route path to active target
    const targetPl = state.planets.find((p) => p.id === state.navTargetId);
    if (targetPl) {
      const [tmx, tmy] = worldToMap(targetPl.x, targetPl.z, w, h);
      ctx.save();
      ctx.setLineDash([10, 8]);
      ctx.strokeStyle = '#ffd447';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pmx, pmy);
      ctx.lineTo(tmx, tmy);
      ctx.stroke();
      ctx.restore();

      const dist = Math.round(Math.hypot(targetPl.x - px, targetPl.z - pz));
      const estFuel = Math.round((dist / state.player.spec.speed) * 2.1 * state.player.spec.fuelBurn);
      if (readoutEl) {
        readoutEl.innerHTML =
          '<span style="color:#ffd447;">TARGET: ' + targetPl.name.toUpperCase() +
          ' (' + (targetPl.owner === 'allied' ? 'ALLIED REFUEL' : targetPl.turretsAlive + ' TURRETS · REWARD ' + targetPl.credits + ' CR') + ')</span>' +
          '<span style="color:#38d6ff;">DISTANCE: ' + dist + 'u · EST. FUEL COST: ~' + estFuel + '%</span>';
      }
    } else if (readoutEl) {
      readoutEl.innerHTML =
        '<span>ACTIVE TARGET: NONE</span>' +
        '<span>CLICK ANY PLANET TO PLOT DOTTED ROUTE</span>';
    }

    // Fuel pods (revealed or nearby)
    for (const pod of state.fuelPods) {
      if (pod.collected) continue;
      if (!pod.revealed && Math.hypot(pod.x - px, pod.z - pz) > 240) continue;
      const [mx, my] = worldToMap(pod.x, pod.z, w, h);
      ctx.fillStyle = '#22f0c8';
      ctx.beginPath();
      ctx.arc(mx, my, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.font = '600 10px Segoe UI, sans-serif';
      ctx.fillStyle = '#9effec';
      ctx.fillText('FUEL', mx + 7, my + 3);
    }

    // Crates (revealed)
    for (const c of state.crates) {
      if (c.collected || !c.revealed) continue;
      const [mx, my] = worldToMap(c.x, c.z, w, h);
      ctx.fillStyle = c.kind === 'signature' ? '#ffd447' : '#6ae4ff';
      ctx.beginPath();
      ctx.moveTo(mx, my - 6);
      ctx.lineTo(mx + 6, my);
      ctx.lineTo(mx, my + 6);
      ctx.lineTo(mx - 6, my);
      ctx.closePath();
      ctx.fill();
      ctx.font = '700 11px Segoe UI, sans-serif';
      ctx.fillText(c.label, mx + 9, my + 4);
    }

    // Planets
    for (const pl of state.planets) {
      const [mx, my] = worldToMap(pl.x, pl.z, w, h);
      const r = 11 + pl.radius * 0.25;
      const color = pl.owner === 'allied' ? '#34f59a' : (pl.shieldDown ? '#ffd447' : '#ff4b3e');

      // Outer selection ring
      if (pl.id === state.navTargetId) {
        ctx.strokeStyle = '#ffd447';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(mx, my, r + 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      const grad = ctx.createRadialGradient(mx - r * 0.3, my - r * 0.3, 2, mx, my, r);
      grad.addColorStop(0, pl.texCfg.bandA);
      grad.addColorStop(1, pl.texCfg.baseColor);
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(mx, my, r, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 3;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '800 14px Segoe UI, sans-serif';
      ctx.fillText(pl.name.toUpperCase(), mx + r + 8, my - 2);
      ctx.font = '700 11px Segoe UI, sans-serif';
      ctx.fillStyle = color;
      const status = pl.owner === 'allied' ? 'ALLIED (+FUEL)' : (pl.turretsAlive + ' TURRETS · ' + pl.credits + ' CR');
      ctx.fillText(status, mx + r + 8, my + 13);
    }

    // Player marker
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#38d6ff';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pmx, pmy, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.font = '800 12px Segoe UI, sans-serif';
    ctx.fillStyle = '#38d6ff';
    ctx.fillText('YOU (' + state.player.spec.name.toUpperCase() + ')', pmx + 11, pmy + 4);
  }

  function updateWorldWaypoint(scene, state) {
    if (!state.player) return;
    if (waypointLine) {
      scene.remove(waypointLine);
      waypointLine.geometry.dispose();
      waypointLine = null;
    }

    const target = state.planets.find((p) => p.id === state.navTargetId);
    if (!target) return;

    const p0 = state.player.mesh.position.clone().setY(-2);
    const p1 = new THREE.Vector3(target.x, -2, target.z);
    const geo = new THREE.BufferGeometry().setFromPoints([p0, p1]);
    const mat = new THREE.LineDashedMaterial({
      color: 0xffd447,
      dashSize: 10,
      gapSize: 7,
      transparent: true,
      opacity: 0.72
    });
    waypointLine = new THREE.Line(geo, mat);
    waypointLine.computeLineDistances();
    scene.add(waypointLine);
  }

  GW.MapOverlay = {
    init,
    toggle,
    setVisible,
    render,
    updateWorldWaypoint
  };
})();