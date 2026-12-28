// Interactive Dyno Tuning Bay: live pulls, canvas chart, saved baseline and
// previous-run ghost curves, cutaway engine display and boost / rev-limit /
// final-drive tuning sliders that instantly reshape both the graph and physics.
import { clamp, fmtNum, fmtMoney } from './data.js';
import { computeBuild, recordDynoRun, setTuning, resetTuning, toggleBaseline, topSpeedKmh } from './store.js';
import { engineArtFor } from './engineArt.js';
import { audio } from './audio.js';
import { toast, ICONS, est0to100 } from './ui.js';

let D = null;

const $ = id => document.getElementById(id);

function buildSignature(b) {
  return [
    b.car.id, b.isSwap ? b.engine.id : 'stock', b.gearbox.id, JSON.stringify(b.build.mods),
    Number(b.tuning.boost).toFixed(2), b.tuning.revLimit, Number(b.tuning.finalDrive).toFixed(2)
  ].join('|');
}

function samplePoints(b, step = 32) {
  const pts = [];
  const lo = Math.max(600, Math.round(((b.engine.curve?.idle ?? 800) || 600) / step) * step);
  for (let r = lo; r <= b.redline + 1; r += step) {
    const rpm = Math.min(r, b.redline);
    pts.push([rpm, b.hpAt(rpm), b.torqueAt(rpm)]);
  }
  return pts;
}

function makeRun(b, label = 'DYNO PULL') {
  const points = samplePoints(b, 32);
  let hp = 0, tq = 0, rpmHp = b.redline, rpmTq = b.redline;
  for (const [r, h, t] of points) {
    if (h > hp) { hp = h; rpmHp = r; }
    if (t > tq) { tq = t; rpmTq = r; }
  }
  return {
    id: 'run-' + Date.now().toString(36) + '-' + Math.floor(Math.random() * 1e4).toString(36),
    at: Date.now(), sig: buildSignature(b), label,
    hp, tq, rpmHp, rpmTq, redline: b.redline, finalDrive: b.tuning.finalDrive, boost: b.tuning.boost,
    weight: b.weight, engineLabel: b.engineLabel, points
  };
}

export function disposeDyno() {
  if (!D) return;
  if (D.ac) D.ac.abort();
  cancelAnimationFrame(D.raf);
  D.raf = 0;
  if (D.live && D.live.raf) cancelAnimationFrame(D.live.raf);
  if (D.onResize) window.removeEventListener('resize', D.onResize);
  if (D.live && D.live.running) { audio.stopEngine(); }
  D = null;
}

