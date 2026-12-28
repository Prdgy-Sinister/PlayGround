// Persistent player profile, economy and effective-build calculations.
// Every car stores its own engine, gearbox, 10 mod tiers, final drive, tuning
// and dyno baseline inside localStorage (key fullGas.footworkDrift.v2).
import {
  MAP_BY_ID, MODE_BY_ID, SHOE_BY_ID, SHOES,
  clamp, resolveEngine, shapeTorque, getShoe
} from './data.js';
import { CARS, CAR_BY_ID, getCar } from './cars.js';
import { ENGINE_BY_ID, getEngine } from './engines.js';
import { GEARBOX_BY_ID, getGearbox } from './gearboxes.js';
import { MOD_CATEGORIES, MOD_BY_ID, aggregateMods } from './mods.js';
void CARS;

export const STORE_KEY = 'fullGas.footworkDrift.v2';
const SAVE_EVENT = 'fullgas:state';

const emptyMods = () => Object.fromEntries(MOD_CATEGORIES.map(c => [c.id, 0]));

export function newBuild() {
  return {
    swap: null,
    gearbox: null,
    mods: emptyMods(),
    tuning: null,
    tuningEngine: null,
    baseline: null,
    previousRun: null,
    lastRun: null,
    bestScore: 0,
    bestEt: null,
    runs: 0
  };
}

export function defaultState() {
  return {
    version: 3,
    cash: 30000,
    selectedCar: 'touge86',
    selectedMap: 'harbor',
    garageTab: 'showroom',
    sound: true,
    volume: 0.8,
    ownedCars: ['touge86'],
    builds: {},
    ownedShoes: ['street'],
    equippedShoe: 'street',
    completed: {},
    stats: { runs: 0, wins: 0, bestCombo: 0, totalEarned: 0, drifts: 0, dynoPulls: 0, categories: 0 },
    helpSeen: false
  };
}

export function stockEngineFor(car) {
  const base = getEngine(car.stockEngineId);
  const meta = car.stockMeta || {};
  return resolveEngine({
    ...base,
    ...meta,
    id: car.stockEngineId,
    artId: base.id,
    sound: meta.sound || base.sound,
    stock: true,
    torque: car.torque,
    redline: car.redline,
    curve: { ...base.curve, ...car.curve, idle: base.curve.idle, redlineRef: car.redline }
  });
}

function clampTuning(build, engineInfo) {
  const t = build.tuning;
  if (!t) return;
  t.boost = clamp(Number(t.boost) || 0, engineInfo.boostMin, engineInfo.maxBoost);
  t.revLimit = clamp(Math.round(Number(t.revLimit) || engineInfo.baseRedline), Math.round(engineInfo.baseRedline * 0.82), Math.round(engineInfo.baseRedline * 1.1));
  t.finalDrive = clamp(Number(t.finalDrive) || engineInfo.stockFinalDrive, 2.6, 5.6);
}

export function ensureBuild(state, carId) {
  if (!state.builds) state.builds = {};
  if (!state.builds[carId]) state.builds[carId] = newBuild();
  const b = state.builds[carId];
  if (!b.mods) b.mods = emptyMods();
  for (const c of MOD_CATEGORIES) {
    if (!Number.isFinite(b.mods[c.id])) b.mods[c.id] = 0;
    b.mods[c.id] = Math.max(0, Math.min(c.tiers.length - 1, Math.round(b.mods[c.id])));
  }
  if (b.swap && !ENGINE_BY_ID[b.swap]) b.swap = null;
  if (b.gearbox && !GEARBOX_BY_ID[b.gearbox]) b.gearbox = null;
  if (b.swap === (CAR_BY_ID[carId]?.stockEngineId)) b.swap = null;
  return b;
}

