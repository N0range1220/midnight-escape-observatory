// game.js — wiring and flow: input, the lantern timer, screen changes,
// staged screenshot scenes (?shot=cover|title|keypad|victory|fail) and the
// small test hook the automated playthrough uses.

import { createAudio } from './audio.js';
import {
  applyHint, clickCabinet, clickMirror, combineItems, cycleDial, inspect,
  insertCrystal, keypadClear, keypadDigit, openKeypad, pickupFlask,
  pickupHerb, pressBook, pullLever, submitCode, takeCrystal, takeKey, tickTimer,
} from './puzzles.js';
import { buildBooks, renderScene } from './scene.js';
import { ITEMS, createState, hintFor } from './state.js';
import { buildKeypad, hideScreen, renderHud, renderInventory, renderKeypad, showFailure, showTitle, showVictory } from './ui.js';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = params.get('seed');
const baseSeed = seedParam !== null ? Number(seedParam) || 7 : Math.floor(Math.random() * 1_000_000_000) + 1;

const audio = createAudio();
let state = createState(baseSeed);
let winTimer = null;

function setMessage(text) {
  if (text) $('messageBar').textContent = text;
}

function renderAll() {
  renderScene(state);
  renderHud(state);
  renderInventory(state, onInventoryItem);
  renderKeypad(state);
}

function act(result) {
  if (!result) return;
  if (result.sound) audio.play(result.sound);
  setMessage(result.message);
  renderAll();
  if (state.phase === 'won') {
    audio.play('lever');
    clearTimeout(winTimer);
    winTimer = setTimeout(() => showVictory(state, restart), shot ? 0 : 900);
  }
}

function onBook(symId) {
  if (state.phase !== 'playing') return;
  act(pressBook(state, symId));
}

function onInventoryItem(id) {
  if (state.phase !== 'playing') return;
  audio.unlock();
  if (state.selected === id) {
    state.selected = null;
    setMessage(`${ITEMS[id].name} put away.`);
    renderAll();
    return;
  }
  if (state.selected) {
    const pair = [state.selected, id].sort().join('+');
    if (pair === 'flask+herb') {
      act(combineItems(state, state.selected, id));
      return;
    }
    state.selected = id;
    audio.play('click');
    setMessage(`${ITEMS[id].name} selected — ${ITEMS[id].blurb} Now click where to use it.`);
    renderAll();
    return;
  }
  state.selected = id;
  audio.play('click');
  setMessage(`${ITEMS[id].name} selected — ${ITEMS[id].blurb} Now click where to use it.`);
  renderAll();
}

function onAction(action, el) {
  if (state.phase !== 'playing') return;
  audio.unlock();
  switch (action) {
    case 'drawer': act(takeKey(state)); break;
    case 'cabinet': act(clickCabinet(state)); break;
    case 'flask': act(pickupFlask(state)); break;
    case 'herb': act(pickupHerb(state)); break;
    case 'mirror': act(clickMirror(state)); break;
    case 'safe':
      if (state.safeOpen) act(takeCrystal(state));
      else act(openKeypad(state));
      break;
    case 'slot': act(insertCrystal(state)); break;
    case 'dial': act(cycleDial(state, Number(el.dataset.index))); break;
    case 'lever': act(pullLever(state)); break;
    case 'keypad-clear': act(keypadClear(state)); break;
    case 'keypad-enter': act(submitCode(state)); break;
    case 'keypad-close':
      state.keypadOpen = false;
      audio.play('click');
      setMessage('You step back from the safe. The mirror still remembers the code.');
      renderAll();
      break;
    case 'inspect-chart': act(inspect(state, 'chart')); break;
    case 'inspect-table': act(inspect(state, 'table')); break;
    case 'inspect-telescope': act(inspect(state, 'telescope')); break;
    case 'inspect-plaque': act(inspect(state, 'plaque')); break;
    default: break;
  }
}

function onKeypadKey(d) {
  if (state.phase !== 'playing' || !state.keypadOpen) return;
  if (d === '⌫') {
    state.keypadEntry = state.keypadEntry.slice(0, -1);
    audio.play('beep');
    renderAll();
    return;
  }
  act(keypadDigit(state, d));
}

function useHint() {
  if (state.phase !== 'playing') return;
  const text = hintFor(state);
  applyHint(state);
  audio.play('click');
  setMessage(`Hint (−10s): ${text}`);
  renderAll();
}

function startGame() {
  state.phase = 'playing';
  state.lastProgressElapsed = 0;
  hideScreen();
  audio.unlock();
  audio.play('unlock');
  setMessage('The door slams and locks. Your lantern holds 6:00 — start with the star chart on the left.');
  renderAll();
}

