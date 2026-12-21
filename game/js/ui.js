// ui.js — the heads-up display: objective banner, lock progress, timer,
// inventory bar, safe keypad overlay and the title / victory / failure
// screens.

import { ITEMS, TIME_TOTAL, formatTime, gradeFor, locksSolved, objectiveFor, secondsSinceProgress } from './state.js';

const $ = (id) => document.getElementById(id);

export function renderHud(state) {
  const obj = objectiveFor(state);
  $('objectiveTitle').textContent = state.phase === 'title' ? 'Midnight Escape — The Locked Observatory' : obj.title;
  $('objectiveNext').textContent = state.phase === 'title' ? 'Three locks stand between you and the dawn.' : obj.next;
  const solved = [state.booksDone, state.safeOpen, state.doorOpen];
  [1, 2, 3].forEach((n) => {
    const chip = $(`chipLock${n}`);
    const names = { 1: 'Book Code', 2: 'Potion & Safe', 3: 'Crystal Door' };
    chip.textContent = solved[n - 1] ? `${n} · ${names[n]} ✓` : `${n} · ${names[n]}`;
    chip.classList.toggle('done', solved[n - 1]);
    chip.classList.toggle('current', !solved[n - 1] && obj.lock === n && state.phase === 'playing');
  });
  const timer = $('timer');
  timer.textContent = formatTime(state.timeLeft);
  timer.classList.toggle('low', state.timeLeft <= 60 && state.phase === 'playing');
  const stalled = state.phase === 'playing' && secondsSinceProgress(state) > 45;
  const hintBtn = $('hintBtn');
  hintBtn.classList.toggle('stalled', stalled);
  hintBtn.textContent = stalled ? 'Stalled? Hint (−10s)' : 'Hint (−10s)';
}

export function renderInventory(state, onItem) {
  const wrap = $('inventorySlots');
  wrap.innerHTML = '';
  const slots = 5;
  for (let i = 0; i < slots; i++) {
    const id = state.inventory[i];
    if (!id) {
      const empty = document.createElement('div');
      empty.className = 'invSlot';
      empty.textContent = 'empty';
      wrap.appendChild(empty);
      continue;
    }
    const item = ITEMS[id];
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `invItem${state.selected === id ? ' selected' : ''}`;
    btn.dataset.item = id;
    btn.innerHTML = `<span class="invIcon">${item.icon}</span><span><span class="invName">${item.name}</span><br><small>${state.selected === id ? 'selected — click a target' : item.blurb}</small></span>`;
    btn.addEventListener('click', () => onItem(id));
    wrap.appendChild(btn);
  }
  const help = $('inventoryHelp');
  if (state.inventory.includes('flask') && state.inventory.includes('herb') && !state.potionMade) {
    help.textContent = 'Combine: select the Flask, then click the Moon Herb.';
  } else if (state.selected) {
    help.textContent = `${ITEMS[state.selected].name} selected — click where to use it, or click another item to combine.`;
  } else {
    help.textContent = 'Click an item to select it, then click where to use it. Select one item, then click another to combine.';
  }
}

export function buildKeypad(onDigit) {
  const grid = $('keypadGrid');
  grid.innerHTML = '';
  for (const d of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫']) {
    if (d === '') {
      grid.appendChild(document.createElement('span'));
      continue;
    }
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = d;
    btn.dataset.digit = d;
    btn.addEventListener('click', () => onDigit(d));
    grid.appendChild(btn);
  }
}

export function renderKeypad(state) {
  $('keypadOverlay').hidden = !state.keypadOpen;
  const entry = state.keypadEntry;
  $('keypadDisplay').textContent = [0, 1, 2, 3].map((i) => entry[i] ?? '_').join(' ');
}

function recapHtml(state) {
  if (state.trail.length === 0) return '<b>Recap:</b> No lock gave way this time — the star chart is the place to start.';
  return `<b>How the locks fell:</b><br>${state.trail.map((t) => `• ${t}`).join('<br>')}`;
}

