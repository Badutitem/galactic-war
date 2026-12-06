(function () {
  const GW = (window.GW = window.GW || {});

  let ctx = null;
  let muted = false;

  function ensureCtx() {
    if (muted) return null;
    if (!ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
    }
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    return ctx;
  }

  function playTone(freqStart, freqEnd, duration, type, volume, delay) {
    const ac = ensureCtx();
    if (!ac) return;
    const t0 = ac.currentTime + (delay || 0);
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sawtooth';
    osc.frequency.setValueAtTime(freqStart, t0);
    osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), t0 + duration);
    gain.gain.setValueAtTime(volume || 0.12, t0);
    gain.gain.exponentialRampToValueAtTime(0.001, t0 + duration);
    osc.connect(gain);
    gain.connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + duration + 0.02);
  }

  function playNoise(duration, volume, highpass) {
    const ac = ensureCtx();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    }
    const src = ac.createBufferSource();
    src.buffer = buf;

    const filter = ac.createBiquadFilter();
    filter.type = highpass ? 'bandpass' : 'lowpass';
    filter.frequency.value = highpass || 480;

    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume || 0.18, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ac.destination);
    src.start();
  }

  GW.Audio = {
    init: ensureCtx,
    setMuted(v) { muted = !!v; },
    isMuted() { return muted; },
    playLaser(variantId) {
      if (variantId === 'artillery') {
        playTone(640, 95, 0.24, 'sawtooth', 0.14);
        playTone(1280, 240, 0.12, 'triangle', 0.08);
      } else if (variantId === 'dreadnought') {
        playTone(260, 72, 0.19, 'square', 0.13);
      } else if (variantId === 'phantom') {
        playTone(920, 340, 0.11, 'sine', 0.09);
      } else {
        playTone(780, 220, 0.10, 'triangle', 0.10);
      }
    },
    playEnemyShot() {
      playTone(420, 140, 0.09, 'sawtooth', 0.05);
    },
    playHit() {
      playNoise(0.08, 0.09, 900);
    },
    playExplosion(big) {
      playNoise(big ? 0.55 : 0.26, big ? 0.24 : 0.14, 0);
      playTone(big ? 140 : 190, 32, big ? 0.42 : 0.20, 'sawtooth', big ? 0.14 : 0.09);
    },
    playScan() {
      playTone(340, 1080, 0.34, 'sine', 0.11);
      playTone(540, 1480, 0.26, 'triangle', 0.06, 0.08);
    },
    playPickup() {
      playTone(523, 659, 0.12, 'triangle', 0.13, 0);
      playTone(659, 880, 0.14, 'triangle', 0.13, 0.10);
      playTone(880, 1175, 0.22, 'sine', 0.14, 0.20);
    },
    playFuel() {
      playTone(392, 784, 0.18, 'sine', 0.11);
    },
    playCapture() {
      playTone(440, 440, 0.14, 'triangle', 0.14, 0);
      playTone(554, 554, 0.14, 'triangle', 0.14, 0.12);
      playTone(659, 880, 0.28, 'triangle', 0.16, 0.24);
    },
    playWarning() {
      playTone(520, 390, 0.16, 'square', 0.09);
    },
    playWin() {
      [523, 659, 784, 1046].forEach((f, i) => playTone(f, f * 1.02, 0.26, 'triangle', 0.14, i * 0.13));
    },
    playLose() {
      [392, 349, 293, 220].forEach((f, i) => playTone(f, f * 0.92, 0.28, 'sawtooth', 0.12, i * 0.16));
    }
  };
})();