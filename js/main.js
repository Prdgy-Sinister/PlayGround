// Application shell: boot, routing, top bar, persistence wiring, audio unlock
// and the bridge between garage / maps / shoes views and the race engine.
import { getMap, clamp, fmtMoney } from './data.js';
import { loadState, saveState } from './store.js';
import { renderGarage, disposeGarage } from './garage.js';
import { renderMaps, renderShoes, disposeViews, openHelpModal } from './views.js';
import { startRace, disposeRace, isRaceActive, getRaceDebug } from './race.js';
import { audio } from './audio.js';
import { toast, closeModal, modalOpen } from './ui.js';

let state = loadState();
let currentView = 'garage';
let lastCash = state.cash;
let audioUnlockBound = false;

const viewEl = document.getElementById('view');
const raceEl = document.getElementById('raceView');
const soundBtn = document.getElementById('soundBtn');
const helpBtn = document.getElementById('helpBtn');
const cashValue = document.getElementById('cashValue');
const cashBadge = document.getElementById('cashBadge');
const modalRoot = document.getElementById('modalRoot');

// Add the shoe shop to the main nav (keeps the existing three links intact).
const mainNav = document.querySelector('.main-nav');
if (mainNav && !mainNav.querySelector('[data-nav="shoes"]')) {
  const btn = document.createElement('button');
  btn.className = 'nav-pill';
  btn.dataset.nav = 'shoes';
  btn.textContent = 'Shoes';
  mainNav.appendChild(btn);
}

