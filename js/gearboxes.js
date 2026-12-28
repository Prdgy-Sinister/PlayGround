// Swappable transmissions. Ratios, weight, shift speed, torque tolerance, whine
// and H-pattern gate all update the car, dyno and race physics.
export const GEARBOXES = [
  {
    id: 'g4_classic', name: '4-Speed Classic Muscle', short: '4-Sp Classic', speeds: 4, gate: '4H',
    ratios: [2.66, 1.78, 1.30, 1.00], finalDrive: 3.55, weightDelta: 26, shiftTime: 0.42, torqueCap: 9999,
    whine: 0, comboMul: 1.0, launchMul: 1.02, clutchForgive: 0.06, price: 2600, badge: '4-SPEED',
    blurb: 'Long-legged, overbuilt and heavy. Massive torque tolerance and lazy relaxed shifts.',
    soundNote: 'Long gears, deep lugging pull'
  },
  {
    id: 'g5_touge', name: '5-Speed Close-Ratio Touge', short: '5-Sp Touge', speeds: 5, gate: '5H',
    ratios: [3.59, 2.36, 1.68, 1.31, 1.00], finalDrive: 4.30, weightDelta: -12, shiftTime: 0.17, torqueCap: 650,
    whine: 0.12, comboMul: 1.08, launchMul: 1.0, clutchForgive: 0.0, price: 4200, badge: '5-SPEED',
    blurb: 'Short, snappy ratios for rapid acceleration and tight mountain switchbacks. Lower top speed.',
    soundNote: 'Short snappy ratios · higher cruise RPM'
  },
  {
    id: 'g5_street', name: '5-Speed Stock Street', short: '5-Sp Street', speeds: 5, gate: '5H',
    ratios: [3.30, 2.00, 1.40, 1.05, 0.82], finalDrive: 4.10, weightDelta: 0, shiftTime: 0.25, torqueCap: 520,
    whine: 0, comboMul: 1.0, launchMul: 1.0, clutchForgive: 0.04, price: 0, badge: '5-SPEED',
    blurb: 'The balanced all-rounder. Smooth synchromesh shifting and comfortable highway gearing.',
    soundNote: 'Smooth synchromesh shift action'
  },
  {
    id: 'g6_track', name: '6-Speed Track Manual', short: '6-Sp Track', speeds: 6, gate: '6H',
    ratios: [3.40, 2.28, 1.65, 1.28, 1.04, 0.87], finalDrive: 4.10, weightDelta: 14, shiftTime: 0.16, torqueCap: 620,
    whine: 0.08, comboMul: 1.04, launchMul: 1.0, clutchForgive: 0.0, price: 6200, badge: '6-SPEED',
    blurb: 'Tight ratios with a tall extra highway gear for maximum top speed on the long straights.',
    soundNote: 'Close-ratio six-speed · tall top gear'
  },
  {
    id: 'g6_dogbox', name: '6-Speed Dog-Box Racing', short: '6-Sp Dog-Box', speeds: 6, gate: '6H',
    ratios: [3.15, 2.05, 1.52, 1.18, 0.98, 0.80], finalDrive: 4.20, weightDelta: -20, shiftTime: 0.055, torqueCap: 900,
    whine: 1.0, comboMul: 1.12, launchMul: 1.04, clutchForgive: -0.08, price: 8500, badge: 'DOG-BOX',
    blurb: 'Instant, brutal, clutchless upshifts and aggressive straight-cut gear whine. Unforgiving on sloppy shifts.',
    soundNote: 'Loud straight-cut gear whine'
  },
  {
    id: 'g6_seq', name: '6-Speed Sequential Drift Box', short: '6-Sp Sequential', speeds: 6, gate: 'SEQ',
    ratios: [3.25, 2.12, 1.56, 1.22, 1.00, 0.84], finalDrive: 4.25, weightDelta: -8, shiftTime: 0.075, torqueCap: 780,
    whine: 0.55, comboMul: 1.35, launchMul: 1.02, clutchForgive: 0.1, price: 7400, badge: 'SEQUENTIAL',
    blurb: 'Ultra-fast sequential up/down shifts and a huge drift-combo multiplier. Built to stay sideways.',
    soundNote: 'Sequential whine · huge combo bonus'
  },
  {
    id: 'g4_drag', name: '4-Speed Heavy Drag Trans', short: '4-Sp Drag', speeds: 4, gate: '4H',
    ratios: [2.90, 1.80, 1.30, 1.00], finalDrive: 4.56, weightDelta: 45, shiftTime: 0.12, torqueCap: 1500,
    whine: 0.18, comboMul: 0.9, launchMul: 1.18, clutchForgive: 0.02, price: 5800, badge: 'DRAG 4',
    blurb: 'Built for massive launches and quarter-mile traction. Heavy case, brutal torque capacity, short final drive.',
    soundNote: 'Heavy whine under launch · drag ratios'
  },
  {
    id: 'g5_rally', name: '5-Speed Rally Short-Ratio', short: '5-Sp Rally', speeds: 5, gate: '5H',
    ratios: [3.85, 2.50, 1.78, 1.36, 1.05], finalDrive: 4.44, weightDelta: 5, shiftTime: 0.14, torqueCap: 700,
    whine: 0.2, comboMul: 1.04, launchMul: 1.12, clutchForgive: 0.08, price: 5200, badge: 'RALLY',
    blurb: 'Instant off-the-line burst and stacked ratios that shine on wet, snowy and tight technical maps.',
    soundNote: 'Snappy rally ratios · wet-weather traction'
  }
];

export const GEARBOX_BY_ID = Object.fromEntries(GEARBOXES.map(g => [g.id, g]));
export const getGearbox = id => GEARBOX_BY_ID[id] || GEARBOX_BY_ID.g5_street;

// Largest ratio step between gears (as a fraction) — drives RPM drop on shifts.
export function maxRpmDrop(gb) {
  let drop = 0;
  for (let i = 0; i < gb.ratios.length - 1; i++) drop = Math.max(drop, 1 - gb.ratios[i + 1] / gb.ratios[i]);
  return Math.round(drop * 100);
}

// Normalised lever/gate geometry shared by the garage diagram and the in-race
// shifter. Coordinates run 0..1 with 0 at the top-left, neutral at mid-height.
export function gateLayout(gate) {
  const neutral = { x: 0.5, y: 0.54 };
  if (gate === 'SEQ') {
    const n = 6, gears = [];
    for (let i = 0; i < n; i++) gears.push({ gear: i + 1, x: 0.5, y: 0.9 - (i / (n - 1)) * 0.8 });
    return { kind: 'SEQ', neutral: { x: 0.5, y: 0.5 }, columns: [0.5], gears };
  }
  const speeds = gate === '4H' ? 4 : gate === '6H' ? 6 : 5;
  const cols = speeds === 4 ? [0.26, 0.74] : [0.2, 0.5, 0.8];
  const pos = [[0, 'top'], [0, 'bot'], [1, 'top'], [1, 'bot'], [2, 'top'], [2, 'bot']];
  const gears = [];
  for (let i = 0; i < speeds; i++) {
    const [c, row] = pos[i];
    gears.push({ gear: i + 1, x: cols[c], y: row === 'top' ? 0.18 : 0.86 });
  }
  return { kind: 'H', neutral, columns: cols, gears };
}
