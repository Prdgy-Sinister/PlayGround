// Garage: animated showroom, 15-car roster, 10-category upgrade bench,
// eight-gearbox transmission bench and the twelve-engine swap catalogue.
import { CAR_BY_ID, getCar } from './cars.js';
import { ENGINE_LIST } from './engines.js';
import { GEARBOXES, GEARBOX_BY_ID, maxRpmDrop, gateLayout } from './gearboxes.js';
import { MOD_CATEGORIES, MOD_BY_ID, tierStatChips, MAX_MOD_LEVEL } from './mods.js';
import { MAP_BY_ID, WEATHER_LABEL, getMap, clamp, fmtMoney, fmtNum } from './data.js';
import {
  computeBuild, ensureBuild, buyCar, installSwap, removeSwap, installGearbox,
  buyMod, setTuning, stockEngineFor, topSpeedKmh, onSaved
} from './store.js';
import { drawCarRear } from './carArt.js';
import { engineArt, engineArtFor } from './engineArt.js';
import { ICONS, icon, toast, drawPreview, attachPreviewRev, est0to100, gateDiagram } from './ui.js';
import { audio } from './audio.js';
import { renderDyno, disposeDyno } from './dyno.js';

let ctxRef = null;
let appRef = null;
let previewId = null;
let stageRaf = 0;
let stageResize = null;
let previewCtl = null;
let savedUnsub = null;
let liveHandlers = [];

const TABS = [
  { id: 'showroom', label: 'Showroom', icon: 'garage' },
  { id: 'upgrades', label: 'Mods', icon: 'wrench' },
  { id: 'gearbox', label: 'Gearbox', icon: 'gear' },
  { id: 'swaps', label: 'Engine Swaps', icon: 'swap' },
  { id: 'dyno', label: 'Dyno Bay', icon: 'dyno' }
];

export function disposeGarage() {
  cancelAnimationFrame(stageRaf); stageRaf = 0;
  if (stageResize) { window.removeEventListener('resize', stageResize); stageResize = null; }
  if (previewCtl) { try { previewCtl.stop(); } catch { /* ignore */ } previewCtl = null; }
  if (savedUnsub) { savedUnsub(); savedUnsub = null; }
  for (const [el, ev, fn, opt] of liveHandlers) el.removeEventListener(ev, fn, opt);
  liveHandlers = [];
  disposeDyno();
  ctxRef = null; appRef = null;
}

const on = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); liveHandlers.push([el, ev, fn, opt]); };

function miniBuild(car) {
  return { car, engine: stockEngineFor(car), isSwap: false, tuning: { finalDrive: car.finalDrive } };
}

function heroBuild(state, car) {
  const owned = state.ownedCars.includes(car.id);
  return computeBuild(state, car.id);
}

function money(n) { return fmtMoney(n); }
const chip = (txt, cls = '') => `<span class="chip ${cls}">${txt}</span>`;

// ---------------------------------------------------------------------------
// Entry point
// ---------------------------------------------------------------------------
export function renderGarage(container, state, app) {
  disposeGarage();
  ctxRef = container; appRef = app;
  const tab = state.garageTab || 'showroom';
  const owned = state.ownedCars.length;
  const modsTotal = state.ownedCars.reduce((n, id) => {
    const b = ensureBuild(state, id);
    return n + Object.values(b.mods || {}).reduce((a, v) => a + (v || 0), 0);
  }, 0);

  container.innerHTML = `
    <div class="garage-tabs" role="tablist">
      ${TABS.map(t => `<button class="gtab ${tab === t.id ? 'active' : ''}" data-gtab="${t.id}" role="tab" aria-selected="${tab === t.id}">
        ${icon(t.icon)}<span>${t.label}</span>${t.id === 'showroom' ? `<span class="count">${owned}/${15}</span>` : t.id === 'upgrades' ? `<span class="count">${modsTotal}</span>` : t.id === 'swaps' ? `<span class="count">12</span>` : t.id === 'gearbox' ? `<span class="count">8</span>` : ''}
      </button>`).join('')}
      <div class="garage-meta"><span class="saved-dot" id="savedDot"></span><span>Auto-saved</span></div>
    </div>
    <div id="garageBody"></div>`;

  container.querySelectorAll('[data-gtab]').forEach(btn => on(btn, 'click', () => {
    if (state.garageTab === btn.dataset.gtab) return;
    audio.unlock(); audio.ui();
    state.garageTab = btn.dataset.gtab;
    app.afterChange(false, true);
  }));

  savedUnsub = onSaved(() => {
    const dot = document.getElementById('savedDot');
    if (!dot) return;
    dot.classList.add('show');
    clearTimeout(dot._t);
    dot._t = setTimeout(() => dot.classList.remove('show'), 700);
  });

  const body = document.getElementById('garageBody');
  if (tab === 'dyno') renderDyno(body, state, app);
  else if (tab === 'upgrades') renderUpgrades(body, state, app);
  else if (tab === 'gearbox') renderGearboxes(body, state, app);
  else if (tab === 'swaps') renderSwaps(body, state, app);
  else renderShowroom(body, state, app);
}