export function renderDyno(container, state, app) {
  disposeDyno();
  const selectedCar = computeBuild(state, state.selectedCar).car;
  let build = computeBuild(state, selectedCar.id);
  const c = selectedCar;

  container.innerHTML = `
    <div class="dyno-shell">
      <div class="panel dyno-head">
        <div>
          <div class="eyebrow accent">Dyno tuning bay · ${c.name}</div>
          <h2 id="dynoTitle">${build.engineLabel} <span class="hl">Dyno Pull</span></h2>
          <p id="dynoSub">${build.isSwap ? 'Swapped ' : 'Factory '}${build.engine.layout} engine · ${build.gearboxLabel} · tune boost, limiter and final drive, then save a baseline to compare future builds for this car.</p>
        </div>
        <div class="dyno-actions">
          <button class="btn btn-primary" id="runPull">${ICONS.speed.replace('<svg', '<svg class="btn-ico"')} Run Pull</button>
          <button class="btn btn-ghost btn-sm" id="saveBaseline">${ICONS.trophy.replace('<svg', '<svg class="btn-ico"')} Save Baseline</button>
          <button class="btn btn-ghost btn-sm" id="resetTune">Reset Tune</button>
          <button class="btn btn-ghost btn-sm" id="backGarage">Garage</button>
        </div>
      </div>

      <div class="dyno-grid">
        <section class="panel dyno-chart-panel">
          <div class="chart-head">
            <div><span class="eyebrow">Power &amp; torque curve</span><span class="chart-legend"><i class="lg hp"></i>Power HP <i class="lg tq"></i>Torque lb-ft <i class="lg base"></i>Baseline</span></div>
            <div class="chart-status" id="dynoStatus">Ready — hit Run Pull</div>
          </div>
          <div class="chart-wrap"><canvas id="dynoChart"></canvas></div>
          <div class="chart-foot">
            <div class="dyno-delta" id="dynoDelta"></div>
          </div>
        </section>

        <aside class="panel dyno-side">
          <div class="engine-showcase" id="engineShowcase">${engineArtFor(build.engine)}</div>
          <div class="engine-showcase-meta">
            <div>
              <strong>${build.engineLabel}</strong>
              <span>${build.isSwap ? 'Engine swap' : 'Stock engine'} · ${build.engine.exhaustName || build.exhaust}</span>
            </div>
            <span class="chip ${build.isSwap ? 'pink' : ''}">${build.engine.badge || 'ENGINE'}</span>
          </div>
          <div class="dyno-readouts">
            <div class="dyno-read y"><small>Peak power</small><strong id="rdHp">${Math.round(build.peakHp)}</strong><em>HP @ <span id="rdHpRpm">${build.peakHpRpm}</span></em></div>
            <div class="dyno-read c"><small>Peak torque</small><strong id="rdTq">${Math.round(build.peakTorque)}</strong><em>LB-FT @ <span id="rdTqRpm">${build.torquePeakRpm}</span></em></div>
            <div class="dyno-read r"><small>Redline</small><strong id="rdRedline">${fmtNum(Math.round(build.redline))}</strong><em>RPM</em></div>
            <div class="dyno-read w"><small>Power / weight</small><strong id="rdPw">${Math.round(build.peakHp / Math.max(0.1, build.weight / 1000))}</strong><em>HP/TON</em></div>
            <div class="dyno-read g"><small>0–100 km/h</small><strong id="rdZero">${est0to100(build).toFixed(1)}</strong><em>SEC</em></div>
            <div class="dyno-read p"><small>Top speed</small><strong id="rdTop">${Math.round(topSpeedKmh(build))}</strong><em>KM/H</em></div>
          </div>
          <div class="dyno-engine-info" id="dynoEngineInfo"></div>
          <div class="baseline-box" id="baselineBox"></div>
        </aside>
      </div>

      <section class="panel tune-controls">
        <div class="tc-title"><span class="eyebrow">Live calibration</span><span class="tc-hint">Drag a slider — the curve, readouts and race physics update instantly.</span></div>
        <div class="tc-grid">
          <label class="tune-slider">
            <div class="ts-head"><span>Boost / induction trim</span><b id="valBoost">—</b></div>
            <input type="range" id="sldBoost" min="0" max="1" step="0.01">
            <div class="ts-scale"><span id="boostMinLbl"></span><span id="boostMaxLbl"></span></div>
          </label>
          <label class="tune-slider">
            <div class="ts-head"><span>Rev limiter</span><b id="valRev">—</b></div>
            <input type="range" id="sldRev" min="1000" max="16000" step="50">
            <div class="ts-scale"><span id="revMinLbl"></span><span id="revMaxLbl"></span></div>
          </label>
          <label class="tune-slider">
            <div class="ts-head"><span>Final drive</span><b id="valFd">—</b></div>
            <input type="range" id="sldFd" min="2.6" max="5.6" step="0.05">
            <div class="ts-scale"><span>2.60 · long gears</span><span>5.60 · short gears</span></div>
          </label>
        </div>
      </section>
    </div>`;

  D = {
    state, app, car: c, build, container,
    chart: null, ctx: null, cssW: 0, cssH: 0, dpr: 1,
    raf: 0, live: null, last: 0, savedOnce: false,
    onResize: null, lastRunFlashUntil: 0
  };

  // ---- DOM refs -----------------------------------------------------------
  D.el = {
    chart: $('dynoChart'), status: $('dynoStatus'), delta: $('dynoDelta'), baseline: $('baselineBox'),
    engineInfo: $('dynoEngineInfo'), showcase: $('engineShowcase'), title: $('dynoTitle'), sub: $('dynoSub'),
    rdHp: $('rdHp'), rdHpRpm: $('rdHpRpm'), rdTq: $('rdTq'), rdTqRpm: $('rdTqRpm'),
    rdRedline: $('rdRedline'), rdPw: $('rdPw'), rdZero: $('rdZero'), rdTop: $('rdTop'),
    sldBoost: $('sldBoost'), sldRev: $('sldRev'), sldFd: $('sldFd'),
    valBoost: $('valBoost'), valRev: $('valRev'), valFd: $('valFd'),
    boostMinLbl: $('boostMinLbl'), boostMaxLbl: $('boostMaxLbl'), revMinLbl: $('revMinLbl'), revMaxLbl: $('revMaxLbl')
  };

  setupChart();
  syncControls();
  refreshSide();
  drawChart();
  wireDyno();
}

