// Full Gas — Footwork Drift :: shared helpers, torque maths, maps, modes & shoes
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const fmtMoney = n => '$' + Math.round(n).toLocaleString('en-US');
export const fmtNum = (n, d = 0) => Number(n).toLocaleString('en-US', { maximumFractionDigits: d, minimumFractionDigits: d });
export const WHEEL_RADIUS = 0.31;
export const WHEEL_CIRC = 2 * Math.PI * WHEEL_RADIUS;

// Torque curve personality. Peak torque is supplied by engine/car definitions.
export function shapeTorque(curve, rpm) {
  const idle = curve.idle ?? 850;
  const pk = curve.torquePeakRpm ?? 5000;
  const red = curve.redlineRef ?? 8000;
  const low = curve.lowEnd ?? 0.58;
  const top = curve.topEnd ?? 0.78;
  const r = Math.max(idle * 0.75, rpm);
  let v;
  if (r <= pk) {
    const t = clamp((r - idle) / Math.max(1, pk - idle), 0, 1);
    v = low + (1 - low) * Math.pow(Math.sin(t * Math.PI / 2), curve.rise ?? 1.15);
    if (curve.spoolRpm) {
      const width = curve.spoolWidth ?? 1300;
      const sp = clamp((r - (curve.spoolRpm - width * 0.5)) / width, 0, 1);
      const sm = sp * sp * (3 - 2 * sp);
      v *= (curve.lagFloor ?? 0.4) + (1 - (curve.lagFloor ?? 0.4)) * sm;
    }
  } else {
    const t = clamp((r - pk) / Math.max(1, red - pk), 0, 1);
    v = 1 - (1 - top) * Math.pow(t, curve.fallPow ?? 1.35);
    if (curve.topKick) {
      const k = t < 0.62 ? Math.sin((t / 0.62) * Math.PI / 2) : Math.max(0, 1 - (t - 0.62) / 0.38);
      v += curve.topKick * k;
    }
  }
  if (r > red) v *= Math.max(0.25, 1 - (r - red) / 1400);
  return Math.max(0.04, v);
}

export function resolveEngine(def) {
  let bestHp = 0, hpRpm = def.redline * 0.9, bestT = 0, tRpm = def.torquePeakRpm || def.curve.torquePeakRpm;
  const lo = Math.max(500, def.curve.idle ?? 850);
  for (let r = lo; r <= def.redline; r += 25) {
    const t = def.torque * shapeTorque(def.curve, r);
    const hp = t * r / 7127;
    if (hp > bestHp) { bestHp = hp; hpRpm = r; }
    if (t > bestT) { bestT = t; tRpm = r; }
  }
  return { ...def, peakTorque: bestT, peakTorqueRpm: tRpm, peakHp: bestHp, peakHpRpm: hpRpm };
}

export function torqueAt(engineDef, rpm) {
  return engineDef.torque * shapeTorque(engineDef.curve, rpm);
}