// The tuned engine configuration before the per-car boost/rev/final-drive trims.
function resolvePowertrain(state, car, b) {
  const isSwap = Boolean(b.swap && b.swap !== car.stockEngineId);
  const engine = isSwap ? getEngine(b.swap) : stockEngineFor(car);
  const mods = aggregateMods(b.mods);
  const engineForced = engine.induction !== 'na' && engine.induction !== 'ev';
  const isEV = engine.induction === 'ev' || !!engine.isEV;
  let induction = engine.induction;
  if (mods.forced && !isEV) induction = mods.forceType || 'turbo';
  const forced = !isEV && (engineForced || mods.forced);
  let baseBoost, maxBoost;
  if (isEV) { baseBoost = 0; maxBoost = 0.25; }
  else if (forced) {
    if (engineForced) {
      baseBoost = engine.baseBoost + mods.boostAdd;
      maxBoost = engine.maxBoost + mods.maxBoostAdd + mods.boostAdd;
    } else {
      baseBoost = 0.42 + mods.boostAdd;
      maxBoost = baseBoost + 0.72 + mods.maxBoostAdd;
    }
  } else { baseBoost = 0; maxBoost = 0.35; }
  const baseRedline = Math.round((engine.redline + mods.revAdd) / 50) * 50;
  return { isSwap, engine, mods, forced, isEV, induction, baseBoost: +baseBoost.toFixed(3), maxBoost: +maxBoost.toFixed(3), boostMin: forced ? Math.min(0.25, baseBoost * 0.4) : 0, baseRedline, engineForced };
}

function ensureTuning(car, b, pt) {
  const engineKey = `${pt.isSwap ? pt.engine.id : 'stock'}|${b.gearbox || 'stock'}|${JSON.stringify(b.mods)}`;
  if (b.tuningEngine !== engineKey || !b.tuning) {
    const sameEngine = b.tuning && b.tuningEngine && b.tuningEngine.split('|')[0] === engineKey.split('|')[0];
    const oldBoost = b.tuning?.boost, oldDrive = b.tuning?.finalDrive, oldRev = b.tuning?.revLimit;
    b.tuning = { boost: pt.baseBoost, revLimit: pt.baseRedline, finalDrive: oldDrive || car.finalDrive };
    // When only mods changed, preserve the player's chosen boost/limiter/final drive.
    if (sameEngine) {
      if (oldBoost != null) b.tuning.boost = clamp(oldBoost, pt.boostMin, pt.maxBoost);
      if (oldRev != null) b.tuning.revLimit = oldRev;
    }
    b.tuningEngine = engineKey;
  }
  clampTuning(b, { boostMin: pt.boostMin, maxBoost: pt.maxBoost, baseRedline: pt.baseRedline, stockFinalDrive: car.finalDrive });
  return b.tuning;
}

