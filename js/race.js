// Race engine: pseudo-3D physics, manual H-pattern / sequential shifting,
// six objective-driven race modes, touch + keyboard controls, HUD, audio and
// result payout flow. Rendering lives in raceRender.js.
import { clamp, lerp, WHEEL_CIRC, getMap, getMode, WEATHER_LABEL, fmtMoney, fmtNum } from './data.js';
import { computeBuild, recordRace, getShoeMods } from './store.js';
import { gateLayout } from './gearboxes.js';
import { drawScene } from './raceRender.js';
import { audio } from './audio.js';
import { icon, fmtTime, vibrate } from './ui.js';

let active = null;

export function isRaceActive() {
  return !!active;
}

export function getRaceDebug() {
  return active;
}

export function disposeRace() {
  if (!active) return;
  const a = active;
  active = null;
  a.cleanup();
}

const TAU = Math.PI * 2;
const MODE_BASE = { drift: 2300, drag: 2100, police: 2500, rust: 2500, combo: 2600, tow: 2500 };
const RIVAL_COLORS = { paint: '#e8eef9', deep: '#5a6480', light: '#ffffff', accent: '#ffd23f', stripe: '#101522', rim: '#1a1d29', caliper: '#ffd23f' };
const TRAFFIC_PALETTES = [
  { paint: '#8b93a8', deep: '#3e4559', light: '#dfe4f2' },
  { paint: '#c04a3c', deep: '#5e1d1b', light: '#ff9a8c' },
  { paint: '#2c7d86', deep: '#103a42', light: '#8ee6ee' },
  { paint: '#c7a13a', deep: '#6a5012', light: '#ffe69a' },
  { paint: '#4c58b8', deep: '#1c2360', light: '#a9b2ff' },
  { paint: '#d8d8dc', deep: '#777a86', light: '#ffffff' },
  { paint: '#31384a', deep: '#11151f', light: '#7b87a8' }
];
const PLATES = ['GAS 86', 'DRFT', 'NITE 24', 'TOUGE', 'RUST 88', 'KICK 2', 'NEON 7', 'SLIDE', 'DRIFT', 'TUNER'];

function hashStr(s) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function makeCurve(map) {
  if (map.physics?.straight || map.theme.startsWith('drag')) {
    return { at: () => 0, slope: () => 0, curv: () => 0 };
  }
  const seed = hashStr(map.id);
  const p0 = (seed % 1000) / 1000 * TAU;
  const p1 = ((seed >> 10) % 1000) / 1000 * TAU;
  const p2 = ((seed >> 20) % 1000) / 1000 * TAU;
  const tight = map.physics?.tightCorners;
  const A = tight ? [4.8, 2.5, 1.0] : [4.0, 2.1, 0.8];
  const K = [1 / 82, 1 / 43, 1 / 23];
  const at = z => A[0] * Math.sin(z * K[0] + p0) + A[1] * Math.sin(z * K[1] + p1) + A[2] * Math.sin(z * K[2] + p2);
  const slope = z => A[0] * K[0] * Math.cos(z * K[0] + p0) + A[1] * K[1] * Math.cos(z * K[1] + p1) + A[2] * K[2] * Math.cos(z * K[2] + p2);
  const curv = z => -A[0] * K[0] * K[0] * Math.sin(z * K[0] + p0) - A[1] * K[1] * K[1] * Math.sin(z * K[1] + p1) - A[2] * K[2] * K[2] * Math.sin(z * K[2] + p2);
  return { at, slope, curv };
}

function makeWeather(map) {
  const kind = map.weather;
  const n = kind === 'storm' ? 210 : kind === 'rain' ? 130 : kind === 'snow' ? 150 : 0;
  const drops = [];
  for (let i = 0; i < n; i++) {
    drops.push({
      x: Math.random(), y: Math.random(),
      len: 12 + Math.random() * 22, r: 0.6 + Math.random() * 1.6, a: 0.4 + Math.random() * 0.6,
      vy: kind === 'snow' ? 0.035 + Math.random() * 0.05 : 0.75 + Math.random() * 0.5,
      vx: kind === 'snow' ? (Math.random() - 0.5) * 0.08 : -0.2 - Math.random() * 0.2
    });
  }
  return { kind, drops, flash: 0, nextFlash: 2 + Math.random() * 4 };
}

function randomTrafficCar(R) {
  const half = R.map.halfWidth;
  const lanes = R.map.lanes || 3;
  const laneIdx = Math.floor(Math.random() * lanes);
  const lat = -half + (2 * half * (laneIdx + 0.5)) / lanes;
  return {
    z: R.dist + 55 + Math.random() * 220,
    lat: clamp(lat + (Math.random() - 0.5) * 0.7, -half + 1, half - 1),
    speed: 8 + Math.random() * 9 + (R.mode.id === 'drag' ? 0 : 2),
    colors: TRAFFIC_PALETTES[Math.floor(Math.random() * TRAFFIC_PALETTES.length)],
    plate: PLATES[Math.floor(Math.random() * PLATES.length)],
    brake: 0.15 + Math.random() * 0.25
  };
}

function initTraffic(R) {
  const count = R.map.physics?.straight ? 0 : R.map.id === 'towyard' ? 4 : R.mode.id === 'police' ? 8 : 6;
  R.traffic = [];
  for (let i = 0; i < count; i++) {
    const c = randomTrafficCar(R);
    c.z = R.dist + 45 + Math.random() * 300;
    R.traffic.push(c);
  }
  // avoid spawning a car right on top of the player at the start
  for (const c of R.traffic) if (c.z < R.dist + 26) c.z += 45;
}

function buildRival(R) {
  const isDrag = R.mode.id === 'drag';
  const isRust = R.mode.id === 'rust';
  if (!isDrag && !isRust) return { active: false, dist: 0, lane: 0, colors: RIVAL_COLORS, plate: 'RIVAL', speed: 0, et: 0 };
  const et = isDrag ? (R.map.id === 'drag_wet' ? 13.6 : 12.1) : 0;
  return {
    active: true,
    dist: 0,
    lane: isDrag ? (R.x >= 0 ? -2.3 : 2.3) : -2.6,
    colors: isRust ? { paint: '#f4f6ff', deep: '#8b93b5', light: '#ffffff', accent: '#ff3d81', stripe: '#111522', rim: '#1a1d29', caliper: '#ff3d81' } : RIVAL_COLORS,
    plate: isRust ? 'NEW $$$' : 'RIVAL',
    speed: 0,
    et,
    baseSpeed: 28.5 + (R.map.id === 'canyon' ? 1.5 : 0),
    finished: false
  };
}

// ---------------------------------------------------------------------------
// Shifter gate markup — real clickable gear buttons positioned over the gate.
// ---------------------------------------------------------------------------
function gateMarkup(R) {
  let L = gateLayout(R.build.gearbox.gate);
  let gears = L.gears.filter(g => g.gear <= R.maxGear);
  if (R.isEV) {
    L = { kind: 'SEQ', neutral: { x: 0.5, y: 0.5 }, columns: [0.5], gears: [{ gear: 1, x: 0.5, y: 0.5 }] };
    gears = [{ gear: 1, x: 0.5, y: 0.5 }];
  }
  const W = 150, H = 104, padX = 18, padY = 12;
  const px = x => padX + x * (W - padX * 2);
  const py = y => padY + y * (H - padY * 2);
  let paths = '';
  if (L.kind === 'H') {
    const railTop = py(0.05), railBot = py(0.95);
    paths += `<path d="M${px(0.22)} ${py(0.54)} H${px(0.78)}" class="gate-rail"/>`;
    for (const c of L.columns) paths += `<path d="M${px(c)} ${railTop} V${railBot}" class="gate-rail"/>`;
    paths += `<path d="M${px(0.22)} ${railTop} H${px(0.78)} M${px(0.22)} ${railBot} H${px(0.78)}" class="gate-rail"/>`;
  } else {
    paths += `<rect x="${px(0.5) - 13}" y="${py(0.02)}" width="26" height="${py(0.98) - py(0.02)}" rx="13" class="gate-rail seq"/>`;
  }
  const hits = gears.map(g => `<button class="gate-hit" data-gear="${g.gear}" style="left:${(px(g.x) / W * 100).toFixed(2)}%;top:${(py(g.y) / H * 100).toFixed(2)}%" aria-label="Select gear ${g.gear}">${R.isEV ? 'D' : g.gear}</button>`).join('');
  const nBtn = R.isEV ? '' : `<button class="gate-hit neutral" data-gear="0" style="left:${(px(L.neutral.x) / W * 100).toFixed(2)}%;top:${(py(L.neutral.y) / H * 100).toFixed(2)}%" aria-label="Select neutral">N</button>`;
  const seqBtns = L.kind === 'SEQ' && !R.isEV ? `<div class="seq-btns"><button class="seq-btn" data-seq="-1" aria-label="Shift down">▼</button><button class="seq-btn" data-seq="1" aria-label="Shift up">▲</button></div>` : '';
  return `<div class="gate-box"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${paths}</svg><div class="gate-hits">${hits}${nBtn}</div>${seqBtns}</div>`;
}

