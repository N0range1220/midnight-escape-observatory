// game.js — wiring and flow: input, the lantern timer, badge toasts,
// journal toggling, screen changes, staged screenshot scenes
// (?shot=cover|keypad|moon|victory|title|fail) and the small test hook
// the automated playthrough uses.

import { createAudio } from './audio.js';
import {
  applyHint, clickCabinet, clickMirror, combineItems, cycleDial, inspect,
  insertCrystal, isRecipe, keypadClear, keypadDigit, openKeypad,
  pickupFlask, pickupHerb, pickupLens, pressBook, pullLever, rotateMoon,
  submitCode, takeCrystal, takeKey, tickTimer,
} from './puzzles.js';
import { buildBooks, renderScene } from './scene.js';
import { ITEMS, badgeById, createState, hintFor } from './state.js';
import { buildKeypad, hideScreen, renderHud, renderInventory, renderJournal, renderKeypad, showFailure, showTitle, showVictory } from './ui.js';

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
  renderJournal(state);
}

function act(result) {
  if (!result) return;
  if (result.sound) audio.play(result.sound);
  let message = result.message;
  if (state.pendingBadges.length > 0) {
    const names = state.pendingBadges.map((id) => `${badgeById(id).icon} ${badgeById(id).name}`).join(', ');
    state.pendingBadges = [];
    audio.play('badge');
    message = message ? `${message} 🏅 Badge earned: ${names}!` : `🏅 Badge earned: ${names}!`;
  }
  setMessage(message);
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
  if (state.selected && isRecipe(state.selected, id)) {
    act(combineItems(state, state.selected, id));
    return;
  }
  state.selected = id;
  audio.play('click');
  setMessage(`${ITEMS[id].name} selected — ${ITEMS[id].blurb} Now click where to use it.`);
  renderAll();
}

function toggleJournal() {
  if (state.phase !== 'playing') return;
  state.journalOpen = !state.journalOpen;
  audio.play('click');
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
    case 'lens': act(pickupLens(state)); break;
    case 'moon': act(rotateMoon(state)); break;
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
    case 'journal-toggle': toggleJournal(); break;
    case 'inspect-chart': act(inspect(state, 'chart')); break;
    case 'inspect-table': act(inspect(state, 'table')); break;
    case 'inspect-telescope': act(inspect(state, 'telescope')); break;
    case 'inspect-globe': act(inspect(state, 'globe')); break;
    case 'inspect-portrait': act(inspect(state, 'portrait')); break;
    case 'inspect-clock': act(inspect(state, 'clock')); break;
    case 'inspect-rug': act(inspect(state, 'rug')); break;
    case 'inspect-candles': act(inspect(state, 'candles')); break;
    case 'inspect-plant': act(inspect(state, 'plant')); break;
    case 'inspect-window': act(inspect(state, 'window')); break;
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
  setMessage('The door slams and locks. Your lantern holds 6:00 — start with the star chart on the left. Press J for your journal.');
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
function solveBooksAndCabinet() {
  inspect(state, 'chart');
  for (const id of state.puzzles.bookOrder) pressBook(state, id);
  takeKey(state);
  clickCabinet(state);
  pickupFlask(state);
  pickupHerb(state);
  pickupLens(state);
  combineItems(state, 'flask', 'herb');
}

function alignMoon() {
  let guard = 0;
  while (!state.moonSolved && guard++ < 8) rotateMoon(state);
}

function solveThroughMirror() {
  solveBooksAndCabinet();
  inspect(state, 'telescope');
  inspect(state, 'globe');
  alignMoon();
  clickMirror(state);
}

function solveAll() {
  solveThroughMirror();
  inspect(state, 'portrait');
  openKeypad(state);
  for (const d of state.puzzles.code) keypadDigit(state, d);
  submitCode(state);
  takeCrystal(state);
  combineItems(state, 'crystal', 'lens');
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
    state.journalOpen = true;
    state.pendingBadges = [];
    setMessage(`The mirror burns with the safe code: ${state.puzzles.code}. Two Star-Notes found — click the safe and enter the code.`);
    if (name === 'keypad') {
      openKeypad(state);
      keypadDigit(state, state.puzzles.code[0]);
      keypadDigit(state, state.puzzles.code[1]);
      setMessage(`Entering the mirror's code ${state.puzzles.code} on the safe keypad — the journal keeps it safe.`);
    }
  } else if (name === 'moon') {
    solveBooksAndCabinet();
    inspect(state, 'telescope');
    // Leave the dial one click from tonight's phase, mid-alignment.
    let guard = 0;
    while (state.moonPhase !== (state.puzzles.moonTarget + 7) % 8 && guard++ < 8) rotateMoon(state);
    state.timeLeft = 288; // 4:48 left
    state.lastProgressElapsed = 72;
    state.selected = 'potion';
    state.journalOpen = true;
    state.pendingBadges = [];
    setMessage('The potion light slides off the dark mirror — turn the Moon Dial to tonight’s phase first.');
  } else if (name === 'victory') {
    solveAll();
    state.timeLeft = 192; // escaped in 2:48 with 3:12 to spare
    state.hintsUsed = 0;
    state.mistakes = 0;
    // Re-award the clean-run badges the staged stats imply.
    for (const id of ['noHints', 'perfectHands', 'speedRunner']) {
      if (!state.badges.includes(id)) state.badges.push(id);
    }
    state.pendingBadges = [];
    setMessage('The great door swings open onto the dawn!');
    showVictory(state, restart);
  } else if (name === 'fail') {
    inspect(state, 'chart');
    for (const id of state.puzzles.bookOrder) pressBook(state, id);
    takeKey(state);
    state.pendingBadges = [];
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
$('journalBtn').addEventListener('click', toggleJournal);
$('journalClose').addEventListener('click', toggleJournal);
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
  else if (e.key === 'j' || e.key === 'J') toggleJournal();
  else if (e.key === 'm' || e.key === 'M') $('soundBtn').click();
  else if (e.key === 'Escape' && state.journalOpen) toggleJournal();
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