// ---------------------------------------------------------------------------
// Controls
// ---------------------------------------------------------------------------
function refreshControlsBounds(b) {
  const E = D.el;
  const boostMin = b.boostMin ?? 0, boostMax = Math.max(boostMin + 0.05, b.maxBoost ?? 0.35);
  E.sldBoost.min = boostMin.toFixed(2); E.sldBoost.max = boostMax.toFixed(2); E.sldBoost.step = '0.01';
  E.sldBoost.value = clamp(b.tuning.boost, boostMin, boostMax);
  E.boostMinLbl.textContent = `${boostMin.toFixed(2)} bar`; E.boostMaxLbl.textContent = `${boostMax.toFixed(2)} bar`;

  const revMin = Math.max(1500, Math.round((b.baseRedline * 0.82) / 50) * 50);
  const revMax = Math.round((b.baseRedline * 1.1) / 50) * 50;
  E.sldRev.min = revMin; E.sldRev.max = revMax; E.sldRev.step = '50';
  E.sldRev.value = clamp(b.tuning.revLimit, revMin, revMax);
  E.revMinLbl.textContent = `${fmtNum(revMin)} RPM`; E.revMaxLbl.textContent = `${fmtNum(revMax)} RPM`;

  E.sldFd.min = '2.6'; E.sldFd.max = '5.6'; E.sldFd.step = '0.05';
  E.sldFd.value = b.tuning.finalDrive;
}

function syncControls() {
  const b = D.build, E = D.el;
  refreshControlsBounds(b);
  E.valBoost.textContent = `${(b.tuning.boost || 0).toFixed(2)} bar`;
  E.valRev.textContent = `${fmtNum(Math.round(b.tuning.revLimit))} RPM`;
  E.valFd.textContent = `${Number(b.tuning.finalDrive).toFixed(2)} : 1`;
}