function buildShell(R) {
  const { build, map, mode } = R;
  const gearLabel = R.isEV ? 'Direct Drive' : `${build.gearbox.short} · ${build.gearbox.gate === 'SEQ' ? 'Sequential' : build.gearbox.gate.replace('H', '-speed H')}`;
  R.root.innerHTML = `
    <div class="race-shell" data-phase="${R.phase}">
      <canvas class="race-canvas" id="raceCanvas" aria-label="Race track"></canvas>
      <div class="race-ui">
        <div class="race-top">
          <div class="rt-left">
            <button class="race-btn race-exit" data-race-exit aria-label="Exit race">✕ <span>Exit</span></button>
            <div class="race-mode-chip panel"><b style="color:${mode.color}">${mode.tag}</b><small>${map.name} · ${WEATHER_LABEL[map.weather] || map.weather}</small></div>
          </div>
          <div class="race-objective panel">
            <div class="ro-top"><span class="eyebrow accent" id="roKicker">${mode.name}</span><span class="ro-timer"><i class="ro-clock"></i><b id="rtVal">${fmtTime(R.timeLeft)}</b></span></div>
            <strong id="roTitle">${mode.objective}</strong>
            <div class="ro-track"><i id="roBar"></i></div>
            <div class="ro-foot"><span id="roSub">Ready</span><span id="roExtra"></span></div>
          </div>
          <div class="rt-right">
            <div class="race-score panel"><small id="rsLbl">SCORE</small><strong id="rsVal">0</strong><span id="rsExtra">×1.0</span></div>
            <button class="race-btn race-pause" data-race-pause aria-label="Pause race">II</button>
          </div>
        </div>
        <div class="race-mid">
          <div class="race-mode-strip panel">
            <span class="chip cyan">${icon('speed')} ${build.car.name}</span>
            <span class="chip yellow">${Math.round(build.peakHp)} HP</span>
            <span class="chip">${build.gearLabel || build.gearboxLabel}</span>
            <span class="chip" id="raceTreeChip">${R.shoe.shoe.name}</span>
          </div>
          <div class="race-msg" id="raceMsg"></div>
        </div>
        <div class="race-center" id="raceCenter"></div>
        <div class="race-bottom">
          <div class="race-gauge panel">
            <div class="rg-gear"><small>GEAR</small><strong id="rgGear">${R.isEV ? 'D' : R.gear || 'N'}</strong></div>
            <div class="rg-main">
              <div class="rg-rpm-row"><span><b id="rgRpm">900</b> RPM</span><span id="rgRedline">REDLINE ${fmtNum(build.redline)}</span></div>
              <div class="rg-rpm-bar"><i id="rgRpmBar"></i><b class="rg-redline-mark"></b></div>
              <div class="rg-speed"><strong id="rgSpeed">0</strong><em>KM/H</em></div>
            </div>
            <div class="rg-flags">
              <span class="rg-flag" id="flagClutch">CLUTCH</span>
              <span class="rg-flag" id="flagSpin">SPIN</span>
              <span class="rg-flag" id="flagRev">REV</span>
            </div>
          </div>
          <div class="race-shifter panel">
            <div class="rs-head"><span>SHIFTER</span><b>${gearLabel}</b></div>
            ${gateMarkup(R)}
            <div class="rs-hint">Tap a gear · 1–${R.maxGear} keys${R.isEV ? '' : ' · 0 = N'}</div>
          </div>
          <div class="race-pedals">
            <div class="rp-steer">
              <button class="pedal-btn steer" data-hold="left" aria-label="Steer left">◀</button>
              <button class="pedal-btn steer" data-hold="right" aria-label="Steer right">▶</button>
            </div>
            <div class="rp-drive">
              <div class="rp-aux">
                <button class="pedal-btn aux" data-toggle="clutch" aria-label="Clutch">CLUTCH</button>
                <button class="pedal-btn aux" data-hold="ebake" aria-label="Handbrake">E-BRAKE</button>
              </div>
              <div class="rp-main">
                <button class="pedal-btn brake" data-hold="brake" aria-label="Brake">BRAKE</button>
                <button class="pedal-btn throttle" data-hold="throttle" aria-label="Throttle">GAS</button>
              </div>
            </div>
          </div>
        </div>
        <div class="race-desktop-hint">W / S throttle &amp; brake · A / D steer · Shift / C clutch · 1–6 gears · Space e-brake · Esc pause</div>
      </div>
      <div class="race-overlay hidden" id="raceOverlay"></div>
    </div>`;
}

function computeView(W, H) {
  const compact = W < 760;
  return {
    W, H,
    horizon: Math.round(H * (compact ? 0.38 : 0.37)),
    playerY: Math.round(H * (compact ? 0.72 : 0.78)),
    pxPerMeter: W * 0.048,
    carScale: clamp(W / 2350, 0.24, 0.52),
    dpr: 1
  };
}

