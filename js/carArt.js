// Procedural rear-view car illustrator. Every body style has its own
// silhouette, tail lamps, wing, wheels, diffuser and plate placement.
import { clamp, lerp } from './data.js';

const TAU = Math.PI * 2;

const BASE = {
  w: 470, topY: -212, bodyBottom: -58, roofBase: -204, roofTop: -312,
  glassBotW: 244, glassTopW: 172, pillar: 24, flare: 12, roofTopW: 220,
  tireW: 88, tireH: 92, rimScale: 0.3, wing: 'lip', wingRise: 20, wingW: 0.74,
  tail: 'rectSplit', stripes: 'none', stripeColor: null, roofColor: 'body',
  plateY: -92, exhaustY: -52, bumperStyle: 'sport', diffuser: true, mudflaps: false,
  roofRack: false, rollbar: false, roofVent: false, twoTone: false, glassLouvers: false,
  chromeTrim: false, wiper: false, rearFog: false, towHook: false, antenna: false, sideSkirts: true
};

const PROFILES = {
  hatch86: { ...BASE, w: 452, roofTop: -324, glassBotW: 230, glassTopW: 172, roofBase: -208, topY: -214, flare: 12, tireW: 86, wing: 'lip', tail: 'rectSplit', stripes: 'offset', wiper: true, rearFog: true, antenna: true, plateY: -92, exhaustY: -52, wingRise: 12, wingW: 0.7, roofTopW: 218 },
  boxy: { ...BASE, w: 416, topY: -208, bodyBottom: -52, roofBase: -202, roofTop: -336, glassBotW: 224, glassTopW: 190, pillar: 18, flare: 5, tireW: 74, tireH: 82, rimScale: 0.27, wing: 'none', tail: 'vertical', plateY: -82, exhaustY: -45, tireOut: 0.18, roofTopW: 226, wiper: true, bumperStyle: 'plastic' },
  pocket: { ...BASE, w: 436, topY: -208, roofBase: -202, roofTop: -318, glassBotW: 228, glassTopW: 174, pillar: 20, flare: 18, tireW: 88, tireH: 90, wing: 'gt', wingRise: 46, wingW: 0.84, tail: 'oval', stripes: 'center', wiper: true, antenna: true, roofTopW: 212, rearFog: true },
  rotary: { ...BASE, w: 478, topY: -204, bodyBottom: -56, roofBase: -196, roofTop: -292, glassBotW: 250, glassTopW: 168, pillar: 26, flare: 18, tireW: 92, tireH: 94, wing: 'duck', tail: 'roundTwin', roofColor: 'dark', plateY: -90, exhaustY: -50, roofTopW: 214, wiper: true, antenna: true },
  rotaryB: { ...BASE, w: 504, topY: -198, bodyBottom: -54, roofBase: -190, roofTop: -282, glassBotW: 258, glassTopW: 166, pillar: 26, flare: 23, tireW: 100, tireH: 96, wing: 'gt', wingRise: 56, wingW: 0.88, tail: 'roundTwinWide', roofColor: 'carbon', plateY: -86, exhaustY: -48, roofTopW: 208, antenna: true },
  coupe: { ...BASE, w: 474, topY: -212, roofBase: -204, roofTop: -304, glassBotW: 238, glassTopW: 158, pillar: 28, flare: 14, tireW: 90, tireH: 92, wing: 'gt', wingRise: 24, wingW: 0.72, tail: 'slim', plateY: -94, exhaustY: -51, rearFog: true, antenna: true },
  coupeWide: { ...BASE, w: 512, topY: -208, bodyBottom: -54, roofBase: -200, roofTop: -298, glassBotW: 246, glassTopW: 154, pillar: 28, flare: 27, tireW: 108, tireH: 98, wing: 'gt', wingRise: 60, wingW: 0.9, tail: 'raceBar', plateY: -96, exhaustY: -53, roofTopW: 202, rearFog: true, antenna: true },
  rally: { ...BASE, w: 474, topY: -218, bodyBottom: -62, roofBase: -210, roofTop: -328, glassBotW: 248, glassTopW: 184, pillar: 22, flare: 18, tireW: 92, tireH: 94, wing: 'rally', wingRise: 50, wingW: 0.86, tail: 'rallyRects', stripes: 'center', roofVent: true, mudflaps: true, plateY: -98, exhaustY: -54, roofTopW: 222, wiper: true, antenna: true, towHook: true },
  muscle: { ...BASE, w: 514, topY: -214, bodyBottom: -60, roofBase: -204, roofTop: -292, glassBotW: 264, glassTopW: 164, pillar: 34, flare: 22, tireW: 110, tireH: 100, wing: 'duck', tail: 'tripleBar', stripes: 'dual', plateY: -98, exhaustY: -54, roofTopW: 222, antenna: true },
  muscleClassic: { ...BASE, w: 490, topY: -218, bodyBottom: -62, roofBase: -208, roofTop: -312, glassBotW: 240, glassTopW: 174, pillar: 30, flare: 16, tireW: 96, tireH: 98, wing: 'lip', wingRise: 10, wingW: 0.66, tail: 'tripleRound', stripes: 'dual', bumperStyle: 'chrome', roofColor: 'dark', plateY: -96, exhaustY: -50, roofTopW: 224, antenna: true },
  euro: { ...BASE, w: 486, topY: -212, bodyBottom: -58, roofBase: -204, roofTop: -316, glassBotW: 248, glassTopW: 182, pillar: 24, flare: 14, tireW: 92, tireH: 92, wing: 'lip', wingRise: 11, wingW: 0.72, tail: 'claw', chromeTrim: true, plateY: -92, exhaustY: -51, roofTopW: 226, wiper: true, antenna: true },
  keiVan: { ...BASE, w: 386, topY: -220, bodyBottom: -54, roofBase: -214, roofTop: -386, glassBotW: 246, glassTopW: 228, pillar: 15, flare: 4, tireW: 66, tireH: 76, rimScale: 0.34, wing: 'roof', wingRise: 12, wingW: 0.82, tail: 'verticalShort', twoTone: true, roofRack: true, plateY: -72, exhaustY: -41, roofTopW: 258, wiper: true, rearFog: true, bumperStyle: 'plastic', tireOut: 0.16 },
  exotic: { ...BASE, w: 536, topY: -196, bodyBottom: -54, roofBase: -188, roofTop: -270, glassBotW: 258, glassTopW: 146, pillar: 36, flare: 24, tireW: 112, tireH: 96, wing: 'active', wingRise: 20, wingW: 0.82, tail: 'exoticBar', glassLouvers: true, plateY: -80, exhaustY: -47, roofTopW: 210, antenna: true, towHook: true, diffuser: true },
  saloon: { ...BASE, w: 508, topY: -222, bodyBottom: -62, roofBase: -214, roofTop: -334, glassBotW: 268, glassTopW: 198, pillar: 26, flare: 16, tireW: 98, tireH: 96, wing: 'duck', tail: 'saloonVertical', chromeTrim: true, plateY: -98, exhaustY: -54, roofTopW: 244, rearFog: true, antenna: true },
  pickup: { ...BASE, w: 506, topY: -218, bodyBottom: -64, roofBase: -210, roofTop: -344, glassBotW: 242, glassTopW: 190, pillar: 24, flare: 16, tireW: 108, tireH: 108, wing: 'rollbar', wingRise: 12, wingW: 0.8, tail: 'pickupLamp', mudflaps: true, plateY: -98, exhaustY: -52, roofTopW: 234, wiper: true, rearFog: true, towHook: true }
};

export function getProfile(style) { return PROFILES[style] || PROFILES.hatch86; }

// ---------------------------------------------------------------------------
function rr(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry, rot = 0) {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU);
}