// ---------------------------------------------------------------------------
// Race modes — every mode has its own objective, rival behaviour and payout.
// ---------------------------------------------------------------------------
export const MODES = [
  {
    id: 'drift', name: 'Drift Touge', tag: 'DRIFT TOUGE', payout: 1.0, time: 78,
    objective: 'Score 28,000 drift points down the pass. Link corners for a rising multiplier — hitting a guardrail breaks the chain.',
    rival: 'Rival drift ghost paces the descent and posts a score to beat.',
    blurb: 'Manual clutch-kicks, e-brake feints and long smoky links. Angle × speed × combo = score; the run ends at the finish line or when the timer expires.',
    target: 28000, icon: 'flame', color: '#ff9f43'
  },
  {
    id: 'drag', name: 'Drag 1/4 Mi', tag: 'DRAG 1/4 MI', payout: 1.1, time: 45,
    objective: 'Beat your rival over 402 m. Hold clutch + gas to build launch RPM, release on green and bang through every H-pattern gear.',
    rival: 'Rival launches off the tree and runs a fixed ET — reaction time and clean shifts decide it.',
    blurb: 'A 402-metre strip, a Sportsman tree and a rival in the other lane. Bog it, spin it or miss a gear and you will be watching tail-lights.',
    target: 0, icon: 'speed', color: '#ffd23f'
  },
  {
    id: 'police', name: 'Police Chase', tag: 'POLICE CHASE', payout: 1.25, time: 85,
    objective: 'Escape the pursuit and cover the full distance. Rubbing walls, stopping or slowing fills the heat bar — at 100% you are boxed in.',
    rival: 'Two pursuit cars close in when you slow or crash and back off when you stretch the gap.',
    blurb: 'Sirens in the mirror, wet neon under the tyres. Keep momentum, dodge traffic and reach the bridge before the heat maxes out.',
    target: 0, icon: 'speed', color: '#ff4058'
  },
  {
    id: 'rust', name: 'Old Rust vs New Money', tag: 'RUST vs NEW MONEY', payout: 1.15, time: 82,
    objective: 'Beat the showroom-fresh supercar to the finish line. Your car’s budget build earns a bigger underdog bonus the cheaper it is.',
    rival: 'The rival supercar uses adaptive pace — it eases off when far ahead and pushes hard when behind.',
    blurb: 'A tuned bargain against a six-figure garage queen. Clean driving beats cubic dollars; every dollar you did not spend is extra purse.',
    target: 0, icon: 'gear', color: '#5ef2a0'
  },
  {
    id: 'combo', name: 'Combo Survival', tag: 'COMBO SURVIVAL', payout: 1.2, time: 90,
    objective: 'Reach the finish with a 22,000+ combo score. The multiplier climbs while you drift and decays fast when you drive straight or touch a wall.',
    rival: 'A rival combo crew posts a live score; beat their total for the win bonus.',
    blurb: 'Endless storm-lashed dock corners. Chain angle, speed and proximity to the walls into one monstrous combo.',
    target: 22000, icon: 'flame', color: '#37d5ff'
  },
  {
    id: 'tow', name: 'Tow Truck Challenge', tag: 'TOW TRUCK CHALLENGE', payout: 1.3, time: 100,
    objective: 'Haul the heavy trailer to the yard with 55%+ load condition. Jerky steering, harsh braking and over-revving shake the load and overheat the engine.',
    rival: 'No rival — the clock, the load sway and engine temperature are your opponents.',
    blurb: 'A twin-axle trailer, a tired cooling system and a yard at the end of the industrial estate. Smooth is fast and smooth pays.',
    target: 0, icon: 'gear', color: '#ffb038'
  }
];
export const MODE_BY_ID = Object.fromEntries(MODES.map(m => [m.id, m]));
export const getMode = id => MODE_BY_ID[id] || MODES[0];

