// Expanded engine swap catalogue — twelve powertrains, each with its own
// physical layout, powerband, weight delta, sound family and cutaway artwork.
import { resolveEngine } from './data.js';

export const ENGINE_LIST = [
  {
    id: 'i4_16_na', name: '1.6L NA Inline-4', short: '1.6L I4', badge: 'I4', layout: 'I4', displacement: '1.6L',
    blurb: 'Twin-cam, exposed intake trumpets. Light, rev-happy and beautifully balanced — the purist’s choice.',
    torque: 176, redline: 8400, weightDelta: -45, biasShift: -1.5, price: 1800,
    cylinders: 4, induction: 'na', baseBoost: 0, maxBoost: 0.35, boostMin: 0, soundPitch: 1.12, sound: 'i4',
    exhaust: 'single', exhaustName: 'Single 3.0" tip', compatible: ['FWD', 'RWD', 'AWD'],
    curve: { idle: 850, torquePeakRpm: 5900, lowEnd: 0.6, topEnd: 0.88, rise: 1.15, fallPow: 1.25, topKick: 0.03 }
  },
  {
    id: 'i4_20_turbo', name: '2.0L Turbo Inline-4', short: '2.0L Turbo I4', badge: 'TURBO', layout: 'I4T', displacement: '2.0L',
    blurb: 'Front-mount intercooler, side-mounted turbo, lag then a mighty mid-range shove. Loves a clutch-kick.',
    torque: 305, redline: 7200, weightDelta: 25, biasShift: 1.2, price: 3400,
    cylinders: 4, induction: 'turbo', baseBoost: 0.9, maxBoost: 1.7, boostMin: 0.25, soundPitch: 1.05, sound: 'i4',
    exhaust: 'dualSplit', exhaustName: 'Split twin tips', compatible: ['FWD', 'RWD', 'AWD'],
    curve: { idle: 850, torquePeakRpm: 4300, lowEnd: 0.52, topEnd: 0.74, rise: 1.05, fallPow: 1.35, spoolRpm: 3350, spoolWidth: 1250, lagFloor: 0.34 }
  },
  {
    id: 'rotary_13b', name: '1.3L Twin-Rotor', short: '1.3L Twin-Rotor', badge: 'ROTARY', layout: 'ROTARY', displacement: '1.3L',
    blurb: 'Ultra-light compact triangular rotor housings and twin exhaust ports. Weak down low, then a 9,000 RPM banshee wail.',
    torque: 218, redline: 9000, weightDelta: -70, biasShift: -2.8, price: 3900,
    cylinders: 3, induction: 'na', baseBoost: 0, maxBoost: 0.3, boostMin: 0, soundPitch: 1.95, sound: 'rotary',
    exhaust: 'centerDual', exhaustName: 'Centre twin tips', compatible: ['RWD'],
    curve: { idle: 1000, torquePeakRpm: 6800, lowEnd: 0.33, topEnd: 0.93, rise: 1.5, fallPow: 1.15, topKick: 0.08 }
  },
  {
    id: 'boxer_25_turbo', name: '2.5L Turbo Boxer-4', short: '2.5L Boxer-4', badge: 'BOXER', layout: 'BOXER', displacement: '2.5L',
    blurb: 'Wide flat opposing cylinders, unequal-length headers and a top-mount intercooler. Deep asymmetric boxer rumble.',
    torque: 358, redline: 7500, weightDelta: 42, biasShift: 0.8, price: 4800,
    cylinders: 4, induction: 'turbo', baseBoost: 0.9, maxBoost: 1.65, boostMin: 0.25, soundPitch: 0.82, sound: 'boxer',
    exhaust: 'dualSplit', exhaustName: 'Unequal-length twin tips', compatible: ['RWD', 'AWD'],
    curve: { idle: 800, torquePeakRpm: 4100, lowEnd: 0.6, topEnd: 0.8, rise: 1.05, fallPow: 1.3, spoolRpm: 3200, spoolWidth: 1250, lagFloor: 0.42, topKick: 0.03 }
  },
  {
    id: 'i6_30_tt', name: '3.0L Twin-Turbo Inline-6', short: '3.0L TT I6', badge: 'TT I6', layout: 'I6TT', displacement: '3.0L',
    blurb: 'Long valve cover, dual parallel turbos and front piping. Smooth, endless pull and colossal top-end horsepower.',
    torque: 495, redline: 7600, weightDelta: 105, biasShift: 3.0, price: 5600,
    cylinders: 6, induction: 'twinturbo', baseBoost: 1.2, maxBoost: 2.1, boostMin: 0.35, soundPitch: 0.92, sound: 'i6',
    exhaust: 'quad', exhaustName: 'Quad staggered tips', compatible: ['RWD', 'AWD'],
    curve: { idle: 800, torquePeakRpm: 3900, lowEnd: 0.56, topEnd: 0.86, rise: 1.05, fallPow: 1.2, spoolRpm: 2900, spoolWidth: 1200, lagFloor: 0.4 }
  },
  {
    id: 'flat6_35_na', name: '3.5L NA Flat-6', short: '3.5L Flat-6', badge: 'FLAT 6', layout: 'FLAT6', displacement: '3.5L',
    blurb: 'Wide air-cooled flat-six with a rear-style cooling fan and long intake plenum. Metallic, melodic flat-six wail.',
    torque: 392, redline: 8500, weightDelta: 55, biasShift: 4.4, price: 6100,
    cylinders: 6, induction: 'na', baseBoost: 0, maxBoost: 0.4, boostMin: 0, soundPitch: 1.15, sound: 'flat6',
    exhaust: 'dualBig', exhaustName: 'Twin centre-exit tips', compatible: ['RWD'],
    curve: { idle: 850, torquePeakRpm: 6300, lowEnd: 0.56, topEnd: 0.92, rise: 1.3, fallPow: 1.08, topKick: 0.07 }
  },
  {
    id: 'v8_40_na', name: '4.0L NA V8', short: '4.0L V8', badge: 'V8', layout: 'V8', displacement: '4.0L',
    blurb: 'Classic V-bank with eight velocity trumpets. Heavy, instant low-end torque. Shreds tyres off the line.',
    torque: 540, redline: 6800, weightDelta: 130, biasShift: 3.8, price: 4600,
    cylinders: 8, induction: 'na', baseBoost: 0, maxBoost: 0.3, boostMin: 0, soundPitch: 0.76, sound: 'v8',
    exhaust: 'dualBig', exhaustName: 'Twin 3.5" cannon tips', compatible: ['RWD', 'AWD'],
    curve: { idle: 700, torquePeakRpm: 4300, lowEnd: 0.8, topEnd: 0.8, rise: 1.0, fallPow: 1.3 }
  },
  {
    id: 'v8_62_sc', name: '6.2L Supercharged V8', short: '6.2L SC V8', badge: 'SC V8', layout: 'V8SC', displacement: '6.2L',
    blurb: 'Massive top-mounted blower, ribbed belt and four-inch race tips. Very heavy, brutal whine and insane wheelspin.',
    torque: 855, redline: 6600, weightDelta: 190, biasShift: 4.6, price: 7800,
    cylinders: 8, induction: 'supercharged', baseBoost: 0.8, maxBoost: 1.6, boostMin: 0.2, soundPitch: 0.68, sound: 'v8sc',
    exhaust: 'quadBig', exhaustName: 'Quad 4.0" race tips', compatible: ['RWD'],
    curve: { idle: 700, torquePeakRpm: 3900, lowEnd: 0.86, topEnd: 0.8, rise: 1.0, fallPow: 1.22 }
  },
  {
    id: 'v10_50', name: '5.0L High-Rev V10', short: '5.0L V10', badge: 'V10', layout: 'V10', displacement: '5.0L',
    blurb: 'Ten-cylinder V-bank with titanium-style headers. Exotic F1 scream, razor-sharp throttle and an 8,500 RPM peak.',
    torque: 560, redline: 8600, weightDelta: 95, biasShift: 1.0, price: 6900,
    cylinders: 10, induction: 'na', baseBoost: 0, maxBoost: 0.35, boostMin: 0, soundPitch: 1.28, sound: 'v10',
    exhaust: 'centerQuad', exhaustName: 'Centre quad titanium tips', compatible: ['RWD'],
    curve: { idle: 900, torquePeakRpm: 7500, lowEnd: 0.56, topEnd: 0.96, rise: 1.3, fallPow: 1.02, topKick: 0.1 }
  },
  {
    id: 'v12_60_tt', name: '6.0L Twin-Turbo V12', short: '6.0L TT V12', badge: 'V12', layout: 'V12TT', displacement: '6.0L',
    blurb: 'Exotic dual-bank masterpiece with twin top intakes and two tiny turbos. Effortless, silky tsunami of torque.',
    torque: 735, redline: 7900, weightDelta: 170, biasShift: 2.2, price: 11500,
    cylinders: 12, induction: 'twinturbo', baseBoost: 0.95, maxBoost: 1.85, boostMin: 0.3, soundPitch: 1.18, sound: 'v12',
    exhaust: 'centerQuad', exhaustName: 'Quad centre titanium tips', compatible: ['RWD'],
    curve: { idle: 750, torquePeakRpm: 4600, lowEnd: 0.68, topEnd: 0.9, rise: 1.08, fallPow: 1.15, spoolRpm: 2600, spoolWidth: 1300, lagFloor: 0.5, topKick: 0.04 }
  },
  {
    id: 'diesel_30_turbo', name: '3.0L Turbo Diesel I6', short: '3.0L TDI I6', badge: 'TDI', layout: 'DIESEL', displacement: '3.0L',
    blurb: 'Heavy-duty iron block, huge single turbo and an intercooler the size of a door. Black smoke on every shift.',
    torque: 640, redline: 4800, weightDelta: 160, biasShift: 3.4, price: 5400,
    cylinders: 6, induction: 'turbo', baseBoost: 1.35, maxBoost: 2.35, boostMin: 0.4, soundPitch: 0.62, sound: 'diesel',
    exhaust: 'single', exhaustName: 'Single 4.0" stack', compatible: ['RWD', 'AWD'],
    curve: { idle: 700, torquePeakRpm: 2300, lowEnd: 0.93, topEnd: 0.52, rise: 1.0, fallPow: 2.0, spoolRpm: 1700, spoolWidth: 1100, lagFloor: 0.55 }
  },
  {
    id: 'ev_dual', name: 'Dual-Motor EV Swap', short: 'Dual-Motor EV', badge: 'EV', layout: 'EV', displacement: 'EV',
    blurb: 'Two axial-flux motors, orange high-voltage cables and a copper coil housing. Instant torque, single-speed direct drive.',
    torque: 560, redline: 14000, weightDelta: 120, biasShift: 0.6, price: 13800, isEV: true,
    cylinders: 0, induction: 'ev', baseBoost: 0, maxBoost: 0.25, boostMin: 0, soundPitch: 1.0, sound: 'ev',
    exhaust: 'none', exhaustName: 'No exhaust', compatible: ['FWD', 'RWD', 'AWD'],
    curve: { idle: 0, torquePeakRpm: 4500, lowEnd: 0.96, topEnd: 0.56, rise: 1.0, fallPow: 1.55 }
  }
];

export const ENGINE_BY_ID = Object.fromEntries(ENGINE_LIST.map(e => [e.id, e]));
ENGINE_LIST.forEach(e => { Object.assign(e, resolveEngine(e)); });
export const getEngine = id => ENGINE_BY_ID[id] || ENGINE_LIST[0];
export const ENGINE_FAMILY_LABEL = {
  i4: 'Inline-4', boxer: 'Boxer-4', rotary: 'Twin-Rotor', i6: 'Inline-6', flat6: 'Flat-6',
  v8: 'V8', v8sc: 'Supercharged V8', v10: 'V10', v12: 'V12', diesel: 'Turbo Diesel', ev: 'Dual-Motor EV'
};
