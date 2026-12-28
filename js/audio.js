// Procedural Web Audio engine. Every engine family gets its own oscillator
// stack, filter colour, idle character and induction layers — no samples.
const PROFILES = {
  i4: { waves: [['sawtooth', 1, 0.42], ['square', 1, 0.24], ['triangle', 2.01, 0.14]], lpBase: 470, lpRange: 1650, noise: 0.055, noiseFreq: 230, gain: 0.09, mul: 2.0 },
  boxer: { waves: [['sawtooth', 1, 0.38], ['square', 0.5, 0.46], ['triangle', 1.99, 0.14]], lpBase: 360, lpRange: 1350, noise: 0.1, noiseFreq: 150, gain: 0.1, mul: 1.75, lumpy: true },
  rotary: { waves: [['sawtooth', 1, 0.32], ['square', 2, 0.3], ['triangle', 3.01, 0.2]], lpBase: 950, lpRange: 2500, noise: 0.06, noiseFreq: 520, gain: 0.095, mul: 2.15 },
  i6: { waves: [['sawtooth', 1, 0.36], ['triangle', 2, 0.28], ['sawtooth', 1.5, 0.14]], lpBase: 610, lpRange: 1900, noise: 0.04, noiseFreq: 310, gain: 0.085, mul: 1.62 },
  flat6: { waves: [['sawtooth', 1, 0.36], ['triangle', 2, 0.28], ['square', 1.5, 0.12]], lpBase: 690, lpRange: 2150, noise: 0.06, noiseFreq: 350, gain: 0.09, mul: 1.55 },
  v8: { waves: [['sawtooth', 1, 0.34], ['square', 0.5, 0.44], ['triangle', 2, 0.16]], lpBase: 310, lpRange: 1250, noise: 0.1, noiseFreq: 120, gain: 0.11, mul: 1.78 },
  v8sc: { waves: [['sawtooth', 1, 0.36], ['square', 0.5, 0.42], ['triangle', 2, 0.18]], lpBase: 300, lpRange: 1200, noise: 0.1, noiseFreq: 110, gain: 0.115, mul: 1.78 },
  v10: { waves: [['sawtooth', 1, 0.32], ['triangle', 2.01, 0.32], ['sawtooth', 1.5, 0.16]], lpBase: 820, lpRange: 2450, noise: 0.045, noiseFreq: 430, gain: 0.09, mul: 2.35 },
  v12: { waves: [['sawtooth', 1, 0.32], ['triangle', 2.01, 0.3], ['sawtooth', 3.01, 0.13]], lpBase: 770, lpRange: 2350, noise: 0.045, noiseFreq: 410, gain: 0.09, mul: 2.15 },
  diesel: { waves: [['square', 0.5, 0.46], ['sawtooth', 1, 0.28], ['square', 1, 0.2]], lpBase: 230, lpRange: 680, noise: 0.15, noiseFreq: 150, gain: 0.105, mul: 1.35 },
  ev: { waves: [['sawtooth', 1, 0.22], ['triangle', 2.01, 0.42], ['sine', 4.02, 0.16]], lpBase: 1050, lpRange: 2400, noise: 0.015, noiseFreq: 620, gain: 0.075, mul: 2.0 }
};