// ---------------------------------------------------------------------------
// Showroom
// ---------------------------------------------------------------------------
function renderShowroom(body, state, app) {
  const selectedId = previewId || state.selectedCar;
  const car = getCar(selectedId);
  const owned = state.ownedCars.includes(car.id);
  const isSelected = state.selectedCar === car.id;
  const b = heroBuild(state, car);
  const map = getMap(state.selectedMap);
  const hp = Math.round(b.peakHp), tq = Math.round(b.peakTorque);
  const top = Math.round(topSpeedKmh(b));
  const zero = est0to100(b).toFixed(1);
  const modCount = Object.values(b.build.mods || {}).reduce((n, v) => n + (v || 0), 0);
  const price = car.price;

  body.innerHTML = `
    <div class="showroom">
      <div class="show-main">
        <div class="stage-wrap">
          <canvas id="stageCanvas" class="garage-stage"></canvas>
          <div class="stage-copy">
            <div class="stage-title">
              <div class="eyebrow accent">${car.klass}</div>
              <h1>${car.name}</h1>
              <div class="car-subtitle">
                <span>${b.engineLabel}</span><i></i><span>${b.gearboxLabel}</span><i></i><span>Final drive <b>${b.finalDrive.toFixed(2)}</b></span>
              </div>
            </div>
            <div class="stage-badges">
              ${chip(b.driveLabel, b.drivetrain === 'RWD' ? 'yellow' : b.drivetrain === 'AWD' ? 'green' : 'cyan')}
              ${chip(`${hp} HP`, 'pink')}
              ${b.isSwap ? chip('ENGINE SWAP', 'red') : ''}
            </div>
          </div>
          <div class="stage-corner">
            ${chip(`${fmtNum(b.weight)} KG`)}${chip(`${modCount}/10 MODS`)}${b.gearboxWhine > 0.4 ? chip('STRAIGHT-CUT WHINE', 'pink') : ''}
          </div>
          <div class="stage-watermark">FOOTWORK DRIFT<b>${String(car.plate)}</b></div>
        </div>

        <div class="panel show-detail">
          <div class="detail-head">
            <div>
              <div class="eyebrow">${owned ? (isSelected ? 'Current build' : 'In your garage') : 'Available to buy'} · ${car.klass}</div>
              <h2>${car.name} ${b.isSwap ? `<span class="swap-flag">${b.engine.badge} SWAP</span>` : ''} ${b.gearbox && b.gearbox.id !== car.stockGearbox ? `<span class="swap-flag gear">${b.gearbox.badge}</span>` : ''}</h2>
              <p>${car.blurb}</p>
            </div>
            <div class="price-box">
              ${owned ? `<div class="price owned">OWNED</div><small>Garage build</small>` : `<div class="price">${money(price)}</div><small>Showroom price</small>`}
            </div>
          </div>
          <div class="spec-grid">
            <div class="spec-cell hp"><small>Peak power</small><strong>${hp}<em>HP</em></strong></div>
            <div class="spec-cell tq"><small>Peak torque</small><strong>${tq}<em>LB-FT</em></strong></div>
            <div class="spec-cell"><small>Weight</small><strong>${fmtNum(b.weight)}<em>KG</em></strong></div>
            <div class="spec-cell"><small>0–100 km/h</small><strong>${zero}<em>S</em></strong></div>
            <div class="spec-cell"><small>Top speed</small><strong>${top}<em>KM/H</em></strong></div>
            <div class="spec-cell"><small>Drivetrain</small><strong>${b.driveLabel}</strong></div>
          </div>
          <div class="show-meta-row">
            <span>${icon('engine')} <b>${b.engineLabel}</b> · ${b.peakHpRpm} RPM redline ${b.redline}</span>
            <span>${icon('gear')} <b>${b.gearboxLabel}</b> · ${b.gearbox.speeds > 0 && !b.isEV ? b.gearbox.speeds + ' gears' : 'direct drive'}</span>
            <span>${icon('map')} <b>${map.name}</b> · ${WEATHER_LABEL[map.weather] || map.weather}</span>
          </div>
          <div class="show-actions">
            ${owned
              ? `<button class="btn btn-primary btn-race" data-act="race">${icon('flame')} Race on ${map.name}</button>
                 <button class="btn btn-cyan" data-act="dyno">${icon('dyno')} Dyno</button>
                 <button class="btn btn-ghost" data-act="upgrades">${icon('wrench')} Mods</button>`
              : `<button class="btn btn-primary btn-race" data-act="buy" ${state.cash < price ? 'disabled' : ''}>${icon('garage')} Buy ${car.name} · ${money(price)}</button>
                 <button class="btn btn-ghost" data-act="dyno">${icon('dyno')} Inspect Dyno</button>`}
          </div>
        </div>
      </div>

      <aside class="panel roster-panel">
        <div class="roster-head"><h3>Garage Roster</h3><span>${state.ownedCars.length} <em>/ ${15} owned</em></span></div>
        <div class="roster-list" id="rosterList">
          ${CAR_IDS().map(id => {
            const c = getCar(id);
            const own = state.ownedCars.includes(id);
            const active = id === selectedId;
            const drv = c.drivetrain.toLowerCase();
            return `<button class="roster-card ${active ? 'selected' : ''} ${own ? '' : 'locked'}" data-car="${id}">
              <canvas class="roster-thumb" data-thumb="${id}" width="176" height="104"></canvas>
              <div class="rc-info">
                <div class="rc-name">${c.name}</div>
                <div class="rc-sub">${c.klass}</div>
              </div>
              <div class="rc-side">
                ${own ? `<span class="rc-price owned">${id === state.selectedCar ? 'ACTIVE' : 'OWNED'}</span>` : `<span class="rc-price">${money(c.price)}</span>`}
                <span class="rc-drive ${drv}">${c.drivetrain}</span>
              </div>
            </button>`;
          }).join('')}
        </div>
      </aside>
    </div>`;

  // roster thumbnails
  body.querySelectorAll('canvas[data-thumb]').forEach(cv => {
    const c = getCar(cv.dataset.thumb);
    drawPreview(cv, miniBuild(c), { brake: 0.18, time: 1.2, lightSweep: 0.52 });
  });

  body.querySelectorAll('.roster-card').forEach(btn => on(btn, 'click', () => {
    const id = btn.dataset.car;
    audio.unlock(); audio.ui();
    if (state.ownedCars.includes(id)) {
      previewId = null;
      state.selectedCar = id;
      app.afterChange(true, true);
    } else {
      previewId = previewId === id ? null : id;
      renderGarage(body.parentElement, state, app);
    }
  }));

  const act = body.querySelector('[data-act="race"]');
  if (act) on(act, 'click', () => { audio.unlock(); app.startRace(state.selectedMap); });
  const buy = body.querySelector('[data-act="buy"]');
  if (buy) on(buy, 'click', () => {
    audio.unlock();
    const res = buyCar(state, car.id);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    previewId = null; state.selectedCar = car.id;
    audio.cash(); audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  });
  const dynoBtn = body.querySelector('[data-act="dyno"]');
  if (dynoBtn) on(dynoBtn, 'click', () => {
    // Inspect/preview an unowned car by selecting it for the dyno only when owned.
    if (!state.ownedCars.includes(car.id)) { toast('Buy this car to run it on the dyno', 'warn'); return; }
    state.garageTab = 'dyno'; app.afterChange(false, true);
  });
  const upBtn = body.querySelector('[data-act="upgrades"]');
  if (upBtn) on(upBtn, 'click', () => { state.garageTab = 'upgrades'; app.afterChange(false, true); });

  startStage(body.querySelector('#stageCanvas'), state, car.id);
}

