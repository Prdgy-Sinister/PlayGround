// Ten modification categories per vehicle. Tiers are installed progressively
// (Stock -> ... -> Race/Pro) and every stat below feeds the build model.
export const MOD_CATEGORIES = [
  {
    id: 'induction', name: 'Turbo / Induction', icon: 'turbo', blurb: 'Forced induction hardware — more boost, more top-end, more heat.',
    tiers: [
      { name: 'Stock Induction', price: 0, desc: 'Factory intake and forced induction (if fitted).', stats: {} },
      { name: 'Cold Air Intake', price: 650, desc: 'Free-flowing intake tract and cone filter.', stats: { powerMul: 1.025, torqueMul: 1.02, soundVol: 1.05 } },
      { name: 'Street Turbo', price: 2400, desc: 'Responsive ball-bearing turbo kit with front-mount intercooler.', stats: { powerMul: 1.12, torqueMul: 1.10, boostAdd: 0.32, forced: true, forceType: 'turbo', soundVol: 1.08 } },
      { name: 'Big Single Turbo', price: 4800, desc: 'Huge single snail — laggy down low, savage mid-range and top-end.', stats: { powerMul: 1.24, torqueMul: 1.18, boostAdd: 0.58, forced: true, forceType: 'turbo', spoolShift: 450, topKickAdd: 0.06, soundVol: 1.12 } },
      { name: 'Twin-Turbo Kit', price: 7600, desc: 'Parallel twin turbos with divided manifolds — huge usable powerband.', stats: { powerMul: 1.36, torqueMul: 1.28, boostAdd: 0.78, forced: true, forceType: 'twinturbo', spoolShift: -150, soundVol: 1.16 } },
      { name: 'Supercharger Blower', price: 9200, desc: 'Roots-style blower on top of the motor. Instant torque and a screaming belt.', stats: { powerMul: 1.42, torqueMul: 1.38, boostAdd: 0.66, forced: true, forceType: 'supercharged', weightKg: 28, soundVol: 1.2 } }
    ]
  },
  {
    id: 'exhaust', name: 'Exhaust System', icon: 'flame', blurb: 'Changes exhaust flow, volume, backfire frequency and exhaust tip hardware.',
    tiers: [
      { name: 'Stock Exhaust', price: 0, desc: 'Factory headers and muffled system.', stats: {} },
      { name: 'Cat-Back', price: 850, desc: 'Mandrel-bent stainless cat-back with sport mufflers.', stats: { powerMul: 1.015, torqueMul: 1.02, soundVol: 1.12, popMul: 1.15 } },
      { name: 'Straight Pipe', price: 1700, desc: 'Loud, raw and unbothered by noise regulations.', stats: { powerMul: 1.035, torqueMul: 1.035, soundVol: 1.28, popMul: 1.5 } },
      { name: 'Titanium Race', price: 3400, desc: 'Thin-wall titanium with pie-cut tips. Gains power and drops weight.', stats: { powerMul: 1.055, torqueMul: 1.05, soundVol: 1.38, popMul: 1.9, weightKg: -9, soundPitchAdd: 0.05 } }
    ]
  },
  {
    id: 'ecu', name: 'ECU / Tune', icon: 'chip', blurb: 'Maps, fuelling and limiter calibration — raises redline, boost and response.',
    tiers: [
      { name: 'Stock ECU', price: 0, desc: 'Manufacturer calibration with conservative limits.', stats: {} },
      { name: 'Stage 1 Map', price: 900, desc: 'Safe shelf map for pump fuel.', stats: { powerMul: 1.04, torqueMul: 1.04, revAdd: 150 } },
      { name: 'Stage 2 Map', price: 2100, desc: 'Custom map with raised boost targets and limiter.', stats: { powerMul: 1.08, torqueMul: 1.08, revAdd: 300, boostAdd: 0.12, soundVol: 1.03 } },
      { name: 'Stand-Alone Race ECU', price: 4200, desc: 'Full motorsport ECU, launch control and flat-shift.', stats: { powerMul: 1.13, torqueMul: 1.13, revAdd: 550, boostAdd: 0.22, shiftMul: 0.92, soundVol: 1.05, popMul: 1.15 } }
    ]
  },
  {
    id: 'internals', name: 'Internals / Pistons & Cams', icon: 'engine', blurb: 'Forged rotating assembly and aggressive cams let the engine breathe and rev.',
    tiers: [
      { name: 'Stock Internals', price: 0, desc: 'Factory cast pistons and mild cams.', stats: {} },
      { name: 'Forged Street', price: 1600, desc: 'Forged pistons and rods for reliable added boost.', stats: { powerMul: 1.025, torqueMul: 1.025, revAdd: 150, boostAdd: 0.08, maxBoostAdd: 0.2 } },
      { name: 'High-Cam Race', price: 3500, desc: 'Big-lift cams and valve springs — power keeps climbing upstairs.', stats: { powerMul: 1.06, torqueMul: 1.055, revAdd: 380, powerMulTop: 1.08, maxBoostAdd: 0.3 } },
      { name: 'Billet Race', price: 6400, desc: 'Billet crank, forged slugs and titanium rods built for big RPM.', stats: { powerMul: 1.10, torqueMul: 1.09, revAdd: 680, boostAdd: 0.15, maxBoostAdd: 0.45, weightKg: -6 } }
    ]
  },
  {
    id: 'cooling', name: 'Cooling / Intercooler', icon: 'diamond', blurb: 'Beat heat soak on long pulls and races — less power fade, steadier temps.',
    tiers: [
      { name: 'Stock Cooling', price: 0, desc: 'Factory radiator and intercooler — heat-soaks on long runs.', stats: {} },
      { name: 'Aluminium Radiator', price: 900, desc: 'High-capacity alloy radiator with twin fans.', stats: { cooling: 0.3, weightKg: 4 } },
      { name: 'Front-Mount Intercooler', price: 2300, desc: 'Huge bar-and-plate FMIC with alloy piping — dense cold air.', stats: { cooling: 0.62, powerMul: 1.025, torqueMul: 1.03, weightKg: 14, boostAdd: 0.05 } },
      { name: 'Race Oil Cooler & Ducts', price: 4100, desc: 'Oil cooler, vented hood and ducting. Zero heat soak even on long runs.', stats: { cooling: 1.0, powerMul: 1.015, torqueMul: 1.015, weightKg: 7 } }
    ]
  },
  {
    id: 'suspension', name: 'Suspension / Coilovers', icon: 'spring', blurb: 'Adjusts body roll, ride height, grip and drift geometry.',
    tiers: [
      { name: 'Stock Suspension', price: 0, desc: 'Factory springs and dampers with body roll and soft balance.', stats: {} },
      { name: 'Lowering Springs', price: 800, desc: 'Lower centre of gravity, noticeably less roll.', stats: { gripMul: 1.025, rollMul: 0.88, rideDrop: 14, weightKg: -3 } },
      { name: 'Adjustable Coilovers', price: 2600, desc: 'Two-way adjustable coilovers with camber plates.', stats: { gripMul: 1.06, rollMul: 0.68, rideDrop: 28, launchMul: 1.04, stabilityMul: 1.06 } },
      { name: 'Drift Angle Kit', price: 4500, desc: 'Extended lower arms, rack spacers and steering angle.', stats: { gripMul: 1.02, rollMul: 0.78, rideDrop: 36, driftAngleMul: 1.35, driftMul: 1.10, stabilityMul: 1.02 } }
    ]
  },
  {
    id: 'tires', name: 'Tires / Compound', icon: 'tyre', blurb: 'Grip versus slip — pick compounds for launches, corners or endless smoke.',
    tiers: [
      { name: 'Street Tires', price: 0, desc: 'All-season road rubber with predictable breakaway.', stats: {} },
      { name: 'Sport Tires', price: 900, desc: 'Sticky performance tread with stiffer sidewalls.', stats: { gripMul: 1.04, launchMul: 1.02, weightKg: 0 } },
      { name: 'Semi-Slick Tires', price: 2000, desc: 'R-compound track tyres — huge dry grip, less smoke.', stats: { gripMul: 1.09, launchMul: 1.05, brakeMul: 1.03, smokeMul: 0.85 } },
      { name: 'Drift Spec Tires', price: 2400, desc: 'Low-grip rears that break away early and smoke relentlessly.', stats: { gripMul: 1.02, driftMul: 1.22, smokeMul: 1.4, launchMul: 0.98, driftAngleMul: 1.12 } },
      { name: 'Drag Slicks', price: 2900, desc: 'Wrinkle-wall bias slicks for enormous straight-line launches.', stats: { gripMul: 1.04, launchMul: 1.18, wetMul: 0.72, smokeMul: 1.1 } }
    ]
  },
  {
    id: 'brakes', name: 'Brakes / Handbrake', icon: 'disc', blurb: 'Stronger stopping power and a sharper hydraulic drift e-brake.',
    tiers: [
      { name: 'Stock Brakes', price: 0, desc: 'Single-piston sliders and cable handbrake.', stats: {} },
      { name: 'Slotted Rotors', price: 750, desc: 'Slotted discs with performance pads.', stats: { brakeMul: 1.08, weightKg: 0 } },
      { name: 'Big Brake Kit', price: 2300, desc: 'Six-piston calipers and two-piece floating discs.', stats: { brakeMul: 1.22, gripMul: 1.01, weightKg: 5 } },
      { name: 'Hydraulic Drift E-Brake', price: 2500, desc: 'Inline hydraulic handbrake — instant rear lock for drift entries.', stats: { brakeMul: 1.16, ebakeMul: 1.45, driftMul: 1.06, weightKg: 3 } }
    ]
  },
  {
    id: 'weight', name: 'Weight Reduction', icon: 'feather', blurb: 'Strip mass for better power-to-weight, sharper turn-in and quicker stops.',
    tiers: [
      { name: 'Full Interior', price: 0, desc: 'Factory seats, carpets and sound deadening.', stats: {} },
      { name: 'Stripped Interior', price: 1100, desc: 'Rear seats, carpets and trim removed; bucket seats fitted.', stats: { weightPct: -0.045 } },
      { name: 'Carbon Hood & Trunk', price: 2600, desc: 'Carbon panels, lightweight battery and polycarbonate rear glass.', stats: { weightPct: -0.06, weightKg: -22, rollMul: 0.95 } },
      { name: 'Full Tube Chassis', price: 5600, desc: 'FIA-style cage and seam-welded shell. Dramatically lighter and stiffer.', stats: { weightPct: -0.10, weightKg: -35, gripMul: 1.03, rollMul: 0.78, stabilityMul: 1.04 } }
    ]
  },
  {
    id: 'diff', name: 'Differential / Drivetrain', icon: 'gear', blurb: 'How power reaches the tarmac — launch bite, drift stability and lockup.',
    tiers: [
      { name: 'Open Differential', price: 0, desc: 'Factory open diff — one-wheel peels and lazy drift exits.', stats: {} },
      { name: '1.5-Way LSD', price: 1200, desc: 'Clutch-type limited slip improves drive out of corners.', stats: { launchMul: 1.04, driftMul: 1.07, stabilityMul: 1.03, weightKg: 4 } },
      { name: '2-Way Drift LSD', price: 2800, desc: 'Locks under power and engine braking — predictable, locked drifts.', stats: { launchMul: 1.07, driftMul: 1.16, stabilityMul: 1.06, weightKg: 6 } },
      { name: 'Welded Diff', price: 900, desc: 'Permanently locked spool. Savage launches, twitchy on turn-in.', stats: { launchMul: 1.11, driftMul: 1.10, stabilityMul: 0.88, smokeMul: 1.08 } }
    ]
  }
];