function mix(c1, c2, t) {
  const a = parseInt(c1.slice(1), 16), b = parseInt(c2.slice(1), 16);
  const r = Math.round(lerp((a >> 16) & 255, (b >> 16) & 255, t));
  const g = Math.round(lerp((a >> 8) & 255, (b >> 8) & 255, t));
  const bl = Math.round(lerp(a & 255, b & 255, t));
  return '#' + ((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0');
}

// Exhaust tip layouts — each engine has a recognisable signature.
export function exhaustTips(kind, bodyW, y) {
  const s = bodyW * 0.29;
  const out = [];
  const add = (x, r, dy = 0) => out.push({ x, y: y + dy, r });
  switch (kind) {
    case 'single': add(-bodyW * 0.25, 16); break;
    case 'dualSplit': add(-s, 13); add(s, 13); break;
    case 'centerDual': add(-17, 13); add(17, 13); break;
    case 'quad':
      add(-s - 13, 11); add(-s + 13, 11); add(s - 13, 11); add(s + 13, 11); break;
    case 'dualBig': add(-bodyW * 0.25, 20); add(bodyW * 0.25, 20); break;
    case 'quadBig':
      add(-s - 15, 15); add(-s + 16, 15); add(s - 16, 15); add(s + 15, 15); break;
    case 'centerQuad':
      add(-36, 10, -2); add(-12, 11, 1); add(12, 11, 1); add(36, 10, -2); break;
    default: add(-bodyW * 0.25, 15);
  }
  return out;
}

function paintGradient(ctx, yTop, yBot, c, darken = 0) {
  const g = ctx.createLinearGradient(0, yTop, 0, yBot);
  g.addColorStop(0, mix(c.light, '#ffffff', 0.08 + darken));
  g.addColorStop(0.16, c.light);
  g.addColorStop(0.42, c.paint);
  g.addColorStop(0.82, c.deep);
  g.addColorStop(1, mix(c.deep, '#000000', 0.45));
  return g;
}

function roofColors(profile, c) {
  if (profile.roofColor === 'dark') return { paint: '#181a20', deep: '#07080b', light: '#555b69' };
  if (profile.roofColor === 'carbon') return { paint: '#1b1d23', deep: '#08090c', light: '#59606e' };
  return c;
}

function wheel(ctx, x, p, c, side) {
  const tw = p.tireW, th = p.tireH;
  ctx.save();
  // tyre body
  const tg = ctx.createLinearGradient(x - tw / 2, 0, x + tw / 2, 0);
  tg.addColorStop(0, '#040507'); tg.addColorStop(0.28, '#1b1d23'); tg.addColorStop(0.55, '#282b33');
  tg.addColorStop(0.8, '#121419'); tg.addColorStop(1, '#040507');
  rr(ctx, x - tw / 2, -th, tw, th, 21);
  ctx.fillStyle = tg; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.85)'; ctx.lineWidth = 3; ctx.stroke();
  // inner sidewall shading
  ctx.save(); rr(ctx, x - tw / 2, -th, tw, th, 21); ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.07)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x - tw * 0.36, -th * 0.85); ctx.lineTo(x - tw * 0.36, -th * 0.25); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + tw * 0.36, -th * 0.85); ctx.lineTo(x + tw * 0.36, -th * 0.25); ctx.stroke();
  // sidewall lettering ticks
  ctx.fillStyle = 'rgba(255,255,255,0.12)';
  for (let i = 0; i < 5; i++) ctx.fillRect(x - tw * 0.22 + i * tw * 0.1, -th * 0.18, tw * 0.04, 3);
  ctx.restore();
  // alloy wheel (stylised, facing slightly outwards)
  const rx = tw * p.rimScale, ry = th * p.rimScale * 0.94;
  const cy = -th * 0.43;
  const rcx = x + side * tw * 0.06;
  ellipse(ctx, rcx, cy, rx + 4, ry + 4); ctx.fillStyle = '#050608'; ctx.fill();
  const rg = ctx.createLinearGradient(rcx, cy - ry, rcx, cy + ry);
  rg.addColorStop(0, mix(c.rim, '#ffffff', 0.25)); rg.addColorStop(0.45, c.rim); rg.addColorStop(1, mix(c.rim, '#000000', 0.55));
  ellipse(ctx, rcx, cy, rx, ry); ctx.fillStyle = rg; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
  // spokes
  ctx.save(); ellipse(ctx, rcx, cy, rx, ry); ctx.clip();
  ctx.strokeStyle = 'rgba(8,10,14,0.72)'; ctx.lineWidth = Math.max(2, tw * 0.06); ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const a = i * TAU / 5 + 0.35;
    ctx.beginPath(); ctx.moveTo(rcx, cy); ctx.lineTo(rcx + Math.cos(a) * rx, cy + Math.sin(a) * ry); ctx.stroke();
  }
  ctx.restore();
  ellipse(ctx, rcx, cy, rx * 0.34, ry * 0.34); ctx.fillStyle = c.caliper; ctx.fill();
  ellipse(ctx, rcx, cy, rx * 0.16, ry * 0.16); ctx.fillStyle = '#0c0d11'; ctx.fill();
  // tread + contact patch
  const cp = ctx.createLinearGradient(0, -22, 0, 0);
  cp.addColorStop(0, 'rgba(10,11,14,0)'); cp.addColorStop(0.4, '#08090b'); cp.addColorStop(1, '#000000');
  rr(ctx, x - tw / 2 - 3, -24, tw + 6, 26, 8); ctx.fillStyle = cp; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.08)'; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x - tw / 2 + 8, -17 + i * 5); ctx.lineTo(x + tw / 2 - 8, -17 + i * 5); ctx.stroke();
  }
  ctx.restore();
}

function bodyPath(ctx, w, bottomY, topY, shoulder = 12) {
  const hw = w / 2;
  const tw = hw - shoulder;
  ctx.beginPath();
  ctx.moveTo(-hw + 12, bottomY);
  ctx.lineTo(hw - 12, bottomY);
  ctx.quadraticCurveTo(hw + 5, bottomY - 3, hw + 6, bottomY - 36);
  ctx.quadraticCurveTo(hw + 15, topY + 76, tw + 6, topY + 18);
  ctx.quadraticCurveTo(tw, topY, tw - 22, topY);
  ctx.lineTo(-tw + 22, topY);
  ctx.quadraticCurveTo(-tw, topY, -tw - 6, topY + 18);
  ctx.quadraticCurveTo(-hw - 15, topY + 76, -hw - 6, bottomY - 36);
  ctx.quadraticCurveTo(-hw - 5, bottomY - 3, -hw + 12, bottomY);
  ctx.closePath();
}

// ---------------------------------------------------------------------------
// Tail lamps. Each returns halo descriptors for the additive pass.
// ---------------------------------------------------------------------------
function lens(ctx, x, y, w, h, r, hot, color = '#ff2638', seg = 1) {
  const g = ctx.createLinearGradient(0, y - h / 2, 0, y + h / 2);
  g.addColorStop(0, mix(color, '#ffffff', 0.35 + hot * 0.2));
  g.addColorStop(0.35, mix(color, '#ff8a8a', 0.25));
  g.addColorStop(0.75, color);
  g.addColorStop(1, mix(color, '#250008', 0.62));
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 12 + hot * 22;
  rr(ctx, x - w / 2, y - h / 2, w, h, r); ctx.fillStyle = g; ctx.fill();
  ctx.restore();
  ctx.strokeStyle = 'rgba(40,0,6,0.55)'; ctx.lineWidth = 1.4; ctx.stroke();
  if (seg > 1) {
    ctx.fillStyle = 'rgba(15,2,5,0.72)';
    for (let i = 1; i < seg; i++) ctx.fillRect(x - w / 2 + (w * i / seg) - 1.2, y - h / 2 + 2, 2.4, h - 4);
  }
  // hot LED core
  ctx.fillStyle = `rgba(255,${190 + hot * 50},${190 + hot * 50},${0.42 + hot * 0.42})`;
  rr(ctx, x - w / 2 + w * 0.14, y - h * 0.14, w * 0.72, Math.max(2, h * 0.16), 2); ctx.fill();
}