// ---------------------------------------------------------------------------
// Eight themed maps. Every map has its own palette, weather, surface feel,
// payout multiplier, props and linked race mode.
// ---------------------------------------------------------------------------
export const MAPS = [
  {
    id: 'harbor', name: 'Neon Harbor', sub: 'Sprint • 2.2 km', mode: 'police', theme: 'harbor', distance: 2200,
    weather: 'rain', surface: 'Wet Asphalt', trackWet: 0.95, gripMul: 0.82, brakeMul: 0.8, crosswind: 0.35,
    lanes: 4, laneWidth: 3.5, halfWidth: 7.6, payout: 1.0, difficulty: 'Cruiser',
    blurb: 'Rain-slick dockside boulevard. Lower lateral grip, longer braking and neon smeared across the tarmac.',
    sky: ['#070b1d', '#121b3d', '#2a2450'], accent: '#37d5ff', accent2: '#ff3d81', lamp: '#ffd89a', road: '#1b2034',
    props: ['containers', 'cranes', 'ships', 'lampPosts', 'warehouseSigns'], physics: { rainGrip: 0.82, windPush: 0.35, heavyBrake: 0.8 }
  },
  {
    id: 'touge', name: 'Midnight Touge', sub: 'Downhill • 2.4 km', mode: 'drift', theme: 'touge', distance: 2400,
    weather: 'clear', surface: 'Dry Tarmac', trackWet: 0.05, gripMul: 1.0, brakeMul: 1.0, crosswind: 0.22,
    lanes: 3, laneWidth: 3.6, halfWidth: 6.0, payout: 1.15, difficulty: 'Drifter',
    blurb: 'Mountain switchbacks under a huge moon. Dry grip, narrow lanes and a light crosswind through the pines.',
    sky: ['#050817', '#0d1734', '#1f2d57'], accent: '#ffce6b', accent2: '#7fa7ff', lamp: '#ffe2a8', road: '#1d2130',
    props: ['pines', 'guardrails', 'moon', 'torii', 'mountainLights'], physics: { rainGrip: 1.0, windPush: 0.22, tightCorners: true }
  },
  {
    id: 'docklands', name: 'Docklands Storm', sub: 'Endless • 2.6 km', mode: 'combo', theme: 'docklands', distance: 2600,
    weather: 'storm', surface: 'Wet + Crosswind', trackWet: 1.25, gripMul: 0.75, brakeMul: 0.72, crosswind: 0.95,
    lanes: 4, laneWidth: 3.5, halfWidth: 7.6, payout: 1.35, difficulty: 'Storm Chaser',
    blurb: 'A proper squall. Heavy rain, standing water and a strong crosswind that pushes at high speed.',
    sky: ['#060a10', '#102128', '#1d3440'], accent: '#25f0c0', accent2: '#ffb038', lamp: '#c9f2ff', road: '#19222c',
    props: ['cranes', 'silos', 'rain', 'lightning', 'shippingContainers'], physics: { rainGrip: 0.75, windPush: 0.95, aquaplane: true }
  },
  {
    id: 'drag_dry', name: 'Quarter Mile — Dry', sub: 'Drag • 1/4 mi', mode: 'drag', theme: 'drag', distance: 402.34,
    weather: 'clear', surface: 'Prepped Dry Strip', trackWet: 0.0, gripMul: 1.04, brakeMul: 1.05, crosswind: 0.05,
    lanes: 2, laneWidth: 3.8, halfWidth: 4.6, payout: 1.0, difficulty: 'Bracket Racer',
    blurb: '402 metres of sticky blacktop. Build revs in the launch window, dump the clutch at green and chase the perfect ET.',
    sky: ['#040917', '#101c3e', '#2a2f62'], accent: '#ffd23f', accent2: '#37d5ff', lamp: '#fff3cf', road: '#202430',
    props: ['christmasTree', 'grandstands', 'bleachers', 'scoreboard', 'tower'], physics: { launchGrip: 1.12, straight: true }
  },
  {
    id: 'drag_wet', name: 'Quarter Mile — Wet', sub: 'Drag • 1/4 mi', mode: 'drag', theme: 'dragWet', distance: 402.34,
    weather: 'rain', surface: 'Wet Asphalt', trackWet: 1.0, gripMul: 0.8, brakeMul: 0.76, crosswind: 0.2,
    lanes: 2, laneWidth: 3.8, halfWidth: 4.6, payout: 1.35, difficulty: 'Rain Dance',
    blurb: 'A wet strip separates the launch heroes from the smoke merchants. AWD monsters and careful clutch work feast here.',
    sky: ['#050a16', '#11203a', '#273554'], accent: '#37d5ff', accent2: '#ff3d81', lamp: '#ffe3b0', road: '#1b2333',
    props: ['christmasTree', 'grandstands', 'puddles', 'scoreboard', 'tower'], physics: { launchGrip: 0.78, straight: true, rain: true }
  },
  {
    id: 'canyon', name: 'Rust Belt Canyon', sub: 'Head-to-Head • 2.0 km', mode: 'rust', theme: 'canyon', distance: 2000,
    weather: 'clear', surface: 'Dusty Backroad', trackWet: 0.0, gripMul: 0.94, brakeMul: 0.92, crosswind: 0.5,
    lanes: 2, laneWidth: 4.0, halfWidth: 5.6, payout: 1.25, difficulty: 'Underdog',
    blurb: 'Sun-baked canyon switchbacks with dust devils and a lot of history. The old guard versus new money, settled at the summit.',
    sky: ['#3a1c1e', '#8a3b2a', '#e6995c'], accent: '#ffb04a', accent2: '#ffe0a8', lamp: '#ffd9a0', road: '#4a3b37',
    props: ['mesas', 'cacti', 'roadSigns', 'powerLines', 'dust'], physics: { dustPlumes: true, looseSurface: true }
  },
  {
    id: 'alpine', name: 'Alpine Ice Pass', sub: 'Downhill • 2.1 km', mode: 'drift', theme: 'alpine', distance: 2100,
    weather: 'snow', surface: 'Packed Snow', trackWet: 0.8, gripMul: 0.7, brakeMul: 0.74, crosswind: 0.55,
    lanes: 2, laneWidth: 3.8, halfWidth: 5.8, payout: 1.4, difficulty: 'Ice Dancer',
    blurb: 'Snow-covered hairpins above the tree line. Low grip, long slides and snowfall glowing in the floodlights.',
    sky: ['#0a1024', '#1b2b55', '#6e86c4'], accent: '#9fd8ff', accent2: '#ff6b8a', lamp: '#fff0cc', road: '#404a60',
    props: ['snowPines', 'chalets', 'snowfall', 'skiLift', 'moon'], physics: { lowGrip: 0.7, snowSpray: true, coldAir: true }
  },
  {
    id: 'towyard', name: 'Industrial Tow Yard', sub: 'Haul • 1.8 km', mode: 'tow', theme: 'towyard', distance: 1800,
    weather: 'clear', surface: 'Rough Concrete', trackWet: 0.1, gripMul: 0.9, brakeMul: 0.9, crosswind: 0.25,
    lanes: 2, laneWidth: 4.1, halfWidth: 5.8, payout: 1.5, difficulty: 'Heavy Hauler',
    blurb: 'Loading docks, speed humps and tight service roads. A heavy trailer behind you turns every input into a pendulum.',
    sky: ['#0d1420', '#263042', '#7a6048'], accent: '#ffb038', accent2: '#ff6b35', lamp: '#ffe0a0', road: '#2d3138',
    props: ['cranes', 'trailers', 'barrels', 'fences', 'floodlights'], physics: { heavyLoad: true, speedHumps: true, heatBuild: 1.35 }
  }
];
export const MAP_BY_ID = Object.fromEntries(MAPS.map(m => [m.id, m]));
export const getMap = id => MAP_BY_ID[id] || MAPS[0];
export const WEATHER_LABEL = { rain: 'Rain', storm: 'Storm', clear: 'Clear', snow: 'Snow' };