function refreshSide() {
  const b = D.build, E = D.el;
  E.rdHp.textContent = Math.round(b.peakHp);
  E.rdHpRpm.textContent = fmtNum(b.peakHpRpm);
  E.rdTq.textContent = Math.round(b.peakTorque);
  E.rdTqRpm.textContent = fmtNum(b.torquePeakRpm);
  E.rdRedline.textContent = fmtNum(Math.round(b.redline));
  E.rdPw.textContent = Math.round(b.peakHp / Math.max(0.1, b.weight / 1000));
  E.rdZero.textContent = est0to100(b).toFixed(1);
  E.rdTop.textContent = Math.round(topSpeedKmh(b));
  E.showcase.innerHTML = engineArtFor(b.engine);
  E.title.innerHTML = `${b.engineLabel} <span class="hl">Dyno Pull</span>`;
  E.engineInfo.innerHTML = `
    <div><small>Induction</small><b>${b.isEV ? 'Dual motor EV' : b.forced ? `${String(b.induction).toUpperCase()} · ${b.tuning.boost.toFixed(2)} bar` : 'Naturally aspirated'}</b></div>
    <div><small>Displacement</small><b>${b.engine.displacement || '—'}</b></div>
    <div><small>Gearbox</small><b>${b.gearboxLabel}</b></div>
    <div><small>Weight</small><b>${fmtNum(b.weight)} kg</b></div>
    <div><small>Exhaust</small><b>${b.exhaustName}</b></div>
    <div><small>Sound</small><b>${String(b.sound).toUpperCase()} synth</b></div>`;

  const bld = b.build;
  const baseline = bld.baseline;
  const baseBtn = $('saveBaseline');
  const last = bld.lastRun;
  if (baseBtn) {
    const isSaved = baseline && last && baseline.id === last.id;
    baseBtn.innerHTML = `${ICONS.trophy.replace('<svg', '<svg class="btn-ico"')} ${isSaved ? 'Baseline Saved ✓' : 'Save Baseline'}`;
    baseBtn.classList.toggle('btn-cyan', !!isSaved);
    baseBtn.classList.toggle('btn-ghost', !isSaved);
    baseBtn.disabled = !last;
  }
  if (baseline) {
    const dHp = Math.round(b.peakHp - baseline.hp), dTq = Math.round(b.peakTorque - baseline.tq);
    E.baseline.innerHTML = `
      <div class="bb-title"><span class="eyebrow">Saved baseline · ${new Date(baseline.at).toLocaleDateString()}</span><span class="chip cyan">${Math.round(baseline.hp)} HP · ${Math.round(baseline.tq)} LB-FT</span></div>
      <p class="bb-run">${baseline.engineLabel || 'Baseline'} · rev ${fmtNum(baseline.redline || 0)} RPM · FD ${Number(baseline.finalDrive || cDefaultFd()).toFixed(2)} · ${baseline.boost != null ? baseline.boost.toFixed(2) + ' bar' : ''}</p>
      <div class="bb-compare">
        <div><small>Power vs baseline</small><b class="${dHp >= 0 ? 'up' : 'down'}">${dHp >= 0 ? '+' : ''}${dHp} HP</b></div>
        <div><small>Torque vs baseline</small><b class="${dTq >= 0 ? 'up' : 'down'}">${dTq >= 0 ? '+' : ''}${dTq} LB-FT</b></div>
      </div>`;
    E.delta.innerHTML = `<span class="dl-item">Baseline <b>${Math.round(baseline.hp)} HP / ${Math.round(baseline.tq)} LB-FT</b></span>
      <span class="dl-item">Current <b>${Math.round(b.peakHp)} HP / ${Math.round(b.peakTorque)} LB-FT</b></span>
      <span class="dl-item ${dHp >= 0 ? 'up' : 'down'}">${dHp >= 0 ? '+' : ''}${dHp} HP · ${dTq >= 0 ? '+' : ''}${dTq} LB-FT vs baseline</span>`;
  } else {
    E.baseline.innerHTML = `<div class="bb-title"><span class="eyebrow">No baseline saved</span></div><p class="bb-run">Run a pull, then hit Save Baseline to store this car's reference curve. Baseline, previous run and current build all draw on the graph.</p>`;
    const prev = bld.previousRun;
    E.delta.innerHTML = `<span class="dl-item">Current <b>${Math.round(b.peakHp)} HP / ${Math.round(b.peakTorque)} LB-FT</b></span>` +
      (prev ? `<span class="dl-item">Previous pull <b>${Math.round(prev.hp)} HP / ${Math.round(prev.tq)} LB-FT</b></span>` : '');
  }
  if (E.status && !(D.live && D.live.running)) E.status.textContent = bld.lastRun ? `Last pull: ${Math.round(bld.lastRun.hp)} HP · ${fmtNum(bld.lastRun.rpmHp || 0)} RPM` : 'Ready — hit Run Pull';
}