// ---------------------------------------------------------------------------
// Start / boot
// ---------------------------------------------------------------------------
export function startRace(opts) {
  if (active) disposeRace();
  const { state, mapId, root, carId } = opts;
  const map = getMap(mapId);
  const mode = getMode(map.mode);
  const build = computeBuild(state, carId || state.selectedCar);
  const shoe = getShoeMods(state);
  const isEV = !!build.isEV;
  const maxGear = isEV ? 1 : build.gearRatios.length;

  const R = {
    opts, state, map, mode, build, shoe, isEV, maxGear,
    root,
    carId: build.car.id,
    curve: makeCurve(map),
    backdrop: null,
    phase: 'intro', phaseT: 0, t: 0, lastT: performance.now(),
    countdownDur: mode.id === 'drag' ? 3.4 : 3.0,
    elapsed: 0, timeLeft: mode.time,
    dist: 0, speed: 0, x: 0, latV: 0, yaw: 0, steer: 0, prevSteer: 0,
    throttle: 0, brake: 0, ebake: 0, clutch: 0,
    inputs: { throttle: false, brake: false, left: false, right: false, clutch: false, ebake: false },
    gear: 1, targetGear: 1, shiftTimer: 0, shiftClean: true, shiftDir: 0,
    engineRpm: isEV ? 600 : (build.engine.curve?.idle ?? 850),
    idle: isEV ? 0 : (build.engine.curve?.idle ?? 850),
    redline: build.redline,
    wheelRpm: 0, wheelspin: 0, revLimiter: false, boostBuild: 0,
    drifting: false, wasDrifting: false, combo: 0, multiplier: 1, score: 0, bestCombo: 0, drifts: 0,
    driftTime: 0, driftAngle: 0,
    heat: 15, loadHealth: 100, engineTemp: 30, loadSway: 0, swayVel: 0,
    traffic: [], cops: [], rival: null,
    smoke: [], sparks: [],
    weather: makeWeather(map),
    shake: 0, damageFlash: 0, flameTimer: 0, lightSweep: 0,
    wallCooldown: 0, trafficCooldown: 0, lastSmoke: 0, lastSqueal: 0, lastSmokePuff: 0, topSpeed: 0,
    rivalScore: 0, et: null, rivalEt: 0, finishCause: null, result: null,
    paused: false, over: false,
    msg: { text: '', cls: '', until: 0 },
    lastUnsavedAt: 0,
    cleanup: null, ac: new AbortController(), raf: 0,
    V: null, ctx: null, el: {},
    prevGearShown: 1
  };
  R.rival = buildRival(R);
  R.rivalEt = R.rival.et || 0;
  initTraffic(R);

  active = R;
  buildShell(R);
  const canvas = root.querySelector('#raceCanvas');
  const ctx = canvas.getContext('2d');
  R.ctx = ctx;
  R.canvas = canvas;
  R.el = {
    shell: root.querySelector('.race-shell'),
    canvas,
    center: root.querySelector('#raceCenter'),
    msg: root.querySelector('#raceMsg'),
    overlay: root.querySelector('#raceOverlay'),
    gear: root.querySelector('#rgGear'),
    rpm: root.querySelector('#rgRpm'),
    rpmBar: root.querySelector('#rgRpmBar'),
    speed: root.querySelector('#rgSpeed'),
    redline: root.querySelector('#rgRedline'),
    flagClutch: root.querySelector('#flagClutch'),
    flagSpin: root.querySelector('#flagSpin'),
    flagRev: root.querySelector('#flagRev'),
    roKicker: root.querySelector('#roKicker'),
    roTitle: root.querySelector('#roTitle'),
    roBar: root.querySelector('#roBar'),
    roSub: root.querySelector('#roSub'),
    roExtra: root.querySelector('#roExtra'),
    rtVal: root.querySelector('#rtVal'),
    rsLbl: root.querySelector('#rsLbl'),
    rsVal: root.querySelector('#rsVal'),
    rsExtra: root.querySelector('#rsExtra'),
    gateHits: [...root.querySelectorAll('.gate-hit')],
    clutchBtn: root.querySelector('[data-toggle="clutch"]'),
    pedals: [...root.querySelectorAll('[data-hold],[data-toggle]')]
  };

  const resize = () => {
    if (!active) return;
    const r = root.getBoundingClientRect();
    const W = Math.max(320, Math.round(r.width || window.innerWidth));
    const H = Math.max(360, Math.round(r.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    R.V = computeView(W, H);
    R.V.dpr = dpr;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  };
  R.resize = resize;
  resize();
  window.addEventListener('resize', resize, { signal: R.ac.signal });
  window.addEventListener('orientationchange', resize, { signal: R.ac.signal });

  bindControls(R);
  updateHud(R, true);
  showBanner(R, `<span class="rc-kicker">${R.mode.tag}</span><strong>${R.map.name}</strong><em>${R.mode.objective}</em>`, 1.25);

  audio.unlock();
  audio.startEngine();
  audio.updateEngine(engineAudioParams(R));

  let first = true;
  const loop = now => {
    if (!active || active !== R) return;
    R.raf = requestAnimationFrame(loop);
    if (first) { first = false; R.lastT = now; }
    const dt = Math.min(0.05, Math.max(0.001, (now - R.lastT) / 1000));
    R.lastT = now;
    R.t += dt;
    if (!R.paused) {
      if (R.phase === 'intro') {
        R.phaseT += dt;
        stageEngine(R, dt);
        if (R.phaseT >= 1.15) beginCountdown(R);
      } else if (R.phase === 'countdown') {
        updateCountdown(R, dt);
      } else if (R.phase === 'racing') {
        updateRace(R, dt);
      } else if (R.phase === 'finished') {
        updateFinished(R, dt);
      }
      updateParticles(R, dt);
      updateWeather(R, dt);
      if (R.phase !== 'finished') {
        R.shake = Math.max(0, R.shake - dt * 2.8);
        R.damageFlash = Math.max(0, R.damageFlash - dt * 2.4);
        R.flameTimer = Math.max(0, R.flameTimer - dt);
      }
      R.lightSweep = (R.lightSweep + dt * 0.35) % 1;
      updateAudio(R);
    }
    if (R.V) drawScene(ctx, R.V, R, R.t);
    updateHud(R);
  };
  R.raf = requestAnimationFrame(loop);

  R.cleanup = () => {
    cancelAnimationFrame(R.raf);
    try { R.ac.abort(); } catch { /* ignore */ }
    audio.stopEngine();
    R.inputs.throttle = R.inputs.brake = R.inputs.left = R.inputs.right = R.inputs.clutch = R.inputs.ebake = false;
  };
}

function beginCountdown(R) {
  R.phase = 'countdown';
  R.phaseT = 0;
  R.el.shell.dataset.phase = 'countdown';
  hideBanner(R);
  if (R.phase === 'countdown') {
    // countdown lights are drawn by updateCountdown/showBanner
  }
}

function stageEngine(R, dt) {
  if (R.phase === 'intro') {
    R.steer *= 0.9;
    updateEngineGraph(R, dt, true);
  }
}

// ---------------------------------------------------------------------------
// Center banners / messages
// ---------------------------------------------------------------------------
function showBanner(R, html, secs = 1.0, cls = '') {
  if (!R.el.center) return;
  R.el.center.innerHTML = `<div class="race-banner ${cls}">${html}</div>`;
  R.el.center.classList.remove('hidden');
  R.centerUntil = R.t + secs;
}
function hideBanner(R) {
  if (!R.el.center) return;
  R.el.center.innerHTML = '';
  R.el.center.classList.add('hidden');
  R.centerTick = null;
}
function flashMsg(R, text, cls = '', secs = 1.25) {
  R.msg = { text, cls, until: R.t + secs };
  if (R.el.msg) {
    R.el.msg.textContent = text;
    R.el.msg.className = `race-msg ${cls} show`;
  }
}
function clearMsg(R) {
  if (R.el.msg) R.el.msg.className = 'race-msg';
  R.msg.text = '';
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
function bindControls(R) {
  const sig = R.ac.signal;
  const keysDown = new Set();
  const keyMap = {
    KeyW: 'throttle', ArrowUp: 'throttle',
    KeyS: 'brake', ArrowDown: 'brake',
    KeyA: 'left', ArrowLeft: 'left',
    KeyD: 'right', ArrowRight: 'right',
    Space: 'ebake',
    ShiftLeft: 'clutch', ShiftRight: 'clutch', KeyC: 'clutch'
  };
  const syncKeys = () => {
    for (const name of ['throttle', 'brake', 'left', 'right', 'ebake']) {
      R.inputs[name] = [...keysDown].some(code => keyMap[code] === name);
    }
    const clutchDown = [...keysDown].some(code => keyMap[code] === 'clutch');
    if (clutchDown) R.inputs.clutch = true;
    else if (R._clutchFromKey) R.inputs.clutch = false;
    R._clutchFromKey = clutchDown;
    syncPedalClasses(R);
  };
  const isTyping = ev => /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target?.tagName || '');

  window.addEventListener('keydown', ev => {
    if (isTyping(ev)) return;
    if (ev.code === 'Escape') {
      ev.preventDefault();
      if (R.phase === 'finished') { if (!R.paused) setPaused(R, true); }
      else setPaused(R, !R.paused);
      return;
    }
    if (R.paused || R.phase === 'finished') return;
    if (keyMap[ev.code]) {
      ev.preventDefault();
      keysDown.add(ev.code);
      syncKeys();
      if (ev.code === 'Space' && R.phase === 'intro') { /* nothing */ }
      return;
    }
    if (/^Digit[0-6]$/.test(ev.code) || /^Numpad[0-6]$/.test(ev.code)) {
      ev.preventDefault();
      const n = Number(ev.code.slice(-1));
      requestGear(R, n);
      return;
    }
    if (ev.code === 'KeyN') { ev.preventDefault(); requestGear(R, 0); }
    if (ev.code === 'KeyR' && ev.repeat) { /* reserved */ }
  }, { signal: sig });

  window.addEventListener('keyup', ev => {
    if (keyMap[ev.code]) { keysDown.delete(ev.code); syncKeys(); }
  }, { signal: sig });

  window.addEventListener('blur', () => {
    keysDown.clear();
    syncKeys();
    for (const name of ['throttle', 'brake', 'left', 'right', 'ebake', 'clutch']) R.inputs[name] = false;
    syncPedalClasses(R);
  }, { signal: sig });

  // Hold buttons (steer, gas, brake, e-brake)
  R.el.pedals.forEach(btn => {
    const hold = btn.dataset.hold;
    if (hold) {
      const down = ev => {
        ev.preventDefault();
        if (R.paused) return;
        R.inputs[hold] = true;
        btn.classList.add('active');
        try { btn.setPointerCapture?.(ev.pointerId); } catch { /* ignore */ }
        if (R.phase === 'intro') { R.phaseT = Math.max(R.phaseT, 0.95); }
      };
      const up = ev => {
        ev.preventDefault();
        R.inputs[hold] = false;
        btn.classList.remove('active');
      };
      btn.addEventListener('pointerdown', down, { signal: sig });
      btn.addEventListener('pointerup', up, { signal: sig });
      btn.addEventListener('pointercancel', up, { signal: sig });
      btn.addEventListener('lostpointercapture', up, { signal: sig });
      btn.addEventListener('contextmenu', ev => ev.preventDefault(), { signal: sig });
    }
    if (btn.dataset.toggle === 'clutch') {
      btn.addEventListener('click', ev => {
        ev.preventDefault();
        if (R.paused) return;
        R.inputs.clutch = !R.inputs.clutch;
        R._clutchFromKey = false;
        syncPedalClasses(R);
        audio.ui();
      }, { signal: sig });
    }
  });

  // Gear gate buttons + sequential arrows
  R.root.querySelectorAll('.gate-hit').forEach(btn => {
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      if (R.paused || R.phase === 'finished') return;
      requestGear(R, Number(btn.dataset.gear));
    }, { signal: sig });
  });
  R.root.querySelectorAll('[data-seq]').forEach(btn => {
    btn.addEventListener('click', ev => {
      ev.preventDefault();
      if (R.paused || R.phase === 'finished' || R.isEV) return;
      const dir = Number(btn.dataset.seq);
      const next = clamp(R.gear + dir, 0, R.maxGear);
      if (next !== R.gear) requestGear(R, next);
    }, { signal: sig });
  });

  // Exit / pause / overlay controls
  R.root.addEventListener('click', ev => {
    const exit = ev.target.closest('[data-race-exit]');
    if (exit) { ev.preventDefault(); if (R.opts.onExit) R.opts.onExit(); return; }
    const pause = ev.target.closest('[data-race-pause]');
    if (pause) { ev.preventDefault(); if (R.phase !== 'finished') setPaused(R, !R.paused); return; }
    const act = ev.target.closest('[data-race-act]');
    if (act) {
      ev.preventDefault();
      const a = act.dataset.raceAct;
      if (a === 'resume') setPaused(R, false);
      else if (a === 'retry') { if (R.opts.onRetry) R.opts.onRetry(); }
      else if (a === 'exit') { if (R.opts.onExit) R.opts.onExit(); }
      else if (a === 'garage') { if (R.opts.onExit) R.opts.onExit(); }
    }
  }, { signal: sig });
}

function syncPedalClasses(R) {
  R.el.pedals.forEach(btn => {
    if (btn.dataset.hold) btn.classList.toggle('active', !!R.inputs[btn.dataset.hold]);
    if (btn.dataset.toggle) btn.classList.toggle('active', !!R.inputs[btn.dataset.toggle]);
  });
}

function requestGear(R, g) {
  if (R.paused || R.phase === 'finished') return;
  if (R.isEV) { flashMsg(R, 'Single-speed direct drive', '', 0.9); return; }
  g = clamp(Math.round(g), 0, R.maxGear);
  if (g === R.gear && R.shiftTimer <= 0) return;
  if (R.phase === 'intro') return;
  const from = R.gear;
  const up = g > from;
  const gb = R.build.gearbox;
  const dogbox = gb.id === 'g6_dogbox';
  const seq = gb.gate === 'SEQ';
  const clutchHeld = R.inputs.clutch || R.clutch > 0.55;
  const forgive = (R.build.clutchForgive || 0) + (R.shoe.clutchForgive || 0);
  let clean = g === 0 || clutchHeld || dotBoxClean(dogbox, seq, up);
  if (!clean && from > 0 && g > 0) {
    // Synchromesh accepts a clutchless shift when you lift off the gas and the
    // revs are lined up; dog-boxes still demand the clutch on downshifts.
    const rFrom = R.build.gearRatios[from - 1] || 1;
    const rTo = R.build.gearRatios[g - 1] || 1;
    const targetRpm = R.engineRpm * (rTo / rFrom);
    const diff = Math.abs(targetRpm - R.engineRpm) / R.redline;
    const lifted = R.throttle < 0.35;
    const synchro = !dogbox;
    if (synchro && lifted && diff < 0.26 + forgive * 0.9) clean = true;
    else if (seq && up && diff < 0.5) clean = true;
    else if (forgive > 0.1 && lifted && diff < 0.42) clean = true;
  }
  R.gear = g;
  R.targetGear = g;
  if (g === 0) {
    R.shiftTimer = 0;
    R.shiftClean = true;
    updateGateUi(R);
    return;
  }
  const base = Math.max(0.035, R.build.shiftTime / Math.max(0.5, R.shoe.shiftMul || 1));
  if (R.phase === 'countdown' || R.phase === 'intro') {
    R.shiftTimer = 0;
    R.shiftClean = true;
    updateGateUi(R);
    audio.ui();
    return;
  }
  R.shiftClean = clean;
  R.shiftDir = up ? 1 : -1;
  if (clean) {
    const cleanBonus = dogbox || seq ? 0.82 : 1;
    R.shiftTimer = base * cleanBonus;
    audio.shift(1);
    if (up && R.engineRpm > R.redline * 0.7) {
      R.flameTimer = Math.max(R.flameTimer, 0.16);
      flashMsg(R, 'CLEAN SHIFT', 'good', 0.65);
    }
  } else {
    R.shiftTimer = base + 0.22;
    R.combo *= 0.45;
    R.shake = Math.max(R.shake, 0.55);
    R.damageFlash = Math.max(R.damageFlash, 0.3);
    audio.clash();
    vibrate(25);
    flashMsg(R, 'GRIND! USE THE CLUTCH', 'bad', 1.1);
  }
  updateGateUi(R);
}

