// Secondary views: themed map picker (with procedural thumbnails) and the
// footwork shoe shop. Also exports the help/settings modal content.
import { MAPS, MAP_BY_ID, MODE_BY_ID, MODES, SHOES, SHOE_BY_ID, getMap, getMode, getShoe, WEATHER_LABEL, fmtMoney, fmtNum } from './data.js';
import { CARS, CAR_BY_ID, getCar } from './cars.js';
import { computeBuild, buyShoe, equipShoe, resetProgress, isModeCompleted } from './store.js';
import { drawPreview, shoeSvg, icon, ICONS, toast, openModal, closeModal } from './ui.js';
import { audio } from './audio.js';

let cleanups = [];
const on = (el, ev, fn, opt) => { if (!el) return; el.addEventListener(ev, fn, opt); cleanups.push(() => el.removeEventListener(ev, fn, opt)); };

export function disposeViews() {
  for (const fn of cleanups) { try { fn(); } catch { /* ignore */ } }
  cleanups = [];
}

// ---------------------------------------------------------------------------
// Procedural themed map thumbnails
// ---------------------------------------------------------------------------
export function drawMapThumb(canvas, map, t = 0) {
  if (!canvas) return;
  const r = canvas.getBoundingClientRect();
  const W = Math.max(120, Math.round(r.width || canvas.width || 320));
  const H = Math.max(80, Math.round(r.height || canvas.height || 160));
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(W * dpr); canvas.height = Math.round(H * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  const [s0, s1, s2] = map.sky;
  const hz = H * 0.5;
  const sky = ctx.createLinearGradient(0, 0, 0, hz + 8);
  sky.addColorStop(0, s0); sky.addColorStop(0.55, s1); sky.addColorStop(1, s2);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, hz + 8);

  // theme-specific horizon
  const theme = map.theme;
  if (theme === 'harbor' || theme === 'dragWet') {
    // cranes + containers + water glow
    ctx.fillStyle = 'rgba(4,8,20,0.82)';
    for (let i = 0; i < 3; i++) {
      const x = W * (0.08 + i * 0.3) + (i % 2) * 18;
      ctx.fillRect(x, hz - 42 - i * 6, 5, 46);
      ctx.fillRect(x - 22, hz - 42 - i * 6, 48, 5);
      ctx.fillRect(x + 20, hz - 36 - i * 6, 3, 30);
      ctx.strokeStyle = 'rgba(4,8,20,0.85)'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(x + 22, hz - 38 - i * 6); ctx.lineTo(x - 16, hz - 18); ctx.stroke();
    }
    const wr = ctx.createLinearGradient(0, hz, 0, H);
    wr.addColorStop(0, map.accent + '44'); wr.addColorStop(1, '#050913');
    ctx.fillStyle = wr; ctx.fillRect(0, hz, W, H - hz);
    ctx.fillStyle = 'rgba(255,255,255,0.10)';
    for (let i = 0; i < 9; i++) ctx.fillRect((i * 53) % W, hz + 10 + (i % 3) * 9, 26, 1.5);
  } else if (theme === 'touge' || theme === 'alpine') {
    // mountains + moon / snow
    ctx.fillStyle = 'rgba(8,14,34,0.86)';
    ctx.beginPath(); ctx.moveTo(0, hz + 4);
    const peaks = theme === 'alpine' ? [[0.12, 0.2], [0.3, 0.36], [0.5, 0.14], [0.7, 0.34], [0.88, 0.22]] : [[0.14, 0.3], [0.36, 0.14], [0.62, 0.34], [0.82, 0.18]];
    ctx.lineTo(0, hz);
    for (const [fx, fy] of peaks) ctx.lineTo(W * fx, hz - H * fy);
    ctx.lineTo(W, hz); ctx.lineTo(W, hz + 6); ctx.lineTo(0, hz + 6); ctx.closePath(); ctx.fill();
    if (theme === 'alpine') {
      ctx.fillStyle = 'rgba(220,236,255,0.78)';
      for (const [fx, fy] of peaks) {
        ctx.beginPath(); ctx.moveTo(W * fx, hz - H * fy); ctx.lineTo(W * fx - 12, hz - H * fy + 12); ctx.lineTo(W * fx + 11, hz - H * fy + 13); ctx.closePath(); ctx.fill();
      }
    }
    const mx = W * 0.78, my = H * 0.16;
    const mg = ctx.createRadialGradient(mx, my, 1, mx, my, 26);
    mg.addColorStop(0, 'rgba(255,246,214,0.95)'); mg.addColorStop(0.4, 'rgba(255,238,190,0.5)'); mg.addColorStop(1, 'rgba(255,238,190,0)');
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(mx, my, 26, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#fff4d2'; ctx.beginPath(); ctx.arc(mx, my, 7, 0, Math.PI * 2); ctx.fill();
  } else if (theme === 'drag' || theme === 'canyon' || theme === 'towyard') {
    // grandstands / mesas / cranes
    if (theme === 'canyon') {
      ctx.fillStyle = 'rgba(72,32,22,0.82)';
      for (let i = 0; i < 4; i++) {
        const x = i * W * 0.3 - 20;
        ctx.beginPath(); ctx.moveTo(x, hz + 2); ctx.lineTo(x + 18, hz - H * (0.14 + (i % 2) * 0.08)); ctx.lineTo(x + W * 0.16, hz - H * (0.14 + (i % 2) * 0.08)); ctx.lineTo(x + W * 0.23, hz + 2); ctx.closePath(); ctx.fill();
      }
      const sg = ctx.createRadialGradient(W * 0.24, H * 0.36, 2, W * 0.24, H * 0.36, 60);
      sg.addColorStop(0, 'rgba(255,225,150,0.9)'); sg.addColorStop(1, 'rgba(255,225,150,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W * 0.5, hz);
    } else if (theme === 'towyard') {
      ctx.fillStyle = 'rgba(10,14,22,0.86)';
      for (let i = 0; i < 5; i++) ctx.fillRect(W * (0.05 + i * 0.21), hz - 34 - (i % 3) * 10, W * 0.16, 36 + (i % 3) * 10);
      ctx.fillStyle = 'rgba(255,176,56,0.65)';
      for (let i = 0; i < 6; i++) ctx.fillRect(W * (0.08 + i * 0.17), hz - 26 - (i % 3) * 8, 8, 5);
    } else {
      ctx.fillStyle = 'rgba(5,9,20,0.86)';
      for (let i = 0; i < 6; i++) {
        const x = W * (0.04 + i * 0.17), h = 16 + (i % 3) * 12;
        ctx.fillRect(x, hz - h, W * 0.11, h);
      }
      ctx.fillStyle = 'rgba(255,210,63,0.85)';
      for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(W * (0.13 + i * 0.19), hz - 9, 2.2, 0, Math.PI * 2); ctx.fill(); }
      // christmas tree
      ctx.fillStyle = '#161b28'; ctx.fillRect(W * 0.5 - 3, hz - 38, 6, 38);
      const cols = ['#ffd23f', '#ff9f43', '#ff4058', '#5ef2a0'];
      for (let i = 0; i < 4; i++) { ctx.fillStyle = cols[i]; ctx.beginPath(); ctx.arc(W * 0.5, hz - 34 + i * 8, 3, 0, Math.PI * 2); ctx.fill(); }
    }
  } else if (theme === 'docklands') {
    ctx.fillStyle = 'rgba(5,11,18,0.86)';
    for (let i = 0; i < 4; i++) {
      const x = W * (0.1 + i * 0.24);
      ctx.fillRect(x, hz - 58 + (i % 2) * 12, W * 0.09, 62);
      ctx.fillStyle = 'rgba(55,240,200,0.42)';
      for (let k = 0; k < 3; k++) ctx.fillRect(x + 5, hz - 50 + k * 12 + (i % 2) * 12, 6, 5);
      ctx.fillStyle = 'rgba(5,11,18,0.86)';
    }
    // lightning
    ctx.strokeStyle = 'rgba(190,235,255,0.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(W * 0.7, 4); ctx.lineTo(W * 0.66, 18); ctx.lineTo(W * 0.71, 20); ctx.lineTo(W * 0.65, 36); ctx.stroke();
  }

  // road perspective
  const roadY = hz + 2;
  const road = ctx.createLinearGradient(0, roadY, 0, H);
  road.addColorStop(0, map.road); road.addColorStop(1, '#080b14');
  ctx.fillStyle = road;
  ctx.beginPath();
  ctx.moveTo(W * 0.5 - W * 0.045, roadY); ctx.lineTo(W * 0.5 + W * 0.045, roadY);
  ctx.lineTo(W * 0.84, H + 6); ctx.lineTo(W * 0.16, H + 6); ctx.closePath(); ctx.fill();
  // shoulders / guardrail
  ctx.strokeStyle = map.accent + 'bb'; ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(W * 0.5 - W * 0.045, roadY); ctx.lineTo(W * 0.16, H + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(W * 0.5 + W * 0.045, roadY); ctx.lineTo(W * 0.84, H + 6); ctx.stroke();
  // centre dashes
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  for (let i = 0; i < 5; i++) {
    const t0 = Math.pow(i / 5, 1.9), t1 = Math.pow((i + 0.45) / 5, 1.9);
    const y0 = roadY + (H - roadY) * t0, y1 = roadY + (H - roadY) * t1;
    ctx.lineWidth = 1 + t0 * 3.2;
    ctx.beginPath(); ctx.moveTo(W * 0.5, y0); ctx.lineTo(W * 0.5, y1); ctx.stroke();
  }
  // lamp glows
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 3; i++) {
    const t0 = 0.18 + i * 0.28, y = roadY + (H - roadY) * t0, x = W * 0.5 + (i % 2 ? 1 : -1) * (W * 0.16 + t0 * W * 0.18);
    const g = ctx.createRadialGradient(x, y, 1, x, y, 16 + t0 * 26);
    g.addColorStop(0, map.lamp + 'cc'); g.addColorStop(1, map.lamp + '00');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, 16 + t0 * 26, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(12,18,34,0.8)'; ctx.lineWidth = 2 + t0 * 1.4;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 18 - t0 * 42); ctx.stroke();
  }
  ctx.restore();

  // weather overlay
  if (map.weather === 'rain' || map.weather === 'storm') {
    ctx.strokeStyle = 'rgba(190,225,255,0.28)'; ctx.lineWidth = 1;
    for (let i = 0; i < 26; i++) {
      const x = (i * 47 + (t * 80) % 47) % W, y = (i * 29 + (t * 150) % 60) % H;
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 12); ctx.stroke();
    }
  } else if (map.weather === 'snow') {
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    for (let i = 0; i < 26; i++) {
      const x = (i * 53 + (t * 14) % 53) % W, y = (i * 31 + (t * 30) % 31) % H;
      ctx.beginPath(); ctx.arc(x, y, 1.2 + (i % 3) * 0.5, 0, Math.PI * 2); ctx.fill();
    }
  }
  // vignette
  const vg = ctx.createLinearGradient(0, 0, 0, H);
  vg.addColorStop(0, 'rgba(0,0,0,0.05)'); vg.addColorStop(1, 'rgba(0,0,0,0.5)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------------------
// Maps view
// ---------------------------------------------------------------------------
let mapRaf = 0;

export function renderMaps(container, state, app) {
  disposeViews();
  const selMap = getMap(state.selectedMap);
  const selMode = getMode(selMap.mode);
  const car = getCar(state.selectedCar);
  const build = computeBuild(state, car.id);
  const totalCats = MODES.length * 2; // approximate completion targets
  const doneCount = state.stats.categories || 0;

  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow accent">Race calendar</div>
        <h1>Choose Your <span>Battleground</span></h1>
        <p>Eight themed night runs, six race categories. Each map has its own surface grip, weather, crosswind, payout multiplier and linked mode — pick a circuit, tune for the conditions and send it.</p>
      </div>
      <div class="head-chips">
        ${['<span class="chip cyan">' + doneCount + ' categories cleared</span>', '<span class="chip yellow">' + state.ownedCars.length + ' / 15 cars</span>', '<span class="chip green">' + fmtMoney(state.cash) + '</span>'].join('')}
      </div>
    </div>
    <div class="map-grid">
      ${MAPS.map(m => {
        const mode = getMode(m.mode);
        const rec = state.completed?.[m.id]?.[m.mode];
        const selected = m.id === state.selectedMap;
        const best = rec ? (m.mode === 'drag' ? (rec.bestEt ? rec.bestEt.toFixed(2) + 's ET' : '—') : rec.bestScore ? fmtNum(rec.bestScore) + ' pts' : '—') : '—';
        return `<button class="panel map-card ${selected ? 'selected' : ''}" data-map="${m.id}" aria-pressed="${selected}">
          <div class="map-thumb-wrap">
            <canvas class="map-thumb" data-thumb="${m.id}"></canvas>
            <div class="map-badge">
              <span class="chip" style="color:${mode.color};border-color:${mode.color}55">${icon(mode.icon)} ${mode.name}</span>
              <span class="chip cyan">${WEATHER_LABEL[m.weather] || m.weather}</span>
              ${rec && rec.completed ? '<span class="chip green">CLEARED</span>' : ''}
            </div>
            <div class="map-selected-tick">✓</div>
          </div>
          <div class="map-body">
            <div class="map-title-row"><h3>${m.name}</h3><span class="map-sub">${m.sub}</span></div>
            <p>${m.blurb}</p>
            <div class="map-mods">
              <span class="chip">${m.surface}</span>
              <span class="chip">${m.lanes} lanes</span>
              <span class="chip">Grip ${Math.round(m.gripMul * 100)}%</span>
              <span class="chip yellow">×${m.payout.toFixed(2)} purse</span>
              <span class="chip">${m.difficulty}</span>
            </div>
            <div class="map-foot">
              <span class="best">BEST ${rec ? `<b>${best}</b>` : `<b>—</b>`}</span>
              <span class="go">${selected ? 'SELECTED' : 'SELECT'} ${icon('flame')}</span>
            </div>
          </div>
        </button>`;
      }).join('')}
    </div>
    <div class="panel maps-cta">
      <div class="cta-copy">
        <small>${selMode.tag} · ${selMap.name} · ${WEATHER_LABEL[selMap.weather] || selMap.weather}</small>
        <strong>${car.name} <span class="cta-vs">·</span> ${Math.round(build.peakHp)} HP ${build.driveLabel} <span class="cta-vs">·</span> ${fitLabel(build, selMap)}</strong>
        <div class="cta-objective">${selMode.objective}</div>
      </div>
      <div class="cta-btns">
        <button class="btn btn-ghost" data-go-tune>${icon('wrench')} Tune Car</button>
        <button class="btn btn-primary" data-go-race>${icon('flame')} Start Race</button>
      </div>
    </div>`;

  const canvases = [...container.querySelectorAll('canvas[data-thumb]')];
  const drawAll = (t) => {
    for (const cv of canvases) {
      const m = MAP_BY_ID[cv.dataset.thumb];
      if (m) drawMapThumb(cv, m, t);
    }
  };
  drawAll(0);
  // gentle animated weather in the visible cards (throttled)
  let lastT = 0;
  const loop = now => {
    mapRaf = requestAnimationFrame(loop);
    if (document.hidden || !container.isConnected) return;
    if (now - lastT < 90) return;
    lastT = now;
    drawAll((now % 100000) / 1000);
  };
  mapRaf = requestAnimationFrame(loop);
  cleanups.push(() => cancelAnimationFrame(mapRaf));

  container.querySelectorAll('[data-map]').forEach(card => on(card, 'click', () => {
    audio.unlock(); audio.ui();
    if (state.selectedMap === card.dataset.map) return;
    state.selectedMap = card.dataset.map;
    app.afterChange(true, false);
    renderMaps(container, state, app);
  }));
  const startBtn = container.querySelector('[data-go-race]');
  on(startBtn, 'click', () => { audio.unlock(); app.startRace(state.selectedMap); });
  const tuneBtn = container.querySelector('[data-go-tune]');
  on(tuneBtn, 'click', () => {
    // Open upgrades tab for a quick tune, keeping the map selection.
    state.garageTab = 'upgrades';
    app.go('garage');
  });
}

function fitLabel(build, map) {
  if (map.mode === 'tow') return 'load stability ' + (build.stability * 1.0).toFixed(2) + 'x';
  if (map.mode === 'drag') return 'launch grip ' + (build.launchGrip || build.grip).toFixed(2);
  if (map.weather === 'snow' || map.weather === 'storm') return 'wet grip ' + (build.grip * (map.gripMul || 1)).toFixed(2);
  return 'drift bias ' + build.driftBias.toFixed(2);
}

// ---------------------------------------------------------------------------
// Shoe shop view
// ---------------------------------------------------------------------------
export function renderShoes(container, state, app) {
  disposeViews();
  const equipped = getShoe(state.equippedShoe);
  const owned = state.ownedShoes?.length || 1;
  container.innerHTML = `
    <div class="page-head">
      <div>
        <div class="eyebrow accent">Footwork locker</div>
        <h1>Shoe <span>Shop</span></h1>
        <p>Your kicks change how the pedals feel: shift speed, clutch forgiveness, launch bite, drift combo and e-brake lock. One pair equipped at a time — all saves independent of your cars.</p>
      </div>
      <div class="head-chips">
        <span class="chip cyan">${owned} / ${SHOES.length} pairs owned</span>
        <span class="chip green">Equipped: ${equipped.name}</span>
      </div>
    </div>
    <div class="shoe-layout">
      <aside class="panel shoe-equipped">
        <div class="eyebrow accent">Currently equipped</div>
        <div class="shoe-hero">${shoeSvg(equipped, 'big')}</div>
        <h3>${equipped.name}</h3>
        <p>${equipped.desc}</p>
        <div class="shoe-perks">${perkChips(equipped)}</div>
        <div class="shoe-note">${icon('feather')} Swap shoes any time — perks apply instantly on the next run without touching your car builds.</div>
      </aside>
      <div class="shoe-grid">
        ${SHOES.map(s => {
          const isOwned = state.ownedShoes.includes(s.id);
          const isEq = state.equippedShoe === s.id;
          return `<article class="panel shoe-card ${isEq ? 'equipped' : ''} ${isOwned ? 'owned' : ''}">
            <div class="shoe-art-wrap">${shoeSvg(s)}<span class="shoe-tag">${s.tag}</span></div>
            <div class="shoe-main">
              <div class="shoe-head"><h4>${s.name}</h4><span class="shoe-price ${isOwned ? 'owned' : ''}">${isOwned ? (isEq ? 'EQUIPPED' : 'OWNED') : fmtMoney(s.price)}</span></div>
              <p class="shoe-desc">${s.desc}</p>
              <div class="shoe-perk-line">${s.perk}</div>
              <div class="shoe-perks">${perkChips(s)}</div>
            </div>
            <div class="shoe-foot">
              ${isEq
                ? `<button class="btn btn-ghost btn-sm" disabled>Currently Equipped</button>`
                : isOwned
                  ? `<button class="btn btn-primary btn-sm" data-shoe-equip="${s.id}">Equip</button>`
                  : `<button class="btn btn-cyan btn-sm" data-shoe-buy="${s.id}" ${state.cash < s.price ? 'disabled' : ''}>Buy · ${fmtMoney(s.price)}</button>`}
            </div>
          </article>`;
        }).join('')}
      </div>
    </div>`;

  container.querySelectorAll('[data-shoe-buy]').forEach(btn => on(btn, 'click', () => {
    audio.unlock();
    const res = buyShoe(state, btn.dataset.shoeBuy);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    const eq = equipShoe(state, btn.dataset.shoeBuy);
    audio.cash(); audio.good();
    toast(eq.ok ? `${res.msg} · ${eq.msg}` : res.msg, 'ok');
    app.afterChange(false, true);
  }));
  container.querySelectorAll('[data-shoe-equip]').forEach(btn => on(btn, 'click', () => {
    audio.unlock();
    const res = equipShoe(state, btn.dataset.shoeEquip);
    if (!res.ok) { toast(res.msg, 'warn'); audio.error(); return; }
    audio.good(); toast(res.msg, 'ok');
    app.afterChange(false, true);
  }));
}

function perkChips(shoe) {
  const m = shoe.mods;
  const out = [];
  const pct = v => Math.round((v - 1) * 100);
  if (m.shiftMul !== 1) out.push(`${pct(m.shiftMul) > 0 ? '+' : ''}${pct(m.shiftMul)}% shift speed`);
  if (m.launchMul !== 1) out.push(`${pct(m.launchMul) > 0 ? '+' : ''}${pct(m.launchMul)}% launch`);
  if (m.comboMul !== 1) out.push(`${pct(m.comboMul) > 0 ? '+' : ''}${pct(m.comboMul)}% drift combo`);
  if (m.brakeMul !== 1) out.push(`${pct(m.brakeMul) > 0 ? '+' : ''}${pct(m.brakeMul)}% brakes`);
  if (m.towMul !== 1) out.push(`${pct(m.towMul) > 0 ? '+' : ''}${pct(m.towMul)}% tow stability`);
  if (m.ebakeMul !== 1) out.push(`${pct(m.ebakeMul) > 0 ? '+' : ''}${pct(m.ebakeMul)}% e-brake bite`);
  if (m.clutchForgive) out.push(`${m.clutchForgive > 0 ? '+' : ''}${Math.round(m.clutchForgive * 100)}% clutch window`);
  if (!out.length) out.push('No bonuses · balanced');
  return out.map(t => `<span class="eff-chip">${t}</span>`).join('');
}

// ---------------------------------------------------------------------------
// Help / settings modal
// ---------------------------------------------------------------------------
export function openHelpModal(state, app) {
  const soundOn = state.sound !== false;
  openModal(`
    <div class="modal-head">
      <div><div class="eyebrow accent">Driver briefing</div><h2>How to <span>Drive &amp; Tune</span></h2><p>Manual clutch, H-pattern shifter, e-brake and gas pedal — keyboard or multi-touch.</p></div>
      <button class="modal-close" data-close-help aria-label="Close">✕</button>
    </div>
    <div class="help-grid">
      <div class="help-item"><h4>Throttle / Brake <kbd>W / S · ↑ / ↓</kbd></h4><p>Gas pedal builds revs and boost. Brake slows you down; both are pedals on mobile.</p></div>
      <div class="help-item"><h4>Steer <kbd>A / D · ← / →</kbd></h4><p>Steer with the left/right pads on touch. Counter-steer to hold a drift angle.</p></div>
      <div class="help-item"><h4>Clutch <kbd>Shift · C</kbd></h4><p>Hold clutch to free-rev and shift. Release gradually to launch; dumping it at low revs bogs the engine.</p></div>
      <div class="help-item"><h4>Shifter <kbd>1 – 6 · 0 = N</kbd></h4><p>Tap a gate on the H-pattern / sequential shifter, or press number keys. Clutchless shifts grind (except dog-box upshifts).</p></div>
      <div class="help-item"><h4>E-Brake <kbd>Space</kbd></h4><p>Locks the rears to kick the tail out. Perfect for drift entries and tight hairpins.</p></div>
      <div class="help-item"><h4>Gearbox Gates</h4><p>4/5/6-speed H-patterns, sequential, dog-box, drag and rally boxes each change shift speed, ratios, RPM drop and weight.</p></div>
    </div>
    <div class="help-note"><b>Tip:</b> Each car saves its own engine, gearbox, 10 mod tiers, final drive and dyno baseline. Use the Dyno Bay to compare a swapped engine against your saved baseline before spending money.</div>
    <div class="settings-box">
      <div class="settings-row">
        <div><strong>Audio</strong><span>Procedural engine synth, turbo whoosh, exhaust pops and tyre squeal.</span></div>
        <button class="btn btn-sm ${soundOn ? 'btn-cyan' : 'btn-ghost'}" id="helpSoundToggle">${soundOn ? 'Sound On' : 'Muted'}</button>
      </div>
      <label class="settings-row slider-row">
        <div><strong>Master volume</strong><span id="helpVolLabel">${Math.round((state.volume ?? 0.8) * 100)}%</span></div>
        <input type="range" id="helpVolume" min="0" max="1" step="0.05" value="${state.volume ?? 0.8}" aria-label="Master volume">
      </label>
    </div>
    <div class="modal-actions">
      <button class="btn btn-primary" data-close-help>Let's Drive</button>
      <button class="btn btn-ghost" id="helpResetBtn">Reset Progress</button>
    </div>
    <div class="modal-link-row"><button class="link-btn" id="helpConfirmReset" style="display:none">Tap again to erase all cars, builds and cash</button></div>`,
    { wide: true, onOpen(root) {
      const close = () => closeModal();
      root.querySelectorAll('[data-close-help]').forEach(b => b.addEventListener('click', close));
      const toggle = root.querySelector('#helpSoundToggle');
      toggle.addEventListener('click', () => {
        app.setSound(!state.sound);
        toggle.textContent = state.sound ? 'Sound On' : 'Muted';
        toggle.className = `btn btn-sm ${state.sound ? 'btn-cyan' : 'btn-ghost'}`;
      });
      const vol = root.querySelector('#helpVolume');
      vol.addEventListener('input', () => {
        app.setVolume(Number(vol.value));
        root.querySelector('#helpVolLabel').textContent = Math.round(Number(vol.value) * 100) + '%';
      });
      let armed = false;
      const link = root.querySelector('#helpConfirmReset');
      root.querySelector('#helpResetBtn').addEventListener('click', () => {
        if (!armed) {
          armed = true; link.style.display = 'block';
          setTimeout(() => { armed = false; link.style.display = 'none'; }, 4000);
          return;
        }
        doReset();
      });
      link.addEventListener('click', () => { if (armed) doReset(); });
      function doReset() {
        const fresh = resetProgress();
        app.replaceState(fresh);
        closeModal();
        app.go('garage');
        toast('Progress reset — welcome back to the night shift', 'ok');
      }
    } });
}