function cDefaultFd() { return D.car.finalDrive; }

// ---------------------------------------------------------------------------
// Chart
// ---------------------------------------------------------------------------
function setupChart() {
  const cv = D.el.chart;
  const resize = () => {
    if (!D) return;
    const wrap = cv.parentElement;
    const r = wrap.getBoundingClientRect();
    const w = Math.max(280, Math.round(r.width || 640));
    const h = Math.max(220, Math.round(r.height || (w < 520 ? 260 : 330)));
    D.cssW = w; D.cssH = h;
    D.dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = Math.round(w * D.dpr); cv.height = Math.round(h * D.dpr);
    drawChart();
  };
  D.onResize = resize;
  window.addEventListener('resize', resize);
  resize();
}

function niceMax(v) {
  if (v <= 10) return 10;
  const mag = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / mag;
  const step = n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10;
  return step * mag;
}

function drawChart() {
  if (!D || !D.el || !D.el.chart) return;
  const cv = D.el.chart, ctx = cv.getContext('2d');
  const W = D.cssW, H = D.cssH, dpr = D.dpr, b = D.build;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  // background
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#0a1229'); bg.addColorStop(1, '#060a17');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);

  const padL = 46, padR = 46, padT = 18, padB = 34;
  const pw = W - padL - padR, ph = H - padT - padB;
  const bld = b.build;
  const ghostBase = bld.baseline;
  const ghostPrev = bld.previousRun && ghostBase && bld.previousRun.id !== ghostBase.id ? bld.previousRun : (!ghostBase ? bld.previousRun : null);
  const liveRpm = D.live && D.live.running ? D.live.rpm : (D.live && D.live.done ? D.live.rpm : null);

  // ranges
  const revMin = Math.max(600, Math.round(((b.engine.curve?.idle ?? 800) || 600) / 500) * 500);
  const revMax = Math.max(b.redline, ghostBase?.redline || 0, ghostPrev?.redline || 0) * 1.04;
  let maxHp = b.peakHp;
  let maxTq = b.peakTorque;
  for (const g of [ghostBase, ghostPrev]) {
    if (!g) continue;
    maxHp = Math.max(maxHp, g.hp || 0);
    maxTq = Math.max(maxTq, g.tq || 0);
  }
  const hpTop = niceMax(maxHp * 1.12);
  const tqTop = niceMax(maxTq * 1.12);

  const px = rpm => padL + ((rpm - revMin) / Math.max(1, revMax - revMin)) * pw;
  const pyHp = v => padT + ph - clamp(v / hpTop, 0, 1.05) * ph;
  const pyTq = v => padT + ph - clamp(v / tqTop, 0, 1.05) * ph;

  // grid
  ctx.lineWidth = 1;
  ctx.font = '600 11px "Barlow", sans-serif';
  ctx.textBaseline = 'middle';
  for (let i = 0; i <= 5; i++) {
    const y = padT + (ph * i) / 5;
    ctx.strokeStyle = i === 5 ? 'rgba(142,172,255,0.32)' : 'rgba(142,172,255,0.12)';
    ctx.beginPath(); ctx.moveTo(padL, y); ctx.lineTo(padL + pw, y); ctx.stroke();
    ctx.fillStyle = '#ffd97a'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(hpTop * (1 - i / 5)), padL - 8, y);
    ctx.fillStyle = '#7fe6ff'; ctx.textAlign = 'left';
    ctx.fillText(Math.round(tqTop * (1 - i / 5)), padL + pw + 8, y);
  }
  // x grid rpm
  const rpmStep = revMax > 9000 ? 1500 : revMax > 6500 ? 1000 : 750;
  ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  for (let r = Math.ceil(revMin / rpmStep) * rpmStep; r <= revMax; r += rpmStep) {
    const x = px(r);
    ctx.strokeStyle = 'rgba(142,172,255,0.1)';
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.stroke();
    ctx.fillStyle = '#7382ab';
    ctx.fillText(fmtNum(r), x, padT + ph + 8);
  }
  // axis labels
  ctx.fillStyle = '#ffd23f'; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
  ctx.font = '800 11px "Barlow Condensed", sans-serif';
  ctx.fillText('HP', padL - 34, padT - 12);
  ctx.fillStyle = '#37d5ff'; ctx.textAlign = 'right';
  ctx.fillText('LB-FT', padL + pw + 34, padT - 12);
  ctx.fillStyle = '#7382ab'; ctx.textAlign = 'center';
  ctx.fillText('ENGINE RPM', padL + pw / 2, H - 13);

  // redline zone
  const redX = px(b.redline);
  if (b.redline < revMax) {
    const rg = ctx.createLinearGradient(redX, 0, padL + pw, 0);
    rg.addColorStop(0, 'rgba(255,64,88,0.16)'); rg.addColorStop(1, 'rgba(255,64,88,0.02)');
    ctx.fillStyle = rg; ctx.fillRect(redX, padT, padL + pw - redX, ph);
  }

  const drawCurve = (points, color, width, dash = [], alpha = 1) => {
    if (!points || points.length < 2) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.setLineDash(dash);
    ctx.beginPath();
    let started = false;
    for (const [rpm, hp, tq] of points) {
      const x = px(rpm);
      if (!started) { ctx.moveTo(x, pyHp(hp)); started = true; } else ctx.lineTo(x, pyHp(hp));
    }
    ctx.stroke();
    ctx.beginPath();
    started = false;
    for (const [rpm, hp, tq] of points) {
      const x = px(rpm);
      if (!started) { ctx.moveTo(x, pyTq(tq)); started = true; } else ctx.lineTo(x, pyTq(tq));
    }
    ctx.stroke();
    ctx.restore();
  };

  // ghost curves
  if (ghostPrev) drawCurve(ghostPrev.points, '#ff9f43', 2, [5, 5], 0.72);
  if (ghostBase) drawCurve(ghostBase.points, '#b48bff', 2.2, [7, 5], 0.95);

  // live progressive curve
  let currentPoints;
  if (D.live && (D.live.running || D.live.done)) {
    const frac = D.live.running ? D.live.frac : 1;
    currentPoints = b.sample ? null : [];
    const full = D.live.fullPoints;
    const endRpm = revMin + (b.redline - revMin) * frac;
    currentPoints = full.filter(p => p[0] <= endRpm);
    if (currentPoints.length) {
      const lastP = currentPoints[currentPoints.length - 1];
      currentPoints[currentPoints.length - 1] = [endRpm, lastP[1], lastP[2]];
    }
  } else {
    currentPoints = samplePoints(b, 60);
  }

  // fill under hp curve
  if (currentPoints.length > 1) {
    const fill = ctx.createLinearGradient(0, padT, 0, padT + ph);
    fill.addColorStop(0, 'rgba(255,210,63,0.20)'); fill.addColorStop(1, 'rgba(255,210,63,0)');
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(px(currentPoints[0][0]), padT + ph);
    for (const [rpm, hp] of currentPoints) ctx.lineTo(px(rpm), pyHp(hp));
    ctx.lineTo(px(currentPoints[currentPoints.length - 1][0]), padT + ph);
    ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.restore();
  }
  drawCurve(currentPoints, '#ffd23f', 3.2);
  drawCurve(currentPoints, '#37d5ff', 2.6);

  // live sweep marker
  if (D.live && D.live.running) {
    const rpm = D.live.rpm;
    const x = px(rpm);
    ctx.strokeStyle = 'rgba(255,255,255,0.35)'; ctx.lineWidth = 1.5; ctx.setLineDash([3, 4]);
    ctx.beginPath(); ctx.moveTo(x, padT); ctx.lineTo(x, padT + ph); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = '#ffffff'; ctx.font = '800 13px "Barlow Condensed", sans-serif';
    ctx.textAlign = x > padL + pw - 70 ? 'right' : 'left'; ctx.textBaseline = 'top';
    ctx.fillText(`${fmtNum(Math.round(rpm))} RPM`, x + (x > padL + pw - 70 ? -6 : 6), padT + 4);
  }

  // peak markers
  const pc = D.live && D.live.done ? D.live.peaks : null;
  const hpPeak = pc ? pc.hp : b.peakHp, hpPeakRpm = pc ? pc.rpmHp : b.peakHpRpm;
  const tqPeak = pc ? pc.tq : b.peakTorque, tqPeakRpm = pc ? pc.rpmTq : b.torquePeakRpm;
  if (hpPeak > 0) {
    const x = px(hpPeakRpm), y = pyHp(hpPeak);
    ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#10152c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#ffe58e'; ctx.font = '800 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'bottom';
    ctx.fillText(`${Math.round(hpPeak)} HP`, x, y - 8);
  }
  if (tqPeak > 0) {
    const x = px(tqPeakRpm), y = pyTq(tqPeak);
    ctx.fillStyle = '#37d5ff'; ctx.beginPath(); ctx.arc(x, y, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#10152c'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = '#8eeaff'; ctx.font = '800 12px "Barlow Condensed", sans-serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    ctx.fillText(`${Math.round(tqPeak)} LB-FT`, x, y + 7);
  }

  // frame
  ctx.strokeStyle = 'rgba(142,172,255,0.25)'; ctx.lineWidth = 1.2;
  ctx.strokeRect(padL, padT, pw, ph);
  void liveRpm;
}

