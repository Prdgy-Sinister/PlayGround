// Canvas renderer for the pseudo-3D night racer: themed backdrops, perspective
// road, weather, traffic, rival cars, smoke and the detailed player vehicle.
import { drawCarRear } from './carArt.js';
import { clamp, lerp } from './data.js';

const TAU = Math.PI * 2;

// Deterministic RNG so every player sees the same themed horizon.
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function buildBackdrop(map) {
  const theme = map.theme;
  const seed = [...map.id].reduce((n, c) => n + c.charCodeAt(0) * 31, 7);
  const r = rng(seed);
  const stars = Array.from({ length: 70 }, () => ({ x: r(), y: r() * 0.78, r: 0.5 + r() * 1.4, tw: r() * TAU }));
  const ridges = [];
  for (let layer = 0; layer < 2; layer++) {
    const pts = [];
    const n = 14;
    for (let i = 0; i <= n; i++) {
      const base = 0.18 + layer * 0.1;
      const jitter = layer === 0 ? (r() - 0.35) * 0.3 : (r() - 0.3) * 0.18;
      pts.push([i / n, clamp(base + jitter, 0.05, 0.6)]);
    }
    ridges.push(pts);
  }
  const buildings = [];
  const count = 26;
  for (let i = 0; i < count; i++) {
    const w = 0.025 + r() * 0.06;
    const h = 0.08 + r() * 0.24;
    const lit = [];
    const cols = Math.max(1, Math.floor(w * 90)), rows = Math.max(1, Math.floor(h * 42));
    for (let yy = 0; yy < rows; yy++) for (let xx = 0; xx < cols; xx++) if (r() < 0.42) lit.push([xx / cols, yy / rows]);
    buildings.push({ x: i / count + (r() - 0.5) * 0.02, w, h, lit, tint: r() });
  }
  const pines = [];
  for (let i = 0; i < 44; i++) pines.push({ x: r(), h: 0.1 + r() * 0.22, w: 0.014 + r() * 0.02 });
  const cranes = [];
  for (let i = 0; i < 5; i++) cranes.push({ x: 0.08 + i * 0.21 + (r() - 0.5) * 0.05, h: 0.24 + r() * 0.14, reach: 0.1 + r() * 0.08, flip: r() > 0.5 });
  const containers = [];
  for (let i = 0; i < 12; i++) containers.push({ x: r(), w: 0.035 + r() * 0.04, h: 0.035 + r() * 0.04, hue: r() });
  const cloudSeed = Array.from({ length: 7 }, () => ({ x: r(), y: 0.06 + r() * 0.22, w: 0.16 + r() * 0.22, a: 0.12 + r() * 0.16 }));
  return { theme, stars, ridges, buildings, pines, cranes, containers, cloudSeed, hasMoon: ['touge', 'alpine', 'clear', 'canyon'].includes(theme) || map.weather === 'clear' || map.weather === 'snow' };
}

function skyGradient(ctx, W, horizon, sky) {
  const g = ctx.createLinearGradient(0, 0, 0, horizon + 30);
  g.addColorStop(0, sky[0]); g.addColorStop(0.55, sky[1]); g.addColorStop(1, sky[2]);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, horizon + 34);
}