function drawTailLamps(ctx, p, c, color, hot, sweep) {
  const hw = p.w / 2, y = p.topY + 46, housing = '#0b0c11', glow = [];
  const add = (x, yy, rx, ry, strength = 1) => glow.push({ x, y: yy, rx, ry, strength });
  const sidePanel = (x, yy, w, h, r = 8) => {
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 3;
    rr(ctx, x - w / 2, yy - h / 2, w, h, r); ctx.fillStyle = housing; ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.2; ctx.stroke();
  };
  switch (p.tail) {
    case 'rectSplit': {
      const lw = hw * 0.4, lh = 44;
      for (const s of [-1, 1]) {
        const cx = s * hw * 0.63;
        sidePanel(cx, y, lw + 10, lh + 8, 9);
        const seg = lw * 0.42;
        lens(ctx, cx - seg * 0.52, y, seg, lh, 5, hot, color, 1);
        lens(ctx, cx + seg * 0.52, y, seg, lh, 5, hot, color, 1);
        // inner amber indicator
        const ax = cx - s * lw * 0.42;
        lens(ctx, ax, y, lw * 0.13, lh, 4, hot * 0.4, '#ffae36', 1);
        ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(cx - lw * 0.5, y - lh * 0.5 + 3, lw, 2);
        add(cx, y, lw * 0.95, lh * 1.05);
      }
      break;
    }
    case 'vertical': {
      const lx = hw * 0.8, lw = 30, lh = 84, cy = p.topY + 70;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, cy, lw + 8, lh + 8, 7);
        lens(ctx, s * lx, cy - lh * 0.29, lw - 2, lh * 0.34, 4, hot, color, 1);
        lens(ctx, s * lx, cy + lh * 0.06, lw - 2, lh * 0.3, 4, hot, color, 3);
        lens(ctx, s * lx, cy + lh * 0.36, lw - 2, lh * 0.17, 3, hot * 0.35, '#ffb03a', 1);
        add(s * lx, cy, lw * 1.5, lh * 0.8);
      }
      break;
    }
    case 'oval': {
      const lw = hw * 0.43, lh = 38, lx = hw * 0.65;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, y, lw + 10, lh + 10, 18);
        const cx = s * lx;
        lens(ctx, cx, y, lw, lh, 18, hot, color, 1);
        ctx.strokeStyle = `rgba(255,${160 + hot * 70},170,${0.55 + hot * 0.3})`; ctx.lineWidth = 3;
        rr(ctx, cx - lw * 0.34, y - lh * 0.22, lw * 0.68, lh * 0.44, 10); ctx.stroke();
        add(cx, y, lw * 0.95, lh * 1.25);
      }
      break;
    }
    case 'roundTwin':
    case 'roundTwinWide': {
      const wide = p.tail === 'roundTwinWide';
      const px = hw * (wide ? 0.97 : 0.94), py = y + 2, ph = wide ? 58 : 52, panelW = hw * 1.88;
      sidePanel(0, py, panelW, ph, 9);
      ctx.strokeStyle = 'rgba(255,255,255,0.11)'; ctx.lineWidth = 2; rr(ctx, -panelW / 2 + 6, py - ph / 2 + 5, panelW - 12, ph - 10, 6); ctx.stroke();
      const r = wide ? 23 : 21;
      for (const s of [-1, 1]) {
        for (const off of [0.6, 0.84]) {
          const cx = s * hw * off;
          ellipse(ctx, cx, py, r + 6, r + 6); ctx.fillStyle = '#1a1c22'; ctx.fill();
          ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.stroke();
          const g = ctx.createRadialGradient(cx - 5, py - 6, 2, cx, py, r);
          g.addColorStop(0, mix(color, '#ffffff', 0.55 + hot * 0.25)); g.addColorStop(0.45, color); g.addColorStop(1, mix(color, '#300009', 0.62));
          ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 14 + hot * 20; ellipse(ctx, cx, py, r, r); ctx.fillStyle = g; ctx.fill(); ctx.restore();
          ctx.strokeStyle = 'rgba(20,0,4,0.55)'; ctx.lineWidth = 2; ctx.stroke();
          ctx.strokeStyle = `rgba(255,${150 + hot * 80},160,${0.42 + hot * 0.3})`; ctx.lineWidth = 2.2;
          ellipse(ctx, cx, py, r * 0.62, r * 0.62); ctx.stroke();
          ctx.fillStyle = `rgba(255,220,220,${0.55 + hot * 0.3})`; ellipse(ctx, cx, py, r * 0.18, r * 0.18); ctx.fill();
          add(cx, py, r * 1.9, r * 1.9);
        }
      }
      break;
    }
    case 'slim': {
      const lw = hw * 0.44, lh = 28, lx = hw * 0.65;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, y, lw + 8, lh + 10, 8);
        lens(ctx, s * lx, y, lw, lh, 6, hot, color, 1);
        ctx.fillStyle = `rgba(255,240,240,${0.5 + hot * 0.4})`; rr(ctx, s * lx - lw * 0.4, y - 4, lw * 0.8, 5, 2); ctx.fill();
        add(s * lx, y, lw * 0.95, lh * 1.7);
      }
      break;
    }
    case 'raceBar': {
      sidePanel(0, y, hw * 1.8, 44, 8);
      const lw = hw * 0.82;
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 18 + hot * 20; ctx.fillStyle = color;
      rr(ctx, -lw, y - 15, lw * 0.62, 12, 5); ctx.fill(); rr(ctx, lw - lw * 0.62, y - 15, lw * 0.62, 12, 5); ctx.fill();
      rr(ctx, -lw, y + 4, lw * 2, 8, 4); ctx.fill(); ctx.restore();
      ctx.fillStyle = `rgba(255,235,235,${0.55 + hot * 0.4})`;
      rr(ctx, -lw + 3, y - 12, lw * 0.62 - 6, 4, 2); ctx.fill(); rr(ctx, lw - lw * 0.62 + 3, y - 12, lw * 0.62 - 6, 4, 2); ctx.fill();
      for (const s of [-1, 1]) { ellipse(ctx, s * hw * 0.2, y, 13, 13); ctx.fillStyle = '#171920'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,0.18)'; ctx.lineWidth = 2; ctx.stroke(); }
      add(-hw * 0.58, y, hw * 0.6, 45, 0.8); add(hw * 0.58, y, hw * 0.6, 45, 0.8); add(0, y + 4, hw * 0.85, 26, 0.55);
      break;
    }
    case 'rallyRects': {
      const lw = hw * 0.42, lh = 48, lx = hw * 0.65;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, y, lw + 10, lh + 8, 8);
        lens(ctx, s * lx - lw * 0.2, y, lw * 0.52, lh, 5, hot, color, 1);
        lens(ctx, s * lx + lw * 0.25, y, lw * 0.35, lh, 5, hot, color, 2);
        // mud-spec white reverse strip
        ctx.fillStyle = `rgba(255,248,230,${0.75})`; rr(ctx, s * lx - lw * 0.05, y - lh / 2 + 5, lw * 0.16, lh - 10, 3); ctx.fill();
        add(s * lx, y, lw * 1.05, lh * 1.1);
      }
      break;
    }
    case 'tripleBar': {
      const lw = hw * 0.42, lh = 46, lx = hw * 0.65;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, y, lw + 12, lh + 10, 7);
        lens(ctx, s * lx, y, lw, lh, 4, hot, color, 3);
        lens(ctx, s * lx - s * lw * 0.43, y, lw * 0.12, lh - 8, 3, hot * 0.35, '#ffb13a', 1);
        ctx.strokeStyle = 'rgba(255,255,255,0.2)'; ctx.lineWidth = 2; ctx.strokeRect(s * lx - lw / 2 + 2, y - lh / 2 + 2, lw - 4, lh - 4);
        add(s * lx, y, lw * 1.0, lh * 1.2);
      }
      break;
    }
    case 'tripleRound': {
      const base = hw * 0.52, cy = y + 2;
      sidePanel(0, cy, hw * 1.86, 50, 8);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
          const cx = s * (hw * 0.34 + i * hw * 0.25), r = i === 2 ? 16 : 18;
          ellipse(ctx, cx, cy, r + 4, r + 4); ctx.fillStyle = '#c9c6b8'; ctx.fill();
          ellipse(ctx, cx, cy, r + 2, r + 2); ctx.fillStyle = '#16171b'; ctx.fill();
          const g = ctx.createRadialGradient(cx - 4, cy - 5, 1, cx, cy, r);
          g.addColorStop(0, mix(color, '#ffffff', 0.6 + hot * 0.2)); g.addColorStop(0.5, color); g.addColorStop(1, mix(color, '#2a0005', 0.65));
          ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 10 + hot * 20; ellipse(ctx, cx, cy, r, r); ctx.fillStyle = g; ctx.fill(); ctx.restore();
          ctx.strokeStyle = `rgba(255,${170 + hot * 60},170,${0.4 + hot * 0.3})`; ctx.lineWidth = 2; ellipse(ctx, cx, cy, r * 0.64, r * 0.64); ctx.stroke();
          add(cx, cy, r * 2.1, r * 2.1);
        }
      }
      void base;
      break;
    }
    case 'claw': {
      sidePanel(0, y, hw * 1.84, 50, 9);
      for (const s of [-1, 1]) {
        const x1 = s * hw * 0.28, x2 = s * hw * 0.8;
        ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round';
        ctx.shadowColor = color; ctx.shadowBlur = 16 + hot * 20;
        ctx.strokeStyle = color; ctx.lineWidth = 10;
        ctx.beginPath(); ctx.moveTo(x1, y - 9); ctx.lineTo(x2, y - 9); ctx.lineTo(x2, y + 15); ctx.stroke();
        ctx.strokeStyle = mix(color, '#ff9a9a', 0.45); ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(x1 + 4, y - 10); ctx.lineTo(x2, y - 10); ctx.stroke();
        ctx.restore();
        ctx.fillStyle = '#ffb03a'; rr(ctx, s * hw * 0.42 - 10, y + 7, 20, 7, 3); ctx.fill();
        add(s * hw * 0.58, y - 5, hw * 0.45, 40);
      }
      break;
    }
    case 'verticalShort': {
      const lx = hw * 0.83, lw = 24, cy = p.topY + 64, lh = 78;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, cy, lw + 8, lh + 8, 6);
        lens(ctx, s * lx, cy - lh * 0.26, lw, lh * 0.36, 4, hot, color, 2);
        lens(ctx, s * lx, cy + lh * 0.12, lw, lh * 0.24, 4, hot * 0.8, color, 1);
        lens(ctx, s * lx, cy + lh * 0.37, lw, lh * 0.14, 3, hot * 0.3, '#ffb13a', 1);
        add(s * lx, cy, lw * 1.7, lh * 0.75);
      }
      break;
    }
    case 'exoticBar': {
      sidePanel(0, y, hw * 1.84, 46, 8);
      // black mesh dots
      ctx.fillStyle = 'rgba(255,255,255,0.06)';
      for (let i = -9; i <= 9; i++) for (let j = 0; j < 3; j++) { ellipse(ctx, i * hw * 0.098, y + 15 + j * 7, 3, 1.6); ctx.fill(); }
      ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = 18 + hot * 22; ctx.strokeStyle = color; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(-hw * 0.84, y - 12); ctx.lineTo(hw * 0.84, y - 12); ctx.stroke();
      ctx.lineWidth = 7;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * hw * 0.8, y - 12); ctx.lineTo(s * hw * 0.8, y + 4); ctx.lineTo(s * hw * 0.62, y + 16); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(s * hw * 0.44, y - 12); ctx.lineTo(s * hw * 0.44, y + 8); ctx.stroke();
      }
      ctx.strokeStyle = `rgba(255,${220 + hot * 30},${220 + hot * 30},${0.65 + hot * 0.3})`; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(-hw * 0.82, y - 13); ctx.lineTo(hw * 0.82, y - 13); ctx.stroke();
      ctx.restore();
      add(0, y - 4, hw * 0.95, 38, 0.75); add(-hw * 0.8, y + 2, 50, 46, 0.7); add(hw * 0.8, y + 2, 50, 46, 0.7);
      break;
    }
    case 'saloonVertical': {
      const lx = hw * 0.82, lw = 32, cy = p.topY + 70, lh = 94;
      // chrome strip
      const cg = ctx.createLinearGradient(0, y - 3, 0, y + 6); cg.addColorStop(0, '#f6f3e7'); cg.addColorStop(0.5, '#9c9b90'); cg.addColorStop(1, '#e4e0d0');
      ctx.fillStyle = cg; rr(ctx, -hw * 0.72, y - 2, hw * 1.44, 7, 3); ctx.fill();
      for (const s of [-1, 1]) {
        ellipse(ctx, s * lx, cy, 23, 52); ctx.fillStyle = '#d7d1bf'; ctx.fill(); rr(ctx, s * lx - 19, cy - 48, 38, 96, 8); ctx.fill();
        rr(ctx, s * lx - 15, cy - 44, 30, 88, 5); ctx.fillStyle = housing; ctx.fill();
        lens(ctx, s * lx, cy - 28, 28, 30, 4, hot, color, 1);
        lens(ctx, s * lx, cy + 3, 28, 30, 4, hot, color, 2);
        lens(ctx, s * lx, cy + 32, 28, 16, 3, hot * 0.35, '#ffb13a', 1);
        add(s * lx, cy, 60, 80);
      }
      break;
    }
    case 'pickupLamp': {
      const lx = hw * 0.82, lw = 34, cy = p.topY + 68, lh = 100;
      for (const s of [-1, 1]) {
        sidePanel(s * lx, cy, lw + 8, lh + 8, 6);
        lens(ctx, s * lx, cy - lh * 0.3, lw - 2, lh * 0.34, 4, hot, color, 2);
        ctx.fillStyle = '#f4f0e6'; rr(ctx, s * lx - (lw - 4) / 2, cy + lh * 0.02, lw - 4, lh * 0.16, 3); ctx.fill();
        lens(ctx, s * lx, cy + lh * 0.25, lw - 2, lh * 0.24, 4, hot * 0.9, color, 1);
        lens(ctx, s * lx, cy + lh * 0.41, lw - 2, lh * 0.1, 3, hot * 0.3, '#ffb13a', 1);
        add(s * lx, cy, 62, 88);
      }
      break;
    }
    default:
      break;
  }
  void sweep;
  return glow;
}