function dotBoxClean(dogbox, seq, up) { return (dogbox || seq) && up; }

// ---------------------------------------------------------------------------
// Engine / shifting / physics
// ---------------------------------------------------------------------------
function updateEngineGraph(R, dt, staging = false) {
  const b = R.build;
  const inp = R.inputs;
  R.throttle = lerp(R.throttle, inp.throttle ? 1 : 0, 1 - Math.exp(-dt * 9));
  R.brake = lerp(R.brake, inp.brake ? 1 : 0, 1 - Math.exp(-dt * 12));
  R.ebake = lerp(R.ebake, inp.ebake ? 1 : 0, 1 - Math.exp(-dt * 18));
  R.clutch = lerp(R.clutch, inp.clutch ? 1 : 0, 1 - Math.exp(-dt * 16));
  const steerT = (inp.right ? 1 : 0) - (inp.left ? 1 : 0);
  const steerRate = R.phase === 'racing' ? 6.5 : 4;
  R.steer = lerp(R.steer, steerT, 1 - Math.exp(-dt * steerRate));

  if (R.shiftTimer > 0) {
    R.shiftTimer = Math.max(0, R.shiftTimer - dt);
    if (R.shiftTimer === 0 && R.shiftClean && R.speed > 4) audio.pop(0.35, false);
  }

  const gear = R.gear;
  const idle = R.idle;
  const red = R.redline;
  const ratio = gear > 0 ? (R.build.gearRatios[gear - 1] || 1) : 0;
  const wheelRpm = gear > 0 ? (R.speed / WHEEL_CIRC) * 60 * ratio * b.finalDrive : 0;
  R.wheelRpm = wheelRpm;

  const stagingHold = staging || R.phase === 'countdown';
  const clutchIn = stagingHold || R.clutch > 0.6;
  const shifting = R.shiftTimer > 0;
  let target;

  if (R.isEV) {
    target = clamp(500 + R.speed * 250, 500, red);
  } else if (gear === 0 || clutchIn || shifting) {
    const revMax = stagingHold ? 0.80 : 0.95;
    target = idle + R.throttle * (red * revMax - idle);
    if (stagingHold && gear > 0 && R.clutch > 0.6) target = idle + R.throttle * (red * 0.85 - idle);
  } else {
    const launchSlip = clamp(1 - wheelRpm / Math.max(1, idle * 1.85), 0, 1);
    target = Math.max(wheelRpm, idle) + launchSlip * R.throttle * (red * 0.52 - idle) * (0.55 + 0.45 * launchSlip);
    target = Math.max(idle, target);
  }
  target = clamp(target, R.isEV ? 500 : idle, red);
  const rate = (gear === 0 || clutchIn || shifting || R.isEV) ? 7.5 : 5.2;
  R.engineRpm = lerp(R.engineRpm, target, 1 - Math.exp(-dt * rate));
  R.revLimiter = R.engineRpm >= red * 0.985;
  if (R.revLimiter) R.engineRpm = Math.max(idle, Math.min(red, target));
  R.boostBuild = R.build.forced
    ? clamp((R.boostBuild || 0) + (R.throttle * (0.55 + R.engineRpm / red) - (1 - R.throttle) * 0.75) * dt * 1.6, 0, 1)
    : 0;
}

function updateCountdown(R, dt) {
  R.phaseT += dt;
  updateEngineGraph(R, dt, true);
  R.speed = 0;
  R.latV = 0;
  R.x = lerp(R.x, 0, 1 - Math.exp(-dt * 4));
  const t = R.phaseT;
  const dur = R.countdownDur;
  if (R.mode.id === 'drag') {
    // Sportsman tree: three ambers at 0.6 / 1.4 / 2.2, green at 3.0, then GO.
    const lights = t < 0.65 ? 0 : t < 1.45 ? 1 : t < 2.25 ? 2 : t < 3.05 ? 3 : 4;
    if (lights !== R._treeLights) {
      R._treeLights = lights;
      if (lights === 4) { audio.good(); vibrate(35); }
      else if (lights > 0) audio.blip(520 + lights * 90, 0.06, 'square', 0.08);
      const bulbs = [0, 1, 2].map(i => `<i class="tree-bulb amber ${i < Math.min(3, lights) ? 'on' : ''}"></i>`).join('');
      const green = `<i class="tree-bulb green ${lights >= 4 ? 'on' : ''}"></i>`;
      R.el.center.innerHTML = `<div class="race-banner tree-banner"><div class="rc-tree">${bulbs}${green}</div><em>${lights >= 4 ? 'GO!' : lights === 0 ? 'STAGE' : 'HOLD CLUTCH · GAS'}</em></div>`;
      R.el.center.classList.remove('hidden');
    }
    if (t >= 3.0 && R.phase === 'countdown') releaseGreen(R);
    return;
  }
  const remain = Math.max(0, dur - t);
  const num = Math.ceil(remain);
  if (num !== R._prevNum) {
    R._prevNum = num;
    if (num > 0 && num <= 3) {
      R.el.center.innerHTML = `<div class="race-banner count-banner"><strong>${num}</strong><em>${R.mode.objective}</em></div>`;
      R.el.center.classList.remove('hidden');
      audio.blip(360 + (3 - num) * 80, 0.07, 'triangle', 0.1);
      if (num === 3) vibrate(15);
    }
  }
  if (t >= dur) releaseGreen(R);
}

function releaseGreen(R) {
  if (R.phase !== 'countdown') return;
  R.phase = 'racing';
  R.phaseT = 0;
  R.elapsed = 0;
  R.timeLeft = R.mode.time;
  R.raceStartT = R.t;
  R.el.shell.dataset.phase = 'racing';
  if (R.mode.id === 'drag') {
    R.el.center.innerHTML = `<div class="race-banner count-banner go"><strong>GO!</strong><em>${R.build.isEV ? 'DIRECT DRIVE' : 'RELEASE CLUTCH'}</em></div>`;
    R.el.center.classList.remove('hidden');
    R.centerUntil = R.t + 0.85;
    audio.good();
    vibrate(40);
  } else {
    R.el.center.innerHTML = `<div class="race-banner count-banner go"><strong>GO!</strong></div>`;
    R.el.center.classList.remove('hidden');
    R.centerUntil = R.t + 0.7;
    audio.good();
    vibrate(30);
  }
  if (R.isEV) R.gear = 1;
  updateGateUi(R);
}