function drawBackdrop(ctx, W, H, V, R, bd, t) {
  const { map } = R;
  const horizon = V.horizon;
  skyGradient(ctx, W, horizon, map.sky);
  // stars
  for (const s of bd.stars) {
    const a = 0.28 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.4 + s.tw));
    ctx.fillStyle = `rgba(230,240,255,${a})`;
    ctx.beginPath(); ctx.arc(s.x * W, s.y * horizon * 0.86, s.r, 0, TAU); ctx.fill();
  }
  // moon
  if (bd.hasMoon) {
    const mx = W * 0.78, my = horizon * 0.28;
    const mg = ctx.createRadialGradient(mx, my, 2, mx, my, Math.min(W, H) * 0.16);
    mg.addColorStop(0, 'rgba(255,246,214,0.95)'); mg.addColorStop(0.22, 'rgba(255,238,190,0.38)'); mg.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, Math.min(W, H) * 0.16, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(mx, my, Math.min(W, H) * 0.032, 0, TAU); ctx.fill();
  }
  // storm clouds
  if (map.weather === 'storm' || map.weather === 'rain') {
    for (const c of bd.cloudSeed) {
      const x = ((c.x * W + t * 6) % (W * 1.2)) - W * 0.1;
      const g = ctx.createRadialGradient(x, c.y * horizon, 4, x, c.y * horizon, c.w * W * 0.6);
      g.addColorStop(0, `rgba(120,140,180,${c.a})`); g.addColorStop(1, 'rgba(80,100,140,0)');
      ctx.fillStyle = g; ctx.fillRect(x - c.w * W * 0.6, 0, c.w * W * 1.2, horizon * 0.8);
    }
  }
  // parallax offset from curve bend + steering
  const bend = (R.curve.at(R.dist + 16) - R.curve.at(R.dist + 4)) / 12;
  const shift = bend * W * 2.4 + R.steer * W * 0.03 + R.yaw * W * 0.05;
  const tileW = W * 1.7;
  const off = ((shift % tileW) + tileW) % tileW;
  const theme = map.theme;

  ctx.save();
  // distant ridge lines for mountain/canyon themes
  if (['touge', 'alpine', 'canyon', 'drag', 'dragWet'].includes(theme) || map.weather === 'clear') {
    for (let layer = 0; layer < bd.ridges.length; layer++) {
      const ridge = bd.ridges[layer];
      ctx.fillStyle = layer === 0 ? 'rgba(10,16,38,0.85)' : 'rgba(8,12,28,0.94)';
      ctx.beginPath(); ctx.moveTo(0, horizon + 4);
      const step = tileW / (ridge.length - 1);
      for (let rep = -1; rep <= 1; rep++) {
        const baseX = -off + rep * tileW;
        for (let i = 0; i < ridge.length; i++) {
          const x = baseX + i * step;
          ctx.lineTo(x, horizon + 4 - ridge[i][1] * H * (layer ? 0.72 : 0.9));
        }
      }
      ctx.lineTo(W, horizon + 4); ctx.closePath(); ctx.fill();
      if (theme === 'alpine') {
        // snow cap highlights
        ctx.fillStyle = 'rgba(214,232,255,0.22)';
        for (let rep = -1; rep <= 1; rep++) {
          const baseX = -off + rep * tileW;
          for (let i = 1; i < ridge.length - 1; i++) {
            if (ridge[i][1] < ridge[i - 1][1] || ridge[i][1] < ridge[i + 1][1]) continue;
            const x = baseX + i * step, y = horizon + 4 - ridge[i][1] * H * (layer ? 0.72 : 0.9);
            ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 14, y + 18); ctx.lineTo(x + 15, y + 20); ctx.closePath(); ctx.fill();
          }
        }
      }
    }
  }

  // building / prop silhouettes
  const drawBuildings = (color, minH, maxH, litColor) => {
    for (const b of bd.buildings) {
      if (b.h < minH || b.h > maxH) continue;
      const x = b.x * tileW - off;
      for (let rep = -1; rep <= 1; rep++) {
        const bx = x + rep * tileW;
        if (bx > W || bx + b.w * tileW < 0) continue;
        const bw = b.w * tileW, bh = b.h * H * 0.95;
        ctx.fillStyle = color;
        ctx.fillRect(bx, horizon - bh + 4, bw, bh + 8);
        if (b.tint > 0.6) { ctx.fillStyle = 'rgba(255,255,255,0.04)'; ctx.fillRect(bx, horizon - bh + 4, bw, 2); }
        if (litColor && b.lit.length) {
          ctx.fillStyle = litColor;
          for (const [lx, ly] of b.lit) {
            const px = bx + 4 + lx * (bw - 8), py = horizon - bh + 8 + ly * (bh - 14);
            if (px > -4 && px < W) ctx.fillRect(px, py, Math.max(2, bw * 0.07), Math.max(2, bh * 0.03));
          }
        }
      }
    }
  };
  const drawContainers = () => {
    for (const c of bd.containers) {
      const x = c.x * tileW - off;
      for (let rep = -1; rep <= 1; rep++) {
        const bx = x + rep * tileW; if (bx > W + 40 || bx + c.w * tileW < -40) continue;
        ctx.fillStyle = c.hue > 0.66 ? '#243054' : c.hue > 0.33 ? '#3a2a3c' : '#1f3a44';
        ctx.fillRect(bx, horizon - c.h * H + 4, c.w * tileW, c.h * H + 4);
        ctx.fillStyle = 'rgba(255,255,255,0.06)';
        ctx.fillRect(bx + 2, horizon - c.h * H + 7, c.w * tileW - 4, 2);
      }
    }
  };
  const drawCranes = (color, accent) => {
    for (const c of bd.cranes) {
      const x = c.x * tileW - off;
      for (let rep = -1; rep <= 1; rep++) {
        const bx = x + rep * tileW; if (bx < -W * 0.4 || bx > W * 1.4) continue;
        const h = c.h * H, reach = c.reach * tileW * (c.flip ? -1 : 1);
        ctx.strokeStyle = color; ctx.lineWidth = Math.max(3, W * 0.0045); ctx.lineCap = 'butt';
        ctx.beginPath();
        ctx.moveTo(bx, horizon + 6); ctx.lineTo(bx, horizon - h);
        ctx.lineTo(bx + reach, horizon - h + 8);
        ctx.moveTo(bx, horizon - h + 24); ctx.lineTo(bx + reach * 0.7, horizon - h + 8);
        ctx.stroke();
        ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(bx + reach * 0.86, horizon - h + 8); ctx.lineTo(bx + reach * 0.86, horizon - h + 46); ctx.stroke();
        if (accent) {
          ctx.fillStyle = accent; ctx.beginPath(); ctx.arc(bx, horizon - h - 2, 3, 0, TAU); ctx.fill();
          ctx.fillStyle = 'rgba(255,190,90,0.7)'; ctx.fillRect(bx + reach * 0.86 - 4, horizon - h + 46, 8, 3);
        }
      }
    }
  };
  switch (theme) {
    case 'harbor':
      drawBuildings('rgba(6,11,28,0.96)', 0.05, 1, 'rgba(255,214,120,0.5)');
      drawCranes('rgba(8,14,32,0.97)', map.accent);
      // water reflection band
      const wg = ctx.createLinearGradient(0, horizon - 4, 0, horizon + 46);
      wg.addColorStop(0, 'rgba(55,213,255,0.16)'); wg.addColorStop(1, 'rgba(55,213,255,0)');
      ctx.fillStyle = wg; ctx.fillRect(0, horizon - 4, W, 52);
      break;
    case 'docklands':
      drawBuildings('rgba(5,10,18,0.96)', 0.06, 1, 'rgba(55,240,200,0.4)');
      drawContainers();
      drawCranes('rgba(6,12,20,0.97)', '#25f0c0');
      break;
    case 'touge':
    case 'alpine':
      for (const p of bd.pines) {
        const x = p.x * tileW - off;
        for (let rep = -1; rep <= 1; rep++) {
          const bx = x + rep * tileW; if (bx < -30 || bx > W + 30) continue;
          const ph = p.h * H * 0.78, pw = p.w * tileW;
          ctx.fillStyle = theme === 'alpine' ? 'rgba(12,24,44,0.96)' : 'rgba(5,12,22,0.96)';
          for (let k = 0; k < 3; k++) {
            const y = horizon - (ph * (k + 1)) / 3;
            ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx - pw * (1 - k * 0.2), y + ph * 0.42); ctx.lineTo(bx + pw * (1 - k * 0.2), y + ph * 0.42); ctx.closePath(); ctx.fill();
          }
        }
      }
      // chalet / valley lights
      ctx.fillStyle = theme === 'alpine' ? 'rgba(255,220,150,0.75)' : 'rgba(255,190,110,0.5)';
      for (const b of bd.buildings.slice(0, 12)) {
        if (b.tint < 0.55) continue;
        const bx = ((b.x * tileW - off) % tileW + tileW) % tileW;
        if (bx < W) { ctx.fillRect(bx - 30, horizon - 6, 10, 8); ctx.fillRect(bx + 14, horizon - 4, 8, 6); }
      }
      break;
    case 'drag':
    case 'dragWet':
      // grandstands with floodlights
      for (const b of bd.buildings.slice(0, 8)) {
        const bx = ((b.x * tileW - off) % tileW + tileW) % tileW;
        if (bx > W + 80) continue;
        const bw = b.w * tileW * 1.6, bh = (0.1 + b.tint * 0.1) * H;
        ctx.fillStyle = 'rgba(8,12,28,0.95)'; ctx.fillRect(bx - bw / 2, horizon - bh, bw, bh + 4);
        ctx.fillStyle = 'rgba(255,214,120,0.32)';
        for (let row = 0; row < 3; row++) for (let k = 0; k < 7; k++) ctx.fillRect(bx - bw / 2 + 6 + k * (bw - 12) / 7, horizon - bh + 8 + row * (bh / 3.4), Math.max(2, bw * 0.06), 3);
      }
      for (let i = 0; i < 4; i++) {
        const fx = ((i * 0.27 * tileW - off) % tileW + tileW) % tileW;
        const top = horizon - H * 0.28;
        ctx.strokeStyle = 'rgba(8,12,26,0.95)'; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(fx, horizon); ctx.lineTo(fx, top); ctx.stroke();
        const g = ctx.createRadialGradient(fx, top, 2, fx, top, 70);
        g.addColorStop(0, 'rgba(255,244,214,0.65)'); g.addColorStop(1, 'rgba(255,244,214,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx, top, 70, 0, TAU); ctx.fill();
        ctx.fillStyle = '#e9f0ff'; ctx.fillRect(fx - 16, top - 4, 32, 7);
      }
      break;
    case 'canyon':
      // mesas
      for (const b of bd.buildings.slice(0, 12)) {
        const bx = ((b.x * tileW - off) % tileW + tileW) % tileW;
        if (bx > W + 120) continue;
        const bw = b.w * tileW * 1.7, bh = (0.1 + b.tint * 0.15) * H;
        const g = ctx.createLinearGradient(0, horizon - bh, 0, horizon);
        g.addColorStop(0, `rgba(${120 + b.tint * 30},${60 + b.tint * 14},40,0.85)`); g.addColorStop(1, 'rgba(32,18,16,0.95)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(bx - bw / 2, horizon + 4); ctx.lineTo(bx - bw * 0.38, horizon - bh); ctx.lineTo(bx + bw * 0.4, horizon - bh + 4); ctx.lineTo(bx + bw / 2, horizon + 4); ctx.closePath(); ctx.fill();
      }
      // dust haze
      const dg = ctx.createLinearGradient(0, horizon - 50, 0, horizon + 20);
      dg.addColorStop(0, 'rgba(230,150,90,0)'); dg.addColorStop(1, 'rgba(230,150,90,0.16)');
      ctx.fillStyle = dg; ctx.fillRect(0, horizon - 50, W, 72);
      break;
    case 'towyard':
      drawBuildings('rgba(10,14,24,0.96)', 0.04, 1, 'rgba(255,176,56,0.5)');
      drawContainers();
      drawCranes('rgba(12,16,24,0.97)', '#ffb038');
      for (let i = 0; i < 3; i++) {
        const fx = ((i * 0.38 * tileW - off) % tileW + tileW) % tileW;
        const top = horizon - H * 0.2;
        ctx.strokeStyle = 'rgba(12,16,24,0.95)'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(fx, horizon + 2); ctx.lineTo(fx, top); ctx.lineTo(fx + 26, top); ctx.stroke();
        const g = ctx.createRadialGradient(fx + 26, top + 4, 1, fx + 26, top + 4, 42);
        g.addColorStop(0, 'rgba(255,228,160,0.85)'); g.addColorStop(1, 'rgba(255,228,160,0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(fx + 26, top + 4, 42, 0, TAU); ctx.fill();
      }
      break;
    default:
      drawBuildings('rgba(6,11,28,0.96)', 0.05, 1, 'rgba(255,214,120,0.5)');
  }
  ctx.restore();

  // horizon neon haze
  const hg = ctx.createLinearGradient(0, horizon - 20, 0, horizon + 60);
  hg.addColorStop(0, map.accent + '00'); hg.addColorStop(0.35, map.accent + '26'); hg.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = hg; ctx.fillRect(0, horizon - 20, W, 84);
}

function drawGround(ctx, W, H, horizon, map) {
  const g = ctx.createLinearGradient(0, horizon, 0, H);
  g.addColorStop(0, '#0a1020'); g.addColorStop(0.35, '#080c16'); g.addColorStop(1, '#04060c');
  ctx.fillStyle = g; ctx.fillRect(0, horizon, W, H - horizon);
}

// Persistent world-space helper shared with race.js via R.curve.
export function projectPoint(V, R, worldZ, lat) {
  const dz = worldZ - R.dist;
  if (dz <= 0.9) return null;
  const q = Math.pow(clamp((dz - 0.9) / 116, 0, 1), 1 / 2.15);
  const s = 1 - q;
  const pow = Math.pow(s, 1.55);
  const x = V.W / 2 + ((R.curve.at(worldZ) - R.curve.at(R.dist)) + lat - R.x) * V.pxPerMeter * pow;
  const y = V.horizon + (V.H * 1.02 - V.horizon) * Math.pow(s, 1.9);
  return { x, y, s, pow, scale: V.carScale * (0.1 + 0.9 * pow) };
}

function drawRoad(ctx, V, R, t) {
  const { W, H } = V, horizon = V.horizon, map = R.map;
  drawGround(ctx, W, H, horizon, map);
  const half = map.halfWidth;
  const N = 26;
  const edgeColor = map.accent;
  const sx = (z, s, lat) => W / 2 + ((R.curve.at(z) - R.curve.at(R.dist)) + lat - R.x) * V.pxPerMeter * Math.pow(s, 1.55);
  const sy = s => horizon + (H * 1.02 - horizon) * Math.pow(s, 1.9);
  const quad = (z0, s0, z1, s1, latA, latB, fill) => {
    const x0a = sx(z0, s0, latA), x0b = sx(z0, s0, latB), x1a = sx(z1, s1, latA), x1b = sx(z1, s1, latB);
    const y0 = sy(s0), y1 = sy(s1);
    ctx.fillStyle = fill;
    ctx.beginPath(); ctx.moveTo(x0a, y0); ctx.lineTo(x0b, y0); ctx.lineTo(x1b, y1); ctx.lineTo(x1a, y1); ctx.closePath(); ctx.fill();
  };
  const bandA = map.road, bandB = shade(map.road, 1.1);

  // road strips far -> near
  for (let i = N - 1; i >= 0; i--) {
    const q0 = (i + 1) / N, q1 = i / N;
    const z0 = R.dist + 0.9 + 116 * Math.pow(q0, 2.15), z1 = R.dist + 0.9 + 116 * Math.pow(q1, 2.15);
    const s0 = 1 - q0, s1 = 1 - q1;
    const band = Math.floor(z0 / 9) % 2 === 0 ? bandA : bandB;
    quad(z0, s0, z1, s1, -half, half, band);
    // shoulders (curbs)
    const curbA = Math.floor(z0 / 6) % 2 === 0;
    quad(z0, s0, z1, s1, -half - 0.55, -half, curbA ? '#b8c2d8' : edgeColor + 'cc');
    quad(z0, s0, z1, s1, half, half + 0.55, curbA ? '#b8c2d8' : edgeColor + 'cc');
    // outer verge
    quad(z0, s0, z1, s1, -half - 4.2, -half - 0.55, 'rgba(8,13,24,0.94)');
    quad(z0, s0, z1, s1, half + 0.55, half + 4.2, 'rgba(8,13,24,0.94)');
    // solid edge lines
    quad(z0, s0, z1, s1, -half + 0.12, -half + 0.26, 'rgba(235,241,255,0.7)');
    quad(z0, s0, z1, s1, half - 0.26, half - 0.12, 'rgba(235,241,255,0.7)');
    // lane dividers
    if (Math.floor(z1 / 8) % 2 === 0) {
      const lanes = map.lanes || 3;
      for (let l = 1; l < lanes; l++) {
        const lat = -half + (2 * half * l) / lanes;
        quad(z0, s0, z1, s1, lat - 0.09, lat + 0.09, 'rgba(240,244,255,0.58)');
      }
    }
  }

  // finish line + gantry
  const rem = map.distance - R.dist;
  if (rem > -2 && rem < 110) {
    const dz = Math.max(1.2, rem);
    const q = Math.pow(clamp((dz - 0.9) / 116, 0, 1), 1 / 2.15);
    const s = 1 - q;
    const z = R.dist + dz;
    const y = sy(s);
    for (let k = 0; k < 10; k++) {
      const a = -half + (k / 10) * 2 * half, b = -half + ((k + 1) / 10) * 2 * half;
      const xa = sx(z, s, a), xb = sx(z, s, b);
      const wpx = xb - xa;
      ctx.fillStyle = k % 2 === 0 ? '#f2f5ff' : '#151a28';
      ctx.fillRect(xa, y, wpx, Math.max(2, 0.5 * V.pxPerMeter * Math.pow(s, 1.55)));
    }
    // banner posts
    const p1 = sx(z, s, -half - 0.8), p2 = sx(z, s, half + 0.8);
    const gh = Math.max(20, 7.5 * V.pxPerMeter * Math.pow(s, 1.55));
    ctx.strokeStyle = 'rgba(230,236,252,0.8)'; ctx.lineWidth = Math.max(2, 4 * Math.pow(s, 1.3));
    ctx.beginPath(); ctx.moveTo(p1, y); ctx.lineTo(p1, y - gh); ctx.moveTo(p2, y); ctx.lineTo(p2, y - gh); ctx.stroke();
    ctx.fillStyle = '#ffd23f'; ctx.fillRect(p1, y - gh, p2 - p1, Math.max(8, gh * 0.26));
    ctx.fillStyle = '#151a28'; ctx.font = `900 ${Math.max(9, gh * 0.2)}px "Barlow Condensed", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    if (p2 - p1 > 70) ctx.fillText('FINISH', (p1 + p2) / 2, y - gh + gh * 0.13);
  }

  // lamp posts
  const lampBase = Math.floor((R.dist + 8) / 44);
  for (let k = 3; k >= 0; k--) {
    const wz = (lampBase + k) * 44 + 10;
    if (wz <= R.dist + 2) continue;
    const p = projectPoint(V, R, wz, 0);
    if (!p || p.s < 0.05) continue;
    for (const side of [-1, 1]) {
      const lat = side * (half + 1.3);
      const x = W / 2 + ((R.curve.at(wz) - R.curve.at(R.dist)) + lat - R.x) * V.pxPerMeter * p.pow;
      const y = p.y;
      const hpx = 6.5 * V.pxPerMeter * p.pow;
      const arm = -side * 1.15 * V.pxPerMeter * p.pow * 0.5;
      ctx.strokeStyle = 'rgba(10,15,28,0.92)'; ctx.lineWidth = Math.max(1.5, 0.1 * V.pxPerMeter * p.pow);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - hpx); ctx.lineTo(x + arm, y - hpx); ctx.stroke();
      const lx = x + arm, ly = y - hpx + 2;
      const gr = Math.max(12, V.pxPerMeter * p.pow * 2.6);
      const g = ctx.createRadialGradient(lx, ly, 1, lx, ly, gr);
      g.addColorStop(0, map.lamp + 'ee'); g.addColorStop(0.28, map.lamp + '66'); g.addColorStop(1, map.lamp + '00');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(lx, ly, gr, 0, TAU); ctx.fill();
      ctx.fillStyle = '#fff6dc'; ctx.beginPath(); ctx.arc(lx, ly, Math.max(1.5, 3 * p.pow), 0, TAU); ctx.fill();
    }
  }

  // guard rails posts
  for (let k = 0; k < 8; k++) {
    const wz = R.dist + 4 + k * 11;
    const p = projectPoint(V, R, wz, 0);
    if (!p || p.s < 0.08) continue;
    for (const side of [-1, 1]) {
      const lat = side * (half + 0.85);
      const x = W / 2 + ((R.curve.at(wz) - R.curve.at(R.dist)) + lat - R.x) * V.pxPerMeter * p.pow;
      const hpx = Math.max(2, V.pxPerMeter * p.pow * 0.75);
      ctx.fillStyle = k % 2 === 0 ? 'rgba(240,230,190,0.85)' : 'rgba(255,64,88,0.8)';
      ctx.fillRect(x - Math.max(1, hpx * 0.15), p.y - hpx, Math.max(2, hpx * 0.3), hpx);
    }
  }
  void t;
}

function shade(hex, mul) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * mul));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * mul));
  const b = Math.min(255, Math.round((n & 255) * mul));
  return `rgb(${r},${g},${b})`;
}

// Lightweight detailed-enough rear-view car for traffic, rivals and cops.
export function drawSimpleCar(ctx, x, y, scale, colors, opts = {}) {
  const w = 300 * scale, h = 82 * scale;
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = opts.alpha ?? 1;
  // shadow
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.ellipse(0, h * 0.42, w * 0.58, h * 0.5, 0, 0, TAU); ctx.fill();
  // wheels
  ctx.fillStyle = '#06070c';
  ctx.fillRect(-w * 0.53, -h * 0.25, w * 0.14, h * 0.7);
  ctx.fillRect(w * 0.39, -h * 0.25, w * 0.14, h * 0.7);
  // body
  const bg = ctx.createLinearGradient(0, -h * 0.55, 0, h * 0.35);
  bg.addColorStop(0, colors.light || colors.paint); bg.addColorStop(0.35, colors.paint); bg.addColorStop(1, colors.deep);
  ctx.fillStyle = bg;
  roundRect(ctx, -w * 0.46, -h * 0.45, w * 0.92, h * 0.78, Math.max(3, 10 * scale)); ctx.fill();
  // cabin
  ctx.fillStyle = colors.deep;
  roundRect(ctx, -w * 0.33, -h * 0.98, w * 0.66, h * 0.62, Math.max(3, 12 * scale)); ctx.fill();
  // rear glass
  const gl = ctx.createLinearGradient(0, -h * 0.92, 0, -h * 0.45);
  gl.addColorStop(0, 'rgba(120,160,220,0.5)'); gl.addColorStop(1, 'rgba(10,16,32,0.85)');
  ctx.fillStyle = gl;
  roundRect(ctx, -w * 0.27, -h * 0.9, w * 0.54, h * 0.42, Math.max(2, 7 * scale)); ctx.fill();
  // tail lights
  const hot = opts.brake ?? 0.25;
  ctx.save(); ctx.shadowColor = '#ff2638'; ctx.shadowBlur = (8 + hot * 18) * scale * 1.4;
  ctx.fillStyle = hot > 0.4 ? '#ff4058' : '#c41f2f';
  roundRect(ctx, -w * 0.43, -h * 0.24, w * 0.22, h * 0.15, 3 * scale); ctx.fill();
  roundRect(ctx, w * 0.21, -h * 0.24, w * 0.22, h * 0.15, 3 * scale); ctx.fill();
  ctx.restore();
  // plate
  ctx.fillStyle = '#e8e6da'; ctx.fillRect(-w * 0.09, -h * 0.02, w * 0.18, h * 0.13);
  ctx.fillStyle = '#1a2238'; ctx.font = `700 ${Math.max(4, 8 * scale)}px "Arial Narrow", sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  if (w * 0.18 > 18) ctx.fillText(opts.plate || 'GAS', 0, h * 0.045);
  // bumper strip
  ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w * 0.44, h * 0.18, w * 0.88, h * 0.08);
  // police light bar
  if (opts.police) {
    const ph = (opts.flash || 0) % 1;
    ctx.save(); ctx.shadowBlur = 20 * scale * 1.5;
    ctx.shadowColor = ph < 0.5 ? '#ff2c44' : '#2c7dff';
    ctx.fillStyle = ph < 0.5 ? '#ff4058' : '#3b8dff';
    roundRect(ctx, -w * 0.26, -h * 1.06, w * 0.24, h * 0.12, 3 * scale); ctx.fill();
    ctx.fillStyle = ph < 0.5 ? '#3b8dff' : '#ff4058'; ctx.shadowColor = ph < 0.5 ? '#2c7dff' : '#ff2c44';
    roundRect(ctx, w * 0.02, -h * 1.06, w * 0.24, h * 0.12, 3 * scale); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function roundRect(ctx, x, y, w, h, r) {
  r = Math.min(r, Math.abs(w) / 2, Math.abs(h) / 2);
  ctx.beginPath();
  if (ctx.roundRect) { ctx.roundRect(x, y, w, h, r); return; }
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ---------------------------------------------------------------------------
// Main scene draw
// ---------------------------------------------------------------------------
export function drawScene(ctx, V, R, t) {
  const { W, H } = V;
  const bd = R.backdrop || (R.backdrop = buildBackdrop(R.map));
  ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  ctx.save();
  if (R.shake > 0.01) {
    const sh = R.shake * 9;
    ctx.translate((Math.random() - 0.5) * sh, (Math.random() - 0.5) * sh);
  }

  // sky + horizon
  drawBackdrop(ctx, W, H, V, R, bd, t);

  // road
  drawRoad(ctx, V, R, t);

  // traffic cars (far -> near)
  const cars = (R.traffic || []).slice().sort((a, b) => b.z - a.z);
  for (const c of cars) {
    const p = projectPoint(V, R, c.z, c.lat);
    if (!p || p.s < 0.05 || p.y < V.horizon - 4) continue;
    const sc = p.scale * 0.92;
    if (sc < 0.06) continue;
    drawSimpleCar(ctx, p.x, p.y, sc, c.colors, { brake: c.brake || 0.2, plate: c.plate });
  }

  // cops / roadblocks
  for (const c of (R.cops || [])) {
    if (c.dz == null) continue;
    const wz = R.dist + c.dz;
    const p = projectPoint(V, R, wz, c.lat);
    if (!p) continue;
    drawSimpleCar(ctx, p.x, p.y, p.scale * 0.95, COP_COLORS, { brake: 0.8, police: true, flash: (t * 3.4 + c.lat) % 1, plate: 'POLICE' });
  }

  // rival car (drag / rust)
  if (R.rival && R.rival.active) {
    const dz = R.rival.dist - R.dist;
    if (dz > 1.6) {
      const p = projectPoint(V, R, R.rival.dist, R.rival.lane);
      if (p && p.s > 0.05) drawSimpleCar(ctx, p.x, p.y, p.scale * 0.96, R.rival.colors, { brake: 0.2, plate: R.rival.plate, alpha: p.s < 0.2 ? 0.55 : 1 });
    } else if (dz > -26) {
      // alongside / just behind — draw near the bottom corner
      const x = W / 2 + (R.rival.lane - R.x) * V.pxPerMeter * 0.9 + (R.rival.lane > R.x ? 1 : -1) * W * 0.16;
      drawSimpleCar(ctx, x, V.playerY + 26, V.carScale * 0.95, R.rival.colors, { brake: 0.3, plate: R.rival.plate, alpha: clamp(1 - (-dz) / 30, 0.15, 1) });
    }
  }

  // smoke & particles (behind car)
  for (const s of (R.smoke || [])) {
    const a = clamp(s.life / s.max, 0, 1);
    const rad = s.size * (1.6 - a * 0.8);
    const g = ctx.createRadialGradient(s.x, s.y, 1, s.x, s.y, rad);
    g.addColorStop(0, `rgba(215,222,236,${0.36 * a * s.alpha})`); g.addColorStop(0.6, `rgba(160,170,190,${0.18 * a * s.alpha})`); g.addColorStop(1, 'rgba(120,130,150,0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(s.x, s.y, rad, 0, TAU); ctx.fill();
  }
  for (const sp of (R.sparks || [])) {
    const a = clamp(sp.life / sp.max, 0, 1);
    ctx.strokeStyle = `rgba(255,${180 + Math.round(50 * a)},90,${a})`; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(sp.x, sp.y); ctx.lineTo(sp.x - sp.vx * 0.025, sp.y - sp.vy * 0.025); ctx.stroke();
  }

  // weather behind car
  drawWeather(ctx, W, H, V, R, t);

  // player car
  if (R.phase !== 'intro') {
    const px = V.W / 2 + clamp(R.latV * 3.2, -14, 14) + (R.yaw || 0) * 16;
    const bounce = Math.sin(t * 22) * clamp(R.speed / 80, 0, 1) * 0.7;
    const py = V.playerY + bounce - (R.phase === 'countdown' ? 0 : 0);
    const squat = clamp(R.throttle * 3.4 - R.brake * 2.8, -3, 4);
    ctx.save();
    // headlight/underglow pool
    const pool = ctx.createRadialGradient(px, py + 12, 6, px, py + 12, 150 * V.carScale * 2.1);
    pool.addColorStop(0, 'rgba(255,214,120,0.14)'); pool.addColorStop(1, 'rgba(255,214,120,0)');
    ctx.fillStyle = pool; ctx.beginPath(); ctx.ellipse(px, py + 14, 150 * V.carScale * 2.2, 34 * V.carScale * 2.2, 0, 0, TAU); ctx.fill();
    drawCarRear(ctx, R.build, {
      x: px, y: py, scale: V.carScale,
      brake: R.brake > 0.05 || R.ebake > 0.4 ? clamp(0.35 + R.brake * 0.7 + R.ebake * 0.4, 0, 1) : 0.14,
      squat, roll: clamp(R.steer * 0.004 + R.yaw * 0.008, -0.012, 0.012),
      rotate: clamp(R.steer * 0.035 + R.yaw * 0.09, -0.12, 0.12),
      flames: R.flameTimer > 0 ? clamp(R.flameTimer * 4.5, 0.2, 1.25) : 0,
      time: t, shadow: true, plateText: undefined, lightSweep: R.lightSweep
    });
    ctx.restore();
  }

  // speed lines / drift vignette
  const spdFrac = clamp(R.speed / 75, 0, 1);
  if (spdFrac > 0.45) {
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    const n = 14;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * TAU + t * 0.6;
      const r0 = Math.min(W, H) * (0.42 + 0.08 * Math.sin(i * 3.1));
      const r1 = Math.max(W, H) * 0.78;
      ctx.strokeStyle = `rgba(200,225,255,${0.06 + spdFrac * 0.14})`; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(W / 2 + Math.cos(a) * r0, H * 0.52 + Math.sin(a) * r0); ctx.lineTo(W / 2 + Math.cos(a) * r1, H * 0.52 + Math.sin(a) * r1); ctx.stroke();
    }
    ctx.restore();
  }
  if (Math.abs(R.yaw) > 0.2) {
    const vg = ctx.createRadialGradient(W / 2, H * 0.6, Math.min(W, H) * 0.25, W / 2, H * 0.6, Math.max(W, H) * 0.7);
    vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.45)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  }

  // collision flash / damage vignette
  if (R.shake > 0.05 || R.damageFlash > 0.02) {
    const a = clamp(R.damageFlash * 0.5 + R.shake * 0.12, 0, 0.55);
    const rg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.28, W / 2, H / 2, Math.max(W, H) * 0.7);
    rg.addColorStop(0, 'rgba(255,40,60,0)'); rg.addColorStop(1, `rgba(255,40,60,${a})`);
    ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
  }
  // lightning flash
  if (R.weather && R.weather.flash > 0.01) {
    ctx.fillStyle = `rgba(210,235,255,${clamp(R.weather.flash, 0, 1) * 0.34})`;
    ctx.fillRect(0, 0, W, H);
  }
  // top/bottom vignette for HUD legibility
  const topV = ctx.createLinearGradient(0, 0, 0, 96);
  topV.addColorStop(0, 'rgba(3,6,14,0.72)'); topV.addColorStop(1, 'rgba(3,6,14,0)');
  ctx.fillStyle = topV; ctx.fillRect(0, 0, W, 96);
  const botV = ctx.createLinearGradient(0, H - 150, 0, H);
  botV.addColorStop(0, 'rgba(3,6,14,0)'); botV.addColorStop(1, 'rgba(3,6,14,0.72)');
  ctx.fillStyle = botV; ctx.fillRect(0, H - 150, W, 150);
  ctx.restore();
}

const COP_COLORS = { paint: '#e8edf7', deep: '#111827', light: '#ffffff', accent: '#2c7dff' };

function drawWeather(ctx, W, H, V, R, t) {
  const w = R.weather;
  if (!w) return;
  const d = w.drops;
  if (!d || !d.length) return;
  const kind = w.kind;
  if (kind === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    for (const p of d) {
      ctx.globalAlpha = 0.35 + 0.55 * p.a;
      ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * 2.1, 0, TAU); ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else {
    ctx.strokeStyle = kind === 'storm' ? 'rgba(185,220,255,0.36)' : 'rgba(180,215,255,0.28)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    for (const p of d) {
      const x = p.x * W, y = p.y * H;
      ctx.moveTo(x, y); ctx.lineTo(x - p.len * 0.42, y + p.len);
    }
    ctx.stroke();
  }
  void t; void V; void R;
}