function drawGlow(ctx, glows, hot, t) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const g of glows) {
    const flick = 0.92 + 0.08 * Math.sin(t * 17 + g.x);
    const alpha = (0.14 + hot * 0.46) * g.strength * flick;
    const rg = ctx.createRadialGradient(g.x, g.y, 1, g.x, g.y, Math.max(g.rx, g.ry) * 1.35);
    rg.addColorStop(0, `rgba(255,60,68,${alpha})`);
    rg.addColorStop(0.45, `rgba(255,28,48,${alpha * 0.42})`);
    rg.addColorStop(1, 'rgba(255,20,40,0)');
    ctx.save(); ctx.translate(g.x, g.y); ctx.scale(g.rx / Math.max(g.rx, g.ry) * 1.05, g.ry / Math.max(g.rx, g.ry)); ctx.translate(-g.x, -g.y);
    ctx.fillStyle = rg; ellipse(ctx, g.x, g.y, Math.max(g.rx, g.ry), Math.max(g.rx, g.ry) * 1.05, 0); ctx.fill(); ctx.restore();
  }
  ctx.restore();
}

function drawExhaust(ctx, p, engine, hot, t, flames) {
  const tips = exhaustTips(engine.exhaust, p.w, p.exhaustY);
  for (let i = 0; i < tips.length; i++) {
    const tip = tips[i], r = tip.r, x = tip.x, y = tip.y;
    // pipe shadow
    ellipse(ctx, x, y + 2, r + 4, r * 0.9 + 3); ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fill();
    // outer metallic tip
    const g = ctx.createLinearGradient(x - r, y - r, x + r, y + r);
    g.addColorStop(0, '#f1f3f8'); g.addColorStop(0.3, '#9ba1ad'); g.addColorStop(0.55, '#3c4049'); g.addColorStop(0.8, '#c9ced8'); g.addColorStop(1, '#5a5f69');
    ellipse(ctx, x, y, r, r * 0.88); ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(5,6,9,0.8)'; ctx.lineWidth = 2; ctx.stroke();
    ellipse(ctx, x, y + 0.5, r * 0.78, r * 0.68); ctx.fillStyle = '#050608'; ctx.fill();
    // blued titanium inner ring
    ellipse(ctx, x, y + 0.5, r * 0.62, r * 0.53); ctx.fillStyle = engine.induction === 'na' ? '#0c0a09' : '#0b0d17'; ctx.fill();
    if (flames > 0.01) {
      const fl = (0.6 + 0.4 * Math.sin(t * 53 + i * 2.1)) * flames;
      const len = r * (1.5 + 3.2 * fl);
      const fg = ctx.createLinearGradient(x, y, x, y + len);
      fg.addColorStop(0, 'rgba(150,220,255,0.95)'); fg.addColorStop(0.3, 'rgba(255,190,80,0.95)'); fg.addColorStop(0.72, 'rgba(255,90,24,0.8)'); fg.addColorStop(1, 'rgba(255,50,0,0)');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      ctx.shadowColor = '#ff7b1c'; ctx.shadowBlur = 24 * fl; ctx.fillStyle = fg;
      ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.quadraticCurveTo(x - r * 0.85, y + len * 0.55, x + Math.sin(t * 37 + i) * r * 0.2, y + len);
      ctx.quadraticCurveTo(x + r * 0.85, y + len * 0.55, x + r * 0.6, y); ctx.closePath(); ctx.fill();
      // blue core
      ctx.fillStyle = 'rgba(140,210,255,0.85)'; ctx.beginPath(); ctx.ellipse(x, y + r * 0.55, r * 0.34, r * 0.5, 0, 0, TAU); ctx.fill();
      ctx.restore();
    }
  }
  return tips;
}

