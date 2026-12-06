(function () {
  const GW = (window.GW = window.GW || {});

  const TOTAL_CYCLES = 14;
  const CYCLE_SECONDS = 30;
  const TOTAL_TIME = TOTAL_CYCLES * CYCLE_SECONDS; // 420s = 7:00

  function initState(state) {
    state.timeRemaining = TOTAL_TIME;
    state.cycle = 1;
    state.escalationTier = 0;
  }

  function update(state, dt, onEscalation, onExpire) {
    state.timeRemaining = Math.max(0, state.timeRemaining - dt);
    const elapsed = TOTAL_TIME - state.timeRemaining;
    const newCycle = Math.min(TOTAL_CYCLES, Math.floor(elapsed / CYCLE_SECONDS) + 1);

    if (newCycle !== state.cycle) {
      state.cycle = newCycle;
      if (newCycle === 6 && state.escalationTier < 1) {
        state.escalationTier = 1;
        GW.Log.add('ALERT', 'Cycle 06: Enemy patrol reinforcements launched!', 'warn');
        GW.Audio.playWarning();
        if (onEscalation) onEscalation(1);
      } else if (newCycle === 10 && state.escalationTier < 2) {
        state.escalationTier = 2;
        GW.Log.add('ALERT', 'Cycle 10: Heavy blockade cruisers inbound!', 'warn');
        GW.Audio.playWarning();
        if (onEscalation) onEscalation(2);
      }
    }

    if (state.timeRemaining <= 0 && onExpire) {
      onExpire();
    }
  }

  function formatTime(sec) {
    const s = Math.max(0, Math.ceil(sec));
    const m = Math.floor(s / 60);
    const r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  GW.Timer = {
    TOTAL_CYCLES,
    CYCLE_SECONDS,
    TOTAL_TIME,
    initState,
    update,
    formatTime
  };
})();