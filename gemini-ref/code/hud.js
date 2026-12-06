(function () {
  const GW = (window.GW = window.GW || {});

  let els = {};
  let bannerTimer = 0;

  function init() {
    els = {
      topHud: document.getElementById('top-hud'),
      bottomLeft: document.getElementById('bottom-left'),
      logPanel: document.getElementById('battle-log-panel'),
      fuelVal: document.getElementById('hud-fuel'),
      fuelBar: document.getElementById('hud-fuel-bar'),
      hullVal: document.getElementById('hud-hull'),
      hullBar: document.getElementById('hud-hull-bar'),
      credits: document.getElementById('hud-credits'),
      kills: document.getElementById('hud-kills'),
      territories: document.getElementById('hud-territories'),
      targetSub: document.getElementById('hud-target-sub'),
      cycle: document.getElementById('hud-cycle'),
      timer: document.getElementById('hud-timer'),
      shipName: document.getElementById('hud-ship-name'),
      scanCd: document.getElementById('hud-scan-cd'),
      att0: document.getElementById('hud-att-0'),
      att1: document.getElementById('hud-att-1'),
      radar: document.getElementById('radar-canvas'),
      banner: document.getElementById('context-banner'),
      capWrap: document.getElementById('capture-bar-wrap'),
      capName: document.getElementById('capture-planet-name'),
      capPct: document.getElementById('capture-pct'),
      capFill: document.getElementById('capture-fill')
    };
  }

  function setPlayingVisible(vis) {
    const d = vis ? 'flex' : 'none';
    if (els.topHud) els.topHud.style.display = d;
    if (els.bottomLeft) els.bottomLeft.style.display = d;
    if (els.logPanel) els.logPanel.style.display = vis ? 'block' : 'none';
  }

  function showBanner(text, kind, duration) {
    if (!els.banner) return;
    els.banner.textContent = text;
    els.banner.style.display = 'block';
    if (kind === 'warn') {
      els.banner.style.borderColor = '#ff3e55';
      els.banner.style.color = '#ffd4da';
      els.banner.style.background = 'rgba(72, 10, 22, 0.88)';
    } else if (kind === 'pickup') {
      els.banner.style.borderColor = '#ffd447';
      els.banner.style.color = '#fff2b8';
      els.banner.style.background = 'rgba(42, 32, 8, 0.88)';
    } else {
      els.banner.style.borderColor = '#34f59a';
      els.banner.style.color = '#c7ffe4';
      els.banner.style.background = 'rgba(8, 38, 28, 0.88)';
    }
    bannerTimer = duration || 2.4;
  }

  function renderRadar(state) {
    const canvas = els.radar;
    if (!canvas || !state.player) return;
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const rMax = w * 0.46;
    const radarRange = 850;

    ctx.clearRect(0, 0, w, h);

    // Concentric range rings
    ctx.strokeStyle = 'rgba(56, 214, 255, 0.22)';
    ctx.lineWidth = 1;
    [0.33, 0.66, 1].forEach((f) => {
      ctx.beginPath();
      ctx.arc(cx, cy, rMax * f, 0, Math.PI * 2);
      ctx.stroke();
    });

    const px = state.player.mesh.position.x;
    const pz = state.player.mesh.position.z;

    function toRadar(wx, wz) {
      const dx = wx - px;
      const dz = wz - pz;
      const d = Math.hypot(dx, dz);
      const scale = d > radarRange ? rMax / d : rMax / radarRange;
      return [cx + dx * scale, cy + dz * scale, d <= radarRange];
    }

    // Dotted route line to active nav target
    if (state.navTargetId) {
      const tpl = state.planets.find((p) => p.id === state.navTargetId);
      if (tpl) {
        const [tx, ty] = toRadar(tpl.x, tpl.z);
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#ffd447';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.lineTo(tx, ty);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Fuel pods
    for (const pod of state.fuelPods) {
      if (pod.collected) continue;
      const [rx, ry, inRange] = toRadar(pod.x, pod.z);
      if (!inRange && !pod.revealed) continue;
      ctx.fillStyle = '#22f0c8';
      ctx.fillRect(rx - 2, ry - 2, 4, 4);
    }

    // Crates
    for (const c of state.crates) {
      if (c.collected) continue;
      const [rx, ry, inRange] = toRadar(c.x, c.z);
      if (!c.revealed && !inRange) continue;
      ctx.fillStyle = c.kind === 'signature' ? '#ffd447' : '#7ae8ff';
      ctx.beginPath();
      ctx.moveTo(rx, ry - 4);
      ctx.lineTo(rx + 4, ry);
      ctx.lineTo(rx, ry + 4);
      ctx.lineTo(rx - 4, ry);
      ctx.closePath();
      ctx.fill();
    }

    // Enemies
    ctx.fillStyle = '#ff4b3e';
    for (const e of state.enemies) {
      const [rx, ry, inRange] = toRadar(e.mesh.position.x, e.mesh.position.z);
      if (!inRange) continue;
      ctx.beginPath();
      ctx.arc(rx, ry, e.kind === 'cruiser' ? 3.2 : 2.1, 0, Math.PI * 2);
      ctx.fill();
    }

    // Planets
    for (const pl of state.planets) {
      const [rx, ry] = toRadar(pl.x, pl.z);
      ctx.fillStyle = pl.owner === 'allied' ? '#34f59a' : (pl.shieldDown ? '#ffd447' : '#ff5548');
      ctx.beginPath();
      ctx.arc(rx, ry, 5.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.stroke();
    }

    // Player chevron
    const yaw = state.player.mesh.rotation.y;
    const fx = Math.sin(yaw);
    const fz = Math.cos(yaw);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(cx + fx * 6, cy + fz * 6);
    ctx.lineTo(cx - fx * 4 - fz * 4, cy - fz * 4 + fx * 4);
    ctx.lineTo(cx - fx * 4 + fz * 4, cy - fz * 4 - fx * 4);
    ctx.closePath();
    ctx.fill();
  }

  function render(state, dt) {
    if (!state.player) return;

    if (bannerTimer > 0) {
      bannerTimer -= dt || 0;
      if (bannerTimer <= 0 && els.banner) els.banner.style.display = 'none';
    }

    const fuelPct = Math.round((state.fuel / state.maxFuel) * 100);
    els.fuelVal.textContent = fuelPct + '%';
    els.fuelBar.style.width = fuelPct + '%';
    els.fuelVal.className = 'hud-value ' + (fuelPct <= 25 ? 'fuel-crit' : (fuelPct <= 50 ? 'fuel-warn' : 'fuel-ok'));
    els.fuelBar.style.background = fuelPct <= 25 ? '#ff4455' : (fuelPct <= 50 ? '#ffbe3b' : '#39f3b8');

    const hp = Math.ceil(state.player.hp);
    const maxHp = state.player.maxHp;
    const hpPct = Math.max(0, Math.min(100, (hp / maxHp) * 100));
    els.hullVal.textContent = hp + '/' + maxHp;
    els.hullBar.style.width = hpPct + '%';
    els.hullVal.style.color = hpPct <= 30 ? '#ff4455' : '#66d9ff';
    els.hullBar.style.background = hpPct <= 30 ? '#ff4455' : '#38d6ff';

    els.credits.textContent = state.credits.toLocaleString();
    els.kills.textContent = 'HOSTILES: ' + (state.enemies.length + state.turrets.length) + ' · KILLS: ' + state.kills;
    els.territories.textContent = state.capturedCount + '/5';

    const navPl = state.planets.find((p) => p.id === state.navTargetId);
    if (navPl) {
      const dist = Math.round(Math.hypot(navPl.x - state.player.mesh.position.x, navPl.z - state.player.mesh.position.z));
      els.targetSub.textContent = 'NAV: ' + navPl.name.toUpperCase() + ' (' + dist + 'u)';
    } else {
      els.targetSub.textContent = 'M: SET JUMP ROUTE';
    }

    els.cycle.textContent = String(state.cycle).padStart(2, '0') + '/' + GW.Timer.TOTAL_CYCLES;
    els.timer.textContent = GW.Timer.formatTime(state.timeRemaining);
    els.cycle.style.color = state.timeRemaining <= 60 ? '#ff4455' : '#ff9e4a';

    els.shipName.textContent = state.player.spec.name.toUpperCase();
    els.shipName.style.color = state.player.spec.colorCss;
    els.scanCd.textContent = state.player.scanCd <= 0 ? 'SCAN READY [SPACE]' : 'SCAN ' + state.player.scanCd.toFixed(1) + 's';

    // Signature attachment badges
    const sigIds = state.player.spec.attachments;
    [els.att0, els.att1].forEach((slotEl, idx) => {
      const id = sigIds[idx];
      const def = GW.Attachments.DEFS[id];
      const owned = state.player.hasAttachment(id);
      if (owned) {
        slotEl.className = 'att-slot active';
        slotEl.textContent = '★ ' + def.name + ': ' + def.desc;
      } else {
        slotEl.className = 'att-slot';
        slotEl.textContent = '[CRATE UNFOUND] ' + def.name;
      }
    });

    // Planet capture progress bar
    const capPl = state.activeCapturePlanet;
    if (capPl && capPl.owner === 'hostile') {
      els.capWrap.style.display = 'block';
      if (!capPl.shieldDown) {
        els.capName.textContent = capPl.name.toUpperCase() + ' — DESTROY ' + capPl.turretsAlive + ' TURRET(S) TO DROP SHIELD';
        els.capPct.textContent = 'LOCKED';
        els.capFill.style.width = '100%';
        els.capFill.style.background = '#ff4b3e';
      } else {
        const pct = Math.round(capPl.captureProgress);
        els.capName.textContent = 'CAPTURING ' + capPl.name.toUpperCase() + ' [SPACE TO SURGE]';
        els.capPct.textContent = pct + '%';
        els.capFill.style.width = pct + '%';
        els.capFill.style.background = '#34f59a';
      }
    } else {
      els.capWrap.style.display = 'none';
    }

    renderRadar(state);
  }

  GW.Hud = {
    init,
    setPlayingVisible,
    showBanner,
    render
  };
})();