function updateRace(R, dt) {
  const b = R.build;
  const map = R.map;
  const mode = R.mode;
  R.elapsed += dt;
  R.timeLeft = Math.max(0, R.timeLeft - dt);

  updateEngineGraph(R, dt, false);

  // ---- longitudinal drive ------------------------------------------------
  let driveForce = 0;
  const gear = R.gear;
  const ratio = gear > 0 ? (b.gearRatios[gear - 1] || 1) : 0;
  const bite = R.isEV ? 1 : clamp(1 - R.clutch / 0.65, 0, 1);
  const engaged = gear > 0 && R.shiftTimer <= 0 && bite > 0.02;
  if (engaged) {
    const torque = b.torqueAt(R.engineRpm) * R.throttle;
    driveForce = torque * bite * ratio * b.finalDrive * b.drivetrainEff / 0.31;
    if (R.revLimiter) driveForce *= 0.05;
    const gb = b.gearbox;
    const cap = gb.torqueCap >= 9000 ? 1 : clamp(gb.torqueCap / Math.max(1, b.torquePeak * (0.78 + R.throttle * 0.32)), 0.58, 1);
    driveForce *= 0.45 + 0.55 * cap;
    if (b.isEV) driveForce *= 0.92 + 0.08 * (R.tuning.boost / Math.max(0.05, b.maxBoost || 0.25));
  }

  const surfaceGrip = (map.gripMul || 1) * (map.physics?.launchGrip || 1);
  const tractionFactor = b.drivetrain === 'AWD' ? 0.98 : b.drivetrain === 'FWD' ? 0.70 : 0.66;
  const maxTraction = b.weight * 9.81 * (b.launchGrip || b.grip) * (R.shoe.launchMul || 1) * surfaceGrip * tractionFactor * (R.ebake > 0.35 ? 0.82 : 1);
  let wheelspin = 0;
  if (driveForce > maxTraction && maxTraction > 0) {
    wheelspin = clamp((driveForce - maxTraction) / maxTraction, 0, 1.4);
    driveForce = maxTraction * (1 - 0.10 * Math.min(1, wheelspin));
    R.wheelspin = clamp(R.wheelspin + dt * (2.2 + wheelspin * 2.6), 0, 1);
    if (R.t - R.lastSqueal > 0.35 && R.speed < 45) { R.lastSqueal = R.t; audio.tireSqueal(); }
    if (b.drivetrain === 'RWD' && wheelspin > 0.25) {
      R.yaw = clamp(R.yaw + (Math.sin(R.t * 7.3) * 0.25 + R.steer * 0.35) * wheelspin * dt * 1.7, -0.5, 0.5);
    }
  } else {
    R.wheelspin = Math.max(0, R.wheelspin - dt * 2.6);
  }
  R.accelForce = driveForce;

  if (R.speed > 3 && wheelspin > 0.25 && R.t - R.lastSmoke > 0.045) {
    R.lastSmoke = R.t;
    emitSmoke(R, 0.7);
  }

  const dragF = 0.36 * R.speed * R.speed;
  const rollF = R.speed > 0.2 ? b.weight * 9.81 * 0.015 : 0;
  const brakeF = R.brake * (b.brake || 1) * (R.shoe.brakeMul || 1) * b.weight * 9.81 * (map.brakeMul || 1) * 0.92;
  const ebakeF = R.ebake * (b.ebake || 1) * (R.shoe.ebakeMul || 1) * b.weight * 9.81 * 0.52;
  let accel = (driveForce - dragF - rollF) / b.weight;
  if (R.speed > 0.05 && (brakeF + ebakeF) > 0) accel -= (brakeF + ebakeF) / b.weight;
  let ns = R.speed + accel * dt;
  if (ns < 0) ns = 0;
  if (R.throttle < 0.04 && R.brake < 0.04 && R.speed > 0.2) ns = Math.max(0, ns - dt * (0.9 + R.speed * 0.018));
  if (ns < 0.03 && driveForce < 30) ns = 0;
  R.speed = ns;

  // ---- lateral movement, steering & drift angle --------------------------
  const grip = b.grip * (map.gripMul || 1);
  const speedNorm = clamp(R.speed / 40, 0, 1.35);
  const driftCtrl = 1 - clamp(Math.abs(R.yaw) * 0.55, 0, 0.45);
  const latTarget = R.steer * (1.6 + 6.8 * Math.min(1, R.speed / 27)) * (0.68 + 0.32 * grip) * driftCtrl;
  const curv = R.curve.curv(R.dist);
  const centri = -curv * R.speed * R.speed * 0.85;
  const gust = Math.sin(R.t * 0.72 + 1.3) * (map.crosswind || 0.2) * 0.62 * speedNorm * (map.weather === 'storm' ? 1.55 : 1);
  R.latV = lerp(R.latV, latTarget + centri + gust, 1 - Math.exp(-dt * (3.6 + grip * 2.2)));
  R.x += R.latV * dt;

  // curve slows the car slightly (tight corner scrub)
  if (Math.abs(curv) > 0.0004) R.speed = Math.max(0, R.speed - Math.abs(curv) * R.speed * 7 * dt);

  const speedOk = R.speed > 8;
  const steerSign = Math.abs(R.steer) > 0.08 ? Math.sign(R.steer) : (Math.abs(R.yaw) > 0.06 ? Math.sign(R.yaw) : 0);
  const speedFrac = clamp(R.speed / 26, 0, 1.15);
  const driveBias = b.drivetrain === 'FWD' ? 0.28 : b.drivetrain === 'AWD' ? 0.72 : 1;
  const powerSlide = (R.throttle > 0.55 && speedOk && Math.abs(R.steer) > 0.2)
    ? 0.44 * driveBias * (b.driftBias || 1) * (R.shoe.comboMul ? 1 : 1) : 0;
  const ebrakeKick = (R.ebake > 0.25 && R.speed > 6.5) ? 0.64 * (b.driftBias || 1) * (0.7 + 0.3 * (R.shoe.ebakeMul || 1)) : 0;
  const slide = Math.min(0.62, (powerSlide + ebrakeKick) * (0.55 + 0.45 * map.gripMul) * speedFrac);
  const yawTarget = steerSign * slide * (R.brake > 0.55 ? 0.6 : 1);
  R.yaw = lerp(R.yaw, yawTarget, 1 - Math.exp(-dt * (R.ebake > 0.2 ? 5.2 : 3.4)));
  R.yaw = clamp(R.yaw, -0.64, 0.64);
  R.driftAngle = Math.abs(R.yaw) * 57.3 * (0.6 + 0.4 * speedFrac);

  // ---- drift scoring / combo --------------------------------------------
  const drifting = R.speed > 8 && Math.abs(R.yaw) > 0.115 && gear > 0 && R.shiftTimer <= 0;
  if (drifting) {
    if (!R.wasDrifting) { R.drifts++; }
    R.driftTime += dt;
    const comboGain = (1.25 + R.speed / 30) * (0.72 + Math.abs(R.yaw) * 1.35);
    R.combo += dt * comboGain;
    R.multiplier = 1 + Math.min(4.5, R.combo * 0.16);
    R.bestCombo = Math.max(R.bestCombo, R.combo);
    const modeBoost = (mode.id === 'drift' || mode.id === 'combo') ? 1 : 0.4;
    R.score += R.speed * Math.abs(R.yaw) * dt * 105 * R.multiplier * (b.gearboxCombo || 1) * (R.shoe.comboMul || 1) * modeBoost;
    if (R.t - R.lastSmoke > 0.032) { R.lastSmoke = R.t; emitSmoke(R, 1); }
    if (R.ebake > 0.25) R.combo += dt * 0.6;
    R.driftHeld = true;
  } else {
    const decay = (mode.id === 'combo' ? 2.4 : 1.35) * (R.combo > 1.5 ? 1.5 : 1);
    R.combo = Math.max(0, R.combo - dt * decay);
    R.multiplier = 1 + Math.min(4.5, R.combo * 0.16);
    R.driftHeld = false;
  }
  R.drifting = drifting;
  R.wasDrifting = drifting;

  // ---- walls --------------------------------------------------------------
  const wallLimit = Math.max(2.2, map.halfWidth - 1.15);
  if (Math.abs(R.x) > wallLimit) {
    R.x = Math.sign(R.x) * wallLimit;
    if (R.t > R.wallCooldown && R.speed > 5) wallHit(R, Math.abs(R.latV));
    R.latV *= -0.28;
  }

  // ---- progress & mode-specific logic ------------------------------------
  R.dist += R.speed * dt;
  R.topSpeed = Math.max(R.topSpeed || 0, R.speed * 3.6);

  updateTraffic(R, dt);
  updateMode(R, dt);

  // ---- clock / finish -----------------------------------------------------
  if (R.phase === 'racing') {
    if (R.dist >= map.distance) {
      if (mode.id === 'drag') R.et = R.elapsed;
      finishRun(R, 'finish');
    } else if (mode.id === 'drift' && R.score >= mode.target && R.timeLeft <= 0) {
      finishRun(R, 'time');
    } else if (R.timeLeft <= 0) {
      finishRun(R, 'time');
    }
  }
}

function wallHit(R, latSpeed = 4) {
  R.wallCooldown = R.t + 0.45;
  R.speed *= 0.72;
  R.shake = Math.max(R.shake, 0.95);
  R.damageFlash = Math.max(R.damageFlash, 0.85);
  R.combo = 0;
  R.multiplier = 1;
  emitSparks(R, 10 + Math.round(latSpeed * 2));
  audio.crash();
  vibrate(35);
  flashMsg(R, 'WALL! COMBO BROKEN', 'bad', 1.0);
  if (R.mode.id === 'police') R.heat = Math.min(100, R.heat + 12);
  if (R.mode.id === 'tow') {
    R.loadHealth = Math.max(0, R.loadHealth - 16 / (R.shoe.towMul || 1));
    R.loadSway = clamp(R.loadSway + Math.sign(R.x || 1) * 1.2, -2, 2);
  }
}

function emitSmoke(R, strength = 1) {
  if (R.smoke.length > 105) return;
  const V = R.V;
  const side = Math.random() < 0.5 ? -1 : 1;
  const x = V.W / 2 + clamp(R.latV * 3.2, -14, 14) + R.yaw * 16 + side * 34 * V.carScale * 2 + (Math.random() - 0.5) * 22;
  const y = V.playerY - 2 + (Math.random() - 0.5) * 12;
  R.smoke.push({
    x, y,
    vx: (Math.random() - 0.5) * 34 - R.steer * 18,
    vy: -8 - Math.random() * 20,
    size: (14 + Math.random() * 22) * V.carScale * 2.2 * (0.75 + strength * 0.5),
    life: 0.55 + Math.random() * 0.45,
    max: 1.0,
    alpha: (0.55 + Math.random() * 0.4) * (0.65 + strength * 0.5) * (R.build.smokeMul || 1)
  });
}

function emitSparks(R, n = 8) {
  const V = R.V;
  const x = V.W / 2 + (Math.sign(R.x) || 1) * V.W * 0.2;
  const y = V.playerY + 8;
  for (let i = 0; i < n; i++) {
    R.sparks.push({
      x: x + (Math.random() - 0.5) * 24, y: y + (Math.random() - 0.5) * 12,
      vx: (Math.random() - 0.5) * 220 - Math.sign(R.x) * 60,
      vy: -40 - Math.random() * 150,
      life: 0.25 + Math.random() * 0.3, max: 0.55
    });
  }
  if (R.sparks.length > 70) R.sparks.splice(0, R.sparks.length - 70);
}