function CAR_IDS() {
  return Object.keys(CAR_BY_ID);
}

function startStage(canvas, state, carId) {
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    const r = canvas.getBoundingClientRect();
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    W = Math.max(1, r.width); H = Math.max(1, r.height);
    canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  };
  resize();
  stageResize = resize;
  window.addEventListener('resize', resize);
  let last = performance.now(), clock = 0;

  const frame = now => {
    stageRaf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (document.hidden) return;
    clock += dt;
    const s = ctxRef && ctxRef.isConnected ? state : null;
    if (!s) return;
    const car = getCar(carId);
    let build;
    try { build = computeBuild(s, car.id); } catch { return; }
    drawStage(ctx, W, H, dpr, clock, build);
  };
  stageRaf = requestAnimationFrame(frame);
}

function drawStage(ctx, W, H, dpr, t, build) {
  const car = build.car, c = car.colors;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const floorY = H * 0.67;
  // wall
  const wg = ctx.createLinearGradient(0, 0, 0, floorY);
  wg.addColorStop(0, '#070b19'); wg.addColorStop(0.46, '#111c42'); wg.addColorStop(0.88, '#0c1634'); wg.addColorStop(1, '#060b1c');
  ctx.fillStyle = wg; ctx.fillRect(0, 0, W, floorY + 2);
  // vertical panels + neon truss
  const panels = Math.max(7, Math.round(W / 118));
  for (let i = 0; i < panels; i++) {
    const x = (i * W) / panels, pw = W / panels;
    ctx.fillStyle = i % 2 ? 'rgba(255,255,255,0.024)' : 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, 26, pw, floorY - 26);
    ctx.strokeStyle = 'rgba(120,150,230,0.14)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(x, 26); ctx.lineTo(x, floorY); ctx.stroke();
  }
  // ceiling strip lights
  const strip = ctx.createLinearGradient(0, 0, 0, 52);
  strip.addColorStop(0, 'rgba(5,8,18,0.9)'); strip.addColorStop(1, 'rgba(12,18,42,0)');
  ctx.fillStyle = strip; ctx.fillRect(0, 0, W, 54);
  for (let i = 0; i < panels; i++) {
    const cx = ((i + 0.5) * W) / panels;
    const w = Math.min(72, W / panels * 0.55);
    const glow = ctx.createLinearGradient(0, 12, 0, 44);
    glow.addColorStop(0, 'rgba(225,238,255,0.9)'); glow.addColorStop(1, 'rgba(150,190,255,0.06)');
    ctx.fillStyle = glow; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(cx - w / 2, 12, w, 28, 8) : ctx.rect(cx - w / 2, 12, w, 28); ctx.fill();
    const lg = ctx.createRadialGradient(cx, 40, 2, cx, 40, w * 2.4);
    lg.addColorStop(0, 'rgba(170,205,255,0.16)'); lg.addColorStop(1, 'rgba(170,205,255,0)');
    ctx.fillStyle = lg; ctx.fillRect(cx - w * 2.4, 14, w * 4.8, 150);
  }
  // neon accent bars on wall
  const pulse = 0.65 + 0.35 * Math.sin(t * 1.4);
  ctx.save();
  ctx.shadowColor = c.accent; ctx.shadowBlur = 18 * pulse;
  ctx.fillStyle = c.accent + 'cc';
  ctx.fillRect(W * 0.06, floorY * 0.34, W * 0.22, 4);
  ctx.fillRect(W * 0.72, floorY * 0.34, W * 0.22, 4);
  ctx.restore();
  ctx.fillStyle = 'rgba(8,12,28,0.82)';
  const signW = Math.min(190, W * 0.24); const signH = 46;
  const sx = W - signW - 22, sy = floorY - signH - 26;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(sx, sy, signW, signH, 10) : ctx.rect(sx, sy, signW, signH); ctx.fill();
  ctx.strokeStyle = 'rgba(142,172,255,0.3)'; ctx.lineWidth = 1.5; ctx.stroke();
  ctx.fillStyle = c.accent; ctx.font = '800 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('NIGHT SHIFT · BAY 04', sx + signW / 2, sy + 15);
  ctx.fillStyle = '#e9efff'; ctx.font = '900 22px "Barlow Condensed", sans-serif';
  ctx.fillText(build.engine.badge || car.badge, sx + signW / 2, sy + 32, signW - 18);

  // floor
  const fg = ctx.createLinearGradient(0, floorY, 0, H);
  fg.addColorStop(0, '#0d1530'); fg.addColorStop(0.42, '#0a1026'); fg.addColorStop(1, '#04070f');
  ctx.fillStyle = fg; ctx.fillRect(0, floorY, W, H - floorY);
  ctx.strokeStyle = 'rgba(120,150,230,0.14)'; ctx.lineWidth = 1;
  const vpX = W * 0.5, vpY = floorY - 120;
  for (let i = -8; i <= 8; i++) {
    ctx.beginPath(); ctx.moveTo(vpX + i * 12, vpY); ctx.lineTo(W / 2 + i * W * 0.16, H + 20); ctx.stroke();
  }
  for (let k = 0; k < 5; k++) {
    const y = floorY + Math.pow(k / 4, 1.7) * (H - floorY);
    ctx.globalAlpha = 0.35 + k * 0.12; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(142,172,255,0.35)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, floorY); ctx.lineTo(W, floorY); ctx.stroke();

  // glow pool below car
  const gy = H * 0.845;
  const pool = ctx.createRadialGradient(W / 2, gy, 10, W / 2, gy, W * 0.42);
  pool.addColorStop(0, c.accent + '33'); pool.addColorStop(0.45, 'rgba(55,213,255,0.08)'); pool.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.save(); ctx.translate(W / 2, gy); ctx.scale(1, 0.24); ctx.fillStyle = pool; ctx.beginPath(); ctx.arc(0, 0, W * 0.42, 0, Math.PI * 2); ctx.fill(); ctx.restore();

  // rotating turntable ring
  ctx.save(); ctx.translate(W / 2, gy + 4); ctx.scale(1, 0.22);
  ctx.strokeStyle = 'rgba(142,172,255,0.25)'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(0, 0, W * 0.3, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = c.accent; ctx.lineWidth = 4; ctx.setLineDash([30, 42]); ctx.lineDashOffset = -t * 26;
  ctx.beginPath(); ctx.arc(0, 0, W * 0.3, 0, Math.PI * 2); ctx.stroke(); ctx.restore();

  // main car
  const scale = Math.min(W / 720, H / 400) * 1.02;
  const idle = Math.sin(t * 2.2) * 0.8;
  drawCarRear(ctx, build, {
    x: W / 2, y: H * 0.855 + idle, scale, brake: 0.16 + 0.06 * Math.sin(t * 1.3),
    squat: 0, roll: Math.sin(t * 0.7) * 0.003, flames: 0, time: t,
    lightSweep: ((t * 0.16) % 1.2) - 0.1, rimLight: c.accent, shadow: true
  });

  // vignette
  const vg = ctx.createRadialGradient(W / 2, H * 0.55, Math.min(W, H) * 0.25, W / 2, H * 0.55, Math.max(W, H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------------------
// Shared aside for upgrade/gearbox tabs
// ---------------------------------------------------------------------------
function asideHtml(b, tag = 'CURRENT BUILD') {
  const revBtn = `<button class="prev-rev" data-prev-rev title="Blip throttle" aria-label="Blip throttle">${icon('speed')}</button>`;
  return `
    <aside class="panel tune-aside">
      <div class="preview-box">
        <canvas id="asidePreview"></canvas>
        <span class="prev-tag">${tag}</span>
        ${revBtn}
      </div>
      <h3>${b.car.name}</h3>
      <p class="aside-sub">${b.engineLabel} · ${b.gearboxLabel}</p>
      <div class="mini-stats">
        <div class="mini-stat y"><small>Power</small><strong>${Math.round(b.peakHp)}<em>HP</em></strong></div>
        <div class="mini-stat c"><small>Torque</small><strong>${Math.round(b.peakTorque)}<em>LB-FT</em></strong></div>
        <div class="mini-stat g"><small>Weight</small><strong>${fmtNum(b.weight)}<em>KG</em></strong></div>
        <div class="mini-stat p"><small>0–100</small><strong>${est0to100(b).toFixed(1)}<em>S</em></strong></div>
        <div class="mini-stat"><small>Top speed</small><strong>${Math.round(topSpeedKmh(b))}<em>KM/H</em></strong></div>
        <div class="mini-stat"><small>Final drive</small><strong>${b.finalDrive.toFixed(2)}<em>:1</em></strong></div>
      </div>
      <div class="balance-bar">
        <div class="bb-head"><span>Weight balance</span><b>${Math.round(b.frontBias * 100)} / ${Math.round(b.rearBias * 100)}</b></div>
        <div class="bb-track"><i style="width:${Math.round(b.rearBias * 100)}%"></i></div>
      </div>
      <button class="btn btn-ghost btn-sm aside-link" data-go-dyno>${icon('dyno')} Open Dyno Bay</button>
    </aside>`;
}

function wireAside(scope, state, app, b) {
  const canvas = scope.querySelector('#asidePreview');
  if (canvas) drawPreview(canvas, b, { brake: 0.2, time: 1.1, lightSweep: 0.48 });
  const revBtn = scope.querySelector('[data-prev-rev]');
  if (revBtn) previewCtl = attachPreviewRev(revBtn, canvas, b);
  const dyno = scope.querySelector('[data-go-dyno]');
  if (dyno) on(dyno, 'click', () => { state.garageTab = 'dyno'; app.afterChange(false, true); });
}

// ---------------------------------------------------------------------------
// Upgrades (10 categories, progressive tiers)
// ---------------------------------------------------------------------------
function renderUpgrades(body, state, app) {
  const car = getCar(state.selectedCar);
  const b = computeBuild(state, car.id);
  const levels = b.build.mods || {};

  body.innerHTML = `
    <div class="tuning-shell">
      ${asideHtml(b, 'UPGRADE BENCH')}
      <div class="tune-main">
        <div class="panel tune-head">
          <div>
            <div class="eyebrow accent">Modification bench · ${car.name}</div>
            <h2>Street to <span class="hl">Race Spec</span></h2>
            <p>Ten categories, progressive tiers. Every upgrade installs in order and changes the dyno curve, dyno graph and how the car behaves on the road. Each car keeps its own separate build.</p>
          </div>
          <div class="th-right">
            ${chip(`${Object.values(levels).reduce((a, v) => a + v, 0)} tiers fitted`, 'cyan')}
            ${chip(`Final drive ${b.finalDrive.toFixed(2)}`)}
          </div>
        </div>
        <div class="upgrade-grid">
          ${MOD_CATEGORIES.map(cat => {
            const lvl = levels[cat.id] || 0;
            const max = cat.tiers.length - 1;
            const cur = cat.tiers[lvl];
            const next = cat.tiers[lvl + 1];
            const pips = cat.tiers.slice(1).map((_, i) => `<i class="${i < lvl ? 'on' : ''}"></i>`).join('');
            const chips = next ? tierStatChips(next.stats).slice(0, 4).map(x => `<span class="eff-chip">${x}</span>`).join('') : '<span class="eff-chip max">FULLY BUILT</span>';
            return `<article class="upgrade-card ${lvl === max ? 'maxed' : ''}">
              <div class="uc-top">
                <div class="uc-icon">${ICONS[cat.icon] || ICONS.wrench}</div>
                <div class="uc-title"><h4>${cat.name}</h4><div class="uc-lvl">Tier <b>${lvl}/${max}</b> · ${cur.name}</div></div>
              </div>
              <p class="uc-desc">${next ? next.desc : `Fully upgraded: ${cur.desc}`}</p>
              <div class="uc-pips">${pips}</div>
              <div class="uc-next">${next ? `<span class="uc-next-label">Next: ${next.name}</span><div class="uc-chips">${chips}</div>` : `<div class="uc-chips">${chips}</div>`}</div>
              <div class="uc-foot">
                <div class="uc-effect">${next ? `<b>${money(next.price)}</b> · ${next.name}` : `<b>MAXED OUT</b>`}</div>
                ${next
                  ? `<button class="btn ${lvl === 0 ? 'btn-primary' : 'btn-cyan'} btn-sm" data-buy-mod="${cat.id}" ${state.cash < next.price ? 'disabled' : ''}>${lvl === 0 ? 'Install' : 'Upgrade'} · ${money(next.price)}</button>`
                  : `<button class="btn btn-ghost btn-sm" disabled>Installed</button>`}
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  wireAside(body, state, app, b);
  body.querySelectorAll('[data-buy-mod]').forEach(btn => on(btn, 'click', () => {
    audio.unlock();
    const res = buyMod(state, car.id, btn.dataset.buyMod);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    audio.cash(); audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  }));
}

// ---------------------------------------------------------------------------
// Gearbox bench
// ---------------------------------------------------------------------------
function renderGearboxes(body, state, app) {
  const car = getCar(state.selectedCar);
  const b = computeBuild(state, car.id);
  const curGb = b.gearbox;
  const fd = b.tuning.finalDrive;
  const estTop = Math.round(topSpeedKmh({ ...b, finalDrive: fd }));

  body.innerHTML = `
    <div class="tuning-shell">
      ${asideHtml(b, 'TRANSMISSION')}
      <div class="tune-main">
        <div class="panel tune-head">
          <div>
            <div class="eyebrow accent">Transmission bench · ${car.name}</div>
            <h2>Eight Gearboxes, <span class="hl">One Shifter</span></h2>
            <p>Gear count, ratios, weight, shift speed, RPM drop, torque capacity and gate layout all change. H-pattern gates need the clutch for clean shifts; the sequential box and dog-box have their own character.</p>
          </div>
          <div class="th-right">
            ${chip(curGb.id === car.stockGearbox ? 'FACTORY FIT' : curGb.badge, curGb.id === car.stockGearbox ? '' : 'pink')}
            ${chip(`${curGb.speeds}-speed · ${Math.round(curGb.shiftTime * 1000)} ms shift`, 'cyan')}
          </div>
        </div>

        <div class="panel fd-panel">
          <div class="fd-copy">
            <div class="eyebrow">Tunable final drive</div>
            <strong id="fdValue">${fd.toFixed(2)} : 1</strong>
            <span>Lower = longer gears, higher top speed. Higher = harder acceleration, more cruise RPM, lower top speed. Fitted box: <b>${curGb.short}</b>.</span>
          </div>
          <div class="fd-control">
            <input id="fdRange" type="range" min="2.6" max="5.6" step="0.05" value="${fd}" aria-label="Final drive ratio">
            <div class="fd-scale"><span>2.60 · Long</span><span>Stock ${car.finalDrive.toFixed(2)}</span><span>Short · 5.60</span></div>
          </div>
          <div class="fd-read">
            <div><small>Top speed est.</small><strong id="fdTop">${estTop} <em>KM/H</em></strong></div>
            <div><small>RPM @ 100 km/h</small><strong id="fdRpm">${Math.round((100 / 3.6) / (2 * Math.PI * 0.31) * 60 * (b.gearRatios[b.gearRatios.length - 1] || 1) * fd)} <em>RPM</em></strong></div>
          </div>
        </div>

        <div class="gear-grid">
          ${GEARBOXES.map(g => {
            const installed = g.id === curGb.id;
            const factory = g.id === car.stockGearbox;
            const drop = maxRpmDrop(g);
            const action = installed
              ? (factory ? `<button class="btn btn-ghost btn-sm" disabled>Factory Fit · Installed</button>` : `<button class="btn btn-ghost btn-sm" disabled>Installed</button>`)
              : factory
                ? `<button class="btn btn-primary btn-sm" data-gearbox="${g.id}">Refit Factory · Free</button>`
                : `<button class="btn btn-cyan btn-sm" data-gearbox="${g.id}" ${state.cash < g.price ? 'disabled' : ''}>Install · ${money(g.price)}</button>`;
            return `<article class="gear-card ${installed ? 'installed' : ''} ${factory ? 'factory' : ''}">
              <div class="gear-card-head">
                <div class="gear-gate">${gateDiagram(g.gate, gateLayout)}</div>
                <div class="gear-title">
                  <div class="eyebrow">${g.speeds > 0 ? g.speeds + '-speed' : ''} · ${g.gate === 'SEQ' ? 'Sequential' : 'H-pattern'}</div>
                  <h4>${g.name}</h4>
                  <p>${g.blurb}</p>
                </div>
              </div>
              <div class="gear-ratios">
                ${g.ratios.map((r, i) => `<span><b>${i + 1}</b>${r.toFixed(2)}</span>`).join('')}
                <span class="fd"><b>FD</b>${car.finalDrive.toFixed(2)}</span>
              </div>
              <div class="gear-specs">
                <div class="s-chip"><span>SHIFT</span><b>${Math.round(g.shiftTime * 1000)} ms</b></div>
                <div class="s-chip"><span>RPM DROP</span><b>${drop}%</b></div>
                <div class="s-chip"><span>WEIGHT</span><b>${g.weightDelta > 0 ? '+' : ''}${g.weightDelta} kg</b></div>
                <div class="s-chip"><span>TORQUE CAP</span><b>${g.torqueCap >= 9999 ? 'Unlimited' : g.torqueCap + ' lb-ft'}</b></div>
                <div class="s-chip"><span>COMBO</span><b>${g.comboMul >= 1 ? '+' : ''}${Math.round((g.comboMul - 1) * 100)}%</b></div>
                <div class="s-chip"><span>LAUNCH</span><b>${g.launchMul >= 1 ? '+' : ''}${Math.round((g.launchMul - 1) * 100)}%</b></div>
                <div class="s-chip"><span>WHINE</span><b>${g.whine > 0.5 ? 'Loud' : g.whine > 0.1 ? 'Light' : 'Quiet'}</b></div>
              </div>
              <div class="gear-note">${g.soundNote}</div>
              <div class="gear-foot">
                <div class="gear-price">${factory ? '<span class="factory-tag">FACTORY FIT</span>' : money(g.price)}</div>
                ${action}
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  wireAside(body, state, app, b);

  body.querySelectorAll('[data-gearbox]').forEach(btn => on(btn, 'click', () => {
    audio.unlock();
    const res = installGearbox(state, car.id, btn.dataset.gearbox);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    audio.cash(); audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  }));

  const range = body.querySelector('#fdRange');
  if (range) {
    const apply = (finalize) => {
      const val = clamp(Number(range.value), 2.6, 5.6);
      const nb = setTuning(state, car.id, 'finalDrive', val);
      const valEl = body.querySelector('#fdValue');
      const topEl = body.querySelector('#fdTop');
      const rpmEl = body.querySelector('#fdRpm');
      if (valEl) valEl.textContent = `${val.toFixed(2)} : 1`;
      if (topEl) topEl.innerHTML = `${Math.round(topSpeedKmh(nb))} <em>KM/H</em>`;
      if (rpmEl) rpmEl.innerHTML = `${Math.round((100 / 3.6) / (2 * Math.PI * 0.31) * 60 * (nb.gearRatios[nb.gearRatios.length - 1] || 1) * val)} <em>RPM</em>`;
      if (finalize) app.afterChange(false, true);
    };
    on(range, 'input', () => apply(false));
    on(range, 'change', () => apply(true));
  }
}

// ---------------------------------------------------------------------------
// Engine swaps — 12 families, cutaway art, dyno baseline comparison
// ---------------------------------------------------------------------------
function renderSwaps(body, state, app) {
  const car = getCar(state.selectedCar);
  const b = computeBuild(state, car.id);
  const baseline = b.build.baseline;
  const baseLineHtml = baseline
    ? `<div class="engine-summary-bar"><span>Saved dyno baseline for <b>${car.name}</b>: <b>${Math.round(baseline.hp)} HP</b> @ ${baseline.rpmHp || '—'} RPM · <b>${Math.round(baseline.tq)} LB-FT</b> · final drive ${Number(baseline.finalDrive || car.finalDrive).toFixed(2)}. Swap cards compare peak output against your current build and this baseline.</span></div>`
    : `<div class="engine-summary-bar"><span>No dyno baseline saved for <b>${car.name}</b> yet. Run a pull in the <b>Dyno Bay</b> and hit <b>Save Baseline</b> to lock a reference curve for this car.</span></div>`;

  body.innerHTML = `
    <div class="tuning-shell">
      ${asideHtml(b, b.isSwap ? 'SWAPPED ENGINE' : 'FACTORY ENGINE')}
      <div class="tune-main">
        <div class="panel tune-head">
          <div>
            <div class="eyebrow accent">Engine swap catalogue · ${car.name} (${car.drivetrain})</div>
            <h2>Twelve Powertrains. <span class="hl">Zero Loyalty.</span></h2>
            <p>Every engine family has its own cutaway, weight, balance shift, powerband, induction hardware and synthesised sound. Swaps keep your mods and gearbox; compatibility depends on your chassis drivetrain.</p>
          </div>
          <div class="th-right">
            ${chip(b.engineLabel, b.isSwap ? 'pink' : '')}
            ${chip(`${Math.round(b.peakHp)} HP · ${Math.round(b.peakTorque)} LB-FT`, 'yellow')}
          </div>
        </div>
        ${baseLineHtml}
        <div class="swap-list">
          ${ENGINE_LIST.map(e => {
            const factory = e.id === car.stockEngineId;
            const installed = b.isSwap && b.build.swap === e.id;
            const compat = e.compatible.includes(car.drivetrain);
            const price = factory ? 0 : Math.round(e.price * (b.build.swap ? 0.55 : 1));
            const dHp = Math.round(e.peakHp - b.peakHp);
            const dTq = Math.round(e.peakTorque - b.peakTorque);
            const dBase = baseline ? Math.round(e.peakHp - baseline.hp) : null;
            const dWt = Math.round(e.weightDelta - (b.isSwap ? b.engine.weightDelta : 0));
            const btn = installed
              ? `<button class="btn btn-ghost btn-sm" disabled>Installed</button>`
              : factory
                ? (b.build.swap ? `<button class="btn btn-primary btn-sm" data-unswap>Refit Factory · Free</button>` : `<button class="btn btn-ghost btn-sm" disabled>Factory Engine</button>`)
                : compat
                  ? `<button class="btn btn-cyan btn-sm" data-swap="${e.id}" ${state.cash < price ? 'disabled' : ''}>${b.build.swap ? 'Swap in' : 'Install'} · ${money(price)}</button>`
                  : `<button class="btn btn-ghost btn-sm" disabled>Won't fit ${car.drivetrain}</button>`;
            return `<article class="swap-card ${installed ? 'installed' : ''} ${factory ? 'factory' : ''} ${compat ? '' : 'incompatible'}">
              <div class="swap-glyph engine-glyph">${engineArt(e.id)}</div>
              <div class="swap-main">
                <div class="swap-title">
                  <h4>${e.name}</h4>
                  ${chip(e.layout, 'cyan')}
                  ${chip(e.displacement === 'EV' ? 'DUAL MOTOR' : e.induction === 'na' ? 'NATURALLY ASPIRATED' : e.induction === 'twinturbo' ? 'TWIN-TURBO' : e.induction.toUpperCase(), e.induction === 'supercharged' ? 'pink' : e.induction === 'turbo' || e.induction === 'twinturbo' ? 'yellow' : '')}
                  ${chip(`${e.sound.toUpperCase()} SOUND`)}
                  ${factory ? chip('FACTORY', 'green') : ''}${installed ? chip('INSTALLED', 'red') : ''}
                </div>
                <p class="swap-blurb">${e.blurb}</p>
                <div class="swap-specs">
                  <div class="s-chip"><span>PEAK HP</span><b>${Math.round(e.peakHp)} @ ${e.peakHpRpm}</b></div>
                  <div class="s-chip"><span>PEAK TORQUE</span><b>${Math.round(e.peakTorque)} lb-ft @ ${e.peakTorqueRpm}</b></div>
                  <div class="s-chip"><span>REDLINE</span><b>${fmtNum(e.redline)} RPM</b></div>
                  <div class="s-chip ${dWt < 0 ? 'neg' : dWt > 0 ? 'pos' : ''}"><span>WEIGHT</span><b>${e.weightDelta > 0 ? '+' : ''}${e.weightDelta} kg</b></div>
                  <div class="s-chip"><span>EXHAUST</span><b>${e.exhaustName}</b></div>
                </div>
                <div class="swap-compare">
                  <span class="cmp-label">VS CURRENT</span>
                  <b class="${dHp >= 0 ? 'up' : 'down'}">${dHp >= 0 ? '+' : ''}${dHp} HP</b>
                  <b class="${dTq >= 0 ? 'up' : 'down'}">${dTq >= 0 ? '+' : ''}${dTq} LB-FT</b>
                  <b class="${dWt <= 0 ? 'up' : 'down'}">${dWt <= 0 ? '' : '+'}${dWt} KG</b>
                  ${dBase != null ? `<span class="cmp-base">vs baseline <b class="${dBase >= 0 ? 'up' : 'down'}">${dBase >= 0 ? '+' : ''}${dBase} HP</b></span>` : ''}
                </div>
              </div>
              <div class="swap-side">
                <div class="swap-price ${factory ? 'free' : ''}">${factory ? 'Factory' : money(price)}</div>
                <div class="compat">${['FWD', 'RWD', 'AWD'].map(d => `<span class="${e.compatible.includes(d) ? 'ok' : 'no'}">${d}</span>`).join('')}</div>
                ${btn}
                <div class="swap-note">${installed ? 'Currently fitted' : factory ? 'Stock engine for this car' : compat ? (b.build.swap ? '55% trade-in applied' : 'Fits without adapter') : `Needs ${e.compatible.join(' / ')} chassis`}</div>
              </div>
            </article>`;
          }).join('')}
        </div>
      </div>
    </div>`;

  wireAside(body, state, app, b);

  body.querySelectorAll('[data-swap]').forEach(btn => on(btn, 'click', () => {
    audio.unlock();
    const res = installSwap(state, car.id, btn.dataset.swap);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    audio.cash(); audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  }));
  const un = body.querySelector('[data-unswap]');
  if (un) on(un, 'click', () => {
    audio.unlock();
    const res = removeSwap(state, car.id);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  });
}