export function computeBuild(state, carId) {
  const car = CAR_BY_ID[carId] || CARS[0];
  const b = ensureBuild(state, car.id);
  const pt = resolvePowertrain(state, car, b);
  const { engine, mods, isSwap, forced, isEV } = pt;
  const tuning = ensureTuning(car, b, pt);

  const stockGb = getGearbox(car.stockGearbox || 'g5_street');
  const gearbox = getGearbox(b.gearbox || car.stockGearbox || 'g5_street');
  const gearboxDelta = gearbox.weightDelta - stockGb.weightDelta;
  const ratios = isEV ? [1.0] : gearbox.ratios;

  // ---- torque model -------------------------------------------------------
  const spoolShift = mods.spoolShift || 0;
  const curve = { ...engine.curve, redlineRef: pt.baseRedline };
  if (curve.spoolRpm) curve.spoolRpm = Math.max(1100, curve.spoolRpm + spoolShift);
  curve.topKick = (curve.topKick || 0) + mods.topKickAdd;

  const torqueBase = engine.torque * mods.torqueMul;
  let boostFactor = 1;
  if (isEV) boostFactor = 1 + tuning.boost * 0.5;
  else if (forced) boostFactor = clamp(0.62 + 0.38 * (tuning.boost / Math.max(0.3, pt.baseBoost)), 0.66, 1.48);
  else boostFactor = 1 + tuning.boost * 0.06;

  const revLimit = tuning.revLimit;
  const torqueAt = rpm => {
    const r = Math.min(rpm, revLimit);
    const powerBlend = 1 + (mods.powerMul - 1) * clamp((r - 0.22 * pt.baseRedline) / (0.48 * pt.baseRedline), 0, 1);
    const topMul = 1 + (mods.powerMulTop - 1) * clamp((r - 0.5 * pt.baseRedline) / (0.4 * pt.baseRedline), 0, 1);
    return torqueBase * torqueBaseMul(mods) * boostFactor * powerBlend * topMul * shapeTorque(curve, r);
  };
  // Dyno reads true crank output; the final drive is a chassis multiplier that
  // shows up in acceleration, cruise RPM and top speed rather than engine power.
  const dynoScale = 1;
  const dynoTorqueAt = rpm => torqueAt(rpm) * dynoScale;
  const hpAt = rpm => torqueAt(rpm) * rpm / 7127;

  let peakHp = 0, peakHpRpm = revLimit * 0.9, peakTq = 0, peakTqRpm = curve.torquePeakRpm;
  let dynoPeakHp = 0, dynoPeakHpRpm = peakHpRpm, dynoPeakTq = 0, dynoPeakTqRpm = peakTqRpm;
  const lo = Math.max(600, Math.round((curve.idle ?? 850) / 25) * 25);
  for (let r = lo; r <= revLimit; r += 15) {
    const t = torqueAt(r);
    const hp = t * r / 7127;
    if (hp > peakHp) { peakHp = hp; peakHpRpm = r; }
    if (t > peakTq) { peakTq = t; peakTqRpm = r; }
    if (hp * dynoScale > dynoPeakHp) { dynoPeakHp = hp * dynoScale; dynoPeakHpRpm = r; }
    if (t * dynoScale > dynoPeakTq) { dynoPeakTq = t * dynoScale; dynoPeakTqRpm = r; }
  }

  // ---- mass, balance & chassis --------------------------------------------
  const baseWeight = car.weight + (isSwap ? engine.weightDelta : 0) + gearboxDelta;
  const weight = Math.max(520, Math.round(baseWeight * (1 + mods.weightPct) + mods.weightKg));
  const frontBias = clamp(car.frontBias + (isSwap ? engine.biasShift / 100 : 0), 0.34, 0.7);
  const rearBias = 1 - frontBias;
  const grip = car.grip * mods.gripMul;
  const brake = mods.brakeMul;
  const shiftTime = Math.max(0.035, gearbox.shiftTime * mods.shiftMul);
  const drivetrainEffBase = isEV ? 0.94 : 0.87 + (gearbox.id === 'g6_dogbox' || gearbox.id === 'g6_seq' ? 0.03 : 0);
  const launchGrip = grip * mods.launchMul * gearbox.launchMul * (car.drivetrain === 'AWD' ? 1.12 : car.drivetrain === 'FWD' ? 0.94 : 1.0);
  const driftBias = car.driftBias * mods.driftMul;
  const powerToWeight = peakHp / (weight / 1000);
  const drivetrain = car.drivetrain;
  const driveLabel = drivetrain === 'AWD' && car.id === 'bajaPickup' ? '4WD / AWD' : drivetrain;
  const bodyRollBase = car.id === 'keiVan' ? 1.55 : car.id === 'landYacht' ? 1.22 : car.id === 'bajaPickup' ? 1.25 : 1;

  return {
    car, build: b, engine, gearbox, mods, isSwap, forced, isEV, induction: pt.induction,
    powerMul: mods.powerMul, boostFactor, baseBoost: pt.baseBoost, maxBoost: pt.maxBoost, boostMin: pt.boostMin,
    dynoScale, torqueAt, dynoTorqueAt, hpAt,
    peakHp, peakHpRpm, torquePeak: peakTq, torquePeakRpm: peakTqRpm, peakTorque: peakTq, peakTorqueRpm: peakTqRpm, maxTorque: peakTq,
    dynoPeakHp, dynoPeakHpRpm, dynoPeakTq, dynoPeakTqRpm,
    weight, frontBias, rearBias, grip, brake, ebake: mods.ebakeMul, stability: mods.stabilityMul,
    shiftTime, shiftSpeed: 1 / shiftTime, drivetrainEff: drivetrainEffBase, launchGrip, powerToWeight,
    redline: revLimit, baseRedline: pt.baseRedline, engineRedline: engine.redline, stockFinalDrive: car.finalDrive,
    drivetrain, driveLabel, tuning, gearRatios: ratios, finalDrive: tuning.finalDrive,
    driftBias, driftAngleMul: mods.driftAngleMul, smokeMul: mods.smokeMul, popMul: mods.popMul,
    cooling: mods.cooling, rideDrop: mods.rideDrop, bodyRoll: bodyRollBase * mods.rollMul,
    sound: engine.sound || 'i4', soundPitch: (engine.soundPitch || 1) + mods.soundPitchAdd, soundVol: mods.soundVol,
    gearboxWhine: gearbox.whine || 0, gearboxCombo: gearbox.comboMul || 1, clutchForgive: gearbox.clutchForgive || 0,
    engineLabel: isSwap ? engine.name : (engine.name || car.stockEngineId),
    exhaust: engine.exhaust || 'single', exhaustName: engine.exhaustName || engine.exhaust,
    gearboxLabel: isEV ? 'Single-Speed Direct Drive' : gearbox.name
  };
}