function updateParticles(R, dt) {
  for (let i = R.smoke.length - 1; i >= 0; i--) {
    const s = R.smoke[i];
    s.life -= dt;
    s.x += (s.vx - R.latV * 4) * dt;
    s.y += s.vy * dt;
    s.vy *= 0.985;
    s.size += dt * 28;
    if (s.life <= 0) R.smoke.splice(i, 1);
  }
  for (let i = R.sparks.length - 1; i >= 0; i--) {
    const p = R.sparks[i];
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
    if (p.life <= 0) R.sparks.splice(i, 1);
  }
}

function updateWeather(R, dt) {
  const w = R.weather;
  if (w.kind === 'clear' || !w.drops.length) { w.flash = Math.max(0, w.flash - dt * 3); return; }
  for (const p of w.drops) {
    p.y += p.vy * dt;
    p.x += (p.vx + (R.speed * 0.0009)) * dt;
    if (w.kind === 'snow') {
      p.x += Math.sin(R.t * 1.3 + p.y * 12) * dt * 0.03;
      if (p.y > 1.02) { p.y = -0.02; p.x = Math.random(); }
    } else if (p.y > 1.02) {
      p.y = -0.04 * Math.random(); p.x = Math.random();
    }
    if (p.x < -0.05) p.x += 1.1;
    if (p.x > 1.05) p.x -= 1.1;
  }
  if (w.kind === 'storm') {
    w.nextFlash -= dt;
    if (w.nextFlash <= 0) {
      w.nextFlash = 3.5 + Math.random() * 6;
      w.flash = 1;
    }
  }
  w.flash = Math.max(0, w.flash - dt * 2.8);
}

function updateTraffic(R, dt) {
  const mode = R.mode.id;
  const half = R.map.halfWidth;
  for (const c of R.traffic) {
    c.z += c.speed * dt;
    if (Math.abs(c.z - R.dist) < 2.3 && Math.abs(c.lat - R.x) < 1.55 && R.t > R.trafficCooldown) {
      R.trafficCooldown = R.t + 0.7;
      R.speed *= 0.5;
      R.shake = Math.max(R.shake, 0.8);
      R.damageFlash = Math.max(R.damageFlash, 0.7);
      R.combo = 0;
      R.multiplier = 1;
      R.x = clamp(R.x + (R.x >= c.lat ? 1.6 : -1.6), -half + 1, half - 1);
      emitSparks(R, 8);
      audio.crash();
      vibrate(30);
      flashMsg(R, 'TRAFFIC HIT!', 'bad', 1.0);
      if (mode === 'police') R.heat = Math.min(100, R.heat + 10);
      if (mode === 'tow') R.loadHealth = Math.max(0, R.loadHealth - 14 / (R.shoe.towMul || 1));
      c.z = R.dist + 95 + Math.random() * 80;
      c.lat = clamp(-half + Math.random() * half * 2, -half + 1, half - 1);
    }
    if (c.z < R.dist - 18 || c.z > R.dist + 340) {
      c.z = R.dist + 110 + Math.random() * 170;
      c.lat = clamp(-half + Math.random() * half * 2, -half + 1, half - 1);
      c.colors = TRAFFIC_PALETTES[Math.floor(Math.random() * TRAFFIC_PALETTES.length)];
      c.plate = PLATES[Math.floor(Math.random() * PLATES.length)];
      c.speed = 8 + Math.random() * 9;
    }
  }
}

function updateMode(R, dt) {
  const mode = R.mode;
  const map = R.map;

  if (mode.id === 'drift' || mode.id === 'combo') {
    const prog = clamp(R.dist / map.distance, 0, 1);
    R.rivalScore = mode.target * 0.82 * Math.pow(prog, 0.92) + (R.drifting ? 0 : 0);
  }

  if (mode.id === 'drag') {
    const rv = R.rival;
    const t = R.elapsed;
    const a = 2 * map.distance / (rv.et * rv.et);
    rv.dist = Math.min(map.distance, 0.5 * a * t * t);
    rv.speed = Math.min(90, a * t);
    if (rv.dist >= map.distance) {
      rv.finished = true;
      if (R.dist < map.distance) finishRun(R, 'rival');
    }
  }

  if (mode.id === 'rust') {
    const rv = R.rival;
    const gap = R.dist - rv.dist;
    let target = rv.baseSpeed * (map.gripMul < 0.9 ? 0.88 : 1);
    if (gap > 32) target += 4.4;
    else if (gap < -32) target -= 3.0;
    else target += Math.sin(R.t * 0.4) * 1.2;
    rv.speed = lerp(rv.speed, target, 1 - Math.exp(-dt * 0.8));
    rv.dist += rv.speed * dt;
    if (rv.dist >= map.distance) {
      rv.finished = true;
      rv.dist = map.distance;
      if (R.dist < map.distance) finishRun(R, 'rival');
    }
  }

  if (mode.id === 'police') {
    const fast = R.speed > 22;
    let rate = 0;
    if (R.speed < 4.5) rate += 7.5;
    else if (R.speed < 11) rate += 2.4;
    else if (fast) rate -= 7.5;
    else rate -= 2.2;
    R.heat = clamp(R.heat + rate * dt, 0, 100);

    if (!R.cops.length) {
      R.cops = [
        { dz: 44, lat: R.x > 0 ? 2.6 : -2.6, phase: 0 },
        { dz: 30, lat: R.x > 0 ? -2.8 : 2.8, phase: 1.7 }
      ];
    }
    for (const c of R.cops) {
      const targetGap = 7 + (1 - R.heat / 100) * 48;
      c.dz = lerp(c.dz, targetGap + Math.sin(R.t * 0.8 + c.phase) * 3, 1 - Math.exp(-dt * 0.55));
      c.dz = clamp(c.dz, 2.4, 70);
      c.lat = lerp(c.lat, clamp(R.x + Math.sin(R.t * 0.5 + c.phase) * 2.4, -map.halfWidth + 1.2, map.halfWidth - 1.2), 1 - Math.exp(-dt * 0.6));
    }
    if (R.heat >= 100) finishRun(R, 'busted');
  }

  if (mode.id === 'tow') {
    const stability = (R.build.stability || 1) * (R.shoe.towMul || 1);
    const harshBrake = R.brake > 0.65 && R.speed > 9;
    const steerJerk = Math.abs(R.steer - R.prevSteer) / Math.max(dt, 0.001);
    const overRev = R.engineRpm > R.redline * 0.93 && R.gear > 0;
    const overSpeed = R.speed > 38;
    const loadDrain = (harshBrake ? 9 : 0) + (steerJerk > 2.4 && R.speed > 10 ? 3.2 : 0) + (overRev ? 3.6 : 0) + (overSpeed ? 2.2 : 0);
    R.loadHealth = clamp(R.loadHealth - (loadDrain * dt) / Math.max(0.5, stability), 0, 100);

    const swayTarget = (R.steer * 1.5 + R.yaw * 3) * clamp(R.speed / 22, 0, 1.2) * (harshBrake ? 1.25 : 1);
    R.swayVel = lerp(R.swayVel, (swayTarget - R.loadSway) * 2.4, 1 - Math.exp(-dt * 3));
    R.loadSway = clamp(R.loadSway + R.swayVel * dt, -2.2, 2.2);
    R.x = clamp(R.x + R.loadSway * 0.35 * dt, -map.halfWidth + 1.15, map.halfWidth - 1.15);

    const heatBuild = map.physics?.heatBuild || 1;
    const cooling = Math.max(0.4, R.build.cooling || 1);
    const revFrac = R.engineRpm / R.redline;
    let tempRate = (0.55 + R.throttle * 0.9 + Math.pow(revFrac, 2.2) * 2.4) * heatBuild / (cooling * 2.1);
    if (R.speed > 10 && R.throttle < 0.55) tempRate -= 1.1 * cooling;
    if (overRev) tempRate += 3.2 * heatBuild;
    R.engineTemp = clamp(R.engineTemp + tempRate * dt, 20, 132);

    if (R.loadHealth <= 54.9) finishRun(R, 'load');
    else if (R.engineTemp >= 120) finishRun(R, 'overheat');
    if (overRev && R.t - (R.lastRevMsg || 0) > 2.4) { R.lastRevMsg = R.t; flashMsg(R, 'OVER-REV · EASE OFF', 'bad', 1.1); }
    if (harshBrake && R.t - (R.lastBrakeMsg || 0) > 2.8) { R.lastBrakeMsg = R.t; flashMsg(R, 'TRAILER LURCH!', 'bad', 0.9); }
  }
  R.prevSteer = R.steer;
}

function engineAudioParams(R) {
  const b = R.build;
  return {
    rpm: R.engineRpm, throttle: R.throttle, redline: R.redline,
    cylinders: b.engine.cylinders, sound: b.sound, induction: b.induction,
    boost: (R.boostBuild || 0) * (R.tuning?.boost ?? b.tuning.boost ?? 0),
    maxBoost: b.maxBoost || 0.9, load: clamp(R.throttle * 0.7 + (R.speed / 80) * 0.5, 0, 1.3),
    soundVol: b.soundVol, soundPitch: b.soundPitch,
    gearboxWhine: b.gearboxWhine, speedFrac: clamp(R.speed / 75, 0, 1.3), isEV: b.isEV
  };
}

function updateAudio(R) {
  if (R.phase === 'intro') return;
  audio.updateEngine(engineAudioParams(R));
}