// ---------------------------------------------------------------------------
// Interactions
// ---------------------------------------------------------------------------
function wireDyno() {
  const E = D.el;
  // Use AbortController for tidy removal of every dyno listener.
  D.ac = new AbortController();
  const sig = D.ac.signal;
  const bind = (el, ev, fn) => { if (el) el.addEventListener(ev, fn, { signal: sig }); };

  const applyTune = (key, raw, finalize = false) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    // Stop a running pull when the tune changes; the graph becomes the live curve again.
    if (D.live && D.live.running) stopPull(false);
    const nb = setTuning(D.state, D.car.id, key, val);
    if (!nb) return;
    D.build = nb;
    syncControls(); refreshSide(); drawChart();
    if (finalize) { D.app.afterChange(false, false); }
  };

  bind(E.sldBoost, 'input', () => applyTune('boost', E.sldBoost.value, false));
  bind(E.sldBoost, 'change', () => applyTune('boost', E.sldBoost.value, true));
  bind(E.sldRev, 'input', () => applyTune('revLimit', E.sldRev.value, false));
  bind(E.sldRev, 'change', () => applyTune('revLimit', E.sldRev.value, true));
  bind(E.sldFd, 'input', () => applyTune('finalDrive', E.sldFd.value, false));
  bind(E.sldFd, 'change', () => applyTune('finalDrive', E.sldFd.value, true));

  bind($('runPull'), 'click', () => { audio.unlock(); startPull(); });
  bind($('saveBaseline'), 'click', () => {
    audio.unlock();
    if (D.live && D.live.running) { toast('Finish the pull before saving a baseline', 'warn'); return; }
    const b = computeBuild(D.state, D.car.id);
    // Make sure there is a run matching the current tune: auto-record one if needed.
    if (!b.build.lastRun || b.build.lastRun.sig !== buildSignature(b)) {
      recordDynoRun(D.state, D.car.id, makeRun(b, 'DYNO PULL'));
    }
    const res = toggleBaseline(D.state, D.car.id);
    D.build = computeBuild(D.state, D.car.id);
    audio.good();
    toast(res.saved ? 'Baseline saved for ' + D.car.name : 'Baseline cleared', res.saved ? 'ok' : 'warn');
    refreshSide(); drawChart(); D.app.afterChange(false, false);
  });
  bind($('resetTune'), 'click', () => {
    audio.unlock();
    if (D.live && D.live.running) stopPull(false);
    const nb = resetTuning(D.state, D.car.id);
    if (nb) {
      D.build = nb;
      syncControls(); refreshSide(); drawChart();
      audio.ui(); toast('Tune reset to build defaults', 'ok');
      D.app.afterChange(false, false);
    }
  });
  bind($('backGarage'), 'click', () => { stopPull(false); audio.ui(); D.state.garageTab = 'showroom'; D.app.afterChange(false, true); });
}

