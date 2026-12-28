// Garage roster — 15 cars, each with its own silhouette, tail lamps, exhaust
// note, plate, chassis personality and factory gearbox.
const C = (p, d, l, accent, stripe, rim, caliper) => ({ paint: p, deep: d, light: l, accent, stripe, rim, caliper });

export const CARS = [
  {
    id: 'touge86', name: 'Touge Hatch 86', short: 'Hatch 86', klass: 'JDM • Featherweight Drift Hatch', country: 'JDM',
    price: 0, plate: 'TOUGE 86', badge: '86', style: 'hatch86', stockGearbox: 'g5_touge',
    blurb: 'Light, balanced and begging to be kicked sideways through the harbour esses. The ideal blank canvas.',
    weight: 1120, frontBias: 0.53, torque: 198, redline: 7800,
    gearRatios: [3.35, 2.05, 1.45, 1.10, 0.86], finalDrive: 4.1, drivetrain: 'RWD', grip: 1.06, driftBias: 1.06,
    stockEngineId: 'i4_16_na',
    curve: { torquePeakRpm: 5500, lowEnd: 0.63, topEnd: 0.9, fallPow: 1.2, rise: 1.15, topKick: 0.035 },
    colors: C('#e9e4d6', '#8d8a80', '#ffffff', '#e63946', '#141a24', '#d6dbe6', '#e63946'),
    tags: ['RWD', '5-SPEED', '1,120 KG']
  },
  {
    id: 'boxy90', name: 'Boxy 90s FWD Hatch', short: 'Boxy 90', klass: 'JDM • Snappy 90s Economy Hooligan', country: 'JDM',
    price: 7800, plate: 'BOXY 90', badge: '90', style: 'boxy', stockGearbox: 'g4_classic',
    blurb: 'Featherweight, four cogs and a cheeky lift-off oversteer habit. Park it in a hedge, giggle, repeat.',
    weight: 960, frontBias: 0.62, torque: 158, redline: 6800,
    gearRatios: [3.5, 1.92, 1.26, 0.9], finalDrive: 4.25, drivetrain: 'FWD', grip: 0.97, driftBias: 0.9,
    stockEngineId: 'i4_16_na',
    curve: { torquePeakRpm: 3300, lowEnd: 0.84, topEnd: 0.66, fallPow: 1.5, rise: 1.0 },
    colors: C('#7fd6c0', '#2b7d7c', '#d6fff5', '#ffcc33', '#18222d', '#c9ced8', '#ffcc33'),
    tags: ['FWD', '4-SPEED', '960 KG']
  },
  {
    id: 'pocketT', name: 'Pocket Turbo Hatch', short: 'Pocket T', klass: 'JDM • High-Boost Giant Killer', country: 'JDM',
    price: 10500, plate: 'POCKET T', badge: 'TURBO', style: 'pocket', stockGearbox: 'g5_street',
    blurb: 'A shopping trolley with a hairdryer the size of your head. Huge boost, savage torque steer, zero chill.',
    weight: 1010, frontBias: 0.64, torque: 238, redline: 7200,
    gearRatios: [3.2, 2.0, 1.4, 1.08, 0.86], finalDrive: 4.3, drivetrain: 'FWD', grip: 1.01, driftBias: 0.86,
    stockEngineId: 'i4_20_turbo',
    curve: { torquePeakRpm: 4300, lowEnd: 0.5, topEnd: 0.76, spoolRpm: 3600, spoolWidth: 1100, lagFloor: 0.3, rise: 1.1 },
    colors: C('#f6d33d', '#b28312', '#fff6b0', '#ff5b35', '#161a1e', '#e8ecf4', '#ff5b35'),
    tags: ['FWD', '5-SPEED', 'HIGH BOOST']
  },
  {
    id: 'apexRotary', name: 'Apex Rotary', short: 'Apex Rotary', klass: 'JDM • Twin-Rotor 9K Screamer', country: 'JDM',
    price: 14200, plate: 'APEX 13B', badge: '13B', style: 'rotary', stockGearbox: 'g6_track',
    blurb: 'A tiny twin-rotor that weighs nothing and revs to nine grand. Nothing down low, everything up top.',
    weight: 1080, frontBias: 0.51, torque: 222, redline: 9000,
    gearRatios: [3.3, 2.15, 1.55, 1.2, 0.98, 0.82], finalDrive: 4.3, drivetrain: 'RWD', grip: 1.08, driftBias: 1.17,
    stockEngineId: 'rotary_13b',
    curve: { torquePeakRpm: 6900, lowEnd: 0.34, topEnd: 0.93, rise: 1.5, topKick: 0.09, fallPow: 1.12 },
    colors: C('#e3353f', '#7a1622', '#ff9b9f', '#f4f4f4', '#16171c', '#2b2e38', '#ffca3a'),
    tags: ['RWD', '6-SPEED', '9,000 RPM']
  },
  {
    id: 'twinRotor', name: 'Twin-Rotor Coupe', short: 'Twin-Rotor', klass: 'JDM • Carbon-Winged Screamer', country: 'JDM',
    price: 16800, plate: 'TWIN RTR', badge: 'ROTARY', style: 'rotaryB', stockGearbox: 'g6_track',
    blurb: 'The Apex’s wider, angrier sibling. More wing, more carbon, more 9,200 RPM noise bouncing off the warehouses.',
    weight: 1160, frontBias: 0.5, torque: 242, redline: 9200,
    gearRatios: [3.2, 2.1, 1.55, 1.22, 1.0, 0.84], finalDrive: 4.2, drivetrain: 'RWD', grip: 1.11, driftBias: 1.13,
    stockEngineId: 'rotary_13b',
    curve: { torquePeakRpm: 7000, lowEnd: 0.32, topEnd: 0.94, rise: 1.55, topKick: 0.1, fallPow: 1.1 },
    colors: C('#f4b41a', '#9c6300', '#ffe890', '#111318', '#101216', '#1a1c22', '#ff3b3b'),
    tags: ['RWD', '6-SPEED', '9,200 RPM']
  },
  {
    id: 'streetCoupe', name: 'Street Coupe Turbo', short: 'Street Turbo', klass: 'JDM • Laggy Boost Addict', country: 'JDM',
    price: 15800, plate: 'BOOSTD', badge: 'TURBO', style: 'coupe', stockGearbox: 'g5_street',
    blurb: 'Big single turbo, long spool and a mid-range kick like a mule. Keep the revs up and it eats motorways.',
    weight: 1390, frontBias: 0.54, torque: 372, redline: 7400,
    gearRatios: [3.3, 2.05, 1.45, 1.1, 0.87], finalDrive: 3.9, drivetrain: 'RWD', grip: 1.06, driftBias: 1.11,
    stockEngineId: 'i4_20_turbo',
    curve: { torquePeakRpm: 4800, lowEnd: 0.5, topEnd: 0.82, spoolRpm: 3950, spoolWidth: 1350, lagFloor: 0.29, rise: 1.0, fallPow: 1.25, topKick: 0.035 },
    colors: C('#5648c9', '#241b69', '#a9a0ff', '#33e6ff', '#121522', '#e4e8f3', '#33e6ff'),
    tags: ['RWD', '5-SPEED', 'BIG SINGLE']
  },
  {
    id: 'bigTurbo', name: 'Big-Turbo Street Coupe', short: 'Big Turbo', klass: 'JDM • Widebody Mid-Range Monster', country: 'JDM',
    price: 19500, plate: 'BIGTRBO', badge: '1000+', style: 'coupeWide', stockGearbox: 'g5_street',
    blurb: 'Heavy, wide and armed with a monster mid-range. Once that big turbo lights, the horizon arrives quickly.',
    weight: 1510, frontBias: 0.55, torque: 478, redline: 7800,
    gearRatios: [3.25, 2.0, 1.42, 1.08, 0.85], finalDrive: 3.8, drivetrain: 'RWD', grip: 1.1, driftBias: 1.08,
    stockEngineId: 'i6_30_tt',
    stockMeta: { name: '3.0L Big-Turbo Inline-6', short: '3.0L Turbo I6', badge: 'TURBO', induction: 'turbo', baseBoost: 1.15, maxBoost: 2.0, boostMin: 0.3, soundPitch: 0.98, sound: 'i6t', exhaust: 'quad', exhaustName: 'Quad 3.5" tips' },
    curve: { torquePeakRpm: 4500, lowEnd: 0.48, topEnd: 0.87, spoolRpm: 3700, spoolWidth: 1500, lagFloor: 0.27, rise: 1.0, topKick: 0.04 },
    colors: C('#1c1f26', '#07080b', '#5b6270', '#ffc43d', '#0b0c10', '#d6a63a', '#ff4747'),
    tags: ['RWD', '5-SPEED', 'WIDEBODY']
  },
  {
    id: 'rallyAwd', name: 'Rally AWD Sedan', short: 'Rally AWD', klass: 'JDM • Wet-Weather Rocket', country: 'JDM',
    price: 21500, plate: 'RALLY AWD', badge: 'AWD', style: 'rally', stockGearbox: 'g5_rally',
    blurb: 'Huge launch traction and a chassis that simply grips through wet asphalt. Point it at the apex and hold your nerve.',
    weight: 1420, frontBias: 0.58, torque: 336, redline: 7200,
    gearRatios: [3.4, 2.1, 1.5, 1.14, 0.9], finalDrive: 4.2, drivetrain: 'AWD', grip: 1.17, driftBias: 0.94,
    stockEngineId: 'i4_20_turbo',
    curve: { torquePeakRpm: 4200, lowEnd: 0.58, topEnd: 0.8, spoolRpm: 3100, spoolWidth: 1150, lagFloor: 0.42, fallPow: 1.25 },
    colors: C('#1d5fd1', '#0c2a6e', '#8ab6ff', '#ffd23f', '#0e1525', '#e6b53c', '#ffd23f'),
    tags: ['AWD', '5-SPEED', 'WET GRIP']
  },
  {
    id: 'v8Muscle', name: 'V8 Muscle Cruiser', short: 'V8 Muscle', klass: 'USDM • Heavyweight Torque Cruiser', country: 'USDM',
    price: 22800, plate: 'V8 MUSCL', badge: 'V8', style: 'muscle', stockGearbox: 'g4_classic',
    blurb: 'Two tonnes of presence, a thumping V8 and endless low-end torque. The rear tyres are merely a suggestion.',
    weight: 1620, frontBias: 0.57, torque: 552, redline: 6400,
    gearRatios: [2.9, 1.8, 1.3, 1.0], finalDrive: 3.55, drivetrain: 'RWD', grip: 1.0, driftBias: 1.16,
    stockEngineId: 'v8_40_na',
    curve: { torquePeakRpm: 3700, lowEnd: 0.86, topEnd: 0.72, rise: 1.0, fallPow: 1.4 },
    colors: C('#f26a1b', '#9e3507', '#ffc07a', '#1b1d22', '#14151a', '#d4d8e2', '#ff5a36'),
    tags: ['RWD', '4-SPEED', 'HEAVY']
  },
  {
    id: 'oldMuscle', name: 'Old-School Muscle V8', short: 'Old Muscle', klass: 'USDM • Chrome & Wheelspin', country: 'USDM',
    price: 18800, plate: 'OLD SKUL', badge: 'V8', style: 'muscleClassic', stockGearbox: 'g4_classic',
    blurb: 'A 60s muscle car with modern lungs. Chrome bumper, three round lamps a side and tyre-shredding torque from idle.',
    weight: 1560, frontBias: 0.58, torque: 578, redline: 6000,
    gearRatios: [2.75, 1.7, 1.22, 0.95], finalDrive: 3.7, drivetrain: 'RWD', grip: 0.96, driftBias: 1.2,
    stockEngineId: 'v8_40_na',
    curve: { torquePeakRpm: 3300, lowEnd: 0.9, topEnd: 0.63, rise: 1.0, fallPow: 1.55 },
    colors: C('#2f5a47', '#122a20', '#7fbf9f', '#d7d2c2', '#c9c4b4', '#d8d5c8', '#c0392b'),
    tags: ['RWD', '4-SPEED', 'TORQUE']
  },
  {
    id: 'euroTrack', name: 'Euro Track Sedan', short: 'Euro Track', klass: 'Euro • High-Speed Scalpel', country: 'Euro',
    price: 24900, plate: 'EURO TRK', badge: 'M', style: 'euro', stockGearbox: 'g6_track',
    blurb: 'High stability, razor-sharp high-speed cornering and a motorsport-bred straight-six howl. Planted at any speed.',
    weight: 1490, frontBias: 0.52, torque: 416, redline: 8200,
    gearRatios: [3.2, 2.1, 1.55, 1.22, 1.0, 0.82], finalDrive: 3.9, drivetrain: 'RWD', grip: 1.2, driftBias: 0.88,
    stockEngineId: 'i6_30_tt',
    stockMeta: { name: '3.0L NA Inline-6', short: '3.0L NA I6', badge: 'NA I6', induction: 'na', baseBoost: 0, maxBoost: 0.35, boostMin: 0, soundPitch: 1.06, sound: 'i6', exhaust: 'quad', exhaustName: 'Quad sport tips' },
    curve: { torquePeakRpm: 6400, lowEnd: 0.6, topEnd: 0.93, spoolRpm: 4600, spoolWidth: 2200, lagFloor: 0.85, rise: 1.25, fallPow: 1.15, topKick: 0.05 },
    colors: C('#c5ccd8', '#626a79', '#ffffff', '#2d7ff9', '#171b25', '#2a2e38', '#2d7ff9'),
    tags: ['RWD', '6-SPEED', 'TRACK Bred']
  },
  {
    id: 'keiVan', name: 'Mini Kei Drift Van', short: 'Kei Van', klass: 'JDM • Goofy Sleeper Van', country: 'JDM',
    price: 13500, plate: 'KEI VAN', badge: 'KEI', style: 'keiVan', stockGearbox: 'g5_street',
    blurb: 'A tiny van with a big secret. Huge body roll, tiny wheelbase, and a turbo sleeper motor that shocks everyone.',
    weight: 980, frontBias: 0.46, torque: 226, redline: 7600,
    gearRatios: [3.6, 2.2, 1.5, 1.12, 0.9], finalDrive: 4.6, drivetrain: 'RWD', grip: 0.96, driftBias: 1.26,
    stockEngineId: 'i4_20_turbo',
    curve: { torquePeakRpm: 4800, lowEnd: 0.56, topEnd: 0.8, spoolRpm: 3400, spoolWidth: 1100, lagFloor: 0.4, fallPow: 1.25 },
    colors: C('#f1e6c8', '#9c8e6e', '#fff9ea', '#2c8f8a', '#2f6f70', '#dad6c9', '#2c8f8a'),
    tags: ['RWD', '5-SPEED', 'SLEEPER', 'ROLL']
  },
  {
    id: 'bajaPickup', name: 'Baja Street Pickup', short: 'Baja Pickup', klass: 'USDM • 4WD / RWD Torque Truck', country: 'USDM',
    price: 27600, plate: 'BAJA 4X4', badge: '4X4', style: 'pickup', stockGearbox: 'g5_rally',
    blurb: 'Lifted, locked and loaded. AWD launch, tons of torque and enough wheelspin to paint the road black.',
    weight: 1760, frontBias: 0.56, torque: 568, redline: 6800,
    gearRatios: [3.4, 2.1, 1.5, 1.15, 0.88], finalDrive: 4.0, drivetrain: 'AWD', grip: 1.08, driftBias: 1.02,
    stockEngineId: 'v8_40_na',
    curve: { torquePeakRpm: 3900, lowEnd: 0.74, topEnd: 0.76, rise: 1.0, fallPow: 1.35 },
    colors: C('#d9922f', '#7e4b0d', '#ffd07a', '#191b20', '#17191e', '#2a2d35', '#ff5a36'),
    tags: ['4WD / AWD', '5-SPEED', 'BAJA']
  },
  {
    id: 'landYacht', name: 'Twin-Turbo Land Yacht', short: 'Land Yacht', klass: 'JDM • VIP Drift Barge', country: 'JDM',
    price: 31000, plate: 'VIP YACHT', badge: 'VIP', style: 'saloon', stockGearbox: 'g6_track',
    blurb: 'A twin-turbo saloon the size of a small yacht. Huge rear cabin, huge torque, and effortless high-gear drifts.',
    weight: 1880, frontBias: 0.55, torque: 632, redline: 7200,
    gearRatios: [3.2, 2.1, 1.55, 1.2, 0.98, 0.8], finalDrive: 3.6, drivetrain: 'RWD', grip: 1.05, driftBias: 1.17,
    stockEngineId: 'i6_30_tt',
    curve: { torquePeakRpm: 3700, lowEnd: 0.55, topEnd: 0.87, spoolRpm: 2900, spoolWidth: 1200, lagFloor: 0.38, rise: 1.05, fallPow: 1.2, topKick: 0.025 },
    colors: C('#102a25', '#04100d', '#4e9f8a', '#e7c777', '#081512', '#d3b26c', '#e7c777'),
    tags: ['RWD', '6-SPEED', 'HEAVY', 'VIP']
  },
  {
    id: 'midExotic', name: 'Mid-Engine Exotic', short: 'Mid-Engine', klass: 'Euro • Razor-Sharp Supercar', country: 'Euro',
    price: 34500, plate: 'MID ENG', badge: 'V10', style: 'exotic', stockGearbox: 'g6_track',
    blurb: 'Low, wide and razor-sharp. A high-revving V10 behind your ears, telepathic grip and zero wasted motion.',
    weight: 1280, frontBias: 0.42, torque: 452, redline: 8600,
    gearRatios: [3.1, 2.0, 1.5, 1.2, 1.0, 0.84], finalDrive: 4.0, drivetrain: 'RWD', grip: 1.28, driftBias: 0.8,
    stockEngineId: 'v10_50',
    curve: { torquePeakRpm: 7000, lowEnd: 0.52, topEnd: 0.94, rise: 1.35, fallPow: 1.05, topKick: 0.08 },
    colors: C('#d51f2b', '#6e0811', '#ff8a8f', '#111216', '#0e0f13', '#22252c', '#ffd23f'),
    tags: ['RWD', '6-SPEED', 'MID-ENGINE', 'GRIP']
  }
];

export const CAR_BY_ID = Object.fromEntries(CARS.map(c => [c.id, c]));
export const getCar = id => CAR_BY_ID[id] || CARS[0];