// ---------------------------------------------------------------------------
// Shoe shop — seven kicks, distinct perks and procedural foot illustrations.
// ---------------------------------------------------------------------------
export const SHOES = [
  {
    id: 'street', name: 'Street Sneakers', price: 0, tag: 'ALL-ROUNDER',
    perk: 'Balanced clutch feel · no penalty, no fuss',
    desc: 'Flat-soled canvas sneakers. Predictable pedal feel and the default choice for any gearbox.',
    mods: { shiftMul: 1.0, launchMul: 1.0, comboMul: 1.0, brakeMul: 1.0, towMul: 1.0, ebakeMul: 1.0, clutchForgive: 0 },
    colors: { upper: '#e8edf5', accent: '#ff3d81', sole: '#f5f5f0', stripe: '#151a28' }
  },
  {
    id: 'racing', name: 'Racing Boots', price: 1400, tag: 'SLICK SHIFTER',
    perk: '+6% shift speed · cleaner heel-toe downshifts',
    desc: 'Thin-soled nomex racing boots with a reinforced heel. Shifts feel telepathic.',
    mods: { shiftMul: 1.06, launchMul: 1.02, comboMul: 1.0, brakeMul: 1.0, towMul: 1.0, ebakeMul: 1.0, clutchForgive: 0.04 },
    colors: { upper: '#151923', accent: '#ffd23f', sole: '#d9dce4', stripe: '#ffd23f' }
  },
  {
    id: 'drifter', name: 'Drift High-Tops', price: 1800, tag: 'SIDEWAYS',
    perk: '+8% drift score & e-brake lock bite',
    desc: 'High-top skate silhouettes with ankle support and sticky gum soles. Made for long smoky links.',
    mods: { shiftMul: 1.0, launchMul: 1.0, comboMul: 1.08, brakeMul: 1.02, towMul: 1.0, ebakeMul: 1.08, clutchForgive: 0.02 },
    colors: { upper: '#7a2cff', accent: '#37d5ff', sole: '#f4efe0', stripe: '#ffffff' }
  },
  {
    id: 'work', name: 'Steel-Toe Work Boots', price: 1100, tag: 'HEAVY DUTY',
    perk: '+8% brake bite · +10% tow load stability · heavier clutch',
    desc: 'Oil-resistant lug soles and a steel toe. Superb for heavy trailers, a touch lazy on quick shifts.',
    mods: { shiftMul: 0.98, launchMul: 1.02, comboMul: 1.0, brakeMul: 1.08, towMul: 1.10, ebakeMul: 1.0, clutchForgive: 0.01 },
    colors: { upper: '#7b5427', accent: '#ffb038', sole: '#1d1e22', stripe: '#e2c27a' }
  },
  {
    id: 'socks', name: 'Barefoot Socks', price: 500, tag: 'PURIST',
    perk: '+8% clutch modulation window · +4% launch bite',
    desc: 'Grippy karting socks. Maximum pedal feedback and a forgiving clutch bite point.',
    mods: { shiftMul: 1.0, launchMul: 1.04, comboMul: 1.0, brakeMul: 1.0, towMul: 1.0, ebakeMul: 1.0, clutchForgive: 0.1 },
    colors: { upper: '#f4f6fb', accent: '#37d5ff', sole: '#c9d2e6', stripe: '#ff3d81' }
  },
  {
    id: 'led', name: 'LED Light-Up Kicks', price: 2600, tag: 'SHOWBOAT',
    perk: '+7% drift combo multiplier · glowing soles',
    desc: 'Thick-soled high-tops with reactive LED strips that pulse with RPM and combo.',
    mods: { shiftMul: 1.0, launchMul: 1.0, comboMul: 1.07, brakeMul: 1.0, towMul: 1.0, ebakeMul: 1.02, clutchForgive: 0.02 },
    colors: { upper: '#eef2ff', accent: '#39ff9a', sole: '#1a1f33', stripe: '#ff3d81' }
  },
  {
    id: 'carbon', name: 'Carbon Racing Shoes', price: 4200, tag: 'PRO SPEC',
    perk: '+10% shift speed · +5% launch grip · +3% combo',
    desc: 'Autoclave-cured carbon weave upper with a feather-light sole. The last pair you will ever buy.',
    mods: { shiftMul: 1.10, launchMul: 1.05, comboMul: 1.03, brakeMul: 1.03, towMul: 1.02, ebakeMul: 1.03, clutchForgive: 0.05 },
    colors: { upper: '#1a1d26', accent: '#ffd23f', sole: '#4a5164', stripe: '#37d5ff' }
  }
];
export const SHOE_BY_ID = Object.fromEntries(SHOES.map(s => [s.id, s]));
export const getShoe = id => SHOE_BY_ID[id] || SHOES[0];