function drawWing(ctx, p, c, hot, opts) {
  const hw = p.w / 2, wingY = p.topY - p.wingRise, ww = p.w * p.wingW;
  const addBrake = (x, y, w, h) => {
    ctx.save(); ctx.shadowColor = '#ff2038'; ctx.shadowBlur = 10 + hot * 20; ctx.fillStyle = hot > 0.3 ? '#ff5865' : '#a81728';
    rr(ctx, x - w / 2, y - h / 2, w, h, 2); ctx.fill(); ctx.restore();
  };
  if (p.wing === 'gt' || p.wing === 'rally') {
    // struts
    for (const s of [-1, 1]) {
      const sx = s * ww * 0.26;
      ctx.fillStyle = '#0d0f14';
      ctx.beginPath(); ctx.moveTo(sx - 6, p.topY + 8); ctx.lineTo(sx + 6, p.topY + 8); ctx.lineTo(sx + 4, wingY + 4); ctx.lineTo(sx - 4, wingY + 4); ctx.closePath(); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.12)'; ctx.fillRect(sx - 4, p.topY + 8, 2, wingY - p.topY);
    }
    // blade
    const bladeC = p.style === 'rotaryB' ? '#17191f' : (p.wing === 'rally' ? c.accent : mix(c.paint, '#111318', 0.45));
    const bg = ctx.createLinearGradient(0, wingY - 15, 0, wingY + 17);
    bg.addColorStop(0, mix(bladeC, '#ffffff', 0.34)); bg.addColorStop(0.33, bladeC); bg.addColorStop(0.75, mix(bladeC, '#000000', 0.4)); bg.addColorStop(1, '#0a0c10');
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 6;
    ctx.beginPath(); ctx.moveTo(-ww / 2, wingY - 12); ctx.quadraticCurveTo(0, wingY - 20, ww / 2, wingY - 12); ctx.lineTo(ww / 2, wingY + 9); ctx.quadraticCurveTo(0, wingY + 2, -ww / 2, wingY + 9); ctx.closePath();
    ctx.fillStyle = bg; ctx.fill(); ctx.restore();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
    // endplates
    for (const s of [-1, 1]) {
      const ex = s * ww / 2;
      const eg = ctx.createLinearGradient(0, wingY - 28, 0, wingY + 24);
      eg.addColorStop(0, p.wing === 'rally' ? c.light : '#3a3e48'); eg.addColorStop(1, p.wing === 'rally' ? c.paint : '#0d0f14');
      rr(ctx, ex - (s > 0 ? 8 : 0), wingY - 28, 8 + 8, 52, 4); ctx.fillStyle = eg; ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 1.5; ctx.stroke();
    }
    if (p.wing === 'rally') { addBrake(-ww * 0.3, wingY - 2, 26, 5); addBrake(ww * 0.3, wingY - 2, 26, 5); addBrake(0, wingY - 2, 38, 5); }
    else addBrake(0, wingY - 3, 52, 5);
    if (p.wing === 'rally') {
      // roof scoop / vent
      const vg = ctx.createLinearGradient(0, p.roofTop - 18, 0, p.roofTop + 2); vg.addColorStop(0, mix(c.paint, '#ffffff', 0.25)); vg.addColorStop(1, c.deep);
      rr(ctx, -30, p.roofTop - 17, 60, 22, 8); ctx.fillStyle = vg; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.4)'; ctx.lineWidth = 2; ctx.stroke();
      rr(ctx, -18, p.roofTop - 9, 36, 8, 4); ctx.fillStyle = '#06070a'; ctx.fill();
    }
  } else if (p.wing === 'duck') {
    const dy = p.topY;
    const g = ctx.createLinearGradient(0, dy - 22, 0, dy + 8);
    g.addColorStop(0, c.light); g.addColorStop(0.4, c.paint); g.addColorStop(1, c.deep);
    ctx.beginPath(); ctx.moveTo(-hw * 0.84, dy + 4); ctx.quadraticCurveTo(-hw * 0.5, dy - 8, -hw * 0.3, dy - 18);
    ctx.quadraticCurveTo(0, dy - 25, hw * 0.3, dy - 18); ctx.quadraticCurveTo(hw * 0.5, dy - 8, hw * 0.84, dy + 4);
    ctx.lineTo(hw * 0.8, dy + 12); ctx.lineTo(-hw * 0.8, dy + 12); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(-hw * 0.5, dy - 10); ctx.quadraticCurveTo(0, dy - 21, hw * 0.5, dy - 10); ctx.stroke();
    addBrake(0, dy - 4, 40, 4);
  } else if (p.wing === 'lip') {
    const dy = p.topY;
    const g = ctx.createLinearGradient(0, dy - 14, 0, dy + 8);
    g.addColorStop(0, mix(c.deep, '#000000', 0.25)); g.addColorStop(1, c.deep);
    ctx.beginPath(); ctx.moveTo(-hw * 0.7, dy + 4); ctx.quadraticCurveTo(0, dy - 15, hw * 0.7, dy + 4); ctx.lineTo(hw * 0.68, dy + 10); ctx.lineTo(-hw * 0.68, dy + 10); ctx.closePath();
    ctx.fillStyle = g; ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-hw * 0.62, dy + 2); ctx.quadraticCurveTo(0, dy - 12, hw * 0.62, dy + 2); ctx.stroke();
    addBrake(0, dy + 1, 34, 3);
  } else if (p.wing === 'active') {
    const dy = p.topY - 4;
    const g = ctx.createLinearGradient(0, dy - 12, 0, dy + 6); g.addColorStop(0, '#2b2e36'); g.addColorStop(1, '#07080b');
    rr(ctx, -hw * 0.62, dy - 7, hw * 1.24, 12, 5); ctx.fillStyle = g; ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(-hw * 0.55, dy - 5, hw * 1.1, 1.5);
  } else if (p.wing === 'roof') {
    const ry = p.roofTop - 4, rw = p.roofTopW + 16;
    const g = ctx.createLinearGradient(0, ry - 10, 0, ry + 8); g.addColorStop(0, c.light); g.addColorStop(1, c.paint);
    ctx.beginPath(); ctx.moveTo(-rw / 2, ry + 8); ctx.quadraticCurveTo(-rw / 2 + 6, ry - 10, 0, ry - 11); ctx.quadraticCurveTo(rw / 2 - 6, ry - 10, rw / 2, ry + 8); ctx.lineTo(rw / 2 - 8, ry + 16); ctx.lineTo(-rw / 2 + 8, ry + 16); ctx.closePath();
    ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = 'rgba(0,0,0,0.3)'; ctx.lineWidth = 2; ctx.stroke();
    addBrake(0, ry + 8, 24, 4);
  } else if (p.wing === 'rollbar') {
    // sport bar behind cab with LEDs
    const ry = p.topY - 98, rw = ww;
    ctx.save(); ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4;
    const g = ctx.createLinearGradient(0, ry - 10, 0, ry + 10); g.addColorStop(0, '#40454f'); g.addColorStop(0.5, '#14161b'); g.addColorStop(1, '#060709');
    rr(ctx, -rw / 2, ry - 7, rw, 14, 6); ctx.fillStyle = g; ctx.fill(); ctx.restore();
    for (const s of [-1, 1]) { ctx.fillStyle = '#101217'; rr(ctx, s * rw * 0.32 - 7, p.topY - 14, 14, 100, 4); ctx.fill(); ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(s * rw * 0.32 - 5, p.topY - 10, 3, 92); }
    for (let i = -2; i <= 2; i++) {
      const lx = i * rw * 0.16;
      ctx.save(); ctx.shadowColor = '#fff3c9'; ctx.shadowBlur = 12; ellipse(ctx, lx, ry - 2, 9, 9); ctx.fillStyle = '#fff5d8'; ctx.fill(); ctx.restore();
      ellipse(ctx, lx, ry - 2, 9, 9); ctx.strokeStyle = '#22252c'; ctx.lineWidth = 3; ctx.stroke();
    }
  }
}