function torqueBaseMul(mods) { return 1 + (mods.powerMul - 1) * 0.35; }

export function topSpeedKmh(b) {
  const topGear = b.gearRatios[b.gearRatios.length - 1] || 1;
  const circ = 2 * Math.PI * 0.31;
  const hpLimited = Math.pow(Math.max(20, b.peakHp) / 95, 0.42) * 62;
  const gearLimited = (b.redline / (topGear * b.finalDrive)) * circ * 60 / 1000;
  return Math.min(gearLimited, hpLimited + 70);
}

export function buildSignature(b) {
  return [
    b.car.id, b.isSwap ? b.engine.id : 'stock', b.gearbox.id, JSON.stringify(b.build.mods),
    Number(b.tuning.boost).toFixed(2), b.tuning.revLimit, Number(b.tuning.finalDrive).toFixed(2)
  ].join('|');
}

export function getShoeMods(state) {
  const shoe = getShoe(state.equippedShoe);
  return { shoe, ...shoe.mods };
}

// ---------------------------------------------------------------------------
// Persistence
// ---------------------------------------------------------------------------
export function loadState() {
  const base = defaultState();
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); } catch { raw = null; }
  if (!raw || typeof raw !== 'object') return base;
  const s = { ...base, ...raw };
  s.stats = { ...base.stats, ...(raw.stats || {}) };
  s.ownedCars = Array.isArray(raw.ownedCars) ? [...new Set(raw.ownedCars.filter(id => CAR_BY_ID[id]))] : ['touge86'];
  if (!s.ownedCars.includes('touge86')) s.ownedCars.unshift('touge86');
  if (!CAR_BY_ID[s.selectedCar]) s.selectedCar = 'touge86';
  if (!MAP_BY_ID[s.selectedMap]) s.selectedMap = 'harbor';
  if (!['showroom', 'upgrades', 'gearbox', 'swaps', 'dyno'].includes(s.garageTab)) s.garageTab = 'showroom';
  s.cash = Number.isFinite(s.cash) ? Math.max(0, Math.round(s.cash)) : 30000;
  s.volume = clamp(Number.isFinite(s.volume) ? s.volume : 0.8, 0, 1);
  s.ownedShoes = Array.isArray(raw.ownedShoes) ? [...new Set(['street', ...raw.ownedShoes.filter(id => SHOE_BY_ID[id])])] : ['street'];
  if (!SHOE_BY_ID[s.equippedShoe] || !s.ownedShoes.includes(s.equippedShoe)) s.equippedShoe = 'street';
  s.completed = raw.completed && typeof raw.completed === 'object' ? raw.completed : {};
  s.builds = raw.builds && typeof raw.builds === 'object' ? raw.builds : {};
  for (const id of s.ownedCars) ensureBuild(s, id);
  ensureBuild(s, s.selectedCar);
  return s;
}

let saveTimer = 0;
export function saveState(state, immediate = false) {
  const write = () => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(SAVE_EVENT, { detail: { at: Date.now() } }));
    } catch { /* private mode / quota — keep playing */ }
  };
  if (immediate) { clearTimeout(saveTimer); write(); return; }
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 160);
}

export function onSaved(fn) {
  window.addEventListener(SAVE_EVENT, fn);
  return () => window.removeEventListener(SAVE_EVENT, fn);
}

// ---------------------------------------------------------------------------
// Mutations
// ---------------------------------------------------------------------------
const need = (state, price) => state.cash >= price ? null : `Need $${Math.round(price - state.cash).toLocaleString()} more`;

export function buyCar(state, carId) {
  const car = CAR_BY_ID[carId];
  if (!car) return { ok: false, msg: 'Unknown car' };
  if (state.ownedCars.includes(carId)) return { ok: false, msg: 'Already in your garage' };
  if (state.cash < car.price) return { ok: false, msg: `Need $${(car.price - state.cash).toLocaleString()} more` };
  state.cash -= car.price;
  state.ownedCars.push(carId);
  ensureBuild(state, carId);
  saveState(state, true);
  return { ok: true, msg: `${car.name} is yours!` };
}