export class GameAudio {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.volume = 0.8;
    this.engineOn = false;
    this.nodes = null;
    this.noiseBuf = null;
    this.profile = 'i4';
    this._lastThrottle = 0;
    this._lastBoost = 0;
    this._bovCooldown = 0;
  }

  ensure() {
    if (this.ctx) return this.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    try {
      const ctx = new AC();
      this.ctx = ctx;
      this.master = ctx.createGain();
      this.master.gain.value = this.enabled ? this.volume * 0.26 : 0;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 7; comp.attack.value = 0.004; comp.release.value = 0.2;
      this.master.connect(comp); comp.connect(ctx.destination);
      const len = ctx.sampleRate * 1.2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.noiseBuf = buf;
      return ctx;
    } catch { return null; }
  }

  unlock() {
    const ctx = this.ensure();
    if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
  }

  setEnabled(on) {
    this.enabled = !!on;
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(this.enabled ? this.volume * 0.26 : 0, this.ctx.currentTime, 0.035);
    }
    if (!this.enabled) this.stopEngine();
  }

  setVolume(v) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.master && this.ctx) this.master.gain.setTargetAtTime(this.enabled ? this.volume * 0.26 : 0, this.ctx.currentTime, 0.035);
  }

  _engineGraph() {
    const ctx = this.ensure();
    if (!ctx) return null;
    if (this.nodes) return this.nodes;
    const n = {};
    // Main engine bus
    n.filter = ctx.createBiquadFilter(); n.filter.type = 'lowpass'; n.filter.frequency.value = 600; n.filter.Q.value = 1.1;
    n.gain = ctx.createGain(); n.gain.gain.value = 0.0001;
    n.filter.connect(n.gain); n.gain.connect(this.master);
    // Three shaped oscillator voices
    n.oscs = [];
    for (let i = 0; i < 3; i++) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = 80;
      const g = ctx.createGain(); g.gain.value = 0.2;
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1400 + i * 450; f.Q.value = 0.8 + i * 0.5;
      o.connect(g); g.connect(f); f.connect(n.filter); o.start();
      n.oscs.push({ o, g, f });
    }
    // Sub rumble layer
    n.sub = ctx.createOscillator(); n.sub.type = 'sine'; n.sub.frequency.value = 55;
    n.subG = ctx.createGain(); n.subG.gain.value = 0.1;
    n.sub.connect(n.subG); n.subG.connect(n.gain); n.sub.start();
    // Exhaust / intake noise layer
    n.ex = ctx.createBufferSource(); n.ex.buffer = this.noiseBuf; n.ex.loop = true;
    n.exF = ctx.createBiquadFilter(); n.exF.type = 'bandpass'; n.exF.frequency.value = 180; n.exF.Q.value = 0.75;
    n.exG = ctx.createGain(); n.exG.gain.value = 0.03;
    n.ex.connect(n.exF); n.exF.connect(n.exG); n.exG.connect(n.gain); n.ex.start();
    // Lumpy AM for boxer / V8 idle
    n.lump = ctx.createOscillator(); n.lump.type = 'square'; n.lump.frequency.value = 14;
    n.lumpG = ctx.createGain(); n.lumpG.gain.value = 0;
    n.lump.connect(n.lumpG); n.lumpG.connect(n.gain.gain); n.lump.start();
    // Turbo / supercharger whine
    n.whine = ctx.createOscillator(); n.whine.type = 'sine'; n.whine.frequency.value = 900;
    n.whineG = ctx.createGain(); n.whineG.gain.value = 0.0001;
    n.whine.connect(n.whineG); n.whineG.connect(this.master); n.whine.start();
    // Supercharger secondary harmonic (gear-like scream)
    n.sc2 = ctx.createOscillator(); n.sc2.type = 'triangle'; n.sc2.frequency.value = 1400;
    n.sc2G = ctx.createGain(); n.sc2G.gain.value = 0.0001;
    n.sc2.connect(n.sc2G); n.sc2G.connect(this.master); n.sc2.start();
    // Straight-cut gearbox whine
    n.gear = ctx.createOscillator(); n.gear.type = 'sawtooth'; n.gear.frequency.value = 700;
    n.gearF = ctx.createBiquadFilter(); n.gearF.type = 'bandpass'; n.gearF.frequency.value = 1600; n.gearF.Q.value = 3.2;
    n.gearG = ctx.createGain(); n.gearG.gain.value = 0.0001;
    n.gear.connect(n.gearF); n.gearF.connect(n.gearG); n.gearG.connect(this.master); n.gear.start();
    // EV motor layer
    n.ev = ctx.createOscillator(); n.ev.type = 'triangle'; n.ev.frequency.value = 180;
    n.ev2 = ctx.createOscillator(); n.ev2.type = 'sine'; n.ev2.frequency.value = 720;
    n.evG = ctx.createGain(); n.evG.gain.value = 0.0001;
    n.ev2G = ctx.createGain(); n.ev2G.gain.value = 0.35;
    n.ev.connect(n.evG); n.ev2.connect(n.ev2G); n.ev2G.connect(n.evG); n.evG.connect(this.master); n.ev.start(); n.ev2.start();
    // Diesel clatter (noise gated by a fast square LFO)
    n.clatSrc = ctx.createBufferSource(); n.clatSrc.buffer = this.noiseBuf; n.clatSrc.loop = true;
    n.clatF = ctx.createBiquadFilter(); n.clatF.type = 'bandpass'; n.clatF.frequency.value = 190; n.clatF.Q.value = 1.4;
    n.clatAM = ctx.createGain(); n.clatAM.gain.value = 0.5;
    n.clatLvl = ctx.createGain(); n.clatLvl.gain.value = 0;
    n.clatLfo = ctx.createOscillator(); n.clatLfo.type = 'square'; n.clatLfo.frequency.value = 18;
    n.clatLfoG = ctx.createGain(); n.clatLfoG.gain.value = 0.5;
    n.clatLfo.connect(n.clatLfoG); n.clatLfoG.connect(n.clatAM.gain);
    n.clatSrc.connect(n.clatF); n.clatF.connect(n.clatAM); n.clatAM.connect(n.clatLvl); n.clatLvl.connect(this.master);
    n.clatSrc.start(); n.clatLfo.start();
    this.nodes = n;
    return n;
  }

  startEngine() {
    const ctx = this.ensure();
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    this._engineGraph();
    this.engineOn = true;
  }

  stopEngine() {
    this.engineOn = false;
    if (this.nodes && this.ctx) {
      const t = this.ctx.currentTime;
      const n = this.nodes;
      for (const g of [n.gain, n.whineG, n.sc2G, n.gearG, n.evG, n.clatLvl, n.lumpG]) {
        g.gain.cancelScheduledValues(t);
        g.gain.setTargetAtTime(0.0001, t, 0.05);
      }
    }
  }

  updateEngine(p = {}) {
    if (!this.engineOn || !this.ctx || !this.nodes) return;
    const n = this.nodes, t = this.ctx.currentTime;
    const rpm = Math.max(p.isEV ? 0 : 500, p.rpm || 900);
    const red = Math.max(2000, p.redline || 7000);
    const thr = Math.min(1, Math.max(0, p.throttle || 0));
    const frac = Math.min(1.25, rpm / red);
    let sound = p.sound || 'i4';
    const ind = p.induction || 'na';
    const isEV = ind === 'ev' || sound === 'ev';
    if (sound === 'i4' && p.cylinders && p.cylinders !== 4) sound = p.cylinders === 6 ? 'i6' : p.cylinders === 8 ? 'v8' : 'i4';
    if (!PROFILES[sound] || isEV) sound = isEV ? 'ev' : 'i4';
    this.profile = sound;
    const prof = PROFILES[sound];
    const pitch = p.soundPitch || 1;
    const f = Math.min(2400, Math.max(16, (rpm / 60) * prof.mul * pitch));
    const vol = Math.max(0.35, Math.min(2.2, p.soundVol || 1));
    const load = Math.max(0, Math.min(1.4, p.load || 0));

    // oscillator stack
    for (let i = 0; i < 3; i++) {
      const [type, mult, g] = prof.waves[i];
      const v = n.oscs[i];
      if (v.o.type !== type) v.o.type = type;
      v.o.frequency.setTargetAtTime(Math.max(10, f * mult), t, 0.024);
      const level = g * (0.72 + thr * 0.5 + load * 0.18);
      v.g.gain.setTargetAtTime(level, t, 0.035);
      v.f.frequency.setTargetAtTime(Math.min(6500, 1100 + thr * 2600 + frac * 1400 + i * 380), t, 0.05);
    }
    const lp = Math.min(6200, prof.lpBase + thr * prof.lpRange + frac * 950 + load * 600);
    n.filter.frequency.setTargetAtTime(lp, t, 0.04);
    n.filter.Q.setTargetAtTime(sound === 'rotary' ? 2.2 : sound === 'v8' || sound === 'v8sc' ? 1.5 : 1.0, t, 0.05);
    const baseGain = prof.gain * vol * (0.72 + thr * 0.62 + frac * 0.28 + load * 0.16) * (isEV ? Math.min(1, 0.35 + frac + thr) : 1);
    n.gain.gain.setTargetAtTime(Math.max(0.0001, baseGain), t, 0.04);

    // sub layer
    const subF = Math.max(22, f * (sound === 'v8' || sound === 'v8sc' || sound === 'diesel' ? 0.25 : 0.5));
    n.sub.frequency.setTargetAtTime(subF, t, 0.03);
    n.subG.gain.setTargetAtTime(sound === 'rotary' || sound === 'ev' ? 0.02 : sound === 'v8' || sound === 'v8sc' || sound === 'diesel' ? 0.34 : 0.14, t, 0.05);

    // exhaust noise
    n.exF.frequency.setTargetAtTime(prof.noiseFreq + frac * (sound === 'ev' ? 300 : 480) + thr * 120, t, 0.05);
    n.exG.gain.setTargetAtTime(isEV ? 0.004 : prof.noise * vol * (0.35 + thr * 0.85 + frac * 0.3), t, 0.05);
    n.ex.playbackRate.setTargetAtTime(0.65 + frac * 0.9, t, 0.05);

    // idle lumpiness (boxer burble / V8 chop / diesel clatter handled separately)
    n.lump.frequency.setTargetAtTime(Math.max(6, f * (sound === 'boxer' ? 0.25 : 0.125)), t, 0.05);
    const lumpDepth = sound === 'boxer' ? 0.035 * (1 - thr * 0.5) : (sound === 'v8' || sound === 'v8sc' || sound === 'diesel') ? 0.03 * (1 - thr * 0.55) : 0;
    n.lumpG.gain.setTargetAtTime(lumpDepth, t, 0.06);

    // diesel clatter layer
    n.clatLvl.gain.setTargetAtTime(sound === 'diesel' ? (0.18 + (1 - frac) * 0.2) * vol * (0.45 + thr * 0.4) : 0.0001, t, 0.05);
    n.clatLfo.frequency.setTargetAtTime(Math.max(9, (rpm / 60) * 2.2), t, 0.04);
    n.clatF.frequency.setTargetAtTime(160 + frac * 220, t, 0.05);

    // induction: turbo / twin-turbo spool + supercharger whine
    const isSuper = ind === 'supercharged' || sound === 'v8sc';
    const isTurbo = !isSuper && (ind === 'turbo' || ind === 'twinturbo') && !isEV;
    const boost = p.boost != null ? p.boost : (thr * (p.maxBoost || 0.9));
    const maxBoost = Math.max(0.35, p.maxBoost || 0.9);
    const bf = Math.min(1.35, Math.max(0, boost / maxBoost));
    let whineG = 0, whineF = 600, sc2G = 0, sc2F = 1400;
    if (isSuper) {
      whineF = Math.min(4600, (rpm / 60) * 6.2 * pitch * 1.9 + 240);
      whineG = (0.035 + bf * 0.06) * (0.35 + thr * 0.85) * vol;
      sc2F = whineF * 1.52; sc2G = whineG * 0.55;
    } else if (isTurbo) {
      const spool = Math.min(1, Math.max(0.15, bf + frac * 0.25));
      whineF = Math.min(5200, (rpm / 60) * (ind === 'twinturbo' ? 12 : 14) * (0.55 + spool) * pitch + 300);
      whineG = (0.018 + bf * 0.05) * (0.25 + thr * 0.9) * spool * vol;
      sc2F = whineF * 2.02; sc2G = whineG * 0.25;
    }
    n.whine.frequency.setTargetAtTime(whineF, t, 0.06);
    n.whineG.gain.setTargetAtTime(Math.max(0.0001, whineG), t, 0.07);
    n.sc2.frequency.setTargetAtTime(sc2F, t, 0.06);
    n.sc2G.gain.setTargetAtTime(Math.max(0.0001, sc2G), t, 0.07);

    // straight-cut gear whine (dog-box / sequential / rally)
    const gw = Math.max(0, Math.min(1.2, p.gearboxWhine || 0));
    const speedFrac = p.speedFrac != null ? p.speedFrac : frac;
    const gearOn = gw > 0.04 && !isEV;
    if (gearOn) {
      const gf = Math.min(3600, 420 + speedFrac * 2100 + rpm / 14);
      n.gear.frequency.setTargetAtTime(gf, t, 0.05);
      n.gearF.frequency.setTargetAtTime(Math.min(3000, gf * 2.1), t, 0.05);
      n.gearG.gain.setTargetAtTime(Math.max(0.0001, gw * 0.028 * vol * (0.3 + speedFrac * 1.1) * (0.5 + thr * 0.6)), t, 0.06);
    } else {
      n.gearG.gain.setTargetAtTime(0.0001, t, 0.08);
    }

    // EV futuristic whir
    if (isEV) {
      const evF = 90 + Math.min(1.4, speedFrac) * 620 + thr * 90;
      n.ev.frequency.setTargetAtTime(evF, t, 0.05);
      n.ev2.frequency.setTargetAtTime(evF * 4.02, t, 0.05);
      n.evG.gain.setTargetAtTime(Math.max(0.0001, (0.035 + thr * 0.055 + speedFrac * 0.05) * vol), t, 0.06);
    } else {
      n.evG.gain.setTargetAtTime(0.0001, t, 0.08);
    }

    // automatic off-throttle character: rotary brap + turbo blow-off valve
    const prevT = this._lastThrottle, prevB = this._lastBoost;
    const now = (typeof performance !== 'undefined' ? performance.now() : Date.now());
    if (prevT > 0.55 && thr < 0.22) {
      if (sound === 'rotary' && now - this._bovCooldown > 180) { this.brap(1.0, vol); this._bovCooldown = now; }
      else if ((ind === 'turbo' || ind === 'twinturbo' || sound === 'v8sc') && prevB > 0.35 && now - this._bovCooldown > 160) {
        this.bov(Math.min(1.2, 0.5 + prevB / maxBoost), vol); this._bovCooldown = now;
      }
    }
    this._lastThrottle = thr;
    this._lastBoost = boost;
  }

  _burst({ dur = 0.18, gain = 0.3, freq = 700, to = 180, q = 0.7, type = 'lowpass', noise = true, saw = false, delay = 0, highpass = false }) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime + delay;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0008, t + dur);
    const fl = ctx.createBiquadFilter();
    fl.type = highpass ? 'highpass' : type;
    if (!highpass) { fl.frequency.setValueAtTime(freq, t); fl.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + dur); }
    else fl.frequency.setValueAtTime(freq, t);
    fl.Q.value = q;
    fl.connect(g); g.connect(this.master);
    if (noise) {
      const src = ctx.createBufferSource(); src.buffer = this.noiseBuf; src.playbackRate.value = 0.8 + Math.random() * 0.6;
      src.connect(fl); src.start(t); src.stop(t + dur + 0.02);
    }
    if (saw) {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(freq * 0.5, t); o.frequency.exponentialRampToValueAtTime(Math.max(30, to * 0.4), t + dur);
      const og = ctx.createGain(); og.gain.value = 0.3; o.connect(og); og.connect(fl); o.start(t); o.stop(t + dur + 0.02);
    }
  }

  pop(intensity = 1, rotary = false, delay = 0, vol = 1) {
    const i = Math.min(1.6, Math.max(0.4, intensity));
    if (rotary) {
      this._burst({ dur: 0.09 + 0.04 * i, gain: 0.2 * i * vol, freq: 1800, to: 520, q: 1.6, saw: true, delay });
      this._burst({ dur: 0.05, gain: 0.16 * i * vol, freq: 2600, to: 800, q: 1.3, noise: true, delay: delay + 0.03 });
      return;
    }
    this._burst({ dur: 0.14 + 0.06 * i, gain: 0.22 * i * vol, freq: 950, to: 90, q: 1.0, saw: true, delay });
    this._burst({ dur: 0.07, gain: 0.15 * i * vol, freq: 1500, to: 240, q: 1.4, noise: true, delay: delay + 0.055 + Math.random() * 0.05 });
  }

  // Rotary "brap-brap-brap" on lift-off / limiter.
  brap(intensity = 1, vol = 1) {
    const i = Math.min(1.5, Math.max(0.4, intensity));
    for (let k = 0; k < 3; k++) this.pop(0.85 + Math.random() * 0.25, true, k * 0.085, i * vol);
  }

  // Turbo blow-off valve: initial "psshh" followed by a fluttery "stu-tu-tu".
  bov(strength = 1, vol = 1) {
    const s = Math.min(1.3, Math.max(0.4, strength));
    this._burst({ dur: 0.28, gain: 0.24 * s * vol, freq: 3200, q: 0.8, highpass: true });
    this._burst({ dur: 0.16, gain: 0.14 * s * vol, freq: 2100, q: 1.1, highpass: true, delay: 0.04 });
    for (let k = 0; k < 3; k++) {
      this._burst({ dur: 0.055, gain: 0.1 * s * vol * (1 - k * 0.18), freq: 1500 + k * 180, q: 1.4, type: 'bandpass', delay: 0.1 + k * 0.07 });
    }
  }

  flame() {
    this._burst({ dur: 0.22, gain: 0.28, freq: 1800, to: 140, q: 0.6 });
    this._burst({ dur: 0.32, gain: 0.14, freq: 260, to: 70, q: 0.5, noise: false, saw: true });
  }

  shift(quality = 1) {
    const q = Math.max(0.3, Math.min(1.2, quality));
    this._burst({ dur: 0.045 + (1 - q) * 0.04, gain: 0.1 * q, freq: 1300, to: 380, q: 2, noise: true });
  }

  clash() { this._burst({ dur: 0.13, gain: 0.22, freq: 700, to: 110, q: 1.6, saw: true }); }
  crash() {
    this._burst({ dur: 0.65, gain: 0.48, freq: 900, to: 60, q: 0.5 });
    this._burst({ dur: 0.4, gain: 0.3, freq: 2400, to: 300, q: 1.2 });
  }
  stall() { this._burst({ dur: 0.35, gain: 0.2, freq: 220, to: 50, q: 1.2, saw: true }); }
  tireSqueal() { this._burst({ dur: 0.28, gain: 0.07, freq: 2600, to: 1900, q: 6, type: 'bandpass' }); }

  blip(freq = 660, dur = 0.07, type = 'triangle', gain = 0.12) {
    const ctx = this.ensure();
    if (!ctx || !this.enabled) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    const t = ctx.currentTime;
    const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq;
    const g = ctx.createGain(); g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    o.connect(g); g.connect(this.master); o.start(t); o.stop(t + dur + 0.01);
  }

  ui() { this.blip(520, 0.045, 'triangle', 0.07); }
  good() { this.blip(660, 0.08, 'triangle', 0.1); setTimeout(() => this.blip(990, 0.12, 'triangle', 0.1), 70); }
  cash() { this.blip(880, 0.09, 'square', 0.05); setTimeout(() => this.blip(1320, 0.14, 'square', 0.05), 70); }
  error() { this.blip(160, 0.16, 'sawtooth', 0.07); }
  count(n) { this.blip(n > 0 ? 420 : 880, n > 0 ? 0.12 : 0.35, 'square', 0.09); }
}

export const audio = new GameAudio();