export function showTitle(onStart) {
  const overlay = $('screenOverlay');
  overlay.className = 'show';
  overlay.innerHTML = `
    <div class="screen title">
      <div class="moonArt">🌙 🔭</div>
      <h1>Midnight Escape</h1>
      <div class="subtitle">— The Locked Observatory —</div>
      <p class="story">The alchemist's observatory has sealed itself at midnight, and your lantern
      holds <b>6:00</b> of light. Three locks bar the door. Everything you need is in this one room —
      hidden in plain sight.</p>
      <div class="howCards">
        <div class="howCard"><div class="howIcon">🔍</div><h2>Investigate</h2>
          <p>Click the labelled hotspots. Clues sit beside their locks: a star chart, a glowing mirror, a dawn plaque.</p></div>
        <div class="howCard"><div class="howIcon">⚗</div><h2>Combine &amp; Use</h2>
          <p>Pick up what you find. Select an item, then click where to use it — or click a second item to combine them.</p></div>
        <div class="howCard"><div class="howIcon">⏱</div><h2>Beat the Lantern</h2>
          <p>Wrong moves cost seconds. Stuck? The hint button names your next step for −10s. Escape before the light dies.</p></div>
      </div>
      <button class="screenBtn" id="startBtn" type="button">▶ Start Escape</button>
      <div style="font-size:13px;color:#9aa7c9">Desktop · keyboard &amp; mouse · sound on for clicks and chimes (M to mute)</div>
    </div>`;
  $('startBtn').addEventListener('click', onStart);
}

export function showVictory(state, onAgain) {
  const overlay = $('screenOverlay');
  overlay.className = 'show';
  const used = TIME_TOTAL - state.timeLeft;
  overlay.innerHTML = `
    <div class="screen win">
      <h1>☀ You Escaped!</h1>
      <div class="subtitle">Dawn pours through the open door. The observatory sleeps again.</div>
      <div class="gradeBadge">${gradeFor(state)}</div>
      <div class="statCards">
        <div class="statCard"><div class="statLabel">TIME USED</div><div class="statValue">${formatTime(used)}</div></div>
        <div class="statCard"><div class="statLabel">LIGHT LEFT</div><div class="statValue">${formatTime(state.timeLeft)}</div></div>
        <div class="statCard"><div class="statLabel">HINTS USED</div><div class="statValue">${state.hintsUsed}</div></div>
        <div class="statCard"><div class="statLabel">LOCKS OPENED</div><div class="statValue">3 / 3</div></div>
      </div>
      <p class="recap">${recapHtml(state)}</p>
      <button class="screenBtn" id="againBtn" type="button">↻ Play Again (new codes)</button>
    </div>`;
  $('againBtn').addEventListener('click', onAgain);
}

export function showFailure(state, onRetry) {
  const overlay = $('screenOverlay');
  overlay.className = 'show';
  overlay.innerHTML = `
    <div class="screen fail">
      <h1 style="color:#ff9a8a">🕯 The Lantern Died</h1>
      <div class="subtitle" style="color:#e8c9c9">Darkness takes the observatory — but the locks remember nothing. Neither should you.</div>
      <div class="statCards">
        <div class="statCard"><div class="statLabel">LOCKS SOLVED</div><div class="statValue">${locksSolved(state)} / 3</div></div>
        <div class="statCard"><div class="statLabel">HINTS USED</div><div class="statValue">${state.hintsUsed}</div></div>
        <div class="statCard"><div class="statLabel">MISTAKES</div><div class="statValue">${state.mistakes}</div></div>
      </div>
      <p class="recap">${recapHtml(state)}<br><b>Next try:</b> chart → books → key → cabinet → potion → mirror → safe → crystal → dials → lever. The codes change every run.</p>
      <button class="screenBtn" id="retryBtn" type="button">↻ Retry Escape</button>
    </div>`;
  $('retryBtn').addEventListener('click', onRetry);
}

export function hideScreen() {
  const overlay = $('screenOverlay');
  overlay.className = '';
  overlay.innerHTML = '';
}