export function installSwap(state, carId, engineId) {
  const car = CAR_BY_ID[carId];
  const engine = ENGINE_BY_ID[engineId];
  if (!car || !engine) return { ok: false, msg: 'Unknown engine' };
  if (!state.ownedCars.includes(carId)) return { ok: false, msg: 'Buy this car first' };
  if (!engine.compatible.includes(car.drivetrain)) return { ok: false, msg: `${engine.short} won’t fit a ${car.drivetrain} chassis` };
  if (engineId === car.stockEngineId) return { ok: false, msg: 'That engine is already fitted' };
  const b = ensureBuild(state, carId);
  if (b.swap === engineId) return { ok: false, msg: 'Already installed' };
  const price = Math.round(engine.price * (b.swap ? 0.55 : 1));
  const short = need(state, price);
  if (short) return { ok: false, msg: short };
  state.cash -= price;
  b.swap = engineId;
  b.tuning = null;
  b.tuningEngine = null;
  b.lastRun = null;
  b.previousRun = null;
  saveState(state, true);
  return { ok: true, msg: `${engine.name} fitted!`, price };
}

export function removeSwap(state, carId) {
  const car = CAR_BY_ID[carId];
  if (!car) return { ok: false, msg: 'Unknown car' };
  const b = ensureBuild(state, carId);
  if (!b.swap) return { ok: false, msg: 'Stock engine already fitted' };
  b.swap = null;
  b.tuning = null;
  b.tuningEngine = null;
  b.lastRun = null;
  b.previousRun = null;
  saveState(state, true);
  return { ok: true, msg: 'Stock engine refitted' };
}

export function installGearbox(state, carId, gbId) {
  const car = CAR_BY_ID[carId];
  const gb = GEARBOX_BY_ID[gbId];
  if (!car || !gb) return { ok: false, msg: 'Unknown gearbox' };
  if (!state.ownedCars.includes(carId)) return { ok: false, msg: 'Buy this car first' };
  const b = ensureBuild(state, carId);
  const stockId = car.stockGearbox || 'g5_street';
  if (gbId === stockId) {
    if (!b.gearbox) return { ok: false, msg: 'That is already the factory gearbox' };
    b.gearbox = null;
    b.tuningEngine = null;
    b.lastRun = null; b.previousRun = null;
    saveState(state, true);
    return { ok: true, msg: `${gb.name} is the factory fit — no charge` };
  }
  if (gbId === b.gearbox) return { ok: false, msg: 'Already installed' };
  const price = gb.price;
  const short = need(state, price);
  if (short) return { ok: false, msg: short };
  state.cash -= price;
  b.gearbox = gbId;
  b.tuningEngine = null;
  b.lastRun = null;
  b.previousRun = null;
  saveState(state, true);
  return { ok: true, msg: `${gb.name} installed!` };
}

export function removeGearbox(state, carId) {
  return installGearbox(state, carId, (CAR_BY_ID[carId]?.stockGearbox) || 'g5_street');
}

export function buyMod(state, carId, catId, tierIndex) {
  const car = CAR_BY_ID[carId];
  const cat = MOD_BY_ID[catId];
  if (!car || !cat) return { ok: false, msg: 'Unknown modification' };
  if (!state.ownedCars.includes(carId)) return { ok: false, msg: 'Buy this car first' };
  const b = ensureBuild(state, carId);
  const cur = b.mods[catId] || 0;
  const tierIdx = tierIndex == null ? cur + 1 : tierIndex;
  if (tierIdx <= cur) return { ok: false, msg: 'Already installed' };
  if (tierIdx !== cur + 1) return { ok: false, msg: 'Install tiers in order' };
  const tier = cat.tiers[tierIdx];
  if (!tier) return { ok: false, msg: 'Fully upgraded' };
  const short = need(state, tier.price);
  if (short) return { ok: false, msg: short };
  state.cash -= tier.price;
  b.mods[catId] = tierIdx;
  saveState(state, true);
  return { ok: true, msg: `${cat.name}: ${tier.name} installed!` };
}

export function setTuning(state, carId, key, value) {
  const car = CAR_BY_ID[carId];
  if (!car) return null;
  const b = ensureBuild(state, carId);
  const before = computeBuild(state, carId);
  if (!b.tuning) b.tuning = { ...before.tuning };
  b.tuning[key] = value;
  // Force clamp against effective bounds.
  const pt = resolvePowertrain(state, car, b);
  clampTuning(b, { boostMin: pt.boostMin, maxBoost: pt.maxBoost, baseRedline: pt.baseRedline, stockFinalDrive: car.finalDrive });
  saveState(state);
  return computeBuild(state, carId);
}