export const MOD_BY_ID = Object.fromEntries(MOD_CATEGORIES.map(c => [c.id, c]));
export const MAX_MOD_LEVEL = id => (MOD_BY_ID[id]?.tiers.length ?? 1) - 1;

// Aggregate every selected tier for a car's build into one modifier bundle.
export function aggregateMods(mods = {}) {
  const out = {
    powerMul: 1, powerMulTop: 1, torqueMul: 1, revAdd: 0, boostAdd: 0, maxBoostAdd: 0, spoolShift: 0, topKickAdd: 0,
    weightPct: 0, weightKg: 0, gripMul: 1, launchMul: 1, driftMul: 1, smokeMul: 1, popMul: 1, soundVol: 1,
    soundPitchAdd: 0, shiftMul: 1, cooling: 0, rollMul: 1, rideDrop: 0, brakeMul: 1, ebakeMul: 1,
    stabilityMul: 1, driftAngleMul: 1, wetMul: 1, forced: false, forceType: null, levels: {}
  };
  for (const cat of MOD_CATEGORIES) {
    const lvl = Math.max(0, Math.min(cat.tiers.length - 1, Number(mods[cat.id]) || 0));
    out.levels[cat.id] = lvl;
    const s = cat.tiers[lvl].stats || {};
    out.powerMul *= s.powerMul ?? 1;
    out.powerMulTop *= s.powerMulTop ?? 1;
    out.torqueMul *= s.torqueMul ?? 1;
    out.revAdd += s.revAdd ?? 0;
    out.boostAdd += s.boostAdd ?? 0;
    out.maxBoostAdd += s.maxBoostAdd ?? 0;
    out.spoolShift += s.spoolShift ?? 0;
    out.topKickAdd += s.topKickAdd ?? 0;
    out.weightPct += s.weightPct ?? 0;
    out.weightKg += s.weightKg ?? 0;
    out.gripMul *= s.gripMul ?? 1;
    out.launchMul *= s.launchMul ?? 1;
    out.driftMul *= s.driftMul ?? 1;
    out.smokeMul *= s.smokeMul ?? 1;
    out.popMul *= s.popMul ?? 1;
    out.soundVol *= s.soundVol ?? 1;
    out.soundPitchAdd += s.soundPitchAdd ?? 0;
    out.shiftMul *= s.shiftMul ?? 1;
    out.cooling = Math.min(1, out.cooling + (s.cooling ?? 0));
    out.rollMul *= s.rollMul ?? 1;
    out.rideDrop += s.rideDrop ?? 0;
    out.brakeMul *= s.brakeMul ?? 1;
    out.ebakeMul *= s.ebakeMul ?? 1;
    out.stabilityMul *= s.stabilityMul ?? 1;
    out.driftAngleMul *= s.driftAngleMul ?? 1;
    out.wetMul *= s.wetMul ?? 1;
    if (s.forced) { out.forced = true; out.forceType = s.forceType; }
  }
  return out;
}

