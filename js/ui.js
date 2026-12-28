// Shared DOM helpers: icons, toasts, modals, previews and procedural shoe art.
import { drawCarRear } from './carArt.js';
import { audio } from './audio.js';
import { clamp } from './data.js';

const svg = (body, view = '0 0 24 24') => `<svg viewBox="${view}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;

export const ICONS = {
  chip: svg('<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v3M12 3v3M15 3v3M9 18v3M12 18v3M15 18v3M3 9h3M3 12h3M3 15h3M18 9h3M18 12h3M18 15h3"/><rect x="10" y="10" width="4" height="4" rx="1" fill="currentColor" stroke="none"/>'),
  turbo: svg('<circle cx="12" cy="12" r="7"/><circle cx="12" cy="12" r="2.4"/><path d="M12 5v4.6M12 14.4V19M5 12h4.6M14.4 12H19M7 7l3.3 3.3M13.7 13.7L17 17"/><path d="M19 9h2M19 15h2"/>'),
  tyre: svg('<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="3.2"/><path d="M12 3.5v3M12 17.5v3M3.5 12h3M17.5 12h3M6 6l2.1 2.1M15.9 15.9L18 18M18 6l-2.1 2.1M8.1 15.9L6 18"/>'),
  feather: svg('<path d="M20 4c-7 0-13 4-14 12l-2 4 4-2c8-1 12-7 12-14z"/><path d="M4 20L14 10M9 15h5M12 12V8"/>'),
  spring: svg('<path d="M6 3h12M6 21h12M8 5l8 2-8 2 8 2-8 2 8 2-8 2"/>'),
  gear: svg('<circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.6M12 18.6v2.6M2.8 12h2.6M18.6 12h2.6M5.5 5.5l1.9 1.9M16.6 16.6l1.9 1.9M18.5 5.5l-1.9 1.9M7.4 16.6l-1.9 1.9"/><circle cx="12" cy="12" r="6.8"/>'),
  wrench: svg('<path d="M14.5 6.5a4 4 0 0 0-5.3 5.1L3 17.8V21h3.2l6.2-6.2a4 4 0 0 0 5.1-5.3l-2.6 2.6-2.4-.6-.6-2.4 2.6-2.6z"/>'),
  swap: svg('<path d="M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"/>'),
  dyno: svg('<path d="M3 20V5M3 20h18"/><path d="M6 16c2-1 2-5 4-6s2 4 4 2 2-6 4-5 1 3 3 2"/><circle cx="17" cy="17" r="2"/>'),
  garage: svg('<path d="M3 21V9l9-6 9 6v12M6 21v-8h12v8M9 21v-5h6v5"/>'),
  flame: svg('<path d="M12 22c4 0 7-3 7-7 0-3-2-5-3-8-1 2-2 3-4 4 0-3-1-6-3-9-1 4-4 7-4 12 0 4 3 8 7 8z"/><path d="M9.5 17.5c0 2 1.2 3.2 2.8 3.2s2.7-1.3 2.7-3c0-1.5-.9-2.4-1.6-3.6-.5 1-1.2 1.6-1.9 2-.5-1-.8-2-1.3-3-1 1.4-1.7 2.8-1.7 4.4z"/>'),
  speed: svg('<path d="M4 17a9 9 0 1 1 16 0"/><path d="M12 13l4-5"/><circle cx="12" cy="14" r="1.8"/><path d="M5 20h14"/>'),
  engine: svg('<path d="M4 10h3V7h2v3h4l2-3h3v3h2v7h-2v2H9l-2-2H4z"/><path d="M9 10V8M15 14h3M6 14h1"/>', '0 0 26 24'),
  diamond: svg('<path d="M12 3l9 9-9 9-9-9z"/><path d="M12 8l4 4-4 4-4-4z" fill="currentColor" stroke="none"/>'),
  disc: svg('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3.4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M6 6l1.5 1.5M16.5 16.5L18 18M18 6l-1.5 1.5M7.5 16.5L6 18"/><circle cx="12" cy="12" r="6.4" stroke-dasharray="2 3"/>'),
  shoe: svg('<path d="M3 16c0-2 2-3 4-3l3-5 3 2 6 2c2 .6 3 2 2.5 4H3z"/><path d="M3 16h18M10 10l2 2M8 13l2 2"/>'),
  map: svg('<path d="M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  trophy: svg('<path d="M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4a3 3 0 0 0 3 3M17 6h3a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6"/>'),
  lock: svg('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>')
};

export function icon(name, cls = '') {
  return `<span class="ico ${cls}">${ICONS[name] || ICONS.gear}</span>`;
}

export function toast(msg, type = 'ok', ms = 2400) {
  const root = document.getElementById('toastRoot');
  if (!root) return;
  const el = document.createElement('div');
  el.className = `toast ${type}`;
  el.textContent = msg;
  root.appendChild(el);
  while (root.children.length > 3) root.firstElementChild.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 260); }, ms);
}

export function openModal(html, opts = {}) {
  const root = document.getElementById('modalRoot');
  root.innerHTML = `<div class="modal ${opts.wide ? 'wide' : ''}" role="document">${html}</div>`;
  root.classList.remove('hidden');
  root.dataset.dismiss = opts.dismiss === false ? '0' : '1';
  if (opts.onOpen) requestAnimationFrame(() => opts.onOpen(root));
}

export function closeModal() {
  const root = document.getElementById('modalRoot');
  if (!root) return;
  root.classList.add('hidden');
  root.innerHTML = '';
  root.dataset.dismiss = '0';
}

export function modalOpen() {
  const root = document.getElementById('modalRoot');
  return root && !root.classList.contains('hidden');
}

export function fmtTime(sec) {
  if (!Number.isFinite(sec)) return '—';
  const s = Math.max(0, sec);
  return s < 60 ? `${s.toFixed(2)}s` : `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, '0')}`;
}

export function est0to100(b) {
  const pwr = b.peakHp / (b.weight / 1000);
  const grip = b.grip * (b.drivetrain === 'AWD' ? 1.12 : b.drivetrain === 'FWD' ? 0.95 : 1.0) * (b.launchGrip ? Math.min(1.25, b.launchGrip / Math.max(0.6, b.grip)) : 1);
  let t = 2.2 + 255 / Math.max(45, pwr) + 0.9 / Math.max(0.7, grip) - 0.5;
  if (b.drivetrain === 'AWD') t *= 0.88;
  if (b.drivetrain === 'FWD') t *= 1.07;
  t *= 0.88 + (b.shiftTime || 0.2) * 0.6;
  return clamp(t, 1.8, 11.5);
}

// Draws a compact, static preview of the car on a mini showroom floor.
export function drawPreview(canvas, build, opts = {}) {
  if (!canvas) return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const w = canvas.clientWidth || 300, h = canvas.clientHeight || 150;
  canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, w, h);
  const bg = ctx.createRadialGradient(w * 0.5, h * 0.78, 10, w * 0.5, h * 0.5, Math.max(w, h) * 0.75);
  bg.addColorStop(0, '#2a3c70'); bg.addColorStop(0.55, '#111a3b'); bg.addColorStop(1, '#060a17');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h);
  ctx.save(); ctx.translate(w / 2, h * 0.84); ctx.scale(1, 0.22);
  const fl = ctx.createRadialGradient(0, 0, 4, 0, 0, w * 0.42);
  fl.addColorStop(0, 'rgba(255,210,63,0.22)'); fl.addColorStop(0.6, 'rgba(55,213,255,0.09)'); fl.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = fl; ctx.beginPath(); ctx.arc(0, 0, w * 0.45, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const s = Math.min(w / 640, h / 330) * 0.98;
  drawCarRear(ctx, build, {
    x: w / 2, y: h * 0.84, scale: s, brake: opts.brake || 0.18, roll: opts.roll || 0, squat: opts.squat || 0,
    flames: opts.flames || 0, time: opts.time ?? 1.2, lightSweep: opts.lightSweep ?? 0.45, plateText: opts.plateText, shadow: true
  });
}

// Small glowing REV preview for aside panels. Returns a controller.
export function attachPreviewRev(button, canvas, build, onState) {
  if (!button || !canvas) return null;
  let raf = 0, start = 0, running = false;
  const dur = 1.25;
  const loop = now => {
    if (!running) return;
    const t = clamp((now - start) / 1000 / dur, 0, 1);
    const rpmN = t < 0.62 ? Math.pow(t / 0.62, 0.7) : 1 - (t - 0.62) / 0.38 * 0.75;
    const burst = t > 0.58 && t < 0.8 ? 1 : Math.abs(Math.sin(t * 16)) * 0.25;
    drawPreview(canvas, build, { brake: 0.35 + rpmN * 0.4, squat: rpmN * 5, roll: Math.sin(t * 21) * 0.004, flames: burst, time: now / 1000, lightSweep: 0.3 + 0.4 * Math.sin(t * 4) });
    audio.updateEngine({
      rpm: 950 + rpmN * Math.max(600, build.redline - 950), throttle: 0.25 + rpmN * 0.75, redline: build.redline,
      cylinders: build.engine.cylinders, soundPitch: build.soundPitch, sound: build.sound, induction: build.induction,
      boost: rpmN * build.tuning.boost, maxBoost: build.maxBoost || 1, load: 0.8, soundVol: build.soundVol, gearboxWhine: 0
    });
    if (t >= 1) {
      running = false; audio.stopEngine(); audio.pop(0.9, build.sound === 'rotary'); audio.bov(0.7);
      drawPreview(canvas, build, { brake: 0.22 });
      if (onState) onState(false);
      return;
    }
    raf = requestAnimationFrame(loop);
  };
  button.addEventListener('click', () => {
    if (running) return;
    audio.unlock(); audio.startEngine(); audio.flame();
    running = true; start = performance.now();
    if (onState) onState(true);
    raf = requestAnimationFrame(loop);
  });
  return { stop() { running = false; cancelAnimationFrame(raf); audio.stopEngine(); } };
}

// Side-profile shoe illustration used by the shoe shop.
export function shoeSvg(shoe, cls = '') {
  const c = shoe.colors;
  const high = ['drifter', 'led', 'carbon'].includes(shoe.id);
  const boot = shoe.id === 'work';
  const sock = shoe.id === 'socks';
  const top = high ? 46 : boot ? 52 : sock ? 40 : 34;
  const upper = sock
    ? `<path d="M30 ${86 - top} L62 ${86 - top} L70 76 L122 80 C136 82 142 88 140 96 L30 96 Z" fill="${c.upper}" stroke="#1a2030" stroke-width="3"/>`
    : `<path d="M28 96 L34 ${96 - top + 10} C36 ${96 - top} 48 ${96 - top} 50 ${96 - top + 10} L58 70 L118 78 C134 80 144 86 146 96 Z" fill="${c.upper}" stroke="#10141f" stroke-width="3"/>`;
  const stripe = sock
    ? `<path d="M40 ${96 - top + 8} h20" stroke="${c.stripe}" stroke-width="5" stroke-linecap="round"/>`
    : `<path d="M60 80 C80 84 100 82 124 90" fill="none" stroke="${c.accent}" stroke-width="6" stroke-linecap="round"/>`;
  const laces = !sock ? [0, 1, 2, 3].map(i => `<path d="M${82 + i * 12} ${78 + i * 2} l9 5" stroke="${c.stripe}" stroke-width="3" stroke-linecap="round"/>`).join('') : '';
  const sole = sock
    ? `<path d="M28 96 H144 V102 C144 106 140 108 136 108 H36 C30 108 26 104 28 96 Z" fill="${c.sole}" stroke="#10141f" stroke-width="2.5"/>`
    : `<path d="M24 94 C24 102 30 110 44 110 H136 C144 110 150 104 148 96 H24 Z" fill="${c.sole}" stroke="#10141f" stroke-width="3"/>`;
  const collar = high ? `<path d="M32 ${96 - top + 12} C34 ${96 - top - 6} 56 ${96 - top - 6} 58 70" fill="none" stroke="${c.accent}" stroke-width="5" stroke-linecap="round"/>` : '';
  const extra = shoe.id === 'led' ? `<path d="M34 106 H140" stroke="${c.accent}" stroke-width="4" stroke-linecap="round" stroke-dasharray="10 5"><animate attributeName="stroke-opacity" values="0.3;1;0.3" dur="1.4s" repeatCount="indefinite"/></path>` : shoe.id === 'work' ? `<path d="M24 100 H148" stroke="${c.stripe}" stroke-width="3" stroke-dasharray="5 4"/>` : '';
  return `<svg class="shoe-art ${cls}" viewBox="0 0 170 120" role="img" aria-label="${shoe.name}">${upper}${stripe}${laces}${collar}${sole}${extra}</svg>`;
}

export function vibrate(pattern) {
  try { if (navigator.vibrate) navigator.vibrate(pattern); } catch { /* ignore */ }
}

// Small SVG shift-gate diagram (H-pattern or sequential) for gearbox cards.
export function gateDiagram(gate, layoutFn) {
  const L = layoutFn(gate);
  const W = 150, H = 104, padX = 18, padY = 12;
  const px = x => padX + x * (W - padX * 2);
  const py = y => padY + y * (H - padY * 2);
  let paths = '';
  if (L.kind === 'H') {
    // Rail across the top of each column pair, vertical rails through neutral.
    const railTop = py(0.03), railBot = py(0.97);
    paths += `<path d="M${px(0.22)} ${py(0.54)} H${px(0.78)}" stroke="#8fa4d6" stroke-width="5" stroke-linecap="round" opacity=".55"/>`;
    for (const c of L.columns) {
      paths += `<path d="M${px(c)} ${railTop} V${railBot}" stroke="#8fa4d6" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
    }
    paths += `<path d="M${px(0.22)} ${railTop} H${px(0.78)} M${px(0.22)} ${railBot} H${px(0.78)}" stroke="#8fa4d6" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
  } else {
    paths += `<rect x="${px(0.5) - 13}" y="${py(0.02)}" width="26" height="${py(0.98) - py(0.02)}" rx="13" fill="rgba(8,13,30,.6)" stroke="#8fa4d6" stroke-width="3" opacity=".65"/>`;
  }
  let dots = '';
  for (const g of L.gears) {
    dots += `<circle cx="${px(g.x)}" cy="${py(g.y)}" r="11" fill="#101936" stroke="#37d5ff" stroke-width="2"/>` +
      `<text x="${px(g.x)}" y="${py(g.y) + 4.5}" text-anchor="middle" font-family="Barlow Condensed, sans-serif" font-weight="800" font-size="14" fill="#eaf2ff">${g.gear}</text>`;
  }
  dots += `<circle cx="${px(L.neutral.x)}" cy="${py(L.neutral.y)}" r="5" fill="#ffd23f"/>`;
  return `<svg class="gate-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${gate === 'SEQ' ? 'Sequential' : gate.replace('H', '-speed H-pattern')} gate">${paths}${dots}</svg>`;
}
