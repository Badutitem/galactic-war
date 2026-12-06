// hud.js — HUD numbers, hull/fuel bars, banner, mini-radar, ship select,
// victory/defeat screens, red damage vignette.
const GW = window.GW || (window.GW = {});
let S = null;
let els = {};
let bannerTimer = null;
let radarTick = 0;

function $(id) { return document.getElementById(id); }

GW.HUD = {
  init(s) {
    S = s;
    els = {
      shipName: $('ship-name'), hullFill: $('hull-fill'), hullText: $('hull-text'),
      fuelText: $('fuel-text'), fuelFill: $('fuel-fill'), creditsText: $('credits-text'),
      terrText: $('terr-text'), killsText: $('kills-text'),
      timerText: $('timer-text'), cycleText: $('cycle-text'),
      banner: $('banner'), vignette: $('vignette'), reticle: $('reticle'),
      radar: $('radar'), select: $('select-screen'), cards: $('ship-cards'),
      end: $('end-screen'), endTitle: $('end-title'), endSub: $('end-sub'),
      pause: $('pause-screen'),
    };
    this.buildShipCards();
    $('restart-btn').addEventListener('click', () => GW.Main.restart());
  },

  buildShipCards() {
    els.cards.innerHTML = '';
    GW.Ships.defs.forEach((def, i) => {
      const card = document.createElement('div');
      card.className = 'ship-card';
      card.innerHTML =
        '<div class="sc-name"><span class="sc-dot" style="background:' + def.css + '"></span>' + def.name + '</div>' +
        '<div class="sc-role">' + def.callsign + ' — ' + def.role + '</div>' +
        '<div class="sc-stat">HP ' + def.hp + ' &nbsp;·&nbsp; SPD ' + def.speed + '</div>' +
        '<div class="sc-stat">DMG ' + def.damage + ' &nbsp;·&nbsp; FIRE ' + def.fireRate + 's</div>' +
        '<div class="sc-stat">FUEL x' + def.fuelBurn + ' &nbsp;·&nbsp; BOOST x' + def.boost + '</div>' +
        '<div class="sc-att">' + def.attachments.map(a => '◆ ' + a.name + ' — ' + a.desc).join('<br>') + '</div>';
      card.addEventListener('click', () => {
        GW.Audio.unlock();
        GW.Audio.click();
        GW.Main.pickShip(def.id);
      });
      els.cards.appendChild(card);
    });
    // Number keys 1-5 also pick a ship (handled in main.js).
  },

  showSelect() {
    els.select.classList.remove('hidden');
    els.end.classList.add('hidden');
    els.pause.classList.add('hidden');
  },

  hideSelect() { els.select.classList.add('hidden'); },

  showEnd(victory, sub) {
    els.endTitle.textContent = victory ? 'VICTORY — THE REACH IS YOURS' : 'DEFEAT';
    els.endTitle.style.color = victory ? '#39e75f' : '#ff5a5a';
    els.endSub.textContent = sub;
    els.end.classList.remove('hidden');
  },

  hideEnd() { els.end.classList.add('hidden'); },
  showPause() { els.pause.classList.remove('hidden'); },
  hidePause() { els.pause.classList.add('hidden'); },

  banner(text, ms) {
    els.banner.textContent = text;
    els.banner.style.display = 'block';
    if (bannerTimer) clearTimeout(bannerTimer);
    bannerTimer = setTimeout(() => { els.banner.style.display = 'none'; }, ms || 2200);
  },

  flashVignette() {
    els.vignette.style.opacity = '1';
    setTimeout(() => { els.vignette.style.opacity = S && S.ship && S.ship.hull < 30 ? '0.55' : '0'; }, 130);
  },

  setVignette(on) {
    els.vignette.style.opacity = on ? '0.55' : '0';
  },

  update() {
    if (!S || !S.ship) return;
    const ship = S.ship;
    els.shipName.textContent = ship.def.name.toUpperCase() + ' — ' + ship.def.callsign.toUpperCase()
      + (ship.attachments.size ? '  ·  ' + [...ship.attachments].map(a => {
        const d = ship.def.attachments.find(x => x.id === a);
        return d ? d.name.toUpperCase() : a;
      }).join(' + ') : '');
    const hullPct = Math.max(0, ship.hull / ship.maxHull * 100);
    els.hullFill.style.width = hullPct + '%';
    els.hullText.textContent = Math.ceil(ship.hull) + ' / ' + ship.maxHull;
    els.hullText.classList.toggle('warn', hullPct < 30);
    els.fuelText.textContent = Math.round(S.fuel);
    els.fuelFill.style.width = S.fuel + '%';
    els.fuelText.classList.toggle('warn', S.fuel < 25);
    els.creditsText.textContent = S.credits;
    els.terrText.textContent = S.territories + '/5';
    els.killsText.textContent = S.kills;
    els.timerText.textContent = GW.Timer.fmt(S.timer);
    els.timerText.classList.toggle('warn', S.timer < 60);
    els.cycleText.textContent = 'CYCLE ' + S.cycle + '/14';
    // Reticle follows the mouse.
    els.reticle.style.left = S.input.mouse.x + 'px';
    els.reticle.style.top = S.input.mouse.y + 'px';
    // Danger vignette while fuel or hull is critical.
    if (S.mode === 'playing') {
      this.setVignette(S.fuel < 15 || ship.hull < 30);
    }
    // Radar at ~10 Hz.
    radarTick += 1;
    if (radarTick % 6 === 0) this.drawRadar();
  },

  drawRadar() {
    const cv = els.radar;
    if (!cv) return;
    const g = cv.getContext('2d');
    const W = 200, C = 100;
    g.clearRect(0, 0, W, W);
    g.strokeStyle = 'rgba(120,200,255,0.35)';
    g.lineWidth = 1;
    g.beginPath(); g.arc(C, C, 88, 0, Math.PI * 2); g.stroke();
    g.beginPath(); g.arc(C, C, 44, 0, Math.PI * 2); g.stroke();
    const toRadar = (x, z) => [C + x * 0.14, C + z * 0.14];
    // Planets.
    for (const p of S.planets) {
      const [x, y] = toRadar(p.def.x, p.def.z);
      g.fillStyle = p.captured ? '#39e75f' : '#ff5a5a';
      g.beginPath(); g.arc(x, y, p.captured ? 6 : 5, 0, Math.PI * 2); g.fill();
    }
    // Fuel pods (green diamonds).
    g.fillStyle = '#2aff7a';
    for (const pod of S.pods) {
      if (pod.taken) continue;
      const [x, y] = toRadar(pod.x, pod.z);
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-2.5, -2.5, 5, 5); g.restore();
    }
    // Crates (gold diamonds).
    g.fillStyle = '#ffd447';
    for (const c of S.crates) {
      if (!c.revealed || c.opened) continue;
      const [x, y] = toRadar(c.x, c.z);
      g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillRect(-3, -3, 6, 6); g.restore();
    }
    // Enemies (red dots).
    g.fillStyle = '#ff3333';
    for (const p of S.planets) {
      for (const r of p.raiders) {
        if (!r.alive) continue;
        const [x, y] = toRadar(r.mesh.position.x, r.mesh.position.z);
        g.fillRect(x - 1.5, y - 1.5, 3, 3);
      }
      for (const cr of p.cruisers) {
        if (!cr.alive) continue;
        const [x, y] = toRadar(cr.mesh.position.x, cr.mesh.position.z);
        g.fillRect(x - 2, y - 2, 4, 4);
      }
    }
    // Waypoint dashed line.
    if (S.waypoint) {
      const [x1, y1] = toRadar(S.ship.group.position.x, S.ship.group.position.z);
      const [x2, y2] = toRadar(S.waypoint.def.x, S.waypoint.def.z);
      g.strokeStyle = '#ffd447';
      g.setLineDash([5, 4]);
      g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke();
      g.setLineDash([]);
    }
    // Player (white triangle).
    const [px, py] = toRadar(S.ship.group.position.x, S.ship.group.position.z);
    g.fillStyle = '#ffffff';
    g.save();
    g.translate(px, py);
    g.rotate(-S.ship.heading);
    g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fill();
    g.restore();
  },
};