// ---------------------------------------------------------------------------
// Main renderer
// ---------------------------------------------------------------------------
export function drawCarRear(ctx, build, opts = {}) {
  const car = build.car, engine = build.engine, c = car.colors, p = getProfile(car.style);
  p.style = car.style;
  const t = opts.time ?? 0;
  const hot = clamp(opts.brake ?? 0, 0, 1);
  const flames = clamp(opts.flames ?? 0, 0, 1.3);
  const squash = opts.squat ?? 0;
  const roll = opts.roll ?? 0;
  const hw = p.w / 2;
  const totalHalf = hw + p.flare + p.tireW * 0.2;

  ctx.save();
  if (opts.x !== undefined || opts.y !== undefined) ctx.translate(opts.x || 0, opts.y || 0);
  if (opts.scale) ctx.scale(opts.scale, opts.scale);
  if (opts.rotate) ctx.rotate(opts.rotate);

  // ---- soft contact shadow ------------------------------------------------
  if (opts.shadow !== false) {
    ctx.save();
    ctx.translate(0, 8);
    ctx.scale(1, 0.24 + (opts.shadowStretch || 0));
    const sg = ctx.createRadialGradient(0, 0, totalHalf * 0.2, 0, 0, totalHalf * 1.22);
    sg.addColorStop(0, 'rgba(0,0,0,0.86)'); sg.addColorStop(0.55, 'rgba(0,0,0,0.5)'); sg.addColorStop(1, 'rgba(0,0,0,0)');
    ellipse(ctx, 0, 0, totalHalf * 1.25, totalHalf * 1.25); ctx.fillStyle = sg; ctx.fill();
    ctx.restore();
  }

  // ---- rear tyres ---------------------------------------------------------
  const tireX = s => s * (hw - p.tireW * (p.tireOut ?? 0.22) + p.flare * 0.62);
  wheel(ctx, tireX(-1), p, c, -1);
  wheel(ctx, tireX(1), p, c, 1);
  if (p.mudflaps) {
    for (const s of [-1, 1]) {
      const x = s * (hw - p.tireW * 0.18 + p.flare * 0.62 + p.tireW * 0.36);
      ctx.fillStyle = '#07080b'; rr(ctx, s > 0 ? x - 13 : x, -p.tireH * 0.52, 13, p.tireH * 0.52 + 10, 4); ctx.fill();
      ctx.fillStyle = c.accent; ctx.fillRect(s > 0 ? x - 10 : x + 2, -p.tireH * 0.24, 8, 5);
    }
  }
  // rear axle / differential hint
  ctx.fillStyle = '#08090c'; ctx.fillRect(-tireX(-1), -p.tireH * 0.5, tireX(-1) * 2, 13);

  // ---- sprung body --------------------------------------------------------
  ctx.save();
  ctx.translate(0, 26 + squash);
  ctx.rotate(roll);
  ctx.translate(0, -26);

  // flared haunches (behind main body)
  for (const s of [-1, 1]) {
    const fx = s * (hw - 12);
    const fg = ctx.createLinearGradient(0, p.topY + 20, 0, p.bodyBottom);
    fg.addColorStop(0, c.light); fg.addColorStop(0.35, c.paint); fg.addColorStop(1, c.deep);
    ctx.beginPath(); ctx.ellipse(fx, -p.tireH * 0.68, 58 + p.flare, p.tireH * 0.95, s * 0.05, 0, TAU);
    ctx.fillStyle = fg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.28)'; ctx.lineWidth = 2.5; ctx.stroke();
    // arch shadow line
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(fx, -p.tireH * 0.68, 50 + p.flare * 0.7, p.tireH * 0.86, 0, Math.PI * 1.04, Math.PI * 1.96); ctx.stroke();
  }

  // lower valance / diffuser
  if (p.bumperStyle === 'chrome') {
    const cg = ctx.createLinearGradient(0, p.bodyBottom - 6, 0, -34);
    cg.addColorStop(0, '#faf8ec'); cg.addColorStop(0.25, '#b9b7ab'); cg.addColorStop(0.6, '#6b6a63'); cg.addColorStop(1, '#cfccbd');
    rr(ctx, -hw * 0.94, p.bodyBottom - 8, hw * 1.88, 32, 9); ctx.fillStyle = cg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.55)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.45)'; rr(ctx, -hw * 0.88, p.bodyBottom - 5, hw * 1.76, 4, 2); ctx.fill();
  } else {
    const dg = ctx.createLinearGradient(0, p.bodyBottom - 10, 0, -32);
    dg.addColorStop(0, p.bumperStyle === 'plastic' ? '#2a2d35' : '#1a1d25'); dg.addColorStop(1, '#06070a');
    rr(ctx, -hw * 0.93, p.bodyBottom - 8, hw * 1.86, 32, 11); ctx.fillStyle = dg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.6)'; ctx.lineWidth = 2; ctx.stroke();
    // diffuser fins
    const finCount = p.diffuser ? (car.style === 'exotic' ? 7 : 5) : 0;
    const finW = hw * (p.diffuser ? 0.56 : 0.4);
    for (let i = 0; i < finCount; i++) {
      const fx = -finW + (i / (finCount - 1)) * finW * 2;
      ctx.fillStyle = 'rgba(120,130,150,0.26)'; ctx.fillRect(fx - 2, p.bodyBottom - 4, 4, 24);
      ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(fx + 2, p.bodyBottom - 2, 3, 20);
    }
  }

  // main shell
  bodyPath(ctx, p.w, p.bodyBottom, p.topY);
  ctx.fillStyle = paintGradient(ctx, p.topY, p.bodyBottom, c); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 3; ctx.stroke();

  // clipped paint detailing (side shading, stripes, lower two-tone)
  ctx.save(); bodyPath(ctx, p.w, p.bodyBottom, p.topY); ctx.clip();
  const sideShade = ctx.createLinearGradient(-hw, 0, hw, 0);
  sideShade.addColorStop(0, 'rgba(0,0,0,0.5)'); sideShade.addColorStop(0.14, 'rgba(0,0,0,0.08)'); sideShade.addColorStop(0.45, 'rgba(255,255,255,0.1)');
  sideShade.addColorStop(0.62, 'rgba(255,255,255,0)'); sideShade.addColorStop(0.86, 'rgba(0,0,0,0.1)'); sideShade.addColorStop(1, 'rgba(0,0,0,0.55)');
  ctx.fillStyle = sideShade; ctx.fillRect(-hw - 20, p.topY - 10, p.w + 40, Math.abs(p.bodyBottom - p.topY) + 20);
  // shoulder reflection
  const sh = ctx.createLinearGradient(0, p.topY + 4, 0, p.topY + 70);
  sh.addColorStop(0, 'rgba(255,255,255,0.36)'); sh.addColorStop(0.22, 'rgba(255,255,255,0.08)'); sh.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = sh; ctx.fillRect(-hw, p.topY, p.w, 80);
  // stripes
  const stripeC = p.stripeColor || c.stripe;
  if (p.stripes === 'dual') {
    for (const off of [-27, 27]) { ctx.fillStyle = stripeC; ctx.fillRect(off - 13, p.topY - 10, 26, Math.abs(p.bodyBottom - p.topY) + 30); ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(off - 13, p.topY - 10, 4, 300); }
  } else if (p.stripes === 'center') {
    ctx.fillStyle = stripeC; ctx.fillRect(-19, p.topY - 10, 38, Math.abs(p.bodyBottom - p.topY) + 30);
    ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-19, p.topY - 10, 5, 300); ctx.fillRect(15, p.topY - 10, 4, 300);
  } else if (p.stripes === 'offset') {
    ctx.fillStyle = stripeC; ctx.fillRect(-hw, p.bodyBottom - 16, p.w, 24); ctx.fillStyle = c.accent; ctx.fillRect(-hw, p.bodyBottom - 20, p.w, 4);
  }
  if (p.twoTone) {
    ctx.fillStyle = c.stripe; ctx.fillRect(-hw, p.bodyBottom - 58, p.w, 80);
    ctx.fillStyle = 'rgba(255,255,255,0.22)'; ctx.fillRect(-hw, p.bodyBottom - 60, p.w, 3);
  }
  // lower edge highlight
  ctx.fillStyle = 'rgba(255,255,255,0.13)'; ctx.fillRect(-hw, p.bodyBottom - 10, p.w, 3);
  // trunk shut lines
  ctx.strokeStyle = 'rgba(0,0,0,0.25)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(-hw * 0.9, p.topY + 14); ctx.quadraticCurveTo(0, p.topY + 22, hw * 0.9, p.topY + 14); ctx.stroke();
  ctx.restore();

  // thin top edge glint
  ctx.strokeStyle = 'rgba(255,255,255,0.4)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-hw + 44, p.topY + 2); ctx.quadraticCurveTo(0, p.topY - 3, hw - 44, p.topY + 2); ctx.stroke();

  // ---- cabin + rear glass ------------------------------------------------
  const roofC = roofColors(p, c);
  const baseHalf = (p.glassBotW / 2) + p.pillar;
  const topHalf = (p.glassTopW / 2) + p.pillar;
  const baseY = p.roofBase + 6, topYc = p.roofTop;
  // cabin shell
  ctx.beginPath();
  ctx.moveTo(-baseHalf - 6, baseY);
  ctx.quadraticCurveTo(-baseHalf - 6, baseY - 12, -baseHalf, baseY - 14);
  ctx.lineTo(-topHalf - 2, topYc + 14);
  ctx.quadraticCurveTo(-topHalf + 2, topYc, -topHalf + 22, topYc);
  ctx.lineTo(topHalf - 22, topYc);
  ctx.quadraticCurveTo(topHalf - 2, topYc, topHalf + 2, topYc + 14);
  ctx.lineTo(baseHalf, baseY - 14);
  ctx.quadraticCurveTo(baseHalf + 6, baseY - 12, baseHalf + 6, baseY);
  ctx.closePath();
  ctx.fillStyle = paintGradient(ctx, topYc, baseY, roofC); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2.5; ctx.stroke();
  // roof sheen
  ctx.save();
  const rg = ctx.createLinearGradient(0, topYc, 0, topYc + 22);
  rg.addColorStop(0, 'rgba(255,255,255,0.5)'); rg.addColorStop(0.35, 'rgba(255,255,255,0.12)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = rg; rr(ctx, -topHalf + 24, topYc + 1, topHalf * 2 - 48, 16, 8); ctx.fill();
  ctx.restore();

  // glass
  const gTopY = topYc + 15, gBotY = baseY - 13;
  const gTop = p.glassTopW / 2, gBot = p.glassBotW / 2;
  const glassPath = () => {
    ctx.beginPath();
    ctx.moveTo(-gBot, gBotY);
    ctx.quadraticCurveTo(-gBot + 2, gBotY - 8, -gBot + 7, gBotY - 14);
    ctx.lineTo(-gTop - 2, gTopY + 10);
    ctx.quadraticCurveTo(-gTop + 1, gTopY, -gTop + 15, gTopY);
    ctx.lineTo(gTop - 15, gTopY);
    ctx.quadraticCurveTo(gTop - 1, gTopY, gTop + 2, gTopY + 10);
    ctx.lineTo(gBot - 7, gBotY - 14);
    ctx.quadraticCurveTo(gBot - 2, gBotY - 8, gBot, gBotY);
    ctx.closePath();
  };
  // rubber seal
  ctx.save(); glassPath(); ctx.strokeStyle = '#050608'; ctx.lineWidth = 11; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
  glassPath();
  const gg = ctx.createLinearGradient(0, gTopY, gBotY, gBotY);
  // prettier diagonal glass gradient
  const gg2 = ctx.createLinearGradient(-gBot, gTopY, gBot, gBotY);
  gg2.addColorStop(0, '#31466e'); gg2.addColorStop(0.26, '#1a2742'); gg2.addColorStop(0.55, '#0b1220'); gg2.addColorStop(0.8, '#0a0f1a'); gg2.addColorStop(1, '#05070c');
  ctx.fillStyle = gg2; ctx.fill();
  void gg;
  ctx.save(); glassPath(); ctx.clip();
  // glossy reflections
  ctx.fillStyle = 'rgba(160,200,255,0.16)';
  ctx.beginPath(); ctx.moveTo(-gBot * 0.9, gBotY); ctx.lineTo(-gBot * 0.28, gTopY); ctx.lineTo(-gBot * 0.02, gTopY); ctx.lineTo(-gBot * 0.58, gBotY); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(190,220,255,0.1)';
  ctx.beginPath(); ctx.moveTo(-gBot * 0.12, gBotY); ctx.lineTo(gTop * 0.48, gTopY); ctx.lineTo(gTop * 0.64, gTopY); ctx.lineTo(gBot * 0.06, gBotY); ctx.closePath(); ctx.fill();
  // top reflection strip
  const tr = ctx.createLinearGradient(0, gTopY, 0, gTopY + 26); tr.addColorStop(0, 'rgba(190,220,255,0.36)'); tr.addColorStop(1, 'rgba(190,220,255,0)');
  ctx.fillStyle = tr; ctx.fillRect(-gTop, gTopY, gTop * 2, 26);
  // passing light sweep
  const sw = opts.lightSweep;
  if (sw !== undefined && sw !== null && sw > -0.2 && sw < 1.2) {
    const sx = lerp(-gBot - 60, gBot + 60, sw);
    const lg = ctx.createLinearGradient(sx - 60, gTopY, sx + 70, gBotY);
    lg.addColorStop(0, 'rgba(255,240,210,0)'); lg.addColorStop(0.45, 'rgba(255,240,210,0.34)'); lg.addColorStop(0.55, 'rgba(255,255,255,0.5)'); lg.addColorStop(1, 'rgba(255,240,210,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(sx - 34, gTopY - 6); ctx.lineTo(sx + 22, gTopY - 6); ctx.lineTo(sx + 78, gBotY + 6); ctx.lineTo(sx + 22, gBotY + 6); ctx.closePath(); ctx.fill();
  }
  // louvres on supercar glass
  if (p.glassLouvers) {
    ctx.strokeStyle = 'rgba(5,7,10,0.8)'; ctx.lineWidth = 5;
    for (let i = 0; i < 5; i++) { const yy = lerp(gTopY + 12, gBotY - 8, i / 4); ctx.beginPath(); ctx.moveTo(-gBot, yy); ctx.lineTo(gBot, yy); ctx.stroke(); }
    ctx.strokeStyle = 'rgba(255,255,255,0.1)'; ctx.lineWidth = 1.5;
    for (let i = 0; i < 5; i++) { const yy = lerp(gTopY + 12, gBotY - 8, i / 4) - 3; ctx.beginPath(); ctx.moveTo(-gBot, yy); ctx.lineTo(gBot, yy); ctx.stroke(); }
  }
  // rear wiper
  if (p.wiper && !p.glassLouvers) {
    ctx.strokeStyle = '#07090d'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(6, gBotY - 3); ctx.lineTo(6 + gBot * 0.42, gBotY - 34 - (p.roofTop < -330 ? 16 : 0)); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.15)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(8, gBotY - 6); ctx.lineTo(8 + gBot * 0.42, gBotY - 38); ctx.stroke();
  }
  // high-mount brake light
  const hmY = p.glassLouvers ? gBotY - 8 : gTopY + 5;
  ctx.save(); ctx.shadowColor = '#ff2038'; ctx.shadowBlur = 8 + hot * 22; ctx.fillStyle = hot > 0.12 ? '#ff5e68' : '#7d1422';
  rr(ctx, -22, hmY - 2.5, 44, 5, 2.5); ctx.fill(); ctx.restore();
  ctx.restore(); // glass clip

  // mirror hints at shoulder line
  for (const s of [-1, 1]) {
    const mx = s * (hw - 6), my = p.topY + 20;
    const mg = ctx.createLinearGradient(0, my - 12, 0, my + 10); mg.addColorStop(0, c.light); mg.addColorStop(0.5, c.paint); mg.addColorStop(1, c.deep);
    rr(ctx, s > 0 ? mx - 10 : mx - 24, my - 11, 34, 20, 8); ctx.fillStyle = mg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 2; ctx.stroke();
  }

  // ---- wings, spoilers & roof furniture ----------------------------------
  drawWing(ctx, p, c, hot, opts);
  if (p.roofRack) {
    const ry = p.roofTop - 14, rw = p.roofTopW + 8;
    ctx.strokeStyle = '#30343d'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    rr(ctx, -rw / 2, ry - 8, rw, 18, 8); ctx.stroke();
    ctx.strokeStyle = '#14161b'; ctx.lineWidth = 4;
    for (const x of [-rw * 0.3, -rw * 0.1, rw * 0.1, rw * 0.3]) { ctx.beginPath(); ctx.moveTo(x, ry - 8); ctx.lineTo(x, ry + 10); ctx.stroke(); }
    // roof box silhouette
    const bx = -rw * 0.18, by = ry - 40;
    const bg = ctx.createLinearGradient(0, by, 0, by + 32); bg.addColorStop(0, '#687082'); bg.addColorStop(0.5, '#2a2f3b'); bg.addColorStop(1, '#11141b');
    ctx.beginPath(); ctx.moveTo(bx, by + 22); ctx.quadraticCurveTo(bx + 12, by, bx + 46, by); ctx.lineTo(bx + 88, by); ctx.quadraticCurveTo(bx + 102, by + 3, bx + 104, by + 22); ctx.closePath(); ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,0.5)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.25)'; ctx.fillRect(bx + 16, by + 4, 70, 2);
  }
  if (p.sideSkirts && opts.showSkirts !== false) {
    for (const s of [-1, 1]) {
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      rr(ctx, s > 0 ? hw * 0.86 : -hw * 0.86 - 20, p.bodyBottom - 18, 20, 44, 6); ctx.fill();
    }
  }
  if (p.towHook) {
    const tx = -hw * 0.38, ty = p.bodyBottom + 6;
    ctx.strokeStyle = '#e63946'; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty - 10); ctx.lineTo(tx, ty + 14); ctx.stroke();
    ctx.beginPath(); ctx.arc(tx, ty + 14, 7, 0, TAU); ctx.stroke();
  }
  if (p.antenna) {
    ctx.strokeStyle = '#0a0b0f'; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(hw * 0.3, p.roofTop + 2); ctx.lineTo(hw * 0.36, p.roofTop - 44); ctx.stroke();
    ctx.fillStyle = c.accent; ellipse(ctx, hw * 0.37, p.roofTop - 47, 4, 6); ctx.fill();
  }

  // ---- exhaust + diffuser pipes ------------------------------------------
  drawExhaust(ctx, p, engine, hot, t, flames);

  // ---- tail lamps --------------------------------------------------------
  const lampColor = opts.lampColor || '#ff2638';
  const glows = drawTailLamps(ctx, p, c, lampColor, hot, opts.lightSweep);

  // rear fog / reflectors
  if (p.rearFog) {
    ctx.fillStyle = hot > 0.2 ? '#ff4b5b' : '#8c1422'; rr(ctx, -hw * 0.14 - 9, p.bodyBottom + 8, 18, 7, 3); ctx.fill();
  }
  for (const s of [-1, 1]) {
    const rx = s * hw * 0.5, ry = p.bodyBottom + 14;
    ctx.fillStyle = 'rgba(255,52,64,0.75)'; rr(ctx, rx - 13, ry - 3, 26, 6, 3); ctx.fill();
  }

  // ---- plate + badge ------------------------------------------------------
  const plateY = p.plateY;
  const pw = 114, ph = 32;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.55)'; ctx.shadowBlur = 7; ctx.shadowOffsetY = 3;
  rr(ctx, -pw / 2 - 3, plateY - ph / 2 - 3, pw + 6, ph + 6, 6); ctx.fillStyle = '#0b0c11'; ctx.fill();
  ctx.restore();
  const pg = ctx.createLinearGradient(0, plateY - ph / 2, 0, plateY + ph / 2);
  pg.addColorStop(0, '#fbfaf2'); pg.addColorStop(0.55, '#e9e5d5'); pg.addColorStop(1, '#c9c4b3');
  rr(ctx, -pw / 2, plateY - ph / 2, pw, ph, 4); ctx.fillStyle = pg; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.35)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#1e2b55'; ctx.fillRect(-pw / 2 + 3, plateY - ph / 2 + 3, 5, ph - 6);
  ctx.fillStyle = '#10131d'; ctx.font = '900 17px "Arial Narrow", "Roboto Condensed", Arial, sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let plateText = String(opts.plateText || car.plate || 'FULL GAS').toUpperCase();
  if (opts.plateText === undefined && build.isSwap) plateText = (car.plate.slice(0, 4) + ' ' + engine.badge).slice(0, 10).toUpperCase();
  ctx.fillText(plateText, 2, plateY + 1.5, pw - 16);
  // model badge
  ctx.font = '800 14px "Arial Narrow", Arial, sans-serif'; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = 'rgba(235,240,250,0.8)';
  const badgeText = engine.badge || car.badge;
  ctx.fillText(badgeText, hw * 0.86, p.topY + 26, 90);
  ctx.fillStyle = 'rgba(255,255,255,0.18)'; rr(ctx, -hw * 0.56, p.topY + 18, 42, 5, 2.5); ctx.fill();

  // ---- additive lighting passes ------------------------------------------
  drawGlow(ctx, glows, hot, t);

  // brake flare wash across bumper
  if (hot > 0.05) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const bg = ctx.createRadialGradient(0, p.topY + 50, 10, 0, p.topY + 50, p.w * 0.66);
    bg.addColorStop(0, `rgba(255,40,50,${0.16 * hot})`); bg.addColorStop(0.6, `rgba(255,30,40,${0.08 * hot})`); bg.addColorStop(1, 'rgba(255,0,0,0)');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, p.topY + 55, p.w * 0.7, 140, 0, 0, TAU); ctx.fill();
    ctx.restore();
  }
  // overhead moving light sweep on paint
  const sw2 = opts.lightSweep;
  if (sw2 !== undefined && sw2 !== null && sw2 > -0.1 && sw2 < 1.1) {
    ctx.save(); bodyPath(ctx, p.w, p.bodyBottom, p.topY); ctx.clip();
    const sx = lerp(-hw - 60, hw + 60, sw2);
    const lg = ctx.createLinearGradient(sx - 55, p.topY, sx + 65, p.bodyBottom);
    lg.addColorStop(0, 'rgba(255,238,204,0)'); lg.addColorStop(0.42, 'rgba(255,238,204,0.14)'); lg.addColorStop(0.52, 'rgba(255,250,238,0.24)'); lg.addColorStop(1, 'rgba(255,238,204,0)');
    ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(sx - 40, p.topY - 10); ctx.lineTo(sx + 16, p.topY - 10); ctx.lineTo(sx + 92, p.bodyBottom + 10); ctx.lineTo(sx + 36, p.bodyBottom + 10); ctx.closePath(); ctx.fill();
    // top edge glint
    ctx.fillStyle = 'rgba(255,244,220,0.28)'; ctx.fillRect(sx - 30, p.topY, 76, 3);
    ctx.restore();
  }
  // accent underglow / rim light
  if (opts.rimLight) {
    ctx.save(); bodyPath(ctx, p.w, p.bodyBottom, p.topY); ctx.clip(); ctx.globalCompositeOperation = 'lighter';
    const col = opts.rimLight === true ? c.accent : opts.rimLight;
    const rg2 = ctx.createLinearGradient(0, p.topY, 0, p.topY + 120); rg2.addColorStop(0, col + '55'); rg2.addColorStop(1, col + '00');
    ctx.fillStyle = rg2; ctx.fillRect(-hw, p.topY, p.w, 130); ctx.restore();
  }

  ctx.restore(); // sprung body
  ctx.restore(); // whole car
}

// ---------------------------------------------------------------------------
// Small helper used by race for exhaust flame positions in screen space.
// ---------------------------------------------------------------------------
export function exhaustOffset(p, build, scale) {
  const tips = exhaustTips(build.engine.exhaust, p.w, p.exhaustY);
  const x = tips.reduce((a, t) => a + t.x, 0) / tips.length;
  return { x: x * scale, y: (p.exhaustY + 10) * scale };
}