// ---------------------------------------------------------------------------
// Finish / payout / overlays
// ---------------------------------------------------------------------------
function computeCash(R, won, completed) {
  const mode = R.mode, map = R.map;
  const base = MODE_BASE[mode.id] * (map.payout || 1) * (mode.payout || 1);
  const mult = won ? 1 : completed ? 0.55 : 0.28;
  let bonus = 0;
  if (mode.id === 'drag') {
    bonus = won ? Math.max(0, R.rivalEt - (R.et || R.elapsed)) * 480 : 0;
  } else if (mode.id === 'drift' || mode.id === 'combo') {
    bonus = Math.min(2400, (R.score / 28) * (won ? 1 : 0.35));
  } else if (mode.id === 'rust') {
    const cheap = clamp(1 - (R.build.car.price || 0) / 115000, 0, 1);
    bonus = Math.round(cheap * 2700 * (won ? 1 : 0.25));
  } else if (mode.id === 'police') {
    bonus = Math.round((1 - R.heat / 100) * 750 * (won ? 1 : 0.3));
  } else if (mode.id === 'tow') {
    bonus = Math.round(clamp((R.loadHealth - 55) / 45, 0, 1) * 950 * (won ? 1 : 0.2));
  }
  return Math.max(0, Math.round(base * mult + bonus * (won ? 1 : 0.5)));
}

function finishRun(R, cause) {
  if (R.phase === 'finished') return;
  R.phase = 'finished';
  R.phaseT = 0;
  R.finishCause = cause;
  R.paused = false;
  R.el.shell.dataset.phase = 'finished';
  for (const k of Object.keys(R.inputs)) R.inputs[k] = false;
  syncPedalClasses(R);
  hideBanner(R);
  clearMsg(R);
  const mode = R.mode, map = R.map;
  R.topSpeed = Math.max(R.topSpeed || 0, R.speed * 3.6);

  let won = false, completed = false;
  if (mode.id === 'drift') {
    won = R.score >= mode.target;
    completed = R.dist >= map.distance || won;
  } else if (mode.id === 'drag') {
    if (R.et == null) R.et = R.elapsed;
    completed = R.dist >= map.distance && cause === 'finish';
    won = completed && R.et <= R.rivalEt + 0.0001;
  } else if (mode.id === 'police') {
    completed = R.dist >= map.distance && cause !== 'busted';
    won = completed && R.heat < 100;
  } else if (mode.id === 'rust') {
    completed = R.dist >= map.distance && cause === 'finish';
    won = completed && cause === 'finish';
    if (R.rival) R.rival.finished = R.rival.dist >= map.distance;
  } else if (mode.id === 'combo') {
    completed = R.dist >= map.distance && R.score >= mode.target;
    won = completed && cause === 'finish' && R.score >= R.rivalScore;
  } else if (mode.id === 'tow') {
    completed = R.dist >= map.distance && cause === 'finish' && R.loadHealth >= 55 && R.engineTemp < 120;
    won = completed;
  }
  R.won = !!won;
  R.completed = !!completed;

  const cash = computeCash(R, R.won, R.completed);
  const score = Math.round(R.score);
  const result = {
    mode: mode.id,
    won: R.won,
    completed: R.completed,
    cash,
    score,
    et: mode.id === 'drag' ? R.et : null,
    bestCombo: R.bestCombo,
    drifts: R.drifts,
    cause
  };
  const credited = recordRace(R.state, map.id, result);
  result.cash = credited;
  R.result = result;
  audio.stopEngine();
  if (R.won) { audio.good(); vibrate([30, 40, 50]); }
  else { audio.error(); vibrate(60); }
  showResultOverlay(R);
  updateHud(R, true);
}

function updateFinished(R, dt) {
  R.inputs.throttle = R.inputs.brake = R.inputs.left = R.inputs.right = R.inputs.ebake = false;
  R.speed = Math.max(0, R.speed - dt * (4 + R.speed * 0.35));
  R.steer = lerp(R.steer, 0, 1 - Math.exp(-dt * 4));
  R.throttle = lerp(R.throttle, 0, 1 - Math.exp(-dt * 4));
  R.brake = lerp(R.brake, 0.2, 1 - Math.exp(-dt * 3));
  R.ebake = 0;
  R.yaw = lerp(R.yaw, 0, 1 - Math.exp(-dt * 3));
  R.latV = lerp(R.latV, 0, 1 - Math.exp(-dt * 3));
  R.x += R.latV * dt;
  R.combo = Math.max(0, R.combo - dt * 2);
  R.multiplier = 1 + Math.min(4.5, R.combo * 0.16);
  R.engineRpm = lerp(R.engineRpm, R.idle, 1 - Math.exp(-dt * 1.4));
  R.shake = Math.max(0, R.shake - dt * 2.5);
  R.damageFlash = Math.max(0, R.damageFlash - dt * 2);
  R.lightSweep = (R.lightSweep + dt * 0.25) % 1;
}

function statCell(label, value, cls = '') {
  return `<div class="result-stat ${cls}"><small>${label}</small><strong>${value}</strong></div>`;
}

function showResultOverlay(R) {
  const res = R.result, mode = R.mode, map = R.map;
  if (!res || !R.el.overlay) return;
  const head = res.won ? 'Run Won!' : res.completed ? 'Run Complete' : (mode.id === 'police' && R.finishCause === 'busted' ? 'Busted!' : 'Run Failed');
  const sub = res.won ? 'Objective cleared · purse paid' : res.completed ? 'Objective missed · reduced payout' : (R.finishCause === 'time' ? 'The clock ran out.' : R.finishCause === 'load' ? 'Trailer load fell below 55%.' : R.finishCause === 'overheat' ? 'Engine overheated — limped to a stop.' : 'Try again with a cleaner run.');
  let stats = '';
  if (mode.id === 'drag') {
    stats = statCell('YOUR ET', (R.et || R.elapsed).toFixed(2) + 's', 'y') + statCell('RIVAL ET', R.rivalEt.toFixed(2) + 's', 'c') + statCell('TOP SPEED', Math.round(R.topSpeed || 0) + ' km/h') + statCell('CASH', fmtMoney(res.cash), 'g');
  } else if (mode.id === 'drift' || mode.id === 'combo') {
    stats = statCell('SCORE', fmtNum(Math.round(R.score)), 'y') + statCell('RIVAL', fmtNum(Math.round(R.rivalScore)), 'c') + statCell('BEST COMBO', R.bestCombo.toFixed(1) + '×') + statCell('TIME', fmtTime(R.elapsed), '');
  } else if (mode.id === 'police') {
    stats = statCell('HEAT', Math.round(R.heat) + '%', 'y') + statCell('DISTANCE', Math.round(Math.min(R.dist, map.distance)) + ' m', 'c') + statCell('TIME', fmtTime(R.elapsed), '') + statCell('CASH', fmtMoney(res.cash), 'g');
  } else if (mode.id === 'rust') {
    const margin = Math.round(R.dist - (R.rival?.dist || 0));
    stats = statCell('MARGIN', (margin >= 0 ? '+' : '') + margin + ' m', 'y') + statCell('RIVAL ET', fmtTime(R.rival?.finished ? R.elapsed + Math.max(0, -margin) / 32 : R.elapsed), 'c') + statCell('TIME', fmtTime(R.elapsed), '') + statCell('CASH', fmtMoney(res.cash), 'g');
  } else if (mode.id === 'tow') {
    stats = statCell('LOAD', Math.round(R.loadHealth) + '%', 'y') + statCell('TEMP', Math.round(R.engineTemp) + '°C', 'c') + statCell('TIME', fmtTime(R.elapsed), '') + statCell('CASH', fmtMoney(res.cash), 'g');
  } else {
    stats = statCell('SCORE', fmtNum(Math.round(R.score)), 'y') + statCell('TIME', fmtTime(R.elapsed), 'c') + statCell('DISTANCE', Math.round(Math.min(R.dist, map.distance)) + ' m', '') + statCell('CASH', fmtMoney(res.cash), 'g');
  }
  const notes = [];
  if (mode.id === 'drift') notes.push(`Target ${fmtNum(mode.target)} pts · Rival score ${fmtNum(Math.round(R.rivalScore))}`);
  if (mode.id === 'combo') notes.push(`Target ${fmtNum(mode.target)} pts · beat rival ${fmtNum(Math.round(R.rivalScore))}`);
  if (mode.id === 'drag') notes.push(res.won ? 'Green-light launch and clean shifts beat the rival ET.' : `Rival ran a fixed ${R.rivalEt.toFixed(2)}s ET — upgrade or clean up your launch.`);
  if (mode.id === 'police') notes.push(`Reach the bridge with heat under 100%. Final heat ${Math.round(R.heat)}%.`);
  if (mode.id === 'rust') notes.push(`Budget underdog bonus applies — you spent less than the showroom supercar.`);
  if (mode.id === 'tow') notes.push('Finish with 55%+ load condition and engine temp below 120°C.');
  notes.push(`${map.name} · ${WEATHER_LABEL[map.weather] || map.weather} · ${R.build.car.name}`);

  R.el.overlay.innerHTML = `
    <div class="race-result-card panel">
      <div class="result-hero">
        <div class="eyebrow accent">${mode.tag} · ${map.name}</div>
        <h2 class="${res.won ? 'good' : 'bad'}">${head}</h2>
        <p>${sub}</p>
      </div>
      <div class="result-stats">${stats}</div>
      <div class="payout-row"><span>Purse paid to garage</span><strong>+${fmtMoney(res.cash)}</strong></div>
      <div class="result-notes">${notes.map(n => `<span>${n}</span>`).join('')}</div>
      <div class="modal-actions race-result-actions">
        <button class="btn btn-primary" data-race-act="retry">Retry Run</button>
        <button class="btn btn-ghost" data-race-act="exit">Back to Garage</button>
      </div>
    </div>`;
  R.el.overlay.classList.remove('hidden');
}