// Human-readable stat chips for a tier, relative to the tier below it.
export function tierStatChips(stats = {}, aggregate = null) {
  const chips = [];
  const pct = v => `+${Math.round((v - 1) * 100)}%`;
  if (stats.powerMul) chips.push(`${pct(stats.powerMul)} HP`);
  if (stats.torqueMul) chips.push(`${pct(stats.torqueMul)} TQ`);
  if (stats.revAdd) chips.push(`+${stats.revAdd} RPM`);
  if (stats.boostAdd) chips.push(`+${stats.boostAdd.toFixed(2)} bar`);
  if (stats.maxBoostAdd) chips.push(`+${stats.maxBoostAdd.toFixed(2)} max boost`);
  if (stats.gripMul) chips.push(`${pct(stats.gripMul)} GRIP`);
  if (stats.launchMul) chips.push(`${pct(stats.launchMul)} LAUNCH`);
  if (stats.driftMul) chips.push(`${pct(stats.driftMul)} DRIFT`);
  if (stats.driftAngleMul) chips.push(`${pct(stats.driftAngleMul)} ANGLE`);
  if (stats.brakeMul) chips.push(`${pct(stats.brakeMul)} BRAKE`);
  if (stats.ebakeMul) chips.push(`${pct(stats.ebakeMul)} E-BRAKE`);
  if (stats.stabilityMul) chips.push(`${stats.stabilityMul >= 1 ? '+' : ''}${Math.round((stats.stabilityMul - 1) * 100)}% STABILITY`);
  if (stats.rollMul) chips.push(`${Math.round((1 - stats.rollMul) * 100)}% LESS ROLL`);
  if (stats.weightPct) chips.push(`${Math.round(stats.weightPct * 100)}% WEIGHT`);
  if (stats.weightKg) chips.push(`${stats.weightKg > 0 ? '+' : ''}${stats.weightKg} KG`);
  if (stats.cooling) chips.push(`+${Math.round(stats.cooling * 100)}% COOLING`);
  if (stats.smokeMul) chips.push(`${stats.smokeMul >= 1 ? '+' : ''}${Math.round((stats.smokeMul - 1) * 100)}% SMOKE`);
  if (stats.soundVol) chips.push(`+${Math.round((stats.soundVol - 1) * 100)}% LOUDER`);
  if (stats.popMul) chips.push(`+${Math.round((stats.popMul - 1) * 100)}% POPS`);
  if (stats.shiftMul) chips.push(`${stats.shiftMul < 1 ? '−' : '+'}${Math.abs(Math.round((stats.shiftMul - 1) * 100))}% SHIFT TIME`);
  if (stats.forced) chips.push(`${String(stats.forceType || 'forced').toUpperCase()}`);
  if (stats.wetMul) chips.push(`${Math.round((stats.wetMul - 1) * 100)}% WET GRIP`);
  if (!chips.length) chips.push('FACTORY SPEC');
  void aggregate;
  return chips;
}
