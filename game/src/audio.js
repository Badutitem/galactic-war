// audio.js — all sounds are synthesized with the Web Audio API. No audio files.
const GW = window.GW || (window.GW = {});
let ctx = null;
let master = null;

function ac() {
  if (!ctx) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.22;
      master.connect(ctx.destination);
    } catch (e) { return null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, dur, type, vol, slideTo) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = type || 'square';
  o.frequency.setValueAtTime(freq, t0);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
  g.gain.setValueAtTime(vol || 0.5, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  o.connect(g); g.connect(master);
  o.start(t0); o.stop(t0 + dur + 0.02);
}

function noise(dur, vol, low) {
  const c = ac();
  if (!c) return;
  const t0 = c.currentTime;
  const len = Math.floor(c.sampleRate * dur);
  const buf = c.createBuffer(1, len, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = c.createBufferSource();
  src.buffer = buf;
  const f = c.createBiquadFilter();
  f.type = 'lowpass';
  f.frequency.value = low || 900;
  const g = c.createGain();
  g.gain.setValueAtTime(vol || 0.6, t0);
  g.gain.exponentialRampToValueAtTime(0.001, t0 + dur);
  src.connect(f); f.connect(g); g.connect(master);
  src.start(t0);
}

GW.Audio = {
  unlock() { ac(); },
  shoot() { tone(920, 0.07, 'square', 0.22, 420); },
  enemyShoot() { tone(300, 0.09, 'sawtooth', 0.12, 180); },
  explosion() { noise(0.45, 0.7, 700); tone(90, 0.35, 'sine', 0.5, 40); },
  pickup() {
    [523, 659, 784, 1046].forEach((f, i) => {
      setTimeout(() => tone(f, 0.16, 'triangle', 0.4), i * 70);
    });
  },
  scan() { tone(220, 0.5, 'sine', 0.3, 1400); },
  capture() {
    [392, 523, 659, 784].forEach((f, i) => {
      setTimeout(() => tone(f, 0.2, 'triangle', 0.4), i * 90);
    });
  },
  click() { tone(660, 0.05, 'square', 0.25); },
  alarm() { tone(440, 0.18, 'sawtooth', 0.3, 330); tone(440, 0.18, 'sawtooth', 0.3, 330); },
  victory() {
    [523, 659, 784, 1046, 1318].forEach((f, i) => {
      setTimeout(() => tone(f, 0.3, 'triangle', 0.4), i * 120);
    });
  },
  defeat() {
    [392, 330, 262, 196].forEach((f, i) => {
      setTimeout(() => tone(f, 0.35, 'sawtooth', 0.3), i * 160);
    });
  },
};