export function resetTuning(state, carId) {
  const car = CAR_BY_ID[carId];
  if (!car) return null;
  const b = ensureBuild(state, carId);
  b.tuning = null; b.tuningEngine = null;
  saveState(state, true);
  return computeBuild(state, carId);
}

export function buyShoe(state, shoeId) {
  const shoe = SHOE_BY_ID[shoeId];
  if (!shoe) return { ok: false, msg: 'Unknown shoe' };
  if (state.ownedShoes.includes(shoeId)) return { ok: false, msg: 'Already in your locker' };
  const short = need(state, shoe.price);
  if (short) return { ok: false, msg: short };
  state.cash -= shoe.price;
  state.ownedShoes.push(shoeId);
  saveState(state, true);
  return { ok: true, msg: `${shoe.name} added to your locker!` };
}

export function equipShoe(state, shoeId) {
  const shoe = SHOE_BY_ID[shoeId];
  if (!shoe || !state.ownedShoes.includes(shoeId)) return { ok: false, msg: 'Buy this pair first' };
  state.equippedShoe = shoeId;
  saveState(state, true);
  return { ok: true, msg: `${shoe.name} equipped` };
}

export function recordDynoRun(state, carId, run) {
  const b = ensureBuild(state, carId);
  b.previousRun = b.lastRun || null;
  b.lastRun = run;
  b.runs = (b.runs || 0) + 1;
  state.stats.dynoPulls = (state.stats.dynoPulls || 0) + 1;
  saveState(state, true);
}

export function toggleBaseline(state, carId) {
  const b = ensureBuild(state, carId);
  if (!b.lastRun) return { ok: false };
  if (b.baseline && b.baseline.id === b.lastRun.id) {
    b.baseline = null;
    saveState(state, true);
    return { ok: true, saved: false };
  }
  b.baseline = JSON.parse(JSON.stringify(b.lastRun));
  saveState(state, true);
  return { ok: true, saved: true };
}

export function recordRace(state, mapId, result) {
  const map = MAP_BY_ID[mapId];
  if (!map) return 0;
  const mode = result.mode || map.mode;
  const cash = Math.max(0, Math.round(result.cash || 0));
  state.cash += cash;
  state.stats.totalEarned = (state.stats.totalEarned || 0) + cash;
  state.stats.runs = (state.stats.runs || 0) + 1;
  if (result.won) state.stats.wins = (state.stats.wins || 0) + 1;
  state.stats.bestCombo = Math.max(state.stats.bestCombo || 0, result.bestCombo || 0);
  state.stats.drifts = (state.stats.drifts || 0) + (result.drifts || 0);
  const b = ensureBuild(state, state.selectedCar);
  if (mode === 'drag') {
    if (result.et && (!b.bestEt || result.et < b.bestEt)) b.bestEt = result.et;
  } else {
    if (result.score > (b.bestScore || 0)) b.bestScore = Math.round(result.score);
  }
  if (!state.completed[mapId]) state.completed[mapId] = {};
  const prev = state.completed[mapId][mode] || { completed: false, wins: 0, bestScore: 0, bestEt: null };
  const next = {
    completed: prev.completed || !!result.completed || !!result.won,
    wins: prev.wins + (result.won ? 1 : 0),
    bestScore: Math.max(prev.bestScore || 0, Math.round(result.score || 0)),
    bestEt: mode === 'drag' && result.et ? Math.min(prev.bestEt || 999, result.et) : (prev.bestEt ?? null),
    bestCash: Math.max(prev.bestCash || 0, cash)
  };
  state.completed[mapId][mode] = next;
  state.stats.categories = Object.values(state.completed).reduce((n, modes) => n + Object.values(modes).filter(c => c.completed).length, 0);
  saveState(state, true);
  return cash;
}

export function isModeCompleted(state, mapId) {
  const map = MAP_BY_ID[mapId];
  if (!map) return false;
  const rec = state.completed?.[mapId]?.[map.mode];
  return !!(rec && rec.completed);
}

export function resetProgress() {
  try { localStorage.removeItem(STORE_KEY); } catch { /* ignore */ }
  const s = defaultState();
  saveState(s, true);
  return s;
}

export { MODE_BY_ID, SHOES };