function stopPull(keepDom = true) {
  if (!D) return;
  if (D.live) {
    D.live.running = false;
    if (D.live.raf) cancelAnimationFrame(D.live.raf);
    audio.stopEngine();
    if (!keepDom) { D.live = null; }
  }
  if (D.el) D.el.status.classList.remove('live');
}

function startPull() {
  if (!D) return;
  if (D.live && D.live.running) return;
  const b = computeBuild(D.state, D.car.id);
  D.build = b;
  syncControls(); refreshSide();
  const fullPoints = samplePoints(b, 32);
  const dur = 4.2;
  D.live = {
    running: true, done: false, t: 0, dur, frac: 0, rpm: 0,
    fullPoints, lastPointAt: 0, peaks: null, raf: 0, runCreated: false
  };
  D.el.status.textContent = 'Pulling… hold on';
  D.el.status.classList.add('live');
  audio.unlock(); audio.startEngine();
  let last = performance.now();
  const start = last;

  const step = now => {
    if (!D || !D.live || !D.live.running) return;
    const L = D.live;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    L.t = Math.min(L.dur, (now - start) / 1000);
    L.frac = clamp(L.t / L.dur, 0, 1);
    // RPM sweep: quick ramp then hold to redline (dyno operator loading the rollers)
    const f = L.frac < 0.18 ? Math.pow(L.frac / 0.18, 0.8) * 0.28 : 0.28 + ((L.frac - 0.18) / 0.82) * 0.72;
    const revMin = Math.max(600, Math.round(((b.engine.curve?.idle ?? 800) || 600) / 500) * 500);
    L.rpm = revMin + (b.redline - revMin) * clamp(f, 0, 1);
    drawChart();
    audio.updateEngine({
      rpm: L.rpm, throttle: 1, redline: b.redline, cylinders: b.engine.cylinders, sound: b.sound,
      induction: b.induction, boost: L.frac * b.tuning.boost, maxBoost: b.maxBoost || 1, load: 1,
      soundVol: b.soundVol, soundPitch: b.soundPitch,
      gearboxWhine: 0, speedFrac: L.frac
    });
    if (L.frac >= 1) { finishPull(b); return; }
    L.raf = requestAnimationFrame(step);
  };
  D.live.raf = requestAnimationFrame(step);
}

function finishPull(b) {
  const L = D.live;
  if (!L) return;
  L.running = false; L.done = true; L.frac = 1; L.rpm = b.redline;
  cancelAnimationFrame(L.raf);
  const run = makeRun(b, D.live.label || 'DYNO PULL');
  L.runId = run.id;
  L.peaks = { hp: run.hp, tq: run.tq, rpmHp: run.rpmHp, rpmTq: run.rpmTq };
  L.lastRun = run;
  recordDynoRun(D.state, D.car.id, run);
  if (b.sound === 'rotary') audio.brap(1.1, 1); else audio.pop(1.15, false);
  audio.stopEngine();
  D.el.status.classList.remove('live');
  D.el.status.textContent = `Pull complete: ${Math.round(run.hp)} HP @ ${fmtNum(run.rpmHp)} RPM · ${Math.round(run.tq)} LB-FT @ ${fmtNum(run.rpmTq)} RPM`;
  const b2 = computeBuild(D.state, D.car.id);
  // Keep the result curve visible as the current run; b2's build has it stored.
  D.build = b2;
  refreshSide();
  drawChart();
  D.app.afterChange(false, false);
}