function restart() {
  clearTimeout(winTimer);
  const fresh = seedParam !== null && !shot ? baseSeed : Math.floor(Math.random() * 1_000_000_000) + 1;
  state = createState(fresh);
  buildBooks(state, onBook);
  startGame();
}

// ---- staged screenshot scenes (real renders of this same game code) ----
function solveThroughMirror() {
  for (const id of state.puzzles.bookOrder) pressBook(state, id);
  takeKey(state);
  clickCabinet(state);
  pickupFlask(state);
  pickupHerb(state);
  combineItems(state, 'flask', 'herb');
  clickMirror(state);
}

function solveAll() {
  solveThroughMirror();
  openKeypad(state);
  for (const d of state.puzzles.code) keypadDigit(state, d);
  submitCode(state);
  takeCrystal(state);
  insertCrystal(state);
  state.puzzles.dialTarget.forEach((target, i) => {
    while (state.dials[i] !== target) cycleDial(state, i);
  });
  pullLever(state);
}

function stageShot(name) {
  if (name === 'title') {
    state.phase = 'title';
    showTitle(startGame);
    renderAll();
    return;
  }
  state.phase = 'playing';
  hideScreen();
  if (name === 'cover' || name === 'keypad') {
    solveThroughMirror();
    state.timeLeft = 252; // 4:12 of lantern left
    state.lastProgressElapsed = 108;
    state.selected = 'potion';
    setMessage(`The mirror burns with the safe code: ${state.puzzles.code}. Click the safe and enter it.`);
    if (name === 'keypad') {
      openKeypad(state);
      keypadDigit(state, state.puzzles.code[0]);
      keypadDigit(state, state.puzzles.code[1]);
      setMessage(`Entering the mirror's code ${state.puzzles.code} on the safe keypad…`);
    }
  } else if (name === 'victory') {
    solveAll();
    state.timeLeft = 192; // escaped in 2:48
    state.hintsUsed = 1;
    setMessage('The great door swings open onto the dawn!');
    showVictory(state, restart);
  } else if (name === 'fail') {
    for (const id of state.puzzles.bookOrder) pressBook(state, id);
    takeKey(state);
    state.timeLeft = 0;
    state.phase = 'lost';
    setMessage('The lantern gutters and dies…');
    showFailure(state, restart);
  }
  renderAll();
}

// ---- wiring ----
document.querySelectorAll('[data-action]').forEach((el) => {
  el.addEventListener('click', () => onAction(el.dataset.action, el));
});
buildKeypad(onKeypadKey);
buildBooks(state, onBook);
$('hintBtn').addEventListener('click', useHint);
$('soundBtn').addEventListener('click', () => {
  const muted = audio.toggleMute();
  $('soundBtn').textContent = muted ? '🔇 Muted' : '🔊 Sound';
});

document.addEventListener('keydown', (e) => {
  if (state.phase === 'title' && (e.key === 'Enter' || e.key === ' ')) {
    e.preventDefault();
    startGame();
    return;
  }
  if ((state.phase === 'won' || state.phase === 'lost') && (e.key === 'r' || e.key === 'R' || e.key === 'Enter')) {
    restart();
    return;
  }
  if (state.phase !== 'playing') return;
  if (state.keypadOpen) {
    if (/^[0-9]$/.test(e.key)) onKeypadKey(e.key);
    else if (e.key === 'Backspace') onKeypadKey('⌫');
    else if (e.key === 'Enter') act(submitCode(state));
    else if (e.key === 'Escape') onAction('keypad-close');
    return;
  }
  if (e.key === 'h' || e.key === 'H') useHint();
  else if (e.key === 'm' || e.key === 'M') $('soundBtn').click();
});

// Lantern timer (frozen in staged screenshot scenes so frames are stable).
let lastTick = performance.now();
setInterval(() => {
  const now = performance.now();
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  if (shot || state.phase !== 'playing') return;
  if (tickTimer(state, dt)) {
    audio.play('lose');
    setMessage('The lantern gutters and dies. The observatory goes dark…');
    renderAll();
    showFailure(state, restart);
    return;
  }
  renderHud(state);
}, 100);

// Fit the 1280x800 stage into smaller windows without distorting it.
function fitStage() {
  const s = Math.min(window.innerWidth / 1280, window.innerHeight / 800);
  const stage = $('stage');
  stage.style.transform = s < 1 ? `scale(${s})` : '';
  stage.style.transformOrigin = 'top center';
}
window.addEventListener('resize', fitStage);
fitStage();

// Harmless hook for the automated playthrough and screenshot capture.
window.__escapeTest = {
  get state() { return state; },
  setTimeLeft(seconds) { state.timeLeft = seconds; renderAll(); },
  start() { if (state.phase === 'title') startGame(); },
};

if (shot) {
  stageShot(shot);
} else {
  showTitle(startGame);
  renderAll();
}
