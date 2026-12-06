// timer.js — the mission clock: 14 cycles x 30 seconds. Escalation every 3 cycles.
const GW = window.GW || (window.GW = {});

GW.Timer = {
  TOTAL: 420,
  CYCLE_LEN: 30,
  CYCLES: 14,

  init(s) {
    s.timer = this.TOTAL;
    s.cycle = 1;
    s.escalation = 1;
  },

  update(s, dt) {
    if (s.mode !== 'playing') return;
    s.timer = Math.max(0, s.timer - dt);
    const cycle = Math.min(this.CYCLES, Math.floor((this.TOTAL - s.timer) / this.CYCLE_LEN) + 1);
    if (cycle !== s.cycle) {
      s.cycle = cycle;
      if (cycle % 3 === 1 && cycle > 1) {
        s.escalation += 1;
        GW.Log.add('ENEMY ESCALATION — tier ' + s.escalation + ' (+damage, +speed)');
      }
    }
  },

  fmt(seconds) {
    const m = Math.floor(seconds / 60);
    const s = Math.floor(seconds % 60);
    return String(m).padStart(2, '0') + ':' + String(s).padStart(2, '0');
  },
};