function showPauseOverlay(R) {
  if (!R.el.overlay) return;
  R.el.overlay.innerHTML = `
    <div class="race-pause-card panel">
      <div class="eyebrow accent">Paused · ${R.mode.tag}</div>
      <h2>Pit Stop</h2>
      <p>${R.map.name} · ${Math.round(R.dist)} / ${Math.round(R.map.distance)} m covered.</p>
      <div class="race-controls-card">
        <span><b>W / ↑</b> Gas</span><span><b>S / ↓</b> Brake</span>
        <span><b>A D / ← →</b> Steer</span><span><b>Shift / C</b> Clutch</span>
        <span><b>1–6 / 0</b> Gears</span><span><b>Space</b> E-brake</span>
      </div>
      <div class="modal-actions race-result-actions">
        <button class="btn btn-primary" data-race-act="resume">Resume</button>
        <button class="btn btn-ghost" data-race-act="retry">Restart Run</button>
        <button class="btn btn-danger" data-race-act="exit">Exit to Garage</button>
      </div>
    </div>`;
  R.el.overlay.classList.remove('hidden');
}

function setPaused(R, p) {
  if (R.phase === 'finished') {
    if (p && R.opts.onExit) R.opts.onExit();
    return;
  }
  if (R.paused === p) return;
  R.paused = p;
  if (p) {
    for (const k of Object.keys(R.inputs)) R.inputs[k] = false;
    syncPedalClasses(R);
    showPauseOverlay(R);
    audio.stopEngine();
  } else {
    R.el.overlay.innerHTML = '';
    R.el.overlay.classList.add('hidden');
    audio.startEngine();
    R.lastT = performance.now();
  }
}

// ---------------------------------------------------------------------------
// HUD
// ---------------------------------------------------------------------------
function setText(el, txt) {
  if (!el) return;
  if (el._txt !== txt) { el._txt = txt; el.textContent = txt; }
}
function setWidth(el, pct) {
  if (!el) return;
  const v = Math.round(clamp(pct, 0, 100) * 10) / 10 + '%';
  if (el._w !== v) { el._w = v; el.style.width = v; }
}
function toggleClass(el, cls, on) {
  if (el) el.classList.toggle(cls, !!on);
}

function updateGateUi(R) {
  if (!R.el.gateHits) return;
  for (const btn of R.el.gateHits) {
    const g = Number(btn.dataset.gear);
    btn.classList.toggle('active', g === R.gear);
    btn.classList.toggle('shifting', g === R.gear && R.shiftTimer > 0);
  }
}

function updateHud(R, force = false) {
  const el = R.el;
  if (!el || !el.gear) return;
  const mode = R.mode, map = R.map, b = R.build;
  const kmh = R.speed * 3.6;

  // ---- cleanup transient banners -----------------------------------------
  if (R.phase === 'racing' && R.centerUntil && R.t > R.centerUntil) { hideBanner(R); R.centerUntil = 0; }
  if (R.msg.text && R.t > R.msg.until) clearMsg(R);

  // ---- gauge --------------------------------------------------------------
  setText(el.gear, R.isEV ? 'D' : (R.gear > 0 ? String(R.gear) : 'N'));
  toggleClass(el.gear, 'neutral', !R.isEV && R.gear === 0);
  toggleClass(el.gear, 'shifting', R.shiftTimer > 0);
  setText(el.rpm, fmtNum(Math.round(R.engineRpm / 10) * 10));
  setWidth(el.rpmBar, (R.engineRpm / R.redline) * 100);
  toggleClass(el.rpmBar, 'hot', R.engineRpm > R.redline * 0.86);
  toggleClass(el.rpmBar, 'limit', R.engineRpm >= R.redline * 0.985);
  setText(el.speed, String(Math.round(kmh)));
  setText(el.redline, `REDLINE ${fmtNum(R.redline)}`);
  toggleClass(el.flagClutch, 'on', R.clutch > 0.45 || R.inputs.clutch || R.shiftTimer > 0);
  toggleClass(el.flagSpin, 'on', R.wheelspin > 0.18);
  toggleClass(el.flagRev, 'on', R.revLimiter || R.engineRpm >= R.redline * 0.95);

  // ---- timer --------------------------------------------------------------
  const tl = Math.max(0, R.timeLeft);
  setText(el.rtVal, tl < 10 && R.phase === 'racing' ? tl.toFixed(1) + 's' : fmtTime(tl));
  toggleClass(el.rtVal, 'urgent', tl < 10 && R.phase === 'racing');

  // ---- score / mode card ---------------------------------------------------
  const score = Math.round(R.score);
  let rScoreLabel = 'SCORE', rScoreVal = fmtNum(score), rScoreExtra = `×${R.multiplier.toFixed(1)}`;
  if (mode.id === 'drag') {
    rScoreLabel = 'ELAPSED'; rScoreVal = (R.phase === 'finished' ? (R.et || R.elapsed) : R.elapsed).toFixed(2) + 's';
    rScoreExtra = `RIVAL ${R.rivalEt.toFixed(2)}s`;
  } else if (mode.id === 'police') {
    rScoreLabel = 'HEAT'; rScoreVal = Math.round(R.heat) + '%';
    const minGap = R.cops.length ? Math.min(...R.cops.map(c => c.dz)) : 0;
    rScoreExtra = R.cops.length ? `COPS ${Math.max(0, Math.round(minGap))} m` : 'NO CONTACT';
  } else if (mode.id === 'rust') {
    const gap = Math.round(R.dist - (R.rival?.dist || 0));
    rScoreLabel = 'GAP'; rScoreVal = (gap >= 0 ? '+' : '') + gap + ' m';
    rScoreExtra = gap >= 0 ? 'AHEAD OF RIVAL' : 'CHASING RIVAL';
  } else if (mode.id === 'tow') {
    rScoreLabel = 'LOAD'; rScoreVal = Math.round(R.loadHealth) + '%';
    rScoreExtra = `TEMP ${Math.round(R.engineTemp)}°C`;
  } else {
    rScoreExtra = `×${R.multiplier.toFixed(1)} · COMBO ${R.combo.toFixed(1)}`;
  }
  setText(el.rsLbl, rScoreLabel); setText(el.rsVal, rScoreVal); setText(el.rsExtra, rScoreExtra);
  toggleClass(el.rsVal, 'bad', (mode.id === 'police' && R.heat > 75) || (mode.id === 'tow' && R.loadHealth < 62) || (mode.id === 'rust' && R.dist - (R.rival?.dist || 0) < -15));

  // ---- objective card ------------------------------------------------------
  const dist = Math.min(R.dist, map.distance);
  const prog = dist / map.distance;
  let title = mode.objective, sub = '', extra = '', bar = prog, barWarn = false;
  if (mode.id === 'drift') {
    title = `Score ${fmtNum(mode.target)} drift points`;
    sub = `${fmtNum(score)} / ${fmtNum(mode.target)} · Rival ${fmtNum(Math.round(R.rivalScore))}`;
    extra = `${Math.round(dist)} / ${Math.round(map.distance)} m`;
    bar = R.score / mode.target;
  } else if (mode.id === 'combo') {
    title = `Reach the finish with ${fmtNum(mode.target)}+ combo`;
    sub = `${fmtNum(score)} / ${fmtNum(mode.target)} · Rival ${fmtNum(Math.round(R.rivalScore))}`;
    extra = `${Math.round(dist)} / ${Math.round(map.distance)} m`;
    bar = R.score / mode.target;
  } else if (mode.id === 'drag') {
    title = `Beat the rival over ${Math.round(map.distance)} m`;
    sub = `${Math.round(R.dist)} / ${Math.round(map.distance)} m · Rival ${Math.round(R.rival.dist)} m`;
    extra = R.phase === 'countdown' ? 'STAGE · CLUTCH + GAS' : R.phase === 'intro' ? 'STAGING' : 'FULL THROTTLE';
    bar = prog;
  } else if (mode.id === 'police') {
    title = 'Escape the pursuit and reach the bridge';
    sub = `Heat ${Math.round(R.heat)}% · ${Math.round(dist)} / ${Math.round(map.distance)} m`;
    extra = R.heat > 70 ? 'BOXED IN — GO FASTER!' : 'KEEP MOMENTUM';
    bar = prog; barWarn = R.heat > 70;
  } else if (mode.id === 'rust') {
    title = 'Beat the showroom supercar to the summit';
    const gap = Math.round(R.dist - (R.rival?.dist || 0));
    sub = `${gap >= 0 ? 'Ahead by' : 'Behind by'} ${Math.abs(gap)} m · ${Math.round(dist)} / ${Math.round(map.distance)} m`;
    extra = `Rival ${Math.round(R.rival?.dist || 0)} m`;
    bar = prog;
  } else if (mode.id === 'tow') {
    title = 'Haul the trailer with 55%+ load condition';
    sub = `Load ${Math.round(R.loadHealth)}% · Temp ${Math.round(R.engineTemp)}°C · ${Math.round(dist)} / ${Math.round(map.distance)} m`;
    extra = R.engineTemp > 98 ? 'ENGINE HOT!' : R.loadHealth < 68 ? 'LOAD AT RISK!' : 'SMOOTH IS FAST';
    bar = prog; barWarn = R.loadHealth < 68 || R.engineTemp > 98;
  }
  setText(el.roTitle, title);
  setText(el.roSub, sub);
  setText(el.roExtra, extra);
  setWidth(el.roBar, bar * 100);
  toggleClass(el.roBar, 'warn', barWarn);
  toggleClass(el.roBar, 'done', bar >= 1);

  updateGateUi(R);
  syncPedalActive(R);
}

function syncPedalActive(R) {
  if (!R.el.pedals) return;
  for (const btn of R.el.pedals) {
    if (btn.dataset.hold) btn.classList.toggle('active', !!R.inputs[btn.dataset.hold]);
    if (btn.dataset.toggle) btn.classList.toggle('active', !!R.inputs[btn.dataset.toggle]);
  }
}
