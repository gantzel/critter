// Procedural audio — no external files. Web Audio API generates everything.
// Browsers require a user gesture before AudioContext can sound, so we lazy-init
// on the first call.

const MUTE_KEY = 'runner.muted.v1';

let ctx = null;
let masterGain = null;
let musicGain = null;
let sfxGain = null;
let activeAmbient = null;     // { biomeId, nodes:[{osc,lfo,gain}] }
let muted = (() => {
  try { return localStorage.getItem(MUTE_KEY) === '1'; } catch { return false; }
})();

const MASTER_LEVEL = 0.5;

function ensureCtx() {
  if (ctx) return ctx;
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
  } catch { return null; }
  masterGain = ctx.createGain();
  masterGain.gain.value = muted ? 0 : MASTER_LEVEL;
  masterGain.connect(ctx.destination);
  musicGain = ctx.createGain();
  musicGain.gain.value = 0.45;
  musicGain.connect(masterGain);
  sfxGain = ctx.createGain();
  sfxGain.gain.value = 1.0;
  sfxGain.connect(masterGain);
  return ctx;
}

// resume the context on first user gesture — call this from click/keydown handlers
export function unlockAudio() {
  const c = ensureCtx();
  if (c && c.state === 'suspended') c.resume().catch(() => {});
}

export function isMuted() { return muted; }

export function setMuted(next) {
  muted = !!next;
  try { localStorage.setItem(MUTE_KEY, muted ? '1' : '0'); } catch {}
  if (masterGain) {
    masterGain.gain.setTargetAtTime(muted ? 0 : MASTER_LEVEL, ctx.currentTime, 0.08);
  }
}

export function toggleMute() {
  setMuted(!muted);
  return muted;
}

// ----------------- SFX -----------------

export function sfxJump() {
  const c = ensureCtx(); if (!c) return;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = 'sine';
  o.frequency.setValueAtTime(220, c.currentTime);
  o.frequency.exponentialRampToValueAtTime(680, c.currentTime + 0.12);
  g.gain.setValueAtTime(0.18, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.16);
  o.connect(g).connect(sfxGain);
  o.start(); o.stop(c.currentTime + 0.2);
}

export function sfxPickupPart() {
  const c = ensureCtx(); if (!c) return;
  for (let i = 0; i < 2; i++) {
    const o = c.createOscillator();
    const g = c.createGain();
    const f = 880 + i * 440;
    const t0 = c.currentTime + i * 0.05;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.13, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    o.connect(g).connect(sfxGain);
    o.start(t0); o.stop(t0 + 0.22);
  }
}

export function sfxPowerup() {
  const c = ensureCtx(); if (!c) return;
  const notes = [523, 659, 784, 1046]; // C E G C arpeggio
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = c.currentTime + i * 0.06;
    o.type = 'sine';
    o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.13, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.18);
    o.connect(g).connect(sfxGain);
    o.start(t0); o.stop(t0 + 0.2);
  });
}

export function sfxUnlock() {
  // bigger celebration: full chord + sparkle
  sfxPowerup();
  const c = ensureCtx(); if (!c) return;
  const notes = [1318, 1568, 2093];
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = c.currentTime + 0.25 + i * 0.04;
    o.type = 'triangle';
    o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.3);
    o.connect(g).connect(sfxGain);
    o.start(t0); o.stop(t0 + 0.32);
  });
}

export function sfxCrash() {
  const c = ensureCtx(); if (!c) return;
  const noise = c.createBufferSource();
  const buf = c.createBuffer(1, c.sampleRate * 0.45, c.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) {
    data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
  }
  noise.buffer = buf;
  const lp = c.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.setValueAtTime(2200, c.currentTime);
  lp.frequency.exponentialRampToValueAtTime(120, c.currentTime + 0.4);
  const g = c.createGain();
  g.gain.setValueAtTime(0.28, c.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, c.currentTime + 0.45);
  noise.connect(lp).connect(g).connect(sfxGain);
  noise.start();
}

export function sfxShieldBreak() {
  const c = ensureCtx(); if (!c) return;
  // descending chime
  const notes = [1568, 1175, 880];
  notes.forEach((f, i) => {
    const o = c.createOscillator();
    const g = c.createGain();
    const t0 = c.currentTime + i * 0.05;
    o.type = 'square';
    o.frequency.setValueAtTime(f, t0);
    g.gain.setValueAtTime(0.1, t0);
    g.gain.exponentialRampToValueAtTime(0.001, t0 + 0.2);
    o.connect(g).connect(sfxGain);
    o.start(t0); o.stop(t0 + 0.22);
  });
}

// ----------------- BIOME MUSIC -----------------

// Each biome's ambient pad uses a different chord, waveform, root note and
// LFO depth. The result is a slowly drifting tone that feels distinct without
// any imported audio.
const BIOME_PRESETS = {
  forest: {
    root: 220, type: 'sine',
    intervals: [1, 5/4, 3/2],          // C major triad
    lfoRate: 0.18, lfoDepth: 8,
    gain: 0.7,
  },
  ice: {
    root: 196, type: 'triangle',
    intervals: [1, 6/5, 3/2, 9/4],     // F minor + high 9th
    lfoRate: 0.22, lfoDepth: 14,
    gain: 0.75,
  },
  lava: {
    root: 98, type: 'sawtooth',
    intervals: [1, 6/5, 3/2],          // low E minor
    lfoRate: 0.12, lfoDepth: 22,
    gain: 0.8,
  },
  moon: {
    root: 261, type: 'sine',
    intervals: [1, 9/8, 4/3, 5/3],     // open suspended chord — spacious
    lfoRate: 0.08, lfoDepth: 18,
    gain: 0.7,
  },
};

function teardownAmbient(fadeSec = 1.2) {
  if (!activeAmbient) return;
  const c = ctx;
  const toStop = activeAmbient.nodes;
  activeAmbient = null;
  for (const n of toStop) {
    n.gain.gain.cancelScheduledValues(c.currentTime);
    n.gain.gain.setTargetAtTime(0, c.currentTime, fadeSec * 0.5);
  }
  setTimeout(() => {
    toStop.forEach(n => { try { n.osc.stop(); n.lfo.stop(); } catch {} });
  }, fadeSec * 1000 + 200);
}

export function setBiomeMusic(biomeId) {
  const c = ensureCtx(); if (!c) return;
  if (activeAmbient && activeAmbient.biomeId === biomeId) return;

  teardownAmbient(1.5);

  const preset = BIOME_PRESETS[biomeId] || BIOME_PRESETS.forest;
  const nodes = [];
  const perVoice = (preset.gain / preset.intervals.length) * 0.5;

  for (const ratio of preset.intervals) {
    const osc = c.createOscillator();
    osc.type = preset.type;
    osc.frequency.value = preset.root * ratio;
    osc.detune.value = (Math.random() - 0.5) * preset.lfoDepth;

    const gain = c.createGain();
    gain.gain.value = 0;
    gain.gain.setTargetAtTime(perVoice, c.currentTime, 2.5);

    // slow LFO on detune for subtle movement
    const lfo = c.createOscillator();
    const lfoGain = c.createGain();
    lfo.frequency.value = preset.lfoRate + Math.random() * 0.05;
    lfoGain.gain.value = preset.lfoDepth;
    lfo.connect(lfoGain).connect(osc.detune);

    osc.connect(gain).connect(musicGain);
    osc.start();
    lfo.start();
    nodes.push({ osc, lfo, gain });
  }

  activeAmbient = { biomeId, nodes };
}

export function stopMusic() { teardownAmbient(0.6); }