// ---------------------------------------------------------------------------
// Audio settings + reliable first-tap unlock (iOS / Android / desktop)
// ---------------------------------------------------------------------------
function applyAudioSettings() {
  audio.setVolume(state.volume ?? 0.8);
  audio.setEnabled(state.sound !== false);
  if (!audio.ctx) audio.ensure();
  if (state.sound !== false && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
}

function bindAudioUnlock() {
  if (audioUnlockBound) return;
  audioUnlockBound = true;
  const unlock = () => {
    audio.unlock();
    if (state.sound !== false && audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
  };
  // capture phase so the very first tap on any control resumes the context
  window.addEventListener('pointerdown', unlock, { capture: true, passive: true });
  window.addEventListener('touchstart', unlock, { capture: true, passive: true });
  window.addEventListener('mousedown', unlock, { capture: true, passive: true });
  window.addEventListener('keydown', unlock, { capture: true });
  window.addEventListener('click', unlock, { capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      if (audio.ctx && audio.ctx.state === 'suspended') audio.ctx.resume().catch(() => {});
      refreshAudioUi();
    }
  });
}

// ---------------------------------------------------------------------------
// Top bar + sound popover
// ---------------------------------------------------------------------------
let soundPop = null;
function ensureSoundPop() {
  if (soundPop) return soundPop;
  soundPop = document.createElement('div');
  soundPop.id = 'soundPop';
  soundPop.className = 'sound-pop hidden';
  soundPop.innerHTML = `
    <div class="sp-head"><span class="eyebrow accent">Audio</span><button class="sp-x" id="spClose" aria-label="Close audio settings">✕</button></div>
    <div class="sp-row"><span>Engine &amp; effects</span><button class="btn btn-sm" id="spToggle">Sound On</button></div>
    <label class="sp-row sp-vol"><span>Volume</span><input type="range" id="spVol" min="0" max="1" step="0.05" value="${state.volume ?? 0.8}" aria-label="Master volume"></label>
    <div class="sp-note">Every engine family is synthesised live from RPM, throttle, clutch and shifts. No audio downloads.</div>`;
  document.body.appendChild(soundPop);
  soundPop.querySelector('#spClose').addEventListener('click', () => soundPop.classList.add('hidden'));
  soundPop.querySelector('#spToggle').addEventListener('click', () => {
    setSound(!(state.sound !== false));
  });
  const vol = soundPop.querySelector('#spVol');
  vol.addEventListener('input', () => setVolume(Number(vol.value)));
  document.addEventListener('pointerdown', ev => {
    if (!soundPop || soundPop.classList.contains('hidden')) return;
    if (soundPop.contains(ev.target) || soundBtn.contains(ev.target)) return;
    soundPop.classList.add('hidden');
  }, true);
  return soundPop;
}

function refreshAudioUi() {
  refreshSoundPop();
}

function refreshSoundPop() {
  if (!soundPop) return;
  const on = state.sound !== false;
  const toggle = soundPop.querySelector('#spToggle');
  if (toggle) { toggle.textContent = on ? 'Sound On' : 'Muted'; toggle.className = `btn btn-sm ${on ? 'btn-cyan' : 'btn-ghost'}`; }
  const vol = soundPop.querySelector('#spVol');
  if (vol && document.activeElement !== vol) vol.value = state.volume ?? 0.8;
}

function setSound(on) {
  state.sound = !!on;
  audio.unlock();
  audio.setEnabled(state.sound);
  if (state.sound) { audio.setVolume(state.volume ?? 0.8); audio.good(); }
  saveState(state, true);
  syncTopbar(); refreshSoundPop();
  toast(state.sound ? 'Sound on' : 'Sound muted', state.sound ? 'ok' : 'warn', 1300);
}

function setVolume(v) {
  state.volume = clamp(Number(v) || 0, 0, 1);
  audio.setVolume(state.volume);
  if (soundPop) {
    const vol = soundPop.querySelector('#spVol');
    if (vol && document.activeElement !== vol) vol.value = state.volume;
  }
  const helpVol = document.getElementById('helpVolume');
  if (helpVol) {
    helpVol.value = state.volume;
    const lbl = document.getElementById('helpVolLabel');
    if (lbl) lbl.textContent = Math.round(state.volume * 100) + '%';
  }
  saveState(state);
}

function syncTopbar() {
  const cash = Math.round(state.cash);
  if (cashValue) cashValue.textContent = cash.toLocaleString('en-US');
  if (cashBadge) {
    const title = `Garage funds — ${fmtMoney(cash)}`;
    cashBadge.title = title; cashBadge.setAttribute('aria-label', title);
    if (cash > lastCash) {
      cashBadge.classList.remove('bump'); void cashBadge.offsetWidth; cashBadge.classList.add('bump');
    }
  }
  lastCash = cash;
  if (soundBtn) {
    soundBtn.classList.toggle('muted', state.sound === false);
    soundBtn.title = state.sound === false ? 'Sound muted — open audio settings' : 'Sound & volume';
  }
  refreshSoundPop();
  document.querySelectorAll('.nav-pill').forEach(btn => {
    const nav = btn.dataset.nav;
    const active = (nav === 'garage' && currentView === 'garage' && state.garageTab !== 'upgrades') ||
      (nav === 'upgrades' && currentView === 'garage' && state.garageTab === 'upgrades') ||
      (nav === 'maps' && currentView === 'maps') || (nav === 'shoes' && currentView === 'shoes');
    btn.classList.toggle('active', active);
  });
}

// ---------------------------------------------------------------------------
// App API passed to every module
// ---------------------------------------------------------------------------
const app = {
  get state() { return state; },
  get view() { return currentView; },
  afterChange(immediate = false, rerender = true) {
    if (immediate) saveState(state, true); else saveState(state);
    syncTopbar();
    if (rerender) route({ keepScroll: true });
  },
  go(view) {
    currentView = view === 'upgrades' ? 'garage' : view;
    if (view === 'upgrades') state.garageTab = 'upgrades';
    route({ keepScroll: false });
  },
  startRace(mapId) {
    if (isRaceActive()) return;
    const map = getMap(mapId || state.selectedMap);
    state.selectedMap = map.id;
    state.garageTab = state.garageTab || 'showroom';
    saveState(state, true);
    audio.unlock();
    soundPop?.classList.add('hidden');
    disposeGarage(); disposeViews();
    raceEl.classList.remove('hidden');
    document.getElementById('app').classList.add('race-on');
    startRace({
      state, mapId: map.id, root: raceEl, carId: state.selectedCar,
      onExit: () => exitRaceView(),
      onRetry: () => {
        disposeRace();
        raceEl.innerHTML = '';
        setTimeout(() => app.startRace(state.selectedMap), 40);
      }
    });
  },
  setSound, setVolume,
  replaceState(fresh) {
    state = fresh;
    lastCash = state.cash;
    applyAudioSettings();
    syncTopbar();
  },
  refreshTopbar: syncTopbar
};

function exitRaceView() {
  disposeRace();
  raceEl.classList.add('hidden');
  raceEl.innerHTML = '';
  document.getElementById('app').classList.remove('race-on');
  syncTopbar();
  route({ keepScroll: true, force: true });
}

function route({ keepScroll = false } = {}) {
  disposeGarage(); disposeViews();
  const scrollY = window.scrollY;
  currentView = currentView === 'garage' || currentView === 'maps' || currentView === 'shoes' ? currentView : 'garage';
  viewEl.innerHTML = '';
  if (currentView === 'maps') renderMaps(viewEl, state, app);
  else if (currentView === 'shoes') renderShoes(viewEl, state, app);
  else renderGarage(viewEl, state, app);
  syncTopbar();
  if (!keepScroll) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  else if (Math.abs(window.scrollY - scrollY) > 2) window.scrollTo(0, scrollY);
}

// ---------------------------------------------------------------------------
// Global bindings
// ---------------------------------------------------------------------------
document.addEventListener('click', ev => {
  const navBtn = ev.target.closest('[data-nav]');
  if (navBtn) {
    ev.preventDefault();
    audio.unlock(); audio.ui();
    soundPop?.classList.add('hidden');
    app.go(navBtn.dataset.nav);
    return;
  }
});

if (soundBtn) {
  soundBtn.addEventListener('click', ev => {
    ev.stopPropagation();
    audio.unlock();
    const pop = ensureSoundPop();
    const wasHidden = pop.classList.contains('hidden');
    pop.classList.toggle('hidden');
    if (wasHidden) { refreshSoundPop(); audio.ui(); }
  });
}

if (helpBtn) {
  helpBtn.addEventListener('click', () => { audio.unlock(); audio.ui(); openHelpModal(state, app); });
}

if (modalRoot) {
  modalRoot.addEventListener('click', ev => {
    if (ev.target === modalRoot && modalRoot.dataset.dismiss !== '0') { closeModal(); audio.ui(); }
  });
}

document.addEventListener('keydown', ev => {
  if (ev.key === 'Escape' && modalOpen()) { closeModal(); }
});

// ---------------------------------------------------------------------------
// Boot
// ---------------------------------------------------------------------------
function boot() {
  applyAudioSettings();
  bindAudioUnlock();
  ensureSoundPop();
  route({ keepScroll: false, force: true });
  const bootEl = document.getElementById('boot');
  const hide = () => { if (bootEl) bootEl.classList.add('done'); };
  requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(hide, 380)));
  setTimeout(hide, 1600);
  // help on very first visit
  if (!state.helpSeen) {
    setTimeout(() => {
      if (!modalOpen() && !isRaceActive()) {
        state.helpSeen = true; saveState(state);
        openHelpModal(state, app);
      }
    }, 1900);
  }
}

boot();

// Debug handle for automated smoke tests (also handy in the console).
window.__fullGas = {
  get state() { return state; },
  get view() { return currentView; },
  app, audio, startRace: mapId => app.startRace(mapId), get race() { return getRaceDebug(); }
};
